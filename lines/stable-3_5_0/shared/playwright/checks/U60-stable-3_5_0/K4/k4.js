// U60 on stable-3_5_0, claim check, chunk K4: what the saves of Administration › "Site Settings" leave behind (the server's
// log, other logs, files, mail, notifications), the template cache, the number of journals, the configuration file, and the
// entries and neighbours the spec points at.
// Spec: lines/stable-3_5_0/docs/specs/U60-site-settings.md: Side effects, Settings bullets 16 and 17, Cross-feature
// interactions, the two Reference sections, register A3, A10, A13, open question q11, and the footnotes they cite.
// Records only; the reader judges.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U60-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=<part> \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U60-stable-3_5_0/K4/k4.js      (then PROBE_RUN=s2)
//
// PART (one per run; each seeds its own scratch contexts, tag u60vk4):
//   saves     every "Save" with no redirect, with one, and blank again: the server's log by request, the other logs, files,
//             mail, notifications; a logo and a style sheet stored and removed; the "Languages" tab's own saves
//   cache     "Delete Template Cache", "Delete Data Caches" and a "Theme" save, and the openings after each; a one-journal site
//   journals  two journals public, one, none; one journal not public, then public; no journal: the tabs, the site's address
//   config    the site-wide privacy statement Off and On
//   display   display_errors = On: what the page shows after a save
//   tasks     task_runner = On: the day's first page request, a later one, the next day's, a month's first; then with a redirect set
//   around    the site's home page with "About the Site", a highlight and an announcement: the order of its blocks
//   entry     Administration, the user menu, the addresses of the Reference tables, the pages the neighbours own
// One part per app at a time: `cache` empties the compiled templates every installation of the checkout shares and holds the
// app's lock exclusive by itself. The others hold the shared lock for the seeding and the copy alone. No bin/app-lock.sh in
// front. Everything is driven on the kit's ownServer(). `saves` leaves public/site/styleSheet.css, as the app does.
// Helpers: ../K1/lib.js and ../../U59-stable-3_5_0/K1/lib.js (the Hosted Journals list and form). No file of another run is read.
// By SQL, not on a screen: the site record's installed state; the other journals deleted before `journals` and `cache`'s last
// step; the tasks' last run moved back a day (taskRunnerLastRunSummary); `around`'s highlight.
// Output: facts-<part>-<run>-<app>.json (a step that stopped holds "FAILED"), snapshots <part>-*.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const {spawn} = require('child_process');
const L = require('../K1/lib.js');
const H = require('../../U59-stable-3_5_0/K1/lib.js');
const {kit, T, sleep, flat, strip, TITLE, REDIRECT, readForm, land, siteRow} = L;
const {forEachApp, ownServer, sql, idle, loc, tag, apiAs} = kit;
const ROOT = path.resolve(__dirname, '../../../../../../..');

const SITE = '/index.php/index/en/admin/settings', ADMIN = '/index.php/index/en/admin';

function lock(app, mode) {
    return new Promise((resolve, reject) => {
        const h = spawn('bin/app-lock.sh', [mode, app.name, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
        h.on('error', reject);
        h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) resolve(() => new Promise((done) => { h.on('exit', () => done()); h.stdin.end(); })); });
    });
}
/** Seeds, then an own installation in the installed state. `keep` holds the lock until the part ends. */
async function copyOf(fleet, seed, {config = [], mode = 'shared', keep = false} = {}) {
    const give = await lock(fleet, mode);
    try {
        const S = await seed(fleet.api);
        const own = await ownServer(fleet, {config});
        const q = (x) => sql(own.app, x);
        q("delete from site_settings where setting_name in ('title', 'pageHeaderTitleImage', 'styleSheet', 'about', 'pageFooter', 'privacyStatement', 'sidebar', 'enableBulkEmails', 'disableSharedReviewerStatistics')");
        q('update site set redirect_context_id = null, min_password_length = 6');
        return {S, own, app: own.app, q, give: keep ? give : async () => {}};
    } finally { if (!keep) await give(); }
}
const mkJournal = async (api, t, k, name, users = []) => { const c = await api.createContext({tag: `${t}${k}`, context: {name, acronym: k.toUpperCase(), country: 'CA', contactName: 'K4 Contact', contactEmail: `${t}${k}@mail.test`}, users}); return {path: c.path || `${t}${k}`, id: c.contextId, name}; };

// ── the own server's log, each line with the request its worker was answering ───────────────────
function logOf(file) {
    const mark = () => (fs.existsSync(file) ? fs.statSync(file).size : 0);
    const since = (from) => {
        const open = {}, out = [];
        for (const line of fs.readFileSync(file).subarray(from).toString('utf8').split('\n')) {
            const m = line.match(/^\[(\d+)\] (.*)$/); const pid = m ? m[1] : Object.keys(open).pop() || '0', text = m ? m[2] : line;
            if (!text.trim() || /:\d+ (Accepted|Closing)$/.test(text)) continue;
            const a = text.match(/\[(\d{3})\]: (\w+) (\S+)/);
            if (a) { out.push({status: +a[1], method: a[2], path: a[3].replace(/[?&]_=\d+/, ''), lines: open[pid] || []}); delete open[pid]; } else (open[pid] = open[pid] || []).push(text);
        }
        for (const [pid, lines] of Object.entries(open)) out.push({status: null, method: '(no request line)', path: pid, lines});
        return out;
    };
    /** Requests of a stretch that wrote something, each line named by kind. */
    const wrote = (from) => since(from).filter((r) => r.lines.length).map((r) => {
        const kinds = {};
        for (const l of r.lines) {
            const t = l.replace(/^\[[^\]]+\] /, '');
            const k = /Undefined array key "redirectContextId"/.test(t) ? 'REDIRECT WARNING' : /Using unregistered static method/.test(t) ? 'TEMPLATE DEPRECATION'
                : /Failed to retrieve the latest version info/.test(t) ? 'version check' : /loadXML|PluginGallery/.test(t) ? 'plugin gallery' : /^(#\d+|Stack trace|\s+thrown|\{main\})/.test(t) ? 'trace' : flat(t, 220);
            kinds[k] = (kinds[k] || 0) + 1;
        }
        return {request: `${r.status} ${r.method} ${r.path.slice(0, 130)}`, kinds};
    });
    const count = (from, k) => wrote(from).reduce((n, r) => n + (r.kinds[k] || 0), 0);
    const statics = (from) => since(from).flatMap((r) => r.lines).map((l) => (l.match(/static method "([^"]+)"/) || [])[1]).filter(Boolean);
    return {mark, since, wrote, count, statics, text: (from) => fs.readFileSync(file).subarray(from).toString('utf8')};
}

// ── what else a save could leave ────────────────────────────────────────────────────────────────
const filesDirOf = (app) => (fs.readFileSync(path.isAbsolute(app.configFile) ? app.configFile : path.join(ROOT, app.configFile), 'utf8').match(/^files_dir\s*=\s*"?([^"\n]+?)"?\s*$/m) || [])[1];
function tree(dir) { const out = {}; const walk = (d) => { for (const e of fs.readdirSync(d, {withFileTypes: true})) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else { try { const s = fs.statSync(p); out[path.relative(dir, p)] = `${s.size}@${s.mtimeMs}`; } catch { /* gone */ } } } }; if (fs.existsSync(dir)) walk(dir); return out; }
const changed = (a, b) => [...Object.keys(b).filter((k) => a[k] !== b[k]).map((k) => `${k in a ? 'changed' : 'new'} ${k}`), ...Object.keys(a).filter((k) => !(k in b)).map((k) => `gone ${k}`)];
const TABLES = {notifications: 'notification_id', event_log: 'log_id', email_log: 'log_id', jobs: 'id', failed_jobs: 'id'};
const ids = (q) => Object.fromEntries(Object.entries(TABLES).map(([t, c]) => [t, `${q(`select count(*) from ${t}`)}/${q(`select coalesce(max(${c}), 0) from ${t}`)}`]));
async function mails(app, since) {
    const r = await app.mail._get('/api/v1/messages', {limit: '200'}).catch(() => ({messages: []}));
    return (r.messages || []).filter((m) => new Date(m.Created) >= since).map((m) => `${m.Subject} → ${(m.To || []).map((t) => t.Address).join(',')}`);
}
const publicSite = (app) => { const d = path.join(app.root, 'public', 'site'); return fs.readdirSync(d).filter((n) => !/^profileImage-|^images$/.test(n)).map((n) => `${n} ${fs.statSync(path.join(d, n)).size}`); };
const cacheOf = (app) => { const d = path.join(app.root, 'cache'); return {css: fs.readdirSync(d).filter((n) => n.endsWith('.css')), templates: fs.existsSync(path.join(d, 't_compile')) ? fs.readdirSync(path.join(d, 't_compile')) : []}; };
const settingsTemplate = (app) => cacheOf(app).templates.filter((f) => /adminsettings\.tpl/.test(f));

