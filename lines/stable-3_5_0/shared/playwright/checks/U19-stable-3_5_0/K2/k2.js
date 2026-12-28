// U19 on stable-3_5_0, claim check, chunk K2: what is listed and when (publishing, deleted records, datestamps, order,
// paging, versions).
// Spec: lines/stable-3_5_0/docs/specs/U19-oai-pmh.md, Rules 3, 4, 5, 6, 13, 20; Side effects (deleted records); Settings
// bullet 6, the OPS half; the Cross-feature lines on publishing and issues; register A4, A18, OMP1, retired A1, OMP7,
// OMP8, OPS5; notes td3, td4, td5, td7, td19. Records only; the reader judges.
//
// Run twice per app (PROBE_RUN=s1, then s2), one app per process, under the slot's lock:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U19-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U19-stable-3_5_0/K2/k2.js
// PART= a comma list (default all, in this order). What a part made is in outFile('k2-state.json') of its run, so a later
// part runs alone after `seed` of the same PROBE_RUN; facts in k2-facts-<run>-<app>.json, raw answers in
// raw-<name>-<run>-<app>.xml, screens in k2-<name>-<run>-<app>.json/.png.
//   seed      journal J (with its items) and a second one, K, with one published item
//   listing   Rules 3, 3a, 3b: items at every state; publishing and scheduling on screen; the issue published
//   stamps    Rule 5, A18: every saved edit of a published version, each followed by a read of the datestamp
//   unpub     Rules 4, 4b: "Unpublish" / "Unpost", the four addresses, published again
//   issues    {OJS} Rule 4: "Unpublish Issue" (two articles), "Publish Issue", "Delete" of a published issue
//   formats   {OMP} Rule 4a: a format's availability; the same on a book never published; a format deleted
//   versions  Rules 20, 20a, 4a: a second version, a third left unpublished, the second unpublished, published again
//   back      retired OMP8, OPS5: every control of a published item's window, stage by stage
//   future    {OMP OPS} an item scheduled by a future date, before and after it was published
//   gap       {OMP OPS} A18: the time between the submission and its publishing (OPS: the wizard; OMP: "Send To Production")
//   doiver    Settings 6: "DOI Versioning" {OPS}, the "DOIs" tab of the three apps
//   roles     the same lists read signed in, one account per permission level
//   removal   Side effects: "Remove" on a journal with a published article, without and with a galley file
//   hosted    Side effects: a journal taken off the public site and put back, then removed (Hosted Journals)
//   order     Rule 6: the site-wide list walked whole
//   bulk      Rule 13: a journal with 505 records and 105 sets; made once per app (k2-bulk-<app>.json, both runs read it)
//   paging    Rule 13, A4: every list walked by token, a used, an unknown and an expired token, the browser's "Resume"
//   own       A4: the number per page lowered in the config, on the script's own server
// No other script is needed. Never in CI.
const fs = require('fs');
const path = require('path');
const {request: pwRequest} = require('@playwright/test');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, outFile, outDir, ownServer} = require('../../../probe');

const ALL = ['seed', 'listing', 'stamps', 'unpub', 'issues', 'formats', 'versions', 'back', 'future', 'gap', 'doiver', 'roles', 'hosted', 'removal', 'order', 'bulk', 'paging', 'own'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const LINE = path.resolve(__dirname, '../../../../..'); // lines/stable-3_5_0
const T0 = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 800) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const now = () => new Date().toISOString().slice(0, 19) + 'Z';

