// U27 "Reviewer assignment & management" on stable-3_5_0: claim check chunk K4 (the "Read Review" window on a submitted
// review; "Confirm", "Thank Reviewer", "Revert Decision"; the ORCID deposit). Spec: lines/stable-3_5_0/docs/specs/
// U27-reviewer-assignment-and-management.md: Rules 14a, 14b, 16, 23; Fields "Thank Reviewer window"; Side effects
// "Confirming a review", "Changing a recommendation", "Adding a file", "Thanking"; Settings "Competing Interests";
// register A1, A57, A60, A66 and the retired A21, A22, A23, A25, A27, A29 to A33, A39, A48, A59, A61, A63; notes v2, v12
// to v17, v22, v24.
//
// Run (the 3.5 fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U27-stable-3_5_0):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U27-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=read,view \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U27-stable-3_5_0/K4/k4.js
// PROBE_RUN names the run (s1, then s2). PART picks the parts (default all but `orcid`); every part seeds its own scratch
// context (tag prefix u27vk4), so any can run alone. OJS and OMP; OPS has no review stage (K1's part `ops` is the control).
// No assertions: the script records, the reader judges: <part>-facts-<run>-<app>.json (one key per leg; a step that
// stopped has FAILED) and the snapshots each fact names. Helpers: ./lib.js, ../K2/lib.js and the version's ReviewerPages.js.
//
//   read     Rule 14a: the window of reviews with both comments, one, none, a long one, a declared interest or none; its
//            three ways in, titles, order; every permission level; {OJS} a review without a recommendation
//   form     Rule 14a, A57: a review on a form with every item type, a drop-down left blank; the item window's "Required"
//            box; the PDF and XML exports
//   view     Rule 14a: the row after opening and leaving, at once and later; "Revert Decision" and opening again; the window
//            opened before the review came; a star pressed early (A21); the popover left quickly (A32)
//   files    Rule 14b "Reviewer Files": columns, arrow, "Upload File" at each step, "Delete", the log, every level; a file
//            added to an accepted request, read on the reviewer's step 3
//   rec      Rule 14b: {OJS} "Recommendation", the rating, every way out, "Choose One"
//   confirm  Rules 14b, 16, A27, A66: "Confirm" once and again, "Revert Decision", "Thank Reviewer" sent and skipped, the
//            activity log and the reviewer's tasks at each step; then the round of it as every other level
//   roles    Actors "Manage an assignment" (v2): a file, {OJS} a recommendation, three stars and "Confirm" by every level
//   request  A60: the request behind "Confirm" sent by hand with a recommendation the window does not list
//   policy   Settings "Competing Interests": the policy emptied; a journal made on "Create Journal"
//   int      {OMP} the window, "Confirm", "Revert Decision" and "Thank Reviewer" on the Internal Review stage
//   letter   Fields "Thank Reviewer window": the message rewritten and left by every way out, sent rewritten, sent emptied
//   early    A61: an upload left at step 1 by its "Close" and by its "Cancel", the list behind it read for 20 seconds
//   orcid    Rule 23, A1: the menu entry in every state, pressed; "Confirm" and the deposit. On ownServer(), with the
//            stand-in for ORCID of ../../U04-stable-3_5_0/K4/orcid-stub.js (its files in STUB_DIR, default
//            .reports/U27-stable-3_5_0/orcid-stub; port STUB_PORT, default 8740 ojs, 8741 omp): the lock is needed for
//            the seeding and the copy only.
'use strict';
const fs = require('fs');
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const makeLib = require('./lib');

const PARTS = (process.env.PART || 'read,form,view,files,rec,confirm,roles,request,policy,int,letter,early').split(',');
const on = (p) => PARTS.includes(p);
const REPO = path.resolve(__dirname, '../../../../../../..');

