// U04 claim check I1228: a local stand-in for ORCID (its sign-in service, public record API and member API), run as its own
// process by i1228.js, whose background-job runs block their own event loop. Nothing here reaches ORCID, and nothing may.
// It is an HTTP proxy on 127.0.0.1:<port> that only the check's own copy of the install points its [proxy] lines at; the app's
// PHP sends CONNECT and gets a certificate of the throwaway CA in --dir (`ensureCa` of checks/sync/pkp-lib-13493), trusted
// only by a PHP process started with PHP_INI_SCAN_DIR=:<dir>/php. Any host but orcid.org is refused.
// `GET http://127.0.0.1:<port>/__stub/answer?token=401&record=sparse&work=401&review=401&scope=member&orcid=0000-…` switches:
//   token   ok (400 without a code, as after "Deny") | 401 | 500        scope  public | member (what the token carries)
//   record  full (name, email, country, employment public) | sparse (the name alone public) | 404
//   work    ok (POST 201 with a put-code, PUT 200) | 401 | 404 | 500    review  the same for /peer-review
// POST /oauth/revoke answers 200. One JSON line per request in --json; never the client secret, never a token.
const fs = require('fs');
const http = require('http');
const path = require('path');
const tls = require('tls');
const {execFileSync} = require('child_process');
const {ensureCa} = require('../../sync/pkp-lib-13493/orcid-token-stub');

const args = process.argv.slice(2);
const value = (flag) => args[args.indexOf(flag) + 1];
const port = Number(value('--port'));
const jsonFile = value('--json');
const answer = {token: 'ok', record: 'full', work: 'ok', review: 'ok', scope: 'public', orcid: '0000-0002-1825-0097'};
const ca = ensureCa(path.resolve(value('--dir')));
const key = fs.readFileSync(ca.leafKey);
const contexts = new Map();
let next = 700001;
const add = (e) => fs.appendFileSync(jsonFile, `${JSON.stringify({at: new Date().toISOString(), ...e})}\n`);

function certificate(host) {
    if (!/^[a-z0-9.-]+$/i.test(host)) throw new Error(`not a host name: ${host}`);
    const cert = path.join(ca.dir, `i1228-${port}-${host}.pem`);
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
const REFUSED = {
    401: {error: 'invalid_token', error_description: 'Invalid access token: I1228 stand-in'},
    404: {error: 'not_found'}, 500: {error: 'server_error'},
};
function reply(method, host, p, form) {
    if (p === '/oauth/revoke') return [200, {}];
    if (p === '/oauth/token') {
        if (answer.token === '401') return [401, {error: 'invalid_client', error_description: 'Client not found: APP-TEST'}];
        if (answer.token === '500') return [500, {error: 'server_error'}];
        if (!form.get('code')) return [400, {error: 'invalid_request', error_description: 'An authorization code must be supplied.'}];
        return [200, {access_token: `i1228-access-${Date.now()}`, token_type: 'bearer', refresh_token: 'i1228-refresh', expires_in: 631138518,
            scope: answer.scope === 'member' ? '/activities/update' : '/authenticate', name: 'Rita Record', orcid: answer.orcid}];
    }
    const item = p.match(/^\/v3\.0\/([0-9X-]+)\/(work|peer-review)(?:\/(\d+))?$/);
    if (item) {
        const mode = answer[item[2] === 'work' ? 'work' : 'review'];
        if (mode !== 'ok') return [Number(mode), REFUSED[mode]];
        if (method === 'POST' && !item[3]) return [201, null, {location: `https://${host}/v3.0/${item[1]}/${item[2]}/${next++}`}];
        return [200, {}];
    }
    const m = p.match(/^\/v3\.0\/[0-9X-]+\/(person|employments)$/);
    if (!m || answer.record === '404') return [404, {'response-code': 404}];
    const full = answer.record === 'full';
    if (m[1] === 'person') {
        return [200, {name: {'given-names': {value: 'Rita'}, 'family-name': {value: 'Record'}}, emails: {email: full ? [{email: 'public@record.test', visibility: 'public'}] : []},
            addresses: {address: full ? [{country: {value: 'CA'}}] : []}}];
    }
    return [200, {'affiliation-group': full ? [{summaries: [{'employment-summary': {organization: {name: 'Record University'}}}]}] : []}];
}
const inner = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
        const body = Buffer.concat(chunks).toString('utf8'); const host = req.socket.stubHost; const p = new URL(req.url, 'https://x').pathname;
        const [status, out, headers = {}] = reply(req.method, host, p, new URLSearchParams(body));
        let json = null; try { json = JSON.parse(body); } catch { /* a form post */ }
        add({method: req.method, host, path: p, status, ...(/peer-review/.test(p) ? {body: body.slice(0, 700), chars: body.length} : {}), ...(json && json.title && json.title.title ? {title: json.title.title.value} : {})});
        const text = out === null ? '' : JSON.stringify(out);
        res.writeHead(status, {'Content-Type': 'application/json', ...headers, 'Content-Length': Buffer.byteLength(text), Connection: 'close'}); res.end(text);
    });
});
const outer = http.createServer((req, res) => {
    const url = new URL(req.url, `http://127.0.0.1:${port}`);
    if (url.pathname === '/__stub/answer') { for (const [k, v] of url.searchParams) if (k in answer) answer[k] = v; res.end(JSON.stringify(answer)); return; }
    res.writeHead(404); res.end();
});
outer.on('connect', (req, socket, head) => {
    const host = String(req.url).replace(/:\d+$/, '');
    socket.on('error', () => {});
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
