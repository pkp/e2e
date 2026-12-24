// Helpers for the base_url[index] walk (pkp-lib#13713). Requiring this runs nothing.
const fs = require('fs');
const http = require('http');
const path = require('path');

/**
 * Write the [general] address lines a walk needs into the install's config: `base_url` (its own
 * unless given), one `base_url[<path>]` per entry of `overrides`, and any extra allowed hosts;
 * `passwordTimeout` sets [security] password_timeout (`main` only) in minutes, 0 when left out.
 * Overrides an earlier call wrote are dropped first. A fleet's reset writes the config afresh.
 */
function setAddresses(app, {base, overrides = {}, hosts = [], passwordTimeout = 0} = {}) {
    const out = [];
    for (const line of fs.readFileSync(app.configFile, 'utf8').split('\n')) {
        if (/^base_url\[[^\]]+\]\s*=/.test(line)) continue;
        if (/^base_url\s*=/.test(line)) {
            out.push(base ? `base_url = "${base}"` : line);
            for (const [ctx, url] of Object.entries(overrides)) out.push(`base_url[${ctx}] = "${url}"`);
            continue;
        }
        if (/^;?\s*password_timeout\s*=/.test(line)) {
            out.push(`password_timeout = ${passwordTimeout}`);
            continue;
        }
        if (hosts.length && /^allowed_hosts\s*=/.test(line)) {
            const own = new URL(app.baseURL);
            out.push(`allowed_hosts = '${JSON.stringify([own.hostname, own.host, ...hosts])}'`);
            continue;
        }
        out.push(line);
    }
    fs.writeFileSync(app.configFile, out.join('\n'));
}

/**
 * The web server's rewrite the config's own example (base_url[index] = http://www.example.com)
 * needs: on each host of `prefixes` ({'site.test': 'index', …}) a path that is neither
 * /index.php… nor a file of the app goes to /index.php/<prefix><path>. Forwards to the install's server with the Host header kept. Returns the server (close() it).
 */
function rewriteProxy(app, port, prefixes) {
    const target = new URL(app.baseURL);
    const root = path.resolve(app.root);
    const server = http.createServer((req, res) => {
        let url = req.url;
        const pathname = url.split('?')[0];
        const prefix = prefixes[(req.headers.host || '').replace(/:\d+$/, '')];
        if (prefix && !pathname.startsWith('/index.php')) {
            const file = path.join(root, decodeURIComponent(pathname));
            const isFile = pathname !== '/' && file.startsWith(root) && fs.existsSync(file) && fs.statSync(file).isFile();
            if (!isFile) url = `/index.php/${prefix}${url}`;
        }
        const up = http.request({host: target.hostname, port: target.port, method: req.method, path: url, headers: req.headers}, (r) => {
            res.writeHead(r.statusCode, r.headers);
            r.pipe(res);
        });
        up.on('error', (e) => { res.writeHead(502); res.end(String(e)); });
        req.pipe(up);
    });
    return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

/** Every page navigation of the browser from now on: `METHOD status address`, redirects included. */
function navigations(page) {
    const list = [];
    page.on('response', (r) => {
        const q = r.request();
        if (q.isNavigationRequest() && q.frame() === page.mainFrame()) list.push(`${q.method()} ${r.status()} ${r.url()}`);
    });
    return {take: () => list.splice(0)};
}

module.exports = {setAddresses, rewriteProxy, navigations};
