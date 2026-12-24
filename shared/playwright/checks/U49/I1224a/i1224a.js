// U49 incidentals of 2026-12-23/24 (chunk I1224a, .reports/hk-2026-12-24/briefs/cc-U49a.md): eight rows driven on
// stable-3_5_0 (lines/stable-3_5_0/shared/playwright/checks/U49-stable-3_5_0/K1, K3, K4, K5, K6), asked here of `main`.
// Spec docs/specs/U49-publish-schedule-and-versions.md: Rules 2, 4, 6, 8, 11, 11a, 11b, 12, 17, the Fields intro of the
// entry page, the new-version email, the posted acknowledgements; register A9, A12, A13, OPS2, OPS6; U05 A16.
//
// Three scratch contexts per app and run (tag u49ia…): `a` (English; all but two parts), `f` (English and French; cover),
// `o` (ORCID on, sandbox, dummy credentials; orcid). Parts (PART=…, comma separated, default all, this order; `seed` writes
// outFile('ia-seed.json'), which the others read, so a part alone needs a seed of the same PROBE_RUN; every part changes
// its own submissions, so a second run of one needs a new seed):
//   seed      contexts, users, submissions; the second contributor's ORCID iD by SQL (ORCID's sign-in cannot complete here)
//   unsaved   a title typed and not saved, then the publish button: the window closed, then confirmed; a date typed and not
//             saved, then published ({OMP OPS} a future one, {OJS} a past one); a title typed, then "Create New Version"
//             cancelled and confirmed
//   cover     one "Save" with a good picture in one language and a PNG named .jpg in the other, both ways round, on a
//             published version (read by a visitor); then "Save" again on the same page with the bad one put right
//   orcid     two contributors with one iD, one verified: the verified one first, then second
//   mail      "A new version was created …": its link followed by the Author (signed in, then from signed out), the Section
//             Editor (Moderator) and the Layout Editor {OJS OMP}; the task notice pressed by the Author and the Section Editor
//   stale     "Create New Version" confirmed on a page left open: in a second tab (minor, minor), by a colleague (major,
//             major), on an item with no stage; what the menu then offers
//   shortcut  the Production page's publish button on a scheduled, published, declined and {OJS} "Author's Original"
//             published submission, and after "Return to Workflow"; manager and Section Editor (Moderator)
//   program   POST …/publications: `version` 2 twice; the published version's own stage and number twice; the Activity Log,
//             the side menu, "Create New Version" after it, one of them published and read by a visitor
//   apicover  (a published version of context f) A12: POST …/publications with a cover the app refuses, twice; A15: one
//             uploaded picture under two languages, by PUT and by POST; A13: PUT …/publications/{id}, the request "Save"
//             sends, with a picture under several file names
//   listing   a second version scheduled beside a published one: the window's header, every list that holds it, as manager
//             and as Author; {OMP} the daily check run on its date (lib/pkp/tools/scheduler.php test)
//   daily     {OMP} two scheduled books with the date come, the daily check run three times: each book's state, header, last log
//             lines, reader page and the Author's "Publication Published" emails
//   notices   the Production page's notices over a saved date, a schedule, an unschedule, an emptied date, a publish, an
//             unpublish; an item published from Copyediting {OJS OMP}
//   release   (after listing) the version scheduled beside the published one: {OJS} its issue published ("Publish Issue");
//             {OMP} "Unpublish" pressed on the published one, then the daily check
//   ack       {OPS} post, unpost, post again, schedule, unschedule, schedule again: every mail to a contributor
//
// Run (each app twice, PROBE_RUN=r1 then r2):
//   PROBE_RUN=r1 PROBE_FEATURE=U49 PROBE_AGENT=ccI1224a bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs shared/playwright/checks/U49/I1224a/i1224a.js
// Outputs .reports/U49/ccI1224a/: facts ia-facts-<run>-<app>.json, each screen ia-<part>-<step>-<run>-<app>.json (+ .png).
// No other script is read. No assertions: the script records.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, apiAs, cli, drainJobs, sql: kitSql} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r1';
const ALL = ['seed', 'unsaved', 'cover', 'orcid', 'mail', 'stale', 'shortcut', 'program', 'apicover', 'listing', 'daily', 'notices', 'release', 'ack'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (t, n = 600) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));
const PUBLISH_RE = /^(Schedule For Publication|Publish|Post)$/;
const UNPUB_RE = /^(Unpublish|Unpost|Unschedule)$/;
const WINDOW_RE = /Are you sure you want to|requirements must be met|requirements have been met/;
const FILES = path.join(__dirname, '../../../../..', 'apps/ojs/playwright/fixtures/files');
const md5 = (b) => crypto.createHash('md5').update(b).digest('hex').slice(0, 8);
const PIC_A = fs.readFileSync(path.join(FILES, 'profile-image-400.png')); const PIC_B = fs.readFileSync(path.join(FILES, 'figure.png'));
const KIND = {[md5(PIC_A)]: 'picture A', [md5(PIC_B)]: 'picture B'};
// a JPEG of 8 x 8 pixels
const JPG = Buffer.from('/9j/4AAQSkZJRgABAQEAYABgAAD//gA7Q1JFQVRPUjogZ2QtanBlZyB2MS4wICh1c2luZyBJSkcgSlBFRyB2ODApLCBxdWFsaXR5ID0gNjAK/9sAQwANCQoLCggNCwoLDg4NDxMgFRMSEhMnHB4XIC4pMTAuKS0sMzpKPjM2RjcsLUBXQUZMTlJTUjI+WmFaUGBKUVJP/9sAQwEODg4TERMmFRUmTzUtNU9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09P/8AAEQgACAAIAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/aAAwDAQACEQMRAD8Aw6KKK+nPnT//2Q==', 'base64');
const png = (name, buffer) => ({name, buffer, mimeType: /jpg$/.test(name) ? 'image/jpeg' : 'image/png'});
const FAR = '2031-05-04';
const ORCID = 'https://sandbox.orcid.org/0000-0002-1825-0097';

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const T0 = Date.now();
    const log = (...a) => console.log(`[ia ${RUN} ${app.name} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
    const fact = (k, v) => { record('ia-facts', {[k]: v}, {merge: true}); log(`[${k}]`, JSON.stringify(v).slice(0, 700)); };
    const sql = (q) => { try { return kitSql(app, q); } catch (e) { return `SQL ERROR ${flat(e.stderr || e.message, 300)}`; } };
    const ENTRY = isOJS ? 'Publication Settings' : isOMP ? 'Catalog Entry' : 'Preprint entry';
    const OP = isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/';
    const FINAL = isOPS ? 'AO' : 'VoR';
    const strip = (u) => (u || '').replace(/^https?:\/\/[^/]+/, '');
    const stateFile = outFile('ia-seed.json');

    // ------------------------------------------------------------------ seed
    if (on('seed')) {
        const t = tag('u49ia');
        const S = {t, path: {}, ids: {}, subs: {}};
        const people = {mg: 'manager', m2: 'manager', se: 'sectionEditor', au: 'author', ...(isOPS ? {} : {ed: 'editor', le: 'layoutEditor'})};
        const names = {mg: ['Mia', 'Manager'], m2: ['Max', 'Colleague'], se: ['Sol', 'Sectioned'], au: ['Ada', 'Author'], ed: ['Eda', 'Editor'], le: ['Lea', 'Layout']};
        for (const k of ['a', 'f', 'o']) {
            const p = `${t}${k}`;
            const c = await app.api.createContext({tag: p,
                context: {acronym: 'IA', contactName: 'Pat Principal', contactEmail: `${p}pc@mail.test`, ...(k === 'f' ? {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']} : {})},
                users: Object.entries(people).map(([u, r]) => ({username: `${p}${u}`, roles: [r], givenName: names[u][0], familyName: names[u][1]})),
                ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 1, number: 2, year: 2030}]} : {}),
                ...(k === 'o' ? {orcid: {enabled: true}} : {})});
            S.path[k] = c.path || p; S.ids[k] = c.contextId;
        }
        const PROD = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
        const live = {...PROD, published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {})};
        const sched = {...PROD, published: true, ...(isOJS ? {issue: {volume: 1, number: 2, year: 2030}} : {datePublished: FAR})};
        const staff = (c) => [{username: `${S.path[c]}se`, role: 'sectionEditor'}, ...(isOPS ? [] : [{username: `${S.path[c]}le`, role: 'layoutEditor'}])];
        const mk = async (k, spec, c = 'a') => {
            const title = `${k} stored ${t}`;
            try { const r = await app.api.createSubmission({tag: `${S.path[c]}${k}`, context: S.path[c], submitter: `${S.path[c]}au`, title, ...spec}); S.subs[k] = {c, id: r.submissionId, pub: r.publicationId, title}; } catch (e) { S.subs[k] = {error: flat(e.message, 400)}; }
        };
        await mk('UT', PROD); await mk('UD', PROD); await mk('UV', live);
        await mk('ML', {...live, participants: staff('a')});
        await mk('ST', live); await mk('SM', live); await mk('SU', PROD);
        await mk('XS', {...sched, participants: staff('a')}); await mk('XP', {...live, participants: staff('a')});
        await mk('XD', {decisions: [isOPS ? 'decline' : 'initialDecline'], participants: staff('a')});
        if (isOJS) await mk('XA', PROD);
        await mk('PG', live); await mk('LV', live);
        if (isOMP) { await mk('D1', sched); await mk('D2', sched); }
        await mk('NP', PROD); if (!isOPS) await mk('NC', {decisions: ['skipExternalReview']});
        if (isOPS) await mk('AK', {contributors: [{givenName: 'Cora', familyName: 'Contributor', email: `${t}cora@mail.test`}]});
        await mk('C1', live, 'f'); await mk('C2', live, 'f');
        const second = [{givenName: 'Cora', familyName: 'Contributor', email: `${t}cora@mail.test`}];
        await mk('OV', {...PROD, author: {orcid: '0000-0002-1825-0097', orcidIsVerified: true}, contributors: second}, 'o');
        await mk('OU', {...PROD, author: {orcid: '0000-0002-1825-0097', orcidIsVerified: false}, contributors: second}, 'o');
        // the second contributor's iD: unverified on OV, verified on OU
        for (const k of ['OV', 'OU']) {
            if (!S.subs[k].pub) continue;
            const ids = sql(`select author_id from authors where publication_id=${S.subs[k].pub} order by seq, author_id`).split('\n');
            const stored = sql(`select setting_value from author_settings where author_id=${ids[0]} and setting_name='orcid'`) || ORCID;
            const rows = [['orcid', stored], ...(k === 'OU' ? [['orcidIsVerified', '1'], ['orcidAccessToken', `00000000-1111-2222-3333-${String(ids[1]).padStart(12, '0')}`], ['orcidAccessScope', '/authenticate'], ['orcidRefreshToken', `55555555-6666-7777-8888-${String(ids[1]).padStart(12, '0')}`], ['orcidAccessExpiresOn', '2046-10-01 00:00:00']] : [])];
            for (const [n, v] of rows) sql(`insert into author_settings (author_id, locale, setting_name, setting_value) values (${ids[1]}, '', '${n}', '${v}')`);
            S.subs[k].authors = sql(`select a.seq, a.author_id, a.email, coalesce(max(s.setting_value) filter (where s.setting_name='orcid'),'-'), count(*) filter (where s.setting_name='orcidAccessToken') from authors a left join author_settings s on s.author_id=a.author_id where a.publication_id=${S.subs[k].pub} group by 1,2,3 order by 1,2`).split('\n');
        }
        fs.writeFileSync(stateFile, JSON.stringify(S, null, 2));
        note(`ccI1224a [${app.name}] ${RUN}: scratch contexts ${S.path.a} (all parts), ${S.path.f} (English and French), ${S.path.o} (ORCID on); ${Object.entries(S.subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}; users {context}{mg,m2,se,au,ed,le}`);
        fact('seed', S);
    }
    if (PARTS.length === 1 && on('seed')) return;
    const S = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    const cu = (c, p = '') => app.url(`/index.php/${S.path[c]}${p}`);
    const dbPubs = (k) => sql(`select publication_id, status, coalesce(version_stage,'-'), coalesce(version_major::text,'-'), coalesce(version_minor::text,'-'), ${isOJS ? "coalesce(issue_id::text,'-')" : "'-'"}, coalesce(date_published::text,'-') from publications where submission_id=${S.subs[k].id} order by publication_id`).split('\n');
    const dbSub = (k) => sql(`select status, stage_id, current_publication_id from submissions where submission_id=${S.subs[k].id}`);
    const dbTitles = (k) => sql(`select publication_id, setting_value from publication_settings where setting_name='title' and locale='en' and publication_id in (select publication_id from publications where submission_id=${S.subs[k].id}) order by 1`).split('\n');
    const dbLog = (k) => sql(`select e.log_id, e.message, coalesce(u.username,'-') from event_log e left join users u on u.user_id=e.user_id where e.assoc_type=1048585 and e.assoc_id=${S.subs[k].id} order by e.log_id`).split('\n');
    const daily = () => { const r = cli(app, 'lib/pkp/tools/scheduler.php', ['test', '--name=PKP\\task\\PublishSubmissions']); return {code: r.code, out: flat(r.stdout, 300), err: flat(r.stderr, 1800)}; };
    const wfUrl = (k, key, view = 'editorial') => cu(S.subs[k].c, `/dashboard/${view}?workflowSubmissionId=${S.subs[k].id}${key ? `&workflowMenuKey=${key}` : ''}`);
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
        h.snap = async (name, {pic = true} = {}) => { let s; try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 200), text: {}}; } record(`ia-${prefix}${name}`, s); if (pic) await shot(page, `ia-${prefix}${name}`).catch(() => {}); return s; };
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
        h.close = async () => { const d = page.getByRole('dialog').last(); const b = d.getByRole('button', {name: /^(Cancel|Close)$/}).last(); const l = flat(await b.innerText().catch(() => ''), 30) || (await b.getAttribute('aria-label').catch(() => null)); await b.click({timeout: 8000}); await h.wait(1200); return l; };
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
        // -------------------------------------------------------------- row 1
        await part('unsaved', async (o) => {
            await M.as('mg');
            // a title, the publish flow left, then confirmed
            await M.open('UT', taKey('UT')); await loc(M.page, 'Title & Abstract: Save', M.form().getByRole('button', {name: 'Save', exact: true}).last());
            o.typed = await M.typeTitle('Typed and not saved'); let t0 = Date.now(); o.press = await M.pressPublish(); await M.snap('un-press');
            if (o.press.opened === 'panel') { o.panelText = flat(await M.panel().innerText(), 900); await M.panel().getByRole('button', {name: 'Cancel', exact: true}).click(); await M.wait(1200); o.panelLeft = {title: await M.title()}; await M.snap('un-panel-left'); if ((await M.title()) !== o.typed) o.retyped = await M.typeTitle('Typed and not saved'); await M.pressPublish(); await M.fillPanel(); }
            o.window = await M.readWindow(); await M.snap('un-window'); o.closedBy = await M.close(); o.windowLeft = {title: await M.title(), db: dbTitles('UT')}; await M.snap('un-window-left');
            if (o.windowLeft.title !== o.typed) o.retyped2 = await M.typeTitle('Typed and not saved');
            const p = await M.pressPublish(); if (p.opened === 'panel') await M.fillPanel(); o.window2 = await M.readWindow(); o.confirm = await M.confirm(); const s = await M.snap('un-published');
            o.after = {title: await M.title(), db: dbTitles('UT'), pubs: dbPubs('UT'), notices: s.notices, ...M.since(t0)}; await M.page.reload(); await M.settle(); o.reloaded = await M.title(); await M.snap('un-reloaded'); o.reader = await visit('a', `${OP}${S.subs.UT.id}`, 'un-UT');
            // a date
            const D = isOJS ? '2020-02-02' : FAR; await M.entry('UD'); await M.date().fill(D); await M.date().blur(); await M.snap('un-date-typed'); t0 = Date.now(); const q = await M.pressPublish();
            o.date = {typed: D, press: q}; if (q.opened === 'panel') await M.fillPanel(); await M.snap('un-date-window'); o.date.confirm = await M.confirm(); await M.snap('un-date-published'); o.date.field = await M.date().inputValue().catch(() => 'no box'); o.date.pubs = dbPubs('UD'); o.date.sub = dbSub('UD'); Object.assign(o.date, M.since(t0));
            await M.page.reload(); await M.settle(); await M.menu(ENTRY); o.date.reloaded = await M.date().inputValue().catch(() => 'no box'); o.date.left = (await M.read()).left; await M.snap('un-date-reloaded'); o.date.reader = await visit('a', `${OP}${S.subs.UD.id}`, 'un-UD');
            // "Create New Version"
            await M.open('UV', taKey('UV')); const v = {}; v.typed = await M.typeTitle('Typed before the new version'); t0 = Date.now(); v.dialog = await M.askVersion('un-version-dialog'); await M.dialog().getByRole('button', {name: 'Cancel', exact: true}).click(); await M.wait(1200); v.cancelled = {title: await M.title()}; await M.snap('un-version-cancelled');
            if (v.cancelled.title !== v.typed) v.retyped = await M.typeTitle('Typed before the new version'); const made = await M.makeVersion('un-version'); v.made = {after: made.after, writes: made.writes, asked: made.asked, notices: made.notices}; v.newTitle = await M.title(); v.db = dbTitles('UV'); await M.open('UV', taKey('UV', S.subs.UV.pub)); v.oldTitle = await M.title(); await M.snap('un-version-old'); o.version = v;
        });

        // -------------------------------------------------------------- row 2
        await part('cover', async (o) => {
            await M.as('mg', 'f'); const pg = M.page;
            const box = (l) => pg.locator(`[id$="-coverImage-control-${l}"]`).first();
            const put = async (l, f) => {
                const rm = box(l).getByRole('button', {name: 'Remove', exact: true}).first(); if ((await rm.count()) && (await rm.isVisible())) { await rm.click(); await sleep(600); }
                const up = pg.waitForResponse((r) => /temporaryFiles/.test(r.url()) && r.request().method() !== 'GET', {timeout: 12000}).catch(() => null); await box(l).locator('input[type="file"]').first().setInputFiles(f); const r = await up; await M.wait(700); return r ? r.status() : 'nothing sent';
            };
            const french = async () => { if (!(await box('fr_CA').isVisible().catch(() => false))) { await pg.locator('.pkpFormLocales button:visible').filter({hasText: /French/}).first().click(); await sleep(900); } };
            const covers = (k) => sql(`select locale, setting_value from publication_settings where publication_id=${S.subs[k].pub} and setting_name='coverImage' order by locale`).split('\n').map((x) => flat(x, 260));
            const dir = path.join(path.isAbsolute(app.root) ? app.root : path.resolve(app.root), 'public', {ojs: 'journals', omp: 'presses', ops: 'contexts'}[app.name], String(S.ids.f));
            const files = (k) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => n.startsWith(`submission_${S.subs[k].id}_`)).sort().map((n) => `${n}: ${KIND[md5(fs.readFileSync(path.join(dir, n)))] || 'other'}`) : [`no folder ${dir}`]);
            const shown = async () => ({en: await box('en').locator('img').first().evaluate((i) => `${(i.getAttribute('src') || '').slice(0, 5) === 'data:' ? 'data:' : i.getAttribute('src').replace(/^.*\//, '').replace(/\?.*/, '')} ${i.naturalWidth}px`).catch(() => null), fr: await box('fr_CA').locator('img').first().evaluate((i) => `${(i.getAttribute('src') || '').slice(0, 5) === 'data:' ? 'data:' : i.getAttribute('src').replace(/^.*\//, '').replace(/\?.*/, '')} ${i.naturalWidth}px`).catch(() => null), errorsEn: (await box('en').locator('.pkpFieldError:visible').allInnerTexts().catch(() => [])).map((x) => flat(x, 150)), errorsFr: (await box('fr_CA').locator('.pkpFieldError:visible').allInnerTexts().catch(() => [])).map((x) => flat(x, 150))});
            const seen = async (k, l) => { const v = await visit('f', `${OP}${S.subs[k].id}`, `co-${k}-${l}`); const img = await G.page.evaluate(() => { const i = document.querySelector('.cover_image img, .item.cover img, .cover img'); return i ? {src: i.getAttribute('src').replace(/^.*\//, ''), width: i.naturalWidth} : null; }).catch(() => null); let kind = null; if (img) { const src = await G.page.evaluate(() => document.querySelector('.cover_image img, .item.cover img, .cover img').src); const b = await G.page.request.get(src).then((r) => r.body()).catch(() => null); kind = b ? KIND[md5(b)] || `other (${b.length} bytes)` : null; } return {status: v.status, img, kind}; };
            for (const [k, good, bad] of [['C1', 'en', 'fr_CA'], ['C2', 'fr_CA', 'en']]) {
                const x = {}; await M.entry(k); await french(); x.first = [await put('en', png('cover.png', PIC_A)), await put('fr_CA', png('cover-fr.png', PIC_A))]; x.firstSaved = await M.save(`co-${k}-first`); x.stored = covers(k); x.files = files(k); x.reader = await seen(k, 'before');
                await M.entry(k); await french(); x.second = {[good]: await put(good, png('new.png', PIC_B)), [bad]: await put(bad, png('new.jpg', PIC_B))}; x.mixed = await M.save(`co-${k}-mixed`); x.mixedShown = await shown(); x.mixedStored = covers(k); x.mixedFiles = files(k); x.mixedReader = await seen(k, 'mixed');
                // the bad picture put right on the same page
                x.put = await put(bad, png('right.png', PIC_B)); x.again = await M.save(`co-${k}-again`); x.againShown = await shown(); x.againStored = covers(k); x.againFiles = files(k);
                await M.entry(k); await french(); x.reloaded = await shown(); await M.snap(`co-${k}-reloaded`); x.lastReader = await seen(k, 'end'); o[`good ${good}, bad ${bad}`] = x;
            }
        });

        // -------------------------------------------------------------- row 3
        await part('orcid', async (o) => {
            await M.as('mg', 'o');
            for (const [k, l] of [['OV', 'verified first'], ['OU', 'verified second']]) {
                await M.open(k, taKey(k)); await M.menu('Contributors'); const list = flat((await M.read()).primary, 400); await M.snap(`or-${k}-contributors`); await M.menu('Title &amp; Abstract'.replace('&amp;', '&')); const p = await M.pressPublish(); if (p.opened === 'panel') await M.fillPanel(); o[l] = {stored: S.subs[k].authors, list, window: await M.readWindow()}; await M.snap(`or-${k}-window`); await M.close().catch(() => {});
            }
        });

        // -------------------------------------------------------------- row 4 (and U05 A16, OPS6)
        await part('mail', async (o) => {
            await M.as('mg'); const since = new Date(Date.now() - 1000); await M.open('ML', taKey('ML')); const made = await M.makeVersion('ma'); o.made = made.after.menu; await drainJobs(app);
            const subject = 'A new version was created'; const links = {};
            for (const u of ['au', 'se', ...(isOPS ? [] : ['le'])]) { try { const m = await app.mail.fullMessage((await app.mail.find({to: `${S.path.a}${u}@mail.test`, subject, since, timeoutMs: 20000})).ID); links[u] = [...String(m.HTML).matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gs)].map((x) => ({href: x[1].replace(/&amp;/g, '&'), text: flat(x[2].replace(/<[^>]+>/g, ''), 80)})); if (u === 'au') o.message = {subject: m.Subject, text: flat(m.Text, 700)}; } catch (e) { links[u] = flat(e.message, 200); } }
            o.links = links; const land = async (h, name) => { await sleep(1500); await h.wait(1200); const s = await h.snap(name); return {url: strip(h.page.url()), says: flat(s.text && (s.text.dialog || s.text.main), 350)}; };
            const first = (u) => Array.isArray(links[u]) && links[u].find((l) => !/unsubscribe/i.test(l.href)); o.followed = {};
            for (const u of Object.keys(links)) { if (!first(u)) continue; await O.as(u); await O.go(first(u).href); o.followed[u] = await land(O, `ma-link-${u}`); }
            if (first('au')) { await O.out(); await O.page.context().clearCookies(); await O.go(first('au').href); o.signedOut = await land(O, 'ma-link-signedout'); const f = O.page.locator('input#username, input[name="username"]').first(); if (await f.count()) { await f.fill(`${S.path.a}au`); await O.page.locator('input[name="password"]').first().evaluate((e) => e.removeAttribute('maxlength')); await O.page.locator('input[name="password"]').first().fill(`${S.path.a}au${S.path.a}au`); await O.page.locator('form#login button[type="submit"], form:has(input[name="username"]) button[type="submit"]').first().click(); o.signedOutThenIn = await land(O, 'ma-link-signedin'); } await O.out(); }
            const {TasksPanel} = require('../../../pages/NotificationsPages.js'); o.notice = {};
            for (const [u, view] of [['au', 'mySubmissions'], ['se', 'editorial']]) { await O.as(u); await O.go(cu('a', `/dashboard/${view}`)); const t = new TasksPanel(O.page); await t.open(); await sleep(900); const rows = (await t.rowTexts()).filter((x) => x.includes('ML stored')); await O.snap(`ma-tasks-${u}`); await t.row('ML stored').filter({hasText: /new version/i}).first().getByRole('link').first().click(); o.notice[u] = {rows, ...(await land(O, `ma-notice-${u}`))}; }
        });

        // -------------------------------------------------------------- row 5
        await part('stale', async (o) => {
            await M.as('mg');
            const offers = async () => ({menu: (await M.read()).menu, deletes: await M.page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]').locator('button:visible, a:visible').filter({hasText: /delete|remove/i}).allInnerTexts()});
            // a second tab of the same browser
            const tabPage = await main.page.context().newPage(); const B = hands(tabPage, 'tab-');
            await B.open('ST', taKey('ST')); await M.open('ST', taKey('ST')); const a = await M.makeVersion('st-ST-first'); o.tab = {first: a.after.menu, db: dbPubs('ST')}; o.tab.staleMenu = (await B.read()).menu; const b = await B.makeVersion('st-ST-second'); o.tab.second = {dialog: b.dialog, writes: b.writes, notices: b.notices, asked: b.asked, after: b.after}; o.tab.dbAfter = dbPubs('ST'); await M.open('ST', taKey('ST')); o.tab.offers = await offers(); await M.snap('st-ST-end');
            // no stage yet
            await B.open('SU', taKey('SU')); await M.open('SU', taKey('SU')); const c = await M.makeVersion('st-SU-first'); o.stageless = {first: {dialog: c.dialog, menu: c.after.menu, stillOpen: c.stillOpen}}; if (!c.stillOpen) { const d = await B.makeVersion('st-SU-second'); o.stageless.second = {dialog: d.dialog, writes: d.writes, menu: d.after.menu}; } o.stageless.db = dbPubs('SU'); await M.open('SU', taKey('SU')); o.stageless.offers = await offers(); await M.snap('st-SU-end');
            await tabPage.close();
            // a colleague in a browser of their own, both choosing "Major Revision"
            await O.as('m2'); await O.open('SM', taKey('SM')); await M.open('SM', taKey('SM')); const e = await M.makeVersion('st-SM-first', {major: true}); const f = await O.makeVersion('st-SM-second', {major: true}); o.colleague = {first: e.after.menu, second: {dialog: f.dialog, writes: f.writes, notices: f.notices, after: f.after}, db: dbPubs('SM')}; await M.open('SM', taKey('SM')); o.colleague.offers = await offers(); await M.snap('st-SM-end');
        });

        // -------------------------------------------------------------- row 6
        await part('shortcut', async (o) => {
            const SHORT = /^(Schedule For Publication|Publish|Post the preprint|Post)$/;
            const look = async (k, l) => {
                const x = {db: [dbSub(k), ...dbPubs(k)]}; await M.open(k); x.landing = await M.read(); await M.snap(`sh-${l}-landing`); x.production = await M.stage(k, `sh-${l}-production`); const b = M.page.locator('[data-cy="workflow-action-items"]').getByRole('button', {name: SHORT}); x.button = (await b.allInnerTexts()).map((y) => flat(y));
                if (x.button.length) { const t0 = Date.now(); await loc(M.page, `Production page: publish shortcut (${l})`, b); await b.first().click(); await M.wait(1500); const r = await M.read(); await M.snap(`sh-${l}-pressed`); x.pressed = {heading: r.heading, left: r.left, right: r.right, ...M.since(t0)}; } return x;
            };
            await M.as('mg');
            if (isOJS) { await M.open('XA', taKey('XA')); await M.pressPublish(); await M.fillPanel({stage: 'AO'}); o.publishedAO = await M.confirm(); }
            for (const [k, l] of [['XS', 'scheduled'], ['XP', 'published'], ['XD', 'declined'], ...(isOJS ? [['XA', 'ao-published']] : [])]) o[l] = await look(k, l);
            await M.as('se'); for (const [k, l] of [['XS', 'scheduled'], ['XP', 'published'], ['XD', 'declined']]) o[`section editor: ${l}`] = await look(k, `se-${l}`);
            await M.as('mg'); await M.open('XP'); const back = M.page.locator('[data-cy="sidemodal-header"]').getByRole('button', {name: 'Return to Workflow', exact: true}); o.returnOffered = await back.count();
            if (o.returnOffered) { await back.first().click(); await M.wait(1200); await M.snap('sh-return-dialog'); await M.page.getByRole('dialog').last().getByRole('button', {name: 'Confirm', exact: true}).click(); await M.wait(2000); o['returned to workflow'] = await look('XP', 'returned'); }
        });

        // -------------------------------------------------------------- row 7
        await part('program', async (o) => {
            await M.as(isOPS ? 'mg' : 'ed'); await M.go(cu('a', '/dashboard/editorial')); await M.wait(800); const id = S.subs.PG.id; const pg = M.page;
            const cur = await (await apiAs(pg, 'GET', `submissions/${id}/publications/${S.subs.PG.pub}`)).json(); const sec = isOMP ? 'seriesId' : 'sectionId'; const base = {title: cur.title, abstract: cur.abstract, ...(cur[sec] ? {[sec]: cur[sec]} : {})};
            o.published = {versionString: cur.versionString, stage: cur.versionStage, major: cur.versionMajor, minor: cur.versionMinor}; o.logBefore = dbLog('PG'); const since = new Date(Date.now() - 1000);
            const send = async (l, extra) => { const r = await apiAs(pg, 'POST', `submissions/${id}/publications`, {...base, ...extra}); const j = await r.json().catch(() => null); o[l] = {status: r.status(), answer: r.status() < 400 && j ? {id: j.id, status: j.status, versionString: j.versionString, stage: j.versionStage, major: j.versionMajor, minor: j.versionMinor, version: j.version} : flat(JSON.stringify(j), 300)}; };
            await send('version 2', {version: 2}); await send('version 2 again', {version: 2}); const taken = {version: 1, versionStage: cur.versionStage, versionMajor: cur.versionMajor, versionMinor: cur.versionMinor}; await send('the published number', taken); await send('the published number again', taken); await send('a number that skips ahead', {version: 1, versionStage: cur.versionStage, versionMajor: 7, versionMinor: 3});
            o.db = dbPubs('PG'); const after = dbLog('PG'); o.logGained = after.filter((x) => !o.logBefore.includes(x)); await drainJobs(app); o.mailsToAuthor = await app.mail.count({to: `${S.path.a}au@mail.test`, contains: 'PG stored', since}).catch((e) => flat(e.message));
            await M.as('mg'); await M.open('PG', taKey('PG', S.subs.PG.pub)); o.menu = (await M.read()).menu; await M.snap('pr-menu');
            await M.page.getByRole('button', {name: 'Activity Log', exact: true}).first().click(); const d = M.page.getByRole('dialog').filter({hasText: 'Activity Log & Notes'}); await d.getByText('Event', {exact: true}).first().waitFor({timeout: T}); await M.wait(1500); o.log = (await d.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 200)); await M.snap('pr-log');
            // one of the twins published on screen
            const twin = o['the published number'].answer && o['the published number'].answer.id;
            if (twin) { await M.open('PG', taKey('PG', twin)); o.twin = (await M.read()).left; o.twinPublish = await M.publish('pr-twin'); o.reader = await visit('a', `${OP}${id}`, 'pr-reader'); o.readerVersions = await versionsList(); }
            await M.open('PG', taKey('PG')); const v = await M.makeVersion('pr-next'); o.next = {selects: v.dialog.selects, menu: v.after.menu}; o.dbEnd = dbPubs('PG');
        });

        // -------------------------------------------------------------- A12, A13, A15 through the API
        await part('apicover', async (o) => {
            await M.as(isOPS ? 'mg' : 'ed', 'f'); await M.go(cu('f', '/dashboard/editorial')); await M.wait(800); const pg = M.page, id = S.subs.C2.id, pub = S.subs.C2.pub, sec = isOMP ? 'seriesId' : 'sectionId';
            const dir = path.join(path.isAbsolute(app.root) ? app.root : path.resolve(app.root), 'public', {ojs: 'journals', omp: 'presses', ops: 'contexts'}[app.name], String(S.ids.f));
            const files = () => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => n.startsWith(`submission_${id}_`)).sort().map((n) => `${n}: ${KIND[md5(fs.readFileSync(path.join(dir, n)))] || 'other'}`) : []);
            const cover = (p = pub) => sql(`select locale, setting_value from publication_settings where publication_id=${p} and setting_name='coverImage' order by locale`).split('\n').map((x) => flat(x, 260));
            const up = async (name, buffer, mimeType) => { const k = await pg.evaluate(() => ({base: window.pkp.context.apiBaseUrl, csrf: window.pkp.currentUser.csrfToken})); const r = await pg.request.post(`${k.base.replace(/\/$/, '')}/temporaryFiles`, {headers: {'X-Csrf-Token': k.csrf}, multipart: {file: {name, buffer, mimeType}}, failOnStatusCode: false}); const j = await r.json().catch(() => null); return j && j.id ? j.id : `upload ${r.status()} ${flat(JSON.stringify(j), 200)}`; };
            const say = async (r) => { const j = await r.json().catch(() => null); return {status: r.status(), says: r.status() < 400 && j ? {id: j.id, version: j.versionString, coverImage: j.coverImage} : flat(JSON.stringify(j), 300)}; };
            const cur = await (await apiAs(pg, 'GET', `submissions/${id}/publications/${pub}`)).json(); const base = {version: 2, title: cur.title, abstract: cur.abstract, ...(cur[sec] ? {[sec]: cur[sec]} : {}), versionStage: FINAL, versionMinor: 0};
            const act = async (l, fn) => { const before = files(), n = dbPubs('C2').length; const r = await say(await fn()); const after = files(), p = dbPubs('C2'); o[l] = {...r, versionsGained: p.slice(n), filesNewOrChanged: after.filter((x) => !before.includes(x)), coverNow: cover(), coverOfNew: p.length > n ? cover(lastPub('C2')) : null}; };
            const post = (major, coverImage) => apiAs(pg, 'POST', `submissions/${id}/publications`, {...base, versionMajor: major, coverImage}); const put = (coverImage) => apiAs(pg, 'PUT', `submissions/${id}/publications/${pub}`, {coverImage});
            const one = (t) => ({temporaryFileId: t, altText: ''}); const notAPicture = Buffer.from('plain text, not an image\n');
            let t = await up('notes.txt', notAPicture, 'text/plain'); await act('A12 text cover', () => post(2, {en: one(t)}));
            t = await up('again.jpg', PIC_B, 'image/jpeg'); await act('A12 PNG named .jpg', () => post(3, {en: one(t)}));
            for (const [name, buffer, mime] of [['cover.png', PIC_A, 'image/png'], ['cover.jpg', PIC_B, 'image/jpeg'], ['cover', PIC_B, 'image/png'], ['cover.jpeg', JPG, 'image/jpeg'], ['cover.jpe', JPG, 'image/jpeg'], ['cover.jfif', JPG, 'image/jpeg'], ['last.png', PIC_B, 'image/png']]) { t = await up(name, buffer, mime); await act(`A13 ${buffer === JPG ? 'JPEG' : 'PNG'} named ${name}`, () => put({en: one(t)})); }
            t = await up('both.png', PIC_A, 'image/png'); await act('A15 PUT', () => put({en: one(t), fr_CA: one(t)}));
            t = await up('both2.png', PIC_A, 'image/png'); await act('A15 POST', () => post(4, {en: one(t), fr_CA: one(t)}));
            await M.as('mg', 'f'); await M.open('C2', taKey('C2', pub)); o.menu = (await M.read()).menu; await M.snap('ap-menu');
        });

        // -------------------------------------------------------------- row 8, a scheduled second version
        await part('listing', async (o) => {
            const VIEWS = {mg: ['editorial', ['active', 'production', 'copyediting', 'scheduled', 'published']], au: ['mySubmissions', ['active', 'scheduled', 'published']]};
            const where = async (l) => { const x = {}; for (const [u, [base, ids]] of Object.entries(VIEWS)) { await M.as(u); x[u] = {}; for (const id of ids) { await M.go(cu('a', `/dashboard/${base}?currentViewId=${id}`)); await M.wait(700); const s = await M.snap(`li-${l}-${u}-${id}`, {pic: false}); const rows = (await M.page.getByRole('main').locator('tbody tr').allInnerTexts()).map((y) => flat(y, 260)); x[u][id] = {heading: flat(await M.page.getByRole('main').getByRole('heading').first().innerText().catch(() => null), 80), LV: rows.filter((y) => y.includes('LV stored')), XS: rows.filter((y) => y.includes('XS stored')).length, listed: rows.length}; void s; } } return x; };
            await M.as('mg'); await M.open('LV', taKey('LV')); await M.makeVersion('li'); if (!isOJS) o.dateSaved = await M.setDate('LV', FAR, 'li-date'); await M.open('LV', taKey('LV')); o.schedule = await M.publish('li-schedule', {future: true}); o.db = [dbSub('LV'), ...dbPubs('LV')];
            await M.open('LV', taKey('LV')); o.window = await M.read(); await M.snap('li-window'); await M.open('LV'); o.landing = await M.read(); o.production = await M.stage('LV', 'li-production'); o.views = await where('v'); await M.as('au'); await M.open('LV', null, 'mySubmissions'); o.author = await M.read(); await M.snap('li-author');
            o.reader = await visit('a', `${OP}${S.subs.LV.id}`, 'li-reader'); o.readerVersions = await versionsList();
            if (isOMP) {
                // the date arrives for the scheduled version, alone
                sql(`update publications set date_published=current_date where publication_id=${lastPub('LV')}`); o.due = dbPubs('LV'); o.task = daily(); o.afterTask = [dbSub('LV'), ...dbPubs('LV')];
                await M.as('mg'); await M.open('LV', taKey('LV')); o.afterTaskWindow = (await M.read()).left; await M.snap('li-after-task'); o.afterTaskReader = await visit('a', `${OP}${S.subs.LV.id}`, 'li-after-task-reader'); o.afterTaskVersions = await versionsList();
            }
        });

        // -------------------------------------------------------------- the daily check on two books whose date has come {OMP}
        if (isOMP) await part('daily', async (o) => {
            const K = ['D1', 'D2']; const state = () => Object.fromEntries(K.map((k) => [k, [dbSub(k), ...dbPubs(k)]]));
            const mails = async () => { await drainJobs(app); await sleep(2500); const r = await app.mail._search({to: `${S.path.a}au@mail.test`}); return (r.messages || []).filter((x) => /Publication Published/.test(x.Subject)).length; };
            const heads = async (l) => { const x = {}; await M.as('mg'); for (const k of K) { await M.open(k); const r = await M.read(); await M.snap(`da-${l}-${k}`); x[k] = {header: r.header, heading: r.heading, left: r.left, right: r.right, actions: r.actions, reader: (await visit('a', `${OP}${S.subs[k].id}`, `da-${l}-${k}-reader`)).status, log: dbLog(k).map((y) => y.split('|').slice(1).join('|')).slice(-3)}; } return x; };
            o.before = state(); o.mailsBefore = await mails(); for (const k of K) sql(`update publications set date_published=current_date where publication_id=${lastPub(k)}`);
            for (const n of ['1st run', '2nd run', '3rd run']) { o[n] = {task: daily(), db: state(), mails: await mails(), screens: await heads(n[0])}; }
        });

        // -------------------------------------------------------------- row 8, the Production page's notices
        await part('notices', async (o) => {
            await M.as('mg'); const boxes = async (k, l) => { await M.open(k, 'workflow_5'); await M.snap(`no-${l}`); const r = await M.read(); return {boxes: await M.page.locator('[data-cy="workflow-primary-items"] h3').allInnerTexts().then((a) => a.map((x) => flat(x, 80))), text: flat(r.primary, 420), header: r.header}; };
            o.arrives = await boxes('NP', 'NP-arrives');
            if (!isOJS) { o.dateSave = (await M.setDate('NP', '2024-03-03', 'no-NP-past')).writes; o.pastDateSaved = await boxes('NP', 'NP-past-read'); o.dateSave2 = (await M.setDate('NP', FAR, 'no-NP-date')).writes; o.dateSaved = await boxes('NP', 'NP-date-read'); }
            await M.open('NP', taKey('NP')); o.schedule = (await M.publish('no-NP-schedule', {future: true})).left; o.scheduled = await boxes('NP', 'NP-scheduled'); await M.open('NP', taKey('NP')); o.unschedule = await M.takeBack('no-NP-unschedule'); o.unscheduled = await boxes('NP', 'NP-unscheduled');
            if (!isOJS) { await M.setDate('NP', '', 'no-NP-emptied'); o.emptied = await boxes('NP', 'NP-emptied-read'); }
            await M.open('NP', taKey('NP')); o.publish = (await M.publish('no-NP-publish')).left; o.published = await boxes('NP', 'NP-published'); await M.open('NP', taKey('NP')); await M.takeBack('no-NP-unpublish'); o.unpublished = await boxes('NP', 'NP-unpublished');
            if (S.subs.NC) { const both = async (l) => { const x = {production: await boxes('NC', `NC-${l}-production`)}; await M.open('NC', 'workflow_4'); await M.snap(`no-NC-${l}-copyediting`); x.copyediting = flat((await M.read()).primary, 300); x.db = dbSub('NC'); return x; }; o.copyediting = {arrives: await both('arrives')}; await M.open('NC', taKey('NC')); o.copyediting.publish = (await M.publish('no-NC-publish')).left; o.copyediting.published = await both('published'); await M.open('NC', taKey('NC')); await M.takeBack('no-NC-unpublish'); o.copyediting.unpublished = await both('unpublished'); }
            o.stored = sql(`select type, count(*) from notifications where assoc_type=1048585 and assoc_id=${S.subs.NP.id} and user_id is null group by 1 order by 1`).split('\n');
        });

        // -------------------------------------------------------------- row 8, how the version scheduled beside a published one is released
        if (!isOPS) await part('release', async (o) => {
            await M.as('mg'); const look = async (l) => { const x = {db: [dbSub('LV'), ...dbPubs('LV')]}; await M.open('LV', taKey('LV')); const r = await M.read(); await M.snap(`re-${l}`); x.header = r.header; x.left = r.left; x.reader = await visit('a', `${OP}${S.subs.LV.id}`, `re-${l}-reader`); x.versions = await versionsList(); return x; };
            o.before = await look('before');
            if (isOJS) {
                await M.go(cu('a', '/manageIssues')); await M.wait(1200); const row = M.page.getByRole('tabpanel', {name: 'Future Issues'}).locator('tr.gridRow').filter({hasText: '2030'}).first(); await M.snap('re-issues');
                await row.locator('a.show_extras').first().click(); await sleep(700); await M.page.getByRole('link', {name: 'Publish Issue', exact: true}).locator('visible=true').first().click(); const w = M.page.getByRole('dialog').filter({has: M.page.getByRole('heading', {name: 'Publish Issue'})}).last(); await w.getByRole('button', {name: 'OK', exact: true}).waitFor({timeout: T}); await M.wait(600); await M.snap('re-issue-window'); const t0 = Date.now(); await w.getByRole('button', {name: 'OK', exact: true}).click(); await M.wait(2500); o.pressed = M.since(t0); await M.snap('re-issue-done');
            } else { await M.open('LV', taKey('LV', S.subs.LV.pub)); o.takeBack = await M.takeBack('re-unpublish'); o.afterUnpublish = await look('unpublished'); o.task = daily(); }
            o.after = await look('after');
        });

        // -------------------------------------------------------------- row 8, the acknowledgement again {OPS}
        if (isOPS) await part('ack', async (o) => {
            await M.as('mg'); const mails = async (from) => { await drainJobs(app); await sleep(2500); const out = {}; for (const to of [`${S.path.a}au@mail.test`, `${S.t}cora@mail.test`]) { const r = await app.mail._search({to}); out[to.replace(S.t, '')] = (r.messages || []).filter((x) => new Date(x.Created) >= from).map((x) => x.Subject).filter((x) => /AK|Acknowledg|publi|post|preprint/i.test(x)); } return out; };
            const act = async (l, fn) => { const from = new Date(Date.now() - 500); const r = await fn(); o[l] = {left: r.left, pressed: r.pressed || r.label, mails: await mails(from)}; };
            const post = async (l) => { await M.open('AK', taKey('AK')); return M.publish(`ac-${l}`); }; const back = async () => { await M.open('AK', taKey('AK')); return M.takeBack(); };
            await act('1 post', () => post('1')); await act('2 unpost', back); await act('3 post again', () => post('3')); await act('4 unpost', back); o.date = (await M.setDate('AK', FAR, 'ac-date')).writes; await act('5 schedule', () => post('5')); await act('6 unschedule', back); await act('7 schedule again', () => post('7')); o.db = dbPubs('AK'); o.log = dbLog('AK');
        });
    } finally {
        await otherB.close().catch(() => {}); await guestB.close().catch(() => {}); await main.close().catch(() => {});
    }
});
