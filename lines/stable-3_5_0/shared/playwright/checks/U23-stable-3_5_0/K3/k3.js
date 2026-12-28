// U23 "Submissions dashboard (editorial)" on stable-3_5_0: claim check chunk K3 (the activity cell outside
// review, open in place, bulk cleanup, counts, side effects). Spec:
// lines/stable-3_5_0/docs/specs/U23-submissions-dashboard.md, the Actors rows "Delete incomplete submissions in
// bulk" and "Receive the monthly outstanding-tasks email", Rules 9 (opening, 9a to 9d, 9g to 9i), 11, 12, 13,
// Side effects, Settings "Notification opt-out", register A2, A3, A8, notes v10, v12.
//
// Run (the 3.5 fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U23-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U23-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=cells,sched \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U23-stable-3_5_0/K3/k3.js
//
// PROBE_RUN names the run (s1, then s2). PART picks the parts (default all, in this order). Every part seeds its
// own scratch journal, press or server (tag prefix u23vk3); `publicknowledge` and the roster are not touched. No
// assertions: the script records, the reader judges (`<part>-checks-<run>-<app>.json`, its `facts`; a step that
// stopped is a row "….FAILED" there).
//
//   cells    (three apps) 9a to 9d, A3: every state outside review as the manager roles, the Site Administrator,
//            authors and reviewers who are managers, the Section Editor and the assistants see it; "Assign Editor"
//            pressed by the assistants; the typed address of a draft and of a conflict row
//   sched    (three apps) 9g to 9i, v10: scheduled and published on screen from Copyediting and Production, a
//            copyedited file uploaded first, every view before and after
//   wizard   (three apps) 9c, A2: "Complete submission" on another person's draft, through to the submit
//   assign   (OJS OMP) 9d, 13: "Assign Editor" from the row: ways out, the assignment, the counts, no reload
//   panel    (three apps) 11: "View" per role, the address, reload, a fresh browser, closing, the browser's Back
//   bulk     (three apps) 12, v12, 13, Side effects: selection mode, its ways out, one and two drafts deleted
//   page     (three apps) 12, 11, v12: 32 submissions: grayed item, ticks across pages, the last page emptied
//   stale    (three apps) 12, v12: a ticked draft deleted, and submitted, elsewhere before "Confirm"
//   counts   (three apps) 13: a decision and a deletion in the panel, a reviewer assigned from a row (OJS OMP)
//   admin    (three apps) the Actors row: a Site Administrator left with Section Editor, or Reader (roles ended by
//            one SQL statement on the scratch context, as "Remove Role" leaves them)
//   effects  (three apps) Side effects: marks on mail, logs and notifications around a browsing session
//   profile  (three apps) Settings, A8: the opt-out per role, saved and reloaded
//   api      (three apps) note m: the REST deletion no screen sends, one request per state
//   mailjob  the monthly email (note n), on a copy of the install (`ownServer()`): the scheduler's own `test`
//            command and the job queue run there, the emails read in Mailpit; on OPS the scheduler's list alone.
//            Seeds under the lock, then drives its own server.
//
// Helpers: ../../U26-stable-3_5_0/W1/lib.js (one browser per person, snapshots, facts), the version's page objects.
'use strict';

const path = require('path');
const L = require('../../U26-stable-3_5_0/W1/lib');
const {forEachApp, tag, idle, fact, snap, flat, log, sql, serverLog, loc, launch, signIn, apiAs, ownServer, cli} = L;

