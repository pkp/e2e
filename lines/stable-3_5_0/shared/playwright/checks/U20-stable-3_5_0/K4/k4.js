// U20 on stable-3_5_0, claim check chunk K4: a press's book, chapter and file pages {OMP}.
// Spec: lines/stable-3_5_0/docs/specs/U20-search-engine-metadata-and-analytics.md, Fields (what the two tag tables say of a press),
// Rule 12's press sentences, Rules 16 and 17, Settings 15, register OMP3, OMP5, OMP7 (retired OMP1, OMP2, OMP6), note td10.
//
// PART= one or more of (comma separated; default all, this order). `seed` writes k4-state-<run>-omp.json, which every later part
// reads, so a part runs again alone under the same PROBE_RUN; RESEED=1 seeds afresh.
//   seed      P (English and French, DOIs for "Monographs" and "Chapters"): full ("URL Path", series with both ISSNs, eleven formats, three
//             chapters), printed (series with a print ISSN alone), edited (an edited volume whose chapter has a license of its own).
//             N (one language, no DOIs): bare (no "URL Path", no series). D1, D3: DOIs for "Monographs" alone, and for
//             "Monographs", "Chapters" and "Files". R: "Users must be registered and log in to view open access content."
//   read      full's book page, chapter pages and every file's view page, signed out, in English and French; every address the tags
//             name followed (td10); "DC.Identifier.URI" followed (OMP5); printed, edited, bare
//   levels    the same three pages as each permission level; the file for sale opened by a visitor, a Reader and the manager
//   press     every file link of the book's page and of a chapter's page pressed, signed out
//   chapter   a contributor added to full, given to chapter three; chapter one's window left with a change unsaved, three ways out;
//             its abstract changed, read at the next load; edited given a license of its own, beside its chapter's
//   dates     "Publication Dates" both ways, and the page of a book where nobody chose (N's)
//   formats   a second whole-book PDF in "PDF" (its ISBN), an EPUB and an XML file uploaded; read
//   series    the series' "Online ISSN" emptied and typed again
//   box       Settings 15 on N's book: "Add Chapter" as it opens, saved unticked, ticked, unticked: book page, chapter address, sitemap
//   viewers   N: "PDF.js PDF Viewer" and "HTML Monograph File" unticked in turn and together: links pressed, file addresses opened
//   doi       D1 and D3: the DOI tags of each page
//   restrict  R: the file addresses as a visitor and as a Reader
//   urn       a press with the URN plugin set up on screen ("Monographs", "Chapters", "Files"), URNs assigned on screen: OMP7
//   version   N's book given a second version, published: its pages and files, and the first version's chapter page and file pages
//   made      a press made on "Create Press": its plugin rows
//   control   {OJS OPS} read-only: the press's addresses typed on a journal and a preprint server
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U20-stable-3_5_0 PROBE_AGENT=ccK4 bin/app-lock.sh shared omp -- \
//     node bin/probe.js omp lines/stable-3_5_0/shared/playwright/checks/U20-stable-3_5_0/K4/k4.js
//   twice, PROBE_RUN s1 then s2; then PART=control on ojs and on ops, twice each. The part `urn` uses the library beside
//   shared/playwright/checks/issues/book-file-page-urn-missing/walk.js. No assertions: the script records, the reader judges
//   (k4-facts-<run>-<app>.json, one snapshot per screen).
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, outFile, outDir} = require('../../../probe');

const ROOT = path.resolve(__dirname, '../../../../../../..');
const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'read', 'levels', 'press', 'chapter', 'dates', 'formats', 'series', 'box', 'viewers', 'doi', 'restrict', 'urn', 'version', 'made', 'control'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php\//, '');

/** Every tag the two plugins and the version rules write, in source order; and the name of every other meta and link of the head. */
function headTags(html) {
    const head = (html.match(/<head[\s\S]*?<\/head>/i) || [''])[0]; const out = []; const others = [];
    for (const m of head.matchAll(/<(meta|link)\b[^>]*>/gi)) {
        const attr = (n) => { const x = m[0].match(new RegExp(`\\s${n}\\s*=\\s*"([^"]*)"`, 'i')); return x ? x[1] : null; };
        const name = attr('name'); const r = attr('rel');
        if (name && /^(citation_|gs_|DC\.|robots$)/i.test(name)) out.push(`${name}${attr('xml:lang') ? `[${attr('xml:lang')}]` : ''}${attr('scheme') ? `{${attr('scheme')}}` : ''}=${attr('content')}`);
        else if (r && /^(schema\.DC|canonical)$/i.test(r)) out.push(`${r}->${attr('href')}`);
        else others.push(name || r || flat(m[0], 60));
    }
    return {out, others};
}
const only = (tags, re) => (tags || []).filter((x) => re.test(x));

