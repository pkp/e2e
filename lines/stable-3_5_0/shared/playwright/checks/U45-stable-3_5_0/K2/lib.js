// Helpers of k2.js beside this file (U45 on stable-3_5_0, claim check K2). Never run on its own: k2.js's header has the runs.
const path = require('path');
const {spawn} = require('child_process');
const {launch, signIn, screen, shot, record, loc, idle, tag, sql} = require('../../../probe');
const {DoiSettings} = require('../../../pages/DoisPages.js');
const RUN = process.env.PROBE_RUN || 's0';
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php/, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const whole = (s) => new RegExp(`^\\s*${esc(s)}\\s*$`);

// The app's shared lock, given up and asked for again after HOLD seconds, so a waiting fix trial gets its turn.
const HOLD = 150; let holder = null, heldSince = 0;
const take = (name) => new Promise((resolve, reject) => {
    if (holder) return resolve(); const h = spawn('bin/app-lock.sh', ['shared', name, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: path.join(__dirname, '../../../../../../..'), stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject); h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });

const ISSUE1 = {volume: 1, number: 1, year: 2025}, FUTURE = {volume: 2, number: 1, year: 2027}, FUTURE2 = {volume: 3, number: 1, year: 2028};
const issueLabel = (i) => `Vol. ${i.volume} No. ${i.number} (${i.year})`;

module.exports = async function kit(app, PART) {
    await take(app.name);
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const WORK = {ojs: 'Article', omp: 'Monograph', ops: 'Preprint'}[app.name];
    const PDF = isOPS ? 'preprint.pdf' : 'article.pdf';
    const TIMES = {never: 'Never', publication: 'Upon publication', copyediting: isOPS ? 'Upon reaching the production stage' : 'Upon reaching the copyediting stage'};
    const KINDS = isOJS ? ['publication', 'representation', 'issue'] : isOMP ? ['publication', 'chapter', 'representation', 'file'] : ['publication', 'representation'];
    const files = isOMP ? {publicationFormats: [{name: 'PDF', file: PDF}], chapters: [{title: 'Tides', page: true}]} : {galleys: [{label: 'PDF', file: PDF}]};
    const TO_COPY = isOPS ? {} : {decisions: ['skipExternalReview']};
    const TO_PROD = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
    const LIVE = {published: true, ...(isOJS ? {issue: ISSUE1} : {})};
    const facts = {};
    const fact = (k, v) => { facts[k] = v; record(`k2-${PART}`, facts); console.log(`[k2 ${PART} ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 900)); return v; };
    async function step(k, fn) {
        try { return fact(k, await fn()); } catch (e) {
            console.log(`[${PART}.${k} FAILED]`, flat(e.stack, 500));
            await snap(`zz-${k}`).catch(() => {});
            return fact(k, {FAILED: flat(e.stack, 700)});
        }
    }
    const q = (s) => { try { return sql(app, s).split('\n').filter(Boolean); } catch (e) { return [`SQL ERROR ${flat(e.message, 200)}`]; } };

    // ------------------------------------------------------------------ seeding
    async function world(key, extra = {}) {
        const p = tag(`u45k2${key}`); const {context = {}, ...rest} = extra;
        const people = [['mg', ['manager'], 'Mira', 'Manager'], ['au', ['author'], 'Ada', 'Lovelace'], ['se', ['sectionEditor'], 'Sami', 'Section'], ['ed', [isOPS ? 'manager' : 'editor'], 'Eddie', 'Editor']];
        const r = await app.api.createContext({tag: p, context: {name: `K2 ${key} ${p}`, acronym: 'JPK', contactName: 'K2 Contact', contactEmail: `${p}c@mail.test`, country: 'CA', ...context},
            users: people.map(([u, roles, givenName, familyName]) => ({username: `${p}${u}`, roles, givenName, familyName})),
            ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}),
            ...(isOJS ? {issues: [{...ISSUE1, published: true}, FUTURE, FUTURE2]} : {}), doiPrefix: '10.1234', enabledDoiTypes: KINDS, ...rest, ...(isOPS && rest.doiCreationTime === 'copyediting' ? {doiCreationTime: 'production'} : {})});
        const C = {key, path: r.path || p, id: r.contextId, issues: r.issues || [], subs: {}, users: people.map((x) => x[0])};
        fact(`seed-${key}`, {path: C.path, id: C.id, issues: C.issues, keys: rest});
        return C;
    }
    async function sub(C, key, spec = {}) {
        await sleep(1100); // the list orders by the second a work was submitted
        const r = await app.api.createSubmission({tag: `${C.path}s${Object.keys(C.subs).length}`, context: C.path, submitter: `${C.path}au`, title: `${key} work`, ...spec});
        C.subs[key] = {id: r.submissionId, pub: r.publicationId, stage: r.stageId, status: r.status};
        fact(`sub-${C.key}-${key}`, C.subs[key]);
        return C.subs[key];
    }
    const keyOf = (C, id) => (Object.entries(C.subs).find(([, v]) => String(v.id) === String(id)) || [`#${id}`])[0];
    const id = (C, key) => C.subs[key].id;

    // ------------------------------------------------------------------ browser, traffic, notices
    const {page} = await launch(app); page.setDefaultTimeout(T);
    const V = await launch(app); V.page.setDefaultTimeout(T); // the signed-out reader
    let n = 0;
    async function snap(name, p = page) {
        const s = await screen(p).catch((e) => ({url: p.url(), text: {}, error: flat(e.message, 200)}));
        const f = `k2-${PART}-${String(++n).padStart(3, '0')}-${name}`;
        record(f, s); await shot(p, f).catch(() => {});
        if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(app.name); }
        return {snap: f, notices: s.notices || [], dialog: flat(s.text && s.text.dialog, 400)};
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
    const as = async (C, who = 'mg') => { await signIn(page, `${C.path}${who}`, {contextPath: C.path}); await idle(page); };
    const wait = async (ms = 700) => { await idle(page); await sleep(ms); await idle(page); };

    // ------------------------------------------------------------------ the DOIs page
    const panel = () => page.locator('.doiListPanel:visible').first();
    const row = (i) => page.locator(`[id$="-${i}"].listPanel__item--doi:visible`).first();
    async function dois(C, {tab = null} = {}) {
        await page.goto('about:blank'); await page.goto(cu(C, '/dois'));
        await page.locator('.doiListPanel').first().waitFor({timeout: T}).catch(() => {}); await wait(600);
        if (tab) { await page.getByRole('tab', {name: tab, exact: true}).click(); await wait(600); }
    }
    const rows = async () => page.locator('.listPanel__item--doi:visible').evaluateAll((els) => els.map((e) => ({id: e.id.replace(/^.*-/, ''),
        name: (e.querySelector('.listPanel__itemTitle a') || {textContent: ''}).textContent.replace(/\s+/g, ' ').trim(),
        href: (e.querySelector('.listPanel__itemTitle a') || {getAttribute: () => ''}).getAttribute('href').replace(/^https?:\/\/[^/]+\/index\.php\/[^/]+/, ''),
        badge: (e.querySelector('.listPanel__itemSummary .doiListItem__itemMetadata--badge') || {}).textContent?.trim()})));
    const list = async (C) => (await rows()).map((r) => `${keyOf(C, r.id)} [${r.badge}]`);
    const issueList = async () => (await rows()).map((r) => `${r.name} [${r.badge}]`);
    const readTable = (x) => [...x.querySelectorAll('tbody tr')].map((r) => `${r.querySelector('td label')?.textContent.trim()}: ${r.querySelector('input')?.value}`);
    async function openRow(i) {
        const r = row(i); await r.waitFor({timeout: T});
        if (!(await r.locator('.listPanel__itemExpanded').count())) { await r.locator('.listPanel__itemActions button').last().click(); await sleep(400); }
    }
    const view = async (i) => { await openRow(i); const r = (await rows()).find((x) => x.id === String(i)); return {badge: r.badge, href: r.href, boxes: await row(i).locator('.listPanel__itemExpanded').evaluate(readTable)}; };
    /** A work on the DOIs page: badge, link, boxes; `absent` when the page does not list it. */
    const look = async (C, key, name) => {
        await dois(C); const i = id(C, key); const there = (await rows()).some((r) => r.id === String(i));
        const o = there ? await view(i) : {absent: true}; o.db = db(i); if (name) o.snap = (await snap(name)).snap; return o;
    };
    const box = (i, label) => row(i).locator('.listPanel__itemExpanded tbody tr').filter({has: page.locator('td label', {hasText: whole(label)})}).first().locator('input');
    const rowButton = (i, name) => row(i).locator('.listPanel__itemExpanded').getByRole('button', {name, exact: true});
    async function type(C, key, values, name, {tab = null, item = null} = {}) {
        const i = item || id(C, key); await dois(C, {tab}); await openRow(i); await rowButton(i, 'Edit').click(); await sleep(250);
        for (const [l, v] of Object.entries(values)) await box(i, l).fill(v);
        took(); await rowButton(i, 'Save').click(); await rowButton(i, 'Edit').waitFor({timeout: 15000}).catch(() => {}); await wait(500);
        const s = await snap(name); const o = {notices: s.notices, sent: took(), dialog: s.dialog, snap: s.snap, atOnce: await view(i)};
        await dois(C, {tab}); o.reloaded = await view(i); if (!item) o.db = db(i); return o;
    }
    const windowText = async () => (await page.getByRole('dialog').allInnerTexts().catch(() => [])).map((x) => flat(x, 500));
    async function bulk(C, label, ids, name, {tab = null} = {}) {
        await dois(C, {tab}); for (const i of ids) await row(i).locator('input[type="checkbox"]').first().check();
        await panel().getByRole('button', {name: 'Bulk Actions'}).click(); await sleep(350);
        await page.locator('.pkpDropdown__action:visible').filter({hasText: whole(label)}).first().click();
        const d = page.getByRole('dialog').last(); await d.waitFor({timeout: T}); await page.locator('.pkpDropdown__action:visible').first().waitFor({state: 'detached', timeout: 10000}).catch(() => {});
        took(); await d.getByRole('button', {name: label, exact: true}).click(); await wait(1000);
        const s = await snap(name); const o = {sent: took(), notices: s.notices, window: await windowText(), snap: s.snap};
        const ok = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last(); if (await ok.count()) { await ok.click(); await sleep(600); }
        return o;
    }
    const assign = async (C, keys, name) => bulk(C, 'Assign DOIs', keys.map((k) => id(C, k)), name);
    async function search(C, phrase) { await dois(C); const b = panel().locator('input[type="search"]'); await b.fill(phrase); await b.press('Enter'); await wait(900); return list(C); }
    // "DOIs for all versions" (a preprint server)
    const vwin = () => page.getByRole('dialog').filter({hasText: 'DOIs for all versions'}).last();
    const blocks = async () => vwin().locator('.doiListItem__versionContainer').evaluateAll((els) => els.map((x) => ({head: x.querySelector('a').textContent.trim(), rows: [...x.querySelectorAll('tbody tr')].map((r) => `${r.querySelector('label')?.textContent.trim()}: ${r.querySelector('input')?.value}`)})));
    async function viewAll(C, key, name) { await dois(C); const i = id(C, key); await openRow(i); if (!(await rowButton(i, 'View all').count())) return 'no "View all"'; await rowButton(i, 'View all').click(); await vwin().waitFor({timeout: T}); await wait(400); const o = await blocks(); await snap(name); return o; }
    async function typeAll(C, key, blockNo, value, name, boxNo = 0) {
        const o = {before: await viewAll(C, key, `${name}-before`)}; await vwin().getByRole('button', {name: 'Edit', exact: true}).last().click(); await sleep(400);
        await vwin().locator('.doiListItem__versionContainer').nth(blockNo - 1).locator('tbody input').nth(boxNo).fill(value); took(); await vwin().getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(1200);
        const s = await snap(name); o.notices = s.notices; o.sent = took(); o.after = await viewAll(C, key, `${name}-after`); o.db = db(id(C, key)); return o;
    }

    // ------------------------------------------------------------------ Settings › Distribution › "DOIs" › "Setup"
    async function setup(C, change, name) {
        const s = new DoiSettings(page, C.path); await page.goto('about:blank'); await s.goto('Setup'); await wait(400);
        await change(s); const r = await s.pressSave(s.setup); await wait(600); const o = {status: r.status()}; if (r.status() >= 400) o.body = flat(await r.text().catch(() => ''), 300); o.snap = (await snap(name)).snap; return o;
    }
    const setTime = (C, t, name) => setup(C, (s) => s.setup.getByRole('combobox', {name: 'Automatic DOI Assignment'}).selectOption({label: TIMES[t]}), name);
    const setDois = (C, on, name) => setup(C, (s) => s.enableBox().setChecked(on), name);
    const setKind = (C, label, on, name) => setup(C, (s) => s.setup.getByRole('checkbox', {name: label}).first().setChecked(on), name);
    const setVersioning = (C, word, name) => setup(C, (s) => s.setup.getByRole('radio', {name: new RegExp(`^${word},`)}).check(), name);

    // ------------------------------------------------------------------ the workflow window
    const wf = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const region = (x) => wf().locator(`[data-cy="workflow-${x}"]`);
    const buttons = async (l) => ((await l.count()) ? (await l.first().getByRole('button').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean) : []);
    async function openWf(C, key) {
        await page.goto('about:blank'); await page.goto(cu(C, `/dashboard/editorial?workflowSubmissionId=${id(C, key)}`)); await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: T}).catch(() => {}); await wait(500);
    }
    const entry = async (name) => { await wf().locator('nav a:visible').filter({hasText: whole(name)}).last().click(); await wait(900); };
    const choose = async (k) => { await region('controls-left').locator('button[aria-haspopup="menu"]').last().click(); await sleep(400); await page.getByRole('menuitem').nth(k - 1).click(); await wait(1200); };
    const at = async (C, key, name = 'Title & Abstract', version = null) => { await openWf(C, key); await entry(name); if (version) await choose(version); };
    const right = (name) => region('controls-right').getByRole('button', {name, exact: true});
    const left = async () => flat(await region('controls-left').innerText().catch(() => null), 160);
    const dialogButton = (name) => page.locator('[data-cy="dialog"]').last().getByRole('button', {name, exact: true});
    async function newVersion(C, key, name) { await at(C, key); await right('Create New Version').click(); await dialogButton('Yes').waitFor({timeout: T}); await dialogButton('Yes').click(); await wait(2500); await at(C, key); const o = {left: await left(), ...(await look(C, key, name))}; return o; }
    async function pickIssue(issue) {
        const s = page.locator('select[name="issueId"]').last(); const v = await s.locator('option').evaluateAll((os, x) => (os.find((z) => z.textContent.trim() === x) || {}).value, issueLabel(issue)); await s.selectOption(v);
        await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).click(); await wait(1800);
    }
    /** {OJS} The version put into an issue on its "Issue" page, so that the publish button asks for none. */
    async function toIssue(C, key, issue, version = null) { await at(C, key, 'Issue', version); await region('primary-items').getByRole('button', {name: /^(Assign to Issue|Change Issue)$/}).first().click(); await wait(1500); await pickIssue(issue); return left(); }
    /** The publish button, pressed and confirmed; `issue` is chosen when the window asks, `change` puts the version into another issue first (a journal). */
    async function publish(C, key, name, {issue = ISSUE1, change = null, version = null} = {}) {
        const o = {};
        if (change) await toIssue(C, key, change, version);
        await at(C, key, 'Title & Abstract', version); o.offered = await buttons(region('controls-right')); const b = ['Publish', 'Post', 'Schedule For Publication'].find((x) => o.offered.includes(x)); o.pressed = b; await right(b).click(); await wait(1500);
        if (isOJS && await page.locator('select[name="issueId"]').last().isVisible().catch(() => false)) await pickIssue(issue);
        const win = page.locator('.pkpWorkflow__publishModal').last(); await win.waitFor({timeout: T}); if (PART === 'agency') { await wait(800); await snap(`${name}-window`); } o.window = flat(await win.innerText(), 700);
        const w = page.waitForResponse((r) => /\/publish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null); await win.locator('.pkpFormPage__footer button').last().click(); const r = await w; o.status = r && r.status(); await wait(1500); o.snap = (await snap(name)).snap; o.left = await left(); return o;
    }
    async function unpublish(C, key, name, {version = null} = {}) {
        await at(C, key, 'Title & Abstract', version); const off = await buttons(region('controls-right')); const u = off.find((x) => /^(Unpublish|Unpost|Unschedule)$/.test(x)); await right(u).click(); await dialogButton(u).waitFor({timeout: T});
        const w = page.waitForResponse((r) => /\/unpublish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null); await dialogButton(u).click(); const r = await w; await wait(1500); await snap(name); return {pressed: u, status: r && r.status(), left: await left()};
    }
    /** "Date Published" / "Date Posted" typed and saved on the entry page (a press, a preprint server). */
    async function setDate(C, key, date, name) {
        await at(C, key, isOMP ? 'Catalog Entry' : 'Preprint entry'); const f = region('primary-items').locator('[name="datePublished"]').first(); await f.waitFor({timeout: T}); await f.fill(date); await f.blur();
        took(); await region('primary-items').locator('.pkpFormPage__footer button').last().click(); await wait(1500); return {sent: took(), snap: (await snap(name)).snap};
    }
    async function decide(C, key, stage, button, name) {
        await openWf(C, key); if (stage) await entry(stage); const o = {offered: await buttons(region('action-items'))}; const b = region('action-items').getByRole('button', {name: button, exact: true}).first(); if (!(await b.count())) { await snap(`${name}-missing`); return {...o, missing: button}; }
        await b.click(); await page.waitForURL(/decision\/record/, {timeout: 60000}); const rec = page.getByRole('button', {name: 'Record Decision', exact: true}).first();
        for (let i = 0; i < 8; i++) {
            await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'hidden', timeout: T}).catch(() => {}); await wait(500);
            if (await rec.isVisible().catch(() => false)) break;
            const skip = page.getByRole('button', {name: 'Skip this email', exact: true});
            if (await skip.isVisible().catch(() => false)) await skip.click(); else await page.getByRole('button', {name: 'Continue', exact: true}).click();
        }
        await rec.click(); await wait(2500); const s = await snap(name); o.after = s.dialog; o.db = q(`select stage_id, status from submissions where submission_id=${id(C, key)}`); return o;
    }
    /** A galley (a press: a format) added on the workflow's page, its file uploaded through the wizard. */
    async function addFile(C, key, label, name) {
        const fx = path.join(app.suiteDir, 'fixtures', 'files', PDF);
        if (isOMP) {
            const {PublicationFormatsPage} = require(path.join(app.suiteDir, 'pages', 'PublicationFormatPages.js')); await at(C, key, 'Publication Formats'); await region('primary-items').locator('[id^="component-grid-catalogentry-publicationformatgrid"]').first().waitFor({timeout: T}); await wait(500);
            const p = new PublicationFormatsPage(page, 'x'); const w = await p.openAdd(); await w.typeName(label); await w.ok(); await wait(700); await p.uploadWithChangeFile(label, fx); await wait(500); return {snap: (await snap(name)).snap, rows: (await p.formatLabels().allInnerTexts()).map((x) => flat(x, 60))};
        }
        await at(C, key, 'Galleys'); const gm = region('primary-items').locator('[data-cy="galley-manager"]').first(); await gm.getByRole('button', {name: 'Add galley', exact: true}).click();
        const f = page.locator('form[id$="GalleyForm"]').last(); await f.locator('[name="label"]').waitFor({timeout: T}); await wait(500); await f.locator('[name="label"]').fill(label); await f.getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(1500);
        await page.locator('input[type="file"]').last().waitFor({state: 'attached', timeout: T}); const g = page.locator('select[id^="genreId"]').last();
        if (await g.count() && await g.isVisible()) { const v = await g.locator('option').evaluateAll((os) => (os.find((x) => x.value) || {}).value); await g.selectOption(v); await wait(500); }
        await page.locator('input[type="file"]').last().setInputFiles(fx); await sleep(900); await wait(900);
        for (const b of ['Continue', 'Continue', 'Complete']) { const x = page.getByRole('button', {name: b, exact: true}).last(); await x.waitFor({timeout: T}); await page.waitForFunction((e) => !e.disabled, await x.elementHandle(), {timeout: T}); await x.click(); await wait(1600); }
        return {snap: (await snap(name)).snap, rows: (await gm.locator('tbody tr').allInnerTexts()).map((x) => flat(x, 60))};
    }
    /** A draft walked through the wizard by its Author and submitted. */
    async function submitDraft(C, key, name) {
        await as(C, 'au'); const i = id(C, key);
        try {
            if (isOJS) {
                const {SubmissionWizardPage} = require(path.join(app.suiteDir, 'pages', 'SubmissionWizardPage.js')); const w = new SubmissionWizardPage(page, C.path); await w.goto(i); await w.expectStep('Details'); await w.continueTo('Upload Files');
                await w.uploadFile(); await w.continueTo('Contributors'); await w.continueTo('For the Editors'); await w.continueToReview(i); await w.submitAndConfirm();
            } else { const W = require(path.join(app.suiteDir, 'pages', 'SubmissionWizardPages.js')); await page.goto(cu(C, `/submission?id=${i}`)); await W.expectWizardOpen(page); await W.completeAndSubmitDraft(page); }
            await wait(1000); const s = await snap(name); return {heading: flat(await page.locator('main h1, h1').first().innerText().catch(() => null)), snap: s.snap, db: db(i), at: q(`select stage_id, status, submission_progress from submissions where submission_id=${i}`)};
        } catch (e) { await snap(`${name}-stopped`); throw e; } finally { await as(C); }
    }

    // ------------------------------------------------------------------ "Activity Log" › "History"
    async function history(C, key, name) {
        await openWf(C, key); await wf().getByRole('button', {name: 'Activity Log', exact: true}).first().click();
        const d = page.getByRole('dialog', {name: 'Activity Log & Notes', exact: true}); await d.locator('tr.gridRow').first().waitFor({timeout: T}); await wait(700); const s = await snap(name);
        const l = await d.locator('tr.gridRow').evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll('td')].slice(1, 3).map((td) => { const c = td.cloneNode(true); c.querySelectorAll('script, a.show_extras').forEach((x) => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); }).join(' | ')));
        return {lines: l, snap: s.snap};
    }
    const beyond = (a, b) => { const rest = [...b]; return a.filter((x) => { const i = rest.indexOf(x); if (i < 0) return true; rest.splice(i, 1); return false; }); };
    const mails = async (C) => { const o = {}; for (const u of C.users) o[u] = await app.mail.count({to: `${C.path}${u}@mail.test`}).catch((e) => flat(e.message, 60)); return JSON.stringify(o); };
    const notes = (C) => q(`select count(*) from notifications where context_id=${C.id}`)[0];
    const known = {};
    /** What one act adds to the work's "History", to the context's mail and to its notifications. */
    async function gain(C, key, name, act, {who = 'mg'} = {}) {
        const k = `${C.path}/${key}`; if (!known[k]) known[k] = (await history(C, key, `${name}-log-before`)).lines;
        const m0 = await mails(C), n0 = notes(C); let did; try { if (who !== 'mg') await as(C, who); did = await act(); } finally { if (who !== 'mg') await as(C); } await sleep(500);
        const m1 = await mails(C), n1 = notes(C); const h = await history(C, key, `${name}-log`); const o = {gained: beyond(h.lines, known[k]), lost: beyond(known[k], h.lines), mail: m0 === m1 ? 'none' : `${m0} -> ${m1}`, notifications: n0 === n1 ? 'none' : `${n0} -> ${n1}`, snap: h.snap, did, db: db(id(C, key))}; known[k] = h.lines; return o;
    }

    // ------------------------------------------------------------------ {OJS} the "Issues" page
    async function issueAct(C, tabName, label, action, name) {
        await page.goto('about:blank'); await page.goto(cu(C, '/manageIssues')); await page.getByRole('tab', {name: tabName, exact: true}).click(); await wait(600);
        const r = page.getByRole('tabpanel', {name: tabName}).locator('tr.gridRow').filter({hasText: label}).first(); await r.waitFor({timeout: T}); await r.locator('a.show_extras').click(); await sleep(400);
        await r.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: action, exact: true}).click(); await wait(900);
        const ok = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last(); await ok.waitFor({timeout: T}); const m = page.locator('input[name="sendIssueNotification"]'); if (await m.count()) await m.uncheck();
        await ok.click(); await wait(1800); return (await snap(name)).snap;
    }
    async function createIssue(C, issue, name) {
        await page.goto('about:blank'); await page.goto(cu(C, '/manageIssues')); await wait(600); await page.getByRole('link', {name: 'Create Issue', exact: true}).first().click(); const f = page.locator('form#issueForm').last(); await f.locator('input[name="volume"]').waitFor({timeout: T}); await wait(700);
        for (const k of ['volume', 'number', 'year']) await f.locator(`input[name="${k}"]`).fill(String(issue[k])); await f.getByRole('checkbox', {name: 'Title', exact: true}).uncheck();
        await f.getByRole('button', {name: 'Save', exact: true}).click(); await wait(1800); return (await snap(name)).snap;
    }
    const issueDb = (C) => q(`select 'Vol. '||i.volume||' No. '||i.number, i.published, coalesce(d.doi,'-')||' s'||coalesce(d.status::text,'-') from issues i left join dois d on d.doi_id=i.doi_id where i.journal_id=${C.id} order by i.volume`);
    const issueId = (C, i) => q(`select issue_id from issues where journal_id=${C.id} and volume=${i.volume}`)[0];
    async function issues(C, name) { await dois(C, {tab: 'Issues'}); const o = {rows: [], db: issueDb(C)}; for (const r of await rows()) { const v = await view(r.id); o.rows.push(`${r.name} [${r.badge}] ${v.boxes.join('; ')}`); } o.rows.sort(); o.snap = (await snap(name)).snap; return o; }

    // ------------------------------------------------------------------ evidence beside the screen, and the reader's side
    const S = `coalesce(d.doi,'-')||' s'||coalesce(d.status::text,'-')`;
    const db = (i) => q(isOMP
        ? `select 'v'||p.version||' status '||p.status||': own '||${S}||'; formats '||coalesce((select string_agg(coalesce(e.doi,'-')||' s'||coalesce(e.status::text,'-'), ', ' order by f.publication_format_id) from publication_formats f left join dois e on e.doi_id=f.doi_id where f.publication_id=p.publication_id),'')||'; chapters '||coalesce((select string_agg(coalesce(e.doi,'-')||' s'||coalesce(e.status::text,'-'), ', ' order by c.chapter_id) from submission_chapters c left join dois e on e.doi_id=c.doi_id where c.publication_id=p.publication_id),'')||'; files '||coalesce((select string_agg(coalesce(e.doi,'-')||' s'||coalesce(e.status::text,'-'), ', ' order by sf.submission_file_id) from publication_formats f join submission_files sf on sf.assoc_type=521 and sf.assoc_id=f.publication_format_id left join dois e on e.doi_id=sf.doi_id where f.publication_id=p.publication_id),'') from publications p left join dois d on d.doi_id=p.doi_id where p.submission_id=${i} order by p.publication_id`
        : `select 'v'||p.version||' status '||p.status||': own '||${S}||'; galleys '||coalesce((select string_agg(coalesce(e.doi,'-')||' s'||coalesce(e.status::text,'-'), ', ' order by g.galley_id) from publication_galleys g left join dois e on e.doi_id=g.doi_id where g.publication_id=p.publication_id),'') from publications p left join dois d on d.doi_id=p.doi_id where p.submission_id=${i} order by p.publication_id`);
    const pubs = (i) => q(`select publication_id from publications where submission_id=${i} order by publication_id`);
    const itemPath = (i) => `${isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/'}${i}`;
    async function readPage(url, name, p = V.page) {
        const r = await p.goto(url); await idle(p); const s = await snap(name, p); const html = await r.text().catch(() => '');
        const o = await p.evaluate((omp) => { const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const l = [...document.querySelectorAll(omp ? '.main_entry > .item.doi' : '.item.doi, .pub_id.doi')]; return {line: l.map(t), href: l.map((e) => (e.querySelector('a') || {getAttribute: () => null}).getAttribute('href')), formats: [...document.querySelectorAll('.item.publication_format')].map(t), all: [...new Set([...document.querySelectorAll('a[href*="doi.org/"]')].map((a) => a.getAttribute('href')))], tags: [...document.querySelectorAll('head meta')].filter((m) => /doi/i.test(m.name)).map((m) => `${m.name}=${m.content}`)}; }, isOMP);
        o.raw = [...html.matchAll(/<meta[^>]*doi[^>]*>|<a href="[^"]*doi\.org[^>]*>/gi)].map((m) => m[0]); return {status: r.status(), at: rel(p.url()), snap: s.snap, ...o};
    }
    /** A work's page as a signed-out reader: without a version in the address, then each version's. */
    async function reader(C, key, name, p = V.page) {
        const i = id(C, key); const o = {plain: await readPage(cu(C, itemPath(i)), `${name}-plain`, p)}; const ps = pubs(i);
        for (let k = 0; k < ps.length; k++) o[`v${k + 1}`] = await readPage(cu(C, `${itemPath(i)}/version/${ps[k]}`), `${name}-v${k + 1}`, p);
        return o;
    }
    async function oai(C, format = 'oai_dc') {
        const r = await V.page.request.get(cu(C, `/oai?verb=ListRecords&metadataPrefix=${format}`)); const x = await r.text(); // the harvester's plain GET: in the page the stylesheet replaces the XML
        return {status: r.status(), records: [...x.matchAll(/<record>[\s\S]*?<\/record>/g)].map((m) => ({id: (m[0].match(/<identifier>(.*?)<\/identifier>/) || [])[1], dois: [...m[0].matchAll(/<(?:dc:)?([\w:-]+)[^>]*>([^<]*10\.\d+\/[^<]*)</g)].map((y) => `${y[1]}=${y[2]}`)}))};
    }
    const end = async () => { fact('browserQuestions', questions); await give(); };
    return {app, isOJS, isOMP, isOPS, WORK, TIMES, KINDS, files, TO_COPY, TO_PROD, LIVE, ISSUE1, FUTURE, FUTURE2, issueLabel, fact, step, q, world, sub, id, page, V, snap, took, questions, cu, as, wait, sleep, flat, rel,
        dois, rows, list, issueList, view, look, type, bulk, assign, search, viewAll, typeAll, setup, setTime, setDois, setKind, setVersioning, openWf, entry, at, region, buttons, left, newVersion, toIssue, publish, unpublish, setDate, decide, addFile, submitDraft,
        history, gain, mails, notes, issueAct, createIssue, issueDb, issueId, issues, db, pubs, readPage, reader, oai, loc, end};
};
