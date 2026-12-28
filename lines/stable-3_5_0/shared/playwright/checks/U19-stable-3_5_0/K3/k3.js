// U19 on stable-3_5_0, claim check, chunk K3: sets, dates, refusals, one record by its identifier.
// Spec: lines/stable-3_5_0/docs/specs/U19-oai-pmh.md, "Errors", Rules 7, 8, 9, 14, 15, Settings bullet 11, Cross-feature
// "Sections"; register A3, A17, A19, A21, A28, OMP6, retired A2, A16, A20, OMP3, OMP9, OPS1; notes td6, td17 (its error lines).
// Records only; the reader judges.
//
// Run twice per app (PROBE_RUN=s1, then s2), one app per process, under the slot's lock:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U19-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U19-stable-3_5_0/K3/k3.js
// PART= a comma list (default all, in this order). State in outFile('k3-state.json') of the run, so a later part runs
// alone after `seed` of the same PROBE_RUN; facts in k3-facts-<run>-<app>.json, raw answers in raw-<name>-<run>-<app>.xml.
//   seed    context J (one language), C (a second context), B (English and French); {OJS} N and O (the "jats" refusals)
//   type    J's manager: "Abbreviation" of every section typed on screen ({OMP}: a series' "Prefix"), read back, left unsaved
//   unpub   items unpublished on the workflow screen; the section "Gone" emptied and deleted; "Changed" given another name
//   sets    ListSets, `set` for every set, headers, GetRecord, the site-wide address, the browser view's links
//   order   "Order" on the Sections tab reversed: which of two sections with one set name answers; "Inactive" ticked
//   dates   from / until: the exact second, whole days, impossible dates, wrong shapes, with a set, site-wide
//   errors  one request per line of the table "Errors" and the next one after it; arguments given twice
//   one     GetRecord / ListMetadataFormats by identifier (td6), deleted, another context's, not published
//   jats    {OJS} the two `jats` refusals
//   nojats  {OJS} a context of its own with "JATS Template Plugin" off: the "JATS XML not available" refusal
//   langs   B: names per language, a deleted record made while the screens are in English, read in French
//   french  after langs, on B: an item unpublished while the manager's screens are in French, read in both languages
//   again   {OMP} after french: B's two books in no series published again, the series' deleted record left: the press's place
//   type11  "Identify items published in this section as a(n)" typed, the record read
//   back    the unpublished item of the deleted section published again: the set is gone
//   rename  {OMP, controls} the context renamed on "Masthead" after its deleted records were made
//   roles   the Sections tab for one account per permission level; ListSets signed in as each
// The one SQL write: dates put on scratch rows (items dated 2026-03-01…03, a deleted record of 2026-03-02 23:59:59) and the
// abbreviation rows of the scratch section "Bare Notes" removed (a section from an older version). No other script is needed.
const fs = require('fs');
const path = require('path');
const {request: pwRequest} = require('@playwright/test');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, outFile, serverLog} = require('../../../probe');

const ALL = ['seed', 'type', 'unpub', 'sets', 'order', 'dates', 'errors', 'one', 'jats', 'nojats', 'langs', 'french', 'again', 'type11', 'back', 'rename', 'roles'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const LINE = path.resolve(__dirname, '../../../../..');
const T0 = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 800) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const unesc = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&');
const enc = encodeURIComponent;
const CHARS = "Ab9-_.!~*'()&/,:#ñ x";

