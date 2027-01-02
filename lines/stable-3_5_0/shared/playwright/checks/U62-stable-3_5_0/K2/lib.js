// Helpers of k2.js beside this (U62 on stable-3_5_0, claim check, chunk K2): an installation of the part's own, scratch themes, a
// public page read as data, a box flipped, a link pressed. Requiring this file runs nothing.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const K = require('../K1/lib.js');
const {kit, T, sleep, flat, strip, takeLock, grid, row, boxOf} = K;
const {idle, sql, ownServer, outFile} = kit;

/**
 * An installation of the part's own on a hard-linked copy of the application's folder (as K3's lab()): `cache` and `public` of its
 * own, no scratch plugin of another agent. Seeds on the fleet, copies, gives the app's shared lock up, then drives.
 */
async function lab(fleet, part, seed) {
    const root = outFile(`app-${part}.d`), src = path.resolve(fleet.root);
    const wipe = () => { try { execFileSync('bash', ['-c', 'rm -rf "$0"', root]); } catch { /* gone */ } };
    wipe(); process.on('exit', wipe);
    const give = await takeLock(fleet);
    let S, own;
    try {
        S = await seed(fleet.api);
        execFileSync('bash', ['-c', 'mkdir -p "$1/cache" && cd "$0" && find . -mindepth 1 -maxdepth 1 ! -name node_modules ! -name .git ! -name cache ! -name "public*" -exec cp -al {} "$1"/ \\; && cp -r public "$1"/ && mkdir -p "$1"/cache/t_compile "$1"/cache/t_cache "$1"/cache/_db', src, root]);
        for (const l of execFileSync('git', ['-C', src, 'status', '--porcelain', '--', 'plugins'], {encoding: 'utf8'}).split('\n')) if (l.startsWith('?? ')) fs.rmSync(path.join(root, l.slice(3)), {recursive: true, force: true});
        own = await ownServer({...fleet, root}, {});
    } finally { await give(); }
    const mark = () => (fs.existsSync(own.logFile) ? fs.statSync(own.logFile).size : 0);
    /** The server's error lines since `from`, each once, the Plugin Gallery's own failure (A1) left out. */
    const since = (from) => [...new Set((fs.existsSync(own.logFile) ? fs.readFileSync(own.logFile).subarray(from).toString('utf8') : '').split('\n').filter((l) => /Fatal error|Uncaught|PHP Warning|Exception:|failed to handle/.test(l) && !/pkp\.sfu\.ca|DOMDocument::loadXML|PluginGallery/.test(l)).map((l) => flat(l.replace(/^(\[\d+\] )?\[[^\]]*\] /, '').split(root).join(''), 330)))].slice(0, 6);
    return {app: {...own.app, root}, root, S, mark, since, close: () => { own.close(); wipe(); }};
}

// ── scratch themes ─────────────────────────────────────────────────────────────────────────────────
const HOME = {ojs: 'frontend/pages/indexJournal.tpl', omp: 'frontend/pages/index.tpl', ops: 'frontend/pages/indexServer.tpl'};
const ITEM = {ojs: 'frontend/pages/article.tpl', omp: 'frontend/pages/book.tpl', ops: 'frontend/pages/preprint.tpl'};
const ABOUT = 'frontend/pages/about.tpl', HEADER = 'frontend/components/header.tpl';
/** What each kind of theme replaces: [template, 'part' = it includes a template only the theme has | 'line' = its own line stands in it]. */
const KINDS = {plain: () => [], pages: (a) => [[HOME[a], 'part'], [ITEM[a], 'part']], header: () => [[HEADER, 'part']], selfpages: (a) => [[HOME[a], 'line'], [ABOUT, 'line']], selfheader: () => [[HEADER, 'line']]};
/** Build a child of "Default Theme" of our own; {product, id, name, file}. */
function theme(dir, app, root, kind, product) {
    const cls = `${product.charAt(0).toUpperCase()}${product.slice(1)}ThemePlugin`, name = `K2 ${kind} theme`, out = {};
    out['version.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE version SYSTEM "../../../lib/pkp/dtd/pluginVersion.dtd">\n<version>\n\t<application>${product}</application>\n\t<type>plugins.themes</type>\n\t<release>1.0.0.0</release>\n\t<date>2027-01-02</date>\n\t<lazy-load>1</lazy-load>\n\t<class>${cls}</class>\n</version>\n`;
    out['index.php'] = `<?php\nrequire_once __DIR__ . '/${cls}.php';\nreturn new \\APP\\plugins\\themes\\${product}\\${cls}();\n`;
    out[`${cls}.php`] = `<?php\nnamespace APP\\plugins\\themes\\${product};\n\nclass ${cls} extends \\PKP\\plugins\\ThemePlugin\n{\n    public function init()\n    {\n        $this->setParent('defaultthemeplugin');\n    }\n    public function getDisplayName() { return '${name}'; }\n    public function getDescription() { return 'A scratch theme of the U62 K2 check.'; }\n}\n`;
    KINDS[kind](app).forEach(([tpl, how], i) => {
        const src = [path.join(root, 'templates', tpl), path.join(root, 'lib/pkp/templates', tpl)].find((f) => fs.existsSync(f));
        const own = `frontend/${product}-${i}.tpl`, mark = `<p class="k2own">K2 own ${path.basename(tpl, '.tpl')}</p>`, re = tpl === HEADER ? /(<body[^>]*>)/ : /(\{include file="frontend\/components\/header\.tpl"[^}]*\})/;
        const text = fs.readFileSync(src, 'utf8'); if (!re.test(text)) throw new Error(`no place for our line in ${tpl}`);
        out[`templates/${tpl}`] = text.replace(re, `$1\n${how === 'part' ? `{include file="${own}"}` : mark}`);
        if (how === 'part') out[`templates/${own}`] = `${mark}\n`;
    });
    const at = path.join(dir, `src-${product}`, product);
    for (const [f, body] of Object.entries(out)) { fs.mkdirSync(path.dirname(path.join(at, f)), {recursive: true}); fs.writeFileSync(path.join(at, f), body); }
    const file = path.join(dir, `${product}.tar.gz`); execFileSync('tar', ['--format', 'ustar', '-czf', file, '-C', path.dirname(at), product]);
    return {product, id: cls.toLowerCase(), name, file, kind};
}

