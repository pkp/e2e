// U39 on stable-3_5_0, claim check chunk K3: "Library Files" in the email composer, what leaves the
// journal or is logged, strict mode, and the neighbours
// (lines/stable-3_5_0/docs/specs/U39-submission-and-publisher-libraries.md: Purpose; Actors, last row;
// Rules 5a, 7, 11, 12; Side effects; Settings, last bullet; Cross-feature; register A5; notes v2, v3, v4, v6).
//
// One PART per process; each seeds its own scratch context (tag prefix u39k3), nothing on publicknowledge:
//   decisions   v2: every decision button of every stage, each email page's "Attach Files" sources and the
//               "Library Files" list, as the Editor (Preprint Server Manager), the Section Editor (Moderator),
//               a recommending editor {OJS OMP} and, on one decision, every other level (SPLIT=boss|se|rest)
//   elsewhere   v2: the other windows that write to a person (row menus, "Notify", "Add Reviewer"): any "Attach Files"?
//   list        Rule 11, 11a, 11b: the rows, the order after renames, edits, additions; "Download"; the empty journal
//   lang        Rule 11a on a journal with two languages: which name the list shows
//   mail        Side effects: chips and the sent emails; a library file deleted between "Attach" and "Record Decision"
//   recommend   {OJS OMP} v3, Rule 11c: a recommendation's attached library files in its discussion
//   discussion  v4, Rule 11d: "Attached Files" and "Select Files" of a new discussion and of a reply, per level
//   log         Rule 12: Activity Log, emails, Tasks counts and page notices around library changes
//   neighbours  Purpose and Cross-feature: stage file lists, the Settings tab, assignment on screen, a reviewer's files
//   strict      v6, Rule 5a, Settings, A5: an ownServer() with "strict = On", then "Off", then no "strict" line.
//               Two calls: STEP=seed under the app lock, then STEP=drive without it (state-strict-<run>-<app>.json)
//
// Re-run, twice (PROBE_RUN=s1, s2), per app:
//   PART=<part> PROBE_FEATURE=U39-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PKP_E2E_LINE=stable-3_5_0 \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U39-stable-3_5_0/K3/k3.js
// It loads ../../U34-stable-3_5_0/K3/lib.js (the workflow panel and the decision wizard as data) and the version's
// page objects ReviewerPages.js and StageParticipantsPages.js.
// No assertions: facts-<part>-<run>-<app>.json, one snapshot per screen, the log prints the facts.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, serverLog, sql, ownServer} = require('../../../probe');
const {tools, windows, wfInfo} = require('../../U34-stable-3_5_0/K3/lib.js');

const PART = process.env.PART || 'decisions';
const SPLIT = process.env.SPLIT || 'all';
const STEP = process.env.STEP || 'all';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const short = (u) => String(u || '').replace(/^https?:\/\/[^/]+(\/index\.php)?/, '');
const TAB = {ojs: 'Publisher Library', omp: 'Press Library', ops: 'Preprint Server Library'};
const SUB = 'div[id^="component-grid-files-submissiondocuments-submissiondocumentsfilesgrid"]';
const PUB = 'div[id^="component-grid-settings-library-libraryfileadmingrid"]';
const TALKS = 'div[id^="component-grid-queries-queriesgrid"]';
const NOTEFILES = 'div[id^="component-grid-files-query-querynotefilesgrid"]';
const DELETE_Q = 'Are you sure you wish to delete this item?';

