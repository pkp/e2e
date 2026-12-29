// U28 "Reviewer's review" on stable-3_5_0: claim check chunk K4, step 3 with a review form and the reviewer's own
// files (spec Actors "Upload reviewer files", Fields step 3 "The review form's questions" and "Reviewer Files", Rule
// 12's review form, "Upload" section and strict mode, Rule 13's review form and "Edit" after the submit, Side effects
// "Uploading a reviewer file", the Settings bullets on review forms and strict mode, register A14, A17, A22, A23,
// A24, OMP3; notes td12, td13, td14). Spec: lines/stable-3_5_0/docs/specs/U28-reviewers-review.md.
//
// Run, the 3.5 fleets up (PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U28-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U28-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 \
//       PART=form,first,blank bin/app-lock.sh shared ojs -- node bin/probe.js ojs \
//       lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K4/k4.js
//
// then PART=press, PART=files,editorfile and PART=choice,roles,internal,strict, then omp the same way, and all of it
// again as PROBE_RUN=s2 (each run on scratch journals or presses of its own). With no PART every part runs:
//   form        the form's own look; a refused submit, "Save for Later" after it, a reload; the form filled, saved,
//               read by the editor, submitted; step 3 after the submit
//   first       A14: "Save for Later" on an untouched form; the first answer typed or chosen, saved, on a later visit;
//               a form with nothing required; the form-free control
//   blank       a drop-down left blank and a tick taken back, saved, reloaded and submitted; what the editor reads
//   press       A23: where the first press lands, by the way the answers were put in, the form's make-up and the
//               window's height (CASES=low- narrows to the cases whose name holds it)
//   files       td13: the upload window's steps, a second upload, "Change File", "Edit", "Delete", HTML and XML,
//               a window left half way, the same after the submit; what the editor's window lists meanwhile
//   editorfile  td12, A24: a file an editor adds in "Review Details", on the reviewer's step 3
//   choice      the "Review Form" choice of the reviewer row's "Edit" window, on and off again
//   roles       A22 and A24 for a reviewer who is also a manager, a section editor or an author
//   internal    {OMP} the form and the files for an Internal Reviewer
//   strict      td14, A17: an ownServer() with "strict = On", then "Off", then no "strict" line: step 3, the dashboard's
//               search and the Submission Library's "Delete"
// Outputs: .reports/U28-stable-3_5_0/ccK4/<part>-<screen>-<run>-<app>.json (+ .png) and the part's answers in
// `<part>-facts-<run>-<app>.json`; a stretch that stopped is a "… FAILED" fact, whatever the exit code. Helpers:
// ./lib.js, ../K3/lib.js, ../K2/lib.js and the root's
// shared/playwright/checks/issues/library-delete-strict-mode-error/lib.js. OPS has no reviewer role: nothing runs there.
const fs = require('fs');
const {forEachApp, loc, note, idle, ownServer} = require('../../../probe');
const L = require('./lib');
const Lib = require('../../../../../../../shared/playwright/checks/issues/library-delete-strict-mode-error/lib.js');
const {flat, sleep, fact, sect, part, snap, actor, closeActor, journal, seed, tabsOf, openRound, rowText, openWindow, readWindow, closeWindow, openEdit, P, toStep3, reload3, pick, sql,
    formList, FORMS, answer, answers, textBox, block, fullKinds, state3, timeline, press, file, HTML, XML, controls, listed, wizard, openUpload, attach, toDetails, finish, upload, actions, openEditFile, editWindow, nameBox, leaveEdit, remove, fetchFile} = L;

const ALL = ['form', 'first', 'blank', 'press', 'files', 'editorfile', 'choice', 'roles', 'internal', 'strict'];