// ── a picture ───────────────────────────────────────────────────────────────────────────────────
function png(w, h, rgb) {
    const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
    const chunk = (t, d) => { const len = Buffer.alloc(4), sum = Buffer.alloc(4), td = Buffer.concat([Buffer.from(t), d]); len.writeUInt32BE(d.length); sum.writeUInt32BE(crc(td)); return Buffer.concat([len, td, sum]); };
    const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
    const row = Buffer.concat([Buffer.from([0]), Buffer.concat(Array(w).fill(Buffer.from(rgb)))]);
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(Buffer.concat(Array(h).fill(row)))), chunk('IEND', Buffer.alloc(0))]);
}

// ── Site Settings ───────────────────────────────────────────────────────────────────────────────
async function openSettings(page, app, hash = '', locale = 'en') {
    await page.goto('about:blank');
    const r = await page.goto(app.url(`/index.php/index/${locale}/admin/settings${hash}`)); await idle(page); await sleep(500);
    return {status: r && r.status(), url: strip(page.url()), top: await tabs(page), selected: await selectedTabs(page)};
}
const tabs = (page) => page.evaluate(() => [...document.querySelectorAll('[role="tab"]')].filter((t) => t.getClientRects().length).map((t) => t.innerText.replace(/\s+/g, ' ').trim()));
const selectedTabs = (page) => page.evaluate(() => [...document.querySelectorAll('[role="tab"][aria-selected="true"]')].filter((t) => t.getClientRects().length).map((t) => t.innerText.replace(/\s+/g, ' ').trim()));
/** One side tab opened afresh; its panel. */
const TAB = {
    settings: ['setup', '#settings-button', '#settings'], info: ['setup', '#info-button', '#info'], bulkEmails: ['setup', '#bulkEmails-button', '#bulkEmails'],
    statistics: ['setup', '#statistics-button', '#statistics'], orcid: ['setup', '#orcidSiteSettings-button', '#orcidSiteSettings'],
    theme: ['appearance', '#theme-button', '#theme'], setup: ['appearance', null, null], announcements: ['announcements', '#announcement-settings-button', '#announcement-settings'],
};
async function openTab(page, app, key) {
    const [top, button, panel] = TAB[key];
    await openSettings(page, app);
    await page.locator(`#${top}-button`).first().click(); await sleep(300);
    if (button) await page.locator(button).first().click(); else await page.locator('#appearance').getByRole('tab', {name: 'Setup', exact: true}).click();
    const p = panel ? page.locator(`[role="tabpanel"]${panel}`).first() : page.locator('form').filter({has: page.locator('[id^="siteAppearance-"]')}).first();
    await p.getByRole('button', {name: 'Save', exact: true}).first().waitFor({timeout: T}); await idle(page); await sleep(400);
    return p;
}
/** The one value of each tab the walk changes: read it, change it. */
const COLOUR = 'input[id^="theme-baseColour-control"], .pkpFormField--color input';
const VALUE = {
    settings: {read: (p) => p.locator(TITLE).inputValue(), change: (p, v) => p.locator(TITLE).fill(v)},
    info: {read: (p) => p.locator('[id="siteInfo-contactName-control-en"]').inputValue(), change: (p, v) => p.locator('[id="siteInfo-contactName-control-en"]').fill(v)},
    bulkEmails: {read: (p) => p.locator('input[type=checkbox]').first().isChecked(), change: (p) => p.locator('input[type=checkbox]').first().click()},
    statistics: {read: (p) => p.locator('input[name="enableInstitutionUsageStats"]').isChecked(), change: (p) => p.locator('input[name="enableInstitutionUsageStats"]').click()},
    orcid: {read: (p) => p.locator('[id$="orcidClientId-control"], [id*="orcidClientId-control"]').first().inputValue().catch(() => '(not shown)'), change: async (p, v) => {
        const on = p.locator('input[name="orcidEnabled"]').first(); if (!(await on.isChecked())) await on.click(); await sleep(400);
        await p.locator('[id*="orcidClientId-control"]').first().fill(v); await p.locator('[id*="orcidClientSecret-control"]').first().fill('K4-secret');
    }},
    theme: {read: (p) => p.locator(COLOUR).first().inputValue(), change: async (p, v) => { const c = p.locator(COLOUR).first(); await c.click(); await c.fill(v); await c.press('Enter'); await c.blur(); await sleep(300); }},
    setup: {read: (p) => p.locator('input[name="sidebar"]').first().isChecked(), change: (p) => p.locator('input[name="sidebar"]').first().click()},
    announcements: {read: (p) => p.locator('input[name="enableAnnouncements"]').isChecked(), change: (p) => p.locator('input[name="enableAnnouncements"]').click()},
};
/** "Save" alone is pressed: the answer, what the page says, the lines the server wrote. */
async function press(page, lg, panel) {
    const from = lg.mark();
    const answer = page.waitForResponse((r) => /\/api\/v1\/site/.test(r.url()) && r.request().method() !== 'GET', {timeout: 8000}).catch(() => null);
    await panel.getByRole('button', {name: 'Save', exact: true}).last().click({timeout: 8000});
    const r = await answer; let body = r ? await r.text().catch(() => '') : '';
    const saved = await panel.locator('[role="status"], .pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({timeout: 6000}).then(() => true).catch(() => false);
    const notices = await page.locator('.pkpNotification, .app__notifications li, [class*="otification--"]').filter({visible: true}).allInnerTexts().catch(() => []);
    await idle(page).catch(() => {}); await sleep(900);
    const f = await readForm(panel).catch(() => ({fields: []}));
    return {request: r && `${r.request().method()}(${r.request().headers()['x-http-method-override'] || ''}) ${strip(r.url())} ${r.status()}`, redirectSent: r ? /redirectContextId/.test(r.request().postData() || '') : null,
        answerStarts: flat(body, 90), saved, notices: [...new Set(notices.map((n) => flat(n, 200)))], errors: f.fields.filter((x) => x.errors.length).map((x) => `${x.label} > ${x.errors.join(' / ')}`), log: lg.wrote(from), redirectWarnings: lg.count(from, 'REDIRECT WARNING')};
}
/** A tab opened, its value changed (or not), saved, and read on a fresh load. */
async function saveTab(page, app, lg, snap, key, v, name, {change = true} = {}) {
    let p = await openTab(page, app, key); const before = await VALUE[key].read(p);
    if (change) await VALUE[key].change(p, v);
    const r = await press(page, lg, p); const s = await snap(page, name);
    p = await openTab(page, app, key);
    return {before, ...r, screenNotices: s.notices, afterReload: await VALUE[key].read(p)};
}

// ── Hosted Journals ─────────────────────────────────────────────────────────────────────────────
async function setPublic(page, app, id, on) {
    const cf = await H.openEdit(page, app, id); await H.fill(page, cf, {enabled: on});
    const answer = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 30_000}).catch(() => null);
    await H.saveBtn(cf).click(); const r = await answer; await idle(page).catch(() => {}); await sleep(600);
    return r && r.status();
}
async function removeJournal(page, app, id) {
    await H.landList(page, app); const {ctl} = await H.openRow(page, id);
    await ctl.getByRole('link', {name: 'Remove', exact: true}).click();
    const d = page.getByRole('dialog').last(); await d.getByRole('button', {name: 'OK', exact: true}).click();
    await sleep(1500); await idle(page).catch(() => {}); await sleep(500);
}
const journals = (app, q) => { const {table, id} = app.contextTables; return q(`select ${id}, path, enabled from ${table} order by seq`).split('\n').filter(Boolean); };
const keepOnly = (app, q, paths) => { const {table} = app.contextTables; q(`truncate submissions cascade; delete from ${table} where path not in (${paths.map((p) => `'${p}'`).join(', ')})`); };