forEachApp(async (app) => {
    const isOMP = app.name === 'omp';
    const STATE = outFile('k4-state.json');
    const S = !process.env.RESEED && fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};
    const keep = () => { if (isOMP) fs.writeFileSync(STATE, JSON.stringify(S, null, 1)); };
    const fact = (k, v) => { record('k4-facts', {[k]: v}, {merge: true}); console.log(`[k4 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 400)); };
    const {page, close} = await launch(app); const guest = await launch(app); const g = guest.page;
    const asked = []; page.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    const bad = []; for (const [w, p] of [['signed in', page], ['visitor', g]]) { p.on('response', (r) => { if (r.status() >= 400) bad.push(`${w}: ${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 160)}`); }); p.on('pageerror', (e) => bad.push(`${w}: script ${flat(e.message, 120)}`)); }
    const snap = async (name, p = page, extra = {}, png = false) => { const s = await screen(p).catch((e) => ({error: flat(e.message)})); record(`k4-${name}`, {...s, ...extra}); if (png) await shot(p, `k4-${name}`).catch(() => {}); return s; };
    const wait = async (ms = 700, p = page) => { await idle(p); await sleep(ms); await idle(p); };
    const parts = {};
    async function part(name, fn, when = isOMP) {
        if (!PARTS.includes(name) || !when) return;
        const t0 = Date.now(); const o = {}; const b0 = bad.length; const a0 = asked.length;
        try { await fn(o); parts[name] = {ok: true}; } catch (e) { parts[name] = {ok: false, error: flat(e.stack, 900)}; console.log(`[${name} FAILED]`, parts[name].error); await snap(`zz-failed-${name}`, page, {}, true); }
        parts[name].s = Math.round((Date.now() - t0) / 1000); o.bad = [...new Set(bad.slice(b0))]; o.asked = asked.slice(a0); keep();
        fact(name, o); record('k4-summary', parts, {merge: true});
    }
    async function step(o, k, fn) { try { o[k] = await fn(); } catch (e) { o[k] = {FAILED: flat(e.message, 500)}; await snap(`zz-step-${k}`, page, {}, true); console.log(`[step ${k} FAILED]`, flat(e.message, 300)); } keep(); return o[k]; }

    // ------------------------------------------------------------------ seeding
    async function world(key, extra = {}, users = []) {
        const p = tag(`u20k4${RUN}${key}`); const {context = {}, ...rest} = extra;
        const people = [['mg', 'manager', {givenName: 'Mona', familyName: 'Manager'}], ['au', 'author', {givenName: 'Ada', familyName: 'Author', affiliation: 'Harbour University'}], ['rd', 'reader', {givenName: 'Rita', familyName: 'Reader'}], ...users];
        const r = await app.api.createContext({tag: p, context: {name: `K4 ${key} press`, acronym: 'KFR', country: 'CA', ...context}, users: people.map(([k, role, n]) => ({username: `${p}${k}`, roles: [role], ...n})), ...rest});
        note(`K4 [${app.name}] ${RUN} ${key}: scratch context ${p}`);
        return {path: p, id: r.contextId, subs: {}};
    }
    async function sub(C, key, spec = {}) {
        const r = await app.api.createSubmission({tag: `${C.path}s${Object.keys(C.subs).length}`, context: C.path, submitter: `${C.path}au`, title: `${key} ${C.path}`, decisions: ['skipExternalReview', 'sendToProduction'], published: true, ...spec});
        C.subs[key] = {id: r.submissionId, pub: r.publicationId, formats: r.publicationFormats, chapters: r.chapters}; keep(); await sleep(1100);
        return C.subs[key];
    }
    const cu = (C, p = '', l = '') => app.url(`/index.php/${C.path || C}${l ? `/${l}` : ''}${p}`);
    const dbRows = (q) => String(sql(app, q)).split('\n').filter(Boolean);
    const BOOK = 'Book Manuscript'; const CHAP = 'Chapter Manuscript';

    // ------------------------------------------------------------------ the page source, addresses followed
    async function source(name, url, {p = g, png = false} = {}) {
        const hops = []; const dl = []; const on = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === p.mainFrame()) hops.push(`${r.status()} ${rel(r.url())}`); } catch (e) { /* gone */ } }; const onD = (d) => { dl.push(d.suggestedFilename()); d.cancel().catch(() => {}); };
        p.on('response', on); p.on('download', onD); let r = null; let err; try { r = await p.goto(url); } catch (e) { err = flat(e.message, 200); } await idle(p).catch(() => {}); p.off('response', on); p.off('download', onD);
        const html = r ? await r.text().catch(() => '') : ''; const {out, others} = headTags(html);
        const show = async (sel) => (await p.locator(sel).allInnerTexts().catch(() => [])).map((x) => flat(x, 200)).filter(Boolean);
        const o = {hops, err, saved: dl[0], landed: rel(p.url()), title: await p.title().catch(() => null), h1: flat(await p.locator('h1').first().innerText({timeout: 800}).catch(() => null), 160), tags: out, others: [...new Set(others)],
            shown: {authors: await show('.authors'), published: await show('.item.date_published'), license: await show('.item.license, .item.copyright'), chapters: await show('.item.chapters li')},
            links: [...new Set(await p.locator('a[href]').evaluateAll((l) => l.map((e) => `${e.innerText.replace(/\s+/g, ' ').trim().slice(0, 60)} -> ${e.getAttribute('href')}`)).catch(() => []))].filter((x) => /\/catalog\/(view|download|book)\//.test(x)).map((x) => x.replace(/https?:\/\/[^/]+\/index\.php\//, ''))};
        await snap(name, p, {source: o}, png); return o;
    }
    async function follow(url, p = g) {
        const hops = []; const dl = []; const onR = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === p.mainFrame()) hops.push(`${r.status()} ${(r.headers()['content-type'] || '').split(';')[0]} ${flat(r.headers()['content-disposition'] || '', 60)} ${rel(r.url())}`); } catch (x) { /* gone */ } }; const onD = (d) => { dl.push(d.suggestedFilename()); d.cancel().catch(() => {}); };
        await p.goto('about:blank'); p.on('response', onR); p.on('download', onD); await p.goto(url).catch(() => {}); await idle(p).catch(() => {}); await sleep(600); p.off('response', onR); p.off('download', onD);
        const o = {url: rel(url), hops, saved: dl[0], landed: rel(p.url())};
        if (!dl.length) Object.assign(o, {h1: flat(await p.locator('h1').first().innerText({timeout: 800}).catch(() => null), 100), body: flat(await p.locator('body').innerText({timeout: 800}).catch(() => null), 200), pressAround: await p.locator('.pkp_structure_head, header.pkp_structure_head, .pkp_structure_footer_wrapper').count().catch(() => null)});
        return o;
    }
    const FILES = /^(citation_pdf_url|citation_fulltext_html_url)=/;
    const value = (t) => t.replace(/^[^=]*=/, '').replace(/&amp;/g, '&');
    const urlOf = (l) => app.url(`/index.php/${l.split(' -> ')[1].replace(/^\/index\.php\//, '')}`);
    const views = (o) => o.links.filter((l) => /\/catalog\/view\//.test(l)); const chapters = (o) => o.links.filter((l) => /\/chapter\/\d+/.test(l) && !/\/version\//.test(l));
    const fileName = (C, key, l) => { const id = Number(l.split('/').pop()); const f = (C.subs[key].formats || []).find((x) => x.submissionFileId === id); return f ? (typeof f.name === 'string' ? f.name : JSON.stringify(f.name)) : `file ${id}`; };
    /** A book's page, its chapters' pages and the view page of every file any of them links, signed out. */
    async function readBook(k, C, key, at, {l = '', png = false, files = true} = {}) {
        const o = {}; const b = o.book = await source(`${k}-book`, cu(C, `/catalog/book/${at}`, l), {png}); o.chapters = {}; const links = new Map(views(b).map((x) => [x.split(' -> ')[1], ['book', x]]));
        for (const [i, c] of chapters(b).entries()) { const x = await source(`${k}-chapter${i + 1}`, urlOf(c), {png}); o.chapters[c.split(' -> ')[0]] = x; for (const v of views(x)) { const h = v.split(' -> ')[1]; if (links.has(h)) links.get(h)[0] += `, ${c.split(' -> ')[0]}`; else links.set(h, [c.split(' -> ')[0], v]); } }
        o.files = {}; if (files) for (const [h, [from, v]] of links) { const n = fileName(C, key, h); const x = await source(`${k}-file-${n.replace(/\W+/g, '')}`, urlOf(v)); o.files[n] = {from, link: v, ...x, links: undefined, shown: undefined}; }
        return o;
    }
    const brief = (r, re) => ({book: only(r.book.tags, re), chapters: Object.fromEntries(Object.entries(r.chapters).map(([k, x]) => [k, only(x.tags, re)])), files: Object.fromEntries(Object.entries(r.files).map(([k, x]) => [k, x.saved ? `saved ${x.saved}` : only(x.tags, re)]))});

    // ------------------------------------------------------------------ signing in, settings, the workflow window
    const as = async (C, who) => { await signIn(page, `${C.path}${who}`, {contextPath: C.path}); await idle(page); };
    async function settings(C, slug, tabs) { await page.goto('about:blank'); await page.goto(cu(C, `/management/settings/${slug}`)); await wait(400); for (const t of tabs) { await page.locator(`[id="${t}-button"]`).first().click({timeout: T}); await wait(500); } }
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const body = () => panel().locator('[data-cy="workflow-primary-items"]');
    async function openWf(C, key) {
        await page.goto('about:blank'); await page.goto(cu(C, `/dashboard/editorial?workflowSubmissionId=${C.subs[key].id}`)); await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: T}).catch(() => {}); await wait(500);
    }
    async function at(C, key, name) { await openWf(C, key); await panel().locator('nav a').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)}).last().click({timeout: T}); await wait(1000); }
    const post = (re) => page.waitForResponse((r) => r.request().method() !== 'GET' && re.test(r.url()), {timeout: T}).catch(() => null);

    // ------------------------------------------------------------------ the "Chapters" page and its window
    const form = () => page.locator('form#editChapterForm').last(); const cwin = () => page.locator('[role="dialog"]').filter({has: page.locator('form#editChapterForm')}).last();
    async function chapterWindow(C, key, title) {
        await at(C, key, 'Chapters'); if (title) await body().locator('a.pkp_linkaction_editChapter').filter({hasText: title}).first().click(); else await body().getByRole('link', {name: 'Add Chapter', exact: true}).first().click();
        await form().locator('input[name="title[en]"]').waitFor({timeout: T}); await wait(900);
    }
    async function saveChapter(name) { const w = post(/update-chapter/); await form().getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await wait(1500); const s = await snap(name); return {status: r && r.status(), notices: s.notices, open: await form().isVisible().catch(() => false)}; }
    const boxRead = async () => { const b = form().locator('input[name="isPageEnabled"]'); return {ticked: await b.isChecked(), label: flat(await b.locator('xpath=ancestor::li[1]').innerText().catch(() => null), 200), note: await form().getByText('This chapter will always be shown on its own page').count()}; };

    // ------------------------------------------------------------------ the "Publication Formats" page
    const kind = '(?![a-z])'; const fblock = (name) => body().locator('tbody.category_grid_body').filter({has: page.locator('tr.gridRow .label', {hasText: new RegExp(`^\\s*${name}${kind}`)})}).first();
    const fhead = (name) => fblock(name).locator('tr.gridRow').filter({has: page.locator('.onix_code')}).first(); const ffiles = (name) => fblock(name).locator('tr.gridRow').filter({has: page.locator('a.pkp_linkaction_downloadFile')});
    const formats = async (C, key) => { await at(C, key, 'Publication Formats'); await body().locator('.onix_code').first().waitFor({timeout: T}); await wait(400); };
    async function upload(C, key, format, file, genre = BOOK) {
        await formats(C, key); await fhead(format).locator('a').filter({hasText: /^\s*Change File\s*$/}).click(); const w = page.getByRole('dialog').filter({has: page.locator('div[id^="fileUploadWizard"]')}).last(); const sel = w.locator('select[id^="genreId"]'); await sel.waitFor({timeout: T}); await wait(500);
        const o = {revise: await w.locator('select[id^="revisedFileId"]').count()}; await sel.selectOption({label: genre}); await w.locator('input[type="file"]').setInputFiles(file); const next = w.getByRole('button', {name: 'Continue', exact: true});
        await page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => b.innerText.trim() === 'Continue' && !b.disabled && b.offsetParent), null, {timeout: T}); await wait(700); await next.click(); await wait(1500); await next.click(); await wait(1500); await w.getByRole('button', {name: 'Complete', exact: true}).click(); await wait(2000);
        await formats(C, key); const row = ffiles(format).filter({hasText: path.basename(file)}).first(); o.row = flat(await row.innerText(), 160);
        await row.locator('a').filter({hasText: /^\s*(Set Terms|Not Available|Open Access|Direct Sales)\s*$/}).first().click(); const f = page.locator('form#approvedProofForm'); await f.waitFor({timeout: T}); await wait(500); await f.locator('input[name="salesType"][value="openAccess"]').check(); await f.getByRole('button', {name: 'Save', exact: true}).click(); await wait(1500);
        await snap(`f-uploaded-${path.extname(file).slice(1)}`); o.after = flat(await ffiles(format).filter({hasText: path.basename(file)}).first().innerText(), 160); return o;
    }

    // ------------------------------------------------------------------ the Plugins tab
    const pRow = (name) => page.locator('tr.gridRow').filter({hasText: name}).first(); const DC = 'Dublin Core Indexing Plugin'; const GS = 'Google Scholar Indexing Plugin'; const PDFJS = 'PDF.js PDF Viewer'; const HTMLF = 'HTML Monograph File';
    async function openPlugins(C) { await settings(C, 'website', ['plugins']); await pRow(GS).waitFor({state: 'visible', timeout: T}); await wait(500); }
    const ticked = (name) => pRow(name).getByRole('checkbox').first().isChecked();
    async function setPlugin(C, name, on) {
        await openPlugins(C); const o = {was: await ticked(name)}; if (o.was === on) return o; const w = post(/plugin-grid\/(enable|disable)/); await pRow(name).getByRole('checkbox').first().click({noWaitAfter: true}); await sleep(1200);
        if (!on) { const d = page.locator('[role="dialog"]:visible').last(); o.window = flat(await d.innerText(), 200); await d.getByRole('button', {name: 'OK', exact: true}).click(); } const r = await w; o.answer = r && r.status(); await sleep(900); o.notices = (await screen(page)).notices; await openPlugins(C); o.now = await ticked(name); return o;
    }

    // ------------------------------------------------------------------ a file link pressed
    async function pressLink(name, from, l, p = g) {
        await p.goto(from); await idle(p); const h = l.split(' -> ')[1]; const hops = []; const dl = []; const onR = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === p.mainFrame()) hops.push(`${r.status()} ${rel(r.url())}`); } catch (x) { /* gone */ } }; const onD = (d) => { dl.push(d.suggestedFilename()); d.cancel().catch(() => {}); };
        p.on('response', onR); p.on('download', onD); await p.locator(`a[href$="${h}"]`).first().click({timeout: 10_000}); await sleep(1500); await idle(p).catch(() => {}); await sleep(700); p.off('response', onR); p.off('download', onD);
        const o = {link: l, hops, saved: dl[0], landed: rel(p.url()), title: await p.title(), bar: flat(await p.locator('header.header_viewable_file').innerText({timeout: 700}).catch(() => null), 160)}; await snap(name, p, {pressed: o}); return o;
    }

    try {
        // ============================================================ seed
        await part('seed', async (o) => {
            if (S.seeded && !process.env.RESEED) { o.kept = true; return; }
            const two = {primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']};
            const doi = (enabledDoiTypes) => ({enableDois: true, doiPrefix: '10.1234', enabledDoiTypes, doiCreationTime: 'publication'});
            S.P = await world('p', {context: {...two, name: {en: 'Sea Press', fr_CA: 'Presses de mer'}}, ...doi(['publication', 'chapter']), metadata: Object.fromEntries(['keywords', 'subjects', 'citations'].map((k) => [k, 'enable'])),
                series: [{path: 'both', title: 'Both Series', onlineIssn: '1234-5679', printIssn: '0317-8471'}, {path: 'print', title: 'Print Series', printIssn: '0317-8471'}]},
            [['ed', 'sectionEditor', {givenName: 'Edda', familyName: 'Editor'}], ['ce', 'copyeditor', {givenName: 'Cora', familyName: 'Copy'}], ['rv', 'externalReviewer', {givenName: 'Rolf', familyName: 'Review'}]]); keep();
            await sub(S.P, 'full', {title: {en: 'Sea study', fr_CA: 'Étude de mer'}, subtitle: {en: 'tides and shores', fr_CA: 'marées et rivages'}, abstract: {en: '<p>The book abstract.</p>', fr_CA: '<p>Le résumé du livre.</p>'}, keywords: {en: ['tides'], fr_CA: ['marées']}, subjects: {en: ['oceanography']}, citationsRaw: 'Alpha, A. (2020). First reference.\nBeta, B. (2021). Second reference.',
                urlPath: 'sea-study', series: 'both', dateSubmitted: '2024-02-01', datePublished: '2024-03-05', enableChapterPublicationDates: true,
                publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: BOOK, urlPath: 'pdf', identificationCodes: [{type: 'ISBN-13 (15)', value: '9780306406157'}, {type: 'ISBN-10 (Discontinued)', value: '0306406152'}]}, {name: 'PDF Two', file: 'replacement.pdf', genre: BOOK}, {name: 'HTML', file: 'article.html', genre: BOOK}, {name: 'Notes', file: 'notes.md'}, {name: 'Sold PDF', file: 'article.pdf', genre: BOOK, price: '25'},
                    {name: 'Chapter PDF', file: 'article.pdf', genre: CHAP, identificationCodes: [{type: 'ISBN-13 (15)', value: '9781861972712'}]}, {name: 'Chapter HTML', file: 'article.html', genre: CHAP}, {name: 'Second Chapter PDF', file: 'article.pdf', genre: CHAP}, {name: 'Withheld', file: 'article.pdf', genre: BOOK, available: false, identificationCodes: [{type: 'ISBN-13 (15)', value: '9783161484100'}]}, {name: 'Paper', physical: true, identificationCodes: [{type: 'ISBN-13 (15)', value: '9780131103627'}]}, {name: 'Remote', urlRemote: 'https://example.org/remote'}],
                chapters: [{title: {en: 'Chapter One Tides', fr_CA: 'Chapitre un'}, subtitle: 'first part', abstract: {en: 'The chapter abstract.', fr_CA: 'Le résumé du chapitre.'}, page: true, pages: '5-9', datePublished: '2023-11-02', authors: [`${S.P.path}au`], files: ['publicationFormats.5', 'publicationFormats.6']}, {title: 'Chapter Two Waves', datePublished: '2023-12-04', authors: [`${S.P.path}au`], files: ['publicationFormats.7']}, {title: 'Chapter Three Calm', page: true}]});
            await sub(S.P, 'printed', {title: 'Printed book', abstract: '<p>Printed abstract.</p>', series: 'print', publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: BOOK}]});
            await sub(S.P, 'edited', {title: 'Edited book', workType: 'editedVolume', chapters: [{title: 'Licensed chapter', page: true, licenseUrl: 'https://creativecommons.org/licenses/by/4.0'}]});
            S.N = await world('n', {context: {name: 'Shore Press'}}); keep();
            await sub(S.N, 'bare', {title: 'Bare book', publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: BOOK}, {name: 'HTML', file: 'article.html', genre: BOOK}, {name: 'Notes', file: 'notes.md'}, {name: 'Chapter PDF', file: 'replacement.pdf', genre: CHAP}], chapters: [{title: 'Only chapter', page: true, files: ['publicationFormats.3']}]});
            for (const [k, types] of [['D1', ['publication']], ['D3', ['publication', 'chapter', 'file']]]) { S[k] = await world(k.toLowerCase(), {context: {name: `Number Press ${k}`}, ...doi(types)}); keep(); await sub(S[k], 'book', {title: 'Numbered book', publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: BOOK}, {name: 'Chapter PDF', file: 'replacement.pdf', genre: CHAP}], chapters: [{title: 'Numbered chapter', page: true, files: ['publicationFormats.1']}]}); }
            S.R = await world('r', {context: {name: 'Closed Press'}, restrictMonographAccess: true}); keep();
            await sub(S.R, 'book', {title: 'Closed book', publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: BOOK}, {name: 'HTML', file: 'article.html', genre: BOOK}]});
            S.seeded = true; for (const k of ['P', 'N', 'D1', 'D3', 'R']) o[k] = S[k];
        });
        const {P, N} = S; if (isOMP && !(P && N && S.seeded)) throw new Error('no state: run the seed part');

        // ============================================================ read
        await part('read', async (o) => {
            await step(o, 'full', () => readBook('r-full', P, 'full', 'sea-study', {png: true}));
            await step(o, 'followed', async () => { const r = {}; const all = [['book', o.full.book], ...Object.entries(o.full.chapters)]; for (const [k, x] of all) { r[k] = []; for (const t of only(x.tags, FILES)) r[k].push({tag: t.split('=')[0], file: fileName(P, 'full', t), ...(await follow(value(t)))}); } await snap('r-html-shown', g); return r; });
            await step(o, 'uri', async () => { const r = {}; for (const [n, x] of Object.entries(o.full.files)) { const u = only(x.tags, /^DC\.Identifier\.URI=/)[0]; if (!u) continue; const y = await source(`r-uri-${n.replace(/\W+/g, '')}`, value(u)); r[n] = {uri: rel(value(u)), hops: y.hops, h1: y.h1, tags: only(y.tags, /^DC\.(Identifier|Type|Title)/)}; } return r; });
            await step(o, 'languages', async () => { const r = {}; const [e, f] = [await readBook('r-en', P, 'full', 'sea-study', {l: 'en'}), await readBook('r-fr', P, 'full', 'sea-study', {l: 'fr_CA'})]; const cmp = (a, b) => ({en: a.tags.filter((x) => !b.tags.includes(x)), fr: b.tags.filter((x) => !a.tags.includes(x))}); r.book = cmp(e.book, f.book); const [ec, fc] = [Object.values(e.chapters), Object.values(f.chapters)]; r.chapters = ec.map((x, i) => fc[i] && cmp(x, fc[i])); r.files = Object.fromEntries(Object.keys(e.files).map((k) => [k, f.files[k] && cmp(e.files[k], f.files[k])])); return r; });
            await step(o, 'printed', () => readBook('r-printed', P, 'printed', P.subs.printed.id)); await step(o, 'edited', () => readBook('r-edited', P, 'edited', P.subs.edited.id, {png: true})); await step(o, 'bare', () => readBook('r-bare', N, 'bare', N.subs.bare.id));
            await step(o, 'chapterTwoTyped', () => source('r-chapter-two-typed', cu(P, `/catalog/book/sea-study/chapter/${P.subs.full.chapters[1].id}`)));
            o.stored = {files: dbRows(`select submission_file_id, assoc_id, (select mimetype from files f where f.file_id=sf.file_id), (select setting_value from submission_file_settings x where x.submission_file_id=sf.submission_file_id and setting_name='chapterId') from submission_files sf where submission_id=${P.subs.full.id} order by 1`), dois: dbRows(`select chapter_id, (select doi from dois d where d.doi_id=c.doi_id) from submission_chapters c where publication_id=${P.subs.full.pub} order by 1`), license: dbRows(`select setting_name, setting_value from publication_settings where publication_id=${P.subs.edited.pub} and setting_name ilike '%licen%'`)};
        });

        // ============================================================ levels
        await part('levels', async (o) => {
            const b = await source('l-visitor-book', cu(P, '/catalog/book/sea-study', 'en')); const c = chapters(b)[0]; const v = [...views(b), ...views(await source('l-visitor-chapter', urlOf(c)))]; const pick = (n) => v.find((l) => fileName(P, 'full', l) === n);
            const urls = {book: cu(P, '/catalog/book/sea-study', 'en'), chapter: urlOf(c), file: urlOf(pick('PDF')), chapterFile: urlOf(pick('Chapter PDF'))}; const base = {}; for (const [k, u] of Object.entries(urls)) base[k] = JSON.stringify((await source(`l-visitor-${k}`, u)).tags);
            for (const who of ['rd', 'au', 'rv', 'ce', 'ed', 'mg', 'admin']) await step(o, who, async () => { if (who === 'admin') { await signIn(page, 'admin'); await idle(page); } else await as(P, who); const r = {}; for (const [k, u] of Object.entries(urls)) { const x = await source(`l-${who}-${k}`, u, {p: page}); r[k] = {n: x.tags.length, same: JSON.stringify(x.tags) === base[k]}; } return r; });
            const sold = P.subs.full.formats.find((f) => /Sold/.test(JSON.stringify(f.name))); const su = cu(P, `/catalog/download/sea-study/${sold.id}/${sold.submissionFileId}`); const sv = cu(P, `/catalog/view/sea-study/${sold.id}/${sold.submissionFileId}`);
            await step(o, 'sold', async () => { const r = {link: b.links.filter((l) => l.endsWith(`/${sold.submissionFileId}`)), visitor: [await follow(su), await follow(sv)]}; await snap('l-sold-visitor', g); for (const who of ['rd', 'mg']) { await as(P, who); r[who] = [await follow(su, page), await follow(sv, page)]; await snap(`l-sold-${who}`); } return r; });
        });

        // ============================================================ press
        await part('press', async (o) => {
            const url = cu(P, '/catalog/book/sea-study', 'en'); const b = await source('b-book', url); const c = chapters(b)[0]; const ch = await source('b-chapter', urlOf(c)); o.book = {}; o.chapter = {};
            for (const l of views(b)) await step(o.book, fileName(P, 'full', l), () => pressLink(`b-pressed-${fileName(P, 'full', l).replace(/\W+/g, '')}`, url, l));
            for (const l of views(ch)) await step(o.chapter, fileName(P, 'full', l), () => pressLink(`b-pressed-ch-${fileName(P, 'full', l).replace(/\W+/g, '')}`, urlOf(c), l));
        });

        // ============================================================ chapter
        await part('chapter', async (o) => {
            await as(P, 'mg'); const cRE = /author|Creator|Title|title|bstract|Description/;
            await step(o, 'contributor', async () => {
                await at(P, 'full', 'Contributors'); await page.locator('.listPanel--contributor').getByRole('button', {name: 'Add Contributor', exact: true}).click(); const d = page.getByRole('dialog', {name: 'Add Contributor'}); await d.waitFor({timeout: T}); await wait(800);
                await d.locator('input[name="givenName-en"]').fill('Bo'); await d.locator('input[name="familyName-en"]').fill('Second'); await d.locator('input[name="email"]').fill(`bo${P.path}@mail.test`); await d.locator('select[name="country"]').selectOption({label: 'Canada'}); const r1 = d.getByRole('radio', {name: 'Author', exact: true}); if (await r1.count()) await r1.check();
                const w = post(/\/contributors/); await d.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await wait(1200); await snap('c-contributors'); return {status: r && r.status()};
            });
            await step(o, 'give', async () => { await chapterWindow(P, 'full', 'Chapter Three Calm'); const r = {box: await boxRead(), text: flat(await form().innerText(), 900)}; await snap('c-three-window', page, {}, true); const li = form().locator('li').filter({hasText: 'Bo Second'}).getByRole('checkbox'); r.wasTicked = await li.isChecked(); await li.check(); r.save = await saveChapter('c-three-saved'); return r; });
            await step(o, 'read', async () => brief(await readBook('c-given', P, 'full', 'sea-study'), cRE));
            const title = () => form().locator('input[name="title[en]"]');
            for (const [k, blur, way] of [['cancelCaretIn', false, 'Cancel'], ['cancelCaretOut', true, 'Cancel'], ['closeCaretIn', false, 'Close'], ['closeCaretOut', true, 'Close']]) await step(o, k, async () => {
                await chapterWindow(P, 'full', 'Chapter One Tides'); const n = asked.length; await title().click(); await page.keyboard.press('End'); await page.keyboard.type(' UNSAVED'); if (blur) { await page.keyboard.press('Tab'); await sleep(400); }
                if (way === 'Cancel') await form().getByRole('link', {name: 'Cancel', exact: true}).click(); else await cwin().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(2000); const s = await snap(`c-${k}`); const r = {asked: asked.slice(n), stillOpen: await form().isVisible().catch(() => false), notices: s.notices}; await at(P, 'full', 'Chapters'); r.list = (await body().locator('a.pkp_linkaction_editChapter').allInnerTexts()).map((x) => flat(x, 80)); return r;
            });
            await step(o, 'abstract', async () => { await chapterWindow(P, 'full', 'Chapter One Tides'); const id = await form().locator('textarea[name="abstract[en]"]').getAttribute('id'); await page.waitForFunction((i) => !!window.tinymce?.get(i)?.initialized, id, {timeout: T}); await sleep(500); await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.press('Backspace'); await page.keyboard.type('Salt & sand (P<0.01).'); await sleep(400); const typed = await page.evaluate((i) => window.tinymce.get(i).getContent(), id); return {typed, save: await saveChapter('c-abstract-saved'), read: brief(await readBook('c-abstract', P, 'full', 'sea-study'), /bstract|Description/)}; });
            await step(o, 'license', async () => {
                const read = async (k) => { const x = await readBook(`c-license-${k}`, P, 'edited', P.subs.edited.id, {l: 'en', png: true}); return {tags: brief(x, /Rights/), shown: {book: x.book.shown.license, chapter: Object.values(x.chapters).map((y) => y.shown.license)}}; }; const r = {before: await read('before')};
                await at(P, 'edited', 'Permissions & Disclosure'); const id = 'publicationLicense-licenseUrl-control'; const f = page.locator(`[id="${id}"]`).last(); await f.waitFor({timeout: T}); const fm = page.locator('form').filter({has: f}).first(); if (await f.isDisabled()) { await fm.locator('.pkpFormField').filter({has: page.locator(`[id="${id}"]`)}).getByRole('button', {name: 'Override'}).click(); await sleep(400); }
                await f.fill('https://creativecommons.org/licenses/by-nc/4.0'); const w = post(/\/publications\/\d+/); await fm.getByRole('button', {name: 'Save', exact: true}).click(); const x = await w; r.status = x && x.status(); await wait(1200); await snap('c-license-saved'); r.after = await read('after'); return r;
            });
        });

        // ============================================================ dates
        await part('dates', async (o) => {
            const D = /date|Date/; const choice = async (C, key) => { await openWf(C, key); await panel().locator('nav a').filter({hasText: /^\s*Publication Dates\s*$/}).last().click({timeout: T}); await wait(1000); const r = page.locator('input[name="enableChapterPublicationDates"]'); await r.first().waitFor({timeout: T}); return {labels: (await r.locator('xpath=ancestor::label[1]').allInnerTexts()).map((x) => flat(x, 120)), chosen: await r.evaluateAll((l) => l.map((e) => e.checked))}; };
            await as(P, 'mg'); o.on = brief(await readBook('d-on', P, 'full', 'sea-study'), D);
            for (const [k, i] of [['off', 0], ['onAgain', 1]]) await step(o, k, async () => { const r = {before: await choice(P, 'full')}; await page.locator('input[name="enableChapterPublicationDates"]').nth(i).check(); const w = post(/\/submissions\/\d+/); await page.locator('form').filter({has: page.locator('input[name="enableChapterPublicationDates"]')}).first().getByRole('button', {name: 'Save', exact: true}).click(); const x = await w; r.status = x && x.status(); await wait(1200); await snap(`d-${k}-saved`); r.reopened = await choice(P, 'full'); r.tags = brief(await readBook(`d-${k}`, P, 'full', 'sea-study'), D); return r; });
            await as(N, 'mg'); await step(o, 'nobodyChose', async () => { const r = await choice(N, 'bare'); await snap('d-nobody-chose'); await chapterWindow(N, 'bare', 'Only chapter'); r.dateBox = await form().locator('input[name^="datePublished"]').count(); await snap('d-nobody-chose-chapter'); return r; });
        });

        // ============================================================ formats
        await part('formats', async (o) => {
            const F = /citation_isbn|citation_pdf_url|citation_fulltext_html_url|DC\.Identifier/; const dir = outDir(); const epub = path.join(dir, 'k4-book.epub'); const xml = path.join(dir, 'k4-text.xml'); const second = path.join(dir, 'k4-second.pdf');
            execFileSync('python3', ['-I', '-c', "import sys,zipfile\nz=zipfile.ZipFile(sys.argv[1],'w')\nz.writestr(zipfile.ZipInfo('mimetype'),'application/epub+zip',compress_type=zipfile.ZIP_STORED)\nz.writestr('META-INF/container.xml','<?xml version=\"1.0\"?><container version=\"1.0\" xmlns=\"urn:oasis:names:tc:opendocument:xmlns:container\"><rootfiles/></container>')\nz.close()", epub]);
            fs.writeFileSync(xml, '<?xml version="1.0" encoding="UTF-8"?>\n<book><title>K4 text</title></book>\n'); fs.copyFileSync(path.join(ROOT, 'lines/stable-3_5_0/apps/omp/playwright/fixtures/files/replacement.pdf'), second);
            o.before = brief(await readBook('f-before', P, 'full', 'sea-study'), F); await as(P, 'mg'); await formats(P, 'full'); await snap('f-formats', page, {}, true); o.rows = (await body().locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 160));
            for (const [k, fmt, file] of [['secondPdf', 'PDF', second], ['epub', 'PDF Two', epub], ['xml', 'HTML', xml]]) await step(o, k, () => upload(P, 'full', fmt, file));
            await step(o, 'after', async () => brief(await readBook('f-after', P, 'full', 'sea-study', {png: true}), F));
            o.stored = dbRows(`select submission_file_id, assoc_id, (select mimetype from files f where f.file_id=sf.file_id), direct_sales_price from submission_files sf where submission_id=${P.subs.full.id} order by 1`);
            await step(o, 'followed', async () => { const r = []; for (const t of only((await source('f-followed-book', cu(P, '/catalog/book/sea-study'))).tags, FILES)) r.push({tag: t.split('=')[0], ...(await follow(value(t)))}); return r; });
        });

        // ============================================================ series
        await part('series', async (o) => {
            const I = /ISSN|issn/; const {SeriesTab} = require(path.join(ROOT, 'lines/stable-3_5_0/apps/omp/playwright/pages/SeriesPages.js')); await as(P, 'mg');
            const set = async (online, name) => { const t = new SeriesTab(page, P.path); await t.goto(); const w = await t.openEdit('Both Series'); const r = {was: [await w.box('onlineIssn').inputValue(), await w.box('printIssn').inputValue()]}; await w.box('onlineIssn').fill(online); await snap(`s-${name}-typed`); await w.saveAndClose(); return r; };
            o.start = brief(await readBook('s-start', P, 'full', 'sea-study'), I);
            await step(o, 'printOnly', async () => ({...(await set('', 'print')), tags: brief(await readBook('s-print', P, 'full', 'sea-study'), I)})); await step(o, 'both', async () => ({...(await set('1234-5679', 'both')), tags: brief(await readBook('s-both', P, 'full', 'sea-study'), I)}));
        });

        // ============================================================ box
        await part('box', async (o) => {
            const map = async () => { const r = await g.goto(cu(N, '/sitemap')); return [...(await r.text()).matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => rel(m[1])).filter((x) => /\/chapter\//.test(x)); };
            const read = async (k, id) => { const b = await source(`x-${k}-book`, cu(N, `/catalog/book/${N.subs.bare.id}`)); const c = await source(`x-${k}-chapter`, cu(N, `/catalog/book/${N.subs.bare.id}/chapter/${id}`)); return {bookLinks: chapters(b), contents: b.shown.chapters, chapter: {hops: c.hops, h1: c.h1, tags: c.tags}, sitemap: await map()}; };
            await as(N, 'mg'); await step(o, 'added', async () => { await chapterWindow(N, 'bare'); const r = {arrives: await boxRead()}; await snap('x-add-window', page, {}, true); await form().locator('input[name="title[en]"]').fill('Added chapter'); r.save = await saveChapter('x-added'); return r; });
            const id = Number(dbRows(`select max(chapter_id) from submission_chapters where publication_id=${N.subs.bare.pub}`)[0]); o.id = id; await step(o, 'unticked', () => read('unticked', id));
            for (const [k, on] of [['ticked', true], ['untickedAgain', false]]) await step(o, k, async () => { await chapterWindow(N, 'bare', 'Added chapter'); const r = {was: await boxRead()}; await form().locator('input[name="isPageEnabled"]').setChecked(on); r.save = await saveChapter(`x-${k}`); return {...r, ...(await read(k, id))}; });
        });

        // ============================================================ viewers
        await part('viewers', async (o) => {
            const url = cu(N, `/catalog/book/${N.subs.bare.id}`); const run = async (k) => { const b = await source(`v-${k}-book`, url); const c = await source(`v-${k}-chapter`, urlOf(chapters(b)[0])); const r = {}; for (const l of views(b)) r[fileName(N, 'bare', l)] = await pressLink(`v-${k}-${fileName(N, 'bare', l).replace(/\W+/g, '')}`, url, l); for (const l of views(c)) r[`chapter page: ${fileName(N, 'bare', l)}`] = await pressLink(`v-${k}-chapterpage`, urlOf(chapters(b)[0]), l); r.addresses = []; for (const t of [...only(b.tags, FILES), ...only(c.tags, FILES)]) r.addresses.push({tag: t.split('=')[0], ...(await follow(value(t)))}); return r; };
            await as(N, 'mg'); await openPlugins(N); await snap('v-plugins'); o.rows = {}; for (const n of [PDFJS, HTMLF, DC, GS]) { o.rows[n] = await ticked(n); await loc(page, `Website › Plugins: the "${n}" row`, pRow(n)); } await step(o, 'both', () => run('both'));
            try { o.offPdf = await setPlugin(N, PDFJS, false); await step(o, 'pdfOff', () => run('pdfoff')); o.offHtml = await setPlugin(N, HTMLF, false); await step(o, 'bothOff', () => run('bothoff')); o.onPdf = await setPlugin(N, PDFJS, true); await step(o, 'htmlOff', () => run('htmloff')); } finally { o.backPdf = await setPlugin(N, PDFJS, true); o.backHtml = await setPlugin(N, HTMLF, true); }
            await step(o, 'dcOff', async () => { const r = {off: await setPlugin(N, DC, false)}; const x = await readBook('v-dcoff', N, 'bare', N.subs.bare.id); r.files = Object.fromEntries(Object.entries(x.files).map(([k, y]) => [k, y.saved || y.tags])); r.on = await setPlugin(N, DC, true); return r; });
        });

        // ============================================================ doi
        await part('doi', async (o) => { const D = /doi|DOI/; for (const k of ['D1', 'D3']) await step(o, k, async () => { const C = S[k]; return {tags: brief(await readBook(`n-${k}`, C, 'book', C.subs.book.id), D), stored: dbRows(`select 'file', submission_file_id, (select doi from dois d where d.doi_id=f.doi_id) from submission_files f where submission_id=${C.subs.book.id} union all select 'chapter', chapter_id, (select doi from dois d where d.doi_id=c.doi_id) from submission_chapters c where publication_id=${C.subs.book.pub} union all select 'book', publication_id, (select doi from dois d where d.doi_id=p.doi_id) from publications p where publication_id=${C.subs.book.pub}`)}; }); });

        // ============================================================ restrict
        await part('restrict', async (o) => {
            const {R} = S; const b = o.book = await source('t-book', cu(R, `/catalog/book/${R.subs.book.id}`)); const all = [...only(b.tags, FILES).map(value), ...views(b).map(urlOf)]; o.visitor = []; for (const u of all) o.visitor.push(await follow(u)); await snap('t-visitor', g);
            await as(R, 'rd'); o.reader = []; for (const u of all) o.reader.push(await follow(u, page)); await as(R, 'mg'); await settings(R, 'access', ['access']).catch(() => {}); await snap('t-settings', page, {}, true); o.box = flat(await page.locator('fieldset.pkpFormField').filter({hasText: 'View Monograph Content'}).first().innerText({timeout: 5000}).catch(() => null), 200);
        });

        // ============================================================ urn
        await part('urn', async (o) => {
            const L = require(path.join(ROOT, 'shared/playwright/checks/issues/book-file-page-urn-missing/lib.js'));
            if (!S.U) { S.U = await world('u', {context: {name: 'Urn Press'}}); await sub(S.U, 'book', {title: 'Urn book', publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: BOOK}, {name: 'Chapter PDF', file: 'replacement.pdf', genre: CHAP}], chapters: [{title: 'Urn chapter', page: true, files: ['publicationFormats.1']}]}); }
            const {U} = S; const B = U.subs.book; const here = {...app, contextPath: U.path}; const UR = /URN=|citation_urn/; o.before = brief(await readBook('u-before', U, 'book', B.id), UR); await as(U, 'mg');
            await step(o, 'setup', async () => { const r = await L.setUpUrn(page, here, ['Monographs', 'Chapters', 'Files']); await snap('u-settings'); return r; });
            await step(o, 'chapter', async () => L.assignUrn(page, await L.openChapterTab(page, here, B.id, B.pub, 'Urn chapter'), 'k4-u-chapter'));
            for (const [k, fmt, file] of [['chapterFile', 'Chapter PDF', 'replacement.pdf'], ['bookFile', 'PDF', 'article.pdf']]) await step(o, k, async () => { const f = await L.openFormats(page, here, B.id, B.pub); return L.assignUrn(page, await L.openFileTab(page, f, fmt, file), `k4-u-${k}`); });
            await step(o, 'bookFileAfter', async () => { const f = await L.openFormats(page, here, B.id, B.pub); const w = await L.openFileTab(page, f, 'PDF', 'article.pdf'); const r = flat(await w.urnArea().innerText(), 300); await snap('u-book-file-after'); return r; });
            o.stored = dbRows(`select 'file', submission_file_id, setting_value from submission_file_settings where setting_name like 'pub-id%urn' and submission_file_id in (select submission_file_id from submission_files where submission_id=${B.id}) union all select 'chapter', chapter_id, setting_value from submission_chapter_settings where setting_name like 'pub-id%urn' and chapter_id in (select chapter_id from submission_chapters where publication_id=${B.pub}) union all select 'book', publication_id, setting_value from publication_settings where setting_name like 'pub-id%urn' and publication_id=${B.pub}`);
            await step(o, 'after', async () => { const x = await readBook('u-after', U, 'book', B.id); return {urn: brief(x, UR), ids: brief(x, /^DC\.Identifier/)}; });
        });

        // ============================================================ version
        await part('version', async (o) => {
            const right = (name) => panel().locator('[data-cy="workflow-controls-right"]').getByRole('button', {name, exact: true}); const D = /./; const url = N.subs.bare.id; const base = await readBook('w-one', N, 'bare', url); o.one = brief(base, FILES); await as(N, 'mg');
            await step(o, 'made', async () => { await at(N, 'bare', 'Title & Abstract'); await right('Create New Version').click(); const yes = page.locator('[data-cy="dialog"]').last().getByRole('button', {name: 'Yes', exact: true}); await yes.waitFor({timeout: T}); await yes.click(); await wait(2500); await at(N, 'bare', 'Title & Abstract'); await snap('w-draft'); return flat(await panel().locator('[data-cy="workflow-controls-left"]').innerText().catch(() => null), 160); });
            await step(o, 'draft', async () => brief(await readBook('w-draft-read', N, 'bare', url), FILES));
            await step(o, 'published', async () => { await at(N, 'bare', 'Title & Abstract'); await right('Publish').click(); const win = page.locator('.pkpWorkflow__publishModal').last(); await win.waitFor({timeout: T}); const w = post(/\/publish$/); await wait(700); await win.locator('.pkpFormPage__footer button').last().click(); const r = await w; await wait(1500); await snap('w-published'); return {status: r && r.status(), left: flat(await panel().locator('[data-cy="workflow-controls-left"]').innerText().catch(() => null), 160)}; });
            await step(o, 'two', async () => { const x = await readBook('w-two', N, 'bare', url); const r = {tags: brief(x, D), versions: x.book.links.filter((l) => /\/version\//.test(l)), followed: []}; for (const t of [...only(x.book.tags, FILES), ...Object.values(x.chapters).flatMap((c) => only(c.tags, FILES))]) r.followed.push({tag: t.split('=')[0], ...(await follow(value(t)))}); return r; });
            await step(o, 'earlier', async () => { const b = await source('w-old-book', cu(N, `/catalog/book/${url}/version/${N.subs.bare.pub}`)); const r = {book: {hops: b.hops, tags: b.tags, links: b.links}, pages: []}; for (const l of b.links.filter((y) => /\/version\/\d+\//.test(y))) { const x = await source(`w-old-${l.split(' -> ')[0].replace(/\W+/g, '')}`, urlOf(l)); r.pages.push({l, hops: x.hops, saved: x.saved, title: x.title, tags: x.tags}); } return r; });
        });

        // ============================================================ made
        await part('made', async (o) => {
            const c = `${tag(`u20k4${RUN}`)}c`; await signIn(page, 'admin'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await wait(500); await page.getByRole('link', {name: 'Create Press', exact: true}).click();
            await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await wait(500); const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first();
            await f.locator('[id^="context-name-control"]').first().fill(`K4 made ${c}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMF'); await f.locator('[id^="context-urlPath-control"]').fill(c); await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
            await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); o.status = (await w).status(); await sleep(2500);
            await openPlugins({path: c}); await snap('m-plugins'); o.rows = {}; for (const n of [PDFJS, HTMLF, DC, GS]) o.rows[n] = await ticked(n);
        });

        // ============================================================ control {OJS OPS}
        await part('control', async (o) => { for (const p of ['/catalog/book/1', '/catalog/book/1/chapter/1', '/catalog/view/1/1/1', '/catalog/download/1/1/1']) { const x = await source(`z${p.replace(/\//g, '-')}`, cu(app.contextPath, p)); o[p] = {hops: x.hops, h1: x.h1, tags: x.tags}; } }, !isOMP);
    } finally { keep(); await guest.close(); await close(); }
});
