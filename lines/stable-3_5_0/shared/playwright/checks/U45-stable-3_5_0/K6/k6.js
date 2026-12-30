// U45 on stable-3_5_0, claim check, chunk K6: a press's chapters, publication formats and files (rows, when their DOIs are
// made, filters, marks, what readers see).
// Spec: lines/stable-3_5_0/docs/specs/U45-dois.md, Rules 45 to 54 and Settings 14; open questions v18, v19; register OMP1,
// OMP2, OMP5; retired OMP3, OMP4.
//
// One PART per call; every part seeds its own scratch presses (tag prefix u45k6), so a second PROBE_RUN is a fresh drive:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U45-stable-3_5_0 PROBE_AGENT=ccK6 PROBE_RUN=s1 PART=<part> \
//     node bin/probe.js omp lines/stable-3_5_0/shared/playwright/checks/U45-stable-3_5_0/K6/k6.js
//   rows      Rule 45, 47, Settings 14, OMP3, OMP4: a book's rows against the "Chapters" and "Publication Formats" pages, both
//             reordered; chapter and format boxes cleared and typed; a chapter's page ticked, unticked; the other roles' view
//   filerow   OMP2: a DOI typed into an empty file row, typed again, another one, the first one tried elsewhere
//   accept    Rule 48 "Upon reaching the copyediting stage": the Accept (Press Manager, Series Editor), "Send To Production",
//             a publish; a chapter's page ticked and a format added in between; kinds ticked late
//   publish   Rule 48 "Upon publication", "Never", "Assign DOIs"; Rule 53's formats at both moments
//   kinds     Rule 46, OMP1: one kind ticked alone, the badge, the two "Status" filters under "Files" alone, "Mark DOIs Needs Sync"
//   filters   Rule 51: books A to F, the four kinds, each unticked in turn, the "Registration" filters
//   pattern   Rule 49: every symbol in every box, Publisher ID, an empty box, "None" with its reader pages
//   versions  Rule 50, 52 (v18): a new version's DOIs, a changed one, a chapter and a format added in it, "Assign DOIs", the marks
//   marks     Rule 52, OMP5 (v18): kinds unticked, unpublish and publish, a file and a chapter only the newer version has
//   readers   Rules 53, 54 (v19): chapters and formats with and without a DOI on two versions, signed out; kinds, then DOIs, unticked
//   ctl       (ojs, ops) the controls: kinds offered, rows, no chapter note, the reader's page
// The script takes the app's shared lock itself and gives it up between screens (HOLD), so it runs without bin/app-lock.sh.
// No assertions: `k6-<part>` holds the facts, one screen() snapshot per screen beside them. Database reads are evidence only.
const path = require('path');
const {spawn} = require('child_process');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql} = require('../../../probe');
const {DoiSettings} = require('../../../pages/DoisPages.js');
const PART = process.env.PART || '';
const RUN = process.env.PROBE_RUN || 's0';
const T = 30_000;
const FOUR = ['publication', 'chapter', 'representation', 'file'];
const LABEL = {publication: 'Monographs', chapter: 'Chapters', representation: 'Publication Formats', file: 'Files'};
const NOTE47 = 'Chapters without a landing page cannot have a DOI.';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php/, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// The app's shared lock, given up and asked for again after a screen once held for HOLD seconds, so a waiting fix trial gets its turn.
const HOLD = 150; let holder = null, heldSince = 0, appName = null;
const take = () => new Promise((resolve, reject) => {
    if (holder) return resolve(); const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: path.join(__dirname, '../../../../../../..'), stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject); h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });

