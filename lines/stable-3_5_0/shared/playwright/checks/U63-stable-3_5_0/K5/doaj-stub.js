// U63 on stable-3_5_0, claim check chunk K5: a local stand-in for DOAJ's API (`POST https://doaj.org/api/articles`), started by k5.js (parts `stub`
// and `task`) as its own process, because the daily task runs in a blocking call. Nothing here reaches the network. It is an HTTP proxy on
// 127.0.0.1:<port> that the script's own copy of the install has as its [proxy]; a CONNECT to doaj.org gets a certificate of the throwaway CA in --dir
// (`ensureCa` of the root's sync/pkp-lib-13493/orcid-token-stub.js), trusted only by a PHP started with PHP_INI_SCAN_DIR=:<dir>/php. Any other host is refused.
//   GET http://127.0.0.1:<port>/__stub/set?all=201&delay=0&refuse=<words of a title>
//     all: the answer to every article, 201 | 200 | 400 | 401 | 500 | down (the connection is cut); refuse: an article whose title holds these words gets 400.
// One JSON line per request in --json: title, status, and the address's parameter names (no value of them is kept).
const fs = require('fs'); const http = require('http'); const path = require('path'); const tls = require('tls'); const {execFileSync} = require('child_process');
const {ensureCa} = require('../../../../../../../shared/playwright/checks/sync/pkp-lib-13493/orcid-token-stub');

const args = process.argv.slice(2); const value = (flag) => args[args.indexOf(flag) + 1];
const port = Number(value('--port')); const jsonFile = value('--json'); const answer = {all: '201', delay: '0', refuse: ''};
const ca = ensureCa(path.resolve(value('--dir'))); const key = fs.readFileSync(ca.leafKey); let context = null;
const add = (e) => fs.appendFileSync(jsonFile, `${JSON.stringify({at: new Date().toISOString(), ...e})}\n`);
const BODIES = {
    201: {id: '0a1b2c3d4e5f', location: '/api/articles/0a1b2c3d4e5f', status: 'created'}, 200: {status: 'accepted'},
    400: {status: 'bad_request', error: 'Stand-in: the ISSN is not in DOAJ (ref: 1a2b)'}, 401: {status: 'unauthorised', error: 'Stand-in: the key is not known (ref: 3c4d)'}, 500: {status: 'error', error: 'Stand-in: out of order (ref: 5e6f)'},
};
function certificate(host) {
    const cert = path.join(ca.dir, `doaj-${port}.pem`); const csr = `${cert}.csr`; const ext = `${cert}.ext`; const run = (a) => execFileSync('openssl', a, {stdio: ['ignore', 'pipe', 'pipe']});
    run(['req', '-new', '-key', ca.leafKey, '-subj', `/CN=${host}`, '-out', csr]);
    fs.writeFileSync(ext, `subjectAltName=DNS:${host}\nbasicConstraints=CA:FALSE\nkeyUsage=digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\n`);
    run(['x509', '-req', '-in', csr, '-CA', ca.caFile, '-CAkey', ca.caKey, '-set_serial', String(Date.now()), '-days', '30', '-sha256', '-extfile', ext, '-out', cert]);
    fs.rmSync(csr); fs.rmSync(ext); return fs.readFileSync(cert);
}
const inner = http.createServer((req, res) => {
    let raw = ''; req.on('data', (c) => { raw += c; }); req.on('end', () => {
        const u = new URL(req.url, 'https://doaj.org'); let bib = {}; try { bib = JSON.parse(raw).bibjson || {}; } catch { /* not JSON */ }
        const code = Number(answer.refuse && String(bib.title).includes(answer.refuse) ? 400 : answer.all); const body = JSON.stringify(BODIES[code]);
        setTimeout(() => {
            add({method: req.method, path: u.pathname, parameters: [...u.searchParams.keys()], title: bib.title || null, links: (bib.link || []).map((l) => String(l.url).replace(/^https?:\/\/[^/]+/, '')), status: code});
            res.writeHead(code, {'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body), Connection: 'close'}); res.end(body);
        }, Number(answer.delay));
    });
});
const outer = http.createServer((req, res) => {
    const url = new URL(req.url, `http://127.0.0.1:${port}`);
    if (url.pathname === '/__stub/set') { for (const [k, v] of url.searchParams) if (k in answer) answer[k] = v; res.end(JSON.stringify(answer)); return; }
    res.writeHead(404); res.end();
});
outer.on('connect', (req, socket, head) => {
    const host = String(req.url).replace(/:\d+$/, ''); socket.on('error', () => {});
    if (host !== 'doaj.org' || answer.all === 'down') { add({host, refused: true}); socket.destroy(); return; }
    context = context || tls.createSecureContext({key, cert: certificate(host)});
    socket.write('HTTP/1.1 200 Connection Established\r\n\r\n'); if (head && head.length) socket.unshift(head);
    const secure = new tls.TLSSocket(socket, {isServer: true, secureContext: context});
    secure.on('error', (e) => add({host, tlsFailed: e.code || ''})); inner.emit('connection', secure);
});
outer.on('clientError', (e, socket) => socket.destroy());
outer.listen(port, '127.0.0.1', () => console.log(`listening ${port}`));
