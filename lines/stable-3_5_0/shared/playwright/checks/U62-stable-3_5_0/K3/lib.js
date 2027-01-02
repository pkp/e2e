// Helpers of k3.js beside this (U62 on stable-3_5_0, claim check, chunk K3). Requiring this file runs nothing.
const fs = require('fs');
const path = require('path');
const {spawn, execFileSync} = require('child_process');
const kit = require('../../../probe');
const G = require('../../../../../../../shared/playwright/checks/U62/K1/grid');

const {launch, signIn, screen, shot, record, idle, sql, ownServer, outFile, outDir} = kit;
const {sleep, flat, rel} = G;
const T = 30_000;
const ROOT = path.resolve(__dirname, '../../../../../../..');
const CTX = {ojs: ['journals', 'journal_id', 'journal_settings'], omp: ['presses', 'press_id', 'press_settings'], ops: ['servers', 'server_id', 'server_settings']};

const takeLock = (name) => new Promise((resolve, reject) => {
    const h = spawn('bin/app-lock.sh', ['shared', name, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) resolve(() => new Promise((done) => { h.on('exit', () => done()); h.stdin.end(); })); });
});

/**
 * An installation of the part's own on a copy of the application's folder: the checkout's files hard-linked (a deletion unlinks, an
 * upload writes new files, so the checkout is never touched), `cache` and `public` of its own, without the scratch plugins other
 * agents have in the checkout at that moment. Seeds on the fleet, copies, gives the app's shared lock up, starts the server.
 */
async function lab(fleet, part, seed, config = []) {
    const root = outFile(`app-${part}.d`), src = path.resolve(fleet.root);
    const wipe = () => { try { execFileSync('bash', ['-c', 'chmod -R u+w "$0"/plugins 2>/dev/null; rm -rf "$0"', root]); } catch { /* gone */ } };
    wipe(); process.on('exit', wipe);
    const give = await takeLock(fleet.name);
    let S, own;
    try {
        S = await seed(fleet.api);
        execFileSync('bash', ['-c', 'mkdir -p "$1/cache" && cd "$0" && find . -mindepth 1 -maxdepth 1 ! -name node_modules ! -name .git ! -name cache ! -name "public*" -exec cp -al {} "$1"/ \\; && cp -r public "$1"/ && mkdir -p "$1"/cache/t_compile "$1"/cache/t_cache "$1"/cache/_db', src, root]);
        for (const l of execFileSync('git', ['-C', src, 'status', '--porcelain', '--', 'plugins'], {encoding: 'utf8'}).split('\n')) if (l.startsWith('?? ')) fs.rmSync(path.join(root, l.slice(3)), {recursive: true, force: true});
        own = await ownServer({...fleet, root}, {config});
    } finally { await give(); }
    const app = {...own.app, root};
    const ctxId = (p) => sql(app, `SELECT ${CTX[app.name][1]} FROM ${CTX[app.name][0]} WHERE path='${p}'`);
    const db = (product) => ({
        versions: sql(app, `SELECT product_type||' '||major||'.'||minor||'.'||revision||'.'||build||' current='||current FROM versions WHERE product='${product}' ORDER BY version_id`).split('\n').filter(Boolean),
        folder: ['generic', 'themes', 'blocks', 'reports', 'paymethod', 'oaiMetadataFormats'].filter((c) => fs.existsSync(path.join(root, 'plugins', c, product))),
        table: sql(app, `SELECT coalesce(to_regclass('${product}_t')::text,'')`) || null,
    });
    const core = () => sql(app, "SELECT major||'.'||minor||'.'||revision||'.'||build FROM versions WHERE product_type='core' AND current=1");
    return {app, root, S, own, ctxId, db, core, log: logOf(own.logFile), close: () => { own.close(); wipe(); }};
}

