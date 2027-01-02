// U61 on stable-3_5_0, claim check, chunk K1: who reaches Administration, the page, its trail and address rule, the
// newer-release notice, System Information, what the pages write to the server's error log.
// Spec: lines/stable-3_5_0/docs/specs/U61-system-administration.md: Purpose, Actors (but its last two rows), Fields
// (Administration, System Information), Rules 1-8, Side effects (the error log), Settings (its opening lines, 7),
// Cross-feature, register A1, OMP1, A7 and the footnotes they cite (q1, q2, q8, q9, q12, td1, td2).
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U61-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 PART=<part> \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U61-stable-3_5_0/K1/k1.js    (then PROBE_RUN=s2)
//
// PART (one per run; each seeds its own scratch context, so parts go side by side through bin/par.sh):
//   gate    every permission level and a signed-out visitor at every Administration address; their menus; the Site
//           Administrator with no role in the journal; a journal's path in the address; the sign-in that leads back
//   norole  the Site Administrator with no role in the journal: its editorial screens, their side menu, the way to Administration
//   page    Administration, its panels, its buttons answered Cancel, each page it leads to and the trail back, the way in
//           from each menu, French; System Information read against the configuration file; "Extended PHP Information"
//   own     on the kit's ownServer(): every page and button with the lines each adds to the server's error log, without
//           and with "password_timeout"; the mail server's settings filled in; an upgraded site's version history
//   release on the kit's ownServer(), PKP's site answered by the local stand-in
//           shared/playwright/checks/sync/pkp-lib-13508/crossref-stub.js (never pkp.sfu.ca): a newer release, the same, an
//           older one, one with a patch, no good answer, a slow one; "show_upgrade_warning" off; "enable_beacon" on
// No bin/app-lock.sh in front: the script takes the app's shared lock and gives it up between screens (`own` and `release`:
// for good once the copy stands). No other script of ours and no file of another run is read.
// Output: facts-<part>-<run>-<app>.json (a step that stopped holds "FAILED"), snapshots <part>-*. Nothing is asserted.
const fs = require('fs');
const net = require('net');
const path = require('path');
const {spawn} = require('child_process');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, idle, tag, sql, rawKeys, outFile, ownServer, serverLog, note} = require('../../../probe');
const {setKey} = require('../../../probe/own-server.js');

const ROOT = path.resolve(__dirname, '../../../../../../..');
const PART = process.env.PART || '';
const PK = 'publicknowledge';
const T = 30_000;
const DEAD = '"http://127.0.0.1:9"';
const CA_DIR = path.join(ROOT, '.reports/U61-stable-3_5_0/ccK1/stand-in');
const PLURAL = {ojs: 'Journals', omp: 'Presses', ops: 'Servers'};
const LEVELS = {
    ojs: {manager: 'manager.maya', editor: 'editor.diana', subEditor: 'sectioneditor.ana', copyeditor: 'copyeditor.carla', assistant: 'assistant.rita', reviewer: 'reviewer.julia', author: 'author.alex', reader: 'reader.rosa'},
    omp: {manager: 'manager.maya', editor: 'editor.diana', subEditor: 'sectioneditor.ana', copyeditor: 'copyeditor.carla', assistant: 'assistant.rita', reviewer: 'reviewer.julia', author: 'author.alex', reader: 'reader.rosa'},
    ops: {manager: 'manager.maya', subEditor: 'sectioneditor.ana', assistant: 'assistant.rita', author: 'author.alex', reader: 'reader.rosa'},
};
const OPS = ['', '/systemInfo', '/systemInfo?versionCheck=1', '/phpinfo', '/jobs', '/failedJobs', '/failedJobDetails/1', '/contexts', '/settings', '/expireSessions', '/clearDataCache', '/clearTemplateCache', '/clearScheduledTaskLogFiles', '/downloadScheduledTaskLogFile?file=none.log'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php/, '');
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const {port} = s.address(); s.close(() => resolve(port)); }); });

// The app's shared lock, held by the script itself: given up after a snapshot once held 150 s, and asked again.
function locker(name) {
    let holder = null, since = 0;
    const take = () => new Promise((resolve, reject) => {
        const h = spawn('bin/app-lock.sh', ['shared', name, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
        h.on('error', reject);
        h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; since = Date.now(); resolve(); } });
    });
    const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
    return {take, give, turn: async () => { if (holder && Date.now() - since > 150_000) { await give(); await take(); } }};
}

// What an Administration page shows, as data.
const READ = () => {
    const tc = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
    const seen = (e) => e.getClientRects().length > 0;
    const main = document.querySelector('main') || document.body;
    const trail = document.querySelector('nav.app__breadcrumbs');
    const h1 = main.querySelector('h1');
    return {
        title: document.title, h1: tc(h1),
        trail: trail ? [...trail.querySelectorAll('li')].map((li) => `${tc(li)}${li.querySelector('a') ? ` [link ${li.querySelector('a').getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}]` : ''}`) : null,
        trailAboveHeading: trail && h1 ? trail.getBoundingClientRect().top < h1.getBoundingClientRect().top : null,
        sideMenu: [...document.querySelectorAll('nav#app-nav, nav[aria-label="Site Navigation"]')].filter(seen).length,
        notices: [...main.querySelectorAll('.pkpNotification, .pkp_notification')].filter(seen).map((n) => ({text: tc(n), links: [...n.querySelectorAll('a')].map((a) => `${tc(a)} -> ${a.getAttribute('href')} [${a.target}]`)})),
        password: [...document.querySelectorAll('input[type="password"]')].filter(seen).length,
        text: document.body.innerText.replace(/\s+/g, ' ').trim().slice(0, 260),
    };
};
const SIDE = () => { const nav = document.querySelector('nav#app-nav') || document.querySelector('nav[aria-label="Site Navigation"]'); return nav ? [...nav.querySelectorAll('[data-pc-section="header"]')].map((h) => h.getAttribute('aria-label') || h.textContent.replace(/\s+/g, ' ').trim()) : null; };
const USERMENU = () => { const ul = document.getElementById('navigationUser'); return ul ? [...ul.querySelectorAll('a')].map((a) => a.textContent.replace(/\s+/g, ' ').trim()) : null; };

