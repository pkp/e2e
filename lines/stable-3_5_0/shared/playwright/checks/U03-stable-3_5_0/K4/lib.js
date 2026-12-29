// Helpers of k4.js beside it. Requiring this file runs nothing; no assertions, only reads. The Password, Notifications and
// API Key reads are main's (checks/U03/SW3/lib.js): the screens are the same on this version.
// ownServer(): an installation of the script's own (a copy of the fleet's database and of its configuration file, a `php -S`
// on basePort + 78), for what no other agent's context may meet: another minimum password length, one journal, no API secret.
const fs = require('fs');
const net = require('net');
const http = require('http');
const path = require('path');
const {spawn, execFileSync} = require('child_process');
const {launch, screen, shot, record, idle, outFile} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../../../..');
const S = require(path.join(REPO, 'shared/playwright/checks/U03/SW3/lib.js'));
const {sleep, flat} = S;
const strip = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').slice(0, 220);

/** A browser whose dialogs are answered by `b.answer` and whose dialogs, script errors and requests are kept. */
async function browser(app, label) {
    const b = await launch(app);
    Object.assign(b, {label, answer: 'accept', dialogs: [], errors: [], calls: []});
    const hook = (page) => {
        page.on('dialog', async (d) => {
            const a = d.type() === 'beforeunload' ? 'accept' : b.answer;
            b.dialogs.push(`${d.type()}: ${flat(d.message(), 200)} -> ${a}`);
            await (a === 'accept' ? d.accept() : d.dismiss()).catch(() => {});
        });
        page.on('pageerror', (e) => b.errors.push(flat(e.message || String(e), 200)));
    };
    hook(b.page);
    b.context = b.page.context();
    b.context.on('page', hook);
    b.context.on('response', (r) => {
        if (!/\$\$\$call\$\$\$|\/api\/v1\/|\/login|\/user\/profile/.test(r.url()) || /\.(js|css|png|svg|woff2?)(\?|$)/.test(r.url())) return;
        const q = r.request();
        b.calls.push(`${q.method()}${q.headers()['x-http-method-override'] ? `(${q.headers()['x-http-method-override']})` : ''} ${r.status()} ${strip(r.url())}${r.status() >= 300 && r.status() < 400 ? ` -> ${strip(r.headers().location).slice(0, 90)}` : ''} [${(r.headers()['content-type'] || '').split(';')[0]}]`);
    });
    /** Run one press and read what came with it in `ms`, never waiting for jQuery (an ended session may never settle). */
    b.press = async (fn, ms = 5000) => {
        const m = [b.dialogs.length, b.errors.length, b.calls.length];
        let error = null, value;
        try { value = await fn(); } catch (e) { error = flat(String(e.message || e), 250); }
        await sleep(ms);
        return {error, value, dialogs: b.dialogs.slice(m[0]), scriptErrors: b.errors.slice(m[1]), calls: b.calls.slice(m[2]).slice(0, 8)};
    };
    return b;
}

/** screen() + PNG, bounded: a page whose script is stuck still gets its text and its PNG. */
async function snap(page, name, ms = 12000) {
    let s = await Promise.race([screen(page).catch((e) => ({url: page.url(), error: flat(String(e), 200)})), sleep(ms).then(() => null)]);
    if (!s) s = {url: page.url(), unsettled: true, text: {main: await page.locator('main').first().innerText({timeout: 3000}).catch(() => null)}};
    record(name, s);
    await shot(page, name).catch(() => {});
    return {file: name, notices: s.notices, unsettled: s.unsettled || undefined};
}

/** The Profile page as it stands: open tab, its form, text, spinner, page notice (bounded reads). */
async function profileState(page) {
    const panel = page.locator('#profileTabs .ui-tabs-panel[aria-hidden="false"]').first();
    return {
        url: strip(page.url()),
        openTab: flat(await page.locator('#profileTabs > ul > li[aria-selected="true"] > a').first().innerText({timeout: 1500}).catch(() => null), 40),
        forms: await panel.locator('form').evaluateAll((f) => f.map((x) => x.id)).catch(() => null),
        text: flat(await panel.innerText({timeout: 1500}).catch(() => null), 140),
        spinners: await page.locator('#profileTabs .pkp_spinner.is_visible:visible').count().catch(() => null),
        toast: await S.toastNow(page),
        loginForm: await page.locator('form#login').count().catch(() => null),
    };
}

/** The Password tab: the three boxes typed, "Save" pressed, and the tab, its lines and the page notice right after.
 *  The boxes keep their maxlength of 32 (`longer-than-32` reads it): a caller with a longer password removes it first (users.md "Maxlength trap"). */
