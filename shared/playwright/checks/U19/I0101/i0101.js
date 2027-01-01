// U19 claim check, incidentals chunk I0101 (2027-01-01): the rows of .reports/U19/rows-I0101.md, first seen on 3.5, driven on `main`.
// Spec: docs/specs/U19-oai-pmh.md, Fields (the addresses, the Dublin Core and MARC tables), Rules 2, 4, 4a, 5, 7, 8, 9b, 19a, 21b, 22, 23a;
// register A3, A15, A18, A19, A24, A29, A32. Records; asserts nothing.
//
// One job per app, the parts chained, everything twice (PROBE_RUN=r1, then r2):
//   PROBE_FEATURE=U19 PROBE_AGENT=ccI0101 PROBE_RUN=r1 node bin/probe.js ojs shared/playwright/checks/U19/I0101/i0101.js      (omp, ops; r2)
// The script takes the app's shared lock itself, per part, and gives it up between steps (HOLD): start it without the lock.
// One Chromium per process. No other script is needed. Never in CI.
// PART (comma list; default every part the app has):
//   form     the same request by address and by form, at the plain address and the one with a language: a context with two languages, one
//            with one, the site; by a client that follows the redirect, by a browser's own form
//   dates    dates not in the calendar, alone and beside another date, the time of day, the wrong shapes
//   stamps   OJS: a published article's datestamp: contributor added, edited, deleted; galley deleted; "Title & Abstract" saved (the control)
//   late     an item submitted first and published on screen later, `from` in between; then its second version the same way
//   biling   OJS OPS: a section with an English and a French abbreviation: one item unpublished on English screens, one on French ones
//   driver   OJS: "DRIVER" on: an article unpublished, "Unpublish Issue", "Delete" of a published and of an unpublished issue, no issue
//   paging   OJS: the `driver` list on an own server with oai_max_records 5, by the number of records outside the set
//   marc     OJS: MARC 008 and 546 of an article in French
//   jats     OJS: a JATS file in "Production Ready Files", no JATS galley: as installed, "Ignore uploaded…" ticked, the template plugin off
//   record   the Dublin Core record: URNs typed on screen (OJS: article, galley; OMP: book), copyright holder and year, license address
//   formats  OMP: "Not Available" then unpublished; unpublished then scheduled; "Delete" of a format; "Not Available" before publishing
//   hidden   OMP: the press taken off the public site and put back: a format "Not Available", an earlier version's formats
//   sets     OMP: ListSets while a book in no series has a deleted record: the order, the press renamed, two languages
//   series   OMP: a series' "Path" changed, a series deleted
// Every part seeds its own scratch contexts (tag prefix i19).
// Outputs: .reports/U19/ccI0101/facts-<part>-<run>-<app>.json, raw-<part>-<name>-<run>-<app>.xml, <part>-<name>-<run>-<app>.{json,png}.
const fs = require('fs');
const path = require('path');
const {spawn} = require('child_process');
const {request: pwRequest} = require('@playwright/test');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, serverLog, outFile, ownServer} = require('../../../probe');

const ROOT = path.resolve(__dirname, '../../../../..');
const PAGES = path.join(ROOT, 'shared/playwright/pages');
const ALL = {
    ojs: ['form', 'dates', 'marc', 'jats', 'late', 'stamps', 'biling', 'driver', 'record', 'paging'],
    omp: ['form', 'dates', 'late', 'record', 'sets', 'series', 'formats', 'hidden'],
    ops: ['form', 'dates', 'late', 'biling', 'record'],
};
const T = 45_000, HOLD = 150_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const enc = encodeURIComponent;
const now = () => new Date().toISOString().slice(0, 19) + 'Z';
const LR = 'verb=ListRecords&metadataPrefix=oai_dc', LI = 'verb=ListIdentifiers&metadataPrefix=oai_dc';

/** The app's shared lock, held by a child until release() closes its input. */
function lock(app) {
    return new Promise((resolve, reject) => {
        const c = spawn(path.join(ROOT, 'bin/app-lock.sh'), ['shared', app.name, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'inherit']});
        c.stdout.on('data', (d) => { if (/HELD/.test(String(d))) resolve(() => new Promise((r) => { c.on('exit', r); c.stdin.end(); })); });
        c.on('error', reject); c.on('exit', (code) => reject(new Error(`lock ended ${code}`)));
    });
}

