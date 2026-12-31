// U50 on stable-3_5_0, claim check chunk K2: which articles an issue's "Table of Contents" tab, "Items" and page list, "Submission" and
// "Remove", and an article whose versions stand in more than one issue (spec lines/stable-3_5_0/docs/specs/U50-issues.md: Fields, the
// "Table of Contents" and "Issue Galleys" tabs; Rules 9, 9a, 9b, 11, 12, 12a, 23, 23a; register A17, A18; td24 td25 td26 td29).
//
// One script, no state file: every part seeds its own scratch journals (tag prefix u50k2<part>). PART= one or more of (comma separated;
// default all but `ctl` on OJS; on OMP and OPS only `ctl` runs):
//   other   td24 (1), td26 (1), A17, A18: a newer version given another published issue, published there, "Order" in the first issue,
//           "Remove" in the first issue, the old version published again, the newer one unpublished
//   draft   td26 (2): only an unpublished version placed in the issue, then "Remove"
//   future  td24 (2) (3) (4): the same in a future issue (tab, "Items", "Preview"), a version scheduled there, an article assigned and never
//           scheduled, a declined one, the newest version's title when none is published
//   moved   td25: scheduled articles given a published issue
//   remove  td29, Rules 11, 12: "Remove" (its ways out, a published and a scheduled article), "Submission", per role
//   double  Rule 12, K4-10: two versions in one issue; a version waiting in the same issue; the newer version here, the earlier elsewhere
//   wayout  A17, A18: the current-issue web feed, and what does take such an article out of the issue: "Change Issue" after "Remove"
//   own     Rule 23: unpublished from the workflow, a version waiting, an emptied section, the sections' order, an omitted title, an empty issue
//   fields  the columns ("Open Access" by publishing mode and access status, its box on an article of A17), the "Issue Galleys" tab
//   ctl     OMP, OPS (and OJS as the positive control): read-only on publicknowledge
// The script takes the app's shared lock itself and gives it up between screens every HOLD seconds, so it is NOT wrapped in
// bin/app-lock.sh. Each part twice, PROBE_RUN=s1 then s2:
//   PART=other PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U50-stable-3_5_0 PROBE_AGENT=ccK2 \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U50-stable-3_5_0/K2/k2.js      (ctl: all three apps)
// Facts go to k2-facts-<part>-<run>-<app>.json. Database reads are evidence only. No assertions: the script records, the reader judges.
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {launch, signIn, shot, record, loc, note, idle, tag, sql, serverLog} = kit;

const ROOT = path.resolve(__dirname, '../../../../../../..');
const HOLD = 150;
const T = 45_000;
const ALL = ['other', 'draft', 'future', 'moved', 'remove', 'double', 'wayout', 'own', 'fields'];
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
    const prim = q('primary-items'); const date = prim ? prim.querySelector('[name="datePublished"]') : null; const sec = prim ? prim.querySelector('select[name="sectionId"]') : null;
    return {header: txt(header), left: txt(q('controls-left')), right: btns(q('controls-right')), date: date ? date.value : null, section: sec ? sec.options[sec.selectedIndex].text.trim() : null, issue: txt(prim ? prim.querySelector('.pkpFormField--selectIssue') : null)};
}).catch((e) => ({error: String(e.message)}));

