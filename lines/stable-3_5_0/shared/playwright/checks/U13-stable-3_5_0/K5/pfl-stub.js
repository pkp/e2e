// U13 on stable-3_5_0, claim check chunk K5: a local stand-in for the outside addresses the "Publication Facts Label plugin" asks (PKP's figures at
// pkp.sfu.ca, and the index checks at doaj.org, latindex.org and www.ncbi.nlm.nih.gov). Started by k5.js part `pfl` as its own process; nothing here
// reaches the network. An HTTP proxy on 127.0.0.1:<port> that the script's own copy of the install has as its [proxy]; a CONNECT gets a certificate of
// the throwaway CA in --dir (`ensureCa` of the root's sync/pkp-lib-13493/orcid-token-stub.js), trusted only by a PHP started with
// PHP_INI_SCAN_DIR=:<dir>/php. Any other host is refused, as the fleet's dead proxy refuses it.
// `GET http://127.0.0.1:<port>/__stub/answer?figures=down&index=yes` switches the answers: figures ok | down | 500, index yes | no.
// One JSON line per request in --json: host, path, query, status.
const fs = require('fs'); const http = require('http'); const path = require('path'); const tls = require('tls'); const {execFileSync} = require('child_process');
const {ensureCa} = require('../../../../../../../shared/playwright/checks/sync/pkp-lib-13493/orcid-token-stub');

const args = process.argv.slice(2); const value = (flag) => args[args.indexOf(flag) + 1];
const port = Number(value('--port')); const jsonFile = value('--json'); const answer = {figures: 'ok', index: 'no'};
const ca = ensureCa(path.resolve(value('--dir'))); const key = fs.readFileSync(ca.leafKey); const contexts = new Map();
const HOSTS = ['pkp.sfu.ca', 'doaj.org', 'latindex.org', 'www.ncbi.nlm.nih.gov'];
const FIGURES = {pflReviewerCountClass: '2.5', pflDataAvailabilityPercentClass: '20', pflNumHaveFundersClass: '30', pflCompetingInterestsPercentClass: '40', pflNumAcceptedClass: '50', pflDaysToPublicationClass: '100'};
const add = (e) => fs.appendFileSync(jsonFile, `${JSON.stringify({at: new Date().toISOString(), ...e})}\n`);

function certificate(host) {
    const cert = path.join(ca.dir, `k5-${port}-${host}.pem`); const csr = `${cert}.csr`; const ext = `${cert}.ext`; const run = (a) => execFileSync('openssl', a, {stdio: ['ignore', 'pipe', 'pipe']});
    run(['req', '-new', '-key', ca.leafKey, '-subj', `/CN=${host}`, '-out', csr]);
    fs.writeFileSync(ext, `subjectAltName=DNS:${host}\nbasicConstraints=CA:FALSE\nkeyUsage=digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\n`);
    run(['x509', '-req', '-in', csr, '-CA', ca.caFile, '-CAkey', ca.caKey, '-set_serial', String(Date.now()), '-days', '30', '-sha256', '-extfile', ext, '-out', cert]);
    fs.rmSync(csr); fs.rmSync(ext); return fs.readFileSync(cert);
}
function reply(host) {
    const yes = answer.index === 'yes';
    if (host === 'pkp.sfu.ca') return answer.figures === '500' ? [500, 'application/json', '{}'] : [200, 'application/json', JSON.stringify(FIGURES)];
    if (host === 'doaj.org') return [200, 'application/json', JSON.stringify({total: yes ? 1 : 0, results: []})];
    if (host === 'latindex.org') return [200, 'application/json', JSON.stringify(yes ? [{tit_propio: 'K5'}] : [])];
    return [200, 'text/html', `<pre>${(yes ? '<NCBICatalogRecord><NLMCatalogRecord><ISSN>0378-5955</ISSN></NLMCatalogRecord></NCBICatalogRecord>' : '<NCBICatalogRecord></NCBICatalogRecord>').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>`];
}
const inner = http.createServer((req, res) => {
    const u = new URL(req.url, 'https://x'); const host = req.socket.stubHost;
    if (host === 'pkp.sfu.ca' && u.pathname !== '/ojs/pflStatistics.json') { req.socket.destroy(); return; } // the upgrade check of the administration and settings pages: out of reach, as on the fleet
    const [status, type, body] = reply(host);
    add({host, path: u.pathname, query: Object.fromEntries(u.searchParams), status}); res.writeHead(status, {'Content-Type': type, 'Content-Length': Buffer.byteLength(body), Connection: 'close'}); res.end(body);
});
const outer = http.createServer((req, res) => {
    const url = new URL(req.url, `http://127.0.0.1:${port}`);
    if (url.pathname === '/__stub/answer') { for (const [k, v] of url.searchParams) if (k in answer) answer[k] = v; res.end(JSON.stringify(answer)); return; }
    res.writeHead(404); res.end();
});
outer.on('connect', (req, socket, head) => {
    const host = String(req.url).replace(/:\d+$/, ''); socket.on('error', () => {});
    if (!HOSTS.includes(host) || (host === 'pkp.sfu.ca' && answer.figures === 'down')) { add({host, refused: true}); socket.destroy(); return; }
    if (!contexts.has(host)) contexts.set(host, tls.createSecureContext({key, cert: certificate(host)}));
    socket.write('HTTP/1.1 200 Connection Established\r\n\r\n'); if (head && head.length) socket.unshift(head);
    const secure = new tls.TLSSocket(socket, {isServer: true, secureContext: contexts.get(host)}); secure.stubHost = host;
    secure.on('error', (e) => add({host, tlsFailed: e.code || ''})); inner.emit('connection', secure);
});
outer.on('clientError', (e, socket) => socket.destroy());
outer.listen(port, '127.0.0.1', () => console.log(`listening ${port}`));
