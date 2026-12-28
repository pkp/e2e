// U23 claim check on stable-3_5_0, chunk K2: the table, the pager, search in a view, the Filters panel
// (spec lines/stable-3_5_0/docs/specs/U23-submissions-dashboard.md: Actors row "Filter by Assigned To Editor",
// Fields, Rules 5, 6, 8; register A10, A15, A16, A18, A19, A22, A23, OMP1, retired A5, A11; notes f, g, i, v4 to v9).
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U23-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <ojs|omp|ops> \
//     lines/stable-3_5_0/shared/playwright/checks/U23-stable-3_5_0/K2/k2.js
//
// PROBE_RUN (s1, s2) names every record and the state file (k2-state). Every part seeds its own scratch contexts the
// first time a PROBE_RUN runs it and finds them in the state file afterwards; RESEED=1 seeds again. `search`, `names`,
// `issues` and `assigned` change what they seeded, so a second run of one of them needs a new PROBE_RUN or RESEED=1.
// PART= narrows to a comma list of (default all, in this order):
//   table    Rule 5: heading, columns, the Stage cell per state, the sort cycle on "ID" and "Days" with a phrase and a
//            reload, aria-sort, the empty view, the spinner; the author's and the reviewer's own columns
//   pager    Rule 5, A10: 31 rows and 30, the buttons, the address, reload; sort, filter, phrase and view from page 2
//   ties     A16: submissions of one submission date and time, Native XML imports of 70 and 240 (OJS, OMP) and dates set in the
//            database (all), every page walked; the Native XML tool's export list the same way
//   hear     A19: what the polite live region says and when, against the list's own request
//   search   Rule 6, v4, v5: words, common words, abstract and keywords before and after the jobs, numbers, clearing
//   names    Rule 6, A23: an author's name searched before and after the account is asked to review
//   fields   Actors row, Fields, OMP1, v7: the panel per role and per context, the people offered, the slider
//   cats     v8: seven categories, then eight
//   issues   v9 (OJS): what "Issues" offers whom, an issue applied
//   days     Fields "Days": 1, 5 and 180 against rows of known age
//   filters  Rule 8, v6: chips, two values, phrase beside filters, views switched, clearing, the ways out
//   assigned A22: "Assigned To Editor" on every view, the other filters there as the control
//   addr     A18: addresses with a phrase and a filter and no usable view
//   admin    Actors row, A9: a Site Administrator left with Section Editor, or Reader, alone
//   lists    A10: the pager under the other paged lists of the back office
// No other script or env is needed. No assertions: the reader judges. Facts: k2-facts-<run>-<app>.json, snapshots
// <part>-*-<run>-<app>.json.
'use strict';

const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql, cli, drainJobs} = require('../../../probe');

