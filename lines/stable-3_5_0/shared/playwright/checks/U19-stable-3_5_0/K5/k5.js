// U19 on stable-3_5_0, claim check, chunk K5: the JATS record, "Enable OAI", the "JATS Metadata Format" window, "DRIVER".
// Spec: lines/stable-3_5_0/docs/specs/U19-oai-pmh.md, Fields "The JATS record", "Enable OAI", the "JATS Metadata Format"
// "Settings" window; Rules 21, 21a, 21b, 22, 23, 23a, 23b; Settings bullets 3, 4, 5, 7, 9; the Cross-feature lines on JATS
// and subscriptions; register A10, A23, A24, retired A11, A25, A26; notes td11, td12, td13, td14. Records only; the reader
// judges.
//
// Run twice per app (PROBE_RUN=s1, then s2), one app per process, under the slot's lock:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U19-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U19-stable-3_5_0/K5/k5.js
// PART= a comma list (default all, in this order). What a part made is in outFile('k5-state.json') of its run, so a later
// part runs alone after `seed` of the same PROBE_RUN; facts in k5-facts-<run>-<app>.json, raw answers in
// raw-<name>-<run>-<app>.xml, screens in k5-<name>-<run>-<app>.json/.png, a part that died in `died-<part>`.
//   seed     the journals: W new; J JATS (two languages); S, T subscription; I with an institution; D, E open; N not online.
//            {OMP OPS} one new context, M, with a published item
//   oai      "Enable OAI" on a new context, every level at the tab; {OMP} no such field on any settings page
//   controls {OMP OPS} no `jats`, no `driver` set, neither plugin in the list, every level
//   access   the "Site Access Options" tab of a new context: every group, its label and its state (read only)
//   window   {OJS} the "JATS Metadata Format" row and window: OK, Cancel, Close (dismissed, accepted), Escape, a reload
//   files    {OJS} on screen: the XML galleys given files of the script's own ("Change File"), published; "Year" unticked
//   jats     {OJS} every item of J in `jats`, off and on; signed in; the browser view
//   force    {OJS} "Ignore uploaded JATS XML documents" ticked, the same reads, unticked
//   template {OJS} "JATS Template Plugin" unticked: the refusals, one list with and one without a refused article
//   sub      {OJS} S: Rule 21a, A10, per issue kind, one account per role; the subscribed reader
//   inst     {OJS} I: a visitor from an address of a subscribed institution
//   stages   {OJS} T: td13 and A10, two open articles, then one closed, two closed, an open one after them; "Resume" pressed
//   bare     {OJS} a subscription journal of its own: an open and two closed articles (one of them "Open Access"), none with a galley
//   driver   {OJS} D, E: "DRIVER" ticked on screen by each level, the set, its members, the two "Site Access Options" boxes; N
//   tombs    {OJS} D: td14, "Unpublish", "Unpublish Issue", "Delete" of an issue, the set after each; unticked
//   bulk     {OJS} three journals of 505, 112 and 108 records; made once (k5-bulk-ojs.json, both runs read it)
//   paging   {OJS} their lists walked by token, records and identifiers, `driver` and `jats`
//   prefer   {OJS} a journal with a license chosen on screen: the license in both kinds of record, a section with no type
//            words, an XML and a PDF galley together in the generated body
//   own      {OJS} the generated body with a PDF reader set in the config, on the script's own server (after
//            `prefer`), and A25 there: deleted records of the first journal and the other journals' `driver` sets (after `tombs`)
// No other script is needed. Never in CI.
const fs = require('fs');
const path = require('path');
const {request: pwRequest} = require('@playwright/test');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, outFile, outDir, ownServer} = require('../../../probe');

const ALL = ['seed', 'oai', 'controls', 'access', 'window', 'files', 'jats', 'force', 'template', 'sub', 'inst', 'stages', 'bare', 'driver', 'tombs', 'bulk', 'paging', 'prefer', 'own'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const ONLY_OJS = ['window', 'files', 'jats', 'force', 'template', 'sub', 'inst', 'stages', 'driver', 'tombs', 'bulk', 'paging', 'prefer', 'own'];
const T = 30_000;
const LINE = path.resolve(__dirname, '../../../../..'); // lines/stable-3_5_0
const T0 = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 800) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const enc = encodeURIComponent;
const one = (re, s) => (String(s).match(re) || [])[1];
const LR = 'verb=ListRecords&metadataPrefix='; const LI = 'verb=ListIdentifiers&metadataPrefix=';

// ---- files of the script's own: a JATS article that holds everything the journal may replace; a short one; XML that is no JATS
const FULL = `<?xml version="1.0" encoding="UTF-8"?>
<article xmlns:xlink="http://www.w3.org/1999/xlink" article-type="review-article" dtd-version="1.2" xml:lang="de">
<front><journal-meta><journal-id journal-id-type="publisher">filejournal</journal-id><journal-title-group><journal-title>File Journal Title</journal-title></journal-title-group><issn pub-type="epub">1111-1119</issn><publisher><publisher-name>File Publisher</publisher-name></publisher></journal-meta>
<article-meta><article-id pub-id-type="publisher-id">file-999</article-id><article-id pub-id-type="doi">10.9999/file.doi</article-id><article-id pub-id-type="pmid">7654321</article-id>
<article-categories><subj-group subj-group-type="heading"><subject>File Section</subject></subj-group></article-categories>
<title-group><article-title>File Title</article-title><subtitle>File Subtitle</subtitle></title-group>
<contrib-group><contrib contrib-type="author" corresp="yes"><name><surname>Filesurname</surname><given-names>Filegiven</given-names></name><email>file.contrib@example.org</email><xref ref-type="aff" rid="a1"/></contrib><contrib contrib-type="author"><name><surname>Second</surname><given-names>Filesecond</given-names></name><address><email>file.address@example.org</email></address></contrib></contrib-group>
<aff id="a1">File University</aff>
<pub-date date-type="pub" publication-format="epub"><day>1</day><month>2</month><year>1999</year></pub-date><pub-date date-type="collection"><year>1998</year></pub-date><pub-date pub-type="ppub"><year>1997</year></pub-date>
<volume>1</volume><issue>3</issue><issue-id>77</issue-id><fpage>11</fpage><lpage>19</lpage>
<history><date date-type="received"><day>5</day><month>6</month><year>1996</year></date></history>
<permissions><copyright-statement>File copyright statement</copyright-statement><copyright-year>1995</copyright-year><copyright-holder>File Holder</copyright-holder><license xlink:href="https://example.org/file-license"/></permissions>
<self-uri xlink:href="https://example.org/file-self"/>
<abstract><p>File abstract one.</p></abstract><abstract abstract-type="graphical"><p>File abstract two.</p></abstract><trans-abstract xml:lang="fr"><p>File trans abstract.</p></trans-abstract>
<kwd-group><kwd>filekeyword1</kwd></kwd-group><kwd-group xml:lang="fr"><kwd>filekeyword2</kwd></kwd-group>
<funding-group><award-group><funding-source>File Funder</funding-source></award-group></funding-group></article-meta></front>
<body><sec id="s1"><title>File Heading</title><p>File body paragraph.</p></sec></body>
<back><ref-list><ref id="r1"><mixed-citation>File reference one.</mixed-citation></ref></ref-list></back></article>`;
const NOTJATS = '<?xml version="1.0" encoding="UTF-8"?>\n<TEI><teiHeader><title>Tei title</title></teiHeader><text>Tei words of the file.</text></TEI>';

