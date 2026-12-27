// U13 on stable-3_5_0, claim check chunk K3: galleys, their addresses and the PDF, HTML and XML readers
// (spec lines/stable-3_5_0/docs/specs/U13-article-landing-page-and-reading.md: Fields "The PDF reader page" and "The HTML reader page",
// Rules 10–13, Settings bullets 1–3 and 11; register A13, A19 (a press's pages), OJS6, OJS9, OJS14, OJS15, OJS16, OPS2–OPS5, OPS8, retired A2;
// notes d, e, f, o, q7, q8, q9, q10, q16, f-a19, f-ojs16).
//
// Scratch contexts per app and run (tag u13k3<run>): …g English and French; …x a new context's defaults; …f the chart on and a component "Field Notes".
// PART= one or more of (comma separated; default all, this order). `seed` writes outFile('k3-seed.json'), which the others read, so a part alone needs
// a seed of the same PROBE_RUN; `lists`, `versions`, `addr`, `supp` and `components` change their submissions, so a second run of one needs a new seed:
//   seed       contexts, users, submissions (all but `rtl` need it)
//   lists      L: seeded galleys of every kind and one left without a file; English and French; the order before and after "Save Order"
//   open       O: every kind of galley pressed by a visitor (Reader and manager for the PDF), English and French; the unassigned preview's reader {OJS}
//   versions   VA: galleys uploaded on screen (three-page PDF with spaces in its name, HTML naming files nobody uploaded, XML with TeX and MathML, text),
//              published 2024-03-01; version 2 with other files and another title, its preview's readers undated and dated, by role; published; the older version's
//   viewer     after `versions`: the PDF viewer's own controls, each pressed; a file opened from disk; a highlight and the way out
//   addr       VB (URL Path kept), VC (URL Path changed on version 2), P (the item has a URL Path): galley and version addresses typed
//   copy       {OPS} after `seed`, on a copy of the install (ownServer): a version's number equal to a galley's number, as on a small install
//   supp       "downloadSuppFile" addresses by role
//   issue      {OJS} the issue's XML and PDF galleys, "eLife Lens Article Viewer" on and off
//   plugins    X: the plugins' rows, each reader switched off in turn, the galleys pressed
//   components the "Components" list, "Data Set" made a dependent component, the upload window's list
//   flags      after `components`: "Data Set" with both boxes, the dependent one, neither, the supplementary one ticked: the page's two lists each time
//   rtl        {OMP} on a copy of the install: Arabic installed, a book's PDF and HTML pages (journals and preprint servers: K2's part `lang`)
//
// Run (each app twice, PROBE_RUN=s1 then s2; omp runs `rtl` only):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U13-stable-3_5_0 PROBE_AGENT=ccK3 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U13-stable-3_5_0/K3/k3.js
// Facts: k3-facts-<run>-<app>.json; each screen k3-<label>-<run>-<app>.json / .png; the parts that died: k3-summary. No assertions.
const fs = require('fs'); const crypto = require('crypto'); const {request} = require('@playwright/test');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql, ownServer, serverLog, rawKeys} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'lists', 'open', 'versions', 'viewer', 'addr', 'copy', 'supp', 'issue', 'plugins', 'components', 'flags', 'rtl'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 600));
const rel = (u) => (u == null ? null : String(u).replace(/^https?:\/\/127[^/]+/, ''));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const FIRST = '2024-03-01'; const TA = 'Title & Abstract';

