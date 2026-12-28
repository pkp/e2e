// Helpers of the I1228 parts beside it. Requiring this file runs nothing.
// relayServer(): the kit's ownServer() with a relay in front of it, for what a web server and a network do: the relay
// answers http and https on one port (the app reads HTTPS, set by a prepended file) and it can reach the app from another
// local address (server.from('127.0.0.9')), which is a visitor whose address changed. The app's base_url is the relay's.
// start(keys) rewrites the copy's configuration file, which the app reads on every request, so one database serves a
// part's several configurations.
const fs = require('fs');
const net = require('net');
const http = require('http');
const https = require('https');
const path = require('path');
const {execFileSync} = require('child_process');
const {launch, screen, shot, record, idle, outFile, sql, ownServer} = require('../../../probe');
const {setKey} = require('../../../probe/own-server.js');

const REPO = path.resolve(__dirname, '../../../../..');
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const strip = (u) => String(u || '').replace(/^(https?):\/\/127\.0\.0\.1(:\d+)?/, (m, p) => (p === 'https' ? 'https:' : ''));
const pw = (u) => (u === 'admin' ? 'admin' : `${u}${u}`);
const DAY = 86400;

async function relayServer(app, label) {
    const taken = (port) => new Promise((ok) => { const s = net.connect(port, '127.0.0.1', () => { s.destroy(); ok(true); }); s.on('error', () => ok(false)); });
    let front = app.basePort + 80; // the kit's own servers take +70 to +79, the variants +90 and +91
    while (await taken(front)) if (++front > app.basePort + 89) throw new Error('ports +80 to +89 are all taken');
    const origin = `http://127.0.0.1:${front}`, file = (x) => outFile(`relay-${label}-${x}`);
    const iniDir = file('ini.d'), prepend = file('prepend.php'), key = file('tls.key'), crt = file('tls.crt');
    fs.mkdirSync(iniDir, {recursive: true});
    // SERVER_NAME with its port: the Language block builds its links from it, and an ordinary site's port is not written
    fs.writeFileSync(prepend, "<?php if (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https') { $_SERVER['HTTPS'] = 'on'; } if (isset($_SERVER['HTTP_HOST'])) { $_SERVER['SERVER_NAME'] = $_SERVER['HTTP_HOST']; }\n");
    fs.writeFileSync(path.join(iniDir, 'i1228.ini'), `auto_prepend_file = "${path.resolve(prepend)}"\n`);
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=127.0.0.1', '-keyout', key, '-out', crt], {stdio: 'ignore'});
    const scan = process.env.PHP_INI_SCAN_DIR;
    process.env.PHP_INI_SCAN_DIR = `${scan || ''}:${path.resolve(iniDir)}`;
    let own;
    try { own = await ownServer(app, {config: [['general', 'base_url', `"${origin}"`]]}); } finally { if (scan === undefined) delete process.env.PHP_INI_SCAN_DIR; else process.env.PHP_INI_SCAN_DIR = scan; }
    const plainText = fs.readFileSync(own.app.configFile, 'utf8');
    const psql = (q) => sql(own.app, q);
    psql('delete from sessions');
    let ip = '127.0.0.1';
    const relay = (tls) => (req, res) => {
        const up = http.request({host: '127.0.0.1', port: own.app.port, localAddress: ip, agent: false, method: req.method, path: req.url, headers: {...req.headers, 'x-forwarded-proto': tls ? 'https' : 'http', connection: 'close'}}, (r) => {
            res.writeHead(r.statusCode, r.headers); r.pipe(res);
        });
        up.on('error', (e) => { if (!res.headersSent) res.writeHead(502, {'content-type': 'text/plain'}); res.end(`relay: ${e.message}`); });
        req.pipe(up);
    };
    const plain = http.createServer(relay(false)), secure = https.createServer({key: fs.readFileSync(key), cert: fs.readFileSync(crt)}, relay(true));
    const door = net.createServer((s) => {
        s.on('error', () => {});
        s.once('data', (b) => { s.pause(); s.unshift(b); (b[0] === 22 ? secure : plain).emit('connection', s); process.nextTick(() => s.resume()); });
    });
    await new Promise((ok, no) => door.on('error', no).listen(front, '127.0.0.1', ok));
    /** The copy's configuration from here on: the fleet's own, with these keys over it: [[section, key, value], …]. */
    const start = async (keys = []) => fs.writeFileSync(own.app.configFile, keys.reduce((text, [s, k, v]) => setKey(text, s, k, v), plainText));
    async function close() {
        door.close(); plain.closeAllConnections(); secure.closeAllConnections();
        own.close();
        for (const f of [iniDir, prepend, key, crt]) fs.rmSync(f, {force: true, recursive: true});
    }
    return {
        origin, psql, start, close, from: (x) => { ip = x; }, app: {...own.app, baseURL: origin, port: front, url: (p) => `${origin}${p}`},
        /** What the server wrote, its connection and ordinary request lines left out. */
        log: () => fs.readFileSync(own.logFile, 'utf8').split('\n').filter((l) => l.trim() && !/:\d+ (Accepted|Closing|Closed without)/.test(l) && !/:\d+ \[[1-4]\d\d\]: \w+ /.test(l)).map((l) => l.slice(0, 400)),
    };
}

