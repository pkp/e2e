// U13 on stable-3_5_0, claim check chunk K5: the "Downloads" chart, "References", the Publication Facts Label, the recommendations, peer reviews
// (spec lines/stable-3_5_0/docs/specs/U13-article-landing-page-and-reading.md: Fields 170–187, Rules 17–20 and 23, Settings 6–9, Side effects
// "Usage statistics"; register A3, A10, A17, OJS3, OJS7, OJS8; notes k, l, m, n, o, p, q13, q14, q15, q23, q24, q28).
//
// PART= one or more (comma separated; default all, this order, each app taking the parts it has). `seed` writes outFile('k5-seed.json'), which the other
// parts read, so a part alone needs a seed of the same PROBE_RUN; a part that changes something (cache, version, refs, recs, pfl, dates) needs a new seed to run again.
//   seed     scratch contexts (tag u13k5<run>): …c chart and references (three apps); {OJS} …r recommendations; …p, …q, …e, …n Publication Facts; …o, …a, …d
//            peer reviews by review type; …w windows with a date box ({OMP} …o and …w too)
//   chart    every seeded item's chart, signed out, bar; each month pointed at; headings and accessibility tree; French; Reader, Manager; then the Manager
//            switches the option on screen to line, none and bar again, the page read after each
//   first    a context of its own (tag u13k5…f): an item published on the 1st of a month, one on the last day of one, one dated in the next month; the chart's months
//   stats    the counted downloads beside Statistics › "Articles" ("Preprints"), "Files" pressed; then PDF, HTML, Word and Data Set opened signed out, the usage log read
//   cache    a downloaded day added after the first opening, reload, new browser, the Site Administrator's "Delete Data Caches"
//   version  {OJS, OPS} a second version published on screen, then the first one unpublished: from which day the chart counts
//   refs     the "References" block, a link pressed (outside addresses answered in the browser), the setting switched off on screen
//   recs     {OJS} both recommendation plugins off, ticked on screen, both lists, their page links, the search link. Runs the fleet's queued jobs (drainJobs) first
//   pfl      {OJS} in k5-pfl.js beside this file: on a copy of the install (ownServer) whose outside addresses are answered by pfl-stub.js beside this file: the settings window (every
//            refusal, what it keeps, Cancel, Close, leaving), the panel row by row, both ends of each setting, sections, Start Date, languages
//            installed on the copy, the figures' service out of reach
//   reviews  {OJS} an article with completed reviews of each type; {OMP} a book, the control
//   dates    {OJS, OMP} impossible and other-format dates typed in every window with a date box
//
// Run (each app twice, PROBE_RUN=s1 then s2; pfl alone takes about ten minutes, so give it its own call; PFL_STEPS=<regex> runs only the steps of `pfl` it matches, `ticked` with them):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U13-stable-3_5_0 PROBE_AGENT=ccK5 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U13-stable-3_5_0/K5/k5.js
// Facts: k5-facts-<run>-<app>.json; each screen k5-<label>-<run>-<app>.json / .png; the parts that died: k5-summary. No assertions.
const fs = require('fs'); const path = require('path'); const {spawn} = require('child_process');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql, ownServer, usageLog, serverLog, drainJobs, axExposure, rawKeys} = require('../../../probe');

process.on('unhandledRejection', (e) => console.log('[k5 a wait nobody read]', String(e && e.message).split('\n')[0])); // a press that failed leaves its answer's wait behind
const RUN = process.env.PROBE_RUN || 's1'; const T = 30000;
const ALL = ['seed', 'chart', 'first', 'stats', 'cache', 'version', 'refs', 'recs', 'reviews', 'dates', 'pfl'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL; for (const p of PARTS) if (!ALL.includes(p)) throw new Error(`no part ${p}`);
const on = (p) => PARTS.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 600));
const rel = (u) => String(u == null ? '' : u).replace(/^https?:\/\/127[^/]+/, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ymd = (d) => d.toISOString().slice(0, 10); const daysAgo = (n) => ymd(new Date(Date.now() - n * 864e5));
const monthDay = (delta, day) => { const d = new Date(); return ymd(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + delta, day))); };
const OUTSIDE = /^https?:\/\/([a-z0-9-]+\.)*(example\.org|doi\.org|sfu\.ca|doaj\.org|scopus\.com|clarivate\.com|latindex\.org|google\.com|nih\.gov)\//;

const REFS = ['Quillfeather, A. (2019). Kestrel flight. Journal of Birds, 3(2), 10-20. https://doi.org/10.1234/kestrel.2019.', 'Smith & Jones (2020). Values < 5 and > 3 matter. Ridge Press.',
    'Archive of ridge data (ftp://files.example.org/ridge/data.csv) accessed 2026.', 'Plain reference with no address, 1999.', 'Web page, see https://example.org/path?x=1&y=2, retrieved 2025.',
    'Report in parentheses (https://doi.org/10.1234/u13ir23).', 'Semi https://example.org/semi; colon https://example.org/colon: end.', 'Without a scheme www.example.org/page and doi:10.1234/abc.',
    'Brackets [https://example.org/br] and quotes "https://example.org/q" end.', 'Parentheses then comma (https://example.org/pc), end.', 'Parentheses then semicolon (https://example.org/ps); end.'];

