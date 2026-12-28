// U22 claim check on stable-3_5_0, chunk K1: the menu group, the views, the row, search and
// filters, "View" (spec lines/stable-3_5_0/docs/specs/U22-my-submissions.md: Purpose, Actors rows
// 1-3, Rules 1, 2, 4, 5, 8, Settings, Cross-feature; register A4, OMP1, OPS1, retired A3, A6).
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U22-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <ojs|omp|ops> \
//     lines/stable-3_5_0/shared/playwright/checks/U22-stable-3_5_0/K1/k1.js
//
// PROBE_RUN (s1, s2) names every record and the state file. PART= narrows to a comma list of:
//   seed     the scratch contexts below (once per PROBE_RUN; RESEED=1 seeds again)
//   sched    Rule 2, v2: the manager schedules and publishes on the screens; the author's rows
//   list     Rules 1, 2, 4: every view, heading, badge, bubble, sorting by ID, the other journal
//   search   Rule 5, v4: shared word, full title, own word, no word, part of a word, name, ID
//   filters  Rule 5, v3, A4, OMP1: the fields per account and context, each choice applied
//   view     Rule 8: the panel, its address, bookmark, shared address, "Close", unsaved text
//   roles    Actors row 1, Rule 1: landing, menu groups, the typed address, one account per role
//   roster   the same address typed by the seeded accounts of publicknowledge (read-only)
//   french   A6 (retired): raw codes on the seeded journal's list in French
//   editors  Rule 5, A4: the Filters fields of an Editor and a Production editor who also hold
//            Author (OJS, OMP), in a context of its own (E), which the part seeds itself
//   paging   Rule 4: an author with 31 submissions, the two pages of the list, in a context of its
//            own (P), which the part seeds itself
//   menu     v1: "Start A New Submission" pressed, then "Disable Submissions" on (runs last)
// Default: all, in that order. No other script or env is needed. No assertions: the reader judges.
// Facts: k1-facts-<run>-<app>.json; snapshots <part>-*-<run>-<app>.json.
//
// Seed: A (roles, stages, search), B (the same author's second journal), F (three sections or two
// series, categories), N (one section, no category, no issue; closed to submissions by `menu`).
'use strict';

const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql, rawKeys} = require('../../../probe');

