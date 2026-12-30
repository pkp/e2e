// U38 "Submission activity log & notes" on stable-3_5_0, claim check chunk K2: which acts write a line of "Activity Log"
// and which do not (Rule 3), the "User" column of event and email lines (Rules 4a, 4c; register A1, A5), the row actions
// (Rule 5), the email lines and "View Email" (Rules 7, 7a); notes f, g, i, v2 (its discussion half), v3, v5, v9.
// Spec: lines/stable-3_5_0/docs/specs/U38-submission-activity-log-and-notes.md.
//
// Run (the 3.5 fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U38-stable-3_5_0), each app twice,
// PROBE_RUN=s1 then s2; PART picks the parts (comma list, default all), each seeds its own scratch context (tag prefix
// u38k2), so any can run alone and side by side through bin/par.sh:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U38-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=disc \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U38-stable-3_5_0/K2/k2.js
// No assertions: the script records, the reader judges. <part>-facts-<run>-<app>.json holds one key per step (a step that
// stopped has FAILED) and the snapshots each names; "adds" is what the act added to "History", newest first, as
// "{User} | {Event}", "[>]" for a line with an arrow. The Journal Manager reads the log in a browser of their own.
// Other scripts it needs: ../../U27-stable-3_5_0/K2 … K6/lib.js (bookkeeping, the "Reviewers" windows) and the version's
// page objects (discussions, participants, the reviewer's and the submission wizard, the workflow frame).
//
//   disc     v2, v5: a discussion with two recipients and a file; its window; a reply without and with a file; a person
//            added; closed, reopened, left, deleted; the log read by the Section Editor too
//   people   v5, A1: "Notify" and "Assign" with and without a message, a predefined message, "Remove"
//   decide   decisions with their email: two Authors, CC, BCC and an attached file; a 300-letter subject; the email skipped
//   mail     Rule 7 "each email": the copy to other contributors, a recommendation, {OJS} the publication fee request
//   publish  publish/post, "Create New Version", "Title & Abstract" and a contributor saved; the emails sent meanwhile
//   wizard   the Author's "Save for Later" and "Submit", with and without an editor on the section {series}
//   quiet    opening the window, "View Email", "Download", a note posted and deleted
//   review   {OJS OMP} v3, v5, A5: request, dates, reminder, "Email Reviewer", cancel, reinstate, answers, two editors'
//            "Review complete", "Confirm" with and without a change, thanks, revert, "Request Revisions", the revision
//   logged   {OJS OMP} 4c, A5: a Reviewer's answer recorded by the Journal Manager with "Log Response", both answers
//   auto     {OJS OMP} v5: the daily reminders (scenario task reviewReminder)
//   down     v9: the kit's ownServer() with a mail server that does not answer; the same acts on the fleet as the control
const path = require('path');
const makeK6 = require('../../U27-stable-3_5_0/K6/lib');
const {forEachApp, ownServer, loc} = require('../../../probe');

