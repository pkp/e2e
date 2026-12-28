// U22 "My Submissions (author dashboard)" on stable-3_5_0: claim check chunk K3 (the Editorial Activity
// cell, revisions sent from the list, counts). Spec: lines/stable-3_5_0/docs/specs/U22-my-submissions.md,
// Actors row "Submit revisions from the list", Rules 7 (7a to 7e) and 10, the Side effects line on
// "Submit revisions", register A1, A2, OMP2.
//
// Run (the 3.5 fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U22-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U22-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=prod,revs \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U22-stable-3_5_0/K3/k3.js
//
// PROBE_RUN names the run (s1, then s2). PART picks the parts (default all). Every part seeds its own
// scratch journal, press or server (tag prefix u22vk3); nothing on `publicknowledge` or the roster is
// touched. No assertions: the script records, the reader judges (`<part>-checks-<run>-<app>.json`).
// The counting of copyedited files and the change an editor makes behind an open panel (Rules 7c, 10)
// is the root's kept script, run on this fleet beside this one:
//   PHASES=copyed RUN=<run> PROBE_RUN=<run> … node bin/probe.js <app> shared/playwright/checks/U22/I28/i28.js
//
//   prod    (three apps) 7c, 7d, 7e, v2: items scheduled and published on screen by the manager, from
//           Copyediting and from Production, read in every view of the author's list before and after
//   revs    (OJS OMP) 7a, 10, Side effects, v6: the upload from the list, for this round and for a new one,
//           the twin upload on the workflow (mail, tasks, Activity Log), the second request answered with
//           a new version and with a new file; on a press the internal round
//   leave   (OJS OMP) 7a, 10: the upload dialog's ways out, with nothing chosen and with a file attached
//   open    (OJS OMP) 7b, v7, A1: open, anonymous and double-anonymous reviews in three steps, a declined
//           and a cancelled request
//   states  (OJS OMP; OPS the declined row) 7b, 7e, A2: rounds with no reviewer, second round, declined rows
//   omp2    (OMP) OMP2: Internal then External Review, the control, two internal rounds
//   counts  (three apps) 10: deleting a draft {OJS OMP}, an outside change, and what brings it onto the list
//
// Helpers: ../../U26-stable-3_5_0/W1/lib.js and ../../U26-stable-3_5_0/K2/lib.js (one browser per person,
// snapshots, the reviewer's wizard, the decision wizard), and the version's page objects.
'use strict';

const path = require('path');
const L = require('../../U26-stable-3_5_0/W1/lib');
const K = require('../../U26-stable-3_5_0/K2/lib');
const {forEachApp, tag, idle, fact, snap, flat, log, sql, serverLog, loc} = L;

