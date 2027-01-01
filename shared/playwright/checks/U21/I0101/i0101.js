// U21 and U24 claim check, incidentals chunk I0101 (2027-01-01): rows first seen on 3.5 (or by an issue report), driven on `main`;
// one point of U24's 3.5 Rule 17c driven on `stable-3_5_0` (OPS). Records; asserts nothing.
// U21 Rules 3a, 9b, 10, A23, OMP4; U24 Rules 17, 19, OPS1, OMP3 (and U44 Rule 20, OMP7).
//
// One job per app, the parts chained, everything twice (PROBE_RUN=r1, then r2):
//   PROBE_FEATURE=U21 PROBE_AGENT=ccI0101 PROBE_RUN=r1 node bin/probe.js ojs shared/playwright/checks/U21/I0101/i0101.js      (omp, ops; r2)
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U21-3_5 PROBE_AGENT=ccI0101 PROBE_RUN=s1 PART=versions \
//     node bin/probe.js ops shared/playwright/checks/U21/I0101/i0101.js                                                      (s2)
// The script takes the app's shared lock itself, per part and given up between steps, through bin/app-lock.sh: start it without the lock. One Chromium per process.
// PART (comma list; default every part the app has):
//   pe        OJS OMP: a Production editor with no other role in the wizard: the file's kind, "Remove", "Review" (pkp-e2e#1324 still shows)
//   delete    "Delete" > "Confirm" when it cannot be done: deleted by somebody else first, the manager role ended with the panel open
//             (Section editor, Reader or Author left), signed out in another tab, the decline reverted first; who is offered the button
//   ebm       an Editorial Board Member: the dashboard assigned and not, "View", typed addresses; the role's stage box ticked and unticked; "Assign"
//   urn       OMP (OJS the control): the URN plugin switched off: every "Identifiers" page and tab, the boxes, "Clear", the book page; by kind ticked
//   enrol     the role "Make a Submission" gives a user with none: a created Author-level role beside "Author", before and after "Author" is
//             saved, CONTEXTS contexts (default 2 on OPS, 1 on OJS and OMP) per kind of created role (no stage; the last stage)
//   many      the same where the contexts' rows fill the table's pages: MANY contexts (default OPS 14, OJS and OMP 7) seeded one after another, then
//             "Author" saved in the first four and a Reader starting in each; before any save, a Reader in each context the database lists a created role first for
//   holder    a user whose role is a created Author-level one without a stage, with the last stage, with the first; one with "Author" beside it
//   versions  OPS, both lines: the status line and, on 3.5, "All Versions" with one version and two, posted and not
// Every part seeds its own scratch contexts (tag prefix i21). Helpers read: ../I1224a/lib-submit.js (the wizard), the page objects of the line
// driven, and ../../issues/production-editor-wizard-file-type-refused/lib.js (the wizard's file rows). No other script's output is read.
// Outputs: .reports/<feature>/ccI0101/facts-<part>-<run>-<app>.json, <part>-<name>-<run>-<app>.{json,png}. Run on demand, never in CI.
const path = require('path');
const {spawn} = require('child_process');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql} = require('../../../probe');
const {kit} = require('../I1224a/lib-submit.js');
const W = require('../../issues/production-editor-wizard-file-type-refused/lib.js');

const ROOT = path.resolve(__dirname, '../../../../..');
const LINE35 = process.env.PKP_E2E_LINE === 'stable-3_5_0';
const PAGES = path.join(ROOT, LINE35 ? 'lines/stable-3_5_0/shared/playwright/pages' : 'shared/playwright/pages');
const shared = (f) => require(path.join(PAGES, f));
const ALL = {ojs: ['pe', 'delete', 'ebm', 'urn', 'enrol', 'many', 'holder'], omp: ['pe', 'delete', 'ebm', 'urn', 'enrol', 'many', 'holder'], ops: ['delete', 'ebm', 'enrol', 'many', 'holder', 'versions']};
const CONTEXTS = Number(process.env.CONTEXTS || 0);
const HOLD = 150; // seconds the app's lock is kept before a step gives it up and asks again
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The app's shared lock, held by a child until release() closes its input. */
function lock(app) {
    return new Promise((resolve, reject) => {
        const c = spawn(path.join(ROOT, 'bin/app-lock.sh'), ['shared', app.name, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'inherit']});
        c.stdout.on('data', (d) => { if (/HELD/.test(String(d))) resolve(() => new Promise((r) => { c.on('exit', r); c.stdin.end(); })); });
        c.on('error', reject); c.on('exit', (code) => reject(new Error(`lock ended ${code}`)));
    });
}