// ---------------------------------------------------------------- what is read on an article's page
/** The chart as the page holds it. */
const CHART = () => {
    const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const vis = (e) => !!(e && e.getClientRects().length); const section = document.querySelector('section.item.downloads_chart'); const canvas = document.querySelector('canvas.usageStatsGraph');
    let drawn = null; if (canvas && typeof Chart !== 'undefined' && Chart.getChart) { const c = Chart.getChart(canvas); if (c) drawn = {type: c.config.type, bars: (c.data.labels || []).map((l, i) => `${l}=${c.data.datasets[0].data[i] == null ? 'none' : c.data.datasets[0].data[i]}`).join(' '), scale: c.scales.y ? c.scales.y.ticks.map((t) => t.label).join(' ') : null}; }
    const m = 'Download data is not yet available.'; const holders = [...document.querySelectorAll('body *')].filter((e) => !e.children.length && (e.textContent || '').includes(m));
    return {h1: f((document.querySelector('h1') || {}).innerText), section: !!section, inMain: !!(section && section.closest('.main_entry')), text: section ? f(section.innerText) : null, size: canvas ? [canvas.clientWidth, canvas.clientHeight] : null, drawn, sentence: holders.filter(vis).length, sentenceInPage: holders.length,
        controls: section ? [...section.querySelectorAll('button, select, input, a')].map((e) => f(e.innerText || e.name)) : null, headings: [...document.querySelectorAll('h2')].map((h) => (h.closest('.pkp_screen_reader') ? '(sr) ' : '') + f(h.textContent))};
};
/** The Publication Facts box: where it stands, open or closed, its rows and links. */
const BOX = () => {
    const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const sec = document.querySelector('section.pflPlugin'); const el = document.querySelector('publication-facts-label'); const side = document.querySelector('.entry_details');
    const o = {h1: f((document.querySelector('h1') || {}).innerText), section: !!sec, sideOrder: side ? [...side.children].map((c) => c.className.replace(/^item ?/, '') || 'item') : null, ci: [...document.querySelectorAll('.ciStatement')].map((e) => `${f(e.closest('li').querySelector('.name') && e.closest('li').querySelector('.name').innerText)}: ${f(e.innerText)}`), das: f((document.querySelector('#data-availability-statement') || {}).innerText) || null};
    if (!el) return o; const r = el.shadowRoot; const btn = r && r.querySelector('#pfl-button-open-facts'); const box = el.getBoundingClientRect(); o.boxHeight = Math.round(box.height); if (!btn) { o.box = 'empty'; return o; }
    o.box = f(btn.innerText); o.expanded = btn.getAttribute('aria-expanded'); const tbl = r.querySelector('#pfl-fact-table'); o.panelShown = getComputedStyle(tbl).display !== 'none'; if (!o.panelShown) return o;
    o.lines = [...tbl.querySelectorAll('h2, .pfl-header-row, .pfl-body-row, #pfl-table-footer')].filter((e) => e.getClientRects().length && !e.classList.contains('pfl-sr-only')).map((e) => f(e.innerText.replace(/\n+/g, ' | ')));
    o.links = [...tbl.querySelectorAll('a')].filter((a) => a.getClientRects().length).map((a) => `${f(a.innerText) || '[icon]'} -> ${(a.getAttribute('href') || '').replace(/^https?:\/\/127[^/]+/, '')}${a.target ? ` (${a.target})` : ''}${a.getAttribute('aria-description') ? ` "${a.getAttribute('aria-description')}"` : ''}`); return o;
};
/** Everything under the article: the recommendation lists. */
const LISTS = () => {
    const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const p = (h) => (h || '').replace(/^https?:\/\/127[^/]+/, ''); const root = document.querySelector('.obj_article_details');
    const read = (id, pages) => { const s = document.getElementById(id); if (!s) return null; const pg = pages[0] === '.' ? s.querySelector(pages) : document.getElementById(pages); return {heading: f((s.querySelector('h2, h3') || {}).innerText), insideArticle: !!(root && root.contains(s)), items: [...s.querySelectorAll('ul > li')].map((li) => f(li.innerText)), firstLinks: [...(s.querySelector('ul > li') || document.createElement('i')).querySelectorAll('a')].map((a) => `${f(a.innerText)} -> ${p(a.getAttribute('href'))}`), pages: pg ? f(pg.innerText) : null, pageLinks: pg ? [...pg.querySelectorAll('a')].map((a) => `${f(a.innerText)} -> ${p(a.getAttribute('href'))}`) : null}; };
    const more = document.getElementById('articlesBySimilaritySearch'); const o = {h1: f((document.querySelector('h1') || {}).innerText), byAuthor: read('articlesBySameAuthorList', 'articlesBySameAuthorPages'), similar: read('articlesBySimilarityList', '.cmp_pagination'), scrollY: Math.round(scrollY)};
    if (o.similar) o.similar.search = more && {text: f(more.innerText), href: p((more.querySelector('a') || document.createElement('a')).getAttribute('href'))};
    o.under = root ? [...root.parentElement.children].filter((e) => e !== root && e.tagName !== 'H1').map((e) => e.id || e.className) : null; return o;
};
/** The "References" block. */
const REFERENCES = () => { const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const s = document.querySelector('.item.references'); return {headings: [...document.querySelectorAll('h2')].map((h) => f(h.textContent)), block: s && {heading: f(s.querySelector('h2').innerText), inMain: !!s.closest('.main_entry'), items: [...s.querySelectorAll('.value > p')].map((p) => ({text: f(p.innerText), links: [...p.querySelectorAll('a')].map((a) => `${f(a.innerText)} -> ${a.getAttribute('href')}${a.target ? ` (${a.target})` : ''}`)}))}}; };
const AX = async (page) => { // the accessibility tree, in order, between the "Downloads" headings
    const cdp = await page.context().newCDPSession(page); try {
        const {nodes} = await cdp.send('Accessibility.getFullAXTree'); const by = new Map(nodes.map((n) => [n.nodeId, n])); const seq = []; const walk = (n) => { if (!n.ignored && n.role && !/^(generic|none|InlineTextBox|RootWebArea|LineBreak|StaticText|section)$/.test(n.role.value)) seq.push(`${n.role.value}:${flat(n.name && n.name.value, 60) || ''}`); for (const c of n.childIds || []) { const k = by.get(c); if (k) walk(k); } }; walk(nodes.find((n) => !n.parentId) || nodes[0]);
        const i = seq.map((x, k) => (/^heading:(Downloads|Téléchargements)$/.test(x) ? k : -1)).filter((k) => k >= 0); return {downloadsHeadings: i.length, fromFirst: i.length ? seq.slice(i[0], (i[1] == null ? i[0] : i[1]) + 5) : null};
    } finally { await cdp.detach().catch(() => {}); }
};

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs'; const isOMP = app.name === 'omp'; const isOPS = app.name === 'ops';
    const PDF = isOPS ? 'preprint.pdf' : 'article.pdf'; const HTML = isOPS ? 'preprint.html' : 'article.html'; const DOCX = isOPS ? 'preprint.docx' : 'article.docx';
    const seedFile = outFile('k5-seed.json'); const facts = {}; const parts = {}; const bad = []; const asked = [];
    const fact = (k, v) => { facts[k] = v; console.log(`[k5 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 260)); };
    async function sect(name, fn) {
        const t0 = Date.now(); const o = {}; const step = async (k, f) => { try { o[k] = await f(); } catch (e) { o[k] = {ERROR: flat(e.stack || e, 700)}; console.log(`[k5 ${name} › ${k} FAILED]`, flat(e.message, 300)); } record('k5-facts', {[name]: o}, {merge: true}); return o[k]; };
        try { await fn(o, step); parts[name] = {ok: !Object.values(o).some((v) => v && v.ERROR), s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: flat(e.stack || e, 900)}; console.log(`[${name} FAILED]`, parts[name].error); }
        fact(name, o); record('k5-facts', {[name]: o}, {merge: true}); record('k5-summary', parts, {merge: true});
    }
    const lines = (q, a = app) => String(sql(a, q)).split('\n');

    // ================================================================================================ seed
    if (on('seed')) await sect('seed', async (o) => {
        const t = tag(`u13k5${RUN}`); const S = {t, subs: {}, ctx: {}}; const year = new Date().getUTCFullYear(); const FIRST = monthDay(-3, 15); S.first = FIRST; S.today = ymd(new Date());
        const mkCtx = async (c, people, spec = {}) => {
            const p = `${t}${c}`; const users = people.map(([k, role, givenName, familyName]) => ({username: `${p}${k}`, roles: [role], givenName, ...(familyName ? {familyName} : {})})); const {context, ...rest} = spec;
            const r = await app.api.createContext({tag: p, users, ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), ...(isOJS ? {issues: [{volume: 1, number: 1, year, published: true, datePublished: '2024-01-10'}]} : {}), ...rest, context: {name: `U13 K5 ${c} ${RUN}`, acronym: 'KFIVE', contactName: 'Pat Principal', contactEmail: `${p}pc@mail.test`, ...(context || {})}}); S.ctx[c] = r.contextId; return r;
        };
        const mk = async (c, k, by, spec) => {
            const title = spec.title || `${k} k5 ${t}`; const issue = isOJS && spec.published && !spec.issue ? {issue: {volume: 1, number: 1, year}} : {};
            try { const r = await app.api.createSubmission({tag: `${t}${c}${k}`, context: `${t}${c}`, submitter: `${t}${c}${by}`, ...issue, ...spec, title}); S.subs[k] = {ctx: c, id: r.submissionId, pub: r.publicationId, title}; } catch (e) { S.subs[k] = {ctx: c, error: flat(e.message, 500)}; console.log(app.name, 'seed FAILED', k, S.subs[k].error); }
            fs.writeFileSync(seedFile, JSON.stringify(S, null, 2)); return S.subs[k];
        };
        const team = [['mgr', 'manager', 'Mia', 'Manager'], ['se', 'sectionEditor', 'Sam', 'Section'], ['au', 'author', 'Ari', 'Author'], ['rd', 'reader', 'Rae', 'Reader']]; const two = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};
        const pdf = isOMP ? {publicationFormats: [{name: 'PDF', file: PDF, genre: 'Book Manuscript'}]} : {galleys: [{label: 'PDF', file: PDF}]}; const live = (more = {}) => ({published: true, ...pdf, ...more});
        const day = new Date().getUTCDate();
        await mkCtx('c', team, {themeOptions: {displayStats: 'bar'}, context: two});
        await mk('c', 'T', 'au', live({usage: [{daysAgo: 40, fileViews: [4]}, ...(day > 2 ? [{date: daysAgo(1), fileViews: [2]}] : [])]}));
        await mk('c', 'P', 'au', live({datePublished: FIRST, usage: [{date: monthDay(-4, 20), fileViews: [5]}, {date: monthDay(-3, 5), fileViews: [3]}, {date: FIRST, fileViews: [1]}, {date: monthDay(-3, 25), fileViews: [7]}, {date: monthDay(-1, 12), fileViews: [4]}, {daysAgo: 1, fileViews: [2]}]}));
        await mk('c', 'L', 'au', live({datePublished: '2024-03-05', usage: [{date: '2024-03-20', fileViews: [6]}, {date: monthDay(-12, 20), fileViews: [9]}, {date: monthDay(-11, 2), fileViews: [5]}, {date: monthDay(-5, 9), fileViews: [120]}]}));
        await mk('c', 'N', 'au', live({datePublished: FIRST})); await mk('c', 'RF', 'au', live({datePublished: FIRST, citationsRaw: REFS})); await mk('c', 'C', 'au', live({datePublished: FIRST, usage: [{daysAgo: 6, fileViews: [2]}]}));
        if (!isOMP) {
            await mk('c', 'W', 'au', {published: true, datePublished: FIRST, galleys: [{label: 'PDF', file: PDF}, {label: 'Word', file: DOCX}, {label: 'HTML', file: HTML}, {label: 'Data', file: PDF, genre: 'Data Set'}], usage: [{daysAgo: 1, abstractViews: 7, fileViews: [3, 2, 1, 4]}]});
            await mk('c', 'V', 'au', {...(isOJS ? {decisions: ['skipExternalReview', 'sendToProduction']} : {}), ...live({datePublished: FIRST, usage: [{date: monthDay(-3, 20), fileViews: [3]}, {date: monthDay(-1, 10), fileViews: [2]}, {daysAgo: 1, fileViews: [1]}]})});
        }
        if (isOJS) {
            const kw = ['kestrelwing', 'ridgeline'];
            await mkCtx('r', [...team, ['cy', 'author', 'Cy', 'Moreau'], ['cz', 'author', 'Cy', 'Moreau'], ['ada', 'author', 'Ada', 'Quill'], ['dee', 'author', 'Dee', 'Novak'], ['fay', 'author', 'Fay', 'Ito'], ['gus', 'author', 'Gus', 'Ode'], ['hal', 'author', 'Hal', 'Ngata'], ['pl', 'author', 'Plato'], ['ps', 'author', 'Plato', 'Smith'], ['pt', 'author', 'Plato']], {issues: [{volume: 1, number: 1, year, published: true}, {volume: 2, number: 1, year: year + 1}], context: two});
            await mk('r', 'R0', 'cy', live({keywords: kw})); for (let i = 1; i <= 11; i++) await mk('r', `R${i}`, i === 7 ? 'cz' : 'cy', live({keywords: kw, ...(i === 2 ? {usage: [{daysAgo: 5, fileViews: [20]}]} : i === 5 ? {usage: [{daysAgo: 5, abstractViews: 9}]} : i === 9 ? {usage: [{daysAgo: 5, abstractViews: 2, fileViews: [1]}]} : {})}));
            const P1 = await mk('r', 'P1', 'ada', live({keywords: ['quokkaden']})); await mk('r', 'P2', 'ada', live({title: `Notes on the quokkaden k5 ${t}`})); await mk('r', 'P3', 'ada', live({title: `Superquokkadenish k5 ${t}`})); await mk('r', 'P4', 'ada', live({abstract: '<p>A walk along the quokkaden.</p>'})); await mk('r', 'P5', 'ada', live({keywords: ['quokkaden', 'heron']})); await mk('r', 'P6', 'ada', live({abstract: '<p>Superquokkadenish birds.</p>'}));
            await mk('r', 'NK', 'cy', live()); await mk('r', 'LN', 'dee', live({keywords: ['zzqunique']})); await mk('r', 'SC', 'cy', {published: true, issue: {volume: 2, number: 1, year: year + 1}, keywords: kw, ...pdf}); await mk('r', 'UN', 'cy', {keywords: kw});
            await mk('r', 'M1', 'fay', live({keywords: ['deep sea']})); await mk('r', 'M2', 'gus', live({keywords: ['sea urchin']})); await mk('r', 'M3', 'gus', live({keywords: ['urchin', 'deep sea']})); await mk('r', 'NU', 'hal', live({keywords: [`survey ${P1.id}`]}));
            await mk('r', 'PL', 'pl', live()); await mk('r', 'PS', 'ps', live()); await mk('r', 'PT', 'pt', live());
            // a second contributor of the same name on Fay's article (the seed has no key for one on this version)
            sql(app, `with a as (insert into authors (email, include_in_browse, publication_id, seq, user_group_id) select 'cy2${t}@mail.test', 1, publication_id, 1, user_group_id from authors where publication_id=${S.subs.M1.pub} limit 1 returning author_id) insert into author_settings (author_id, locale, setting_name, setting_value) select author_id, 'en', x.n, x.v from a, (values ('givenName', 'Cy'), ('familyName', 'Moreau')) as x(n, v)`);
            const secs = {sections: [{title: 'Articles', abbrev: 'ART'}, {title: 'Notes', abbrev: 'NOT'}]}; const rev = [['ra', 'externalReviewer', 'Rena', 'Reviewone'], ['rb', 'externalReviewer', 'Rolf', 'Reviewtwo'], ['rc', 'externalReviewer', 'Rita', 'Reviewthree'], ['rx', 'externalReviewer', 'Remo', 'Reviewfour']];
            const ci = (text) => ({author: {competingInterests: text}}); const accepted = {decisions: ['sendExternalReview', 'accept', 'sendToProduction']};
            await mkCtx('p', [...team, ...rev], {...secs, context: two, publisherInstitution: 'K5 Press House', onlineIssn: '0378-5955', requireAuthorCompetingInterests: true, metadata: {dataAvailability: 'request'}, plugins: {citationstylelanguageplugin: {enabled: true}}});
            await mk('p', 'A', 'au', live({...accepted, ...ci('Holds shares in Kestrel Ltd.'), dateSubmitted: daysAgo(30), datePublished: daysAgo(4), reviewRounds: [{reviewers: [{username: `${t}pra`, status: 'completed'}, {username: `${t}prb`, status: 'completed'}, {username: `${t}prc`, status: 'accepted'}]}]}));
            await mk('p', 'B', 'au', live()); await mk('p', 'CN', 'au', live({section: 'NOT', ...ci('Notes statement.')})); await mk('p', 'D', 'au', live({dateSubmitted: daysAgo(200), datePublished: daysAgo(10), ...ci('Old statement.')}));
            const one = (c) => ({...accepted, dateSubmitted: daysAgo(9), datePublished: daysAgo(2), reviewRounds: [{reviewers: [{username: `${t}${c}ra`, status: 'completed'}]}]});
            await mkCtx('q', [...team, rev[0]], {context: two}); await mk('q', 'E', 'au', live(one('q'))); await mk('q', 'F', 'au', live(ci('Said unasked.')));
            await mkCtx('e', [...team, rev[0]], {metadata: {dataAvailability: 'enable'}}); await mk('e', 'G', 'au', live(one('e')));
            await mkCtx('n', [...team, rev[0]], {publisherInstitution: 'K5 Press House'}); await mk('n', 'H', 'au', live()); // a journal none of whose articles has a reviewer
            for (const k of ['A', 'F']) sql(app, `insert into publication_settings (publication_id, locale, setting_name, setting_value) values (${S.subs[k].pub}, 'en', 'dataAvailability', '<p>Data on request.</p>')`);
        }
        if (!isOPS) {
            const rv = (mode) => ({review: {defaultReviewMode: mode}}); const go = isOMP ? ['sendExternalReview', 'accept', 'sendToProduction'] : ['sendExternalReview', 'accept', 'sendToProduction'];
            for (const [c, mode] of isOJS ? [['o', 'open'], ['a', 'anonymous'], ['d', 'doubleAnonymous']] : [['o', 'open']]) { await mkCtx(c, [...team, ['ra', 'externalReviewer', 'Zelda', 'Reviewerson']], rv(mode)); await mk(c, `V${c}`, 'au', live({decisions: go, participants: [{username: `${t}${c}se`, role: 'sectionEditor'}], reviewRounds: [{reviewers: [{username: `${t}${c}ra`, status: 'completed', comments: 'K5REVIEWTEXT the tide tables are sound.', confirmed: true}]}]})); }
            await mkCtx('w', [...team, ['ra', 'externalReviewer', 'Rena', 'Reviewone'], ['rb', 'externalReviewer', 'Rolf', 'Reviewtwo'], ['rc', 'externalReviewer', 'Rita', 'Reviewthree'], ['rx', 'externalReviewer', 'Remo', 'Reviewfour']], isOJS ? {publishingMode: 'subscription', issues: [{volume: 1, number: 1, year, published: true}, {volume: 5, number: 1, year}], payments: {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'Pay.'}, subscriptionTypes: [{name: 'Yearly', cost: 10, currency: 'USD', duration: 12}], subscriptions: [{user: `${t}wrd`, type: 'Yearly'}]} : {});
            await mk('w', 'X', 'au', {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: `${t}wra`, status: 'accepted'}, {username: `${t}wrb`, status: 'invited'}, {username: `${t}wrx`, status: 'declined'}]}]});
            if (isOMP) await mk('w', 'CH', 'au', {enableChapterPublicationDates: true, chapters: [{title: 'Chapter One', datePublished: '2026-05-05'}, {title: 'Chapter Two'}]});
        }
        o.subs = Object.fromEntries(Object.entries(S.subs).map(([k, v]) => [k, v.error || v.id])); fs.writeFileSync(seedFile, JSON.stringify(S, null, 2));
        note(`K5 [${app.name}] ${RUN}: scratch contexts ${t}{${Object.keys(S.ctx).join(',')}}; ${Object.entries(S.subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
    });
    if (PARTS.length === 1 && on('seed')) return;
    const S = JSON.parse(fs.readFileSync(seedFile, 'utf8')); const kind = isOPS ? 'preprint/view' : isOMP ? 'catalog/book' : 'article/view';
    const ctx = (k) => `${S.t}${S.subs[k].ctx}`; const pubPath = (k, l = 'en', rest = '') => `/index.php/${ctx(k)}/${l}/${kind}/${S.subs[k].id}${rest}`;

    // ================================================================================================ browsers and steps
    const listen = (p, who) => {
        p.on('dialog', async (d) => { asked.push(`${who} ${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
        p.on('response', (r) => { if (r.status() >= 400) bad.push(`${who} ${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 160)}`); });
    };
    /** A browser of its own: outside addresses are answered in it, the Plugin Gallery's minute-long wait is cut. */
    async function browser(who, a = app) { const b = await launch(a); listen(b.page, who); await b.page.context().route(OUTSIDE, (r) => r.fulfill({status: 200, contentType: 'text/html', body: '<title>outside</title>outside'})); await b.page.route(/plugin-gallery-grid/, (r) => r.abort()); return b; }
    const guest = await browser('visitor'); const ed = await browser('editor'); const page = ed.page; const wait = async (ms = 700, p = page) => { await idle(p).catch(() => {}); await p.waitForTimeout(ms); };
    async function snap(label, p = page, extra) { const s = await screen(p).catch((e) => ({error: flat(e.message, 200)})); record(`k5-${label}`, {...s, ...(extra ? {info: extra} : {})}); await shot(p, `k5-${label}`).catch(() => {}); return {notices: s.notices, dialog: flat(s.text && s.text.dialog, 700), text: flat(s.text && s.text.main, 700)}; }
    const as = async (who, c, p = page) => { await signIn(p, who === 'admin' ? 'admin' : `${S.t}${c}${who}`, who === 'admin' ? undefined : {contextPath: `${S.t}${c}`}); await idle(p); };
    /** A public page opened and read with one of the readers above. */
    async function read(address, label, fn, {p = guest.page, a = app} = {}) {
        const r = await p.goto(a.url(address)); await idle(p).catch(() => {}); if (fn === CHART) { await p.waitForFunction(() => !document.querySelector('canvas.usageStatsGraph') || (typeof Chart !== 'undefined' && Chart.getChart(document.querySelector('canvas.usageStatsGraph'))), null, {timeout: 8000}).catch(() => {}); await sleep(1100); }
        if (fn === BOX) { await p.waitForFunction(() => { const e = document.querySelector('publication-facts-label'); return !e || (e.shadowRoot && e.shadowRoot.querySelector('#pfl-button-open-facts')); }, null, {timeout: 4000}).catch(() => {}); await sleep(300); }
        const i = await p.evaluate(fn); await snap(label, p, i); return {status: r && r.status(), ...i};
    }
    /** Each month of the chart pointed at (its bar or point, then the middle and the foot of its column): the tip it shows. */
    async function pointAt(p) {
        const spots = await p.evaluate(() => { const c = Chart.getChart(document.querySelector('canvas.usageStatsGraph')); const a = c.chartArea; const m = c.getDatasetMeta(0); return c.data.labels.map((l, i) => { const e = m.data[i]; const y = Number.isFinite(e.y) ? e.y : null; const x = c.scales.x.getPixelForValue(i); return {l, x, y: y == null ? (a.top + a.bottom) / 2 : c.config.type === 'bar' ? (y + a.bottom) / 2 : y, mid: (a.top + a.bottom) / 2, foot: a.bottom - 1}; }); });
        const canvas = p.locator('canvas.usageStatsGraph'); await canvas.scrollIntoViewIfNeeded(); const b = await canvas.boundingBox(); const out = [];
        for (const s of spots) { await p.mouse.move(5, 5); await sleep(120); let tip = null; for (const y of [s.y, s.mid, s.foot]) { await p.mouse.move(b.x + s.x, b.y + y, {steps: 3}); await sleep(260); tip = await p.evaluate(() => { const c = Chart.getChart(document.querySelector('canvas.usageStatsGraph')); const q = c.tooltip; return q && q.opacity > 0 ? `${(q.title || []).join('/')} · ${(q.body || []).map((x) => x.lines.join('/')).join('/')}` : null; }); if (tip) break; } out.push(`${s.l}: ${tip || 'nothing'}`); if (tip) await shot(p, `k5-tip-${RUN}-${s.l}`).catch(() => {}); }
        await p.mouse.move(5, 5); return out;
    }
    const themeOption = async (word, label) => { // Settings › Website › "Appearance" › "Theme"
        await page.goto('about:blank'); await page.goto(app.url(`/index.php/${S.t}c/en/management/settings/website`)); await wait(); for (const id of ['appearance', 'theme']) { const b = page.locator(`#${id}-button`).first(); await b.waitFor({timeout: T}); if ((await b.getAttribute('aria-selected')) !== 'true') { await b.click(); await wait(300); } }
        const f = page.locator('[role="tabpanel"]#theme .pkpFormField').filter({hasText: 'Usage statistics display options'}).first(); await f.waitFor(); const state = () => f.locator('input[type=radio]').evaluateAll((els) => els.map((i) => `${i.checked ? '(x)' : '( )'} ${i.closest('label').innerText.replace(/\s+/g, ' ').trim()}`)); const o = {before: await state()};
        await f.getByRole('radio', {name: new RegExp(`^${word}`)}).check(); const w = page.waitForResponse((r) => /\/theme/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await page.locator('[role="tabpanel"]#theme').getByRole('button', {name: 'Save', exact: true}).last().click(); o.save = (await w).status(); await wait(900); o.after = await state(); await snap(label); return o;
    };

    try {
        if (on('chart')) await sect('chart', async (o, step) => {
            for (const k of ['T', 'P', 'L', 'N', 'RF', ...(isOMP ? [] : ['W'])]) await step(`bar ${k}`, async () => { const r = await read(pubPath(k), `ch-bar-${k}`, CHART); if (['P', 'L', 'N', 'T'].includes(k)) r.pointedAt = await pointAt(guest.page); return r; });
            await loc(guest.page, 'item page: the "Downloads" chart', guest.page.locator('section.item.downloads_chart'));
            await step('tree N', async () => { await guest.page.goto(app.url(pubPath('N'))); await idle(guest.page); await sleep(900); return {...(await AX(guest.page)), canvas: await axExposure(guest.page, 'canvas.usageStatsGraph')}; }); await step('tree RF', async () => { await guest.page.goto(app.url(pubPath('RF'))); await idle(guest.page); await sleep(900); return AX(guest.page); });
            await step('French P', async () => { const r = await read(pubPath('P', 'fr_CA'), 'ch-fr-P', CHART); r.pointedAt = await pointAt(guest.page); r.rawKeys = await rawKeys(guest.page); return r; });
            for (const who of ['rd', 'mgr']) await step(`bar P as ${who}`, async () => { await as(who, 'c'); return read(pubPath('P'), `ch-bar-P-${who}`, CHART, {p: page}); });
            for (const [w, l] of [['Use line', 'line'], ['Do not display', 'none'], ['Use bar', 'bar2']]) { await step(`set ${l}`, () => themeOption(w, `ch-set-${l}`)); await step(`${l} P`, async () => { const r = await read(pubPath('P'), `ch-${l}-P`, CHART); if (l === 'line') r.pointedAt = await pointAt(guest.page); return r; }); if (l !== 'bar2') await step(`${l} N`, () => read(pubPath('N'), `ch-${l}-N`, CHART)); }
        });

        if (on('first')) await sect('first', async (o, step) => {
            const p = tag(`u13k5${RUN}f`); const S2 = {}; await app.api.createContext({tag: p, users: [{username: `${p}au`, roles: ['author'], givenName: 'Ari', familyName: 'Author'}], themeOptions: {displayStats: 'bar'}, context: {name: `U13 K5 first ${RUN}`}, ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {})});
            const item = isOMP ? {publicationFormats: [{name: 'PDF', file: PDF, genre: 'Book Manuscript'}]} : {galleys: [{label: 'PDF', file: PDF}]}; const last = (delta) => monthDay(delta + 1, 0);
            for (const [k, day, usage] of [['on the 1st', monthDay(-2, 1), [{date: monthDay(-3, 28), fileViews: [9]}, {date: monthDay(-2, 1), fileViews: [2]}, {date: monthDay(-2, 14), fileViews: [3]}, {date: monthDay(-1, 1), fileViews: [4]}]], ['on the last day', last(-2), [{date: monthDay(-2, 14), fileViews: [9]}, {date: last(-2), fileViews: [2]}, {date: monthDay(-1, 1), fileViews: [4]}]], ['next month', monthDay(1, 5), [{daysAgo: 1, fileViews: [3]}]]]) await step(k, async () => { const r = await app.api.createSubmission({tag: `${p}${k.replace(/\W/g, '')}`, context: p, submitter: `${p}au`, title: `Published ${k}`, published: true, datePublished: day, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2026}} : {}), ...item, ...(usage.length ? {usage} : {})}); S2[k] = r.submissionId; return {dated: day, ...(await read(`/index.php/${p}/en/${kind}/${r.submissionId}`, `fi-${k.replace(/\W+/g, '-')}`, CHART))}; });
        });

        if (on('stats') && !isOMP) await sect('stats', async (o, step) => {
            await step('page', async () => {
                await as('mgr', 'c'); await page.goto(app.url(`/index.php/${S.t}c/en/stats/publications/publications`)); await wait(1200); const r = {range: flat(await page.locator('.pkpDateRange__current').first().innerText())};
                r.head = await page.locator('.pkpStats__panel table').first().locator('thead th').allInnerTexts().then((a) => a.map((x) => flat(x))); r.rows = await page.locator('.pkpStats__panel table').first().locator('tbody tr').allInnerTexts().then((a) => a.map((x) => flat(x.split(S.t).join('{t}')))); await snap('st-page');
                const tl = page.waitForResponse((x) => /timeline/.test(x.url()), {timeout: 15000}).catch(() => null); await page.getByRole('button', {name: 'Files', exact: true}).first().click(); await tl; await wait(900); r.files = (await page.locator('.pkpStats__graph table tr').allTextContents()).map((x) => flat(x)).filter((x) => !/ 0$/.test(x)); await snap('st-files'); return r;
            });
            await step('visits', async () => {
                const ul = usageLog(app, {contextId: S.ctx.c}); const from = ul.mark(); const p = guest.page; const r = {}; const open = async (label) => { await p.goto(app.url(pubPath('W'))); await idle(p); await sleep(400); const l = p.locator('a.obj_galley_link, a.obj_galley_link_supplementary').filter({hasText: new RegExp(`^\\s*${label}\\s*$`)}).first(); const d = p.waitForEvent('download', {timeout: 5000}).catch(() => null); await l.click(); await idle(p).catch(() => {}); await sleep(2500); const f = await d; await snap(`st-open-${label}`, p); return f ? `downloads ${f.suggestedFilename()}` : `opens ${rel(p.url())}`; };
                for (const l of ['PDF', 'HTML', 'Word', 'Data']) r[l] = await open(l); await sleep(1500); r.recorded = ul.since(from).map((x) => `${{1048585: 'article page', 515: 'main file', 531: 'supplementary file'}[x.assocType] || x.assocType} ${rel(x.canonicalUrl || '')}`); return r;
            });
            if (isOPS) await step('summary', async () => { const r = await guest.page.goto(app.url(`/index.php/${S.t}c/en`)); await idle(guest.page); await snap('st-home', guest.page); return {status: r.status(), W: (await guest.page.locator('.obj_preprint_summary').allInnerTexts()).map((x) => flat(x, 200)).filter((x) => /^(W|P) k5/.test(x))}; });
        });

        if (on('cache')) await sect('cache', async (o, step) => {
            const id = S.subs.C.id; await step('first', () => read(pubPath('C'), 'ca-1-first', CHART));
            await step('added', async () => { sql(app, `insert into metrics_submission (load_id, context_id, submission_id, representation_id, submission_file_id, file_type, assoc_type, date, metric) select 'usage_events_${daysAgo(1).replace(/-/g, '')}.log', context_id, submission_id, representation_id, submission_file_id, file_type, assoc_type, '${daysAgo(1)}', 3 from metrics_submission where submission_id=${id} and assoc_type=515 limit 1`); return lines(`select date::date, sum(metric) from metrics_submission where submission_id=${id} and assoc_type=515 group by 1 order by 1`); });
            await step('reload', async () => { await guest.page.reload(); await idle(guest.page); await sleep(1000); return guest.page.evaluate(CHART); }); await step('new browser', async () => { const b = await browser('second visitor'); try { return await read(pubPath('C'), 'ca-2-new-browser', CHART, {p: b.page}); } finally { await b.close(); } });
            await step('admin', async () => { await as('admin'); await page.goto(app.url('/index.php/index/en/admin')); await wait(); const b = page.getByRole('button', {name: 'Delete Data Caches', exact: true}).or(page.getByRole('link', {name: 'Delete Data Caches', exact: true})); const w = page.waitForResponse((r) => /clearDataCache/.test(r.url()), {timeout: T}); await b.first().click(); const s = (await w).status(); await wait(); return {status: s, ...(await snap('ca-3-admin'))}; });
            await step('after', () => read(pubPath('C'), 'ca-4-after', CHART));
        });

        // ---------------------------------------------------------------- the workflow (as K2's script does it)
        const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]'); const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`); const top = () => page.getByRole('dialog').last();
        async function openAt(k, entry, label) {
            for (let n = 1; ; n++) {
                await page.goto('about:blank'); await page.goto(app.url(`/index.php/${ctx(k)}/en/dashboard/editorial?workflowSubmissionId=${S.subs[k].id}`)); await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 40000}); await wait(800);
                if (!entry) return snap(label);
                try { const l = panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${esc(entry)}\\s*$`)}).last(); await l.click({timeout: 10000}); await wait(900); return snap(label); } catch (e) { if (n === 3) throw e; }
            }
        }
        const TA = 'Title & Abstract';
        async function right(name, label) { const b = region('controls-right').getByRole('button', {name: typeof name === 'string' ? new RegExp(`^${esc(name)}$`) : name}).first(); await b.waitFor({timeout: 15000}); await b.click(); await wait(1300); return snap(label); }
        const versions = (k) => lines(`select version, status, coalesce(date_published::text,'-') from publications where submission_id=${S.subs[k].id} order by 1`);
        async function clearCaches() { await as('admin'); await page.goto(app.url('/index.php/index/en/admin')); await wait(); const w = page.waitForResponse((r) => /clearDataCache/.test(r.url()), {timeout: T}); await page.getByRole('button', {name: 'Delete Data Caches', exact: true}).or(page.getByRole('link', {name: 'Delete Data Caches', exact: true})).first().click(); await w; await wait(); }
        if (on('version') && !isOMP) await sect('version', async (o, step) => {
            await step('one', () => read(pubPath('V'), 've-one', CHART)); await as('mgr', 'c');
            await step('second version', async () => {
                await openAt('V', TA, 've-ta'); await right('Create New Version', 've-ask'); await page.locator('[data-cy="dialog"]').last().getByRole('button', {name: 'Yes', exact: true}).click(); await wait(2500); await openAt('V', TA, 've-ta2'); await right(/^(Publish|Post|Schedule For Publication)$/, 've-press');
                if (isOJS && (await top().locator('select[name="issueId"]').count())) { const s = top().locator('select[name="issueId"]'); const v = await s.locator('option').evaluateAll((os) => (os.find((x) => x.textContent.includes('Vol. 1 ')) || {}).value); await s.selectOption(v); await top().locator('.pkpFormPage__footer button').last().click(); await wait(2200); }
                await page.locator('.pkpWorkflow__publishModal').last().locator('.pkpFormPage__footer button').last().click(); await wait(2200); return versions('V');
            });
            await step('two, caches deleted', async () => { await clearCaches(); return read(pubPath('V'), 've-two', CHART); });
            await step('first unpublished', async () => { await as('mgr', 'c'); await openAt('V', TA, 've-ta3'); await region('controls-left').locator('button[aria-haspopup="menu"]').last().click(); await page.waitForTimeout(400); await page.getByRole('menuitem').nth(0).click(); await wait(1200); await right(/^(Unpublish|Unpost)$/, 've-unask'); await page.locator('[data-cy="dialog"]').last().getByRole('button', {name: /^(Unpublish|Unpost)$/}).click(); await wait(2200); return versions('V'); });
            await step('second alone, caches kept', () => read(pubPath('V'), 've-alone-kept', CHART)); await step('second alone, caches deleted', async () => { await clearCaches(); return read(pubPath('V'), 've-alone', CHART); });
        });

        if (on('refs')) await sect('refs', async (o, step) => {
            await step('visitor', () => read(pubPath('RF'), 're-visitor', REFERENCES)); await loc(guest.page, 'item page: a reference\'s link', guest.page.locator('.item.references .value a').first());
            await step('press', async () => { const p = guest.page; const c = p.context(); const n = c.pages().length; const l = p.locator('.item.references .value a').first(); const text = await l.innerText(); await l.click(); await sleep(1200); return {pressed: text, tabsBefore: n, tabsAfter: c.pages().length, sameTabNowAt: p.url()}; });
            await step('press parenthesised', async () => { const p = guest.page; await p.goto(app.url(pubPath('RF'))); await idle(p); const l = p.locator('.item.references .value a').filter({hasText: 'u13ir23'}); await l.click(); await sleep(1000); return p.url(); });
            await step('none', () => read(pubPath('N'), 're-none', REFERENCES)); await as('rd', 'c'); await step('reader', () => read(pubPath('RF'), 're-reader', REFERENCES, {p: page}));
            await step('workflow page', async () => { await as('mgr', 'c'); await openAt('RF', 'References', 're-workflow'); return {fields: flat(await region('primary-items').innerText(), 900)}; });
            await step('switched off', async () => {
                await page.goto('about:blank'); await page.goto(app.url(`/index.php/${S.t}c/en/management/settings/workflow#metadata`)); await wait(1200); const m = page.locator('#metadata-button').first(); if ((await m.getAttribute('aria-selected')) !== 'true') await m.click(); await wait(400);
                const f = page.locator('fieldset.pkpFormField, .pkpFormField').filter({hasText: 'Enable references metadata'}).last(); const b = f.getByRole('checkbox', {name: 'Enable references metadata'}); const was = await b.isChecked(); await b.uncheck(); const form = page.locator('form').filter({has: b}); const w = page.waitForResponse((r) => /\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await form.getByRole('button', {name: 'Save', exact: true}).click(); const s = (await w).status(); await wait(900); await snap('re-off-saved'); await page.reload(); await wait(1200); return {was, status: s, afterReload: await page.getByRole('checkbox', {name: 'Enable references metadata'}).isChecked()};
            });
            await step('visitor, off', () => read(pubPath('RF'), 're-off-visitor', REFERENCES));
        });

        // ---------------------------------------------------------------- Settings › Website › "Plugins"
        const row = (id, p = page) => p.locator(`#pluginGridContainer tr.gridRow[id$="-row-${id}"]`);
        async function gotoPlugins(c, p = page, a = app) { await p.goto('about:blank'); await p.goto(a.url(`/index.php/${S.t}${c}/en/management/settings/website`)); await p.locator('#plugins-button').first().waitFor({timeout: T}); await p.waitForTimeout(500); await p.locator('#plugins-button').first().click(); await p.locator('#pluginGridContainer tr.gridRow').first().waitFor({timeout: T}); await wait(500, p); }
        async function setPlugin(id, want, label, p = page) {
            const b = row(id, p).getByRole('checkbox').first(); const o = {before: await b.isChecked(), row: flat(await row(id, p).innerText())}; const w = p.waitForResponse((r) => /plugin-grid\/(enable|disable)/.test(r.url()), {timeout: T}); await b.click({noWaitAfter: true}); await sleep(700); const d = p.locator('[role="dialog"]:visible');
            if (await d.count()) { o.asks = flat(await d.last().innerText(), 300); await d.last().getByRole('button', {name: /^(OK|Yes)$/}).first().click(); } o.status = (await w).status(); await wait(900, p); o.after = await row(id, p).getByRole('checkbox').first().isChecked(); Object.assign(o, {notices: (await snap(label, p)).notices}); return o;
        }
        if (on('refs') && !isOJS) await sect('rows', async (o, step) => { await step('plugins', async () => { await as('mgr', 'c'); await gotoPlugins('c'); await snap('ro-plugins'); return {generic: (await page.locator('#pluginGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x, 60)).filter((x) => /Publication Facts|Recommend/i.test(x)), rows: await page.locator('#pluginGridContainer tr.gridRow').count()}; }); });

        if (on('recs') && isOJS) await sect('recs', async (o, step) => {
            const R = (k, label, rest = '') => read(pubPath(k, 'en', rest), `rc-${label}`, LISTS);
            await step('jobs', async () => { const r = await drainJobs(app); return flat(JSON.stringify(r).slice(-200), 200); }); await step('off', () => R('R0', 'off'));
            await as('mgr', 'r'); await gotoPlugins('r'); await step('tick by author', () => setPlugin('recommendbyauthorplugin', true, 'rc-tick-author')); await step('author list alone', () => R('R0', 'author-alone'));
            await gotoPlugins('r'); await step('tick similar', () => setPlugin('recommendbysimilarityplugin', true, 'rc-tick-similar')); for (const k of ['R0', 'R2', 'R7', 'NK', 'LN', 'P1', 'P2', 'M1', 'M2', 'M3', 'NU', 'PL', 'PS']) await step(k, () => R(k, k));
            for (const sel of ['articlesBySameAuthorList', 'articlesBySimilarityList']) await loc(guest.page, `article page: #${sel}`, guest.page.locator(`#${sel}`)); const p = guest.page; const now = async (label) => { await idle(p); await sleep(400); const i = await p.evaluate(LISTS); await snap(`rc-${label}`, p, i); return {at: rel(p.url()), ...i}; }; const at0 = async () => { await p.goto(app.url(pubPath('R0'))); await idle(p); };
            await step('author page 2', async () => { await at0(); await p.locator('#articlesBySameAuthorPages a').filter({hasText: '2'}).first().click(); await p.waitForLoadState(); return now('author-2'); }); await step('then similar next', async () => { await p.locator('#articlesBySimilarityList .cmp_pagination a.next').click(); await p.waitForLoadState(); return now('author-2-similar-next'); });
            await step('similar next', async () => { await at0(); await p.locator('#articlesBySimilarityList .cmp_pagination a.next').click(); await p.waitForLoadState(); return now('similar-2'); }); await step('then author page 2', async () => { const l = p.locator('#articlesBySameAuthorPages a').filter({hasText: '2'}).first(); await l.click(); await p.waitForLoadState(); return now('similar-2-author-2'); });
            await step('links', async () => { const r = {}; await at0(); await p.locator('#articlesBySameAuthorList li a').nth(0).click(); await p.waitForLoadState(); r.title = `${rel(p.url())} | ${await p.title()}`; await at0(); await p.locator('#articlesBySameAuthorList li a').nth(1).click(); await p.waitForLoadState(); r.issue = `${rel(p.url())} | ${await p.title()}`; await at0(); await p.locator('#articlesBySimilarityList li a').nth(0).click(); await p.waitForLoadState(); r.similarTitle = `${rel(p.url())} | ${await p.title()}`; return r; });
            await step('search', async () => { await at0(); await p.locator('#articlesBySimilaritySearch a').click(); await p.waitForLoadState(); await idle(p); await snap('rc-search', p); return {at: rel(p.url()), h1: flat(await p.locator('h1').first().innerText()), box: await p.locator('input[name="query"]').first().inputValue(), found: (await p.locator('.obj_article_summary .title').allInnerTexts()).map((x) => flat(x.split(S.t).join('{t}'))), says: flat(await p.locator('.search_results_count, .cmp_pagination, .search_results').first().innerText().catch(() => null), 200)}; });
            for (const who of ['rd', 'mgr']) await step(`R0 as ${who}`, async () => { await as(who, 'r'); return read(pubPath('R0'), `rc-R0-${who}`, LISTS, {p: page}); });
            await step('French', () => read(pubPath('R0', 'fr_CA'), 'rc-fr', LISTS)); o.numbers = {P1: S.subs.P1.id};
        });

        if (on('reviews') && !isOPS) await sect('reviews', async (o, step) => {
            const FIND = () => { const text = document.body.innerText; const source = document.documentElement.outerHTML; return {h1: (document.querySelector('h1') || {}).innerText, reviewText: text.includes('K5REVIEWTEXT'), inSource: source.includes('K5REVIEWTEXT'), reviewer: /Reviewerson|Zelda/.test(text), reviewerInSource: /Reviewerson|Zelda/.test(source), headings: [...document.querySelectorAll('h2, h3')].map((h) => h.textContent.replace(/\s+/g, ' ').trim()), reviewWords: (text.match(/[^\n]*\b(peer )?review[^\n]*/gi) || []).slice(0, 6)}; };
            for (const c of isOJS ? ['o', 'a', 'd'] : ['o']) {
                await step(`${c} rows`, async () => lines(`select review_method, recommendation, date_completed is not null, considered from review_assignments where submission_id=${S.subs[`V${c}`].id}`)); await step(`${c} visitor`, () => read(pubPath(`V${c}`), `rv-${c}-visitor`, FIND));
                for (const who of c === 'o' ? ['rd', 'au', 'ra', 'se', 'mgr', 'admin'] : ['rd', 'mgr']) await step(`${c} ${who}`, async () => { await as(who, c); return read(pubPath(`V${c}`), `rv-${c}-${who}`, FIND, {p: page}); });
            }
            await step('reviewer row', async () => { await as('mgr', 'o'); await openAt('Vo', null, 'rv-workflow'); const link = panel().locator('nav a:visible').filter({hasText: /Review/}); const menu = (await panel().locator('nav a:visible').allInnerTexts()).map((x) => flat(x)); await link.last().click(); await wait(1200); await snap('rv-review-stage'); const rw = panel().locator('[data-cy="reviewer-manager"] tbody tr').filter({hasText: 'Reviewerson'}).first(); const r = {menu, row: flat(await rw.innerText())}; await rw.getByRole('button', {name: 'More Actions'}).click(); await sleep(500); r.actions = await page.getByRole('menuitem').allInnerTexts(); const edit = page.getByRole('menuitem', {name: 'Edit', exact: true}); if (await edit.count()) { await edit.click(); await page.locator('form#editReviewForm').waitFor({timeout: T}); await wait(1500); r.edit = (await snap('rv-edit-window')).dialog; } return r; });
        });

        // ================================================================================================ dates
        const DATE = async (form, field) => { const b = form.locator(`[name="${field}-removed"]`).first(); return {box: await b.inputValue().catch(() => null), posted: await form.locator(`input[type=hidden][name="${field}"]`).first().inputValue().catch(() => null), says: flat((await form.locator('label.error:visible, .error:visible').allInnerTexts().catch(() => [])).join(' | '), 200)}; };
        const typeDate = async (form, field, text, p = page) => { const b = form.locator(`[name="${field}-removed"]`).first(); await b.click(); await p.keyboard.press('ControlOrMeta+a'); await p.keyboard.press('Delete'); if (text) await p.keyboard.type(text, {delay: 40}); await p.keyboard.press('Tab'); await sleep(400); await p.evaluate(() => { if (window.jQuery && jQuery.datepicker) jQuery('.hasDatepicker').datepicker('hide'); }).catch(() => {}); return DATE(form, field); };
        if (on('dates') && !isOPS) await sect('dates', async (o, step) => {
            const due = () => lines(`select u.given || ' due ' || coalesce(r.date_due::date::text,'-') || ' response ' || coalesce(r.date_response_due::date::text,'-') from review_assignments r join (select user_id, setting_value as given from user_settings where setting_name='givenName' and locale='en') u on u.user_id=r.reviewer_id where r.submission_id=${S.subs.X.id} order by 1`);
            const open = async (name, action, formSel, label) => { await openAt('X', null, `${label}-wf`); const rw = panel().locator('[data-cy="reviewer-manager"] tbody tr').filter({hasText: name}).first(); await rw.waitFor({timeout: T}); await rw.getByRole('button', {name: 'More Actions'}).click(); await sleep(500); const items = await page.getByRole('menuitem').allInnerTexts(); const m = page.getByRole('menuitem', {name: action, exact: true}); if (!(await m.count())) throw new Error(`no ${action}: ${items}`); await m.click(); const f = page.locator(formSel).last(); await f.waitFor({timeout: T}); await wait(1800); await snap(label); return f; };
            const mail = async (who, since) => { for (let i = 0; i < 8; i++) { const r = await app.mail._search({to: `${S.t}w${who}@mail.test`, since}); if ((r.messages || []).length) { const m = await app.mail.fullMessage(r.messages[0].ID); return {subject: m.Subject, dates: ((m.Text || m.HTML || '').replace(/<[^>]+>/g, '\n').split('\n').map((l) => flat(l, 160)).filter((l) => /\d{4}-\d{2}-\d{2}/.test(l))).slice(0, 5)}; } await sleep(1000); } return 'no email'; };
            const ok = async (f, name, label) => { const t0 = new Date(); await f.getByRole('button', {name, exact: true}).last().click(); await wait(2200); const open = await f.isVisible().catch(() => false); const s = await snap(label); return {since: t0, windowOpen: open, notices: s.notices}; };
            await as('mgr', 'w'); await step('stored first', async () => due());
            for (const [who, name, text, l] of [['ra', 'Rena Reviewone', '2030-02-30', 'impossible'], ['rb', 'Rolf Reviewtwo', '11/12/2030', 'format']]) await step(`Edit, "${text}"`, async () => { const f = await open(name, 'Edit', 'form#editReviewForm', `da-edit-${l}`); const r = {before: await DATE(f, 'reviewDueDate'), typed: await typeDate(f, 'reviewDueDate', text)}; await snap(`da-edit-${l}-typed`); const x = await ok(f, 'OK', `da-edit-${l}-ok`); Object.assign(r, x, {since: undefined, stored: due(), mail: await mail(who, x.since)}); const g = await open(name, 'Edit', 'form#editReviewForm', `da-edit-${l}-again`); r.reopened = await DATE(g, 'reviewDueDate'); return r; });
            await step('Add Reviewer, "11/12/2030"', async () => {
                await openAt('X', null, 'da-add-wf'); await panel().locator('[data-cy="reviewer-manager"]').getByRole('button', {name: 'Add Reviewer', exact: true}).click(); const w = page.getByRole('dialog').filter({has: page.locator('.listPanel--selectReviewer')}); const item = w.locator('.listPanel--selectReviewer .listPanel__item').filter({hasText: 'Rita Reviewthree'}); await item.waitFor({timeout: T}); await wait(2500); const f = w.locator('#regularReviewerForm'); for (let i = 0; i < 6 && !(await f.isVisible().catch(() => false)); i++) { await item.getByRole('button', {name: /^Select/}).first().click({timeout: 5000}).catch(() => {}); await f.waitFor({timeout: 3000}).catch(() => {}); } await wait(2500);
                const r = {before: await DATE(w, 'reviewDueDate'), typed: await typeDate(w, 'reviewDueDate', '11/12/2030')}; await snap('da-add-typed'); const t0 = new Date(); await w.getByRole('button', {name: 'Add Reviewer', exact: true}).last().click(); await wait(3000); const s = await snap('da-add-ok'); return {...r, windowOpen: await f.isVisible().catch(() => false), notices: s.notices, stored: due(), mail: await mail('rc', t0)};
            });
            await step('Resend Review Request, "2030-02-30"', async () => { const f = await open('Remo Reviewfour', 'Resend Review Request', 'form[id*="esend"]', 'da-resend'); const r = {form: await f.getAttribute('id'), before: await DATE(f, 'reviewDueDate'), typed: await typeDate(f, 'reviewDueDate', '2030-02-30')}; await snap('da-resend-typed'); const t0 = new Date(); await f.locator('button[type=submit], button.submitFormButton').last().click(); await wait(2500); const s = await snap('da-resend-ok'); return {...r, windowOpen: await f.isVisible().catch(() => false), notices: s.notices, stored: due(), mail: await mail('rx', t0)}; });
            await step('Edit, a day picked in the calendar', async () => { const f = await open('Rolf Reviewtwo', 'Edit', 'form#editReviewForm', 'da-pick'); const r = {before: await DATE(f, 'reviewDueDate')}; await f.locator('[name="reviewDueDate-removed"]').first().click(); const c = page.locator('#ui-datepicker-div'); await c.waitFor({timeout: T}); await c.locator('.ui-datepicker-next').click(); await sleep(400); r.calendar = flat(await c.locator('.ui-datepicker-title').innerText(), 60); await c.locator('td a').filter({hasText: /^17$/}).click(); await sleep(500); r.picked = await DATE(f, 'reviewDueDate'); await snap('da-pick-picked'); const x = await ok(f, 'OK', 'da-pick-ok'); return {...r, ...x, since: undefined, stored: due(), mail: await mail('rb', x.since)}; });
            if (isOJS) {
                const issue = () => lines(`select coalesce(date_published::date::text,'-'), coalesce(open_access_date::date::text,'-') from issues where journal_id=${S.ctx.w} order by issue_id`);
                const openIssue = async (label) => { await page.goto('about:blank'); await page.goto(app.url(`/index.php/${S.t}w/en/manageIssues`)); await wait(1200); const g = page.locator('tr.gridRow:visible').filter({hasText: 'Vol. 5'}).first(); await g.locator('a.show_extras').click(); await sleep(600); await page.locator('tr.row_controls:visible').getByRole('link', {name: 'Edit', exact: true}).first().click(); await wait(2000); return snap(label); };
                await step('issue "Date Published", "2030-02-30"', async () => { await openIssue('da-issue'); const d = top(); await d.getByRole('link', {name: 'Issue Data'}).or(d.getByRole('tab', {name: 'Issue Data'})).first().click(); await wait(1200); const f = page.locator('form#issueForm').last(); const r = {before: await DATE(f, 'datePublished'), typed: await typeDate(f, 'datePublished', '2030-02-30')}; await snap('da-issue-typed'); const x = await ok(f, 'Save', 'da-issue-ok'); return {...r, ...x, since: undefined, stored: issue()}; });
                await step('issue "Open Access Date", "2027-02-30"', async () => { await openIssue('da-access'); const d = top(); await d.getByRole('link', {name: 'Access'}).or(d.getByRole('tab', {name: 'Access'})).first().click(); await wait(1200); const f = page.locator('form#issueAccessForm').last(); const r = {before: await DATE(f, 'openAccessDate')}; const sel = f.locator('select[name="accessStatus"]'); if (await sel.count()) await sel.selectOption({label: 'Subscription'}).catch(() => {}); r.typed = await typeDate(f, 'openAccessDate', '2027-02-30'); await snap('da-access-typed'); const x = await ok(f, 'Save', 'da-access-ok'); return {...r, ...x, since: undefined, stored: issue()}; });
                await step('subscription "End Date", "2027-02-30"', async () => { const st = () => lines(`select coalesce(date_start::date::text,'-'), coalesce(date_end::date::text,'-') from subscriptions where journal_id=${S.ctx.w}`); const r = {storedBefore: st()}; await page.goto(app.url(`/index.php/${S.t}w/en/payments`)); await wait(1500); await snap('da-subs'); const g = page.locator('tr.gridRow:visible').filter({hasText: 'Reader'}).first(); await g.locator('a.show_extras').click(); await sleep(600); await page.locator('tr.row_controls:visible').getByRole('link', {name: 'Edit', exact: true}).first().click(); await wait(2000); const f = page.locator('form[id*="ubscriptionForm"]').last(); await f.waitFor({timeout: T}); r.before = await DATE(f, 'dateEnd'); r.typed = await typeDate(f, 'dateEnd', '2027-02-30'); await snap('da-subs-typed'); const x = await ok(f, 'Save', 'da-subs-ok'); return {...r, ...x, since: undefined, stored: st()}; });
            } else await step('chapter "Date Published", "2030-02-30"', async () => { const st = () => lines(`select s.setting_value from submission_chapter_settings s join submission_chapters c on c.chapter_id=s.chapter_id where c.publication_id=${S.subs.CH.pub} and s.setting_name='datePublished' order by c.seq`); const r = {storedBefore: st()}; await openAt('CH', 'Chapters', 'da-chapters'); const g = page.locator('#chaptersGridContainer, [id*="chapter"]').getByRole('link', {name: 'Chapter One'}).first(); if (await g.count()) await g.click(); else { await page.locator('tr.gridRow:visible').filter({hasText: 'Chapter One'}).locator('a.show_extras').first().click(); await sleep(600); await page.locator('tr.row_controls:visible').getByRole('link', {name: 'Edit', exact: true}).first().click(); } await wait(2000); const f = page.locator('form#editChapterForm').last(); await f.waitFor({timeout: T}); r.before = await DATE(f, 'datePublished'); r.typed = await typeDate(f, 'datePublished', '2030-02-30'); await snap('da-chapter-typed'); const x = await ok(f, 'Save', 'da-chapter-ok'); return {...r, ...x, since: undefined, stored: st()}; });
        });

        if (on('pfl') && isOJS) await sect('pfl', (o, step) => require('./k5-pfl.js')(o, step, {app, S, RUN, T, BOX, browser, listen, snap, read, pubPath, gotoPlugins, setPlugin, row, typeDate, DATE, wait, lines, flat, rel, sleep, daysAgo, esc, asked, tools: {ownServer, outFile, signIn, screen, record, loc, idle, serverLog, spawn, rawKeys}}));
    } finally {
        record('k5-facts', {[`bad:${PARTS.join('+')}`]: [...new Set(bad)], [`asked:${PARTS.join('+')}`]: asked}, {merge: true});
        await guest.close(); await ed.close();
    }
});
