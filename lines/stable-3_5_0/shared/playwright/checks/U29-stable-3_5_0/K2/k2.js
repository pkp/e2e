// U29 "Review setup & review forms" on stable-3_5_0: claim check chunk K2, what "Setup" does elsewhere. Spec:
// lines/stable-3_5_0/docs/specs/U29-review-setup-and-review-forms.md: Rules 3, 5, 6, 7, 8, 9; Side effects "The automatic
// reminder"; Settings "The test installs' clock"; Cross-feature (assignment, reviewer's review, rounds, wizard and
// suggestions, emails, activity log); register A1, A3; notes td6, td7.
//
// Run (the version's fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U29-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U29-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 [PART=mode,weeks] \
//       bin/app-lock.sh shared <app> -- node bin/probe.js <ojs|omp> \
//       lines/stable-3_5_0/shared/playwright/checks/U29-stable-3_5_0/K2/k2.js
//   then PROBE_RUN=s2 (an independent run). Every part seeds its own scratch journal or press and reads no other part's
//   output, so parts may run side by side, a few seconds apart. Needs Mailpit. OPS has no review: skipped (K1 has its control).
//
// PART (comma list, default all):
//   mode      Rule 3: the "Review Type" preset at each of the three modes set on screen, by one account per level; requests already
//             made; the reviewer's step 1
//   modeways  Rule 3: "Create New Reviewer" and "Enroll Existing User", a type chosen against the default, the window left with
//             another type chosen, "Resend Review Request"; {OMP} the internal stage
//   weeks     Rule 7: the presets at 4/4, 2/5, 1/7, by level; dates changed before sending; requests already sent
//   zero      Rule 7, A3: 0 and emptied, each deadline alone and both; what "Setup" shows of it
//   restrict  Rule 5: "Restrict File Access" both ways on steps 1 and 3
//   oneclick  Rule 5: "One-click Reviewer Access" both ways: the request (chosen, created), the edit notice, the hand
//             reminder, the resend; the link opened signed out
//   suggest   Rule 6: the wizard's steps both ways, a suggestion entered, what the editors see
//   min       Rule 8, td6: one round walked at a minimum of 0, 1 and 2, by editor, section editor and author; a press asks for a
//             file before a request with no review is confirmed (U27 Rule 14d)
//   mincases  Rule 8, td6: the box at a minimum of 2 over rounds in every state; the decision buttons; {OMP} the internal stage
//   clock     Rule 9, 9a, 9b, 9d: the daily task over requests at both sides of every threshold; the links and senders
//   hand      Rule 9d, A1: "After" alone, the editor's "Send Reminder" before, on and after the due date
//   log       Rules 9c, 9e, td7, Side effects: "Setup" set to 14 on screen, History, the Activity Log, the acceptance, the
//             template edited on "Manage Emails"
// `clock`, `hand` and `log` run the task on the kit's ownServer() (a copy of the fleet), started by hand; days pass by
// moving a request's dates in the copy's database.
//
// Outputs in .reports/<feature>/<agent>/: <part>-facts-<run>-<app>.json (every read, keyed by step; a step that stopped has a
// FAILED key), <part>-NNN-<label>-<run>-<app>.json and .png (screen() of each screen), the kit's run record. No assertions:
// the reader judges. Helpers: ./lib.js, ../K1/lib.js, U27-stable-3_5_0/K3/lib.js and K4/lib.js (whose log lines say "k2").
const {forEachApp} = require('../../../probe');
const makeLib = require('./lib');

const ALL = ['mode', 'modeways', 'weeks', 'zero', 'restrict', 'oneclick', 'suggest', 'min', 'mincases', 'clock', 'hand', 'log'];
const PARTS = process.env.PART && process.env.PART !== 'all' ? process.env.PART.split(',') : ALL;

