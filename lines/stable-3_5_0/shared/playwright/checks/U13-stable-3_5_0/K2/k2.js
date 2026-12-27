// U13 on stable-3_5_0, claim check chunk K2: the landing page's parts and their order, versions, dates, older versions, other languages
// (spec lines/stable-3_5_0/docs/specs/U13-article-landing-page-and-reading.md: Fields 68–112, Rules 5–9, 14, 21; register A6, A12, OPS1,
// OPS7 (A19 through Rule 21b), retired A1, A11, A15; notes c, f, g, q4, q5, q6, q18, q21, q25, f-a19).
//
// Three scratch contexts per app and run (tag u13k2<run>): …a defaults, English and French; …k everything on (DOIs, one per version, "Citation Style
// Language", the bar chart; {OJS} URN, Publication Facts, both recommendation plugins); …n DOIs on, assignment "Never" at the start.
// PART= one or more of (comma separated; default all but `spanish`, this order; `seed` writes outFile('k2-seed.json'), which the others read, so a part
// alone needs a seed of the same PROBE_RUN, and a part that publishes needs a new seed to run again):
//   seed      contexts, users, submissions
//   parts     M (minimal), K (keywords and a title in both languages), MN {OJS} (its issue has no cover), U (unpublished, previewed), F (filled as far as the pages go, published on
//             screen, then a second version): every part of both columns in order, English and French; the page's links pressed
//   copy      after `parts`, on a copy of the install (ownServer): a minimal item published in the seeded journal (server); {OJS} F with the
//             "Publication Facts" box, the other journals' figures put in the copy's cache (the service that gives them is out of reach here)
//   versions  V: three keywords typed on screen, published 2024-03-01; version 2 drafted (previewed by manager, Section Editor, Author; its date
//             saved earlier and later; an unsaved date left behind), retitled, new keywords and category, published; every page of it, both
//             languages; the older version's PDF and HTML pages
//   dates     X: 2024-03-01, a second version with no date saved, a third drafted, read also on two copies of the install in other time zones (the
//             day of the visit), published; then its first version unpublished. W: two versions, the first unpublished. R {OJS}: two versions in two
//             issues, the first issue's "Table of Contents" › "Remove"
//   doi       DV (a DOI per version), DN (the first version without one, the second with), then "License Terms" saved on DN's journal (server)
//   lang      after `versions`: on a copy of the install (ownServer) the Site Administrator installs Arabic, Japanese and Spanish (Mexico), the manager
//             ticks them under "UI"; V, its older version, M and the readers in each
//   spanish   NEVER in the default list: it changes the shared site, so it runs alone, after a `seed` of the same PROBE_RUN, under
//             `bin/app-lock.sh exclusive <app>` with PART=spanish: the Site Administrator installs Spanish, the manager ticks it under "UI" on context …a,
//             K is read signed out in Spanish and French; then Spanish is removed on the same screen and the site compared with what it was.
//             SPANISH_ON=copy does it on a copy of the install instead, under the shared lock
//
// Run (each app twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U13-stable-3_5_0 PROBE_AGENT=ccK2 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U13-stable-3_5_0/K2/k2.js
// Facts: k2-facts-<run>-<app>.json; each screen k2-<label>-<run>-<app>.json / .png; the parts that died: k2-summary. No assertions.
const fs = require('fs'); const path = require('path'); const crypto = require('crypto'); const {request} = require('@playwright/test');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql, ownServer, rawKeys} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'parts', 'copy', 'versions', 'dates', 'doi', 'lang'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 600));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const FIRST = '2024-03-01';

