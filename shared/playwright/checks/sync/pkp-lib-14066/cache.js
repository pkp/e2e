// pkp-lib#14066, review item 1: a browser that used the site before the TinyMCE 8 update keeps the old
// editor files (same addresses, no version). LINE=33|34 PORT=<dataset fleet's port> HOSTN=127.0.0.1 node cache.js
// OLD: a folder with the files from before the update: vendor-<3_3_0|3_4_0> (lib/pkp/lib/vendor/tinymce/tinymce),
// skin-3_4_0 (lib/pkp/styles/tinymce) and plug-<branch> (plugins/generic/tinymce). SUFFIX=1 tries the fix on the built files.
// Does a browser that used the site before the update load the old editor files after it?
// A forward proxy serves TinyMCE's own files (Composer copy, Vue skin, PKP editor plugins) the way Apache does
// (Last-Modified + ETag, no Cache-Control); mode old = the files before the PR, new = the PR's.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = path.resolve(__dirname, '../../../../..'); const {chromium, firefox} = require(R + '/node_modules/playwright');
const V = process.env.LINE, BR = V === '33' ? '3_3_0' : '3_4_0', LOC = V === '33' ? 'en_US' : 'en', PORT = process.env.PORT, OLD = process.env.OLD || `${R}/.reports/r14066/old`, APP = `${R}/checkouts/stable-${BR}/ojs`;
const SUFFIX = process.env.SUFFIX === '1'; const TYPES = {js: 'application/javascript', css: 'text/css'};
let mode = 'old'; const log = [];
const resolve = (p) => { let m;
  if ((m = p.match(/^\/lib\/pkp\/lib\/vendor\/tinymce\/tinymce\/(.*)$/))) return mode === 'old' ? `${OLD}/vendor-${BR}/${m[1]}` : `${APP}${p}`;
  if ((m = p.match(/^\/lib\/pkp\/styles\/tinymce\/(.*)$/))) return mode === 'old' ? `${OLD}/skin-${BR}/${m[1]}` : `${APP}${p}`;
  if ((m = p.match(/^\/plugins\/generic\/tinymce\/plugins\/(.*)$/))) return mode === 'old' ? `${OLD}/plug-${BR}/plugins/${m[1]}` : `${APP}${p}`;
  if (SUFFIX && /^\/js\/(pkp\.min|build)\.js$/.test(p)) return patched(p); return null; };
const patched = (p) => { const f = `${OLD}/patched-${V}${p.replace(/\//g, '_')}`; let t = fs.readFileSync(APP + p, 'utf8'); const n = t.length; const v = `"?v="+tinymce.majorVersion+"."+tinymce.minorVersion`;
  if (p.includes('pkp.min')) t = t.replace(/license_key:"gpl",/, `license_key:"gpl",cache_suffix:${v},`).replace(/(\/plugins\/generic\/tinymce\/plugins\/pkp\w+\/plugin\.js")/g, `$1+${v}`); else t = t.replace(/license_key:"gpl",/, `license_key:"gpl",cache_suffix:${v},`);
  if (t.length === n) throw new Error('no patch ' + p); fs.writeFileSync(f, t); return f; };
const srv = http.createServer((q, s) => { const u = new URL(q.url); const f = resolve(decodeURIComponent(u.pathname));
  if (f) { log.push(mode + ' ' + u.pathname + u.search); if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); } const b = fs.readFileSync(f); const tag = '"' + crypto.createHash('md5').update(b).digest('hex') + '"';
    const lm = new Date(Date.now() - (mode === 'old' ? 120 : 2) * 864e5).toUTCString(); if (q.headers['if-none-match'] === tag) { s.writeHead(304, {ETag: tag, 'Last-Modified': lm}); return s.end(); }
    s.writeHead(200, {'Content-Type': TYPES[f.split('.').pop()] || 'application/octet-stream', 'Last-Modified': lm, ETag: tag, Date: new Date().toUTCString()}); return s.end(b); }
  const p = http.request({host: '127.0.0.1', port: u.port || 80, path: u.pathname + u.search, method: q.method, headers: q.headers}, (r) => { s.writeHead(r.statusCode, r.headers); r.pipe(s); }); p.on('error', () => { s.writeHead(502); s.end(); }); q.pipe(p); });
