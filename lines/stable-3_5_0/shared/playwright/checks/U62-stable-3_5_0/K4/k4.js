// U62 on stable-3_5_0, claim check, chunk K4: a row's "Upgrade" accepted, refused and failed, a theme upgraded, and the server's
// command-line tool (Rules 18, 18a, 18b, 18c, 19, 20; register A3, A5, A11, A14 to A17, A23, OJS1; notes q6, q7 and q8 for a row, q16, q18).
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U62-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=accept \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U62-stable-3_5_0/K4/k4.js
//   (omp, ops alike; one PART per call, side by side through bin/par.sh; then all again under PROBE_RUN=s2)
//   PART=accept    upgrades accepted from the three lists, ticked and not: notice, box, the description at once and after reloads; which
//                  steps of the upgrade file ran; whose installation step ran; the application's version; what repairs a missed table
//        refuse    another category's plugin, another plugin, the same and an older version, from the three lists
//        fail      upgrades whose step reports a failure, and whose step stops on a PHP error: the window and its ways out, the rows,
//                  every page before and after, the server's log
//        recover   after a failed upgrade: the replaced version, or the newer one, through "Upload A New Plugin", ticked and not, from
//                  each list, with an index.php and without
//        used      a failed upgrade of the theme a journal uses, of one with a home page of its own, and of a block in the sidebar
//        theme     a theme's .less and .css sheets through upgrades: two journals and the site, each way to the new styles; then
//                  "Default Theme" switched off while in use (OJS1)
//        cli       installPluginVersion.php on a scratch plugin's new files, and on every plugin the application ships
//        never     PHP told never to check its compiled copies (opcache.validate_timestamps=0), then a fresh PHP process
//        nocache   PHP with no compiled copies (opcache.enable=0)
//        norole    a Site Administrator with no role in the journal
// Every part seeds its own journals on the fleet (tag u62cd) and drives an installation of its own on a hard-linked copy of the
// application's folder (../K3/lib.js `lab()`); it takes the app lock itself for the seeding and the copy: run it without
// bin/app-lock.sh. Other files: pkg.js beside this (the packages), ../K3/lib.js, ../../../../../../../shared/playwright/checks/U62/K1/
// grid.js. No file of another run is read. No assertions: facts in facts-<part>-<run>-<app>.json (a step that stopped holds "FAILED").
const {execFileSync, spawnSync} = require('child_process');
const PKG = require('./pkg');
const H = require('../K3/lib');
const {kit, G, fs, path, T, sleep, flat, lab, bench, list, rowsOf, say, find, descOf, noticesNow, quiet, win, control, openWindow, readWindow, choose, upload, appearance, clearTemplateCache, outFile, idle, sql, brief} = H;
const {forEachApp, tag, note, loc, ownServer} = kit;

const PART = process.env.PART || 'accept';
const RUN = (process.env.PROBE_RUN || 's0').toLowerCase().replace(/[^a-z0-9]/g, '');
const V1 = '1.0.0.0', V2 = '1.0.1.0', V3 = '1.0.2.0';
const P = (s) => `k4${RUN}${s}`, ID = (s) => PKG.idOf(P(s));
const U = (username, ...roles) => ({username, roles, givenName: 'Kit', familyName: username.slice(-4)});
const ITEM = {ojs: 'article/view', omp: 'catalog/book', ops: 'preprint/view'};
/** Journals of the part's own, each with a Journal Manager; `item`: a published item and a Reader; `levels`: an Editor and a Production Editor. */
const journals = (app, keys, {item, levels} = {}) => async (api) => {
    const t = tag('u62cd'), S = {t};
    for (const k of keys) {
        const p = `${t}${k}`, users = [U(`${p}mgr`, 'manager')];
        if (item) users.push(U(`${p}au`, 'author'), U(`${p}rd`, 'reader'));
        if (levels && app.name !== 'ops') users.push(U(`${p}ed`, 'editor'), U(`${p}pe`, 'productionEditor'));
        await api.createContext({tag: p, context: {name: `K4 ${k} ${t}`, acronym: 'KF'}, users}); S[k] = p;
        if (item) { const r = await api.createSubmission({tag: `${p}s`, context: p, submitter: `${p}au`, title: `Item ${p}`, published: true}); S[`${k}item`] = `/index.php/${p}/${ITEM[app.name]}/${r.submissionId || r.id}`; }
    }
    return S;
};