forEachApp(async (app) => {
    const isOMP = app.name === 'omp'; const parts = {};
    const team = (j, ...ks) => ks.map((k) => ({username: j.u[k], role: {ed: 'editor', fund: 'funding'}[k] || 'sectionEditor'}));
    const asks = (j, form, ...ks) => ks.map((k) => ({username: j.u[k], status: 'accepted', ...(form ? {reviewForm: FORMS[form].title} : {})}));
    const one = (j, key, form, rest = {}) => seed(app, j, key, {reviewers: asks(j, form, 'rv1'), ...rest});
    const rec = (a, label = 'Accept Submission') => pick(a, label);

    // =======================================================================================
    parts.form = async () => {
        const j = await journal(app, 'a', ['mgr', 'se', 'au', 'rv1'], {reviewForms: formList('s8', 'full')});
        const s = await one(j, 'a1', 's8', {participants: team(j, 'se')}); const f = await one(j, 'a2', 'full', {participants: team(j, 'se')});
        const rv = await actor(app, j.u.rv1, j.J); const se = await actor(app, j.u.se, j.J);
        await sect('look', async () => {
            await toStep3(rv, s.id, {form: true}); const x = await snap(rv.page, 'step3'); fact('text', flat(x.text.main, 3500)); fact('answers', await answers(rv.page));
            fact('free boxes', await rv.page.locator('iframe[id^="comments"]').count());
            fact('required marks', await rv.page.locator('#reviewStep3Form .req').evaluateAll((e) => e.filter((y) => y.getClientRects().length).map((y) => y.parentElement.innerText.trim().slice(0, 60))));
            fact('headings', await rv.page.locator('#reviewStep3Form h3, #reviewStep3Form h4').allInnerTexts()); for (const n of ['radio', 'line', 'check', 'drop']) await loc(rv.page, `step 3 › review form › ${n}`, block(rv, n));
            await toStep3(rv, f.id, {form: true}); const y = await snap(rv.page, 'step3-eight'); fact('eight', flat(y.text.main, 3500)); fact('eight answers', await answers(rv.page));
        });
        await sect('refused', async () => {
            await reload3(rv, s.id, true); fact('cancelled', await press(rv, 'submit', 'cancelled', {ok: 'Cancel'})); fact('answers after "Cancel"', await answers(rv.page));
            fact('refused', await press(rv, 'submit', 'refused', {ok: 'OK'})); fact('refused, later', await timeline(rv.page, [0, 1500]));
            fact('save after the refusal', await press(rv, 'save', 'refused-saved')); await sleep(6000); fact('6 s later', await state3(rv.page));
            await reload3(rv, s.id, true); fact('after a reload', await state3(rv.page));
        });
        await sect('refused with the rest answered', async () => {
            await answer(rv, 'line', 'line'); await answer(rv, 'check', 'check'); await answer(rv, 'drop', 'drop'); await rec(rv); await sleep(600); fact('partly, before', await state3(rv.page));
            fact('partly refused', await press(rv, 'submit', 'partly-refused', {ok: 'OK'})); await answer(rv, 'radio', 'radio'); await sleep(600); fact('radio answered', await state3(rv.page));
            fact('submitted', await press(rv, 'submit', 'submitted', {ok: 'OK'}));
        });
        await sect('everything saved', async () => {
            await reload3(rv, f.id, true); await rec(rv, 'See Comments'); for (const [k, n] of fullKinds) await answer(rv, k, n); await answer(rv, 'line', 'optional'); await rv.page.locator('h1').first().click(); await sleep(500);
            fact('save, all answered', await press(rv, 'save', 'eight-saved')); await reload3(rv, f.id, true); fact('eight after a reload', {answers: await answers(rv.page), rec: (await L.boxes(rv)).rec, ...(await state3(rv.page))});
            await openRound(se, f); fact('row after the save', await rowText(se, 'Revone')); fact('window after the save', (await readWindow(se, 'Revone', 'eight-saved-window')).text);
            await textBox(rv, 'last').fill(''); await rv.page.locator('h1').first().click(); await sleep(500); fact('one emptied', await state3(rv.page)); fact('save, one emptied', await press(rv, 'save', 'eight-emptied')); await reload3(rv, f.id, true); fact('emptied after a reload', await answers(rv.page));
            await answer(rv, 'line', 'last'); fact('eight submitted', await press(rv, 'submit', 'eight-submitted', {ok: 'OK'}));
            await openRound(se, f); fact('window after the submit', (await readWindow(se, 'Revone', 'eight-window', 'Read Review')).text);
        });
        await sect('step 3 after the submit', async () => {
            await reload3(rv, f.id, true); await snap(rv.page, 'closed'); fact('closed answers', await answers(rv.page)); fact('closed rec', isOMP ? null : await rv.W.recommendationSelect.isEnabled());
            fact('closed buttons', {save: await rv.W.saveForLaterButton.isDisabled(), submit: await rv.W.submitReviewButton.isDisabled()});
            const b = textBox(rv, 'line'); const v = await b.inputValue(); await b.click({timeout: 4000}).catch(() => {}); await rv.page.keyboard.type('XX'); fact('typed into a closed box', {before: v, after: await b.inputValue()});
            if (!isOMP) { await rec(rv, 'Decline Submission'); await sleep(600); fact('closed, recommendation changed', await state3(rv.page)); }
        });
    };

    // =======================================================================================
    parts.first = async () => {
        const j = await journal(app, 'b', ['mgr', 'au', 'rv1'], {reviewForms: formList('s8', 'none', 'full')});
        const mk = async (k, form) => one(j, k, form); const [b1, b2, b3, b4, b5, b6] = [await mk('b1', 's8'), await mk('b2', 's8'), await mk('b3', 'none'), await mk('b4'), await mk('b5', 'full'), await mk('b6', 's8')];
        const rv = await actor(app, j.u.rv1, j.J); const open = async (s, form = true) => { await toStep3(rv, s.id, {form}); };
        await sect('untouched, saved', async () => { await open(b1); fact('at the start', await state3(rv.page)); fact('save untouched', await press(rv, 'save', 'untouched-saved')); fact('later', await timeline(rv.page, [0, 1000])); });
        await sect('typed first', async () => {
            await open(b2); await textBox(rv, 'line').click(); await rv.page.keyboard.type('K', {delay: 5}); fact('after one key', await timeline(rv.page)); await rv.page.keyboard.type('4 first answer', {delay: 5}); await sleep(600); await snap(rv.page, 'typed-first'); fact('typed first', await state3(rv.page));
            fact('typed first, saved', await press(rv, 'save', 'typed-first-saved')); await sleep(5500); fact('typed first, the notice gone', await state3(rv.page)); await reload3(rv, b2.id, true); fact('typed first, reloaded', {...(await state3(rv.page)), answers: await answers(rv.page)});
            await textBox(rv, 'line').click(); await rv.page.keyboard.type(' more', {delay: 5}); await sleep(600); fact('a later visit', await state3(rv.page));
            await answer(rv, 'radio', 'radio'); await sleep(600); fact('the required one answered', await state3(rv.page)); await rec(rv); await sleep(600); fact('and the recommendation', await state3(rv.page)); fact('finished', await press(rv, 'submit', 'typed-first-done', {ok: 'OK'}));
        });
        await sect('chosen first', async () => {
            await open(b6); await block(rv, 'check').getByRole('checkbox', {name: 'Tables', exact: true}).check(); fact('a tick first', await timeline(rv.page)); await reload3(rv, b6.id, true);
            await block(rv, 'radio').getByRole('radio', {name: 'No', exact: true}).check(); fact('the required radio first', await timeline(rv.page)); await reload3(rv, b6.id, true);
            if (!isOMP) { await rec(rv); fact('the recommendation first', await timeline(rv.page)); await snap(rv.page, 'recommendation-first'); await reload3(rv, b6.id, true); }
        });
        await sect('eight, typed first', async () => { await open(b5); await answer(rv, 'small', 'small'); await sleep(600); await snap(rv.page, 'eight-typed-first'); fact('eight, first answer', await state3(rv.page)); });
        await sect('nothing required', async () => {
            await open(b3); await textBox(rv, 'line').click(); await rv.page.keyboard.type('K4 none', {delay: 5}); await sleep(600); await snap(rv.page, 'none-typed'); fact('none required, typed', await state3(rv.page)); fact('none required, saved', await press(rv, 'save', 'none-saved'));
            await reload3(rv, b3.id, true); if (!isOMP) { fact('none required, submitted at "Choose One"', await press(rv, 'submit', 'none-refused', {ok: 'OK'})); await rec(rv); await sleep(500); } fact('none required, submitted', await press(rv, 'submit', 'none-done', {ok: 'OK'}));
        });
        await sect('no form', async () => {
            await open(b4, false); await L.typeBox(rv, 'both', 'K4 free text.'); await L.caretOut(rv); await sleep(600); fact('no form, typed', await state3(rv.page)); fact('no form, saved', await press(rv, 'save', 'noform-saved'));
            if (!isOMP) { await rec(rv, 'See Comments'); await sleep(600); fact('no form, chosen', await state3(rv.page)); }
        });
    };

    // =======================================================================================
    parts.blank = async () => {
        const j = await journal(app, 'k', ['mgr', 'se', 'au', 'rv1'], {reviewForms: formList('s8', 'only-drop')}); const rv = await actor(app, j.u.rv1, j.J); const se = await actor(app, j.u.se, j.J);
        const out = async () => { await rv.page.locator('h1').first().click(); await sleep(500); };
        // the editor's window: which option each question holds
        const reads = async (s, label) => { await openRound(se, s); const w = await openWindow(se, 'Revone', 'Read Review'); await snap(se.page, label); const v = await w.locator('[name^="reviewFormResponses"]').evaluateAll((e) => e.map((x) => /radio|checkbox/.test(x.type) ? `${x.type}:${(x.closest('label') || x.parentElement).innerText.trim()}=${x.checked}` : `${x.type}=${x.tagName === 'SELECT' ? (x.selectedOptions[0] || {}).text : x.value}`)); await closeWindow(se, w, 'Cancel').catch(() => {}); return v; };
        await sect('a required drop-down', async () => {
            const s = await one(j, 'k1', 'only-drop', {participants: team(j, 'se')}); await toStep3(rv, s.id, {form: true}); await rec(rv); await out(); fact('blank', await answers(rv.page)); fact('blank refused', (await press(rv, 'submit', 'drop-refused', {ok: 'OK'})).after); fact('blank saved', (await press(rv, 'save', 'drop-saved')).after);
            await reload3(rv, s.id, true); await snap(rv.page, 'drop-reloaded'); fact('blank after a reload', await answers(rv.page)); fact('blank submitted', (await press(rv, 'submit', 'drop-submitted', {ok: 'OK'})).after); fact('blank, the editor reads', await reads(s, 'drop-editor'));
        });
        await sect('taken back', async () => {
            const s = await one(j, 'k2', 's8', {participants: team(j, 'se')}); await toStep3(rv, s.id, {form: true}); await rec(rv); await answer(rv, 'radio', 'radio'); await answer(rv, 'check', 'check'); await block(rv, 'drop').locator('select').selectOption({label: 'Physics'}); await out(); await press(rv, 'save', null); await reload3(rv, s.id, true); fact('given', await answers(rv.page));
            await block(rv, 'check').getByRole('checkbox', {name: 'Figures', exact: true}).uncheck(); await block(rv, 'drop').locator('select').selectOption({index: 0}); await out(); fact('taken back, on screen', await answers(rv.page)); fact('taken back, saved', (await press(rv, 'save', 'back-saved')).after); fact('taken back, same page', await answers(rv.page));
            await reload3(rv, s.id, true); await snap(rv.page, 'back-reloaded'); fact('taken back, after a reload', await answers(rv.page));
            await block(rv, 'check').getByRole('checkbox', {name: 'Figures', exact: true}).uncheck(); await block(rv, 'drop').locator('select').selectOption({index: 0}); await out(); fact('taken back, submitted', (await press(rv, 'submit', 'back-submitted', {ok: 'OK'})).after); await reload3(rv, s.id, true); fact('taken back, step 3 after the submit', await answers(rv.page)); fact('taken back, the editor reads', await reads(s, 'back-editor'));
        });
        await sect('left blank and submitted', async () => { const s = await one(j, 'k3', 's8', {participants: team(j, 'se')}); await toStep3(rv, s.id, {form: true}); await rec(rv); await answer(rv, 'radio', 'radio'); fact('optional blanks submitted', (await press(rv, 'submit', 'blanks-submitted', {ok: 'OK'})).after); await reload3(rv, s.id, true); fact('optional blanks, step 3 after', await answers(rv.page)); fact('optional blanks, the editor reads', await reads(s, 'blanks-editor')); });
    };

    // =======================================================================================
    parts.press = async () => {
        const j = await journal(app, 'c', ['mgr', 'au', 'rv1'], {reviewForms: formList('line', 'two', 'full', ...Object.keys(FORMS).filter((k) => /^only-/.test(k)))});
        const rv = await actor(app, j.u.rv1, j.J);
        // [name, form, how the text answers go in, {refuse first, press, where the caret goes, recommendation last}]
        const cases = [
            ['refused-keys', 'line', 'keys', {refuse: true}], ['refused-fill', 'line', 'fill', {refuse: true}], ['refused-insert', 'line', 'insert', {refuse: true}], ['refused-paste', 'line', 'paste', {refuse: true}], ['refused-ctrlv', 'line', 'ctrlv', {refuse: true}],
            ['refused-fill-save', 'line', 'fill', {refuse: true, which: 'save'}], ['refused-paste-save', 'line', 'paste', {refuse: true, which: 'save'}], ['refused-keys-save', 'line', 'keys', {refuse: true, which: 'save'}],
            ['eight-fill', 'full', 'fill', {}], ['eight-paste', 'full', 'paste', {}], ['eight-keys', 'full', 'keys', {}], ['eight-fill-out', 'full', 'fill', {out: true}], ['eight-fill-save', 'full', 'fill', {which: 'save'}], ...(isOMP ? [] : [['eight-fill-reclast', 'full', 'fill', {recLast: true}]]),
            ['two-fill', 'two', 'fill', {}], ['two-paste', 'two', 'paste', {}], ['two-keys', 'two', 'keys', {}],
            ...['small', 'line', 'area', 'radio', 'check', 'drop'].map((k) => [`only-${k}`, `only-${k}`, 'fill', {}]), ...(isOMP ? [] : [['only-line-reclast', 'only-line', 'fill', {recLast: true}]]),
            // the window's height: low enough that the buttons are reached by scrolling, tall enough that nothing scrolls
            ['low-refused-fill', 'line', 'fill', {refuse: true, height: 600}], ['low-refused-paste', 'line', 'paste', {refuse: true, height: 600}], ['low-refused-keys', 'line', 'keys', {refuse: true, height: 600}], ['low-two-paste', 'two', 'paste', {height: 600}], ['low-only-line', 'only-line', 'paste', {height: 600}],
            ['tall-refused-fill', 'line', 'fill', {refuse: true, height: 2200}], ['tall-eight-fill', 'full', 'fill', {height: 2200}],
        ];
        for (const [name, form, how, o] of cases.filter((c) => c[0].includes(process.env.CASES || ''))) await sect(name, async () => {
            const s = await one(j, name.replace(/-/g, ''), form); await rv.page.setViewportSize({width: 1280, height: o.height || 900}); await toStep3(rv, s.id, {form: true}); const r = {};
            if (!o.recLast) await rec(rv);
            if (o.refuse) r.refused = (await press(rv, 'submit', null, {ok: 'OK'})).after;
            if (form === 'full') for (const [k, n] of fullKinds) await answer(rv, k, n, how); else if (form === 'two') { await answer(rv, 'line', 'first', how); await answer(rv, 'line', 'last', how); } else if (form === 'line') await answer(rv, 'line', 'line', how); else await answer(rv, form.replace('only-', ''), form.replace('only-', ''), how);
            if (o.recLast) await rec(rv); if (o.out) { await rv.page.locator('h1').first().click(); await sleep(500); }
            if (name === 'refused-keys') r.typed = await timeline(rv.page);
            if (how !== 'keys') await sleep(400);
            r.first = await press(rv, o.which || 'submit', `${name}-first`); const lost = o.which === 'save' ? !r.first.sent.length : !r.first.asked;
            r.lost = lost; if (lost) r.second = await press(rv, o.which || 'submit', `${name}-second`);
            const asked = o.which !== 'save' && (r.second || r.first).asked; if (asked) { await rv.W.answerSubmitConfirm('OK'); await rv.W.expectCompleted().catch(() => {}); r.end = (await state3(rv.page)).tab; } fact(name, r);
        });
    };

    // =======================================================================================
    parts.files = async () => {
        const j = await journal(app, 'd', ['mgr', 'ed', 'se', 'au', 'rv1']); const s = await one(j, 'd1', null, {participants: team(j, 'se')});
        const rv = await actor(app, j.u.rv1, j.J); const se = await actor(app, j.u.se, j.J);
        const look = async (label, how) => { await openRound(se, s); const w = await readWindow(se, 'Revone', label, how); fact(`${label}: editor's list`, {title: w.title, files: w.files, row: await rowText(se, 'Revone')}); };
        await sect('the first upload', async () => {
            await toStep3(rv, s.id); fact('empty', await listed(rv)); fact('above the list', flat(await rv.page.locator('#reviewStep3Form').innerText(), 6000).match(/Upload \|.{0,260}/));
            fact('step 1', await openUpload(rv, 'w1')); fact('attached', await attach(rv, file('k4-one.txt'))); await snap(rv.page, 'w1-attached'); fact('step 1 attached', await controls(wizard(rv)));
            fact('step 2', await toDetails(rv, 'w2')); fact('step 3', await finish(rv, 'w3')); await snap(rv.page, 'listed-one'); fact('listed', await listed(rv)); await look('ed-one'); await reload3(rv, s.id); fact('listed after a reload', await listed(rv));
        });
        await sect('a corrected version', async () => { fact('step 1, one listed', await openUpload(rv, 'w1-one-listed')); await attach(rv, file('k4-one.txt', 'Reviewer file k4-one.txt, corrected')); const d = await toDetails(rv); fact('corrected, step 2', d); await finish(rv); fact('corrected listed', await listed(rv)); await reload3(rv, s.id); fact('corrected after a reload', await listed(rv)); });
        await sect('Change File', async () => {
            await openUpload(rv); fact('first pick', await attach(rv, file('k4-wrong.txt'))); fact('second pick', await attach(rv, file('k4-right.txt'))); await snap(rv.page, 'changed-file'); await toDetails(rv); await finish(rv); await snap(rv.page, 'changed-listed'); fact('Change File listed', await listed(rv)); await reload3(rv, s.id); fact('Change File after a reload', await listed(rv));
        });
        await sect('Edit', async () => {
            const e = await openEditFile(rv, 'k4-right.txt', 'edit'); fact('Edit', e); await nameBox(rv).fill('k4-renamed.txt'); await editWindow(rv).getByRole('button', {name: 'Save', exact: true}).click(); await editWindow(rv).waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); await sleep(800); await snap(rv.page, 'edit-saved'); fact('renamed', {...(await listed(rv)), notices: (await state3(rv.page)).notices}); await reload3(rv, s.id); fact('renamed after a reload', await listed(rv));
            await openEditFile(rv, 'k4-renamed.txt'); await nameBox(rv).fill(''); await editWindow(rv).getByRole('button', {name: 'Save', exact: true}).click(); await sleep(2500); await snap(rv.page, 'edit-emptied'); fact('an emptied name', {open: await editWindow(rv).isVisible(), window: await controls(editWindow(rv)).catch(() => null), alerts: rv.dialogs.slice(-1)}); if (await editWindow(rv).isVisible()) await leaveEdit(rv, 'Cancel'); await reload3(rv, s.id); fact('emptied after a reload', await listed(rv));
            const out = {}; for (const caret of ['in', 'out']) for (const way of ['Cancel', 'Close', 'Escape']) { rv.answer = 'accept'; await openEditFile(rv, 'k4-renamed.txt'); await nameBox(rv).click(); await rv.page.keyboard.type('X'); if (caret === 'out') { await editWindow(rv).locator('h1,h2').first().click(); await sleep(300); } out[`${way}, caret ${caret}`] = await leaveEdit(rv, way); await reload3(rv, s.id); out[`${way}, caret ${caret}`].list = (await listed(rv)).rows.filter((x) => /renamed/.test(x)); } fact('Edit left with a changed name', out);
        });
        await sect('Delete', async () => { fact('Delete, Cancel', await remove(rv, 'k4-wrong.txt', 'Cancel', 'delete-cancelled')); await reload3(rv, s.id); fact('Delete, OK', await remove(rv, 'k4-wrong.txt', 'OK', 'deleted')); await reload3(rv, s.id); fact('deleted after a reload', await listed(rv)); });
        await sect('HTML and XML', async () => {
            for (const [n, b] of [['k4-page.html', HTML], ['k4-data.xml', XML]]) { const x = await upload(rv, file(n, b), n.replace('.', '-')); fact(`${n} upload`, {details: x.details, confirm: x.confirm.alerts, list: x.list}); await reload3(rv, s.id); fact(`${n} after a reload`, (await listed(rv)).rows); const e = await openEditFile(rv, n, `edit-${n.replace('.', '-')}`); fact(`${n} Edit`, e); await leaveEdit(rv, 'Cancel'); await reload3(rv, s.id); }
        });
        await sect('left half way', async () => { await reload3(rv, s.id);
            const o = {}; for (const [k, way] of [['left1', 'Cancel'], ['left2', 'Close']]) { await openUpload(rv); await attach(rv, file(`k4-${k}.txt`)); const d0 = rv.dialogs.length; const w = wizard(rv); if (way === 'Cancel') await w.getByRole('link', {name: 'Cancel', exact: true}).click(); else await w.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(2500); o[way] = {asked: rv.dialogs.slice(d0), open: await w.isVisible().catch(() => false), list: (await listed(rv)).rows}; await reload3(rv, s.id); o[way].reload = (await listed(rv)).rows; } fact('upload window left at step 1 with a file', o);
            await openUpload(rv); await attach(rv, file('k4-left3.txt')); await toDetails(rv); await wizard(rv).locator('input[name^="name"]').filter({visible: true}).first().fill('k4-left3-new.txt'); await wizard(rv).locator('h1,h2').first().click(); await sleep(500); const d0 = rv.dialogs.length; await wizard(rv).getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(2500); await reload3(rv, s.id); fact('left at step 2', {asked: rv.dialogs.slice(d0), list: (await listed(rv)).rows});
        });
        await sect('submitted', async () => {
            await look('ed-before-submit'); await reload3(rv, s.id); await rec(rv); fact('submit', (await press(rv, 'submit', 'submitted', {ok: 'OK'})).after); await reload3(rv, s.id); await snap(rv.page, 'closed'); const l = await listed(rv); fact('closed list', l); fact('closed controls', (await actions(rv, 'k4-one.txt')).links);
            await reload3(rv, s.id); fact('closed Edit', await openEditFile(rv, 'k4-renamed.txt', 'closed-edit')); await nameBox(rv).fill('k4-after-submit.txt'); await editWindow(rv).getByRole('button', {name: 'Save', exact: true}).click(); await editWindow(rv).waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); await sleep(800); await snap(rv.page, 'closed-renamed'); fact('closed, renamed', (await listed(rv)).rows); await reload3(rv, s.id); fact('closed, renamed, after a reload', await listed(rv));
            fact('own file after the submit, the name pressed', await fetchFile(rv, 'k4-one.txt')); await reload3(rv, s.id); fact('closed HTML Edit', await openEditFile(rv, 'k4-page.html', 'closed-edit-html')); await leaveEdit(rv, 'Cancel'); await look('ed-read', 'Read Review'); await look('ed-details-after', 'Review Details');
        });
    };

    // =======================================================================================
    parts.editorfile = async () => {
        const j = await journal(app, 'e', ['mgr', 'ed', 'se', 'au', 'rv1']); const rv = await actor(app, j.u.rv1, j.J);
        for (const [key, who] of [['e1', 'se'], ['e2', 'ed'], ['e3', 'admin']]) await sect(`added by ${who}`, async () => {
            const s = await one(j, key, null, {participants: team(j, 'se', 'ed')}); const own = `k4-own-${key}.txt`; const add = `k4-added-${key}.txt`; await toStep3(rv, s.id); if (who !== 'ed') await upload(rv, file(own));
            const a = await actor(app, j.u[who] || who, j.J); await openRound(a, s); const w = await openWindow(a, 'Revone', 'Review Details'); fact(`${key} editor's window before`, await listed(a, 'editor')); const u = await upload(a, file(add), null, 'editor'); fact(`${key} editor's upload`, {step1: {tabs: u.open.tabs, fields: u.open.fields, title: u.open.title}, list: u.list}); await snap(a.page, `${key}-editor`); await closeWindow(a, w, 'Cancel').catch(() => {});
            await reload3(rv, s.id); if (who === 'ed') { await upload(rv, file(own)); await reload3(rv, s.id); } await snap(rv.page, `${key}-reviewer`); fact(`${key} reviewer's list`, await listed(rv)); fact(`${key} controls`, {added: (await actions(rv, add)).links, own: (await actions(rv, own)).links}); await reload3(rv, s.id);
            fact(`${key} Edit`, await openEditFile(rv, add, `${key}-edit`)); fact(`${key} Edit left`, await leaveEdit(rv, 'Close')); await reload3(rv, s.id); fact(`${key} Delete`, await remove(rv, add, 'OK', `${key}-delete`)); await reload3(rv, s.id); fact(`${key} after a reload`, (await listed(rv)).rows);
            fact(`${key} the name pressed`, {own: await fetchFile(rv, own), added: {...await fetchFile(rv, add, `${key}-name`), page: (await rv.page.locator('body').innerText()).slice(0, 200)}}); await reload3(rv, s.id);
            await openRound(a, s); fact(`${key} editor's window after`, (await readWindow(a, 'Revone', `${key}-editor-after`)).files);
            await rec(rv); await press(rv, 'submit', null, {ok: 'OK'}); await reload3(rv, s.id); fact(`${key} after the submit`, {rows: (await listed(rv)).rows, controls: (await actions(rv, add)).links}); await reload3(rv, s.id); fact(`${key} Edit after the submit`, await openEditFile(rv, add, `${key}-edit-closed`)); await leaveEdit(rv, 'Close'); await closeActor(a);
        });
    };

    // =======================================================================================
    parts.choice = async () => {
        const j = await journal(app, 'g', ['mgr', 'se', 'au', 'rv1'], {reviewForms: formList('s8')}); const s = await one(j, 'g1', null, {participants: team(j, 'se')}); const rv = await actor(app, j.u.rv1, j.J); const se = await actor(app, j.u.se, j.J);
        const what = async () => ({title: await rv.page.locator('#reviewStep3Form h3').allInnerTexts(), questions: (await answers(rv.page)).length, boxes: await rv.page.locator('iframe[id^="comments"]').count()});
        const choose = async (label) => { await openRound(se, s); const m = await openEdit(se, 'Revone'); const sel = m.locator('select[name="reviewFormId"]'); const o = {options: await sel.locator('option').allInnerTexts(), was: await sel.evaluate((e) => e.selectedOptions[0].text)}; await sel.selectOption({label}); await snap(se.page, `edit-${label.replace(/\W+/g, '-').toLowerCase()}`); await P.saveEditReview(se.page, m); await idle(se.page); return o; };
        await sect('no form', async () => { await toStep3(rv, s.id); fact('step 3 without', await what()); });
        await sect('a form', async () => { fact('Edit window', await choose(FORMS.s8.title)); await reload3(rv, s.id, true); await snap(rv.page, 'step3-with'); fact('step 3 with', await what()); });
        await sect('none again', async () => { const m = await choose('None / Free Form Review').catch((e) => flat(e.message, 300)); fact('back', m); await reload3(rv, s.id); await snap(rv.page, 'step3-back'); fact('step 3 back', await what()); });
    };

    // =======================================================================================
    parts.roles = async () => {
        const j = await journal(app, 'h', ['mgr', 'se', 'au', 'mrv', 'srv', 'arv']);
        for (const k of ['mrv', 'srv', 'arv']) await sect(k, async () => {
            const s = await seed(app, j, k, {reviewers: asks(j, null, k), participants: team(j, 'se')}); const rv = await actor(app, j.u[k], j.J); await toStep3(rv, s.id); const x = await upload(rv, file('k4-page.html', HTML), `${k}-html`); fact(`${k} HTML`, {alerts: x.details.alerts, loading: x.details.loading, text: x.details.text, list: x.list.rows});
            await reload3(rv, s.id); const e = await openEditFile(rv, 'k4-page.html', `${k}-edit-html`); fact(`${k} HTML Edit`, {alerts: e.alerts, loading: e.loading, text: e.text}); await leaveEdit(rv, 'Cancel');
            const a = await actor(app, j.u.se, j.J); await openRound(a, s); await openWindow(a, L.PEOPLE[k].slice(0, 2).join(' '), 'Review Details'); await upload(a, file('k4-added.txt'), null, 'editor'); await closeActor(a); await reload3(rv, s.id); fact(`${k} list`, (await listed(rv)).rows);
            const d = await openEditFile(rv, 'k4-added.txt', `${k}-edit-added`); fact(`${k} added Edit`, {fields: d.fields, text: d.text, links: d.links, alerts: d.alerts}); await leaveEdit(rv, 'Close'); await reload3(rv, s.id); fact(`${k} added Delete`, await remove(rv, 'k4-added.txt', 'OK', `${k}-delete-added`)); await reload3(rv, s.id); fact(`${k} list after a reload`, (await listed(rv)).rows); await closeActor(rv);
        });
    };

    // =======================================================================================
    parts.internal = async () => {
        if (!isOMP) return; const j = await journal(app, 'i', ['mgr', 'se', 'au', 'irv'], {reviewForms: formList('s8')});
        const s = await seed(app, j, 'i1', {internal: true, reviewers: asks(j, 's8', 'irv'), participants: team(j, 'se')}); const rv = await actor(app, j.u.irv, j.J);
        await sect('internal', async () => {
            await toStep3(rv, s.id, {form: true}); fact('list', await listed(rv)); await answer(rv, 'line', 'line'); await sleep(600); fact('first answer', await state3(rv.page)); fact('refused', (await press(rv, 'submit', 'refused', {ok: 'OK'})).after);
            await reload3(rv, s.id, true); const x = await upload(rv, file('k4-internal.txt')); fact('upload', {tabs: x.open.tabs, fields: x.open.fields, details: x.details.fields, list: x.list}); const h = await upload(rv, file('k4-page.html', HTML), 'html'); fact('HTML', {alerts: h.details.alerts, loading: h.details.loading, list: h.list.rows}); await reload3(rv, s.id, true); fact('Edit', await openEditFile(rv, 'k4-internal.txt', 'edit')); await leaveEdit(rv, 'Cancel'); await reload3(rv, s.id, true);
            await answer(rv, 'radio', 'radio'); fact('submit', (await press(rv, 'submit', 'submitted', {ok: 'OK'})).after); await reload3(rv, s.id, true); fact('closed', {upload: (await listed(rv)).upload, controls: (await actions(rv, 'k4-internal.txt')).links});
        });
    };

    // =======================================================================================
    parts.strict = async () => {
        const j = await journal(app, 's', ['mgr', 'se', 'au', 'rv1'], {reviewForms: formList('s8')}); const s = await one(j, 's1', null, {participants: team(j, 'se'), files: [{file: 'article.pdf'}]}); const f = await one(j, 's2', 's8', {participants: team(j, 'se')});
        { const a = await actor(app, j.u.rv1, j.J); for (const x of [s, f]) await toStep3(a, x.id, {form: x === f}); await upload(a, file('k4-before.txt')); await closeActor(a); }
        const own = await ownServer(app, {config: [['general', 'strict', 'On']]});
        try {
            const line = (v) => { const t = fs.readFileSync(own.app.configFile, 'utf8').split('\n').filter((x) => !/^\s*strict\s*=/.test(x)); if (v) t.splice(t.findIndex((x) => x.trim() === '[general]') + 1, 0, `strict = ${v}`); fs.writeFileSync(own.app.configFile, t.join('\n')); return t.filter((x) => /^\s*strict\s*=/.test(x)); };
            for (const [name, v] of [['on', 'On'], ['off', 'Off'], ['absent', null]]) await sect(`strict ${name}`, async () => {
                fact(`${name}: the file's line`, line(v)); const a = await actor(own.app, j.u.rv1, j.J); const got = []; a.page.on('response', async (r) => { if (/reviewer-review-attachments-grid|queries-grid/.test(r.url())) got.push({call: r.url().replace(/.*\$\$\$call\$\$\$/, '').slice(0, 230), status: r.status(), body: flat(await r.text().catch(() => ''), 160)}); });
                for (const [k, x] of [['free', s], ['form', f]]) { got.length = 0; const d0 = a.dialogs.length; await a.page.goto(a.W.url(x.id, 3)); await a.W.expectStep(3); await sleep(10000); await snap(a.page, `${name}-${k}`); fact(`${name}, ${k}`, {files: flat(await L.grid(a).innerText(), 300), upload: await a.page.getByRole('link', {name: 'Upload File', exact: true}).count(), reviewFiles: flat(await a.page.locator('#reviewFilesStep3').innerText(), 200), discussions: flat(await a.page.locator('#queriesGrid').innerText(), 200), dialogs: a.dialogs.slice(d0), answers: got.slice()}); }
                await rec(a); fact(`${name}, submit`, (await (async () => { await a.page.goto(a.W.url(s.id, 3)); await a.W.expectStep(3); await sleep(3000); return press(a, 'submit', null); })()).asked); await closeActor(a);
                // the other two screens A17 names: the Submission Library's "Delete" and the dashboard's search
                await sect(`strict ${name}, library and search`, async () => {
                    const e = await actor(own.app, j.u.se, j.J); const at = {...own.app, contextPath: j.J}; const calls = Lib.watchCalls(e.page, /delete-file|_submissions/);
                    await e.page.goto(own.app.url(`/index.php/${j.J}/dashboard/editorial`)); await idle(e.page); const box = e.page.getByRole('searchbox', {name: /Search submissions/}).or(e.page.getByRole('textbox', {name: /Search submissions/})).first(); calls.step = 'search';
                    const rows = async () => (await e.page.locator('main table tbody tr').allInnerTexts()).map((x) => flat(x, 90)); const before = await rows(); await box.click(); await box.pressSequentially('Study', {delay: 40}); await sleep(3000); await idle(e.page); await snap(e.page, `${name}-search`);
                    fact(`${name}, search`, {before, after: await rows(), heading: (await e.page.locator('main h1').allInnerTexts()).map((x) => flat(x)), calls: calls.since('search').map((c) => `${c.status} ${c.url} ${c.status >= 400 ? c.body : ''}`), dialogs: (await e.page.locator('[role=dialog]:visible').allInnerTexts()).map((x) => flat(x, 200))});
                    calls.step = 'delete'; const seen = {dialogs: e.dialogs}; const list = await Lib.openSubmissionLibrary(e.page, at, s.id); await Lib.addFile(list, `k4 doc ${name}`, 'Other'); await sleep(800); const d = await Lib.deleteRead(e.page, at, list, `k4 doc ${name}`, 'Other', seen); await snap(e.page, `${name}-library`); fact(`${name}, library`, {...d, calls: calls.since('delete').filter((c) => /delete-file/.test(c.url)).map((c) => `${c.status} ${c.url}`)}); await closeActor(e);
                });
            });
        } finally { await own.close(); }
    };

    if (app.name === 'ops') { console.log('OPS has no reviewer role: nothing to run'); return; }
    const want = process.env.PART && process.env.PART !== 'all' ? process.env.PART.split(',') : ALL;
    for (const p of ALL.filter((x) => want.includes(x))) await part(p, parts[p]);
});