// ── a public page as data ──────────────────────────────────────────────────────────────────────────
/** Open a public page: answer, style sheets and how each answered, font, our own lines, what of the seeded item shows. */
async function look(b, L, url, {title} = {}) {
    const {page} = b, from = L.mark(), css = []; let bytes = null; const on = (r) => { if (r.request().isNavigationRequest() && r.frame() === page.mainFrame() && r.status() !== 302) r.body().then((x) => { bytes = x.length; }).catch(() => {}); if (r.request().resourceType() === 'stylesheet') css.push(`${r.status()} ${strip(r.url()).replace(/^\/index\.php/, '').slice(0, 110)}`); };
    page.on('response', on); const status = await b.go(url); page.off('response', on);
    const o = await page.evaluate((t) => ({h1: document.querySelector('h1') && document.querySelector('h1').innerText.trim().slice(0, 80), own: [...document.querySelectorAll('.k2own')].map((e) => e.innerText), sheets: document.querySelectorAll('link[rel="stylesheet"]').length, inline: document.querySelectorAll('style').length, font: getComputedStyle(document.body).fontFamily.split(',')[0], item: t ? document.body.innerText.includes(t) : undefined, issue: /Current Issue/i.test(document.body.innerText), chars: document.body.innerText.trim().length, html: document.documentElement.outerHTML.length, head: document.body.innerText.replace(/\s+/g, ' ').trim().slice(0, 140)}), title).catch((e) => ({error: flat(e.message, 120)}));
    const log = L.since(from);
    return {status, bytes, ...o, css, ...(log.length ? {log} : {})};
}
/** One line for a page read. */
const say = (r) => `${r.status} ${r.chars === 0 ? `EMPTY(${r.bytes} bytes)` : `${r.sheets || r.css.length ? `styled(${r.css.length})` : 'UNSTYLED'} ${r.font}`}${r.own && r.own.length ? ` [${r.own.join(', ')}]` : ''}${r.item === undefined ? '' : r.item ? ' item' : ' no-item'}${r.issue ? ' current-issue' : ''} h1=${r.h1}${r.css.filter((c) => !/^(200|304)/.test(c)).length ? ` BAD ${r.css.filter((c) => !/^(200|304)/.test(c)).join(' ')}` : ''}${r.log ? ` LOG ${r.log[0].slice(0, 200)}` : ''}`;

