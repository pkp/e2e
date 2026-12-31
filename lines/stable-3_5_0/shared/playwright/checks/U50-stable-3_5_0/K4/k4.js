// U50 on stable-3_5_0, claim check chunk K4: publishing, the current issue, "Unpublish Issue", "Delete", the order of "Back
// Issues", the issue email, the notification, the History lines (spec lines/stable-3_5_0/docs/specs/U50-issues.md: Fields, the
// "Publish Issue" window; Rules 16 to 20; Side effects to "Identifiers"; Settings 7, 8; register A2 A3 A12 A15 A19 A23 A25 A26;
// td30 td31 td32 td35 td38).
//
// One script, no state file: every part seeds its own scratch journals (tag prefix u50k4<part>). PART= one or more of (comma
// separated; default all but `ctl` on OJS; on OMP and OPS only `ctl` runs):
//   pub    Rule 16 (dates, empty issue, Cancel and the window's other ways out), Rule 17, the email, the notification, Settings 7;
//          pressed as Journal Manager, Editor, Production Editor and Site Administrator in turn
//   unpub  Rules 16, 18, A2 (td31): two versions, an article unscheduled and declined, one declined while "Scheduled"
//   hist   Side effects, "Released articles" and "Articles taken offline" (td35)
//   del    Rule 19, A3, A12 (td32)
//   order  Rule 20, A19, A23
//   ids    Side effects, "Identifiers"; the email's DOI and URN lines; A24 A25 A26
//   none   A15: a journal that does not publish online
//   newj   Settings 8, Settings 7's default: a journal made on "Create Journal"
//   galw   Fields, the galley window's "Galley Label", "Language" and "URL Path" (a journal whose primary language is French)
//   ctl    OMP, OPS (and OJS as the positive control): read-only on publicknowledge
// The script takes the app's shared lock itself and gives it up between screens every HOLD seconds, so it is NOT wrapped in
// bin/app-lock.sh. Each part twice, PROBE_RUN=s1 then s2:
//   PART=pub PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U50-stable-3_5_0 PROBE_AGENT=ccK4 \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U50-stable-3_5_0/K4/k4.js      (ctl: all three apps)
// Facts: k4-facts-<part>-<run>-<app>.json; each screen k4-<part>-<label>-<run>-<app>.json / .png.
// Database reads are evidence only. No assertions: the script records, the reader judges.
const fs = require('fs');
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {launch, signIn, shot, record, loc, note, idle, tag, sql, apiAs, drainJobs, serverLog, outFile} = kit;

const ROOT = path.resolve(__dirname, '../../../../../../..');
const HOLD = 150;
const T = 45_000;
const NOTIF = 268435477; // NOTIFICATION_TYPE_PUBLISHED_ISSUE
const ALL = ['pub', 'unpub', 'hist', 'del', 'order', 'ids', 'none', 'newj', 'galw'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const RUN = process.env.PROBE_RUN || 's1';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 900) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+(\/index\.php)?/, '');
const V = (v, n, y) => `Vol. ${v} No. ${n} (${y})`;
const PUB = /^\s*(Schedule For Publication|Publish)\s*$/;

