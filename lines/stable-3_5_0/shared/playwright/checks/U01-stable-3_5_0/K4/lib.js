// Helpers of k4.js beside it. Requiring this file runs nothing.
// ownServer(): an installation of the script's own, so that session, address and configuration-file states never touch the
// fleet: a copy of the fleet's database, a copy of its configuration file with the keys a part names, a `php -S` on
// basePort + 97 + 2n and in front of it, on basePort + 96 + 2n, a relay the browser talks to. The relay stands in for what a
// web server and a network do: it answers http and https on the one port (the app reads HTTPS, set by the prepended file)
// and it can reach the app from another local address (server.from('127.0.0.9')), which is a visitor whose address changed.
const fs = require('fs');
const net = require('net');
const http = require('http');
const https = require('https');
const path = require('path');
const {spawn, execFileSync} = require('child_process');
const {launch, screen, shot, record, idle, outFile} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../../../..');
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const strip = (u) => String(u || '').replace(/^(https?):\/\/127\.0\.0\.1(:\d+)?/, (m, p) => (p === 'https' ? 'https:' : ''));
const pw = (u) => (u === 'admin' ? 'admin' : `${u}${u}`);
const DAY = 86400;

/** `[section] key = value` written into a configuration text; value null comments the key out. */
function setKey(text, section, key, value) {
    const lines = text.split('\n');
    let from = lines.findIndex((l) => l.trim() === `[${section}]`);
    if (from < 0) { lines.push('', `[${section}]`); from = lines.length - 1; }
    let to = lines.findIndex((l, i) => i > from && /^\[[a-z0-9_]+\]\s*$/i.test(l.trim()));
    if (to < 0) to = lines.length;
    const re = new RegExp(`^\\s*${key}\\s*=`);
    const at = lines.findIndex((l, i) => i > from && i < to && re.test(l));
    if (value === null) { if (at >= 0) lines[at] = `; ${lines[at]}`; } else if (at >= 0) lines[at] = `${key} = ${value}`; else lines.splice(from + 1, 0, `${key} = ${value}`);
    return lines.join('\n');
}

async function ownServer(app, label, n) {
    const front = app.basePort + 96 + 2 * n > app.basePort + 99 ? app.basePort + 70 + 2 * n : app.basePort + 96 + 2 * n, back = front + 1;
    const origin = `http://127.0.0.1:${front}`, root = path.resolve(REPO, app.root);
    const db = `${app.db}_u01k4_${label}_${process.env.PROBE_RUN || 'x'}`.toLowerCase().replace(/[^a-z0-9_]/g, '');
    const file = (x) => outFile(`k4-${label}-${x}`);
    const cfg = file('config.inc.php'), logFile = file('server.log'), prepend = file('prepend.php'), cache = file('cache.d').replace(/\/?$/, '');
    const busy = await new Promise((ok) => { const s = net.connect(front, '127.0.0.1', () => { s.destroy(); ok(true); }); s.on('error', () => ok(false)); });
    if (busy) throw new Error(`port ${front} is taken`);
    const psql = (q) => execFileSync('psql', ['-X', '-tA', '-F', '|', '-d', db, '-c', q], {encoding: 'utf8'}).trim();
    execFileSync('dropdb', ['--if-exists', '--force', db]);
    execFileSync('createdb', [db]);
    execFileSync('bash', ['-c', `set -o pipefail; pg_dump --no-owner -d "${app.db}" | psql -X -q -v ON_ERROR_STOP=1 -d "${db}" >/dev/null`]);
    psql('delete from sessions');
    fs.writeFileSync(prepend, "<?php if (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https') { $_SERVER['HTTPS'] = 'on'; }\n");
    fs.mkdirSync(cache, {recursive: true});
    const [key, crt] = [file('tls.key'), file('tls.crt')];
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=127.0.0.1', '-keyout', key, '-out', crt], {stdio: 'ignore'});
    let ip = '127.0.0.1', child = null, fd = null;
    const relay = (tls) => (req, res) => {
        const up = http.request({host: '127.0.0.1', port: back, localAddress: ip, agent: false, method: req.method, path: req.url, headers: {...req.headers, 'x-forwarded-proto': tls ? 'https' : 'http', connection: 'close'}}, (r) => {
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
    const up = () => new Promise((ok) => { const r = http.get({host: '127.0.0.1', port: back, path: '/README.md', agent: false}, (x) => { x.resume(); ok(true); }); r.on('error', () => ok(false)); r.setTimeout(4000, () => { r.destroy(); ok(false); }); });
    async function stop() {
        if (!child) return;
        try { process.kill(-child.pid, 'SIGTERM'); } catch { /* gone */ }
        for (let i = 0; i < 40 && await up(); i++) await sleep(250);
        child = null; fs.closeSync(fd);
    }
    /** (Re)start the app with these keys over the fleet's own: [[section, key, value|null], …]. */
    async function start(keys = []) {
        await stop();
        let text = fs.readFileSync(path.resolve(REPO, app.configFile), 'utf8');
        for (const [s, k, v] of [['general', 'base_url', `"${origin}"`], ['database', 'name', db], ['cache', 'path', cache], ...keys]) text = setKey(text, s, k, v);
        fs.writeFileSync(cfg, text);
        fd = fs.openSync(logFile, 'a');
        child = spawn('php', ['-d', 'max_execution_time=120', '-d', `auto_prepend_file=${prepend}`, '-S', `127.0.0.1:${back}`, '-t', root],
            {cwd: root, detached: true, env: {...process.env, PHP_CLI_SERVER_WORKERS: '4', PKP_CONFIG_FILE: cfg, TEST_API_KEY: app.testApiKey}, stdio: ['ignore', fd, fd]});
        for (let i = 0; i < 60 && !(await up()); i++) await sleep(250);
        if (!(await up())) throw new Error('own server did not start');
    }
    async function close() {
        await stop().catch(() => {});
        door.close(); plain.closeAllConnections(); secure.closeAllConnections();
        execFileSync('dropdb', ['--if-exists', '--force', db]);
        for (const f of [cfg, prepend, key, crt, cache]) fs.rmSync(f, {force: true, recursive: true});
    }
    const mark = () => (fs.existsSync(logFile) ? fs.statSync(logFile).size : 0);
    return {
        origin, front, back, db, psql, start, stop, close, from: (x) => { ip = x; },
        app: {...app, baseURL: origin, port: front, db, url: (p) => `${origin}${p}`},
        mark, /** What the server wrote since `m`, its own connection and request lines left out. */
        since: (m) => (fs.existsSync(logFile) ? fs.readFileSync(logFile).subarray(m).toString('utf8').split('\n') : [])
            .filter((l) => l.trim() && !/:\d+ (Accepted|Closing|Closed without)/.test(l) && !/:\d+ \[[1-4]\d\d\]: \w+ /.test(l)).map((l) => l.slice(0, 400)),
    };
}

function toolkit(app, part) {
    const FILE = `k4-${part}-facts`;
    const t0 = Date.now();
    const log = (...a) => console.log(`[k4 ${app.name} ${part} +${Math.round((Date.now() - t0) / 1000)}s]`, ...a);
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
        record(`k4-${part}-${name}`, s);
        await shot(page, `k4-${part}-${name}`).catch(() => {});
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
        if (s) { o.snap = `k4-${part}-${name}`; if (s.notices && s.notices.length) o.notices = s.notices; o.text = flat(s.text && s.text.main, 260); }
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

module.exports = {REPO, T, DAY, sleep, flat, strip, pw, setKey, ownServer, toolkit, fs, path, http};