function parse(x) {
    const out = {errors: [...x.matchAll(/<error code="([^"]*)">([\s\S]*?)<\/error>/g)].map((m) => `${m[1]}: ${unesc(m[2])}`)};
    out.request = flat((x.match(/<request([^>]*)>/) || [])[1]);
    out.sets = [...x.matchAll(/<set>\s*<setSpec>([^<]*)<\/setSpec>\s*<setName>([^<]*)<\/setName>/g)].map((m) => [unesc(m[1]), unesc(m[2])]);
    out.headers = [...x.matchAll(/<header( status="deleted")?>([\s\S]*?)<\/header>(\s*<metadata>)?/g)].map((m) => ({
        id: (m[2].match(/<identifier>([^<]*)</) || [])[1], stamp: (m[2].match(/<datestamp>([^<]*)</) || [])[1],
        sets: [...m[2].matchAll(/<setSpec>([^<]*)</g)].map((s) => unesc(s[1])), deleted: !!m[1], md: !!m[3]}));
    out.formats = [...x.matchAll(/<metadataPrefix>([^<]*)</g)].map((m) => m[1]);
    const t = x.match(/<resumptionToken([^>]*?)(?:\/>|>([^<]*)<\/resumptionToken>)/); out.token = t ? t[2] || '' : null;
    return out;
}

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const {WorkflowPage} = require(path.join(LINE, 'shared/playwright/pages/WorkflowPage.js'));
    const {SectionsTab, SectionWindow} = require(path.join(LINE, 'shared/playwright/pages/SectionsPages.js'));
    const stateFile = outFile('k3-state.json');
    const S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
    const save = () => fs.writeFileSync(stateFile, JSON.stringify(S, null, 1));
    const log = (...a) => console.log(`[k3 ${app.name} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
    const fact = (k, v) => { record('k3-facts', {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 900)); };
    const J = (ctx, l) => `${app.baseURL}/index.php/${ctx}${l ? `/${l}` : ''}/oai`;
    const SITE = () => J('index', 'en');
    const bad = [];
    let page; let close; let V; let closeV;

    // ---- a harvester's request: signed out, a fresh client each time
    const keyOf = (id) => { const n = String(id).replace(/^.*\//, ''); return S.keys[n] || n; };
    const raw = async (name, url, {hdr = true} = {}) => {
        const rc = await pwRequest.newContext();
        try {
            const r = await rc.get(url, {failOnStatusCode: false, timeout: 60_000}); const body = await r.text();
            fs.writeFileSync(outFile(`raw-${name}.xml`), body);
            const p = parse(body); const o = {status: r.status()};
            if (r.status() !== 200) { bad.push({name, url: url.replace(app.baseURL, ''), status: r.status(), body: flat(body, 300)}); o.body = flat(body, 300); }
            if (p.errors.length) { o.error = p.errors.length === 1 ? p.errors[0] : p.errors; o.request = p.request; }
            if (p.sets.length) o.sets = p.sets;
            if (hdr && p.headers.length) o.list = p.headers.map((h) => `${h.deleted ? 'D ' : ''}${keyOf(h.id)} ${h.stamp} [${h.sets.join(' | ')}]${h.md ? ' md' : ''}`);
            if (!hdr && p.headers.length) o.keys = p.headers.map((h) => `${h.deleted ? 'D:' : ''}${keyOf(h.id)}`).join(' ');
            if (p.formats.length) o.formats = p.formats.sort().join(' ');
            if (p.token) o.token = p.token;
            if (!p.errors.length && !p.sets.length && !p.headers.length && !p.formats.length) o.nothing = flat(body, 300);
            return o;
        } catch (e) { return {err: flat(e.message, 200)}; } finally { await rc.dispose(); }
    };
    const li = (name, base, qs = '', o) => raw(name, `${base}?verb=ListIdentifiers&metadataPrefix=oai_dc${qs}`, o);
    const lr = (name, base, qs = '', o) => raw(name, `${base}?verb=ListRecords&metadataPrefix=oai_dc${qs}`, o);
    const siteSets = async (name, prefixes) => { // every part of the site-wide ListSets, mine kept
        let r = await raw(name, `${SITE()}?verb=ListSets`); const all = [...(r.sets || [])]; let g = 0;
        while (r.token && g++ < 20) { r = await raw(`${name}-${g}`, `${SITE()}?verb=ListSets&resumptionToken=${r.token}`); all.push(...(r.sets || [])); }
        return {parts: g + 1, total: all.length, mine: all.filter(([s]) => prefixes.some((p) => s === p || s.startsWith(`${p}:`)))};
    };
    const ident = (n, tail = '') => `oai:${S.repo}:${isOJS ? 'article' : isOPS ? 'preprint' : 'publicationFormat'}/${n}${tail}`;
    const num = (k) => S.s[k].n;
    // the same answer in a signed-out browser
    const view = async (name, url, {full = true} = {}) => {
        await V.goto(url, {waitUntil: 'load'}).catch(() => {}); await sleep(400);
        const text = await V.locator('body').innerText().catch((e) => flat(e.message));
        if (full) { const s = await screen(V); record(`k3-view-${name}`, s); await shot(V, `k3-view-${name}`); }
        return flat(text, 1500);
    };

    // ---- screens
    const snap = async (name, {png = true, extra = {}} = {}) => { const s = await screen(page); record(`k3-${name}`, {...s, ...extra}); if (png) await shot(page, `k3-${name}`); return s; };
    const as = async (u, ctx = S.J) => { await signIn(page, u, {contextPath: ctx}); await idle(page).catch(() => {}); };
    const tab = (ctx = S.J, locale = '') => new SectionsTab(page, ctx, isOMP ? {tab: 'Series', addLabel: 'Add Series', locale} : {locale});
    const wf = (ctx) => new WorkflowPage(page, ctx, isOPS ? {labels: {publicationGroup: 'Preprint', publicationHeading: 'Preprint'}} : {});
    const SECPAGE = isOJS ? 'Issue' : isOMP ? 'Catalog Entry' : 'Preprint entry';
    const openItem = async (ctx, k, label) => { const w = wf(ctx); await w.gotoEditorial(S.s[k].id); await w.revealPublicationEntry('Title & Abstract'); await w.selectPage(label); await idle(page); await sleep(500); return w; };
    const unpublish = async (ctx, k) => { const w = await openItem(ctx, k, 'Title & Abstract'); await w.unpublish(isOPS ? 'Unpost' : 'Unpublish'); await idle(page); const s = await snap(`unpub-${k}`, {png: false}); return {controls: (await w.controlsRight().getByRole('button').allInnerTexts()).map((x) => flat(x)), notices: s.notices}; };
    const moveTo = async (ctx, k, title) => {
        const w = await openItem(ctx, k, SECPAGE); const sel = w.primaryColumn().locator(`select[name="${isOMP ? 'seriesId' : 'sectionId'}"]`).first(); await sel.waitFor({timeout: T});
        const o = {from: flat(await sel.locator('option:checked').innerText()), options: (await sel.locator('option').allInnerTexts()).map((x) => flat(x))};
        await sel.selectOption({label: isOMP ? o.options.find((x) => x.endsWith(title)) || title : title});
        const wrote = page.waitForResponse((r) => r.request().method() !== 'GET' && /\/submissions\/\d+\/publications\/\d+$/.test(new URL(r.url()).pathname), {timeout: 15_000}).catch(() => null);
        await w.primaryColumn().getByRole('button', {name: 'Save', exact: true}).click(); const r = await wrote; await idle(page); await sleep(300); o.status = r ? r.status() : 'nothing sent';
        await snap(`move-${k}`, {png: false}); return o;
    };
    const PUBLISH = isOJS ? /^(Schedule For Publication|Publish)$/ : isOMP ? /^Publish$/ : /^Post$/;
    const publish = async (ctx, k) => {
        const o = {}; const w = await openItem(ctx, k, 'Title & Abstract'); const b = w.controlsRight().getByRole('button', {name: PUBLISH}).first(); await b.waitFor({timeout: T}); o.button = flat(await b.innerText()); await b.click();
        const win = w.publishWindow(); await win.locator('.pkpWorkflow__publishModal').waitFor({state: 'visible', timeout: T}); await idle(page); await sleep(400);
        const answered = page.waitForResponse((r) => /\/publications\/\d+\/publish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null);
        await win.locator('.pkpWorkflow__publishModal').getByRole('button', {name: PUBLISH}).last().click(); const r = await answered; o.status = r ? r.status() : null; await win.waitFor({state: 'detached', timeout: T}).catch(() => {}); await idle(page); return o;
    };
    // one window of the Sections (Series) tab: values typed, saved, read back in the reopened window and after a reload
    const edit = async (ctx, title, values, name, {reload = false, locale = '', then} = {}) => {
        const t = tab(ctx, locale); await t.goto(); let w = await t.openEdit(title); const o = {before: {}};
        for (const [k, v] of Object.entries(values)) { o.before[k] = await w.box(k).inputValue(); if (/\[fr_CA\]$/.test(k)) await w.box(k.replace('fr_CA', 'en')).click(); await w.type(k, v); }
        await snap(`edit-${name}`, {png: false}); const r = await w.saveAndClose(); const s = await screen(page); record(`k3-saved-${name}`, s); o.status = r.status(); o.notices = s.notices;
        const heading = then || values['title[en]'] || title; w = await t.openEdit(heading); o.after = {}; for (const k of Object.keys(values)) o.after[k] = await w.box(k).inputValue(); await w.cancel();
        if (reload) { await t.reload(); w = await t.openEdit(heading); o.reloaded = {}; for (const k of Object.keys(values)) o.reloaded[k] = await w.box(k).inputValue(); await w.cancel(); }
        return o;
    };
    const secRows = (ctx) => sql(app, isOMP ? `select s.series_id, s.path, s.is_inactive, s.seq, (select setting_value from series_settings x where x.series_id=s.series_id and setting_name='title' and locale='en') from series s join presses p on p.press_id=s.press_id where p.path='${ctx}' order by s.seq, s.series_id`
        : `select s.section_id, (select string_agg(locale||'='||setting_value, ',' order by locale) from section_settings x where x.section_id=s.section_id and setting_name='abbrev'), s.is_inactive, s.seq, (select setting_value from section_settings x where x.section_id=s.section_id and setting_name='title' and locale='en') from sections s join ${isOJS ? 'journals' : 'servers'} j on j.${isOJS ? 'journal' : 'server'}_id=s.${isOJS ? 'journal' : 'server'}_id where j.path='${ctx}' order by s.seq, s.section_id`).split('\n').filter(Boolean);
    const secId = (ctx, title) => { const r = secRows(ctx).map((x) => x.split('|')).find((x) => x[4] === title); return r ? r[0] : null; };
    const sub = async (ctx, k, spec) => {
        const x = await app.api.createSubmission({tag: `${ctx}${k.toLowerCase()}`.slice(0, 40), context: ctx, submitter: `${ctx}au`, title: `K3 ${k} ${ctx}`, ...(isOMP ? {publicationFormats: [{name: 'PDF'}]} : {}), published: true, ...spec});
        const f = (x.publicationFormats || []).map((y) => y.id); S.s[k] = {id: x.submissionId, pub: x.publicationId, n: isOMP ? f[0] : x.submissionId, ctx}; S.keys[S.s[k].n] = k; save();
    };
    const people = (k, more) => [{username: `${k}mg`, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'}, {username: `${k}au`, roles: ['author'], givenName: 'Ann', familyName: 'Author'},
        ...(more ? [{username: `${k}se`, roles: ['sectionEditor'], givenName: 'Sam', familyName: 'Section'}, {username: `${k}rd`, roles: ['reader'], givenName: 'Rob', familyName: 'Reader'}, ...(isOPS ? [] : [{username: `${k}ed`, roles: ['editor'], givenName: 'Eve', familyName: 'Editor'}])] : [])];
    const V1 = {volume: 1, number: 1, year: 2026}; const V2 = {volume: 2, number: 1, year: 2026};
    const iss = isOJS ? {issues: [{...V1, published: true}, {...V2, published: true}]} : {};
    const inV1 = isOJS ? {issue: V1} : {};
    const sec = (a) => (isOMP ? {series: a.toLowerCase()} : {section: a});

    const P = {};
    // ===================================================================== seed
    P.seed = async () => {
        if (S.done) return 'seeded before';
        S.J = tag('u19vk3'); S.C = `${S.J}c`; S.B = `${S.J}b`; S.s = {}; S.keys = {}; S.seedStart = new Date().toISOString(); save();
        const mk = (k, spec) => app.api.createContext({tag: k, users: people(k, k === S.J), ...iss, ...spec});
        const name = (w, k) => `K3 ${w} ${k}`;
        await mk(S.J, {context: {name: name('First', S.J), acronym: 'KTH', country: 'CA'}, ...(isOMP
            ? {series: [{path: 'art', title: 'Series One'}, {path: 'pfx', title: 'Tide Series'}, {path: 'gon', title: 'Gone Notes'}, {path: 'chg', title: 'Changed Notes'}, {path: 'ina', title: 'Inactive Notes'}, {path: 'dat', title: 'Dated Notes'}, {path: 'a.b_c-d', title: 'Signs Notes'}]}
            : {sections: [['ART', 'Articles'], ['É D', 'Études Diverses'], ['ZRO', 'Zero Notes'], ['PLS', 'Plus Notes'], ['ATS', 'At Notes'], ['NON', 'Bare Notes'], ['GON', 'Gone Notes'], ['CHG', 'Changed Notes'], ['COL', 'Collide Notes'], ['TWN', 'Twin Notes'], ['INA', 'Inactive Notes'], ['CHR', 'Signs Notes'], ['CYR', 'Cyrillic Notes'], ['DAT', 'Dated Notes']].map(([abbrev, title]) => ({abbrev, title}))})});
        await mk(S.C, {context: {name: name('Second', S.C)}});
        await mk(S.B, {context: {name: {en: `K3 Both ${S.B}`, fr_CA: `K3 Deux ${S.B}`}, supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}, ...(isOMP
            ? {series: [{path: 'art', title: {en: 'Series One', fr_CA: 'Série un'}}]}
            : {sections: [{abbrev: 'ART', title: 'Articles'}, {abbrev: 'DEU', title: {en: 'Two Names', fr_CA: 'Deux noms'}}, {abbrev: 'ZB', title: 'Zero Bi'}, {abbrev: 'PB', title: 'Plus Bi'}, {abbrev: 'ENO', title: 'English Only'}, {abbrev: 'ZZ', title: 'Zero Both'}, {abbrev: 'QE', title: 'Zero French'}]})});
        const id = await (await pwRequest.newContext()).get(`${J(S.J)}?verb=Identify`); S.repo = ((await id.text()).match(/<repositoryIdentifier>([^<]*)</) || [])[1];
        const two = isOMP ? [['a1', 'art'], ['a2', 'art'], ['x1', 'pfx'], ['g1', 'gon'], ['h1', 'chg'], ['h2', 'chg'], ['i1', 'ina'], ['r1', 'a.b_c-d']]
            : [['a1', 'ART'], ['a2', 'ART'], ['e1', 'É D'], ['z1', 'ZRO'], ['z2', 'ZRO'], ['p1', 'PLS'], ['p2', 'PLS'], ['s1', 'ATS'], ['n1', 'NON'], ['n2', 'NON'], ['g1', 'GON'], ['h1', 'CHG'], ['h2', 'CHG'], ['c1', 'COL'], ['t1', 'TWN'], ['t2', 'TWN'], ['i1', 'INA'], ['r1', 'CHR'], ['y1', 'CYR']];
        for (const [k, a] of two) await sub(S.J, k, {...sec(a), ...inV1});
        if (isOMP) { await sub(S.J, 'o1', {}); await sub(S.J, 'o2', {}); }
        for (const k of ['d1', 'd2', 'd3', 'd4', 'dd']) await sub(S.J, k, {...sec('DAT'), ...(isOJS ? {issue: V2} : {})});
        await sub(S.J, 'w0', {...sec('ART'), published: false});
        await sub(S.C, 'c0', inV1); await sub(S.C, 'cu', inV1);
        for (const [k, a] of isOMP ? [['b1', 'art'], ['b2', 'art'], ['b3', null], ['b4', null]] : [['b1', 'DEU'], ['b2', 'DEU'], ['bz', 'ZB'], ['bp', 'PB'], ['bq', 'PB'], ['be', 'ENO'], ['bo', 'ZZ'], ['bf', 'QE']]) await sub(S.B, k, {...(a ? sec(a) : {}), ...inV1});
        if (isOJS) {
            S.N = `${S.J}n`; S.O = `${S.J}o`;
            await mk(S.N, {context: {name: name('Subscription', S.N)}, publishingMode: 'subscription', plugins: {oaimetadataformatplugin_jats: {enabled: true}}});
            await mk(S.O, {context: {name: name('No JATS', S.O)}, plugins: {oaimetadataformatplugin_jats: {enabled: true}}});
            await sub(S.N, 'q1', inV1); await sub(S.O, 'q2', inV1);
        }
        S.done = true; save(); return {J: S.J, s: S.s, repo: S.repo, sections: secRows(S.J), before: await raw('seed-listsets', `${J(S.J)}?verb=ListSets`)};
    };
    // ===================================================================== type
    P.type = async () => {
        const o = {}; await as(`${S.J}mg`); const t = tab(); await t.goto(); await snap('tab');
        await loc(page, 'Settings › Sections (Series): a row\'s arrow', t.arrow(isOMP ? 'Series One' : 'Articles'));
        const w = await t.openEdit(isOMP ? 'Series One' : 'Articles'); await snap('window'); o.window = {labels: (await w.form().locator('label:visible').allInnerTexts()).map((x) => flat(x, 140)), boxes: await w.form().locator('input[name], textarea[name], select[name]').evaluateAll((e) => e.filter((x) => x.type !== 'hidden').map((x) => x.name))};
        const first = isOMP ? 'prefix[en]' : 'abbrev[en]'; await loc(page, 'Section window: "Abbreviation" (Series: "Prefix")', w.box(first));
        // left changed and unsaved: the window's arrow, "OK" to its question; then "Cancel"
        await w.type(first, 'UNSAVED'); await w.box('title[en]').click(); o.leaveByArrow = await w.closeByX('accept').catch((e) => flat(e.message, 200));
        const w2 = await t.openEdit(isOMP ? 'Series One' : 'Articles'); o.afterArrow = await w2.box(first).inputValue(); await w2.type(first, 'UNSAVED'); await w2.cancel(); const w3 = await t.openEdit(isOMP ? 'Series One' : 'Articles'); o.afterCancel = await w3.box(first).inputValue(); await w3.cancel();
        o.listAfterUnsaved = (await raw('type-unsaved', `${J(S.J)}?verb=ListSets`)).sets;
        if (isOMP) {
            o.prefix = await edit(S.J, 'Tide Series', {'prefix[en]': 'The'}, 'prefix', {reload: true, then: 'The Tide Series'});
            const add = await t.openAdd(); await add.type('title[en]', 'Same Path'); await add.type('path', 'art'); const r = await add.save().catch(() => null); await sleep(800); await snap('series-same-path'); o.samePath = {status: r && r.status(), open: await add.form().isVisible(), said: flat(await add.form().innerText(), 300), errors: (await add.visibleErrors().allInnerTexts()).map((x) => flat(x))};
            if (await add.form().isVisible()) await add.cancel().catch(() => {}); await t.goto();
            const add2 = await t.openAdd(); await add2.type('title[en]', 'Odd Path'); await add2.type('path', 'é d+'); const r2 = await add2.save().catch(() => null); await sleep(800); o.oddPath = {status: r2 && r2.status(), open: await add2.form().isVisible(), errors: (await add2.visibleErrors().allInnerTexts()).map((x) => flat(x))}; await snap('series-odd-path'); if (o.oddPath.open) await add2.cancel().catch(() => {});
        } else {
            const col = `section-${secId(S.J, 'Plus Notes')}`;
            for (const [title, v] of [['Zero Notes', '0'], ['Plus Notes', '+'], ['At Notes', '@'], ['Collide Notes', col], ['Twin Notes', 'ART'], ['Signs Notes', CHARS], ['Cyrillic Notes', 'ЖУ']]) { try { o[title] = await edit(S.J, title, {'abbrev[en]': v}, title.split(' ')[0].toLowerCase(), {reload: ['Zero Notes', 'Plus Notes', 'Twin Notes'].includes(title)}); } catch (e) { o[title] = {died: flat(e.message, 300)}; await snap(`died-${title.split(' ')[0]}`); } }
            // none saved: a section from an older version
            sql(app, `delete from section_settings where section_id=${secId(S.J, 'Bare Notes')} and setting_name='abbrev'`);
            await t.goto(); const b = await t.openEdit('Bare Notes'); o.bare = {box: await b.box('abbrev[en]').inputValue(), sent: await b.saveRefusedInPlace(b.visibleErrors().first()).catch((e) => flat(e.message, 200)), errors: (await b.visibleErrors().allInnerTexts()).map((x) => flat(x))}; await snap('bare-save'); await b.cancel();
        }
        o.sections = secRows(S.J); o.listSets = await raw('type-listsets', `${J(S.J)}?verb=ListSets`); return o;
    };
    // ===================================================================== unpub
    P.unpub = async () => {
        const o = {}; await as(`${S.J}mg`);
        for (const k of isOMP ? ['a2', 'g1', 'h1', 'o2', 'dd'] : ['a2', 'z2', 'p2', 'n2', 'g1', 'h1', 't2', 'dd']) o[k] = await unpublish(S.J, k);
        o.headers = await li('unpub-li', J(S.J)); o.listSets0 = await raw('unpub-listsets', `${J(S.J)}?verb=ListSets`);
        // "Gone Notes": while it holds the item, then emptied and deleted
        const t = tab(); await t.goto(); const d0 = await t.openDelete('Gone Notes'); o.deleteQuestion = flat(await d0.root().innerText()); await t.confirm(d0).catch((e) => { o.deleteErr = flat(e.message, 200); }); const s0 = await snap('gone-delete-held'); o.deleteHeld = {notices: s0.notices, rows: (await t.titleCells().allInnerTexts()).map((x) => flat(x))};
        o.move = await moveTo(S.J, 'g1', isOMP ? 'Series One' : 'Articles');
        o.afterMove = await raw('gone-moved-listsets', `${J(S.J)}?verb=ListSets`); o.afterMoveSet = await li('gone-moved-set', J(S.J), `&set=${S.J}:${isOMP ? 'gon' : 'GON'}`);
        if (o.deleteHeld.rows.includes('Gone Notes')) { await t.goto(); const d = await t.openDelete('Gone Notes'); await t.confirm(d); const s1 = await snap('gone-deleted'); o.deleted = {notices: s1.notices, rows: (await t.titleCells().allInnerTexts()).map((x) => flat(x))}; }
        o.changed = await edit(S.J, 'Changed Notes', isOMP ? {path: 'chgnew'} : {'abbrev[en]': 'NEW'}, 'changed', {reload: true});
        // "Zero Notes" is repaired later (part order); the dated items get their days
        const n = (k) => S.s[k].id; const put = (k, at) => sql(app, `update submissions set last_modified='${at}' where submission_id=${n(k)}`) + sql(app, `update publications set last_modified='${at}' where submission_id=${n(k)}`);
        put('d1', '2026-03-01 23:59:59'); put('d2', '2026-03-02 00:00:00'); put('d3', '2026-03-02 23:59:59'); put('d4', '2026-03-03 00:00:00');
        if (isOJS) sql(app, `update issues set last_modified='2026-01-01 00:00:00' where issue_id=(select issue_id from publications where submission_id=${n('d1')} limit 1)`);
        sql(app, `update data_object_tombstones set date_deleted='2026-03-02 23:59:59' where data_object_id=${num('dd')}`);
        o.dated = await li('unpub-dated', J(S.J), `&set=${S.J}:${isOMP ? 'dat' : 'DAT'}`); o.sections = secRows(S.J); return o;
    };
    // ===================================================================== sets
    P.sets = async () => {
        const o = {ids: isOMP ? undefined : Object.fromEntries(['Zero', 'Plus', 'At', 'Bare'].map((x) => [x, secId(S.J, `${x} Notes`)]))};
        o.listSets = await raw('sets-listsets', `${J(S.J)}?verb=ListSets`); o.headers = await li('sets-li', J(S.J)); o.records = await lr('sets-lr', J(S.J), '', {hdr: true});
        o.site = await siteSets('sets-site', [S.J, S.C, S.B]);
        const fb = (x) => `section-${o.ids[x]}`; S.fb = isOMP ? null : {Zero: fb('Zero'), Plus: fb('Plus'), At: fb('At'), Bare: fb('Bare')}; save();
        const asks = isOMP ? ['', ':art', ':pfx', ':gon', ':chg', ':chgnew', ':ina', ':dat', ':a.b_c-d', ':nope', ':ART', ':art:more', ':']
            : ['', ':ART', ':ED', ':É D', `:${fb('Zero')}`, ':0', `:${fb('Plus')}`, ':+', `:${fb('At')}`, ':@', `:${fb('Bare')}`, ':', ':GON', ':CHG', ':NEW', ':INA', ":Ab9-_.!~*'()nx", ':ZU', ':NOPE', ':section-999999', ':art', ':ART:more'];
        o.bySet = {}; o.bySetSite = {}; o.recordsBySet = {};
        const all = [...asks.map((x) => S.J + x), S.C, isOMP ? `${S.C}:art` : `${S.C}:ART`, 'publicknowledge', 'nosuchset'];
        for (const [i, s] of all.entries()) { const q = `&set=${enc(s)}`; const l = s.replace(S.J, 'J'); o.bySet[l] = await li(`sets-by-${i}`, J(S.J), q); o.bySetSite[l] = await li(`sets-site-by-${i}`, SITE(), q, {hdr: !/^(publicknowledge|nosuchset)/.test(s) || false}); o.recordsBySet[l] = await lr(`sets-lr-by-${i}`, J(S.J), q, {hdr: false}); }
        o.getRecord = {}; for (const k of isOMP ? ['a1', 'a2', 'x1', 'o1', 'o2', 'g1', 'h1', 'h2'] : ['a1', 'e1', 'z1', 'z2', 'p1', 'p2', 's1', 'n1', 'n2', 'g1', 'h1', 'h2', 'c1', 't1', 'r1', 'y1']) o.getRecord[k] = [await raw(`sets-get-${k}`, `${J(S.J)}?verb=GetRecord&metadataPrefix=oai_dc&identifier=${enc(ident(num(k)))}`), (await raw(`sets-get-site-${k}`, `${SITE()}?verb=GetRecord&metadataPrefix=oai_dc&identifier=${enc(ident(num(k)))}`)).list];
        o.viewSets = await view('listsets', `${J(S.J)}?verb=ListSets`);
        const gone = `${S.J}:${isOMP ? 'gon' : 'GON'}`; o.viewGone = await view('gone-set', `${J(S.J)}?verb=ListRecords&metadataPrefix=oai_dc&set=${gone}`);
        // the set list's own links, pressed
        o.press = {}; for (const [k, s] of [['gone', gone], ...(isOMP ? [['press', S.J]] : [['plus', `${S.J}:${fb('Plus')}`]])]) for (const word of ['Identifiers', 'Records']) {
            await V.goto(`${J(S.J)}?verb=ListSets`); await sleep(400); const a = V.locator(`a[href$="set=${s}"]`).filter({hasText: new RegExp(`^\\s*${word}\\s*$`)}).first(); const n = await a.count(); if (!n) { o.press[`${k} ${word}`] = 'no such link'; continue; }
            if (word === 'Records') await loc(V, 'OAI browser view, ListSets: a set\'s "Records" link', a); const nav = V.waitForNavigation({timeout: T}).catch(() => null); await a.click(); await nav; await sleep(500); o.press[`${k} ${word}`] = {at: V.url().replace(app.baseURL, ''), text: flat(await V.locator('body').innerText(), 500)}; }
        await screen(V).then((s) => record('k3-view-press-last', s)); return o;
    };
    // ===================================================================== order
    P.order = async () => {
        const o = {}; await as(`${S.J}mg`); const t = tab(); await t.goto();
        const c = await t.pressInactive('Inactive Notes'); o.inactiveQuestion = flat(await c.root().innerText()); await t.confirm(c); await snap('inactive', {png: false});
        const ina = `${S.J}:${isOMP ? 'ina' : 'INA'}`; o.inactiveSets = ((await raw('order-inactive', `${J(S.J)}?verb=ListSets`)).sets || []).filter(([s]) => s === ina); o.inactiveAsk = await li('order-inactive-ask', J(S.J), `&set=${ina}`);
        if (isOMP) return o;
        // the sections' order turned round, so that "Twin Notes" comes before "Articles"
        const before = (await t.titleCells().allInnerTexts()).map((x) => flat(x)); o.before = before; const a = {list: ((await raw('order-sets-0', `${J(S.J)}?verb=ListSets`)).sets || []).filter(([s]) => s === `${S.J}:ART` || s === `${S.J}:${S.fb.Plus}`), art: await li('order-art-0', J(S.J), `&set=${S.J}:ART`), plus: await li('order-plus-0', J(S.J), `&set=${S.J}:${S.fb.Plus}`)}; o.asSeeded = a;
        await t.orderLink().click(); await t.doneLink().waitFor({timeout: T}); await sleep(500);
        const drag = async (from, to) => { const h = async (x) => { const r = t.row(x); await r.scrollIntoViewIfNeeded(); return r.boundingBox(); }; const g = await h(from); const d = await h(to); const m = t.row(from).locator('.pkp_linkaction_moveItem, .ordering_handle, a').first(); const mb = (await m.boundingBox().catch(() => null)) || g; await page.mouse.move(mb.x + mb.width / 2, mb.y + mb.height / 2); await page.mouse.down(); await page.mouse.move(d.x + 40, d.y + d.height / 2, {steps: 12}); await page.mouse.move(d.x + 40, d.y + 3, {steps: 6}); await sleep(200); await page.mouse.up(); await sleep(500); };
        await page.setViewportSize({width: 1280, height: 1600}); await drag('Twin Notes', 'Articles'); await drag('Collide Notes', 'Plus Notes'); await snap('ordering'); await t.doneLink().click(); await idle(page); await sleep(800); await t.reload(); o.after = (await t.titleCells().allInnerTexts()).map((x) => flat(x));
        o.turned = {list: ((await raw('order-sets-1', `${J(S.J)}?verb=ListSets`)).sets || []).filter(([s]) => s === `${S.J}:ART` || s === `${S.J}:${S.fb.Plus}`), art: await li('order-art-1', J(S.J), `&set=${S.J}:ART`), plus: await li('order-plus-1', J(S.J), `&set=${S.J}:${S.fb.Plus}`), artSite: await li('order-art-site-1', SITE(), `&set=${S.J}:ART`)};
        // the repair: a real abbreviation for "Zero Notes"
        o.repair = await edit(S.J, 'Zero Notes', {'abbrev[en]': 'ZN'}, 'repair'); o.repairSets = (await raw('repair-sets', `${J(S.J)}?verb=ListSets`)).sets; o.repairNew = await li('repair-new', J(S.J), `&set=${S.J}:ZN`); o.repairOld = await li('repair-old', J(S.J), `&set=${S.J}:${S.fb.Zero}`); o.repairOldSite = await lr('repair-old-site', SITE(), `&set=${S.J}:${S.fb.Zero}`); return o;
    };
    // ===================================================================== dates
    P.dates = async () => {
        const o = {}; const plain = await raw('dates-all', `${J(S.J)}?verb=ListIdentifiers&metadataPrefix=oai_dc`); const at = {}; for (const l of plain.list) { const m = l.match(/^(?:D )?(\S+) (\S+) /); at[m[1]] = m[2]; } o.stamps = at;
        const plus = (iso, s) => new Date(Date.parse(iso) + s * 1000).toISOString().slice(0, 19) + 'Z'; const day = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
        const has = (r, k) => (r.keys ? r.keys.split(' ').some((x) => x === k || x === `D:${k}`) : r.error || false);
        // the exact second: a live record and a deleted one, without a set, in its set, in the context's set, site-wide
        o.second = {}; const A2 = isOMP ? `${S.J}:art` : `${S.J}:ART`;
        for (const [k, s] of [['a1', A2], ['a2', A2], ...(isOMP ? [['o2', S.J], ['o1', S.J]] : [['p2', `${S.J}:${S.fb.Plus}`]])]) { const z = at[k]; for (const [w, base, q] of [['own', J(S.J), ''], ['set', J(S.J), `&set=${s}`], ['context set', J(S.J), `&set=${S.J}`], ['site, set', SITE(), `&set=${s}`]]) { const r = {}; for (const [n, x] of [['from=at', `&from=${z}`], ['from=at+1', `&from=${plus(z, 1)}`], ['until=at', `&until=${z}`], ['until=at-1', `&until=${plus(z, -1)}`], ['both=at', `&from=${z}&until=${z}`]]) r[n] = has(await li(`dates-second-${k}-${w.replace(/\W/g, '')}-${n.replace(/\W/g, '')}`, base, q + x, {hdr: false}), k); o.second[`${k} ${z} ${w}`] = r; } }
        const DAT = `&set=${S.J}:${isOMP ? 'dat' : 'DAT'}`; const cases = ['', 'from=2026-03-02', 'until=2026-03-02', 'from=2026-03-02&until=2026-03-02', 'from=2026-03-02T00:00:00Z&until=2026-03-02T23:59:58Z', 'from=2026-02-30', 'until=2026-02-30', 'from=2026-02-30&until=2026-02-30', 'from=2026-02-30T00:00:00Z', 'until=2026-02-30T23:59:59Z', 'from=2026-13-01', 'until=2026-13-01', 'from=2026-03-02T25:00:00Z', 'until=2026-03-02T25:00:00Z', 'from=2026-13-01T00:00:00Z', 'until=2026-13-01T00:00:00Z', 'from=2026-03-02&until=2026-13-01', 'from=2026-13-01&until=2026-03-02', 'from=2026-02-32', 'until=2026-02-32', 'from=2026-03-00', 'until=2026-03-00', 'from=2026-00-10', 'from=2026-03-02T24:00:00Z', 'from=2026-03-02T23:59:60Z', 'from=2026-03-02T23:60:00Z', 'from=2030-02-30', 'until=1970-01-01', 'until=1970-01-01T00:00:00Z', `from=${day(0)}`, `until=${day(-1)}`, `from=${day(1)}`, `until=${day(1)}`,
            'from=30-02-2030', 'until=30-02-2030', 'from=2026/03/02', 'from=2026-3-2', 'until=2026-3-2', 'from=2026-03-02T12:30Z', 'from=2026-03-02T12:30:00', 'from=2026-03-02 12:30:00', 'from=2026-03-02T12:30:00%2B00:00', 'from=2026-03-02t12:30:00z', 'from=2026', 'from=2026-03', 'from=today', 'from=', 'until=',
            'from=2026-03-03&until=2026-03-02', 'from=2026-03-02T00:00:01Z&until=2026-03-02T00:00:00Z', 'from=2026-03-02&until=2026-03-02T23:59:59Z', 'from=2026-03-02T00:00:00Z&until=2026-03-02', 'from=2026-03-03&until=2026-03-02T23:59:59Z', 'from=2026-03-02T00:00:00Z&until=2026-03-03'];
        o.dated = {}; for (const [i, c] of cases.entries()) { const q = c ? `&${c}` : ''; const g = async (n, f, b, s) => { const r = await f(`dates-${n}-${i}`, b, s + q, {hdr: false}); return r.keys || r.error || r; };
            const li1 = await g('li', li, J(S.J), DAT); const lr1 = await g('lr', lr, J(S.J), DAT); const site = await g('site', li, SITE(), DAT); const none = await g('none', li, J(S.J), ''); o.dated[c || '(none)'] = {set: li1, ...(JSON.stringify(lr1) !== JSON.stringify(li1) ? {records: lr1} : {}), ...(JSON.stringify(site) !== JSON.stringify(li1) ? {site} : {}), noSet: typeof none === 'string' && none.length > 160 ? `${none.split(' ').length} records` : none}; }
        o.all = plain.list.length; o.viewImpossible = await view('from-month-13', `${J(S.J)}?verb=ListIdentifiers&metadataPrefix=oai_dc&from=2026-13-01${DAT}`); o.viewUntil = await view('until-day', `${J(S.J)}?verb=ListRecords&metadataPrefix=oai_dc&until=2026-03-02${DAT}`); return o;
    };
    // ===================================================================== errors
    P.errors = async () => {
        const o = {}; const me = enc(ident(num('a1'))); const X = isOMP ? 'art' : 'ART';
        const cases = {noverb: '', nothingAfterVerb: 'verb=', lowercase: 'verb=identify', unknown: 'verb=Foo', verbTwice: 'verb=Identify&verb=Identify', verbTwiceOther: 'verb=Identify&verb=ListSets',
            lrNoPrefix: 'verb=ListRecords', liNoPrefix: 'verb=ListIdentifiers', grNoPrefix: `verb=GetRecord&identifier=${me}`, grNoId: 'verb=GetRecord&metadataPrefix=oai_dc', grNothing: 'verb=GetRecord', emptyPrefix: 'verb=ListRecords&metadataPrefix=',
            prefixTwice: 'verb=ListRecords&metadataPrefix=oai_dc&metadataPrefix=oai_dc', prefixTwiceLi: 'verb=ListIdentifiers&metadataPrefix=oai_dc&metadataPrefix=oai_dc', setTwice: `verb=ListRecords&metadataPrefix=oai_dc&set=${S.J}&set=${S.J}`, fromTwice: 'verb=ListRecords&metadataPrefix=oai_dc&from=2026-01-01&from=2026-01-01', untilTwice: 'verb=ListIdentifiers&metadataPrefix=oai_dc&until=2027-01-01&until=2027-01-01', idTwiceGr: `verb=GetRecord&metadataPrefix=oai_dc&identifier=${me}&identifier=${me}`, idTwiceLmf: `verb=ListMetadataFormats&identifier=${me}&identifier=${me}`, tokenTwiceLr: 'verb=ListRecords&resumptionToken=a&resumptionToken=b', tokenTwiceLi: 'verb=ListIdentifiers&resumptionToken=a&resumptionToken=a', tokenTwiceLs: 'verb=ListSets&resumptionToken=a&resumptionToken=a', unknownTwice: 'verb=Identify&foo=1&foo=2', setTwiceWrongRequest: `verb=Identify&set=${X}&set=${X}`,
            foo: 'verb=Identify&foo=bar', setOnIdentify: `verb=Identify&set=${S.J}`, prefixOnListSets: 'verb=ListSets&metadataPrefix=oai_dc', idOnListRecords: `verb=ListRecords&metadataPrefix=oai_dc&identifier=${me}`, fromOnGetRecord: `verb=GetRecord&metadataPrefix=oai_dc&identifier=${me}&from=2026-01-01`, prefixCase: 'verb=ListRecords&metadataprefix=oai_dc', tokenPlus: 'verb=ListRecords&metadataPrefix=oai_dc&resumptionToken=abc', tokenPlusLs: 'verb=ListSets&resumptionToken=abc&set=x', tokenOnIdentify: 'verb=Identify&resumptionToken=abc', tokenOnGetRecord: 'verb=GetRecord&resumptionToken=abc',
            badId: 'verb=GetRecord&metadataPrefix=oai_dc&identifier=foo', fromBad: 'verb=ListRecords&metadataPrefix=oai_dc&from=26-09-2026', untilBad: 'verb=ListRecords&metadataPrefix=oai_dc&until=2026/09/26', orderBad: 'verb=ListRecords&metadataPrefix=oai_dc&from=2026-09-27&until=2026-09-26', mixed: 'verb=ListRecords&metadataPrefix=oai_dc&from=2026-09-26&until=2026-09-26T23:59:59Z',
            idNone: `verb=GetRecord&metadataPrefix=oai_dc&identifier=${enc(ident(99999999))}`, lmfNone: `verb=ListMetadataFormats&identifier=${enc(ident(99999999))}`, prefixNone: 'verb=ListRecords&metadataPrefix=foo', prefixNoneLi: 'verb=ListIdentifiers&metadataPrefix=foo', prefixNoneGr: `verb=GetRecord&metadataPrefix=foo&identifier=${me}`, prefixNoneGrNoRecord: `verb=GetRecord&metadataPrefix=foo&identifier=${enc(ident(99999999))}`, prefixUpper: 'verb=ListRecords&metadataPrefix=OAI_DC', jatsOff: 'verb=ListRecords&metadataPrefix=jats', marc: 'verb=ListIdentifiers&metadataPrefix=marcxml',
            nothingLr: 'verb=ListRecords&metadataPrefix=oai_dc&set=nosuchset', nothingLi: 'verb=ListIdentifiers&metadataPrefix=oai_dc&set=nosuchset', tokenBadLr: 'verb=ListRecords&resumptionToken=abc', tokenBadLi: 'verb=ListIdentifiers&resumptionToken=abc', tokenBadLs: 'verb=ListSets&resumptionToken=abc', after: 'verb=ListMetadataFormats'};
        for (const [k, q] of Object.entries(cases)) { const a = await raw(`err-${k}`, `${J(S.J)}?${q}`, {hdr: false}); const b = await raw(`err-site-${k}`, `${SITE()}?${q}`, {hdr: false}); o[k] = [a, JSON.stringify(b.error) === JSON.stringify(a.error) && b.status === a.status && a.error ? 'site the same' : {...b, keys: b.keys ? `${b.keys.split(' ').length} records` : undefined}]; if (a.keys && a.keys.length > 80) a.keys = `${a.keys.split(' ').length} records`; }
        o.views = {}; for (const k of ['noverb', 'setTwice', 'lrNoPrefix', 'foo', 'badId', 'fromBad', 'orderBad', 'mixed', 'idNone', 'prefixNone', 'nothingLr', 'tokenBadLr', 'after']) o.views[k] = flat(await view(`err-${k}`, `${J(S.J)}?${cases[k]}`, {full: ['setTwice', 'badId', 'nothingLr', 'after'].includes(k)}), 700); return o;
    };
    // ===================================================================== one
    P.one = async () => {
        const o = {gr: {}, lmf: {}}; const n = num('a1'); const kind = isOJS ? 'article' : isOPS ? 'preprint' : 'publicationFormat'; const start = `oai:${S.repo}:${kind}/`;
        const ids = {plain: start + n, abcAfter: `${start}${n}abc`, abcOnly: `${start}abc`, zero: `${start}0`, nothing: start, minus: `${start}-${n}`, spaceBefore: `${start} ${n}`, point: `${start}${n}.9`, tenfold: `${start}${n}e1`, slash: `${start}${n}/1`, version: `${start}${n}/version/VoR/1`, leadingZero: `${start}0${n}`, foo: 'foo', wordBefore: `x${start}${n}`, startTwice: start + start + n, otherRepo: `oai:other.example:${kind}/${n}`, otherKind: `oai:${S.repo}:${isOJS ? 'preprint' : 'article'}/${n}`, upper: `OAI:${S.repo}:${kind}/${n}`, number: String(n), empty: '',
            deleted: start + num('a2'), deletedTail: `${start}${num('a2')}abc`, otherContext: start + num('c0'), notPublished: start + (isOMP ? S.s.w0.n : S.s.w0.id), none: `${start}99999999`};
        for (const [k, id] of Object.entries(ids)) for (const [w, base] of [['own', J(S.J)], ['site', SITE()]]) { o.gr[`${k} ${w}`] = await raw(`one-gr-${k}-${w}`, `${base}?verb=GetRecord&metadataPrefix=oai_dc&identifier=${enc(id)}`); o.lmf[`${k} ${w}`] = await raw(`one-lmf-${k}-${w}`, `${base}?verb=ListMetadataFormats&identifier=${enc(id)}`); }
        o.fromOther = await raw('one-other', `${J(S.C)}?verb=GetRecord&metadataPrefix=oai_dc&identifier=${enc(ids.plain)}`); o.otherDeleted = await raw('one-other-deleted', `${J(S.C)}?verb=GetRecord&metadataPrefix=oai_dc&identifier=${enc(ids.deleted)}`);
        if (isOJS) { o.formats = {}; for (const f of ['oai_dc', 'oai_marc', 'marcxml', 'rfc1807']) { o.formats[f] = await raw(`one-${f}`, `${J(S.J)}?verb=GetRecord&metadataPrefix=${f}&identifier=${enc(ids.plain)}`); o.formats[`${f} deleted`] = await raw(`one-${f}-deleted`, `${J(S.J)}?verb=GetRecord&metadataPrefix=${f}&identifier=${enc(ids.deleted)}`); } }
        o.views = {tail: await view('id-tail', `${J(S.J)}?verb=GetRecord&metadataPrefix=oai_dc&identifier=${enc(ids.abcAfter)}`), deleted: await view('id-deleted', `${J(S.J)}?verb=GetRecord&metadataPrefix=oai_dc&identifier=${enc(ids.deleted)}`), other: await view('id-other-context', `${J(S.J)}?verb=GetRecord&metadataPrefix=oai_dc&identifier=${enc(ids.otherContext)}`)}; return o;
    };
    // ===================================================================== jats
    P.jats = async () => {
        if (!isOJS) return {control: await raw('jats-control', `${J(S.J)}?verb=ListMetadataFormats`), asked: await raw('jats-control-asked', `${J(S.J)}?verb=GetRecord&metadataPrefix=jats&identifier=${enc(ident(num('a1')))}`)};
        const o = {}; for (const [w, ctx, k] of [['subscription', S.N, 'q1'], ['open', S.O, 'q2']]) { o[w] = {formats: (await raw(`jats-${w}-formats`, `${J(ctx)}?verb=ListMetadataFormats`)).formats, getRecord: await raw(`jats-${w}-get`, `${J(ctx)}?verb=GetRecord&metadataPrefix=jats&identifier=${enc(ident(num(k)))}`), listRecords: await raw(`jats-${w}-lr`, `${J(ctx)}?verb=ListRecords&metadataPrefix=jats`), listIdentifiers: await raw(`jats-${w}-li`, `${J(ctx)}?verb=ListIdentifiers&metadataPrefix=jats`), next: (await raw(`jats-${w}-next`, `${J(ctx)}?verb=GetRecord&metadataPrefix=oai_dc&identifier=${enc(ident(num(k)))}`)).list, view: await view(`jats-${w}`, `${J(ctx)}?verb=GetRecord&metadataPrefix=jats&identifier=${enc(ident(num(k)))}`)}; } return o;
    };
    // ===================================================================== nojats
    P.nojats = async () => {
        if (!isOJS) return {};
        if (!S.X) { S.X = `${S.J}x`; await app.api.createContext({tag: S.X, users: people(S.X), ...iss, context: {name: `K3 No Template ${S.X}`}, plugins: {oaimetadataformatplugin_jats: {enabled: true}, jatstemplateplugin: {enabled: false}}}); await sub(S.X, 'q3', inV1); save(); }
        const id = enc(ident(num('q3'))); const o = {formats: (await raw('nojats-formats', `${J(S.X)}?verb=ListMetadataFormats`)).formats};
        for (const [w, u] of [['own', J(S.X)], ['site', SITE()]]) o[w] = {getRecord: await raw(`nojats-${w}-get`, `${u}?verb=GetRecord&metadataPrefix=jats&identifier=${id}`), next: (await raw(`nojats-${w}-next`, `${u}?verb=GetRecord&metadataPrefix=oai_dc&identifier=${id}`)).list};
        o.listRecords = await raw('nojats-lr', `${J(S.X)}?verb=ListRecords&metadataPrefix=jats`); o.listIdentifiers = await raw('nojats-li', `${J(S.X)}?verb=ListIdentifiers&metadataPrefix=jats`);
        o.view = await view('nojats', `${J(S.X)}?verb=GetRecord&metadataPrefix=jats&identifier=${id}`); return o;
    };
    // ===================================================================== langs
    P.langs = async () => {
        const o = {}; const b = S.B; await as(`${b}mg`, b);
        const read = async (n) => { const r = {}; for (const l of ['en', 'fr_CA']) r[l] = {sets: (await raw(`langs-${n}-${l}-sets`, `${J(b, l)}?verb=ListSets`)).sets, headers: (await li(`langs-${n}-${l}-li`, J(b, l))).list}; return r; };
        const ask = async (n, names) => { const r = {}; for (const x of names) for (const l of ['en', 'fr_CA']) { const a = await li(`langs-${n}-${l}-${x.replace(/\W/g, '')}`, J(b, l), `&set=${enc(b + x)}`); r[`${x || '(context)'} ${l}`] = a.list || a.error || a; } return r; };
        if (isOMP) {
            o.typed = await edit(b, 'Series One', {'prefix[en]': 'The', 'prefix[fr_CA]': 'La'}, 'b-prefix', {locale: 'en', then: 'The Series One'}); o.before = await read('before');
            await unpublish(b, 'b2'); await unpublish(b, 'b4'); o.after = await read('after'); o.ask = await ask('after', ['', ':art']); o.site = await siteSets('langs-site', [b]); o.view = await view('langs-fr', `${J(b, 'fr_CA')}?verb=ListSets`); return o;
        }
        for (const [title, v] of [['Two Names', {'abbrev[fr_CA]': 'DEUF'}], ['Zero Bi', {'abbrev[en]': '0', 'abbrev[fr_CA]': 'ZF'}], ['Plus Bi', {'abbrev[en]': '+', 'abbrev[fr_CA]': 'PF'}], ['Zero Both', {'abbrev[en]': '0', 'abbrev[fr_CA]': '0'}], ['Zero French', {'abbrev[fr_CA]': '0'}]]) o[title] = await edit(b, title, v, `b-${title.replace(' ', '')}`, {locale: 'en'});
        o.ids = Object.fromEntries(['Plus Bi', 'Zero Bi', 'Zero Both'].map((x) => [x, secId(b, x)])); o.sections = secRows(b); o.before = await read('before');
        const names = [':DEU', ':DEUF', ':ZF', `:section-${o.ids['Zero Bi']}`, `:section-${o.ids['Plus Bi']}`, ':PF', `:section-${o.ids['Zero Both']}`, ':ENO', ':QE', ':ART']; o.ask = await ask('before', names);
        // deleted records made while the screens are in English
        await unpublish(b, 'b2'); await unpublish(b, 'bq'); o.after = await read('after'); o.askAfter = await ask('after', [':DEU', ':DEUF', `:section-${o.ids['Plus Bi']}`, ':PF', '']); o.site = await siteSets('langs-site', [b]); o.siteFr = ((await raw('langs-site-fr', `${J('index', 'fr_CA')}?verb=ListIdentifiers&metadataPrefix=oai_dc&set=${b}`)).list); o.view = await view('langs-fr', `${J(b, 'fr_CA')}?verb=ListSets`); return o;
    };
    // ===================================================================== french
    P.french = async () => {
        const o = {}; const b = S.B; const k = isOMP ? 'b3' : 'b1'; await as(`${b}mg`, b);
        await page.goto(app.url(`/index.php/${b}/fr_CA/dashboard/editorial?workflowSubmissionId=${S.s[k].id}&workflowMenuKey=publication_titleAbstract`)); await idle(page).catch(() => {});
        const right = wf(b).controlsRight(); await right.getByRole('button').first().waitFor({timeout: 30_000}); o.at = page.url().replace(app.baseURL, ''); o.controls = (await right.getByRole('button').allInnerTexts()).map((x) => flat(x)); await snap('french-before');
        const label = o.controls.find((x) => /d[ée]publier|unpost|unpublish/i.test(x)); if (!label) return o;
        await right.getByRole('button', {name: label, exact: true}).click(); const d = page.getByRole('dialog').last(); await d.getByRole('button').first().waitFor({timeout: 30_000}); await idle(page); o.dialog = flat(await d.innerText()); await snap('french-dialog');
        const w = page.waitForResponse((r) => /\/unpublish$/.test(new URL(r.url()).pathname), {timeout: 30_000}); await d.getByRole('button').filter({hasText: /d[ée]publier|unpost|unpublish/i}).last().click(); o.status = (await w).status(); await idle(page);
        for (const l of ['en', 'fr_CA']) { o[l] = {sets: (await raw(`french-${l}-sets`, `${J(b, l)}?verb=ListSets`)).sets, headers: (await li(`french-${l}-li`, J(b, l))).list}; for (const x of isOMP ? [''] : [':DEU', ':DEUF']) { const a = await li(`french-${l}-${x.replace(/\W/g, '')}`, J(b, l), `&set=${enc(b + x)}`); o[l][x || '(context)'] = a.list || a.error || a; } }
        return o;
    };
    // ===================================================================== again
    P.again = async () => {
        if (!isOMP) return {}; const o = {}; const b = S.B; await as(`${b}mg`, b); await page.goto(app.url(`/index.php/${b}/en/dashboard/editorial`)); await idle(page).catch(() => {});
        const read = async (n) => { const r = {}; for (const l of ['en', 'fr_CA']) r[l] = (await raw(`again-${n}-${l}`, `${J(b, l)}?verb=ListSets`)).sets; r.headers = (await li(`again-${n}-li`, J(b, 'en'))).list; return r; };
        o.before = await read(0); o.b3 = await publish(b, 'b3'); o.one = await read(1); o.b4 = await publish(b, 'b4'); o.two = await read(2); return o;
    };
    // ===================================================================== type11
    P.type11 = async () => {
        const o = {}; await as(`${S.J}mg`); const types = async (n) => { const r = {}; for (const f of isOJS ? ['oai_dc', 'oai_marc', 'marcxml', 'rfc1807'] : ['oai_dc']) { await raw(`type11-${n}-${f}`, `${J(S.J)}?verb=GetRecord&metadataPrefix=${f}&identifier=${enc(ident(num('a1')))}`); const x = fs.readFileSync(outFile(`raw-type11-${n}-${f}.xml`), 'utf8'); r[f] = f === 'oai_dc' ? [...x.matchAll(/<dc:type[^>]*>([^<]*)</g)].map((m) => m[1]) : f === 'rfc1807' ? [...x.matchAll(/<type>([^<]*)</g)].map((m) => m[1]) : [...x.matchAll(/(?:id|tag)="(655|720|653)"[\s\S]*?<\/(?:varfield|datafield|dataField)>/g)].filter((m) => m[1] === '655').map((m) => flat(m[0].replace(/<[^>]+>/g, ' ')))}; return r; };
        o.before = await types('before'); const t = tab(); await t.goto(); const w = await t.openEdit(isOMP ? 'Series One' : 'Articles'); o.boxes = await w.form().locator('[name^="identifyType"], [name^="abbrev"]').count(); o.labels = (await w.form().locator('label, .label, .sub_label').filter({hasText: /Identify items|Abbreviation/}).allInnerTexts()).map((x) => flat(x)); await snap('type11-window'); await w.cancel(); if (isOMP) return o;
        o.typed = await edit(S.J, 'Articles', {'identifyType[en]': 'Field Note'}, 'type11', {reload: true}); o.after = await types('after'); return o;
    };
    // ===================================================================== back
    P.back = async () => { const o = {}; await as(`${S.J}mg`); o.before = (await raw('back-sets-0', `${J(S.J)}?verb=ListSets`)).sets.map((x) => x[0]); o.publish = await publish(S.J, 'g1'); o.after = (await raw('back-sets-1', `${J(S.J)}?verb=ListSets`)).sets.map((x) => x[0]); o.gone = o.before.filter((x) => !o.after.includes(x)); o.record = await raw('back-get', `${J(S.J)}?verb=GetRecord&metadataPrefix=oai_dc&identifier=${enc(ident(num('g1')))}`); return o; };
    // ===================================================================== rename
    P.rename = async () => {
        const o = {}; await as(`${S.J}mg`); await page.goto(app.url(`/index.php/${S.J}/management/settings/context`)); await idle(page); const form = page.locator('form').filter({has: page.locator('input[name^="name"]')}).first(); const box = form.locator('input[name="name-en"], input[name="name"]').first(); await box.waitFor({timeout: T}); o.was = await box.inputValue(); S.name = S.name || o.was; await box.fill(`Renamed ${S.J}`);
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null); await form.getByRole('button', {name: 'Save', exact: true}).first().click(); const r = await w; await idle(page); o.status = r ? r.status() : 'nothing sent'; o.errors = await form.locator('.pkpFieldError').allInnerTexts(); await snap('renamed');
        o.identify = (await (await pwRequest.newContext()).get(`${J(S.J)}?verb=Identify`).then((x) => x.text())).match(/<repositoryName>([^<]*)</)[1]; o.sets = (await raw('rename-sets', `${J(S.J)}?verb=ListSets`)).sets; o.site = (await siteSets('rename-site', [S.J])).mine; o.view = await view('renamed', `${J(S.J)}?verb=ListSets`);
        // a renamed section: the old set keeps the old name
        o.section = await edit(S.J, 'Changed Notes', {'title[en]': 'Changed Title'}, 'retitled'); o.setsAfter = (await raw('rename-sets-2', `${J(S.J)}?verb=ListSets`)).sets; return o;
    };
    // ===================================================================== roles
    P.roles = async () => {
        const o = {}; const plain = JSON.stringify((await raw('roles-visitor', `${J(S.J)}?verb=ListSets`)).sets);
        for (const u of ['admin', `${S.J}mg`, ...(isOPS ? [] : [`${S.J}ed`]), `${S.J}se`, `${S.J}au`, `${S.J}rd`]) {
            await as(u); const r = await page.goto(app.url(`/index.php/${S.J}/management/settings/context`)); await idle(page).catch(() => {}); const k = u.replace(S.J, ''); const e = {status: r && r.status(), at: page.url().replace(app.baseURL, ''), tabs: (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x))};
            if (e.tabs.length) { const t = tab(); await t.goto(); e.rows = await t.rows().count(); const w = await t.openEdit(isOMP ? 'Series One' : 'Articles'); e.save = await w.saveButton().isVisible(); await snap(`roles-${k}`, {png: false}); await w.cancel(); } else { const s = await snap(`roles-${k}`, {png: false}); e.text = flat(s.text.main, 200); }
            const x = parse(await (await page.request.get(`${J(S.J)}?verb=ListSets`)).text()); e.sameSets = JSON.stringify(x.sets) === plain; o[k] = e;
        } return o;
    };

    const srv = serverLog(app); const from = srv.mark();
    for (const p of PARTS) {
        if (p !== 'seed' && !S.done) { log('no seed for this PROBE_RUN'); return; }
        const b = await launch(app); page = b.page; close = b.close; const v = await launch(app); V = v.page; closeV = v.close;
        try { fact(p, await P[p]()); } catch (e) { log(`part ${p} FAILED:`, flat(e.message, 600)); record('k3-facts', {[`died-${p}`]: flat(e.stack, 1200)}, {merge: true}); await snap(`died-${p}`).catch(() => {}); }
        save(); await close(); await closeV();
    }
    fact(`not200-${PARTS[0]}`, bad); fact(`serverLog-${PARTS[0]}`, srv.since(from, {only: `/${S.J}`}).slice(0, 40));
    void note; void SectionWindow;
});