(async () => {
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const b = await ({chromium, firefox})[process.env.ENGINE || 'chromium'].launch({proxy: {server: `http://127.0.0.1:${srv.address().port}`, bypass: '<-loopback>'}, firefoxUserPrefs: {'network.proxy.allow_hijacking_localhost': true}});
  const base = `http://${process.env.HOSTN || 'localhost'}:${PORT}`, J = base + '/index.php/publicknowledge'; const res = {};
  const run = async (warm) => { const ctx = await b.newContext({viewport: {width: 1280, height: 900}}); const page = await ctx.newPage(); const errs = []; 
    if (warm) { mode = 'old'; await page.goto(J + '/about'); // the files an earlier visit to the back end loads, fetched as the page would
      const files = []; for (const [d, pre] of [[`${OLD}/vendor-${BR}`, '/lib/pkp/lib/vendor/tinymce/tinymce/'], [`${OLD}/skin-${BR}`, '/lib/pkp/styles/tinymce/'], [`${OLD}/plug-${BR}/plugins`, '/plugins/generic/tinymce/plugins/']]) if (fs.existsSync(d)) (function w(x) { for (const e of fs.readdirSync(x, {withFileTypes: true})) { const f = path.join(x, e.name); if (e.isDirectory()) w(f); else if (/(plugin|theme|icons|model|skin|content)(\.inline)?(\.min)?\.(js|css)$/.test(e.name)) files.push([pre + path.relative(d, f), e.name.endsWith('css')]); } })(d);
      const load = (fs_) => page.evaluate((fs_) => Promise.all(fs_.map(([u, css]) => new Promise((r) => { const l = document.createElement('link'); l.rel = 'preload'; l.as = css ? 'style' : 'script'; l.href = u; l.onload = l.onerror = () => r(); document.head.appendChild(l); setTimeout(r, 8000); }))), fs_);
      const need = files.filter(([u]) => /plugins\/(link|lists|code|image|fullscreen|paste|noneditable)\/|themes|icons\/default|skins\/(ui\/oxide|ui\/tinymce-5|lightgray|content\/default)|styles\/tinymce|generic\/tinymce/.test(u)); res.warmed = need.length; await load(need); }
    mode = 'new'; log.length = 0; page.on('pageerror', (e) => errs.push('pageerror ' + e.message.slice(0, 160))); page.on('console', (m) => ['error', 'warning'].includes(m.type()) && errs.push(m.type() + ' ' + m.text().slice(0, 220)));
    await page.goto(J + '/login'); await page.fill('input[name="username"]', 'admin'); await page.fill('input[name="password"]', 'admin'); await Promise.all([page.waitForNavigation(), page.press('input[name="password"]', 'Enter')]);
    const o = {}; const st = () => page.evaluate(() => (window.tinymce ? tinymce.get() : []).map((e) => ({id: e.id, init: !!e.initialized, plugins: Object.keys(e.plugins || {}), buttons: e.getContainer && e.getContainer() ? [...e.getContainer().querySelectorAll('.tox-toolbar button, .tox-toolbar__primary button')].map((x) => x.getAttribute('aria-label') || x.textContent).join('|') : null, notes: document.querySelectorAll('.tox-notification').length})));
    o.loginOk = !/login/.test(page.url());
    errs.length = 0; await page.goto(J + '/user/profile'); await page.waitForTimeout(1500); await page.locator('a').filter({hasText: /^Public$/}).first().click(); await page.waitForTimeout(5000); o.legacy = await st(); o.legacyErrs = [...new Set(errs)].slice(0, 8); await page.screenshot({path: `${OLD}/../${V}-cache-${warm ? 'warm' : 'cold'}${SUFFIX ? '-suffix' : ''}-legacy.png`});
    errs.length = 0; await page.goto(J + '/management/settings/context'); await page.waitForTimeout(5000); o.vue = await st(); o.vueErrs = [...new Set(errs)].slice(0, 8); await page.locator('.pkpFormField--richTextarea').nth(V === '33' ? 0 : 2).scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await page.screenshot({path: `${OLD}/../${V}-cache-${warm ? 'warm' : 'cold'}${SUFFIX ? '-suffix' : ''}-vue.png`});
    o.askedServer = [...new Set(log)]; await ctx.close(); return o; };
  res.cold = await run(false); res.warm = await run(true); fs.writeFileSync(`${OLD}/../cache-${V}${process.env.ENGINE || ''}${SUFFIX ? '-suffix' : ''}.json`, JSON.stringify(res, null, 1)); for (const k of ['cold','warm']) console.log(V, SUFFIX ? 'FIXED' : 'PR', k, 'legacy:', res[k].legacy.map((e) => e.plugins.length + ' ' + e.buttons).slice(0, 1), 'vue:', res[k].vue.map((e) => e.plugins.length + ' ' + e.buttons).slice(-1), 'errs:', [...res[k].legacyErrs, ...res[k].vueErrs].map((x) => x.slice(0, 90)), 'asked:', res[k].askedServer.length); await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
