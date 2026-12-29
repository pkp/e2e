// U27 "Reviewer assignment & management" on stable-3_5_0: claim check chunk K5 (the review window on a request with no
// review; "Confirm" there; the four "Download Review Form" entries). Spec: lines/stable-3_5_0/docs/specs/
// U27-reviewer-assignment-and-management.md: Actors row "Download a review"; Rules 14c, 14d, 15; Side effects "Confirming
// a request with no review"; register A42, A49, A56, A58, A64 (downloads), A65 and the retired A24, A40, A41, A52, A53,
// A55, OMP4, OMP5, OMP6; notes v1 (downloads), v18 to v21, f-a42, f-a56.
//
// Run (the 3.5 fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U27-stable-3_5_0):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U27-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 PART=window,confirm \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U27-stable-3_5_0/K5/k5.js
// PROBE_RUN names the run (s1, then s2). PART picks the parts (default: all); every part seeds its own scratch context
// (tag prefix u27vk5), so any can run alone. OJS and OMP; OPS has no review stage (K1's part `ops` is the control).
// No assertions: the script records, the reader judges: <part>-facts-<run>-<app>.json (one key per leg; a step that
// stopped has FAILED), the snapshots each fact names, and the downloads dl-<review>-<entry>-<run>-<app>.pdf / .xml.
// Helpers: ./lib.js, ../K4/lib.js, ../K3/lib.js, ../K2/lib.js and the version's page objects.
//
//   window   Rule 14c, A42: the window on a request unanswered, reminded, accepted, accepted and reminded, declined,
//            re-sent (once after a reminder), with a draft saved (free-form; on a form); every permission level
//   confirm  Rule 14d, A65, Side effects: "Confirm" with nothing, with a file, a recommendation and a rating, on a request
//            unanswered, accepted, declined, re-sent, with a draft; {OMP} the refusal; the row, History, the log, the
//            mails, the tasks, what the reviewer sees; "Revert Decision"; a reviewer whose page was open meanwhile
//   levels   Rule 14d: the same "Confirm" by every permission level
//   files    Rule 15, A56, A58: the four files of a free-form review, of reviews on seven forms, of requests with no
//            review; the letter an author-only file gives each reviewer
//   text     Rule 15: a comment in two paragraphs with an "&", and which files the PDF's "Review Files" lists
//   again    Rule 14d: a declined request confirmed, then sent again
//   letter   Rule 15: the author-only letter of three reviews, read again after the editor confirms two of them
//   who      Actors row 73, A64: the four entries as every level, with and without a Reviewer role
//   int      {OMP} the window, "Confirm" and the four files on the Internal Review stage
//   fresh    A49: the XML entries on an installation with no temporary files folder, and which uploads make one. On
//            ownServer(): the lock is needed for the seeding and the copy only.
'use strict';
const fs = require('fs');
const path = require('path');
const kit = require('../../../probe');
const makeLib = require('./lib');

const PARTS = (process.env.PART || 'window,confirm,levels,files,text,again,letter,who,int,fresh').split(',');
const on = (p) => PARTS.includes(p);

