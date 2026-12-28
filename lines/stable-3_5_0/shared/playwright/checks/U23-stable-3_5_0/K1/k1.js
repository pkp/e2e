// U23 claim check on stable-3_5_0, chunk K1: who gets in, the "Editor Dashboard" group, the views, scope,
// addresses, no search across the views (spec lines/stable-3_5_0/docs/specs/U23-submissions-dashboard.md:
// Purpose; the Actors preamble and the table's first five rows; Rules 1 to 4 and 7; Settings "Journal setup";
// Cross-feature; register A1's dashboard lines, A9, A18, retired A17; notes v1, v2, v3, v14, a9, a18).
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U23-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 [PART=…] \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <ojs|omp|ops> \
//     lines/stable-3_5_0/shared/playwright/checks/U23-stable-3_5_0/K1/k1.js
//
// Run it twice (PROBE_RUN=s1, then s2). Each part seeds its own scratch context the first time it runs under a
// PROBE_RUN (state file k1-state-<run>-<app>.json, RESEED=1 seeds again), so any part runs alone. PART= takes a
// comma list; all, in this order, when it is not set:
//   views    Rules 1, 2, 3, Actors rows 2-5: every view, its rows, heading and badge, per role; the levels of
//            every role the app ships
//   who      Actors row 1, Rule 4's retired address: landing, typed address and `/submissions` per role
//   roster   the same address typed by the seeded accounts of publicknowledge (read only)
//   menu     Rule 1, Settings "Journal setup", v1: "Disable Submissions" ticked on its settings tab
//   fields   Settings "Journal setup": the Filters fields with one / several sections, no / 2 / 8 categories
//   minimum  Rule 2 "Needs reviews" with the journal asking for two reviews (OJS, OMP)
//   overdue  Rule 2 "Reviews overdue", v14: due dates set on "Edit Due Date" (OJS, OMP)
//   revs     Rule 2 "Author revisions submitted", v2: the author's uploads on the screens (OJS, OMP)
//   declined Rule 7, A1, v3: declines recorded on the screens, then every view searched
//   addr     Rule 4, A18: the address as the record, fresh browser, page 2, addresses without a usable view
//   admin    Rule 3, A9: a Site Administrator left with one role (roles ended by one SQL statement on the
//            scratch context, as "Remove Role" leaves them), or with none
//   create   Rule 3: a journal made on "Create Journal": its creator's dashboard
//   board    Actors row 5: the row buttons pressed by an assigned Editorial Board Member (no stage set)
//   stale    Rule 4: a bookmarked filter on a category deleted since
//   revsall  Rule 2: every view once `revs` has run under the same PROBE_RUN (OJS, OMP)
// No other script or env is needed. No assertions: the script records, the reader judges.
// Facts: k1-facts-<run>-<app>.json; snapshots <part>-*-<run>-<app>.json.
'use strict';

const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql} = require('../../../probe');

