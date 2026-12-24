// U04 on stable-3_5_0, claim check chunk K2: a local stand-in for ORCID's sign-in service and public record API, run as
// its own process by k2.js part `stub` (its drainJobs() blocks its own event loop). Nothing here reaches ORCID.
// An HTTP proxy on 127.0.0.1:<port> the fleet's [proxy] lines point at; the app's PHP sends CONNECT and gets a
// certificate of the throwaway CA in --dir (`ensureCa` of the root's sync/pkp-lib-13493/orcid-token-stub.js), trusted
// only by a PHP process started with PHP_INI_SCAN_DIR=:<dir>/php.
// `GET http://127.0.0.1:<port>/__stub/answer?token=401&record=sparse&orcid=0000-…` switches the answers:
//   token   ok (400 without a code, as after "Deny") | 401 | 500
//   record  full (name, email, country, employment public) | sparse (the name alone public) | 404
// POST /oauth/revoke answers 200. One JSON line per request in --json: method, host, path, status, the form's field names,
// and for a revoke what "token" held (a scratch value); never the client secret.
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
const answer = {token: 'ok', record: 'full', orcid: '0000-0002-1825-0097', email: 'public@record.test'};
const ca = ensureCa(dir);
const key = fs.readFileSync(ca.leafKey);
const contexts = new Map();
const add = (e) => fs.appendFileSync(jsonFile, `${JSON.stringify({at: new Date().toISOString(), ...e})}\n`);

function certificate(host) {
    if (!/^[a-z0-9.-]+$/i.test(host)) throw new Error(`not a host name: ${host}`);
    const cert = path.join(ca.dir, `k2-${port}-${host}.pem`);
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
function reply(req, form) {
    const p = new URL(req.url, 'https://x').pathname;
    const scope = /^api\./.test(req.socket.stubHost) ? '/activities/update' : '/authenticate';
    if (p === '/oauth/revoke') return [200, {}];
    if (p === '/oauth/token') {
        if (answer.token === '401') return [401, {error: 'invalid_client', error_description: 'Client not found: APP-TEST'}];
        if (answer.token === '500') return [500, {error: 'server_error'}];
        if (!form.get('code')) return [400, {error: 'invalid_request', error_description: 'An authorization code must be supplied.'}];
        return [200, {access_token: `k2-access-${Date.now()}`, token_type: 'bearer', refresh_token: 'k2-refresh', expires_in: 631138518, scope, name: 'Record Person', orcid: answer.orcid}];
    }
    const m = p.match(/^\/v3\.0\/[0-9X-]+\/(person|employments)$/);
    if (!m || answer.record === '404') return [404, {'response-code': 404}];
    const full = answer.record === 'full';
    if (m[1] === 'person') return [200, {name: {'given-names': {value: 'Rita'}, 'family-name': {value: 'Record'}},
        emails: {email: full ? [{email: answer.email, visibility: 'public'}] : []}, addresses: {address: full ? [{country: {value: 'CA'}}] : []}}];
    return [200, {'affiliation-group': full ? [{summaries: [{'employment-summary': {organization: {name: 'Record University'}}}]}] : []}];
}
const inner = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
        const form = new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
        const [status, body] = reply(req, form);
        const p = new URL(req.url, 'https://x').pathname;
        add({method: req.method, host: req.socket.stubHost, path: p, status, fields: [...form.keys()], ...(p === '/oauth/revoke' ? {token: form.has('token') ? form.get('token') : '(field absent)'} : {})});
        const out = JSON.stringify(body);
        res.writeHead(status, {'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(out), Connection: 'close'}); res.end(out);
    });
});
const outer = http.createServer((req, res) => {
    const url = new URL(req.url, `http://127.0.0.1:${port}`);
    if (url.pathname === '/__stub/answer') { for (const [k, v] of url.searchParams) if (k in answer) answer[k] = v; res.end(JSON.stringify(answer)); return; }
    add({method: req.method, host: 'plain', path: req.url, status: 404}); res.writeHead(404); res.end();
});
outer.on('connect', (req, socket, head) => {
    const host = String(req.url).replace(/:\d+$/, '');
    socket.on('error', () => {});
    // Only ORCID is stood in for; anything else is refused, as the fleet's own dead proxy refuses it.
    if (!/(^|\.)orcid\.org$/.test(host)) { socket.destroy(); return; }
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
