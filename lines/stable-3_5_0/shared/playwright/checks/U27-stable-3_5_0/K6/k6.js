// U27 "Reviewer assignment & management" on stable-3_5_0: claim check chunk K6 ("Unassign Reviewer", "Cancel Reviewer",
// "Reinstate Reviewer", "Email Reviewer", "Editorial Notes", "Login As"; a preprint server's lack of it all). Spec:
// lines/stable-3_5_0/docs/specs/U27-reviewer-assignment-and-management.md: Purpose (OPS); Actors rows "Editorial Notes" and
// "Login As"; Fields "Unassign/Cancel window", "Reinstate Reviewer window", "Closing the … windows", "Email Reviewer
// window", "Editorial Notes window"; Rules 17, 18, 22; Side effects "Unassigning/cancelling", "Reinstating"; Cross-feature;
// register A4, A13, A43 and the retired A20, A26, A38, OMP3, OPS1; notes v6, v25.
//
// Run (the 3.5 fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U27-stable-3_5_0):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U27-stable-3_5_0 PROBE_AGENT=ccK6 PROBE_RUN=s1 PART=remove,ways \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U27-stable-3_5_0/K6/k6.js
// PROBE_RUN names the run (s1, then s2). PART picks the parts (default: all of the app's); every part seeds its own scratch
// context (tag prefix u27vk6), so any can run alone. OJS and OMP run all but `ops`; OPS runs `ops` alone.
// No assertions: the script records, the reader judges: <part>-facts-<run>-<app>.json (one key per leg; a step that
// stopped has FAILED) and the snapshots each fact names. Helpers: ./lib.js, ../K5/lib.js, ../K4/lib.js, ../K3/lib.js,
// ../K2/lib.js and the version's page objects.
//
//   remove   Rules 17, 18, v6: each window on a request unanswered, accepted, confirmed with no review, overdue, submitted,
//            thanked; sent and skipped; the row, the notices, the mails, the log, the reviewer's tasks, list and page
//   roles    Rules 17, 18: the three windows by every permission level
//   ways     A43: every way out of the three windows after a change to the message, to the box, to both; the message sent
//            rewritten and emptied
//   email    Fields "Email Reviewer window", A13: both boxes empty, each alone, both filled; ways out; by every level
//   notes    Rule 22, A4: a note written, read and overwritten across submissions and editors; the reviewer's side
//   loginas  Actors "Login As": the entry by level and by reviewer; the question; there and back
//   discuss  v25, A38: a reviewer of a discussion unassigned, cancelled, cancelled on one of two rounds, reinstated
//   int      {OMP} the windows on the Internal Review stage
//   ops      {OPS} Purpose 28-34: the workflow by level, its stages, Users & Roles, the workflow settings, "Manage Emails"
'use strict';
const kit = require('../../../probe');
const makeLib = require('./lib');

const PARTS = (process.env.PART || 'remove,roles,ways,email,notes,loginas,discuss,int,ops').split(',');
const on = (p) => PARTS.includes(p);