const PARTS = {
    async saves(fleet) {
        const t = tag('u60vk4s');
        const {S, own, app, q} = await copyOf(fleet, async (api) => ({A: await mkJournal(api, t, 'a', `Saves ${t}`, [{username: `${t}mg`, roles: ['manager']}])}));
        const B = L.bench(app, 'saves'), {step, snap, open, visitor} = B, lg = logOf(own.logFile), dir = filesDirOf(app);
        const all = {log: lg.mark(), files: tree(dir), ids: ids(q), at: new Date()};
        try {
            const {page, ev} = await open('admin');
            await step('start', async () => ({files: path.relative(ROOT, dir), site: siteRow(q), journals: journals(app, q).length, ids: all.ids, public: publicSite(app), dailyCode: (await openSettings(page, app)).top}));
            const round = async (state, n) => {
                const out = {}; const files = tree(dir), rows = ids(q), at = new Date(), from = lg.mark();
                for (const [k, v] of Object.entries({info: `K4 Contact ${n}`, bulkEmails: null, statistics: null, orcid: `K4-CLIENT-${n}`, theme: n % 2 ? '#7A1F3D' : '#1F5A3D', setup: null, announcements: null})) {
                    try { out[k] = await saveTab(page, app, lg, snap, k, v, `${state}-${k}`); } catch (e) { out[k] = {FAILED: flat(e.message, 300)}; }
                }
                out.left = {files: changed(files, tree(dir)), rows: {before: rows, after: ids(q)}, mail: await mails(app, at), otherLines: [...new Set(lg.wrote(from).flatMap((r) => Object.keys(r.kinds)))]};
                return out;
            };
            await step('settingsNoRedirect', () => saveTab(page, app, lg, snap, 'settings', `K4 Name ${t}`, 'none-settings'));
            await step('noRedirect', () => round('none', 1));
            await step('themeKept', () => saveTab(page, app, lg, snap, 'theme', null, 'none-theme-untouched', {change: false}));
            const choose = async (value, name) => { const p = await openTab(page, app, 'settings'); await p.locator(REDIRECT).selectOption(value); const r = await press(page, lg, p); await snap(page, name); return {...r, site: q('select redirect_context_id from site')}; };
            await step('redirectSet', () => choose({value: String(S.A.id)}, 'set-settings'));
            await step('withRedirect', () => round('set', 2));
            await step('redirectBlank', () => choose({index: 0}, 'blank-settings'));
            await step('blankAgain', () => round('blank', 3));
            await step('logo', async () => {
                const out = {before: publicSite(app)}; let p = await openTab(page, app, 'setup');
                await page.locator('[id="siteAppearance-pageHeaderTitleImage-hiddenFileId-en"]').setInputFiles({name: 'k4-logo.png', mimeType: 'image/png', buffer: png(200, 50, [120, 40, 20])}); await sleep(1500); await idle(page);
                out.save = await press(page, lg, p); await snap(page, 'logo-saved'); out.files = publicSite(app);
                out.header = await visitor(null, async (v) => { await v.goto(app.url('/index.php/index/en')); await idle(v); await snap(v, 'logo-home'); return v.locator('.pkp_site_name img').first().getAttribute('src').then(strip).catch(() => null); });
                const at = '/public/site/pageHeaderTitleImage_en.png'; out.address = {[at]: (await page.request.get(app.url(at))).status()};
                p = await openTab(page, app, 'setup'); await p.locator('.pkpFormField').filter({has: page.locator('[id="siteAppearance-pageHeaderTitleImage-hiddenFileId-en"]')}).first().getByRole('button', {name: 'Remove', exact: true}).first().click(); await sleep(500);
                out.beforeSave = publicSite(app); out.removed = await press(page, lg, p); out.after = {files: publicSite(app), address: (await page.request.get(app.url(at))).status()};
                return out;
            });
            await step('sheet', async () => {
                const out = {before: publicSite(app)}, mine = `html { --k4-sheet: "${t}"; }\n`, at = '/public/site/styleSheet.css'; let p = await openTab(page, app, 'setup');
                await page.locator('#siteAppearance-styleSheet-hiddenFileId').setInputFiles({name: 'k4.css', mimeType: 'text/css', buffer: Buffer.from(mine)}); await sleep(1500); await idle(page);
                const read = async () => { const r = await page.request.get(app.url(at)); return {status: r.status(), mine: (await r.text()) === mine}; };
                out.save = await press(page, lg, p); await snap(page, 'sheet-saved'); out.files = publicSite(app); out.address = await read();
                p = await openTab(page, app, 'setup'); await p.locator('.pkpFormField').filter({has: page.locator('#siteAppearance-styleSheet-hiddenFileId')}).first().getByRole('button', {name: 'Remove', exact: true}).first().click(); await sleep(500);
                out.removed = await press(page, lg, p); out.after = {files: publicSite(app), address: await read(), row: q("select count(*) from site_settings where setting_name = 'styleSheet'")};
                return out;
            });
            await step('cacheByTheme', async () => { // the sheets and templates this installation's pages made, before and after a "Theme" save, and after the next loads
                const old = cacheOf(app), out = {};
                const look = (v) => v.evaluate(() => { const h = document.querySelector('.pkp_structure_head'); return h && getComputedStyle(h).backgroundColor; });
                await visitor(null, async (v) => {
                    const read = async (name) => { const o = {}; for (const [k, a] of Object.entries({site: '/index.php/index/en', login: '/index.php/index/en/login', scratch: `/index.php/${S.A.path}/en`, seeded: `/index.php/${fleet.contextPath}/en`})) { await v.goto(app.url(a)); await idle(v); o[k] = await look(v); } await snap(v, name); return o; };
                    out.looksBefore = await read('cache-before'); const warm = cacheOf(app);
                    const p = await openTab(page, app, 'theme'); await VALUE.theme.change(p, '#123456'); const at = Date.now(); out.save = await press(page, lg, p); const emptied = cacheOf(app);
                    out.counts = {sheets: [warm.css.length, emptied.css.length], templates: [warm.templates.length, emptied.templates.length], sheetsKept: warm.css.filter((f) => emptied.css.includes(f)), templatesKept: warm.templates.filter((f) => emptied.templates.includes(f)).length, before: old.css.length};
                    await visitor(null, async (w) => { await w.goto(app.url('/index.php/index/en')); await idle(w); out.newVisitor = {site: await look(w)}; await w.goto(app.url(`/index.php/${S.A.path}/en`)); await idle(w); out.newVisitor.scratch = await look(w); await snap(w, 'cache-new-visitor'); });
                    out.sameBrowser = await read('cache-after'); out.keptMadeAfterSave = out.counts.sheetsKept.map((f) => { try { return fs.statSync(path.join(app.root, 'cache', f)).mtimeMs >= at; } catch { return 'gone'; } });
                    const back = cacheOf(app); out.rebuilt = {sheets: back.css.length, sameNames: warm.css.filter((f) => back.css.includes(f)).length, templates: back.templates.length};
                });
                return out;
            });
            await step('logsOnScreen', async () => { // what Administration offers that lists anything that happened
                const out = {};
                for (const [k, a] of Object.entries({admin: ADMIN, jobs: `${ADMIN}/jobs`, failed: `${ADMIN}/failedJobs`, info: `${ADMIN}/systemInfo`})) { await page.goto(app.url(a)); await idle(page); const s = await snap(page, `after-${k}`); const x = `${s.text && s.text.main}`; out[k] = {heads: (await page.locator('main h1, main h2').allInnerTexts()).map((h) => flat(h)), names: [/redirectContextId/, /contactName/, /K4 (Name|Contact)/, /K4-CLIENT/].filter((r) => r.test(x)).map(String)}; }
                return out;
            });
            await step('languages', async () => { // the neighbour's tab: its own requests, and what they write
                const out = {}; await openSettings(page, app); await page.locator('#languages-button').click(); const g = page.locator('#languageGridContainer'); await g.locator('tr.gridRow').first().waitFor({timeout: T}); await idle(page); await snap(page, 'languages');
                const act = async (name, l) => { const from = lg.mark(), d = ev.dialogs.length; await l.click(); await sleep(1200); const ok = page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}); if (await ok.isVisible().catch(() => false)) { await ok.click(); await sleep(1500); } await idle(page); await sleep(800); await snap(page, `languages-${name}`); return {log: lg.wrote(from), dialogs: ev.dialogs.slice(d), primary: q('select primary_locale from site')}; };
                out.primaryFrench = await act('primary-fr', g.locator('tr.gridRow').filter({hasText: 'French'}).first().locator('input[type=radio]').first()); out.primaryEnglish = await act('primary-en', g.locator('tr.gridRow').filter({hasText: 'English'}).first().locator('input[type=radio]').first());
                return out;
            });
            await step('whole', async () => ({files: changed(all.files, tree(dir)), rows: {before: all.ids, after: ids(q)}, mail: await mails(app, all.at), dialogs: ev.dialogs,
                namingLines: lg.text(all.log).split('\n').filter((l) => !/\]: (GET|POST|PUT) |Accepted|Closing/.test(l) && /contactName|minPasswordLength|enableBulkEmails|sidebar|baseColour|K4 (Name|Contact)|K4-CLIENT|#7A1F3D|#1F5A3D|#123456/.test(l)).map((l) => flat(l, 300)),
                kinds: Object.entries(lg.wrote(all.log).reduce((o, r) => { for (const [k, n] of Object.entries(r.kinds)) o[k] = (o[k] || 0) + n; return o; }, {}))}));
        } finally { await B.closeAll(); own.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async cache(fleet) {
        const t = tag('u60vk4c');
        const {S, own, app, q, give} = await copyOf(fleet, async (api) => ({A: await mkJournal(api, t, 'a', `Cache ${t}`)}), {mode: 'exclusive', keep: true});
        const B = L.bench(app, 'cache'), {step, snap, open} = B, lg = logOf(own.logFile);
        try {
            const {page, ev} = await open('admin');
            const opening = async (name, locale = 'en') => { const had = settingsTemplate(app).length, from = lg.mark(); const r = await openSettings(page, app, '', locale); await sleep(600); const s = await snap(page, name); return {compiledBefore: had, compiledAfter: settingsTemplate(app).length, deprecations: lg.count(from, 'TEMPLATE DEPRECATION'), statics: lg.statics(from), requests: lg.wrote(from).filter((x) => x.kinds['TEMPLATE DEPRECATION']).map((x) => x.request), tabs: r.top, notices: s.notices}; };
            const button = async (name) => { await page.goto(app.url(ADMIN)); await idle(page); const d = ev.dialogs.length, from = lg.mark(), was = cacheOf(app); const b = page.getByRole('button', {name, exact: true}); await loc(page, `Administration: "${name}"`, b); await Promise.all([page.waitForNavigation({timeout: 15_000}).catch(() => {}), b.click()]); await idle(page).catch(() => {}); await sleep(500); const s = await snap(page, `pressed-${name.replace(/ /g, '-')}`); const now = cacheOf(app); return {dialogs: ev.dialogs.slice(d), url: strip(page.url()), notices: s.notices, templates: [was.templates.length, now.templates.length], sheets: [was.css.length, now.css.length], settingsLeft: settingsTemplate(app).length, log: lg.wrote(from)}; };
            await step('warm', () => opening('warm'));
            // another installation of the checkout can compile the page's template again at once: pressed until it is gone
            const emptied = async () => { const tries = []; for (let i = 0; i < 8; i++) { const b = await button('Delete Template Cache'); tries.push(b.settingsLeft); if (!settingsTemplate(app).length) return {tries, ...b}; } return {tries, FAILED: 'the template came back every time'}; };
            await step('deleted', emptied);
            await step('first', () => opening('first'));
            await step('second', () => opening('second'));
            await step('french', () => opening('french', 'fr_CA'));
            await step('savesAfter', async () => { const o = {}; for (const k of ['settings', 'info', 'bulkEmails', 'statistics', 'orcid', 'setup', 'announcements']) { const from = lg.mark(); const r = await saveTab(page, app, lg, snap, k, k === 'settings' ? `K4 Cache ${t}` : `K4-${t}`, `save-${k}`); o[k] = {saved: r.saved, deprecations: lg.count(from, 'TEMPLATE DEPRECATION')}; } return o; });
            await step('dataCaches', () => button('Delete Data Caches'));
            await step('afterData', () => opening('after-data'));
            await step('themeSave', async () => { const p = await openTab(page, app, 'theme'); await VALUE.theme.change(p, '#5A3D1F'); const r = await press(page, lg, p); return {...r, settingsLeft: settingsTemplate(app).length}; });
            await step('afterTheme', () => opening('after-theme'));
            await step('afterThemeSecond', () => opening('after-theme-second'));
            await step('themeUntouched', async () => { const p = await openTab(page, app, 'theme'); const r = await press(page, lg, p); return {saved: r.saved, settingsLeft: settingsTemplate(app).length}; });
            await step('afterUntouched', () => opening('after-untouched'));
            await step('oneJournal', async () => { keepOnly(app, q, [S.A.path]); const d = await emptied(); return {journals: journals(app, q), tries: d.tries, first: await opening('one-first'), second: await opening('one-second')}; });
        } finally { await B.closeAll(); own.close(); await give(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async journals(fleet) {
        const t = tag('u60vk4j');
        const {S, own, app, q} = await copyOf(fleet, async (api) => ({A: await mkJournal(api, t, 'a', `Alpha ${t}`, [{username: `${t}mg`, roles: ['manager']}, {username: `${t}rd`, roles: ['reader']}]), Z: await mkJournal(api, t, 'z', `Zulu ${t}`)}));
        const B = L.bench(app, 'journals'), {step, snap, open, visitor} = B, lg = logOf(own.logFile);
        try {
            keepOnly(app, q, [S.A.path, S.Z.path]);
            const {page} = await open('admin');
            /** One state of the site: the tabs, the field, the site's address for each visitor, the site's other pages, the saves. */
            const state = async (k, saves) => {
                const out = {journals: journals(app, q)};
                const s0 = await openSettings(page, app); await snap(page, `${k}-settings`); out.status = s0.status; out.tabs = s0.top;
                const mine = (x) => ({asked: x.asked, status: x.status, url: x.url, title: x.title, h1: x.h1});
                const home = async (p) => ({siteHome: await p.locator('.page_index_site').count(), lists: (await p.locator('.page_index_site .journals li h3, .page_index_site .presses li h3, .page_index_site .servers li h3, .page_index_site li h3').allInnerTexts().catch(() => [])).map((x) => flat(x, 80)), text: flat(await p.locator('.page_index_site').first().innerText({timeout: 1000}).catch(() => ''), 250)});
                out.visitor = await visitor(null, async (p) => {
                    const o = {}; for (const [n, a] of Object.entries({root: '/', bare: '/index.php', index: '/index.php/index', home: '/index.php/index/en', homePage: '/index.php/index/en/index', login: '/index.php/index/en/login', register: '/index.php/index/en/user/register', reset: '/index.php/index/en/login/lostPassword', about: '/index.php/index/en/about/aboutThisPublishingSystem', privacy: '/index.php/index/en/about/privacy'})) o[n] = {...mine(await land(p, app, a, `${k}-visitor-${n}`, snap)), ...(/root|home$|index/.test(n) ? await home(p) : {})};
                    return o;
                });
                out.admin = {...mine(await land(page, app, '/index.php/index/en', `${k}-admin-home`, snap)), ...(await home(page))};
                if (q(`select count(*) from users where username = '${t}rd'`) === '1') out.reader = await visitor(`${t}rd`, async (p) => mine(await land(p, app, '/index.php/index/en', `${k}-reader-home`, snap)));
                out.saves = {};
                for (const x of saves) { try { const r = await saveTab(page, app, lg, snap, x, x === 'settings' ? `K4 ${k} ${t}` : `K4 ${k}`, `${k}-save-${x}`); out.saves[x] = {before: r.before, afterReload: r.afterReload, request: r.request, redirectSent: r.redirectSent, saved: r.saved, notices: r.notices, errors: r.errors, redirectWarnings: r.redirectWarnings, log: r.log}; } catch (e) { out.saves[x] = {FAILED: flat(e.message, 250)}; } }
                return out;
            };
            await step('twoPublic', () => state('two', ['settings']));
            await step('oneOfTwoPublic', async () => ({edit: await setPublic(page, app, S.Z.id, false), ...(await state('oneoftwo', ['settings', 'info']))}));
            await step('noneOfTwoPublic', async () => ({edit: await setPublic(page, app, S.A.id, false), ...(await state('noneoftwo', ['settings', 'info', 'setup']))}));
            await step('oneNotPublic', async () => { await removeJournal(page, app, S.Z.id); await snap(page, 'removed-z'); return state('onehidden', ['bulkEmails', 'statistics', 'orcid']); });
            await step('onePublic', async () => ({edit: await setPublic(page, app, S.A.id, true), ...(await state('onepublic', ['bulkEmails', 'statistics', 'orcid']))}));
            await step('none', async () => { await removeJournal(page, app, S.A.id); await snap(page, 'removed-a'); return state('zero', ['settings', 'info', 'setup', 'theme']); });
        } finally { await B.closeAll(); own.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async config(fleet) {
        const t = tag('u60vk4p'), B0 = {};
        for (const [end, value] of Object.entries({off: 'Off', on: 'On'})) {
            const {S, own, app, q} = await copyOf(fleet, async (api) => B0.S || (B0.S = {A: await mkJournal(api, t, 'a', `Privacy ${t}`, [{username: `${t}mg`, roles: ['manager']}, {username: `${t}au`, roles: ['author']}])}), {config: value === 'Off' ? [] : [['general', 'sitewide_privacy_statement', value]]});
            const B = L.bench(app, `config-${end}`), {step, snap, open, visitor} = B, {table, id, settings} = app.contextTables;
            try {
                const {page} = await open('admin');
                const key = (fs.readFileSync(own.app.configFile, 'utf8').match(/^sitewide_privacy_statement.*$/m) || [])[0];
                const MARK = `K4 journal statement ${t}`, SITEMARK = `K4 site statement ${t}`;
                const pages = async (k) => visitor(null, async (p) => {
                    const o = {};
                    for (const [n, j] of Object.entries({scratch: S.A.path, seeded: fleet.contextPath, site: 'index'})) {
                        const r = await land(p, app, `/index.php/${j}/en/about/privacy`, `${k}-${n}-privacy`, snap); const x = await p.locator('body').innerText();
                        o[n] = {status: r.status, url: r.url, h1: r.h1, showsJournals: x.includes(MARK), showsSites: x.includes(SITEMARK), text: flat(await p.locator('.page_privacy, main').first().innerText().catch(() => ''), 160)};
                        const g = await land(p, app, `/index.php/${j}/en/user/register`, `${k}-${n}-register`, snap);
                        o[n].register = {status: g.status, menuItem: await p.locator('a').filter({hasText: /^\s*Privacy Statement\s*$/}).evaluateAll((as) => as.map((x) => new URL(x.href, location.href).pathname)), consent: [...new Set((await p.locator('form#register label, form.register label').filter({hasText: /privacy/i}).allInnerTexts()).map((y) => flat(y, 200)))], links: await p.locator('form#register a, form.register a').filter({hasText: /privacy/i}).evaluateAll((as) => [...new Set(as.map((x) => new URL(x.href, location.href).pathname))].slice(0, 3))};
                    }
                    return o;
                });
                await step('key', async () => key);
                await step('siteEmpty', async () => { q(`delete from ${settings} where setting_name = 'privacyStatement' and ${id} = ${S.A.id}`); return {note: 'neither the scratch journal nor the site has one', ...(await pages('empty'))}; });
                await step('typed', async () => {
                    const type = async (p, field, text) => { const ed = p.locator(`[id^="${field}"][id$="_ifr"]`).first(); await ed.waitFor({timeout: T}); await ed.contentFrame().locator('body').click(); await page.keyboard.type(text); await sleep(300); await p.getByRole('button', {name: 'Save', exact: true}).last().focus(); };
                    const out = {}; let p = await openTab(page, app, 'info'); await type(p, 'siteInfo-privacyStatement-control-en', SITEMARK); await p.getByRole('button', {name: 'Save', exact: true}).last().click(); out.site = await p.locator('[role="status"], .pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({timeout: 10_000}).then(() => true).catch(() => false); await snap(page, 'site-typed'); await idle(page);
                    out.row = q("select count(*) from site_settings where setting_name = 'privacyStatement'"); return out;
                });
                await step('siteOnly', () => pages('siteonly'));
                await step('journalTyped', async () => {
                    const M = await open(`${t}mg`, {ctx: S.A.path}); const pg = M.page; await pg.goto(app.url(`/index.php/${S.A.path}/en/management/settings/website#setup/privacy`)); await idle(pg); await pg.locator('#setup-button').first().click(); await pg.locator('#privacy-button').first().click(); await sleep(600);
                    const form = pg.locator('form').filter({has: pg.locator('[id*="privacyStatement-control-en"]')}).first(); const s = await snap(pg, 'journal-tab'); const ed = form.locator('[id*="privacyStatement-control-en"][id$="_ifr"]').first(); await ed.waitFor({timeout: T}); await ed.contentFrame().locator('body').click(); await pg.keyboard.type(MARK); await sleep(300);
                    await form.getByRole('button', {name: 'Save', exact: true}).last().click(); const saved = await form.locator('[role="status"], .pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({timeout: 10_000}).then(() => true).catch(() => false); await idle(pg); await snap(pg, 'journal-typed'); await M.done();
                    return {saved, tab: flat(await form.innerText().catch(() => s.text && s.text.main), 300)};
                });
                await step('both', () => pages('both'));
                await step('submission', async () => visitor(`${t}au`, async (p) => { await p.goto(app.url(`/index.php/${S.A.path}/en/submission`)); await idle(p); const s = await snap(p, 'submission'); const a = p.locator('a').filter({hasText: /privacy/i}); return {h1: flat(await p.locator('h1').first().innerText().catch(() => null)), privacy: (`${s.text && s.text.main}`.match(/[^\n]*privacy[^\n]*/gi) || []).map((x) => flat(x, 200)), links: await a.evaluateAll((as) => as.map((x) => `${x.innerText.trim()} → ${new URL(x.href, location.href).pathname}`))}; }, {ctx: S.A.path}));
            } finally { await B.closeAll(); own.close(); }
        }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async display(fleet) {
        const t = tag('u60vk4d');
        const {S, own, app, q} = await copyOf(fleet, async (api) => ({A: await mkJournal(api, t, 'a', `Display ${t}`)}), {config: [['debug', 'display_errors', 'On']]});
        const B = L.bench(app, 'display'), {step, snap, open} = B, lg = logOf(own.logFile);
        try {
            const {page} = await open('admin');
            for (const k of ['bulkEmails', 'info', 'statistics', 'orcid', 'setup', 'announcements', 'theme', 'settings']) await step(k, () => saveTab(page, app, lg, snap, k, k === 'theme' ? '#3D1F7A' : `K4 ${t}`, k));
            await step('redirect', async () => { const p = await openTab(page, app, 'settings'); await p.locator(REDIRECT).selectOption({value: String(S.A.id)}); const r = await press(page, lg, p); return {saved: r.saved, site: q('select redirect_context_id from site')}; });
            await step('bulkEmailsWithRedirect', () => saveTab(page, app, lg, snap, 'bulkEmails', null, 'bulkEmails-redirect'));
        } finally { await B.closeAll(); own.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async tasks(fleet) {
        const t = tag('u60vk4t');
        const {S, own, app, q} = await copyOf(fleet, async (api) => ({A: await mkJournal(api, t, 'a', `Tasks ${t}`)}), {config: [['schedule', 'task_runner', 'On']]});
        const B = L.bench(app, 'tasks'), {step, snap, open, visitor} = B, lg = logOf(own.logFile);
        const store = () => { const x = q("select setting_value from site_settings where setting_name = 'taskRunnerLastRunSummary'"); try { return JSON.parse(x).map((r) => `${String(r.taskName || r.name || JSON.stringify(r)).split('\\').pop()}@${r.lastRun}`); } catch { return x || null; } };
        const MONTHLY = /StatisticsReport|EditorialReminders|SubscriptionExpiryReminder|RemoveUnvalidatedExpiredUsers|UpdateIPGeoDB|UpdateRorRegistryDataset/;
        const nextDay = (which = (n) => !MONTHLY.test(n)) => { const x = q("select setting_value from site_settings where setting_name = 'taskRunnerLastRunSummary'"); if (!x) return 'no store'; const today = Math.floor(Date.now() / 86400000) * 86400; const r = JSON.parse(x).map((e) => (e.lastRun >= today && which(e.taskName) ? {...e, lastRun: today - 86400} : e)); q(`update site_settings set setting_value = $j$${JSON.stringify(r)}$j$ where setting_name = 'taskRunnerLastRunSummary'`); return r.filter((e) => e.lastRun === today - 86400).map((e) => e.taskName.split('\\').pop()); };
        /** One page request by a visitor, and everything the server wrote until the tasks are over. */
        const request = (name) => visitor(null, async (p) => {
            const from = lg.mark(); const r = await p.goto(app.url(`/index.php/${S.A.path}/en/about`), {waitUntil: 'commit'}); await idle(p).catch(() => {}); await snap(p, name);
            let n = -1; for (let i = 0; i < 30 && n !== lg.mark(); i++) { n = lg.mark(); await sleep(4000); }
            return {status: r && r.status(), redirectWarnings: lg.count(from, 'REDIRECT WARNING'), log: lg.wrote(from), store: store()};
        });
        try {
            await step('start', async () => ({key: (fs.readFileSync(app.configFile, 'utf8').match(/^task_runner.*$/gm)), site: siteRow(q), store: store()}));
            await step('firstRequest', () => request('first'));
            await step('laterRequest', () => request('later'));
            await step('afterAMinute', async () => { await sleep(62_000); return request('minute'); });
            await step('nextDay', async () => { const moved = nextDay(); await sleep(62_000); return {moved, ...(await request('nextday'))}; });
            // the day's own tasks and the monthly ones, as on a month's first day (they run then only when this runs on the 1st)
            await step('monthStart', async () => { const moved = nextDay(() => true); await sleep(62_000); return {moved, ...(await request('monthstart'))}; });
            await step('withRedirect', async () => {
                const {page} = await open('admin'); const p = await openTab(page, app, 'settings'); await p.locator(TITLE).fill(`K4 Tasks ${t}`); await p.locator(REDIRECT).selectOption({value: String(S.A.id)}); const r = await press(page, lg, p); await B.closeAll();
                const moved = nextDay(); await sleep(62_000); return {saved: r.saved, site: q('select redirect_context_id from site'), moved, ...(await request('redirect'))};
            });
        } finally { await B.closeAll(); own.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async entry(fleet) {
        const t = tag('u60vk4e');
        const {S, own, app} = await copyOf(fleet, async (api) => ({A: await mkJournal(api, t, 'a', `Entry ${t}`, [{username: `${t}mg`, roles: ['manager']}, {username: `${t}rd`, roles: ['reader']}])}));
        const B = L.bench(app, 'entry'), {step, snap, open, visitor} = B;
        try {
            const {page, ev} = await open('admin');
            const items = (p) => p.locator('main a, main button').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => `${e.innerText.replace(/\s+/g, ' ').trim()}${e.tagName === 'A' ? ` → ${new URL(e.href, location.href).pathname}` : ''}`).filter(Boolean));
            await step('administration', async () => { await page.goto(app.url(ADMIN)); await idle(page); const s = await snap(page, 'administration'); return {title: s.title, heads: (await page.locator('main h1, main h2').allInnerTexts()).map((x) => flat(x)), items: await items(page), notices: s.notices}; });
            await step('pressed', async () => { const l = page.getByRole('link', {name: 'Site Settings', exact: true}); await loc(page, 'Administration: "Site Settings"', l); await l.click(); await page.waitForLoadState('load'); await idle(page); const s = await snap(page, 'site-settings'); return {url: strip(page.url()), title: s.title, h1: flat(await page.locator('h1').first().innerText()), tabs: await tabs(page), selected: await selectedTabs(page)}; });
            await step('addresses', async () => {
                const out = {};
                for (const h of ['#settings', '#setup/settings', '#info', '#setup/info', '#bulkEmails', '#setup/bulkEmails', '#theme', '#appearance/theme', '#setup', '#appearance/setup', '#appearance']) {
                    const r = await openSettings(page, app, h); const o = {opens: r.selected, address: new URL(page.url()).hash}; await page.reload(); await idle(page); await sleep(500); o.reloaded = await selectedTabs(page); out[h] = o; await snap(page, `address-${h.replace(/[#/]/g, '_')}`);
                }
                return out;
            });
            await step('clicked', async () => { const out = {}; for (const k of Object.keys(TAB)) { await openTab(page, app, k); out[k] = {address: new URL(page.url()).hash, selected: await selectedTabs(page)}; await page.reload(); await idle(page); await sleep(500); out[k].reloaded = await selectedTabs(page); } return out; });
            await step('neighbourTabs', async () => { const out = {}; await openSettings(page, app); for (const top of ['setup', 'appearance', 'announcements', 'plugins']) { await page.locator(`#${top}-button`).first().click(); await sleep(400); for (const b of await page.locator(`[role="tabpanel"]#${top} [role="tab"]`).evaluateAll((e) => e.map((x) => x.id))) { await page.locator(`[role="tabpanel"]#${top} [id="${b}"]`).first().click(); await idle(page); await sleep(500); const s = await snap(page, `tab-${top}-${b}`); out[`${top} ${b}`] = {name: flat(await page.locator(`[role="tabpanel"]#${top} [id="${b}"]`).first().innerText()), notices: s.notices}; } } return out; });
            await step('menus', async () => {
                const menu = (p) => p.locator('#navigationUser a').evaluateAll((as) => as.map((a) => `${a.textContent.replace(/\s+/g, ' ').trim()} → ${new URL(a.href, location.href).pathname}`));
                const back = async (p) => { const b = p.locator('.app__userNav button, .app__userNav__toggle, header button').last(); await b.click().catch(() => {}); await sleep(500); return p.locator('.app__userNav a, [class*="userNav"] a, header a').evaluateAll((as) => as.filter((a) => a.getClientRects().length).map((a) => `${a.innerText.replace(/\s+/g, ' ').trim()} → ${new URL(a.href, location.href).pathname}`)); };
                const out = {}; await page.goto(app.url('/index.php/index/en')); await idle(page); out.adminOnSite = await menu(page); await page.goto(app.url(`/index.php/${S.A.path}/en`)); await idle(page); out.adminOnJournal = await menu(page); await page.goto(app.url(ADMIN)); await idle(page); out.adminEditorial = await back(page); await snap(page, 'menu-admin');
                for (const [k, r] of Object.entries({manager: 'mg', reader: 'rd'})) out[k] = await visitor(`${t}${r}`, async (p) => { await p.goto(app.url('/index.php/index/en')); await idle(p); const o = {site: await menu(p)}; await p.goto(app.url(SITE)); await idle(p); const s = await snap(p, `${k}-site-settings`); o.typed = {url: strip(p.url()), text: flat(s.text && s.text.main, 200), tabs: (await tabs(p)).length}; return o; });
                out.visitor = await visitor(null, async (p) => { await p.goto(app.url(SITE)); await idle(p); await snap(p, 'visitor-site-settings'); return strip(p.url()); });
                return out;
            });
            await step('home', async () => { // "About the Site", the list of journals, and what stands around them
                const p0 = await openTab(page, app, 'info'); const ed = p0.locator('[id^="siteInfo-about-control-en"][id$="_ifr"]').first(); await ed.waitFor({timeout: T}); await ed.contentFrame().locator('body').click(); await page.keyboard.type(`K4 about ${t}`); await p0.getByRole('button', {name: 'Save', exact: true}).last().click(); await sleep(2500); await idle(page);
                return visitor(null, async (p) => { const r = await p.goto(app.url('/index.php/index')); await idle(p); const s = await snap(p, 'home'); return {status: r.status(), url: strip(p.url()), about: flat(await p.locator('.about_site').first().innerText().catch(() => null), 120), listed: await p.locator('.page_index_site li h3').count(), mine: (`${s.text && s.text.main}`).includes(`Entry ${t}`)}; });
            });
            await step('wizard', async () => { await H.landList(page, app); await snap(page, 'hosted'); const head = (await H.readList(page)).heading; const {links} = await H.openRow(page, S.A.id); return {head, rowActions: links}; });
            await step('requests', async () => { // the page's own requests, and the two reads no screen sends
                await openSettings(page, app); const out = {}; for (const a of ['site', 'site/theme']) { const r = await apiAs(page, 'GET', a); out[a] = {status: r.status(), keys: Object.keys(await r.json().catch(() => ({}))).length}; } return out;
            });
            await step('dialogs', async () => ev.dialogs);
        } finally { await B.closeAll(); own.close(); }
    },
    // ─────────────────────────────────────────────────────────────────────────────────────────
    async around(fleet) {
        const t = tag('u60vk4h');
        const {own, app, q} = await copyOf(fleet, async (api) => ({A: await mkJournal(api, t, 'a', `Around ${t}`)}));
        const B = L.bench(app, 'around'), {step, snap, open, visitor} = B, lg = logOf(own.logFile);
        try {
            const {page} = await open('admin'); const from = lg.mark();
            const dlg = () => page.locator('[role="dialog"]:visible').last();
            const type = async (ed, text) => { await ed.waitFor({timeout: T}); const b = ed.contentFrame().locator('body[contenteditable="true"]'); await b.waitFor({timeout: T}); await b.click(); await b.pressSequentially(text); await sleep(300); };
            const saveDialog = async (re) => { const w = page.waitForResponse((r) => re.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await dlg().getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await idle(page); await sleep(1200); return r && r.status(); };
            const home = (name) => visitor(null, async (p) => { await p.goto(app.url('/index.php/index/en')); await idle(p); await snap(p, name); return p.locator('.page_index_site').first().evaluate((m) => [...m.children].map((c) => `${c.tagName.toLowerCase()}.${c.className}: ${c.innerText.replace(/\s+/g, ' ').trim().slice(0, 90)}`)); });
            await step('bare', () => home('home-bare'));
            await step('about', async () => { const p = await openTab(page, app, 'info'); await type(p.locator('[id^="siteInfo-about-control-en"][id$="_ifr"]').first(), `K4 about ${t}`); await p.locator('[id="siteInfo-contactName-control-en"]').focus(); const r = await press(page, lg, p); return r.saved; });
            await step('announcementsOn', async () => { const p = await openTab(page, app, 'announcements'); await p.locator('input[name="enableAnnouncements"]').check(); await sleep(400); await p.locator('input[name="numAnnouncementsHomepage"]').fill('2'); const r = await press(page, lg, p); return {saved: r.saved, notices: r.notices}; });
            await step('announcement', async () => { await openSettings(page, app); await page.locator('#announcements-button').first().click(); await sleep(300); await page.locator('#announcement-items-button').first().click(); await idle(page); await page.locator('#announcement-items').getByRole('button', {name: 'Add Announcement', exact: true}).click(); await dlg().locator('input[name="title-en"]').fill(`K4 news ${t}`); await dlg().getByRole('checkbox', {name: /Send an email/}).uncheck().catch(() => {}); await snap(page, 'announcement-form'); return saveDialog(/\/api\/v1\/announcements/); });
            await step('highlight', async () => { await openSettings(page, app); await page.locator('#highlights-button').first().click(); await idle(page); await page.locator('#highlights').getByRole('button', {name: 'Add Highlight', exact: true}).click(); await dlg().locator('input[name="url"]').waitFor({timeout: T}); await type(dlg().locator('.pkpFormField:has([id^="highlight-title-control-en"]) iframe').first(), `K4 highlight ${t}`); await dlg().locator('input[name="url"]').fill('https://example.org/k4'); await dlg().locator('input[name^="urlText"]').first().fill('Read more'); await snap(page, 'highlight-form'); return saveDialog(/\/api\/v1\/highlights/); });
            await step('highlightBySql', async () => { // the site's "Save" answers 500 on this version (Highlights, A5)
                const id = q("insert into highlights (context_id, sequence, url) values (null, 1, 'https://example.org/k4') returning highlight_id").split('\n')[0];
                q(`insert into highlight_settings (highlight_id, locale, setting_name, setting_value) values (${id}, 'en', 'title', 'K4 highlight ${t}'), (${id}, 'en', 'urlText', 'Read more')`); return id;
            });
            await step('full', () => home('home-full'));
            await step('log', async () => lg.wrote(from).filter((r) => /POST|PUT/.test(r.request)));
        } finally { await B.closeAll(); own.close(); }
    },
};

forEachApp(async (fleet) => {
    const names = (process.env.PART || '').split(',').filter(Boolean);
    if (!names.length || names.some((n) => !PARTS[n])) throw new Error(`PART= one of ${Object.keys(PARTS).join(', ')}`);
    for (const n of names) await PARTS[n](fleet);
});
