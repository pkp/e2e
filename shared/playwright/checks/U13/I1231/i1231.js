// U13 claim check, chunk IK2 (housekeeping 2026-12-31): the incidentals rows of 2026-12-27 on the item page, its files and its lists, driven on `main`
// (docs/specs/U13-article-landing-page-and-reading.md: Fields, Rules 2, 11, 12, 13d, 15b, 18, 19, 22; register A10, OJS3, OJS5, OJS7, OJS16, OPS2, OPS9, OPS10; brief .reports/hk-1231/briefs/cc-IK2.md).
//
// PART= one of the names below, or several (comma separated; default all). Each part seeds its own scratch context(s) (tag ik2…), so a part runs alone and again:
//   wide     {OJS OPS} 1, 2, 3 and 6 galleys on the lists at 320, 375, 414, 768 and 1280 px; the last link reached and pressed
//   lens     {OJS} an older, the current and an unpublished version's PDF, HTML and XML pressed; the Lens page's own parts
//   files    the RIS and BibTeX files' names (Cyrillic long, long on a letter's edge, short; English with a subtitle; accents) and a translator in them ({OMP} a book)
//   current  {OJS OPS} the version the address shows: numbers, dates, the order of publishing, the version stage
//   supp     {OJS OPS} the OJS 2 supplementary-file addresses, by role
//   refs     a reference's addresses of every kind; one pressed ({OMP} a book)
//   labels   {OJS} the languages "Install Locale" offers against the Publication Facts label files (nothing installed)
//   cover    {OJS OPS} what lies over the cover, by what stands beside it and by list; pressed
//   opsaddr  {OJS OPS} an item with a URL Path and two versions: every galley pressed on both pages, number addresses, "PDF.JS PDF Viewer" off
//   copy     {OPS} on a copy of the install (ownServer): version 1's id equal to a galley's id
//   keys     {OJS OPS} the item's addresses requested with an API key and with a value that is none
//   pfl      {OJS} the Publication Facts Label window: refused "OK"s and what the window keeps; the item page with it and both recommendation plugins on
// Run (each app twice, PROBE_RUN=r1 then r2). The script takes the app lock itself: never under bin/app-lock.sh.
//   PART=wide PROBE_RUN=r1.wide PROBE_FEATURE=inc-1231 PROBE_AGENT=ccIK2 node bin/probe.js ops shared/playwright/checks/U13/I1231/i1231.js
// Parts of one app side by side need a PROBE_RUN each (they share the facts file's name). Helpers: lib.js beside this file.
// Facts: i13-facts-<run>-<app>.json; screens i13-<label>-<run>-<app>.json / .png; parts that died: i13-summary. No assertions: the reader judges.
const fs = require('fs'); const path = require('path'); const {request} = require('@playwright/test');
const L = require('./lib.js'); const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, ownServer, serverLog, drainJobs, T, RUN, sleep, flat, rel, esc, outcome, desk, versions, galleys} = L;

