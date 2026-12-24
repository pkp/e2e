// U04 on stable-3_5_0, claim check chunk K4: a local stand-in for ORCID's member API and sign-in service, run as its
// own process by k4.js (its drainJobs() blocks its own event loop). Nothing here reaches ORCID, and nothing may.
// It is an HTTP proxy on 127.0.0.1:<port>: the fleet's [proxy] lines point at it, the app's PHP sends CONNECT, and it
// answers as the host with a certificate of the throwaway CA in --dir (made by the root's
// shared/playwright/checks/sync/pkp-lib-13493/orcid-token-stub.js, `ensureCa`). PHP trusts that CA only in a process
// started with PHP_INI_SCAN_DIR=:<dir>/php; elsewhere the handshake fails and is logged as TLS-FAILED.
//
// Answers, by kind of request; `GET http://127.0.0.1:<port>/__stub/answer?work=401&review=ok&token=ok` switches them:
//   work    ok: POST …/work 201 with a location naming a new put-code, PUT …/work/<n> 200; 401 | 403 | 404 | 409 | 500
//   review  ok: POST …/peer-review 201, PUT …/peer-review/<n> 200; 401 | 403 | 404 | 500
//   token   ok: POST /oauth/token with a code 200 (without one, as after "Deny", 400) with the member permission and the iD of --orcid; 401
//   POST /oauth/revoke 200, always.
// Every request is one JSON line in --json: at, method, host, path, status, title (a work's), put-codes, venue, review group, body start.
const fs = require('fs');
const http = require('http');
const path = require('path');
const tls = require('tls');
const {execFileSync} = require('child_process');
const {ensureCa} = require('../../../../../../../shared/playwright/checks/sync/pkp-lib-13493/orcid-token-stub');

const args = process.argv.slice(2);
const value = (flag, fallback) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : fallback);
const dir = path.resolve(value('--dir'));
const port = Number(value('--port'));
const jsonFile = value('--json');
const orcid = value('--orcid', '0000-0002-1825-0097');
const answer = {work: 'ok', review: 'ok', token: 'ok'};
const ca = ensureCa(dir);
const key = fs.readFileSync(ca.leafKey);
const contexts = new Map();
let next = 700001;

function certificate(host) {
    if (!/^[a-z0-9.-]+$/i.test(host)) throw new Error(`not a host name: ${host}`);
    const cert = path.join(ca.dir, `k4-${host}.pem`);
    if (!fs.existsSync(cert)) {
        const csr = path.join(ca.dir, `k4-${port}-${host}.csr`);
        const ext = path.join(ca.dir, `k4-${port}-${host}.ext`);
        const run = (a) => execFileSync('openssl', a, {stdio: ['ignore', 'pipe', 'pipe']});
        run(['req', '-new', '-key', ca.leafKey, '-subj', `/CN=${host}`, '-out', csr]);
        fs.writeFileSync(ext, `subjectAltName=DNS:${host}\nbasicConstraints=CA:FALSE\nkeyUsage=digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\n`);
        run(['x509', '-req', '-in', csr, '-CA', ca.caFile, '-CAkey', ca.caKey, '-set_serial', String(Date.now()), '-days', '30', '-sha256', '-extfile', ext, '-out', cert]);
        fs.rmSync(csr); fs.rmSync(ext);
    }
    return fs.readFileSync(cert);
}
const add = (entry) => fs.appendFileSync(jsonFile, `${JSON.stringify({at: new Date().toISOString(), ...entry})}\n`);
const REFUSALS = {
    401: '{"error":"invalid_token","error_description":"Invalid access token: K4 stand-in"}',
    403: '{"error":"forbidden"}', 404: '{"error":"not_found"}', 409: '{"error":"conflict"}', 500: '{"error":"server_error"}',
};

const inner = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
        const host = req.socket.stubHost || req.headers.host || '?';
        const url = new URL(`https://${host}${req.url}`);
        const body = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try { json = JSON.parse(body); } catch (e) { /* a form post */ }
        const item = url.pathname.match(/^\/v3\.0\/([0-9X-]+)\/(work|peer-review)(?:\/(\d+))?$/);
        let status = 404; let headers = {}; let out = REFUSALS[404];
        if (item) {
            const mode = answer[item[2] === 'work' ? 'work' : 'review'];
            if (mode !== 'ok') { status = Number(mode); out = REFUSALS[status]; }
            else if (req.method === 'POST' && !item[3]) { status = 201; out = ''; headers = {location: `https://${host}/v3.0/${item[1]}/${item[2]}/${next++}`}; }
            else if (req.method === 'PUT' && item[3]) { status = 200; out = JSON.stringify(json || {}); }
        } else if (url.pathname === '/oauth/revoke') { status = 200; out = '{}'; }
        else if (url.pathname === '/oauth/token') {
            if (answer.token === 'ok' && !new URLSearchParams(String(body)).get('code')) { status = 400; out = '{"error":"invalid_request","error_description":"code must be provided: K4 stand-in"}'; }
            else if (answer.token === 'ok') {
                status = 200;
                out = JSON.stringify({access_token: 'k4-access', token_type: 'bearer', refresh_token: 'k4-refresh', expires_in: 631138518, scope: '/activities/update', name: 'K4 Person', orcid});
            } else { status = Number(answer.token); out = REFUSALS[status]; }
        }
        add({method: req.method, host, path: url.pathname, status, title: json?.title?.title?.value ?? null, bodyPutCode: json ? (json['put-code'] ?? null) : null,
            venue: json?.['convening-organization']?.address ?? null, group: json?.['review-group-id'] ?? null, body: item ? body.slice(0, 60) : null, chars: body.length, given: headers.location ? path.basename(headers.location) : null});
        res.writeHead(status, {'Content-Type': 'application/json', ...headers, 'Content-Length': Buffer.byteLength(out), Connection: 'close'});
        res.end(out);
    });
});
const outer = http.createServer((req, res) => {
    const url = new URL(req.url, `http://127.0.0.1:${port}`);
    if (url.pathname === '/__stub/answer') {
        for (const [k, v] of url.searchParams) if (k in answer) answer[k] = v;
        res.end(JSON.stringify(answer));
        return;
    }
    add({method: req.method, host: 'plain', path: req.url, status: 404});
    res.writeHead(404); res.end();
});
outer.on('connect', (req, socket, head) => {
    const host = String(req.url).replace(/:\d+$/, '');
    socket.on('error', () => {});
    try {
        if (!contexts.has(host)) contexts.set(host, tls.createSecureContext({key, cert: certificate(host)}));
    } catch (e) { add({method: 'CONNECT', host, path: String(e.message).split('\n')[0], status: 502}); socket.end('HTTP/1.1 502 Bad Gateway\r\n\r\n'); return; }
    socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    if (head && head.length) socket.unshift(head);
    const secure = new tls.TLSSocket(socket, {isServer: true, secureContext: contexts.get(host)});
    secure.stubHost = host;
    secure.on('error', (e) => add({method: 'TLS-FAILED', host, path: e.code || '', status: null}));
    inner.emit('connection', secure);
});
outer.on('clientError', (e, socket) => socket.destroy());
outer.listen(port, '127.0.0.1', () => console.log(`listening ${port}`));
