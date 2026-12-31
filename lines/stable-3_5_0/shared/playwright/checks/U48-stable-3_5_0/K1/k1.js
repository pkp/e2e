// U48 on stable-3_5_0, claim check K1: what the generated JATS XML holds, version by version (Rules 1, 2 to 2e, A6, A7, A29), where
// the XML goes (Rule 6), the "JATS Template Plugin" and its links (Settings 1), "Publisher Location" (Settings 3).
// No assertions: every screen is recorded with screen() (+ PNG), each part's facts go to facts-<part>-<run>-<app>.json and each XML
// read to xml-<name>-<run>-<app>.xml. Read the FAIL entries of the facts, not the exit code.
//
// Every part seeds its own scratch journal, but `reader`, which reads the articles `body` of the same PROBE_RUN left
// (state-body-<run>-ojs.json) on the kit's ownServer(). kestrel.html (beside this file) is the galley file the parts upload.
//   PART=content|pages|dates|issuedate|body|reader|goes|journals   on OJS;   PART=ctrl   on OMP and OPS (the absence controls)
//   content   the rich article: journal data, title markup, contributors, license variants, the interface in French
//   pages     every "Pages" value; an en dash and a hyphen published; the article page's tags; the OAI record
//   dates     pub-date with no issue, an unpublished one (dated and not), a published one, "Date Published", scheduled, a new version
//   issuedate pub-date after a "Date Published" typed in an unpublished issue's own window, and after "Unpublish Issue"
//   body      <body> by galley; version 1 and version 2 before and after publishing version 2
//   goes      the article page, OAI-PMH, the production-ready file links per role and by API key, the plugin off
//   journals  the defaults on a seeded journal and one made on "Create Journal"; "Publisher Location" empty, filled, plugin off
// Run from the repo root, twice (PROBE_RUN=s1, then s2), in the background, one part a call or through bin/par.sh:
//   PART=content PROBE_RUN=s1 PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U48-stable-3_5_0 PROBE_AGENT=ccK1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U48-stable-3_5_0/K1/k1.js
'use strict';
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql, serverLog, ownServer, switchLanguage} = require('../../../probe');