const ALL = ['wide', 'lens', 'files', 'current', 'supp', 'refs', 'labels', 'cover', 'opsaddr', 'copy', 'keys', 'pfl'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL; for (const p of PARTS) if (!ALL.includes(p)) throw new Error(`no part ${p}`);
const FIRST = '2024-03-01';

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs'; const isOPS = app.name === 'ops'; const isOMP = app.name === 'omp'; const {sect} = L.book('i13', app);
    const run = async (name, apps, fn) => { if (PARTS.includes(name) && apps.includes(app.name)) await sect(name, fn); };
    const view = isOPS ? 'preprint' : 'article'; const PDF = isOPS ? 'preprint.pdf' : 'article.pdf'; const HTML = isOPS ? 'preprint.html' : 'article.html'; const TXT = isOPS ? 'not-an-image.txt' : 'notes.md';
    const issue = {volume: 1, number: 1, year: 2026};
    /** A scratch context with a manager, an author and a reader. */
    async function context(k, spec = {}) {
        const t = tag(`ik2${k}`); const u = (x, role, givenName, familyName) => ({username: `${t}${x}`, roles: [role], givenName, familyName});
        const r = await app.api.createContext({tag: t, users: [u('mgr', 'manager', 'Mia', 'Manager'), u('au', 'author', 'Ari', 'Author'), u('rd', 'reader', 'Rae', 'Reader')], ...(isOPS && !spec.sections ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), ...spec, context: {name: `IK2 ${k} ${RUN}`, acronym: 'IKT', contactName: 'Pat Principal', contactEmail: `${t}pc@mail.test`, ...(spec.context || {})}});
        note(`IK2 [${app.name}] ${RUN}: scratch context ${t} (part ${k})`); return {t, r, id: r.contextId};
    }
    const item = async (c, k, title, spec = {}) => { const r = await app.api.createSubmission({tag: `${c.t}${k}`, context: c.t, submitter: `${c.t}au`, title, abstract: 'An abstract.', ...spec}); return {id: r.submissionId, pub: r.publicationId, title, urlPath: spec.urlPath}; };
    const at = (c, rest = '', l = 'en') => `/index.php/${c.t}/${l}${rest}`; const pageOf = (c, i, rest = '') => at(c, isOMP ? `/catalog/book/${i.id}${rest}` : `/${view}/view/${i.id}${rest}`);
    const keep = async (pg, label, extra) => { const s = await screen(pg).catch((e) => ({error: flat(e.message, 200)})); record(`i13-${label}`, {...s, info: extra}); await shot(pg, `i13-${label}`, {viewport: true}).catch(() => {}); return s; };
    const go = async (pg, address, a = app) => { const r = await pg.goto(a.url(address)); await idle(pg); return r && r.status(); };
    /** An address typed: the hops, the page or the file. */
    const type = async (pg, address, label, a = app) => { const o = await outcome(pg, () => pg.goto(a.url(address))); if (o.path) { o.head = fs.readFileSync(o.path).slice(0, 60).toString('latin1').replace(/\s+/g, ' '); delete o.path; } if (label) await keep(pg, label, o); return o; };
    const brief = (o) => ({hops: o.hops, ...(o.file ? {file: o.file, bytes: o.bytes} : {h1: o.page && o.page.h1, tab: o.page && o.page.tab, notices: o.page && o.page.notices, reader: o.page && o.page.reader, empty: o.page && !o.page.bodyText || undefined}), at: o.at});
    const link = (pg, label) => pg.locator('.obj_article_details .item.galleys a, .obj_preprint_details .item.galleys a').filter({hasText: new RegExp(`^\\s*${esc(label)}(\\s*\\(.*\\))?\\s*$`)}).first();
    const press = async (pg, address, label, name, opt) => { await go(pg, address); const l = link(pg, label); if (!(await l.count())) return {missing: label}; const o = await outcome(pg, () => l.click(), opt); if (o.path) { o.head = fs.readFileSync(o.path).slice(0, 60).toString('latin1').replace(/\s+/g, ' '); delete o.path; } if (name) await keep(pg, name, o); return o; };
    /** Settings › Website › Plugins: a row's box, a row's "Settings". */
    const plugins = async (pg, c) => { await pg.goto('about:blank'); await go(pg, at(c, '/management/settings/website')); await pg.getByRole('tab', {name: 'Plugins', exact: true}).first().click(); await pg.locator('#pluginGridContainer tr.gridRow').first().waitFor({timeout: T}); await idle(pg); await sleep(500); };
    const row = (pg, id) => pg.locator(`#pluginGridContainer tr.gridRow[id$="-row-${id}"]`);
    const setPlugin = async (pg, id, want) => { const b = row(pg, id).getByRole('checkbox').first(); if ((await b.isChecked()) === want) return 'already'; await b.click({noWaitAfter: true}); await sleep(900); const d = pg.locator('[role="dialog"]:visible').last(); if (await d.count()) await d.getByRole('button', {name: 'OK', exact: true}).click(); await idle(pg); await sleep(1000); return row(pg, id).getByRole('checkbox').first().isChecked(); };
    const browsers = async (fn) => { const e = await launch(app); const g = await launch(app); e.page.on('dialog', (d) => d.accept().catch(() => {})); try { await fn(e.page, g.page); } finally { await e.close(); await g.close(); } };
    const as = async (pg, c, who) => { await signIn(pg, `${c.t}${who}`, {contextPath: c.t}); await idle(pg); };

    // ------------------------------------------------------------------------------------------------ wide
    await run('wide', ['ojs', 'ops'], async (o) => {
        const COUNTS = [1, 2, 3, 6]; const G = [{label: 'PDF', file: PDF}, {label: 'HTML', file: HTML}, {label: 'HTML', file: HTML, locale: 'fr_CA'}, {label: 'Data', file: PDF, genre: 'Data Set'}, {label: 'Notes', file: TXT, genre: 'Other'}, {label: 'Remote', urlRemote: app.url('/index.php/index/en/about/aboutThisPublishingSystem')}];
        const two = ['en', 'fr_CA']; const c = await context('w', {categories: [{path: 'oceans', title: 'Oceans'}], context: {supportedLocales: two, supportedSubmissionLocales: two}, sections: COUNTS.map((n) => ({abbrev: `S${n}`, title: `Section ${n}`, path: `s${n}`, wordCount: 0, ...(isOJS ? {} : {})})).map((s) => { if (isOJS) { delete s.path; delete s.wordCount; } return s; }), ...(isOJS ? {issues: [{...issue, published: true}]} : {})});
        for (const n of COUNTS) await item(c, `g${n}`, `Reef ${n} galleys`, {published: true, section: `S${n}`, categories: ['oceans'], galleys: G.slice(0, n), ...(isOJS ? {issue} : {})}); const six = await item(c, 'g6b', 'Reef six outside an issue', {published: true, section: 'S6', galleys: G}); o.jobs = (await drainJobs(app)).counts;
        const LISTS = isOPS ? {home: '', archives: '/preprints', s1: '/preprints/section/s1', s2: '/preprints/section/s2', s3: '/preprints/section/s3', s6: '/preprints/section/s6', category: '/preprints/category/oceans', search: '/search?query=reef', page: `/preprint/view/${six.id}`}
            : {home: '', toc: `/issue/view/${c.r.issues[0].id || c.r.issues[0].issueId}`, category: '/catalog/category/oceans', search: '/search?query=reef', page: `/article/view/${six.id}`};
        await browsers(async (e, g) => {
            for (const w of [320, 375, 414, 768, 1280]) { await g.setViewportSize({width: w, height: 800}); o[w] = {}; for (const [n, p] of Object.entries(LISTS)) { const st = await go(g, at(c, p)); const x = await g.evaluate(L.WIDE); const items = await g.evaluate(L.LIST); o[w][n] = {status: st, page: x.page, scrolls: x.scrolls, right: x.right, outside: x.outside, items: items.map((i) => ({title: i.title, galleys: i.galleys.map((y) => `${y.text} ${y.x}..${y.right} y${y.y}`)}))}; await keep(g, `wi-${w}-${n}`, o[w][n]); } }
            // the last link of six at 375: brought into the window by scrolling sideways, then pressed
            await g.setViewportSize({width: 375, height: 800}); await go(g, at(c, isOPS ? '/preprints/section/s6' : '')); const last = g.locator('.obj_preprint_summary, .obj_article_summary').filter({hasText: 'six outside'}).locator('.galleys_links a').last(); if (await last.count()) { const before = await last.boundingBox(); await last.scrollIntoViewIfNeeded(); const after = await last.boundingBox(); const scrolled = await g.evaluate(() => Math.round(scrollX)); o.last = {before, after, scrolled, pressed: brief(await outcome(g, () => last.click()))}; }
            await loc(g, 'list: a summary\'s galley links', g.locator('.galleys_links a'));
        });
    });

    // ------------------------------------------------------------------------------------------------ lens
    await run('lens', ['ojs'], async (o) => {
        const c = await context('l', {}); const v = await item(c, 'v', 'Kelp first', {published: true, datePublished: FIRST, galleys: [{label: 'PDF', file: PDF}, {label: 'HTML', file: HTML}, {label: 'XML', file: 'article.xml'}]});
        await browsers(async (e, g) => {
            await as(e, c, 'mgr'); const d = desk(e, app, 'i13-le'); const K = ['PDF', 'HTML', 'XML']; const walk = async (pg, address, label) => { const r = {}; for (const k of K) r[k] = await press(pg, address, k, `le-${label}-${k}`, {settle: k === 'XML' ? 4000 : 800}); return r; };
            o.one = await walk(g, pageOf(c, v), 'one'); o.create = await d.create(c.t, v.id, v.pub, 'v2'); const p2 = o.create.pub; o.draft = await walk(e, pageOf(c, v, `/version/${p2}`), 'draft'); await d.retitle(c.t, v.id, p2, 'Kelp second', 'v2t'); o.publish = await d.publish(c.t, v.id, p2, 'p2'); o.db = versions(app, v.id);
            o.olderPage = await type(g, pageOf(c, v, `/version/${v.pub}`), 'le-older'); o.older = await walk(g, pageOf(c, v, `/version/${v.pub}`), 'older'); o.current = await walk(g, pageOf(c, v), 'current');
            // the Lens page's own controls, and the way out
            await press(g, pageOf(c, v, `/version/${v.pub}`), 'XML', null, {settle: 4000}); o.controls = await g.evaluate(() => [...document.querySelectorAll('.context-toggle, .toggles .toggle, [class*="toggle"], button')].filter((x) => x.getBoundingClientRect().width).map((x) => `${x.className}: ${(x.innerText || x.title || '').replace(/\s+/g, ' ').trim()}`).slice(0, 20));
            for (const t of ['Contents', 'References', 'Info']) { const x = g.locator('.context-toggle:visible, [class*="toggle"]:visible').filter({hasText: new RegExp(`^\\s*${t}\\s*$`)}).first(); if (await x.count()) { await x.click().catch(() => {}); await sleep(600); const s = await keep(g, `le-lens-${t}`); o[`tab ${t}`] = flat(s.text && s.text.main, 300); } else o[`tab ${t}`] = 'not there'; }
            await press(g, pageOf(c, v, `/version/${v.pub}`), 'XML', null, {settle: 3000}); await g.goBack(); await idle(g); o.back = rel(g.url());
        });
    });

    // ------------------------------------------------------------------------------------------------ files
    await run('files', ['ojs', 'omp', 'ops'], async (o) => {
        const c = await context('f', {plugins: {citationstylelanguageplugin: {enabled: true}}}); const inside = (s) => Buffer.byteLength(s) > 60 && Buffer.from(s).slice(0, 60).toString('utf8').includes('\ufffd');
        const base = 'Сезонные миграции пустельги вдоль северного хребта'; const long = [base, `А ${base}`, `${base.replace(' ', '  ')}`].map((x) => x.replace(/ {2}/g, ' и ')); const cut = long.find(inside); const whole = long.find((x) => !inside(x));
        const TITLES = {cyrCut: cut, cyrWhole: whole, cyrShort: 'Сезонные миграции пустельги', english: 'Kestrel migration corridors along the northern ridge and their seasonal shifts', accents: 'Études des relevés de la forêt boréale près de Montréal en été 2026', plain: 'Reed beds'};
        o.titles = Object.fromEntries(Object.entries(TITLES).map(([k, x]) => [k, {title: x, chars: x.length, bytes: Buffer.byteLength(x), cutInsideALetter: inside(x)}])); const I = {};
        for (const [k, x] of Object.entries(TITLES)) I[k] = await item(c, k.toLowerCase(), x, {published: true, ...(k === 'english' || k === 'plain' ? {subtitle: 'A field study'} : {})});
        I.tr = await item(c, 'tr', 'Reed beds in translation', {contributors: [{givenName: 'Tomas', familyName: 'Tolkner', email: `${c.t}tt@mail.test`}]});
        await browsers(async (e, g) => {
            const file = async (name, label) => { const b = g.locator('[aria-controls="cslCitationFormats"]').first(); if ((await b.getAttribute('aria-expanded')) !== 'true') await b.click(); await sleep(300); const l = g.locator('#cslCitationFormats a[href*="/download/"]').filter({hasText: name}).first(); const w = g.waitForResponse((r) => /citationstylelanguage\/download/.test(r.url()), {timeout: 15000}).catch(() => null); const x = await outcome(g, () => l.click()); const r = await w; const y = {file: x.file, header: r && r.headers()['content-disposition'], text: x.path ? fs.readFileSync(x.path, 'utf8').slice(0, 1500) : null}; await keep(g, `fi-${label}`, y); return y; };
            const both = async (k, label = k) => { const st = await go(g, pageOf(c, I[k])); return {status: st, citation: flat(await g.locator('#citationOutput').innerText().catch(() => null)), ris: await file(/RIS/, `${label}-ris`), bib: await file(/BibTeX/, `${label}-bib`)}; };
            for (const k of Object.keys(TITLES)) o[k] = await both(k);
            // Tomas Tolkner made a translator on the "Contributors" page, then published
            await as(e, c, 'mgr'); const key = `publication_${I.tr.pub}_contributors`; await e.goto('about:blank'); await go(e, at(c, `/dashboard/editorial?workflowSubmissionId=${I.tr.id}&workflowMenuKey=${key}`)); await sleep(900);
            const r = e.locator('.listPanel--contributor li.listPanel__item').filter({hasText: 'Tolkner'}).first(); await r.waitFor({timeout: T}); await r.getByRole('button', {name: 'Edit', exact: true}).first().click(); const f = e.locator('[data-cy="active-modal"]').filter({has: e.locator('[name="givenName-en"]')}).last(); await f.locator('[name="givenName-en"]').waitFor({timeout: T}); await idle(e); await sleep(600);
            o.roles = (await f.getByRole('checkbox').evaluateAll((els) => els.map((x) => `${(x.closest('label') || x.parentElement).innerText.replace(/\s+/g, ' ').trim()}=${x.checked}`))); await f.getByRole('checkbox', {name: 'Author', exact: true}).uncheck(); await f.getByRole('checkbox', {name: 'Translator', exact: true}).check(); await keep(e, 'fi-roles'); await f.getByRole('button', {name: 'Save', exact: true}).click(); await f.waitFor({state: 'detached', timeout: T}); await idle(e); await sleep(600); await keep(e, 'fi-roles-saved'); o.rolesAfter = flat(await e.locator('.listPanel--contributor').first().innerText(), 300);
            if (isOMP) sql(app, `update publications set status=3, date_published=current_date where publication_id=${I.tr.pub}; update submissions set status=3 where submission_id=${I.tr.id}`); else o.publish = await desk(e, app, 'i13-fi').publish(c.t, I.tr.id, I.tr.pub, 'tr');
            o.tr = await both('tr'); o.trFormats = {}; await go(g, pageOf(c, I.tr)); for (const s of ['APA', 'MLA', 'Chicago', 'Vancouver']) { const b = g.locator('[aria-controls="cslCitationFormats"]').first(); if ((await b.getAttribute('aria-expanded')) !== 'true') await b.click(); await g.locator('#cslCitationFormats [data-load-citation]').filter({hasText: new RegExp(`^\\s*${s}`)}).first().click(); await idle(g); await sleep(500); o.trFormats[s] = flat(await g.locator('#citationOutput').innerText()); }
        });
    });

    // ------------------------------------------------------------------------------------------------ current
    await run('current', ['ojs', 'ops'], async (o) => {
        const c = await context('c', {}); const n = await item(c, 'n', 'Numbers one', {published: true, datePublished: FIRST}); const s = await item(c, 's', 'Stages one', {published: true, datePublished: FIRST});
        await browsers(async (e, g) => {
            await as(e, c, 'mgr'); const d = desk(e, app, 'i13-cu'); const look = async (i, pubs, label) => { const r = {db: versions(app, i.id), current: sql(app, `select current_publication_id from submissions where submission_id=${i.id}`)}; const a = await type(g, pageOf(c, i), `cu-${label}`); r.address = {h1: a.page && a.page.h1, date: a.page && a.page.date, versions: a.page && a.page.versions, notices: a.page && a.page.notices, hops: a.hops}; for (const p of pubs) { const x = await type(g, pageOf(c, i, `/version/${p}`), `cu-${label}-${p}`); r[`version ${p}`] = {hops: x.hops, h1: x.page && x.page.h1, notices: x.page && x.page.notices}; } return r; };
            o.start = await look(n, [n.pub], 'n1'); const c2 = o.create = await d.create(c.t, n.id, n.pub, 'n2'); await d.retitle(c.t, n.id, c2.pub, 'Numbers two', 'n2t'); o.dateStatus = await d.setDate(c.t, n.id, c2.pub, '2023-01-10', 'n2d'); o.publish2 = await d.publish(c.t, n.id, c2.pub, 'n2p'); o.twoDatedBeforeOne = await look(n, [n.pub, c2.pub], 'n2');
            o.unpublish1 = await d.unpublish(c.t, n.id, n.pub, 'n1u'); o.oneGone = await look(n, [n.pub, c2.pub], 'n3'); o.republish1 = await d.publish(c.t, n.id, n.pub, 'n1p'); o.oneAgainLast = await look(n, [n.pub, c2.pub], 'n4');
            // the version stage: a later version of a lower stage, then a minor one
            const w = o.create.window.versionStage; const values = w.values.filter(Boolean); o.stages = w; const want = isOJS ? ['AO', 'VoR'] : ['VoR', 'AO']; o.stage = []; const pubs = [s.pub];
            for (const [i, st] of want.filter((x) => values.includes(x)).entries()) { const minor = isOJS && i === 1 ? 'true' : undefined; const x = await d.create(c.t, s.id, pubs[pubs.length - 1], `s${i}`, {stage: st, minor}); pubs.push(x.pub); await d.retitle(c.t, s.id, x.pub, `Stages ${st} ${i + 2}`, `s${i}t`); const p = await d.publish(c.t, s.id, x.pub, `s${i}p`); o.stage.push({stage: st, minor, window: x.window, publish: p, ...(await look(s, pubs, `s${i}`))}); }
        });
    });

    // ------------------------------------------------------------------------------------------------ supp
    await run('supp', ['ojs', 'ops'], async (o) => {
        const c = await context('s', {}); const P = {label: 'PDF', file: PDF}; const R = {label: 'Remote', urlRemote: app.url('/index.php/index/en/about/aboutThisPublishingSystem')}; const I = {pdf: await item(c, 'a', 'Supp PDF alone', {published: true, galleys: [P]}), remote: await item(c, 'b', 'Supp PDF and remote', {published: true, galleys: [P, R]}), path: await item(c, 'p', 'Supp with a URL Path', {published: true, urlPath: `p-${c.t}`, galleys: [P]}), pathBare: await item(c, 'q', 'Supp URL Path, no galley', {published: true, urlPath: `q-${c.t}`}), none: await item(c, 'n', 'Supp no galley', {published: true})};
        await browsers(async (e, g) => {
            const m = await launch(app); try {
                await as(e, c, 'rd'); await as(m.page, c, 'mgr'); const log = serverLog(app);
                for (const [k, i] of Object.entries(I)) { const gs = galleys(app, i.id); const tails = {alone: '', file: `/${gs[0] && gs[0].file !== '-' ? gs[0].file : 1}`, galley: `/${gs[0] ? gs[0].id : 1}`, unknown: '/999999'}; for (const [who, pg] of [['visitor', g], ['reader', e], ['manager', m.page]]) for (const [n, t] of Object.entries(tails)) { if (who !== 'visitor' && !['alone', 'file'].includes(n)) continue; const from = log.mark(); const r = await type(pg, at(c, `/${view}/downloadSuppFile/${i.id}${t}`), who === 'visitor' ? `su-${k}-${n}` : null); o[`${k} ${who} ${n}`] = {...brief(r), log: r.hops.some((h) => /^5/.test(h)) ? log.since(from, {only: `/${c.t}/`}).map((x) => flat(x, 260)).slice(0, 3) : undefined}; } if (i.urlPath) for (const t of ['', '/1']) o[`${k} by path${t}`] = brief(await type(g, at(c, `/${view}/downloadSuppFile/${i.urlPath}${t}`), null)); }
            } finally { await m.close(); }
        });
    });

    // ------------------------------------------------------------------------------------------------ refs
    await run('refs', ['ojs', 'omp', 'ops'], async (o) => {
        const REFS = ['Https one https://example.org/one, then text.', 'Http two http://example.org/two.', 'Ftp three ftp://files.example.org/three.csv', 'Ftps four ftps://files.example.org/four.csv', 'Sftp five sftp://files.example.org/five.csv', 'Www six www.example.org/six', 'Doi seven doi:10.1234/seven', 'Bare eight doi.org/10.1234/eight', 'Mail nine mailto:nine@example.org', 'Urn ten urn:nbn:de:0000-ten', 'Upper eleven HTTPS://EXAMPLE.ORG/ELEVEN', 'Parens twelve (https://doi.org/10.1234/twelve).', 'Semi thirteen https://example.org/thirteen; colon https://example.org/fourteen: end', 'Plain fifteen, 1999.'];
        const c = await context('r', {}); const i = await item(c, 'r', 'References of every kind', {published: true, citationsRaw: REFS});
        await browsers(async (e, g) => {
            const READ = () => { const b = document.querySelector('.item.references'); return b && {heading: b.querySelector('h2, h3').innerText, rows: [...b.querySelectorAll('.value p, .value li')].map((p) => ({text: p.innerText.trim(), links: [...p.querySelectorAll('a')].map((a) => `${a.innerText} -> ${a.getAttribute('href')} target=${a.getAttribute('target')} rel=${a.getAttribute('rel')}`)}))}; };
            await go(g, pageOf(c, i)); o.block = await g.evaluate(READ); await keep(g, 're-page', o.block); await loc(g, 'item page: a reference\'s link', g.locator('.item.references .value a').first());
            await g.context().route(/example\.org|doi\.org/, (r) => r.fulfill({contentType: 'text/html', body: '<title>outside</title>outside'})); const n = g.context().pages().length; await g.locator('.item.references .value a').first().click(); await sleep(1500); const ps = g.context().pages(); o.pressed = {tabsBefore: n, tabsAfter: ps.length, thisTab: rel(g.url()), lastTab: ps[ps.length - 1].url()};
        });
    });

    // ------------------------------------------------------------------------------------------------ labels
    await run('labels', ['ojs'], async (o) => {
        await browsers(async (e) => {
            await signIn(e, 'admin'); await go(e, '/index.php/index/en/admin/settings'); await e.locator('#setup-button').first().click().catch(() => {}); await sleep(300); await e.locator('#languages-button').locator('visible=true').first().click().catch(() => {}); await e.locator('#languageGridContainer tr.gridRow').first().waitFor({timeout: T}); await idle(e);
            const installed = await e.locator('#languageGridContainer tbody tr.gridRow').evaluateAll((rs) => rs.map((r) => r.id.replace(/^.*-row-/, ''))); await e.locator('#languageGridContainer .header a').filter({hasText: 'Install Locale'}).first().click(); const f = e.locator('form#installLanguageForm').first(); await f.waitFor({timeout: T}); await idle(e); await sleep(500);
            const offered = await f.locator('input[type=checkbox]').evaluateAll((els) => els.map((x) => x.value)); await keep(e, 'la-window', {installed, offered}); const files = fs.readdirSync(path.join(app.root, 'plugins/generic/pflPlugin/pfl/locale')).map((x) => x.replace(/\.json$/, '')); const all = [...new Set([...installed, ...offered])]; const without = all.filter((l) => !files.includes(l));
            o.counts = {installed, offered: offered.length, all: all.length, labelFiles: files, without: without.length, withoutButBaseHas: without.filter((l) => files.includes(l.split(/[_@]/)[0])), filesNotOffered: files.filter((x) => !all.includes(x))}; await f.getByRole('link', {name: 'Cancel', exact: true}).or(f.getByRole('button', {name: 'Cancel', exact: true})).first().click(); await sleep(800);
        });
    });

    // ------------------------------------------------------------------------------------------------ cover
    await run('cover', ['ojs', 'ops'], async (o) => {
        const c = await context('k', {categories: [{path: 'oceans', title: 'Oceans'}], ...(isOJS ? {issues: [{...issue, published: true}]} : {sections: [{title: 'Preprints', abbrev: 'PRE', path: 'pre', wordCount: 0}]})}); const sq = {file: 'profile-image-400.png', altText: 'Square'}; const low = {file: 'profile-image-400x100.png', altText: 'Low'}; const live = {published: true, categories: ['oceans'], galleys: [{label: 'PDF', file: PDF}], ...(isOJS ? {issue} : {})};
        const I = {full: await item(c, 'a', 'Cover full', {...live, coverImage: sq, subtitle: 'A field study', keywords: ['tide', 'current', 'alpha']}), bare: await item(c, 'b', 'Cover bare', {...live, coverImage: sq}), low: await item(c, 'd', 'Cover low', {...live, coverImage: low, subtitle: 'A field study', keywords: ['tide']}), lowbare: await item(c, 'e', 'Cover flat', {...live, coverImage: low})}; if (isOJS) sql(app, `insert into publication_settings (publication_id, locale, setting_name, setting_value) values (${I.full.pub}, '', 'pages', '71-98')`); await drainJobs(app);
        const LISTS = isOPS ? {home: '', archives: '/preprints', section: '/preprints/section/pre', category: '/preprints/category/oceans', search: '/search?query=cover'} : {home: '', toc: `/issue/view/${c.r.issues[0].id || c.r.issues[0].issueId}`, category: '/catalog/category/oceans', search: '/search?query=cover'};
        await browsers(async (e, g) => {
            const one = (i) => g.locator('.obj_article_summary, .obj_preprint_summary').filter({hasText: i.title}).first(); await loc(g, 'list: a summary\'s cover link', g.locator('.obj_article_summary .cover, .obj_preprint_summary .cover'));
            for (const w of [1280, 768, 767, 375]) { await g.setViewportSize({width: w, height: 900}); o[w] = {}; for (const [n, p] of Object.entries(LISTS)) { await go(g, at(c, p)); await keep(g, `co-${w}-${n}`); for (const [k, i] of Object.entries(I)) if (await one(i).count()) o[w][`${n} ${k}`] = await one(i).evaluate(L.SCAN); } }
            // pressed at 1280: the middle of every row that lies beside the cover, just above and below the dead part
            await g.setViewportSize({width: 1280, height: 900}); o.pressed = {}; for (const n of isOJS ? ['toc', 'category', 'search'] : ['archives', 'search']) for (const k of ['full', 'bare', 'low']) { const s = o[1280][`${n} ${k}`]; if (!s) continue; const ys = {}; for (const [r, b] of Object.entries(s.rows)) if (b && b[0] < s.cover.h && b[1] > 0) ys[r] = (Math.max(b[0], 0) + Math.min(b[1], s.cover.h)) / 2; ys.foot = s.cover.h - 3; const x = o.pressed[`${n} ${k}`] = {};
                for (const [r, y] of Object.entries(ys)) { await go(g, at(c, LISTS[n])); const b = await one(I[k]).evaluate((el) => { const i = el.querySelector('.cover img'); i.scrollIntoView({block: 'center'}); const q = i.getBoundingClientRect(); return {x: q.x + q.width / 2, y: q.y}; }); const z = await outcome(g, () => g.mouse.click(b.x, b.y + y), {wait: 2500}); x[`${r} (${Math.round(y)} of ${s.cover.h})`] = z.stayed ? 'nothing' : z.at; } }
        });
    });

    // ------------------------------------------------------------------------------------------------ opsaddr
    const kinds = [{label: 'PDF', file: PDF}, {label: 'HTML', file: HTML}, {label: 'Text', file: TXT}];
    await run('opsaddr', ['ojs', 'ops'], async (o) => {
        const c = await context('a', {}); const live = {published: true, datePublished: FIRST, galleys: kinds}; const I = {path: await item(c, 'p', 'Address with a path', {...live, urlPath: `path-${c.t}`}), plain: await item(c, 'n', 'Address without a path', live)};
        await browsers(async (e, g) => {
            await as(e, c, 'mgr'); const d = desk(e, app, 'i13-ad'); const all = async (label, pubs, k) => { const r = {}; for (const [n, rest] of [['current page', ''], ...(pubs.length > 1 ? [['older page', `/version/${pubs[0]}`]] : [])]) for (const x of ['PDF', 'HTML', 'Text']) { const own = I[k].urlPath ? at(c, `/${view}/view/${I[k].urlPath}${rest}`) : pageOf(c, I[k], rest); r[`${n}: ${x}`] = brief(await press(g, own, x, `ad-${label}-${n.split(' ')[0]}-${x}`)); } for (const p of pubs) { r[`number address, version ${p}`] = brief(await type(g, pageOf(c, I[k], `/version/${p}`), `ad-${label}-v${p}`)); } for (const y of galleys(app, I[k].id)) r[`number address, galley ${y.label} of ${y.pub}`] = brief(await type(g, pageOf(c, I[k], `/${y.id}`), null)); return r; };
            o['path, one version'] = await all('p1', [I.path.pub], 'path'); const P = {}; for (const k of ['path', 'plain']) { const x = await d.create(c.t, I[k].id, I[k].pub, `${k}2`); P[k] = x.pub; await d.retitle(c.t, I[k].id, x.pub, `Second ${k}`, `${k}2t`); o[`publish ${k}`] = (await d.publish(c.t, I[k].id, x.pub, `${k}2p`)).status; } o.db = {path: versions(app, I.path.id), galleys: galleys(app, I.path.id)};
            for (const k of ['path', 'plain']) o[`${k}, two versions`] = await all(`${k}2`, [I[k].pub, P[k]], k); await plugins(e, c); o.viewerOff = await setPlugin(e, 'pdfjsviewerplugin', false); await keep(e, 'ad-viewer-off'); o.off = {}; for (const [n, rest] of [['current page', ''], ['older page', `/version/${I.path.pub}`]]) o.off[n] = brief(await press(g, at(c, `/${view}/view/${I.path.urlPath}${rest}`), 'PDF', `ad-off-${n.split(' ')[0]}`));
        });
    });

    // ------------------------------------------------------------------------------------------------ copy
    await run('copy', ['ops'], async (o) => {
        const c = await context('y', {}); const own = await ownServer(app); const A = own.app; const e = await launch(A); const g = await launch(A); const api = await request.newContext({baseURL: A.baseURL, extraHTTPHeaders: {'X-Test-Key': app.testApiKey}, timeout: 90000});
        try {
            e.page.on('dialog', (d) => d.accept().catch(() => {})); await as(e.page, c, 'mgr'); const d = desk(e.page, A, 'i13-cp'); const top = () => Number(sql(A, 'select greatest((select max(galley_id) from publication_galleys), (select max(publication_id) from publications))'));
            for (const [k, back] of [['the older version\'s galley', 0], ['the current version\'s galley', 1], ['no galley', 40]]) { // version 1 gets the id N+1; its galley N+1-back, copied to version 2 as the next id
                const n = top() + 60; sql(A, `select setval(pg_get_serial_sequence('publications','publication_id'), ${n}), setval(pg_get_serial_sequence('publication_galleys','galley_id'), ${n - back})`); const s = await (await api.post('/index.php/index/api/v1/_test/scenarios/submission', {data: {tag: `${c.t}${back}`, context: c.t, submitter: `${c.t}au`, title: `Copy first ${back}`, published: true, datePublished: FIRST, urlPath: `copy-${back}-${c.t}`, galleys: [{label: 'PDF', file: PDF}]}})).json(); if (!s.submissionId) { o[k] = {seed: s}; continue; }
                const x = await d.create(c.t, s.submissionId, s.publicationId, `c${back}`); await d.retitle(c.t, s.submissionId, x.pub, `Copy second ${back}`, `c${back}t`); const p = await d.publish(c.t, s.submissionId, x.pub, `c${back}p`); const r = await type(g.page, `/index.php/${c.t}/en/preprint/view/${s.submissionId}/version/${s.publicationId}`, `cp-${back}`, A); o[k] = {publish: p.status, db: versions(A, s.submissionId), galleys: galleys(A, s.submissionId), 'version 1 by number': brief(r), 'version 1 by path': brief(await type(g.page, `/index.php/${c.t}/en/preprint/view/copy-${back}-${c.t}/version/${s.publicationId}`, null, A))};
            }
        } finally { await api.dispose(); await e.close(); await g.close(); own.close(); }
    });

    // ------------------------------------------------------------------------------------------------ keys
    await run('keys', ['ojs', 'ops'], async (o) => {
        const c = await context('h', {}); const i = await item(c, 'h', 'Header asked', {published: true, galleys: [{label: 'PDF', file: PDF}]}); const gid = galleys(app, i.id)[0].id; const KEY = {};
        await browsers(async (e) => { const {ProfilePage} = require('../../../pages/ProfilePage.js'); for (const who of ['mgr', 'rd']) { await as(e, c, who); const p = new ProfilePage(e, c.t); await p.goto('apiKey'); await idle(e); if (await p.createApiKeyButton().count()) await p.createApiKey(); await sleep(500); KEY[who] = await p.apiKeyBox().inputValue(); } });
        const targets = {page: pageOf(c, i), galley: pageOf(c, i, `/${gid}`), download: at(c, `/${view}/download/${i.id}/${gid}`), version: pageOf(c, i, `/version/${i.pub}`)}; const log = serverLog(app);
        const ask = async (headers) => { const r = {}; for (const [n, u] of Object.entries(targets)) { const from = log.mark(); const x = await request.newContext({storageState: {cookies: [], origins: []}}); try { const a = await x.get(app.url(u.replace('/en/', '/')), {headers, maxRedirects: 0}); const b = await a.text().catch(() => ''); r[n] = {status: a.status(), length: b.length, h1: flat((b.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1], 80), log: a.status() >= 500 ? log.since(from, {only: `/${c.t}`}).map((l) => flat(l, 240)).slice(0, 2) : undefined}; } finally { await x.dispose(); } } return r; };
        o['no header'] = await ask({}); o['manager\'s key'] = await ask({Authorization: `Bearer ${KEY.mgr}`}); o['reader\'s key'] = await ask({Authorization: `Bearer ${KEY.rd}`}); o['no key at all'] = await ask({Authorization: 'Bearer notakey'}); o['an empty value'] = await ask({Authorization: 'Bearer '}); o['another kind of header'] = await ask({Authorization: 'Basic bm90OmFrZXk='});
    });

    // ------------------------------------------------------------------------------------------------ pfl
    await run('pfl', ['ojs'], async (o) => {
        const c = await context('p', {plugins: {pflplugin: {enabled: true}, recommendbyauthorplugin: {enabled: true}, recommendbysimilarityplugin: {enabled: true}}}); const a = await item(c, 'a', 'Facts one', {published: true, keywords: ['tide']}); await item(c, 'b', 'Facts two', {published: true, keywords: ['tide']}); await drainJobs(app);
        await browsers(async (e, g) => {
            const from = serverLog(app).mark(); await go(g, pageOf(c, a)); await sleep(1500); o.page = await g.evaluate(() => ({h1: [...document.querySelectorAll('h1')].map((x) => x.innerText), label: document.querySelectorAll('publication-facts-label, [class*="pfl"]').length, lists: document.querySelectorAll('#articlesBySameAuthorList, #articlesBySimilarityList, [id*="articlesBy"]').length, headings: [...document.querySelectorAll('h2, h3')].map((x) => x.innerText.trim())})); await keep(g, 'pf-page', o.page); o.log = serverLog(app).since(from, {only: `/${c.t}/`}).map((x) => flat(x, 200)).slice(0, 6);
            const F = '#pflPluginSettingsForm'; const open = async () => { await plugins(e, c); const r = row(e, 'pflplugin'); const id = await r.getAttribute('id'); await r.locator('a.show_extras').click(); await sleep(500); await e.locator(`tr[id="${id}"] + tr`).getByRole('link', {name: 'Settings', exact: true}).first().click(); await e.locator(`${F} [name="academicSociety"]`).waitFor({timeout: T}); await idle(e); await sleep(600); };
            const state = () => e.evaluate((f) => { const r = document.querySelector(f); return r && Object.fromEntries([...r.querySelectorAll('input[type=text], input[type=url], input[type=checkbox]')].filter((x) => x.name && x.getBoundingClientRect().width).map((x) => [x.name, x.type === 'checkbox' ? x.checked : x.value])); }, F);
            const ok = async (values, label) => { for (const [n, v] of Object.entries(values)) { const f = e.locator(`${F} [name="${n}"]`).first(); if (v === true) await f.check(); else await f.fill(v); } const typed = await state(); let sent = 0; const on = (r) => { if (r.method() === 'POST' && /manage/.test(r.url())) sent++; }; e.on('request', on); await e.locator(F).getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1500); await idle(e); await sleep(800); e.off('request', on); const s = await keep(e, `pf-${label}`); const is = await e.locator(F).isVisible().catch(() => false); return {typed, sent, notices: s.notices, open: is, shows: is ? await state() : null, errors: is ? await e.locator(`${F} label.error:visible, ${F} .error:visible`).allInnerTexts() : [], says: is ? flat(await e.locator(F).innerText(), 260) : null}; };
            const V = {academicSociety: 'Typed Society', includeScholar: true}; await as(e, c, 'mgr'); await open(); await keep(e, 'pf-window'); o.fresh = await state(); o.badSocietyUrl = await ok({...V, academicSocietyUrl: 'not a url'}, 'bad-url'); o.thenCorrected = await ok({academicSocietyUrl: 'https://society.example.org/'}, 'url-corrected'); await open(); o.stored = await state(); o.badScopus = await ok({academicSociety: 'Second Society', scopusUrl: 'https://www.scopus.com/other/1'}, 'bad-scopus'); await open(); o.badBoth = await ok({academicSociety: 'Third Society', academicSocietyUrl: 'not a url', scopusUrl: 'https://www.scopus.com/other/1'}, 'bad-both'); await open(); o.storedAfter = await state();
        });
    });
});
