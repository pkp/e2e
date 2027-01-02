// U61 on stable-3_5_0, claim check, chunk K2: expiring the sessions, the stored copies, the task logs, the report email and its
// link, the stored public pages. Spec: lines/stable-3_5_0/docs/specs/U61-system-administration.md, Actors (its last two rows),
// Rules 9 to 12, 22, 23, Side effects (first and last bullets), Settings bullets 6 and 8, register A2, A5, note q3. OJS, OMP, OPS.
// Every part seeds a scratch journal (press, server) on the fleet, then drives the kit's ownServer(), since the four buttons act
// on the whole installation. "Delete Template Cache" also empties the checkout's cache/t_compile and cache/*.css, which the
// fleet shares on 3.5: pages are built again, nothing else.
//
// PART= (one per call):
//   sessions  Rule 9: the box, Cancel, OK, every level's open browser and its sign-in again; a tab left open from before
//   stores    Rules 10, 11, A2, q3: what "Delete Data Caches" empties, by key and on screen (the plugin gallery's list from a
//             stand-in of this script's own, the "Downloads" chart, an HTML galley), then "Delete Template Cache"
//   report    Rules 12, 22, 23, Settings 6, Actors: the email, the link as each level, "Delete Task Logs", the contact changed
//             on Site Settings, "scheduled_tasks_report_error_only" Off, a run by the built-in task runner; what sends or logs
//   webcache  Settings 8, A5: "web_cache" On, which pages are kept, a changed journal name, both buttons, the hours
// Run from the repo root, twice (PROBE_RUN=s1, s2), in the background:
//   PKP_E2E_LINE=stable-3_5_0 PART=sessions PROBE_RUN=s1 PROBE_FEATURE=U61-stable-3_5_0 PROBE_AGENT=ccK2 node bin/probe.js ojs \
//     lines/stable-3_5_0/shared/playwright/checks/U61-stable-3_5_0/K2/k2.js
// No bin/app-lock.sh in front: the script takes the app's shared lock for the seed and the copy, and gives it up.
// STEPS=<name,name> runs those steps alone, where they do not rest on another.
// Two more scripts settle lines of this chunk, both at the repo root and run with PKP_E2E_LINE=stable-3_5_0 as their headers say:
//   shared/playwright/checks/U61/I30D/i30d.js       Rule 11 after a theme's "Upgrade" (holds the app exclusively)
//   shared/playwright/checks/U60/I3-1223/install.js A10, the install page's port
// Outputs: facts-<part>-<run>-<app>.json (a step that stopped is under "failed"), snapshots <part>-<nn>-<label>-<run>-<app>.
// No file of another run is read. No assertions: it records, the reader judges.
const fs = require('fs');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const {spawn} = require('child_process');
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, sql, cli, ownServer, tag, outFile} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../../../..');
const PART = process.env.PART || '';
const RUN = process.env.PROBE_RUN || 's0';
const STEPS = process.env.STEPS ? process.env.STEPS.split(',') : null;
const T = 30_000;
const TOOL = 'lib/pkp/tools/scheduler.php';
const ERR = '--name=PKP\\task\\UpdateIPGeoDB'; // ends in error: the installs reach no outside server
const OK = '--name=PKP\\task\\RemoveFailedJobs';
const ASK = {expire: 'Expire User Sessions', data: 'Delete Data Caches', template: 'Delete Template Cache', logs: 'Delete Task Logs'};
const LEVELS = {
    ojs: {man: 'manager', sub: 'sectionEditor', cop: 'copyeditor', rev: 'externalReviewer', aut: 'author', rea: 'reader'},
    omp: {man: 'manager', sub: 'sectionEditor', cop: 'copyeditor', rev: 'externalReviewer', aut: 'author', rea: 'reader'},
    ops: {man: 'manager', sub: 'sectionEditor', cop: 'editorialBoardMember', aut: 'author', rea: 'reader'},
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clock = () => new Date().toISOString().slice(11, 19);
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php/, '');
const sha1 = (s) => crypto.createHash('sha1').update(s).digest('hex');
const md5 = (s) => crypto.createHash('md5').update(s).digest('hex');
function walk(dir) {
    const out = [];
    for (const e of fs.existsSync(dir) ? fs.readdirSync(dir, {withFileTypes: true}) : []) { const p = path.join(dir, e.name); if (e.isDirectory()) out.push(...walk(p)); else out.push(p); }
    return out;
}

// the app's shared lock, held for the seed and the copy only
const lock = (app) => new Promise((resolve, reject) => {
    const h = spawn('bin/app-lock.sh', ['shared', app, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: REPO, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) resolve(() => new Promise((done) => { h.on('exit', done); h.stdin.end(); })); });
});

const READ = () => {
    const tx = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
    const seen = (e) => e.getClientRects().length > 0;
    return {
        title: document.title, h1: [...document.querySelectorAll('h1')].filter(seen).map(tx).filter(Boolean),
        loginForm: !!document.querySelector('form#login'),
        notices: [...document.querySelectorAll('.pkpNotification, .pkp_notification, .app__notifications [role="alert"], [role="alert"], .pkp_form_error')].filter(seen).map(tx).filter(Boolean),
        text: tx(document.body).slice(0, 300),
    };
};
const CHART = (id) => { const d = ((window.pkpUsageStats || {}).data || {}).Submission; const s = d && d[id]; return {figures: s ? {total: s.total, data: s.data, label: s.label} : null, canvas: document.querySelectorAll('canvas').length}; };

