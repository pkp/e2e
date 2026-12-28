// U19 on stable-3_5_0, claim check, chunk K6: the site-wide address and the switches ("Enable OAI", a journal closed to
// visitors or taken off the public site, a removed one, the install's own switch).
// Spec: lines/stable-3_5_0/docs/specs/U19-oai-pmh.md, Rules 16, 17, 18, 24; Side effects (the save messages, what a harvest
// leaves); Settings 1, 8, 10, 14; Cross-feature, the lines on other features' screens; register OMP2, OPS4, retired OMP5;
// notes b, e, n, o, t, td15, td16, q1, q17, q18, f-omp2, f-ops4. Records only; the reader judges.
//
// Run twice per app (PROBE_RUN=s1, then s2), one app per process, under the slot's lock:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U19-stable-3_5_0 PROBE_AGENT=ccK6 PROBE_RUN=s1 \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U19-stable-3_5_0/K6/k6.js
// PART= a comma list (default all, in this order). What `seed` made is in outFile('k6-state.json') of its run, so a later
// part runs alone after it; facts in k6-facts-<run>-<app>.json, raw answers in raw-<name>-<run>-<app>.xml, screens in
// k6-<name>-<run>-<app>.json/.png.
//   seed        seven scratch journals: M, E, H, N and P (created not enabled, P with an article), R, X
//   enable      {OJS OPS} Rules 17, 17a, Settings 1: one of M's two articles unpublished, "Disable" and "Enable" saved on
//               screen; E, with nothing deleted, the same, then taken off the public site while at "Disable"
//   noenable    {OMP} OMP2: every Settings page and the Settings Wizard searched for an OAI switch, at each level
//   hosted      Rules 16b, 18, Settings 10: H unticked on Hosted Journals; its own address at every level; an article
//               published and one unpublished meanwhile; ticked again; N and P at every level. {OMP} H also has a format
//               "Not Available" and a book with two published versions
//   restricted  Rule 18, Settings 8: R's box ticked, its own address at every level, the way in through Login, unticked
//   leave       the site box, and the public box in the "Edit" window, changed and left unsaved; the way in through the Login
//               page of a journal not enabled publicly
//   remove      Side effects, OPS4: X removed on Hosted Journals
//   cross       the lines on other features' screens: the item page's own Dublin Core tags, the web feed, the "Access"
//               tab's groups; {OJS} the JATS window's save message
//   site        on an ownServer() copy: Rule 16's Identify against Site Settings (name and contact changed on screen), every
//               journal, section and record of the site against the lists, 16a, a journal made on screen and left unticked,
//               every table counted before and after a harvest, System Information
//   off         on an ownServer() copy with the interface off: Rule 24, at every level
//   installer   on an ownServer() copy: Settings 14, the installer's "OAI Settings"
// No other script is needed. The site's own settings are changed on the copies only. Never in CI.
const fs = require('fs');
const path = require('path');
const {request: pwRequest} = require('@playwright/test');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, outFile, serverLog, ownServer} = require('../../../probe');

const ALL = ['seed', 'enable', 'noenable', 'hosted', 'restricted', 'leave', 'remove', 'cross', 'site', 'off', 'installer'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const LINE = path.resolve(__dirname, '../../../../..'); // lines/stable-3_5_0
const T0 = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 800) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const now = () => new Date().toISOString().slice(0, 19) + 'Z';
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const enc = encodeURIComponent;
const LR = 'verb=ListRecords&metadataPrefix=oai_dc';
const LI = 'verb=ListIdentifiers&metadataPrefix=oai_dc';