kit.forEachApp(async (app) => {
    if (app.name === 'ops') { console.log('[k4 ops] no review stage: see K1, part ops'); return; }
    const K = makeLib(app);
    const {isOMP, T, sect, part, actor, submission, openWf, snap, row, menu, both, open, press, ready, read, slim, look, leave, confirm, RF, RW, upload, revert, thank, history, log4, popover, review, wizard, assignment, tasksOf, mails, brief, mail, flat, sleep, idle, RR} = K;
    const isOJS = !isOMP;
    const REV = ['externalReviewer'];
    const rev = (g, more) => [g, 'Reader', REV, more];
    const STAFF = {mg: ['Mara', 'Manager', ['manager']], ed: ['Edda', 'Editor', ['editor']], se: ['Sela', 'Section', ['sectionEditor']], ...(isOJS ? {ge: ['Gus', 'Guest', ['guestEditor']]} : {}), fc: ['Fern', 'Funding', ['funding']], au: ['Ada', 'Author', ['author']]};
    const TEAM = (c) => [{username: c.u.ed, role: 'editor'}, {username: c.u.se, role: 'sectionEditor'}, ...(isOJS ? [{username: c.u.ge, role: 'guestEditor'}] : []), {username: c.u.fc, role: 'funding'}];
    const OTHERS = ['mg', 'admin', 'se', ...(isOJS ? ['ge'] : []), 'fc'];
    const people = (c, list) => list.map(([k, status = 'invited', more = {}]) => ({username: c.u[k], status, ...more}));
    const rec = (r) => (isOJS ? {recommendation: r} : {});
    const names = (list) => Object.fromEntries(list.map((g, i) => [`r${String.fromCharCode(65 + i)}`, rev(g)]));
    const G = ['Ada', 'Ben', 'Cleo', 'Dan', 'Eva', 'Finn', 'Gil', 'Hana', 'Ira', 'Jon', 'Kim', 'Lea', 'Max', 'Nia'].map((x) => `${x}la`);
    const viewFor = (k) => (['mg', 'admin'].includes(k) ? 'active' : 'assigned-to-me');

    // ========================================================================================= read
    if (on('read')) await part('read', async () => {
        const c = await K.context('r', {...STAFF, ...names(G.slice(0, 9))}, {review: {competingInterests: '<p>Declare your interests.</p>'}});
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, [['rA'], ['rB'], ['rC'], ['rD'], ['rE'], ['rF', 'completed', rec('seeComments')], ['rG'], ['rH', 'accepted']])})]});
        const LONG = Array.from({length: 40}, (_, i) => `Remark ${i + 1}: the argument of this section needs a source and a clearer table.`).join(' ');
        await sect('w-both', async (o) => Object.assign(o, await review(c, 'rA', s, {interests: 'I advise the publisher.', author: 'A clear argument.', priv: 'The methods need a second look.', file: 'reviewer-notes.txt', rec: 'Resubmit Elsewhere'})));
        await sect('w-author-only', async (o) => Object.assign(o, await review(c, 'rB', s, {interests: 'none', author: 'Only for both of you.'})));
        await sect('w-editor-only', async (o) => Object.assign(o, await review(c, 'rC', s, {interests: 'none', priv: 'Only for the editor.', thenFile: 'editor-only.txt'})));
        await sect('w-none', async (o) => Object.assign(o, await review(c, 'rD', s, {interests: 'none', thenFile: 'no-comment.txt'})));
        await sect('w-long', async (o) => Object.assign(o, await review(c, 'rE', s, {interests: 'none', author: LONG})));
        const a = await actor(c.u.ed, c.J); const N = c.name;
        await sect('popover-unread', async (o) => { // the first opening of a submitted review, from the dashboard
            const p = await popover(a, s, N.rB, 'assigned-to-me'); o.before = {of: p.of, text: p.text, buttons: p.buttons}; await snap(a, 'popover-unread'); await p.button.click(); await ready(a); const r = await read(a); o.window = r; o.snap = (await snap(a, 'popover-window')).name; o.left = await leave(a, 'cancel'); await snap(a, 'popover-left');
            const q = await popover(a, s, N.rB, 'assigned-to-me'); o.after = {text: q.text, buttons: q.buttons}; await openWf(a, s); o.row = await row(a, N.rB);
        });
        await sect('button', async (o) => { await openWf(a, s); o.rowBefore = await row(a, N.rA); Object.assign(o, await look(a, N.rA, 'read', 'read-button')); o.row = await row(a, N.rA); });
        await sect('menu', async (o) => { await openWf(a, s); o.entries = await menu(a, N.rA); Object.assign(o, await look(a, N.rA, 'menu', 'read-menu')); });
        for (const [k, l] of [['rB', 'author-only'], ['rC', 'editor-only'], ['rD', 'none'], ['rF', 'seeded']]) await sect(l, async (o) => { await openWf(a, s); if (!(await row(a, N[k])).text.match(/Submitted|Viewed/)) { o.row = await row(a, N[k]); return; } Object.assign(o, await look(a, N[k], 'read', `read-${l}`)); });
        await sect('long', async (o) => { await openWf(a, s); await open(a, N.rE, 'read'); const r = await read(a); o.fold = r.fold; o.snap = (await snap(a, 'read-long')).name; const h = () => RF(a).locator('.pkp_controllers_revealMore').first().evaluate((e) => ({box: e.clientHeight, text: e.scrollHeight})); o.folded = await h(); const m = RF(a).locator('.revealMoreButton').first(); if (await m.isVisible()) { await m.click(); await sleep(800); o.unfolded = await h(); o.after = (await read(a)).fold; o.stillOpen = await K.isOpenR(a); await snap(a, 'read-long-more'); } if (o.stillOpen !== false) o.left = await leave(a, 'close'); });
        await sect('popover-others', async (o) => { // a viewed review, a confirmed one, a request with no review
            await openWf(a, s); await open(a, N.rF, 'menu'); await confirm(a, 'confirm-rF');
            for (const [k, l] of [['rA', 'viewed'], ['rF', 'complete'], ['rG', 'unanswered'], ['rH', 'accepted']]) { const p = await popover(a, s, N[k], 'assigned-to-me'); o[l] = {text: p.text, buttons: p.buttons}; await snap(a, `popover-${l}`); if (p.buttons.length) { await p.button.click(); await ready(a); const r = await read(a); o[l].window = {title: r.title, rec: r.rec, stars: r.stars, lines: r.lines.slice(0, 14)}; await leave(a, 'cancel'); } }
        });
        if (isOJS) await sect('no-recommendation', async (o) => { await openWf(a, s); await open(a, N.rG, 'menu'); await confirm(a, 'confirm-rG'); Object.assign(o, await look(a, N.rG, 'menu', 'read-no-recommendation')); });
        await a.close();
        for (const k of OTHERS) await sect(`by-${k}`, async (o) => { const x = await actor(c.u[k], c.J); await openWf(x, s); o.row = await row(x, N.rA); Object.assign(o, await look(x, N.rA, 'read', `read-by-${k}`)); const p = await popover(x, s, N.rA, viewFor(k)).catch((e) => ({text: `failed: ${flat(e.message, 100)}`, buttons: []})); o.popover = {text: p.text, buttons: p.buttons}; await x.close(); });
    });

    // ========================================================================================= form
    if (on('form')) await part('form', async () => {
        const items = [{question: {en: 'Is the title clear?'}, description: {en: 'Judge the title alone.'}, type: 'smalltextfield', required: true}, {question: {en: 'Name a missing source'}, type: 'textfield'}, {question: {en: 'What should change?'}, type: 'textarea'},
            {question: {en: 'Which parts are weak?'}, type: 'checkboxes', options: ['Methods', 'Results', 'Discussion']}, {question: {en: 'Is it original?'}, type: 'radiobuttons', options: ['Yes', 'No']}, {question: {en: 'How long should it be?'}, type: 'dropdownbox', options: ['Much shorter', 'The same', 'Longer']},
            {question: {en: 'How good is the language?'}, type: 'dropdownbox', options: ['Poor', 'Fair', 'Good']}, {question: {en: 'A word for the editor'}, type: 'smalltextfield', included: false}];
        const FORM = 'Full form';
        const c = await K.context('f', {...STAFF, ...names(G.slice(0, 4))}, {reviewForms: [{title: {en: FORM}, description: {en: 'Please answer every question you can.'}, elements: items}, {title: {en: 'Easy form'}, elements: items.slice(1, 7)}]});
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, [['rA', 'accepted', {reviewForm: FORM}], ['rB', 'accepted', {reviewForm: FORM}], ['rC', 'accepted', {reviewForm: 'Easy form'}], ['rD', 'completed']])})]});
        const N = c.name; const stored = (k) => K.db(`select e.seq, e.element_type, r.response_type, r.response_value from review_form_elements e left join review_form_responses r on r.review_form_element_id=e.review_form_element_id and r.review_id=(select ra.review_id from review_assignments ra join users u on u.user_id=ra.reviewer_id where u.username='${c.u[k]}' and ra.submission_id=${s.id}) where e.review_form_id=(select ra.review_form_id from review_assignments ra join users u on u.user_id=ra.reviewer_id where u.username='${c.u[k]}' and ra.submission_id=${s.id}) order by e.seq`).split('\n');
        const texts = (a) => a.w.step3Form.locator('input[type="text"][name^="reviewFormResponses"]'); const drops = (a) => a.w.step3Form.locator('select[name^="reviewFormResponses"]');
        await sect('fills', async (o) => { Object.assign(o, await review(c, 'rA', s, {rec: 'Accept Submission', fill: async (w, a) => { await texts(a).nth(0).fill('Clear enough'); await texts(a).nth(1).fill('Smith 2019'); await a.w.step3Form.locator('textarea[name^="reviewFormResponses"]').first().fill('Shorten the introduction.'); await w.formCheckbox('Methods').check(); await w.formCheckbox('Discussion').check(); await w.formRadio('No').check(); o.dropShown = await drops(a).evaluateAll((e) => e.map((x) => [...x.options].map((y) => `${y.selected ? '*' : ''}${y.text.trim()}`))); await drops(a).nth(1).selectOption({label: 'Good'}); await texts(a).nth(2).fill('Handle quickly'); }})); o.stored = stored('rA'); });
        await sect('required-only', async (o) => { Object.assign(o, await review(c, 'rB', s, {rec: 'Accept Submission', fill: async (w, a) => { await texts(a).nth(0).fill('Yes, it is'); }})); o.stored = stored('rB'); });
        await sect('all-blank', async (o) => { Object.assign(o, await review(c, 'rC', s, {rec: 'Accept Submission'})); o.stored = stored('rC'); });
        const a = await actor(c.u.ed, c.J);
        for (const [k, l] of [['rA', 'filled'], ['rB', 'required-only'], ['rC', 'all-blank']]) await sect(`window-${l}`, async (o) => {
            await openWf(a, s); await open(a, N[k], 'read'); Object.assign(o, await read(a)); o.snap = (await snap(a, `form-${l}`)).name;
            const box = RF(a).locator('input[type="text"][name^="reviewFormResponses"]').first(); await box.click(); await a.page.keyboard.type('zz'); o.afterTyping = await box.inputValue(); const dd = RF(a).locator('select[name^="reviewFormResponses"]').first(); o.dropEnabled = await dd.isEnabled(); o.left = await leave(a, 'close', 'accept', `form-${l}-left`);
        });
        await sect('exports', async (o) => { // the four entries on the review with the blank drop-down
            await openWf(a, s); await open(a, N.rA, 'menu'); const pdf = await kit.launch(app, {record: false}); await pdf.page.goto(app.url('/plugins/generic/pdfJsViewer/pdf.js/LICENSE'));
            for (const [k, re] of [['editorPdf', /All Review Sections.*PDF/i], ['authorPdf', /Author-Only.*PDF/i], ['editorXml', /All Review Sections.*XML/i], ['authorXml', /Author-Only.*XML/i]]) {
                const e = o[k] = {}; await RW(a).getByRole('button', {name: /Download Review Form/}).click(); await a.page.getByRole('menuitem').first().waitFor({timeout: 10000}); const d = a.page.waitForEvent('download', {timeout: 25000}).catch(() => null); await a.page.getByRole('menuitem').filter({hasText: re}).first().click(); const f = await d; await sleep(800); if (!f) { e.none = (await K.top(a, `export-${k}`)).text; continue; }
                e.file = f.suggestedFilename(); const p = await f.path(); const keep = kit.outFile(`export-${k}${path.extname(e.file)}`); fs.copyFileSync(p, keep);
                if (/xml$/i.test(e.file)) e.text = flat(fs.readFileSync(p, 'utf8').replace(/<[^>]+>/g, ' '), 1500);
                else e.text = flat(await pdf.page.evaluate(async (b64) => { const lib = await import('/plugins/generic/pdfJsViewer/pdf.js/build/pdf.mjs').catch(() => import('/plugins/generic/pdfJsViewer/pdf.js/build/pdf.js')); const P = lib.getDocument ? lib : window.pdfjsLib; const ext = lib.getDocument ? 'mjs' : 'js'; P.GlobalWorkerOptions.workerSrc = `/plugins/generic/pdfJsViewer/pdf.js/build/pdf.worker.${ext}`; const doc = await P.getDocument({data: Uint8Array.from(atob(b64), (x) => x.charCodeAt(0))}).promise; const out = []; for (let i = 1; i <= doc.numPages; i++) out.push((await (await doc.getPage(i)).getTextContent()).items.map((x) => x.str).join(' ')); return out.join(' '); }, fs.readFileSync(p).toString('base64')).catch((x) => `unread: ${flat(x.message, 150)}`), 1500);
            }
            await pdf.close();
        });
        await a.close();
        await sect('reviewer-after', async (o) => { const v = await actor(c.u.rA, c.J); await v.page.goto(`/index.php/${c.J}/reviewer/submission/${s.id}?step=3`); await idle(v.page); await sleep(1200); o.drops = await v.page.locator('select[name^="reviewFormResponses"]').evaluateAll((e) => e.map((x) => `${x.disabled ? '[disabled] ' : ''}${(x.options[x.selectedIndex] || {}).text}`)); o.snap = (await snap(v, 'form-reviewer-after')).name; await v.close(); });
        await sect('item-window', async (o) => { // a new item's "Required" box
            const {ReviewFormsList} = require(`${K.LINE}/shared/playwright/pages/ReviewSettingsPages.js`); const m = await actor(c.u.mg, c.J); await m.page.goto(`/index.php/${c.J}/management/settings/workflow#review/reviewForms`); await idle(m.page); await m.page.locator('#review-button').click(); await m.page.getByRole('tab', {name: 'Review Forms', exact: true}).click(); await idle(m.page);
            const F = new ReviewFormsList(m.page); await F.createForm('Third form'); const ctl = await F.rowControls(F.row('Third form').first()); await F.control(ctl, 'Edit').click(); await F.windowTab('Form Items').waitFor({timeout: T}); await idle(m.page); await F.openWindowTab('Form Items'); await F.openCreateItem(); await sleep(1500); o.required = await F.itemRequiredBox.isChecked(); o.included = await F.itemIncludedBox.isChecked(); o.snap = (await snap(m, 'form-item-window')).name; await m.close();
        });
    });

    // ========================================================================================= view
    if (on('view')) await part('view', async () => {
        const c = await K.context('v', {...STAFF, ...names(G.slice(0, 13))});
        const done = ['rA', 'rB', 'rC', 'rD', 'rF', 'rG', 'rH', 'rI', 'rJ', 'rK', 'rL', 'rM'];
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, [...done.map((k) => [k, 'completed']), ['rE']])})]});
        const a = await actor(c.u.ed, c.J); const N = c.name;
        await openWf(a, s); await sect('start', async (o) => { o.rows = await K.rows(a); });
        for (const [k, how] of [['rA', 'cancel'], ['rB', 'close'], ['rC', 'escape']]) await sect(`left-${how}`, async (o) => { await openWf(a, s); o.before = await row(a, N[k]); await open(a, N[k], 'read'); o.left = await leave(a, how); await snap(a, `view-${how}`); await both(a, s, N[k], o); });
        // closed as soon as the window shows its "Close", and a little later (A32)
        for (const [k, wait] of [['rF', 0], ['rG', 0], ['rH', 150], ['rI', 400]]) await sect(`quick-${k}-${wait}`, async (o) => {
            await openWf(a, s); await sleep(500); const t0 = Date.now(); await K.rowOf(a, N[k]).getByRole('button', {name: 'Read Review', exact: true}).click(); const x = a.page.getByRole('dialog', {name: /^Review:/}).last().getByRole('button', {name: 'Close', exact: true}).first(); await x.waitFor({timeout: T}).catch(() => {}); await sleep(wait); o.loaded = await K.isOpenR(a);
            await (await x.count() ? x : a.page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'Close', exact: true}).first()).click(); o.ms = Date.now() - t0; await sleep(2500); await idle(a.page); o.windowGone = !(await K.isOpenR(a)); o.row = await row(a, N[k]); o.requests = a.since(t0).net.filter((e) => /read-review|submissions\/\d+/.test(e.u)).map((e) => `${e.m} ${e.s} ${e.u.slice(-60)}`); await snap(a, `quick-${k}`); await sleep(3000); o.rowLater = await row(a, N[k]); await openWf(a, s); o.reloaded = await row(a, N[k]);
        });
        for (const [k, wait] of [['rJ', 0], ['rK', 300]]) await sect(`popover-quick-${wait}`, async (o) => { const p = await popover(a, s, N[k], 'assigned-to-me'); o.before = p.buttons; await p.button.click(); const x = a.page.getByRole('dialog', {name: /^Review Details:/}).last().getByRole('button', {name: 'Close', exact: true}).first(); await x.waitFor({timeout: T}); await sleep(wait); o.loaded = await K.isOpenR(a); await x.click(); await sleep(2500); await idle(a.page);
            const tr = a.page.locator('main table tbody tr').filter({hasText: s.title}).first(); const ind = tr.getByRole('button', {name: /View more details/}); for (let i = 0; i < await ind.count(); i++) { await ind.nth(i).click(); await sleep(600); if (await a.page.getByText(N[k], {exact: true}).filter({visible: true}).count()) { o.onPage = (await a.page.getByRole('button', {name: /^\s*View /}).filter({visible: true}).allInnerTexts()).map((y) => flat(y, 40)); break; } await ind.nth(i).click(); await sleep(300); } await snap(a, `popover-quick-${wait}`); const q = await popover(a, s, N[k], 'assigned-to-me'); o.reloaded = q.buttons; });
        await sect('reverted', async (o) => { await openWf(a, s); await open(a, N.rD, 'read'); await confirm(a, 'view-confirm'); o.confirmed = await row(a, N.rD); o.revert = await revert(a, N.rD, 'view-revert'); await open(a, N.rD, 'read'); o.left = await leave(a, 'cancel'); await both(a, s, N.rD, o); await open(a, N.rD, 'menu'); await leave(a, 'close'); o.again = await row(a, N.rD); });
        await sect('opened-before', async (o) => { await openWf(a, s); await open(a, N.rE, 'menu'); await leave(a, 'close'); o.opened = await row(a, N.rE); o.review = await review(c, 'rE', s, {author: 'Late review.'}); await openWf(a, s); o.submitted = await row(a, N.rE); const p = await popover(a, s, N.rE, 'assigned-to-me'); o.popover = {text: p.text, buttons: p.buttons}; await snap(a, 'opened-before-popover'); });
        for (const k of ['rL', 'rM']) await sect(`early-star-${k}`, async (o) => { // A21: a star pressed the moment it can be, on the opening that marks the review viewed
            await openWf(a, s); await press(a, N[k], 'read'); const st = RF(a).locator('input[name="quality"][value="4"]'); await st.waitFor({state: 'attached', timeout: T}); await st.check({timeout: T}); o.at = (await read(a)).stars; await sleep(4000); await idle(a.page); o.later = (await read(a)).stars; await snap(a, `early-star-${k}`); o.confirm = await confirm(a, `early-star-${k}-confirmed`); o.reopened = (await look(a, N[k], 'menu', `early-star-${k}-reopened`)).stars; });
        await a.close();
        await sect('by-fc', async (o) => { const x = await actor(c.u.fc, c.J); await openWf(x, s); o.rows = await K.rows(x); await x.close(); });
    });

    // ========================================================================================= files
    if (on('files')) await part('files', async () => {
        const c = await K.context('u', {...STAFF, ...names(G.slice(0, 4))});
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, [['rA', 'accepted'], ['rB', 'accepted'], ['rC', 'completed'], ['rD']])})]});
        await sect('reviewer-uploads', async (o) => Object.assign(o, await review(c, 'rA', s, {author: 'See my file.', file: 'reviewer-notes.txt'})));
        const a = await actor(c.u.ed, c.J); const N = c.name;
        const entries = async (x, o, file, tagName, {go = ['More Information', 'Edit', 'Delete']} = {}) => {
            const st = await K.strip(x, file); o.links = st.links;
            for (const e of go) { if (!st.links.includes(e)) { o[e] = 'not offered'; continue; } const t0 = Date.now(); const again = await K.strip(x, file); await again.c.getByRole('link', {name: e, exact: true}).click(); if (e === 'More Information') await x.page.getByText(/was uploaded for submission/).first().waitFor({timeout: 15000}).catch(() => {}); o[e] = await K.top(x, `files-${tagName}-${e.replace(/\W+/g, '-').toLowerCase()}`); const z = x.since(t0); o[e].asked = z.dialogs; o[e].bad = z.net.filter((q) => q.s >= 400); const d = x.page.locator('[role="dialog"]:visible').last(); const cancel = e === 'Delete' ? d.getByRole('button', {name: 'Cancel', exact: true}) : d.getByRole('button', {name: 'Close', exact: true}).first(); await cancel.click().catch((q) => { o[e].closeFailed = flat(q.message, 120); }); await sleep(1500); await idle(x.page); }
        };
        await sect('arrives', async (o) => { await openWf(a, s); await open(a, N.rA, 'read'); const r = await read(a); Object.assign(o, {columns: r.columns, files: r.files, controls: r.controls}); await entries(a, o, 'reviewer-notes.txt', 'ed'); });
        await sect('download', async (o) => { const d = a.page.waitForEvent('download', {timeout: 20000}).catch(() => null); await K.fileRow(a, 'reviewer-notes.txt').getByRole('link', {name: /reviewer-notes\.txt/}).click(); const f = await d; o.file = f && f.suggestedFilename(); o.content = f && fs.readFileSync(await f.path(), 'utf8').slice(0, 80); await sleep(3500); await idle(a.page); o.still = (await read(a)).files; });
        await sect('search', async (o) => { await K.grid(a).getByRole('link', {name: /Search$/}).click(); await sleep(900); o.text = flat(await K.grid(a).innerText(), 400); await snap(a, 'files-search'); });
        await sect('upload', async (o) => { await openWf(a, s); await open(a, N.rA, 'menu'); Object.assign(o, await upload(a, 'editor-adds.txt', {label: 'upload'})); await entries(a, o, 'editor-adds.txt', 'ed-own'); o.left = await leave(a, 'cancel'); o.row = await row(a, N.rA); await openWf(a, s); await open(a, N.rA, 'menu'); o.reopened = (await read(a)).files; });
        for (const stop of [0, 1, 2]) await sect(`upload-left-${stop}`, async (o) => { await openWf(a, s); await open(a, N.rC, 'menu'); o.up = await upload(a, `left-at-${stop}.txt`, {stop, label: `left-${stop}`}); o.left = await leave(a, stop === 1 ? 'close' : 'cancel'); await openWf(a, s); await open(a, N.rC, 'menu'); o.reopened = (await read(a)).files; await leave(a, 'cancel'); });
        await sect('rename', async (o) => { await openWf(a, s); await open(a, N.rA, 'menu'); const st = await K.strip(a, 'editor-adds.txt'); await st.c.getByRole('link', {name: 'Edit', exact: true}).click(); await sleep(1500); await idle(a.page); const d = a.page.locator('[role="dialog"]:visible').last(); const b = d.locator('input[name^="name["]').first(); o.name = await b.inputValue(); await b.fill('Editor scan.txt'); await d.getByRole('button', {name: /^(Save|OK)$/}).first().click(); await sleep(2000); await idle(a.page); const s1 = await snap(a, 'files-renamed'); o.notices = s1.notices; o.files = (await read(a)).files; });
        await sect('delete', async (o) => { const st = await K.strip(a, 'Editor scan.txt'); await st.c.getByRole('link', {name: 'Delete', exact: true}).click(); await sleep(900); const d = a.page.locator('[role="dialog"]:visible').last(); o.question = flat(await d.innerText(), 300); await d.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2500); await idle(a.page); o.files = (await read(a)).files; o.left = await leave(a, 'cancel'); await openWf(a, s); await open(a, N.rA, 'menu'); o.reopened = (await read(a)).files; await leave(a, 'cancel'); });
        await sect('log', async (o) => { const r = await K.activityLog(a, s, 'files-log'); o.rows = r.rows.map((x) => flat(x, 200)); });
        await sect('accepted', async (o) => { // a file on a request with no review, then the reviewer's step 3
            await openWf(a, s); await open(a, N.rB, 'menu'); o.up = (await upload(a, 'editor-early.txt')).files; o.left = await leave(a, 'cancel'); await both(a, s, N.rB, o); const v = await wizard(c, 'rB', s); await v.w.accept(); await v.w.continueToStep3(); await v.w.expectReviewerFilesSettled(); const rr = v.w.reviewerFileRows(); o.step3 = (await rr.allInnerTexts()).map((x) => flat(x, 120)); o.snap = (await snap(v, 'files-step3')).name;
            const ctl = await v.w.reviewerFileActions(rr.first()).catch(() => null); o.step3Entries = ctl && (await ctl.getByRole('link').allInnerTexts()).map((x) => flat(x, 30)); await snap(v, 'files-step3-arrow'); if (o.step3Entries && o.step3Entries.includes('Edit')) { await ctl.getByRole('link', {name: 'Edit', exact: true}).click(); await sleep(2000); o.reviewerEdits = (await K.top(v, 'files-step3-edit')).text; await v.page.reload(); await idle(v.page); await v.w.expectReviewerFilesSettled(); await v.w.reviewerFileActions(rr.first()); } if (o.step3Entries && o.step3Entries.includes('Delete')) { await ctl.getByRole('link', {name: 'Delete', exact: true}).click(); await sleep(900); const d = v.page.locator('[role="dialog"]:visible').last(); o.reviewerDeletes = flat(await d.innerText(), 200); const t0 = Date.now(); await d.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(9000); await idle(v.page); o.deleteCalls = v.since(t0).net.filter((e) => e.m === 'POST').map((e) => `${e.s} ${e.u.slice(-120)}`); o.deleteAsked = v.since(t0).dialogs; o.dialogStays = (await v.page.getByRole('dialog', {name: 'Delete', exact: true}).count()) > 0; await v.page.reload(); await idle(v.page); await sleep(1500); o.step3After = (await rr.allInnerTexts()).map((x) => flat(x, 120)); o.afterSnap = await snap(v, 'files-step3-deleted').then((x) => ({name: x.name, notices: x.notices})); } await v.close();
            await openWf(a, s); await open(a, N.rB, 'menu'); o.editorAfter = (await read(a)).files; await leave(a, 'cancel');
        });
        await sect('unanswered', async (o) => { await openWf(a, s); await open(a, N.rD, 'menu'); o.up = (await upload(a, 'editor-unanswered.txt')).files; await leave(a, 'cancel'); o.row = await row(a, N.rD); const v = await wizard(c, 'rD', s); await v.w.accept(); await v.w.continueToStep3(); await v.w.expectReviewerFilesSettled(); o.step3 = (await v.w.reviewerFileRows().allInnerTexts()).map((x) => flat(x, 120)); await snap(v, 'files-unanswered-step3'); await v.close(); });
        await sect('submitted-reviewer', async (o) => { await openWf(a, s); await open(a, N.rA, 'menu'); o.up = (await upload(a, 'editor-late.txt')).files; await leave(a, 'cancel'); const v = await actor(c.u.rA, c.J); await v.page.goto(`/index.php/${c.J}/reviewer/submission/${s.id}?step=3`); await idle(v.page); await sleep(1500); const sn = await snap(v, 'files-submitted-reviewer'); o.text = flat((sn.s.text.main || '').match(/Reviewer Files[\s\S]{0,300}|Upload[\s\S]{0,300}/)?.[0], 300); o.names = ['reviewer-notes.txt', 'editor-late.txt'].filter((x) => (sn.s.text.main || '').includes(x)); await v.close(); });
        await a.close();
        for (const k of OTHERS) await sect(`by-${k}`, async (o) => { const x = await actor(c.u[k], c.J); await openWf(x, s); await open(x, N.rA, 'menu'); o.files = (await read(x)).files; await entries(x, o, 'reviewer-notes.txt', k); if (!(await K.isOpenR(x))) { await openWf(x, s); await open(x, N.rA, 'menu'); } o.up = await upload(x, `by-${k}.txt`); const st = await K.strip(x, `by-${k}.txt`); await st.c.getByRole('link', {name: 'Delete', exact: true}).click(); await sleep(900); await x.page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2500); await idle(x.page); o.afterDelete = (await read(x)).files; await x.close(); });
    });

    // ========================================================================================= rec
    if (on('rec')) await part('rec', async () => {
        const c = await K.context('g', {...STAFF, ...names(G.slice(0, 9))}); const KEYS = ['accept', 'pendingRevisions', 'resubmitHere', 'resubmitElsewhere', 'decline', 'seeComments'];
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, ['rA', 'rB', 'rC', 'rD', 'rE', 'rF', 'rG', 'rH', 'rI'].map((k, i) => [k, 'completed', rec(KEYS[i % 6])]))})]});
        const a = await actor(c.u.ed, c.J); const N = c.name; await openWf(a, s);
        await sect('presets', async (o) => { for (const k of isOJS ? ['rA', 'rB', 'rC', 'rD', 'rE', 'rF'] : ['rA']) { const r = await look(a, N[k], 'menu', `preset-${k}`); o[k] = {...slim(r), rec: r.rec, stars: r.stars, row: await row(a, N[k])}; } });
        const change = async (o) => { if (isOJS) await K.pickRec(a, 'Decline Submission'); await K.pickStar(a, 2); o.changed = slim(await read(a)); };
        const reopened = async (o, k = 'rA') => { await both(a, s, N[k], o); o.reopened = slim(await look(a, N[k], 'menu', `reopened-${k}`)); };
        await sect('nothing-changed', async (o) => { await open(a, N.rA, 'menu'); o.close = await leave(a, 'close'); await open(a, N.rA, 'menu'); o.escape = await leave(a, 'escape'); await open(a, N.rA, 'menu'); o.beside = await leave(a, 'beside'); if (o.beside.stillOpen) await leave(a, 'cancel'); });
        await sect('cancel', async (o) => { await open(a, N.rA, 'menu'); await change(o); o.left = await leave(a, 'cancel', 'accept', 'rec-cancel'); await reopened(o); });
        await sect('close', async (o) => { await open(a, N.rA, 'menu'); await change(o); o.stay = await leave(a, 'close', 'dismiss', 'rec-close-stay'); o.go = await leave(a, 'close', 'accept', 'rec-close-go'); await reopened(o); });
        for (const how of ['escape', 'beside']) await sect(how, async (o) => { await open(a, N.rA, 'menu'); await change(o); o.stay = await leave(a, how, 'dismiss'); if (o.stay.stillOpen) o.go = await leave(a, how, 'accept'); if (await K.isOpenR(a)) o.out = await leave(a, 'cancel'); await reopened(o); });
        await sect('star-only', async (o) => { await open(a, N.rA, 'menu'); await K.pickStar(a, 5); o.cancel = await leave(a, 'cancel'); await open(a, N.rA, 'menu'); await K.pickStar(a, 5); o.stay = await leave(a, 'close', 'dismiss'); if (o.stay.stillOpen) o.go = await leave(a, 'close', 'accept'); await reopened(o); });
        if (isOJS) await sect('rec-only', async (o) => { await open(a, N.rA, 'menu'); await K.pickRec(a, 'See Comments'); o.focusIn = await leave(a, 'close', 'dismiss'); if (o.focusIn.stillOpen) { await RW(a).getByRole('heading').first().click(); o.focusOut = await leave(a, 'close', 'accept'); } await reopened(o); });
        await sect('file-only', async (o) => { await open(a, N.rI, 'menu'); await upload(a, 'only-a-file.txt'); o.close = await leave(a, 'close', 'dismiss'); if (o.close.stillOpen) o.cancel = await leave(a, 'cancel'); await openWf(a, s); });
        await sect('page-left', async (o) => { await open(a, N.rA, 'menu'); await change(o); const t0 = Date.now(); await a.page.goto(`/index.php/${c.J}/user/profile`); await idle(a.page); o.asked = a.since(t0).dialogs; await openWf(a, s); o.reopened = slim(await look(a, N.rA, 'menu', 'page-left')); });
        await sect('confirm', async (o) => { await open(a, N.rA, 'menu'); await change(o); o.confirm = await confirm(a, 'rec-confirm'); await reopened(o); o.window = await look(a, N.rA, 'menu', 'rec-confirmed-window'); o.stored = assignment(s, c.u.rA); });
        await sect('star-kept', async (o) => { await open(a, N.rA, 'menu'); o.confirm = await confirm(a, 'star-kept'); await reopened(o); });
        await sect('no-rating', async (o) => { await open(a, N.rA, 'menu'); await RF(a).locator('input[name="quality"][value="0"]').check(); o.confirm = await confirm(a, 'no-rating'); await reopened(o); o.stored = assignment(s, c.u.rA); });
        if (isOJS) await sect('choose-one', async (o) => { await open(a, N.rB, 'read'); await K.pickRec(a, 'Choose One'); o.picked = slim(await read(a)); await snap(a, 'choose-one'); o.confirm = await confirm(a, 'choose-one-confirmed'); await reopened(o, 'rB'); o.stored = assignment(s, c.u.rB); o.log = (await log4(a, s, 'choose-one-log')).lines; });
        await sect('stars-each', async (o) => { for (const [k, n] of [['rG', 1], ['rH', 5]]) { await openWf(a, s); await open(a, N[k], 'read'); await K.pickStar(a, n); await snap(a, `stars-${n}`); await confirm(a, `stars-${n}-confirmed`); o[n] = {reopened: slim(await look(a, N[k], 'menu', `stars-${n}-reopened`)), stored: assignment(s, c.u[k])}; } });
        await a.close();
        await sect('reviewer-side', async (o) => { const v = await actor(c.u.rA, c.J); await v.page.goto(`/index.php/${c.J}/reviewer/submission/${s.id}?step=3`); await idle(v.page); await sleep(1200); const x = await snap(v, 'rec-reviewer-side'); o.rating = /rating/i.test(x.s.text.main || ''); o.recommendation = isOJS ? await v.page.locator('select#recommendation').evaluate((e) => (e.options[e.selectedIndex] || {}).text).catch(() => null) : null; o.text = flat(x.s.text.main, 700); await v.close(); });
    });

    // ========================================================================================= confirm
    if (on('confirm')) await part('confirm', async () => {
        const c = await K.context('h', {...STAFF, ...names(G.slice(0, 9))});
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, [['rA'], ['rB', 'completed', rec('accept')], ['rC', 'completed'], ['rD', 'completed'], ['rE', 'completed'], ['rF', 'completed'], ['rG', 'completed'], ['rH']])})]});
        const N = c.name; const a = await actor(c.u.ed, c.J);
        await sect('tasks', async (o) => { let t = await tasksOf(c.u.rA, c.J, 'tasks-invited'); o.invited = t.rows; await t.a.close(); Object.assign(o, await review(c, 'rA', s, {author: 'Good work.'})); t = await tasksOf(c.u.rA, c.J, 'tasks-submitted'); o.submitted = t.rows; await t.a.close(); });
        await sect('first', async (o) => { await openWf(a, s); o.box = flat(await a.page.locator('div.border').filter({hasText: /Round 1 Status/}).last().innerText().catch(() => null), 200); o.logBefore = await log4(a, s, 'log-0'); await openWf(a, s); await open(a, N.rA, 'read'); o.confirm = await confirm(a, 'confirm-first'); o.menu = await menu(a, N.rA); await both(a, s, N.rA, o); o.boxAfter = flat(await a.page.locator('div.border').filter({hasText: /Round 1 Status/}).last().innerText().catch(() => null), 200); o.log = await log4(a, s, 'log-1'); });
        await sect('second', async (o) => { await openWf(a, s); await open(a, N.rA, 'menu'); o.window = slim(await read(a)); o.confirm = await confirm(a, 'confirm-second'); await both(a, s, N.rA, o); o.log = await log4(a, s, 'log-2'); });
        if (isOJS) await sect('changed', async (o) => { await openWf(a, s); await open(a, N.rB, 'read'); await K.pickRec(a, 'Decline Submission'); await confirm(a, 'confirm-changed'); await both(a, s, N.rB, o); o.log = await log4(a, s, 'log-3'); await openWf(a, s); await open(a, N.rB, 'menu'); await confirm(a, 'confirm-unchanged'); o.unchangedLog = await log4(a, s, 'log-4'); });
        await sect('revert-cancel', async (o) => { await openWf(a, s); Object.assign(o, await revert(a, N.rA, 'revert-cancel', 'Cancel')); await both(a, s, N.rA, o); });
        await sect('revert-complete', async (o) => { await openWf(a, s); Object.assign(o, await revert(a, N.rA, 'revert-complete')); await openWf(a, s); o.reloaded = await row(a, N.rA); o.menu = await menu(a, N.rA); o.log = await log4(a, s, 'log-5'); await openWf(a, s); const w = await look(a, N.rA, 'read', 'revert-window'); o.window = {title: w.title, lines: w.lines.slice(0, 14)}; o.rowAfterLook = await row(a, N.rA); });
        await sect('confirm-after-revert', async (o) => { await openWf(a, s); await open(a, N.rA, 'read'); o.confirm = await confirm(a, 'confirm-after-revert'); await both(a, s, N.rA, o); o.log = await log4(a, s, 'log-6'); });
        await sect('thank-left', async (o) => { // the window left with something changed, by each way out
            const f = a.page.locator('form#sendThankYouForm'); const w = a.page.getByRole('dialog').filter({has: f}).last(); const t1 = new Date();
            for (const [how, answer] of [['Cancel', 'accept'], ['Close', 'dismiss'], ['Close', 'accept'], ['Escape', 'accept']]) { if (!(await f.isVisible())) { await openWf(a, s); await sleep(600); await K.rowOf(a, N.rA).getByRole('button', {name: 'Thank Reviewer', exact: true}).click(); await f.waitFor({timeout: T}); await idle(a.page); await sleep(2500); await w.getByRole('checkbox', {name: 'Do not send email to Reviewer.'}).check(); } a.answer = answer; const t0 = Date.now(); if (how === 'Escape') await a.page.keyboard.press('Escape'); else if (how === 'Close') await w.getByRole('button', {name: 'Close', exact: true}).first().click(); else await f.getByText('Cancel', {exact: true}).click(); await sleep(1500); o[`${how}-${answer}`] = {asked: a.since(t0).dialogs, stillOpen: await f.isVisible().catch(() => false)}; }
            a.answer = 'accept'; await snap(a, 'thank-left'); await both(a, s, N.rA, o); o.mails = brief(await mails(mail(c.u.rA), t1, {wait: 2000}));
        });
        await sect('thank', async (o) => { await openWf(a, s); Object.assign(o, await thank(a, N.rA, 'thank')); o.mails = brief(await mails(mail(c.u.rA), o.since)); await openWf(a, s); o.reloaded = await row(a, N.rA); o.menu = await menu(a, N.rA); o.history = await history(a, N.rA, 'thank-history'); o.log = await log4(a, s, 'log-7'); });
        await sect('revert-thanked', async (o) => { await openWf(a, s); Object.assign(o, await revert(a, N.rA, 'revert-thanked')); await openWf(a, s); o.reloaded = await row(a, N.rA); o.history = await history(a, N.rA, 'revert-thanked-history'); const w = await look(a, N.rA, 'read', 'revert-thanked-window'); o.window = {title: w.title, lines: w.lines.slice(0, 14)}; await openWf(a, s); await open(a, N.rA, 'read'); o.confirm = await confirm(a, 'confirm-after-thank'); o.confirmedRow = await row(a, N.rA); o.confirmedMenu = await menu(a, N.rA); await openWf(a, s); o.confirmedReloaded = await row(a, N.rA); const again = await look(a, N.rA, 'menu', 'thanked-window'); o.thankedWindow = {title: again.title, lines: again.lines.slice(0, 14), controls: again.controls}; o.log = await log4(a, s, 'log-8'); });
        await sect('thank-skipped', async (o) => { await openWf(a, s); if (isOMP) { await open(a, N.rB, 'read'); await confirm(a, 'confirm-rB'); } Object.assign(o, await thank(a, N.rB, 'thank-skip', {skip: true})); await sleep(4000); o.mails = brief(await mails(mail(c.u.rB), o.since, {wait: 3000})); await openWf(a, s); o.reloaded = await row(a, N.rB); o.history = await history(a, N.rB, 'thank-skip-history'); o.revert = (await revert(a, N.rB, 'skip-revert')).row; await open(a, N.rB, 'read'); await confirm(a, 'skip-confirm'); o.confirmedAgain = await row(a, N.rB); });
        await sect('thanked-again-confirm', async (o) => { await openWf(a, s); await open(a, N.rB, 'menu'); await confirm(a, 'thanked-confirm'); await both(a, s, N.rB, o); });
        await a.close();
        const by = {se: 'rC', fc: 'rD', ge: 'rE', mg: 'rF', admin: 'rG'};
        for (const k of OTHERS) await sect(`by-${k}`, async (o) => {
            const x = await actor(c.u[k], c.J), n = N[by[k]]; await openWf(x, s); await open(x, n, 'read'); o.confirm = await confirm(x, `by-${k}-confirm`); o.row = await row(x, n); await open(x, n, 'menu'); o.again = await confirm(x, `by-${k}-again`); o.rowAgain = await row(x, n); const r1 = await revert(x, n, `by-${k}-revert`); o.revert = {dialog: r1.dialog, notices: r1.notices, row: r1.row}; await open(x, n, 'read'); await confirm(x, `by-${k}-confirm2`); const t = await thank(x, n, `by-${k}-thank`); o.thank = {title: t.title, controls: t.controls, notices: t.notices, row: t.row, mails: (await mails(mail(c.u[by[k]]), t.since)).map((m) => [m.subject, m.from, m.replyTo])};
            const r2 = await revert(x, n, `by-${k}-revert2`); o.revert2 = {notices: r2.notices, row: r2.row}; await open(x, n, 'read'); await confirm(x, `by-${k}-confirm3`); o.final = await row(x, n); await openWf(x, s); o.reloaded = await row(x, n); await x.close();
        });
        await sect('log-end', async (o) => { const x = await actor(c.u.mg, c.J); Object.assign(o, await log4(x, s, 'log-end')); await x.close(); });
    });

    // ========================================================================================= roles
    if (on('roles')) await part('roles', async () => {
        const c = await K.context('o', {...STAFF, ...names(G.slice(0, 5))}); const by = {mg: 'rA', admin: 'rB', se: 'rC', ge: 'rD', fc: 'rE'};
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, ['rA', 'rB', 'rC', 'rD', 'rE'].map((k) => [k, 'completed', rec('accept')]))})]});
        for (const k of OTHERS) await sect(`by-${k}`, async (o) => {
            const x = await actor(c.u[k], c.J), n = c.name[by[k]]; await openWf(x, s); o.menu = await menu(x, n); await open(x, n, 'read'); const r = await read(x); o.window = {title: r.title, controls: r.controls, rec: r.rec && r.rec.options, stars: r.stars}; o.up = await upload(x, `role-${k}.txt`); if (isOJS) await K.pickRec(x, 'Revisions Required'); await K.pickStar(x, 3); o.confirm = await confirm(x, `roles-${k}-confirmed`);
            await both(x, s, n, o); o.again = slim(await look(x, n, 'menu', `roles-${k}-again`)); o.stored = assignment(s, c.u[by[k]]); await x.close();
        });
        await sect('log', async (o) => { const x = await actor(c.u.mg, c.J); Object.assign(o, await log4(x, s, 'roles-log')); await x.close(); });
    });

    // ========================================================================================= request
    if (on('request')) await part('request', async () => {
        const c = await K.context('q', {...STAFF, ...names(G.slice(0, 4))});
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, ['rA', 'rB', 'rC', 'rD'].map((k) => [k, 'completed', rec('accept')]))})]});
        const a = await actor(c.u.ed, c.J); const slog = kit.serverLog(app); const N = c.name;
        const ids = (k) => K.db(`select ra.review_id, ra.stage_id, ra.review_round_id from review_assignments ra join users u on u.user_id=ra.reviewer_id where ra.submission_id=${s.id} and u.username='${c.u[k]}'`).split('|');
        for (const [k, value] of [['rA', '99999'], ['rB', 'abc'], ['rC', '9']]) await sect(`sent-${value}`, async (o) => {
            await openWf(a, s); o.before = await row(a, N[k]); o.storedBefore = assignment(s, c.u[k]); const [reviewId, stageId, roundId] = ids(k); const from = slog.mark();
            o.answer = await a.page.evaluate(async (p) => { const r = await fetch(`${location.pathname.split('/dashboard')[0].replace(/\/en$/, '')}/$$$call$$$/grid/users/reviewer/reviewer-grid/review-read`, {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: new URLSearchParams({csrfToken: window.pkp.currentUser.csrfToken, ...p})}); return {status: r.status, body: (await r.text()).slice(0, 200)}; }, {reviewAssignmentId: reviewId, submissionId: String(s.id), stageId, roundId, quality: '0', recommendation: value});
            o.server = slog.since(from, {only: `/${c.J}/`}).map((x) => flat(x, 260)).slice(0, 4); o.stored = assignment(s, c.u[k]); await openWf(a, s); o.row = await row(a, N[k]); await open(a, N[k], 'menu'); o.window = slim(await read(a)); o.snap = (await snap(a, `request-${value}`)).name; await leave(a, 'cancel'); o.log = (await log4(a, s, `request-${value}-log`)).lines;
        });
        await a.close();
    });

    // ========================================================================================= policy
    if (on('policy')) await part('policy', async () => {
        const c = await K.context('p', {...STAFF, ...names(G.slice(0, 4))}, {review: {competingInterests: '<p>Declare your interests.</p>'}}); const N = c.name;
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, [['rA'], ['rB'], ['rC']])})]});
        const {ReviewerGuidanceForm} = require(`${K.LINE}/shared/playwright/pages/ReviewSettingsPages.js`);
        const guidance = async (m, J) => { await m.page.goto('about:blank'); await m.page.goto(`/index.php/${J}/management/settings/workflow#review/reviewerGuidance`); await idle(m.page); await m.page.locator('#review-button').click(); await m.page.locator('#reviewerGuidance-button').click(); const g = new ReviewerGuidanceForm(m.page); await g.richFrame('competingInterests').waitFor({timeout: T}); await sleep(2500); return g; };
        await sect('with-policy', async (o) => { o.rA = await review(c, 'rA', s, {interests: 'I advise the publisher.', author: 'Fine.'}); o.rB = await review(c, 'rB', s, {interests: 'none', author: 'Fine too.'}); });
        const a = await actor(c.u.ed, c.J); const see = async (o) => { await openWf(a, s); o.rows = {rA: await row(a, N.rA), rB: await row(a, N.rB)}; for (const k of ['rA', 'rB']) { const w = await look(a, N[k], 'menu', `policy-${k}`); o[`window-${k}`] = {headings: w.headings, lines: w.lines.slice(0, 10)}; } };
        await sect('read-with', see);
        await sect('emptied', async (o) => { const m = await actor(c.u.mg, c.J); const g = await guidance(m, c.J); o.before = flat(await g.richBody('competingInterests').innerText()); await g.richBody('competingInterests').click(); await m.page.keyboard.press('ControlOrMeta+a'); await m.page.keyboard.press('Delete'); await sleep(400); await m.page.locator('[id="reviewerGuidance"] form').getByRole('button', {name: 'Save', exact: true}).click(); await sleep(2500); const g2 = await guidance(m, c.J); o.after = flat(await g2.richBody('competingInterests').innerText()); await snap(m, 'policy-emptied'); await m.close(); });
        await sect('read-without', see);
        await sect('new-reviewer', async (o) => { const v = await wizard(c, 'rC', s); o.radios = await v.w.hasCompetingInterestsRadio.count(); const x = await snap(v, 'policy-new-reviewer'); o.mentions = /competing/i.test(x.s.text.main || ''); await v.close(); });
        await a.close();
        await sect('made', async (o) => { // a journal made on "Create Journal"
            const word = isOMP ? 'Press' : 'Journal'; const J = kit.tag('u27vk4m'); const m = await actor('admin', null); await m.page.goto('/index.php/index/en/admin/contexts'); await m.page.getByRole('link', {name: `Create ${word}`, exact: true}).click(); await m.page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(m.page); await sleep(500);
            const f = m.page.locator('form').filter({has: m.page.locator('[id^="context-urlPath-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().fill(`K4 made ${J}`); await f.locator('[id^="context-acronym-control"]').first().fill('KM'); await f.locator('[id^="context-urlPath-control"]').fill(J); await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${J}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            const w = m.page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); o.status = (await w).status(); await sleep(2500); const g = await guidance(m, J); o.policy = await g.richBody('competingInterests').innerText().then((x) => x.trim()); await snap(m, 'policy-made'); const p = await guidance(m, 'publicknowledge'); o.seeded = await p.richBody('competingInterests').innerText().then((x) => x.trim()); await m.close();
        });
    });

    // ========================================================================================= int
    if (on('int') && isOMP) await part('int', async () => {
        const IR = ['internalReviewer']; const c = await K.context('i', {...STAFF, rA: ['Ivan', 'Inside', IR], rB: ['Iris', 'Inside', IR], rC: ['Ike', 'Inside', IR]}); const N = c.name;
        const s = await submission(c, 's', {decisions: ['sendInternalReview'], participants: TEAM(c), reviewRounds: [{stage: 'internal', reviewers: people(c, [['rA', 'accepted'], ['rB', 'completed'], ['rC', 'completed']])}]});
        await sect('review', async (o) => Object.assign(o, await review(c, 'rA', s, {author: 'From inside.', priv: 'Between us.', file: 'inside.txt'})));
        const a = await actor(c.u.ed, c.J);
        await sect('window', async (o) => { await openWf(a, s); o.heading = await K.heading(a); o.rowBefore = await row(a, N.rA); Object.assign(o, await look(a, N.rA, 'read', 'int-window')); await both(a, s, N.rA, o); });
        await sect('change', async (o) => { await open(a, N.rA, 'menu'); o.up = (await upload(a, 'inside-editor.txt')).files; await K.pickStar(a, 4); o.stay = await leave(a, 'close', 'dismiss'); o.confirm = await confirm(a, 'int-confirm'); await both(a, s, N.rA, o); o.again = slim(await look(a, N.rA, 'menu', 'int-again')); });
        await sect('revert', async (o) => { await openWf(a, s); const r = await revert(a, N.rA, 'int-revert'); o.revert = {dialog: r.dialog, notices: r.notices, row: r.row}; await open(a, N.rA, 'read'); await confirm(a, 'int-confirm2'); const t = await thank(a, N.rA, 'int-thank'); o.thank = {title: t.title, notices: t.notices, row: t.row, mails: brief(await mails(mail(c.u.rA), t.since))}; o.revert2 = (await revert(a, N.rA, 'int-revert2')).row; await open(a, N.rA, 'read'); await confirm(a, 'int-confirm3'); o.final = await row(a, N.rA); o.log = await log4(a, s, 'int-log'); });
        await sect('popover', async (o) => { const p = await popover(a, s, N.rB, 'assigned-to-me'); o.before = {text: p.text, buttons: p.buttons}; await p.button.click(); await ready(a); o.window = (await read(a)).title; await leave(a, 'cancel'); });
        await a.close();
        await sect('by-fc', async (o) => { const x = await actor(c.u.fc, c.J); await openWf(x, s); await open(x, N.rC, 'read'); await K.pickStar(x, 3); o.confirm = await confirm(x, 'int-fc'); await both(x, s, N.rC, o); await x.close(); });
    });

    // ========================================================================================= early
    if (on('early')) await part('early', async () => {
        const c = await K.context('e', {...STAFF, ...names(G.slice(0, 2))}); const N = c.name;
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, [['rA', 'completed', rec('accept')], ['rB', 'completed', rec('accept')]])})]});
        const a = await actor(c.u.ed, c.J);
        for (const [k, how] of [['rA', 'Close'], ['rB', 'Cancel']]) await sect(`left-by-${how.toLowerCase()}`, async (o) => {
            await openWf(a, s); await open(a, N[k], 'read'); await K.grid(a).getByRole('link', {name: 'Upload File', exact: true}).click(); const w = K.wizardOf(a); await w.locator('input[type="file"]').last().waitFor({state: 'attached', timeout: T}); await idle(a.page); await sleep(900);
            await w.locator('input[type="file"]').last().setInputFiles({name: `by-${how}.txt`, mimeType: 'text/plain', buffer: Buffer.from('Scratch')}); await w.getByRole('button', {name: /Change File/}).waitFor({timeout: T}); await sleep(700); const t0 = Date.now();
            if (how === 'Close') await w.getByRole('button', {name: 'Close', exact: true}).first().click(); else await w.getByText('Cancel', {exact: true}).filter({visible: true}).last().click(); await sleep(1500); o.asked = a.since(t0).dialogs; o.uploadOpen = await K.wizardOf(a).isVisible().catch(() => false); o.at2s = (await read(a)).files; await sleep(18000); o.at20s = (await read(a)).files; o.snap = (await snap(a, `early-${how.toLowerCase()}`)).name;
            await leave(a, 'cancel'); await open(a, N[k], 'menu'); o.reopened = (await read(a)).files; await leave(a, 'cancel');
        });
        await a.close();
    });

    // ========================================================================================= letter
    if (on('letter')) await part('letter', async () => {
        const c = await K.context('l', {...STAFF, ...names(G.slice(0, 3))}); const N = c.name; const slog = kit.serverLog(app);
        const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, ['rA', 'rB', 'rC'].map((k) => [k, 'completed', rec('accept')]))})]});
        const a = await actor(c.u.ed, c.J); const f = a.page.locator('form#sendThankYouForm'); const w = a.page.getByRole('dialog').filter({has: f}).last(); const body = f.frameLocator('iframe').first().locator('body');
        await openWf(a, s); for (const k of ['rA', 'rB', 'rC']) { await open(a, N[k], 'read'); await confirm(a, `letter-${k}`); }
        const show = async (k) => { await openWf(a, s); await sleep(600); await K.rowOf(a, N[k]).getByRole('button', {name: 'Thank Reviewer', exact: true}).click(); await f.waitFor({timeout: T}); await body.waitFor({timeout: T}); await idle(a.page); await sleep(2500); };
        const way = async (how) => { const t0 = Date.now(); if (how === 'escape') await a.page.keyboard.press('Escape'); else if (how === 'cancel') await f.getByText('Cancel', {exact: true}).click(); else await w.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1500); const o = {asked: a.since(t0).dialogs.map((d) => `${d.message} -> ${d.answered}`), stillOpen: await f.isVisible().catch(() => false)}; if (o.stillOpen) await f.getByText('Cancel', {exact: true}).click(); await sleep(1200); return o; };
        await sect('left', async (o) => { a.answer = 'dismiss'; for (const [k, how, out] of [['caret-in-close', 'close', false], ['caret-out-close', 'close', true], ['caret-out-escape', 'escape', true], ['cancel', 'cancel', false]]) { await show('rA'); await body.click(); await a.page.keyboard.type('A rewritten line. '); if (out) await w.getByRole('heading').first().click(); await sleep(500); if (k === 'caret-in-close') await snap(a, 'letter-rewritten'); o[k] = await way(how); } a.answer = 'accept'; await show('rA'); o.again = flat(await body.innerText(), 120); await way('cancel'); await both(a, s, N.rA, o); });
        const send = async (o, k, label) => { const t0 = Date.now(); const from = slog.mark(); const since = new Date(t0 - 1000); await f.getByRole('button', {name: 'Thank Reviewer', exact: true}).click(); await sleep(5000); await idle(a.page); const x = await snap(a, label); o.notices = x.notices; o.stillOpen = await f.isVisible().catch(() => false); o.formText = o.stillOpen ? flat(await f.innerText(), 400) : null; o.posts = a.since(t0).net.filter((e) => e.m === 'POST').map((e) => `${e.s} ${e.u.slice(-60)}`); o.server = slog.since(from, {only: `/${c.J}/`}).filter((l) => /\[5\d\d\]|error/i.test(l)).map((l) => flat(l, 260)).slice(0, 3); o.asked = a.since(t0).dialogs; await openWf(a, s); o.reloaded = await row(a, N[k]); o.mails = (await mails(mail(c.u[k]), since, {wait: 6000})).map((m) => [m.subject, flat(m.text, 200)]); };
        await sect('sent-rewritten', async (o) => { await show('rB'); await body.click(); await a.page.keyboard.press('ControlOrMeta+a'); await a.page.keyboard.type('Many thanks for your fast review.'); await send(o, 'rB', 'letter-sent'); });
        await sect('sent-emptied', async (o) => { await show('rC'); await body.click(); await a.page.keyboard.press('ControlOrMeta+a'); await a.page.keyboard.press('Delete'); await sleep(300); o.box = await body.innerText(); await send(o, 'rC', 'letter-emptied'); });
        await a.close();
    });

    // ========================================================================================= orcid
    if (on('orcid')) await part('orcid', async () => {
        const iD = (n) => ({orcid: `https://sandbox.orcid.org/${n}`, orcidIsVerified: true}); const ID = '0000-0002-1825-0097';
        const who = {rA: ['Invita', 'invited'], rB: ['Accepta', 'accepted'], rC: ['Declina', 'declined'], rD: ['Submitta', 'completed'], rE: ['Pressa', 'completed'], rF: ['Confirma', 'completed'], rG: ['Cancela', 'accepted'], rH: ['Noida', 'completed', {}], rI: ['Unverifa', 'completed', {orcid: `https://sandbox.orcid.org/0000-0002-1694-233X`, orcidIsVerified: false}], rJ: ['Twicea', 'completed']};
        const extra = (orcid) => ({context: {country: 'CA'}, orcid, ...(isOJS ? {publisherInstitution: 'K4 Institute', onlineIssn: '0378-5955'} : {})});
        const P = {...STAFF, ...Object.fromEntries(Object.entries(who).map(([k, [g, , m]]) => [k, rev(g, m || iD(ID))]))};
        const seed = async (t, orcid) => { const c = await K.context(t, P, extra(orcid)); const s = await submission(c, 's', {participants: TEAM(c), reviewRounds: [RR({reviewers: people(c, Object.entries(who).map(([k, [, st]]) => [k, st]))})]}); return {c, s}; };
        const M = await seed('m', {apiType: 'memberSandbox', city: 'Burnaby'}); const O = await seed('n', {enabled: false}); const Q = await seed('b', {apiType: 'publicSandbox', city: 'Burnaby'});
        const dir = path.resolve(REPO, process.env.STUB_DIR || '.reports/U27-stable-3_5_0/orcid-stub'); fs.mkdirSync(dir, {recursive: true}); const port = Number(process.env.STUB_PORT || (isOMP ? 8741 : 8740)); const json = kit.outFile('orcid-requests.jsonl'); fs.writeFileSync(json, '');
        const stub = spawn(process.execPath, [path.join(__dirname, '../../U04-stable-3_5_0/K4/orcid-stub.js'), '--dir', dir, '--port', String(port), '--json', json, '--orcid', ID], {stdio: ['ignore', 'pipe', 'pipe']}); process.on('exit', () => stub.kill());
        await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('the stand-in did not start')), 20000); stub.stdout.on('data', (d) => { if (/listening/.test(String(d))) { clearTimeout(t); ok(); } }); stub.stderr.on('data', (d) => K.log('stub:', flat(String(d), 200))); });
        process.env.PHP_INI_SCAN_DIR = `:${path.join(dir, 'php')}`; // the own server's PHP trusts the stand-in's certificate
        const own = await kit.ownServer(app, {config: [['proxy', 'http_proxy', `"http://127.0.0.1:${port}"`], ['proxy', 'https_proxy', `"http://127.0.0.1:${port}"`], ['queues', 'job_runner', 'On']]});
        const X = makeLib(own.app); X.state.part = 'orcid'; console.log('[k4] own server up: the lock is no longer needed');
        const lines = () => fs.readFileSync(json, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); const jobs = () => X.db("select count(*) from jobs") + ' queued, ' + X.db('select count(*) from failed_jobs') + ' failed';
        const settle = async (a, c) => { for (let i = 0; i < 6 && !/^0 /.test(jobs()); i++) { await a.page.request.get(`/index.php/${c.J}`).catch(() => {}); await sleep(1500); } };
        const sent = async (a, c, n) => { await settle(a, c); return {orcid: lines().slice(n).map((r) => `${r.method} ${r.path} ${r.status}`), jobs: jobs()}; };
        const push = async (a, c, name, label, answer = 'OK') => { const n = lines().length, t0 = Date.now(); await X.item(a, name, 'Send Review To ORCID'); const d = a.page.getByRole('dialog', {name: 'Send Review To ORCID'}).last(); await d.waitFor({timeout: T}); await sleep(400); const o = {question: flat(await d.innerText(), 200), snap: (await X.snap(a, `${label}-question`)).name}; await d.getByRole('button', {name: answer, exact: true}).click(); await sleep(1500); await idle(a.page); const t = await X.top(a, `${label}-after`); o.top = flat(t.text, 160); o.notices = t.notices; o.calls = a.since(t0).net.filter((e) => /sendToOrcid/i.test(e.u)).map((e) => `${e.m} ${e.s}`); const ok = a.page.getByRole('dialog', {name: 'Error', exact: true}).getByRole('button', {name: 'OK', exact: true}); if (await ok.count()) { await ok.last().click(); await sleep(800); o.wasError = true; } o.sent = await sent(a, c, n); o.row = await X.row(a, name); return o; };
        try {
            const {c, s} = M, N = c.name; const a = await X.actor(c.u.ed, c.J);
            await X.sect('states', async (o) => { await X.openWf(a, s); await X.item(a, N.rG, 'Cancel Reviewer'); const f = a.page.locator('form#unassignReviewerForm'); await f.waitFor({timeout: T}); await idle(a.page); await sleep(1500); await f.locator('input[name="skipEmail"]').check(); await f.getByRole('button', {name: 'Cancel Reviewer', exact: true}).click(); await f.waitFor({state: 'hidden', timeout: 20000}).catch(() => {}); await sleep(1000); await X.openWf(a, s); for (const [k, [g]] of Object.entries(who)) o[g] = {row: (await X.row(a, N[k])).text, offered: (await X.menu(a, N[k])).includes('Send Review To ORCID')}; await X.snap(a, 'orcid-rows'); });
            await X.sect('early', async (o) => { for (const k of ['rA', 'rB', 'rC', 'rG']) { await X.openWf(a, s); o[who[k][0]] = await push(a, c, N[k], `early-${k}`); } });
            await X.sect('cancelled-question', async (o) => { await X.openWf(a, s); Object.assign(o, await push(a, c, N.rE, 'question-cancel', 'Cancel')); });
            await X.sect('pressed', async (o) => { await X.openWf(a, s); Object.assign(o, await push(a, c, N.rE, 'pressed')); });
            await X.sect('confirmed', async (o) => { const n = lines().length; await X.openWf(a, s); await X.open(a, N.rF, 'read'); o.confirm = await X.confirm(a, 'orcid-confirm'); o.sent = await sent(a, c, n); await X.both(a, s, N.rF, o); o.offeredComplete = (await X.menu(a, N.rF)).includes('Send Review To ORCID'); });
            await X.sect('confirmed-again', async (o) => { const n = lines().length; await X.open(a, N.rF, 'menu'); await X.confirm(a, 'orcid-confirm-again'); o.sent = await sent(a, c, n); });
            await X.sect('confirmed-no-id', async (o) => { for (const k of ['rH', 'rI']) { const n = lines().length; await X.openWf(a, s); await X.open(a, N[k], 'read'); await X.confirm(a, `orcid-confirm-${k}`); o[k] = await sent(a, c, n); } });
            await X.sect('stored', async (o) => { o.putCodes = X.db(`select u.username, rs.setting_value from review_assignment_settings rs join review_assignments ra on ra.review_id=rs.review_id join users u on u.user_id=ra.reviewer_id where ra.submission_id=${s.id} and rs.setting_name like '%rcid%'`).split('\n'); });
            await X.sect('thanked', async (o) => { await X.openWf(a, s); const t = await X.thank(a, N.rF, 'orcid-thank', {skip: true}); o.row = t.row; o.offered = (await X.menu(a, N.rF)).includes('Send Review To ORCID'); });
            await a.close();
            for (const k of ['se', ...(isOJS ? ['ge'] : []), 'fc', 'mg']) await X.sect(`by-${k}`, async (o) => { const x = await X.actor(c.u[k], c.J); await X.openWf(x, s); o.offered = (await X.menu(x, N.rJ)).includes('Send Review To ORCID'); Object.assign(o, await push(x, c, N.rJ, `by-${k}`)); await x.close(); });
            await X.sect('orcid-off', async (o) => { const x = await X.actor(O.c.u.ed, O.c.J); await X.openWf(x, O.s); o.entries = await X.menu(x, O.c.name.rD); if (o.entries.includes('Send Review To ORCID')) Object.assign(o, await push(x, O.c, O.c.name.rD, 'orcid-off')); await x.close(); });
            await X.sect('public-api', async (o) => { const x = await X.actor(Q.c.u.ed, Q.c.J); await X.openWf(x, Q.s); o.offered = (await X.menu(x, Q.c.name.rD)).includes('Send Review To ORCID'); Object.assign(o, await push(x, Q.c, Q.c.name.rD, 'public-api')); await x.close(); });
        } finally { await X.closeAll(); await own.close(); stub.kill(); }
    });
    kit.note(`k4.js ${PARTS.join(',')} run ${process.env.PROBE_RUN || 's0'} done on ${app.name}`);
});
