// Helpers for walk.js (pkp-lib#7163). Requiring this file runs nothing.
const fs = require('fs');
const http = require('http');
const path = require('path');

const T = 30_000;
const flat = (s, n = 300) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** Per-app screen words. */
const WORDS = {
    ojs: {noun: 'Journal', hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal', wizard: {settings: 'Journal Settings', journal: 'Journal'}},
    omp: {noun: 'Press', hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press', wizard: {settings: 'Setup', journal: 'Press'}},
    ops: {noun: 'Server', hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server', wizard: {settings: 'Server Settings', journal: 'Server'}},
};

/**
 * Write the [general] address lines into the install's config: `base_url`, one
 * `base_url[<path>]` per entry of `overrides`, `allowed_hosts` and `restful_urls`.
 * Overrides an earlier call wrote are dropped. A fleet's reset writes the config afresh.
 */
function setAddresses(app, {base, overrides = {}, hosts, restful = false}) {
    const out = [];
    for (const line of fs.readFileSync(app.configFile, 'utf8').split('\n')) {
        if (/^base_url\[[^\]]+\]\s*=/.test(line)) continue;
        if (/^base_url\s*=/.test(line)) {
            out.push(`base_url = "${base}"`, ...Object.entries(overrides).map(([k, u]) => `base_url[${k}] = "${u}"`));
        } else if (/^allowed_hosts\s*=/.test(line)) {
            out.push(`allowed_hosts = '${JSON.stringify(hosts)}'`);
        } else if (/^restful_urls\s*=/.test(line)) {
            out.push(`restful_urls = ${restful ? 'On' : 'Off'}`);
        } else {
            out.push(line);
        }
    }
    fs.writeFileSync(app.configFile, out.join('\n'));
}

/**
 * The web server of an install whose journal answers on a bare domain of its own: on each host of
 * `prefixes` ({'site.test': 'index', …}) a path that is neither /index.php… nor a file of the app goes
 * to /index.php/<prefix><path>. `cors` adds the headers of pkp-lib#7163's Apache configuration and
 * answers OPTIONS itself; `hideHost` sends the app `Host: <hideHost>` and no X-Forwarded-Host (a proxy
 * that keeps the public name to itself). Returns the server (close() it).
 */
function rewriteProxy(app, port, prefixes, {cors = false, hideHost = null} = {}) {
    const target = new URL(app.baseURL);
    const root = path.resolve(app.root);
    const allow = cors
        ? {
              'access-control-allow-origin': '*',
              'access-control-allow-headers': 'Content-Type, X-Csrf-Token, X-Http-Method-Override',
              'access-control-allow-methods': 'HEAD, POST, GET, OPTIONS, PUT, DELETE',
          }
        : {};
    const server = http.createServer((req, res) => {
        if (cors && req.method === 'OPTIONS') {
            res.writeHead(200, allow);
            res.end();
            return;
        }
        let url = req.url;
        const pathname = url.split('?')[0];
        const prefix = prefixes[(req.headers.host || '').replace(/:\d+$/, '')];
        if (prefix && !pathname.startsWith('/index.php')) {
            const file = path.join(root, decodeURIComponent(pathname));
            const isFile = pathname !== '/' && file.startsWith(root) && fs.existsSync(file) && fs.statSync(file).isFile();
            if (!isFile) url = `/index.php/${prefix}${url}`;
        }
        const headers = hideHost ? {...req.headers, host: hideHost} : req.headers;
        const up = http.request({host: target.hostname, port: target.port, method: req.method, path: url, headers}, (r) => {
            res.writeHead(r.statusCode, {...r.headers, ...allow});
            r.pipe(res);
        });
        up.on('error', (e) => {
            res.writeHead(502);
            res.end(String(e));
        });
        req.pipe(up);
    });
    return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

/** Chromium switches that send made-up names to this machine (no /etc/hosts edit). */
function resolverArgs(...names) {
    return [`--host-resolver-rules=${names.map((n) => `MAP ${n} 127.0.0.1`).join(', ')}`];
}

/**
 * The page's saves and list requests from now on, answered or refused by the browser, and the
 * console's lines about a refused one. `mark()` / `since(m)` slice them.
 */
function watch(page) {
    const calls = [];
    const wanted = (q) => q.method() !== 'GET' || /\$\$\$call\$\$\$/.test(q.url());
    const noise = (u) => /fetch-notification|notification\/fetch|keepAlive/i.test(u);
    page.on('response', async (r) => {
        if (!wanted(r.request()) || noise(r.url())) return;
        const row = {status: r.status(), method: r.request().method(), url: r.url().replace(/\?.*$/, '')};
        calls.push(row);
        if (r.status() >= 400) row.body = flat(await r.text().catch(() => ''), 300);
    });
    page.on('requestfailed', (q) => {
        if (wanted(q) && !noise(q.url())) calls.push({failed: q.failure() && q.failure().errorText, method: q.method(), url: q.url().replace(/\?.*$/, '')});
    });
    page.on('console', (m) => {
        if (/CORS|Access-Control/.test(m.text())) calls.push({console: flat(m.text(), 400)});
    });
    return {mark: () => calls.length, since: (m) => calls.slice(m)};
}

/** Press a form's "Save": the words beside the button as they changed, and the requests. Never throws. */
async function saveForm(page, form, w, ms = 3_000) {
    const m = w.mark();
    const status = [];
    try {
        await form.getByRole('button', {name: 'Save', exact: true}).last().click({timeout: 10_000});
    } catch (e) {
        return {error: flat(e.message, 200)};
    }
    const start = Date.now();
    while (Date.now() - start < ms) {
        const st = (
            await form
                .locator('[role="status"]')
                .evaluateAll((es) => es.map((e) => e.innerText.trim()).filter(Boolean))
                .catch(() => [])
        ).join(' / ');
        if (st && status[status.length - 1] !== st) status.push(st);
        await page.waitForTimeout(100).catch(() => {});
    }
    return {status, requests: w.since(m)};
}

/** A Settings Wizard side tab's form: press the tabs, return the form. */
async function openForm(page, sideId) {
    await page.locator('#setup-button').first().click();
    await page.locator(`#${sideId}-button`).first().click();
    const form = page.locator(`[role="tabpanel"]#${sideId} form`).first();
    await form.waitFor({state: 'visible', timeout: T});
    return form;
}

/** A legacy list as drawn: how many rows, and its words. */
async function list(page, containerSel) {
    const box = page.locator(containerSel);
    await box.locator('tr.gridRow').first().waitFor({state: 'attached', timeout: 8_000}).catch(() => {});
    return {rows: await box.locator('tr.gridRow').count(), text: flat(await box.innerText().catch(() => null), 160)};
}

module.exports = {T, flat, WORDS, setAddresses, rewriteProxy, resolverArgs, watch, saveForm, openForm, list};