/** One part's installation, recorder, packages and markers. */
async function set(app, keys, opts) {
    const L = await lab(app, PART, journals(app, keys, opts)), B = bench(PART, L), dir = outFile(`pkg-${PART}.d`), marker = outFile(`marker-${PART}.jsonl`);
    fs.mkdirSync(dir, {recursive: true}); fs.rmSync(marker, {force: true}); fs.writeFileSync(marker, '');
    const lines = () => fs.readFileSync(marker, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
    const ran = (from, k) => lines().slice(from).filter((m) => !k || m.product === P(k)).map((m) => (m.what === 'range' ? `range "${m.step}" (saw ${m.seen})` : `${m.what} as ${m.release}`) + (k ? '' : ` [${m.product.slice(2 + RUN.length)}]`));
    const has = (t) => !!sql(L.app, `SELECT coalesce(to_regclass('${t}')::text,'')`);
    const tables = (k) => ['t', 'n', 'u'].filter((x) => has(`${P(k)}_${x}`)).join('') || 'none';
    const pk = (k, version, spec = {}) => PKG.build(dir, {product: P(k), version, marker, ...spec});
    const folder = (k, cat = 'generic') => { const f = path.join(L.root, 'plugins', cat, P(k), 'version.xml'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').match(/<release>([^<]+)/)[1] : 'gone'; };
    const enabled = (k) => sql(L.app, `SELECT coalesce(context_id::text,'site')||'='||setting_value FROM plugin_settings WHERE plugin_name='${ID(k)}' AND setting_name='enabled' ORDER BY 1`).split('\n').filter(Boolean).length;
    const server = (k, cat) => ({versions: L.db(P(k)).versions, folder: folder(k, cat), tables: tables(k), ticksStored: enabled(k)});
    const release = (d) => (d ? (d.match(/version (\d+\.\d+\.\d+\.\d+)/) || [null, d])[1] : d);
    return {L, B, dir, lines, ran, has, tables, pk, folder, server, release, done: (ev) => { B.F.appLog = appLog(L); if (ev) { B.F.dialogs = ev.dialogs; B.F.bad = ev.bad; } H.record(`facts-${PART}`, B.F); return B.closeAll().finally(() => L.close()); }};
}
/** What the application wrote in its own log (`logs/` in the files folder), request lines and deprecation notes left out. */
function appLog(L) {
    const d = (fs.readFileSync(L.app.configFile, 'utf8').match(/^files_dir\s*=\s*"?([^"\n]+?)"?\s*$/m) || [])[1], out = [], logs = path.join(d || '', 'logs');
    for (const f of fs.existsSync(logs) ? fs.readdirSync(logs) : []) for (const l of fs.readFileSync(path.join(logs, f), 'utf8').split('\n')) if (/^\[\d{4}-/.test(l) && !/Deprecated/i.test(l)) out.push(`${f}: ${flat(l.split(L.root).join(''), 260)}`);
    return {files: fs.existsSync(logs) ? fs.readdirSync(logs) : 'no logs folder', lines: out.length, last: out.slice(-12)};
}
/** Install a 1.0.0.0 from the list on screen's journal and, when asked, tick it there. */
async function put(X, page, where, k, spec = {}, tick = false) {
    await list(page, X.L, where); const u = await upload(page, X.L, X.pk(k, V1, spec), {id: ID(k)}); const o = {notices: u.notices.map((n) => n.text), row: u.row};
    if (tick) { await list(page, X.L, where); o.ticked = (await G.pressBox(page, ID(k))).after; }
    return o;
}
/** A row's "Upgrade", the file, "Save" pressed alone; then the page is watched: the notice, the row's text as the notice shows, the window. */
async function upgrade(X, page, where, k, file, {snap, cat, rowId = ID(k), stay, product = k} = {}) {
    const {L, B} = X; if (where) await list(page, L, where); await quiet(page);
    const o = {before: find(await G.readGrid(page), rowId)}, m0 = X.lines().length, w = await openWindow(page, rowId); o.heading = flat(await w.locator('h1, h2').first().innerText().catch(() => null), 60); o.upload = (await choose(page, w, file)).answer.slice(0, 30);
    if (snap) await B.snap(page, `${snap}-chosen`);
    const from = L.log.mark(), seen = await noticesNow(page), t0 = Date.now(); let fetched = null;
    const on = (r) => { if (/fetch-grid|fetch-row|fetch-category/.test(r.url()) && !/gallery/.test(r.url())) r.text().then((t) => { const d = t.match(new RegExp(`${rowId}[\\s\\S]{0,4000}?version (\\d+\\.\\d+\\.\\d+\\.\\d+)`)); fetched = d ? d[1] : 'no such row'; }).catch(() => {}); }; page.on('response', on);
    const a = page.waitForResponse((r) => /save-upload-plugin/.test(r.url()), {timeout: 60_000}).then(async (r) => `${r.status()} ${flat(await r.text().catch(() => ''), 120)}`).catch(() => 'no answer');
    await w.getByRole('button', {name: 'Save', exact: true}).click(); o.answer = await a; const t1 = Date.now();
    o.notices = []; while (Date.now() - t1 < 9000) { const n = (await noticesNow(page)).filter((x) => !seen.includes(x)); if (n.length) { o.notices = n; o.noticeKind = await page.locator('.pkpNotification:visible').last().evaluate((e) => (e.className.match(/--(\w+)/) || [])[1]).catch(() => null); break; } await sleep(100); }
    await idle(page).catch(() => {}); await sleep(300); o.rowTextNow = X.release(await descOf(page, rowId)); o.listFetched = fetched; page.off('response', on); o.secondsToNotice = Math.round((Date.now() - t0) / 1000);
    o.rowNow = find(await G.readGrid(page), rowId); o.windowOpen = await win(page).count() > 0; if (o.windowOpen) o.window = await readWindow(win(page)).catch(() => null);
    if (snap) await B.snap(page, `${snap}-saved`);
    if (product) { o.server = X.server(product, cat); o.ran = X.ran(m0, product); } o.log = news(L, from).slice(0, 4);
    if (!stay && !o.windowOpen) { // the list loaded again at once, and again once PHP has looked at the files
        let asked = null; const onAsk = (r) => { if (!asked && /fetch-grid/.test(r.url()) && !/gallery/.test(r.url())) asked = Date.now() - t1; }; page.on('request', onAsk); await list(page, L, where); page.off('request', onAsk); o.reloadAsked = asked; o.rowTextReload = X.release(await descOf(page, rowId)); o.rowReload = find(await G.readGrid(page), rowId);
        await sleep(3500); await list(page, L, where); o.rowTextLater = X.release(await descOf(page, rowId)); if (snap) await B.snap(page, `${snap}-reloaded`);
    }
    return o;
}
/** The row as every kind of list shows it after a fresh load. */
async function lists(X, page, ids, {A, B}) { const o = {}; for (const [n, w] of [['journal', A], ['other journal', B], ['wizard', `wizard:${A}`], ['site', 'site']]) { if (!w) continue; await list(page, X.L, w); const g = await G.readGrid(page); o[n] = Object.fromEntries(ids.map((k) => [k, find(g, ID(k))])); } return o; }
/** Public pages as a visitor and back-office pages as the administrator: answer, heading, characters on the page, new server lines. */
async function pages(X, out, adm, {A, B, item}) {
    const o = {}, {L} = X; await sleep(2500);
    for (const [pg, urls] of [[out, [`/index.php/${A}`, `/index.php/${A}/about`, `/index.php/${A}/search`, `/index.php/${A}/login`, item, B && `/index.php/${B}`, '/index.php/index']], [adm, [`/index.php/${A}/dashboard/editorial`, `/index.php/${A}/management/settings/website`, `/index.php/${A}/management/settings/workflow`, `/index.php/${A}/management/settings/access`, `/index.php/${A}/management/tools`, `/index.php/${A}/stats/publications/publications`, '/index.php/index/en/admin', '/index.php/index/en/admin/settings', '/index.php/index/en/admin/systemInfo']]]) for (const u of urls.filter(Boolean)) {
        const from = L.log.mark(), r = await pg.goto(L.app.url(u)).catch((e) => ({status: () => flat(e.message, 80)})); await idle(pg).catch(() => {}); await sleep(200);
        const d = await pg.evaluate(() => ({h1: document.querySelector('h1') && document.querySelector('h1').innerText.trim().slice(0, 50), text: document.body.innerText.trim().length > 40, styled: [...document.querySelectorAll('link[rel=stylesheet]')].length, says: /files (are )?missing|plugin.{0,30}(missing|not found|could not)/i.test(document.body.innerText)})).catch((e) => ({error: flat(e.message, 80)}));
        o[u.replace('/index.php', '').split(L.S.t).join('~')] = `${r && r.status()} h1=${d.h1} text=${d.text} sheets=${d.styled}${d.says ? ' SAYS SO' : ''}${news(L, from).length ? ` LOG ${news(L, from).slice(0, 3).join(' // ').slice(0, 400)}` : ''}`;
    }
    return o;
}
/** What the server logged since `from` that is not a deprecation note of PHP or the tail of a request's address. */
const news = (L, from) => L.log.since(from).filter((l) => !/Deprecated/.test(l) && /\s/.test(l)).map((l) => l.split(L.root).join(''));
const differ = (a, b) => Object.keys({...a, ...b}).filter((k) => a[k] !== b[k]).map((k) => `${k}: ${a[k]} -> ${b[k]}`);
const rowNames = async (page, id) => { const r = await G.rowLinks(page, id); return r.links || r; };

const parts = {
    async accept(app) {
        const X = await set(app, ['a', 'b'], {levels: true}), {L, B} = X, {a: A, b: BJ} = L.S, {page, ev} = await B.open('admin'), v = L.core().split('.'), newer = `${v[0]}.${v[1]}.9.9`;
        const full = {install: 'new', upgrade: ['ranges', 'same', 'made'], names: newer};
        const all = {journalticked: [A, true], journalplain: [A, false], site: ['site', true], wizard: [`wizard:${A}`, false]};
        const info = async () => { await page.goto(L.app.url('/index.php/index/en/admin/systemInfo')); await idle(page); const t = await page.locator('main, body').first().innerText(); return {core: (t.match(/\d+\.\d+\.\d+\.\d+/g) || []).slice(0, 3), saysNewer: t.includes(newer)}; };
        try {
            B.F.core = {before: L.core(), named: newer, info: await info()};
            await B.step('installed', async (o) => { for (const [k, [w, tick]] of Object.entries(all)) o[k] = await put(X, page, w, k, {install: 'old'}, tick); await sleep(3500); o.lists = await lists(X, page, Object.keys(all), {A, B: BJ}); o.tables = Object.fromEntries(Object.keys(all).map((k) => [k, X.tables(k)])); });
            await B.step('levels', async (o) => { for (const [n, u] of [['manager', 'mgr'], ...(app.name === 'ops' ? [] : [['editor', 'ed'], ['productionEditor', 'pe']])]) { const b = await B.open(`${A}${u}`, A); await list(b.page, L, A); o[n] = await rowNames(b.page, ID('journalticked')); await B.snap(b.page, `row-${n}`); await b.close(); } await list(page, L, A); o.admin = await rowNames(page, ID('journalticked')); });
            for (const [k, [w]] of Object.entries(all)) await B.step(k, async (o) => { Object.assign(o, await upgrade(X, page, w, k, X.pk(k, V2, full), {snap: k})); o.tablesOfAll = Object.fromEntries(Object.keys(all).map((x) => [x, X.tables(x)])); });
            await B.step('lists-after', async (o) => { o.lists = await lists(X, page, Object.keys(all), {A, B: BJ}); B.F.core.after = L.core(); B.F.core.infoAfter = await info(); await B.snap(page, 'sysinfo'); });
            // each alone: what it takes to get the missed table
            await B.step('repair-by-upload', async (o) => { await put(X, page, A, 'rep', {install: 'old'}); await sleep(3500); const u = await upgrade(X, page, A, 'rep', X.pk('rep', V2, {install: 'new', upgrade: ['ranges']})); o.upgraded = [u.notices, u.server, u.ran]; o.tablesBefore = X.tables('rep'); const m = X.lines().length; o.other = await put(X, page, A, 'other', {}); o.ran = X.ran(m, 'rep'); o.tablesAfter = X.tables('rep'); });
            await B.step('repair-by-own-upgrade', async (o) => { await put(X, page, A, 'own', {install: 'old'}); await sleep(3500); const u = await upgrade(X, page, A, 'own', X.pk('own', V2, {install: 'new', upgrade: ['ranges']})); o.upgraded = [u.notices, u.server]; const u2 = await upgrade(X, page, A, 'own', X.pk('own', V3, {install: 'new', upgrade: ['ranges']})); o.again = [u2.notices, u2.server, u2.ran]; });
            await B.step('no-upgrade-file', async (o) => { await put(X, page, A, 'nofile', {install: 'old'}); await sleep(3500); Object.assign(o, await upgrade(X, page, A, 'nofile', X.pk('nofile', V2, {install: 'new'}), {snap: 'no-upgrade-file'})); const m = X.lines().length; await put(X, page, A, 'other2', {}); o.afterAnotherUpload = [X.tables('nofile'), X.ran(m, 'nofile')]; });
            await B.step('first-step-in-new-release', async (o) => { await put(X, page, A, 'nostep', {}); await sleep(3500); Object.assign(o, await upgrade(X, page, A, 'nostep', X.pk('nostep', V2, {install: 'new', upgrade: ['made']}))); });
            await B.step('plugin-at-4.0', async (o) => { await list(page, L, A); o.put = (await upload(page, L, X.pk('four', '4.0.0.0'), {id: ID('four')})).notices.map((n) => n.text); await sleep(3500); Object.assign(o, await upgrade(X, page, A, 'four', X.pk('four', '4.0.1.0', {upgrade: ['ranges']}))); });
            for (const cat of ['blocks', 'themes', 'reports']) await B.step(`type-${cat}`, async (o) => { const k = `c${cat}`; o.put = await put(X, page, A, k, {cat, install: 'old'}); await sleep(3500); Object.assign(o, await upgrade(X, page, A, k, X.pk(k, V2, {cat, install: 'new', upgrade: ['ranges', 'made']}), {cat, snap: `type-${cat}`})); });
            // an installation step written without a look whether its table is there: a second run of it fails
            for (const cat of ['generic', 'themes']) await B.step(`step-not-repeatable-${cat}`, async (o) => { const k = `pl${cat}`; o.put = await put(X, page, A, k, {cat, install: 'plain'}); await sleep(3500); Object.assign(o, await upgrade(X, page, A, k, X.pk(k, V2, {cat, install: 'plain', upgrade: ['made']}), {cat, snap: `plain-${cat}`})); });
            await B.step('shipped-rows', async (o) => { await list(page, L, A); o.log = news(L, 0).slice(0, 20); });
        } finally { await X.done(ev); }
    },

    async refuse(app) {
        const X = await set(app, ['a', 'b']), {L, B} = X, {a: A} = L.S, {page, ev} = await B.open('admin');
        const shipped = {blocks: 'browseblockplugin', generic: 'googlescholarplugin'};
        try {
            await B.step('installed', async (o) => { o.gen = await put(X, page, A, 'gen', {}, true); await sleep(3500); o.up = (await upgrade(X, page, A, 'gen', X.pk('gen', V2))).notices; o.blk = await put(X, page, A, 'blk', {cat: 'blocks'}); o.rows = rowsOf(await G.readGrid(page)).map((r) => r.id); });
            for (const [n, where] of [['journal', A], ['site', 'site'], ['wizard', `wizard:${A}`]]) for (const [what, k, rowId, file, cat] of [
                ['other-category', 'blk', ID('blk'), () => X.pk('gen', V3), 'blocks'], ['other-plugin', 'gen', ID('gen'), () => X.pk('oth', V3), 'generic'], ['same-version', 'gen', ID('gen'), () => X.pk('gen', V2), 'generic'], ['older-version', 'gen', ID('gen'), () => X.pk('gen', V1), 'generic'],
                ['shipped-other-category', null, shipped.blocks, () => X.pk('gen', V3)], ['shipped-other-plugin', null, shipped.generic, () => X.pk('gen', V3)], ['older-of-another-category', 'blk', ID('blk'), () => X.pk('gen', V1), 'blocks']]) await B.step(`${what}-${n}`, async (o) => {
                await list(page, L, where); if (!rowsOf(await G.readGrid(page)).some((r) => r.id === rowId)) return `${rowId} is not on this list`;
                Object.assign(o, await upgrade(X, page, where, k, file(), {cat, rowId, product: k, snap: `${what}-${n}`}));
            });
            await B.step('shipped-same-version', async (o) => { const src = path.join(L.root, 'plugins/generic/webFeed'), file = path.join(X.dir, 'webFeed-same.tar.gz'); execFileSync('tar', ['--format', 'ustar', '-czf', file, '-C', path.dirname(src), 'webFeed']); const u = await upgrade(X, page, A, null, file, {rowId: 'webfeedplugin', product: null, snap: 'shipped-same-version'}); o.notices = u.notices; o.rows = [u.before, u.rowNow, u.rowReload]; o.folder = fs.existsSync(path.join(src, 'version.xml')); });
            await B.step('log', () => news(L, 0).slice(0, 10));
        } finally { await X.done(ev); }
    },

    async fail(app) {
        const X = await set(app, ['a', 'b'], {item: true}), {L, B} = X, {a: A, b: BJ, aitem} = L.S, {page, ev} = await B.open('admin'), out = await B.open(), mgr = await B.open(`${A}mgr`, A), C = {A, B: BJ}, where = {A, site: 'site', wizard: `wizard:${A}`};
        const cases = [ // key, list, ticked there, the new release's step, its installation step, the way out of a window that stays
            ['db', 'A', true, ['made', 'db']], ['exc', 'site', false, ['exception']], ['abort', 'wizard', false, ['abort']], ['false', 'A', false, ['false']],
            ['xtick', 'A', true, ['extra'], 'Cancel'], ['xplain', 'A', false, ['extra'], 'Close'], ['xsite', 'site', true, ['extra'], 'Escape'], ['xwiz', 'wizard', false, ['php'], 'reload']];
        const keys = cases.map((c) => c[0]); let base;
        try {
            await B.step('installed', async (o) => { for (const [k, w, tick] of cases) o[k] = await put(X, page, where[w], k, {install: 'old'}, tick); await sleep(3500); o.lists = await lists(X, page, keys, C); });
            await B.step('pages-before', async () => { base = await pages(X, out.page, page, {...C, item: aitem}); return base; });
            await list(mgr.page, L, A);
            for (const [k, w, , steps, exit] of cases) await B.step(k, async (o) => {
                Object.assign(o, await upgrade(X, page, where[w], k, X.pk(k, V2, {install: 'new', upgrade: steps}), {snap: k, stay: true}));
                if (exit) {
                    const W = win(page); o.cancelIs = await W.getByRole('link', {name: 'Cancel', exact: true}).count() ? 'a link' : await W.getByRole('button', {name: 'Cancel', exact: true}).count() ? 'a button' : 'not there';
                    o.spinners = await W.locator('.pkp_spinner, .pkpSpinner').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => { const b = e.getBoundingClientRect(), p = e.parentElement; return {visible: getComputedStyle(e).visibility, x: Math.round(b.x), y: Math.round(b.y), beside: p.innerText.replace(/\s+/g, ' ').trim().slice(0, 60)}; }));
                    await sleep(12_000); o.after12s = {notices: await noticesNow(page), window: await readWindow(win(page)).catch(() => null)};
                    await (exit === 'Cancel' ? W.getByText('Cancel', {exact: true}).first().click({timeout: 5000}) : exit === 'Close' ? W.getByRole('button', {name: 'Close', exact: true}).first().click({timeout: 5000}) : exit === 'Escape' ? page.keyboard.press('Escape') : list(page, L, where[w])).catch((e) => { o.cannot = flat(e.message, 120); });
                    await sleep(1000); o.exit = {way: exit, open: await win(page).count() > 0, row: find(await G.readGrid(page), ID(k))};
                    if (k === 'xtick') { // the row that is still there, pressed
                        const d0 = ev.dialogs.length, f0 = L.log.mark(); await (await control(page, ID(k), 'upgrade')).click(); await sleep(2500); await idle(page).catch(() => {}); const s = await B.snap(page, 'stale-row-upgrade'); o.staleUpgrade = {dialogs: ev.dialogs.slice(d0), window: flat(s.text && s.text.dialog, 200), notices: s.notices, log: brief(L.log.since(f0), 4)}; await page.keyboard.press('Escape'); await sleep(600);
                    }
                    if (k === 'xsite') { const d0 = ev.dialogs.length; const r = await G.pressBox(page, ID(k)).catch((e) => ({error: flat(e.message, 120)})); o.staleUntick = {dialogs: ev.dialogs.slice(d0), window: r.window && r.window.text, toast: r.toast && r.toast.map((t) => t.text), after: r.after, left: r.errorWindow, traffic: r.traffic, error: r.error}; await B.snap(page, 'stale-row-untick'); await page.keyboard.press('Escape'); }
                }
                if (k === 'db') o.managerPageStillOpen = find(await G.readGrid(mgr.page), ID(k));
                o.lists = await lists(X, page, [k], C); o.server = X.server(k);
                if (k === 'db' || k === 'xtick') o.pagesChanged = differ(base, await pages(X, out.page, page, {...C, item: aitem}));
            });
            await B.step('all-gone', async (o) => { o.lists = await lists(X, page, keys, C); await B.snap(page, 'all-gone'); o.pagesChanged = differ(base, await pages(X, out.page, page, {...C, item: aitem})); await list(mgr.page, L, A); o.manager = find(await G.readGrid(mgr.page), ID('db')); });
        } finally { await X.done(ev); }
    },

    async recover(app) {
        const X = await set(app, ['a', 'b']), {L, B} = X, {a: A, b: BJ} = L.S, {page, ev} = await B.open('admin'), C = {A, B: BJ};
        const cases = [ // key, ticked in A ('site': on the site's list), index.php, the list the upload is made from, the version uploaded, the step that failed
            ['oldrel', true, false, A, V1, 'db'], ['newtick', true, false, A, V2, 'db'], ['newindex', true, true, A, V2, 'db'], ['newplain', false, false, A, V2, 'db'],
            ['newsite', true, false, 'site', V2, 'db'], ['newother', true, false, BJ, V2, 'db'], ['newwiz', true, false, `wizard:${A}`, V2, 'db'], ['php', true, false, A, V2, 'extra'], ['phpold', true, false, A, V1, 'extra'], ['stsite', 'site', false, 'site', V2, 'db'], ['stjournal', 'site', false, A, V2, 'db']];
        try {
            for (const [k, tick, index, from, version, step] of cases) await B.step(k, async (o) => { // one at a time: every upload runs the steps of all the plugins that are there
                o.put = await put(X, page, tick === 'site' ? 'site' : A, k, {install: 'old', index}, !!tick); await sleep(3500);
                const file = X.pk(k, V2, {install: 'new', upgrade: [step], index}), u = await upgrade(X, page, A, k, file, {stay: true}); o.failed = [u.answer.slice(0, 4), u.notices, u.server]; await sleep(3500);
                await list(page, L, from); o.rowGone = find(await G.readGrid(page), ID(k)); const m = X.lines().length, r = await upload(page, L, version === V1 ? X.pk(k, V1, {install: 'old', index}) : file, {id: ID(k)}); o.notices = r.notices.map((n) => n.text); o.rowAtOnce = r.row; o.log = r.log; o.ran = X.ran(m, k); o.server = X.server(k); await B.snap(page, `${k}-uploaded`);
                await sleep(3500); o.lists = await lists(X, page, [k], C); await list(page, L, A); o.text = X.release(await descOf(page, ID(k)));
                const box = await G.pressBox(page, ID(k)); o.boxWorks = [box.after, box.toast.map((t) => t.text)];
            });
            await B.step('second-try', async (o) => { const k = 'again'; o.put = await put(X, page, A, k, {install: 'old'}, true); await sleep(3500); await upgrade(X, page, A, k, X.pk(k, V2, {install: 'new', upgrade: ['db']}), {stay: true}); await sleep(3500); await list(page, L, A); await upload(page, L, X.pk(k, V1, {install: 'old'}), {id: ID(k)}); await sleep(3500); Object.assign(o, await upgrade(X, page, A, k, X.pk(k, V3, {install: 'old', upgrade: ['ranges']}))); });
        } finally { await X.done(ev); }
    },

    async used(app) {
        const X = await set(app, ['a', 'b', 'c'], {item: true}), {L, B} = X, S = L.S, {page, ev} = await B.open('admin'), out = await B.open();
        const kinds = {thless: ['a', {cat: 'themes', less: '#a00001'}], thown: ['b', {cat: 'themes', own: true, app: app.name, appRoot: L.root}], block: ['c', {cat: 'blocks'}]};
        const see = async (J) => { const o = {}; for (const [n, u] of [['home', `/index.php/${S[J]}`], ['about', `/index.php/${S[J]}/about`], ['item', S[`${J}item`]], ['login', `/index.php/${S[J]}/login`]]) { const f = L.log.mark(), r = await out.page.goto(L.app.url(u)).catch((e) => ({status: () => flat(e.message, 80)})); await sleep(300); const d = await out.page.evaluate(() => ({chars: document.body ? document.body.innerText.trim().length : 0, sheets: document.querySelectorAll('link[rel=stylesheet]').length, own: !!document.querySelector('.k4own'), block: (document.querySelector('.k4block') || {}).innerText || null, border: getComputedStyle(document.body).borderTopWidth, font: getComputedStyle(document.body).fontFamily.split(',')[0]})).catch((e) => ({error: flat(e.message, 80)})); o[n] = {status: r && r.status(), ...d, log: news(L, f).slice(0, 2).map((l) => l.slice(0, 300))}; } return o; };
        try {
            for (const [k, [J, spec]] of Object.entries(kinds)) await B.step(k, async (o) => {
                const A = S[J]; o.put = await put(X, page, A, k, {install: 'old', ...spec}, true);
                if (spec.cat === 'themes') o.chosen = (await appearance(page, L, A, {choose: `K4 ${P(k)} plugin`, save: true})).after;
                else { await page.goto(L.app.url(`/index.php/${A}/management/settings/website`)); await idle(page); await page.locator('#appearance-button').first().click(); await idle(page); await page.locator('#appearance-setup-button').first().click(); await idle(page); await sleep(500); const box = page.locator(`input[name="sidebar"][value="${ID(k)}"]`); o.offered = await box.count(); await box.setChecked(true, {force: true}); const a = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).then((r) => r.status()).catch(() => 'nothing sent'); await page.getByRole('button', {name: 'Save', exact: true}).filter({visible: true}).last().click(); o.saved = await a; }
                o.before = await see(J); await B.snap(out.page, `${k}-before`); await sleep(2500);
                const u = await upgrade(X, page, A, k, X.pk(k, V2, {...spec, install: 'old', upgrade: ['db']}), {cat: spec.cat, stay: true, snap: k}); o.upgrade = [u.notices, u.rowNow, u.server];
                await sleep(2500); o.after = await see(J); await out.page.goto(L.app.url(`/index.php/${A}`)); await B.snap(out.page, `${k}-after`);
                if (spec.cat === 'themes') o.themeTab = await appearance(page, L, A).then((x) => x.before); await B.snap(page, `${k}-tab`);
                await list(page, L, A); const r = await upload(page, L, X.pk(k, V1, {install: 'old', ...spec}), {id: ID(k)}); o.back = [r.notices.map((n) => n.text), r.row]; await sleep(3500); o.restored = await see(J);
            });
        } finally { await X.done(ev); }
    },

    async theme(app) {
        const X = await set(app, ['a', 'b', 'c'], {item: true}), {L, B} = X, {a: A, b: BJ, c: CJ, aitem} = L.S, k = 'th', id = ID(k), name = `K4 ${P(k)} plugin`, {page, ev} = await B.open('admin'), out = await B.open(), rd = await B.open(`${A}rd`, A), mgr = await B.open(`${A}mgr`, A), mB = await B.open(`${BJ}mgr`, BJ);
        const C = {[V1]: '#a00001', [V2]: '#00a002', [V3]: '#0000a3', '1.0.3.0': '#a0a004', '1.0.4.0': '#a000a5', '1.0.5.0': '#00a0a6'}, rgb = (h) => `rgb(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ')})`, of = (c) => (Object.entries(C).find(([, h]) => rgb(h) === c) || [c])[0];
        const pk = (v) => X.pk(k, v, {cat: 'themes', less: C[v], css: C[v]});
        const paint = async () => { // "<less version>/<css version>" per page and reader
            const o = {}, fresh = await B.open();
            for (const [n, pg, u] of [['home', out.page, `/index.php/${A}`], ['about', out.page, `/index.php/${A}/about`], ['item', out.page, aitem], ['search', out.page, `/index.php/${A}/search`], ['login', out.page, `/index.php/${A}/login`], ['lost password', out.page, `/index.php/${A}/login/lostPassword`], ...(app.name === 'ojs' ? [['archive', out.page, `/index.php/${A}/issue/archive`], ['issue', out.page, `/index.php/${A}/issue/current`]] : []), ['home, first visit', fresh.page, `/index.php/${A}`], ['home, Reader', rd.page, `/index.php/${A}`], ['item, Reader', rd.page, aitem], ['home, Journal Manager', mgr.page, `/index.php/${A}`], ['home, Site Administrator', page, `/index.php/${A}`], ['other journal', out.page, `/index.php/${BJ}`], ['site', out.page, '/index.php/index']]) {
                const r = await pg.goto(L.app.url(u)); await sleep(250); const d = await pg.evaluate(() => { const s = getComputedStyle(document.body); return [s.borderTopWidth, s.borderTopColor, s.borderBottomWidth, s.borderBottomColor]; }); o[n] = `${r.status() === 200 ? '' : `${r.status()} `}less ${d[0] === '9px' ? of(d[1]) : 'none'}, css ${d[2] === '7px' ? of(d[3]) : 'none'}`;
            }
            await fresh.close(); return Object.values(o).every((x) => x === o.home) ? {everywhere: o.home} : o;
        };
        const up = (v) => B.step(`upgraded-${v}`, async (o) => { await sleep(2500); const u = await upgrade(X, page, A, k, pk(v), {cat: 'themes', snap: `upgraded-${v}`}); o.notices = u.notices; o.text = [u.rowTextNow, u.rowTextReload, u.rowTextLater]; o.row = u.rowLater || u.rowReload; o.paint = await paint(); await out.page.goto(L.app.url(`/index.php/${A}`)); await B.snap(out.page, `home-${v}`); });
        const siteTheme = async (label) => { await page.goto('about:blank'); await page.goto(L.app.url('/index.php/index/en/admin/settings')); await idle(page); await page.locator('#appearance-button').first().click(); await idle(page); const sel = page.locator('select[id*="themePluginPath"]').first(); await sel.waitFor({timeout: T}); if (label) await sel.selectOption({label}); const a = page.waitForResponse((r) => /\/site\/theme/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).then((r) => r.status()).catch(() => 'nothing sent'); await page.locator('form').filter({has: sel}).first().getByRole('button', {name: 'Save', exact: true}).click(); return a; };
        try {
            await B.step('in-use', async (o) => { o.put = await put(X, page, A, k, {cat: 'themes', less: C[V1], css: C[V1]}, true); await list(mB.page, L, BJ); o.tickB = (await G.pressBox(mB.page, id)).after; o.a = (await appearance(mgr.page, L, A, {choose: name, save: true})).answer.slice(0, 4); o.b = (await appearance(mB.page, L, BJ, {choose: name, save: true})).answer.slice(0, 4); await list(page, L, 'site'); o.tickSite = (await G.pressBox(page, id)).after; o.site = await siteTheme(name); o.paint = await paint(); });
            await up(V2);
            await B.step('wait', async (o) => { await sleep(20_000); o.paint = await paint(); });
            await B.step('data-caches-deleted', async (o) => { await page.goto(L.app.url('/index.php/index/en/admin')); await idle(page); const l = page.getByText('Delete Data Caches', {exact: true}).first(); o.link = await l.count(); if (o.link) { await l.click(); await sleep(2000); await idle(page).catch(() => {}); } o.paint = await paint(); });
            await B.step('template-cache-deleted', async (o) => { const d0 = ev.dialogs.length; await clearTemplateCache(page, L); o.asked = ev.dialogs.slice(d0); await B.snap(page, 'template-cache-deleted'); o.paint = await paint(); });
            await up(V3);
            await B.step('saved-in-a', async (o) => { const s = await appearance(mgr.page, L, A, {save: true}); o.save = [s.before.chosen, s.answer.slice(0, 4), s.foot]; await B.snap(mgr.page, 'saved-in-a'); o.paint = await paint(); });
            await up('1.0.3.0');
            await B.step('saved-in-b', async (o) => { o.save = (await appearance(mB.page, L, BJ, {save: true})).answer.slice(0, 4); o.paint = await paint(); });
            await up('1.0.4.0');
            await B.step('saved-in-a-journal-without-it', async (o) => { o.save = (await appearance(page, L, CJ, {save: true})).answer.slice(0, 4); o.paint = await paint(); });
            await up('1.0.5.0');
            await B.step('saved-on-site', async (o) => { o.save = await siteTheme(); o.paint = await paint(); });
            await B.step('default-off', async (o) => { // OJS1: "Default Theme" switched off while journal C uses it
                const see = async () => { const f = L.log.mark(), r = await out.page.goto(L.app.url(`/index.php/${CJ}`)); await sleep(300); return {status: r.status(), ...(await out.page.evaluate(() => ({chars: document.body.innerText.trim().length, head: document.body.innerText.replace(/\s+/g, ' ').trim().slice(0, 160)}))), log: news(L, f).slice(0, 2)}; };
                o.before = await see(); await list(page, L, CJ); const r = await G.pressBox(page, 'defaultthemeplugin'); o.off = [r.after, r.toast.map((t) => t.text)]; o.after = await see(); await B.snap(out.page, 'default-off'); });
        } finally { await X.done(ev); }
    },

    async cli(app) {
        const X = await set(app, ['a', 'b']), {L, B} = X, {a: A, b: BJ} = L.S, {page, ev} = await B.open('admin'), tool = 'lib/pkp/tools/installPluginVersion.php';
        const run = (f) => { const r = spawnSync('php', [tool, f], {cwd: L.root, encoding: 'utf8', timeout: 120_000, env: {...process.env, PKP_CONFIG_FILE: L.app.configFile}}), t = `${r.stdout}\n${r.stderr}`.split('\n').filter((l) => l.trim() && !/^(#\d|Stack trace|PHP Stack)/.test(l.trim())).map((l) => flat(l.split(L.root).join(''), 260)); return {exit: r.status, says: t.slice(0, 4)}; };
        const rel = (t, p) => sql(L.app, `SELECT major||'.'||minor||'.'||revision||'.'||build||' current='||current FROM versions WHERE product_type='plugins.${t}' AND product='${p}' ORDER BY major, minor, revision, build`).split('\n').filter(Boolean);
        const has = (p) => fs.existsSync(path.join(L.root, 'plugins', p, 'version.xml'));
        try {
            await B.step('by-hand', async (o) => {
                for (const [k, tick, index] of [['hand', true, false], ['handoff', false, false], ['handidx', false, true]]) { await put(X, page, A, k, {install: 'old', index}, tick); await sleep(3500); PKG.place(L.root, {product: P(k), version: V2, install: 'new', index, upgrade: ['ranges', 'made'], marker: outFile('marker-cli.jsonl')}); await sleep(2500);
                    await list(page, L, A); const textBefore = X.release(await descOf(page, ID(k))), versionsBefore = X.server(k).versions, m = X.lines().length, r = run(`plugins/generic/${P(k)}/version.xml`); await sleep(2500); await list(page, L, A); o[k] = {textBefore, versionsBefore, ...r, server: X.server(k), ran: X.ran(m, k), text: X.release(await descOf(page, ID(k))), row: find(await G.readGrid(page), ID(k))}; await B.snap(page, `by-hand-${k}`); }
            });
            await B.step('shipped', async (o) => { // the tool on every plugin the application ships, each as it stands
                await list(page, L, A); const g0 = rowsOf(await G.readGrid(page)).map((r) => `${r.id} ${say(r)}`); o.rows = g0.length; o.ends = []; o.fails = {};
                for (const t of fs.readdirSync(path.join(L.root, 'plugins'))) for (const p of fs.readdirSync(path.join(L.root, 'plugins', t)).filter((x) => has(`${t}/${x}`) && !x.startsWith('k4'))) { const b = rel(t, p), r = run(`plugins/${t}/${p}/version.xml`); if (r.exit === 0) o.ends.push(`${t}/${p}${r.says.length ? `: ${r.says.join(' | ').slice(0, 200)}` : ''}`); else o.fails[`${t}/${p}`] = {...r, versions: [b, rel(t, p)]}; }
                await list(page, L, A); const g1 = rowsOf(await G.readGrid(page)).map((r) => `${r.id} ${say(r)}`); o.rowsChanged = [g0.filter((x) => !g1.includes(x)), g1.filter((x) => !g0.includes(x))]; await B.snap(page, 'shipped'); await list(page, L, 'site'); await B.snap(page, 'shipped-site'); });
            await B.step('update-of-one-that-fails', async (o) => { // a newer version of it put in place by hand: what the tool has recorded when it stops
                for (const [t, p] of [['metadata', 'dc11'], ...(app.name === 'ops' ? [['generic', 'crossref']] : [['reports', 'reviewReport']])]) { const f = path.join(L.root, 'plugins', t, p, 'version.xml'), x = fs.readFileSync(f, 'utf8'), newer = x.replace(/<release>(\d+\.\d+)\.\d+\.\d+/, '<release>$1.77.0'); fs.unlinkSync(f); fs.writeFileSync(f, newer); const b = rel(t, p), r = run(`plugins/${t}/${p}/version.xml`); await list(page, L, A); const g = rowsOf(await G.readGrid(page)).filter((z) => new RegExp(p, 'i').test(z.id) || (p === 'dc11' && /dc11|Dublin Core 1.1/i.test(z.id + z.name))); o[`${t}/${p}`] = {...r, before: b, after: rel(t, p), rows: g.map((z) => `${z.name}: ${say(z)}`)}; } });
            await B.step('usage', async () => { const o = {none: spawnSync('php', [tool], {cwd: L.root, encoding: 'utf8', env: {...process.env, PKP_CONFIG_FILE: L.app.configFile}}), missing: null}; return {exit: o.none.status, says: flat(o.none.stdout, 200)}; });
        } finally { await X.done(ev); }
    },

    async never(app) { return compiled(app, 'opcache.validate_timestamps=0', true); },
    async nocache(app) { return compiled(app, 'opcache.enable=0', false); },

    async norole(app) {
        const X = await set(app, ['a']), {L, B} = X, {a: A} = L.S, {page, ev} = await B.open('admin');
        try {
            await B.step('installed', async (o) => { for (const k of ['nw', 'ns', 'nj', 'nx']) o[k] = await put(X, page, A, k, {install: 'old'}, k === 'nw'); });
            await B.step('role-ended', () => { const q = `user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = ${L.ctxId(A)})`; sql(L.app, `delete from user_user_groups where ${q}`); return sql(L.app, `select count(*) from user_user_groups where ${q}`); });
            for (const [k, w] of [['nw', `wizard:${A}`], ['ns', 'site'], ['nj', A]]) await B.step(k, async (o) => { const r = await list(page, L, w); await B.snap(page, `${k}-list`); if (r.pluginsTab === false) return {...r, url: page.url().replace(L.app.baseURL, ''), text: flat(await page.locator('main, body').first().innerText(), 200)}; o.links = await rowNames(page, ID(k)); const d0 = ev.dialogs.length; Object.assign(o, await upgrade(X, page, w, k, X.pk(k, V2, {install: 'new', upgrade: ['ranges']}), {snap: k})); o.dialogs = ev.dialogs.slice(d0); });
            await B.step('nx-refused', async (o) => { const w = `wizard:${A}`; await list(page, L, w); Object.assign(o, await upgrade(X, page, w, 'nx', X.pk('nx', V1), {snap: 'nx'})); });
        } finally { await X.done(ev); }
    },
};

/** An installation whose PHP treats its compiled copies as `ini` says; an upgrade; then, when asked, the same installation under a fresh PHP process. */
async function compiled(app, ini, restart) {
    const d = outFile(`ini-${PART}.d`); fs.mkdirSync(d, {recursive: true}); fs.writeFileSync(path.join(d, 'zz-k4.ini'), `${ini}\n`);
    process.env.PHP_INI_SCAN_DIR = `:${d}`; let X; try { X = await set(app, ['a']); } finally { delete process.env.PHP_INI_SCAN_DIR; }
    const {L, B} = X, {a: A} = L.S, {page, ev} = await B.open('admin');
    try {
        B.F.ini = ini;
        await B.step('upgrade', async (o) => { await put(X, page, A, 'oc', {install: 'old'}, true); await sleep(3500); Object.assign(o, await upgrade(X, page, A, 'oc', X.pk('oc', V2, {install: 'new', upgrade: ['ranges']}), {snap: 'upgraded'})); await sleep(15_000); await list(page, L, A); o.after20s = X.release(await descOf(page, ID('oc'))); await B.snap(page, 'after-20s'); });
        if (restart) await B.step('fresh-process', async (o) => { const own = await ownServer(L.app, {}), L2 = {...L, app: {...own.app, root: L.root}}, b = await kit.launch(L2.app); try { await kit.signIn(b.page, 'admin', {contextPath: A}); await list(b.page, L2, A); o.text = X.release(await descOf(b.page, ID('oc'))); await B.snap(b.page, 'fresh-process'); } finally { await b.close(); own.close(); } });
    } finally { await X.done(ev); }
}

forEachApp(async (app) => {
    if (!parts[PART]) throw new Error(`no PART "${PART}"`);
    try { await parts[PART](app); } catch (e) { console.log(`[k4 ${app.name}] PART ${PART} STOPPED: ${flat(e.stack || e.message, 1200)}`); process.exitCode = 1; }
});
