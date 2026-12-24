// U04 on stable-3_5_0, claim check chunk K3: a local stand-in for ORCID, run as its own process by k3.js part
// `runner`. An HTTP proxy on 127.0.0.1:<port> the fleet's [proxy] lines point at; it answers POST /oauth/revoke with 200
// and everything else with 404, and writes one JSON line per request to --json: the host, the path, the names of the
// form's fields and what "token" held (never the client secret). Nothing here reaches ORCID, and nothing may.
// The certificate comes from the throwaway CA in --dir (`ensureCa` of main's token stand-in).
const fs = require('fs');
const http = require('http');
const path = require('path');
const tls = require('tls');
const {execFileSync} = require('child_process');
const {ensureCa} = require('../../../../../../../shared/playwright/checks/sync/pkp-lib-13493/orcid-token-stub');

const args = process.argv.slice(2);
const value = (flag) => args[args.indexOf(flag) + 1];
const dir = path.resolve(value('--dir'));
const port = Number(value('--port'));
const jsonFile = value('--json');
const ca = ensureCa(dir);
const key = fs.readFileSync(ca.leafKey);
const contexts = new Map();
const add = (e) => fs.appendFileSync(jsonFile, `${JSON.stringify({at: new Date().toISOString(), ...e})}\n`);

function certificate(host) {
    if (!/^[a-z0-9.-]+$/i.test(host)) throw new Error(`not a host name: ${host}`);
    const cert = path.join(ca.dir, `k3-${port}-${host}.pem`);
    if (!fs.existsSync(cert)) {
        const csr = `${cert}.csr`; const ext = `${cert}.ext`;
        const run = (a) => execFileSync('openssl', a, {stdio: ['ignore', 'pipe', 'pipe']});
        run(['req', '-new', '-key', ca.leafKey, '-subj', `/CN=${host}`, '-out', csr]);
        fs.writeFileSync(ext, `subjectAltName=DNS:${host}\nbasicConstraints=CA:FALSE\nkeyUsage=digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\n`);
        run(['x509', '-req', '-in', csr, '-CA', ca.caFile, '-CAkey', ca.caKey, '-set_serial', String(Date.now()), '-days', '30', '-sha256', '-extfile', ext, '-out', cert]);
        fs.rmSync(csr); fs.rmSync(ext);
    }
    return fs.readFileSync(cert);
}
const inner = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
        const form = new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
        const p = new URL(req.url, 'https://x').pathname;
        const status = p === '/oauth/revoke' && req.method === 'POST' ? 200 : 404;
        add({method: req.method, host: req.socket.stubHost, path: p, status, fields: [...form.keys()], token: form.has('token') ? form.get('token') : '(field absent)'});
        res.writeHead(status, {'Content-Type': 'application/json', 'Content-Length': 2, Connection: 'close'}); res.end('{}');
    });
});
const outer = http.createServer((req, res) => { add({method: req.method, host: 'plain', path: req.url, status: 404}); res.writeHead(404); res.end(); });
outer.on('connect', (req, socket, head) => {
    const host = String(req.url).replace(/:\d+$/, '');
    socket.on('error', () => {});
    try { if (!contexts.has(host)) contexts.set(host, tls.createSecureContext({key, cert: certificate(host)})); }
    catch (e) { add({method: 'CONNECT', host, path: String(e.message).split('\n')[0], status: 502}); socket.end('HTTP/1.1 502 Bad Gateway\r\n\r\n'); return; }
    socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    if (head && head.length) socket.unshift(head);
    const secure = new tls.TLSSocket(socket, {isServer: true, secureContext: contexts.get(host)});
    secure.stubHost = host;
    secure.on('error', (e) => add({method: 'TLS-FAILED', host, path: e.code || '', status: null}));
    inner.emit('connection', secure);
});
outer.on('clientError', (e, socket) => socket.destroy());
outer.listen(port, '127.0.0.1', () => console.log(`listening ${port}`));
