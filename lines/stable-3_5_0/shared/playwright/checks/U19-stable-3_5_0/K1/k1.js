// U19 on stable-3_5_0, claim check chunk K1: the protocol's face. Who may ask, the addresses, the six requests, the
// browser view, Identify, a record's header, the formats, the Plugins rows, "Enable OAI" and the JATS window's way in.
// Spec: lines/stable-3_5_0/docs/specs/U19-oai-pmh.md, Purpose, Actors & permissions, Fields down to "The formats",
// Rules 1, 2, 10, Settings 2 and 12, the table "Entry points", register A5; notes a to e, h, j, m, o, p, td1, td17, td18.
//
// PART= one or more of (comma separated; default all, this order). `seed` writes k1-state-<run>-<app>.json, which every other
// part reads (delete it, or RESEED=1, for a fresh seed); each other part runs alone after it.
//   raw       every request and refusal as a harvester sends it, by address and by form; each argument given twice, at a journal's
//             address and the site-wide one; Identify; the language hop; compression; formats with an identifier
//   view      the browser view of every answer, signed out, each of its links pressed
//   roles     the same requests signed out and at every permission level: every format on A, {OJS} `jats` on S (subscription), DC and
//             the other formats on O (nothing published online; {OPS} the choice saved on screen), and on R (sign-in required), N (not enabled)
//   settings  Distribution > Access and Website > Plugins at every level; the "Access" tab left unsaved
//   boxes     the always-on format boxes pressed; {OJS} JATS switched on, its window saved, switched off, as Journal Manager,
//             Editor, Site Administrator; ListMetadataFormats before, between and after
//   header    a section with an abbreviation and one whose abbreviation leaves nothing, {OMP} a series and none, {OJS} "DRIVER"
//   version   a second version made and published: the header's identifier before and after
//   deleted   the older, then the newer of two items unpublished: "Earliest Datestamp", the deleted header in the view
//   extra     after `deleted`: the links of a deleted record pressed; {OJS} the Site Administrator with the manager role taken away
//             (by SQL) in S and O: `jats`, DC and RFC1807 again
//   openjats  {OJS} `jats` on an open access journal of its own at every level: who sees the contributors' email addresses
//   texts     Settings 12: the context's name, publisher, ISSNs, principal contact and license terms saved on screen
//   links     Rule 1: the public pages and the back office searched for the address; the stored email texts
//   own       on ownServer() copies: two records per answer ("Resume"), 100 and 500 per answer, a journal made on Hosted Journals,
//             a site with one language, the OAI interface off, the installer's "OAI Settings", System Information
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U19-stable-3_5_0 PROBE_AGENT=ccK1 bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <ojs|omp|ops> lines/stable-3_5_0/shared/playwright/checks/U19-stable-3_5_0/K1/k1.js
//   each app twice, PROBE_RUN s1 then s2. No other script is needed. No assertions: the script records, the reader judges
//   (k1-facts-<run>-<app>.json, one snapshot per screen, raw answers as k1-raw-<name>-<run>-<app>.json).
const fs = require('fs');
const http = require('http');
const {request: pwRequest} = require('@playwright/test');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, serverLog, outFile, ownServer} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'raw', 'view', 'roles', 'settings', 'boxes', 'header', 'version', 'deleted', 'extra', 'openjats', 'texts', 'links', 'own'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const enc = encodeURIComponent;
const VERBS = ['Identify', 'ListRecords', 'ListSets', 'ListMetadataFormats', 'ListIdentifiers'];

