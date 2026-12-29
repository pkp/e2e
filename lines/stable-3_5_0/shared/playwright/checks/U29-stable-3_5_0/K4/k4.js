// U29 "Review setup & review forms" on stable-3_5_0, claim check chunk K4: the "Review Forms" list and the form
// window. Spec lines/stable-3_5_0/docs/specs/U29-review-setup-and-review-forms.md: Fields "Review Forms" (87-101),
// Rules 12 and 13, Side effects "Review form actions", Settings "A section's default Review Form", Cross-feature
// "Sections"; register A2, A8, A9, A19, A21.
//
// Run, one process per part, several parts side by side (each seeds its own journal or press; no part reads
// another's file, no part changes the site's settings):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U29-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=<part> \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U29-stable-3_5_0/K4/k4.js
// PART takes one name or several with commas; without it every part runs in turn. Parts (OJS and OMP but for `ops`):
//   life       the empty list, "Create Review Form" (refused and saved), where a new form lands, "Order" from two
//              forms on, the item window's two refusals, the "Confirm" window left without an answer
//   offer      requests in every state on one form: the two counts, the row's links, the "Review Form" list of Add
//              Reviewer and of each request's "Edit", as Manager, Section Editor and Site Administrator
//   active     Rule 12a, A2, A9: "Active" both ways on a form in use, the reviewer's step 3, the "Edit" window's
//              "OK", the answers back and gone; then the same with no active form left
//   copyorder  Rules 12b to 12d, items' order and delete, the messages sent
//   window     Rule 13 and 13a on a journal with two form languages
//   ways       13a with one form language; the description alone; the create window; Back; a reload
//   stalesave, stalecopy, staletick, staletabs, staleorder    A21, a second manager's (or tab's) new form
//   declined   A8
//   inuse      the list and the window out of date against a request, or a second manager's delete
//   section    OJS a section's default form; OMP the series window (control)
//   newctx     the list on a journal or press made on "Create Journal" / "Create Press"
//   ops        the preprint server: no "Review" tab, no "Review Form" in the section window (read only)
// Outputs: .reports/U29-stable-3_5_0/ccK4/<part>-<screen>-<run>-<app>.json (+ .png), the part's answers in
// `<part>-facts-<run>-<app>.json`; a stretch that stopped is a "… FAILED" fact, whatever the exit code. Helpers:
// ./lib.js, ../../U28-stable-3_5_0/K3/lib.js and ../../U28-stable-3_5_0/K2/lib.js.
const path = require('path');
const {forEachApp, idle, sql, serverLog, outFile} = require('../../../probe');
const L = require('./lib');
const {REPO, SAVED, flat, sleep, fact, sect, part, snap, actor, closeActor, seed, journal, ask, mails, until, open, list, lines, row, controls, notices, quiet, answer, press, tick, startOrder, drag, win,
    isOpen, gone, edit, tabs, preview, items, errorsIn, dialogsSince, description, typeDescription, addList, editList, step3} = L;

const NONE = 'None / Free Form Review';
const Q = [{question: 'Is the sample adequate?', description: 'Consider the sampling frame.', type: 'radiobuttons', options: ['Yes', 'No']}, {question: 'Further remarks', type: 'textarea'}];
const form = (title, extra = {}) => ({title, description: `${title} instructions.`, elements: Q, ...extra});

