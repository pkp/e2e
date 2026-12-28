// U22 "My Submissions (author dashboard)" on stable-3_5_0: claim check chunk K2 (landing and forwards,
// drafts, deletion). Spec: lines/stable-3_5_0/docs/specs/U22-my-submissions.md, Actors rows "Re-enter a
// draft" and "Delete incomplete submissions", Rules 3, 6 and 9, Side effects, register A5, A7, A8, A9, OPS2.
//
// Run (the 3.5 fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U22-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U22-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=landing,links \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U22-stable-3_5_0/K2/k2.js
//
// PROBE_RUN names the run (s1, then s2). PART picks the parts (default all, under ten minutes an app).
// Every part seeds its own scratch journal, press or server (tag prefix u22vk2); `publicknowledge` and the
// roster are read only, on a copy of the install (part solo). No assertions: the script records, the reader
// judges (`<part>-checks-<run>-<app>.json`, its `facts`).
// Two of Rule 3's cases are the root's kept scripts, run on this fleet beside this one (same env, RUN=<run>):
//   shared/playwright/checks/U22/C22/c22.js                   Reader-level roles, no role, Subscription Manager (A7)
//   PHASES=landing … shared/playwright/checks/U22/I28/i28.js  a Site Administrator holding only Author, only Reader
//
//   landing (three apps) 3: each role mix on the journal's and on the site-wide login page, the retired
//           address, the author group for an account that lands elsewhere
//   links   (three apps) 3, A5: the old author-dashboard address by the author, a co-author, other authors,
//           editorial roles with and without Author, per state of the submission, drafts included
//   resume  (three apps) 6, v5: "Complete submission" after each way of leaving the wizard
//   del     (three apps) 9, v8, A9, OPS2, Side effects: selection mode, its ways out, the deletion and what
//           it leaves, a manager who also authors, a co-author, the manager's Dashboard
//   paging  (three apps) 9, A9: drafts on another page than the one shown
//   stale   (three apps) 9: a ticked draft deleted, and (OJS OMP) submitted, in another tab before "Confirm"
//   api     (three apps) A8: one DELETE of a draft and of a submitted submission on the REST API
//   solo    (three apps) 3: the site-wide login page with one journal enabled (a copy of the install)
//
// Helpers: ../../U26-stable-3_5_0/W1/lib.js and ../../U26-stable-3_5_0/K2/lib.js, the version's wizard page objects.
'use strict';

const path = require('path');
const L = require('../../U26-stable-3_5_0/W1/lib');
const K = require('../../U26-stable-3_5_0/K2/lib');
const {forEachApp, tag, idle, fact, snap, flat, log, sql, serverLog, loc, launch, signIn, apiAs, ownServer, axExposure} = L;

