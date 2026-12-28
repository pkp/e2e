// U20 on stable-3_5_0, claim check chunk K5: the three plugin rows, "Google Analytics Plugin", its window, its script, the neighbours.
// Spec: lines/stable-3_5_0/docs/specs/U20-search-engine-metadata-and-analytics.md: Actors (the three plugin rows); Fields (the plugins table,
// the settings window); Rules 18-23; Settings 5, 6; Cross-feature; register A2, A3; notes a, b, d, k, q1, q20-q24, f-a2, f-a3.
//
// Run (each app twice, PROBE_RUN=s1 then s2; one script, no other file; about ten minutes an app):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U20-stable-3_5_0 PROBE_AGENT=ccK5 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U20-stable-3_5_0/K5/k5.js
// PART= one or more of (comma separated; default all, this order). `seed` writes outFile('k5-state.json'), which the others read, so a part
// alone needs a seed of the same PROBE_RUN; RESEED=1 seeds afresh. `win` leaves the plugin on with G-TEST12345, which the later parts need.
//   seed     contexts K (one published item with a PDF and an HTML file) and X (the Site Administrator there as a Reader only)
//   create   a journal made on "Create Journal": its three rows, its pages
//   win      K as its manager: the rows on a new context, ticked with no number, the window, "OK" on each value, its ways out
//   after    the page left once the window is closed: what each way of closing it leaves behind
//   pages    the script: public, editorial and site pages, another context
//   roles    K's plugin rows per permission level: each manager-level account switches the three boxes and opens the window
//   off      "Disable": its question refused and accepted, the row, the pages, the number kept
//   wizard   the Settings Wizard's "Plugins" tab on K and X: the three boxes, the window saved from there (on X, the Site Administrator has no
//            manager-level role); the manager at its address
//   site     Administration > "Site Settings" > "Plugins": the box, its row, the site's and a journal's pages; the list put back
//   onesite  the kit's ownServer(): the same page on a site with two contexts, one and none
//   cross    OAI beside the sitemap and the tags (the indexing plugins on and off); the sitemap's series and languages
// publicknowledge is read only. Facts: k5-facts-<run>-<app>.json. No assertions: the script records, the reader judges.
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql, ownServer} = require('../../../probe');