forEachApp(async (fleet) => {
    const {ojs, omp, ops} = {ojs: fleet.name === 'ojs', omp: fleet.name === 'omp', ops: fleet.name === 'ops'};
    const FIX = path.join(fleet.root, 'classes/testing/fixtures');
    const pdf = path.join(FIX, ops ? 'preprint.pdf' : 'article.pdf');
    const facts = {part: PART, app: fleet.name};
    const factsName = `facts-${PART}${SPLIT === 'all' ? '' : `-${SPLIT}`}`;
    const EXT = 'sendExternalReview';

    // ---------------------------------------------------------------- one browser as data
    const browser = async (app) => {
        const {page, context, close} = await launch(app);
        page.setDefaultTimeout(30_000);
        const B = {page, close, app, dialogs: [], downloads: [], calls: []};
        page.on('dialog', async (d) => { B.dialogs.push(`${d.type()}: ${flat(d.message())}`); await d.accept().catch(() => {}); });
        context.on('page', (p) => p.on('download', (d) => B.downloads.push(d.suggestedFilename())));
        page.on('download', (d) => B.downloads.push(d.suggestedFilename()));
        page.on('response', (r) => { if (/delete-file|save-file|update-file|download-library-file|decisions$/.test(r.url()) && r.request().method() !== 'OPTIONS') B.calls.push(`${r.status()} ${r.request().method()} ${short(r.url()).slice(0, 200)}`); });
        B.snap = async (name) => { const s = await screen(page).catch((e) => ({error: flat(e.message), text: {}, notices: []})); record(name, s); await shot(page, name).catch(() => {}); return s; };
        B.as = async (user, ctx) => { await signIn(page, user, {contextPath: ctx}); await idle(page); };
        B.T = (ctx) => tools(app, page, ctx);
        B.top = () => page.locator('[role="dialog"]:visible').last();
        B.closeTop = async () => { const n = (await windows(page)).length; await B.top().getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {}); await page.waitForFunction((k) => [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length).length < k, n, {timeout: 8000}).catch(() => {}); await sleep(700); await idle(page); };
        // ---- the workflow and its "Library"
        B.wf = async (ctx, id, {mine = false, key} = {}) => {
            await page.goto(app.url(`/index.php/${ctx}/en/dashboard/${mine ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`)).catch(() => {});
            const up = await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 15000}).then(() => true).catch(() => false);
            await idle(page); await sleep(700);
            return up;
        };
        B.header = async () => (await page.locator('[data-cy="sidemodal-header"]').first().getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x, 60)).filter(Boolean);
        B.lib = () => page.getByRole('button', {name: 'Library', exact: true}).first();
        B.openSub = async (ctx, id, opts) => { await B.wf(ctx, id, opts); await B.lib().click(); return B.loaded(SUB); };
        B.loaded = async (sel) => { const g = page.locator(sel).filter({visible: true}).last(); await g.waitFor({timeout: 30000}); await g.locator('tbody').first().waitFor({state: 'attached', timeout: 30000}); await idle(page); await sleep(500); return page.locator(sel).filter({visible: true}).last(); };
        B.openVdl = async () => { await page.locator(SUB).filter({visible: true}).last().locator('.header a', {hasText: 'View Document Library'}).first().click(); return B.loaded(PUB); };
        B.openTab = async (ctx) => { await page.goto('about:blank'); await page.goto(app.url(`/index.php/${ctx}/en/management/settings/workflow`)); await idle(page); await page.getByRole('tab', {name: TAB[app.name], exact: true}).click(); return B.loaded(PUB); };
        // A library list as data: its links, each heading row with its files (▸ an arrow), "No Items" lines.
        B.rows = async (sel) => page.locator(sel).filter({visible: true}).last().evaluate((g) => {
            const vis = (e) => !!(e && e.getClientRects().length), t = (e) => ((e && e.innerText) || '').replace(/\s+/g, ' ').trim();
            const out = [];
            for (const tr of g.querySelectorAll('tbody tr')) {
                if (!vis(tr) || tr.classList.contains('row_controls')) continue;
                const a = tr.querySelector('a.pkp_linkaction_downloadFile'); const arrow = tr.querySelector('a.show_extras, a.hide_extras');
                out.push(a ? `${arrow && vis(arrow) ? '▸' : ''}${t(a)}` : `[${t(tr)}]`);
            }
            return {heading: t(g.querySelector('.header h4')) || null, above: [...g.querySelectorAll('.header a')].filter(vis).map(t), rows: out};
        });
        B.row = (sel, name) => page.locator(sel).filter({visible: true}).last().locator('tr.gridRow').filter({has: page.locator('a.pkp_linkaction_downloadFile').filter({hasText: new RegExp(`^\\s*${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`)})}).first();
        B.strip = async (sel, name, what) => {
            const r = B.row(sel, name); await r.waitFor({timeout: 30000});
            if (!(await r.locator('a.hide_extras').count())) await r.locator('a.show_extras').first().click();
            await sleep(400); const a = r.locator('xpath=following-sibling::tr[1]').locator('a').filter({hasText: new RegExp(`^\\s*${what}\\s*$`)}).first();
            await a.waitFor({timeout: 10000}); await sleep(300); await a.click();
        };
        B.form = () => page.locator('form').filter({has: page.locator('input[name^="libraryFileName"]')}).filter({visible: true}).last();
        B.sendForm = async () => { const f = B.form(); await f.locator('button.submitFormButton').first().click(); const gone = await page.waitForFunction(() => ![...document.querySelectorAll('input[name^="libraryFileName"]')].some((e) => e.getClientRects().length), null, {timeout: 20000}).then(() => true).catch(() => false); await idle(page); await sleep(800); return gone; };
        B.add = async (sel, name, type, file = pdf) => {
            await page.locator(sel).filter({visible: true}).last().locator('.header a', {hasText: 'Add a file'}).first().click();
            await B.form().waitFor(); await idle(page); const f = B.form();
            await f.locator('input[name^="libraryFileName"]').first().fill(name); await f.locator('select[name="fileType"]').selectOption({label: type});
            await f.locator('input[type="file"]').first().setInputFiles(file);
            await page.waitForFunction(() => [...document.querySelectorAll('form input[name="temporaryFileId"]')].some((i) => i.value), null, {timeout: 30000});
            return {closed: await B.sendForm()};
        };
        B.edit = async (sel, name, to, {type, file} = {}) => {
            await B.strip(sel, name, 'Edit'); await B.form().waitFor(); await idle(page); const f = B.form();
            if (to) await f.locator('input[name^="libraryFileName"]').first().fill(to);
            if (type) await f.locator('select[name="fileType"]').selectOption({label: type});
            if (file) { await f.locator('input[type="file"]').first().setInputFiles(file); await page.waitForFunction(() => [...document.querySelectorAll('form input[name="temporaryFileId"]')].some((i) => i.value), null, {timeout: 30000}); }
            return {closed: await B.sendForm()};
        };
        B.question = () => page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').filter({hasText: DELETE_Q}).last();
        B.del = async (sel, name) => {
            await B.strip(sel, name, 'Delete'); await B.question().waitFor({timeout: 15000}); await sleep(300);
            await B.question().getByRole('button', {name: 'OK', exact: true}).click();
            const closed = await page.waitForFunction((q) => ![...document.querySelectorAll('[role=dialog],[role=alertdialog]')].some((d) => d.getClientRects().length && d.innerText.includes(q)), DELETE_Q, {timeout: 12000}).then(() => true).catch(() => false);
            await idle(page); await sleep(900); return {closed};
        };
        // Press a library file's name (or a "Download"): what the browser does within six seconds.
        B.press = async (a) => {
            const n = B.downloads.length, from = page.url(), pages = context.pages().length;
            await a.click(); for (let i = 0; i < 30 && B.downloads.length === n && page.url() === from && context.pages().length === pages; i++) await sleep(200);
            await sleep(2700); const o = {downloads: B.downloads.slice(n), stayed: page.url() === from};
            for (const p of context.pages().slice(pages)) { o.tab = flat(await p.locator('body').innerText().catch(() => ''), 100); await p.close().catch(() => {}); }
            if (!o.stayed) o.page = flat(await page.locator('body').innerText().catch(() => ''), 100);
            await idle(page); return o;
        };
        // ---- the composer
        B.step = () => page.locator('.pkpStep:not([hidden])').first();
        B.attachButton = () => B.step().getByRole('button', {name: 'Attach Files', exact: true}).first();
        B.openAttach = async (name) => {
            await B.attachButton().click(); await sleep(700); await idle(page); if (name) await B.snap(name);
            return B.top().locator('.fileAttacher > *, .fileAttacher').first().evaluate((e) => { const d = e.closest('[role=dialog]'); return [...d.querySelectorAll('h2')].filter((h) => h.getClientRects().length).map((h) => { const box = h.parentElement; const t = (x) => (x ? x.innerText.replace(/\s+/g, ' ').trim() : null); return {source: t(h), text: t(h.nextElementSibling) || t(box)}; }).concat([{buttons: [...d.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => b.innerText.replace(/\s+/g, ' ').trim()).filter((x) => /Attach|Upload/.test(x))}]); }).catch((e) => ({error: flat(e.message, 200)}));
        };
        B.libraryFiles = async (name) => {
            const b = B.top().getByRole('button', {name: 'Attach Library Files', exact: true}); if (!(await b.count())) return 'not offered';
            await b.first().click(); await sleep(600); await B.top().locator('.selectSubmissionFileListItem').or(B.top().getByText('No items found.')).first().waitFor({timeout: 20000}).catch(() => {}); await idle(page);
            if (name) await B.snap(name);
            return B.top().evaluate((d) => ({title: (d.querySelector('h1') || {}).innerText, rows: [...d.querySelectorAll('.selectSubmissionFileListItem')].map((r) => `${r.querySelector('input[type=checkbox]') ? (r.querySelector('input[type=checkbox]').checked ? '[x] ' : '[ ] ') : ''}${r.innerText.replace(/\s+/g, ' ').trim()}`), empty: /No items found\./.test(d.innerText), foot: [...d.querySelectorAll('button')].filter((x) => x.getClientRects().length && /Attach Selected|Back/.test(x.innerText)).map((x) => `${x.innerText.replace(/\s+/g, ' ').trim()}${x.disabled ? ' (greyed)' : ''}`)}));
        };
        B.item = (name) => B.top().locator('.selectSubmissionFileListItem').filter({hasText: name}).first();
        B.back = async () => { await B.top().getByRole('button', {name: 'Back', exact: true}).first().click().catch(() => {}); await sleep(500); await idle(page); };
        B.attach = async (names) => { for (const n of names) await B.item(n).locator('input[type=checkbox]').check({force: true}); await B.top().getByRole('button', {name: 'Attach Selected', exact: true}).click(); await sleep(900); await idle(page); return B.chips(); };
        B.chips = async () => (await B.step().locator('.composer__attachment:visible').allInnerTexts().catch(() => [])).map((x) => flat(x));
        // The first email page of a decision, by its button on the workflow.
        B.decide = async (ctx, id, label, name, key, choice) => { const T = B.T(ctx); await B.wf(ctx, id, {key}); return T.press(label, name, choice); };
        B.namesOnly = (l) => (l.rows || []).map((r) => r.replace(/^\[.\] \d+ /, '').replace(/ Download$/, ''));
        B.discussionRows = async () => page.locator(TALKS).filter({visible: true}).first().locator('tr.gridRow:visible').evaluateAll((e) => e.map((r) => r.innerText.replace(/\s+/g, ' ').trim().replace(/^Settings /, '').slice(0, 160))).catch(() => []);
        B.activity = async (ctx, id, name) => {
            await B.wf(ctx, id); await page.getByRole('button', {name: 'Activity Log', exact: true}).first().click();
            await B.top().locator('table tbody tr').first().waitFor({timeout: 30000}).catch(() => {}); await idle(page); await sleep(700); await B.snap(name);
            const rows = await B.top().locator('table tbody tr.gridRow').evaluateAll((e) => e.map((r) => r.innerText.replace(/\s+/g, ' ').trim().replace(/^Settings /, '').slice(0, 200)));
            await B.closeTop(); return rows;
        };
        return B;
    };

    let B = null;
    const save = () => record(factsName, facts);
    const step = async (name, fn) => {
        try { facts[name] = await fn(); } catch (e) { facts[name] = {FAILED: flat(e.message, 500)}; if (B) await shot(B.page, `failed-${PART}-${name.replace(/\W+/g, '_')}`).catch(() => {}); }
        console.log(`[${fleet.name} ${PART}] ${name} ${JSON.stringify(facts[name] ?? null).slice(0, 3500)}`);
        save(); return facts[name];
    };

    // ---------------------------------------------------------------- seeding
    const NAMES = {mg: ['manager', 'Mona', 'Manager'], ed: ['editor', 'Eddie', 'Editor'], se: ['sectionEditor', 'Sean', 'Section'], sr: ['sectionEditor', 'Remy', 'Recommender'], su: ['sectionEditor', 'Sue', 'Unassigned'],
        ge: ['guestEditor', 'Gil', 'Guest'], ce: ['copyeditor', 'Cora', 'Copy'], fu: ['funding', 'Fay', 'Funding'], au: ['author', 'Ava', 'Author'], co: ['author', 'Cody', 'Coauthor'], rd: ['reader', 'Rita', 'Reader'],
        rv: ['externalReviewer', 'Rex', 'Done'], r2: ['externalReviewer', 'Rob', 'Invited'], r3: ['externalReviewer', 'Ron', 'Spare'], iv: ['internalReviewer', 'Ivo', 'Internal']};
    const boss = ops ? 'mg' : 'ed';
    const make = async (t, keys, extra = {}) => {
        const ks = keys.filter((k) => !(ops && ['ed', 'sr', 'ce', 'fu', 'rv', 'r2', 'r3'].includes(k)) && !(k === 'ge' && !ojs) && !(k === 'iv' && !omp));
        const c = await fleet.api.createContext({tag: t, users: ks.map((k) => ({username: `${t}${k}`, roles: [NAMES[k][0]], givenName: NAMES[k][1], familyName: NAMES[k][2]})), ...(ops ? {sections: [{title: 'Preprints', abbrev: 'PRE'}]} : {}), ...extra});
        const C = {t, path: c.path, id: c.contextId, has: (k) => ks.includes(k), u: (k) => (k === 'admin' ? 'admin' : `${t}${k}`), mail: (k) => `${t}${k}@mail.test`, library: c.libraryFiles};
        C.parts = (list) => list.filter((k) => ks.includes(k)).map((k) => ({username: `${t}${k}`, role: NAMES[k][0], ...(k === 'sr' ? {recommendOnly: true} : {})}));
        C.sub = async (n, {who = ['se'], ...x} = {}) => {
            const r = await fleet.api.createSubmission({tag: `${t}${n}`, context: c.path, submitter: `${t}au`, title: `K3 ${n} ${t}`, participants: C.parts(who), ...(ops ? {} : {files: [{file: 'article.pdf'}]}), ...x});
            return {id: r.submissionId, title: `K3 ${n} ${t}`, rounds: (r.reviewRounds || []).map((y) => y.id), library: r.libraryFiles};
        };
        return C;
    };
    const lib = (...a) => a.map(([name, type]) => ({name, type}));
    const done = (k, status = 'completed') => ({username: k, status});

    const parts = {};

    // ================================================================================ decisions (v2)
    parts.decisions = async () => {
        const C = await make(tag('u39k3d'), ['mg', 'ed', 'se', 'sr', 'ge', 'au', 'rv', 'r2', 'iv'], {libraryFiles: lib(['Journal guide', 'Other'])});
        const L = {libraryFiles: lib(['Author contract', 'Permissions'])}; const rv = C.u('rv');
        const S = {};
        S.other = await C.sub('other', {libraryFiles: lib(['Other submission file', 'Reports'])});
        S.start = await C.sub('start', {who: ['se', 'ge'], ...L});
        S.declined = await C.sub('declined', {...L, decisions: [ops ? 'decline' : 'initialDecline']});
        if (!ops) {
            S.review = await C.sub('review', {who: ['se', 'sr'], ...L, decisions: [EXT], reviewRounds: [{files: [{file: 'article.pdf'}], reviewers: [done(rv)]}]});
            S.reviewOpen = await C.sub('reviewopen', {...L, decisions: [EXT], reviewRounds: [{reviewers: [done(C.u('r2'), 'invited')]}]});
            S.reviewDeclined = await C.sub('reviewdeclined', {...L, decisions: [EXT, 'decline'], reviewRounds: [{reviewers: [done(rv)]}]});
            S.copyediting = await C.sub('copyediting', {...L, decisions: ['skipExternalReview']});
            S.production = await C.sub('production', {...L, decisions: ['skipExternalReview', 'sendToProduction']});
        }
        if (omp) {
            S.internal = await C.sub('internal', {who: ['se', 'sr'], ...L, decisions: ['sendInternalReview'], reviewRounds: [{files: [{file: 'article.pdf'}], reviewers: [done(C.u('iv'))]}]});
            S.internalOpen = await C.sub('internalopen', {...L, decisions: ['sendInternalReview']});
            S.internalDeclined = await C.sub('internaldeclined', {...L, decisions: ['sendInternalReview', 'declineInternal'], reviewRounds: [{reviewers: [done(C.u('iv'))]}]});
        }
        facts.seed = {t: C.t, S: Object.fromEntries(Object.entries(S).map(([k, v]) => [k, v.id]))}; save();
        B = await browser(fleet); const T = B.T(C.path);
        const keyOf = (n) => (ops ? 'workflow_5' : {review: `workflow_3_${S.review && S.review.rounds[0]}`, reviewOpen: `workflow_3_${S.reviewOpen && S.reviewOpen.rounds[0]}`, internal: `workflow_2_${S.internal && S.internal.rounds[0]}`, internalOpen: S.internalOpen && S.internalOpen.rounds[0] ? `workflow_2_${S.internalOpen.rounds[0]}` : undefined}[n]);
        // Every page of one decision: is "Attach Files" there, which sources, what "Library Files" lists.
        const walk = async (who, n, label, choice) => {
            const name = `decisions-${who}-${n}-${label.replace(/\W+/g, '-')}${choice == null ? '' : `-${choice}`}`;
            const p = await B.decide(C.path, S[n].id, label, name, keyOf(n), choice);
            if (!T.isWizard()) { const w = (await windows(B.page)).pop(); return {noPage: p, window: w && flat(w.text, 200)}; }
            const out = {window: p.window && flat(p.window.name, 80), pages: []};
            for (let i = 1; i < 6; i++) {
                await T.settle(); const o = {h1: flat(await B.page.locator('main h1').first().innerText().catch(() => null)), h2: flat(await B.step().locator('h2').first().innerText().catch(() => null))};
                if (await B.attachButton().count()) { o.sources = await B.openAttach(`${name}-p${i}-attach`); o.library = await B.libraryFiles(`${name}-p${i}-library`); if (o.library !== 'not offered') await B.back(); await B.closeTop(); } else { o.attach = 'no "Attach Files"'; await B.snap(`${name}-p${i}`); }
                out.pages.push(o);
                if (await T.rec().isVisible().catch(() => false)) { o.last = true; break; }
                const c = B.page.getByRole('button', {name: 'Continue', exact: true}).first(); if (!(await c.isVisible().catch(() => false))) break; await c.click(); await sleep(500);
            }
            return out;
        };
        const all = async (who, list) => {
            await B.as(C.u(who), C.path);
            for (const n of list.filter((k) => S[k])) {
                await B.wf(C.path, S[n].id, {key: keyOf(n)}); const i = await wfInfo(B.page); await B.snap(`decisions-${who}-${n}-workflow`);
                facts[`${who} ${n}: buttons`] = i.actions; console.log(`[${fleet.name} decisions] ${who} ${n} buttons ${JSON.stringify(i.actions)}`);
                for (const label of (i.actions || []).filter((x) => !/^(Add|Assign|Schedule|Publish|Post|Unpublish|Preview|Upload|View|Change)/.test(x))) {
                    if (/Revisions$/.test(label) && !/internal/.test(n)) for (const c of [0, 1]) await step(`${who} ${n}: ${label} (${c})`, () => walk(who, n, label, c));
                    else await step(`${who} ${n}: ${label}`, () => walk(who, n, label));
                }
            }
        };
        const stages = ['start', 'declined', 'review', 'reviewOpen', 'reviewDeclined', 'internal', 'internalOpen', 'internalDeclined', 'copyediting', 'production'];
        if (['all', 'boss'].includes(SPLIT)) await all(boss, stages);
        if (['all', 'se'].includes(SPLIT)) await all('se', stages);
        if (['all', 'rest'].includes(SPLIT)) {
            if (!ops) await all('sr', ['review', 'internal']);
            for (const who of ['admin', 'mg', 'ge'].filter((k) => k !== boss && (k === 'admin' || C.has(k)))) { await B.as(C.u(who), C.path); await step(`${who} start: Decline Submission`, () => walk(who, 'start', 'Decline Submission')); }
        }
        await loc(B.page, 'the letter toolbar: "Attach Files"', B.attachButton());
    };

    // ================================================================================ elsewhere (v2)
    parts.elsewhere = async () => {
        const C = await make(tag('u39k3w'), ['mg', 'ed', 'se', 'au', 'rv', 'r2', 'r3'], {libraryFiles: lib(['Journal guide', 'Other'])});
        const S = await C.sub('talk', {libraryFiles: lib(['Author contract', 'Permissions']), ...(ops ? {} : {decisions: [EXT], reviewRounds: [{files: [{file: 'article.pdf'}], reviewers: [done(C.u('rv')), done(C.u('r2'), 'invited')]}]})});
        const key = ops ? 'workflow_5' : `workflow_3_${S.rounds[0]}`;
        B = await browser(fleet); const page = B.page;
        const read = async (name) => { await sleep(1500); await idle(page); await B.snap(name); return B.top().evaluate((d) => ({title: ((d.querySelector('h1,h2') || {}).innerText || '').trim(), attach: [...d.querySelectorAll('button, a, h2, h3, h4, label, legend')].filter((e) => e.getClientRects().length).map((e) => (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim()).filter((x) => /attach|library|upload/i.test(x) && x.length < 90), controls: [...d.querySelectorAll('.tox-tbtn, button, a')].filter((e) => e.getClientRects().length).map((e) => (e.getAttribute('aria-label') || e.innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 45)})); };
        for (const who of [boss, 'se']) {
            await B.as(C.u(who), C.path);
            await step(`${who}: the stage`, async () => { await B.wf(C.path, S.id, {key}); const i = await wfInfo(page); const s = await B.snap(`elsewhere-${who}-stage`); return {actions: i.actions, buttons: [...new Set((await page.locator('[role="dialog"]:visible').first().locator('button:visible, a:visible').allInnerTexts()).map((x) => flat(x, 50)).filter(Boolean))], requestResponse: /Request Author Response/.test(s.text.dialog || '')}; });
            const menus = page.locator('[role="dialog"]:visible').first().getByRole('button', {name: /More Actions/});
            const total = await menus.count(); facts[`${who}: menus`] = total;
            for (let i = 0; i < total; i++) {
                await B.wf(C.path, S.id, {key});
                const open = async () => { await menus.nth(i).click(); await sleep(500); return (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); };
                const rowText = flat(await menus.nth(i).locator('xpath=ancestor::*[self::tr or self::li][1]').innerText().catch(() => ''), 90);
                const items = await open().catch((e) => [`FAILED ${flat(e.message, 100)}`]); await page.keyboard.press('Escape'); facts[`${who}: menu ${i}`] = {rowText, items};
                for (const it of items.filter((x) => /Email|Thank|Notify|Unassign|Cancel|Resend|Reinstate|Reminder|Remove/.test(x))) await step(`${who}: ${rowText.slice(0, 30)} › ${it}`, async () => {
                    await B.wf(C.path, S.id, {key}); await open(); await page.getByRole('menuitem', {name: it}).first().click(); const o = await read(`elsewhere-${who}-${i}-${it.replace(/\W+/g, '-')}`); return o;
                });
            }
            if (!ops) await step(`${who}: Add Reviewer`, async () => {
                await B.wf(C.path, S.id, {key}); await page.locator('[role="dialog"]:visible').first().getByRole('button', {name: 'Add Reviewer', exact: true}).or(page.getByRole('link', {name: 'Add Reviewer', exact: true})).first().click(); await sleep(1500); await idle(page);
                const sel = B.top().locator('.listPanel__item').filter({hasText: 'Spare'}).locator('button').filter({hasText: /Select Reviewer/}).first(); await sel.click(); await sleep(2500); return read(`elsewhere-${who}-add-reviewer`);
            });
            if (!ops) for (const b of ['Read Review', 'Thank Reviewer', 'Send Reminder']) await step(`${who}: ${b}`, async () => { await B.wf(C.path, S.id, {key}); const x = page.locator('[role="dialog"]:visible').first().getByRole('button', {name: b, exact: true}).or(page.locator('[role="dialog"]:visible').first().getByRole('link', {name: b, exact: true})).first(); if (!(await x.count())) return 'not offered'; await x.click(); return read(`elsewhere-${who}-${b.replace(/ /g, '-')}`); });
        }
    };

    // ================================================================================ list (Rule 11, 11a, 11b)
    parts.list = async () => {
        const PL = [['PL guide', 'Other'], ['PL flyer', 'Marketing'], ['PL form', 'Permissions'], ['PL report', 'Reports'], ...(omp ? [['PL contract', 'Contracts']] : [])];
        const C = await make(tag('u39k3l'), ['mg', 'ed', 'se', 'au'], {libraryFiles: lib(...PL)});
        const S = await C.sub('listed', {libraryFiles: lib(['Zeta report', 'Reports'], ['Author contract', 'Permissions'], ['Mid notes', 'Other'], ['Beta flyer', 'Marketing'])});
        const O = await C.sub('other', {libraryFiles: lib(['Other submission file', 'Other'])}); const N = await C.sub('nothing');
        const E = await make(tag('u39k3n'), ['mg', 'au']); const EN = await E.sub('empty', {who: []});
        B = await browser(fleet); const T = B.T(C.path); const label = 'Decline Submission';
        const read = async (id, name) => { await B.decide(C.path, id, label, name || 'list-x'); await B.openAttach(); return B.libraryFiles(name); };
        for (const who of [boss, 'se']) { await B.as(C.u(who), C.path); await step(`${who}: as seeded`, () => read(S.id, `list-${who}-seeded`)); }
        await loc(B.page, '"Library Files": a row', B.item('Author contract')); await loc(B.page, '"Library Files": a row\'s "Download"', B.item('Author contract').getByRole('link', {name: 'Download'}));
        for (const who of [boss, 'se']) await step(`${who}: Download`, async () => { await B.as(C.u(who), C.path); await read(S.id); const o = {}; for (const f of ['Author contract', 'PL guide']) o[f] = await B.press(B.item(f).getByRole('link', {name: 'Download'})); o.stillOpen = (await windows(B.page)).pop().name; return o; });
        await step('tick and untick', async () => { const foot = async () => B.top().getByRole('button', {name: 'Attach Selected', exact: true}).isDisabled(); const b = B.item('Author contract').locator('input[type=checkbox]'); const o = {none: await foot()}; await b.check({force: true}); o.one = await foot(); await b.uncheck({force: true}); o.again = await foot(); return o; });
        await B.as(C.u(boss), C.path);
        await step(`${boss}: no Library file`, () => read(N.id, 'list-no-library-file')); await step(`${boss}: the other submission`, () => read(O.id, 'list-other'));
        // Rule 11b: each file of the Submission Library renamed in turn, the list read after each.
        const order = [B.namesOnly((facts[`${boss}: as seeded`] || {}))];
        const again = async (what) => { const l = await read(S.id); const names = B.namesOnly(l); order.push({what, names}); return names; };
        for (const [i, from] of ['Zeta report', 'Beta flyer', 'Author contract', 'Mid notes', 'Zeta report v2', 'Author contract v2'].entries()) await step(`renamed ${i + 1}: ${from}`, async () => { await B.openSub(C.path, S.id); const to = / v2$/.test(from) ? from.replace(' v2', ' v3') : `${from} v2`; const r = await B.edit(SUB, from, to); return {to, ...r, grid: (await B.rows(SUB)).rows, list: await again(`renamed ${from}`)}; });
        await step('type changed alone', async () => { await B.openSub(C.path, S.id); await B.edit(SUB, 'Beta flyer v2', null, {type: 'Reports'}); return again('Beta flyer v2: type to Reports'); });
        await step('"OK" with nothing changed', async () => { await B.openSub(C.path, S.id); await B.edit(SUB, 'Mid notes v2', null); return again('Mid notes v2: OK, nothing changed'); });
        await step('one added', async () => { await B.openSub(C.path, S.id); await B.add(SUB, 'Added later', 'Marketing'); return again('Added later: added'); });
        await step('one deleted, one added', async () => { await B.openSub(C.path, S.id); await B.del(SUB, 'Added later'); await B.add(SUB, 'Added last', 'Other'); return again('Added later deleted, Added last added'); });
        // The Publisher Library's part, on the Settings tab as the manager.
        await B.as(C.u('mg'), C.path);
        for (const from of ['PL guide', 'PL form', 'PL flyer']) await step(`tab, renamed ${from}`, async () => { await B.openTab(C.path); const r = await B.edit(PUB, from, `${from} v2`); return {...r, list: await again(`renamed ${from}`)}; });
        await step('tab, replaced', async () => { await B.openTab(C.path); await B.edit(PUB, 'PL report', null, {file: pdf}); return again('PL report: file replaced'); });
        await step('the end', () => read(S.id, 'list-end'));
        facts.order = order; save();
        await step('empty journal', async () => { await B.as(E.u('mg'), E.path); await B.decide(E.path, EN.id, label, 'list-x'); const s = await B.openAttach('list-empty-attach'); return {sources: s, list: await B.libraryFiles('list-empty-library')}; });
        void T;
    };

    // ================================================================================ lang (Rule 11a)
    parts.lang = async () => {
        const both = (en, fr) => ({en, fr_CA: fr});
        const C = await make(tag('u39k3f'), ['mg', 'ed', 'se', 'au'], {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, libraryFiles: [{name: both('Guide English', 'Guide francais'), type: 'Other'}, {name: 'English only guide', type: 'Marketing'}]});
        const S = await C.sub('languages', {libraryFiles: [{name: both('Contract English', 'Contrat francais'), type: 'Permissions'}, {name: 'English only contract', type: 'Reports'}]});
        B = await browser(fleet); await B.as(C.u(boss), C.path);
        for (const l of ['en', 'fr_CA']) await step(l, async () => {
            await B.page.goto(fleet.url(`/index.php/${C.path}/${l}/decision/record/${S.id}?decision=8`)); await B.T(C.path).settle();
            await B.step().locator('.tox-tbtn').filter({hasText: /Attach|Joindre/i}).first().click(); await sleep(900); await idle(B.page); const w = await B.snap(`lang-${l}-attach`);
            await B.top().locator('.fileAttacher button, button').filter({hasText: /Library|biblioth/i}).first().click(); await sleep(1200); await idle(B.page); await B.snap(`lang-${l}-library`);
            return {attach: flat((w.text.dialog || '').replace(/^[\s\S]*?(Close|Fermer)/, ''), 700), rows: (await B.top().locator('.selectSubmissionFileListItem').allInnerTexts()).map((x) => flat(x))};
        });
    };

    // ================================================================================ mail (Side effects)
    parts.mail = async () => {
        const C = await make(tag('u39k3m'), ['mg', 'ed', 'se', 'au', 'co', 'rv'], {libraryFiles: lib(['Journal guide', 'Other'])});
        const L = () => ({libraryFiles: lib(['Author contract', 'Permissions'], ['Doomed file', 'Reports'])});
        const S1 = await C.sub('sent', {who: ['se', 'co'], ...L()}); const S2 = await C.sub('doomed', {who: ['se'], ...L()});
        const S3 = ops ? null : await C.sub('reviewed', {who: ['se'], ...L(), decisions: [EXT], reviewRounds: [{reviewers: [done(C.u('rv'))]}]});
        B = await browser(fleet); const page = B.page;
        const box = async (to, title) => { const m = await fleet.mail.find({to, contains: title, timeoutMs: 20000}).catch((e) => ({none: flat(e.message, 120)})); if (!m.ID) return m; const f = await fleet.mail.fullMessage(m.ID); return {subject: f.Subject, to: (f.To || []).map((x) => x.Address.replace(C.t, '')), cc: (f.Cc || []).map((x) => x.Address.replace(C.t, '')), files: (f.Attachments || []).map((a) => `${a.FileName} ${a.ContentType} ${a.Size}`), namesTheLibraryName: /Author contract|Journal guide/.test(`${f.Text}${f.HTML}`)}; };
        await step('sent', async () => {
            await B.as(C.u(boss), C.path); await B.decide(C.path, S1.id, 'Decline Submission', 'mail-sent'); const o = {};
            await B.openAttach(); await B.libraryFiles(); o.chips = await B.attach(['Author contract', 'Journal guide']); await B.snap('mail-chips');
            await B.step().getByRole('button', {name: /Add CC/}).first().click(); await B.step().locator('input[id$="-cc"], input[name$="cc"]').first().fill(`${C.t}copy@mail.test`);
            o.to = (await B.step().locator('.pkpAutosuggest__selection:visible').allInnerTexts()).map((x) => flat(x, 60));
            o.recorded = await B.T(C.path).record('mail-sent', {leave: null}); o.recorded = flat((o.recorded.window || {}).text, 220);
            o.author = await box(C.mail('au'), S1.title); o.coauthor = await box(C.mail('co'), S1.title); return o;
        });
        await step('the libraries afterwards', async () => { await B.openSub(C.path, S1.id); const o = {sub: (await B.rows(SUB)).rows}; await B.openVdl(); o.vdl = (await B.rows(PUB)).rows; return o; });
        if (S3) await step('reviewers page', async () => {
            await B.as(C.u('se'), C.path); await B.decide(C.path, S3.id, 'Decline Submission', 'mail-reviewers', `workflow_3_${S3.rounds[0]}`); const o = {};
            await page.getByRole('button', {name: 'Continue', exact: true}).first().click(); await sleep(500); await B.T(C.path).settle(); o.page = flat(await B.step().locator('h2').first().innerText());
            await B.openAttach(); await B.libraryFiles(); o.chips = await B.attach(['Author contract']); await B.snap('mail-reviewers-chips');
            o.recorded = flat(((await B.T(C.path).record('mail-reviewers', {leave: null, walk: true})).window || {}).text, 220); o.reviewer = await box(C.mail('rv'), S3.title); o.author = await box(C.mail('au'), S3.title); return o;
        });
        await step('deleted before "Record Decision"', async () => {
            await B.as(C.u(boss), C.path); await B.decide(C.path, S2.id, 'Decline Submission', 'mail-doomed'); const o = {};
            await B.openAttach(); await B.libraryFiles(); o.chips = await B.attach(['Doomed file']);
            const X = await browser(fleet); await X.as(C.u('se'), C.path); await X.openSub(C.path, S2.id); o.deleted = await X.del(SUB, 'Doomed file'); o.left = (await X.rows(SUB)).rows; await X.close();
            const n = B.calls.length; await B.T(C.path).rec().click(); await sleep(3000); await idle(page); const s = await B.snap('mail-doomed-recorded'); o.calls = B.calls.slice(n);
            o.windows = (await windows(page)).map((w) => flat(w.text, 260)); o.notices = s.notices; o.page = flat(await page.locator('.decision__error, .pkpFieldError, [role=alert]').allInnerTexts().then((x) => x.join(' | ')), 500); o.chipsAfter = await B.chips();
            o.author = await box(C.mail('au'), S2.title); return o;
        });
    };

    // ================================================================================ recommend (v3, Rule 11c)
    parts.recommend = async () => {
        if (ops) { console.log('OPS has no recommendation'); return; }
        const C = await make(tag('u39k3r'), ['mg', 'ed', 'se', 'sr', 'ce', 'au', 'rv'], {libraryFiles: lib(['Journal guide', 'Other'])});
        const S = await C.sub('advice', {who: ['se', 'sr', 'ce'], libraryFiles: lib(['Review summary', 'Reports']), decisions: [EXT], reviewRounds: [{files: [{file: 'article.pdf'}], reviewers: [done(C.u('rv'))]}]});
        const key = `workflow_3_${S.rounds[0]}`; B = await browser(fleet); const page = B.page;
        await step('recommended', async () => {
            await B.as(C.u('sr'), C.path); await B.decide(C.path, S.id, 'Recommend Accept', 'recommend', key); const o = {h2: flat(await B.step().locator('h2').first().innerText().catch(() => null)), h1: flat(await page.locator('main h1').first().innerText())};
            await B.openAttach('recommend-attach'); o.library = await B.libraryFiles('recommend-library'); o.chips = await B.attach(['Review summary', 'Journal guide']); await B.snap('recommend-chips');
            o.recorded = flat(((await B.T(C.path).record('recommend', {leave: null})).window || {}).text, 220);
            const m = await fleet.mail.find({to: C.mail('se'), contains: S.title, timeoutMs: 20000}).catch(() => null); o.mail = m && (await fleet.mail.fullMessage(m.ID).then((f) => ({subject: f.Subject, files: f.Attachments.map((a) => a.FileName)}))); return o;
        });
        const SUBJECT = 'Editor Recommendation';
        const readTalk = async (who, name, mine) => {
            await B.as(C.u(who), C.path); await B.wf(C.path, S.id, {key, mine}); const o = {url: short(page.url()), list: await B.discussionRows()}; await B.snap(`${name}-stage`);
            const a = page.locator(TALKS).filter({visible: true}).first().locator('tr.gridRow').filter({hasText: SUBJECT}).first().locator('.gridCellContainer a').first();
            if (!(await a.count())) { o.offered = false; return o; }
            await a.click(); await sleep(1500); await idle(page); const s = await B.snap(`${name}-discussion`); const box = page.locator('#readQueryContainer:visible').last();
            if (!(await box.count())) { o.window = flat((await windows(page)).pop()?.text, 300); return o; }
            o.participants = (await box.locator('#participantsListPlaceholder li').allInnerTexts()).map((x) => flat(x)); const row = box.locator('tr.gridRow').first(); o.message = flat(await row.innerText(), 700); void s;
            const links = row.locator('td').first().locator('.gridCellContainer a').filter({hasText: /\.pdf\s*$/}); o.links = (await links.allInnerTexts()).map((x) => flat(x)); o.pressed = {};
            for (let i = 0; i < await links.count(); i++) { const t = flat(await links.nth(i).innerText()); o.pressed[t] = await B.press(links.nth(i)); await sleep(600); if (!o.pressed[t].stayed) break; }
            return o;
        };
        for (const [who, mine] of [['se', false], ['sr', false], ['mg', false], ['ed', false], ['admin', false], ['ce', false], ['au', true]]) await step(`${who} opens it`, () => readTalk(who, `recommend-${who}`, mine));
        await step('the libraries', async () => { await B.as(C.u('ed'), C.path); await B.openSub(C.path, S.id); const o = {sub: (await B.rows(SUB)).rows}; await B.snap('recommend-sub-library'); await B.openVdl(); o.vdl = (await B.rows(PUB)).rows; await B.decide(C.path, S.id, 'Decline Submission', 'recommend-x', key); await B.openAttach(); o.library = (await B.libraryFiles('recommend-library-after')).rows; return o; });
        await step('originals deleted', async () => { await B.as(C.u('ed'), C.path); await B.openSub(C.path, S.id); const o = {sub: await B.del(SUB, 'Review summary')}; await B.openVdl(); o.pub = await B.del(PUB, 'Journal guide'); o.vdl = (await B.rows(PUB)).rows; return o; });
        for (const who of ['se', 'mg']) await step(`${who} opens it, originals deleted`, () => readTalk(who, `recommend-${who}-after`, false));
        await step('the letter in the Activity Log', async () => B.activity(C.path, S.id, 'recommend-log'));
    };

    // ================================================================================ discussion (v4, Rule 11d)
    parts.discussion = async () => {
        const C = await make(tag('u39k3t'), ['mg', 'ed', 'se', 'ge', 'ce', 'au', 'rv'], {libraryFiles: lib(['Journal guide', 'Other'])});
        const who = ['se', 'ge', 'ce'].filter((k) => C.has(k)); const talk = (stage) => ({title: 'Seeded talk', creator: C.u('se'), participants: [C.u('se'), C.u('au')], ...(stage ? {stage} : {})});
        const S = {start: await C.sub('talking', {who, libraryFiles: lib(['Author contract', 'Permissions']), tasks: [talk()]})};
        if (!ops) S.copyediting = await C.sub('later', {who, libraryFiles: lib(['Later contract', 'Permissions']), decisions: ['skipExternalReview'], tasks: [talk('copyediting')]});
        if (!ops) S.review = await C.sub('round', {who: ['se', 'rv'].filter((k) => k !== 'rv'), libraryFiles: lib(['Round contract', 'Permissions']), decisions: [EXT], reviewRounds: [{files: [{file: 'article.pdf'}], reviewers: [done(C.u('rv'), 'accepted')]}], tasks: [talk('review')]});
        B = await browser(fleet); const page = B.page;
        const offers = async (form) => { const f = form.locator(NOTEFILES).first(); await f.waitFor({timeout: 30000}); await idle(page); return {heading: flat(await f.locator('.header h4').first().innerText().catch(() => null)), links: (await f.locator('.header a:visible').allInnerTexts()).map((x) => flat(x)), toolbar: (await form.locator('.tox-tbtn').evaluateAll((e) => e.map((x) => x.getAttribute('aria-label') || x.innerText.trim())))}; };
        const select = async (form, name) => {
            const link = form.locator(NOTEFILES).first().locator('.header a', {hasText: 'Select Files'}).filter({visible: true}).first(); if (!(await link.count())) return 'no "Select Files"';
            await link.click(); const w = page.locator('[role="dialog"]').filter({has: page.locator('form#manageQueryNoteFilesForm')}).last(); await w.waitFor({timeout: 30000}); await sleep(900); await idle(page);
            const rows = async () => (await w.locator('form#manageQueryNoteFilesForm tbody tr:visible').allInnerTexts()).map((x) => flat(x, 120)); const o = {narrow: await rows()};
            const box = w.locator('input[name="allStages"], #allStages').first(); if (await box.count()) { await box.check(); await sleep(1800); await idle(page); o.wide = await rows(); } await B.snap(name); o.libraryNames = /contract|Journal guide/i.test(await w.innerText());
            await w.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900); await idle(page); return o;
        };
        const drive = async (k, n) => {
            const mine = k === 'au'; const key = ops ? (mine ? 'publication_discussions' : 'workflow_5') : n === 'review' ? `workflow_3_${S.review.rounds[0]}` : n === 'copyediting' ? 'workflow_4' : 'workflow_1'; const base = `discussion-${k}-${n}`; const o = {};
            await B.as(C.u(k), C.path); await B.wf(C.path, S[n].id, {mine, key}); const list = page.locator(TALKS).filter({visible: true}).first(); await list.waitFor({timeout: 30000}).catch(() => {}); if (!(await list.count())) { await B.snap(`${base}-stage`); return 'no discussions list'; }
            o.list = await B.discussionRows(); await list.locator('.header a', {hasText: 'Add discussion'}).first().click(); const f = page.locator('form#queryForm:visible').last(); await f.waitFor({timeout: 45000}); await sleep(1200); await idle(page);
            o.add = await offers(f); await B.snap(`${base}-add`); o.addSelect = await select(f, `${base}-add-select`); await f.getByRole('link', {name: 'Cancel', exact: true}).last().click().catch(() => {}); await sleep(900);
            await B.wf(C.path, S[n].id, {mine, key}); const a = page.locator(TALKS).filter({visible: true}).first().locator('tr.gridRow').filter({hasText: 'Seeded talk'}).first().locator('.gridCellContainer a').first(); if (!(await a.count())) { o.reply = 'the seeded discussion is not listed'; return o; }
            await a.click(); const q = page.locator('#readQueryContainer:visible').last(); await q.waitFor({timeout: 30000}).catch(() => {}); await sleep(1200); await idle(page); if (!(await q.count())) { o.reply = flat((await windows(page)).pop()?.text, 200); return o; }
            await q.getByRole('link', {name: 'Add Message', exact: true}).click(); const r = page.locator('form#noteForm:visible').last(); await r.waitFor({timeout: 45000}); await sleep(1200); await idle(page); o.reply = await offers(r); await B.snap(`${base}-reply`); o.replySelect = await select(r, `${base}-reply-select`); return o;
        };
        for (const n of Object.keys(S)) for (const k of [boss, ...(n === 'start' && !ops ? ['mg'] : []), 'se', ...(n === 'review' ? [] : ['ge', 'ce', 'au'])].filter((x) => C.has(x))) await step(`${k} ${n}`, () => drive(k, n));
        if (S.review) await step('reviewer, step 3', async () => {
            const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js'); await B.as(C.u('rv'), C.path); const w = new ReviewWizardPage(page, C.path); await page.goto(fleet.url(`/index.php/${C.path}/en/reviewer/submission/${S.review.id}`)); await w.accept(); await w.continueToStep3(); await sleep(2500); await idle(page); const s = await B.snap('discussion-reviewer-step3');
            const o = {library: await page.getByText('Library').count(), libraryNames: /contract|Journal guide/i.test(s.text.main || '')}; const add = page.getByRole('link', {name: 'Add discussion', exact: true}).first(); if (!(await add.count())) return o; await add.click(); const f = page.locator('form#queryForm:visible').last(); await f.waitFor({timeout: 45000}); await sleep(1200); o.add = await offers(f); o.addSelect = await select(f, 'discussion-reviewer-select').catch((e) => flat(e.message, 200)); return o;
        });
    };

    // ================================================================================ log (Rule 12)
    parts.log = async () => {
        const C = await make(tag('u39k3g'), ['mg', 'ed', 'se', 'ce', 'au', 'co'], {libraryFiles: lib(['Journal guide', 'Other'], ['Old guide', 'Reports'])});
        const S = await C.sub('logged', {who: ['se', 'ce', 'co'], libraryFiles: lib(['Author contract', 'Permissions'], ['Old notes', 'Other'], ['Old draft', 'Reports']), ...(ops ? {} : {decisions: ['skipExternalReview']})});
        const people = ['mg', 'ed', 'se', 'ce', 'au', 'co'].filter((k) => C.has(k)); B = await browser(fleet); const page = B.page;
        const count = async () => { const o = {}; for (const k of people) o[k] = {mails: await fleet.mail.count({to: C.mail(k)}).catch((e) => flat(e.message, 80)), notifications: sql(fleet, `select count(*) from notifications where user_id=(select user_id from users where username='${C.u(k)}') and level<>1`).trim()}; o.eventLog = sql(fleet, `select count(*) from event_log where assoc_id=${S.id} and assoc_type=1048585`).trim(); o.emailLog = sql(fleet, `select count(*) from email_log where assoc_id=${S.id}`).trim(); return o; };
        const tasks = async () => { const o = {}; for (const k of ['se', 'au', 'mg']) { await B.as(C.u(k), C.path); await page.goto(fleet.url(`/index.php/${C.path}/en/dashboard/${k === 'au' ? 'mySubmissions' : 'editorial'}`)); await idle(page); o[k] = flat(await page.getByRole('button', {name: /^Tasks/}).first().innerText().catch(() => null)); } return o; };
        await step('before', async () => { const o = {tasks: await tasks()}; await B.as(C.u(boss), C.path); o.log = await B.activity(C.path, S.id, 'log-before'); o.count = await count(); return o; });
        const change = async (k, mine) => {
            await B.as(C.u(k), C.path); await B.openSub(C.path, S.id, {mine}); await screen(page); const o = {}; const n = async (what, r) => { o[what] = {...r, notices: (await screen(page)).notices}; };
            await n('added', await B.add(SUB, `${k} doc`, 'Marketing')); await n('edited', await B.edit(SUB, `${k} doc`, `${k} doc v2`, {type: 'Reports'})); await n('added again', await B.add(SUB, `${k} short-lived`, 'Other')); await n('deleted', await B.del(SUB, `${k} short-lived`));
            if (k === 'au') { await n('other person\'s edited', await B.edit(SUB, 'Author contract', 'Author contract v2')); await n('other person\'s deleted', await B.del(SUB, 'Old notes')); }
            o.list = (await B.rows(SUB)).rows; return o;
        };
        for (const [k, mine] of [[boss, false], ['se', false], ['ce', false], ['au', true]].filter(([x]) => C.has(x))) await step(`${k} changes the Submission Library`, () => change(k, mine));
        await step('the Publisher Library changed', async () => { await B.as(C.u('mg'), C.path); await B.openTab(C.path); await screen(page); const o = {}; for (const [w, f] of [['added', () => B.add(PUB, 'mg guide', 'Other')], ['edited', () => B.edit(PUB, 'Journal guide', 'Journal guide v2')], ['deleted', () => B.del(PUB, 'Old guide')]]) o[w] = {...(await f()), notices: (await screen(page)).notices}; o.list = (await B.rows(PUB)).rows; return o; });
        await sleep(4000);
        await step('after', async () => { const o = {tasks: await tasks()}; await B.as(C.u(boss), C.path); o.log = await B.activity(C.path, S.id, 'log-after'); o.count = await count(); return o; });
        await step('control: a decision recorded', async () => { const label = ops ? 'Decline Submission' : 'Send To Production'; await B.decide(C.path, S.id, label, 'log-control'); const o = {recorded: flat(((await B.T(C.path).record('log-control', {leave: null})).window || {}).text, 160)}; o.log = await B.activity(C.path, S.id, 'log-control-log'); await fleet.mail.find({to: C.mail('au'), contains: S.title, timeoutMs: 20000}).catch(() => {}); o.count = await count(); return o; });
    };

    // ================================================================================ neighbours (Purpose, Cross-feature)
    parts.neighbours = async () => {
        const C = await make(tag('u39k3x'), ['mg', 'ed', 'se', 'su', 'ge', 'ce', 'au', 'rv', 'rd'], {libraryFiles: lib(['PLguide', 'Other'], ['PLform', 'Permissions'])});
        const L = {libraryFiles: lib(['SLcontract', 'Permissions'], ['SLnotes', 'Other'])}; const S = {start: await C.sub('begun', {who: ['se'], ...L, ...(ops ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {})})};
        if (!ops) { S.review = await C.sub('round', {who: ['se'], ...L, decisions: [EXT], reviewRounds: [{files: [{file: 'article.pdf'}], reviewers: [done(C.u('rv'), 'invited')]}]}); S.late = await C.sub('late', {who: ['se', 'ce', 'ge'], ...L, files: [{file: 'article.pdf'}, {file: 'notes.md', list: 'productionReady'}], decisions: ['skipExternalReview', 'sendToProduction']}); }
        B = await browser(fleet); const page = B.page; const names = (t) => ['PLguide', 'PLform', 'SLcontract', 'SLnotes'].filter((n) => (t || '').includes(n));
        await step('the Settings tab', async () => { await B.as(C.u('mg'), C.path); await B.openTab(C.path); await B.snap('neighbours-tab'); return {url: short(page.url()), h1: flat(await page.locator('main h1').first().innerText()), tabs: (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x)), list: await B.rows(PUB)}; });
        const views = ops ? [['start', 'workflow_5'], ['start', 'publication_galleys']] : [['start', 'workflow_1'], ['review', `workflow_3_${S.review.rounds[0]}`], ['late', 'workflow_1'], ['late', 'workflow_4'], ['late', 'workflow_5'], ['late', 'publication_galleys']];
        const mineViews = ops ? [['start', 'publication_discussions'], ['start', 'publication_galleys']] : [['start', 'workflow_1'], ['review', `workflow_3_${S.review.rounds[0]}`], ['late', 'workflow_5']];
        for (const [k, vs, mine] of [[boss, views, false], ['se', views, false], ['au', mineViews, true]]) { await step(`${k}: stage lists`, async () => { await B.as(C.u(k), C.path); const o = {}; for (const [n, key] of vs) { await B.wf(C.path, S[n].id, {key, mine}); await sleep(900); await idle(page); const s = await B.snap(`neighbours-${k}-${n}-${key.replace(/_\d+$/, (m) => (/_3_/.test(key) ? '' : m))}`); o[`${n} ${key}`] = {libraryNames: names(s.text.dialog), files: (s.text.dialog || '').match(/article\.pdf|notes\.md|preprint\.pdf|\bPDF\b/g) || [], header: await B.header()}; } return o; }); }
        if (!ops) await step('"Upload/Select Files" windows', async () => { await B.as(C.u(boss), C.path); const o = {}; for (const [n, key] of [['review', `workflow_3_${S.review.rounds[0]}`], ['late', 'workflow_4']]) { await B.wf(C.path, S[n].id, {key}); const bs = page.getByRole('button', {name: 'Upload/Select Files', exact: true}); for (let i = 0; i < await bs.count(); i++) { await bs.nth(i).click(); await sleep(1500); await idle(page); const all = B.top().locator('input[name="allStages"]').first(); if (await all.count()) { await all.check().catch(() => {}); await sleep(1800); await idle(page); } const s = await B.snap(`neighbours-select-${n}-${i}`); o[`${n} ${i}`] = {libraryNames: names(s.text.dialog), text: flat((s.text.dialog || '').replace(/^[\s\S]*?Close/, ''), 300)}; await B.closeTop(); await B.wf(C.path, S[n].id, {key}); } } return o; });
        if (!ops) await step('the no-access box', async () => { await B.as(C.u('ce'), C.path); await B.wf(C.path, S.late.id, {key: 'workflow_5'}); const s = await B.snap('neighbours-ce-production'); const o = {header: await B.header(), box: /You don't currently have access to that stage of the workflow\./.test(s.text.dialog)}; await B.lib().click(); await B.loaded(SUB); o.library = (await B.rows(SUB)).rows; return o; });
        const {ParticipantsPanel, AssignParticipantWindow} = require('../../../pages/StageParticipantsPages.js'); void ParticipantsPanel;
        const visit = async (k, id, name) => { await B.as(C.u(k), C.path); await B.wf(C.path, id); const s = await B.snap(name); const o = {library: await B.lib().count(), text: flat(s.text.dialog || s.text.main, 160)}; if (o.library) { await B.lib().click(); await B.loaded(SUB); o.list = await B.rows(SUB); o.added = await B.add(SUB, `${k} doc`, 'Other'); await B.openVdl(); o.vdl = await B.rows(PUB); } return o; };
        await step('assignment on screen', async () => {
            const o = {before: await visit('su', S.start.id, 'neighbours-su-before')}; await B.as(C.u('mg'), C.path); await B.wf(C.path, S.start.id, {key: ops ? 'workflow_5' : 'workflow_1'});
            await page.locator('[role="dialog"]:visible').first().getByRole('button', {name: 'Assign', exact: true}).first().click(); const w = new AssignParticipantWindow(page); await w.expectOpen(); await w.chooseRole(ojs ? 'Section editor' : omp ? 'Series editor' : 'Moderator'); await w.search('Unassigned'); await w.choosePerson('Sue Unassigned'); await sleep(500); await B.snap('neighbours-assign'); await w.ok(); await idle(page);
            o.after = await visit('su', S.start.id, 'neighbours-su-after'); return o;
        });
        for (const k of ['ge', 'ce'].filter((x) => C.has(x))) await step(`${k}: not assigned, assigned`, async () => ({not: await visit(k, S.start.id, `neighbours-${k}-not`), assigned: await visit(k, S.late.id, `neighbours-${k}-assigned`)}));
        await step('Reader', async () => { await B.as(C.u('rd'), C.path); await B.wf(C.path, S.start.id); const s = await B.snap('neighbours-rd'); return {url: short(page.url()), text: flat(s.text.main, 200), library: await B.lib().count()}; });
        if (!ops) await step('reviewer', async () => { const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js'); await B.as(C.u('rv'), C.path); await B.wf(C.path, S.review.id); const o = {workflow: short(page.url())}; const w = new ReviewWizardPage(page, C.path); await page.goto(fleet.url(`/index.php/${C.path}/en/reviewer/submission/${S.review.id}`)); await w.accept(); await w.continueToStep3(); await sleep(2500); await idle(page); const s = await B.snap('neighbours-reviewer-step3'); o.libraryNames = names(s.text.main); o.files = /article\.pdf/.test(s.text.main); return o; });
        await step('a public file', async () => { await B.as(C.u('mg'), C.path); await B.openTab(C.path); await B.strip(PUB, 'PLguide', 'Edit'); await B.form().waitFor(); await idle(page); const a = flat(await B.form().locator('blockquote').innerText()); await B.form().locator('input[type=checkbox]').first().check(); const o = {address: short(a), closed: await B.sendForm()}; const X = await browser(fleet); const r = X.page.waitForResponse((x) => /downloadPublic/.test(x.url()), {timeout: 20000}).catch(() => null); await X.page.goto(a).catch(() => {}); const z = await r; o.signedOut = z && `${z.status()} ${z.headers()['content-type']} ${z.headers()['content-disposition']}`; const r2 = await X.page.goto(a.replace(/\d+$/, String(C.library.find((f) => f.name === 'PLform').id))).catch(() => null); o.unticked = r2 && flat(await X.page.locator('body').innerText(), 60); await X.close(); return o; });
    };

    // ================================================================================ strict (v6, Rule 5a, A5)
    parts.strict = async () => {
        const MODES = [['on', 'On'], ['off', 'Off'], ['absent', null]]; const state = outFile('state-strict.json');
        if (STEP !== 'drive') {
            const C = await make(tag('u39k3s'), ['mg', 'ed', 'se', 'au', 'rv'], {libraryFiles: lib(...MODES.flatMap(([m]) => [[`${m} tab`, 'Other'], [`${m} vdl`, 'Reports']]), ['Journal guide', 'Marketing'])});
            const S = await C.sub('strict', {who: ['se'], libraryFiles: lib(...MODES.flatMap(([m]) => [[`${m} boss`, 'Permissions'], [`${m} author`, 'Permissions']]), ['Kept file', 'Reports']), ...(ops ? {} : {decisions: [EXT], reviewRounds: [{files: [{file: 'article.pdf'}], reviewers: [done(C.u('rv'), 'invited')]}]})});
            fs.writeFileSync(state, JSON.stringify({t: C.t, path: C.path, S})); facts.seed = {t: C.t, id: S.id}; save(); if (STEP === 'seed') return;
        }
        const {t, path: ctx, S} = JSON.parse(fs.readFileSync(state, 'utf8')); const u = (k) => `${t}${k}`;
        const own = await ownServer(fleet, {config: [['general', 'strict', 'On']]});
        try {
            const line = (v) => { const x = fs.readFileSync(own.app.configFile, 'utf8').split('\n').filter((l) => !/^\s*strict\s*=/.test(l)); if (v) x.splice(x.findIndex((l) => l.trim() === '[general]') + 1, 0, `strict = ${v}`); fs.writeFileSync(own.app.configFile, x.join('\n')); return x.filter((l) => /^\s*strict\s*=/.test(l)); };
            facts['the fleet\'s own line'] = fs.readFileSync(fleet.configFile, 'utf8').split('\n').filter((l) => /strict/.test(l));
            for (const [m, v] of MODES) {
                facts[`${m}: the file's line`] = line(v); await sleep(500); B = await browser(own.app); const page = B.page; const log = serverLog(own.app);
                // "Delete" › "OK" watched for twelve seconds: the question, its buttons, notices, the row; then the ways out.
                const watched = async (sel, name, snapName) => {
                    const n = B.calls.length, from = log.mark(), d = B.dialogs.length; await screen(page); await B.strip(sel, name, 'Delete'); await B.question().waitFor({timeout: 15000}); await sleep(300); const o = {question: flat(await B.question().innerText())};
                    await B.question().getByRole('button', {name: 'OK', exact: true}).click(); o.closed = await page.waitForFunction((q) => ![...document.querySelectorAll('[role=dialog],[role=alertdialog]')].some((x) => x.getClientRects().length && x.innerText.includes(q)), DELETE_Q, {timeout: 12000}).then(() => true).catch(() => false);
                    await idle(page).catch(() => {}); await sleep(900); const s = await B.snap(snapName); o.notices = s.notices; o.browserDialogs = B.dialogs.slice(d); o.calls = B.calls.slice(n); o.server = log.since(from).map((l) => flat(l, 230)).slice(0, 2);
                    if (!o.closed) { o.buttons = await B.question().locator('button').evaluateAll((e) => e.map((b) => `${(b.innerText || b.getAttribute('aria-label') || '').trim()}${b.disabled ? ' (greyed)' : ''}`)); const open = async () => B.question().isVisible().catch(() => false); await page.keyboard.press('Escape'); await sleep(900); o.afterEscape = await open() ? 'open' : 'closed'; if (await open()) { const x = B.question().getByRole('button', {name: 'Close', exact: true}).first(); if (await x.count()) { await x.click().catch(() => {}); await sleep(900); } o.afterClose = await open() ? 'open' : 'closed'; } if (!(await open())) { o.underneath = (await windows(page)).pop()?.name; await B.snap(`${snapName}-left`); } }
                    o.listed = (await B.rows(sel).catch(() => ({rows: []}))).rows.some((r) => r.replace('▸', '') === name); return o;
                };
                await step(`${m}: ${boss}, Submission Library`, async () => {
                    await B.as(u(boss), ctx); await B.openSub(ctx, S.id); await B.snap(`strict-${m}-sub-list`); const o = {list: await B.rows(SUB), ids: await page.locator(SUB).filter({visible: true}).last().locator('tbody').evaluateAll((e) => e.map((b) => b.className).slice(0, 12))};
                    o.added = await B.add(SUB, `${m} added`, 'Marketing'); o.edited = await B.edit(SUB, `${m} added`, `${m} renamed`, {type: 'Other'}); o.afterEdit = (await B.rows(SUB)).rows; o.download = await B.press(B.row(SUB, 'Kept file').locator('a.pkp_linkaction_downloadFile')); await sleep(800);
                    o.delete = await watched(SUB, `${m} boss`, `strict-${m}-sub-delete`); return o;
                });
                await step(`${m}: ${boss}, after a reload`, async () => { await B.openSub(ctx, S.id); const o = {rows: (await B.rows(SUB)).rows}; const r = B.row(SUB, `${m} boss`); if (await r.count()) o.download = await B.press(r.locator('a.pkp_linkaction_downloadFile')); return o; });
                await step(`${m}: Author`, async () => { await B.as(u('au'), ctx); await B.openSub(ctx, S.id, {mine: true}); const o = {delete: await watched(SUB, `${m} author`, `strict-${m}-author-delete`)}; await B.openSub(ctx, S.id, {mine: true}); o.reloaded = (await B.rows(SUB)).rows; return o; });
                await step(`${m}: View Document Library`, async () => { await B.as(u('mg'), ctx); await B.openSub(ctx, S.id); await B.openVdl(); await B.snap(`strict-${m}-vdl`); const o = {list: await B.rows(PUB)}; o.delete = await watched(PUB, `${m} vdl`, `strict-${m}-vdl-delete`); return o; });
                await step(`${m}: the Settings tab`, async () => { await B.openTab(ctx); await B.snap(`strict-${m}-tab`); const o = {list: await B.rows(PUB)}; o.added = await B.add(PUB, `${m} pl added`, 'Permissions'); o.edited = await B.edit(PUB, `${m} pl added`, `${m} pl renamed`); o.download = await B.press(B.row(PUB, 'Journal guide').locator('a.pkp_linkaction_downloadFile')); await sleep(800); o.delete = await watched(PUB, `${m} tab`, `strict-${m}-tab-delete`); await B.openTab(ctx); o.reloaded = (await B.rows(PUB)).rows; return o; });
                await step(`${m}: "Library Files"`, async () => { await B.as(u(boss), ctx); await B.decide(ctx, S.id, 'Decline Submission', `strict-${m}-composer`, ops ? undefined : `workflow_3_${S.rounds[0]}`); await B.openAttach(); return (await B.libraryFiles(`strict-${m}-library-files`)).rows; });
                await step(`${m}: a screen that names the setting`, async () => {
                    await B.as('admin', ctx); const o = {};
                    for (const [n, at] of [['System Information', 'index/en/admin/systemInfo'], ['Site Settings', 'index/en/admin/settings'], ['Administration', 'index/en/admin']]) {
                        await page.goto(own.app.url(`/index.php/${at}`)); await idle(page); await B.snap(`strict-${m}-${n.replace(/ /g, '-')}`);
                        o[n] = await page.evaluate(() => ({h1: ((document.querySelector('h1') || {}).innerText || '').trim(), headings: [...document.querySelectorAll('main h2, main h3')].map((e) => e.innerText.trim()).slice(0, 12), rows: [...document.querySelectorAll('tr')].filter((r) => /strict/i.test(r.innerText)).map((r) => ({text: r.innerText.replace(/\s+/g, ' ').trim(), under: ((r.closest('table') || {}).innerText || '').slice(0, 40).replace(/\s+/g, ' '), fields: r.querySelectorAll('input, select, button').length})), named: /strict/i.test(document.body.innerText)}));
                    }
                    return o;
                });
                if (!ops) await step(`${m}: the reviewer's step 3`, async () => {
                    const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js'); await B.as(u('rv'), ctx); const d = B.dialogs.length; const w = new ReviewWizardPage(page, ctx); await page.goto(own.app.url(`/index.php/${ctx}/en/reviewer/submission/${S.id}`)); await sleep(1500);
                    if (m === 'on') { await w.accept(); await w.continueToStep3().catch((e) => { facts['on: the step-3 wait'] = flat(e.message, 160); }); /* A17: the list never stops loading */ } else { await page.goto(own.app.url(`/index.php/${ctx}/en/reviewer/submission/${S.id}?step=3`)); await w.expectStep(3); } await sleep(9000); await idle(page).catch(() => {}); await B.snap(`strict-${m}-reviewer`);
                    return {grid: flat(await w.reviewerFilesGrid.innerText({timeout: 5000}).catch((e) => `unread: ${flat(e.message, 80)}`)), upload: await page.getByRole('link', {name: 'Upload File', exact: true}).count(), browserDialogs: B.dialogs.slice(d)};
                });
                await B.close(); B = null;
            }
        } finally { await own.close(); }
    };

    try { await parts[PART](); } finally { save(); if (B) await B.close(); note(`k3.js PART=${PART}${SPLIT === 'all' ? '' : ` SPLIT=${SPLIT}`}${STEP === 'all' ? '' : ` STEP=${STEP}`} run ${process.env.PROBE_RUN || '-'} done on ${fleet.name}`); }
});
