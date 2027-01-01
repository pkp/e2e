// U59 on stable-3_5_0, claim check, chunk K3: the Settings Wizard, its tabs and addresses, the site's home page and its
// list, a journal whose primary language is not the site's.
// Spec: lines/stable-3_5_0/docs/specs/U59-hosted-journals.md: Rules 16-20, Settings 2 and 4-7, Cross-feature, register A4
// (its "Restrict Bulk Emails" half; the rest is K2's) and A14, open questions q6, q7, q8. Records only; the reader judges.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U59-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=<part> \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U59-stable-3_5_0/K3/k3.js      (then PROBE_RUN=s2)
//
// PART (one per run, one to four minutes; each seeds its own scratch contexts, tag prefix u59k3, so parts go side by side
// through bin/par.sh):
//   wizardW, wizardN  Rule 16, q6: every tab on a journal where the Site Administrator is a manager (W) and where not (N);
//           the plugins' boxes and "Settings", the gallery, "Users"
//   journal Rule 17: the "Journal" tab's saves, refusals, unsaved changes, ways out
//   addr, typed  Rule 18: each tab's key and a reload on it; typed addresses, numbers no journal has, Back
//   langAB, langCE, langFG  A14, q7: French journals on an English site, on the wizard, in "Edit", in their own Settings:
//           A nothing stored in English, B English title and initials stored, C both languages under "Forms", E the
//           control (English first), F and G made on "Create Journal"
//   list, listset  Rule 20, Settings 2 and 6: the entries, their links, four levels, two languages; description, thumbnail
//   sitehome, sitecount, sitebulk  on the kit's ownServer(): Rule 20's Site Name, "About the Site", an announcement, the
//           redirect; Rule 19, Settings 4, 5, q8: two, one and none enabled publicly; Settings 7 and A4's "Restrict Bulk Emails"
// No bin/app-lock.sh in front: ../K1/lib.js (helpers only) takes the app's shared lock and gives it up between screens
// (`site…`: for good once the copy stands). No other script and no file of another run is read.
// Output: k3-<part>-<run>-<app>.json (a step that stopped holds "FAILED"), snapshots <part>-*.
const L = require('../K1/lib.js');
const {kit, T, sleep, flat, strip, NOUN, PLURAL, launch, signIn, screen, shot, record, idle, sql} = L;
const {forEachApp, loc, tag, ownServer} = kit;
const zlib = require('zlib');

const PART = process.env.PART || '';
const PK = 'publicknowledge';
const INTERNALS = /SQLSTATE|Stack trace|\.php(:| on line )\d+/; // a server error's own text is never kept
const scrub = (v) => Array.isArray(v) ? v.map(scrub) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, scrub(x)])) : typeof v === 'string' && INTERNALS.test(v) ? '(server error text; not kept)' : v;
const SIDES = ['context', 'appearance', 'languages', 'indexing', 'restrictBulkEmails'];

const png = (w, h, [r, g, b]) => { // a small solid picture
    const crc = (buf) => { let c = 0xffffffff; for (const x of buf) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; } return (c ^ 0xffffffff) >>> 0; };
    const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
    const raw = Buffer.concat(Array.from({length: h}, () => Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({length: w}, () => [r, g, b]).flat())])));
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
};

// the site's home page: its blocks, the list's heading, each entry's parts from top to bottom
const READ_SITE = () => {
    const f = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
    const root = document.querySelector('.page_index_site');
    const out = {url: location.pathname, title: document.title, h1: f(document.querySelector('h1')), siteHome: !!root};
    if (!root) return out;
    out.blocks = [...root.children].map((e) => `${e.className}: ${(f(e) || '').slice(0, 90)}`);
    const list = root.querySelector(':scope > .journals, :scope > .presses, :scope > .servers');
    out.heading = list ? f(list.querySelector('h2')) : null;
    out.listText = list ? f(list).slice(0, 160) : null;
    out.entries = list ? [...list.querySelectorAll(':scope > ul > li')].map((li) => [...li.querySelectorAll('.thumb, h3, .description, ul.links > li')].map((e) => {
        const a = e.querySelector('a'), img = e.querySelector('img');
        return {kind: e.matches('.thumb') ? 'thumb' : e.tagName === 'H3' ? 'name' : e.matches('.description') ? 'description' : e.className, text: f(e).slice(0, 160), href: a ? a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '') : null, img: img ? {alt: img.getAttribute('alt'), w: img.naturalWidth} : undefined, y: Math.round(e.getBoundingClientRect().top + scrollY)};
    })) : [];
    return out;
};