const grab = (x, tg) => [...String(x).matchAll(new RegExp(`<${tg}(?:\\s[^>]*)?>([\\s\\S]*?)</${tg}>`, 'g'))].map((m) => m[1].trim());
function parse(x) {
    const req = x.match(/<request([^>]*)>([^<]*)<\/request>/) || []; const tok = x.match(/<resumptionToken([^>]*?)(?:\/>|>([^<]*)<\/resumptionToken>)/);
    const out = {request: {attrs: flat(req[1]), url: rel(req[2])}, error: (x.match(/<error code="([^"]*)">([\s\S]*?)<\/error>/) || []).slice(1).join(': ') || null};
    if (/<Identify>/.test(x)) out.identify = Object.fromEntries(['repositoryName', 'baseURL', 'protocolVersion', 'adminEmail', 'earliestDatestamp', 'deletedRecord', 'granularity', 'compression', 'scheme', 'repositoryIdentifier', 'delimiter', 'sampleIdentifier', 'title', 'version', 'URL'].map((k) => [k, grab(x, k).join(' | ')]));
    const formats = [...x.matchAll(/<metadataFormat>([\s\S]*?)<\/metadataFormat>/g)].map((m) => `${grab(m[1], 'metadataPrefix')[0]} ns=${grab(m[1], 'metadataNamespace')[0]} schema=${grab(m[1], 'schema')[0]}`); if (formats.length) out.formats = formats;
    const sets = [...x.matchAll(/<set>([\s\S]*?)<\/set>/g)].map((m) => `${grab(m[1], 'setSpec')[0]} = ${grab(m[1], 'setName')[0]}`); if (sets.length) out.sets = sets;
    const headers = [...x.matchAll(/<header( status="deleted")?>([\s\S]*?)<\/header>/g)].map((m) => `${m[1] ? 'DELETED ' : ''}${grab(m[2], 'identifier')[0]} ${grab(m[2], 'datestamp')[0]} [${grab(m[2], 'setSpec').join(', ')}]`);
    if (headers.length) { out.count = headers.length; out.headers = headers.slice(0, 6); }
    if (tok) out.token = `${flat(tok[1])} ${tok[2] === undefined ? '(empty)' : 'value'}`;
    return out;
}

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const KIND = isOJS ? 'article' : isOMP ? 'publicationFormat' : 'preprint';
    const CTX = isOJS ? 'Journal' : isOMP ? 'Press' : 'Server';
    const UNPUBLISH = isOPS ? 'Unpost' : 'Unpublish';
    const FORMATS = isOJS ? ['oai_dc', 'oai_marc', 'marcxml', 'rfc1807'] : ['oai_dc'];
    const REPO = (fs.readFileSync(app.configFile, 'utf8').match(/^repository_id\s*=\s*"?([^"\n]+?)"?\s*$/m) || [])[1];
    const ISSUE = {volume: 1, number: 1, year: 2024};
    const stateFile = outFile('k1-state.json');
    const S = !process.env.RESEED && fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
    const save = () => fs.writeFileSync(stateFile, JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('k1-facts', {[k]: v}, {merge: true}); console.log(`[k1 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 500)); };
    const parts = {};
    const staff = await launch(app); const page = staff.page; const guest = await launch(app); const G = guest.page;
    const asked = []; page.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    const bad = []; for (const p of [page, G]) p.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 170)}`); });
    const snap = async (name, p = page, extra = {}) => { const s = await screen(p).catch((e) => ({error: flat(e.message), text: {}})); record(`k1-${name}`, {...s, ...extra}); return s; };
    const wait = async (ms = 700) => { await idle(page); await sleep(ms); await idle(page); };
    async function part(name, fn, when = true) {
        if (!PARTS.includes(name) || !when) return;
        const t0 = Date.now(); const o = {}; const b0 = bad.length; const a0 = asked.length;
        try { await fn(o); parts[name] = {ok: true}; } catch (e) { parts[name] = {ok: false, error: flat(e.stack, 900)}; console.log(`[${name} FAILED]`, parts[name].error); await snap(`zz-failed-${name}`); }
        parts[name].s = Math.round((Date.now() - t0) / 1000); o.bad = bad.slice(b0); o.asked = asked.slice(a0); fact(name, o); record('k1-summary', parts, {merge: true});
    }

    // ------------------------------------------------------------------ asking, as a harvester or with a browser's cookies
    const base = (c, a = app, lang = '') => a.url(`/index.php/${c}${lang}/oai`);
    /** One request in a fresh cookie jar (or `rc`), its hops listed; the raw answer kept under `keep`. */
    async function ask(c, q, {a = app, rc = null, form = null, keep = null, lang = '', headers = {}} = {}) {
        const own = rc ? null : await pwRequest.newContext(); const http1 = rc || own; let url = `${base(c, a, lang)}${q ? `?${q}` : ''}`; const hops = []; let r;
        const data = typeof form === 'string' ? {data: form, headers: {...headers, 'content-type': 'application/x-www-form-urlencoded'}} : form ? {form, headers} : {headers};
        for (let i = 0; i < 5; i++) {
            r = await http1[form ? 'post' : 'get'](url, {...data, maxRedirects: 0, failOnStatusCode: false, timeout: 60_000});
            if (r.status() < 300 || r.status() > 399) break; url = r.headers().location; hops.push(`${r.status()} ${rel(url).slice(0, 150)}`); if (!/\/oai(\?|$)/.test(url)) break;
        }
        const body = r.status() >= 300 && r.status() < 400 ? '' : await r.text(); const type = r.headers()['content-type'];
        if (keep) record(`k1-raw-${keep}`, {url: rel(url), status: r.status(), type, body});
        const o = {status: r.status(), ...(hops.length ? {hops} : {}), ...(/xml/.test(type || '') ? parse(body) : {type, head: flat(body.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]*>/g, ' '), 200)})};
        if (own) await own.dispose(); Object.defineProperty(o, 'body', {value: body}); return o;
    }
    const pure = (b) => b.replace(/<responseDate>[^<]*<\/responseDate>/, '');
    const say = (r) => (r.error ? r.error : r.hops && r.status > 299 ? r.hops[r.hops.length - 1] : `${r.status} ${r.count || 0} header(s)${r.token ? ` token ${r.token}` : ''}`);
    /** The browser view: opened by its address, kept as a snapshot. */
    async function view(url, name, p = G, png = false) {
        const r = await p.goto(url, {waitUntil: 'load'}).catch((e) => ({status: () => flat(e.message, 160)})); const s = await snap(name, p); if (png) await shot(p, `k1-${name}`);
        return {status: r && r.status(), at: rel(p.url()), title: s.title, text: flat(s.text.main || s.text.header, 6000)};
    }
    const cu = (c, p = '') => app.url(`/index.php/${c}${p}`);
    const as = async (user, c) => { await signIn(page, user, c ? {contextPath: c} : {}); await idle(page); };
    const oid = (i) => `oai:${REPO}:${KIND}/${isOMP ? i.formats[0] : i.id}`;

    // ------------------------------------------------------------------ seeding
    const ROLES = isOPS ? {mg: 'manager', se: 'sectionEditor', eb: 'editorialBoardMember', au: 'author', rd: 'reader'}
        : {mg: 'manager', ed: 'editor', se: 'sectionEditor', ce: 'copyeditor', fu: 'funding', rv: 'externalReviewer', au: 'author', ax: 'author', rd: 'reader', ...(isOJS ? {sm: 'subscriptionManager', sb: 'reader'} : {})};
    const names = {mg: 'Mona Manager', ed: 'Edda Editor', se: 'Sven Section', ce: 'Cora Copy', fu: 'Finn Funding', rv: 'Rolf Reviewer', au: 'Ada Author', ax: 'Axel Other', rd: 'Rita Reader', sm: 'Suna Subs', sb: 'Sam Subscriber', eb: 'Elin Board'};
    async function world(key, extra = {}, who = ['mg', 'au', 'rd']) {
        const p = `${S.t}${key.toLowerCase()}`; const {context = {}, ...rest} = extra;
        const users = who.filter((k) => ROLES[k]).map((k) => ({username: `${p}${k}`, roles: [ROLES[k]], givenName: names[k].split(' ')[0], familyName: names[k].split(' ')[1]}));
        const spec = {tag: p, context: {name: `K1 ${CTX} ${key} ${S.t}`, acronym: `K${key}`, country: 'CA', ...context}, users, ...rest};
        if (!isOMP && !rest.sections) spec.sections = [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}];
        const r = await app.api.createContext(spec); S[key] = {path: r.path || p, id: r.contextId, items: {}}; save();
        note(`K1 [${app.name}] ${RUN} ${key}: scratch context ${p}`); return S[key];
    }
    async function item(C, key, spec = {}) {
        const n = Object.keys(C.items).length;
        const r = await app.api.createSubmission({tag: `${C.path}s${n}`, context: C.path, submitter: `${C.path}au`, title: `${key} ${C.path}`, abstract: `Abstract of ${key}.`, published: true, ...(isOMP ? {publicationFormats: [{name: 'PDF'}, {name: 'EPUB'}]} : {galleys: [{label: 'PDF', file: isOPS ? 'preprint.pdf' : 'article.pdf'}]}), ...spec});
        C.items[key] = {id: r.submissionId, pub: r.publicationId, formats: (r.publicationFormats || []).map((f) => f.id)}; save(); await sleep(1200);
    }
    if (PARTS.includes('seed') && !S.t) {
        S.t = tag(`u19vk1${RUN}`); const everyone = Object.keys(ROLES);
        const bi = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], name: {en: `K1 ${CTX} A ${S.t}`, fr_CA: `K1 Revue A ${S.t}`}, contactName: 'Paula Principal', contactEmail: `paula.${S.t}@mail.test`};
        const noPermit = [{key: 'np', level: 'manager', name: 'Desk Manager', abbrev: 'DM'}];
        const A = await world('A', {context: bi, ...(isOJS ? {issues: [{...ISSUE, published: true}]} : {})}, everyone); await item(A, 'One');
        await app.api.createContext({tag: `${S.t}q`, context: {name: `K1 ${CTX} Q ${S.t}`}, customRoles: noPermit, users: [{username: `${S.t}qnp`, roles: ['np'], givenName: 'Nora', familyName: 'Nopermit'}]}); S.Q = {path: `${S.t}q`}; save();
        await world('E');
        const D = await world('T'); await item(D, 'Older'); await item(D, 'Newer');
        const R = await world('R', {restrictSiteAccess: true}); await item(R, 'Closed');
        await app.api.createContext({tag: `${S.t}n`, context: {name: `K1 ${CTX} N ${S.t}`, enabled: false}, users: [{username: `${S.t}nmg`, roles: ['manager']}, {username: `${S.t}nrd`, roles: ['reader']}, {username: `${S.t}nau`, roles: ['author']}]}); S.N = {path: `${S.t}n`, items: {}}; save();
        await item(S.N, 'Hidden');
        const H = await world('H', isOMP ? {series: [{path: 'coast', title: 'Coast Books'}]} : {sections: [{title: 'Articles', abbrev: 'ART', wordCount: 0}, {title: 'Marks', abbrev: '???', wordCount: 0}], ...(isOJS ? {plugins: {driverplugin: {enabled: true}}} : {})});
        await item(H, 'First', isOMP ? {series: 'coast'} : {}); await item(H, 'Second', isOMP ? {} : {section: '???'});
        const V = await world('V'); await item(V, 'Versioned');
        const X = await world('X', {...(isOJS ? {issues: [{...ISSUE, published: true}]} : {})}); await item(X, 'Texts');
        if (isOJS) {
            const Sj = await world('S', {publishingMode: 'subscription', issues: [{...ISSUE, published: true}], plugins: {oaimetadataformatplugin_jats: {enabled: true}, jatstemplateplugin: {enabled: true}},
                payments: {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'Pay.'}, subscriptionTypes: [{name: 'Yearly', cost: 10, currency: 'USD', duration: 12}], subscriptions: [{user: `${S.t}ssb`, type: 'Yearly'}]}, everyone);
            await item(Sj, 'Paid', {issue: ISSUE});
            const O = await world('O', {publishingMode: 'none', issues: [{...ISSUE, published: true}], subscriptionTypes: [{name: 'Yearly', cost: 10, currency: 'USD', duration: 12}], subscriptions: [{user: `${S.t}osb`, type: 'Yearly'}]}, everyone);
            await item(O, 'Offline', {issue: ISSUE});
        } else if (isOPS) { const O = await world('O', {}, everyone); await item(O, 'Offline'); }
        fact('seed', S); parts.seed = {ok: true};
    }
    if (!S.t) { console.log('no state: run PART=seed first'); return; }
    const user = (k, w) => (w === 'admin' ? 'admin' : `${S[k].path}${w}`);

    // ------------------------------------------------------------------ the workflow window (as U18-stable-3_5_0/K2/k2.js drives it)
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`);
    const right = (name) => region('controls-right').getByRole('button', {name, exact: true});
    const dialogButton = (name) => page.locator('[data-cy="dialog"]').last().getByRole('button', {name, exact: true});
    async function ta(C, key) {
        await page.goto('about:blank'); await page.goto(cu(C.path, `/dashboard/editorial?workflowSubmissionId=${C.items[key].id}`)); await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: T}).catch(() => {}); await wait(500);
        await panel().locator('nav a:visible').filter({hasText: /^\s*Title & Abstract\s*$/}).last().click({timeout: T}); await wait(900);
    }
    async function unpublish(C, key, name) {
        await ta(C, key); await right(UNPUBLISH).click(); await dialogButton(UNPUBLISH).waitFor({timeout: T}); const resp = page.waitForResponse((r) => /\/unpublish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null);
        await dialogButton(UNPUBLISH).click(); const r = await resp; await wait(1500); await snap(name); return r && r.status();
    }
    async function publish(C, key, name) {
        await ta(C, key); const offered = (await region('controls-right').getByRole('button').allInnerTexts()).map((x) => flat(x, 60)); const n = ['Publish', 'Post', 'Schedule For Publication'].find((x) => offered.includes(x)); await right(n).click(); await wait(1500);
        const sel = page.locator('select[name="issueId"]').last(); if (isOJS && await sel.isVisible().catch(() => false)) { await sel.selectOption({index: 1}); await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).click(); await wait(1500); }
        const win = page.locator('.pkpWorkflow__publishModal').last(); await win.waitFor({timeout: T}); const resp = page.waitForResponse((r) => /\/publish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null);
        await win.locator('.pkpFormPage__footer button').last().click(); const r = await resp; await wait(1500); await snap(name); return `${n}: ${r && r.status()}`;
    }

    // ------------------------------------------------------------------ the settings screens
    async function openAccess(c) { await page.goto('about:blank'); const r = await page.goto(cu(c, '/en/management/settings/distribution')); await idle(page); const b = page.locator('#access-button'); if (await b.count()) { await b.click(); await idle(page); await page.locator('input[name="enableOai"]').first().waitFor({timeout: 8000}).catch(() => {}); } return r && r.status(); }
    const radios = (n) => page.locator(`input[name="${n}"]`).evaluateAll((rs) => rs.map((x) => `${x.checked ? '(x)' : '( )'} ${(x.closest('label') || {innerText: ''}).innerText.trim()}`));
    async function openPlugins(c) {
        await page.goto('about:blank'); await page.goto(cu(c, '/en/management/settings/website')); await idle(page); const b = page.locator('#plugins-button'); if (!(await b.count())) return false;
        await b.click(); await idle(page); await page.locator('#pluginGridContainer tr.gridRow').first().waitFor({timeout: T}); await sleep(600); return true;
    }
    const readPlugins = () => page.locator('#pluginGridContainer tbody').evaluateAll((tbs) => tbs.map((tb) => ({cat: (tb.id.match(/category-([^-]+)/) || [])[1], rows: [...tb.querySelectorAll('tr.gridRow')].map((tr) => { const b = tr.querySelector('input[type=checkbox]'); return `${b ? `${b.checked ? '[x]' : '[ ]'}${b.disabled ? ' locked' : ''}` : 'HEAD'} ${tr.innerText.replace(/\s+/g, ' ').trim().slice(0, 170)}`; })})).filter((x) => x.rows.length).map((x) => ({cat: x.cat, rows: /oaiMeta|^metadata/i.test(x.cat || '') ? x.rows : x.rows.filter((r) => /HEAD|DRIVER|JATS|OAI/i.test(r))})).filter((x) => /oaiMeta|^metadata|generic/i.test(x.cat || '')));
    const pluginRow = (name) => page.locator('#pluginGridContainer tr.gridRow').filter({hasText: name}).first();
    const formOf = (l) => l.locator('xpath=ancestor::form[1]');
    async function saveForm(l, name) {
        const f = formOf(l); const resp = page.waitForResponse((r) => /\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await resp; await sleep(600); const st = flat(await f.locator('.pkpFormPage__status').last().innerText().catch(() => null), 80); await snap(name);
        return {status: r && r.status(), says: st, errors: await f.locator('.pkpFieldError').allInnerTexts().catch(() => [])};
    }

    try {
        await part('raw', async (o) => {
            const A = S.A.path; const id = oid(S.A.items.One); o.identifier = id;
            const Q = {Identify: 'verb=Identify', ListSets: 'verb=ListSets', ListMetadataFormats: 'verb=ListMetadataFormats', 'ListMetadataFormats+identifier': `verb=ListMetadataFormats&identifier=${enc(id)}`, 'ListMetadataFormats+unknown identifier': `verb=ListMetadataFormats&identifier=${enc(id.replace(/\d+$/, '999999'))}`,
                ListIdentifiers: 'verb=ListIdentifiers&metadataPrefix=oai_dc', ListRecords: 'verb=ListRecords&metadataPrefix=oai_dc', GetRecord: `verb=GetRecord&metadataPrefix=oai_dc&identifier=${enc(id)}`,
                'ListIdentifiers+optional': `verb=ListIdentifiers&metadataPrefix=oai_dc&from=2000-01-01&until=2100-01-01&set=${A}`, 'ListRecords+optional': `verb=ListRecords&metadataPrefix=oai_dc&from=2000-01-01&until=2100-01-01&set=${A}`, 'argument first, then verb': 'metadataPrefix=oai_dc&verb=ListIdentifiers',
                'no request': '', 'verb=': 'verb=', identify: 'verb=identify', IDENTIFY: 'verb=IDENTIFY', 'Verb=Identify': 'Verb=Identify', metadataprefix: 'verb=ListRecords&metadataprefix=oai_dc', 'ListRecords alone': 'verb=ListRecords', 'ListIdentifiers alone': 'verb=ListIdentifiers', 'GetRecord without identifier': 'verb=GetRecord&metadataPrefix=oai_dc', 'GetRecord without metadataPrefix': `verb=GetRecord&identifier=${enc(id)}`,
                'Identify+foo': 'verb=Identify&foo=bar', 'Identify+identifier': 'verb=Identify&identifier=x', 'ListSets+set': `verb=ListSets&set=${A}`, 'ListMetadataFormats+metadataPrefix': 'verb=ListMetadataFormats&metadataPrefix=oai_dc', 'GetRecord+set': `verb=GetRecord&metadataPrefix=oai_dc&identifier=${enc(id)}&set=${A}`,
                'ListSets+token': 'verb=ListSets&resumptionToken=nosuch', 'ListRecords+token': 'verb=ListRecords&resumptionToken=nosuch', 'ListIdentifiers+token': 'verb=ListIdentifiers&resumptionToken=nosuch'};
            for (const f of ['oai_marc', 'marcxml', 'rfc1807', 'jats', 'nosuch']) for (const v of ['ListRecords', 'ListIdentifiers', 'GetRecord']) Q[`${v} ${f}`] = `verb=${v}&metadataPrefix=${f}${v === 'GetRecord' ? `&identifier=${enc(id)}` : ''}`;
            o.address = {}; for (const [k, q] of Object.entries(Q)) { const r = await ask(A, q, {keep: `a-${k.replace(/[^A-Za-z0-9]+/g, '_')}`}); o.address[k] = {q: q.slice(0, 160), ...r}; }
            // the same requests as a form
            o.form = {}; for (const k of ['Identify', 'ListSets', 'ListMetadataFormats', 'ListIdentifiers', 'ListRecords', 'GetRecord', 'identify', 'Identify+foo', 'ListRecords alone']) { const r = await ask(A, '', {form: Q[k], lang: '/en'}); o.form[k] = {...r, likeAddress: k in o.address ? flat(JSON.stringify(parse(r.body))) === flat(JSON.stringify(parse((await ask(A, Q[k], {lang: '/en'})).body))) : null}; }
            // the form sent to the plain address, the redirect followed as a browser or a harvester follows it (a 302 turns the POST into a GET)
            o.formPlain = {}; for (const [k, c, lang] of [['journal, more than one language', A, ''], ['the same, language in the address', A, '/en'], ['journal, one language', S.V.path, ''], ['site', 'index', '']]) {
                const jar = await pwRequest.newContext(); const first = await jar.post(base(c, app, lang), {form: {verb: 'ListIdentifiers', metadataPrefix: 'oai_dc'}, maxRedirects: 0, failOnStatusCode: false}); const r = await jar.post(base(c, app, lang), {form: {verb: 'ListIdentifiers', metadataPrefix: 'oai_dc'}, failOnStatusCode: false});
                o.formPlain[k] = {first: `${first.status()} ${rel(first.headers().location)}`, landed: rel(r.url()), says: say({status: r.status(), ...parse(await r.text())})}; await jar.dispose();
            }
            // and by a browser's own form
            await G.goto(cu(A, '/en/about')); await Promise.all([G.waitForNavigation({timeout: T}).catch(() => null), G.evaluate((u) => { const f = document.createElement('form'); f.method = 'post'; f.action = u; for (const [n, v] of [['verb', 'ListIdentifiers'], ['metadataPrefix', 'oai_dc']]) { const i = document.createElement('input'); i.name = n; i.value = v; f.appendChild(i); } document.body.appendChild(f); f.submit(); }, base(A))]); await sleep(500);
            o.formPlain.browser = `${rel(G.url())} :: ${(flat(await G.locator('body').innerText(), 5000).match(/Request was of type \w+|OAI Error.*?verb/) || [''])[0]}`; await snap('raw-form-browser', G);
            const last = await ask(A, '', {form: 'verb=Identify&verb=ListSets', lang: '/en'}); o.formTwiceTakes = last.request.attrs;
            // td17: each argument given twice, at the journal's own address and the site-wide one, by address and by form
            const twice = {verb: 'verb=Identify&verb=Identify', 'verb, two names': 'verb=Identify&verb=ListSets', 'metadataPrefix (ListRecords)': 'verb=ListRecords&metadataPrefix=oai_dc&metadataPrefix=oai_dc', 'metadataPrefix (ListIdentifiers)': 'verb=ListIdentifiers&metadataPrefix=oai_dc&metadataPrefix=oai_dc', 'metadataPrefix (GetRecord)': `verb=GetRecord&identifier=${enc(id)}&metadataPrefix=oai_dc&metadataPrefix=oai_dc`,
                set: `verb=ListRecords&metadataPrefix=oai_dc&set=${A}&set=${A}`, from: 'verb=ListRecords&metadataPrefix=oai_dc&from=2020-01-01&from=2020-01-01', until: 'verb=ListRecords&metadataPrefix=oai_dc&until=2090-01-01&until=2090-01-01', 'identifier (GetRecord)': `verb=GetRecord&metadataPrefix=oai_dc&identifier=${enc(id)}&identifier=${enc(id)}`, 'identifier (ListMetadataFormats)': `verb=ListMetadataFormats&identifier=${enc(id)}&identifier=${enc(id)}`,
                'resumptionToken (ListRecords)': 'verb=ListRecords&resumptionToken=a&resumptionToken=b', 'resumptionToken (ListIdentifiers)': 'verb=ListIdentifiers&resumptionToken=a&resumptionToken=b', 'resumptionToken (ListSets)': 'verb=ListSets&resumptionToken=a&resumptionToken=b', 'foo (Identify)': 'verb=Identify&foo=1&foo=2'};
            o.twice = {}; const log = serverLog(app); const from = log.mark();
            for (const [k, q] of Object.entries(twice)) { const j = await ask(A, q); const s = await ask('index', q); const f = await ask(A, '', {form: q, lang: '/en'}); o.twice[k] = {journal: `${say(j)} <request${j.request ? ` ${j.request.attrs}` : ''}>`, site: say(s), form: say(f)}; }
            o.twiceLog = log.since(from, {only: `/${A}/`}).slice(0, 10);
            o.site = {}; for (const k of ['Identify', 'ListSets', 'ListMetadataFormats', 'ListIdentifiers', 'ListRecords', 'GetRecord', 'identify', 'Identify+foo']) o.site[k] = await ask('index', Q[k], {keep: `site-${k.replace(/[^A-Za-z0-9]+/g, '_')}`});
            o.empty = {before: new Date().toISOString(), identify: (await ask(S.E.path, 'verb=Identify')).identify, records: say(await ask(S.E.path, Q.ListRecords))};
            o.language = {}; for (const [k, c, lang] of [['A plain', A, ''], ['A /en', A, '/en'], ['A /fr_CA', A, '/fr_CA'], ['one-language plain', S.E.path, ''], ['one-language /en', S.E.path, '/en'], ['one-language /fr_CA', S.E.path, '/fr_CA'], ['site plain', 'index', ''], ['site /fr_CA', 'index', '/fr_CA']]) { const r = await ask(c, 'verb=Identify', {lang}); o.language[k] = {status: r.status, hops: r.hops, name: r.identify && r.identify.repositoryName, base: r.identify && rel(r.identify.baseURL), requestUrl: r.request && r.request.url, head: r.head}; }
            o.compression = {}; for (const e of ['gzip', 'deflate', 'identity']) o.compression[e] = await new Promise((res) => { http.get(`${base(A, app, '/en')}?verb=Identify`, {headers: {'Accept-Encoding': e}}, (r) => { r.resume(); res(`${r.statusCode} content-encoding ${r.headers['content-encoding'] || '-'}`); }).on('error', (x) => res(flat(x.message))); });
            o.stored = {version: sql(app, "select major||'.'||minor||'.'||revision||'.'||build from versions where current=1 and product_type='core'"), item: sql(app, `select s.submission_id, s.last_modified, p.last_modified from submissions s join publications p on p.publication_id=s.current_publication_id where s.context_id=${S.A.id}`), repository: REPO};
        });

        await part('view', async (o) => {
            const A = S.A.path; const id = oid(S.A.items.One); const at = (q) => `${base(A, app, '/en')}?${q}`;
            const links = () => G.locator('a').evaluateAll((as) => as.map((a) => `${a.textContent.trim()} -> ${a.getAttribute('href') || `(name ${a.getAttribute('name')})`}`));
            const Q = {Identify: 'verb=Identify', ListSets: 'verb=ListSets', ListMetadataFormats: 'verb=ListMetadataFormats', ofrecord: `verb=ListMetadataFormats&identifier=${enc(id)}`, ListIdentifiers: 'verb=ListIdentifiers&metadataPrefix=oai_dc', ListRecords: 'verb=ListRecords&metadataPrefix=oai_dc', GetRecord: `verb=GetRecord&metadataPrefix=oai_dc&identifier=${enc(id)}`, badVerb: 'verb=identify', badArgument: 'verb=ListRecords'};
            if (isOJS) for (const f of ['oai_marc', 'marcxml', 'rfc1807']) Q[`GetRecord_${f}`] = `verb=GetRecord&metadataPrefix=${f}&identifier=${enc(id)}`; else Q.notOffered = 'verb=ListRecords&metadataPrefix=marcxml';
            o.pages = {}; for (const [k, q] of Object.entries(Q)) o.pages[k] = {...await view(at(q), `view-${k}`, G, ['Identify', 'ListRecords', 'ListMetadataFormats', 'ofrecord', 'badVerb'].includes(k)), links: await links(), rows: await G.locator('tr').evaluateAll((t) => t.map((x) => [...x.children].map((c) => c.textContent.replace(/\s+/g, ' ').trim()).join(' = '))), headings: await G.locator('h1, h2, h3').allInnerTexts()};
            // every link pressed: the five at the top and at the bottom, a record's, a set's, a format's
            async function press(q, name, n, label) {
                await G.goto(at(q)); const l = G.getByRole('link', {name, exact: true}); const c = await l.count(); if (n >= c) { o.pressed[label] = `missing (${c})`; return; }
                await loc(G, `OAI browser view, ${label}`, l.nth(n)); await Promise.all([G.waitForNavigation({timeout: T}).catch(() => null), l.nth(n).click()]); await sleep(300);
                const text = flat(await G.locator('body').innerText().catch(() => ''), 5000); const i = text.search(/Request was of type|OAI Error/); o.pressed[label] = `${rel(G.url())} :: ${text.slice(i, i + 230)}`;
            }
            o.pressed = {}; for (const v of VERBS) { await press(Q.ListSets, v, 0, `top "${v}"`); await press(Q.ListSets, v, 1, `bottom "${v}"`); }
            for (const n of ['oai_dc', 'formats', 'Identifiers', 'Records']) { await press(Q.ListRecords, n, 0, `a record's "${n}"`); await press(Q.ListIdentifiers, n, 0, `a header's "${n}"`); }
            for (const n of ['Identifiers', 'Records']) await press(Q.ListSets, n, 0, `a set's "${n}"`);
            for (const n of FORMATS) await press(Q.ListMetadataFormats, n, 0, `a format's "${n}"`);
            await press(Q.ofrecord, 'oai_dc', 0, 'a record\'s formats, "oai_dc"'); await press(Q.Identify, 'bottom of the page', 0, '"bottom of the page"');
            // the page's source, as the reader is told to look at it
            o.source = await G.evaluate(async (u) => { const r = await fetch(u); return `${r.headers.get('content-type')} ${(await r.text()).slice(0, 170)}`; }, at(Q.Identify));
        });

        await part('roles', async (o) => {
            const Q = (f) => `verb=ListRecords&metadataPrefix=${f}`;
            // {OPS} "OPS will not be used to post the server's contents online." saved on screen
            if (isOPS) { await as(user('O', 'mg'), S.O.path); await openAccess(S.O.path); const l = page.locator('input[name="publishingMode"]').last(); o.opsModes = await radios('publishingMode'); await l.check(); o.opsSaved = await saveForm(l, 'roles-ops-mode'); await openAccess(S.O.path); o.opsAfter = await radios('publishingMode'); }
            const formats = {A: FORMATS, S: ['jats', 'oai_dc'], O: FORMATS}; const addresses = (b) => ({dcIdentifier: grab(b, 'dc:identifier'), dcRelation: grab(b, 'dc:relation'), id: grab(b, 'id'), other_access: grab(b, 'other_access'), marc856: [...b.matchAll(/(?:tag|id)="856"[^>]*>([\s\S]*?)<\/(?:datafield|dataField|varfield)>/g)].map((m) => flat(m[1].replace(/<[^>]*>/g, ' '), 120))});
            const baseline = {}; o.signedOut = {};
            for (const k of ['A', 'S', 'O']) if (S[k]) { o.signedOut[k] = {}; for (const f of formats[k]) { const r = await ask(S[k].path, Q(f), {lang: '/en', keep: `roles-${k}-${f}-signedout`}); baseline[`${k}${f}`] = pure(r.body); o.signedOut[k][f] = {says: say(r), emails: (r.body.match(/<email>[^<]*<\/email>/g) || []), ...(k === 'O' ? addresses(r.body) : {})}; } }
            o.signedOutView = {}; for (const [k, f] of [['S', 'jats'], ['O', 'oai_dc']]) if (S[k]) o.signedOutView[k] = await view(`${base(S[k].path, app, '/en')}?${Q(f)}`, `roles-${k}-signedout`);
            o.signedIn = {};
            for (const k of ['A', 'S', 'O']) if (S[k]) for (const w of [...Object.keys(ROLES), 'admin']) {
                await as(user(k, w), S[k].path); const row = {}; o.signedIn[`${k} ${w}`] = row;
                for (const f of formats[k]) { const r = await ask(S[k].path, Q(f), {rc: page.request, lang: '/en', keep: `roles-${k}-${f}-${w}`}); const same = pure(r.body) === baseline[`${k}${f}`]; row[f] = same ? 'as signed out' : {says: say(r), emails: (r.body.match(/<email>[^<]*<\/email>/g) || []), ...(k === 'O' ? addresses(r.body) : {}), added: pure(r.body).split('\n').filter((x) => !baseline[`${k}${f}`].includes(x)).map((x) => flat(x, 140)).slice(0, 6)}; }
                if (k === 'S' && ['mg', 'rd'].includes(w)) row.view = flat((await view(`${base(S[k].path, app, '/en')}?${Q('jats')}`, `roles-S-${w}`, page)).text, 5000).replace(/^.*?(Request was|OAI Error)/, '$1').slice(0, 400);
                if (k === 'O' && ['mg', 'rd'].includes(w)) await view(`${base(S[k].path, app, '/en')}?${Q('oai_dc')}`, `roles-O-${w}`, page);
            }
            // R (sign-in required) and N (not enabled): the browser's own way there
            for (const k of ['R', 'N']) {
                o[k] = {signedOut: say(await ask(S[k].path, Q('oai_dc'))), signedOutIdentify: say(await ask(S[k].path, 'verb=Identify')), view: await view(`${base(S[k].path)}?${Q('oai_dc')}`, `roles-${k}-signedout`).then((v) => `${v.status} ${v.at} | ${v.title} | ${flat(v.text, 160)}`)};
                for (const [w, c] of [['mg', S[k].path], ['rd', S[k].path], ['admin', null]]) { await as(user(k, w), k === 'N' ? null : c); const r = await ask(S[k].path, Q('oai_dc'), {rc: page.request}); const i = await ask(S[k].path, 'verb=Identify', {rc: page.request}); o[k][w] = {list: say(r), headers: r.headers, name: i.identify && i.identify.repositoryName}; await view(`${base(S[k].path)}?${Q('oai_dc')}`, `roles-${k}-${w}`, page); }
                await as(user('E', 'rd'), S.E.path); o[k]['no role there'] = say(await ask(S[k].path, Q('oai_dc'), {rc: page.request}));
            }
            await signOut(page).catch(() => {});
        });

        await part('settings', async (o) => {
            const read = async (c, name) => {
                const x = {status: await openAccess(c)}; x.at = rel(page.url()); x.tabs = (await page.getByRole('tab').allInnerTexts()).map((t) => t.trim()); x.enableOai = await radios('enableOai'); const s = await snap(`set-access-${name}`); if (!x.tabs.length) x.says = flat(s.text.main, 700).replace(/^.*(The current role)/, '$1');
                const ok = await openPlugins(c); x.plugins = ok ? await readPlugins() : flat((await page.locator('body').innerText()), 900).replace(/^.*(The current role)/, '$1').slice(0, 120); await snap(`set-plugins-${name}`); if (['mg', 'admin'].includes(name)) await shot(page, `k1-set-plugins-${name}`); return x;
            };
            for (const w of [...Object.keys(ROLES).filter((x) => !['ax', 'sb'].includes(x)), 'admin']) { await as(user('A', w), S.A.path); o[w] = await read(S.A.path, w); }
            await as(`${S.t}qnp`, S.Q.path); o['manager-level role without the permission'] = await read(S.Q.path, 'nopermit');
            // the tab left with "Disable" chosen and not saved; {OMP} the control: no such tab
            if (!isOMP) {
                await as(user('A', 'mg'), S.A.path); await openAccess(S.A.path); const dis = page.locator('input[name="enableOai"][value="false"]'); await loc(page, 'Distribution > Access: "Enable OAI" > "Disable"', dis); await dis.check(); const a0 = asked.length;
                await page.locator('#license-button').click(); await sleep(700); await page.locator('#access-button').click(); await sleep(500); o.left = {anotherTab: asked.slice(a0), back: await radios('enableOai')};
                await page.goto(cu(S.A.path, '/en/management/settings/website')); await sleep(900); o.left.pageLeft = asked.slice(a0); await openAccess(S.A.path); o.left.reopened = await radios('enableOai'); o.left.list = say(await ask(S.A.path, 'verb=ListIdentifiers&metadataPrefix=oai_dc'));
                // saved by each manager-level role, both ways
                for (const w of ['mg', 'ed', 'admin'].filter((x) => ROLES[x] || x === 'admin')) { await as(user('A', w), S.A.path); o[`save ${w}`] = {}; for (const v of ['false', 'true']) { await openAccess(S.A.path); const l = page.locator(`input[name="enableOai"][value="${v}"]`); await l.check(); const s = await saveForm(l, `set-save-${w}-${v}`); o[`save ${w}`][v] = {...s, list: say(await ask(S.A.path, 'verb=ListIdentifiers&metadataPrefix=oai_dc'))}; } }
            }
        });

        await part('boxes', async (o) => {
            const lmf = async () => { const r = await ask(S.A.path, 'verb=ListMetadataFormats'); const i = await ask(S.A.path, `verb=ListMetadataFormats&identifier=${enc(oid(S.A.items.One))}`); return {plain: r.formats, withIdentifier: JSON.stringify(i.formats) === JSON.stringify(r.formats) ? 'the same' : i}; };
            await as(user('A', 'mg'), S.A.path); await openPlugins(S.A.path); o.locked = {};
            for (const name of ['DC Metadata Format', 'MARC Metadata Format', 'MARC21 Metadata Format', 'RFC1807 Metadata Format', 'Dublin Core 1.1 metadata']) {
                const row = pluginRow(name); if (!(await row.count())) { o.locked[name] = 'no row'; continue; }
                const box = row.locator('input[type=checkbox]'); await loc(page, `Website > Plugins: "${name}" box`, box); const sent = []; const on = (r) => { if (/plugin-grid/.test(r.url())) sent.push(rel(r.url())); }; page.on('request', on);
                const b = await box.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await sleep(900); page.off('request', on);
                o.locked[name] = {ticked: await box.isChecked(), disabled: await box.isDisabled(), arrow: await row.locator('a.show_extras, a.hide_extras').count(), sent, dialogs: await page.locator('[role="dialog"]:visible').count()};
            }
            await snap('boxes-locked'); o.before = await lmf(); if (!isOJS) return;
            const NAME = 'JATS Metadata Format'; const toastOf = (s) => s.notices;
            const rowLinks = async () => { const ex = pluginRow(NAME).locator('a.show_extras'); if (!(await ex.count())) return 'no arrow'; await ex.click(); await sleep(500); return (await pluginRow(NAME).locator('xpath=following-sibling::tr[1]').getByRole('link').allInnerTexts()).map((x) => x.trim()); };
            for (const w of ['mg', 'ed', 'admin']) {
                const x = {}; o[w] = x; await as(user('A', w), S.A.path); await openPlugins(S.A.path); const box = pluginRow(NAME).locator('input[type=checkbox]'); x.arrives = {ticked: await box.isChecked(), disabled: await box.isDisabled(), links: await rowLinks()}; await openPlugins(S.A.path);
                const en = page.waitForResponse((r) => /plugin-grid\/enable/.test(r.url()), {timeout: T}).catch(() => null); await box.click(); const r1 = await en; await wait(900); x.on = {status: r1 && r1.status(), dialog: await page.locator('[data-cy="dialog"]:visible').count(), notices: toastOf(await snap(`boxes-${w}-on`)), ticked: await box.isChecked()}; await openPlugins(S.A.path); x.on.reloaded = await box.isChecked(); x.on.formats = await lmf();
                x.links = await rowLinks(); await loc(page, 'Website > Plugins: "JATS Metadata Format" > "Settings"', page.locator('#pluginGridContainer tr.row_controls:visible').first().getByRole('link', {name: 'Settings', exact: true}));
                await page.locator('#pluginGridContainer tr.row_controls:visible').first().getByRole('link', {name: 'Settings', exact: true}).click(); const f = page.locator('input[name="forceJatsTemplate"]'); await f.waitFor({timeout: T}); await wait(400); x.window = {ticked: await f.isChecked(), text: flat((await snap(`boxes-${w}-window`)).text.dialog, 700)};
                await f.setChecked(!x.window.ticked); const post = page.waitForResponse((r) => r.request().method() === 'POST' && /manage/.test(r.url()), {timeout: T}).catch(() => null); await page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'OK', exact: true}).click(); const r2 = await post; await wait(900); x.saved = {status: r2 && r2.status(), notices: toastOf(await snap(`boxes-${w}-saved`)), stored: sql(app, `select setting_name||'='||setting_value from plugin_settings where plugin_name='oaimetadataformatplugin_jats' and context_id=${S.A.id} order by 1`)};
                await openPlugins(S.A.path); await box.click(); const d = page.locator('[data-cy="dialog"]:visible, [role="dialog"]:visible').last(); await d.waitFor({timeout: T}); await sleep(400); x.offAsks = flat(await d.innerText(), 200); const dis = page.waitForResponse((r) => /plugin-grid\/disable/.test(r.url()), {timeout: T}).catch(() => null); await d.getByRole('button', {name: 'OK', exact: true}).click(); const r3 = await dis; await wait(900);
                x.off = {status: r3 && r3.status(), notices: toastOf(await snap(`boxes-${w}-off`))}; await openPlugins(S.A.path); x.off.ticked = await box.isChecked(); x.off.links = await rowLinks(); x.off.formats = await lmf(); x.off.jats = say(await ask(S.A.path, 'verb=ListRecords&metadataPrefix=jats'));
            }
        });

        await part('header', async (o) => {
            const H = S.H; o.items = H.items; o.list = await ask(H.path, 'verb=ListIdentifiers&metadataPrefix=oai_dc'); o.sets = (await ask(H.path, 'verb=ListSets')).sets; o.sections = isOMP ? null : sql(app, `select section_id from sections where ${app.contextTables.id}=${H.id} order by 1`);
            const v = await view(`${base(H.path)}?verb=ListIdentifiers&metadataPrefix=oai_dc`, 'header-view', G, true); o.view = v.text.replace(/^.*?(Request was)/, '$1').slice(0, 1200); o.links = await G.getByRole('link', {name: /^(Identifiers|Records)$/}).evaluateAll((l) => l.map((x) => x.getAttribute('href')));
            await as(user('H', 'mg'), H.path); await page.goto(cu(H.path, '/dashboard/editorial?currentViewId=published')); await wait(); o.dashboard = flat((await snap('header-dashboard')).text.main, 600);
        });

        await part('version', async (o) => {
            const V = S.V; const list = async () => (await ask(V.path, 'verb=ListIdentifiers&metadataPrefix=oai_dc')).headers; o.one = await list(); await as(user('V', 'mg'), V.path);
            await ta(V, 'Versioned'); await right('Create New Version').click(); await dialogButton('Yes').waitFor({timeout: T}); await dialogButton('Yes').click(); await wait(2500); await snap('version-created'); o.made = await list(); o.published = await publish(V, 'Versioned', 'version-published'); o.two = await list();
            o.stored = sql(app, `select publication_id, status from publications where submission_id=${V.items.Versioned.id} order by 1`); if (isOMP) o.formats = sql(app, `select publication_format_id, publication_id, is_available from publication_formats where publication_id in (select publication_id from publications where submission_id=${V.items.Versioned.id}) order by 1`);
        });

        await part('deleted', async (o) => {
            const D = S.T; const read = async () => ({earliest: (await ask(D.path, 'verb=Identify')).identify.earliestDatestamp, headers: (await ask(D.path, 'verb=ListIdentifiers&metadataPrefix=oai_dc')).headers}); o.start = await read(); await as(user('T', 'mg'), D.path);
            o.older = await unpublish(D, 'Older', 'deleted-older'); o.afterOlder = await read(); await sleep(1500); o.newer = await unpublish(D, 'Newer', 'deleted-newer'); o.afterNewer = {at: new Date().toISOString(), ...await read()};
            for (const v of ['ListRecords', 'ListIdentifiers']) o[v] = (await view(`${base(D.path)}?verb=${v}&metadataPrefix=oai_dc`, `deleted-${v}`, G, true)).text.replace(/^.*?(Request was)/, '$1').slice(0, 900);
        });

        await part('extra', async (o) => {
            const u = `${base(S.T.path)}?verb=ListIdentifiers&metadataPrefix=oai_dc`; o.deleted = {};
            for (const name of ['oai_dc', 'formats', 'Identifiers', 'Records']) { await G.goto(u); const l = G.getByRole('link', {name, exact: true}).first(); if (!(await l.count())) { o.deleted[name] = 'missing'; continue; } await Promise.all([G.waitForNavigation({timeout: T}).catch(() => null), l.click()]); await sleep(300); o.deleted[name] = `${rel(G.url())} :: ${flat(await G.locator('body').innerText(), 5000).replace(/^.*?(Request was|OAI Error)/, '$1').slice(0, 330)}`; await snap(`extra-deleted-${name}`, G); }
            if (!isOJS) return;
            const roles = (c) => sql(app, `select g.role_id from user_user_groups uug join user_groups g using(user_group_id) join users u using(user_id) where u.username='admin' and g.context_id=${c}`);
            o.admin = {};
            for (const [k, fs2] of [['S', ['jats']], ['O', ['oai_dc', 'rfc1807']]]) {
                const x = {before: roles(S[k].id)}; o.admin[k] = x; await as('admin', null);
                const read = async () => { const y = {}; for (const f of fs2) { const r = await ask(S[k].path, `verb=ListRecords&metadataPrefix=${f}`, {rc: page.request, lang: '/en'}); y[f] = {says: say(r), emails: (r.body.match(/<email>/g) || []).length, addresses: (r.body.match(/<(?:dc:identifier|dc:relation|other_access)>[^<]*http[^<]*/g) || [])}; } return y; };
                x.withRole = await read(); sql(app, `delete from user_user_groups where user_id=(select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id=${S[k].id})`);
                await as('admin', null); x.after = roles(S[k].id); x.withoutRole = await read();
            }
        });

        await part('openjats', async (o) => {
            if (!S.J) { await world('J', {issues: [{...ISSUE, published: true}], plugins: {oaimetadataformatplugin_jats: {enabled: true}, jatstemplateplugin: {enabled: true}}}, Object.keys(ROLES)); await item(S.J, 'Open', {issue: ISSUE}); }
            const read = async (rc, w) => { const r = await ask(S.J.path, 'verb=ListRecords&metadataPrefix=jats', {rc, lang: '', keep: `openjats-${w}`}); return `${say(r)}, ${(r.body.match(/<email>/g) || []).length} email(s)`; };
            o['signed out'] = await read(null, 'signedout'); for (const w of [...Object.keys(ROLES), 'admin']) { await as(user('J', w), S.J.path); o[w] = await read(page.request, w); }
        }, isOJS);

        await part('texts', async (o) => {
            const X = S.X; const read = async (k) => { const i = await ask(X.path, 'verb=Identify', {keep: `texts-${k}-identify`}); const x = {name: i.identify.repositoryName, email: i.identify.adminEmail}; for (const f of FORMATS) { const b = (await ask(X.path, `verb=ListRecords&metadataPrefix=${f}`, {keep: `texts-${k}-${f}`})).body; const i0 = b.indexOf('<metadata>'); x[f] = b.slice(i0, i0 + 6000).split('\n').map((l) => l.trim()).filter((l) => /publisher|dc:source|organization|copyright|ISSN|"022"|"260"|"773"|"786"|1234|Tide|\d{4}-\d{3}[\dX]</i.test(l)).slice(0, 20); } return x; };
            o.before = await read('before'); await as(user('X', 'mg'), X.path); await page.goto('about:blank'); await page.goto(cu(X.path, '/en/management/settings/context')); await wait();
            const c = (n) => page.locator(`[id^="${n}-control"]`).first(); await c('masthead-name').fill('Tide Letters'); if (isOJS) { await c('masthead-publisherInstitution').fill('Tide Press'); await c('masthead-onlineIssn').fill('2049-3630'); await c('masthead-printIssn').fill('0378-5955'); } if (isOMP) await c('masthead-publisher').fill('Tide Press');
            o.masthead = await saveForm(c('masthead-name'), 'texts-masthead'); await page.locator('#contact-button').click(); await wait(); await c('contact-contactName').fill('Petra Tide'); await c('contact-contactEmail').fill(`petra.${S.t}@mail.test`); for (const [n, t] of [['contact-mailingAddress', '1 Quay'], ['contact-supportName', 'Tess Tide'], ['contact-supportEmail', `tess.${S.t}@mail.test`]]) if (await c(n).count()) await c(n).fill(t); o.contact = await saveForm(c('contact-contactEmail'), 'texts-contact');
            { await page.goto('about:blank'); await page.goto(cu(X.path, '/en/management/settings/distribution')); await wait(); await page.locator('#license-button').click(); await wait(1500); const t = page.locator('iframe[id*="licenseTerms"]').first(); if (await t.count()) { await t.contentFrame().locator('body').click(); await page.keyboard.type('Terms of the Tide.'); await sleep(500); o.license = await saveForm(t, 'texts-license'); } else o.license = 'no "License Terms" box'; }
            o.after = await read('after'); o.view = (await view(`${base(X.path)}?verb=Identify`, 'texts-view')).text.replace(/^.*?(Repository Name)/, '$1').slice(0, 300);
        });

        await part('links', async (o) => {
            const A = S.A.path; const i = S.A.items.One.id; const hits = (p) => p.evaluate(() => [...document.querySelectorAll('[href], [src], [action], meta[content]')].map((e) => e.getAttribute('href') || e.getAttribute('src') || e.getAttribute('action') || e.getAttribute('content')).filter((h) => /\/oai\b|OAI-PMH/i.test(h || '')));
            const reader = {home: '', about: '/about', contact: '/about/contact', submissions: '/about/submissions', privacy: '/about/privacy', search: '/search', login: '/login', register: '/user/register', item: isOMP ? `/catalog/book/${i}` : `/${KIND}/view/${i}`, archive: isOMP ? '/catalog' : isOPS ? '/preprints' : '/issue/archive', ...(isOJS ? {issue: '/issue/current'} : {})};
            o.reader = {}; const visit = async (p, url, name) => { const r = await p.goto(url).catch(() => null); await idle(p); await snap(`links-${name}`, p); return `${r && r.status()} ${rel(p.url())} ${JSON.stringify(await hits(p))}`; };
            for (const [k, p] of Object.entries(reader)) o.reader[k] = await visit(G, cu(A, `/en${p}`), k); o.reader.siteHome = await visit(G, cu('index', ''), 'site');
            await as(user('A', 'mg'), A); o.office = {}; for (const [k, p] of Object.entries({dashboard: '/dashboard/editorial', context: '/management/settings/context', website: '/management/settings/website', workflow: '/management/settings/workflow', distribution: '/management/settings/distribution', access: '/management/settings/access', tools: '/management/tools', emails: '/management/settings/manageEmails', dois: '/dois', profile: '/user/profile'})) o.office[k] = await visit(page, cu(A, `/en${p}`), `office-${k}`);
            o.menu = (await page.locator('nav').allInnerTexts()).map((x) => flat(x, 500)); await as('admin'); for (const [k, p] of Object.entries({admin: '/admin', site: '/admin/settings', hosted: '/admin/contexts', system: '/admin/systemInfo'})) { o.office[k] = await visit(page, cu('index', `/en${p}`), `office-${k}`); if (k === 'system') { o.system = await page.locator('table, .pkpTable').evaluateAll((t) => t.map((x) => x.innerText.replace(/\s+/g, ' ')).filter((x) => /repository_id/.test(x)).map((x) => x.slice(0, 200))); o.systemHeads = await page.locator('h1, h2, h3, h4, caption').allInnerTexts(); o.systemFields = await page.locator('main input, main select, main textarea').count(); await shot(page, 'k1-links-system'); } }
            o.emails = sql(app, "select count(*) filter (where body ilike '%/oai%' or body ilike '%oai-pmh%' or subject ilike '%oai%'), count(*) from email_templates_default_data"); await signOut(page).catch(() => {});
        });

        await part('own', async (o) => {
            const each = async (label, config, fn) => { const own = await ownServer(app, config.length ? {config} : {}); const x = {}; o[label] = x; const b = await launch(own.app, {record: false}); try { await fn(own.app, b.page, x); } catch (e) { x.failed = flat(e.stack, 600); console.log(`[own ${label} FAILED]`, x.failed); await snap(`own-${label}-failed`, b.page); } finally { await b.close(); own.close(); } };
            const DC = 'metadataPrefix=oai_dc';
            await each('two records per answer', [['oai', 'oai_max_records', '2']], async (a, p, x) => {
                for (const v of ['ListRecords', 'ListIdentifiers', 'ListSets']) { const q = `verb=${v}${v === 'ListSets' ? '' : `&${DC}`}`; const r = await ask('index', q, {a, keep: `own-two-${v}`}); x[v] = {count: r.count || (r.sets || []).length, token: r.token}; const w = await view(`${base('index', a, '/en')}?${q}`, `own-two-${v}`, p, v === 'ListRecords'); x[v].tail = (w.text.match(/There are more results.*?(?=Identify \|)/) || ['no "more results"'])[0].slice(0, 400);
                    const l = p.getByRole('link', {name: 'Resume', exact: true}); x[v].resumes = await l.count(); if (x[v].resumes) { await loc(p, 'OAI browser view: "Resume"', l); await Promise.all([p.waitForNavigation({timeout: T}).catch(() => null), l.click()]); const t = flat(await p.locator('body').innerText(), 5000); x[v].resumed = `${rel(p.url()).slice(0, 120)} :: ${(t.match(/Request was of type \w+\.|OAI Error.*?expired/) || [''])[0]} records ${(t.match(/OAI Record:/g) || []).length}`; } }
            });
            await each('as installed', [], async (a, p, x) => {
                // 120, then 620 deleted records in the empty context, written into the copy: 100 and 500 per answer
                const assoc = sql(a, 'select assoc_type from data_object_tombstone_oai_set_objects limit 1') || {ojs: 256, omp: 512, ops: 256}[app.name]; const fill = (from, to) => sql(a, `with t as (insert into data_object_tombstones (data_object_id, date_deleted, set_spec, set_name, oai_identifier) select 900000+g, now(), '${S.E.path}', 'E', 'oai:${REPO}:${KIND}/'||(900000+g) from generate_series(${from},${to}) g returning tombstone_id) insert into data_object_tombstone_oai_set_objects (tombstone_id, assoc_type, assoc_id) select tombstone_id, ${assoc}, ${S.E.id} from t`);
                x.assoc = assoc; fill(1, 120); x.at120 = {}; for (const v of ['ListRecords', 'ListIdentifiers']) { const r = await ask(S.E.path, `verb=${v}&${DC}`, {a}); x.at120[v] = `${r.count} ${r.token} ${r.error || ''}`; } fill(121, 620); x.at620 = {}; for (const v of ['ListRecords', 'ListIdentifiers']) { const r = await ask(S.E.path, `verb=${v}&${DC}`, {a}); x.at620[v] = `${r.count} ${r.token} ${r.error || ''}`; }
                // a journal made on Administration > Hosted Journals: the formats, the rows, "Enable OAI"
                await signIn(p, 'admin'); await idle(p); const path = `${S.t}w`; await p.goto(a.url('/index.php/index/en/admin/contexts')); await idle(p); await sleep(400); await p.getByRole('link', {name: isOJS ? 'Create Journal' : isOMP ? 'Create Press' : 'Create Server', exact: true}).click(); await p.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(p); await sleep(600);
                const f = p.locator('form').filter({has: p.locator('[id^="context-urlPath-control"]')}).first(); for (const [n, t] of [['name', `K1 W ${S.t}`], ['acronym', 'KW'], ['urlPath', path], ['contactName', 'Cora Create'], ['contactEmail', `cora.${S.t}@mail.test`]]) await f.locator(`[id^="context-${n}-control"]`).first().fill(t);
                await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); await f.locator('input[name="enabled"]').check(); const w = p.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: 60_000}).catch(() => null); await f.getByRole('button', {name: 'Save', exact: true}).click(); const cr = await w; await sleep(2500); await idle(p);
                x.made = {status: cr && cr.status(), identify: (await ask(path, 'verb=Identify', {a})).identify, sets: (await ask(path, 'verb=ListSets', {a})).sets, formats: (await ask(path, 'verb=ListMetadataFormats', {a})).formats};
                await p.goto(a.url(`/index.php/${path}/en/management/settings/website`)); await idle(p); await p.locator('#plugins-button').click(); await p.locator('#pluginGridContainer tr.gridRow').first().waitFor({timeout: T}); await idle(p); await sleep(600); x.made.rows = await p.locator('#pluginGridContainer tr.gridRow').evaluateAll((t) => t.map((r) => { const b = r.querySelector('input[type=checkbox]'); return `${b ? `${b.checked ? '[x]' : '[ ]'}${b.disabled ? ' locked' : ''}` : 'HEAD'} ${r.innerText.replace(/\s+/g, ' ').trim().slice(0, 60)}`; }).filter((r) => /Metadata|DRIVER|Dublin/.test(r))); await snap('own-made-plugins', p);
                await p.goto(a.url(`/index.php/${path}/en/management/settings/distribution`)); await idle(p); if (await p.locator('#access-button').count()) { await p.locator('#access-button').click(); await p.locator('input[name="enableOai"]').first().waitFor({timeout: T}); } x.made.enableOai = await p.locator('input[name="enableOai"]').evaluateAll((r) => r.map((e) => `${e.value} ${e.checked}`)); await snap('own-made-access', p);
                // a site with one language
                sql(a, `update site set supported_locales='["en"]'`); const one = await ask('index', 'verb=Identify', {a}); x.oneLanguageSite = {hops: one.hops, base: one.identify && rel(one.identify.baseURL), status: one.status};
            });
            await each('interface off', [['oai', 'oai', 'Off']], async (a, p, x) => {
                for (const [k, c] of [['journal', S.A.path], ['site', 'index']]) { x[k] = await ask(c, 'verb=Identify', {a}); x[`${k} view`] = await view(`${base(c, a)}?verb=Identify`, `own-off-${k}`, p).then((v) => `${v.status} ${v.at} | ${v.title} | ${flat(v.text, 200)}`); }
                await signIn(p, user('A', 'mg'), {contextPath: S.A.path}); await idle(p); x['journal, manager'] = await view(`${base(S.A.path, a)}?verb=Identify`, 'own-off-manager', p).then((v) => `${v.status} ${v.at} | ${v.title} | ${flat(v.text, 300)}`);
            });
            await each('installer', [['general', 'installed', 'Off']], async (a, p, x) => {
                const r = await p.goto(a.url('/index.php/index/en/install')).catch((e) => ({status: () => flat(e.message)})); await idle(p); const s = await snap('own-installer', p); await shot(p, 'k1-own-installer'); x.status = r && r.status(); x.at = rel(p.url()); const t = flat(s.text.main || '', 20000); const i = t.indexOf('OAI Settings'); x.text = i < 0 ? flat(t, 300) : t.slice(i, i + 420); const b = p.locator('input[name="oaiRepositoryId"]'); x.box = await b.count() ? await b.inputValue() : null;
            });
        });
    } finally { await staff.close(); await guest.close(); }
});