// ---- an OAI answer as data
const attrs = (s) => Object.fromEntries([...String(s || '').matchAll(/(\w+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
const parse = (xml) => {
    const o = {at: (xml.match(/<responseDate>([^<]*)/) || [])[1]};
    const err = xml.match(/<error code="([^"]*)">([^<]*)</); if (err) o.error = `${err[1]}: ${err[2]}`;
    o.recs = [...xml.matchAll(/<header( status="deleted")?>([\s\S]*?)<\/header>([\s\S]*?)(?=<header|<\/ListRecords>|<\/ListIdentifiers>|<\/GetRecord>|<resumptionToken|$)/g)].map((h) => {
        const g = (re, s) => (s.match(re) || [])[1];
        const all = (n) => [...h[3].matchAll(new RegExp(`<dc:${n}[^>]*>([^<]*)<`, 'g'))].map((m) => m[1]);
        const r = {n: Number(g(/<identifier>[^<]*\/(\d+)</, h[2])), id: g(/<identifier>([^<]*)</, h[2]), stamp: g(/<datestamp>([^<]*)</, h[2]), sets: [...h[2].matchAll(/<setSpec>([^<]*)</g)].map((m) => m[1])};
        if (h[1]) r.deleted = true;
        if (/<metadata>/.test(h[3])) Object.assign(r, {title: all('title').join(' | '), date: all('date').join(' | '), formats: all('format'), ident: all('identifier'), rel: all('relation'), who: all('creator')});
        return r;
    });
    o.sets = (xml.match(/<setSpec>[^<]*<\/setSpec>\s*<setName>/g) || []).length;
    const t = xml.match(/<resumptionToken([^>]*?)(?:\/>|>([^<]*)<\/resumptionToken>)/); if (t) o.token = {...attrs(t[1]), value: t[2] || ''};
    return o;
};
const line = (r) => `${r.deleted ? 'DELETED ' : ''}${r.n} ${r.stamp} [${r.sets.join(',')}]${r.title ? ` "${r.title}"` : ''}`;

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const {WorkflowPage} = require(path.join(LINE, 'shared/playwright/pages/WorkflowPage.js'));
    const WORDS = isOJS ? {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'} : isOMP ? {hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press'} : {hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server'};
    const PDF = isOPS ? 'preprint.pdf' : 'article.pdf';
    const KIND = isOJS ? 'article' : isOPS ? 'preprint' : 'publicationFormat';
    const UN = isOPS ? 'Unpost' : 'Unpublish';
    const ENTRY = isOJS ? 'Issue' : isOMP ? 'Catalog Entry' : 'Preprint entry';
    const stateFile = outFile('k2-state.json');
    const S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
    const bulkFile = path.join(outDir(), `k2-bulk-${app.name}.json`);
    const save = () => fs.writeFileSync(stateFile, JSON.stringify(S, null, 1));
    const log = (...a) => console.log(`[k2 ${app.name} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
    const fact = (k, v) => { record('k2-facts', {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 900)); };
    const oaiUrl = (ctx, qs, base = app.baseURL) => `${base}/index.php/${ctx || 'index/en'}/oai${qs ? `?${qs}` : ''}`;
    let page; let close;

    // ---- a harvester: signed out, a fresh client each time
    const read = async (name, ctx, qs, {base, client, keep = true} = {}) => {
        const rc = client || await pwRequest.newContext();
        try {
            const r = await rc.get(oaiUrl(ctx, qs, base), {failOnStatusCode: false, timeout: 90_000});
            const body = await r.text(); if (keep) fs.writeFileSync(outFile(`raw-${name}.xml`), body);
            const p = parse(body); p.status = r.status(); if (r.status() >= 500) p.body = flat(body, 300); return p;
        } finally { if (!client) await rc.dispose(); }
    };
    const LR = 'verb=ListRecords&metadataPrefix=oai_dc'; const LI = 'verb=ListIdentifiers&metadataPrefix=oai_dc';
    const walk = async (name, ctx, first, o = {}) => {
        const verb = first.match(/verb=(\w+)/)[1]; const parts = []; let p = await read(`${name}-0`, ctx, first, {...o, keep: true}); parts.push(p);
        for (let i = 1; p.token && p.token.value && i < 60; i++) { p = await read(`${name}-${i}`, ctx, `verb=${verb}&resumptionToken=${p.token.value}`, {...o, keep: false}); parts.push(p); }
        return parts;
    };
    const ident = (n) => `oai:${S.repo}:${KIND}/${n}`;
    const get = (name, ctx, n) => read(name, ctx, `verb=GetRecord&metadataPrefix=oai_dc&identifier=${encodeURIComponent(ident(n))}`);
    const list = async (name, {full = false} = {}) => { const p = await read(name, S.J.path, LR); return p.error || p.recs.map((r) => (full ? r : line(r))); };
    const nums = (it) => (isOMP ? it.formats : [it.id]);
    // one state of an item: its own address (both lists, GetRecord), the second journal's, the site-wide one with and without the set
    const state = async (name, ns) => {
        const o = {read: now()}; const pick = (p) => p.error || p.recs.filter((r) => ns.includes(r.n)).map(line);
        const lr = await read(`${name}-lr`, S.J.path, LR); o.records = pick(lr); o.whole = lr.error || lr.recs.map((r) => (r.deleted ? `D${r.n}` : r.n)).join(' ');
        o.identifiers = pick(await read(`${name}-li`, S.J.path, LI));
        o.get = {}; o.getOther = {}; for (const n of ns) { const g = await get(`${name}-get-${n}`, S.J.path, n); o.get[n] = g.error || line(g.recs[0]); const k = await get(`${name}-other-${n}`, S.K.path, n); o.getOther[n] = k.error || line(k.recs[0]); }
        const kl = await read(`${name}-kli`, S.K.path, LI); o.otherList = kl.error || kl.recs.map(line);
        const ss = await read(`${name}-siteset`, null, `${LI}&set=${S.J.path}`); o.siteSet = ss.error || ss.recs.map((r) => (r.deleted ? `D${r.n}` : r.n)).join(' ');
        const sg = await get(`${name}-siteget-${ns[0]}`, null, ns[0]); o.siteGet = sg.error || line(sg.recs[0]);
        return o;
    };
    // the browser's view of an address
    const view = async (name, ctx, qs) => { const v = await launch(app); try { await v.page.goto(oaiUrl(ctx, qs), {waitUntil: 'load'}); await sleep(800); const s = await screen(v.page); record(`k2-${name}`, s); await shot(v.page, `k2-${name}`); return flat(s.text.main, 1500); } finally { await v.close(); } };

    // ---- screens
    const snap = async (name, {png = true, extra = {}} = {}) => { const s = await screen(page); record(`k2-${name}`, {...s, ...extra}); if (png) await shot(page, `k2-${name}`); return s; };
    const go = async (url) => { await page.goto(url.startsWith('http') ? url : app.url(url), {waitUntil: 'load'}); await idle(page).catch(() => {}); };
    const as = async (u, ctx = S.J.path) => { await signIn(page, u, {contextPath: ctx}); await idle(page).catch(() => {}); };
    const wf = (ctx = S.J.path) => new WorkflowPage(page, ctx, isOPS ? {labels: {publicationGroup: 'Preprint', publicationHeading: 'Preprint'}} : {});
    const open = async (it, label = 'Title & Abstract', version = null) => {
        const w = wf(it.ctx); await w.gotoEditorial(it.id); await w.revealPublicationEntry('Title & Abstract'); await w.selectPage('Title & Abstract');
        if (version) { await w.chooseVersion(version); await idle(page); }
        if (label !== 'Title & Abstract') await w.selectPage(label); await idle(page); await sleep(600); return w;
    };
    const controls = async (w) => ({left: flat(await w.controlsLeft().innerText().catch(() => null), 300), right: await w.controlsRight().getByRole('button').allInnerTexts()});
    const pressSave = async (w) => {
        const wrote = page.waitForResponse((r) => r.request().method() !== 'GET' && /\/submissions\/\d+\/publications\/\d+$/.test(new URL(r.url()).pathname), {timeout: 15_000}).catch(() => null);
        const b = w.primaryColumn().getByRole('button', {name: 'Save', exact: true}); const enabled = await b.isEnabled().catch(() => null);
        if (!enabled) return {save: enabled === null ? 'no "Save"' : '"Save" greyed out'};
        await b.click(); const r = await wrote; await idle(page); await sleep(300);
        const errors = await w.primaryColumn().locator('.pkpFieldError').allInnerTexts();
        return {status: r ? r.status() : 'nothing sent', errors: errors.length ? errors : undefined};
    };
    const PUBLISH = isOJS ? /^(Schedule For Publication|Publish)$/ : isOMP ? /^Publish$/ : /^Post$/;
    // the publish button, {OJS} the issue window, the confirmation; `refuse`: "Save" pressed with no issue chosen first
    const publish = async (it, name, {issue, refuse = false, version = null} = {}) => {
        const o = {}; const w = await open(it, 'Title & Abstract', version); const b = w.controlsRight().getByRole('button', {name: PUBLISH}).first();
        await b.waitFor({state: 'visible', timeout: T}); o.before = await controls(w); o.button = flat(await b.innerText()); await b.click();
        const iss = page.locator('select[name="issueId"]:visible').first(); const win = w.publishWindow();
        await iss.or(win.locator('.pkpWorkflow__publishModal')).first().waitFor({state: 'visible', timeout: T});
        if (await iss.isVisible()) {
            const dlg = page.getByRole('dialog').filter({has: iss}).last(); o.issueOptions = (await iss.locator('option').allTextContents()).map((x) => x.trim()); o.issueWindow = flat(await dlg.innerText(), 400);
            if (refuse) { await snap(`${name}-issue-window`); await dlg.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(2500); o.noIssue = {stillOpen: await iss.isVisible().catch(() => false), confirmation: await win.count(), errors: await dlg.locator('.pkpFieldError').allInnerTexts().catch(() => [])}; await snap(`${name}-no-issue`); if (await win.count()) o.noIssue.window = flat(await win.innerText(), 400); }
            if (await iss.isVisible().catch(() => false)) { await iss.selectOption({label: issue}); await dlg.getByRole('button', {name: 'Save', exact: true}).click(); }
            await win.waitFor({state: 'visible', timeout: T});
        }
        await idle(page); await sleep(400); o.window = flat(await win.innerText(), 400);
        const answered = page.waitForResponse((r) => /\/publications\/\d+\/publish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null);
        o.pressed = now(); await win.locator('.pkpWorkflow__publishModal').getByRole('button', {name: PUBLISH}).last().click();
        const r = await answered; o.status = r ? r.status() : null; await win.waitFor({state: 'detached', timeout: T}).catch(() => {}); await idle(page);
        o.after = await controls(w); await snap(name, {extra: {publish: o}}); return o;
    };
    const unpublish = async (it, name, version = null) => {
        const o = {}; const w = await open(it, 'Title & Abstract', version); o.before = await controls(w); o.pressed = now(); await w.unpublish(UN); await idle(page); await sleep(500);
        o.after = await controls(w); await snap(name, {extra: {unpublish: o}}); await page.reload(); await idle(page); await sleep(500); await open(it); o.reloaded = await controls(w); return o;
    };
    const newVersion = async (it, title) => { const w = await open(it); await w.createNewVersion(); await idle(page); await sleep(800); await open(it); if (title) await w.saveTitle(title); return controls(w); };
    const step = async (o, k, fn) => { try { o[k] = await fn(); } catch (e) { o[k] = {FAIL: flat(e.message, 500)}; log('step died', k, flat(e.message, 300)); await snap(`died-${k}`).catch(() => {}); } };
    // {OMP} the formats grid
    const formatRow = async (it, name, version = null) => { await open(it, 'Publication Formats', version); await sleep(800); const row = page.locator('[role="dialog"] tr:visible').filter({has: page.locator('.onix_code')}).filter({hasText: name}).first(); await row.waitFor({state: 'visible', timeout: T}); return row; };
    const setAvailable = async (it, name, want, snapName, version = null) => {
        const o = {}; const row = await formatRow(it, name, version); o.row = flat(await row.innerText(), 200);
        await row.getByRole('link', {name: want ? 'Not Available' : 'Available', exact: true}).click(); const d = page.getByRole('dialog', {name: 'Format Availability'}).last(); await d.waitFor({state: 'visible', timeout: T}); await sleep(500); o.window = flat(await d.innerText(), 300);
        const w = page.waitForResponse((r) => /set-available/.test(r.url()), {timeout: T}).catch(() => null); o.pressed = now(); await d.getByRole('button', {name: 'OK', exact: true}).click(); const r = await w; o.status = r ? r.status() : null; await idle(page); await sleep(900);
        o.rowAfter = flat(await page.locator('[role="dialog"] tr:visible').filter({has: page.locator('.onix_code')}).filter({hasText: name}).first().innerText().catch(() => null), 200); await snap(snapName, {extra: {availability: o}}); return o;
    };
    const formatsDb = (it) => sql(app, `select p.version, pf.publication_format_id, pf.is_available, pf.is_approved, p.status from publication_formats pf join publications p on p.publication_id=pf.publication_id where p.submission_id=${it.id} order by 2`).split('\n');

    // ---- seeds
    const createSub = async (key, spec, ctx = S.J) => {
        const x = await app.api.createSubmission({tag: `${ctx.path}${key.toLowerCase()}`.slice(0, 32), context: ctx.path, submitter: `${ctx.path}au`, title: `K2 ${key} ${ctx.path}`, abstract: `Abstract of ${key}.`, ...spec});
        const it = {key, id: x.submissionId, pub: x.publicationId, formats: (x.publicationFormats || []).map((f) => f.id), ctx: ctx.path, seeded: now(), title: `K2 ${key} ${ctx.path}`}; await sleep(1100); return it;
    };
    const PROD = isOPS ? {} : {files: [{file: PDF}], decisions: ['skipExternalReview', 'sendToProduction']};
    const one = isOMP ? {publicationFormats: [{name: 'PDF', file: PDF}]} : {galleys: [{label: 'PDF', file: PDF}]};
    const two = isOMP ? {publicationFormats: [{name: 'PDF', file: PDF}, {name: 'EPUB', file: PDF}]} : one;
    const people = (k) => [{username: `${k}mg`, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'}, {username: `${k}se`, roles: ['sectionEditor'], givenName: 'Sam', familyName: 'Section'}, {username: `${k}au`, roles: ['author'], givenName: 'Ann', familyName: 'Tidewell'}, {username: `${k}rd`, roles: ['reader'], givenName: 'Rob', familyName: 'Reader'}, ...(isOPS ? [] : [{username: `${k}ed`, roles: ['editor'], givenName: 'Eve', familyName: 'Editor'}])];
    const [I1, FU, I3] = [{volume: 1, number: 1, year: 2026}, {volume: 2, number: 1, year: 2027}, {volume: 3, number: 1, year: 2026}]; const nameOf = (i) => `Vol. ${i.volume} No. ${i.number} (${i.year})`;
    const inIssue = (i) => (isOJS ? {issue: i} : {});

    const SEC = isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints'}]} : {}; // a preprint server's own section stops its "Title & Abstract" on this version (NOTES.md); a seeded one does not

    const P = {};
    P.seed = async () => {
        const k = tag('u19vk2'); const m = tag('u19vk2k');
        const r = await app.api.createContext({tag: k, context: {name: `K2 One ${k}`, acronym: 'KTWO'}, users: people(k), ...(isOJS ? {issues: [{...I1, published: true}, FU, {...I3, published: true}]} : {}), ...(isOMP ? {series: [{path: 'ser', title: 'K2 Series'}]} : {}), ...SEC});
        S.J = {path: r.path || k, id: r.contextId}; const r2 = await app.api.createContext({tag: m, context: {name: `K2 Two ${m}`, acronym: 'KOTH'}, users: people(m)}); S.K = {path: r2.path || m, id: r2.contextId};
        await read('seed-identify', S.J.path, 'verb=Identify'); S.repo = (fs.readFileSync(outFile('raw-seed-identify.xml'), 'utf8').match(/oai:([^:<]+):/) || [])[1]; save();
        const s = S.s = {}; const pub = {...PROD, published: true}; const ser = isOMP ? {series: 'ser'} : {};
        s.A = await createSub('A', {...pub, ...two, ...ser, ...inIssue(I1)});                 // stamps, unpub
        s.P = await createSub('P', {...PROD, ...one});                                         // published on screen
        s.Q = await createSub('Q', {...PROD, ...one});                                         // left at Production
        s.D = await createSub('D', {decisions: [isOPS ? 'decline' : 'initialDecline']});       // declined
        s.W = await createSub('W', {});                                                        // just submitted
        s.V = await createSub('V', {...PROD, ...two, ...ser});                                 // versions
        s.R = await createSub('R', {...pub, ...one, ...inIssue(I1)});                          // back
        s.G = await createSub('G', {...(isOMP ? {decisions: ['skipExternalReview']} : PROD), ...one}); // gap
        if (isOJS) { s.C = await createSub('C', {...PROD, ...one}); s.X = await createSub('X', {...pub, ...one, ...inIssue(I3)}); s.Y = await createSub('Y', {...pub, ...one, ...inIssue(I3)}); }
        if (isOMP) { s.N = await createSub('N', {...pub}); s.F = await createSub('F', {...pub, ...two}); s.H = await createSub('H', {...PROD, ...two}); s.B = await createSub('B', {...pub, ...two}); s.U = await createSub('U', {...PROD, ...two}); }
        if (!isOJS) { s.S = await createSub('S', {...PROD, ...one}); s.Z = await createSub('Z', {...pub, ...one}); }
        if (isOPS) { s.E = await createSub('E', {...one}); s.L = await createSub('L', {...one}); }
        s.K1 = await createSub('K1', {...PROD, published: true, ...one}, S.K); return S;
    };
    P.listing = async () => {
        const o = {}; const s = S.s; await as(`${S.J.path}mg`);
        o.seeded = await list('listing-0'); o.other = (await read('listing-other', S.K.path, LI)).recs.map(line);
        o.absent = {}; for (const k of ['P', 'Q', 'D', 'W', 'N', 'C', 'H', 'S'].filter((x) => s[x])) { o.absent[k] = {}; for (const n of nums(s[k])) { const g = await get(`listing-get-${k}-${n}`, S.J.path, n); o.absent[k][n] = g.error || line(g.recs[0]); } }
        const g = await get('listing-foreign', S.J.path, nums(s.K1)[0]); o.foreign = g.error || line(g.recs[0]);
        await sleep(3000); o.fromAt = now(); await step(o, 'publishP', () => publish(s.P, 'listing-publish-P', {issue: nameOf(I1), refuse: true}));
        o.P = await state('listing-P', nums(s.P)); const since = await read('listing-since', S.J.path, `${LR}&from=${o.fromAt}`); o.changedSince = since.error || since.recs.map(line); o.seededP = s.P.seeded;
        if (isOJS) {
            await step(o, 'scheduleC', () => publish(s.C, 'listing-schedule-C', {issue: nameOf(FU)})); o.C = await state('listing-C', [s.C.id]);
            const {IssuesScreen} = require(path.join(LINE, 'apps/ojs/playwright/pages/PublishSchedulePages.js')); const x = new IssuesScreen(page, S.J.path);
            await step(o, 'publishFU', async () => { const at = now(); await x.publish(nameOf(FU)); await snap('listing-issue-published'); return at; }); o.Clive = await state('listing-Clive', [s.C.id]);
        }
        o.db = sql(app, `select submission_id, status, date_submitted, last_modified from submissions where context_id=${S.J.id} order by 1`).split('\n'); return o;
    };
    P.stamps = async () => {
        const o = {rows: []}; const A = S.s.A; await as(`${S.J.path}mg`); const n = nums(A)[0];
        const cur = async (name) => { const r = await get(`stamps-${name}`, S.J.path, n); return r.recs[0]; }; let was = await cur('0'); o.start = was;
        const doing = async (name, fn) => {
            await sleep(2200); const row = {name, at: now()}; try { row.did = await fn(); } catch (e) { row.FAIL = flat(e.message, 400); await snap(`died-stamps-${name}`).catch(() => {}); }
            const r = await cur(name); row.stamp = r.stamp; row.moved = r.stamp !== was.stamp; row.changed = ['title', 'date', 'formats', 'ident', 'rel', 'who'].filter((k) => JSON.stringify(r[k]) !== JSON.stringify(was[k])); was = r; o.rows.push(row); log('stamps', JSON.stringify(row).slice(0, 400));
        };
        await doing('unsaved', async () => { // a title typed and not saved, left by the side menu
            const w = await open(A); const asked = []; const on = (d) => { asked.push(flat(d.message(), 200)); d.accept().catch(() => {}); }; page.on('dialog', on); const body = page.frameLocator('[id="titleAbstract-title-control-en_ifr"]').locator('body');
            o.titlePage = {controls: await controls(w), text: flat(await w.primaryColumn().innerText(), 700), save: await w.primaryColumn().getByRole('button', {name: 'Save', exact: true}).isEnabled().catch(() => null)}; await snap('stamps-title');
            await body.click(); await body.pressSequentially('zzz '); await w.selectPage('Metadata'); await sleep(800); await w.selectPage('Title & Abstract'); await sleep(1000); page.off('dialog', on); return {asked, titleBack: flat(await body.innerText())};
        });
        await doing('title', async () => { const w = await open(A); await w.saveTitle(`K2 A edited ${S.J.path}`); return 'saved'; });
        await doing('nothing', async () => pressSave(await open(A)));
        await doing('keywords', async () => { const w = await open(A); await w.saveKeywords(['tides']); return 'saved'; });
        await doing('license', async () => { const w = await open(A, 'Permissions & Disclosure').catch(async () => open(A, 'License')); const b = w.primaryColumn().locator('input[name="licenseUrl"]'); await b.fill('https://creativecommons.org/licenses/by/4.0'); return pressSave(w); });
        await doing('entry', async () => { const w = await open(A, ENTRY); await snap('stamps-entry'); const b = w.primaryColumn().locator('input[name="urlPath"]'); await b.fill(`k2-${S.J.path.slice(-6)}`); return pressSave(w); });
        await doing('contributor', async () => { const w = await open(A); await w.addContributor({givenName: 'Bo', familyName: 'Second', email: `k2bo${S.J.path}@mail.test`}); return 'added'; });
        if (isOMP) await doing('newformat', async () => { const row = await formatRow(A, 'PDF'); await row.locator('a.show_extras').click(); await sleep(400); const acts = page.locator(`tr#${await row.getAttribute('id')} + tr`); const names = (await acts.getByRole('link').allInnerTexts()).map((x) => x.trim()); await acts.getByRole('link', {name: 'Edit', exact: true}).click(); const f = page.locator('form:visible').filter({has: page.locator('input[name="name[en]"]')}).last(); const b = f.locator('input[name="name[en]"]'); await b.waitFor({timeout: T}); await sleep(800); await b.fill('PDF two'); const w = page.waitForResponse((r) => r.request().method() === 'POST' && /update-format/.test(r.url()), {timeout: T}).catch(() => null); await f.getByRole('button', {name: /^(OK|Save)$/}).first().click(); const r = await w; await idle(page); await snap('stamps-format'); return {names, status: r && r.status()}; });
        else await doing('galley', async () => { const {GalleyManager} = require(path.join(LINE, 'shared/playwright/pages/GalleysPages.js')); const G = new GalleyManager(page, wf()); await G.open(A.id); await snap('stamps-galleys'); await G.deleteGalley('PDF'); return 'galley deleted'; });
        if (isOJS) await doing('issue', async () => {
            await go(`/index.php/${S.J.path}/manageIssues`); await page.getByRole('tab', {name: 'Back Issues', exact: true}).click(); await idle(page); const panel = page.getByRole('tabpanel', {name: 'Back Issues'}); await panel.getByRole('link', {name: nameOf(I1), exact: true}).click();
            const d = page.getByRole('dialog', {name: /^Issue Management/}); await d.waitFor({timeout: T}); await idle(page); await d.getByRole('tab', {name: 'Issue Data', exact: true}).click(); const f = d.locator('form#issueForm'); await f.locator('input[name=number]').waitFor({timeout: T}); await idle(page); await sleep(600); await f.locator('input[name=number]').fill('9'); await snap('stamps-issue');
            const w = page.waitForResponse((r) => r.request().method() === 'POST' && /update-issue/i.test(r.url()), {timeout: T}).catch(() => null); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await idle(page); return {status: r && r.status()};
        });
        if (isOJS) { await sleep(500); o.issueName = 'Vol. 1 No. 9 (2026)'; S.i1 = o.issueName; save(); }
        o.all = await list('stamps-all'); return o;
    };
    P.unpub = async () => {
        const o = {}; const A = S.s.A; const ns = nums(A); await as(`${S.J.path}mg`); o.before = await state('unpub-0', ns); await sleep(2200);
        await step(o, 'unpublish', () => unpublish(A, 'unpub-done')); o.deleted = await state('unpub-1', ns); o.view = await view('unpub-view', S.J.path, `verb=GetRecord&metadataPrefix=oai_dc&identifier=${ident(ns[0])}`); await view('unpub-view-list', S.J.path, LR);
        const other = isOJS ? ['marcxml', 'rfc1807'] : []; o.otherFormats = {}; for (const f of other) { const g = await read(`unpub-1-${f}`, S.J.path, `verb=GetRecord&metadataPrefix=${f}&identifier=${ident(ns[0])}`); o.otherFormats[f] = g.error || line(g.recs[0]); }
        await sleep(2200); o.fromAt = now(); await step(o, 'republish', () => publish(A, 'unpub-again', {issue: S.i1 || nameOf(I1)})); o.back = await state('unpub-2', ns);
        const since = await read('unpub-since', S.J.path, `${LR}&from=${o.fromAt}`); o.changedSince = since.error || since.recs.map(line); o.tombs = sql(app, `select data_object_id, date_deleted from data_object_tombstones where data_object_id in (${ns.join(',')})`); return o;
    };
    P.issues = async () => {
        if (!isOJS) return 'OJS only';
        const {IssuesScreen} = require(path.join(LINE, 'apps/ojs/playwright/pages/PublishSchedulePages.js')); const x = new IssuesScreen(page, S.J.path);
        const o = {}; const ns = [S.s.X.id, S.s.Y.id]; await as(`${S.J.path}mg`); o.before = await state('issues-0', ns); await sleep(2200);
        await step(o, 'unpublish', async () => { const at = now(); await x.unpublish(nameOf(I3)); await snap('issues-unpublished'); return at; }); o.unpublished = await state('issues-1', ns);
        o.window = await controls(await open(S.s.X)); await snap('issues-X-window'); await sleep(2200);
        await step(o, 'publish', async () => { const at = now(); await x.publish(nameOf(I3)); await snap('issues-published'); return at; }); o.published = await state('issues-2', ns); await sleep(2200);
        await step(o, 'delete', async () => { const r = {at: now()}; const panel = await x.open('Back Issues'); const row = panel.locator('tr.gridRow').filter({hasText: nameOf(I3)}); await row.locator('a.show_extras').click(); const ctl = row.locator('xpath=following-sibling::tr[1]'); r.links = (await ctl.getByRole('link').allInnerTexts()).map((t) => t.trim()); await ctl.getByRole('link', {name: 'Delete', exact: true}).click(); const d = page.getByRole('dialog').last(); const ok = d.getByRole('button', {name: 'OK', exact: true}); await ok.waitFor({timeout: T}); r.question = flat(await d.innerText(), 300); r.at = now(); await ok.click(); await sleep(1500); await idle(page); await snap('issues-deleted'); r.rowsLeft = await panel.locator('tr.gridRow').filter({hasText: nameOf(I3)}).count(); return r; });
        o.deletedIssue = await state('issues-3', ns); o.windowAfter = await controls(await open(S.s.X)); await sleep(2200); await step(o, 'again', () => publish(S.s.X, 'issues-X-again', {issue: S.i1 || nameOf(I1)})); o.back = await state('issues-4', ns); return o;
    };
    P.formats = async () => {
        if (!isOMP) return 'OMP only';
        const o = {}; const {F, H, B, N} = S.s; await as(`${S.J.path}mg`); const [pdf, epub] = F.formats;
        o.noFormat = {db: formatsDb(N), whole: await list('formats-N')}; o.F0 = await state('formats-0', F.formats); await sleep(2200);
        await step(o, 'off', () => setAvailable(F, 'EPUB', false, 'formats-off')); o.F1 = await state('formats-1', F.formats); await sleep(2200);
        await step(o, 'on', () => setAvailable(F, 'EPUB', true, 'formats-on')); o.F2 = await state('formats-2', F.formats); await sleep(1200);
        await step(o, 'offAgain', () => setAvailable(F, 'EPUB', false, 'formats-off2')); o.F3 = await state('formats-3', F.formats); await sleep(2200);
        await step(o, 'unpublish', () => unpublish(F, 'formats-unpublish')); o.F4 = await state('formats-4', F.formats); await sleep(2200); // the format taken off before: is its deleted record still there?
        await step(o, 'republish', () => publish(F, 'formats-republish')); o.F5 = await state('formats-5', F.formats); void pdf; void epub;
        // a book never published: its format switched off and on while it is in the workflow
        await step(o, 'draftOff', () => setAvailable(H, 'EPUB', false, 'formats-draft-off')); o.H1 = await state('formats-6', H.formats); o.H1view = await view('formats-draft-view', S.J.path, `verb=GetRecord&metadataPrefix=oai_dc&identifier=${ident(H.formats[1])}`);
        // a published book's format deleted from the list
        await step(o, 'deleteFormat', async () => { const r = {}; const row = await formatRow(B, 'EPUB'); r.row = flat(await row.innerText(), 200); await row.locator('a.show_extras').click(); await sleep(500); const acts = page.locator(`tr#${await row.getAttribute('id')} + tr`); r.links = (await acts.getByRole('link').allInnerTexts()).map((t) => t.trim()); await snap('formats-row-open'); await acts.getByRole('link', {name: 'Delete', exact: true}).click(); const d = page.getByRole('dialog').last(); const ok = d.getByRole('button', {name: 'OK', exact: true}); await ok.waitFor({timeout: T}); r.question = flat(await d.innerText(), 300); r.at = now(); await ok.click(); await sleep(1500); await idle(page); await snap('formats-deleted'); return r; });
        o.B1 = await state('formats-7', B.formats); o.dbB = formatsDb(B); return o;
    };
    P.versions = async () => {
        const o = {}; const V = S.s.V; await as(`${S.J.path}mg`); const seen = new Set(nums(V));
        const allNow = async (name) => { if (isOMP) formatsDb(V).forEach((x) => seen.add(Number(x.split('|')[1]))); const r = await state(name, [...seen]); r.full = []; for (const n of seen) { const g = await get(`${name}-full-${n}`, S.J.path, n); r.full.push(g.error || g.recs[0]); } if (isOMP) r.db = formatsDb(V); if (isOJS) { const g = await read(`${name}-marcxml`, S.J.path, `verb=GetRecord&metadataPrefix=marcxml&identifier=${ident(V.id)}`); r.marc = {error: g.error, links: [...fs.readFileSync(outFile(`raw-${name}-marcxml.xml`), 'utf8').matchAll(/<subfield code="u">([^<]*)</g)].map((m) => m[1])}; } return r; };
        await step(o, 'publish1', () => publish(V, 'versions-1', {issue: S.i1 || nameOf(I1)})); o.v1 = await allNow('versions-1'); await sleep(2200);
        await step(o, 'make2', () => newVersion(V, `K2 V second ${S.J.path}`)); o.draft2 = await allNow('versions-draft2');
        await step(o, 'date2', async () => { const w = await open(V, ENTRY); const b = w.primaryColumn().locator('input[name="datePublished"]'); await b.fill('2026-11-05'); return pressSave(w); });
        if (!isOMP) await step(o, 'galley2', async () => { const {GalleyManager} = require(path.join(LINE, 'shared/playwright/pages/GalleysPages.js')); const G = new GalleyManager(page, wf()); await G.open(V.id); await G.deleteGalley('PDF'); return 'version 2 has no galley'; });
        await sleep(2200); o.from2 = now(); await step(o, 'publish2', () => publish(V, 'versions-2', {issue: S.i1 || nameOf(I1)})); o.v2 = await allNow('versions-2');
        const since = await read('versions-since2', S.J.path, `${LR}&from=${o.from2}`); o.since2 = since.error || since.recs.map(line);
        await sleep(2200); await step(o, 'make3', () => newVersion(V, `K2 V third ${S.J.path}`)); o.draft3 = await allNow('versions-draft3'); await sleep(2200);
        o.from3 = now(); await step(o, 'unpublish2', () => unpublish(V, 'versions-unpublish2', 2)); o.un2 = await allNow('versions-un2'); const s3 = await read('versions-since3', S.J.path, `${LR}&from=${o.from3}`); o.since3 = s3.error || s3.recs.map(line);
        await sleep(2200); await step(o, 'publish2again', () => publish(V, 'versions-2again', {issue: S.i1 || nameOf(I1), version: 2})); o.v2again = await allNow('versions-2again');
        if (isOMP) { // the other end: the copied format made unavailable on the draft version
            const U = S.s.U; const ob = o.U = {}; await step(ob, 'publish1', () => publish(U, 'versions-U1')); await step(ob, 'make2', () => newVersion(U, `K2 U second ${S.J.path}`)); await step(ob, 'off', () => setAvailable(U, 'EPUB', false, 'versions-U-off'));
            const ns = () => formatsDb(U).map((x) => Number(x.split('|')[1])); ob.draft = await state('versions-U-draft', ns()); ob.dbDraft = formatsDb(U); await step(ob, 'publish2', () => publish(U, 'versions-U2')); ob.v2 = await state('versions-U-2', ns()); ob.db = formatsDb(U); await sleep(1500); await step(ob, 'unpublish2', () => unpublish(U, 'versions-U-un2')); ob.un2 = await state('versions-U-un2', ns());
        }
        return o;
    };
    P.back = async () => {
        const o = {}; const R = S.s.R; await as(`${S.J.path}mg`); const w = wf(); await w.gotoEditorial(R.id); o.header = await w.headerButtonLabels().catch((e) => flat(e.message, 200)); await w.revealPublicationEntry('Title & Abstract'); o.stages = await w.stageLabels(); o.byStage = {};
        for (const st of o.stages) await step(o.byStage, st, async () => { await w.selectStage(st).catch(async () => { await w.menuLink(st).first().click(); }); await idle(page); await sleep(700); await snap(`back-${st.replace(/\W+/g, '')}`); return {actions: await w.actionButtonLabels().catch(() => []), text: flat(await w.actionItems().innerText().catch(() => null), 300)}; });
        await w.selectPage('Title & Abstract'); o.controls = await controls(w);
        const word = Object.entries(o.byStage).flatMap(([st, v]) => (v.actions || []).map((a) => [st, a])).find(([, a]) => /back|return|cancel/i.test(a)); // a control that sends the item back
        if (word) await step(o, 'sentBack', async () => { const {DecisionPage} = require(path.join(LINE, 'apps/ojs/playwright/pages/ReviewStagePages.js')); const d = new DecisionPage(page); await w.selectStage(word[0]); await w.actionButton(word[1]).click(); await d.expectOpen(word[1]); const done = await d.completeAll().then(() => 'recorded', () => 'refused'); await idle(page).catch(() => {}); await snap('back-sent'); return {word, done, dialog: flat(await page.getByRole('dialog').last().innerText().catch(() => null), 400)}; });
        o.after = await state('back-after', nums(R)); o.db = sql(app, `select status, stage_id from submissions where submission_id=${R.id}`); return o;
    };
    P.future = async () => {
        if (isOJS) return 'OMP and OPS only';
        const o = {}; const {S: F, Z} = S.s; await as(`${S.J.path}mg`); const setDate = async (it, d) => { const w = await open(it, ENTRY); await w.primaryColumn().locator('input[name="datePublished"]').fill(d); return pressSave(w); };
        await step(o, 'date', () => setDate(F, '2030-01-15')); await step(o, 'publish', () => publish(F, 'future-new')); o.never = await state('future-1', nums(F));
        await step(o, 'unpublishZ', () => unpublish(Z, 'future-Z-unpublished')); o.Zgone = await state('future-2', nums(Z)); await sleep(1500); await step(o, 'dateZ', () => setDate(Z, '2030-01-15')); await step(o, 'publishZ', () => publish(Z, 'future-Z-scheduled')); o.Zscheduled = await state('future-3', nums(Z)); return o;
    };
    P.gap = async () => {
        const o = {}; let G = S.s.G; const {DecisionPage} = require(path.join(LINE, 'apps/ojs/playwright/pages/ReviewStagePages.js'));
        if (isOPS) { // submitted on the wizard by the author
            await as(`${S.J.path}au`); const W = require(path.join(LINE, 'apps/ops/playwright/pages/SubmissionWizardPages.js')); await go(`/index.php/${S.J.path}/submission`); const title = `K2 Wizard ${S.J.path}`;
            await W.beginSubmission(page, {title}).catch(async () => { await go(`/index.php/${S.J.path}/submission`); await W.beginSubmission(page, {title, language: 'English'}); }); o.id = Number(new URL(page.url()).searchParams.get('id')); await snap('gap-wizard');
            await step(o, 'submit', async () => { const b = page.frameLocator('iframe[id*="abstract"]').locator('body'); if (await b.count()) { await b.first().click(); await b.first().pressSequentially('A wizard abstract.'); } await W.completeAndSubmitDraft(page, {galley: true}); return now(); }); o.db0 = sql(app, `select status, submission_progress, date_submitted, last_modified from submissions where submission_id=${o.id}`); G = {id: o.id, ctx: S.J.path, formats: []};
        } else o.db0 = sql(app, `select status, stage_id, date_submitted, last_modified from submissions where submission_id=${G.id}`);
        await as(`${S.J.path}mg`); await sleep(20_000);
        if (isOMP) await step(o, 'toProduction', async () => { const w = wf(); await w.gotoEditorial(G.id); await w.selectStage('Copyediting'); const d = new DecisionPage(page); await w.actionButton('Send To Production').click(); await d.expectOpen('Send To Production'); await d.completeAll(); await idle(page); return now(); });
        o.dbBefore = sql(app, `select status, stage_id, date_submitted, last_modified from submissions where submission_id=${G.id}`); await sleep(5000); o.fromAt = now(); await step(o, 'publish', () => publish(G, 'gap-published', {issue: S.i1 || nameOf(I1)}));
        o.after = await state('gap-1', nums(G)); const since = await read('gap-since', S.J.path, `${LR}&from=${o.fromAt}`); o.changedSince = since.error || since.recs.map(line); return o;
    };
    P.doiver = async () => {
        const o = {}; await as(`${S.J.path}mg`); const tab = async () => { await go(`/index.php/${S.J.path}/management/settings/distribution`); await page.getByRole('tab', {name: 'DOIs', exact: true}).first().click(); await idle(page); await sleep(600); };
        await tab(); o.tab = flat(await page.locator('main').innerText(), 2500); o.radios = await page.locator('input[name="doiVersioning"]').evaluateAll((e) => e.map((x) => [x.closest('label').innerText.trim(), x.checked])); await snap('doiver-fresh'); if (!isOPS) return o;
        for (const [k, key, re] of [['yes', 'E', /^Yes, assign a unique DOI/], ['no', 'L', /^No, all versions/]]) {
            const r = o[k] = {}; const it = S.s[key]; await tab(); const f = page.locator('form').filter({has: page.locator('input[name="doiPrefix"]')}).first(); await f.locator('input[name="doiPrefix"]').fill('10.9876'); await page.getByRole('radio', {name: re}).check(); const w = page.waitForResponse((x) => /\/api\/v1\/contexts\/\d+/.test(x.url()) && x.request().method() !== 'GET', {timeout: 15_000}).catch(() => null); await f.getByRole('button', {name: 'Save', exact: true}).first().click(); const a = await w; r.saved = a && a.status(); await idle(page); await snap(`doiver-${k}`);
            const rec = async (n) => { const p = await read(`doiver-${k}-${n}`, S.J.path, LR); const m = p.recs.filter((x) => x.n === it.id); return {records: m.length, ident: m.map((x) => x.ident), rel: m.map((x) => x.rel), title: m.map((x) => x.title)}; };
            await step(r, 'publish1', () => publish(it, `doiver-${k}-1`)); r.v1 = await rec('1'); await step(r, 'make2', () => newVersion(it, `K2 ${key} second ${S.J.path}`)); await step(r, 'publish2', () => publish(it, `doiver-${k}-2`)); r.v2 = await rec('2');
        }
        return o;
    };
    P.roles = async () => {
        const o = {visitor: await list('roles-visitor')}; for (const u of [...(isOPS ? [] : ['ed']), 'mg', 'se', 'au', 'rd']) { await as(S.J.path + u); const p = await read(`roles-${u}`, S.J.path, LR, {client: page.request}); const l = p.recs.map(line); o[u] = {same: JSON.stringify(l) === JSON.stringify(o.visitor), count: l.length, deleted: p.recs.filter((r) => r.deleted).length}; }
        await signIn(page, 'admin', {contextPath: 'index'}); const p = await read('roles-admin', S.J.path, LR, {client: page.request}); o.admin = {same: JSON.stringify(p.recs.map(line)) === JSON.stringify(o.visitor), count: p.recs.length}; return o;
    };
    P.hosted = async () => {
        const o = {}; const m = tag('u19vk2h'); const r = await app.api.createContext({tag: m, context: {name: `K2 Three ${m}`, acronym: 'KHOS'}, users: people(m), ...SEC}); const M = {path: r.path || m, id: r.contextId}; const it = await createSub('M1', {...PROD, published: true, ...one}, M); const n = nums(it)[0];
        const {HostedContextEditWindow} = require(path.join(LINE, 'shared/playwright/pages/OaiPages.js')); const {HostedJournalsPage} = require(path.join(LINE, 'shared/playwright/pages/HostedJournalsPages.js'));
        const site = async (name) => { const parts = await walk(`hosted-${name}`, null, LI); const all = parts.flatMap((p) => p.recs); const s = await read(`hosted-${name}-set`, null, `${LI}&set=${M.path}`); const g = await get(`hosted-${name}-get`, null, n); return {list: all.filter((x) => x.sets.some((y) => y.split(':')[0] === M.path)).map((x) => `${line(x)} pos ${all.indexOf(x)}/${all.length}`), set: s.error || s.recs.map(line), get: g.error || line(g.recs[0])}; };
        o.before = await site('0'); await signIn(page, 'admin', {contextPath: 'index'}); const win = new HostedContextEditWindow(page, {hostedLabel: WORDS.hosted, ...WORDS});
        const box = async (want) => { await win.open(M.path); const label = await win.publicBoxLabel(); await win.publicBox.setChecked(want); await win.countrySelect.selectOption('CA'); await snap(`hosted-${want ? 'on' : 'off'}`); const at = now(); const a = await win.save(); await idle(page).catch(() => {}); return {label, at, status: a.status()}; };
        await sleep(2200); await step(o, 'off', () => box(false)); o.closed = await site('1'); await sleep(2200); await step(o, 'on', () => box(true)); o.open = await site('2'); await sleep(2200);
        await step(o, 'remove', async () => { const h = new HostedJournalsPage(page, WORDS); await h.goto(); const d = await h.openRemove(M.path); await snap('hosted-remove'); const at = now(); const a = await h.confirmRemove(d); await snap('hosted-removed'); return {at, status: a.status()}; }); o.removed = await site('3'); return o;
    };
    P.removal = async () => { // Side effects: which journal "Remove" fails on: a published article without a galley, one with
        const o = {}; const {HostedJournalsPage} = require(path.join(LINE, 'shared/playwright/pages/HostedJournalsPages.js'));
        for (const [k, extra] of [['bare', {}], ['withFile', one]]) {
            const m = tag('u19vk2r'); const r = await app.api.createContext({tag: m, context: {name: `K2 Rem ${k} ${m}`, acronym: 'KREM'}, users: people(m), ...SEC}); const M = {path: r.path || m, id: r.contextId}; const n = nums(await createSub(`RM${k}`, {...PROD, published: true, ...extra}, M))[0];
            const x = {path: M.path, id: M.id, n}; o[k] = x; const st = async (nm) => { const g = n ? await get(`removal-${k}-${nm}`, null, n) : {error: 'no record'}; const h = await (await pwRequest.newContext()).get(`${app.baseURL}/index.php/${M.path}`); return {get: g.error || line(g.recs[0]), home: h.status(), row: sql(app, `select count(*) from ${app.contextTables.table} where ${app.contextTables.id}=${M.id}`), groups: sql(app, `select count(*) from user_groups where context_id=${M.id}`)}; };
            x.before = await st('before'); await signIn(page, 'admin', {contextPath: 'index'}); const h = new HostedJournalsPage(page, WORDS); await h.goto(); await h.openRemove(M.path); const w = page.waitForResponse((q) => /delete-context/.test(q.url()), {timeout: 30_000}); await page.getByRole('dialog', {name: 'Confirm', exact: true}).getByRole('button', {name: 'OK', exact: true}).click(); x.status = (await w).status(); await sleep(3000); await snap(`removal-${k}-after`);
            await h.goto(); await sleep(1500); x.stillListed = await page.locator('tr.gridRow').filter({hasText: M.path}).count(); await snap(`removal-${k}-reloaded`); x.after = await st('after');
        }
        return o;
    };
    P.order = async () => {
        const o = {}; const own = await read('order-own', S.J.path, LI); o.own = own.recs.map((r) => (r.deleted ? `D${r.n}` : r.n)).join(' '); const sorted = (a) => a.every((x, i) => !i || a[i - 1] <= x); o.ownAscending = sorted(own.recs.map((r) => r.n));
        const parts = await walk('order-site', null, LI); const all = parts.flatMap((p) => p.recs); const path0 = (r) => (r.sets[0] || '').split(':')[0]; const live = all.filter((r) => !r.deleted); const dead = all.filter((r) => r.deleted);
        const ids = Object.fromEntries(sql(app, `select path, ${app.contextTables.id} from ${app.contextTables.table}`).split('\n').map((x) => x.split('|'))); const blocks = []; for (const r of live) { const b = blocks[blocks.length - 1]; if (b && b.path === path0(r)) b.ns.push(r.n); else blocks.push({path: path0(r), ns: [r.n]}); }
        o.site = {parts: parts.map((p) => p.recs.length), total: all.length, live: live.length, deleted: dead.length, firstDeletedAt: all.findIndex((r) => r.deleted), blocks: blocks.length, contexts: new Set(live.map(path0)).size, contextIdsAscending: sorted(blocks.map((b) => Number(ids[b.path]))), eachBlockAscending: blocks.every((b) => sorted(b.ns)), deletedContexts: [...new Set(dead.map(path0))], deletedAscending: sorted(dead.map((r) => r.n))}; o.duplicates = all.length - new Set(all.map((r) => r.id)).size; return o;
    };
    P.bulk = async () => {
        if (fs.existsSync(bulkFile)) return {kept: JSON.parse(fs.readFileSync(bulkFile, 'utf8'))};
        const b = tag('u19vk2b'); const secs = Array.from({length: 104}, (_, i) => i); const r = await app.api.createContext({tag: b, context: {name: `K2 Bulk ${b}`, acronym: 'KBUL'}, users: people(b), ...(isOMP ? {series: secs.map((i) => ({path: `s${i}`, title: `Series ${i}`}))} : {sections: secs.map((i) => ({abbrev: `S${i}`, title: `Section ${i}`, ...(isOPS ? {path: `s${i}`} : {})}))}), ...(isOJS ? {issues: [{...I1, published: true}]} : {})});
        const B = {path: r.path || b, id: r.contextId}; const want = isOMP ? 51 : 505; const jobs = Array.from({length: want}, (_, i) => i); let failed = 0; let why;
        const worker = async () => { while (jobs.length) { const i = jobs.shift(); try { await app.api.createSubmission({context: B.path, submitter: `${B.path}au`, tag: `${b}p${i}`, title: `K2 Bulk ${i}`, published: true, ...(isOMP ? {publicationFormats: Array.from({length: 10}, (_x, k) => ({name: `F${k}`}))} : {section: 'S0'}), ...inIssue(I1)}); } catch (e) { failed++; why = flat(e.message, 300); } } };
        await Promise.all([worker(), worker(), worker()]); B.failed = failed; B.why = why; fs.writeFileSync(bulkFile, JSON.stringify(B)); return B;
    };
    const pages = async (name, start, base = app, p = page) => { // the browser's "Resume", pressed until none is left
        const out = []; await p.goto(start, {waitUntil: 'load'}); await sleep(800);
        for (let i = 0; i < 9; i++) {
            const body = await p.locator('body').innerText(); const link = p.getByRole('link', {name: 'Resume', exact: true}); const x = {at: p.url().replace(base.baseURL, ''), records: (body.match(/OAI Record:/g) || []).length, headers: (body.match(/OAI Record Header/g) || []).length, sets: (body.match(/setSpec/g) || []).length, more: /There are more results\./.test(body), resume: await link.count(), refused: (body.match(/The requested resumptionToken is invalid or has expired/) || [])[0]};
            const s = await screen(p); record(`k2-${name}-${i}`, {...x, screen: s}); if (x.refused || !x.resume) await shot(p, `k2-${name}-${i}`); out.push(x); if (i === 0 && x.resume) await loc(p, 'OAI browser view: "Resume"', link); if (!x.resume || x.refused) break;
            const w = p.waitForNavigation({timeout: 60_000}).catch(() => null); await link.first().click(); await w; await sleep(1000);
        }
        return out;
    };
    const brief = (parts) => parts.map((p) => ({records: p.recs.length, sets: p.sets, error: p.error, answered: p.at, token: p.token && {...p.token, value: p.token.value ? 'given' : 'empty'}}));
    P.paging = async () => {
        const B = JSON.parse(fs.readFileSync(bulkFile, 'utf8')); const o = {B};
        for (const [k, qs] of [['ListRecords', LR], ['ListIdentifiers', LI], ['ListSets', 'verb=ListSets']]) { const parts = await walk(`paging-${k}`, B.path, qs); o[k] = brief(parts); const ids = parts.flatMap((p) => p.recs.map((r) => r.id)); o[`${k}Distinct`] = new Set(ids).size; }
        o.siteRecords = brief(await walk('paging-site', null, LR)); o.siteSets = brief(await walk('paging-site-sets', null, 'verb=ListSets')); const short = await read('paging-short', S.J.path, LR); o.short = {records: short.recs.length, token: short.token || null}; o.shortView = /There are more results/.test(await view('paging-short-view', S.J.path, LR));
        const first = await read('paging-reuse', B.path, LR); const t = first.token.value; const use = async (n, ctx, qs) => { const p = await read(`paging-${n}`, ctx, qs); return p.error || `${p.recs.length} records from ${p.recs[0].n}`; }; const tq = `verb=ListRecords&resumptionToken=${t}`;
        o.token = {once: await use('once', B.path, tq), twice: await use('twice', B.path, tq), withPrefix: await use('withprefix', B.path, `${tq}&metadataPrefix=oai_dc`), withSet: await use('withset', B.path, `${tq}&set=${B.path}`), unknown: await use('unknown', B.path, 'verb=ListRecords&resumptionToken=abc'), unknownSets: await use('unknownsets', B.path, 'verb=ListSets&resumptionToken=abc'), empty: await use('empty', B.path, 'verb=ListRecords&resumptionToken='), otherVerb: await use('otherverb', B.path, `verb=ListIdentifiers&resumptionToken=${t}`)};
        o.token.lives = sql(app, `select expire - extract(epoch from now())::int from oai_resumption_tokens where token='${t}'`); sql(app, `update oai_resumption_tokens set expire = extract(epoch from now())::int + 6 where token='${t}'`); o.token.beforeEnd = await use('beforeend', B.path, tq); await sleep(8000); o.token.expired = await use('expired', B.path, tq); // the script's own token given six seconds to live
        o.browse = {records: await pages('paging-records', oaiUrl(B.path, LR)), identifiers: await pages('paging-identifiers', oaiUrl(B.path, LI)), sets: await pages('paging-sets', oaiUrl(B.path, 'verb=ListSets'))}; return o;
    };
    P.own = async () => {
        const o = {}; const own = await ownServer(app, {config: [['oai', 'oai_max_records', '3']]}); const v = await launch(own.app, {record: false});
        try { const u = (qs) => oaiUrl(S.J.path, qs, own.app.baseURL); for (const [k, qs] of [['records', LR], ['identifiers', LI], ['sets', 'verb=ListSets'], ['siteSets', null]]) o[k] = await pages(`own-${k}`, qs ? u(qs) : oaiUrl(null, 'verb=ListSets', own.app.baseURL), own.app, v.page); } finally { await v.close(); own.close(); }
        return o;
    };

    for (const p of PARTS) {
        if (p !== 'seed' && !S.s) { log('no seed for this PROBE_RUN'); return; }
        const b = await launch(app); page = b.page; close = b.close;
        try { fact(p, await P[p]()); } catch (e) { log(`part ${p} FAILED:`, flat(e.message, 600)); record('k2-facts', {[`died-${p}`]: flat(e.stack, 1200)}, {merge: true}); await snap(`died-${p}`).catch(() => {}); }
        save(); await close();
    }
    void note;
});