// ---- an OAI answer as data
const parse = (x) => {
    const o = {error: undefined, recs: []};
    const errs = [...x.matchAll(/<error code="([^"]*)">([^<]*)</g)].map((e) => `${e[1]}: ${e[2]}`); if (errs.length) o.error = errs.join(' || ');
    o.recs = [...x.matchAll(/<header( status="deleted")?>([\s\S]*?)<\/header>([\s\S]*?)(?=<header|<\/ListRecords>|<\/ListIdentifiers>|<\/GetRecord>|<resumptionToken|$)/g)].map((h) => ({n: Number(one(/<identifier>[^<]*\/(\d+)</, h[2])), deleted: !!h[1], sets: [...h[2].matchAll(/<setSpec>([^<]*)</g)].map((m) => m[1]), md: h[3]}));
    const sets = [...x.matchAll(/<set>\s*<setSpec>([^<]*)<\/setSpec>\s*<setName>([^<]*)</g)].map((m) => `${m[1]} = ${m[2]}`); if (sets.length) o.sets = sets;
    const f = [...x.matchAll(/<metadataPrefix>([^<]*)</g)].map((m) => m[1]).sort(); if (f.length) o.formats = f;
    const t = x.match(/<resumptionToken([^>]*?)(?:\/>|>([^<]*)<)/); if (t) o.token = {size: one(/completeListSize="(\d+)"/, t[1]), cursor: one(/cursor="(\d+)"/, t[1]), value: t[2] || ''};
    return o;
};
const line = (r) => `${r.deleted ? 'DELETED ' : ''}${r.n} [${r.sets.map((s) => (s.includes(':') ? s.split(':')[1] : s)).join(',')}]`;
const text = (s) => flat(String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), 400);
// what a jats record carries, element by element
const jats = (md) => {
    const m = String(md || ''); if (!/<article\b/.test(m)) return null;
    const front = one(/<front\b[^>]*>([\s\S]*?)<\/front>/, m) || ''; const meta = one(/<article-meta\b[^>]*>([\s\S]*?)<\/article-meta>/, front) || ''; const jm = one(/<journal-meta\b[^>]*>([\s\S]*?)<\/journal-meta>/, front) || '';
    const els = (tagName, s) => [...s.matchAll(new RegExp(`<${tagName}(\\s[^>]*)?(?:/>|>([\\s\\S]*?)</${tagName}>)`, 'g'))].map((e) => flat(`${flat(e[1] || '')} › ${text(e[2])}`, 300));
    return {
        article: one(/(<article\b[^>]*>)/, m), order: [...meta.matchAll(/<([a-z-]+)[\s>/]/g)].map((x) => x[1]).filter((x) => /^(article-id|title-group|contrib-group|aff|pub-date|volume|issue|issue-id|permissions|self-uri|abstract|trans-abstract|kwd-group|funding-group|history|fpage|elocation-id)$/.test(x)).join(' '),
        journal: {ids: els('journal-id', jm), titles: els('journal-title', jm), issn: els('issn', jm), publisher: els('publisher-name', jm)},
        ids: els('article-id', meta), section: els('subject', meta), title: els('article-title', meta), subtitle: els('subtitle', meta), trans: els('trans-title', meta),
        contribs: els('contrib', meta), affs: els('aff', meta).concat(els('institution', meta)), emails: [...m.matchAll(/<email[^>]*>([^<]*)</g)].map((e) => e[1]),
        dates: els('pub-date', meta), history: els('history', meta), volume: els('volume', meta), issue: els('issue', meta), issueId: els('issue-id', meta), pages: els('fpage', meta), permissions: els('permissions', meta), license: els('license', meta), self: els('self-uri', meta).map((u) => u.replace(/http:\/\/127\.0\.0\.1:\d+/, '')),
        abstract: els('abstract', meta), transAbstract: els('trans-abstract', meta), keywords: els('kwd-group', meta), funding: els('funding-group', meta),
        body: /<body\b/.test(m) ? flat(one(/<body\b[^>]*>([\s\S]*?)<\/body>/, m) || '(empty)', 500) : 'no <body>', bodyParagraphs: ((one(/<body\b[^>]*>([\s\S]*?)<\/body>/, m) || '').match(/<p[\s>]/g) || []).length,
        back: /<back\b/.test(m) ? flat(one(/<back\b[^>]*>([\s\S]*?)<\/back>/, m) || '(empty)', 500) : 'no <back>',
    };
};

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const po = (f) => require(path.join(LINE, 'shared/playwright/pages', f));
    const {WorkflowPage} = po('WorkflowPage.js'); const {GalleyManager} = po('GalleysPages.js'); const {SiteAccessTab} = po('RolesConfigurationPages.js');
    const IssuesScreen = isOJS ? require(path.join(LINE, 'apps/ojs/playwright/pages/PublishSchedulePages.js')).IssuesScreen : null;
    const PDF = isOPS ? 'preprint.pdf' : 'article.pdf'; const KIND = isOJS ? 'article' : isOPS ? 'preprint' : 'publicationFormat';
    const REPO = (fs.readFileSync(app.configFile, 'utf8').match(/^repository_id\s*=\s*"?([^"\n]+?)"?\s*$/m) || [])[1];
    const stateFile = outFile('k5-state.json'); const bulkFile = path.join(outDir(), 'k5-bulk-ojs.json');
    const S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
    const save = () => fs.writeFileSync(stateFile, JSON.stringify(S, null, 1));
    const log = (...a) => console.log(`[k5 ${app.name} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
    const fact = (k, v) => { record('k5-facts', {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 500)); };
    let page; let close; let dialogs = []; let answer = 'dismiss';

    // ---- one request: a fresh signed-out client, or a browser's cookies (`client`); a language hop followed, any other named
    const ask = async (name, ctx, qs, {client, a = app, lang = ''} = {}) => {
        const rc = client || await pwRequest.newContext(); let url = `${a.baseURL}/index.php/${ctx || 'index'}${lang}/oai?${qs}`; let r;
        try {
            for (let i = 0; i < 4; i++) { r = await rc.get(url, {maxRedirects: 0, failOnStatusCode: false, timeout: 170_000}); if (r.status() < 300 || r.status() > 399) break; url = new URL(r.headers().location, url).href; if (!/\/oai(\?|$)/.test(url)) return {error: `${r.status()} to ${url.replace(a.baseURL, '').slice(0, 120)}`, recs: []}; }
            const body = await r.text(); if (name) fs.writeFileSync(outFile(`raw-${name}.xml`), body);
            const o = parse(body); if (r.status() !== 200) o.error = `status ${r.status()} ${flat(body, 200)} ${o.error || ''}`; return o;
        } finally { if (!client) await rc.dispose(); }
    };
    const id = (n) => enc(`oai:${REPO}:${KIND}/${n}`);
    const get = (name, C, it, prefix = 'jats', o = {}) => ask(name, C && C.path, `verb=GetRecord&metadataPrefix=${prefix}&identifier=${id(typeof it === 'number' ? it : it.id)}`, o);
    const say = (p) => (p.error || (p.sets && !p.recs.length ? p.sets : p.formats || p.recs.map(line)));
    const brief = (p) => ({got: say(p), ...(p.token ? {token: `size ${p.token.size} cursor ${p.token.cursor}${p.token.value ? ' + token' : ', no token'}`} : {})});
    const jatsOf = async (name, C, it, o) => { const p = await get(name, C, it, 'jats', o); return p.error || jats(p.recs[0].md) || 'no article'; };
    const short = (j) => (typeof j === 'string' ? j : {title: j.title.join(' | '), body: j.body.slice(0, 90), emails: j.emails});
    const walk = async (ctx, first, o = {}) => { const verb = one(/verb=(\w+)/, first); const out = []; let p = await ask(null, ctx, first, o); out.push(p); for (let i = 0; p.token && p.token.value && i < 20; i++) { p = await ask(null, ctx, `verb=${verb}&resumptionToken=${enc(p.token.value)}`, o); out.push(p); } return out; };
    const oaiUrl = (C, qs, a = app) => `${a.baseURL}/index.php/${C ? C.path : 'index'}/oai?${qs}`;

    // ---- screens
    const snap = async (name, {png = true, extra = {}, p = page} = {}) => { const s = await screen(p); record(`k5-${name}`, {...s, ...extra}); if (png) await shot(p, `k5-${name}`); return s; };
    const go = async (url) => { const r = await page.goto(url.startsWith('http') ? url : app.url(url), {waitUntil: 'load'}).catch((e) => ({status: () => flat(e.message, 200)})); await idle(page).catch(() => {}); return r ? r.status() : null; };
    const as = async (u, C) => { await signIn(page, u, C ? {contextPath: C.path} : {}); await idle(page).catch(() => {}); };
    const visitor = async (fn, a = app) => { const v = await launch(a); try { return await fn(v.page); } finally { await v.close(); } };
    const view = (name, C, qs) => visitor(async (p) => { await p.goto(oaiUrl(C, qs), {waitUntil: 'load'}); await sleep(600); const s = await snap(name, {p}); return flat(s.text.main.replace(/^[\s\S]*?Request URL/, 'Request URL'), 900); });
    const wf = (C) => new WorkflowPage(page, C.path, isOPS ? {labels: {publicationGroup: 'Preprint', publicationHeading: 'Preprint'}} : {});
    const open = async (C, it, label) => { const w = wf(C); await w.gotoEditorial(it.id); await w.revealPublicationEntry('Title & Abstract'); await w.selectPage('Title & Abstract'); if (label) await w.selectPage(label); await idle(page); await sleep(500); return w; };
    const PUBLISH = /^(Schedule For Publication|Publish)$/;
    const publish = async (C, it, issue) => {
        const o = {}; const w = await open(C, it); const b = w.controlsRight().getByRole('button', {name: PUBLISH}).first(); await b.waitFor({state: 'visible', timeout: T}); await b.click();
        const iss = page.locator('select[name="issueId"]:visible').first(); const win = w.publishWindow(); await iss.or(win.locator('.pkpWorkflow__publishModal')).first().waitFor({state: 'visible', timeout: T});
        if (await iss.isVisible()) { await iss.selectOption({label: issue}); await page.getByRole('dialog').filter({has: iss}).last().getByRole('button', {name: 'Save', exact: true}).click(); await win.waitFor({state: 'visible', timeout: T}); }
        await idle(page); await sleep(400); const answered = page.waitForResponse((r) => /\/publications\/\d+\/publish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null);
        await win.locator('.pkpWorkflow__publishModal').getByRole('button', {name: PUBLISH}).last().click(); const r = await answered; o.status = r ? r.status() : null; await win.waitFor({state: 'detached', timeout: T}).catch(() => {}); await idle(page); return o;
    };
    const unpublish = async (C, it, name) => { const w = await open(C, it); await w.unpublish('Unpublish'); await idle(page); await sleep(500); const after = await w.controlsRight().getByRole('button').allInnerTexts(); await snap(name, {png: false}); return after; };
    const step = async (o, k, fn) => { try { o[k] = await fn(); } catch (e) { o[k] = {FAIL: flat(e.message, 500)}; log('step died', k, flat(e.message, 300)); await snap(`died-${k}`).catch(() => {}); } return o[k]; };
    const notices = async () => (await page.locator('.pkp_notification, .pkpNotification, .ui-pnotify-text, [role="alert"]').allInnerTexts().catch(() => [])).map((x) => flat(x, 200)).filter(Boolean);

    // ---- the plugin list
    const plugins = async (C) => {
        const status = await go(`/index.php/${C.path}/management/settings/website`); if (!(await page.locator('#plugins-button').count())) return {status, at: page.url().replace(app.baseURL, ''), noTab: true};
        await page.locator('#plugins-button').first().click(); await idle(page); await page.locator('#pluginGridContainer tr.gridRow').first().waitFor({timeout: T}); await sleep(400); return {status};
    };
    const row = (name) => page.locator('#pluginGridContainer tr.gridRow').filter({hasText: name}).first();
    const boxOf = (name) => row(name).getByRole('checkbox').first();
    const tick = async (C, name, want, snapName) => {
        const at = await plugins(C); if (at.noTab) return at; const box = boxOf(name); const was = await box.isChecked(); if (was === want) return {was, unchanged: true}; const o = {was};
        const w = page.waitForResponse((r) => /plugin-grid\/(enable|disable)/.test(r.url()), {timeout: T}).catch(() => null); await box.click({noWaitAfter: true}); await sleep(700);
        const dlg = page.locator('[role="dialog"]:visible').last(); if (await dlg.count()) { o.question = flat(await dlg.innerText(), 300); await dlg.getByRole('button', {name: /^(OK|Yes)$/}).first().click(); }
        const r = await w; await idle(page); await sleep(500); o.status = r && r.status(); o.notices = await notices(); o.now = await boxOf(name).isChecked(); if (snapName) await snap(snapName); return o;
    };
    const actions = async (name) => { const a = row(name).locator('a.show_extras').first(); if (!(await a.count())) return 'no arrow'; await a.click(); await sleep(400); return (await page.locator('#pluginGridContainer tr.row_controls:visible').first().getByRole('link').allInnerTexts()).map((x) => x.trim()); };
    const win = () => page.locator('[role="dialog"]:visible').last(); const FORCE = 'input[name="forceJatsTemplate"]';
    const openWindow = async (C, name) => {
        await plugins(C); const acts = await actions('JATS Metadata Format'); await page.locator('#pluginGridContainer tr.row_controls:visible').first().getByRole('link', {name: 'Settings', exact: true}).first().click();
        await win().locator(FORCE).waitFor({timeout: T}); await idle(page); await sleep(400); if (name) await snap(name);
        return {acts, ticked: await win().locator(FORCE).isChecked(), text: flat(await win().innerText(), 900), buttons: await win().locator('button:visible, a:visible').evaluateAll((e) => e.map((x) => `${x.tagName} ${(x.innerText || x.getAttribute('aria-label') || '').trim()}`))};
    };
    const okWindow = async () => { const w = page.waitForResponse((r) => r.request().method() === 'POST' && /manage/.test(r.url()), {timeout: T}).catch(() => null); await win().getByRole('button', {name: 'OK', exact: true}).click(); const r = await w; await sleep(700); return {status: r && r.status(), notices: await notices(), open: await page.locator(FORCE).count()}; };
    const setForce = async (C, want) => { const o = await openWindow(C); await win().locator(FORCE).setChecked(want); return {before: o.ticked, ...(await okWindow())}; };

    // ---- seeding
    const ROLES = isOJS ? {mg: 'manager', ed: 'editor', se: 'sectionEditor', ge: 'guestEditor', cp: 'copyeditor', fu: 'funding', sm: 'subscriptionManager', er: 'externalReviewer', au: 'author', oa: 'author', rd: 'reader', sb: 'reader'} : isOMP ? {mg: 'manager', ed: 'editor', se: 'sectionEditor', cp: 'copyeditor', au: 'author', rd: 'reader'} : {mg: 'manager', se: 'sectionEditor', au: 'author', rd: 'reader'};
    const people = (k, keys) => keys.map((u) => ({username: `${k}${u}`, roles: [ROLES[u]], givenName: `Given${u}`, familyName: `Family${u}`}));
    const mk = async (key, extra = {}, keys = ['mg', 'au', 'rd']) => { const k = tag(`u19vk5${key.toLowerCase()}`); const {context, ...rest} = extra; const r = await app.api.createContext({tag: k, context: {name: `K5 ${key} ${k}`, acronym: 'KFIVE', ...(context || {})}, users: people(k, keys), ...rest}); const C = {path: r.path || k, id: r.contextId, i: {}}; S[key] = C; save(); return C; };
    const add = async (C, key, spec) => { const x = await app.api.createSubmission({context: C.path, submitter: `${C.path}au`, tag: `${C.path}${key.toLowerCase()}`.slice(0, 32), title: `K5 item ${key}`, abstract: `Journal abstract of ${key}.`, ...spec}); C.i[key] = {id: x.submissionId, pub: x.publicationId, galleys: (x.galleys || []).map((g) => g.id)}; save(); return C.i[key]; };
    const V = (v, year = 2026) => ({volume: v, number: 1, year}); const pdf = [{label: 'PDF', file: PDF}]; const xml = (label, more = {}) => ({label, file: 'article.xml', ...more});
    const PROD = {files: [{file: PDF}], decisions: ['skipExternalReview', 'sendToProduction']};

    const P = {};
    // ===================================================================== seed
    P.seed = async () => {
        if (!isOJS) { const M = await mk('M', {}, Object.keys(ROLES)); await add(M, 'A', {published: true, ...(isOMP ? {publicationFormats: [{name: 'PDF', file: PDF}]} : {galleys: pdf})}); if (isOMP) M.i.A.id = Number(sql(app, `select publication_format_id from publication_formats where publication_id=${M.i.A.pub}`)); save(); return S; }
        await mk('W', {}, ['mg', 'ed', 'se', 'cp', 'au', 'rd']);
        const J = await mk('J', {context: {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, sections: [{abbrev: 'ART', title: 'Journal Section', identifyType: 'Case Study'}], enableDois: true, doiPrefix: '10.5555', onlineIssn: '2049-3630', publisherInstitution: 'Journal Institute',
            issues: [{...V(1, 2024), published: true, datePublished: '2024-06-10'}, {...V(2, 2025), published: true, datePublished: '2025-03-04'}]}, ['mg', 'se', 'au', 'rd']);
        const refs = ['Alpha A. First reference. 2020.', 'Beta B. Second reference. 2021.']; const kw = {keywords: ['tides', 'moon']}; const own = {copyrightHolder: 'Journal Holder', copyrightYear: 2023}; const i1 = {issue: V(1, 2024), published: true};
        await add(J, 'PA', {galleys: pdf, citationsRaw: refs, ...kw, ...own, ...i1}); await add(J, 'PY', {galleys: pdf, issue: V(2, 2025), published: true, datePublished: '2026-02-03'});
        await add(J, 'PF', {galleys: pdf, locale: 'fr_CA', title: {fr_CA: 'Article K5 en français'}, abstract: {fr_CA: '<p>Résumé K5.</p>'}, keywords: {fr_CA: ['marées']}, ...i1});
        await add(J, 'PG', {...i1}); await add(J, 'PH', {galleys: [...pdf, {label: 'HTML', file: 'article.html'}, xml('XML')], citationsRaw: refs, ...i1}); await add(J, 'PM', {galleys: [...pdf, {label: 'HTML', file: 'article.html'}], ...i1});
        await add(J, 'PX', {galleys: [xml('XML')], ...kw, ...own, citationsRaw: refs, ...i1}); await add(J, 'PO', {galleys: [xml('XML', {genre: 'Other'})], ...i1}); await add(J, 'PJ', {galleys: pdf, jats: {file: 'article.xml'}, ...i1});
        await add(J, 'PC', {...PROD, galleys: [xml('OWN')], ...kw, ...own}); await add(J, 'P2', {...PROD, galleys: [xml('XML'), xml('OWN')]}); await add(J, 'P3', {...PROD, galleys: [xml('OWN'), xml('XML')]}); await add(J, 'PN', {...PROD, galleys: [xml('OWN')]});
        const on = {oaimetadataformatplugin_jats: {enabled: true}, driverplugin: {enabled: true}}; const sub = {publishingMode: 'subscription', plugins: on};
        const names = Object.keys(ROLES);
        const Sj = await mk('S', {...sub, subscriptionTypes: [{name: 'Online reading', cost: 10, currency: 'CAD', duration: 12}], issues: [{...V(1), published: true, accessStatus: 'open'}, {...V(2), published: true}, {...V(3), published: true, openAccessDate: '2025-01-01'}, {...V(4), published: true, openAccessDate: '2030-01-01'}]}, names).catch((e) => { throw e; });
        for (const [k, v, more] of [['SB', 1], ['SA', 2], ['SO', 2, {accessStatus: 'open'}], ['SL', 3], ['SF', 4]]) await add(Sj, k, {galleys: pdf, issue: V(v), published: true, ...more});
        const k2 = tag('u19vk5i'); const ri = await app.api.createContext({tag: k2, context: {name: `K5 I ${k2}`, acronym: 'KFIVE'}, users: people(k2, ['mg', 'au', 'rd', 'sb']), ...sub, institutions: [{name: 'K5 Institute', ipRanges: ['127.0.0.1']}], subscriptionTypes: [{name: 'Campus', cost: 100, currency: 'CAD', duration: 12, institutional: true}, {name: 'Person', cost: 10, currency: 'CAD', duration: 12}], subscriptions: [{user: `${k2}sb`, type: 'Campus', institution: 'K5 Institute', mailingAddress: 'Campus road 1'}], issues: [{...V(2), published: true}]}); S.I = {path: ri.path || k2, id: ri.contextId, i: {}}; save(); await add(S.I, 'IA', {galleys: pdf, issue: V(2), published: true});
        const Tj = await mk('T', {...sub, issues: [{...V(1), published: true, accessStatus: 'open'}, {...V(2), published: true}]}); for (const k of ['T1', 'T2']) await add(Tj, k, {galleys: pdf, issue: V(1), published: true});
        const D = await mk('D', {issues: [1, 2, 3].map((v) => ({...V(v), published: true}))}, ['mg', 'ed', 'se', 'au', 'rd']); for (const [k, v, g] of [['DA', 1, 1], ['DB', 1], ['DU', 1, 1], ['DP', 1, 1], ['DI', 2, 1], ['DX', 3, 1]]) await add(D, k, {...(g ? {galleys: pdf} : {}), issue: V(v), published: true});
        const E = await mk('E', {plugins: {driverplugin: {enabled: true}}, issues: [{...V(1), published: true}]}); for (const k of ['EA', 'EU']) await add(E, k, {galleys: pdf, issue: V(1), published: true});
        const N = await mk('N', {publishingMode: 'none', plugins: {driverplugin: {enabled: true}}, issues: [{...V(1), published: true}]}); await add(N, 'NA', {galleys: pdf, issue: V(1), published: true});
        // the subscribed reader's own subscription, on S (a second request cannot add one: its row is checked in `sub`)
        return S;
    };
    // ===================================================================== oai: "Enable OAI"
    P.oai = async () => {
        const o = {}; const C = isOJS ? S.W : S.M; const lv = Object.keys(isOJS ? {mg: 1, ed: 1, se: 1, cp: 1, au: 1, rd: 1} : ROLES);
        const fieldsOf = () => page.evaluate(() => [...document.querySelectorAll('.pkpFormField')].filter((f) => f.offsetParent).map((f) => ({text: f.innerText.replace(/\s+/g, ' ').trim().slice(0, 420), on: [...f.querySelectorAll('input:checked')].map((i) => `${i.name}=${i.value}`)})));
        const access = async () => { await go(`/index.php/${C.path}/management/settings/distribution`); const t = page.locator('#access-button'); if (!(await t.count())) return false; await t.first().click(); await page.locator('input[name="enableOai"]').first().waitFor({timeout: T}); await idle(page); await sleep(300); return true; };
        const saveTab = async () => { const f = page.locator('form').filter({has: page.locator('input[name="enableOai"]')}).first(); const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await sleep(500); return {status: r.status(), sent: flat(r.request().postData(), 200), says: (await f.locator('[role="status"]').allInnerTexts()).map((x) => flat(x)), notices: await notices()}; };
        o.levels = {};
        for (const u of [...lv, 'admin']) { await as(u === 'admin' ? 'admin' : C.path + u, C); const has = await access(); o.levels[u] = {at: page.url().replace(app.baseURL, '').slice(0, 140), tabs: (await page.getByRole('tab').allInnerTexts()).map((x) => x.trim()), enableOai: has ? await page.locator('input[name="enableOai"]').evaluateAll((e) => e.map((i) => `${i.value}${i.checked ? '*' : ''}`)) : 'no "Access" tab'}; await snap(`oai-${u}`, {png: u === 'mg'}); }
        await as(`${C.path}mg`, C);
        if (isOMP) { o.pages = {}; for (const p of ['context', 'website', 'workflow', 'distribution', 'access']) { await go(`/index.php/${C.path}/management/settings/${p}`); const found = []; for (const t of await page.getByRole('tab').all()) { if (await t.isVisible().catch(() => false)) { await t.click().catch(() => {}); await sleep(250); if (/Enable OAI|Open Archives/.test(await page.locator('body').innerText())) found.push(flat(await t.innerText())); } } o.pages[p] = {found, inputs: await page.locator('input[name="enableOai"]').count()}; await snap(`oai-page-${p}`, {png: false}); } return o; }
        await access(); o.fresh = await fieldsOf(); o.link = await page.locator('.pkpFormField a').evaluateAll((e) => e.filter((a) => a.offsetParent).map((a) => `${a.innerText} -> ${a.getAttribute('href')}`)); await loc(page, 'Distribution › Access: "Enable OAI" radios', page.locator('input[name="enableOai"]'));
        if (isOJS) { await page.locator('input[name="publishingMode"][value="1"]').check(); await sleep(400); o.subscriptionChosen = await fieldsOf(); await snap('oai-delayed'); }
        await access(); await page.locator('input[name="enableOai"][value="false"]').check(); o.saveDisable = await saveTab(); await snap('oai-disabled'); await access(); o.reopened = await fieldsOf(); o.lists = brief(await ask(null, C.path, `${LI}oai_dc`));
        const n = dialogs.length; await page.locator('input[name="enableOai"][value="true"]').check(); await page.locator('#license-button').first().click(); await sleep(300); await page.locator('#access-button').first().click(); await sleep(300); o.afterTabSwitch = await page.locator('input[name="enableOai"]:checked').getAttribute('value'); await access(); o.afterLeaving = {value: await page.locator('input[name="enableOai"]:checked').getAttribute('value'), asked: dialogs.slice(n)};
        await page.locator('input[name="enableOai"][value="true"]').check(); o.saveEnable = await saveTab(); return o;
    };
    // ===================================================================== controls {OMP OPS}
    P.controls = async () => {
        if (isOJS) return 'the other apps are the control'; const o = {}; const C = S.M; const it = C.i.A;
        o.formats = say(await ask('ctl-formats', C.path, 'verb=ListMetadataFormats')); o.sets = say(await ask('ctl-sets', C.path, 'verb=ListSets')); o.jats = say(await get('ctl-jats', C, it)); o.jatsList = say(await ask(null, C.path, `${LR}jats`)); o.dc = say(await get(null, C, it, 'oai_dc')); o.driver = say(await ask('ctl-driver', C.path, `${LI}oai_dc&set=driver`)); o.view = await view('ctl-driver-view', C, `${LR}oai_dc&set=driver`);
        o.levels = {}; for (const u of [...Object.keys(ROLES), 'admin']) { await as(u === 'admin' ? 'admin' : C.path + u, C); const at = await plugins(C); if (at.noTab) { o.levels[u] = at.at.slice(0, 120); continue; } const rows = (await page.locator('#pluginGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x, 120)); o.levels[u] = {rows: rows.length, jatsOrDriver: rows.filter((r) => /JATS|DRIVER/i.test(r)), oai: rows.filter((r) => /Metadata Format|OAI/.test(r))}; await snap(`ctl-plugins-${u}`, {png: u === 'mg'}); }
        return o;
    };
    // ===================================================================== access: Settings 8, 9 (the labels, the defaults)
    P.access = async () => {
        const o = {}; const C = isOJS ? S.W : S.M; for (const u of [...(isOPS ? ['mg', 'se'] : ['mg', 'ed', 'se']), 'admin']) {
            await as(u === 'admin' ? 'admin' : C.path + u, C); await go(`/index.php/${C.path}/management/settings/access`); const t = page.getByRole('tab', {name: 'Site Access Options', exact: true}); if (!(await t.count())) { o[u] = page.url().replace(app.baseURL, '').slice(0, 130); continue; } await t.click(); await idle(page); await sleep(400);
            o[u] = await page.getByRole('tabpanel', {name: 'Site Access Options'}).locator('fieldset.pkpFormField').evaluateAll((e) => e.map((f) => `${f.innerText.replace(/\s+/g, ' ').trim()} | ${[...f.querySelectorAll('input')].map((i) => `${i.name}=${i.checked}`).join(', ')}`)); await snap(`access-${u}`, {png: u === 'mg'}); }
        return o;
    };
    // ===================================================================== window
    P.window = async () => {
        const o = {}; const C = S.W; await as(`${C.path}mg`, C); await plugins(C); o.row = flat(await row('JATS Metadata Format').innerText()); o.headings = (await page.locator('#pluginGridContainer tbody.category_grid_body > tr.gridRow:first-child').allInnerTexts()).map((x) => flat(x, 60)); o.off = {ticked: await boxOf('JATS Metadata Format').isChecked(), actions: await actions('JATS Metadata Format')};
        o.tick = await tick(C, 'JATS Metadata Format', true, 'win-ticked'); o.first = await openWindow(C, 'win-first'); await loc(page, '"JATS Metadata Format" window: the box', win().locator(FORCE)); o.required = await win().locator('.req, .required, abbr, [aria-required], [required]').evaluateAll((e) => e.map((x) => `${x.tagName} ${x.className} ${x.innerText}`));
        await win().locator(FORCE).check(); o.ok = await okWindow(); await snap('win-after-ok'); o.afterOk = (await openWindow(C, 'win-reopened')).ticked;
        const changed = async (name, leave) => { const n = dialogs.length; await win().locator(FORCE).uncheck(); await leave(); await sleep(900); const r = {asked: dialogs.slice(n), open: await page.locator(FORCE).count(), box: await page.locator(FORCE).isChecked().catch(() => null), notices: await notices()}; await snap(`win-${name}`); return r; };
        answer = 'dismiss'; o.cancel = await changed('cancel', () => win().locator('a:visible, button:visible').filter({hasText: /^\s*Cancel\s*$/}).first().click()); o.afterCancel = (await openWindow(C)).ticked;
        o.closeDismissed = await changed('close-dismissed', () => win().getByRole('button', {name: 'Close', exact: true}).first().click());
        answer = 'accept'; { const n = dialogs.length; await win().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900); o.closeAccepted = {asked: dialogs.slice(n), open: await page.locator(FORCE).count()}; } answer = 'dismiss'; o.afterClose = (await openWindow(C)).ticked;
        o.closeUnchanged = await (async () => { const n = dialogs.length; await win().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900); return {asked: dialogs.slice(n), open: await page.locator(FORCE).count()}; })();
        await openWindow(C); o.escape = await changed('escape', () => page.keyboard.press('Escape')); await go(`/index.php/${C.path}/management/settings/website`); answer = 'accept'; o.afterEscapeAndReload = (await openWindow(C)).ticked;
        o.leavePage = await changed('leave-page', () => page.goto(app.url(`/index.php/${C.path}/management/settings/distribution`)).catch((e) => flat(e.message))); answer = 'dismiss'; o.afterLeavePage = (await openWindow(C)).ticked; await win().locator(FORCE).uncheck(); o.untickOk = await okWindow(); o.afterUntickOk = (await openWindow(C)).ticked;
        o.levels = {}; for (const u of ['ed', 'admin', 'se', 'cp', 'au', 'rd']) { await as(u === 'admin' ? 'admin' : C.path + u, C); const at = await plugins(C); if (at.noTab) { o.levels[u] = at; continue; } await win().waitFor({state: 'detached', timeout: 1000}).catch(() => {}); o.levels[u] = {on: await setForce(C, true), off: await setForce(C, false)}; }
        await as(`${C.path}mg`, C); o.untick = await tick(C, 'JATS Metadata Format', false, 'win-unticked'); await plugins(C); o.actionsOff = await actions('JATS Metadata Format'); return o;
    };
    // ===================================================================== files: the script's own XML in the galleys; "Year" unticked
    P.files = async () => {
        const o = {}; const C = S.J; const i = C.i; await as(`${C.path}mg`, C); const I1 = 'Vol. 1 No. 1 (2024)';
        for (const [k, body] of [['PC', FULL], ['P2', FULL], ['P3', FULL], ['PN', NOTJATS]]) await step(o, k, async () => { const g = new GalleyManager(page, wf(C)); await g.open(i[k].id); await g.changeFile('OWN', {name: 'own.xml', mimeType: 'text/xml', buffer: Buffer.from(body)}); await snap(`files-${k}`); return {rows: (await g.rows().allInnerTexts()).map((x) => flat(x, 80)), publish: await publish(C, i[k], I1)}; });
        await step(o, 'year', async () => {
            await go(`/index.php/${C.path}/manageIssues`); await page.getByRole('tab', {name: 'Back Issues', exact: true}).click(); await idle(page); await page.getByRole('tabpanel', {name: 'Back Issues'}).getByRole('link', {name: 'Vol. 2 No. 1 (2025)', exact: true}).click();
            const d = page.getByRole('dialog', {name: /^Issue Management/}); await d.waitFor({timeout: T}); await idle(page); await d.getByRole('tab', {name: 'Issue Data', exact: true}).click(); const f = d.locator('form#issueForm'); await f.locator('input[name=showYear]').waitFor({timeout: T}); await idle(page); await sleep(600);
            const before = await jatsYear(); await f.locator('input[name=showYear]').uncheck(); await snap('files-year'); const w = page.waitForResponse((r) => r.request().method() === 'POST' && /update-issue/i.test(r.url()), {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await idle(page); return {status: r.status(), before, stored: sql(app, `select show_year, year, date_published from issues where journal_id=${C.id} and volume=2`)};
        });
        return o;
    };
    const jatsYear = async () => sql(app, `select show_year, year, date_published from issues where journal_id=${S.J.id} and volume=2`);
    const ITEMS = ['PA', 'PY', 'PF', 'PG', 'PH', 'PM', 'PX', 'PO', 'PJ', 'PC', 'P2', 'P3', 'PN'];
    // ===================================================================== jats
    P.jats = async () => {
        const o = {}; const C = S.J; const i = C.i; o.ids = Object.fromEntries(Object.entries(i).map(([k, v]) => [k, v.id])); o.off = {formats: say(await ask(null, C.path, 'verb=ListMetadataFormats')), get: say(await get('jats-off', C, i.PA)), list: say(await ask(null, C.path, `${LR}jats`)), ids: say(await ask(null, C.path, `${LI}jats`))}; o.offView = await view('jats-off-view', C, `verb=GetRecord&metadataPrefix=jats&identifier=${id(i.PA.id)}`);
        await as(`${C.path}mg`, C); o.tick = await tick(C, 'JATS Metadata Format', true); o.on = {formats: say(await ask(null, C.path, 'verb=ListMetadataFormats')), formatsOfOne: say(await ask(null, C.path, `verb=ListMetadataFormats&identifier=${id(i.PA.id)}`))};
        o.r = {}; for (const k of ITEMS) o.r[k] = await jatsOf(`jats-${k}`, C, i[k]); o.list = brief(await ask('jats-list', C.path, `${LR}jats`)); o.site = {formats: say(await ask(null, null, 'verb=ListMetadataFormats')), get: say(await get(null, null, i.PA))};
        o.signed = {}; for (const u of ['mg', 'se', 'rd', 'au']) { await as(C.path + u, C); o.signed[u] = {}; for (const k of ['PA', 'PX', 'PC']) { const j = await jatsOf(`jats-${k}-${u}`, C, i[k], {client: page.request}); o.signed[u][k] = j.emails || j; } }
        o.view = await view('jats-view', C, `verb=GetRecord&metadataPrefix=jats&identifier=${id(i.PA.id)}`); o.stored = {pubs: sql(app, `select p.submission_id, p.date_published, i.volume, i.number, i.year, i.show_year, i.date_published from publications p join submissions s on s.submission_id=p.submission_id left join issues i on i.issue_id=p.issue_id where s.context_id=${C.id} order by 1`), emails: sql(app, `select distinct a.email from authors a join publications p using (publication_id) join submissions s using (submission_id) where s.context_id=${C.id}`)};
        const w = page; await as(`${C.path}mg`, C); await open(C, i.PJ, 'JATS XML').then(() => snap('jats-page-PJ')).catch((e) => { o.jatsPage = flat(e.message, 200); }); void w; return o;
    };
    P.force = async () => { const o = {}; const C = S.J; await as(`${C.path}mg`, C); o.on = await setForce(C, true); o.r = {}; for (const k of ITEMS) o.r[k] = await jatsOf(`force-${k}`, C, C.i[k]); o.off = await setForce(C, false); o.back = short(await jatsOf(null, C, C.i.PX)); return o; };
    // ===================================================================== template
    P.template = async () => {
        const o = {}; const C = S.J; const W = S.W; await as(`${C.path}mg`, C); await plugins(C); o.arrives = {ticked: await boxOf('JATS Template Plugin').isChecked(), row: flat(await row('JATS Template Plugin').innerText())}; o.untick = await tick(C, 'JATS Template Plugin', false, 'tpl-off');
        o.r = {}; for (const k of ITEMS) o.r[k] = short(await jatsOf(`tpl-${k}`, C, C.i[k])); o.list = say(await ask('tpl-list', C.path, `${LR}jats`)); o.ids = say(await ask(null, C.path, `${LI}jats`)); o.formats = say(await ask(null, C.path, 'verb=ListMetadataFormats')); o.formatsOfOne = say(await ask(null, C.path, `verb=ListMetadataFormats&identifier=${id(C.i.PA.id)}`)); o.dc = say(await get(null, C, C.i.PA, 'oai_dc')); o.view = await view('tpl-view', C, `verb=GetRecord&metadataPrefix=jats&identifier=${id(C.i.PA.id)}`);
        // a journal whose articles all have a JATS galley: its list with the plugin off
        const F = await mk('F', {plugins: {oaimetadataformatplugin_jats: {enabled: true}, jatstemplateplugin: {enabled: false}}, issues: [{...V(1), published: true}]}); for (const k of ['F1', 'F2']) await add(F, k, {galleys: [xml('XML')], issue: V(1), published: true}); o.onlyJats = say(await ask('tpl-onlyjats', F.path, `${LR}jats`)); await add(F, 'F3', {galleys: pdf, issue: V(1), published: true}); o.onePlain = say(await ask('tpl-oneplain', F.path, `${LR}jats`));
        await setForce(C, true).then((x) => { o.forceToo = x; }); o.bothOff = short(await jatsOf(null, C, C.i.PX)); await setForce(C, false); o.tick = await tick(C, 'JATS Template Plugin', true); o.back = short(await jatsOf(null, C, C.i.PA)); void W; return o;
    };
    // ===================================================================== sub: Rule 21a, A10
    P.sub = async () => {
        const o = {}; const C = S.S; const i = C.i; o.items = Object.fromEntries(Object.entries(i).map(([k, v]) => [k, v.id])); o.stored = sql(app, `select volume, access_status, open_access_date from issues where journal_id=${C.id} order by 1`);
        const all = async (cl) => { const x = {}; for (const k of ['SB', 'SA', 'SO', 'SL', 'SF']) x[k] = short(await jatsOf(cl ? null : `sub-${k}`, C, i[k], cl ? {client: cl} : {})); x.list = say(await ask(cl ? null : 'sub-list', C.path, `${LR}jats`, cl ? {client: cl} : {})); return x; };
        o.visitor = await all(); o.ids = say(await ask(null, C.path, `${LI}jats`)); o.dcList = say(await ask(null, C.path, `${LR}oai_dc`)); o.driver = brief(await ask('sub-driver', C.path, `${LI}oai_dc&set=driver`)); o.listView = await view('sub-list-view', C, `${LR}jats`);
        // a subscription for the reader `sb`, on screen's own save by the manager is another feature's: checked on `inst`
        o.roles = {}; for (const u of [...Object.keys(ROLES), 'admin']) { await as(u === 'admin' ? 'admin' : C.path + u, u === 'admin' ? null : C); o.roles[u] = await all(page.request); }
        await as(`${C.path}rd`, C); await page.goto(oaiUrl(C, `verb=GetRecord&metadataPrefix=jats&identifier=${id(i.SA.id)}`)); await sleep(500); await snap('sub-view-rd'); await as(`${C.path}mg`, C); await page.goto(oaiUrl(C, `verb=GetRecord&metadataPrefix=jats&identifier=${id(i.SA.id)}`)); await sleep(500); await snap('sub-view-mg');
        // a subscribed person, in a journal of its own
        const k = tag('u19vk5r'); const r = await app.api.createContext({tag: k, context: {name: `K5 R ${k}`, acronym: 'KFIVE'}, users: people(k, ['mg', 'au', 'rd', 'sb']), publishingMode: 'subscription', plugins: {oaimetadataformatplugin_jats: {enabled: true}}, subscriptionTypes: [{name: 'Person', cost: 10, currency: 'CAD', duration: 12}], subscriptions: [{user: `${k}sb`, type: 'Person'}], issues: [{...V(2), published: true}]}); S.R = {path: r.path || k, id: r.contextId, i: {}}; save(); await add(S.R, 'RA', {galleys: pdf, issue: V(2), published: true});
        o.subscribed = {}; for (const u of ['rd', 'sb']) { await as(S.R.path + u, S.R); o.subscribed[u] = short(await jatsOf(null, S.R, S.R.i.RA, {client: page.request})); await go(`/index.php/${S.R.path}/article/view/${S.R.i.RA.id}/${S.R.i.RA.galleys[0]}`); o.subscribed[`${u}Galley`] = page.url().replace(app.baseURL, ''); await snap(`sub-galley-${u}`, {png: false}); } return o;
    };
    P.inst = async () => { const o = {}; const C = S.I; o.visitor = short(await jatsOf('inst-IA', C, C.i.IA)); o.list = say(await ask(null, C.path, `${LR}jats`)); o.driver = brief(await ask(null, C.path, `${LI}oai_dc&set=driver`)); await visitor(async (p) => { await p.goto(app.url(`/index.php/${C.path}/article/view/${C.i.IA.id}/${C.i.IA.galleys[0]}`)); await sleep(500); o.galley = p.url().replace(app.baseURL, ''); await snap('inst-galley', {p}); }); return o; };
    // ===================================================================== stages: td13, A10
    P.bare = async () => {
        const C = await mk('G', {publishingMode: 'subscription', plugins: {driverplugin: {enabled: true}}, issues: [{...V(1), published: true, accessStatus: 'open'}, {...V(2), published: true}]}, ['mg', 'au']);
        for (const [k, v, more] of [['G1', 1], ['G2', 2], ['G3', 2, {accessStatus: 'open'}]]) await add(C, k, {issue: V(v), published: true, ...more});
        return {ids: Object.fromEntries(Object.entries(C.i).map(([k, x]) => [k, x.id])), plain: brief(await ask(null, C.path, `${LI}oai_dc`)), set: brief(await ask(null, C.path, `${LI}oai_dc&set=driver`))};
    };
    P.stages = async () => {
        const o = {}; const C = S.T; const read = async (n) => { const x = {ids: Object.fromEntries(Object.entries(C.i).map(([k, v]) => [k, v.id]))}; for (const [k, first] of [['driverRecords', `${LR}oai_dc&set=driver`], ['driverIdentifiers', `${LI}oai_dc&set=driver`]]) x[k] = (await walk(C.path, first)).map(brief); x.jats = say(await ask(`stage-${n}-jats`, C.path, `${LR}jats`)); x.jatsIds = say(await ask(null, C.path, `${LI}jats`)); await ask(`stage-${n}-driver`, C.path, `${LR}oai_dc&set=driver`);
            x.view = await visitor(async (p) => { const out = []; await p.goto(oaiUrl(C, `${LR}oai_dc&set=driver`)); await sleep(500); for (let j = 0; j < 4; j++) { const b = await p.locator('body').innerText(); const l = p.getByRole('link', {name: 'Resume', exact: true}); out.push({records: (b.match(/OAI Record:/g) || []).length, more: /There are more results\./.test(b), resume: await l.count(), error: one(/(No matching records[^\n]*)/, b)}); await snap(`stage-${n}-view-${j}`, {p}); if (!(await l.count())) break; await Promise.all([p.waitForNavigation({timeout: T}).catch(() => {}), l.first().click()]); await sleep(500); } return out; }); return x; };
        o['0 two open'] = await read(0); await add(C, 'T3', {galleys: pdf, issue: V(2), published: true}); o['1 one closed'] = await read(1); await add(C, 'T4', {galleys: pdf, issue: V(2), published: true}); o['2 two closed'] = await read(2); await add(C, 'T5', {galleys: pdf, issue: V(1), published: true}); o['3 an open one after'] = await read(3);
        await as(`${C.path}mg`, C); await step(o, 'unpublishClosed', () => unpublish(C, C.i.T3, 'stage-unpublished')); o.closedDeleted = say(await get(null, C, C.i.T3, 'oai_dc')); return o;
    };
    // ===================================================================== driver: Rule 23, Settings 5, 7, 8, 9
    const dread = async (C, name = null, o = {}) => ({sets: say(await ask(null, C.path, 'verb=ListSets', o)), set: brief(await ask(name, C.path, `${LI}oai_dc&set=driver`, o)), records: brief(await ask(null, C.path, `${LR}oai_dc&set=driver`, o)), plain: say(await ask(null, C.path, `${LI}oai_dc`, o))});
    P.driver = async () => {
        const o = {}; const D = S.D; o.ids = {...Object.fromEntries(Object.entries(D.i).map(([k, v]) => [k, v.id])), ...Object.fromEntries(Object.entries(S.E.i).map(([k, v]) => [k, v.id]))}; o.off = await dread(D); await as(`${D.path}mg`, D); await step(o, 'DPbefore', () => unpublish(D, D.i.DP, 'drv-DP')); o.levels = {};
        for (const u of ['se', 'rd', 'admin', 'ed', 'mg']) { await as(u === 'admin' ? 'admin' : D.path + u, D); if (!o.row && u === 'admin') { await plugins(D); o.row = {text: flat(await row('DRIVER').innerText()), ticked: await boxOf('DRIVER').isChecked()}; } o.levels[u] = {on: await tick(D, 'DRIVER', true, u === 'mg' ? 'drv-ticked' : null)}; if (!o.levels[u].on.noTab && u !== 'mg') o.levels[u].off = await tick(D, 'DRIVER', false, u === 'ed' ? 'drv-unticked' : null); }
        await plugins(D); o.actions = await actions('DRIVER'); o.on = await dread(D, 'drv-set'); o.getDB = say(await get(null, D, D.i.DB, 'oai_dc')); o.galleysOfDB = sql(app, `select count(*) from publication_galleys where publication_id=${D.i.DB.pub}`); o.setsView = await view('drv-sets-view', D, 'verb=ListSets'); o.setView = await view('drv-set-view', D, `${LR}oai_dc&set=driver`); o.formats = {}; for (const f of ['marcxml', 'oai_marc', 'rfc1807']) o.formats[f] = say(await ask(null, D.path, `${LI}${f}&set=driver`));
        const E = S.E; await as(`${E.path}mg`, E); const t = new SiteAccessTab(page, E.path); const flip = async (name, on) => { await t.goto(); const b = page.locator(`input[type=checkbox][name="${name}"]`).first(); const label = await b.evaluate((x) => (x.closest('label') || x.parentElement).innerText.trim()); await b.setChecked(on); const r = await t.save(); await snap(`drv-${name}-${on}`); return {label, status: r.status()}; };
        o.E = await dread(E); await step(o, 'articleBox', () => flip('restrictArticleAccess', true)); o.withArticleBox = await dread(E, 'drv-articlebox'); await step(o, 'articleBoxOff', () => flip('restrictArticleAccess', false)); o.withoutArticleBox = await dread(E);
        await step(o, 'siteBox', () => flip('restrictSiteAccess', true)); o.withSiteBoxVisitor = await dread(E); await as(`${E.path}rd`, E); o.withSiteBoxReader = await dread(E, null, {client: page.request}); await as(`${E.path}mg`, E); await step(o, 'siteBoxOff', () => flip('restrictSiteAccess', false)); o.withoutSiteBox = await dread(E); o.N = await dread(S.N);
        await step(o, 'issuePage', async () => { const w = await open(E, E.i.EA, 'Issue'); const s = await snap('drv-issue-page'); return {buttons: await w.primaryColumn().getByRole('button').allInnerTexts(), text: flat(await w.primaryColumn().innerText(), 300)}; }); return o;
    };
    // ===================================================================== tombs: td14
    P.tombs = async () => {
        const o = {}; const D = S.D; const i = D.i; await as(`${D.path}mg`, D); const x = new IssuesScreen(page, D.path); const read = async (n) => ({...(await dread(D, `tomb-${n}`)), get: Object.fromEntries(await Promise.all(Object.entries(i).map(async ([k, v]) => [k, say(await get(null, D, v, 'oai_dc')).toString()])))});
        o['0 start'] = await read(0); await step(o, 'unpublishDU', () => unpublish(D, i.DU, 'tomb-DU')); o['1 DU unpublished'] = await read(1); await step(o, 'unpublishDB', () => unpublish(D, i.DB, 'tomb-DB')); o['2 DB (no galley) unpublished'] = await read(2);
        await step(o, 'unpublishIssue', async () => { await x.unpublish('Vol. 2 No. 1 (2026)'); await snap('tomb-issue-unpublished'); }); o['3 issue of DI unpublished'] = await read(3);
        await step(o, 'deleteIssue', async () => { const panel = await x.open('Back Issues'); const r = panel.locator('tr.gridRow').filter({hasText: 'Vol. 3 No. 1 (2026)'}); await r.locator('a.show_extras').click(); await r.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Delete', exact: true}).click(); const d = page.getByRole('dialog').last(); await d.getByRole('button', {name: 'OK', exact: true}).waitFor({timeout: T}); const q = flat(await d.innerText(), 300); const w = page.waitForResponse((z) => /delete-issue/i.test(z.url()), {timeout: T}).catch(() => null); await d.getByRole('button', {name: 'OK', exact: true}).click(); const z = await w; await sleep(1200); await idle(page); await snap('tomb-issue-deleted'); return {question: q, status: z && z.status()}; }); o['4 issue of DX deleted'] = await read(4);
        o.view = await view('tomb-view', D, `${LR}oai_dc&set=driver`); o.otherJournal = await dread(S.E); o.site = {sets: (await walk(null, 'verb=ListSets')).flatMap((p) => p.sets || []).filter((s) => /driver/i.test(s) || s.includes(D.path)), driver: brief(await ask('tomb-site-driver', null, `${LI}oai_dc&set=driver`)), headers: (await walk(null, `${LI}oai_dc`)).flatMap((p) => p.recs).filter((r) => r.sets.some((s) => s.split(':')[0] === D.path)).map(line)}; o.siteView = await view('tomb-site-view', null, `${LI}oai_dc&set=driver`);
        await step(o, 'again', () => publish(D, i.DU, 'Vol. 1 No. 1 (2026)')); o['5 DU published again'] = await read(5); await as(`${D.path}mg`, D); await step(o, 'untick', () => tick(D, 'DRIVER', false)); o['6 DRIVER unticked'] = await read(6); await step(o, 'tickAgain', () => tick(D, 'DRIVER', true)); o['7 ticked again'] = await read(7);
        o.stored = sql(app, `select t.data_object_id, s.setting_name, s.setting_value from data_object_tombstones t left join data_object_tombstone_settings s using (tombstone_id) where t.data_object_id in (${Object.values(i).map((v) => v.id).join(',')}) order by 1`); return o;
    };
    // ===================================================================== bulk, paging
    P.bulk = async () => {
        if (fs.existsSync(bulkFile)) return {kept: JSON.parse(fs.readFileSync(bulkFile, 'utf8'))}; const on = {oaimetadataformatplugin_jats: {enabled: true}, driverplugin: {enabled: true}}; const B = {};
        for (const [key, spec] of [['many', [[505, 1]]], ['closedLate', [[100, 1], [2, 2], [10, 1]]], ['closedFirst', [[3, 2], [105, 1]]]]) {
            const k = tag('u19vk5b'); const r = await app.api.createContext({tag: k, context: {name: `K5 Bulk ${key} ${k}`, acronym: 'KBUL'}, users: people(k, ['mg', 'au']), publishingMode: 'subscription', plugins: on, issues: [{...V(1), published: true, accessStatus: 'open'}, {...V(2), published: true}]}); const C = B[key] = {path: r.path || k, id: r.contextId, failed: 0}; let c = 0;
            for (const [n, v] of spec) { const jobs = Array.from({length: n}, () => c++); const worker = async () => { while (jobs.length) { const j = jobs.shift(); try { await app.api.createSubmission({context: C.path, submitter: `${C.path}au`, tag: `${k}n${j}`, title: `K5 Bulk ${j}`, published: true, galleys: pdf, issue: V(v)}); } catch (e) { C.failed++; C.why = flat(e.message, 300); } } }; await Promise.all([worker(), worker(), worker()]); }
        }
        fs.writeFileSync(bulkFile, JSON.stringify(B)); return B;
    };
    P.paging = async () => {
        const B = JSON.parse(fs.readFileSync(bulkFile, 'utf8')); const o = {}; const sum = (parts) => { const ns = parts.flatMap((p) => p.recs.map((r) => r.n)); return {parts: parts.map((p) => `${p.recs.length}${p.error ? ` ${p.error}` : ''}${p.token ? ` (size ${p.token.size} cursor ${p.token.cursor}${p.token.value ? ' + token' : ''})` : ' (no token)'}`), listed: ns.length, distinct: new Set(ns).size}; };
        for (const [k, C] of Object.entries(B)) { const live = Number(sql(app, `select count(*) from submissions where context_id=${C.id} and status=3`)); o[k] = {records: live}; for (const [n, first] of [['plain records', `${LR}oai_dc`], ['driver records', `${LR}oai_dc&set=driver`], ['driver identifiers', `${LI}oai_dc&set=driver`], ['jats identifiers', `${LI}jats`], ...(k === 'many' ? [] : [['jats records', `${LR}jats`]])]) o[k][n] = sum(await walk(C.path, first)); }
        await visitor(async (p) => { await p.goto(oaiUrl(B.closedLate, `${LR}oai_dc&set=driver`)); await sleep(1500); const b = await p.locator('body').innerText(); o.view = {records: (b.match(/OAI Record:/g) || []).length, more: /There are more results\./.test(b), resume: await p.getByRole('link', {name: 'Resume', exact: true}).count()}; await shot(p, 'k5-paging-view'); }); return o;
    };
    // ===================================================================== prefer: license, no type words, two galleys
    P.prefer = async () => {
        const o = {}; const Q = await mk('Q', {plugins: {oaimetadataformatplugin_jats: {enabled: true}}, issues: [{...V(1), published: true}]}); await as(`${Q.path}mg`, Q); await go(`/index.php/${Q.path}/management/settings/distribution`); await page.locator('#license-button').first().click(); await idle(page);
        const cc = page.getByRole('radio', {name: 'CC Attribution 4.0', exact: true}); await cc.waitFor({state: 'visible', timeout: T}); const f = page.locator('form').filter({has: cc}).first(); await page.getByRole('radio', {name: 'Author', exact: true}).check(); await cc.check(); const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); o.license = {status: (await w).status(), stored: sql(app, `select setting_name, setting_value from journal_settings where journal_id=${Q.id} and setting_name in ('licenseUrl','copyrightHolderType')`)}; await snap('prefer-license');
        for (const [k, g] of [['QL', pdf], ['QX', [xml('XML')]], ['QB', [xml('XML', {genre: 'Other'}), ...pdf]]]) await add(Q, k, {galleys: g, issue: V(1), published: true}); for (const k of ['QL', 'QX', 'QB']) { const j = await jatsOf(`prefer-${k}`, Q, Q.i[k]); o[k] = {article: j.article, permissions: j.permissions, license: j.license, section: j.section, body: j.body}; } return o;
    };
    // ===================================================================== own: a PDF reader configured
    P.own = async () => { const o = {}; const own = await ownServer(app, {config: [['search', 'index[application/pdf]', '"/usr/bin/strings %s"']]}); try { const C = S.J; const a = own.app; const L = await launch(a, {record: false}); try { sql(a, `delete from plugin_settings where plugin_name='oaimetadataformatplugin_jats' and setting_name='forceJatsTemplate' and context_id=${C.id}`); o.r = {}; for (const k of ['PA', 'PM', 'PH', 'PG']) { const j = await jatsOf(`own-${k}`, C, C.i[k], {a}); o.r[k] = typeof j === 'string' ? j : {body: j.body, p: j.bodyParagraphs, back: j.back}; } if (S.Q) { const j = await jatsOf('own-QB', S.Q, S.Q.i.QB, {a}); o.r.QB = {body: j.body}; } if (S.D && S.D.i.DX) { // A25: on the copy, D's deleted records are made the first journal's (ID 1); the other journals' sets read before and after
            const one1 = {path: sql(a, 'select path from journals where journal_id=1')}; const sets = async () => ({D: say(await ask(null, S.D.path, `${LI}oai_dc&set=driver`, {a})), E: say(await ask(null, S.E.path, `${LI}oai_dc&set=driver`, {a}))}); o.a25 = {before: await sets()};
            sql(a, `delete from plugin_settings where plugin_name='driverplugin' and context_id=1`); sql(a, `insert into plugin_settings (plugin_name, context_id, setting_name, setting_value, setting_type) values ('driverplugin', 1, 'enabled', '1', 'bool')`); sql(a, `update data_object_tombstone_oai_set_objects set assoc_id=1 where assoc_type=256 and assoc_id=${S.D.id}`); o.a25.after = await sets(); o.a25.first = say(await ask(null, one1.path, `${LI}oai_dc&set=driver`, {a})); } } finally { await L.close(); } } finally { own.close(); } return o; };

    for (const p of PARTS) {
        if (!isOJS && ONLY_OJS.includes(p)) continue;
        if (p !== 'seed' && !(S.W || S.M)) { log('no seed for this PROBE_RUN'); return; }
        const b = await launch(app); page = b.page; close = b.close; dialogs = []; answer = 'dismiss';
        page.on('dialog', async (d) => { dialogs.push(`${d.type()}: ${flat(d.message(), 200)}`); await (answer === 'accept' || d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}); });
        try { fact(p, await P[p]()); } catch (e) { log(`part ${p} FAILED:`, flat(e.message, 600)); record('k5-facts', {[`died-${p}`]: flat(e.stack, 1500)}, {merge: true}); await snap(`died-${p}`).catch(() => {}); }
        save(); await close();
    }
    void note;
});