const ALL = ['prod', 'revs', 'leave', 'open', 'states', 'omp2', 'counts'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (u) => (u || '').replace(/^https?:\/\/127\.0\.0\.1:\d+\/index\.php\/[^/]+/, '').replace(/csrfToken=[^&]+/, '');

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const B = isOPS ? null : K.bits(app);
    const P = B && B.P;
    await app.api.bootstrapProbe(app.contextPath);

    // ---------------------------------------------------------------- seeding
    async function context(prefix, people, extra = {}) {
        const J = tag(`u22vk3${prefix}`);
        const u = {}, n = {};
        for (const [k, g, f] of people) { u[k] = `${J}${k}`; n[k] = `${g} ${f}`; }
        // OPS: a server's own section stores no abstract word limit, and "Title & Abstract" then answers 500 (NOTES.md)
        await app.api.createContext({tag: J, ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE'}]} : {}), context: {contactName: 'K3 Contact', contactEmail: `${J}c@mail.test`}, ...extra,
            users: people.map(([k, g, f, roles]) => ({username: u[k], givenName: g, familyName: f, roles: [].concat(roles)}))});
        fact('context', J);
        return {J, u, n};
    }
    async function sub(j, key, spec) {
        const r = await app.api.createSubmission({tag: `${j.J}${key.toLowerCase()}`, context: j.J, submitter: j.u.au, title: `${key} ${j.J}`, ...spec});
        fact(`seed-${key}`, r.submissionId);
        return {id: r.submissionId, key, title: `${key} ${j.J}`};
    }
    const trySub = async (j, key, spec) => { try { return await sub(j, key, spec); } catch (e) { fact(`seed-${key}`, `FAILED ${flat(e.message, 400)}`); return null; } };

    // ---------------------------------------------------------------- the author's list as data
    const readList = async (page) => {
        await page.waitForFunction(() => ![...document.querySelectorAll('main table tbody tr')].some((tr) => /^\s*Loading/.test(tr.innerText)), null, {timeout: 15_000}).catch(() => {});
        return page.evaluate(() => {
            const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const main = document.querySelector('main') || document.body;
            const table = [...main.querySelectorAll('table')].find((x) => !x.closest('[role=dialog]'));
            return {h1: t((main.querySelector('h1') || {}).innerText),
                rows: table ? [...table.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((td) => t(td.innerText))) : null,
                nav: [...document.querySelectorAll('#app-nav a')].map((a) => t(a.innerText)).filter((x) => /^\d/.test(x))};
        });
    };
    const short = (l, J) => ({h1: l.h1, nav: l.nav, rows: (l.rows || []).map((r) => r.join(' | ').split(J).join('T'))});
    const listUrl = (ctx, view) => `/index.php/${ctx}/dashboard/mySubmissions${view ? `?currentViewId=${view}` : ''}`;
    const VIEWS = isOPS ? ['Active submissions', 'Scheduled for publication', 'Published', 'Declined']
        : ['Active submissions', 'Revisions requested', 'Revisions submitted', 'Incomplete submissions', 'Scheduled for publication', 'Published', 'Declined'];
    async function press(page, view) {
        await page.locator('#app-nav a').filter({has: page.getByText(view, {exact: true})}).first().click({timeout: T});
        await idle(page); await sleep(500);
    }
    /** Every view, reached by its sidebar entry after a fresh load: {view: [row, …]} plus the badges. */
    async function allViews(a, label, ctx = a.ctx) {
        await a.page.goto(listUrl(ctx)); await idle(a.page); await sleep(500);
        const out = {nav: (await readList(a.page)).nav, views: {}};
        for (const v of VIEWS) {
            await press(a.page, v);
            const l = short(await readList(a.page), ctx);
            await snap(a.page, `${label}-${v.replace(/\W+/g, '-')}`);
            out.views[v] = {h1: l.h1, rows: l.rows};
        }
        fact(label, out);
        return out;
    }
    const rowOf = (page, title) => page.locator('main table tbody tr').filter({hasText: title}).first();
    const rowText = async (page, title) => { const r = rowOf(page, title); return (await r.count()) ? flat(await r.innerText()) : null; };
    const now = async (a, label) => { const l = short(await readList(a.page), a.ctx); await snap(a.page, label); fact(label, l); return l; };
    function traffic(page) {
        const seen = [];
        const h = (r) => { const u = strip(r.url()); if (/\/api\/v1\/_submissions|\$\$\$call\$\$\$/.test(u) || r.status() >= 400) seen.push(`${r.request().method()} ${r.status()} ${u.slice(0, 180)}`); };
        page.on('response', h);
        return {seen, stop: () => { page.off('response', h); return seen; }};
    }

    // ---------------------------------------------------------------- publishing on the screens
    async function publish(m, id, {issue = null, button = 'Publish', future = false, label}) {
        const page = m.page;
        const {PublishScreen} = isOPS ? {} : require(path.join(L.REPO, 'apps', app.name, 'playwright/pages/PublishSchedulePages.js'));
        if (isOJS) {
            const s = new PublishScreen(page, m.ctx);
            await page.goto(`/index.php/${m.ctx}/user/profile`);
            await s.gotoEditorial(id);
            await s.selectPage('Title & Abstract');
            await s.pressPublishAndPickIssue(issue);
            await snap(page, `${label}-window`);
            await s.confirmPublishing(button);
            await idle(page); await sleep(800);
        } else {
            const {WorkflowPage} = require(path.join(L.REPO, 'shared/playwright/pages/WorkflowPage.js'));
            await page.goto(`/index.php/${m.ctx}/user/profile`);
            await page.goto(`/index.php/${m.ctx}/dashboard/editorial?workflowSubmissionId=${id}`);
            await page.getByRole('dialog').first().waitFor({timeout: T}); await idle(page); await sleep(1000);
            const link = await new WorkflowPage(page, m.ctx).revealPublicationEntry(isOMP ? 'Catalog Entry' : 'Preprint entry');
            await link.click(); await idle(page); await sleep(1200);
            if (future) {
                const field = page.locator('.pkpFormField').filter({has: page.locator('label.pkpFormFieldLabel').filter({hasText: isOMP ? /^Date Published/ : /^Date Posted/})}).first();
                await field.locator('input').first().fill(`${new Date().getFullYear() + 4}-01-01`);
                const saved = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
                await field.locator('xpath=ancestor::form[1]').getByRole('button', {name: 'Save', exact: true}).first().click();
                fact(`${label}-date-saved`, (await saved).status()); await sleep(1000);
            }
            await page.getByRole('button', {name: isOMP ? 'Publish' : 'Post', exact: true}).first().click({timeout: T});
            await idle(page); await sleep(1000);
            const win = page.getByRole('dialog').filter({hasText: isOMP ? /catalog entry public/ : /post this/}).last();
            await snap(page, `${label}-window`);
            const done = page.waitForResponse((r) => /\/publish\b/.test(r.url()), {timeout: T});
            await win.getByRole('button', {name: isOMP ? 'Publish' : 'Post', exact: true}).last().click();
            fact(`${label}-publish`, (await done).status());
            await idle(page); await sleep(1000);
        }
        const status = flat(await page.locator('div:has(> span:text-is("Status:"))').first().innerText().catch(() => null), 80);
        await snap(page, `${label}-after`);
        fact(`${label}-status`, status);
    }

    const parts = {};

    // ================================================================ prod
    parts.prod = async () => {
        const j = await context('p', [['mg', 'Max', 'Manager', 'manager'], ['au', 'Ada', 'Author', 'author']],
            isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2026}]} : {});
        const S = {};
        if (isOPS) for (const k of ['ProdSched', 'ProdPub', 'ProdStay']) S[k] = await sub(j, k, {});
        else {
            for (const k of ['CopySched', 'CopyPub']) S[k] = await sub(j, k, {decisions: ['skipExternalReview']});
            for (const k of ['ProdSched', 'ProdPub', 'ProdStay']) S[k] = await sub(j, k, {decisions: ['skipExternalReview', 'sendToProduction']});
            S.CopyRev = await trySub(j, 'CopyRev', {decisions: [...B.SEND, 'accept'], reviewRounds: [B.R({reviewers: []})]});
        }
        S.Fresh = await sub(j, 'Fresh', {});
        const au = await L.actor(app, j.u.au, j.J), mg = await L.actor(app, j.u.mg, j.J);
        await allViews(au, 'before');
        for (const k of ['CopySched', 'CopyPub', 'ProdSched', 'ProdPub'].filter((x) => S[x])) {
            const sched = /Sched/.test(k);
            await L.sect(k, () => publish(mg, S[k].id, {label: k, future: sched, issue: sched ? 'Vol. 2 No. 1 (2026)' : 'Vol. 1 No. 1 (2025)', button: sched ? 'Schedule For Publication' : 'Publish'}));
        }
        await allViews(au, 'after');
    };

    // ================================================================ revs
    const GENRE = isOMP ? 'Book Manuscript' : 'Article Text';
    const submitRevisions = (page, title) => rowOf(page, title).locator('button', {hasText: 'Submit revisions'}).first();
    async function dialogInfo(page) {
        const d = P.uploadWizardDialog(page).last();
        return d.evaluate((el) => {
            const vis = (e) => e.getClientRects().length > 0;
            const t = (e) => (e.innerText || e.value || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
            return {headings: [...el.querySelectorAll('h1,h2,h3')].filter(vis).map(t), ariaLabel: el.getAttribute('aria-label'),
                labelledby: (document.getElementById(el.getAttribute('aria-labelledby') || '') || {}).innerText || null,
                tabs: [...el.querySelectorAll('[role=tab]')].map(t), buttons: [...el.querySelectorAll('button, a.cancelButton, a[class*=cancel], input[type=submit]')].filter(vis).map(t),
                selects: [...el.querySelectorAll('select')].map((s) => ({id: s.id.replace(/-.*/, ''), options: [...s.options].map((o) => o.text.trim())})), text: t(el).slice(0, 700)};
        });
    }
    async function openUpload(a, title, label) {
        await submitRevisions(a.page, title).click({timeout: T});
        await P.uploadWizardDialog(a.page).locator('input[type="file"]').first().waitFor({state: 'attached', timeout: T});
        await idle(a.page);
        const info = await dialogInfo(a.page); info.url = strip(a.page.url());
        await snap(a.page, `${label}-dialog`); fact(`${label}-dialog`, info);
        return info;
    }
    /** The whole upload, from the row's own button; `revise`: the listed file it is a new version of. */
    async function uploadFromList(a, title, label, {file, revise = null, notRevision = false}) {
        const w = traffic(a.page);
        const info = await openUpload(a, title, label);
        const dlg = P.uploadWizardDialog(a.page);
        const sel = dlg.locator('select[id^="revisedFileId"]');
        if (revise) await sel.selectOption({label: (info.selects.find((s) => /^revisedFileId/.test(s.id)) || {options: []}).options.find((o) => o.includes(revise)) || revise});
        if (notRevision && (await sel.count())) fact(`${label}-default-choice`, await sel.evaluate((s) => s.options[s.selectedIndex].text.trim()));
        const genre = dlg.locator('select[id^="genreId"]');
        if (!revise && (await genre.count())) await genre.selectOption({label: GENRE});
        await dlg.locator('input[type="file"]').setInputFiles(L.txtNamed(file));
        const next = dlg.getByRole('button', {name: 'Continue', exact: true});
        await a.page.waitForFunction(() => [...document.querySelectorAll('[role=dialog] button')].some((b) => /^\s*Continue\s*$/.test(b.innerText) && !b.disabled), null, {timeout: T});
        await idle(a.page);
        const {legacyTabLoaded} = require(path.join(L.REPO, 'shared/playwright/support/legacy.js'));
        await next.click(); await legacyTabLoaded(dlg, '2. Review Details'); await snap(a.page, `${label}-step2`);
        await next.click(); await legacyTabLoaded(dlg, '3. Confirm'); await snap(a.page, `${label}-step3`);
        await dlg.getByRole('button', {name: 'Complete', exact: true}).click();
        await dlg.first().waitFor({state: 'hidden', timeout: T}).catch(() => {});
        await idle(a.page); await sleep(1000);
        const l = await now(a, `${label}-right-after`);
        fact(`${label}-traffic`, w.stop());
        return l;
    }
    const effects = (id, since, users) => ({
        log: sql(app, `select l.event_type, coalesce(l.message,'') from event_log l where l.assoc_id = ${id} and l.log_id > ${since.log} order by l.log_id`).split('\n').filter(Boolean),
        emailLog: sql(app, `select subject from email_log where assoc_id = ${id} and log_id > ${since.email} order by log_id`).split('\n').filter(Boolean),
        authorTasksOnIt: sql(app, `select u.username, n.type from notifications n join users u on u.user_id = n.user_id where n.assoc_id = ${id} and n.level = 3 and u.username in (${users.map((x) => `'${x}'`).join(',')}) order by 1, 2`).split('\n').filter(Boolean),
        tasks: sql(app, `select u.username, n.type, n.level from notifications n join users u on u.user_id = n.user_id where n.notification_id > ${since.note} and u.username in (${users.map((x) => `'${x}'`).join(',')}) order by 1, 2`).split('\n').filter(Boolean),
    });
    const mark = () => ({log: sql(app, 'select coalesce(max(log_id),0) from event_log').trim(), email: sql(app, 'select coalesce(max(log_id),0) from email_log').trim(), note: sql(app, 'select coalesce(max(notification_id),0) from notifications').trim()});
    const mails = async (user, since) => { await sleep(1500); const m = await app.mail.find({to: `${user}@mail.test`, since, timeoutMs: 6000}).catch(() => null); return {first: m && m.Subject, count: await app.mail.count({to: `${user}@mail.test`, since}).catch((e) => flat(e.message, 100))}; };
    async function requestAgain(ed, s, label, {newRound = false} = {}) {
        await L.openEditorial(ed, s.id, `${label}-round`);
        const c = await K.openChoice(ed, `${label}-choice`);
        fact(`${label}-radios`, c.radios);
        await c.modal.getByRole('radio', {name: newRound ? /will be subject/ : /will not be subject/}).check();
        await c.modal.getByRole('button', {name: 'Next', exact: true}).click();
        await K.finishDecision(app, ed, label);
        const i = await L.openEditorial(ed, s.id, `${label}-after`);
        fact(`${label}-status`, L.statusText(i));
    }
    async function editorSees(ed, s, label) {
        const i = await L.openEditorial(ed, s.id, label);
        fact(label, {title: i.title, status: L.statusText(i), revisionsUploaded: L.rowsOf(i, 'Revisions Uploaded'), filesForReview: L.rowsOf(i, 'Files for Review')});
    }

    parts.revs = async () => {
        if (isOPS) return;
        const people = [['ed', 'Edda', 'Editorly', 'editor'], ['ee', 'Elmo', 'Editwin', 'editor'], ['au', 'Ada', 'Author', 'author'], ['co', 'Cy', 'Coauthor', 'author'], ['ma', 'Mia', 'Managerauthor', ['manager', 'author']], ['rv', 'Rhea', 'Revone', 'externalReviewer']];
        if (isOMP) people.push(['ir', 'Ira', 'Internal', 'internalReviewer']);
        const j = await context('r', people);
        const rr = [B.R({reviewers: [{username: j.u.rv, status: 'accepted'}]})];
        const withEd = (k) => [{username: j.u[k], role: 'editor'}];
        const S = {};
        S.This = await sub(j, 'This', {decisions: [...B.SEND, 'requestRevisions'], reviewRounds: rr, participants: [...withEd('ed'), {username: j.u.co, role: 'author'}]});
        S.New = await sub(j, 'New', {decisions: [...B.SEND, 'resubmit'], reviewRounds: rr, participants: withEd('ed')});
        S.Ctrl = await sub(j, 'Ctrl', {decisions: [...B.SEND, 'requestRevisions'], reviewRounds: rr, participants: withEd('ed')});
        S.Twin = await sub(j, 'Twin', {decisions: [...B.SEND, 'requestRevisions'], reviewRounds: rr, participants: withEd('ee')});
        S.Mine = await sub(j, 'Mine', {submitter: j.u.ma, decisions: [...B.SEND, 'requestRevisions'], reviewRounds: rr});
        if (isOMP) S.Inner = await sub(j, 'Inner', {decisions: ['sendInternalReview', 'requestRevisionsInternal'], reviewRounds: [{stage: 'internal', reviewers: [{username: j.u.ir, status: 'accepted'}]}], participants: withEd('ed')});
        const ed = await L.actor(app, j.u.ed, j.J), ee = await L.actor(app, j.u.ee, j.J), au = await L.actor(app, j.u.au, j.J);
        // (1) before any upload
        await allViews(au, 'one-before');
        await loc(au.page, 'My Submissions row: "Submit revisions"', submitRevisions(au.page, S.This.title));
        await L.sect('others', async () => {
            const co = await L.actor(app, j.u.co, j.J);
            await co.page.goto(listUrl(j.J)); await idle(co.page); await now(co, 'coauthor-list');
            const ma = await L.actor(app, j.u.ma, j.J);
            await ma.page.goto(listUrl(j.J)); await idle(ma.page); await now(ma, 'managerauthor-own-list');
            for (const [who, a] of [['manager', ma], ['editor', ed]]) {
                await a.page.goto(`/index.php/${j.J}/dashboard/editorial?currentViewId=${who === 'manager' ? 'active' : 'assigned-to-me'}`); await idle(a.page);
                const l = await now(a, `${who}-dashboard`);
                fact(`${who}-dashboard-submit-revisions`, l.rows.filter((r) => /Submit revisions/.test(r)).length);
            }
        });
        // (2) an upload for this round (from "Revisions requested"), one toward a new round (from "Active submissions")
        await L.sect('two-this', async () => {
            await au.page.goto(listUrl(j.J, 'revisions-requested')); await idle(au.page); await now(au, 'two-this-before');
            const m = mark(), since = new Date(Date.now() - 1000);
            fact('effects-list-before', effects(S.This.id, m, [j.u.ed, j.u.ee, j.u.au, j.u.co]).authorTasksOnIt);
            await uploadFromList(au, S.This.title, 'two-this', {file: 'this-one.txt'});
            fact('effects-list', {...effects(S.This.id, m, [j.u.ed, j.u.ee, j.u.au, j.u.co]), mailEditor: await mails(j.u.ed, since), mailAuthor: await mails(j.u.au, since), mailCo: await mails(j.u.co, since)});
        });
        await L.sect('two-twin', async () => {
            // The same upload on the workflow's review stage.
            await L.openAuthor(au, S.Twin.id, 'two-twin-workflow');
            const m = mark(), since = new Date(Date.now() - 1000);
            fact('effects-workflow-before', effects(S.Twin.id, m, [j.u.ed, j.u.ee, j.u.au, j.u.co]).authorTasksOnIt);
            await au.page.getByRole('button', {name: 'Upload revisions', exact: true}).first().click();
            await P.uploadViaWizard(au.page, {genre: GENRE, file: L.txtNamed('twin-one.txt')});
            await idle(au.page); await sleep(1000);
            fact('effects-workflow', {...effects(S.Twin.id, m, [j.u.ed, j.u.ee, j.u.au, j.u.co]), mailEditor: await mails(j.u.ee, since), mailAuthor: await mails(j.u.au, since)});
        });
        await L.sect('two-new', async () => {
            await au.page.goto(listUrl(j.J, 'active')); await idle(au.page);
            await uploadFromList(au, S.New.title, 'two-new', {file: 'new-one.txt'});
        });
        await L.sect('two-ctrl', async () => {
            await au.page.goto(listUrl(j.J, 'active')); await idle(au.page);
            await uploadFromList(au, S.Ctrl.title, 'two-ctrl', {file: 'ctrl-one.txt'});
        });
        if (isOMP) await L.sect('two-inner', async () => {
            await au.page.goto(listUrl(j.J, 'active')); await idle(au.page);
            await uploadFromList(au, S.Inner.title, 'two-inner', {file: 'inner-one.txt'});
        });
        await allViews(au, 'two-after-reload');
        for (const k of ['This', 'New', 'Inner'].filter((x) => S[x])) await L.sect(`round-${k}`, () => editorSees(ed, S[k], `editor-round-${k}`));
        await editorSees(ee, S.Twin, 'editor-round-Twin');
        // (3) a second request, answered with a new version of the listed file; the control with a new file
        await sleep(1200);
        for (const [k, nr] of [['This', false], ['Ctrl', false], ['New', true]]) await L.sect(`three-request-${k}`, () => requestAgain(ed, S[k], `three-request-${k}`, {newRound: nr}));
        await allViews(au, 'three-requested');
        await L.sect('three-version', async () => {
            await au.page.goto(listUrl(j.J, 'revisions-requested')); await idle(au.page);
            await uploadFromList(au, S.This.title, 'three-version', {file: 'this-two.txt', revise: 'this-one.txt'});
        });
        await L.sect('three-newfile', async () => {
            await au.page.goto(listUrl(j.J, 'revisions-requested')); await idle(au.page);
            await uploadFromList(au, S.Ctrl.title, 'three-newfile', {file: 'ctrl-two.txt', notRevision: true});
        });
        await L.sect('three-version-newround', async () => {
            await au.page.goto(listUrl(j.J, 'revisions-requested')); await idle(au.page);
            await uploadFromList(au, S.New.title, 'three-version-newround', {file: 'new-two.txt', revise: 'new-one.txt'});
        });
        await allViews(au, 'three-after-reload');
        for (const k of ['This', 'Ctrl', 'New']) await L.sect(`three-round-${k}`, () => editorSees(ed, S[k], `three-editor-round-${k}`));
    };

    // ================================================================ leave
    parts.leave = async () => {
        if (isOPS) return;
        const j = await context('l', [['ed', 'Edda', 'Editorly', 'editor'], ['au', 'Ada', 'Author', 'author'], ['rv', 'Rhea', 'Revone', 'externalReviewer']]);
        const S = {};
        for (const k of ['Cancelled', 'CancelTwo', 'Closed', 'Escaped', 'Second']) S[k] = await sub(j, k, {decisions: [...B.SEND, 'requestRevisions'], reviewRounds: [B.R({reviewers: [{username: j.u.rv, status: 'accepted'}]})], participants: [{username: j.u.ed, role: 'editor'}]});
        const au = await L.actor(app, j.u.au, j.J), ed = await L.actor(app, j.u.ed, j.J);
        const page = au.page;
        const dlg = P.uploadWizardDialog(page);
        const out = {
            Close: () => dlg.getByRole('button', {name: 'Close', exact: true}).first().click({timeout: 10_000}),
            Cancel: () => dlg.locator('a, button').filter({hasText: /^\s*Cancel\s*$/}).filter({visible: true}).first().click({timeout: 10_000}),
            Escape: () => dlg.first().press('Escape'), // kept: the window's own way out is what is read here
        };
        async function leaveBy(how, key, attach, label) {
            await L.sect(label, async () => {
                await page.goto(listUrl(j.J, 'revisions-requested')); await idle(page);
                await openUpload(au, S[key].title, label);
                const d0 = au.nativeDialogs.length, w = traffic(page);
                if (attach) {
                    const genre = dlg.locator('select[id^="genreId"]');
                    if (await genre.count()) await genre.selectOption({label: GENRE});
                    await dlg.locator('input[type="file"]').setInputFiles(L.txtNamed(`${label}.txt`));
                    await page.waitForFunction(() => [...document.querySelectorAll('[role=dialog] button')].some((b) => /^\s*Continue\s*$/.test(b.innerText) && !b.disabled), null, {timeout: T});
                    await idle(page);
                    if (attach === 'step2') {
                        const {legacyTabLoaded} = require(path.join(L.REPO, 'shared/playwright/support/legacy.js'));
                        await dlg.getByRole('button', {name: 'Continue', exact: true}).click(); await legacyTabLoaded(dlg, '2. Review Details');
                    }
                    await snap(page, `${label}-attached`);
                }
                await out[how](); await idle(page); await sleep(1500);
                const still = await dlg.first().isVisible().catch(() => false);
                const right = short(await readList(page), j.J); await snap(page, `${label}-right-after`);
                await sleep(6000); const later = short(await readList(page), j.J); await snap(page, `${label}-after-6s`);
                await page.goto(listUrl(j.J, 'revisions-requested')); await idle(page); await sleep(500);
                const reload = short(await readList(page), j.J);
                await page.goto(listUrl(j.J, 'active')); await idle(page); await sleep(500);
                fact(label, {asked: au.nativeDialogs.slice(d0), dialogStillOpen: still, rightAfter: right, after6s: later, afterReload: reload, active: short(await readList(page), j.J).rows, traffic: w.stop(),
                    files: sql(app, `select submission_file_id, file_stage from submission_files where submission_id = ${S[key].id} and file_stage in (15,19)`)});
            });
        }
        await leaveBy('Close', 'Closed', false, 'close-empty');
        await leaveBy('Cancel', 'Cancelled', false, 'cancel-empty');
        await leaveBy('Escape', 'Escaped', false, 'escape-empty');
        await leaveBy('Cancel', 'Cancelled', true, 'cancel-attached');
        await leaveBy('Escape', 'Escaped', true, 'escape-attached');
        await leaveBy('Close', 'Closed', true, 'close-attached');
        await leaveBy('Close', 'Second', 'step2', 'close-step2');
        await leaveBy('Cancel', 'CancelTwo', 'step2', 'cancel-step2');
        fact('editor-mails', {count: await app.mail.count({to: `${j.u.ed}@mail.test`}), emailLog: Object.fromEntries(Object.entries(S).map(([k, s]) => [k, sql(app, `select subject from email_log where assoc_id = ${s.id}`).split('\n').filter(Boolean)]))});
        await allViews(au, 'left-all');
        await ed.page.goto(`/index.php/${j.J}/dashboard/editorial?currentViewId=assigned-to-me`); await idle(ed.page); await now(ed, 'editor-dashboard');
        await L.sect('editor-view', async () => { await press(ed.page, 'Author revisions submitted'); await now(ed, 'editor-revisions-submitted-view'); });
        for (const k of ['Cancelled', 'CancelTwo', 'Closed', 'Second', 'Escaped']) await L.sect(`round-${k}`, () => editorSees(ed, S[k], `editor-round-${k}`));
    };

    // ================================================================ open
    async function avatars(a, title, label) {
        // what the page's own list request carried about each reviewer of this submission
        const lists = [];
        const keep = (r) => { if (/\/_submissions\/assigned/.test(r.url())) lists.push(r.json().catch(() => null)); };
        a.page.on('response', keep);
        await a.page.goto(listUrl(a.ctx, 'active')); await idle(a.page); await sleep(500);
        a.page.off('response', keep);
        const item = (await Promise.all(lists)).filter(Boolean).flatMap((x) => x.items || []).find((x) => JSON.stringify(x.publications || []).includes(title));
        const carried = ((item && item.reviewAssignments) || []).map((x) => ({round: x.round, statusId: x.statusId, method: x.reviewMethod, id: x.reviewerId, name: x.reviewerFullName, initials: x.reviewerDisplayInitials}));
        const row = rowOf(a.page, title);
        const out = {carried, row: (await rowText(a.page, title) || '').split(a.ctx).join('T'), avatars: [], popovers: []};
        const btn = row.locator('button[id^="headlessui-popover-button"]');
        out.count = await btn.count();
        out.avatars = await btn.allInnerTexts();
        await snap(a.page, label);
        for (let i = 0; i < out.count; i++) {
            await btn.nth(i).click(); await sleep(500);
            out.popovers.push(flat(await a.page.locator('[id^="headlessui-popover-panel"]').first().innerText().catch(() => null)));
            await snap(a.page, `${label}-popover${i + 1}`);
            await a.page.locator('main h1').first().click(); await sleep(300);
        }
        fact(label, out);
        return out;
    }
    parts.open = async () => {
        if (isOPS) return;
        const people = [['ed', 'Edda', 'Editorly', 'editor'], ['au', 'Ada', 'Author', 'author'], ['ma', 'Mia', 'Managerauthor', ['manager', 'author']],
            ['r1', 'Rhea', 'Revone', 'externalReviewer'], ['r2', 'Robin', 'Revtwo', 'externalReviewer'], ['r3', 'Rudy', 'Revthree', 'externalReviewer'], ['r4', 'Rosa', 'Revfour', 'externalReviewer'], ['r5', 'Remy', 'Revfive', 'externalReviewer']];
        for (const mode of ['open', 'doubleAnonymous']) {
            const m = mode === 'open' ? 'o' : 'a';
            const j = await context(m, people, {review: {defaultReviewMode: mode}});
            const s = await sub(j, 'Rev', {decisions: B.SEND, reviewRounds: [B.R({reviewers: [{username: j.u.r1, status: 'accepted'}]})], participants: [{username: j.u.ed, role: 'editor'}]});
            const mine = await sub(j, 'Mine', {submitter: j.u.ma, decisions: B.SEND, reviewRounds: [B.R({reviewers: [{username: j.u.r1, status: 'completed'}]})]});
            const ed = await L.actor(app, j.u.ed, j.J), au = await L.actor(app, j.u.au, j.J);
            await avatars(au, s.title, `${m}1-accepted`);
            const r1 = await L.actor(app, j.u.r1, j.J);
            await K.reviewerDo(r1, s.id, {comments: 'Fine work.'});
            await avatars(au, s.title, `${m}2-submitted`);
            await L.sect(`${m}-confirm`, async () => {
                await L.openEditorial(ed, s.id, `${m}-editor-round`);
                const i = await L.editorReadReview(ed, j.n.r1, {label: `${m}-read-review`});
                fact(`${m}-read-review`, {buttons: i.buttons, confirm: i.confirmLabel});
                fact(`${m}-reviewer-row`, L.rowsOf(await L.reread(ed, `${m}-editor-round-confirmed`), 'Reviewers'));
            });
            await avatars(au, s.title, `${m}3-confirmed`);
            const ma = await L.actor(app, j.u.ma, j.J);
            await avatars(ma, mine.title, `${m}4-managerauthor`);
            if (mode !== 'open') continue;
            // a mixed round: two more review types submitted beside the open one, an open one declined, one cancelled
            await L.sect('mixed', async () => {
                await L.openEditorial(ed, s.id, 'mixed-before');
                await P.addReviewer(ed.page, j.n.r2, {method: 'Anonymous Reviewer/Disclosed Author'});
                await P.addReviewer(ed.page, j.n.r3, {method: 'Anonymous Reviewer/Anonymous Author'});
                await P.addReviewer(ed.page, j.n.r4, {method: 'Open'});
                fact('mixed-reviewers', L.rowsOf(await L.reread(ed, 'mixed-added'), 'Reviewers'));
                await avatars(au, s.title, 'mixed1-added');
                for (const k of ['r2', 'r3']) { const r = await L.actor(app, j.u[k], j.J); await K.reviewerDo(r, s.id, {comments: 'Read it.'}); }
                await avatars(au, s.title, 'mixed2-submitted');
            });
            await L.sect('cancelled', async () => {
                const r4 = await L.actor(app, j.u.r4, j.J);
                await K.reviewerDo(r4, s.id, {submit: false});
                await avatars(au, s.title, 'cancel1-accepted');
                await L.openEditorial(ed, s.id, 'cancel-before');
                // 3.5's window is form#unassignReviewerForm whichever of the two the row offers
                await P.clickRowAction(ed.page, new P.WorkflowPage(ed.page, j.J).reviewerRow(j.n.r4), 'Cancel Reviewer');
                const win = ed.page.locator('form#unassignReviewerForm');
                await win.locator('iframe').first().waitFor({timeout: T}); await idle(ed.page); await sleep(1000);
                await snap(ed.page, 'cancel-window');
                const done = ed.page.waitForResponse((r) => /update-unassign-reviewer/.test(r.url()), {timeout: T});
                await win.getByRole('button', {name: 'Cancel Reviewer', exact: true}).click();
                fact('cancel-answer', (await done).status());
                await win.waitFor({state: 'hidden', timeout: T}); await idle(ed.page); await sleep(800);
                fact('cancel-reviewers', L.rowsOf(await L.reread(ed, 'cancel-after'), 'Reviewers'));
                await avatars(au, s.title, 'cancel2-cancelled');
            });
            await L.sect('declined', async () => {
                const d = await sub(j, 'Decl', {decisions: B.SEND, reviewRounds: [B.R({reviewers: [{username: j.u.r1, status: 'accepted'}, {username: j.u.r2, status: 'completed'}, {username: j.u.r3, status: 'declined'}, {username: j.u.r4, status: 'invited'}]})]});
                await avatars(au, d.title, 'declined-request');
            });
        }
    };

    // ================================================================ states
    parts.states = async () => {
        const people = [['au', 'Ada', 'Author', 'author'], ['mg', 'Max', 'Manager', 'manager']];
        if (!isOPS) people.push(['r1', 'Rhea', 'Revone', 'externalReviewer'], ['r2', 'Robin', 'Revtwo', 'externalReviewer'], ['r3', 'Rudy', 'Revthree', 'externalReviewer']);
        if (isOMP) people.push(['ir', 'Ira', 'Internal', 'internalReviewer']);
        const j = await context('s', people, isOPS ? {} : {review: {defaultReviewMode: 'open'}});
        const two = (a, b) => [{username: j.u.r1, status: a}, {username: j.u.r2, status: b}];
        if (isOPS) { await sub(j, 'Declined', {decisions: ['decline']}); await sub(j, 'Queued', {}); } else {
            await trySub(j, 'NoRev', {decisions: B.SEND, reviewRounds: [B.R({reviewers: []})]});
            await trySub(j, 'RoundTwo', {decisions: B.SEND, reviewRounds: [B.R({reviewers: two('completed', 'completed')}), B.R({reviewers: [{username: j.u.r3, status: 'invited'}]})]});
            await trySub(j, 'RoundTwoEmpty', {decisions: [...B.SEND, 'newExternalReviewRound'], reviewRounds: [B.R({reviewers: two('completed', 'accepted')})]});
            await trySub(j, 'DeclNone', {decisions: [...B.SEND, 'decline'], reviewRounds: [B.R({reviewers: two('accepted', 'accepted')})]});
            await trySub(j, 'DeclOne', {decisions: [...B.SEND, 'decline'], reviewRounds: [B.R({reviewers: two('completed', 'accepted')})]});
            await trySub(j, 'DeclNoRev', {decisions: [...B.SEND, 'decline'], reviewRounds: [B.R({reviewers: []})]});
            await trySub(j, 'DeclAfterReq', {decisions: [...B.SEND, 'requestRevisions', 'decline'], reviewRounds: [B.R({reviewers: two('completed', 'accepted')})]});
            await trySub(j, 'DeclDesk', {decisions: ['initialDecline']});
            if (isOMP) await trySub(j, 'DeclInner', {decisions: ['sendInternalReview', 'declineInternal'], reviewRounds: [{stage: 'internal', reviewers: [{username: j.u.ir, status: 'completed'}]}]});
        }
        const au = await L.actor(app, j.u.au, j.J);
        await allViews(au, 'states');
        const mg = await L.actor(app, j.u.mg, j.J);
        await mg.page.goto(`/index.php/${j.J}/dashboard/editorial?currentViewId=declined`); await idle(mg.page);
        await now(mg, 'manager-declined-view');
    };

    // ================================================================ omp2
    parts.omp2 = async () => {
        if (!isOMP) return;
        const j = await context('i', [['mg', 'Max', 'Manager', 'manager'], ['ed', 'Edda', 'Editorly', 'editor'], ['au', 'Ada', 'Author', 'author'],
            ['i1', 'Ira', 'Innerone', 'internalReviewer'], ['i2', 'Ivo', 'Innertwo', 'internalReviewer'], ['r1', 'Rhea', 'Revone', 'externalReviewer']], {review: {defaultReviewMode: 'open'}});
        const inner = (list) => ({stage: 'internal', reviewers: list});
        const editor = [{username: j.u.ed, role: 'editor'}];
        const both = await sub(j, 'Both', {decisions: ['sendInternalReview'], reviewRounds: [inner([{username: j.u.i1, status: 'completed'}, {username: j.u.i2, status: 'completed'}])], participants: editor});
        const ctrl = await sub(j, 'Direct', {decisions: B.SEND, reviewRounds: [B.R({reviewers: [{username: j.u.r1, status: 'invited'}]})], participants: editor});
        const twoIn = await trySub(j, 'TwoInner', {decisions: ['sendInternalReview'], reviewRounds: [inner([{username: j.u.i1, status: 'completed'}]), inner([{username: j.u.i2, status: 'completed'}])], participants: editor});
        const ed = await L.actor(app, j.u.ed, j.J), au = await L.actor(app, j.u.au, j.J), mg = await L.actor(app, j.u.mg, j.J);
        for (const s of [both, ctrl, twoIn].filter(Boolean)) await avatars(au, s.title, `internal-${s.key}`);
        for (const s of [both, twoIn].filter(Boolean)) await L.sect(`external-${s.key}`, async () => {
            await L.openEditorial(ed, s.id, `${s.key}-internal`);
            await K.decide(app, ed, 'Send to External Review', `${s.key}-to-external`);
            await avatars(au, s.title, `external-${s.key}-no-reviewer`);
            await L.openEditorial(ed, s.id, `${s.key}-external`);
            await P.addReviewer(ed.page, j.n.r1);
            await L.reread(ed, `${s.key}-external-added`);
            await avatars(au, s.title, `external-${s.key}-invited`);
        });
        await mg.page.goto(`/index.php/${j.J}/dashboard/editorial?currentViewId=active`); await idle(mg.page);
        await now(mg, 'manager-active');
    };

    // ================================================================ counts
    parts.counts = async () => {
        const j = await context('c', [['mg', 'Max', 'Manager', 'manager'], ['au', 'Ada', 'Author', 'author']], isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {});
        const toProd = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
        const D = [];
        if (!isOPS) for (const k of ['DraftA', 'DraftB']) D.push(await sub(j, k, {submitted: false}));
        const X = await sub(j, 'Xone', toProd), Y = await sub(j, 'Ytwo', toProd);
        const au = await L.actor(app, j.u.au, j.J), mg = await L.actor(app, j.u.mg, j.J);
        const page = au.page;
        const Pub = (s, label) => publish(mg, s.id, {label, issue: 'Vol. 1 No. 1 (2025)', button: 'Publish'});
        if (!isOPS) await L.sect('delete', async () => {
            const w = traffic(page);
            await page.goto(listUrl(j.J, 'active')); await idle(page); await now(au, 'delete-before');
            await page.getByRole('button', {name: 'More Actions', exact: true}).first().click();
            await page.getByRole('menuitem', {name: 'Delete Incomplete Submissions'}).first().click(); await sleep(500);
            await rowOf(page, D[0].title).locator('input[type=checkbox]').check({force: true});
            await page.getByRole('button', {name: 'Delete Incomplete Submissions', exact: true}).first().click();
            const c = page.getByRole('dialog').filter({hasText: 'Confirm Delete of Incomplete Submissions'}).last();
            await c.getByRole('button', {name: 'Confirm', exact: true}).click();
            await idle(page); await sleep(1500);
            await now(au, 'delete-right-after'); await sleep(6000); await now(au, 'delete-after-6s'); fact('delete-traffic', w.stop());
        });
        // somebody else publishes Xone while the list stands open, no panel
        await L.sect('outside-list', async () => {
            await page.goto(listUrl(j.J, 'active')); await idle(page); await now(au, 'list-before');
            await Pub(X, 'publish-X'); await sleep(5000);
            await now(au, 'list-5s-after-publish');
            let w = traffic(page);
            await press(page, 'Active submissions'); await sleep(2000);
            await now(au, 'list-current-entry-pressed'); fact('list-current-entry-traffic', w.stop());
            w = traffic(page);
            await press(page, 'Published'); await now(au, 'list-other-view'); fact('list-other-view-traffic', w.stop());
            w = traffic(page);
            await press(page, 'Active submissions'); await now(au, 'list-back-on-active'); fact('list-back-traffic', w.stop());
        });
        // somebody else publishes Ytwo while the author's panel on it is open
        await L.sect('outside-panel', async () => {
            await page.goto(listUrl(j.J, 'active')); await idle(page);
            await rowOf(page, Y.title).locator('button', {hasText: 'View'}).first().click();
            await page.getByRole('dialog').first().waitFor({timeout: T}); await idle(page); await sleep(800);
            await Pub(Y, 'publish-Y'); await sleep(2000);
            await now(au, 'panel-behind');
            const w = traffic(page);
            await page.getByRole('dialog').first().getByRole('button', {name: 'Close', exact: true}).first().click();
            await idle(page); await sleep(1200);
            await now(au, 'panel-closed'); fact('panel-close-traffic', w.stop());
        });
        // what else on the list brings an outside change in: a new submission of the author's, then one press
        const legs = {
            search: async () => { const b = page.getByRole('searchbox', {name: /Search submissions, ID/}).first(); await b.fill(j.J); await b.press('Enter'); },
            sort: async () => { await page.locator('main table thead').getByRole('button').first().click(); },
            filters: async () => { await page.getByRole('button', {name: 'Filters', exact: true}).first().click(); const f = page.getByRole('button', {name: 'Apply Filters', exact: true}); await f.waitFor({timeout: T}); await idle(page); await f.click(); },
            filtersClosed: async () => { await page.getByRole('button', {name: 'Filters', exact: true}).first().click(); await page.getByRole('button', {name: 'Apply Filters', exact: true}).waitFor({timeout: T}); await idle(page); await page.getByRole('dialog').last().getByRole('button', {name: 'Close', exact: true}).first().click(); },
        };
        for (const [k, act] of Object.entries(legs)) await L.sect(`leg-${k}`, async () => {
            await page.goto(listUrl(j.J, 'active')); await idle(page); await now(au, `leg-${k}-before`);
            await sub(j, `Leg${k}`, {}); await sleep(1500);
            const w = traffic(page);
            await act(); await idle(page); await sleep(1200);
            await now(au, `leg-${k}-after`); fact(`leg-${k}-traffic`, w.stop());
        });
    };

    for (const p of PARTS.filter((x) => parts[x])) {
        if (isOPS && !['prod', 'states', 'counts'].includes(p)) continue;
        if (p === 'omp2' && !isOMP) continue;
        L.startPart(p);
        const slog = serverLog(app), from = slog.mark(), t0 = Date.now();
        await L.sect(p, parts[p]);
        fact('serverLog', slog.since(from, {only: '/u22vk3'}).slice(0, 12).map((x) => flat(x, 260)));
        fact('seconds', Math.round((Date.now() - t0) / 1000));
        await L.closeActors();
        L.endPart();
    }
    log(`${app.name} done`);
});