forEachApp(async (app) => {
    appName = app.name; await take();
    const isOMP = app.name === 'omp', isOJS = app.name === 'ojs';
    const facts = {};
    const fact = (k, v) => { facts[k] = v; record(`k6-${PART}`, facts); console.log(`[k6 ${PART} ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 500)); return v; };
    async function step(k, fn) {
        try { return fact(k, await fn()); } catch (e) {
            console.log(`[${PART}.${k} FAILED]`, flat(e.stack, 500));
            await snap(`zz-${k}`).catch(() => {});
            return fact(k, {FAILED: flat(e.stack, 700)});
        }
    }
    const q = (s) => { try { return sql(app, s).split('\n').filter(Boolean); } catch (e) { return [`SQL ERROR ${flat(e.message, 200)}`]; } };

    // ------------------------------------------------------------------ seeding
    const PDF = {name: 'PDF', file: 'article.pdf'};
    const TIDES = {title: 'Tides', page: true}, HARBOURS = {title: 'Harbours'}, SHOALS = {title: 'Shoals', page: true};
    const TO_COPY = {decisions: ['skipExternalReview']}, TO_PROD = {decisions: ['skipExternalReview', 'sendToProduction']};
    const LIVE = {published: true};
    async function world(key, extra = {}) {
        const p = tag(`u45k6${key}`); const {context = {}, ...rest} = extra;
        const people = [['mg', ['manager'], 'Mira', 'Manager'], ['au', ['author'], 'Ada', 'Lovelace'], ['se', ['sectionEditor'], 'Sami', 'Series'], ...(isOMP ? [['ed', ['editor'], 'Eddie', 'Editor'], ['pe', ['productionEditor'], 'Petra', 'Producer'], ['rv', ['externalReviewer'], 'Rosa', 'Reviewer']] : [])];
        const r = await app.api.createContext({tag: p, context: {name: `K6 ${key} ${p}`, acronym: 'JPK', contactName: 'K6 Contact', contactEmail: `${p}c@mail.test`, country: 'CA', ...context},
            users: people.map(([u, roles, givenName, familyName]) => ({username: `${p}${u}`, roles, givenName, familyName})), doiPrefix: '10.1234', ...(isOMP ? {enabledDoiTypes: FOUR} : {}), ...rest});
        const C = {key, path: r.path || p, id: r.contextId, subs: {}};
        fact(`seed-${key}`, {path: C.path, id: C.id, keys: rest});
        return C;
    }
    async function sub(C, key, spec = {}) {
        await sleep(1100); // the list orders by the second a work was submitted
        const r = await app.api.createSubmission({tag: `${C.path}s${Object.keys(C.subs).length}`, context: C.path, submitter: `${C.path}au`, title: `${key} book`, ...spec});
        C.subs[key] = {id: r.submissionId, pub: r.publicationId, chapters: r.chapters, formats: r.publicationFormats};
        fact(`sub-${C.key}-${key}`, C.subs[key]);
        return C.subs[key];
    }
    const keyOf = (C, id) => (Object.entries(C.subs).find(([, v]) => String(v.id) === String(id)) || [`#${id}`])[0];

    // ------------------------------------------------------------------ browser, traffic, notices
    const {page, close} = await launch(app);
    page.setDefaultTimeout(T);
    const V = await launch(app); V.page.setDefaultTimeout(T); // the signed-out reader
    let n = 0;
    async function snap(name, p = page) {
        const s = await screen(p).catch((e) => ({url: p.url(), text: {}, error: flat(e.message, 200)}));
        const f = `k6-${PART}-${String(++n).padStart(3, '0')}-${name}`;
        record(f, s); await shot(p, f).catch(() => {});
        if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); }
        return {snap: f, notices: s.notices || [], dialog: flat(s.text && s.text.dialog, 500)};
    }
    let sent = []; const questions = [];
    page.on('response', async (r) => {
        const m = r.request().method();
        if (m === 'GET' || !/\/api\/v1\//.test(r.url())) return;
        const list = sent; const e = `${r.request().headers()['x-http-method-override'] || m} ${rel(r.url()).replace(/^.*\/api\/v1/, '')} ${r.status()} ${flat(r.request().postData(), 160) || ''}`; const i = list.push(e) - 1;
        if (r.status() >= 400) list[i] = `${e} => ${flat(await r.text().catch(() => ''), 300)}`;
    });
    const took = () => { const t = sent; sent = []; return t; };
    page.on('dialog', async (d) => { questions.push(`${d.type()}: ${d.message().slice(0, 200)}`); await d.accept().catch(() => {}); });
    const cu = (C, p = '') => app.url(`/index.php/${C.path}${p}`);
    const as = async (C, who = 'mg') => { await signIn(page, who === 'admin' ? 'admin' : `${C.path}${who}`, {contextPath: C.path}); await idle(page); };
    const wait = async (ms = 700) => { await idle(page); await sleep(ms); await idle(page); };

    // ------------------------------------------------------------------ the DOIs page
    const panel = () => page.locator('.doiListPanel:visible').first();
    const row = (id) => page.locator(`[id$="-${id}"].listPanel__item--doi:visible`).first();
    async function dois(C) {
        await page.goto('about:blank'); await page.goto(cu(C, '/dois'));
        await page.locator('.doiListPanel').first().waitFor({timeout: T}).catch(() => {});
        await wait(600);
    }
    const rows = async () => page.locator('.listPanel__item--doi:visible').evaluateAll((els) => els.map((e) => ({id: e.id.replace(/^.*-/, ''),
        badge: (e.querySelector('.listPanel__itemSummary .doiListItem__itemMetadata--badge') || {}).textContent?.trim()})));
    const list = async (C) => (await rows()).map((r) => `${keyOf(C, r.id)} [${r.badge}]`);
    async function openRow(id) {
        const r = row(id); await r.waitFor({timeout: T});
        if (!(await r.locator('.listPanel__itemExpanded').count())) { await r.locator('.listPanel__itemActions button').last().click(); await sleep(400); }
    }
    const readTable = (x) => ({head: [...x.querySelectorAll('th')].map((c) => c.textContent.trim()),
        rows: [...x.querySelectorAll('tbody tr')].map((r) => { const i = r.querySelector('input'); const l = r.querySelector('td label'); return {type: l?.textContent.trim(), doi: i?.value, readonly: i?.readOnly, disabled: i?.disabled, grey: /labelDisabled/.test(l?.className || ''), color: l ? getComputedStyle(l).color : null, more: [...r.querySelectorAll('td')].slice(2).map((c) => c.textContent.trim())}; }),
        buttons: [...x.querySelectorAll('button')].map((b) => `${b.textContent.trim()}${b.disabled ? ' (grey)' : ''}`), text: x.innerText.replace(/\s+/g, ' ').trim()});
    const view = async (id) => { await openRow(id); return row(id).locator('.listPanel__itemExpanded').evaluate(readTable); };
    /** An item in short: badge, "row: DOI" lines (a greyed row marked), whether the chapter note shows. */
    const line = async (id) => { const v = await view(id); const r = (await rows()).find((x) => x.id === String(id)); return {badge: r.badge, boxes: v.rows.map((x) => `${x.type}: ${x.doi}${x.grey ? ' (grey)' : ''}`), note: v.text.includes(NOTE47), head: v.head, buttons: v.buttons}; };
    const look = async (C, key, name) => { await dois(C); const o = await line(C.subs[key].id); if (name) o.snap = (await snap(name)).snap; return o; };
    const box = (id, label) => row(id).locator('.listPanel__itemExpanded tbody tr').filter({has: page.locator('td label', {hasText: new RegExp(`^\\s*${esc(label)}\\s*$`)})}).first().locator('input');
    const rowButton = (id, name) => row(id).locator('.listPanel__itemExpanded').getByRole('button', {name, exact: true});
    async function edit(id, values, name) {
        await openRow(id); await rowButton(id, 'Edit').click(); await sleep(250);
        for (const [l, v] of Object.entries(values)) await box(id, l).fill(v);
        took(); await rowButton(id, 'Save').click(); await rowButton(id, 'Edit').waitFor({timeout: 15000}).catch(() => {}); await wait(500);
        const s = await snap(name); return {notices: s.notices, sent: took(), dialog: s.dialog, snap: s.snap, atOnce: await line(id)};
    }
    /** Type and read again after a reload. */
    const type = async (C, key, values, name, {fresh = true} = {}) => { if (fresh) await dois(C); const o = await edit(C.subs[key].id, values, name); o.reloaded = await look(C, key, `${name}-reloaded`); return o; };
    const filterButton = (name) => panel().locator('.listPanel__sidebar button.pkpFilter__label').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)}).first();
    async function filters(C, which, shoot = '') {
        const out = {}; for (const f of which) { await dois(C); await filterButton(f).click(); await wait(500); out[f] = await list(C); if (shoot) await snap(`${shoot}-${f.replace(/\W/g, '')}`); } return out;
    }
    const STATUS = ['Needs DOI', 'DOI Assigned'], REG = ['Unregistered', 'Submitted', 'Registered', 'Has Error', 'Needs Sync'];
    async function search(C, phrase) { await dois(C); const b = panel().locator('input[type="search"]'); await b.fill(phrase); await b.press('Enter'); await wait(900); return list(C); }
    const windowText = async () => (await page.getByRole('dialog').allInnerTexts().catch(() => [])).map((x) => flat(x, 700));
    async function bulk(C, label, keys, name) {
        await dois(C); for (const k of keys) await row(C.subs[k].id).locator('input[type="checkbox"]').first().check();
        await panel().getByRole('button', {name: 'Bulk Actions'}).click(); await sleep(350);
        await page.locator('.pkpDropdown__action:visible').filter({hasText: new RegExp(`^\\s*${label}\\s*$`)}).first().click();
        const d = page.getByRole('dialog').last(); await d.waitFor({timeout: T}); await page.locator('.pkpDropdown__action:visible').first().waitFor({state: 'detached', timeout: 10000}).catch(() => {});
        took(); await d.getByRole('button', {name: label, exact: true}).click(); await wait(1000);
        const s = await snap(name); const o = {sent: took(), notices: s.notices, window: await windowText(), list: await list(C), snap: s.snap};
        const ok = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last(); if (await ok.count()) { await ok.click(); await sleep(600); }
        return o;
    }

    // ------------------------------------------------------------------ Settings › Distribution › "DOIs" › "Setup"
    const setup = (C) => new DoiSettings(page, C.path);
    async function kinds(C, want, name) {
        const s = setup(C); await page.goto('about:blank'); await s.goto('Setup'); await wait(300);
        for (const k of FOUR) await s.kindBox(LABEL[k]).setChecked(want.includes(k));
        const r = await s.pressSave(s.setup); await wait(500); if (name) await snap(name);
        return {status: r.status(), body: r.status() >= 400 ? flat(await r.text(), 300) : undefined, shown: (await s.kinds()).filter((k) => k.checked).map((k) => k.label)};
    }
    /** The badge a book reads with each kind ticked alone: the one place a row's status shows. The kinds are put back to `back`. */
    async function badges(C, keys, back = FOUR, name = 'badges') {
        const o = {}; for (const k of FOUR) { await kinds(C, [k]); await dois(C); o[LABEL[k]] = (await list(C)).filter((x) => keys.some((y) => x.startsWith(`${y} [`))); await snap(`${name}-${k}`); } await kinds(C, back); return o;
    }

    // ------------------------------------------------------------------ the workflow window
    const wf = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const region = (x) => wf().locator(`[data-cy="workflow-${x}"]`);
    const body = () => region('primary-items');
    const buttons = async (l) => ((await l.count()) ? (await l.first().getByRole('button').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean) : []);
    async function openWf(C, key) {
        await page.goto('about:blank'); await page.goto(cu(C, `/dashboard/editorial?workflowSubmissionId=${C.subs[key].id}`)); await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: T}).catch(() => {}); await wait(500);
    }
    const entry = async (name) => { await wf().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)}).last().click(); await wait(900); };
    const at = async (C, key, name = 'Title & Abstract', version = null) => { await openWf(C, key); await entry(name); if (version) await choose(version); };
    const right = (name) => region('controls-right').getByRole('button', {name, exact: true});
    const left = async () => flat(await region('controls-left').innerText().catch(() => null), 160);
    const dialogButton = (name) => page.locator('[data-cy="dialog"]').last().getByRole('button', {name, exact: true});
    const choose = async (k) => { await region('controls-left').locator('button[aria-haspopup="menu"]').last().click(); await sleep(400); await page.getByRole('menuitem').nth(k - 1).click(); await wait(1200); };
    async function newVersion(C, key) { await at(C, key); await right('Create New Version').click(); await dialogButton('Yes').waitFor({timeout: T}); await dialogButton('Yes').click(); await wait(2500); await at(C, key); return left(); }
    async function publish(C, key, name, version = null) {
        await at(C, key, 'Title & Abstract', version); const o = {offered: await buttons(region('controls-right'))}; const b = ['Publish', 'Schedule For Publication'].find((x) => o.offered.includes(x)); await right(b).click(); await wait(1500);
        const win = page.locator('.pkpWorkflow__publishModal').last(); await win.waitFor({timeout: T}); o.window = flat(await win.innerText(), 200);
        const w = page.waitForResponse((r) => /\/publish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null); await win.locator('.pkpFormPage__footer button').last().click(); const r = await w; o.status = r && r.status(); await wait(1500); await snap(name); o.left = await left(); return o;
    }
    async function unpublish(C, key, name, version = null) {
        await at(C, key, 'Title & Abstract', version); await right('Unpublish').click(); await dialogButton('Unpublish').waitFor({timeout: T});
        const w = page.waitForResponse((r) => /\/unpublish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null); await dialogButton('Unpublish').click(); const r = await w; await wait(1500); await snap(name); return {status: r && r.status(), left: await left()};
    }
    async function decide(C, key, stage, button, name) {
        await openWf(C, key); if (stage) await entry(stage); const o = {offered: await buttons(region('action-items'))}; const b = region('action-items').getByRole('button', {name: button, exact: true}).first(); if (!(await b.count())) return {...o, missing: button};
        await b.click(); await page.waitForURL(/decision\/record/, {timeout: 60000}); const rec = page.getByRole('button', {name: 'Record Decision', exact: true}).first();
        for (let i = 0; i < 8; i++) {
            await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'hidden', timeout: T}).catch(() => {}); await wait(500);
            if (await rec.isVisible().catch(() => false)) break;
            const skip = page.getByRole('button', {name: 'Skip this email', exact: true});
            if (await skip.isVisible().catch(() => false)) await skip.click(); else await page.getByRole('button', {name: 'Continue', exact: true}).click();
        }
        await rec.click(); await wait(2500); const s = await snap(name); o.after = s.dialog; o.db = q(`select stage_id, status from submissions where submission_id=${C.subs[key].id}`); return o;
    }

    // ------------------------------------------------------------------ the "Chapters" page and its window
    const chapterLinks = () => body().locator('a.pkp_linkaction_editChapter');
    const chapterList = async () => (await chapterLinks().allInnerTexts()).map((x) => flat(x, 80));
    const form = () => page.locator('form#editChapterForm').last();
    const cwin = () => page.locator('[role="dialog"]').filter({has: page.locator('form#editChapterForm')}).last();
    const pageBox = () => form().locator('input[name="isPageEnabled"]');
    async function chapterWindow(C, key, title, version = null) {
        await at(C, key, 'Chapters', version); if (title) await chapterLinks().filter({hasText: title}).first().click(); else await body().getByRole('link', {name: 'Add Chapter', exact: true}).first().click();
        await form().locator('input[name="title[en]"]').waitFor({timeout: T}); await wait(900);
    }
    const boxRead = async () => ({ticked: await pageBox().isChecked(), enabled: await pageBox().isEnabled(), label: flat(await form().locator('label').filter({has: pageBox()}).first().innerText().catch(() => null), 200) || flat(await pageBox().locator('xpath=ancestor::li[1]').innerText().catch(() => null), 200), heading: await form().getByText('Chapter Page', {exact: true}).count(), note: await form().getByText('(This chapter will always be shown on its own page because it has a DOI.)').count()});
    async function chapter(C, key, title, {tick, add = null, name, version = null}) {
        await chapterWindow(C, key, title, version); if (add) { await form().locator('input[name="title[en]"]').fill(add); await form().locator('input[name="title[en]"]').blur(); }
        const o = {opened: await boxRead(), snap: (await snap(`${name}-window`)).snap}; if (tick !== undefined && o.opened.enabled) await pageBox().setChecked(tick); await sleep(200);
        const w = page.waitForResponse((r) => /update-chapter/i.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
        await form().getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await wait(1500); o.status = r && r.status(); o.open = await form().isVisible().catch(() => false);
        o.after = await snap(name); o.list = await chapterList(); return o;
    }

    // ------------------------------------------------------------------ the "Publication Formats" page
    const formatPage = () => { const {PublicationFormatsPage} = require(path.join(app.suiteDir, 'pages', 'PublicationFormatPages.js')); return new PublicationFormatsPage(page, 'x'); };
    async function formats(C, key, version = null) { await at(C, key, 'Publication Formats', version); await body().locator('[id^="component-grid-catalogentry-publicationformatgrid"]').first().waitFor({timeout: T}); await wait(500); return formatPage(); }
    const formatList = async (p) => (await p.formatLabels().allInnerTexts()).map((x) => flat(x, 80));
    async function addFormat(C, key, name, {file = false, snapAs, version = null} = {}) {
        const p = await formats(C, key, version); const w = await p.openAdd(); await w.typeName(name); await w.ok(); await wait(700);
        if (file) await p.uploadWithChangeFile(name, path.join(app.suiteDir, 'fixtures', 'files', 'article.pdf')); await wait(500);
        return {list: await formatList(p), grid: flat(await p.grid().innerText(), 500), ...(await snap(snapAs))};
    }
    async function formatStatus(C, key, format, linkText, title, name) {
        const p = await formats(C, key); const o = {before: flat(await p.formatRow(format).innerText(), 200)}; const w = await p.openStatus(p.formatRow(format), linkText, title);
        o.window = flat(await w.dialog().innerText(), 300); await w.ok(); await wait(900); o.after = flat(await p.formatRow(format).innerText(), 200); o.snap = (await snap(name)).snap; return o;
    }

    // ------------------------------------------------------------------ evidence beside the screen, and the reader's pages
    const S = `coalesce(d.doi,'-')||' s'||coalesce(d.status::text,'-')`;
    const db = (id) => q(`select 'v'||p.version, 1, 'own', ${S} from publications p left join dois d on d.doi_id=p.doi_id where p.submission_id=${id}
        union all select 'v'||p.version, 2, coalesce((select setting_value from submission_chapter_settings t where t.chapter_id=c.chapter_id and t.setting_name='title' limit 1),'?'), ${S} from publications p join submission_chapters c on c.publication_id=p.publication_id left join dois d on d.doi_id=c.doi_id where p.submission_id=${id}
        union all select 'v'||p.version, 3, 'Format '||coalesce((select setting_value from publication_format_settings t where t.publication_format_id=f.publication_format_id and t.setting_name='name' limit 1),'?'), ${S} from publications p join publication_formats f on f.publication_id=p.publication_id left join dois d on d.doi_id=f.doi_id where p.submission_id=${id}
        union all select 'v'||p.version, 4, 'File '||coalesce((select setting_value from publication_format_settings t where t.publication_format_id=f.publication_format_id and t.setting_name='name' limit 1),'?'), ${S} from publications p join publication_formats f on f.publication_id=p.publication_id join submission_files sf on sf.assoc_type=521 and sf.assoc_id=f.publication_format_id left join dois d on d.doi_id=sf.doi_id where p.submission_id=${id} order by 1,2,3`);
    const dbOf = (C, key) => db(C.subs[key].id);
    const pubs = (id) => q(`select publication_id from publications where submission_id=${id} order by publication_id`);
    async function readBook(url, name) {
        const p = V.page; const r = await p.goto(url); await idle(p); const s = await snap(name, p);
        const o = await p.evaluate(() => {
            const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const x = (a) => (a ? a.getAttribute('href').replace(/^https?:\/\/[^/]+\/index\.php\/[^/]+/, '') : null);
            return {own: [...document.querySelectorAll('.main_entry > .item.doi')].map(t), toc: [...document.querySelectorAll('.item.chapters li')].map((l) => ({title: t(l.querySelector('.title')), link: x(l.querySelector(':scope > a')), doi: t(l.querySelector('.doi')), doiLink: l.querySelector('.doi a')?.getAttribute('href') || null})),
                files: [...document.querySelectorAll('.entry_details .item.files a')].map(t), blocks: [...document.querySelectorAll('.item.publication_format')].map((b) => ({text: t(b), head: b.querySelector('h2')?.textContent.replace(/\s+/g, ' ').trim(), doi: b.querySelector('a[href*="doi.org"]')?.getAttribute('href') || null})), all: [...new Set([...document.querySelectorAll('a[href*="doi.org/"]')].map((a) => a.getAttribute('href')))]};
        });
        return {status: r.status(), at: rel(p.url()), snap: s.snap, ...o, html: await p.content()};
    }
    async function readChapter(url, name) {
        const p = V.page; const r = await p.goto(url); await idle(p); const s = await snap(name, p);
        return {status: r.status(), at: rel(p.url()), snap: s.snap, ...(await p.evaluate(() => { const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); return {title: t(document.querySelector('h1.title, h1')), doi: [...document.querySelectorAll('.item.doi')].map(t), all: [...document.querySelectorAll('a[href*="doi.org/"]')].map((a) => a.getAttribute('href'))}; }))};
    }
    /** A book's page and every linked chapter's page on each version, signed out. `look` is text whose presence in the page's source is told. */
    async function readers(C, key, name, {chaptersToo = true, find = []} = {}) {
        const o = {}; const id = C.subs[key].id;
        for (const [i, pub] of pubs(id).entries()) {
            const b = await readBook(cu(C, `/catalog/book/${id}/version/${pub}`), `${name}-v${i + 1}`); b.found = find.filter((x) => b.html.includes(x)); delete b.html; b.chapters = {};
            if (chaptersToo) for (const c of b.toc.filter((x) => x.link)) b.chapters[c.title] = await readChapter(cu(C, c.link), `${name}-v${i + 1}-${c.title}`);
            o[`v${i + 1}`] = b;
        }
        return o;
    }

    const PARTS = {
        async rows() {
            const D = await world('rd', {enabledDoiTypes: undefined}); await as(D);
            await step('setup-new-press', async () => { const s = setup(D); await s.goto('Setup'); await wait(300); const o = {kinds: await s.kinds(), versioning: await s.setup.getByText('DOI Versioning').count(), formats: await s.setup.getByRole('radio').count(), ...(await snap('setup-new-press'))}; o.text = flat(await s.setup.innerText(), 1200); return o; });
            const C = await world('ro', {doiCreationTime: 'publication'}); await sub(C, 'Rows', {...LIVE, chapters: [TIDES, HARBOURS, SHOALS], publicationFormats: [PDF, {name: 'EPUB'}, {name: 'Audio', file: 'article.pdf'}]});
            const id = C.subs.Rows.id; await as(C);
            const both = async (name) => { const o = {}; await at(C, 'Rows', 'Chapters'); o.chapters = await chapterList(); await snap(`${name}-chapters`); const p = await formats(C, 'Rows'); o.formats = await formatList(p); await snap(`${name}-formats`); o.view = await look(C, 'Rows', `${name}-dois`); return o; };
            await step('r0-order', () => both('r0'));
            await step('r0-raw', async () => { await dois(C); const v = await view(id); await loc(page, 'DOIs page (press): a chapter, format or file row by its label', box(id, 'Tides')); return v; });
            for (const who of ['ed', 'pe', 'admin']) await step(`role-${who}`, async () => { await as(C, who); await dois(C); const ok = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last(); const o = {}; if (await ok.count()) { o.window = await windowText(); await ok.click(); await sleep(600); } return {...o, ...(await line(id)), ...(await snap(`role-${who}`))}; });
            await as(C);
            await step('r1-drag-chapter', async () => {
                await at(C, 'Rows', 'Chapters'); const g = body().locator('[id^="component-grid-users-chapter-chaptergrid"]').first(); const o = {before: await chapterList(), links: (await g.locator('a:visible').allInnerTexts()).map((x) => flat(x, 40))};
                await g.getByRole('link', {name: 'Order', exact: true}).click(); await sleep(700); await snap('r1-ordering'); o.ordering = (await g.locator('a:visible').allInnerTexts()).map((x) => flat(x, 40));
                o.orderable = await g.locator('tbody.orderable').count(); const cell = (t) => g.locator('tbody').filter({has: page.locator('tr.category, tr.gridRow').filter({hasText: t})}).first();
                const a = await cell('Shoals').locator('td').first().boundingBox(), b = await cell('Tides').boundingBox();
                await page.mouse.move(a.x + 8, a.y + a.height / 2); await page.mouse.down(); await sleep(300); await page.mouse.move(a.x + 10, a.y + a.height / 2 - 6, {steps: 6}); await page.mouse.move(b.x + 10, b.y + 3, {steps: 60}); await sleep(300); o.helper = await page.locator('.ui-sortable-helper').count(); await page.mouse.move(b.x + 10, b.y - 2, {steps: 6}); await page.mouse.up(); await sleep(600);
                o.dragged = await chapterList(); await snap('r1-dragged'); const w = page.waitForResponse((r) => /save-sequence/i.test(r.url()), {timeout: 10000}).catch(() => null); await g.locator('.order_finish_controls a.saveButton:visible').click(); const r = await w; o.saved = r && r.status(); await wait(900); return o;
            });
            await step('r1-order', () => both('r1'));
            await step('r2-format-saved', async () => { const p = await formats(C, 'Rows'); const w = await p.openEdit('PDF'); await w.ok(); await wait(900); return both('r2'); });
            await step('r3-chapter-renamed', async () => { await chapterWindow(C, 'Rows', 'Shoals'); await form().locator('input[name="title[en]"]').fill('Shoals & reefs'); await form().locator('input[name="title[en]"]').blur(); await form().getByRole('button', {name: 'Save', exact: true}).click(); await wait(1500); return look(C, 'Rows', 'r3-renamed'); });
            // typing
            const v = (x) => `10.1234/${C.path}.${x}`;
            await step('t0-emptied', () => type(C, 'Rows', {Tides: '', 'Format / PDF': ''}, 't0'));
            await step('t1-chapter', () => type(C, 'Rows', {Tides: v('tides')}, 't1'));
            await step('t2-format', () => type(C, 'Rows', {'Format / PDF': v('pdf')}, 't2'));
            await step('t3-changed', () => type(C, 'Rows', {Tides: v('tides2'), 'Format / PDF': v('pdf2')}, 't3'));
            // Rule 47: "Harbours" has no page and no DOI
            await step('h0-edit', async () => { await dois(C); await openRow(id); await rowButton(id, 'Edit').click(); await sleep(300); const b = box(id, 'Harbours'); const o = {all: (await view(id)).rows}; o.fill = await b.fill('10.1234/x', {timeout: 2500}).then(() => 'filled').catch((e) => flat(e.message, 120)); const bb = await b.boundingBox(); await page.mouse.click(bb.x + 30, bb.y + bb.height / 2); await page.keyboard.type('10.1234/x'); o.value = await b.inputValue(); await snap('h0-editing'); took(); await rowButton(id, 'Save').click(); await wait(600); o.sent = took(); o.notices = (await snap('h0-saved')).notices; return o; });
            await step('h1-assign-only-harbours-lacks', async () => ({before: await look(C, 'Rows'), run: await bulk(C, 'Assign DOIs', ['Rows'], 'h1-assign'), after: await look(C, 'Rows', 'h1-after')}));
            await step('h2-ticked', async () => ({win: await chapter(C, 'Rows', 'Harbours', {tick: true, name: 'h2-tick'}), view: await look(C, 'Rows', 'h2-view')}));
            await step('h3-unticked', async () => ({win: await chapter(C, 'Rows', 'Harbours', {tick: false, name: 'h3-untick'}), view: await look(C, 'Rows', 'h3-view')}));
            await step('h4-ticked-typed-unticked', async () => { await chapter(C, 'Rows', 'Harbours', {tick: true, name: 'h4-tick'}); const o = {typed: await type(C, 'Rows', {Harbours: v('harbours')}, 'h4-typed')}; o.untick = await chapter(C, 'Rows', 'Harbours', {tick: false, name: 'h4-untick'}); await chapterWindow(C, 'Rows', 'Harbours'); o.again = await boxRead(); await snap('h4-window-again'); o.view = await look(C, 'Rows', 'h4-view'); return o; });
            await step('h5-doi-cleared', async () => ({typed: await type(C, 'Rows', {Harbours: ''}, 'h5-cleared'), win: await (async () => { await chapterWindow(C, 'Rows', 'Harbours'); const o = await boxRead(); await snap('h5-window'); return o; })()}));
            // Settings 14: a new chapter's window; left once with the box ticked and nothing saved
            await step('s0-add-window', async () => { await chapterWindow(C, 'Rows', null); const o = {read: await boxRead(), text: flat(await form().innerText(), 900), ...(await snap('s0-add'))}; await form().locator('input[name="title[en]"]').fill('Left behind'); await pageBox().check(); await pageBox().blur(); const k = questions.length; await cwin().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1800); o.asked = questions.slice(k); o.stillOpen = await form().isVisible().catch(() => false); await snap('s0-left'); await at(C, 'Rows', 'Chapters'); o.list = await chapterList(); return o; });
            await step('s1-added-unticked', async () => ({win: await chapter(C, 'Rows', null, {add: 'Coda', name: 's1-add'}), view: await look(C, 'Rows', 's1-view')}));
            await step('s2-no-harbours-left', async () => { await chapter(C, 'Rows', 'Coda', {tick: true, name: 's2-coda'}); await chapter(C, 'Rows', 'Harbours', {tick: true, name: 's2-harbours'}); return look(C, 'Rows', 's2-view'); });
        },

        async filerow() {
            const C = await world('fr', {doiCreationTime: 'never'}); await sub(C, 'File', {...LIVE, publicationFormats: [PDF], chapters: [TIDES]}); await sub(C, 'Other', {...LIVE, publicationFormats: [PDF]});
            const W = await world('fw', {doiCreationTime: 'never'}); await sub(W, 'Far', LIVE); await as(C); const id = C.subs.File.id; const v = (x) => `10.1234/${C.path}.${x}`; const F = 'PDF / article.pdf';
            await step('f0', () => look(C, 'File', 'f0'));
            await step('f1-typed', async () => { await dois(C); return {...(await edit(id, {[F]: v('one')}, 'f1')), db: dbOf(C, 'File')}; });
            await step('f2-same-again', async () => ({...(await edit(id, {[F]: v('one')}, 'f2')), db: dbOf(C, 'File')}));
            await step('f3-another', async () => ({...(await edit(id, {[F]: v('two')}, 'f3')), db: dbOf(C, 'File')}));
            await step('f4-reloaded', async () => ({...(await look(C, 'File', 'f4')), dois: q(`select doi_id, doi, status from dois where context_id=${C.id} order by doi_id`)}));
            await step('f5-first-elsewhere', async () => ({sameFile: await type(C, 'File', {[F]: v('one')}, 'f5-file'), otherBook: await type(C, 'Other', {Monograph: v('one')}, 'f5-other'), searchOne: await search(C, v('one')), searchTwo: await search(C, v('two'))}));
            await step('f6-other-press', async () => { await as(W); const o = await type(W, 'Far', {Monograph: v('one')}, 'f6-far'); await as(C); return o; });
            await step('f7-own-row', () => type(C, 'File', {Monograph: v('own'), Tides: v('tides')}, 'f7-own'));
            await step('f8-file-changed', async () => { const o = {changed: await type(C, 'File', {[F]: v('three')}, 'f8-changed')}; o.emptied = await type(C, 'File', {[F]: ''}, 'f8-emptied'); return o; });
            await step('f9-assigned', async () => ({run: await bulk(C, 'Assign DOIs', ['File', 'Other'], 'f9-assign'), file: await look(C, 'File', 'f9-file'), other: await look(C, 'Other', 'f9-other')}));
            await step('f10-marked', async () => ({run: await bulk(C, 'Mark DOIs Registered', ['File'], 'f10-mark'), badges: await badges(C, ['File'], FOUR, 'f10')}));
        },

        async accept() {
            const C = await world('ac', {doiCreationTime: 'copyediting'}); const book = {chapters: [TIDES, HARBOURS], publicationFormats: [PDF, {name: 'Proof', approved: false, available: false}]};
            const se = {participants: [{username: `${C.path}se`, role: 'sectionEditor'}]};
            await sub(C, 'Skip', book); await sub(C, 'Series', {...book, ...se}); await sub(C, 'Reviewed', {...book, decisions: ['sendExternalReview']}); await as(C);
            await step('a0-before', async () => { await dois(C); return {list: await list(C), db: dbOf(C, 'Skip'), ...(await snap('a0'))}; });
            await step('a1-skip', async () => ({d: await decide(C, 'Skip', null, 'Accept and Skip Review', 'a1-decision'), ...(await look(C, 'Skip', 'a1'))}));
            await step('a2-series', async () => { await as(C, 'se'); const d = await decide(C, 'Series', null, 'Accept and Skip Review', 'a2-decision'); await as(C); return {d, ...(await look(C, 'Series', 'a2'))}; });
            await step('a3-reviewed', async () => ({d: await decide(C, 'Reviewed', null, 'Accept Submission', 'a3-decision'), ...(await look(C, 'Reviewed', 'a3'))}));
            for (const k of ['Skip', 'Series']) await step(`a4-late-${k}`, async () => ({win: await chapter(C, k, 'Harbours', {tick: true, name: `a4-${k}-tick`}), fmt: await addFormat(C, k, 'EPUB', {file: true, snapAs: `a4-${k}-format`}), ...(await look(C, k, `a4-${k}`))}));
            await step('a5-to-production', async () => ({d: await decide(C, 'Skip', 'Copyediting', 'Send To Production', 'a5-decision'), ...(await look(C, 'Skip', 'a5'))}));
            await step('a6-published', async () => ({p: await publish(C, 'Series', 'a6-publish'), ...(await look(C, 'Series', 'a6'))}));
            await step('a7-page-after', async () => ({win: await chapter(C, 'Series', null, {add: 'Coda', tick: true, name: 'a7-coda'}), ...(await look(C, 'Series', 'a7'))}));
            const K = await world('ak', {doiCreationTime: 'copyediting', enabledDoiTypes: ['publication', 'file']}); await sub(K, 'Late', book); await as(K);
            await step('k0-two-kinds', async () => ({d: await decide(K, 'Late', null, 'Accept and Skip Review', 'k0-decision'), ...(await look(K, 'Late', 'k0'))}));
            await step('k1-ticked-late', async () => ({k: await kinds(K, FOUR, 'k1-kinds'), ...(await look(K, 'Late', 'k1')), needs: await filters(K, STATUS)}));
            await step('k2-assigned', async () => ({run: await bulk(K, 'Assign DOIs', ['Late'], 'k2-assign'), ...(await look(K, 'Late', 'k2'))}));
        },

        async publish() {
            const book = {chapters: [TIDES, HARBOURS], publicationFormats: [PDF, {name: 'EPUB', file: 'article.pdf', available: false}, {name: 'Print', file: 'article.pdf', approved: false}, {name: 'Proof', approved: false, available: false}]};
            const C = await world('pu', {doiCreationTime: 'publication'}); await sub(C, 'Pub', book); await as(C);
            await step('p0-accepted', async () => ({d: await decide(C, 'Pub', null, 'Accept and Skip Review', 'p0-decision'), ...(await look(C, 'Pub', 'p0'))}));
            await step('p1-production', async () => ({d: await decide(C, 'Pub', 'Copyediting', 'Send To Production', 'p1-decision'), ...(await look(C, 'Pub', 'p1'))}));
            await step('p2-published', async () => ({p: await publish(C, 'Pub', 'p2-publish'), ...(await look(C, 'Pub', 'p2'))}));
            await step('p3-harbours-ticked', async () => ({win: await chapter(C, 'Pub', 'Harbours', {tick: true, name: 'p3-tick'}), ...(await look(C, 'Pub', 'p3')), reader: await readers(C, 'Pub', 'p3-reader')}));
            await step('p4-format-added', async () => ({fmt: await addFormat(C, 'Pub', 'Audio', {file: true, snapAs: 'p4-format'}), ...(await look(C, 'Pub', 'p4'))}));
            await step('p5-assigned', async () => ({run: await bulk(C, 'Assign DOIs', ['Pub'], 'p5-assign'), ...(await look(C, 'Pub', 'p5'))}));
            await step('p6-unpublish-publish', async () => { await chapter(C, 'Pub', null, {add: 'Coda', tick: true, name: 'p6-coda'}); const u = await unpublish(C, 'Pub', 'p6-unpublish'); const a = await look(C, 'Pub', 'p6-unpublished'); return {u, a, p: await publish(C, 'Pub', 'p6-publish'), b: await look(C, 'Pub', 'p6-published')}; });
            const N = await world('pn', {doiCreationTime: 'never'}); await sub(N, 'Never', book); await sub(N, 'Unpub', {...book, ...TO_COPY}); await as(N);
            await step('n0-accepted', async () => ({d: await decide(N, 'Never', null, 'Accept and Skip Review', 'n0-decision'), ...(await look(N, 'Never', 'n0'))}));
            await step('n1-published', async () => ({p: await publish(N, 'Never', 'n1-publish'), ...(await look(N, 'Never', 'n1'))}));
            await step('n2-assigned', async () => ({run: await bulk(N, 'Assign DOIs', ['Never', 'Unpub'], 'n2-assign'), pub: await look(N, 'Never', 'n2-published'), unpub: await look(N, 'Unpub', 'n2-unpublished')}));
        },

        async kinds() {
            const C = await world('ki', {doiCreationTime: 'never'}); const book = {chapters: [TIDES, HARBOURS], publicationFormats: [PDF]}; const v = (x) => `10.1234/${C.path}.${x}`; const F = 'PDF / article.pdf';
            await sub(C, 'Submission', book); await sub(C, 'Copy', {...book, ...TO_COPY}); await sub(C, 'Production', {...book, ...TO_PROD}); await sub(C, 'Full', {...LIVE, ...book}); await sub(C, 'Empty', {...LIVE, ...book}); await sub(C, 'OwnOnly', {...LIVE, ...book}); await sub(C, 'NoFile', {...LIVE, ...book}); await sub(C, 'Bare', LIVE);
            await as(C); await step('c0-assign', () => bulk(C, 'Assign DOIs', ['Full', 'NoFile', 'Bare'], 'c0-assign')); // then the file's DOI of NoFile is cleared
            await step('c1-typed', async () => ({noFile: await type(C, 'NoFile', {[F]: ''}, 'c1-nofile'), own: await type(C, 'OwnOnly', {Monograph: v('own')}, 'c1-own')}));
            await step('c2-own-registered', async () => { const k = await kinds(C, ['publication']); return {k, run: await bulk(C, 'Mark DOIs Registered', ['Full'], 'c2-mark'), back: await kinds(C, FOUR)}; });
            const all = Object.keys(C.subs).filter((k) => k !== 'Submission');
            for (const want of [FOUR, ['publication'], ['chapter'], ['representation'], ['file']]) await step(`alone-${want.length > 1 ? 'four' : want[0]}`, async () => {
                const o = {k: await kinds(C, want, `alone-${want[0]}-setup`)}; await dois(C); o.tabs = await page.getByRole('tab').allInnerTexts(); o.list = await list(C); o.views = {}; for (const k of ['Full', 'Copy', 'Bare']) o.views[k] = (({boxes, note, badge}) => ({boxes, note, badge}))(await line(C.subs[k].id)); o.snap = (await snap(`alone-${want.length > 1 ? 'four' : want[0]}`)).snap; o.status = await filters(C, STATUS, `alone-${want.length > 1 ? 'four' : want[0]}`); return o;
            });
            // OMP1: "Files" alone, then the four kinds: "Mark DOIs Needs Sync" where the file's DOI alone is registered
            await step('o1-file-registered', async () => { await kinds(C, ['file']); const o = {run: await bulk(C, 'Mark DOIs Registered', ['Full'], 'o1-mark'), after: await look(C, 'Full', 'o1')}; o.reg = await filters(C, ['Registered', 'Unregistered'], 'o1'); return o; });
            await step('o2-own-unregistered', async () => { await kinds(C, ['publication']); return {run: await bulk(C, 'Mark DOIs Unregistered', ['Full'], 'o2-unmark'), db: dbOf(C, 'Full')}; });
            await step('o3-sync-files-alone', async () => { await kinds(C, ['file']); return {run: await bulk(C, 'Mark DOIs Needs Sync', ['Full'], 'o3-sync'), after: await look(C, 'Full', 'o3')}; });
            await step('o4-sync-four', async () => { await kinds(C, FOUR); return {run: await bulk(C, 'Mark DOIs Needs Sync', ['Full'], 'o4-sync'), db: dbOf(C, 'Full'), reg: await filters(C, ['Registered'], 'o4')}; });
            await step('o5-own-registered-too', async () => { await kinds(C, ['publication']); await bulk(C, 'Mark DOIs Registered', ['Full'], 'o5-mark'); await kinds(C, FOUR); return {run: await bulk(C, 'Mark DOIs Needs Sync', ['Full'], 'o5-sync'), db: dbOf(C, 'Full'), badges: await badges(C, ['Full'], FOUR, 'o5')}; });
            await step('o6-assign-fills-file', async () => ({before: await look(C, 'NoFile'), run: await bulk(C, 'Assign DOIs', ['NoFile'], 'o6-assign'), after: await look(C, 'NoFile', 'o6'), all}));
        },

        async filters() {
            const C = await world('fi', {doiCreationTime: 'never'}); const v = (x) => `10.1234/${C.path}.${x}`; const F = 'PDF / article.pdf', P = 'Format / PDF';
            for (const k of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) await sub(C, k, {...LIVE, chapters: [TIDES, HARBOURS], publicationFormats: [PDF]}); await as(C);
            await step('seeded', async () => { await bulk(C, 'Assign DOIs', ['A'], 'l0-assign'); await dois(C); await edit(C.subs.B.id, {Monograph: v('b1'), [P]: v('b2')}, 'l0-b'); await edit(C.subs.C.id, {Monograph: v('c1'), Tides: v('c2')}, 'l0-c'); await edit(C.subs.D.id, {Monograph: v('d1'), Tides: v('d2'), [P]: v('d3')}, 'l0-d'); await edit(C.subs.E.id, {Tides: v('e2')}, 'l0-e'); await edit(C.subs.F.id, {[F]: v('f4')}, 'l0-f'); await dois(C); const o = {}; for (const k of 'ABCDEFG') o[k] = (({badge, boxes}) => ({badge, boxes}))(await line(C.subs[k].id)); await snap('l0-list'); return o; });
            await step('l1-tides-registered', async () => { await kinds(C, ['chapter']); const a = await bulk(C, 'Mark DOIs Registered', ['A'], 'l1-chapter'); await kinds(C, ['file']); const f = await bulk(C, 'Mark DOIs Registered', ['F'], 'l1-file'); await kinds(C, FOUR); return {a: a.notices, f: f.notices, db: {A: dbOf(C, 'A'), F: dbOf(C, 'F')}}; });
            for (const [k, want] of [['four', FOUR], ['noMono', FOUR.slice(1)], ['noChapter', ['publication', 'representation', 'file']], ['noFormat', ['publication', 'chapter', 'file']], ['noFile', FOUR.slice(0, 3)]]) await step(`l2-${k}`, async () => { await kinds(C, want); return filters(C, [...STATUS, ...REG], k === 'four' ? 'l2' : ''); });
            await step('l3-format-registered', async () => { await kinds(C, ['representation']); const b = await bulk(C, 'Mark DOIs Registered', ['B'], 'l3-format'); await kinds(C, FOUR.slice(0, 2)); return {b: b.notices, r: await filters(C, ['Registered', 'Unregistered'], 'l3')}; });
        },

        async pattern() {
            const ID = {enablePublisherId: ['publication', 'chapter', 'representation', 'file']}; const own = {doiPublicationSuffixPattern: '%p.%m', doiChapterSuffixPattern: '%p.%m.c%c.%f', doiRepresentationSuffixPattern: '%p.%m.f%f.%c', doiSubmissionFileSuffixPattern: '%p.%m.s%s.%c.%f'};
            const C = await world('pa', {doiCreationTime: 'publication', doiSuffixType: 'customPattern', ...own, ...ID}); await sub(C, 'One', {...LIVE, chapters: [TIDES, SHOALS], publicationFormats: [PDF, {name: 'EPUB'}]}); await as(C);
            await step('m0-setup', async () => { const s = setup(C); await s.goto('Setup'); await wait(300); const g = s.setup.locator('fieldset.pkpFormGroup').filter({hasText: 'Custom DOI Suffix Pattern'}); return {text: flat(await g.innerText(), 1500), values: await g.locator('input').evaluateAll((l) => l.map((i) => i.value)), ...(await snap('m0-setup'))}; });
            await step('m1-one', async () => ({...(await look(C, 'One', 'm1')), reader: await readers(C, 'One', 'm1-reader')}));
            const X = await world('px', {doiCreationTime: 'never', doiSuffixType: 'customPattern', ...ID, doiPublicationSuffixPattern: '%p.%m.%x', doiChapterSuffixPattern: '%p.c%c.%x', doiRepresentationSuffixPattern: '%p.f%f.%x', doiSubmissionFileSuffixPattern: '%p.s%s.%x'});
            await sub(X, 'Two', {...TO_COPY, chapters: [TIDES, SHOALS], publicationFormats: [PDF, {name: 'EPUB'}]}); await as(X);
            const idTab = async (win, value, name) => { const o = {tabs: (await win.locator('[role="tab"]').allInnerTexts()).map((x) => flat(x))}; await win.locator('[role="tab"]').filter({hasText: 'Identifiers'}).first().click(); const f = page.locator('form#publicIdentifiersForm').last(); await f.waitFor({timeout: T}); await wait(600); const b = f.locator('input[name="publisherId"]'); await b.fill(value); await b.blur(); await snap(`${name}-typed`); const w = page.waitForResponse((r) => /update-identifiers/i.test(r.url()), {timeout: T}).catch(() => null); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; o.status = r && r.status(); await wait(1200); await snap(name); return o; };
            await step('x0-chapter-id', async () => { await chapterWindow(X, 'Two', 'Tides'); return idTab(cwin(), 'tpidb', 'x0'); });
            await step('x1-format-id', async () => { const p = await formats(X, 'Two'); const w = await p.openEdit('PDF'); return idTab(w.dialog(), 'fpidb', 'x1'); });
            await step('x2-assigned', async () => ({run: await bulk(X, 'Assign DOIs', ['Two'], 'x2-assign'), ...(await look(X, 'Two', 'x2'))}));
            await step('x3-empty-box', async () => {
                const o = {}; for (const [l, i] of [['Chapters', 'doiChapterSuffixPattern'], ['Publication Formats', 'doiRepresentationSuffixPattern'], ['Files', 'doiSubmissionFileSuffixPattern']]) {
                    const s = setup(X); await page.goto('about:blank'); await s.goto('Setup'); await wait(300); const b = s.setup.locator(`input[name="${i}"]`); const was = await b.inputValue(); await b.fill(''); const r = await s.pressSave(s.setup); await wait(500); o[l] = {was, status: r.status(), body: flat(await r.text(), 200), errors: (await s.setup.locator('.pkpFieldError:visible').allInnerTexts()).map((x) => flat(x)), foot: flat(await s.setup.locator('.pkpFormPage__footer').innerText().catch(() => null), 200), ...(await snap(`x3-${i}`))};
                } return o;
            });
            const N = await world('pz', {doiCreationTime: 'publication', doiSuffixType: 'none'}); await sub(N, 'None', {...LIVE, chapters: [TIDES], publicationFormats: [PDF]}); await as(N);
            await step('z0-none', async () => ({...(await look(N, 'None', 'z0')), reader: await readers(N, 'None', 'z0-reader')}));
        },

        async versions() {
            const C = await world('ve', {doiCreationTime: 'publication'}); const book = {...LIVE, chapters: [TIDES, HARBOURS], publicationFormats: [PDF]}; const v = (x) => `10.1234/${C.path}.${x}`;
            for (const k of ['Share', 'Late', 'Fork']) await sub(C, k, book); await as(C);
            await step('v0', async () => ({...(await look(C, 'Share', 'v0')), db: dbOf(C, 'Share')}));
            await step('v1-new', async () => ({left: await newVersion(C, 'Share'), ...(await look(C, 'Share', 'v1')), db: dbOf(C, 'Share')}));
            await step('v2-changed', async () => ({...(await type(C, 'Share', {Tides: v('tides'), 'Format / PDF': v('fpdf'), 'PDF / article.pdf': v('file')}, 'v2')), db: dbOf(C, 'Share')}));
            await step('v3-published', async () => ({p: await publish(C, 'Share', 'v3-publish'), ...(await look(C, 'Share', 'v3')), db: dbOf(C, 'Share'), reader: await readers(C, 'Share', 'v3-reader')}));
            await step('v4-changed-after', async () => ({...(await type(C, 'Share', {Tides: v('tides4')}, 'v4')), reader: await readers(C, 'Share', 'v4-reader')}));
            // Late: a chapter and a format added in version 2, then "Assign DOIs", "Mark DOIs Registered", the publish
            await step('w0-new', async () => { await newVersion(C, 'Late'); const o = {ch: await chapter(C, 'Late', null, {add: 'Coda', tick: true, name: 'w0-coda'}), fmt: await addFormat(C, 'Late', 'Audio', {file: true, snapAs: 'w0-audio'})}; return {...o, ...(await look(C, 'Late', 'w0')), db: dbOf(C, 'Late')}; });
            await step('w1-assigned', async () => ({run: await bulk(C, 'Assign DOIs', ['Late'], 'w1-assign'), ...(await look(C, 'Late', 'w1')), db: dbOf(C, 'Late')}));
            await step('w2-registered', async () => ({run: await bulk(C, 'Mark DOIs Registered', ['Late'], 'w2-mark'), ...(await look(C, 'Late', 'w2')), db: dbOf(C, 'Late')}));
            await step('w3-published', async () => ({p: await publish(C, 'Late', 'w3-publish'), ...(await look(C, 'Late', 'w3')), db: dbOf(C, 'Late'), reader: await readers(C, 'Late', 'w3-reader')}));
            await step('w4-badges', () => badges(C, ['Late'], FOUR, 'w4'));
            // Fork: version 1's DOIs cleared, version 2 made without them, "Assign DOIs", the publish, the marks
            await step('f0-cleared', async () => { const o = await type(C, 'Fork', {Tides: '', 'Format / PDF': '', 'PDF / article.pdf': ''}, 'f0'); await newVersion(C, 'Fork'); return {...o, db: dbOf(C, 'Fork')}; });
            await step('f1-assigned', async () => ({run: await bulk(C, 'Assign DOIs', ['Fork'], 'f1-assign'), ...(await look(C, 'Fork', 'f1')), db: dbOf(C, 'Fork')}));
            await step('f2-published', async () => ({p: await publish(C, 'Fork', 'f2-publish'), ...(await look(C, 'Fork', 'f2')), db: dbOf(C, 'Fork'), reader: await readers(C, 'Fork', 'f2-reader')}));
            await step('f3-registered', async () => ({run: await bulk(C, 'Mark DOIs Registered', ['Fork'], 'f3-mark'), db: dbOf(C, 'Fork'), search: await search(C, dbOf(C, 'Fork').filter((x) => /^v1\|2\|Tides/.test(x)).map((x) => x.split('|')[3].split(' ')[0])[0] || '10.1234/none')}));
            await step('f4-sync-unregistered', async () => ({sync: await bulk(C, 'Mark DOIs Needs Sync', ['Fork'], 'f4-sync'), db: dbOf(C, 'Fork'), un: await bulk(C, 'Mark DOIs Unregistered', ['Fork'], 'f4-un'), db2: dbOf(C, 'Fork')}));
        },

        async marks() {
            const C = await world('ma', {doiCreationTime: 'publication'}); const book = {...LIVE, chapters: [TIDES], publicationFormats: [PDF]};
            for (const k of ['Round', 'NoChapter', 'Newer']) await sub(C, k, book); await sub(C, 'Lone', {...LIVE, chapters: [], publicationFormats: [{name: 'EPUB'}]}); await sub(C, 'Coda', LIVE); await as(C);
            await step('m0-registered', async () => ({run: await bulk(C, 'Mark DOIs Registered', ['Round', 'Newer'], 'm0-mark'), badges: await badges(C, ['Round', 'Newer', 'NoChapter'], FOUR, 'm0')}));
            await step('m1-no-chapters', async () => { await kinds(C, ['publication', 'representation', 'file']); const run = await bulk(C, 'Mark DOIs Registered', ['NoChapter'], 'm1-mark'); return {run, badges: await badges(C, ['NoChapter'], FOUR, 'm1')}; });
            await step('m2-sync', async () => ({run: await bulk(C, 'Mark DOIs Needs Sync', ['NoChapter'], 'm2-sync'), badges: await badges(C, ['NoChapter'], FOUR, 'm2')}));
            await step('m3-unregistered', async () => ({run: await bulk(C, 'Mark DOIs Unregistered', ['NoChapter'], 'm3-un'), badges: await badges(C, ['NoChapter'], FOUR, 'm3')}));
            await step('r1-unpublished', async () => ({u: await unpublish(C, 'Round', 'r1-unpublish'), ...(await look(C, 'Round', 'r1')), db: dbOf(C, 'Round'), sync: await filters(C, ['Needs Sync', 'Registered'], 'r1')}));
            await step('r2-published', async () => ({p: await publish(C, 'Round', 'r2-publish'), ...(await look(C, 'Round', 'r2')), db: dbOf(C, 'Round')}));
            await step('n1-new-version', async () => { await newVersion(C, 'Newer'); return {...(await look(C, 'Newer', 'n1')), db: dbOf(C, 'Newer')}; });
            await step('n2-published', async () => ({p: await publish(C, 'Newer', 'n2-publish'), db: dbOf(C, 'Newer'), badges: await badges(C, ['Round', 'Newer'], FOUR, 'n2')}));
            // OMP5: "Lone"'s only file is a format's added in version 2
            await step('l0-new', async () => { await newVersion(C, 'Lone'); const fmt = await addFormat(C, 'Lone', 'Audio', {file: true, snapAs: 'l0-audio'}); const k = await kinds(C, ['file']); return {fmt, k, ...(await look(C, 'Lone', 'l0')), db: dbOf(C, 'Lone')}; });
            await step('l1-assigned', async () => ({run: await bulk(C, 'Assign DOIs', ['Lone'], 'l1-assign'), ...(await look(C, 'Lone', 'l1')), db: dbOf(C, 'Lone')}));
            await step('l2-registered', async () => ({run: await bulk(C, 'Mark DOIs Registered', ['Lone'], 'l2-mark'), ...(await look(C, 'Lone', 'l2')), db: dbOf(C, 'Lone')}));
            await step('l3-published', async () => ({p: await publish(C, 'Lone', 'l3-publish'), ...(await look(C, 'Lone', 'l3')), db: dbOf(C, 'Lone')}));
            // Coda: a chapter only version 2 has, version 2 published and unpublished, version 1 marked
            await step('c0-chapter', async () => { await kinds(C, FOUR); await newVersion(C, 'Coda'); await chapter(C, 'Coda', null, {add: 'Coda', tick: true, name: 'c0-coda'}); const p = await publish(C, 'Coda', 'c0-publish'); return {p, ...(await look(C, 'Coda', 'c0')), db: dbOf(C, 'Coda')}; });
            await step('c1-unpublished', async () => ({u: await unpublish(C, 'Coda', 'c1-unpublish', 2), ...(await look(C, 'Coda', 'c1')), db: dbOf(C, 'Coda')}));
            await step('c2-registered', async () => ({run: await bulk(C, 'Mark DOIs Registered', ['Coda'], 'c2-mark'), db: dbOf(C, 'Coda')}));
            await step('c3-published', async () => ({p: await publish(C, 'Coda', 'c3-publish', 2), ...(await look(C, 'Coda', 'c3')), db: dbOf(C, 'Coda'), badges: await badges(C, ['Coda'], FOUR, 'c3')}));
        },

        async readers() {
            const C = await world('re', {doiCreationTime: 'publication'});
            await sub(C, 'Combos', {...LIVE, chapters: [TIDES], publicationFormats: [PDF, {name: 'EPUB', file: 'article.pdf', available: false}, {name: 'Print', file: 'article.pdf', approved: false}, {name: 'Proof', file: 'article.pdf', approved: false, available: false}]});
            await sub(C, 'Single', {...LIVE, chapters: [TIDES], publicationFormats: [PDF]}); await as(C);
            const fileDois = (k) => dbOf(C, k).filter((x) => /\|File /.test(x)).map((x) => x.split('|')[3].split(' ')[0]);
            await step('b0-combos', async () => ({...(await look(C, 'Combos', 'b0')), fileDois: fileDois('Combos'), reader: await readers(C, 'Combos', 'b0-reader', {find: fileDois('Combos')})}));
            await step('b1-single', async () => ({...(await look(C, 'Single', 'b1')), reader: await readers(C, 'Single', 'b1-reader', {find: fileDois('Single')})}));
            await step('b2-epub-available', async () => ({s: await formatStatus(C, 'Combos', 'EPUB', 'Not Available', 'Format Availability', 'b2-status'), reader: await readers(C, 'Combos', 'b2-reader', {chaptersToo: false})}));
            await step('b3-epub-gone', async () => ({s: await formatStatus(C, 'Combos', 'EPUB', 'Available', 'Format Availability', 'b3-status'), reader: await readers(C, 'Combos', 'b3-reader', {chaptersToo: false}), ...(await look(C, 'Combos', 'b3'))}));
            await step('b4-pdf-revoked', async () => ({s: await formatStatus(C, 'Combos', 'PDF', 'Approved', 'Format Approval', 'b4-status'), reader: await readers(C, 'Combos', 'b4-reader', {chaptersToo: false}), ...(await look(C, 'Combos', 'b4'))}));
            // v19: version 1 with "Tides" and "Shoals" (page), "Reefs" (page), "Harbours" (no page); each version ends with DOIs the other lacks
            const N = await world('rn', {doiCreationTime: 'never'}); const v = (x) => `10.1234/${N.path}.${x}`; await sub(N, 'Two', {...LIVE, chapters: [TIDES, SHOALS, {title: 'Reefs', page: true}, HARBOURS], publicationFormats: [PDF, {name: 'EPUB', file: 'article.pdf'}]}); await as(N);
            await step('d0-tides-typed', async () => ({t: await type(N, 'Two', {Tides: v('tides')}, 'd0'), reader: await readers(N, 'Two', 'd0-reader')}));
            await step('d1-version-one-only', async () => { await newVersion(N, 'Two'); return {t: await type(N, 'Two', {Reefs: v('reefs1'), 'Format / EPUB': v('epub1')}, 'd1'), db: dbOf(N, 'Two')}; });
            await step('d2-published', async () => ({p: await publish(N, 'Two', 'd2-publish'), ...(await look(N, 'Two', 'd2')), reader: await readers(N, 'Two', 'd2-reader')}));
            await step('d3-version-two-typed', async () => ({t: await type(N, 'Two', {Shoals: v('shoals2'), 'Format / PDF': v('pdf2'), Monograph: v('own2')}, 'd3'), db: dbOf(N, 'Two'), reader: await readers(N, 'Two', 'd3-reader')}));
            await step('d4-plain-address', async () => { const id = N.subs.Two.id; const b = await readBook(cu(N, `/catalog/book/${id}`), 'd4-book'); delete b.html; const o = {book: b, chapters: {}}; for (const c of b.toc.filter((x) => x.link)) o.chapters[c.title] = await readChapter(cu(N, c.link), `d4-${c.title}`); const h = q(`select chapter_id, source_chapter_id from submission_chapters c join publications p on p.publication_id=c.publication_id where p.submission_id=${id} order by chapter_id`); o.ids = h; o.harbours = await readChapter(cu(N, `/catalog/book/${id}/chapter/${h[3].split('|')[0]}`), 'd4-harbours'); return o; });
            const brief = (r) => Object.fromEntries(Object.entries(r).map(([k, x]) => [k, {own: x.own, toc: x.toc.map((t) => `${t.title}: ${t.doi}`), blocks: x.blocks.map((b) => b.text), chapters: Object.fromEntries(Object.entries(x.chapters).map(([c, y]) => [c, `${y.status} ${y.doi}`]))}]));
            await step('d5-kinds-unticked', async () => ({k: await kinds(N, ['publication'], 'd5-kinds'), reader: brief(await readers(N, 'Two', 'd5-reader'))}));
            await step('d6-dois-off', async () => { const s = setup(N); await page.goto('about:blank'); await s.goto('Setup'); await wait(300); await s.enableBox().uncheck(); const r = await s.pressSave(s.setup); await wait(500); await snap('d6-off'); return {status: r.status(), reader: brief(await readers(N, 'Two', 'd6-reader'))}; });
        },

        async ctl() {
            if (isOMP) return;
            const file = isOJS ? 'article.pdf' : 'preprint.pdf'; const C = await world('ct', {doiCreationTime: 'publication', enabledDoiTypes: ['publication', 'representation'], sections: [{title: isOJS ? 'Articles' : 'Preprints', abbrev: isOJS ? 'ART' : 'PRE', wordCount: 0}]});
            await sub(C, 'Work', {...LIVE, galleys: [{label: 'PDF', file}, {label: 'EPUB', file}]}); await as(C);
            await step('kinds', async () => { const s = setup(C); await s.goto('Setup'); await wait(300); return {kinds: await s.kinds(), ...(await snap('kinds'))}; });
            await step('rows', () => look(C, 'Work', 'rows'));
            await step('reader', async () => { const p = V.page; await p.goto(cu(C, `${isOJS ? '/article/view/' : '/preprint/view/'}${C.subs.Work.id}`)); await idle(p); const s = await snap('reader', p); return {snap: s.snap, dois: await p.locator('a[href*="doi.org/"]').evaluateAll((l) => l.map((a) => a.textContent.trim())), db: q(`select g.label, d.doi from publication_galleys g left join dois d on d.doi_id=g.doi_id where g.publication_id=${C.subs.Work.pub}`)}; });
        },
    };
    try {
        if (!PARTS[PART]) throw new Error(`PART must be one of ${Object.keys(PARTS).join(', ')}`);
        await PARTS[PART]();
        fact('questions', questions);
    } finally { await close(); await V.close(); await give(); }
});
