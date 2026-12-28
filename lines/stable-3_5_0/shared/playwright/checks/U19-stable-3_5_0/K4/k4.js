// U19 on stable-3_5_0, claim check, chunk K4: what a record shows (Dublin Core, MARC, RFC1807), the languages, and a
// journal that does not publish online.
// Spec: lines/stable-3_5_0/docs/specs/U19-oai-pmh.md, Fields "The Dublin Core record", "The MARC records", "The RFC1807
// record", Rules 11, 11a, 12, 19, 19a, Settings bullets 6, 7 (Rule 11a), 13; register A6, A7, A8, A9, A12, A14, A15,
// OPS3, retired A13, OMP4, OPS2; notes td2, td7 ("Relation" only), td8, td9, td10, td18, td19, td20.
// Records only; the reader judges.
//
// Run twice per app (PROBE_RUN=s1, then s2), one app per process, under the slot's lock:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U19-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U19-stable-3_5_0/K4/k4.js
// PART= a comma list (default all, in this order). Every part keeps what it made in outFile('k4-state.json') of its run, so
// a later part runs alone after `seed` of the same PROBE_RUN; facts in k4-facts-<run>-<app>.json, raw answers in
// raw-<name>-<run>-<app>.xml, a part that died in `died`.
//   seed    the context J (two languages, all metadata items on) and its items; {OJS} the journal N
//   fresh   a new context's DOIs tab (td19), {OJS} its "Access" tab; the same addresses as Editor, Section Editor
//   base    the plain item P in every format before any text is saved
//   setup   on screen: {OJS OPS} section windows, Masthead, License (and {OJS} "License Terms"), DOIs, one unsaved change left
//   prep    on screen: M's second contributor, "Metadata", {OJS} "Pages"; L; Z's abstract emptied; everything published
//   never   an item sent through the wizard with no abstract typed, published
//   read    every item in every format, the browser view, both languages, the site-wide address, the addresses opened
//   schema  {OJS} marcxml and oai_marc checked against the schemas they name (fetched once from the Wayback Machine)
//   lang    Rules 19, 19a
//   created a context made by the Site Administrator on Hosted Journals: its "DOIs" tab, {OJS} "Access", its first section's type words
//   imported {OJS} A7: a section that came in with an imported issue ("Native XML Plugin")
//   prefix  a title with a "Prefix"
//   newsec {OJS} A7: an article in a section created on screen with the type box left empty
//   primary Rule 19a where the primary language is French: the plain address, and one French-only text of each kind
//   version a second version of V, published; a third left unpublished with another title
//   pages   {OJS} td20: "Pages" on B, typed, published, emptied, published
//   a7      {OJS} section "Articles" never saved in its window, then saved unchanged
//   nomode  {OJS} td18: journal N set to "OJS will not be used…" on screen; four formats as visitor, Reader, manager
//   zone    {OJS} the 008 date on a server east of UTC (its own server, [general] time_zone)
//   doiver  {OPS} "DOI Versioning" at "Yes" and at "No", a second version of each
//   sponsor {OPS} "Sponsoring organization" typed on "Masthead": "Publisher" after it
// No other script is needed. Never in CI.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {request: pwRequest} = require('@playwright/test');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, outFile, outDir, ownServer} = require('../../../probe');

const ALL = ['seed', 'fresh', 'base', 'setup', 'prep', 'never', 'read', 'schema', 'lang', 'primary', 'version', 'pages', 'a7', 'newsec', 'nomode', 'zone', 'doiver', 'sponsor', 'created', 'prefix', 'imported'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const LINE = path.resolve(__dirname, '../../../../..'); // lines/stable-3_5_0
const REPO = path.resolve(LINE, '../..');
const T0 = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 800) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const unesc = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&');