const T = 30_000;
const ALL = ['seed', 'create', 'win', 'after', 'pages', 'roles', 'off', 'wizard', 'site', 'onesite', 'cross'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const on = (p) => PARTS.includes(p);
const T0 = Date.now();
const log = (...a) => console.log(`[k5 +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const GA = 'Google Analytics Plugin', GS = 'Google Scholar Indexing Plugin', DC = 'Dublin Core Indexing Plugin';
const NAMES = [DC, GS, GA];
const NUM = 'G-TEST12345';

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const STATE = outFile('k5-state.json');
    const S = process.env.RESEED !== '1' && fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};
    const save = () => fs.writeFileSync(STATE, JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('k5-facts', {[k]: v}, {merge: true}); log(`[${app.name} ${k}] recorded`); };
    const strip = (u) => (u || '').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '');
    const cu = (ctx, p = '') => app.url(`/index.php/${ctx}${p}`);
    const {table: TABLE, id: IDCOL} = app.contextTables;
    const gaDb = (id) => sql(app, `select setting_name || '=' || coalesce(setting_value,'') from plugin_settings where plugin_name='googleanalyticsplugin' and ${id === null ? 'context_id is null' : `context_id=${Number(id)}`} order by 1`).split('\n').filter(Boolean);
    const itemPath = (id) => (isOJS ? `/article/view/${id}` : isOMP ? `/catalog/book/${id}` : `/preprint/view/${id}`);
    const existing = isOPS ? [GS, GA] : NAMES;

    await app.api.bootstrapProbe(app.contextPath);
    let {page, close} = await launch(app);
    let answer = 'accept';
    let dialogs = [], google = [], fails = [];
    const wire = (p) => {
        p.on('dialog', (d) => { dialogs.push(`${d.type()}: ${flat(d.message(), 200)} -> ${answer}`); d[answer]().catch(() => {}); });
        p.context().on('response', (r) => { if (r.status() >= 500 && !/plugin-gallery-grid/.test(r.url())) fails.push(`${r.status()} ${r.request().method()} ${strip(r.url()).slice(0, 160)}`); });
        p.on('pageerror', (e) => fails.push(`script ${flat(e.message, 200)}`));
        p.context().on('request', (r) => { if (/google/.test(new URL(r.url()).hostname)) google.push(r.url().slice(0, 110)); });
    };
    wire(page);
    /** Runs fn and adds what the browser asked, and what failed, during it. */
    async function watched(fn) { dialogs = []; fails = []; const r = (await fn()) || {}; return {...r, ...(dialogs.length ? {dialogs: [...dialogs]} : {}), ...(fails.length ? {fails: [...fails]} : {})}; }

    async function snap(name, extra = {}, {png = false} = {}) {
        let s; try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 200)}; }
        Object.assign(s, extra); record(name, s); if (png) await shot(page, name).catch(() => {}); return s;
    }
    async function sect(name, fn) {
        if (!on(name)) return; log(`== ${name}`);
        const o = {}; try { await fn(o); } catch (e) { answer = 'accept'; fact(`${name}.partial`, o); log(`[${name} FAILED]`, flat(e.stack, 500)); fact(`${name}.FAILED`, flat(e.message, 600)); await snap(`zz-failed-${name}`, {}, {png: true}).catch(() => {}); }
    }
    const as = async (user, ctx) => { answer = 'accept'; await signIn(page, user, ctx ? {contextPath: ctx} : {}); await idle(page); };
    const visitor = async () => { answer = 'accept'; await signOut(page).catch(() => {}); };
    const go = async (url) => { const r = await page.goto(url).catch((e) => ({err: flat(e.message, 120)})); await idle(page).catch(() => {}); return r; };
    const deniedText = async () => ((await page.locator('body').innerText().catch(() => '')).match(/The current role does not have access to this operation\.?/) || [null])[0];

    // ------------------------------------------------------------------ the source the server sent
    async function raw(url) {
        const r = await page.request.get(url).catch((e) => ({err: flat(e.message, 200)}));
        if (r.err) return {asked: strip(url), err: r.err};
        const body = /html|xml/.test(r.headers()['content-type'] || '') ? await r.text() : '';
        return {asked: strip(url), final: strip(r.url()), status: r.status(), title: flat((body.match(/<title>([\s\S]*?)<\/title>/) || [])[1], 80), gtag: (body.match(/https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=/g) || []).length,
            number: (body.match(/'dataLayer', '([^']*)'/) || [])[1] || null, dc: (body.match(/<meta name="DC\./g) || []).length, citation: (body.match(/<meta name="citation_/g) || []).length};
    }
    const short = async (url) => { const r = await raw(url); return `${r.status} gtag=${r.gtag} number=${r.number}${r.final !== r.asked ? ` -> ${r.final}` : ''} "${r.title}"`; };

    // ------------------------------------------------------------------ the plugin rows
    const pRow = (name) => page.locator('tr.gridRow').filter({hasText: name}).first();
    async function readRow(name) {
        const row = pRow(name);
        if (!(await row.count())) return {present: false};
        const r = await row.evaluate((el) => {
            const box = el.querySelector('input[type=checkbox]'); const cells = [...el.querySelectorAll('td')].map((td) => td.innerText.replace(/\s+/g, ' ').trim());
            const cat = document.getElementById((el.closest('tbody') || {}).id);
            return {present: true, cells, ticked: box ? box.checked : null, boxEnabled: box ? !box.disabled : null, group: cat ? cat.innerText.replace(/\s+/g, ' ').trim().slice(0, 28) : null, arrow: !!el.querySelector('a.show_extras')};
        });
        if (r.arrow) {
            await row.locator('a.show_extras').first().click(); await sleep(500);
            r.actions = (await row.locator('xpath=following-sibling::tr[1]').getByRole('link').allInnerTexts()).map((x) => x.trim()).filter(Boolean);
            await row.locator('a.hide_extras').first().click().catch(() => {}); await sleep(300);
        }
        return r;
    }
    const readRows = async () => { const o = {}; for (const n of NAMES) o[n] = await readRow(n); return o; };
    const box = (name) => pRow(name).getByRole('checkbox').first();
    const question = () => page.locator('[role="dialog"]:visible').filter({hasText: 'Are you sure'}).last();
    /** Presses the row's box; a question is answered with `reply`. */
    async function press(name, reply = 'OK') {
        return watched(async () => {
            const was = await box(name).isChecked();
            const w = page.waitForResponse((r) => /plugin-grid\/(enable|disable)/i.test(r.url()), {timeout: was && reply !== 'OK' ? 4000 : T}).catch(() => null);
            await box(name).click({noWaitAfter: true}); await sleep(900);
            let asked = null;
            if (await question().count()) { asked = flat(await question().innerText(), 200); await question().getByRole('button', {name: reply, exact: true}).click(); }
            const resp = await w; await sleep(700); await idle(page);
            const s = await screen(page);
            return {was, asked, request: resp ? `${resp.status()} ${strip(resp.url()).replace(/^.*plugin-grid\//, '').replace(/csrfToken=[^&]+/, '')}` : 'none', notices: s.notices, now: await box(name).isChecked().catch(() => null)};
        });
    }
    const pluginsTab = async () => { await page.locator('#plugins-button').click(); await idle(page); await pRow(GS).waitFor({timeout: T}); await sleep(400); };
    async function openPlugins(ctx) { await page.goto('about:blank'); await go(cu(ctx, '/management/settings/website')); await pluginsTab(); }

    // ------------------------------------------------------------------ the window
    const form = () => page.locator('#gaSettingsForm');
    const num = () => form().locator('input[name="googleAnalyticsSiteId"]');
    const isOpen = async () => (await form().count()) > 0 && form().isVisible().catch(() => false);
    async function readWin() {
        if (!(await isOpen())) return {open: false};
        return form().evaluate((f) => {
            const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
            const d = f.closest('[role=dialog]') || document.body; const b = f.querySelector('input[name="googleAnalyticsSiteId"]');
            return {open: true, value: b.value, text: t(f), title: t(d.querySelector('h1, h2')), type: b.type, maxlength: b.getAttribute('maxlength'),
                under: [...f.querySelectorAll(`label[for="${b.id}"], .error`)].filter((e) => e !== b && e.offsetWidth).map((e) => `${e.tagName.toLowerCase()} ${t(e)}`), top: t(f.querySelector('#gaSettingsFormNotification')),
                links: [...f.querySelectorAll('#description a')].map((a) => ({text: t(a), href: a.href, target: a.target})), buttons: [...d.querySelectorAll('button, a.cancelButton')].filter((e) => e.offsetWidth).map((e) => t(e) || e.getAttribute('aria-label')).filter(Boolean)};
        });
    }
    async function openWin() {
        const row = pRow(GA);
        if (!(await row.locator('a.show_extras').count()) && !(await row.locator('a.hide_extras').count())) return {open: false, why: 'no arrow'};
        if (await row.locator('a.show_extras').count()) { await row.locator('a.show_extras').first().click(); await sleep(500); }
        const acts = row.locator('xpath=following-sibling::tr[1]');
        const link = acts.getByRole('link', {name: 'Settings', exact: true});
        if (!(await link.count())) return {open: false, why: (await acts.getByRole('link').allInnerTexts()).map((x) => x.trim())};
        await link.first().click(); await num().waitFor({timeout: T}); await idle(page); await sleep(600);
        return readWin();
    }
    const ok = () => form().getByRole('button', {name: 'OK', exact: true});
    const cancel = () => form().getByRole('link', {name: 'Cancel', exact: true}).or(form().getByRole('button', {name: 'Cancel', exact: true}));
    const closeBtn = () => page.locator('[role="dialog"]:visible').filter({has: form()}).last().getByRole('button', {name: 'Close', exact: true});
    /** "OK" (or Enter in the box): what was sent, what shows, what is stored. */
    async function pressOK(id, how = 'OK') {
        return watched(async () => {
            await screen(page); // empties the notices seen so far
            const w = page.waitForResponse((r) => r.request().method() === 'POST' && /\/manage/.test(r.url()), {timeout: 6000}).catch(() => null);
            if (how === 'OK') await ok().click(); else await num().press(how);
            const r = await w; await sleep(1200); await idle(page); const s = await screen(page); const win = await readWin();
            return {sent: r ? r.status() : 'nothing sent', win: win.open ? {value: win.value, under: win.under, top: win.top} : 'closed', notices: s.notices, stored: gaDb(id)};
        });
    }
    const typed = async (v, caretIn) => { await num().click(); await num().fill(''); await num().pressSequentially(v); if (!caretIn) { await num().blur(); await sleep(300); } };
    /** One way out of the window. */
    async function wayOut(id, how, {value = null, caretIn = false, reply = 'accept'} = {}) {
        await openWin(); if (value !== null) await typed(value, caretIn);
        answer = reply;
        const r = await watched(async () => {
            if (how === 'close') await closeBtn().click(); else if (how === 'cancel') await cancel().first().click(); else if (how === 'escape') await page.keyboard.press('Escape');
            else if (how === 'outside') await page.mouse.click(12, 500); else if (how === 'address') await page.goto(cu(S.K.path, '/dashboard/editorial'), {timeout: 15_000}).catch(() => {}); else if (how === 'reload') await page.reload({timeout: 15_000}).catch(() => {});
            await sleep(1200); const q = page.locator('[role="dialog"]:visible').filter({hasNot: form()});
            const w = await readWin();
            return {window: w.open ? `open, "${w.value}"` : 'closed', other: (await q.count()) ? flat(await q.last().innerText(), 200) : undefined, at: strip(page.url()).replace(/^.*?u20k5\w+/, '')};
        });
        answer = 'accept'; r.stored = gaDb(id);
        if (await isOpen()) { await cancel().first().click().catch(() => {}); await sleep(900); }
        if (await isOpen() || /address|reload/.test(how)) await openPlugins(S.K.path);
        return r;
    }

    // ------------------------------------------------------------------ Administration
    async function wizardPlugins(id) {
        await page.goto('about:blank'); await go(app.url(`/index.php/index/en/admin/wizard/${id}`));
        await page.getByRole('tab', {name: 'Plugins', exact: true}).first().click(); await idle(page); await pRow(GS).waitFor({timeout: T}); await sleep(400);
    }
    async function sitePlugins() {
        await page.goto('about:blank'); await go(app.url('/index.php/index/en/admin/settings'));
        const t = page.getByRole('tab', {name: 'Plugins', exact: true}).first(); if (!(await t.count())) return false;
        await t.click(); await idle(page); await pRow(GS).waitFor({timeout: T}); await sleep(400); return true;
    }
    const allBoxes = () => page.locator('tr.gridRow').evaluateAll((rows) => rows.map((r) => { const b = r.querySelector('input[type=checkbox]'); const n = r.querySelector('td'); return b && n && !/\$\(function/.test(n.innerText) ? `${n.innerText.replace(/^Settings\s*/, '').replace(/\s+/g, ' ').trim().slice(0, 50)}=${b.checked ? 1 : 0}` : null; }).filter(Boolean));

    try {
        await sect('seed', async () => {
            if (!S.t) { S.t = tag('u20k5'); save(); }
            const mk = async (key, users, extra = {}) => {
                if (S[key]) return; const p = `${S.t}${key.toLowerCase()}`.slice(0, 32);
                const r = await app.api.createContext({tag: p, users: users(p), ...extra, context: {name: `U20 K5 ${key} ${S.t}`, contactName: 'Paula Principal', contactEmail: `principal${p}@mail.test`}});
                S[key] = {path: r.path, id: r.contextId, name: `U20 K5 ${key} ${S.t}`}; save();
            };
            const u = (p, s, role, g) => ({username: `${p}${s}`, roles: [role], givenName: g, familyName: 'Person'});
            await mk('K', (p) => [u(p, 'mg', 'manager', 'Mona'), u(p, 'np', 'desk', 'Nora'), u(p, 'se', 'sectionEditor', 'Sid'), u(p, 'as', isOPS ? 'editorialBoardMember' : 'copyeditor', 'Asa'), u(p, 'au', 'author', 'Ada'), u(p, 'rd', 'reader', 'Rita'),
                ...(isOPS ? [] : [u(p, 'ed', 'editor', 'Eve'), u(p, 'pe', 'productionEditor', 'Pia'), u(p, 'rv', 'externalReviewer', 'Rey')]), ...(isOJS ? [u(p, 'sm', 'subscriptionManager', 'Sue')] : [])],
            {customRoles: [{key: 'desk', level: 'manager', name: 'Desk manager', abbrev: 'DM'}], ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2024, published: true}]} : {})});
            await mk('X', (p) => [u(p, 'mg', 'manager', 'Max'), {username: 'admin', roles: ['reader'], givenName: 'Site', familyName: 'Admin'}]);
            if (!S.X.ended) {
                // the Site Administrator keeps the Reader role alone there
                sql(app, `delete from user_user_groups where user_id=(select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id=${S.X.id} and role_id=16)`);
                S.X.ended = sql(app, `select string_agg(ug.role_id::text, ',') from user_user_groups uug join user_groups ug using (user_group_id) where ug.context_id=${S.X.id} and uug.user_id=(select user_id from users where username='admin')`); save();
            }
            if (!S.sid) {
                const files = isOMP ? {publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: 'Book Manuscript'}, {name: 'HTML', file: 'press.html', genre: 'Book Manuscript'}]}
                    : {galleys: isOJS ? [{label: 'PDF', locale: 'en', file: 'article.pdf'}, {label: 'HTML', locale: 'en', file: 'article.html'}] : [{label: 'PDF', locale: 'en', file: 'preprint.pdf'}]};
                const r = await app.api.createSubmission({tag: `${S.K.path}p`.slice(0, 32), context: S.K.path, submitter: `${S.K.path}au`, title: `U20 K5 published ${S.t}`, published: true, datePublished: '2024-03-05', ...files, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2024}} : {})});
                S.sid = r.submissionId; save();
            }
            fact('seed', S); note(`ccK5 [${app.name}] ${process.env.PROBE_RUN || ''}: contexts K ${S.K.path}, X ${S.X.path} (admin a Reader only)`);
        });
        const {K, X} = S; const item = () => cu(K.path, itemPath(S.sid));

        await sect('create', async (o) => {
            const c = `${tag('u20k5')}c`;
            await as('admin'); await go(app.url('/index.php/index/en/admin/contexts'));
            await page.getByRole('link', {name: isOJS ? 'Create Journal' : isOMP ? 'Create Press' : 'Create Server', exact: true}).click();
            await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
            const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first();
            await f.locator('[id^="context-name-control"]').first().fill(`K5 made ${c}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(c);
            await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
            await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); o.status = (await w).status();
            await sleep(2500); await idle(page);
            await openPlugins(c); o.rows = await readRows(); await snap('c-01-created-plugins', {rows: o.rows}, {png: true});
            o.home = await short(cu(c)); o.about = await short(cu(c, '/about')); o.stored = gaDb(sql(app, `select ${IDCOL} from ${TABLE} where path='${c}'`));
            fact('create', o);
        });

        await sect('win', async (o) => {
            await visitor(); o.before = {home: await short(cu(K.path)), item: await short(item()), login: await short(cu(K.path, '/login'))};
            await as(`${K.path}mg`, K.path); await openPlugins(K.path);
            o.rows = await readRows(); await snap('w-01-rows-new', {rows: o.rows}, {png: true});
            o.listLink = await pRow(GA).locator('a[href*="google"]').evaluateAll((a) => a.map((e) => ({text: e.innerText, href: e.href, target: e.target})));
            if (o.rows[GA].ticked) { await press(GA); await openPlugins(K.path); }
            o.tick = await press(GA); await snap('w-02-ticked', {tick: o.tick}, {png: true});
            o.rowTicked = await readRow(GA); await openPlugins(K.path); o.rowTickedReloaded = await readRow(GA);
            { const c = await (await page.context().browser().newContext()); const r = await c.request.get(cu(K.path)); o.noNumberHome = /googletagmanager/.test(await r.text()); const i = await c.request.get(item()); o.noNumberItem = /googletagmanager/.test(await i.text()); await c.close(); }
            o.window = await openWin(); await snap('w-03-window', {w: o.window}, {png: true});
            await loc(page, 'GA window: "Account number"', num()); await loc(page, 'GA window: "OK"', ok()); await loc(page, 'GA window: "Cancel"', cancel()); await loc(page, 'GA window: "Close"', closeBtn());
            o.okEmpty = await pressOK(K.id); await snap('w-04-ok-empty', {o: o.okEmpty}, {png: true});
            await num().fill('   '); o.okSpaces = await pressOK(K.id); await snap('w-05-ok-spaces', {o: o.okSpaces}, {png: true});
            await openPlugins(K.path); await openWin(); await num().fill(''); o.enterEmpty = await pressOK(K.id, 'Enter'); await openPlugins(K.path);
            // values, each read on the same page and after a reload, with the home page
            o.values = {};
            for (const [k, v] of [['snippet', `'${NUM}';`], ['ua', 'UA-12345-1'], ['long', `G-${'X'.repeat(250)}`], ['nothing', "'';"], ['plain', NUM]]) {
                await openWin(); await num().fill(v); const r = await pressOK(K.id); if (k === 'snippet') await snap('w-06-ok-number', {r}, {png: true});
                r.stored = r.stored.map((x) => x.slice(0, 60)); r.sameLength = null;
                const a = await openWin(); r.reopens = a.value === v ? 'as typed' : a.value; await cancel().first().click(); await sleep(800);
                await openPlugins(K.path); const b = await openWin(); r.afterReload = b.value === v ? 'as typed' : b.value; await cancel().first().click(); await sleep(800);
                r.home = (await short(cu(K.path))).slice(0, 80); o.values[k] = r;
            }
            await openWin(); await num().fill('G-ENTER1'); o.enterNumber = await pressOK(K.id, 'Enter'); await openPlugins(K.path);
            await openWin(); await num().fill(NUM); o.back = await pressOK(K.id);
            // the ways out, with nothing changed, and with a change: caret still in the box and out of it, each question answered both ways
            o.out = {};
            for (const how of ['cancel', 'close', 'escape', 'outside']) o.out[`${how}, unchanged`] = await wayOut(K.id, how);
            for (const caretIn of [true, false]) {
                const c = caretIn ? 'caret in' : 'caret out';
                for (const how of ['cancel', 'close', 'escape', 'outside', 'address', 'reload']) o.out[`${how}, changed, ${c}`] = await wayOut(K.id, how, {value: 'G-UNSAVED1', caretIn});
                for (const how of ['address', 'reload']) o.out[`${how}, changed, ${c}, again`] = await wayOut(K.id, how, {value: 'G-UNSAVED3', caretIn});
                for (const how of ['close', 'address']) o.out[`${how}, changed, ${c}, refused`] = await wayOut(K.id, how, {value: 'G-UNSAVED2', caretIn, reply: 'dismiss'});
            }
            await openPlugins(K.path); o.end = (await openWin()).value; await snap('w-07-after-ways-out');
            // the text's own link, pressed
            const link = form().locator('#description a').first();
            if (await link.count()) { const pop = page.context().waitForEvent('page', {timeout: 5000}).catch(() => null); dialogs = []; await link.click().catch(() => {}); const p = await pop; await sleep(2500); o.link = {newTab: !!p, at: (p || page).url().slice(0, 120), dialogs}; if (p) await p.close(); }
            fact('win', o);
        });

        await sect('after', async (o) => {
            await as(`${K.path}mg`, K.path);
            for (const [how, caretIn] of [['cancel', true], ['cancel', false], ['close', true], ['close', false], ['escape', true], ['escape', false], ['outside', true], ['outside', false]]) {
                await openPlugins(K.path); await openWin(); await typed('G-UNSAVED4', caretIn); const r = {};
                r.closing = await watched(async () => {
                    if (how === 'close') await closeBtn().click(); else if (how === 'cancel') await cancel().first().click(); else if (how === 'escape') await page.keyboard.press('Escape'); else await page.mouse.click(12, 500);
                    await sleep(1500); return {window: (await isOpen()) ? 'open' : 'closed'};
                });
                r.leaving = await watched(async () => { await page.goto(cu(K.path, '/dashboard/editorial'), {timeout: 15_000}).catch(() => {}); await sleep(500); return {at: strip(page.url()).replace(/^.*?u20k5\w+/, '')}; });
                o[`${how}, caret ${caretIn ? 'in' : 'out'}`] = r;
            }
            o.stored = gaDb(K.id); fact('after', o);
        });

        await sect('pages', async (o) => {
            Object.assign(o, {public: {}, editorial: {}, site: {}}); const pre = (await raw(item())).status;
            await visitor(); google = []; dialogs = []; fails = [];
            await go(cu(K.path)); await sleep(12_000); await snap('p-01-home', {google}, {png: true}); o.homeRequests = google.map((x) => x.slice(0, 110)); o.itemStatus = pre;
            o.homeText = flat(await page.locator('body').innerText(), 3000);
            const body = await (await page.request.get(item())).text();
            const viewers = [...new Set([...body.matchAll(/href="([^"]*\/(?:article|preprint|catalog)\/view\/\d+\/[^"]+)"/g)].map((m) => m[1]))];
            const pub = {home: cu(K.path), item: item(), about: cu(K.path, '/about'), login: cu(K.path, '/login'), register: cu(K.path, '/user/register'), lost: cu(K.path, '/login/lostPassword'), search: cu(K.path, '/search'), list: cu(K.path, isOJS ? '/issue/archive' : isOMP ? '/catalog' : '/preprints'),
                notFound: cu(K.path, '/nosuchpage'), ...Object.fromEntries(viewers.map((v, i) => [`file${i}`, v]))};
            for (const [k, u] of Object.entries(pub)) o.public[k] = await short(u);
            for (const [i, v] of viewers.entries()) { google = []; await go(v); await sleep(3000); await snap(`p-02-file${i}`); o.public[`file${i} requests`] = google.length; }
            await as(`${K.path}rd`, K.path); o.public['home as Reader'] = await short(cu(K.path)); o.editorial['profile as Reader'] = await short(cu(K.path, '/user/profile'));
            await as(`${K.path}au`, K.path); for (const p of ['/dashboard/mySubmissions', '/submission']) o.editorial[`Author ${p}`] = await short(cu(K.path, p));
            await as(`${K.path}mg`, K.path); o.public['home as manager'] = await short(cu(K.path));
            for (const p of ['/dashboard/editorial', `/dashboard/editorial?workflowSubmissionId=${S.sid}`, '/management/settings/context', '/management/settings/website', '/management/settings/distribution', '/management/tools', '/stats/publications/publications', '/user/profile']) o.editorial[p] = await short(cu(K.path, p));
            google = []; await go(cu(K.path, '/dashboard/editorial')); await sleep(2500); o.dashboardRequests = google.length;
            await as('admin'); for (const p of ['/en', '/en/login', '/en/admin']) o.site[p] = await short(app.url(`/index.php/index${p}`)); o.site.publicknowledge = await short(cu(app.contextPath, '/en')); o.site.X = await short(cu(X.path));
            fact('pages', o);
        });

        await sect('roles', async (o) => {
            for (const [s, name] of [['mg', 'manager'], ['ed', 'editor'], ['pe', 'production editor'], ['admin', 'Site Administrator'], ['np', 'manager-level, no permit'], ['se', 'section editor'], ['as', 'assistant'], ['rv', 'reviewer'], ['sm', 'subscription manager'], ['au', 'author'], ['rd', 'reader'], [null, 'signed out']]) {
                if ((isOPS && /^(ed|pe|rv|sm)$/.test(s)) || (isOMP && s === 'sm')) continue;
                if (s) await as(s === 'admin' ? 'admin' : `${K.path}${s}`, K.path); else await visitor();
                await go(cu(K.path, '/management/settings/website')); const r = {at: strip(page.url()).replace(/^.*?u20k5\w+/, ''), denied: await deniedText(), tab: await page.locator('#plugins-button').count()};
                if (r.tab) {
                    await pluginsTab(); r.rows = {}; for (const n of existing) r.rows[n] = await readRow(n).then((x) => ({ticked: x.ticked, boxEnabled: x.boxEnabled, actions: x.actions || 'no arrow'}));
                    r.press = {}; for (const n of existing) r.press[n] = [await press(n), await press(n)];
                    await openPlugins(K.path); r.window = (await openWin()).value; r.save = await pressOK(K.id);
                }
                await snap(`r-${name.replace(/\W/g, '')}`, {r}); o[name] = r;
            }
            fact('roles', o);
        });

        await sect('off', async (o) => {
            await as(`${K.path}mg`, K.path); await openPlugins(K.path); o.stored = gaDb(K.id);
            await box(GA).click({noWaitAfter: true}); await sleep(1000); await snap('o-01-question', {}, {png: true}); o.question = (await question().count()) ? flat(await question().innerText(), 200) : null;
            if (o.question) { await question().getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(900); }
            o.afterCancel = {ticked: await box(GA).isChecked(), stored: gaDb(K.id)}; await openPlugins(K.path); o.afterCancelReloaded = await readRow(GA).then((r) => ({ticked: r.ticked, actions: r.actions}));
            o.off = await press(GA); await snap('o-02-off', {off: o.off}, {png: true}); o.row = await readRow(GA); o.storedOff = gaDb(K.id);
            o.homeOff = await short(cu(K.path)); o.itemOff = await short(item()); await openPlugins(K.path); o.rowReloaded = await readRow(GA);
            o.on = await press(GA); o.window = (await openWin()).value; await snap('o-03-on-window'); await cancel().first().click(); await sleep(800); o.homeOn = await short(cu(K.path));
            fact('off', o);
        });

        await sect('wizard', async (o) => {
            await as(`${K.path}mg`, K.path); await go(app.url(`/index.php/index/en/admin/wizard/${K.id}`)); o.manager = {at: strip(page.url()), denied: await deniedText()}; await snap('z-00-manager-at-wizard');
            await as('admin');
            await go(app.url('/index.php/index/en/admin/contexts')); const row = page.locator('tr.gridRow').filter({hasText: K.name}).first(); await row.waitFor({timeout: T}); await row.locator('a.show_extras').click(); await sleep(600);
            await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Settings wizard', exact: true}).click(); await page.waitForURL(/admin\/wizard\//, {timeout: T}); await idle(page); o.reached = strip(page.url());
            o.tabs = (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean);
            await wizardPlugins(K.id); o.rows = await readRows(); await snap('z-01-wizard-plugins', {rows: o.rows}, {png: true});
            o.press = {}; for (const n of existing) { const a = await press(n); const stored = n === GA ? gaDb(K.id) : null; const b = await press(n); o.press[n] = [a, stored, b]; }
            await wizardPlugins(K.id); o.window = await openWin(); await snap('z-02-wizard-window', {w: o.window}, {png: true}); await num().fill('G-WIZARD1'); o.save = await pressOK(K.id); o.home = await short(cu(K.path));
            await wizardPlugins(K.id); o.reopened = (await openWin()).value; await cancel().first().click(); await sleep(700);
            await as(`${K.path}mg`, K.path); await openPlugins(K.path); o.ownWindow = (await openWin()).value; await num().fill(NUM); await pressOK(K.id);
            // X: the Site Administrator with no manager-level role there
            await as('admin'); await go(cu(X.path, '/management/settings/website')); o.X = {ownTab: {at: strip(page.url()), denied: await deniedText(), tab: await page.locator('#plugins-button').count()}}; await snap('z-03-x-own-tab', {}, {png: true});
            await wizardPlugins(X.id); o.X.rows = await readRows(); o.X.on = await press(GA); await snap('z-04-x-wizard-ticked', {}, {png: true}); await wizardPlugins(X.id); o.X.rowReloaded = await readRow(GA); o.X.stored = gaDb(X.id);
            // the plugin switched on and given a number by X's own manager; then the Site Administrator's "Settings" and box in the wizard
            await as(`${X.path}mg`, X.path); await openPlugins(X.path); if (!(await box(GA).isChecked())) await press(GA); await openWin(); await num().fill('G-OWNX1'); o.X.managerSave = await pressOK(X.id);
            await as('admin'); await wizardPlugins(X.id); o.X.rowOn = await readRow(GA);
            if ((o.X.rowOn.actions || []).includes('Settings')) { o.X.window = (await openWin()).value; await num().fill('G-WIZARD2'); o.X.save = await pressOK(X.id); }
            await snap('z-05-x-wizard-on', {}, {png: true});
            await wizardPlugins(X.id); o.X.off = await press(GA); await snap('z-06-x-wizard-untick', {}, {png: true}); o.X.end = gaDb(X.id);
            if (isOJS) { // the journal's own page opens there, under an "Error" window
                await page.goto('about:blank'); await go(cu(X.path, '/management/settings/website')); const e = page.locator('[role="dialog"]:visible').filter({hasText: 'Error'}).last(); o.X.error = (await e.count()) ? flat(await e.innerText(), 200) : null;
                if (o.X.error) { await e.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1500); await idle(page); }
                await pluginsTab(); o.X.ownRow = await readRow(GA); o.X.ownPress = await press(GA); await snap('z-07-x-own-list', {}, {png: true}); o.X.ownEnd = gaDb(X.id);
            }
            fact('wizard', o);
        });

        await sect('site', async (o) => {
            await as('admin'); o.tab = await sitePlugins(); o.contexts = Number(sql(app, `select count(*) from ${TABLE}`)); o.boxes = await allBoxes(); o.rows = await readRows(); await snap('s-01-site-plugins', {rows: o.rows}, {png: true});
            if (o.rows[GA].ticked) { o.leftTicked = true; await press(GA); }
            o.on = await press(GA); o.row = await readRow(GA); o.win = await openWin(); await snap('s-02-site-ticked', {o}, {png: true}); await sitePlugins(); o.rowReloaded = await readRow(GA); o.stored = gaDb(null);
            o.pages = {}; for (const [k, p] of Object.entries({home: '/index/en', login: '/index/en/login', admin: '/index/en/admin', journalWithout: `/${app.contextPath}/en`})) o.pages[k] = await short(app.url(`/index.php${p}`));
            await openPlugins(app.contextPath); o.journalRow = await readRow(GA).then((r) => r.ticked);
            await visitor(); o.pages.signedOutHome = await short(app.url('/index.php/index/en')); await go(app.url('/index.php/index/en')); await snap('s-03-site-home');
            await as('admin'); await sitePlugins(); o.off = await press(GA); await sitePlugins(); o.restored = JSON.stringify(await allBoxes()) === JSON.stringify(o.boxes);
            fact('site', o);
        });

        await sect('onesite', async (o) => {
            const srv = await ownServer(app, {}); const mine = srv.app; const old = page;
            try {
                const l = await launch(mine); page = l.page; wire(page);
                try {
                    await signIn(page, 'admin');
                    for (const n of [2, 1, 0]) {
                        const keep = {2: [app.contextPath, K.path], 1: [app.contextPath], 0: []}[n];
                        sql(mine, `delete from ${TABLE}${keep.length ? ` where path not in (${keep.map((k) => `'${k}'`).join(',')})` : ''}`);
                        const r = {contexts: sql(mine, `select count(*) from ${TABLE}`)};
                        await page.goto('about:blank'); await go(mine.url('/index.php/index/en/admin/settings')); r.at = strip(page.url());
                        r.tabs = (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x, 40)).filter(Boolean); await snap(`n-0${n}-site-settings`, {}, {png: true});
                        await go(mine.url('/index.php/index/en/admin/settings#plugins')); r.byAddress = await pRow(GS).isVisible().catch(() => false);
                        o[`${n} contexts`] = r;
                    }
                } finally { await l.close(); }
            } finally { page = old; await srv.close(); }
            fact('onesite', o);
        });

        await sect('cross', async (o) => {
            const oai = async (q) => { const r = await page.request.get(cu(K.path, `/oai?${q}`)); return {status: r.status(), text: await r.text()}; };
            const read = async () => { const a = await oai('verb=ListRecords&metadataPrefix=oai_dc'); const r = await raw(item()); const sm = await (await page.request.get(cu(K.path, '/sitemap'))).text(); return {oaiRecords: (a.text.match(/<record>/g) || []).length, oaiTitle: a.text.includes(`U20 K5 published ${S.t}`), dc: r.dc, citation: r.citation, sitemapHasItem: sm.includes(itemPath(S.sid)), sitemapNamesOai: /\/oai/.test(sm)}; };
            await visitor(); o.on = await read(); { const i = await oai('verb=Identify'); o.identify = {status: i.status, text: flat(i.text.replace(/<[^>]+>/g, ' '), 500)}; }
            await as(`${K.path}mg`, K.path); await openPlugins(K.path); const mine = existing.filter((n) => n !== GA); for (const n of mine) await press(n); await visitor(); o.off = await read();
            await as(`${K.path}mg`, K.path); await openPlugins(K.path); for (const n of mine) await press(n); o.rows = await readRows(); await visitor(); o.back = await read();
            const sm = await (await page.request.get(cu(app.contextPath, '/en/sitemap'))).text(); const locs = [...sm.matchAll(/<loc>([\s\S]*?)<\/loc>/g)].map((m) => strip(m[1]).replace(`/index.php/${app.contextPath}`, ''));
            o.sitemap = {n: locs.length, languages: [...new Set(locs.map((x) => x.split('/')[1]))], series: locs.filter((x) => /series/.test(x)), search: locs.filter((x) => /\/search/.test(x)), list: locs.slice(0, 14)};
            await go(cu(K.path, '/search')); await snap('x-01-search'); o.search = await page.title();
            fact('cross', o);
        });
    } finally { save(); await close(); }
});