/** The landing page as data: both columns' parts in order, notices, dates, versions, links, directions. */
const LANDING = () => {
    const txt = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
    const raw = (e) => (e.textContent || '').replace(/\s+/g, ' ').trim();
    const path = (h) => (h || '').replace(/^https?:\/\/127[^/]+/, '');
    const box = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return {x: Math.round(b.x), right: Math.round(b.right), y: Math.round(b.y)}; };
    const sr = (e) => !!e.closest('.pkp_screen_reader');
    const links = (s) => (s ? [...s.querySelectorAll('a')].map((a) => `${txt(a) || (a.querySelector('img') ? `[img ${a.querySelector('img').alt}]` : '')} -> ${path(a.getAttribute('href'))}`) : []);
    const out = {tab: document.title, lang: document.documentElement.lang, bodyDir: document.body.getAttribute('dir'), direction: getComputedStyle(document.body).direction};
    const b = document.querySelector('.cmp_breadcrumbs');
    out.breadcrumb = b && {text: txt(b), links: links(b)};
    out.notices = [...document.querySelectorAll('.cmp_notification')].map((n) => ({text: txt(n), links: links(n)}));
    out.h1 = [...document.querySelectorAll('h1')].map(txt);
    const root = document.querySelector('.obj_article_details, .obj_preprint_details');
    if (!root) { out.body = txt(document.body).slice(0, 200); return out; }
    const lab = root.querySelector('.preprint_label');
    if (lab) { let s = ''; let n = lab; while (n && n.tagName !== 'H1') { s += `${n.textContent} `; n = n.nextElementSibling; } out.labelLine = s.replace(/\s+/g, ' ').trim(); }
    const parts = (sel) => { const c = root.querySelector(sel); return c && [...c.children].map((ch) => ({cls: ch.className, heads: [...ch.querySelectorAll('h2, h3')].map((h) => (sr(h) ? `(sr) ${raw(h)}` : raw(h))), text: txt(ch).slice(0, 260), box: box(ch)})); };
    out.subtitle = txt(root.querySelector('.subtitle')); out.main = parts('.main_entry'); out.side = parts('.entry_details');
    out.under = [...root.parentElement.children].filter((e) => e !== root).map((e) => `${e.id || e.className}: ${txt(e).slice(0, 160)}`);
    const pub = root.querySelector('.item.published > .sub_item:not(.versions)');
    out.dateLine = txt(pub);
    out.versionsHeading = txt(root.querySelector('.item.published .versions .label'));
    out.versions = [...root.querySelectorAll('.item.published .versions li')].map((li) => { const a = li.querySelector('a'); return txt(li) + (a ? ` -> ${path(a.getAttribute('href'))}` : ''); });
    out.keywords = txt(root.querySelector('.item.keywords')); out.keywordLinks = links(root.querySelector('.item.keywords'));
    out.doi = root.querySelector('.item.doi') && {text: txt(root.querySelector('.item.doi')), links: links(root.querySelector('.item.doi'))};
    out.categories = [...root.querySelectorAll('.categories a')].map((a) => `${txt(a)} -> ${path(a.getAttribute('href'))}`);
    out.cover = [...root.querySelectorAll('.cover_image img')].map((i) => ({alt: i.alt, src: path(i.getAttribute('src')), link: i.closest('a') ? path(i.closest('a').getAttribute('href')) : null, loaded: i.naturalWidth > 0}));
    out.issueLinks = links(root.querySelector('.item.issue')); out.license = txt(root.querySelector('.item.copyright')); out.citation = txt(root.querySelector('#citationOutput')); out.abstract = txt(root.querySelector('.item.abstract'));
    out.abstractHtml = root.querySelector('.item.abstract') && root.querySelector('.item.abstract').innerHTML.replace(/\s+/g, ' ').trim().slice(0, 300);
    out.galleys = [...root.querySelectorAll('a.obj_galley_link, a.obj_galley_link_supplementary')].map((a) => ({text: txt(a), href: path(a.getAttribute('href')), box: box(a)}));
    out.columns = {main: box(root.querySelector('.main_entry')), side: box(root.querySelector('.entry_details'))};
    return out;
};
/** A galley's reader page as data, with where things stand. */
const READER = () => {
    const txt = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
    const box = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return {x: Math.round(b.x), right: Math.round(b.right)}; };
    const h = document.querySelector('header.header_view'); const q = (s) => h && h.querySelector(s); const n = document.querySelector('.galley_view_notice_message');
    return {tab: document.title, lang: document.documentElement.lang, htmlDir: document.documentElement.getAttribute('dir'), bodyDir: document.body.getAttribute('dir'), direction: getComputedStyle(document.body).direction, width: innerWidth,
        arrow: q('a.return') && {box: box(q('a.return')), sr: (q('a.return').textContent || '').replace(/\s+/g, ' ').trim()}, title: q('a.title') && {text: txt(q('a.title')), box: box(q('a.title')), align: getComputedStyle(q('a.title')).textAlign},
        download: q('a.download') && {text: txt(q('a.download')), box: box(q('a.download'))}, notice: n && {text: txt(n), direction: getComputedStyle(n).direction, align: getComputedStyle(n).textAlign, box: box(n)}};
};
/** The workflow panel as data. */
const WF = () => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'); const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]'); const root = header && (header.closest('[role=dialog]') || header.parentElement); if (!root) return {panel: false};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`); const prim = q('primary-items');
    return {left: txt(q('controls-left')), right: q('controls-right') && [...q('controls-right').querySelectorAll('button, a')].filter(vis).map(txt), heading: txt(root.querySelector('.pkp-modal-scroll-container h2')),
        fields: prim && [...prim.querySelectorAll('input:not([type=hidden]), select, textarea')].filter(vis).map((x) => `${x.name || x.id}=${/checkbox|radio/.test(x.type) ? x.checked : x.value}`), primary: prim && txt(prim).slice(0, 900), menu: [...root.querySelectorAll('nav a')].filter(vis).map((a) => (a.textContent || '').trim().replace(/\s+/g, ' '))};
};

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs'; if (app.name === 'omp') { console.log('[k2] a press has its own book page: nothing to drive'); return; }
    const isOPS = !isOJS;
    const PUBLISH = isOPS ? 'Post' : 'Publish'; const UNPUBLISH = isOPS ? 'Unpost' : 'Unpublish'; const ENTRY = isOPS ? 'Preprint entry' : 'Issue'; const PERM = 'Permissions & Disclosure';
    const PDF = isOPS ? 'preprint.pdf' : 'article.pdf'; const HTML = isOPS ? 'preprint.html' : 'article.html';
    const seedFile = outFile('k2-seed.json'); const facts = {}; const parts = {};
    const fact = (k, v) => { facts[k] = v; console.log(`[k2 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 300)); };
    async function sect(name, fn) {
        const t0 = Date.now(); const o = {};
        try { await fn(o); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 8).join(' | ')}; console.log(`[${name} FAILED]`, parts[name].error); }
        fact(name, o); record('k2-facts', facts, {merge: true}); record('k2-summary', parts, {merge: true});
    }

    if (on('seed')) await sect('seed', async () => {
        const t = tag(`u13k2${RUN}`); const S = {t, subs: {}};
        const mkCtx = async (c, spec) => {
            const p = `${t}${c}`; const u = (k, role, givenName, familyName) => ({username: `${p}${k}`, roles: [role], givenName, familyName});
            const r = await app.api.createContext({tag: p, users: [u('mgr', 'manager', 'Mia', 'Manager'), u('se', 'sectionEditor', 'Sam', 'Section'), u('au', 'author', 'Ari', 'Author'), u('rd', 'reader', 'Rae', 'Reader')],
                ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), // a section with no word limit stored makes "Title & Abstract" answer 500 (NOTES.md)
                ...spec, context: {name: `U13 K2 ${c} ${RUN}`, acronym: 'KTWO', contactName: 'Pat Principal', contactEmail: `${p}pc@mail.test`, ...(spec.context || {})}});
            return r;
        };
        const cover = {file: 'profile-image-400.png', altText: 'Issue cover alt'}; const two = ['en', 'fr_CA'];
        const issues = isOJS ? {issues: [{volume: 1, number: 2, year: 2014, published: true, coverImage: cover}, {volume: 3, number: 1, year: 2026, published: true}]} : {};
        const cats = [{path: 'sci', title: 'Science', children: [{path: 'phys', title: 'Physics'}]}, {path: 'arts', title: 'Arts'}]; const catsFr = [{path: 'sci', title: {en: 'Science', fr_CA: 'Sciences'}, children: [{path: 'phys', title: {en: 'Physics', fr_CA: 'Physique'}}]}, {path: 'arts', title: {en: 'Arts', fr_CA: 'Lettres'}}];
        await mkCtx('a', {...issues, categories: catsFr, context: {supportedLocales: two, supportedFormLocales: two, supportedSubmissionLocales: two}});
        const urn = {enabled: true, settings: {enablePublicationURN: true, urnPrefix: 'urn:nbn:de:0000-', urnSuffix: 'pattern', urnPublicationSuffixPattern: 'k2.%a', urnCheckNo: false, urnResolver: 'https://nbn-resolving.de/', urnNamespace: 'urn:nbn:de'}};
        await mkCtx('k', {...issues, categories: cats, themeOptions: {displayStats: 'bar'}, metadata: {dataAvailability: 'enable'}, enableDois: true, doiPrefix: '10.1234', doiVersioning: true, doiCreationTime: 'publication', enabledDoiTypes: ['publication'],
            plugins: {citationstylelanguageplugin: {enabled: true}, ...(isOJS ? {urnpubidplugin: urn, pflplugin: {enabled: true}, recommendbyauthorplugin: {enabled: true}, recommendbysimilarityplugin: {enabled: true}} : {})}});
        await mkCtx('n', {...issues, enableDois: true, doiPrefix: '10.1234', doiVersioning: true, doiCreationTime: 'never', enabledDoiTypes: ['publication']});
        const inIssue = (volume) => (isOJS ? {issue: volume === 1 ? {volume: 1, number: 2, year: 2014} : {volume: 3, number: 1, year: 2026}} : {}); const prod = isOJS ? {decisions: ['skipExternalReview', 'sendToProduction']} : {};
        const mk = async (c, k, spec) => {
            const title = `${k} k2 ${t}`;
            try { const r = await app.api.createSubmission({tag: `${t}${k}`, context: `${t}${c}`, submitter: `${t}${c}au`, title, ...spec}); S.subs[k] = {ctx: c, id: r.submissionId, pub: r.publicationId, title}; } catch (e) { S.subs[k] = {error: String(e.message).slice(0, 500)}; }
            console.log(app.name, 'seed', k, JSON.stringify(S.subs[k]));
        };
        const live = (volume, more = {}) => ({published: true, ...inIssue(volume), ...more});
        await mk('a', 'M', {abstract: 'Minimal abstract.', ...live(1)}); if (isOJS) await mk('a', 'MN', {abstract: 'Minimal abstract.', ...live(3)});
        await mk('a', 'U', {...prod, abstract: 'Unpublished abstract.'});
        await mk('a', 'V', {...prod, title: {en: `Vold k2 ${t}`, fr_CA: `Vancien k2 ${t}`}, abstract: {en: '<p>First <em>abstract</em>.</p><p>Second paragraph.</p>', fr_CA: '<p>Résumé français.</p>'}, categories: ['arts'], galleys: [{label: 'PDF', file: PDF}, {label: 'HTML', file: HTML}],
            participants: [{username: `${t}ase`, role: 'sectionEditor'}]});
        await mk('a', 'K', {title: {en: `Keng k2 ${t}`, fr_CA: `Kfra k2 ${t}`}, keywords: {en: ['tide', 'alpha'], fr_CA: ['marée', 'eau']}, ...live(1)});
        await mk('a', 'X', {...prod, ...live(1, {datePublished: FIRST})}); await mk('a', 'W', {...prod, ...live(1, {datePublished: FIRST})}); if (isOJS) await mk('a', 'R', {...prod, ...live(1, {datePublished: FIRST})});
        await mk('k', 'F', {...prod, subtitle: 'The subtitle', abstract: 'Full abstract.', keywords: ['tide', 'current', 'alpha'], categories: ['sci', 'phys'], coverImage: {file: 'profile-image-400.png', altText: 'Own cover alt'}, citationsRaw: 'Alpha study 2020.\nBeta study 2021.',
            galleys: [{label: 'PDF', file: PDF}, {label: 'Data', file: PDF, genre: 'Data Set'}]});
        await mk('k', 'DV', {...prod, ...live(3, {datePublished: FIRST, keywords: ['tide', 'one'], categories: ['arts']})});
        await mk('n', 'DN', {...prod, ...live(3, {datePublished: FIRST})});
        // the contributor's biography, as the contributor form stores it (the form itself also wants a "Country")
        if (S.subs.F.pub) sql(app, `insert into author_settings (author_id, locale, setting_name, setting_value) select author_id, 'en', 'biography', '<p>Biography of Ari.</p>' from authors where publication_id=${S.subs.F.pub} on conflict (author_id, locale, setting_name) do update set setting_value=excluded.setting_value`);
        fs.writeFileSync(seedFile, JSON.stringify(S, null, 2)); Object.assign(facts, {ids: S});
        note(`K2 [${app.name}] ${RUN}: scratch contexts ${t}{a,k,n}; ${Object.entries(S.subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
    });
    if (PARTS.length === 1 && on('seed')) return;
    const S = JSON.parse(fs.readFileSync(seedFile, 'utf8')); const view = isOPS ? 'preprint' : 'article';
    const ctx = (k) => `${S.t}${S.subs[k].ctx}`; const lines = (q, a = app) => String(sql(a, q)).split('\n');
    const pubPath = (k, rest = '', l = 'en') => `/index.php/${ctx(k)}/${l}/${view}/view/${S.subs[k].id}${rest}`;
    const {page, close} = await launch(app); const guest = await launch(app); const other = await launch(app);
    const asked = []; const bad = [];
    const listen = (p, who) => {
        p.on('dialog', async (d) => { asked.push(`${who} ${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
        p.on('response', (r) => { if (r.status() >= 400) bad.push(`${who} ${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 180)}`); });
    };
    listen(page, 'editor'); listen(guest.page, 'visitor'); listen(other.page, 'other');
    const wait = async (ms = 700) => { await idle(page); await page.waitForTimeout(ms); await idle(page); };
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]'); const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`); const top = () => page.getByRole('dialog').last();
    const as = async (who, c, pg = page) => { await signIn(pg, `${S.t}${c}${who}`, {contextPath: `${S.t}${c}`}); await idle(pg); };
    async function snap(label) { const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)})); const i = await page.evaluate(WF).catch((e) => ({error: String(e.message)})); record(`k2-${label}`, {...s, info: i}); await shot(page, `k2-${label}`).catch(() => {}); return {...i, notices: s.notices, dialog: flat(s.text && s.text.dialog, 300)}; }
    async function press(entry, label) {
        const l = panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${esc(entry)}\\s*$`)}).last(); if (!(await l.count())) throw new Error(`no menu entry ${entry}: ${JSON.stringify((await page.evaluate(WF)).menu)}`);
        await l.click({timeout: 10000}); await wait(900); return snap(label);
    }
    async function openAt(k, entry, label) {
        for (let n = 1; ; n++) { // on a busy fleet the panel can redraw under the press: open it again
            await page.goto('about:blank'); await page.goto(app.url(`/index.php/${ctx(k)}/en/dashboard/editorial?workflowSubmissionId=${S.subs[k].id}`));
            await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 40000}); await wait(800);
            try { return await press(entry, label); } catch (e) { if (n === 3) throw e; console.log(`[k2] ${label}: opened again (${flat(e.message, 80)})`); }
        }
    }
    const TA = 'Title & Abstract';
    async function right(name, label) {
        const b = region('controls-right').getByRole('button', {name: isOJS && name === PUBLISH ? /^(Publish|Schedule For Publication)$/ : new RegExp(`^${esc(name)}$`)}); await b.first().waitFor({timeout: 15000}).catch(() => {});
        if (!(await b.count())) throw new Error(`no button ${name}: ${JSON.stringify((await page.evaluate(WF)).right)}`); await b.first().click({timeout: 8000}); await wait(1300); return snap(label);
    }
    const save = async (label) => { await region('primary-items').locator('.pkpFormPage__footer button').last().click(); await wait(1800); return snap(label); };
    const pickIssue = async (vol) => { const s = top().locator('select[name="issueId"]'); const v = await s.locator('option').evaluateAll((os, x) => (os.find((o) => o.textContent.includes(`Vol. ${x} `)) || {}).value, String(vol)); await s.selectOption(v); };
    async function publish(k, label, vol = 1) {
        await openAt(k, TA, `${label}-ta`); await right(PUBLISH, `${label}-press`);
        if (isOJS && (await top().locator('select[name="issueId"]').count())) { await pickIssue(vol); await top().locator('.pkpFormPage__footer button').last().click(); await wait(2200); }
        const w = page.locator('.pkpWorkflow__publishModal').last(); const window = flat(await w.innerText(), 300); await w.locator('.pkpFormPage__footer button').last().click({timeout: 8000}); await wait(2200); const s = await snap(`${label}-after`); return {window, left: s.left, db: db(k)};
    }
    async function choose(n, label) { await region('controls-left').locator('button[aria-haspopup="menu"]').last().click(); await page.waitForTimeout(400); await page.getByRole('menuitem').nth(n - 1).click(); await page.waitForTimeout(900); await wait(); return snap(label); }
    async function create(k, label) { await openAt(k, TA, `${label}-ta`); await right('Create New Version', `${label}-ask`); await page.locator('[data-cy="dialog"]').last().getByRole('button', {name: 'Yes', exact: true}).click(); await wait(2500); return (await snap(`${label}-created`)).left; }
    async function unpublish(k, n, label) { await openAt(k, TA, `${label}-ta`); await choose(n, `${label}-v`); await right(UNPUBLISH, `${label}-ask`); await page.locator('[data-cy="dialog"]').last().getByRole('button', {name: UNPUBLISH, exact: true}).click(); await wait(2200); const s = await snap(`${label}-done`); return {left: s.left, db: db(k)}; }
    async function field(name, value, label) { const f = region('primary-items').locator(`[name="${name}"]`).first(); if (await f.isDisabled()) { await region('primary-items').locator('.pkpFormField').filter({has: page.locator(`[name="${name}"]`)}).last().getByRole('button', {name: /Override/}).click(); await page.waitForTimeout(300); } await f.fill(value); await f.blur(); return label ? save(label) : null; }
    async function setDate(k, value, label) { await openAt(k, ENTRY, `${label}-entry`); const s = await field('datePublished', value, `${label}-saved`); return {fields: s.fields, db: db(k)}; }
    async function setIssue(k, vol, label) { await openAt(k, 'Issue', `${label}-page`); await region('primary-items').getByRole('button', {name: /^(Assign to Issue|Change Issue)$/}).first().click(); await wait(1500); await pickIssue(vol); await top().locator('.pkpFormPage__footer button').last().click(); await wait(2000); await snap(`${label}-saved`); }
    async function rich(part, text, clear) {
        const f = region('primary-items').locator(`iframe[id*="${part}"]`).first(); const id = (await f.getAttribute('id')).replace(/_ifr$/, ''); await page.waitForFunction((i) => window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized, id, {timeout: 30000});
        await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click(); await page.keyboard.press(clear ? 'ControlOrMeta+a' : 'ControlOrMeta+End'); await page.keyboard.type(text); await page.waitForTimeout(300);
    }
    async function keywords(list) {
        const box = page.locator('#metadata-keywords-control-en'); const f = region('primary-items').locator('.pkpFormField').filter({has: box}); await loc(page, 'Metadata: the "Keywords" box', box);
        for (let n = 0; n < 6; n++) { const x = f.locator('.pkpAutosuggest__selection button, .pkpBadge button').first(); if (!(await x.count())) break; await x.click(); await page.waitForTimeout(300); }
        for (const w of list) { await box.click(); await box.pressSequentially(w); await page.waitForTimeout(900); await box.press('Enter'); await page.waitForTimeout(500); } return flat(await f.innerText(), 300);
    }
    const db = (k) => lines(`select version, publication_id, status, coalesce(date_published::text,'-')${isOJS ? ", coalesce(issue_id::text,'-')" : ''} from publications where submission_id=${S.subs[k].id} order by publication_id`);
    const pubOf = (k, n) => db(k).map((r) => r.split('|')).find((r) => Number(r[0]) === n)[1];
    /** A public address opened by a visitor (or in another browser): its screen saved, the page as data. */
    async function read(address, label, {pg = guest.page, a = app, fn = LANDING, brief = true} = {}) {
        const r = await pg.goto(a.url(address)); await idle(pg).catch(() => {}); if (fn === READER) await pg.waitForTimeout(1500);
        const i = await pg.evaluate(fn); const keys = await rawKeys(pg); const s = await screen(pg).catch((e) => ({error: String(e.message).slice(0, 200)})); record(`k2-${label}`, {...s, info: i, rawKeys: keys, status: r && r.status()}); await shot(pg, `k2-${label}`).catch(() => {});
        const o = {status: r && r.status(), at: rel(pg.url()), ...i, rawKeys: keys.length ? keys : undefined};
        if (brief && fn === LANDING) { for (const x of ['main', 'side']) if (o[x]) o[x] = o[x].map((p) => `${p.cls} [${p.heads.join('; ')}]`); if (o.under && !o.under.length) delete o.under; delete o.abstractHtml; delete o.columns; if (o.galleys) o.galleys = o.galleys.map((g) => `${g.text} -> ${g.href}`); }
        return o;
    }
    const dates = (r) => ({status: r.status, dateLine: r.dateLine, heading: r.versionsHeading, versions: r.versions, label: r.labelLine, notices: (r.notices || []).map((n) => n.text), h1: r.h1, tab: r.tab});
    /** The article's address and its first version's, as a visitor. */
    async function both(k, label, opt) { return {current: dates(await read(pubPath(k), `${label}-current`, opt)), first: dates(await read(pubPath(k, `/version/${S.subs[k].pub}`), `${label}-first`, opt))}; }
    /** A link of the page pressed by a visitor: where it lands. */
    async function follow(address, find, label) { const p = guest.page; await p.goto(app.url(address)); await idle(p); const l = find(p); if (!(await l.count())) return 'no such link'; await l.first().click(); await p.waitForLoadState(); await idle(p); const s = await screen(p); record(`k2-${label}`, s); return `${rel(p.url())} | ${await p.title()}`; }

    try {
        if (on('parts')) await sect('parts', async (o) => {
            await as('mgr', 'a'); const root = isOPS ? '.obj_preprint_details' : '.obj_article_details';
            o.M = await read(pubPath('M'), 'pa-M', {brief: false}); o.Mfr = await read(pubPath('M', '', 'fr_CA'), 'pa-M-fr'); await as('rd', 'a', other.page); o.Mreader = await read(pubPath('M'), 'pa-M-reader', {pg: other.page}); if (isOJS) o.MN = await read(pubPath('MN'), 'pa-MN');
            o.K = await read(pubPath('K'), 'pa-K'); o.Kfr = await read(pubPath('K', '', 'fr_CA'), 'pa-K-fr');
            o.U = {db: db('U'), preview: await read(pubPath('U'), 'pa-U', {pg: page}), visitor: (await read(pubPath('U'), 'pa-U-visitor')).status};
            await loc(guest.page, 'landing page: breadcrumb', guest.page.locator('.cmp_breadcrumbs'));
            // F, filled on screen where the seed has no key, then published
            await as('mgr', 'k'); await openAt('F', 'Metadata', 'pa-F-md'); await rich('dataAvailability', 'Data on request.'); o.das = (await save('pa-F-md-saved')).notices; o.perm = (await openAt('F', PERM, 'pa-F-perm')).fields; o.license = (await field('licenseUrl', 'https://creativecommons.org/licenses/by/4.0', 'pa-F-perm-saved')).fields;
            if (isOJS) { const i = await openAt('F', 'Identifiers', 'pa-F-ids').catch((e) => ({error: String(e.message).slice(0, 300)})); o.identifiers = i.fields || i.error; const f = region('primary-items').locator('[name="pub-id::other::urn"]').first(); if (await f.count()) { const a = region('primary-items').getByRole('button', {name: /Assign/}).first(); if (await a.count()) { await a.click(); await page.waitForTimeout(600); } else if (await f.isEnabled()) await f.fill('urn:nbn:de:0000-k2'); o.urnSaved = (await save('pa-F-ids-saved')).fields; } }
            o.publish = await publish('F', 'pa-F', 1); o.F = await read(pubPath('F'), 'pa-F', {brief: false}); o.create = await create('F', 'pa-F2'); o.publish2 = await publish('F', 'pa-F2', 1); o.F2 = await read(pubPath('F'), 'pa-F2');
            // the page's own links, each pressed alone
            const crumb = (n) => (p) => p.locator('.cmp_breadcrumbs').getByRole('link', {name: n}); o.pressed = {home: await follow(pubPath('F'), crumb('Home'), 'pa-press-home')};
            if (isOJS) Object.assign(o.pressed, {archives: await follow(pubPath('F'), crumb('Archives'), 'pa-press-archives'), crumbIssue: await follow(pubPath('F'), crumb(/Vol\. 1/), 'pa-press-crumb-issue'), issue: await follow(pubPath('F'), (p) => p.locator(`${root} .item.issue`).getByRole('link', {name: /Vol\. 1/}), 'pa-press-issue'), issueCover: await follow(pubPath('M'), (p) => p.locator('.cover_image a'), 'pa-press-issue-cover')});
            for (const n of ['Science', 'Physics']) o.pressed[n] = await follow(pubPath('F'), (p) => p.locator(`${root} .entry_details`).getByRole('link', {name: isOPS && n === 'Physics' ? /> Physics/ : n, exact: true}), `pa-press-${n}`);
        });

        if (on('copy')) await sect('copy', async (o) => {
            const own = await ownServer(app); const A = own.app; const v = await launch(A); const api = await request.newContext({baseURL: A.baseURL, extraHTTPHeaders: {'X-Test-Key': app.testApiKey}, timeout: 90000}); const opt = {pg: v.page, a: A};
            try {
                const r = await api.post('/index.php/index/api/v1/_test/scenarios/submission', {data: {tag: `${S.t}Z`, context: 'publicknowledge', submitter: 'author.alex', title: `Z k2 ${S.t}`, abstract: 'Minimal abstract.', published: true, ...(isOJS ? {issue: {volume: 1, number: 2, year: 2014}} : {})}}); const z = await r.json(); o.seeded = {status: r.status(), id: z.submissionId, error: z.error};
                if (z.submissionId) o.Z = await read(`/index.php/publicknowledge/en/${view}/view/${z.submissionId}`, 'co-Z', opt);
                if (isOJS) {
                    const jid = lines(`select journal_id from journals where path='${ctx('F')}'`)[0]; const h = crypto.createHash('sha1').update(`pflStats-${jid}`).digest('hex'); const dir = path.join(outFile('own-cache.d'), h.slice(0, 2), h.slice(2, 4)); fs.mkdirSync(dir, {recursive: true});
                    const f = {pflReviewerCountClass: '2.5', pflDataAvailabilityPercentClass: '20', pflNumHaveFundersClass: '30', pflCompetingInterestsPercentClass: '40', pflNumAcceptedClass: '50', pflDaysToPublicationClass: '100'}; const str = (x) => `s:${Buffer.byteLength(x)}:"${x}";`;
                    fs.writeFileSync(path.join(dir, h), `${Math.floor(Date.now() / 1000) + 86400}a:${Object.keys(f).length}:{${Object.entries(f).map(([k, x]) => str(k) + str(x)).join('')}}`);
                    o.F = await read(pubPath('F'), 'co-F', opt); o.box = await v.page.locator('publication-facts-label').first().evaluate((e) => { const q = (e.shadowRoot || e).querySelector('.publication-facts-label') || e; return q.innerText.replace(/\s+/g, ' ').slice(0, 300); }).catch((e) => String(e.message).slice(0, 200));
                }
            } finally { await api.dispose(); await v.close(); own.close(); }
        });

        if (on('versions')) await sect('versions', async (o) => {
            await as('mgr', 'a'); await openAt('V', 'Metadata', 've-md'); o.typed = await keywords(['tide', 'current', 'alpha']); await save('ve-md-saved'); await openAt('V', 'Metadata', 've-md-again'); o.reopened = flat(await region('primary-items').locator('.pkpFormField').filter({has: page.locator('#metadata-keywords-control-en')}).innerText(), 300);
            await setDate('V', FIRST, 've-date'); o.publish1 = await publish('V', 've-p1', 1); o.one = await read(pubPath('V'), 've-one', {brief: false});
            const list = isOPS ? '/preprints' : null; if (list) o.lists = {archive: flat((await guest.page.goto(app.url(`/index.php/${ctx('V')}/en${list}`)), await idle(guest.page), record('k2-ve-archive', await screen(guest.page)), await guest.page.locator('main, .pkp_structure_main').first().innerText()), 1500)};
            // version 2: drafted, previewed, dated three ways
            o.create = await create('V', 've-v2'); const v2 = pubOf('V', 2); const draft = pubPath('V', `/version/${v2}`); const drafted = async (l) => { o[l] = {preview: dates(await read(draft, `ve-${l}-preview`, {pg: page})), ...(await both('V', `ve-${l}`)), db: db('V')}; };
            await drafted('undated'); await openAt('V', TA, 've-pv'); const popup = page.context().waitForEvent('page', {timeout: 8000}).catch(() => null); await right('Preview', 've-pressed-preview').catch((e) => { o.previewButton = String(e.message).slice(0, 200); }); const w = await popup; if (w) { await w.waitForLoadState(); o.pressedPreview = {url: rel(w.url()), ...dates(await w.evaluate(LANDING))}; await w.close(); } else { o.pressedPreview = {url: rel(page.url()), ...dates(await page.evaluate(LANDING))}; }
            o.latestFromPreview = await (async () => { await page.goto(app.url(draft)); await idle(page); const l = page.locator('.cmp_notification a').filter({hasText: /most recent version/}); if (!(await l.count())) return 'no such link'; await l.first().click(); await idle(page); return `${rel(page.url())} | ${(await page.evaluate(LANDING)).h1}`; })();
            for (const who of ['se', 'au', 'rd']) { await as(who, 'a', other.page); const r = await read(draft, `ve-undated-${who}`, {pg: other.page}); o[`draft:${who}`] = dates(r); if (who === 'rd') o['current:rd'] = dates(await read(pubPath('V'), 've-undated-current-rd', {pg: other.page})); }
            o.previewReaders = {}; const g2 = (await read(draft, 've-draft-galleys', {pg: page})).galleys; for (const g of g2 || []) { const h = g.split(' -> ')[1]; if (/^PDF/.test(g) || isOJS) o.previewReaders[g] = await read(h, `ve-draft-${g.slice(0, 3)}`, {pg: page, fn: READER}); }
            for (const [l, d] of [['earlier', '2023-01-10'], ['later', '2025-06-10']]) { o[`set:${l}`] = await setDate('V', d, `ve-${l}`); await drafted(l); }
            // a date typed and left unsaved through the side menu
            await openAt('V', ENTRY, 've-leave'); const n0 = asked.length; await field('datePublished', '2025-07-07'); const away = await press(TA, 've-leave-away'); const back = await press(ENTRY, 've-leave-back'); o.leave = {asked: asked.slice(n0), dialog: away.dialog && /unsaved|leave/i.test(away.dialog) ? away.dialog : null, back: back.fields, db: db('V')};
            // version 2 retitled, other keywords, another category, published
            await openAt('V', TA, 've-title'); await rich('title-control-en', `Vnew k2 ${S.t}`, true); await save('ve-title-saved'); await openAt('V', 'Metadata', 've-md2'); o.typed2 = await keywords(['two', 'second']); await save('ve-md2-saved');
            await openAt('V', ENTRY, 've-cat'); const cat = region('primary-items').locator('.pkpFormField').filter({hasText: 'Categories'}).last(); o.catField = flat(await cat.innerText(), 300);
            try { for (const [name, tick] of [['Arts', false], ['Physics', true]]) { const c = cat.getByRole('checkbox', {name: new RegExp(name)}).first(); if (await c.count()) await c.setChecked(tick, {force: true}); else { if (!tick) { await cat.locator('.pkpAutosuggest__selection button, .pkpBadge button').first().click(); } else { const b = cat.locator('input').first(); await b.click(); await b.pressSequentially(name); await page.waitForTimeout(900); await cat.getByRole('option', {name: new RegExp(name)}).first().click(); } } await page.waitForTimeout(300); } o.catSaved = (await save('ve-cat-saved')).notices; } catch (e) { o.catFailed = String(e.message).slice(0, 400); await snap('ve-cat-failed'); }
            o.publish2 = await publish('V', 've-p2', 1); const v1 = `/version/${S.subs.V.pub}`;
            for (const [l, lc] of [['en', 'en'], ['fr', 'fr_CA']]) { o[`current:${l}`] = await read(pubPath('V', '', lc), `ve-current-${l}`); o[`older:${l}`] = await read(pubPath('V', v1, lc), `ve-older-${l}`); }
            o.latest = await follow(pubPath('V', v1), (p) => p.locator('.cmp_notification a').filter({hasText: 'most recent version'}), 've-latest'); o.pressOlder = await follow(pubPath('V'), (p) => p.locator('.item.published .versions a'), 've-press-older'); o.pressCurrent = await follow(pubPath('V', v1), (p) => p.locator('.item.published .versions a'), 've-press-current');
            o.olderReaders = {}; for (const [l, lc] of [['en', 'en'], ['fr', 'fr_CA']]) { const r = await read(pubPath('V', v1, lc), `ve-older-galleys-${l}`); for (const g of r.galleys || []) { if (/^PDF/.test(g) || isOJS) o.olderReaders[`${l} ${g}`] = await read(g.split(' -> ')[1], `ve-older-${l}-${g.slice(0, 3)}`, {fn: READER}); } }
            await loc(guest.page, 'reader page: outdated notice', guest.page.locator('.galley_view_notice_message'));
        });

        if (on('dates')) await sect('dates', async (o) => {
            await as('mgr', 'a'); const today = () => new Date().toISOString().slice(0, 10); o.day = today();
            o.one = await both('X', 'da-one'); await create('X', 'da-v2'); o.publish2 = await publish('X', 'da-p2', 1); o.two = await both('X', 'da-two');
            await create('X', 'da-v3'); o.third = await both('X', 'da-third'); o.thirdDb = db('X');
            // the same rows, read where the day is another one
            o.zones = {}; for (const z of ['Pacific/Pago_Pago', 'Pacific/Kiritimati']) { const own = await ownServer(app, {config: [['general', 'time_zone', `"${z}"`]]}); const b = await launch(own.app); try { const l = `da-${z.split('/')[1]}`; o.zones[z] = {day: new Intl.DateTimeFormat('en-CA', {timeZone: z}).format(new Date()), ...(await both('X', l, {pg: b.page, a: own.app}))}; } finally { await b.close(); own.close(); } }
            o.publish3 = await publish('X', 'da-p3', 1); o.three = await both('X', 'da-three'); o.middle = dates(await read(pubPath('X', `/version/${pubOf('X', 2)}`), 'da-three-middle'));
            o.unpublish = await unpublish('X', 1, 'da-u1'); o.threeLessFirst = await both('X', 'da-less1'); o.middleLessFirst = dates(await read(pubPath('X', `/version/${pubOf('X', 2)}`), 'da-less1-middle'));
            await create('W', 'da-W2'); o.Wpublish = await publish('W', 'da-W2', 1); o.W = await both('W', 'da-W'); o.Wunpublish = await unpublish('W', 1, 'da-Wu'); o.Wafter = await both('W', 'da-W-after');
            if (isOJS) {
                await create('R', 'da-R2'); await setIssue('R', 3, 'da-R2-issue'); o.Rpublish = await publish('R', 'da-R2', 3); o.R = await both('R', 'da-R');
                await page.goto('about:blank'); await page.goto(app.url(`/index.php/${ctx('R')}/en/manageIssues#backIssues`)); await wait(1500); const visible = (l) => l.locator('visible=true').first();
                if (!(await page.locator('tr.gridRow:visible', {hasText: 'Vol. 1 No. 2 (2014)'}).count())) { await page.getByRole('tab', {name: 'Back Issues'}).click(); await wait(1200); }
                await visible(page.locator('tr.gridRow', {hasText: 'Vol. 1 No. 2 (2014)'}).locator('a.show_extras')).click(); await page.waitForTimeout(600); await visible(page.getByRole('link', {name: 'Edit', exact: true})).click(); await wait(1500); await snap('da-R-issue');
                if (!(await top().locator('tr.gridRow:visible', {hasText: 'R k2'}).count())) { await visible(top().getByRole('link', {name: 'Table of Contents'})).click(); await wait(1500); } const row = top().locator('tr.gridRow:visible', {hasText: `R k2 ${S.t}`}).first(); o.Rrow = flat(await row.innerText());
                await row.locator('a.show_extras').click(); await page.waitForTimeout(600); await snap('da-R-row'); await visible(top().locator('tr.row_controls').getByRole('link', {name: 'Remove', exact: true})).click(); await wait(1200); o.Rasked = (await snap('da-R-ask')).dialog; await visible(page.getByRole('dialog').last().getByRole('button', {name: /^(OK|Yes)$/})).click(); await wait(2000); await snap('da-R-removed'); o.Rdb = db('R'); o.Rafter = await both('R', 'da-R-after');
            }
        });

        if (on('doi')) await sect('doi', async (o) => {
            const cut = (r) => ({status: r.status, doi: r.doi, keywords: r.keywords, categories: r.categories, main: r.main, notices: (r.notices || []).map((n) => n.text)}); const pair = async (k, l) => ({current: cut(await read(pubPath(k), `do-${l}-current`)), first: cut(await read(pubPath(k, `/version/${S.subs[k].pub}`), `do-${l}-first`)), db: lines(`select p.version, coalesce(d.doi,'-') from publications p left join dois d on d.doi_id=p.doi_id where p.submission_id=${S.subs[k].id} order by 1`)});
            await as('mgr', 'k'); o.DV1 = await pair('DV', 'DV1'); await create('DV', 'do-DV'); o.DVpublish = await publish('DV', 'do-DV', 3); o.DV = await pair('DV', 'DV');
            await as('mgr', 'n'); o.DN1 = await pair('DN', 'DN1'); await page.goto(app.url(`/index.php/${S.t}n/en/management/settings/distribution#dois`)); await wait(1500); if (!(await page.locator('select[name="doiCreationTime"]:visible').count())) { await page.getByRole('tab', {name: 'DOIs', exact: true}).first().click(); await wait(800); }
            const sel = page.locator('select[name="doiCreationTime"]').first(); o.choices = await sel.locator('option').allInnerTexts(); await sel.selectOption({label: 'Upon publication'}).catch(async () => { const v = await sel.locator('option').evaluateAll((os) => os.find((x) => /publication|posted|posting/i.test(x.textContent)).value); await sel.selectOption(v); });
            await page.locator('form').filter({has: sel}).getByRole('button', {name: 'Save', exact: true}).click(); await wait(1500); await snap('do-DN-setting'); await create('DN', 'do-DN'); o.DNpublish = await publish('DN', 'do-DN', 3); o.DN = await pair('DN', 'DN');
            const side = (r) => ({side: r.side, license: r.license}); o.noTerms = side(await read(pubPath('DN'), 'do-DN-noterms')); await page.goto('about:blank'); await page.goto(app.url(`/index.php/${S.t}n/en/management/settings/distribution#license`)); await wait(1500); const t = page.locator('iframe[id*="licenseTerms"]').first(); if (!(await t.isVisible().catch(() => false))) { await page.getByRole('tab', {name: 'License', exact: true}).first().click(); await wait(800); }
            await page.frameLocator('iframe[id*="licenseTerms"]').first().locator('body').click(); await page.keyboard.type('Terms of the K2 journal.'); await page.locator('form').filter({has: t}).getByRole('button', {name: 'Save', exact: true}).click(); await wait(1500); await snap('do-DN-terms-saved'); o.terms = side(await read(pubPath('DN'), 'do-DN-terms'));
        });

        if (on('lang')) await sect('lang', async (o) => {
            const own = await ownServer(app); const A = own.app; const b = await launch(A); const v = await launch(A); const p = b.page; listen(p, 'own'); const settle = async (ms = 700) => { await idle(p); await p.waitForTimeout(ms); await idle(p); };
            const grid = async (address, label) => { await p.goto('about:blank'); await p.goto(A.url(address)); await settle(); await p.locator('#setup-button').first().click().catch(() => {}); await settle(300); await p.locator('#languages-button').locator('visible=true').first().click().catch(() => {}); await p.locator('#languageGridContainer tr.gridRow').first().waitFor({timeout: 30000}); await settle(500); const s = await screen(p); record(`k2-${label}`, s); await shot(p, `k2-${label}`); return (await p.locator('#languageGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x)); };
            try {
                await signIn(p, 'admin'); o.before = await grid('/index.php/index/en/admin/settings', 'la-site'); await p.locator('#languageGridContainer a').filter({hasText: 'Install Locale'}).first().click(); const f = p.locator('form#installLanguageForm'); await f.waitFor(); await settle(); o.window = flat(await f.innerText(), 3000);
                for (const l of ['ar', 'ja', 'es_MX']) { const box = f.locator(`input[type=checkbox][value="${l}"]`); if (await box.count()) await box.check(); } // one the fleet's site has already is not offered
                record('k2-la-window', await screen(p)); const done = p.waitForResponse((r) => /install-locale|InstallLocale/.test(r.url()) && r.request().method() === 'POST', {timeout: 300000}); await f.getByRole('button', {name: 'Save', exact: true}).click(); o.install = (await done).status(); await settle(1500);
                o.site = await grid('/index.php/index/en/admin/settings', 'la-site-after'); o.siteSays = flat((await p.locator('#languageGridContainer').locator('xpath=ancestor::*[@role="tabpanel"][1]').innerText()), 900);
                await signIn(p, `${S.t}amgr`, {contextPath: `${S.t}a`}); o.journal = await grid(`/index.php/${S.t}a/en/management/settings/website`, 'la-journal'); o.ticked = {};
                for (const l of ['ar', 'ja', 'es_MX']) { const box = p.locator(`#languageGridContainer input[id^="select-cell-${l}-uiLocale"]`).first(); const r = p.waitForResponse((x) => /saveLanguageSetting|save-language-setting/.test(x.url()), {timeout: 20000}).catch(() => null); await box.click(); const x = await r; await settle(1500); o.ticked[l] = {status: x && x.status(), checked: await p.locator(`#languageGridContainer input[id^="select-cell-${l}-uiLocale"]`).first().isChecked()}; }
                o.journalAfter = await grid(`/index.php/${S.t}a/en/management/settings/website`, 'la-journal-after');
                const opt = {pg: v.page, a: A}; const v1 = `/version/${S.subs.V.pub}`;
                for (const l of ['ar', 'ja', 'es_MX', 'en']) {
                    const x = o[l] = {}; x.M = await read(pubPath('M', '', l), `la-${l}-M`, opt); x.current = await read(pubPath('V', '', l), `la-${l}-current`, {...opt, brief: false}); x.older = await read(pubPath('V', v1, l), `la-${l}-older`, opt); if (l !== 'ar' && l !== 'en') continue; x.readers = {};
                    for (const [w, r] of [['current', x.current.galleys.map((g) => `${g.text} -> ${g.href}`)], ['older', x.older.galleys]]) for (const g of r) if (/^PDF/.test(g) || isOJS) { const n = `${w} ${g.slice(0, 4).trim()}`; x.readers[n] = await read(g.split(' -> ')[1], `la-${l}-${n.replace(' ', '-')}`, {...opt, fn: READER}); const fr = v.page.frames().find((q) => /viewer\.html/.test(q.url())); if (fr) x.readers[n].viewer = await fr.evaluate(() => { const at = (i) => { const e = document.getElementById(i); return e && Math.round(e.getBoundingClientRect().x); }; return {dir: document.documentElement.dir, lang: document.documentElement.lang, left: at('toolbarViewerLeft'), middle: at('toolbarViewerMiddle'), right: at('toolbarViewerRight')}; }).catch((e) => String(e.message).slice(0, 120)); }
                }
            } finally { await b.close(); await v.close(); own.close(); }
        });

        if (on('spanish')) await sect('spanish', async (o) => {
            const own = process.env.SPANISH_ON === 'copy' ? await ownServer(app) : null; const A = own ? own.app : app; const b = await launch(A); const v = await launch(A); const p = b.page; listen(p, 'spanish'); await p.route(/plugin-gallery-grid/, (x) => x.abort()); /* waits a minute on the dead proxy on every settings page; the site is held exclusively */ const wait = async (ms = 700) => { const q = () => p.waitForFunction(() => !window.jQuery || window.jQuery.active === 0, null, {timeout: 15000}).catch(() => {}); await q(); await p.waitForTimeout(ms); await q(); }; /* idle() costs ten seconds a call on these pages, whose traffic never rests */ const lines = (q) => String(sql(A, q)).split('\n'); o.on = own ? 'copy' : 'fleet'; const t0 = Date.now(); const table = isOJS ? 'journal' : 'server'; const SITE = '/index.php/index/en/admin/settings';
            const state = () => ({site: lines('select installed_locales, supported_locales, primary_locale from site')[0], contexts: lines(`select md5(string_agg(${table}_id || setting_name || coalesce(setting_value, ''), '|' order by ${table}_id, setting_name)) from ${table}_settings where setting_name in ('supportedLocales', 'supportedFormLocales', 'supportedSubmissionLocales', 'supportedSubmissionMetadataLocales', 'supportedAddedSubmissionLocales', 'supportedDefaultSubmissionLocale') and ${table}_id <> (select ${table}_id from ${table}s where path='${S.t}a')`)[0],
                own: lines(`select setting_name, setting_value from ${table}_settings where setting_name in ('supportedLocales', 'supportedFormLocales') and ${table}_id = (select ${table}_id from ${table}s where path='${S.t}a') order by 1`), mails: lines("select count(*) from email_templates_default_data where locale='es'")[0]});
            const grid = async (address, label) => {
                await p.goto('about:blank'); await p.goto(A.url(address)); await wait(); await p.locator('#setup-button').first().click({timeout: 5000}).catch(() => {}); await wait(300); await p.locator('#languages-button').locator('visible=true').first().click({timeout: 5000}).catch(() => {});
                await p.locator('#languageGridContainer tr.gridRow').first().waitFor({timeout: 30000}); await wait(500); if (label) { record(`k2-${label}`, await screen(p)); await shot(p, `k2-${label}`); } return {rows: (await p.locator('#languageGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x)), says: flat(await p.locator('#languageGridContainer').locator('xpath=ancestor::*[@role="tabpanel"][1]').innerText(), 900)};
            };
            const row = () => p.locator('#languageGridContainer tr.gridRow').filter({hasText: /Spanish\/español(?!.*es_MX)/});
            try {
            o.before = state(); if (/"es"/.test(o.before.site)) throw new Error('Spanish is on this site already: nothing installed, nothing removed');
            await signIn(p, 'admin'); o.siteBefore = await grid(SITE, 'es-site-before'); let installed = false;
            try {
                await p.locator('#languageGridContainer a').filter({hasText: 'Install Locale'}).first().click(); const f = p.locator('form#installLanguageForm'); await f.waitFor(); await wait(); await f.locator('input[type=checkbox][value="es"]').check();
                const done = p.waitForResponse((r) => /install-locale|InstallLocale/.test(r.url()) && r.request().method() === 'POST', {timeout: 120000}); installed = true; await f.getByRole('button', {name: 'Save', exact: true}).click(); o.install = (await done).status(); await wait(1200);
                o.site = await grid(SITE, 'es-site-after'); await signIn(p, `${S.t}amgr`, {contextPath: `${S.t}a`}); const set = `/index.php/${S.t}a/en/management/settings/website`; o.context = await grid(set);
                const box = p.locator('#languageGridContainer input[id^="select-cell-es-uiLocale"]').first(); const saved = p.waitForResponse((x) => /saveLanguageSetting|save-language-setting/.test(x.url()), {timeout: 20000}); await box.click(); o.ticked = {status: (await saved).status()}; await wait(1200); o.ticked.checked = await p.locator('#languageGridContainer input[id^="select-cell-es-uiLocale"]').first().isChecked(); o.contextAfter = await grid(set, 'es-context-after');
                for (const l of ['es', 'fr_CA', 'en']) o[l] = await read(pubPath('K', '', l), `es-K-${l}`, {pg: v.page, a: A});
            } finally {
                if (installed) {
                    for (let n = 1; n <= 3 && /"es"/.test(state().site); n++) try {
                        await signIn(p, 'admin'); await grid(SITE); await row().locator('a.show_extras').click(); await wait(400); await p.locator('#languageGridContainer a:visible').filter({hasText: /^\s*Remove\s*$/}).first().click(); await wait(600); const d = p.getByRole('dialog').last(); o.removeAsks = flat(await d.innerText(), 300);
                        await d.getByRole('button', {name: 'OK', exact: true}).click(); await wait(1500);
                    } catch (e) { (o.removeTries = o.removeTries || []).push(flat(e.message, 300)); }
                    o.siteRemoved = await grid(SITE, 'es-site-removed'); o.after = state(); o.gone = {site: o.after.site === o.before.site, otherContexts: o.after.contexts === o.before.contexts, own: o.after.own.every((x) => !/"es"/.test(x)), mails: o.after.mails === o.before.mails, listed: o.siteRemoved.rows.some((x) => /Spanish/.test(x))};
                    await signIn(p, `${S.t}amgr`, {contextPath: `${S.t}a`}); o.contextRemoved = await grid(`/index.php/${S.t}a/en/management/settings/website`); const x = await v.page.goto(A.url(pubPath('K', '', 'es'))); o.pageRemoved = {status: x.status(), at: rel(v.page.url())}; console.log(`[k2] Spanish removed ${JSON.stringify(o.gone)}`);
                }
                o.seconds = Math.round((Date.now() - t0) / 1000);
            }
            } finally { await b.close(); await v.close(); if (own) own.close(); }
        });
    } finally {
        record('k2-facts', {...facts, [`bad:${PARTS.join('+')}`]: bad, [`asked:${PARTS.join('+')}`]: asked}, {merge: true});
        await other.close(); await guest.close(); await close();
    }
});