forEachApp(async (app) => {
    const A = app.name, isOJS = A === 'ojs', isOMP = A === 'omp', isOPS = A === 'ops';
    const K = kit(app);
    const PARTS = process.env.PART ? process.env.PART.split(',') : ALL[A];
    const log = (...a) => console.log(`[i0101 ${process.env.PROBE_RUN} ${A}]`, ...a);
    const STAGES = {ojs: ['Submission', 'Review', 'Copyediting', 'Production'], omp: ['Submission', 'Internal Review', 'External Review', 'Copyediting', 'Production'], ops: ['Production']}[A];
    const first = STAGES[0], last = STAGES[STAGES.length - 1];
    const u = (t, k, roles, g, f) => ({username: `${t}${k}`, roles, givenName: g, familyName: f, email: `${t}${k}@mail.test`});
    const frameOf = (page, ctx) => new (shared('WorkflowPage.js').WorkflowPage)(page, ctx, {labels: {publicationGroup: isOPS ? 'Preprint' : 'Publication', reviewStage: isOMP ? 'External Review' : 'Review'}});

    async function part(name, fn) {
        if (!PARTS.includes(name)) return;
        const F = {}, t0 = Date.now();
        let release = await lock(app), since = Date.now();
        const {page, close} = await launch(app);
        page.setDefaultTimeout(T);
        const sides = [];
        const X = {page, F, bad: [], errors: [], asked: []};
        const watch = (p, sink) => {
            p.on('response', async (r) => { if (r.status() >= 400 && !/plugin-gallery/.test(r.url())) { const row = {op: r.request().headers()['x-http-method-override'] || r.request().method(), url: rel(r.url()).slice(0, 200), status: r.status()}; sink.bad.push(row); row.body = flat(await r.text().catch(() => null), 300); } });
            p.on('pageerror', (e) => sink.errors.push(flat(e.message, 300)));
            p.on('dialog', (d) => { sink.asked.push(`${d.type()}: ${flat(d.message(), 300)}`); d.accept().catch(() => {}); });
        };
        watch(page, X);
        X.take = async () => { await sleep(100); const o = {}; for (const k of ['bad', 'errors', 'asked']) { const v = X[k].splice(0); if (v.length) o[k] = v; } return o; };
        let n = 0;
        X.snap = async (label, facts, p = page) => { let s; try { s = await screen(p); } catch (e) { s = {url: p.url(), error: flat(e.message, 300), text: {}}; } if (facts) s.facts = facts; const id = `${name}-${String(++n).padStart(2, '0')}-${label}`; record(id, s); await shot(p, id).catch(() => {}); s.id = id; return s; };
        X.step = async (key, f) => {
            const t = Date.now();
            try { F[key] = await f(); } catch (e) { F[`FAILED ${key}`] = flat(e.stack || e, 900); await X.snap(`failed-${key.replace(/\W+/g, '-')}`).catch(() => {}); }
            const rest = await X.take(); if (Object.keys(rest).length) F[`${key} (answers of 400+, script errors, browser questions)`] = rest;
            record(`facts-${name}`, F); log(`${name}.${key} ${Math.round((Date.now() - t) / 1000)} s`, JSON.stringify(F[key] || F[`FAILED ${key}`]).slice(0, 700));
            if (Date.now() - since > HOLD * 1000) { await release(); release = await lock(app); since = Date.now(); } // a waiting fix trial goes first
            return F[key];
        };
        X.as = async (who, ctx) => { await signIn(page, who, {contextPath: ctx}); await idle(page).catch(() => {}); };
        /** A second person, in a context of its own in the same browser. */
        X.side = async (who, ctx) => { const c = await page.context().browser().newContext({baseURL: app.baseURL, viewport: {width: 1280, height: 900}, reducedMotion: 'reduce'}); c.setDefaultNavigationTimeout(90_000); const p = await c.newPage(); p.setDefaultTimeout(T); p.on('dialog', (d) => d.accept().catch(() => {})); sides.push(c); await signIn(p, who, {contextPath: ctx}); await idle(p).catch(() => {}); return p; };
        try { await fn(X); } catch (e) { F.FAILED = flat(e.stack || e, 900); log(`${name} FAILED`, F.FAILED); } finally {
            for (const c of sides) await c.close().catch(() => {});
            record(`facts-${name}`, F); await close(); await release();
        }
        log(`== ${name} ${Math.round((Date.now() - t0) / 1000)} s; failed: ${Object.keys(F).filter((k) => /FAILED/.test(k)).join(', ') || 'none'}`);
    }

    // ------------------------------------------------------------------ seeds
    async function context(k, users, extra = {}) {
        const t = tag(`i21${k}`);
        const body = {tag: t, context: {name: `I0101 ${k} ${t}`, acronym: 'JPK', contactName: 'Check Contact', contactEmail: `${t}c@mail.test`}, users: users(t), ...extra};
        if (isOJS && !body.sections) body.sections = [{abbrev: 'ART', title: 'Articles'}];
        if (isOJS && !body.issues) body.issues = [{volume: 1, number: 2, year: 2014, published: true}];
        if (isOPS && !body.sections) body.sections = [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0}];
        const c = await app.api.createContext(body);
        return {t, ctx: c.path || t, id: c.contextId, url: (p) => app.url(`/index.php/${c.path || t}/en${p}`)};
    }
    const sub = async (C, k, title, extra = {}) => { const r = await app.api.createSubmission({tag: `${C.t}${k}`, context: C.ctx, submitter: `${C.t}au`, title, ...extra}); return {id: r.submissionId, pub: r.publicationId}; };
    const PUB = {published: true, ...(isOPS ? {} : {decisions: [isOMP ? 'skipInternalReview' : 'skipExternalReview', ...(isOMP ? [] : ['sendToProduction'])]}), ...(isOJS ? {issue: {volume: 1, number: 2, year: 2014}} : {})};

    // ------------------------------------------------------------------ the database, beside a screen
    const nameJoin = "left join user_group_settings s on s.user_group_id = ug.user_group_id and s.setting_name = 'name' and s.locale = 'en'";
    const held = (C, who) => sql(app, `select s.setting_value from user_user_groups x join users w on w.user_id = x.user_id join user_groups ug on ug.user_group_id = x.user_group_id ${nameJoin} where ug.context_id = ${C.id} and w.username = '${who}' and (x.date_end is null or x.date_end > now()) order by 1`).trim().split('\n').join(', ');
    const drafts = (C, who) => sql(app, `select s2.submission_id, s2.submission_progress, (select string_agg(coalesce(s.setting_value, '?'), ', ') from stage_assignments a join users w on w.user_id = a.user_id join user_groups ug on ug.user_group_id = a.user_group_id ${nameJoin} where a.submission_id = s2.submission_id and w.username = '${who}') from submissions s2 where s2.context_id = ${C.id} and exists (select 1 from stage_assignments a join users w on w.user_id = a.user_id where a.submission_id = s2.submission_id and w.username = '${who}') order by 1`).trim().split('\n').filter(Boolean);
    const authorRoles = (C) => sql(app, `select s.setting_value from user_groups ug ${nameJoin} where ug.context_id = ${C.id} and ug.role_id = 65536 order by ug.ctid`).trim().split('\n').join(', ');
    const exists = (id) => Number(sql(app, `select count(*) from submissions where submission_id = ${Number(id)}`).trim());

    // ------------------------------------------------------------------ what a page shows
    const windows = (p) => p.evaluate(() => [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => d.getClientRects().length && getComputedStyle(d).visibility !== 'hidden').map((d) => d.innerText.replace(/\s+/g, ' ').trim().slice(0, 300)));
    const panelOpen = (p) => p.locator('[data-cy="sidemodal-header"]').count();
    async function list(p) {
        await p.waitForFunction(() => ![...document.querySelectorAll('main table tbody tr')].some((tr) => /^\s*Loading/.test(tr.innerText)), null, {timeout: 15_000}).catch(() => {});
        return p.evaluate(() => {
            const t = (s) => (s || '').replace(/\s+/g, ' ').trim(); const main = document.querySelector('main') || document.body; const nav = document.querySelector('#app-nav');
            return {url: location.pathname.replace(/^\/index\.php\/[^/]+/, '') + location.search, h1: t((main.querySelector('h1') || {}).textContent), rows: [...main.querySelectorAll('table tbody tr')].filter((r) => !r.closest('[role=dialog]')).map((r) => t(r.innerText).slice(0, 200)),
                menu: nav ? [...nav.querySelectorAll('a')].map((a) => t(a.textContent)).filter(Boolean) : null};
        });
    }
    /** An address typed: the page answered, its windows and what the run of it refused. */
    async function visit(X, url, label) { const p = X.page; await X.take(); await p.goto('about:blank'); const r = await p.goto(url).catch((e) => ({status: () => flat(e.message, 200)})); await idle(p).catch(() => {}); await sleep(900); const s = await X.snap(label); return {status: r && r.status(), url: rel(p.url()), windows: await windows(p), main: flat(s.text.main, 300), ...(await X.take())}; }

    const rolesTab = async (p, C) => { const {RolesTab} = shared('RolesConfigurationPages.js'); const r = new RolesTab(p, C.ctx, {stages: STAGES}); await p.goto('about:blank'); await r.goto(); const line = (await r.pagingLine()) || ''; const m = line.match(/- (\d+) of (\d+)/); if (m && +m[1] < +m[2]) await r.chooseItemsPerPage('50'); return r; };
    async function createRole(p, C, name, stages, selfRegister = true) {
        const r = await rolesTab(p, C); const w = await r.openCreate(); await w.chooseLevel('Author'); await w.nameBox().fill(name); await w.abbrevBox().fill(name.slice(0, 2).toUpperCase());
        for (const s of STAGES) { const b = w.stageBox(s); if (await b.isEnabled()) await b.setChecked(stages.includes(s)); }
        await w.optionBox('Allow user self-registration').setChecked(selfRegister);
        const answer = (await w.save()).status(); const again = await rolesTab(p, C); return {answer, listed: await again.row(name).count(), boxes: await again.boxStates(name)};
    }
    async function saveRole(p, C, name, box, to) { const r = await rolesTab(p, C); const w = await r.openEdit(name); const b = w.optionBox(box); const was = await b.isChecked(); await b.setChecked(to === undefined ? !was : to); return `${name}: "${box}" ${was} -> ${await b.isChecked()} (${(await w.save()).status()})`; }
    const MASTHEAD = 'Consider role in masthead list';
    /** Settings > Users & Roles > a user's "Edit" > "Remove Role" on the manager-level role. */
    async function endManager(p, C, who) {
        await p.goto('about:blank'); await p.goto(C.url('/management/settings/access')); await idle(p);
        const row = p.locator('table tr').filter({hasText: `${C.t}${who}@mail.test`}).first(); await row.waitFor({timeout: T}); await row.locator('button').last().click();
        await p.getByRole('menuitem', {name: 'Edit', exact: true}).first().click(); await p.waitForURL(/management\/settings\/user\/\d+/, {timeout: T}); await idle(p);
        const role = p.locator('tr').filter({hasText: /manager/i}).filter({has: p.getByRole('button', {name: 'Remove Role'})}).first(); await role.waitFor({timeout: T}); await role.getByRole('button', {name: 'Remove Role'}).click();
        const d = p.getByRole('dialog').filter({hasText: 'Remove Role'}).last(); await d.waitFor({timeout: T}); const ended = p.waitForResponse((r) => r.url().includes('/endRole/'), {timeout: T}); await d.getByRole('button', {name: 'Remove Role', exact: true}).click(); return (await ended).status();
    }

    // ------------------------------------------------------------------ "Make a Submission"
    async function start(X, C, who, label, title, {press = true, as = null} = {}) {
        const p = X.page, o = {heldBefore: held(C, who)}; await X.take();
        await p.goto('about:blank'); await p.goto(C.url('/submission')); await idle(p).catch(() => {}); await sleep(500);
        o.heldOnOpening = held(C, who); const s = await X.snap(`${label}-start`);
        const radios = () => p.getByRole('radio').evaluateAll((els) => els.map((e) => ({group: e.name, label: (e.labels && e.labels[0] ? e.labels[0].innerText : '').trim(), checked: e.checked, value: e.value})));
        const r0 = await radios(); o.submitAs = r0.filter((r) => r.group === 'userGroupId').map((r) => `${r.label}${r.checked ? ' *' : ''}`);
        if (!(await p.getByRole('button', {name: 'Begin Submission'}).count())) { o.noForm = flat(s.text.main, 400); return {...o, ...(await X.take())}; }
        if (!press) return o;
        await K.typeRich(p, 'startSubmission-title-control', title);
        for (const name of [/meets all of these requirements/, /agree to have my data collected/]) { const b = p.getByRole('checkbox', {name}); if (await b.count()) await b.check(); }
        if (as) { const r = r0.find((x) => x.group === 'userGroupId' && x.label === as); if (!r) { o.notOffered = as; return o; } await p.locator(`input[type=radio][name="userGroupId"][value="${r.value}"]`).check(); }
        for (const g of [...new Set(r0.map((r) => r.group))]) if (!(await radios()).some((r) => r.group === g && r.checked)) await p.locator(`input[type=radio][name="${g}"]`).first().check();
        const posted = p.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/v1\/submissions(\?|$)/.test(r.url()), {timeout: T});
        await p.getByRole('button', {name: 'Begin Submission'}).click(); const a = await posted; o.begin = a.status(); if (a.status() >= 400) o.answer = flat(await a.text().catch(() => null), 300);
        await p.waitForURL(/[?&]id=\d+|authorizationDenied/, {waitUntil: 'commit', timeout: 45_000}).catch(() => { o.stayed = true; }); await p.waitForLoadState('load').catch(() => {}); await idle(p).catch(() => {}); await sleep(1200);
        const s2 = await X.snap(`${label}-begun`); o.landed = rel(p.url()).replace(/id=\d+/, 'id=N'); o.wizard = await p.locator('.pkpSteps').count(); o.shows = flat(s2.text.main, 260); o.windows = await windows(p); o.draft = drafts(C, who); o.heldAfter = held(C, who);
        return {...o, ...(await X.take())};
    }
    /** My Submissions: the rows, and what the last row's own button opens. */
    async function mine(X, C, label) {
        const p = X.page; await p.goto('about:blank'); await p.goto(C.url('/dashboard/mySubmissions')); await idle(p).catch(() => {}); await sleep(600); const o = {}; await X.snap(`${label}-mine`); const l = await list(p); o.h1 = l.h1; o.rows = l.rows; o.url = l.url; await X.take();
        const b = p.locator('main table tbody tr').first().getByRole('button').last(); if (!(await b.count())) return o; o.button = flat(await b.innerText().catch(() => null) || await b.getAttribute('aria-label'));
        await b.click(); await sleep(2000); await idle(p).catch(() => {}); const s = await X.snap(`${label}-mine-opened`); o.opened = {url: rel(p.url()).replace(/\d+/g, 'N'), main: flat(s.text.main, 250), windows: await windows(p), wizard: await p.locator('.pkpSteps').count(), ...(await X.take())}; return o;
    }

    // ================================================================== pe (OMP4's row; Rules 9b, 10)
    await part('pe', async (X) => {
        const C = await context('pe', (t) => [u(t, 'pe', ['productionEditor'], 'Petra', 'Producer'), u(t, 'au', ['author'], 'Ada', 'Author')]); const p = X.page;
        const kind = isOMP ? 'Book Manuscript' : 'Article Text';
        await X.step('begin', async () => { await X.as(`${C.t}pe`, C.ctx); return start(X, C, `${C.t}pe`, 'pe', 'A producer submits'); });
        await X.step('file', async () => { await W.toUploadFiles(p); return W.watched(p, () => W.addFile(p)); });
        await X.step('kind', async () => { const r = await W.watched(p, () => W.fileButton(p, kind).click({timeout: 10_000})); await X.snap('kind'); await W.closeDialogs(p); return r; });
        await X.step('remove', async () => { const r = await W.watched(p, async () => { await W.fileButton(p, 'Remove').click({timeout: 10_000}); await sleep(700); await p.getByRole('dialog').last().getByRole('button', {name: 'Yes', exact: true}).click({timeout: 10_000}); }); await X.snap('remove'); await p.reload(); await idle(p); return {...r, afterReload: await p.locator('.listPanel__item--submissionFile').count()}; });
        await X.step('review', async () => { await W.toUploadFiles(p); const r = await W.toReview(p); await X.snap('review'); return r; });
    });

    // ================================================================== delete (U24 Rule 19)
    await part('delete', async (X) => {
        const p = X.page, DEC = {decisions: [isOPS ? 'decline' : 'initialDecline']}, key = isOPS ? 'workflow_5' : 'workflow_1';
        const C = await context('de', (t) => [u(t, 'mg', ['manager'], 'Mona', 'Manager'), u(t, 'ms', ['manager', 'sectionEditor'], 'Mia', 'Both'), u(t, 'mr', ['manager', 'reader'], 'Mel', 'Reading'), u(t, 'ma', ['manager', 'author'], 'Max', 'Writer'), u(t, 'se', ['sectionEditor'], 'Sela', 'Editor'), u(t, 'ax', ['manager', 'sectionEditor'], 'Axa', 'Assigned'), u(t, 'au', ['author'], 'Ada', 'Author'), ...(isOPS ? [] : [u(t, 'ed', ['editor'], 'Edda', 'Chief'), u(t, 'ee', ['editor'], 'Eli', 'Assigned'), u(t, 'pe', ['productionEditor'], 'Petra', 'Producer')])]);
        const S = {}; for (const k of ['plain', 'twice', 'admin', 'section', 'reader', 'author', 'signedout', 'reverted', ...(isOPS ? [] : ['twicepe'])]) S[k] = await sub(C, k, `Paper ${k}`, {...DEC, participants: [{username: `${C.t}se`, role: 'sectionEditor'}, {username: `${C.t}ax`, role: 'sectionEditor'}, ...(isOPS ? [] : [{username: `${C.t}ee`, role: 'editor'}])]});
        S.own = await sub(C, 'own', 'Paper own', {...DEC, submitter: `${C.t}ma`}); X.F.seed = {C, S};
        const open = async (pg, id) => { const f = frameOf(pg, C.ctx); await pg.goto('about:blank'); await f.gotoEditorial(id, {menuKey: key}); await idle(pg); const b = f.actionButton('Delete'); await b.waitFor({timeout: 12_000}).catch(() => {}); return {f, b, offered: await b.count()}; };
        const dlg = (pg) => pg.getByRole('dialog', {name: 'Delete', exact: true});
        /** The open panel's "Delete", then "Confirm": what shows at once, settled, after "OK" and on a reload. */
        const confirm = async (o, k, label) => {
            await o.b.click(); await dlg(p).waitFor({timeout: T}); const r = {question: (await windows(p)).pop()}; await X.snap(`${label}-question`); await X.take();
            const got = p.waitForResponse((x) => new RegExp(`/_submissions/${S[k].id}(\\?|$)`).test(x.url()), {timeout: T}).catch(() => null);
            await dlg(p).getByRole('button', {name: 'Confirm', exact: true}).click(); const a = await got; r.answer = a && {status: a.status(), body: flat(await a.text().catch(() => null), 300)};
            await sleep(1200); r.panelAtOnce = await panelOpen(p); r.windowsAtOnce = await windows(p); const s = await X.snap(`${label}-after`); r.notices = s.notices; r.questions = s.browserDialogs; r.url = rel(p.url()); r.panel = await panelOpen(p); r.windows = await windows(p); r.list = await list(p); r.stored = exists(S[k].id); Object.assign(r, await X.take());
            r.closed = []; for (let i = 0; i < 4; i++) { const ok = p.getByRole('dialog', {name: 'Error', exact: true}).last().getByRole('button', {name: 'OK', exact: true}); if (!(await ok.count())) break; await ok.click(); await sleep(900); r.closed.push({windows: await windows(p), panel: await panelOpen(p)}); }
            await p.reload().catch(() => {}); await idle(p).catch(() => {}); await sleep(800); await X.snap(`${label}-reloaded`); r.reloadedAs = {url: rel(p.url()), windows: await windows(p), main: flat(await p.locator('body').innerText().catch(() => null), 160), ...(await X.take())}; await p.goto('about:blank'); await p.goto(C.url('/dashboard/editorial?currentViewId=declined')).catch(() => {}); await idle(p).catch(() => {}); await sleep(600); await X.snap(`${label}-declined-view`); const l = await list(p); r.declinedView = {url: l.url, h1: l.h1, listed: l.rows.some((x) => x.includes(`Paper ${k}`)), windows: await windows(p), page: l.h1 ? undefined : flat(await p.locator('body').innerText(), 200)}; r.afterReload = await X.take(); return r;
        };
        await X.step('offered', async () => { const o = {}; for (const k of ['mg', 'se', 'ax', ...(isOPS ? [] : ['ed', 'ee', 'pe']), 'admin']) { await X.as(k === 'admin' ? 'admin' : `${C.t}${k}`, C.ctx); const x = await open(p, S.plain.id); await X.snap(`offered-${k}`); o[k] = {delete: x.offered, buttons: await x.f.actionButtonLabels().catch(() => null)}; } await X.as(`${C.t}ma`, C.ctx); const y = await open(p, S.own.id); await X.snap('offered-ma-own'); o['ma, the Author of it'] = {delete: y.offered, buttons: await y.f.actionButtonLabels().catch(() => null)}; return o; });
        await X.step('plain', async () => { await X.as(`${C.t}${isOPS ? 'mg' : 'ed'}`, C.ctx); const o = await open(p, S.plain.id); await loc(p, 'workflow panel: the "Delete" button', o.b); await o.b.click(); await dlg(p).waitFor(); await dlg(p).getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(700); const kept = {panel: await panelOpen(p), delete: await o.b.count(), stored: exists(S.plain.id)}; return {kept, confirmed: await confirm(o, 'plain', 'plain')}; });
        const M = await X.side(`${C.t}mg`, C.ctx);
        const gone = async (id) => { const o = await open(M, id); await o.b.click(); await dlg(M).waitFor(); await dlg(M).getByRole('button', {name: 'Confirm', exact: true}).click(); await M.locator('[data-cy="sidemodal-header"]').waitFor({state: 'detached', timeout: T}); await idle(M); return exists(id); };
        await X.step('deleted by somebody else first', async () => { const o = await open(p, S.twice.id); const g = await gone(S.twice.id); return {leftAfterTheOther: g, ...(await confirm(o, 'twice', 'twice'))}; });
        if (!isOPS) await X.step('the same, a Production editor', async () => { await X.as(`${C.t}pe`, C.ctx); const o = await open(p, S.twicepe.id); const g = await gone(S.twicepe.id); return {leftAfterTheOther: g, ...(await confirm(o, 'twicepe', 'twicepe'))}; });
        await X.step('the same, the Site Administrator', async () => { await X.as('admin', C.ctx); const o = await open(p, S.admin.id); const g = await gone(S.admin.id); return {leftAfterTheOther: g, ...(await confirm(o, 'admin', 'admin'))}; });
        for (const [who, k, left] of [['ms', 'section', 'Section editor'], ['mr', 'reader', 'Reader'], ['ma', 'author', 'Author']]) await X.step(`manager role ended, left with ${left}`, async () => { await X.as(`${C.t}${who}`, C.ctx); const o = await open(p, S[k].id); const ended = await endManager(M, C, who); return {ended, held: held(C, `${C.t}${who}`), ...(await confirm(o, k, `ended-${k}`))}; });
        await X.step('signed out in another tab', async () => { await X.as(`${C.t}mg`, C.ctx); const o = await open(p, S.signedout.id); const tab = await p.context().newPage(); await signOut(tab); await tab.close(); return confirm(o, 'signedout', 'signedout'); });
        await X.step('the decline reverted by somebody else first', async () => { await X.as(`${C.t}mg`, C.ctx); const o = await open(p, S.reverted.id); const m = await open(M, S.reverted.id); await m.f.actionButton('Revert Decline').click(); await M.waitForURL(/decision\/record/, {timeout: T}); await idle(M); const b = M.getByRole('button', {name: 'Record Decision', exact: true}); for (let i = 0; i < 3 && !(await b.count()); i++) { await M.getByRole('button', {name: 'Continue', exact: true}).click(); await sleep(700); } const a = M.waitForResponse((r) => /\/decisions(\?|$)/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await sleep(1500); await b.click(); const sent = await a; const status = sent.status(); return {reverted: status, ...(status === 200 ? {} : {refusal: (await sent.text().catch(() => '')).slice(0, 400)}), state: sql(app, `select status from submissions where submission_id = ${S.reverted.id}`).trim(), ...(await confirm(o, 'reverted', 'reverted'))}; });
    });

    // ================================================================== ebm (U24 OPS1, Actors preamble)
    await part('ebm', async (X) => {
        const p = X.page, EBM = 'Editorial Board Member', on = [{role: 'editorialBoardMember'}];
        const C = await context('eb', (t) => [u(t, 'mg', ['manager'], 'Mona', 'Manager'), u(t, 'eb', ['editorialBoardMember'], 'Ebba', 'Board'), u(t, 'e2', ['editorialBoardMember'], 'Egon', 'Spare'), u(t, 'au', ['author'], 'Ada', 'Author')]);
        const team = on.map((x) => ({username: `${C.t}eb`, ...x})), key = isOPS ? 'workflow_5' : 'workflow_1';
        const S = {queued: await sub(C, 'q', 'Heron queued', {participants: team}), declined: await sub(C, 'd', 'Heron declined', {participants: team, decisions: [isOPS ? 'decline' : 'initialDecline']}), published: await sub(C, 'p', 'Heron published', {participants: team, ...PUB}), stranger: await sub(C, 's', 'Heron stranger')};
        if (!isOPS) S.review = await sub(C, 'r', 'Heron review', {participants: team, decisions: [isOMP ? 'skipInternalReview' : 'sendExternalReview']});
        X.F.seed = {C, S};
        const views = async (label) => { const o = {}; await p.goto('about:blank'); await p.goto(C.url('/dashboard/editorial')); await idle(p).catch(() => {}); await sleep(700); await X.snap(`${label}-landing`); const l = await list(p); o.landing = {url: l.url, h1: l.h1, rows: l.rows}; o.menu = l.menu; for (const v of ['assigned-to-me', 'active', 'declined', 'published']) { await p.goto('about:blank'); await p.goto(C.url(`/dashboard/editorial?currentViewId=${v}`)); await idle(p).catch(() => {}); await sleep(500); await X.snap(`${label}-${v}`); const x = await list(p); o[v] = {h1: x.h1, rows: x.rows}; } return o; };
        const doors = async (label) => {
            const o = {}; for (const [k, s] of Object.entries(S)) o[`typed: ${k}`] = await visit(X, C.url(`/dashboard/editorial?workflowSubmissionId=${s.id}`), `${label}-typed-${k}`);
            o['older address: queued'] = await visit(X, C.url(`/workflow/access/${S.queued.id}`), `${label}-access-queued`);
            await p.goto('about:blank'); await p.goto(C.url('/dashboard/editorial?currentViewId=assigned-to-me')); await idle(p).catch(() => {}); await list(p); await X.take(); const row = p.locator('main table tbody tr').filter({hasText: 'Heron queued'}); o.rowButtons = await row.getByRole('button').allInnerTexts();
            const b = row.getByRole('button', {name: 'View', exact: true}).first(); if (await b.count()) { await loc(p, 'dashboard row: "View"', b); await b.click(); await sleep(1500); const s = await X.snap(`${label}-view-pressed`); o.view = {url: rel(p.url()), windows: await windows(p), panel: flat(s.text.dialog, 300), ...(await X.take())}; } const more = o.rowButtons.map((x) => flat(x)).filter((x) => /^Assign/.test(x)); for (const name of [...new Set(more)]) { await p.goto('about:blank'); await p.goto(C.url('/dashboard/editorial?currentViewId=assigned-to-me')); await idle(p).catch(() => {}); await list(p); await X.take(); await row.getByRole('button', {name, exact: true}).first().click(); await sleep(1500); await X.snap(`${label}-${name.replace(/\W/g, '')}-pressed`); o[`"${name}" pressed`] = {url: rel(p.url()), windows: await windows(p), ...(await X.take())}; } return o;
        };
        await X.step('not assigned: dashboard', async () => { await X.as(`${C.t}e2`, C.ctx); return views('spare'); });
        await X.step('not assigned: typed address', () => visit(X, C.url(`/dashboard/editorial?workflowSubmissionId=${S.queued.id}`), 'spare-typed'));
        await X.step('assigned: dashboard', async () => { await X.as(`${C.t}eb`, C.ctx); return views('board'); });
        await X.step('assigned: doors', () => doors('board'));
        const M = await X.side(`${C.t}mg`, C.ctx);
        const roles = async (label) => { const {ParticipantsPanel} = shared('StageParticipantsPages.js'); const P = new ParticipantsPanel(M, C.ctx, {labels: {publicationGroup: isOPS ? 'Preprint' : 'Publication'}}); await M.goto('about:blank'); await P.goto(S.queued.id, {menuKey: key}); const w = await P.openAssign(); await X.snap(label, null, M); const o = {lines: await P.rowLines(), roles: await w.roleOptions()}; return {...o, offered: o.roles.includes(EBM), w, P}; };
        const plain = ({w, P, ...o}) => o;
        await X.step('"Assign" offers', async () => plain(await roles('assign-unticked')));
        const box = async (to) => { const r = await rolesTab(M, C); const before = (await r.boxStates(EBM))[first]; const a = (await r.pressStageBox(EBM, first)).status(); await r.reload(); return {before, answer: a, after: (await rolesTab(M, C).then((x) => x.boxStates(EBM)))[first], want: to}; };
        await X.step(`"${first}" ticked on the role`, () => box(true));
        await X.step('ticked: "Assign" offers, the second member assigned', async () => { const r = await roles('assign-ticked'); await r.w.chooseRole(EBM); await r.w.search('Egon'); await r.w.choosePerson('Egon Spare'); await r.w.ok(); await sleep(800); return {...plain(r), after: await r.P.rowLines()}; });
        await X.step('ticked: dashboard', () => views('ticked'));
        await X.step('ticked: doors', () => doors('ticked'));
        await X.step(`"${first}" unticked again`, () => box(false));
        await X.step('unticked again: dashboard of the one assigned on screen', async () => { await X.as(`${C.t}e2`, C.ctx); return {views: await views('after'), typed: await visit(X, C.url(`/dashboard/editorial?workflowSubmissionId=${S.queued.id}`), 'after-typed')}; });
    });

    // ================================================================== urn (U24 OMP3, U44 Rule 20, OMP7)
    await part('urn', async (X) => {
        const p = X.page, {UrnPluginSettings, LegacyIdentifiersWindow, GalleysPage, IssuesPage} = shared('IdentifiersPages.js');
        const ownPage = (f) => require(path.join(ROOT, 'apps', A, 'playwright/pages', f));
        const KINDS = isOMP ? ['Monographs', 'Chapters', 'Publication Formats', 'Files'] : ['Issues', 'Articles', 'Galleys'];
        const MAIN = isOMP ? 'Monographs' : 'Articles', ITEMS = isOMP ? 'Publication Formats' : 'Galleys', BACK = 'Vol. 1 No. 2 (2014)';
        const people = (t) => [u(t, 'mg', ['manager'], 'Mona', 'Manager'), u(t, 'au', ['author'], 'Ada', 'Author')];
        const works = async (C) => ({pub: await sub(C, 'p', 'Heron published', {...PUB, ...(isOMP ? {publicationFormats: [{name: 'PDF', file: 'article.pdf'}], chapters: [{title: 'Chapter One'}]} : {galleys: [{label: 'PDF', file: 'article.pdf', locale: 'en'}]})}), queued: await sub(C, 'q', 'Heron queued')});
        const items = isOMP ? ['chapter', 'format', 'file'] : ['galley', 'issue'];
        const plug = (C) => new UrnPluginSettings(p, C.ctx);
        const settle = async (on, C) => { const s = plug(C); await s.openPlugins(); if ((await s.enabledBox().isChecked()) === on) return null; await s.setEnabled(on); return (await X.snap(on ? 'switched-on' : 'switched-off')).notices; };
        const setUp = async (C, kinds) => { const s = plug(C); await s.openPlugins(); if (!(await s.enabledBox().isChecked())) await s.setEnabled(true); await s.openSettings(); for (const k of KINDS) await s.setKind(k, kinds.includes(k)); await s.prefixBox().fill('urn:nbn:de:0000-'); await s.resolverBox().fill('https://nbn-resolving.de/'); await s.namespaceSelect().selectOption('urn:nbn:de'); await s.suffixRadio('default').check(); await X.snap(`settings-${kinds.length}`); await s.saveAccepted(); return kinds; };
        /** The version's pages as listed and, when "Identifiers" is there, what it opens. */
        const page_ = async (C, s, label) => {
            const f = frameOf(p, C.ctx); await p.goto('about:blank'); await f.gotoEditorial(s.id); await f.expectVersionLoaded().catch(() => {}); await f.expandLatestVersionNode().catch(() => {}); await idle(p); const o = {pages: (await f.menuEntries()).filter((e) => e.level === 3).map((e) => e.label)}; o.listed = o.pages.includes('Identifiers'); if (!o.listed) { await X.snap(label); return o; }
            await X.take(); await f.menuLink('Identifiers').last().click(); await idle(p); await sleep(1500); await idle(p); await X.snap(label);
            return {...o, heading: flat(await f.heading().innerText()), content: flat(await f.primaryColumn().innerText().catch(() => null), 400), left: flat(await f.controlsLeft().innerText().catch(() => null), 200), urnField: await f.primaryColumn().locator('.pkpFormField').filter({hasText: 'URN'}).count(), buttons: (await f.primaryColumn().locator('button:visible').allInnerTexts()).map((x) => flat(x)), ...(await X.take())};
        };
        const win = async (C, s, kind) => {
            await p.goto('about:blank'); let w; const f = frameOf(p, C.ctx);
            if (kind === 'galley') w = await (async () => { const g = new GalleysPage(p, f); await g.open(s.id, s.pub); return g.openEdit('PDF'); })();
            else if (kind === 'issue') { const i = new IssuesPage(p, C.ctx); await i.open({back: true}); w = await i.openEdit(BACK); }
            else if (kind === 'chapter') { await f.gotoEditorial(s.id, {menuKey: `publication_${s.pub}_chapters`}); await f.expectPageHeading('Chapters'); const {ChapterList} = ownPage('ChapterPages.js'); w = new LegacyIdentifiersWindow(p, (await new ChapterList(p).openEdit('Chapter One')).dialog()); }
            else { const P = new (ownPage('PublicationFormatPages.js').PublicationFormatsPage)(p, C.ctx); await P.gotoEditorial(s.id, s.pub); if (kind === 'format') w = new LegacyIdentifiersWindow(p, (await P.openEdit('PDF')).dialog()); else { await P.pressRowEntry(P.fileRows('PDF').first(), 'Edit'); const d = p.getByRole('dialog').filter({has: p.getByRole('tab')}).last(); await d.waitFor({timeout: 15_000}); w = new LegacyIdentifiersWindow(p, d); } }
            await idle(p); await sleep(500); return w;
        };
        const tab = async (C, s, kind, label, act) => {
            let w = await win(C, s, kind); const o = {tabs: await w.tabNames()};
            if (!o.tabs.includes('Identifiers')) { await X.snap(`${label}-${kind}`); return o; }
            const read = async (x, l) => { await x.openIdentifiersTab(); await idle(p); const has = await x.urnArea().count(); const r = {urn: has ? flat(await x.urnArea().innerText(), 300) : null, box: (await x.assignBox().count()) ? ((await x.assignBox().isChecked()) ? 'ticked' : 'unticked') : 'none', clear: has ? await x.clearLink().count() : 0, save: await x.saveButton().count()}; await X.snap(l); return r; };
            Object.assign(o, await read(w, `${label}-${kind}`)); await X.take();
            if (act === 'clear' && o.clear) { const q = await w.pressClear(w.clearLink(), 'Are you sure you wish to delete the existing URN?'); o.question = flat(await q.innerText()); await q.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1300); await idle(p); const s1 = await X.snap(`${label}-${kind}-cleared`); o.clearNotices = s1.notices; w = await win(C, s, kind); o.cleared = await read(w, `${label}-${kind}-cleared-again`); }
            if (act === 'assign' && o.box !== 'none') { await w.assignBox().check(); const a = p.waitForResponse((r) => /update-identifiers/.test(r.url()), {timeout: T}).catch(() => null); await w.saveButton().click(); const r = await a; await sleep(1200); await idle(p); const s1 = await X.snap(`${label}-${kind}-saved`); o.saved = {status: r && r.status(), windowOpen: await w.dialog.count(), notices: s1.notices}; w = await win(C, s, kind); o.reopened = await read(w, `${label}-${kind}-reopened`); }
            return {...o, ...(await X.take())};
        };
        const tabs = async (C, s, label, act, kinds = items) => { const o = {}; for (const k of kinds) o[k] = await tab(C, s, k, label, act).catch((e) => ({FAILED: flat(e.message, 400)})); return o; };
        const reader = async (C, s, label) => { const c = await p.context().browser().newContext({baseURL: app.baseURL}); const g = await c.newPage(); const r = await g.goto(C.url(isOMP ? `/catalog/book/${s.id}` : `/article/view/${s.id}`)); await idle(g).catch(() => {}); await X.snap(label, null, g); const o = {status: r.status(), lines: (await g.locator('body').innerText()).split('\n').map((l) => l.trim()).filter((l) => /urn/i.test(l)), source: [...new Set((await g.content()).match(/urn:nbn:[\w.\-:%]+/g) || [])]}; await c.close(); return o; };
        const C = await context('ua', people), S = await works(C); X.F.seed = {C, S}; await X.as(`${C.t}mg`, C.ctx);
        await X.step('never switched on', async () => ({page: await page_(C, S.pub, 'never-page'), tabs: await tabs(C, S.pub, 'never')}));
        await X.step('on, every kind: assigned', async () => { const o = {kinds: await setUp(C, KINDS), page: await page_(C, S.pub, 'on-page')}; const f = frameOf(p, C.ctx); const field = f.primaryColumn().locator('.pkpFormField').filter({hasText: 'URN'}).first(); await field.getByRole('button', {name: 'Assign', exact: true}).click(); await f.primaryColumn().getByRole('button', {name: 'Save', exact: true}).click(); await idle(p); await sleep(700); o.assigned = await page_(C, S.pub, 'on-page-assigned'); o.tabs = await tabs(C, S.pub, 'on', 'assign'); o.reader = await reader(C, S.pub, 'on-reader'); return o; });
        await X.step('off', async () => { const o = {notices: await settle(false, C)}; const s = plug(C); await s.openPlugins(); o.row = {text: flat(await s.row().innerText()), arrow: await s.row().locator('a.show_extras').count()}; o.published = await page_(C, S.pub, 'off-page'); o.queued = await page_(C, S.queued, 'off-page-queued'); o.tabs = await tabs(C, S.pub, 'off'); o.reader = await reader(C, S.pub, 'off-reader'); return o; });
        if (isOMP) await X.step('off: "Clear"', async () => ({tabs: await tabs(C, S.pub, 'offclear', 'clear', ['chapter', 'format']), reader: await reader(C, S.pub, 'offclear-reader')}));
        if (isOMP) await X.step('off: the box ticked and saved', async () => ({tabs: await tabs(C, S.pub, 'offassign', 'assign'), reader: await reader(C, S.pub, 'offassign-reader')}));
        await X.step('on again', async () => ({notices: await settle(true, C), page: await page_(C, S.pub, 'again-page'), tabs: await tabs(C, S.pub, 'again', isOMP ? 'assign' : undefined), reader: await reader(C, S.pub, 'again-reader')}));
        await X.step(`on, "${MAIN}" unticked, off: the way to clear the entry`, async () => { const o = {kinds: await setUp(C, KINDS.filter((k) => k !== MAIN))}; o.on = await page_(C, S.pub, 'untick-on-page'); await settle(false, C); o.off = await page_(C, S.pub, 'untick-off-page'); o.tabs = await tabs(C, S.pub, 'untick-off'); return o; });
        for (const only of [MAIN, ITEMS]) await X.step(`another: only "${only}", then off`, async () => { const D = await context(only === MAIN ? 'um' : 'ui', people), s = await works(D); await X.as(`${D.t}mg`, D.ctx); const k = `only-${only.replace(/\W/g, '')}`; await setUp(D, [only]); const o = {on: await page_(D, s.pub, `${k}-on`), onTabs: await tabs(D, s.pub, `${k}-on`)}; await settle(false, D); o.off = await page_(D, s.pub, `${k}-off`); o.offTabs = await tabs(D, s.pub, `${k}-off`); return o; });
    });

    // ================================================================== enrol (U21 Rule 3a, A23)
    await part('enrol', async (X) => {
        for (const [kind, stages] of [['none', []], ['last', [last]]]) for (let i = 1; i <= (CONTEXTS || (isOPS ? 2 : 1)); i++) await X.step(`${kind} ${i}`, async () => {
            const C = await context(`e${kind[0]}${i}`, (t) => [u(t, 'mg', ['manager'], 'Mona', 'Manager'), u(t, 'se', ['sectionEditor'], 'Sela', 'Editor'), ...[1, 2, 3, 4].map((k) => u(t, `r${k}`, ['reader'], `Rui${k}`, 'Reader'))]);
            const M = await X.side(`${C.t}mg`, C.ctx), o = {t: C.t}, name = kind === 'none' ? 'Nostage' : 'Lateonly';
            const take = async (k, when) => { await X.as(`${C.t}${k}`, C.ctx); const r = await start(X, C, `${C.t}${k}`, `${kind}${i}-${k}`, `Started by ${k}`); o[when] = {held: r.heldAfter || r.heldOnOpening, onOpening: r.heldOnOpening, draft: r.draft, landed: r.landed, wizard: r.wizard, shows: r.wizard ? undefined : r.shows, noForm: r.noForm, bad: r.bad, errors: r.errors, stored: authorRoles(C)}; if (!r.wizard && r.draft) o[when].mine = await mine(X, C, `${kind}${i}-${k}`); };
            await take('r1', 'before the role is created'); o.created = await createRole(M, C, name, stages); await take('r2', 'created, "Author" never saved');
            o.saved1 = await saveRole(M, C, 'Author', MASTHEAD); await take('r3', '"Author" saved with a change'); o.saved2 = await saveRole(M, C, 'Author', MASTHEAD); await take('r4', '"Author" saved back'); await take('se', 'a Section editor after it');
            await M.goto('about:blank'); await M.goto(C.url('/management/settings/access')); await idle(M); await M.locator('tr').filter({hasText: '@mail.test'}).first().waitFor({timeout: T}).catch(() => {}); await sleep(500); await X.snap(`${kind}${i}-users`, null, M); o.users = (await M.locator('tr').filter({hasText: '@mail.test'}).allInnerTexts()).map((x) => flat(x, 200)); await M.context().close(); return o;
        });
    });

    // ================================================================== many (U21 A23: when the order changes)
    await part('many', async (X) => {
        const N = Number(process.env.MANY || (isOPS ? 14 : 7)), all = [], word = {Production: 'production'};
        const users = (t) => [u(t, 'mg', ['manager'], 'Mona', 'Manager'), ...[1, 2, 3].map((k) => u(t, `r${k}`, ['reader'], `Rui${k}`, 'Reader'))];
        // what the app's own unordered query returns first, and where the rows lie
        const order = (C) => sql(app, `select s.setting_value from (select * from user_groups where role_id in (65536) and context_id in (${C.id})) ug ${nameJoin}`).trim().split('\n').join(', ');
        const where = (C) => sql(app, `select s.setting_value || ' ' || ug.ctid from user_groups ug ${nameJoin} where ug.context_id = ${C.id} and ug.role_id = 65536 order by ug.ctid`).trim().split('\n').join(', ');
        await X.step('seed', async () => { for (let i = 1; i <= N; i++) { const late = i % 2 === 0; all.push(Object.assign(await context(`m${i}`, users, {customRoles: [late ? {key: 'made', level: 'author', name: 'Lateonly', abbrev: 'LA', stages: [word[last]]} : {key: 'made', level: 'author', name: 'Nostage', abbrev: 'NO'}]}), {i})); } return all.map((C) => `${C.i} ${C.t}: ${order(C)} | ${where(C)}`); });
        const go = async (C, k, when) => { await X.as(`${C.t}${k}`, C.ctx); const expected = order(C); const r = await start(X, C, `${C.t}${k}`, `${C.i}-${k}`, `Started by ${k}`); const o = {when, queryLists: expected, stored: where(C), held: r.heldAfter || r.heldOnOpening, draft: r.draft, landed: r.landed, wizard: r.wizard, shows: r.wizard ? undefined : r.shows, bad: r.bad, errors: r.errors}; if (!r.wizard) o.mine = await mine(X, C, `${C.i}-${k}`); return o; };
        await X.step('no role saved, a created role listed first', async () => { const o = {}; for (const C of all.filter((c) => /^(Nostage|Lateonly)/.test(order(c))).slice(0, 2)) o[C.i] = await go(C, 'r1', 'nothing saved'); return Object.keys(o).length ? o : `none of ${N}`; });
        for (const C of all.slice(0, 4)) await X.step(`context ${C.i}`, async () => { const o = {before: order(C)}; await X.as(`${C.t}mg`, C.ctx); o.save1 = await saveRole(X.page, C, 'Author', MASTHEAD); o.after1 = await go(C, 'r2', '"Author" saved with a change'); await X.as(`${C.t}mg`, C.ctx); o.save2 = await saveRole(X.page, C, 'Author', MASTHEAD); o.after2 = await go(C, 'r3', '"Author" saved back'); return o; });
    });

    // ================================================================== holder (U21 Rules 3a, 4a; a created Author-level role)
    await part('holder', async (X) => {
        const word = {Submission: 'submission', Production: 'production'};
        const C = await context('ho', (t) => [u(t, 'mg', ['manager'], 'Mona', 'Manager'), u(t, 'hn', ['nostage'], 'Nils', 'Nostage'), u(t, 'hl', ['lateonly'], 'Lena', 'Late'), ...(isOPS ? [] : [u(t, 'hf', ['firstonly'], 'Finn', 'First')]), u(t, 'hb', ['author', 'nostage'], 'Bo', 'Both')], {customRoles: [{key: 'nostage', level: 'author', name: 'Nostage', abbrev: 'NO'}, {key: 'lateonly', level: 'author', name: 'Lateonly', abbrev: 'LA', stages: [word[last]]}, ...(isOPS ? [] : [{key: 'firstonly', level: 'author', name: 'Firstonly', abbrev: 'FI', stages: [word[first]]}])]});
        X.F.seed = {C};
        for (const k of ['hn', 'hl', ...(isOPS ? [] : ['hf'])]) await X.step(k, async () => { await X.as(`${C.t}${k}`, C.ctx); return {start: await start(X, C, `${C.t}${k}`, k, `Held by ${k}`), mine: await mine(X, C, k)}; });
        await X.step('hb', async () => { await X.as(`${C.t}hb`, C.ctx); const o = {asOffered: await start(X, C, `${C.t}hb`, 'hb-offered', 'Held by both')}; for (const as of o.asOffered.submitAs.map((x) => x.replace(/ \*$/, ''))) o[as] = await start(X, C, `${C.t}hb`, `hb-${as}`, `Held by both as ${as}`, {as}); return o; });
        await X.step('the way round: "Author" ticked on the own profile', async () => { await X.as(`${C.t}hn`, C.ctx); const {ProfilePage} = shared('ProfilePage.js'); await p_(X, C.url('/user/profile/roles')); const pr = new ProfilePage(X.page, C.ctx); const offered = await pr.currentContextRoleLabels(); await pr.roleBox('Author').check(); await pr.save(); await idle(X.page); return {offered, start: await start(X, C, `${C.t}hn`, 'hn-after', 'Held by hn, Author ticked')}; });
    });
    async function p_(X, url) { await X.page.goto('about:blank'); await X.page.goto(url); await idle(X.page).catch(() => {}); }

    // ================================================================== versions (U24 Rule 17; 3.5 Rule 17c)
    await part('versions', async (X) => {
        const p = X.page, C = await context('ve', (t) => [u(t, 'mg', ['manager'], 'Mona', 'Manager'), u(t, 'au', ['author'], 'Ada', 'Author')]);
        const S = {queued: await sub(C, 'q', 'Heron queued'), posted: await sub(C, 'p', 'Heron posted', PUB)}; X.F.seed = {C, S}; const f = frameOf(p, C.ctx);
        const read = async (s, label, {author = false} = {}) => {
            await p.goto('about:blank'); if (author) await f.gotoAuthor(s.id); else await f.gotoEditorial(s.id); await f.expectVersionLoaded().catch(() => {}); await idle(p); await f.revealPublicationEntry('Title & Abstract').catch(() => {}); await f.menuLink('Title & Abstract').last().click().catch(() => {}); await idle(p); await sleep(600);
            const o = {left: flat(await f.controlsLeft().innerText().catch(() => null), 300), right: (await f.controlsRight().locator('button').allInnerTexts().catch(() => [])).map((x) => flat(x)), menu: (await p.locator('[data-cy="sidemodal-header"]').evaluate((h) => [...h.closest('[role=dialog]').querySelectorAll('nav a')].map((a) => a.textContent.replace(/\s+/g, ' ').trim())))};
            const b = f.controlsLeft().getByRole('button', {name: 'All Versions', exact: true}); o.allVersions = await b.count(); if (o.allVersions) { await loc(p, 'publication page: "All Versions"', b); await b.click(); await sleep(500); o.entries = (await p.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); await shot(p, `versions-${label}-open`, {viewport: true}).catch(() => {}); await b.click(); await sleep(300); } await X.snap(label, o); return o;
        };
        const answer = async (button) => { await f.controlsRight().getByRole('button', {name: button, exact: true}).click(); await sleep(1200); await idle(p); const s = await X.snap(`window-${button.replace(/\W/g, '')}`); const d = p.getByRole('dialog').last(); const names = (await d.getByRole('button').allInnerTexts()).map((x) => flat(x)); const yes = names.find((x) => /^(Yes|Unpost|Post|Create|Create New Version|OK|Confirm)$/.test(x)); await d.getByRole('button', {name: yes, exact: true}).last().click(); await sleep(1800); await idle(p); return {window: flat(s.text.dialog, 250), names, pressed: yes}; };
        await X.as(`${C.t}mg`, C.ctx);
        await X.step('one version, not posted', () => read(S.queued, 'queued'));
        await X.step('one version, posted', () => read(S.posted, 'posted'));
        if (LINE35) {
            await X.step('a second version made beside it', async () => { const w = await answer('Create New Version'); return {w, ...(await read(S.posted, 'two'))}; });
            await X.step('the first version unposted too', async () => { await f.chooseVersion(1); const w = await answer('Unpost'); return {w, ...(await read(S.posted, 'two-unposted'))}; });
        }
        else {
            const each = async (label) => { await p.goto('about:blank'); await f.gotoEditorial(S.posted.id); await f.expectVersionLoaded().catch(() => {}); await idle(p); await f.revealPublicationEntry('Title & Abstract').catch(() => {}); const o = {}; for (const v of await f.versionNodeLabels()) { await f.selectVersionPage(v); await idle(p); await sleep(500); await X.snap(`${label}-${v.replace(/\W+/g, '-')}`); o[v] = {left: flat(await f.controlsLeft().innerText(), 200), right: (await f.controlsRight().locator('button').allInnerTexts().catch(() => [])).map((x) => flat(x))}; } return o; };
            await X.step('a second version made beside it', async () => { await p.goto('about:blank'); await f.gotoEditorial(S.posted.id); await f.expectVersionLoaded().catch(() => {}); await idle(p); const l = f.createNewVersionLink(); await l.waitFor({timeout: T}); await sleep(700); await l.click(); const d = p.getByRole('dialog').filter({has: p.locator('select[name="versionSource"]')}).last(); await d.locator('select[name="versionStage"]').waitFor({timeout: T}); await sleep(900); await X.snap('version-window'); await d.getByRole('button', {name: 'Confirm', exact: true}).click(); await d.waitFor({state: 'detached', timeout: T}); await idle(p); return each('two'); });
            await X.step('the first version unposted too', async () => { await f.selectVersionPage((await f.versionNodeLabels())[0]); await idle(p); const w = await answer('Unpost'); return {w, versions: await each('two-unposted')}; });
        }
        await X.step('the only version posted, then unposted', async () => { const s = await sub(C, 'o', 'Heron once', PUB); await read(s, 'once-posted'); const w = await answer('Unpost'); return {w, ...(await read(s, 'once-unposted'))}; });
        await X.step('the Author', async () => { await X.as(`${C.t}au`, C.ctx); return {queued: await read(S.queued, 'author-queued', {author: true}), posted: await read(S.posted, 'author-posted', {author: true})}; });
    });
    note(`i0101.js ${process.env.PROBE_RUN} ${A} ended: parts ${PARTS.join(', ')}`);
});