/** What the server wrote, without its request lines and without the Plugin Gallery's own failure (A1, the test installs' dead proxy). */
function logOf(file) {
    const mark = () => (fs.existsSync(file) ? fs.statSync(file).size : 0);
    const GALLERY = /pkp\.sfu\.ca|DOMDocument::loadXML|PluginGalleryDAO|PluginGalleryGridHandler|plugin-gallery-grid/;
    const since = (from) => {
        if (!fs.existsSync(file)) return [];
        const out = []; let galleryTrace = false;
        for (const l of fs.readFileSync(file).subarray(from).toString('utf8').split('\n')) {
            if (!l.trim() || /:\d+ (Accepted|Closing)$/.test(l) || /\[(1|2|3|4)\d\d\]: /.test(l) || /Development Server/.test(l)) continue;
            if (GALLERY.test(l)) { galleryTrace = true; continue; }
            if (/^(\[[^\]]+\] )?(Stack trace:|#\d+ |\s*thrown in)/.test(l)) { if (!galleryTrace) out.push(flat(l, 220)); continue; }
            galleryTrace = false; out.push(flat(l.replace(/^(\[\d+\] )?\[[^\]]*\] /, ''), 420));
        }
        return out;
    };
    return {file, mark, since};
}
const brief = (lines, n = 12) => (lines.length > n ? [...lines.slice(0, n), `… ${lines.length} lines`] : lines);