const LINE = path.resolve(__dirname, '../../../../..');
const PARTS = (process.env.PART || 'content').split(',');
const RUN = process.env.PROBE_RUN || 's0';
const T = 30_000;
const T0 = Date.now();
const EN = '\u2013';
const FR = 'French (Canada)';
const HTML2 = path.join(__dirname, 'kestrel.html');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const cut = (x, re, n = 900) => (String(x || '').match(re) || []).map((y) => flat(y, n));
const el = (x, name, n) => cut(x, new RegExp(`<${name}\\b(?:[^>]*/>|[^>]*>[\\s\\S]*?</${name}>)`, 'g'), n);
const bodyOf = (x) => { const m = String(x || '').match(/<body\b[^>]*\/>|<body\b[^>]*>[\s\S]*?<\/body>/); return m ? m[0].slice(0, 1500) : 'no <body>'; };
const pagesOf = (x) => cut(x, /<(fpage|lpage|page-range|elocation-id)\b[^>]*>[^<]*<\/\1>|<page-count\b[^>]*>/g);
const dateOf = (x) => el(x, 'pub-date');

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs';
    const po = (f) => require(path.join(LINE, 'shared/playwright/pages', f));
    const {WorkflowPage} = po('WorkflowPage.js');
    const {WebsitePluginsPage} = po('PluginsPages.js');
    const ojs = (f) => require(path.join(LINE, 'apps/ojs/playwright/pages', f));

    for (const part of PARTS) {
        if (isOJS === (part === 'ctrl')) { console.log(`[k1 ${app.name}] part ${part} is not this app's`); continue; }
        const facts = {part, failed: {}};
        const log = (...a) => console.log(`[k1 ${app.name} ${part} ${RUN} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
        const fact = (k, v) => { facts[k] = v; record(`facts-${part}`, facts); log(k, JSON.stringify(v).slice(0, 700)); return v; };
        const slog = serverLog(app); const from = slog.mark();
        const paths = [];
        let page; let n = 0; let asked = [];
        const open1 = async (a = app, o = {}) => {
            const b = await launch(a, o);
            b.page.on('dialog', (d) => { asked.push(`${d.type()}: ${flat(d.message(), 200)}`); d.accept().catch(() => {}); });
            return b;
        };
        const snap = async (name, {p = page, png = true, extra = {}} = {}) => {
            const label = `${part}-${String(++n).padStart(2, '0')}-${name}`;
            const s = await screen(p).catch((e) => ({error: flat(e.message, 200)}));
            record(label, {...s, ...extra}); if (png) await shot(p, label).catch(() => {});
            return {...s, label};
        };
        const step = async (name, fn) => {
            try { const v = await fn(); return v === undefined ? v : fact(name, v); } catch (e) {
                facts.failed[name] = flat(e.stack, 700); record(`facts-${part}`, facts); log(`FAILED ${name}:`, flat(e.message, 400));
                await snap(`died-${name}`.replace(/\W+/g, '-')).catch(() => {}); return null;
            }
        };

        // ---- seeding
        const journal = async (key, extra = {}, users = [['mg', 'manager'], ['au', 'author']]) => {
            const t = tag(`u48ck1${key}`); const {context, ...rest} = extra;
            const r = await app.api.createContext({tag: t, context: {name: `K1 ${key} ${t}`, acronym: 'KONE', contactName: 'K1 Contact', contactEmail: `${t}c@mail.test`, ...(context || {})},
                users: users.map(([k, role, more = {}]) => ({username: `${t}${k}`, roles: [role], givenName: `Given${k}`, familyName: `Family${k}`, ...more})), ...rest});
            const C = {path: r.path || t, id: r.contextId, t, u: Object.fromEntries(users.map(([k]) => [k, `${t}${k}`])), i: {}}; paths.push(C.path);
            return C;
        };
        const PROD = {decisions: ['skipExternalReview', 'sendToProduction']};
        const add = async (C, key, spec = {}) => {
            const r = await app.api.createSubmission({tag: `${C.t}${key.toLowerCase()}`.slice(0, 32), context: C.path, submitter: C.u.au, title: `K1 article ${key}`, abstract: `Seeded abstract of ${key}.`, ...(spec.published ? {} : PROD), ...spec});
            C.i[key] = {id: r.submissionId, pub: r.publicationId, key}; return C.i[key];
        };
        const issue = (volume, year = 2026) => ({volume, number: 1, year});
        const ISSUE = (volume, year = 2026) => `Vol. ${volume} No. 1 (${year})`;
        const as = async (u, C, p = page) => { await signIn(p, u, {contextPath: C.path}); await idle(p); };

        // ---- the workflow
        const Screen = isOJS ? ojs('PublicationMetadataPages.js').PublicationScreen : null;
        const frame = (C, p = page) => (isOJS ? new Screen(p, C.path) : new WorkflowPage(p, C.path, app.name === 'ops' ? {labels: {publicationGroup: 'Preprint', publicationHeading: 'Preprint'}} : {}));
        const openPage = async (C, it, label, p = page) => { const w = frame(C, p); await w.gotoEditorial(it.id); await w.selectPage(label); await idle(p); await sleep(400); return w; };
        // read the "JATS XML" page being shown (or, with `open`, opened afresh on the article): the XML its own GET brought, what it draws, its buttons
        const isJats = (r) => /\/publications\/\d+\/jats(\?|$)/.test(r.url()) && r.request().method() === 'GET';
        const readJats = async (name, C, it, {act, p = page, xmlOnly = false, png = true, entry = 'JATS XML'} = {}) => {
            const got = p.waitForResponse(isJats, {timeout: T}).catch(() => null);
            if (act) await act(); else { const w = frame(C, p); await w.gotoEditorial(it.id); await w.revealPublicationEntry(entry); await w.menuLink(entry).first().click(); }
            const r = await got; const json = r ? await r.json().catch(() => null) : null;
            const panel = p.locator('.jatsPanel').first();
            await panel.locator('.filePanel__ready').waitFor({state: 'visible', timeout: T}); await idle(p); await sleep(300);
            const xml = json ? json.jatsContent : ''; fs.writeFileSync(outFile(`xml-${name}.xml`), xml || '');
            const shown = await panel.locator('.filePanel__fileContent').innerText();
            const s = await snap(`jats-${name}`, {p, png});
            const o = {snap: s.label, status: r && r.status(), generated: json && json.isDefaultContent, error: json && json.loadingContentError,
                drawnAsSent: String(shown).replace(/\s+/g, '') === String(xml).replace(/\s+/g, ''),
                line: flat(await panel.locator('.filePanel__defaultContentFooter, .filePanel__fileContentFooter').first().innerText().catch(() => null), 200),
                buttons: (await panel.getByRole('button').allInnerTexts()).map((x) => flat(x)), boxes: await panel.locator('input:not([type="file"]), select, textarea').count(),
                heading: flat(await p.locator('.pkp-modal-scroll-container h2').first().innerText().catch(() => null)), parse: await p.evaluate((x) => { const d = new DOMParser().parseFromString(x, 'application/xml').querySelector('parsererror'); return d ? d.textContent.slice(0, 200) : 'well-formed'; }, xml)};
            return xmlOnly ? xml : {...o, xml};
        };
        const brief = ({xml, ...o}) => o;
        const download = async () => { const got = page.waitForEvent('download', {timeout: T}); await page.locator('.jatsPanel').getByRole('button', {name: 'Download', exact: true}).click(); const d = await got; return {name: d.suggestedFilename(), text: fs.readFileSync(await d.path(), 'utf8')}; };
        const saveForm = async (w) => { const saved = page.waitForResponse((r) => /\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T}); await w.formSave().click(); const r = await saved; await idle(page); await sleep(300); return r.status(); };
        const publicPage = async (name, C, it, fn) => { const v = await open1(); try { const r = await v.page.goto(app.url(`/index.php/${C.path}/en/article/view/${it.id}`)); await idle(v.page); const s = await snap(name, {p: v.page}); return await fn(v.page, r, s); } finally { await v.close(); } };
        const metas = (p, re) => p.locator('meta[name]').evaluateAll((els, src) => els.filter((e) => new RegExp(src).test(e.name)).map((e) => `${e.name}=${e.content}`), re);
        const publishNew = async (w, label = 'Schedule For Publication', confirm = 'Publish') => { await w.pressPublishDirect(label); await idle(page); await w.confirmPublishing(confirm); await idle(page); await sleep(500); };

        // ---- OAI-PMH, as a harvester without a session
        const repo = isOJS ? (fs.readFileSync(app.configFile, 'utf8').match(/^repository_id\s*=\s*"?([^"\n]+?)"?\s*$/m) || [])[1] : null;
        const oai = async (name, C, it) => {
            const {request} = require('@playwright/test'); const rc = await request.newContext();
            try { const r = await rc.get(app.url(`/index.php/${C.path}/oai?verb=GetRecord&metadataPrefix=jats&identifier=${encodeURIComponent(`oai:${repo}:article/${it.id}`)}`)); const x = await r.text(); fs.writeFileSync(outFile(`oai-${name}.xml`), x);
                return {status: r.status(), error: (x.match(/<error[\s\S]*?<\/error>/) || [])[0] || null, title: el(x, 'article-title', 200).slice(0, 1), body: /<article\b/.test(x) ? flat(bodyOf(x), 300) : null, pages: pagesOf(x), files: cut(x, /production-ready-file-url/g).length}; } finally { await rc.dispose(); }
        };

        const P = {};
        // ============================================================ content: Rule 1, Rule 2's lists, 2d, 2e
        P.content = async () => {
            const ROR = {ror: 'https://ror.org/03rmrcq20', name: 'Osprey Research Institute', country: 'Iceland'};
            const {stubRegistryRecords, registryRecord, ContributorsPanel} = ojs('ContributorPages.js');
            await app.api.setSite({rors: [registryRecord(ROR)]});
            const both = ['en', 'fr_CA'];
            const C = await journal('a', {context: {name: {en: 'K1 Journal of Tides', fr_CA: 'K1 Revue des marées'}, supportedLocales: both, supportedSubmissionLocales: both, supportedFormLocales: both, country: 'IS'},
                publisherInstitution: 'Kestrel Press', onlineIssn: '0378-5955', printIssn: '1050-124X', enableDois: true, doiPrefix: '10.5555', enabledDoiTypes: ['publication'], doiCreationTime: 'copyediting',
                plugins: {creditplugin: {enabled: true}}, issues: [{volume: 7, number: 3, year: 2026, published: true}]},
            [['mg', 'manager'], ['au', 'author', {givenName: 'Ada', familyName: 'Alder', affiliation: 'Kestrel University'}], ['a2', 'author', {givenName: 'Eva', familyName: 'Elm'}]]);
            const R = await add(C, 'R', {title: {en: 'Seeded title', fr_CA: 'Titre français'}, abstract: '<p>The abstract sentence K1ABS.</p>', keywords: {en: ['tides', 'salt & light'], fr_CA: ['marées']}, copyrightHolder: 'Kestrel Holder', copyrightYear: 2025,
                author: {orcid: 'https://orcid.org/0000-0002-1825-0097', orcidIsVerified: true}, files: [{file: 'article.pdf', list: 'productionReady'}, {file: 'notes.md', list: 'productionReady'}, {file: 'article.docx'}],
                citationsRaw: ['Alpha, A. (2020). A web page. https://example.org/page', 'Bravo, B. (2021). Salt & light. Journal, 2(1), 3-4. https://doi.org/10.1234/bravo']});
            const L = await add(C, 'L', {}); const E = await add(C, 'E', {submitter: C.u.a2}); const Q = await add(C, 'Q', {locale: 'fr_CA', title: {fr_CA: 'Les marées de Q', en: 'The tides of Q'}, abstract: {fr_CA: '<p>Résumé Q.</p>'}});
            fact('seed', C);
            page = (await open1()).page; await as(C.u.mg, C);
            await step('plain', async () => { const j = await readJats('L-plain', C, L); return {...brief(j), back: el(j.xml, 'back'), refList: el(j.xml, 'ref-list'), body: bodyOf(j.xml), permissions: el(j.xml, 'permissions'), corresp: el(j.xml, 'contrib'), subtitle: el(j.xml, 'subtitle'), keywords: el(j.xml, 'kwd-group'), custom: el(j.xml, 'custom-meta-group')}; });
            await step('masthead', async () => {
                await page.goto(app.url(`/index.php/${C.path}/management/settings/context`)); await idle(page);
                const f = page.locator('form').filter({has: page.locator('[id="masthead-publisherUrl-control"]')}).first(); await f.waitFor({timeout: T}); await sleep(800);
                await f.locator('[id="masthead-abbreviation-control-en"]').fill('K1 J. Tides');
                await f.locator('.pkpFormLocales button').filter({hasText: 'French'}).first().click(); await f.locator('[id="masthead-abbreviation-control-fr_CA"]').fill('K1 R. marées');
                await f.locator('[id="masthead-publisherUrl-control"]').fill('https://kestrel.example.org'); await snap('masthead');
                const w = page.waitForResponse((r) => /\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); return (await w).status();
            });
            await step('issueTitle', async () => {
                const {IssuesScreen} = ojs('PublishSchedulePages.js'); const {window} = await new IssuesScreen(page, C.path).openUrlPathBox('Vol. 7 No. 3 (2026)');
                const f = window.locator('form#issueForm'); await f.locator('input[name="title[en]"]').fill('K1ISSUETITLE'); await f.locator('input[name="showTitle"]').check(); await snap('issue-title');
                const w = page.waitForResponse((r) => r.request().method() === 'POST' && /update-issue/.test(r.url()), {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await idle(page); return {status: r.status(), stored: sql(app, `select locale, setting_value from issue_settings s join issues i using (issue_id) where i.journal_id=${C.id} and setting_name='title'`)};
            });
            // the title: every button of "Formatting" on a word of its own, and a tag typed as text
            await step('title', async () => {
                const o = {}; const w = await openPage(C, R, 'Title & Abstract'); const id = 'titleAbstract-title-control-en';
                const text = 'bolds italics lined supers subs salt & light <i>species names</i>'; await w.typeInto('title', text);
                const body = page.frameLocator(`[id="${id}_ifr"]`).locator('body');
                for (const [word, button] of [['bolds', 'Bold'], ['italics', 'Italic'], ['lined', 'Underline'], ['supers', 'Superscript'], ['subs', 'Subscript']]) {
                    await page.locator('[id="titleAbstract-subtitle-control-en_ifr"]').contentFrame().locator('body').click(); await body.click(); await body.press('ControlOrMeta+Home');
                    for (let i = 0; i < text.indexOf(word); i++) await body.press('ArrowRight'); for (let i = 0; i < word.length; i++) await body.press('Shift+ArrowRight');
                    await page.getByRole('button', {name: 'Formatting'}).filter({visible: true}).click(); const menu = page.locator('.tox-toolbar__overflow'); await menu.waitFor({timeout: T});
                    o.menu = await menu.getByRole('button').evaluateAll((e) => e.map((b) => b.getAttribute('aria-label') || b.innerText)); await menu.getByRole('button', {name: button, exact: true}).click(); await sleep(250);
                }
                await w.typeInto('subtitle', 'A subtitle in English'); await w.openColumn(FR, 'fr_CA'); await w.typeInto('subtitle', 'Un sous-titre français', 'fr_CA');
                o.editor = await page.evaluate((i) => window.tinymce.get(i).getContent(), id); await snap('title-typed'); o.save = await saveForm(w); o.stored = sql(app, `select locale, setting_value from publication_settings where publication_id=${R.pub} and setting_name='title'`).split('\n'); return o;
            });
            // the contributors
            await step('contributors', async () => {
                const o = {}; await stubRegistryRecords(page, [ROR]); const c = new ContributorsPanel(page); await openPage(C, R, 'Contributors'); o.submitter = flat(await c.row('Alder').innerText());
                const bio = async (d, html) => { const idb = await d.locator('textarea[id*="biography-control-en"]').first().getAttribute('id'); await page.waitForFunction((i) => window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized, idb, {timeout: T}); const b = page.frameLocator(`[id="${idb}_ifr"]`).locator('body'); await b.click(); await b.press('ControlOrMeta+a'); await b.press('Delete'); await b.pressSequentially(html); await sleep(300); };
                const credit = async (d, name) => { const boxes = c.creditRoleBoxes(d, name); if (await boxes.count()) { await boxes.first().check(); return true; } return flat(await d.innerText(), 800); };
                let d = await c.openEdit('Alder'); await idle(page); await sleep(800); o.affiliationsAtFirst = (await c.affiliationEntries(d).allInnerTexts()).map((x) => flat(x)); if (!o.affiliationsAtFirst.join().includes('Kestrel')) { await c.addTypedInstitution(d, 'Kestrel University'); o.typedAffiliation = true; }
                await c.fillPerson(d, {country: 'Iceland'}); await c.fillUrl(d, 'https://ada.example.org'); await bio(d, 'Müller studied in Zürich.'); o.credit = await credit(d, 'Conceptualization'); await snap('contributor-ada'); await c.saveContributor(d);
                const more = async (given, family, extra) => { d = await c.openAdd(); await idle(page); await sleep(800); await c.fillPerson(d, {given, family, email: `${given.toLowerCase()}@mail.test`, country: 'Iceland'}); const radio = d.getByRole('radio', {name: 'Author', exact: true}); if (await radio.count()) await radio.check(); await extra(d); await snap(`contributor-${given}`); await c.saveContributor(d); };
                await step('contributor Bertil', () => more('Bertil', 'Birch', async (x) => { await c.addTypedInstitution(x, 'Kestrel University'); }));
                await step('contributor Cora', () => more('Cora', 'Cedar', async (x) => { const s = await c.searchRegistry(x, 'Osprey', ROR.ror); await s.click(); await c.addPickedRegistryEntry(x); await sleep(500); await c.fillPerson(x, {preferred: 'C. C. Cedar'}); }));
                await step('contributor Dan', () => more('Dan', 'Dogwood', async (x) => { await c.fillUrl(x, 'https://dan.example.org'); }));
                await idle(page); o.list = (await c.rows().allInnerTexts()).map((x) => flat(x)); await snap('contributors');
                d = await c.openEdit('Alder'); await idle(page); await sleep(800); o.biographyInForm = await page.evaluate(() => (window.tinymce.get() || []).filter((e) => /biography/.test(e.id)).map((e) => e.getContent())); await c.closePanel(d).catch((e) => { o.close = flat(e.message, 100); }); return o;
            });
            // a first contributor with a homepage and no affiliation; an article in French read in English
            await step('homepageAlone', async () => { const at = slog.mark(); const c = new ContributorsPanel(page); await openPage(C, E, 'Contributors'); const d = await c.openEdit('Elm'); await idle(page); await sleep(800); await c.fillPerson(d, {country: 'Iceland'}); await c.fillUrl(d, 'https://eva.example.org'); await c.saveContributor(d); const j = await readJats('E', C, E); return {...brief(j), contrib: el(j.xml, 'contrib', 1500), affs: el(j.xml, 'aff'), log: slog.since(at, {only: `/${C.path}/`}).map((l) => flat(l, 260))}; });
            await step('frenchArticle', async () => { const j = await readJats('Q', C, Q); return {...brief(j), article: cut(j.xml, /<article [^>]*>/g), titleGroup: el(j.xml, 'title-group', 2500)}; });
            // the DOI, before the read, where the workflow shows it
            fact('doi', sql(app, `select d.doi from publications p join dois d on d.doi_id=p.doi_id where p.publication_id=${R.pub}`));
            const lists = (x) => ({journalMeta: el(x, 'journal-meta', 2500), articleId: el(x, 'article-id'), section: el(x, 'article-categories'), titleGroup: el(x, 'title-group', 2500), contribs: el(x, 'contrib', 2500), affs: el(x, 'aff'), pubDate: dateOf(x), history: el(x, 'pub-history'), permissions: el(x, 'permissions', 2500), self: cut(x, /<self-uri\b[^>]*>/g), keywords: el(x, 'kwd-group'), custom: el(x, 'custom-meta-group', 2500), back: el(x, 'back', 2500), pages: pagesOf(x), body: bodyOf(x)});
            const lacks = (x, doi) => Object.fromEntries([['abstract', /K1ABS|<abstract/], ['doi', new RegExp(`${String(doi).replace(/[/.]/g, '\\$&')}|pub-id-type="doi"`)], ['volume', /<volume|<issue\b/], ['issueTitle', /K1ISSUETITLE|<issue-title/], ['version', /article-version|<version/], ['credit', /credit|Conceptualization|<role/i]].map(([k, re]) => [k, re.test(x) ? flat(String(x).slice(Math.max(0, x.search(re) - 60), x.search(re) + 120)) : false]));
            await step('rich', async () => { const j = await readJats('R', C, R); const d = await download(); return {...brief(j), ...lists(j.xml), carries: lacks(j.xml, facts.doi), download: {name: d.name, sameAsPage: d.text === j.xml}, order: cut(j.xml, /<(article|front|journal-meta|article-meta|body|back)\b/g).join(' ')}; });
            // Rule 1: a change on another page shows at the next opening, also without leaving the workflow
            await step('retitled', async () => { const w = await openPage(C, L, 'Title & Abstract'); await w.typeInto('title', 'L retitled once'); const save = await saveForm(w); const j = await readJats('L-retitled', C, L, {act: async () => { await w.menuLink('JATS XML').first().click(); }}); return {save, sameWindow: el(j.xml, 'article-title'), after: el((await readJats('L-retitled-2', C, L)).xml, 'article-title')}; });
            // 2d: the license, each value typed on "Permissions & Disclosure"
            await step('license', async () => {
                const o = {}; for (const [k, url] of [['by', 'https://creativecommons.org/licenses/by/4.0/'], ['byncnd', 'https://creativecommons.org/licenses/by-nc-nd/4.0'], ['other', 'https://example.org/our-license'], ['none', '']]) await step(`license ${k}`, async () => {
                    const w = await openPage(C, R, 'Permissions & Disclosure'); const box = w.permissionBox('licenseUrl'); await box.waitFor({timeout: T}); if (await box.isDisabled()) await w.overrideButton('licenseUrl').click(); await box.fill(url); const save = await saveForm(w); await snap(`license-${k}`);
                    const j = await readJats(`R-license-${k}`, C, R); o[k] = {save, permissions: el(j.xml, 'permissions', 2500), licenseText: await page.evaluate((x) => { const e = new DOMParser().parseFromString(x, 'application/xml').querySelector('license-p'); return e && {text: e.textContent, children: e.children.length}; }, j.xml)}; });
                const w = await openPage(C, R, 'Permissions & Disclosure'); await w.permissionBox('licenseUrl').fill('https://creativecommons.org/licenses/by/4.0/'); o.back = await saveForm(w); return o;
            });
            // published into the issue: what the article page shows and the XML does not
            await step('published', async () => {
                const w = await openPage(C, R, 'Title & Abstract'); await w.pressPublishForIssue(); const label = (await w.issueOptions()).find((x) => x.startsWith('Vol. 7')); await w.pickIssue(label); await w.saveIssueWindow(); await w.publishWindow().waitFor({timeout: T}); await idle(page); await w.confirmPublishing('Publish'); await idle(page);
                const j = await readJats('R-published', C, R); const pub = await publicPage('article-R', C, R, async (p, r, s) => ({status: r.status(), text: flat(s.text.main || s.text.body, 1800), meta: await metas(p, 'citation_(doi|volume|issue|date|title)|DC.Identifier.DOI')}));
                return {...brief(j), carries: lacks(j.xml, facts.doi), pubDate: dateOf(j.xml), permissions: el(j.xml, 'permissions'), self: cut(j.xml, /<self-uri\b[^>]*>/g), page: pub};
            });
            // the interface in French: the same version's XML
            await step('french', async () => {
                await page.goto(app.url(`/index.php/${C.path}/en/dashboard/editorial`)); await idle(page); await switchLanguage(page, 'fr_CA');
                const read = async (it, name) => { await page.goto(app.url(`/index.php/${C.path}/fr_CA/dashboard/editorial?workflowSubmissionId=${it.id}`)); await idle(page); await sleep(800); const link = page.locator('[role="dialog"] nav a, [role="dialog"] a').filter({hasText: /JATS/}).first(); if (!(await link.isVisible().catch(() => false))) await page.locator('[role="dialog"] a').filter({hasText: /^\s*Publication\s*$/}).first().click(); return readJats(name, C, it, {act: () => link.click()}); };
                const j = await read(R, 'R-french'); const o = {...brief(j), article: cut(j.xml, /<article\b[^>]*>/g), titleGroup: el(j.xml, 'title-group', 2500), section: el(j.xml, 'article-categories'), names: el(j.xml, 'name'), permissions: el(j.xml, 'permissions'), journal: el(j.xml, 'journal-title-group')};
                await page.goto(app.url(`/index.php/${C.path}/fr_CA/dashboard/editorial`)); await idle(page); await switchLanguage(page, 'en'); const e = await readJats('R-english-again', C, R); o.englishAgain = el(e.xml, 'title-group', 2500); return o;
            });
        };
        // ============================================================ pages: Rule 2b, A29
        P.pages = async () => {
            const C = await journal('p', {issues: [{...issue(1), published: true}], plugins: {oaimetadataformatplugin_jats: {enabled: true}}}); const A = await add(C, 'A'); const N = await add(C, 'N'); const H = await add(C, 'H'); fact('seed', C);
            page = (await open1()).page; await as(C.u.mg, C);
            const o = {}; const set = async (it, value, name) => { const w = await openPage(C, it, 'Issue'); const box = w.entryBox('pages'); await box.waitFor({timeout: T}); await sleep(300); if (name === 'one') { fact('issuePage', {controls: await w.entryControlNames(), text: flat(await w.primaryColumn().innerText(), 900)}); await loc(page, 'the "Issue" page: "Pages"', box); } await box.fill(value); const save = await saveForm(w); const s = await snap(`pages-${name}-saved`, {png: false}); return {save, notices: s.notices, errors: await w.primaryColumn().locator('.pkpFieldError').allInnerTexts()}; };
            for (const [k, v] of [['one', '99'], ['pp-one', 'pp. 99'], ['hyphen', '99-120'], ['hyphen-spaced', '99 - 120'], ['pp', 'pp. 99-120'], ['endash', `99${EN}120`], ['endash-spaced', `99 ${EN} 120`], ['double', '99--120'], ['ranges', '1-5, 8-10'], ['enumber', 'e12'], ['empty', '']])
                await step(`value ${k}`, async () => { const s = await set(A, v, k); const j = await readJats(`pages-${k}`, C, A, {png: k === 'endash' || k === 'hyphen'}); o[k] = {typed: v, ...s, xml: pagesOf(j.xml), line: j.line}; return o[k]; });
            await step('unsaved', async () => { asked = []; const w = await openPage(C, A, 'Issue'); await w.entryBox('pages').fill('7-9'); const j = await readJats('pages-unsaved', C, A, {png: false, act: async () => { await w.menuLink('JATS XML').first().click(); }}); await w.selectPage('Issue'); await sleep(500); return {asked, xml: pagesOf(j.xml), boxAfter: await w.entryBox('pages').inputValue()}; });
            for (const [it, v, k] of [[N, `99${EN}120`, 'endash'], [H, '99-120', 'hyphen']]) await step(`published ${k}`, async () => {
                const s = await set(it, v, `pub-${k}`); const w = await openPage(C, it, 'Title & Abstract'); await w.pressPublishAndPickIssue(ISSUE(1)); await idle(page); await w.confirmPublishing('Publish'); await idle(page);
                const j = await readJats(`published-${k}`, C, it); return {saved: s, xml: pagesOf(j.xml), articlePage: await publicPage(`article-${k}`, C, it, async (p) => metas(p, 'citation_(first|last)page')), oai: await oai(`pages-${k}`, C, it)};
            });
        };
        // ============================================================ dates: Rule 2c
        P.dates = async () => {
            const C = await journal('d', {issues: [{...issue(1, 2025), published: true, datePublished: '2025-03-04'}, issue(2), {...issue(3), datePublished: '2026-05-06'}, issue(4)]}); const A = await add(C, 'A'); const B = await add(C, 'B'); const S = await add(C, 'S'); fact('seed', C);
            page = (await open1()).page; await as(C.u.mg, C);
            const state = (it) => sql(app, `select p.publication_id, p.version, p.status, p.date_published, p.issue_id, i.published, i.date_published from publications p left join issues i on i.issue_id=p.issue_id where p.submission_id=${it.id} order by p.publication_id`).split('\n');
            const read = async (k, it) => { const j = await readJats(`dates-${k}`, C, it); return {pubDate: dateOf(j.xml), generated: j.generated, snap: j.snap, buttons: j.buttons, state: state(it)}; };
            const assign = async (it, label) => { const w = await openPage(C, it, 'Issue'); await w.issueField().waitFor({timeout: T}); const b = flat(await w.issueField().getByRole('button').last().innerText()); await w.assignIssueOnPage(b, label); await idle(page); await sleep(500); const s = await snap('assigned', {png: false}); return {pressed: b, date: await w.entryBox('datePublished').inputValue(), text: flat(await w.issueField().innerText()), notices: s.notices}; };
            await step('noIssue', () => read('no-issue', A));
            await step('unpublishedIssue', async () => ({assign: await assign(A, ISSUE(2)), ...(await read('unpublished-issue', A))}));
            await step('unpublishedDatedIssue', async () => ({assign: await assign(A, ISSUE(3)), ...(await read('unpublished-dated-issue', A))}));
            await step('publishedIssue', async () => ({assign: await assign(A, ISSUE(1, 2025)), ...(await read('published-issue', A))}));
            await step('dateTyped', async () => { const w = await openPage(C, A, 'Issue'); await w.entryBox('datePublished').fill('2026-02-03'); return {save: await saveForm(w), ...(await read('date-typed', A))}; });
            await step('publishedNow', async () => { const w = await openPage(C, B, 'Title & Abstract'); await w.pressPublishAndPickIssue(ISSUE(1, 2025)); await idle(page); const s = await snap('publish-window'); await w.confirmPublishing('Publish'); await idle(page); return {window: flat(s.text.dialog, 500), ...(await read('published-now', B))}; });
            await step('newVersion', async () => { const w = await openPage(C, B, 'Title & Abstract'); await w.createNewVersion(); await idle(page); await sleep(800); return read('new-version', B); });
            await step('scheduled', async () => { const w = await openPage(C, S, 'Title & Abstract'); await w.pressPublishAndPickIssue(ISSUE(4)); await idle(page); const s = await snap('schedule-window'); await w.confirmPublishing('Schedule For Publication'); await idle(page); return {window: flat(s.text.dialog, 500), ...(await read('scheduled', S))}; });
            await step('issuePublished', async () => { const {IssuesScreen} = ojs('PublishSchedulePages.js'); await new IssuesScreen(page, C.path).publish(ISSUE(4)); await idle(page); return read('scheduled-issue-out', S); });
        };
        // ============================================================ issuedate: Rule 2c, an unpublished issue whose date comes from the screens
        P.issuedate = async () => {
            const C = await journal('i', {issues: [issue(2), issue(5)]}); const A = await add(C, 'A'); const S = await add(C, 'S'); fact('seed', C);
            const {IssuesScreen} = ojs('PublishSchedulePages.js'); page = (await open1()).page; await as(C.u.mg, C);
            const state = (it) => sql(app, `select p.publication_id, p.status, p.date_published, i.published, i.date_published from publications p left join issues i on i.issue_id=p.issue_id where p.submission_id=${it.id} order by p.publication_id`);
            const read = async (k, it) => { const j = await readJats(`issuedate-${k}`, C, it); return {pubDate: dateOf(j.xml), snap: j.snap, state: state(it)}; };
            // article A: an issue on "Future Issues" given a "Date Published" in its own window, never published
            await step('assigned', async () => { const w = await openPage(C, A, 'Issue'); await w.issueField().waitFor({timeout: T}); await w.assignIssueOnPage(flat(await w.issueField().getByRole('button').last().innerText()), ISSUE(2)); await idle(page); return read('undated', A); });
            await step('issueDated', async () => {
                const panel = await new IssuesScreen(page, C.path).open('Future Issues'); const row = panel.locator('tr.gridRow').filter({hasText: ISSUE(2)}); await row.locator('a.show_extras').click(); await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click();
                const win = page.getByRole('dialog', {name: /^Issue Management/}); await win.getByRole('tab', {name: 'Issue Data', exact: true}).click(); const f = win.locator('form#issueForm'); const box = f.locator('input[id^="datePublished"]:visible').first(); await box.waitFor({timeout: T}); await idle(page); await sleep(800);
                const before = await box.inputValue(); await box.click(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type('2026-05-06', {delay: 40}); await page.keyboard.press('Tab'); await sleep(600); const sent = await f.locator('input[name="datePublished"]').inputValue().catch(() => null); await snap('issue-dated');
                const w = page.waitForResponse((x) => x.request().method() === 'POST' && /update-issue/.test(x.url()), {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const res = await w; await idle(page); return {before, sent, status: res.status(), ...(await read('dated', A))};
            });
            // article S: scheduled in an issue, the issue published, then taken back with "Unpublish Issue"
            await step('scheduled', async () => { const w = await openPage(C, S, 'Title & Abstract'); await w.pressPublishAndPickIssue(ISSUE(5)); await idle(page); await w.confirmPublishing('Schedule For Publication'); await idle(page); return read('s-scheduled', S); });
            await step('issueOut', async () => { await new IssuesScreen(page, C.path).publish(ISSUE(5)); await idle(page); return read('s-out', S); });
            await step('issueBack', async () => { await new IssuesScreen(page, C.path).unpublish(ISSUE(5)); await idle(page); return read('s-back', S); });
            await step('assignedToTakenBack', async () => { const w = await openPage(C, A, 'Issue'); await w.issueField().waitFor({timeout: T}); await w.assignIssueOnPage(flat(await w.issueField().getByRole('button').last().innerText()), ISSUE(5)); await idle(page); return read('taken-back', A); });
        };
        // ============================================================ body: Rule 2a, A6, A7, Rule 1's version choice
        P.body = async () => {
            const pdf = {label: 'PDF', file: 'article.pdf'}; const html = {label: 'HTML', file: 'article.html'}; const txt = {label: 'TXT', file: 'not-an-image.txt'};
            const C = await journal('b', {issues: [{...issue(1), published: true}], plugins: {oaimetadataformatplugin_jats: {enabled: true}}});
            for (const [k, galleys] of [['HT', [html]], ['PD', [pdf]], ['TX', [txt]], ['MD', [{label: 'MD', file: 'notes.md'}]], ['NO', []], ['PT', [pdf, txt]], ['PH', [pdf, html]], ['XM', [{label: 'XML', file: 'article.xml'}]], ['RM', [{label: 'Elsewhere', urlRemote: 'https://example.org/full'}]]]) await add(C, k, galleys.length ? {galleys} : {});
            const V = await add(C, 'V', {galleys: [html], issue: issue(1), published: true}); const W = await add(C, 'W', {galleys: [pdf], issue: issue(1), published: true});
            fact('seed', C); fs.writeFileSync(outFile('state-body.json'), JSON.stringify(C));
            page = (await open1()).page; await as(C.u.mg, C); const {GalleyManager} = po('GalleysPages.js');
            for (const k of ['HT', 'PD', 'TX', 'MD', 'NO', 'PT', 'PH', 'XM', 'RM']) await step(`galley ${k}`, async () => { const j = await readJats(`body-${k}`, C, C.i[k], {png: k === 'HT'}); return {...brief(j), body: bodyOf(j.xml), paragraphs: (bodyOf(j.xml).match(/<p\b/g) || []).length}; });
            const file = (name = 'kestrel.html') => ({name, mimeType: 'text/html', buffer: fs.readFileSync(HTML2)});
            const change = async (it, label) => { const g = new GalleyManager(page, frame(C)); await g.open(it.id); await g.changeFile(label, file()); await idle(page); const s = await snap(`galley-changed-${it.key}`); return flat(s.text.dialog, 300); };
            await step('kestrel', async () => { await change(C.i.HT, 'HTML'); const j = await readJats('body-kestrel', C, C.i.HT); return {...brief(j), body: bodyOf(j.xml), text: await page.evaluate((x) => { const b = new DOMParser().parseFromString(x, 'application/xml').querySelector('body'); return {paragraphs: [...b.children].map((e) => e.nodeName), text: b.textContent}; }, j.xml)}; });
            for (const [it, label] of [[V, 'HTML'], [W, 'PDF']]) await step(`versions ${it.key}`, async () => {
                const o = {}; const say = (j) => ({...brief(j), title: el(j.xml, 'article-title'), body: flat(bodyOf(j.xml), 500), pubDate: dateOf(j.xml), oneSelf: cut(j.xml, /<self-uri\b[^>]*>/g)});
                o.v1Alone = say(await readJats(`${it.key}-v1-alone`, C, it, {png: false}));
                let w = await openPage(C, it, 'Title & Abstract'); await w.createNewVersion(); await idle(page); await sleep(800); o.changed = await change(it, label);
                w = await openPage(C, it, 'Title & Abstract'); await w.expectVersion(2); await w.typeInto('title', `Second version of ${it.key}`); o.save = await saveForm(w);
                const both = async (when) => { const v2 = await readJats(`${it.key}-${when}-v2`, C, it); const x = frame(C); o[`${when} v2`] = {...say(v2), version: flat(await x.controlsLeft().innerText())}; const v1 = await readJats(`${it.key}-${when}-v1`, C, it, {act: () => x.chooseVersion(1)}); const d = await download(); o[`${when} v1`] = {...say(v1), version: flat(await x.controlsLeft().innerText()), download: {name: d.name, sameAsPage: d.text === v1.xml}}; };
                await both('before'); w = await openPage(C, it, 'Title & Abstract'); await w.expectVersion(2); await publishNew(w, 'Publish'); await both('after'); o.oai = await oai(`body-${it.key}`, C, it); return o;
            });
        };
        // ============================================================ reader: Rule 2a with a PDF reader named in the configuration
        P.reader = async () => {
            const C = JSON.parse(fs.readFileSync(outFile('state-body.json'), 'utf8')); const own = await ownServer(app, {config: [['search', 'index[application/pdf]', '"/usr/bin/strings %s"']]});
            try { const b = await launch(own.app); page = b.page; try { await signIn(page, C.u.mg, {contextPath: C.path}); await idle(page);
                const orig = C.path; for (const k of ['PD', 'PT', 'PH', 'NO']) await step(`own ${k}`, async () => { const j = await readJats(`own-${k}`, {path: orig}, C.i[k], {png: k === 'PD', act: async () => { await page.goto(own.app.url(`/index.php/${orig}/en/dashboard/editorial?workflowSubmissionId=${C.i[k].id}`)); await idle(page); const w = frame({path: orig}); await w.revealPublicationEntry('JATS XML'); await w.menuLink('JATS XML').first().click(); }}); return {...brief(j), body: flat(bodyOf(j.xml), 500)}; }); } finally { await b.close(); } } finally { own.close(); }
        };
        // ============================================================ goes: Rule 6, Settings 1, A5, A8, A9, A27
        P.goes = async () => {
            const roles = [['mg', 'manager'], ['ed', 'editor'], ['pe', 'productionEditor'], ['se', 'sectionEditor'], ['ge', 'guestEditor'], ['cp', 'copyeditor'], ['le', 'layoutEditor'], ['sm', 'subscriptionManager'], ['er', 'externalReviewer'], ['au', 'author'], ['rd', 'reader']];
            const C = await journal('g', {issues: [{...issue(1), published: true}], plugins: {oaimetadataformatplugin_jats: {enabled: true}}}, roles); const other = await journal('o');
            const team = {participants: [{username: C.u.se, role: 'sectionEditor'}, {username: C.u.ge, role: 'guestEditor'}, {username: C.u.le, role: 'layoutEditor'}, {username: C.u.cp, role: 'copyeditor'}]};
            const pdf = {label: 'PDF', file: 'article.pdf'}; const live = {...PROD, issue: issue(1), published: true}; const ready = (file) => ({files: [{file, list: 'productionReady'}, {file: 'article.docx'}]});
            await add(C, 'W', {...live, galleys: [pdf], ...ready('article.pdf'), ...team}); await add(C, 'X', {...live, galleys: [pdf], jats: {file: 'article.xml'}}); await add(C, 'G', {...live, galleys: [pdf, {label: 'XML', file: 'article.xml'}]});
            await add(C, 'Y', {...live, galleys: [pdf], ...ready('article.xml')}); await add(C, 'U', {galleys: [pdf], jats: {file: 'article.xml'}, ...ready('article.pdf')}); await add(C, 'N', {galleys: [pdf], ...ready('article.pdf')}); fact('seed', C);
            page = (await open1()).page; await as(C.u.mg, C); const links = (p) => p.locator('a').evaluateAll((a) => a.filter((x) => x.offsetParent && /galley|download|jats|xml/i.test(`${x.className} ${x.href} ${x.innerText}`)).map((x) => `${x.innerText.trim()} -> ${x.getAttribute('href')}`));
            for (const k of ['X', 'G', 'W']) await step(`article ${k}`, () => publicPage(`article-${k}`, C, C.i[k], async (p, r, s) => ({status: r.status(), links: await links(p), jatsWord: /JATS/i.test(JSON.stringify(s.text))})));
            await step('preview U', async () => { const j = await readJats('U-uploaded', C, C.i.U); const w = frame(C); await w.publishingControl('Preview').click(); await page.waitForURL(/\/article\/view\//, {timeout: T}); await idle(page); const s = await snap('preview-U'); return {jats: brief(j), url: page.url().replace(app.baseURL, ''), links: await links(page), jatsWord: /JATS/i.test(JSON.stringify(s.text))}; });
            await step('page X', async () => { const j = await readJats('X-uploaded', C, C.i.X); return {...brief(j), title: el(j.xml, 'article-title')}; });
            await step('menus', async () => { const o = {}; const w = await openPage(C, C.i.W, 'JATS XML'); o.pages = await w.publicationPages(); for (const [stage, list, name] of [['Submission', 'Submission Files', 'article.docx'], ['Production', 'Production Ready Files', 'article.pdf']]) { const x = frame(C); await x.gotoEditorial(C.i.W.id); await x.selectStage(stage); await idle(page); const {FileList} = po('SubmissionFilesPages.js'); const l = new FileList(page, x, list); o[list] = await l.menuEntries(l.row(name)); await snap(`files-${stage}`); } return o; });
            const all = async (when) => { const o = {}; for (const k of ['W', 'X', 'G', 'Y']) o[k] = await oai(`${when}-${k}`, C, C.i[k]); return o; };
            await step('oai on', () => all('on'));
            const link = {}; await step('links', async () => { for (const k of ['W', 'N']) { const j = await readJats(k, C, C.i[k]); link[k] = (j.xml.match(/ext-link-type="uri" xlink:href="([^"]*jatsTemplate[^"]*)"/) || [])[1].replace(/&amp;/g, '&'); } return link; });
            const press = async (p, url, name) => { const got = p.waitForEvent('download', {timeout: 8000}).catch(() => null); const at = app.url(url.replace(/^https?:\/\/[^/]+/, '')); const r = await p.goto(at).catch((e) => ({nav: flat(e.message, 120)})); if (r && r.nav) { const d = await got; return d ? {download: d.suggestedFilename(), bytes: fs.statSync(await d.path()).size} : r; } const s = await snap(`link-${name}`, {p, png: false}); return {status: r.status(), title: s.title, text: flat((s.text && (s.text.main || s.text.body)) || (await p.locator('body').innerText()), 160)}; };
            const everyone = async (when, who, url = link.W) => { const o = {}; for (const u of who) { const b = await open1(); try { if (u === 'other') await signIn(b.page, other.u.mg, {contextPath: other.path}); else if (u !== 'out') await signIn(b.page, u === 'admin' ? 'admin' : C.u[u], {contextPath: C.path}); await idle(b.page); o[u] = await press(b.page, url, `${when}-${u}`); } catch (e) { o[u] = {FAIL: flat(e.message, 300)}; } finally { await b.close(); } } return o; };
            await step('links on', () => everyone('on', [...roles.map(([k]) => k), 'admin', 'other', 'out']));
            await step('links unpublished', () => everyone('unpublished', ['mg', 'sm', 'le', 'out'], link.N));
            // admin holds the manager role of every journal they made: the same press with that role ended for the moment
            await step('admin without a role here', async () => { const where = `where user_id=(select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id=${C.id}) and date_end is null`; const ids = sql(app, `select user_user_group_id, user_group_id from user_user_groups ${where}`).trim(); if (!ids) return 'admin holds no role here'; const list = ids.split('\n').map((x) => x.split('|')[0]).join(','); sql(app, `update user_user_groups set date_end=now() - interval '1 hour', date_start=now() - interval '2 hours' where user_user_group_id in (${list})`); try { return {roles: ids, ...(await everyone('admin-no-role', ['admin']))}; } finally { sql(app, `update user_user_groups set date_end=null where user_user_group_id in (${list})`); } });
            const keys = {}; await step('api keys', async () => { const o = {}; const {ProfilePage} = po('ProfilePage.js'); for (const u of ['mg', 'sm', 'le', 'au']) { const b = await open1(); try { await signIn(b.page, C.u[u], {contextPath: C.path}); const pr = new ProfilePage(b.page, C.path); await pr.goto('apiKey'); await pr.createApiKey(); keys[u] = await pr.apiKeyBox().inputValue(); o[u] = keys[u] ? 'made' : 'none'; } catch (e) { o[u] = flat(e.message, 300); } finally { await b.close(); } } return o; });
            const byKey = async (when) => { const {request} = require('@playwright/test'); const o = {}; for (const u of ['mg', 'sm', 'le', 'au', 'none']) { const rc = await request.newContext(); try { const r = await rc.get(app.url(link.W.replace(/^https?:\/\/[^/]+/, '')), {headers: u === 'none' ? {} : {Authorization: `Bearer ${keys[u]}`}, failOnStatusCode: false}); o[u] = {status: r.status(), disposition: r.headers()['content-disposition'] || null, type: r.headers()['content-type'], bytes: (await r.body()).length}; } finally { await rc.dispose(); } } return fact(`by key ${when}`, o); };
            await step('by key', () => byKey('on'));
            const box = async (want) => { const w = new WebsitePluginsPage(page, C.path); await w.goto(); const id = 'jatstemplateplugin'; if (want) { const r = await w.list.tick(id); const s = await snap('plugin-on'); return {status: r.status(), notices: s.notices}; } const d = await w.list.pressTicked(id); const q = flat(await d.innerText()); await snap('plugin-question'); const r = await w.list.confirmDisable(id); const s = await snap('plugin-off'); return {question: q, status: r.status(), notices: s.notices}; };
            await step('plugin off', () => box(false));
            await step('oai off', () => all('off')); await step('links off', () => everyone('off', ['mg', 'ed', 'pe', 'sm', 'le', 'admin', 'out'])); await step('by key off', () => byKey('off'));
            await step('page off', async () => { const j = await readJats('W-plugin-off', C, C.i.W); return {...brief(j), article: /<article\b/.test(j.xml), files: el(j.xml, 'custom-meta-group'), title: el(j.xml, 'article-title')}; });
            await step('plugin on again', () => box(true)); await step('oai on again', async () => ({W: await oai('again-W', C, C.i.W)}));
        };
        // ============================================================ journals: Settings 1's default, Settings 3
        P.journals = async () => {
            const {CitationStyleSettings} = po('ArticleLandingPages.js'); const {HostedJournalsPage} = po('HostedJournalsPages.js');
            const C = await journal('j', {context: {country: 'IS'}, publisherInstitution: 'Kestrel Press'}); const D = await journal('k', {}); const A = await add(C, 'A'); const B = await add(D, 'B'); fact('seed', {C, D});
            page = (await open1()).page;
            const made = tag('u48ck1m'); await step('Create Journal', async () => {
                await signIn(page, 'admin'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); const f = await new HostedJournalsPage(page, {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'}).openCreate();
                await f.type(f.title(), `Made ${made}`); await f.type(f.initials(), 'MADE'); await f.type(f.path, made); await f.country.selectOption('CA'); await f.type(f.contactName, 'Mia Made'); await f.type(f.contactEmail, `${made}@mail.test`); await f.languageBox('en').check(); await f.primaryChoice('en').check(); const r = await f.pressSave(); await idle(page); await sleep(1500); paths.push(made); return {status: r.status(), path: made};
            });
            const defaults = async (cp, name) => { const w = new WebsitePluginsPage(page, cp); await w.goto(); const o = {}; for (const name of ['JATS Template Plugin', 'Citation Style Language', 'JATS Metadata Format']) { const row = page.locator('#pluginGridContainer tr.gridRow').filter({hasText: name}).first(); o[name] = {row: flat(await row.innerText()), ticked: await row.getByRole('checkbox').first().isChecked()}; } await snap(`plugins-${name}`); return o; };
            await step('defaults made', () => defaults(made, 'made')); await step('defaults publicknowledge', () => defaults('publicknowledge', 'pk'));
            await as(C.u.mg, C); await step('defaults seeded', () => defaults(C.path, 'seeded'));
            const place = async (name, X = C, it = A) => { const j = await readJats(`place-${name}`, X, it, {png: name === 'filled'}); return {publisher: el(j.xml, 'publisher'), generated: j.generated}; };
            await step('place off empty', () => place('off-empty'));
            await step('masthead url', async () => { await page.goto(app.url(`/index.php/${C.path}/management/settings/context`)); await idle(page); const f = page.locator('form').filter({has: page.locator('[id="masthead-publisherUrl-control"]')}).first(); await f.waitFor({timeout: T}); await sleep(800); await f.locator('[id="masthead-publisherUrl-control"]').fill('https://kestrel.example.org'); const w = page.waitForResponse((r) => /\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); return (await w).status(); });
            const csl = new CitationStyleSettings(page, C.path);
            await step('csl on', async () => { await csl.openPlugins(); if (!(await csl.enabledBox().isChecked())) await csl.setEnabled(true); await csl.openSettings(); const s = await snap('csl-window'); const v = await csl.publisherLocationBox().inputValue(); asked = []; await csl.publisherLocationBox().fill('Unsaved Bay'); await csl.publisherLocationBox().blur(); await csl.cancelControl().first().click(); await csl.expectClosed(); await csl.openPlugins(); await csl.openSettings(); return {box: v, text: flat(s.text.dialog, 1500), asked, afterCancel: await csl.publisherLocationBox().inputValue()}; });
            await step('place on empty', () => place('on-empty'));
            await step('csl filled', async () => { await csl.openPlugins(); await csl.openSettings(); await csl.publisherLocationBox().fill('Reykjavík'); const r = await csl.save(); await csl.openPlugins(); await csl.openSettings(); return {status: r.status(), reopened: await csl.publisherLocationBox().inputValue()}; });
            await step('place filled', () => place('filled'));
            await step('csl off', async () => { await csl.openPlugins(); return csl.setEnabled(false); }); await step('place plugin off', () => place('plugin-off'));
            await step('csl on again', async () => { await csl.openPlugins(); return csl.setEnabled(true); }); await step('place on again', () => place('on-again'));
            await as(D.u.mg, D); await step('place bare journal', () => place('bare', D, B));
        };
        // ============================================================ ctrl {OMP OPS}: no page, no plugin, no link
        P.ctrl = async () => {
            const omp = app.name === 'omp'; const C = await journal('c', {...(omp ? {} : {sections: [{title: 'Section one', abbrev: 'ONE'}]})}); await add(C, 'A', {...(omp ? {publicationFormats: [{name: 'PDF', file: 'article.pdf'}]} : {decisions: [], galleys: [{label: 'PDF', file: 'preprint.pdf'}]}), published: true}); fact('seed', C);
            page = (await open1()).page; await as(C.u.mg, C);
            await step('menu', async () => { const w = frame(C); await w.gotoEditorial(C.i.A.id); const pages = await w.publicationPages(); await snap('menu'); return pages; });
            await step('plugins', async () => { const w = new WebsitePluginsPage(page, C.path); await w.goto(); const rows = (await page.locator('#pluginGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x, 90)); await snap('plugins'); return {rows: rows.length, jats: rows.filter((x) => /JATS/i.test(x)), oai: rows.filter((x) => /OAI|Metadata Format/i.test(x))}; });
            await step('landing', async () => { const v = await open1(); try { const r = await v.page.goto(app.url(`/index.php/${C.path}/en/${omp ? 'catalog/book' : 'preprint/view'}/${C.i.A.id}`)); await idle(v.page); const s = await snap('landing', {p: v.page}); return {status: r.status(), jats: /JATS/i.test(JSON.stringify(s.text)), links: await v.page.locator('a[class*="galley"], a.cmp_download_link').allInnerTexts()}; } finally { await v.close(); } });
        };

        try { await P[part](); } catch (e) { facts.failed[part] = flat(e.stack, 900); log(`PART FAILED ${part}:`, flat(e.message, 600)); } finally {
            facts.dialogs = asked; facts.serverLog = [...new Set(slog.since(from).filter((l) => !/\[\d{3}\]:|index\.php/.test(l) || paths.some((x) => l.includes(`/${x}/`))).map((l) => flat(l.replace(/^\[[^\]]*\]\s*/, ''), 260)))].slice(0, 40);
            record(`facts-${part}`, facts); log('end', JSON.stringify(facts.failed).slice(0, 800));
        }
    }
    void note;
});