forEachApp(async (fleet) => {
    let app = fleet;
    const OJS = app.name === 'ojs', OMP = app.name === 'omp';
    const N = NOUN[app.name], HOSTED = `Hosted ${PLURAL[app.name]}`;
    const {table, id: ID, settings} = app.contextTables;
    const lock = L.locker(fleet);
    const F = {at: new Date().toISOString()}, browsers = [], t = tag('u59k3');
    const save = () => record(`k3-${PART}`, scrub(F));
    const step = async (n, f) => {
        const t0 = Date.now();
        try { const r = await f(); if (r !== undefined) F[n] = r; } catch (e) { F[n] = {FAILED: flat(e.message, 500)}; console.log(`[k3] ${app.name} ${PART} FAILED ${n}: ${flat(e.message, 260)}`); }
        console.log(`[k3] ${app.name} ${PART} ${n} ${Math.round((Date.now() - t0) / 100) / 10}s`); save(); return F[n];
    };
    const snap = async (page, name) => {
        const s = await screen(page).catch((e) => ({error: flat(e.message, 200), notices: [], text: {}}));
        if (INTERNALS.test(JSON.stringify(s))) record(`${PART}-${name}`, {url: s.url, title: s.title, notices: s.notices, withheld: 'server error text; not kept'});
        else { record(`${PART}-${name}`, s); await shot(page, `${PART}-${name}`).catch(() => {}); }
        await lock.turn(); return s;
    };
    const open = async (who, opts = {}) => {
        const l = await launch(app, opts); browsers.push(l); l.ev = L.watch(l.page);
        if (who) for (let i = 0; ; i++) { try { await signIn(l.page, who); break; } catch (e) { if (i === 2) throw e; await sleep(3000); } }
        await idle(l.page).catch(() => {});
        l.done = async () => { browsers.splice(browsers.indexOf(l), 1); await l.close(); };
        return l;
    };
    const go = async (page, p) => { const r = await page.goto(app.url(p)).catch((e) => ({error: flat(e.message, 160)})); await idle(page).catch(() => {}); return r && r.status ? r.status() : r && r.error ? r.error : null; };
    const WIZ = (id, hash = '', lang = 'en') => `/index.php/index/${lang}/admin/wizard/${id}${hash}`;
    const mk = async (k, {context = {}, ...more} = {}) => {
        const spec = {tag: `${t}${k.toLowerCase()}`, context: {name: `${t} ${k}`, acronym: `K3${k}`, country: 'CA', contactName: `K3 Contact ${k}`, contactEmail: `${t}${k.toLowerCase()}c@mail.test`, ...context}, ...more};
        const r = await fleet.api.createContext(spec);
        return {k, path: spec.tag, id: r.contextId || r.id, name: typeof spec.context.name === 'string' ? spec.context.name : Object.values(spec.context.name)[0]};
    };
    const dropAdmin = (C) => sql(app, `delete from user_user_groups where user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = ${C.id})`);
    // what the install holds for one context, and what changed since
    const held = (id) => ({...JSON.parse(sql(app, `select json_object_agg(setting_name || '[' || coalesce(locale, '') || ']', coalesce(setting_value, '')) from ${settings} where ${ID} = ${id}`)), ...JSON.parse(sql(app, `select json_build_object('row', path || ' ' || enabled || ' ' || primary_locale) from ${table} where ${ID} = ${id}`))});
    const plugs = (id) => sql(app, `select md5(coalesce(string_agg(plugin_name || setting_name || coalesce(setting_value, ''), ',' order by plugin_name, setting_name), '')) from plugin_settings where context_id = ${id}`);
    const changed = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]).map((k) => { const x = a[k] === undefined ? '(none)' : a[k], y = b[k] === undefined ? '(none)' : b[k]; let i = 0; while (i < x.length && x[i] === y[i]) i++; const f = Math.max(0, i - 25); return `${k}: ${JSON.stringify(x.slice(f, f + 90))} -> ${JSON.stringify(y.slice(f, f + 90))}`; });
    const text = async (l, n = 300) => ((await l.count()) ? flat(await l.first().innerText().catch(() => null), n) : null); // no wait for what is not there

    const tabs = (page) => page.evaluate(() => {
        const vis = (e) => e.getClientRects().length > 0;
        const lists = [...document.querySelectorAll('main [role="tablist"]')].filter(vis);
        return {hash: location.hash, rows: lists.map((l) => [...l.querySelectorAll('[role="tab"]')].map((x) => `${x.innerText.trim()} (#${x.id.replace(/-button$/, '')})${x.getAttribute('aria-selected') === 'true' ? ' *' : ''}`))};
    });
    const press = async (page, id) => { await page.locator(`#${id}-button`).first().click(); await idle(page).catch(() => {}); await sleep(500); };
    const side = async (page, id) => { const b = page.locator('#setup-button').first(); if (await b.getAttribute('aria-selected') !== 'true') await press(page, 'setup'); await press(page, id); };
    const panel = (page, id) => page.locator(`[role="tabpanel"]#${id}`).first();
    const formIn = (page, id) => panel(page, id).locator('form').first();
    const controls = (form) => form.evaluate((f) => [...f.querySelectorAll('[id*="-control"], input, select, textarea')].filter((e) => e.matches('input, select, textarea') && e.type !== 'submit' && e.type !== 'hidden').map((e) => {
        const ed = window.tinymce && e.id && window.tinymce.get(e.id);
        const box = ed ? document.getElementById(`${e.id}_ifr`) : e;
        return `${e.id || e.name}${e.type === 'checkbox' || e.type === 'radio' ? `=${e.value}:${e.checked}` : ` = ${(ed ? ed.getContent() : e.value).slice(0, 60)}`}${box && box.getClientRects().length ? '' : ' (hidden)'}`;
    }));
    const offers = (page, id) => panel(page, id).evaluate((p) => {
        const vis = (e) => e.getClientRects().length > 0, tx = (e) => (e.innerText || e.value || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
        return {labels: [...new Set([...p.querySelectorAll('.pkpFormFieldLabel, legend, h2, h3, h4')].filter(vis).map(tx).filter(Boolean))].slice(0, 60), buttons: [...new Set([...p.querySelectorAll('button')].filter(vis).map(tx).filter(Boolean))].slice(0, 40), links: [...new Set([...p.querySelectorAll('a')].filter(vis).map(tx).filter(Boolean))].slice(0, 40)};
    });
    // "Save" alone: what showed beside it and for how long, the page notices, the calls, the refusals
    const pressSave = async (page, ev, form, ms = 4000) => {
        const b = form.getByRole('button', {name: /^(Save|Enregistrer)$/}).last();
        if (await b.isDisabled()) return {pressed: false, ...(await L.readErrors(form))};
        await screen(page).catch(() => {}); // empties the notices read before
        const t0 = Date.now(), tl = [], url = page.url(); await b.click();
        while (Date.now() - t0 < ms) {
            const s = await form.evaluate((f) => { const st = [...f.querySelectorAll('.pkpFormPage__status, .pkpFormPage__footer [role="status"]')].map((e) => e.innerText.trim()).filter(Boolean); const e = [...f.querySelectorAll('.pkpFormPage__footer [role="status"], .pkpFormPage__status')].find((x) => x.innerText.trim()); const bt = [...f.querySelectorAll('.pkpFormPage__footer button')].pop(); const r = e && e.getBoundingClientRect(), q = bt && bt.getBoundingClientRect(); return {st: [...new Set(st)].join(' / '), besideButton: r && q ? Math.abs(r.top + r.height / 2 - q.top - q.height / 2) < 25 : undefined}; }).catch(() => null);
            if (s && (!tl.length || tl[tl.length - 1].st !== s.st)) tl.push({ms: Date.now() - t0, ...s});
            await sleep(60);
        }
        await idle(page).catch(() => {}); const sc = await screen(page).catch(() => ({notices: []}));
        return {timeline: tl, notices: sc.notices, stayed: page.url() === url, ...(await L.readErrors(form)), ...ev.since(t0)};
    };
    const site = async (who, p, name, opts) => { // the site's address in a browser of its own
        const V = await open(who, opts);
        try { const status = await go(V.page, p); if (name) await snap(V.page, name); return {status, ...(await V.page.evaluate(READ_SITE)), h: await text(V.page.locator('h1'), 100)}; } finally { await V.done(); }
    };
    const brief = (r) => ({status: r.status, url: r.url, title: r.title, siteHome: r.siteHome, h: r.h, ...(r.siteHome ? {heading: r.heading, listText: r.listText, n: r.entries.length} : {})});
    const entryOf = (r, name) => (r.entries || []).find((e) => e.some((p) => p.kind === 'name' && p.text === name)) || null;
    const openWizardFromRow = async (page, C) => { await L.landList(page, app); const r = await L.openRow(page, C.id); await r.ctl.getByRole('link', {name: 'Settings wizard', exact: true}).click(); await page.waitForURL(/admin\/wizard\//, {timeout: T}); await L.formReady(page); return r.links; };
    // a site settings side tab's form
    const siteTab = async (page, sub, top = 'setup') => { await go(page, '/index.php/index/en/admin/settings'); await press(page, top); await press(page, sub); const f = formIn(page, sub); await f.getByRole('button', {name: 'Save', exact: true}).first().waitFor({timeout: T}); await sleep(400); return f; };

    const mine = (r) => (r.entries || []).map((e) => (e.find((p) => p.kind === 'name') || {}).text).filter((n) => n.startsWith(t)).map((n) => n.slice(t.length + 1));
    const read = async (who, name, p = '/index.php/index/en') => { const r = await site(who, p, name); return {...brief(r), order: mine(r), ours: Object.fromEntries(mine(r).map((n) => [n, entryOf(r, `${t} ${n}`).map((x) => ({...x, href: x.href && x.href.replace(t, '…')}))]))}; };
    const pressed = async (C, key) => { const V = await open(null); const r = {}; await go(V.page, '/index.php/index/en'); const li = V.page.locator('.page_index_site li').filter({has: V.page.locator('h3 a', {hasText: C.name})}).first(); const links = await li.locator('a').count(); for (let i = 0; i < links; i++) { await go(V.page, '/index.php/index/en'); const a = li.locator('a').nth(i); const n = flat(await a.innerText()) || 'thumbnail'; await a.click(); await V.page.waitForURL((u) => !/index\.php\/index/.test(String(u)), {timeout: T}).catch(() => {}); await idle(V.page); await snap(V.page, `pressed-${key}-${i}`); r[`${i} ${n}`] = {url: strip(V.page.url()).replace(t, '…'), title: await V.page.title(), h1: await text(V.page.locator('.pkp_structure_main h1, .pkp_structure_main h2'), 100)}; } await V.done(); return r; };

    const PARTS = {
        // ============================================================================================ wizard
        async wizard(keys) {
            const S = {};
            await step('seed', async () => { S.W = await mk('W', {users: [{username: `${t}mgr`, roles: ['manager']}, {username: `${t}au`, roles: ['author']}]}); S.N = await mk('N'); S.O = await mk('O'); dropAdmin(S.N); return S; });
            const pkId = Number(sql(app, `select ${ID} from ${table} where path = '${PK}'`));
            const others = () => Object.fromEntries([pkId, S.O.id].map((id) => [id, {h: held(id), p: plugs(id)}]));
            const before = others(), siteNow = () => sql(app, `select md5(string_agg(setting_name || coalesce(locale, '') || coalesce(setting_value, ''), ',' order by setting_name, locale)) from site_settings`), siteBefore = siteNow();
            const others1 = () => step('other journals untouched', async () => { const a = others(); return {journals: Object.keys(before).map((id) => ({id, settings: changed(before[id].h, a[id].h), plugins: before[id].p === a[id].p})), site: siteBefore === siteNow()}; });
            const B = await open('admin'); const {page, ev} = B;
            for (const C of keys.split('').map((k) => S[k])) {
                const who = C.k === 'W' ? 'manager there' : 'no role there', K = C.k;
                await step(`${K} page (${who})`, async () => {
                    const links = await openWizardFromRow(page, C); await snap(page, `${K}-landed`);
                    const trail = page.getByRole('navigation', {name: 'You are here:'});
                    const r = {links, url: strip(page.url()), title: await page.title(), h1: flat(await page.locator('main h1').first().innerText()), trail: await trail.getByRole('listitem').evaluateAll((es) => es.map((e) => `${e.innerText.replace(/\s+/g, ' ').trim()}${e.querySelector('a') ? ' [link]' : ''}`)), tabs: await tabs(page)};
                    r.nameInText = (await page.evaluate(() => document.body.innerText)).includes(C.name);
                    r.trailPressed = {};
                    for (const w of ['Administration', HOSTED]) { await trail.getByRole('link', {name: w, exact: true}).click(); await page.waitForURL((u) => !/wizard/.test(String(u)), {timeout: T}); await idle(page); r.trailPressed[w] = `${strip(page.url())} "${(await text(page.locator('main h1, main h4')))}"`; await go(page, WIZ(C.id)); await L.formReady(page); }
                    return r;
                });
                for (const s of SIDES) await step(`${K} side ${s}`, async () => { await side(page, s); await sleep(600); const sc = await snap(page, `${K}-side-${s}`); return {url: strip(page.url()), text: flat(await panel(page, s).innerText(), 320), ...(await offers(page, s)), nameInText: (await page.evaluate(() => document.body.innerText)).includes(C.name), notices: sc.notices}; });
                await step(`${K} plugins`, async () => {
                    await press(page, 'plugins'); await page.locator('#pluginGridContainer tr.gridRow').first().waitFor({timeout: T}); const r = {tabs: await tabs(page)}; await snap(page, `${K}-installed`);
                    r.list = await page.locator('#pluginGridContainer').evaluate((g) => ({categories: [...g.querySelectorAll('tr.category')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()), rows: g.querySelectorAll('tbody tr.gridRow:not(.category)').length, boxes: g.querySelectorAll('input[type=checkbox]').length, disabledBoxes: g.querySelectorAll('input[type=checkbox]:disabled').length, actions: [...g.querySelectorAll('.header .actions a')].map((a) => a.innerText.trim())}));
                    const row = (n) => page.locator('#pluginGridContainer tr.gridRow').filter({hasText: n}).first(), box = (n) => row(n).locator('input[type=checkbox]').first();
                    const list = async () => { await page.reload(); await page.locator("#plugins-button").first().click(); await row('Web Feed Plugin').waitFor({timeout: T}); await idle(page); await sleep(300); };
                    r.greyed = await page.locator('#pluginGridContainer tr.gridRow:has(input[type=checkbox]:disabled)').evaluateAll((rs) => rs.map((x) => (x.querySelectorAll('td')[0] || {}).innerText.replace(/\s+/g, ' ').trim().slice(0, 40)));
                    await row('Web Feed Plugin').locator('a.show_extras').first().click(); await sleep(600); const ctl = row('Web Feed Plugin').locator('xpath=following-sibling::tr[1]'); r.feedLinks = await ctl.locator('a:visible').allInnerTexts(); const sl = ctl.getByRole('link', {name: 'Settings', exact: true});
                    if (await sl.count()) { await sl.click(); await page.getByRole('dialog').last().locator('form').waitFor({timeout: T}); const w = await snap(page, `${K}-plugin-settings`); r.settingsWindow = flat(w.text.dialog, 300); }
                    for (const n of ['Google Analytics Plugin', 'Web Feed Plugin']) { // one off, one on: a journal's own plugins
                        await list(); const o = {was: await box(n).isChecked()}; await screen(page); const t0 = Date.now(); await box(n).click(); await sleep(1500); await idle(page);
                        o.asked = await text(page.getByRole('dialog').last(), 200); if (o.asked) { const before = ev.dialogs.length; await page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1500); await idle(page); o.windowAfterOk = await text(page.getByRole('dialog').last(), 120); o.alertsAfterOk = ev.dialogs.length - before; }
                        o.now = await box(n).isChecked(); o.notices = (await snap(page, `${K}-box-${n.split(' ')[0]}`)).notices; Object.assign(o, ev.since(t0)); delete o.errs; await list(); o.reloaded = await box(n).isChecked(); r[n] = o;
                    }
                    return r;
                });
                await step(`${K} gallery`, async () => { await press(page, 'gallery'); await sleep(3000); const s = await snap(page, `${K}-gallery`); return {tabs: await tabs(page), text: flat(await panel(page, 'gallery').innerText(), 300), notices: s.notices}; });
                await step(`${K} users`, async () => { await press(page, 'users'); await page.locator('#userGridContainer').waitFor({timeout: T}); await sleep(1500); await snap(page, `${K}-users`); const r = {tabs: await tabs(page), text: flat(await panel(page, 'users').innerText(), 500), rows: await page.locator('#userGridContainer tr.gridRow').count(), ...(await offers(page, 'users'))}; await panel(page, 'users').getByRole('link', {name: 'Add User', exact: true}).click(); await sleep(1500); await idle(page); const s = await snap(page, `${K}-add-user`); r.addUser = flat(s.text.dialog, 200); await page.getByRole('dialog').last().getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {}); await sleep(900); return r; });
            }
            await others1();
            await B.done();
        },

        // ============================================================================================ journal
        async journal() {
            const S = {};
            await step('seed', async () => { S.W = await mk('W'); S.O = await mk('O'); return S; });
            const pkId = Number(sql(app, `select ${ID} from ${table} where path = '${PK}'`));
            const others = () => Object.fromEntries([pkId, S.O.id].map((id) => [id, {h: held(id), p: plugs(id)}])); const before = others();
            const B = await open('admin'); const {page, ev} = B;
            // Rule 17: the "Journal" tab on W
            const journal = async () => { await go(page, WIZ(S.W.id)); return L.formReady(page); };
            const vals = async (f) => ({initials: await f.locator('[id="context-acronym-control-en"]').inputValue(), contact: await f.locator('[id="context-contactName-control"]').inputValue(), enabled: await L.box(f, 'enabled', 'true').isChecked(), description: await page.evaluate(() => { const e = window.tinymce && window.tinymce.get('context-description-control-en'); return e ? e.getContent() : null; })});
            await step('form against "Edit"', async () => { const a = await L.readForm(await journal()); const fx = (r) => r.fields.filter((x) => x.shown).map((x) => x.label); const e = await L.openEdit(page, app, S.W.id); const b = await L.readForm(e); await L.closeX(page).click(); await sleep(900); return {wizard: fx(a), edit: fx(b), same: JSON.stringify(fx(a)) === JSON.stringify(fx(b))}; });
            await step('accepted save', async () => {
                const f = await journal(); await snap(page, 'journal-before'); await L.setText(f, 'acronym-control-en', 'K3SAVED'); await L.setText(f, 'contactName-control', 'K3 Saved'); await L.typeRich(page, f, 'context-description-control-en', 'Typed on the wizard.');
                const s = await pressSave(page, ev, f); await snap(page, 'journal-saved'); const same = await vals(f); await page.reload(); const g = await L.formReady(page); return {save: s, same, reloaded: await vals(g)};
            });
            await step('refused save', async () => { const f = await journal(); await L.setText(f, 'name-control-en', ''); await L.setText(f, 'contactEmail-control', 'nomail'); const s = await pressSave(page, ev, f); await snap(page, 'journal-refused'); await press(page, 'users'); await side(page, 'context'); const back = await L.readErrors(f); return {save: s, backFromUsers: back, held: held(S.W.id)['name[en]']}; });
            const change = async (f) => { await L.typeRich(page, f, 'context-description-control-en', 'UNSAVED '); await L.box(f, 'enabled', 'true').uncheck(); await L.setText(f, 'contactName-control', 'K3 Unsaved'); };
            await step('unsaved, other tabs and back', async () => { const f = await journal(); await change(f); const typed = await vals(f), r = {typed}, d0 = ev.dialogs.length; for (const s of ['indexing', 'languages']) { await side(page, s); } await side(page, 'context'); r.sides = await vals(f); for (const s of ['plugins', 'users']) await press(page, s); await side(page, 'context'); r.tops = await vals(f); r.asked = ev.dialogs.slice(d0);
                await side(page, 'indexing'); const g = formIn(page, 'indexing'); await g.locator('input[type=text], textarea').first().fill('K3 saved beside an unsaved Journal tab'); r.otherSave = (await pressSave(page, ev, g)).timeline.map((x) => x.st); await side(page, 'context'); r.afterOtherSave = await vals(f); r.stored = held(S.W.id)['contactName[]']; await snap(page, 'unsaved-back'); return r; });
            const LEAVE = {
                'trail link': async () => { await page.getByRole('navigation', {name: 'You are here:'}).getByRole('link', {name: HOSTED, exact: true}).click(); },
                'Back': async () => { await page.goBack(); },
                'reload': async () => { await page.reload(); },
                'a typed address': async () => { await page.goto(app.url('/index.php/index/en/admin')); },
            };
            for (const [n, fn] of Object.entries(LEAVE)) for (const caret of ['in the box', 'out of it']) await step(`leaving by ${n}, caret ${caret}`, async () => {
                await openWizardFromRow(page, S.W); const f = L.formOf(page); const i = f.locator('[id="context-contactName-control"]'); await i.click(); await page.keyboard.press('Control+A'); await page.keyboard.type('K3 Left unsaved'); if (caret !== 'in the box') await i.blur();
                const d0 = ev.dialogs.length; await fn(); await sleep(700); await idle(page).catch(() => {}); const s = await snap(page, `left-${n.replace(/ /g, '')}-${caret.slice(0, 3).trim()}`); const at = strip(page.url()), windows = s.text.dialog; if (!/wizard/.test(at)) { await go(page, WIZ(S.W.id)); } const g = await L.formReady(page); return {at, dialogs: ev.dialogs.slice(d0).map((d) => d.t), windows: flat(windows, 100), notices: s.notices, then: (await vals(g)).contact};
            });
            await step('"Appearance", "Languages" and "Plugins" changed there', async () => {
                const r = {}, h0 = held(S.W.id), p0 = plugs(S.W.id); await go(page, WIZ(S.W.id)); await side(page, 'appearance'); const f = formIn(page, 'appearance'); const b = f.locator('input[type=checkbox]:visible').first(); r.box = flat(await b.locator('xpath=ancestor::label[1]').innerText()); await b.click(); r.appearance = (await pressSave(page, ev, f)).timeline.map((x) => x.st); r.changed = changed(h0, held(S.W.id));
                await side(page, 'languages'); const h1 = held(S.W.id), l = page.locator('#languageGridContainer tr.gridRow[id$="fr_CA"] input[type=checkbox]').first(); await l.waitFor({timeout: T}); await l.click(); await sleep(1500); await idle(page); r.languages = {notices: (await snap(page, 'languages-pressed')).notices, changed: changed(h1, held(S.W.id))};
                await press(page, 'plugins'); const g = page.locator('#pluginGridContainer tr.gridRow').filter({hasText: 'Google Analytics Plugin'}).first().locator('input[type=checkbox]'); await g.waitFor({timeout: T}); await g.click(); await sleep(1500); await idle(page); r.pluginsChanged = p0 !== plugs(S.W.id); return r;
            });
            await step('other journals untouched', async () => { const a = others(); return Object.keys(before).map((id) => ({id, settings: changed(before[id].h, a[id].h), plugins: before[id].p === a[id].p})); });
            await step('the journal itself shows what the wizard saved', async () => { await go(page, `/index.php/${S.W.path}/en/management/settings/context`); await sleep(800); await snap(page, 'own-masthead'); const a = await page.locator('[id="masthead-acronym-control-en"]').inputValue().catch(() => null); await go(page, `/index.php/${S.W.path}/en/management/settings/distribution`); await press(page, 'indexing').catch(() => {}); const d = await page.locator('[id="indexing"] form input[type=text], [id="indexing"] form textarea').first().inputValue().catch(() => null); return {initials: a, indexing: d}; });
        },

        // ============================================================================================ addr
        async addr() {
            const S = {}; await step('seed', async () => { S.W = await mk('W', {users: [{username: `${t}mgr`, roles: ['manager']}]}); return S; });
            const B = await open('admin'); const {page, ev} = B;
            for (const [id, parent] of [['setup'], ['context', 'setup'], ['appearance', 'setup'], ['languages', 'setup'], ['indexing', 'setup'], ['restrictBulkEmails', 'setup'], ['plugins'], ['installed', 'plugins'], ['gallery', 'plugins'], ['users']]) await step(`tab ${id}`, async () => {
                await openWizardFromRow(page, S.W); const plain = strip(page.url()); if (parent) await press(page, parent); await press(page, id); const pressed = {url: strip(page.url()), open: (await tabs(page)).rows.map((r) => r.filter((x) => / \*$/.test(x)).join())};
                await page.reload(); await idle(page); await sleep(1000); await snap(page, `reload-${id}`); return {plain, pressed, reloaded: {url: strip(page.url()), open: (await tabs(page)).rows.map((r) => r.filter((x) => / \*$/.test(x)).join())}};
            });
            await B.done();
        },
        async typed() {
            const S = {}; await step('seed', async () => { S.W = await mk('W', {users: [{username: `${t}mgr`, roles: ['manager']}]}); return S; });
            const B = await open('admin'); const {page, ev} = B;
            await step('a reload on "Plugins" after "Users"', async () => { await openWizardFromRow(page, S.W); await press(page, 'plugins'); await press(page, 'gallery'); await press(page, 'users'); await press(page, 'plugins'); const u = strip(page.url()); await page.reload(); await idle(page); await sleep(800); return {u, open: (await tabs(page)).rows.map((r) => r.filter((x) => / \*$/.test(x)).join())}; });
            for (const [k, p] of Object.entries({'#indexing': WIZ(S.W.id, '#indexing'), '#setup/indexing': WIZ(S.W.id, '#setup/indexing'), '#users': WIZ(S.W.id, '#users'), '#plugins/gallery': WIZ(S.W.id, '#plugins/gallery'), '#installed': WIZ(S.W.id, '#installed'), '#gallery': WIZ(S.W.id, '#gallery'), '#nosuchtab': WIZ(S.W.id, '#nosuchtab'), 'no language': `/index.php/index/admin/wizard/${S.W.id}`, '999999': WIZ(999999), '0': WIZ(0), 'abc': WIZ('abc'), 'number and letters': WIZ(`${S.W.id}abc`), 'twenty digits': WIZ('99999999999999999999'), 'no number': '/index.php/index/en/admin/wizard'})) await step(`typed ${k}`, async () => {
                await page.goto('about:blank'); const t0 = Date.now(); const status = await go(page, p); await sleep(700); await snap(page, `typed-${k.replace(/\W+/g, '')}`); const body = flat(await page.locator('body').innerText(), 400); return {status, url: strip(page.url()), title: await page.title(), text: body.slice(0, 200), open: (await tabs(page)).rows.map((r) => r.filter((x) => / \*$/.test(x)).join()), bad: ev.since(t0).bad};
            });
            await step('Back and Forward', async () => { await openWizardFromRow(page, S.W); await press(page, 'appearance'); await press(page, 'users'); const r = [strip(page.url())]; for (const w of ['goBack', 'goBack', 'goForward']) { await page[w](); await idle(page).catch(() => {}); await sleep(900); r.push(`${w}: ${strip(page.url())} ${/wizard/.test(page.url()) ? JSON.stringify((await tabs(page)).rows.map((x) => x.filter((y) => / \*$/.test(y)).join())) : (await text(page.locator('main h1, main h4')))}`); } await snap(page, 'back'); return r; });
            await B.done();
            for (const who of [`${t}mgr`, 'reader.rosa', null]) await step(`who ${who ? who.replace(t, 'its ') : 'signed out'}`, async () => { const V = await open(who); const r = {}; for (const [k, p] of [['its number', WIZ(S.W.id)], ['999999', WIZ(999999)]]) { const s = await go(V.page, p); await snap(V.page, `who-${who ? who.replace(/\W/g, '').replace(t, '') : 'out'}-${k.replace(/ /g, '')}`); r[k] = {s, url: strip(V.page.url()).slice(0, 90), text: flat(await V.page.locator('main, body').first().innerText(), 200)}; } await V.done(); return r; });
        },

        // ============================================================================================ lang
        async lang(keys) {
            const S = {}, fr = {primaryLocale: 'fr_CA', supportedLocales: ['en', 'fr_CA']};
            await step('seed', async () => {
                if (keys.includes('A')) S.A = await mk('A', {context: {...fr, name: {fr_CA: `${t} A fr`}, acronym: {fr_CA: 'K3AF'}, description: {fr_CA: '<p>A en français</p>'}, supportedFormLocales: ['fr_CA']}}); // nothing in English
                if (keys.includes('B')) S.B = await mk('B', {context: {...fr, name: {fr_CA: `${t} B fr`, en: `${t} B en`}, acronym: {fr_CA: 'K3BF', en: 'K3BE'}, supportedFormLocales: ['fr_CA']}}); // English title and initials stored
                if (keys.includes('C')) S.C = await mk('C', {context: {...fr, name: {fr_CA: `${t} C fr`, en: `${t} C en`}, acronym: {en: 'K3CE'}, supportedFormLocales: ['fr_CA', 'en']}}); // both, no French initials
                if (keys.includes('E')) S.E = await mk('E', {context: {supportedLocales: ['en', 'fr_CA']}}); // control: English first
                return S;
            });
            const B = await open('admin'); const {page, ev} = B;
            const create = async (k, v) => { // on "Create Journal"
                const f = await L.openCreate(page, app); const p = `${t}${k.toLowerCase()}`; await L.fill(page, f, {contactName: `K3 Contact ${k}`, contactEmail: `${p}c@mail.test`, country: 'Canada', path: p, primary: 'fr_CA', enabled: true, ...v}); await snap(page, `create-${k}`);
                const s = await L.pressSave(page, f, ev, (pg, n) => snap(pg, n), `created-${k}`); const id = Number(sql(app, `select ${ID} from ${table} where path = '${p}'`)); S[k] = {k, path: p, id, name: v.name};
                return {status: s.status, errors: s.errors, foot: s.foot, landed: s.url, stored: Object.entries(held(id)).filter(([x]) => /^(name|acronym|supported\w*Locales|row)/.test(x)).map(([x, y]) => `${x}=${y}`)};
            };
            if (keys.includes('F')) await step('create F: both languages, named in both', () => create('F', {name: `${t} F en`, nameFr: `${t} F fr`, acronym: 'K3FE', acronymFr: 'K3FF', langs: ['en', 'fr_CA']}));
            if (keys.includes('G')) await step('create G: French alone, named in English alone', () => create('G', {name: `${t} G en`, acronym: 'K3GE', langs: ['fr_CA']}));
            const look = async (f) => { const r = await L.readForm(f); return {shown: r.fields.filter((x) => x.shown).map((x) => x.label), languageBar: r.localeButtons, hidden: (await controls(f)).filter((x) => /\(hidden\)/.test(x)), bar: await text(f.locator('.pkpFormLocales'))}; };
            for (const k of keys) {
                await step(`${k} wizard`, async () => {
                    const C = S[k], h0 = held(C.id), r = {}; await openWizardFromRow(page, C); let f = L.formOf(page); await snap(page, `${k}-wizard`); r.journal = await look(f); const bt = await page.evaluate(() => document.body.innerText); r.nameOnPage = sql(app, `select string_agg(setting_value, '~') from ${settings} where ${ID} = ${C.id} and setting_name = 'name'`).split('~').filter((n) => bt.includes(n)).length + (await controls(f)).filter((x) => x.includes('name-control') && !/hidden/.test(x)).length;
                    r.saveUntouched = await pressSave(page, ev, f); await snap(page, `${k}-wizard-saved`); r.changedByUntouched = changed(h0, held(C.id));
                    await go(page, WIZ(C.id)); f = await L.formReady(page); await L.setText(f, 'contactName-control', `K3 New ${k}`); r.saveContact = await pressSave(page, ev, f); r.changedByContact = changed(h0, held(C.id)); await page.reload(); f = await L.formReady(page); r.contactReloaded = await f.locator('[id="context-contactName-control"]').inputValue();
                    return r;
                });
                await step(`${k} wizard "Search Indexing"`, async () => { const C = S[k], h0 = held(C.id); await side(page, 'indexing'); const f = formIn(page, 'indexing'); const s = await snap(page, `${k}-indexing`); const r = {text: flat(await panel(page, 'indexing').innerText(), 400), ...(await look(f)), notices: s.notices}; r.save = await pressSave(page, ev, f); await snap(page, `${k}-indexing-saved`); r.changed = changed(h0, held(C.id)); return r; });
                await step(`${k} wizard "Appearance"`, async () => { const C = S[k], h0 = held(C.id); await side(page, 'appearance'); await sleep(600); const f = formIn(page, 'appearance'); await snap(page, `${k}-appearance`); const r = await look(f); const s = await pressSave(page, ev, f); return {...r, save: s.timeline && s.timeline.map((x) => x.st), foot: s.foot, changed: changed(h0, held(C.id))}; });
                await step(`${k} "Edit"`, async () => { const C = S[k], h0 = held(C.id); await L.landList(page, app); const o = await L.openRow(page, C.id); await o.ctl.getByRole('link', {name: 'Edit', exact: true}).click(); const f = await L.formReady(page); await snap(page, `${k}-edit`); const r = await look(f); await L.setText(f, 'contactName-control', `K3 Edited ${k}`); const t0 = Date.now(); await f.getByRole('button', {name: 'Save', exact: true}).last().click(); await page.getByRole('dialog').last().waitFor({state: 'hidden', timeout: 6000}).catch(() => {}); await sleep(500); const open = await page.getByRole('dialog').count(); const s = await snap(page, `${k}-edit-saved`); r.save = open && await f.count() ? {windowOpen: true, ...(await L.readErrors(f)), notices: s.notices} : {windowOpen: false}; r.calls = ev.since(t0).posts; r.changed = changed(h0, held(C.id)); if (open) await L.closeX(page).click().catch(() => {}); await sleep(900); return r; });
                await step(`${k} its own Settings`, async () => { const C = S[k], r = {}; await go(page, `/index.php/${C.path}/en/management/settings/context`); await sleep(900); const f = page.locator('form:visible').first(); await snap(page, `${k}-own-masthead`); r.masthead = {bar: await text(f.locator('.pkpFormLocales')), boxes: (await controls(f)).filter((x) => /masthead-(name|acronym|abbreviation|description|about)-control/.test(x))}; await go(page, `/index.php/${C.path}/en/management/settings/distribution`); await press(page, 'indexing').catch(() => {}); r.indexing = (await controls(page.locator('[id="indexing"] form').first())).map((x) => x.slice(0, 90)); await snap(page, `${k}-own-indexing`); return r; });
            }
            if (S.C) await step('the French button of C', async () => { await openWizardFromRow(page, S.C); const f = L.formOf(page); await f.locator('.pkpFormLocales button').first().click(); await sleep(600); await snap(page, 'C-french-shown'); const c = await controls(f); await L.setText(f, 'name-control-en', ''); const s = await pressSave(page, ev, f); return {controls: c, emptyEnglishTitle: {errors: s.errors, foot: s.foot}}; });
            if (S.C) await step('the French box alone emptied in C', async () => { await go(page, WIZ(S.C.id)); const f = await L.formReady(page); await L.showLanguage(f, 'French', 'fr_CA'); const h0 = held(S.C.id); await L.setText(f, 'name-control-fr_CA', ''); const s = await pressSave(page, ev, f); await snap(page, 'C-french-emptied'); const r = {errors: s.errors, foot: s.foot, st: s.timeline && s.timeline.map((x) => x.st), posts: s.posts, bad: s.bad, changed: changed(h0, held(S.C.id))}; return r; });
            await B.done();
            for (const k of ['A', 'B', 'G'].filter((x) => keys.includes(x))) await step(`${k} wizard read in French`, async () => { const V = await open('admin'); await go(V.page, WIZ(S[k].id, '', 'fr_CA')); const f = await L.formReady(V.page); const h0 = held(S[k].id); await snap(V.page, `${k}-wizard-fr`); const r = await look(f); const s = await pressSave(V.page, V.ev, f); await snap(V.page, `${k}-wizard-fr-saved`); await side(V.page, 'indexing'); r.indexing = await look(formIn(V.page, 'indexing')); await V.done(); return {...r, save: {st: s.timeline && s.timeline.map((x) => x.st), errors: s.errors, foot: s.foot, save: s.save, notices: s.notices}, changed: changed(h0, held(S[k].id))}; });
        },

        // ============================================================================================ list
        async list() {
            const S = {}; const both = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};
            await step('seed', async () => {
                S.Z = await mk('Zulu', {context: {description: '<p>K3 summary <em>of</em> Zulu.</p>'}, users: [{username: `${t}mgr`, roles: ['manager']}], ...(OJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {})});
                S.A = await mk('Alpha', {users: [{username: `${t}amgr`, roles: ['manager']}]}); S.H = await mk('Hidden', {context: {enabled: false}});
                S.D = await mk('Duo', {context: {...both, name: {en: `${t} Duo en`, fr_CA: `${t} Duo fr`}, acronym: {en: 'K3DE', fr_CA: 'K3DF'}, description: {en: '<p>Duo in English</p>', fr_CA: '<p>Duo en français</p>'}}});
                S.F = await mk('Franc', {context: {supportedLocales: ['en', 'fr_CA'], primaryLocale: 'fr_CA', supportedFormLocales: ['fr_CA'], name: {fr_CA: `${t} Franc`}, acronym: {fr_CA: 'K3FR'}, description: {fr_CA: '<p>Seulement en français</p>'}}}); return S;
            });
            const B = await open('admin'); const {page, ev} = B;
            await step('made on "Create Journal"', async () => { const f = await L.openCreate(page, app); const one = await L.box(f, 'supportedLocales', 'en').count(); await L.fill(page, f, {name: `${t} Made`, acronym: 'K3MD', contactName: 'K3 Made', contactEmail: `${t}mdc@mail.test`, country: 'Canada', path: `${t}made`, description: 'Typed on Create.', enabled: true, ...(one ? {langs: ['en'], primary: 'en'} : {})}); const s = await L.pressSave(page, f, ev, (pg, n) => snap(pg, n), 'created'); S.M = {name: `${t} Made`, path: `${t}made`}; return {status: s.status, landed: s.url, errors: s.errors}; });
            for (const [k, who] of [['signed out', null], ['Reader', 'reader.rosa'], ['its Journal Manager', `${t}mgr`], ['Site Administrator', 'admin']]) await step(`home ${k}`, () => read(who, `home-${k.replace(/\W/g, '')}`));
            await step('same for all', async () => { const k = Object.keys(F).filter((x) => /^home /.test(x)); return k.map((x) => `${x}: ${JSON.stringify(F[x].ours) === JSON.stringify(F[k[0]].ours)}`); });
            await step('home in French', () => read(null, 'home-fr', '/index.php/index/fr_CA'));
            await step('links of Alpha pressed', () => pressed(S.A, 'Alpha'));
            await step('links of Made pressed', () => pressed(S.M, 'Made'));
            await B.done();
        },
        async listset() { // Settings 2 and 6, each in the journal's own Settings as its Journal Manager
            const S = {}; await step('seed', async () => { S.Z = await mk('Zulu', {context: {description: '<p>K3 summary of Zulu.</p>'}, users: [{username: `${t}mgr`, roles: ['manager']}], ...(OJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {})}); S.A = await mk('Alpha', {users: [{username: `${t}amgr`, roles: ['manager']}]}); return S; });
            await step('"Journal Summary" set and emptied on Masthead', async () => {
                const M = await open(`${t}amgr`), r = {}; const id = 'masthead-description-control-en';
                const set = async (text) => { await go(M.page, `/index.php/${S.A.path}/en/management/settings/context`); const f = M.page.locator('form:visible').first(); await M.page.waitForFunction((x) => { const e = window.tinymce && window.tinymce.get(x); return !!(e && e.initialized); }, id, {timeout: T}); await M.page.frameLocator(`[id="${id}_ifr"]`).locator('body').click(); await M.page.keyboard.press('Control+A'); await M.page.keyboard.press('Delete'); if (text) await M.page.keyboard.type(text); await f.locator('[id="masthead-acronym-control-en"]').focus(); const s = await pressSave(M.page, M.ev, f); return {st: s.timeline && s.timeline.map((x) => x.st), errors: s.errors}; };
                r.set = await set('K3 summary of Alpha from Masthead.'); r.withIt = (await read(null, 'home-alpha-described')).ours.Alpha; r.emptied = await set(''); r.without = (await read(null, 'home-alpha-emptied')).ours.Alpha; await M.done(); return r;
            });
            await step('thumbnail on Zulu', async () => {
                const M = await open(`${t}mgr`), r = {}; const fld = `${N.toLowerCase()}Thumbnail`; await go(M.page, `/index.php/${S.Z.path}/en/management/settings/website`); await press(M.page, 'appearance'); await M.page.locator('#appearance').getByRole('tab', {name: 'Setup', exact: true}).first().click(); await idle(M.page); await sleep(800);
                const up = M.page.waitForResponse((x) => /temporaryFiles/.test(x.url()), {timeout: 15_000}).catch(() => null); await M.page.locator(`[id="appearanceSetup-${fld}-hiddenFileId-en"]`).setInputFiles({name: 'k3.png', mimeType: 'image/png', buffer: png(120, 120, [120, 30, 160])}); r.upload = ((await up) || {status: () => null}).status(); await sleep(1500);
                const s = await pressSave(M.page, M.ev, M.page.locator('#appearance-setup form').first()); r.save = s.timeline && s.timeline.map((x) => x.st); await snap(M.page, 'thumb-saved'); await M.done(); r.entries = (await read(null, 'home-thumb')).ours; r.Zulu = r.entries.Zulu; r.Alpha = r.entries.Alpha; delete r.entries; return r;
            });
            await step('links of Zulu pressed', () => pressed(S.Z, 'Zulu'));
        },

        // ============================================================================================ site (ownServer)
        async site(what) {
            const S = {};
            await step('seed', async () => { S.Z = await mk('Zulu', {users: [{username: `${t}mgr`, roles: ['manager']}]}); S.B = await mk('Bravo'); S.H = await mk('Hidden', {context: {enabled: false}}); S.W = await mk('Wiz'); return S; });
            const own = await ownServer(fleet); app = own.app; await lock.give(); lock.turn = async () => {}; // the copy is this script's alone
            try {
                const A = await open('admin'); const {page, ev} = A; const SITE = {bare: '/', 'index.php/index': '/index.php/index', 'index/en': '/index.php/index/en', 'index/index': '/index.php/index/index'};
                const everyone = async (key, {all = false} = {}) => { const r = {}; for (const [k, who] of [['signed out', null], ['Reader', 'reader.rosa'], ['Journal Manager', 'manager.maya'], ['Site Administrator', 'admin']]) for (const [a, p] of Object.entries(SITE)) { if (!all && who && a !== 'index.php/index') continue; r[`${k}, ${a}`] = brief(await site(who, p, a === 'index.php/index' ? `${key}-${k.replace(/\W/g, '')}` : null)); } return r; };
                const textField = async (f, id, text) => { await page.waitForFunction((x) => { const e = window.tinymce && window.tinymce.get(x); return !!(e && e.initialized); }, id, {timeout: T}); await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click(); await page.keyboard.type(text); await f.locator('button').last().focus(); };
                const redirect = async (v) => { const f = await siteTab(page, 'settings'); const sel = f.locator('#siteConfig-redirectContextId-control'); const nm = f.locator('#siteConfig-title-control-en'); if (!(await nm.inputValue())) await nm.fill('K3 Site'); const options = (await sel.locator('option').allInnerTexts()).map((x) => x.trim()).filter((x) => !x || x.startsWith(t) || /Public Knowledge/.test(x)).map((x) => x.replace(t, '…')); await sel.selectOption(v ? {value: String(v)} : {index: 0}); const s = await pressSave(page, ev, f); return {label: flat(await f.locator('label[for="siteConfig-redirectContextId-control"]').innerText().catch(() => null)), options, st: s.timeline && s.timeline.map((x) => x.st), errors: s.errors}; };
                const enable = async (C, on) => { const f = await L.openEdit(page, app, C.id); const country = f.locator('select[name="country"]').first(); if (!(await country.inputValue())) await L.pickCountry(f, 'Canada'); await L.box(f, 'enabled', 'true').setChecked(on); await f.getByRole('button', {name: 'Save', exact: true}).last().click(); await page.getByRole('dialog').last().waitFor({state: 'hidden', timeout: T}); await sleep(700); return sql(app, `select path from ${table} where enabled = 1 order by seq`).split('\n').map((x) => x.replace(t, '…')).slice(0, 5); };
                const P = {id: Number(sql(app, `select ${ID} from ${table} where path = '${PK}'`)), path: PK};
                if (what === 'home') {
                await step('no Site Name', async () => { const r = await site(null, '/index.php/index/en', 'plain'); return {title: r.title, h1: r.h1, blocks: r.blocks}; });
                await step('Site Name, About the Site, an announcement', async () => {
                    const r = {}; let f = await siteTab(page, 'settings'); await f.locator('#siteConfig-title-control-en').fill('K3 Site'); r.name = (await pressSave(page, ev, f)).timeline.map((x) => x.st); f = await siteTab(page, 'info'); await textField(f, 'siteInfo-about-control-en', 'K3 about the site.'); r.about = (await pressSave(page, ev, f)).timeline.map((x) => x.st);
                    f = await siteTab(page, 'announcement-settings', 'announcements'); await f.locator('input[name="enableAnnouncements"]').first().check(); await sleep(400); const n = f.locator('input[name="numAnnouncementsHomepage"]:not([type="checkbox"])').first(); if (await n.count()) await n.fill('1'); r.annOn = (await pressSave(page, ev, f)).timeline.map((x) => x.st);
                    await go(page, '/index.php/index/en/admin/settings'); await press(page, 'announcements'); await press(page, 'announcement-items'); await panel(page, 'announcement-items').getByRole('button', {name: 'Add Announcement', exact: true}).click(); const d = page.getByRole('dialog').last(); await d.locator('.pkpFormPage__footer').waitFor({timeout: T}); await sleep(900); await d.locator('input.pkpFormField__input, input[type=text]').first().fill('K3 site announcement'); await d.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(2500);
                    const h = await site(null, '/index.php/index/en', 'dressed'); r.home = {title: h.title, h1: h.h1, blocks: h.blocks}; return r;
                });
                await step('two or more enabled, no redirect', () => everyone('many', {all: true}));
                await step('redirect to Bravo', async () => ({save: await redirect(S.B.id), lands: await everyone('redirected', {all: true})}));
                }
                if (what === 'count') {
                await step('redirect to Bravo, first', () => redirect(S.B.id));
                await step('only three left enabled', async () => { sql(app, `update ${table} set enabled = 0 where path not in ('${PK}', '${S.B.path}', '${S.Z.path}')`); return {lands: await everyone('three', {})}; });
                await step('two enabled, blank', async () => ({left: await enable(S.Z, false), blank: await redirect(null), lands: await everyone('two')}));
                await step('redirect to Bravo again', () => redirect(S.B.id));
                await step('one enabled, the redirect on the other', async () => ({left: await enable(S.B, false), lands: await everyone('one-redirect', {all: true})}));
                await step('none enabled, the redirect still chosen', async () => ({left: await enable(P, false), lands: await everyone('none-redirect', {all: true})}));
                await step('none enabled, Site Settings', async () => { const f = await siteTab(page, 'settings'); const s1 = await snap(page, 'none-site-settings'); return {labels: (await L.readForm(f)).fields.filter((x) => x.shown).map((x) => x.label), redirectBoxes: await f.locator('#siteConfig-redirectContextId-control').count(), notices: s1.notices}; });
                await step('one enabled again, the redirect blanked, then none', async () => ({one: await enable(P, true), blank: await redirect(null), left: await enable(P, false)}));
                await step('none enabled, blank', async () => ({lands: await everyone('none', {all: true}), french: brief(await site(null, '/index.php/index/fr_CA', 'none-fr'))}));
                await step('none enabled, the whole page', async () => { const r = await site(null, '/index.php/index/en', null); return {title: r.title, h1: r.h1, blocks: r.blocks, listText: r.listText}; });
                await step('one enabled, blank', async () => ({left: await enable(P, true), lands: await everyone('one', {all: true})}));
                await step('two enabled again', async () => ({left: await enable(S.B, true), lands: await everyone('two-again')}));
                }
                if (what !== 'bulk') return;
                // Settings 7, and A4's "Restrict Bulk Emails"
                const bulkTab = async (key) => { await go(page, WIZ(S.W.id)); await side(page, 'restrictBulkEmails'); await snap(page, `bulk-${key}`); return {text: flat(await panel(page, 'restrictBulkEmails').innerText(), 800), form: await panel(page, 'restrictBulkEmails').locator('form').count(), boxes: await panel(page, 'restrictBulkEmails').locator('input[type=checkbox]').count()}; };
                const siteBulk = async (on) => { const f = await siteTab(page, 'bulkEmails'); const b = f.locator(`input[name="enableBulkEmails"][value="${S.W.id}"]`); const r = {ticked: await f.locator('input[name="enableBulkEmails"]:checked').count(), was: await b.isChecked()}; await b.setChecked(on); r.st = (await pressSave(page, ev, f)).timeline.map((x) => x.st); return r; };
                await step('bulk off', async () => { const r = await bulkTab('off'); await panel(page, 'restrictBulkEmails').getByRole('link').first().click(); await page.waitForURL(/admin\/settings/, {timeout: T}); await idle(page); await sleep(900); await snap(page, 'bulk-off-link'); return {...r, link: {url: strip(page.url()), tabs: await tabs(page)}}; });
                await step('bulk on', async () => ({site: await siteBulk(true), tab: await bulkTab('on')}));
                await step('bulk: save, path changed, save, reload, save', async () => {
                    const r = {}, f = () => formIn(page, 'restrictBulkEmails'); const stored = () => held(S.W.id)['disableBulkEmailUserGroups[]']; const b = (i) => f().locator('input[type=checkbox]').nth(i);
                    await b(0).check(); r.first = (await pressSave(page, ev, f())).timeline.map((x) => x.st); r.stored1 = stored();
                    await side(page, 'context'); const j = L.formOf(page); await L.setText(j, 'urlPath-control', `${S.W.path}n`); const p = await pressSave(page, ev, j, 7000); r.path = {st: p.timeline.map((x) => x.st), posts: p.posts}; await side(page, 'restrictBulkEmails'); await b(1).check(); const s = await pressSave(page, ev, f(), 2500); await snap(page, 'bulk-after-path'); r.after = {timeline: s.timeline, notices: s.notices, bad: s.bad}; r.stored2 = stored();
                    await side(page, 'context'); await L.setText(j, 'contactName-control', 'K3 after path'); const q = await pressSave(page, ev, j, 2500); r.journalAfter = {timeline: q.timeline, notices: q.notices, bad: q.bad};
                    await page.reload(); await L.formReady(page); await side(page, 'restrictBulkEmails'); await b(1).check(); const u = await pressSave(page, ev, f()); r.reloaded = {st: u.timeline.map((x) => x.st), bad: u.bad}; r.stored3 = stored(); return r;
                });
                await step('bulk off again', async () => ({site: await siteBulk(false), tab: await bulkTab('off-again')}));
            } finally { for (const b of [...browsers]) await b.done().catch(() => {}); own.close(); app = fleet; }
        },
    };
    const RUN = {wizardW: () => PARTS.wizard('W'), wizardN: () => PARTS.wizard('N'), journal: PARTS.journal, addr: PARTS.addr, typed: PARTS.typed, langAB: () => PARTS.lang('AB'), langCE: () => PARTS.lang('CE'), langFG: () => PARTS.lang('FG'), list: PARTS.list, listset: PARTS.listset, sitehome: () => PARTS.site('home'), sitecount: () => PARTS.site('count'), sitebulk: () => PARTS.site('bulk')};
    if (!RUN[PART]) throw new Error(`PART= one of ${Object.keys(RUN).join(', ')}`);
    await lock.take();
    try { F.tag = t; await RUN[PART](); } finally { for (const b of [...browsers]) await b.done().catch(() => {}); save(); await lock.give(); }
});