// The configuration file as written: [{section, key, raw}], a section's own row with key null.
function configFile(file) {
    const out = []; let section = null;
    for (const line of fs.readFileSync(path.isAbsolute(file) ? file : path.join(ROOT, file), 'utf8').split('\n')) {
        const t = line.trim(); if (!t || t.startsWith(';')) continue;
        const m = t.match(/^\[(.+)\]/); if (m) { section = m[1]; out.push({section, key: null}); continue; }
        const i = t.indexOf('='); if (i > 0) out.push({section, key: t.slice(0, i).trim(), raw: t.slice(i + 1).trim()});
    }
    return out;
}
const HIDDEN = {database: ['password'], email: ['smtp_username', 'smtp_password'], general: ['app_key'], security: ['salt', 'api_key_secret'], captcha: ['recaptcha_private_key']}; // Rule 7b's list
function expected({section, key, raw}) { // Rule 7's sentence, word for word
    if ((HIDDEN[section] || []).includes(key)) return '**************';
    const q = raw.match(/^["'](.*)["']$/); if (q) return q[1];
    if (/^on$/i.test(raw)) return '1'; if (/^off$/i.test(raw)) return '';
    return raw;
}

forEachApp(async (fleet) => {
    let app = fleet;
    const name = fleet.name, OJS = name === 'ojs', lock = locker(name), t = tag('u61vk1');
    const {table, id: ID} = fleet.contextTables;
    const F = {}, browsers = []; let n = 0;
    const snap = async (page, label, extra) => { const s = await screen(page).catch((e) => ({url: page.url(), text: {}, notices: [], error: flat(e.message, 200)})); const f = `${PART}-${String(++n).padStart(3, '0')}-${label}`; record(f, extra ? {...s, extra} : s); await shot(page, f).catch(() => {}); await lock.turn(); return s; };
    const step = async (k, f) => { const t0 = Date.now(); try { const r = await f(); if (r !== undefined) F[k] = r; } catch (e) { F[k] = {FAILED: flat(e.stack, 900)}; console.log(`[k1] ${name} ${PART} ${k} FAILED ${flat(e.message, 240)}`); } record(`facts-${PART}`, F); console.log(`[k1] ${name} ${PART} ${k} ${Math.round((Date.now() - t0) / 1000)} s`); };
    const open = async (who, {ctx = null, remember = true} = {}) => {
        const l = await launch(app); browsers.push(l); l.page.setDefaultTimeout(T); l.dialogs = []; l.answer = 'dismiss'; l.crashes = [];
        l.page.on('dialog', (d) => { l.dialogs.push(`${d.type()}: ${d.message()}`); (d.type() === 'beforeunload' || l.answer === 'accept' ? d.accept() : d.dismiss()).catch(() => {}); });
        l.page.on('response', (r) => { if (r.status() >= 500 && !/plugin-gallery-grid/.test(r.url())) l.crashes.push(`${r.status()} ${r.request().method()} ${rel(r.url())}`); });
        if (who) await signIn(l.page, who, {...(ctx ? {contextPath: ctx} : {}), ...(remember ? {} : {remember: false})});
        await idle(l.page).catch(() => {});
        l.done = async () => { browsers.splice(browsers.indexOf(l), 1); await l.close(); };
        return l;
    };
    const site = (p = '', l = 'en') => app.url(`/index.php/index/${l}/admin${p}`);
    const go = async (page, url) => { const r = await page.goto(url, {timeout: 90_000}); await idle(page).catch(() => {}); return r ? r.status() : null; };
    const at = async (page, label, status) => { await snap(page, label); return {status, url: rel(page.url()), ...await page.evaluate(READ)}; };
    const rows = () => sql(app, 'select id from failed_jobs order by id').split('\n').filter(Boolean);
    const failedRow = (page, id) => page.locator('main table tbody tr').filter({has: page.locator('td').first().filter({hasText: new RegExp(`^\\s*${id}\\s*$`)})});

    // System Information's tables against the file the server reads
    const readInfo = async (page, file) => {
        const o = await page.evaluate(() => {
            const main = document.querySelector('main'), tx = (e) => e.innerText.replace(/\s+/g, ' ').trim();
            return {
                parts: [...main.querySelectorAll('h1, h2, a')].filter((e) => !e.closest('table') && !e.closest('nav')).map((e) => `${e.tagName} ${tx(e)}${e.tagName === 'A' ? ` [${e.target}]` : ''}`),
                controls: main.querySelectorAll('input, select, textarea, button').length,
                tables: [...main.querySelectorAll('table')].map((t) => ({head: [...t.querySelectorAll('thead th, thead td')].map((c) => c.textContent.trim()), rows: [...t.querySelectorAll('tbody tr')].map((r) => [...r.querySelectorAll('td, th')].map((c) => ({v: c.textContent.trim(), bold: Number(getComputedStyle(c).fontWeight) >= 600})))})),
            };
        });
        const [history, server, conf] = o.tables, shown = []; let section = null;
        for (const r of conf.rows) { if (r.length === 1) { section = r[0].v; shown.push({section, key: null, bold: r[0].bold}); } else shown.push({section, key: r[0].v, value: r[1].v}); }
        const written = configFile(file), id = (x) => `${x.section}.${x.key}`;
        const differs = [];
        for (const w of written) { const s = shown.find((x) => id(x) === id(w)); if (!s) differs.push(`${id(w)}: no row`); else if (w.key !== null && s.value !== expected(w)) differs.push(`${id(w)} written ${w.raw} shown ${s.value}`); }
        const val = (k) => { const s = shown.find((x) => id(x) === k); return s ? `"${s.value}"` : 'no row'; };
        return {
            parts: o.parts, controls: o.controls, history: [history.head, ...history.rows.map((r) => r.map((c) => c.v))], server: [server.head, ...server.rows.map((r) => r.map((c) => c.v))], confHead: conf.head,
            rows: shown.filter((x) => x.key !== null).length, inFile: written.filter((x) => x.key !== null).length, sameOrder: JSON.stringify(shown.map(id)) === JSON.stringify(written.map(id)),
            sections: shown.filter((x) => x.key === null).map((x) => `${x.section}${x.bold ? '' : ' (not bold)'}`), empty: shown.filter((x, i) => x.key === null && (!shown[i + 1] || shown[i + 1].key === null)).map((x) => x.section),
            hidden: shown.filter((x) => /^\*+$/.test(x.value || '')).map((x) => `${id(x)} ${x.value}`), differs, extra: shown.filter((s) => !written.some((w) => id(w) === id(s))).map(id),
            asked: Object.fromEntries(['email.smtp_auth', 'email.smtp_username', 'email.smtp_password', 'security.password_timeout', 'invitations.expiration_days', 'oai.oai', 'oai.repository_id', 'general.show_upgrade_warning', 'queues.job_runner', 'queues.job_runner_max_jobs', 'queues.job_runner_max_execution_time', 'queues.job_runner_max_memory', 'queues.job_runner_cross_request_lock', 'queues.process_jobs_at_task_scheduler', 'queues.delete_failed_jobs_after', 'schedule.task_runner', 'schedule.task_runner_interval', 'schedule.scheduled_tasks_report_error_only', 'cache.web_cache', 'cache.web_cache_hours', 'files.umask'].map((k) => [k, val(k)])),
        };
    };

    // An installation of the script's own; `seed` runs on the fleet, under its lock, before the copy.
    let own = null;
    const copy = async (seed, config = []) => { const s = await seed(); own = await ownServer(fleet, {config}); app = own.app; sql(app, 'select 1'); return s; };
    const conf = (keys) => { let x = fs.readFileSync(app.configFile, 'utf8'); for (const [s, k, v] of keys) x = setKey(x, s, k, v); fs.writeFileSync(app.configFile, x); };
    const conceal = (key) => fs.writeFileSync(app.configFile, fs.readFileSync(app.configFile, 'utf8').split('\n').filter((l) => l.split('=')[0].trim() !== key).join('\n'));
    const ownLog = () => { // the copy's server output, by what it is
        const from = fs.statSync(own.logFile).size;
        return () => {
            const out = {versionCheck: 0, deprecated: 0, other: [], server: []};
            for (const l of fs.readFileSync(own.logFile).subarray(from).toString('utf8').split('\n')) {
                if (!l.trim() || /:\d+ (Accepted|Closing)$/.test(l)) continue;
                const r = l.match(/ \[(\d{3})\]: (\w+) (\S+)/);
                if (r) { if (Number(r[1]) >= 500) out.server.push(`${r[1]} ${r[2]} ${rel(r[3])}`); continue; }
                if (/Failed to retrieve the latest version info/.test(l)) out.versionCheck++; else if (/PHP Deprecated/.test(l)) out.deprecated++; else if (/^\[\d+\] \[/.test(l)) { const x = flat(l.replace(/^(\[[^\]]*\]\s*)+/, ''), 200); if (!out.other.includes(x)) out.other.push(x); }
            }
            return out;
        };
    };
    const filesIn = () => { const dir = (fs.readFileSync(app.configFile, 'utf8').match(/^files_dir\s*=\s*"?([^"\n]+?)"?\s*$/m) || [])[1]; return fs.readdirSync(dir, {recursive: true}).map(String).filter((f) => fs.statSync(path.join(dir, f)).isFile()).sort(); };

    const PARTS = {
        // =========================================================================================================== gate
        async gate() {
            const g = await fleet.api.createContext({tag: `${t}g`, users: OJS ? [{username: `${t}sb`, roles: ['subscriptionManager']}] : []});
            const levels = [...Object.entries(LEVELS[name]).map(([k, u]) => [k, u, PK]), ...(OJS ? [['subscriptionManager', `${t}sb`, g.path]] : [])];
            for (const [lvl, u, ctx] of levels) await step(lvl, async () => {
                const l = await open(u, {ctx}), {page} = l, out = {user: u, dashboard: rel(page.url())};
                for (const [k, a] of [['site', '/index.php/index/en'], ['journal', `/index.php/${ctx}/en`]]) { await go(page, app.url(a)); await snap(page, `${lvl}-${k}`); out[`${k}Menu`] = await page.evaluate(USERMENU); }
                await go(page, app.url(`/index.php/${ctx}/en/submissions`)); await snap(page, `${lvl}-editorial`); out.side = {at: rel(page.url()), entries: await page.evaluate(SIDE)};
                const landings = {};
                for (const op of OPS) { const s = await go(page, site(op)); const r = await page.evaluate(READ); const k = `${s} ${rel(page.url())} | ${flat(await page.locator('.pkp_structure_main, main').first().innerText().catch(() => r.text), 120)}`; (landings[k] = landings[k] || []).push(op || '/'); if (!op || op === '/systemInfo') await snap(page, `${lvl}-admin${op.replace('/', '-')}`); }
                out.landings = landings; out.crashes = l.crashes; await l.done(); return out;
            });
            await step('signedOut', async () => {
                const l = await open(null), {page} = l, landings = {};
                for (const op of OPS) { const s = await go(page, site(op)); const r = await page.evaluate(READ); landings[op || '/'] = `${s} ${decodeURIComponent(rel(page.url()))} | ${r.h1}`; if (!op) await snap(page, 'signed-out-admin'); }
                await go(page, site('/systemInfo')); // and the sign-in leads back
                await page.locator('input#username').fill('admin'); await page.locator('input#password').fill('admin'); await page.locator('form#login button[type="submit"], form#login .submit').first().click(); await page.waitForURL(/admin\/systemInfo/, {timeout: T}).catch(() => {}); await idle(page);
                const back = await at(page, 'signed-in-from-there'); await signOut(page); await l.done(); return {landings, back: [back.url, back.h1]};
            });
            await step('adminNoRole', async () => { // the Site Administrator holding no role in the journal
                sql(app, `delete from user_user_groups where user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = ${g.contextId})`);
                const l = await open('admin'), {page} = l, out = {};
                await go(page, app.url(`/index.php/${g.path}/en`)); await snap(page, 'norole-public'); out.userMenu = await page.evaluate(USERMENU);
                await go(page, app.url(`/index.php/${g.path}/en/submissions`)); out.submissions = rel(page.url()); await go(page, app.url(`/index.php/${g.path}/en/dashboard/editorial`)); out.dashboard = rel(page.url());
                await go(page, app.url(`/index.php/${g.path}/en/management/settings/context`)); await snap(page, 'norole-editorial'); out.editorial = {at: rel(page.url()), side: await page.evaluate(SIDE), text: flat((await page.evaluate(READ)).text, 200)};
                const a = page.locator('nav#app-nav a, nav[aria-label="Site Navigation"] a').filter({hasText: /^\s*Administration\s*$/}).first();
                out.sideEntryShown = await a.isVisible().catch(() => false); if (out.sideEntryShown) { await a.click(); await page.waitForURL(/\/admin$/); await idle(page); out.opens = await at(page, 'norole-admin'); }
                for (const c of [g.path, PK]) { const landings = {}; for (const op of OPS) { const s = await go(page, app.url(`/index.php/${c}/en/admin${op}`)); const k = `${s} ${rel(page.url()).replace(c, '{path}')} | ${flat(await page.locator('.pkp_structure_main, main').first().innerText().catch(() => ''), 120)}`; (landings[k] = landings[k] || []).push(op || '/'); if (!op) await snap(page, `journal-path-${c === PK ? 'pk' : 'scratch'}`); } out[c === PK ? 'pkPath' : 'noRolePath'] = landings; }
                await go(page, app.url(`/index.php/${PK}/admin`)); out.noLanguage = rel(page.url());
                await go(page, app.url('/index.php/index/admin')); const s = await page.evaluate(READ); out.siteAgain = [rel(page.url()), s.h1]; out.crashes = l.crashes;
                await l.done(); return out;
            });
        },
        // ========================================================================================================= norole
        async norole() {
            const g = await fleet.api.createContext({tag: `${t}n`});
            const l = await open('admin'), {page} = l;
            const way = async (label) => {
                const out = {};
                for (const [k, a] of [['dashboard', 'dashboard/editorial'], ['settings', 'management/settings/context'], ['tools', 'management/tools'], ['statistics', 'stats/editorial/editorial']]) {
                    await go(page, app.url(`/index.php/${g.path}/en/${a}`)); await snap(page, `${label}-${k}`); const e = page.locator('nav#app-nav a, nav[aria-label="Site Navigation"] a').filter({hasText: /^\s*Administration\s*$/}).first();
                    out[k] = {at: rel(page.url()), side: await page.evaluate(SIDE), entryShown: await e.isVisible().catch(() => false), heading: (await page.evaluate(READ)).h1}; if (out[k].entryShown) { await e.click(); await page.waitForURL(/\/admin$/); await idle(page); out[k].opens = (await page.evaluate(READ)).h1; }
                }
                await go(page, app.url(`/index.php/${g.path}/en`)); await page.locator('#navigationUser > li').filter({has: page.locator('ul')}).first().hover(); await sleep(400); await page.locator('#navigationUser a').filter({hasText: /^\s*Administration\s*$/}).first().click(); await page.waitForURL(/\/admin/); await idle(page); out.userMenuOpens = (await page.evaluate(READ)).h1; return out;
            };
            await step('asManager', () => way('manager')); // the control: the seeding enrols admin as a manager
            sql(app, `delete from user_user_groups where user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = ${g.contextId})`);
            await step('noRole', () => way('norole'));
        },
        // =========================================================================================================== page
        async page() {
            const g = await fleet.api.createContext({tag: `${t}p`});
            const job = await fleet.api.createJob({state: 'failed'});
            const l = await open('admin'), {page} = l, log = serverLog(app);
            await step('waysIn', async () => {
                const out = {};
                for (const [k, a] of [['site', '/index.php/index/en'], ['pk', `/index.php/${PK}/en`], ['scratch', `/index.php/${g.path}/en`]]) {
                    await go(page, app.url(a)); await snap(page, `public-${k}`); const entry = page.locator('#navigationUser a').filter({hasText: /^\s*Administration\s*$/});
                    const entries = await entry.count(); await page.locator('#navigationUser > li').filter({has: page.locator('ul')}).first().hover(); await sleep(400); await entry.first().click(); await page.waitForURL(/\/admin/); await idle(page);
                    out[k] = {entries, at: rel(page.url()), h1: (await page.evaluate(READ)).h1};
                }
                for (const [k, c] of [['pkSide', PK], ['scratchSide', g.path]]) {
                    await go(page, app.url(`/index.php/${c}/en/dashboard/editorial`)); await snap(page, `editorial-${k}`); const side = await page.evaluate(SIDE);
                    const ini = page.locator('header button, .app__header button, .app__headerActions button'); const header = (await ini.allInnerTexts()).map((x) => flat(x, 40));
                    await ini.last().click(); await sleep(600); await shot(page, `${PART}-header-menu-${k}`, {viewport: true}); const accountMenu = flat(await page.locator('.pkpDropdown__content:visible, [role="menu"]:visible, .app__userNav:visible, .app__headerActions').last().innerText().catch(() => null), 300); await ini.last().click().catch(() => {}); await sleep(400);
                    await page.locator('nav#app-nav a, nav[aria-label="Site Navigation"] a').filter({hasText: /^\s*Administration\s*$/}).first().click(); await page.waitForURL(/\/admin/); await idle(page);
                    out[k] = {side, header, accountMenu, at: rel(page.url()), h1: (await page.evaluate(READ)).h1};
                }
                await go(page, app.url('/index.php/index/admin')); out.typed = rel(page.url()); return out;
            });
            await step('administration', async () => {
                await go(page, site()); const out = await at(page, 'administration');
                out.panels = await page.evaluate(() => [...document.querySelectorAll('main h2')].map((h) => { let b = h.parentElement; while (b && !b.querySelector('a, button')) b = b.parentElement; const tx = (e) => e.innerText.replace(/\s+/g, ' ').trim(); return {heading: tx(h), text: tx(h.nextElementSibling), buttons: [...b.querySelectorAll('a, button')].map(tx)}; }));
                out.fields = await page.locator('main input:visible, main select:visible, main textarea:visible').count(); out.controls = (await page.locator('main a:visible, main button:visible').allInnerTexts()).map((x) => flat(x));
                await loc(page, 'Administration: the panels\' headings', page.locator('main h2')); await loc(page, 'Administration: the trail (none)', page.locator('nav.app__breadcrumbs'));
                out.header = (await page.locator('header').first().innerText().catch(() => '')).split('\n').map((x) => x.trim()).filter(Boolean); return out;
            });
            await step('askedThenCancel', async () => { const out = {}; for (const b of ['Expire User Sessions', 'Delete Template Cache', 'Delete Task Logs']) { await go(page, site()); l.dialogs.length = 0; await page.getByRole('button', {name: b, exact: true}).click(); await sleep(1200); out[b] = {asked: [...l.dialogs], at: rel(page.url())}; } return out; });
            await step('pagesAndTrails', async () => {
                const out = {}, press = {hosted: `Hosted ${PLURAL[name]}`, settings: 'Site Settings', sysinfo: 'View System Information', jobs: 'View Jobs', failed: 'View Failed Jobs'};
                for (const [k, b] of Object.entries(press)) { await go(page, site()); await page.locator('main').getByRole('link', {name: b, exact: true}).click(); await page.waitForURL(/\/admin\/\w+/); await idle(page); out[k] = await at(page, `to-${k}`); await page.locator('nav.app__breadcrumbs a').first().click(); await page.waitForURL(/\/admin$/); await idle(page); out[k].trailLinkOpens = (await page.evaluate(READ)).h1; }
                await go(page, site('/failedJobs')); await failedRow(page, job.id).getByRole('link', {name: 'Details'}).click(); await page.waitForURL(/failedJobDetails/); await idle(page); out.details = await at(page, 'to-details'); await page.locator('nav.app__breadcrumbs a').first().click(); await page.waitForURL(/\/admin$/); await idle(page); out.details.trailLinkOpens = (await page.evaluate(READ)).h1;
                await page.goBack(); await idle(page); out.browserBack = (await page.evaluate(READ)).h1; out.crashes = [...l.crashes]; return out;
            });
            await step('systemInfo', async () => {
                await go(page, site('/systemInfo')); const out = {...await at(page, 'system-information'), ...await readInfo(page, app.configFile)};
                out.stored = sql(app, "select major||'.'||minor||'.'||revision||'.'||build||' '||date_installed from versions where product_type='core' order by date_installed desc");
                await loc(page, 'System Information: a section\'s row', page.locator('.app--admin__systemInfoGroup')); await loc(page, 'System Information: Version history', page.getByRole('table', {name: 'Version history'}));
                const [tab] = await Promise.all([page.context().waitForEvent('page', {timeout: T}), page.getByRole('link', {name: 'Extended PHP Information'}).click()]); await tab.waitForLoadState('load'); await shot(tab, `${PART}-phpinfo`, {viewport: true});
                out.phpinfo = {at: rel(tab.url()), title: await tab.title(), h1: flat(await tab.locator('h1').first().innerText()), stays: rel(page.url())}; await tab.close(); return out;
            });
            await step('checkForUpdates', async () => {
                await go(page, site()); await page.getByRole('link', {name: 'View System Information'}).click(); await page.waitForURL(/systemInfo/); await idle(page); const from = log.mark(), c0 = l.crashes.length;
                const w = page.waitForResponse(/versionCheck=1/, {timeout: 90_000}); await page.getByRole('link', {name: 'Check for updates', exact: true}).click(); const r = await w; await idle(page).catch(() => {}); await snap(page, 'check-for-updates');
                const out = {status: r.status(), body: flat(await page.locator('body').innerText(), 300), title: await page.title(), h1: await page.locator('h1').count(), crashes: l.crashes.slice(c0), log: log.requests(from, {only: 'versionCheck'}).map((x) => `${x.status} ${x.path} :: ${x.lines.map((y) => flat(y, 200)).join(' // ')}`.slice(0, 900))};
                await page.goBack(); await idle(page); const b = await page.evaluate(READ); out.back = [rel(page.url()), b.h1]; return out;
            });
            await step('journalSettings', async () => { await go(page, app.url(`/index.php/${PK}/en/management/settings/context`)); const o = await at(page, 'journal-settings'); return {h1: o.h1, notices: o.notices}; });
            await step('french', async () => { const f = await open('admin'); await go(f.page, site('', 'fr_CA')); const out = await at(f.page, 'french'); out.codes = await rawKeys(f.page); out.panels = (await f.page.locator('main h2, main p').allInnerTexts()).map((x) => flat(x, 200)); await f.done(); return out; });
            sql(app, `delete from failed_jobs where id = ${Number(job.id)}`);
        },
        // ============================================================================================================ own
        async own() {
            const s = await copy(async () => {
                const c = await fleet.api.createContext({tag: `${t}o`}), made = [];
                for (let i = 0; i < 4; i++) made.push((await fleet.api.createJob({state: 'failed'})).id); const queued = (await fleet.api.createJob({state: 'queued'})).id; return {c, made, queued};
            });
            sql(fleet, `delete from failed_jobs where id in (${s.made.map(Number).join(',')})`); sql(fleet, `delete from jobs where id = ${Number(s.queued)}`); await lock.give(); lock.turn = async () => {};
            sql(app, `delete from failed_jobs where id not in (${s.made.map(Number).join(',')})`); sql(app, 'create table k1_failed as select * from failed_jobs');
            const ctxId = sql(app, `select ${ID} from ${table} where path = '${PK}'`);
            // every page and every button, each with what the server wrote and whether a password was asked
            const tour = async (label) => {
                sql(app, 'delete from failed_jobs'); sql(app, 'insert into failed_jobs select * from k1_failed'); const ids = rows();
                const l = await open('admin', {remember: false}), {page} = l, out = {}; l.answer = 'accept';
                const act = async (k, f) => { const end = ownLog(), before = filesIn(), d0 = l.dialogs.length; let got; try { got = await f(); } catch (e) { got = {FAILED: flat(e.message, 300)}; } await sleep(700); await snap(page, `${label}-${k}`); const r = await page.evaluate(READ).catch(() => ({})), log = end(), after = filesIn(); out[k] = {at: rel(page.url()), h1: r.h1, asked: l.dialogs.slice(d0), passwordBoxes: r.password, notices: r.notices, versionCheck: log.versionCheck, ...(log.deprecated ? {deprecatedLines: log.deprecated} : {}), ...(log.other.length ? {otherLines: log.other} : {}), ...(log.server.length ? {server: log.server} : {}), newFiles: after.filter((x) => !before.includes(x)), goneFiles: before.filter((x) => !after.includes(x)).length, ...(got ? {got} : {})}; };
                const press = (b) => async () => { await page.getByRole('button', {name: b, exact: true}).click(); await sleep(500); await page.waitForLoadState('load'); await idle(page).catch(() => {}); };
                const load = (u) => async () => ({status: await go(page, u)});
                await act('administration', load(site())); await act('hosted', load(site('/contexts'))); await act('siteSettings', load(site('/settings'))); await act('wizard', load(site(`/wizard/${ctxId}`))); await act('systemInfo', load(site('/systemInfo'))); await act('jobs', load(site('/jobs')));
                await act('failedJobs', load(site('/failedJobs'))); await act('details', async () => { await failedRow(page, ids[0]).getByRole('link', {name: 'Details'}).click(); await page.waitForURL(/failedJobDetails/); await idle(page); });
                await go(page, site('/failedJobs')); await act('tryAgain', async () => { await failedRow(page, ids[0]).getByRole('button', {name: 'Try Again', exact: true}).click(); await idle(page); return {left: rows().length}; });
                await act('delete', async () => { await failedRow(page, ids[1]).getByRole('button', {name: 'Delete', exact: true}).click(); await idle(page); return {left: rows().length}; });
                await act('requeueAll', async () => { await page.getByRole('button', {name: 'Requeue All Failed Jobs'}).click(); await idle(page); await sleep(500); return {left: rows().length}; });
                await go(page, site('/systemInfo')); await act('phpinfo', async () => { const [tab] = await Promise.all([page.context().waitForEvent('page', {timeout: T}), page.getByRole('link', {name: 'Extended PHP Information'}).click()]); await tab.waitForLoadState('load'); const r = {title: await tab.title()}; await tab.close(); return r; });
                await act('checkForUpdates', async () => { await page.getByRole('link', {name: 'Check for updates', exact: true}).click(); await page.waitForURL(/versionCheck/); await idle(page).catch(() => {}); });
                const logs = path.join((fs.readFileSync(app.configFile, 'utf8').match(/^files_dir\s*=\s*"?([^"\n]+?)"?\s*$/m) || [])[1], 'scheduledTaskLogs'); fs.mkdirSync(logs, {recursive: true}); fs.writeFileSync(path.join(logs, 'K1-probe.log'), 'a task log\n');
                await go(page, site()); await act('logLink', async () => { const dl = page.waitForEvent('download', {timeout: T}); await page.goto(site('/downloadScheduledTaskLogFile?file=K1-probe.log')).catch(() => {}); return {download: (await dl).suggestedFilename()}; });
                await go(page, site()); await act('deleteDataCaches', press('Delete Data Caches')); await act('deleteTemplateCache', press('Delete Template Cache')); await act('systemInfoAfterTemplates', load(site('/systemInfo'))); await go(page, site()); await act('deleteTaskLogs', press('Delete Task Logs'));
                await act('dashboard', load(app.url(`/index.php/${PK}/en/dashboard/editorial`))); await act('journalSettings', load(app.url(`/index.php/${PK}/en/management/settings/context`))); await act('journalPath', load(app.url(`/index.php/${PK}/en/admin`))); await act('confirmAccess', load(site('/confirmAccess')));
                if (label === 'timeout') { await go(page, site()); await sleep(70_000); await act('afterSeventySeconds', load(site())); await act('systemInfoThen', async () => { await page.getByRole('link', {name: 'View System Information'}).click(); await page.waitForURL(/systemInfo/); await idle(page); }); await go(page, site()); await act('dataCachesThen', press('Delete Data Caches')); }
                await go(page, site()); await act('expireSessions', async () => { await page.getByRole('button', {name: 'Expire User Sessions', exact: true}).click(); await page.waitForURL(/login/, {timeout: T}); });
                out.crashes = [...l.crashes]; await l.done(); return out;
            };
            await step('everyPageAndButton', () => tour('plain'));
            await step('withPasswordTimeout', async () => { conf([['security', 'password_timeout', '1']]); const out = await tour('timeout'); const l = await open('admin'); await go(l.page, site('/systemInfo')); out.row = (await readInfo(l.page, app.configFile)).asked['security.password_timeout']; await l.done(); conceal('password_timeout'); return out; });
            await step('otherAccountsLog', async () => { const out = {}; for (const [k, u] of [['manager', 'manager.maya'], ['signedOut', null]]) { const l = await open(u); const end = ownLog(); await go(l.page, site()); await go(l.page, site('/systemInfo')); await sleep(500); out[k] = end(); await l.done(); } return out; });
            await step('configuration', async () => { // the mail server's lines filled in, and a value of each other shape
                conf([['email', 'smtp_auth', 'tls'], ['email', 'smtp_username', 'k1mailer'], ['email', 'smtp_password', 'k1mailsecret'], ['security', 'k1_single', "'in single quotes'"], ['security', 'k1_true', 'true'], ['security', 'k1_false', 'FALSE'], ['security', 'k1_zero', '0'], ['security', 'k1_octal', '0777'], ['security', 'k1_hex', '0x1F'], ['security', 'k1_decimal', '1.50'], ['security', 'k1_empty', ''], ['security', 'k1_quoted_on', '"On"'], ['security', 'k1_quoted_octal', '"0022"'], ['security', 'k1_comment', '5 ; five'], ['security', 'k1_words', 'two words']]);
                const l = await open('admin'); await go(l.page, site('/systemInfo')); const o = await readInfo(l.page, app.configFile); await snap(l.page, 'configuration'); await l.done(); for (const k of ['single', 'true', 'false', 'zero', 'octal', 'hex', 'decimal', 'empty', 'quoted_on', 'quoted_octal', 'comment', 'words']) conceal(`k1_${k}`);
                return {hidden: o.hidden, differs: o.differs, asked: o.asked, sameOrder: o.sameOrder, rows: [o.rows, o.inFile]};
            });
            await step('upgradedSite', async () => { // two releases installed one after the other
                const p = sql(app, "select product from versions where product_type='core'"); sql(app, `insert into versions (major, minor, revision, build, date_installed, current, product_type, product, sitewide) values (3, 4, 0, 5, '2024-03-05 14:30:00', 0, 'core', '${p}', 1)`);
                const l = await open('admin'); await go(l.page, site('/systemInfo')); const o = await readInfo(l.page, app.configFile); await snap(l.page, 'upgraded'); await l.done(); return {parts: o.parts, history: o.history};
            });
            await step('oneJournal', async () => { sql(app, `delete from ${table} where path <> '${PK}'`); const l = await open('admin'), out = {}; await go(l.page, app.url('/index.php/index/en')); out.siteOpens = rel(l.page.url()); out.userMenu = await l.page.evaluate(USERMENU); await go(l.page, app.url('/index.php/index/admin')); const r = await l.page.evaluate(READ); out.admin = [rel(l.page.url()), r.h1]; await snap(l.page, 'one-journal'); await l.done(); return out; });
        },
        // ======================================================================================================== release
        async release() {
            const {startStub, ensureCa} = require(path.join(ROOT, 'shared/playwright/checks/sync/pkp-lib-13508/crossref-stub.js'));
            process.env.PHP_INI_SCAN_DIR = `:${ensureCa(CA_DIR).iniDir}`; // the copy's server trusts the stand-in
            const short = {ojs: 'ojs', omp: 'omp', ops: 'ops'}[name], product = OJS ? 'ojs2' : name; let mode = 'same'; const got = [];
            const xml = (release, more = '') => `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE version SYSTEM "../../lib/pkp/dtd/version.dtd">\n<version>\n\t<application>${product}</application>\n\t<type>core</type>\n\t<release>${release}</release>\n\t<tag>${release.replace(/\./g, '_')}</tag>\n\t<date>2027-02-03</date>\n\t<info>https://pkp.sfu.ca/${short}/</info>\n\t<package>https://pkp.sfu.ca/${short}/download/${short}-${release}.tar.gz</package>\n${more}</version>\n`;
            const current = sql(fleet, "select major||'.'||minor||'.'||revision||'.'||build from versions where product_type='core' and current=1"), patch = (from) => `\t<patch from="${from}">https://pkp.sfu.ca/${short}/download/patch/${short}-${from}_to_9.patch.gz</patch>\n`;
            const ok = (body) => ({status: 200, type: 'application/xml', body});
            const ANSWER = {newer: () => ok(xml('3.5.0.9')), major: () => ok(xml('3.6.0.1')), same: () => ok(xml(current)), older: () => ok(xml('3.4.0.9')), patchHere: () => ok(xml('3.5.0.9', patch(current))), patchElsewhere: () => ok(xml('3.5.0.9', patch('3.4.0.9'))), error503: () => ({status: 503, type: 'text/plain', body: 'Service Unavailable'}), notFound: () => ({status: 404, type: 'text/html', body: '<html><body>Not Found</body></html>'}), dropped: () => ({destroy: true}), webPage: () => ({status: 200, type: 'text/html', body: '<!DOCTYPE html><html><head><title>Maintenance</title></head><body><p>Back soon<br></body></html>'}), empty: () => ({status: 200, type: 'application/xml', body: ''}), slow: () => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 12_000); return ok(xml('3.5.0.9')); }};
            const stub = await startStub({dir: CA_DIR, port: await freePort(), logFile: outFile('stand-in.log'), handle: (method, address) => { got.push(address); return ANSWER[mode](); }});
            try {
                const proxy = `"http://127.0.0.1:${stub.port}"`, job = await copy(async () => { const j = (await fleet.api.createJob({state: 'failed'})).id; await fleet.api.createContext({tag: `${t}r`}); return j; }, [['proxy', 'http_proxy', proxy], ['proxy', 'https_proxy', proxy]]);
                sql(fleet, `delete from failed_jobs where id = ${Number(job)}`); await lock.give(); lock.turn = async () => {};
                const ctxId = sql(app, `select ${ID} from ${table} where path = '${PK}'`), A = await open('admin'), {page} = A, M = await open('manager.maya', {ctx: PK});
                for (const x of [A, M]) await x.page.context().route(/^https:\/\/pkp\.sfu\.ca\//, (r) => r.fulfill({status: 200, contentType: 'text/html', body: `<title>stood in</title><h1>${r.request().url()}</h1>`}));
                const PAGES = {administration: site(), hosted: site('/contexts'), siteSettings: site('/settings'), systemInfo: site('/systemInfo'), jobs: site('/jobs'), failedJobs: site('/failedJobs'), details: site(`/failedJobDetails/${job}`), wizard: site(`/wizard/${ctxId}`)};
                const read = async (k, p, u, label) => { got.length = 0; const end = ownLog(), t0 = Date.now(), status = await go(p, u), secs = Math.round((Date.now() - t0) / 1000); await snap(p, label); const r = await p.evaluate(READ), log = end(); return {status, h1: r.h1, title: r.title, notices: r.notices, asked: got.length, ...(secs > 9 ? {seconds: secs} : {}), ...(status >= 400 ? {text: r.text} : {}), ...(log.versionCheck ? {versionCheckLines: log.versionCheck} : {}), ...(got.some((x) => !/-version\.xml/.test(x)) ? {alsoAsked: got.filter((x) => !/-version\.xml/.test(x))} : {}), ...(log.other.length ? {otherLines: log.other.slice(0, 4)} : {})}; };
                const check = async (label) => { got.length = 0; await page.goto('about:blank'); const w0 = ownLog(); await go(page, site('/systemInfo')); const link = page.getByRole('link', {name: 'Check for updates', exact: true}); if (!(await link.count())) return {noLink: true, text: (await page.evaluate(READ)).text}; got.length = 0; const w = page.waitForResponse(/versionCheck=1/, {timeout: 90_000}); await link.click(); const r = await w; await idle(page).catch(() => {}); await snap(page, `check-${label}`); const log = w0(); return {status: r.status(), asked: got.length, linkLeft: await link.count(), h1: await page.locator('h1').allInnerTexts(), lines: (await page.locator('main .app__contentPanel > p').allInnerTexts().catch(() => [])).map((x) => flat(x)), links: await page.locator('main .app__contentPanel > p a').evaluateAll((a) => a.map((x) => `${x.innerText.trim()} -> ${x.getAttribute('href')} [${x.target}]`)), ...(log.other.length ? {otherLines: log.other.slice(0, 4)} : {})}; };
                await step('newer', async () => { mode = 'newer'; const out = {}; for (const [k, u] of Object.entries(PAGES)) out[k] = await read(k, page, u, `newer-${k}`); return out; });
                await step('noticeLink', async () => { const out = {}; for (const k of ['administration', 'hosted', 'siteSettings', 'systemInfo']) { await go(page, PAGES[k]); const a = page.locator('main .pkpNotification:visible a').first(); await loc(page, `the newer-release notice's link (${k})`, a); const [tab] = await Promise.all([page.context().waitForEvent('page', {timeout: 8000}).catch(() => null), a.click()]); if (tab) await tab.waitForLoadState('load').catch(() => {}); out[k] = {text: flat(await a.innerText()), newTab: !!tab, opens: tab ? tab.url() : page.url()}; if (tab) await tab.close(); } return out; });
                await step('managersNotice', async () => { const u = app.url(`/index.php/${PK}/en/management/settings/context`); return {manager: await read('m', M.page, u, 'newer-manager'), admin: await read('a', page, u, 'newer-admin-journal'), dashboard: await read('d', M.page, app.url(`/index.php/${PK}/en/dashboard/editorial`), 'newer-dashboard')}; });
                await step('newerInFrench', async () => { const f = await open('admin'); await go(f.page, site('', 'fr_CA')); const r = await at(f.page, 'newer-french'); await f.done(); return {h1: r.h1, notices: r.notices}; });
                for (const m of ['newer', 'major', 'same', 'older', 'patchHere', 'patchElsewhere', 'error503', 'notFound', 'dropped', 'webPage', 'empty']) await step(`answer-${m}`, async () => { mode = m; const out = {}; for (const k of m === 'webPage' || m === 'patchHere' ? Object.keys(PAGES) : ['administration', 'systemInfo']) out[k] = await read(k, page, PAGES[k], `${m}-${k}`); if (m === 'webPage' || m === 'patchHere') out.journalSettings = await read('j', M.page, app.url(`/index.php/${PK}/en/management/settings/context`), `${m}-journal-settings`); out.check = await check(m); return out; });
                await step('answer-slow', async () => { mode = 'slow'; return {administration: await read('s', page, PAGES.administration, 'slow')}; });
                await step('warningOff', async () => { mode = 'newer'; conf([['general', 'show_upgrade_warning', 'Off']]); const out = {}; for (const [k, u] of Object.entries(PAGES)) out[k] = await read(k, page, u, `off-${k}`); out.journalSettings = await read('j', M.page, app.url(`/index.php/${PK}/en/management/settings/context`), 'off-journal-settings'); out.check = await check('off'); return out; });
                await step('warningOffUnreachable', async () => { conf([['proxy', 'http_proxy', DEAD], ['proxy', 'https_proxy', DEAD]]); const out = {administration: await read('a', page, PAGES.administration, 'off-dead'), check: await check('off-dead')}; conf([['proxy', 'http_proxy', proxy], ['proxy', 'https_proxy', proxy]]); return out; });
                await step('beacon', async () => { conf([['general', 'show_upgrade_warning', 'On'], ['general', 'enable_beacon', 'On']]); const out = await read('b', page, PAGES.administration, 'beacon'); out.address = got.map((x) => x.replace(/id=[^&]+/, 'id={id}')); return out; });
                F.crashes = [...A.crashes, ...M.crashes]; record(`facts-${PART}`, F);
            } finally { await stub.close().catch(() => {}); }
        },
    };
    if (!PARTS[PART]) throw new Error(`PART=${Object.keys(PARTS).join('|')}`);
    await lock.take();
    try { await PARTS[PART](); } finally { for (const b of browsers.splice(0)) await b.close().catch(() => {}); if (own) await own.close(); await lock.give(); record(`facts-${PART}`, F); }
});
