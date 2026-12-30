// U45 on stable-3_5_0, claim check, chunk K5: export, deposit, "Deposit All", the Crossref file, the agency panel, failed
// deposits, the job tool, the tar program.
// Spec: lines/stable-3_5_0/docs/specs/U45-dois.md, Rules 29 to 30, 33 to 33b; Side effects (deposits, downloads); Settings
// bullets 9, 15, 16; open questions v11 to v14; register A4, A15, A16, OJS4, OJS5, OJS16, OPS6, OPS8.
//
// One PART per call; every part seeds its own scratch contexts (tag prefix u45k5) on the fleet, then drives an installation of
// its own (the kit's ownServer(), a copy), whose `[proxy]`, `[cli] tar` and `[queues] job_runner` it changes as it goes:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U45-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 PART=<part> \
//     node bin/probe.js <ojs|ops> lines/stable-3_5_0/shared/playwright/checks/U45-stable-3_5_0/K5/k5.js
// Run WITHOUT bin/app-lock.sh in front: the script takes the shared lock itself for its seeding and the copy, and gives it back.
//   export   Rule 29 "Export DOIs", OJS5, OJS16, Settings 9 and 16 (v11): the agency's format served, then no connection, then no tar
//   deposit  Rules 29 "Deposit DOIs", 30, 33, 33a, A4, A15, OJS4, OJS5 (v12, v14): no connection, the job tool
//   all      Rules 29 "Deposit All", 29a, OJS5 (v12)
//   agency   Rules 30, 33 (v14): the agency's answers, "View Record", "View Error"; DataCite's test system
//   runner   Rules 33a, 33b, Settings 15, OPS8: a deposit at the end of a page load, of a site administration page, by the job tool
//   files    Rule 29b, OPS6 (v13): what a Crossref file holds
//   extra    Rule 29a's "ticked kinds" with a kind unticked {OJS}; an unposted version's own DOI in a deposit {OPS}
//   abstract Rule 29b: an abstract typed on screen, with paragraphs, a line break and a list
//   control  a context with no agency (all three apps, OMP among them; on the fleet itself)
// The agencies are never reached: `[proxy]` names a dead port or the campaign's local stand-in for them,
// shared/playwright/checks/sync/pkp-lib-13508/crossref-stub.js, which serves their published schemas (fetched once from
// crossref.org and datacite.org into .reports/issues-doi-stand-in), keeps every file sent and answers as the mode set here says.
// No assertions: `k5-<part>` holds the facts, one screen() snapshot per screen beside it. Database reads are evidence only.
const fs = require('fs');
const net = require('net');
const path = require('path');
const {execFileSync, spawn} = require('child_process');
const {forEachApp, launch, signIn, screen, shot, record, idle, tag, sql, outFile, ownServer} = require('../../../probe');
const {setKey} = require('../../../probe/own-server.js');
const {DoiSettings} = require('../../../pages/DoisPages.js');
const REPO = path.resolve(__dirname, '../../../../../../..');
const {startStub, ensureCa, fetchSchemas} = require(path.join(REPO, 'shared/playwright/checks/sync/pkp-lib-13508/crossref-stub.js'));
const STUB_DIR = path.join(REPO, '.reports/issues-doi-stand-in');
const PART = process.env.PART || '';
const RUN = process.env.PROBE_RUN || 's0';
const T = 30_000;
const T0 = Date.now();
const DEAD = '"http://127.0.0.1:9"', NAMELESS = '"http://no-such-proxy.invalid:3128"';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php/, '');

// The shared app lock, held for the seeding and the copy only (the pattern of checks/U10/I1230/i1230.js).
function lock(appName) {
    return new Promise((resolve, reject) => {
        const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: REPO, stdio: ['pipe', 'pipe', 'ignore']});
        h.on('error', reject);
        h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) resolve(() => new Promise((done) => { h.on('exit', done); h.stdin.end(); })); });
    });
}
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const {port} = s.address(); s.close(() => resolve(port)); }); });