function toolkit(app, part) {
    const FILE = `${part}-facts`;
    const t0 = Date.now();
    const log = (...a) => console.log(`[i1228 ${app.name} ${part} +${Math.round((Date.now() - t0) / 1000)}s]`, ...a);
    const fact = (k, v) => { record(FILE, {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 500)); };
    let cur = 'init';
    const crashes = [], dialogs = [], open = [];
    /** Everything a page of the context does: documents, app calls (with their answers), dialogs, script failures. */
    function watch(context, page, target) {
        const b = {page, context, docs: [], calls: [], dialogs: [], errors: [], app: target};
        context.on('response', (r) => {
            const q = r.request(), u = r.url();
            if (r.status() >= 500 && !/plugin-gallery-grid\/fetch-grid/.test(u)) crashes.push(`[${cur}] server ${r.status()} ${q.method()} ${strip(u).slice(0, 180)}`);
            if (q.resourceType() === 'document') { b.docs.push(`${q.method()} ${r.status()} ${strip(u).slice(0, 220)}${r.status() >= 300 && r.status() < 400 ? ` -> ${strip(r.headers().location).slice(0, 220)}` : ''}`); return; }
            if (!/\/api\/v1\/|\$\$\$call\$\$\$|\/login/.test(u)) return;
            const e = {call: `${q.method()} ${r.status()} ${strip(u).slice(0, 200)}`};
            if (r.status() >= 300 && r.status() < 400) e.to = strip(r.headers().location).slice(0, 200);
            b.calls.push(e);
            r.text().then((x) => { if (r.status() >= 400 || /"status":false/.test(x)) e.body = flat(x, 240); }).catch(() => {});
        });
        const hook = (p) => {
            p.on('dialog', (d) => { const x = `${d.type()}: ${flat(d.message(), 300)}`; dialogs.push(`[${cur}] ${x}`); b.dialogs.push(x); d.accept().catch(() => {}); });
            p.on('pageerror', (e) => { const x = flat(e.message || e, 240); crashes.push(`[${cur}] script ${x}`); b.errors.push(x); });
            p.on('console', (m) => { if (m.type() === 'error' && /^(\w*Error)\b/.test(m.text())) { crashes.push(`[${cur}] script (caught) ${flat(m.text(), 240)}`); b.errors.push(flat(m.text(), 240)); } });
        };
        context.pages().forEach(hook); context.on('page', hook);
        return b;
    }
    async function browser(target = app, opts) {
        const l = await launch(target, opts);
        l.page.setDefaultTimeout(60_000);
        const b = watch(l.context || l.page.context(), l.page, target);
        b.close = () => l.close().catch(() => {});
        open.push(b);
        return b;
    }
    async function settle(page, ms = 20_000) {
        await page.waitForLoadState('load').catch(() => {});
        await Promise.race([idle(page).catch(() => {}), sleep(ms)]);
        await sleep(400);
    }
    async function snap(page, name) {
        let s = await Promise.race([screen(page).catch((e) => ({url: page.url(), error: flat(e.message)})), sleep(20_000).then(() => null)]);
        if (!s) s = {url: page.url(), unsettled: true, text: {main: await page.locator('body').innerText().catch(() => null)}};
        record(`${part}-${name}`, s);
        await shot(page, `${part}-${name}`).catch(() => {});
        return s;
    }
    const vis = (page, sel) => page.locator(sel).evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)).catch(() => []);
    /** The page in short, its snapshot saved under `name`. */
    async function look(page, name) {
        const s = name ? await snap(page, name) : null;
        const o = {url: strip(page.url()).slice(0, 260), title: await page.title().catch(() => null), h1: (await vis(page, 'h1'))[0] || '',
            login: await page.locator('form#login').count().catch(() => null)};
        if (o.login) { o.username = await page.locator('input#username').inputValue().catch(() => null); o.box = await page.locator('input#remember').isChecked().catch(() => null); }
        o.initials = flat((await vis(page, '[data-cy="app-user-nav"] > button'))[0], 60) || null;
        o.publicUser = flat((await vis(page, '#navigationUser'))[0], 80) || null;
        const w = await windowText(page); if (w) o.window = w;
        if (s) { o.snap = `${part}-${name}`; if (s.notices && s.notices.length) o.notices = s.notices; o.text = flat(s.text && s.text.main, 260); }
        return o;
    }
    const okWindow = (page) => page.getByRole('dialog').filter({has: page.getByRole('button', {name: 'OK', exact: true})}).last();
    async function windowText(page) { const d = okWindow(page); return (await d.isVisible().catch(() => false)) ? flat(await d.innerText().catch(() => ''), 260) : null; }
    async function pressOk(page) {
        const x = await windowText(page);
        if (x) { await okWindow(page).getByRole('button', {name: 'OK', exact: true}).click({timeout: 8000}); await sleep(700); }
        return x;
    }
    async function go(b, p, name, page = b.page) {
        const d0 = b.docs.length;
        await page.goto(/^https?:/.test(p) ? p : b.app.url(p)).catch((e) => { b.docs.push(`error ${flat(e.message, 160)}`); });
        await settle(page);
        return {...(await look(page, name)), docs: b.docs.slice(d0)};
    }
    /** Press a control that leaves the page; where it lands. */
    async function press(b, locator, name, page = b.page) {
        const d0 = b.docs.length;
        await Promise.all([page.waitForEvent('domcontentloaded', {timeout: T}).catch(() => {}), locator.click()]);
        await settle(page);
        return {...(await look(page, name)), docs: b.docs.slice(d0)};
    }
    /** Sign in on the Login page already open or opened here; `remember` undefined leaves the box as the page shows it. */
    async function signOn(b, ctx, username, {remember, password = pw(username), name, opened} = {}) {
        const page = b.page;
        if (!opened) { await page.goto(b.app.url(`/index.php/${ctx}/en/login`)); await settle(page); }
        const shown = await page.locator('input#remember').isChecked();
        await page.locator('input#username').fill(username);
        await page.locator('input#password').evaluate((e) => e.removeAttribute('maxlength'));
        await page.locator('input#password').fill(password);
        if (remember !== undefined) await page.locator('input#remember').setChecked(remember);
        return {boxShown: shown, ...(await press(b, page.locator('form#login button[type="submit"]'), name)), cookies: await cookies(b.context)};
    }
    /** The site's sign-in cookies: name and days until each ends (null: with the browser). */
    const cookies = async (context) => (await context.cookies()).filter((c) => /SID$|^remember_web/.test(c.name))
        .map((c) => ({name: c.name.replace(/_[0-9a-f]{20,}$/, '_…'), days: c.expires > 0 ? Math.round((c.expires - Date.now() / 1000) / DAY * 1000) / 1000 : null, ends: c.expires > 0 ? Math.round(c.expires) : null}));
    async function step(name, fn) {
        if (process.env.STEPS && !new RegExp(process.env.STEPS).test(name)) return null;
        cur = name;
        const c0 = crashes.length, d0 = dialogs.length;
        let v;
        const o = {}; // what a step that fails had read so far
        try { v = await fn(o); fact(name, v === undefined ? 'done' : v); } catch (e) { fact(`${name}.FAILED`, {error: flat(e.stack || e, 900), ...o}); }
        if (crashes.length > c0) fact(`${name}.crashes`, [...new Set(crashes.slice(c0))]);
        if (dialogs.length > d0) fact(`${name}.dialogs`, dialogs.slice(d0));
        for (const b of open.splice(0)) await b.close();
        return v;
    }
    return {app, part, fact, log, watch, browser, settle, snap, look, vis, windowText, pressOk, go, press, signOn, cookies, step, crashes, dialogs};
}

module.exports = {REPO, T, DAY, sleep, flat, strip, pw, relayServer, toolkit, fs, path};