const T = 30_000;
const RUN = process.env.PROBE_RUN || 'r0';
const ALL = 'table,pager,ties,hear,search,names,fields,cats,issues,days,filters,assigned,addr,admin,lists';
const PARTS = (process.env.PART || ALL).split(',');
const on = (p) => PARTS.includes(p);
const T0 = Date.now();
const log = (...a) => console.log(`[k2 ${RUN} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const strip = (u) => (u || '').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '').replace(/csrfToken=[^&]+/, '');
const REPO = path.resolve(__dirname, '../../../../../../..');

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const review = !isOPS;
    const statePath = outFile('k2-state.json');
    const S = fs.existsSync(statePath) && process.env.RESEED !== '1' ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : {};
    const save = () => fs.writeFileSync(statePath, JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('k2-facts', {[k]: v}, {merge: true}); log(`[${app.name} ${k}]`, JSON.stringify(v).slice(0, 500)); };
    const cu = (ctx, p = '') => app.url(`/index.php/${ctx}/en${p}`);
    const dash = (ctx, q = '') => cu(ctx, `/dashboard/editorial${q}`);
    const ctxId = (ctx) => `(select ${app.contextTables.id} from ${app.contextTables.table} where path = '${ctx}')`;

    async function person(label) {
        const b = await launch(app);
        const P = {label, page: b.page, close: b.close, traffic: [], dialogs: [], ctx: null};
        P.page.setDefaultTimeout(20_000);
        P.page.on('dialog', (d) => { P.dialogs.push(`${d.type()}: ${flat(d.message(), 200)}`); d.accept().catch(() => {}); });
        P.page.context().on('response', (r) => {
            if (r.status() >= 400 || /\/api\/v1\//.test(r.url())) P.traffic.push({at: Date.now(), s: r.status(), t: `${r.request().method()} ${r.status()} ${strip(r.url()).replace(/^\/index\.php\/[^/]+\//, '').replace(/assignedWithRoles%5B%5D=/g, 'r=').slice(0, 260)}`});
        });
        P.since = (t0) => P.traffic.filter((x) => x.at >= t0 && /_submissions/.test(x.t) && !/viewsCount/.test(x.t)).map((x) => x.t.replace(/^.*?(\w+ \d+) .*_submissions/, '$1 _submissions'));
        P.bad = (t0 = 0) => P.traffic.filter((x) => x.at >= t0 && x.s >= 400).map((x) => x.t);
        P.as = async (user, ctx) => { await signIn(P.page, user, {contextPath: ctx}); await ready(P.page); };
        P.go = async (url) => { const r = await P.page.goto(url).catch((e) => ({err: flat(e.message, 200)})); await ready(P.page); return r && r.status ? r.status() : r && r.err; };
        P.snap = async (name, extra = {}, png = false) => {
            let s; try { s = await screen(P.page); } catch (e) { s = {url: P.page.url(), error: flat(e.message, 200)}; }
            record(name, Object.assign(s, extra));
            if (png) await shot(P.page, name).catch(() => {});
            return s;
        };
        return P;
    }
    async function ready(page) {
        await idle(page).catch(() => {});
        await page.locator('main h1').first().waitFor({timeout: 10_000}).catch(() => {});
        await idle(page).catch(() => {}); await sleep(300);
    }
    async function part(name, fn) {
        if (!on(name)) return;
        log(`== ${name}`);
        const O = {};
        const P = await person(name);
        try { await fn(O, P, P.page); } catch (e) {
            log(`[${name} FAILED]`, String(e.stack || e).split('\n').slice(0, 6).join(' | '));
            O.FAILED = flat(String(e.stack || e), 700);
            await P.snap(`zz-failed-${name}`, {}, true).catch(() => {});
        }
        O.bad = [...new Set(P.bad())]; O.dialogs = P.dialogs;
        await P.close().catch(() => {});
        fact(name, O);
    }
    async function step(O, key, fn) {
        try { O[key] = await fn(); } catch (e) { O[key] = {FAILED: flat(e.message, 400)}; log(`[step ${key} FAILED]`, flat(e.message, 300)); }
        return O[key];
    }
    const u = (t, k, roles, g, f) => ({username: `${t}${k}`, roles, givenName: g, familyName: f});
    const assistant = isOPS ? 'editorialBoardMember' : 'copyeditor';
    const toReview = {decisions: [isOMP ? 'skipInternalReview' : 'sendExternalReview']};
    const declined = {decisions: [isOPS ? 'decline' : 'initialDecline']};
    const oneSection = isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: 'ART'}]};
    /** A scratch context and a `sub()` that seeds into it; both kept in the state under `key`. */
    async function world(key, users, more = {}) {
        if (S[key] && S[key].ready) return S[key];
        const t = tag(`u23vk2${key.toLowerCase().slice(0, 3)}`);
        const W = S[key] = {t, path: t, subs: {}, errors: {}};
        const made = await app.api.createContext({tag: t, context: {name: `K2 ${key} ${t}`, acronym: 'K2', contactName: 'K2 Contact', contactEmail: `${t}c@mail.test`}, users: users(t), ...oneSection, ...more});
        W.issues = made.issues; W.path = made.path || t; save();
        return W;
    }
    async function sub(W, key, who, more = {}) {
        if (W.subs[key]) return W.subs[key];
        try { W.subs[key] = (await app.api.createSubmission({tag: `${W.t}${key.toLowerCase()}`.slice(0, 32), context: W.path, submitter: `${W.t}${who}`, title: `${key} paper`, abstract: 'Plain text.', ...more})).submissionId; }
        catch (e) { W.errors[key] = flat(e.message, 300); log(`[seed ${key} FAILED]`, W.errors[key]); }
        save(); return W.subs[key];
    }
    const seeded = (W) => { W.ready = true; save(); };

    // ------------------------------------------------------------------ readers
    async function readList(page) {
        await page.waitForFunction(() => ![...document.querySelectorAll('main table tbody tr')].some((tr) => /^\s*Loading/.test(tr.innerText)), null, {timeout: 15_000}).catch(() => {});
        return page.evaluate(() => {
            const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const main = document.querySelector('main') || document.body;
            const table = [...main.querySelectorAll('table')].find((x) => !x.closest('[role=dialog]'));
            const box = main.querySelector('input[type=search]');
            const nav = main.querySelector('nav.pkpPagination, nav[aria-label="View additional pages"]');
            const showing = (main.textContent.replace(/\s+/g, ' ').match(/Showing \d+ to \d+ of \d+/) || [null])[0];
            return {
                url: location.pathname.replace(/^.*\/dashboard/, '…') + location.search, h1: t((main.querySelector('h1') || {}).innerText),
                head: table ? [...table.querySelectorAll('thead th')].map((th) => `${t(th.textContent)}${th.querySelector('button') ? ' [button]' : ''}${th.hasAttribute('aria-sort') ? ` aria-sort=${th.getAttribute('aria-sort')}` : ''}`) : null,
                rows: table ? [...table.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((td) => t(td.innerText)).join(' | ')) : [],
                dots: table ? [...table.querySelectorAll('tbody tr')].map((tr) => { const e = tr.querySelector('[class*="bg-stage-"]'); return e ? (String(e.className).match(/bg-stage-[\w-]+/) || [''])[0] : null; }) : [],
                chips: [...main.querySelectorAll('.bg-selection-light')].filter((c) => !c.closest('table')).map((c) => t(c.textContent)),
                clearFilters: [...main.querySelectorAll('button')].filter((b) => t(b.innerText) === 'Clear Filters').length,
                box: box ? box.value : null, boxX: box ? [...box.closest('.pkpSearch').querySelectorAll('button')].map((b) => t(b.textContent)) : [], showing,
                pager: nav ? [...nav.querySelectorAll('button')].map((b) => `${t(b.innerText)}${b.getAttribute('aria-label') ? ` (${b.getAttribute('aria-label')})` : ''}${b.getAttribute('aria-current') === 'true' ? ' current' : ''}${b.disabled ? ' disabled' : ''}`) : null,
                text: table ? undefined : t(main.innerText).slice(0, 300),
            };
        });
    }
    const brief = (l) => ({h1: l.h1, url: l.url, rows: l.rows.map((r) => r.slice(0, 130)), chips: l.chips, box: l.box, ...(l.clearFilters ? {clearFilters: l.clearFilters} : {}), ...(l.showing ? {showing: l.showing} : {})});
    const tiny = (l) => `${l.h1} [${l.rows.map((r) => r.split(' | ').slice(0, 2).join(' ').replace(/^(\d+) .*— /, '$1 ')).slice(0, 12).join('; ')}]${l.chips.length ? ` chips: ${l.chips.join(', ')}` : ''}${l.box ? ` box: ${l.box}` : ''}`;
    async function settledList(page) { await idle(page).catch(() => {}); await sleep(700); await idle(page).catch(() => {}); return readList(page); }

    const viewLink = (page, name) => page.locator('#app-nav a[href*="dashboard/editorial"]').filter({has: page.getByText(name, {exact: true})}).last();
    async function openView(page, name) {
        const link = viewLink(page, name);
        if (!(await link.isVisible().catch(() => false))) { await page.locator('#app-nav a').filter({has: page.getByText('Editor Dashboard', {exact: true})}).first().click(); await sleep(400); }
        await link.click();
        return settledList(page);
    }
    const badge = async (page, name) => flat(await viewLink(page, name).textContent().catch(() => null));
    const viewNames = (page) => page.locator('#app-nav a[href*="dashboard/editorial"]').evaluateAll((els) => els.map((a) => a.textContent.replace(/\s+/g, ' ').trim().replace(/^\d+\s*/, '').replace(/\s*\d+$/, '')).filter((x) => x && x !== 'Editor Dashboard'));
    const box = (page) => page.locator('main').getByRole('searchbox', {name: /Search submissions, ID/}).first();
    /** The phrase typed key by key, no Enter. */
    async function type(page, phrase) {
        const b = box(page);
        await b.click(); await b.fill('');
        // an empty box is told by a key, as a person empties it
        await b.press('Backspace');
        if (phrase) await b.pressSequentially(String(phrase), {delay: 20});
        await sleep(400);
        return settledList(page);
    }
    const win = (page) => page.getByRole('dialog').filter({has: page.getByRole('button', {name: 'Apply Filters', exact: true})}).last();
    const readPanel = (page) => win(page).evaluate((d) => {
        const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
        const vis = (e) => e.getClientRects().length > 0;
        const s = d.querySelector('[role=slider]');
        const fields = [...d.querySelectorAll('.pkpFormField')].filter(vis).map((f) => {
            const boxes = [...f.querySelectorAll('input[type=checkbox]')];
            return {label: t((f.querySelector('legend, .pkpFormFieldLabel, label') || {}).innerText), kind: boxes.length ? 'boxes' : f.querySelector('input.pkpAutosuggest__input') ? 'typing box' : 'other',
                ...(boxes.length ? {options: boxes.map((b) => `${b.checked ? '[x]' : '[ ]'} ${t((b.closest('label') || b.parentElement).innerText)}`)} : {inBox: (f.querySelector('input') || {}).value, text: t(f.innerText).slice(0, 200)})};
        });
        const slider = s ? {label: t((document.getElementById(s.getAttribute('aria-labelledby')) || {}).innerText), min: s.getAttribute('aria-valuemin'), max: s.getAttribute('aria-valuemax'), now: s.getAttribute('aria-valuenow'), valuetext: s.getAttribute('aria-valuetext'),
            box: t(s.closest('.max-w-lg').querySelector('.border-form-fields').innerText), boxTag: s.closest('.max-w-lg').querySelector('.border-form-fields').tagName, inputs: s.closest('.max-w-lg').querySelectorAll('input').length} : null;
        return {title: t((d.querySelector('h1, h2') || {}).innerText), fields, slider, buttons: [...d.querySelectorAll('button')].filter(vis).map((b) => t(b.innerText || b.getAttribute('aria-label') || b.textContent)), labels: fields.map((f) => f.label).concat(slider ? [slider.label] : [])};
    });
    async function openFilters(page) {
        await page.locator('main').first().getByRole('button', {name: 'Filters', exact: true}).first().click();
        await win(page).getByRole('button', {name: 'Apply Filters', exact: true}).waitFor({timeout: T});
        await idle(page).catch(() => {}); await sleep(500);
        return readPanel(page);
    }
    const gone = async (page) => { await win(page).waitFor({state: 'detached', timeout: 10_000}).catch(() => {}); await sleep(800); };
    async function closeFilters(page) { await win(page).getByRole('button', {name: 'Close', exact: true}).first().click(); await gone(page); return settledList(page); }
    async function apply(page) { await win(page).getByRole('button', {name: 'Apply Filters', exact: true}).click(); await gone(page); return settledList(page); }
    async function panelClear(page) { await win(page).getByRole('button', {name: 'Clear Filters', exact: true}).click(); await sleep(500); }
    const listClear = (page) => page.locator('main').getByRole('button', {name: 'Clear Filters', exact: true}).first();
    const field = (page, label) => win(page).locator('.pkpFormField').filter({has: page.locator('legend, label, .pkpFormFieldLabel').filter({hasText: new RegExp(`^\\s*${label}`)})}).first();
    const tick = async (page, label, ...names) => { for (const n of names) await field(page, label).getByRole('checkbox', {name: n, exact: true}).check({force: true}); };
    const ASSIGNED = isOPS ? 'Assigned to Moderator' : 'Assigned To Editor';
    const offered = (page) => page.locator('.autosuggest__results-item:visible').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
    async function suggest(page, label, text) {
        const input = field(page, label).locator('input:not([type=checkbox])').first();
        await input.click(); await input.fill(''); if (text) await input.pressSequentially(text, {delay: 30});
        await sleep(1000); await idle(page).catch(() => {}); await sleep(200);
        return offered(page);
    }
    async function pick(page, label, text, option) { const o = await suggest(page, label, text); await page.locator('.autosuggest__results-item:visible').filter({hasText: option || text}).first().click(); await sleep(400); return o; }
    async function setDays(page, n) {
        const s = win(page).getByRole('slider'); await s.focus(); await s.press(n > 90 ? 'End' : 'Home');
        for (let i = 0; i < (n > 90 ? 180 - n : n); i++) await s.press(n > 90 ? 'ArrowLeft' : 'ArrowRight');
        await sleep(200); return s.getAttribute('aria-valuenow');
    }
    const age = (id, interval) => sql(app, `update submissions set date_last_activity = now() - interval '${interval}' where submission_id = ${id}`);

    // ================================================================== table (Rule 5, A15, A5)
    await part('table', async (O, P, p) => {
        const W = await world('Table', (t) => [u(t, 'mg', ['manager'], 'Mia', 'Manager'), u(t, 'se', ['sectionEditor'], 'Sol', 'Sectioneditor'), u(t, 'as', [assistant], 'Asa', 'Assistant'), u(t, 'au', ['author'], 'Ada', 'Author'),
            ...(review ? [u(t, 'rv', ['externalReviewer'], 'Rex', 'Reviewer')] : [])]);
        if (!W.ready) {
            const t = W.t, who = {participants: [{username: `${t}se`, role: 'sectionEditor'}, {username: `${t}as`, role: assistant}]};
            await sub(W, 'Fresh', 'au', who); await sub(W, 'Draft', 'au', {submitted: false}); await sub(W, 'Declined', 'au', {...declined, ...who}); await sub(W, 'Published', 'au', {published: true, ...who});
            if (review) {
                await sub(W, 'Review', 'au', {...toReview, ...who, reviewRounds: [{reviewers: [{username: `${t}rv`, status: 'accepted'}]}]});
                await sub(W, 'Copy', 'au', {decisions: ['skipExternalReview'], ...who}); await sub(W, 'Production', 'au', {decisions: ['skipExternalReview', 'sendToProduction'], ...who});
            }
            if (isOMP) await sub(W, 'Internal', 'au', {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: []}], ...who});
            Object.values(W.subs).forEach((id, i) => age(id, `${i * 3} days 2 hours`)); seeded(W);
        }
        O.subs = W.subs; O.errors = W.errors;
        for (const [k, views] of [['mg', ['Active submissions', 'Published', 'Declined', 'Scheduled for publication']], ['se', ['Active submissions', 'Published']], ['as', ['Active submissions']]]) await step(O, `views ${k}`, async () => {
            await P.as(`${W.t}${k}`, W.path); const r = {};
            for (const v of views) { const l = await openView(p, v); await P.snap(`table-${k}-${v.split(' ')[0]}`, {}, k === 'mg'); r[v] = {...brief(l), head: l.head, dots: l.dots, pager: l.pager}; }
            return r;
        });
        await step(O, 'sort', async () => {
            await P.as(`${W.t}mg`, W.path); await openView(p, 'Active submissions'); const r = {};
            const press = async (name) => { const t0 = Date.now(); await p.locator('main thead th').filter({hasText: new RegExp(`^\\s*${name}`)}).getByRole('button').click(); const l = await settledList(p); return {url: l.url, order: l.rows.map((x) => { const c = x.split(' | '); return `${c[0]}/${c[3]}d`; }), aria: l.head.filter((h) => /aria-sort/.test(h)), asked: P.since(t0)}; };
            const plain = await readList(p); r.before = {url: plain.url, order: plain.rows.map((x) => x.split(' | ')[0]), aria: plain.head};
            for (const name of ['ID', 'Days']) for (let i = 1; i <= 3; i++) { r[`${name} ${i}`] = await press(name); await P.snap(`table-sort-${name}-${i}`); }
            r['ID after Days'] = [await press('Days'), await press('ID')];
            await type(p, 'paper'); r['phrase, sorted'] = brief(await readList(p)).url;
            await p.reload(); await ready(p); r['reloaded sorted'] = brief(await settledList(p));
            // the sort is on "ID" descending: a second and a third press switch it off
            r['phrase, off'] = [await press('ID'), await press('ID')]; await p.reload(); await ready(p); r['reloaded off'] = brief(await settledList(p));
            await press('Days'); const o = await openView(p, 'Published'); r['view switched while sorted'] = o.url;
            return r;
        });
        await step(O, 'spinner', async () => {
            await openView(p, 'Active submissions'); const read = () => p.evaluate(() => { const h = document.querySelector('main h1'); const s = h.querySelector('.pkpSpinner'); return {h1: h.innerText.replace(/\s+/g, ' ').trim(), shown: s ? getComputedStyle(s).visibility : null, rows: document.querySelectorAll('main tbody tr').length, first: (document.querySelector('main tbody tr') || {innerText: ''}).innerText.replace(/\s+/g, ' ').slice(0, 60)}; });
            const r = {settled: await read()}; await p.route(/_submissions(\?|\/)(?!viewsCount)/, async (x) => { await sleep(2500); await x.continue().catch(() => {}); });
            await viewLink(p, 'Published').click(); await sleep(1000); r.during = await read(); await shot(p, 'table-spinner', {viewport: true}).catch(() => {}); await p.unroute(/_submissions(\?|\/)(?!viewsCount)/); await sleep(2500); await settledList(p); r.after = await read(); return r;
        });
        for (const [k, route] of [['au', 'mySubmissions'], ...(review ? [['rv', 'reviewAssignments']] : [])]) await step(O, `list of ${k}`, async () => {
            await P.as(`${W.t}${k}`, W.path); await P.go(cu(W.path, `/dashboard/${route}`)); const l = await readList(p); await P.snap(`table-list-${k}`);
            const b = p.locator('main thead th').getByRole('button').first(); let after = null; if (await b.count()) { await b.click(); after = (await settledList(p)).head; } return {...brief(l), head: l.head, afterSort: after};
        });
        await loc(p, 'Dashboard table: a sortable header', p.locator('main thead th').getByRole('button').first());
    });

    // ================================================================== pager (Rule 5, A10)
    const pagerUsers = (t) => [u(t, 'mg', ['manager'], 'Mia', 'Manager'), u(t, 'se', ['sectionEditor'], 'Sol', 'Sectioneditor'), u(t, 'au', ['author'], 'Ada', 'Author'), u(t, 'bo', ['author'], 'Bo', 'Second')];
    async function pagerWorld() {
        const W = await world('Pager', pagerUsers);
        if (!W.ready) {
            for (let i = 0; i < 30; i++) await sub(W, `F${i}`, 'au', {title: 'Filler study', ...(i < 2 ? {participants: [{username: `${W.t}se`, role: 'sectionEditor'}]} : {})});
            await sub(W, 'Gamma', 'bo', {title: 'Gamma pond'}); age(W.subs.F3, '9 days 2 hours'); seeded(W);
        }
        return W;
    }
    const pagerButton = (page, name) => page.locator('main').getByRole('button', {name, exact: true});
    await part('pager', async (O, P, p) => {
        const W = await pagerWorld(); await P.as(`${W.t}mg`, W.path); O.errors = W.errors;
        const read = async (name) => { const l = await settledList(p); await P.snap(`pager-${name}`); return {h1: l.h1, url: l.url, showing: l.showing, pager: l.pager, rows: l.rows.length, first: l.rows[0], box: l.box, chips: l.chips}; };
        await openView(p, 'Active submissions'); O.page1 = await read('01'); await shot(p, 'pager-01').catch(() => {});
        O.names = await p.locator('main nav').first().ariaSnapshot().catch((e) => flat(e.message, 100));
        O.goToNext = await pagerButton(p, 'Go to Next').count();
        const press = async (key, name) => step(O, key, async () => { const t0 = Date.now(); await pagerButton(p, name).click(); const r = await read(key); r.asked = P.since(t0); return r; });
        await press('next', 'Next'); await press('previous', 'Go to Previous'); await press('two', 'Go to Page 2');
        await step(O, 'reload on page 2', async () => { await p.reload(); await ready(p); return read('reload'); });
        const toTwo = async () => { await P.go(dash(W.path, '?currentViewId=active')); await pagerButton(p, 'Go to Page 2').click(); await settledList(p); };
        await step(O, 'sorted from page 2', async () => { await toTwo(); await p.locator('main thead th').first().getByRole('button').click(); return read('sort-from-2'); });
        await step(O, 'filtered from page 2', async () => {
            await toTwo(); await openFilters(p); await setDays(p, 5); const t0 = Date.now(); await apply(p); const r = {applied: await read('filter-from-2'), asked: P.since(t0)}; await shot(p, 'pager-filter-from-2').catch(() => {});
            await p.reload(); await ready(p); r.reloaded = await read('filter-from-2-reload'); await listClear(p).click(); r.cleared = await read('filter-cleared'); return r;
        });
        await step(O, 'searched from page 2', async () => { await toTwo(); await type(p, 'Gamma'); return read('search-from-2'); });
        await step(O, 'thirty rows', async () => { await P.go(dash(W.path, '?currentViewId=active')); await type(p, 'Filler'); return read('thirty'); });
        await step(O, 'view and back from page 2', async () => { await toTwo(); await openView(p, 'Assigned to me'); const empty = await read('empty'); await openView(p, 'Active submissions'); return {empty, back: await read('back')}; });
        for (const n of ['Go to Previous', 'Go to Page 2', 'Next']) await loc(p, `Dashboard pager: "${n}"`, pagerButton(p, n));
    });

    // ================================================================== ties (A16)
    async function walkPages(P, p) {
        const ids = []; let last = null;
        for (let i = 0; i < 12; i++) {
            const l = await settledList(p); last = l; ids.push(...l.rows.map((r) => r.split(' | ')[0]).filter((x) => /^\d+$/.test(x)));
            const next = pagerButton(p, 'Next'); if (!(await next.count()) || (await next.isDisabled())) break; await next.click(); await sleep(300);
        }
        const n = {}; ids.forEach((x) => { n[x] = (n[x] || 0) + 1; });
        return {h1: last.h1, showing: last.showing, listed: ids.length, different: Object.keys(n).length, repeated: Object.entries(n).filter(([, c]) => c > 1).map(([x, c]) => `${x}×${c}`).slice(0, 20)};
    }
    await part('ties', async (O, P, p) => {
        const W = await world('Ties', pagerUsers);
        if (!W.ready) { for (let i = 0; i < 70; i++) await sub(W, `T${i}`, 'au', {title: `Tie ${i}`}); seeded(W); }
        O.errors = W.errors; await P.as(`${W.t}mg`, W.path);
        const go = async (name) => { await P.go(dash(W.path, '?currentViewId=active')); const r = await walkPages(P, p); await P.snap(`ties-${name}`); return r; };
        await step(O, 'dates as seeded', async () => ({distinctDates: sql(app, `select count(distinct date_submitted) from submissions where context_id = ${ctxId(W.path)}`).trim(), ...(await go('seeded'))}));
        await step(O, 'one date, set in the database', async () => { sql(app, `update submissions set date_submitted = date_trunc('day', now()) where context_id = ${ctxId(W.path)}`); return go('tied'); });
        await step(O, 'sorted by ID, the same rows', async () => { await P.go(dash(W.path, '?currentViewId=active&sortColumn=id&sortDirection=descending')); return walkPages(P, p); });
        if (!isOPS) for (const size of [70, 240]) await step(O, `Native XML import of ${size}`, async () => {
            const X = await world(size === 70 ? 'Import' : `Import${size}`, pagerUsers); const el = isOJS ? 'article' : 'monograph'; const r = {};
            if (!X.ready) {
                await sub(X, 'Source', 'au', {title: 'Imported study'});
                const file = outFile(`k2-export-${size}.xml`), many = outFile(`k2-import-${size}.xml`);
                const e = cli(app, 'tools/importExport.php', ['NativeImportExportPlugin', 'export', file, X.path, `${el}s`, String(X.subs.Source)]); r.export = {code: e.code, err: flat(e.stderr || e.stdout, 300)};
                const xml = fs.readFileSync(file, 'utf8'); const one = xml.match(new RegExp(`<${el}[\\s>][\\s\\S]*</${el}>`))[0]; r.dateInFile = (one.match(/date_submitted="[^"]*"/) || [null])[0];
                const ns = (xml.match(/xmlns[^=]*="[^"]*"|xsi:schemaLocation="[^"]*"/g) || []); const uniq = [...new Set(ns)].join(' ');
                fs.writeFileSync(many, `<?xml version="1.0"?>\n<${el}s ${uniq}>\n${Array.from({length: size}, (_, i) => one.replace(/ xmlns[^=]*="[^"]*"| xsi:schemaLocation="[^"]*"/g, '').replace('Imported study', `Imported study ${i}`)).join('\n')}\n</${el}s>\n`);
                const i = cli(app, 'tools/importExport.php', ['NativeImportExportPlugin', 'import', many, X.path, 'admin']); r.import = {code: i.code, out: flat(i.stdout, 200), err: flat(i.stderr, 300)}; seeded(X);
            }
            r.dates = sql(app, `select count(*), count(distinct date_submitted), min(date_submitted), min(status), min(stage_id), min(submission_progress) from submissions where context_id = ${ctxId(X.path)}`).trim();
            await P.as(`${X.t}mg`, X.path); await P.go(dash(X.path, '?currentViewId=active')); r.walk = await walkPages(P, p); await P.snap(`ties-import-${size}`); r.again = (await P.go(dash(X.path, '?currentViewId=active')), await walkPages(P, p)); return r;
        });
        // the same pager over the Native XML tool's own export list, which A16 names
        if (!isOPS) await step(O, 'the export list of the import of 240', async () => {
            const X = await world('Import240', pagerUsers); await P.as(`${X.t}mg`, X.path); await P.go(cu(X.path, '/management/importexport/plugin/NativeImportExportPlugin')); await p.locator('a[href="#exportSubmissions-tab"]').click(); await sleep(1500); await idle(p); await P.snap('ties-export-list');
            const tab = p.locator('#exportSubmissions-tab'), ids = [], pages = [];
            for (let i = 0; i < 20; i++) {
                const now = await tab.locator('input[name="selectedSubmissions[]"]').evaluateAll((els) => els.map((e) => e.value)); ids.push(...now); pages.push(now.length);
                const next = tab.locator('.pkpPagination button').filter({hasText: 'Next'}).first(); if (!(await next.count()) || (await next.isDisabled())) break; await next.click(); await sleep(400); await idle(p); await sleep(500);
            }
            const n = {}; ids.forEach((x) => { n[x] = (n[x] || 0) + 1; }); return {pages, listed: ids.length, different: Object.keys(n).length, repeated: Object.entries(n).filter(([, c]) => c > 1).map(([x, c]) => `${x}×${c}`).slice(0, 12)};
        });
    });

    // ================================================================== hear (A19)
    await part('hear', async (O, P, p) => {
        const W = await pagerWorld();
        await p.addInitScript(() => {
            const t0 = Date.now(); const ev = (window.__ev = []); const add = (e) => ev.push(`${Date.now() - t0} ${e}`);
            const f = window.fetch; window.fetch = async (...a) => { const url = String((a[0] && a[0].url) || a[0]); const list = /_submissions/.test(url) && !/viewsCount/.test(url); if (list) add('list asked'); const r = await f(...a); if (list) add('list answered'); return r; };
            const last = {}; let rows = null;
            const look = () => { document.querySelectorAll('#announcer, [aria-live="polite"]').forEach((e, i) => { const t = (e.textContent || '').trim(); if (last[i] !== t) { last[i] = t; add(`region "${t}"`); } });
                const r = document.querySelectorAll('main tbody tr').length ? (document.querySelector('main tbody tr').innerText || '').replace(/\s+/g, ' ').slice(0, 30) + ` (${document.querySelectorAll('main tbody tr').length})` : null; if (r !== rows) { rows = r; add(`rows ${r}`); } };
            new MutationObserver(look).observe(document, {subtree: true, childList: true, characterData: true});
        });
        const events = async (from = 0) => { await sleep(1500); const e = await p.evaluate(() => window.__ev); return e.slice(from); };
        const n = () => p.evaluate(() => window.__ev.length);
        await P.as(`${W.t}mg`, W.path); O['signed in'] = {url: strip(p.url()), heard: await events()};
        const open = (key, q, who = 'editorial') => step(O, key, async () => { await P.go(cu(W.path, `/dashboard/${who}${q}`)); await P.snap(`hear-${key.replace(/\W+/g, '-')}`); return {url: strip(p.url()).replace(/^.*dashboard/, '…'), heard: await events()}; });
        await open('address with no view', ''); await open('address naming its view', '?currentViewId=active');
        const act = (key, fn) => step(O, key, async () => { const from = await n(); await fn(); await settledList(p); return {heard: await events(from), onScreen: await p.evaluate(() => /\bLoaded\b/.test([...document.querySelectorAll('main, header')].map((e) => e.innerText).join(' ')))}; });
        await act('search', () => type(p, 'Gamma')); await act('sort', () => p.locator('main thead th').first().getByRole('button').click()); await act('view chosen', () => openView(p, 'Assigned to me'));
        await act('back to Active', () => openView(p, 'Active submissions')); await act('Next', () => pagerButton(p, 'Next').click()); await act('filter applied', async () => { await openFilters(p); await setDays(p, 5); await apply(p); });
        await step(O, 'reload', async () => { await p.reload(); await ready(p); return {heard: await events()}; });
        await P.as(`${W.t}au`, W.path); O['author signed in'] = {url: strip(p.url()), heard: await events()}; await open('author, no view', '', 'mySubmissions'); await open('author, view named', '?currentViewId=active', 'mySubmissions');
        await act('author, sort', () => p.locator('main thead th').first().getByRole('button').click());
        await step(O, 'author, bare address, longer', async () => { await p.goto(cu(W.path, '/dashboard/mySubmissions')); await sleep(6000); return {url: strip(p.url()), heard: await events()}; });
        await act('author, view chosen', async () => { await p.locator('#app-nav a[href*="mySubmissions"]').filter({has: p.getByText('Published', {exact: true})}).last().click(); });
        if (review) { const V = await world('Hearrev', (t) => [u(t, 'rv', ['externalReviewer'], 'Rex', 'Reviewer'), u(t, 'au', ['author'], 'Ada', 'Author')]); if (!V.ready) { await sub(V, 'One', 'au', {...toReview, reviewRounds: [{reviewers: [{username: `${V.t}rv`, status: 'invited'}]}]}); seeded(V); }
            await P.as(`${V.t}rv`, V.path); O['reviewer signed in'] = {url: strip(p.url()), heard: await events()};
            await step(O, 'reviewer, no view', async () => { await P.go(cu(V.path, '/dashboard/reviewAssignments')); return {url: strip(p.url()), heard: await events()}; }); await act('reviewer, sort', () => p.locator('main thead th').first().getByRole('button').click()); }
        // whether the bare address speaks for every account: with and without a box that suggests names in the Filters panel
        const C = await world('Hearcat', (t) => [u(t, 'mg', ['manager'], 'Mia', 'Manager'), u(t, 'se', ['sectionEditor'], 'Sol', 'Sectioneditor'), u(t, 'au', ['author'], 'Ada', 'Author')], {categories: 'abcdefgh'.split('').map((c) => ({path: `cat-${c}`, title: `Cat ${c}`}))}); if (!C.ready) { await sub(C, 'One', 'au', {participants: [{username: `${C.t}se`, role: 'sectionEditor'}]}); seeded(C); }
        for (const [w, X] of [['no category', W], ['eight categories', C]]) for (const [k, page] of [['mg', 'editorial'], ['se', 'editorial'], ['au', 'mySubmissions']]) await step(O, `bare address, ${w}, ${k}`, async () => { await P.as(`${X.t}${k}`, X.path); const r = {}; for (const i of [1, 2]) { await P.go(cu(X.path, `/dashboard/${page}`)); r[i] = (await events()).filter((e) => /Load|list/.test(e)).map((e) => e.replace(/^\d+ /, '')).join(' > '); } r.fields = (await openFilters(p)).fields.map((f) => `${f.label}: ${f.kind}`); await closeFilters(p); return r; });
        O.region = await p.evaluate(() => [...document.querySelectorAll('#announcer, [aria-live]')].map((e) => e.outerHTML.slice(0, 200)));
    });

    // ================================================================== search (Rule 6, v4, v5)
    const ORCID = 'https://orcid.org/0000-0002-1825-0097';
    await part('search', async (O, P, p) => {
        const W = await world('Search', (t) => [u(t, 'mg', ['manager'], 'Mia', 'Manager'), u(t, 'se', ['sectionEditor'], 'Sol', 'Sectioneditor'), u(t, 'as', [assistant], 'Asa', 'Assistant'), u(t, 'bo', ['author'], 'Bo', 'Plain'), u(t, 'ze', ['author'], 'Zephyrine', 'Quill')]);
        if (!W.ready) {
            const all = {participants: [{username: `${W.t}se`, role: 'sectionEditor'}, {username: `${W.t}as`, role: assistant}]};
            await sub(W, 'habitat', 'bo', {title: 'Quokka habitat survey', ...all}); await sub(W, 'diet', 'bo', {title: 'Quokka diet'}); await sub(W, 'lichen', 'bo', {title: 'Lichen map', ...all});
            await sub(W, 'report', 'bo', {title: `Report number ${W.subs.diet} on lakes`}); await sub(W, 'code', 'bo', {title: `Code ${W.subs.diet}7 river notes`}); seeded(W);
        }
        await P.as(`${W.t}mg`, W.path); await P.go(dash(W.path, '?currentViewId=active')); O.subs = W.subs; O.start = brief(await readList(p));
        O.boxName = await box(p).evaluate((e) => ({placeholder: e.placeholder, label: e.labels[0].innerText.replace(/\s+/g, ' ').trim(), type: e.type}));
        // typed key by key: the list right after each stage, no Enter
        await step(O, 'as typed', async () => {
            const b = box(p); const r = []; await b.click();
            for (const c of ['L', 'i', 'chen']) { const t0 = Date.now(); await b.pressSequentially(c, {delay: 20}); const l = await settledList(p); r.push({typed: l.box, h1: l.h1, url: l.url, chips: l.chips, clearFilters: l.clearFilters, asked: P.since(t0)}); }
            await P.snap('search-typed', {}, true); r.push({badge: await badge(p, 'Active submissions')}); const t0 = Date.now(); await b.press('Enter'); await settledList(p); r.push({enter: P.since(t0)}); return r;
        });
        const find = (key, q) => step(O, key, async () => { const l = await type(p, q); await P.snap(`search-${key.replace(/\W+/g, '-')}`); return `${q} → ${tiny(l)}`; });
        for (const [k, q] of [['two words, two titles', 'habitat Lichen'], ['two words, one unknown', 'Zeppelin Lichen'], ['common beside a word', 'the Lichen'], ['common alone', 'the'], ['two common', 'the and'], ['punctuation', '?!'], ['spaces', '   '], ['part of a title', 'uokk'],
            ['upper case', 'QUOKKA'], ['title quoted', '"Quokka diet"'], ['given name', 'Zephyrine'], ['family name of the others', 'Plain'], ['part of a family name', 'lai'], ['username', `${W.t}bo`], ['one letter', 'q'],
            ['ID', W.subs.diet], ['ID of a submission without the number elsewhere', W.subs.habitat], ['part of the ID', String(W.subs.diet).slice(0, -1) || '0'], ['ID and a word', `${W.subs.habitat} Lichen`], ['DOI start', '10.1234'], ['star', 'Quok*']]) await find(k, q);
        // the submission whose abstract, keyword and iD are searched, seeded now: typed before its jobs, then after
        if (!W.subs.marsh) await sub(W, 'marsh', 'ze', {title: 'Marsh birds', abstract: 'The wolverine crossed 4821 rivers in ox carts.', author: {orcid: ORCID, orcidIsVerified: false}, keywords: ['tundra ponds'], subjects: ['glaciology'], participants: [{username: `${W.t}se`, role: 'sectionEditor'}, {username: `${W.t}as`, role: assistant}]});
        O.errors = W.errors;
        const index = () => sql(app, `select (select count(*) from submission_search_objects where submission_id = ${W.subs.marsh}) || ' indexed, ' || (select count(*) from jobs) || ' jobs'`).trim();
        const words = [['abstract word', 'wolverine'], ['part of an abstract word', 'wolver'], ['keyword', 'tundra'], ['part of a keyword', 'tundr'], ['subject', 'glaciology'], ['abstract number', '4821'], ['two-letter abstract word', 'ox'], ['title word', 'Marsh'], ['author', 'Zephyr'], ['part of the family name', 'uil'], ['iD in full', ORCID], ['iD digits in full', '0000-0002-1825-0097'], ['iD part', '1825'], ['iD part of a group', '825'], ['iD two groups', '0002-1825'], ['iD part, own ID absent', '0097']];
        O.indexBefore = index(); for (const [k, q] of words) await find(`before jobs, ${k}`, q); O.indexBeforeEnd = index();
        await drainJobs(app); O.indexAfter = index(); for (const [k, q] of words) await find(`after jobs, ${k}`, q);
        await step(O, 'clearing', async () => {
            const r = {}; await type(p, 'Lichen'); r.name = await p.locator('main .pkpSearch button').evaluateAll((e) => e.map((b) => b.textContent.trim()));
            await p.locator('main').getByRole('button', {name: 'Clear search phrase', exact: true}).click(); const x = await settledList(p); r.byX = brief(x); r.focus = await p.evaluate(() => document.activeElement.type); await P.snap('search-cleared-x');
            await type(p, 'Lichen'); await box(p).press('Control+a'); await box(p).press('Delete'); r.byKeys = brief(await settledList(p));
            await type(p, 'Lichen'); await p.reload(); await ready(p); r.reloaded = brief(await settledList(p)); await P.snap('search-reloaded'); return r;
        });
        await step(O, 'pasted', async () => { await type(p, ''); await p.evaluate(() => navigator.clipboard && navigator.clipboard.writeText('Lichen').catch(() => {})); const b = box(p); await b.click(); await b.evaluate((e) => { e.focus(); document.execCommand('insertText', false, 'Lichen'); }); const l = await settledList(p); await b.press('End'); return {noKey: tiny(l), afterAKey: tiny(await settledList(p))}; });
        await step(O, 'switching views', async () => { await type(p, 'Lichen'); const a = await openView(p, 'Assigned to me'); await P.snap('search-switched'); const b = await openView(p, 'Active submissions'); return {next: brief(a), back: tiny(b), url: b.url}; });
        for (const k of ['se', 'as']) await step(O, `as ${k}`, async () => { await P.as(`${W.t}${k}`, W.path); await P.go(dash(W.path, '?currentViewId=active')); const r = {start: tiny(await readList(p))}; for (const q of ['Lichen', 'the', 'Quill', 'wolverine', String(W.subs.diet), String(W.subs.habitat)]) r[q] = tiny(await type(p, q)); await P.snap(`search-as-${k}`); return r; });
        await loc(p, 'Dashboard: search box', box(p));
    });

    // ================================================================== names (A23)
    await part('names', async (O, P, p) => {
        const rv = review ? ['externalReviewer'] : [];
        const W = await world('Names', (t) => [u(t, 'mg', ['manager', ...rv], 'Mia', 'Manager'), u(t, 'sa', ['sectionEditor', ...rv], 'Sal', 'Invited'), u(t, 'sb', ['sectionEditor', ...rv], 'Sib', 'Decliner'), u(t, 'sc', ['sectionEditor', ...rv], 'Sue', 'Finisher'),
            u(t, 'sd', ['sectionEditor'], 'Sid', 'Elsewhere'), u(t, 'sn', ['sectionEditor'], 'Sam', 'Never'), u(t, 'ar', [assistant, ...rv], 'Art', 'Assistant'), u(t, 'bo', ['author'], 'Bo', 'Plain'), u(t, 'ze', ['author'], 'Zephyrine', 'Quill')]);
        const staff = {participants: [...['sa', 'sb', 'sc', 'sd', 'sn'].map((k) => ({username: `${W.t}${k}`, role: 'sectionEditor'})), {username: `${W.t}ar`, role: assistant}, {username: `${W.t}mg`, role: 'manager'}]};
        await sub(W, 'marsh', 'ze', {title: 'Marsh birds', author: {orcid: ORCID, orcidIsVerified: false}, ...staff}); await sub(W, 'other', 'bo', {title: 'Lichen map', ...staff}); seeded(W); await drainJobs(app);
        O.errors = W.errors; const people = review ? ['sa', 'sb', 'sc', 'sd', 'sn', 'ar', 'mg'] : ['sa', 'ar', 'mg'];
        const look = (when) => { return (async () => { const r = {}; for (const k of people) await step(r, k, async () => {
            await P.as(`${W.t}${k}`, W.path); const x = {};
            for (const v of ['Assigned to me', 'Active submissions']) { x[v] = {all: tiny(await openView(p, v))}; for (const q of ['Quill', 'Zephyrine', 'Marsh', String(W.subs.marsh)]) x[v][q] = tiny(await type(p, q)); await type(p, 'Quill'); await P.snap(`names-${when}-${k}-${v.split(' ')[0]}`); }
            return x;
        }); return r; })(); };
        O.before = await look('before');
        if (review) {
            const ask = (key, k, status) => sub(W, key, 'bo', {title: `${key} study`, ...toReview, reviewRounds: [{reviewers: [{username: `${W.t}${k}`, status}]}]});
            await ask('Invited', 'sa', 'invited'); await ask('Turned', 'sb', 'declined'); await ask('Finished', 'sc', 'completed'); await ask('Assist', 'ar', 'accepted'); await ask('Boss', 'mg', 'invited');
            const X = await world('Elsewhere', () => [{username: `${W.t}sd`, roles: ['externalReviewer']}, u(W.t, 'xo', ['author'], 'Xo', 'Other')]);
            if (!X.ready) { X.subs.far = (await app.api.createSubmission({tag: `${X.t}f`, context: X.path, submitter: `${W.t}xo`, title: 'Far study', abstract: 'Plain.', ...toReview, reviewRounds: [{reviewers: [{username: `${W.t}sd`, status: 'invited'}]}]})).submissionId; seeded(X); }
            await drainJobs(app); O.errors = W.errors; O.after = await look('after');
            // the manager narrows "Active submissions" to one editor, a reviewer elsewhere or not, and types the name
            await step(O, 'manager, the name beside "Assigned To Editor"', async () => {
                await P.as(`${W.t}mg`, W.path); const r = {};
                for (const [who, given] of [['Never', 'Sam'], ['Invited', 'Sal']]) { await P.go(dash(W.path, '?currentViewId=active')); await openFilters(p); r[`offered ${who}`] = await pick(p, ASSIGNED, given, who); r[`${who} applied`] = tiny(await apply(p)); r[`${who} + Quill`] = tiny(await type(p, 'Quill')); await P.snap(`names-filter-${who}`); }
                return r;
            });
        }
    });

    // ================================================================== fields (Actors row, Fields, OMP1, v7)
    const people = (t) => [u(t, 'mg', ['manager'], 'Mia', 'Manager'), u(t, 'se', ['sectionEditor'], 'Edna', 'Sectioned'), u(t, 's2', ['sectionEditor'], 'Edwin', 'Seconded'), u(t, 'as', [assistant], 'Edgar', 'Assistant'), u(t, 'au', ['author'], 'Edith', 'Author'), u(t, 'rd', ['reader'], 'Edda', 'Reader'),
        ...(review ? [u(t, 'ed', ['editor'], 'Edmund', 'Editor'), u(t, 'pe', ['productionEditor'], 'Edsel', 'Production'), u(t, 'la', ['layoutEditor'], 'Edison', 'Layout'), u(t, 'pr', ['proofreader'], 'Eda', 'Proof'), u(t, 'fu', ['funding'], 'Edy', 'Funding'), u(t, 'rv', ['externalReviewer'], 'Edlyn', 'Reviewer')] : [])];
    async function mainWorld() {
        const W = await world('Main', people, {categories: [{path: 'birds', title: 'Birds'}, {path: 'fish', title: 'Fish'}],
            ...(isOMP ? {series: [{path: 'one', title: 'Series One'}, {path: 'two', title: 'Series Two'}]} : {sections: [{title: 'Main', abbrev: 'MAI'}, {title: 'Archive', abbrev: 'ARC'}, {title: 'Shut', abbrev: 'SHU', isInactive: true}, {title: 'Edonly', abbrev: 'EDO', editorRestricted: true}]})});
        if (!W.ready) {
            const se = {participants: [{username: `${W.t}se`, role: 'sectionEditor'}]}, s2 = {participants: [{username: `${W.t}s2`, role: 'sectionEditor'}]};
            const at = (sec, cat, x = {}) => ({...(isOMP ? {series: sec === 'MAI' ? 'one' : 'two'} : {section: sec}), ...(cat ? {categories: [cat]} : {}), ...x});
            const cat = (k, sec, c, x) => sub(W, k, 'au', at(sec, c, x));
            await cat('Mainone', 'MAI', 'birds', se); await cat('Maintwo', 'MAI', 'birds', s2); await cat('Archone', 'ARC', 'fish', se); await cat('Shutone', 'SHU', null, se); await cat('Edone', 'EDO', null, s2);
            await cat('Mainpub', 'MAI', 'birds', {published: true}); await cat('Archpub', 'ARC', 'fish', {published: true});
            for (const [k, d] of [['Mainone', '3 days 2 hours'], ['Archone', '4 days 2 hours'], ['Mainpub', '3 days 2 hours']]) age(W.subs[k], d); seeded(W);
        }
        return W;
    }
    await part('fields', async (O, P, p) => {
        const W = await mainWorld(); O.errors = W.errors; O.subs = W.subs;
        const N = await world('Bare', people); if (!N.ready) { await sub(N, 'Only', 'au'); seeded(N); }
        const look = async (w, k, q = '?currentViewId=active') => { await P.as(k === 'admin' ? 'admin' : `${w.t}${k}`, w.path); await P.go(dash(w.path, q)); const f = await openFilters(p); await P.snap(`fields-${w === N ? 'bare' : 'main'}-${k}`, {}, k === 'mg'); await closeFilters(p); return f; };
        const roles = review ? ['mg', 'ed', 'pe', 'se', 'as', 'la', 'pr', 'fu', 'admin'] : ['mg', 'se', 'as', 'admin'];
        for (const k of roles) await step(O, `main ${k}`, () => look(W, k));
        for (const k of ['mg', 'se', 'as', 'admin']) await step(O, `bare ${k}`, () => look(N, k));
        await step(O, 'same fields on other pages', async () => { const r = {}; await P.as(`${W.t}mg`, W.path); for (const v of await viewNames(p)) { await openView(p, v); r[v] = (await openFilters(p)).labels.join(', '); await closeFilters(p); } return r; });
        await step(O, 'people offered', async () => {
            await P.as(`${W.t}mg`, W.path); await P.go(dash(W.path, '?currentViewId=active')); await openFilters(p); const r = {}; r.beforeTyping = await suggest(p, ASSIGNED, ''); await P.snap('fields-people-empty');
            for (const q of ['Ed', 'Edna', 'Edmund', 'Edsel', 'Edgar', 'Edison', 'Edith', 'Edlyn', 'Edda', 'Mia', 'admin', 'Sectioned', 'Edna Sectioned', 'manager', isOPS ? 'moderator' : isOMP ? 'series editor' : 'section editor', `${W.t}s2`]) r[q] = await suggest(p, ASSIGNED, q); await suggest(p, ASSIGNED, 'Ed'); await P.snap('fields-people-ed'); await closeFilters(p); return r;
        });
        await step(O, 'two people', async () => {
            await P.go(dash(W.path, '?currentViewId=active')); await openFilters(p); await pick(p, ASSIGNED, 'Edna', 'Edna'); const f = await readPanel(p); const one = brief(await apply(p)); await openFilters(p); await pick(p, ASSIGNED, 'Edwin', 'Edwin'); const both = brief(await apply(p)); await P.snap('fields-two-people', {}, true);
            await p.reload(); await ready(p); const again = brief(await settledList(p)); const panel = await openFilters(p); await closeFilters(p); return {field: f.fields, one, both, again, panel: panel.fields.filter((x) => /^Assigned/.test(x.label))};
        });
        await step(O, 'letters left in the people box', async () => { await P.go(dash(W.path, '?currentViewId=active')); await openFilters(p); await suggest(p, ASSIGNED, 'Edwin'); const l = brief(await apply(p)); await P.snap('fields-people-letters-left'); return l; });
        await step(O, 'slider', async () => {
            await P.go(dash(W.path, '?currentViewId=active')); await openFilters(p); const s = win(p).getByRole('slider'); const r = {start: (await readPanel(p)).slider}; await s.focus();
            const now = async () => { await sleep(120); const x = (await readPanel(p)).slider; return `${x.now} box ${x.box}`; };
            r.keys = []; for (let i = 0; i < 20; i++) await s.press('ArrowRight'); r.keys.push(`twenty ArrowRight: ${await now()}`);
            for (const k of ['PageUp', 'PageUp', 'PageDown', 'Shift+ArrowRight', 'Home', 'ArrowRight', 'PageUp', 'PageDown', 'End', 'PageUp', 'ArrowRight', 'Home', 'PageDown', 'ArrowLeft', 'ArrowUp', 'ArrowDown']) { await s.press(k); r.keys.push(`${k}: ${await now()}`); }
            const v = win(p).locator('.border-form-fields').last(); await v.click().catch(() => {}); await p.keyboard.type('55'); r.typedInTheBox = await now(); await P.snap('fields-slider', {}, true);
            const track = await win(p).locator('[data-pc-name="slider"]').first().boundingBox().catch(() => null); if (track) { await p.mouse.click(track.x + track.width / 2, track.y + track.height / 2); r.trackPressedInTheMiddle = await now(); } return r;
        });
        await loc(p, 'Dashboard: "Filters" button', p.locator('main').getByRole('button', {name: 'Filters', exact: true}));
        await loc(p, 'Filters panel: slider', win(p).getByRole('slider'));
    });

    // ================================================================== cats (v8)
    await part('cats', async (O, P, p) => {
        const list = (n) => { const names = ['Algae', 'Beetles', 'Cacti', 'Dunes', 'Eels', 'Ferns', 'Geese']; const top = names.slice(0, n - 1).map((x) => ({path: x.toLowerCase(), title: x})); top[0].children = [{path: 'kelp', title: 'Kelp'}]; return {categories: top}; };
        for (const n of [7, 8]) await step(O, `${n} categories`, async () => {
            const W = await world(`Cat${n}`, (t) => [u(t, 'mg', ['manager'], 'Mia', 'Manager'), u(t, 'se', ['sectionEditor'], 'Sol', 'Sectioneditor'), u(t, 'au', ['author'], 'Ada', 'Author')], list(n));
            if (!W.ready) { const se = {participants: [{username: `${W.t}se`, role: 'sectionEditor'}]}; for (const [k, c] of [['Inalgae', 'algae'], ['Inbeetles', 'beetles'], ['Inkelp', 'kelp'], ['Innone', null]]) await sub(W, k, 'au', {...se, ...(c ? {categories: [c]} : {})}); seeded(W); }
            const r = {errors: W.errors}; await P.as(`${W.t}mg`, W.path); await P.go(dash(W.path, '?currentViewId=active')); const f = await openFilters(p); r.field = f.fields.find((x) => /^Categories/.test(x.label)); r.labels = f.labels; await P.snap(`cats-${n}-panel`, {}, true);
            if (n > 7) { r.focusOnly = await suggest(p, 'Categories', ''); r['be'] = await suggest(p, 'Categories', 'be'); r['kelp'] = await suggest(p, 'Categories', 'kelp'); r['e'] = await suggest(p, 'Categories', 'e'); await pick(p, 'Categories', 'Algae', /^\s*Algae\s*$/); await pick(p, 'Categories', 'Beet'); }
            else await tick(p, 'Categories', 'Algae', 'Beetles');
            r.applied = brief(await apply(p)); await P.snap(`cats-${n}-applied`); await p.reload(); await ready(p); r.reloaded = brief(await settledList(p)); r.panelAgain = (await openFilters(p)).fields.find((x) => /^Categories/.test(x.label)); await closeFilters(p);
            await p.locator('main .bg-selection-light button').first().click(); r.oneX = brief(await settledList(p));
            if (n > 7) { await P.go(dash(W.path, '?currentViewId=active')); await openFilters(p); r.manyOffered = await suggest(p, 'Categories', 'e'); await P.snap('cats-8-many-offered', {}, true);
                // the open list of suggestions stands over "Apply Filters": what a press there meets
                r.overApply = await win(p).getByRole('button', {name: 'Apply Filters', exact: true}).evaluate((b) => { const q = b.getBoundingClientRect(); const e = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return {self: b === e || b.contains(e), tag: e && e.tagName, cls: e && String(e.className).slice(0, 80), text: e && (e.innerText || '').slice(0, 60)}; });
                await closeFilters(p).catch(() => {}); await P.go(dash(W.path, '?currentViewId=active')); await openFilters(p); r.lettersOffered = await suggest(p, 'Categories', 'beet'); r.lettersLeft = brief(await apply(p)); await P.snap('cats-8-letters-left'); await P.go(dash(W.path, '?currentViewId=active')); await openFilters(p); await suggest(p, 'Categories', 'zzz'); r.lettersNoMatch = brief(await apply(p)); }
            await P.as(`${W.t}se`, W.path); await P.go(dash(W.path, '?currentViewId=active')); r.se = (await openFilters(p)).fields; await closeFilters(p); return r;
        });
    });

    // ================================================================== issues (v9, OJS)
    if (isOJS) await part('issues', async (O, P, p) => {
        const X = require(path.join(app.suiteDir, 'pages/PublicationMetadataPages.js'));
        const W = await world('Issues', (t) => [u(t, 'mg', ['manager'], 'Mia', 'Manager'), u(t, 'ed', ['editor'], 'Eve', 'Editor'), u(t, 'se', ['sectionEditor'], 'Sol', 'Sectioneditor'), u(t, 'la', ['layoutEditor'], 'Lea', 'Layout'), u(t, 'au', ['author'], 'Ada', 'Author')], {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2027}]});
        const E = await world('Noissue', (t) => [u(t, 'mg', ['manager'], 'Mia', 'Manager'), u(t, 'se', ['sectionEditor'], 'Sol', 'Sectioneditor')]); seeded(E);
        const terms = ['Vol', 'Vol. 1', 'vol. 1', 'Vol. 1 No. 1 (2025)', 'Vol. 1 (2027)', 'Vol. 2', '1', '2027', '2025', 'No. 1', 'Winter', 'inter', 'Spring', '5'];
        await step(O, 'no issue at all', async () => { const r = {}; for (const k of ['mg', 'se']) { await P.as(`${E.t}${k}`, E.path); await P.go(dash(E.path, '?currentViewId=active')); const f = await openFilters(p); r[k] = {field: f.fields.filter((x) => /^Issues/.test(x.label))}; for (const q of ['Vol', '1', '2025']) r[k][q] = await suggest(p, 'Issues', q); r[k].text = flat(await field(p, 'Issues').innerText()); await P.snap(`issues-none-${k}`); await closeFilters(p); } return r; });
        if (!W.ready) {
            await P.as(`${W.t}mg`, W.path); await X.createIssue(p, W.path, {volume: '5', number: '1', year: '2028', title: 'Winter flora'}); await X.createIssue(p, W.path, {volume: '6', number: '1', year: '2024', title: 'Spring fauna'}); await P.go(cu(W.path, '/manageIssues')); await X.publishIssue(p, 'Vol. 6 No. 1 (2024)'); await sleep(800); await P.snap('issues-made');
            const se = {participants: [{username: `${W.t}se`, role: 'sectionEditor'}, {username: `${W.t}la`, role: 'layoutEditor'}]}, prod = {decisions: ['skipExternalReview', 'sendToProduction']};
            await sub(W, 'Inone', 'au', {published: true, issue: {volume: 1, number: '1', year: 2025}, ...se}); if (!W.subs.Inone) await sub(W, 'Inone', 'au', {published: true, issue: 'Vol. 1 No. 1 (2025)', ...se}); await sub(W, 'Tosched', 'au', {...prod, ...se}); await sub(W, 'Loose', 'au', {...prod, ...se});
            await step(O, 'scheduled on screen', async () => { const {PublishScreen} = require(path.join(app.suiteDir, 'pages/PublishSchedulePages.js')); const sc = new PublishScreen(p, W.path); await sc.gotoEditorial(W.subs.Tosched); await sc.selectPage('Title & Abstract'); await sc.pressPublishAndPickIssue('Vol. 2 No. 1 (2027)'); await sc.confirmPublishing('Schedule For Publication'); await idle(p); await sleep(600); return flat(await p.locator('[data-cy="workflow-controls-left"]').innerText(), 120); }); seeded(W);
        }
        O.errors = W.errors;
        for (const k of ['mg', 'ed', 'se', 'la']) await step(O, `offered ${k}`, async () => { await P.as(`${W.t}${k}`, W.path); await P.go(dash(W.path, '?currentViewId=active')); await openFilters(p); const r = {beforeTyping: await suggest(p, 'Issues', '')}; for (const q of terms) r[q] = await suggest(p, 'Issues', q); await suggest(p, 'Issues', 'Vol'); await P.snap(`issues-offered-${k}`); await closeFilters(p); return r; });
        await step(O, 'offered to the author, on My Submissions', async () => { await P.as(`${W.t}au`, W.path); await P.go(cu(W.path, '/dashboard/mySubmissions?currentViewId=active')); const f = await openFilters(p); const r = {labels: f.labels}; for (const q of terms) r[q] = await suggest(p, 'Issues', q); await P.snap('issues-offered-au'); await closeFilters(p); return r; });
        await step(O, 'applied', async () => {
            await P.as(`${W.t}mg`, W.path); const r = {};
            for (const [q, v] of [['Vol. 1', 'Published'], ['Vol. 2', 'Scheduled for publication'], ['Vol. 2', 'Active submissions']]) { await P.go(dash(W.path)); const all = tiny(await openView(p, v)); await openFilters(p); await pick(p, 'Issues', q); const l = await apply(p); await P.snap(`issues-applied-${v.split(' ')[0]}`); r[`${q} on ${v}`] = {all, narrowed: brief(l)}; }
            await openFilters(p); await pick(p, 'Issues', 'Vol. 1'); await apply(p); r['two issues on Published'] = brief(await openView(p, 'Published')); return r;
        });
    });

    // ================================================================== days
    await part('days', async (O, P, p) => {
        const W = await world('Days', (t) => [u(t, 'mg', ['manager'], 'Mia', 'Manager'), u(t, 'se', ['sectionEditor'], 'Sol', 'Sectioneditor'), u(t, 'au', ['author'], 'Ada', 'Author')]);
        const ages = {Now: '0 hours', Almostfive: '4 days 23 hours', Five: '5 days 1 hour', Six: '6 days 1 hour', Almosthalf: '179 days 23 hours', Half: '180 days 1 hour', Year: '400 days'};
        if (!W.ready) { for (const k of Object.keys(ages)) await sub(W, k, 'au', {participants: [{username: `${W.t}se`, role: 'sectionEditor'}]}); seeded(W); }
        for (const [k, a] of Object.entries(ages)) age(W.subs[k], a);
        O.clock = `browser and database: ${new Date().toISOString()} / ${sql(app, 'select now()').trim()}`;
        for (const who of ['mg', 'se']) await step(O, who, async () => {
            await P.as(`${W.t}${who}`, W.path); await P.go(dash(W.path, '?currentViewId=active')); const read = (l) => ({h1: l.h1, chips: l.chips, rows: l.rows.map((r) => { const c = r.split(' | '); return `${c[1].replace(/^.*— /, '')} ${c[3]}`; }), url: l.url}); const r = {all: read(await readList(p))};
            for (const n of [1, 5, 6, 180, 0]) { await openFilters(p); const now = await setDays(p, n); const l = await apply(p); r[`at ${n}`] = {now, ...read(l)}; await P.snap(`days-${who}-${n}`); if (n) { const f = await openFilters(p); r[`at ${n}`].reopened = `${f.slider.now} box ${f.slider.box}`; await closeFilters(p); } }
            return r;
        });
    });

    // ================================================================== filters (Rule 8, v6)
    await part('filters', async (O, P, p) => {
        const W = await mainWorld(); await P.as(`${W.t}mg`, W.path); O.errors = W.errors;
        const F = isOMP ? 'Categories' : 'Section', [one, two] = isOMP ? ['Birds', 'Fish'] : ['Main', 'Archive']; const start = () => P.go(dash(W.path, '?currentViewId=active'));
        const other = isOPS ? 'All in production stage' : 'All in submission stage';
        await start(); O.all = brief(await readList(p)); O.published = (await openView(p, 'Published'), brief(await readList(p))); O.other = (await openView(p, other), brief(await readList(p)));
        await step(O, 'panel', async () => { await start(); const f = await openFilters(p); await P.snap('filters-panel', {}, true); await closeFilters(p); return f; });
        await step(O, 'one, two, one X', async () => {
            await start(); await openFilters(p); await tick(p, F, two); const t0 = Date.now(); const a = brief(await apply(p)); const asked = P.since(t0); await openFilters(p); await tick(p, F, one); const b = await apply(p); await P.snap('filters-two-values', {}, true); const names = await p.locator('main .bg-selection-light button').evaluateAll((e) => e.map((x) => x.textContent.trim()));
            const again = (await openFilters(p)).fields.find((x) => x.label.startsWith(F)); await closeFilters(p); await p.locator('main .bg-selection-light').filter({hasText: two}).getByRole('button').click(); const c = await settledList(p); await P.snap('filters-one-x'); await p.reload(); await ready(p); return {[two]: a, asked, both: brief(b), names, again, afterX: brief(c), reloaded: brief(await settledList(p))};
        });
        const set = async ({sec, days, phrase}) => { await start(); if (sec || days) { await openFilters(p); if (sec) await tick(p, F, one); if (days) await setDays(p, days); await apply(p); } if (phrase) await type(p, phrase); return settledList(p); };
        const walk = (key, what) => step(O, `switch: ${key}`, async () => {
            const r = {first: brief(await set(what))}; const slug = key.replace(/\W+/g, '-'); await P.snap(`filters-switch-${slug}-1`);
            for (const v of ['Published', other]) { const l = await openView(p, v); r[v] = {...brief(l), badge: await badge(p, v)}; await P.snap(`filters-switch-${slug}-${v.split(' ')[0]}`, {}, key === 'all three'); }
            const f = await openFilters(p); r.panelThere = {fields: f.fields.filter((x) => x.label.startsWith(F)), days: f.slider.now}; await closeFilters(p);
            r.back = {...brief(await openView(p, 'Active submissions')), badge: await badge(p, 'Active submissions')}; await P.snap(`filters-switch-${slug}-back`); return r;
        });
        await walk('none', {}); await walk('section', {sec: true}); await walk('days', {days: 1}); await walk('phrase', {phrase: 'Mainone'}); await walk('all three', {sec: true, days: 1, phrase: 'Mainone'});
        await step(O, 'dropped for good', async () => {
            const r = {}; await set({sec: true, days: 1}); await p.locator('main .bg-selection-light').filter({hasText: 'Days since'}).getByRole('button').click(); r.x = brief(await settledList(p)); r.xSwitched = brief(await openView(p, 'Published')); r.xBack = brief(await openView(p, 'Active submissions'));
            await type(p, 'Main'); r.beforeClear = brief(await readList(p)); await listClear(p).click(); r.cleared = brief(await settledList(p)); await P.snap('filters-list-clear', {}, true); r.clearedSwitched = brief(await openView(p, 'Published')); r.clearedBack = brief(await openView(p, 'Active submissions')); await p.reload(); await ready(p); r.clearedReload = brief(await settledList(p)); return r;
        });
        await step(O, 'phrase beside a filter, narrowed by both', async () => { const r = {}; await set({sec: true}); r.filter = tiny(await readList(p)); r.both = tiny(await type(p, 'Maintwo')); await p.reload(); await ready(p); r.reload = brief(await settledList(p)); return r; });
        await step(O, 'the panel\'s own "Clear Filters"', async () => {
            const r = {}; await set({sec: true, days: 1}); await openFilters(p); const t0 = Date.now(); await panelClear(p); r.asked = P.since(t0); const f = await readPanel(p); r.panelOpen = await win(p).count(); r.fields = {f: f.fields.filter((x) => x.label.startsWith(F)), days: f.slider.now}; await P.snap('filters-panel-cleared', {}, true); r.behind = brief(await readList(p));
            r.closed = brief(await closeFilters(p)); const g = await openFilters(p); r.reopened = {f: g.fields.filter((x) => x.label.startsWith(F)), days: g.slider.now}; await panelClear(p); r.applied = brief(await apply(p)); await p.reload(); await ready(p); r.reloaded = brief(await settledList(p)); return r;
        });
        const ways = {Close: () => win(p).getByRole('button', {name: 'Close', exact: true}).first().click(), Escape: () => p.keyboard.press('Escape'), 'a press beside': () => p.mouse.click(15, 500)}; // the panel's own ways out, one by one
        for (const [w, leave] of Object.entries(ways)) for (const caret of ['in the changed field', 'out of it']) await step(O, `left by ${w}, caret ${caret}`, async () => {
            await start(); await openFilters(p); await tick(p, F, one); const s = win(p).getByRole('slider'); await s.focus(); await s.press('PageUp'); if (caret === 'out of it') await win(p).locator('h1, h2').first().click(); const n = P.dialogs.length; const t0 = Date.now(); await leave(); await sleep(1200);
            const open = await win(p).count(); const asks = await p.locator('[role=dialog]:visible, [role=alertdialog]:visible').allInnerTexts().then((x) => x.map((y) => flat(y, 160))); if (open) { await P.snap(`filters-left-${w.replace(/\W+/g, '')}-stays`); await closeFilters(p); }
            const l = brief(await settledList(p)); const g = await openFilters(p); await closeFilters(p); return {closed: !open, asks: open ? asks : [], dialogs: P.dialogs.slice(n), asked: P.since(t0), list: l, reopened: {f: g.fields.filter((x) => x.label.startsWith(F)), days: g.slider.now}};
        });
        await step(O, 'as the Section Editor', async () => {
            await P.as(`${W.t}se`, W.path); await start(); const r = {all: tiny(await readList(p))}; await openFilters(p); await tick(p, F, one); r.applied = brief(await apply(p)); await P.snap('filters-se'); r.switched = brief(await openView(p, 'Assigned to me')); await openFilters(p); await panelClear(p); r.closedKeeps = brief(await closeFilters(p)); await listClear(p).click(); r.cleared = brief(await settledList(p)); return r;
        });
        if (!isOMP) await step(O, 'inactive and editor-only sections', async () => { await P.as(`${W.t}mg`, W.path); const r = {}; for (const s of ['Shut', 'Edonly']) { await start(); await openFilters(p); await tick(p, F, s); r[s] = brief(await apply(p)); await P.snap(`filters-section-${s}`); } return r; });
        await loc(p, 'Dashboard: a filter chip', p.locator('main .bg-selection-light').first());
    });

    // ================================================================== assigned (A22)
    await part('assigned', async (O, P, p) => {
        const W = await world('Assigned', (t) => [u(t, 'mg', ['manager'], 'Mia', 'Manager'), u(t, 'e1', ['sectionEditor'], 'Edone', 'First'), u(t, 'e2', ['sectionEditor'], 'Edtwo', 'Second'), u(t, 'au', ['author'], 'Ada', 'Author'), ...(review ? [u(t, 'r1', ['externalReviewer'], 'Rex', 'One'), u(t, 'r2', ['externalReviewer'], 'Rae', 'Two')] : [])],
            {categories: [{path: 'birds', title: 'Birds'}, {path: 'fish', title: 'Fish'}], ...(isOMP ? {} : {sections: [{title: 'Main', abbrev: 'MAI'}, {title: 'Archive', abbrev: 'ARC'}]})});
        if (!W.ready) {
            const who = (...k) => ({participants: k.map((x) => ({username: `${W.t}${x}`, role: x === 'mg' ? 'manager' : 'sectionEditor'}))}); const place = (n) => (isOMP ? {} : {section: n ? 'ARC' : 'MAI'});
            const rounds = review ? {...toReview, reviewRounds: [{reviewers: [{username: `${W.t}r1`, status: 'completed'}, {username: `${W.t}r2`, status: 'accepted'}]}]} : {};
            await sub(W, 'One', 'au', {...who('mg', 'e1'), ...rounds, ...place(0), categories: ['birds']}); await sub(W, 'Two', 'au', {...who('e1'), ...rounds, ...place(0), categories: ['birds']}); await sub(W, 'Three', 'au', {...who('mg', 'e2'), ...rounds, ...place(1), categories: ['fish']}); await sub(W, 'Four', 'au', {...rounds, ...place(1), categories: ['fish']});
            await sub(W, 'Bare', 'au', place(0));
            if (review) {
                const rev = {decisions: [...toReview.decisions, 'requestRevisions'], reviewRounds: [{reviewers: [{username: `${W.t}r1`, status: 'completed'}]}]}; await sub(W, 'Revone', 'au', {...who('e1'), ...rev, ...place(0), categories: ['birds']}); await sub(W, 'Revtwo', 'au', {...who('e2'), ...rev, ...place(1), categories: ['fish']});
                for (const k of ['One', 'Two', 'Three', 'Four']) sql(app, `update review_assignments set date_due = now() - interval '3 days', date_response_due = now() - interval '5 days' where submission_id = ${W.subs[k]}`);
                const {legacyTabLoaded} = require(path.join(REPO, 'shared/playwright/support/legacy.js'));
                await P.as(`${W.t}au`, W.path); for (const k of ['Revone', 'Revtwo']) await step(O, `${k} revision uploaded`, async () => {
                    await P.go(cu(W.path, '/dashboard/mySubmissions?currentViewId=active')); await p.locator('main tbody tr').filter({hasText: `— ${k} paper`}).locator('button', {hasText: 'Submit revisions'}).first().click(); const d = p.getByRole('dialog').filter({has: p.locator('input[type=file]')}).last(); await d.locator('input[type=file]').first().waitFor({state: 'attached', timeout: T}); await idle(p);
                    const g = d.locator('select[id^="genreId"]'); if (await g.count()) await g.selectOption({label: isOMP ? 'Book Manuscript' : 'Article Text'}); await d.locator('input[type=file]').first().setInputFiles({name: `${k}.txt`, mimeType: 'text/plain', buffer: Buffer.from('revised')}); const wiz = p.getByRole('dialog').last(); const next = wiz.getByRole('button', {name: 'Continue', exact: true});
                    await p.waitForFunction(() => [...document.querySelectorAll('[role=dialog] button')].some((b) => /^\s*Continue\s*$/.test(b.innerText) && !b.disabled), null, {timeout: T}); await idle(p); await next.click(); await legacyTabLoaded(wiz, '2. Review Details'); await next.click(); await legacyTabLoaded(wiz, '3. Confirm'); await wiz.getByRole('button', {name: 'Complete', exact: true}).click(); await idle(p); await sleep(1200); return tiny(await readList(p));
                });
            }
            seeded(W);
        }
        O.errors = W.errors; O.subs = W.subs; await P.as(`${W.t}mg`, W.path); const views = (await viewNames(p)).filter((v) => !/^Start/.test(v)); O.views = views;
        const sweep = (key, fill) => step(O, key, async () => { const r = {}; await P.go(dash(W.path)); for (const v of views) { const all = (await P.go(dash(W.path)), await openView(p, v)); if (fill) { await openFilters(p); await fill(); const l = await apply(p); r[v] = {all: all.h1, ...brief(l)}; await P.snap(`assigned-${key.replace(/\W+/g, '-')}-${v.replace(/\W+/g, '-')}`); } else r[v] = tiny(all); } return r; });
        await sweep('no filter'); await sweep('Ed Two', () => pick(p, ASSIGNED, 'Edtwo', 'Edtwo')); await sweep('Ed One', () => pick(p, ASSIGNED, 'Edone', 'Edone'));
        await sweep('Categories Fish', () => tick(p, 'Categories', 'Fish')); if (!isOMP) await sweep('Section Archive', () => tick(p, 'Section', 'Archive')); await sweep('Days 1', () => setDays(p, 1));
    });

    // ================================================================== addr (A18)
    await part('addr', async (O, P, p) => {
        const W = await pagerWorld(); await P.as(`${W.t}mg`, W.path); const open = (who, q) => step(O, `${who} ${q}`, async () => { const n = P.dialogs.length; await P.go(dash(W.path, q)); const l = await settledList(p); const s = await P.snap(`addr-${who}-${q.replace(/\W+/g, '-').slice(0, 60)}`); return {h1: l.h1, url: l.url, box: l.box, chips: l.chips, rows: l.rows.slice(0, 3), notices: s.notices, dialogs: P.dialogs.slice(n)}; });
        const id = W.subs.Gamma;
        for (const q of ['?searchPhrase=Filler&daysInactive=1', '?searchPhrase=Filler', '?currentViewId=nosuch&searchPhrase=Filler&daysInactive=1', '?currentViewId=nosuch&searchPhrase=Filler', '?daysInactive=1', '?currentViewId=active&searchPhrase=Filler&daysInactive=1', '?currentViewId=active&searchPhrase=Filler', '?currentViewId=active&sortColumn=id&sortDirection=ascending']) await open('mg', q);
        await P.as(`${W.t}se`, W.path); for (const q of [`?currentViewId=needs-editor&searchPhrase=${id}&daysInactive=1`, `?currentViewId=needs-editor&searchPhrase=${id}`, `?currentViewId=declined&searchPhrase=${id}`, `?searchPhrase=${id}`, `?currentViewId=active&searchPhrase=${id}`, `?currentViewId=assigned-to-me&searchPhrase=Filler&daysInactive=1`]) await open('se', q);
    });

    // ================================================================== admin (Actors row, A9)
    await part('admin', async (O, P, p) => {
        for (const role of ['sectionEditor', 'reader']) await step(O, role, async () => {
            const W = await world(`Adm${role.slice(0, 1)}`, (t) => [u(t, 'mg', ['manager'], 'Mia', 'Manager'), u(t, 'se', ['sectionEditor'], 'Sol', 'Sectioneditor'), u(t, 'au', ['author'], 'Ada', 'Author'), {username: 'admin', roles: [role]}], isOMP ? {} : {sections: [{title: 'Main', abbrev: 'MAI'}, {title: 'Archive', abbrev: 'ARC'}]});
            const r = {}; const look = async (n) => { await P.as('admin', W.path); await P.go(dash(W.path)); const l = await readList(p); const has = await p.locator('main').getByRole('button', {name: 'Filters', exact: true}).count(); let f = null; if (has) { f = await openFilters(p); f.typed = await suggest(p, ASSIGNED, 'Sol').catch((e) => flat(e.message, 100)); await P.snap(`admin-${role}-${n}`); await closeFilters(p); } return {h1: l.h1, url: l.url, labels: f && f.labels, typed: f && f.typed}; };
            if (!W.ready) {
                await sub(W, 'Mine', 'au', role === 'sectionEditor' ? {participants: [{username: 'admin', role: 'sectionEditor'}]} : {}); await sub(W, 'Other', 'au', {participants: [{username: `${W.t}se`, role: 'sectionEditor'}]}); r.asManager = await look('manager');
                // "Remove Role" on the admin's own row of Users & Roles, as a person ends the manager role
                await P.go(cu(W.path, '/management/settings/access')); await p.locator('tr').filter({hasText: /\badmin\b/}).first().locator('button').last().click(); await p.getByRole('menuitem', {name: /^Edit$/}).first().click(); await p.waitForURL(/settings\/user\/\d+/); await idle(p); const row = p.locator('tr').filter({hasText: /manager/i}).filter({has: p.getByRole('button', {name: /Remove Role/i})}).first(); await row.waitFor(); await row.getByRole('button', {name: /Remove Role/i}).click(); await sleep(600);
                await p.locator('[role="dialog"]:visible').filter({hasText: /Remove Role/i}).last().getByRole('button', {name: /^Remove Role$/i}).click(); await idle(p); await sleep(1200); seeded(W);
            }
            r.roles = sql(app, `select string_agg(ug.role_id::text, ',') from user_user_groups x join user_groups ug using (user_group_id) join users us on us.user_id = x.user_id where us.username = 'admin' and ug.context_id = ${ctxId(W.path)} and (x.date_end is null or x.date_end > now())`).trim(); r.without = await look('without'); return r;
        });
    });

    // ================================================================== lists (A10: the same pager elsewhere)
    await part('lists', async (O, P, p) => {
        const many = Array.from({length: 34}, (_, i) => i);
        const W = await world('Lists', (t) => [u(t, 'mg', ['manager'], 'Mia', 'Manager'), u(t, 'au', ['author'], 'Ada', 'Author'), ...many.map((i) => u(t, `r${i}`, [review ? 'externalReviewer' : 'reader'], `Rev${i}`, 'Many'))],
            {institutions: many.map((i) => ({name: `Institute ${i}`})), enableAnnouncements: true, announcements: many.map((i) => ({title: `News ${i}`})), enableDois: true, doiPrefix: '10.1234'});
        if (!W.ready) { if (review) await sub(W, 'Inreview', 'au', {...toReview, reviewRounds: [{reviewers: []}]}); for (const i of many) await sub(W, `Pub${i}`, 'au', {published: true}); seeded(W); }
        O.errors = W.errors; const names = async (name) => { await idle(p); await sleep(1200); await P.snap(`lists-${name}`); return p.locator('nav.pkpPagination, nav[aria-label="View additional pages"]').evaluateAll((n) => n.filter((x) => x.getClientRects().length).map((x) => [...x.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || b.innerText.trim()).join(' | '))); };
        await P.as(`${W.t}mg`, W.path); const visit = (key, url, then) => step(O, key, async () => { const st = await P.go(cu(W.path, url)); if (then) await then(); return {st, pagers: await names(key.replace(/\W+/g, '-'))}; });
        await visit('users', '/management/settings/access'); await visit('institutions', '/management/settings/institutions'); await visit('announcements', '/management/settings/announcements'); await visit('dois', '/dois');
        if (isOMP) await visit('catalog', '/manageCatalog');
        if (review) await visit('add reviewer', `/dashboard/editorial?workflowSubmissionId=${W.subs.Inreview}`, async () => { await p.getByRole('button', {name: 'Add Reviewer', exact: true}).first().click(); await sleep(2500); });
        await step(O, 'jobs', async () => { await P.as('admin', W.path); const st = await P.go(app.url('/index.php/index/en/admin/jobs')); return {st, queued: sql(app, 'select count(*) from jobs').trim(), pagers: await names('jobs')}; });
    });
});