const T = 30_000;
const RUN = process.env.PROBE_RUN || 'r0';
const PARTS = (process.env.PART || 'seed,sched,list,search,filters,view,roles,roster,french,editors,paging,menu').split(',');
const on = (p) => PARTS.includes(p);
const T0 = Date.now();
const log = (...a) => console.log(`[k1 ${RUN} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const strip = (u) => (u || '').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '').replace(/csrfToken=[^&]+/, '');

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const review = !isOPS;
    const statePath = outFile('k1-state.json');
    const S = fs.existsSync(statePath) && process.env.RESEED !== '1' ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : {};
    const save = () => fs.writeFileSync(statePath, JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('k1-facts', {[k]: v}, {merge: true}); log(`[${app.name} ${k}]`, JSON.stringify(v).slice(0, 700)); };
    const cu = (ctx, p = '') => app.url(`/index.php/${ctx}${p}`);
    const pagesDir = path.join(app.suiteDir, 'pages');
    const sharedPages = path.resolve(__dirname, '../../../pages');

    async function person(label) {
        const b = await launch(app);
        const P = {label, page: b.page, close: b.close, traffic: [], dialogs: []};
        P.page.on('dialog', (d) => { P.dialogs.push(`${d.type()}: ${flat(d.message(), 200)}`); d.accept().catch(() => {}); });
        P.page.context().on('response', (r) => {
            if (r.status() >= 400 || /\/api\/v1\//.test(r.url())) P.traffic.push({at: Date.now(), t: `${r.request().method()} ${r.status()} ${strip(r.url()).replace(/^\/index\.php\//, '').slice(0, 260)}`, s: r.status()});
        });
        P.since = (t0) => P.traffic.filter((x) => x.at >= t0 && !/_i18n/.test(x.t)).map((x) => x.t);
        P.bad = (t0 = 0) => P.traffic.filter((x) => x.at >= t0 && x.s >= 400).map((x) => x.t);
        P.as = async (user, ctx) => { await signIn(P.page, user, ctx ? {contextPath: ctx} : {}); await idle(P.page).catch(() => {}); };
        P.go = async (url) => { const r = await P.page.goto(url).catch((e) => ({err: flat(e.message, 200)})); await idle(P.page).catch(() => {}); await sleep(400); return r && r.status ? r.status() : r && r.err; };
        P.snap = async (name, extra = {}, png = false) => {
            let s; try { s = await screen(P.page); } catch (e) { s = {url: P.page.url(), error: flat(e.message, 200)}; }
            record(name, Object.assign(s, extra));
            if (png) await shot(P.page, name).catch(() => {});
            return s;
        };
        return P;
    }
    async function part(name, fn) {
        if (!on(name)) return;
        log(`== ${name}`);
        const O = {};
        try { await fn(O); } catch (e) {
            log(`[${name} FAILED]`, String(e.stack || e).split('\n').slice(0, 6).join(' | '));
            O.FAILED = flat(e.message, 500);
        }
        fact(name, O);
    }
    // One step of a part: a failure is written down and the part goes on.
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
            const chips = [...main.querySelectorAll('.bg-selection-light')].filter((c) => !c.closest('table')).map((c) => t(c.innerText));
            return {
                url: location.pathname + location.search,
                h1: t((main.querySelector('h1') || {}).innerText),
                head: table ? [...table.querySelectorAll('thead th')].map((th) => t(th.textContent)) : null,
                rows: table ? [...table.querySelectorAll('tbody tr')].map((tr) => {
                    const bubble = tr.children[2] && [...tr.children[2].querySelectorAll('*')].find((e) => /bg-|badge/i.test(String(e.className)));
                    return {cells: [...tr.children].map((td) => t(td.innerText)), buttons: [...tr.querySelectorAll('button, a')].map((b) => t(b.innerText || b.getAttribute('aria-label'))),
                        bubble: bubble ? getComputedStyle(bubble).backgroundColor : null};
                }) : [],
                chips,
                text: table ? null : t(main.innerText).slice(0, 400),
            };
        });
    }
    // The side menu, group by group: folded groups are in the DOM too, so textContent.
    async function readNav(page) {
        return page.evaluate(() => {
            const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const nav = document.querySelector('#app-nav');
            if (!nav) return null;
            const out = [];
            let cur = null;
            for (const a of nav.querySelectorAll('[aria-controls], a')) {
                if (a.hasAttribute('aria-controls')) { cur = {group: t(a.textContent), open: a.getAttribute('aria-expanded'), items: []}; out.push(cur); continue; }
                if (a.closest('[aria-controls]')) continue;
                const region = a.closest('[role=region]');
                if (region && cur) cur.items.push(t(a.textContent)); else out.push({link: t(a.textContent)});
            }
            return out;
        });
    }
    const short = (l) => ({url: l.url, h1: l.h1, rows: l.rows.map((r) => r.cells.join(' | ')), ...(l.chips && l.chips.length ? {chips: l.chips} : {}), ...(l.text ? {text: l.text} : {})});
    const viewLink = (page, name) => page.locator('#app-nav a').filter({has: page.getByText(name, {exact: true})}).last();
    const group = (page) => page.locator('#app-nav a').filter({has: page.getByText('My Submissions as Author', {exact: true})}).first();
    async function openView(page, name) {
        const link = viewLink(page, name);
        if (!(await link.isVisible().catch(() => false))) { await group(page).click(); await sleep(400); }
        await link.click({timeout: 15_000});
        await idle(page).catch(() => {}); await sleep(500);
        return readList(page);
    }
    async function search(page, phrase) {
        const box = page.getByRole('searchbox', {name: /Search submissions, ID/}).first();
        await box.click({timeout: 15_000}); await box.fill('');
        if (phrase) await box.pressSequentially(phrase, {delay: 15});
        await box.press('Enter'); await idle(page).catch(() => {}); await sleep(600);
        return readList(page);
    }
    const win = (page) => page.getByRole('dialog').filter({has: page.getByRole('button', {name: 'Apply Filters', exact: true})}).last();
    async function openFilters(page) {
        await page.locator('main').first().getByRole('button', {name: 'Filters', exact: true}).first().click({timeout: 15_000});
        await win(page).getByRole('button', {name: 'Apply Filters', exact: true}).waitFor({timeout: T});
        await idle(page).catch(() => {}); await sleep(500);
        return win(page).evaluate((d) => {
            const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const vis = (e) => e.getClientRects().length > 0;
            const sliders = [...d.querySelectorAll('[role=slider]')].map((x) => ({label: t((document.getElementById(x.getAttribute('aria-labelledby')) || {}).innerText), kind: 'slider', text: `${x.getAttribute('aria-valuemin')} to ${x.getAttribute('aria-valuemax')}, now ${x.getAttribute('aria-valuenow')}`}));
            return [...d.querySelectorAll('.pkpFormField')].filter(vis).map((f) => ({
                label: t((f.querySelector('legend, .pkpFormFieldLabel, label') || {}).innerText), kind: String(f.className).replace(/pkpFormField\b/g, '').trim().slice(0, 80),
                options: [...f.querySelectorAll('input[type=checkbox]')].map((b) => `${b.checked ? '[x] ' : ''}${t((b.closest('label') || b.parentElement).innerText)}`), text: t(f.innerText).slice(0, 200)})).concat(sliders);
        });
    }
    async function closeFilters(page) { await win(page).getByRole('button', {name: 'Close', exact: true}).first().click({timeout: 15_000}); await sleep(700); await idle(page).catch(() => {}); }
    async function apply(page) { await win(page).getByRole('button', {name: 'Apply Filters', exact: true}).click(); await sleep(700); await idle(page).catch(() => {}); await sleep(400); return readList(page); }
    const field = (page, label) => win(page).locator('.pkpFormField').filter({has: page.locator('legend, label, .pkpFormFieldLabel').filter({hasText: new RegExp(`^\\s*${label}`)})}).first();
    // What an autosuggest field offers for a typed text.
    async function suggest(page, label, text) {
        const input = field(page, label).locator('input:not([type=checkbox])').first();
        await input.click(); await input.fill(''); await input.pressSequentially(text, {delay: 30});
        await sleep(1200); await idle(page).catch(() => {});
        return page.locator('.autosuggest__results-item:visible').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
    }
    const panel = (page) => page.getByRole('dialog').filter({has: page.locator('[data-cy="sidemodal-header"]')}).first();
    async function dialogs(page) {
        return page.evaluate(() => [...document.querySelectorAll('[role=dialog]')].filter((d) => d.getClientRects().length).map((d) => ({
            heads: [...d.querySelectorAll('h1,h2')].map((h) => h.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 5), text: d.innerText.replace(/\s+/g, ' ').trim().slice(0, 260)})));
    }
    async function closePanel(page) {
        // an "Error" window over the panel is answered first
        const ok = page.getByRole('dialog', {name: 'Error', exact: true}).getByRole('button', {name: 'OK', exact: true});
        for (let i = 0; i < 3 && (await ok.count()); i++) { await ok.first().click().catch(() => {}); await sleep(700); }
        await panel(page).getByRole('button', {name: 'Close', exact: true}).first().click({timeout: 15_000});
        await page.locator('[data-cy="sidemodal-header"]').waitFor({state: 'detached', timeout: 15_000}).catch(() => {});
        await idle(page).catch(() => {}); await sleep(700);
    }

    // ================================================================== seed
    if (on('seed') && !S.A) await part('seed', async (O) => {
        const t = tag('u22vk1');
        const U = (k) => `${t}${k}`;
        const u = (k, roles, g, f) => ({username: U(k), roles, givenName: g, familyName: f});
        const spec = (s, name, users, more = {}) => ({tag: `${t}${s}`, context: {name: `U22 K1 ${name} ${t}`, acronym: 'U22K1', contactName: 'K1 Contact', contactEmail: `${t}c@mail.test`}, users, ...more});
        const assistant = isOPS ? 'editorialBoardMember' : 'copyeditor';
        Object.assign(S, {t, subs: {}, errors: {}, A: `${t}a`, B: `${t}b`, F: `${t}f`, N: `${t}n`});
        const oneSection = isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: 'ART'}]};
        const usersA = [u('au', ['author'], 'Ada', 'Author'), u('co', ['author'], 'Cy', 'Coauthor'), u('a2', ['author'], 'Bob', 'Second'), u('fi', ['author'], 'Fay', 'Finder'),
            u('ma', ['manager', 'author'], 'Mia', 'Managerauthor'), u('sa', ['sectionEditor', 'author'], 'Sam', 'Seauthor'), u('aa', [assistant, 'author'], 'Ace', 'Assistantauthor'),
            u('mg', ['manager'], 'Max', 'Manager'), u('se', ['sectionEditor'], 'Sol', 'Sectioneditor'), u('as', [assistant], 'Asa', 'Assistant'), u('rd', ['reader'], 'Rea', 'Reader')];
        if (review) usersA.push(u('ed', ['editor'], 'Eve', 'Editor'), u('ar', ['author', 'externalReviewer'], 'Ari', 'Authorreviewer'), u('rv', ['externalReviewer'], 'Rex', 'Reviewer'), u('tr', ['translator'], 'Tia', 'Translator'));
        if (isOMP) usersA.push(u('ve', ['volumeEditor'], 'Vic', 'Volumeeditor'), u('ca', ['chapterAuthor'], 'Cal', 'Chapterauthor'), u('ir', ['internalReviewer'], 'Ira', 'Internal'));
        if (isOJS) usersA.push(u('sm', ['subscriptionManager'], 'Sue', 'Subscriptions'));
        await app.api.createContext(spec('a', 'A', usersA, {...oneSection, ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2027}]} : {})}));
        save();
        const sub = async (key, ctx, who, more = {}) => {
            try { S.subs[key] = (await app.api.createSubmission({tag: `${t}${key.toLowerCase()}`.slice(0, 32), context: S[ctx], submitter: U(who), title: `${key} paper`, abstract: 'Plain text.', ...more})).submissionId; }
            catch (e) { S.errors[key] = flat(e.message, 300); }
            save();
        };
        const toCopy = {decisions: ['skipExternalReview']}, toProd = {decisions: ['skipExternalReview', 'sendToProduction']};
        await sub('Draft', 'A', 'au', {submitted: false});
        await sub('Queued', 'A', 'au');
        await sub('Coauth', 'A', 'au', {participants: [{username: U('co'), role: 'author'}]});
        await sub('Other', 'A', 'a2');
        await sub('MgOwn', 'A', 'ma');
        await sub('Declined', 'A', 'au', {decisions: [isOPS ? 'decline' : 'initialDecline']});
        if (review) {
            await sub('InReview', 'A', 'au', {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: U('rv'), status: 'accepted'}]}]});
            await sub('AskedRev', 'A', 'au', {decisions: ['sendExternalReview', 'requestRevisions'], reviewRounds: [{reviewers: [{username: U('rv'), status: 'accepted'}]}]});
            for (const k of ['CopySched', 'CopyPubl']) await sub(k, 'A', 'au', toCopy);
            for (const k of ['ProdSched', 'ProdPubl', 'ProdQueued']) await sub(k, 'A', 'au', toProd);
            await sub('CopyQueued', 'A', 'au', toCopy);
        } else for (const k of ['ProdSched', 'ProdPubl']) await sub(k, 'A', 'au');
        if (isOMP) await sub('Internal', 'A', 'au', {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: [{username: U('ir'), status: 'accepted'}]}]});
        // search: two titles share "Quokka"; no tag in any title
        await sub('S1', 'A', 'fi', {title: 'Quokka habitat survey', abstract: 'Marsupial notes.'});
        await sub('S2', 'A', 'fi', {title: 'Quokka migration diary', abstract: 'Island walks.'});
        await sub('S3', 'A', 'fi', {title: 'Lichen growth atlas', abstract: 'Rock crusts.'});
        await sub('S4', 'A', 'fi', {title: 'Quokka closed file', abstract: 'Ended.', decisions: [isOPS ? 'decline' : 'initialDecline']});
        await app.api.createContext(spec('b', 'B', [{username: U('au'), roles: ['author']}, u('nr', ['reader'], 'Nor', 'Outside')], oneSection)); save();
        await sub('ElseWhere', 'B', 'au');
        const cats = {categories: [{path: 'birds', title: 'Birds'}, {path: 'fish', title: 'Fish'}]};
        await app.api.createContext(spec('f', 'F', [u('fa', ['author'], 'Flo', 'Filter'), u('fm', ['manager'], 'Fin', 'Manager'), u('fo', ['manager', 'author'], 'Fox', 'Managerauthor')],
            {...cats, ...(isOMP ? {series: [{path: 'one', title: 'Series One'}, {path: 'two', title: 'Series Two'}]} : {sections: [{title: 'Active', abbrev: 'ACT'}, {title: 'Inactive', abbrev: 'INA', isInactive: true}, {title: 'EdOnly', abbrev: 'EDO', editorRestricted: true}]}),
                ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2027}]} : {})})); save();
        for (const [k, more] of isOMP ? [['InOne', {series: 'one'}], ['InTwo', {series: 'two'}]] : [['InActive', {section: 'ACT'}], ['InInactive', {section: 'INA'}], ['InEdOnly', {section: 'EDO'}]]) await sub(k, 'F', 'fa', more);
        await sub('InBirds', 'F', 'fa', {metadata: {categories: ['birds']}});
        if (S.errors.InBirds) await sub('InBirds', 'F', 'fa', {categories: ['birds']});
        await app.api.createContext(spec('n', 'N', [u('na', ['author'], 'Nia', 'Author'), u('nm', ['manager'], 'Ned', 'Manager'), u('no', ['manager', 'author'], 'Noa', 'Managerauthor'), u('ns', ['sectionEditor', 'author'], 'Nat', 'Seauthor'),
            u('nx', [assistant, 'author'], 'Nik', 'Assistantauthor'), u('nd', ['reader'], 'Nel', 'Reader'), {username: 'admin', roles: ['author']}])); save();
        await sub('NOwn', 'N', 'na');
        Object.assign(O, {t, subs: S.subs, errors: S.errors});
        S.seeded = true; save();
    });
    if (!S.A) { log('no state: run PART=seed first'); return; }
    const U = (k) => `${S.t}${k}`;

    // ================================================================== sched (Rule 2, v2)
    await part('sched', async (O) => {
        const M = await person('mg'), A = await person('au');
        try {
            await M.as(U('mg'), S.A); await A.as(U('au'), S.A);
            O.navBefore = await readNav(A.page);
            const jobs = review ? [['CopySched', true], ['ProdSched', true], ['CopyPubl', false], ['ProdPubl', false]] : [['ProdSched', true], ['ProdPubl', false]];
            const p = M.page;
            for (const [k, future] of jobs) await step(O, k, async () => {
                const id = S.subs[k], r = {};
                if (isOPS) {
                    const X = require(path.join(pagesDir, 'PublicationPages.js'));
                    await X.openWorkflow(p, S.A, id);
                    const sc = new X.PublicationScreen(p);
                    await sc.openPage('Preprint entry');
                    if (future) await X.saveDatePosted(sc, '2031-01-01');
                    await M.snap(`sched-${k}-1-entry`);
                    await X.postPreprint(p, {after: future ? 'Unschedule' : 'Unpost'});
                } else {
                    const {PublishScreen} = require(path.join(pagesDir, 'PublishSchedulePages.js'));
                    const sc = new PublishScreen(p, S.A);
                    await sc.gotoEditorial(id);
                    if (isOJS) {
                        await sc.selectPage('Title & Abstract');
                        await sc.pressPublishAndPickIssue(future ? 'Vol. 2 No. 1 (2027)' : 'Vol. 1 No. 1 (2025)');
                        await M.snap(`sched-${k}-1-window`);
                        r.window = flat(await sc.confirmationBody().innerText(), 300);
                        await sc.confirmPublishing(future ? 'Schedule For Publication' : 'Publish');
                    } else {
                        const X = require(path.join(pagesDir, 'PublicationPages.js'));
                        if (future) { await X.saveCatalogEntryDatePublished(p, '2031-01-01'); await M.snap(`sched-${k}-1-entry`); await X.scheduleShownVersion(p); }
                        else { await sc.selectPage('Title & Abstract'); await sc.publish('Published'); }
                    }
                }
                await idle(p); await sleep(600);
                r.status = flat(await p.locator('[data-cy="workflow-controls-left"]').innerText().catch(() => null), 120);
                await M.snap(`sched-${k}-2-after`);
                return r;
            });
            await A.page.reload(); await idle(A.page);
            O.navAfter = await readNav(A.page);
            for (const v of ['Active submissions', 'Scheduled for publication', 'Published']) await step(O, v, async () => { const l = await openView(A.page, v); await A.snap(`sched-author-${v.split(' ')[0]}`, {}, true); return short(l); });
        } finally { await M.close(); await A.close(); }
    });

    // ================================================================== list (Rules 1, 2, 4; Actors row 2)
    await part('list', async (O) => {
        const P = await person('au');
        try {
            const p = P.page;
            await P.as(U('au'), S.A);
            O.landing = short(await readList(p)); O.nav = await readNav(p);
            await P.snap('list-01-landing', {}, true);
            const names = (O.nav.find((g) => g.group === 'My Submissions as Author') || {items: []}).items.map((x) => x.replace(/^\d+\s*/, '')).filter((x) => !/^Start/.test(x));
            O.names = names; O.views = {};
            for (const n of names) await step(O.views, n, async () => {
                const l = await openView(p, n); await P.snap(`list-02-${n.replace(/\W+/g, '-')}`);
                return {...short(l), head: l.head, buttons: l.rows.map((r) => r.buttons.join(',')), bubbles: l.rows.map((r) => `${r.cells[2]}: ${r.bubble}`), badge: flat(await viewLink(p, n).textContent())};
            });
            await step(O, 'sort', async () => {
                await openView(p, 'Active submissions');
                const out = [], head = p.locator('main thead th').first();
                for (let i = 0; i < 3; i++) {
                    await head.locator('button, a').first().click({timeout: 10_000}).catch(() => head.click());
                    await idle(p); await sleep(500);
                    const l = await readList(p); out.push({url: l.url, ids: l.rows.map((r) => r.cells[0])});
                }
                out.push({otherHeaderControls: await p.locator('main thead th').evaluateAll((els) => els.map((e) => `${e.textContent.replace(/\s+/g, ' ').trim()}: ${e.querySelectorAll('button, a').length}`))});
                return out;
            });
            // the co-author and the other author of the same journal; the author's second journal
            for (const [k, ctx] of [['co', 'A'], ['a2', 'A'], ['au', 'B']]) await step(O, `${k}@${ctx}`, async () => { await P.as(U(k), S[ctx]); const l = await readList(p); await P.snap(`list-03-${k}-${ctx}`); return short(l); });
            await loc(p, 'My Submissions group (sidebar)', group(p));
        } finally { await P.close(); }
    });

    // ================================================================== search (Rule 5, v4)
    await part('search', async (O) => {
        const P = await person('fi');
        try {
            const p = P.page;
            await P.as(U('fi'), S.A);
            O.before = short(await readList(p));
            const terms = {shared: 'Quokka', full: 'Quokka habitat survey', twoTitles: 'habitat Lichen', own: 'Lichen', none: 'Zeppelin', noneAndOne: 'Zeppelin atlas', part: 'uokk', prefix: 'Quok', lower: 'quokka',
                otherViews: 'closed', familyName: 'Finder', id: String(S.subs.S3), otherAuthor: 'Queued', abstractWord: 'Marsupial', quoted: '"Quokka habitat"'};
            for (const [k, q] of Object.entries(terms)) await step(O, k, async () => { const l = await search(p, q); await P.snap(`search-${k}`); return {q, ...short(l), badge: flat(await viewLink(p, 'Active submissions').textContent())}; });
            await step(O, 'reload', async () => { await search(p, 'Lichen'); await p.reload(); await idle(p); await sleep(500); const l = await readList(p); return {...short(l), box: await p.getByRole('searchbox').first().inputValue()}; });
            await step(O, 'viewChange', async () => { const l = await openView(p, 'Declined'); return {...short(l), box: await p.getByRole('searchbox').first().inputValue()}; });
            await step(O, 'clearButton', async () => { await openView(p, 'Active submissions'); await search(p, 'Lichen'); const b = p.locator('main').getByRole('button', {name: /clear/i}); const n = await b.count(); if (n) { await b.first().click(); await idle(p); await sleep(500); } return {n, ...short(await readList(p))}; });
            await loc(p, 'search box above the list', p.getByRole('searchbox', {name: /Search submissions, ID/}));
        } finally { await P.close(); }
    });

    // ================================================================== filters (Rule 5, v3, A4, OMP1)
    await part('filters', async (O) => {
        const P = await person('filters'), p = P.page;
        try {
            // the fields each account finds
            const at = async (k, ctx, name) => { await P.as(k === 'admin' ? 'admin' : U(k), S[ctx]); await P.go(cu(S[ctx], '/dashboard/mySubmissions')); const f = await openFilters(p); await P.snap(name); await closeFilters(p); return f; };
            // the Site Administrator keeps only Author in N: the enrolment's manager role is ended in the database, as "Remove Role" leaves it
            await step(O, 'adminRoles', async () => {
                const g = "SELECT ug.user_group_id FROM user_groups ug WHERE ug.role_id = 16 AND ug.context_id = " + `(SELECT ${app.contextTables.id} FROM ${app.contextTables.table} WHERE path = '${S.N}')`;
                sql(app, `UPDATE user_user_groups SET date_end = now() - interval '1 day' WHERE date_end IS NULL AND user_id = (SELECT user_id FROM users WHERE username = 'admin') AND user_group_id IN (${g})`);
                return sql(app, `SELECT ug.role_id, uug.date_end FROM user_user_groups uug JOIN user_groups ug USING (user_group_id) WHERE uug.user_id = (SELECT user_id FROM users WHERE username = 'admin') AND ug.context_id = (SELECT ${app.contextTables.id} FROM ${app.contextTables.table} WHERE path = '${S.N}')`);
            });
            for (const k of ['na', 'no', 'ns', 'nx', 'admin']) await step(O, `N ${k}`, () => at(k, 'N', `filters-N-${k}`));
            if (isOJS) await step(O, 'N issues none', async () => {
                await P.as(U('na'), S.N); await openFilters(p);
                const r = {}; for (const q of ['Vol', 'Vol. 7', '2027', 'Later']) r[q] = await suggest(p, 'Issues', q);
                await P.snap('filters-N-issues-typed-none'); r.text = flat(await field(p, 'Issues').innerText()); await closeFilters(p); return r;
            });
            if (isOJS) await step(O, 'N issue created', async () => {
                await P.as(U('nm'), S.N);
                await require(path.join(pagesDir, 'PublicationMetadataPages.js')).createIssue(p, S.N, {volume: '7', number: '1', year: '2027', title: 'Later'});
                await P.snap('filters-N-issue-created');
                await P.as(U('na'), S.N); const f = await openFilters(p); const r = {fields: f}; for (const q of ['Vol', 'Vol. 7', '2027', 'Later']) { r[q] = await suggest(p, 'Issues', q); await P.snap(`filters-N-issues-typed-one-${q.replace(/\W+/g, '')}`); }
                await closeFilters(p); return r;
            });
            await step(O, 'F fo', () => at('fo', 'F', 'filters-F-fo'));
            await step(O, 'F fm dashboard', async () => { await P.as(U('fm'), S.F); await P.go(cu(S.F, '/dashboard/editorial')); const f = await openFilters(p); await P.snap('filters-F-fm-dashboard'); await closeFilters(p); return f; });
            await step(O, 'F fa', () => at('fa', 'F', 'filters-F-fa'));
            const url = cu(S.F, '/dashboard/mySubmissions');
            O['F list'] = short(await readList(p));
            if (!isOMP) for (const s of ['Active', 'Inactive', 'EdOnly']) await step(O, `F section ${s}`, async () => {
                await P.go(url); await openFilters(p);
                await field(p, 'Section').getByRole('checkbox', {name: s, exact: true}).check({force: true});
                const l = await apply(p); await P.snap(`filters-F-section-${s}`); return short(l);
            });
            await step(O, 'F two choices, then the chips', async () => {
                await P.go(url); await openFilters(p);
                const f = field(p, 'Categories');
                const box = f.getByRole('checkbox', {name: 'Birds', exact: true});
                const r = {};
                if (await box.count()) await box.check({force: true});
                else { r.offered = await suggest(p, 'Categories', 'Bir'); await p.locator('[role=option]:visible').filter({hasText: 'Birds'}).first().click(); }
                const l = await apply(p); r.applied = short(l); await P.snap('filters-F-category', {}, true);
                r.reload = await (async () => { await p.reload(); await idle(p); await sleep(500); return short(await readList(p)); })();
                const rm = p.locator('main .bg-selection-light button').first();
                r.removeName = flat(await rm.textContent().catch(() => null));
                await rm.click({timeout: 10_000}); await idle(p); await sleep(600); r.afterRemove = short(await readList(p));
                return r;
            });
            await step(O, 'F days', async () => {
                await P.go(url); await openFilters(p);
                const sl = win(p).getByRole('slider').first();
                await sl.focus(); await sl.press('ArrowRight'); await sleep(200);
                const f = flat(await win(p).innerText(), 300);
                const l = await apply(p); await P.snap('filters-F-days'); return {field: f, ...short(l)};
            });
            // the issue filter: what the box offers the author and a Journal Manager who also authors for a published
            // issue (Vol. 1) and one not yet published (Vol. 2, where the author's two scheduled articles stand, part
            // sched); then an offered issue applied on the view that holds its articles
            if (isOJS) await step(O, 'A issue', async () => {
                const r = {};
                for (const who of ['au', 'ma']) {
                    await P.as(U(who), S.A); await P.go(cu(S.A, '/dashboard/mySubmissions?currentViewId=scheduled')); await openFilters(p);
                    for (const q of ['Vol. 1', 'Vol. 2', '2025', '2027', 'Vol', 'Vol. 9']) { r[`${who} ${q}`] = await suggest(p, 'Issues', q); await P.snap(`filters-A-issue-${who}-${q.replace(/\W+/g, '')}`); }
                    await closeFilters(p);
                }
                await P.as(U('au'), S.A);
                for (const v of ['published', 'scheduled']) {
                    await P.go(cu(S.A, `/dashboard/mySubmissions?currentViewId=${v}`)); await openFilters(p); await suggest(p, 'Issues', 'Vol. 1');
                    await p.locator('.autosuggest__results-item:visible').first().click({timeout: 5000}); await sleep(400);
                    const l = await apply(p); await P.snap(`filters-A-issue-applied-${v}`); r[`applied on ${v}`] = short(l);
                }
                return r;
            });
            await step(O, 'F again', async () => { await P.as(U('fa'), S.F); return strip(p.url()); });
            await step(O, 'F clear', async () => {
                await P.go(url); await openFilters(p); await win(p).getByRole('checkbox', {name: 'Birds', exact: true}).check({force: true}); await apply(p);
                const again = await openFilters(p); await win(p).getByRole('button', {name: 'Clear Filters', exact: true}).click(); await sleep(500);
                const windowOpen = await win(p).count(); const l = windowOpen ? await apply(p) : await readList(p); await P.snap('filters-F-cleared'); return {again, windowOpen, ...short(l)};
            });
            // left with something changed: "Close" without "Apply Filters", then opened again; "Clear Filters"
            await step(O, 'F left unapplied', async () => {
                await P.go(url); const n = P.dialogs.length; await openFilters(p);
                const box = win(p).getByRole('checkbox').first();
                const which = (await box.count()) ? 'checkbox' : 'slider';
                if (which === 'checkbox') await box.check({force: true}); else { await win(p).getByRole('slider').first().press('ArrowRight'); }
                await closeFilters(p); const l = short(await readList(p)); const again = await openFilters(p); await P.snap('filters-F-reopened-after-close'); await closeFilters(p);
                return {which, asked: P.dialogs.slice(n), list: l, again};
            });
            await loc(p, '"Filters" button', p.locator('main').getByRole('button', {name: 'Filters', exact: true}));
        } finally { await P.close(); }
    });

    // ================================================================== view (Rule 8)
    await part('view', async (O) => {
        const P = await person('au'), p = P.page;
        const row = (t) => p.locator('main table tbody tr').filter({hasText: `— ${t}`}).first();
        const press = async (t) => { const t0 = Date.now(); await row(t).getByRole('button', {name: 'View', exact: true}).click({timeout: 15_000}); await p.locator('[data-cy="sidemodal-header"]').waitFor({timeout: T}); await idle(p); await sleep(1200); return {url: strip(p.url()), dialogs: await dialogs(p), bad: P.bad(t0)}; };
        const entry = async (label) => { await panel(p).getByRole('link', {name: label, exact: true}).first().click({timeout: 15_000}); await idle(p); await sleep(900); return {url: strip(p.url()), dialogs: await dialogs(p)}; };
        try {
            await P.as(U('au'), S.A);
            await step(O, 'plain', async () => {
                const r = {before: strip(p.url())}; r.open = await press('Queued paper'); await P.snap('view-01-open', {}, true);
                r.listBehind = (await readList(p)).rows.length;
                r.entry = await entry('Contributors'); await P.snap('view-02-entry'); O.address = p.url();
                await p.reload(); await idle(p); await sleep(1200); r.reload = {url: strip(p.url()), dialogs: await dialogs(p)};
                await closePanel(p); r.after = strip(p.url()); r.same = r.after === r.before; return r;
            });
            await step(O, 'sorted and searched', async () => {
                await openView(p, 'Active submissions'); await search(p, 'Queued');
                await p.locator('main thead th').first().locator('button, a').first().click().catch(() => {}); await idle(p); await sleep(500);
                const r = {before: strip(p.url()), rows: short(await readList(p)).rows}; r.open = (await press('Queued paper')).url; await closePanel(p);
                r.after = strip(p.url()); r.same = r.after === r.before; r.rowsAfter = short(await readList(p)).rows; return r;
            });
            // Back leaves for the page loaded before the list (Rule 8), so the profile is loaded just before it.
            await step(O, 'other view, browser Back', async () => {
                await P.go(cu(S.A, '/user/profile')); await P.go(cu(S.A, '/dashboard/mySubmissions'));
                const l = await openView(p, 'Declined'); const r = {before: l.url}; r.open = await press('Declined paper'); await closePanel(p); r.after = strip(p.url()); r.same = r.after === r.before;
                await press('Declined paper'); await p.goBack().catch(() => {}); await idle(p).catch(() => {}); await sleep(900); r.back = {url: strip(p.url()), panels: (await dialogs(p)).length}; return r;
            });
            await step(O, 'unsaved', async () => {
                await P.go(cu(S.A, '/dashboard/mySubmissions')); await press('Queued paper'); const r = {}; r.page = await entry('Title & Abstract');
                const save = panel(p).getByRole('button', {name: 'Save', exact: true}).first(); r.saveButtons = await save.count(); r.saveDisabled = r.saveButtons ? await save.isDisabled() : null;
                const frame = panel(p).locator('iframe[id*="abstract"][id$="_ifr"]:visible').first();
                if (await frame.count()) { const b = frame.contentFrame().locator('body'); r.editable = await b.getAttribute('contenteditable'); if (r.editable === 'true') { await b.click(); await p.keyboard.type(' unsaved words'); } }
                const n = P.dialogs.length; await closePanel(p); r.asked = P.dialogs.slice(n); r.left = (await dialogs(p)); r.url = strip(p.url());
                await press('Queued paper'); await entry('Title & Abstract'); await sleep(1500);
                r.kept = (await frame.count()) ? /unsaved words/.test(await frame.contentFrame().locator('body').innerText()) : null; await P.snap('view-03-after-unsaved'); return r;
            });
            // the recorded address in a fresh browser: the author, the co-author of another submission, the submission's co-author
            for (const [who, key] of [['au', 'Queued'], ['co', 'Coauth'], ['co', 'Queued'], ['ma', 'Queued']]) await step(O, `address ${key} as ${who}`, async () => {
                const Q = await person(who); try { await Q.as(U(who), S.A); const t0 = Date.now(); await Q.go((O.address || '').replace(/workflowSubmissionId=\d+/, `workflowSubmissionId=${S.subs[key]}`)); await sleep(1200); await Q.snap(`view-04-address-${key}-${who}`); return {url: strip(Q.page.url()), dialogs: await dialogs(Q.page), bad: Q.bad(t0)}; } finally { await Q.close(); }
            });
            // a context as created, its one section untouched
            await step(O, 'untouched context', async () => { await P.as(U('na'), S.N); const r = await press('NOwn paper'); await P.snap('view-05-untouched-context', {}, true); return r; });
        } finally { await P.close(); }
    });

    // ================================================================== roles (Actors row 1, Rule 1)
    async function typed(P, ctx) {
        const st = await P.go(cu(ctx, '/dashboard/mySubmissions'));
        const l = await readList(P.page);
        return {status: st, url: l.url, h1: l.h1, rows: l.rows.map((r) => r.cells.slice(0, 3).join(' | ')), text: l.h1 && l.head ? null : flat(await P.page.locator('body').innerText(), 300)};
    }
    await part('roles', async (O) => {
        const who = ['au', 'ma', 'sa', 'aa', 'mg', 'se', 'as', 'rd', 'nr'].concat(review ? ['ed', 'ar', 'rv', 'tr'] : [], isOMP ? ['ve', 'ca'] : [], isOJS ? ['sm'] : []);
        for (const k of who) await step(O, k, async () => {
            const P = await person(k);
            try { await P.as(U(k), S.A); const r = {landing: strip(P.page.url()), nav: await readNav(P.page)}; r.typed = await typed(P, S.A); await P.snap(`roles-${k}`); return r; } finally { await P.close(); }
        });
        await step(O, 'visitor', async () => { const P = await person('visitor'); try { await P.go(cu(S.A, '/dashboard/mySubmissions')); await P.snap('roles-visitor'); return strip(P.page.url()); } finally { await P.close(); } });
    });
    await part('roster', async (O) => {
        const who = ['author.alex', 'manager.maya', 'sectioneditor.ana', 'assistant.rita', 'reader.rosa', 'admin'].concat(review ? ['editor.diana', 'reviewer.julia', 'copyeditor.carla'] : []);
        for (const k of who) await step(O, k, async () => {
            const P = await person(k);
            try { await P.as(k, app.contextPath); const r = {typed: await typed(P, app.contextPath)}; if (k === 'author.alex') { r.nav = await readNav(P.page); r.filters = await openFilters(P.page); await closeFilters(P.page); } await P.snap(`roster-${k}`); return r; } finally { await P.close(); }
        });
    });

    // A6 (retired): the list in French, in a browser of its own
    await part('french', async (O) => {
        const P = await person('french');
        try { await P.as('author.alex', app.contextPath); await P.go(cu(app.contextPath, '/fr_CA/dashboard/mySubmissions')); const l = await readList(P.page); O.list = {h1: l.h1, head: l.head, url: l.url}; O.rawKeys = await rawKeys(P.page); await P.snap('french-list', {}, true); } finally { await P.close(); }
    });

    // ================================================================== menu (Rule 1, v1)
    // ================================================================== editors (Rule 5, A4)
    if (review) await part('editors', async (O) => {
        const who = [['ee', 'editor'], ['pe', 'productionEditor'], ['ge', 'guestEditor']].filter(([, r]) => isOJS || r !== 'guestEditor');
        if (!S.E) {
            await app.api.createContext({tag: `${S.t}e`, context: {name: `U22 K1 E ${S.t}`, acronym: 'U22K1', contactName: 'K1 Contact', contactEmail: `${S.t}c@mail.test`},
                users: who.map(([k, r]) => ({username: U(k), roles: [r, 'author'], givenName: 'Eli', familyName: r})), ...(isOMP ? {} : {sections: [{title: 'Articles', abbrev: 'ART'}]})});
            S.E = `${S.t}e`; save();
        }
        for (const [k, r] of who) await step(O, r, async () => {
            const P = await person(k), p = P.page;
            try { await P.as(U(k), S.E); await P.go(cu(S.E, '/dashboard/mySubmissions')); const nav = await readNav(p); const f = await openFilters(p); await P.snap(`editors-${r}`); await closeFilters(p); return {fields: f, nav: nav.slice(0, 2)}; } finally { await P.close(); }
        });
    });

    // ================================================================== paging (Rule 4)
    await part('paging', async (O) => {
        if (!S.P) {
            await app.api.createContext({tag: `${S.t}p`, context: {name: `U22 K1 P ${S.t}`, acronym: 'U22K1', contactName: 'K1 Contact', contactEmail: `${S.t}c@mail.test`},
                users: [{username: U('pg'), roles: ['author'], givenName: 'Pia', familyName: 'Pager'}], ...(isOMP ? {} : {sections: [{title: 'Articles', abbrev: 'ART'}]})});
            for (let i = 1; i <= 31; i++) await app.api.createSubmission({tag: `${S.t}p${i}`, context: `${S.t}p`, submitter: U('pg'), title: `Page item ${i}`, abstract: 'Plain text.'});
            S.P = `${S.t}p`; save();
        }
        const P = await person('pg'), p = P.page;
        const read = async (name) => {
            const l = await readList(p); await P.snap(name);
            const bar = await p.locator('main nav').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
            return {url: l.url, h1: l.h1, n: l.rows.length, first: l.rows[0] && l.rows[0].cells.join(' | '), last: l.rows.length && l.rows[l.rows.length - 1].cells.join(' | '), bar};
        };
        const press = async (name) => { await p.locator('main').getByRole('button', {name, exact: true}).first().click({timeout: 15_000}); await idle(p).catch(() => {}); await sleep(800); };
        try {
            await P.as(U('pg'), S.P); await P.go(cu(S.P, '/dashboard/mySubmissions'));
            O.page1 = await read('paging-1');
            await step(O, 'page2', async () => { await press('Next'); return read('paging-2'); });
            await step(O, 'back1', async () => { await press('Go to Previous'); return read('paging-3-previous'); });
        } finally { await P.close(); }
    });

    await part('menu', async (O) => {
        const who = ['na', 'no', 'ns', 'nx', 'nd'];
        const Ps = {};
        try {
            for (const k of who) await step(O, `${k} open`, async () => {
                const P = Ps[k] = await person(k); await P.as(U(k), S.N); const r = {url: strip(P.page.url()), nav: await readNav(P.page)}; await P.snap(`menu-${k}-1-open`);
                if (['na', 'no'].includes(k)) {
                    const back = P.page.url(); const l = P.page.locator('#app-nav').getByRole('link', {name: 'Start A New Submission', exact: true}); r.count = await l.count(); await l.first().click(); await idle(P.page); await sleep(600);
                    await P.snap(`menu-${k}-2-pressed`); r.pressed = {url: strip(P.page.url()), h1: flat(await P.page.locator('h1').first().innerText().catch(() => null))}; await P.go(back);
                }
                return r;
            });
            await step(O, 'disable', async () => {
                const M = Ps.nm = await person('nm'); await M.as(U('nm'), S.N);
                const {SettingsPages} = require(path.join(sharedPages, 'ContextIdentityPages.js'));
                const form = await new SettingsPages(M.page, S.N).openDisableSubmissions();
                await form.form.locator('input[name="disableSubmissions"]').check(); await form.save(); await M.snap('menu-nm-disable-saved'); return true;
            });
            for (const k of who) await step(O, `${k} closed`, async () => { const P = Ps[k]; await P.page.reload(); await idle(P.page); await sleep(500); await P.snap(`menu-${k}-3-closed`); return {url: strip(P.page.url()), nav: await readNav(P.page)}; });
        } finally { for (const P of Object.values(Ps)) await P.close(); }
    });
    log('done');
});