const ALL = ['disc', 'people', 'decide', 'mail', 'publish', 'wizard', 'quiet', 'review', 'logged', 'auto', 'down'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const L = makeK6(app);
    const {T, LINE, sleep, flat, idle, fact, sect, snap} = L;
    const pages = (f) => require(`${LINE}/shared/playwright/pages/${f}.js`);
    const own = (f) => require(`${LINE}/apps/${app.name}/playwright/pages/${f}.js`);
    const fx = (f) => path.join(LINE, 'apps', app.name, 'playwright/fixtures/files', f);
    const MAIN = isOPS ? 'preprint.pdf' : 'article.pdf';
    const KEY = isOPS ? 'workflow_5' : 'workflow_1';
    const HEAD = isOPS ? 'Discussions' : 'Pre-Review Discussions';
    const SEROLE = isOJS ? 'Section editor' : isOMP ? 'Series editor' : 'Moderator';

    // ---- seeds ----------------------------------------------------------------------------------------------------
    const PEOPLE = {
        mg: ['Mona', 'Manager', ['manager']], se: ['Sean', 'Section', ['sectionEditor']], s2: ['Sara', 'Second', ['sectionEditor']], s3: ['Saul', 'Third', ['sectionEditor']],
        au: ['Ava', 'Author', ['author']], co: ['Cora', 'Coauthor', ['author']],
        ...(isOPS ? {} : {ed: ['Eddie', 'Editor', ['editor']], ce: ['Cody', 'Copy', ['copyeditor']], rA: ['Rhea', 'Reviewer', ['externalReviewer']], rB: ['Rolf', 'Refuser', ['externalReviewer']], rC: ['Rita', 'Ready', ['externalReviewer']], rD: ['Remy', 'Reserve', ['externalReviewer']]}),
    };
    async function ctx(prefix, extra = {}, more = {}) {
        const J = L.kit.tag(`u38k2${prefix}`), u = {}, name = {};
        const users = Object.entries(PEOPLE).map(([k, [g, f, roles]]) => { u[k] = `${J}${k.toLowerCase()}`; name[k] = `${g} ${f}`; return {username: u[k], givenName: g, familyName: f, roles, ...(more[k] || {})}; });
        const {context: cx, ...rest} = extra;
        const r = await app.api.createContext({tag: J, context: {name: `K2 ${prefix} ${J}`, contactName: 'Connie Contact', contactEmail: `${J}c@mail.test`, ...(cx || {})}, users,
            ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}), ...rest});
        fact(`context-${prefix}`, {J, id: r.contextId}); return {J, id: r.contextId, u, name};
    }
    const ROLE = {se: 'sectionEditor', s2: 'sectionEditor', s3: 'sectionEditor', ed: 'editor', co: 'author', ce: 'copyeditor'};
    const P = (c, ...keys) => keys.map((k) => (k === 'rec' ? {username: c.u.s3, role: 'sectionEditor', recommendOnly: true} : {username: c.u[k], role: ROLE[k]}));
    async function sub(c, key, spec = {}) {
        const t = `${c.J}${key}`;
        const r = await app.api.createSubmission({tag: t, context: c.J, submitter: c.u.au, title: `Study ${key} ${c.J}`, ...spec});
        const s = {id: r.submissionId, rounds: r.reviewRounds || [], ctx: c.J, title: `Study ${key} ${c.J}`}; fact(`seed-${key}`, s); return s;
    }
    const roundKey = (s) => { const r = s.rounds[s.rounds.length - 1]; return `workflow_${r.stageId}_${r.id}`; };

    // ---- the workflow and the log ------------------------------------------------------------------------------------
    const header = (a) => a.page.locator('[data-cy="sidemodal-header"]').first();
    const wf = (a) => a.page.getByRole('dialog').filter({has: a.page.locator('[data-cy="sidemodal-header"]')}).first();
    async function openWf(a, s, key = KEY) {
        await a.page.goto('about:blank');
        await a.page.goto(`/index.php/${s.ctx}/en/dashboard/editorial?workflowSubmissionId=${s.id}&workflowMenuKey=${key}`);
        await header(a).waitFor({timeout: T}); await idle(a.page); await sleep(500); await idle(a.page);
    }
    // CSS, not a role query: an open window above puts this one out of reach of roles.
    const logWin = (a) => a.page.locator('[role="dialog"]').filter({has: a.page.locator('.pkp_controllers_informationCenter')}).last();
    const readRows = (a) => logWin(a).locator('tr.gridRow').evaluateAll((trs) => trs.map((tr, i) => {
        const f = (td) => { if (!td) return ''; const c = td.cloneNode(true); c.querySelectorAll('script, a.show_extras, a.hide_extras').forEach((e) => e.remove()); return (c.textContent || '').replace(/\s+/g, ' ').trim(); };
        const td = [...tr.querySelectorAll(':scope > td')], arrow = tr.querySelector('a.show_extras, a.hide_extras');
        return {i, date: f(td[0]), user: f(td[1]), event: f(td[2]), arrow: !!arrow, ...(arrow ? {arrowIn: td.indexOf(arrow.closest('td')), arrowName: arrow.textContent.replace(/\s+/g, ' ').trim(), arrowLeft: arrow.getBoundingClientRect().left <= td[0].getBoundingClientRect().left + 40} : {})};
    }));
    async function openLog(a, s, key) {
        await openWf(a, s, key); const b = header(a).getByRole('button', {name: 'Activity Log', exact: true});
        if (!(await b.waitFor({timeout: 15000}).then(() => true).catch(() => false))) return null;
        await b.click(); await logWin(a).locator('tr.gridRow').first().waitFor({timeout: T}); await idle(a.page); return logWin(a);
    }
    const line = (r) => `${r.user || '(empty)'} | ${r.event}${r.arrow ? ' [>]' : ''}`;
    /** Press a line's arrow: the strip under it and its links. */
    async function strip(a, i) {
        const tr = logWin(a).locator('tr.gridRow').nth(i); await tr.locator('a.show_extras').first().click(); await sleep(350);
        const under = tr.locator('xpath=following-sibling::tr[1]'); return {under, links: (await under.locator('a:visible').allInnerTexts()).map((x) => flat(x, 60))};
    }
    /** The whole table as data; `strips`: every arrow pressed and what its strip holds, by kind of line. */
    async function readLog(a, s, label, {strips = false, key} = {}) {
        if (!(await openLog(a, s, key))) { const x = await snap(a, `${label}-no-button`); return {rows: [], none: true, snap: x.name}; }
        const rows = await readRows(a), o = {rows};
        if (strips) {
            o.strips = {}; for (const r of rows) { const k = r.arrow ? (await strip(a, r.i)).links.join(', ') : '(no arrow)'; const kind = r.event.replace(/"[^"]*"/g, '"…"').replace(/\d+/g, 'N').slice(0, 90); (o.strips[k] = o.strips[k] || []); if (!o.strips[k].includes(kind)) o.strips[k].push(kind); }
            const first = rows.find((r) => r.arrow); if (first) { const t = logWin(a).locator('tr.gridRow').nth(first.i).locator('a.hide_extras').first(); o.afterFirstPress = {arrowNow: await t.count()}; await t.click({timeout: 5000}).catch((e) => { o.secondPress = flat(e.message, 120); }); await sleep(500); o.afterSecondPress = {stripVisible: await logWin(a).locator('tr.gridRow').nth(first.i).locator('xpath=following-sibling::tr[1]').locator('a:visible').count()}; }
        }
        o.snap = (await snap(a, label)).name; return o;
    }
    const seen = {};
    /** What the log holds that it did not hold at the last read of this submission. */
    async function adds(a, s, label, opt = {}) {
        const r = await readLog(a, s, label, opt); const left = (seen[s.id] || []).map((x) => `${x.user}|${x.event}`);
        const out = r.rows.filter((x) => { const at = left.indexOf(`${x.user}|${x.event}`); if (at < 0) return true; left.splice(at, 1); return false; });
        const o = {adds: out.map(line), gone: left, total: r.rows.length, snap: r.snap}; if (r.strips) Object.assign(o, {strips: r.strips, afterFirstPress: r.afterFirstPress, afterSecondPress: r.afterSecondPress, secondPress: r.secondPress});
        // a line that kept its text and lost (or gained) its arrow
        o.arrowChanged = (seen[s.id] || []).filter((x) => x.arrow).filter((x) => { const now = r.rows.filter((y) => y.event === x.event && y.user === x.user); return now.length && !now.some((y) => y.arrow); }).map((x) => x.event);
        seen[s.id] = r.rows; return o;
    }
    /** "View Email" pressed on every line whose event matches: the window as lines. */
    async function view(a, s, re, label, max = 4) {
        const out = []; const rows = (await openLog(a, s)) ? (await readRows(a)).filter((r) => re.test(r.event)).slice(0, max) : [];
        for (const r of rows) {
            await openLog(a, s); const x = await strip(a, r.i); const link = x.under.getByText('View Email', {exact: false}).first(); await loc(a.page, 'an email line\'s "View Email"', link); await link.click();
            const w = a.page.getByRole('dialog', {name: 'View Email', exact: true}).last(); await w.locator('.pkp_workflow_email_log_view').waitFor({timeout: T}); await idle(a.page);
            const y = await snap(a, `${label}-${out.length + 1}`);
            out.push({user: r.user || '(empty)', event: r.event, title: await w.getByRole('heading', {level: 1}).first().innerText().then((z) => flat(z, 60)).catch(() => null), lines: (await w.locator('.pkp_workflow_email_log_view').innerText()).split('\n').map((z) => z.trim()).filter(Boolean).map((z) => z.slice(0, 420)).slice(0, 30), snap: y.name});
        }
        return out;
    }
    /** The mails these people got since a moment: subject, From, the end of the text, the attachments. */
    async function got(c, keys, since, wait = 4000) {
        await sleep(wait); const o = {};
        for (const k of keys) {
            const to = k.includes('@') ? k : `${c.u[k]}@mail.test`; const list = (await app.mail._search({to, since})).messages || []; o[k] = [];
            for (const m of list) { const f = await app.mail.fullMessage(m.ID); o[k].push({subject: m.Subject, from: f.From && `${f.From.Name} <${f.From.Address}>`, to: (f.To || []).length, files: (f.Attachments || []).map((x) => x.FileName), end: flat((f.Text || '').slice(-220), 220)}); }
        }
        return o;
    }
    const now = () => new Date(Date.now() - 1000);

    // ---- acts ----------------------------------------------------------------------------------------------------------
    const list = (a, c) => new (pages('TasksDiscussionsPages').DiscussionList)(a.page, c.J, {heading: HEAD});
    const people = (a, c) => new (pages('StageParticipantsPages').ParticipantsPanel)(a.page, c.J);
    const step = (a) => a.page.locator('.pkpStep:not([hidden])').first();
    async function settle(a) {
        await a.page.locator('main h1').first().waitFor({timeout: T}); await idle(a.page);
        for (const m of await a.page.locator('.composer__loadingTemplateMask').all()) await m.waitFor({state: 'hidden', timeout: 20000}).catch(() => {});
        await idle(a.page); await sleep(500);
    }
    /** Press a decision's button, walk its pages (`page(i)` acts on each), "Record Decision". */
    async function decide(a, s, button, label, {key = KEY, radio = null, each = null} = {}) {
        const o = {pages: []}; await openWf(a, s, key); const b = wf(a).getByRole('button', {name: button, exact: true}).first(); await b.click();
        await a.page.waitForFunction(() => /decision\/record/.test(location.href) || [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length).length > 1, null, {timeout: 20000}).catch(() => {});
        if (!/decision\/record/.test(a.page.url())) { await idle(a.page); const w = a.page.locator('[role="dialog"]:visible').last(); o.window = flat(await w.innerText(), 300); if (radio != null) await w.locator('input[type=radio]').nth(radio).check({force: true}); await w.getByRole('button', {name: /^(Next|Yes, Continue)$/}).first().click(); }
        await a.page.waitForURL(/decision\/record/, {timeout: T}); const rec = a.page.getByRole('button', {name: 'Record Decision', exact: true}).first();
        for (let i = 1; i < 7; i++) {
            await settle(a); const heading = flat(await step(a).locator('h2').first().innerText({timeout: 3000}).catch(() => a.page.locator('main h1').first().innerText()), 80); const p = {heading}; if (each) Object.assign(p, await each(heading, i) || {}); p.snap = (await snap(a, `${label}-page${i}`)).name; o.pages.push(p);
            if (await rec.isVisible().catch(() => false)) break; const cont = a.page.getByRole('button', {name: 'Continue', exact: true}).first(); if (!(await cont.count())) break; await cont.click(); await sleep(500);
        }
        const t0 = Date.now(); o.since = new Date(t0 - 1000); await rec.click(); const done = a.page.locator('[role="dialog"]:visible').filter({has: a.page.getByRole('link', {name: /View (Submission|All)/})}).last();
        o.recorded = await done.waitFor({timeout: 60000}).then(async () => flat(await done.innerText(), 300)).catch(() => null); const x = await snap(a, `${label}-recorded`); o.notices = x.notices; o.asked = a.since(t0).dialogs; o.bad = a.since(t0).net.filter((e) => e.s >= 400); return o;
    }
    const subject = (a) => step(a).locator('input[name="subject"], input[id*="subject"]').first();
    async function attach(a, file) {
        const top = () => a.page.locator('[role="dialog"]:visible').last(); await step(a).getByRole('button', {name: 'Attach Files', exact: true}).first().click(); await sleep(700); await idle(a.page);
        await top().getByRole('button', {name: 'Upload File', exact: true}).first().click(); await sleep(500); await top().locator('input[type=file]').first().setInputFiles(fx(file)); await top().getByRole('button', {name: /^Remove/}).first().waitFor({timeout: T}); await sleep(500);
        await top().getByRole('button', {name: 'Attach Files', exact: true}).first().click(); await sleep(700); return (await step(a).locator('.composer__attachment').allInnerTexts()).map((x) => flat(x, 80));
    }
    const letter = (e, text) => e.message.type(text);

    // =================================================================================================================
    if (PARTS.includes('disc')) await L.part('disc', async () => {
        const c = await ctx('d'), N = c.name, s = await sub(c, 'disc', {participants: P(c, 'se', ...(isOPS ? ['s2'] : ['ed']))}), W = 'Read this file', third = isOPS ? 's2' : 'ed';
        const m = await L.actor(c.u.mg, c.J), se = await L.actor(c.u.se, c.J), lm = list(m, c), ls = list(se, c);
        await sect('before', async (o) => { Object.assign(o, await adds(m, s, 'log-before')); o.rows = seen[s.id].map(line); });
        await sect('create', async (o) => {
            o.since = now(); await lm.gotoEditorial(s.id, KEY); const f = await lm.openAdd(); o.boxes = (await f.participantLabels().allInnerTexts()).map((x) => flat(x, 80)); await f.subject().fill(W); await letter(f, 'Please read the attached file.'); await f.tick(N.au, N.se); await f.files.upload(fx('not-an-image.txt'), 'not-an-image.txt');
            o.filled = (await snap(m, 'create-filled')).name; await f.okExpectSaved(); Object.assign(o, await adds(m, s, 'log-created')); o.mails = await got(c, ['au', 'se', third, 'mg'], o.since);
        });
        await sect('view', async (o) => { o.view = await view(m, s, new RegExp(`^An email has been sent: ${W}`), 'view-disc'); });
        await sect('window', async (o) => {
            await lm.gotoEditorial(s.id, KEY); await lm.row(W).locator('a.show_extras').first().click(); await sleep(400); o.rowStrip = (await lm.row(W).locator('xpath=following-sibling::tr[1]').locator('a:visible').allInnerTexts()).map((x) => flat(x, 40));
            await lm.gotoEditorial(s.id, KEY); const w = await lm.openDiscussion(W); o.controls = await w.controls(); o.tabs = await w.dialog().getByRole('tab').count(); o.text = flat(await w.dialog().innerText(), 900); o.saysHistory = /History/i.test(o.text); o.snap = (await snap(m, 'window')).name; await w.close();
        });
        await sect('reply', async (o) => { o.since = now(); await ls.gotoEditorial(s.id, KEY); const w = await ls.openDiscussion(W); o.controlsForSectionEditor = await w.controls(); const r = await w.addMessage(); await letter(r, 'A plain reply.'); await r.okExpectSaved(); Object.assign(o, await adds(m, s, 'log-replied')); o.mails = await got(c, ['au', 'se', 'mg'], o.since); });
        await sect('reply-file', async (o) => { o.since = now(); await ls.gotoEditorial(s.id, KEY); const w = await ls.openDiscussion(W); const r = await w.addMessage(); await letter(r, 'A reply with a file.'); await r.files.upload(fx(MAIN), MAIN); await r.okExpectSaved(); Object.assign(o, await adds(m, s, 'log-replied-file')); o.mails = await got(c, ['au', 'mg'], o.since); });
        await sect('person-added', async (o) => { o.since = now(); await lm.gotoEditorial(s.id, KEY); const f = await lm.openEdit(W); await f.tick(N[third]); await f.okExpectSaved(); Object.assign(o, await adds(m, s, 'log-person-added')); o.mails = await got(c, ['au', 'se', third], o.since); });
        await sect('edited', async (o) => { await lm.gotoEditorial(s.id, KEY); const f = await lm.openEdit(W); await f.subject().fill(`${W} soon`); await f.okExpectSaved(); Object.assign(o, await adds(m, s, 'log-edited')); });
        const W2 = `${W} soon`;
        await sect('close', async (o) => { o.since = now(); await lm.gotoEditorial(s.id, KEY); await lm.setClosed(W2, true); Object.assign(o, await adds(m, s, 'log-closed')); });
        await sect('reopen', async (o) => { await lm.gotoEditorial(s.id, KEY); await lm.setClosed(W2, false); Object.assign(o, await adds(m, s, 'log-reopened')); });
        await sect('leave', async (o) => { await lm.gotoEditorial(s.id, KEY); const w = await lm.openDiscussion(W2); const q = await w.pressLeave(); await q.ok('leave-query'); Object.assign(o, await adds(m, s, 'log-left')); });
        await sect('strips', async (o) => { Object.assign(o, await adds(m, s, 'log-strips', {strips: true})); o.arrows = seen[s.id].filter((r) => r.arrow).map((r) => [r.arrowIn, r.arrowName, r.arrowLeft].join('/')).filter((x, i, y) => y.indexOf(x) === i); });
        await sect('delete', async (o) => { await lm.gotoEditorial(s.id, KEY); const q = await lm.pressDelete(W2); await q.ok('delete-query'); Object.assign(o, await adds(m, s, 'log-deleted')); o.mailsWholePart = Object.fromEntries(Object.entries(await got(c, ['au', 'se', third, 'mg'], o.since || now(), 1000)).map(([k, v]) => [k, v.length])); });
        await sect('section-editor', async (o) => { const r = await readLog(se, s, 'log-se', {strips: true}); o.same = JSON.stringify(r.rows.map(line).sort()) === JSON.stringify(seen[s.id].map(line).sort()); o.strips = r.strips; o.snap = r.snap; o.lines = r.rows.map(line); });
    });

    // =================================================================================================================
    if (PARTS.includes('people')) await L.part('people', async () => {
        const c = await ctx('p'), N = c.name, s = await sub(c, 'people', {participants: P(c, 'se')}), m = await L.actor(c.u.mg, c.J), se = await L.actor(c.u.se, c.J);
        await adds(m, s, 'log-before');
        const template = async (w) => { const x = (await w.templateOptions()).map((y) => String(y).trim()).filter(Boolean); await w.chooseTemplate(x[0]); return x; };
        await sect('notify-manager', async (o) => { o.since = now(); const p = people(m, c); await p.goto(s.id, {menuKey: KEY}); const w = await p.openNotify(N.au); o.templates = await template(w); await w.typeMessage('Notified by the manager.'); o.filled = (await snap(m, 'notify-filled')).name; await w.send(); Object.assign(o, await adds(m, s, 'log-notified')); o.mails = await got(c, ['au'], o.since); });
        await sect('notify-section-editor', async (o) => { o.since = now(); const p = people(se, c); await p.goto(s.id, {menuKey: KEY}); const w = await p.openNotify(N.au); await template(w); await w.typeMessage('Notified by the section editor.'); await w.send(); Object.assign(o, await adds(m, s, 'log-notified-se')); o.mails = await got(c, ['au'], o.since); });
        const assign = async (a, k, role, how) => { const p = people(a, c); await p.goto(s.id, {menuKey: KEY}); const w = await p.openAssign(); await w.chooseRole(role); await w.search(PEOPLE[k][0]); await w.choosePerson(N[k]); if (how) { await template(w); await w.typeMessage(how); } await w.ok(); };
        await sect('assign-message', async (o) => { o.since = now(); await assign(m, 's2', SEROLE, 'Assigned with a message.'); Object.assign(o, await adds(m, s, 'log-assigned')); o.mails = await got(c, ['s2'], o.since); });
        await sect('assign-silent', async (o) => { o.since = now(); await assign(m, 's3', SEROLE, null); Object.assign(o, await adds(m, s, 'log-assigned-silent')); o.mails = await got(c, ['s3'], o.since); });
        await sect('view', async (o) => { o.view = await view(m, s, /^An email has been sent: (?!A new submission|Thank you)/, 'view-people', 3); });
        await sect('remove', async (o) => { const p = people(m, c); await p.goto(s.id, {menuKey: KEY}); const d = await p.openRemove(N.s3); await d.ok(); Object.assign(o, await adds(m, s, 'log-removed')); });
        if (!isOPS) {
            const k = await sub(c, 'copy', {participants: P(c, 'se'), decisions: ['skipExternalReview']}); await adds(m, k, 'log-copy-before', {key: 'workflow_4'});
            await sect('request-copyedit', async (o) => { o.since = now(); const p = people(se, c); await p.goto(k.id, {menuKey: 'workflow_4'}); const w = await p.openAssign(); await w.chooseRole('Copyeditor'); await w.search('Cody'); await w.choosePerson(N.ce); const x = (await w.templateOptions()).map((y) => String(y).trim()); o.templates = x; await w.chooseTemplate(x.find((y) => /Request Copyedit/.test(y))); await w.ok(); Object.assign(o, await adds(m, k, 'log-copyedit', {key: 'workflow_4'})); o.mails = await got(c, ['ce'], o.since); });
        }
    });

    // =================================================================================================================
    if (PARTS.includes('decide')) await L.part('decide', async () => {
        const c = await ctx('e'), m = await L.actor(c.u.mg, c.J), se = await L.actor(c.u.se, c.J), D = 'Decline Submission';
        await sect('with-everything', async (o) => {
            const s = await sub(c, 'full', {participants: P(c, 'se', 'co')}); await adds(m, s, 'log-full-before');
            o.act = await decide(m, s, D, 'full', {each: async () => { const r = {}; await step(m).getByRole('button', {name: 'Add CC/BCC', exact: true}).click(); await step(m).locator('input[name="cc"]').fill(`${c.u.s2}@mail.test`); await step(m).locator('input[name="bcc"]').fill(`${c.u.s3}@mail.test`); r.subject = await subject(m).inputValue(); r.chips = await attach(m, 'not-an-image.txt'); return r; }});
            Object.assign(o, await adds(m, s, 'log-full')); o.mails = await got(c, ['au', 'co', 's2', 's3'], o.act.since); o.view = await view(m, s, /^An email has been sent: Your submission has been/, 'view-full');
        });
        await sect('long-subject', async (o) => {
            const s = await sub(c, 'long', {participants: P(c, 'se')}); await adds(m, s, 'log-long-before'); const text = `Decision ${'abcdefghi '.repeat(29)}end`; o.length = text.length;
            o.act = await decide(se, s, D, 'long', {each: async () => { await subject(se).fill(text); return {typed: (await subject(se).inputValue()).length}; }});
            Object.assign(o, await adds(m, s, 'log-long')); o.loggedLength = (o.adds.find((x) => /email has been sent/.test(x)) || '').length; const x = await got(c, ['au'], o.act.since); o.mailSubjects = x.au.map((y) => `${y.subject.length}: ${y.subject.slice(-20)}`); o.view = await view(m, s, /^An email has been sent: Decision/, 'view-long', 1);
        });
        await sect('skipped', async (o) => {
            const s = await sub(c, 'skip', {participants: P(c, 'se')}); await adds(m, s, 'log-skip-before');
            o.act = await decide(se, s, D, 'skip', {each: async () => { await a11(se); return {}; }}); Object.assign(o, await adds(m, s, 'log-skip')); o.mails = await got(c, ['au'], o.act.since);
        });
        async function a11(a) { const b = a.page.getByRole('button', {name: 'Skip this email', exact: true}).first(); if (await b.count()) { await b.click(); await sleep(400); } }
    });

    // =================================================================================================================
    if (PARTS.includes('mail')) await L.part('mail', async () => {
        const D = 'Decline Submission', {WorkflowPage} = pages('WorkflowPage');
        await sect('other-contributors', async (o) => {
            const c = await ctx('o'), m = await L.actor(c.u.mg, c.J), s = await sub(c, 'other', {participants: P(c, 'se')});
            o.setting = L.db(`select setting_name, setting_value from ${app.contextTables.settings} where setting_name='notifyAllAuthors' and ${app.contextTables.id}=${c.id}`);
            const w = new WorkflowPage(m.page, c.J, isOPS ? {labels: {publicationGroup: 'Preprint'}} : {}); await openWf(m, s); await w.addContributor({givenName: 'Olga', familyName: 'Other', email: `${c.J}olga@mail.test`, ...(isOMP ? {role: 'Author'} : {})}).catch((e) => { o.contributorError = flat(e.message, 300); });
            await adds(m, s, 'log-other-before'); o.beforeLines = seen[s.id].map(line).slice(0, 3); o.act = await decide(m, s, D, 'other'); Object.assign(o, await adds(m, s, 'log-other')); o.mails = await got(c, ['au', `${c.J}olga@mail.test`], o.act.since); o.view = await view(m, s, /^An email has been sent: Your submission has been/, 'view-other');
        });
        if (!isOPS) await sect('recommendation', async (o) => {
            const c = await ctx('r'), m = await L.actor(c.u.mg, c.J), a = await L.actor(c.u.s3, c.J), s = await sub(c, 'rec', {decisions: isOMP ? ['skipInternalReview'] : ['sendExternalReview'], participants: P(c, 'se', 'rec'), reviewRounds: [{reviewers: [{username: c.u.rA, status: 'completed'}]}]});
            await adds(m, s, 'log-rec-before', {key: roundKey(s)}); o.act = await decide(a, s, 'Recommend Accept', 'rec', {key: roundKey(s)}); Object.assign(o, await adds(m, s, 'log-rec', {key: roundKey(s)})); o.mails = await got(c, ['se', 's3', 'mg'], o.act.since);
        });
        if (isOJS) await sect('fee', async (o) => {
            const c = await ctx('f', {payments: {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'Pay by post.', publicationFee: 100}}), m = await L.actor(c.u.mg, c.J), s = await sub(c, 'fee', {participants: P(c, 'se')});
            await adds(m, s, 'log-fee-before'); o.act = await decide(m, s, 'Accept and Skip Review', 'fee', {each: async () => ({text: flat(await step(m).innerText(), 300)})}); Object.assign(o, await adds(m, s, 'log-fee')); o.mails = await got(c, ['au'], o.act.since);
        });
    });

    // =================================================================================================================
    if (PARTS.includes('publish')) await L.part('publish', async () => {
        const {WorkflowPage} = pages('WorkflowPage');
        const c = await ctx('u', isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {}), m = await L.actor(c.u.mg, c.J), w = new WorkflowPage(m.page, c.J, isOPS ? {labels: {publicationGroup: 'Preprint'}} : {});
        const s = await sub(c, 'pub', {participants: P(c, 'se'), ...(isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {decisions: ['skipExternalReview', 'sendToProduction']}), ...(isOMP ? {publicationFormats: [{name: 'PDF', available: true}]} : {})}).catch(async (e) => { fact('seed-pub-refused', flat(e.message, 300)); return sub(c, 'pub', {participants: P(c, 'se'), ...(isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']})}); });
        const key = 'workflow_5', top = () => m.page.locator('[role="dialog"]:visible').last();
        const publish = async (o, label) => {
            const b = m.page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: /^(Schedule For Publication|Publish|Post)$/}).first(); o.button = flat(await b.innerText(), 40); await b.click(); await sleep(1500); await idle(m.page);
            const pick = m.page.locator('select[name="issueId"]:visible'); if (await pick.count()) { const v = await pick.locator('option').evaluateAll((x) => x.map((y) => y.value).find(Boolean)); await pick.selectOption(v); await top().getByRole('button', {name: 'Save', exact: true}).click(); await sleep(2500); await idle(m.page); }
            o.window = flat(await top().innerText(), 400); o.asked = (await snap(m, `${label}-window`)).name; const wait = m.page.waitForResponse((r) => /\/publish$/.test(new URL(r.url()).pathname), {timeout: T}); await top().getByRole('button', {name: /^(Publish|Post|Schedule For Publication)$/}).last().click(); o.answer = (await wait).status(); await sleep(1500); await idle(m.page);
        };
        await sect('before', async (o) => { Object.assign(o, await adds(m, s, 'log-before', {key})); o.lines = seen[s.id].map(line); });
        await sect('publish', async (o) => { o.since = now(); await openWf(m, s, key); await w.selectPage('Title & Abstract'); await publish(o, 'publish'); Object.assign(o, await adds(m, s, 'log-published', {key})); o.mails = await got(c, ['au', 'se', 'mg'], o.since); });
        await sect('version', async (o) => { o.since = now(); await openWf(m, s, key); await w.selectPage('Title & Abstract'); await w.createNewVersion(); Object.assign(o, await adds(m, s, 'log-version', {key})); o.mails = await got(c, ['au', 'se', 'mg'], o.since); });
        await sect('title', async (o) => { o.since = now(); await openWf(m, s, key); await w.selectPage('Title & Abstract'); await w.chooseVersion(2).catch((e) => { o.choose = flat(e.message, 160); }); await w.saveTitle(`Second ${c.J}`); Object.assign(o, await adds(m, s, 'log-title', {key})); });
        await sect('contributor', async (o) => { await openWf(m, s, key); await w.selectPage('Title & Abstract'); await w.chooseVersion(2).catch((e) => { o.choose = flat(e.message, 160); }); await w.addContributor({givenName: 'Olga', familyName: 'Other', email: `${c.J}olga@mail.test`, ...(isOMP ? {role: 'Author'} : {})}); Object.assign(o, await adds(m, s, 'log-contributor', {key})); });
        // each act of the "Contributors" page on its own: does it write "Submission metadata updated"?
        const {ContributorsPanel} = require(`${LINE}/apps/ojs/playwright/pages/ContributorPages.js`), cp = new ContributorsPanel(m.page);
        const contributors = async () => { await openWf(m, s, key); await w.selectPage('Title & Abstract'); await w.chooseVersion(2).catch(() => {}); await w.selectPage('Contributors'); await cp.row('Olga Other').first().waitFor({timeout: T}); await sleep(800); };
        await sect('contributor-edited', async (o) => { await contributors(); await cp.row('Olga Other').getByRole('button', {name: /^Edit/}).first().click(); await sleep(1500); await idle(m.page); const f = top(); await cp.familyNameInput(f).fill('Othermore'); await f.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(2500); await idle(m.page); o.saved = (await snap(m, 'contributor-edited')).name; Object.assign(o, await adds(m, s, 'log-contributor-edited', {key})); });
        await sect('contributor-primary', async (o) => { await contributors(); await cp.setPrimaryContactButton('Olga Other').click(); await sleep(2500); await idle(m.page); o.saved = (await snap(m, 'contributor-primary')).name; Object.assign(o, await adds(m, s, 'log-contributor-primary', {key})); });
        await sect('contributor-order', async (o) => { await contributors(); await cp.makeFirst('Olga Othermore'); o.saved = (await snap(m, 'contributor-order')).name; Object.assign(o, await adds(m, s, 'log-contributor-order', {key})); });
        await sect('contributor-deleted', async (o) => { await contributors(); await cp.setPrimaryContactButton('Ava Author').click().catch((e) => { o.primary = flat(e.message, 160); }); await sleep(2500); await adds(m, s, 'log-contributor-primary-back', {key}); await contributors(); await cp.row('Olga Other').getByRole('button', {name: /^Delete/}).first().click(); await sleep(800); await cp.deleteDialog().last().getByRole('button', {name: /Delete/}).last().click(); await sleep(2500); await idle(m.page); o.saved = (await snap(m, 'contributor-deleted')).name; Object.assign(o, await adds(m, s, 'log-contributor-deleted', {key})); });
        await sect('publish-again', async (o) => { o.since = now(); await openWf(m, s, key); await w.selectPage('Title & Abstract'); await w.chooseVersion(2).catch((e) => { o.choose = flat(e.message, 160); }); await publish(o, 'publish-again'); Object.assign(o, await adds(m, s, 'log-published-again', {key, strips: true})); o.mails = await got(c, ['au', 'se', 'mg'], o.since); });
    });

    // =================================================================================================================
    if (PARTS.includes('wizard')) await L.part('wizard', async () => {
        const draft = {submitted: false, ...(isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: MAIN}]})};
        const Wz = isOJS ? own('SubmissionWizardPage') : own('SubmissionWizardPages');
        const open = async (a, c, s) => { await a.page.goto(`/index.php/${c.J}/en/submission?id=${s.id}`); await idle(a.page); await sleep(800); };
        const save = (a, c) => (isOJS ? new Wz.SubmissionWizardPage(a.page, c.J).saveForLater() : Wz.saveForLater(a.page));
        const submit = async (a, c, s) => {
            if (!isOJS) return Wz.completeAndSubmitDraft(a.page, ...(isOMP ? [null] : []));
            const w = new Wz.SubmissionWizardPage(a.page, c.J); await w.expectStep('Details'); for (const x of ['Upload Files', 'Contributors', 'For the Editors']) await w.continueTo(x); await w.continueToReview(s.id); await w.submitAndConfirm();
        };
        for (const [k, assigned] of [['assigned', true], ['unassigned', false]]) await sect(k, async (o) => {
            const c = await ctx(assigned ? 'w' : 'x', isOMP ? {series: [{path: 'main', title: 'Main'}]} : {}, assigned ? {se: isOMP ? {series: ['main']} : {sections: [isOPS ? 'PRE' : 'ART']}} : {}), s = await sub(c, k, {...draft, ...(isOMP ? {series: 'main'} : {})}), a = await L.actor(c.u.au, c.J), m = await L.actor(c.u.mg, c.J);
            o.since = now(); await open(a, c, s); await save(a, c); o.savedForLater = (await snap(a, `${k}-saved`)).name; o.laterMails = await got(c, ['au'], o.since);
            const from = now(); await open(a, c, s); await submit(a, c, s); o.done = (await snap(a, `${k}-submitted`)).name; const r = await readLog(m, s, `log-${k}`, {strips: true}); o.lines = r.rows.map(line); o.strips = r.strips; o.snap = r.snap; o.mails = await got(c, ['au', 'se', 'mg'], from); o.view = await view(m, s, /^An email has been sent/, `view-${k}`, 2);
        });
    });

    // =================================================================================================================
    if (PARTS.includes('quiet')) await L.part('quiet', async () => {
        const c = await ctx('q'), m = await L.actor(c.u.mg, c.J), s = await sub(c, 'quiet', {participants: P(c, 'se'), ...(isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: MAIN}]})}), {ActivityLogWindow} = pages('ActivityLogPages');
        await sect('before', async (o) => { Object.assign(o, await adds(m, s, 'log-before')); });
        await sect('opened-again', async (o) => { Object.assign(o, await adds(m, s, 'log-again')); });
        await sect('download-and-view', async (o) => {
            await openLog(m, s); const r = (await readRows(m)).find((x) => x.arrow && /uploaded/.test(x.event)); if (r) { const x = await strip(m, r.i); const d = m.page.waitForEvent('download', {timeout: 20000}); await x.under.getByText('Download').first().click(); o.download = (await d).suggestedFilename(); await sleep(2500); }
            o.view = (await view(m, s, /^An email has been sent/, 'view-quiet', 1)).length; Object.assign(o, await adds(m, s, 'log-after-actions'));
        });
        await sect('note', async (o) => {
            const {WorkflowPage} = pages('WorkflowPage'), w = new ActivityLogWindow(m.page, new WorkflowPage(m.page, c.J, isOPS ? {labels: {publicationGroup: 'Preprint'}} : {})); await openWf(m, s); await w.open(); await w.selectTab('Notes'); await w.addNote('A short remark.'); await sleep(600); Object.assign(o, await adds(m, s, 'log-note'));
            await openWf(m, s); await w.open(); await w.selectTab('Notes'); await w.pressDelete(w.note('A short remark.')); await w.confirmDelete(); o.afterDelete = await adds(m, s, 'log-note-deleted');
        });
    });

    // =================================================================================================================
    if (PARTS.includes('review') && !isOPS) await L.part('review', async () => {
        const c = await ctx('v'), N = c.name, s = await sub(c, 'rev', {decisions: L.SEND, participants: P(c, 'se', 'ed'), reviewRounds: [{files: [{file: MAIN}], reviewers: [{username: c.u.rC, status: 'completed'}]}]});
        const key = roundKey(s), m = await L.actor(c.u.mg, c.J), e = await L.actor(c.u.ed, c.J), se = await L.actor(c.u.se, c.J), P1 = require(`${LINE}/apps/ojs/playwright/pages/ReviewStagePages.js`);
        const log = (label, opt) => adds(m, s, label, {key, ...opt});
        await sect('before', async (o) => { Object.assign(o, await log('log-before')); o.lines = seen[s.id].map(line); });
        for (const [k, a] of [['rA', e], ['rB', se], ['rD', e]]) await sect(`request-${k}`, async (o) => { o.by = a.username; await L.openWf(a, s); await L.openAdd(a); await L.pick(a, N[k]); const r = await L.submit(a, `request-${k}`); o.answer = r.answer.status; o.windowOpen = r.windowOpen; Object.assign(o, await log(`log-request-${k}`)); });
        await sect('dates', async (o) => {
            await L.openWf(e, s); await L.item(e, N.rA, 'Edit'); const f = e.page.locator('form#editReviewForm'); await f.waitFor({timeout: T}); await idle(e.page); await sleep(1200); const day = (n) => new Date(Date.now() + n * 864e5); await P1.pickDate(e.page, f, 'responseDueDate', day(-3)); o.filled = (await snap(e, 'dates')).name; await f.getByRole('button', {name: 'OK', exact: true}).click(); await f.waitFor({state: 'hidden', timeout: T}); await idle(e.page); Object.assign(o, await log('log-dates'));
        });
        await sect('reminder', async (o) => { await L.openWf(e, s); await L.show(e, N.rA, 'Send Reminder'); o.filled = (await snap(e, 'reminder')).name; const f = L.F(e, 'Send Reminder'); await f.getByRole('button', {name: 'Send Reminder', exact: true}).click(); await f.waitFor({state: 'hidden', timeout: T}); await idle(e.page); Object.assign(o, await log('log-reminder')); });
        await sect('email-reviewer', async (o) => { await L.openWf(se, s); await L.show(se, N.rA, 'Email Reviewer'); const f = L.F(se, 'Email Reviewer'); await f.locator('input[name="subject"]').fill('A question for the reviewer'); await L.write(se, 'Email Reviewer', 'How is it going?'); const r = await L.send(se, 'Email Reviewer', 'email-reviewer'); o.sent = {answer: r.answer, errors: r.errors, notices: r.notices}; Object.assign(o, await log('log-email-reviewer')); });
        const act = async (o, a, k, entry) => { await L.openWf(a, s); o.menu = await L.menu(a, N.rD); await L.openWf(a, s); await L.show(a, N.rD, entry); const r = await L.send(a, entry, k); o.sent = {entry, answer: r.answer}; Object.assign(o, await log(`log-${k}`)); };
        await sect('unassign', async (o) => { await act(o, e, 'unassign', 'Unassign Reviewer'); }); // the request unanswered
        await sect('log-response', async (o) => { // asked again, the answer recorded by the Journal Manager, then "Cancel Reviewer" and "Reinstate Reviewer"
            await L.openWf(e, s); await L.openAdd(e); await L.pick(e, N.rD); await L.submit(e, 'request-again'); await log('log-request-again'); await L.openWf(m, s); await L.item(m, N.rD, 'Log Response'); const f = m.page.getByRole('dialog').filter({hasText: 'Log Response for'}).last(); await f.getByRole('radio', {name: /accepted/}).check(); o.filled = (await snap(m, 'log-response')).name; await f.getByRole('button', {name: 'Log Response', exact: true}).click(); await sleep(2500); await idle(m.page); Object.assign(o, await log('log-log-response'));
        });
        await sect('cancel', async (o) => { await act(o, e, 'cancel', 'Cancel Reviewer'); });
        await sect('reinstate', async (o) => { await act(o, e, 'reinstate', 'Reinstate Reviewer'); });
        await sect('review', async (o) => { o.since = now(); o.review = await L.review(c, 'rA', s, {author: 'For the author.', rec: 'Revisions Required'}); Object.assign(o, await log('log-review')); o.mails = await got(c, ['ed', 'se', 'mg'], o.since); });
        await sect('decline', async (o) => { const a = await L.wizard(c, 'rB', s); await a.w.decline(); Object.assign(o, await log('log-decline')); });
        await sect('confirm-changed', async (o) => { await L.openWf(e, s); await L.open(e, N.rA, 'read'); o.window = L.slim(await L.read(e)); if (isOJS) await L.pickRec(e, 'Accept Submission'); await L.pickStar(e, 4); o.filled = L.slim(await L.read(e)); o.confirm = await L.confirm(e, 'confirm-changed'); Object.assign(o, await log('log-confirm-changed')); });
        await sect('confirm-unchanged', async (o) => { await L.openWf(e, s); await L.open(e, N.rC, 'read'); o.confirm = await L.confirm(e, 'confirm-unchanged'); Object.assign(o, await log('log-confirm-unchanged')); });
        await sect('thank', async (o) => { await L.openWf(e, s); const r = await L.thank(e, N.rA, 'thank'); o.row = r.row; Object.assign(o, await log('log-thank')); });
        await sect('revert', async (o) => { await L.openWf(e, s); const r = await L.revert(e, N.rC, 'revert'); o.posts = r.posts; o.row = r.row; Object.assign(o, await log('log-revert')); await L.openWf(e, s); await L.open(e, N.rC, 'read'); await L.confirm(e, 'confirm-again'); o.confirmedAgain = await log('log-confirm-again'); });
        await sect('request-revisions', async (o) => { o.act = await decide(e, s, 'Request Revisions', 'revisions', {key, radio: 0}); Object.assign(o, await log('log-revisions')); o.mails = await got(c, ['au', 'rA', 'rC'], o.act.since); });
        await sect('revision', async (o) => {
            const a = await L.actor(c.u.au, c.J); o.since = now(); await a.page.goto(`/index.php/${c.J}/en/dashboard/mySubmissions?workflowSubmissionId=${s.id}&workflowMenuKey=${key}`); await header(a).waitFor({timeout: T}); await idle(a.page); await sleep(1200); o.author = (await snap(a, 'author-view')).name;
            await a.page.getByRole('button', {name: /^Upload( File| revisions)?$/i}).first().click(); const w = a.page.getByRole('dialog').filter({has: a.page.locator('.pkp_controller_fileUpload, div[id^="fileUploadWizard"]')}).last(); await w.locator('input[type="file"]').first().waitFor({state: 'attached', timeout: T}); await idle(a.page); const g = w.locator('select[id^="genreId"]'); if (await g.count() && await g.isEnabled()) await g.selectOption({index: 1});
            await w.locator('input[type="file"]').first().setInputFiles(fx('notes.md')); for (const b of ['Continue', 'Continue', 'Complete']) { await w.getByRole('button', {name: b, exact: true}).waitFor({timeout: T}); await sleep(1200); await w.getByRole('button', {name: b, exact: true}).click(); await sleep(1200); await idle(a.page); }
            Object.assign(o, await log('log-revision', {strips: true})); o.mails = await got(c, ['ed', 'se'], o.since);
        });
        await sect('senders', async (o) => { await openLog(m, s, key); const all = (await readRows(m)).filter((r) => /^An email/.test(r.event)); o.users = all.map(line); o.complete = await view(m, s, /^An email has been sent: Review complete/, 'view-complete', 2); o.request = await view(m, s, /^An email has been sent: (Invitation|Manuscript)/, 'view-request', 1); });
        await sect('section-editor', async (o) => { const r = await readLog(se, s, 'log-se', {key}); o.same = JSON.stringify(r.rows.map(line).sort()) === JSON.stringify(seen[s.id].map(line).sort()); o.lines = r.rows.map(line); o.snap = r.snap; });
    });

    // =================================================================================================================
    if (PARTS.includes('logged') && !isOPS) await L.part('logged', async () => {
        const c = await ctx('g'), s = await sub(c, 'logged', {decisions: L.SEND, participants: P(c, 'se', 'ed'), reviewRounds: [{reviewers: [{username: c.u.rA, status: 'invited'}, {username: c.u.rB, status: 'invited'}, {username: c.u.rC, status: 'invited'}]}]}), key = roundKey(s), m = await L.actor(c.u.mg, c.J);
        await adds(m, s, 'log-before', {key});
        for (const [k, answer] of [['rA', /accepted/], ['rB', /declined/]]) await sect(k === 'rA' ? 'accepted' : 'declined', async (o) => {
            o.since = now(); await L.openWf(m, s); await L.item(m, c.name[k], 'Log Response'); const f = m.page.getByRole('dialog').filter({hasText: 'Log Response for'}).last(); await f.getByRole('radio', {name: answer}).check(); o.filled = (await snap(m, `${k}-filled`)).name; await f.getByRole('button', {name: 'Log Response', exact: true}).click(); await sleep(2500); await idle(m.page);
            Object.assign(o, await adds(m, s, `log-${k}`, {key})); o.mails = await got(c, ['se', 'ed', k], o.since); o.view = await view(m, s, k === 'rA' ? /^An email has been sent: Review accepted/ : /^An email has been sent: Unable/, `view-${k}`, 1);
        });
        await sect('control', async (o) => { o.since = now(); const a = await L.wizard(c, 'rC', s); await a.w.accept(); Object.assign(o, await adds(m, s, 'log-rC', {key})); o.mails = await got(c, ['se'], o.since); }); // the Reviewer's own answer
    });

    // =================================================================================================================
    if (PARTS.includes('auto') && !isOPS) await L.part('auto', async () => {
        const c = await ctx('a', {review: {numWeeksPerResponse: 1, numWeeksPerReview: 1, numDaysBeforeReviewResponseReminderDue: 14, numDaysBeforeReviewSubmitReminderDue: 14}}), s = await sub(c, 'auto', {decisions: L.SEND, participants: P(c, 'se'), reviewRounds: [{reviewers: [{username: c.u.rA, status: 'invited'}, {username: c.u.rB, status: 'accepted'}, {username: c.u.rC, status: 'completed'}]}]}), m = await L.actor(c.u.mg, c.J), key = roundKey(s);
        await adds(m, s, 'log-before', {key});
        await sect('reminded', async (o) => { o.since = now(); const r = await app.api.runTask({task: 'reviewReminder', context: c.J}); o.task = r.reminded; Object.assign(o, await adds(m, s, 'log-reminded', {key, strips: true})); o.mails = await got(c, ['rA', 'rB', 'rC'], o.since); o.view = await view(m, s, /^An email has been sent: (Will you|A reminder|.*(reminder|overdue|respond))/, 'view-auto', 2); });
        await sect('second-run', async (o) => { await app.api.runTask({task: 'reviewReminder', context: c.J}); Object.assign(o, await adds(m, s, 'log-second', {key})); });
    });

    // =================================================================================================================
    if (PARTS.includes('down')) {
        L.state.part = 'down'; const c = await ctx('m'), S = {};
        for (const w of ['down', 'up']) { S[w] = {dec: await sub(c, `dec${w}`, {participants: P(c, 'se')}), disc: await sub(c, `disc${w}`, {participants: P(c, 'se')})}; if (!isOPS) S[w].rev = await sub(c, `rev${w}`, {decisions: L.SEND, participants: P(c, 'se'), reviewRounds: [{reviewers: [{username: c.u.rA, status: 'invited'}]}]}); }
        const run = async (X, bag, w) => {
            await X.part(`down-${w}`, async () => {
                L.state.part = `down-${w}`;
                const m = await X.actor(c.u.mg, c.J), a = await X.actor(c.u.se, c.J), Z = S[w];
                await X.sect('decision', async (o) => { await adds(m, Z.dec, 'log-dec-before'); o.act = await decide(a, Z.dec, 'Decline Submission', 'dec'); Object.assign(o, await adds(m, Z.dec, 'log-dec')); o.mails = await got(c, ['au'], o.act.since); o.view = await view(m, Z.dec, /^An email has been sent: Your submission has been/, 'view-dec', 1); });
                await X.sect('discussion', async (o) => { await adds(m, Z.disc, 'log-disc-before'); const d = list(a, c); o.since = now(); const t0 = Date.now(); await d.gotoEditorial(Z.disc.id, KEY); const f = await d.openAdd(); await f.subject().fill('Mail test'); await letter(f, 'Does this leave?'); await f.tick(c.name.au); await f.okExpectSaved(); const x = await snap(a, 'disc-saved'); o.notices = x.notices; o.asked = a.since(t0).dialogs; o.bad = a.since(t0).net.filter((y) => y.s >= 400); Object.assign(o, await adds(m, Z.disc, 'log-disc')); o.mails = await got(c, ['au'], o.since); o.view = await view(m, Z.disc, /^An email has been sent: Mail test/, 'view-disc', 1); });
                await X.sect('notify', async (o) => { o.since = now(); const t0 = Date.now(), p = people(a, c); await p.goto(Z.disc.id, {menuKey: KEY}); const q = await p.openNotify(c.name.au); const x = (await q.templateOptions()).map((y) => String(y).trim()).filter(Boolean); await q.chooseTemplate(x[0]); await q.typeMessage('Does this leave too?'); await q.send(); o.notices = (await snap(a, 'notify-sent')).notices; o.asked = a.since(t0).dialogs; Object.assign(o, await adds(m, Z.disc, 'log-notify')); o.mails = await got(c, ['au'], o.since); });
                if (Z.rev) {
                    const key = roundKey(Z.rev);
                    await X.sect('request', async (o) => { await adds(m, Z.rev, 'log-rev-before', {key}); o.since = now(); await X.openWf(a, Z.rev); await X.openAdd(a); await X.pick(a, c.name.rC); const r = await X.submit(a, 'request'); Object.assign(o, {answer: r.answer, notices: r.notices, dialogs: r.dialogs, windowOpen: r.windowOpen, bad: r.bad}); Object.assign(o, await adds(m, Z.rev, 'log-request', {key})); o.mails = await got(c, ['rC'], o.since); o.view = await view(m, Z.rev, /^An email has been sent: (Invitation|Manuscript)/, 'view-request', 1); });
                    await X.sect('answer', async (o) => { o.since = now(); const t0 = Date.now(), r = await X.wizard(c, 'rA', Z.rev); await r.w.accept(); const x = await snap(r, 'accepted'); o.notices = x.notices; o.asked = r.since(t0).dialogs; Object.assign(o, await adds(m, Z.rev, 'log-answer', {key})); o.mails = await got(c, ['se'], o.since); o.view = await view(m, Z.rev, /^An email has been sent: Review accepted/, 'view-answer', 1); });
                }
                if (bag.logFile) await X.sect('server-log', async (o) => { o.lines = require('fs').readFileSync(bag.logFile, 'utf8').split('\n').filter((l) => /smtp|transport|connection could not/i.test(l)).slice(-4).map((l) => flat(l, 260)); });
            });
        };
        const o = await ownServer(app, {config: [['email', 'smtp_server', '127.0.0.1'], ['email', 'smtp_port', '1']]});
        try { await run(makeK6(o.app), {logFile: o.logFile}, 'down'); } finally { await o.close(); }
        await run(L, {}, 'up');
    }
});