forEachApp(async (fleet) => {
    const isOJS = fleet.name === 'ojs', isOMP = fleet.name === 'omp', isOPS = fleet.name === 'ops';
    if (isOMP && PART !== 'control') { console.log(`[k5 ${PART}] omp: a press has no agency; PART=control drives it`); return; }
    const PDF = isOPS ? 'preprint.pdf' : 'article.pdf';
    const facts = {};
    const fact = (k, v) => { facts[k] = v; record(`k5-${PART}`, facts); console.log(`[k5 ${PART} ${RUN} +${Math.round((Date.now() - T0) / 1000)}s] ${fleet.name} ${k}`, JSON.stringify(v).slice(0, 300)); return v; };
    let snap = async () => null;
    async function step(k, fn) {
        try { return fact(k, await fn()); } catch (e) {
            console.log(`[${PART}.${k} FAILED]`, flat(e.stack, 600));
            await snap(`zz-${k}`).catch(() => {});
            return fact(k, {FAILED: flat(e.stack, 900)});
        }
    }

    // ------------------------------------------------------------------ seeding (the fleet)
    const I1 = {volume: 1, number: 1, year: 2025}, I2 = {volume: 1, number: 2, year: 2025}, I3 = {volume: 1, number: 3, year: 2027};
    const LONG = `Karbasizaed for the ${'Isfahan Nosocomial Infection '.repeat(2)}Study`; // over the 60 characters Crossref's schema takes
    const galley = {galleys: [{label: 'PDF', file: PDF}]};
    const toCopy = isOPS ? {} : {decisions: ['skipExternalReview']};
    const live = {published: true, ...(isOJS ? {issue: I1} : {})};
    const crossref = (kinds, settings = {}) => ({plugins: {crossrefplugin: {enabled: true, settings: {depositorName: 'K5 Depositor', depositorEmail: 'k5dep@mail.test', username: 'k5user', password: 'k5pass', ...settings}}}, registrationAgency: 'crossrefplugin',
        enabledDoiTypes: isOJS ? (kinds || ['publication', 'issue']) : ['publication'], ...(isOJS ? {publisherInstitution: 'K5 Press', onlineIssn: '0378-5955'} : {})});
    const datacite = (kinds, settings = {}) => ({plugins: {dataciteplugin: {enabled: true, settings: {username: 'K5SYMBOL', password: 'k5pass', ...settings}}}, registrationAgency: 'dataciteplugin', enabledDoiTypes: kinds || ['publication', 'issue', 'representation'], publisherInstitution: 'K5 Press', onlineIssn: '0378-5955'});
    async function world(key, extra = {}) {
        const p = tag(`u45k5${key}`); const {context = {}, ...rest} = extra;
        const people = [['mg', ['manager'], 'Mira', 'Manager'], ['au', ['author'], 'Ada', 'Lovelace'], ['lo', ['author'], 'Vajiheh', LONG], ...(isOPS ? [] : [['ed', ['editor'], 'Edda', 'Editor']])];
        const r = await fleet.api.createContext({tag: p, context: {name: `K5 ${key} ${p}`, acronym: 'KFI', contactName: 'K5 Contact', contactEmail: `${p}c@mail.test`, country: 'CA', ...context},
            users: people.map(([u, roles, givenName, familyName]) => ({username: `${p}${u}`, roles, givenName, familyName})),
            ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}),
            ...(isOJS ? {issues: [{...I1, published: true}, {...I2, published: true}, I3]} : {}), doiPrefix: '10.1234', ...rest});
        const C = {key, path: r.path || p, id: r.contextId, subs: {}, issues: isOJS ? sql(fleet, `select issue_id from issues where journal_id=${r.contextId} order by number`).split('\n') : []};
        fact(`seed-${key}`, {path: C.path, id: C.id, issues: C.issues});
        return C;
    }
    async function sub(C, key, spec = {}) {
        const {by = 'au', ...rest} = spec;
        const r = await fleet.api.createSubmission({tag: `${C.path}s${Object.keys(C.subs).length}`, context: C.path, submitter: `${C.path}${by}`, title: `${key} work`, ...rest});
        C.subs[key] = {id: r.submissionId, pub: r.publicationId};
        return C.subs[key];
    }

    // ------------------------------------------------------------------ the agencies' stand-in
    const agency = {mode: 'ok', got: [], stub: null};
    const diagnostic = (doi, msg, ok) => `<?xml version="1.0" encoding="UTF-8"?>\n<doi_batch_diagnostic status="completed" sp="stand-in"><submission_id>1500000001</submission_id><batch_id>stand-in-batch</batch_id><record_diagnostic status="${ok ? 'Success' : 'Failure'}"><doi>${doi}</doi><msg>${msg}</msg></record_diagnostic><batch_data><record_count>1</record_count><success_count>${ok ? 1 : 0}</success_count><warning_count>0</warning_count><failure_count>${ok ? 0 : 1}</failure_count></batch_data></doi_batch_diagnostic>\n`;
    async function startAgency() {
        process.env.PHP_INI_SCAN_DIR = `:${ensureCa(STUB_DIR).iniDir}`; // the copy's server and its job tool trust the stand-in
        await fetchSchemas(STUB_DIR); await fetchSchemas(STUB_DIR, 'http://schema.datacite.org/meta/kernel-4/metadata.xsd');
        const handle = (method, address, body) => {
            const u = new URL(address); if (method !== 'POST') return null;
            const plain = (status, text) => ({status, type: 'text/plain', body: text, note: text});
            if (/datacite\.org$/.test(u.host)) {
                if (u.pathname === '/doi') { agency.got.push({to: u.host + u.pathname, body}); return plain(201, 'OK'); }
                agency.got.push({to: u.host + u.pathname, ...digest(body)});
                return agency.mode === 'refuse' ? plain(422, 'DOI refused: <b>publisher</b> is missing & more') : plain(201, 'OK (K5)');
            }
            if (u.pathname === '/v2/deposits') {
                const xml = (/<\?xml[\s\S]*<\/doi_batch>/.exec(body) || [''])[0]; const d = digest(xml); agency.got.push({to: u.host + u.pathname, ...d}); const doi = d.dois[0] || '';
                const xmlAnswer = (status, b) => ({status, type: 'application/xml', body: b, note: `${agency.mode} ${doi}`});
                if (agency.mode === 'refuse') return xmlAnswer(403, diagnostic(doi, 'Deposit refused: surname is too long', false));
                if (agency.mode === 'unauthorized') return plain(401, 'Unauthorized');
                if (agency.mode === 'broken') return plain(500, 'The <b>stand-in</b> is broken & closed');
                if (agency.mode === 'failure') return xmlAnswer(200, diagnostic(doi, 'Record not processed because submitted version: 1 is less or equal to previously submitted version (DOI match)', false));
                return xmlAnswer(200, diagnostic(doi, 'Successfully added', true));
            }
            return null;
        };
        agency.stub = await startStub({dir: STUB_DIR, port: await freePort(), logFile: outFile(`k5-${PART}-stand-in.log`), depositDir: outFile(`k5-${PART}-deposits.d`), handle});
        agency.url = `"http://127.0.0.1:${agency.stub.port}"`;
        agency.take = () => agency.got.splice(0);
    }
    const all = (re, s) => [...String(s).matchAll(re)].map((m) => flat(m[1] === undefined ? m[0] : m[1], 1500));
    /** A Crossref or DataCite file read: its records, DOIs, addresses, titles, abstracts. */
    function digest(xml) {
        const count = (n) => (xml.match(new RegExp(`<${n}[\\s>]`, 'g')) || []).length; const o = {bytes: xml.length};
        if (/<doi_batch/.test(xml)) {
            Object.assign(o, {format: (/version="([\d.]+)"/.exec(xml.replace(/<\?xml[^>]*>/, '')) || [])[1], dois: all(/<doi>([^<]*)<\/doi>|<doi\/>/g, xml), pages: all(/<\/?doi(?:>|\/>)\s*<resource[^>]*>([^<]*)</g, xml), titles: all(/<titles>([\s\S]*?)<\/titles>/g, xml), titleRaw: [...xml.matchAll(/<title>[\s\S]*?<\/title>/g)].map((m) => m[0]), abstracts: all(/<jats:abstract[\s\S]*?<\/jats:abstract>/g, xml)});
            for (const n of ['journal_article', 'posted_content', 'journal_issue', 'citation_list', 'citation', 'crossmark', 'component']) if (count(n)) o[n] = count(n);
            o.issue = all(/<journal_issue>([\s\S]*?)<\/journal_issue>/g, xml)[0]; o.relations = all(/<rel:program[\s\S]*?<\/rel:program>/g, xml); if (/&amp;amp;|&lt;i&gt;/.test(xml)) o.doubleEscaped = true;
        } else o.dois = all(/<identifier[^>]*>([^<]*)<\/identifier>|<identifier[^>]*\/>/g, xml), o.titles = all(/<titles>([\s\S]*?)<\/titles>/g, xml), o.related = all(/<relatedIdentifier [\s\S]*?<\/relatedIdentifier>/g, xml);
        return o;
    }

    // ------------------------------------------------------------------ the copy: its keys, its queue
    let app = fleet; let own = null;
    const conf = (keys) => { let t = fs.readFileSync(app.configFile, 'utf8'); for (const [s, k, v] of keys) t = setKey(t, s, k, v); fs.writeFileSync(app.configFile, t); };
    const proxy = (v) => conf([['proxy', 'http_proxy', v], ['proxy', 'https_proxy', v]]);
    const online = () => proxy(agency.url), offline = () => proxy(DEAD);
    const q = (s) => { try { return sql(app, s).split('\n').filter(Boolean); } catch (e) { return [`SQL ERROR ${flat(e.message, 200)}`]; } };
    const queued = () => q(`select regexp_replace(payload, '.*(Deposit[A-Za-z]+).*?(submissionId|issueId|contextId)[^i]*i:([0-9]+).*', '\\1 \\3') from jobs where payload like '%Deposit%' order by id`);
    /** A command-line tool of the copy, awaited: the kit's cli() would block this process, which is the stand-in's too. */
    const tool = (script, args) => new Promise((resolve) => { const h = spawn('php', [script, ...args], {cwd: app.root, env: {...process.env, PKP_CONFIG_FILE: app.configFile}}); let stdout = '', stderr = ''; h.stdout.on('data', (d) => { stdout += d; }); h.stderr.on('data', (d) => { stderr += d; }); h.on('close', (code) => resolve({code, stdout, stderr})); });
    /** The app's job tool, as a cron job runs it, until no job is left. */
    async function runTool() {
        const log = [];
        for (let i = 0; i < 6; i++) { const r = await tool('lib/pkp/tools/jobs.php', ['work', '--stop-when-empty=1']); log.push(...r.stdout.split('\n').filter((l) => /Deposit/.test(l)).map((l) => flat(l.replace(/^\[.*?\]\[\d+\]/, ''), 120)), ...r.stderr.split('\n').filter((l) => /(TypeError|must be of type)/.test(l)).map((l) => flat(l, 260))); if (Number(q('select count(*) from jobs')[0]) === 0) break; await sleep(6000); }
        return {log: [...new Set(log)], left: q('select count(*) from jobs')[0]};
    }
    async function copy() {
        own = await ownServer(fleet, {config: [['proxy', 'http_proxy', agency.stub ? agency.url : DEAD], ['proxy', 'https_proxy', agency.stub ? agency.url : DEAD]]});
        app = own.app; offline(); q('select 1'); const r = await runTool(); online(); agency.take(); fact('copy', {url: app.baseURL, drained: r.left});
    }

    // ------------------------------------------------------------------ browser, traffic, notices
    let page; let close = async () => {}; let n = 0; let sent = []; const questions = []; const downloads = [];
    async function browse() {
        ({page, close} = await launch(app)); page.setDefaultTimeout(T);
        page.on('response', async (r) => {
            const m = r.request().method(); if (!/\/api\/v1\/dois/.test(r.url()) || (m === 'GET' && !/exports/.test(r.url()))) return;
            const e = `${r.request().headers()['x-http-method-override'] || m} ${rel(r.url()).replace(/^.*\/api\/v1/, '')} ${r.status()} ${flat(decodeURIComponent(r.request().postData() || ''), 200)}`; const i = sent.push(e) - 1; const list = sent;
            if (r.status() >= 400) list[i] = `${e} => ${flat(await r.text().catch(() => ''), 500)}`;
        });
        page.on('dialog', async (d) => { questions.push(`${d.type()}: ${d.message().slice(0, 200)}`); await d.accept().catch(() => {}); });
        page.on('download', (d) => downloads.push(d));
        snap = async (name, p = page) => { const s = await screen(p).catch((e) => ({url: p.url(), text: {}, error: flat(e.message, 200)})); const f = `k5-${PART}-${String(++n).padStart(3, '0')}-${name}`; record(f, s); await shot(p, f).catch(() => {}); return {snap: f, notices: (s.notices || []).map((x) => flat(x, 160)), dialog: flat(s.text && s.text.dialog, 700)}; };
    }
    const took = () => sent.splice(0);
    async function files() {
        const out = [];
        for (const d of downloads.splice(0)) {
            const name = d.suggestedFilename(); const dest = outFile(`k5-${PART}-dl-${String(++n).padStart(3, '0')}-${name}`); await d.saveAs(dest);
            const f = {name: name.replace(/\d{8}-\d{6}/, '{date}-{time}')};
            if (/\.tar\.gz$/.test(name)) { f.inside = execFileSync('tar', ['-tzf', dest], {encoding: 'utf8'}).trim().split('\n').map((x) => { const y = execFileSync('tar', ['-xzOf', dest, x], {encoding: 'utf8'}); return {name: x.replace(/\d{8}-\d{6}/, '{date}-{time}'), ...digest(y)}; }); } else Object.assign(f, digest(fs.readFileSync(dest, 'utf8')));
            out.push(f);
        }
        return out;
    }
    const cu = (C, p = '') => app.url(`/index.php/${C.path}${p}`);
    const as = async (C, who = 'mg') => { await signIn(page, who === 'admin' ? 'admin' : `${C.path}${who}`, {contextPath: C.path}); await idle(page); };
    const wait = async (ms = 700) => { await idle(page); await sleep(ms); await idle(page); };

    // ------------------------------------------------------------------ the DOIs page
    const panel = () => page.locator('.doiListPanel:visible').first();
    const row = (id) => page.locator(`[id$="-${id}"].listPanel__item--doi:visible`).first();
    async function dois(C, tab = null) {
        await page.goto('about:blank'); await page.goto(cu(C, '/dois')); await page.locator('.doiListPanel').first().waitFor({timeout: T}); await wait(600);
        if (tab) { await page.getByRole('tab', {name: tab, exact: true}).click(); await wait(600); }
    }
    const nameOf = (C, id) => (Object.entries(C.subs).find(([, v]) => String(v.id) === String(id)) || [C.issues.includes(String(id)) ? `issue${C.issues.indexOf(String(id)) + 1}` : `#${id}`])[0];
    const list = async (C) => page.locator('.listPanel__item--doi:visible').evaluateAll((els) => els.map((e) => [e.id.replace(/^.*-/, ''), e.querySelector('.listPanel__itemSummary .doiListItem__itemMetadata--badge')?.textContent.trim(), e.querySelector('input[type=checkbox]')?.checked ? ' ticked' : ''])).then((r) => Object.fromEntries(r.map(([id, b, t]) => [nameOf(C, id), `${b}${t}`])));
    async function openRow(id) { const r = row(id); await r.waitFor({timeout: T}); if (!(await r.locator('.listPanel__itemExpanded').count())) { await r.locator('.listPanel__itemActions button').last().click(); await sleep(400); } }
    /** An item as its expanded view shows it: badge, boxes, the agency panel. */
    async function view(id) {
        await openRow(id);
        return row(id).evaluate((e) => {
            const t = (x) => (x ? x.textContent.replace(/\s+/g, ' ').trim() : null); const x = e.querySelector('.listPanel__itemExpanded'); const d = x.querySelector('.doiListItem__depositorDetails'); const b = (z) => `${t(z)}${z.disabled ? ' (grey)' : ''}`;
            return {badge: t(e.querySelector('.listPanel__itemSummary .doiListItem__itemMetadata--badge')), boxes: [...x.querySelectorAll('tbody tr')].map((r) => `${t(r.querySelector('label'))}: ${r.querySelector('input')?.value}`), edit: [...x.querySelectorAll('.doiListPanel__itemExpandedActions button')].map(b),
                agency: d ? {name: t(d.querySelector('.doiListItem__depositorName')), says: t(d.querySelector('.doiListItem__depositorDescription')), buttons: [...d.querySelectorAll('button')].map(b)} : null, errorButtons: [...e.querySelectorAll('button')].filter((z) => /View Error/.test(t(z))).length};
        });
    }
    const rowButton = (id, name) => row(id).locator('.listPanel__itemExpanded').getByRole('button', {name, exact: true}).first();
    async function type(id, values, name) {
        await openRow(id); await rowButton(id, 'Edit').click(); await sleep(250); for (const [i, v] of Object.entries(values)) await row(id).locator('.listPanel__itemExpanded tbody input').nth(Number(i)).fill(v);
        took(); await rowButton(id, 'Save').click(); await rowButton(id, 'Edit').waitFor({timeout: 15000}).catch(() => {}); await wait(500); return {...(await snap(name)), sent: took(), ...(await view(id))};
    }
    const tick = async (ids) => { for (const id of ids) await row(id).locator('input[type="checkbox"]').first().check(); };
    const windows = async () => (await page.getByRole('dialog').allInnerTexts().catch(() => [])).map((x) => flat(x, 900)).filter(Boolean);
    /** Answer the open question window by the named button, then read what follows. */
    async function answer(C, button, name, cancel = false) {
        const d = page.getByRole('dialog').last(); await d.waitFor({timeout: T}); await page.locator('.pkpDropdown__action:visible').first().waitFor({state: 'detached', timeout: 10000}).catch(() => {}); await sleep(400);
        const o = {asked: (await windows())[0], buttons: (await d.getByRole('button').allInnerTexts()).map((x) => flat(x, 40))}; await snap(`${name}-asked`); took(); downloads.splice(0);
        if (cancel) { await d.getByRole('button', {name: 'Cancel', exact: true}).click(); await wait(600); o.sent = took(); o.list = await list(C); return o; }
        const from = agency.stub ? agency.stub.mark() : 0; await d.getByRole('button', {name: button, exact: true}).click(); await wait(1500); if (sent.some((x) => /export 200/.test(x))) await sleep(1200);
        const s = await snap(name); o.sent = took(); o.notices = s.notices; o.window = await windows(); o.at = rel(page.url()).replace(`/${C.path}`, ''); o.files = await files(); o.snap = s.snap;
        if (agency.stub) { const l = agency.stub.since(from).map((x) => x.replace(/^\S+ /, '')).filter((x) => /xsd/.test(x)); o.schema = l.length ? `${l.length} schema files read, the first: ${flat(l[0], 120)}` : 'no schema read'; }
        if (/\/dois(#|$)/.test(o.at)) { const ok = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last(); if (await ok.count()) { await ok.click(); await sleep(600); } o.list = await list(C); } else o.page = flat(await page.locator('body').innerText().catch(() => null), 300);
        return o;
    }
    async function bulk(C, label, ids, name, cancel = false) {
        await tick(ids); await panel().getByRole('button', {name: 'Bulk Actions'}).click(); await sleep(350); await page.locator('.pkpDropdown__action:visible').filter({hasText: new RegExp(`^\\s*${label}\\s*$`)}).first().click(); return answer(C, label, name, cancel);
    }
    async function depositAll(C, name, cancel = false) { await panel().getByRole('button', {name: 'Deposit All', exact: true}).click(); return answer(C, 'Deposit all DOIs', name, cancel); }
    async function filtered(C, names, tab = null) { const o = {}; for (const f of names) { await dois(C, tab); await panel().locator('.listPanel__sidebar button.pkpFilter__label').filter({hasText: new RegExp(`^\\s*${f}\\s*$`)}).first().click(); await wait(600); o[f] = Object.keys(await list(C)); } return o; }
    async function message(id, button, name) {
        await openRow(id); const b = rowButton(id, button); if (!(await b.count())) return {missing: button}; await b.click(); await sleep(800); const d = page.getByRole('dialog').last(); const s = await snap(name);
        const o = {title: flat(await d.getByRole('heading').first().innerText().catch(() => null)), text: flat(await d.innerText(), 1800), links: await d.getByRole('link').count(), markup: await d.locator('pre b, pre a, p b, p a').count(), buttons: (await d.getByRole('button').allInnerTexts()).map((x) => flat(x, 30)), snap: s.snap};
        await d.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(500); return o;
    }
    /** Evidence beside the screen: each version's DOI and its galleys', with the status (1 unregistered, 2 submitted, 3 registered, 4 error, 5 needs sync). */
    const db = (id) => q(`select 'v'||p.version||' '||case p.status when 3 then 'published' else 'unpublished' end, coalesce(d.doi,'-')||' s'||coalesce(d.status::text,'-'), 'galleys '||coalesce((select string_agg(coalesce(e.doi,'-')||' s'||coalesce(e.status::text,'-'), ',') from publication_galleys g left join dois e on e.doi_id=g.doi_id where g.publication_id=p.publication_id),'none') from publications p left join dois d on d.doi_id=p.doi_id where p.submission_id=${id} order by p.publication_id`);
    const issueDb = (C) => q(`select 'no '||i.number, coalesce(d.doi,'-')||' s'||coalesce(d.status::text,'-') from issues i left join dois d on d.doi_id=i.doi_id where i.journal_id=${C.id} order by i.number`);
    async function failedJobs(C, name) {
        await as(C, 'admin'); await page.goto(app.url('/index.php/index/admin/failedJobs')); await wait(1200); const s = await snap(name);
        const o = {rows: (await page.locator('main table tbody tr').allInnerTexts().catch(() => [])).map((x) => flat(x, 200)), stored: q('select count(*) from failed_jobs')[0], why: q("select left(split_part(exception, chr(10), 1), 260) from failed_jobs where payload like '%Deposit%' order by id desc limit 4"), snap: s.snap}; await as(C); return o;
    }

    // ------------------------------------------------------------------ the workflow window: a new version, its publish
    const wf = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const right = (name) => wf().locator('[data-cy="workflow-controls-right"]').getByRole('button', {name, exact: true});
    const dialogButton = (name) => page.locator('[data-cy="dialog"]').last().getByRole('button', {name, exact: true});
    async function at(C, key, entry = 'Title & Abstract') {
        await page.goto('about:blank'); await page.goto(cu(C, `/dashboard/editorial?workflowSubmissionId=${C.subs[key].id}`)); await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: T}).catch(() => {}); await wait(500);
        await wf().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${entry}\\s*$`)}).last().click(); await wait(900);
    }
    async function newVersion(C, key) { await at(C, key); await right('Create New Version').click(); await dialogButton('Yes').waitFor({timeout: T}); await dialogButton('Yes').click(); await wait(2500); return db(C.subs[key].id); }
    async function publish(C, key, name) {
        await at(C, key); let b = null; for (const x of ['Publish', 'Post', 'Schedule For Publication']) if (await right(x).count()) { b = x; break; }
        await right(b).click(); await wait(1500); const win = page.locator('.pkpWorkflow__publishModal').last(); await win.waitFor({timeout: T});
        const w = page.waitForResponse((r) => /\/publish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null); await win.locator('.pkpFormPage__footer button').last().click(); const r = await w; await wait(1500); await snap(name); return {pressed: b, status: r && r.status(), db: db(C.subs[key].id)};
    }
    async function setup(C, change) { const s = new DoiSettings(page, C.path); s.contextUrl = (c, p) => app.url(`/index.php/${c}${p}`); await s.goto('Setup'); await change(s); await snap('setup'); const r = await s.save(s.setup); return r.status(); }
    // "DOIs for all versions"
    const versionsWindow = () => page.getByRole('dialog').filter({hasText: 'DOIs for all versions'}).last();
    async function openVersions(id) { await openRow(id); await rowButton(id, 'View all').click(); await versionsWindow().waitFor({timeout: T}); await wait(400); return versionsWindow().locator('.doiListItem__versionContainer').evaluateAll((els) => els.map((x) => `${x.querySelector('a').textContent.trim()}: ${[...x.querySelectorAll('tbody tr')].map((r) => r.querySelector('input')?.value).join(', ')}`)); }
    /** One version's box typed in the window (block 0 is version 1: the window lists the oldest first) and saved. */
    async function typeVersion(id, block, value, name) {
        const before = await openVersions(id); const w = versionsWindow(); 
        await w.getByRole('button', {name: 'Edit', exact: true}).last().click(); await sleep(300); await w.locator('.doiListItem__versionContainer').nth(block).locator('tbody input').first().fill(value); took(); await w.getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(900); return {before, ...(await snap(name)), sent: took(), db: db(id)};
    }

    const PARTS = {
        // ============================================================ export: Rule 29's "Export DOIs" (v11), OJS5, OJS16, Settings 9, 16
        async export() {
            const C = await world('ex', crossref()); await sub(C, 'one', {...live, ...galley}); await sub(C, 'two', live); await sub(C, 'none', live); await sub(C, 'unpublished', toCopy); await sub(C, 'long', {...live, by: 'lo'});
            let D = null; if (isOJS) { D = await world('dc', datacite()); await sub(D, 'withGalley', {...live, ...galley}); await sub(D, 'alone', live); await sub(D, 'galleyOnly', {...live, ...galley}); await sub(D, 'none', live); await sub(D, 'unpublished', {...toCopy, ...galley}); await sub(D, 'subject', {...live, galleys: [{label: 'Data', file: PDF, genre: 'Data Set'}]}); }
            return async () => {
                const id = (k) => C.subs[k].id;
                await as(C); await dois(C); await step('clearNone', () => type(id('none'), {0: ''}, 'clear-none'));
                const ex = (W, k, ids, tab) => step(k, async () => { await dois(W, tab); return bulk(W, 'Export DOIs', ids, k); });
                await step('cancel', async () => { await dois(C); return bulk(C, 'Export DOIs', [id('one'), id('two')], 'cancel', true); });
                await ex(C, 'cr-one', [id('one')]); await ex(C, 'cr-two', [id('one'), id('two')]); await ex(C, 'cr-withUnpublished', [id('one'), id('unpublished')]);
                await ex(C, 'cr-none', [id('none')]); await ex(C, 'cr-noneAndOne', [id('one'), id('none')]); await ex(C, 'cr-long', [id('long')]);
                if (isOJS) { await ex(C, 'cr-issue', [C.issues[0]], 'Issues'); await ex(C, 'cr-issues', [C.issues[0], C.issues[1]], 'Issues'); await ex(C, 'cr-issueUnpublished', [C.issues[0], C.issues[2]], 'Issues'); }
                for (const who of isOJS ? ['ed', 'admin'] : ['admin']) { await as(C, who); await ex(C, `cr-one-${who}`, [id('one')]); }
                if (isOJS) {
                    const d = (k) => D.subs[k].id; await as(D); await dois(D);
                    await step('dc-clear', async () => ({galleyOnly: await type(d('galleyOnly'), {0: ''}, 'dc-clear-article'), none: await type(d('none'), {0: ''}, 'dc-clear-none')}));
                    for (const [k, ids] of [['alone', ['alone']], ['withGalley', ['withGalley']], ['two', ['alone', 'withGalley']], ['galleyOnly', ['galleyOnly']], ['none', ['none']], ['noneAndOne', ['alone', 'none']], ['withUnpublished', ['alone', 'unpublished']]]) await ex(D, `dc-${k}`, ids.map(d));
                    await step('subject', async () => { q(`insert into submission_file_settings (submission_file_id, locale, setting_name, setting_value) select g.submission_file_id, 'en', 'subject', 'K5 subject & more' from publication_galleys g where g.publication_id=${D.subs.subject.pub}`); return q(`select sf.submission_file_id, gs.setting_value, s.setting_value from publication_galleys g join submission_files sf using (submission_file_id) join genre_settings gs on gs.genre_id=sf.genre_id and gs.setting_name='name' left join submission_file_settings s on s.submission_file_id=sf.submission_file_id and s.setting_name='subject' where g.publication_id=${D.subs.subject.pub}`); }); await ex(D, 'dc-subject', [d('subject')]);
                    await ex(D, 'dc-issue', [D.issues[0]], 'Issues'); await ex(D, 'dc-issues', [D.issues[0], D.issues[1]], 'Issues');
                }
                // no connection: a dead port, then a proxy whose name does not resolve
                offline(); if (isOJS) { const d = (k) => D.subs[k].id; await ex(D, 'off-dc-alone', [d('alone')]); await ex(D, 'off-dc-withGalley', [d('withGalley')]); await ex(D, 'off-dc-issue', [D.issues[0]], 'Issues'); }
                await as(C); await ex(C, 'off-cr-one', [id('one')]); if (isOJS) await ex(C, 'off-cr-issue', [C.issues[0]], 'Issues'); proxy(NAMELESS); await ex(C, 'nameless-cr-one', [id('one')]);
                online();
                if (isOJS) { // the tar program: none named, then one that cannot be run
                    const d = (k) => D.subs[k].id; conf([['cli', 'tar', '']]); await ex(C, 'tar-cr-one', [id('one')]); await as(D);
                    await ex(D, 'tar-dc-alone', [d('alone')]); await step('tar-back', async () => { await page.goBack(); await wait(900); const s = await snap('tar-back'); return {at: rel(page.url()), notices: s.notices, list: await list(D)}; });
                    await ex(D, 'tar-dc-two', [d('alone'), d('withGalley')]); await ex(D, 'tar-dc-issue', [D.issues[0]], 'Issues'); conf([['cli', 'tar', '/nowhere/tar']]); await ex(D, 'tarMissing-dc-alone', [d('alone')]);
                    conf([['cli', 'tar', '/bin/tar']]); await ex(D, 'tarBack-dc-alone', [d('alone')]);
                }
            };
        },
        // ============================================================ deposit: Rules 29, 30, 33, 33a; A4, A15, OJS4, OJS5 (v12, v14)
        async deposit() {
            const C = await world('dp', {...crossref(), ...(isOPS ? {doiVersioning: false} : {})}); for (const k of ['one', 'two', 'three', 'none', 'versioned', 'marked', 'named']) await sub(C, k, live); await sub(C, 'unpublished', toCopy);
            let D = null, Y = null; if (isOJS) { D = await world('dd', datacite()); await sub(D, 'both', {...live, ...galley}); await sub(D, 'galleyOnly', {...live, ...galley}); await sub(D, 'none', live); }
            if (isOPS) { Y = await world('dy', {...crossref(), doiVersioning: true}); await sub(Y, 'versioned', live); }
            return async () => {
                const id = (k) => C.subs[k].id; const both = async (W, k) => { const now = await view(W.subs[k].id); await dois(W); const s = await snap(`${k}-reloaded`); return {now, reloaded: await view(W.subs[k].id), db: db(W.subs[k].id), snap: s.snap}; };
                await as(C); await step('newVersion', () => newVersion(C, 'versioned')); await dois(C); await type(id('none'), {0: ''}, 'clear-none');
                await step('panels', async () => { const o = {}; await dois(C); for (const k of ['unpublished', 'one', 'none', 'versioned']) o[k] = await view(id(k)); o.snap = (await snap('panels')).snap; await rowButton(id('one'), 'Edit').click(); await sleep(300); o.oneEditing = await view(id('one')); await snap('panel-editing'); return o; });
                await step('cancel', async () => { await dois(C); return bulk(C, 'Deposit DOIs', [id('one')], 'cancel', true); });
                await step('withUnpublished', async () => { await dois(C); return {...(await bulk(C, 'Deposit DOIs', [id('one'), id('unpublished')], 'with-unpublished')), queued: queued()}; });
                await step('rowButton', async () => { await dois(C); await openRow(id('one')); await rowButton(id('one'), 'Deposit DOI(s)').click(); return {...(await answer(C, 'Deposit DOIs', 'row-button')), queued: queued(), ...(await both(C, 'one'))}; });
                await step('two', async () => { await dois(C); return {...(await bulk(C, 'Deposit DOIs', [id('two'), id('three')], 'two')), queued: queued(), ...(await both(C, 'two'))}; });
                await step('none', async () => { await dois(C); return {...(await bulk(C, 'Deposit DOIs', [id('none')], 'none')), queued: queued(), ...(await both(C, 'none'))}; });
                await step('versioned', async () => { await dois(C); return {...(await bulk(C, 'Deposit DOIs', [id('versioned')], 'versioned')), ...(await both(C, 'versioned'))}; });
                if (isOJS) await step('issue', async () => { await dois(C, 'Issues'); const a = await bulk(C, 'Deposit DOIs', [C.issues[0]], 'issue'); const now = await view(C.issues[0]); await dois(C, 'Issues'); return {...a, now, reloaded: await view(C.issues[0]), db: issueDb(C), queued: queued()}; });
                if (isOPS) { await as(Y); await step('yes', async () => { const v = await newVersion(Y, 'versioned'); await dois(Y); const all = await openVersions(Y.subs.versioned.id); await versionsWindow().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(500); let typed = null; if (/: $/.test(all[1])) typed = await typeVersion(Y.subs.versioned.id, 1, `10.1234/k5v2${Y.path.slice(-6)}`, 'yes-typed'); await dois(Y); return {v, all, typed, ...(await bulk(Y, 'Deposit DOIs', [Y.subs.versioned.id], 'yes')), db: db(Y.subs.versioned.id)}; }); }
                if (isOJS) { const d = (k) => D.subs[k].id; await as(D); await dois(D); await type(d('galleyOnly'), {0: ''}, 'dc-clear-article'); await type(d('none'), {0: ''}, 'dc-clear-none');
                    for (const k of ['both', 'galleyOnly', 'none']) await step(`dc-${k}`, async () => { await dois(D); return {...(await bulk(D, 'Deposit DOIs', [d(k)], `dc-${k}`)), queued: queued(), ...(await both(D, k))}; });
                    await step('dc-issue', async () => { await dois(D, 'Issues'); return {...(await bulk(D, 'Deposit DOIs', [D.issues[0]], 'dc-issue')), db: issueDb(D)}; }); await as(C); } else await as(C);
                await step('submittedFilter', () => filtered(C, ['Submitted', 'Has Error']));
                offline(); await step('failedJobsBefore', () => failedJobs(C, 'failed-jobs-before')); await step('tool', runTool); await step('failedJobs', () => failedJobs(C, 'failed-jobs'));
                await step('afterTool', async () => { await dois(C); const o = {list: await list(C)}; for (const k of ['one', 'none', 'versioned']) o[k] = await view(id(k)); o.snap = (await snap('after-tool')).snap; o.db = db(id('versioned')); return o; });
                await step('viewError', async () => { await dois(C); return message(id('one'), 'View Error', 'view-error'); });
                await step('errorEditing', async () => { await dois(C); await openRow(id('one')); await rowButton(id('one'), 'Edit').click(); await sleep(300); const o = await view(id('one')); await snap('error-editing'); return o; });
                await step('errorFilter', () => filtered(C, ['Has Error', 'Submitted', 'Unregistered', 'Needs DOI']));
                if (isOJS) { await step('issueError', async () => { await dois(C, 'Issues'); return {list: await list(C), view: await view(C.issues[0]), window: await message(C.issues[0], 'View Error', 'issue-view-error'), filter: await filtered(C, ['Has Error'], 'Issues'), db: issueDb(C)}; });
                    await as(D); await step('dc-after', async () => { await dois(D); const o = {list: await list(D)}; for (const k of ['both', 'galleyOnly', 'none']) o[k] = {...(await view(D.subs[k].id)), db: db(D.subs[k].id)}; o.snap = (await snap('dc-after')).snap; o.window = await message(D.subs.both.id, 'View Error', 'dc-view-error'); o.filter = await filtered(D, ['Has Error', 'Submitted']); await dois(D, 'Issues'); o.issue = await view(D.issues[0]); return o; }); await as(C); }
                if (isOPS) { await as(Y); await step('yes-after', async () => { await dois(Y); return {view: await view(Y.subs.versioned.id), db: db(Y.subs.versioned.id)}; }); await as(C); }
                proxy(NAMELESS); await step('nameless', async () => { await dois(C); const a = await bulk(C, 'Deposit DOIs', [id('named')], 'nameless'); const t = await runTool(); await dois(C); return {notices: a.notices, t, view: await view(id('named')), window: await message(id('named'), 'View Error', 'nameless-view-error')}; }); offline();
                await step('marked', async () => { const o = {}; for (const [k, a] of [['registered', 'Mark DOIs Registered'], ['needsSync', 'Mark DOIs Needs Sync'], ['unregistered', 'Mark DOIs Unregistered']]) { await dois(C); await bulk(C, a, [id('marked')], `marked-${k}`); o[k] = await view(id('marked')); await snap(`marked-${k}-open`); } return o; });
                await step('errorMarked', async () => { const o = {}; for (const [k, a] of [['registered', 'Mark DOIs Registered'], ['needsSync', 'Mark DOIs Needs Sync']]) { await dois(C); await bulk(C, a, [id('one')], `error-${k}`); o[k] = await view(id('one')); } return o; });
                await step('depositAgain', async () => { await dois(C); await bulk(C, 'Deposit DOIs', [id('two')], 'deposit-again'); return both(C, 'two'); });
                await step('leave', async () => { await dois(C); await tick([id('three')]); const b = questions.length; await page.locator('a[href*="/management/tools"]').first().click(); await wait(900); const to = rel(page.url()); await page.goBack(); await wait(1200); return {to, asked: questions.slice(b), list: await list(C)}; });
            };
        },
        // ============================================================ all: Rules 29 "Deposit All", 29a; OJS5 (v12)
        async all() {
            const C = await world('al', {...crossref(), ...(isOPS ? {doiVersioning: false} : {})}); for (const k of ['unregistered', 'error', 'needsSync', 'registered', 'submitted', 'none', 'versioned']) await sub(C, k, live); await sub(C, 'unpublished', toCopy);
            let G = null, U = null, Y = null;
            if (isOJS) { G = await world('ga', datacite(['publication', 'issue'])); for (const k of ['registered', 'submitted', 'fresh', 'none']) await sub(G, k, {...live, ...galley}); U = await world('gu', datacite(['representation'])); await sub(U, 'galleyOnly', {...live, ...galley}); await sub(U, 'other', {...live, ...galley}); }
            if (isOPS) { Y = await world('ay', {...crossref(), doiVersioning: true}); await sub(Y, 'both', live); await sub(Y, 'older', live); await sub(Y, 'control', live); }
            return async () => {
                const id = (k) => C.subs[k].id;
                await as(C); await newVersion(C, 'versioned'); await dois(C); await type(id('none'), {0: ''}, 'clear-none');
                offline(); await dois(C); await bulk(C, 'Deposit DOIs', [id('error')], 'make-error'); await runTool(); online();
                await dois(C); await bulk(C, 'Mark DOIs Registered', [id('needsSync'), id('registered')], 'make-registered'); await dois(C); await bulk(C, 'Mark DOIs Needs Sync', [id('needsSync')], 'make-sync'); await dois(C); await bulk(C, 'Deposit DOIs', [id('submitted')], 'make-submitted');
                if (isOJS) await step('issueTwice', async () => { const i = C.issues[0]; const o = {}; for (const k of ['first', 'second']) { await dois(C, 'Issues'); const a = await bulk(C, 'Deposit DOIs', [i], `issue-${k}`); o[k] = {notices: a.notices, list: a.list, queued: queued()}; } await dois(C, 'Issues'); await openRow(i); await rowButton(i, 'Deposit DOI(s)').click(); const a = await answer(C, 'Deposit DOIs', 'issue-own-button'); o.ownButton = {notices: a.notices, list: a.list, queued: queued()}; return o; });
                await step('before', async () => { await dois(C); const o = {list: await list(C), queued: queued()}; if (isOJS) o.issues = issueDb(C); return o; });
                await step('cancel', async () => { await dois(C); return {...(await depositAll(C, 'cancel', true)), queued: queued()}; });
                await step('all', async () => { await dois(C); const a = await depositAll(C, 'all'); await dois(C); const o = {...a, reloaded: await list(C), queued: queued(), names: C.subs, versioned: db(id('versioned'))}; if (isOJS) { await dois(C, 'Issues'); o.issues = await list(C); o.issueDb = issueDb(C); } return o; });
                await step('tool', async () => { agency.take(); const t = await runTool(); await dois(C); const o = {t, received: agency.take().map((x) => ({to: x.to, dois: x.dois, issue: x.issue})), list: await list(C), db: q(`select d.doi, d.status from dois d where d.context_id=${C.id} order by 1`)}; if (isOJS) { await dois(C, 'Issues'); o.issues = await list(C); } return o; });
                await step('nothingLeft', async () => { await dois(C); const a = await depositAll(C, 'nothing-left'); return {...a, queued: queued()}; });
                await step('versionedPublished', async () => { const p = await publish(C, 'versioned', 'versioned-publish'); await dois(C); return {p, list: await list(C)}; });
                await step('roles', async () => { const o = {}; for (const who of isOJS ? ['ed', 'admin'] : ['admin']) { await as(C, who); await dois(C); o[who] = await depositAll(C, `all-${who}`); o[who].queued = queued(); await runTool(); } return o; });
                if (isOJS) {
                    const g = (k) => G.subs[k].id; await as(G); await dois(G); await type(g('none'), {0: ''}, 'ga-clear-none'); await dois(G); await bulk(G, 'Mark DOIs Registered', [g('registered')], 'ga-registered'); await dois(G); await bulk(G, 'Deposit DOIs', [g('submitted')], 'ga-submitted');
                    await step('ga-tick', async () => ({status: await setup(G, async (s) => { await s.kindBox('Article galleys, such as a published PDF').check(); })}));
                    await step('ga-assign', async () => { await dois(G); const none = db(g('none')); const a = await bulk(G, 'Assign DOIs', [g('registered'), g('submitted'), g('fresh')], 'ga-assign'); return {notices: a.notices, list: a.list, none}; });
                    await step('ga-none', async () => { await dois(G); const v = await view(g('none')); return type(g('none'), {[v.boxes.length - 1]: `10.1234/k5g${G.path.slice(-6)}`}, 'ga-none-typed'); });
                    await step('ga-before', async () => { await dois(G); const o = {list: await list(G)}; for (const k of Object.keys(G.subs)) o[k] = {...(await view(g(k))), db: db(g(k))}; o.filters = await filtered(G, ['Needs DOI', 'DOI Assigned', 'Unregistered', 'Submitted', 'Registered']); o.queued = queued(); return o; });
                    await step('ga-all', async () => { await dois(G); const a = await depositAll(G, 'ga-all'); const o = {...a, queued: queued()}; await dois(G); for (const k of Object.keys(G.subs)) o[k] = {badge: (await view(g(k))).badge, db: db(g(k))}; o.filters = await filtered(G, ['Unregistered', 'Submitted', 'Registered']); o.issues = issueDb(G); return o; });
                    await step('ga-tool', async () => { agency.take(); const t = await runTool(); const o = {t, received: agency.take().filter((x) => /metadata/.test(x.to)).map((x) => x.dois)}; for (const k of Object.keys(G.subs)) o[k] = db(g(k)); await dois(G); o.list = await list(G); o.issues = issueDb(G); return o; });
                    await step('ga-again', async () => { await dois(G); const a = await depositAll(G, 'ga-again'); return {notices: a.notices, list: a.list, queued: queued()}; });
                    await as(U); const u = (k) => U.subs[k].id;
                    await step('gu-all', async () => { await dois(U); const before = {list: await list(U), galleyOnly: await view(u('galleyOnly'))}; await bulk(U, 'Deposit DOIs', [u('other')], 'gu-deposit'); const q1 = queued(); await dois(U); const a = await depositAll(U, 'gu-all'); const o = {before, afterDeposit: q1, ...a, queued: queued(), galleyOnly: db(u('galleyOnly')), other: db(u('other'))}; agency.take(); o.t = await runTool(); o.received = agency.take().filter((x) => /metadata/.test(x.to)).map((x) => x.dois); o.after = {galleyOnly: db(u('galleyOnly')), other: db(u('other'))}; return o; });
                }
                if (isOPS) {
                    const y = (k) => Y.subs[k].id; await as(Y); for (const k of ['both', 'older']) await step(`ay-version-${k}`, async () => { await newVersion(Y, k); return publish(Y, k, `ay-${k}-post`); });
                    await step('ay-older', async () => { // two people at once: the window opened before the marking types the older version's DOI after it
                        await dois(Y); const cleared = await typeVersion(y('older'), 0, '', 'ay-older-cleared'); await dois(Y); await openVersions(y('older')); const w = versionsWindow(); await w.getByRole('button', {name: 'Edit', exact: true}).last().click(); await sleep(300);
                        const first = page; const second = await page.context().newPage(); page = second; await dois(Y); const m = await bulk(Y, 'Mark DOIs Registered', [y('older')], 'ay-older-registered'); await second.close(); page = first; const marked = db(y('older'));
                        await w.locator('.doiListItem__versionContainer').nth(0).locator('tbody input').first().fill(`10.1234/k5old${Y.path.slice(-6)}`); await w.getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(900); return {cleared: cleared.db, marked, notices: m.notices, typed: db(y('older'))};
                    });
                    await step('ay-before', async () => { await dois(Y); return {list: await list(Y), both: db(y('both')), older: db(y('older')), filters: await filtered(Y, ['Unregistered', 'Registered', 'DOI Assigned', 'Needs DOI'])}; });
                    await step('ay-all', async () => { await dois(Y); const a = await depositAll(Y, 'ay-all'); return {...a, queued: queued(), names: Y.subs, both: db(y('both')), older: db(y('older'))}; });
                    await step('ay-tool', async () => { agency.take(); const t = await runTool(); await dois(Y); return {t, received: agency.take().map((x) => ({dois: x.dois, pages: x.pages, relations: x.relations})), list: await list(Y), both: db(y('both')), older: db(y('older'))}; });
                }
            };
        },
        // ============================================================ agency: Rules 30, 33 (v14): what the agency answers
        async agency() {
            const C = await world('ag', crossref()); for (const k of ['ok', 'refuse', 'unauthorized', 'broken', 'failure']) await sub(C, k, live); await sub(C, 'long', {...live, by: 'lo'}); await sub(C, 'none', live);
            let D = null, X = null; if (isOJS) { D = await world('ad', datacite()); await sub(D, 'ok', {...live, ...galley}); await sub(D, 'refuse', live); await sub(D, 'none', live); await sub(D, 'galleyOnly', {...live, ...galley}); X = await world('at', datacite(['publication'], {testMode: true, testUsername: 'K5TEST', testPassword: 'k5test', testDOIPrefix: '10.5072'})); await sub(X, 'ok', live); }
            const Z = await world('az', crossref(null, {testMode: true})); await sub(Z, 'ok', live); await sub(Z, 'unauthorized', live);
            return async () => {
                const round = (W, k, mode, name) => step(name, async () => {
                    agency.mode = mode; agency.take(); await dois(W); const a = await bulk(W, 'Deposit DOIs', [W.subs[k].id], name); const waiting = await view(W.subs[k].id); const t = await runTool(); await dois(W);
                    const o = {notices: a.notices, waiting: waiting.agency, t: t.log, received: agency.take().map((x) => ({to: x.to, dois: x.dois, body: x.body})), after: await view(W.subs[k].id), db: db(W.subs[k].id)}; o.snap = (await snap(`${name}-after`)).snap;
                    for (const b of ['View Record', 'View Error']) if (o.after.agency.buttons.some((x) => x.startsWith(b))) o[b] = await message(W.subs[k].id, b, `${name}-${b.replace(' ', '-')}`); return o;
                });
                await as(C); for (const k of ['ok', 'refuse', 'unauthorized', 'broken', 'failure']) await round(C, k, k, `cr-${k}`); await round(C, 'long', 'refuse', 'cr-long');
                await step('cr-ok-sync', async () => { await dois(C); await bulk(C, 'Mark DOIs Needs Sync', [C.subs.ok.id], 'cr-ok-sync'); return view(C.subs.ok.id); });
                await round(C, 'ok', 'ok', 'cr-ok-again'); await round(C, 'refuse', 'ok', 'cr-refuse-again');
                await step('hasError', () => filtered(C, ['Has Error', 'Registered']));
                await dois(C); await type(C.subs.none.id, {0: ''}, 'clear-none'); await round(C, 'none', 'ok', 'cr-none'); await step('failedJobsNone', () => failedJobs(C, 'failed-jobs-none'));
                await step('okMarked', async () => { await dois(C); await bulk(C, 'Mark DOIs Registered', [C.subs.ok.id], 'ok-marked'); return view(C.subs.ok.id); });
                if (isOJS) await step('issue', async () => { agency.mode = 'ok'; agency.take(); await dois(C, 'Issues'); await bulk(C, 'Deposit DOIs', [C.issues[0]], 'issue'); await runTool(); await dois(C, 'Issues'); return {received: agency.take(), view: await view(C.issues[0]), record: await message(C.issues[0], 'View Record', 'issue-view-record')}; });
                if (isOJS) { await as(D); await round(D, 'ok', 'ok', 'dc-ok'); await round(D, 'refuse', 'refuse', 'dc-refuse'); await dois(D); for (const k of ['none', 'galleyOnly']) await type(D.subs[k].id, {0: ''}, `dc-clear-${k}`); await round(D, 'none', 'ok', 'dc-none'); await round(D, 'galleyOnly', 'ok', 'dc-galleyOnly'); await as(X); await round(X, 'ok', 'ok', 'dc-testing'); }
                await as(Z); await round(Z, 'ok', 'ok', 'cr-testing'); await round(Z, 'unauthorized', 'unauthorized', 'cr-testing-unauthorized');
                await step('failedJobs', () => failedJobs(C, 'failed-jobs'));
            };
        },
        // ============================================================ runner: Rules 33a, 33b, Settings 15, OPS8
        async runner() {
            const C = await world('ru', crossref()); for (const k of ['tool', 'own', 'site', 'ownOff', 'siteOff']) await sub(C, k, {...live, ...galley});
            return async () => {
                const id = (k) => C.subs[k].id; const runs = (v) => conf([['queues', 'job_runner', v]]);
                const outcome = async (k) => { for (let i = 0; i < 8 && queued().length; i++) await sleep(1000); const o = {left: queued(), received: agency.take().map((x) => ({dois: x.dois, pages: x.pages}))}; await dois(C); o.view = await view(id(k)); o.snap = (await snap(`${k}-after`)).snap; if (o.view.agency.buttons.includes('View Error')) o.window = await message(id(k), 'View Error', `${k}-view-error`); return o; };
                await as(C); await step('exported', async () => { await dois(C); const a = await bulk(C, 'Export DOIs', [id('tool')], 'exported'); return a.files; });
                await step('tool', async () => { agency.take(); await dois(C); await bulk(C, 'Deposit DOIs', [id('tool')], 'tool'); const t = await runTool(); return {t, ...(await outcome('tool'))}; });
                await step('ownPage', async () => { runs('On'); await dois(C); const a = await bulk(C, 'Deposit DOIs', [id('own')], 'own'); const o = {now: a.list, notices: a.notices, ...(await outcome('own'))}; runs('Off'); return o; });
                if (isOJS) await step('ownIssue', async () => { runs('On'); await dois(C, 'Issues'); const a = await bulk(C, 'Deposit DOIs', [C.issues[0]], 'own-issue'); await sleep(1500); const o = {now: a.list, notices: a.notices, left: queued()}; await dois(C, 'Issues'); o.reloaded = await list(C); runs('Off'); return o; });
                const site = async (k) => { const {page: ap, close: ac} = await launch(app); await signIn(ap, 'admin'); await ap.goto(app.url('/index.php/index/admin')); await idle(ap); await dois(C); await bulk(C, 'Deposit DOIs', [id(k)], k); const before = queued(); runs('On'); await ap.goto(app.url('/index.php/index/admin')); await idle(ap); await sleep(2500); runs('Off'); const s = await snap(`${k}-admin`, ap); await ac(); return {before, admin: s.snap, ...(await outcome(k))}; };
                await step('sitePage', () => site('site')); offline(); await step('sitePageOffline', () => site('siteOff'));
                await step('ownPageOffline', async () => { runs('On'); await dois(C); const a = await bulk(C, 'Deposit DOIs', [id('ownOff')], 'own-off'); const o = {now: a.list, ...(await outcome('ownOff'))}; runs('Off'); return o; });
                await step('siteAddress', async () => { const {page: rp, close: rc} = await launch(app); const o = {}; const p = isOPS ? `/preprint/view/${id('tool')}/version/${C.subs.tool.pub}` : `/article/view/${id('tool')}`; for (const [k, c] of [['own', C.path], ['site', 'index']]) { const r = await rp.goto(app.url(`/index.php/${c}${p}`)); await idle(rp); const s = await snap(`address-${k}`, rp); o[k] = {status: r.status(), at: rel(rp.url()), heading: flat(await rp.locator('h1').last().innerText().catch(() => null), 100), snap: s.snap}; } await rc(); return o; });
            };
        },
        // ============================================================ files: Rule 29b, OPS6 (v13)
        async files() {
            const B = {en: '<p>First <em>slanted</em> &amp; <strong>bold</strong> paragraph with <a href="https://example.org/x">a link</a>.</p><p>Second line one<br>line two.</p><ul><li>apples</li><li>pears</li></ul>', fr_CA: '<p>Résumé <em>penché</em> en français.</p>'};
            const two = {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0, abstractsNotRequired: true}], context: {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}};
            const C = await world('fi', {...crossref(), ...two, metadata: {citations: 'request'}, ...(isOPS ? {doiVersioning: false} : {})});
            await sub(C, 'rich', {...live, ...galley, title: {en: 'hkrb forest trees &amp; <i>shrubs</i>', fr_CA: 'arbres de la forêt'}, subtitle: {en: 'rocks &amp; sand'}, abstract: B, citationsRaw: 'Alpha study 2020. https://doi.org/10.1234/abcd\nBeta study 2021.'});
            await sub(C, 'faces', {...live, title: 'a &lt;b&gt; c <b>bold</b><u>under</u> x<sup>2</sup> H<sub>2</sub>O'}); await sub(C, 'split', {...live, title: 'fo<i>re</i>st w<b>oo</b>ds'}); await sub(C, 'slanted', {...live, title: '<i>Whole slanted title</i>'}); await sub(C, 'emphasis', {...live, title: 'an <em>em</em> and a <strong>strong</strong>'}); await sub(C, 'plain', live); await sub(C, 'noAbstract', toCopy); await sub(C, 'versions', live); await sub(C, 'none', live);
            let Y = null; if (isOPS) { Y = await world('fy', {...crossref(), doiVersioning: true}); await sub(Y, 'own', live); await sub(Y, 'gap', live); }
            return async () => {
                const id = (k) => C.subs[k].id; const file = (W, k, name) => step(name || k, async () => { await dois(W); const a = await bulk(W, 'Export DOIs', [W.subs[k].id], name || k); return {db: db(W.subs[k].id), pubs: q(`select publication_id from publications where submission_id=${W.subs[k].id} order by 1`), notices: a.notices, window: a.window, files: a.files}; });
                await as(C); await step('version2', async () => { await newVersion(C, 'versions'); return publish(C, 'versions', 'version2'); });
                await step('emptyAbstract', async () => { await at(C, 'noAbstract'); await wf().locator('[id="titleAbstract-prefix-control-en"]').fill("L'"); const f = page.frameLocator('iframe[id*="abstract"][id*="-en"]').first().locator('body'); await f.click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await sleep(400); await wf().getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(1500); const s = await snap('empty-abstract'); const stored = q(`select locale, setting_value from publication_settings where publication_id=${C.subs.noAbstract.pub} and setting_name in ('abstract','prefix','title')`); return {notices: s.notices, stored}; });
                if (isOPS) await step('noAbstractPost', () => publish(C, 'noAbstract', 'no-abstract-post'));
                else await step('noAbstractPublish', async () => { await at(C, 'noAbstract'); await right('Schedule For Publication').click(); await wait(1500); const s = page.locator('select[name="issueId"]').last(); if (await s.isVisible().catch(() => false)) { await s.selectOption(C.issues[0]); await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).click(); await wait(1800); } const win = page.locator('.pkpWorkflow__publishModal').last(); await win.waitFor({timeout: T}); await win.locator('.pkpFormPage__footer button').last().click(); await wait(2000); await snap('no-abstract-publish'); return db(id('noAbstract')); });
                for (const k of ['rich', 'faces', 'split', 'slanted', 'emphasis', 'plain', 'noAbstract', 'versions']) await file(C, k);
                if (isOJS) await step('issue', async () => { await dois(C, 'Issues'); return (await bulk(C, 'Export DOIs', [C.issues[0]], 'issue')).files; });
                await step('deposited', async () => { agency.take(); await dois(C); await bulk(C, 'Deposit DOIs', [id('rich')], 'deposited'); await runTool(); return agency.take(); });
                if (isOPS) {
                    await step('switchYes', async () => ({status: await setup(C, async (s) => { await s.versioningRadio('Yes').check(); })})); await file(C, 'versions', 'shared-yes');
                    await step('sharedWindow', async () => { await dois(C); const v = await openVersions(id('versions')); const s = await snap('shared-window'); return {v, snap: s.snap}; });
                    await step('sharedDeposit', async () => { agency.take(); await dois(C); await bulk(C, 'Deposit DOIs', [id('versions')], 'shared-deposit'); await runTool(); return agency.take().map((x) => ({dois: x.dois, pages: x.pages})); });
                    await step('sharedRefused', async () => { agency.mode = 'failure'; await dois(C); await bulk(C, 'Mark DOIs Unregistered', [id('versions')], 'shared-unregistered'); await dois(C); await bulk(C, 'Deposit DOIs', [id('versions')], 'shared-refused'); await runTool(); agency.mode = 'ok'; agency.take(); await dois(C); const after = await view(id('versions')); await dois(C); await bulk(C, 'Mark DOIs Registered', [id('versions')], 'shared-marked'); return {after, marked: await view(id('versions'))}; });
                    await as(Y); for (const k of ['own', 'gap']) await step(`version-${k}`, async () => { await newVersion(Y, k); return publish(Y, k, `fy-${k}-post`); });
                    await file(Y, 'own', 'yes-own'); await step('gapCleared', async () => { await dois(Y); return typeVersion(Y.subs.gap.id, 0, '', 'gap-cleared'); }); await file(Y, 'gap', 'yes-gap');
                }
            };
        },
        // ============================================================ extra: Rule 29a's "ticked kinds" {OJS}; Rules 29, 32: an unposted version's own DOI {OPS}
        async extra() {
            if (isOPS) {
                const Y = await world('xy', {...crossref(), doiVersioning: true}); await sub(Y, 'ahead', live);
                return async () => {
                    const id = Y.subs.ahead.id; await as(Y); await newVersion(Y, 'ahead'); await dois(Y); await step('typed', () => typeVersion(id, 1, `10.1234/k5x2${Y.path.slice(-6)}`, 'ahead-typed'));
                    await step('deposited', async () => { await dois(Y); const a = await bulk(Y, 'Deposit DOIs', [id], 'ahead-deposit'); return {notices: a.notices, db: db(id)}; });
                    await step('answered', async () => { agency.take(); const t = await runTool(); await dois(Y); const v = await view(id); return {t, received: agency.take().map((x) => ({dois: x.dois, pages: x.pages})), view: v, window: await openVersions(id), db: db(id)}; });
                    await step('posted', async () => { const p = await publish(Y, 'ahead', 'ahead-post'); await dois(Y); return {p, view: await view(id)}; });
                };
            }
            const W = {}; const CASES = [['xi', 'Issues', crossref()], ['xa', 'Articles', crossref()], ['xg', 'Articles', datacite()]];
            for (const [k, , spec] of CASES) { W[k] = await world(k, spec); await sub(W[k], 'work', {...live, ...galley}); }
            return async () => {
                for (const [k, off] of CASES) {
                    const C = W[k]; const id = C.subs.work.id; const state = () => ({work: db(id), issues: issueDb(C)}); await as(C);
                    await step(`${k}-untick`, async () => ({off, status: await setup(C, async (s) => { await s.kindBox(off).uncheck(); }), before: state()}));
                    await step(`${k}-all`, async () => { await dois(C); const a = await depositAll(C, `${k}-all`); return {notices: a.notices, list: a.list, queued: queued(), ...state()}; });
                    await step(`${k}-ran`, async () => { agency.take(); await runTool(); return {received: agency.take().map((x) => x.dois || x.body), ...state()}; });
                    if (k === 'xg') await step('xg-deposit', async () => { await dois(C); const a = await bulk(C, 'Deposit DOIs', [id], 'xg-deposit'); agency.take(); await runTool(); return {notices: a.notices, received: agency.take().map((x) => x.dois || x.body), ...state()}; });
                }
            };
        },
        // ============================================================ abstract: Rule 29b, an abstract typed on screen (what the editor stores between blocks is its own)
        async abstract() {
            const C = await world('ab', {...crossref(), ...(isOPS ? {doiVersioning: false} : {})}); await sub(C, 'typed', toCopy);
            return async () => {
                const id = C.subs.typed.id; await as(C);
                await step('typed', async () => {
                    await at(C, 'typed'); const frame = page.locator('iframe[id*="abstract"]').first(); const box = frame.locator('xpath=ancestor::*[contains(@class,"tox-tinymce")][1]'); const f = page.frameLocator('iframe[id*="abstract"]').first().locator('body');
                    await f.click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type('First paragraph ends.'); await page.keyboard.press('Enter'); await page.keyboard.type('Second one, line one'); await page.keyboard.press('Shift+Enter'); await page.keyboard.type('line two'); await page.keyboard.press('Enter');
                    const buttons = await box.locator('button').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') || e.title)); const b = box.getByRole('button', {name: /bullet/i}).first(); const listed = await b.isVisible().catch(() => false); if (listed) { await b.click(); await page.keyboard.type('apples'); await page.keyboard.press('Enter'); await page.keyboard.type('pears'); }
                    await sleep(500); await wf().getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(1500); const s = await snap('abstract-typed'); return {buttons, listed, notices: s.notices, stored: sql(app, `select setting_value from publication_settings where publication_id=${C.subs.typed.pub} and setting_name='abstract'`)};
                });
                await step('live', async () => { if (isOPS) return publish(C, 'typed', 'abstract-post'); await at(C, 'typed'); await right('Schedule For Publication').click(); await wait(1500); const s = page.locator('select[name="issueId"]').last(); if (await s.isVisible().catch(() => false)) { await s.selectOption(C.issues[0]); await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).click(); await wait(1800); } const win = page.locator('.pkpWorkflow__publishModal').last(); await win.waitFor({timeout: T}); await win.locator('.pkpFormPage__footer button').last().click(); await wait(2000); return db(id); });
                await step('file', async () => { await dois(C); const a = await bulk(C, 'Export DOIs', [id], 'abstract-file'); const dl = fs.readdirSync(path.dirname(outFile('x'))).filter((x) => /^k5-abstract-dl-/.test(x)).map((x) => path.join(path.dirname(outFile('x')), x)).sort((m, k) => fs.statSync(k).mtimeMs - fs.statSync(m).mtimeMs)[0]; return {notices: a.notices, raw: (/<jats:abstract[\s\S]*?<\/jats:abstract>/.exec(fs.readFileSync(dl, 'utf8')) || [null])[0]}; });
            };
        },
        // ============================================================ control: no agency (three apps), on the fleet
        async control() {
            const C = await world('co'); await sub(C, 'published', live); await sub(C, 'unpublished', toCopy);
            return async () => { for (const who of ['mg', ...(isOPS ? [] : ['ed']), 'admin']) { await as(C, who); await step(`control-${who}`, async () => { await dois(C); const header = (await panel().locator('.pkpHeader').first().getByRole('button').allInnerTexts()).map((x) => flat(x, 40)); await panel().getByRole('button', {name: 'Bulk Actions'}).click(); await sleep(350); const menu = (await page.locator('.pkpDropdown__action:visible').allInnerTexts()).map((x) => flat(x, 40)); const s = await snap(`control-${who}`); await panel().getByRole('button', {name: 'Bulk Actions'}).click(); return {header, menu, published: await view(C.subs.published.id), unpublished: await view(C.subs.unpublished.id), snap: s.snap}; }); } };
        },
    };

    if (!PARTS[PART]) throw new Error(`PART=${PART}: one of ${Object.keys(PARTS).join(', ')}`);
    const release = await lock(fleet.name);
    let held = true; const free = async () => { if (held) { held = false; await release(); } };
    try {
        const drive = await PARTS[PART]();
        if (PART !== 'control') { await startAgency(); await copy(); await free(); }
        await browse(); await drive(); fact('questions', questions);
    } finally {
        await free(); await close().catch(() => {}); if (agency.stub) await agency.stub.close().catch(() => {}); if (own) await own.close();
    }
});