forEachApp(async (app) => {
    if (app.name === 'ops') { console.log('[k2] ops: no review stage; skipped'); return; }
    const K = makeLib(app);
    const {R, isOMP, T, LINE, RR, SEND, kit, fact, sect, part, actor, snap, context, submission, mail, mails, openWf, openAdd, pick, form, submit, rowText, rowOf, menu, open, read, type3: type, send, leave, leave3, history, day, flat, sleep, idle,
        set, box, state, preset, TYPE, chooseType, other, editOf, step, land, hrefs, reviewLink, letter, h1, wizard, walkTo, own, reviewer} = K;
    const on = (p) => PARTS.includes(p);
    const page_ = (f) => require(`${LINE}/shared/playwright/pages/${f}`);
    const rev = (g, f = 'Setly', r = 'externalReviewer') => [g, f, [r]];
    const STAFF = {mg: ['Mona', 'Manager', ['manager']], ed: ['Edda', 'Editorly', ['editor']], se: ['Sena', 'Sectionly', ['sectionEditor']], fc: ['Fern', 'Fundly', ['funding']], ...(isOMP ? {} : {ge: ['Gina', 'Guestly', ['guestEditor']]}), au: ['Avery', 'Authorly', ['author']]};
    const TEAM = (c) => [{username: c.u.ed, role: 'editor'}, {username: c.u.se, role: 'sectionEditor'}, {username: c.u.fc, role: 'funding'}, ...(isOMP ? [] : [{username: c.u.ge, role: 'guestEditor'}])];
    const LEVELS = ['mg', 'ed', 'se', ...(isOMP ? [] : ['ge']), 'fc', 'admin'];
    const ADM = {admin: ['manager']};
    const ask = (c, l) => l.map(([k, status = 'invited', x = {}]) => ({username: c.u[k], status, ...x}));
    const inReview = (c, key, list, x = {}) => submission(c, key, {participants: TEAM(c), reviewRounds: [RR({reviewers: ask(c, list), ...(x.files ? {files: x.files} : {})})], ...(x.spec || {})});
    const internal = (c, key, list) => submission(c, key, {decisions: ['sendInternalReview'], participants: TEAM(c), reviewRounds: [{stage: 'internal', reviewers: ask(c, list)}]});
    const addNow = async (a, s, who, label, before) => { const o = {preset: await preset(a, s, who, label, {keep: true})}; if (before) o.changed = await before(); const x = await submit(a, `${label}-sent`); o.answer = x.answer.status; o.notices = x.notices; o.since = x.t0; return o; };

    // ========================================================================================= mode
    if (on('mode')) await part('mode', async () => {
        const c = await context('m', {...STAFF, rA: rev('Ada'), rB: rev('Ben'), rC: rev('Cleo'), rD: rev('Dan'), rS: rev('Spare')}, ADM); const s = await inReview(c, 's', [['rA', 'accepted']]);
        const mg = await actor(c.u.mg, c.J), ed = await actor(c.u.ed, c.J);
        const step1 = async (o, ks, l) => { for (const k of ks) { const v = await reviewer(c, k, s); o[`step1 ${k}`] = await step(v, `${l}-step1-${k}`); await v.close(); } };
        const levels = async (o, l, who) => { for (const lv of who) { const a = lv === 'ed' ? ed : lv === 'mg' ? mg : await actor(c.u[lv], c.J); o[lv] = await preset(a, s, c.name.rS, `${l}-${lv}`); if (a !== ed && a !== mg) await a.close(); } };
        await sect('default', async (o) => { await levels(o, 'default', LEVELS); o.sentB = await addNow(ed, s, c.name.rB, 'default-add'); await step1(o, ['rA', 'rB'], 'default'); });
        await sect('disclosed', async (o) => { o.setup = await set(mg, c.J, {mode: TYPE.disclosed}, 'disclosed-setup'); await levels(o, 'disclosed', LEVELS); o.sentC = await addNow(ed, s, c.name.rC, 'disclosed-add'); for (const k of ['rA', 'rB', 'rC']) o[`edit ${k}`] = await editOf(ed, s, c.name[k], `disclosed-edit-${k}`); await step1(o, ['rA', 'rB', 'rC'], 'disclosed'); });
        await sect('open', async (o) => { o.setup = await set(mg, c.J, {mode: TYPE.open}, 'open-setup'); await levels(o, 'open', LEVELS); o.sentD = await addNow(ed, s, c.name.rD, 'open-add'); for (const k of ['rA', 'rB', 'rC', 'rD']) o[`edit ${k}`] = await editOf(ed, s, c.name[k], `open-edit-${k}`); await step1(o, ['rA', 'rB', 'rC', 'rD'], 'open'); });
    });

    // ========================================================================================= modeways
    if (on('modeways')) await part('modeways', async () => {
        const c = await context('y', {...STAFF, rA: rev('Ada'), rB: rev('Ben'), rD: rev('Dan'), rS: rev('Spare'), ...(isOMP ? {iA: rev('Ina', 'Innerly', 'internalReviewer')} : {})}, {review: {defaultReviewMode: 'open'}}); const s = await inReview(c, 's', [['rD', 'declined']]); const a = await actor(c.u.ed, c.J);
        await sect('ways', async (o) => { o.search = await preset(a, s, c.name.rS, 'ways-search'); for (const m of ['create', 'enroll']) { o[m] = await other(a, s, m); o[m].snap = (await snap(a, `ways-${m}`)).name; await leave(a, 'close', 'accept', `ways-${m}-left`); } });
        await sect('against', async (o) => { o.sent = await addNow(a, s, c.name.rA, 'against-add', async () => { await chooseType(a, TYPE.anon); return (await form(a)).types; }); o.edit = await editOf(a, s, c.name.rA, 'against-edit'); o.next = await preset(a, s, c.name.rS, 'against-next'); });
        for (const how of ['cancel', 'close']) await sect(`left by ${how}`, async (o) => { await openWf(a, s); await openAdd(a); await pick(a, c.name.rB); await chooseType(a, TYPE.disclosed); o.chosen = (await form(a)).types; o.left = await leave(a, how, 'accept', `left-${how}`); await openAdd(a); await pick(a, c.name.rB); o.again = (await form(a)).types; o.snap = (await snap(a, `left-${how}-again`)).name; await leave(a, 'close', 'accept', `left-${how}-x`); });
        await sect('resend', async (o) => { await openWf(a, s); await open(a, c.name.rD, 'resend'); const r = await read(a, 'resend'); o.types = r.types; o.days = r.dates; o.snap = (await snap(a, 'resend')).name; await leave3(a, 'resend', 'cancel', null, 'resend-left'); });
        if (isOMP) await sect('internal', async (o) => { const i = await internal(c, 'i', []); o.preset = await preset(a, i, c.name.iA, 'internal'); });
    });

    // ========================================================================================= weeks
    if (on('weeks')) await part('weeks', async () => {
        const c = await context('w', {...STAFF, rA: rev('Ada'), rB: rev('Ben'), rC: rev('Cleo'), rD: rev('Dan'), rS: rev('Spare'), ...(isOMP ? {iA: rev('Ina', 'Innerly', 'internalReviewer')} : {})}, ADM); const s = await inReview(c, 's', [['rA', 'accepted'], ['rD', 'declined']]); const i = isOMP ? await internal(c, 'i', []) : null;
        const mg = await actor(c.u.mg, c.J), ed = await actor(c.u.ed, c.J);
        const levels = async (o, l) => { for (const lv of LEVELS) { const a = lv === 'ed' ? ed : lv === 'mg' ? mg : await actor(c.u[lv], c.J); o[lv] = await preset(a, s, c.name.rS, `${l}-${lv}`); if (a !== ed && a !== mg) await a.close(); } };
        await sect('4-4', async (o) => { o.setup = await K.openSetup(mg, c.J).then(() => K.formValues(mg)); o.setupSnap = (await snap(mg, '44-setup')).name; await levels(o, '44'); });
        await sect('2-5', async (o) => {
            o.setup = await set(mg, c.J, {response: 2, completion: 5}, '25-setup'); await levels(o, '25'); for (const m of ['create', 'enroll']) { o[m] = await other(ed, s, m); await leave(ed, 'close', 'accept', `25-${m}-left`); } if (i) o.internal = await preset(ed, i, c.name.iA, '25-internal');
            await openWf(ed, s); await open(ed, c.name.rD, 'resend'); o.resend = (await read(ed, 'resend')).dates; o.resendSnap = (await snap(ed, '25-resend')).name; await leave3(ed, 'resend', 'cancel', null, '25-resend-left');
            o.asIs = await addNow(ed, s, c.name.rB, '25-add'); o.changed = await addNow(ed, s, c.name.rC, '25-changed', async () => { await K.typeDate(ed, 'responseDueDate', day(9)); await K.out(ed, 'add').catch(() => {}); await K.typeDate(ed, 'reviewDueDate', day(40)); await K.out(ed, 'add').catch(() => {}); return (await form(ed)).dates; });
            for (const k of ['rA', 'rB', 'rC']) o[`edit ${k}`] = await editOf(ed, s, c.name[k], `25-edit-${k}`); for (const k of ['rB', 'rC']) { const v = await reviewer(c, k, s); o[`step1 ${k}`] = (await step(v, `25-step1-${k}`)).dates; await v.close(); const m = (await mails(mail(c.u[k]), new Date(Date.now() - 6e5)))[0]; o[`mail ${k}`] = m && (m.text.match(/[^.]*due by[^.]*\.|[^.]*\d{4}-\d\d-\d\d[^.]*\./g) || [flat(m.text, 500)]); }
            o.stored = ['rA', 'rB', 'rC'].map((k) => `${k} ${K.db(`select date_response_due, date_due from review_assignments where submission_id=${s.id} and reviewer_id=(select user_id from users where username='${c.u[k]}')`)}`);
        });
        await sect('1-7', async (o) => { o.setup = await set(mg, c.J, {response: 1, completion: 7}, '17-setup'); o.ed = await preset(ed, s, c.name.rS, '17-ed'); for (const k of ['rA', 'rB', 'rC']) { o[`edit ${k}`] = await editOf(ed, s, c.name[k], `17-edit-${k}`); const v = await reviewer(c, k, s); o[`step1 ${k}`] = (await step(v, `17-step1-${k}`)).dates; await v.close(); } });
    });

    // ========================================================================================= zero
    if (on('zero')) await part('zero', async () => {
        const c = await context('z', {...STAFF, rA: rev('Ada'), rS: rev('Spare'), ...(isOMP ? {iA: rev('Ina', 'Innerly', 'internalReviewer')} : {})}, {review: {numWeeksPerResponse: 2, numWeeksPerReview: 6}}); const s = await inReview(c, 's', [['rA']]); const mg = await actor(c.u.mg, c.J), ed = await actor(c.u.ed, c.J), se = await actor(c.u.se, c.J);
        const says = (a) => K.setup(a).locator('.pkpFormField').evaluateAll((e) => e.map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter((x) => /Deadline/.test(x)));
        for (const [k, r, v] of [['0 and 0', 0, 0], ['both empty', '', ''], ['0 and 5', 0, 5], ['2 and 0', 2, 0], ['empty and 5', '', 5], ['2 and empty', 2, '']]) await sect(k, async (o) => {
            const l = k.replace(/ /g, ''); o.setup = await set(mg, c.J, {response: r, completion: v}, `${l}-setup`); o.boxesSay = await says(mg); o.ed = await preset(ed, s, c.name.rS, `${l}-ed`); if (k === '0 and 0' || k === 'both empty') { o.se = await preset(se, s, c.name.rS, `${l}-se`); o.create = await other(ed, s, 'create'); await leave(ed, 'close', 'accept', `${l}-create-left`); }
        });
        await sect('sent before', async (o) => { o.edit = await editOf(ed, s, c.name.rA, 'before-edit'); });
        if (isOMP) await sect('internal', async (o) => { await set(mg, c.J, {response: 0, completion: 0}, 'internal-setup'); const i = await internal(c, 'i', []); o.preset = await preset(ed, i, c.name.iA, 'internal'); });
    });

    // ========================================================================================= restrict
    if (on('restrict')) await part('restrict', async () => {
        const c = await context('r', {...STAFF, rA: rev('Ada'), rB: rev('Ben'), rC: rev('Cleo'), ...(isOMP ? {iA: rev('Ina', 'Innerly', 'internalReviewer')} : {})}); const s = await inReview(c, 's', [['rA'], ['rB', 'accepted'], ['rC']], {files: [{file: 'article.pdf'}]}); const mg = await actor(c.u.mg, c.J);
        const see = async (o, l, ks) => { for (const k of ks) { const v = await reviewer(c, k, s); o[k] = await step(v, `${l}-${k}`); await v.close(); } };
        await sect('off', async (o) => { await see(o, 'off', ['rA', 'rB', 'rC']); });
        await sect('on', async (o) => { o.setup = await set(mg, c.J, {restrict: true}, 'on-setup'); await see(o, 'on', ['rA', 'rB', 'rC']); });
        await sect('accepts', async (o) => { const v = await reviewer(c, 'rA', s); await v.wizard.accept(); o.step2 = await step(v, 'accepts-2'); await v.wizard.continueToStep3(); await v.wizard.expectReviewerFilesSettled().catch(() => {}); o.step3 = await step(v, 'accepts-3'); await v.wizard.selectStep(1); await v.wizard.expectStep(1); o.step1 = await step(v, 'accepts-1'); await v.page.reload(); await v.wizard.expectOpen(); o.reopened = await step(v, 'accepts-reopened'); await v.close(); });
        await sect('off again', async (o) => { o.setup = (await set(mg, c.J, {restrict: false}, 'off2-setup')).after.ticked; await see(o, 'off2', ['rA', 'rC']); });
        if (isOMP) await sect('internal', async (o) => { const i = await submission(c, 'i', {decisions: ['sendInternalReview'], participants: TEAM(c), reviewRounds: [{stage: 'internal', reviewers: ask(c, [['iA']]), files: [{file: 'article.pdf'}]}]}); for (const x of [false, true]) { await set(mg, c.J, {restrict: x}, `internal-${x}-setup`); const v = await reviewer(c, 'iA', i); o[x ? 'on' : 'off'] = await step(v, `internal-${x}`); await v.close(); } });
    });

    // ========================================================================================= oneclick
    if (on('oneclick')) await part('oneclick', async () => {
        const c = await context('k', {...STAFF, rA: rev('Ada'), rB: rev('Ben'), rD: rev('Dan'), rE: rev('Eva'), uE: ['Uma', 'Userly', ['reader']]}); const s = await inReview(c, 's', [['rD', 'declined']]); const mg = await actor(c.u.mg, c.J), a = await actor(c.u.ed, c.J);
        const first = async (to, since, re = /./) => (await mails(to, since)).filter((m) => re.test(m.subject))[0];
        const late = async (k, l) => { await openWf(a, s); await open(a, c.name[k], 'edit'); await type(a, 'edit', 'responseDueDate', day(-10)); await type(a, 'edit', 'reviewDueDate', day(-3)); return send(a, 'edit', l); };
        const run = async (o, l, k, who) => {
            const add = await addNow(a, s, c.name[k], `${l}-add`); const m = await first(mail(c.u[k]), add.since); o.request = letter(m); o.requestOpened = m && await land(reviewLink(m), `${l}-request-opened`);
            await openWf(a, s); await openAdd(a); await K.win(a).locator('a:visible').filter({hasText: /Create New Reviewer/}).first().click(); const f = a.page.locator('form#createReviewerForm').last(); await f.waitFor({timeout: T}); await K.letterReady(a); await idle(a.page); await sleep(900);
            for (const [n, v] of [['givenName[en]', who], ['familyName[en]', 'Newly'], ['email', `${c.J}${who.toLowerCase()}@mail.test`], ['username', `${c.J}${who.toLowerCase()}`]]) await f.locator(`input[name="${n}"]`).first().fill(v);
            const x = await submit(a, `${l}-create`); o.createAnswer = x.answer.status; const cm = (await mails(`${c.J}${who.toLowerCase()}@mail.test`, x.t0, {atLeast: 2})); o.created = cm.map(letter); const cl = cm.map(reviewLink).find((h) => h && /key=/.test(h)) || cm.map(reviewLink).find(Boolean); o.createdOpened = cl ? await land(cl, `${l}-created-opened`) : null;
            const e = await late(k, `${l}-late`); o.editNotice = letter(await first(mail(c.u[k]), e.since, /changed/i));
            await openWf(a, s); await open(a, c.name[k], 'remind'); const r = await send(a, 'remind', `${l}-remind`); const rm = await first(mail(c.u[k]), r.since); o.reminder = letter(rm); o.reminderOpened = rm && await land(reviewLink(rm), `${l}-reminder-opened`);
        };
        await sect('off', async (o) => { await run(o, 'off', 'rA', 'Nora'); });
        await sect('on', async (o) => { o.setup = await set(mg, c.J, {key: true}, 'on-setup'); await run(o, 'on', 'rB', 'Nils'); });
        await sect('enrolled on', async (o) => {
            await other(a, s, 'enroll', async (f) => { const b = f.locator('input.ui-autocomplete-input').first(); await b.click(); await b.pressSequentially('Uma', {delay: 60}); const li = a.page.locator('.ui-autocomplete li:visible').filter({hasText: 'Uma Userly'}).first(); await li.waitFor({timeout: T}); await li.click(); await sleep(600); });
            const x = await submit(a, 'enrolled'); o.answer = x.answer.status; const m = await first(mail(c.u.uE), x.t0); o.letter = letter(m); o.opened = m && await land(reviewLink(m), 'enrolled-opened');
        });
        await sect('resend on', async (o) => { await openWf(a, s); await open(a, c.name.rD, 'resend'); const r = await send(a, 'resend', 'resent'); const m = await first(mail(c.u.rD), r.since); o.letter = letter(m); o.opened = m && await land(reviewLink(m), 'resent-opened'); });
        await sect('reinstate on', async (o) => { // a request answered, cancelled, then taken back
            const add = await addNow(a, s, c.name.rE, 'reinstate-add'); const v = await reviewer(c, 'rE', s); await v.wizard.accept(); await v.close(); await openWf(a, s); await R.item(a, c.name.rE, 'Cancel Reviewer'); const f = a.page.locator('form#unassignReviewerForm'); await f.locator('.tox-tinymce').waitFor({timeout: T}); await idle(a.page); await sleep(1200); await f.getByRole('button', {name: 'Cancel Reviewer', exact: true}).click(); await f.waitFor({state: 'hidden', timeout: T}); await sleep(800); o.cancelled = letter(await first(mail(c.u.rE), add.since, /cancel/i));
            await openWf(a, s); await open(a, c.name.rE, 'reinstate'); const r = await send(a, 'reinstate', 'reinstated'); o.letter = letter(await first(mail(c.u.rE), r.since));
        });
    });

    // ========================================================================================= suggest
    if (on('suggest')) await part('suggest', async () => {
        const c = await context('g', {...STAFF, rS: rev('Spare')}); const draft = (k) => app.api.createSubmission({tag: `${c.J}${k}`, context: c.J, submitter: c.u.au, title: `Draft ${k} ${c.J}`, submitted: false}).then((r) => r.submissionId); const d1 = await draft('d1');
        const mg = await actor(c.u.mg, c.J), au = await actor(c.u.au, c.J); const {ReviewerSuggestionStep, SuggestedReviewersPanel} = page_('ReviewerSuggestionPages.js'); const S = new ReviewerSuggestionStep(au.page);
        await sect('off', async (o) => { o.wizard = await wizard(au, c.J, d1, 'off-wizard'); o.headings = await walkTo(au, 'Review'); o.reviewBlocks = await au.page.locator('.submissionWizard__reviewPanel h3').allInnerTexts(); o.snap = (await snap(au, 'off-review')).name; });
        let d2; await sect('on', async (o) => {
            o.setup = await set(mg, c.J, {suggest: true}, 'on-setup'); o.wizard = await wizard(au, c.J, d1, 'on-wizard'); o.headings = await walkTo(au, 'Reviewer Suggestions'); await S.addButton().waitFor({timeout: T}); const s1 = await snap(au, 'on-step'); o.step = flat(s1.s.text.main, 900);
            let w = await S.openAdd(); o.window = flat(await w.dialog().innerText(), 600); await w.givenName().fill('Lost'); const t0 = Date.now(); await w.close(); o.leftUnsaved = {asked: au.since(t0).dialogs, entries: (await S.entries().allInnerTexts()).map((x) => flat(x, 80))};
            w = await S.openAdd(); await w.fill({givenName: 'Petra', familyName: 'Proposed', email: `${c.J}petra@mail.test`, affiliation: 'Uni Test', reason: 'Knows the field.'}); await w.save(); await idle(au.page); o.entries = (await S.entries().allInnerTexts()).map((x) => flat(x, 120)); o.after = await walkTo(au, 'Review'); o.block = flat(await S.reviewBlock().innerText().catch(() => null), 300); o.snap = (await snap(au, 'on-review')).name;
            await wizard(au, c.J, d1, 'on-reopened'); await walkTo(au, 'Reviewer Suggestions'); o.reloaded = (await S.entries().allInnerTexts()).map((x) => flat(x, 120)); d2 = await draft('d2');
        });
        const sug = [{givenName: 'Quentin', familyName: 'Proposed', email: `${c.J}quentin@mail.test`}];
        const sub = await submission(c, 'sub', {decisions: [], participants: TEAM(c), reviewerSuggestions: sug}).catch((e) => { fact('sub FAILED', flat(e.message, 300)); }); const inR = await submission(c, 'inr', {participants: TEAM(c), reviewRounds: [RR({reviewers: []})], reviewerSuggestions: sug});
        const eyes = async (o, l) => { for (const lv of ['mg', 'ed', 'se']) { const a = await actor(c.u[lv], c.J); const P = new SuggestedReviewersPanel(a.page); const e = {}; for (const [k, s] of [['submission', sub], ['review', inR]]) if (s) { await a.page.goto(`/index.php/${c.J}/user/profile`); await a.page.goto(`/index.php/${c.J}/dashboard/editorial?workflowSubmissionId=${s.id}`); await a.page.getByRole('heading', {name: /^Workflow:/}).first().waitFor({timeout: T}); await idle(a.page); await sleep(1500); e[k] = {panel: await P.heading().count(), rows: (await P.rows().allInnerTexts().catch(() => [])).slice(0, 3).map((x) => flat(x, 100)), snap: (await snap(a, `${l}-${lv}-${k}`)).name}; }
            await openWf(a, inR); await openAdd(a); e.addReviewer = {list: await K.win(a).locator('.reviewer-sugestions-list').count(), text: flat(await K.win(a).locator('.reviewer-sugestions-list').first().innerText({timeout: 2000}).catch(() => null), 300), snap: (await snap(a, `${l}-${lv}-add`)).name}; await leave(a, 'close', 'accept', `${l}-${lv}-add-left`); await a.close(); o[lv] = e; } };
        await sect('editors on', async (o) => { await eyes(o, 'eyes-on'); });
        await sect('off again', async (o) => { o.setup = (await set(mg, c.J, {suggest: false}, 'off2-setup')).after.ticked; o.d1 = await wizard(au, c.J, d1, 'off2-wizard-d1'); o.d2 = await wizard(au, c.J, d2, 'off2-wizard-d2'); o.headings = await walkTo(au, 'Review'); await eyes(o, 'eyes-off'); });
    });

    // ========================================================================================= min
    if (on('min')) await part('min', async () => {
        const c = await context('n', {...STAFF, rA: rev('Ada'), rB: rev('Ben')}); const s = await inReview(c, 's', [['rA', 'accepted'], ['rB', 'accepted']]); const mg = await actor(c.u.mg, c.J), a = await actor(c.u.ed, c.J);
        const authorBox = async (l) => { const v = await actor(c.u.au, c.J); await v.page.goto(`/index.php/${c.J}/dashboard/mySubmissions?workflowSubmissionId=${s.id}`); await v.page.getByRole('heading', {name: /^Workflow:/}).first().waitFor({timeout: T}); await idle(v.page); await sleep(800); const o = {box: await box(v), snap: (await snap(v, `${l}-author`)).name}; await v.close(); return o; };
        const by = async (l) => { const v = await actor(c.u.se, c.J); const o = (await state(v, s, `!${l}-se`)); await v.close(); return {se: o.reloaded, author: await authorBox(l)}; };
        await sect('at 0', async (o) => { o.ed = await state(a, s, '!m0'); Object.assign(o, await by('m0')); });
        await sect('at 1, two accepted', async (o) => { o.setup = await set(mg, c.J, {minimum: 1}, 'm1-setup'); o.ed = await state(a, s, '!m1-accepted'); Object.assign(o, await by('m1-accepted')); });
        await sect('one submitted', async (o) => { o.review = await R.review(c, 'rA', s, {author: 'Sound work.'}); o.ed = await state(a, s, '!m1-submitted'); });
        await sect('read, left by Cancel', async (o) => { await R.open(a, c.name.rA, 'read'); o.window = (await R.read(a)).title; await snap(a, 'm1-read-window'); await R.leave(a, 'cancel'); o.ed = await state(a, s, 'm1-read-cancelled'); o.buttons = await R.row(a, c.name.rA); });
        await sect('read, left by Close', async (o) => { await R.open(a, c.name.rA, 'read'); await R.leave(a, 'close'); o.ed = await state(a, s, 'm1-read-closed'); });
        await sect('confirmed', async (o) => { await R.open(a, c.name.rA, 'read'); o.confirm = await R.confirm(a, 'm1-confirm'); o.ed = await state(a, s, 'm1-confirmed'); o.row = await R.row(a, c.name.rA); Object.assign(o, await by('m1-confirmed')); });
        await sect('reverted', async (o) => { await openWf(a, s); await R.revert(a, c.name.rA, 'm1-revert'); o.ed = await state(a, s, 'm1-reverted'); });
        await sect('confirmed again, thanked', async (o) => { await R.open(a, c.name.rA, 'read'); await R.confirm(a, 'm1-confirm2'); o.thank = await R.thank(a, c.name.rA, 'm1-thank'); o.ed = await state(a, s, 'm1-thanked'); });
        await sect('at 2, one of two', async (o) => { o.setup = (await set(mg, c.J, {minimum: 2}, 'm2-setup')).after.numReviewsPerSubmission; o.ed = await state(a, s, '!m2-one'); Object.assign(o, await by('m2-one')); });
        await sect('no review, confirmed', async (o) => { await openWf(a, s); o.menu = await menu(a, c.name.rB); await R.open(a, c.name.rB, 'menu'); o.window = (await R.read(a)).title; if (isOMP) { o.refused = await R.confirm(a, 'm2-noreview-refused'); o.uploaded = (await R.upload(a, 'emailed-review.txt')).steps.length; } o.confirm = await R.confirm(a, 'm2-noreview-confirm'); o.ed = await state(a, s, 'm2-noreview'); o.row = await R.row(a, c.name.rB); Object.assign(o, await by('m2-noreview')); });
        await sect('back at 0', async (o) => { o.setup = (await set(mg, c.J, {minimum: 0}, 'm00-setup')).after.numReviewsPerSubmission; o.ed = await state(a, s, '!m00'); });
    });

    // ========================================================================================= mincases
    if (on('mincases')) await part('mincases', async () => {
        const c = await context('q', {...STAFF, rA: rev('Ada'), rB: rev('Ben'), rC: rev('Cleo'), ...(isOMP ? {iA: rev('Ina', 'Innerly', 'internalReviewer'), iB: rev('Ivo', 'Innerly', 'internalReviewer')} : {})}, {review: {numReviewsPerSubmission: 2}}); const ok = ['completed', {confirmed: true}], a = await actor(c.u.ed, c.J);
        const CASES = {
            none: [], 'one confirmed alone': [['rA', ...ok]], 'confirmed and declined': [['rA', ...ok], ['rB', 'declined']], 'confirmed and invited': [['rA', ...ok], ['rB']], 'confirmed and accepted': [['rA', ...ok], ['rB', 'accepted']], 'confirmed and submitted': [['rA', ...ok], ['rB', 'completed']],
            'two submitted': [['rA', 'completed'], ['rB', 'completed']], 'two confirmed': [['rA', ...ok], ['rB', ...ok]], 'two confirmed, one accepted': [['rA', ...ok], ['rB', ...ok], ['rC', 'accepted']], 'two confirmed, one submitted': [['rA', ...ok], ['rB', ...ok], ['rC', 'completed']], 'all declined': [['rA', 'declined'], ['rB', 'declined']],
        };
        const S = {}; for (const [n, l] of Object.entries(CASES)) { S[n] = await inReview(c, `c${Object.keys(S).length}`, l); await sect(n, async (o) => Object.assign(o, await state(a, S[n], `!${n.replace(/\W+/g, '')}`))); }
        await sect('two rounds', async (o) => { const s = await submission(c, 'rr', {participants: TEAM(c), reviewRounds: [RR({reviewers: ask(c, [['rA', ...ok], ['rB', ...ok]])}), RR({reviewers: ask(c, [['rC', 'accepted']])})]}); o.round2 = await state(a, s, '!round2'); o.round1 = await state(a, s, '!round1', s.rounds[0]); });
        await sect('overdue', async (o) => { const s = S['confirmed and accepted']; await openWf(a, s); await open(a, c.name.rB, 'edit'); await type(a, 'edit', 'responseDueDate', day(-9)); await type(a, 'edit', 'reviewDueDate', day(-2)); await send(a, 'edit', 'overdue-edit'); o.ed = await state(a, s, 'overdue'); });
        await sect('revisions requested', async (o) => { for (const [k, l] of [['met', [['rA', ...ok], ['rB', ...ok]]], ['unmet', [['rA', ...ok]]]]) { const s = await submission(c, `v${k}`, {decisions: [...SEND, 'requestRevisions'], participants: TEAM(c), reviewRounds: [RR({reviewers: ask(c, l)})]}); o[k] = await state(a, s, `!revisions-${k}`); } });
        const LABELS = ['Request Revisions', 'Accept Submission', 'Create New Review Round', 'Cancel Review Round', 'Decline Submission', ...(isOMP ? ['Send to External Review', 'Accept and Skip Review'] : [])];
        const press = async (o, s, who = a) => { await openWf(who, s); const there = []; for (const l of LABELS) if (await who.page.getByRole('button', {name: l, exact: true}).count()) there.push(l); o.offered = there;
            for (const l of there) { await openWf(who, s); await who.page.getByRole('button', {name: l, exact: true}).first().click(); await sleep(1500); const nx = who.page.getByRole('dialog').filter({hasText: 'Require New Review Round'}).getByRole('button', {name: 'Next', exact: true}); if (await nx.count()) { await nx.first().click(); await sleep(1500); } await idle(who.page);
                const d = who.page.getByRole('dialog', {name: /Minimum Confirmed Reviews/}); const e = {asks: await d.count() ? flat(await d.innerText(), 300) : null, at: who.page.url().replace(/^.*index\.php\/[^/]+/, '').replace(/&ret=.*/, ''), snap: (await snap(who, `press-${s.id}-${l.replace(/\W/g, '')}`)).name}; if (e.asks) { await d.getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(900); e.afterCancel = who.page.url().replace(/^.*index\.php\/[^/]+/, ''); } o[l] = e; } };
        await sect('decisions, one of two', async (o) => { await press(o, S['confirmed and accepted']); });
        await sect('decisions, two of two', async (o) => { await press(o, S['two confirmed']); });
        await sect('a declined request, confirmed', async (o) => { const s = S['confirmed and declined']; await openWf(a, s); await R.open(a, c.name.rB, 'menu'); if (isOMP) o.uploaded = (await R.upload(a, 'emailed-review.txt')).steps.length; o.confirm = await R.confirm(a, 'declined-confirm'); o.ed = await state(a, s, 'declined-confirmed'); });
        await sect('dashboard', async (o) => { await a.page.goto(`/index.php/${c.J}/dashboard/editorial?currentViewId=active`); await idle(a.page); await sleep(900); const rows = await a.page.locator('main table tbody tr, #app-main table tbody tr').allInnerTexts(); for (const n of ['one confirmed alone', 'two confirmed', 'confirmed and accepted']) o[n] = flat(rows.find((r) => r.includes(S[n].title)), 300); o.snap = (await snap(a, 'dashboard')).name; });
        await sect('decisions, continued', async (o) => { const s = S['confirmed and accepted']; await openWf(a, s); await a.page.getByRole('button', {name: 'Accept Submission', exact: true}).first().click(); const d = a.page.getByRole('dialog', {name: /Minimum Confirmed Reviews/}); await d.waitFor({timeout: T}); await d.getByRole('button', {name: 'Yes, Continue', exact: true}).click(); await a.page.waitForURL(/decision\/record/, {timeout: T}); await idle(a.page); o.at = a.page.url().replace(/^.*index\.php\/[^/]+/, '').replace(/&ret=.*/, ''); o.snap = (await snap(a, 'continued')).name; });
        await sect('decisions at 0', async (o) => { const mg = await actor(c.u.mg, c.J); o.setup = (await set(mg, c.J, {minimum: 0}, 'zero-setup')).after.numReviewsPerSubmission; await press(o, S['confirmed and accepted']); await set(mg, c.J, {minimum: 2}, 'two-setup'); await mg.close(); });
        if (isOMP) await sect('internal', async (o) => { const s1 = await internal(c, 'i1', [['iA', ...ok]]), s2 = await internal(c, 'i2', [['iA', ...ok], ['iB', ...ok]]), s3 = await internal(c, 'i3', [['iA', 'accepted']]); for (const [k, s] of Object.entries({one: s1, two: s2, accepted: s3})) o[k] = await state(a, s, `!internal-${k}`); o.press = {}; await press(o.press, s1); });
    });

    // ========================================================================================= clock
    /** Every message a mailbox had since `t`, in short. */
    const inbox = async (u, t, x = {}) => (await mails(mail(u), t, {wait: 0, ...x})).map(letter);
    if (on('clock')) await part('clock', async () => {
        const N = ['p5', 'p4', 'p3', 'p1', 'p0', 'm1n', 'm2n', 'm9n', 'm2r', 'm1r', 'm2h', 'm9r']; const people = {...STAFF}; for (const k of N) { people[`u${k}`] = rev(`U${k}`, 'Unanswered'); people[`a${k}`] = rev(`A${k}`, 'Accepted'); }
        for (const k of ['dec', 'can', 'sub']) people[k] = rev(k, 'Closed'); for (const k of ['rev', 'old', 'dcl', 'cop', 'pub', ...(isOMP ? ['mvd'] : [])]) people[`x${k}`] = rev(`X${k}`, 'Elsewhere'); if (isOMP) people.iu = rev('Iu', 'Innerly', 'internalReviewer');
        const DAYS = {numDaysBeforeReviewResponseReminderDue: 4, numDaysAfterReviewResponseReminderDue: 2, numDaysBeforeReviewSubmitReminderDue: 4, numDaysAfterReviewSubmitReminderDue: 2};
        const c = await context('c', people, {review: DAYS}); const s = await inReview(c, 's', [...N.map((k) => [`u${k}`]), ...N.map((k) => [`a${k}`, 'accepted']), ['dec', 'declined'], ['can'], ['sub', 'completed']]);
        const X = {}; X.xrev = await submission(c, 'xrev', {decisions: [...SEND, 'requestRevisions'], reviewRounds: [RR({reviewers: ask(c, [['xrev']])})]}); X.xold = await submission(c, 'xold', {reviewRounds: [RR({reviewers: ask(c, [['xold']])}), RR({reviewers: []})]}); X.xdcl = await submission(c, 'xdcl', {decisions: [...SEND, 'decline'], reviewRounds: [RR({reviewers: ask(c, [['xdcl']])})]}); X.xcop = await submission(c, 'xcop', {decisions: [...SEND, 'accept'], reviewRounds: [RR({reviewers: ask(c, [['xcop']])})]});
        if (isOMP) { X.iu = await internal(c, 'iu', [['iu']]); X.xmvd = await submission(c, 'xmvd', {decisions: ['sendInternalReview', 'sendExternalReview'], reviewRounds: [{stage: 'internal', reviewers: ask(c, [['iu']])}, RR({reviewers: []})]}).catch((e) => { fact('xmvd FAILED', flat(e.message, 300)); }); }
        const few = {...STAFF, uA: rev('Uma'), aA: rev('Abe')}; const F = {}; for (const [k, r] of [['none', {}], ['keyed', {numDaysBeforeReviewResponseReminderDue: 14, numDaysBeforeReviewSubmitReminderDue: 14, reviewerAccessKeysEnabled: true}], ['full', {numDaysBeforeReviewResponseReminderDue: 14, numDaysBeforeReviewSubmitReminderDue: 14}]]) { const x = await context(k[0] + 'x', few, {review: r}); F[k] = {c: x, s: await inReview(x, 's', [['uA'], ['aA', 'accepted']])}; }
        const W = await own([c.id, ...Object.values(F).map((f) => f.c.id)]);
        try {
            await sect('stored by the seed', async (o) => { o.dates = W.dates(s, c.u.up5); });
            const at = {p5: 5, p4: 4, p3: 3, p1: 1, p0: 0, m1n: -1, m2n: -2, m9n: -9, m2r: -2, m1r: -1, m2h: -2, m9r: -9}; const told = {m2r: -5, m1r: -5, m9r: -13, m2h: -1};
            for (const k of N) { W.when(s, c.u[`u${k}`], {date_response_due: at[k], date_due: 20, ...(k in told ? {date_reminded: told[k]} : {})}); W.when(s, c.u[`a${k}`], {date_response_due: -15, date_due: at[k], ...(k in told ? {date_reminded: told[k]} : {})}); }
            for (const k of ['dec', 'can', 'sub']) W.when(s, c.u[k], {date_response_due: 3, date_due: 3}); W.O.db(`update review_assignments set cancelled=1 where submission_id=${s.id} and reviewer_id=(select user_id from users where username='${c.u.can}')`);
            for (const [k, x] of Object.entries(X)) if (x) W.when(x, c.u[k === 'xmvd' ? 'iu' : k], {date_response_due: 3, date_due: 20}); for (const f of Object.values(F)) { W.when(f.s, f.c.u.uA, {date_response_due: 12, date_due: 20}); W.when(f.s, f.c.u.aA, {date_response_due: 1, date_due: 14}); }
            const got = async (t) => { const o = {}; for (const k of N) for (const w of ['u', 'a']) o[`${w}${k}`] = (await inbox(c.u[`${w}${k}`], t)).map((m) => m.subject); for (const k of ['dec', 'can', 'sub', ...Object.keys(X).filter((x) => x !== 'xmvd')]) o[k] = (await inbox(c.u[k], t)).map((m) => m.subject); for (const [k, f] of Object.entries(F)) for (const u of ['uA', 'aA']) o[`${k} ${u}`] = (await inbox(f.c.u[u], t)).map((m) => m.subject); return o; };
            const t1 = new Date(Date.now() - 1000);
            await sect('before the run', async (o) => { await sleep(3000); o.mails = await got(t1); });
            await sect('first run', async (o) => { o.run = W.run(); await sleep(4000); o.mails = await got(t1); });
            await sect('letters', async (o) => { for (const [k, f] of Object.entries(F)) for (const u of ['uA', 'aA']) o[`${k} ${u}`] = await inbox(f.c.u[u], t1); o.beforeUnanswered = (await inbox(c.u.up3, t1))[0]; o.afterUnanswered = (await inbox(c.u.um9r, t1))[0]; o.beforeAccepted = (await inbox(c.u.ap3, t1))[0]; o.afterAccepted = (await inbox(c.u.am9r, t1))[0]; });
            await sect('keyed links opened', async (o) => { for (const u of ['uA', 'aA']) { const m = (await mails(mail(F.keyed.c.u[u]), t1, {wait: 0}))[0]; o[u] = m && await W.O.land(reviewLink(m), `keyed-${u}`, W.S.app); const p = (await mails(mail(F.full.c.u[u]), t1, {wait: 0}))[0]; o[`plain ${u}`] = p && await W.O.land(reviewLink(p), `plain-${u}`, W.S.app); } });
            await sect('second run, the same day', async (o) => { const t = new Date(Date.now() - 200); o.run = W.run(); await sleep(3000); o.mails = await got(t); });
            await sect('a day later', async (o) => { for (const k of N) { W.pass(s, c.u[`u${k}`], 1); W.pass(s, c.u[`a${k}`], 1); } const t = new Date(Date.now() - 200); o.run = W.run(); await sleep(3000); const m = await got(t); o.mails = Object.fromEntries(Object.entries(m).filter(([, v]) => v.length)); });
            await sect('six days later', async (o) => { for (const k of N) { W.pass(s, c.u[`u${k}`], 5); W.pass(s, c.u[`a${k}`], 5); } const t = new Date(Date.now() - 200); o.run = W.run(); await sleep(3000); const m = await got(t); o.mails = Object.fromEntries(Object.entries(m).filter(([, v]) => v.length)); const t2 = new Date(Date.now() - 200); o.again = W.run(); await sleep(3000); const m2 = await got(t2); o.againMails = Object.fromEntries(Object.entries(m2).filter(([, v]) => v.length)); });
            await sect('the schedule', async (o) => { const x = kit.cli(W.S.app, 'lib/pkp/tools/scheduler.php', ['list']); o.line = (x.stdout + x.stderr).split('\n').filter((l) => /ReviewReminder/.test(l)).map((l) => flat(l, 200)); o.config = require('fs').readFileSync(app.configFile, 'utf8').split('\n').filter((l) => /^(task_runner|job_runner) *=/.test(l)); });
        } finally { await W.close(); }
    });

    // ========================================================================================= hand
    if (on('hand')) await part('hand', async () => {
        const K5 = ['on', 'today', 'late', 'ext', 'never']; const people = {...STAFF}; for (const k of K5) { people[`u${k}`] = rev(`U${k}`, 'Unanswered'); people[`a${k}`] = rev(`A${k}`, 'Accepted'); }
        const c = await context('h', people); const s = await inReview(c, 's', [...K5.map((k) => [`u${k}`]), ...K5.map((k) => [`a${k}`, 'accepted'])]); const W = await own([c.id]); const {O} = W;
        try {
            const mg = await O.actor(c.u.mg, c.J), a = await O.actor(c.u.ed, c.J); const both = (f) => K5.map((k) => [`u${k}`, `a${k}`]).flat().filter(f || (() => true));
            await sect('Setup, "After" alone', async (o) => { o.setup = await O.set(mg, c.J, {sliders: {1: 1, 3: 1}}, 'after-setup'); });
            await sect('dates set in "Edit"', async (o) => { // on schedule, due today, late: typed in the row's own window
                const at = {on: 5, today: 0, late: -2, ext: -2, never: -3};
                for (const u of both()) { const d = at[u.slice(1)]; await O.openWf(a, s); await O.open(a, c.name[u], 'edit'); await O.type3(a, 'edit', 'responseDueDate', O.day(u[0] === 'u' ? d : Math.min(d, -9))); await O.type3(a, 'edit', 'reviewDueDate', O.day(u[0] === 'u' ? 25 : d)); const x = await O.send(a, 'edit', `edit-${u}`); o[u] = {closed: !x.windowOpen, stored: W.dates(s, c.u[u])}; }
            });
            await sect('rows', async (o) => { await O.openWf(a, s); for (const u of both()) o[u] = {row: await O.rowText(a, c.name[u]), button: await O.rowOf(a, c.name[u]).getByRole('button', {name: 'Send Reminder', exact: true}).count()}; o.snap = (await O.snap(a, 'rows')).name; for (const u of ['uon', 'aon']) o[`menu ${u}`] = await O.menu(a, c.name[u]); });
            const t0 = new Date(Date.now() - 1000); const sent = async (t, us = both()) => { const o = {}; for (const u of us) o[u] = (await inbox(c.u[u], t)).map((m) => m.subject); return o; };
            await sect('the task, nobody reminded', async (o) => { o.run = W.run(); await sleep(3000); o.mails = await sent(t0); o.dates = Object.fromEntries(both().map((u) => [u, W.dates(s, c.u[u])])); });
            await sect('"Send Reminder"', async (o) => { for (const u of both((x) => /today|late|ext/.test(x))) { await O.openWf(a, s); if (!(await O.rowOf(a, c.name[u]).getByRole('button', {name: 'Send Reminder', exact: true}).count())) { o[u] = 'no button'; continue; } await O.open(a, c.name[u], 'remind'); const x = await O.send(a, 'remind', `remind-${u}`); o[u] = {notices: x.notices, stored: W.dates(s, c.u[u])}; } });
            await sect('extended in "Edit"', async (o) => { for (const u of ['uext', 'aext']) { await O.openWf(a, s); await O.open(a, c.name[u], 'edit'); await O.type3(a, 'edit', u[0] === 'u' ? 'responseDueDate' : 'reviewDueDate', O.day(u[0] === 'u' ? 5 : 30)); await O.send(a, 'edit', `extend-${u}`); o[u] = {row: await O.rowText(a, c.name[u]), stored: W.dates(s, c.u[u])}; } });
            await sect('the task, days later', async (o) => { const t = new Date(Date.now() - 200); o.sameDay = W.run(); await sleep(2500); o.sameDayMails = await sent(t); for (const u of both()) W.pass(s, c.u[u], 4); const t2 = new Date(Date.now() - 200); W.run(); await sleep(2500); o.four = await sent(t2); for (const u of both()) W.pass(s, c.u[u], 30); const t3 = new Date(Date.now() - 200); W.run(); await sleep(2500); o.thirtyFour = await sent(t3); o.dates = Object.fromEntries(both().map((u) => [u, W.dates(s, c.u[u])])); });
            await sect('told', async (o) => { await O.openWf(a, s); o.never = await O.history(a, c.name.unever, 'history-never'); o.hand = await O.history(a, c.name.ulate, 'history-hand'); o.ext = await O.history(a, c.name.uext, 'history-ext'); o.log = (await O.activityLog(a, s, 'log')).rows.filter((r) => /remind|email/i.test(r)); await O.openSetup(mg, c.J); o.sliders = await O.sliderAll(mg); o.setupSnap = (await O.snap(mg, 'told-setup')).name; });
        } finally { await W.close(); }
    });

    // ========================================================================================= log
    if (on('log')) await part('log', async () => {
        const c = await context('l', {...STAFF, rA: rev('Ada'), rB: rev('Ben'), rC: rev('Cleo'), rE: rev('Eva'), rF: rev('Finn')}, {review: {numWeeksPerResponse: 1, numWeeksPerReview: 2}}); const s = await inReview(c, 's', [['rA'], ['rB', 'accepted'], ['rC']]); const s2 = await inReview(c, 'two', [['rE'], ['rF', 'accepted']]); const W = await own([c.id]); const {O} = W;
        try {
            const mg = await O.actor(c.u.mg, c.J), a = await O.actor(c.u.ed, c.J); W.O.db(`update review_assignments set cancelled=1 where submission_id=${s2.id}`); // held back until the template is changed
            const seen = async (o, l) => { await O.openWf(a, s); for (const k of ['rA', 'rB']) o[`history ${k}`] = (await O.history(a, c.name[k], `${l}-history-${k}`)).lines; const g = await O.activityLog(a, s, `${l}-log`); o.log = g.rows; o.logSnap = g.snap; };
            await sect('all at none', async (o) => { const t = new Date(Date.now() - 200); o.run = W.run(); await sleep(2500); for (const k of ['rA', 'rB']) o[k] = await inbox(c.u[k], t); await seen(o, 'none'); });
            await sect('response at 14, on screen', async (o) => { o.setup = await O.set(mg, c.J, {sliders: {0: 14}}, 'fourteen-setup'); const t = new Date(Date.now() - 200); o.run = W.run(); await sleep(3000); for (const k of ['rA', 'rB', 'rC']) o[k] = await inbox(c.u[k], t); await seen(o, 'fourteen'); o.managerLog = (await O.activityLog(mg, s, 'fourteen-log-mg')).rows.filter((r) => /remind/i.test(r)); });
            await sect('the log\'s email row', async (o) => { await O.openWf(a, s); await a.page.getByRole('button', {name: 'Activity Log', exact: true}).first().click(); const d = a.page.getByRole('dialog').filter({hasText: 'Activity Log & Notes'}).last(); await d.locator('tr.gridRow').first().waitFor({timeout: T}); await idle(a.page); const r = d.locator('tr.gridRow').filter({hasText: /email has been sent/i}); o.count = await r.count(); if (o.count) { await r.first().locator('a.show_extras').click().catch(() => {}); await sleep(600); const x = r.first().locator('xpath=following-sibling::tr[1]').getByRole('link'); o.links = await x.allInnerTexts(); if (await x.count()) { await x.first().click(); await sleep(2000); await idle(a.page); } } const sn = await O.snap(a, 'log-email'); o.snap = sn.name; o.text = flat(await a.page.locator('[role=dialog]:visible').last().innerText().catch(() => null), 700); });
            await sect('the acceptance clears it', async (o) => { const v = await O.reviewer(c, 'rA', s); await v.wizard.accept(); await v.close(); o.stored = W.dates(s, c.u.rA); await seen(o, 'accepted'); const t = new Date(Date.now() - 200); W.run(); await sleep(2500); o.responseSliderOnly = await inbox(c.u.rA, t); });
            await sect('submission at 14, on screen', async (o) => { o.setup = (await O.set(mg, c.J, {sliders: {2: 14}}, 'submit-setup')).after.sliders; const t = new Date(Date.now() - 200); o.run = W.run(); await sleep(3000); for (const k of ['rA', 'rB', 'rC']) o[k] = await inbox(c.u[k], t); await seen(o, 'submit'); });
            await sect('a hand reminder', async (o) => { await O.openWf(a, s); await O.open(a, c.name.rB, 'edit'); await O.type3(a, 'edit', 'responseDueDate', O.day(-9)); await O.type3(a, 'edit', 'reviewDueDate', O.day(-2)); await O.send(a, 'edit', 'hand-late'); W.pass(s, c.u.rB, 3); await O.openWf(a, s); o.before = (await O.history(a, c.name.rB, 'hand-before')).lines; await O.openWf(a, s); await O.open(a, c.name.rB, 'remind'); o.notices = (await O.send(a, 'remind', 'hand-sent')).notices; await seen(o, 'hand'); });
            await sect('the templates', async (o) => {
                const E = page_('EmailsPages.js'); await mg.page.goto(`/index.php/${c.J}/management/settings/workflow`); await O.landed(mg); await O.press(mg, 'emails').catch(() => {}); const l = mg.page.getByRole('link', {name: 'Add and edit templates', exact: true}).first(); o.link = await l.count(); await snap(mg, 'templates-emails-tab'); await l.click(); await mg.page.waitForURL(/manageEmails/, {timeout: T}); await idle(mg.page); o.at = mg.page.url().replace(/^.*index\.php\/[^/]+/, '');
                const M = new E.ManageEmailsPage(mg.page, c.J); for (const n of ['Review Response Overdue (Automated)', 'Review Reminder (Automated)']) { await M.goto(); const w = await M.openEmail(n); const e = {kind: w.kind, subject: await M.subjectBox().inputValue().catch(() => null), snap: (await O.snap(mg, `template-${n.replace(/\W/g, '')}`)).name}; if (w.kind === 'one') { await M.subjectBox().fill(`Edited: ${n}`); await M.saveTemplate(); } o[n] = e; }
                W.O.db(`update review_assignments set cancelled=0 where submission_id=${s2.id}`); const t = new Date(Date.now() - 200); o.run = W.run(); await sleep(3000); for (const k of ['rE', 'rF']) o[k] = await inbox(c.u[k], t);
            });
        } finally { await W.close(); }
    });
});