forEachApp(async (fleet) => {
    const N = fleet.name, OJS = N === 'ojs', OMP = N === 'omp', OPS = N === 'ops';
    const t = tag(`u61vk2${PART.slice(0, 2)}`);
    const facts = {failed: {}};
    const save = (k, v) => { facts[k] = v; record(`facts-${PART}`, facts); console.log(`[${RUN} ${PART} ${N}] ${clock()} [${k}]`, JSON.stringify(v).slice(0, 700)); };
    const step = async (k, fn) => { if (STEPS && !STEPS.includes(k)) return; try { save(k, await fn()); } catch (e) { facts.failed[k] = flat(e.stack || e.message, 900); record(`facts-${PART}`, facts); console.log(`[${RUN} ${PART} ${N}] ${clock()} [${k} FAILED]`, facts.failed[k]); } };
    let app = null, n = 0;
    const browsers = [];

    // ---- seeds on the fleet and the copy, under the lock
    const who = (k) => `${t}${k}`;
    const S = {};
    async function start(config, extra = {}) {
        const give = await lock(N);
        try {
            const c = await fleet.api.createContext({
                tag: t, users: Object.entries(LEVELS[N]).map(([k, role]) => ({username: who(k), roles: [role]})),
                ...(OPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}),
                ...(OJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {}), ...extra,
                context: {name: `K2 first name ${t}`, acronym: 'KTWO', ...(extra.context || {})},
            });
            S.ctx = c.contextId;
            if (extra.themeOptions) {
                const first = new Date(Date.now() - 100 * 86400e3).toISOString().slice(0, 10), html = OPS ? 'preprint.html' : 'article.html', pdf = OPS ? 'preprint.pdf' : 'article.pdf';
                const s = await fleet.api.createSubmission({
                    tag: `${t}s`, context: t, submitter: who('aut'), title: `K2 chart ${t}`, published: true, datePublished: first,
                    ...(OJS ? {issue: {volume: 1, number: 1, year: 2026}} : {}),
                    ...(OMP ? {publicationFormats: [{name: 'PDF', file: pdf, genre: 'Book Manuscript'}, {name: 'HTML', file: html, genre: 'Book Manuscript'}]} : {galleys: [{label: 'PDF', file: pdf}, {label: 'HTML', file: html}]}),
                    usage: [{daysAgo: 40, fileViews: [4, 0]}],
                });
                S.sub = s.submissionId;
            }
            const own = await ownServer(fleet, {config});
            app = own.app; S.log = own.logFile;
        } finally { await give(); }
        const cfg = fs.readFileSync(app.configFile, 'utf8');
        const val = (k) => (cfg.match(new RegExp(`^${k}\\s*=\\s*"?([^"\\n]+?)"?\\s*$`, 'm')) || [])[1];
        S.files = val('files_dir'); S.logs = path.join(S.files, 'scheduledTaskLogs');
        S.store = (cfg.match(/^\[cache\][\s\S]*?^path\s*=\s*"?([^"\n]+?)"?\s*$/m) || [])[1];
        facts.copy = {context: t, contextId: S.ctx, submission: S.sub || null, baseURL: app.baseURL};
    }
    const set = (key, value) => { const x = fs.readFileSync(app.configFile, 'utf8'), re = new RegExp(`^${key}\\s*=.*$`, 'm'); if (!re.test(x)) throw new Error(`no ${key} in the configuration`); fs.writeFileSync(app.configFile, x.replace(re, `${key} = ${value}`)); };
    const num = (q) => Number(sql(app, q));
    const ctx = (p = '') => app.url(`/index.php/${t}/en${p}`);
    const site = (p = '') => app.url(`/index.php/index/en${p}`);

    // ---- browsers
    const open = async (user = null, {ctxPath = null} = {}) => { // never "Keep me logged in"
        const b = await launch(app); browsers.push(b); b.page.setDefaultTimeout(T); b.dialogs = []; b.accept = false;
        const listen = (p) => p.on('dialog', (d) => { b.dialogs.push(`${d.type()}: ${d.message()}`); (d.type() === 'beforeunload' || b.accept ? d.accept() : d.dismiss()).catch(() => {}); });
        listen(b.page); b.listen = listen;
        if (user) { await signIn(b.page, user, {remember: false, ...(ctxPath ? {contextPath: ctxPath} : {})}); await idle(b.page).catch(() => {}); }
        b.done = async () => { browsers.splice(browsers.indexOf(b), 1); await b.close(); };
        return b;
    };
    const snap = async (page, label) => { const f = `${PART}-${String(++n).padStart(2, '0')}-${label}`; const s = await screen(page).catch((e) => ({url: page.url(), text: {}, notices: [], error: flat(e.message, 200)})); record(f, s); await shot(page, f).catch(() => {}); return s; };
    const go = async (page, url) => { const r = await page.goto(url, {timeout: 90_000}); await idle(page).catch(() => {}); return r ? r.status() : null; };
    const at = async (page, label) => { const s = label ? await snap(page, label) : null; return {url: rel(page.url()), ...await page.evaluate(READ), ...(s ? {seenNotices: s.notices} : {})}; };
    const mainText = async (page) => flat(await page.locator('main').first().innerText().catch(() => ''), 5000);
    /** Press one Administration button and answer the browser's box; the page is read at once and after a reload. */
    const press = async (b, key, {accept = true, label = null, open: fresh = true} = {}) => {
        const {page} = b; if (fresh) await go(page, site('/admin'));
        const before = await mainText(page), from = b.dialogs.length, sent = [];
        const on = (r) => { if (r.isNavigationRequest() && r.frame() === page.mainFrame()) sent.push(`${r.method()} ${rel(r.url())}`); };
        page.on('request', on); b.accept = accept;
        try {
            const nav = page.waitForNavigation({timeout: accept ? 60_000 : 3000}).catch(() => null);
            await page.getByRole('button', {name: ASK[key], exact: true}).click(); await nav;
            await page.waitForLoadState('load').catch(() => {}); await idle(page).catch(() => {});
        } finally { b.accept = false; page.off('request', on); }
        const o = {asked: b.dialogs.slice(from), sent, ...await at(page, label || `${key}-${accept ? 'ok' : 'cancel'}`)};
        o.sameText = (await mainText(page)) === before;
        if (accept && key !== 'expire' && fresh) { await page.reload(); await idle(page).catch(() => {}); const r = await page.evaluate(READ); o.reloaded = {notices: r.notices, sameText: (await mainText(page)) === before}; }
        return o;
    };
    /** Open a log link: the download, or what shows instead. */
    const openLog = async (b, url, label) => {
        const {page} = b, dl = page.waitForEvent('download', {timeout: 6000}).catch(() => null);
        let status = null; const on = (r) => { if (/downloadScheduledTaskLogFile/.test(r.url()) && !/login/.test(r.url())) status = `${r.status()} ${r.headers()['content-type'] || ''} ${r.headers()['content-disposition'] || ''}`.trim(); };
        page.on('response', on);
        await page.goto(url).catch(() => {}); const d = await dl; page.off('response', on);
        if (!d) return {download: null, status, ...await at(page, label), html: flat(await page.content(), 200)};
        const f = outFile(`${PART}-${label}.log`); await d.saveAs(f);
        return {download: d.suggestedFilename(), status, lines: fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => flat(l, 200))};
    };

    // ---- tasks and mail
    const logs = () => (fs.existsSync(S.logs) ? fs.readdirSync(S.logs).sort() : null);
    const run = (name) => { const had = new Set(logs() || []), r = cli(app, TOOL, ['test', name]); return {tool: flat(`${r.code} ${r.stdout} ${r.stderr}`.replace(/\x1b\[[0-9;]*m/g, ''), 200), log: (logs() || []).filter((f) => !had.has(f))}; };
    const mails = async (since) => { // the slot's one Mailpit: a message that names another server's address is another run's
        const r = await (await fetch(`${fleet.mailpitUrl}/api/v1/messages?limit=200`)).json(), out = [];
        for (const m of r.messages.filter((x) => new Date(x.Created) >= since)) { const hosts = String((await fleet.mail.fullMessage(m.ID)).Text).match(/https?:\/\/127\.0\.0\.1:\d+/g) || []; if (!hosts.length || hosts.includes(app.baseURL)) out.push(m); }
        return out;
    };
    const mailOf = async (id) => { const m = await fleet.mail.fullMessage(id); return {subject: m.Subject, from: `${m.From.Name} <${m.From.Address}>`, to: m.To.map((x) => `${x.Name} <${x.Address}>`), cc: (m.Cc || []).length + (m.Bcc || []).length, text: flat(m.Text, 700), link: (String(m.Text).match(/https?:\/\/\S*downloadScheduledTaskLogFile\S*/) || [])[0] || null, anchors: (String(m.HTML || '').match(/<a\b/g) || []).length}; };
    /** Run a task by the tool and return the emails sent about it (a second run ending in error bounds the wait). */
    const runAndMail = async (name) => { const since = new Date(Date.now() - 500), r = run(name), code = (r.log[0] || '').split('-')[1]; await sleep(2500); const all = await mails(since); return {...r, code, mails: await Promise.all(all.filter((m) => code && m.Subject.includes(code)).map((m) => mailOf(m.ID)))}; };
    const counts = () => ({emailLog: num('select count(*) from email_log'), eventLog: num('select count(*) from event_log'), notifications: num('select count(*) from notifications')});

    const PARTS = {
        async sessions() {
            await start([]);
            const sessions = () => num('select count(*) from sessions');
            const rows = () => sql(app, `select u.username, u.password, u.email, u.disabled, count(g.user_group_id), string_agg(g.user_group_id::text || coalesce(g.date_end::text, ''), ',' order by g.user_group_id) from users u left join user_user_groups g on g.user_id = u.user_id group by u.user_id order by u.user_id`);
            const people = {}; let admin, tab;
            await step('signedIn', async () => {
                admin = await open('admin'); const o = {};
                for (const k of Object.keys(LEVELS[N])) { people[k] = await open(who(k), {ctxPath: t}); o[k] = rel(people[k].page.url()); }
                tab = await admin.page.context().newPage(); admin.listen(tab); await go(tab, site('/admin'));
                S.rows = rows(); o.sessions = sessions(); return o;
            });
            await step('cancel', async () => {
                const o = {before: sessions()}; await go(admin.page, site('/admin')); await snap(admin.page, 'administration');
                await loc(admin.page, 'Administration: "Expire User Sessions"', admin.page.getByRole('button', {name: ASK.expire, exact: true}));
                o.press = await press(admin, 'expire', {accept: false}); o.after = sessions();
                await go(admin.page, site('/admin')); o.admin = (await admin.page.evaluate(READ)).h1;
                await go(people.man.page, ctx('/user/profile')); o.manager = await people.man.page.evaluate(READ); return o;
            });
            await step('ok', async () => {
                const o = {press: await press(admin, 'expire')}; o.sessions = sessions();
                await admin.page.reload(); await idle(admin.page).catch(() => {}); o.reloaded = await at(admin.page, 'login-reloaded');
                o.sameAccounts = rows() === S.rows; return o;
            });
            await step('back', async () => { await admin.page.goBack().catch(() => {}); await sleep(1500); await idle(admin.page).catch(() => {}); return at(admin.page, 'login-then-back'); });
            await step('everyoneElse', async () => { const o = {}; for (const [k, b] of Object.entries(people)) { await go(b.page, ctx('/user/profile')); const r = await at(b.page, `after-ok-${k}`); o[k] = {url: r.url, h1: r.h1, loginForm: r.loginForm, notices: r.notices}; } return o; });
            const login = async (page) => { // on the Login form a page led to; never "Keep me logged in"
                await page.locator('input#username').fill('admin'); await page.locator('input#password').fill('admin');
                const box = page.locator('form#login input[name="remember"]'); if (await box.count() && await box.isChecked()) await box.uncheck();
                const again = page.waitForNavigation({timeout: 60_000}).catch(() => null); await page.locator('form#login button[type="submit"]').click(); await again; await idle(page).catch(() => {});
            };
            const pressLeftOpen = async (key, label) => { admin.accept = true; const nav = tab.waitForNavigation({timeout: 60_000}).catch(() => null); await tab.getByRole('button', {name: ASK[key], exact: true}).click(); await nav; await idle(tab).catch(() => {}); admin.accept = false; return at(tab, label); };
            // Administration still on screen in a second tab from before the press; then the administrator signs in from where the button leads
            for (const key of ['data', 'logs']) await step(`leftOpen-${key}`, async () => {
                const o = {h1: (await tab.evaluate(READ)).h1, logsBefore: (logs() || []).length}; if (key === 'logs') { run(ERR); o.logsBefore = (logs() || []).length; }
                o.pressed = await pressLeftOpen(key, `left-open-${key}`);
                if (o.pressed.loginForm) { await login(tab); o.signedInFromThere = await at(tab, `left-open-${key}-signed-in`); }
                o.logsAfter = (logs() || []).length; await go(tab, site('/admin')); o.again = (await press(admin, 'expire', {label: `expire-after-${key}`})).url; return o;
            });
            // the same tab, after the administrator signed in again in the other one
            await step('leftOpen-signedInElsewhere', async () => { const o = {logsBefore: (logs() || []).length}; await go(admin.page, site('/login')); await login(admin.page); o.other = rel(admin.page.url()); o.pressed = await pressLeftOpen('logs', 'left-open-signed-in-elsewhere'); o.logsAfter = (logs() || []).length; await go(tab, site('/admin')); o.pressedAfterAReload = (await pressLeftOpen('logs', 'left-open-reloaded')).h1; o.logsLeft = (logs() || []).length; return o; });
            await step('signInAgain', async () => { const o = {}; for (const [k, b] of Object.entries(people)) { await signIn(b.page, who(k), {contextPath: t, remember: false}); await idle(b.page).catch(() => {}); const r = await at(b.page, k === 'man' ? 'manager-signed-in-again' : null); o[k] = {url: r.url, h1: r.h1, loginForm: r.loginForm}; } const strip = rows(); o.sameAccounts = strip === S.rows; return o; });
        },

        async stores() {
            let list = 'first'; const asked = [];
            const version = sql(fleet, "select major || '.' || minor || '.' || revision || '.' || build from versions where current = 1 and product_type = 'core'");
            const xml = () => `<?xml version="1.0" encoding="UTF-8"?>\n<plugins xmlns="http://pkp.sfu.ca"><plugin category="generic" product="u61k2${list}"><name locale="en">K2 ${list} list</name><homepage>http://127.0.0.1:9</homepage><summary locale="en">The ${list} list</summary><description locale="en">The ${list} list</description><maintainer><name>K2</name><institution>K2</institution><email>k2@mail.test</email></maintainer><release date="2026-01-01" version="1.0.0.0" md5="00000000000000000000000000000000"><package>http://127.0.0.1:9/k2.tar.gz</package>${['ojs2', 'omp', 'ops'].map((a) => `<compatibility application="${a}"><version>${version}</version></compatibility>`).join('')}<description locale="en">r</description></release></plugin></plugins>`;
            const stand = http.createServer((q, r) => { asked.push(q.url); r.writeHead(200, {'Content-Type': 'text/xml'}); r.end(xml()); });
            await new Promise((r) => stand.listen(0, '127.0.0.1', r)); stand.unref();
            const proxy = `"http://127.0.0.1:${stand.address().port}"`, GALLERY = 'http://gallery.test/plugins.xml';
            await start([['proxy', 'http_proxy', proxy], ['security', 'plugin_gallery_urls', `'["${GALLERY}"]'`]], {themeOptions: {displayStats: 'bar'}});
            const menus = sql(app, `select navigation_menu_id || ':' || area_name from navigation_menus where context_id = ${S.ctx} order by 1`).split('\n').filter(Boolean);
            const plugins = sql(app, `select distinct lower(plugin_name) from plugin_settings where context_id = ${S.ctx} order by 1`).split('\n').filter(Boolean);
            const KEYS = {...Object.fromEntries(menus.map((m) => [`menu ${m.split(':')[1]}`, `navigationMenu-${m.split(':')[0]}`])), ...Object.fromEntries(plugins.map((p) => [`plugin ${p}`, `pluginSettings-${S.ctx}-${p}`])), masthead: `PKP\\userGroup\\Repository::getMastheadUserIdsByRoleIdsEditorialMasthead${S.ctx}1 year`, gallery: `pluginGallery-${md5(GALLERY)}`, chart: `downloadStats-${S.sub}`};
            const file = (k) => { const h = sha1(k); return walk(S.store).find((f) => path.basename(f) === h); };
            const store = () => { const all = walk(S.store), body = all.map((f) => fs.readFileSync(f)); return {files: all.length, translations: body.filter((b) => /plural-forms/i.test(b.subarray(0, 2000).toString('latin1'))).length, holdingTheGalley: body.filter((b) => b.includes('A small HTML file')).length, kept: Object.keys(KEYS).filter((k) => file(KEYS[k])), missing: Object.keys(KEYS).filter((k) => !file(KEYS[k]))}; };
            const work = OJS ? 'article' : OPS ? 'preprint' : 'catalog/book';
            const visitor = async (label) => {
                const b = await open(), o = {};
                try {
                    await go(b.page, ctx()); await snap(b.page, `${label}-home`); o.home = flat(await b.page.locator('body').innerText(), 3000);
                    await go(b.page, ctx('/about/editorialMasthead')); o.masthead = flat(await b.page.locator('body').innerText(), 600);
                    await go(b.page, ctx(`/${OMP ? work : `${work}/view`}/${S.sub}`)); await sleep(800); await snap(b.page, `${label}-work`); o.chart = await b.page.evaluate(CHART, S.sub);
                    const link = b.page.locator('a').filter({hasText: /^\s*HTML\s*$/}).first(), href = await link.getAttribute('href'); o.galleyLink = rel(href);
                    o.galleyStatus = await go(b.page, href).catch((e) => (/Download is starting/.test(e.message) ? 'a download' : flat(e.message, 120)));
                    o.galley = flat(await b.page.frameLocator('iframe').first().locator('body').innerText({timeout: 5000}).catch(() => null), 200); await snap(b.page, `${label}-galley`);
                } finally { await b.done(); }
                return o;
            };
            const gallery = async (label) => { const b = await open(who('man'), {ctxPath: t}); try { await go(b.page, `${ctx('/management/settings/website')}#plugins/pluginGallery`); const g = b.page.locator('[id^="component-grid-plugins-plugingallerygrid"], .pkp_controllers_grid').filter({visible: true}).last(); await g.waitFor({timeout: 15_000}).catch(() => {}); await idle(b.page).catch(() => {}); await snap(b.page, `${label}-gallery`); return {asked: asked.length, text: flat(await b.page.locator('[role="tabpanel"]#pluginGallery, #pluginGallery').first().innerText().catch(() => null), 300)}; } finally { await b.done(); } };
            let admin;
            await step('first', async () => ({visitor: await visitor('first'), gallery: await gallery('first'), store: store()}));
            await step('changedBehind', async () => { // five more downloads counted, and another list offered by the gallery
                sql(app, `update metrics_submission set metric = metric + 5 where submission_id = ${S.sub} and submission_file_id is not null`); list = 'second';
                return {counted: sql(app, `select date || ' ' || metric from metrics_submission where submission_id = ${S.sub} and submission_file_id is not null`), visitor: await visitor('changed'), gallery: await gallery('changed')};
            });
            await step('template', async () => { // before the other button: the kept figures must stay
                admin = await open('admin'); const dir = path.join(app.root, 'cache'), o = {};
                const state = () => ({compiled: walk(path.join(dir, 't_compile')).filter((f) => !/gitignore/.test(f)).map((f) => `${f} ${fs.statSync(f).mtimeMs}`), css: fs.readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => `${f} ${fs.statSync(path.join(dir, f)).mtimeMs}`)});
                const mine = () => fs.readdirSync(dir).filter((f) => f.startsWith(`${S.ctx}-`) && f.endsWith('.css') && fs.readFileSync(path.join(dir, f)).length).map((f) => `${f} ${sha1(fs.readFileSync(path.join(dir, f))).slice(0, 10)}`);
                await go(admin.page, site('/admin')); await snap(admin.page, 'administration');
                const a = state(), cssBefore = mine(); o.cancel = await press(admin, 'template', {accept: false}); const b = state();
                o.cancelKept = {compiled: a.compiled.filter((x) => b.compiled.includes(x)).length, of: a.compiled.length, css: a.css.filter((x) => b.css.includes(x)).length, ofCss: a.css.length};
                const storeBefore = store().files; o.ok = await press(admin, 'template'); const c = state();
                o.okLeft = {compiled: a.compiled.filter((x) => c.compiled.includes(x)).length, css: a.css.filter((x) => c.css.includes(x)).length}; o.store = [storeBefore, store().files];
                o.visitor = await visitor('after-template'); o.css = [cssBefore, mine()]; return o;
            });
            await step('data', async () => {
                const o = {before: store()}, t0 = Date.now(); await go(admin.page, site('/admin')); const text = await mainText(admin.page); const sent = [], from = admin.dialogs.length;
                const on = (r) => { if (r.isNavigationRequest()) sent.push(`${r.method()} ${rel(r.url())}`); }; admin.page.on('request', on);
                const pressedAt = Date.now(), nav = admin.page.waitForNavigation({timeout: 60_000}); await admin.page.getByRole('button', {name: ASK.data, exact: true}).click(); await nav; await idle(admin.page).catch(() => {}); admin.page.off('request', on);
                o.rightAfter = store(); o.olderThanThePress = walk(S.store).filter((f) => fs.statSync(f).mtimeMs < pressedAt - 50).length;
                o.page = {sent, asked: admin.dialogs.slice(from), ...await at(admin.page, 'data-ok'), sameText: (await mainText(admin.page)) === text, seconds: Math.round((Date.now() - t0) / 1000)};
                await admin.page.reload(); await idle(admin.page).catch(() => {}); o.reloaded = {notices: (await admin.page.evaluate(READ)).notices, sameText: (await mainText(admin.page)) === text};
                o.visitor = await visitor('after-data'); o.gallery = await gallery('after-data'); o.rebuilt = store(); return o;
            });
            await step('same', async () => ({home: facts.first.visitor.home === facts.data.visitor.home, masthead: facts.first.visitor.masthead === facts.data.visitor.masthead, afterTemplate: facts.first.visitor.home === facts.template.visitor.home, galley: facts.first.visitor.galley === facts.data.visitor.galley}));
            stand.close();
        },

        async report() {
            await start([]);
            const contact = {name: `K2 Contact ${t}`, email: `${t}pc@mail.test`}; let admin, link, since0;
            await step('atStart', async () => { since0 = new Date(); return {...counts(), logs: logs(), setting: (fs.readFileSync(app.configFile, 'utf8').match(/^scheduled_tasks_report_error_only.*$/m) || [])[0], template: (fs.readFileSync(path.join(app.root, 'config.TEMPLATE.inc.php'), 'utf8').match(/^scheduled_tasks_report_error_only.*$/m) || [])[0]}; });
            await step('errorRun', async () => runAndMail(ERR));
            await step('goodRun', async () => runAndMail(OK));
            await step('contactChanged', async () => {
                admin = await open('admin'); const {page} = admin; await go(page, site('/admin/settings'));
                await page.locator('#setup-button').first().click().catch(() => {}); await page.locator('#info-button').first().click();
                const panel = page.locator('[role="tabpanel"]#info').first(); await panel.locator('[id="siteInfo-contactName-control-en"]').waitFor(); await idle(page);
                const o = {was: [await panel.locator('[id="siteInfo-contactName-control-en"]').inputValue(), await panel.locator('[id="siteInfo-contactEmail-control-en"]').inputValue()]};
                await panel.locator('[id="siteInfo-contactName-control-en"]').fill(contact.name); await panel.locator('[id="siteInfo-contactEmail-control-en"]').fill(contact.email);
                const saved = page.waitForResponse((r) => /\/api\/v1\/site/.test(r.url()) && r.request().method() !== 'GET'); await panel.getByRole('button', {name: /^Save$/}).first().click(); o.saved = (await saved).status(); await idle(page); await snap(page, 'site-contact');
                o.run = await runAndMail(ERR); link = o.run.mails[0] && o.run.mails[0].link; S.link = link; return o;
            });
            await step('linkAsAdmin', async () => openLog(admin, link, 'log-admin'));
            await step('linkPerLevel', async () => { const o = {}; for (const k of Object.keys(LEVELS[N])) { const b = await open(who(k), {ctxPath: t}); const r = await openLog(b, link, `log-${k}`); o[k] = {download: r.download, url: r.url, text: r.text}; await b.done(); } return o; });
            await step('linkSignedOut', async () => {
                const b = await open(), o = {shown: await openLog(b, link, 'log-signed-out')}, {page} = b;
                await page.locator('input#username').fill('admin'); await page.locator('input#password').fill('admin'); const box = page.locator('form#login input[name="remember"]'); if (await box.count() && await box.isChecked()) await box.uncheck();
                const dl = page.waitForEvent('download', {timeout: 8000}).catch(() => null); await page.locator('form#login button[type="submit"]').click(); const d = await dl; await idle(page).catch(() => {});
                o.signedInFromThere = {download: d ? d.suggestedFilename() : null, ...await at(page, 'log-signed-in-from-there')}; await b.done(); return o;
            });
            await step('everyRun', async () => { set('scheduled_tasks_report_error_only', 'Off'); const o = {good: await runAndMail(OK), error: await runAndMail(ERR)}; set('scheduled_tasks_report_error_only', 'On'); o.goodAgain = (await runAndMail(OK)).mails.length; return o; });
            await step('deleteLogs', async () => {
                const o = {before: logs()}; o.cancel = await press(admin, 'logs', {accept: false}); o.keptByCancel = JSON.stringify(logs()) === JSON.stringify(o.before);
                o.ok = await press(admin, 'logs'); o.after = logs(); const b = await open('admin'); o.link = await openLog(b, link, 'log-after-delete'); await b.page.reload().catch(() => {}); o.linkReloaded = await at(b.page, 'log-after-delete-reloaded');
                o.neverExisted = await openLog(b, link.replace(/file=.*$/, 'file=Nothing-000-20260101.log'), 'log-never-existed'); await b.done();
                o.pressedOnNone = await press(admin, 'logs', {label: 'logs-none-left'}); o.nextRun = await runAndMail(ERR); o.logsAgain = logs(); o.nextLink = (await openLog(admin, o.nextRun.mails[0].link, 'log-next-run')).download; return o;
            });
            await step('byTheRunner', async () => { // the built-in task runner, started by a page of a journal
                const at0 = counts(), had = logs(); const visit = async () => { const r = await fetch(ctx('/about'), {signal: AbortSignal.timeout(110_000)}); await r.text(); return r.status; };
                set('task_runner', 'On'); const o = {visits: [await visit()]}; await sleep(63_000);
                const stored = sql(app, "select setting_value from site_settings where setting_name = 'taskRunnerLastRunSummary'");
                if (stored) { const r = JSON.parse(stored); for (const x of r) if (/UpdateIPGeoDB/.test(x.taskName)) x.lastRun -= 62 * 86400; sql(app, `update site_settings set setting_value = '${JSON.stringify(r).replace(/'/g, "''")}' where setting_name = 'taskRunnerLastRunSummary'`); }
                const since = new Date(); o.visits.push(await visit()); await sleep(12_000); set('task_runner', 'Off');
                o.newLogs = (logs() || []).filter((f) => !(had || []).includes(f)); o.mails = await Promise.all((await mails(since)).map((m) => mailOf(m.ID))); o.counts = [at0, counts()];
                const m = o.mails.find((x) => x.link && /UpdateIPGeoDB/.test(x.link)); if (m) { const l = await openLog(admin, m.link, 'log-by-the-runner'); o.link = {download: l.download, lines: l.lines}; } return o;
            });
            await step('whatElseSends', async () => { // every other action of the spec: no email, notification or log row
                const o = {before: counts()}, since = new Date(); const ids = [];
                for (let i = 0; i < 4; i++) { const from = num('select coalesce(max(id), 0) from failed_jobs'); sql(app, `insert into failed_jobs (connection, queue, payload, exception, failed_at) values ('database', 'queuedTestJob', '{"uuid":"${t}${i}","displayName":"PKP\\\\jobs\\\\testJobs\\\\TestJobFailure","job":"","data":{"commandName":"x"}}', '{"message":"k2"}', now())`); ids.push(num(`select id from failed_jobs where id > ${from}`)); }
                const {page} = admin; for (const p of ['/admin', '/admin/systemInfo', '/admin/jobs', `/admin/failedJobDetails/${ids[0]}`, '/admin/failedJobs']) await go(page, site(p));
                const row = (id) => page.locator('main table tbody tr').filter({hasText: new RegExp(`^\\s*${id}\\b`)}); await row(ids[0]).first().waitFor();
                await row(ids[0]).getByRole('button', {name: 'Try Again', exact: true}).click(); await idle(page); await sleep(800); await row(ids[1]).getByRole('button', {name: 'Delete', exact: true}).click(); await idle(page); await sleep(800);
                await page.getByRole('button', {name: 'Requeue All Failed Jobs', exact: true}).click(); await sleep(600); const ok = page.getByRole('dialog').getByRole('button', {name: /^(OK|Ok|Yes|Confirm|Requeue.*)$/}).first(); if (await ok.count()) await ok.click(); await idle(page); await sleep(800); await snap(page, 'jobs-actions');
                o.failedLeft = num('select count(*) from failed_jobs'); o.queued = num('select count(*) from jobs');
                for (const k of ['data', 'template', 'logs', 'expire']) o[k] = (await press(admin, k, {label: `sends-${k}`})).h1;
                await sleep(2500); o.after = counts(); o.mails = (await mails(since)).map((m) => m.Subject); return o;
            });
        },

        async webcache() {
            await start([['cache', 'web_cache', 'On']], {enableAnnouncements: true});
            const dir = path.join(app.root, 'cache'), had = new Set(fs.readdirSync(dir).filter((f) => /^wc-/.test(f))), made = () => fs.readdirSync(dir).filter((f) => /^wc-/.test(f) && !had.has(f)).sort();
            const clean = () => { for (const f of made()) fs.rmSync(path.join(dir, f), {force: true}); }; process.on('exit', clean);
            const pages = ['', '/index', '/about', '/about/editorialMasthead', '/about/submissions', '/about/contact', '/announcement', '/information/readers', ...(OJS ? ['/issue/current', '/issue/archive'] : []), ...(OMP ? ['/catalog'] : []), ...(OPS ? ['/preprints'] : []), '/search', '/login', '/user/register'];
            const NEW = `K2 second name ${t}`, OLD = `K2 first name ${t}`;
            const see = async (b, p, label) => { const status = await go(b.page, ctx(p)); if (label) await snap(b.page, label); const x = `${await b.page.title()} ${await b.page.locator('body').innerText()}`; return {status, name: x.includes(NEW) ? 'new' : x.includes(OLD) ? 'old' : 'none'}; };
            const name = async (b, value, label) => { const {page} = b; await go(page, ctx('/management/settings/context')); const box = page.locator('[id="masthead-name-control-en"]'); await box.waitFor(); await box.fill(value); const country = page.locator('form').filter({has: box}).locator('select[name="country"]'); if (!(await country.inputValue())) await country.selectOption('CA'); const r = page.waitForResponse((x) => /\/api\/v1\/contexts\//.test(x.url()) && x.request().method() !== 'GET').catch(async () => { await snap(page, `${label}-FAILED`); return null; }); await page.locator('form').filter({has: box}).getByRole('button', {name: 'Save', exact: true}).click(); const st = await r; if (!st) throw new Error('the save sent nothing'); await idle(page); await snap(page, label); return st.status(); };
            const out = async (label) => { const b = await open(); try { const o = {}; for (const p of ['', '/about']) o[p || 'home'] = (await see(b, p, label ? `${label}${p.replace(/\//g, '-') || '-home'}` : null)).name; return o; } finally { await b.done(); } };
            let man, admin;
            await step('asInstalled', async () => { const g = (f) => ['web_cache', 'web_cache_hours'].map((k) => (fs.readFileSync(f, 'utf8').match(new RegExp(`^${k}\\s*=.*$`, 'm')) || [])[0]); return {template: g(path.join(app.root, 'config.TEMPLATE.inc.php')), fleet: g(path.resolve(REPO, fleet.configFile)), copy: g(app.configFile)}; });
            await step('signedInKeepsNothing', async () => { man = await open(who('man'), {ctxPath: t}); await sleep(300); clean(); for (const p of ['', '/about']) await see(man, p); return made().length; });
            await step('whichPages', async () => { const b = await open(), o = {}; clean(); for (const p of pages) { const was = made().length; const r = await see(b, p); o[p || 'home'] = `${r.status} ${made().length > was ? 'kept' : 'not kept'}`; } await go(b.page, `${ctx('/about')}?x=1`); o.total = made().length; await b.done(); return o; });
            await step('notFound', async () => { const o = {}; for (const i of ['first', 'second']) { const b = await open(); const r = await see(b, '/about/noSuchPage', `not-found-${i}`); o[i] = `${r.status} ${await b.page.title()}`; await b.done(); } return o; });
            await step('changed', async () => { const o = {saved: await name(man, NEW, 'name-saved')}; o.signedIn = (await see(man, '', 'manager-home')).name; o.signedOut = await out('visitor-after-the-change'); return o; });
            await step('dataButton', async () => { admin = await open('admin'); const was = made().length; const p = await press(admin, 'data'); return {h1: p.h1, filesKept: [was, made().length], signedOut: await out('visitor-after-data')}; });
            await step('templateButton', async () => { const was = made().length; const p = await press(admin, 'template'); return {h1: p.h1, filesKept: [was, made().length], signedOut: await out('visitor-after-template')}; });
            const age = (min) => { for (const f of made()) { const x = fs.readFileSync(path.join(dir, f), 'utf8'), i = x.indexOf(':'); fs.writeFileSync(path.join(dir, f), `${Math.floor(Date.now() / 1000) - min * 60}${x.slice(i)}`); } };
            await step('hours', async () => { const o = {}; age(58); o.after58minutes = await out(); set('web_cache_hours', '2'); age(62); o.after62minutesWithTwoHours = await out(); set('web_cache_hours', '1'); age(62); o.after62minutes = await out('visitor-after-the-hour'); return o; });
            await step('off', async () => { const o = {saved: await name(man, OLD, 'name-saved-back'), on: await out()}; set('web_cache', 'Off'); o.off = await out(); return o; });
            clean(); process.removeListener('exit', clean);
        },
    };
    if (!PARTS[PART]) throw new Error(`PART= one of ${Object.keys(PARTS).join(', ')}`);
    try { await PARTS[PART](); } finally {
        await step('serverLog', async () => [...new Set(fs.readFileSync(S.log, 'utf8').split('\n').filter((l) => /PHP (Fatal|Warning|Parse)|Uncaught|\[5\d\d\]/i.test(l)).map((l) => flat(l.replace(/^(\[\d+\]\s*)?\[[^\]]*\d{4}\]\s*/, '').replace(/127\.0\.0\.1:\d+\s*/, '').replace(/_=\d+/, '_=N'), 260)))].slice(0, 20));
        for (const b of [...browsers]) await b.close().catch(() => {});
    }
});