// --- files made here, so that a version's file can be told from another's ---------------------------------------------------------------------
/** A PDF with one line of text per page. */
function pdf(lines) {
    const objs = ['<< /Type /Catalog /Pages 2 0 R >>', `<< /Type /Pages /Kids [${lines.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] /Count ${lines.length} >>`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
    lines.forEach((t, i) => { const s = `BT /F1 24 Tf 72 700 Td (${t}) Tj ET`; objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`, `<< /Length ${s.length} >>\nstream\n${s}\nendstream`); });
    let out = '%PDF-1.4\n'; const at = []; objs.forEach((o, i) => { at.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const x = out.length; out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
    return Buffer.from(out, 'latin1');
}
const FILES = {
    pdf1: {name: 'Reef survey one.pdf', mimeType: 'application/pdf', buffer: pdf(['Version one reef page 1', 'Version one page 2', 'Version one page 3'])},
    pdf2: {name: 'Reef survey two.pdf', mimeType: 'application/pdf', buffer: pdf(['Version two reef page 1', 'Version two page 2'])},
    own: {name: 'my own.pdf', mimeType: 'application/pdf', buffer: pdf(['A file of the reader'])},
    html1: {name: 'Full text one.html', mimeType: 'text/html', buffer: Buffer.from('<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>One</title><link rel="stylesheet" href="missing.css"></head><body><h1>Html version one</h1><p>Body one.</p><img src="missing.png" alt="Missing figure"></body></html>')},
    html2: {name: 'Full text two.html', mimeType: 'text/html', buffer: Buffer.from('<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>Two</title></head><body><h1>Html version two</h1></body></html>')},
    text1: {name: 'Reading notes one.txt', mimeType: 'text/plain', buffer: Buffer.from('Notes of version one.\n')},
    text2: {name: 'Reading notes two.txt', mimeType: 'text/plain', buffer: Buffer.from('Notes of version two.\n')},
    xml: {name: 'Lens article.xml', mimeType: 'text/xml', buffer: Buffer.from(`<?xml version="1.0" encoding="UTF-8"?>
<article xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:mml="http://www.w3.org/1998/Math/MathML" article-type="research-article" dtd-version="1.2" xml:lang="en">
<front><journal-meta><journal-id journal-id-type="publisher-id">k3</journal-id><journal-title-group><journal-title>K3</journal-title></journal-title-group><issn pub-type="epub">0000-0000</issn><publisher><publisher-name>K3</publisher-name></publisher></journal-meta>
<article-meta><title-group><article-title>A lens article with formulas</article-title></title-group><contrib-group><contrib contrib-type="author"><name><surname>Author</surname><given-names>Ada</given-names></name></contrib></contrib-group><pub-date pub-type="epub"><day>24</day><month>09</month><year>2026</year></pub-date><abstract><p>Abstract of the lens article.</p></abstract></article-meta></front>
<body><sec id="s1"><title>Introduction</title><p>Before the inline formula <inline-formula id="i1"><tex-math>E = mc^2</tex-math></inline-formula> after the inline formula.</p>
<disp-formula id="e1"><label>(1)</label><tex-math>\\int_0^1 x^2 dx = \\frac{1}{3}</tex-math></disp-formula>
<p>A formula in MathML <inline-formula id="i2"><mml:math><mml:mi>q</mml:mi><mml:mo>=</mml:mo><mml:mn>7</mml:mn></mml:math></inline-formula> ends here.</p></sec></body>
<back><ref-list><title>References</title><ref id="r1"><mixed-citation>Author A. A cited work. 2020.</mixed-citation></ref></ref-list></back></article>`)},
};

// --- pages as data ----------------------------------------------------------------------------------------------------------------------------
const PAGE = () => {
    const txt = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null); const raw = (e) => (e ? (e.textContent || '').replace(/\s+/g, ' ').trim() : null);
    const path = (h) => (h || '').trim().replace(/^https?:\/\/127[^/]+/, ''); const box = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return {x: Math.round(b.x), y: Math.round(b.y), right: Math.round(b.right), h: Math.round(b.height)}; };
    const o = {tab: document.title, lang: document.documentElement.lang, h1: [...document.querySelectorAll('h1')].map(txt), chars: document.documentElement.innerHTML.length};
    const n = [...document.querySelectorAll('.cmp_notification')].map(txt); if (n.length) o.notices = n;
    const root = document.querySelector('.obj_article_details, .obj_preprint_details');
    if (root) {
        o.lists = [...root.querySelectorAll('.item.galleys')].map((b) => { const h = b.querySelector('h2, h3'); return {heading: h && `${h.closest('.pkp_screen_reader') || h.classList.contains('pkp_screen_reader') ? '(sr) ' : ''}${raw(h)}`, links: [...b.querySelectorAll('a')].map((a) => `${txt(a)} -> ${path(a.getAttribute('href'))}`)}; });
        o.headings = [...root.querySelectorAll('h2, h3')].map((h) => `${h.closest('.pkp_screen_reader') || h.classList.contains('pkp_screen_reader') ? '(sr) ' : ''}${raw(h)}`);
        o.versions = [...root.querySelectorAll('.item.published .versions li')].map(txt);
    }
    const h = document.querySelector('header.header_view');
    if (h) {
        const r = h.querySelector('a.return'); const t = h.querySelector('a.title'); const d = h.querySelector('a.download'); const w = document.querySelector('.galley_view_notice_message'); const f = document.querySelector('.galley_view iframe'); const sr = r && r.querySelector('.pkp_screen_reader'); const sb = sr && getComputedStyle(sr);
        o.reader = {arrow: r && {sr: raw(sr), hidden: sb && `${sb.position} ${sb.clip} ${sb.clipPath} ${sb.left}`, tooltip: r.title || null, to: path(r.getAttribute('href')), box: box(r)}, title: t && {text: txt(t), to: path(t.getAttribute('href')), box: box(t)},
            download: d && {label: txt(d.querySelector('.label')), sr: raw(d.querySelector('.pkp_screen_reader')), to: path(d.getAttribute('href')), box: box(d)}, links: h.querySelectorAll('a').length, bar: box(h), notice: w && {text: txt(w), links: [...w.querySelectorAll('a')].map((a) => `${txt(a)} -> ${path(a.getAttribute('href'))}`), box: box(w)}, frame: f && {box: box(f), title: f.title, src: path(f.getAttribute('src')).slice(0, 260)}, dir: getComputedStyle(document.body).direction, htmlDir: document.documentElement.dir || null, view: [innerWidth, innerHeight]};
    }
    if (document.querySelector('.lens-article, .document .surface, #container .article, .nodes')) { const l = document.querySelector('.lens-article, .document, #container'); o.lens = {siteHeader: !!document.querySelector('.pkp_structure_head'), mathjax: window.MathJax ? `version ${window.MathJax.version || 'none (the page replaced the object)'}; Hub ${typeof window.MathJax.Hub}; script ${performance.getEntriesByType('resource').filter((e) => /mathjax/i.test(e.name)).map((e) => `${e.name.split('/').pop()} status ${e.responseStatus} ${e.decodedBodySize}B`).join(', ') || 'not fetched'}; MathJax styles ${document.querySelectorAll('style[id*="MJX"]').length}` : 'none', wayBack: [...document.querySelectorAll('a[href]')].filter((e) => e.getBoundingClientRect().width).map((e) => `${txt(e)} -> ${path(e.getAttribute('href'))}`).slice(0, 12), top: [...document.body.children].filter((e) => e.getBoundingClientRect().height > 1).map((e) => `${e.tagName}.${e.className}#${e.id} ${JSON.stringify(box(e))}`).slice(0, 8), text: txt(l).slice(0, 900), math: [...document.querySelectorAll('.content-node.formula, .annotation.formula, .formula, math, mjx-container, .MathJax')].slice(0, 12).map((e) => `${e.tagName}.${e.className} [${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}] "${txt(e)}" ${e.innerHTML.slice(0, 160)}`)}; }
    if (!root && !h) o.body = txt(document.body).slice(0, 260);
    return o;
};
/** The workflow panel as data (K2's). */
const WF = () => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'); const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]'); const root = header && (header.closest('[role=dialog]') || header.parentElement); if (!root) return {panel: false};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`); const prim = q('primary-items');
    return {left: txt(q('controls-left')), right: q('controls-right') && [...q('controls-right').querySelectorAll('button, a')].filter(vis).map(txt), heading: txt(root.querySelector('.pkp-modal-scroll-container h2')),
        fields: prim && [...prim.querySelectorAll('input:not([type=hidden]), select, textarea')].filter(vis).map((x) => `${x.name || x.id}=${/checkbox|radio/.test(x.type) ? x.checked : x.value}`), galleys: [...root.querySelectorAll('[data-cy="galley-manager"] tbody tr')].map(txt), controls: [...root.querySelectorAll('[data-cy="galley-manager"] button')].filter(vis).map((b) => txt(b) || b.getAttribute('aria-label'))};
};

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs'; const isOPS = app.name === 'ops'; const isOMP = app.name === 'omp';
    const PUBLISH = isOPS ? 'Post' : 'Publish'; const ENTRY = isOPS ? 'Preprint entry' : 'Issue'; const MAIN = isOPS ? 'Preprint Text' : 'Article Text'; const view = isOPS ? 'preprint' : 'article';
    const PDF = isOPS ? 'preprint.pdf' : 'article.pdf'; const HTML = isOPS ? 'preprint.html' : 'article.html'; const TXT = isOPS ? 'not-an-image.txt' : 'notes.md';
    const seedFile = outFile('k3-seed.json'); const facts = {}; const parts = {};
    const fact = (k, v) => { facts[k] = v; console.log(`[k3 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 300)); };
    async function sect(name, fn) {
        const t0 = Date.now(); const o = {};
        try { await fn(o); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 8).join(' | ')}; console.log(`[${name} FAILED]`, parts[name].error); }
        fact(name, o); record('k3-facts', facts, {merge: true}); record('k3-summary', parts, {merge: true});
    }
    /** What a page's browser saw since a mark: failures and script errors. */
    const watch = (pg) => { const seen = []; pg.on('pageerror', (e) => seen.push(`pageerror ${flat(e.message, 160)}`)); pg.on('response', (r) => { if (r.status() >= 400) seen.push(`${r.status()} ${rel(r.url()).slice(0, 150)}`); }); pg.on('requestfailed', (r) => { if (!/127\.0\.0\.1/.test(r.url())) seen.push(`failed ${r.url().slice(0, 110)}`); }); return () => seen.splice(0); };
    /** The viewer's document and the HTML frame's text, once drawn. */
    async function inside(pg) {
        const o = {}; const pf = pg.frames().find((x) => /pdf\.js\/web\/viewer\.html/.test(x.url())); const hf = pg.frames().find((x) => x.name() === 'htmlFrame');
        if (pf) { for (let n = 0; n < 40; n++) { o.pdf = await pf.evaluate(async () => { const a = window.PDFViewerApplication; if (!a || !a.pdfDocument) { const m = document.querySelector('#errorMessage, .dialog[open]'); return {waiting: true, message: m && m.innerText}; } const p = await a.pdfDocument.getPage(1); return {pages: a.pagesCount, text: (await p.getTextContent()).items.map((i) => i.str).join(' '), bytes: (await a.pdfDocument.getData()).length, shown: document.querySelector('#numPages') && document.querySelector('#numPages').textContent.replace(/[^\w ]/g, '')}; }).catch((e) => ({waiting: true, error: String(e.message).slice(0, 120)})); if (!o.pdf.waiting) break; await pg.waitForTimeout(400); } }
        if (hf) { await hf.waitForLoadState('load', {timeout: 15000}).catch(() => {}); o.html = {at: rel(hf.url()), text: flat(await hf.locator('body').innerText().catch(() => ''), 200), pictures: await hf.locator('img').evaluateAll((is) => is.map((i) => `${i.getAttribute('src')} loaded=${i.naturalWidth > 0}`)).catch(() => [])}; }
        return o;
    }
    const slim = (i) => { const o = {...i}; delete o.chars; if (o.lang === 'en') delete o.lang; if (!o.versions || !o.versions.length) delete o.versions; return o; };
    async function keep(pg, label, extra) { const s = await screen(pg).catch((e) => ({error: String(e.message).slice(0, 200)})); const i = await pg.evaluate(PAGE).catch((e) => ({error: String(e.message).slice(0, 200)})); const more = i.reader ? await inside(pg) : {}; record(`k3-${label}`, {...s, info: i, ...more, ...extra}); await shot(pg, `k3-${label}`, {viewport: true}).catch(() => {}); return {...slim(i), ...more}; }
    const fileOf = async (d) => { const p = await d.path().catch(() => null); const b = p && fs.readFileSync(p); const known = b && Object.entries(FILES).find(([, f]) => f.buffer.equals(b)); return {name: d.suggestedFilename(), bytes: b && b.length, is: known ? known[0] : undefined, failure: await d.failure().catch(() => null) || undefined}; };
    /** Something done on a page that ends in a page or a download: which, through which addresses. */
    async function outcome(pg, act, label, {settle = 0} = {}) {
        const hops = []; const files = []; let moved = 0; const from = pg.url(); const errs = pg.k3errs || (pg.k3errs = watch(pg)); errs();
        const onR = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === pg.mainFrame()) hops.push(`${r.status()} ${rel(r.url())}`); } catch { /* the frame went */ } }; const onD = (d) => files.push(d); const onN = (f) => { if (f === pg.mainFrame()) moved++; };
        pg.on('response', onR); pg.on('download', onD); pg.on('framenavigated', onN); let threw = null; await act().catch((e) => { threw = flat(e.message, 160); });
        for (let n = 0; n < 60 && !files.length && !moved; n++) await pg.waitForTimeout(200);
        if (files.length) await pg.waitForTimeout(300); else { await pg.waitForLoadState('load', {timeout: 40000}).catch(() => {}); await idle(pg).catch(() => {}); await pg.waitForTimeout(400 + settle); if (!files.length) await pg.waitForTimeout(300); }
        pg.off('response', onR); pg.off('download', onD); pg.off('framenavigated', onN);
        const o = {hops, at: rel(pg.url()), stayed: pg.url() === from}; if (files.length) o.file = await fileOf(files[0]); else { if (threw) o.threw = threw; o.page = await keep(pg, label, {hops}); } const e = errs(); if (e.length) o.errors = [...new Set(e)].slice(0, 8); if (files.length) record(`k3-${label}`, {...(await screen(pg).catch(() => ({}))), outcome: o}); return o;
    }
    /** An address typed; a page's galley link pressed. */
    const type = (pg, address, label, a = app, more) => outcome(pg, () => pg.goto(a.url(address)), label, more);
    const link = (pg, text) => pg.locator('.item.galleys a').filter({hasText: new RegExp(`^\\s*${esc(text)}\\s*$`)}).first();
    const pressOn = async (pg, address, text, label, more, a = app) => { await pg.goto(a.url(address)); await idle(pg); const l = link(pg, text); if (!(await l.count())) return `no link ${text}`; return outcome(pg, () => l.click(), label, more); };
    /** The bar's own links, each pressed from the reader page. */
    async function bar(pg, label) {
        const at = pg.url(); const o = {}; for (const [k, s] of [['arrow', 'a.return'], ['title', 'a.title'], ['download', 'a.download'], ['notice', '.galley_view_notice_message a']]) { const l = pg.locator(k === 'notice' ? s : `header.header_view ${s}`); if (!(await l.count())) { o[k] = 'none'; continue; } const r = await outcome(pg, () => l.first().click(), `${label}-${k}`); o[k] = r.file ? {file: r.file, stayed: r.stayed} : {at: r.at, h1: r.page.h1, notices: r.page.notices}; if (pg.url() !== at) { await pg.goto(at); await idle(pg); await pg.waitForTimeout(500); } } return o;
    }

    if (on('rtl') && isOMP) await sect('rtl', async (o) => {
        const own = await ownServer(app); const A = own.app; const b = await launch(A); const v = await launch(A); const p = b.page; const api = await request.newContext({baseURL: A.baseURL, extraHTTPHeaders: {'X-Test-Key': app.testApiKey}, timeout: 90000}); const settle = async (ms = 700) => { await idle(p); await p.waitForTimeout(ms); await idle(p); };
        const grid = async (address) => { await p.goto('about:blank'); await p.goto(A.url(address)); await settle(); await p.locator('#setup-button').first().click().catch(() => {}); await settle(300); await p.locator('#languages-button').locator('visible=true').first().click().catch(() => {}); await p.locator('#languageGridContainer tr.gridRow').first().waitFor({timeout: 30000}); await settle(500); return (await p.locator('#languageGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x)); };
        try {
            const t = tag(`u13k3${RUN}`); const post = async (w, data) => { const r = await api.post(`/index.php/index/api/v1/_test/scenarios/${w}`, {data}); return r.json(); };
            const c = await post('context', {tag: t, context: {name: `U13 K3 ${RUN}`, acronym: 'KTHR', contactName: 'Pat Principal', contactEmail: `${t}pc@mail.test`}, users: [{username: `${t}mgr`, roles: ['manager']}, {username: `${t}au`, roles: ['author']}]}); const s = await post('submission', {tag: `${t}B`, context: t, submitter: `${t}au`, title: `Book k3 ${t}`, published: true, publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: 'Book Manuscript'}, {name: 'HTML', file: 'article.html', genre: 'Book Manuscript'}]}); o.seeded = {context: c.path || c.error, id: s.submissionId, error: s.error};
            await signIn(p, 'admin'); await grid('/index.php/index/en/admin/settings'); await p.locator('#languageGridContainer a').filter({hasText: 'Install Locale'}).first().click(); const f = p.locator('form#installLanguageForm'); await f.waitFor(); await settle(); const box = f.locator('input[type=checkbox][value="ar"]');
            if (await box.count()) { await box.check(); const done = p.waitForResponse((r) => /install-locale|InstallLocale/.test(r.url()) && r.request().method() === 'POST', {timeout: 300000}); await f.getByRole('button', {name: 'Save', exact: true}).click(); o.install = (await done).status(); await settle(1500); } else o.install = 'there already';
            await signIn(p, `${t}mgr`, {contextPath: t}); await grid(`/index.php/${t}/en/management/settings/website`); const ui = p.locator('#languageGridContainer input[id^="select-cell-ar-uiLocale"]').first(); await ui.click(); await settle(1500); o.ticked = await ui.isChecked();
            for (const l of ['ar', 'en']) { const x = o[l] = {}; await v.page.goto(A.url(`/index.php/${t}/${l}/catalog/book/${s.submissionId}`)); await idle(v.page); await keep(v.page, `rt-${l}-book`); x.book = await v.page.evaluate(() => ({dir: getComputedStyle(document.body).direction, links: [...document.querySelectorAll('a.cmp_download_link')].map((a) => [a.innerText.trim().replace(/\s+/g, ' '), a.href])})); for (const [n, h] of x.book.links) { x[n.slice(0, 4).trim()] = await type(v.page, rel(h), `rt-${l}-${n.slice(0, 4).trim()}`, A); const fr = v.page.frames().find((q) => /viewer\.html/.test(q.url())); if (fr) x.viewer = await fr.evaluate(() => { const at = (i) => { const e = document.getElementById(i); return e && Math.round(e.getBoundingClientRect().x); }; return {dir: document.documentElement.dir, left: at('toolbarViewerLeft'), middle: at('toolbarViewerMiddle'), right: at('toolbarViewerRight')}; }); } }
        } finally { await api.dispose(); await b.close(); await v.close(); own.close(); }
    });
    if (isOMP) return;

    if (on('seed')) await sect('seed', async () => {
        const t = tag(`u13k3${RUN}`); const S = {t, subs: {}};
        const mkCtx = async (c, spec) => { const p = `${t}${c}`; const u = (k, role, givenName, familyName) => ({username: `${p}${k}`, roles: [role], givenName, familyName});
            return app.api.createContext({tag: p, users: [u('mgr', 'manager', 'Mia', 'Manager'), u('se', 'sectionEditor', 'Sam', 'Section'), u('au', 'author', 'Ari', 'Author'), u('rd', 'reader', 'Rae', 'Reader')], ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), ...spec, context: {name: `U13 K3 ${c} ${RUN}`, acronym: 'KTHR', contactName: 'Pat Principal', contactEmail: `${p}pc@mail.test`, ...(spec.context || {})}}); };
        const two = ['en', 'fr_CA']; const issues = isOJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true, galleys: [{label: 'Issue XML', file: 'article.xml'}, {label: 'Issue PDF', file: 'article.pdf'}]}]} : {};
        const g = await mkCtx('g', {...issues, context: {supportedLocales: two, supportedFormLocales: two, supportedSubmissionLocales: two}}); const x = await mkCtx('x', issues); S.issue = {g: g.issues && g.issues[0], x: x.issues && x.issues[0]};
        await mkCtx('f', {...issues, themeOptions: {displayStats: 'bar'}, components: {'Field Notes': {metadata: 'document'}}});
        const inIssue = isOJS ? {issue: {volume: 1, number: 1, year: 2026}} : {}; const prod = isOJS ? {decisions: ['skipExternalReview', 'sendToProduction']} : {}; const live = {published: true, ...inIssue, datePublished: FIRST};
        const mk = async (c, k, spec) => { const title = `${k} k3 ${t}`; try { const r = await app.api.createSubmission({tag: `${t}${k}`, context: `${t}${c}`, submitter: `${t}${c}au`, title, ...spec}); S.subs[k] = {ctx: c, id: r.submissionId, pub: r.publicationId, title, galleys: r.galleys, urlPath: spec.urlPath}; } catch (e) { S.subs[k] = {error: String(e.message).slice(0, 500)}; } console.log(app.name, 'seed', k, JSON.stringify(S.subs[k]).slice(0, 300)); };
        const P = (label = 'PDF', more = {}) => ({label, file: PDF, ...more}); const H = (more = {}) => ({label: 'HTML', file: HTML, ...more}); const T = {label: 'Text', file: TXT}; const R = {label: 'Remote', urlRemote: app.url(`/index.php/${t}g/en/about`)}; const X = isOJS ? [{label: 'XML', file: 'article.xml'}] : []; const se = {participants: [{username: `${t}gse`, role: 'sectionEditor'}]};
        await mk('g', 'L', {...prod, galleys: [P(), P('Data', {genre: 'Data Set'}), {label: 'Notes', file: TXT, genre: 'Other'}, H({locale: 'fr_CA'}), R]});
        await mk('g', 'O', {...live, subtitle: 'the subtitle', galleys: [P('PDF', {urlPath: 'pdf'}), H(), T, R, ...X, H({label: 'HTMLfr', locale: 'fr_CA', urlPath: 'html-fr'})]});
        await mk('g', 'VA', {...prod, ...se}); await mk('g', 'VB', {...prod, ...se, ...live, galleys: [P('PDF', {urlPath: 'pdf'}), P('Print')]}); await mk('g', 'VC', {...prod, ...live, galleys: [P('PDF', {urlPath: 'pdf'})]});
        await mk('g', 'P', {...prod, ...live, urlPath: `path-${t}`, galleys: [P('PDF', {urlPath: 'pdf'}), P('Print'), H(), T, ...X]}); await mk('g', 'NI', {...prod, galleys: [P(), H()]});
        await mk('g', 'PD', {...live, galleys: [P()]}); await mk('g', 'PR', {...live, galleys: [P(), R]}); await mk('g', 'PU', {...prod, galleys: [P()]}); await mk('g', 'RO', {...live, galleys: [R]}); await mk('g', 'UP', {...prod, galleys: [P(), R]});
        await mk('x', 'XA', {...live, galleys: [P(), H(), T, ...X]}); await mk('x', 'XP', {...live, urlPath: `xpath-${t}`, galleys: [P(), H()]});
        await mk('f', 'FA', {...live, galleys: [P(), P('Data', {genre: 'Data Set'}), {label: 'Notes', file: TXT, genre: 'Other'}, P('Field', {genre: 'Field Notes'})]});
        fs.writeFileSync(seedFile, JSON.stringify(S, null, 2)); Object.assign(facts, {ids: S}); note(`K3 [${app.name}] ${RUN}: scratch contexts ${t}{g,x,f}; ${Object.entries(S.subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
    });
    if (PARTS.length === 1 && on('seed')) return;
    const S = JSON.parse(fs.readFileSync(seedFile, 'utf8')); const ctx = (k) => `${S.t}${S.subs[k].ctx}`; const lines = (q, a = app) => String(sql(a, q)).split('\n').filter(Boolean);
    /** An item's address by its URL Path (as its own links are) or, `byNumber`, by its number. */
    const pubPath = (k, rest = '', l = 'en', op = 'view') => `/index.php/${ctx(k)}/${l}/${view}/${op}/${S.subs[k].urlPath || S.subs[k].id}${rest}`; const byNumber = (k, rest = '', op = 'view') => `/index.php/${ctx(k)}/en/${view}/${op}/${S.subs[k].id}${rest}`;
    const db = (k, a = app) => lines(`select version, publication_id, status, coalesce(date_published::text,'-') from publications where submission_id=${S.subs[k].id} order by publication_id`, a); const pubOf = (k, n, a = app) => db(k, a).map((r) => r.split('|')).find((r) => Number(r[0]) === n)[1];
    const rows = (k, a = app) => lines(`select p.version, g.galley_id, g.label, coalesce(g.url_path,'-'), g.seq, coalesce(g.submission_file_id::text,'-') from publication_galleys g join publications p on p.publication_id=g.publication_id where p.submission_id=${S.subs[k].id} order by p.publication_id, g.galley_id`, a).map((r) => { const [v, id, label, path, seq, file] = r.split('|'); return {v: Number(v), id, label, path, seq, file}; });
    const no = (k, v, label, a = app) => rows(k, a).find((r) => r.v === v && r.label === label).id;
    const {page, close} = await launch(app); const guest = await launch(app); const other = await launch(app); const G = guest.page; const asked = [];
    for (const p of [page, other.page]) p.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    const as = async (who, c, pg = page) => { await signIn(pg, `${S.t}${c}${who}`, {contextPath: `${S.t}${c}`}); await idle(pg); };

    /** The workflow's steps on one page of one install. */
    function desk(pg, a) {
        const wait = async (ms = 700) => { await idle(pg); await pg.waitForTimeout(ms); await idle(pg); };
        const panel = () => pg.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]'); const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`); const top = () => pg.getByRole('dialog').last(); const dlg = () => pg.locator('[data-cy="dialog"]').last();
        async function snap(label) { const s = await screen(pg).catch((e) => ({error: String(e.message).slice(0, 200)})); const i = await pg.evaluate(WF).catch((e) => ({error: String(e.message)})); record(`k3-${label}`, {...s, info: i}); await shot(pg, `k3-${label}`, {viewport: true}).catch(() => {}); return {...i, notices: s.notices, dialog: flat(s.text && s.text.dialog, 400)}; }
        async function press(entry, label) { const l = panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${esc(entry)}\\s*$`)}).last(); if (!(await l.count())) throw new Error(`no menu entry ${entry}`); await l.click({timeout: 10000}); await wait(900); return snap(label); }
        async function openAt(k, entry, label) {
            for (let n = 1; ; n++) {
                await pg.goto('about:blank'); await pg.goto(a.url(`/index.php/${ctx(k)}/en/dashboard/editorial?workflowSubmissionId=${S.subs[k].id}`)); await pg.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 40000}); await wait(800);
                try { return await press(entry, label); } catch (e) { if (n === 3) throw e; }
            }
        }
        async function right(name, label) { const b = region('controls-right').getByRole('button', {name: isOJS && name === PUBLISH ? /^(Publish|Schedule For Publication)$/ : new RegExp(`^${esc(name)}$`)}); await b.first().waitFor({timeout: 15000}).catch(() => {}); if (!(await b.count())) throw new Error(`no button ${name}: ${JSON.stringify((await pg.evaluate(WF)).right)}`); await b.first().click({timeout: 8000}); await wait(1300); return snap(label); }
        async function publish(k, label) {
            await openAt(k, TA, `${label}-ta`); await right(PUBLISH, `${label}-press`);
            if (isOJS && (await top().locator('select[name="issueId"]').count())) { const s = top().locator('select[name="issueId"]'); await s.selectOption(await s.locator('option').evaluateAll((os) => (os.find((o) => o.textContent.includes('Vol. 1 ')) || {}).value)); await top().locator('.pkpFormPage__footer button').last().click(); await wait(2200); }
            await pg.locator('.pkpWorkflow__publishModal').last().locator('.pkpFormPage__footer button').last().click({timeout: 8000}); await wait(2200); await snap(`${label}-after`); return db(k, a);
        }
        async function choose(n, label) { await region('controls-left').locator('button[aria-haspopup="menu"]').last().click(); await pg.waitForTimeout(400); await pg.getByRole('menuitem').nth(n - 1).click(); await wait(900); return snap(label); }
        async function create(k, label) { await openAt(k, TA, `${label}-ta`); await right('Create New Version', `${label}-ask`); await dlg().getByRole('button', {name: 'Yes', exact: true}).click(); await wait(2500); await snap(`${label}-created`); return db(k, a); }
        const save = async (label) => { await region('primary-items').locator('.pkpFormPage__footer button').last().click(); await wait(1800); return snap(label); };
        async function setDate(k, value, label) { await openAt(k, ENTRY, `${label}-entry`); const f = region('primary-items').locator('[name="datePublished"]').first(); if (await f.isDisabled()) { await region('primary-items').locator('.pkpFormField').filter({has: pg.locator('[name="datePublished"]')}).last().getByRole('button', {name: /Override/}).click(); await pg.waitForTimeout(300); } await f.fill(value); await f.blur(); return {fields: (await save(`${label}-saved`)).fields, db: db(k, a)}; }
        async function retitle(k, text, label) { await openAt(k, TA, `${label}-ta`); const f = region('primary-items').locator('iframe[id*="title-control-en"]').first(); const id = (await f.getAttribute('id')).replace(/_ifr$/, ''); await pg.waitForFunction((i) => window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized, id, {timeout: 30000}); await pg.frameLocator(`[id="${id}_ifr"]`).locator('body').click(); await pg.keyboard.press('ControlOrMeta+a'); await pg.keyboard.type(text); await pg.waitForTimeout(300); return (await save(`${label}-saved`)).notices; }
        // --- the "Galleys" page
        const manager = () => panel().locator('[data-cy="galley-manager"]').first(); const row = (label) => manager().locator('tbody tr').filter({has: pg.locator('td').first().filter({hasText: new RegExp(`^\\s*${esc(label)}\\s*$`)})}).first(); const button = (t) => manager().getByRole('button', {name: t, exact: true}); const form = () => pg.locator('form[id$="GalleyForm"]').last();
        async function menu(label, item) { await row(label).getByRole('button', {name: /More Actions/}).click(); await pg.waitForTimeout(500); const items = (await pg.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); if (item) { await pg.getByRole('menuitem', {name: item, exact: true}).click(); await wait(1500); } return items; }
        /** The upload window: the component when asked, the file, to the end; or closed at once. */
        async function upload(file, label, genre = MAIN) {
            const input = pg.locator('input[type="file"]').last(); await input.waitFor({state: 'attached', timeout: 30000}); await wait(500); const s = pg.locator('select[id^="genreId"]').last(); const offered = (await s.count()) ? (await s.locator('option').allInnerTexts()).map((x) => flat(x)) : null; await snap(`${label}-window`);
            if (!file) { await top().getByRole('button', {name: 'Close', exact: true}).first().click(); await wait(1500); return {offered}; }
            if (offered && (await s.isVisible())) { await s.selectOption({label: genre}); await wait(600); } await input.setInputFiles(file); await pg.waitForTimeout(800); await wait(1200);
            for (const b of ['Continue', 'Continue', 'Complete']) { const x = pg.getByRole('button', {name: b, exact: true}).last(); await x.waitFor({timeout: 20000}); await pg.waitForFunction((e) => !e.disabled, await x.elementHandle(), {timeout: 20000}); await x.click(); await wait(1600); } return {offered};
        }
        async function add(label, file, snapLabel, {urlPath, genre} = {}) { await button('Add galley').click(); await form().locator('[name="label"]').waitFor({timeout: 30000}); await wait(500); await form().locator('[name="label"]').fill(label); if (urlPath) await form().locator('[name="urlPath"]').fill(urlPath); await form().getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(1500); const u = await upload(file, snapLabel, genre); await wait(800); return u; }
        async function urlPath(label, value, snapLabel) { const items = await menu(label, 'Edit'); const b = form().locator('[name="urlPath"]'); await b.waitFor({timeout: 30000}); await wait(500); const o = {items, was: await b.inputValue(), disabled: await b.isDisabled()}; if (!o.disabled) { await b.fill(value); await b.blur(); await form().getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(2000); } o.after = (await snap(snapLabel)).galleys; return o; }
        return {wait, panel, region, top, snap, press, openAt, right, publish, choose, create, save, setDate, retitle, manager, row, button, menu, upload, add, urlPath};
    }
    const W = desk(page, app);

    try {
        if (on('lists')) await sect('lists', async (o) => {
            await as('mgr', 'g'); o.before = await W.openAt('L', 'Galleys', 'li-galleys'); o.draft = await W.add('Draft', null, 'li-draft'); o.withDraft = (await W.openAt('L', 'Galleys', 'li-galleys2')).galleys; o.rows = rows('L'); o.publish = await W.publish('L', 'li-p');
            for (const l of ['en', 'fr_CA']) o[l] = (await type(G, pubPath('L', '', l), `li-${l}`)).page; o.draftTyped = await type(G, pubPath('L', `/${no('L', 1, 'Draft')}`), 'li-draft-typed');
            await loc(G, 'landing page: main galley links', G.locator('ul.galleys_links a')); await loc(G, 'landing page: additional files', G.locator('ul.supplementary_galleys_links a'));
            // an order saved: the last listed galley moved to the top
            const g = await W.openAt('L', 'Galleys', 'li-order'); o.controls = g.controls; await W.button('Order').click(); await W.wait(600); const s = await W.snap('li-ordering'); o.ordering = s.controls; const last = (s.galleys || []).length - 1; const r = W.manager().locator('tbody tr'); for (let n = last; n > 0; n--) { await r.nth(n).locator('button').first().click(); await page.waitForTimeout(400); }
            o.arranged = (await W.snap('li-arranged')).galleys; const n0 = asked.length; await W.button('Save Order').click(); await W.wait(1500); o.saved = (await W.snap('li-saved')).galleys; o.asked = asked.slice(n0); o.reopened = (await W.openAt('L', 'Galleys', 'li-saved2')).galleys; o.rowsAfter = rows('L'); o.landing = (await type(G, pubPath('L'), 'li-ordered')).page.lists;
            // an order not saved: left behind through the side menu
            await W.button('Order').click(); await W.wait(600); await r.nth(1).locator('button').first().click(); await page.waitForTimeout(400); const n1 = asked.length; const away = await W.press(TA, 'li-leave'); o.left = {asked: asked.slice(n1), dialog: away.dialog && /unsaved|leave/i.test(away.dialog) ? away.dialog : null, back: (await W.press('Galleys', 'li-back')).galleys};
            o.chart = (await type(G, pubPath('FA'), 'li-chart')).page; // the chart on, a component of the journal's own
        });

        if (on('open')) await sect('open', async (o) => {
            const all = ['PDF', 'HTML', 'Text', 'Remote', ...(isOJS ? ['XML'] : [])]; o.page = (await type(G, pubPath('O'), 'op-page')).page;
            for (const l of ['en', 'fr_CA']) { o[l] = {}; const links = (await type(G, pubPath('O', '', l), `op-${l}`)).page.lists.flatMap((x) => x.links.map((y) => y.split(' -> ')[0])); o[l].links = links; for (const n of l === 'en' ? [...all, 'HTMLfr'] : ['PDF', 'HTML', 'HTMLfr']) { const t = links.find((x) => x === n || x.startsWith(`${n} (`)); o[l][n] = await pressOn(G, pubPath('O', '', l), t, `op-${l}-${n}`, {settle: n === 'XML' ? 5000 : 800}); if (o[l][n].page && o[l][n].page.reader) o[l][`${n} bar`] = await bar(G, `op-${l}-${n}`); } }
            await loc(G, 'reader page: return arrow', G.locator('header.header_view a.return')); await pressOn(G, pubPath('O'), 'PDF', 'op-loc'); await loc(G, 'PDF reader: "Download"', G.locator('header.header_view a.download'));
            for (const who of ['rd', 'mgr']) { await as(who, 'g', other.page); o[who] = await pressOn(other.page, pubPath('O'), 'PDF', `op-${who}-PDF`, {settle: 800}); }
            await as('mgr', 'g'); o.NI = {}; for (const l of ['en', 'fr_CA']) for (const n of ['PDF', ...(isOJS ? ['HTML'] : [])]) { const t = (await type(page, pubPath('NI', '', l), `op-NI-${l}`)).page.lists[0].links.map((y) => y.split(' -> ')[0]).find((x) => x.startsWith(n)); o.NI[`${l} ${n}`] = await pressOn(page, pubPath('NI', '', l), t, `op-NI-${l}-${n}`, {settle: 800}); if (l === 'en') o.NI[`${l} ${n} bar`] = await bar(page, `op-NI-${n}`); }
        });

        if (on('versions')) await sect('versions', async (o) => {
            await as('mgr', 'g'); await W.openAt('VA', 'Galleys', 've-galleys'); o.offered = (await W.add('PDF', FILES.pdf1, 've-add-pdf')).offered; await W.add('HTML', FILES.html1, 've-add-html'); await W.add('Text', FILES.text1, 've-add-text'); await W.add('XML', FILES.xml, 've-add-xml'); o.made = (await W.snap('ve-made')).galleys; o.madeRows = rows('VA'); await W.setDate('VA', FIRST, 've-date'); o.publish = await W.publish('VA', 've-p1');
            const kinds = ['PDF', 'HTML', 'Text', 'XML']; const walk = async (pg, address, label, names = kinds) => { const r = {}; for (const n of names) { r[n] = await pressOn(pg, address, n, `${label}-${n}`, {settle: n === 'XML' ? 5000 : 800}); if (r[n].page && r[n].page.reader) r[`${n} bar`] = await bar(pg, `${label}-${n}`); } return r; };
            o.one = await walk(G, pubPath('VA'), 've-one');
            if (isOJS) { const h = no('VA', 1, 'HTML'); for (const n of ['missing.png', 'missing.css']) o[n] = await type(G, pubPath('VA', `/${h}/${n}`, 'en', 'download'), `ve-${n}`); }
            // version 2: other files, another title; its preview's readers
            o.create = await W.create('VA', 've-v2'); await W.openAt('VA', 'Galleys', 've-galleys2'); for (const [n, f] of [['PDF', FILES.pdf2], ['HTML', FILES.html2], ['Text', FILES.text2]]) { o[`menu ${n}`] = await W.menu(n, 'Change File'); await W.upload(f, `ve-change-${n}`); } o.changed = rows('VA'); await W.retitle('VA', `Vtwo k3 ${S.t}`, 've-title');
            const draft = pubPath('VA', `/version/${pubOf('VA', 2)}`); o.today = new Date().toISOString().slice(0, 10); o.previewPage = (await type(page, draft, 've-preview')).page; o.undated = await walk(page, draft, 've-undated'); for (const who of ['se', 'au', 'rd']) { await as(who, 'g', other.page); o[`undated ${who}`] = await pressOn(other.page, draft, 'PDF', `ve-undated-${who}`, {settle: 800}); } o.undatedVisitor = await type(G, `${draft}/${no('VA', 2, 'PDF')}`, 've-undated-visitor');
            o.set = await W.setDate('VA', '2026-11-20', 've-dated'); o.dated = await walk(page, draft, 've-dated', isOJS ? ['PDF', 'HTML'] : ['PDF']);
            o.publish2 = await W.publish('VA', 've-p2'); o.older = await walk(G, pubPath('VA', `/version/${S.subs.VA.pub}`), 've-older'); o.current = await walk(G, pubPath('VA'), 've-current'); o.olderFr = {PDF: await type(G, pubPath('VA', `/version/${S.subs.VA.pub}/${no('VA', 1, 'PDF')}`, 'fr_CA'), 've-older-fr'), ...(isOJS ? {HTML: await type(G, pubPath('VA', `/version/${S.subs.VA.pub}/${no('VA', 1, 'HTML')}`, 'fr_CA'), 've-older-fr-html')} : {})};
            await loc(G, 'reader page: outdated notice', G.locator('.galley_view_notice_message'));
        });

        if (on('viewer')) await sect('viewer', async (o) => {
            const v = await launch(app); const p = v.page; const says = []; let answer = 'accept'; await p.context().addInitScript(() => { window.print = () => { window.k3printed = (window.k3printed || 0) + 1; }; }); p.on('dialog', async (d) => { says.push(`${d.type()} ${d.message()}`); await (answer === 'accept' ? d.accept() : d.dismiss()).catch(() => {}); });
            try {
                const at = pubPath('VA', `/version/${S.subs.VA.pub}`); const open = async (label) => { await pressOn(p, at, 'PDF', label, {settle: 1200}); return p.frames().find((x) => /viewer\.html/.test(x.url())); }; let f = await open('vi-open');
                const st = () => f.evaluate(() => { const a = window.PDFViewerApplication; const q = (s) => [...document.querySelectorAll(s)]; return {page: a.page, scale: Math.round(a.pdfViewer.currentScale * 100) / 100, thumbs: q('#thumbnailView .thumbnail, #thumbnailsView .thumbnail, [id^="thumbnail"] .thumbnailImageContainer, .thumbnail').length, sidebar: document.querySelector('#outerContainer') && document.querySelector('#outerContainer').className, find: document.querySelector('#findResultsCount') && document.querySelector('#findResultsCount').textContent.replace(/[^\w ]/g, ''), editors: q('.highlightEditor, .freeTextEditor, .inkEditor, .stampEditor').length, printed: window.k3printed || 0}; });
                o.toolbar = await f.evaluate(() => [...document.querySelectorAll('#toolbarContainer button, #toolbarContainer input, #toolbarContainer select')].filter((e) => e.getClientRects().length).map((e) => `${e.id}: ${e.getAttribute('aria-label') || e.title || e.innerText.trim()}${e.disabled ? ' (off)' : ''}`)); o.start = await st(); const hit = async (id, k, ms = 900) => { await f.locator(`#${id}`).click(); await p.waitForTimeout(ms); o[k] = await st(); };
                await hit('viewsManagerToggleButton', 'sidebarOpen', 1500); await keep(p, 'vi-sidebar'); await hit('viewsManagerToggleButton', 'sidebarShut'); await hit('next', 'next'); await hit('previous', 'previous'); await hit('zoomInButton', 'zoomIn'); await hit('zoomOutButton', 'zoomOut'); await f.locator('#viewFindButton').click(); await f.locator('#findInput').fill('reef'); await f.locator('#findInput').press('Enter'); await p.waitForTimeout(1200); o.found = await st(); await keep(p, 'vi-find'); await f.locator('#viewFindButton').click();
                await hit('printButton', 'print', 3000); o.save = await outcome(p, () => f.locator('#downloadButton').click(), 'vi-save');
                await f.locator('#secondaryToolbarToggleButton').click(); await p.waitForTimeout(500); o.toolsAt = await f.evaluate(() => { const b = document.querySelector('#secondaryToolbarToggleButton').getBoundingClientRect(); return {right: Math.round(b.right), of: innerWidth}; }); o.tools = await f.evaluate(() => [...document.querySelectorAll('#secondaryToolbar button, #secondaryToolbar a')].filter((e) => e.getClientRects().length).map((e) => e.innerText.trim())); await keep(p, 'vi-tools');
                const chooser = p.waitForEvent('filechooser', {timeout: 8000}); await f.locator('#secondaryOpenFile').click(); await (await chooser).setFiles(FILES.own); await p.waitForTimeout(2500); o.opened = await keep(p, 'vi-opened'); o.barAfterOpen = await bar(p, 'vi-opened');
                // a highlight, the way out refused, then taken; and with nothing drawn
                f = await open('vi-again'); const lineOf = async () => { const s = f.locator('.textLayer span').first(); await s.waitFor({timeout: 20000}); return s.boundingBox(); }; await f.locator('#editorHighlightButton').click(); await p.waitForTimeout(700); let b = await lineOf(); await p.mouse.move(b.x + 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width - 4, b.y + b.height / 2, {steps: 12}); await p.mouse.up(); await p.waitForTimeout(900); o.highlight = await st(); await keep(p, 'vi-highlight');
                answer = 'dismiss'; says.length = 0; await p.locator('header.header_view a.return').click(); await p.waitForTimeout(1500); o.stay = {asked: [...says], at: rel(p.url()), ...(await st())}; answer = 'accept'; says.length = 0; await p.locator('header.header_view a.return').click(); await p.waitForTimeout(2500); o.leave = {asked: [...says], at: rel(p.url())};
                f = await open('vi-reopened'); o.reopened = await st(); says.length = 0; await p.locator('header.header_view a.return').click(); await p.waitForTimeout(2000); o.leaveClean = {asked: [...says], at: rel(p.url())};
                f = await open('vi-text'); await f.locator('#editorFreeTextButton').click(); await p.waitForTimeout(500); b = await lineOf(); await p.mouse.click(b.x + 40, b.y + 200); await p.waitForTimeout(400); await p.keyboard.type('note'); await f.locator('#editorFreeTextButton').click(); await p.waitForTimeout(500); o.textTool = await st(); await hit('editorInkButton', 'drawTool'); await hit('editorStampButton', 'imageTool'); await keep(p, 'vi-text');
            } finally { await v.close(); }
        });

        if (on('addr')) await sect('addr', async (o) => {
            await as('mgr', 'g'); const cut = (r) => { const x = {hops: r.hops}; if (r.file) x.file = r.file; if (r.page) { x.h1 = r.page.h1; x.tab = r.page.tab; if (r.page.notices) x.notices = r.page.notices; if (r.page.reader) x.reader = {to: r.page.reader.download && r.page.reader.download.to, notice: r.page.reader.notice && r.page.reader.notice.text}; } if (r.errors) x.errors = r.errors; return x; };
            const many = async (pre, list, pg = G) => { const r = {}; for (const [n, u] of Object.entries(list)) r[n] = cut(await type(pg, u, `ad-${pre}-${n.replace(/[^\w]+/g, '_')}`)); return r; };
            // VB: "PDF" (URL Path "pdf") and "Print" (none) in both versions
            const V = (k, n) => `/version/${pubOf(k, n)}`; o.VBcreate = await W.create('VB', 'ad-VB'); const b = (v, l) => `/${no('VB', v, l)}`; o.VBrows = rows('VB'); o.VBpreviewLinks = (await type(page, pubPath('VB', V('VB', 2)), 'ad-VB-preview')).page.lists;
            const draftList = {'v2 PDF number': pubPath('VB', V('VB', 2) + b(2, 'PDF')), 'v2 pdf': pubPath('VB', `${V('VB', 2)}/pdf`), 'v2 Print number': pubPath('VB', V('VB', 2) + b(2, 'Print')), 'v2 PDF number bare': pubPath('VB', b(2, 'PDF')), 'v2 Print number bare': pubPath('VB', b(2, 'Print'))}; o.VBdraft = await many('VBdraft', draftList, page); o.VBdraftVisitor = await many('VBdraftV', draftList); await as('au', 'g', other.page); o.VBdraftAuthor = await many('VBdraftA', draftList, other.page);
            o.VBpublish = await W.publish('VB', 'ad-VBp'); const v1 = V('VB', 1); const v2 = V('VB', 2);
            const list = {'v1 PDF number bare': b(1, 'PDF'), 'v2 PDF number bare': b(2, 'PDF'), 'v1 Print number bare': b(1, 'Print'), 'v2 Print number bare': b(2, 'Print'), 'v1 PDF number at v1': v1 + b(1, 'PDF'), 'v2 PDF number at v2': v2 + b(2, 'PDF'), 'v1 Print number at v1': v1 + b(1, 'Print'), 'v2 Print number at v1': v1 + b(2, 'Print'), 'pdf bare': '/pdf', 'pdf at v1': `${v1}/pdf`, 'nosuch bare': '/nosuchgalley', 'nosuch at v1': `${v1}/nosuchgalley`, 'number 999999': '/999999'};
            const views = (k, l, op = 'view') => Object.fromEntries(Object.entries(l).map(([n, r]) => [n, pubPath(k, r, 'en', op)])); o.VB = await many('VB', views('VB', list)); o.VBdownload = await many('VBd', views('VB', {'v1 PDF number at v1': list['v1 PDF number at v1'], 'v1 PDF number and file at v1': `${v1}${b(1, 'PDF')}/${rows('VB').find((r) => r.v === 1 && r.label === 'PDF').file}`, 'v1 Print number at v1': list['v1 Print number at v1'], 'v1 PDF number bare': b(1, 'PDF'), 'v1 Print number bare': b(1, 'Print')}, 'download'));
            // the older version's "Print" given a URL Path while published
            await W.openAt('VB', TA, 'ad-VB-ta'); await W.choose(1, 'ad-VB-v1'); await W.press('Galleys', 'ad-VB-v1-galleys'); o.VBpath = await W.urlPath('Print', 'print', 'ad-VB-v1-path').catch((e) => ({failed: flat(e.message, 300)})); o.VBrowsAfter = rows('VB'); o.VBafter = await many('VBafter', views('VB', {'v1 Print number at v1': list['v1 Print number at v1'], 'v1 print at v1': `${v1}/print`, 'v1 Print number bare': b(1, 'Print'), 'print bare': '/print'}));
            // VC: the URL Path changed on version 2
            o.VCcreate = await W.create('VC', 'ad-VC'); await W.openAt('VC', 'Galleys', 'ad-VC-galleys'); o.VCpath = await W.urlPath('PDF', 'pdfnew', 'ad-VC-path'); const c1 = no('VC', 1, 'PDF'); const c2 = no('VC', 2, 'PDF'); const w1 = V('VC', 1); const w2 = V('VC', 2); o.VCrows = rows('VC');
            const cd = views('VC', {'v2 number at v2': `${w2}/${c2}`, 'v2 pdfnew at v2': `${w2}/pdfnew`, 'v2 number bare': `/${c2}`, 'pdfnew bare': '/pdfnew'}); o.VCdraft = await many('VCdraft', cd, page); o.VCdraftVisitor = await many('VCdraftV', cd); o.VCpreviewPress = cut(await pressOn(page, pubPath('VC', w2), 'PDF', 'ad-VC-preview-press'));
            o.VCpublish = await W.publish('VC', 'ad-VCp'); o.VC = await many('VC', views('VC', {'v1 number at v1': `${w1}/${c1}`, 'pdf at v1': `${w1}/pdf`, 'pdf bare': '/pdf', 'v1 number bare': `/${c1}`, 'v2 number bare': `/${c2}`, 'pdfnew bare': '/pdfnew'})); o.VCdownload = await many('VCd', views('VC', {'v1 number at v1': `${w1}/${c1}`, 'pdf bare': '/pdf'}, 'download'));
            // P: the item itself has a URL Path
            const paths = () => { const q = (l) => `/${no('P', 1, l)}`; return {'number': '', 'number, PDF number': q('PDF'), 'number, pdf': '/pdf', 'number, Print number': q('Print'), 'number, HTML number': q('HTML'), 'number, nosuch': '/nosuchgalley', 'number, version 1': V('P', 1), 'number, version 1, Print number': V('P', 1) + q('Print')}; };
            const both = async (pre) => ({byNumber: await many(`${pre}n`, Object.fromEntries(Object.entries(paths()).map(([n, r]) => [n, byNumber('P', r)]))), byPath: await many(`${pre}p`, Object.fromEntries(Object.entries(paths()).map(([n, r]) => [n.replace('number', 'path'), pubPath('P', r)])))}); o.P = await both('P'); o.Ppress = {}; for (const n of ['PDF', 'Print', 'HTML', 'Text', ...(isOJS ? ['XML'] : [])]) { const r = await pressOn(G, pubPath('P'), n, `ad-P-press-${n}`, {settle: 800}); o.Ppress[n] = cut(r); if (r.page && r.page.reader && r.page.reader.download) o.Ppress[`${n} bar`] = await bar(G, `ad-P-${n}`); }
            await W.create('P', 'ad-P'); o.Ppublish = await W.publish('P', 'ad-Pp'); o.P2 = await both('P2'); o.P2rows = rows('P'); o.P2press = {}; for (const n of ['PDF', 'HTML', 'Text']) o.P2press[n] = cut(await pressOn(G, pubPath('P', V('P', 1)), n, `ad-P2-press-${n}`, {settle: 800}));
        });

        if (on('copy') && isOPS) await sect('copy', async (o) => {
            const own = await ownServer(app); const A = own.app; const b = await launch(A); const v = await launch(A); const api = await request.newContext({baseURL: A.baseURL, extraHTTPHeaders: {'X-Test-Key': app.testApiKey}, timeout: 90000});
            try {
                o.level = lines(`select setval(pg_get_serial_sequence('publications','publication_id'), greatest((select max(galley_id) from publication_galleys), (select max(publication_id) from publications))), setval(pg_get_serial_sequence('publication_galleys','galley_id'), greatest((select max(galley_id) from publication_galleys), (select max(publication_id) from publications)))`, A);
                const r = await (await api.post('/index.php/index/api/v1/_test/scenarios/submission', {data: {tag: `${S.t}Q`, context: `${S.t}g`, submitter: `${S.t}gau`, title: `Q k3 ${S.t}`, published: true, datePublished: FIRST, urlPath: `q-${S.t}`, galleys: [{label: 'PDF', file: PDF}]}})).json(); if (!r.submissionId) { o.seedError = r; return; } S.subs.Q = {ctx: 'g', id: r.submissionId, pub: r.publicationId, title: 'Q', urlPath: `q-${S.t}`}; o.rows = rows('Q', A); o.pubs = db('Q', A);
                o.one = await type(v.page, byNumber('Q', `/version/${r.publicationId}`), 'co-one', A); await signIn(b.page, `${S.t}gmgr`, {contextPath: `${S.t}g`}); const w = desk(b.page, A); await w.create('Q', 'co-v2'); await w.retitle('Q', `Qtwo k3 ${S.t}`, 'co-title'); o.publish = await w.publish('Q', 'co-p2'); o.rows2 = rows('Q', A); o.two = await type(v.page, byNumber('Q', `/version/${r.publicationId}`), 'co-two', A); o.twoByPath = await type(v.page, pubPath('Q', `/version/${r.publicationId}`), 'co-two-path', A);
            } finally { await api.dispose(); await b.close(); await v.close(); own.close(); }
        });

        if (on('supp')) await sect('supp', async (o) => {
            await as('mgr', 'g'); await W.openAt('PU', 'Galleys', 'su-PU'); o.draft = (await W.add('Empty', null, 'su-PU-empty')).offered; o.publish = await W.publish('PU', 'su-PUp'); const log = serverLog(app); await as('rd', 'g', other.page);
            const cut = (r) => ({hops: r.hops.map((h) => h.replace(`/index.php/${S.t}g/en`, '')), chars: undefined, h1: r.page && r.page.h1, body: r.page && flat(r.page.body, 80), file: r.file}); const ops = isOJS ? ['article'] : ['article', 'preprint'];
            for (const op of ops) for (const k of ['PD', 'PR', 'PU', 'RO', 'UP', 'P']) {
                const gs = rows(k); const file = lines(`select submission_file_id from submission_files where submission_id=${S.subs[k].id} order by 1`)[0]; const tails = {alone: '', slash: '/', file: `/${file || 1}`, galley: `/${gs[0].id}`, none: '/999999', zero: '/0'};
                for (const [who, pg] of [['visitor', G], ['reader', other.page], ['manager', page]]) for (const [n, t] of Object.entries(tails)) { if (who === 'reader' && !['alone', 'file'].includes(n)) continue; const m = log.mark(); const r = await type(pg, `/index.php/${S.t}g/en/${op}/downloadSuppFile/${S.subs[k].id}${t}`, `su-${op}-${k}-${who}-${n}`); const c = cut(r); const l = r.hops.some((h) => /^5/.test(h)) ? log.since(m, {only: `/${S.t}g/`}).map((x) => flat(x, 260)).slice(0, 4) : undefined; o[`${op} ${k} ${who} ${n}`] = {...c, log: l}; }
            }
            // an item with a URL Path, typed by it
            for (const n of ['', '/1']) { const r = await type(G, `/index.php/${S.t}g/en/${view}/downloadSuppFile/${S.subs.P.urlPath}${n}`, `su-path${n ? '-1' : ''}`); o[`by path${n}`] = cut(r); }
        });

        if (on('issue') && isOJS) await sect('issue', async (o) => {
            const log = serverLog(app); const walk = async (c, label) => { const r = {}; const i = S.issue[c]; for (const g of i.galleys) { await G.goto(app.url(`/index.php/${S.t}${c}/en/issue/view/${i.id}`)); await idle(G); const l = G.locator('a[class*="obj_galley_link"]').filter({hasText: g.label}).first(); const m = log.mark(); r[g.label] = {...(await outcome(G, () => l.click(), `is-${label}-${g.label.replace(' ', '-')}`, {settle: 1500})), log: log.since(m, {only: `/${S.t}${c}/`}).map((x) => flat(x, 300)).slice(0, 5)}; } return r; };
            o.on = await walk('g', 'on'); await as('mgr', 'x'); const p = plug(); await p.open('x'); o.set = await p.set('lensgalleyplugin', false); o.off = await walk('x', 'off'); await p.open('x'); o.back = await p.set('lensgalleyplugin', true); o.onAgain = await walk('x', 'back');
        });

        if (on('plugins')) await sect('plugins', async (o) => {
            await as('mgr', 'x'); const p = plug(); await p.open('x'); await W.snap('pl-fresh'); const ids = ['pdfjsviewerplugin', 'htmlarticlegalleyplugin', 'lensgalleyplugin', 'citationstylelanguageplugin', 'pflplugin', 'recommendbyauthorplugin', 'recommendbysimilarityplugin']; o.fresh = {}; for (const i of ids) o.fresh[i] = await p.read(i);
            const names = ['PDF', 'HTML', 'Text', ...(isOJS ? ['XML'] : [])]; const cut = (r) => (r.file ? `downloads ${r.file.name}; stayed ${r.stayed}` : `opens ${r.at}: ${r.page.reader ? `reader, links ${r.page.reader.links}` : r.page.lens ? 'lens' : flat(r.page.body || JSON.stringify(r.page.h1), 80)}`); const walk = async (label) => { const r = {}; for (const n of names) r[n] = cut(await pressOn(G, pubPath('XA'), n, `pl-${label}-${n}`, {settle: n === 'XML' ? 5000 : 500})); if (isOPS || /pdf|on/.test(label)) for (const n of ['PDF', 'HTML']) r[`URL Path item, ${n}`] = cut(await pressOn(G, pubPath('XP'), n, `pl-${label}-XP-${n}`)); return r; };
            o.on = await walk('on'); for (const i of isOJS ? ids.slice(0, 3) : ids.slice(0, 1)) { await p.open('x'); o[`off ${i}`] = await p.set(i, false); await W.snap(`pl-off-${i}`); o[`walk ${i} off`] = await walk(`off-${i.slice(0, 4)}`); await p.open('x'); o[`on ${i}`] = await p.set(i, true); } o.onAgain = await walk('on2');
        });

        if (on('components')) await sect('components', async (o) => {
            const open = async (c, label) => { await page.goto('about:blank'); await page.goto(app.url(`/index.php/${S.t}${c}/en/management/settings/workflow`)); await W.wait(); const sub = page.getByRole('tab', {name: 'Submission', exact: true}).first(); if (await sub.count()) { await sub.click(); await W.wait(400); } await page.getByRole('tab', {name: 'Components', exact: true}).first().click(); await page.locator('[id^="component-grid-settings-genre"] tr.gridRow').first().waitFor({timeout: 20000}); await W.wait(500); await W.snap(label); return page.locator('[id^="component-grid-settings-genre"] tr.gridRow').evaluateAll((rs) => rs.map((r) => ({id: r.id, name: r.innerText.replace(/\s+/g, ' ').replace(/^ ?Settings /, '').trim()}))); };
            const edit = async (id) => { const t = page.locator(`tr#${id} a.show_extras`).first(); await t.click(); await page.waitForTimeout(400); await page.locator(`tr#${id} + tr`).getByRole('link', {name: 'Edit', exact: true}).first().click(); const f = page.locator('#genreForm').last(); await f.waitFor({timeout: 20000}); await W.wait(400); return f; }; const read = (f) => f.evaluate((e) => [...e.querySelectorAll('input[type=checkbox]')].map((c) => `${c.name}=${c.checked}: ${((c.closest('label') || e.querySelector(`label[for="${c.id}"]`) || {}).innerText || '').trim()}`));
            await as('mgr', 'x'); const x = await open('x', 'cm-list'); o.fresh = {}; for (const r of x) { const f = await edit(r.id); o.fresh[r.name] = await read(f); await W.top().getByRole('link', {name: 'Cancel', exact: true}).or(W.top().getByRole('button', {name: 'Cancel', exact: true})).first().click(); await f.waitFor({state: 'hidden', timeout: 10000}).catch(() => {}); await W.wait(300); }
            await as('mgr', 'f'); o.before = (await type(G, pubPath('FA'), 'cm-FA')).page.lists; const f0 = await open('f', 'cm-f'); const data = f0.find((r) => r.name === 'Data Set'); let f = await edit(data.id); await f.locator('input[name="dependent"]').check(); await f.locator('input[name="dependent"]').blur(); await W.snap('cm-dependent'); const n0 = asked.length; await W.top().getByRole('button', {name: 'Close', exact: true}).first().click(); await W.wait(1000); o.closed = {asked: asked.slice(n0)}; await open('f', 'cm-f2'); f = await edit(data.id); o.reopened = await read(f);
            await f.locator('input[name="dependent"]').check(); await f.locator('button[type="submit"]').first().click(); await f.waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); await W.wait(600); o.savedNotices = (await W.snap('cm-saved')).notices; o.dependent = (await type(G, pubPath('FA'), 'cm-FA-dependent')).page.lists; o.dependentTyped = await type(G, pubPath('FA', `/${no('FA', 1, 'Data')}`), 'cm-FA-data-typed'); const g = await W.openAt('FA', 'Galleys', 'cm-FA-galleys'); o.galleysPage = g.galleys; if ((g.controls || []).includes('Add galley')) o.offered = (await W.add('Later', null, 'cm-FA-add')).offered; else o.offered = {controls: g.controls};
        });
        if (on('flags')) await sect('flags', async (o) => {
            await as('mgr', 'f');
            const list = async (label) => { await page.goto('about:blank'); await page.goto(app.url(`/index.php/${S.t}f/en/management/settings/workflow`)); await W.wait(); const sub = page.getByRole('tab', {name: 'Submission', exact: true}).first(); if (await sub.count()) { await sub.click(); await W.wait(400); } await page.getByRole('tab', {name: 'Components', exact: true}).first().click(); const r = page.locator('[id^="component-grid-settings-genre"] tr.gridRow').filter({hasText: 'Data Set'}).first(); await r.waitFor({timeout: 20000}); await W.wait(500); const id = await r.getAttribute('id'); await page.locator(`tr#${id} a.show_extras`).first().click(); await page.waitForTimeout(400); await page.locator(`tr#${id} + tr`).getByRole('link', {name: 'Edit', exact: true}).first().click(); const f = page.locator('#genreForm').last(); await f.waitFor({timeout: 20000}); await W.wait(400); await W.snap(label); return f; };
            const state = (f) => f.evaluate((e) => ['dependent', 'supplementary'].filter((n) => e.querySelector(`input[name="${n}"]`).checked).join('+') || 'neither');
            for (const [label, dep, sup] of [['both', true, true], ['dependent', true, false], ['neither', false, false], ['supplementary', false, true]]) {
                let f = await list(`fl-${label}-form`); await f.locator('input[name="dependent"]').setChecked(dep); await f.locator('input[name="supplementary"]').setChecked(sup); await f.locator('button[type="submit"]').first().click(); await f.waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); await W.wait(600);
                f = await list(`fl-${label}-saved`); o[label] = {saved: await state(f), lists: (await type(G, pubPath('FA'), `fl-${label}-page`)).page.lists};
            }
        });
    } finally {
        record('k3-facts', {...facts, [`asked:${PARTS.join('+')}`]: asked}, {merge: true}); await other.close(); await guest.close(); await close();
    }

    /** Settings › Website › Plugins: a row read, its box pressed. */
    function plug() {
        const row = (id) => page.locator(`#pluginGridContainer tr.gridRow[id$="-row-${id}"]`);
        return {
            async open(c) { await page.goto('about:blank'); await page.goto(app.url(`/index.php/${S.t}${c}/en/management/settings/website`)); await W.wait(); await page.locator('#plugins-button').first().click(); await page.locator('#pluginGridContainer tr.gridRow').first().waitFor({timeout: 30000}); await W.wait(500); },
            async read(id) { const r = row(id); if (!(await r.count())) return 'no row'; const t = r.locator('a.show_extras'); let links = []; if (await t.count()) { await t.first().click(); await page.waitForTimeout(300); links = (await page.locator(`tr[id$="-row-${id}"] + tr a`).allInnerTexts()).map((x) => flat(x)).filter(Boolean); } const group = await r.evaluate((e) => { let p = e; while (p) { p = p.previousElementSibling || (p.parentElement && p.parentElement.previousElementSibling); if (p && /category/i.test(`${p.className} ${p.innerHTML.slice(0, 300)}`) && !/gridRow/.test(p.className)) return p.innerText.trim().slice(0, 60); } return null; }).catch(() => null); return {text: flat(await r.innerText(), 60), ticked: await r.getByRole('checkbox').first().isChecked(), links, group}; },
            async set(id, want) { const b = row(id).getByRole('checkbox').first(); const o = {was: await b.isChecked()}; if (o.was === want) return o; await screen(page).catch(() => {}); await b.click({noWaitAfter: true}); await page.waitForTimeout(900); const d = page.locator('[role="dialog"]:visible'); if (await d.count()) { o.question = flat(await d.last().innerText(), 200); await d.last().getByRole('button', {name: 'OK', exact: true}).first().click(); } await page.waitForTimeout(1200); o.notices = (await screen(page)).notices; await W.wait(500); o.now = await row(id).getByRole('checkbox').first().isChecked(); return o; },
        };
    }
});