kit.forEachApp(async (app) => {
    if (app.name === 'ops') { console.log('[k5 ops] no review stage: see K1, part ops'); return; }
    const K = makeLib(app);
    const {isOMP, T, D, sect, actor, submission, openWf, snap, row, menu, both, open, read, leave, confirm, RF, RW, upload, revert, history, log4, review, sleep, flat, idle, RR, look5, dates, four, dl, draft, sees, tasks, mailed} = K;
    const isOJS = !isOMP; const REV = ['externalReviewer']; const rev = (g) => [g, 'Reader', REV];
    const STAFF = {mg: ['Mara', 'Manager', ['manager']], ed: ['Edda', 'Editor', ['editor']], se: ['Sela', 'Section', ['sectionEditor']], ...(isOJS ? {ge: ['Gus', 'Guest', ['guestEditor']]} : {}), fc: ['Fern', 'Funding', ['funding']], au: ['Ada', 'Author', ['author']]};
    const TEAM = (c) => [{username: c.u.ed, role: 'editor'}, {username: c.u.se, role: 'sectionEditor'}, ...(isOJS ? [{username: c.u.ge, role: 'guestEditor'}] : []), {username: c.u.fc, role: 'funding'}];
    const OTHERS = ['mg', 'admin', 'se', ...(isOJS ? ['ge'] : []), 'fc'];
    const people = (c, list) => list.map(([k, status = 'invited', more = {}]) => ({username: c.u[k], status, ...more}));
    const G = ['Ada', 'Ben', 'Cleo', 'Dan', 'Eva', 'Finn', 'Gil', 'Hana', 'Ira', 'Jon', 'Kim', 'Lea', 'Max', 'Nia', 'Oda', 'Pia'].map((x) => `${x}la`);
    const names = (n) => Object.fromEntries(G.slice(0, n).map((g, i) => [`r${String.fromCharCode(65 + i)}`, rev(g)]));
    const INTERESTS = {review: {competingInterests: '<p>Declare your interests.</p>'}};
    const FORM = {title: {en: 'Full form'}, elements: [{question: {en: 'Is the title clear?'}, type: 'smalltextfield'}, {question: {en: 'What should change?'}, type: 'textarea'}, {question: {en: 'Which parts are weak?'}, type: 'checkboxes', options: ['Methods', 'Results']}, {question: {en: 'Is it original?'}, type: 'radiobuttons', options: ['Yes', 'No']}, {question: {en: 'How long should it be?'}, type: 'dropdownbox', options: ['Shorter', 'Longer']}, {question: {en: 'A word for the editor'}, type: 'smalltextfield', included: false}]};
    const fillForm = async (w) => { const f = w.step3Form; await f.locator('input[type="text"][name^="reviewFormResponses"]').nth(0).fill('Clear enough'); await f.locator('textarea[name^="reviewFormResponses"]').first().fill('Shorten the introduction.'); await w.formCheckbox('Results').check(); await w.formRadio('No').check(); await f.locator('select[name^="reviewFormResponses"]').first().selectOption({label: 'Longer'}); await f.locator('input[type="text"][name^="reviewFormResponses"]').nth(1).fill('Handle quickly'); };
    const minute = async (from) => { const m = (d) => Math.floor(d / 60000); while (m(Date.now()) <= m(from) + 1) await sleep(3000); };

    // ========================================================================================= window
    if (on('window')) await K.part5('window', async () => {
        const c = await K.context5('w', {...STAFF, ...names(10)}, {...INTERESTS, reviewForms: [FORM]}); const N = c.name; const t0 = Date.now();
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, [['rA'], ['rB'], ['rC', 'accepted'], ['rD', 'declined'], ['rE'], ['rF'], ['rG', 'accepted'], ['rH', 'accepted', {reviewForm: 'Full form'}], ['rI'], ['rJ', 'accepted']])})]});
        await sect('draft-free', async (o) => Object.assign(o, await draft(c, 'rG', s, {interests: 'I advise the publisher.', author: 'Draft for author and editor.', priv: 'Draft for the editor.', rec: 'Revisions Required', file: 'draft-notes.txt'})));
        await sect('draft-form', async (o) => Object.assign(o, await draft(c, 'rH', s, {rec: 'Revisions Required', fill: fillForm})));
        const a = await actor(c.u.ed, c.J); const see = async (o, k, label) => { await openWf(a, s); o.before = await row(a, N[k]); o.menu = await menu(a, N[k]); o.window = await look5(a, N[k], label); await both(a, s, N[k], o); o.stored = dates(s, c.u[k]); };
        for (const [k, l] of [['rA', 'unanswered'], ['rC', 'accepted'], ['rD', 'declined'], ['rG', 'draft'], ['rH', 'draft-on-form']]) await sect(l, (o) => see(o, k, `window-${l}`));
        const late = async (k, r, v) => { await openWf(a, s); await D.open(a, N[k], 'edit'); if (r) await D.type3(a, 'edit', 'responseDueDate', r); if (v) await D.type3(a, 'edit', 'reviewDueDate', v); return !(await D.send(a, 'edit', `late-${k}`)).windowOpen; };
        const remind = async (k) => { await openWf(a, s); await D.open(a, N[k], 'remind'); const x = await D.send(a, 'remind', `remind-${k}`); return {notices: x.notices, closed: !x.windowOpen}; };
        await sect('reminded', async (o) => { await minute(t0); o.late = await late('rB', K.day(-3), K.day(20)); o.sent = await remind('rB'); await see(o, 'rB', 'window-reminded'); });
        await sect('accepted-reminded', async (o) => { o.late = await late('rJ', K.day(-12), K.day(-2)); o.sent = await remind('rJ'); await see(o, 'rJ', 'window-accepted-reminded'); });
        const decline = async (k) => { const v = await D.reviewer(c, k, s); await v.wizard.decline(); await v.close(); };
        const resend = async (k) => { await openWf(a, s); await D.open(a, N[k], 'resend'); const x = await D.send(a, 'resend', `resend-${k}`); return {notices: x.notices, closed: !x.windowOpen, at: new Date().toISOString()}; };
        await sect('resent', async (o) => { o.first = {}; await see(o.first, 'rE', 'window-resent-first'); await decline('rE'); o.declined = {}; await see(o.declined, 'rE', 'window-resent-declined'); await minute(Date.now()); o.resend = await resend('rE'); await see(o, 'rE', 'window-resent'); o.history = await history(a, N.rE, 'resent-history'); });
        await sect('resent-reminded', async (o) => { o.late = await late('rF', K.day(-3), K.day(20)); o.sent = await remind('rF'); await decline('rF'); o.afterDecline = dates(s, c.u.rF); o.resend = await resend('rF'); await see(o, 'rF', 'window-resent-reminded'); });
        await sect('changed-left', async (o) => { // the window left with something changed
            const change = async () => { await open(a, N.rA, 'menu'); if (isOJS) await K.pickRec(a, 'Decline Submission'); await K.pickStar(a, 2); };
            await openWf(a, s); await change(); o.cancel = await leave(a, 'cancel'); await change(); o.stay = await leave(a, 'close', 'dismiss', 'changed-close'); o.go = await leave(a, 'close', 'accept'); await change(); o.escape = await leave(a, 'escape', 'dismiss'); if (await K.isOpenR(a)) o.escapeGo = await leave(a, 'escape', 'accept'); await both(a, s, N.rA, o); o.again = await look5(a, N.rA, 'changed-again'); o.stored = dates(s, c.u.rA);
        });
        await sect('file-not-confirmed', async (o) => { await openWf(a, s); await open(a, N.rI, 'menu'); o.files = (await upload(a, 'left-behind.txt')).files; o.left = await leave(a, 'close', 'dismiss'); if (o.left.stillOpen) await leave(a, 'cancel'); await both(a, s, N.rI, o); o.again = (await look5(a, N.rI, 'file-again')).files; o.stored = dates(s, c.u.rI); });
        await sect('then-submits', async (o) => { const {ReviewWizardPage} = require(`${K.LINE}/shared/playwright/pages/ReviewerPages.js`); const v = await actor(c.u.rG, c.J); const w = new ReviewWizardPage(v.page, c.J, {privateBoxLabel: isOMP ? 'For editor only' : 'For editor'}); await w.goto(s.id); await w.expectStep(3); await w.expectReviewerFilesSettled(); await sleep(1500); await w.submitReview(); await w.expectCompleted(); await v.close(); await openWf(a, s); o.row = await row(a, N.rG); });
        await a.close();
        for (const k of OTHERS) await sect(`by-${k}`, async (o) => { const x = await actor(c.u[k], c.J); await openWf(x, s); for (const [r, l] of [['rA', 'unanswered'], ['rH', 'draft']]) { o[l] = await look5(x, N[r], `window-by-${k}-${l}`); o[`${l}-row`] = await row(x, N[r]); } await x.close(); });
    });

    // ========================================================================================= confirm
    if (on('confirm')) await K.part5('confirm', async () => {
        const c = await K.context5('c', {...STAFF, ...names(16)}, {...INTERESTS, reviewForms: [FORM]}); const N = c.name; const KEYS = ['ed', 'se', 'mg', 'au'];
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, [['rA'], ['rB', 'accepted'], ['rC'], ['rD', 'declined'], ['rE', 'declined'], ['rF', 'accepted'], ['rG', 'accepted'], ['rH', 'accepted', {reviewForm: 'Full form'}], ['rI'], ['rJ', 'accepted'], ['rK'], ['rL', 'accepted'], ['rM'], ['rN'], ['rO', 'accepted'], ['rP', 'declined']])})]});
        await sect('control-accepts', async (o) => { const since = new Date(Date.now() - 1000); const v = await K.wizard(c, 'rK', s); await v.w.noCompetingInterestsRadio.check(); await v.w.accept(); await v.close(); o.mails = await mailed(c, [...KEYS, 'rK'], since); });
        await sect('draft', async (o) => { o.free = await draft(c, 'rG', s, {interests: 'I advise the publisher.', author: 'Draft for author and editor.', priv: 'Draft for the editor.', rec: 'Revisions Required', file: 'draft-notes.txt'}); o.form = await draft(c, 'rH', s, {rec: 'Revisions Required', fill: fillForm}); });
        const a = await actor(c.u.ed, c.J); const status = () => a.page.locator('div.border').filter({hasText: /Round 1 Status/}).last().innerText().then((x) => flat(x, 200)).catch(() => null);
        if (isOMP) await sect('refused', async (o) => { // no file: the warning, the ways out, a file added and taken away
            await openWf(a, s); await open(a, N.rM, 'menu'); o.first = await confirm(a, 'refused-first'); o.second = await confirm(a, 'refused-second'); o.warning = flat(await RF(a).locator('#noFilesWarning').innerText(), 200); o.left = await leave(a, 'close', 'dismiss', 'refused-left'); if (o.left.stillOpen) await leave(a, 'cancel'); await both(a, s, N.rM, o); o.stored = dates(s, c.u.rM);
            await open(a, N.rM, 'menu'); await K.pickStar(a, 4); o.withStar = await confirm(a, 'refused-star'); o.leftWithStar = await leave(a, 'close', 'dismiss'); if (!o.leftWithStar.stillOpen) await open(a, N.rM, 'menu'); o.up = (await upload(a, 'taken-away.txt')).files; o.warningAfterUpload = (await read(a)).warning || null; const st = await K.strip(a, 'taken-away.txt'); await st.c.getByRole('link', {name: 'Delete', exact: true}).click(); await sleep(900); await a.page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2500); await idle(a.page); o.afterDelete = (await read(a)).files; o.refusedAgain = await confirm(a, 'refused-after-delete'); if (await K.isOpenR(a)) await leave(a, 'cancel'); await both(a, s, N.rM, o);
            await open(a, N.rF, 'menu'); o.accepted = await confirm(a, 'refused-accepted'); await leave(a, 'cancel'); await both(a, s, N.rF, o); o.rowAccepted = await row(a, N.rF);
        });
        const leg = async (o, k, {file = isOMP, rec = null, star = null} = {}) => {
            o.tasksBefore = await tasks(c, k, `tasks-${k}-before`); if (k === 'rD') o.reviewerBefore = (await sees(c, k, s, `before-${k}`)).list; o.storedBefore = dates(s, c.u[k]); await openWf(a, s); o.rowBefore = await row(a, N[k]); o.menuBefore = await menu(a, N[k]); o.statusBefore = await status(); o.historyBefore = await history(a, N[k], `history-${k}-before`); await openWf(a, s); await open(a, N[k], 'menu');
            if (file) o.files = (await upload(a, `by-email-${k}.txt`)).files; if (rec && isOJS) await K.pickRec(a, rec); if (star) await K.pickStar(a, star); const since = new Date(Date.now() - 1000); const w0 = K.brief5(await read(a)); o.pressed = {files: w0.files, rec: w0.rec && w0.rec.picked, dated: w0.dated};
            o.confirm = await confirm(a, `confirm-${k}`); o.at = new Date().toISOString(); await both(a, s, N[k], o); o.menu = await menu(a, N[k]); o.status = await status(); o.stored = dates(s, c.u[k]); o.history = await history(a, N[k], `history-${k}-after`); await openWf(a, s); o.window = await look5(a, N[k], `after-${k}`); o.mails = await mailed(c, [k, ...KEYS], since); o.tasks = await tasks(c, k, `tasks-${k}-after`); o.reviewer = await sees(c, k, s, `after-${k}`);
        };
        await sect('log-before', async (o) => Object.assign(o, await log4(a, s, 'log-before')));
        await sect('unanswered', (o) => leg(o, 'rA')); await sect('log-unanswered', async (o) => Object.assign(o, await log4(a, s, 'log-unanswered')));
        await sect('accepted', (o) => leg(o, 'rB')); await sect('log-accepted', async (o) => Object.assign(o, await log4(a, s, 'log-accepted')));
        await sect('all-given', (o) => leg(o, 'rC', {file: true, rec: 'Accept Submission', star: 4})); await sect('log-all-given', async (o) => Object.assign(o, await log4(a, s, 'log-all-given')));
        await sect('declined', (o) => leg(o, 'rD', {file: true, rec: 'Decline Submission'}));
        if (isOJS) await sect('declined-nothing', (o) => leg(o, 'rE'));
        await sect('resent', async (o) => { const k = 'rP'; await openWf(a, s); await D.open(a, N[k], 'resend'); o.resend = (await D.send(a, 'resend', 'resend-rP')).notices; await leg(o, k); });
        await sect('draft-free', (o) => leg(o, 'rG', {file: false})); await sect('draft-form', (o) => leg(o, 'rH')); await sect('log-draft', async (o) => Object.assign(o, await log4(a, s, 'log-draft')));
        await sect('revert', async (o) => { for (const k of ['rA', 'rB']) { await openWf(a, s); const r = await revert(a, N[k], `revert-${k}`); o[k] = {dialog: r.dialog, notices: r.notices, row: r.row}; await openWf(a, s); o[k].reloaded = await row(a, N[k]); o[k].menu = await menu(a, N[k]); o[k].window = await look5(a, N[k], `reverted-${k}`); o[k].tasks = await tasks(c, k, `tasks-${k}-reverted`); o[k].reviewer = await sees(c, k, s, `reverted-${k}`); } });
        const meanwhile = async (o, k, press) => { await openWf(a, s); await open(a, N[k], 'menu'); if (isOMP) await upload(a, `meanwhile-${k}.txt`); await confirm(a, `meanwhile-${k}`); o.confirmed = await row(a, N[k]); await press(); await both(a, s, N[k], o); o.stored = dates(s, c.u[k]); o.window = await look5(a, N[k], `meanwhile-${k}-window`); };
        const pageOf = async (v, label) => { await sleep(4000); await idle(v.page); const x = await snap(v, label); return {snap: x.name, notices: x.notices, text: flat(x.s.text && x.s.text.main, 500), dialogs: v.native.map((d) => d.message), bad: v.net.filter((e) => e.s >= 400)}; };
        for (const [k, how] of [['rI', 'accepts'], ['rM', 'declines']]) await sect(`page-open-${how}`, async (o) => { // the reviewer's request page was open while the editor confirmed
            const v = await K.wizard(c, k, s); const since = new Date(Date.now() - 1000);
            await meanwhile(o, k, async () => { if (how === 'accepts') { await v.w.noCompetingInterestsRadio.check(); if (await v.w.privacyBox.count()) await v.w.privacyBox.check(); await v.w.acceptButton.click(); } else { await v.w.openDecline(); await v.w.confirmDecline().catch((e) => { o.declineStopped = flat(e.message, 200); }); } o.reviewer = await pageOf(v, `open-${how}`); });
            o.mails = await mailed(c, [k, ...KEYS], since); await v.close(); o.after = await sees(c, k, s, `open-${how}-after`);
        });
        for (const [k, how] of [['rJ', 'submits'], ['rL', 'saves']]) await sect(`page-open-${how}`, async (o) => {
            const v = await K.wizard(c, k, s); await v.w.noCompetingInterestsRadio.check(); await v.w.accept(); await v.w.continueToStep3(); await v.w.typeComments('Written while the editor confirmed.'); if (isOJS) await v.w.chooseRecommendation('Decline Submission'); const since = new Date(Date.now() - 1000);
            await meanwhile(o, k, async () => { if (how === 'submits') await v.w.submitReview().catch((e) => { o.submitStopped = flat(e.message, 200); }); else await v.w.saveForLaterButton.click(); o.reviewer = await pageOf(v, `open-${how}`); });
            o.mails = await mailed(c, [k, ...KEYS], since); await v.close(); o.after = await sees(c, k, s, `open-${how}-after`);
        });
        for (const [k, l] of [['rN', 'unanswered'], ['rO', 'accepted']]) await sect(`goes-on-${l}`, async (o) => { // the closed request opened by the reviewer from "Completed" › "View" and taken through the steps
            await openWf(a, s); await open(a, N[k], 'menu'); if (isOMP) await upload(a, `goes-on-${k}.txt`); await confirm(a, `goes-on-${k}`); o.confirmed = dates(s, c.u[k]); const since = new Date(Date.now() - 1000);
            const {ReviewWizardPage} = require(`${K.LINE}/shared/playwright/pages/ReviewerPages.js`); const v = await actor(c.u[k], c.J); const w = new ReviewWizardPage(v.page, c.J, {privateBoxLabel: isOMP ? 'For editor only' : 'For editor'}); const step = async (n) => { await sleep(1500); await idle(v.page); const x = await snap(v, `goes-on-${l}-${n}`); o[n] = {snap: x.name, notices: x.notices, tabs: await v.page.getByRole('tab').evaluateAll((e) => e.map((t) => `${t.getAttribute('aria-selected') === 'true' ? '*' : ''}${t.textContent.trim()}${t.getAttribute('aria-disabled') === 'true' ? ' [off]' : ''}`)), buttons: await v.page.locator('main').getByRole('button').evaluateAll((e) => e.filter((b) => b.offsetParent && b.textContent.trim()).map((b) => `${b.textContent.trim().replace(/\s+/g, ' ')}${b.disabled || b.getAttribute('aria-disabled') === 'true' ? ' [off]' : ''}`))}; };
            await v.page.goto(`/index.php/${c.J}/dashboard/reviewAssignments?currentViewId=reviewer-assignments-completed`); await idle(v.page); await v.page.locator('main table tbody tr').filter({hasText: s.title}).first().getByRole('button', {name: 'View', exact: true}).click(); await v.page.waitForURL(/reviewer\/submission/, {timeout: T}); await w.expectStep(1); await step('step1');
            if (await w.saveAndContinueButton.isDisabled()) { o.stopped = '"Save and continue" is greyed out'; await v.close(); return; } await w.noCompetingInterestsRadio.check(); await w.saveAndContinueButton.click(); await step('step2'); o.rowAt2 = await (async () => { await openWf(a, s); return row(a, N[k]); })(); if (!(await w.continueToStep3Button.isVisible().catch(() => false))) { o.stopped = 'no "Continue to Step #3"'; await v.close(); return; }
            await w.continueToStep3(); await step('step3'); if (await w.submitReviewButton.isVisible().catch(() => false)) { await w.typeComments('Written after the request was closed.'); if (isOJS) await w.chooseRecommendation('Decline Submission'); await w.submitReview(); await step('submitted'); } else o.stopped = 'no "Submit Review"';
            await v.close(); o.mails = await mailed(c, [k, ...KEYS], since); await both(a, s, N[k], o); o.menu = await menu(a, N[k]); o.stored = dates(s, c.u[k]); o.history = await history(a, N[k], `goes-on-${l}-history`); await openWf(a, s); o.window = await look5(a, N[k], `goes-on-${l}-window`); });
        await sect('log-end', async (o) => Object.assign(o, await log4(a, s, 'log-end')));
        await a.close();
    });

    // ========================================================================================= levels
    if (on('levels')) await K.part5('levels', async () => {
        const c = await K.context5('l', {...STAFF, ...names(5)}); const by = {mg: 'rA', admin: 'rB', se: 'rC', fc: 'rD', ge: 'rE'}; const N = c.name;
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, [['rA'], ['rB', 'accepted'], ['rC'], ['rD', 'accepted'], ['rE']])})]});
        for (const k of OTHERS) await sect(`by-${k}`, async (o) => { const x = await actor(c.u[k], c.J), n = N[by[k]]; await openWf(x, s); await open(x, n, 'menu'); if (isOMP) { o.refused = await confirm(x, `levels-${k}-refused`); o.up = (await upload(x, `level-${k}.txt`)).files; } else { await K.pickRec(x, 'See Comments'); } await K.pickStar(x, 3); o.confirm = await confirm(x, `levels-${k}`); await both(x, s, n, o); o.menu = await menu(x, n); o.stored = dates(s, c.u[by[k]]); await x.close(); });
        await sect('log', async (o) => { const x = await actor(c.u.mg, c.J); Object.assign(o, await log4(x, s, 'levels-log')); await x.close(); });
    });

    // ========================================================================================= files
    if (on('files')) await K.part5('files', async () => {
        const F = [FORM, {title: {en: 'Radio form'}, elements: [{question: {en: 'Is it original?'}, type: 'radiobuttons', options: ['Yes', 'No']}]}, {title: {en: 'Box form'}, elements: [{question: {en: 'Which parts are weak?'}, type: 'checkboxes', options: ['Methods', 'Results']}]}, {title: {en: 'Hidden form'}, elements: [{question: {en: 'A word for the editor'}, type: 'smalltextfield', included: false}]}];
        const c = await K.context5('f', {...STAFF, ...names(14)}, {reviewForms: F}); const N = c.name;
        await sect('forms-without-options', async (o) => { // "Drop-down box", "Radio buttons" and "Checkboxes" saved with no "Response Options"
            const {ReviewSettingsPage} = require(`${K.LINE}/shared/playwright/pages/ReviewSettingsPages.js`); const m = await actor(c.u.mg, c.J); const S = new ReviewSettingsPage(m.page, c.J), W = S.forms;
            for (const [title, type] of [['Drop none', 'Drop-down box'], ['Radio none', 'Radio buttons (you can only choose one)'], ['Box none', 'Checkboxes (you can choose one or more)']]) { await S.goto('Review Forms'); await idle(m.page); await W.createForm(title); const ctl = await W.rowControls(W.row(title).first()); await W.control(ctl, 'Edit').click(); await W.windowHeading().waitFor({timeout: T}); await W.openWindowTab('Form Items'); await W.openCreateItem(); await W.saveItem({question: `${title} question`, type}); const x = await snap(m, `form-${title.replace(' ', '-')}`); o[title] = {notices: x.notices, items: (await W.itemRows().allInnerTexts()).map((y) => flat(y, 80))}; await W.closeWindow(); await S.goto('Review Forms'); await idle(m.page); await W.activeBox(W.row(title).first()).click(); await W.answerConfirm(/activate this review form/i, 'OK'); await idle(m.page); } await m.close();
        });
        const on2 = (k, f, st = 'accepted') => [k, st, {reviewForm: f}];
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({files: [{file: 'article.pdf'}], reviewers: people(c, [['rA', 'accepted'], ['rB', 'accepted'], on2('rC', 'Full form'), on2('rD', 'Full form'), on2('rE', 'Radio form'), on2('rF', 'Box form'), on2('rG', 'Hidden form'), on2('rH', 'Full form', 'completed'), on2('rI', 'Drop none'), on2('rJ', 'Radio none'), on2('rK', 'Box none'), ['rL'], ['rM', 'accepted'], ['rN', 'declined']])})]});
        await sect('w-free', async (o) => Object.assign(o, await review(c, 'rA', s, {author: 'Smith & Sons are not cited. A second sentence.', priv: 'The methods need a second look.', rec: 'Resubmit Elsewhere', file: 'reviewer-notes.txt'})));
        await sect('w-editor-only', async (o) => Object.assign(o, await review(c, 'rB', s, {priv: 'Only for the editor.', thenFile: 'editor-only.txt'})));
        await sect('w-filled', async (o) => Object.assign(o, await review(c, 'rC', s, {fill: fillForm})));
        for (const [k, l] of [['rD', 'full-blank'], ['rE', 'radio-blank'], ['rF', 'box-blank'], ['rI', 'drop-none'], ['rJ', 'radio-none'], ['rK', 'box-none']]) await sect(`w-${l}`, async (o) => Object.assign(o, await review(c, k, s, {})));
        await sect('w-hidden', async (o) => Object.assign(o, await review(c, 'rG', s, {fill: async (w) => { await w.formTextField.first().fill('Handle quickly'); }})));
        await sect('draft', async (o) => Object.assign(o, await draft(c, 'rM', s, {author: 'Draft for author and editor.', priv: 'Draft for the editor.', rec: 'Revisions Required'})));
        const m = await actor(c.u.mg, c.J); const letters = async () => { const o = {}; await openWf(m, s); for (const k of ['rA', 'rB', 'rC', 'rD']) { await openWf(m, s); await open(m, N[k], 'menu'); o[k] = {xml: (await dl(m, 'authorXml', `letter-${k}`)).role, pdf: ((await dl(m, 'authorPdf', `letter-${k}`)).text || '').match(/Reviewer: \S+/)?.[0]}; } return o; };
        await sect('letters', async (o) => { o.first = await letters(); });
        for (const [k, l] of [['rA', 'free'], ['rB', 'editor-only'], ['rC', 'filled'], ['rD', 'full-blank'], ['rE', 'radio-blank'], ['rF', 'box-blank'], ['rG', 'hidden'], ['rH', 'seeded-no-answers'], ['rI', 'drop-none'], ['rJ', 'radio-none'], ['rK', 'box-none'], ['rL', 'unanswered'], ['rM', 'draft'], ['rN', 'declined']]) await sect(l, async (o) => { await openWf(m, s); o.row = await row(m, N[k]); await open(m, N[k], 'menu'); const w = await read(m); o.window = {lines: w.lines.slice(3, 24), answers: w.answers}; o.snap = (await snap(m, `files-${l}`)).name; o.stored = dates(s, c.u[k]).date_completed; Object.assign(o, await four(m, s, N[k], l)); });
        await sect('letters-again', async (o) => { const x = await letters(); Object.assign(o, x); });
        await sect('confirmed-no-review', async (o) => { await openWf(m, s); await open(m, N.rL, 'menu'); if (isOMP) await upload(m, 'by-email.txt'); await confirm(m, 'files-confirm-rL'); o.row = await row(m, N.rL); Object.assign(o, await four(m, s, N.rL, 'confirmed')); });
        await sect('left-menu-open', async (o) => { await openWf(m, s); await open(m, N.rA, 'menu'); const b = RW(m).getByRole('button', {name: /Download Review Form/}); await b.click(); o.items = (await m.page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 80)); await snap(m, 'files-menu'); await RF(m).locator('#readReviewAttachmentsGridContainer').click({position: {x: 5, y: 5}}); await sleep(500); o.after = await m.page.getByRole('menuitem').count(); o.windowOpen = await K.isOpenR(m); });
        await m.close(); await K.closeReader();
    });

    // ========================================================================================= text
    if (on('text')) await K.part5('text', async () => { // what a file holds of a comment in two paragraphs, an "&" and the three kinds of files
        const TF = {title: {en: 'Text form'}, elements: [{question: {en: 'What should change?'}, type: 'textarea'}]}; const c = await K.context5('x', {...STAFF, ...names(3)}, {reviewForms: [TF]}); const N = c.name;
        const s = await submission(c, 's', {files: [{file: 'article.pdf'}], participants: TEAM(c), reviewRounds: [RR({files: [{file: 'notes.md'}], reviewers: people(c, [['rA', 'accepted'], ['rB', 'accepted', {reviewForm: 'Text form'}], ['rC', 'accepted']])})]});
        const PARAS = async (w, body, a) => { await w.typeInto(body, 'Smith & Sons are missing.'); await body.press('End'); await body.press('Enter'); await body.pressSequentially('A sample below 5 is small.'); await sleep(300); };
        await sect('w-free', async (o) => Object.assign(o, await review(c, 'rA', s, {file: 'by-the-reviewer.txt', fill: async (w) => PARAS(w, w.commentsBody)})));
        await sect('w-form', async (o) => Object.assign(o, await review(c, 'rB', s, {fill: async (w) => { await w.step3Form.locator('textarea[name^="reviewFormResponses"]').first().fill('Smith & Sons are missing.\nA sample below 5 is small.'); }})));
        const m = await actor(c.u.mg, c.J);
        for (const [k, l] of [['rA', 'free'], ['rB', 'form']]) await sect(l, async (o) => { await openWf(m, s); o.row = await row(m, N[k]); await open(m, N[k], 'menu'); const w = await read(m); o.window = {lines: w.lines.slice(3, 24), answers: w.answers}; Object.assign(o, await four(m, s, N[k], `text-${l}`)); });
        await m.close(); await K.closeReader();
    });

    // ========================================================================================= again
    if (on('again')) await K.part5('again', async () => { // a declined request confirmed, then asked again with "Resend Review Request"
        const c = await K.context5('g', {...STAFF, ...names(2)}); const N = c.name; const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, [['rA', 'declined'], ['rB']])})]});
        await sect('resend', async (o) => {
            const a = await actor(c.u.ed, c.J); await openWf(a, s); await open(a, N.rA, 'menu'); if (isOMP) await upload(a, 'by-email.txt'); await confirm(a, 'again-confirm'); o.confirmed = await row(a, N.rA);
            const since = new Date(Date.now() - 1000); await openWf(a, s); await D.open(a, N.rA, 'resend'); const x = await D.send(a, 'resend', 'again-resend'); o.sent = {notices: x.notices, closed: !x.windowOpen}; await both(a, s, N.rA, o); o.menu = await menu(a, N.rA); o.stored = dates(s, c.u.rA); o.mails = await mailed(c, ['rA'], since); o.history = await history(a, N.rA, 'again-history');
            o.tasks = await tasks(c, 'rA', 'again-tasks'); o.reviewer = await sees(c, 'rA', s, 'again'); await openWf(a, s); o.window = await look5(a, N.rA, 'again-window');
            const v = await K.wizard(c, 'rA', s); await v.w.openDecline(); await v.w.confirmDecline().catch((e) => { o.declineStopped = flat(e.message, 120); }); await sleep(3000); await idle(v.page); const y = await snap(v, 'again-declined'); o.decline = {snap: y.name, notices: y.notices, dialogs: v.native.map((d) => d.message), bad: v.net.filter((e) => e.s >= 400).map((e) => `${e.s} ${e.u.slice(-60)}`)}; await v.close(); await openWf(a, s); o.rowAfterDecline = await row(a, N.rA); await a.close(); });
    });

    // ========================================================================================= letter
    if (on('letter')) await K.part5('letter', async () => { // does one review keep its letter while the editor works on the round?
        const c = await K.context5('b', {...STAFF, ...names(4)}); const N = c.name; const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, [['rA', 'completed'], ['rB', 'completed'], ['rC', 'completed'], ['rD', 'accepted']])})]});
        await sect('over-time', async (o) => { const m = await actor(c.u.mg, c.J); const all = async () => { const r = {}; for (const k of ['rA', 'rB', 'rC']) { await openWf(m, s); await open(m, N[k], 'menu'); r[k] = (await dl(m, 'authorPdf', `over-time-${k}`)).text?.match(/Reviewer: \S+/)?.[0]; } return r; };
            o.first = await all(); o.second = await all(); await openWf(m, s); o.panel = await K.rows(m); await open(m, N.rA, 'menu'); await K.pickStar(m, 4); await confirm(m, 'letter-confirm-rA'); o.afterConfirmA = await all(); await openWf(m, s); await open(m, N.rB, 'menu'); await confirm(m, 'letter-confirm-rB'); o.afterConfirmB = await all(); await openWf(m, s); o.panelAfter = await K.rows(m); for (const k of ['rA', 'rB', 'rC']) { await openWf(m, s); await D.open(m, N[k], 'edit'); o[`edit-${k}`] = !(await D.send(m, 'edit', `letter-edit-${k}`)).windowOpen; } await openWf(m, s); o.panelAfterEdits = await K.rows(m); o.afterEdits = await all(); await m.close(); await K.closeReader(); });
    });

    // ========================================================================================= who
    if (on('who')) await K.part5('who', async () => {
        const more = {ce: ['Cody', 'Copy', ['copyeditor']], ser: ['Sera', 'Both', ['sectionEditor', ...REV]], ...(isOJS ? {ger: ['Gera', 'Both', ['guestEditor', ...REV]]} : {}), fcr: ['Fera', 'Both', ['funding', ...REV]], seo: ['Seoa', 'Elsewhere', ['sectionEditor']]};
        const c = await K.context5('p', {...STAFF, ...more, ...names(2)}, {reviewForms: [FORM]}); const N = c.name; const J2 = kit.tag('u27vk5q');
        await sect('elsewhere', async (o) => { const r = await app.api.createContext({tag: J2, context: {name: `K5 q ${J2}`}, users: [{username: c.u.seo, roles: REV}]}); o.path = r.path; o.groups = K.db(`select g.context_id, g.role_id from user_user_groups x join user_groups g on g.user_group_id=x.user_group_id join users u on u.user_id=x.user_id where u.username='${c.u.seo}' order by 1`).split('\n'); });
        const s = await submission(c, 's', {participants: [...TEAM(c), {username: c.u.ce, role: 'copyeditor'}, {username: c.u.ser, role: 'sectionEditor'}, ...(isOJS ? [{username: c.u.ger, role: 'guestEditor'}] : []), {username: c.u.fcr, role: 'funding'}, {username: c.u.seo, role: 'sectionEditor'}], reviewRounds: [RR({reviewers: people(c, [['rA', 'completed'], ['rB', 'completed', {reviewForm: 'Full form'}]])})]});
        for (const k of ['ed', 'mg', 'admin', 'se', ...(isOJS ? ['ge'] : []), 'fc', 'ce', 'ser', ...(isOJS ? ['ger'] : []), 'fcr', 'seo']) await sect(`by-${k}`, async (o) => { const x = await actor(c.u[k], c.J); if (k === 'ce') { await x.page.goto('about:blank'); await x.page.goto(`/index.php/${c.J}/dashboard/editorial?workflowSubmissionId=${s.id}`); await idle(x.page); await sleep(1500); o.panel = await x.page.locator('[data-cy="reviewer-manager"]').count(); o.see = flat(await x.page.locator('[role="dialog"], [data-cy="active-modal"]').last().innerText().catch(() => ''), 300); await snap(x, 'by-ce'); await x.close(); return; } await openWf(x, s); o.row = await row(x, N.rA); const r = await four(x, s, N.rA, `by-${k}`); for (const [e, v] of Object.entries(r)) o[e] = v.file ? {file: v.file, answer: v.answer, items: v.items} : v; o.stillOpen = await K.isOpenR(x); if (['ed', 'se', 'fc'].includes(k)) { const q = await four(x, s, N.rB, `by-${k}-form`); o.onForm = Object.fromEntries(Object.entries(q).map(([e, v]) => [e, v.file || `${v.answer} ${v.error}`])); } await x.close(); });
        await K.closeReader();
    });

    // ========================================================================================= int
    if (on('int') && isOMP) await K.part5('int', async () => {
        const IR = ['internalReviewer']; const c = await K.context5('i', {...STAFF, rA: ['Ivan', 'Inside', IR], rB: ['Iris', 'Inside', IR], rC: ['Ike', 'Inside', IR]}); const N = c.name;
        const s = await submission(c, 's', {decisions: ['sendInternalReview'], participants: TEAM(c), reviewRounds: [{stage: 'internal', reviewers: people(c, [['rA'], ['rB', 'accepted'], ['rC', 'completed']])}]});
        const a = await actor(c.u.ed, c.J);
        await sect('windows', async (o) => { await openWf(a, s); o.unanswered = await look5(a, N.rA, 'int-unanswered'); o.accepted = await look5(a, N.rB, 'int-accepted'); o.rows = await K.rows(a); });
        await sect('confirm', async (o) => { await open(a, N.rA, 'menu'); o.refused = await confirm(a, 'int-refused'); o.files = (await upload(a, 'inside-by-email.txt')).files; o.confirm = await confirm(a, 'int-confirmed'); await both(a, s, N.rA, o); o.menu = await menu(a, N.rA); o.reviewer = await sees(c, 'rA', s, 'int-after'); });
        await sect('four', async (o) => Object.assign(o, await four(a, s, N.rC, 'int'))); await a.close();
        await sect('four-se', async (o) => { const x = await actor(c.u.se, c.J); Object.assign(o, await four(x, s, N.rC, 'int-se')); await x.close(); }); await K.closeReader();
    });

    // ========================================================================================= fresh
    if (on('fresh')) await K.part5('fresh', async () => {
        const c = await K.context5('n', {...STAFF, ...names(3)}, {enableAnnouncements: true}); const N = c.name;
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, [['rA', 'completed'], ['rB', 'accepted']])})]});
        const p = await submission(c, 'p', {decisions: [], participants: [{username: c.u.se, role: 'sectionEditor'}]});
        const q = await submission(c, 'q', {participants: TEAM(c), decisions: [...K.SEND, 'requestRevisions'], reviewRounds: [RR({reviewers: people(c, [['rC', 'completed']])})]});
        const draftOne = await app.api.createSubmission({tag: `${c.J}d`, context: c.J, submitter: c.u.au, title: `Draft ${c.J}`, submitted: false});
        const own = await kit.ownServer(app); console.log('[k5] own server up: the lock is no longer needed'); const X = makeLib(own.app); X.state.part = 'fresh';
        const dir = path.join((fs.readFileSync(own.app.configFile, 'utf8').match(/^files_dir\s*=\s*"?([^"\n]+?)"?\s*$/m) || [])[1], 'temp'); const temp = () => fs.existsSync(dir); const wipe = () => { fs.rmSync(dir, {recursive: true, force: true}); return !temp(); };
        const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'); const pic = {name: 'dot.png', mimeType: 'image/png', buffer: PNG};
        try {
            const ed = await X.actor(c.u.ed, c.J);
            for (const [name, order] of [['xml-first', ['editorXml', 'editorXml', 'authorXml', 'editorPdf', 'editorXml', 'authorXml']], ['pdf-first', ['authorPdf', 'editorXml', 'authorXml']]]) await X.sect(name, async (o) => { o.wiped = wipe(); o.presses = []; for (const e of order) { await X.openWf(ed, s); await X.open(ed, N.rA, 'menu'); const r = await X.dl(ed, e, `fresh-${name}`); o.presses.push({...r, text: undefined, temp: temp()}); } });
            const mg = await X.actor(c.u.mg, c.J); const ad = await X.actor('admin', c.J);
            const go = async (x, u) => { await x.page.goto('about:blank'); await x.page.goto(`/index.php/${c.J}/${u}`); await idle(x.page); await sleep(1500); };
            const put = async (x, file, sel = 'input[type="file"]') => { const i = x.page.locator(sel).last(); await i.waitFor({state: 'attached', timeout: T}); await i.setInputFiles(file); await sleep(3500); await idle(x.page); };
            const leg = (name, x, fn, {xml = false} = {}) => X.sect(`upload-${name}`, async (o) => { o.wiped = wipe(); const t0 = Date.now(); await fn(o); o.temp = temp(); o.calls = x.since(t0).net.filter((e) => e.m === 'POST' && !/fetch-notification/.test(e.u)).map((e) => `${e.s} ${e.u.slice(-110)}`).slice(0, 8); o.snap = (await X.snap(x, `upload-${name}`)).name; if (xml) { await X.openWf(ed, s); await X.open(ed, N.rA, 'menu'); const r = await X.dl(ed, 'editorXml', `after-${name}`); o.xml = r.file || r.page || r.error; } });
            await leg('library', mg, async () => { await go(mg, 'management/settings/workflow#library'); await mg.page.getByRole('link', {name: 'Add a file', exact: true}).first().click(); await sleep(2000); await put(mg, {name: 'lib.txt', mimeType: 'text/plain', buffer: Buffer.from('Library')}); }, {xml: true});
            await leg('website-image', mg, async () => { await go(mg, 'management/settings/website#appearance/setup'); await put(mg, pic, 'input.dz-hidden-input'); }, {xml: true});
            await leg('category', mg, async () => { await go(mg, isOJS ? 'management/settings/context#categories' : 'management/settings/context#categories'); await mg.page.getByRole('link', {name: 'Add Category', exact: true}).click(); await sleep(2500); await put(mg, pic); });
            await leg('highlight', mg, async () => { await go(mg, 'management/settings/website#setup/highlights'); await mg.page.getByRole('button', {name: 'Add Highlight', exact: true}).click(); await sleep(1500); await put(mg, pic, 'input.dz-hidden-input'); });
            await leg('announcement', mg, async () => { await go(mg, 'management/settings/announcements'); await mg.page.getByRole('button', {name: 'Add Announcement', exact: true}).click(); await sleep(1500); await put(mg, pic, 'input.dz-hidden-input'); });
            if (isOJS) await leg('issue-cover', mg, async () => { await go(mg, 'manageIssues#futureIssues'); await mg.page.getByRole('link', {name: 'Create Issue'}).click(); await sleep(2500); await put(mg, pic); });
            await leg('import', mg, async () => { await go(mg, 'management/importexport/plugin/NativeImportExportPlugin'); await put(mg, {name: 'in.xml', mimeType: 'text/xml', buffer: Buffer.from('<?xml version="1.0"?><articles/>')}); });
            await leg('plugin', ad, async () => { await go(ad, 'management/settings/website#plugins/installedPlugins'); await ad.page.getByRole('link', {name: 'Upload A New Plugin'}).first().click(); await sleep(2500); await put(ad, {name: 'x.tar.gz', mimeType: 'application/gzip', buffer: Buffer.from('1f8b0800000000000003030000000000000000000000', 'hex')}); });
            await leg('email-attachment', ed, async (o) => { await X.openWf(ed, s); await ed.page.getByRole('button', {name: 'Decline Submission', exact: true}).first().click(); await ed.page.getByRole('button', {name: 'Attach Files'}).first().waitFor({timeout: T}); await idle(ed.page); await ed.page.getByRole('button', {name: 'Attach Files'}).first().click(); await sleep(1000); const d = ed.page.getByRole('dialog').last(); o.offers = flat(await d.innerText(), 300); await d.getByRole('button', {name: 'Upload File', exact: true}).first().click().catch(() => {}); await sleep(800); await put(ed, {name: 'att.txt', mimeType: 'text/plain', buffer: Buffer.from('Attached')}); });
            await leg('reviewer-file-by-editor', ed, async (o) => { await X.openWf(ed, s); await X.open(ed, N.rB, 'menu'); o.files = (await X.upload(ed, 'editor-adds.txt')).files; }, {xml: true});
            await leg('reviewer-own-file', ed, async (o) => { const v = await X.wizard(c, 'rB', s); await v.w.accept(); await v.w.continueToStep3(); await v.w.expectReviewerFilesSettled(); await v.w.uploadReviewerFile('mine.txt'); o.rows = (await v.w.reviewerFileRows().allInnerTexts()).map((x) => flat(x, 80)); await v.close(); }, {xml: true});
            const listUpload = async (x, o, press) => { await press(); const w = X.wizardOf(x); await w.locator('input[type="file"]').last().waitFor({state: 'attached', timeout: T}); await idle(x.page); await sleep(900); const g = w.locator('select[id^="genreId"]'); if (await g.count()) await g.selectOption({index: 1}); await w.locator('input[type="file"]').last().setInputFiles({name: 'work.txt', mimeType: 'text/plain', buffer: Buffer.from('Work')}); await w.getByRole('button', {name: /Change File/}).waitFor({timeout: T}); for (const b of ['Continue', 'Continue', 'Complete']) { await w.getByRole('button', {name: b, exact: true}).click(); await sleep(1500); await idle(x.page); } o.listed = await x.page.getByText('work.txt').count(); };
            await leg('workflow-list', ed, async (o) => { await ed.page.goto('about:blank'); await ed.page.goto(`/index.php/${c.J}/dashboard/editorial?workflowSubmissionId=${p.id}`); await idle(ed.page); await sleep(1500); await listUpload(ed, o, () => ed.page.locator('[data-cy="active-modal"], [role="dialog"]').last().getByRole('button', {name: /^Upload/}).first().click()); }, {xml: true});
            await leg('revision', ed, async (o) => { const v = await X.actor(c.u.au, c.J); await v.page.goto(`/index.php/${c.J}/dashboard/mySubmissions?workflowSubmissionId=${q.id}`); await idle(v.page); await sleep(1500); await X.snap(v, 'revision-author'); const b = v.page.getByRole('button', {name: /Submit revisions|Upload revisions|^Upload/i}).filter({visible: true}); o.buttons = (await b.allInnerTexts()).map((x) => flat(x, 60)); await listUpload(v, o, () => b.first().click()); await v.close(); });
            await leg('wizard', ed, async (o) => { const v = await X.actor(c.u.au, c.J); await v.page.goto(`/index.php/${c.J}/submission?id=${draftOne.submissionId}`); await idle(v.page); await sleep(1500); await v.page.getByRole('button', {name: 'Continue', exact: true}).first().click(); await sleep(1500); await idle(v.page); await put(v, {name: 'wizard.txt', mimeType: 'text/plain', buffer: Buffer.from('Wizard')}, 'input.dz-hidden-input, input[type="file"]'); await sleep(2000); o.listed = await v.page.getByText('wizard.txt').count(); await X.snap(v, 'upload-wizard-files'); await v.close(); });
        } finally { await X.closeAll(); await X.closeReader(); await own.close(); }
    });
    console.log(`[k5 ${app.name}] parts ${PARTS.join(',')} done`); kit.note(`k5.js ${PARTS.join(',')} run ${K.RUN} done on ${app.name}`);
});
