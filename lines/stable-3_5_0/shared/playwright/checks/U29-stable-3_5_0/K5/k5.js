// U29 "Review setup & review forms" on stable-3_5_0, claim check chunk K5: a review form's items, what an item does
// for the reviewer, the editor, the author and the downloads, the languages of the forms windows. Spec
// lines/stable-3_5_0/docs/specs/U29-review-setup-and-review-forms.md: Fields 102-107, Rules 14, 14a, 14b, 15, the
// forms half of Rule 16, Settings "Form languages", Cross-feature "Editorial decision recording"; register A5, A16,
// A17, A20, A22, A23; notes td8, td9 (forms half).
//
// Run, one process per part, several parts side by side (each seeds its own journal or press; no part reads
// another's file, no part changes the site's settings):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U29-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 PART=<part> \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U29-stable-3_5_0/K5/k5.js
// PART takes one name or several with commas; without it every part runs in turn. Parts (OJS and OMP but for `ops`):
//   window     "Form Items" empty; the item window as it opens; its refusals; the six types saved; "Order"; "Delete"
//   preview    the six types in "Preview Form" and on the reviewer's step 3: descriptions, marks, widths
//   who        the item window as Journal (Press) editor and Site Administrator
//   rows       "Response Options": "Add Item" before a type, the type changed, a box left open at "Save", A5, A16
//   refused    A17: options and a save refused for an empty "Item", on a new and on a saved item
//   leavenew, leaveedit   Rule 14a, A20: every change times "Close" and "Cancel", Escape, a reload, the question declined
//   answers    Rules 14b and 15, A22, td8: a row removed from each choice item, three reviewers, the editor's window,
//              the four downloads, the author's window, two letters
//   blocked    A16 on the reviewer's side: optional and required choice items with nothing to pick
//   lang       Rule 16, td9: the windows with one form language, French ticked under "Forms", the windows again, what
//              is stored, what a reviewer reads in each language
//   partial    options given in French for two rows of three, and options typed in English alone with French on: what a
//              reviewer reading French is offered and picks, and what the editor, the files and the letter then say
//   twinrow    when the French box of a "Response Options" row shows: a new row, a fixed one, a saved one
//   langprim   a journal whose main language is French, read in English
//   one        the seeded journal or press: every box once (read only)
//   ops        the preprint server: no "Review" tab (read only)
// A23 (the red "×" and "Save" at 0 ms, 250 ms and after the fade, on a new, a retyped and an untouched row) is the kept
// script shared/playwright/checks/U29/I1221/i1221.js, which runs here as it stands: the same line with its path and no PART.
// Outputs: .reports/U29-stable-3_5_0/ccK5/<part>-<screen>-<run>-<app>.json (+ .png), the part's answers in
// `<part>-facts-<run>-<app>.json`; a stretch that stopped is a "… FAILED" fact, whatever the exit code. Helpers:
// ./lib.js, ../K4/lib.js, ../../U28-stable-3_5_0/K3/lib.js and ../../U28-stable-3_5_0/K2/lib.js.
const {forEachApp, idle, sql} = require('../../../probe');
const L = require('./lib');
const {flat, sleep, fact, sect, part, snap, actor, closeActor, seed, journal, ask, until, open, list, row, controls, notices, quiet, tick, startOrder, drag, items, openItems, itemReady, newItem, editItem, options,
    itemWindow, choose, typeOf, openBox, addOption, retypeOption, removeOption, typeIn, saveItem, leaveItem, reread, build, stored, questions, reads, pdfReader, download, authorWindow, letter} = L;

const forms = (title, elements = [], extra = {}) => ({title, active: false, elements, ...extra});
const YN = {question: 'Is it sound?', type: 'radiobuttons', options: ['Yes', 'No', 'Maybe']};