// ---- the raw XML as data
const dcRows = (x) => {
    const m = x.match(/<oai_dc:dc[\s\S]*?<\/oai_dc:dc>/);
    if (!m) return null;
    return [...m[0].matchAll(/<dc:([a-zA-Z]+)((?:\s[^>]*?)?)(?:\/>|>([\s\S]*?)<\/dc:\1>)/g)].map((e) => `${e[1]}${(e[2].match(/xml:lang="([^"]*)"/) || [])[1] ? `[${e[2].match(/xml:lang="([^"]*)"/)[1]}]` : ''} = ${unesc(e[3] || '')}`);
};
const marcRows = (x) => {
    const m = x.match(/<metadata>([\s\S]*?)<\/metadata>/);
    if (!m) return null;
    return [...m[1].matchAll(/<(fixfield|controlfield|varfield|datafield|dataField)\s([^>]*)>([\s\S]*?)<\/\1>/g)].map((e) => {
        const id = (e[2].match(/(?:id|tag)="([^"]*)"/) || [])[1];
        const ind = [...e[2].matchAll(/(?:i|ind)[12]="([^"]*)"/g)].map((i) => i[1]).join('|');
        const subs = [...e[3].matchAll(/<subfield\s([^>]*)>([\s\S]*?)<\/subfield>/g)].map((s) => `${s[1].trim()}: ${unesc(s[2])}`);
        return `${e[1]} ${id} {${ind}} ${subs.length ? subs.join(' § ') : unesc(e[3])}`;
    });
};
const rfcRows = (x) => {
    const m = x.match(/<rfc1807[\s\S]*?>([\s\S]*?)<\/rfc1807>/);
    if (!m) return null;
    return [...m[1].matchAll(/<([a-z_-]+)>([\s\S]*?)<\/\1>|<([a-z_-]+)\s*\/>/g)].map((e) => `${e[1] || e[3]} = ${unesc(e[2] || '')}`);
};

// ---- a form as data
const FORM = () => {
    const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const vis = (e) => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length);
    const root = document.querySelector('[data-cy="workflow-primary-items"]') || document.querySelector('main') || document.body;
    return [...root.querySelectorAll('input, select, textarea')].filter((e) => e.type !== 'hidden' && (vis(e) || (e.tagName === 'TEXTAREA' && window.tinymce && window.tinymce.get(e.id) && vis(window.tinymce.get(e.id).getContainer())))).map((e) => {
        const l = (e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`)) || e.closest('label');
        const v = e.type === 'checkbox' || e.type === 'radio' ? e.checked : e.tagName === 'SELECT' ? t((e.options[e.selectedIndex] || {}).text) : window.tinymce && window.tinymce.get(e.id) ? window.tinymce.get(e.id).getContent() : e.value;
        return [e.name || e.id, l ? t(l.innerText).slice(0, 140) : null, v, e.disabled ? 'disabled' : undefined].filter((x) => x !== undefined);
    });
};

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const {WorkflowPage} = require(path.join(LINE, 'shared/playwright/pages/WorkflowPage.js'));
    const WORD = isOJS ? 'Journal' : isOMP ? 'Press' : 'Server';
    const PDF = isOPS ? 'preprint.pdf' : 'article.pdf';
    const HTML = isOPS ? 'preprint.html' : 'article.html';
    const stateFile = outFile('k4-state.json');
    const S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
    const save = () => fs.writeFileSync(stateFile, JSON.stringify(S, null, 1));
    const log = (...a) => console.log(`[k4 ${app.name} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
    const fact = (k, v) => { record('k4-facts', {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 700)); };
    const J = (ctx, l) => `${app.baseURL}/index.php/${ctx}${l ? `/${l}` : ''}`;
    let page; let close;

    // ---- a harvester's request: signed out, a fresh client each time (the app remembers the last language in a cookie)
    const raw = async (name, url) => {
        const rc = await pwRequest.newContext();
        try {
            const r = await rc.get(url, {failOnStatusCode: false, timeout: 60_000});
            const body = await r.text();
            fs.writeFileSync(outFile(`raw-${name}.xml`), body);
            const out = {status: r.status(), at: r.url().replace(app.baseURL, ''), records: (body.match(/<record>/g) || []).length, ids: [...body.matchAll(/<identifier>([^<]*)<\/identifier>/g)].map((m) => m[1]),
                sets: [...body.matchAll(/<setSpec>([^<]*)<\/setSpec>/g)].map((m) => m[1]), stamp: (body.match(/<datestamp>([^<]*)</) || [])[1]};
            const err = body.match(/<error code="([^"]*)">([^<]*)</); if (err) out.error = `${err[1]}: ${err[2]}`;
            if (out.records === 1) Object.assign(out, {dc: dcRows(body) || undefined, marc: /<oai_marc|MARC21\/slim/.test(body) ? marcRows(body) : undefined, rfc: rfcRows(body) || undefined});
            if (r.status() >= 500) out.body = flat(body, 300);
            return out;
        } catch (e) { return {err: flat(e.message, 200)}; } finally { await rc.dispose(); }
    };
    const REPO_ID = () => S.repo;
    const idOf = (it, n = 0) => `oai:${REPO_ID()}:${isOJS ? 'article' : isOPS ? 'preprint' : 'publicationFormat'}/${isOMP ? it.formats[n] : it.id}`;
    const getUrl = (it, prefix = 'oai_dc', {l, ctx, n} = {}) => `${J(ctx || it.ctx || S.J.path, l)}/oai?verb=GetRecord&metadataPrefix=${prefix}&identifier=${encodeURIComponent(idOf(it, n))}`;
    const get = (name, it, prefix, o) => raw(name, getUrl(it, prefix, o));
    const FORMATS = isOJS ? ['oai_dc', 'marcxml', 'oai_marc', 'rfc1807'] : ['oai_dc'];
    const all = async (name, it, o) => { const out = {}; for (const f of FORMATS) out[f] = await get(`${name}-${f}`, it, f, o); return out; };

    // ---- screens
    const snap = async (name, {png = true, extra = {}} = {}) => { const s = await screen(page); record(`k4-${name}`, {...s, ...extra}); if (png) await shot(page, `k4-${name}`); return s; };
    const go = async (url) => { const r = await page.goto(url.startsWith('http') ? url : app.url(url), {waitUntil: 'load'}).catch((e) => ({status: () => flat(e.message, 200)})); await idle(page).catch(() => {}); return r ? r.status() : null; };
    const as = async (u, ctx = S.J.path) => { await signIn(page, u, {contextPath: ctx}); await idle(page).catch(() => {}); };
    const fields = () => page.evaluate(FORM).catch((e) => flat(e.message));
    const wf = (ctx = S.J.path) => new WorkflowPage(page, ctx, isOPS ? {labels: {publicationGroup: 'Preprint', publicationHeading: 'Preprint'}} : {});
    const openPage = async (it, label) => { const w = wf(it.ctx); await w.gotoEditorial(it.id); await w.revealPublicationEntry('Title & Abstract'); await w.selectPage(label); await idle(page); await sleep(600); return w; };
    const pressSave = async (w) => {
        const wrote = page.waitForResponse((r) => r.request().method() !== 'GET' && /\/submissions\/\d+\/publications\/\d+$/.test(new URL(r.url()).pathname), {timeout: 15_000}).catch(() => null);
        await w.primaryColumn().getByRole('button', {name: 'Save', exact: true}).click();
        const r = await wrote; await idle(page); await sleep(300);
        const errors = await w.primaryColumn().locator('.pkpFieldError').allInnerTexts();
        return {status: r ? r.status() : 'nothing sent', errors: errors.length ? errors : undefined};
    };
    const setRich = async (id, text) => {
        await page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: T});
        const body = page.frameLocator(`[id="${id}_ifr"]`).locator('body');
        await body.click(); await body.press('ControlOrMeta+a'); await body.press('Delete');
        if (text) await body.pressSequentially(text);
        await page.evaluate((i) => window.tinymce.get(i).fire('change'), id); await sleep(300);
        return page.evaluate((i) => window.tinymce.get(i).getContent(), id);
    };
    const PUBLISH = isOJS ? /^(Schedule For Publication|Publish)$/ : isOMP ? /^Publish$/ : /^Post$/;
    const publish = async (it, name, {issue = S.issue} = {}) => {
        const o = {}; const w = wf(it.ctx);
        await w.gotoEditorial(it.id); await w.revealPublicationEntry('Title & Abstract'); await w.selectPage('Title & Abstract');
        const b = w.controlsRight().getByRole('button', {name: PUBLISH}).first();
        await b.waitFor({state: 'visible', timeout: T}); o.button = flat(await b.innerText()); await b.click();
        const iss = page.locator('select[name="issueId"]:visible').first(); const win = w.publishWindow();
        await iss.or(win.locator('.pkpWorkflow__publishModal')).first().waitFor({state: 'visible', timeout: T});
        if (await iss.isVisible()) {
            o.issues = (await iss.locator('option').allTextContents()).map((x) => x.trim());
            await iss.selectOption({label: issue});
            await page.getByRole('dialog').filter({has: iss}).last().getByRole('button', {name: 'Save', exact: true}).click();
            await win.waitFor({state: 'visible', timeout: T});
        }
        await idle(page); await sleep(400);
        o.window = flat(await win.innerText(), 400);
        const answered = page.waitForResponse((r) => /\/publications\/\d+\/publish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null);
        await win.locator('.pkpWorkflow__publishModal').getByRole('button', {name: PUBLISH}).last().click();
        const r = await answered; o.status = r ? r.status() : null;
        await win.waitFor({state: 'detached', timeout: T}).catch(() => {}); await idle(page);
        o.controls = await w.controlsRight().getByRole('button').allInnerTexts();
        if (name) await snap(`publish-${name}`, {png: false, extra: {publish: o}});
        return o;
    };
    const unpublish = async (it) => { const w = wf(it.ctx); await w.gotoEditorial(it.id); await w.revealPublicationEntry('Title & Abstract'); await w.selectPage('Title & Abstract'); await w.unpublish(isOPS ? 'Unpost' : 'Unpublish'); await idle(page); };
    const settings = async (area, ctx = S.J.path) => go(`/index.php/${ctx}/management/settings/${area}`);
    const top = async (name) => { const t = page.getByRole('tab', {name, exact: true}).first(); await t.waitFor({state: 'visible', timeout: T}); await t.click(); await idle(page); await sleep(500); };
    const formSave = async (form) => {
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null);
        await form.getByRole('button', {name: 'Save', exact: true}).first().click();
        const r = await w; await idle(page); await sleep(300);
        const errors = await form.locator('.pkpFieldError').allInnerTexts();
        return {status: r ? r.status() : 'nothing sent', errors: errors.length ? errors : undefined, body: r && r.status() >= 400 ? flat(await r.text().catch(() => ''), 300) : undefined};
    };
    const formOf = (sel) => page.locator('form').filter({has: page.locator(sel)}).first();
    const visitor = async (url) => {
        const v = await launch(app);
        try { const r = await v.page.goto(url, {waitUntil: 'load'}).catch(() => null); await idle(v.page).catch(() => {}); return {status: r ? r.status() : null, at: v.page.url().replace(app.baseURL, ''), title: await v.page.title(), h1: flat(await v.page.locator('h1').first().innerText({timeout: 3000}).catch(() => null), 150), body: flat(await v.page.locator('body').innerText().catch(() => ''), 160)}; } finally { await v.close(); }
    };
    const createSub = async (key, spec, ctx = S.J) => {
        const x = await app.api.createSubmission({tag: `${ctx.path}${key.toLowerCase()}`.slice(0, 32), context: ctx.path, submitter: `${ctx.path}au`, ...spec});
        return {id: x.submissionId, pub: x.publicationId, galleys: (x.galleys || []).map((g) => g.id), formats: (x.publicationFormats || []).map((f) => f.id), ctx: ctx.path};
    };
    const PROD = isOPS ? {} : {files: [{file: PDF}], decisions: ['skipExternalReview', 'sendToProduction']};
    const one = isOMP ? {publicationFormats: [{name: 'PDF', file: PDF}]} : {galleys: [{label: 'PDF', file: PDF}]};
    const people = (k) => [{username: `${k}mg`, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'}, {username: `${k}se`, roles: ['sectionEditor'], givenName: 'Sam', familyName: 'Section'},
        {username: `${k}au`, roles: ['author'], givenName: 'Ann', familyName: 'Tidewell', affiliation: 'K4 Tide Institute'}, {username: `${k}rd`, roles: ['reader'], givenName: 'Rob', familyName: 'Reader'},
        ...(isOPS ? [] : [{username: `${k}ed`, roles: ['editor'], givenName: 'Eve', familyName: 'Editor'}])];

    const P = {};
    // ===================================================================== seed
    P.seed = async () => {
        const k = tag('u19vk4');
        const spec = {tag: k, users: people(k),
            context: {name: {en: `K4 ${WORD} ${k}`, fr_CA: `K4 Revue ${k}`}, acronym: 'KFOUR', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']},
            metadata: {keywords: 'enable', subjects: 'enable', disciplines: 'enable', agencies: 'enable', coverage: 'enable', rights: 'enable', source: 'enable', type: 'enable'},
            enablePublisherId: ['publication']};
        if (isOJS) { spec.sections = [{abbrev: {en: 'ART', fr_CA: 'ARTF'}, title: {en: 'Articles', fr_CA: 'Articles FR'}}, {abbrev: 'TYP', title: 'K4 Typed'}, {abbrev: 'EMP', title: 'K4 Empty'}, {abbrev: 'NAB', title: 'K4 NoAbstract', abstractsNotRequired: true}]; spec.issues = [{volume: 1, number: 2, year: 2026, published: true, datePublished: '2026-02-20'}]; }
        if (isOPS) spec.sections = [{abbrev: {en: 'PRE', fr_CA: 'PREF'}, title: {en: 'Preprints', fr_CA: 'Prépublications'}}, {abbrev: 'WP', title: 'K4 Working', path: 'k4working'}, {abbrev: 'NAB', title: 'K4 NoAbstract', path: 'k4noabstract', abstractsNotRequired: true}];
        const r = await app.api.createContext(spec);
        S.J = {path: r.path || k, id: r.contextId}; S.issue = 'Vol. 1 No. 2 (2026)';
        const list = await raw('seed-identify', `${J(S.J.path)}/oai?verb=Identify`);
        S.repo = (fs.readFileSync(outFile('raw-seed-identify.xml'), 'utf8').match(/oai:([^:<]+):/) || [])[1]; void list;
        const rich = {title: {en: `K4 Tides ${k}`, fr_CA: `K4 Marées ${k}`}, abstract: {en: '<p>The <strong>moon</strong> pulls the <em>tides</em>.</p>', fr_CA: '<p>La <strong>lune</strong> tire les marées.</p>'},
            subtitle: {en: 'A moon study', fr_CA: 'Une étude lunaire'}, keywords: {en: ['tides', 'moon'], fr_CA: ['marées']}, subjects: {en: ['Oceanography']}, disciplines: {en: ['Geophysics']}, datePublished: '2026-03-05'};
        const orcid = {orcid: 'https://orcid.org/0000-0002-1825-0097', orcidIsVerified: true};
        const s = S.s = {};
        const iss = isOJS ? {issue: {volume: 1, number: 2, year: 2026}} : {};
        // M: everything filled, two contributors; a second galley in French (OJS, OPS), two formats (OMP)
        s.M = await createSub('m', {...PROD, ...rich, author: orcid, ...(isOJS ? {section: 'TYP'} : {}), ...(isOMP ? {publicationFormats: [{name: 'PDF', file: PDF, identificationCodes: [{type: 'ISBN-13 (15)', value: '9780306406157'}], salesRights: [{type: 'For sale with exclusive rights in the specified countries or territories (01)', countriesIncluded: ['Canada (CA)']}]}, {name: 'HTML', file: HTML}]} : {galleys: [{label: 'PDF', file: PDF}, {label: 'PDF FR', file: PDF, locale: 'fr_CA'}]})}).catch(async (e) => {
            if (!isOMP) throw e;
            S.salesErr = flat(e.message, 1500); log('sales rights label', S.salesErr);
            return createSub('m2', {...PROD, ...rich, author: orcid, publicationFormats: [{name: 'PDF', file: PDF, identificationCodes: [{type: 'ISBN-13 (15)', value: '9780306406157'}]}, {name: 'HTML', file: HTML}]});
        });
        // P: nothing optional, published at once before any text is saved; an unverified ORCID iD
        s.P = await createSub('p', {...PROD, title: `K4 Plain ${k}`, abstract: 'Plain abstract.', author: {...orcid, orcidIsVerified: false}, ...one, ...iss, published: true});
        // V: gets a second version
        s.V = await createSub('v', {...PROD, title: `K4 Versions ${k}`, abstract: 'Versions abstract.', ...one});
        // Z: its abstract emptied on screen
        s.Z = await createSub('z', {...PROD, title: `K4 Emptied ${k}`, abstract: 'To be emptied.', ...(isOMP ? {} : {section: 'NAB'}), ...one});
        // F: the submission's own language is French, with no English title
        s.F = await createSub('f', {...PROD, locale: 'fr_CA', title: {fr_CA: `K4 Français ${k}`}, abstract: {fr_CA: '<p>Un résumé.</p>'}, keywords: {fr_CA: ['lune']}, subjects: {fr_CA: ['Océanographie']}, disciplines: {fr_CA: ['Géophysique']}, ...(isOJS ? {section: 'TYP'} : {}), ...one, ...iss, published: true}).catch((e) => ({error: flat(e.message, 400)}));
        if (isOJS) {
            // L: a lone contributor and every field; E: section "K4 Empty", saved with its box empty; B: "Pages" (td20)
            s.L = await createSub('l', {...PROD, title: `K4 Lone ${k}`, subtitle: 'A lone study', abstract: '<p>Lone <strong>bold</strong> abstract.</p>', keywords: ['alpha', 'beta'], subjects: ['Oceanography'], disciplines: ['Geophysics'], author: orcid, section: 'TYP', ...one});
            s.E = await createSub('e', {...PROD, title: `K4 Emptybox ${k}`, abstract: 'Emptybox abstract.', section: 'EMP', ...one, ...iss, published: true});
            s.B = await createSub('b', {...PROD, title: `K4 Pages ${k}`, abstract: 'Pages abstract.', ...one});
            // R: a remote galley alone
            s.R = await createSub('r', {...PROD, title: `K4 Remote ${k}`, abstract: 'Remote abstract.', galleys: [{label: 'Elsewhere', urlRemote: 'https://example.org/remote.pdf'}], ...iss, published: true});
            const n = tag('u19vk4n');
            const rn = await app.api.createContext({tag: n, users: people(n), context: {name: `K4 Offline ${n}`, acronym: 'KOFF'}, issues: [{volume: 1, number: 1, year: 2026, published: true}], enableDois: true, doiPrefix: '10.9875', enabledDoiTypes: ['publication', 'issue', 'representation'], doiCreationTime: 'publication'});
            S.N = {path: rn.path || n, id: rn.contextId};
            s.O = await createSub('o', {...PROD, title: `K4 Offline item ${n}`, abstract: 'Offline abstract.', ...one, issue: {volume: 1, number: 1, year: 2026}, published: true}, S.N);
        }
        if (isOPS) {
            s.W = await createSub('w', {title: `K4 Working ${k}`, abstract: 'Working abstract.', section: 'WP', ...one, published: true});
            s.Y = await createSub('y', {title: `K4 Yes ${k}`, abstract: 'Yes abstract.', ...one}); s.X = await createSub('x', {title: `K4 No ${k}`, abstract: 'No abstract.', ...one});
        }
        if (isOJS) { try { const ror = JSON.parse(fs.readFileSync(path.join(REPO, 'apps/ojs/playwright/fixtures/ror-nserc-v2.json'), 'utf8')); await app.api.setSite({rors: [ror]}); S.ror = ror.id; } catch (e) { S.rorErr = flat(e.message, 300); } }
        save(); return S;
    };
    // ===================================================================== fresh: td19, and "a new journal has none chosen"
    P.fresh = async () => {
        const o = {};
        await as(`${S.J.path}mg`);
        await settings('distribution'); await top('DOIs'); o.dois = await fields(); await snap('fresh-dois');
        o.doisText = flat(await page.locator('main').innerText(), 2500);
        await loc(page, 'Distribution › DOIs: "DOI Versioning" radios', page.locator('input[name="doiVersioning"]'));
        if (isOJS) { await top('Access'); o.access = await fields(); await snap('fresh-access'); }
        for (const u of isOPS ? ['se', 'rd'] : ['ed', 'se', 'rd']) { await as(S.J.path + u); o[u] = {status: await settings('distribution'), at: page.url().replace(app.baseURL, ''), tabs: await page.getByRole('tab').allInnerTexts()}; await snap(`fresh-${u}`, {png: false}); }
        return o;
    };
    P.base = async () => { const o = {P: await all('base-P', S.s.P), Pfr: await all('base-P-fr', S.s.P, {l: 'fr_CA'})}; await go(getUrl(S.s.P)); await snap('base-view-P'); return o; };
    // ===================================================================== setup: the texts and choices, on screen
    P.setup = async () => {
        const o = {};
        await as(`${S.J.path}mg`);
        const sectionSave = async (title, name, fn) => {
            await settings('context'); await top('Sections');
            const row = page.locator('#sectionsGridContainer tr.gridRow').filter({hasText: title}).first(); await row.waitFor({timeout: T});
            await row.locator('a.show_extras').first().click(); await sleep(400);
            await page.locator(`tr#${await row.getAttribute('id')} + tr`).getByRole('link', {name: 'Edit', exact: true}).first().click();
            const f = page.locator('form#sectionForm').first(); await f.locator('input[name="title[en]"]').waitFor({timeout: T}); await sleep(1500);
            await fn(f); await snap(`section-${name}`);
            const w = page.waitForResponse((r) => r.request().method() === 'POST' && /update-section/i.test(r.url()), {timeout: T}).catch(() => null);
            await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await f.waitFor({state: 'detached', timeout: 15_000}).catch(() => {});
            return {status: r ? r.status() : null, open: await f.isVisible().catch(() => false)};
        };
        const words = isOJS ? ['K4 Research Note', 'Note de recherche K4'] : ['Working Paper', 'Document de travail'];
        if (!isOMP) o.typed = await sectionSave(isOJS ? 'K4 Typed' : 'K4 Working', 'typed', async (f) => {
            await f.locator('input[name="identifyType[en]"]').click(); await f.locator('input[name="identifyType[en]"]').fill(words[0]);
            const fr = f.locator('input[name="identifyType[fr_CA]"]'); await fr.waitFor({state: 'visible', timeout: 5000}).catch(() => {}); await fr.fill(words[1]).catch((e) => { o.frErr = flat(e.message, 150); });
        });
        if (isOJS) o.empty = await sectionSave('K4 Empty', 'empty', async () => {});
        S.db = isOMP ? null : sql(app, `select s.section_id, ss.locale, ss.setting_value from section_settings ss join sections s on s.section_id=ss.section_id where s.${isOJS ? 'journal' : 'server'}_id=${S.J.id} and ss.setting_name='identifyType' order by 1,2`);
        o.identifyRows = S.db;
        // Masthead
        await settings('context'); await top('Masthead'); o.mastheadBefore = await fields();
        const m = formOf('select[name="country"]');
        await m.locator('select[name="country"]').selectOption({label: 'Canada'});
        if (isOJS) { await m.locator('input[name="publisherInstitution"]').fill('K4 Publisher & Sons'); await m.locator('input[name="onlineIssn"]').fill('0378-5955'); await m.locator('input[name="printIssn"]').fill('2049-3630'); }
        if (isOMP) await m.locator('input[name="publisher"]').fill('K4 Press Publisher');
        o.masthead = await formSave(m); await snap('masthead');
        // License: holder "Author", CC Attribution 4.0, {OJS} "License Terms"
        await settings('distribution'); await top('License'); o.licenseBefore = await fields();
        const anchor = page.getByRole('radio', {name: 'CC Attribution 4.0', exact: true}); await anchor.waitFor({state: 'visible', timeout: T});
        const lf = page.locator('form').filter({has: anchor}).first();
        await page.getByRole('radio', {name: 'Author', exact: true}).check(); await anchor.check();
        const terms = await page.evaluate(() => [...document.querySelectorAll('textarea[id*="licenseTerms"]')].map((e) => e.id)); o.termsBoxes = terms;
        const enBox = terms.find((x) => /en$/.test(x)); const frBox = terms.find((x) => /fr_CA$/.test(x));
        const put = (id, html) => page.waitForFunction((i) => window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized, id, {timeout: T}).then(() => page.evaluate(([i, h]) => { const e = window.tinymce.get(i); e.setContent(h); e.fire('change'); }, [id, html]));
        if (enBox) { await put(enBox, '<p>Reuse with <strong>credit</strong>.</p>'); if (frBox) await put(frBox, '<p>Citer la <strong>source</strong>.</p>').catch((e) => { o.termsFrErr = flat(e.message, 200); }); }
        o.license = await formSave(lf); await snap('license');
        o.licenseRows = sql(app, `select setting_name, locale, setting_value from ${app.contextTables.settings} where ${app.contextTables.id}=${S.J.id} and setting_name in ('licenseTerms','licenseUrl','copyrightHolderType')`);
        // DOIs: a prefix, every kind of item, "Upon publication"
        await settings('distribution'); await top('DOIs');
        const df = formOf('input[name="doiPrefix"]');
        await df.locator('input[name="doiPrefix"]').fill('10.9876');
        // left once with the change unsaved: another tab, then back; then the page itself
        await top('License'); await top('DOIs'); o.unsavedAfterTab = await df.locator('input[name="doiPrefix"]').inputValue();
        const asked = []; const on = (d) => { asked.push(`${d.type()}: ${flat(d.message(), 200)}`); d.accept().catch(() => {}); }; page.on('dialog', on);
        await settings('workflow'); page.off('dialog', on); o.leavingAsked = asked;
        await settings('distribution'); await top('DOIs'); o.unsavedAfterLeaving = await df.locator('input[name="doiPrefix"]').inputValue();
        o.refusedNoPrefix = await formSave(df); await snap('dois-no-prefix');
        await df.locator('input[name="doiPrefix"]').fill('10.9876');
        for (const b of await df.locator('input[name="enabledDoiTypes"]').all()) await b.check();
        await df.locator('select[name="doiCreationTime"]').selectOption({label: 'Upon publication'});
        o.dois = await formSave(df); o.doisAfter = await fields(); await snap('dois-saved');
        return o;
    };
    // ===================================================================== prep
    const metadata = async (it, name, {pid} = {}) => {
        const o = {}; const w = await openPage(it, 'Metadata'); o.before = await fields();
        const col = w.primaryColumn();
        for (const [n, v] of [['coverage', 'Pacific'], ['rights', 'K4 Rights words'], ['source', 'K4 Source words'], ['type', 'K4 Dataset type']]) { const b = col.locator(`[name="${n}-en"]`).first(); o[n] = await b.count(); if (o[n]) await b.fill(v); }
        const fr = col.locator('[name="coverage-fr_CA"]').first();
        if (await fr.count()) { if (!(await fr.isVisible())) { await col.locator('.pkpFormLocales').getByRole('button', {name: /French/}).first().click().catch(() => {}); await sleep(400); } await fr.fill('Pacifique').catch((e) => { o.frErr = flat(e.message, 120); }); }
        if (pid) { const b = col.getByRole('textbox', {name: 'Publisher ID', exact: true}); o.pidBox = await b.count(); if (o.pidBox) await b.first().fill('K4-PID-0001'); }
        try { await w.addTerm('Supporting Agencies', 'K4 Tide Fund'); o.agency = true; } catch (e) { o.agency = flat(e.message, 200); }
        o.save = await pressSave(w); await snap(`metadata-${name}`); await w.selectPage('Title & Abstract'); await page.reload(); await idle(page);
        await openPage(it, 'Metadata'); o.after = await fields(); await snap(`metadata-${name}-reopened`, {png: false});
        return o;
    };
    const issuePage = async (it, value, name) => {
        const o = {}; const w = await openPage(it, 'Issue'); o.before = await fields();
        const b = w.primaryColumn().locator('input[name="pages"]'); await b.fill(value); o.save = await pressSave(w); o.rightAfter = await b.inputValue();
        await snap(`issue-${name}`); await page.reload(); await idle(page); await openPage(it, 'Issue'); o.afterReload = await w.primaryColumn().locator('input[name="pages"]').inputValue(); return o;
    };
    const step = async (o, k, fn) => { try { o[k] = await fn(); } catch (e) { o[k] = {FAIL: flat(e.message, 500)}; log('step died', k, flat(e.message, 300)); await snap(`died-${k}`).catch(() => {}); } };
    P.prep = async () => {
        const o = {}; const s = S.s;
        await as(`${S.J.path}mg`);
        await step(o, 'pageFields', async () => { const w = wf(); await w.gotoEditorial(s.M.id); const pages = await w.publicationPages(); const r = {}; for (const p of pages) { await w.selectPage(p); await idle(page); await sleep(700); r[p] = await fields(); await snap(`page-${p.replace(/\W+/g, '')}`, {png: false}); } return r; });
        await step(o, 'contributor', async () => {
            const w = await openPage(s.M, 'Contributors');
            if (!isOJS) { await w.addContributor({givenName: 'Bo', familyName: 'Second', email: `k4bo${S.J.path}@mail.test`}); return 'added'; }
            const {ContributorsPanel, stubRegistryRecords} = require(path.join(LINE, 'apps/ojs/playwright/pages/ContributorPages.js'));
            const c = new ContributorsPanel(page); const r = {};
            const d = await c.openAdd(); await c.fillPerson(d, {given: 'Bo', family: 'Second', email: `k4bo${S.J.path}@mail.test`, country: 'Canada'}); await c.fillUrl(d, 'https://example.org/bo-second');
            const frg = d.locator('input[name="givenName-fr_CA"]'); if (await frg.count()) { if (!(await frg.isVisible())) await d.locator('.pkpFormLocales').getByRole('button', {name: /French/}).first().click().catch(() => {}); await frg.fill('Beau').catch(() => {}); await d.locator('input[name="familyName-fr_CA"]').fill('Deuxième').catch(() => {}); }
            if (S.ror) { await stubRegistryRecords(page, [{ror: S.ror, name: 'Natural Sciences and Engineering Research Council of Canada', country: 'Canada'}]); const g = await c.searchRegistry(d, 'Natural Sciences', S.ror); await g.click(); await c.addPickedRegistryEntry(d); await sleep(600); await page.unroute('https://api.ror.org/**'); }
            await c.typeAndPickTypedInstitution(d, 'K4 Typed Institute').then(() => c.affiliationAddButton(d).click()).catch((e) => { r.typedErr = flat(e.message, 200); }); await sleep(500);
            r.rows = (await c.affiliationsField(d).locator('tbody tr').allInnerTexts()).map((x) => flat(x, 120)); await snap('contributor-typed'); await c.savePanel(d); return r;
        });
        await step(o, 'metaM', () => metadata(s.M, 'M', {pid: true}));
        if (isOJS) {
            await step(o, 'pagesM', () => issuePage(s.M, '15-20', 'M'));
            await step(o, 'metaL', () => metadata(s.L, 'L')); await step(o, 'pagesL', () => issuePage(s.L, '15-20', 'L'));
        }
        await step(o, 'emptyZ', async () => {
            const w = await openPage(s.Z, 'Title & Abstract'); const r = {first: await setRich('titleAbstract-abstract-control-en', 'Typed once more.')}; r.save1 = await pressSave(w);
            r.second = await setRich('titleAbstract-abstract-control-en', ''); r.save2 = await pressSave(w); await snap('emptied-Z');
            r.rows = sql(app, `select locale, quote_literal(setting_value) from publication_settings where publication_id=${s.Z.pub} and setting_name='abstract'`); return r;
        });
        for (const k of isOJS ? ['M', 'L', 'Z', 'V'] : ['M', 'Z', 'V']) await step(o, `publish${k}`, () => publish(s[k], k));
        return o;
    };
    // ===================================================================== never: the wizard with no abstract
    P.never = async () => {
        const o = {}; await as(`${S.J.path}au`); const title = `K4 Never ${S.J.path}`;
        if (isOJS) {
            const {StartSubmissionPage, SubmissionWizardPage} = require(path.join(LINE, 'apps/ojs/playwright/pages/SubmissionWizardPage.js'));
            const st = new StartSubmissionPage(page, S.J.path); await st.goto(); await st.titleReady(); await st.fillTitle(title);
            await st.sectionRadio('K4 NoAbstract').check(); if (await st.languageRadio('English').count()) await st.languageRadio('English').first().check();
            for (const b of [st.checklistBox(), st.privacyBox()]) if (await b.count()) await b.check();
            await st.begin(); const id = Number(new URL(page.url()).searchParams.get('id')); const w = new SubmissionWizardPage(page, S.J.path); await w.expectLoaded();
            await snap('never-details'); await w.continueTo('Upload Files'); await w.uploadFile(); await w.continueTo('Contributors'); await w.continueTo('For the Editors'); await w.continueToReview(id); await snap('never-review'); await w.submitAndConfirm(); o.id = id;
        } else if (isOMP) {
            const W = require(path.join(LINE, 'apps/omp/playwright/pages/SubmissionWizardPages.js')); await page.goto(app.url(`/index.php/${S.J.path}/submission`));
            o.id = await W.beginSubmission(page, {title, language: 'English'}); await snap('never-details'); await W.completeAndSubmitDraft(page, PDF).catch(async (e) => { await snap('never-review'); o.refused = {why: flat(e.message, 200), text: flat(await page.locator('.submissionWizard__review_errors, main').first().innerText(), 1200)}; });
        } else {
            const W = require(path.join(LINE, 'apps/ops/playwright/pages/SubmissionWizardPages.js')); await page.goto(app.url(`/index.php/${S.J.path}/submission`));
            await W.beginSubmission(page, {title, section: 'K4 NoAbstract', language: 'English'}); o.id = Number(new URL(page.url()).searchParams.get('id')); await snap('never-details');
            await W.completeAndSubmitDraft(page, {galley: true}).catch(async (e) => { await snap('never-review'); o.refused = {why: flat(e.message, 200), text: flat(await page.locator('main').first().innerText(), 1200)}; });
        }
        o.rows = sql(app, `select ps.locale, quote_literal(ps.setting_value) from publication_settings ps join publications p on p.publication_id=ps.publication_id where p.submission_id=${o.id} and ps.setting_name='abstract'`) || 'no abstract row';
        if (o.refused) return o;
        S.s.A = {id: o.id, ctx: S.J.path, formats: []}; save();
        await as(`${S.J.path}mg`);
        if (isOMP) return o; // a format has to be built on screen: the seeded Z covers the press
        if (isOJS) await step(o, 'accept', async () => { // 3.5 publishes from Copyediting or Production only
            const {DecisionPage} = require(path.join(LINE, 'apps/ojs/playwright/pages/ReviewStagePages.js'));
            const w = wf(); const d = new DecisionPage(page); await w.gotoEditorial(o.id); await w.selectStage('Submission');
            await w.actionButton('Accept and Skip Review').click(); await d.expectOpen('Accept and Skip Review'); await d.completeAll(); await idle(page); return 'recorded';
        });
        try { o.publish = await publish(S.s.A, 'A'); } catch (e) { o.publish = flat(e.message, 300); await snap('never-publish'); }
        o.record = await get('never-A', S.s.A); return o;
    };
    // ===================================================================== read
    P.read = async () => {
        const o = {}; const s = S.s;
        for (const k of ['M', 'P', 'L', 'E', 'Z', 'F', 'R', 'W', 'V']) if (s[k] && !s[k].error) { o[k] = await all(`read-${k}`, s[k]); }
        if (isOMP) o.M2 = await get('read-M2', s.M, 'oai_dc', {n: 1});
        o.Mfr = await all('read-M-fr', s.M, {l: 'fr_CA'}); if (s.F.id) o.Ffr = await all('read-F-fr', s.F, {l: 'fr_CA'});
        o.site = await all('read-M-site', s.M, {ctx: 'index'});
        o.list = await raw('read-list', `${J(S.J.path)}/oai?verb=ListRecords&metadataPrefix=oai_dc`);
        if (!isOJS) for (const f of ['marcxml', 'oai_marc', 'rfc1807']) o[`refused-${f}`] = (await get(`read-M-${f}`, s.M, f)).error;
        // the browser view
        o.views = {};
        for (const f of FORMATS) { await signOut(page).catch(() => {}); await go(getUrl(s.M, f, {l: 'en'})); const v = await snap(`view-M-${f}`); o.views[f] = flat(v.text.main, 5000); }
        await go(getUrl(s.Z, 'oai_dc', {l: 'en'})); o.views.Z = flat((await snap('view-Z')).text.main, 2500);
        // the addresses opened (td9)
        o.opened = {};
        for (const [w, rec] of [['own', o.M.oai_dc], ['site', o.site.oai_dc]]) for (const row of (rec.dc || []).filter((x) => /^(identifier|relation) = http/.test(x))) o.opened[`${w} ${row}`] = await visitor(row.replace(/^\w+ = /, ''));
        if (isOJS) for (const f of ['marcxml', 'oai_marc', 'rfc1807']) o.opened[`site ${f}`] = [...fs.readFileSync(outFile(`raw-read-M-site-${f}.xml`), 'utf8').matchAll(/http:\/\/127[^<"\s]*article\/view[^<\s]*/g)].map((m) => m[0]);
        // A6 in the raw bodies; OPS3 on the preprint's page
        const every = fs.readdirSync(outDir()).filter((f) => f.startsWith('raw-read-') && f.endsWith(`${app.name}.xml`)); const run = process.env.PROBE_RUN || '';
        o.wordsFound = {}; for (const wd of ['K4 Tide Fund', 'K4 Rights words', 'K4 Source words', 'K4-PID-0001', '>Array<', '##', 'Working Paper', 'monitoring']) o.wordsFound[wd] = every.filter((f) => f.includes(run) && fs.readFileSync(path.join(outDir(), f), 'utf8').includes(wd));
        if (isOPS) { await go(`${J(S.J.path)}/preprint/view/${s.W.id}`); const v = await snap('ops-W-page'); o.wPageHasWords = /Working Paper/.test(await page.content()); o.wPage = flat(v.text.main, 500); }
        return o;
    };
    P.schema = async () => {
        if (!isOJS) return 'OJS only';
        const o = {}; const dir = path.join(outDir(), 'xsd'); fs.mkdirSync(dir, {recursive: true});
        for (const [f, u] of [['MARC21slim.xsd', 'https://www.loc.gov/standards/marcxml/schema/MARC21slim.xsd'], ['oai_marc.xsd', 'http://www.openarchives.org/OAI/1.1/oai_marc.xsd']]) {
            const file = path.join(dir, f); const ok = () => fs.existsSync(file) && /<(xsd:|xs:)?schema/.test(fs.readFileSync(file, 'utf8'));
            for (const url of [u, `https://web.archive.org/web/2024id_/${u}`]) { if (ok()) break; try { execFileSync('curl', ['-sL', '-m', '60', '-o', file, url]); } catch (e) { o[`${f}Err`] = flat(e.message, 200); } }
            o[f] = ok();
        }
        for (const [fmt, xsd, re] of [['marcxml', 'MARC21slim.xsd', /<record\s+xmlns="http:\/\/www\.loc\.gov\/MARC21\/slim"[\s\S]*?<\/record>/], ['oai_marc', 'oai_marc.xsd', /<oai_marc[\s\S]*?<\/oai_marc>/]]) for (const k of ['M', 'P', 'L']) {
            const rec = (fs.readFileSync(outFile(`raw-read-${k}-${fmt}.xml`), 'utf8').match(re) || [])[0]; if (!rec) { o[`${k} ${fmt}`] = 'no record'; continue; }
            const file = outFile(`record-${k}-${fmt}.xml`); fs.writeFileSync(file, `<?xml version="1.0" encoding="UTF-8"?>\n${rec}\n`);
            // PHP's libxml: the machine has no xmllint
            const php = 'libxml_use_internal_errors(true); $d = new DOMDocument(); $d->load($argv[1], LIBXML_NONET); $ok = $d->schemaValidate($argv[2]); echo json_encode(["valid" => $ok, "errors" => array_values(array_unique(array_map(fn ($e) => $e->line . ": " . trim($e->message), libxml_get_errors())))]);';
            try { o[`${k} ${fmt}`] = JSON.parse(execFileSync('php', ['-r', php, file, path.join(dir, xsd)]).toString()); } catch (e) { o[`${k} ${fmt}`] = flat(e.message, 400); }
        }
        return o;
    };
    // ===================================================================== lang: Rules 19, 19a
    P.lang = async () => {
        const o = {}; const s = S.s;
        for (const l of ['en', 'fr_CA']) {
            await raw(`lang-identify-${l}`, `${J(S.J.path, l)}/oai?verb=Identify`); await raw(`lang-sets-${l}`, `${J(S.J.path, l)}/oai?verb=ListSets`);
            o[l] = {name: (fs.readFileSync(outFile(`raw-lang-identify-${l}.xml`), 'utf8').match(/<repositoryName>([^<]*)/) || [])[1], sets: [...fs.readFileSync(outFile(`raw-lang-sets-${l}.xml`), 'utf8').matchAll(/<setSpec>([^<]*)<\/setSpec>\s*<setName>([^<]*)/g)].map((m) => `${m[1]} = ${m[2]}`)};
            for (const k of ['M', 'P']) o[l][k] = await all(`lang-${k}-${l}`, s[k], {l});
        }
        // the plain address in a browser: fresh, after French, after English; and a one-language journal
        const chain = async (p, url) => { const c = []; const h = (r) => { if (r.request().isNavigationRequest() && r.frame() === p.mainFrame()) c.push(`${r.status()} ${r.url().replace(app.baseURL, '')}`); }; p.on('response', h); await p.goto(url, {waitUntil: 'load'}); p.off('response', h); return c; };
        const plain = `${J(S.J.path)}/oai?verb=Identify`;
        for (const loc2 of [undefined, 'fr-CA']) {
            const v = await launch(app, loc2 ? {locale: loc2} : {}); const c = o[`browser ${loc2 || 'default'}`] = {};
            c.fresh = await chain(v.page, plain); c.view = flat(await v.page.locator('body').innerText(), 900); await v.page.goto(`${J(S.J.path, 'fr_CA')}/oai?verb=Identify`); c.afterFrench = await chain(v.page, plain); c.viewFr = flat(await v.page.locator('body').innerText(), 900);
            await v.page.goto(`${J(S.J.path, 'en')}/oai?verb=Identify`); c.afterEnglish = await chain(v.page, plain);
            await v.page.goto(`${J(S.J.path, 'fr_CA')}`); c.afterFrenchHome = await chain(v.page, plain); await v.close();
        }
        if (isOJS) { const v = await launch(app); o.oneLanguage = await chain(v.page, `${J(S.N.path)}/oai?verb=Identify`); await v.close(); }
        return o;
    };
    P.primary = async () => {
        const o = {}; const k = tag('u19vk4q');
        const r = await app.api.createContext({tag: k, users: people(k), context: {name: {en: `K4 Primary ${k}`, fr_CA: `K4 Primaire ${k}`}, acronym: 'KPRI', primaryLocale: 'fr_CA', supportedLocales: ['fr_CA', 'en'], supportedFormLocales: ['fr_CA', 'en'], supportedSubmissionLocales: ['fr_CA', 'en']}, ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {})});
        const Q = {path: r.path || k, id: r.contextId}; const it = await createSub('q', {...PROD, title: {fr_CA: `K4 Titre ${k}`, en: `K4 Title ${k}`}, abstract: {fr_CA: 'Un.', en: 'One.'}, ...one, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2026}} : {}), published: true}, Q);
        const at = async (headers) => { const rc = await pwRequest.newContext({extraHTTPHeaders: headers}); const x = await rc.get(`${J(Q.path)}/oai?verb=Identify`); await rc.dispose(); return x.url().replace(app.baseURL, ''); };
        o.noLanguage = await at({}); o.english = await at({'Accept-Language': 'en-US,en;q=0.9'}); o.german = await at({'Accept-Language': 'de'});
        o.record = await all('primary-Q', it, {l: 'en'}); return o;
    };
    // ===================================================================== version
    const newVersion = async (it, title) => { const w = await openPage(it, 'Title & Abstract'); await w.createNewVersion(); await idle(page); await sleep(800); await w.gotoEditorial(it.id); await w.revealPublicationEntry('Title & Abstract'); await w.selectPage('Title & Abstract'); if (title) await w.saveTitle(title); return flat(await w.controlsLeft().innerText(), 200); };
    P.version = async () => {
        const o = {}; const V = S.s.V; await as(`${S.J.path}mg`); o.v1 = await all('ver-V1', V);
        await step(o, 'make2', () => newVersion(V, `K4 Second title ${S.J.path}`)); await step(o, 'publish2', () => publish(V, 'V2'));
        o.list2 = await raw('ver-list2', `${J(S.J.path)}/oai?verb=ListRecords&metadataPrefix=oai_dc`);
        if (isOMP) { const f = (o.list2.ids || []).filter((x) => /publicationFormat/.test(x)).map((x) => Number(x.split('/').pop())); o.formatsListed = f; o.formatRows = sql(app, `select pf.publication_format_id, pf.publication_id, pf.is_available, pf.is_approved from publication_formats pf join publications p on p.publication_id=pf.publication_id where p.submission_id=${V.id} order by 1`); const last = o.formatRows.split('\n').pop().split('|')[0]; V.formats2 = [Number(last)]; save(); o.v2 = {oai_dc: await get('ver-V2', {...V, formats: V.formats2})}; o.v1now = await get('ver-V1now', V); } else o.v2 = await all('ver-V2', V);
        await step(o, 'make3', () => newVersion(V, `K4 Draft title ${S.J.path}`));
        o.v3 = isOMP ? await get('ver-V3', {...V, formats: V.formats2}) : await all('ver-V3', V); o.v2fr = isOMP ? null : await all('ver-V2-fr', V, {l: 'fr_CA'});
        return o;
    };
    P.pages = async () => {
        if (!isOJS) return 'OJS only';
        const o = {}; const B = S.s.B; await as(`${S.J.path}mg`);
        await step(o, 'typed', () => issuePage(B, '15-20', 'B-typed')); await step(o, 'publish', () => publish(B, 'B')); o.filled = await all('pages-filled', B);
        await step(o, 'unpublish', () => unpublish(B)); await step(o, 'emptied', () => issuePage(B, '', 'B-emptied')); await step(o, 'republish', () => publish(B, 'B-again')); o.empty = await all('pages-empty', B);
        await as(`${S.J.path}se`); await wf().gotoEditorial(B.id).catch((e) => { o.se = flat(e.message, 200); }); await idle(page); o.seText = flat((await snap('pages-se')).text.dialog, 600);
        return o;
    };
    P.a7 = async () => {
        if (!isOJS) return 'OJS only';
        const o = {}; const types = (r) => (r.dc || []).filter((x) => x.startsWith('type'));
        o.before = types(await get('a7-before', S.s.P)); o.beforeFr = types(await get('a7-before-fr', S.s.P, 'oai_dc', {l: 'fr_CA'})); o.emptySaved = types(await get('a7-empty', S.s.E));
        await as(`${S.J.path}mg`); await settings('context'); await top('Sections');
        const row = page.locator('#sectionsGridContainer tr.gridRow').filter({hasText: 'Articles'}).first(); await row.locator('a.show_extras').first().click(); await sleep(400);
        await page.locator(`tr#${await row.getAttribute('id')} + tr`).getByRole('link', {name: 'Edit', exact: true}).first().click();
        const f = page.locator('form#sectionForm').first(); await f.locator('input[name="title[en]"]').waitFor({timeout: T}); await sleep(1500); await snap('a7-window');
        o.boxes = await f.locator('input[type="text"]').evaluateAll((els) => els.map((e) => [e.name, e.value]));
        await f.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(2500); o.open = await f.isVisible().catch(() => false); await snap('a7-saved');
        if (o.open) { o.errors = await f.locator('label.error').allInnerTexts(); await f.locator('input[name="abbrev[en]"]').fill('ART'); await f.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(2500); o.open2 = await f.isVisible().catch(() => false); }
        o.after = types(await get('a7-after', S.s.P)); o.afterFr = types(await get('a7-after-fr', S.s.P, 'oai_dc', {l: 'fr_CA'})); o.rfcAfter = (await get('a7-after-rfc', S.s.P, 'rfc1807')).rfc; return o;
    };
    P.newsec = async () => {
        if (!isOJS) return 'OJS only';
        const o = {}; await as(`${S.J.path}mg`);
        const {SectionsTab} = require(path.join(LINE, 'shared/playwright/pages/SectionsPages.js'));
        const t = new SectionsTab(page, S.J.path); await t.goto(); const w = (await t.openAdd()) || new (require(path.join(LINE, 'shared/playwright/pages/SectionsPages.js')).SectionWindow)(page);
        await w.box('title[en]').fill('K4 Created'); await w.box('abbrev[en]').fill('CRE'); await snap('newsec-window'); await w.saveAndClose(); await snap('newsec-saved');
        const it = await createSub('n', {...PROD, title: `K4 Created item ${S.J.path}`, abstract: 'Created abstract.', section: 'CRE', ...one, issue: {volume: 1, number: 2, year: 2026}, published: true});
        const r = await get('newsec', it); o.sets = r.sets; o.types = (r.dc || []).filter((x) => x.startsWith('type')); return o;
    };
    // ===================================================================== nomode: td18
    P.nomode = async () => {
        if (!isOJS) return 'OJS only';
        const o = {}; const O = S.s.O; const N = S.N.path;
        const read = async (who) => { const r = {}; for (const f of FORMATS) { if (who) { await go(getUrl(O, f, {l: 'en'})); const b = await (await page.request.get(page.url())).text(); fs.writeFileSync(outFile(`raw-nomode-${who}-${f}.xml`), b); r[f] = [...b.matchAll(/(?:<([\w:]+)[^>]*>)(?:url:)?((?:http[^<]*article\/view[^<]*)|10\.9875[^<]*)</g)].map((m) => `${m[1]} = ${m[2]}`); if (f === 'oai_dc') { const v = await snap(`nomode-view-${who}`); r.view = flat(v.text.main, 1800); } } else { const x = await get(`nomode-visitor-${f}`, O, f); r[f] = x.dc || x.marc || x.rfc || x; } } return r; };
        o.openVisitor = await read();
        await as(`${N}mg`, N); await settings('distribution', N); await top('Access'); o.before = await fields();
        const r = page.getByRole('radio', {name: /OJS will not be used to publish the journal/}); await r.check(); o.save = await formSave(page.locator('form').filter({has: r}).first()); await snap('nomode-saved'); await page.reload(); await idle(page); await top('Access'); o.after = await fields();
        o.visitor = await read(); o.list = await raw('nomode-list', `${J(N)}/oai?verb=ListRecords&metadataPrefix=oai_dc`);
        o.siteVisitor = await get('nomode-site', O, 'oai_dc', {ctx: 'index'});
        for (const u of ['mg', 'ed', 'se', 'rd', 'au']) { await as(N + u, N); o[u] = await read(u); await go(`${J(N, 'en')}/article/view/${O.id}`); const v = await snap(`nomode-article-${u}`, {png: u === 'rd'}); o[u].article = {at: page.url().replace(app.baseURL, ''), text: flat(v.text.main, 250)}; }
        await signOut(page).catch(() => {}); o.visitorArticle = await visitor(`${J(N, 'en')}/article/view/${O.id}`); return o;
    };
    P.zone = async () => {
        if (!isOJS) return 'OJS only';
        const o = {here: sql(app, `select date_published from publications where publication_id=${S.s.P.pub}`)};
        for (const z of ['Asia/Tokyo', 'America/Vancouver']) { const own = await ownServer(app, {config: [['general', 'time_zone', `"${z}"`]]}); try { for (const f of ['marcxml', 'oai_marc', 'oai_dc']) { const u = getUrl(S.s.P, f, {l: 'en'}).replace(app.baseURL, own.app.baseURL); const rc = await pwRequest.newContext(); const b = await (await rc.get(u)).text(); await rc.dispose(); fs.writeFileSync(outFile(`raw-zone-${z.split('/')[1]}-${f}.xml`), b); o[`${z} ${f}`] = (b.match(/(?:"008"|<dc:date)[^>]*>([^<]*)/) || [])[1]; } } finally { await own.close(); } }
        o.fleet = (await get('zone-fleet', S.s.P, 'marcxml')).marc[0]; return o;
    };
    // ===================================================================== doiver: td19 on a preprint server
    P.doiver = async () => {
        if (!isOPS) return 'OPS only';
        const o = {}; const ids = (r) => (r.dc || []).filter((x) => /^(identifier|relation)/.test(x)); await as(`${S.J.path}mg`);
        for (const [k, re] of [['Y', /^Yes, assign a unique DOI/], ['X', /^No, all versions/]]) {
            const r = o[k] = {}; await settings('distribution'); await top('DOIs'); const b = page.getByRole('radio', {name: re}); r.was = await b.isChecked(); await b.check(); r.save = await formSave(formOf('input[name="doiPrefix"]')); await snap(`doiver-${k}`);
            await step(r, 'p1', () => publish(S.s[k], `${k}1`)); r.v1 = ids(await get(`doiver-${k}1`, S.s[k]));
            await step(r, 'mk', () => newVersion(S.s[k], `K4 ${k} second ${S.J.path}`)); await step(r, 'p2', () => publish(S.s[k], `${k}2`)); r.v2 = ids(await get(`doiver-${k}2`, S.s[k])); r.records = ((await raw(`doiver-list-${k}`, `${J(S.J.path)}/oai?verb=ListIdentifiers&metadataPrefix=oai_dc`)).ids || []).filter((x) => x === idOf(S.s[k])).length;
        }
        return o;
    };

    P.sponsor = async () => {
        if (!isOPS) return 'OPS only';
        const o = {}; await as(`${S.J.path}mg`); await settings('context'); await top('Masthead'); const m = formOf('select[name="country"]');
        await m.locator('input[name="sponsoringOrganization"]').fill('K4 Sponsor'); o.save = await formSave(m); await snap('sponsor');
        o.publisher = ((await get('sponsor-M', S.s.M)).dc || []).filter((x) => x.startsWith('publisher')); return o;
    };

    P.created = async () => {
        const o = {}; const H = tag('u19vk4h');
        await signIn(page, 'admin', {contextPath: 'index'}); await go('/index.php/index/en/admin/contexts');
        await page.getByRole('link', {name: `Create ${WORD}`, exact: true}).click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(600);
        const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first(); const fill = (n, v) => f.locator(`[id^="context-${n}-control"]`).first().fill(v);
        await fill('name', `K4 Created ${H}`); await fill('acronym', 'KCRE'); await fill('urlPath', H); await fill('contactName', 'Cora Create'); await fill('contactEmail', `${H}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
        await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); const en = f.locator('input[name="enabled"]'); if (await en.count()) await en.check();
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await sleep(2500); await idle(page).catch(() => {}); o.status = r && r.status(); o.landed = page.url().replace(app.baseURL, '');
        await settings('distribution', H); await top('DOIs'); o.dois = await fields(); await snap('created-dois'); if (isOJS) { await top('Access'); o.access = await fields(); await snap('created-access'); }
        return o;
    };
    P.prefix = async () => {
        const o = {}; const it = await createSub('x2', {...PROD, title: `K4 Prefixed ${S.J.path}`, subtitle: 'after the colon', abstract: 'Prefix abstract.', ...one});
        await as(`${S.J.path}mg`); const w = await openPage(it, 'Title & Abstract'); await page.locator('[id^="titleAbstract-prefix-control-en"]').first().fill('The'); o.save = await pressSave(w); await snap('prefix'); o.publish = (await publish(it, 'prefix')).status;
        const r = await all('prefix', it); for (const f of FORMATS) o[f] = (r[f].dc || r[f].marc || r[f].rfc || []).filter((x) => /^title| 245 /.test(x)); return o;
    };

    P.imported = async () => {
        if (!isOJS) return 'OJS only';
        const o = {}; const {NativeXmlPage} = require('../../../../../../../shared/playwright/pages/ImportExportPages.js'); const labels = {exportTab: 'Export Articles', exportButton: 'Export Articles', importResults: 'Import Results'};
        const iss = {volume: 1, number: 1, year: 2026}; const mk = async (n, extra) => { const k = tag(`u19vk4${n}`); const r = await app.api.createContext({tag: k, users: people(k), context: {name: `K4 ${n} ${k}`, acronym: 'KIMP'}, ...extra}); return {path: r.path || k, id: r.contextId}; };
        const A = await mk('i', {sections: [{abbrev: 'ART', title: 'Articles'}, {abbrev: 'IMP', title: 'K4 Imported'}], issues: [{...iss, published: true}]}); const B = await mk('j', {});
        await createSub('i', {...PROD, title: `K4 Travels ${A.path}`, abstract: 'Travels.', section: 'IMP', ...one, issue: iss, published: true}, A);
        await as(`${A.path}mg`, A.path); const x = new NativeXmlPage(page, A.path, labels); await x.goto(); await x.openIssuesTab(); await x.issues.box('Vol. 1 No. 1 (2026)').check(); const f = await x.download(await x.issues.pressExport(x)); const file = outFile('imported-issue.xml'); fs.writeFileSync(file, f.text);
        await as(`${B.path}mg`, B.path); const y = new NativeXmlPage(page, B.path, labels); await y.goto(); await y.upload(file); const panel = await y.pressImport(); o.result = flat(await panel.innerText(), 400); await snap('imported');
        o.sections = sql(app, `select s.section_id, ss.setting_name, ss.setting_value from sections s join section_settings ss on ss.section_id=s.section_id where s.journal_id=${B.id} and ss.setting_name in ('title','identifyType') order by 1,2`);
        const l = await raw('imported-list', `${J(B.path)}/oai?verb=ListRecords&metadataPrefix=oai_dc`); o.records = l.records; o.sets = l.sets; o.types = (l.dc || []).filter((v) => v.startsWith('type')); return o;
    };

    for (const p of PARTS) {
        if (p !== 'seed' && !S.s) { log('no seed for this PROBE_RUN'); return; }
        const b = await launch(app); page = b.page; close = b.close;
        try { fact(p, await P[p]()); } catch (e) { log(`part ${p} FAILED:`, flat(e.message, 600)); record('k4-facts', {[`died-${p}`]: flat(e.stack, 1200)}, {merge: true}); await snap(`died-${p}`).catch(() => {}); }
        save(); await close();
    }
    void note;
});