const ALL = ['cells', 'sched', 'wizard', 'assign', 'panel', 'bulk', 'page', 'stale', 'counts', 'admin', 'effects', 'profile', 'api', 'mailjob'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const YEAR = new Date().getFullYear();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (u) => (u || '').replace(/^https?:\/\/127\.0\.0\.1:\d+\/index\.php/, '').replace(/csrfToken=[^&]+/, '');

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const page_ = (f) => require(path.join(L.REPO, 'shared/playwright/pages', f));
    const appPage = (f) => require(path.join(L.REPO, 'apps', app.name, 'playwright/pages', f));
    const ASSIST = isOPS ? 'editorialBoardMember' : 'copyeditor';
    const DECLINE = isOPS ? 'decline' : 'initialDecline';
    const SEND = isOMP ? ['skipInternalReview'] : ['sendExternalReview'];
    const round = (reviewers) => (isOMP ? {stage: 'external', reviewers} : {reviewers});
    const COPY = {decisions: ['skipExternalReview']}, PROD = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
    const DRAFT = {submitted: false};
    await app.api.bootstrapProbe(app.contextPath);

    // ---------------------------------------------------------------- seeding
    async function context(prefix, people, extra = {}) {
        const J = tag(`u23vk3${prefix}`), u = {}, n = {};
        for (const [k, g, f] of people) { u[k] = k === 'admin' ? 'admin' : `${J}${k}`; n[k] = `${g} ${f}`; }
        // OPS: a server's own section stores no abstract word limit, and "Title & Abstract" then answers 500 (NOTES.md)
        await app.api.createContext({tag: J, ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE'}]} : {}), context: {name: `K3 ${prefix}`, contactName: 'K3 Contact', contactEmail: `${J}c@mail.test`}, ...extra,
            users: people.map(([k, g, f, roles, more]) => ({username: u[k], ...(k === 'admin' ? {} : {givenName: g, familyName: f}), roles: [].concat(roles), ...(more || {})}))});
        fact('context', J);
        return {J, u, n};
    }
    async function sub(j, key, spec = {}) {
        const s = {...spec};
        if (s.participants) s.participants = s.participants.map(([k, role, more]) => ({username: j.u[k], role, ...(more || {})}));
        if (s.reviewers) { s.decisions = [...SEND, ...(s.then || [])]; s.reviewRounds = [round(s.reviewers.map(([k, status, more]) => ({username: j.u[k], status, ...(more || {})})))]; delete s.reviewers; delete s.then; }
        const r = await app.api.createSubmission({tag: `${j.J}${key.toLowerCase()}`.slice(0, 60), context: j.J, submitter: s.by ? j.u[s.by] : j.u.au, title: `${key} ${j.J}`, ...Object.fromEntries(Object.entries(s).filter(([k]) => k !== 'by'))});
        return {id: r.submissionId, key, title: `${key} ${j.J}`};
    }
    const trySub = async (j, key, spec) => { try { return await sub(j, key, spec); } catch (e) { fact(`seed-${key}`, `FAILED ${flat(e.message, 400)}`); return null; } };

    // ---------------------------------------------------------------- reads
    const settleList = (page) => page.waitForFunction(() => ![...document.querySelectorAll('main table tbody tr')].some((tr) => /^\s*Loading/.test(tr.innerText)), null, {timeout: 15_000}).catch(() => {});
    const settleBadges = (page) => page.waitForFunction(() => { const b = [...document.querySelectorAll('#app-nav a')].map((a) => a.innerText.trim()); return b.some((x) => /^\d/.test(x)) && !b.some((x) => /^-\s/.test(x)); }, null, {timeout: 12_000}).catch(() => {});
    async function readList(page) {
        await settleList(page);
        return page.evaluate(() => {
            const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const vis = (e) => e.getClientRects().length > 0;
            const main = document.querySelector('main') || document.body;
            const table = [...main.querySelectorAll('table')].find((x) => !x.closest('[role=dialog]'));
            const btn = (re) => [...main.querySelectorAll('button')].filter((b) => vis(b) && re.test(t(b.innerText)) && !b.closest('table') && !b.closest('[role=dialog]')).map((b) => ({text: t(b.innerText), disabled: b.disabled}));
            const box = main.querySelector('input[type=search]');
            return {url: location.search, h1: t((main.querySelector('h1') || {}).innerText), search: box ? box.value : null,
                above: btn(/^(Delete Incomplete Submissions|Cancel)$/),
                controls: [...main.querySelectorAll('button')].filter((b) => vis(b) && !b.closest('table') && !b.closest('[role=dialog]')).map((b) => t(b.getAttribute('aria-label') || b.innerText)).filter(Boolean),
                chips: [...main.querySelectorAll('.bg-selection-light')].filter((c) => !c.closest('table')).map((c) => t(c.innerText)),
                foot: (main.innerText.match(/Showing \d+ to \d+ of \d+/) || [null])[0],
                rows: table ? [...table.querySelectorAll('tbody tr')].map((tr) => {
                    const b = tr.querySelector('input[type=checkbox]');
                    const r = b && b.getBoundingClientRect();
                    return {cells: [...tr.children].map((td) => t(td.innerText)), buttons: [...tr.querySelectorAll('button, a')].map((x) => t(x.innerText)).filter(Boolean),
                        box: b ? {checked: b.checked, disabled: b.disabled, srOnly: b.classList.contains('sr-only'), size: `${Math.round(r.width)}x${Math.round(r.height)}`, describedby: b.getAttribute('aria-describedby'), label: b.getAttribute('aria-label')} : null};
                }) : null,
                nav: [...document.querySelectorAll('#app-nav a')].map((a) => t(a.innerText)).filter((x) => /^(\d|-\s)/.test(x))};
        });
    }
    const brief = (l, J) => ({url: l.url, h1: l.h1, ...(l.search ? {search: l.search} : {}), above: l.above.map((b) => `${b.text}${b.disabled ? ' [disabled]' : ''}`), ...(l.chips.length ? {chips: l.chips} : {}), foot: l.foot, nav: l.nav,
        rows: (l.rows || []).map((r) => `${r.cells.join(' | ').split(J).join('T')} «${r.buttons.join(', ')}»${r.box ? ` {box ${r.box.checked ? 'ticked' : 'empty'}${r.box.disabled ? ' disabled' : ''}${r.box.srOnly ? ' sr-only' : ''}}` : ''}`)});
    async function now(a, label, {png = true} = {}) { await idle(a.page).catch(() => {}); await settleBadges(a.page); const l = brief(await readList(a.page), a.ctx); if (png) await snap(a.page, label); fact(label, l); return l; }
    const dash = (ctx, view, q = '') => `/index.php/${ctx}/dashboard/editorial${view ? `?currentViewId=${view}${q}` : ''}`;
    const mine = (ctx, view) => `/index.php/${ctx}/dashboard/mySubmissions${view ? `?currentViewId=${view}` : ''}`;
    const rowOf = (page, title) => page.locator('main table tbody tr').filter({hasText: title}).first();
    const go = async (a, url) => { const r = await a.page.goto(url); await idle(a.page).catch(() => {}); await settleList(a.page); return r && r.status(); };
    async function windows(page) {
        return page.evaluate(() => {
            const t = (s) => (s || '').replace(/\s+/g, ' ').trim(); const vis = (e) => e.getClientRects().length > 0;
            return [...document.querySelectorAll('[role=dialog]')].filter(vis).map((d) => ({heads: [...d.querySelectorAll('h1,h2,h3')].filter(vis).map((h) => t(h.innerText)).filter(Boolean).slice(0, 6), text: t(d.innerText).slice(0, 420), buttons: [...d.querySelectorAll('button')].filter(vis).map((b) => t(b.getAttribute('aria-label') || b.innerText)).filter(Boolean).slice(0, 16)}));
        });
    }
    const viewLink = (page, name) => page.locator('#app-nav a[href*="dashboard/editorial"]').filter({has: page.getByText(name, {exact: true})}).first();
    async function press(page, view) {
        const link = viewLink(page, view);
        if (!(await link.isVisible().catch(() => false))) { await page.locator('#app-nav [aria-controls]').filter({hasText: 'Editor Dashboard'}).first().click(); await sleep(400); }
        await link.click({timeout: T}); await idle(page); await sleep(500); await idle(page);
    }
    const VIEWS = isOPS ? ['Assigned to me', 'Active submissions', 'All in production stage', 'Scheduled for publication', 'Published', 'Declined']
        : ['Assigned to me', 'Active submissions', 'Needs editor', 'All in submission stage', 'All in review stage', 'All in copyediting stage', 'All in production stage', 'Scheduled for publication', 'Published', 'Declined'];
    async function allViews(a, label, views = VIEWS) {
        await go(a, dash(a.ctx)); const out = {};
        for (const v of views) { if (!(await viewLink(a.page, v).count())) { out[v] = 'no such view'; continue; } await press(a.page, v); const l = brief(await readList(a.page), a.ctx); await snap(a.page, `${label}-${v.replace(/\W+/g, '-')}`); out[v] = {h1: l.h1, rows: l.rows}; }
        await settleBadges(a.page); out.nav = brief(await readList(a.page), a.ctx).nav;
        fact(label, out); return out;
    }
    function traffic(page) {
        const seen = [];
        const h = (r) => { const u = strip(r.url()); if (/\/api\/v1\//.test(u) || r.status() >= 400) seen.push(`${r.request().method()}${r.request().headers()['x-http-method-override'] ? `(${r.request().headers()['x-http-method-override']})` : ''} ${r.status()} ${u.slice(0, 200)}`); };
        page.on('response', h);
        return {seen, stop: () => { page.off('response', h); return seen.filter((x) => !/_i18n/.test(x)); }};
    }
    /** Heading, row count and badges without a reload: every change within `seconds` of `t0`. */
    async function timeline(page, t0, seconds = 9) {
        const out = []; let last = '';
        while (Date.now() - t0 < seconds * 1000) {
            const s = await page.evaluate(() => { const t = (x) => (x || '').replace(/\s+/g, ' ').trim(); const m = document.querySelector('main') || document.body; const tb = [...m.querySelectorAll('table')].find((x) => !x.closest('[role=dialog]')); return {h1: t((m.querySelector('h1') || {}).textContent), rows: tb ? tb.querySelectorAll('tbody tr').length : null, nav: [...document.querySelectorAll('#app-nav a')].map((a) => t(a.textContent)).filter((x) => /^[1-9]\d*\s/.test(x)).join(', ')}; }).catch(() => null);
            const k = JSON.stringify(s); if (s && k !== last) { out.push({ms: Date.now() - t0, ...s}); last = k; }
            await sleep(250);
        }
        return out;
    }
    /** A mark on what the page's reload would replace: gone when the document was loaded again. */
    const plant = (page) => page.evaluate(() => { window.__k3 = 1; });
    const planted = (page) => page.evaluate(() => !!window.__k3).catch(() => null);

    // ---------------------------------------------------------------- selection mode
    const more = (page) => page.locator('main').getByRole('button', {name: 'More Actions', exact: true}).first();
    const item = (page) => page.getByRole('menuitem', {name: 'Delete Incomplete Submissions'}).first();
    const above = (page, name) => page.locator('main').getByRole('button', {name, exact: true}).first();
    const boxOf = (page, title) => rowOf(page, title).locator('input[type=checkbox]');
    const confirmWin = (page) => page.getByRole('dialog').filter({hasText: 'Confirm Delete of Incomplete Submissions'}).last();
    async function menuState(page, label) {
        await more(page).click({timeout: T}); await item(page).waitFor({timeout: T});
        const s = await page.getByRole('menuitem').evaluateAll((els) => els.map((e) => ({text: e.innerText.trim(), ariaDisabled: e.getAttribute('aria-disabled'), dataDisabled: e.hasAttribute('data-disabled'), color: getComputedStyle(e.querySelector('button, span') || e).color})));
        await snap(page, `${label}-menu`); return s;
    }
    const closeMenu = async (page) => { await page.getByRole('menu').first().press('Escape').catch(() => {}); await sleep(300); };
    async function enter(page) { await more(page).click({timeout: T}); await item(page).click({timeout: T}); await above(page, 'Cancel').waitFor({timeout: T}); await sleep(200); }
    async function openConfirm(page) { await above(page, 'Delete Incomplete Submissions').click({timeout: T}); await confirmWin(page).waitFor({timeout: T}); await sleep(400); }
    async function confirm(a, label, {watch = true} = {}) {
        const w = traffic(a.page); await plant(a.page); const t0 = Date.now();
        await confirmWin(a.page).getByRole('button', {name: 'Confirm', exact: true}).click();
        const o = {timeline: watch ? await timeline(a.page, t0) : null};
        await idle(a.page); await sleep(500); o.sameDocument = await planted(a.page); o.windows = await windows(a.page);
        const s = await snap(a.page, `${label}-after-confirm`); o.notices = s.notices;
        for (let i = 0; i < 3 && (await a.page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).count()); i++) {
            await a.page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last().click(); await sleep(700);
            o[`windowsAfterOK${i + 1}`] = await windows(a.page);
        }
        if (await confirmWin(a.page).count()) { await confirmWin(a.page).getByRole('button', {name: 'Cancel', exact: true}).click().catch(() => {}); await sleep(600); o.dialogStayedOpen = true; }
        await now(a, `${label}-right-after`); o.traffic = w.stop(); fact(`${label}-confirm`, o); return o;
    }
    const inDb = (ids) => sql(app, `select submission_id, coalesce(submission_progress,'') from submissions where submission_id in (${ids.join(',')}) order by 1`).split('\n').filter(Boolean);
    const answerError = async (page) => { const ok = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}); let n = 0; while (n < 4 && (await ok.count())) { await ok.last().click().catch(() => {}); n++; await sleep(700); } return n; };

    // ---------------------------------------------------------------- marks on what a screen may leave behind
    const mark = () => ({at: new Date(), log: sql(app, 'select coalesce(max(log_id),0) from event_log').trim(), email: sql(app, 'select coalesce(max(log_id),0) from email_log').trim(), note: sql(app, 'select coalesce(max(notification_id),0) from notifications').trim(), job: sql(app, 'select coalesce(max(id),0) from jobs').trim()});
    async function since(j, m, ids) {
        const uids = sql(app, `select user_id from users where username like '${j.J}%'`).split('\n').filter(Boolean).join(',');
        const mail = {}; for (const [k, name] of Object.entries(j.u)) if (k !== 'admin') mail[k] = await app.mail.count({to: `${name}@mail.test`, since: m.at}).catch((e) => flat(e.message, 80));
        mail.contact = await app.mail.count({to: `${j.J}c@mail.test`, since: m.at}).catch((e) => flat(e.message, 80));
        return {eventLog: sql(app, `select event_type, assoc_type, assoc_id, message from event_log where log_id > ${m.log} and (user_id in (${uids}) or assoc_id in (${ids.join(',')}))`), emailLog: sql(app, `select subject from email_log where log_id > ${m.email} and assoc_id in (${ids.join(',')})`), notifications: sql(app, `select user_id, type, level, assoc_id from notifications where notification_id > ${m.note} and user_id in (${uids})`), jobs: sql(app, `select queue, left(payload, 160) from jobs where id > ${m.job}`), mail};
    }

    // ---------------------------------------------------------------- publishing on the screens (U22's kept K3)
    async function publish(m, id, {issue = null, button = 'Publish', future = false, label}) {
        const page = m.page;
        if (isOJS) {
            const {PublishScreen} = appPage('PublishSchedulePages.js'); const s = new PublishScreen(page, m.ctx);
            await page.goto(`/index.php/${m.ctx}/user/profile`); await s.gotoEditorial(id); await s.selectPage('Title & Abstract');
            await s.pressPublishAndPickIssue(issue); await snap(page, `${label}-window`); await s.confirmPublishing(button); await idle(page); await sleep(800);
        } else {
            const {WorkflowPage} = page_('WorkflowPage.js');
            await page.goto(`/index.php/${m.ctx}/user/profile`); await page.goto(`/index.php/${m.ctx}/dashboard/editorial?workflowSubmissionId=${id}`);
            await page.getByRole('dialog').first().waitFor({timeout: T}); await idle(page); await sleep(1000);
            const link = await new WorkflowPage(page, m.ctx).revealPublicationEntry(isOMP ? 'Catalog Entry' : 'Preprint entry');
            await link.click(); await idle(page); await sleep(1200);
            if (future) {
                const field = page.locator('.pkpFormField').filter({has: page.locator('label.pkpFormFieldLabel').filter({hasText: isOMP ? /^Date Published/ : /^Date Posted/})}).first();
                await field.locator('input').first().fill(`${YEAR + 4}-01-01`);
                const saved = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
                await field.locator('xpath=ancestor::form[1]').getByRole('button', {name: 'Save', exact: true}).first().click();
                fact(`${label}-date-saved`, (await saved).status()); await sleep(1000);
            }
            await page.getByRole('button', {name: isOMP ? 'Publish' : 'Post', exact: true}).first().click({timeout: T}); await idle(page); await sleep(1000);
            const win = page.getByRole('dialog').filter({hasText: isOMP ? /catalog entry public/ : /post this/}).last(); await snap(page, `${label}-window`);
            const done = page.waitForResponse((r) => /\/publish\b/.test(r.url()), {timeout: T});
            await win.getByRole('button', {name: isOMP ? 'Publish' : 'Post', exact: true}).last().click(); fact(`${label}-publish`, (await done).status()); await idle(page); await sleep(1000);
        }
        await snap(page, `${label}-after`);
    }
    /** One file into "Copyedited Files" on screen (U22's kept I28): "Upload/Select Files", the file wizard, "OK". */
    async function uploadCopyedited(a, id, file) {
        const page = a.page; await go(a, `/index.php/${a.ctx}/user/profile`); await go(a, `${dash(a.ctx)}?workflowSubmissionId=${id}&workflowMenuKey=workflow_4`);
        const grid = page.getByRole('table', {name: 'Copyedited Files', exact: true}); await grid.waitFor({timeout: T}); await idle(page);
        await page.getByRole('button', {name: 'Upload/Select Files', exact: true}).nth(1).click(); await idle(page);
        const top = () => page.locator('[role="dialog"]:visible').last();
        let up = top().getByRole('link', {name: /Upload|Add/}).first(); await sleep(1200); await idle(page);
        if (!(await up.count())) up = top().getByRole('button', {name: /Upload|Add/}).first();
        await up.click(); await idle(page);
        const wiz = page.getByRole('dialog').filter({has: page.locator('div[id^="fileUploadWizard"]')}).last(); await wiz.locator('input[type="file"]').waitFor({state: 'attached', timeout: T});
        const genre = wiz.locator('select[id^="genreId"]');
        if (await genre.count()) { const v = await genre.locator('option').evaluateAll((els) => (els.find((o) => o.value && !/^(Select|Choose)/i.test(o.text)) || {}).value); if (v) await genre.selectOption(v); }
        await wiz.locator('input[type="file"]').setInputFiles(L.txtNamed(file));
        const next = wiz.getByRole('button', {name: 'Continue', exact: true}); await next.waitFor({timeout: T}); await idle(page); await next.click(); await idle(page); await sleep(900); await next.click(); await idle(page);
        await wiz.getByRole('button', {name: 'Complete', exact: true}).click({timeout: T}); await idle(page); await sleep(1500); await idle(page);
        await top().getByRole('button', {name: /^(OK|Save)$/}).last().click(); await idle(page); await sleep(1500); await idle(page);
        const rows = await grid.locator('tbody tr').allInnerTexts().then((r) => r.map((x) => flat(x, 120))).catch(() => null); await snap(page, `copyedited-${file.replace(/\W/g, '')}`); return rows;
    }

    const parts = {};

    // ================================================================ cells
    parts.cells = async () => {
        const rv = !isOPS;
        const people = [['mg', 'Max', 'Manager', 'manager'], ['se', 'Sue', 'Section', 'sectionEditor'], ['as', 'Cat', 'Assistant', ASSIST], ['au', 'Ada', 'Author', 'author'], ['cb', 'Cob', 'Combo', ['manager', 'author']], ['sa', 'Sol', 'Sectionauthor', ['sectionEditor', 'author']], ['admin', 'admin', 'admin', rv ? ['author', 'externalReviewer'] : ['author']]];
        if (rv) people.push(['ed', 'Edda', 'Editorly', 'editor'], ['ea', 'Eve', 'Editorauthor', ['editor', 'author']], ['pa', 'Pam', 'Productionauthor', ['productionEditor', 'author']], ['fu', 'Fern', 'Funding', 'funding'], ['cr', 'Cree', 'Comboreviewer', ['manager', 'externalReviewer']], ['ce', 'Cal', 'Editorreviewer', ['editor', 'externalReviewer']], ['cx', 'Cox', 'Everything', ['manager', 'author', 'externalReviewer']], ['rv', 'Rhea', 'Revone', 'externalReviewer']);
        if (isOMP) people.push(['ir', 'Ira', 'Internal', 'internalReviewer']);
        const j = await context('c', people); const S = {};
        const add = async (k, spec) => { S[k] = await trySub(j, k, spec); };
        await add('Own', {by: 'cb'}); await add('Coauthored', {participants: [['cb', 'author']]}); await add('OwnManaged', {by: 'cb', participants: [['cb', 'manager']]});
        await add('OwnDraft', {by: 'cb', ...DRAFT}); await add('OwnDeclined', {by: 'cb', decisions: [DECLINE]}); await add('OwnPublished', {by: 'cb', published: true});
        await add('AdminOwn', {by: 'admin'}); await add('SaOwn', {by: 'sa'}); await add('SaOwnAssigned', {by: 'sa', participants: [['sa', 'sectionEditor']]});
        await add('Draft', DRAFT); await add('DraftWithEditor', {...DRAFT, participants: [['se', 'sectionEditor']]});
        await add('Unassigned', {}); await add('SectionAssigned', {participants: [['se', 'sectionEditor']]}); await add('RecommendAssigned', {participants: [['se', 'sectionEditor', {recommendOnly: true}]]}); await add('AssistantAssigned', {participants: [['as', ASSIST]]}); await add('ManagerAssigned', {participants: [['mg', 'manager']]});
        await add('Declined', {decisions: [DECLINE], participants: [['se', 'sectionEditor']]});
        if (rv) {
            await add('EaOwn', {by: 'ea'}); await add('EaOwnAssigned', {by: 'ea', participants: [['ea', 'editor']]}); await add('RevEdited', {reviewers: [['ce', 'accepted']], participants: [['ce', 'editor']]}); await add('RevByEditor', {reviewers: [['ce', 'accepted']]}); await add('PaOwn', {by: 'pa'}); await add('EditorAssigned', {participants: [['ed', 'editor']]}); await add('FundingAssigned', {participants: [['fu', 'funding']]});
            await add('RevInvited', {reviewers: [['cr', 'invited']]}); await add('RevDone', {reviewers: [['cr', 'completed']]}); await add('RevRefused', {reviewers: [['cr', 'declined']]}); await add('RevManaged', {reviewers: [['cr', 'accepted']], participants: [['cr', 'manager']]});
            await add('AdminReviews', {reviewers: [['admin', 'invited']]}); await add('AuthorAndReviewer', {by: 'cx', reviewers: [['cx', 'accepted']]});
            await add('DeclinedInReview', {reviewers: [['rv', 'completed']], then: ['decline']});
            await add('Copyediting', {...COPY}); await add('CopyeditingAssigned', {...COPY, participants: [['as', ASSIST], ['se', 'sectionEditor']]});
            if (isOMP) await add('DeclinedInternal', {decisions: ['sendInternalReview', 'decline'], reviewRounds: [{stage: 'internal', reviewers: [{username: j.u.ir, status: 'completed'}]}]});
        }
        await add('Production', {...PROD}); await add('ProductionAssigned', {...PROD, participants: [['se', 'sectionEditor']]});
        fact('seeds', Object.fromEntries(Object.entries(S).map(([k, s]) => [k, s && s.id])));
        const A = {};
        for (const k of ['mg', 'cb', 'cr', 'cx', 'ce', 'ea', 'pa', 'ed', 'admin', 'se', 'sa', 'as', 'fu'].filter((x) => j.u[x])) await L.sect(`list-${k}`, async () => {
            const a = A[k] = await L.actor(app, j.u[k], j.J); await allViews(a, `list-${k}`, isOPS ? ['Active submissions', 'Declined', 'Published'] : ['Active submissions', 'Needs editor', 'Declined', 'Published']);
        });
        await L.sect('declined-view', async () => { // 9b: the row keeps its "View"
            const a = A.mg; await go(a, dash(j.J, 'declined')); await rowOf(a.page, S.Declined.title).getByRole('button', {name: 'View', exact: true}).click(); await a.page.getByRole('dialog').first().waitFor({timeout: T}); await idle(a.page); await sleep(800);
            await snap(a.page, 'declined-panel'); fact('declined-panel', {url: strip(a.page.url()), windows: await windows(a.page)});
        });
        await L.sect('draft-address', async () => { // 9c: the typed address of a draft
            for (const k of ['mg', 'se', 'as']) await L.sect(`draft-address-${k}`, async () => {
                const a = A[k]; await go(a, `/index.php/${j.J}/user/profile`); await go(a, `${dash(j.J, 'active')}&workflowSubmissionId=${k === 'se' ? S.DraftWithEditor.id : S.Draft.id}`); await sleep(1200); await idle(a.page);
                await snap(a.page, `draft-address-${k}`); fact(`draft-address-${k}`, {url: strip(a.page.url()), windows: await windows(a.page)}); await answerError(a.page);
            });
        });
        await L.sect('conflict-address', async () => { // the sweep: the same address on a conflict row
            for (const [k, s] of [['cb', S.Own], ['cb', S.OwnDraft], ['cr', S.RevInvited]].filter(([k, s]) => A[k] && s)) await L.sect(`conflict-address-${k}-${s.key}`, async () => {
                const a = A[k]; await go(a, `/index.php/${j.J}/user/profile`); await go(a, `${dash(j.J, 'active')}&workflowSubmissionId=${s.id}`); await sleep(1200); await idle(a.page);
                await snap(a.page, `conflict-address-${s.key}`); fact(`conflict-address-${k}-${s.key}`, {url: strip(a.page.url()), windows: await windows(a.page)}); await answerError(a.page);
            });
        });
        if (rv) await L.sect('assistants-assign', async () => { // 9d: the button where an assistant has the row
            for (const [k, s] of [['as', S.AssistantAssigned], ['fu', S.FundingAssigned], ['se', S.RecommendAssigned]]) await L.sect(`assign-by-${k}`, async () => {
                const a = A[k]; await go(a, dash(j.J, 'active')); const b = rowOf(a.page, s.title).getByRole('button', {name: 'Assign Editor', exact: true}); const o = {offered: await b.count()};
                if (o.offered) { const w = traffic(a.page); await b.click(); await sleep(1800); await idle(a.page); o.windows = await windows(a.page); o.traffic = w.stop(); await snap(a.page, `assign-by-${k}`); }
                fact(`assign-by-${k}`, o);
            });
        });
        await L.sect('draft-by-se', async () => { // 9c, A2: "Complete submission" for a Section Editor on the draft
            const a = A.se; await go(a, dash(j.J, 'active')); const b = rowOf(a.page, S.DraftWithEditor.title).getByRole('button', {name: 'Complete submission', exact: true}); const o = {offered: await b.count()};
            if (o.offered) { await b.click(); await a.page.waitForURL(/submission\?id=/, {timeout: T}); await idle(a.page); await sleep(1000); o.url = strip(a.page.url()); o.h1 = flat(await a.page.locator('h1').first().innerText().catch(() => null), 120); o.steps = await a.page.locator('.pkpSteps__step__label').allInnerTexts().catch(() => null); await snap(a.page, 'draft-by-se'); }
            fact('draft-by-se', o);
        });
    };

    // ================================================================ sched (v10)
    parts.sched = async () => {
        const j = await context('p', [['mg', 'Max', 'Manager', 'manager'], ['se', 'Sue', 'Section', 'sectionEditor'], ['au', 'Ada', 'Author', 'author']], isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: YEAR + 1}]} : {});
        const S = {}, team = {participants: [['se', 'sectionEditor']]};
        if (isOPS) for (const k of ['ProdSched', 'ProdPub', 'ProdStay']) S[k] = await sub(j, k, team);
        else { for (const k of ['CopySched', 'CopyPub', 'CopyStay']) S[k] = await sub(j, k, {...COPY, ...team}); for (const k of ['ProdSched', 'ProdPub', 'ProdStay']) S[k] = await sub(j, k, {...PROD, ...team}); }
        S.Fresh = await sub(j, 'Fresh', team);
        const mg = await L.actor(app, j.u.mg, j.J), se = await L.actor(app, j.u.se, j.J);
        await allViews(mg, 'before');
        if (!isOPS) {
            await L.sect('upload', async () => { fact('upload-1', await uploadCopyedited(mg, S.CopyStay.id, 'one.txt')); await go(mg, dash(j.J, 'active')); await now(mg, 'after-one-file'); });
            await L.sect('upload2', async () => { fact('upload-2', await uploadCopyedited(mg, S.CopySched.id, 'two.txt')); await go(mg, dash(j.J, 'active')); await now(mg, 'after-two-files'); });
        }
        for (const k of ['CopySched', 'CopyPub', 'ProdSched', 'ProdPub'].filter((x) => S[x])) {
            const sched = /Sched/.test(k);
            await L.sect(k, () => publish(mg, S[k].id, {label: k, future: sched, issue: sched ? `Vol. 2 No. 1 (${YEAR + 1})` : 'Vol. 1 No. 1 (2025)', button: sched ? 'Schedule For Publication' : 'Publish'}));
        }
        await allViews(mg, 'after'); await allViews(se, 'after-se');
    };

    // ================================================================ wizard (A2)
    parts.wizard = async () => {
        const j = await context('w', [['mg', 'Max', 'Manager', 'manager'], ['au', 'Ada', 'Author', 'author']]);
        const D = await sub(j, 'StuckDraft', DRAFT); const mg = await L.actor(app, j.u.mg, j.J), page = mg.page;
        await go(mg, dash(j.J, 'active')); await now(mg, 'list-before');
        await loc(page, 'dashboard row: "Complete submission"', rowOf(page, D.title).getByRole('button', {name: 'Complete submission', exact: true}));
        await rowOf(page, D.title).getByRole('button', {name: 'Complete submission', exact: true}).click(); await page.waitForURL(/submission\?id=/, {timeout: T}); await page.locator('.pkpSteps').first().waitFor({timeout: T}); await idle(page); await sleep(800);
        await snap(page, 'landed'); fact('landed', {url: strip(page.url()), text: flat(await page.locator('main').first().innerText(), 500)});
        const m = mark(); const newTitle = `Finished by Max ${j.J}`;
        const {waitForEditorReady} = require(path.join(L.REPO, 'shared/playwright/support/richtext.js'));
        const typeTitle = async () => { await waitForEditorReady(page, 'titleAbstract-title-control-en'); const b = page.frameLocator('#titleAbstract-title-control-en_ifr').locator('body'); await b.click(); await page.keyboard.press('Control+A'); await b.pressSequentially(newTitle, {delay: 10}); };
        await typeTitle(); await snap(page, 'typed');
        if (isOJS) { const {SubmissionWizardPage} = appPage('SubmissionWizardPage.js'); const w = new SubmissionWizardPage(page, j.J); await w.continueTo('Upload Files'); await w.uploadFile(); await w.continueTo('Contributors'); await snap(page, 'contributors'); await w.continueTo('For the Editors'); await w.continueToReview(D.id); await snap(page, 'review'); await w.submitAndConfirm(); }
        else { const W = appPage('SubmissionWizardPages.js'); if (isOMP) await W.completeAndSubmitDraft(page, 'k3.txt'); else await W.completeAndSubmitDraft(page, {galley: true, message: /Are you sure you want to submit/}); }
        await idle(page); await snap(page, 'submitted'); fact('submitted', {url: strip(page.url()), text: flat(await page.locator('main').first().innerText(), 500), db: inDb([D.id]), assignments: sql(app, `select u.username, ugs.setting_value from stage_assignments sa join users u using (user_id) join user_group_settings ugs on ugs.user_group_id = sa.user_group_id and ugs.setting_name = 'name' and ugs.locale = 'en' where sa.submission_id = ${D.id}`).split(j.J).join('T')});
        await sleep(3000); fact('effects', await since(j, m, [D.id]));
        await go(mg, dash(j.J, 'active')); await now(mg, 'list-after');
        const au = await L.actor(app, j.u.au, j.J); await go(au, mine(j.J, 'active')); await now(au, 'author-after');
    };

    // ================================================================ assign (9d, 13)
    parts.assign = async () => {
        if (isOPS) { fact('assign', 'no row of a preprint server offers an assignment (cells)'); return; }
        const j = await context('a', [['mg', 'Max', 'Manager', 'manager'], ['se', 'Sue', 'Section', 'sectionEditor'], ['au', 'Ada', 'Author', 'author']]);
        const S = {One: await sub(j, 'One'), Two: await sub(j, 'Two')}; const mg = await L.actor(app, j.u.mg, j.J), page = mg.page;
        const {AssignParticipantWindow} = page_('StageParticipantsPages.js'); const win = new AssignParticipantWindow(page); const label = isOMP ? 'Series editor' : 'Section editor';
        const open = async () => { await rowOf(page, S.One.title).getByRole('button', {name: 'Assign Editor', exact: true}).click(); await win.expectOpen(); await idle(page); };
        await go(mg, dash(j.J, 'needs-editor')); await now(mg, 'before');
        await L.sect('ways-out', async () => {
            await open(); await snap(page, 'window'); fact('window', {title: flat(await win.title().innerText()), roles: await win.roleOptions(), url: strip(page.url()), windows: await windows(page)});
            await win.chooseRole(label); await win.search(); await win.choosePerson(j.n.se); await win.cancelLink().click(); await sleep(1200); await idle(page); fact('cancel-chosen', {native: mg.nativeDialogs.splice(0), windows: await windows(page)}); await now(mg, 'after-cancel');
            await open(); await win.searchBox().click(); await win.searchBox().pressSequentially('Sue'); await win.closeControl().first().click(); await sleep(1200); await idle(page); fact('close-caret-in', {native: mg.nativeDialogs.splice(0), windows: await windows(page)}); await now(mg, 'after-close');
        });
        await L.sect('assigned', async () => {
            await go(mg, dash(j.J, 'needs-editor')); await open(); await win.chooseRole(label); await win.search(); await win.choosePerson(j.n.se); await plant(page); const w = traffic(page); const t0 = Date.now(); await win.ok(); const o = {timeline: await timeline(page, t0, 11), sameDocument: await planted(page), traffic: w.stop()};
            const s = await snap(page, 'assigned'); o.notices = s.notices; fact('assigned', o); await now(mg, 'needs-editor-after');
            await press(page, 'Active submissions'); await now(mg, 'active-after'); await page.reload(); await now(mg, 'active-reloaded');
        });
    };

    // ================================================================ panel (11)
    parts.panel = async () => {
        const j = await context('v', [['mg', 'Max', 'Manager', 'manager'], ['m2', 'Mo', 'Othermanager', 'manager'], ['se', 'Sue', 'Section', 'sectionEditor'], ['as', 'Fern', 'Assistant', isOPS ? ASSIST : 'funding'], ['au', 'Ada', 'Author', 'author']]);
        const team = {participants: [['se', 'sectionEditor'], ['as', isOPS ? ASSIST : 'funding']]}; const S = {};
        for (const k of ['ZebraA', 'ZebraB', 'ZebraC', 'Plain']) S[k] = await sub(j, k, team);
        for (const k of ['ZebraD1', 'ZebraD2', 'ZebraD3']) S[k] = await sub(j, k, {...DRAFT, participants: [['se', 'sectionEditor'], ['as', isOPS ? ASSIST : 'funding']]});
        const m2 = await L.actor(app, j.u.m2, j.J);
        const closePanel = async (a) => { await a.page.getByRole('dialog').last().getByRole('button', {name: 'Close', exact: true}).first().click({timeout: T}); await sleep(900); await idle(a.page); };
        let n = 0;
        for (const k of ['mg', 'se', 'as']) await L.sect(`role-${k}`, async () => {
            const a = await L.actor(app, j.u[k], j.J), page = a.page; n++; const o = {};
            await go(a, dash(j.J, 'active')); const box = page.locator('main').getByRole('searchbox').first(); await box.click(); await box.pressSequentially('Zebra'); await box.press('Enter'); await idle(page); await sleep(800);
            await page.locator('main table thead').getByRole('button', {name: /ID/}).first().click(); await idle(page); await sleep(700); o.before = await now(a, `${k}-1-list`);
            const v = rowOf(page, S.ZebraB.title).getByRole('button', {name: 'View', exact: true}); await v.click(); await page.getByRole('dialog').first().waitFor({timeout: T}); await idle(page); await sleep(1200);
            o.opened = {url: strip(page.url()), windows: await windows(page)}; await snap(page, `${k}-2-open`);
            if (await page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).count()) { o.refused = true; await answerError(page); }
            else {
                await L.sect(`${k}-entry`, async () => { const {WorkflowPage} = page_('WorkflowPage.js'); const link = await new WorkflowPage(page, j.J).revealPublicationEntry('Contributors'); await link.click(); await idle(page); await sleep(1000); o.entry = {url: strip(page.url()), heads: (await windows(page))[0].heads}; await snap(page, `${k}-3-entry`); });
                const address = page.url(); await page.reload(); await idle(page); await sleep(1500); await idle(page); o.reloaded = {url: strip(page.url()), heads: ((await windows(page))[0] || {}).heads}; await snap(page, `${k}-4-reloaded`);
                await L.sect(`${k}-shared`, async () => { const b = await L.actor(app, j.u[k], j.J); await b.page.goto(address); await idle(b.page); await sleep(1500); await idle(b.page); o.shared = {url: strip(b.page.url()), heads: ((await windows(b.page))[0] || {}).heads}; await snap(b.page, `${k}-5-shared`); await b.close(); });
            }
            // somebody else changes the list while the panel stands open
            await L.sect(`${k}-elsewhere`, async () => { await go(m2, dash(j.J, 'active')); await enter(m2.page); await boxOf(m2.page, S[`ZebraD${n}`].title).check(); await openConfirm(m2.page); await confirm(m2, `${k}-other-deletes`, {watch: false}); });
            o.behindOpen = brief(await readList(page), j.J); await plant(page); await closePanel(a); o.sameDocument = await planted(page); await settleBadges(page); o.closed = await now(a, `${k}-6-closed`);
            await page.reload(); await idle(page); o.closedReloaded = await now(a, `${k}-7-closed-reloaded`); fact(`role-${k}`, o);
        });
        await L.sect('back', async () => { // the browser's own Back, and Escape
            const a = await L.actor(app, j.u.mg, j.J), page = a.page; const o = {}; await go(a, `/index.php/${j.J}/user/profile`); await go(a, dash(j.J, 'active')); await press(page, 'Declined'); await press(page, 'Active submissions');
            const open = async () => { await rowOf(page, S.ZebraA.title).getByRole('button', {name: 'View', exact: true}).click(); await page.getByRole('dialog').first().waitFor({timeout: T}); await idle(page); await sleep(1000); };
            await open(); await page.keyboard.press('Escape'); await sleep(1000); await idle(page); o.escape = {url: strip(page.url()), windows: (await windows(page)).length};
            if (!o.escape.windows) await open(); await page.goBack(); await idle(page).catch(() => {}); await sleep(1200); o.back = {url: strip(page.url()), windows: (await windows(page)).length, h1: flat(await page.locator('h1').first().innerText().catch(() => null), 80)}; await snap(page, 'back'); await page.goForward(); await idle(page).catch(() => {}); await sleep(1500); o.forward = {url: strip(page.url()), windows: (await windows(page)).length}; await snap(page, 'forward'); fact('back', o);
        });
        await L.sect('unsaved', async () => { // a panel page left once with something changed
            const a = await L.actor(app, j.u.mg, j.J), page = a.page; const {WorkflowPage} = page_('WorkflowPage.js'); const {waitForEditorReady} = require(path.join(L.REPO, 'shared/playwright/support/richtext.js'));
            await go(a, dash(j.J, 'active')); await rowOf(page, S.ZebraA.title).getByRole('button', {name: 'View', exact: true}).click(); await page.getByRole('dialog').first().waitFor({timeout: T}); await idle(page); await sleep(800);
            const link = await new WorkflowPage(page, j.J).revealPublicationEntry('Title & Abstract'); await link.click(); await idle(page); await waitForEditorReady(page, 'titleAbstract-title-control-en'); const b = page.frameLocator('#titleAbstract-title-control-en_ifr').locator('body'); await b.click(); await page.keyboard.press('End'); await b.pressSequentially(' changed');
            a.nativeDialogs.splice(0); await closePanel(a); const o = {native: a.nativeDialogs.splice(0), windows: await windows(page), url: strip(page.url())}; await snap(page, 'unsaved-closed'); o.row = (await readList(page)).rows.map((r) => r.cells[1]).filter((x) => /ZebraA/.test(x)); o.db = sql(app, `select setting_value from publication_settings where setting_name='title' and publication_id in (select publication_id from publications where submission_id = ${S.ZebraA.id})`); fact('unsaved', o);
        });
    };

    // ================================================================ bulk (12)
    parts.bulk = async () => {
        const people = [['mg', 'Max', 'Manager', 'manager'], ['cb', 'Cob', 'Combo', ['manager', 'author']], ['se', 'Sue', 'Section', 'sectionEditor'], ['as', 'Cat', 'Assistant', ASSIST], ['au', 'Ada', 'Author', 'author'], ['co', 'Cy', 'Coauthor', 'author']];
        if (!isOPS) people.push(['ed', 'Edda', 'Editorly', 'editor'], ['pe', 'Pam', 'Productionly', 'productionEditor'], ['fu', 'Fern', 'Funding', 'funding']);
        const j = await context('b', people); const S = {};
        for (const k of ['DraftA', 'DraftB', 'DraftC', 'DraftD', 'DraftE']) S[k] = await sub(j, k, {...DRAFT, participants: [['co', 'author'], ['se', 'sectionEditor'], ['as', ASSIST]]});
        S.OwnDraft = await sub(j, 'OwnDraft', {...DRAFT, by: 'cb'}); S.Subm = await sub(j, 'Subm', {participants: [['se', 'sectionEditor'], ['as', ASSIST]]}); S.Decl = await sub(j, 'Decl', {decisions: [DECLINE]});
        const ids = Object.values(S).map((s) => s.id);
        const mg = await L.actor(app, j.u.mg, j.J), page = mg.page; const A = S.DraftA, open = async (view = 'active') => { await go(mg, dash(j.J, view)); };
        const m0 = mark();
        await L.sect('menu', async () => {
            const o = {}; await open(); await loc(page, '"More Actions" above the dashboard list', more(page)); o.active = await menuState(page, 'active'); await closeMenu(page); await open('published'); o.published = await menuState(page, 'published'); await closeMenu(page);
            await open('declined'); o.declined = await menuState(page, 'declined'); await item(page).click({force: true, timeout: 5000}).catch((e) => { o.pressGrayed = flat(e.message, 120); }); await sleep(600); o.afterPressingGrayed = brief(await readList(page), j.J).above; await closeMenu(page); fact('menu', o);
        });
        await L.sect('mode', async () => {
            await open(); await now(mg, 'mode-off'); await enter(page); await now(mg, 'mode-on'); const l = await readList(page); const o = {boxes: l.rows.map((r) => ({title: r.cells.join(' ').split(j.J).join('T'), box: r.box}))};
            for (const [k, s] of [['draft', A], ['submitted', S.Subm]]) { const r = rowOf(page, s.title); o[k] = {byRole: await r.getByRole('checkbox').count(), byRoleHidden: await r.getByRole('checkbox', {includeHidden: true}).count(), aria: flat(await r.ariaSnapshot(), 500)}; await r.screenshot({path: L.outFile(`bulk-row-${k}.png`)}).catch(() => {}); }
            fact('boxes', o); await loc(page, 'selection mode: a draft row\'s box', boxOf(page, A.title)); await loc(page, 'selection mode: the delete button above the list', above(page, 'Delete Incomplete Submissions'));
            await boxOf(page, A.title).check(); await now(mg, 'mode-ticked'); await boxOf(page, A.title).uncheck(); await now(mg, 'mode-unticked');
        });
        await L.sect('cancels', async () => {
            await open(); await enter(page); await boxOf(page, A.title).check(); await above(page, 'Cancel').click(); await sleep(500); await now(mg, 'cancel-1-above'); await enter(page); await now(mg, 'cancel-2-again');
            await openConfirm(page); await snap(page, 'cancel-3-dialog'); fact('cancel-3-dialog', await windows(page)); await confirmWin(page).getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(700); await now(mg, 'cancel-3-dialog-cancelled'); await enter(page); await now(mg, 'cancel-3-again');
            await boxOf(page, A.title).check(); await above(page, 'Cancel').click(); await sleep(400); await press(page, 'Declined'); await press(page, 'Active submissions'); await enter(page); await now(mg, 'cancel-4-after-other-view'); await above(page, 'Cancel').click();
        });
        const applyDays = async (steps) => { await page.locator('main').getByRole('button', {name: 'Filters', exact: true}).first().click(); const f = page.getByRole('button', {name: 'Apply Filters', exact: true}); await f.waitFor({timeout: T}); await idle(page); const s = page.getByRole('slider').first(); await s.focus(); for (let i = 0; i < steps; i++) await page.keyboard.press('ArrowRight'); await f.click(); await idle(page); await sleep(900); };
        const drops = {
            view: async () => { await press(page, 'Declined'); await now(mg, 'drop-view-there'); await press(page, 'Active submissions'); },
            sameView: async () => { await press(page, 'Active submissions'); },
            search: async () => { const b = page.locator('main').getByRole('searchbox').first(); await b.fill(j.J); await b.press('Enter'); await idle(page); await sleep(900); },
            filter: async () => { await applyDays(1); }, filterNothing: async () => { await applyDays(0); },
            sort: async () => { await page.locator('main table thead').getByRole('button').first().click(); await idle(page); await sleep(900); },
            panel: async () => { await rowOf(page, S.Subm.title).getByRole('button', {name: 'View', exact: true}).click(); await page.getByRole('dialog').first().waitFor({timeout: T}); await idle(page); await sleep(600); await page.getByRole('dialog').last().getByRole('button', {name: 'Close', exact: true}).first().click(); await idle(page); await sleep(900); },
            reload: async () => { await page.reload(); await idle(page); await sleep(500); },
            escape: async () => { await openConfirm(page); await page.keyboard.press('Escape'); await sleep(700); fact('escape-windows', (await windows(page)).length); },
            beside: async () => { await openConfirm(page); await page.mouse.click(5, 890); await sleep(700); fact('beside-windows', (await windows(page)).length); },
        };
        for (const [k, act] of Object.entries(drops)) await L.sect(`drop-${k}`, async () => {
            await open(); await enter(page); await boxOf(page, A.title).check(); await act(); const l = await now(mg, `drop-${k}`);
            if (await confirmWin(page).count()) { await confirmWin(page).getByRole('button', {name: 'Cancel', exact: true}).click().catch(() => {}); await sleep(500); }
            if (!l.above.length && k !== 'filter') { await enter(page); await now(mg, `drop-${k}-again`); }
        });
        fact('drafts-before', inDb(ids)); fact('native', mg.nativeDialogs.splice(0)); fact('effects-before-delete', await since(j, m0, ids));
        await L.sect('others', async () => { // Actors row: who gets "More Actions"
            for (const k of ['se', 'as', 'fu', 'ed', 'pe', 'cb'].filter((x) => j.u[x])) await L.sect(`others-${k}`, async () => {
                const a = await L.actor(app, j.u[k], j.J); await go(a, dash(j.J, 'active')); const l = await now(a, `others-${k}`); const o = {controls: (await readList(a.page)).controls, rows: l.rows.length};
                if (await more(a.page).count()) { await enter(a.page); o.mode = brief(await readList(a.page), j.J).rows; await snap(a.page, `others-${k}-mode`); }
                fact(`others-${k}-controls`, o); await a.close();
            });
        });
        const authors = async (label) => { for (const k of ['au', 'co']) { const a = await L.actor(app, j.u[k], j.J); for (const v of isOPS ? ['active'] : ['active', 'incomplete-submissions']) { await go(a, mine(j.J, v)); const l = await now(a, `${label}-${k}-${v}`); fact(`${label}-${k}-${v}-rows`, l.rows); } await a.close(); } };
        await L.sect('delete-one', async () => { const m = mark(); await open(); await now(mg, 'one-before'); await enter(page); await boxOf(page, A.title).check(); await openConfirm(page); await confirm(mg, 'one'); await page.reload(); await now(mg, 'one-reloaded'); fact('one-db', inDb(ids)); fact('one-effects', await since(j, m, ids)); });
        await L.sect('delete-two', async () => { const m = mark(); await open(); await enter(page); await boxOf(page, S.DraftB.title).check(); await boxOf(page, S.DraftC.title).check(); await now(mg, 'two-ticked'); await openConfirm(page); await confirm(mg, 'two'); await page.reload(); await now(mg, 'two-reloaded'); fact('two-db', inDb(ids)); await sleep(3000); fact('two-effects', await since(j, m, ids)); await authors('two-author'); });
        await L.sect('gone-address', async () => { await go(mg, `/index.php/${j.J}/user/profile`); await go(mg, `${dash(j.J, 'active')}&workflowSubmissionId=${A.id}`); await sleep(1200); await snap(page, 'gone-address'); fact('gone-address', {url: strip(page.url()), windows: await windows(page)}); });
        await L.sect('own', async () => { const a = await L.actor(app, j.u.cb, j.J); await go(a, dash(j.J, 'active')); await enter(a.page); await boxOf(a.page, S.OwnDraft.title).check(); await openConfirm(a.page); await confirm(a, 'own', {watch: false}); fact('own-db', inDb([S.OwnDraft.id])); await a.close(); });
        if (!isOPS) await L.sect('editor-deletes', async () => { const a = await L.actor(app, j.u.pe, j.J); await go(a, dash(j.J, 'active')); await enter(a.page); await boxOf(a.page, S.DraftD.title).check(); await openConfirm(a.page); await confirm(a, 'pe', {watch: false}); fact('pe-db', inDb([S.DraftD.id])); await a.close(); });
        await L.sect('last', async () => { await open(); await enter(page); for (const s of isOPS ? [S.DraftD, S.DraftE] : [S.DraftE]) await boxOf(page, s.title).check(); await openConfirm(page); await confirm(mg, 'last'); fact('last-menu', await menuState(page, 'last')); await closeMenu(page); });
    };

    // ================================================================ page (12, 11)
    parts.page = async () => {
        const j = await context('g', [['mg', 'Max', 'Manager', 'manager'], ['au', 'Ada', 'Author', 'author']]);
        const Old = await sub(j, 'OldDraft', DRAFT); await sleep(1300); const OldSub = await sub(j, 'OldSubm'); await sleep(1300); for (let i = 1; i <= 30; i++) await sub(j, `Subm${i}`);
        const mg = await L.actor(app, j.u.mg, j.J), page = mg.page; const nav = page.locator('main nav').last();
        const pager = async () => flat(await page.locator('main nav').allInnerTexts().then((x) => x.join(' // ')).catch(() => null), 200);
        const read = async (label) => { await idle(page); await settleBadges(page); const r = await readList(page), l = brief(r, j.J); await snap(page, label); const o = {h1: l.h1, foot: l.foot, above: l.above, count: l.rows.length, drafts: l.rows.filter((x) => /Draft/.test(x)), first: l.rows[0], last: l.rows[l.rows.length - 1], pager: await pager(), nav: l.nav.slice(0, 3)}; fact(label, o); return o; };
        const turn = async (n) => { await page.getByRole('button', {name: `Go to Page ${n}`, exact: true}).first().click({timeout: T}); await idle(page); await sleep(900); };
        const open = async () => { await go(mg, dash(j.J, 'active')); };
        await open(); await read('one-p1'); fact('one-p1-menu', await menuState(page, 'one-p1')); await closeMenu(page); await turn(2); await read('one-p2'); fact('one-p2-menu', await menuState(page, 'one-p2')); await closeMenu(page);
        await L.sect('view-on-page-2', async () => { await rowOf(page, OldSub.title).getByRole('button', {name: 'View', exact: true}).click({timeout: 8000}); await page.getByRole('dialog').first().waitFor({timeout: T}); await idle(page); await sleep(800); await page.getByRole('dialog').last().getByRole('button', {name: 'Close', exact: true}).first().click(); await idle(page); await sleep(900); await read('one-p2-panel-closed'); });
        await sleep(1300); const New = await sub(j, 'NewDraft', DRAFT);
        await L.sect('ticked-other-page', async () => { await open(); await enter(page); await boxOf(page, New.title).check(); await read('two-p1-ticked'); await turn(2); await read('two-p2-mode-kept'); await turn(1); await read('two-p1-back'); await above(page, 'Cancel').click(); });
        await L.sect('cancel-other-page', async () => { await open(); await enter(page); await boxOf(page, New.title).check(); await above(page, 'Cancel').click(); await sleep(400); await turn(2); await enter(page); await read('three-p2-entered'); await openConfirm(page); fact('three-dialog', await windows(page)); await confirmWin(page).getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(500); });
        await L.sect('empty-last-page', async () => { // the last page left without rows
            const Older = OldSub; fact('older', Older.id);
            await app.api.createSubmission({tag: `${j.J}pad`, context: j.J, submitter: j.u.au, title: `Pad ${j.J}`});
            await open(); await read('four-p1'); await turn(2); const p2 = await read('four-p2'); const drafts = p2.drafts.length;
            fact('four-page-2-rows', p2.count);
            if (drafts) { await enter(page); for (const b of await page.locator('main table tbody input[type=checkbox]:not([disabled])').all()) await b.check(); await openConfirm(page); await confirm(mg, 'four'); await read('four-after'); }
        });
        await L.sect('only-drafts-on-page-2', async () => { // 30 submitted, 2 drafts, the drafts alone on page 2
            const k = await context('h', [['mg', 'Max', 'Manager', 'manager'], ['au', 'Ada', 'Author', 'author']]); const D1 = await sub(k, 'DraftOne', DRAFT), D2 = await sub(k, 'DraftTwo', DRAFT); await sleep(1500); for (let i = 1; i <= 30; i++) await sub(k, `Subm${i}`);
            const a = await L.actor(app, k.u.mg, k.J), p = a.page; const rd = async (label) => { await idle(p); await settleBadges(p); const l = brief(await readList(p), k.J); await snap(p, label); fact(label, {h1: l.h1, foot: l.foot, count: l.rows.length, first: l.rows[0], pager: flat(await p.locator('main nav').allInnerTexts().then((x) => x.join(' // ')).catch(() => null), 200), nav: l.nav.slice(0, 3), buttons: (await readList(p)).controls}); };
            await go(a, dash(k.J, 'active')); await p.getByRole('button', {name: 'Go to Page 2', exact: true}).first().click(); await idle(p); await sleep(900); await rd('five-p2'); await enter(p); await boxOf(p, D1.title).check(); await boxOf(p, D2.title).check(); await openConfirm(p); await confirm(a, 'five'); await rd('five-after'); await sleep(3000); await rd('five-after-3s');
            await press(p, 'Active submissions'); await rd('five-same-view'); await press(p, 'Declined'); await press(p, 'Active submissions'); await rd('five-other-view-and-back'); await p.reload(); await rd('five-reloaded');
        });
        void nav; void Old;
    };

    // ================================================================ stale (12)
    parts.stale = async () => {
        const j = await context('s', [['mg', 'Max', 'Manager', 'manager'], ['m2', 'Mo', 'Othermanager', 'manager'], ['au', 'Ada', 'Author', 'author']]); const S = {}; for (const k of ['GoneDraft', 'KeptDraft', 'SentDraft', 'LeftDraft']) S[k] = await sub(j, k, DRAFT);
        const mg = await L.actor(app, j.u.mg, j.J), page = mg.page, m2 = await L.actor(app, j.u.m2, j.J);
        await L.sect('gone', async () => {
            await go(mg, dash(j.J, 'active')); await enter(page); await boxOf(page, S.GoneDraft.title).check(); await boxOf(page, S.KeptDraft.title).check();
            await go(m2, dash(j.J, 'active')); await enter(m2.page); await boxOf(m2.page, S.GoneDraft.title).check(); await openConfirm(m2.page); await confirm(m2, 'gone-other', {watch: false});
            await openConfirm(page); await confirm(mg, 'gone'); fact('gone-db', inDb([S.GoneDraft.id, S.KeptDraft.id])); await page.reload(); await now(mg, 'gone-reloaded');
        });
        await L.sect('sent', async () => {
            await go(mg, dash(j.J, 'active')); await enter(page); await boxOf(page, S.SentDraft.title).check(); await boxOf(page, S.LeftDraft.title).check(); const au = await L.actor(app, j.u.au, j.J), p = au.page; await p.goto(`/index.php/${j.J}/submission?id=${S.SentDraft.id}`);
            if (isOJS) { const {SubmissionWizardPage} = appPage('SubmissionWizardPage.js'); const w = new SubmissionWizardPage(p, j.J); await w.expectLoaded(); await w.continueTo('Upload Files'); await w.uploadFile(); await w.continueTo('Contributors'); await w.continueTo('For the Editors'); await w.continueToReview(S.SentDraft.id); await w.submitAndConfirm(); }
            else { const W = appPage('SubmissionWizardPages.js'); if (isOMP) await W.completeAndSubmitDraft(p, 'k3.txt'); else await W.completeAndSubmitDraft(p, {galley: true, message: /Are you sure you want to submit/}); }
            fact('sent-submitted', inDb([S.SentDraft.id, S.LeftDraft.id])); await openConfirm(page); await confirm(mg, 'sent'); fact('sent-db', inDb([S.SentDraft.id, S.LeftDraft.id])); await page.reload(); await now(mg, 'sent-reloaded');
        });
    };

    // ================================================================ counts (13)
    parts.counts = async () => {
        const people = [['mg', 'Max', 'Manager', 'manager'], ['se', 'Sue', 'Section', 'sectionEditor'], ['au', 'Ada', 'Author', 'author']]; if (!isOPS) people.push(['rv', 'Rhea', 'Revone', 'externalReviewer']);
        const j = await context('n', people); const S = {Decide: await sub(j, 'Decide'), Stay: await sub(j, 'Stay'), Decl: await sub(j, 'Decl', {decisions: [DECLINE]})}; if (!isOPS) S.Review = await sub(j, 'Review', {reviewers: [], participants: [['mg', 'manager']]});
        const mg = await L.actor(app, j.u.mg, j.J), page = mg.page; const {WorkflowPage} = page_('WorkflowPage.js'); const wf = new WorkflowPage(page, j.J, {labels: isOPS ? {publicationGroup: 'Preprint'} : {}});
        const view = async (s) => { await rowOf(page, s.title).getByRole('button', {name: 'View', exact: true}).click(); await page.getByRole('dialog').first().waitFor({timeout: T}); await idle(page); await sleep(900); if (isOPS) { await wf.menuLink('Production').click(); await idle(page); await sleep(800); } };
        await L.sect('decision', async () => {
            await go(mg, dash(j.J, 'active')); await now(mg, 'decide-before'); await view(S.Decide); await snap(page, 'decide-panel'); await plant(page);
            await page.getByRole('dialog').first().getByRole('button', {name: 'Decline Submission', exact: true}).click(); await page.waitForURL(/decision\/record/, {timeout: 45_000}); await idle(page); await sleep(2500); await snap(page, 'decide-wizard'); const rec = page.getByRole('button', {name: 'Record Decision', exact: true}); await rec.waitFor({timeout: T}); await rec.click(); await idle(page); await sleep(2500); await idle(page);
            const o = {recorded: {url: strip(page.url()), sameDocument: await planted(page), windows: await windows(page)}}; await snap(page, 'decide-recorded');
            const viewIt = page.getByRole('dialog').getByRole('link', {name: /View Submission/}).or(page.getByRole('dialog').getByRole('button', {name: /View Submission/})); if (await viewIt.count()) { await viewIt.first().click(); await idle(page); await sleep(2000); await idle(page); }
            await settleBadges(page); o.back = {url: strip(page.url()), list: brief(await readList(page), j.J), windows: (await windows(page)).map((w) => w.heads)}; await snap(page, 'decide-back'); await plant(page);
            const t0 = Date.now(); await page.getByRole('dialog').last().getByRole('button', {name: 'Close', exact: true}).first().click({timeout: T}); o.timeline = await timeline(page, t0); o.sameAfterClose = await planted(page); fact('decision', o); await now(mg, 'decide-closed');
        });
        await L.sect('panel-delete', async () => {
            await go(mg, dash(j.J, 'declined')); await now(mg, 'delete-before'); await view(S.Decl); await snap(page, 'delete-panel'); await plant(page); await page.getByRole('dialog').first().getByRole('button', {name: 'Delete', exact: true}).first().click(); await sleep(800); const o = {dialog: (await windows(page)).pop()}; await snap(page, 'delete-dialog'); const w = traffic(page), t0 = Date.now(); await page.getByRole('dialog').last().getByRole('button', {name: 'Confirm', exact: true}).click(); o.timeline = await timeline(page, t0); o.sameDocument = await planted(page); o.traffic = w.stop(); o.windows = await windows(page); o.url = strip(page.url()); fact('panel-delete', o); await now(mg, 'delete-after'); fact('delete-db', inDb([S.Decl.id]));
        });
        if (!isOPS) await L.sect('reviewer', async () => {
            await go(mg, dash(j.J, 'active')); await now(mg, 'reviewer-before'); await rowOf(page, S.Review.title).getByRole('button', {name: 'Assign Reviewers', exact: true}).click(); const modal = page.getByRole('dialog').filter({has: page.locator('.listPanel--selectReviewer')}); const box = modal.locator('.listPanel--selectReviewer input.pkpSearch__input'); await box.waitFor({timeout: T}); await box.fill(j.n.rv); await box.press('Enter');
            await page.waitForFunction(() => { const ta = document.querySelector('#reviewerFormFooter textarea[name="personalMessage"]'); const m = window.tinyMCE || window.tinymce; return !!(ta && m && m.get(ta.id) && m.get(ta.id).initialized); }, null, {timeout: T}); await modal.getByText(`Select ${j.n.rv}`).click(); await idle(page); await sleep(2000); await snap(page, 'reviewer-form'); await plant(page); await modal.getByRole('button', {name: 'Add Reviewer', exact: true}).click(); const t0 = Date.now(); const o = {timeline: await timeline(page, t0, 11), sameDocument: await planted(page), windows: await windows(page)}; fact('reviewer', o); await now(mg, 'reviewer-after');
        });
    };

    // ================================================================ admin (Actors row; the roles ended as K1 ends them)
    parts.admin = async () => {
        const c = app.contextTables;
        for (const [k, role, id] of [['se', 'sectionEditor', 17], ['rd', 'reader', 1048576]]) await L.sect(`left-${k}`, async () => {
            const j = await context(`z${k}`, [['admin', 'admin', 'admin', [role]], ['mg', 'Max', 'Manager', 'manager'], ['au', 'Ada', 'Author', 'author']]);
            const S = {DraftFar: await sub(j, 'DraftFar', DRAFT), DraftNear: await sub(j, 'DraftNear', {...DRAFT, ...(k === 'se' ? {participants: [['admin', 'sectionEditor']]} : {})}), Subm: await sub(j, 'Subm')};
            const groups = `(select user_group_id from user_groups where context_id = (select ${c.id} from ${c.table} where path = '${j.J}') and role_id <> ${id})`; sql(app, `update user_user_groups set date_end = now() - interval '1 day' where date_end is null and user_id = (select user_id from users where username = 'admin') and user_group_id in ${groups}`);
            const a = await L.actor(app, 'admin', j.J), page = a.page; await go(a, dash(j.J, k === 'se' ? 'active' : null)); await sleep(800); const o = {errorsAnswered: 0, windows: await windows(page)}; await snap(page, `${k}-1`); o.errorsAnswered = await answerError(page); await now(a, `${k}-1-list`); o.controls = (await readList(page)).controls;
            if (await more(page).count()) { o.menu = await menuState(page, `${k}-2`); await closeMenu(page); await enter(page); await now(a, `${k}-3-mode`); const target = k === 'se' ? S.DraftNear : S.DraftFar; await boxOf(page, target.title).check({timeout: 8000}); await openConfirm(page); await confirm(a, `${k}-4`); o.db = inDb(Object.values(S).map((s) => s.id)); await page.reload(); await idle(page); await answerError(page); await now(a, `${k}-5-reloaded`); }
            fact(`left-${k}`, o); await a.close();
        });
    };

    // ================================================================ effects (Side effects, first bullet)
    parts.effects = async () => {
        const j = await context('e', [['mg', 'Max', 'Manager', 'manager'], ['se', 'Sue', 'Section', 'sectionEditor'], ['au', 'Ada', 'Author', 'author']]); const S = {A: await sub(j, 'Alpha', {participants: [['se', 'sectionEditor']]}), B: await sub(j, 'Beta'), C: await sub(j, 'Gamma', DRAFT), D: await sub(j, 'Delta', {decisions: [DECLINE]})}; const ids = Object.values(S).map((s) => s.id);
        await sleep(1200); const stamp = () => sql(app, `select submission_id, last_modified, date_last_activity from submissions where submission_id in (${ids.join(',')}) order by 1`); const s0 = stamp(), m = mark(); const mails0 = await app.mail.messageCount().catch(() => null);
        for (const k of ['mg', 'se']) await L.sect(`browse-${k}`, async () => {
            const a = await L.actor(app, j.u[k], j.J), page = a.page; const w = traffic(page); await allViews(a, `browse-${k}`); await go(a, dash(j.J, 'active')); const b = page.locator('main').getByRole('searchbox').first(); for (const t of ['Alpha', 'nothinglikeit', '']) { await b.fill(t); await b.press('Enter'); await idle(page); await sleep(600); }
            await page.locator('main table thead').getByRole('button').first().click(); await idle(page); await page.locator('main').getByRole('button', {name: 'Filters', exact: true}).first().click(); const f = page.getByRole('button', {name: 'Apply Filters', exact: true}); await f.waitFor({timeout: T}); await idle(page); await page.getByRole('slider').first().focus(); await page.keyboard.press('ArrowRight'); await f.click(); await idle(page); await sleep(800); await snap(page, `browse-${k}-filtered`); fact(`browse-${k}-writes`, w.stop().filter((x) => !/^GET /.test(x)));
        });
        await sleep(2500); fact('effects', {...(await since(j, m, ids)), stampsSame: s0 === stamp(), mailTotalBefore: mails0, mailTotalAfter: await app.mail.messageCount().catch(() => null)});
    };

    // ================================================================ profile (Settings, A8)
    const profileRow = (page) => page.locator('#notificationSettings .section').filter({hasText: 'outstanding tasks'});
    const readProfile = (page) => page.evaluate(() => {
        const t = (s) => (s || '').replace(/\s+/g, ' ').trim(); const out = []; let g = null;
        for (const n of document.querySelectorAll('#notificationSettings > h4, #notificationSettings > .section')) { if (n.tagName === 'H4') { g = t(n.textContent); continue; } if (/outstanding|eekly|onthly/.test(n.textContent)) out.push({group: g, text: t(n.innerText), boxes: [...n.querySelectorAll('input[type=checkbox]')].map((b) => ({id: b.id, checked: b.checked, disabled: b.disabled}))}); }
        return {rows: out, groups: [...document.querySelectorAll('#notificationSettings > h4')].map((h) => t(h.textContent)), weekly: (document.body.innerText.match(/[^\n]*[Ww]eekly[^\n]*/g) || [])};
    });
    async function openProfile(a) { const {ProfilePage} = page_('ProfilePage.js'); await a.page.goto(`/index.php/${a.ctx}/user/profile`); await a.page.getByRole('tab', {name: 'Notifications', exact: true}).or(a.page.getByRole('link', {name: 'Notifications', exact: true})).first().click({timeout: T}); await a.page.locator('#notificationSettings').first().waitFor({timeout: T}); await idle(a.page); return ProfilePage; }
    parts.profile = async () => {
        const people = [['mg', 'Max', 'Manager', 'manager'], ['se', 'Sue', 'Section', 'sectionEditor'], ['as', 'Cat', 'Assistant', ASSIST], ['au', 'Ada', 'Author', 'author'], ['rd', 'Rex', 'Reader', 'reader']]; if (!isOPS) people.push(['ed', 'Edda', 'Editorly', 'editor'], ['fu', 'Fern', 'Funding', 'funding'], ['rv', 'Rhea', 'Revone', 'externalReviewer']);
        const j = await context('r', people); j.u.admin = 'admin';
        for (const k of [...people.map((p) => p[0]), 'admin']) await L.sect(`tab-${k}`, async () => { const a = await L.actor(app, j.u[k], j.J); await openProfile(a); await snap(a.page, `tab-${k}`); fact(`tab-${k}`, await readProfile(a.page)); await a.close(); });
        await L.sect('save', async () => {
            const a = await L.actor(app, j.u.se, j.J), page = a.page; const o = {}; const save = async (label) => { const w = traffic(page); await page.locator('#notificationSettings').locator('xpath=ancestor::form[1]').getByRole('button', {name: 'Save', exact: true}).click(); await idle(page); await sleep(1000); const s = await snap(page, label); return {notices: s.notices, bad: w.stop().filter((x) => / [45]\d\d /.test(x)), rows: (await readProfile(page)).rows}; };
            const db = () => sql(app, `select setting_name, setting_value from notification_subscription_settings where user_id = (select user_id from users where username = '${j.u.se}')`);
            await openProfile(a); await profileRow(page).locator('input[type=checkbox]').nth(1).check(); o.email = await save('save-email-off'); await openProfile(a); o.emailReloaded = (await readProfile(page)).rows; o.emailDb = db();
            await profileRow(page).locator('input[type=checkbox]').nth(1).uncheck(); await profileRow(page).locator('input[type=checkbox]').nth(0).uncheck(); await sleep(300); o.unticked = (await readProfile(page)).rows; o.off = await save('save-off'); await openProfile(a); o.offReloaded = (await readProfile(page)).rows; o.offDb = db();
            await profileRow(page).locator('input[type=checkbox]').nth(0).check(); o.on = await save('save-on'); await openProfile(a); o.onReloaded = (await readProfile(page)).rows; o.onDb = db(); fact('save', o);
        });
        await L.sect('template', async () => { // the same email's name elsewhere on screen
            const a = await L.actor(app, j.u.mg, j.J), page = a.page; await go(a, `/index.php/${j.J}/management/settings/manageEmails`); await sleep(1000); const o = {url: strip(page.url())}; const b = page.locator('input[type=search]').first(); await b.fill('Editorial Reminder'); await b.press('Enter'); await sleep(1200); await idle(page); await snap(page, 'template'); o.text = flat(await page.locator('main').first().innerText().catch(() => null), 700); fact('template', o);
        });
    };

    // ================================================================ api (note m)
    parts.api = async () => {
        const j = await context('q', [['mg', 'Max', 'Manager', 'manager'], ['au', 'Ada', 'Author', 'author']]); const S = {Draft: await sub(j, 'Draft', DRAFT), Queued: await sub(j, 'Queued')}; const mg = await L.actor(app, j.u.mg, j.J); await go(mg, dash(j.J, 'active')); await now(mg, 'before'); const o = {};
        for (const [k, s] of Object.entries(S)) { const r = await apiAs(mg.page, 'DELETE', `submissions/${s.id}`); const b = await r.json().catch(() => null); o[k] = {status: r.status(), returned: b && (b.id || b.error || b.errorMessage), db: inDb([s.id])}; }
        fact('api', o); await mg.page.reload(); await now(mg, 'after');
    };

    // ================================================================ mailjob (note n)
    parts.mailjob = async () => {
        const list = cli(app, 'lib/pkp/tools/scheduler.php', ['list']); fact('scheduler-list', (list.stdout + list.stderr).replace(/\x1b\[[0-9;]*m/g, '').split('\n').map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => /Reminder|month|\d \d 1 /i.test(x)).slice(0, 20));
        if (isOPS) return;
        const off = (v) => ({notifications: {notificationEditorialReminder: v}});
        const j = await context('m', [['mg', 'Max', 'Manager', 'manager'], ['mix', 'Mia', 'Mixed', 'sectionEditor'], ['many', 'Mel', 'Many', 'sectionEditor'], ['copy', 'Coy', 'Copyidle', 'sectionEditor'], ['none', 'Nia', 'Nothing', 'sectionEditor'], ['noem', 'Noe', 'Noemail', 'sectionEditor', off({email: false})], ['nope', 'Nop', 'Notype', 'sectionEditor', off({enabled: false})], ['gone', 'Gus', 'Goneditor', ['sectionEditor', 'reader']], ['dis', 'Dee', 'Disabled', 'sectionEditor'], ['as', 'Cat', 'Assistant', ASSIST], ['rv', 'Rhea', 'Revone', 'externalReviewer'], ['r2', 'Robin', 'Revtwo', 'externalReviewer'], ['au', 'Ada', 'Author', 'author']]);
        const m = [['mix', 'sectionEditor'], ['mg', 'manager']], S = {};
        const others = [['noem', 'sectionEditor'], ['nope', 'sectionEditor'], ['gone', 'sectionEditor'], ['dis', 'sectionEditor'], ['as', ASSIST]];
        S.Fresh = await sub(j, 'Fresh', {participants: [...m, ...others]}); S.NoReviewers = await sub(j, 'NoReviewers', {reviewers: [], participants: m}); S.Awaiting = await sub(j, 'Awaiting', {reviewers: [['rv', 'accepted']], participants: m}); S.Overdue = await sub(j, 'Overdue', {reviewers: [['rv', 'accepted']], participants: m}); S.OverdueResponse = await sub(j, 'OverdueResponse', {reviewers: [['rv', 'invited']], participants: m});
        S.Ready = await sub(j, 'Ready', {reviewers: [['rv', 'completed'], ['r2', 'accepted']], participants: m}); S.Confirmed = await sub(j, 'Confirmed', {reviewers: [['rv', 'completed', {confirmed: true}]], participants: m}); S.RevisionsRequested = await sub(j, 'RevisionsRequested', {reviewers: [['rv', 'completed']], then: ['requestRevisions'], participants: m});
        S.CopyFresh = await sub(j, 'CopyFresh', {...COPY, participants: m}); for (const d of [29, 30, 31]) S[`Copy${d}`] = await sub(j, `Copy${d}`, {...COPY, participants: m}); S.Prod31 = await sub(j, 'Prod31', {...PROD, participants: m});
        S.Declined = await sub(j, 'Declined', {decisions: [DECLINE], participants: m}); S.Published = await sub(j, 'Published', {published: true, participants: m}); S.Draft = await sub(j, 'Draft', {...DRAFT, participants: m}); S.Unassigned = await sub(j, 'Unassigned');
        S.RevisionsSubmitted = await sub(j, 'RevisionsSubmitted', {reviewers: [['rv', 'completed']], then: ['requestRevisions'], participants: m}); await L.sect('upload-revision', async () => { const a = await L.actor(app, j.u.mg, j.J); const P = appPage('ReviewStagePages.js'); const w = isOJS ? new P.WorkflowPage(a.page, j.J) : new P.DecisionWorkflow(a.page, j.J); await w.gotoEditorial(S.RevisionsSubmitted.id); await idle(a.page); if (isOJS) await w.uploadRevision(); else await w.uploadRevision('revised.txt'); await a.close(); });
        const many = [], idleOnes = []; for (let i = 1; i <= 23; i++) { many.push(await sub(j, `Many${i}`, {participants: [['many', 'sectionEditor']]})); idleOnes.push(await sub(j, `Idle${i}`, {...COPY, participants: [['copy', 'sectionEditor']]})); }
        const own = await ownServer(app);
        try {
            const O = own.app, c = app.contextTables, q = (s) => sql(O, s);
            q(`update ${c.table} set enabled = 0 where path <> '${j.J}'`); q('delete from jobs'); q(`update users set disabled = 1 where username = '${j.u.dis}'`);
            for (const [k, d] of [['Copy29', 29], ['Copy30', 30], ['Copy31', 31], ['Prod31', 31]]) q(`update submissions set date_last_activity = now() - interval '${d} days' where submission_id = ${S[k].id}`); q(`update submissions set date_last_activity = now() - interval '40 days' where submission_id in (${idleOnes.map((s) => s.id).join(',')})`);
            q(`update review_assignments set date_due = now() - interval '3 days' where submission_id = ${S.Overdue.id}`); q(`update review_assignments set date_response_due = now() - interval '3 days' where submission_id = ${S.OverdueResponse.id}`);
            const reminders = async (label, only) => { // the scheduler's own command, then the queue
                const at = new Date(); await sleep(1100); const run = cli(O, 'lib/pkp/tools/scheduler.php', ['test', '--name=PKP\\task\\EditorialReminders']); const queued = q('select count(*) from jobs').trim();
                if (only === 'gone') q(`update user_user_groups set date_end = now() - interval '1 day' where user_id = (select user_id from users where username = '${j.u.gone}') and user_group_id in (select user_group_id from user_groups where role_id = 17)`);
                const jobs = cli(O, 'lib/pkp/tools/jobs.php', ['run']); const o = {run: flat((run.stdout + run.stderr).replace(/\x1b\[[0-9;]*m/g, ''), 300), queued, left: q('select count(*) from jobs').trim(), failed: q('select count(*) from failed_jobs').trim(), jobs: flat((jobs.stdout + jobs.stderr).replace(/\x1b\[[0-9;]*m/g, ''), 200)}; await sleep(2500);
                o.mail = {}; for (const k of Object.keys(j.u)) o.mail[k] = await app.mail.count({to: `${j.u[k]}@mail.test`, subject: 'Outstanding editorial tasks', since: at}).catch((e) => flat(e.message, 80)); o.adminMail = await app.mail.count({to: 'admin@mail.test', subject: `Outstanding editorial tasks for K3 m`, since: at}).catch((e) => flat(e.message, 80)); fact(label, o); return at;
            };
            const at = await reminders('run-1', 'gone'); fact('notifications', q(`select u.username, n.type, n.level, count(*) from notifications n join users u using (user_id) where u.username like '${j.J}%' and n.type = 16777260 group by 1,2,3 order by 1`).split(j.J).join('T'));
            let link = null; for (const k of ['mg', 'mix', 'many', 'copy']) await L.sect(`mail-${k}`, async () => {
                const hit = await app.mail.find({to: `${j.u[k]}@mail.test`, subject: 'Outstanding editorial tasks', since: at}); const msg = hit.HTML ? hit : await app.mail.fullMessage(hit.ID || hit.id); const html = msg.HTML || ''; const text = html.replace(/<(br|\/p|\/td|\/tr)[^>]*>/g, '\n').replace(/<[^>]+>/g, '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n'); const links = [...html.matchAll(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((x) => `${x[2].replace(/<[^>]+>/g, '').trim()} -> ${x[1].replace(O.baseURL, '').replace(/validate=[^&]+/, 'validate=…')}`);
                fact(`mail-${k}`, {subject: msg.Subject, from: msg.From, to: msg.To, tasks: (html.match(/⬤/g) || []).length, text: text.split(j.J).join('T').slice(0, k === 'mix' || k === 'mg' ? 4000 : 900), links: links.map((x) => x.split(j.J).join('T')).slice(k === 'mix' ? 0 : -4)}); if (k === 'mix') link = ((html.match(/href="([^"]*notification\/unsubscribe[^"]*)"/) || [])[1] || '').replace(/&amp;/g, '&');
            });
            await L.sect('in-app', async () => { const a = await L.actor(O, j.u.mix, j.J); await go(a, dash(j.J)); const bell = a.page.getByRole('button', {name: /^Tasks/}).first(); const o = {bell: flat(await bell.innerText())}; await bell.click(); await sleep(1500); await idle(a.page); o.window = (await windows(a.page)).pop(); await snap(a.page, 'in-app-tasks'); await a.close(); fact('in-app', o); });
            await L.sect('follow', async () => { // the email's own links, pressed by the person it went to
                const a = await L.actor(O, j.u.mix, j.J), p = a.page; const o = {};
                for (const [k, h] of [['Fresh', `/index.php/${j.J}/dashboard/editorial?workflowSubmissionId=${S.Fresh.id}`], ['Draft', `/index.php/${j.J}/dashboard/editorial?workflowSubmissionId=${S.Draft.id}`], ['dashboard', `/index.php/${j.J}/dashboard`]]) { await go(a, `/index.php/${j.J}/user/profile`); await go(a, h); await sleep(1500); await idle(p); const l = brief(await readList(p), j.J); o[k] = {url: strip(p.url()), h1: l.h1, windows: (await windows(p)).map((w) => ({heads: w.heads, text: flat(w.text, 160)}))}; await snap(p, `follow-${k}`); }
                await a.close(); fact('follow', o);
            });
            await L.sect('unsubscribe', async () => {
                const b = await launch(O); const p = b.page; const o = {}; await p.goto(link); await idle(p); await snap(p, 'unsubscribe-1'); o.page = {text: flat(await p.locator('main, .pkp_structure_main, body').first().innerText(), 500), boxes: await p.locator('form#unsubscribeNotificationForm input[type=checkbox]').evaluateAll((els) => els.map((e) => ({id: e.id, checked: e.checked})))}; await p.locator('form#unsubscribeNotificationForm button.submit').click(); await idle(p); await sleep(700); await snap(p, 'unsubscribe-2'); o.after = flat(await p.locator('main, .pkp_structure_main, body').first().innerText(), 400); await b.close();
                const a = await L.actor(O, j.u.mix, j.J); await openProfile(a); await snap(a.page, 'unsubscribe-3-profile'); o.profile = (await readProfile(a.page)).rows; await a.close(); fact('unsubscribe', o);
            });
            await reminders('run-2', null);
        } finally { await own.close(); }
    };

    for (const p of PARTS.filter((x) => parts[x])) {
        L.startPart(p); const slog = serverLog(app), from = slog.mark(), t0 = Date.now(); await L.sect(p, parts[p]);
        fact('serverLog', slog.since(from, {only: '/u23vk3'}).slice(0, 12).map((x) => flat(x, 260))); fact('seconds', Math.round((Date.now() - t0) / 1000)); await L.closeActors(); L.endPart();
    }
    log(`${app.name} done`);
});