forEachApp(async (app) => {
    const isOMP = app.name === 'omp'; const parts = {};
    const closeBtn = (a) => win(a).getByRole('button', {name: /^Close/}).first();
    const cancelLink = (a) => win(a).getByRole('link', {name: 'Cancel', exact: true});
    /** The page errors and 5xx answers of a browser from now on. */
    const failures = (a) => { const f = []; a.page.on('pageerror', (e) => f.push(`script: ${flat(e.message, 200)}`)); a.page.on('response', (r) => { if (r.status() >= 500) f.push(`${r.status()} ${r.request().method()} ${r.url().split('$$$call$$$').pop().slice(0, 140)}`); }); return f; };
    /** Step 3 of a reviewer, opened afresh. */
    const reviewer3 = async (rv, s, label) => { await rv.page.goto(rv.W.url(s.id, 3)); await rv.W.expectOpen(); await rv.W.expectStep(3); await idle(rv.page); await sleep(500); await snap(rv.page, label); return step3(rv); };

    parts.life = async () => {
        const j = await journal(app, 'a', ['mgr', 'au']); const a = await actor(app, j.u.mgr, j.J); const F = () => a.F;
        await sect('empty', async () => { await open(a); await snap(a.page, 'empty'); fact('empty list', await list(a)); });
        await sect('create refused', async () => {
            await F().openCreateForm(); await idle(a.page); await snap(a.page, 'create');
            fact('create window', {heading: flat(await F().windowHeading().innerText()), fields: (await F().formFields.locator('label').allInnerTexts()).map((x) => x.trim()), titles: await F().formFields.locator('input[name^="title["]').count(), text: flat(await F().formFields.innerText(), 300)});
            await F().pressFormSave(); const n = await notices(a, 2500); await snap(a.page, 'create-refused');
            fact('empty Title saved', {open: await isOpen(a), errors: await errorsIn(a, F().formFields), notices: n, under: await F().formFields.locator('label.error:visible').first().evaluate((e) => { const b = document.querySelector('form#reviewFormForm input[name^="title["]').getBoundingClientRect(); const r = e.getBoundingClientRect(); return Math.round(r.top - b.bottom); })});
        });
        await sect('create saved', async () => {
            await F().titleInput.fill('First form'); await F().pressFormSave(); const n = await notices(a, 2500); fact('created', {closed: await gone(a), notices: n, ...(await list(a))}); await snap(a.page, 'one-form');
            fact('links of a new form', (await controls(a, 'First form')).links); await quiet(a);
            await F().openCreateForm(); await F().titleInput.fill('Second form'); await typeDescription(a, 'Second instructions.'); await F().pressFormSave(); await gone(a); await idle(a.page); await snap(a.page, 'two-forms'); fact('two forms', await list(a));
            await open(a); fact('two forms after a reload', await list(a));
        });
        await sect('confirm left', async () => {
            const box = F().activeBox(row(a, 'First form')); await box.click(); const d = a.page.getByRole('dialog').filter({hasText: 'Are you sure'}).last(); await d.waitFor(); await a.page.keyboard.press('Escape'); await sleep(1500);
            fact('Escape on Confirm', {gone: !(await d.isVisible().catch(() => false)), ticked: await box.isChecked()}); if (await d.isVisible().catch(() => false)) await d.getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(600);
        });
        await sect('item refusals', async () => {
            await edit(a, 'First form'); await F().openWindowTab('Form Items'); await idle(a.page); await snap(a.page, 'items-empty'); fact('items of a new form', flat(await F().itemsGrid().innerText(), 200));
            await F().openCreateItem(); await F().awaitItemWindowReady(); await idle(a.page); await snap(a.page, 'item-window'); fact('item window', flat(await F().itemWindowHeading().innerText()));
            const save = async (label) => { await quiet(a); await F().itemSaveButton.click(); const n = await notices(a, 3000); await snap(a.page, label); return {open: await F().itemForm.isVisible(), errors: await errorsIn(a, F().itemForm), notices: n}; };
            fact('all empty', await save('item-all-empty')); await F().itemTypeSelect.selectOption({label: 'Extended text box'}); fact('Item empty, type chosen', await save('item-no-question'));
            await F().fillItem({question: 'What is new here?', type: 'Extended text box'}); await quiet(a); await F().itemSaveButton.click(); fact('item saved', {notices: await notices(a, 3000), items: await items(a)}); await idle(a.page);
            const c = await F().rowControls(F().itemRow('What is new here?')); await F().control(c, 'Edit').click(); await F().awaitItemWindowReady(); await idle(a.page); await snap(a.page, 'item-edit'); fact('item edit window', flat(await F().itemWindowHeading().innerText()));
            await quiet(a); await F().saveOpenItem(); fact('item saved again', (await notices(a, 2500)).map((x) => x.text));
            const dl = await F().pressItemDelete(F().itemRow('What is new here?')); await quiet(a); await dl.getByRole('button', {name: 'OK', exact: true}).click(); const n = await notices(a, 5500); await snap(a.page, 'item-deleted'); fact('item deleted', {notices: n, items: await items(a)});
            await closeBtn(a).click(); await gone(a); fact('messages sent', await mails(app, j));
        });
    };

    parts.offer = async () => {
        const j = await journal(app, 'b', ['mgr', 'se', 'au', 'rv1', 'rv2', 'rv3', 'rv4', 'rv5', 'sp', 'irv'], {reviewForms: [form('Gamma'), form('Omega'), form('Psi'), form('Idle', {active: false})]});
        const team = [{username: j.u.se, role: 'sectionEditor'}];
        const s = await seed(app, j, 's1', {participants: team, reviewers: [ask(j, 'rv1', 'invited', 'Gamma'), ask(j, 'rv2', 'accepted', 'Gamma'), ask(j, 'rv3', 'declined', 'Gamma'), ask(j, 'rv4', 'completed', 'Gamma'), ask(j, 'rv5', 'accepted', 'Gamma')]});
        const s2 = await seed(app, j, 's2', {participants: team, reviewers: [ask(j, 'rv5', 'accepted', 'Omega'), ask(j, 'rv4', 'completed', 'Psi')]});
        const a = await actor(app, j.u.mgr, j.J);
        await sect('counts', async () => { await open(a); const o = {}; for (const t of ['Gamma', 'Omega', 'Psi', 'Idle']) o[t] = (await controls(a, t)).links; await snap(a.page, 'counts'); fact('list', await lines(a)); fact('links', o); });
        await sect('edit windows', async () => { const o = {}; await L.openRound(a, s); for (const k of ['rv1', 'rv2', 'rv3', 'rv4', 'rv5']) o[k] = await editList(a, s, j.n[k], `edit-mgr-${k}`, {open: false}); fact('Manager: Edit', o); });
        await sect('add', async () => { fact('Manager: Add Reviewer', await addList(a, s, j.n.sp, 'add-mgr')); });
        for (const who of ['se', 'admin']) await sect(`as ${who}`, async () => { const b = await actor(app, j.u[who] || who, j.J); fact(`${who}: Add Reviewer`, await addList(b, s, j.n.sp, `add-${who}`)); fact(`${who}: Edit, in progress`, await editList(b, s, j.n.rv2, `edit-${who}-rv2`)); fact(`${who}: Edit, completed`, await editList(b, s, j.n.rv4, `edit-${who}-rv4`)); await closeActor(b); });
        if (isOMP) await sect('internal', async () => { const i = await seed(app, j, 'i1', {internal: true, participants: team}); fact('Internal Review: Add Reviewer', await addList(a, i, j.n.irv, 'add-internal')); });
        await sect('cancelled', async () => {
            await L.openRound(a, s2); await L.cancelReviewer(a, j.n.rv5); await snap(a.page, 'cancelled-row'); fact('the cancelled row', await L.rowText(a, j.n.rv5)); fact('Edit after the cancel', await editList(a, s2, j.n.rv5, 'edit-mgr-cancelled', {open: false}));
            await open(a); const o = {}; for (const t of ['Omega', 'Psi']) o[t] = (await controls(a, t)).links; await snap(a.page, 'counts-cancelled'); fact('list after the cancel', await lines(a)); fact('links after the cancel', o);
        });
    };

    parts.active = async () => {
        const j = await journal(app, 'c', ['mgr', 'se', 'au', 'rv1', 'rv2', 'rv4', 'sp'], {reviewForms: [form('Alpha'), form('Beta'), form('Gamma')]}); const team = [{username: j.u.se, role: 'sectionEditor'}];
        const s1 = await seed(app, j, 's1', {participants: team, reviewers: [ask(j, 'rv1', 'accepted', 'Alpha')]}); const s2 = await seed(app, j, 's2', {participants: team, reviewers: [ask(j, 'rv2', 'accepted', 'Gamma'), ask(j, 'rv4', 'completed', 'Beta')]});
        const [m, se, r1, r2] = await Promise.all([actor(app, j.u.mgr, j.J), actor(app, j.u.se, j.J), actor(app, j.u.rv1, j.J), actor(app, j.u.rv2, j.J)]);
        await sect('answers', async () => { for (const [r, s] of [[r1, s1], [r2, s2]]) { await L.toStep3(r, s.id, {form: true}); await r.W.formRadio('Yes').check(); await r.page.locator('#reviewStep3Form textarea[name^="reviewFormResponses"]').fill('Kept answer.'); await r.W.saveForLater(); await idle(r.page); } fact('step 3 answered', await reviewer3(r1, s1, 'rv1-1-answered')); });
        await sect('off', async () => {
            await open(m); fact('list before', await lines(m)); fact('untick, Cancel', await tick(m, 'Alpha', 'Cancel', 'off-cancel')); fact('untick, OK', await tick(m, 'Alpha', 'OK', 'off-ok')); fact('list off', await lines(m)); fact('links off', (await controls(m, 'Alpha')).links);
            await open(m); fact('list off after a reload', await lines(m)); fact('step 3, form off', await reviewer3(r1, s1, 'rv1-2-off'));
            fact('tick again, Cancel (in use)', await tick(m, 'Alpha', 'Cancel', 'on-cancel'));
        });
        await sect('edit window', async () => {
            fact('Add Reviewer, Alpha off', await addList(se, s1, j.n.sp, 'add-alpha-off')); fact('Edit, Alpha off, Cancel', await editList(se, s1, j.n.rv1, 'edit-alpha-off-cancel')); fact('step 3 after Cancel', (await reviewer3(r1, s1, 'rv1-3-cancel')).answers);
            fact('Edit, Alpha off, OK', await editList(se, s1, j.n.rv1, 'edit-alpha-off', {how: 'OK'})); fact('step 3 after OK', await reviewer3(r1, s1, 'rv1-4-detached')); await open(m); fact('list after OK', await lines(m)); fact('links after OK', (await controls(m, 'Alpha')).links);
        });
        await sect('back', async () => { fact('ticked again', await tick(m, 'Alpha', 'OK', 'on-again')); fact('attached again', await editList(se, s1, j.n.rv1, 'edit-attach', {how: 'OK', choose: 'Alpha'})); fact('step 3, attached again', await reviewer3(r1, s1, 'rv1-5-back')); });
        await sect('deleted', async () => {
            const stored = () => sql(app, `select count(*) from review_form_responses where review_id in (select review_id from review_assignments where submission_id=${s1.id})`).trim();
            await open(m); await tick(m, 'Alpha', 'OK'); await editList(se, s1, j.n.rv1, 'edit-detach-again', {how: 'OK'}); const before = stored(); await open(m); fact('Delete', await press(m, 'Alpha', 'Delete', 'OK', 'delete-detached')); fact('list after Delete', await lines(m)); fact('answers stored before and after', [before, stored()]); fact('step 3 after Delete', await reviewer3(r1, s1, 'rv1-6-deleted'));
        });
        await sect('none active', async () => {
            await tick(m, 'Beta', 'OK'); await tick(m, 'Gamma', 'OK'); fact('list, none active', await lines(m)); fact('Add Reviewer, none active', await addList(se, s2, j.n.sp, 'add-none')); fact('Edit, none active, Cancel', await editList(se, s2, j.n.rv2, 'edit-none-cancel')); fact('step 3, none active', (await reviewer3(r2, s2, 'rv2-1-none')).answers);
            fact('Edit, none active, OK', await editList(se, s2, j.n.rv2, 'edit-none', {how: 'OK'})); fact('step 3 after that OK', await reviewer3(r2, s2, 'rv2-2-after')); fact('completed review, its form off: Edit, OK', await editList(se, s2, j.n.rv4, 'edit-completed-off', {how: 'OK'})); await open(m); fact('list after that OK', await lines(m)); await snap(m.page, 'list-end'); fact('messages sent', await mails(app, j));
        });
    };

    parts.copyorder = async () => {
        const j = await journal(app, 'd', ['mgr', 'au', 'rv1', 'sp'], {reviewForms: [form('One', {elements: [{...Q[0], required: true}, {...Q[1], included: false}]}), form('Two'), form('Three', {active: false})]});
        const s = await seed(app, j, 's1', {reviewers: [ask(j, 'rv1', 'accepted', 'Two')]}); const a = await actor(app, j.u.mgr, j.J); const g = () => a.F.grid; const link = (n) => g().getByRole('link', {name: n, exact: true});
        await sect('order', async () => {
            await open(a); fact('before', await lines(a)); fact('Add Reviewer before', await addList(a, s, j.n.sp, 'add-before')); await open(a);
            await startOrder(a); await snap(a.page, 'ordering'); const o = await list(a); fact('ordering mode', {above: o.above, below: o.below, handles: await g().locator('.pkp_linkaction_moveItem:visible').count()});
            await drag(a, g(), 'Three', 'One'); fact('dragged', await lines(a)); await link('Cancel ordering').click(); const n = await notices(a, 2000); await idle(a.page); fact('Cancel ordering', {notices: n, ...(await list(a))}); await open(a); fact('after a reload', await lines(a));
            await startOrder(a); await drag(a, g(), 'Three', 'One'); await a.S.sideTab('Setup').click(); await sleep(1200); await a.S.sideTab('Review Forms').click(); await sleep(1200); const x = await list(a); fact('another side tab and back while ordering', {lines: x.lines, below: x.below}); await open(a); fact('left without Done', await lines(a));
            await startOrder(a); await drag(a, g(), 'Two', 'One'); await link('Done').click(); const d = await notices(a, 5500); await idle(a.page); await snap(a.page, 'ordered'); fact('Done', {notices: d, ...(await list(a))}); await open(a); fact('Done, after a reload', await lines(a)); fact('Add Reviewer after', await addList(a, s, j.n.sp, 'add-after'));
        });
        await sect('items order', async () => {
            await open(a); await edit(a, 'One'); await a.F.openWindowTab('Form Items'); await idle(a.page); fact('items before', await items(a)); const ig = a.F.itemsGrid(); await ig.locator('.pkp_linkaction_orderItems').click(); await ig.getByRole('link', {name: 'Done', exact: true}).waitFor(); await drag(a, ig, 'Further remarks', 'Is the sample'); await ig.getByRole('link', {name: 'Done', exact: true}).click(); const d = await notices(a, 5500); await idle(a.page); await snap(a.page, 'items-ordered'); fact('items Done', {notices: d, items: await items(a)});
            await a.F.openWindowTab('Preview Form'); await a.F.previewForm.waitFor(); fact('preview of One', await preview(a)); await closeBtn(a).click(); await gone(a);
        });
        await sect('copy', async () => {
            fact('Copy, Cancel', await press(a, 'One', 'Copy', 'Cancel', 'copy-cancel')); fact('list then', await lines(a)); fact('Copy, OK', await press(a, 'One', 'Copy', 'OK', 'copy-ok')); fact('list with the copy', await lines(a)); await open(a); fact('list with the copy after a reload', await lines(a));
            fact('links of the copy', (await controls(a, 'One', 1)).links); await edit(a, 'One', 'Edit', 1); fact('the copy', {title: await a.F.titleInput.inputValue(), description: await description(a)}); await a.F.openWindowTab('Form Items'); await idle(a.page); await snap(a.page, 'copy-items'); fact('items of the copy', await items(a));
            await a.F.openWindowTab('Preview Form'); await a.F.previewForm.waitFor(); await snap(a.page, 'copy-preview'); fact('preview of the copy', await preview(a)); await closeBtn(a).click(); await gone(a);
            fact('item boxes, original then copy', sql(app, `select f.review_form_id, e.required, e.included, e.element_type from review_forms f join review_form_elements e using (review_form_id) where f.assoc_id=${j.id} and f.review_form_id in (select review_form_id from review_form_settings where setting_name='title' and setting_value='One') order by f.review_form_id, e.seq`).split('\n'));
            fact('links of the form in use', (await controls(a, 'Two')).links); fact('Copy of the form in use', await press(a, 'Two', 'Copy', 'OK', 'copy-inuse')); await open(a); fact('list with both copies', await lines(a)); fact('links of the second copy', (await controls(a, 'Two', 1)).links);
        });
        await sect('delete', async () => {
            fact('Delete, Cancel', await press(a, 'Two', 'Delete', 'Cancel', 'delete-cancel', {nth: 1})); fact('list then (delete)', await lines(a)); const ids = sql(app, `select max(review_form_id) from review_forms where assoc_id=${j.id}`).trim();
            fact('Delete, OK', await press(a, 'Two', 'Delete', 'OK', 'delete-ok', {nth: 1})); fact('list after', await lines(a)); await open(a); await snap(a.page, 'end'); fact('list after a reload', await lines(a)); fact('items of the deleted form left', sql(app, `select count(*) from review_form_elements where review_form_id=${ids}`).trim()); fact('messages sent', await mails(app, j));
        });
    };

    parts.window = async () => {
        const both = ['en', 'fr_CA']; const j = await journal(app, 'e', ['mgr', 'au', 'rv1'], {context: {supportedLocales: both, supportedFormLocales: both}, reviewForms: [form('Pform', {elements: [{question: 'Q1 text', description: 'Q1 description', type: 'textfield', required: true}, {question: 'Q2 radio', type: 'radiobuttons', options: ['Yes', 'No']}]}), form('Uform')]});
        const s = await seed(app, j, 's1', {reviewers: [ask(j, 'rv1', 'accepted', 'Uform')]}); const a = await actor(app, j.u.mgr, j.J); const F = () => a.F; let title = 'Pform';
        const step = (name, fn) => sect(name, async () => {
            const n = a.dialogs.length; a.answer = 'accept'; const o = {}; try { await fn(o); } catch (e) { o.FAILED = flat(e.message, 400); await snap(a.page, `${name}-failed`).catch(() => {}); }
            a.answer = 'accept'; if (await isOpen(a)) { await cancelLink(a).click({timeout: 3000}).catch(() => closeBtn(a).click()); await gone(a); } o.asked = dialogsSince(a, n); fact(name, o);
        });
        const change = async (caret) => { await F().titleInput.fill(`${title} draft`); if (caret === 'out') { await F().windowHeading().click(); await sleep(200); } else await F().titleInput.click(); };
        const titled = () => F().titleInput.inputValue().catch(() => null);
        await open(a); await snap(a.page, 'list');
        await step('edit', async (o) => {
            await edit(a, title); o.heading = flat(await F().windowHeading().innerText()); o.tabs = await tabs(a); o.save = await F().formSaveButton.count(); o.cancel = await cancelLink(a).evaluateAll((e) => e.map((x) => x.tagName)); await snap(a.page, 'edit-review-form'); await F().titleInput.focus(); await sleep(400); o.titleBoxes = await F().formFields.locator('input[name^="title["]').evaluateAll((e) => e.map((x) => `${x.name}${x.getClientRects().length ? '' : ' (hidden)'}`)); await snap(a.page, 'edit-title-focused');
            await F().openWindowTab('Form Items'); await idle(a.page); o.items = await items(a); await snap(a.page, 'edit-items'); await F().openWindowTab('Preview Form'); await F().previewForm.waitFor(); await idle(a.page); o.preview = await preview(a); await snap(a.page, 'edit-preview');
            let sent = 0; const on = (r) => { if (r.method() !== 'GET') sent++; }; a.page.on('request', on); const box = F().previewForm.locator('input[type=text]').first(); await box.fill('typed'); await F().previewRadio('Yes').check(); await sleep(1500); o.typed = [await box.inputValue(), await F().previewRadio('Yes').isChecked()]; o.sent = sent; a.page.off('request', on); o.buttons = (await win(a).getByRole('button').allInnerTexts()).map((x) => flat(x, 30)); await closeBtn(a).click(); o.closed = await gone(a);
        });
        for (const [name, leave] of [['close', () => closeBtn(a).click()], ['escape', async () => { await F().windowHeading().click(); await a.page.keyboard.press('Escape'); }], ['cancel', () => cancelLink(a).click()]]) await step(`${name} then Edit`, async (o) => { await edit(a, title); await leave(); o.closed = await gone(a); await F().control((await controls(a, title)).c, 'Edit').click(); o.opened = await F().titleInput.waitFor({timeout: 10000}).then(() => true, () => false); await idle(a.page); });
        await step('save', async (o) => {
            await edit(a, title); await quiet(a); await F().titleInput.fill('Pnew'); await F().formSaveButton.click(); title = 'Pnew'; o.notices = await notices(a, 3000); o.closed = await gone(a); o.list = await lines(a); await snap(a.page, 'saved'); await edit(a, title); o.reopened = await titled(); await closeBtn(a).click(); await gone(a); await open(a); o.afterReload = await lines(a);
        });
        await step('Preview, free form', async (o) => { await edit(a, title, 'Preview'); o.heading = flat(await F().windowHeading().innerText()); o.tabs = await tabs(a); await snap(a.page, 'preview-free'); await F().openWindowTab('Review Form'); o.reviewForm = await titled(); });
        await step('Preview, form in use', async (o) => {
            o.links = (await controls(a, 'Uform')).links; await edit(a, 'Uform', 'Preview'); o.heading = flat(await F().windowHeading().innerText()); o.tabs = await tabs(a); await snap(a.page, 'preview-inuse');
            for (const n of ['Review Form', 'Form Items']) { let sent = 0; const on = (r) => { if (r.url().includes('$$$call$$$')) sent++; }; a.page.on('request', on); await F().pressGreyedWindowTab(n); await sleep(1200); a.page.off('request', on); o[`${n} pressed`] = {tabs: await tabs(a), sent, preview: await F().previewForm.isVisible()}; }
        });
        for (const caret of ['in', 'out']) {
            await step(`Form Items, caret ${caret}, go on, Close`, async (o) => { await edit(a, title); await change(caret); await F().windowTab('Form Items').click(); await sleep(1500); await idle(a.page); o.tabs = await tabs(a); o.first = a.dialogs.length; await closeBtn(a).click(); o.closed = await gone(a); o.first = undefined; });
            await step(`Close, caret ${caret}, declined then go on`, async (o) => { await edit(a, title); await change(caret); a.answer = 'dismiss'; await closeBtn(a).click(); await sleep(1500); o.open = await isOpen(a); o.title = await titled(); await snap(a.page, `close-declined-${caret}`); a.answer = 'accept'; await closeBtn(a).click(); o.closed = await gone(a); o.list = await lines(a); });
            await step(`Cancel, caret ${caret}`, async (o) => { await edit(a, title); await change(caret); await cancelLink(a).click(); o.closed = await gone(a); });
        }
        await step('Form Items, declined', async (o) => { await edit(a, title); await change('out'); a.answer = 'dismiss'; await F().windowTab('Form Items').click(); await sleep(1500); o.tabs = await tabs(a); o.title = await titled(); o.reviewFormShown = await F().titleInput.isVisible(); await snap(a.page, 'form-items-declined'); });
        await step('Form Items, Review Form, Close', async (o) => { await edit(a, title); await change('out'); await F().windowTab('Form Items').click(); await sleep(1500); await F().openWindowTab('Review Form'); await F().titleInput.waitFor(); await idle(a.page); o.title = await titled(); const n = a.dialogs.length; await closeBtn(a).click(); o.closed = await gone(a); o.askedAtClose = a.dialogs.length - n; });
        await step('Preview Form, go on, Close', async (o) => { await edit(a, title); await change('out'); await F().windowTab('Preview Form').click(); await sleep(1500); await idle(a.page); o.tabs = await tabs(a); const n = a.dialogs.length; await closeBtn(a).click(); o.closed = await gone(a); o.askedAtClose = a.dialogs.length - n; });
        for (const [name, changed, where] of [['heading, changed', true, 'heading'], ['heading, unchanged', false, 'heading'], ['English Title, changed', true, 'en'], ['English Title, unchanged', false, 'en'], ['French Title, changed', true, 'fr'], ['French Title, unchanged', false, 'fr']]) await step(`Escape: ${name}`, async (o) => {
            await edit(a, title); if (changed) await F().titleInput.fill(`${title} draft`); else await F().titleInput.focus(); if (where === 'heading') await F().windowHeading().click(); if (where === 'fr') await F().titleInput.press('Tab');
            o.focus = await a.page.evaluate(() => document.activeElement.getAttribute('name') || document.activeElement.tagName); await a.page.keyboard.press('Escape'); await sleep(2500); o.open = await isOpen(a); await gone(a, 300);
        });
        await step('the page left', async (o) => { await edit(a, title); await change('out'); await a.page.goto(app.url(`/index.php/${j.J}/management/settings/website`)); await idle(a.page); o.url = a.page.url().split('/management')[1]; });
        await step('nothing saved', async (o) => { await open(a); o.list = await lines(a); await edit(a, title); o.title = await titled(); await snap(a.page, 'reopened'); });
        await sect('the reviewer', async () => { const r = await actor(app, j.u.rv1, j.J); await L.toStep3(r, s.id, {form: true}); await snap(r.page, 'reviewer-step3'); fact('step 3', await step3(r)); });
    };

    parts.ways = async () => {
        const j = await journal(app, 'l', ['mgr'], {reviewForms: [form('Eform')]}); const a = await actor(app, j.u.mgr, j.J); const F = () => a.F;
        const step = (name, fn) => sect(name, async () => { const n = a.dialogs.length; a.answer = 'accept'; const o = {}; try { await fn(o); } catch (e) { o.FAILED = flat(e.message, 400); await snap(a.page, 'failed').catch(() => {}); } if (await isOpen(a)) { await cancelLink(a).click({timeout: 3000}).catch(() => {}); await gone(a); } o.asked = dialogsSince(a, n); fact(name, o); });
        await open(a);
        for (const [name, changed, out] of [['Title, changed', 1, 0], ['Title, unchanged', 0, 0], ['heading, changed', 1, 1], ['heading, unchanged', 0, 1]]) await step(`Escape: ${name}`, async (o) => { await edit(a, 'Eform'); o.boxes = await F().formFields.locator('input[name^="title["]').count(); if (changed) await F().titleInput.fill('Eform draft'); await F().titleInput.click(); if (out) await F().windowHeading().click(); await a.page.keyboard.press('Escape'); await sleep(2500); o.open = await isOpen(a); await gone(a, 300); });
        await step('description alone, Escape in its box', async (o) => { await edit(a, 'Eform'); await typeDescription(a, ' More.'); await a.page.keyboard.press('Escape'); await sleep(2500); o.open = await isOpen(a); });
        await step('description alone, Close, caret in', async (o) => { await edit(a, 'Eform'); await typeDescription(a, ' More.'); o.typed = await description(a); await closeBtn(a).click(); o.closed = await gone(a); await edit(a, 'Eform'); o.reopened = await description(a); });
        await step('description alone, Close, caret out', async (o) => { await edit(a, 'Eform'); await typeDescription(a, ' More.'); await F().windowHeading().click(); await sleep(400); await closeBtn(a).click(); o.closed = await gone(a); await edit(a, 'Eform'); o.reopened = await description(a); });
        await step('description alone, Form Items', async (o) => { await edit(a, 'Eform'); await typeDescription(a, ' More.'); await F().windowHeading().click(); await F().windowTab('Form Items').click(); await sleep(1500); await F().openWindowTab('Review Form'); await F().titleInput.waitFor(); await idle(a.page); o.back = await description(a); });
        await step('description saved', async (o) => { await edit(a, 'Eform'); await typeDescription(a, ' Kept.'); await F().formSaveButton.click(); o.closed = await gone(a); await edit(a, 'Eform'); o.reopened = await description(a); });
        for (const [name, typed, leave] of [['Close', 1, () => closeBtn(a).click()], ['Escape from the heading', 1, async () => { await F().windowHeading().click(); await a.page.keyboard.press('Escape'); }], ['Cancel', 1, () => cancelLink(a).click()], ['Close, nothing typed', 0, () => closeBtn(a).click()]]) await step(`create window: ${name}`, async (o) => { await F().openCreateForm(); await idle(a.page); if (typed) await F().titleInput.fill('Never saved'); await leave(); o.closed = await gone(a); o.list = await lines(a); });
        await step('Back', async (o) => {
            await a.page.goto(app.url(`/index.php/${j.J}/management/settings/website`)); await idle(a.page); await a.S.goto('Review Forms'); await idle(a.page); await edit(a, 'Eform'); await F().titleInput.fill('Eform draft'); await F().windowHeading().click(); const at = []; for (let i = 0; i < 3; i++) { await a.page.goBack({waitUntil: 'commit', timeout: 15000}).catch((e) => at.push(flat(e.message, 80))); await sleep(1500); at.push(`${a.page.url().split('/management')[1] || a.page.url()} | window ${await isOpen(a)} | asked ${a.dialogs.length}`); if (/website/.test(a.page.url())) break; } o.presses = at; await snap(a.page, 'back'); await open(a);
        });
        await step('reload', async (o) => { await edit(a, 'Eform'); await F().titleInput.fill('Eform draft'); await F().windowHeading().click(); await a.page.reload(); await open(a); o.list = await lines(a); });
        await step('the leave question declined', async (o) => { await edit(a, 'Eform'); await F().titleInput.fill('Eform draft'); await F().windowHeading().click(); a.answer = 'dismiss'; await a.page.goto(app.url(`/index.php/${j.J}/management/settings/website`)).catch((e) => { o.goto = flat(e.message, 80); }); await sleep(1000); o.open = await isOpen(a); o.title = await F().titleInput.inputValue().catch(() => null); a.answer = 'accept'; });
    };

    // A21. `b` is the second manager's page (or the first's second tab); `a` acts on a list that lacks its new form.
    const arrows = async (a) => {
        const o = []; for (const r of await a.F.rows().all()) { const name = flat(await r.locator('td').first().innerText(), 60).replace(/^Settings[ |]*/, ''); const t = r.locator('a.show_extras, a.hide_extras').first(); const next = r.locator('xpath=following-sibling::tr[1][contains(@class,"row_controls")]'); if (!(await next.isVisible().catch(() => false))) await t.click({timeout: 5000}).catch(() => {}); await sleep(900); o.push(`${name}: ${(await next.isVisible().catch(() => false)) ? (await next.getByRole('link').allInnerTexts()).map((x) => x.trim()).join(', ') : 'nothing'}`); } return o;
    };
    const two = async (prefix, secondTab) => {
        const j = await journal(app, prefix, ['mgr', 'ed'], {reviewForms: [form('Alpha'), form('Beta')]}); const a = await actor(app, secondTab ? 'admin' : j.u.mgr, j.J); const f = failures(a); let b;
        if (secondTab) b = {page: await a.context.newPage(), ctx: j.J, app, dialogs: a.dialogs}; else b = await actor(app, j.u.ed, j.J);
        return {j, a, b, f};
    };
    const other = async (b, title) => { await open(b); await b.F.createForm(title); await idle(b.page); await b.page.waitForTimeout(300); };
    /** What the acting page shows after its press, without waiting for a page whose script has stopped. */
    const after = async (a, f, n) => ({notices: (await notices(a, 2500)).map((x) => x.text), failures: f.slice(n), list: await lines(a)});

    parts.stalesave = async () => {
        const {a, b, f} = await two('f');
        await sect('save', async () => { await open(a); await other(b, 'Gamma'); await edit(a, 'Alpha'); await quiet(a); await a.F.titleInput.fill('Alpha2'); const n = f.length; await a.F.formSaveButton.click(); const closed = await gone(a); fact('Save', {closed, ...(await after(a, f, n))}); fact('arrows', await arrows(a)); await snap(a.page, 'saved'); });
        await sect('side tab', async () => { await a.S.sideTab('Setup').click(); await sleep(1500); await a.S.sideTab('Review Forms').click(); await sleep(1500); fact('another side tab and back', {list: await lines(a), arrows: await arrows(a)}); });
        await sect('create', async () => { await a.F.createLink.click(); await a.F.titleInput.waitFor(); await a.F.titleInput.fill('Delta'); await a.F.formSaveButton.click(); await gone(a); await sleep(1500); fact('Create Review Form on it', {list: await lines(a), arrows: await arrows(a)}); await snap(a.page, 'created'); });
        await sect('reload', async () => { await open(a); fact('after a reload', {list: await lines(a), arrows: await arrows(a)}); await snap(a.page, 'reloaded'); });
        await sect('control', async () => { await open(a); await edit(a, 'Beta'); await a.F.titleInput.fill('Beta2'); const n = f.length; await a.F.formSaveButton.click(); await gone(a); fact('Save on an up-to-date list', {...(await after(a, f, n)), arrows: await arrows(a)}); });
    };
    parts.stalecopy = async () => {
        const {a, b, f} = await two('g');
        await sect('copy', async () => {
            await open(a); await open(b); fact('the other copies', await press(b, 'Alpha', 'Copy', 'OK')); const n = f.length; fact('Copy', await press(a, 'Beta', 'Copy', 'OK', null, {settle: false})); fact('then', await after(a, f, n)); await a.page.screenshot({path: `${outFile('stalecopy-copied')}.png`}).catch(() => {});
            const line = a.F.grid.locator('tr.row_controls:visible').first(); if (await line.count()) { await line.getByRole('link', {name: 'Edit', exact: true}).click(); await a.F.titleInput.waitFor({timeout: 15000}); fact('Edit of the line left open', await a.F.titleInput.inputValue()); await closeBtn(a).click(); await gone(a); }
            fact('arrows', await arrows(a)); await snap(a.page, 'arrows'); await open(a); fact('after a reload', {list: await lines(a), arrows: await arrows(a)});
        });
    };
    parts.staletick = async () => {
        const {a, b, f} = await two('h');
        for (const [name, t] of [['untick', 'Gamma'], ['tick', 'Delta']]) await sect(name, async () => { await open(a); await other(b, t); const n = f.length; fact(name, await tick(a, 'Alpha', 'OK', null, {settle: false})); fact(`${name}, then`, {...(await after(a, f, n)), arrows: await arrows(a)}); await snap(a.page, name); await open(a); fact(`${name}, after a reload`, {list: await lines(a), arrows: await arrows(a)}); });
    };
    parts.staletabs = async () => {
        const {a, b, f} = await two('i', true);
        await sect('two tabs', async () => { await open(a); await other(b, 'Gamma'); await a.page.bringToFront(); await edit(a, 'Alpha'); await a.F.titleInput.fill('Alpha2'); const n = f.length; await a.F.formSaveButton.click(); await gone(a); fact('Save, two tabs of one browser', {...(await after(a, f, n)), arrows: await arrows(a)}); await snap(a.page, 'saved'); });
    };
    parts.staleorder = async () => {
        const {a, b, f} = await two('j');
        await sect('delete', async () => { await open(a); await other(b, 'Gamma'); const n = f.length; fact('Delete', await press(a, 'Beta', 'Delete', 'OK', null, {settle: false})); fact('Delete, then', {...(await after(a, f, n)), arrows: await arrows(a)}); await snap(a.page, 'deleted'); await open(a); fact('Delete, after a reload', await lines(a)); });
        await sect('order', async () => { await other(b, 'Delta'); const n = f.length; await startOrder(a); await drag(a, a.F.grid, 'Gamma', 'Alpha'); await a.F.grid.getByRole('link', {name: 'Done', exact: true}).click(); fact('Order, Done', {...(await after(a, f, n)), arrows: await arrows(a)}); await snap(a.page, 'ordered'); await open(a); fact('Order, after a reload', await lines(a)); });
    };

    parts.declined = async () => {
        const j = await journal(app, 'k', ['mgr', 'se', 'au', 'rv1'], {reviewForms: [form('Sole'), form('Other')]}); const s = await seed(app, j, 's1', {participants: [{username: j.u.se, role: 'sectionEditor'}], reviewers: [ask(j, 'rv1', 'declined', 'Sole')]}); const a = await actor(app, j.u.mgr, j.J);
        await sect('declined', async () => { await open(a); await snap(a.page, 'list'); fact('list', await lines(a)); fact('links', (await controls(a, 'Sole')).links); fact('Edit before', await editList(a, s, j.n.rv1, 'edit-before')); fact('row before', await L.rowText(a, j.n.rv1)); await open(a); fact('Delete', await press(a, 'Sole', 'Delete', 'OK', 'delete')); fact('row gone', await until(async () => (await row(a, 'Sole').count()) === 0, 'the row gone', 8000).catch((e) => e.message)); fact('list after', await lines(a)); await open(a); fact('list after a reload', await lines(a)); fact('Edit after', await editList(a, s, j.n.rv1, 'edit-after')); const se = await actor(app, j.u.se, j.J); fact('Section Editor: Edit after', await editList(se, s, j.n.rv1, 'edit-after-se')); });
    };

    parts.inuse = async () => {
        const j = await journal(app, 'm', ['mgr', 'ed', 'au', 'rv1'], {reviewForms: ['Zeta', 'Eta', 'Theta', 'Iota', 'Kappa', 'Lambda', 'Mu', 'Nu'].map((t) => form(t))}); const a = await actor(app, j.u.mgr, j.J); const f = failures(a); const log = serverLog(app);
        const take = (key, t) => seed(app, j, key, {reviewers: [ask(j, 'rv1', 'accepted', t)]}); const stood = async (name, fn) => sect(name, async () => { const n = f.length; const from = log.mark(); const o = {}; try { await fn(o); } catch (e) { o.FAILED = flat(e.message, 300); } o.failures = f.slice(n); o.log = log.since(from, {only: `/${j.J}/`}).slice(0, 6).map((x) => flat(x, 300)); fact(name, o); });
        const seen = async () => ({windows: await a.page.locator('[role=dialog]:visible').evaluateAll((e) => e.map((x) => x.innerText.replace(/\s+/g, ' ').trim().slice(0, 200))), notices: (await notices(a, 3500)).map((x) => x.text)});
        /** The window left on screen: its buttons, the wheel beside them, and whether Escape closes it. */
        const stuck = async () => {
            const o = await seen(); o.buttons = await a.page.locator('[role=dialog]:visible').last().getByRole('button').evaluateAll((e) => e.map((x) => `${x.innerText.trim()}${x.disabled ? ' (greyed)' : ''}`)).catch(() => []); o.wheel = await a.page.locator('[role=dialog]:visible .pkpSpinner, [role=dialog]:visible .pkp_spinner').count();
            await a.page.keyboard.press('Escape'); await sleep(1200); o.afterEscape = await a.page.locator('[role=dialog]:visible').count(); return o;
        };
        await stood('Delete, a request came since', async (o) => { await open(a); await controls(a, 'Zeta'); await take('z', 'Zeta'); o.press = await press(a, 'Zeta', 'Delete', 'OK', 'delete-stale', {watch: 4000, cap: 8000}); Object.assign(o, await stuck()); o.list = await lines(a); await open(a); o.afterReload = await lines(a); });
        await stood('Edit, a request came since', async (o) => { await open(a); const {c} = await controls(a, 'Eta'); await take('e', 'Eta'); await a.F.control(c, 'Edit').click(); await a.F.windowHeading().waitFor(); await sleep(3000); await snap(a.page, 'edit-stale'); o.heading = flat(await a.F.windowHeading().innerText()); o.tabs = await tabs(a); o.text = flat(await win(a).locator('#editReviewFormTabs').innerText(), 300); await a.F.titleInput.fill('Eta2'); await a.F.formSaveButton.click(); o.saved = (await notices(a, 3000, win(a))).map((x) => x.text); o.closed = await gone(a); o.list = await lines(a); });
        await stood('Save, a request came while the window was open', async (o) => { await open(a); await edit(a, 'Theta'); const s = await take('t', 'Theta'); await a.F.titleInput.fill('Theta2'); await a.F.formSaveButton.click(); o.notices = (await notices(a, 3000, win(a))).map((x) => x.text); o.closed = await gone(a); o.list = await lines(a); await snap(a.page, 'save-stale'); const r = await actor(app, j.u.rv1, j.J); await L.toStep3(r, s.id, {form: true}); await snap(r.page, 'save-stale-reviewer'); o.reviewer = (await step3(r)).text; await closeActor(r); });
        await stood('Items, a request came while the window was open', async (o) => { await open(a); await edit(a, 'Iota'); await a.F.openWindowTab('Form Items'); await idle(a.page); const s = await take('i', 'Iota'); await a.F.openCreateItem(); await a.F.fillItem({question: 'Added late', type: 'Extended text box'}); await a.F.itemSaveButton.click(); o.notices = (await notices(a, 3000)).map((x) => x.text); Object.assign(o, await seen()); o.saveButton = await a.F.itemSaveButton.isDisabled().catch(() => null); await snap(a.page, 'items-stale'); o.asked = a.dialogs.length; if (await a.F.itemForm.isVisible()) { await a.F.itemForm.getByRole('link', {name: 'Cancel', exact: true}).click(); await sleep(900); } o.itemWindowGone = !(await a.F.itemForm.isVisible().catch(() => false)); o.items = await items(a); await open(a); o.list = await lines(a); const r = await actor(app, j.u.rv1, j.J); await L.toStep3(r, s.id, {form: true}); await snap(r.page, 'items-stale-reviewer'); o.reviewer = (await step3(r)).text; await closeActor(r); await closeBtn(a).click().catch(() => {}); await gone(a); });
        // Each: the list open, the second manager deletes the form, the press on the row still listed.
        const b = await actor(app, j.u.ed, j.J);
        const goneSince = (name, t, fn) => stood(`${name} of a form deleted since`, async (o) => { await open(a); await open(b); await press(b, t, 'Delete', 'OK'); await until(async () => (await row(b, t).count()) === 0, `${t} gone`); await fn(o, t); });
        await goneSince('Copy', 'Kappa', async (o, t) => { o.press = await press(a, t, 'Copy', 'OK', null, {settle: false, watch: 3000, cap: 8000}); await a.page.screenshot({path: `${outFile('inuse-gone-copy')}.png`}); Object.assign(o, await stuck()); });
        await goneSince('Delete', 'Lambda', async (o, t) => { o.press = await press(a, t, 'Delete', 'OK', null, {settle: false, watch: 3000, cap: 8000}); Object.assign(o, await stuck()); });
        await goneSince('untick', 'Mu', async (o, t) => { const box = a.F.activeBox(row(a, t)); await box.click(); o.press = await answer(a, 'OK', null, {settle: false, watch: 3000, cap: 8000}); Object.assign(o, await stuck()); });
        await goneSince('Edit', 'Nu', async (o, t) => { const {c} = await controls(a, t); await a.F.control(c, 'Edit').click(); await a.page.getByText('An unexpected error').first().waitFor({timeout: 15000}).catch(() => {}); Object.assign(o, await seen()); await snap(a.page, 'gone-edit'); });
        await open(a); fact('list at the end', await lines(a));
    };

    parts.section = async () => {
        if (isOMP) { const a = await actor(app, 'manager.maya', app.contextPath); const {SectionsTab} = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/pages/SectionsPages.js')); const S = new SectionsTab(a.page, app.contextPath, {tab: 'Series', addLabel: 'Add Series'}); await S.goto(); await idle(a.page); const w = await S.openAdd(); await idle(a.page); await snap(a.page, 'series-window'); fact('Add Series window', {select: await w.reviewFormSelect().count(), words: /Review Form/.test(await w.root().innerText()), lists: await w.form().locator('select').evaluateAll((e) => e.map((x) => x.name))}); await w.cancel(); return; }
        const {SectionsTab} = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/pages/SectionsPages.js'));
        const j = await journal(app, 'n', ['mgr', 'se', 'au', 'sp'], {reviewForms: [form('Alpha'), form('Idle', {active: false}), form('Beta')], sections: [{title: 'Primary', abbrev: 'PRI'}, {title: 'Second', abbrev: 'SEC'}]}); const team = [{username: j.u.se, role: 'sectionEditor'}];
        const s1 = await seed(app, j, 's1', {section: 'PRI', participants: team}); const s2 = await seed(app, j, 's2', {section: 'SEC', participants: team}); const [a, se] = [await actor(app, j.u.mgr, j.J), await actor(app, j.u.se, j.J)]; const S = new SectionsTab(a.page, j.J); const opts = (w) => w.reviewFormSelect().locator('option').evaluateAll((o) => o.map((x) => `${x.text.trim()}${x.selected ? ' [selected]' : ''}`));
        await sect('set', async () => { fact('Add Reviewer, none set', await addList(se, s1, j.n.sp, 'add-none-set')); await S.goto(); await idle(a.page); const w = await S.openEdit('Primary'); await idle(a.page); await snap(a.page, 'window'); fact('section window', await opts(w)); await w.reviewFormSelect().selectOption({label: 'Beta'}); await w.saveAndClose(); await S.goto(); const v = await S.openEdit('Primary'); fact('section window reopened', await opts(v)); await v.cancel(); });
        await sect('preselected', async () => { fact('Section Editor: Add Reviewer, Primary', await addList(se, s1, j.n.sp, 'add-primary')); fact('Section Editor: Add Reviewer, Second', await addList(se, s2, j.n.sp, 'add-second')); fact('Manager: Add Reviewer, Primary', await addList(a, s1, j.n.sp, 'add-primary-mgr')); });
        await sect('its form off', async () => { await open(a); await tick(a, 'Beta', 'OK'); fact('Add Reviewer, Primary, Beta off', await addList(se, s1, j.n.sp, 'add-primary-off')); await S.goto(); const w = await S.openEdit('Primary'); await idle(a.page); await snap(a.page, 'window-off'); fact('section window, Beta off', await opts(w)); await w.cancel(); await open(a); await tick(a, 'Beta', 'OK'); await S.goto(); const v = await S.openEdit('Primary'); fact('section window, Beta on again', await opts(v)); await v.cancel(); });
        await sect('saved while its form is off', async () => { await open(a); await tick(a, 'Beta', 'OK'); await S.goto(); await (await S.openEdit('Primary')).saveAndClose(); await open(a); await tick(a, 'Beta', 'OK'); await S.goto(); const w = await S.openEdit('Primary'); fact('section window saved unchanged while Beta was off, Beta on again', await opts(w)); await w.reviewFormSelect().selectOption({label: 'Beta'}); await w.saveAndClose(); });
        await sect('its form deleted', async () => { await open(a); fact('links of the section\'s form', (await controls(a, 'Beta')).links); fact('Delete', await press(a, 'Beta', 'Delete', 'OK', 'delete-default')); fact('Add Reviewer, Primary, Beta deleted', await addList(se, s1, j.n.sp, 'add-primary-deleted')); await S.goto(); const w = await S.openEdit('Primary'); await idle(a.page); fact('section window, Beta deleted', await opts(w)); await w.cancel(); });
        await sect('none active', async () => { await open(a); await tick(a, 'Alpha', 'OK'); await S.goto(); const w = await S.openEdit('Primary'); await idle(a.page); await snap(a.page, 'window-none-active'); fact('section window, no active form', {select: await w.reviewFormSelect().count(), words: /Review Form/.test(await w.root().innerText())}); await w.cancel(); });
    };

    parts.newctx = async () => {
        const j = await journal(app, 'o', ['mgr']); const N = `${j.J}new`; const a = await actor(app, 'admin', app.contextPath);
        await sect('create', async () => {
            await a.page.goto(app.url('/index.php/index/admin/contexts')); await idle(a.page); await a.page.getByRole('link', {name: isOMP ? /Create Press/ : /Create Journal/}).first().click();
            const f = a.page.locator('form').filter({has: a.page.locator('[id^="context-name-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().waitFor({timeout: 30000}); await idle(a.page);
            await f.locator('[id="context-name-control-en"]').fill(`K4 new ${N}`); await f.locator('[id="context-acronym-control-en"]').fill('KF'); await f.locator('#context-contactName-control').fill('Carla Contact'); await f.locator('#context-contactEmail-control').fill(`${N}@mail.test`);
            const c = f.locator('#context-country-control'); if (await c.count()) await c.selectOption({label: 'Canada'}); await f.locator('#context-urlPath-control').fill(N);
            for (const q of ['input[name="supportedLocales"][value="en"]', 'input[name="primaryLocale"][value="en"]', 'input[name="enabled"]']) { const b = f.locator(q); if (!(await b.isChecked())) await b.click(); }
            const saved = a.page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: 60000}); await f.getByRole('button', {name: 'Save', exact: true}).click(); fact('created', (await saved).status()); await idle(a.page);
        });
        await sect('list', async () => { const b = await actor(app, 'admin', N); await open(b); await snap(b.page, 'list'); fact('list', await list(b)); await b.F.createForm('First here'); await idle(b.page); fact('after a create', {...(await list(b)), links: (await controls(b, 'First here')).links}); });
    };

    parts.ops = async () => {
        const a = await actor(app, 'manager.maya', app.contextPath); const {SectionsTab} = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/pages/SectionsPages.js'));
        await sect('tabs', async () => { await a.page.goto(app.url(`/index.php/${app.contextPath}/management/settings/workflow`)); await idle(a.page); await snap(a.page, 'workflow'); fact('tabs', (await a.page.locator('main').getByRole('tablist').first().getByRole('tab').allInnerTexts()).map((x) => x.trim())); fact('Review Forms on the page', await a.page.getByText('Review Forms').count()); });
        await sect('section', async () => { const S = new SectionsTab(a.page, app.contextPath); await S.goto(); await idle(a.page); const w = await S.openEdit((await S.titleCells().first().innerText()).trim()); await idle(a.page); await snap(a.page, 'section-window'); fact('section window', {select: await w.reviewFormSelect().count(), words: /Review Form/.test(await w.root().innerText())}); await w.cancel(); });
    };

    const want = process.env.PART ? process.env.PART.split(',') : Object.keys(parts);
    for (const p of want) if (parts[p] && (app.name === 'ops') === (p === 'ops')) await part(p, parts[p]);
});