kit.forEachApp(async (app) => {
    appName = app.name; await take();
    const isOJS = app.name === 'ojs';
    const pages = path.join(ROOT, 'lines/stable-3_5_0/shared/playwright/pages');
    const {IssuesAdmin, ISSUES_TEXT: TEXT, ISSUES_REQUEST: REQ} = require(path.join(pages, 'IssuesPages.js'));
    const {PublishScreen} = isOJS ? require(path.join(ROOT, 'lines/stable-3_5_0/apps/ojs/playwright/pages/PublishSchedulePages.js')) : {};
    const {DecisionPage} = isOJS ? require(path.join(ROOT, 'lines/stable-3_5_0/apps/ojs/playwright/pages/ReviewStagePages.js')) : {};
    const slog = serverLog(app); const mark0 = slog.mark();

    for (const part of isOJS ? PARTS : ['ctl']) {
        if (!isOJS && process.env.PART && !PARTS.includes('ctl')) return;
        const mgr = await launch(app); const vis = await launch(app);
        const page = mgr.page; const facts = {}; const dialogs = []; const paths = [];
        const fact = (k, v) => { facts[k] = v; record(`k2-facts-${part}`, facts); console.log(`[k2 ${RUN} ${app.name} ${part}] ${k}`, JSON.stringify(v).slice(0, 700)); };
        page.on('dialog', async (d) => { dialogs.push({type: d.type(), message: d.message()}); await d.accept().catch(() => {}); });
        const u = (c, p) => app.url(`/index.php/${c}${p}`);
        async function snap(name, p = page) { let s; try { s = await screen(p); } catch (e) { s = {url: p.url(), screenError: flat(e.message, 300), text: {}, notices: []}; } record(`k2-${part}-${name}`, s); await shot(p, `k2-${part}-${name}`).catch(() => {}); return s; }
        /** One step: a failure is recorded as FAILED and the part goes on. */
        async function step(name, fn) {
            const t0 = Date.now();
            try { const r = await fn(); if (r !== undefined) fact(name, r); } catch (e) { fact(`${name} FAILED`, flat(e.stack || e.message, 900)); await snap(`err-${name}`.replace(/\W+/g, '-')); }
            console.log(`[k2 ${part}] ${name}: ${Math.round((Date.now() - t0) / 1000)} s`);
        }
        let who = null;
        async function as(user, c) { if (who === `${user}@${c}`) return; await signIn(page, user, {contextPath: c}); await idle(page); who = `${user}@${c}`; }

        // -------------------------------------------------------------------------------- the Issues page
        async function lists(c, label) {
            const ia = new IssuesAdmin(page, c); const out = {};
            for (const [k, tab] of [['future', 'Future Issues'], ['back', 'Back Issues']]) {
                await ia.goto(tab); await idle(page);
                out[k] = await page.getByRole('tabpanel', {name: tab, exact: true}).locator('table').first().evaluate((tb) => [...tb.querySelectorAll('tbody tr.gridRow')].filter((tr) => tr.offsetParent !== null).map((tr) => [...tr.querySelectorAll(':scope > td')].map((e) => ((e.querySelector('.gridCellContainer') || e).textContent || '').split('$(function')[0].replace(/\s+/g, ' ').trim()).join(' | ')));
                await snap(`${label}-${k}`);
            }
            return out;
        }
        async function openToc(c, tab, name) { const ia = new IssuesAdmin(page, c); await ia.goto(tab); const w = await ia.openManagementByName(tab, name); await idle(page); return w; }
        const outline = async (w) => { const o = await w.tocOutline(); return o.length ? o : flat(await w.tocGrid().locator('tbody.empty:visible').innerText().catch(() => 'nothing')); };
        async function toc(c, tab, name, label) { const w = await openToc(c, tab, name); await snap(`${label}-toc`); return outline(w); }
        const question = () => page.getByRole('dialog', {name: TEXT.removeTitle});
        /** "Remove" › "OK" on a row: the open tab read right after, then opened again. */
        async function remove(c, tab, name, title, label) {
            const w = await openToc(c, tab, name); const d = await w.openRemove(title); await snap(`${label}-question`); const o = {asks: flat(await d.innerText())}; const n0 = dialogs.length;
            const r = await new IssuesAdmin(page, c).answer(d, 'OK', REQ.removeArticle); o.status = r && r.status(); o.answer = r ? flat(await r.text().catch(() => null), 200) : null;
            await idle(page); await wait(600); const s = await snap(`${label}-after`); o.notices = s.notices; o.dialogs = dialogs.slice(n0); o.windowGone = !(await question().isVisible().catch(() => false)); o.sameTab = await outline(w); o.reopened = await toc(c, tab, name, `${label}-reopened`); return o;
        }
        const dbArt = (id) => sql(app, `select 's'||s.status||case when p.publication_id=s.current_publication_id then ' current' else '' end, 'v'||p.version, p.status, p.date_published, (select 'Vol. '||i.volume from issues i where i.issue_id=p.issue_id), p.seq from submissions s join publications p using (submission_id) where s.submission_id=${id} order by p.publication_id`).split('\n');
        const pubs = (id) => sql(app, `select publication_id from publications where submission_id=${id} order by publication_id`).split('\n').map((x) => x.trim());

        // -------------------------------------------------------------------------------- the reader side, signed out
        const readToc = (p, root = '.obj_issue_toc') => p.locator(root).first().evaluate((r) => [...r.querySelectorAll('.sections > .section')].map((s) => { const h = s.querySelector(':scope > h2, :scope > h3, :scope > h4'); return {heading: h ? h.textContent.replace(/\s+/g, ' ').trim() : null, articles: [...s.querySelectorAll('.obj_article_summary .title a')].map((a) => `${a.textContent.replace(/\s+/g, ' ').trim()} -> ${a.getAttribute('href').replace(/^.*\/article\//, 'article/')}`)}; }), null, {timeout: 3000}).catch(() => null);
        async function issuePage(c, id, label, p = vis.page) {
            const r = await p.goto(u(c, `/issue/view/${id}`)); await idle(p); await snap(label, p);
            return {status: r.status(), at: rel(p.url()), h1: flat(await p.locator('h1').first().innerText().catch(() => null)), notice: flat(await p.locator('.cmp_notification').first().innerText({timeout: 700}).catch(() => null)), toc: await readToc(p)};
        }
        async function artRead(p, status) {
            if (status !== undefined && status !== 200) return {status, text: flat(await p.locator('body').innerText(), 60)};
            const g = async (s, n = 200) => flat(await p.locator(s).first().innerText({timeout: 700}).catch(() => null), n);
            return {status, at: rel(p.url()), title: await g('h1.page_title'), breadcrumb: await g('.cmp_breadcrumbs'), issue: await g('.item.issue'), published: await g('.item.published', 300), versions: await p.locator('.versions li, .item.published .sub_item.versions li').allInnerTexts().then((x) => x.map((y) => flat(y))).catch(() => []), notice: await g('.cmp_notification')};
        }
        async function article(c, tail, label) { const p = vis.page; const r = await p.goto(u(c, `/article/view/${tail}`)); await idle(p); await snap(label, p); return artRead(p, r.status()); }
        /** Press an article's title on an issue's page: where it lands. */
        async function follow(c, id, title, label) { const p = vis.page; await p.goto(u(c, `/issue/view/${id}`)); await p.locator('.obj_issue_toc').getByRole('link', {name: title, exact: true}).first().click(); await p.waitForLoadState(); await idle(p); await snap(label, p); return artRead(p); }
        async function home(c, label) { const p = vis.page; await p.goto(u(c, '/index')); await idle(p); await snap(`${label}-home`, p); return {heading: flat(await p.locator('.current_issue').first().innerText({timeout: 1500}).catch(() => null), 120), toc: await readToc(p, '.current_issue')}; }
        async function feed(c) { const r = await vis.page.request.get(u(c, '/gateway/plugin/WebFeedGatewayPlugin/atom')); const b = await r.text(); return {status: r.status(), titles: b.split('<entry>').slice(1).map((e) => flat((e.match(/<title[^>]*>([\s\S]*?)<\/title>/) || [])[1], 120))}; }

        // -------------------------------------------------------------------------------- the workflow
        const wfp = (c) => new PublishScreen(page, c);
        async function wf(c, id, label, versions = 0) {
            const w = wfp(c); await w.gotoEditorial(id); await w.openIssuePage(); await idle(page); await wait(400);
            if (!versions) { await snap(label); return wfInfo(page); }
            const o = {}; for (let v = 1; v <= versions; v++) { await w.chooseVersion(v); await idle(page); await wait(600); await snap(`${label}-v${v}`); o[`v${v}`] = await wfInfo(page); } return o;
        }
        async function confirmPublish(w) {
            const b = w.confirmationBody().getByRole('button').filter({hasText: PUB}).last(); await b.waitFor({timeout: T}); const text = flat(await w.confirmationBody().innerText(), 300);
            await w.confirmPublishing(flat(await b.innerText())); await idle(page); return text;
        }
        /** The publish button of the version shown (or `version`), an issue picked when the window asks for one. */
        async function publishArticle(c, id, {issue, version, label}) {
            const w = wfp(c); await w.gotoEditorial(id); await w.openIssuePage(); if (version) await w.chooseVersion(version); await idle(page);
            const b = w.controlsRight().getByRole('button').filter({hasText: PUB}).first(); await b.waitFor({timeout: T}); const o = {pressed: flat(await b.innerText())}; await b.click();
            await w.issueSelect().or(w.confirmationBody()).first().waitFor({timeout: T}); o.askedForIssue = await w.issueSelect().isVisible();
            if (o.askedForIssue) { await w.pickIssue(issue); await w.saveIssueWindow(); }
            await snap(`${label}-confirm`); o.text = await confirmPublish(w); await wait(600); await snap(label); o.head = (await wfInfo(page)).left; o.db = dbArt(id); return o;
        }
        /** "Create New Version", then its section, its issue and its title changed when named; not published. */
        async function newVersion(c, id, {title, section, issue, label}) {
            const w = wfp(c); await w.gotoEditorial(id); await w.openIssuePage(); await w.createNewVersion(); await idle(page); await wait(1500);
            const open = async () => { await w.gotoEditorial(id); await w.openIssuePage(); await w.expectVersion(2); await idle(page); };
            await open(); const o = {arrives: (await wfInfo(page)).issue};
            if (section) { await w.primaryColumn().locator('select[name="sectionId"]').selectOption({label: section}); await w.pressEntrySave(true); await idle(page); await open(); }
            if (issue) { await w.assignIssueOnPage('Change Issue', issue); await idle(page); }
            await snap(`${label}-issue`); const i = await wfInfo(page); o.now = i.issue; o.section = i.section; o.left = i.left;
            if (title) { await w.selectPage('Title & Abstract'); await idle(page); await w.saveTitle(title); }
            await wait(500); await snap(label); o.db = dbArt(id); return o;
        }
        async function changeIssue(c, id, button, issue, label) { const w = wfp(c); await w.gotoEditorial(id); await w.openIssuePage(); await idle(page); await w.assignIssueOnPage(button, issue); await idle(page); await wait(500); await snap(label); return {...await wfInfo(page), db: dbArt(id)}; }
        async function takeBack(c, id, button, version, label) { const w = wfp(c); await w.gotoEditorial(id); await w.openIssuePage(); if (version) await w.chooseVersion(version); await w.unpublish(button); await idle(page); await wait(600); await snap(label); return {left: (await wfInfo(page)).left, db: dbArt(id)}; }

        // -------------------------------------------------------------------------------- seeds
        const t = tag(`u50k2${part}`);
        const U = (k) => `${t}${k}`;
        const person = (k, role) => ({username: U(k), givenName: k.toUpperCase(), familyName: 'Person', roles: [role]});
        async function journal(k, spec) { const c = await app.api.createContext({tag: `${t}${k}`, users: [person('mg', 'manager'), person('au', 'author')], ...spec, context: {name: `Journal ${k} ${t}`, ...(spec.context || {})}}); paths.push(c.path); return {path: c.path, id: c.contextId, issues: c.issues}; }
        const READY = {decisions: ['skipExternalReview', 'sendToProduction']};
        async function sub(C, title, spec = {}) { const r = await app.api.createSubmission({context: C.path, submitter: U('au'), tag: `${t}${title.replace(/\W/g, '').toLowerCase()}`, title, ...READY, ...spec}); return r.submissionId; }
        const into = (v, y, more = {}) => ({published: true, issue: {volume: v, number: 1, year: y}, ...more});
        const SECTIONS = [{title: 'Articles', abbrev: 'ART', wordCount: 0}, {title: 'Reviews', abbrev: 'REV', wordCount: 0}];
        const I = (v, y, more = {}) => ({volume: v, number: 1, year: y, ...more});
        const old = (v, y) => I(v, y, {published: true, datePublished: `${y}-03-01`});
        const V1 = V(1, 1, 2024), V2 = V(2, 1, 2025), V3 = V(3, 1, 2027);

        try {
            // ================================================================================ other
            if (part === 'other') {
                let C, S = {}, P = [];
                await step('seed', async () => {
                    C = await journal('a', {sections: SECTIONS, issues: [old(2, 2025), old(1, 2024)]}); // the last published is the current one
                    S.stay = await sub(C, 'Stay put', into(1, 2024)); S.move = await sub(C, 'Moving first', into(1, 2024)); S.two = await sub(C, 'Second home', into(2, 2025)); S.rev = await sub(C, 'Second review', into(2, 2025, {section: 'REV'})); P = pubs(S.move); return {C, S, P};
                });
                const id = (v) => C.issues.find((i) => Number(i.volume) === v).id;
                const state = async (l) => {
                    const o = {items: (await lists(C.path, l)).back, tab1: await toc(C.path, 'Back Issues', V1, `${l}-1`), tab2: await toc(C.path, 'Back Issues', V2, `${l}-2`), page1: await issuePage(C.path, id(1), `${l}-page1`), page2: await issuePage(C.path, id(2), `${l}-page2`), home: await home(C.path, l), feed: await feed(C.path), article: await article(C.path, S.move, `${l}-article`)};
                    for (const [n, p] of P.entries()) o[`version${n + 1}`] = await article(C.path, `${S.move}/version/${p}`, `${l}-version${n + 1}`);
                    o.db = dbArt(S.move); return o;
                };
                await as(U('mg'), C.path);
                await step('before', () => state('before'));
                await step('newVersion', async () => { const r = await newVersion(C.path, S.move, {title: 'Moving second', section: 'Reviews', issue: V2, label: 'newversion'}); P = pubs(S.move); return r; });
                await step('drafted', () => state('drafted'));
                await step('drafted link', () => follow(C.path, id(2), 'Moving first', 'drafted-link'));
                await step('publish', () => publishArticle(C.path, S.move, {label: 'publish'}));
                await step('published', () => state('published'));
                await step('published link', () => follow(C.path, id(1), 'Moving second', 'published-link'));
                await step('workflow', () => wf(C.path, S.move, 'published-wf', 2));
                await step('order in the first issue', async () => {
                    // the second issue put in order first, the moved article above; then the first issue, where it stands alone under its section
                    const ord = async (v, name, moving, target, l) => { const w = await openToc(C.path, 'Back Issues', name); const o = {before: await outline(w)}; const g = w.tocOrdering(); await g.start(); if (moving) { await w.dragArticle(moving, target); await wait(500); } o.dropped = await outline(w); o.done = (await g.done()).status(); await wait(500); await snap(l); o.after = await toc(C.path, 'Back Issues', name, l); o.seq = {move: dbArt(S.move), rev: dbArt(S.rev)}; return o; };
                    const o = {second: await ord(2, V2, 'Second review', 'Moving second', 'order-2')}; o.first = await ord(1, V1, null, null, 'order-1'); o.secondAgain = await toc(C.path, 'Back Issues', V2, 'order-2-again'); o.page2 = await issuePage(C.path, id(2), 'order-page2'); return o;
                });
                await step('remove', () => remove(C.path, 'Back Issues', V1, 'Moving second', 'remove'));
                await step('removed', async () => ({...await state('removed'), wf: await wf(C.path, S.move, 'removed-wf', 2)}));
                await step('publish version 1 again', async () => ({...await publishArticle(C.path, S.move, {version: 1, label: 'again'}), state: await state('again')}));
                await step('unpublish version 2', async () => ({...await takeBack(C.path, S.move, 'Unpublish', 2, 'v2off'), state: await state('v2off')}));
            }
            // ================================================================================ draft
            if (part === 'draft') {
                let C, S = {}, P = [];
                await step('seed', async () => { C = await journal('a', {sections: SECTIONS, issues: [old(2, 2025), old(1, 2024)]}); S.lone = await sub(C, 'Lone first', into(2, 2025)); S.host = await sub(C, 'Host article', into(1, 2024)); return {C, S}; });
                const id = (v) => C.issues.find((i) => Number(i.volume) === v).id;
                const state = async (l) => { const o = {items: (await lists(C.path, l)).back, tab1: await toc(C.path, 'Back Issues', V1, `${l}-1`), tab2: await toc(C.path, 'Back Issues', V2, `${l}-2`), page1: await issuePage(C.path, id(1), `${l}-page1`), page2: await issuePage(C.path, id(2), `${l}-page2`), article: await article(C.path, S.lone, `${l}-article`), wf: await wf(C.path, S.lone, `${l}-wf`, P.length > 1 ? 2 : 0)}; for (const [n, p] of P.entries()) o[`version${n + 1}`] = await article(C.path, `${S.lone}/version/${p}`, `${l}-version${n + 1}`); o.db = dbArt(S.lone); return o; };
                await as(U('mg'), C.path);
                await step('before', () => state('before'));
                await step('newVersion', async () => { const r = await newVersion(C.path, S.lone, {title: 'Lone second', section: 'Reviews', issue: V1, label: 'newversion'}); P = pubs(S.lone); return r; });
                await step('drafted', () => state('drafted'));
                await step('remove', () => remove(C.path, 'Back Issues', V1, 'Lone first', 'remove'));
                await step('removed', () => state('removed'));
                await step('version 2 sent home', async () => { const w = wfp(C.path); await w.gotoEditorial(S.lone); await w.openIssuePage(); await w.chooseVersion(2); await idle(page); await w.assignIssueOnPage('Change Issue', V2); await idle(page); return state('home2'); });
            }
            // ================================================================================ future
            if (part === 'future') {
                let C, S = {}; let id;
                await step('seed', async () => {
                    C = await journal('a', {sections: SECTIONS, issues: [old(2, 2025), old(1, 2024), I(3, 2027)]}); id = (v) => C.issues.find((i) => Number(i.volume) === v).id;
                    S.wait = await sub(C, 'Waiting first', into(1, 2024)); S.sched = await sub(C, 'Scheduled first', into(1, 2024)); S.back = await sub(C, 'Backed first', into(1, 2024)); S.never = await sub(C, 'Never scheduled'); S.decl = await sub(C, 'Declined one', {decisions: ['skipExternalReview']}); S.kept = await sub(C, 'Declined kept', {decisions: ['skipExternalReview']}); return {C, S};
                });
                const state = async (l) => {
                    const o = {items: await lists(C.path, l), tab: await toc(C.path, 'Future Issues', V3, `${l}-3`)};
                    const pop = await new IssuesAdmin(page, C.path); await pop.goto('Future Issues'); const p = await pop.openInNewTab('Future Issues', V3, 'Preview'); await idle(p); await snap(`${l}-preview`, p); o.preview = {at: rel(p.url()), notice: flat(await p.locator('.cmp_notification').first().innerText().catch(() => null)), h1: flat(await p.locator('h1').first().innerText().catch(() => null)), toc: await readToc(p)}; await p.close(); return o;
                };
                await as(U('mg'), C.path);
                await step('empty', () => state('empty'));
                await step('assigned, never scheduled', async () => ({wf: await changeIssue(C.path, S.never, 'Assign to Issue', V3, 'never-assigned'), ...await state('never')}));
                await step('a version waiting in it', async () => ({made: await newVersion(C.path, S.wait, {title: 'Waiting second', section: 'Reviews', issue: V3, label: 'wait-v2'}), ...await state('wait')}));
                await step('a version scheduled in it', async () => ({made: await newVersion(C.path, S.sched, {title: 'Scheduled second', issue: V3, label: 'sched-v2'}), pub: await publishArticle(C.path, S.sched, {label: 'sched-pub'}), ...await state('sched'), article: await article(C.path, S.sched, 'sched-article')}));
                await step('none published', async () => { const o = {made: await newVersion(C.path, S.back, {title: 'Backed second', section: 'Reviews', label: 'back-v2'})}; o.off = await takeBack(C.path, S.back, 'Unpublish', 1, 'back-v1off'); const w = wfp(C.path); await w.gotoEditorial(S.back); await w.openIssuePage(); await w.chooseVersion(1); await idle(page); await w.assignIssueOnPage('Change Issue', V3); await idle(page); o.sched = await publishArticle(C.path, S.back, {version: 1, label: 'back-sched'}); return {...o, wf: await wf(C.path, S.back, 'back-wf', 2), ...await state('back')}; });
                await step('scheduled then declined', async () => {
                    const o = {}; for (const k of ['decl', 'kept']) o[k] = (await publishArticle(C.path, S[k], {issue: V3, label: `${k}-sched`})).db; o.before = await state('decl-before');
                    // the decision's steps walked to "Record Decision"
                    const walk = async (name) => { await idle(page); const d = new DecisionPage(page);
                        for (let i = 0; i < 6; i++) { await d.awaitComposerLoaded(); await wait(600); if (await d.recordButton.isVisible().catch(() => false)) break; const skip = page.getByRole('button', {name: 'Skip this email', exact: true}); if (await skip.isVisible().catch(() => false)) await skip.click(); else await d.continueButton.click(); }
                        await d.recordButton.click(); await wait(2500); const s = await snap(name); return flat(s.text.dialog || s.text.main, 200); };
                    const go = async (id, st, button, name) => { const w = wfp(C.path); await w.gotoEditorial(id); await w.menuLink(st).first().click(); await idle(page); await wait(700); const b = page.locator('[data-cy="workflow-action-items"]').getByRole('button', {name: button, exact: true}); if (!(await b.count())) { await snap(`${name}-missing`); return `no "${button}" on ${st}`; } await b.first().click(); await page.waitForURL(/decision\/record/, {timeout: T}); return walk(name); };
                    // by the buttons: the version is unscheduled first; by the decision page's address (30 "Cancel Copyediting", 8 "Decline Submission"): it stays "Scheduled"
                    o.off = await takeBack(C.path, S.decl, 'Unschedule', 0, 'decl-off'); o.back = await go(S.decl, 'Copyediting', 'Cancel Copyediting', 'decl-cancel'); o.decline = await go(S.decl, 'Submission', 'Decline Submission', 'decl-declined');
                    for (const d of [30, 8]) { await page.goto(u(C.path, `/decision/record/${S.kept}?decision=${d}`)); o[`kept${d}`] = await walk(`kept-${d}`); }
                    o.db = {decl: dbArt(S.decl), kept: dbArt(S.kept)}; o.wf = {decl: await wf(C.path, S.decl, 'decl-wf'), kept: await wf(C.path, S.kept, 'kept-wf')}; return {...o, after: await state('decl')};
                });
                await step('remove the waiting one', async () => ({...await remove(C.path, 'Future Issues', V3, 'Waiting first', 'remove-wait'), db: dbArt(S.wait), article: await article(C.path, S.wait, 'remove-wait-article')}));
                await step('remove the scheduled one', async () => ({...await remove(C.path, 'Future Issues', V3, 'Scheduled first', 'remove-sched'), db: dbArt(S.sched), wf: await wf(C.path, S.sched, 'remove-sched-wf', 2), article: await article(C.path, S.sched, 'remove-sched-article')}));
                await step('end', () => state('end'));
            }
            // ================================================================================ moved
            if (part === 'moved') {
                let C, S = {}; let id;
                await step('seed', async () => { C = await journal('a', {sections: SECTIONS, issues: [old(1, 2024), I(3, 2027)]}); id = (v) => C.issues.find((i) => Number(i.volume) === v).id; S.live = await sub(C, 'Live article', into(1, 2024)); S.art = await sub(C, 'Moved article'); S.rev = await sub(C, 'Moved review', {section: 'REV'}); S.late = await sub(C, 'Late review', {section: 'REV'}); return {C, S}; });
                const state = async (l) => ({items: await lists(C.path, l), tab: await toc(C.path, 'Back Issues', V1, `${l}-1`), page: await issuePage(C.path, id(1), `${l}-page`), art: await article(C.path, S.art, `${l}-art`), rev: await article(C.path, S.rev, `${l}-rev`), db: {art: dbArt(S.art), rev: dbArt(S.rev)}});
                await as(U('mg'), C.path);
                for (const k of ['art', 'rev']) await step(`schedule ${k}`, () => publishArticle(C.path, S[k], {issue: V3, label: `sched-${k}`}));
                await step('before', async () => ({...await state('before'), tab3: await toc(C.path, 'Future Issues', V3, 'before-3')}));
                for (const k of ['art', 'rev']) await step(`change ${k}`, () => changeIssue(C.path, S[k], 'Change Issue', V1, `change-${k}`));
                await step('changed', async () => ({...await state('changed'), tab3: await toc(C.path, 'Future Issues', V3, 'changed-3'), wfArt: await wf(C.path, S.art, 'changed-wf-art'), wfRev: await wf(C.path, S.rev, 'changed-wf-rev')}));
                await step('late review published', async () => ({pub: await publishArticle(C.path, S.late, {issue: V1, label: 'late'}), ...await state('late')}));
                await step('remove the moved review', async () => ({...await remove(C.path, 'Back Issues', V1, 'Moved review', 'remove'), ...await state('removed'), wf: await wf(C.path, S.rev, 'removed-wf')}));
            }
            // ================================================================================ remove
            if (part === 'remove') {
                let C, S = {}; let id; const roles = {mg: 'manager', ed: 'editor', pe: 'productionEditor'};
                await step('seed', async () => {
                    C = await journal('a', {sections: SECTIONS, users: [...Object.entries(roles).map(([k, r]) => person(k, r)), person('au', 'author')], issues: [old(1, 2024), I(3, 2027)]}); id = (v) => C.issues.find((i) => Number(i.volume) === v).id;
                    S.keep = await sub(C, 'Keeping on', into(1, 2024)); S.lone = await sub(C, 'Lone review', into(1, 2024, {section: 'REV'})); S.sched = await sub(C, 'Future plan'); S.sched2 = await sub(C, 'Future other', {section: 'REV'}); for (const k of ['ed', 'pe', 'ad']) S[k] = await sub(C, `Taken by ${k}`, into(1, 2024)); return {C, S};
                });
                await as(U('mg'), C.path);
                for (const k of ['sched', 'sched2']) await step(`schedule ${k}`, () => publishArticle(C.path, S[k], {issue: V3, label: `sched-${k}`}));
                const state = async (l) => ({items: await lists(C.path, l), tab1: await toc(C.path, 'Back Issues', V1, `${l}-1`), tab3: await toc(C.path, 'Future Issues', V3, `${l}-3`), page: await issuePage(C.path, id(1), `${l}-page`), lone: await article(C.path, S.lone, `${l}-lone`), keep: await article(C.path, S.keep, `${l}-keep`)});
                await step('before', () => state('before'));
                await step('rows', async () => { const w = await openToc(C.path, 'Back Issues', V1); const o = {columns: (await w.tocColumns().allInnerTexts()).map((x) => flat(x))}; await w.articleLink('Lone review', 'Remove'); await wait(400); const s = await snap('row-open'); const strip = w.tocGrid().locator('tr.row_controls:visible'); o.links = (await strip.getByRole('link').allInnerTexts()).map((x) => flat(x)); await loc(page, 'Table of Contents: an article\'s "Remove"', strip.getByRole('link', {name: 'Remove', exact: true})); await loc(page, 'Table of Contents: an article\'s "Submission"', strip.getByRole('link', {name: 'Submission', exact: true})); o.tab = flat(s.text.dialog, 600); o.controls = (await w.tocGrid().getByRole('link').evaluateAll((a) => a.filter((x) => x.getClientRects().length).map((x) => x.textContent.replace(/\s+/g, ' ').trim() || x.title))); return o; });
                await step('ways out', async () => {
                    const o = {}; for (const [way, press] of [['Cancel', (d) => d.getByRole('button', {name: 'Cancel', exact: true}).or(d.getByRole('link', {name: 'Cancel', exact: true})).click()], ['Close', (d) => d.getByRole('button', {name: 'Close', exact: true}).first().click({timeout: 4000})], ['Escape', () => page.keyboard.press('Escape')]]) {
                        const w = await openToc(C.path, 'Back Issues', V1); const d = await w.openRemove('Lone review'); o[way] = {controls: await d.locator('button:visible, a:visible').evaluateAll((e) => e.map((x) => x.textContent.replace(/\s+/g, ' ').trim() || x.getAttribute('aria-label')))}; const n0 = dialogs.length;
                        try { await press(d); } catch (e) { o[way].error = flat(e.message, 200); } await wait(900); const s = await snap(`out-${way}`); Object.assign(o[way], {questionOpen: await question().isVisible().catch(() => false), windowOpen: await w.tocGrid().isVisible().catch(() => false), notices: s.notices, dialogs: dialogs.slice(n0), db: dbArt(S.lone)}); if (o[way].windowOpen) o[way].tab = await outline(w);
                    } return o;
                });
                await step('remove the published', () => remove(C.path, 'Back Issues', V1, 'Lone review', 'lone'));
                await step('remove the scheduled', () => remove(C.path, 'Future Issues', V3, 'Future plan', 'sched'));
                await step('after', async () => ({...await state('after'), wfLone: await wf(C.path, S.lone, 'after-wf-lone'), wfSched: await wf(C.path, S.sched, 'after-wf-sched'), db: {lone: dbArt(S.lone), sched: dbArt(S.sched)}}));
                await step('publish the published again', async () => ({...await publishArticle(C.path, S.lone, {issue: V1, label: 'lone-again'}), page: await article(C.path, S.lone, 'lone-again-article'), tab: await toc(C.path, 'Back Issues', V1, 'lone-again')}));
                await step('schedule the scheduled again', () => publishArticle(C.path, S.sched, {issue: V3, label: 'sched-again'}));
                for (const [k, user] of [['mg', U('mg')], ['ed', U('ed')], ['pe', U('pe')], ['ad', 'admin']]) await step(`as ${k}`, async () => {
                    await as(user, C.path); const title = k === 'mg' ? 'Keeping on' : `Taken by ${k}`; const w = await openToc(C.path, 'Back Issues', V1); const l = await w.articleLink(title, 'Submission'); const o = {tab: await outline(w)}; await l.click(); await page.waitForURL(/dashboard\/editorial/, {timeout: T}); await idle(page); await wait(800); await snap(`submission-${k}`); o.submission = {at: rel(page.url()), header: (await wfInfo(page)).header};
                    if (k !== 'mg') { o.remove = await remove(C.path, 'Back Issues', V1, title, `remove-${k}`); o.article = await article(C.path, S[k], `remove-${k}-article`); } return o;
                });
            }
            // ================================================================================ double
            if (part === 'double') {
                let C, S = {}; let id;
                await step('seed', async () => { C = await journal('a', {sections: SECTIONS, issues: [old(2, 2025), old(1, 2024)]}); id = (v) => C.issues.find((i) => Number(i.volume) === v).id; S.both = await sub(C, 'Both first', into(1, 2024)); S.wait = await sub(C, 'Wait first', into(1, 2024)); S.rev = await sub(C, 'Reverse first', into(2, 2025)); S.host = await sub(C, 'Host article', into(1, 2024)); return {C, S}; });
                await as(U('mg'), C.path);
                await step('both versions here', async () => ({made: await newVersion(C.path, S.both, {title: 'Both second', label: 'both-v2'}), pub: await publishArticle(C.path, S.both, {label: 'both-pub'})}));
                await step('a version waiting here', () => newVersion(C.path, S.wait, {title: 'Wait second', label: 'wait-v2'}));
                await step('the newer version here', async () => ({made: await newVersion(C.path, S.rev, {title: 'Reverse second', section: 'Reviews', issue: V1, label: 'rev-v2'}), pub: await publishArticle(C.path, S.rev, {label: 'rev-pub'})}));
                const state = async (l) => { const o = {items: (await lists(C.path, l)).back, tab1: await toc(C.path, 'Back Issues', V1, `${l}-1`), tab2: await toc(C.path, 'Back Issues', V2, `${l}-2`), page1: await issuePage(C.path, id(1), `${l}-page1`), page2: await issuePage(C.path, id(2), `${l}-page2`)}; for (const k of ['both', 'wait', 'rev']) { o[k] = {article: await article(C.path, S[k], `${l}-${k}`), db: dbArt(S[k])}; for (const [n, p] of pubs(S[k]).entries()) o[k][`version${n + 1}`] = await article(C.path, `${S[k]}/version/${p}`, `${l}-${k}-v${n + 1}`); } return o; };
                await step('before', () => state('before'));
                for (const [k, title] of [['both', 'Both second'], ['wait', 'Wait first'], ['rev', 'Reverse second']]) await step(`remove ${k}`, async () => ({...await remove(C.path, 'Back Issues', V1, title, `remove-${k}`), wf: await wf(C.path, S[k], `remove-${k}-wf`, 2)}));
                await step('after', () => state('after'));
                await step('reverse link', () => follow(C.path, id(1), 'Reverse first', 'rev-link'));
                await step('publish the waiting pair again', async () => ({...await publishArticle(C.path, S.wait, {label: 'wait-again'}), tab: await toc(C.path, 'Back Issues', V1, 'wait-again')}));
            }
            // ================================================================================ wayout
            if (part === 'wayout') {
                let C, S = {}; let id;
                await step('seed', async () => { C = await journal('a', {sections: SECTIONS, plugins: {webfeedplugin: {enabled: true, settings: {displayItems: 'issue'}}}, issues: [old(2, 2025), old(1, 2024)]}); id = (v) => C.issues.find((i) => Number(i.volume) === v).id; S.host = await sub(C, 'Host article', into(1, 2024)); S.move = await sub(C, 'Moving first', into(1, 2024)); S.join = await sub(C, 'Joining first', into(2, 2025)); return {C, S}; });
                const state = async (l) => ({items: (await lists(C.path, l)).back, tab1: await toc(C.path, 'Back Issues', V1, `${l}-1`), tab2: await toc(C.path, 'Back Issues', V2, `${l}-2`), page1: await issuePage(C.path, id(1), `${l}-page1`), page2: await issuePage(C.path, id(2), `${l}-page2`), home: await home(C.path, l), feed: await feed(C.path), article: await article(C.path, S.move, `${l}-article`), db: {move: dbArt(S.move), join: dbArt(S.join)}});
                await as(U('mg'), C.path);
                await step('before', () => state('before'));
                await step('moved', async () => ({made: await newVersion(C.path, S.move, {title: 'Moving second', issue: V2, label: 'move-v2'}), pub: await publishArticle(C.path, S.move, {label: 'move-pub'}), joined: await newVersion(C.path, S.join, {title: 'Joining second', issue: V1, label: 'join-v2'}), ...await state('moved')}));
                await step('removed', async () => ({...await remove(C.path, 'Back Issues', V1, 'Moving second', 'remove'), ...await state('removed')}));
                await step('version 1 given the other issue', async () => { const w = wfp(C.path); await w.gotoEditorial(S.move); await w.openIssuePage(); await w.chooseVersion(1); await idle(page); await w.assignIssueOnPage('Change Issue', V2); await idle(page); await snap('change-v1'); return state('changed'); });
            }
            // ================================================================================ own
            if (part === 'own') {
                let C, S = {}; let id;
                await step('seed', async () => {
                    C = await journal('a', {sections: [...SECTIONS, {title: 'Editorials', abbrev: 'EDI', wordCount: 0, hideTitle: true}], issues: [old(2, 2025), old(1, 2024), I(3, 2027)]}); id = (v) => C.issues.find((i) => Number(i.volume) === v).id;
                    S.off = await sub(C, 'Off review', into(1, 2024, {section: 'REV'})); S.wait = await sub(C, 'Wait first', into(1, 2024)); S.plain = await sub(C, 'Plain article', into(1, 2024)); S.edi = await sub(C, 'Our editorial', into(1, 2024, {section: 'EDI'})); return {C, S};
                });
                const state = async (l) => ({items: await lists(C.path, l), tab: await toc(C.path, 'Back Issues', V1, `${l}-1`), page: await issuePage(C.path, id(1), `${l}-page`)});
                await as(U('mg'), C.path);
                await step('before', () => state('before'));
                await step('empty issues', async () => ({tab2: await toc(C.path, 'Back Issues', V2, 'empty-2'), tab3: await toc(C.path, 'Future Issues', V3, 'empty-3'), page2: await issuePage(C.path, id(2), 'empty-page2')}));
                await step('a version waiting', async () => ({made: await newVersion(C.path, S.wait, {title: 'Wait second', section: 'Reviews', label: 'wait-v2'}), ...await state('wait'), link: await follow(C.path, id(1), 'Wait first', 'wait-link')}));
                await step('unpublished from the workflow', async () => ({off: await takeBack(C.path, S.off, 'Unpublish', 0, 'off'), ...await state('off')}));
                await step('published again', async () => ({...await publishArticle(C.path, S.off, {label: 'on'}), ...await state('on')}));
                await step('sections ordered', async () => { const w = await openToc(C.path, 'Back Issues', V1); const g = w.tocOrdering(); await g.start(); const head = (x) => w.tocGrid().locator('tr.gridRow.category, tr.category').filter({hasText: x}).first(); const a = await head('Reviews').boundingBox(); const b = await head('Articles').boundingBox(); await page.mouse.move(a.x + 40, a.y + a.height / 2); await page.mouse.down(); await page.mouse.move(a.x + 40, a.y - 4, {steps: 6}); await page.mouse.move(b.x + 40, b.y + 3, {steps: 20}); await page.mouse.up(); await wait(500); const o = {dropped: await outline(w)}; o.done = (await g.done()).status(); return {...o, ...await state('ordered')}; });
            }
            // ================================================================================ fields
            if (part === 'fields') {
                const pdf = (label) => ({label, file: 'article.pdf'}); let A, B, N, S = {};
                await step('seed', async () => {
                    const langs = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']};
                    A = await journal('s', {publishingMode: 'subscription', enablePublisherId: ['issueGalley'], sections: SECTIONS, context: langs, issues: [{...old(2, 2025), accessStatus: 'subscription'}, {...old(1, 2024), accessStatus: 'subscription', galleys: [pdf('PDF'), pdf('Second')]}, {...old(4, 2026), accessStatus: 'open', galleys: [pdf('Only')]}]});
                    B = await journal('o', {sections: SECTIONS, issues: [{...old(1, 2024), galleys: [pdf('PDF'), pdf('Second')]}, I(3, 2027)]});
                    N = await journal('n', {publishingMode: 'none', sections: SECTIONS, issues: [old(1, 2024)]});
                    S.a = await sub(A, 'Paid first', into(1, 2024)); S.stay = await sub(A, 'Paid stays', into(1, 2024)); S.free = await sub(A, 'Free one', into(4, 2026)); S.b = await sub(B, 'Waves of <i>Salmo salar</i>', into(1, 2024)); S.n = await sub(N, 'Offline one', into(1, 2024)); return {A, B, N, S};
                });
                const boxes = (w) => w.tocGrid().locator('tr.gridRow.has_extras').evaluateAll((trs) => trs.filter((r) => r.getClientRects().length).map((r) => { const b = r.querySelector('input[type="checkbox"]'); return `${r.querySelector('.gridCellContainer').textContent.replace(/\s+/g, ' ').trim()}: ${b ? (b.checked ? 'ticked' : 'unticked') : 'no box'}`; }));
                const V4 = V(4, 1, 2026);
                const cols = async (C, tab, name, l) => { const w = await openToc(C.path, tab, name); await snap(l); return {columns: (await w.tocColumns().allInnerTexts()).map((x) => flat(x)), rows: await boxes(w), outline: await outline(w), html: await w.tocGrid().locator('tr.gridRow.has_extras .gridCellContainer').first().innerHTML().then((x) => flat(x, 200)).catch(() => null), tabs: await w.tabNames()}; };
                await as(U('mg'), A.path);
                await step('columns, subscription journal', async () => ({subscription: await cols(A, 'Back Issues', V1, 'cols-sub'), open: await cols(A, 'Back Issues', V4, 'cols-open')}));
                const galleys = async (C, tab, name, l) => { const w = await openToc(C.path, tab, name); await w.openTab('Issue Galleys'); await idle(page); await wait(500); const g = w.galleyGrid(); const s = await snap(l); const o = {columns: (await g.locator('thead th').allInnerTexts()).map((x) => flat(x)), rows: await g.locator('tr.gridRow:visible').evaluateAll((e) => e.map((r) => [...r.querySelectorAll(':scope > td')].map((x) => (x.innerText || '').replace(/\s+/g, ' ').trim()).join(' | '))), create: await w.createGalleyLink().isVisible(), order: await g.locator('.pkp_linkaction_orderItems:visible').count(), says: flat(s.text.dialog, 300)}; return [w, o]; };
                await step('galleys, two languages, publisher ids', async () => ({two: (await galleys(A, 'Back Issues', V1, 'gal-two'))[1], one: (await galleys(A, 'Back Issues', V4, 'gal-one'))[1]}));
                await step('galley window', async () => {
                    const o = {}; let [w] = await galleys(A, 'Back Issues', V1, 'gal-row'); await w.galleyRow('PDF').locator('a.show_extras').first().click(); await wait(400); o.links = (await w.galleyGrid().locator('tr.row_controls:visible').getByRole('link').allInnerTexts()).map((x) => flat(x)); await snap('gal-links');
                    for (const kind of ['create', 'edit']) for (const [way, blur] of [['Cancel', false], ['Cancel', true], ['Close', false], ['Close', true]]) {
                        [w] = await galleys(A, 'Back Issues', V1, 'gal-again'); const g = kind === 'create' ? await w.openCreateGalley() : await w.openEditGalley('PDF'); const n0 = dialogs.length; await g.labelBox().fill('Typed over'); if (blur) await g.urlPathBox().focus(); await wait(300);
                        if (way === 'Cancel') await g.dialog.getByRole('link', {name: 'Cancel', exact: true}).click(); else await g.dialog.getByRole('button', {name: 'Close', exact: true}).first().click(); await wait(1200); const s = await snap(`gal-${kind}-${way}-${blur ? 'out' : 'in'}`);
                        o[`${kind} ${way} caret ${blur ? 'out' : 'in'}`] = {dialogs: dialogs.slice(n0).map((d) => d.message), open: await g.dialog.isVisible().catch(() => false), notices: s.notices, rows: (await w.galleyLabels().allInnerTexts()).map((x) => flat(x))};
                    } return o;
                });
                await step('"Open Access" on an article of another issue', async () => {
                    const o = {made: await newVersion(A.path, S.a, {title: 'Paid second', issue: V2, label: 'oa-v2'}), pub: await publishArticle(A.path, S.a, {label: 'oa-pub'})}; const acc = () => sql(app, `select version, access_status from publications where submission_id=${S.a} order by publication_id`).split('\n'); o.before = acc();
                    for (const [k, title] of [['moved', 'Paid second'], ['control', 'Paid stays']]) { const w = await openToc(A.path, 'Back Issues', V1); const n0 = dialogs.length; const r = await w.tickOpenAccess(title); await wait(900); const s = await snap(`oa-${k}`); o[k] = {status: r.status(), answer: flat(await r.text().catch(() => null), 200), notices: s.notices, dialogs: dialogs.slice(n0), sameTab: await boxes(w), reopened: await boxes(await openToc(A.path, 'Back Issues', V1))}; } o.after = acc(); return o;
                });
                await as(U('mg'), B.path);
                await step('columns, open journal', async () => ({back: await cols(B, 'Back Issues', V1, 'cols-b'), future: await cols(B, 'Future Issues', V3, 'cols-b3')}));
                await step('galleys, one language', async () => ({two: (await galleys(B, 'Back Issues', V1, 'gal-b'))[1], none: (await galleys(B, 'Future Issues', V3, 'gal-b3'))[1]}));
                await as(U('mg'), N.path);
                await step('columns, not online', () => cols(N, 'Back Issues', V1, 'cols-n'));
            }
            // ================================================================================ ctl
            if (part === 'ctl') {
                const c = app.contextPath; await as('manager.maya', c);
                await step('reads', async () => {
                    const o = {}; await page.goto(u(c, '/dashboard/editorial')); await idle(page); o.menu = (await page.getByRole('navigation').first().getByRole('link').allInnerTexts()).map((x) => flat(x, 40)).filter(Boolean); o.issuesEntry = await page.getByRole('link', {name: 'Issues', exact: true}).count(); await snap('ctl-dashboard');
                    let r = await page.goto(u(c, '/manageIssues')); await snap('ctl-manageissues'); o.manageIssues = {status: r.status(), at: rel(page.url()), text: flat(await page.locator('body').innerText(), 120)};
                    r = await vis.page.goto(u(c, '/issue/current')); await snap('ctl-issue-current', vis.page); o.issueCurrent = {status: r.status(), at: rel(vis.page.url()), text: flat(await vis.page.locator('body').innerText(), 120)}; return o;
                });
            }
        } finally {
            fact('dialogs', dialogs);
            fact('serverLog', paths.map((c) => slog.since(mark0, {only: `/${c}/`})));
            if (paths.length) note(`K2 [${app.name}] ${RUN} ${part}: scratch journals ${paths.join(', ')}`);
            for (const b of [mgr, vis]) await b.close().catch(() => {});
        }
    }
    await give();
}).finally(() => give());
