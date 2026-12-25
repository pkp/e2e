// U49 chunk I1225 (.reports/U49/brief-I1225.md): the statements of the incidentals row on A2, A6, A10, A12, A13 and A18,
// driven on stable-3_5_0 (lines/stable-3_5_0/shared/playwright/checks/U49-stable-3_5_0/K1, K3, K4, K5), asked here of `main`;
// with them U05's missing task notice. Spec docs/specs/U49-publish-schedule-and-versions.md.
// The chunk's other rows and lines are read by other scripts: the press's daily check by daily.js in this folder (a dataset
// fleet; its header says how); A23, A24, Rule 17 and U70 Rule 14 by ../I1224a/i1224a.js with PART=seed,cover,orcid,notices;
// A5 by ../I1215/i1215.js with PART=default (OJS: eidos,default).
//
// Scratch contexts per app and run (tag u495i…): `a` (English, one category), `o` (English and French, ORCID on, sandbox,
// dummy credentials) and {OJS} `e` (the Eidos theme). Parts (PART=…, comma separated, default all, this order; `seed` writes
// outFile('ib-seed.json'), which the others read, so a part alone needs a seed of the same PROBE_RUN; every part but `roles`
// and `category` changes its own submissions, so a second run of one needs a new seed):
//   seed      contexts, users, submissions; the second contributor's ORCID iD by SQL (ORCID's sign-in cannot complete here)
//   roles     A2: a Journal Manager, an Editor {OJS OMP} and the Site Administrator with no assignment on the submission, with
//             a Section Editor (Moderator) or Layout Editor assignment only, with that and a manager's; unpublished and
//             published: the head, the buttons, "Create New Version", the Production page's shortcut
//   dates     A6: published 2025-03-15 and 2025-08-01 (two versions), a third made and left unpublished: the reader page's
//             date line and "Versions"; the draft's own date saved four ways; the draft published; {OJS} the same under Eidos
//   french    A10: in French (Canada): the publish window with each ORCID warning, with none, scheduling, declined; the
//             "Unschedule" and "Unpublish" dialogs, the entry page, the Activity Log, the status line: every raw code
//   refused   A12: POST …/publications with a refused cover, three kinds; the version's entry page: the box, "Save" of another
//             field by the sender and by another account, "Remove"; another such version published and read by a visitor
//   category  A13: "Edit Category": a PNG named cat.png, then one named cat.jpg, a text file named cat.png; the public page
//   log       A18: an HTML galley (publication format) with a dependent picture, {OMP} in a chapter; published; "Create New
//             Version"; the Activity Log before and after; the "new version" task as every assigned role, U05's lists for it
//
// Run (each app twice, PROBE_RUN=r1 then r2):
//   PROBE_RUN=r1 PROBE_FEATURE=U49 PROBE_AGENT=ccI1225 bin/app-lock.sh shared ops -- \
//     node bin/probe.js ops shared/playwright/checks/U49/I1225/i1225.js
// Outputs .reports/U49/ccI1225/: facts ib-facts-<run>-<app>.json, each screen ib-<part>-<step>-<run>-<app>.json (+ .png).
// No assertions: the script records.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, apiAs, drainJobs, rawKeys, sql: kitSql} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r1';
const ALL = ['seed', 'roles', 'dates', 'french', 'refused', 'category', 'log'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (t, n = 600) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));
const PUBLISH_RE = /^(Schedule For Publication|Publish|Post)$/;
const UNPUB_RE = /^(Unpublish|Unpost|Unschedule)$/;
const WINDOW_RE = /Are you sure you want to|requirements must be met|requirements have been met/;
const FILES = path.join(__dirname, '../../../../..', 'apps/ojs/playwright/fixtures/files');
const PIC_A = fs.readFileSync(path.join(FILES, 'profile-image-400.png')); const PIC_B = fs.readFileSync(path.join(FILES, 'figure.png'));
const FAR = '2031-05-04', FIRST = '2025-03-15', SECOND = '2025-08-01';
const ORCID = 'https://sandbox.orcid.org/0000-0002-1825-0097';

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const T0 = Date.now();
    const log = (...a) => console.log(`[ib ${RUN} ${app.name} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
    const fact = (k, v) => { record('ib-facts', {[k]: v}, {merge: true}); log(`[${k}]`, JSON.stringify(v).slice(0, 700)); };
    const sql = (q) => { try { return kitSql(app, q); } catch (e) { return `SQL ERROR ${flat(e.stderr || e.message, 300)}`; } };
    const ENTRY = isOJS ? 'Publication Settings' : isOMP ? 'Catalog Entry' : 'Preprint entry';
    const ENTRYKEY = isOJS ? 'issue' : isOMP ? 'catalogEntry' : 'preprintEntry';
    const OP = isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/';
    const FINAL = isOPS ? 'AO' : 'VoR';
    const HTML = isOPS ? 'preprint.html' : 'article.html', PDF = isOPS ? 'preprint.pdf' : 'article.pdf';
    const strip = (u) => (u || '').replace(/^https?:\/\/[^/]+/, '');
    const stateFile = outFile('ib-seed.json');

    // ------------------------------------------------------------------ seed
    if (on('seed')) {
        const t = tag('u495i');
        const S = {t, path: {}, ids: {}, subs: {}};
        const second = isOPS ? ['manager', 'sectionEditor'] : ['manager', 'sectionEditor', 'layoutEditor'];
        const people = {mg: ['manager'], m2: second, se: ['sectionEditor'], au: ['author'], ...(isOPS ? {} : {e2: ['editor', 'sectionEditor', 'layoutEditor'], le: ['layoutEditor']})};
        const names = {mg: ['Mia', 'Manager'], m2: ['Max', 'Colleague'], se: ['Sol', 'Sectioned'], au: ['Ada', 'Author'], e2: ['Eda', 'Editor'], le: ['Lea', 'Layout']};
        for (const k of ['a', 'o', ...(isOJS ? ['e'] : [])]) {
            const p = `${t}${k}`;
            const c = await app.api.createContext({tag: p,
                context: {acronym: 'IB', contactName: 'Pat Principal', contactEmail: `${p}pc@mail.test`, ...(k === 'o' ? {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']} : {})},
                users: [...Object.entries(people).map(([u, r]) => ({username: `${p}${u}`, roles: r, givenName: names[u][0], familyName: names[u][1]})), ...(k === 'a' ? [{username: 'admin', roles: ['sectionEditor']}] : [])],
                ...(k === 'a' ? {categories: [{path: 'solo', title: 'Solo'}, {path: 'duo', title: 'Duo'}]} : {}),
                ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 1, number: 2, year: 2030}]} : {}),
                ...(k === 'e' ? {theme: 'eidos', plugins: {eidostheme: {enabled: true}}} : {}),
                ...(k === 'o' ? {orcid: {enabled: true}} : {})}).catch((e) => { fact(`seed ${k} FAILED`, flat(e.message, 500)); throw e; });
            S.path[k] = c.path || p; S.ids[k] = c.contextId;
        }
        const PROD = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
        const live = {...PROD, published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {})};
        const old = {...live, datePublished: FIRST};
        const mk = async (k, spec, c = 'a') => {
            const title = `${k} stored ${t}`;
            try { const r = await app.api.createSubmission({tag: `${S.path[c]}${k}`, context: S.path[c], submitter: `${S.path[c]}au`, title, ...spec}); S.subs[k] = {c, id: r.submissionId, pub: r.publicationId, title}; } catch (e) { S.subs[k] = {error: flat(e.message, 400)}; }
        };
        const as = (u, role) => ({username: u === 'admin' ? u : `${S.path.a}${u}`, role});
        // who holds what on the two submissions of each pair: 0 nobody, 1 the lesser role, 2 {OJS OMP} Layout Editor, 3 both
        const SETS = {0: [], 1: ['m2', 'admin', ...(isOPS ? [] : ['e2'])].map((u) => as(u, 'sectionEditor')), ...(isOPS ? {} : {2: ['m2', 'e2'].map((u) => as(u, 'layoutEditor'))}),
            3: [as('m2', 'sectionEditor'), as('m2', 'manager'), as('admin', 'sectionEditor'), as('admin', 'manager'), ...(isOPS ? [] : [as('e2', 'sectionEditor'), as('e2', 'editor')])]};
        S.sets = Object.keys(SETS);
        for (const [n, participants] of Object.entries(SETS)) { await mk(`RU${n}`, {...PROD, participants}); await mk(`RP${n}`, {...live, participants}); }
        await mk('DT', old); if (isOJS) await mk('DE', old, 'e');
        await mk('RC', live); await mk('RD', live);
        const files = isOMP ? {publicationFormats: [{name: 'PDF', file: PDF}, {name: 'HTML', file: HTML}], chapters: [{title: 'Chapter One', files: ['publicationFormats.1']}]} : {galleys: [{label: 'PDF', locale: 'en', file: PDF}, {label: 'HTML', locale: 'en', file: HTML}]};
        await mk('LG', {...PROD, ...files, participants: [as('se', 'sectionEditor'), ...(isOPS ? [] : [as('le', 'layoutEditor')])]});
        const two = [{givenName: 'Cora', familyName: 'Contributor', email: `${t}cora@mail.test`}];
        await mk('OV', {...PROD, author: {orcid: '0000-0002-1825-0097', orcidIsVerified: true}, contributors: two}, 'o');
        await mk('OU', {...PROD, author: {orcid: '0000-0002-1825-0097', orcidIsVerified: false}, contributors: two}, 'o');
        await mk('FR', PROD, 'o'); await mk('FX', {decisions: [isOPS ? 'decline' : 'initialDecline']}, 'o');
        for (const k of ['OV', 'OU']) {
            if (!S.subs[k].pub) continue;
            const ids = sql(`select author_id from authors where publication_id=${S.subs[k].pub} order by seq, author_id`).split('\n');
            const stored = sql(`select setting_value from author_settings where author_id=${ids[0]} and setting_name='orcid'`) || ORCID;
            const rows = [['orcid', stored], ...(k === 'OU' ? [['orcidIsVerified', '1'], ['orcidAccessToken', `00000000-1111-2222-3333-${String(ids[1]).padStart(12, '0')}`], ['orcidAccessScope', '/authenticate'], ['orcidRefreshToken', `55555555-6666-7777-8888-${String(ids[1]).padStart(12, '0')}`], ['orcidAccessExpiresOn', '2046-10-01 00:00:00']] : [])];
            for (const [n, v] of rows) sql(`insert into author_settings (author_id, locale, setting_name, setting_value) values (${ids[1]}, '', '${n}', '${v}')`);
        }
        fs.writeFileSync(stateFile, JSON.stringify(S, null, 2));
        note(`ccI1225 [${app.name}] ${RUN}: scratch contexts ${S.path.a}, ${S.path.o} (English and French, ORCID on)${isOJS ? `, ${S.path.e} (Eidos)` : ''}; ${Object.entries(S.subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
        fact('seed', S);
    }
    if (PARTS.length === 1 && on('seed')) return;
    const S = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    const cu = (c, p = '') => app.url(`/index.php/${S.path[c]}${p}`);
    const dbPubs = (k) => sql(`select publication_id, status, coalesce(version_stage,'-'), coalesce(version_major::text,'-'), coalesce(version_minor::text,'-'), ${isOJS ? "coalesce(issue_id::text,'-')" : "'-'"}, coalesce(date_published::text,'-') from publications where submission_id=${S.subs[k].id} order by publication_id`).split('\n');
    const dbLog = (k) => sql(`select e.log_id, e.message, coalesce(u.username,'-') from event_log e left join users u on u.user_id=e.user_id where e.assoc_type=1048585 and e.assoc_id=${S.subs[k].id} order by e.log_id`).split('\n');
    // the site keeps the language last read, so a bilingual context's address always names its own
    const wfUrl = (k, key, view = 'editorial', lang = S.subs[k].c === 'o' ? '/en' : '') => cu(S.subs[k].c, `${lang}/dashboard/${view}?workflowSubmissionId=${S.subs[k].id}${key ? `&workflowMenuKey=${key}` : ''}`);
    const lastPub = (k) => sql(`select max(publication_id) from publications where submission_id=${S.subs[k].id}`).trim();
    const taKey = (k, pub) => `publication_${pub || lastPub(k)}_titleAbstract`;

    // ------------------------------------------------------------------ a browser page with its helpers
    function hands(page, prefix) {
        const h = {page, asked: [], net: []};
        page.on('dialog', async (d) => { h.asked.push({at: Date.now(), type: d.type(), message: flat(d.message(), 200)}); if (page.listenerCount('dialog') > 1 && d.type() !== 'beforeunload') await d.dismiss().catch(() => {}); else await d.accept().catch(() => {}); });
        page.on('response', async (r) => {
            const u = r.url(); if (r.request().method() === 'GET' || !/\/api\/v1\/|\$\$\$call\$\$\$/.test(u) || /_test\//.test(u)) return;
            const e = {at: Date.now(), op: r.request().headers()['x-http-method-override'] || r.request().method(), s: r.status(), u: strip(u).replace(/^.*\/api\/v1/, 'api').slice(0, 150)};
            h.net.push(e); if (r.status() >= 400) e.body = flat(await r.text().catch(() => null), 300);
        });
        h.since = (t0) => ({writes: h.net.filter((x) => x.at >= t0).map(({at, ...x}) => x), asked: h.asked.filter((x) => x.at >= t0).map(({at, ...x}) => x)});
        h.snap = async (name, {pic = true} = {}) => { let s; try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 200), text: {}}; } record(`ib-${prefix}${name}`, s); if (pic) await shot(page, `ib-${prefix}${name}`).catch(() => {}); return s; };
        h.wait = async (ms = 900) => { await idle(page).catch(() => {}); await sleep(ms); await idle(page).catch(() => {}); };
        let who = null;
        h.as = async (u, c = 'a') => { const n = u === 'admin' ? u : `${S.path[c]}${u}`; if (who === n) return; await signIn(page, n, {contextPath: S.path[c]}); await idle(page).catch(() => {}); who = n; };
        h.out = async () => { await signOut(page).catch(() => {}); who = null; };
        h.go = async (url) => { const r = await page.goto(url).catch((e) => ({err: flat(e.message, 200)})); await idle(page).catch(() => {}); return r && typeof r.status === 'function' ? r.status() : r; };
        h.right = () => page.locator('[data-cy="workflow-controls-right"]');
        h.settle = async () => {
            await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T}).catch(() => {});
            await page.waitForFunction(() => { const d = document.querySelector('[data-cy="sidemodal-header"]')?.closest('[role=dialog]'); return d && d.querySelector('nav a') && !/\bLoading\b/.test(d.innerText); }, null, {timeout: 20000}).catch(() => {});
            await h.wait(900);
        };
        h.open = async (k, key, view) => { await page.goto('about:blank'); const st = await h.go(wfUrl(k, key, view)); await h.settle(); return st; };
        h.read = () => page.evaluate(() => {
            const vis = (e) => !!(e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'); const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
            const header = document.querySelector('[data-cy="sidemodal-header"]'); const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
            if (!root) return {window: false, body: txt(document.body).slice(0, 300)};
            const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`); const btns = (e) => (e ? [...e.querySelectorAll('button')].filter(vis).map((b) => txt(b) + (b.disabled ? ' [disabled]' : '')).filter(Boolean) : null);
            return {header: txt(header), heading: txt(root.querySelector('.pkp-modal-scroll-container h2')) || [...root.querySelectorAll('h2')].map(txt).filter(Boolean)[0] || null, left: txt(q('controls-left')), right: btns(q('controls-right')), actions: btns(q('action-items')), primary: (txt(q('primary-items')) || '').slice(0, 500), menu: [...root.querySelectorAll('nav a')].filter(vis).map(txt)};
        }).catch((e) => ({error: flat(e.message, 200)}));
        h.menu = async (label) => { const l = page.locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${label}\\s*$`)}).last(); await l.click({timeout: 10000}); await h.wait(1200); };
        h.stage = async (k, name) => { await h.open(k, 'workflow_5'); const r = await h.read(); await h.snap(name); return r; };
        // the publish flow
        h.panel = () => page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'}).last();
        h.window = () => page.getByRole('dialog').filter({hasText: WINDOW_RE}).last();
        h.readWindow = () => h.window().evaluate((el) => ({text: el.innerText.replace(/\s+/g, ' ').trim().slice(0, 900), buttons: [...el.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => b.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)})).catch((e) => ({error: flat(e.message, 150)}));
        h.pressPublish = async () => {
            const b = h.right().getByRole('button', {name: PUBLISH_RE}).first(); await b.waitFor({timeout: T}); await sleep(900); const label = flat(await b.innerText()); await b.click();
            const st = h.panel().locator('select[name="versionStage"]'); const any = st.or(h.window()).first(); let again = false;
            if (!(await any.waitFor({state: 'visible', timeout: 9000}).then(() => true).catch(() => false))) { again = true; await b.click().catch(() => {}); await any.waitFor({state: 'visible', timeout: T}).catch(() => {}); }
            await h.wait(1000); return {label, again, opened: (await st.isVisible().catch(() => false)) ? 'panel' : (await h.window().isVisible().catch(() => false)) ? 'window' : 'nothing'};
        };
        h.fillPanel = async ({future = false, stage = FINAL} = {}) => {
            const p = h.panel(); await p.locator('input[name="assignment"]').first().waitFor({state: 'visible', timeout: 8000}).catch(() => {});
            await p.getByRole('radio', {name: future ? 'Assign To Future Issue and Schedule Only' : 'Assign To Current/Back Issue'}).check();
            const sel = p.locator('select[name="issueId"]').first(); await sel.waitFor({state: 'visible', timeout: T}); await sleep(400);
            await sel.selectOption(await sel.locator('option').filter({hasText: future ? /2030/ : /2025/}).first().getAttribute('value'));
            const v = p.locator('select[name="versionStage"]'); if (!(await v.inputValue()) || stage !== FINAL) await v.selectOption(stage); await sleep(300);
            const m = p.locator('select[name="versionIsMinor"]'); if (!(await m.inputValue())) await m.selectOption('false'); await sleep(300);
            await p.getByRole('button', {name: 'Confirm', exact: true}).click(); await h.window().waitFor({timeout: 20000}).catch(() => {}); await h.wait(900);
        };
        h.confirm = async () => {
            const w = await h.readWindow(); const b = (w.buttons || []).find((x) => PUBLISH_RE.test(x)); if (!b) return {window: w, confirmed: false};
            const r = page.waitForResponse((x) => /\/publish(\?|$)/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null);
            await h.window().getByRole('button', {name: b, exact: true}).click(); const x = await r;
            await h.right().getByRole('button', {name: UNPUB_RE}).first().waitFor({timeout: T}).catch(() => {}); await h.wait(1200); return {window: w, pressed: b, status: x ? x.status() : null, left: (await h.read()).left};
        };
        h.publish = async (name, o = {}) => { const p = await h.pressPublish(); if (p.opened === 'panel') { await h.snap(`${name}-panel`); await h.fillPanel(o); } await h.snap(`${name}-window`); const c = await h.confirm(); await h.snap(`${name}-done`); return {...p, ...c}; };
        h.takeBack = async (name) => {
            const b = h.right().getByRole('button', {name: UNPUB_RE}).first(); await b.waitFor({timeout: T}); await sleep(700); const label = flat(await b.innerText()); await b.click();
            const d = page.getByRole('dialog').filter({hasText: /don't want this/}).last(); await d.waitFor({timeout: T}); await d.getByRole('button', {name: label, exact: true}).click();
            await h.right().getByRole('button', {name: PUBLISH_RE}).first().waitFor({timeout: T}).catch(() => {}); await h.wait(1200); if (name) await h.snap(name); return {label, left: (await h.read()).left};
        };
        // "Create New Version"
        h.dialog = () => page.getByRole('dialog').filter({has: page.locator('select[name="versionSource"]')}).last();
        h.askVersion = async (name) => {
            const l = page.getByRole('link', {name: 'Create New Version', exact: true}).first(); await l.waitFor({state: 'visible', timeout: T}); await sleep(700); await l.click();
            await h.dialog().locator('select[name="versionStage"]').waitFor({state: 'visible', timeout: T}); await h.wait(900);
            const r = {text: flat(await h.dialog().innerText(), 700), selects: await h.dialog().locator('select').evaluateAll((e) => e.map((s) => ({name: s.name, chosen: s.selectedOptions[0]?.innerText.trim() || null, options: [...s.options].map((x) => x.innerText.trim() + (x.disabled ? ' (disabled)' : ''))})))}; if (name) await h.snap(name); return r;
        };
        h.makeVersion = async (name, {major = false, stage = null} = {}) => {
            const o = {dialog: await h.askVersion(`${name}-dialog`)}; if (stage) { await h.dialog().locator('select[name="versionStage"]').selectOption(stage); await sleep(400); } if (major) { await h.dialog().locator('select[name="versionIsMinor"]').selectOption('false'); await sleep(400); }
            const t0 = Date.now(); await h.dialog().getByRole('button', {name: 'Confirm', exact: true}).click();
            await h.dialog().waitFor({state: 'detached', timeout: T}).catch(() => { o.stillOpen = true; }); await h.wait(1800); const s = await h.snap(`${name}-made`); return {...o, ...h.since(t0), notices: s.notices, after: await h.read()};
        };
        // the pages' fields
        h.titleId = async () => { const f = page.locator('iframe[id^="titleAbstract-title-control-en"]').first(); await f.waitFor({state: 'attached', timeout: T}); const id = (await f.getAttribute('id')).replace(/_ifr$/, ''); await page.waitForFunction((i) => !!window.tinymce?.get(i)?.initialized, id, {timeout: T}).catch(() => {}); await sleep(600); return id; };
        h.title = async () => { const id = await h.titleId().catch(() => null); return id ? flat(await page.evaluate((i) => window.tinymce.get(i)?.getContent({format: 'text'}), id)) : null; };
        h.typeTitle = async (text) => { const id = await h.titleId(); await page.frameLocator(`#${id}_ifr`).locator('body').click(); await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Delete'); await page.keyboard.type(text); await sleep(500); return h.title(); };
        h.date = () => page.locator('input[name="datePublished"]').first();
        h.form = () => page.locator('[data-cy="workflow-primary-items"] form').last();
        h.save = async (name) => {
            const t0 = Date.now(); const b = h.form().getByRole('button', {name: 'Save', exact: true}).last(); if (await b.isDisabled()) { await h.snap(name); return {disabled: true}; }
            const w = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15000}).catch(() => null); await b.click(); await w; await sleep(1200); const s = await h.snap(name);
            return {...h.since(t0), notices: s.notices, errors: (await page.locator('.pkpFieldError:visible').allInnerTexts().catch(() => [])).map((x) => flat(x, 150)), footer: flat(await h.form().locator('.pkpFormPage__footer').last().innerText().catch(() => null), 250)};
        };
        h.entry = async (k, pub) => { await h.open(k, taKey(k, pub)); await h.menu(ENTRY); };
        h.setDate = async (k, value, name) => { await h.entry(k); await h.date().fill(value); await h.date().blur(); return h.save(name); };
        h.close = async () => { const d = page.getByRole('dialog').last(); const b = d.getByRole('button', {name: /^(Cancel|Close)$/}).last(); const l = flat(await b.innerText().catch(() => ''), 30) || (await b.getAttribute('arib-label').catch(() => null)); await b.click({timeout: 8000}); await h.wait(1200); return l; };
        return h;
    }

    const main = await launch(app); const guestB = await launch(app); const otherB = await launch(app);
    const M = hands(main.page, ''); const G = hands(guestB.page, 'guest-'); const O = hands(otherB.page, 'other-');
    const visit = async (c, p, name) => { const st = await G.go(cu(c, p)); await G.snap(name); return {status: st, url: strip(G.page.url()), h1: flat(await G.page.locator('h1').first().innerText().catch(() => null), 200), title: flat(await G.page.title(), 150)}; };
    const versionsList = async () => G.page.locator('.versions li, .sub_item.versions li').allInnerTexts().then((a) => a.map((x) => flat(x, 120))).catch(() => []);
    const part = async (name, fn) => {
        if (!on(name)) return; const o = {}; const t0 = Date.now();
        try { await fn(o); } catch (e) { o.FAILED = flat(e.stack || e.message, 700); log(name, 'FAILED', o.FAILED); await M.snap(`zz-failed-${name}`); }
        o.seconds = Math.round((Date.now() - t0) / 1000); fact(name, o);
    };

    try {
        // ------------------------------------------------------------------ A2
        await part('roles', async (o) => {
            const SHORT = /^(Schedule For Publication|Publish|Post the preprint|Post)$/;
            const look = async (k, l) => {
                await M.open(k, taKey(k)); const r = await M.read(); await M.snap(`ro-${l}`, {pic: false});
                const x = {header: flat(r.header, 160), heading: r.heading, left: r.left, right: r.right, createNewVersion: (r.menu || []).filter((y) => /Create New Version/.test(y)).length, menu: (r.menu || []).length};
                await M.open(k, 'workflow_5'); const b = M.page.locator('[data-cy="workflow-action-items"]').getByRole('button', {name: SHORT}); x.production = (await M.read()).actions; await M.snap(`ro-${l}-production`, {pic: false});
                if (await b.count()) { const t0 = Date.now(); await b.first().click(); await M.wait(1500); const p = await M.read(); await M.snap(`ro-${l}-pressed`, {pic: false}); x.pressed = {heading: p.heading, left: p.left, right: p.right, ...M.since(t0)}; }
                return x;
            };
            const WHO = {m2: ['m2', 'Manager'], ...(isOPS ? {} : {e2: ['e2', 'Editor']}), admin: ['admin', 'Site Administrator']};
            for (const u of Object.keys(WHO)) { await M.as(u); for (const n of S.sets) { if (u === 'admin' && n === '2') continue; for (const s of ['RU', 'RP']) o[`${WHO[u][1]}, set ${n}, ${s === 'RU' ? 'unpublished' : 'published'}`] = await look(`${s}${n}`, `${u}-${s}${n}`); } }
        });

        // ------------------------------------------------------------------ A6
        await part('dates', async (o) => {
            const reader = async (k, l) => {
                const v = await visit(S.subs[k].c, `${OP}${S.subs[k].id}`, `da-${k}-${l}`);
                const line = await G.page.evaluate(() => { const t = (e) => e.innerText.replace(/\s+/g, ' ').trim(); return [...document.querySelectorAll('.item.published, .published, .date_published, time, [class*="metrics"], [class*="Metrics"]')].filter((e) => e.getClientRects().length).map(t).filter(Boolean).slice(0, 8); });
                const since = flat(((await G.page.locator('body').innerText()).match(/[^\n]*(?:since|Updated on|Posted|Published)[^\n]*(?:\n[^\n]*\d{4}[^\n]*)?/g) || []).join(' ¦ '), 700);
                return {status: v.status, line, since, versions: await versionsList()};
            };
            for (const k of ['DT', ...(isOJS ? ['DE'] : [])]) {
                const x = {}; await M.as('mg', S.subs[k].c); x.one = await reader(k, 'one');
                await M.open(k, taKey(k)); await M.makeVersion(`da-${k}-v2`); x.twoDraft = await reader(k, 'two-draft');
                x.date2 = (await M.setDate(k, SECOND, `da-${k}-v2-date`)).writes; await M.open(k, taKey(k)); x.publish2 = (await M.publish(`da-${k}-v2`)).left; x.pubs2 = dbPubs(k); x.two = await reader(k, 'two');
                await M.open(k, taKey(k)); await M.makeVersion(`da-${k}-v3`); x.threeDraft = await reader(k, 'three-draft');
                for (const d of ['2025-01-10', '2025-05-05', '2025-10-10', '']) { const s = await M.setDate(k, d, `da-${k}-v3-${d || 'emptied'}`); x[`draft dated ${d || '(emptied)'}`] = {saved: s.writes, ...(await reader(k, `v3-${d || 'emptied'}`))}; }
                x.own = {}; for (const [n, p] of dbPubs(k).map((y) => y.split('|')[0]).entries()) { const v = await visit(S.subs[k].c, `${OP}${S.subs[k].id}/version/${p}`, `da-${k}-address-${n + 1}`); x.own[n + 1] = {status: v.status, versions: await versionsList()}; }
                await M.open(k, taKey(k)); x.publish3 = (await M.publish(`da-${k}-v3`)).left; x.pubs3 = dbPubs(k); x.three = await reader(k, 'three'); o[k === 'DE' ? 'Eidos' : 'default theme'] = x;
            }
        });

        // ------------------------------------------------------------------ A10
        await part('french', async (o) => {
            const pg = M.page; await M.as('mg', 'o'); const codes = async () => [...new Set((await rawKeys(pg)).filter((x) => !/nav#app-nav|announcer/.test(x)).map((x) => `${x.split(' @ ')[0]}${/, hidden\)$/.test(x) ? ' (hidden)' : ''}`))];
            const at = async (k, key, name) => { await pg.goto('about:blank'); await M.go(wfUrl(k, key, 'editorial', '/fr_CA')); await M.settle(); const r = await M.read(); await M.snap(name); return {heading: r.heading, left: r.left, right: r.right, header: flat(r.header, 200), codes: await codes()}; };
            const NO = /^(Annuler|Fermer|Close|Cancel|Aide|Help|\?)?$/;
            const top = () => pg.getByRole('dialog').last();
            const okButton = async () => { const b = top().getByRole('button'); const t = (await b.allInnerTexts()).map((x) => flat(x)); let i = t.length - 1; while (i >= 0 && NO.test(t[i])) i--; return {all: t, press: i < 0 ? null : t[i], locator: b.nth(Math.max(i, 0))}; };
            const press = async (name) => { const b = M.right().getByRole('button').last(); const label = flat(await b.innerText()); await b.click(); await M.wait(2500); await M.snap(name); return label; };
            const panel = async (future) => { // {OJS} "Review Publishing Details" in French
                const st = pg.locator('[data-cy="active-modal"] select[name="versionStage"]').last(); if (!(await st.isVisible().catch(() => false))) return null;
                const p = pg.locator('[data-cy="active-modal"]').filter({has: pg.locator('select[name="versionStage"]')}).last(); const said = {codes: await codes()};
                for (const r of await p.locator('input[name="assignment"]').all()) { await r.check(); await sleep(700); const sel = p.locator('select[name="issueId"]').first(); if (!(await sel.isVisible().catch(() => false))) continue; const op = sel.locator('option').filter({hasText: future ? /2030/ : /2025/}); if (await op.count()) { await sel.selectOption(await op.first().getAttribute('value')); said.assigned = true; break; } }
                if (!(await st.inputValue())) await st.selectOption(FINAL); await sleep(300); const m = p.locator('select[name="versionIsMinor"]'); if (!(await m.inputValue())) await m.selectOption('false'); await sleep(300);
                const b = p.getByRole('button', {name: 'Confirmer', exact: true}); said.buttons = (await p.getByRole('button').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean).slice(-6); await b.last().click(); await M.wait(3000); return said;
            };
            const windowFor = async (l, {future = false} = {}) => { const x = {pressed: await press(`fr-${l}-pressed`), panel: isOJS ? await panel(future) : null}; const s = await M.snap(`fr-${l}-window`); const ok = await okButton(); return {...x, text: flat(await top().innerText(), 1100), notices: s.notices, buttons: ok.all, codes: await codes(), ok}; };
            const confirm = async (w, name) => { const r = pg.waitForResponse((x) => /\/(publish|unpublish)(\?|$)/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null); const b = await okButton(); await b.locator.click(); const x = await r; await M.wait(2500); await M.snap(name); delete w.ok; return {pressed: b.press, status: x && x.status(), left: (await M.read()).left}; };
            const leave = async (w) => { delete w.ok; return w; };
            for (const [k, l] of [['OV', 'verified first'], ['OU', 'verified second'], ['FX', 'declined']]) { const landed = await at(k, taKey(k), `fr-${k}`); o[l] = {landed, window: await leave(await windowFor(k))}; }
            // one of them published in spite of the warning
            { const landed = await at('OV', taKey('OV'), 'fr-OV-2'); const w = await windowFor('OV-2'); o['published with the warning'] = {right: landed.right, done: await confirm(w, 'fr-OV-2-done')}; }
            o.entry = await at('FR', `publication_${lastPub('FR')}_${ENTRYKEY}`, 'fr-entry');
            if (!isOJS) { await M.entry('FR'); o.dateSaved = (await M.save('fr-date-before')).writes; await M.setDate('FR', FAR, 'fr-date'); }
            await at('FR', taKey('FR'), 'fr-FR'); let w = await windowFor('schedule', {future: true}); o.schedule = {window: w, done: await confirm(w, 'fr-schedule-done')}; o.scheduled = await at('FR', taKey('FR'), 'fr-scheduled');
            w = {pressed: await press('fr-unschedule'), text: flat(await top().innerText(), 500), codes: await codes()}; o.unschedule = {window: w, done: await confirm(w, 'fr-unschedule-done')};
            if (!isOJS) await M.setDate('FR', '', 'fr-date-emptied');
            await at('FR', taKey('FR'), 'fr-FR-2'); w = await windowFor('publish'); o.publish = {window: w, done: await confirm(w, 'fr-publish-done')}; o.published = await at('FR', taKey('FR'), 'fr-published');
            w = {pressed: await press('fr-unpublish'), text: flat(await top().innerText(), 500), codes: await codes()}; o.unpublish = {window: w, done: await confirm(w, 'fr-unpublish-done')}; await at('FR', taKey('FR'), 'fr-FR-3'); w = await windowFor('again'); o.again = {done: await confirm(w, 'fr-again-done')};
            // a second version, for the lines of a later version
            await M.open('FR', taKey('FR')); await M.makeVersion('fr-v2'); if (!isOJS) await M.setDate('FR', FAR, 'fr-v2-date'); await M.open('FR', taKey('FR')); await M.publish('fr-v2-schedule', {future: true}); await M.open('FR', taKey('FR')); await M.takeBack('fr-v2-unschedule'); if (!isOJS) await M.setDate('FR', '', 'fr-v2-emptied'); await M.open('FR', taKey('FR')); await M.publish('fr-v2-publish'); await M.open('FR', taKey('FR')); await M.takeBack('fr-v2-unpublish');
            await at('FR', taKey('FR'), 'fr-log-before'); await pg.locator('[data-cy="sidemodal-header"]').getByRole('button', {name: /Journal|activit|Historique|##/i}).first().click(); await M.wait(3000); await M.snap('fr-log'); o.log = {title: flat(await top().getByRole('heading').first().innerText().catch(() => null), 100), rows: (await top().locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 220)), codes: await codes()};
        });

        // ------------------------------------------------------------------ A12
        await part('refused', async (o) => {
            const pg = M.page; const sec = isOMP ? 'seriesId' : 'sectionId';
            const covers = (p) => sql(`select locale, setting_value from publication_settings where publication_id=${p} and setting_name='coverImage'`).split('\n').map((x) => flat(x, 260));
            const api = async (k, major, name, buffer, mimeType) => {
                await M.go(cu('a', '/dashboard/editorial')); await M.wait(800); const cur = await (await apiAs(pg, 'GET', `submissions/${S.subs[k].id}/publications/${S.subs[k].pub}`)).json();
                const key = await pg.evaluate(() => ({base: window.pkp.context.apiBaseUrl, csrf: window.pkp.currentUser.csrfToken}));
                const up = await (await pg.request.post(`${key.base.replace(/\/$/, '')}/temporaryFiles`, {headers: {'X-Csrf-Token': key.csrf}, multipart: {file: {name, buffer, mimeType}}, failOnStatusCode: false})).json();
                const before = dbPubs(k).length; const r = await apiAs(pg, 'POST', `submissions/${S.subs[k].id}/publications`, {version: 2, title: cur.title, abstract: cur.abstract, ...(cur[sec] ? {[sec]: cur[sec]} : {}), versionStage: FINAL, versionMajor: major, versionMinor: 0, coverImage: {en: {temporaryFileId: up.id, altText: ''}}});
                return {status: r.status(), says: flat(await r.text(), 300), gained: dbPubs(k).slice(before), cover: covers(lastPub(k))};
            };
            const box = () => pg.locator('[id$="-coverImage-control-en"], [id$="-coverImage-control"]').first();
            const seen = async () => { const f = pg.locator('.pkpFormField').filter({hasText: 'Cover Image'}).last(); return {text: flat(await f.innerText().catch(() => null), 400), buttons: (await f.getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x, 60)).filter(Boolean), img: await f.locator('img').evaluateAll((e) => e.map((i) => ({src: (i.getAttribute('src') || '').slice(-80), width: i.naturalWidth}))).catch(() => []), errors: (await f.locator('.pkpFieldError:visible').allInnerTexts().catch(() => [])).map((x) => flat(x, 200))}; };
            const path_ = () => pg.locator('[data-cy="workflow-primary-items"] input[name="urlPath"]').last();
            const errorsFoot = async () => flat(await M.form().locator('.pkpFormPage__footer').last().innerText().catch(() => null), 400);
            await M.as('mg'); const txt = Buffer.from('plain text, not an image\n');
            o.sent = {'text file': await api('RC', 2, 'notes.txt', txt, 'text/plain'), 'text named .png': await api('RD', 2, 'fake.png', txt, 'image/png'), 'PNG named .jpg': await api('RD', 3, 'cover.jpg', PIC_B, 'image/jpeg')};
            const bad = lastPub('RC'); await M.entry('RC'); o.menu = (await M.read()).menu; o.arrives = await seen(); await M.snap('rf-entry');
            // a journal's page refuses every save while no issue is chosen (the spec's fields table), so choose first
            const noIssue = async () => { if (!isOJS) return null; const r = pg.locator('[data-cy="workflow-primary-items"]').getByRole('radio', {name: "Don't Assign To An Issue"}).last(); await r.check(); await sleep(400); return r.isChecked(); };
            const change = async (value, l) => { await noIssue(); await path_().fill(value); await path_().blur(); const s = await M.save(`rf-${l}`); return {...s, box: await seen(), foot: await errorsFoot()}; };
            o.sender = await change('sender-path', 'sender-save'); await M.entry('RC'); o.senderReloaded = {path: await path_().inputValue(), box: await seen()};
            // another page of the same version
            await M.open('RC', taKey('RC')); await M.typeTitle(`Retitled ${S.t}`); o.titlePage = await M.save('rf-title-save');
            await M.as('m2'); await M.entry('RC'); o.other = {arrives: await seen(), ...(await change('other-path', 'other-save'))};
            await M.as('mg'); await M.entry('RC'); const rm = pg.locator('.pkpFormField').filter({hasText: 'Cover Image'}).last().getByRole('button', {name: 'Remove', exact: true}).first(); o.removeOffered = await rm.isVisible().catch(() => false);
            // published as it stands (RD's last), and what the visitor gets
            const live = async (k, l) => { const v = await visit('a', `${OP}${S.subs[k].id}`, `rf-${l}`); return {status: v.status, h1: v.h1, imgs: await G.page.evaluate(() => [...document.querySelectorAll('.cover_image img, .item.cover img, .cover img')].map((i) => ({src: i.getAttribute('src'), alt: i.getAttribute('alt'), width: i.naturalWidth, height: i.getBoundingClientRect().height, shown: i.getClientRects().length > 0}))), versions: await versionsList()}; };
            o.readerBefore = await live('RD', 'reader-before'); await M.open('RD', taKey('RD')); o.publish = await M.publish('rf-publish'); o.reader = await live('RD', 'reader-after');
            const lists = isOJS ? ['/issue/current', ''] : isOMP ? ['/catalog', ''] : ['/preprints', '']; o.lists = {}; for (const [i, p] of lists.entries()) { await visit('a', p, `rf-list-${i}`); o.lists[p || '/'] = await G.page.evaluate(() => [...document.querySelectorAll('.cover img, .cover_image img')].map((x) => ({src: x.getAttribute('src'), width: x.naturalWidth, shown: x.getClientRects().length > 0}))); }
            // "Remove", then "Save"
            if (o.removeOffered) { await rm.click().catch(() => {}); }
            await M.entry('RC'); const rm2 = pg.locator('.pkpFormField').filter({hasText: 'Cover Image'}).last().getByRole('button', {name: 'Remove', exact: true}).first(); if (await rm2.isVisible().catch(() => false)) { await rm2.click(); await sleep(700); } o.removed = {box: await seen(), save: await change('after-remove', 'removed-save'), stored: covers(bad)}; await M.entry('RC'); o.removedReloaded = {path: await path_().inputValue(), box: await seen()};
            // what offers to delete the version
            await M.open('RC', taKey('RC')); o.deleteControls = await pg.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]').locator('button:visible, a:visible').filter({hasText: /delete|remove/i}).allInnerTexts();
            void box; void loc;
        });

        // ------------------------------------------------------------------ A13, a category's picture
        await part('category', async (o) => {
            const {CategoriesTab} = require('../../../pages/CategoriesPages.js'); const pg = M.page; await M.as('mg'); const stored = (p) => sql(`select coalesce(image::text,'-') from categories where context_id=${S.ids.a} and path='${p}'`);
            const word = isOPS ? 'preprints' : 'catalog';
            const dir = path.join(path.isAbsolute(app.root) ? app.root : path.resolve(app.root), 'public', {ojs: 'journals', omp: 'presses', ops: 'contexts'}[app.name], String(S.ids.a)); const files = () => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => /categ/i.test(n) || /^\d+/.test(n)) : []);
            for (const [row, name, buffer, mime] of [['Solo', 'cat.png', PIC_A, 'image/png'], ['Duo', 'cat.jpg', PIC_B, 'image/jpeg'], ['Solo', 'text.png', Buffer.from('plain words'), 'image/png']]) {
                const x = {}; const tab = new CategoriesTab(pg, S.path.a); await tab.goto(); const win = await tab.openEdit(row); await M.wait(900); const t0 = Date.now();
                const rm = win.field('Cover Image').getByRole('button', {name: 'Remove', exact: true}).first(); if (await rm.isVisible().catch(() => false)) { await rm.click(); await sleep(500); }
                await win.coverInput().setInputFiles({name, buffer, mimeType: mime}); await M.wait(1500); await M.snap(`ca-${name}-chosen`); await win.root().getByRole('button', {name: 'Save', exact: true}).click(); await M.wait(2500); const s = await M.snap(`ca-${name}-saved`);
                Object.assign(x, M.since(t0), {notices: s.notices, errors: (await pg.locator('.pkpFieldError:visible').allInnerTexts().catch(() => [])).map((y) => flat(y, 200)), stored: stored(row.toLowerCase()), files: files()}); const v = await visit('a', `/${word}/category/${row.toLowerCase()}`, `ca-${name}-reader`); x.reader = {status: v.status, imgs: await G.page.evaluate(() => [...document.querySelectorAll('main img, .pkp_structure_main img')].map((i) => ({src: i.getAttribute('src').slice(-90), width: i.naturalWidth})))}; o[`${row}: ${name}`] = x;
            }
        });

        // ------------------------------------------------------------------ A18, and the "new version" task
        await part('log', async (o) => {
            const pg = M.page; await M.as('mg'); const FILESPAGE = isOMP ? 'Publication Formats' : 'Galleys';
            await M.open('LG', taKey('LG')); await M.menu(FILESPAGE); await M.snap('lo-files');
            try {
                if (isOMP) { const row = pg.locator('tr.gridRow').filter({hasText: HTML}).last(); await row.locator('a.show_extras').click(); await sleep(600); await pg.locator('tr.row_controls:visible').getByRole('link', {name: /^\s*Edit/}).last().click(); } else { const row = pg.locator('[data-cy="workflow-primary-items"] tr').filter({hasText: 'HTML'}).first(); await row.getByRole('button', {name: /More Actions/}).click(); await sleep(500); await pg.getByRole('menuitem', {name: 'Edit', exact: true}).click(); }
                await M.wait(2500); await M.snap('lo-edit'); const up = pg.locator('[id^="component-grid-files-dependent"]').getByRole('link', {name: /Upload/}).first(); await up.waitFor({timeout: T}); await up.click(); await M.wait(2000);
                const d = pg.getByRole('dialog').last(); const g = d.locator('select[id^="genreId"]').first(); await g.waitFor({timeout: T}); await g.selectOption({label: 'Image'}); await sleep(600); await d.locator('input[type="file"]').first().setInputFiles({name: 'figure.png', buffer: PIC_B, mimeType: 'image/png'}); await M.wait(2500);
                for (const b of ['Continue', 'Continue', 'Complete']) { await d.getByRole('button', {name: b, exact: true}).last().click(); await M.wait(1800); } await M.snap('lo-dependent');
            } catch (e) { o.dependentFailed = flat(e.message, 400); await M.snap('lo-dependent-failed'); }
            o.files = sql(`select submission_file_id, file_id, file_stage, assoc_type, assoc_id from submission_files where submission_id=${S.subs.LG.id} order by 1`).split('\n');
            await M.open('LG', taKey('LG')); o.publish = (await M.publish('lo-publish')).left;
            const lines = async (name) => { await M.open('LG', taKey('LG')); await pg.getByRole('button', {name: 'Activity Log', exact: true}).first().click(); const d = pg.getByRole('dialog').filter({hasText: 'Activity Log & Notes'}).last(); await d.locator('tr.gridRow').first().waitFor({timeout: T}); await M.wait(1500); const more = d.getByRole('link', {name: /^\s*(All|Tout)/}); void more; await M.snap(name); return (await d.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 240)); };
            o.before = await lines('lo-before'); const last = dbLog('LG').length; const since = new Date(Date.now() - 1000);
            await M.open('LG', taKey('LG')); const v = await M.makeVersion('lo-version'); o.version = {menu: v.after.menu, notices: v.notices}; o.after = await lines('lo-after'); o.gained = dbLog('LG').slice(last); o.filesAfter = sql(`select submission_file_id, file_id, file_stage, assoc_type, assoc_id, source_submission_file_id from submission_files where submission_id=${S.subs.LG.id} order by 1`).split('\n');
            // the task and the email of the new version
            await drainJobs(app); const {TasksPanel} = require('../../../pages/NotificationsPages.js'); o.tasks = {}; o.mail = {}; o.profile = {};
            for (const [u, view] of [['au', 'mySubmissions'], ['se', 'editorial'], ['mg', 'editorial'], ...(isOPS ? [] : [['le', 'editorial']])]) {
                await O.as(u); await O.go(cu('a', `/dashboard/${view}`)); const t = new TasksPanel(O.page); await t.open(); await sleep(900); o.tasks[u] = (await t.rowTexts()).filter((x) => x.includes('LG stored') || /new version/i.test(x)).map((x) => flat(x, 240)); await O.snap(`lo-tasks-${u}`);
                const r = await app.mail._search({to: `${S.path.a}${u}@mail.test`}); const m = (r.messages || []).filter((x) => new Date(x.Created) >= since && /new version/i.test(x.Subject)); o.mail[u] = m.map((x) => x.Subject); if (m[0] && u === 'se') { const f = await app.mail.fullMessage(m[0].ID); o.mailText = flat(f.Text, 900); o.mailLinks = [...String(f.HTML).matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gs)].map((x) => `${flat(x[2].replace(/<[^>]+>/g, ''), 80)} -> ${x[1].replace(/&amp;/g, '&').replace(/^https?:\/\/[^/]+/, '').slice(0, 120)}`); }
                if (u === 'se' || u === 'au') { await O.go(cu('a', '/user/profile')); await O.page.getByRole('link', {name: 'Notifications', exact: true}).first().click().catch(() => {}); await O.wait(2500); await O.snap(`lo-profile-${u}`); o.profile[u] = (await O.page.locator('#notificationSettingsForm li, #notificationSettingsForm .section, form[id*="otification"] fieldset').allInnerTexts().catch(() => [])).map((x) => flat(x, 200)).filter((x) => /version/i.test(x)); }
            }
        });
    } finally {
        await otherB.close().catch(() => {}); await guestB.close().catch(() => {}); await main.close().catch(() => {});
    }
});
