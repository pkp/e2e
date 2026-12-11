// Helpers for the subdomain-journal sign-in walk (pkp-lib#4595). Requiring this runs nothing.
const fs = require('fs');
const http = require('http');
const path = require('path');

/**
 * Put the install's site on `siteHost` and the context `publicknowledge` on `journalHost`
 * (each with the fleet's port), as `config.inc.php` [general] base_url, base_url[index],
 * base_url[publicknowledge] and allowed_hosts. The fleet's reset writes the config afresh,
 * so this runs after every reset. Returns the two origins.
 */
function hostConfig(app, {siteHost, journalHost, port = new URL(app.baseURL).port}) {
    const site = `http://${siteHost}:${port}`;
    const journal = `http://${journalHost}:${port}`;
    const lines = fs.readFileSync(app.configFile, 'utf8').split('\n');
    const out = [];
    for (const line of lines) {
        if (/^base_url\[(index|publicknowledge)\]\s*=/.test(line)) {
            continue;
        }
        if (/^base_url\s*=/.test(line)) {
            out.push(`base_url = "${site}"`, `base_url[index] = "${site}"`, `base_url[publicknowledge] = "${journal}"`);
            continue;
        }
        if (/^allowed_hosts\s*=/.test(line)) {
            const hosts = [siteHost, `${siteHost}:${port}`, journalHost, `${journalHost}:${port}`, '127.0.0.1', `127.0.0.1:${port}`];
            out.push(`allowed_hosts = '${JSON.stringify(hosts)}'`);
            continue;
        }
        out.push(line);
    }
    fs.writeFileSync(app.configFile, out.join('\n'));
    return {site, journal};
}

/** Chromium switches that send the made-up names to this machine (no /etc/hosts edit). */
function resolverArgs(...domains) {
    return [`--host-resolver-rules=${domains.map((d) => `MAP *.${d} 127.0.0.1, MAP ${d} 127.0.0.1`).join(', ')}`];
}

/** The browser's cookies whose name is the install's session cookie, by domain (value cut to 8 chars). */
async function sessionCookies(page, cookieName) {
    return (await page.context().cookies())
        .filter((c) => c.name === cookieName)
        .map((c) => ({domain: c.domain, path: c.path, value: c.value.slice(0, 8)}));
}

/** The install's session cookie name, read from its config. */
function cookieName(app) {
    const m = fs.readFileSync(app.configFile, 'utf8').match(/^session_cookie_name\s*=\s*"?([^"\s]+)"?/m);
    return m ? m[1] : null;
}

/**
 * The web server's rewrite a base_url override needs (what an Apache or nginx rule does on a
 * real install): a request to `journalHost` for a path that is neither `/index.php…` nor a file
 * of the app root goes to `/index.php/<contextPath><path>`, and one to `siteHost` the same way
 * to `/index.php/index<path>`. Listens on `port` and forwards to the fleet's own server with the
 * Host header kept. Returns the server (close() it).
 */
function rewriteProxy(app, {journalHost, siteHost = 'site.test', contextPath = 'publicknowledge', port}) {
    const target = new URL(app.baseURL);
    const root = path.resolve(app.root);
    const server = http.createServer((req, res) => {
        const host = (req.headers.host || '').replace(/:\d+$/, '');
        let url = req.url;
        const pathname = url.split('?')[0];
        const prefix = host === journalHost ? contextPath : host === siteHost ? 'index' : null;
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

module.exports = {hostConfig, rewriteProxy, resolverArgs, sessionCookies, cookieName};
