// Helpers for the subdomain-journal sign-in walk (pkp-lib#4595). Requiring this runs nothing.
const fs = require('fs');
const http = require('http');
const path = require('path');

/**
 * Put the install's site on `siteHost` and the context `publicknowledge` on `journalHost`
 * (each with the fleet's port), as `config.inc.php` [general] base_url, base_url[index],
 * base_url[publicknowledge] and allowed_hosts. The fleet's reset writes the config afresh,
 * so this runs after every reset. `encryptCookies` turns [security] cookie_encryption on (its
 * line is commented out, off, in the default config). Returns the two origins.
 */
function hostConfig(app, {siteHost, journalHost, port = new URL(app.baseURL).port, encryptCookies = false}) {
    const site = `http://${siteHost}:${port}`;
    const journal = `http://${journalHost}:${port}`;
    addressConfig(app, {base: site, overrides: {index: site, publicknowledge: journal}, hosts: [siteHost, journalHost], port, encryptCookies});
    return {site, journal};
}

/** The same for any addresses: `base_url`, one `base_url[<path>]` per entry of `overrides`, the allowed `hosts`. */
function addressConfig(app, {base, overrides = {}, hosts, port, encryptCookies = false}) {
    const lines = fs.readFileSync(app.configFile, 'utf8').split('\n');
    const out = [];
    for (const line of lines) {
        if (/^base_url\[(index|publicknowledge)\]\s*=/.test(line)) {
            continue;
        }
        if (/^base_url\s*=/.test(line)) {
            out.push(`base_url = "${base}"`, ...Object.entries(overrides).map(([ctx, url]) => `base_url[${ctx}] = "${url}"`));
            continue;
        }
        if (/^;?\s*cookie_encryption\s*=/.test(line)) {
            out.push(encryptCookies ? 'cookie_encryption = On' : '; cookie_encryption = On');
            continue;
        }
        if (/^allowed_hosts\s*=/.test(line)) {
            const all = [...hosts, '127.0.0.1'].flatMap((h) => [h, `${h}:${port}`]);
            out.push(`allowed_hosts = '${JSON.stringify(all)}'`);
            continue;
        }
        out.push(line);
    }
    fs.writeFileSync(app.configFile, out.join('\n'));
}

/** Chromium switches that send the made-up names to this machine (no /etc/hosts edit). */
function resolverArgs(...domains) {
    return [`--host-resolver-rules=${domains.map((d) => `MAP *.${d} 127.0.0.1, MAP ${d} 127.0.0.1`).join(', ')}`];
}