forEachApp(async (app) => {
    const A = app.name, isOJS = A === 'ojs', isOMP = A === 'omp', isOPS = A === 'ops';
    const po = (f) => require(path.join(PAGES, f));
    const own = (f) => require(path.join(ROOT, 'apps', A, 'playwright/pages', f));
    const {parseOai, parseDc, parseMarc, marcValues, HostedContextEditWindow, PluginGrid, JatsFormatWindow} = po('OaiPages.js');
    const {WorkflowPage} = po('WorkflowPage.js');
    const PARTS = process.env.PART ? process.env.PART.split(',') : ALL[A];
    const KIND = isOJS ? 'article' : isOPS ? 'preprint' : 'publicationFormat';
    const PDF = isOPS ? 'preprint.pdf' : 'article.pdf';
    const T0 = Date.now();
    const log = (...a) => console.log(`[i0101 ${process.env.PROBE_RUN} ${A} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
    let part = '', page, close, release = null, since = 0, asked = [];
    const keys = {}; // record number -> the item's name here
    const take = async () => { const t = Date.now(); release = await lock(app); since = Date.now(); if (since - t > 5000) log(`lock after ${Math.round((since - t) / 1000)} s`); };
    const give = async () => { if (release) { const r = release; release = null; await r(); } };
    const rest = async () => { if (release && Date.now() - since > HOLD) { await give(); await take(); } };

    // ------------------------------------------------------------------ records
    const facts = (k, v) => { record(`facts-${part}`, {[k]: v}, {merge: true}); log(part, k, JSON.stringify(v).slice(0, 700)); };
    const snap = async (name, {p = page, png = true} = {}) => { const s = await screen(p); record(`${part}-${name}`, s); if (png) await shot(p, `${part}-${name}`); return s; };
    const step = async (k, fn) => { let v; try { v = await fn(); } catch (e) { v = {FAIL: flat(e.message, 500)}; await snap(`died-${k.replace(/\W+/g, '-')}`).catch(() => {}); } facts(k, v); await rest(); return v; };

    // ------------------------------------------------------------------ a harvester: signed out, a fresh client each time
    const at = (C, lang = '') => `${app.baseURL}/index.php/${C ? C.path || C : 'index'}${lang}/oai`;
    const base = (a, url) => url.replace(app.baseURL, a.baseURL);
    const name_ = (id) => { const m = String(id).match(/\/(\d+)(\/.*)?$/); return m ? `${keys[m[1]] || m[1]}${m[2] || ''}` : id; };
    const line = (h) => `${h.deleted ? 'D ' : ''}${name_(h.identifier)} ${h.datestamp} [${h.setSpecs.join(' | ')}]`;
    const ask = async (name, url, {form = null, a = app} = {}) => {
        const rc = await pwRequest.newContext();
        try {
            const u = base(a, url); const o = {failOnStatusCode: false, timeout: 120_000};
            const r = form ? await rc.post(u, {...o, form}) : await rc.get(u, o);
            const body = await r.text(); if (name) fs.writeFileSync(outFile(`raw-${part}-${name}.xml`), body);
            return {...parseOai(body), status: r.status(), final: rel(r.url()), body};
        } finally { await rc.dispose(); }
    };
    const say = (p) => (p.status !== 200 ? `${p.status} ${flat(p.body, 200)}` : p.error ? `${p.error.code}: ${p.error.message}` : p.headers.length ? p.headers.map(line) : p.sets.length ? p.sets.map((s) => `${s.spec} = "${s.name}"`) : p.identify ? p.identify.repositoryName : p.formats.length ? p.formats.map((f) => f.prefix).sort() : flat(p.body, 200));
    const who = (p) => { const s = say(p); return Array.isArray(s) ? p.headers.map((h) => `${h.deleted ? 'D:' : ''}${name_(h.identifier)}`).join(' ') : s; };
    const list = async (name, C, qs = '', lang = '') => say(await ask(name, `${at(C, lang)}?${LI}${qs}`));
    const sets = async (name, C, lang = '') => say(await ask(name, `${at(C, lang)}?verb=ListSets`));
    let repo = null;
    const ident = async (n) => { if (!repo) repo = (await ask(null, `${at('publicknowledge')}?verb=Identify`)).identify.repositoryIdentifier; return enc(`oai:${repo}:${KIND}/${n}`); };
    const get = async (name, C, n, prefix = 'oai_dc', lang = '') => ask(name, `${at(C, lang)}?verb=GetRecord&metadataPrefix=${prefix}&identifier=${await ident(n)}`);
    const one = async (name, C, n) => { const p = await get(name, C, n); return p.error ? p.error.message : line(p.headers[0]); };
    // the browser's view of an address, signed out: a second context of the same Chromium
    const visitor = async () => { const c = await page.context().browser().newContext({baseURL: app.baseURL, viewport: {width: 1280, height: 900}, reducedMotion: 'reduce'}); return {page: await c.newPage(), close: () => c.close()}; };
    const view = async (name, url) => { const v = await visitor(); try { await v.page.goto(url, {waitUntil: 'load'}); await sleep(500); const s = await snap(`view-${name}`, {p: v.page}); return flat(s.text.main, 900); } finally { await v.close(); } };

    // ------------------------------------------------------------------ seeds
    const ISSUE = (v) => ({volume: v, number: 1, year: 2026}); const issueName = (v) => `Vol. ${v} No. 1 (2026)`;
    const TWO = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']};
    const world = async (key, {context = {}, ...rest_} = {}) => {
        const t = tag(`i19${key}`);
        const r = await app.api.createContext({tag: t, context: {name: `Heron ${key}`, acronym: 'HRN', country: 'CA', ...context}, ...rest_, users: [{username: `${t}mg`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'}, {username: `${t}au`, roles: ['author'], givenName: 'Ada', familyName: 'Author'}]});
        return {path: r.path || t, id: r.contextId, n: 0};
    };
    const READY = isOPS ? {} : {files: [{file: PDF}], decisions: [...(isOMP ? ['skipInternalReview'] : ['skipExternalReview', 'sendToProduction'])]};
    const sub = async (C, key, spec = {}) => {
        const {formats = ['PDF'], galley = true, ...more} = spec;
        const files = isOMP ? {publicationFormats: formats.map((n) => ({name: n, file: PDF}))} : galley ? {galleys: [{label: 'PDF', file: PDF}]} : {};
        const r = await app.api.createSubmission({tag: `${C.path}s${C.n++}`, context: C.path, submitter: `${C.path}au`, title: `Item ${key}`, abstract: `Abstract of ${key}.`, ...files, ...more});
        const it = {key, id: r.submissionId, pub: r.publicationId, ctx: C.path, formats: {}};
        if (isOMP) for (const f of r.publicationFormats || []) { it.formats[f.name] = f.id; keys[f.id] = `${key}-${f.name}`; } else keys[it.id] = key;
        it.n = isOMP ? Object.values(it.formats)[0] : it.id; await sleep(1100); return it;
    };
    const LIVE = {published: true};

    // ------------------------------------------------------------------ screens
    const as = async (C, u = 'mg') => { await signIn(page, u === 'admin' ? 'admin' : `${C.path}${u}`, {contextPath: u === 'admin' ? 'index' : C.path}); await idle(page).catch(() => {}); };
    const frame = (C) => new WorkflowPage(page, C.path, isOPS ? {labels: {publicationGroup: 'Preprint', publicationHeading: 'Preprint'}} : {});
    const right = () => page.locator('[data-cy="workflow-controls-right"]');
    const controls = async () => ({left: flat(await page.locator('[data-cy="workflow-controls-left"]').innerText().catch(() => null), 200), right: (await right().getByRole('button').allInnerTexts()).map((x) => flat(x))});
    const open = async (it, {pub = it.pub, lang = '', menu = 'titleAbstract'} = {}) => {
        await page.goto('about:blank'); await page.goto(app.url(`/index.php/${it.ctx}${lang}/dashboard/editorial?workflowSubmissionId=${it.id}&workflowMenuKey=publication_${pub}_${menu}`), {waitUntil: 'load'});
        await right().getByRole('button').first().waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(600);
    };
    const UN = /^(Unpublish|Unpost|Dépublier|Unschedule|##publication\.unpublish##)$/, PUB = /^(Schedule For Publication|Publish|Post)$/;
    const unpublish = async (it, name, {lang = '', pub = it.pub} = {}) => {
        await open(it, {lang, pub}); const o = {before: await controls()};
        await right().getByRole('button', {name: UN}).first().click({timeout: T}); const d = page.getByRole('dialog').filter({has: page.getByRole('button', {name: UN})}).last(); await sleep(500); o.window = flat(await d.innerText(), 250);
        const r = page.waitForResponse((x) => /\/unpublish/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}); o.at = now(); await d.getByRole('button', {name: UN}).last().click(); o.status = (await r).status(); await idle(page).catch(() => {}); await right().getByRole('button', {name: PUB}).first().waitFor({timeout: 20_000}).catch(() => {}); await sleep(600); o.after = await controls(); await snap(name); return o;
    };
    const fillVersion = async (scope) => { const s = scope.locator('select[name="versionStage"]'); if (await s.isVisible().catch(() => false) && !(await s.inputValue())) await s.selectOption(isOPS ? 'AO' : 'VoR'); const k = scope.locator('select[name="versionIsMinor"]'); if (await k.isVisible().catch(() => false) && !(await k.inputValue())) await k.selectOption('false'); };
    const publish = async (it, name, {pub = it.pub, lang = ''} = {}) => {
        await open(it, {pub, lang}); const o = {before: await controls()}; await right().getByRole('button', {name: PUB}).first().click({timeout: T});
        const panel = page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'}).last(); const confirm = page.getByRole('dialog').filter({hasText: /Are you sure you want to|make this catalog entry public|requirements have been met/}).last();
        const boxes = panel.locator('select[name="versionStage"], input[name="assignment"]').first(); await boxes.or(confirm).first().waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(900);
        if (await boxes.isVisible().catch(() => false)) { await fillVersion(panel); const none = panel.getByRole('radio', {name: "Don't Assign To An Issue"}); if (await none.isVisible().catch(() => false)) await none.check(); await sleep(400); await panel.getByRole('button', {name: 'Confirm', exact: true}).click(); await confirm.waitFor({timeout: T}); await sleep(600); }
        o.window = flat(await confirm.innerText(), 300); const r = page.waitForResponse((x) => /\/publish$/.test(new URL(x.url()).pathname) && x.request().method() !== 'GET', {timeout: T}); o.at = now(); await confirm.getByRole('button', {name: PUB}).last().click(); o.status = (await r).status();
        await idle(page).catch(() => {}); await right().getByRole('button', {name: UN}).first().waitFor({timeout: 20_000}).catch(() => {}); await sleep(600); o.after = await controls(); await snap(name); return o;
    };
    const newVersion = async (it, name) => {
        await open(it); await page.getByRole('link', {name: 'Create New Version', exact: true}).or(page.getByRole('button', {name: 'Create New Version', exact: true})).first().click({timeout: T});
        const w = page.getByRole('dialog').filter({has: page.locator('select[name="versionStage"]')}).last(); await w.locator('select[name="versionStage"]').waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(700); await fillVersion(w);
        const r = page.waitForResponse((x) => /\/publications\/\d+\/version/.test(x.url()) && x.request().method() === 'POST', {timeout: T}); await w.getByRole('button', {name: 'Confirm', exact: true}).click(); const a = await r; const pub = (await a.json()).id; await idle(page).catch(() => {}); await sleep(1000); await snap(name);
        const f = {}; if (isOMP) for (const row of sql(app, `select f.publication_format_id, s.setting_value from publication_formats f join publication_format_settings s on s.publication_format_id=f.publication_format_id and s.setting_name='name' and s.locale='en' where f.publication_id=${pub}`).split('\n').filter(Boolean)) { const [n, nm] = row.split('|'); f[nm] = Number(n); keys[n] = `${it.key}-v2-${nm}`; }
        return {status: a.status(), pub, formats: f};
    };
    const WORD = {ojs: 'Hosted Journals', omp: 'Hosted Presses', ops: 'Hosted Servers'}[A];
    const setPublic = async (C, want, name) => { const w = new HostedContextEditWindow(page, {hostedLabel: WORD}); await w.open(C.path); const o = {was: await w.publicBox.isChecked()}; await w.publicBox.setChecked(want); if (!(await w.countrySelect.inputValue())) await w.countrySelect.selectOption('CA'); o.at = now(); o.status = (await w.save()).status(); await idle(page).catch(() => {}); await sleep(800); await snap(name); return o; };
    const mainSave = async () => { const r = page.waitForResponse((x) => /\/submissions\/\d+\/publications\/\d+$/.test(new URL(x.url()).pathname) && x.request().method() !== 'GET', {timeout: T}); await page.locator('[data-cy="workflow-primary-items"]').getByRole('button', {name: 'Save', exact: true}).click(); const s = (await r).status(); await idle(page).catch(() => {}); await sleep(500); return s; };
    const setTitle = async (it, text, pub = it.pub) => { await open(it, {pub}); const id = 'titleAbstract-title-control-en'; await page.waitForFunction((i) => !!window.tinymce?.get(i)?.initialized, id, {timeout: T}); await page.evaluate(([i, v]) => { const e = window.tinymce.get(i); e.setContent(v); e.fire('change'); }, [id, text]); return mainSave(); };

    const P = {};
    // ================================================================== form
    P.form = async () => {
        const B = await world('f', {context: {...TWO, name: {en: 'Heron Both', fr_CA: 'Heron Deux'}}}), V = await world('v'); await sub(B, 'b1', LIVE); await sub(V, 'v1', LIVE);
        const q = {Identify: {verb: 'Identify'}, ListSets: {verb: 'ListSets'}, ListIdentifiers: {verb: 'ListIdentifiers', metadataPrefix: 'oai_dc'}, ListRecords: {verb: 'ListRecords', metadataPrefix: 'oai_dc', set: null}, ListMetadataFormats: {verb: 'ListMetadataFormats'}};
        for (const [k, C, lang] of [['two languages, plain', B, ''], ['two languages, /en', B, '/en'], ['two languages, /fr_CA', B, '/fr_CA'], ['one language, plain', V, ''], ['one language, /en', V, '/en'], ['site, plain', null, ''], ['site, /en', null, '/en']]) await step(k, async () => {
            const o = {}; for (const [v, form0] of Object.entries(q)) {
                const form = {...form0}; if ('set' in form) { form.set = (C || B).path; } if (v === 'ListIdentifiers' && !C) form.set = B.path;
                const qs = Object.entries(form).map(([a, b]) => `${a}=${enc(b)}`).join('&'); const a = await ask(null, `${at(C, lang)}?${qs}`), b = await ask(`${k.replace(/\W+/g, '-')}-${v}`, at(C, lang), {form});
                const same = JSON.stringify(say(a)) === JSON.stringify(say(b)); o[v] = {address: same && v === 'ListSets' ? 'the sets' : C || v !== 'ListSets' ? say(a) : `${a.sets.length} sets`, form: same ? 'the same' : say(b), ended: [a.final, b.final]};
            }
            const rc = await pwRequest.newContext(); const r = await rc.post(at(C, lang), {form: {verb: 'Identify'}, maxRedirects: 0, failOnStatusCode: false}); o.first = `${r.status()} ${rel(r.headers().location)}`; await rc.dispose(); return o;
        });
        const byBrowser = async (k, C, lang) => { await page.goto(app.url(`/index.php/${V.path}/about`), {waitUntil: 'load'}); await Promise.all([page.waitForNavigation({timeout: T}).catch(() => null), page.evaluate((u) => { const f = document.createElement('form'); f.method = 'post'; f.action = u; for (const [n, v] of [['verb', 'ListIdentifiers'], ['metadataPrefix', 'oai_dc']]) { const i = document.createElement('input'); i.name = n; i.value = v; f.appendChild(i); } document.body.appendChild(f); f.submit(); }, at(C, lang))]); await sleep(500); const s = await snap(`browser-${k}`); return {at: rel(page.url()), text: flat(s.text.main.replace(/^[\s\S]*?Request URL/, 'Request URL'), 300)}; };
        await step('browser form, two languages, plain', () => byBrowser('plain', B, '')); await step('browser form, two languages, /en', () => byBrowser('en', B, '/en')); await step('browser form, one language', () => byBrowser('one', V, ''));
    };
    // ================================================================== dates
    P.dates = async () => {
        const C = await world('d'); const put = (it, t) => { for (const x of ['submissions', 'publications']) sql(app, `update ${x} set last_modified='${t}' where submission_id=${it.id}`); };
        for (const [k, t] of [['d1', '2026-03-01 23:59:59'], ['d2', '2026-03-02 00:00:00'], ['d3', '2026-03-02 23:59:59'], ['d4', '2026-03-03 00:00:00']]) put(await sub(C, k, {...LIVE, galley: false}), t);
        await step('all', () => list('all', C));
        const cases = {
            'real dates': ['from=2026-03-02', 'until=2026-03-02', 'from=2026-03-02&until=2026-03-02'],
            'a day the month lacks': ['from=2026-02-30', 'until=2026-02-30', 'from=2026-02-30&until=2026-02-30', 'from=2026-02-30T00:00:00Z', 'until=2026-02-30T23:59:59Z', 'from=2030-02-30'],
            'month 13, alone': ['from=2026-13-01', 'until=2026-13-01', 'from=2026-13-01T00:00:00Z', 'until=2026-13-01T00:00:00Z'],
            'month 13, beside a real date': ['from=2026-03-02&until=2026-13-01', 'from=2026-13-01&until=2026-03-02', 'from=2026-03-02T00:00:00Z&until=2026-13-01T00:00:00Z', 'from=2026-13-01&until=2026-13-01'],
            'month 00, day 00, day 32': ['from=2026-00-10', 'until=2026-00-10', 'from=2026-03-00', 'until=2026-03-00', 'from=2026-02-32', 'until=2026-02-32', 'from=2026-03-02&until=2026-02-32'],
            'hour 25, minute 60, second 60, 24:00': ['from=2026-03-02T25:00:00Z', 'until=2026-03-02T25:00:00Z', 'from=2026-03-02T23:60:00Z', 'until=2026-03-02T23:60:00Z', 'from=2026-03-02T23:59:60Z', 'from=2026-03-02T24:00:00Z', 'from=2026-03-02T00:00:00Z&until=2026-03-02T25:00:00Z'],
            'wrong shapes': ['from=30-02-2030', 'until=30-02-2030', 'from=2026-3-2'],
        };
        for (const [k, qs] of Object.entries(cases)) await step(k, async () => { const o = {}; for (const c of qs) { const li = who(await ask(`case-${c.replace(/\W+/g, '-')}`, `${at(C)}?${LI}&${c}`)); const lr = who(await ask(null, `${at(C)}?${LR}&${c}`)); const site = who(await ask(null, `${at(null, '/en')}?${LI}&set=${C.path}&${c}`)); o[c] = lr === li && site === li ? li : {li, lr, site}; } return o; });
        await step('view month 13 beside a real date', () => view('until-13', `${at(C)}?${LI}&from=2026-03-02&until=2026-13-01`));
    };
    // ================================================================== late: published after a harvester's visit
    P.late = async () => {
        const C = await world('l'); const L = await sub(C, 'L', READY); await sub(C, 'Live', LIVE); await as(C); await sleep(4000);
        await step('before', async () => ({list: await list('before', C), draft: await one('before-get', C, L.n)})); const from1 = now(); await sleep(2500);
        await step('publish', () => publish(L, 'published')); await step('after', async () => ({from1, all: await list('after', C), since: await list('since', C, `&from=${from1}`), sinceRecords: who(await ask(null, `${at(C)}?${LR}&from=${from1}`)), until: await list('until', C, `&until=${from1}`)}));
        await step('view since', () => view('since', `${at(C)}?${LR}&from=${from1}`));
        let v; await step('new version', async () => { v = await newVersion(L, 'version-made'); return v; }); await step('draft version', () => list('draft-version', C)); await sleep(2500); const from2 = now(); await sleep(2500);
        await step('publish version 2', () => publish(L, 'version-published', {pub: v.pub})); await step('after version 2', async () => ({from2, all: await list('after2', C), since: await list('since2', C, `&from=${from2}`)}));
    };
    // ================================================================== stamps {OJS}
    P.stamps = async () => {
        const C = await world('s'); const S = await sub(C, 'S', LIVE); const {ContributorsPanel} = own('ContributorPages.js'); const {GalleyManager} = po('GalleysPages.js'); await as(C);
        const read = async (n) => { const p = await get(n, C, S.id); const dc = parseDc(p.body); return {stamp: p.headers[0].datestamp, creator: dc.creator, relation: dc.relation.length, format: dc.format, title: dc.title}; };
        let was = await read('0'); facts('start', was);
        const doing = async (k, fn) => step(k, async () => { await sleep(2500); const from = now(); const did = await fn(); await idle(page).catch(() => {}); await sleep(600); const s = await snap(k.replace(/\W+/g, '-')); const r = await read(k.replace(/\W+/g, '-')); const o = {did, notices: s.notices, moved: r.stamp !== was.stamp, stamp: [was.stamp, r.stamp], changed: Object.keys(r).filter((x) => x !== 'stamp' && JSON.stringify(r[x]) !== JSON.stringify(was[x])), since: await list(null, C, `&from=${from}`)}; was = r; return o; });
        const panel = new ContributorsPanel(page); const people = () => open(S, {menu: 'contributors'});
        await doing('title saved (control)', () => setTitle(S, 'Item S edited'));
        await doing('contributor added', async () => { await people(); await snap('contributors'); const d = await panel.openAdd(); await panel.fillPerson(d, {given: 'Bo', family: 'Second', email: `${C.path}bo@mail.test`, country: 'Canada'}); await panel.tickRole(d, 'Author').catch((e) => log('tickRole', flat(e.message, 120))); await panel.savePanel(d); return 'saved'; });
        await doing('contributor edited', async () => { await people(); const d = await panel.openEdit('Bo Second'); await panel.fillPerson(d, {family: 'Changed'}); await panel.savePanel(d); return 'saved'; });
        await doing('contributor deleted', async () => { await people(); await panel.row('Bo Changed').getByRole('button', {name: 'Delete', exact: true}).click(); const d = page.getByRole('dialog').last(); await sleep(600); const q = flat(await d.innerText(), 200); const r = page.waitForResponse((x) => /\/contributors\/\d+/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}); await d.getByRole('button', {name: /^Delete/}).last().click(); return {q, status: (await r).status()}; });
        await doing('galley deleted', async () => { const G = new GalleyManager(page, frame(C)); await G.open(S.id, S.pub); await snap('galleys'); await G.openDelete('PDF'); return (await G.confirmDelete()).status(); });
        await doing('title saved again (control)', () => setTitle(S, 'Item S edited twice'));
    };
    // ================================================================== biling {OJS OPS}
    P.biling = async () => {
        const B = await world('b', {context: {...TWO, name: {en: 'Heron Both', fr_CA: 'Heron Deux'}}, sections: [{abbrev: 'ART', title: 'Articles'}, {abbrev: 'DEU', title: {en: 'Two Names', fr_CA: 'Deux noms'}}]});
        // the French "Abbreviation", as the section window's French field stores it (the seed key takes one text for every language)
        const sid = sql(app, `select s.section_id from sections s join section_settings x on x.section_id=s.section_id and x.setting_name='abbrev' and x.locale='en' where s.${isOJS ? 'journal' : 'server'}_id=${B.id} and x.setting_value='DEU'`).trim();
        sql(app, `delete from section_settings where section_id=${sid} and setting_name='abbrev' and locale='fr_CA'`); sql(app, `insert into section_settings (section_id, locale, setting_name, setting_value) values (${sid}, 'fr_CA', 'abbrev', 'ZWE')`);
        const live = await sub(B, 'live', {...LIVE, section: 'DEU'}), en = await sub(B, 'byEnglish', {...LIVE, section: 'DEU'}), fr = await sub(B, 'byFrench', {...LIVE, section: 'DEU'}), plain = await sub(B, 'plain', {...LIVE, section: 'ART'}); void live;
        const state = async (n) => { const o = {}; for (const l of ['/en', '/fr_CA']) { const x = o[l] = {sets: await sets(`${n}-sets${l.slice(1)}`, B, l), all: await list(`${n}-all${l.slice(1)}`, B, '', l)}; for (const s of ['', ':DEU', ':ZWE', ':ART']) x[`set${s || ' of the context'}`] = await list(`${n}-set${s.slice(1)}${l.slice(1)}`, B, `&set=${B.path}${s}`, l); x['site, :DEU'] = await list(null, null, `&set=${B.path}:DEU`, l); x['site, :ZWE'] = await list(null, null, `&set=${B.path}:ZWE`, l); } return o; };
        await step('0 start', () => state('0')); await as(B);
        await step('unpublish on English screens', () => unpublish(en, 'unpublished-en', {lang: '/en'})); await step('1 after', () => state('1'));
        await step('unpublish on French screens', () => unpublish(fr, 'unpublished-fr', {lang: '/fr_CA'})); await step('2 after', () => state('2'));
        await step('unpublish in the other section', () => unpublish(plain, 'unpublished-plain', {lang: '/en'})); await step('3 after', async () => ({en: await list(null, B, `&set=${B.path}:ART`, '/en'), fr: await list(null, B, `&set=${B.path}:ART`, '/fr_CA')}));
        await step('view French sets', () => view('sets-fr', `${at(B, '/fr_CA')}?verb=ListSets`));
    };
    // ================================================================== driver {OJS}
    P.driver = async () => {
        const D = await world('r', {plugins: {driverplugin: {enabled: true}}, issues: [1, 2, 3].map((v) => ({...ISSUE(v), published: true}))}); const {IssuesAdmin, ISSUES_TEXT: X, ISSUES_REQUEST: R} = po('IssuesPages.js'); const i = {};
        for (const [k, v] of [['stays', 1], ['unpublished', 1], ['issueUnpublished', 2], ['issueDeleted', 3], ['noIssue', 0]]) i[k] = await sub(D, k, {...LIVE, ...(v ? {issue: ISSUE(v)} : {})});
        const slog = serverLog(app); const state = async (n) => ({sets: (await sets(null, D)).filter((s) => /driver/.test(s)), driver: await list(`${n}-driver`, D, '&set=driver'), driverRecords: who(await ask(null, `${at(D)}?${LR}&set=driver`)), all: await list(`${n}-all`, D), get: {issueDeleted: await one(null, D, i.issueDeleted.id)}});
        const logged = async (k, fn) => step(k, async () => { const from = slog.mark(); const did = await fn(); await sleep(500); return {did, log: slog.since(from).filter((l) => !/Failed to retrieve the latest version|pkp\.sfu\.ca/.test(l)).map((l) => flat(l.replace(/^\[[^\]]*\]\s*/, ''), 260)).slice(0, 8)}; });
        await step('0 start', () => state('0')); await as(D); const iss = new IssuesAdmin(page, D.path);
        await logged('an article unpublished', () => unpublish(i.unpublished, 'article-unpublished')); await step('1 after', () => state('1'));
        await logged('"Unpublish Issue"', async () => { await iss.goto('Back Issues'); await snap('back-issues'); const d = await iss.openQuestion('Back Issues', issueName(2), 'Unpublish Issue', X.unpublishQuestion); const r = await iss.answer(d, 'OK', R.unpublish); await snap('issue-unpublished'); return r.status(); }); await step('2 after', () => state('2'));
        const del = (tab, v, name) => async () => { await iss.goto(tab); const d = await iss.openQuestion(tab, issueName(v), 'Delete', X.confirmDelete); const r = await iss.answer(d, 'OK', R.deleteIssue); const s = await snap(name); return {status: r.status(), notices: s.notices, rows: (await iss.names(tab).allInnerTexts()).map((x) => flat(x))}; };
        await logged('"Delete" of a published issue', del('Back Issues', 3, 'issue-deleted')); await step('3 after', () => state('3')); await step('its article', async () => { await open(i.issueDeleted); await snap('article-of-deleted-issue'); return controls(); });
        await step('view driver set', () => view('driver', `${at(D)}?${LR}&set=driver`));
        await logged('"Delete" of the unpublished issue', del('Future Issues', 2, 'unpublished-issue-deleted')); await step('4 after', () => state('4'));
        await logged('an article in no issue unpublished (A11)', () => unpublish(i.noIssue, 'no-issue-unpublished')); await step('5 after', () => state('5'));
    };
    // ================================================================== paging {OJS}: an own server, five records an answer
    P.paging = async () => {
        const J = {}; const shapes = {'7 open': 'ooooooo', '1 closed first, 7 open': 'cooooooo', '2 closed first, 7 open': 'ccooooooo', '3 closed first, 7 open': 'cccooooooo', '4 open, 1 closed last': 'ooooc', '3 open, 1 closed, 1 open': 'oooco', '3 open, 2 closed last': 'ooocc', '5 open, 1 closed last': 'oooooc', '5 closed first, 2 open': 'cccccoo'};
        for (const [k, s] of Object.entries(shapes)) { const C = J[k] = await world('p', {publishingMode: 'subscription', plugins: {driverplugin: {enabled: true}}, issues: [{...ISSUE(1), published: true, accessStatus: 'open'}, {...ISSUE(2), published: true}]}); for (const [n, c] of [...s].entries()) { const r = await app.api.createSubmission({tag: `${C.path}s${n}`, context: C.path, submitter: `${C.path}au`, title: `Item ${n}`, galleys: [{label: 'PDF', file: PDF}], ...LIVE, issue: ISSUE(c === 'o' ? 1 : 2)}); keys[r.submissionId] = `${c}${n + 1}`; } await rest(); }
        const o = await ownServer(app, {config: [['oai', 'oai_max_records', '5']]}); await give();
        try {
            for (const [k, C] of Object.entries(J)) await step(k, async () => {
                const out = {}; for (const [n, q] of [['driver', `${LR}&set=driver`], ['whole list', LR], ['driver, identifiers', `${LI}&set=driver`]]) { const parts = []; let p = await ask(null, `${at(C)}?${q}`, {a: o.app}); for (let i = 0; i < 6; i++) { parts.push(`${who(p)}${p.token ? ` · size ${p.token.completeListSize} cursor ${p.token.cursor}${p.token.value ? ', token' : ', no token'}` : ''}`); if (!p.token || !p.token.value) break; p = await ask(null, `${at(C)}?verb=${q.match(/verb=(\w+)/)[1]}&resumptionToken=${enc(p.token.value)}`, {a: o.app}); } out[n] = parts; } return out;
            });
            await step('view: "Resume" on a complete list', async () => { const v = await visitor(); try { await v.page.goto(base(o.app, `${at(J['4 open, 1 closed last'])}?${LR}&set=driver`)); await sleep(500); const s = await snap('view-complete', {p: v.page}); const l = v.page.getByRole('link', {name: 'Resume', exact: true}); const x = {more: /There are more results\./.test(s.text.main), resume: await l.count()}; if (x.resume) { await l.first().click(); await v.page.waitForLoadState('load'); await sleep(500); x.pressed = flat((await snap('view-resumed', {p: v.page})).text.main.replace(/^[\s\S]*?Request URL/, 'Request URL'), 400); } return x; } finally { await v.close(); } });
        } finally { await o.close(); }
    };
    // ================================================================== marc {OJS}
    P.marc = async () => {
        const C = await world('m', {context: TWO}); const it = {english: await sub(C, 'english', {...LIVE, datePublished: '2026-09-30'}), french: await sub(C, 'french', {...LIVE, datePublished: '2026-09-30', locale: 'fr_CA', title: {fr_CA: 'Article en français'}, abstract: {fr_CA: '<p>Résumé.</p>'}})};
        for (const f of ['marcxml', 'oai_marc']) for (const k of Object.keys(it)) await step(`${f} ${k}`, async () => { const p = await get(`${f}-${k}`, C, it[k].id, f, '/en'); const raw = (p.body.match(/<(?:controlfield|fixfield)[^>]*"0*8"[^>]*>([\s\S]*?)<\//) || [])[1]; const m = parseMarc(p.body); return {'008': raw, positions: raw ? {'0-5': raw.slice(0, 6), 7: raw.slice(7, 11), '35-37': raw.slice(35, 38), length: raw.length} : null, 546: marcValues(m, '546').concat(marcValues(m, '546 ')), all: m.length}; });
        await step('view marcxml french', async () => view('marcxml-french', `${at(C, '/en')}?verb=GetRecord&metadataPrefix=marcxml&identifier=${await ident(it.french.id)}`));
    };
    // ================================================================== jats {OJS}
    P.jats = async () => {
        const C = await world('j', {plugins: {oaimetadataformatplugin_jats: {enabled: true}}}); const ready = (f) => ({files: [{file: f, list: 'productionReady'}, {file: 'article.docx'}], decisions: READY.decisions});
        const it = {xmlReady: await sub(C, 'xmlReady', {...ready('article.xml'), ...LIVE}), pdfReady: await sub(C, 'pdfReady', {...ready(PDF), ...LIVE}), xmlGalley: await sub(C, 'xmlGalley', {galleys: [{label: 'PDF', file: PDF}, {label: 'XML', file: 'article.xml'}], ...LIVE}), none: await sub(C, 'none', LIVE)};
        const part_ = (x, t) => { const m = x.match(new RegExp(`<${t}\\b[^>]*>([\\s\\S]*?)</${t}>`)); return m ? flat(m[1].replace(/<[^>]+>/g, ' '), 220) : `no <${t}>`; };
        const state = async (n) => { const o = {}; for (const [k, s] of Object.entries(it)) { const p = await get(`${n}-${k}`, C, s.id, 'jats'); o[k] = p.error ? p.error.message : {title: part_(p.body, 'article-title'), body: part_(p.body, 'body'), paragraphs: ((p.body.match(/<body[\s\S]*?<\/body>/) || [''])[0].match(/<p[\s>]/g) || []).length, back: part_(p.body, 'back')}; } o.list = who(await ask(null, `${at(C)}?verb=ListRecords&metadataPrefix=jats`)); return o; };
        await step('0 as installed', () => state('0')); await as(C); const grid = new PluginGrid(page, C.path), win = new JatsFormatWindow(page);
        await step('the list on screen', async () => { await open(it.xmlReady); const w = frame(C); await w.selectStage('Production'); await idle(page); const s = await snap('production-ready'); return {table: flat(await page.getByRole('table', {name: 'Production Ready Files'}).innerText(), 200), galleys: /article\.xml/.test(s.text.dialog || '')}; });
        const force = (want, n) => step(n, async () => { await grid.goto(); const row = grid.row('JATS Metadata Format'); await row.locator('a.show_extras').click(); await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Settings', exact: true}).click(); await win.waitOpen(); const o = {text: await win.text(), was: await win.box.isChecked()}; await snap(`window-${want}`); await win.box.setChecked(want); await win.okAccepted(); return o; });
        await force(true, '"Ignore uploaded…" ticked'); await step('1 ignored', () => state('1')); await force(false, '"Ignore uploaded…" unticked'); await step('2 as before', () => state('2'));
        await step('template plugin off', async () => { await grid.goto(); const q = await grid.setEnabled('JATS Template Plugin', false); await snap('template-off'); return q; }); await step('3 template off', () => state('3'));
    };
    // ================================================================== record: URN, copyright, license
    P.record = async () => {
        const PREFIX = 'urn:nbn:de:0000-', LICENSE = 'https://creativecommons.org/licenses/by/4.0'; const urn = {urnpubidplugin: {enabled: true, settings: {...(isOJS ? {enableIssueURN: false} : {enableChapterURN: false, enableSubmissionFileURN: false}), enablePublicationURN: true, enableRepresentationURN: isOJS, urnPrefix: PREFIX, urnSuffix: 'customId', urnCheckNo: false, urnNamespace: 'urn:nbn:de', urnResolver: 'https://nbn-resolving.example/'}}};
        const C = await world('c', isOPS ? {} : {plugins: urn}); const R = await sub(C, 'R', {...READY, copyrightHolder: 'Heron Holder', copyrightYear: 2024}), none = await sub(C, 'bare', LIVE); await as(C);
        if (!isOPS) await step('URN typed', async () => { const {IdentifiersPage} = po('IdentifiersPages.js'); const ids = new IdentifiersPage(page, frame(C)); await ids.open(R.id, R.pub); await ids.box().fill(`${PREFIX}item`); await ids.save(); await snap('urn'); return ids.box().inputValue(); });
        if (isOJS) await step('galley URN typed', async () => { const {GalleysPage} = po('IdentifiersPages.js'); const g = new GalleysPage(page, frame(C)); await g.open(R.id, R.pub); let w = await g.openIdentifiers('PDF'); await w.urnSuffixBox().fill('galley'); await w.save(); w = await g.openIdentifiers('PDF'); await snap('urn-galley'); if (await w.assignBox().count()) { await w.assignBox().check(); await w.save(); } return sql(app, `select setting_name, setting_value from publication_galley_settings where setting_name like 'pub-id%' and galley_id in (select galley_id from publication_galleys where publication_id=${R.pub})`); });
        await step('license typed', async () => { await open(R, {menu: 'license'}); const b = page.locator('input[name="licenseUrl"]'); await b.waitFor({timeout: T}); await snap('license'); await b.fill(LICENSE); const s = await mainSave(); await snap('license-saved'); return {status: s, stored: sql(app, `select setting_name, locale, setting_value from publication_settings where publication_id=${R.pub} and setting_name in ('copyrightHolder','copyrightYear','licenseUrl') order by 1`)}; });
        await step('publish', () => publish(R, 'published'));
        const dc = async (n, N, lang = '') => { const p = await get(n, C, N, 'oai_dc', lang); const d = parseDc(p.body); return p.error ? p.error.message : Object.fromEntries(Object.entries({identifier: d.identifier, relation: d.relation, rights: d.rights, source: d.source}).map(([k, v]) => [k, v.map((x) => rel(x).startsWith('/index.php') ? rel(x).replace(C.path, 'J') : x)])); };
        await step('record', () => dc('record', R.n)); await step('record of a bare item', () => dc('bare', none.n)); await step('stored', () => sql(app, `select setting_name, setting_value from publication_settings where publication_id=${R.pub} and setting_name in ('copyrightHolder','copyrightYear','licenseUrl','pub-id::other::urn') order by 1`));
        await step('view', async () => view('record', `${at(C)}?verb=GetRecord&metadataPrefix=oai_dc&identifier=${await ident(R.n)}`));
        await step('the item\'s own page', async () => { const v = await visitor(); try { await v.page.goto(app.url(`/index.php/${C.path}/${isOJS ? 'article/view' : isOMP ? 'catalog/book' : 'preprint/view'}/${R.id}`)); const s = await snap('landing', {p: v.page}); return {copyright: /Copyright \(c\) 2024 Heron Holder/.test(s.text.main), license: await v.page.locator(`a[href="${LICENSE}"]`).count(), urn: /urn:nbn:de:0000-item/.test(s.text.main)}; } finally { await v.close(); } });
    };
    // ================================================================== OMP
    const fstate = async (n, C, nums) => { const o = {own: {}, site: {}, list: await list(`${n}-list`, C)}; for (const x of nums) { o.own[keys[x]] = await one(`${n}-${keys[x]}`, C, x); o.site[keys[x]] = await one(null, null, x); } return o; };
    const fpage = (C) => new (own('PublicationFormatPages.js').PublicationFormatsPage)(page, C.path);
    const available = async (C, it, format, want, name, pub = it.pub) => { const f = fpage(C); await f.gotoEditorial(it.id, pub); await idle(page); await sleep(500); const row = f.formatRow(format); const before = flat(await row.innerText(), 160); const w = await f.openStatus(row, want ? 'Not Available' : 'Available', 'Format Availability'); const text = flat(await w.dialog().innerText(), 250); const at_ = now(); await w.ok(); await idle(page); await sleep(700); await snap(name); return {before, text, at: at_, after: flat(await f.formatRow(format).innerText(), 160)}; };
    P.formats = async () => {
        const C = await world('o'); await as(C);
        const A1 = await sub(C, 'A', {formats: ['PDF', 'EPUB'], ...LIVE}); const na = [A1.formats.PDF, A1.formats.EPUB];
        await step('A0', () => fstate('A0', C, na)); await step('A "EPUB" Not Available', () => available(C, A1, 'EPUB', false, 'A-off')); await step('A1', () => fstate('A1', C, na)); await sleep(2200);
        await step('A unpublished', () => unpublish(A1, 'A-unpublished')); await step('A2', () => fstate('A2', C, na)); await sleep(1500); await step('A published again', () => publish(A1, 'A-again')); await step('A3', () => fstate('A3', C, na));
        const B = await sub(C, 'B', LIVE); await step('B unpublished', () => unpublish(B, 'B-unpublished')); await step('B1', () => fstate('B1', C, [B.n]));
        await step('B future date', async () => { const {saveCatalogEntryDatePublished} = own('PublicationPages.js'); await open(B); await saveCatalogEntryDatePublished(page, '2030-05-05'); await snap('B-date'); return 'saved'; });
        await step('B scheduled', () => publish(B, 'B-scheduled')); await step('B2', async () => ({...(await fstate('B2', C, [B.n])), bookPage: (await ask(null, app.url(`/index.php/${C.path}/catalog/book/${B.id}`))).status}));
        const E = await sub(C, 'E', {formats: ['PDF', 'EPUB'], ...LIVE}); const ne = [E.formats.PDF, E.formats.EPUB];
        await step('E "EPUB" deleted', async () => { const f = fpage(C); await f.gotoEditorial(E.id, E.pub); await idle(page); const d = await f.openDelete('EPUB'); const q = flat(await d.dialog().innerText(), 200); await d.ok(); await idle(page); await sleep(700); await snap('E-deleted'); return {q, left: (await f.formatLabels().allInnerTexts()).map((x) => flat(x))}; }); await step('E1', () => fstate('E1', C, ne));
        const N = await sub(C, 'N', {formats: ['PDF', 'EPUB'], ...READY}); const nn = [N.formats.PDF, N.formats.EPUB];
        await step('N0 never published', () => fstate('N0', C, nn)); await step('N "EPUB" Not Available', () => available(C, N, 'EPUB', false, 'N-off')); await step('N1', () => fstate('N1', C, nn)); await step('view N', async () => view('never-published', `${at(C)}?verb=GetRecord&metadataPrefix=oai_dc&identifier=${await ident(N.formats.EPUB)}`));
        await step('N published', () => publish(N, 'N-published')); await step('N2', () => fstate('N2', C, nn));
        const V = await sub(C, 'V', LIVE); let v; await step('V new version', async () => { v = await newVersion(V, 'V-version'); return v; }); const nv = [V.n, v.formats.PDF];
        await step('V0', () => fstate('V0', C, nv)); await step('V2 "PDF" off in the unpublished version', () => available(C, V, 'PDF', false, 'V-off', v.pub)); await step('V1', () => fstate('V1', C, nv)); await step('V2 published', () => publish(V, 'V-published', {pub: v.pub})); await step('V2', () => fstate('V2', C, nv));
    };
    P.hidden = async () => {
        const C = await world('h'); await as(C); const A1 = await sub(C, 'A', {formats: ['PDF', 'EPUB'], ...LIVE}), V = await sub(C, 'V', LIVE), U = await sub(C, 'U', LIVE);
        await step('A "EPUB" Not Available', () => available(C, A1, 'EPUB', false, 'A-off')); let v; await step('V new version', async () => { v = await newVersion(V, 'V-version'); return v; }); await step('V version 2 published', () => publish(V, 'V-published', {pub: v.pub})); await step('U unpublished', () => unpublish(U, 'U-unpublished'));
        const ns = [A1.formats.PDF, A1.formats.EPUB, V.n, v.formats.PDF, U.n]; await step('0 public', () => fstate('0', C, ns)); await as(C, 'admin');
        const site = async () => { const o = {}; for (const x of ns) o[keys[x]] = await one(null, null, x); o.list = await list(null, null, `&set=${C.path}`); return o; };
        await step('box unticked', () => setPublic(C, false, 'hidden')); await step('1 not public, site-wide', site); await sleep(1500); await step('box ticked', () => setPublic(C, true, 'shown')); await step('2 public again', () => fstate('2', C, ns));
    };
    P.sets = async () => {
        const B = await world('t', {context: {...TWO, name: {en: 'Heron Both', fr_CA: 'Heron Deux'}}, series: [{path: 'ser', title: {en: 'Series One', fr_CA: 'Série un'}}]}); await as(B);
        const inS = await sub(B, 'inSeries', {...LIVE, series: 'ser'}), n1 = await sub(B, 'none1', LIVE), n2 = await sub(B, 'none2', LIVE); await sub(B, 'live', LIVE);
        const state = async (n) => ({en: await sets(`${n}-en`, B, '/en'), fr: await sets(`${n}-fr`, B, '/fr_CA'), identify: [say(await ask(null, `${at(B, '/en')}?verb=Identify`)), say(await ask(null, `${at(B, '/fr_CA')}?verb=Identify`))], pressSet: await list(null, B, `&set=${B.path}`, '/en')});
        await step('0 start', () => state('0')); await step('a book in a series unpublished', () => unpublish(inS, 'in-series')); await step('1 after', () => state('1'));
        await step('a book in no series unpublished', () => unpublish(n1, 'none-1', {lang: '/en'})); await step('2 after', () => state('2'));
        await step('the press renamed', async () => { await page.goto(app.url(`/index.php/${B.path}/en/management/settings/context`)); await idle(page); const b = page.locator('[id="masthead-name-control-en"]'); await b.waitFor({timeout: T}); await sleep(600); await b.fill('Heron Renamed'); const r = page.waitForResponse((x) => /\/contexts\/\d+/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}); await b.locator('xpath=ancestor::form[1]').getByRole('button', {name: 'Save', exact: true}).click(); const s = (await r).status(); await sleep(800); await snap('renamed'); return s; }); await step('3 after', () => state('3'));
        await step('view sets', () => view('sets', `${at(B, '/en')}?verb=ListSets`));
        await step('another, on French screens', () => unpublish(n2, 'none-2', {lang: '/fr_CA'})); await step('4 after', () => state('4'));
        await step('the first published again', () => publish(n1, 'none-1-again', {lang: '/en'})); await step('5 after', () => state('5')); await step('the second published again', () => publish(n2, 'none-2-again', {lang: '/en'})); await step('6 after', () => state('6'));
    };
    P.series = async () => {
        const C = await world('e', {series: [{path: 'kept', title: 'Kept Notes'}, {path: 'old', title: 'Moved Notes'}, {path: 'gone', title: 'Gone Notes'}]}); await as(C); const {SectionsTab} = po('SectionsPages.js'); const t = new SectionsTab(page, C.path, {tab: 'Series', addLabel: 'Add Series'});
        const p1 = await sub(C, 'pathGone', {...LIVE, series: 'old'}); await sub(C, 'pathLive', {...LIVE, series: 'old'}); const g1 = await sub(C, 'seriesGone', {...LIVE, series: 'gone'}); await sub(C, 'kept', {...LIVE, series: 'kept'});
        const state = async (n) => { const o = {sets: await sets(`${n}-sets`, C)}; for (const s of [':kept', ':old', ':new', ':gone', '']) o[`set${s}`] = {own: await list(`${n}-set${s.slice(1)}`, C, `&set=${C.path}${s}`), records: who(await ask(null, `${at(C)}?${LR}&set=${C.path}${s}`)), site: await list(null, null, `&set=${C.path}${s}`)}; return o; };
        await step('pathGone unpublished', () => unpublish(p1, 'path-unpublished')); await step('seriesGone unpublished', () => unpublish(g1, 'series-unpublished')); await step('0 before', () => state('0'));
        await step('"Path" changed', async () => { await t.goto(); await snap('tab'); const w = await t.openEdit('Moved Notes'); await snap('window'); const was = await w.box('path').inputValue(); await w.type('path', 'new'); const r = await w.saveAndClose(); await snap('path-changed'); return {was, status: r && r.status && r.status()}; }); await step('1 path changed', () => state('1'));
        const del = async (name) => { await t.goto(); const w = await t.openDelete('Gone Notes'); const q = flat(await w.root().innerText(), 200); const r = await t.confirm(w); await sleep(800); const s = await snap(name); return {q, status: r.status(), notices: s.notices, rows: (await t.titleCells().allInnerTexts()).map((x) => flat(x))}; };
        const held = await step('"Delete" with the unpublished book in it', () => del('deleted-held'));
        if (held.FAIL || held.rows.includes('Gone Notes')) { await step('the book moved', async () => { await open(g1, {menu: 'catalogEntry'}); const l = page.locator('[data-cy="workflow-primary-items"] select[name="seriesId"]'); await l.waitFor({timeout: T}); const names = (await l.locator('option').allInnerTexts()).map((x) => flat(x)); await l.selectOption({label: names.find((x) => /Kept Notes$/.test(x))}); return {names, status: await mainSave()}; }); await step('"Delete" again', () => del('deleted')); }
        await step('2 series deleted', () => state('2')); await step('view the gone set', () => view('gone', `${at(C)}?${LR}&set=${C.path}:gone`));
    };

    for (const p of PARTS) {
        if (!P[p] || !ALL[A].includes(p)) { log('no part', p); continue; }
        part = p; await take(); const b = await launch(app); page = b.page; close = b.close; asked = [];
        page.on('dialog', async (d) => { asked.push(`${d.type()}: ${flat(d.message(), 200)}`); await d.accept().catch(() => {}); });
        try { await P[p](); facts('done', true); } catch (e) { facts('died', flat(e.stack, 1200)); await snap('died').catch(() => {}); }
        if (asked.length) facts('browserDialogs', asked);
        await close().catch(() => {}); await give();
    }
    void loc; void note;
});