const T = 30_000;
const RUN = process.env.PROBE_RUN || 'r0';
const PARTS = (process.env.PART || 'views,who,roster,menu,fields,minimum,overdue,revs,declined,addr,admin,create,board,stale,revsall').split(',');
const T0 = Date.now();
const log = (...a) => console.log(`[k1 ${RUN} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const strip = (u) => (u || '').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '').replace(/csrfToken=[^&]+/, '');
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const review = !isOPS;
    const statePath = outFile('k1-state.json');
    const S = fs.existsSync(statePath) && process.env.RESEED !== '1' ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : {};
    const save = () => fs.writeFileSync(statePath, JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('k1-facts', {[k]: v}, {merge: true}); log(`[${app.name} ${k}]`, JSON.stringify(v).slice(0, 400)); };
    const cu = (ctx, p = '') => app.url(`/index.php/${ctx}${p}`);
    const dash = (ctx, q = '') => cu(ctx, `/dashboard/editorial${q}`);
    const LINE = path.resolve(__dirname, '../../../../..');
    const sharedPage = (f) => require(path.join(LINE, 'shared/playwright/pages', f));
    const SEND = isOMP ? ['skipInternalReview'] : ['sendExternalReview'];
    const DECLINE = isOPS ? 'decline' : 'initialDecline';
    const ASSIST = isOPS ? 'editorialBoardMember' : 'copyeditor';
    const ctxId = (p) => `(SELECT ${app.contextTables.id} FROM ${app.contextTables.table} WHERE path = '${p}')`;

    // ------------------------------------------------------------------ people
    const open = [];
    async function person(label) {
        const b = await launch(app);
        const P = {label, page: b.page, traffic: [], dialogs: [], errors: []};
        P.close = async () => { await b.close().catch(() => {}); };
        open.push(P);
        P.page.setDefaultTimeout(T);
        P.page.on('dialog', (d) => { P.dialogs.push(`${d.type()}: ${flat(d.message(), 200)}`); d.accept().catch(() => {}); });
        P.page.on('pageerror', (e) => P.errors.push(`uncaught: ${flat(e.message, 200)}`));
        P.page.on('console', (m) => { if (m.type() === 'error') P.errors.push(flat(m.text(), 200)); });
        P.page.context().on('response', (r) => { if (r.status() >= 400 || /\/api\/v1\//.test(r.url())) P.traffic.push({at: Date.now(), t: `${r.request().method()} ${r.status()} ${strip(r.url()).replace(/^\/index\.php\/[^/]+\//, '').replace(/assignedWithRoles%5B%5D=/g, 'r=').slice(0, 220)}`, s: r.status()}); });
        P.lists = (t0) => P.traffic.filter((x) => x.at >= t0 && /_submissions/.test(x.t) && !/viewsCount/.test(x.t)).map((x) => x.t);
        P.bad = (t0 = 0) => P.traffic.filter((x) => x.at >= t0 && x.s >= 400).map((x) => x.t);
        P.as = async (user, ctx) => { await signIn(P.page, user, ctx ? {contextPath: ctx} : {}); await idle(P.page).catch(() => {}); };
        P.go = async (url) => { const r = await P.page.goto(url).catch((e) => ({err: flat(e.message, 200)})); await idle(P.page).catch(() => {}); await sleep(500); await idle(P.page).catch(() => {}); return r && r.status ? r.status() : r && r.err; };
        P.snap = async (name, extra = {}, png = false) => {
            let s; try { s = await screen(P.page); } catch (e) { s = {url: P.page.url(), error: flat(e.message, 200)}; }
            record(name, Object.assign(s, extra)); if (png) await shot(P.page, name).catch(() => {});
            return s;
        };
        return P;
    }
    async function part(name, fn) {
        if (!PARTS.includes(name)) return;
        log(`== ${name}`);
        const O = {};
        try { await fn(O); } catch (e) { log(`[${name} FAILED]`, String(e.stack || e).split('\n').slice(0, 5).join(' | ')); O.FAILED = flat(e.message, 500); }
        while (open.length) await open.pop().close();
        fact(name, O);
    }
    async function step(O, key, fn) {
        try { O[key] = await fn(); } catch (e) { O[key] = {FAILED: flat(e.message, 400)}; log(`[step ${key} FAILED]`, flat(e.message, 300)); }
        return O[key];
    }

    // ------------------------------------------------------------------ readers
    async function readList(page) {
        await page.waitForFunction(() => ![...document.querySelectorAll('main table tbody tr')].some((tr) => /^\s*Loading/.test(tr.innerText)), null, {timeout: 15_000}).catch(() => {});
        return page.evaluate(() => {
            const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const main = document.querySelector('main') || document.body;
            const table = [...main.querySelectorAll('table')].find((x) => !x.closest('[role=dialog]'));
            const box = [...main.querySelectorAll('input[type=search]')][0];
            return {
                url: location.pathname.replace(/^\/index\.php\/[^/]+/, '') + location.search, h1: t((main.querySelector('h1') || {}).innerText), box: box ? box.value : null,
                head: table ? [...table.querySelectorAll('thead th')].map((th) => t(th.textContent)) : null,
                rows: table ? [...table.querySelectorAll('tbody tr')].map((tr) => ({cells: [...tr.children].map((td) => t(td.innerText)), buttons: [...tr.querySelectorAll('button, a')].map((b) => t(b.getAttribute('aria-label') || b.innerText)).filter(Boolean)})) : [],
                chips: [...main.querySelectorAll('.bg-selection-light')].filter((c) => !c.closest('table')).map((c) => t(c.innerText)),
                controls: [...main.querySelectorAll('button')].filter((b) => !b.closest('table') && b.getClientRects().length).map((b) => t(b.getAttribute('aria-label') || b.innerText)).filter(Boolean),
                showing: (main.innerText.match(/Showing \d+ to \d+ of \d+/) || [null])[0],
            };
        });
    }
    /** The side menu, group by group, in order: each line's words, badge and the badge's colours. */
    const readNav = (page) => page.evaluate(() => {
        const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
        const nav = document.querySelector('#app-nav');
        if (!nav) return null;
        const out = []; let cur = null;
        for (const a of nav.querySelectorAll('[aria-controls], a')) {
            if (a.hasAttribute('aria-controls')) { cur = {group: t(a.textContent), open: a.getAttribute('aria-expanded'), items: []}; out.push(cur); continue; }
            if (a.closest('[aria-controls]')) continue;
            const badge = [...a.querySelectorAll('span')].reverse().find((s) => /^\s*(\d+|-)\s*$/.test(s.textContent || ''));
            const cs = badge && getComputedStyle(badge);
            const item = {name: t(a.textContent).replace(/^\d+\s+/, ''), n: badge ? t(badge.textContent) : null, look: badge ? `${cs.color} on ${cs.backgroundColor}, border ${cs.borderColor}` : null};
            if (a.closest('[role=region]') && cur) cur.items.push(item); else out.push({link: item.name});
        }
        return {items: out, searchBoxes: nav.querySelectorAll('input').length};
    });
    const groupOf = (nav, name) => ((nav && nav.items) || []).find((g) => g.group === name) || null;
    const brief = (nav) => ((nav && nav.items) || []).map((g) => (g.group ? `${g.group}: ${g.items.map((i) => (i.n == null ? i.name : `${i.name} ${i.n}`)).join(', ')}` : g.link));
    const short = (l) => ({url: l.url, h1: l.h1, rows: l.rows.map((r) => r.cells.join(' | ')), ...(l.chips.length ? {chips: l.chips} : {}), ...(l.box ? {box: l.box} : {})});
    const titles = (l) => l.rows.map((r) => ((r.cells[1] || r.cells[0] || '').split(' — ').pop()));
    const viewLink = (page, name) => page.locator('#app-nav a[href*="dashboard/editorial"]').filter({has: page.getByText(name, {exact: true})}).first();
    async function openView(page, name) {
        const link = viewLink(page, name);
        if (!(await link.isVisible().catch(() => false))) { await page.locator('#app-nav [aria-controls]').filter({hasText: 'Editor Dashboard'}).first().click(); await sleep(400); }
        await link.click({timeout: 15_000}); await idle(page).catch(() => {}); await sleep(500); await idle(page).catch(() => {});
        return readList(page);
    }
    /** Every view of the "Editor Dashboard" group: heading, badge, the submissions' titles. */
    async function walk(P, label, {word = null} = {}) {
        const out = {};
        const g = groupOf(await readNav(P.page), 'Editor Dashboard');
        for (const it of (g ? g.items : []).filter((x) => x.n != null)) await step(out, it.name, async () => {
            let l = await openView(P.page, it.name);
            if (word) { await search(P.page, word); l = await readList(P.page); }
            await P.snap(`${label}-${it.name.replace(/\W+/g, '-')}`);
            const badge = groupOf(await readNav(P.page), 'Editor Dashboard').items.find((x) => x.name === it.name).n;
            return {h1: l.h1, badge, titles: titles(l), ...(word ? {box: l.box} : {})};
        });
        return out;
    }
    async function search(page, phrase) {
        const box = page.locator('main').getByRole('searchbox').first();
        await box.click({timeout: 15_000}); await box.fill('');
        if (phrase) await box.pressSequentially(phrase, {delay: 15});
        await box.press('Enter'); await idle(page).catch(() => {}); await sleep(600);
    }
    const win = (page) => page.getByRole('dialog').filter({has: page.getByRole('button', {name: 'Apply Filters', exact: true})}).last();
    async function openFilters(page) {
        await page.locator('main').first().getByRole('button', {name: 'Filters', exact: true}).first().click({timeout: 15_000});
        await win(page).getByRole('button', {name: 'Apply Filters', exact: true}).waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(500);
        return win(page).evaluate((d) => {
            const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const vis = (e) => e.getClientRects().length > 0;
            return [...d.querySelectorAll('.pkpFormField')].filter(vis).map((f) => ({label: t((f.querySelector('legend, .pkpFormFieldLabel, label') || {}).innerText), boxes: [...f.querySelectorAll('input[type=checkbox]')].map((b) => t((b.closest('label') || b.parentElement).innerText)), typing: !!f.querySelector('.autosuggest, input:not([type=checkbox])')}))
                .concat([...d.querySelectorAll('[role=slider]')].map((x) => ({label: t((document.getElementById(x.getAttribute('aria-labelledby')) || {}).innerText), slider: `${x.getAttribute('aria-valuemin')} to ${x.getAttribute('aria-valuemax')}`})));
        });
    }
    const closeFilters = async (page) => { await win(page).getByRole('button', {name: 'Close', exact: true}).first().click({timeout: 15_000}); await sleep(700); await idle(page).catch(() => {}); };
    async function applyDays(page, n) {
        await openFilters(page); const sl = win(page).getByRole('slider').first(); await sl.focus(); for (let i = 0; i < n; i++) await sl.press('ArrowRight');
        await win(page).getByRole('button', {name: 'Apply Filters', exact: true}).click(); await sleep(800); await idle(page).catch(() => {}); await sleep(400);
    }
    const dialogs = (page) => page.evaluate(() => [...document.querySelectorAll('[role=dialog]')].filter((d) => d.getClientRects().length).map((d) => ({heads: [...d.querySelectorAll('h1,h2')].map((h) => h.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 4), text: d.innerText.replace(/\s+/g, ' ').trim().slice(0, 260)})));
    async function answerErrors(page) {
        const ok = page.getByRole('dialog', {name: 'Error', exact: true}).getByRole('button', {name: 'OK', exact: true}); let n = 0;
        while (n < 4 && (await ok.count())) { await ok.first().click().catch(() => {}); n++; await sleep(800); }
        return n;
    }
    async function closePanel(page) {
        await answerErrors(page);
        await page.getByRole('dialog').last().getByRole('button', {name: 'Close', exact: true}).first().click({timeout: 15_000});
        await page.waitForURL((u) => !u.searchParams.get('workflowSubmissionId'), {timeout: 15_000}).catch(() => {}); await sleep(800); await idle(page).catch(() => {});
    }
    const body = async (page) => flat(await page.locator('body').innerText().catch(() => null), 260);

    // ------------------------------------------------------------------ seeding
    async function ctx(key, name, people, extra = {}) {
        const t = tag(`u23vk1${key}`); const C = {t, subs: {}, errors: {}};
        const sections = isOMP || extra.sections ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: 'ART'}]};
        await app.api.createContext({tag: t, context: {name: `U23 K1 ${name}`, acronym: 'U23K1', contactName: 'K1 Contact', contactEmail: `${t}c@mail.test`}, ...sections, ...extra,
            users: people.map(([k, roles, g, f]) => ({username: k === 'admin' ? 'admin' : `${t}${k}`, roles, ...(k === 'admin' ? {} : {givenName: g, familyName: f})}))});
        C.path = t; return C;
    }
    async function sub(C, key, title, submitter, more = {}) {
        try {
            const participants = more.participants && more.participants.map(([k, role]) => ({username: k === 'admin' ? 'admin' : `${C.t}${k}`, role}));
            const reviewRounds = more.reviewRounds && more.reviewRounds.map((r) => ({...(isOMP ? {stage: r.stage || 'external'} : {}), reviewers: r.reviewers.map(([k, status, x]) => ({username: k === 'admin' ? 'admin' : `${C.t}${k}`, status, ...(x || {})}))}));
            C.subs[key] = (await app.api.createSubmission({tag: `${C.t}${key.toLowerCase()}`.slice(0, 40), context: C.path, submitter: submitter === 'admin' ? 'admin' : `${C.t}${submitter}`, title, abstract: 'Plain text.', ...more, ...(participants ? {participants} : {}), ...(reviewRounds ? {reviewRounds} : {})})).submissionId;
        } catch (e) { C.errors[key] = flat(e.message, 300); log(`[seed ${key} refused]`, C.errors[key]); }
        save();
    }
    const YEAR = new Date().getFullYear();
    const futureIssue = {volume: 9, number: 1, year: YEAR + 2};
    const issues = isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, futureIssue]} : {};
    const scheduled = isOJS ? {published: true, issue: futureIssue} : {published: true, datePublished: `${YEAR + 2}-01-01`};
    const toCopy = {decisions: ['skipExternalReview']}, toProd = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};

    // ================================================================== views
    const rolesOf = {
        ojs: ['manager', 'editor', 'productionEditor', 'sectionEditor', 'guestEditor', 'copyeditor', 'designer', 'funding', 'indexer', 'layoutEditor', 'marketing', 'proofreader', 'editorialBoardMember', 'author', 'translator', 'externalReviewer', 'reader', 'subscriptionManager'],
        omp: ['manager', 'editor', 'productionEditor', 'sectionEditor', 'copyeditor', 'designer', 'funding', 'indexer', 'layoutEditor', 'marketing', 'proofreader', 'editorialBoardMember', 'author', 'volumeEditor', 'chapterAuthor', 'translator', 'externalReviewer', 'internalReviewer', 'reader'],
        ops: ['manager', 'sectionEditor', 'editorialBoardMember', 'author', 'reader'],
    }[app.name];
    const rk = (role) => `x${role.toLowerCase().slice(0, 12)}`;
    async function seedV() {
        if (S.V) return S.V;
        const people = [['mg', ['manager'], 'Mara', 'Manager'], ['se', ['sectionEditor'], 'Sela', 'Section'], ['as', [ASSIST], 'Asta', 'Assistant'], ['au', ['author'], 'Ada', 'Author'],
            ['sa', ['sectionEditor', 'author', ...(review ? ['externalReviewer'] : [])], 'Sam', 'Several'], ['ma', ['manager', 'author', ...(review ? ['externalReviewer'] : [])], 'Mia', 'Many'], ['aa', [ASSIST, 'author'], 'Abe', 'Assistantauthor'],
            ...rolesOf.map((r) => [rk(r), [r], 'Role', r])];
        if (review) people.push(['fu', ['funding'], 'Fern', 'Funding'], ['r1', ['externalReviewer'], 'Rae', 'One'], ['r2', ['externalReviewer'], 'Ron', 'Two']);
        if (isOMP) people.push(['ir', ['internalReviewer'], 'Ira', 'Internal']);
        const C = S.V = await ctx('v', 'Views', people, issues); save();
        const team = [['se', 'sectionEditor'], ['sa', 'sectionEditor'], ['as', ASSIST], ...(review ? [['fu', 'funding']] : [])];
        await sub(C, 'draft', 'Draft paper', 'au', {submitted: false});
        await sub(C, 'unas', 'Unassigned paper', 'au');
        await sub(C, 'sub', 'Submission paper', 'au', {participants: team});
        await sub(C, 'asst', 'Assistantonly paper', 'au', {participants: [['as', ASSIST]]});
        await sub(C, 'mgr', 'Managerassigned paper', 'au', {participants: [['mg', 'manager']]});
        if (review) {
            await sub(C, 'edas', 'Editorassigned paper', 'au', {participants: [[rk('editor'), 'editor']]});
            const rv = (reviewers, more = {}) => ({decisions: SEND, reviewRounds: [{reviewers}], participants: team, ...more});
            await sub(C, 'rvnone', 'Reviewnone paper', 'au', rv([]));
            await sub(C, 'rvinv', 'Reviewinvited paper', 'au', rv([['r1', 'invited']]));
            await sub(C, 'rvacc', 'Reviewaccepted paper', 'au', rv([['r1', 'accepted']]));
            await sub(C, 'rvdone', 'Reviewdone paper', 'au', rv([['r1', 'completed']]));
            await sub(C, 'rvhalf', 'Reviewhalf paper', 'au', rv([['r1', 'completed'], ['r2', 'accepted']]));
            await sub(C, 'rvconf', 'Reviewconfirmed paper', 'au', rv([['r1', 'completed', {confirmed: true}]]));
            await sub(C, 'rvdecl', 'Reviewrefused paper', 'au', rv([['r1', 'declined']]));
            await sub(C, 'rvround', 'Reviewsecondround paper', 'au', rv([['r1', 'completed']], {decisions: [...SEND, 'newExternalReviewRound']}));
            await sub(C, 'rvun', 'Reviewunassigned paper', 'au', rv([['r1', 'invited']], {participants: []}));
            if (isOMP) {
                await sub(C, 'intnone', 'Internalnone paper', 'au', {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: []}], participants: team});
                await sub(C, 'intdone', 'Internaldone paper', 'au', {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: [['ir', 'completed']]}], participants: team});
            }
            await sub(C, 'copy', 'Copyediting paper', 'au', {...toCopy, participants: team});
            await sub(C, 'declrev', 'Declinedafterreview paper', 'au', rv([['r1', 'completed']], {decisions: [...SEND, 'decline']}));
            await sub(C, 'sareviews', 'Samreviews paper', 'au', {decisions: SEND, reviewRounds: [{reviewers: [['sa', 'accepted']]}]});
        }
        await sub(C, 'prod', 'Production paper', 'au', {...toProd, participants: team});
        await sub(C, 'sched', 'Scheduled paper', 'au', {...scheduled, participants: team});
        await sub(C, 'pub', 'Published paper', 'au', {published: true, participants: team});
        await sub(C, 'decl', 'Declined paper', 'au', {decisions: [DECLINE], participants: team});
        await sub(C, 'unprod', 'Unassignedproduction paper', 'au', toProd);
        // Sam's own submissions, no editorial assignment on them
        await sub(C, 'saown', 'Samown paper', 'sa');
        if (review) await sub(C, 'saownrev', 'Samownreview paper', 'sa', {decisions: SEND, reviewRounds: [{reviewers: [['r1', 'accepted']]}]});
        if (isOMP) await sub(C, 'saownint', 'Samowninternal paper', 'sa', {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: [['ir', 'accepted']]}]});
        await sub(C, 'saownpub', 'Samownpublished paper', 'sa', {published: true});
        await sub(C, 'sadraft', 'Samdraft paper', 'sa', {submitted: false});
        await sub(C, 'coauth', 'Samcoauthor paper', 'au', {participants: [['sa', 'author']]});
        await sub(C, 'aaown', 'Abeown paper', 'aa', review ? {decisions: SEND, reviewRounds: [{reviewers: [['r1', 'accepted']]}]} : {});
        await sub(C, 'maown', 'Manyown paper', 'ma');
        return C;
    }
    await part('views', async (O) => {
        const C = await seedV(); O.seed = {path: C.path, subs: C.subs, errors: C.errors};
        O.levels = sql(app, `SELECT ugs.setting_value, ug.role_id FROM user_groups ug JOIN user_group_settings ugs ON ugs.user_group_id = ug.user_group_id AND ugs.setting_name = 'name' AND ugs.locale = 'en' WHERE ug.context_id = ${ctxId(C.path)} ORDER BY ug.role_id, 1`).split('\n');
        for (const k of ['mg', 'se', 'as', ...(review ? ['fu'] : []), 'sa', 'aa', 'ma', 'admin']) await step(O, k, async () => {
            const P = await person(k), p = P.page; await P.as(k === 'admin' ? 'admin' : `${C.t}${k}`, C.path);
            const r = {landing: strip(p.url())};
            if (k === 'admin' || !/dashboard\/editorial/.test(p.url())) await P.go(dash(C.path));
            await P.snap(`views-${k}-landing`, {}, true); const nav = await readNav(p); r.nav = nav; r.groups = brief(nav);
            const l = await readList(p); r.first = {h1: l.h1, url: l.url, head: l.head, controls: l.controls};
            if (k === 'mg') { await loc(p, '"Editor Dashboard" group header', p.locator('#app-nav [aria-controls]').filter({hasText: 'Editor Dashboard'}).first()); await loc(p, 'a view entry', viewLink(p, 'Active submissions')); }
            r.views = await walk(P, `views-${k}`);
            const a = await openView(p, 'Active submissions'); r.active = short(a); r.activeButtons = a.rows.map((x) => `${(x.cells[1] || '').split(' — ').pop()}: ${x.buttons.join(', ')}`);
            r.fields = (await openFilters(p)).map((f) => f.label); await closeFilters(p);
            if (['sa', 'aa'].includes(k)) { await P.go(cu(C.path, '/dashboard/mySubmissions')); r.mySubmissions = short(await readList(p)); await P.snap(`views-${k}-my-submissions`); }
            if (k === 'sa' && review) { await P.go(cu(C.path, '/dashboard/reviewAssignments?currentViewId=reviewer-assignments-all')); r.reviewAssignments = short(await readList(p)); }
            await P.close(); return r;
        });
        // what the row's own next steps open, each closed unchanged
        if (review) await step(O, 'next steps', async () => {
            const P = await person('mg next'), p = P.page; await P.as(`${C.t}mg`, C.path); const r = {};
            for (const [title, button] of [['Unassigned paper', 'Assign Editor'], ['Reviewnone paper', 'Assign Reviewers'], ['Submission paper', 'View']]) await step(r, button, async () => {
                await openView(p, 'Active submissions');
                await p.locator('main table tbody tr').filter({hasText: `— ${title}`}).first().getByRole('button', {name: button, exact: true}).click(); await sleep(1500); await idle(p).catch(() => {}); await sleep(500);
                await P.snap(`views-next-${button.replace(/\W+/g, '-')}`); const o = {url: strip(p.url()), dialogs: await dialogs(p)};
                await P.go(dash(C.path)); return o;
            });
            await step(r, 'More Actions', async () => { await openView(p, 'Active submissions'); await p.locator('main').getByRole('button', {name: 'More Actions', exact: true}).click(); await sleep(500); return p.getByRole('menuitem').allInnerTexts(); });
            return r;
        });
        // every role the app ships, one account each: which groups, which views
        O.roles = {};
        for (const role of rolesOf) await step(O.roles, role, async () => {
            const P = await person(role); await P.as(`${C.t}${rk(role)}`, C.path); const landing = strip(P.page.url()); const st = await P.go(dash(C.path));
            await P.snap(`views-role-${role}`); const nav = await readNav(P.page); const l = await readList(P.page); const denied = /authorizationDenied/.test(P.page.url());
            const r = {landing, status: st, url: strip(P.page.url()), h1: l.h1, controls: l.controls, groups: brief(nav), ...(denied ? {text: await body(P.page)} : {})}; await P.close(); return r;
        });
    });

    // ================================================================== who
    await part('who', async (O) => {
        const C = await seedV();
        if (!S.W) { S.W = await ctx('w', 'Outside', [['nr', ['reader'], 'Nor', 'Outside']]); save(); }
        const who = [['mg', C.t], ['se', C.t], ['as', C.t], ['sa', C.t], ['ma', C.t], ['au', C.t], [rk('reader'), C.t], ...(review ? [['r1', C.t]] : []), ['nr', S.W.t], ['admin', null]];
        for (const [k, t] of who) await step(O, k, async () => {
            const P = await person(k), p = P.page; await P.as(t ? `${t}${k}` : 'admin', C.path); const r = {landing: strip(p.url())};
            r.typed = {status: await P.go(dash(C.path)), url: strip(p.url()), h1: (await readList(p)).h1, text: /authorizationDenied/.test(p.url()) ? await body(p) : null}; await P.snap(`who-${k}-typed`);
            r.bare = {status: await P.go(cu(C.path, '/dashboard')), url: strip(p.url())};
            r.retired = {status: await P.go(cu(C.path, '/submissions')), url: strip(p.url())}; await P.snap(`who-${k}-retired`);
            await P.close(); return r;
        });
        await step(O, 'visitor', async () => { const P = await person('visitor'); await P.go(dash(C.path)); await P.snap('who-visitor'); return {url: strip(P.page.url())}; });
    });

    // ================================================================== roster
    await part('roster', async (O) => {
        const who = ['manager.maya', 'sectioneditor.ana', 'assistant.rita', 'author.alex', 'reader.rosa', 'admin', ...(review ? ['editor.diana', 'reviewer.julia', 'copyeditor.carla', 'layouteditor.leo', 'proofreader.pia'] : [])];
        for (const k of who) await step(O, k, async () => {
            const P = await person(k); await P.as(k, app.contextPath); const status = await P.go(dash(app.contextPath)); const l = await readList(P.page); const nav = await readNav(P.page); await P.snap(`roster-${k}`);
            const r = {status, url: strip(P.page.url()), h1: l.h1, groups: brief(nav), searchBoxes: nav && nav.searchBoxes}; await P.close(); return r;
        });
    });

    // ================================================================== menu (v1)
    await part('menu', async (O) => {
        if (!S.N) { S.N = await ctx('n', 'Menu', [['mg', ['manager'], 'Ned', 'Manager'], ['se', ['sectionEditor'], 'Nan', 'Section'], ['as', [ASSIST], 'Nat', 'Assistant'], ['sa', ['sectionEditor', 'author', ...(review ? ['externalReviewer'] : [])], 'Nic', 'Several'], ['ma', ['manager', 'author'], 'Noa', 'Many'], ['au', ['author'], 'Nia', 'Author']]); save(); }
        const C = S.N, Ps = {};
        for (const k of ['mg', 'se', 'as', 'sa', 'ma', 'au']) await step(O, `${k} open`, async () => { const P = Ps[k] = await person(k); await P.as(`${C.t}${k}`, C.path); await P.snap(`menu-${k}-1-open`); const nav = await readNav(P.page); return {groups: brief(nav), searchBoxes: nav.searchBoxes}; });
        await step(O, 'pressed', async () => { const P = Ps.se; const l = P.page.locator('#app-nav').getByRole('link', {name: 'Start A New Submission', exact: true}); const n = await l.count(); await l.first().click(); await idle(P.page); await sleep(700); await P.snap('menu-se-2-pressed'); const r = {n, url: strip(P.page.url()), h1: flat(await P.page.locator('h1').first().innerText().catch(() => null))}; await P.go(dash(C.path)); return r; });
        await step(O, 'disable', async () => {
            const {SettingsPages} = sharedPage('ContextIdentityPages.js'); const M = Ps.mg; const f = await new SettingsPages(M.page, C.path).openDisableSubmissions();
            await f.form.locator('input[name="disableSubmissions"]').check(); await f.save(); await M.snap('menu-mg-3-saved'); await M.go(dash(C.path)); return true;
        });
        for (const k of Object.keys(Ps)) await step(O, `${k} closed`, async () => { const P = Ps[k]; await P.page.reload(); await idle(P.page); await sleep(500); await P.snap(`menu-${k}-4-closed`); return {url: strip(P.page.url()), groups: brief(await readNav(P.page))}; });
    });

    // ================================================================== fields (Settings, "Journal setup")
    await part('fields', async (O) => {
        const cats = (n) => ({categories: Array.from({length: n}, (x, i) => ({path: `cat${i}`, title: `Category ${i}`}))});
        const secs = (n) => (isOMP ? {series: Array.from({length: n}, (x, i) => ({path: `ser${i}`, title: `Series ${i}`}))} : {sections: Array.from({length: n}, (x, i) => ({title: `Section ${i}`, abbrev: `SE${i}`}))});
        for (const [key, s, c] of [['one', 1, 0], ['three', 3, 2], ['eight', 8, 8]]) await step(O, key, async () => {
            if (!S[key]) { S[key] = await ctx(`f${key[0]}`, `Fields ${key}`, [['mg', ['manager'], 'Fin', 'Manager'], ['se', ['sectionEditor'], 'Fay', 'Section']], {...secs(s), ...(c ? cats(c) : {})}); save(); }
            const r = {};
            for (const k of ['mg', 'se']) { const P = await person(k); await P.as(`${S[key].t}${k}`, S[key].path); r[k] = await openFilters(P.page); await P.snap(`fields-${key}-${k}`); await closeFilters(P.page); await P.close(); }
            return r;
        });
    });

    // ================================================================== minimum
    if (review) await part('minimum', async (O) => {
        if (!S.M) {
            S.M = await ctx('m', 'Two reviews', [['mg', ['manager'], 'Max', 'Manager'], ['au', ['author'], 'Ada', 'Author'], ['r1', ['externalReviewer'], 'Rae', 'One'], ['r2', ['externalReviewer'], 'Ron', 'Two']], {review: {numReviewsPerSubmission: 2}}); save();
            const c = {confirmed: true};
            for (const [k, t, rs] of [['m0', 'Noreview paper', []], ['m1', 'Oneconfirmed paper', [['r1', 'completed', c]]], ['m2', 'Twodoneoneconfirmed paper', [['r1', 'completed', c], ['r2', 'completed']]], ['m3', 'Twoconfirmed paper', [['r1', 'completed', c], ['r2', 'completed', c]]]]) await sub(S.M, k, t, 'au', {decisions: SEND, reviewRounds: [{reviewers: rs}]});
        }
        O.errors = S.M.errors; const P = await person('mg'); await P.as(`${S.M.t}mg`, S.M.path); O.views = await walk(P, 'minimum');
    });

    // ================================================================== overdue (v14)
    if (review) await part('overdue', async (O) => {
        if (!S.O) {
            S.O = await ctx('o', 'Overdue', [['mg', ['manager'], 'Max', 'Manager'], ['ed', ['editor'], 'Eve', 'Editor'], ['au', ['author'], 'Ada', 'Author'], ['r1', ['externalReviewer'], 'Rae', 'One']]); save();
            for (const st of ['accepted', 'invited']) for (const d of ['today', 'tomorrow', 'yesterday']) await sub(S.O, `${st[0]}${d}`, `${st}${d} paper`, 'au', {decisions: SEND, reviewRounds: [{reviewers: [['r1', st]]}], participants: [['ed', 'editor']]});
        }
        O.errors = S.O.errors; const C = S.O;
        const P = await person('mg'), p = P.page; await P.as(`${C.t}mg`, C.path); O.before = (await openView(p, 'Reviews overdue')).h1; O.badgeBefore = groupOf(await readNav(p), 'Editor Dashboard').items.filter((i) => /Reviews overdue|Awaiting reviews/.test(i.name)); await P.snap('overdue-0-zero', {}, true);
        const rowOf = (t) => p.locator('main table tbody tr').filter({hasText: `— ${t}`}).first();
        const ind = (t) => rowOf(t).locator('button[id^="headlessui-popover-button"]');
        const pop = (t) => rowOf(t).locator('[id^="headlessui-popover-panel"]').first();
        async function pick(scope, prefix, date) {
            const input = scope.locator(`input.datepicker[id^="${prefix}"]`).first(); await input.click(); const d = p.locator('#ui-datepicker-div'); await d.waitFor({state: 'visible'});
            await d.locator('select.ui-datepicker-year').selectOption(String(date.getFullYear())); await d.locator('select.ui-datepicker-month').selectOption(String(date.getMonth()));
            await d.locator('td:not(.ui-datepicker-other-month) a').filter({hasText: new RegExp(`^${date.getDate()}$`)}).first().click(); await d.waitFor({state: 'hidden'}).catch(() => {});
        }
        O.set = {};
        for (const [st, d, n] of [['accepted', 'today', 0], ['accepted', 'tomorrow', 1], ['accepted', 'yesterday', -1], ['invited', 'today', 0], ['invited', 'tomorrow', 1], ['invited', 'yesterday', -1]]) await step(O.set, `${st}${d}`, async () => {
            const t = `${st}${d} paper`; await openView(p, 'Active submissions'); await ind(t).first().click(); await pop(t).waitFor();
            await pop(t).getByRole('button', {name: 'Edit Due Date', exact: true}).click();
            const w = p.getByRole('dialog').filter({has: p.locator('form#editReviewForm')}); await w.locator('form#editReviewForm').waitFor(); await idle(p); await sleep(900);
            await pick(w, 'responseDueDate', day(n)); if (st === 'accepted') await pick(w, 'reviewDueDate', day(n));
            await P.snap(`overdue-1-window-${st}${d}`); await w.getByRole('button', {name: 'OK', exact: true}).click();
            await w.locator('form#editReviewForm').waitFor({state: 'hidden', timeout: 20_000}); await idle(p); await sleep(1000); return sql(app, `SELECT date_response_due, date_due FROM review_assignments WHERE submission_id = ${C.subs[`${st[0]}${d}`]}`);
        });
        await P.go(dash(C.path)); O.views = await walk(P, 'overdue-2'); O.nav = groupOf(await readNav(p), 'Editor Dashboard').items;
        await openView(p, 'Active submissions'); O.popovers = {};
        for (const st of ['accepted', 'invited']) for (const d of ['today', 'tomorrow', 'yesterday']) await step(O.popovers, `${st}${d}`, async () => {
            const t = `${st}${d} paper`; const r = {row: flat(await rowOf(t).innerText()), indicator: flat(await ind(t).first().innerText()), name: await ind(t).first().getAttribute('aria-label')};
            await ind(t).first().click(); await pop(t).waitFor(); r.popover = flat(await pop(t).innerText()); await P.snap(`overdue-3-popover-${st}${d}`); await p.locator('main h1').first().click(); await sleep(400); return r;
        });
        await P.snap('overdue-4-active', {}, true);
    });

    // ================================================================== revs (v2)
    if (review) await part('revs', async (O) => {
        const X = require(path.join(LINE, 'apps/ojs/playwright/pages/ReviewStagePages.js'));
        const {legacyTabLoaded} = require(path.join(LINE, 'shared/playwright/support/legacy.js'));
        const G = isOMP ? 'Book Manuscript' : 'Article Text';
        if (!S.R) {
            S.R = await ctx('r', 'Revisions', [['mg', ['manager'], 'Max', 'Manager'], ['ed', ['editor'], 'Eve', 'Editor'], ['se', ['sectionEditor'], 'Sue', 'Section'], ['au', ['author'], 'Ada', 'Author'], ['r1', ['externalReviewer'], 'Rae', 'One']]); save();
            const m = (d) => ({decisions: [...SEND, d], reviewRounds: [{reviewers: [['r1', 'accepted']]}], participants: [['ed', 'editor'], ['se', 'sectionEditor']]});
            await sub(S.R, 'none', 'Requestedonly paper', 'au', m('requestRevisions')); await sub(S.R, 'same', 'Sameround paper', 'au', m('requestRevisions')); await sub(S.R, 'newr', 'Newround paper', 'au', m('resubmit'));
            await sub(S.R, 'vers', 'Newversion paper', 'au', m('requestRevisions')); await sub(S.R, 'canc', 'Cancelledupload paper', 'au', m('requestRevisions')); await sub(S.R, 'clos', 'Closedupload paper', 'au', m('requestRevisions'));
        }
        O.errors = S.R.errors; const C = S.R; const A = await person('au'), a = A.page, E = await person('ed'), e = E.page, M = await person('mg');
        await A.as(`${C.t}au`, C.path); await E.as(`${C.t}ed`, C.path); await M.as(`${C.t}mg`, C.path);
        const txt = (name) => ({name, mimeType: 'text/plain', buffer: Buffer.from(`Scratch ${name}`)});
        async function upload(title, file, {revise = null, leave = null} = {}) {
            await A.go(cu(C.path, '/dashboard/mySubmissions?currentViewId=active'));
            await a.locator('main table tbody tr').filter({hasText: `— ${title}`}).first().locator('button', {hasText: 'Submit revisions'}).first().click();
            const d = X.uploadWizardDialog(a); await d.locator('input[type="file"]').first().waitFor({state: 'attached'}); await idle(a);
            const rs = d.locator('select[id^="revisedFileId"]');
            if (revise) { const o = await rs.locator('option').allInnerTexts(); await rs.selectOption({label: o.find((x) => x.includes(revise)).trim()}).catch(async () => rs.selectOption({index: o.findIndex((x) => x.includes(revise))})); }
            const g = d.locator('select[id^="genreId"]'); if (!revise && (await g.count())) await g.selectOption({label: G});
            await d.locator('input[type="file"]').setInputFiles(txt(file));
            await a.waitForFunction(() => [...document.querySelectorAll('[role=dialog] button')].some((b) => /^\s*Continue\s*$/.test(b.innerText) && !b.disabled)); await idle(a);
            await A.snap(`revs-upload-${file}`); const n = A.dialogs.length;
            if (leave) { await (leave === 'Cancel' ? d.locator('a, button').filter({hasText: /^\s*Cancel\s*$/}).filter({visible: true}).first() : d.getByRole('button', {name: 'Close', exact: true}).first()).click(); await idle(a); await sleep(1500); }
            else { const next = d.getByRole('button', {name: 'Continue', exact: true}); await next.click(); await legacyTabLoaded(d, '2. Review Details'); await next.click(); await legacyTabLoaded(d, '3. Confirm'); await d.getByRole('button', {name: 'Complete', exact: true}).click(); await d.first().waitFor({state: 'hidden'}).catch(() => {}); await idle(a); await sleep(1000); }
            return {asked: A.dialogs.slice(n), files: sql(app, `SELECT submission_file_id, file_stage FROM submission_files WHERE submission_id = (SELECT max(submission_id) FROM publications p JOIN publication_settings ps USING (publication_id) WHERE ps.setting_value = '${title}' AND p.submission_id IN (${Object.values(C.subs).join(',')})) AND file_stage IN (15, 19)`)};
        }
        const read = async (label) => { const r = {}; await M.go(dash(C.path)); for (const v of ['Author revisions submitted', 'Active submissions', 'All in review stage']) { r[v] = short(await openView(M.page, v)); await M.snap(`revs-${label}-${v.replace(/\W+/g, '-')}`); r[v].badge = groupOf(await readNav(M.page), 'Editor Dashboard').items.find((i) => i.name === v).n; } return r; };
        await step(O, 'before', () => read('0-before'));
        for (const [k, t, f, o] of [['same', 'Sameround paper', 'same.txt', {}], ['newr', 'Newround paper', 'newround.txt', {}], ['vers one', 'Newversion paper', 'versone.txt', {}], ['cancelled', 'Cancelledupload paper', 'cancel.txt', {leave: 'Cancel'}], ['closed', 'Closedupload paper', 'close.txt', {leave: 'Close'}]]) await step(O, k, () => upload(t, f, o));
        await step(O, 'after first uploads', () => read('1-first'));
        await step(O, 'second request', async () => {
            await E.go(cu(C.path, '/user/profile')); await E.go(dash(C.path, `?workflowSubmissionId=${C.subs.vers}`)); await e.getByRole('heading', {name: /^Workflow:/}).first().waitFor();
            await e.getByRole('button', {name: 'Request Revisions', exact: true}).click(); const w = e.getByRole('dialog').filter({hasText: 'Require New Review Round'}); await w.getByRole('radio', {name: /will not be subject/}).check(); await w.getByRole('button', {name: 'Next', exact: true}).click();
            await e.waitForURL(/decision\/record/); await e.getByRole('heading', {level: 1}).first().waitFor(); await idle(e); await new X.DecisionPage(e).completeAll(); await idle(e); await E.snap('revs-2-second-request'); return strip(e.url());
        });
        await step(O, 'after second request', () => read('2-requested'));
        await step(O, 'vers two', () => upload('Newversion paper', 'verstwo.txt', {revise: 'versone.txt'}));
        await step(O, 'after new version', () => read('3-version'));
        await step(O, 'section editor', async () => { const P = await person('se'); await P.as(`${C.t}se`, C.path); return short(await openView(P.page, 'Author revisions submitted')); });
        O.rounds = sql(app, `SELECT submission_id, round, status FROM review_rounds WHERE submission_id IN (${Object.values(C.subs).join(',')}) ORDER BY 1`).split('\n');
    });

    // ================================================================== declined (v3, A1)
    await part('declined', async (O) => {
        const people = [['mg', ['manager'], 'Max', 'Manager'], ['se', ['sectionEditor'], 'Sela', 'Section'], ['as', [ASSIST], 'Asta', 'Assistant'], ['au', ['author'], 'Ada', 'Author'], ...(review ? [['fu', ['funding'], 'Fern', 'Funding'], ['ed', ['editor'], 'Eve', 'Editor'], ['r1', ['externalReviewer'], 'Rae', 'One']] : [])];
        const staff = ['se', 'as', ...(review ? ['fu'] : [])];
        if (!S.D) {
            S.D = await ctx('d', 'Declined', people); save(); const team = [['se', 'sectionEditor'], ['as', ASSIST], ...(review ? [['fu', 'funding']] : [])];
            await sub(S.D, 'early', 'Zebra paper', 'au', {participants: team}); if (review) await sub(S.D, 'late', 'Yakreviewed paper', 'au', {decisions: SEND, reviewRounds: [{reviewers: [['r1', 'completed']]}], participants: team});
            await sub(S.D, 'keep', 'Heron paper', 'au', {participants: team});
        }
        O.errors = S.D.errors; const C = S.D; const M = await person('mg'), m = M.page; await M.as(`${C.t}mg`, C.path);
        const {DecisionPage} = require(path.join(LINE, isOPS ? 'apps/ops/playwright/pages/DecisionPage.js' : 'apps/ojs/playwright/pages/ReviewStagePages.js'));
        const users = people.map(([k]) => `${C.t}${k}`);
        if (!C.taken) for (const k of ['early', ...(review ? ['late'] : [])]) await step(O, `decline ${k}`, async () => {
            const since = new Date(Date.now() - 1000), n0 = sql(app, 'SELECT coalesce(max(notification_id),0) FROM notifications').trim();
            await M.go(cu(C.path, '/user/profile')); await M.go(dash(C.path, `?workflowSubmissionId=${C.subs[k]}${isOPS ? '&workflowMenuKey=workflow_5' : ''}`));
            await m.getByRole('button', {name: 'Decline Submission', exact: true}).first().click(); await m.waitForURL(/decision\/record/); await m.getByRole('heading', {level: 1}).first().waitFor(); await idle(m);
            const steps = []; const d = new DecisionPage(m);
            for (let i = 0; i < 5; i++) { await d.awaitComposerLoaded(); steps.push(flat(await m.getByRole('heading', {level: 1}).first().innerText())); await M.snap(`declined-${k}-step${i + 1}`); if (await d.recordButton.isVisible()) break; await d.continueButton.click(); await idle(m); await sleep(500); }
            await d.record().catch((e) => steps.push(flat(e.message, 100))); await idle(m); await sleep(2500);
            const mail = {}; for (const u of users) mail[u.slice(C.t.length)] = await app.mail.count({to: `${u}@mail.test`, since}).catch((e) => flat(e.message, 80));
            C.taken = true; save();
            return {steps, mail, tasks: sql(app, `SELECT u.username, n.type, n.level FROM notifications n JOIN users u USING (user_id) WHERE n.notification_id > ${n0} AND u.username IN (${users.map((u) => `'${u}'`).join(',')}) ORDER BY 1, 2`).split('\n').map((x) => x.slice(C.t.length)).filter(Boolean)};
        });
        await M.go(cu(C.path, '/user/profile')); await M.go(dash(C.path)); // the decision left the workflow panel over the list
        O.manager = {}; for (const w of ['', 'Zebra', ...(review ? ['Yakreviewed'] : [])]) await step(O.manager, w || 'all', async () => { await openView(m, 'Declined'); await search(m, w); await M.snap(`declined-mg-${w || 'all'}`); return short(await readList(m)); });
        await step(O.manager, 'active, Zebra', async () => { await openView(m, 'Active submissions'); await search(m, 'Zebra'); return short(await readList(m)); });
        for (const k of staff) await step(O, k, async () => {
            const P = await person(k), p = P.page; await P.as(`${C.t}${k}`, C.path); const r = {groups: brief(await readNav(p)), plain: await walk(P, `declined-${k}-plain`), zebra: await walk(P, `declined-${k}-zebra`, {word: 'Zebra'})};
            if (review) r.yak = await walk(P, `declined-${k}-yak`, {word: 'Yakreviewed'}); r.control = await (async () => { await openView(p, 'Active submissions'); await search(p, 'Heron'); return short(await readList(p)); })();
            r.view = await (async () => { const t0 = Date.now(); await p.locator('main table tbody tr').filter({hasText: 'Heron'}).getByRole('button', {name: 'View', exact: true}).click(); await sleep(1500); await idle(p); await P.snap(`declined-${k}-view-listed`); return {url: strip(p.url()), dialogs: await dialogs(p), bad: P.bad(t0)}; })();
            r.address = {}; for (const s of ['early', ...(review ? ['late'] : [])]) { await P.go(cu(C.path, '/user/profile')); const t0 = Date.now(); await P.go(dash(C.path, `?workflowSubmissionId=${C.subs[s]}`)); await sleep(1500); await P.snap(`declined-${k}-address-${s}`); r.address[s] = {url: strip(p.url()), dialogs: await dialogs(p), bad: P.bad(t0)}; }
            await P.close(); return r;
        });
    });

    // ================================================================== the long context of `addr` and `admin`
    async function seedQ() {
        if (S.Q) return S.Q;
        const extra = {...issues, ...(isOMP ? {} : {sections: [{title: 'Alpha', abbrev: 'ALP'}, {title: 'Beta', abbrev: 'BET'}]}), categories: [{path: 'birds', title: 'Birds'}, {path: 'fish', title: 'Fish'}]};
        const C = await ctx('q', 'Long', [['mg', ['manager'], 'Mara', 'Manager'], ['se', ['sectionEditor'], 'Sela', 'Section'], ['as', [ASSIST], 'Asta', 'Assistant'], ['au', ['author'], 'Ada', 'Author'], ...(review ? [['r1', ['externalReviewer'], 'Rae', 'One']] : []), ['admin', ['reader', 'author', 'sectionEditor', ASSIST, ...(review ? ['externalReviewer'] : [])]]], extra);
        S.Q = C; save();
        for (let i = 1; i <= 30; i++) await sub(C, `f${i}`, `Filler ${i} paper`, 'au', i <= 3 ? {participants: [['se', 'sectionEditor']]} : {});
        await sub(C, 'decl', 'Declined paper', 'au', {decisions: [DECLINE]}); await sub(C, 'pub', 'Published paper', 'au', {published: true}); await sub(C, 'draft', 'Draft paper', 'au', {submitted: false});
        const own = [['admin', 'sectionEditor']];
        if (review) for (const [w, p] of [['Mine', own], ['Theirs', []]]) {
            const rv = (rs, d = []) => ({decisions: [...SEND, ...d], reviewRounds: [{reviewers: rs}], participants: p});
            await sub(C, `${w}none`, `${w}none paper`, 'au', rv([])); await sub(C, `${w}late`, `${w}overdue paper`, 'au', rv([['r1', 'accepted']])); await sub(C, `${w}done`, `${w}submitted paper`, 'au', rv([['r1', 'completed']])); await sub(C, `${w}revi`, `${w}revised paper`, 'au', rv([['r1', 'accepted']], ['requestRevisions']));
            sql(app, `UPDATE review_assignments SET date_response_due = now() - interval '9 days', date_due = now() - interval '5 days' WHERE submission_id = ${C.subs[`${w}late`]}`);
            sql(app, `UPDATE review_rounds SET status = 11 WHERE submission_id = ${C.subs[`${w}revi`]}`); // what an uploaded revision leaves (part revs)
        } else { await sub(C, 'Mineone', 'Mineone paper', 'au', {participants: own}); await sub(C, 'Theirsone', 'Theirsone paper', 'au'); }
        await sub(C, 'fresh', 'Unassigned paper', 'au');
        // idle days, for the "Days since last activity" filter
        sql(app, `UPDATE submissions SET date_last_activity = now() - interval '10 days' WHERE submission_id IN (${[1, 4, 5].map((i) => C.subs[`f${i}`]).join(',')})`);
        return C;
    }

    // ================================================================== addr (Rule 4, A18)
    await part('addr', async (O) => {
        const C = await seedQ(); O.errors = C.errors; const P = await person('mg'), p = P.page; await P.as(`${C.t}mg`, C.path); O.landing = strip(p.url());
        const read = async (name, url) => { if (url != null) { await P.go(cu(C.path, '/user/profile')); await P.go(dash(C.path, url)); } const l = await readList(p); await P.snap(`addr-${name}`); return {typed: url, url: l.url, h1: l.h1, box: l.box, chips: l.chips, n: l.rows.length, first: titles(l).slice(0, 4), notices: P.dialogs.length}; };
        await step(O, 'state', async () => {
            const r = {}; await openView(p, 'Active submissions'); r.view = strip(p.url()); await search(p, 'Filler'); r.phrase = strip(p.url()); await applyDays(p, 1); r.filter = strip(p.url());
            await p.locator('main thead th').first().locator('button, a').first().click(); await idle(p); await sleep(600); r.sort = await read('state-list');
            await p.locator('main table tbody tr').first().getByRole('button', {name: 'View', exact: true}).click(); await sleep(1500); await idle(p); r.panel = strip(p.url()); await P.snap('addr-state-panel');
            await p.reload(); await idle(p); await sleep(1500); r.reload = {...(await read('state-reloaded')), dialogs: (await dialogs(p)).map((d) => d.heads)}; const full = p.url();
            const Q = await person('mg two'); await Q.as(`${C.t}mg`, C.path); await Q.go(full); await sleep(1500); const l = await readList(Q.page); await Q.snap('addr-state-fresh-browser'); r.fresh = {url: l.url, h1: l.h1, box: l.box, chips: l.chips, titles: titles(l), dialogs: (await dialogs(Q.page)).map((d) => d.heads)}; await Q.close();
            await closePanel(p); r.closed = strip(p.url()); return r;
        });
        await step(O, 'page two', async () => {
            const r = {one: await read('page-one', '?currentViewId=active')}; r.one.showing = (await readList(p)).showing; await p.locator('main').getByRole('button', {name: 'Next', exact: true}).click(); await idle(p); await sleep(800);
            r.two = await read('page-two'); r.two.showing = (await readList(p)).showing; await p.reload(); await idle(p); await sleep(800); r.reload = await read('page-two-reloaded'); r.reload.showing = (await readList(p)).showing; return r;
        });
        const id = C.subs.fresh; O.typed = {};
        for (const [k, u] of [['nothing', ''], ['phrase', '?searchPhrase=Filler'], ['phrase and filter', '?searchPhrase=Filler&daysInactive=1'], ['filter', '?daysInactive=1'], ['unknown view, phrase', '?currentViewId=nosuchview&searchPhrase=Filler'], ['unknown view, phrase, filter', '?currentViewId=nosuchview&searchPhrase=Filler&daysInactive=1'], ['unknown view, sort', '?currentViewId=nosuchview&sortColumn=id&sortDirection=descending'], ['search view', '?currentViewId=search&searchPhrase=Filler'], ['control: active, phrase, filter', '?currentViewId=active&searchPhrase=Filler&daysInactive=1'], ['control: active, phrase', '?currentViewId=active&searchPhrase=Filler'], ['control: assigned, phrase', '?currentViewId=assigned-to-me&searchPhrase=Filler'], ['no view, category', '?categoryIds=1'], ['no view, sort', '?sortColumn=id&sortDirection=descending'], ['unknown view, filter', '?currentViewId=nosuchview&daysInactive=1'], ['control: assigned, filter', '?currentViewId=assigned-to-me&daysInactive=1']]) await step(O.typed, `mg ${k}`, () => read(`mg-${k.replace(/\W+/g, '-')}`, u));
        await step(O.typed, 'mg phrase and filter, reloaded', async () => { await read('mg-again', '?searchPhrase=Filler&daysInactive=1'); await p.reload(); await idle(p); await sleep(700); return read('mg-again-reloaded'); });
        const E = {}; E.P = await person('se'); await E.P.as(`${C.t}se`, C.path);
        const readSe = async (name, url) => { await E.P.go(cu(C.path, '/user/profile')); await E.P.go(dash(C.path, url)); const l = await readList(E.P.page); await E.P.snap(`addr-${name}`); return {typed: url, url: l.url, h1: l.h1, box: l.box, chips: l.chips, titles: titles(l)}; };
        for (const [k, u] of [['needs-editor, phrase, filter', `?currentViewId=needs-editor&searchPhrase=${id}&daysInactive=1`], ['needs-editor, phrase', '?currentViewId=needs-editor&searchPhrase=Unassigned'], ['filter', '?daysInactive=1'], ['phrase and filter', `?searchPhrase=${id}&daysInactive=1`], ['declined, phrase', '?currentViewId=declined&searchPhrase=Declined'], ['control: active, phrase, filter', '?currentViewId=active&searchPhrase=Filler&daysInactive=1'], ['control: assigned, phrase', `?currentViewId=assigned-to-me&searchPhrase=${id}`]]) await step(O.typed, `se ${k}`, () => readSe(`se-${k.replace(/\W+/g, '-')}`, u));
        // the box typed but not entered, then another view
        await step(O, 'left unentered', async () => { await openView(p, 'Active submissions'); const b = p.locator('main').getByRole('searchbox').first(); await b.click(); await b.pressSequentially('Declined'); const l = await openView(p, 'Declined'); await P.snap('addr-left-unentered'); return {...short(l), asked: P.dialogs}; });
    });

    // ================================================================== admin (A9)
    await part('admin', async (O) => {
        const C = await seedQ(); const total = Object.values(C.subs).length; O.seeded = total;
        const who = `(SELECT user_id FROM users WHERE username = 'admin')`, groups = (w) => `(SELECT user_group_id FROM user_groups WHERE context_id = ${ctxId(C.path)}${w})`;
        const only = (role) => {
            sql(app, `UPDATE user_user_groups SET date_end = now() - interval '1 day' WHERE date_end IS NULL AND user_id = ${who} AND user_group_id IN ${groups('')}`);
            if (role) sql(app, `UPDATE user_user_groups SET date_end = NULL, date_start = now() - interval '2 days' WHERE user_id = ${who} AND user_group_id IN ${groups(` AND role_id = ${role}`)}`);
            return sql(app, `SELECT ug.role_id FROM user_user_groups uug JOIN user_groups ug USING (user_group_id) WHERE uug.user_id = ${who} AND uug.date_end IS NULL AND ug.context_id = ${ctxId(C.path)}`);
        };
        const lefts = [['manager', 16], ['reader', 1048576], ['author', 65536], ...(review ? [['reviewer', 4096]] : []), ['none', 0], ['sectionEditor', 17], ['assistant', 4097]];
        try {
            for (const [k, role] of lefts) await step(O, k, async () => {
                const r = {roles: only(role)}; const P = await person(k), p = P.page; await P.as('admin', C.path); r.landing = strip(p.url());
                const t0 = Date.now(); P.errors.length = 0; r.status = await P.go(dash(C.path)); await sleep(1200); await P.snap(`admin-${k}-1-open`, {}, true);
                r.dialogs = await dialogs(p); r.answered = await answerErrors(p); r.bad = P.bad(t0); r.errors = [...new Set(P.errors)];
                const nav = await readNav(p); r.groups = brief(nav); let l = await readList(p); r.list = {url: l.url, h1: l.h1, n: l.rows.length, showing: l.showing, controls: l.controls, titles: titles(l)}; await P.snap(`admin-${k}-2-list`);
                if (['sectionEditor', 'assistant', 'manager'].includes(k)) {
                    r.views = await walk(P, `admin-${k}`); await openView(p, 'Active submissions'); r.fields = (await openFilters(p)).map((f) => f.label); await closeFilters(p);
                    if (await p.locator('main').getByRole('button', {name: 'More Actions', exact: true}).count()) { await p.locator('main').getByRole('button', {name: 'More Actions', exact: true}).click(); await sleep(500); r.more = await p.getByRole('menuitem').allInnerTexts(); }
                    await P.close(); return r;
                }
                if (!l.h1) { r.text = await body(p); await P.close(); return r; }
                const act = async (name, fn) => step(r, name, async () => {
                    await P.go(cu(C.path, '/user/profile')); await P.go(dash(C.path)); await answerErrors(p); const before = titles(await readList(p)); const at = Date.now(); P.errors.length = 0; await fn(); await idle(p); await sleep(1200);
                    const x = await readList(p); await P.snap(`admin-${k}-3-${name.replace(/\W+/g, '-')}`); return {url: x.url, h1: x.h1, box: x.box, chips: x.chips, showing: x.showing, same: JSON.stringify(before) === JSON.stringify(titles(x)), first: titles(x).slice(0, 3), asked: P.lists(at), errors: [...new Set(P.errors)]};
                });
                await act('search', () => search(p, 'Declined')); await act('sort', () => p.locator('main thead th').first().locator('button, a').first().click());
                await act('filter', () => applyDays(p, 1)); await act('page two', () => p.locator('main').getByRole('button', {name: 'Next', exact: true}).click());
                await act('search, reloaded', async () => { await search(p, 'Declined'); await p.reload(); await idle(p); await answerErrors(p); });
                await act('view', async () => { await p.locator('main table tbody tr').getByRole('button', {name: 'View', exact: true}).first().click(); await sleep(1500); r.panel = await dialogs(p); });
                await step(r, 'view by address', async () => { await P.go(cu(C.path, '/user/profile')); await P.go(dash(C.path, `?currentViewId=active&workflowSubmissionId=${C.subs.f1}`)); await sleep(1500); await P.snap(`admin-${k}-4-by-address`); return {url: strip(p.url()), dialogs: await dialogs(p)}; });
                await P.close(); return r;
            });
        } finally { sql(app, `UPDATE user_user_groups SET date_end = NULL WHERE user_id = ${who} AND user_group_id IN ${groups('')}`); }
    });

    // ================================================================== create (Rule 3)
    await part('create', async (O) => {
        const words = isOJS ? {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'} : isOMP ? {hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press'} : {hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server'};
        const P = await person('admin'), p = P.page; await P.as('admin'); const {HostedJournalsPage} = sharedPage('HostedJournalsPages.js'); const c = tag('u23vk1c');
        await P.go(app.url('/index.php/index/en/admin/contexts')); await P.snap('create-1-list'); const f = await new HostedJournalsPage(p, words).openCreate();
        await f.type(f.title(), `Made ${c}`); await f.type(f.initials(), 'MFK'); await f.type(f.path, c); await f.country.selectOption('CA'); await f.type(f.contactName, 'Mia Made'); await f.type(f.contactEmail, `${c}@mail.test`);
        await f.languageBox('en').check(); await f.primaryChoice('en').check(); await P.snap('create-2-form'); O.status = (await f.pressSave()).status(); await idle(p); await sleep(1500); O.path = c;
        O.roles = sql(app, `SELECT u.username, ug.role_id FROM user_user_groups uug JOIN user_groups ug USING (user_group_id) JOIN users u ON u.user_id = uug.user_id WHERE ug.context_id = ${ctxId(c)}`).split('\n');
        O.typed = await P.go(dash(c)); await P.snap('create-3-dashboard', {}, true); const l = await readList(p), nav = await readNav(p); O.dashboard = {url: strip(p.url()), h1: l.h1, controls: l.controls, groups: brief(nav), badges: groupOf(nav, 'Editor Dashboard')};
        O.fields = await openFilters(p); await closeFilters(p);
    });
    // ================================================================== board (Actors, "Open a submission's workflow"): an Editorial Board Member has no stage of the workflow
    await part('board', async (O) => {
        const C = await ctx('b', 'Board', [['mg', ['manager'], 'Max', 'Manager'], ['eb', ['editorialBoardMember'], 'Ebba', 'Board'], ['au', ['author'], 'Ada', 'Author']]);
        const team = [['eb', 'editorialBoardMember']];
        await sub(C, 'keep', 'Heron paper', 'au', {participants: team}); if (review) await sub(C, 'rev', 'Review paper', 'au', {decisions: SEND, participants: team});
        O.errors = C.errors; const P = await person('eb'), p = P.page; await P.as(`${C.t}eb`, C.path); O.groups = brief(await readNav(p));
        await openView(p, 'Active submissions'); await P.snap('board-list'); O.list = short(await readList(p)); O.press = {};
        for (const [title, button] of [['Heron paper', 'View'], ...(review ? [['Review paper', 'View'], ['Heron paper', 'Assign Editor'], ['Review paper', 'Assign Reviewers']] : [])]) await step(O.press, `${title}: ${button}`, async () => {
            await P.go(cu(C.path, '/user/profile')); await P.go(dash(C.path, '?currentViewId=active')); const t0 = Date.now(); P.errors.length = 0;
            await p.locator('main table tbody tr').filter({hasText: title}).getByRole('button', {name: button, exact: true}).click(); await sleep(1500); await idle(p); await P.snap(`board-${title}-${button}`.replace(/\W+/g, '-'));
            return {url: strip(p.url()), dialogs: await dialogs(p), bad: P.bad(t0), errors: [...new Set(P.errors)]};
        });
    });
    // ================================================================== stale (Rule 4): an address holding a filter on a category that is gone
    await part('stale', async (O) => {
        const C = await ctx('s', 'Stale', [['mg', ['manager'], 'Max', 'Manager'], ['au', ['author'], 'Ada', 'Author']], {categories: [{path: 'birds', title: 'Birds'}, {path: 'fish', title: 'Fish'}]});
        await sub(C, 'keep', 'Heron paper', 'au'); O.errors = C.errors; const P = await person('mg'), p = P.page; await P.as(`${C.t}mg`, C.path);
        const id = sql(app, `SELECT category_id FROM categories WHERE context_id = ${ctxId(C.path)} AND path = 'birds'`).trim(); const q = `?currentViewId=active&categoryIds=${id}`;
        const read = async (name, u) => { await P.go(cu(C.path, '/user/profile')); P.errors.length = 0; const t0 = Date.now(); await P.go(dash(C.path, u)); await P.snap(`stale-${name}`, {}, true); const l = await readList(p); return {...short(l), chips: l.chips, controls: l.controls, groups: brief(await readNav(p)).slice(0, 1), main: flat(await p.locator('main').innerText().catch(() => null), 200), bad: P.bad(t0), errors: [...new Set(P.errors)], dialogs: await dialogs(p)}; };
        await step(O, 'pressed', async () => { await openView(p, 'Active submissions'); await openFilters(p); await win(p).getByRole('checkbox', {name: 'Birds'}).check(); await win(p).getByRole('button', {name: 'Apply Filters', exact: true}).click(); await sleep(1000); await idle(p); const l = await readList(p); await P.snap('stale-pressed'); return {...short(l), id}; });
        await step(O, 'there', () => read('there', q));
        O.deleted = sql(app, `DELETE FROM categories WHERE category_id = ${id} AND context_id = ${ctxId(C.path)}`);
        await step(O, 'gone', () => read('gone', q)); await step(O, 'gone, no view', () => read('gone-no-view', `?categoryIds=${id}`));
    });
    // ================================================================== revsall (Rule 2): every view after `revs` of the same run, which seeds and uploads
    if (review && S.R) await part('revsall', async (O) => {
        const P = await person('mg'); await P.as(`${S.R.t}mg`, S.R.path); await sleep(6000); O.views = await walk(P, 'revsall');
        O.where = {}; for (const [v, x] of Object.entries(O.views)) for (const t of x.titles || []) (O.where[t] = O.where[t] || []).push(v);
    });
    log('done');
});