async function trySave(page, profile, a, b, c) {
    await S.typePasswords(profile, a, b, c);
    const r = await S.savePassword(page, profile);
    const s = r.state;
    return {sent: r.requests.length, toasts: r.toasts, notice: s.notice, line: s.newPasswordLine && s.newPasswordLine.text,
        labels: (s.subLabels || []).map((l) => `${(l.for || '').replace(/-.*/, '')}${/error/.test(l.cls) ? '!' : ''}=${l.text}`),
        boxes: [s.oldPassword, s.password, s.password2].map((v) => (v == null ? null : v.length))};
}

/** A sign-in typed on the Login page of a browser of its own (the one at hand keeps its session). */
async function typedSignIn2(b, app, contextPath, username, password) {
    const c = await launch(app);
    try { return await S.typedSignIn(c.page, app, contextPath, username, password); } finally { await c.close(); }
}

function setKey(text, section, key, value) {
    const lines = text.split('\n');
    const from = lines.findIndex((l) => l.trim() === `[${section}]`);
    let to = lines.findIndex((l, i) => i > from && /^\[[a-z0-9_]+\]\s*$/i.test(l.trim()));
    if (to < 0) to = lines.length;
    const at = lines.findIndex((l, i) => i > from && i < to && new RegExp(`^\\s*${key}\\s*=`).test(l));
    if (at >= 0) lines[at] = `${key} = ${value}`; else lines.splice(from + 1, 0, `${key} = ${value}`);
    return lines.join('\n');
}

async function ownServer(app) {
    const port = app.basePort + 78, origin = `http://127.0.0.1:${port}`, root = path.resolve(REPO, app.root);
    const db = `${app.db}_u03k4_${process.env.PROBE_RUN || 'x'}`.toLowerCase().replace(/[^a-z0-9_]/g, '');
    const cfg = outFile('own-config.inc.php'), logFile = outFile('own-server.log'), cache = outFile('own-cache.d').replace(/\/?$/, '');
    if (await new Promise((ok) => { const s = net.connect(port, '127.0.0.1', () => { s.destroy(); ok(true); }); s.on('error', () => ok(false)); })) throw new Error(`port ${port} is taken`);
    const psql = (q) => execFileSync('psql', ['-X', '-tA', '-F', '|', '-d', db, '-c', q], {encoding: 'utf8'}).trim();
    execFileSync('dropdb', ['--if-exists', '--force', db]);
    execFileSync('createdb', [db]);
    execFileSync('bash', ['-c', `set -o pipefail; pg_dump --no-owner -d "${app.db}" | psql -X -q -v ON_ERROR_STOP=1 -d "${db}" >/dev/null`]);
    fs.mkdirSync(cache, {recursive: true});
    let text = fs.readFileSync(path.resolve(REPO, app.configFile), 'utf8');
    for (const [s, k, v] of [['general', 'base_url', `"${origin}"`], ['database', 'name', db], ['cache', 'path', cache]]) text = setKey(text, s, k, v);
    const write = (t) => fs.writeFileSync(cfg, t);
    write(text);
    const fd = fs.openSync(logFile, 'a');
    const child = spawn('php', ['-d', 'max_execution_time=120', '-S', `127.0.0.1:${port}`, '-t', root],
        {cwd: root, detached: true, env: {...process.env, PHP_CLI_SERVER_WORKERS: '4', PKP_CONFIG_FILE: cfg, TEST_API_KEY: app.testApiKey}, stdio: ['ignore', fd, fd]});
    const up = () => new Promise((ok) => { const r = http.get(`${origin}/README.md`, (x) => { x.resume(); ok(true); }); r.on('error', () => ok(false)); });
    for (let i = 0; i < 60 && !(await up()); i++) await sleep(250);
    return {
        origin, db, psql, app: {...app, baseURL: origin, port, db, url: (p) => `${origin}${p}`},
        /** The API secret emptied, or put back. */
        secret: (on) => write(on ? text : setKey(text, 'security', 'api_key_secret', '""')),
        close() {
            try { process.kill(-child.pid, 'SIGTERM'); } catch { /* gone */ }
            fs.closeSync(fd);
            execFileSync('dropdb', ['--if-exists', '--force', db]);
            for (const f of [cfg, cache]) fs.rmSync(f, {force: true, recursive: true});
        },
    };
}

module.exports = {...S, REPO, strip, browser, snap, profileState, trySave, typedSignIn2, ownServer, idle};