const ALL = ['landing', 'links', 'resume', 'del', 'paging', 'stale', 'api', 'solo'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (u) => (u || '').replace(/^https?:\/\/127\.0\.0\.1:\d+\/index\.php/, '').replace(/csrfToken=[^&]+/, '');

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const B = isOPS ? null : K.bits(app);
    await app.api.bootstrapProbe(app.contextPath);

    // ---------------------------------------------------------------- seeding
    async function context(prefix, people, extra = {}) {
        const J = tag(`u22vk2${prefix}`);
        const u = {};
        for (const [k] of people) u[k] = `${J}${k}`;
        // OPS: a server's own section stores no abstract word limit, and "Title & Abstract" then answers 500 (NOTES.md)
        await app.api.createContext({tag: J, ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE'}]} : {}), context: {contactName: 'K2 Contact', contactEmail: `${J}c@mail.test`}, ...extra,
            users: people.map(([k, g, f, roles]) => ({username: u[k], givenName: g, familyName: f, roles: [].concat(roles)}))});
        fact('context', J);
        return {J, u};
    }
    async function sub(j, key, spec = {}) {
        const r = await app.api.createSubmission({tag: `${j.J}${key.toLowerCase()}`, context: j.J, submitter: j.u.au, title: `${key} ${j.J}`, ...spec});
        return {id: r.submissionId, key, title: `${key} ${j.J}`};
    }
    const DRAFT = {submitted: false};

    // ---------------------------------------------------------------- reads
    const settleList = (page) => page.waitForFunction(() => ![...document.querySelectorAll('main table tbody tr')].some((tr) => /^\s*Loading/.test(tr.innerText)), null, {timeout: 15_000}).catch(() => {});
    /** The page as a person has it: address, heading, side menu, windows, and the body's text on a reader-side page. */
    async function where(page) {
        await idle(page).catch(() => {}); await settleList(page);
        return page.evaluate(() => {
            const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const vis = (e) => e.getClientRects().length > 0;
            const nav = document.querySelector('#app-nav');
            const main = document.querySelector('main') || document.body;
            return {url: location.pathname.replace(/^\/index\.php/, '') + location.search, title: document.title, h1: t((main.querySelector('h1') || {}).innerText),
                groups: nav ? [...nav.querySelectorAll('[aria-controls], .p-panelmenu-header')].map((e) => `${t(e.textContent)}${e.getAttribute('aria-expanded') === 'true' ? ' (open)' : ''}`).filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 12) : null,
                windows: [...document.querySelectorAll('[role=dialog]')].filter(vis).map((d) => ({heads: [...d.querySelectorAll('h1,h2,h3')].filter(vis).map((h) => t(h.innerText)).slice(0, 5), text: t(d.innerText).slice(0, 260), buttons: [...d.querySelectorAll('button')].filter(vis).map((b) => t(b.innerText)).filter(Boolean).slice(0, 12)})),
                text: nav ? null : t(document.body.innerText).slice(0, 700)};
        });
    }
    /** The list as data, selection mode included. */
    async function readList(page) {
        await settleList(page);
        return page.evaluate(() => {
            const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const vis = (e) => e.getClientRects().length > 0;
            const main = document.querySelector('main') || document.body;
            const table = [...main.querySelectorAll('table')].find((x) => !x.closest('[role=dialog]'));
            const btn = (re) => [...main.querySelectorAll('button')].filter((b) => vis(b) && re.test(t(b.innerText)) && !b.closest('table') && !b.closest('[role=dialog]')).map((b) => ({text: t(b.innerText), disabled: b.disabled}));
            return {url: location.search, h1: t((main.querySelector('h1') || {}).innerText),
                above: btn(/^(Delete Incomplete Submissions|Cancel)$/),
                head: table ? [...table.querySelectorAll('thead th')].map((th) => t(th.textContent)) : null,
                rows: table ? [...table.querySelectorAll('tbody tr')].map((tr) => {
                    const box = tr.querySelector('input[type=checkbox]');
                    const r = box && box.getBoundingClientRect();
                    return {cells: [...tr.children].map((td) => t(td.innerText)), buttons: [...tr.querySelectorAll('button, a')].map((b) => t(b.innerText)),
                        lastCellHtml: tr.lastElementChild ? tr.lastElementChild.innerHTML.replace(/<!--.*?-->/g, '').trim().length : null,
                        box: box ? {checked: box.checked, disabled: box.disabled, srOnly: box.classList.contains('sr-only'), size: `${Math.round(r.width)}x${Math.round(r.height)}`, describedby: box.getAttribute('aria-describedby'), label: box.getAttribute('aria-label')} : null};
                }) : null,
                nav: [...document.querySelectorAll('#app-nav a')].map((a) => t(a.innerText)).filter((x) => /^\d/.test(x))};
        });
    }
    const brief = (l, J) => ({url: l.url, h1: l.h1, above: l.above.map((b) => `${b.text}${b.disabled ? ' [disabled]' : ''}`), nav: l.nav,
        rows: (l.rows || []).map((r) => `${r.cells.join(' | ').split(J).join('T')}${r.box ? ` {box ${r.box.checked ? 'ticked' : 'empty'}${r.box.disabled ? ' disabled' : ''}${r.box.srOnly ? ' sr-only' : ''}}` : ''}`)});
    async function now(a, label, {png = true} = {}) { const l = brief(await readList(a.page), a.ctx); if (png) await snap(a.page, label); fact(label, l); return l; }
    const listUrl = (ctx, view) => `/index.php/${ctx}/dashboard/mySubmissions${view ? `?currentViewId=${view}` : ''}`;
    const rowOf = (page, title) => page.locator('main table tbody tr').filter({hasText: title}).first();
    async function press(page, view, group = null) {
        const root = group ? page.locator('#app-nav').getByRole('region', {name: group}) : page.locator('#app-nav');
        await root.locator('a').filter({has: page.getByText(view, {exact: true})}).first().click({timeout: T});
        await idle(page); await sleep(600);
    }
    function traffic(page) {
        const seen = [];
        const h = (r) => { const u = strip(r.url()); if (/\/api\/v1\//.test(u) || r.status() >= 400) seen.push(`${r.request().method()}${r.request().headers()['x-http-method-override'] ? `(${r.request().headers()['x-http-method-override']})` : ''} ${r.status()} ${u.slice(0, 200)}`); };
        page.on('response', h);
        return {seen, stop: () => { page.off('response', h); return seen.filter((x) => !/_i18n/.test(x)); }};
    }

    // ---------------------------------------------------------------- selection mode
    const more = (page) => page.getByRole('button', {name: 'More Actions', exact: true}).first();
    const item = (page) => page.getByRole('menuitem', {name: 'Delete Incomplete Submissions'}).first();
    const above = (page, name) => page.locator('main').getByRole('button', {name, exact: true}).first();
    const boxOf = (page, title) => rowOf(page, title).locator('input[type=checkbox]');
    const confirmWin = (page) => page.getByRole('dialog').filter({hasText: 'Confirm Delete of Incomplete Submissions'}).last();
    /** The menu's one entry, read open: offered, grayed out. Escape on the menu closes it. */
    async function menuState(page, label) {
        await more(page).click({timeout: T});
        await item(page).waitFor({timeout: T});
        const s = await page.getByRole('menuitem').evaluateAll((els) => els.map((e) => ({text: e.innerText.trim(), ariaDisabled: e.getAttribute('aria-disabled'), dataDisabled: e.hasAttribute('data-disabled'), disabled: !!e.disabled, color: getComputedStyle(e).color})));
        await snap(page, `${label}-menu`);
        return s;
    }
    const closeMenu = async (page) => { await page.getByRole('menu').first().press('Escape').catch(() => {}); await sleep(300); };
    async function enter(page) { await more(page).click({timeout: T}); await item(page).click({timeout: T}); await above(page, 'Cancel').waitFor({timeout: T}); await sleep(200); }
    async function openConfirm(page) { await above(page, 'Delete Incomplete Submissions').click({timeout: T}); await confirmWin(page).waitFor({timeout: T}); await sleep(400); }
    /** Press "Confirm" and read what follows: windows, the list right after, the traffic. */
    async function confirm(a, label) {
        const w = traffic(a.page);
        await confirmWin(a.page).getByRole('button', {name: 'Confirm', exact: true}).click();
        await a.page.waitForResponse((r) => /\/_submissions\?/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => {});
        await idle(a.page); await sleep(1500);
        const o = {windows: (await where(a.page)).windows};
        await now(a, `${label}-right-after`);
        for (let i = 0; i < 3 && (await a.page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).count()); i++) {
            await a.page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last().click(); await sleep(700);
            o[`windowsAfterOK${i + 1}`] = (await where(a.page)).windows;
            await now(a, `${label}-after-ok`);
        }
        o.traffic = w.stop();
        fact(`${label}-confirm`, o);
        return o;
    }
    const rowsInDb = (ids) => sql(app, `select submission_id, coalesce(submission_progress,'') from submissions where submission_id in (${ids.join(',')}) order by 1`).split('\n').filter(Boolean);

    const parts = {};

    // ================================================================ landing
    parts.landing = async () => {
        const mix = [['au', 'author'], ['ma', ['manager', 'author']], ['sa', ['sectionEditor', 'author']], ['mg', 'manager'], ['se', 'sectionEditor'], ['rd', 'reader'], ['ra', ['reader', 'author']]];
        if (isOPS) mix.push(['aa', ['editorialBoardMember', 'author']], ['as', 'editorialBoardMember']);
        else mix.push(['aa', ['copyeditor', 'author']], ['as', 'copyeditor'], ['rv', 'externalReviewer'], ['ar', ['author', 'externalReviewer']], ['sr', ['sectionEditor', 'externalReviewer']], ['mr', ['manager', 'externalReviewer']], ['cr', ['copyeditor', 'externalReviewer']], ['tr3', ['sectionEditor', 'externalReviewer', 'author']], ['ea', ['editor', 'author']]);
        const j = await context('l', mix.map(([k, r]) => [k, k.toUpperCase(), 'Lander', r]));
        await sub(j, 'Mine');
        const slim = (w) => ({url: w.url, h1: w.h1, groups: w.groups, windows: w.windows.length ? w.windows : undefined, text: w.text ? w.text.slice(0, 220) : undefined});
        for (const [k, roles] of mix) await L.sect(`land-${k}`, async () => {
            const o = {roles: [].concat(roles).join('+')};
            const a = await L.actor(app, j.u[k], j.J);
            const l = await where(a.page); o.journalLogin = slim(l); await snap(a.page, `${k}-journal-login`);
            await a.page.goto(`/index.php/${j.J}/submissions`); o.retired = slim(await where(a.page)); await snap(a.page, `${k}-retired`);
            await a.page.goto(`/index.php/${j.J}/login`); o.loginPageAgain = (await where(a.page)).url;
            if (o.roles.includes('author') && !/mySubmissions/.test(l.url)) {
                await a.page.goto(`/index.php/${j.J}/dashboard`); await idle(a.page); o.dashboardAddress = strip(a.page.url());
                const before = a.page.url();
                await a.page.locator('#app-nav').getByText('My Submissions as Author', {exact: true}).first().click({timeout: T}); await idle(a.page); await sleep(700);
                o.groupPressed = {...slim(await where(a.page)), addressChanged: a.page.url() !== before,
                    entries: await a.page.locator('#app-nav a').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').trim()))};
                await snap(a.page, `${k}-group-pressed`);
            }
            await signIn(a.page, j.u[k]); o.siteLogin = slim(await where(a.page)); await snap(a.page, `${k}-site-login`);
            fact(k, o); await a.close();
        });
        await L.sect('visitor', async () => {
            const b = await launch(app);
            await b.page.goto(`/index.php/${j.J}/submissions`); fact('visitor-retired', slim(await where(b.page))); await snap(b.page, 'visitor-retired');
            await b.close();
        });
    };

    // ================================================================ links
    parts.links = async () => {
        const people = [['au', 'Ada', 'Author', 'author'], ['co', 'Cy', 'Coauthor', 'author'], ['a2', 'Abe', 'Another', 'author'], ['ma', 'Mia', 'Managerauthor', ['manager', 'author']], ['sa', 'Sol', 'Sectionauthor', ['sectionEditor', 'author']], ['sb', 'Sky', 'Assignedauthor', ['sectionEditor', 'author']], ['mg', 'Max', 'Manager', 'manager'], ['se', 'Sue', 'Section', 'sectionEditor'], ['rd', 'Rex', 'Reader', 'reader']];
        if (isOPS) people.push(['aa', 'Bo', 'Boardauthor', ['editorialBoardMember', 'author']]);
        else people.push(['ea', 'Eve', 'Editorauthor', ['editor', 'author']], ['pa', 'Pam', 'Productionauthor', ['productionEditor', 'author']], ['aa', 'Cal', 'Copyauthor', ['copyeditor', 'author']], ['ed', 'Edda', 'Editorly', 'editor'], ['as', 'Cat', 'Copyeditor', 'copyeditor'], ['rv', 'Rhea', 'Revone', 'externalReviewer'], ['ar', 'Art', 'Reviewauthor', ['author', 'externalReviewer']]);
        const j = await context('k', people, isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {});
        const S = {};
        const as = [{username: j.u.sb, role: 'sectionEditor'}];
        S.Queued = await sub(j, 'Queued', {participants: [{username: j.u.co, role: 'author'}, ...as]});
        S.Draft = await sub(j, 'Draft', DRAFT);
        if (!isOPS) {
            const rr = [B.R({reviewers: [{username: j.u.rv, status: 'accepted'}, {username: j.u.ar, status: 'accepted'}]})];
            S.Review = await sub(j, 'Review', {decisions: B.SEND, reviewRounds: rr, participants: as});
            if (isOMP) S.Internal = await sub(j, 'Internal', {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: []}]});
            S.Copy = await sub(j, 'Copy', {decisions: ['skipExternalReview']});
            S.Prod = await sub(j, 'Prod', {decisions: ['skipExternalReview', 'sendToProduction']});
        }
        S.Decl = await sub(j, 'Decl', {decisions: [isOPS ? 'decline' : 'initialDecline']});
        S.Pub = await sub(j, 'Pub', {published: true});
        const every = Object.keys(S);
        const some = ['Queued', 'Review', 'Draft', 'Pub'].filter((k) => S[k]);
        const plan = {au: every, co: ['Queued', 'Draft'], a2: some, ma: every, ea: every, pa: every, sa: some, sb: some, aa: some, ar: some, mg: ['Queued', 'Draft'], ed: ['Queued'], se: ['Queued'], as: ['Queued'], rv: ['Queued', 'Review'].filter((k) => S[k]), rd: ['Queued', 'Draft']};
        const go = async (page, id, ctx = j.J) => { await page.goto(`/index.php/${ctx}/user/profile`).catch(() => {}); await page.goto(`/index.php/${ctx}/authorDashboard/submission/${id}`); };
        const slim = (w) => ({url: w.url, h1: w.h1, windows: w.windows.map((d) => ({heads: d.heads, text: d.text.slice(0, 200)})), text: w.text ? w.text.slice(0, 420) : undefined});
        for (const [k] of people) await L.sect(`who-${k}`, async () => {
            const a = await L.actor(app, j.u[k], j.J);
            for (const key of plan[k]) await L.sect(`${k}-${key}`, async () => {
                const w = traffic(a.page);
                await go(a.page, S[key].id); await idle(a.page); await sleep(700);
                const o = slim(await where(a.page));
                await snap(a.page, `${k}-${key}`);
                const ok = a.page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last();
                if (await ok.count()) { await ok.click(); await sleep(700); o.afterOK = slim(await where(a.page)); await snap(a.page, `${k}-${key}-after-ok`); }
                o.bad = w.stop().filter((x) => !/^\S+ [23]\d\d /.test(x));
                if (k === 'au' && key === 'Draft') {
                    const row = await readList(a.page); o.rowBehind = brief(row, j.J).rows.filter((r) => /Draft/.test(r));
                    const w2 = traffic(a.page);
                    const entries = await a.page.getByRole('dialog').first().locator('nav a').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
                    o.panelMenu = entries; o.pages = {};
                    for (const e of entries.filter((x) => !/^(Workflow|Publication|Preprint)$/.test(x))) {
                        await a.page.getByRole('dialog').first().locator('nav a').filter({hasText: new RegExp(`^\\s*${e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`)}).first().click({timeout: 8000}).catch(() => {});
                        await idle(a.page); await sleep(900);
                        const s = await where(a.page);
                        o.pages[e] = {url: s.url, windows: s.windows.slice(1).map((d) => d.text), heads: s.windows[0] && s.windows[0].heads};
                        await snap(a.page, `${k}-${key}-page-${e.replace(/\W+/g, '-')}`);
                        const ok2 = a.page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last();
                        if (await ok2.count()) { await ok2.click(); await sleep(500); }
                    }
                    o.pagesBad = w2.stop().filter((x) => !/^\S+ [23]\d\d /.test(x));
                }
                if (/mySubmissions/.test(o.url)) {
                    const close = a.page.getByRole('dialog').first().getByRole('button', {name: 'Close', exact: true}).first();
                    if (await close.count()) { await close.click(); await idle(a.page); await sleep(500); o.closed = strip(a.page.url()).replace(`/${j.J}`, ''); o.listAfterClose = brief(await readList(a.page), j.J).rows; }
                }
                fact(`${k}-${key}`, o);
            });
            await a.close();
        });
        await L.sect('visitor', async () => {
            const b = await launch(app);
            await b.page.goto(`/index.php/${j.J}/authorDashboard/submission/${S.Queued.id}`); fact('visitor-Queued', slim(await where(b.page))); await snap(b.page, 'visitor-Queued');
            await b.close();
        });
    };

    // ================================================================ resume
    parts.resume = async () => {
        const j = await context('r', [['au', 'Ada', 'Author', 'author'], ['co', 'Cy', 'Coauthor', 'author']]);
        const S = {};
        for (const k of ['SaveThere', 'SaveBack', 'NoSave', 'Untouched', 'SaveFirst', 'SaveLast']) S[k] = await sub(j, k, {...DRAFT, participants: [{username: j.u.co, role: 'author'}]});
        S.Subm = await sub(j, 'Subm');
        const au = await L.actor(app, j.u.au, j.J); const page = au.page;
        const cur = page.locator('.pkpSteps__step__label--current');
        const foot = page.locator('.submissionWizard__footer');
        const step = async () => flat(await cur.first().innerText({timeout: T}), 80);
        const rail = () => page.locator('.pkpSteps__step__label').evaluateAll((els) => els.map((e) => `${e.tagName.toLowerCase()}:${e.textContent.replace(/\s+/g, ' ').trim()}`));
        const turn = async (button) => {
            const was = await step();
            for (let i = 0; i < 3; i++) {
                await foot.getByRole('button', {name: button, exact: true}).click();
                for (let n = 0; n < 40; n++) { await sleep(200); if ((await step()) !== was) { await idle(page); await sleep(700); return step(); } }
            }
            throw new Error(`${button} did not leave ${was}`);
        };
        const list = async () => { await page.goto(listUrl(j.J, 'active')); await idle(page); await settleList(page); };
        const complete = async (k, label, a = au) => {
            const b = rowOf(a.page, S[k].title).locator('button, a').filter({hasText: 'Complete submission'}).first();
            await b.click({timeout: T}); await a.page.locator('.pkpSteps').waitFor({timeout: T}); await idle(a.page); await sleep(900);
            await snap(a.page, label);
            return {url: strip(a.page.url()).replace(`/${j.J}`, ''), step: flat(await a.page.locator('.pkpSteps__step__label--current').first().innerText({timeout: T}), 80)};
        };
        const save = async () => { await foot.getByRole('button', {name: 'Save for Later', exact: true}).last().click(); await page.getByRole('heading', {name: 'Saved for Later'}).waitFor({timeout: 45_000}); await snap(page, 'saved-for-later'); return flat(await page.locator('main').first().innerText(), 300); };
        await list(); await now(au, 'list-before');
        fact('row-html', (await readList(page)).rows.map((r) => ({title: r.cells[1].split(j.J).join('T'), last: r.cells[r.cells.length - 1], lastCellHtml: r.lastCellHtml, buttons: r.buttons})));
        await loc(page, 'My Submissions row: "Complete submission"', rowOf(page, S.SaveThere.title).getByRole('button', {name: 'Complete submission'}));
        const O = {};
        const leg = (k, fn) => L.sect(k, async () => { await list(); const o = {first: await complete(k, `${k}-first`)}; o.rail = await rail(); await fn(o); await list(); o.again = await complete(k, `${k}-again`); o.railAgain = await rail(); O[k] = o; fact(k, o); });
        await leg('SaveThere', async (o) => { await turn('Continue'); o.at = await turn('Continue'); o.saved = await save(); });
        await leg('SaveBack', async (o) => { await turn('Continue'); o.reached = await turn('Continue'); o.at = await turn('Back'); await save(); });
        await leg('NoSave', async (o) => {
            await turn('Continue'); o.at = await turn('Continue');
            const entry = page.locator('#app-nav a').filter({has: page.getByText('Active submissions', {exact: true})}).first();
            o.sidebar = await entry.count();
            // on the wizard the side menu's group is folded: unfold it first
            if (!(await entry.isVisible())) { o.folded = true; await page.locator('#app-nav').getByText('My Submissions as Author', {exact: true}).first().click(); await sleep(700); }
            if (o.sidebar) { await entry.click({timeout: T}); await idle(page); o.left = strip(page.url()).replace(`/${j.J}`, ''); }
            o.asked = au.nativeDialogs.splice(0);
        });
        await leg('SaveFirst', async (o) => { o.at = await step(); await save(); });
        await leg('SaveLast', async (o) => { await turn('Continue'); await turn('Continue'); o.reached = await turn('Continue'); await save(); await list(); o.back = await complete('SaveLast', 'SaveLast-second'); await turn('Back'); o.at = await turn('Back'); await save(); });
        await L.sect('coauthor', async () => {
            const co = await L.actor(app, j.u.co, j.J); await co.page.goto(listUrl(j.J, 'active')); await idle(co.page);
            await now(co, 'coauthor-list'); fact('coauthor-complete', await complete('SaveThere', 'coauthor-complete', co));
        });
    };

    // ================================================================ del
    parts.del = async () => {
        const j = await context('d', [['au', 'Ada', 'Author', 'author'], ['co', 'Cy', 'Coauthor', 'author'], ['ma', 'Mia', 'Managerauthor', ['manager', 'author']], ['mg', 'Max', 'Manager', 'manager'], ['ne', 'Nia', 'Nothing', 'author']]);
        const S = {};
        for (const k of ['DraftA', 'DraftB', 'DraftC']) S[k] = await sub(j, k, DRAFT);
        S.DraftCo = await sub(j, 'DraftCo', {...DRAFT, participants: [{username: j.u.co, role: 'author'}]});
        S.DraftMg = await sub(j, 'DraftMg', DRAFT);
        S.MaDraft = await sub(j, 'MaDraft', {...DRAFT, submitter: j.u.ma});
        S.Subm = await sub(j, 'Subm');
        S.Decl = await sub(j, 'Decl', {decisions: [isOPS ? 'decline' : 'initialDecline']});
        const drafts = ['DraftA', 'DraftB', 'DraftC', 'DraftCo', 'DraftMg', 'MaDraft'].map((k) => S[k].id);
        const mark = () => ({log: sql(app, 'select coalesce(max(log_id),0) from event_log').trim(), email: sql(app, 'select coalesce(max(log_id),0) from email_log').trim(), note: sql(app, 'select coalesce(max(notification_id),0) from notifications').trim()});
        const uids = sql(app, `select user_id from users where username like '${j.J}%'`).split('\n').filter(Boolean).join(',');
        const sinceMark = (m) => ({eventLog: sql(app, `select log_id, event_type, assoc_id, message from event_log where log_id > ${m.log} and (user_id in (${uids}))`), emailLog: sql(app, `select log_id, subject from email_log where log_id > ${m.email} and assoc_id in (${Object.values(S).map((s) => s.id).join(',')})`), notifications: sql(app, `select user_id, type, level, assoc_id from notifications where notification_id > ${m.note} and user_id in (${uids})`)});
        const mailCounts = async () => { const o = {}; for (const k of ['au', 'co', 'ma', 'mg']) o[k] = await app.mail.count({to: `${j.u[k]}@mail.test`}).catch((e) => flat(e.message, 100)); o.contact = await app.mail.count({to: `${j.J}c@mail.test`}).catch((e) => flat(e.message, 100)); return o; };
        const m0 = mark(); const mail0 = await mailCounts();
        const au = await L.actor(app, j.u.au, j.J); const page = au.page;
        const A = S.DraftA, Bb = S.DraftB;
        const open = async (view = 'active') => { await page.goto(listUrl(j.J, view)); await idle(page); await settleList(page); };

        await L.sect('menu', async () => {
            const o = {};
            await open('active'); o.active = await menuState(page, 'active'); await closeMenu(page);
            await open('declined'); o.declined = await menuState(page, 'declined');
            await item(page).click({force: true, timeout: 5000}).catch((e) => { o.pressGrayed = flat(e.message, 120); }); await sleep(600);
            o.afterPressingGrayed = brief(await readList(page), j.J).above; await closeMenu(page);
            if (!isOPS) { await open('incomplete-submissions'); o.incompleteView = brief(await readList(page), j.J); if (o.incompleteView.rows.length) { o.incomplete = await menuState(page, 'incomplete'); await closeMenu(page); } }
            fact('menu', o);
            const ne = await L.actor(app, j.u.ne, j.J); await ne.page.goto(listUrl(j.J)); await idle(ne.page); fact('menu-empty-list', await menuState(ne.page, 'empty-list')); await ne.close();
        });
        await L.sect('mode', async () => { // v8
            await open(); await now(au, 'mode-off'); await enter(page); await now(au, 'mode-on');
            await loc(page, 'Selection mode: a draft row\'s box', boxOf(page, A.title)); await loc(page, 'Selection mode: the button above the list', above(page, 'Delete Incomplete Submissions'));
            const l = await readList(page); const o = {head: l.head, boxes: l.rows.map((r) => ({title: r.cells.join(' ').split(j.J).join('T'), box: r.box}))};
            for (const [k, s] of [['draft', A], ['submitted', S.Subm]]) {
                const r = rowOf(page, s.title);
                o[k] = {byRole: await r.getByRole('checkbox').count(), byRoleHidden: await r.getByRole('checkbox', {includeHidden: true}).count(), playwrightVisible: await r.locator('input[type=checkbox]').isVisible().catch(() => null), aria: flat(await r.ariaSnapshot(), 500)};
                const i = await r.evaluate((tr) => [...tr.parentElement.children].indexOf(tr) + 1);
                o[k].ax = await axExposure(page, `main table tbody tr:nth-child(${i}) td:first-child`).catch((e) => flat(e.message, 200));
                await r.screenshot({path: L.outFile(`del-row-${k}.png`)}).catch(() => {});
            }
            await boxOf(page, A.title).focus(); o.focusedBox = await page.evaluate(() => document.activeElement.getAttribute('aria-describedby'));
            await page.keyboard.press('Tab'); o.nextTab = await page.evaluate(() => `${document.activeElement.tagName} ${document.activeElement.innerText || document.activeElement.getAttribute('aria-describedby') || ''}`.trim());
            fact('boxes', o);
            await boxOf(page, A.title).check(); await now(au, 'mode-ticked');
            await boxOf(page, A.title).uncheck(); await now(au, 'mode-unticked');
        });
        await L.sect('a9', async () => {
            await open(); await enter(page); await boxOf(page, A.title).check(); await above(page, 'Cancel').click(); await sleep(500);
            await now(au, 'a9-1-cancel-above'); await enter(page); await now(au, 'a9-2-again');
            await openConfirm(page); await snap(page, 'a9-3-dialog'); fact('a9-3-dialog', (await where(page)).windows);
            await confirmWin(page).getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(700); await now(au, 'a9-3-dialog-cancelled');
            await enter(page); await now(au, 'a9-3-again');
            await boxOf(page, A.title).check(); await above(page, 'Cancel').click(); await sleep(400);
            await press(page, 'Declined'); await press(page, 'Active submissions'); await enter(page); await now(au, 'a9-4-after-other-view'); await above(page, 'Cancel').click();
        });
        const drops = {
            view: async () => { await press(page, 'Declined'); await now(au, 'drop-view-there'); await press(page, 'Active submissions'); },
            sameView: async () => { await press(page, 'Active submissions'); },
            search: async () => { const b = page.getByRole('searchbox').first(); await b.fill(j.J); await b.press('Enter'); await idle(page); await sleep(900); },
            filter: async () => { await page.getByRole('button', {name: 'Filters', exact: true}).first().click(); const f = page.getByRole('button', {name: 'Apply Filters', exact: true}); await f.waitFor({timeout: T}); await idle(page); const s = page.getByRole('slider').first(); await s.focus(); for (let i = 0; i < 2; i++) await page.keyboard.press('ArrowRight'); await f.click(); await idle(page); await sleep(900); },
            filterNothing: async () => { await page.getByRole('button', {name: 'Filters', exact: true}).first().click(); const f = page.getByRole('button', {name: 'Apply Filters', exact: true}); await f.waitFor({timeout: T}); await idle(page); await f.click(); await idle(page); await sleep(900); },
            sort: async () => { await page.locator('main table thead').getByRole('button').first().click(); await idle(page); await sleep(900); },
            panel: async () => { await rowOf(page, S.Subm.title).locator('button', {hasText: 'View'}).first().click(); await page.getByRole('dialog').first().waitFor({timeout: T}); await idle(page); await sleep(600); await page.getByRole('dialog').first().getByRole('button', {name: 'Close', exact: true}).first().click(); await idle(page); await sleep(900); },
            reload: async () => { await page.reload(); await idle(page); await sleep(500); },
            escape: async () => { await openConfirm(page); await page.keyboard.press('Escape'); await sleep(700); fact('escape-windows', (await where(page)).windows.length); },
            beside: async () => { await openConfirm(page); await page.mouse.click(5, 890); await sleep(700); fact('beside-windows', (await where(page)).windows.length); },
        };
        for (const [k, act] of Object.entries(drops)) await L.sect(`drop-${k}`, async () => {
            await open(); await enter(page); await boxOf(page, A.title).check(); await act();
            const l = await now(au, `drop-${k}`);
            for (const w of await page.getByRole('dialog').filter({hasText: 'Confirm Delete'}).all()) await w.getByRole('button', {name: 'Cancel', exact: true}).click().catch(() => {});
            if (!l.above.length && k !== 'filter') { await enter(page); await now(au, `drop-${k}-again`); }
        });
        fact('native-dialogs-before-delete', au.nativeDialogs.splice(0));
        fact('drafts-before-delete', rowsInDb(drafts));
        fact('effects-of-browsing', {...sinceMark(m0), mailBefore: mail0, mailAfter: await mailCounts()});

        const VIEWS = isOPS ? ['Active submissions', 'Scheduled for publication', 'Published', 'Declined'] : ['Active submissions', 'Revisions requested', 'Revisions submitted', 'Incomplete submissions', 'Scheduled for publication', 'Published', 'Declined'];
        const allViews = async (label) => { await open(); const o = {}; for (const v of VIEWS) { await press(page, v); const l = brief(await readList(page), j.J); await snap(page, `${label}-${v.replace(/\W+/g, '-')}`); o[v] = {h1: l.h1, rows: l.rows}; } fact(label, o); };
        let wizard = null;
        await L.sect('wizard-address', async () => { await open(); await rowOf(page, A.title).locator('button, a').filter({hasText: 'Complete submission'}).first().click(); await page.locator('.pkpSteps').waitFor({timeout: T}); wizard = page.url(); fact('wizard-address', strip(wizard)); });
        await L.sect('delete', async () => {
            const m = mark(); const mb = await mailCounts();
            await open(); await enter(page); await boxOf(page, A.title).check(); await boxOf(page, Bb.title).check();
            await now(au, 'delete-ticked'); await openConfirm(page); await snap(page, 'delete-dialog');
            fact('delete-dialog', (await where(page)).windows);
            await loc(page, 'Confirm Delete dialog: "Confirm"', confirmWin(page).getByRole('button', {name: 'Confirm', exact: true}));
            await confirm(au, 'delete');
            await sleep(6000); await now(au, 'delete-after-6s');
            await page.reload(); await idle(page); await now(au, 'delete-after-reload');
            fact('delete-db', rowsInDb([A.id, Bb.id])); fact('delete-effects', {...sinceMark(m), mailBefore: mb, mailAfter: await mailCounts()});
            await allViews('delete-views');
        });
        await L.sect('old-addresses', async () => {
            const o = {};
            if (wizard) { const r = await page.goto(wizard); o.wizard = {status: r && r.status(), ...(await where(page))}; await snap(page, 'gone-wizard'); }
            const r2 = await page.goto(`/index.php/${j.J}/authorDashboard/submission/${A.id}`); o.oldLink = {status: r2 && r2.status(), ...(await where(page))}; await snap(page, 'gone-old-link');
            await page.goto(`/index.php/${j.J}/dashboard/mySubmissions?workflowSubmissionId=${A.id}`); await sleep(1200); o.panelAddress = await where(page); await snap(page, 'gone-panel');
            fact('old-addresses', o);
        });
        await L.sect('coauthor', async () => {
            const co = await L.actor(app, j.u.co, j.J); await co.page.goto(listUrl(j.J, 'active')); await idle(co.page); await now(co, 'co-list');
            await enter(co.page); await boxOf(co.page, S.DraftCo.title).check(); await openConfirm(co.page); await confirm(co, 'co-delete');
            await co.page.reload(); await idle(co.page); await now(co, 'co-after-reload'); fact('co-db', rowsInDb([S.DraftCo.id])); await co.close();
            await open(); await now(au, 'co-submitter-list');
        });
        await L.sect('managerauthor', async () => {
            const ma = await L.actor(app, j.u.ma, j.J); await ma.page.goto(listUrl(j.J, 'active')); await idle(ma.page); await now(ma, 'ma-list');
            await enter(ma.page); await now(ma, 'ma-mode'); await boxOf(ma.page, S.MaDraft.title).check(); await openConfirm(ma.page); await confirm(ma, 'ma-delete');
            await ma.page.reload(); await idle(ma.page); await now(ma, 'ma-after-reload'); fact('ma-db', rowsInDb([S.MaDraft.id])); await ma.close();
        });
        await L.sect('manager', async () => {
            const mg = await L.actor(app, j.u.mg, j.J); await mg.page.goto(`/index.php/${j.J}/dashboard/editorial?currentViewId=active`); await idle(mg.page); await now(mg, 'mg-list');
            await enter(mg.page); await boxOf(mg.page, S.DraftMg.title).check(); await openConfirm(mg.page); await confirm(mg, 'mg-delete');
            fact('mg-db', rowsInDb([S.DraftMg.id])); await mg.close(); await open(); await now(au, 'mg-author-list');
        });
        if (!isOPS) await L.sect('last-draft', async () => {
            await open(); await enter(page); await boxOf(page, S.DraftC.title).check(); await openConfirm(page); await confirm(au, 'last');
            fact('last-menu', await menuState(page, 'last')); await closeMenu(page);
        });
        await L.sect('wizard-cancel', async () => { // the wizard's own "Cancel" on a preprint server (OPS2)
            const s = await sub(j, 'WizCancel', DRAFT); const w = traffic(page);
            await page.goto(`/index.php/${j.J}/submission?id=${s.id}`); await page.locator('#cancelSubmission').waitFor({timeout: T}); await idle(page);
            await page.locator('#cancelSubmission').click(); await sleep(700); const d = (await where(page)).windows;
            await page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last().click(); await sleep(3000); await idle(page); await snap(page, 'wizard-cancel-after');
            fact('wizard-cancel', {dialog: d, after: await where(page), db: rowsInDb([s.id]), traffic: w.stop().filter((x) => /DELETE| [45]\d\d /.test(x))});
        });
        fact('native-dialogs', au.nativeDialogs.splice(0));
    };

    // ================================================================ paging
    parts.paging = async () => {
        const j = await context('p', [['au', 'Ada', 'Author', 'author']]);
        const Old = await sub(j, 'OldDraft', DRAFT); await sleep(1500);
        for (let i = 1; i <= 30; i++) await sub(j, `Subm${i}`);
        const au = await L.actor(app, j.u.au, j.J); const page = au.page;
        const short = (l) => ({h1: l.h1, above: l.above, count: l.rows.length, drafts: l.rows.filter((r) => /Draft/.test(r)), first: l.rows[0], nav: l.nav.slice(0, 1)});
        const read = async (label) => { const l = short(brief(await readList(page), j.J)); await snap(page, label); fact(label, l); return l; };
        const pager = (n) => page.getByRole('button', {name: `Go to Page ${n}`, exact: true}).first();
        const go = async (n) => { if (await pager(n).count()) await pager(n).click(); else await page.locator('main nav').getByRole('button', {name: n === 1 ? /Previous/ : /Next/}).first().click(); await idle(page); await sleep(900); };
        const open = async () => { await page.goto(listUrl(j.J, 'active')); await idle(page); await settleList(page); };
        await open(); await read('one-p1'); fact('one-p1-menu', await menuState(page, 'one-p1')); await closeMenu(page);
        await go(2); await read('one-p2'); fact('one-p2-menu', await menuState(page, 'one-p2')); await closeMenu(page);
        await sleep(1500); const New = await sub(j, 'NewDraft', DRAFT);
        await L.sect('ticked-other-page', async () => {
            await open(); await read('two-p1'); await enter(page); await boxOf(page, New.title).check(); await read('two-p1-ticked');
            await go(2); await read('two-p2-mode-kept');
            await openConfirm(page); fact('two-p2-dialog', (await where(page)).windows); await confirmWin(page).getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(500); await read('two-p2-dialog-cancelled');
        });
        await L.sect('cancel-other-page', async () => {
            await open(); await enter(page); await boxOf(page, New.title).check(); await above(page, 'Cancel').click(); await sleep(400);
            await go(2); await enter(page); await read('three-p2-entered');
            await boxOf(page, Old.title).check(); await openConfirm(page); fact('three-dialog', (await where(page)).windows); await confirm(au, 'three');
            await read('three-after'); await snap(page, 'three-after'); fact('three-db', rowsInDb([Old.id, New.id]));
            fact('three-pager', flat(await page.locator('main nav').first().innerText().catch(() => null), 200));
            await sleep(3000); await read('three-after-3s');
            fact('three-foot', flat(await page.locator('main table').first().locator('xpath=..').innerText().catch(() => null), 300));
            await press(page, 'Active submissions'); await read('three-same-entry-pressed');
            await press(page, 'Declined'); await press(page, 'Active submissions'); await read('three-other-view-and-back');
            await open(); await read('three-after-reload');
        });
    };

    // ================================================================ stale
    parts.stale = async () => {
        const j = await context('s', [['au', 'Ada', 'Author', 'author'], ['mg', 'Max', 'Manager', 'manager']]);
        const S = {};
        for (const k of ['GoneDraft', 'KeptDraft', 'SentDraft']) S[k] = await sub(j, k, DRAFT);
        const au = await L.actor(app, j.u.au, j.J), page = au.page;
        const mg = await L.actor(app, j.u.mg, j.J);
        await L.sect('gone', async () => { // deleted by the manager while the author has it ticked
            await page.goto(listUrl(j.J, 'active')); await idle(page); await enter(page);
            await boxOf(page, S.GoneDraft.title).check(); await boxOf(page, S.KeptDraft.title).check();
            await mg.page.goto(`/index.php/${j.J}/dashboard/editorial?currentViewId=active`); await idle(mg.page); await enter(mg.page); await boxOf(mg.page, S.GoneDraft.title).check(); await openConfirm(mg.page); await confirm(mg, 'gone-manager');
            await openConfirm(page); await confirm(au, 'gone-author'); fact('gone-db', rowsInDb([S.GoneDraft.id, S.KeptDraft.id]));
            await page.reload(); await idle(page); await now(au, 'gone-after-reload');
        });
        if (!isOPS) await L.sect('sent', async () => { // submitted in another tab while ticked here
            await page.goto(listUrl(j.J, 'active')); await idle(page); await enter(page); await boxOf(page, S.SentDraft.title).check();
            const tab2 = await page.context().newPage();
            await tab2.goto(`/index.php/${j.J}/submission?id=${S.SentDraft.id}`);
            if (isOJS) {
                const {SubmissionWizardPage} = require(path.join(L.REPO, 'apps/ojs/playwright/pages/SubmissionWizardPage.js'));
                const w = new SubmissionWizardPage(tab2, j.J); await w.expectLoaded(); await w.continueTo('Upload Files'); await w.uploadFile(); await w.continueTo('Contributors'); await w.continueTo('For the Editors'); await w.continueToReview(S.SentDraft.id); await w.submitAndConfirm();
            } else {
                const W = require(path.join(L.REPO, 'apps/omp/playwright/pages/SubmissionWizardPages.js')); await W.completeAndSubmitDraft(tab2, 'k2.txt');
            }
            fact('sent-submitted', rowsInDb([S.SentDraft.id])); await tab2.close();
            await openConfirm(page); await confirm(au, 'sent-author'); fact('sent-db', rowsInDb([S.SentDraft.id]));
            await page.reload(); await idle(page); await now(au, 'sent-after-reload');
        });
    };

    // ================================================================ api (A8: an address no screen calls, one request per state)
    parts.api = async () => {
        const j = await context('q', [['au', 'Ada', 'Author', 'author'], ['mg', 'Max', 'Manager', 'manager']]);
        const S = {Draft: await sub(j, 'Draft', DRAFT), Queued: await sub(j, 'Queued')};
        const mg = await L.actor(app, j.u.mg, j.J); await mg.page.goto(`/index.php/${j.J}/dashboard/editorial?currentViewId=active`); await idle(mg.page);
        const o = {};
        for (const [k, s] of Object.entries(S)) { const r = await apiAs(mg.page, 'DELETE', `submissions/${s.id}`); const b = await r.json().catch(() => null); o[k] = {status: r.status(), returned: b && (b.id || b.error), db: rowsInDb([s.id])}; }
        fact('api', o); await mg.page.reload(); await idle(mg.page); await now(mg, 'after');
    };

    // ================================================================ solo
    parts.solo = async () => {
        const own = await ownServer(app);
        try {
            const c = app.contextTables;
            const ends = {many: null, one: `update ${c.table} set enabled = 0 where path <> '${app.contextPath}'`};
            for (const [k, q] of Object.entries(ends)) await L.sect(k, async () => {
                if (q) sql(own.app, q);
                fact(`${k}-enabled`, sql(own.app, `select count(*) from ${c.table} where enabled = 1`));
                for (const [who, ctx] of [['author.alex', null], ['author.alex', app.contextPath], ['reader.rosa', null]]) {
                    const b = await launch(own.app); await signIn(b.page, who, ctx ? {contextPath: ctx} : {});
                    const w = await where(b.page); const label = `${k}-${who.split('.')[0]}-${ctx ? 'journal' : 'site'}-login`;
                    fact(label, {url: w.url, h1: w.h1, title: w.title}); await snap(b.page, label); await b.close();
                }
            });
        } finally { await own.close(); }
    };

    for (const p of PARTS.filter((x) => parts[x])) {
        L.startPart(p);
        const slog = serverLog(app), from = slog.mark(), t0 = Date.now();
        await L.sect(p, parts[p]);
        fact('serverLog', slog.since(from, {only: '/u22vk2'}).slice(0, 12).map((x) => flat(x, 260)));
        fact('seconds', Math.round((Date.now() - t0) / 1000));
        await L.closeActors();
        L.endPart();
    }
    log(`${app.name} done`);
});
