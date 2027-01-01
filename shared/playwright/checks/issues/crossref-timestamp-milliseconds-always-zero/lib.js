// Helpers of walk.js (issue report docs/issues/pkp-lib-13042-crossref-timestamp-milliseconds-always-zero.md).
// Requiring this file runs nothing. setupCrossref and exportDois follow
// ../crossref-export-fails-on-sandbox-orcid/lib.js, copied so this folder stays self-contained.
const fs = require('fs');
const http = require('http');
const net = require('net');
const path = require('path');

const T = 30_000;
const REPO = path.resolve(__dirname, '../../../../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

// The hosts the Crossref 5.4.0 schema and its imports are fetched from; nothing else leaves the machine.
const SCHEMA_HOSTS = ['www.crossref.org', 'www.w3.org'];

/**
 * 3.5 checks an export against the schema on crossref.org before it gives the file, and the test install's
 * `[proxy]` is a dead port. This starts a proxy on 127.0.0.1 that lets GETs of the schema hosts through, refuses
 * every other address, and points the fleet's config at it. Returns {seen, close}; close() puts the config back.
 */
async function schemaProxy(app) {
    const seen = [];
    const tunnels = [];
    const allowed = (host) => SCHEMA_HOSTS.includes(host);
    const server = http.createServer((req, res) => {
        let u = null;
        try { u = new URL(req.url); } catch (e) { /* not a proxy request */ }
        const ok = Boolean(u) && req.method === 'GET' && u.protocol === 'http:' && allowed(u.hostname);
        seen.push(`${ok ? 'passed' : 'refused'} ${req.method} ${u ? u.host + u.pathname : '?'}`);
        if (!ok) { res.writeHead(403); res.end(); return; }
        http.get({host: u.hostname, path: u.pathname, headers: {Host: u.hostname, Connection: 'close'}, timeout: T}, (up) => {
            res.writeHead(up.statusCode, up.headers);
            up.pipe(res);
        }).on('error', () => { res.writeHead(502); res.end(); });
    });
    server.on('connect', (req, socket) => {
        const [host, port] = req.url.split(':');
        const ok = allowed(host) && port === '443';
        seen.push(`${ok ? 'passed' : 'refused'} CONNECT ${req.url}`);
        socket.on('error', () => {});
        if (!ok) { socket.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; }
        const up = net.connect(443, host, () => {
            socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
            up.pipe(socket);
            socket.pipe(up);
        });
        up.on('error', () => socket.destroy());
        tunnels.push(socket, up);
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const file = path.resolve(REPO, app.configFile);
    const before = fs.readFileSync(file, 'utf8');
    const address = `http://127.0.0.1:${server.address().port}`;
    fs.writeFileSync(file, before.replace(/^(https?_proxy) = .*$/gm, `$1 = "${address}"`));
    return {
        seen,
        close() {
            fs.writeFileSync(file, before);
            tunnels.forEach((t) => t.destroy());
            server.closeAllConnections();
            server.close();
        },
    };
}

/** Steps 2-4: the plugin on; DOIs › "Setup": "Issues" ticked where offered, the prefix; "Registration": Crossref. */
async function setupCrossref(page, app) {
    const {DoiSettings} = require('../../../pages/DoisPages.js');
    const s = new DoiSettings(page, app.contextPath);
    const out = {};
    await s.gotoPlugins('crossrefplugin');
    if (!(await s.pluginBox('crossrefplugin').isChecked())) await s.setPluginEnabled('crossrefplugin', true);
    await s.goto('Setup');
    if (app.name === 'ojs') await s.kindBox('Issues').check();
    out.kinds = await s.kinds();
    await s.prefixBox().fill('10.1234');
    out.setupSave = (await s.save(s.setup)).status();
    await s.goto('Registration');
    await s.chooseAgency('Crossref');
    await s.field('depositorName').fill('Public Knowledge Project');
    await s.field('depositorEmail').fill('dbarnes@mailinator.com');
    out.automaticDeposit = await s.automaticDepositBox().isChecked().catch(() => null);
    out.registrationSave = (await s.save(s.registration)).status();
    return out;
}

/** Steps 6-7: one work ticked, "Export DOIs" and its window's "Export DOIs"; the file saved and its head read. */
async function exportOne(page, app, id, to) {
    const {DoisPage} = require('../../../pages/DoisPages.js');
    const dois = new DoisPage(page, app.contextPath);
    await dois.goto();
    await dois.row(id).waitFor({timeout: T});
    await dois.tick([id]);
    const win = await dois.chooseBulkAction('Export DOIs');
    const answered = page.waitForResponse((r) => /\/dois\/submissions\/export/.test(r.url()) && r.request().method() !== 'GET', {timeout: 90_000});
    const download = page.waitForEvent('download', {timeout: 90_000}).catch(() => null);
    await win.getByRole('button', {name: 'Export DOIs', exact: true}).click();
    const r = await answered;
    const out = {status: r.status(), answered: new Date().toISOString()};
    if (r.status() !== 200) return {...out, body: flat(await r.text().catch(() => ''), 900)};
    const d = await download;
    if (!d) return {...out, file: null};
    await d.saveAs(to);
    const xml = fs.readFileSync(to, 'utf8');
    const one = (name) => (xml.match(new RegExp(`<${name}>([^<]*)</${name}>`)) || [])[1] || null;
    const timestamp = one('timestamp');
    return {
        ...out,
        file: d.suggestedFilename(),
        saved: path.relative(REPO, to),
        batchId: one('doi_batch_id'),
        timestamp,
        digits: timestamp ? timestamp.length : 0,
        milliseconds: timestamp ? timestamp.slice(14) : null,
        issueDoi: (xml.match(/<journal_issue>[\s\S]*?<\/journal_issue>/g) || []).map((i) => (i.match(/<doi>([^<]*)<\/doi>/) || [])[1] || null),
    };
}

/** The file without the two values that name the moment it was made. */
const withoutMoment = (xml) =>
    xml.replace(/<timestamp>[^<]*<\/timestamp>/, '<timestamp/>').replace(/(<doi_batch_id>[^<]*_)\d+(<\/doi_batch_id>)/, '$1$2');

module.exports = {T, REPO, sleep, flat, schemaProxy, setupCrossref, exportOne, withoutMoment};