/** The browser's cookies whose name is the install's session cookie, by domain (value cut to 8 chars, days left). */
async function sessionCookies(page, cookieName) {
    return (await page.context().cookies())
        .filter((c) => c.name === cookieName)
        .map((c) => ({domain: c.domain, path: c.path, value: c.value.slice(0, 8), days: c.expires < 0 ? 'session' : Math.round((c.expires - Date.now() / 1000) / 864) / 100}));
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
 * Host header kept. `prefixes` ({host: path}) names other hosts; one left out is passed on as it is.
 * Returns the server (close() it). `log`, an array, gets each page request's
 * session cookies in the order the browser sent them (name `cookie`, values cut to 8 chars) and the
 * whole `Set-Cookie` line of an expiry.
 */
function rewriteProxy(app, {journalHost, siteHost = 'site.test', contextPath = 'publicknowledge', prefixes = {[journalHost]: contextPath, [siteHost]: 'index'}, port, log = null, cookie = null}) {
    const target = new URL(app.baseURL);
    const root = path.resolve(app.root);
    const server = http.createServer((req, res) => {
        const host = (req.headers.host || '').replace(/:\d+$/, '');
        let url = req.url;
        const pathname = url.split('?')[0];
        const prefix = prefixes[host];
        if (prefix && !pathname.startsWith('/index.php')) {
            const file = path.join(root, decodeURIComponent(pathname));
            const isFile = pathname !== '/' && file.startsWith(root) && fs.existsSync(file) && fs.statSync(file).isFile();
            if (!isFile) url = `/index.php/${prefix}${url}`;
        }
        const up = http.request({host: target.hostname, port: target.port, method: req.method, path: url, headers: req.headers}, (r) => {
            res.writeHead(r.statusCode, r.headers);
            r.pipe(res);
            if (log && /text\/html/.test(req.headers.accept || '') && !/\$\$\$call\$\$\$|\/api\//.test(req.url)) {
                log.push({
                    request: `${req.method} ${r.statusCode} ${host}${req.url}`,
                    sent: (req.headers.cookie || '').split('; ').filter((c) => c.startsWith(`${cookie}=`)).map((c) => c.slice(cookie.length + 1, cookie.length + 9)),
                    set: (r.headers['set-cookie'] || []).filter((c) => c.startsWith(`${cookie}=`)).map((c) => `${c.slice(cookie.length + 1, cookie.length + 9)} ${(c.match(/domain=([^;]+)/i) || [])[1]}`),
                    expired: (r.headers['set-cookie'] || []).filter((c) => c.startsWith(`${cookie}=deleted`)),
                });
            }
        });
        up.on('error', (e) => { res.writeHead(502); res.end(String(e)); });
        req.pipe(up);
    });
    return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

/** Per-app screen words. */
const WORDS = {
    ojs: {noun: 'Journal', hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'},
    omp: {noun: 'Press', hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press'},
    ops: {noun: 'Server', hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server'},
};

/** Administration › Site Settings › "Site Setup" › "Languages" as `admin` (signed in): French "Enable" off, "OK". */
async function oneSiteLanguage(page) {
    const {SiteLanguagesList} = require('../../../pages/LanguagesPages.js');
    const list = new SiteLanguagesList(page);
    await list.goto();
    const box = list.enableBox('fr_CA');
    if (await box.isChecked()) {
        await box.click();
        const q = page.getByRole('dialog').last();
        await q.waitFor({state: 'visible'});
        await list.answer((await q.getByRole('heading').first().innerText()).trim(), 'OK');
        await list.reload();
    }
    return {frenchEnabled: await list.enableBox('fr_CA').isChecked()};
}

/** Administration › Hosted Journals (Presses, Servers) › "Create …" as `admin` (signed in), enabled, saved. Returns the save's status. */
async function secondContext(page, app, {name, initials, path: urlPath, email}) {
    const {HostedJournalsPage} = require('../../../pages/HostedJournalsPages.js');
    const hosted = new HostedJournalsPage(page, WORDS[app.name]);
    await hosted.goto();
    const win = await hosted.openCreate();
    await win.type(win.title('en'), name);
    await win.type(win.initials('en'), initials);
    await win.type(win.contactName, name);
    await win.type(win.contactEmail, email);
    await win.country.selectOption({label: 'Canada'});
    await win.type(win.path, urlPath);
    if (await win.languageBox('en').count()) {
        await win.setBox(win.languageBox('en'), true);
        await win.setBox(win.primaryChoice('en'), true);
    }
    await win.setBox(win.enableBox, true);
    const r = await win.pressSave();
    await page.waitForURL(/\/admin\/wizard\/\d+/, {timeout: 30_000}).catch(() => {});
    return r.status();
}

/** Apply or take out a fix in the middle of a walk (`bin/try-fix.js`): only under the exclusive app lock. */
function tryFix(app, action, diff) {
    const {execFileSync} = require('child_process');
    const root = path.resolve(__dirname, '../../../../..');
    return execFileSync('node', [path.join(root, 'bin/try-fix.js'), action, path.resolve(root, diff), app.name], {cwd: root, encoding: 'utf8'});
}

module.exports = {hostConfig, addressConfig, tryFix, rewriteProxy, resolverArgs, sessionCookies, cookieName, WORDS, oneSiteLanguage, secondContext};