// ---- an OAI answer as data
const all = (re, s) => [...String(s).matchAll(re)];
const one = (re, s) => (String(s).match(re) || [])[1];
const parse = (xml) => {
    const o = {};
    const err = xml.match(/<error code="([^"]*)">([^<]*)</); if (err) o.error = `${err[1]}: ${err[2]}`;
    o.recs = all(/<header( status="deleted")?>([\s\S]*?)<\/header>/g, xml).map((h) => {
        const r = {id: one(/<identifier>([^<]*)</, h[2]), n: Number(one(/<identifier>[^<]*\/(\d+)</, h[2])), stamp: one(/<datestamp>([^<]*)</, h[2]), sets: all(/<setSpec>([^<]*)</g, h[2]).map((m) => m[1])};
        if (h[1]) r.deleted = true; return r;
    });
    const sets = all(/<setSpec>([^<]*)<\/setSpec>\s*<setName>([^<]*)</g, xml).map((m) => `${m[1]} = ${m[2]}`); if (sets.length) o.sets = sets;
    const formats = all(/<metadataPrefix>([^<]*)</g, xml).map((m) => m[1]).sort(); if (formats.length) o.formats = formats;
    if (/<Identify>/.test(xml)) o.identify = Object.fromEntries(['repositoryName', 'baseURL', 'adminEmail', 'earliestDatestamp', 'deletedRecord'].map((k) => [k, all(new RegExp(`<${k}>([^<]*)<`, 'g'), xml).map((m) => m[1]).join(' | ')]));
    const t = xml.match(/<resumptionToken(?:[^>]*[^>\/])?>([^<\s]+)</); if (t) o.token = t[1]; // the last part's is empty
    return o;
};
const line = (r) => `${r.deleted ? 'DELETED ' : ''}${r.n} ${r.stamp} [${r.sets.join(',')}]`;
const say = (p) => p.error || (p.xml ? (p.recs.length ? p.recs.map(line) : p.identify || p.sets || p.formats || 'empty') : `${p.status} ${p.hops.join(' > ')}`);

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const po = (f) => require(path.join(LINE, 'shared/playwright/pages', f));
    const {WorkflowPage} = po('WorkflowPage.js'); const {EnableOaiField, HostedContextEditWindow, PluginGrid, JatsFormatWindow} = po('OaiPages.js');
    const {AccessSettings} = po('SubscriptionsPages.js'); const {SiteAccessTab} = po('RolesConfigurationPages.js'); const {HostedJournalsPage} = po('HostedJournalsPages.js'); const {SiteSettingsPage} = po('SiteSettingsPages.js');
    const WORDS = isOJS ? {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'} : isOMP ? {hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press'} : {hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server'};
    const PDF = isOPS ? 'preprint.pdf' : 'article.pdf'; const KIND = isOJS ? 'article' : isOPS ? 'preprint' : 'publicationFormat'; const UN = isOPS ? 'Unpost' : 'Unpublish';
    const {table: CT, id: CID, settings: CS} = app.contextTables;
    const REPO = (fs.readFileSync(app.configFile, 'utf8').match(/^repository_id\s*=\s*"?([^"\n]+?)"?\s*$/m) || [])[1];
    const stateFile = outFile('k6-state.json');
    const S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
    const save = () => fs.writeFileSync(stateFile, JSON.stringify(S, null, 1));
    const log = (...a) => console.log(`[k6 ${app.name} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
    const fact = (k, v) => { record('k6-facts', {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 700)); };
    let page; let close;

    // ---- one request: signed out in a fresh client, or with a browser's cookies (`client`); its redirects listed
    const ask = async (name, ctx, qs, {a = app, client, lang = ''} = {}) => {
        const rc = client || await pwRequest.newContext(); let url = `${a.baseURL}/index.php/${ctx || 'index'}${lang}/oai${qs ? `?${qs}` : ''}`; const hops = [];
        try {
            let r; for (let i = 0; i < 5; i++) { r = await rc.get(url, {maxRedirects: 0, failOnStatusCode: false, timeout: 90_000}); if (r.status() < 300 || r.status() > 399) break; url = new URL(r.headers().location, url).href; hops.push(rel(url).slice(0, 170)); if (!/\/oai(\?|$)/.test(url)) break; }
            const body = r.status() < 300 || r.status() > 399 ? await r.text() : ''; if (name) fs.writeFileSync(outFile(`raw-${name}.xml`), body);
            const o = parse(body); o.status = r.status(); o.hops = hops; o.xml = /<OAI-PMH/.test(body); if (!o.xml && body) o.text = flat(body.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]*>/g, ' '), 200); return o;
        } finally { if (!client) await rc.dispose(); }
    };
    const walk = async (ctx, first, o = {}) => { const verb = one(/verb=(\w+)/, first); const parts = []; let p = await ask(null, ctx, first, o); parts.push(p); for (let i = 1; p.token && i < 80; i++) { p = await ask(null, ctx, `verb=${verb}&resumptionToken=${p.token}`, o); parts.push(p); } return parts; };
    const ident = (n) => enc(`oai:${REPO}:${KIND}/${n}`);
    const nums = (it) => (isOMP ? it.formats : [it.id]);
    // everything a harvester reads of one journal, at its own address and at the site-wide one
    const state = async (name, C, ns, {own = true, a = app} = {}) => {
        const o = {read: now()}; const q = async (k, ctx, qs) => say(await ask(k && `${name}-${k}`, ctx, qs, {a}));
        if (own) {
            o.identify = await q('identify', C.path, 'verb=Identify'); o.sets = await q('sets', C.path, 'verb=ListSets'); o.formats = await q('formats', C.path, 'verb=ListMetadataFormats');
            o.records = await q('records', C.path, LR); o.identifiers = await q(null, C.path, LI); o.recordsSet = await q(null, C.path, `${LR}&set=${C.path}`); if (isOJS) o.marcxml = await q(null, C.path, 'verb=ListRecords&metadataPrefix=marcxml');
            o.get = {}; for (const n of ns) o.get[n] = [await q(`get-${n}`, C.path, `verb=GetRecord&metadataPrefix=oai_dc&identifier=${ident(n)}`), await q(null, C.path, `verb=ListMetadataFormats&identifier=${ident(n)}`)];
        }
        const s = o.site = {}; s.set = await q('site-set', null, `${LI}&set=${C.path}`);
        s.get = {}; for (const n of ns) s.get[n] = [await q(`site-get-${n}`, null, `verb=GetRecord&metadataPrefix=oai_dc&identifier=${ident(n)}`), await q(null, null, `verb=ListMetadataFormats&identifier=${ident(n)}`)];
        for (const [k, first] of [['records', LR], ['identifiers', LI]]) { const parts = await walk(null, first, {a}); s[k] = parts.flatMap((p) => p.recs).filter((r) => ns.includes(r.n) || r.sets.some((x) => x.split(':')[0] === C.path)).map(line); if (parts.some((p) => p.error)) s[`${k}Error`] = parts.map((p) => p.error); }
        s.sets = (await walk(null, 'verb=ListSets', {a})).flatMap((p) => p.sets || []).filter((x) => x.split(' = ')[0].split(':')[0] === C.path); return o;
    };
    // the browser's view of an address
    const visit = async (name, url, p, png = false) => { const r = await p.goto(url, {waitUntil: 'load'}).catch((e) => ({status: () => flat(e.message, 200)})); await sleep(500); const s = await screen(p); record(`k6-${name}`, s); if (png) await shot(p, `k6-${name}`); return {status: r && r.status(), at: rel(p.url()).slice(0, 200), title: s.title, h1: flat(await p.locator('h1').first().innerText().catch(() => null), 120), text: flat((s.text.main || '').replace(/^[\s\S]*?Skip to site footer/, ''), 500)}; };
    const guest = async (fn, a = app) => { const v = await launch(a); try { return await fn(v.page); } finally { await v.close(); } };
    const oai = (C, qs = LR, a = app) => `${a.baseURL}/index.php/${C ? C.path : 'index'}/oai${qs ? `?${qs}` : ''}`;

    // ---- screens
    const snap = async (name, {png = true, extra = {}, p = page} = {}) => { const s = await screen(p); record(`k6-${name}`, {...s, ...extra}); if (png) await shot(p, `k6-${name}`); return s; };
    const as = async (u, ctx = 'index', p = page) => { await signIn(p, u, {contextPath: ctx}); await idle(p).catch(() => {}); };
    const LEVELS = isOPS ? ['mg', 'se', 'au', 'rd'] : ['mg', 'ed', 'se', 'au', 'rd'];
    // the journal's own address, signed in at every level, as the administrator and as somebody with no role there
    const everyone = async (name, C, qss = [LR, 'verb=Identify', 'verb=ListSets'], {levels = LEVELS, p = page, a = app, views = ['mg', 'rd', 'outsider'], site = false} = {}) => {
        const o = {};
        const O = C.path === S.M.path ? S.H : S.M; // the outsider: another scratch journal's reader
        for (const lv of [...levels, 'admin', 'outsider']) {
            await as(lv === 'admin' ? 'admin' : lv === 'outsider' ? `${O.path}rd` : `${C.path}${lv}`, lv === 'admin' ? 'index' : lv === 'outsider' ? O.path : C.path, p);
            o[lv] = {}; for (const qs of qss) o[lv][one(/verb=(\w+)/, qs)] = say(await ask(null, C.path, qs, {client: p.request, a})); if (site) o[lv].site = say(await ask(null, null, 'verb=Identify', {client: p.request, a}));
            if (views.includes(lv)) o[lv].view = await visit(`${name}-as-${lv}`, oai(C, LR, a), p, lv === 'rd');
            if (site && views.includes(lv)) o[lv].siteView = await visit(`${name}-site-as-${lv}`, oai(null, 'verb=Identify', a), p);
        }
        return o;
    };
    const wf = (ctx) => new WorkflowPage(page, ctx, isOPS ? {labels: {publicationGroup: 'Preprint', publicationHeading: 'Preprint'}} : {});
    const open = async (it, label = 'Title & Abstract') => { const w = wf(it.ctx); await w.gotoEditorial(it.id); await w.revealPublicationEntry('Title & Abstract'); await w.selectPage('Title & Abstract'); if (label !== 'Title & Abstract') await w.selectPage(label); await idle(page); await sleep(600); return w; };
    const PUBLISH = isOJS ? /^(Schedule For Publication|Publish)$/ : isOMP ? /^Publish$/ : /^Post$/;
    const publish = async (it, name) => {
        const o = {}; const w = await open(it); const b = w.controlsRight().getByRole('button', {name: PUBLISH}).first(); await b.waitFor({state: 'visible', timeout: T}); await b.click();
        const iss = page.locator('select[name="issueId"]:visible').first(); const win = w.publishWindow(); await iss.or(win.locator('.pkpWorkflow__publishModal')).first().waitFor({state: 'visible', timeout: T});
        if (await iss.isVisible()) { await iss.selectOption({label: 'Vol. 1 No. 1 (2026)'}); await page.getByRole('dialog').filter({has: iss}).last().getByRole('button', {name: 'Save', exact: true}).click(); await win.waitFor({state: 'visible', timeout: T}); }
        await idle(page); await sleep(400); const answered = page.waitForResponse((r) => /\/publications\/\d+\/publish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null);
        o.pressed = now(); await win.locator('.pkpWorkflow__publishModal').getByRole('button', {name: PUBLISH}).last().click(); const r = await answered; o.status = r ? r.status() : null; await win.waitFor({state: 'detached', timeout: T}).catch(() => {}); await idle(page);
        o.after = await w.controlsRight().getByRole('button').allInnerTexts(); await snap(name); return o;
    };
    const unpublish = async (it, name) => { const o = {}; const w = await open(it); o.pressed = now(); await w.unpublish(UN); await idle(page); await sleep(500); o.after = await w.controlsRight().getByRole('button').allInnerTexts(); await snap(name); return o; };
    const step = async (o, k, fn) => { try { o[k] = await fn(); } catch (e) { o[k] = {FAIL: flat(e.message, 500)}; log('step died', k, flat(e.message, 300)); await snap(`died-${k}`).catch(() => {}); } return o[k]; };
    // Hosted Journals › "Edit": the public box
    const setPublic = async (C, want, name, {p = page} = {}) => {
        const win = new HostedContextEditWindow(p, {hostedLabel: WORDS.hosted, ...WORDS}); await win.open(C.path); const o = {label: await win.publicBoxLabel(), was: await win.publicBox.isChecked()}; await loc(p, 'Hosted Journals › Edit: the public box', win.publicBox);
        await win.publicBox.setChecked(want); if (!(await win.countrySelect.inputValue())) await win.countrySelect.selectOption('CA'); await snap(`${name}-window`, {p}); o.at = now(); const r = await win.save(); o.status = r.status(); await idle(p).catch(() => {}); await sleep(600); await snap(name, {p, extra: {box: o}}); return o;
    };

    // ---- seeds
    const people = (k) => [['mg', 'manager', 'Mia', 'Manager'], ...(isOPS ? [] : [['ed', 'editor', 'Eve', 'Editor']]), ['se', 'sectionEditor', 'Sam', 'Section'], ['au', 'author', 'Ann', 'Tidewell'], ['rd', 'reader', 'Rob', 'Reader']].map(([u, r, g, f]) => ({username: `${k}${u}`, roles: [r], givenName: g, familyName: f}));
    const world = async (key, context = {}, extra = {}) => {
        const k = tag(`u19vk6${key.toLowerCase()}`); const r = await app.api.createContext({tag: k, context: {name: `K6 ${key} ${k}`, acronym: `KS${key}`, country: 'CA', contactName: 'Paula Principal', contactEmail: `${k}pc@mail.test`, ...context}, users: people(k), ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {}), ...(isOMP ? {series: [{path: 'ser', title: 'K6 Series'}]} : {sections: [{abbrev: isOPS ? 'PRE' : 'ART', title: isOPS ? 'Preprints' : 'Articles'}]}), ...extra});
        S[key] = {path: r.path || k, id: r.contextId, name: `K6 ${key} ${k}`, items: {}}; save(); return S[key];
    };
    const PROD = isOPS ? {} : {files: [{file: PDF}], decisions: ['skipExternalReview', 'sendToProduction']};
    const item = async (C, key, {live = true, files = 1} = {}) => {
        const names = ['PDF', 'EPUB'].slice(0, files || 1).map((n) => ({name: n, ...(files ? {file: PDF} : {})})); const spec = isOMP ? {publicationFormats: names} : files ? {galleys: [{label: 'PDF', file: PDF}]} : {};
        const x = await app.api.createSubmission({tag: `${C.path}${key.toLowerCase()}`.slice(0, 32), context: C.path, submitter: `${C.path}au`, title: `K6 ${key} ${C.path}`, abstract: `Abstract of ${key}.`, ...(files ? PROD : {}), ...spec, ...(live ? {published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2026}} : {})} : {})});
        C.items[key] = {key, id: x.submissionId, formats: (x.publicationFormats || []).map((f) => f.id), ctx: C.path, title: `K6 ${key} ${C.path}`}; save(); await sleep(1100);
    };

    const P = {};
    P.seed = async () => {
        const M = await world('M'); await item(M, 'P1'); await item(M, 'P2');
        const E = await world('E'); await item(E, 'E1');
        const H = await world('H'); await item(H, 'A', {files: isOMP ? 2 : 1}); await item(H, 'B'); await item(H, 'U'); await item(H, 'Q', {live: false}); if (isOMP) await item(H, 'V');
        await world('N', {enabled: false}); const Pc = await world('P', {enabled: false}); await item(Pc, 'P1');
        const R = await world('R', {}, isOJS ? {plugins: {driverplugin: {enabled: true}}} : {}); await item(R, 'R1');
        const X = await world('X'); await item(X, 'X1', {files: 0}); await item(X, 'X2', {files: 0}); return S;
    };
    // Settings › Distribution › "Access" › "Enable OAI", saved on screen
    const setOai = async (C, label, name) => {
        const f = new EnableOaiField(page, C.path, new AccessSettings(page, C.path)); const radios = async () => ({Enable: await f.radio('Enable').isChecked(), Disable: await f.radio('Disable').isChecked()});
        await f.goto(); const o = {tabs: (await page.getByRole('tab').allInnerTexts()).map((x) => x.trim()), groups: await f.groupNames(), lines: await f.groupLines(), before: await radios()}; await loc(page, `Distribution › Access: "Enable OAI" › "${label}"`, f.radio(label)); await snap(`${name}-tab`);
        o.at = now(); const r = await f.choose(label); o.status = r.status(); o.says = flat(await new AccessSettings(page, C.path).panel().locator('[role="status"]').innerText().catch(() => null), 100); o.samePage = await radios(); const s = await snap(name); o.notices = s.notices; await page.goto('about:blank'); await f.goto(); o.reloaded = await radios(); return o;
    };
    const pub = (C, it) => app.url(`/index.php/${C.path}/${isOJS ? 'article/view' : isOMP ? 'catalog/book' : 'preprint/view'}/${it.id}`);
    const outside = async (C, it) => { const rc = await pwRequest.newContext(); try { const o = {}; const r = await rc.get(pub(C, it)); const h = await r.text(); o.page = `${r.status()} ${rel(r.url())} title ${h.includes(it.title)}`; o.dcTags = all(/<meta name="(DC\.[^"]*)"/g, h).map((m) => m[1]).sort().join(' '); for (const t of ['atom', 'rss', 'rss2']) { const w = await rc.get(app.url(`/index.php/${C.path}/gateway/plugin/WebFeedGatewayPlugin/${t}`)); const b = await w.text(); o[t] = `${w.status()} title ${b.includes(it.title)}`; } return o; } finally { await rc.dispose(); } };
    P.enable = async () => {
        if (isOMP) return 'no such tab';
        const o = {}; const {M, E} = S; const ns = [M.items.P1.id, M.items.P2.id]; const e1 = [E.items.E1.id];
        await as(`${M.path}mg`, M.path); await step(o, 'unpublish', () => unpublish(M.items.P2, 'enable-unpublish')); o.before = await state('enable-0', M, ns); await sleep(1500);
        await step(o, 'disable', () => setOai(M, 'Disable', 'enable-disable')); o.disabled = await state('enable-1', M, ns); o.disabledSignedIn = {mg: say(await ask(null, M.path, LR, {client: page.request}))};
        await guest(async (v) => { o.views = {list: await visit('enable-off-list', oai(M), v, true), get: await visit('enable-off-get', oai(M, `verb=GetRecord&metadataPrefix=oai_dc&identifier=${ident(ns[0])}`), v), site: await visit('enable-off-site-get', oai(null, `verb=GetRecord&metadataPrefix=oai_dc&identifier=${ident(ns[0])}`), v)}; }); o.outside = await outside(M, M.items.P1);
        await step(o, 'enable', () => setOai(M, 'Enable', 'enable-enable')); o.enabled = await state('enable-2', M, ns);
        // the other end: nothing deleted; then off the public site and back while at "Disable"
        await as(`${E.path}mg`, E.path); o.E0 = await state('enable-e0', E, e1); await step(o, 'Edisable', () => setOai(E, 'Disable', 'enable-e-disable')); o.E1 = await state('enable-e1', E, e1); await guest(async (v) => { o.E1view = await visit('enable-e-list', oai(E), v); });
        await as('admin'); await step(o, 'Ehide', () => setPublic(E, false, 'enable-e-hidden')); o.E2 = await state('enable-e2', E, e1, {own: false}); await step(o, 'Eshow', () => setPublic(E, true, 'enable-e-shown')); o.E3 = await state('enable-e3', E, e1); return o; // E stays at "Disable" for `site`
    };
    P.noenable = async () => {
        const o = {}; const C = S.M; const find = async (k, url) => { const r = await page.goto(app.url(url), {waitUntil: 'load'}).catch(() => null); await idle(page).catch(() => {}); const h = await page.content(); const hits = [...new Set(all(/.{0,50}(?:enableOai|\bOAI\b|oai_|OAI-PMH).{0,60}/g, h).map((m) => flat(m[0], 120)))].slice(0, 12); return {status: r && r.status(), at: rel(page.url()).slice(0, 90), tabs: (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x, 40)), hits}; };
        for (const lv of ['mg', ...(isOPS ? [] : ['ed']), 'admin']) { await as(lv === 'admin' ? 'admin' : `${C.path}${lv}`, lv === 'admin' ? 'index' : C.path); o[lv] = {}; for (const p of ['context', 'website', 'workflow', 'distribution', 'access']) { o[lv][p] = await find(p, `/index.php/${C.path}/en/management/settings/${p}`); if (p === 'distribution') await snap(`noenable-${lv}-distribution`); } }
        o.site = {}; for (const [k, u] of Object.entries({admin: 'admin', settings: 'admin/settings', hosted: 'admin/contexts', wizard: `admin/wizard/${C.id}`, system: 'admin/systemInfo'})) { o.site[k] = await find(k, `/index.php/index/en/${u}`); await snap(`noenable-site-${k}`, {png: false}); } return o;
    };
    P.hosted = async () => {
        const o = {}; const {H, N} = S; const it = H.items; const ns = Object.values(it).flatMap(nums); o.numbers = Object.fromEntries(Object.entries(it).map(([k, i]) => [k, nums(i)]));
        await as(`${H.path}mg`, H.path); await step(o, 'unpublishU', () => unpublish(it.U, 'hosted-unpublish-U'));
        if (isOMP) {
            await step(o, 'formatOff', async () => { await open(it.A, 'Publication Formats'); await sleep(800); const row = page.locator('[role="dialog"] tr:visible').filter({has: page.locator('.onix_code')}).filter({hasText: 'EPUB'}).first(); await row.getByRole('link', {name: 'Available', exact: true}).click(); const d = page.getByRole('dialog', {name: 'Format Availability'}).last(); await d.waitFor({state: 'visible', timeout: T}); await sleep(500); const w = page.waitForResponse((r) => /set-available/.test(r.url()), {timeout: T}); await d.getByRole('button', {name: 'OK', exact: true}).click(); const s = (await w).status(); await idle(page); await sleep(700); await snap('hosted-format-off'); return s; });
            await step(o, 'version2', async () => { const w = await open(it.V); await w.createNewVersion(); await idle(page); await sleep(800); return publish(it.V, 'hosted-version2'); });
            const more = sql(app, `select pf.publication_format_id from publication_formats pf join publications p on p.publication_id=pf.publication_id where p.submission_id=${it.V.id} order by 1`).split('\n').map(Number); it.V.formats = more; save(); o.numbers.V = more; for (const n of more) if (!ns.includes(n)) ns.push(n);
        }
        o.open = await state('hosted-0', H, ns); await as('admin'); await sleep(1500);
        await step(o, 'off', () => setPublic(H, false, 'hosted-off')); o.closed = await state('hosted-1', H, ns, {own: false}); o.closedSignedOut = {}; for (const q of [LR, 'verb=Identify', 'verb=ListSets', '']) o.closedSignedOut[q || 'no request'] = say(await ask(null, H.path, q)); await guest(async (v) => { o.closedView = await visit('hosted-off-signed-out', oai(H), v, true); });
        o.closedSignedIn = await everyone('hosted-off', H); await as(`${H.path}rd`, H.path); o.closedGet = {}; for (const n of ns) o.closedGet[n] = say(await ask(null, H.path, `verb=GetRecord&metadataPrefix=oai_dc&identifier=${ident(n)}`, {client: page.request}));
        // published, then unpublished, while the journal is off the public site
        await as(`${H.path}mg`, H.path); await step(o, 'publishQ', () => publish(it.Q, 'hosted-publish-Q')); await step(o, 'unpublishB', () => unpublish(it.B, 'hosted-unpublish-B')); o.afterQ = {own: say(await ask('hosted-q', H.path, LR, {client: page.request})), site: (await state('hosted-2', H, ns, {own: false})).site};
        await as('admin'); await step(o, 'on', () => setPublic(H, true, 'hosted-on')); o.back = await state('hosted-3', H, ns);
        o.never = {signedOut: say(await ask(null, N.path, LR)), site: (await state('hosted-n', N, [], {own: false})).site, in: await everyone('hosted-never', N, undefined, {views: ['rd']})}; const Pc = S.P; o.neverWithArticle = {n: nums(Pc.items.P1), site: (await state('hosted-p', Pc, nums(Pc.items.P1), {own: false})).site, in: await everyone('hosted-p', Pc, [LR, LI], {views: ['rd']})}; return o;
    };
    P.restricted = async () => {
        const o = {}; const {R} = S; const n = nums(R.items.R1)[0]; await as(`${R.path}mg`, R.path); const t = new SiteAccessTab(page, R.path); const LABEL = `Users must be registered and log in to view the ${isOJS ? 'journal' : isOMP ? 'press' : 'server'} site.`; const DR = `${LI}&set=driver`;
        await t.goto(); o.boxes = await t.panel.getByRole('checkbox').evaluateAll((b) => b.map((x) => `${x.checked ? '[x]' : '[ ]'} ${(x.closest('label') || {innerText: ''}).innerText.trim()}`)); await snap('restricted-tab'); o.before = {list: say(await ask(null, R.path, LR)), driver: isOJS ? say(await ask(null, R.path, DR)) : undefined}; await loc(page, 'Site Access Options: the site box', t.box(LABEL));
        await step(o, 'tick', async () => { await t.box(LABEL).check(); const r = await t.save(); await snap('restricted-saved'); await t.reload(); return {status: r.status(), reloaded: await t.box(LABEL).isChecked()}; });
        o.signedOut = {}; for (const q of [LR, 'verb=Identify', 'verb=ListSets', 'verb=ListMetadataFormats', `verb=GetRecord&metadataPrefix=oai_dc&identifier=${ident(n)}`, '']) o.signedOut[q || 'no request'] = say(await ask(null, R.path, q)); o.in = await everyone('restricted', R); if (isOJS) { await as(`${R.path}mg`, R.path); o.driverTicked = {own: say(await ask(null, R.path, DR, {client: page.request})), sets: say(await ask(null, R.path, 'verb=ListSets', {client: page.request}))}; }
        await step(o, 'throughLogin', () => throughLogin(R, 'restricted'));
        await as(`${R.path}mg`, R.path); await step(o, 'untick', async () => { await t.goto(); await t.box(LABEL).uncheck(); const r = await t.save(); return r.status(); }); o.after = {list: say(await ask(null, R.path, LR)), driver: isOJS ? say(await ask(null, R.path, DR)) : undefined}; return o;
    };
    const throughLogin = (C, name) => guest(async (v) => { const x = {sentTo: await visit(`${name}-login`, oai(C), v, true)}; const pw = v.locator('input[name="password"]').first(); await pw.evaluate((e) => e.removeAttribute('maxlength')); await v.locator('input[name="username"]').first().fill(`${C.path}rd`); await pw.fill(`${C.path}rd${C.path}rd`); await Promise.all([v.waitForNavigation({timeout: T}).catch(() => null), v.locator('form#login button[type="submit"]').first().click()]); await sleep(1500); x.landed = rel(v.url()); const s = await screen(v); record(`k6-${name}-after-login`, s); x.text = flat(s.text.main, 300); return x; });
    P.leave = async () => {
        const o = {}; const {E, N} = S; const asked = []; page.on('dialog', (d) => { asked.push(`${d.type()}: ${flat(d.message(), 160)}`); d.accept().catch(() => {}); });
        await as(`${E.path}mg`, E.path); const t = new SiteAccessTab(page, E.path); const box = () => t.panel.getByRole('checkbox', {name: /log in to view the (journal|press|server) site\.$/});
        await step(o, 'siteBox', async () => { const x = {}; await t.goto(); await box().check(); await page.getByRole('tab', {name: 'Users', exact: true}).first().click(); await sleep(900); x.askedOnTab = asked.slice(); await t.tab.click(); await sleep(600); x.stillTicked = await box().isChecked(); await snap('leave-site-box'); await page.goto(app.url(`/index.php/${E.path}/en/management/settings/context`)); await idle(page); x.askedOnPage = asked.slice(); await t.goto(); x.reopened = await box().isChecked(); x.oai = say(await ask(null, E.path, 'verb=ListMetadataFormats')); return x; });
        await as('admin'); await step(o, 'publicBox', async () => { const n = asked.length; const x = {}; const w = new HostedContextEditWindow(page, {hostedLabel: WORDS.hosted, ...WORDS}); await w.open(E.path); x.was = await w.publicBox.isChecked(); await w.publicBox.setChecked(false); await w.dialog.last().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1500); x.asked = asked.slice(n); x.windows = (await page.getByRole('dialog').allInnerTexts()).map((y) => flat(y, 200)); await snap('leave-public-box'); x.oai = say(await ask(null, E.path, 'verb=ListMetadataFormats')); await w.open(E.path); x.reopened = await w.publicBox.isChecked(); return x; });
        await step(o, 'neverLogin', () => throughLogin(N, 'leave-never')); return o;
    };
    P.remove = async () => {
        const o = {}; const {X} = S; const ns = Object.values(X.items).flatMap(nums); o.before = await state('remove-0', X, ns); await as('admin'); const h = new HostedJournalsPage(page, WORDS); await h.goto(); o.others = (await h.paths()).length;
        await step(o, 'press', async () => { const d = await h.openRemove(X.path); const w = flat(await page.getByRole('dialog', {name: 'Confirm', exact: true}).innerText(), 300); await snap('remove-window'); const at = now(); const r = await h.confirmRemove(d); await snap('remove-done'); return {window: w, at, status: r.status()}; });
        o.row = sql(app, `select count(*) from ${CT} where ${CID}=${X.id}`); o.after = await state('remove-1', X, ns); o.tombstones = sql(app, `select data_object_id, oai_identifier, set_spec from data_object_tombstones where data_object_id in (${ns.join(',')})`).split('\n'); await guest(async (v) => { o.view = await visit('remove-site-get', oai(null, `verb=GetRecord&metadataPrefix=oai_dc&identifier=${ident(ns[0])}`), v, true); o.identify = await visit('remove-site-identify', oai(null, 'verb=Identify'), v); }); return o;
    };
    P.cross = async () => {
        const o = {}; const {M} = S; o.outside = await outside(M, M.items.P1); await guest(async (v) => { o.page = (await visit('cross-item', pub(M, M.items.P1), v)).title; });
        await as(`${M.path}mg`, M.path); if (!isOMP) { const f = new EnableOaiField(page, M.path, new AccessSettings(page, M.path)); await f.goto(); o.accessGroups = await f.groupNames(); }
        if (isOJS) await step(o, 'jats', async () => { const g = new PluginGrid(page, M.path); const NAME = 'JATS Metadata Format'; await g.goto(); await g.setEnabled(NAME, true); await g.goto(); await g.openSettings(NAME); const w = new JatsFormatWindow(page); await w.waitOpen(); await snap('cross-jats-window'); await w.okAccepted(); const s = await snap('cross-jats-saved'); await g.goto(); await g.setEnabled(NAME, false); return {notices: s.notices}; });
        return o;
    };
    const own = async (config, fn) => { const s = await ownServer(app, config.length ? {config} : {}); const b = await launch(s.app); try { return await fn(s.app, b.page); } finally { await b.close(); s.close(); } };
    P.site = async () => {
        const o = {fleet: say(await ask('site-identify', null, 'verb=Identify')), fleetView: await guest((v) => visit('site-identify-view', oai(null, 'verb=Identify'), v, true))};
        await own([], async (a, p) => {
            const id = async (lang = '') => say(await ask(null, null, 'verb=Identify', {a, lang})); await as('admin', 'index', p);
            // every journal, section and record of the site, at rest in the copy
            await step(o, 'whole', async () => {
                const x = {}; const sets = (await walk(null, 'verb=ListSets', {a})).flatMap((q) => q.sets || []).map((q) => q.split(' = ')[0]); const recs = (await walk(null, LI, {a})).flatMap((q) => q.recs); const rows = sql(a, `select c.path, c.enabled, coalesce((select setting_value from ${CS} s where s.${CID}=c.${CID} and setting_name='enableOai' limit 1),'-'), (select count(*) from ${isOMP ? 'series' : 'sections'} t where t.${CID}=c.${CID}), ${isOMP ? `(select count(*) from publication_formats f join submissions u on u.current_publication_id=f.publication_id where u.context_id=c.${CID} and u.status=3 and f.is_available=1)` : `(select count(*) from submissions u where u.context_id=c.${CID} and u.status=3)`} from ${CT} c order by c.seq`).split('\n').map((r) => r.split('|'));
                const top = new Set(sets.filter((s) => !s.includes(':'))); const live = {}; recs.filter((r) => !r.deleted).forEach((r) => { const k = r.sets[0].split(':')[0]; live[k] = (live[k] || 0) + 1; });
                x.contexts = rows.length; x.notEnabled = rows.filter((r) => r[1] !== '1').map((r) => r[0]); x.disabledOai = rows.filter((r) => r[1] === '1' && r[2] !== '1').map((r) => `${r[0]} oai=${r[2]} named=${top.has(r[0])} live=${live[r[0]] || 0}`).slice(0, isOMP ? 3 : 20); x.enabledNotNamed = rows.filter((r) => r[1] === '1' && !top.has(r[0])).map((r) => r[0]); x.notEnabledNamed = rows.filter((r) => r[1] !== '1' && (top.has(r[0]) || live[r[0]])).map((r) => r[0]);
                x.fewerSetsThanSections = rows.filter((r) => r[1] === '1' && sets.filter((s) => s.startsWith(`${r[0]}:`)).length < Number(r[3])).map((r) => `${r[0]} ${sets.filter((s) => s.startsWith(`${r[0]}:`)).length}/${r[3]}`); x.liveDiffers = rows.filter((r) => r[1] === '1' && (isOMP || r[2] === '1') && Number(r[4]) !== (live[r[0]] || 0)).map((r) => `${r[0]} listed ${live[r[0]] || 0} published ${r[4]}`); x.totals = {sets: sets.length, records: recs.length}; return x;
            });
            // a harvest: every table counted before and after
            await step(o, 'harvest', async () => {
                const count = () => Object.fromEntries(sql(a, `select table_name || '|' || (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %I', table_name), false, true, '')))[1]::text from information_schema.tables where table_schema='public' and table_type='BASE TABLE'`).split('\n').map((r) => r.split('|')));
                const who = LEVELS.map((l) => `${S.M.path}${l}@mail.test`).concat([`${S.M.path}pc@mail.test`]); const mail = async () => Promise.all(who.map((to) => app.mail.count({to}))); const m0 = await mail(); const before = count(); const n = nums(S.M.items.P1)[0]; const st = [];
                for (let i = 0; i < 2; i++) for (const c of [S.M.path, null]) for (const q of ['verb=Identify', 'verb=ListSets', 'verb=ListMetadataFormats', LI, LR, `verb=GetRecord&metadataPrefix=oai_dc&identifier=${ident(n)}`, 'verb=ListRecords&metadataPrefix=nosuch']) st.push((await ask(null, c, q, {a})).status);
                await sleep(2500); const after = count(); return {asked: st.length, statuses: [...new Set(st)], tables: Object.keys(before).length, changed: Object.keys(after).filter((t) => after[t] !== before[t]).map((t) => `${t} ${before[t]} > ${after[t]}`), mailBefore: m0, mailAfter: await mail()};
            });
            const ss = new SiteSettingsPage(p); await ss.goto();
            await step(o, 'siteName', async () => { const f = await ss.settings(); const x = {stored: await f.siteName('en').inputValue()}; await snap('site-settings-name', {p}); await f.siteName('en').fill('K6 Site of Journals'); const r = await f.pressSave(); x.status = r && r.status && r.status(); await sleep(500); x.identify = await id(); x.french = await id('/fr_CA'); return x; });
            await step(o, 'contact', async () => { await ss.goto(); const f = await ss.information(); const x = {stored: await f.contactEmail('en').inputValue(), name: await f.contactName('en').inputValue()}; await snap('site-settings-information', {p}); await f.contactEmail('en').fill('k6site@mail.test'); const r = await f.pressSave(); x.status = r && r.status && r.status(); await sleep(500); x.identify = await id(); x.french = await id('/fr_CA'); return x; });
            // 16a
            o.unknown = {}; for (const [k, c, q, client] of [['Identify', 'nosuchjournal', 'verb=Identify'], ['ListRecords', 'nosuchjournal', LR], ['no request', 'nosuchjournal', ''], ['with a language', 'nosuchjournal/en', 'verb=Identify'], ['signed in', 'nosuchjournal', 'verb=Identify', p.request]]) { const r = await ask(null, c, q, {a, client}); o.unknown[k] = `${r.status} ${r.hops.join(' > ')} ${r.xml ? 'XML' : r.text}`; } await guest(async (v) => { o.unknownView = await visit('site-nosuchjournal', a.url('/index.php/nosuchjournal/oai'), v, true); }, a);
            // a journal made on "Create Journal" with the public box as it comes, then ticked
            await step(o, 'created', async () => {
                const h = new HostedJournalsPage(p, WORDS); await h.goto(); await h.createLink.click(); await p.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(p); await sleep(600); const f = p.locator('form').filter({has: p.locator('[id^="context-urlPath-control"]')}).first(); const box = f.getByRole('checkbox', {name: /appear publicly on the site/}); const x = {box: await box.isChecked(), label: flat(await box.evaluate((e) => (e.closest('label') || {textContent: ''}).textContent))}; const C = {path: `k6made${Date.now().toString(36)}`};
                for (const [n, t] of [['name', 'K6 Made'], ['acronym', 'KM'], ['urlPath', C.path], ['contactName', 'Cora Create'], ['contactEmail', 'cora@mail.test']]) await f.locator(`[id^="context-${n}-control"]`).first().fill(t); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); await snap('site-create-window', {p}); const w = p.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: 60_000}); await f.getByRole('button', {name: 'Save', exact: true}).click(); x.status = (await w).status(); await sleep(2500); await idle(p);
                const rd = async () => ({signedOut: say(await ask(null, C.path, 'verb=Identify', {a})), signedIn: say(await ask(null, C.path, 'verb=Identify', {a, client: p.request})), listSignedIn: say(await ask(null, C.path, LR, {a, client: p.request})), site: (await walk(null, 'verb=ListSets', {a})).flatMap((q) => q.sets || []).filter((s) => s.startsWith(C.path))}); x.unticked = await rd(); await step(x, 'tick', () => setPublic(C, true, 'site-created-ticked', {p})); x.ticked = await rd();
                if (!isOMP) { await p.goto(a.url(`/index.php/${C.path}/en/management/settings/distribution`)); await idle(p); await p.locator('#access-button').click(); await p.locator('input[name="enableOai"]').first().waitFor({timeout: T}); x.enableOai = await p.locator('input[name="enableOai"]').evaluateAll((r) => r.map((e) => `${e.value} ${e.checked}`)); await snap('site-created-access', {p}); } await p.goto(a.url(`/index.php/${C.path}/en/management/settings/access`)); await idle(p); await p.getByRole('tab', {name: 'Site Access Options', exact: true}).click(); await sleep(800); x.accessBoxes = await p.getByRole('tabpanel', {name: 'Site Access Options'}).getByRole('checkbox').evaluateAll((b) => b.map((e) => `${e.checked ? '[x]' : '[ ]'} ${(e.closest('label') || {innerText: ''}).innerText.trim()}`)); return x;
            });
            await step(o, 'system', async () => { await p.goto(a.url('/index.php/index/en/admin')); await p.getByRole('link', {name: 'View System Information', exact: true}).first().click(); await idle(p); await sleep(500); await snap('site-system', {p}); const rows = await p.locator('tr').evaluateAll((t) => t.map((r) => r.innerText.replace(/\s+/g, ' ').trim())); const i = rows.findIndex((r) => /^oai\b/i.test(r)); const t = flat(await p.locator('main').innerText(), 60000); const k = t.search(/repository_id/); return {rows: i < 0 ? rows.filter((r) => /oai|repository_id/i.test(r)) : rows.slice(i - 1, i + 6), text: t.slice(Math.max(0, k - 120), k + 160), inputs: await p.locator('main input, main select, main textarea').count()}; });
        }); return o;
    };
    P.off = async () => {
        const o = {}; await own([['oai', 'oai', 'Off']], async (a, p) => {
            const {M, P: Pc} = S; for (const [k, c] of [['journal', M.path], ['site', null], ['journal not enabled', Pc.path]]) { o[k] = {}; for (const q of ['verb=Identify', LR, '']) o[k][q || 'no request'] = say(await ask(null, c, q, {a})); }
            await guest(async (v) => { o.view = await visit('off-journal', oai(M, 'verb=Identify', a), v, true); o.siteView = await visit('off-site', oai(null, 'verb=Identify', a), v, true); }, a);
            o.in = await everyone('off', M, ['verb=Identify', LR], {p, a, views: ['mg', 'au', 'rd', 'admin', 'outsider'], site: true}); await as('admin', 'index', p); await p.goto(a.url('/index.php/index/en/admin/systemInfo')); await idle(p); await snap('off-system', {p, png: false}); const t = flat(await p.locator('main').innerText(), 60000); const k = t.search(/repository_id/); o.system = t.slice(Math.max(0, k - 120), k + 160);
        }); return o;
    };
    P.installer = async () => own([['general', 'installed', 'Off']], async (a, p) => { const r = await p.goto(a.url('/index.php/index/en/install')); await idle(p); await snap('installer', {p}); const t = flat(await p.locator('body').innerText(), 20000); const i = t.indexOf('OAI Settings'); const b = p.locator('input[name="oaiRepositoryId"]'); return {status: r.status(), text: t.slice(i, i + 420), box: (await b.count()) ? await b.inputValue() : null}; });

    for (const p of PARTS) {
        if (p !== 'seed' && !S.X) { log('no seed for this PROBE_RUN'); return; }
        const b = await launch(app); page = b.page; close = b.close; const from = serverLog(app).mark(); const t0 = Date.now();
        try { const v = await P[p](); fact(p, v); } catch (e) { log(`part ${p} FAILED:`, flat(e.message, 600)); record('k6-facts', {[`died-${p}`]: flat(e.stack, 1200)}, {merge: true}); await snap(`died-${p}`).catch(() => {}); }
        const bad = serverLog(app).since(from, {only: '/u19vk6'}); if (bad && bad.length) record('k6-facts', {[`log-${p}`]: (Array.isArray(bad) ? bad : String(bad).split('\n')).slice(0, 12).map((x) => flat(x, 300))}, {merge: true});
        log(`part ${p} done in ${Math.round((Date.now() - t0) / 1000)}s`); save(); await close();
    }
    void note;
});