let holder = null, heldSince = 0, appName = null;
const take = () => new Promise((resolve, reject) => {
    if (holder) return resolve();
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
async function screen(p) { const s = await kit.screen(p); if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } return s; }

/** The workflow panel as data. */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    if (!root) return {panel: false, body: txt(document.body).slice(0, 300)};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`);
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => (txt(b) || b.getAttribute('aria-label')) + (b.disabled ? ' [disabled]' : '')).filter(Boolean) : null);
    const [prim, act, cl, cr] = ['primary-items', 'action-items', 'controls-left', 'controls-right'].map(q);
    const date = prim ? prim.querySelector('[name="datePublished"]') : null;
    const f = prim ? prim.querySelector('.pkpFormField--selectIssue') : null;
    return {header: txt(header), heading: txt(root.querySelector('.pkp-modal-scroll-container h2')), left: txt(cl), right: btns(cr), actions: btns(act), date: date ? date.value : null, issue: txt(f),
        primary: prim ? txt(prim).slice(0, 300) : null, menu: [...root.querySelectorAll('nav a')].filter(vis).map((a) => (a.textContent || '').trim().replace(/\s+/g, ' '))};
}).catch((e) => ({error: String(e.message)}));

kit.forEachApp(async (app) => {
    appName = app.name; await take();
    const isOJS = app.name === 'ojs';
    const pages = path.join(ROOT, 'lines/stable-3_5_0/shared/playwright/pages');
    const {IssuesAdmin, ISSUES_TEXT: TEXT, ISSUES_REQUEST: REQ} = require(path.join(pages, 'IssuesPages.js'));
    const {PublisherIdSettings, UrnPluginSettings} = require(path.join(pages, 'IdentifiersPages.js'));
    const {TasksPanel} = require(path.join(pages, 'NotificationsPages.js'));
    const {PublishScreen} = isOJS ? require(path.join(ROOT, 'lines/stable-3_5_0/apps/ojs/playwright/pages/PublishSchedulePages.js')) : {};
    const {DecisionPage} = isOJS ? require(path.join(ROOT, 'lines/stable-3_5_0/apps/ojs/playwright/pages/ReviewStagePages.js')) : {};
    const slog = serverLog(app); const mark0 = slog.mark();

    for (const part of isOJS ? (process.env.PART ? PARTS : ALL) : ['ctl']) {
        if (!isOJS && !PARTS.includes('ctl') && process.env.PART) return;
        const mgr = await launch(app); const vis = await launch(app); const other = await launch(app);
        const page = mgr.page; const facts = {}; const dialogs = []; const paths = [];
        const fact = (k, v) => { facts[k] = v; record(`k4-facts-${part}`, facts); console.log(`[k4 ${RUN} ${app.name} ${part}] ${k}`, JSON.stringify(v).slice(0, 700)); };
        for (const b of [mgr, other]) b.page.on('dialog', async (d) => { dialogs.push({type: d.type(), message: d.message()}); await d.accept().catch(() => {}); });
        const u = (c, p) => app.url(`/index.php/${c}${p}`);
        async function snap(name, p = page) { let s; try { s = await screen(p); } catch (e) { s = {url: p.url(), screenError: flat(e.message, 300)}; } record(`k4-${part}-${name}`, s); await shot(p, `k4-${part}-${name}`).catch(() => {}); return s; }
        /** One step: a failure is recorded as FAILED and the part goes on. */
        async function step(name, fn) {
            const t0 = Date.now();
            try { const r = await fn(); if (r !== undefined) fact(name, r); } catch (e) { fact(`${name} FAILED`, flat(e.stack || e.message, 900)); await snap(`err-${name}`.replace(/\W+/g, '-')); }
            console.log(`[k4 ${part}] ${name}: ${Math.round((Date.now() - t0) / 1000)} s`);
        }
        const who = new Map();
        async function as(user, c, p = page) { if (who.get(p) === `${user}@${c}`) return; await signIn(p, user, {contextPath: c}); await idle(p); who.set(p, `${user}@${c}`); }

        // -------------------------------------------------------------------------------- the Issues page
        const gridRead = (p, tab) => p.getByRole('tabpanel', {name: tab, exact: true}).locator('table').first().evaluate((tb) => {
            const f = (e) => { const c = e.querySelector('.gridCellContainer') || e; return (c.textContent || '').split('$(function')[0].replace(/\s+/g, ' ').trim(); };
            return {rows: [...tb.querySelectorAll('tbody tr.gridRow')].filter((tr) => tr.offsetParent !== null).map((tr) => [...tr.querySelectorAll(':scope > td')].map(f).join(' | ')),
                empty: [...tb.querySelectorAll('tbody.empty')].filter((b) => b.offsetParent !== null).map((b) => b.innerText.trim()).join(' ')};
        });
        /** Both lists; `links`: also what each row's arrow offers. */
        async function lists(c, name, {links = false} = {}) {
            const ia = new IssuesAdmin(page, c); const out = {};
            for (const [k, tab] of [['future', 'Future Issues'], ['back', 'Back Issues']]) {
                await ia.goto(tab); await idle(page); const g = await gridRead(page, tab); out[k] = g.rows.length ? g.rows : g.empty;
                out[`${k}Order`] = await ia.grid(tab).locator('.pkp_linkaction_orderItems:visible').count();
                if (links) { out[`${k}Links`] = {}; for (const r of g.rows) { const n = r.split(' | ')[0]; out[`${k}Links`][n] = await ia.rowActionNames(tab, n); } }
                await snap(`${name}-${k}`);
            }
            return out;
        }
        const win = (p = page) => p.getByRole('dialog', {name: 'Publish Issue', exact: true});
        async function openPublish(c, name) { const ia = new IssuesAdmin(page, c); await ia.goto('Future Issues'); return ia.openPublish(name); }
        async function publish(c, name, {mail = false, label}) {
            const w = await openPublish(c, name); const s = await snap(`${label}-window`); const n0 = dialogs.length;
            const o = {window: flat(s.text.dialog), outline: await w.outline(), mailTicked: await w.mailBox().isChecked()};
            if (!mail) await w.mailBox().uncheck();
            o.since = new Date(); await w.ok(); await wait(1200);
            o.queued = sql(app, `select count(*) from jobs where payload like '%IssuePublishedNotifyUsers%'`);
            o.notices = (await screen(page)).notices; o.dialogs = dialogs.slice(n0); return o;
        }
        async function question(c, tab, name, link, text, answer, req, label) {
            const ia = new IssuesAdmin(page, c); await ia.goto(tab);
            const d = await ia.openQuestion(tab, name, link, text); const s = await snap(`${label}-question`);
            const o = {text: flat(await d.innerText()), windows: flat(s.text.dialog, 300)};
            const r = await ia.answer(d, answer, req); o.status = r && r.status ? r.status() : null; o.notices = (await screen(page)).notices; return o;
        }
        const unpublish = (c, n, l, a = 'OK') => question(c, 'Back Issues', n, 'Unpublish Issue', TEXT.unpublishQuestion, a, REQ.unpublish, l);
        const makeCurrent = (c, n, l, a = 'OK') => question(c, 'Back Issues', n, 'Current Issue', TEXT.currentQuestion, a, REQ.current, l);
        const del = (c, tab, n, l, a = 'OK') => question(c, tab, n, 'Delete', TEXT.confirmDelete, a, REQ.deleteIssue, l);
        const dbIssues = (id) => sql(app, `select volume||'.'||number||'/'||year, published, date_published, (issue_id = (select current_issue_id from journals j where j.journal_id=i.journal_id)) from issues i where journal_id=${id} order by issue_id`).split('\n');
        const dbArt = (id) => sql(app, `select 's'||s.status||' stage'||s.stage_id, 'v'||p.version, p.status, p.date_published, p.issue_id from submissions s join publications p using (submission_id) where s.submission_id=${id} order by p.publication_id`).split('\n');
        const orders = (id) => sql(app, `select i.volume||'.'||i.number||' seq '||o.seq from custom_issue_orders o join issues i using (issue_id) where o.journal_id=${id} order by o.seq`).split('\n');
        async function toc(c, tab, name, label) {
            const ia = new IssuesAdmin(page, c); await ia.goto(tab); const w = await ia.openManagementByName(tab, name); const o = await w.tocOutline(); await snap(`${label}-toc`); return o;
        }

        // -------------------------------------------------------------------------------- the reader side, signed out
        async function reader(c, label, arts = {}) {
            const p = vis.page; const o = {};
            await p.goto(u(c, '/index')); const cur = p.locator('.pkp_navigation_primary').getByRole('link', {name: 'Current', exact: true});
            await snap(`${label}-home`, p); o.homeCurrent = flat(await p.locator('.current_issue').first().innerText({timeout: 1500}).catch(() => null), 300);
            if (await cur.count()) { await cur.first().click(); await idle(p); } else { o.noCurrentLink = true; await p.goto(u(c, '/issue/current')); }
            await snap(`${label}-current`, p); o.current = {at: rel(p.url()), h1: flat(await p.locator('.pkp_structure_main h1').first().innerText().catch(() => null)), text: flat(await p.locator('.pkp_structure_main').innerText().catch(() => null), 300)};
            await p.goto(u(c, '/issue/archive')); await snap(`${label}-archive`, p);
            o.archive = (await p.locator('.obj_issue_summary a.title').allInnerTexts()).map((x) => flat(x)); if (!o.archive.length) o.archiveText = flat(await p.locator('.pkp_structure_main').innerText().catch(() => null), 200);
            for (const [k, id] of Object.entries(arts)) o[k] = await article(c, id, `${label}-${k}`);
            return o;
        }
        async function article(c, id, label) {
            const p = vis.page; const r = await p.goto(u(c, `/article/view/${id}`)); const s = await snap(label, p);
            return r.status() === 200 ? {status: 200, title: flat(await p.locator('h1.page_title').innerText().catch(() => null), 120), published: flat(await p.locator('.item.published').innerText().catch(() => null), 200), issue: flat(await p.locator('.item.issue').innerText().catch(() => null), 120)} : {status: r.status(), text: flat(s.text.main || s.aria.main || await p.locator('body').innerText(), 60)};
        }
        // -------------------------------------------------------------------------------- the workflow
        const wfp = (c, p = page) => new PublishScreen(p, c);
        async function wf(c, id, label, versions = 0) {
            const w = wfp(c); await w.gotoEditorial(id); await w.openIssuePage(); await idle(page); await wait(400);
            if (!versions) { await snap(label); const i = await wfInfo(page); return {header: flat(i.header, 200), left: i.left, right: i.right, issue: i.issue, date: i.date}; }
            const o = {};
            for (let v = 1; v <= versions; v++) { await w.chooseVersion(v); await idle(page); await wait(600); await snap(`${label}-v${v}`); const i = await wfInfo(page); o[`v${v}`] = {left: i.left, right: i.right, issue: i.issue, date: i.date}; if (v === 1) o.header = flat(i.header, 200); }
            return o;
        }
        /** Every stage entry of the workflow menu, with the buttons it offers. */
        async function stages(c, id, label) {
            const w = wfp(c); await w.gotoEditorial(id); await idle(page); const o = {};
            for (const st of ['Submission', 'Review', 'Copyediting', 'Production']) {
                const l = w.menuLink(st).first(); if (!(await l.count())) { o[st] = 'no entry'; continue; }
                await l.click(); await idle(page); await wait(700); const s = await snap(`${label}-${st}`); const i = await wfInfo(page); o[st] = {heading: i.heading, actions: i.actions, right: i.right, primary: flat(i.primary, 160), decline: /Decline Submission/.test(s.text.dialog || '')};
            }
            return o;
        }
        async function confirmPublish(w) {
            const b = w.confirmationBody().getByRole('button').filter({hasText: PUB}).last(); await b.waitFor({timeout: T}); const text = flat(await w.confirmationBody().innerText(), 300);
            await w.confirmPublishing(flat(await b.innerText())); await idle(page); return text;
        }
        /** Schedule (or publish) an article into `issue` on its workflow; `date` is typed on its "Issue" page first. */
        async function schedule(c, id, issue, {date, label = 'sched'} = {}) {
            const w = wfp(c); await w.gotoEditorial(id); await w.openIssuePage();
            if (date) await w.saveEntry('datePublished', date);
            const b = w.controlsRight().getByRole('button').filter({hasText: PUB}).first(); await b.waitFor({timeout: T}); await b.click();
            const iw = w.issueSelect(); await iw.or(w.confirmationBody()).first().waitFor({timeout: T});
            if (await iw.isVisible()) { await w.pickIssue(issue); await w.saveIssueWindow(); }
            const text = await confirmPublish(w); await wait(600); await snap(label); return {text, db: dbArt(id)};
        }
        /** "Create New Version", its title changed, its issue changed to `issue` when named; not published. */
        async function newVersion(c, id, {title, issue, publishIt = false, label = 'newversion'}) {
            const w = wfp(c); await w.gotoEditorial(id); await w.openIssuePage(); await w.createNewVersion(); await idle(page); await wait(1500);
            await w.gotoEditorial(id); await w.openIssuePage(); await w.expectVersion(2); const o = {before: (await wfInfo(page)).issue};
            if (issue) await w.assignIssueOnPage(/Vol\./.test(o.before || '') || /Change/.test(o.before || '') ? 'Change Issue' : 'Assign to Issue', issue);
            if (title) { await w.selectPage('Title & Abstract'); await idle(page); await w.saveTitle(title).catch((e) => { o.titleError = flat(e.message, 200); }); }
            if (publishIt) { await w.gotoEditorial(id); await w.openIssuePage(); const b = w.controlsRight().getByRole('button').filter({hasText: PUB}).first(); o.button = flat(await b.innerText()); await b.click(); o.confirm = await confirmPublish(w); }
            await wait(600); await snap(label); o.db = dbArt(id); return o;
        }
        const logs = new Map();
        /** The History lines an article gained since the last read of it. */
        async function gained(c, id, label) {
            const w = wfp(c); await w.gotoEditorial(id); await idle(page); const d = await w.openActivityLog(); await d.locator('tr.gridRow').first().waitFor({timeout: T}); await idle(page);
            const rows = (await d.locator('tr.gridRow').evaluateAll((e) => e.map((r) => [...r.querySelectorAll(':scope > td')].map((t) => (t.innerText || '').replace(/^\s*Settings\s*/, '').replace(/\s+/g, ' ').trim()).join(' | '))));
            await snap(label); const before = [...(logs.get(id) || [])]; const fresh = [];
            for (const r of rows) { const i = before.indexOf(r); if (i >= 0) before.splice(i, 1); else fresh.push(r); }
            logs.set(id, rows); return {total: rows.length, gained: logs.size && (fresh.length < rows.length || !before.length) ? fresh : rows, gone: before,
                inOrder: sql(app, `select e.log_id||' '||e.message||' '||coalesce((select u.username from users u where u.user_id=e.user_id),'-') from event_log e where e.assoc_type=1048585 and e.assoc_id=${id} order by e.log_id desc limit 5`).split('\n')};
        }
        // -------------------------------------------------------------------------------- mail and tasks
        async function inbox(user, since) {
            const r = await app.mail._get('/api/v1/search', {query: `to:"${user}@mail.test"`, limit: '50'}).catch((e) => ({error: flat(e.message)})); if (r.error) return r.error;
            return (r.messages || []).filter((m) => !since || new Date(m.Created) >= since).map((m) => ({subject: m.Subject, from: m.From && `${m.From.Name} <${m.From.Address}>`, id: m.ID}));
        }
        const subjects = async (names, since) => { const o = {}; for (const n of names) { const l = await inbox(n, since); o[n.replace(t, '')] = Array.isArray(l) ? l.map((m) => `${m.subject} [from ${m.from}]`) : l; } return o; };
        const bell = (id) => sql(app, `select u.username, count(*) from notifications n join users u using (user_id) where n.context_id=${id} and n.type=${NOTIF} group by 1 order by 1`).split('\n');
        const drain = async () => { const r = await drainJobs(app); return {passes: r.passes, counts: r.counts, output: flat(r.output.split('\n').filter((l) => /IssuePublished|FAIL|rror/.test(l)).join(' '), 400)}; };
        async function mailBody(id, label) {
            const full = await app.mail.fullMessage(id); const html = full.HTML || ''; fs.writeFileSync(outFile(`k4-mail-${label}.html`), html); const strip = (h) => flat(String(h).replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' '), 1600);
            return {subject: full.Subject, from: full.From, to: full.To, links: [...html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => `${strip(m[2])} -> ${m[1]}`), text: strip(html), doi: (html.match(/DOI:/g) || []).length, urn: (html.match(/URN:/g) || []).length, publishedLine: /Published:/.test(html), toc: /obj_issue_toc/.test(html)};
        }
        async function tasks(user, c, label) {
            const p = other.page; await as(user, c, p); await p.goto(u(c, '/user/profile')); await idle(p);
            const t = new TasksPanel(p); try { await t.open(); await wait(600); await snap(`${label}-tasks`, p); return {rows: (await t.rowTexts()).map((x) => flat(x, 200)), says: /An issue has been published/.test(await t.dialog().innerText())}; } catch (e) { await snap(`${label}-tasks`, p); return {at: rel(p.url()), error: flat(e.message, 200)}; }
        }
        /** Drag a grid row below another: the page object's drag, mirrored. */
        async function dragBelow(moving, target) {
            const from = await moving.boundingBox(); const to = await target.boundingBox(); const x = from.x + 40; const y = from.y + from.height / 2;
            await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y + 6, {steps: 4}); await page.mouse.move(x, to.y + to.height - 4, {steps: 20}); await page.mouse.move(x, to.y + to.height + 8, {steps: 6}); await page.mouse.up();
        }
        // -------------------------------------------------------------------------------- seeds
        const t = tag(`u50k4${part}`);
        const person = (k, role, extra = {}) => ({username: `${t}${k}`, givenName: k.toUpperCase(), familyName: 'Person', roles: [role], ...extra});
        const U = (k) => `${t}${k}`;
        async function journal(k, spec) { const c = await app.api.createContext({tag: `${t}${k}`, ...spec, context: {name: `Journal ${k} ${t}`, ...(spec.context || {})}}); paths.push(c.path); return {path: c.path, id: c.contextId, issues: c.issues, name: `Journal ${k} ${t}`}; }
        async function sub(c, k, title, spec = {}) { const r = await app.api.createSubmission({context: c.path, submitter: spec.submitter || U('au'), tag: `${t}${k}`, title, ...spec}); return r.submissionId; }
        const PROD = {decisions: ['skipExternalReview', 'sendToProduction']};
        const into = (volume, number, year, more = {}) => ({published: true, issue: {volume, number, year}, ...more});
        const SECTIONS = [{title: 'Articles', abbrev: 'ART', wordCount: 0}, {title: 'Reviews', abbrev: 'REV', wordCount: 0}];
        const PEOPLE = [person('mg', 'manager'), person('ed', 'editor'), person('pe', 'productionEditor'), person('au', 'author')];

        try {
            // ================================================================================ pub
            if (part === 'pub') {
                let C, S = {};
                const names = ['mg', 'ed', 'pe', 'au', 'se', 'cp', 'rv', 'rd', 'rn', 're', 'px'];
                await step('seed', async () => {
                    C = await journal('a', {sections: SECTIONS, users: [...PEOPLE, person('se', 'sectionEditor'), person('cp', 'copyeditor'), person('rv', 'externalReviewer'), person('rd', 'reader'), person('rn', 'reader'), person('re', 'reader'), {...person('px', 'reader'), roles: [], pastRoles: [{role: 'reader'}]}],
                        issues: [{volume: 1, number: 1, year: 2025, datePublished: '2025-03-01', published: true}, {volume: 1, number: 2, year: 2026}, {volume: 1, number: 3, year: 2026}, {volume: 0, number: 9, year: 2020}]});
                    S.r = await sub(C, 'r', 'Old tides', into(1, 1, 2025)); S.dated = await sub(C, 'd', 'Dated currents', PROD); S.plain = await sub(C, 'p', 'Plain waves', {...PROD, section: 'REV'}); S.seeded = await sub(C, 's', 'Seeded storms', into(1, 2, 2026)); S.late = await sub(C, 'l', 'Late winds', PROD);
                    return {C, S, people: names.map(U)};
                });
                await step('settings7', async () => {
                    const o = {}; const p = other.page;
                    for (const [k, i, want] of [['rd'], ['rn', 0, false], ['re', 1, true]]) {
                        await as(U(k), C.path, p); await p.goto(u(C.path, '/user/profile')); await idle(p); await p.getByRole('tab', {name: 'Notifications', exact: true}).click(); await idle(p);
                        const f = p.locator('form#notificationSettingsForm'); await f.waitFor({timeout: T});
                        const read = () => f.evaluate((form) => ['notificationPublishedIssue', 'emailNotificationPublishedIssue'].map((n) => { const b = form.querySelector(`#${n}`); return b && `${b.checked ? '[x]' : '[ ]'} ${(b.closest('label') || b.parentElement).textContent.replace(/\s+/g, ' ').trim()}`; }));
                        o[k] = {arrives: await read(), sentence: flat(await f.locator('.section').filter({hasText: 'An issue has been published.'}).last().innerText(), 250)};
                        if (want !== undefined) { await f.locator(i ? '#emailNotificationPublishedIssue' : '#notificationPublishedIssue').setChecked(want); await f.getByRole('button', {name: 'Save', exact: true}).click(); await idle(p); await wait(800); o[k].notices = (await screen(p)).notices; await p.reload(); await idle(p); await p.getByRole('tab', {name: 'Notifications', exact: true}).click(); await f.waitFor({timeout: T}); await idle(p); o[k].after = await read(); }
                        await snap(`settings7-${k}`, p);
                    }
                    return o;
                });
                await as(U('mg'), C.path);
                await step('scheduleDated', () => schedule(C.path, S.dated, V(1, 2, 2026), {date: '2023-05-05', label: 'sched-dated'}));
                await step('schedulePlain', () => schedule(C.path, S.plain, V(1, 2, 2026), {label: 'sched-plain'}));
                await step('scheduleLate', () => schedule(C.path, S.late, V(1, 3, 2026), {label: 'sched-late'}));
                await step('typeDate', async () => {
                    const ia = new IssuesAdmin(page, C.path); await ia.goto('Future Issues'); const w = await ia.openManagementByName('Future Issues', V(1, 2, 2026)); const f = await w.openData(); await f.typeDate('2026-01-15'); await snap('typedate'); const r = await f.save(); await idle(page); return {status: r.status(), db: dbIssues(C.id)};
                });
                await step('before', async () => ({lists: await lists(C.path, 'before', {links: true}), reader: await reader(C.path, 'before', S)}));
                await step('waysOut', async () => {
                    const o = {}; const n = V(1, 2, 2026);
                    for (const [way, press] of [['Cancel', (w) => w.dialog().getByRole('link', {name: 'Cancel', exact: true}).click()], ['Close', (w) => w.dialog().getByRole('button', {name: 'Close', exact: true}).first().click()], ['Escape', () => page.keyboard.press('Escape')]]) {
                        const n0 = dialogs.length; const w = await openPublish(C.path, n); if (way === 'Cancel') { await loc(page, 'Publish Issue window: the email box', w.mailBox()); await loc(page, 'Publish Issue window: "OK"', w.dialog().getByRole('button', {name: 'OK', exact: true})); }
                        await w.mailBox().uncheck(); await press(w); await wait(1200); await idle(page); const s = await snap(`waysout-${way}`);
                        o[way] = {stillOpen: await win().isVisible().catch(() => false), dialogs: dialogs.slice(n0), notices: s.notices, db: dbIssues(C.id)[1]};
                        const again = await openPublish(C.path, n); o[way].reopenedTicked = await again.mailBox().isChecked(); await again.cancel();
                    }
                    return o;
                });
                let since;
                await step('publishTyped', async () => { const o = await publish(C.path, V(1, 2, 2026), {mail: true, label: 'typed'}); since = o.since; o.atOnce = await subjects(names.map(U), since); o.db = dbIssues(C.id); return o; });
                await step('afterTyped', async () => ({lists: await lists(C.path, 'aftertyped', {links: true}), reader: await reader(C.path, 'aftertyped', S), wfDated: await wf(C.path, S.dated, 'aftertyped-wf-dated'), wfPlain: await wf(C.path, S.plain, 'aftertyped-wf-plain'), wfSeeded: await wf(C.path, S.seeded, 'aftertyped-wf-seeded')}));
                await step('issuePage', async () => { await vis.page.goto(u(C.path, `/issue/view/${C.issues[1].id}`)); await snap('issuepage', vis.page); return flat(await vis.page.locator('.pkp_structure_main').innerText(), 600); });
                await step('mail', async () => {
                    const o = {notifBefore: bell(C.id), drain: await drain()}; o.subjects = await subjects(names.map(U), since); o.notif = bell(C.id);
                    const adm = await app.mail.find({to: 'admin@mail.test', contains: C.name, since, timeoutMs: 8000}).then((m) => m.Subject).catch((e) => flat(e.message, 120)); o.admin = adm;
                    const m = (await inbox(U('rd'), since)).find((x) => /Just published/.test(x.subject)); if (m) o.body = await mailBody(m.id, 'typed-rd');
                    const p = vis.page; await p.setContent(fs.readFileSync(outFile('k4-mail-typed-rd.html'), 'utf8')); await shot(p, 'k4-pub-mail-rendered'); await p.goto('about:blank'); return o;
                });
                await step('tasks', async () => {
                    const o = {}; for (const k of ['rd', 'au', 'mg']) o[k] = await tasks(U(k), C.path, k);
                    const p = other.page; await as(U('rd'), C.path, p); await p.goto(u(C.path, '/index')); o.readerHome = flat((await snap('reader-signedin-home', p)).text.main || await p.locator('body').innerText(), 300); const r = await p.goto(u(C.path, '/notification')); o.notificationPage = {status: r.status(), text: flat(await p.locator('body').innerText(), 80)}; await snap('notification-address', p); return o;
                });
                await as(U('ed'), C.path);
                await step('publishUndated', async () => { const o = await publish(C.path, V(1, 3, 2026), {mail: false, label: 'undated'}); o.db = dbIssues(C.id); o.wfLate = await wf(C.path, S.late, 'undated-wf-late'); o.late = await article(C.path, S.late, 'undated-late'); o.drain = await drain(); o.subjects = await subjects(names.map(U), o.since); o.notif = bell(C.id); return o; });
                await as(U('pe'), C.path);
                await step('publishEmpty', async () => { const o = await publish(C.path, V(0, 9, 2020), {mail: true, label: 'empty'}); o.db = dbIssues(C.id); o.lists = await lists(C.path, 'empty', {links: true}); o.reader = await reader(C.path, 'empty'); o.drain = await drain(); o.subjects = await subjects(names.map(U), o.since); o.notif = bell(C.id); const m = (await inbox(U('rd'), o.since)).find((x) => /Just published/.test(x.subject)); if (m) o.body = await mailBody(m.id, 'empty-rd'); return o; });
                await as('admin', C.path);
                await step('makeCurrentCancel', async () => ({...await makeCurrent(C.path, V(1, 2, 2026), 'current-cancel', 'Cancel'), db: dbIssues(C.id)}));
                await step('makeCurrent', async () => ({...await makeCurrent(C.path, V(1, 2, 2026), 'current-ok'), db: dbIssues(C.id), lists: await lists(C.path, 'current-ok', {links: true}), reader: await reader(C.path, 'current-ok')}));
                await as(U('mg'), C.path);
                await step('template', async () => {
                    const o = {}; await page.goto(u(C.path, '/management/settings/workflow')); await idle(page); const tb = page.getByRole('tab', {name: 'Emails', exact: true}); o.emailsTab = await tb.count(); await tb.first().click(); await idle(page); o.workflowEmails = flat((await snap('template-workflow')).text.main, 900);
                    const l = page.getByRole('link', {name: /templates/i}).first(); o.link = await l.count() ? flat(await l.innerText()) : null; if (o.link) { await l.click(); await idle(page); await wait(800); } else { await page.goto(u(C.path, '/management/settings/manageEmails')); await idle(page); }
                    const s = await snap('template-list'); o.at = rel(page.url()); o.item = flat((s.text.main || '').split('\n').filter((x) => /Issue Published|issue is published/i.test(x)).join(' / ')); return o;
                });
            }
            // ================================================================================ unpub
            if (part === 'unpub') {
                let C, S = {}; const older = V(1, 1, 2024), cur = V(1, 2, 2025);
                await step('seed', async () => {
                    C = await journal('a', {users: PEOPLE, issues: [{volume: 1, number: 1, year: 2024, datePublished: '2024-03-01', published: true}, {volume: 1, number: 2, year: 2025, datePublished: '2025-03-01', published: true}]});
                    S.old = await sub(C, 'o', 'Older reef', into(1, 1, 2024)); S.one = await sub(C, '1', 'One version', into(1, 2, 2025)); S.two = await sub(C, '2', 'Two versions', into(1, 2, 2025)); S.decl = await sub(C, '3', 'To be declined', into(1, 2, 2025)); S.api = await sub(C, '4', 'Declined while scheduled', into(1, 2, 2025)); return {C, S};
                });
                await as(U('mg'), C.path);
                await step('twoVersions', () => newVersion(C.path, S.two, {title: 'Two versions, the newer title', label: 'two-v2'}));
                const reads = async (l, twoOnly = false) => { const o = {lists: await lists(C.path, l), db: Object.fromEntries(Object.entries(S).map(([k, id]) => [k, dbArt(id)])), reader: await reader(C.path, l, S)}; for (const k of twoOnly ? [] : ['one', 'decl', 'api']) o[`wf-${k}`] = await wf(C.path, S[k], `${l}-wf-${k}`); o['wf-two'] = await wf(C.path, S.two, `${l}-wf-two`, 2); return o; };
                await step('before', async () => ({...await reads('before'), toc: await toc(C.path, 'Back Issues', cur, 'before')}));
                await step('unpublishCancel', async () => ({...await unpublish(C.path, cur, 'cancel', 'Cancel'), db: dbIssues(C.id)}));
                await step('unpublishCurrent', async () => ({...await unpublish(C.path, cur, 'unpub'), db: dbIssues(C.id)}));
                await step('afterUnpublish', async () => ({...await reads('unpub'), toc: await toc(C.path, 'Future Issues', cur, 'unpub')}));
                await step('dateKept', async () => { const ia = new IssuesAdmin(page, C.path); await ia.goto('Future Issues'); const w = await ia.openManagementByName('Future Issues', cur); const f = await w.openData(); const v = await f.dateBox().inputValue(); await snap('datekept'); return v; });
                await step('stagesScheduled', () => stages(C.path, S.decl, 'decl-scheduled'));
                // while "Scheduled": the way back from Copyediting, on the screen when offered, else its decision page typed, else the API
                await step('declineScheduled', async () => {
                    const o = {before: dbArt(S.api)}; const typed = async (d, name) => {
                        const r = await page.goto(u(C.path, `/decision/record/${S.api}?decision=${d}`)); await idle(page); await wait(1200); const s = await snap(`api-${name}`); const x = {status: r.status(), h1: flat(await page.getByRole('heading', {level: 1}).first().innerText({timeout: 3000}).catch(() => null)), text: flat(s.text.main || s.text.dialog, 300)};
                        const rec = page.getByRole('button', {name: 'Record Decision', exact: true});
                        for (let i = 0; i < 6 && x.h1; i++) { await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); await wait(700); if (await rec.isVisible().catch(() => false)) break; const skip = page.getByRole('button', {name: 'Skip this email', exact: true}); const cont = page.getByRole('button', {name: 'Continue', exact: true}); if (await skip.isVisible().catch(() => false)) await skip.click(); else if (await cont.isVisible().catch(() => false)) await cont.click(); else break; }
                        if (await rec.isVisible().catch(() => false)) { const a = page.waitForResponse((q) => /\/decisions/.test(q.url()) && q.request().method() === 'POST', {timeout: T}).catch(() => null); await rec.click(); const q = await a; await wait(1500); const s2 = await snap(`api-${name}-recorded`); x.recorded = q && {status: q.status(), body: q.status() >= 400 ? flat(await q.text(), 300) : undefined}; x.after = flat(s2.text.dialog || s2.text.main, 300); } else x.noRecordButton = true;
                        x.db = dbArt(S.api); return x;
                    };
                    const stage = () => Number(sql(app, `select stage_id from submissions where submission_id=${S.api}`));
                    if (stage() === 4) { o.stagesFirst = await stages(C.path, S.api, 'api-scheduled'); o.typedBack = await typed(30, 'back'); }
                    if (stage() === 4) { await page.goto(u(C.path, '/dashboard/editorial')); await idle(page); const r = await apiAs(page, 'POST', `submissions/${S.api}/decisions`, {decision: 30}); o.apiBack = {status: r.status(), body: r.status() >= 400 ? flat(await r.text(), 300) : undefined, db: dbArt(S.api)}; }
                    o.stagesBack = await stages(C.path, S.api, 'api-back');
                    o.wfBack = await wf(C.path, S.api, 'api-back-wf');
                    o.typedDecline = await typed(8, 'decline');
                    if (Number(sql(app, `select status from submissions where submission_id=${S.api}`)) !== 4) { await page.goto(u(C.path, '/dashboard/editorial')); await idle(page); const r = await apiAs(page, 'POST', `submissions/${S.api}/decisions`, {decision: 8}); o.apiDecline = {status: r.status(), body: r.status() >= 400 ? flat(await r.text(), 300) : undefined, db: dbArt(S.api)}; }
                    o.wf = await wf(C.path, S.api, 'api-declined-wf'); return o;
                });
                await step('unschedule', async () => { const w = wfp(C.path); await w.gotoEditorial(S.decl); await w.openIssuePage(); const d = await w.openTakeBackDialog('Unschedule'); await w.confirmTakeBack(d, 'Unschedule'); await idle(page); await wait(600); await snap('decl-unscheduled'); return {db: dbArt(S.decl), wf: await wfInfo(page), stages: await stages(C.path, S.decl, 'decl-unscheduled')}; });
                await step('decline', async () => {
                    const o = {}; const go = async (st, button, name) => { const w = wfp(C.path); await w.gotoEditorial(S.decl); await w.menuLink(st).first().click(); await idle(page); await wait(700); const b = page.locator('[data-cy="workflow-action-items"]').getByRole('button', {name: button, exact: true}); if (!(await b.count())) return `no "${button}" on ${st}`; await b.first().click(); await page.waitForURL(/decision\/record/, {timeout: T}); await idle(page); const d = new DecisionPage(page);
                        for (let i = 0; i < 6; i++) { await d.awaitComposerLoaded(); await wait(600); if (await d.recordButton.isVisible().catch(() => false)) break; const skip = page.getByRole('button', {name: 'Skip this email', exact: true}); if (await skip.isVisible().catch(() => false)) await skip.click(); else await d.continueButton.click(); }
                        await d.recordButton.click(); await wait(2500); const s = await snap(name); return flat(s.text.dialog || s.text.main, 300); };
                    o.back = await go('Copyediting', 'Cancel Copyediting', 'decl-cancelcopyediting'); o.decline = await go('Submission', 'Decline Submission', 'decl-declined'); o.db = dbArt(S.decl); return o;
                });
                await step('itemsWhileDeclined', () => lists(C.path, 'declined'));
                await step('publishAgain', async () => { const o = await publish(C.path, cur, {label: 'again'}); o.db = dbIssues(C.id); return o; });
                await step('afterAgain', async () => ({...await reads('again'), toc: await toc(C.path, 'Back Issues', cur, 'again')}));
                // A2: the one unpublished is not the current one
                await step('unpublishOlder', async () => ({...await unpublish(C.path, older, 'older'), db: dbIssues(C.id), lists: await lists(C.path, 'older', {links: true}), reader: await reader(C.path, 'older', {old: S.old, one: S.one})}));
                await step('makeCurrentAgain', async () => ({...await makeCurrent(C.path, cur, 'older-current'), reader: await reader(C.path, 'older-current')}));
                await step('publishOlderAgain', async () => { const o = await publish(C.path, older, {label: 'olderagain'}); o.db = dbIssues(C.id); o.lists = await lists(C.path, 'olderagain'); o.reader = await reader(C.path, 'olderagain', {old: S.old}); return o; });
            }
            // ================================================================================ hist
            if (part === 'hist') {
                let C, S = {}; const first = V(1, 1, 2025), next = V(1, 2, 2026); const names = ['mg', 'ed', 'pe', 'au'];
                await step('seed', async () => {
                    C = await journal('a', {users: PEOPLE, issues: [{volume: 1, number: 1, year: 2025, datePublished: '2025-03-01', published: true}, {volume: 1, number: 2, year: 2026}, {volume: 1, number: 3, year: 2027}]});
                    S.single = await sub(C, '1', 'Single removed', PROD); S.double = await sub(C, '2', 'Double removed', into(1, 1, 2025, PROD)); S.single2 = await sub(C, '3', 'Single deleted', PROD); S.double2 = await sub(C, '4', 'Double deleted', into(1, 1, 2025, PROD)); return {C, S};
                });
                await as(U('mg'), C.path);
                for (const k of ['single', 'single2']) await step(`schedule-${k}`, () => schedule(C.path, S[k], next, {label: `sched-${k}`}));
                for (const k of ['double', 'double2']) await step(`version-${k}`, () => newVersion(C.path, S[k], {issue: next, publishIt: true, label: `sched-${k}`}));
                const all = async (l, keys = Object.keys(S)) => { const o = {}; for (const k of keys) { try { o[k] = {log: await gained(C.path, S[k], `${l}-log-${k}`), db: dbArt(S[k])}; } catch (e) { o[k] = {error: flat(e.message, 300)}; } } return o; };
                const start = new Date();
                await step('scheduled', () => all('scheduled'));
                const notifAu = () => sql(app, `select n.type, n.level, n.assoc_type, n.assoc_id from notifications n join users u using (user_id) where u.username='${U('au')}' order by notification_id`).split('\n');
                await step('authorBefore', async () => ({tasks: await tasks(U('au'), C.path, 'before'), notif: notifAu()}));
                await step('publish', async () => { const o = await publish(C.path, next, {label: 'publish'}); o.logs = await all('published'); o.drain = await drain(); o.mail = await subjects(names.map(U), start); o.tasks = await tasks(U('au'), C.path, 'published'); o.notif = notifAu(); return o; });
                await step('unpublish', async () => ({...await unpublish(C.path, next, 'unpublish'), logs: await all('unpublished'), wfDouble: await wf(C.path, S.double, 'unpublished-wf-double', 2), reader: await reader(C.path, 'unpublished', S)}));
                await step('publishAgain', async () => { const o = await publish(C.path, next, {label: 'again'}); o.logs = await all('again'); return o; });
                for (const k of ['single', 'double']) await step(`remove-${k}`, async () => {
                    const title = k === 'single' ? 'Single removed' : 'Double removed'; const ia = new IssuesAdmin(page, C.path); await ia.goto('Back Issues'); const w = await ia.openManagementByName('Back Issues', next); const d = await w.openRemove(title); await ia.answer(d, 'OK', REQ.removeArticle); await snap(`remove-${k}`);
                    const toc1 = await w.tocOutline(); return {toc: toc1, ...await all('removed', [k]), page: await article(C.path, S[k], `removed-${k}`), lists: await lists(C.path, `removed-${k}`), wf: await wf(C.path, S[k], `removed-wf-${k}`, k === 'double' ? 2 : 0), current: (await reader(C.path, `removed-${k}`)).current};
                });
                await step('delete', async () => ({...await del(C.path, 'Back Issues', next, 'delete'), logs: await all('deleted', ['single2', 'double2']), wfSingle: await wf(C.path, S.single2, 'deleted-wf-single'), wfDouble: await wf(C.path, S.double2, 'deleted-wf-double', 2), reader: await reader(C.path, 'deleted', S)}));
                await step('silence', async () => {
                    const o = {drain: await drain(), mail: await subjects(names.map(U), start), tasks: await tasks(U('au'), C.path, 'end'), notif: notifAu()};
                    // the control: an issue email that does reach the same boxes
                    const p = await publish(C.path, V(1, 3, 2027), {mail: true, label: 'control'}); o.controlDrain = await drain(); o.control = await subjects(names.map(U), p.since); return o;
                });
            }
            // ================================================================================ del
            if (part === 'del') {
                let C, S = {}; const d1 = V(1, 1, 2024), d2 = V(2, 1, 2025), d3 = V(3, 1, 2026), d4 = V(4, 1, 2027), d5 = V(5, 1, 2028);
                const files = (i) => { const cfg = fs.readFileSync(app.configFile, 'utf8'); const dir = path.resolve(app.root, (cfg.match(/^files_dir\s*=\s*"?([^"\n]+)"?/m) || [])[1].trim()); const ls = (d) => (fs.existsSync(d) ? fs.readdirSync(d, {recursive: true}).map(String) : 'no folder'); const id = C.issues[i].id;
                    const pub = path.resolve(app.root, 'public/journals', String(C.id)); return {galley: ls(path.join(dir, 'journals', String(C.id), 'issues', String(id))), cover: fs.existsSync(pub) ? fs.readdirSync(pub).filter((f) => f.includes(`cover_issue_${id}_`)) : 'no folder', rows: sql(app, `select (select count(*) from issue_galleys where issue_id=${id}), (select count(*) from issue_files where issue_id=${id})`)}; };
                await step('seed', async () => {
                    C = await journal('a', {users: PEOPLE, issues: [{volume: 1, number: 1, year: 2024, datePublished: '2024-01-01', published: true}, {volume: 2, number: 1, year: 2025, datePublished: '2025-01-01', published: true}, {volume: 3, number: 1, year: 2026, datePublished: '2026-01-01', published: true, coverImage: {file: 'profile-image-400.png'}, galleys: [{label: 'PDF', file: 'article.pdf'}]}, {volume: 4, number: 1, year: 2027, galleys: [{label: 'PDF', file: 'article.pdf'}]}, {volume: 5, number: 1, year: 2028}]});
                    S.a1 = await sub(C, '1', 'In the oldest', into(1, 1, 2024, PROD)); S.a2 = await sub(C, '2', 'In the middle', into(2, 1, 2025, PROD)); S.a3 = await sub(C, '3', 'In the current', into(3, 1, 2026, PROD)); S.a4 = await sub(C, '4', 'Scheduled ahead', into(4, 1, 2027, PROD)); S.a5 = await sub(C, '5', 'Newer version waits', into(3, 1, 2026, PROD)); return {C, S, db: dbIssues(C.id)};
                });
                await as(U('mg'), C.path);
                await step('waiting', () => newVersion(C.path, S.a5, {label: 'a5-v2'}));
                for (const k of ['a1', 'a3', 'a4', 'a5']) await step(`log0-${k}`, () => gained(C.path, S[k], `log0-${k}`));
                await step('before', async () => ({files3: files(2), files4: files(3), lists: await lists(C.path, 'before', {links: true}), reader: await reader(C.path, 'before', S), wf: await wf(C.path, S.a3, 'before-wf-a3')}));
                await step('cancel', async () => ({...await del(C.path, 'Back Issues', d1, 'cancel', 'Cancel'), db: dbIssues(C.id)}));
                const after = async (l, k, v = 0) => ({wf: await wf(C.path, S[k], `${l}-wf-${k}`, v), log: await gained(C.path, S[k], `${l}-log-${k}`), db: dbArt(S[k])});
                await step('deleteOldest', async () => ({...await del(C.path, 'Back Issues', d1, 'oldest'), db: dbIssues(C.id), reader: await reader(C.path, 'oldest', {a1: S.a1}), a1: await after('oldest', 'a1')}));
                await step('deleteCurrent', async () => ({...await del(C.path, 'Back Issues', d3, 'current'), db: dbIssues(C.id), files: files(2), lists: await lists(C.path, 'current', {links: true}), reader: await reader(C.path, 'current', {a3: S.a3, a5: S.a5}), a3: await after('current', 'a3'), a5: await after('current', 'a5', 2)}));
                await step('makeCurrent', async () => ({...await makeCurrent(C.path, d2, 'press'), reader: await reader(C.path, 'press')}));
                await step('deleteLast', async () => ({...await del(C.path, 'Back Issues', d2, 'last'), db: dbIssues(C.id), lists: await lists(C.path, 'last'), reader: await reader(C.path, 'last', {a2: S.a2})}));
                await step('deleteUnpublished', async () => ({...await del(C.path, 'Future Issues', d4, 'future'), db: dbIssues(C.id), files: files(3), a4: await after('future', 'a4')}));
                await step('publishNext', async () => { const o = await publish(C.path, d5, {label: 'next'}); o.reader = await reader(C.path, 'next'); return o; });
                // the current issue deleted once an order is saved
                let O;
                await step('orderSeed', async () => { O = await journal('b', {users: [person('m2', 'manager')], issues: [[1, 2024], [2, 2025], [3, 2026]].map(([v, y]) => ({volume: v, number: 1, year: y, datePublished: `${y}-06-01`, published: true}))}); return dbIssues(O.id); });
                await as(U('m2'), O.path);
                await step('orderDelete', async () => { const ia = new IssuesAdmin(page, O.path); await ia.goto('Back Issues'); const g = ia.backOrdering(); await g.start(); await ia.dragBackIssueAbove(d1, d3); await g.done(); const o = {orders: orders(O.id), lists0: await lists(O.path, 'ordered'), ...await del(O.path, 'Back Issues', d3, 'ordered-del'), db: dbIssues(O.id), ordersAfter: orders(O.id)}; o.lists = await lists(O.path, 'ordered-after', {links: true}); o.reader = await reader(O.path, 'ordered-after'); return o; });
            }
            // ================================================================================ order
            if (part === 'order') {
                const three = [[1, 2024], [2, 2025], [3, 2026]].map(([v, y]) => ({volume: v, number: 1, year: y, datePublished: `${y}-06-01`, published: true})); const n = (i) => V(i, 1, 2023 + i);
                for (const [k] of [['a'], ['b']]) { // a: the current issue (Vol. 2) left at the top, Vol. 3 dragged below Vol. 1; b: Vol. 1 dragged above it
                    let C; await step(`${k} seed`, async () => { C = await journal(k, {users: [person(`m${k}`, 'manager')], issues: [...three, {volume: 4, number: 1, year: 2027, datePublished: '2023-06-01'}]}); return dbIssues(C.id); });
                    await as(U(`m${k}`), C.path);
                    await step(`${k} default`, async () => ({first: (await lists(C.path, `${k}-seeded`)).back, set: (await makeCurrent(C.path, n(2), `${k}-current`)).status, lists: await lists(C.path, `${k}-default`), reader: await reader(C.path, `${k}-default`)}));
                    const ia = new IssuesAdmin(page, C.path); const back = async () => (await gridRead(page, 'Back Issues')).rows; const move = () => (k === 'a' ? dragBelow(ia.issueRow('Back Issues', n(3)), ia.issueRow('Back Issues', n(1))) : ia.dragBackIssueAbove(n(1), n(2)));
                    if (k === 'a') await step('a leaving', async () => {
                        const o = {}; await ia.goto('Back Issues'); let g = ia.backOrdering(); await g.start(); await snap('a-ordering'); await loc(page, 'Back Issues, ordering: "Done"', g.doneLink()); await loc(page, 'Back Issues, ordering: "Cancel ordering"', g.cancelLink()); o.controls = [flat(await g.doneLink().innerText()), flat(await g.cancelLink().innerText())];
                        await move(); await wait(400); o.dragged = await back(); await g.cancel(); o.cancelled = await back(); o.orders = orders(C.id);
                        const n0 = dialogs.length; await g.start(); await move(); await ia.tab('Future Issues').click(); await idle(page); await wait(500); await snap('a-ordering-tab-left'); await ia.tab('Back Issues').click(); await idle(page); await wait(800); o.backOnTab = await back(); o.stillOrdering = await g.doneLink().isVisible().catch(() => false); await snap('a-ordering-tab-back');
                        await ia.goto('Back Issues'); g = ia.backOrdering(); o.reloaded = await back(); o.dialogs = dialogs.slice(n0); o.ordersAfterLeaving = orders(C.id); return o;
                    });
                    await step(`${k} done`, async () => { await ia.goto('Back Issues'); const g = ia.backOrdering(); await g.start(); await move(); await wait(400); const o = {dragged: await back()}; const r = await g.done(); await idle(page); o.status = r.status(); o.atOnce = await back(); const s = await snap(`${k}-done`); o.notices = s.notices; o.orders = orders(C.id); o.lists = await lists(C.path, `${k}-ordered`); o.reader = await reader(C.path, `${k}-ordered`); return o; });
                    await step(`${k} publishFourth`, async () => { const o = await publish(C.path, n(4), {label: `${k}-fourth`}); o.orders = orders(C.id); o.db = dbIssues(C.id); o.lists = await lists(C.path, `${k}-fourth`); o.reader = await reader(C.path, `${k}-fourth`); return o; });
                    if (k === 'a') await step('a dragBack', async () => { await ia.goto('Back Issues'); const g = ia.backOrdering(); await g.start(); const top = (await back())[0].split(' | ')[0]; await ia.dragBackIssueAbove(n(4), top); await wait(400); await g.done(); await idle(page); return {orders: orders(C.id), lists: await lists(C.path, 'a-dragback'), archive: (await reader(C.path, 'a-dragback')).archive}; });
                }
                let D; await step('same seed', async () => { D = await journal('c', {users: [person('mc', 'manager')], issues: [1, 2, 3, 4].map((v) => ({volume: v, number: 1, year: 2023 + v}))}); });
                await as(U('mc'), D.path);
                await step('same', async () => {
                    const o = {}; for (const i of [1, 2, 3, 4]) { await publish(D.path, n(i), {label: `same-${i}`}); await wait(1100); }
                    o.db = dbIssues(D.id); o.lists = await lists(D.path, 'same'); o.archive = (await reader(D.path, 'same')).archive;
                    const save = async (i) => { const ia = new IssuesAdmin(page, D.path); await ia.goto('Back Issues'); const w = await ia.openManagementByName('Back Issues', n(i)); const f = await w.openData(); const box = await f.dateBox().inputValue(); const r = await f.save(); await idle(page); const s = await snap(`same-saved-${i}`); return {box, status: r.status(), notices: s.notices, db: dbIssues(D.id), lists: await lists(D.path, `same-after-${i}`), archive: (await reader(D.path, `same-after-${i}`)).archive}; };
                    o.save3 = await save(3); o.save4current = await save(4); return o;
                });
            }
            // ================================================================================ ids
            if (part === 'ids') {
                const hits = []; for (const pat of ['https://doi.org/**', 'https://nbn-resolving.de/**']) await vis.context.route(pat, (r) => { hits.push(r.request().url()); return r.fulfill({status: 200, contentType: 'text/html', body: '<p>resolver stub</p>'}); });
                const urn = {urnpubidplugin: {enabled: true, settings: {enableIssueURN: true, urnPrefix: 'urn:nbn:de:0000-', urnSuffix: 'pattern', urnIssueSuffixPattern: 'jpk.v%vi%i', urnCheckNo: false, urnNamespace: 'urn:nbn:de', urnResolver: 'https://nbn-resolving.de/'}}};
                const dois = (p, more = {}) => ({enableDois: true, doiPrefix: '10.99999', enabledDoiTypes: ['publication', 'issue'], doiSuffixType: 'customPattern', doiPublicationSuffixPattern: 'a%a', doiIssueSuffixPattern: p, ...more});
                const held = (id) => sql(app, `select i.volume||'.'||i.number, i.published, d.doi, (select setting_value from issue_settings s where s.issue_id=i.issue_id and setting_name='pub-id::other::urn') from issues i left join dois d on d.doi_id=i.doi_id where i.journal_id=${id} order by i.issue_id`).split('\n');
                const J = {}; const {DoisPage} = require(path.join(pages, 'DoisPages.js'));
                await step('seed', async () => {
                    const us = (k) => [person(`${k}m`, 'manager'), person(`${k}r`, 'reader'), person(`${k}u`, 'author')]; const is = [{volume: 1, number: 1, year: 2025, datePublished: '2025-03-01', published: true}, {volume: 1, number: 2, year: 2026}, {volume: 1, number: 3, year: 2026}];
                    J.a = await journal('a', {...dois("v%vi%i&x'y"), plugins: urn, users: us('a'), issues: is}); J.n = await journal('n', {...dois('n%vi%i', {doiCreationTime: 'never'}), users: us('n'), issues: is}); J.x = await journal('x', {enableDois: true, doiPrefix: '10.99999', enabledDoiTypes: ['publication'], users: us('x'), issues: is});
                    for (const k of ['a', 'n', 'x']) await sub(J[k], k, 'Tidal patterns', into(1, 2, 2026, {submitter: U(`${k}u`)})); return {J, held: Object.fromEntries(Object.entries(J).map(([k, c]) => [k, held(c.id)]))};
                });
                const seen = async (k, i, l) => { const c = J[k]; const p = vis.page; const idl = (s) => p.locator(`${s} .pub_id`).allInnerTexts().then((x) => x.map((y) => flat(y))); await p.goto(u(c.path, `/issue/view/${c.issues[i].id}`)); await snap(`${l}-issuepage`, p); const o = {page: await idl('.obj_issue_toc'), pageHrefs: await p.locator('.obj_issue_toc .pub_id a').evaluateAll((a) => a.map((x) => x.getAttribute('href')))}; await p.goto(u(c.path, '/index')); await snap(`${l}-home`, p); o.home = await idl('.current_issue'); return o; };
                const press = async (k, name, l) => {
                    const c = J[k]; await as(U(`${k}m`), c.path); const o = await publish(c.path, name, {mail: true, label: l}); o.held = held(c.id); const now = await subjects([U(`${k}r`)], o.since); o.atOnce = now; o.drain = await drain(); o.held2 = held(c.id);
                    const m = (await inbox(U(`${k}r`), o.since)).find((x) => /Just published/.test(x.subject)); o.mail = m ? await mailBody(m.id, l) : 'none';
                    if (m) { const p = vis.page; await p.goto('about:blank'); await p.setContent(fs.readFileSync(outFile(`k4-mail-${l}.html`), 'utf8')); await shot(p, `k4-ids-${l}-mail`); const a = p.locator('a[href*="doi.org"]').first(); if (await a.count()) { const h0 = hits.length; o.doiText = flat(await a.innerText()); await a.click(); await wait(1000); o.doiAsked = hits.slice(h0); } await p.goto('about:blank'); }
                    return o;
                };
                await step('e1 first publish', async () => ({...await press('a', V(1, 2, 2026), 'e1'), seen: await seen('a', 1, 'e1')}));
                await step('assign', async () => { const d = new DoisPage(page, J.a.path); await d.goto(); await d.openTab('Issues'); const r = await d.runBulk('Assign DOIs', [J.a.issues[2].id], {type: 'issue', list: 'issues'}); await snap('assigned'); return {status: r.status(), held: held(J.a.id)}; });
                await step('e2 DOI held before', async () => ({...await press('a', V(1, 3, 2026), 'e2'), seen: await seen('a', 2, 'e2')}));
                await step('e3 published again', async () => { const q = await unpublish(J.a.path, V(1, 2, 2026), 'e3'); return {q: q.status, ...await press('a', V(1, 2, 2026), 'e3'), seen: await seen('a', 1, 'e3')}; });
                await step('never', async () => ({...await press('n', V(1, 2, 2026), 'never'), seen: await seen('n', 1, 'never')}));
                await step('issues not ticked', async () => ({...await press('x', V(1, 2, 2026), 'unticked'), seen: await seen('x', 1, 'unticked')}));
                await step('tabs', async () => { const o = {}; for (const k of ['a', 'x']) { await as(U(`${k}m`), J[k].path); const ia = new IssuesAdmin(page, J[k].path); await ia.goto('Back Issues'); const w = await ia.openManagementByName('Back Issues', V(1, 2, 2026)); o[k] = await w.tabNames(); await snap(`tabs-${k}`); } return o; });
                await step('urn unticked', async () => { await as(U('am'), J.a.path); const c = await journal('v', {plugins: urn, users: [person('vm', 'manager')], issues: [{volume: 1, number: 1, year: 2026}]}); await as(U('vm'), c.path); const w = await openPublish(c.path, V(1, 1, 2026)); await w.assignBox().uncheck(); await w.mailBox().uncheck(); await w.ok(); const h = held(c.id); await unpublish(c.path, V(1, 1, 2026), 'v'); const w2 = await openPublish(c.path, V(1, 1, 2026)); const out = await w2.outline(); await snap('v-again'); await w2.cancel(); return {held: h, again: out}; });
            }
            // ================================================================================ none
            if (part === 'none') {
                let C, P; const is = [{volume: 1, number: 1, year: 2026}];
                await step('seed', async () => { C = await journal('a', {publishingMode: 'none', users: [person('mg', 'manager'), person('rd', 'reader')], issues: is}); P = await journal('b', {users: [person('m2', 'manager'), person('r2', 'reader')], issues: is}); return {C, P}; });
                await as(U('mg'), C.path);
                await step('press', async () => { const o = await publish(C.path, V(1, 1, 2026), {mail: true, label: 'offline'}); o.db = dbIssues(C.id); o.back = (await lists(C.path, 'offline')).back; await as(U('m2'), P.path); const q = await publish(P.path, V(1, 1, 2026), {mail: true, label: 'control'}); o.queuedControl = q.queued; o.drain = await drain(); o.mail = await subjects([U('mg'), U('rd')], o.since); o.control = await subjects([U('m2'), U('r2')], q.since); o.notif = {offline: bell(C.id), control: bell(P.id)}; return o; });
            }
            // ================================================================================ newj
            if (part === 'newj') {
                const c = t; const {HostedJournalsPage} = require(path.join(pages, 'HostedJournalsPages.js'));
                await step('create', async () => {
                    await as('admin', 'index'); const h = new HostedJournalsPage(page, {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'}); await h.goto(); const f = await h.openCreate(); await f.type(f.title(), `Made ${c}`); await f.type(f.initials(), 'MFK'); await f.type(f.path, c); await f.country.selectOption('CA'); await f.type(f.contactName, 'Mia Made'); await f.type(f.contactEmail, `${c}@mail.test`); await f.languageBox('en').check(); await f.primaryChoice('en').check(); const r = await f.pressSave(); await idle(page); await wait(1500); paths.push(c); return r.status();
                });
                const tabsNow = async (l) => {
                    const ia = new IssuesAdmin(page, c); await ia.goto('Future Issues'); const w = await ia.openManagementByName('Future Issues', V(1, 1, 2026)); const o = {tabs: await w.tabNames()}; await snap(`${l}-window`); await w.openTab('Issue Galleys'); const g = await w.openCreateGalley(); o.galley = (await g.dialog.locator('form label, form .label, form legend').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean); o.galleyPublisherId = await g.dialog.locator('input[name="publicGalleyId"]:visible').count(); await snap(`${l}-galley`); await g.cancel();
                    const p = await openPublish(c, V(1, 1, 2026)); o.publish = await p.outline(); await snap(`${l}-publish`); await p.cancel(); return o;
                };
                const ids = new PublisherIdSettings(page, c);
                await step('defaults', async () => { const o = {}; await ids.open(); o.boxes = await ids.boxes(); await snap('defaults-metadata'); const pl = new UrnPluginSettings(page, c); await pl.openPlugins(); o.urn = await pl.enabledBox().isChecked(); await snap('defaults-plugins'); return o; });
                await step('issue', async () => { const ia = new IssuesAdmin(page, c); await ia.goto('Future Issues'); const {form} = await ia.openCreate(); await form.volumeBox().fill('1'); await form.numberBox().fill('1'); await form.yearBox().fill('2026'); await form.setShowBoxes({Title: false}); const r = await form.save(); await idle(page); return {status: r.status(), row: (await gridRead(page, 'Future Issues')).rows}; });
                await step('off', () => tabsNow('off'));
                await step('issues on', async () => { await ids.open(); await ids.setBoxes({'Enable for Issues': true}); await ids.save(); await ids.open(); return {boxes: await ids.boxes(), ...await tabsNow('issues')}; });
                await step('galleys on', async () => { await ids.open(); await ids.setBoxes({'Enable for Issues': false, 'Enable for Issue Galleys': true}); await ids.save(); await ids.open(); return {boxes: await ids.boxes(), ...await tabsNow('galleys')}; });
                await step('profile default', async () => { await page.goto(u(c, '/user/profile')); await idle(page); await page.getByRole('tab', {name: 'Notifications', exact: true}).click(); await page.locator('#notificationPublishedIssue').waitFor({timeout: T}); await snap('profile'); return {enable: await page.locator('#notificationPublishedIssue').isChecked(), noEmail: await page.locator('#emailNotificationPublishedIssue').isChecked()}; });
            }
            // ================================================================================ galw
            if (part === 'galw') {
                const pdf = path.join(ROOT, 'apps/ojs/playwright/fixtures/files/article.pdf'); let C; const i1 = V(1, 1, 2025), i2 = V(1, 2, 2026);
                await step('seed', async () => { C = await journal('a', {context: {primaryLocale: 'fr_CA', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}, users: [person('mg', 'manager')], issues: [{volume: 1, number: 1, year: 2025, datePublished: '2025-03-01', published: true}, {volume: 1, number: 2, year: 2026}]}); return C; });
                await as(U('mg'), C.path); await page.goto(u(C.path, '/en/manageIssues')); await idle(page);
                const open = async (tab, name) => { const ia = new IssuesAdmin(page, C.path); await page.goto(u(C.path, '/en/manageIssues')); await idle(page); await ia.tab(tab).click(); await idle(page); const w = await ia.openManagementByName(tab, name); await w.openTab('Issue Galleys'); return w; };
                const lang = (g) => g.localeSelect().evaluate((e) => [...e.options].map((o) => `${o.selected ? '*' : ''}${o.text}`));
                const fillIn = async (g, label, p) => { await g.upload(pdf); await g.labelBox().fill(label); await g.urlPathBox().fill(p); };
                const press = async (g, l) => { await g.saveButton().click(); await wait(1500); await idle(page); const s = await snap(l); return {stillOpen: await g.dialog.isVisible().catch(() => false), notices: s.notices, errors: await g.dialog.locator('label.error:visible').allInnerTexts().catch(() => [])}; };
                await step('window', async () => { const w = await open('Back Issues', i1); const g = await w.openCreateGalley(); const o = {language: await lang(g)}; await snap('window'); await fillIn(g, 'Notes', 'notes'); o.first = await press(g, 'first'); return o; });
                await step('samePath', async () => { const w = await open('Back Issues', i1); const g = await w.openCreateGalley(); await fillIn(g, 'Again', 'notes'); const o = {refused: await press(g, 'same')}; await g.urlPathBox().fill('123'); o.number = await press(g, 'number'); return o; });
                await step('otherIssue', async () => { const w = await open('Future Issues', i2); const g = await w.openCreateGalley(); await fillIn(g, 'Notes', 'notes'); return press(g, 'other'); });
                await step('reader', async () => { await vis.page.goto(u(C.path, `/en/issue/view/${C.issues[0].id}`)); await snap('reader', vis.page); const a = vis.page.locator('.galleys a, a.obj_galley_link'); return {links: await a.evaluateAll((e) => e.map((x) => `${x.textContent.replace(/\s+/g, ' ').trim()} -> ${x.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`))}; });
            }
            // ================================================================================ ctl
            if (part === 'ctl') {
                const c = app.contextPath; await as('manager.maya', c);
                await step('reads', async () => {
                    const o = {}; await page.goto(u(c, '/user/profile')); await idle(page); await page.getByRole('tab', {name: 'Notifications', exact: true}).click(); await page.locator('form#notificationSettingsForm').waitFor({timeout: T}); await idle(page); o.issueRow = /An issue has been published/.test((await snap('ctl-profile')).text.main || '');
                    await page.goto(u(c, '/management/settings/workflow')); await page.locator('#metadata-button').click(); await idle(page); await wait(800); o.publisherId = ((await snap('ctl-metadata')).text.main || '').match(/Enable for [A-Za-z ]+/g);
                    await page.goto(u(c, '/management/settings/manageEmails')); await idle(page); await wait(800); const sb = page.getByRole('searchbox').first(); await sb.pressSequentially('Published'); await wait(1200); await idle(page); o.emails = flat(((await snap('ctl-emails')).text.main || '').split('\n').filter((x) => /publish/i.test(x)).join(' / '), 700);
                    const r = await page.goto(u(c, '/manageIssues')); o.manageIssues = {status: r.status(), at: rel(page.url()), text: flat(await page.locator('body').innerText(), 160)}; await snap('ctl-manageissues'); return o;
                });
            }
        } finally {
            fact('dialogs', dialogs);
            fact('serverLog', paths.map((c) => slog.since(mark0, {only: `/${c}/`})));
            if (paths.length) note(`K4 [${app.name}] ${RUN} ${part}: scratch journals ${paths.join(', ')}`);
            for (const b of [mgr, vis, other]) await b.close().catch(() => {});
        }
    }
    await give();
}).finally(() => give());