forEachApp(async (app) => {
    const parts = {}; const isOMP = app.name === 'omp';
    const closeForm = async (a) => { await a.F.formWindow().getByRole('button', {name: /^Close/}).first().click(); await L.gone(a); };
    const orderShown = (a) => a.F.itemsGrid().locator('.pkp_linkaction_orderItems').isVisible();

    parts.window = async () => {
        const j = await journal(app, 'a', ['mgr'], {reviewForms: [forms('Main')]}); const a = await actor(app, j.u.mgr, j.J); const F = () => a.F;
        await sect('empty', async () => { await openItems(a, 'Main'); await snap(a.page, 'items-empty'); fact('no items', {words: flat(await F().itemsGrid().innerText(), 200), order: await orderShown(a)}); });
        await sect('as it opens', async () => { await newItem(a); await snap(a.page, 'new'); fact('new item window', await itemWindow(a)); });
        await sect('refusals', async () => {
            fact('Save, nothing filled', await saveItem(a, 'blank')); await choose(a, 'ext'); fact('Save, a type and no Item', {...(await saveItem(a, 'no-item', {watch: 3000})), underItem: flat(await F().itemForm.locator('div.section').first().innerText(), 200)});
            await typeIn(a, 'question', 'Late question'); await choose(a, null); fact('Save, Item typed and "Choose item type"', await saveItem(a, 'no-type')); fact('then the list', {type: await typeOf(a)}); await leaveItem(a, 'Cancel'); fact('items after the refusals', await F().itemsGrid().innerText().then((x) => flat(x, 200)));
        });
        await sect('six types', async () => {
            const o = []; for (const k of ['word', 'line', 'ext', 'check', 'radio', 'drop']) { const s = await build(a, {q: `Question ${k}`, type: k, opts: /check|radio|drop/.test(k) ? ['First', 'Second'] : []}); o.push({k, ...s, items: await items(a), order: await orderShown(a)}); }
            await snap(a.page, 'six'); fact('each saved', o); await openItems(a, 'Main'); fact('after a reload', await items(a)); const r = {}; for (const k of ['word', 'line', 'ext', 'check', 'radio', 'drop']) r[k] = await reread(a, `Question ${k}`); fact('each reopened', r);
        });
        await sect('edit window', async () => {
            const c = await F().rowControls(F().itemRow('Question line').first()); fact('a row offers', (await c.getByRole('link').allInnerTexts()).map((x) => x.trim())); await editItem(a, 'Question line'); await typeIn(a, 'description', 'One line is enough.'); await F().itemRequiredBox.check(); await F().itemIncludedBox.uncheck(); fact('save of an edited item', await saveItem(a, null)); fact('order after the edit', await items(a));
            await editItem(a, 'Question line'); await snap(a.page, 'edit'); fact('edit item window', await itemWindow(a)); await leaveItem(a, 'Cancel');
        });
        await sect('order', async () => {
            const g = F().itemsGrid(); const start = async () => { await g.locator('.pkp_linkaction_orderItems').click(); await g.getByRole('link', {name: 'Done', exact: true}).waitFor(); }; await start(); await snap(a.page, 'ordering'); await drag(a, g, 'Question drop', 'Question word'); fact('dragged', await items(a)); await g.getByRole('link', {name: 'Cancel ordering', exact: true}).click(); await idle(a.page); fact('Cancel ordering', await items(a));
            await start(); await drag(a, g, 'Question drop', 'Question word'); await g.getByRole('link', {name: 'Done', exact: true}).click(); const n = await notices(a, 5500); await idle(a.page); fact('Done', {notices: n, items: await items(a)}); await openItems(a, 'Main'); fact('Done, after a reload', await items(a));
        });
        await sect('delete', async () => {
            let d = await F().pressItemDelete(F().itemRow('Question ext').first()); await snap(a.page, 'delete-question'); fact('Delete asks', {heading: flat(await d.getByRole('heading').first().innerText()), words: flat(await d.innerText(), 200)}); await d.getByRole('button', {name: 'Cancel', exact: true}).click(); await d.waitFor({state: 'hidden'}); await idle(a.page); fact('Cancel', await items(a)); await L.pastLegacyModalCleanup(a.page);
            const o = []; for (const k of ['ext', 'word', 'drop', 'radio', 'check']) { d = await F().pressItemDelete(F().itemRow(`Question ${k}`).first()); await quiet(a); await d.getByRole('button', {name: 'OK', exact: true}).click(); const n = await notices(a, k === 'ext' ? 5500 : 1500, d); await idle(a.page); await until(async () => (await F().itemRow(`Question ${k}`).count()) === 0, 'the row gone'); o.push({k, notices: n.map((x) => x.text), left: await items(a), order: await orderShown(a)}); await L.pastLegacyModalCleanup(a.page); }
            await snap(a.page, 'one-left'); fact('OK, one by one', o); await openItems(a, 'Main'); fact('after a reload, one left', {items: await items(a), order: await orderShown(a)});
        });
    };

    const SIX = [{question: 'One word, please', description: 'A single word.', type: 'smalltextfield', required: true}, {question: 'One line, please', type: 'textfield'}, {question: 'Longer remarks', description: 'As long as you like.', type: 'textarea'},
        {question: 'Which parts?', description: 'Tick all that apply.', type: 'checkboxes', options: ['Intro', 'Methods']}, {question: 'Is it sound?', type: 'radiobuttons', required: true, options: ['Yes', 'No']}, {question: 'Overall', description: 'Pick one.', type: 'dropdownbox', options: ['Good', 'Poor']}];
    parts.preview = async () => {
        const j = await journal(app, 'b', ['mgr', 'au', 'rv1', 'rv2'], {reviewForms: [forms('Six types', SIX, {active: true, description: 'Read the six.'})]}); const a = await actor(app, j.u.mgr, j.J);
        await sect('preview', async () => { await openItems(a, 'Six types'); await a.F.openWindowTab('Preview Form'); await a.F.previewForm.waitFor(); await idle(a.page); await snap(a.page, 'preview'); fact('preview, in order', await L.preview(a)); fact('preview, per question', await questions(a.F.previewForm)); });
        const s = await seed(app, j, 's1', {reviewers: [ask(j, 'rv1', 'accepted', 'Six types'), ask(j, 'rv2', 'accepted')]}); const r = await actor(app, j.u.rv1, j.J);
        const parts3 = (b) => b.page.locator('#reviewStep3Form').evaluate((f) => ({headings: [...f.querySelectorAll('h1,h2,h3,h4')].filter((e) => e.getClientRects().length).map((e) => e.innerText.trim()), freeText: [...f.querySelectorAll('iframe[id^="comments"]')].filter((e) => e.getClientRects().length).length, words: f.innerText.trim().replace(/\s+/g, ' ').slice(0, 900)}));
        await sect('step 3', async () => { await L.toStep3(r, s.id, {form: true}); await snap(r.page, 'step3'); fact('step 3', await parts3(r)); fact('step 3, per question', await questions(r.page.locator('#reviewStep3Form'))); });
        await sect('no form', async () => { const c = await actor(app, j.u.rv2, j.J); await L.toStep3(c, s.id); await snap(c.page, 'step3-no-form'); fact('step 3 with no form (control)', await parts3(c)); await closeActor(c); });
        await sect('required', async () => {
            await r.page.locator('#reviewStep3Form').getByRole('checkbox', {name: 'Intro', exact: true}).check(); await L.pick(r, 'Accept Submission'); fact('Submit Review asks', await L.askSubmit(r, 'required-asked')); const o = await L.ok(r, 'required-refused'); fact('OK with the required two blank', {errors: o.errors.map((e) => e.text), box: o.messageBox, tabs: o.tabs, notices: o.notices, answers: o.answers});
            const f = r.page.locator('#reviewStep3Form'); await f.locator('input[type=text][name^="reviewFormResponses"]').first().fill('Clear'); await f.getByRole('radio', {name: 'Yes', exact: true}).check(); await L.pastLegacyModalCleanup(r.page); const d = await L.submit(r, 'required-answered'); fact('OK with them answered', {tabs: d.tabs, errors: d.errors, main: d.main});
        });
    };

    parts.who = async () => {
        const j = await journal(app, 'c', ['mgr', 'ed'], {reviewForms: [forms('Main', [YN])]});
        for (const who of ['ed', 'admin']) await sect(who, async () => { const a = await actor(app, j.u[who] || who, j.J); await openItems(a, 'Main'); const c = await a.F.rowControls(a.F.itemRow('Is it sound?').first()); const links = (await c.getByRole('link').allInnerTexts()).map((x) => x.trim()); await newItem(a); await snap(a.page, `new-${who}`); fact(`${who}: new item window`, {links, ...(await itemWindow(a))}); await typeIn(a, 'question', `By ${who}`); await choose(a, 'line'); fact(`${who}: saved`, {...(await saveItem(a)), items: await items(a)}); await closeActor(a); });
    };

    parts.rows = async () => {
        const j = await journal(app, 'd', ['mgr'], {reviewForms: [forms('Main'), forms('Kept', ['radiobuttons', 'checkboxes', 'dropdownbox'].map((type) => ({question: `Switch ${type}`, type, options: ['Yes', 'No']})))]}); const a = await actor(app, j.u.mgr, j.J);
        await sect('before a type', async () => {
            await openItems(a, 'Main'); await newItem(a); const o = {type: await typeOf(a)}; await addOption(a, 'One', {fix: false}); o.first = await options(a); await snap(a.page, 'add-first'); await addOption(a, 'Two', {fix: false}); o.second = await options(a); await snap(a.page, 'add-second'); await addOption(a, 'Three', {fix: false}); o.third = await options(a); await openBox(a).press('Enter'); await idle(a.page); o.fixed = await options(a); fact('"Add Item" with no type chosen', o);
            const w = {}; const d = a.dialogs.length; for (const k of ['ext', 'word', 'line', 'radio', 'check', 'drop']) { await choose(a, k); w[k] = await options(a); } fact('type changed with rows', {...w, asked: L.dialogsSince(a, d), addLink: await a.F.itemAddOptionLink.isVisible()}); await snap(a.page, 'type-changed');
            await choose(a, null); await typeIn(a, 'question', 'Rows first'); fact('Save, rows and no type', await saveItem(a, 'rows-no-type')); await choose(a, 'drop'); fact('then a type', await saveItem(a, null)); fact('reopened', await reread(a, 'Rows first', 'rows-first'));
        });
        await sect('left open', async () => {
            await newItem(a); await typeIn(a, 'question', 'Open box'); await choose(a, 'radio'); await addOption(a, 'Fixed'); await addOption(a, 'Still open', {fix: false}); fact('Save with a box still open', await saveItem(a, 'open-box')); if (await a.F.itemForm.isVisible()) { fact('the window stays', await options(a)); fact('Save again', await saveItem(a, null)); } fact('open box, reopened', await reread(a, 'Open box'));
            await newItem(a); await typeIn(a, 'question', 'Empty box'); await choose(a, 'radio'); await addOption(a, 'Fixed'); await addOption(a, '', {fix: false}); fact('Save with an empty open box', await saveItem(a, 'empty-box')); if (await a.F.itemForm.isVisible()) await leaveItem(a, 'Cancel'); if (await a.F.itemRow('Empty box').count()) fact('empty box, reopened', await reread(a, 'Empty box'));
        });
        await sect('none', async () => { const o = {}; for (const k of ['drop', 'radio', 'check']) { o[k] = {...(await build(a, {q: `None ${k}`, type: k}))}; o[k].reopened = await reread(a, `None ${k}`, `none-${k}`); } fact('A16: choice types saved with no row', o); fact('stored, Main', stored(app, j, 'Main')); await openItems(a, 'Main'); for (const k of ['drop', 'radio', 'check']) o[k] = await reread(a, `None ${k}`); fact('A16 after a reload', o); });
        await sect('to a text type', async () => {
            await openItems(a, 'Kept'); const o = {}; for (const [from, to, back] of [['radiobuttons', 'ext', 'radio'], ['checkboxes', 'line', 'check'], ['dropdownbox', 'word', 'drop']]) {
                const q = `Switch ${from}`; const d = a.dialogs.length; await editItem(a, q); const x = {before: await options(a)}; await choose(a, to); x.switched = {options: await options(a), addLink: await a.F.itemAddOptionLink.isVisible()}; await choose(a, back); x.backUnsaved = await options(a); x.savedAsWas = await saveItem(a); x.kept = await reread(a, q);
                await editItem(a, q); await choose(a, to); await snap(a.page, `a5-${to}-switched`); x.save = await saveItem(a, null); x.asked = L.dialogsSince(a, d); x.reopened = await reread(a, q, `a5-${to}-reopened`); await editItem(a, q); await choose(a, back); x.switchedBack = await options(a); x.saveBack = (await saveItem(a)).notices; x.after = await reread(a, q); o[`${from} to ${to}`] = x;
            } fact('A5', o); await openItems(a, 'Kept'); for (const f of Object.keys(o)) o[f] = await reread(a, `Switch ${f.split(' ')[0]}`); fact('A5 after a reload', o);
        });
        await sect('blank option', async () => { await openItems(a, 'Main'); await a.F.openWindowTab('Preview Form'); await a.F.previewForm.waitFor(); await idle(a.page); await snap(a.page, 'preview-main'); fact('preview of the items', await questions(a.F.previewForm)); });
        await sect('choice to choice', async () => { await openItems(a, 'Main'); await build(a, {q: 'Turns', type: 'radio', opts: ['Yes', 'No']}); const o = {}; for (const k of ['drop', 'check', 'radio']) { await editItem(a, 'Turns'); await choose(a, k); await saveItem(a); o[k] = await reread(a, 'Turns'); } fact('one choice type to another, saved', o); });
    };

    parts.refused = async () => {
        const j = await journal(app, 'e', ['mgr'], {reviewForms: [forms('Main', ['one', 'two', 'three', 'four'].map((x) => ({...YN, question: `Saved ${x}`})))]}); const a = await actor(app, j.u.mgr, j.J); await openItems(a, 'Main');
        const fill = (q) => typeIn(a, 'question', q, {replace: true});
        await sect('new', async () => { const o = {}; for (const k of ['radio', 'check', 'drop']) { await newItem(a); await choose(a, k); await addOption(a, 'Yes'); await addOption(a, 'No'); const x = {refused: await saveItem(a, `new-${k}-refused`)}; x.listed = await options(a); await fill(`New ${k}`); x.saved = await saveItem(a, null); x.reopened = await reread(a, `New ${k}`, `new-${k}-reopened`); o[k] = x; } fact('new item, options then a refusal', o); });
        await sect('new, one more', async () => { await newItem(a); await choose(a, 'radio'); await addOption(a, 'Before'); await saveItem(a); await saveItem(a); await addOption(a, 'After'); const listed = await options(a); await fill('New later'); const s = await saveItem(a); fact('an option added after two refusals', {listed, saved: s, reopened: await reread(a, 'New later')}); });
        await sect('control', async () => { await newItem(a); await addOption(a, 'Early'); await choose(a, 'radio'); await addOption(a, 'Late'); await fill('New control'); fact('no refusal (control)', {saved: await saveItem(a), reopened: await reread(a, 'New control')}); });
        await sect('saved', async () => {
            const o = {}; for (const [q, name, act] of [['Saved one', 'added', () => addOption(a, 'Perhaps')], ['Saved two', 'retyped', () => retypeOption(a, 'No', 'Nope')], ['Saved three', 'removed', () => removeOption(a, 'No')], ['Saved four', 'nothing', async () => {}]]) { await editItem(a, q); await act(); await typeIn(a, 'question', '', {replace: true}); const x = {refused: await saveItem(a)}; x.listed = await options(a); await fill(q); x.saved = await saveItem(a); x.reopened = (await reread(a, q, `saved-${name}`)).options; o[name] = x; } fact('saved item, options changed, then a refusal', o);
            await openItems(a, 'Main'); for (const q of ['Saved one', 'Saved two', 'Saved three', 'Saved four', 'New radio', 'New later']) o[q] = (await reread(a, q)).options; fact('after a reload', o); fact('stored', stored(app, j, 'Main'));
        });
    };

    parts.leavenew = async () => {
        const j = await journal(app, 'f', ['mgr'], {reviewForms: [forms('Main', [YN])]}); const a = await actor(app, j.u.mgr, j.J); await openItems(a, 'Main');
        const cases = {
            nothing: async () => {}, 'Item typed, caret in': () => typeIn(a, 'question', 'Draft question'), 'Item typed, caret out': async () => { await typeIn(a, 'question', 'Draft question'); await a.F.itemWindowHeading().click(); await sleep(300); }, 'Description typed': async () => { await typeIn(a, 'description', 'Draft help'); await a.F.itemWindowHeading().click(); },
            'type chosen': () => choose(a, 'line'), 'Item typed, type chosen': async () => { await typeIn(a, 'question', 'Draft question'); await choose(a, 'line'); }, 'a box ticked': () => a.F.itemRequiredBox.check(), 'an option added': () => addOption(a, 'Yes'), 'an option\'s box open': () => addOption(a, 'Yes', {fix: false}), 'an option added and removed': async () => { await addOption(a, 'Yes'); await removeOption(a, 'Yes'); },
        };
        for (const how of ['Close', 'Cancel']) await sect(how, async () => { const o = {}; for (const [k, prep] of Object.entries(cases)) { await newItem(a); await prep(); o[k] = await leaveItem(a, how); } fact(`new item left by "${how}"`, o); fact(`items after "${how}"`, await items(a)); });
        await sect('Escape', async () => { const o = {}; for (const [k, prep] of [['Item typed', cases['Item typed, caret in']], ['type chosen', cases['type chosen']]]) for (const how of ['Escape, caret out', 'Escape, as it stands']) { await newItem(a); await prep(); o[`${k}: ${how}`] = await leaveItem(a, how); } fact('new item, Escape', o); fact('items after Escape', await items(a)); });
        await sect('declined', async () => { await newItem(a); await typeIn(a, 'question', 'Draft question'); await choose(a, 'line'); a.answer = 'dismiss'; const o = await leaveItem(a, 'Close', 'declined'); const w = await itemWindow(a); a.answer = 'accept'; fact('the question declined', {...o, item: w.item, type: w.type}); await leaveItem(a, 'Cancel'); });
        await sect('reload', async () => { const o = {}; for (const [k, prep] of [['Item typed', cases['Item typed, caret out']], ['type chosen', cases['type chosen']]]) { await openItems(a, 'Main'); await newItem(a); await prep(); const d = a.dialogs.length; await a.page.reload(); await idle(a.page); o[k] = L.dialogsSince(a, d); } fact('the page reloaded', o); await openItems(a, 'Main'); fact('items at the end', await items(a)); });
    };

    parts.leaveedit = async () => {
        const j = await journal(app, 'g', ['mgr'], {reviewForms: [forms('Main', [YN])]}); const a = await actor(app, j.u.mgr, j.J); await openItems(a, 'Main'); const q = YN.question;
        const cases = {
            nothing: async () => {}, 'Item retyped': async () => { await typeIn(a, 'question', ' Or not'); await a.F.itemWindowHeading().click(); await sleep(300); }, 'type changed': () => choose(a, 'line'), 'a saved option removed': () => removeOption(a, 'No'), 'a saved option retyped': () => retypeOption(a, 'No', 'Nope'),
            'an option added': () => addOption(a, 'Perhaps'), 'an option added and removed': async () => { await addOption(a, 'Perhaps'); await removeOption(a, 'Perhaps'); }, 'a box unticked': () => a.F.itemIncludedBox.uncheck(),
        };
        for (const how of ['Close', 'Cancel']) await sect(how, async () => { const o = {}; for (const [k, prep] of Object.entries(cases)) { await editItem(a, q); await prep(); o[k] = await leaveItem(a, how, k === 'a saved option removed' ? `removed-${how}` : null); if (/option|type/.test(k)) o[k].reopened = await reread(a, q); } fact(`saved item left by "${how}"`, o); fact(`items after "${how}"`, await items(a)); });
        await sect('declined', async () => { await editItem(a, q); await removeOption(a, 'No'); a.answer = 'dismiss'; const o = await leaveItem(a, 'Close', 'declined'); a.answer = 'accept'; fact('the question declined', {...o, options: await options(a)}); fact('then "Save"', {...(await saveItem(a)), reopened: await reread(a, q)}); });
    };

    parts.answers = async () => {
        const four = (p) => ['Alpha', 'Beta', 'Gamma', 'Delta'].map((x) => `${p} ${x}`); const E = (question, type, options) => ({question, type, options});
        const els = [E('Radio, second removed', 'radiobuttons', four('R')), E('Checkboxes, second removed', 'checkboxes', four('C')), E('Drop-down, second removed', 'dropdownbox', four('D')), E('Radio, first removed', 'radiobuttons', four('F')), E('Radio, last removed', 'radiobuttons', four('L')), E('Five boxes, second removed', 'checkboxes', [...four('V'), 'V Epsilon']), E('Radio, untouched', 'radiobuttons', four('U')), {question: 'Reason', type: 'textfield', required: true}, {question: 'For the editor alone', type: 'textarea', included: false}];
        const j = await journal(app, 'h', ['mgr', 'ed', 'se', 'au', 'rv1', 'rv2', 'rv3'], {review: {defaultReviewMode: 'open'}, reviewForms: [forms('Main', els)]}); const m = await actor(app, j.u.mgr, j.J);
        await sect('rows removed', async () => { await openItems(m, 'Main'); const o = {}; for (const [q, x] of [['Radio, second', 'R Beta'], ['Checkboxes, second', 'C Beta'], ['Drop-down, second', 'D Beta'], ['Radio, first', 'F Alpha'], ['Radio, last', 'L Delta'], ['Five boxes', 'V Beta']]) { await editItem(m, q); const d = m.dialogs.length; await removeOption(m, x); const s = await saveItem(m); o[q] = {asked: L.dialogsSince(m, d), saved: s.notices, reopened: (await reread(m, q)).options}; } fact('rows removed', o); fact('stored', stored(app, j, 'Main')); await open(m); await tick(m, 'Main', 'OK'); fact('list', await L.lines(m)); });
        const s = await seed(app, j, 's1', {participants: [{username: j.u.se, role: 'sectionEditor'}], reviewers: ['rv1', 'rv2', 'rv3'].map((k) => ask(j, k, 'accepted', 'Main'))});
        const PICK = {rv1: [['R Gamma', 'F Beta', 'L Gamma', 'U Gamma'], ['C Gamma', 'V Gamma'], 'D Gamma'], rv2: [['R Delta', 'F Delta', 'L Alpha', 'U Delta'], ['C Gamma', 'C Delta', 'V Epsilon'], 'D Delta'], rv3: [['R Alpha', 'F Gamma', 'L Beta', 'U Alpha'], ['C Alpha', 'V Alpha', 'V Delta'], 'D Alpha']};
        for (const k of Object.keys(PICK)) await sect(`review ${k}`, async () => {
            const r = await actor(app, j.u[k], j.J); await L.toStep3(r, s.id, {form: true}); const f = r.page.locator('#reviewStep3Form'); if (k === 'rv1') { await snap(r.page, 'step3'); fact('step 3 offers', await questions(f)); }
            const [radios, boxes, drop] = PICK[k]; for (const x of radios) await f.getByRole('radio', {name: x, exact: true}).check(); for (const x of boxes) await f.getByRole('checkbox', {name: x, exact: true}).check(); await f.locator('select[name^="reviewFormResponses"]').selectOption({label: drop});
            await f.locator('input[type=text][name^="reviewFormResponses"]').fill(`Reason of ${k}`); await f.locator('textarea[name^="reviewFormResponses"]').fill(`Secret of ${k}`); await L.pick(r, 'Accept Submission'); await snap(r.page, `picked-${k}`); fact(`${k}: picked`, reads(await questions(f))); const d = await L.submit(r, `sent-${k}`); fact(`${k}: submitted`, d.tabs); await L.reopen3(r, s.id, {form: true}); await snap(r.page, `own-${k}`); fact(`${k}: own page after`, reads(await questions(f))); await closeActor(r);
        });
        const e = await actor(app, j.u.ed, j.J); const reader = pdfReader(app);
        await sect('editor', async () => {
            await L.openRound(e, s); for (const k of Object.keys(PICK)) await sect(`editor ${k}`, async () => {
                const w = await L.openWindow(e, j.n[k], 'Read Review'); const qs = await questions(w); await snap(e.page, `window-${k}`); fact(`${k}: Read Review window`, reads(qs)); if (k === 'rv1') fact('an answer can be changed there', {per: Object.fromEntries(Object.entries(qs).map(([q, o]) => [q, o.canChange])), buttons: (await w.getByRole('button').allInnerTexts()).map((x) => x.trim()).filter(Boolean)});
                for (const x of k === 'rv3' ? ['fullPdf', 'fullXml'] : ['fullPdf', 'fullXml', 'authorPdf', 'authorXml']) fact(`${k}: ${x}`, await download(e, w, x, `${x}-${k}`, reader)); await L.closeWindow(e, w, 'Cancel');
            });
        }); await reader.close();
        await sect('section editor', async () => { const b = await actor(app, j.u.se, j.J); await L.openRound(b, s); const w = await L.openWindow(b, j.n.rv2, 'Read Review'); fact('se: rv2 window', reads(await questions(w))); await L.closeWindow(b, w, 'Cancel'); await closeActor(b); });
        await sect('letters', async () => { fact('Decline Submission letter', await letter(e, s, 'Decline Submission', 'letter-decline')); fact('Request Revisions letter', await letter(e, s, 'Request Revisions', 'letter-revisions', {radio: 'Revisions will not be subject to a new round of peer reviews.'})); });
        await sect('author', async () => { const b = await actor(app, j.u.au, j.J); for (const k of Object.keys(PICK)) { const w = await authorWindow(b, s, j.n[k], `author-${k}`); fact(`${k}: author's window`, {...reads(w.questions), secretShown: /Secret of|For the editor alone/.test(JSON.stringify(w))}); } });
    };

    parts.blocked = async () => {
        const j = await journal(app, 'i', ['mgr', 'ed', 'au', 'rv1', 'rv2', 'rv3', 'rv4'], {review: {defaultReviewMode: 'open'}, reviewForms: ['Optional', 'Required radio', 'Required check', 'Required drop'].map((t) => forms(t, [{question: 'A line', type: 'textfield'}]))}); const m = await actor(app, j.u.mgr, j.J);
        await sect('built', async () => { for (const k of ['radio', 'check', 'drop']) { await openItems(m, `Required ${k}`); await build(m, {q: `Pick ${k}`, type: k, required: true}); await openItems(m, 'Optional'); await build(m, {q: `Pick ${k}`, type: k}); } await newItem(m); await typeIn(m, 'question', 'Blank option'); await choose(m, 'radio'); await addOption(m, 'Named'); await addOption(m, '', {fix: false}); await saveItem(m); fact('an "Add Item" box left empty at "Save"', await reread(m, 'Blank option', 'blank-option')); await m.F.openWindowTab('Preview Form'); await m.F.previewForm.waitFor(); await idle(m.page); await snap(m.page, 'preview-optional'); fact('preview, no option', await questions(m.F.previewForm)); for (const t of ['Optional', 'Required radio', 'Required check', 'Required drop']) { await open(m); await tick(m, t, 'OK'); } fact('list', await L.lines(m)); });
        const s = await seed(app, j, 's1', {reviewers: [['rv1', 'Optional'], ['rv2', 'Required radio'], ['rv3', 'Required check'], ['rv4', 'Required drop']].map(([k, t]) => ask(j, k, 'accepted', t))});
        for (const k of ['rv1', 'rv2', 'rv3', 'rv4']) await sect(k, async () => {
            const r = await actor(app, j.u[k], j.J); await L.toStep3(r, s.id, {form: true}); const f = r.page.locator('#reviewStep3Form'); await snap(r.page, `step3-${k}`); fact(`${k}: step 3`, await questions(f)); await f.locator('input[type=text][name^="reviewFormResponses"]').first().fill('Answered.'); if (k === 'rv1') await f.locator('input[type=radio][name^="reviewFormResponses"]').last().check(); await L.pick(r, 'Accept Submission');
            for (const n of k === 'rv1' ? [1] : [1, 2]) { if (n === 2) { fact(`${k}: Recommendation after the refusal`, app.name === 'ojs' ? await r.page.locator('select#recommendation').evaluate((x) => x.selectedOptions[0].text.trim()) : 'none on a press'); await L.pick(r, 'Accept Submission'); } const q = await L.askSubmit(r); const flash = r.page.evaluate(() => new Promise((done) => { const t0 = performance.now(); const seen = []; const vis = (e) => e && e.getClientRects().length > 0; const id = setInterval(() => { const m = [...document.querySelectorAll('#reviewStep3Form label.error, #reviewStep3MessageBox, #reviewStep3Form .pkp_notification, #reviewStep3Form .pkp_form_error, .pkpNotification')].filter(vis).map((e) => e.innerText.trim().replace(/\s+/g, ' ')).filter(Boolean).join(' | '); if (!seen.length || seen[seen.length - 1][1] !== m) seen.push([Math.round(performance.now() - t0), m]); if (performance.now() - t0 > 12000) { clearInterval(id); done(seen); } }, 40); })).catch(() => null); const o = q.asked ? await L.ok(r, `${k}-submit-${n}`) : q; if (k !== 'rv1') fact(`${k}: Submit Review ${n}, the messages by ms`, await flash); fact(`${k}: Submit Review ${n}`, {asked: q.asked, tabs: o.tabs, errors: (o.errors || o.marks || []).map((x) => x.text), box: o.messageBox, sent: o.answers, main: k === 'rv1' ? o.main : undefined}); await L.pastLegacyModalCleanup(r.page); }
            await L.reopen3(r, s.id, {form: true}).catch(() => {}); fact(`${k}: after a reload`, {tabs: await L.tabsOf(r.page), stored: sql(app, `select date_completed is not null from review_assignments where submission_id=${s.id} and reviewer_id=(select user_id from users where username='${j.u[k]}')`).trim()}); await closeActor(r);
        });
        const e = await actor(app, j.u.ed, j.J);
        await sect('editor', async () => { await L.openRound(e, s); const w = await L.openWindow(e, j.n.rv1, 'Read Review'); await snap(e.page, 'window-rv1'); fact('editor\'s window', reads(await questions(w))); await L.closeWindow(e, w, 'Cancel'); fact('Decline Submission letter', await letter(e, s, 'Decline Submission', 'letter')); });
        await sect('author', async () => { const b = await actor(app, j.u.au, j.J); fact('author\'s window', reads((await authorWindow(b, s, j.n.rv1, 'author')).questions)); });
        await sect('no way back', async () => { await open(m); const o = {}; for (const t of ['Optional', 'Required radio', 'Required check', 'Required drop']) o[t] = (await controls(m, t)).links; fact('the forms\' links now', {o, list: await L.lines(m)}); });
    };

    // ------------------------------------------------------------------------------------------------ languages
    /** Every box of a window by its field and language: shown or not, the language's own label when it shows. */
    const twins = (root) => root.evaluate((d) => { const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; return {boxes: [...d.querySelectorAll('input[type=text], iframe')].filter((e) => !/search/i.test(e.name || '')).map((e) => `${(e.name || e.id).replace(/-[0-9a-f]{10,}(_ifr)?$|_ifr$/, '')}: ${vis(e) ? 'shown' : 'hidden'}`), labels: [...d.querySelectorAll('label.locale, label.locale_textarea, .localization_popover label')].filter(vis).map((l) => l.innerText.trim())}; });
    const frame = (root, field, loc) => root.locator(`iframe[id^="${field}${loc ? `-${loc}` : ''}"]`).first();
    const inFrame = async (a, root, field, loc, text) => { await frame(root, field, 'en').contentFrame().locator('body').click(); await sleep(400); const b = frame(root, field, loc).contentFrame().locator('body'); await b.click(); await sleep(150); await a.page.keyboard.press('Control+End'); await a.page.keyboard.type(text, {delay: 6}); await sleep(200); };
    parts.lang = async () => {
        const j = await journal(app, 'k', ['mgr', 'au', 'rv1', 'rv2'], {context: {supportedLocales: ['en', 'fr_CA']}, reviewForms: [forms('English title', [{question: 'English item', description: 'English help.', type: 'radiobuttons', options: ['Yes', 'No']}, {question: 'Second item', type: 'dropdownbox', options: ['Good', 'Poor']}, {question: 'Third item', type: 'textfield'}], {description: 'English instructions.'})]}); const a = await actor(app, j.u.mgr, j.J);
        const windows = async (n) => {
            await open(a); await a.F.openCreateForm(); await idle(a.page); await sleep(500); const f = a.F.formFields; const o = {asItOpens: await twins(f)}; await snap(a.page, `${n}-form`); await f.locator('input[name="title[en]"]').click(); await sleep(500); o.inTitle = await twins(f); await snap(a.page, `${n}-form-title`); await frame(f, 'description').contentFrame().locator('body').click(); await sleep(600); o.inDescription = await twins(f); await snap(a.page, `${n}-form-description`); await a.F.windowHeading().click(); await sleep(600); o.caretOut = await twins(f); fact(`${n}: "Create Review Form"`, o); await f.getByRole('link', {name: 'Cancel', exact: true}).click(); await L.gone(a);
            await L.edit(a, 'English title'); await a.F.openWindowTab('Form Items'); await idle(a.page); await newItem(a); const i = a.F.itemForm; const w = {asItOpens: await twins(i)}; await snap(a.page, `${n}-item`); await frame(i, 'question').contentFrame().locator('body').click(); await sleep(600); w.inItem = await twins(i); await snap(a.page, `${n}-item-question`); await a.F.itemWindowHeading().click(); await sleep(600); await frame(i, 'description').contentFrame().locator('body').click(); await sleep(600); w.inDescription = await twins(i); await addOption(a, 'Oui', {fix: false}); await sleep(400); w.inOption = await twins(i); await snap(a.page, `${n}-item-option`); await a.F.itemTypeSelect.focus(); await sleep(600); w.caretOut = await twins(i); fact(`${n}: "Create New Item"`, w); await leaveItem(a, 'Cancel');
        };
        await sect('one language', () => windows('one'));
        await sect('French ticked', async () => {
            const box = () => a.page.locator('#languageGridContainer input[type=checkbox][id*="fr_CA-formLocale"]').first(); await a.page.goto(app.url(`/index.php/${j.J}/management/settings/website`)); await idle(a.page); await a.page.locator('#setup-button').click(); await a.page.getByRole('tab', {name: 'Languages', exact: true}).click(); await box().waitFor({timeout: 30000}); await idle(a.page); const was = await box().isChecked();
            const w = a.page.waitForResponse((r) => /save-language-setting/.test(r.url()), {timeout: 15000}).catch(() => null); await box().click(); await w; await idle(a.page); await until(async () => box().isChecked(), 'French ticked'); await snap(a.page, 'grid'); fact('French under "Forms"', {was, now: await box().isChecked()});
        });
        await sect('two languages', () => windows('two'));
        await sect('French typed', async () => {
            await openItems(a, 'English title'); await editItem(a, 'English item'); const i = a.F.itemForm; await inFrame(a, i, 'question', 'fr_CA', 'Question française'); await snap(a.page, 'item-french'); await a.F.responseOptionRow('Yes').first().locator('.gridCellDisplay').first().click(); const fr = i.locator('input[name="newRowId[possibleResponse][fr_CA]"]').filter({visible: true}).first(); await sleep(400); fact('a saved option opened', await twins(i)); await fr.fill('Oui'); await snap(a.page, 'option-french'); await fr.press('Enter'); await idle(a.page); fact('the row fixed', await options(a)); fact('saved', await saveItem(a)); fact('the item\'s row in the list', await items(a));
            await editItem(a, 'English item'); fact('reopened', {twins: await twins(i), item: (await itemWindow(a)).item, options: await options(a)}); await leaveItem(a, 'Cancel'); fact('stored', stored(app, j, 'English title'));
            await newItem(a); await inFrame(a, i, 'question', 'fr_CA', 'Seulement en français'); await choose(a, 'line'); fact('Save with the French "Item" alone', await saveItem(a, 'french-alone')); await leaveItem(a, 'Cancel');
            await a.F.openWindowTab('Preview Form'); await a.F.previewForm.waitFor(); await idle(a.page); fact('preview in English', await questions(a.F.previewForm)); await closeForm(a); await open(a); await tick(a, 'English title', 'OK');
        });
        const s = await seed(app, j, 's1', {reviewers: [ask(j, 'rv1', 'accepted', 'English title')]});
        await sect('reviewer', async () => {
            const r = await actor(app, j.u.rv1, j.J); await L.toStep3(r, s.id, {form: true}); const f = r.page.locator('#reviewStep3Form');
            for (const loc of ['en', 'fr_CA']) { await r.page.goto(app.url(`/index.php/${j.J}/${loc}/reviewer/submission/${s.id}?step=3`)); await f.locator('[name^="reviewFormResponses"]').first().waitFor({timeout: 30000}); await idle(r.page); await snap(r.page, `reviewer-${loc}`); fact(`reviewer reads ${loc}`, {words: flat(await f.innerText(), 700), questions: await questions(f)}); }
        });
    };
    parts.langprim = async () => {
        const two = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], primaryLocale: 'fr_CA', name: {fr_CA: 'Revue K5', en: 'K5 French'}}; const fe = (fr, en) => (en ? {fr_CA: fr, en} : {fr_CA: fr});
        const j = await journal(app, 'm', ['mgr', 'au', 'rv1'], {context: two, reviewForms: [{title: fe('Formulaire'), description: fe('Consignes françaises.'), elements: [{question: fe('Question en français'), description: fe('Aide.'), type: 'radiobuttons', options: fe(['Oui', 'Non'])}, {question: fe('Les deux', 'Both languages'), type: 'textfield'}]}]});
        await sect('manager, screens in English', async () => { const a = await actor(app, j.u.mgr, j.J); await a.page.goto(app.url(`/index.php/${j.J}/en/management/settings/workflow`)); await idle(a.page); await open(a); fact('list', await L.lines(a)); await a.F.createLink.click(); await a.F.formFields.waitFor(); await idle(a.page); await sleep(600); const f = a.F.formFields; fact('"Create Review Form" as it opens', await twins(f)); await f.locator('input[name^="title["]').filter({visible: true}).first().click(); await sleep(600); await snap(a.page, 'form'); fact('caret in "Title"', await twins(f)); await closeActor(a); });
        const s = await seed(app, j, 's1', {reviewers: [ask(j, 'rv1', 'accepted', 'Formulaire')]});
        await sect('reviewer', async () => { const r = await actor(app, j.u.rv1, j.J); const f = r.page.locator('#reviewStep3Form'); await r.page.goto(app.url(`/index.php/${j.J}/en/reviewer/submission/${s.id}`)); await L.toStep3(r, s.id, {form: true}).catch((e) => fact('walk', flat(e.message, 200))); for (const loc of ['en', 'fr_CA']) { await r.page.goto(app.url(`/index.php/${j.J}/${loc}/reviewer/submission/${s.id}?step=3`)); await f.locator('[name^="reviewFormResponses"]').first().waitFor({timeout: 30000}); await idle(r.page); await snap(r.page, `reviewer-${loc}`); fact(`reviewer reads ${loc}`, {words: flat(await f.innerText(), 500), questions: await questions(f)}); } });
    };
    parts.partial = async () => {
        const three = (q, type) => ({question: q, type, options: ['First', 'Second', 'Third']});
        const j = await journal(app, 'n', ['mgr', 'ed', 'au', 'rv1', 'rv2'], {review: {defaultReviewMode: 'open'}, context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, reviewForms: [forms('Partly', [three('Part radio', 'radiobuttons'), three('Part check', 'checkboxes'), three('Part drop', 'dropdownbox')])]}); const a = await actor(app, j.u.mgr, j.J);
        await sect('two of three options given in French', async () => {
            await openItems(a, 'Partly');
            for (const q of ['Part radio', 'Part check', 'Part drop']) { await editItem(a, q); for (const [en, fr] of [['Second', 'Deuxième'], ['Third', 'Troisième']]) { await a.F.responseOptionRow(en).first().locator('.gridCellDisplay').first().click(); const box = a.F.itemForm.locator('input[name="newRowId[possibleResponse][fr_CA]"]').filter({visible: true}).first(); await box.waitFor({timeout: 8000}); await box.fill(fr); await box.press('Enter'); await idle(a.page); await sleep(200); } const o = await saveItem(a); fact(`${q}: saved`, {notices: o.notices, reopened: await reread(a, q)}); }
            for (const [q, k] of [['Fresh radio', 'radio'], ['Fresh check', 'check'], ['Fresh drop', 'drop']]) { await build(a, {q, type: k, opts: ['One', 'Two']}); fact(`${q}, options typed in English alone`, await reread(a, q)); }
            fact('stored', stored(app, j, 'Partly')); await open(a); await tick(a, 'Partly', 'OK');
        });
        const s = await seed(app, j, 's1', {reviewers: [ask(j, 'rv1', 'accepted', 'Partly'), ask(j, 'rv2', 'accepted', 'Partly')]});
        for (const [k, loc] of [['rv1', 'fr_CA'], ['rv2', 'en']]) await sect(`review ${k}`, async () => {
            const r = await actor(app, j.u[k], j.J); await L.toStep3(r, s.id, {form: true}); const f = r.page.locator('#reviewStep3Form'); const at = async (l) => { await r.page.goto(app.url(`/index.php/${j.J}/${l}/reviewer/submission/${s.id}?step=3`)); await f.locator('[name^="reviewFormResponses"]').first().waitFor({timeout: 30000}); await idle(r.page); };
            await at(loc); await snap(r.page, `step3-${k}`); fact(`${k}, screens in ${loc}: step 3`, await questions(f));
            const last = async (type) => { const names = await f.locator(`input[type=${type}][name^="reviewFormResponses"]`).evaluateAll((x) => [...new Set(x.map((e) => e.name))]); for (const n of names) await f.locator(`input[name="${n}"]`).last().check(); };
            await last('radio'); await last('checkbox'); for (const d of await f.locator('select[name^="reviewFormResponses"]').all()) await d.selectOption({index: (await d.locator('option').count()) - 1});
            await L.pick(r, loc === 'en' ? 'Accept Submission' : 'Accepter la soumission').catch(async () => r.page.locator('select#recommendation').selectOption({index: 1})); await snap(r.page, `picked-${k}`); fact(`${k}: picked, the last of each`, reads(await questions(f)));
            await f.getByRole('button', {name: loc === 'en' ? 'Submit Review' : "Soumettre l'évaluation", exact: true}).click(); const dlg = r.W.confirmDialog(); await dlg.waitFor({timeout: 8000}).catch(() => {}); await r.page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last().click(); await r.page.waitForFunction(() => /^\s*4\./.test((document.querySelector('[role=tab][aria-selected=true]') || {}).textContent || ''), null, {timeout: 20000}); fact(`${k}: submitted`, await L.tabsOf(r.page));
            for (const l of ['fr_CA', 'en']) { await at(l); await snap(r.page, `own-${k}-${l}`); fact(`${k}: own page after, in ${l}`, reads(await questions(f))); } await closeActor(r);
        });
        const e = await actor(app, j.u.ed, j.J); const reader = pdfReader(app);
        await sect('editor', async () => { await L.openRound(e, s); for (const k of ['rv1', 'rv2']) { const w = await L.openWindow(e, j.n[k], 'Read Review'); await snap(e.page, `window-${k}`); fact(`${k}: editor's window, in English`, reads(await questions(w))); for (const x of ['fullPdf', 'fullXml']) fact(`${k}: ${x}`, await download(e, w, x, `${x}-${k}`, reader)); await L.closeWindow(e, w, 'Cancel'); } }); await reader.close();
        await sect('letter', async () => fact('Decline Submission letter', await letter(e, s, 'Decline Submission', 'letter')));
    };
    parts.twinrow = async () => {
        const j = await journal(app, 'o', ['mgr'], {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, reviewForms: [forms('Rows', [{question: 'Seeded radio', type: 'radiobuttons', options: ['Yes', 'No']}])]}); const a = await actor(app, j.u.mgr, j.J);
        await openItems(a, 'Rows'); const i = a.F.itemForm; const rowBox = () => i.locator(`${L.LB} tbody tr.gridRow`).last(); const en = () => rowBox().locator('input[name$="[en]"]'); const fr = () => rowBox().locator('input[name$="[fr_CA]"]');
        const read = async () => { await sleep(900); return {english: await en().isVisible().catch(() => false), french: await fr().isVisible().catch(() => false), focus: await a.page.evaluate(() => document.activeElement.name || document.activeElement.tagName)}; };
        await sect('a new row', async () => {
            await openItems(a, 'Rows'); await newItem(a); await choose(a, 'radio'); await a.F.itemAddOptionLink.click(); await en().waitFor({timeout: 10000}); await idle(a.page); const o = {'as it opens': await read()};
            await en().click(); o['English box pressed'] = await read(); await snap(a.page, 'new-pressed'); await a.page.keyboard.type('One', {delay: 20}); o['English typed'] = await read(); await a.F.itemWindowHeading().click(); o['a press on the heading'] = await read(); await snap(a.page, 'new-left'); fact('a new row, caret in and out', o);
            if (await en().isVisible().catch(() => false)) { await en().click(); fact('its English box pressed again', await read()); await snap(a.page, 'new-pressed-again'); }
            await en().press('Enter').catch(() => {}); await idle(a.page); await a.F.responseOptionRow('One').first().locator('.gridCellDisplay').first().click(); fact('the row fixed with Enter, then its text pressed', await read()); await snap(a.page, 'fixed-pressed');
            if (await fr().isVisible().catch(() => false)) await fr().fill('Un'); await en().press('Enter').catch(() => {}); await idle(a.page);
            await a.F.itemAddOptionLink.click(); await idle(a.page); await sleep(400); await a.page.keyboard.type('Two', {delay: 20}); fact('a second row, typed at once where the caret stands', await read()); await snap(a.page, 'second'); await a.page.keyboard.press('Tab'); fact('Tab from it', await read()); await snap(a.page, 'second-tab');
            await typeIn(a, 'question', 'Fresh'); fact('saved', await saveItem(a)); fact('reopened', await reread(a, 'Fresh')); fact('stored', stored(app, j, 'Rows'));
        });
        await sect('a saved row', async () => { await openItems(a, 'Rows'); await editItem(a, 'Seeded radio'); await a.F.responseOptionRow('No').first().locator('.gridCellDisplay').first().click(); fact('a saved row pressed', await read()); await snap(a.page, 'saved-pressed'); });
    };
    parts.one = async () => { const a = await actor(app, 'manager.maya', app.contextPath); await sect('seeded', async () => { await open(a); await a.F.openCreateForm(); await idle(a.page); await a.F.titleInput.click(); await sleep(600); await snap(a.page, 'form'); fact('"Create Review Form", caret in "Title"', await twins(a.F.formFields)); await a.F.formFields.getByRole('link', {name: 'Cancel', exact: true}).click(); await L.gone(a); }); };
    parts.ops = async () => { const a = await actor(app, 'manager.maya', app.contextPath); await sect('tabs', async () => { await a.page.goto(app.url(`/index.php/${app.contextPath}/management/settings/workflow`)); await idle(a.page); await snap(a.page, 'workflow'); fact('tabs', (await a.page.locator('main').getByRole('tablist').first().getByRole('tab').allInnerTexts()).map((x) => x.trim())); fact('words', {forms: await a.page.getByText('Review Forms').count(), items: await a.page.getByText('Form Items').count()}); }); };

    const want = process.env.PART ? process.env.PART.split(',') : Object.keys(parts);
    for (const p of want) if (parts[p] && (app.name === 'ops') === (p === 'ops')) await part(p, parts[p]);
});