/** One part's recorder: facts that are written as they come, steps that never throw, browsers that list what they saw. */
function bench(part, L) {
    const F = {}, browsers = [];
    const snap = async (page, name) => { const s = await screen(page).catch((e) => ({url: page.url(), error: flat(e.message, 200), notices: []})); record(`${part}-${name}`, s); await shot(page, `${part}-${name}`, {viewport: true}).catch(() => {}); return s; };
    const step = async (name, fn) => {
        const t0 = Date.now(), o = {};
        try { const r = await fn(o); F[name] = r === undefined ? o : r; } catch (e) { F[name] = {...o, FAILED: flat(e.stack || e.message, 900)}; for (const b of browsers) await snap(b.page, `failed-${name}`).catch(() => {}); }
        record(`facts-${part}`, F);
        console.log(`[k3] ${L.app.name} ${part} ${name} ${Math.round((Date.now() - t0) / 1000)} s${F[name] && F[name].FAILED ? ` FAILED ${F[name].FAILED.slice(0, 200)}` : ''}`);
        return F[name];
    };
    const open = async (who, ctx) => {
        const b = await launch(L.app); browsers.push(b);
        const ev = {dialogs: [], bad: []};
        b.page.on('dialog', (d) => { ev.dialogs.push(`${d.type()}: ${flat(d.message(), 200)}`); d.accept().catch(() => {}); });
        b.page.on('response', (r) => { if (r.status() >= 400 && !/plugin-gallery-grid/.test(r.url())) ev.bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).replace(/csrfToken=[^&]+/, '').slice(0, 160)}`); });
        const B = {page: b.page, ev, as: async (u, c) => { await signIn(b.page, u, c ? {contextPath: c} : {}); await idle(b.page).catch(() => {}); }, close: async () => { browsers.splice(browsers.indexOf(b), 1); await b.close(); }};
        if (who) await B.as(who, ctx);
        return B;
    };
    return {F, snap, step, open, closeAll: async () => { for (const b of [...browsers]) await b.close().catch(() => {}); }};
}

// ---- the three lists --------------------------------------------------------------------------------------------------
const grid = (page) => page.locator(G.GRID).first();
const settle = async (page) => { await grid(page).locator('tr.gridRow').first().waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(300); };
/** list(page, L, 'site' | 'wizard:<path>' | '<path>'): open the screen afresh and press "Plugins". */
async function list(page, L, where, locale = '') {
    const [kind, p] = where.includes(':') ? where.split(':') : [where === 'site' ? 'site' : 'website', where];
    const u = {site: `/index.php/index/${locale || 'en'}/admin/settings`, wizard: `/index.php/index/en/admin/wizard/${kind === 'wizard' ? L.ctxId(p) : ''}`, website: `/index.php/${p}${locale ? `/${locale}` : ''}/management/settings/website`}[kind];
    const r = await page.goto(L.app.url(u)); await idle(page).catch(() => {});
    const tab = page.locator('#plugins-button').first();
    if (!(await tab.count())) return {status: r && r.status(), pluginsTab: false};
    await tab.click(); await settle(page);
    return {status: r && r.status()};
}
const rowsOf = (g) => (g && g.found ? g.cats.flatMap((c) => c.rows.map((r) => ({...r, cat: c.heading.replace(/ \(.*$/, '')}))) : []);
const say = (r) => (r ? `${r.cat}: ${r.checked ? 'ticked' : 'unticked'}${r.disabled ? ', locked' : ''}` : 'not listed');
const find = (g, id) => { const r = rowsOf(g).find((x) => x.id === id); return say(r); };
const descOf = (page, id) => G.rowLoc(page, id).locator('td').nth(1).innerText({timeout: 2000}).then((x) => flat(x, 120)).catch(() => null);

/** Every notice shown in the next `ms`, or until one has shown and a second has passed: text, colour, place. */
async function notices(page, ms = 9000, seen = []) {
    const out = [], end = Date.now() + ms; let first = 0;
    while (Date.now() < end && !(first && Date.now() - first > 1000)) {
        for (const n of await page.locator('.pkpNotification:visible').evaluateAll((els) => els.map((e) => { const b = e.getBoundingClientRect(); return {text: e.innerText.replace(/×|Close|Fermer/g, '').replace(/\s+/g, ' ').trim(), kind: (e.className.match(/--(\w+)/) || [])[1], colour: getComputedStyle(e).borderLeftColor + ' on ' + getComputedStyle(e).backgroundColor, top: Math.round(b.top), fromRight: Math.round(window.innerWidth - b.right)}; })).catch(() => [])) {
            if (seen.includes(n.text) || out.some((x) => x.text === n.text)) continue;
            out.push(n); first = first || Date.now();
        }
        await sleep(100);
    }
    return out;
}
const noticesNow = (page) => page.locator('.pkpNotification:visible').evaluateAll((els) => els.map((e) => e.innerText.replace(/×|Close|Fermer/g, '').replace(/\s+/g, ' ').trim())).catch(() => []);
/** Let the notices on screen go, so that the next one is the next action's. */
const quiet = async (page) => { for (let i = 0; i < 40 && await page.locator('.pkpNotification:visible').count(); i++) await sleep(250); };

const win = (page) => page.locator('[role="dialog"]:visible').filter({has: page.locator('input[name="temporaryFileId"]')}).last();
async function control(page, id, which) { // a row's "Delete" or "Upgrade", its arrow pressed first when closed
    const r = G.rowLoc(page, id); await r.waitFor({timeout: T});
    const a = r.locator('a.show_extras').first(); if (await a.count()) { await a.click(); await sleep(400); }
    return r.locator('xpath=following-sibling::tr[1]').locator(`a[id*="-${which}-button"]`).first();
}
async function openWindow(page, rowId) {
    await quiet(page);
    if (rowId) await (await control(page, rowId, 'upgrade')).click(); else await grid(page).locator('.header .actions a[id*="-upload-button"]').first().click();
    const w = win(page); await w.waitFor({timeout: T}); await w.locator('input[type=file]').first().waitFor({state: 'attached', timeout: T}); await idle(page).catch(() => {}); await sleep(300);
    return w;
}
const readWindow = (w) => w.evaluate((d) => {
    const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null), vis = (e) => !!(e && e.getClientRects().length), f = d.querySelector('form'), y = (e) => (e ? Math.round(e.getBoundingClientRect().top) : null);
    const star = d.querySelector('.formRequired'), save = [...d.querySelectorAll('button')].find((b) => /^(Save|Enregistrer)$/.test(t(b)));
    return {heading: t(d.querySelector('h1, h2')), lines: [...f.querySelectorAll('p')].filter(vis).map(t), linesRaw: [...f.querySelectorAll('p')].filter(vis).map((p) => p.textContent), label: t(f.querySelector('.label, legend, label')), box: t(d.querySelector('#plupload')), below: t(star), belowSave: star && save ? y(star) > y(save) : null, controls: [...f.querySelectorAll('a, button')].filter(vis).map((e) => `${e.tagName.toLowerCase()} ${t(e)}${e.disabled ? ' (greyed)' : ''}`), chosen: (d.querySelector('input[name=temporaryFileId]') || {}).value || '', spinner: [...d.querySelectorAll('.pkp_spinner, .pkpSpinner')].filter(vis).length};
});
/** Put a file through the window's file field and wait for the upload's answer. */
async function choose(page, w, file) {
    const a = page.waitForResponse((r) => /upload-plugin-file/.test(r.url()), {timeout: 25_000}).then(async (r) => `${r.status()} ${flat(await r.text(), 160)}`).catch(() => 'no answer in 25 s');
    await w.locator('input[type=file]').first().setInputFiles(file);
    const answer = await a; await sleep(500);
    return {answer, box: flat(await w.locator('#plupload').innerText().catch(() => null), 200)};
}
async function pressSave(page, w) {
    const o = {}, seen = await noticesNow(page);
    const a = page.waitForResponse((r) => /save-upload-plugin/.test(r.url()), {timeout: 40_000}).then(async (r) => `${r.status()} ${flat(await r.text().catch(() => ''), 160)}`).catch(() => 'no answer');
    await w.getByRole('button', {name: /^(Save|Enregistrer)$/}).click();
    o.notices = await notices(page, 9000, seen); o.answer = await a; await idle(page).catch(() => {}); await sleep(400);
    o.windowOpen = await win(page).count() > 0;
    if (o.windowOpen) o.window = await readWindow(win(page)).catch(() => null);
    return o;
}
/** "Upload A New Plugin" (or the row's "Upgrade"), the file, "Save"; what showed, what the list gained, what the server holds and logged. */
async function upload(page, L, file, {product, id, rowId} = {}) {
    const from = L.log.mark(), before = rowsOf(await G.readGrid(page)), o = {file: path.basename(file)};
    const w = await openWindow(page, rowId); Object.assign(o, await choose(page, w, file)); Object.assign(o, await pressSave(page, w));
    if (o.windowOpen) { await win(page).getByRole('button', {name: 'Close', exact: true}).first().click({timeout: 5000}).catch(() => {}); await sleep(900); }
    const after = rowsOf(await G.readGrid(page));
    o.added = after.filter((r) => !before.some((b) => b.id === r.id)).map((r) => `${r.id} ${say(r)}`); o.gone = before.filter((r) => !after.some((b) => b.id === r.id)).map((r) => r.id);
    if (id) o.row = say(after.find((r) => r.id === id));
    if (product) o.server = L.db(product);
    o.log = brief(L.log.since(from));
    return o;
}
/** A row's "Delete"; the window; then "OK", "Cancel", "Close" or "Escape". */
async function del(page, L, id, {answer = 'OK', product, wait = 0, name, S} = {}) {
    await quiet(page);
    const o = {}, link = await control(page, id, 'delete'); o.link = flat(await link.innerText(), 40); await link.click();
    const w = page.locator('[role="dialog"]:visible').last(); await w.waitFor({timeout: T}); await sleep(300);
    o.window = {heading: flat(await w.locator('h1, h2, [id*="title"]').first().innerText().catch(() => null), 60), text: flat(await w.innerText(), 300), buttons: await w.locator('button').evaluateAll((bs) => bs.map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim()))};
    if (name && S) await S(page, name);
    if (wait) { const n = []; const on = (r) => n.push(`${r.method()} ${rel(r.url())}`); page.on('request', on); await sleep(wait * 1000); page.off('request', on); o.waited = wait; o.requestsMeanwhile = n; }
    const from = L.log.mark(), seen = await noticesNow(page);
    const sent = []; const on = (r) => { if (/delete-plugin/.test(r.url())) r.text().then((t) => sent.push(`${r.request().method()} ${r.status()} ${flat(t, 120)}`)).catch(() => sent.push(String(r.status()))); }; page.on('response', on);
    if (answer === 'Escape') await page.keyboard.press('Escape'); else if (answer === 'OK') await w.locator('button').filter({hasText: /^\s*OK\s*$/}).first().click(); else await w.getByRole('button', {name: answer, exact: true}).first().click({timeout: 5000}).catch((e) => { o.noSuchButton = flat(e.message, 80); });
    o.notices = await notices(page, answer === 'OK' ? 9000 : 1500, seen); await idle(page).catch(() => {}); await sleep(900);
    page.off('response', on); o.sent = sent; o.windowOpen = await page.locator('[role="dialog"]:visible').count() > 0;
    if (o.windowOpen) { await page.keyboard.press('Escape'); await sleep(500); }
    o.rowAtOnce = find(await G.readGrid(page), id);
    if (product) o.server = L.db(product);
    o.log = brief(L.log.since(from));
    if (name && S) await S(page, `${name}-after`);
    return o;
}

/** What a public page shows a visitor: its answer, its size, its style sheets, whether anything is on it. */
async function visit(page, L, p) {
    const from = L.log.mark(), r = await page.goto(L.app.url(p)).catch((e) => ({status: () => flat(e.message, 80)})); await sleep(300);
    const d = await page.evaluate(() => ({sheets: [...document.querySelectorAll('link[rel=stylesheet]')].filter((l) => /css\?name|stylesheet|page\/css|\.css/.test(l.href)).map((l) => l.href.replace(/^https?:\/\/[^/]+/, '').replace(/^.*\?name=/, 'name=').slice(0, 80)), chars: document.body ? document.body.innerText.trim().length : 0, text: document.body ? document.body.innerText.replace(/\s+/g, ' ').trim().slice(0, 160) : '', own: (document.querySelector('.k3own') || {}).textContent || null, border: document.body ? getComputedStyle(document.body).borderTopColor : null, borderWidth: document.body ? getComputedStyle(document.body).borderTopWidth : null})).catch((e) => ({error: flat(e.message, 80)}));
    return {status: r && r.status(), ...d, styled: (d.sheets || []).some((s) => /name=stylesheet/.test(s)), log: brief(L.log.since(from), 4)};
}

/** Settings › Website › "Appearance" › "Theme": the list, what is chosen; optionally choose one; optionally "Save". */
async function appearance(page, L, ctx, {choose: label, save} = {}) {
    await page.goto('about:blank'); await page.goto(L.app.url(`/index.php/${ctx}/management/settings/website`)); await idle(page).catch(() => {});
    const sel = page.locator('select[id*="themePluginPath"]').first(); await sel.waitFor({timeout: T});
    const read = () => sel.evaluate((s) => ({chosen: s.selectedIndex < 0 ? null : s.options[s.selectedIndex].text.trim(), value: s.value, index: s.selectedIndex, offered: [...s.options].map((x) => x.text.trim())}));
    const o = {before: await read()};
    if (label) { await sel.selectOption({label}); o.picked = await read(); }
    if (save) {
        const from = L.log.mark(), form = page.locator('form').filter({has: sel}).first(), seen = await noticesNow(page);
        const a = page.waitForResponse((r) => /\/theme(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).then(async (r) => `${r.status()} ${flat(await r.text().catch(() => ''), 200)}`).catch(() => 'nothing sent');
        await form.getByRole('button', {name: 'Save', exact: true}).click();
        o.answer = await a; await sleep(800); await idle(page).catch(() => {});
        o.foot = flat(await form.locator('[class*="footer"]').last().innerText().catch(() => null), 200); o.notices = (await noticesNow(page)).filter((x) => !seen.includes(x));
        o.errors = (await form.locator('.pkpFormField__error:visible, .pkpFormError:visible, [class*="error"]:visible').allInnerTexts().catch(() => [])).map((x) => flat(x, 160)).filter(Boolean);
        o.after = await read(); o.log = brief(L.log.since(from), 6);
    }
    return o;
}
async function clearTemplateCache(page, L) {
    await page.goto(L.app.url('/index.php/index/en/admin')); await idle(page).catch(() => {});
    await page.getByText('Delete Template Cache', {exact: true}).first().click(); await page.waitForLoadState('load').catch(() => {}); await sleep(1500); await idle(page).catch(() => {});
}

module.exports = {kit, G, fs, path, T, ROOT, CTX, sleep, flat, rel, lab, bench, list, rowsOf, say, find, descOf, notices, noticesNow, quiet, win, control, openWindow, readWindow, choose, pressSave, upload, del, visit, appearance, clearTemplateCache, outFile, outDir, idle, sql, signIn, record, brief};
