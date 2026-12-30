// U45 on stable-3_5_0, claim check, chunk K3: the DOIs page (tabs, rows, the expanded view, editing, other versions,
// search, filters, paging, "Bulk Actions", assign and mark, the statuses).
// Spec: lines/stable-3_5_0/docs/specs/U45-dois.md, Fields (the DOIs page), Rules 14 to 28, 31, 32; open questions v4, v5,
// v6, v7, v10, v15; register A3, A7, A8, A12, A14, A22, A24, OPS5; retired A11, A13, A28.
//
// One PART per call; every part seeds its own scratch contexts (tag prefix u45k3), so a second PROBE_RUN is a fresh drive:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U45-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=<part> \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U45-stable-3_5_0/K3/k3.js
//   base      base.js beside this file: list, rows, search, edit, assign, mark, filters, bulk, issues, agency, paging, roles,
//             leaving, a draft started on screen (PHASES=… picks phases of a seeded run)
//   stages    Rules 14, 15 (v4): works at every stage, declined, a draft; "Cancel Copyediting" and back; one kind ticked alone
//   versions  Rules 16 to 18, 20, 25 to 28, 31, 32 (v5, v6, v10, v15): two versions, the marks, publish, unpublish, schedule
//   edit      Rules 18, 19, 22, 28, 31 (A3, A7, A8): loose forms of a DOI, two rows edited at once, rows of mixed status, ways out
//   search    Rule 21 (v7): the start of every kind's DOI, each kind unticked in turn, the editorial dashboard's search
//   bulk      Rules 22, 24 (A22, v10): items ticked and then out of view, the menu left open, export and deposit refused, "Error"
//   menu      A22 on a context without an agency (bulk drives it with one on OJS and OPS)
//   pages     Rules 23, 24: 32 works, ticks made on page 1 and then page 2 of the list
//   submitted Rules 19, 28, 32 from "Submitted": marked, unpublished, a newer version published, an issue unpublished (OJS, OPS)
//   issues    OJS: the "Issues" tab's search, filters, empty actions; an issue unpublished and published
//   titles    Rule 16 (A24): titles, subtitles and a prefix with formatting codes
// No assertions: `k3-<part>` holds the facts, one screen() snapshot per screen beside them. Database reads are evidence only.
// The bulk part runs the fleet's queued jobs once (drainJobs), so that a deposit reads "Error".
const PART = process.env.PART || '';
if (PART === 'base') {
    require('./base.js');
} else {
    const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, drainJobs} = require('../../../probe');
    const {DoiSettings} = require('../../../pages/DoisPages.js');
    const RUN = process.env.PROBE_RUN || 's0';
    const T = 30_000;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
    const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php/, '');

    forEachApp(async (app) => {
        const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
        const WORK = {ojs: 'Article', omp: 'Monograph', ops: 'Preprint'}[app.name];
        const PDF = isOPS ? 'preprint.pdf' : 'article.pdf';
        const UNPUBLISH = isOPS ? 'Unpost' : 'Unpublish';
        const ISSUE1 = {volume: 1, number: 1, year: 2025}, FUTURE = {volume: 2, number: 1, year: 2027};
        const issueLabel = (i) => `Vol. ${i.volume} No. ${i.number} (${i.year})`;
        const facts = {};
        const fact = (k, v) => { facts[k] = v; record(`k3-${PART}`, facts); console.log(`[k3 ${PART} ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 700)); return v; };
        async function step(k, fn) {
            try { return fact(k, await fn()); } catch (e) {
                console.log(`[${PART}.${k} FAILED]`, flat(e.stack, 500));
                await snap(`zz-${k}`).catch(() => {});
                return fact(k, {FAILED: flat(e.stack, 700)});
            }
        }
        const q = (s) => { try { return sql(app, s).split('\n').filter(Boolean); } catch (e) { return [`SQL ERROR ${flat(e.message, 200)}`]; } };

        // ------------------------------------------------------------------ seeding
        const FILE_KIND = 'representation';
        const files = isOMP ? {publicationFormats: [{name: 'PDF', file: PDF}]} : {galleys: [{label: 'PDF', file: PDF}]};
        const toCopy = isOPS ? {} : {decisions: ['skipExternalReview']};
        const live = (issue = ISSUE1) => ({published: true, ...(isOJS ? {issue} : {})});
        async function world(key, extra = {}) {
            const p = tag(`u45k3${key}`); const {context = {}, ...rest} = extra;
            const people = [['mg', ['manager'], 'Mira', 'Manager'], ['au', ['author'], 'Ada', 'Lovelace'], ['a2', ['author'], 'Grace', 'Hopper'], ...(isOJS && key === 'st' ? [['rv', ['externalReviewer'], 'Rosa', 'Reviewer']] : [])];
            const r = await app.api.createContext({tag: p, context: {name: `K3 ${key} ${p}`, acronym: 'KTH', contactName: 'K3 Contact', contactEmail: `${p}c@mail.test`, country: 'CA', ...context},
                users: people.map(([u, roles, givenName, familyName]) => ({username: `${p}${u}`, roles, givenName, familyName})),
                ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}),
                doiPrefix: '10.1234', ...rest});
            const C = {key, path: r.path || p, id: r.contextId, issues: r.issues || [], subs: {}};
            fact(`seed-${key}`, {path: C.path, id: C.id, issues: C.issues, keys: rest});
            return C;
        }
        async function sub(C, key, spec = {}) {
            const {by = 'au', ...rest} = spec;
            await sleep(1100); // the list orders by the second a work was submitted
            const r = await app.api.createSubmission({tag: `${C.path}s${Object.keys(C.subs).length}`, context: C.path, submitter: `${C.path}${by}`, title: `${key} work`, ...rest});
            C.subs[key] = {id: r.submissionId, pub: r.publicationId, stage: r.stageId, status: r.status};
            return C.subs[key];
        }
        const names = (C) => fact(`subs-${C.key}`, C.subs);
        const keyOf = (C, id) => (Object.entries(C.subs).find(([, v]) => String(v.id) === String(id)) || [`#${id}`])[0];

        // ------------------------------------------------------------------ browser, traffic, notices
        const {page, close} = await launch(app);
        page.setDefaultTimeout(T);
        let n = 0; let current = page;
        async function snap(name, extra, p = current) {
            const s = await screen(p).catch((e) => ({url: p.url(), text: {}, error: flat(e.message, 200)}));
            const f = `k3-${PART}-${String(++n).padStart(3, '0')}-${name}`;
            record(f, extra ? {...s, extra} : s); await shot(p, f).catch(() => {});
            return {snap: f, notices: s.notices || [], dialog: flat(s.text && s.text.dialog, 500)};
        }
        let sent = []; const questions = [];
        page.on('response', async (r) => {
            const m = r.request().method();
            if (m === 'GET' || !/\/api\/v1\//.test(r.url())) return;
            const e = `${r.request().headers()['x-http-method-override'] || m} ${rel(r.url()).replace(/^.*\/api\/v1/, '')} ${r.status()} ${flat(r.request().postData(), 200) || ''}`; const i = sent.push(e) - 1; const list = sent;
            if (r.status() >= 400) list[i] = `${e} => ${flat(await r.text().catch(() => ''), 400)}`;
        });
        const took = () => { const t = sent; sent = []; return t; };
        page.on('dialog', async (d) => { questions.push(`${d.type()}: ${d.message().slice(0, 200)}`); await d.accept().catch(() => {}); });
        const cu = (C, p = '') => app.url(`/index.php/${C.path}${p}`);
        const as = async (C, who = 'mg') => { await signIn(page, `${C.path}${who}`, {contextPath: C.path}); await idle(page); };
        const wait = async (ms = 700) => { await idle(page); await sleep(ms); await idle(page); };

        // ------------------------------------------------------------------ the DOIs page
        const panel = () => page.locator('.doiListPanel:visible').first();
        const side = () => panel().locator('.listPanel__sidebar');
        const row = (id) => page.locator(`[id$="-${id}"].listPanel__item--doi:visible`).first();
        async function dois(C, {tab = null} = {}) {
            await page.goto('about:blank'); await page.goto(cu(C, '/dois'));
            await page.locator('.doiListPanel').first().waitFor({timeout: T}).catch(() => {});
            await wait(600);
            if (tab) { await page.getByRole('tab', {name: tab, exact: true}).click(); await wait(600); }
        }
        const rows = async () => page.locator('.listPanel__item--doi:visible').evaluateAll((els) => els.map((e) => ({
            id: e.id.replace(/^.*-/, ''), name: (e.querySelector('.listPanel__itemTitle a') || {}).textContent.replace(/\s+/g, ' ').trim(),
            href: (e.querySelector('.listPanel__itemTitle a') || {getAttribute: () => null}).getAttribute('href').replace(/^https?:\/\/[^/]+\/index\.php\/[^/]+/, ''),
            badge: (e.querySelector('.listPanel__itemSummary .doiListItem__itemMetadata--badge') || {}).textContent?.trim(), ticked: (e.querySelector('input[type=checkbox]') || {}).checked})));
        const list = async (C) => (await rows()).map((r) => `${keyOf(C, r.id)} [${r.badge}]`);
        const readTable = (x) => ({head: [...x.querySelectorAll('th')].map((c) => c.textContent.trim()),
            rows: [...x.querySelectorAll('tbody tr')].map((r) => { const i = r.querySelector('input'); return {type: r.querySelector('td label')?.textContent.trim(), doi: i?.value, readonly: i?.readOnly, disabled: i?.disabled, other: [...r.querySelectorAll('td')].slice(2).map((c) => c.textContent.trim())}; }),
            buttons: [...x.querySelectorAll('button')].map((b) => `${b.textContent.trim()}${b.disabled ? ' (grey)' : ''}`)});
        async function openRow(id) {
            const r = row(id); await r.waitFor({timeout: T});
            if (!(await r.locator('.listPanel__itemExpanded').count())) { await r.locator('.listPanel__itemActions button').last().click(); await sleep(400); }
        }
        const view = async (id) => {
            await openRow(id);
            const t = await row(id).locator('.listPanel__itemExpanded').evaluate(readTable); const text = await row(id).locator('.listPanel__itemExpanded').innerText();
            return {...t, versions: (text.match(/There are .*? versions\.(\s*View all)?/) || [null])[0]?.replace(/\s+/g, ' ') || null, text: flat(text, 300)};
        };
        /** One line per item: badge and boxes. */
        const line = async (id) => { const v = await view(id); const r = (await rows()).find((x) => x.id === String(id)); return {badge: r.badge, href: r.href, boxes: v.rows.map((x) => `${x.type}: ${x.doi}`), buttons: v.buttons, versions: v.versions, text: v.text}; };
        const box = (id, i = 0) => row(id).locator('.listPanel__itemExpanded tbody input').nth(i);
        const rowButton = (id, name) => row(id).locator('.listPanel__itemExpanded').getByRole('button', {name, exact: true});
        async function edit(id, values, name) {
            await openRow(id); await rowButton(id, 'Edit').click(); await sleep(250);
            for (const [i, v] of Object.entries(values)) await box(id, Number(i)).fill(v);
            took(); await rowButton(id, 'Save').click(); await rowButton(id, 'Edit').waitFor({timeout: 15000}).catch(() => {}); await wait(500);
            const s = await snap(name); return {notices: s.notices, sent: took(), snap: s.snap, ...(await line(id))};
        }
        const filterButton = (name) => side().locator('button.pkpFilter__label').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)}).first();
        const press = async (name) => { await filterButton(name).click(); await wait(500); };
        const activeFilters = async () => (await side().locator('button.pkpFilter__label.-isActive').allInnerTexts()).map((x) => flat(x));
        async function filters(C, which = ['Needs DOI', 'DOI Assigned', 'Unregistered', 'Submitted', 'Registered', 'Has Error', 'Needs Sync'], tab = null) {
            const out = {}; for (const f of which) { await dois(C, {tab}); await press(f); out[f] = await list(C); } return out;
        }
        async function search(C, phrase, {fresh = true, tab = null} = {}) {
            if (fresh) await dois(C, {tab});
            const b = panel().locator('input[type="search"]'); await b.fill(phrase); await b.press('Enter'); await wait(900); return list(C);
        }
        // The "Bulk Actions" menu
        const menuOpen = async () => (await page.locator('.pkpDropdown__action:visible').count()) > 0;
        async function openMenu() { if (!(await menuOpen())) { await panel().getByRole('button', {name: 'Bulk Actions'}).click(); await sleep(350); } return flat(await page.locator('.doiListPanel__bulkActions:visible').first().innerText().catch(() => null)); }
        async function closeMenu() { if (await menuOpen()) { await panel().getByRole('button', {name: 'Bulk Actions'}).click(); await sleep(350); } }
        const item = (label) => page.locator('.pkpDropdown__action:visible').filter({hasText: new RegExp(`^\\s*${label}\\s*$`)}).first();
        const tick = async (ids) => { for (const id of ids) await row(id).locator('input[type="checkbox"]').check(); };
        const windowText = async () => (await page.getByRole('dialog').allInnerTexts().catch(() => [])).map((x) => flat(x, 700));
        async function bulk(label, ids, name) {
            if (ids) await tick(ids); const o = {menu: await openMenu()}; await item(label).click();
            const d = page.getByRole('dialog').last(); await d.waitFor({timeout: T}); await page.locator('.pkpDropdown__action:visible').first().waitFor({state: 'detached', timeout: 10000}).catch(() => { o.menuStayed = true; });
            o.asked = (await windowText())[0]; took(); await d.getByRole('button', {name: label, exact: true}).click(); await wait(1000);
            const s = await snap(name); o.sent = took(); o.notices = s.notices; o.window = await windowText(); o.ticked = (await rows()).filter((r) => r.ticked).length; o.snap = s.snap; o.url = rel(page.url());
            const ok = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last();
            if (await ok.count()) { await ok.click(); await sleep(600); o.afterOk = await windowText(); }
            return o;
        }
        // The "DOIs for all versions" window
        const versionsWindow = () => page.getByRole('dialog').filter({hasText: 'DOIs for all versions'}).last();
        const readVersions = async () => {
            const w = versionsWindow(); await w.waitFor({timeout: T}); await wait(400);
            return {title: flat(await w.getByRole('heading').first().innerText().catch(() => null)), blocks: await w.locator('.doiListItem__versionContainer').evaluateAll((els) => els.map((x) => ({head: x.querySelector('a').textContent.trim(), href: x.querySelector('a').getAttribute('href').replace(/^https?:\/\/[^/]+\/index\.php\/[^/]+/, ''), target: x.querySelector('a').target, columns: [...x.querySelectorAll('th')].map((c) => c.textContent.trim()), rows: [...x.querySelectorAll('tbody tr')].map((r) => `${r.querySelector('label')?.textContent.trim()}: ${r.querySelector('input')?.value}${r.querySelector('input')?.readOnly ? '' : ' (open)'}`)}))),
                buttons: await w.getByRole('button').evaluateAll((b) => b.map((x) => `${x.textContent.trim()}${x.disabled ? ' (grey)' : ''}`)), tables: await w.getByRole('table').evaluateAll((t) => t.map((x) => x.getAttribute('aria-labelledby'))), text: flat(await w.innerText(), 700)};
        };
        async function openVersions(id) { await openRow(id); await rowButton(id, 'View all').click(); return readVersions(); }
        async function closeVersions() { await versionsWindow().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(600); }

        // ------------------------------------------------------------------ the workflow window
        const wf = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
        const region = (x) => wf().locator(`[data-cy="workflow-${x}"]`);
        const buttons = async (l) => ((await l.count()) ? (await l.first().getByRole('button').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean) : []);
        async function openWf(C, key) {
            await page.goto('about:blank'); await page.goto(cu(C, `/dashboard/editorial?workflowSubmissionId=${C.subs[key].id}`)); await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T});
            await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: T}).catch(() => {}); await wait(500);
        }
        const entry = async (name) => { await wf().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)}).last().click(); await wait(900); };
        const at = async (C, key, name = 'Title & Abstract') => { await openWf(C, key); await entry(name); };
        const right = (name) => region('controls-right').getByRole('button', {name, exact: true});
        const left = async () => flat(await region('controls-left').innerText().catch(() => null), 160);
        const dialogButton = (name) => page.locator('[data-cy="dialog"]').last().getByRole('button', {name, exact: true});
        const choose = async (k) => { await region('controls-left').locator('button[aria-haspopup="menu"]').last().click(); await sleep(400); await page.getByRole('menuitem').nth(k - 1).click(); await wait(1200); };
        async function newVersion(C, key) { await at(C, key); await right('Create New Version').click(); await dialogButton('Yes').waitFor({timeout: T}); await dialogButton('Yes').click(); await wait(2500); await at(C, key); return left(); }
        async function pickIssue(issue) {
            const s = page.locator('select[name="issueId"]').last(); const v = await s.locator('option').evaluateAll((os, x) => (os.find((z) => z.textContent.trim() === x) || {}).value, issueLabel(issue)); await s.selectOption(v);
            await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).click(); await wait(1800);
        }
        async function changeIssue(C, key, issue) { await at(C, key, 'Issue'); await region('primary-items').getByRole('button', {name: /^(Assign to Issue|Change Issue)$/}).first().click(); await wait(1500); await pickIssue(issue); }
        async function publish(C, key, name, {issue = ISSUE1, version = null} = {}) {
            await at(C, key); if (version) await choose(version);
            const o = {offered: await buttons(region('controls-right'))}; const b = ['Publish', 'Post', 'Schedule For Publication'].find((x) => o.offered.includes(x)); o.pressed = b; await right(b).click(); await wait(1500);
            if (isOJS && await page.locator('select[name="issueId"]').last().isVisible().catch(() => false)) await pickIssue(issue);
            const win = page.locator('.pkpWorkflow__publishModal').last(); await win.waitFor({timeout: T}); o.window = flat(await win.innerText(), 200);
            const w = page.waitForResponse((r) => /\/publish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null); await win.locator('.pkpFormPage__footer button').last().click(); const r = await w; o.status = r && r.status(); await wait(1500); await snap(name); o.left = await left(); return o;
        }
        async function unpublish(C, key, name, version = null) {
            await at(C, key); if (version) await choose(version); await right(UNPUBLISH).click(); await dialogButton(UNPUBLISH).waitFor({timeout: T});
            const w = page.waitForResponse((r) => /\/unpublish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null); await dialogButton(UNPUBLISH).click(); const r = await w; await wait(1500); await snap(name); return {status: r && r.status(), left: await left()};
        }
        async function decide(C, key, stage, button, name) {
            await openWf(C, key); if (stage) await entry(stage); /* null: the review round the window opens on */ const o = {offered: await buttons(region('action-items'))}; const b = region('action-items').getByRole('button', {name: button, exact: true}).first(); if (!(await b.count())) return {...o, missing: button};
            await b.click(); await page.waitForURL(/decision\/record/, {timeout: 60000}); const rec = page.getByRole('button', {name: 'Record Decision', exact: true}).first();
            for (let i = 0; i < 8; i++) {
                await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'hidden', timeout: T}).catch(() => {}); await wait(500);
                if (await rec.isVisible().catch(() => false)) break;
                const skip = page.getByRole('button', {name: 'Skip this email', exact: true});
                if (await skip.isVisible().catch(() => false)) await skip.click(); else await page.getByRole('button', {name: 'Continue', exact: true}).click();
            }
            await rec.click(); await wait(2500); const s = await snap(name); o.after = s.dialog; o.db = q(`select stage_id, status from submissions where submission_id=${C.subs[key].id}`); return o;
        }
        /** The DOI of every version, read in the database: evidence beside the screen. */
        const db = (id) => q(isOMP
            ? `select 'v'||p.version, p.status, coalesce(d.doi,'-')||' s'||coalesce(d.status::text,'-'), 'formats', coalesce((select string_agg(coalesce(e.doi,'-')||' s'||coalesce(e.status::text,'-'), ',') from publication_formats f left join dois e on e.doi_id=f.doi_id where f.publication_id=p.publication_id),'') from publications p left join dois d on d.doi_id=p.doi_id where p.submission_id=${id} order by p.publication_id`
            : `select 'v'||p.version, p.status, coalesce(d.doi,'-')||' s'||coalesce(d.status::text,'-'), 'galleys', coalesce((select string_agg(coalesce(e.doi,'-')||' s'||coalesce(e.status::text,'-'), ',') from publication_galleys g left join dois e on e.doi_id=g.doi_id where g.publication_id=p.publication_id),'') from publications p left join dois d on d.doi_id=p.doi_id where p.submission_id=${id} order by p.publication_id`);
        const pubs = (id) => q(`select publication_id from publications where submission_id=${id} order by publication_id`);
        const itemPath = (id) => `${isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/'}${id}`;
        /** The DOI links a reader sees on each version's page. */
        async function reader(C, id, name) {
            const o = {}; const ps = pubs(id);
            for (let i = 0; i < ps.length; i++) { await page.goto(cu(C, `${itemPath(id)}/version/${ps[i]}`)); await idle(page); o[`v${i + 1}`] = {at: rel(page.url()), links: [...new Set(await page.locator('a[href*="doi.org/"]').evaluateAll((l) => l.map((a) => a.textContent.trim())))]}; await snap(`${name}-reader-v${i + 1}`); }
            return o;
        }
        async function history(C, key, name) {
            await openWf(C, key); await wf().getByRole('button', {name: 'Activity Log', exact: true}).first().click();
            const d = page.getByRole('dialog').filter({hasText: 'Activity Log'}).last(); await d.getByText('Event', {exact: true}).first().waitFor({timeout: T}); await wait(700); await snap(name);
            return (await d.getByRole('row').allInnerTexts()).map((x) => flat(x, 160)).filter((x) => /metadata|DOI/i.test(x));
        }

        async function issueAct(C, tabName, issue, action, name) {
            await page.goto('about:blank'); await page.goto(cu(C, '/manageIssues')); await page.getByRole('tab', {name: tabName, exact: true}).click(); await wait(600);
            const r = page.getByRole('tabpanel', {name: tabName}).locator('tr.gridRow').filter({hasText: issueLabel(issue)}).first(); await r.waitFor({timeout: T}); await r.locator('a.show_extras').click(); await sleep(400);
            await r.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: action, exact: true}).click(); await wait(900);
            const ok = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last(); await ok.waitFor({timeout: T}); const m = page.locator('input[name="sendIssueNotification"]'); if (await m.count()) await m.uncheck();
            await ok.click(); await wait(1800); return (await snap(name)).notices;
        }

        async function heldMenu(C) {
            const id = (s) => C.subs[s].id;
            // A22: the menu's item held, the window answered at once
            for (const [k, hold, pause] of [['held-1', 200, 0], ['held-2', 200, 0], ['held-slow', 200, 1500], ['quick', 0, 0]]) await step(`menu-${k}`, async () => {
                await dois(C); await tick([id('Okapi')]); await openMenu(); const it = item('Assign DOIs'); const b = await it.boundingBox(); await page.mouse.move(b.x + 20, b.y + b.height / 2); const t0 = Date.now(); await page.mouse.down(); if (hold) await sleep(hold); await page.mouse.up();
                const go = page.getByRole('dialog').getByRole('button', {name: 'Assign DOIs', exact: true}); await go.waitFor({timeout: T}); if (pause) await sleep(pause); await go.click(); await page.getByRole('dialog').first().waitFor({state: 'detached', timeout: T}).catch(() => {}); const o = {goneAfter: Date.now() - t0}; await sleep(2500); o.open = await menuOpen(); const s = await snap(`menu-${k}`); o.notices = s.notices;
                if (o.open) { o.covered = await page.evaluate(() => [...document.querySelectorAll('.listPanel__item--doi')].filter((r) => r.offsetParent).map((r) => [...r.querySelectorAll('.listPanel__itemSummary input, .listPanel__itemSummary a, .listPanel__itemActions button')].map((e) => { const b = e.getBoundingClientRect(); const x = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return `${e.tagName.toLowerCase()} ${x && x.closest('.pkpDropdown__content') ? 'under the menu' : 'free'}`; }).join(', '))); if (k === 'held-1') { await page.locator('main h1').first().click(); o.closedBy = 'heading'; } else { await panel().getByRole('button', {name: 'Bulk Actions'}).click(); o.closedBy = 'Bulk Actions'; } await sleep(1600); o.openAfter = await menuOpen(); }
                return o;
            });
            for (const [k, pause] of [['keyboard-1', 300], ['keyboard-2', 300], ['keyboard-at-once', 0]]) await step(`menu-${k}`, async () => { await dois(C); await tick([id('Okapi')]); await panel().getByRole('button', {name: 'Bulk Actions'}).focus(); await page.keyboard.press('Enter'); await sleep(300); await item('Assign DOIs').focus(); await sleep(pause); const t0 = Date.now(); await page.keyboard.press('Enter'); const go = page.getByRole('dialog').getByRole('button', {name: 'Assign DOIs', exact: true}); await go.waitFor({timeout: T}); await go.focus(); await page.keyboard.press('Enter'); await page.getByRole('dialog').first().waitFor({state: 'detached', timeout: T}).catch(() => {}); const o = {goneAfter: Date.now() - t0}; await sleep(2500); o.open = await menuOpen(); await snap(`menu-${k}`); return o; });
        }

        const PARTS = {
            // ============================================================ stages: Rules 14, 15
            async stages() {
                const kinds = {enabledDoiTypes: ['publication', FILE_KIND], ...(isOJS ? {issues: [{...ISSUE1, published: true}, FUTURE]} : {})};
                const C = await world('st', kinds);
                if (isOPS) {
                    await sub(C, 'draft', {submitted: false}); await sub(C, 'submitted', {}); await sub(C, 'declined', {decisions: ['decline']}); await sub(C, 'posted', live());
                } else {
                    const review = 'sendExternalReview';
                    await sub(C, 'submission'); await sub(C, 'review', {decisions: [review]}); await sub(C, 'copyediting', {decisions: ['skipExternalReview']}); await sub(C, 'production', {decisions: ['skipExternalReview', 'sendToProduction']});
                    await sub(C, 'published', live()); await sub(C, 'declinedDesk', {decisions: ['initialDecline']}); await sub(C, 'declinedReview', {decisions: [review, 'decline']}); await sub(C, 'draft', {submitted: false});
                    await sub(C, 'sentBack', {decisions: [review, 'accept']}); await sub(C, 'sentBackDeclined', {decisions: [review, 'accept']}); await sub(C, 'publishedProduction', {decisions: ['skipExternalReview', 'sendToProduction'], ...live()});
                }
                if (isOJS) await sub(C, 'reviewed', {decisions: ['sendExternalReview', 'accept'], reviewRounds: [{reviewers: [{username: `${C.path}rv`, status: 'completed'}]}], ...live(), ...files});
                names(C); await as(C); await dois(C);
                await step('list', async () => ({rows: await list(C), tabs: await page.getByRole('tab').allInnerTexts(), db: q(`select submission_id, stage_id, status, date_submitted, submission_progress from submissions where context_id=${C.id} order by date_submitted desc nulls last`), ...(await snap('list'))}));
                if (isOJS) await step('reviewed', async () => ({...(await line(C.subs.reviewed.id)), ...(await snap('reviewed-expanded'))}));
                if (isOPS) await step('draftRow', async () => ({...(await line(C.subs.draft.id)), declined: await line(C.subs.declined.id), ...(await snap('draft-expanded'))}));
                if (!isOPS) {
                    // is a decline offered from Copyediting or Production on?
                    for (const [k, s] of [['copyediting', 'Copyediting'], ['production', 'Production'], ['published', 'Copyediting']]) await step(`buttons-${k}`, async () => { await openWf(C, k); await entry(s); await snap(`buttons-${k}`); return buttons(region('action-items')); });
                    const back = C.subs.sentBack.id;
                    await step('beforeBack', async () => { await dois(C); return line(back); });
                    const doi = (facts.beforeBack.boxes || [''])[0].replace(/^.*?: /, '');
                    await step('cancelCopyediting', () => decide(C, 'sentBack', 'Copyediting', 'Cancel Copyediting', 'cancel-copyediting'));
                    const look = async (name) => { await dois(C); const o = {list: await list(C), ...(await snap(name))}; o.byDoi = await search(C, doi); await dois(C); await press('DOI Assigned'); o.assigned = await list(C); await dois(C); await press('Needs DOI'); o.needs = await list(C); o.db = db(back); return o; };
                    await step('afterBack', () => look('after-back'));
                    await step('acceptAgain', () => decide(C, 'sentBack', null, 'Accept Submission', 'accept-again').catch(async (e) => ({error: flat(e.message, 300), nav: (await wf().locator('nav a:visible').allInnerTexts().catch(() => [])).map((x) => flat(x))})));
                    await step('afterAgain', async () => { const o = await look('after-again'); await dois(C); o.row = await line(back).catch((e) => flat(e.message, 100)); return o; });
                    await step('cancelThenDecline', async () => ({cancel: await decide(C, 'sentBackDeclined', 'Copyediting', 'Cancel Copyediting', 'cancel-2'), decline: await decide(C, 'sentBackDeclined', null, 'Decline Submission', 'decline-2')}));
                    await step('afterDecline', async () => { await dois(C); return {list: await list(C), db: db(C.subs.sentBackDeclined.id), ...(await snap('after-decline'))}; });
                }
                // one kind ticked alone
                for (const [k, types] of isOJS ? [['is', ['issue']], ['ga', ['representation']]] : isOMP ? [['ch', ['chapter']], ['fo', ['representation']]] : [['ga', ['representation']]]) {
                    const O = await world(k, {...kinds, enabledDoiTypes: types}); await sub(O, 'accepted', {...toCopy, ...files}); await sub(O, 'plain', toCopy); await sub(O, 'published', {...live(), ...files}); await as(O);
                    await step(`alone-${k}`, async () => { await dois(O); const o = {tabs: await page.getByRole('tab').allInnerTexts(), headings: await page.locator('main h1:visible, main h2:visible').allInnerTexts(), rows: await list(O), ...(await snap(`alone-${k}`))}; if (k !== 'is') { o.withFile = await line(O.subs.accepted.id); o.plain = await line(O.subs.plain.id); } return o; });
                }
            },

            // ============================================================ versions: Rules 16 to 18, 20, 25 to 28, 31, 32
            async versions() {
                const kinds = {enabledDoiTypes: ['publication', FILE_KIND], ...(isOJS ? {issues: [{...ISSUE1, published: true}, FUTURE]} : {})};
                for (const [k, yes] of isOPS ? [['vy', true], ['vn', false]] : [['v', false]]) {
                    const C = await world(k, {...kinds, ...(isOPS ? {doiVersioning: yes} : {})}); const z = (x) => `${k}-${x}`;
                    for (const s of ['Marks', 'Edits', 'Away', 'Assign', ...(isOJS ? ['Scheduled'] : []), ...(yes ? ['Own'] : [])]) await sub(C, s, {...live(), ...files});
                    names(C); await as(C); const id = (s) => C.subs[s].id;
                    const state = async (s, name, {all = false} = {}) => { await dois(C); const o = {...(await line(id(s))), db: db(id(s))}; o.snap = (await snap(z(name))).snap; if (all && o.versions) { o.all = await openVersions(id(s)); await snap(z(`${name}-all`)); await closeVersions(); } return o; };
                    const reg = (which) => filters(C, which || ['Unregistered', 'Registered', 'Needs Sync', 'Submitted']);
                    const mark = async (label, s, name) => { await dois(C); return bulk(label, [id(s)], z(name)); };
                    // --- Marks: v2 made, marked, published, marked again
                    await step(z('m0'), () => state('Marks', 'm0'));
                    await step(z('m1-new'), async () => ({left: await newVersion(C, 'Marks'), ...(await state('Marks', 'm1', {all: true}))}));
                    if (yes) await step(z('m2-typed'), async () => {
                        await dois(C); const o = {before: await openVersions(id('Marks'))}; const w = versionsWindow(); await w.getByRole('button', {name: 'Edit', exact: true}).click(); await sleep(300); o.open = await readVersions();
                        const b = w.locator('.doiListItem__versionContainer').filter({hasText: 'Version 2'}).locator('input'); await b.first().fill(`10.1234/${C.path}.two`); took(); await w.getByRole('button', {name: 'Save', exact: true}).click(); await wait(1500);
                        const s = await snap(z('m2-typed')); o.notices = s.notices; o.sent = took(); o.after = await readVersions().catch((e) => flat(e.message, 100)); return {...o, reload: await state('Marks', 'm2', {all: true})};
                    });
                    await step(z('m3-registered'), async () => ({run: await mark('Mark DOIs Registered', 'Marks', 'm3'), ...(await state('Marks', 'm3', {all: true})), filters: await reg()}));
                    await step(z('m4-published'), async () => ({publish: await publish(C, 'Marks', z('m4-publish')), ...(await state('Marks', 'm4', {all: true})), filters: await reg()}));
                    await step(z('m5-registered'), async () => ({run: await mark('Mark DOIs Registered', 'Marks', 'm5'), ...(await state('Marks', 'm5', {all: true}))}));
                    await step(z('m6-sync'), async () => ({run: await mark('Mark DOIs Needs Sync', 'Marks', 'm6'), ...(await state('Marks', 'm6')), filters: await reg()}));
                    await step(z('m7-syncAgain'), async () => ({run: await mark('Mark DOIs Needs Sync', 'Marks', 'm7'), ...(await state('Marks', 'm7'))}));
                    await step(z('m8-unregistered'), async () => ({run: await mark('Mark DOIs Unregistered', 'Marks', 'm8'), ...(await state('Marks', 'm8')), filters: await reg()}));
                    // --- Edits: two published versions, the work's DOI changed, cleared, typed again
                    await step(z('e0'), async () => { await newVersion(C, 'Edits'); const p = await publish(C, 'Edits', z('e0-publish')); return {p, ...(await state('Edits', 'e0', {all: true})), reader: await reader(C, id('Edits'), z('e0'))}; });
                    await step(z('e1-changed'), async () => { await dois(C); const o = await edit(id('Edits'), {0: `10.1234/${C.path}.new`}, z('e1')); return {...o, after: await state('Edits', 'e1', {all: true}), reader: await reader(C, id('Edits'), z('e1'))}; });
                    if (yes) await step(z('e2-versionOne'), async () => {
                        await dois(C); await openVersions(id('Edits')); const w = versionsWindow(); await w.getByRole('button', {name: 'Edit', exact: true}).click(); await sleep(300);
                        await w.locator('.doiListItem__versionContainer').filter({hasText: 'Version 1'}).locator('input').first().fill(`10.1234/${C.path}.one`); took(); await w.getByRole('button', {name: 'Save', exact: true}).click(); await wait(1500);
                        const s = await snap(z('e2')); return {notices: s.notices, sent: took(), window: await readVersions().catch((e) => flat(e.message, 100)), after: await state('Edits', 'e2', {all: true}), reader: await reader(C, id('Edits'), z('e2'))};
                    });
                    await step(z('e3-cleared'), async () => { await dois(C); const o = await edit(id('Edits'), {0: ''}, z('e3')); return {...o, after: await state('Edits', 'e3', {all: true}), reader: await reader(C, id('Edits'), z('e3'))}; });
                    await step(z('e4-bothCleared'), async () => { await dois(C); const o = await edit(id('Edits'), {1: ''}, z('e4')); return {...o, after: await state('Edits', 'e4', {all: true})}; });
                    await step(z('e5-typedOnNone'), async () => { await dois(C); const o = await edit(id('Edits'), {0: `10.1234/${C.path}.again`}, z('e5')); return {...o, after: await state('Edits', 'e5', {all: true}), reader: await reader(C, id('Edits'), z('e5'))}; });
                    await step(z('e6-history'), () => history(C, 'Edits', z('e6')));
                    // --- Away: the newer of two published versions unpublished, then the last one, then published again
                    await step(z('a0'), async () => { await newVersion(C, 'Away'); await publish(C, 'Away', z('a0-publish')); const run = await mark('Mark DOIs Registered', 'Away', 'a0'); return {run: run.notices, ...(await state('Away', 'a0'))}; });
                    await step(z('a1-newerUnpublished'), async () => ({u: await unpublish(C, 'Away', z('a1-unpublish'), 2), ...(await state('Away', 'a1', {all: true})), filters: await reg()}));
                    await step(z('a2-lastUnpublished'), async () => ({u: await unpublish(C, 'Away', z('a2-unpublish'), 1), ...(await state('Away', 'a2', {all: true})), filters: await reg()}));
                    await step(z('a3-publishedAgain'), async () => ({p: await publish(C, 'Away', z('a3-publish')), ...(await state('Away', 'a3', {all: true})), filters: await reg()}));
                    // --- Assign: the published version's DOI cleared, a newer version unpublished, "Assign DOIs"
                    await step(z('s0'), async () => { await dois(C); await edit(id('Assign'), {0: '', 1: ''}, z('s0-clear')); await newVersion(C, 'Assign'); return state('Assign', 's0', {all: true}); });
                    await step(z('s1-assigned'), async () => ({run: await mark('Assign DOIs', 'Assign', 's1'), ...(await state('Assign', 's1', {all: true}))}));
                    if (isOJS) {
                        await step('x0', async () => { const r = await mark('Mark DOIs Registered', 'Scheduled', 'x0'); await newVersion(C, 'Scheduled'); await changeIssue(C, 'Scheduled', FUTURE); return {r: r.notices, ...(await state('Scheduled', 'x0'))}; });
                        await step('x1-scheduled', async () => ({p: await publish(C, 'Scheduled', 'x1-publish', {issue: FUTURE}), ...(await state('Scheduled', 'x1')), filters: await reg()}));
                    }
                    if (yes) {
                        // version 1 "Registered", version 2 posted with a DOI of its own
                        await step('o0', async () => { const r = await mark('Mark DOIs Registered', 'Own', 'o0'); await newVersion(C, 'Own'); const p = await publish(C, 'Own', 'o0-post'); return {r: r.notices, p, ...(await state('Own', 'o0', {all: true})), filters: await reg()}; });
                        await step('o1-syncRefused', async () => ({run: await mark('Mark DOIs Needs Sync', 'Own', 'o1'), ...(await state('Own', 'o1'))}));
                        await step('o2-currentCleared', async () => { await dois(C); const e = await edit(id('Own'), {0: '', 1: ''}, 'o2'); return {e, after: await state('Own', 'o2', {all: true}), filters: await filters(C, ['Needs DOI', 'DOI Assigned', 'Needs Sync', 'Unregistered'])}; });
                        await step('o3-registered', async () => ({run: await mark('Mark DOIs Registered', 'Own', 'o3'), ...(await state('Own', 'o3', {all: true})), filters: await reg()}));
                        await step('o4-syncOlderOnly', async () => ({run: await mark('Mark DOIs Needs Sync', 'Own', 'o4'), ...(await state('Own', 'o4'))}));
                    }
                }
            },

            // ============================================================ edit: Rules 18, 19, 22, 28, 31; A3, A7, A8
            async edit() {
                const C = await world('ed', {enabledDoiTypes: ['publication', FILE_KIND], ...(isOJS ? {issues: [{...ISSUE1, published: true}]} : {})});
                await sub(C, 'Forms', live()); await sub(C, 'Other', live()); await sub(C, 'Third', live()); await sub(C, 'Mixed', {...live(), ...files}); await sub(C, 'Part', {...live(), ...files}); await sub(C, 'Plain', toCopy);
                names(C); await as(C); const id = (s) => C.subs[s].id; const F = id('Forms'); const u = C.path.slice(-6); const five = String(10000 + (C.id * 37) % 89999);
                await step('names', async () => { await dois(C); await openRow(F); const s = await snap('page'); const a = (await screen(page)).aria.main;
                    return {...s, unnamed: a.split('\n').filter((l) => /^\s*- (button|checkbox)(:|$| \[)/.test(l)).slice(0, 12), info: await panel().locator('.doiListPanel__statusInfoButton').evaluate((b) => ({text: b.innerText, label: b.getAttribute('aria-label'), title: b.title})), tickBox: await row(F).locator('input[type=checkbox]').evaluate((b) => ({label: b.getAttribute('aria-label'), labels: [...b.labels].map((l) => l.textContent.trim())}))}; });
                await step('keyboard', async () => { const b = panel().locator('.doiListPanel__statusInfoButton'); await b.focus(); await page.keyboard.press('Enter'); await wait(500); const s = await snap('status-window'); await page.keyboard.press('Escape'); await sleep(600); const after = await windowText(); const t = row(F).locator('input[type=checkbox]'); await t.focus(); await page.keyboard.press('Space'); return {window: s.dialog, afterEscape: after, ticked: await t.isChecked()}; });
                await step('beforeEdit', async () => { await dois(C); await openRow(F); const b = box(F); const v = await b.inputValue(); await b.focus(); await page.keyboard.type('zzz'); return {was: v, now: await b.inputValue(), state: await b.evaluate((e) => ({readOnly: e.readOnly, colour: getComputedStyle(e).color, background: getComputedStyle(e).backgroundColor}))}; });
                await step('openBox', async () => { await rowButton(F, 'Edit').click(); await sleep(300); const o = await box(F).evaluate((e) => ({readOnly: e.readOnly, colour: getComputedStyle(e).color, background: getComputedStyle(e).backgroundColor})); await box(F).press('Enter'); await sleep(500); o.afterEnterKey = (await view(F)).buttons; await page.keyboard.press('Escape'); await sleep(400); o.afterEscape = (await view(F)).buttons; return o; });
                await step('cleared', async () => { await dois(C); return edit(F, {0: ''}, 'cleared'); });
                const forms = {};
                for (const [k, v] of Object.entries({word: 'abc', short: '10/x', accent: `10.1234/${u}é`, amp: `10.1234/${u}a&b`, space: `10.1234/${u}a b`, quotes: `10.1234/${u}<x"q'`, leading: ` 10.1234/${u}sp`, url: `https://doi.org/10.1234/${u}url`, ok: `10.99999/${u}ok-._;()/1`, dash: `10-1234/${u}dash`, letter: `10a1234/${u}letter`, bare: `10.${five}/`, upper: `10.1234/${u}ABC`, lower: `10.1234/${u}abc`})) await step(`form-${k}`, async () => { await dois(C); forms[k] = await edit(F, {0: v}, `form-${k}`); await dois(C); return {typed: v, notices: forms[k].notices, sent: forms[k].sent, at: forms[k].boxes, reload: (await line(F)).boxes, badge: forms[k].badge}; });
                await step('used', async () => { await dois(C); return edit(id('Other'), {0: `10.1234/${u}abc`}, 'used'); });
                await step('usedOtherCase', async () => { await dois(C); return {typed: `10.1234/${u}ABC`, carried: (await line(F)).boxes, ...(await edit(id('Other'), {0: `10.1234/${u}ABC`}, 'used-other-case'))}; });
                // two rows open at once; only one saved
                await step('twoRows', async () => {
                    await dois(C); for (const s of ['Other', 'Third']) { await openRow(id(s)); await rowButton(id(s), 'Edit').click(); await sleep(200); await box(id(s)).fill(`10.1234/${u}${s}`); }
                    const o = {typed: [await box(id('Other')).inputValue(), await box(id('Third')).inputValue()]}; await snap('two-rows-typed'); took(); await rowButton(id('Third'), 'Save').click(); await wait(1200); const s = await snap('two-rows-one-saved'); o.notices = s.notices; o.sent = took();
                    o.other = await line(id('Other')); o.third = await line(id('Third')); if ((o.other.buttons || []).includes('Save')) { await rowButton(id('Other'), 'Save').click(); await wait(900); const t = await snap('two-rows-other-saved'); o.otherSaved = {notices: t.notices, sent: took(), ...(await line(id('Other')))}; } return o;
                });
                for (const [k, act] of [['filter', async () => { await press('DOI Assigned'); await press('DOI Assigned'); }], ['bulk', async () => { await bulk('Mark DOIs Unregistered', [id('Third')], 'typed-then-bulk'); }], ['collapse', async () => { for (let i = 0; i < 2; i++) { await row(id('Other')).locator('.listPanel__itemActions button').last().click(); await sleep(400); } }]]) await step(`typedThen-${k}`, async () => {
                    await dois(C); await openRow(id('Other')); await rowButton(id('Other'), 'Edit').click(); await sleep(200); await box(id('Other')).fill(`10.1234/${u}typed${k}`); took(); await act(); const o = {...(await line(id('Other'))), sent: took(), ...(await snap(`typed-then-${k}`))}; return o;
                });
                // rows of one item with different statuses
                const M = id('Mixed');
                await step('mixed-0', async () => { await dois(C); return {...(await line(M)), db: db(M)}; });
                await step('mixed-1-fileOnlyRegistered', async () => { await dois(C); const e = await edit(M, {0: ''}, 'mixed-cleared'); const r = await bulk('Mark DOIs Registered', [M], 'mixed-registered'); await dois(C); return {e: e.badge, r: r.notices, ...(await line(M)), db: db(M), filters: await filters(C)}; });
                await step('mixed-2-workTyped', async () => { await dois(C); const e = await edit(M, {0: `10.1234/${u}mixed`}, 'mixed-typed'); return {...e, db: db(M), filters: await filters(C, ['Unregistered', 'Registered'])}; });
                await step('mixed-3-sync', async () => { await dois(C); const r = await bulk('Mark DOIs Needs Sync', [M], 'mixed-sync'); await dois(C); return {r, ...(await line(M)), db: db(M), filters: await filters(C, ['Unregistered', 'Registered', 'Needs Sync'])}; });
                await step('mixed-4-bothCleared', async () => { await dois(C); return {...(await edit(M, {0: '', 1: ''}, 'mixed-both-cleared')), db: db(M)}; });
                const P = id('Part');
                await step('part-1-workRegistered', async () => { await dois(C); await edit(P, {1: ''}, 'part-cleared'); const r = await bulk('Mark DOIs Registered', [P], 'part-registered'); await dois(C); const a = await bulk('Assign DOIs', [P], 'part-assigned'); await dois(C); return {r: r.notices, a: a.notices, ...(await line(P)), db: db(P), filters: await filters(C, ['Unregistered', 'Registered', 'Needs DOI'])}; });
                // the ways out with a box typed in
                const openTyped = async (blur) => { await page.goto(cu(C, '/dashboard/editorial')); await wait(400); await page.goto(cu(C, '/dois')); await wait(600); await openRow(F); await rowButton(F, 'Edit').click(); await sleep(200); await box(F).click(); await box(F).fill(''); await page.keyboard.type(`10.1234/${u}lost`); if (blur) await box(F).blur(); questions.length = 0; took(); };
                for (const [k, leave] of [['link', async () => { await page.locator('a[href*="/management/tools"]:visible').first().click(); }], ['back', () => page.goBack()], ['reload', () => page.reload()]]) for (const blur of [false, true]) await step(`leave-${k}-${blur ? 'out' : 'in'}`, async () => {
                    await openTyped(blur); const from = page.url(); await leave(); await wait(900); const o = {from: rel(from), to: rel(page.url()), questions: [...questions], sent: took(), ...(await snap(`leave-${k}-${blur ? 'out' : 'in'}`))}; await dois(C); o.boxes = (await line(F)).boxes; return o;
                });
            },

            // ============================================================ search: Rule 21
            async search() {
                const kinds = isOJS ? ['publication', 'representation'] : isOMP ? ['publication', 'chapter', 'representation', 'file'] : ['publication', 'representation'];
                const LABEL = isOJS ? {publication: 'Articles', representation: 'Article galleys, such as a published PDF'} : isOMP ? {publication: 'Monographs', chapter: 'Chapters', representation: 'Publication Formats', file: 'Files'} : {publication: 'Preprints', representation: 'Preprint galleys, such as a published PDF'};
                const C = await world('se', {enabledDoiTypes: kinds, ...(isOPS ? {doiVersioning: true} : {}), ...(isOJS ? {issues: [{...ISSUE1, published: true}]} : {})});
                await sub(C, 'Found', {title: 'Okapi forest census', by: 'a2', ...live(), ...files, ...(isOMP ? {chapters: [{title: 'Tides', page: true}, {title: 'Harbours'}]} : {})}); await sub(C, 'Control', {title: 'Tapir seed dispersal', ...live(), ...files}); await sub(C, 'Accepted', {title: 'Narwhal forest acoustics', ...toCopy});
                names(C); await as(C); const id = C.subs.Found.id; const by = {};
                await step('dois', async () => { await dois(C); const v = await line(id); await snap('found'); return v; });
                for (const b of facts.dois.boxes || []) { const [t, d] = b.split(': '); by[t] = d; }
                const kindOf = (t) => (t === WORK ? 'publication' : isOMP ? (/ \/ /.test(t) && !/^Format/.test(t) ? 'file' : /^Format|^PDF$/.test(t) ? 'representation' : 'chapter') : 'representation');
                // a press: the file's DOI missing alone, then the chapter's too (Rule 22); the note under the table (Fields)
                if (isOMP) await step('pressMissing', async () => {
                    const o = {note: (await view(id)).text}; await snap('press-expanded'); const both = async () => { const f = await filters(C, ['Needs DOI', 'DOI Assigned']); await dois(C); return {...f, ...(await line(id))}; };
                    const file = by['PDF / article.pdf'], tides = by.Tides; await dois(C); await edit(id, {4: ''}, 'press-file-cleared'); o.fileCleared = await both(); await snap('press-file-missing');
                    await dois(C); await edit(id, {1: ''}, 'press-chapter-cleared'); o.chapterCleared = await both(); await dois(C); await edit(id, {1: tides, 4: file}, 'press-typed-back'); o.back = await both(); return o;
                });
                await step('words', async () => { const o = {}; for (const w of ['Okapi', 'okapi', 'forest', 'fores', 'Hopper', 'Grace', 'Grace Hopper', 'Hopper Grace', 'Okapi seed', 'zzzz', String(id)]) o[w] = await search(C, w); await snap('search-number'); return o; });
                await step('typed', async () => { await dois(C); await panel().locator('input[type="search"]').pressSequentially('Okapi', {delay: 60}); await wait(1500); const o = {typed: await list(C), clear: await panel().getByRole('button', {name: 'Clear search phrase'}).count()}; await panel().locator('input[type="search"]').press('Enter'); await wait(900); o.enter = await list(C); o.clearAfter = await panel().getByRole('button', {name: 'Clear search phrase'}).count(); await snap('search-set'); await panel().getByRole('button', {name: 'Clear search phrase'}).click(); await wait(900); o.cleared = await list(C); o.box = await panel().locator('input[type="search"]').inputValue(); return o; });
                const start = (d) => d.slice(0, d.indexOf('/') + 5);
                const probe = async (name) => { const o = {}; for (const [t, d] of Object.entries(by)) if (d) o[`${t} (${kindOf(t)}) ${start(d)}`] = await search(C, start(d)); await snap(name); return o; };
                await step('allTicked', () => probe('all-ticked'));
                await step('shapes', async () => { const d = by[WORK]; const o = {}; for (const [k, p] of Object.entries({whole: d, suffix: d.split('/')[1], prefix: '10.1234/', digits: '10.', other: '10.9999/', url: `https://doi.org/${d}`, upper: d.toUpperCase(), middle: d.slice(3)})) o[`${k} ${p}`] = await search(C, p); return o; });
                const dash = async (phrase, name) => { const o = {}; for (const v of ['active', 'published']) { await page.goto('about:blank'); await page.goto(cu(C, `/dashboard/editorial?currentViewId=${v}`)); await wait(500); const b = page.locator('main input[type="search"]').first(); if (!o.named) o.named = await b.evaluate((e) => ({label: e.getAttribute('aria-label'), placeholder: e.placeholder, labels: [...(e.labels || [])].map((l) => l.textContent.trim())})).catch((e) => flat(e.message, 100)); await b.fill(''); await b.pressSequentially(phrase, {delay: 30}); await b.press('Enter'); await wait(1200); o[v] = (await page.locator('main table tbody tr').allInnerTexts()).map((x) => flat(x, 90)); await snap(`${name}-${v}`); } return o; };
                await step('dashboard', async () => { const o = {}; for (const [t, d] of Object.entries(by)) if (d) o[t] = await dash(start(d), `dash-${kindOf(t)}`); o.suffix = await dash(by[WORK].split('/')[1], 'dash-suffix'); o.word = await dash('Okapi', 'dash-word'); o.prefix = await dash('10.1234/', 'dash-prefix'); return o; });
                if (isOPS) await step('olderVersion', async () => { await newVersion(C, 'Found'); await publish(C, 'Found', 'older-post'); await dois(C); const all = await openVersions(id); await snap('older-all'); return {all: all.blocks, v1: await search(C, by[WORK]), v1file: await search(C, by.PDF), dash: await dash(by[WORK], 'dash-older')}; });
                const S = new DoiSettings(page, C.path);
                const setKind = async (k, want) => { await S.goto('Setup'); await S.kindBox(LABEL[k]).setChecked(want); const r = await S.save(S.setup); return r.status(); };
                for (const k of kinds) { await step(`without-${k}`, async () => ({saved: await setKind(k, false), found: await probe(`without-${k}`), prefix: await search(C, '10.1234/'), dash: await dash(start(Object.entries(by).find(([t]) => kindOf(t) === k)[1]), `dash-without-${k}`)})); await step(`again-${k}`, () => setKind(k, true)); }
            },

            // ============================================================ bulk: Rules 22, 24; A22; v10
            async bulk() {
                const agency = isOMP ? {} : {plugins: {crossrefplugin: {enabled: true, settings: {depositorName: 'K3 Depositor', depositorEmail: 'dep@mail.test'}}}, registrationAgency: 'crossrefplugin'};
                const C = await world('bu', {...agency, enabledDoiTypes: isOJS ? ['publication', 'issue'] : ['publication'], ...(isOJS ? {publisherInstitution: 'K3 Press', onlineIssn: '0378-5955', issues: [{...ISSUE1, published: true}, FUTURE]} : {})});
                await sub(C, 'Okapi', {title: 'Okapi census', ...live()}); await sub(C, 'Tapir', {title: 'Tapir seeds', ...live()}); await sub(C, 'Wombat', {title: 'Wombat burrows', ...live()}); await sub(C, 'Narwhal', {title: 'Narwhal tusks', ...toCopy});
                names(C); await as(C); const id = (s) => C.subs[s].id;
                const EVERY = [...(isOMP ? [] : ['Export DOIs']), 'Mark DOIs Registered', 'Mark DOIs Unregistered', 'Mark DOIs Needs Sync', 'Assign DOIs', ...(isOMP ? [] : ['Deposit DOIs'])];
                await step('menu', async () => { await dois(C); const m = await openMenu(); await snap('menu'); await closeMenu(); return {menu: m, header: await panel().locator('.pkpHeader').first().getByRole('button').allInnerTexts(), rows: await list(C)}; });
                for (const a of EVERY) await step(`empty ${a}`, async () => { await dois(C); return bulk(a, null, `empty-${a}`); });
                if (!isOMP) for (const a of ['Export DOIs', 'Deposit DOIs']) await step(`unpublished ${a}`, async () => { await dois(C); return {...(await bulk(a, [id('Okapi'), id('Narwhal')], `unpublished-${a}`)), rows: await list(C)}; });
                await step('syncUnpublished', async () => { await dois(C); return bulk('Mark DOIs Needs Sync', [id('Narwhal')], 'sync-unpublished'); });
                // ticked, then out of view
                await step('hidden-search', async () => {
                    await dois(C); await tick([id('Okapi')]); const o = {}; const b = panel().locator('input[type="search"]'); await b.fill('Tapir'); await b.press('Enter'); await wait(900); o.shown = await rows().then((r) => r.map((x) => `${keyOf(C, x.id)} ticked=${x.ticked}`)); o.menu = await openMenu(); await snap('hidden-search-menu'); await closeMenu();
                    await tick([id('Tapir')]); o.run = await bulk('Mark DOIs Registered', null, 'hidden-search-run'); await dois(C); o.after = await list(C); return o;
                });
                await step('hidden-filter', async () => { await dois(C); await tick([id('Wombat')]); await press('Registered'); const o = {shown: await rows().then((r) => r.map((x) => `${keyOf(C, x.id)} ticked=${x.ticked}`)), menu: await openMenu()}; await snap('hidden-filter-menu'); await closeMenu(); o.run = await bulk('Mark DOIs Registered', null, 'hidden-filter-run'); await dois(C); o.after = await list(C); return o; });
                await step('hidden-selectAll', async () => { await dois(C); await tick([id('Narwhal')]); const b = panel().locator('input[type="search"]'); await b.fill('Tapir'); await b.press('Enter'); await wait(900); const o = {menu: await openMenu()}; const first = item('Select (All|None)'); o.label = flat(await first.innerText()); await first.click(); await sleep(400); o.shown = await rows().then((r) => r.map((x) => `${keyOf(C, x.id)} ticked=${x.ticked}`)); o.after = await openMenu(); await snap('hidden-select-all'); await closeMenu(); return o; });
                // Publication Status beside "Unregistered" (press, preprint server); two filters of one group
                if (!isOJS) await step('publicationStatus', async () => { const pub = isOPS ? 'Posted' : 'Published'; const o = {}; const read = async () => ({active: await activeFilters(), rows: await list(C)}); await dois(C); await press(pub); o.published = await read(); await press('Unpublished'); o.thenUnpublished = await read(); await press('Unregistered'); o.thenUnregistered = await read(); await snap('status-mix'); await press('Unpublished'); o.thenUnpublishedAgain = await read(); await dois(C); await press('Unregistered'); await press('Needs Sync'); o.unregisteredThenSync = await read(); await press('Needs Sync'); o.lifted = await read(); await snap('status-mix-lifted'); return o; });
                await heldMenu(C);
                await step('cancel', async () => { await dois(C); await tick([id('Okapi')]); await openMenu(); await item('Mark DOIs Unregistered').click(); const d = page.getByRole('dialog').last(); await d.waitFor(); await sleep(1300); took(); await d.getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(700); return {sent: took(), ticked: (await rows()).filter((r) => r.ticked).length, window: await windowText()}; });
                if (!isOMP) {
                    await step('deposit', async () => { await dois(C); const all = await bulk('Mark DOIs Unregistered', [id('Tapir'), id('Wombat')], 'back-to-unregistered'); await dois(C); return {all: all.notices, ...(await bulk('Deposit DOIs', [id('Tapir')], 'deposit')), rows: await list(C), row: await line(id('Tapir'))}; });
                    await step('afterReload', async () => { await dois(C); return {rows: await list(C), row: await line(id('Tapir')), filters: await filters(C, ['Submitted'])}; });
                    await step('jobs', async () => { const r = await drainJobs(app); return {passes: r.passes, counts: r.counts}; });
                    await step('error', async () => { await dois(C); const o = {rows: await list(C), row: await line(id('Tapir')), db: db(id('Tapir'))}; await snap('error'); o.filters = await filters(C, ['Has Error', 'Submitted', 'Unregistered']); await dois(C); o.sync = await bulk('Mark DOIs Needs Sync', [id('Tapir')], 'error-sync'); return o; });
                }
            },

            // ============================================================ menu: A22 without an agency, so without "Deposit All" beside the menu
            async menu() {
                const C = await world('mn', {enabledDoiTypes: ['publication'], ...(isOJS ? {issues: [{...ISSUE1, published: true}]} : {})}); await sub(C, 'Okapi', live()); await sub(C, 'Tapir', live()); await as(C); await heldMenu(C);
            },

            // ============================================================ pages: Rules 23, 24: ticks on two pages of the list
            async pages() {
                const C = await world('pg', {enabledDoiTypes: ['publication'], ...(isOJS ? {issues: [{...ISSUE1, published: true}]} : {})});
                for (let i = 1; i <= 32; i++) await sub(C, `W${i}`, live());
                await as(C); const count = async () => (await rows()).reduce((o, r) => ({shown: o.shown + 1, ticked: o.ticked + (r.ticked ? 1 : 0)}), {shown: 0, ticked: 0});
                await step('pageOne', async () => { await dois(C); await openMenu(); await item('Select All').click(); await sleep(400); await closeMenu(); return {...(await count()), menu: await openMenu(), pager: flat(await panel().locator('.pkpPagination').first().innerText().catch(() => null))}; });
                await step('pageTwo', async () => { await closeMenu(); await panel().getByRole('button', {name: 'Go to Page 2'}).click(); await wait(900); const o = {...(await count()), menu: await openMenu()}; await snap('page-two'); await closeMenu(); const r = await rows(); await tick([r[0].id]); o.tickedOne = await openMenu(); return o; });
                await step('marked', async () => { const o = await bulk('Mark DOIs Registered', null, 'two-pages-run'); o.ids = (o.sent.join(' ').match(/ids%5B%5D/g) || []).length; o.db = q(`select status, count(*) from dois where context_id=${C.id} group by status`); await dois(C); return o; });
                await step('selectAllOnTwo', async () => { await dois(C); await openMenu(); await item('Select All').click(); await sleep(400); await closeMenu(); await panel().getByRole('button', {name: 'Go to Page 2'}).click(); await wait(900); await openMenu(); await item('Select All').click(); await sleep(400); await closeMenu(); const o = {two: await count(), menu: await openMenu()}; await closeMenu(); await panel().getByRole('button', {name: 'Go to Page 1'}).click(); await wait(900); o.one = await count(); return o; });
            },

            // ============================================================ submitted: Rules 19, 28, 32 from a DOI that reads "Submitted" (no queued job is run here)
            async submitted() {
                if (isOMP) { fact('skipped', 'a press has no agency'); return; }
                const I2 = {volume: 1, number: 2, year: 2026};
                const C = await world('sb', {enabledDoiTypes: isOJS ? ['publication', 'issue'] : ['publication'], plugins: {crossrefplugin: {enabled: true, settings: {depositorName: 'K3 Depositor', depositorEmail: 'dep@mail.test'}}}, registrationAgency: 'crossrefplugin', ...(isOJS ? {publisherInstitution: 'K3 Press', onlineIssn: '0378-5955', issues: [{...ISSUE1, published: true}, {...I2, published: true}]} : {})});
                for (const k of ['Marked', 'Freed', 'Away', 'Newer']) await sub(C, k, live()); names(C); await as(C); const id = (s) => C.subs[s].id;
                const state = async (k, name) => { await dois(C); return {...(await line(id(k))), db: db(id(k)), snap: (await snap(name)).snap}; };
                await step('deposited', async () => { await dois(C); const r = await bulk('Deposit DOIs', Object.values(C.subs).map((x) => x.id), 'deposited'); const o = {notices: r.notices, sent: r.sent, rows: await list(C)}; for (const k of Object.keys(C.subs)) o[k] = db(id(k)); return o; });
                await step('marked', async () => { const before = await state('Marked', 'marked-0'); const r = await bulk('Mark DOIs Needs Sync', [id('Marked')], 'marked'); return {before, r, after: await state('Marked', 'marked-1')}; });
                await step('freed', async () => { const before = await state('Freed', 'freed-0'); const r = await bulk('Mark DOIs Unregistered', [id('Freed')], 'freed'); return {before, r: r.notices, after: await state('Freed', 'freed-1')}; });
                await step('away', async () => ({before: db(id('Away')), u: await unpublish(C, 'Away', 'away-unpublish'), after: await state('Away', 'away')}));
                await step('newer', async () => ({before: db(id('Newer')), n: await newVersion(C, 'Newer'), made: await state('Newer', 'newer-made'), p: await publish(C, 'Newer', 'newer-publish'), after: await state('Newer', 'newer')}));
                if (isOJS) await step('issue', async () => {
                    const idb = () => q(`select i.number, i.published, coalesce(d.status::text,'-') from issues i left join dois d on d.doi_id=i.doi_id where i.journal_id=${C.id} order by i.issue_id`); const rowsNow = async () => { await dois(C, {tab: 'Issues'}); return (await rows()).map((r) => `${r.name} [${r.badge}]`); };
                    await dois(C, {tab: 'Issues'}); await bulk('Assign DOIs', C.issues.map((x) => x.id), 'issues-assigned'); await dois(C); await panel().getByRole('button', {name: 'Deposit All', exact: true}).click(); const d = page.getByRole('dialog').last(); await d.waitFor({timeout: T}); const o = {asked: (await windowText())[0]}; await d.getByRole('button', {name: 'Deposit all DOIs', exact: true}).click(); await wait(1500);
                    o.submitted = idb(); o.rows = await rowsNow(); await snap('issues-submitted'); await issueAct(C, 'Back Issues', I2, 'Unpublish Issue', 'issue-unpublish'); o.unpublished = idb(); o.rowsUnpublished = await rowsNow(); await issueAct(C, 'Future Issues', I2, 'Publish Issue', 'issue-publish'); o.published = idb(); o.rowsPublished = await rowsNow(); await snap('issue-published-again'); return o;
                });
            },

            // ============================================================ issues: Rules 14, 15, 21, 22, 24 to 28, 32 on the "Issues" tab
            async issues() {
                if (!isOJS) { fact('skipped', 'OJS only'); return; }
                const I = (number, published) => ({volume: 1, number, year: 2020 + number, published});
                const C = await world('is', {enabledDoiTypes: ['publication', 'issue'], plugins: {crossrefplugin: {enabled: true, settings: {depositorName: 'K3 Depositor', depositorEmail: 'dep@mail.test'}}}, registrationAgency: 'crossrefplugin', publisherInstitution: 'K3 Press', onlineIssn: '0378-5955', issues: [I(1, true), I(2, true), I(3, false), I(4, true)]});
                await sub(C, 'InOne', {...live(I(1))}); names(C); C.subs = Object.fromEntries(C.issues.map((i) => [`No${i.number}`, {id: i.id}])); await as(C); const id = (s) => C.subs[s].id; const tab = 'Issues';
                const idb = () => q(`select i.number, i.published, coalesce(d.doi,'-'), coalesce(d.status::text,'-') from issues i left join dois d on d.doi_id=i.doi_id where i.journal_id=${C.id} order by i.issue_id`);
                await step('tab', async () => { await dois(C, {tab}); const o = {rows: await rows(), db: idb(), headings: await page.locator('main h1:visible, main h2:visible').allInnerTexts(), sidebar: flat(await side().innerText()), view: await view(id('No1')), ...(await snap('tab'))}; o.menu = await openMenu(); return o; });
                await step('assign', async () => { await dois(C, {tab}); return {...(await bulk('Assign DOIs', C.issues.map((i) => i.id), 'assign')), db: idb()}; });
                await step('search', async () => { const o = {}; const doi = idb()[0].split('|')[2]; for (const p of ['Vol. 1 No. 2', '2022', 'Vol', '2', doi, '10.1234/', 'zzzz']) o[p] = await search(C, p, {tab}); await snap('search'); return o; });
                for (const a of ['Export DOIs', 'Mark DOIs Registered', 'Mark DOIs Unregistered', 'Mark DOIs Needs Sync', 'Assign DOIs', 'Deposit DOIs']) await step(`empty ${a}`, async () => { await dois(C, {tab}); return bulk(a, null, `empty-${a}`); });
                for (const a of ['Export DOIs', 'Deposit DOIs', 'Mark DOIs Registered']) await step(`unpublished ${a}`, async () => { await dois(C, {tab}); return {...(await bulk(a, [id('No1'), id('No3')], `unpublished-${a}`)), db: idb()}; });
                await step('syncRefused', async () => { await dois(C, {tab}); return {...(await bulk('Mark DOIs Needs Sync', [id('No4')], 'sync-refused')), db: idb()}; });
                await step('registered', async () => { await dois(C, {tab}); return {...(await bulk('Mark DOIs Registered', [id('No1'), id('No2')], 'registered')), rows: await list(C), view: await view(id('No1'))}; });
                await step('sync', async () => { await dois(C, {tab}); return {...(await bulk('Mark DOIs Needs Sync', [id('No2')], 'sync')), rows: await list(C)}; });
                await step('filters', () => filters(C, undefined, tab));
                await step('filterCleared', async () => { await dois(C, {tab}); const o = {before: await list(C)}; const read = async () => ({active: await activeFilters(), rows: await list(C)}); await press('Unregistered'); o.unregistered = await read(); await press('Registered'); o.registered = await read(); await side().getByRole('button', {name: 'Clear filter: Registered'}).click(); await wait(600); o.cleared = await read(); await snap('filter-cleared'); await dois(C, {tab}); o.reloaded = await read(); return o; });
                const both = async (name) => { await dois(C, {tab}); return {rows: await list(C), db: idb(), ...(await snap(name))}; };
                await step('unpublishRegistered', async () => ({n: await issueAct(C, 'Back Issues', I(1), 'Unpublish Issue', 'unpublish-1'), ...(await both('unpublished-1'))}));
                await step('publishAgain', async () => ({n: await issueAct(C, 'Future Issues', I(1), 'Publish Issue', 'publish-1'), ...(await both('published-1'))}));
                await step('registeredAgain', async () => { await dois(C, {tab}); return {...(await bulk('Mark DOIs Registered', [id('No1')], 'registered-again')), db: idb()}; });
                await step('unregisteredThrough', async () => ({a: await issueAct(C, 'Back Issues', I(4), 'Unpublish Issue', 'unpublish-4'), b: await issueAct(C, 'Future Issues', I(4), 'Publish Issue', 'publish-4'), ...(await both('through-4'))}));
                await step('unregister', async () => { await dois(C, {tab}); return {...(await bulk('Mark DOIs Unregistered', [id('No1'), id('No3')], 'unregister')), rows: await list(C)}; });
            },

            // ============================================================ titles: Rule 16, A24
            async titles() {
                const C = await world('ti', isOJS ? {issues: [{...ISSUE1, published: true}]} : {});
                const T_ = {italic: 'Okapi <i>forest</i> census &amp; tapir', amp: 'Heron &amp; egret wading', less: 'Depth &lt; 5 m &gt; 2 m', plain: 'Plain puffin burrows', quotes: 'The "Otter\'s" holt'};
                for (const [k, title] of Object.entries(T_)) await sub(C, k, {title, ...live()});
                await sub(C, 'subtitle', {title: 'Lynx tracks', subtitle: 'snow &amp; <b>ice</b>', ...live()}); await sub(C, 'unpublished', {title: 'Narwhal <i>tusk</i> &amp; echoes', ...toCopy}); await sub(C, 'prefixed', {title: 'Otter holts', ...toCopy}); names(C); await as(C);
                await step('prefix', async () => { await at(C, 'prefixed'); const f = region('primary-items').locator('input[name="prefix-en"], input[id*="-prefix-control"]').first(); await f.waitFor({timeout: T}); await f.fill("L'"); took(); await region('primary-items').getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(1500); await snap('prefix-saved'); const editors = await page.evaluate(() => (window.tinymce ? window.tinymce.get().map((e) => `${e.id}: ${[...e.getContainer().querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || b.title).join(', ')}`) : [])); return {editors, sent: took().map((x) => x.slice(0, 160)), db: q(`select setting_name, setting_value from publication_settings where publication_id=${C.subs.prefixed.pub} and setting_name in ('prefix','title')`)}; });
                await step('rows', async () => { await dois(C); await snap('rows'); return (await rows()).map((r) => `${keyOf(C, r.id)}: ${r.name}`); });
                await step('workflow', async () => { const o = {}; for (const k of ['italic', 'subtitle', 'prefixed']) { await openWf(C, k); o[k] = flat(await page.locator('[data-cy="sidemodal-header"]').first().innerText()); await snap(`workflow-${k}`); } return o; });
                await step('failedLine', async () => { await dois(C); return bulk('Mark DOIs Registered', [C.subs.unpublished.id, C.subs.prefixed.id], 'failed-line'); });
            },
        };

        try {
            if (!PARTS[PART]) throw new Error(`PART=${PART}: one of base, ${Object.keys(PARTS).join(', ')}`);
            await PARTS[PART]();
        } catch (e) { console.log(`[${PART} FAILED]`, flat(e.stack, 900)); fact('PART-FAILED', flat(e.stack, 900)); } finally { fact('browserQuestions', questions); await close(); }
    });
}