// ── boxes and links ────────────────────────────────────────────────────────────────────────────────
const noticeTexts = (page) => page.locator('.pkpNotification:visible').evaluateAll((els) => els.map((e) => e.innerText.replace(/×|Close/g, '').replace(/\s+/g, ' ').trim())).catch(() => []);
const dialog = (page) => page.locator('[role="dialog"]:visible').last();
const readDialog = async (page) => { const d = dialog(page); if (!(await d.count())) return null; return {heading: flat(await d.locator('h1, h2').first().innerText({timeout: 1500}).catch(() => null), 80), text: flat(await d.innerText().catch(() => ''), 260), buttons: await d.locator('button').evaluateAll((bs) => bs.filter((x) => x.getClientRects().length).map((x) => `${x.innerText.trim() || x.getAttribute('aria-label')}${x.disabled ? ' (greyed)' : ''}`)), spinner: await d.locator('.pkp_spinner:visible, .pkpSpinner:visible').count()}; };
/** Press a free box, "OK" the window when one opens; the notice that names the plugin, the window, the box right after. */
async function flip(b, id, name) {
    const {page, ev} = b, o = {}, d0 = ev.dialogs.length, b0 = ev.bad.length; const box = boxOf(page, id); o.was = await box.isChecked();
    const answer = page.waitForResponse((r) => /\/(enable|disable)(\?|$)/.test(r.url()), {timeout: 20_000}).catch(() => null);
    // a press something else on the page keeps from the box for 8 s is a fact of its own: what lies over it, and how long
    await box.click({noWaitAfter: true, timeout: 8000}).catch(async (e) => {
        o.covered = {by: await box.evaluate((x) => { const r = x.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return {at: [Math.round(r.x), Math.round(r.y)], over: t && `${t.tagName}.${String(t.className).slice(0, 80)}`, text: t && t.innerText.replace(/\s+/g, ' ').slice(0, 80)}; }).catch(() => null), notices: await noticeTexts(page), log: flat(String(e.message).split('Call log:')[1], 700)};
        await page.mouse.move(300, 300); await sleep(6000); o.covered.noticesAfterMoving = await noticeTexts(page); await box.click({noWaitAfter: true});
    });
    if (o.was) { await dialog(page).getByRole('button', {name: 'OK', exact: true}).waitFor({timeout: 10_000}); const w = await readDialog(page); o.window = `${w.heading} | ${w.text} | ${w.buttons.join(', ')}`; await dialog(page).getByRole('button', {name: 'OK', exact: true}).click(); }
    const r = await answer; o.status = r && r.status(); const want = `The plugin "${name}" has been ${o.was ? 'disabled' : 'enabled'}.`;
    for (let i = 0; i < 40 && !o.notice; i++) { const n = await noticeTexts(page); o.notice = n.includes(want); if (!o.notice) await sleep(100); } if (!o.notice) o.notices = await noticeTexts(page);
    await idle(page).catch(() => {}); o.now = await boxOf(page, id).isChecked().catch(() => null);
    if (await dialog(page).count()) o.left = await readDialog(page); if (ev.dialogs.length > d0) o.alerts = ev.dialogs.slice(d0); if (ev.bad.length > b0) o.bad = ev.bad.slice(b0);
    return o;
}
const controls = (page, id) => row(page, id).locator('xpath=following-sibling::tr[1]');
async function openArrow(page, id) { const a = row(page, id).locator('a.show_extras').first(); if (await a.count()) { await a.click(); await sleep(350); } }
/** Press one link of a row: a window, another page or a file; `back` puts the list on screen again. */
async function pressLink(b, L, id, text, snap, name, back) {
    const {page, ev} = b, o = {link: text}, from = L.mark(), b0 = ev.bad.length, d0 = ev.dialogs.length, url = page.url().replace(/#.*$/, ''); let file = null; const onD = (d) => { file = d.suggestedFilename(); };
    page.on('download', onD); await openArrow(page, id); await controls(page, id).getByRole('link', {name: text, exact: true}).first().click({noWaitAfter: true});
    for (let i = 0; i < 100; i++) { if (file || page.url().replace(/#.*$/, '') !== url || await dialog(page).count()) break; await sleep(150); }
    if (!file) { await idle(page).catch(() => {}); await sleep(600); }
    page.off('download', onD);
    if (file) o.file = file; else if (page.url().replace(/#.*$/, '') !== url) Object.assign(o, {page: strip(page.url()), h1: flat(await page.locator('h1').first().innerText({timeout: 2000}).catch(() => null), 80), main: flat(await page.locator('main').first().innerText({timeout: 2000}).catch(() => null), 200), current: await page.locator('nav [aria-current], nav .-isActive, nav .current').allInnerTexts().then((x) => x.map((y) => flat(y, 40)).slice(0, 4)).catch(() => [])}); else if (await dialog(page).count()) o.window = await readDialog(page); else o.nothing = true;
    if (!file) await snap(page, name); if (ev.bad.length > b0) o.bad = ev.bad.slice(b0); if (ev.dialogs.length > d0) o.alerts = ev.dialogs.slice(d0); const log = L.since(from); if (log.length) o.log = log;
    if (!file) await back(); return o;
}
module.exports = {K, lab, theme, KINDS, look, say, noticeTexts, dialog, readDialog, flip, controls, openArrow, pressLink};