kit.forEachApp(async (app) => {
    const K = makeLib(app); const isOPS = app.name === 'ops';
    const {isOMP, T, sect, actor, submission, openWf, snap, row, menu, both, open, confirm, upload, thank, history, log4, sleep, flat, idle, RR, dates, sees, tasks, mails, brief, mail, look6, show, see, send, write, box, out, off, letterNow, F, W, isUp, discussion, readDiscussion} = K;
    const isOJS = app.name === 'ojs'; const part = K.part5; const REV = ['externalReviewer']; const rev = (g, roles = REV, more) => [g, 'Reader', roles, more];
    const STAFF = {mg: ['Mara', 'Manager', ['manager']], ed: ['Edda', 'Editor', ['editor']], se: ['Sela', 'Section', ['sectionEditor']], ...(isOJS ? {ge: ['Gus', 'Guest', ['guestEditor']]} : {}), fc: ['Fern', 'Funding', ['funding']], au: ['Ada', 'Author', ['author']]};
    const TEAM = (c) => [{username: c.u.ed, role: 'editor'}, {username: c.u.se, role: 'sectionEditor'}, ...(isOJS ? [{username: c.u.ge, role: 'guestEditor'}] : []), {username: c.u.fc, role: 'funding'}];
    const LEVELS = ['mg', 'admin', 'ed', 'se', ...(isOJS ? ['ge'] : []), 'fc'];
    const people = (c, l) => l.map(([k, status = 'invited', more = {}]) => ({username: c.u[k], status, ...more}));
    const G = ['Ada', 'Ben', 'Cleo', 'Dan', 'Eva', 'Finn', 'Gil', 'Hana', 'Ira', 'Jon', 'Kim', 'Lea', 'Max', 'Nia', 'Oda'].map((x) => `${x}la`);
    const names = (n) => Object.fromEntries(G.slice(0, n).map((g, i) => [`r${String.fromCharCode(65 + i)}`, rev(g)]));
    const got = async (c, k, since, wait = 6000) => (await mails(mail(c.u[k]), since, {wait})).map((m) => ({subject: m.subject, from: m.from, replyTo: m.replyTo, text: flat(m.text, 700), raw: /\{\$/.test(m.text + m.subject)}));
    const past = (s, uname, col) => K.db(`update review_assignments set ${col} = now() - interval '3 days' where submission_id=${s.id} and reviewer_id=(select user_id from users where username='${uname}')`); // the date gone by, as time passing leaves it

    if (isOPS) { if (on('ops')) await part('ops', ops); return; }

    // ========================================================================================= remove
    if (on('remove')) await part('remove', async () => {
        const c = await K.context6('r', {...STAFF, ...names(10)}); const N = c.name;
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, [['rA'], ['rB'], ['rC', 'accepted'], ['rD', 'accepted'], ['rE'], ['rF', 'completed'], ['rG', 'completed'], ['rH', 'accepted'], ['rI'], ['rJ', 'declined']])})]});
        past(s, c.u.rH, 'date_due'); past(s, c.u.rI, 'date_response_due'); const a = await actor(c.u.ed, c.J);
        await sect('unassign', async (o) => { o.tasksBefore = await tasks(c, 'rA', 'tasks-rA-before'); o.seesBefore = await sees(c, 'rA', s, 'rA-before'); await openWf(a, s); o.before = await row(a, N.rA); o.menu = await menu(a, N.rA); o.window = await look6(a, N.rA, 'Unassign Reviewer', 'unassign-window'); o.sent = await send(a, 'Unassign Reviewer', 'unassign-sent', {name: N.rA}); await both(a, s, N.rA, o); o.left = K.db(`select count(*) from review_assignments where submission_id=${s.id} and reviewer_id=(select user_id from users where username='${c.u.rA}')`); o.mails = await got(c, 'rA', o.sent.since); o.tasksAfter = await tasks(c, 'rA', 'tasks-rA-after'); o.seesAfter = await sees(c, 'rA', s, 'rA-after'); });
        await sect('unassign-skipped', async (o) => { await openWf(a, s); await show(a, N.rB, 'Unassign Reviewer'); await box(a, 'Unassign Reviewer').check(); o.sent = await send(a, 'Unassign Reviewer', 'unassign-skipped', {name: N.rB}); await both(a, s, N.rB, o); o.mails = await got(c, 'rB', o.sent.since); });
        await sect('unassign-overdue', async (o) => { await openWf(a, s); o.before = await row(a, N.rI); o.menu = await menu(a, N.rI); await show(a, N.rI, 'Unassign Reviewer'); o.sent = await send(a, 'Unassign Reviewer', 'unassign-overdue', {name: N.rI}); await both(a, s, N.rI, o); });
        await sect('cancel', async (o) => { o.tasksBefore = await tasks(c, 'rC', 'tasks-rC-before'); await openWf(a, s); o.before = await row(a, N.rC); o.menu = await menu(a, N.rC); o.window = await look6(a, N.rC, 'Cancel Reviewer', 'cancel-window'); o.sent = await send(a, 'Cancel Reviewer', 'cancel-sent', {name: N.rC}); await both(a, s, N.rC, o); o.menuAfter = await menu(a, N.rC); o.mails = await got(c, 'rC', o.sent.since); o.tasksAfter = await tasks(c, 'rC', 'tasks-rC-after'); o.seesAfter = await sees(c, 'rC', s, 'rC-after'); o.history = await history(a, N.rC, 'history-rC-cancelled'); });
        await sect('reinstate', async (o) => { await openWf(a, s); o.window = await look6(a, N.rC, 'Reinstate Reviewer', 'reinstate-window'); o.sent = await send(a, 'Reinstate Reviewer', 'reinstate-sent', {name: N.rC}); await both(a, s, N.rC, o); o.menu = await menu(a, N.rC); o.mails = await got(c, 'rC', o.sent.since); o.tasks = await tasks(c, 'rC', 'tasks-rC-reinstated'); o.sees = await sees(c, 'rC', s, 'rC-reinstated'); o.history = await history(a, N.rC, 'history-rC-reinstated'); });
        await sect('letter-link', async (o) => { // the link in the reinstate email, opened by the reviewer
            const m = (await mails(mail(c.u.rC), new Date(Date.now() - 3600000), {wait: 3000})).find((x) => /Can you still review/.test(x.subject)); o.href = m && ((m.html.match(/href="([^"]*reviewer[^"]*)"/) || [])[1] || '').replace(/&amp;/g, '&'); const x = await actor(c.u.rC, c.J); await x.page.goto(o.href); await idle(x.page); await sleep(1200); const y = await snap(x, 'reinstate-letter-link'); o.url = x.page.url().replace(/^https?:\/\/[^/]+/, ''); o.page = flat(y.s.text && y.s.text.main, 200); await x.close();
        });
        await sect('other-windows', async (o) => { // A20: the message box of the other two windows of this form
            await openWf(a, s); for (const [k, e, l] of [['rH', 'Send Reminder', 'reminder'], ['rJ', 'Resend Review Request', 'resend']]) { await openWf(a, s); const w = await look6(a, N[k], e, `${l}-window`); o[e] = {editor: w.editor, toolbar: (w.toolbar || []).length, letter: flat(w.letter, 80), choosers: w.choosers}; await off(a, e); } o.minified = await a.page.evaluate(() => [...document.scripts].filter((x) => /pkp\.min\.js/.test(x.src)).length);
        });
        await sect('cancel-skipped', async (o) => { await openWf(a, s); await show(a, N.rD, 'Cancel Reviewer'); await box(a, 'Cancel Reviewer').check(); o.sent = await send(a, 'Cancel Reviewer', 'cancel-skipped', {name: N.rD}); await both(a, s, N.rD, o); o.mails = await got(c, 'rD', o.sent.since); });
        await sect('reinstate-skipped', async (o) => { await openWf(a, s); await show(a, N.rD, 'Reinstate Reviewer'); await box(a, 'Reinstate Reviewer').check(); o.sent = await send(a, 'Reinstate Reviewer', 'reinstate-skipped', {name: N.rD}); await both(a, s, N.rD, o); o.mails = await got(c, 'rD', o.sent.since); });
        await sect('confirmed-no-review', async (o) => { await openWf(a, s); await open(a, N.rE, 'menu'); if (isOMP) await upload(a, 'sent-by-email.txt'); o.confirm = await confirm(a, 'confirm-rE'); await openWf(a, s); o.before = await row(a, N.rE); o.menu = await menu(a, N.rE); });
        for (const [k, l] of [['rE', 'confirmed'], ['rH', 'overdue'], ['rF', 'submitted']]) await sect(`round-${l}`, async (o) => { await openWf(a, s); o.before = await row(a, N[k]); await show(a, N[k], 'Cancel Reviewer'); o.cancel = await send(a, 'Cancel Reviewer', `cancel-${l}`, {name: N[k]}); await both(a, s, N[k], o); o.reviewer = await sees(c, k, s, `${l}-cancelled`); if (o.reviewer.list['completed'].length) { const x = await actor(c.u[k], c.J); await x.page.goto(`/index.php/${c.J}/dashboard/reviewAssignments?currentViewId=reviewer-assignments-completed`); await idle(x.page); await sleep(900); const v = x.page.locator('main table tbody tr').filter({hasText: s.title}).first(); o.listSnap = (await snap(x, `${l}-cancelled-list`)).name; await v.getByRole('button', {name: /View/}).or(v.getByRole('link', {name: /View/})).first().click(); await sleep(3000); await idle(x.page); const y = await snap(x, `${l}-cancelled-view`); o.viewPressed = {url: x.page.url().replace(/^https?:\/\/[^/]+/, ''), page: flat(y.s.text && y.s.text.main, 260), dialog: flat(y.s.text && y.s.text.dialog, 260), snap: y.name}; await x.close(); } await openWf(a, s); await show(a, N[k], 'Reinstate Reviewer'); o.reinstate = await send(a, 'Reinstate Reviewer', `reinstate-${l}`, {name: N[k]}); await openWf(a, s); o.after = await row(a, N[k]); });
        await sect('round-thanked', async (o) => { await openWf(a, s); await open(a, N.rG, 'read'); await confirm(a, 'confirm-rG'); await openWf(a, s); await thank(a, N.rG, 'thank-rG', {skip: true}); o.before = await row(a, N.rG); await openWf(a, s); await show(a, N.rG, 'Cancel Reviewer'); o.cancel = await send(a, 'Cancel Reviewer', 'cancel-thanked', {name: N.rG}); await both(a, s, N.rG, o); await show(a, N.rG, 'Reinstate Reviewer'); o.reinstate = await send(a, 'Reinstate Reviewer', 'reinstate-thanked', {name: N.rG}); await openWf(a, s); o.after = await row(a, N.rG); });
        await sect('log', async (o) => Object.assign(o, await log4(a, s, 'remove-log')));
        await sect('stored', async (o) => { o.rC = dates(s, c.u.rC); o.rF = dates(s, c.u.rF); });
        await a.close();
    });

    // ========================================================================================= roles
    if (on('roles')) await part('roles', async () => {
        const c = await K.context6('o', {...STAFF, ...names(12)}); const N = c.name;
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, LEVELS.flatMap((_, i) => [[`r${String.fromCharCode(65 + 2 * i)}`], [`r${String.fromCharCode(66 + 2 * i)}`, 'accepted']]))})]});
        for (const [i, k] of LEVELS.entries()) await sect(`by-${k}`, async (o) => {
            const x = `r${String.fromCharCode(65 + 2 * i)}`, y = `r${String.fromCharCode(66 + 2 * i)}`; const a = await actor(c.u[k], c.J); await openWf(a, s);
            const slim = (w) => ({title: w.title, lines: w.lines, controls: w.controls, letter: flat(w.letter, 160), choosers: w.choosers});
            o.unassign = slim(await look6(a, N[x], 'Unassign Reviewer', `${k}-unassign`)); o.unassigned = await send(a, 'Unassign Reviewer', `${k}-unassigned`, {name: N[x]}); o.unassignMail = await got(c, x, o.unassigned.since);
            await openWf(a, s); o.cancel = slim(await look6(a, N[y], 'Cancel Reviewer', `${k}-cancel`)); o.cancelled = await send(a, 'Cancel Reviewer', `${k}-cancelled`, {name: N[y]}); await both(a, s, N[y], o); o.menu = await menu(a, N[y]);
            o.reinstate = slim(await look6(a, N[y], 'Reinstate Reviewer', `${k}-reinstate`)); o.reinstated = await send(a, 'Reinstate Reviewer', `${k}-reinstated`, {name: N[y]}); await openWf(a, s); o.after = await row(a, N[y]); await a.close();
        });
    });

    // ========================================================================================= ways
    if (on('ways')) await part('ways', async () => {
        const c = await K.context6('w', {...STAFF, ...names(9)}); const N = c.name;
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, [['rA'], ['rB', 'accepted'], ['rC', 'accepted'], ['rD'], ['rE', 'accepted'], ['rF', 'accepted'], ['rG'], ['rH', 'accepted'], ['rI', 'accepted']])})]});
        const a = await actor(c.u.ed, c.J); const X = 'Rewritten line. ';
        await sect('make-cancelled', async (o) => { for (const k of ['rC', 'rF', 'rI']) { await openWf(a, s); await show(a, N[k], 'Cancel Reviewer'); await box(a, 'Cancel Reviewer').check(); o[k] = (await send(a, 'Cancel Reviewer', `made-${k}`, {name: N[k]})).row; } });
        for (const [k, entry, l] of [['rA', 'Unassign Reviewer', 'unassign'], ['rB', 'Cancel Reviewer', 'cancel'], ['rC', 'Reinstate Reviewer', 'reinstate']]) {
            const heading = () => W(a, entry).getByRole('heading').first().click();
            const go = async (o, key, change, how, answer) => { await openWf(a, s); await show(a, N[k], entry); await change(); if (key === 'message-close') await snap(a, `${l}-rewritten`); o[key] = await out(a, entry, how, answer); await off(a, entry); };
            await sect(`${l}-out`, async (o) => {
                await go(o, 'untouched-close', async () => {}, 'close', 'dismiss');
                await go(o, 'message-close', async () => write(a, entry, X), 'close', 'dismiss');
                await show(a, N[k], entry); o.again = await letterNow(a, entry); await off(a, entry);
                await go(o, 'message-left-close', async () => { await write(a, entry, X); await heading(); await sleep(400); }, 'close', 'dismiss');
                await go(o, 'message-left-escape', async () => { await write(a, entry, X); await heading(); await sleep(400); }, 'escape', 'dismiss');
                await go(o, 'message-escape', async () => write(a, entry, X), 'escape', 'dismiss');
                await go(o, 'message-cancel', async () => write(a, entry, X), 'cancel', 'dismiss');
                await go(o, 'box-close', async () => box(a, entry).check(), 'close', 'dismiss');
                await go(o, 'both-close-stay', async () => { await write(a, entry, X); await box(a, entry).check(); }, 'close', 'dismiss');
                await go(o, 'both-close-go', async () => { await write(a, entry, X); await box(a, entry).check(); }, 'close', 'accept');
                await go(o, 'both-escape', async () => { await write(a, entry, X); await box(a, entry).check(); }, 'escape', 'dismiss');
                await go(o, 'both-cancel', async () => { await write(a, entry, X); await box(a, entry).check(); }, 'cancel', 'dismiss');
                await both(a, s, N[k], o);
            });
        }
        await sect('page-left', async (o) => { await openWf(a, s); await show(a, N.rA, 'Unassign Reviewer'); await write(a, 'Unassign Reviewer', X); await W(a, 'Unassign Reviewer').getByRole('heading').first().click(); await sleep(400); const t0 = Date.now(); await a.page.reload(); await idle(a.page); o.message = a.since(t0).dialogs; await openWf(a, s); await show(a, N.rA, 'Unassign Reviewer'); await box(a, 'Unassign Reviewer').check(); const t1 = Date.now(); await a.page.reload(); await idle(a.page); o.box = a.since(t1).dialogs; });
        for (const [k, e, entry, l] of [['rD', 'rG', 'Unassign Reviewer', 'unassign'], ['rE', 'rH', 'Cancel Reviewer', 'cancel'], ['rF', 'rI', 'Reinstate Reviewer', 'reinstate']]) {
            await sect(`${l}-rewritten`, async (o) => { await openWf(a, s); await show(a, N[k], entry); await write(a, entry, 'Only these words.', {how: 'all'}); o.sent = await send(a, entry, `${l}-sent-rewritten`, {name: N[k]}); await both(a, s, N[k], o); o.mails = await got(c, k, o.sent.since); });
            await sect(`${l}-emptied`, async (o) => { await openWf(a, s); await show(a, N[e], entry); await write(a, entry, '', {how: 'empty'}); o.box = await letterNow(a, entry); o.sent = await send(a, entry, `${l}-sent-emptied`, {name: N[e]}); await both(a, s, N[e], o); o.mails = await got(c, e, o.sent.since); });
        }
        await sect('log', async (o) => Object.assign(o, await log4(a, s, 'ways-log')));
        await a.close();
    });

    // ========================================================================================= email
    if (on('email')) await part('email', async () => {
        const c = await K.context6('e', {...STAFF, ...names(4)}); const N = c.name; const E = 'Email Reviewer';
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, [['rA'], ['rB', 'accepted'], ['rC', 'declined'], ['rD', 'completed']])})]});
        const a = await actor(c.u.ed, c.J); const subj = (x) => F(x, E).locator('input[name="subject"]'); const logged = (r) => r.rows.filter((x) => /email/i.test(x));
        await sect('window', async (o) => { await openWf(a, s); Object.assign(o, await look6(a, N.rA, E, 'email-window')); });
        await sect('both-empty', async (o) => { Object.assign(o, await send(a, E, 'email-both-empty')); o.mails = (await got(c, 'rA', o.since, 4000)).length; await off(a, E); });
        await sect('body-only', async (o) => { await openWf(a, s); await show(a, N.rA, E); await write(a, E, 'A body with no subject.'); Object.assign(o, await send(a, E, 'email-body-only')); o.letter = await letterNow(a, E); o.mails = (await got(c, 'rA', o.since, 4000)).length; await subj(a).fill('Now a subject'); o.then = await send(a, E, 'email-body-then-subject'); o.thenMails = await got(c, 'rA', o.then.since); await off(a, E); });
        await sect('subject-only', async (o) => { await openWf(a, s); await show(a, N.rB, E); await subj(a).fill('Subject alone'); Object.assign(o, await send(a, E, 'email-subject-only', {wait: 8000})); await sleep(10000); o.later = {windowOpen: await isUp(a, E), notices: (await snap(a, 'email-subject-only-later')).notices, disabled: await F(a, E).getByRole('button', {name: 'Send Email', exact: true}).isDisabled().catch(() => null), errors: await K.errors(a, E)}; o.mails = await got(c, 'rB', o.since); o.left = await out(a, E, 'close', 'accept'); await openWf(a, s); await show(a, N.rB, E); await subj(a).fill('Subject alone again'); o.again = await send(a, E, 'email-subject-only-again', {wait: 8000}); o.againMails = await got(c, 'rB', o.again.since); await openWf(a, s); });
        await sect('both', async (o) => { await openWf(a, s); await show(a, N.rC, E); await subj(a).fill('A word about the review'); await write(a, E, 'Could you send us your notes?'); Object.assign(o, await send(a, E, 'email-both')); await both(a, s, N.rC, o); o.mails = await got(c, 'rC', o.since); });
        await sect('log', async (o) => { const r = await K.activityLog(a, s, 'email-log'); o.snap = r.snap; o.emails = logged(r); o.rows = r.rows.length; o.stored = K.db(`select event_type, subject, coalesce(length(body),0) from email_log where assoc_id=${s.id} order by log_id`).split('\n'); });
        await sect('out', async (o) => {
            const go = async (key, change, how, answer) => { await openWf(a, s); await show(a, N.rA, E); await change(); o[key] = await out(a, E, how, answer); await off(a, E); };
            await go('untouched-close', async () => {}, 'close', 'dismiss'); await go('subject-caret-in-close', async () => { await subj(a).click(); await subj(a).pressSequentially('Draft'); }, 'close', 'dismiss'); await go('subject-close', async () => { await subj(a).fill('Draft'); await subj(a).blur(); }, 'close', 'dismiss'); await go('subject-escape', async () => { await subj(a).click(); await subj(a).pressSequentially('Draft'); }, 'escape', 'dismiss');
            await go('body-close', async () => write(a, E, 'Draft body. '), 'close', 'dismiss'); await go('body-escape', async () => { await write(a, E, 'Draft body. '); await W(a, E).getByRole('heading').first().click(); }, 'escape', 'dismiss'); await go('subject-cancel', async () => { await subj(a).fill('Draft'); await subj(a).blur(); }, 'cancel', 'dismiss');
            await show(a, N.rA, E); o.reopened = {subject: await subj(a).inputValue(), body: await letterNow(a, E)}; await off(a, E);
        });
        await a.close();
        for (const k of LEVELS.filter((x) => x !== 'ed')) await sect(`by-${k}`, async (o) => { const x = await actor(c.u[k], c.J); await openWf(x, s); const w = await look6(x, N.rD, E, `email-by-${k}`); o.window = {title: w.title, controls: w.controls}; await subj(x).fill(`From ${k}`); await write(x, E, 'A few words.'); o.sent = await send(x, E, `email-sent-by-${k}`); o.mails = await got(c, 'rD', o.sent.since); await x.close(); });
    });

    // ========================================================================================= notes
    if (on('notes')) await part('notes', async () => {
        const c = await K.context6('n', {...STAFF, ...names(3)}); const N = c.name; const E = 'Editorial Notes';
        const seed = (x, t, l) => submission(x, t, {participants: TEAM(x), reviewRounds: [RR({reviewers: l})]});
        const s1 = await seed(c, 's', people(c, [['rA', 'accepted'], ['rB']])), s2 = await seed(c, 't', people(c, [['rA']]));
        const a = await actor(c.u.ed, c.J); const one = `First note ${c.J}.`, two = `Second note ${c.J}.`;
        const text = (x) => see(x, E).then((r) => r.letter);
        await sect('write', async (o) => { await openWf(a, s1); o.menu = await menu(a, N.rA); o.window = await look6(a, N.rA, E, 'notes-window'); await write(a, E, one); o.saved = await send(a, E, 'notes-saved'); await show(a, N.rA, E); o.samePage = await text(a); await off(a, E); await openWf(a, s1); await show(a, N.rA, E); o.reloaded = await text(a); await off(a, E); await show(a, N.rB, E); o.otherReviewer = await text(a); await off(a, E); });
        await sect('second-submission', async (o) => { const x = await actor(c.u.se, c.J); await openWf(x, s2); o.window = await look6(x, N.rA, E, 'notes-se-second'); o.read = o.window.letter; await write(x, E, two, {how: 'all'}); o.saved = await send(x, E, 'notes-se-saved'); await x.close(); await openWf(a, s1); await show(a, N.rA, E); o.editorOnFirst = await text(a); o.snap = (await snap(a, 'notes-overwritten')).name; await off(a, E); });
        await sect('open-in-both', async (o) => { const x = await actor(c.u.se, c.J); await openWf(x, s2); await show(x, N.rA, E); await openWf(a, s1); await show(a, N.rA, E); await write(a, E, `Editor's words ${c.J}.`, {how: 'all'}); o.editor = await send(a, E, 'notes-race-editor'); await write(x, E, 'Added by the section editor. '); o.section = await send(x, E, 'notes-race-section'); await x.close(); await openWf(a, s1); await show(a, N.rA, E); o.left = await text(a); await off(a, E); });
        await sect('search', async (o) => { await openWf(a, s2); await K.openAdd(a); o.expanded = await K.expand(a, N.rA); o.snap = (await snap(a, 'notes-search')).name; await K.leave(a, 'close').catch(() => {}); });
        for (const k of LEVELS.filter((x) => x !== 'ed')) await sect(`by-${k}`, async (o) => { const x = await actor(c.u[k], c.J); await openWf(x, s1); o.menu = await menu(x, N.rA); if (o.menu.includes(E)) { o.text = (await look6(x, N.rA, E, `notes-by-${k}`)).letter; await off(x, E); } await x.close(); });
        await sect('reviewer', async (o) => {
            const x = await actor(c.u.rA, c.J); const note = /Editor's words|section editor/i; o.pages = {}; o.answers = {read: 0, withNote: []}; x.page.on('response', async (r) => { if (!/\/api\/|\$\$\$call/.test(r.url())) return; const t = await r.text().catch(() => null); if (t === null) return; o.answers.read++; if (note.test(t)) o.answers.withNote.push(flat(r.url(), 160)); });
            for (const [l, u] of [['list', 'dashboard/reviewAssignments'], ['request', `reviewer/submission/${s1.id}`], ['invited', `reviewer/submission/${s2.id}`], ['profile-identity', 'user/profile#identity'], ['profile-roles', 'user/profile#roles'], ['profile-public', 'user/profile#publicProfile']]) { await x.page.goto('about:blank'); await x.page.goto(`/index.php/${c.J}/${u}`); await idle(x.page); await sleep(900); const sn = await snap(x, `notes-reviewer-${l}`); const html = await x.page.content(); o.pages[l] = {snap: sn.name, noteOnPage: note.test(await x.page.locator('body').innerText()), noteInSource: note.test(html), gossip: /Editorial Notes/.test(await x.page.locator('body').innerText())}; }
            await x.close();
        });
        await sect('out', async (o) => {
            const go = async (key, change, how) => { await openWf(a, s1); await show(a, N.rB, E); await change(); o[key] = await out(a, E, how, 'dismiss'); await off(a, E); };
            await go('close', async () => write(a, E, 'Lost words.'), 'close'); await go('left-close', async () => { await write(a, E, 'Lost words.'); await W(a, E).getByRole('heading').first().click(); }, 'close'); await go('escape', async () => { await write(a, E, 'Lost words.'); await W(a, E).getByRole('heading').first().click(); }, 'escape'); await go('cancel', async () => write(a, E, 'Lost words.'), 'cancel');
            await show(a, N.rB, E); o.again = await text(a); await off(a, E);
        });
        await sect('emptied', async (o) => { await openWf(a, s1); await show(a, N.rA, E); await write(a, E, '', {how: 'empty'}); o.saved = await send(a, E, 'notes-emptied'); await openWf(a, s1); await show(a, N.rA, E); o.reloaded = await text(a); await off(a, E); });
        await a.close();
    });

    // ========================================================================================= loginas
    if (on('loginas')) await part('loginas', async () => {
        const c = await K.context6('l', {...STAFF, rP: rev('Paola'), rM: rev('Marco', [...REV, 'manager']), rS: rev('Sofia', [...REV, 'sectionEditor']), rO: rev('Olga'), rF: rev('Fabio', [...REV, 'funding'])}); const N = c.name; const E = 'Login As';
        await K.context6('k', {mg: STAFF.mg}, {also: [{username: c.u.rO, roles: ['author']}]}); // a second journal the people of the first do not manage
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, [['rP'], ['rM'], ['rS', 'accepted'], ['rO'], ['rF', 'declined']])})]});
        for (const k of LEVELS) await sect(`offer-${k}`, async (o) => { const a = await actor(c.u[k], c.J); await openWf(a, s); for (const r of ['rP', 'rM', 'rS', 'rO', 'rF']) { const m = await menu(a, N[r]); o[N[r]] = {loginAs: m.includes(E), notes: m.includes('Editorial Notes')}; } o.snap = (await snap(a, `loginas-${k}`)).name; await a.close(); });
        const go = async (o, k, r) => {
            const a = await actor(c.u[k], c.J); await openWf(a, s); const d = a.page.getByRole('dialog', {name: E, exact: true}).last(); const who = async () => ({url: a.page.url().replace(/^https?:\/\/[^/]+/, ''), user: await a.page.evaluate(() => window.pkp && window.pkp.currentUser && window.pkp.currentUser.username).catch(() => null)});
            await K.item(a, N[r], E); await d.waitFor({timeout: T}); await sleep(500); o.question = flat(await d.innerText(), 400); o.buttons = (await d.getByRole('button').allInnerTexts()).map((x) => flat(x, 30)); o.snap = (await snap(a, `loginas-${k}-${r}-question`)).name; await d.getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(1200); o.cancelled = {...await who(), row: await row(a, N[r])};
            await K.item(a, N[r], E); await d.waitFor({timeout: T}); await d.getByRole('button', {name: 'OK', exact: true}).click(); await a.page.waitForURL((u) => !/workflowSubmissionId/.test(String(u)), {timeout: 45000}).catch(() => {}); await idle(a.page); await sleep(1500); const x = await snap(a, `loginas-${k}-${r}-in`); o.in = {...await who(), snap: x.name, page: flat(x.s.text && x.s.text.main, 260)};
            await a.page.locator('header').getByRole('button').last().click().catch(() => {}); await sleep(700); const back = a.page.locator('a').filter({hasText: /Logout as/}).first(); o.back = await back.innerText().then((y) => flat(y, 80)).catch(() => null); if (o.back) { await back.click(); await idle(a.page); await sleep(1200); o.after = await who(); } await a.close();
        };
        await sect('go-mg', async (o) => go(o, 'mg', 'rP')); await sect('go-ed', async (o) => go(o, 'ed', 'rS')); await sect('go-admin', async (o) => go(o, 'admin', 'rO'));
    });

    // ========================================================================================= discuss
    if (on('discuss')) await part('discuss', async () => {
        const c = await K.context6('d', {...STAFF, ...names(5)}); const N = c.name;
        const talk = (t, ks, who = 'ed') => ({title: t, creator: c.u[who], participants: [who, ...ks].map((k) => c.u[k]), message: `Hello about ${t}`});
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, [['rA'], ['rB', 'accepted'], ['rC', 'accepted'], ['rD', 'accepted']])})], tasks: [talk('Talk invited', ['rA']), talk('Talk accepted', ['rB']), talk('Talk control', ['rC']), talk('Talk returning', ['rD'])]});
        const s2 = await submission(c, 't', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, [['rE', 'accepted']])}), RR({reviewers: people(c, [['rE']])})], tasks: [talk('Talk two rounds', ['rE'])]});
        const a = await actor(c.u.ed, c.J);
        const reach = async (k, x, subject, label) => { // the reviewer's ways to a discussion: the Tasks row, the review form's step 3
            const o = {}; const t = await K.tasksOf(c.u[k], c.J, `${label}-tasks`); o.tasks = t.rows; const l = t.a.page.getByRole('dialog').locator('table tbody tr').filter({hasText: /discussion/i}).filter({visible: true}).first();
            if (await l.count()) { await l.getByRole('link').or(l.getByRole('button')).filter({visible: true}).first().click().catch((e) => { o.pressFailed = flat(e.message, 120); }); await sleep(2500); await idle(t.a.page); o.fromTask = await readDiscussion(t.a, `${label}-from-task`, {close: false}).catch((e) => flat(e.message, 160)); } await t.a.close();
            const b = await actor(c.u[k], c.J); await b.page.goto(`/index.php/${c.J}/reviewer/submission/${x.id}?step=3`); await idle(b.page); await sleep(1500); const sn = await snap(b, `${label}-form`); o.form = {snap: sn.name, url: b.page.url().replace(/^https?:\/\/[^/]+/, ''), text: flat(sn.s.text && sn.s.text.main, 260)}; await b.close(); return o;
        };
        await sect('before', async (o) => { await openWf(a, s); for (const t of ['Talk invited', 'Talk accepted', 'Talk control', 'Talk returning']) o[t] = await discussion(a, t, `before-${t.split(' ')[1]}`); await openWf(a, s2); o.two = await discussion(a, 'Talk two rounds', 'before-two'); });
        await sect('reviewer-before', async (o) => { o.rA = await reach('rA', s, 'Talk invited', 'rA-before'); o.rB = await reach('rB', s, 'Talk accepted', 'rB-before'); });
        const act = async (o, x, k, entry, t, round) => { await openWf(a, x, round); await show(a, N[k], entry); await box(a, entry).check(); o.sent = await send(a, entry, `discuss-${k}-${entry.split(' ')[0].toLowerCase()}`, {name: N[k]}); o.samePage = await discussion(a, t, `${k}-after`); await openWf(a, x); o.reloaded = await discussion(a, t, `${k}-reloaded`); };
        await sect('unassign', async (o) => { await act(o, s, 'rA', 'Unassign Reviewer', 'Talk invited'); o.reviewer = await reach('rA', s, 'Talk invited', 'rA-after'); });
        await sect('cancel', async (o) => { await act(o, s, 'rB', 'Cancel Reviewer', 'Talk accepted'); o.reviewer = await reach('rB', s, 'Talk accepted', 'rB-after'); });
        await sect('return', async (o) => { await act(o, s, 'rD', 'Cancel Reviewer', 'Talk returning'); o.back = {}; await act(o.back, s, 'rD', 'Reinstate Reviewer', 'Talk returning'); });
        await sect('two-rounds', async (o) => { o.rounds = s2.rounds; await act(o, s2, 'rE', 'Unassign Reviewer', 'Talk two rounds', s2.rounds[1]); o.one = {}; await act(o.one, s2, 'rE', 'Cancel Reviewer', 'Talk two rounds', s2.rounds[0]); });
        await sect('control', async (o) => { await openWf(a, s); o.talk = await discussion(a, 'Talk control', 'control-after'); });
        await sect('stored', async (o) => { o.participants = K.db(`select q.query_id, u.username from queries q join query_participants p on p.query_id=q.query_id join users u on u.user_id=p.user_id where q.assoc_id in (${s.id}, ${s2.id}) order by 1, 2`).split('\n'); });
        await a.close();
    });

    // ========================================================================================= int
    if (on('int') && isOMP) await part('int', async () => {
        const c = await K.context6('i', {...STAFF, ...Object.fromEntries(['rA', 'rB', 'rC'].map((k, i) => [k, rev(G[i], ['internalReviewer'])]))}); const N = c.name;
        const s = await submission(c, 's', {decisions: ['sendInternalReview'], participants: TEAM(c), reviewRounds: [{stage: 'internal', reviewers: people(c, [['rA'], ['rB', 'accepted'], ['rC', 'accepted']])}]}); const a = await actor(c.u.ed, c.J);
        const go = async (o, k, entry, l) => { await openWf(a, s); o.heading = await K.heading(a); o.before = await row(a, N[k]); o.window = await look6(a, N[k], entry, `int-${l}`); o.sent = await send(a, entry, `int-${l}-sent`, {name: N[k]}); await both(a, s, N[k], o); o.mails = await got(c, k, o.sent.since); };
        await sect('unassign', async (o) => go(o, 'rA', 'Unassign Reviewer', 'unassign')); await sect('cancel', async (o) => go(o, 'rB', 'Cancel Reviewer', 'cancel')); await sect('reinstate', async (o) => go(o, 'rB', 'Reinstate Reviewer', 'reinstate'));
        await sect('email', async (o) => { await openWf(a, s); await show(a, N.rC, 'Email Reviewer'); await F(a, 'Email Reviewer').locator('input[name="subject"]').fill('Internal word'); await write(a, 'Email Reviewer', 'A few words.'); o.sent = await send(a, 'Email Reviewer', 'int-email'); o.mails = await got(c, 'rC', o.sent.since); });
        await sect('notes', async (o) => { await openWf(a, s); await show(a, N.rC, 'Editorial Notes'); await write(a, 'Editorial Notes', 'Internal note.'); o.sent = await send(a, 'Editorial Notes', 'int-notes'); await openWf(a, s); await show(a, N.rC, 'Editorial Notes'); o.reloaded = (await see(a, 'Editorial Notes')).letter; await off(a, 'Editorial Notes'); });
        await sect('loginas', async (o) => { await openWf(a, s); o.menu = await menu(a, N.rC); });
        await sect('log', async (o) => Object.assign(o, await log4(a, s, 'int-log'))); await a.close();
    });

    // ========================================================================================= ops
    async function ops() {
        const c = await K.context6('p', {mg: ['Mara', 'Manager', ['manager']], se: ['Mo', 'Moderator', ['sectionEditor']], eb: ['Bo', 'Board', ['editorialBoardMember']], au: ['Ada', 'Author', ['author']]}, {sections: [{title: 'Preprints', abbrev: 'PRE'}]});
        const r = await app.api.createSubmission({tag: `${c.J}s`, context: c.J, submitter: c.u.au, title: `Study ${c.J}`, participants: [{username: c.u.se, role: 'sectionEditor'}]}); const id = r.submissionId;
        const words = (t) => ({reviewer: (t.match(/[^\n]*review[^\n]*/gi) || []).map((x) => flat(x, 100)).slice(0, 12)});
        for (const k of ['mg', 'admin', 'se', 'au']) await sect(`workflow-${k}`, async (o) => {
            const a = await actor(c.u[k], c.J); await a.page.goto(`/index.php/${c.J}/dashboard/${k === 'au' ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${id}`); await idle(a.page); await sleep(1500); const x = await snap(a, `ops-${k}`); o.snap = x.name; const w = a.page.getByRole('dialog').last(); o.nav = (await w.getByRole('navigation').allInnerTexts().catch(() => [])).map((y) => flat(y, 400)); o.headings = (await w.getByRole('heading').allInnerTexts()).map((y) => flat(y, 100)); o.buttons = (await w.getByRole('button').filter({visible: true}).allInnerTexts()).map((y) => flat(y, 50)).filter(Boolean); o.words = words(x.s.text.dialog || '');
            if (k !== 'au') { await w.getByRole('link', {name: /^Production/}).or(w.getByRole('button', {name: /^Production/})).first().click({timeout: 8000}).catch((e) => { o.production = flat(e.message, 100); }); await sleep(1500); await idle(a.page); const y = await snap(a, `ops-${k}-production`); o.production2 = {snap: y.name, headings: (await w.getByRole('heading').allInnerTexts()).map((z) => flat(z, 100)), words: words(y.s.text.dialog || '')}; }
            o.sidebar = flat(await a.page.locator('nav').first().innerText().catch(() => null), 500); await a.close();
        });
        const a = await actor(c.u.mg, c.J);
        await sect('roles', async (o) => { await a.page.goto(`/index.php/${c.J}/management/settings/access#roles`); await idle(a.page); await a.page.getByRole('tab', {name: 'Roles', exact: true}).click(); await a.page.locator('#roleGridContainer tr.gridRow').first().waitFor({timeout: T}); await idle(a.page); o.roles = (await a.page.locator('#roleGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x, 80)); o.columns = (await a.page.locator('#roleGridContainer thead th').allInnerTexts()).map((x) => flat(x, 60)); o.snap = (await snap(a, 'ops-roles')).name; await a.page.locator('#roleGridContainer').getByRole('link', {name: 'Create New Role', exact: true}).click(); const l = a.page.locator('form#userGroupForm select[name="roleId"]'); await l.waitFor({timeout: T}); await idle(a.page); o.levels = (await l.locator('option').allInnerTexts()).map((x) => flat(x, 40)); o.stages = (await a.page.locator('form#userGroupForm input[name^="assignedStages"]').evaluateAll((e) => e.map((y) => (y.closest('label') || y.parentElement).innerText.trim()))); o.windowSnap = (await snap(a, 'ops-create-role')).name; });
        await sect('settings', async (o) => { await a.page.goto('about:blank'); await a.page.goto(`/index.php/${c.J}/management/settings/workflow`); await idle(a.page); await sleep(900); o.tabs = (await a.page.getByRole('tab').allInnerTexts()).map((x) => flat(x, 50)); const x = await snap(a, 'ops-workflow-settings'); o.snap = x.name; o.words = words(x.s.text.main || ''); });
        await sect('emails', async (o) => { await a.page.goto(`/index.php/${c.J}/management/settings/manageEmails`); await a.page.locator('.listPanel__itemTitle').first().waitFor({timeout: T}); await idle(a.page); o.titles = (await a.page.locator('main .listPanel__itemTitle').allInnerTexts()).map((x) => flat(x, 90)); o.filters = (await a.page.locator('main .listPanel__sidebar button, main .pkpFilter button').allInnerTexts()).map((x) => flat(x, 40)).filter(Boolean); o.snap = (await snap(a, 'ops-emails')).name; o.count = o.titles.length; o.review = o.titles.filter((x) => /review/i.test(x)); });
        await sect('users', async (o) => { await a.page.goto(`/index.php/${c.J}/management/settings/access`); await idle(a.page); await sleep(900); const x = await snap(a, 'ops-users'); o.snap = x.name; o.words = words(x.s.text.main || ''); });
        await sect('stored', async (o) => { o.keys = K.db("select count(*) from email_templates_default_data where email_key like 'REVIEW%'"); o.which = K.db("select distinct email_key from email_templates_default_data where email_key like 'REVIEW%'").split('\n'); o.groups = K.db(`select count(*) from user_groups where role_id=4096 and context_id=${c.id}`); });
        await a.close();
    }
    kit.note(`k6.js ${PARTS.join(',')} run ${process.env.PROBE_RUN || 's0'} done on ${app.name}`);
});
