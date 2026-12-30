// U36 "Submission files" on stable-3_5_0: claim check chunk K2, the upload wizard with a new file (its fields and its ways
// out), "Edit a file", dependent files and the Author's upload on a round.
// Spec: lines/stable-3_5_0/docs/specs/U36-submission-files.md, Fields "1. Upload File" and "2. Review Details", Rules 5, 6,
// 7, 10 with 10a, 11, 12; register A8, A9, A14, A15, A26, retired A30; notes v2, v3, v7, v12.
//
// Every part seeds a scratch journal, press or preprint server of its own and changes nothing else, so parts run alone and
// in any order; no state file, no other script. Helpers: ./lib.js, which builds on ../../U28-stable-3_5_0/{K2,K3,K4}/lib.js.
//   steps     the wizard step by step as the manager; two files of one name in the revise list; "Change File" on a new file
//             and on a revision; "2. Review Details" reopened from step 3; "Add Another File"         (ojs, omp)
//   ways      each way out at each step, a changed name or none, and what the next reload asks          (ojs, omp)
//   fields    step 2 per component, the name emptied and refilled, its length, the eight and the four fields saved (ojs, omp)
//   edit      "Edit a file" left each way, caret in and out, as the manager and as the Author             (ojs, omp)
//   langs     English and French: the name boxes, a French submission, the anonymizing link by window     (ojs, omp)
//   round     the Author's "Upload revisions" and "Upload", the editor's; step 2, "Edit", the "Type" cell (ojs, omp)
//   roles     step 1 per account; the swap by "Change File" per account                                   (ojs, omp)
//   keys      Tab through step 1, the hidden box for a screen reader and its button pressed               (all)
//   depend    HTML, XML and PDF: "Dependent Files", its wizard, its rows, the main file deleted           (ojs, omp)
//   galley    a new galley's wizard, "Change File" left by "Close", an HTML galley before and after publishing (ojs, ops)
//   spaces    a name of only spaces in "Edit a file" and on step 2: what is said, and when                (ojs, omp)
//   reviewer  step 3's "Upload File": step 1, "Close", "Change File"                                      (ojs, omp)
//   gswap     a new galley: "Change File" and "Cancel" at each step                                        (ojs, ops)
//   titles    the wizard's title in the Copyediting windows, the round's window and a discussion          (all)
//   order     the component list after the "Components" tab was reordered                                 (all)
// Run (twice, s1 then s2; PART=a,b for some of them; default all):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U36-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=steps,ways \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U36-stable-3_5_0/K2/k2.js
// Outputs: .reports/U36-stable-3_5_0/ccK2/<part>-facts-<run>-<app>.json, the snapshots <part>-<screen>-<run>-<app>.json and
// .png. No assertions: the script records, the reader judges.
const path = require('path');
const {forEachApp, note} = require('../../../probe');
const L = require('./lib');
const {fact, sect, part, snap, actor, closeActor, sleep, flat, REPO, named, words, journal, toReview, submission, wf, own, open, list, upload, wrapper, wiz, step1In, windowState, brief, look, pick, pickRevise, footButton, attach, stepIs, next, nameBox, typeName, leave, reload, menu, editWin, edit, save, watch, stored, dates, loc, idle} = L;

const ALL = ['steps', 'ways', 'fields', 'edit', 'langs', 'round', 'roles', 'keys', 'depend', 'galley', 'gswap', 'spaces', 'reviewer', 'titles', 'order'];
const WANTED = process.env.PART ? process.env.PART.split(',') : ALL;
const SUB = 'Submission Files'; const REV = 'Revisions Uploaded'; const PROD = 'Production Ready Files';

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs'; const isOMP = app.name === 'omp'; const isOPS = app.name === 'ops';
    const W = words(app); const parts = {}; const f = (n, from) => named(app, n, from);
    const as = async (j, k) => watch(await actor(app, j.u[k] || k, j.J));
    const seedFile = [{file: 'article.pdf'}]; const production = ['skipExternalReview', 'sendToProduction'];
    const pressTab = async (a, n) => { const t = wiz(a).getByRole('tab', {name: new RegExp(`^${n}\\.`)}).locator('a').first(); const b = await t.boundingBox(); await a.page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await sleep(900); await idle(a.page); };

    // =======================================================================================
    parts.steps = async () => {
        if (isOPS) return;
        const j = await journal(app, 's'); const s = await submission(app, j, 's1', {files: seedFile}); const e = await submission(app, j, 's2', {decisions: production}); const a = await as(j, 'mgr');
        await sect('step 1', async () => {
            await open(a, wf(a, e.id, 'workflow_5')); fact('empty list', await list(a, PROD)); await upload(a, PROD); fact('step 1, list empty', brief(await look(a, 'step1-empty-list'))); fact('left, nothing chosen', await leave(a, wiz(a), 'Close'));
            await open(a, wf(a, s.id, 'workflow_1')); await snap(a.page, 'workflow'); await upload(a, SUB); const x = await look(a, 'step1'); fact('step 1', brief(x)); fact('tab looks, step 1', x.tabs);
            await loc(a.page, 'wizard › revise list', wiz(a).locator('select[id^="revisedFileId"]')); await loc(a.page, 'wizard › component list', wiz(a).locator('select[id^="genreId"]')); await loc(a.page, 'wizard › Continue', footButton(a, 'Continue')); await loc(a.page, 'wizard › Cancel', wiz(a).getByRole('link', {name: 'Cancel', exact: true}));
            await pressTab(a, 2); fact('"2." pressed before an upload', brief(await look(a)).tabs); await pick(a, W.supp); await snap(a.page, 'step1-component'); fact('component chosen', brief(await look(a))); await pick(a, x.component.options[0]); fact('component taken back', brief(await look(a)));
            await pickRevise(a, 'article.pdf'); await snap(a.page, 'step1-revise-chosen'); fact('file to revise chosen', brief(await look(a))); await pickRevise(a, 'This is not a revision of an existing file'); fact('revise taken back', brief(await look(a))); fact('left with only choices made', await leave(a, wiz(a), 'Cancel'));
        });
        await sect('while uploading', async () => {
            await open(a, wf(a, s.id, 'workflow_1')); await upload(a, SUB); await pick(a, W.supp); let held; const gate = new Promise((r) => { held = r; }); await a.page.route(/upload-file/, async (r) => { await gate; await r.continue(); });
            await wiz(a).locator('input[type="file"]').first().setInputFiles(f('first.pdf')); await sleep(1500); const m = await windowState(wiz(a)); fact('during the upload', {foot: brief(m).foot, box: brief(m).box}); held(); await footButton(a, 'Continue').waitFor(); for (let i = 0; i < 40 && !(await footButton(a, 'Continue').isEnabled()); i++) await sleep(200); await a.page.unroute(/upload-file/); await idle(a.page);
            await snap(a.page, 'step1-uploaded'); fact('uploaded', brief(await look(a))); fact('stored at step 1', await stored(app, s.id));
        });
        await sect('Change File', async () => {
            const n0 = a.sent.length; fact('second pick', await attach(a, f('second.pdf'))); await snap(a.page, 'step1-changed'); fact('changed', brief(await look(a))); fact('requests of the swap', a.sent.slice(n0));
        });
        await sect('step 2 and 3', async () => {
            await next(a, 2); const x = await look(a, 'step2'); fact('step 2', brief(x)); fact('tab looks, step 2', x.tabs); await pressTab(a, 1); fact('"1." pressed on step 2', brief(await look(a)).tabs); await pressTab(a, 3); fact('"3." pressed on step 2', brief(await look(a)).tabs);
            await typeName(a, wiz(a), 'Second renamed.pdf'); await next(a, 3); const y = await look(a, 'step3'); fact('step 3', {...brief(y), panel: y.panel}); fact('tab looks, step 3', y.tabs); fact('stored at step 3', await stored(app, s.id)); await pressTab(a, 1); fact('"1." pressed on step 3', brief(await look(a)).tabs);
            await pressTab(a, 2); await stepIs(a, 2); const z = await look(a, 'step2-reopened'); fact('step 2 reopened', brief(z)); await typeName(a, wiz(a), 'Back at two.pdf'); const n0 = a.sent.length; await footButton(a, 'Complete').click(); await sleep(2000); await idle(a.page); const o = await look(a, 'complete-on-step2').catch(() => null); fact('"Complete" on the reopened step 2', o ? {...brief(o), panel: o.panel, sent: a.sent.slice(n0)} : 'window gone');
            if (o) { await footButton(a, 'Complete').click(); await wiz(a).waitFor({state: 'hidden', timeout: 10000}).catch(() => {}); fact('second "Complete"', {open: await wiz(a).isVisible().catch(() => false)}); } fact('list at once', await list(a, SUB)); await snap(a.page, 'list'); fact('reload asks', await reload(a)); fact('list after a reload', await list(a, SUB));
        });
        await sect('step 2 reopened, untouched', async () => { await upload(a, SUB); await pick(a, W.main); await attach(a, f('reopen.pdf')); await next(a, 2); await next(a, 3); await pressTab(a, 2); await stepIs(a, 2); await footButton(a, 'Complete').click(); await sleep(2000); await idle(a.page); const o = await look(a); fact('"Complete" untouched', {tabs: brief(o).tabs, panel: o.panel}); await pressTab(a, 2); await stepIs(a, 2); fact('"Cancel" on the reopened step 2', await leave(a, wiz(a), 'Cancel')); fact('list', await list(a, SUB)); await reload(a); fact('list, reloaded', await list(a, SUB)); });
        await sect('Add Another File', async () => {
            await upload(a, SUB); await pick(a, W.main); await attach(a, f('article.pdf')); await next(a, 2); await next(a, 3); await loc(a.page, 'wizard › Add Another File', wiz(a).getByRole('button', {name: 'Add Another File', exact: true})); await wiz(a).locator('button,a').filter({hasText: /^\s*Add Another File\s*$/}).first().click(); await sleep(800); await step1In(a);
            fact('started again', brief(await look(a, 'add-another'))); await pick(a, W.supp); await attach(a, f('another.pdf')); await next(a, 2); await next(a, 3); fact('"Cancel" on the second file', await leave(a, wiz(a), 'Cancel')); fact('list after it', await list(a, SUB)); await reload(a); fact('list, reloaded', await list(a, SUB));
        });
        await sect('a revision swapped', async () => {
            for (const way of ['Complete', 'Cancel']) { const r = await submission(app, j, `rs${way.slice(0, 2).toLowerCase()}`, {files: seedFile}); await open(a, wf(a, r.id, 'workflow_1')); await upload(a, SUB); await pickRevise(a, 'article.pdf'); await attach(a, f('rev-one.pdf')); const n0 = a.sent.length; await attach(a, f('rev-two.pdf')); const sent = a.sent.slice(n0); let w = null; if (way === 'Complete') { await next(a, 2); await next(a, 3); await footButton(a, 'Complete').click(); await sleep(1500); } else w = await leave(a, wiz(a), 'Cancel'); const now = await list(a, SUB); await reload(a); fact(`revision, swapped, "${way}"`, {left: w, sent, now, reloaded: await list(a, SUB)}); }
        });
        await sect('a new file swapped, then left', async () => { for (const way of ['Cancel', 'Close']) { const r = await submission(app, j, `sw${way.slice(0, 2).toLowerCase()}`, {files: seedFile}); await open(a, wf(a, r.id, 'workflow_1')); await upload(a, SUB); await pick(a, W.supp); await attach(a, f('swap-first.pdf')); await attach(a, f('swap-second.pdf')); const w = await leave(a, wiz(a), way); const now = await list(a, SUB); await snap(a.page, `swapped-${way}`); await reload(a); fact(`swapped, "${way}"`, {left: w, now, reloaded: await list(a, SUB)}); } });
    };

    // =======================================================================================
    parts.ways = async () => {
        if (isOPS) return;
        const j = await journal(app, 'w'); const a = await as(j, 'mgr');
        const s = await submission(app, j, 'w1', {files: seedFile}); let i = 0;
        const run = async (stepNo, way, {type = null, caret = 'out', answer = 'accept', file = true} = {}) => {
            const name = `w${++i}.pdf`; const key = `step ${stepNo}, ${way}${type ? `, name typed, caret ${caret}` : ''}${file ? '' : ', no file'}${answer === 'dismiss' ? ', question answered "Cancel"' : ''}`;
            await open(a, wf(a, s.id, 'workflow_1')); await upload(a, SUB); await pick(a, W.supp); if (file) await attach(a, f(name)); if (stepNo >= 2) await next(a, 2); if (stepNo === 2 && type) await typeName(a, wiz(a), type, {out: caret === 'out'}); if (stepNo === 3) { await typeName(a, wiz(a), type || `named-${name}`); await next(a, 3); }
            const r = await leave(a, wiz(a), way, answer); if (r.open) { await snap(a.page, `stay-${i}`); r.again = await leave(a, wiz(a), 'Close', 'accept'); }
            const mine = (l) => (l || []).filter((x) => x.includes(name) || x.includes('typed name') || x.includes('named-')).slice(0, 2); const now = mine(await list(a, SUB)); const asks = await reload(a); fact(key, {file: name, ...r, list: now, 'next reload asks': asks, reloaded: mine(await list(a, SUB))});
        };
        await sect('step 1', async () => { await run(1, 'Close', {file: false}); await run(1, 'Cancel', {file: false}); await run(1, 'Close'); await run(1, 'Close', {answer: 'dismiss'}); await run(1, 'Beside'); await run(1, 'Escape'); await run(1, 'Cancel'); });
        await sect('step 2', async () => { await run(2, 'Close'); await run(2, 'Close', {type: 'typed name one'}); await run(2, 'Close', {type: 'typed name two', caret: 'in'}); await run(2, 'Beside', {type: 'typed name three'}); await run(2, 'Escape', {type: 'typed name four'}); await run(2, 'Beside', {type: 'typed name six', caret: 'in'}); await run(2, 'Escape', {type: 'typed name seven', caret: 'in'}); await run(2, 'Escape'); await run(2, 'Cancel'); await run(2, 'Cancel', {type: 'typed name five'}); });
        await sect('step 3', async () => { await run(3, 'Close'); await run(3, 'Beside'); await run(3, 'Escape'); await run(3, 'Cancel'); });
        await sect('close on step 2, then the page used', async () => {
            await open(a, wf(a, s.id, 'workflow_1')); await upload(a, SUB); await pick(a, W.main); await attach(a, f('later.pdf')); await next(a, 2); await typeName(a, wiz(a), 'never saved'); fact('left', await leave(a, wiz(a), 'Close'));
            const d0 = a.dialogs.length; await a.page.goto(app.url(`/index.php/${j.J}/dashboard/editorial`)); await idle(a.page); fact('another address opened next', a.dialogs.slice(d0)); fact('and a reload there', await reload(a));
        });
    };

    // =======================================================================================
    parts.fields = async () => {
        if (isOPS) return;
        const j = await journal(app, 'f'); const s = await submission(app, j, 'f1', {files: seedFile}); const a = await as(j, 'mgr');
        await sect('each component', async () => { await open(a, wf(a, s.id, 'workflow_1')); await upload(a, SUB); const names = (await look(a)).component.options.slice(1); await leave(a, wiz(a), 'Cancel'); const o = {}; for (const n of names) { await open(a, wf(a, s.id, 'workflow_1')); await upload(a, SUB); await pick(a, n); await attach(a, f('probe.pdf')); await next(a, 2); const x = await look(a, `step2-${n.replace(/\W+/g, '-')}`); o[n] = x.fields.map((y) => y.replace(/-[0-9a-f]{10,}/g, '')).join(' ; ') + (x.dependent.length ? ' ; DEPENDENT' : ''); await leave(a, wiz(a), 'Cancel'); } fact('step 2 by component', o); });
        await sect('the name emptied on step 2', async () => {
            await open(a, wf(a, s.id, 'workflow_1')); await upload(a, SUB); await pick(a, W.main); await attach(a, f('empty.pdf')); await next(a, 2); await typeName(a, wiz(a), '', {out: false}); fact('emptied', brief(await look(a))); await footButton(a, 'Continue').click({timeout: 4000}).catch((e) => fact('"Continue" press', flat(e.message, 160))); await sleep(1200); const x = await look(a, 'step2-emptied'); fact('"Continue" on an empty name', {...brief(x), notices: await a.page.evaluate(() => window.__u36n)});
            await nameBox(wiz(a)).click(); await a.page.keyboard.type('Typed again', {delay: 10}); await sleep(600); fact('typed again, caret in', brief(await look(a))); await a.page.keyboard.press('Tab'); await sleep(600); const y = await look(a, 'step2-typed-again'); fact('typed again, caret out', brief(y));
            const on = await footButton(a, 'Continue').isEnabled(); if (on) { await next(a, 3); await footButton(a, 'Complete').click(); await sleep(1500); fact('finished after a refused name', await list(a, SUB)); } else { fact('left while greyed', await leave(a, wiz(a), 'Close')); await reload(a); fact('list', await list(a, SUB)); }
        });
        await sect('spaces only and 300 letters', async () => {
            await open(a, wf(a, s.id, 'workflow_1')); await upload(a, SUB); await pick(a, W.main); await attach(a, f('long.pdf')); await next(a, 2); await typeName(a, wiz(a), 'n'.repeat(300)); const v = await nameBox(wiz(a)).inputValue(); fact('300 letters typed', v.length); await next(a, 3); await footButton(a, 'Complete').click(); await sleep(1500); fact('255 letters listed', (await list(a, SUB) || []).map((x) => (x.match(/n{20,}/) || [''])[0].length));
            await reload(a); await edit(a, SUB, 'nnnnnn'); await typeName(a, editWin(a), '   '); const n0 = a.sent.length; const r = await save(a); await sleep(800); fact('a name of three spaces', {...r, sent: a.sent.slice(n0), window: r.open ? brief({tabs: [], ...(await windowState(editWin(a)))}) : null, dialogs: a.dialogs.slice(-1)}); await snap(a.page, 'spaces'); if (r.open) await leave(a, editWin(a), 'Cancel'); await reload(a); fact('list after the spaces', await list(a, SUB));
        });
        await sect('the eight fields kept', async () => {
            await open(a, wf(a, s.id, 'workflow_1')); await upload(a, SUB); await pick(a, W.supp); await attach(a, f('eight.pdf')); await next(a, 2); const w = wiz(a); for (const n of ['description', 'creator', 'publisher', 'source', 'subject', 'sponsor', 'language']) { const b = w.locator(`[name^="${n}"]`).filter({visible: true}).first(); await b.click(); await a.page.keyboard.type(`K2 ${n}`, {delay: 4}); }
            const d = w.locator('input.hasDatepicker, input[name^="dateCreated"]').filter({visible: true}).first(); await d.click(); await sleep(600); fact('"Date" pressed', {calendar: flat(await a.page.locator('#ui-datepicker-div').innerText().catch(() => null), 200), shown: await a.page.locator('#ui-datepicker-div').isVisible().catch(() => false), value: await d.inputValue()}); await snap(a.page, 'calendar'); await a.page.locator('#ui-datepicker-div td a').filter({hasText: /^15$/}).first().click({timeout: 5000}).catch((e) => fact('day 15', flat(e.message, 120))); await sleep(300); fact('a day picked', await d.inputValue());
            await next(a, 3); await footButton(a, 'Complete').click(); await sleep(1500); await reload(a); fact('"Edit" of it', brief({tabs: [], ...(await edit(a, SUB, 'eight.pdf', 'edit-eight'))})); const d2 = editWin(a).locator('input.hasDatepicker').filter({visible: true}).first(); await d2.click(); await a.page.keyboard.press('Control+a'); await a.page.keyboard.press('Delete'); await a.page.keyboard.press('Tab'); await sleep(400); fact('"Date" emptied, "Save"', await save(a)); await reload(a); fact('"Edit" after it', brief({tabs: [], ...(await edit(a, SUB, 'eight.pdf'))}).fields); await leave(a, editWin(a), 'Cancel');
        });
        await sect('"Date" never touched', async () => {
            await open(a, wf(a, s.id, 'workflow_1')); await upload(a, SUB); await pick(a, W.supp); await attach(a, f('undated.pdf')); await next(a, 2); const date = async (w) => (await windowState(w)).fields.filter((x) => /^dateCreated/.test(x)); const o = {'step 2': await date(wiz(a))}; await snap(a.page, 'undated-step2'); await next(a, 3); await footButton(a, 'Complete').click(); await sleep(1500); o.stored = (await dates(app, s.id)).slice(-1); await reload(a);
            await edit(a, SUB, 'undated.pdf', 'undated-edit'); o['"Edit"'] = await date(editWin(a)); await save(a); o['"Save" pressed there with nothing typed, stored'] = (await dates(app, s.id)).slice(-1); await reload(a); await upload(a, SUB); await pick(a, W.supp); await attach(a, f('closed-undated.pdf')); await next(a, 2); await leave(a, wiz(a), 'Close'); o['left by "Close" on step 2, stored'] = (await dates(app, s.id)).slice(-1); await reload(a); await edit(a, SUB, 'closed-undated.pdf'); o['its "Edit"'] = await date(editWin(a)); await save(a); o['"Save" with nothing typed, stored'] = (await dates(app, s.id)).slice(-1); fact('"Date" never touched', o);
        });
        if (W.art) await sect('the four artwork fields kept', async () => { await reload(a); await upload(a, SUB); await pick(a, W.art); await attach(a, f('four.png')); await next(a, 2); for (const n of ['artworkCaption', 'artworkCredit', 'artworkCopyrightOwner', 'artworkPermissionTerms']) { await wiz(a).locator(`textarea[name^="${n}"]`).first().click(); await a.page.keyboard.type(`K2 ${n}`, {delay: 4}); } await next(a, 3); await footButton(a, 'Complete').click(); await sleep(1500); await reload(a); fact('"Edit" of the figure', brief({tabs: [], ...(await edit(a, SUB, 'four.png', 'edit-four'))})); await leave(a, editWin(a), 'Cancel'); });
    };

    // =======================================================================================
    parts.edit = async () => {
        if (isOPS) return;
        const j = await journal(app, 'e'); const s = await submission(app, j, 'e1', {files: seedFile}); const x = await submission(app, j, 'e2', {files: [{file: 'notes.md', genre: W.supp}]});
        for (const k of ['mgr', 'au']) {
            const a = await as(j, k); const at = k === 'mgr' ? wf : own; const go = () => open(a, at(a, s.id, 'workflow_1'));
            await sect(`${k}: the window`, async () => { await go(); const w = await edit(a, SUB, 'article.pdf', `${k}-edit`); fact(`${k}: "Edit"`, {items: w.items, ...brief({tabs: [], ...w})}); await loc(a.page, '"Edit a file" › Save', editWin(a).getByRole('button', {name: 'Save', exact: true})); await loc(a.page, '"Edit a file" › Cancel', editWin(a).getByRole('link', {name: 'Cancel', exact: true})); await leave(a, editWin(a), 'Cancel'); });
            await sect(`${k}: ways out`, async () => {
                const o = {}; for (const [way, type, caret, answer] of [['Close', null], ['Cancel', null], ['Beside', null], ['Escape', null], ['Cancel', 'Typed', 'out'], ['Cancel', 'Typed', 'in'], ['Close', 'Typed', 'out', 'dismiss'], ['Close', 'Typed', 'out'], ['Close', 'Typed', 'in'], ['Beside', 'Typed', 'out', 'dismiss'], ['Beside', 'Typed', 'out'], ['Beside', 'Typed', 'in'], ['Escape', 'Typed', 'out'], ['Escape', 'Typed', 'in']]) {
                    await go(); await edit(a, SUB, 'article.pdf'); if (type) await typeName(a, editWin(a), type, {out: caret === 'out'}); const r = await leave(a, editWin(a), way, answer || 'accept'); if (r.open) { r.kept = await nameBox(editWin(a)).inputValue().catch(() => null); if (answer === 'dismiss' && way === 'Close') await snap(a.page, `${k}-stayed`); await leave(a, editWin(a), 'Cancel'); }
                    r.list = await list(a, SUB); r.reloadAsks = await reload(a); r.reloaded = await list(a, SUB); if (way !== 'Escape' && type && caret === 'out' && !answer) { await edit(a, SUB, 'article.pdf'); r.reopenedOn = await nameBox(editWin(a)).inputValue(); await leave(a, editWin(a), 'Cancel'); } o[`${way}${type ? `, typed, caret ${caret}` : ', nothing typed'}${answer ? ', answered "Cancel"' : ''}`] = r;
                }
                fact(`${k}: left`, o);
            });
            await sect(`${k}: reloaded with the window open`, async () => { const o = {}; for (const [t, c] of [[null, 'out'], ['Typed', 'out'], ['Typed', 'in']]) { await go(); await edit(a, SUB, 'article.pdf'); if (t) await typeName(a, editWin(a), t, {out: c === 'out'}); else await nameBox(editWin(a)).click(); o[t ? `typed, caret ${c}` : 'nothing typed'] = {asked: await reload(a), list: await list(a, SUB)}; } fact(`${k}: reload`, o); });
            await sect(`${k}: saved`, async () => {
                await go(); await edit(a, SUB, 'article.pdf'); await typeName(a, editWin(a), ''); const n0 = a.sent.length; const r = await save(a); await sleep(500); const w = await windowState(editWin(a)); await snap(a.page, `${k}-emptied`); fact(`${k}: "Save" on an empty name`, {...r, errors: w.errors, foot: w.buttons.filter((b) => /Save|Cancel/.test(b)), sent: a.sent.slice(n0)});
                await nameBox(editWin(a)).click(); await a.page.keyboard.type(`Named by ${k}`, {delay: 8}); await sleep(500); const w2 = await windowState(editWin(a)); fact(`${k}: typed again`, {errors: w2.errors, foot: w2.buttons.filter((b) => /Save|Cancel/.test(b))}); const n1 = a.sent.length; const y = await save(a); await sleep(250); const at0 = await list(a, SUB); await snap(a.page, `${k}-saved`); fact(`${k}: saved`, {...y, sent: a.sent.slice(n1), list: at0, notices: await a.page.evaluate(() => window.__u36n), 'next reload asks': await reload(a), reloaded: await list(a, SUB)});
                await edit(a, SUB, `Named by ${k}`); await typeName(a, editWin(a), 'article.pdf'); fact(`${k}: named back`, await save(a));
            });
            await sect(`${k}: another field changed`, async () => { await open(a, at(a, x.id, 'workflow_1')); const w = await edit(a, SUB, 'notes.md', `${k}-edit-supplementary`); fact(`${k}: "Edit" of a supplementary file`, brief({tabs: [], ...w})); const b = editWin(a).locator('textarea[name^="description"]').filter({visible: true}).first(); await b.click(); await a.page.keyboard.type('changed'); await a.page.keyboard.press('Tab'); await sleep(300); fact(`${k}: "Close" with "Description" changed`, await leave(a, editWin(a), 'Close')); });
            await closeActor(a);
        }
    };

    // =======================================================================================
    parts.langs = async () => {
        if (isOPS) return;
        const both = {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}; const j = await journal(app, 'l', {context: both, review: {showEnsuringLink: true}}); const a = await as(j, 'mgr');
        const en = await submission(app, j, 'l1', {files: seedFile, locale: 'en'}); const fr = await submission(app, j, 'l2', {files: seedFile, locale: 'fr_CA', title: {fr_CA: `Fichiers ${j.J}`}});
        const read = async (scope) => (await windowState(scope)).fields.map((x) => x.replace(/-[0-9a-f]{10,}/g, ''));
        for (const [k, s] of [['an English submission', en], ['a French submission', fr]]) {
            await sect(k, async () => {
                await open(a, wf(a, s.id, 'workflow_1')); await upload(a, SUB); await pick(a, W.supp); await attach(a, f('langs.pdf')); await next(a, 2); await a.page.evaluate(() => document.activeElement && document.activeElement.blur()); await sleep(500); await snap(a.page, `${s.key}-step2`); fact(`${k}: step 2, no box entered`, await read(wiz(a)));
                await nameBox(wiz(a)).click(); await sleep(700); await snap(a.page, `${s.key}-step2-name-entered`); fact(`${k}: the name box entered`, {fields: await read(wiz(a)), popover: await wiz(a).locator('.localization_popover').filter({visible: true}).evaluateAll((e) => e.map((x) => x.innerText + ' ' + [...x.querySelectorAll('input,textarea')].map((y) => `${y.name} placeholder "${y.placeholder}" class "${y.className}"`).join(';')))});
                await wiz(a).locator('[name^="description"]').filter({visible: true}).first().click(); await sleep(700); await snap(a.page, `${s.key}-step2-description-entered`); fact(`${k}: "Description" entered`, await read(wiz(a)));
                fact(`${k}: what lies over the fields below while it is entered`, await wiz(a).locator('input[type=text]').filter({visible: true}).evaluateAll((e) => e.map((x) => { const r = x.getBoundingClientRect(); const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return `${x.name}: ${t === x ? 'free' : `under ${(t && (t.name || t.className || t.tagName)) || 'nothing'}`}`; })));
                await wiz(a).locator('h1,h2').first().click().catch(() => a.page.keyboard.press('Shift+Tab')); await sleep(600); await wiz(a).locator('[name^="language"]').filter({visible: true}).first().click(); await sleep(700); fact(`${k}: "Language" entered`, await read(wiz(a)));
                const n0 = a.sent.length; await next(a, 3); fact(`${k}: "Continue", the other language empty`, {tabs: brief(await look(a)).tabs, sent: a.sent.slice(n0)}); await footButton(a, 'Complete').click(); await sleep(1500); fact(`${k}: list`, await list(a, SUB));
                await reload(a); const w = await edit(a, SUB, 'langs.pdf', `${s.key}-edit`); fact(`${k}: "Edit"`, w.fields); await nameBox(editWin(a)).click(); await sleep(600); await snap(a.page, `${s.key}-edit-name-entered`); await typeName(a, editWin(a), '', {out: false}); const other = editWin(a).locator(`input[name="name[${s === en ? 'fr_CA' : 'en'}]"]`); await other.click({timeout: 5000}).then(() => a.page.keyboard.type('Only the other language', {delay: 5})).catch((e) => fact(`${k}: other box`, flat(e.message, 160))); await sleep(400);
                fact(`${k}: only the other language's box filled, "Save"`, {...(await save(a)), window: await windowState(editWin(a)).then((y) => ({errors: y.errors, fields: y.fields})).catch(() => null)}); await snap(a.page, `${s.key}-edit-emptied`); if (await editWin(a).isVisible().catch(() => false)) await leave(a, editWin(a), 'Cancel'); await reload(a); fact(`${k}: list after it`, await list(a, SUB));
            });
        }
        await sect('the anonymizing link', async () => {
            const link = async () => { const s = await windowState(wiz(a)); return {title: s.title, link: s.buttons.filter((b) => /anonymi/i.test(b))}; }; const o = {};
            await open(a, wf(a, en.id, 'workflow_1')); await upload(a, SUB); o[SUB] = await link(); await wiz(a).getByRole('link', {name: /anonymized/}).click(); await sleep(1500); await idle(a.page); await snap(a.page, 'anonymizing'); fact('the link pressed', flat(await a.page.locator('[role=dialog]:visible').last().innerText(), 900)); fact('its window', await a.page.getByRole('dialog').filter({visible: true}).last().evaluate((d) => ({name: (d.querySelector('h1,h2') || {}).innerText, buttons: [...d.querySelectorAll('button')].map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim())})));
            const r = await submission(app, j, 'l3', {files: seedFile, decisions: [...toReview(app), 'requestRevisions'], reviewRounds: [{files: seedFile}]}); const c = await submission(app, j, 'l4', {files: seedFile, decisions: ['skipExternalReview']}); const p = await submission(app, j, 'l5', {files: seedFile, decisions: production});
            await open(a, wf(a, r.id)); await upload(a, REV); o[REV] = await link(); for (const [id, key, n] of [[r.id, null, 'Files for Review'], [c.id, 'workflow_4', 'Draft Files'], [c.id, 'workflow_4', 'Copyedited Files']]) { await open(a, wf(a, id, key)); await wrapper(a, n).getByRole('button', {name: 'Upload/Select Files', exact: true}).click(); const w = a.page.getByRole('dialog').filter({has: a.page.locator('input[name="allStages"]')}).last(); await w.waitFor({timeout: 30000}); await idle(a.page); await w.getByRole('link', {name: /Upload/}).first().click(); await step1In(a); o[n] = await link(); }
            await open(a, wf(a, p.id, 'workflow_5')); await upload(a, PROD); o[PROD] = await link(); await pick(a, W.main); await attach(a, f('page.html')); await next(a, 2); await wiz(a).locator('[id^="dependentFilesGridDiv"]').getByRole('link', {name: 'Upload File', exact: true}).click(); await sleep(1500); await step1In(a); o['Dependent Files'] = await link();
            if (isOMP) { const q = await submission(app, j, 'l6', {files: seedFile, decisions: ['sendInternalReview']}); await open(a, wf(a, q.id)); await upload(a, REV); o['Internal Review'] = await link(); }
            const b = await as(j, 'au'); await open(b, own(b, r.id)); await b.page.getByRole('button', {name: 'Upload revisions', exact: true}).click(); await step1In(b); const s = await windowState(wiz(b)); o['the Author\'s "Upload revisions"'] = {title: s.title, link: s.buttons.filter((x) => /anonymi/i.test(x))}; fact('link by window', o);
        });
    };

    // =======================================================================================
    parts.round = async () => {
        if (isOPS) return;
        const j = await journal(app, 'r'); const s = await submission(app, j, 'r1', {files: seedFile, team: ['se'], decisions: [...toReview(app), 'requestRevisions'], reviewRounds: [{files: seedFile}]});
        const b = await as(j, 'au'); const a = await as(j, 'mgr');
        await sect('the Author uploads', async () => {
            await open(b, own(b, s.id)); await snap(b.page, 'author-round'); await b.page.getByRole('button', {name: 'Upload revisions', exact: true}).click(); await step1In(b); fact('"Upload revisions"', brief(await look(b, 'author-step1'))); await pick(b, W.main); await attach(b, f('author-one.pdf')); await next(b, 2); const x = await look(b, 'author-step2'); fact('step 2', {...brief(x), panel: x.panel}); await next(b, 3); fact('step 3', brief(await look(b))); await footButton(b, 'Complete').click(); await sleep(1500); fact('the Author\'s list', await list(b, REV)); await snap(b.page, 'author-listed');
            await reload(b); await upload(b, REV); fact('the list\'s "Upload"', brief(await look(b, 'author-list-upload'))); await pick(b, W.supp); await attach(b, f('author-two.pdf')); await next(b, 2); fact('step 2, supplementary', brief(await look(b))); await next(b, 3); await footButton(b, 'Complete').click(); await sleep(1500); await reload(b); fact('the Author\'s list, two', await list(b, REV)); const w = await edit(b, REV, 'author-one.pdf', 'author-edit'); fact('the Author\'s "Edit"', {items: w.items, ...brief({tabs: [], ...w}), text: flat(await editWin(b).innerText(), 600)}); await leave(b, editWin(b), 'Cancel');
        });
        await sect('the editor', async () => {
            await open(a, wf(a, s.id)); await snap(a.page, 'editor-round'); fact('the editor\'s list', await list(a, REV)); fact('"Type" cells as drawn', await L.wrapper(a, REV).locator('tbody tr').evaluateAll((r) => r.map((x) => (x.querySelectorAll('td,th')[3] || {}).innerHTML))); await upload(a, REV); fact('the editor\'s "Upload"', brief(await look(a, 'editor-step1'))); await pick(a, W.main); await attach(a, f('editor-one.pdf')); await next(a, 2); fact('the editor\'s step 2', brief(await look(a, 'editor-step2'))); await next(a, 3); await footButton(a, 'Complete').click(); await sleep(1500); await reload(a); fact('the editor\'s list, three', await list(a, REV)); const w = await edit(a, REV, 'author-one.pdf', 'editor-edit'); fact('the editor\'s "Edit"', {items: w.items, ...brief({tabs: [], ...w}), text: flat(await editWin(a).innerText(), 600)}); await leave(a, editWin(a), 'Cancel');
            for (const [k, z, u] of [['the Author', b, own(b, s.id)], ['the manager', a, wf(a, s.id)]]) { await open(z, u); await upload(z, REV); const y = brief(await look(z)); fact(`files to revise, ${k}`, {revise: y.revise, component: y.component}); await leave(z, wiz(z), 'Cancel'); } const e = await as(j, 'se'); await open(e, wf(e, s.id)); await upload(e, REV); const y = brief(await look(e)); fact('files to revise, the Section Editor', {revise: y.revise, component: y.component});
        });
        await sect('the Author swaps by "Change File"', async () => { await open(b, own(b, s.id)); await b.page.getByRole('button', {name: 'Upload revisions', exact: true}).click(); await step1In(b); await pick(b, W.main); await attach(b, f('au-swap-first.pdf')); const n0 = b.sent.length; await attach(b, f('au-swap-second.pdf')); const sent = b.sent.slice(n0); await next(b, 2); await next(b, 3); await footButton(b, 'Complete').click(); await sleep(1500); const now = await list(b, REV); await reload(b); fact('the Author\'s swap', {sent, now, reloaded: await list(b, REV)}); await open(a, wf(a, s.id)); fact('the editor sees', await list(a, REV)); });
    };

    // =======================================================================================
    parts.roles = async () => {
        if (isOPS) return;
        const j = await journal(app, 'o'); const s = await submission(app, j, 'o1', {files: [...seedFile, {file: 'notes.md', genre: W.supp}], team: ['se', 'fc']}); const p = await submission(app, j, 'o2', {files: seedFile, decisions: production, team: ['le']}); const o = {};
        for (const k of ['admin', 'mgr', 'ed', 'pe', 'se', 'fc']) await sect(k, async () => {
            const a = await as(j, k); await open(a, wf(a, s.id, 'workflow_1')); await a.page.getByRole('button', {name: 'OK', exact: true}).filter({visible: true}).first().click({timeout: 1500}).catch(() => {}); await upload(a, SUB); const x = brief(await look(a, k)); o[k] = [x.title, x.revise, x.component].join(' / '); fact(`step 1, ${k}`, o[k]);
            if (['ed', 'se', 'fc'].includes(k)) { await pick(a, W.supp); await attach(a, f(`${k}-first.pdf`)); const n0 = a.sent.length; await attach(a, f(`${k}-second.pdf`)); const sent = a.sent.slice(n0); const w = await leave(a, wiz(a), 'Cancel'); const now = await list(a, SUB); await reload(a); fact(`swap and "Cancel", ${k}`, {sent, w, mine: (now || []).filter((y) => y.includes(`${k}-`)), reloaded: (await list(a, SUB) || []).filter((y) => y.includes(`${k}-`))}); await a.page.getByRole('button', {name: 'OK', exact: true}).filter({visible: true}).first().click({timeout: 1500}).catch(() => {}); await menu(a, SUB, `${k}-first.pdf`, 'Delete').catch(() => {}); await a.page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).click({timeout: 5000}).catch(() => {}); await sleep(1500); }
            await closeActor(a);
        });
        await sect('production', async () => { for (const k of ['mgr', 'le']) { const a = await as(j, k); await open(a, wf(a, p.id, 'workflow_5')); await upload(a, PROD); const x = brief(await look(a, `production-${k}`)); fact(`step 1 on Production, ${k}`, [x.title, x.revise, x.component].join(' / ')); await closeActor(a); } });
    };

    // =======================================================================================
    const walk = async (a, scope, times, key = 'Tab') => { const o = []; for (let i = 0; i < times; i++) { await a.page.keyboard.press(key); await sleep(60); o.push(await a.page.evaluate(() => { const e = document.activeElement; return `${e.tagName.toLowerCase()} "${(e.innerText || e.getAttribute('aria-label') || e.name || '').replace(/\s+/g, ' ').trim().slice(0, 40)}"`; })); } return o; };
    /** Step 1 open and nothing chosen: the hidden box, then the Tab walk with a component chosen. */
    const keyboard = async (a, label) => {
        const box = wiz(a); await snap(a.page, `${label}-hidden-box`); fact(`${label}: read aloud before a component`, flat(await box.ariaSnapshot(), 1500)); fact(`${label}: tabindex`, await box.locator('.pkp_uploader_button, input[type="file"]').evaluateAll((e) => e.map((x) => `${x.tagName} "${(x.innerText || '').trim()}" tabindex=${x.getAttribute('tabindex')}`)));
        await pick(a, W.main); await box.locator('select[id^="genreId"]').focus(); fact(`${label}: Tab from the component list`, await walk(a, box, 8)); await box.locator('select[id^="genreId"]').focus(); fact(`${label}: Shift+Tab from it`, await walk(a, box, 6, 'Shift+Tab')); await box.getByRole('link', {name: 'Cancel', exact: true}).focus(); fact(`${label}: Shift+Tab from "Cancel"`, await walk(a, box, 3, 'Shift+Tab')); fact(`${label}: read aloud with a component`, flat(await box.ariaSnapshot(), 1500));
    };
    const unseenPress = async (a, label, count) => {
        const before = await count(); const n0 = a.sent.length; const ch = a.page.waitForEvent('filechooser', {timeout: 6000}).catch(() => null); await wiz(a).locator('.pkp_uploader_button').first().evaluate((e) => e.click()); const c = await ch; fact(`${label}: the hidden "Upload File" pressed`, c ? 'the file picker opens' : 'no file picker'); if (!c) return;
        const t0 = Date.now(); await c.setFiles(f('unseen.pdf')); const seen = []; let last = null; while (Date.now() - t0 < 9000) { const t = await a.page.evaluate(() => { const v = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'; return [...document.querySelectorAll('.app__notifications .pkpNotification, .ui-pnotify, .notifyFormError, .pkp_uploader_details .error, .pkpUploaderError, .pkpUploaderFilename')].filter((e) => v(e) && e.innerText.trim()).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).join(' || '); }); if (t !== last) { seen.push(`${Math.round((Date.now() - t0) / 100) / 10} s: ${t}`); last = t; if (t) await snap(a.page, `${label}-unseen-refused`); } await sleep(100); }
        const w = await windowState(wiz(a)); fact(`${label}: what follows`, {said: seen, sent: a.sent.slice(n0), window: brief(w)}); fact(`${label}: left`, await leave(a, wiz(a), 'Close')); fact(`${label}: before and after`, {before, after: await count()});
    };
    parts.keys = async () => {
        const j = await journal(app, 'k'); const a = await as(j, 'mgr');
        if (isOPS) { const s = await submission(app, j, 'k1', {galleys: [{label: 'PDF', locale: 'en', file: 'preprint.pdf'}]}); await sect('galley', async () => { await openGalleys(a, s.id); await newGalley(a, 'KEYS'); await keyboard(a, 'new galley'); }); await sect('galley, unseen', async () => { await openGalleys(a, s.id); await newGalley(a, 'KEYS2'); await unseenPress(a, 'new galley', () => stored(app, s.id)); }); return; }
        const s = await submission(app, j, 'k1', {files: seedFile}); const p = await submission(app, j, 'k2', {decisions: production}); const r = await submission(app, j, 'k3', {files: seedFile, decisions: [...toReview(app), 'requestRevisions'], reviewRounds: [{files: seedFile}]});
        await sect('Submission Files', async () => { await open(a, wf(a, s.id, 'workflow_1')); await upload(a, SUB); await keyboard(a, 'submission'); });
        await sect('unseen', async () => { await open(a, wf(a, s.id, 'workflow_1')); await upload(a, SUB); await unseenPress(a, 'submission', () => stored(app, s.id)); await reload(a); fact('submission: list', await list(a, SUB)); });
        await sect('Production Ready Files', async () => { await open(a, wf(a, p.id, 'workflow_5')); await upload(a, PROD); await keyboard(a, 'production'); });
        await sect('the Author', async () => { const b = await as(j, 'au'); await open(b, own(b, r.id)); await b.page.getByRole('button', {name: 'Upload revisions', exact: true}).click(); await step1In(b); await keyboard(b, 'revisions'); });
    };

    // =======================================================================================
    const deps = (a, scope) => scope.locator('[id^="dependentFilesGridDiv"]').first();
    const grid = async (a, scope) => { const g = deps(a, scope); await g.locator('tbody').first().waitFor({state: 'attached', timeout: 15000}).catch(() => {}); await idle(a.page); await sleep(500); if (!(await g.count())) return null; const o = {text: flat(await g.innerText(), 500), top: await g.locator('.header a').filter({visible: true}).allInnerTexts()}; const arrows = g.locator('a.show_extras').filter({visible: true}); if (await arrows.count()) { await arrows.first().click(); await sleep(700); o.row = (await g.locator('tr.row_controls a').filter({visible: true}).allInnerTexts()).map((x) => x.trim()); } return o; };
    /** From an open window with a "Dependent Files" list: "Upload File", `component`, `file`, to the end or left. */
    const addDependent = async (a, scope, component, file, label) => { await deps(a, scope).getByRole('link', {name: 'Upload File', exact: true}).click(); await sleep(1500); await step1In(a); const o = {step1: brief(await look(a, `${label}-dependent-step1`))}; await pick(a, component); await attach(a, file); await next(a, 2); o.step2 = brief(await look(a, `${label}-dependent-step2`)); await next(a, 3); o.step3 = brief(await look(a, `${label}-dependent-step3`)); await footButton(a, 'Complete').click(); await sleep(2000); await idle(a.page); return o; };
    parts.depend = async () => {
        if (isOPS) return;
        const j = await journal(app, 'd'); const p = await submission(app, j, 'd1', {files: seedFile, decisions: production}); const s = await submission(app, j, 'd2', {files: seedFile}); const a = await as(j, 'mgr');
        await sect('HTML', async () => {
            await open(a, wf(a, p.id, 'workflow_5')); await upload(a, PROD); await pick(a, W.main); await attach(a, f('page.html')); await next(a, 2); await sleep(1000); fact('HTML step 2', brief(await look(a, 'html-step2'))); fact('its list', await grid(a, wiz(a)));
            fact('dependent file', await addDependent(a, wiz(a), 'Image', f('plot.png'), 'html')); fact('the main wizard after it', {...brief(await look(a, 'html-after-dependent'))}); fact('its list now', await grid(a, wiz(a))); await next(a, 3); await footButton(a, 'Complete').click(); await sleep(1500); fact(PROD, await list(a, PROD)); await reload(a); fact(`${PROD}, reloaded`, await list(a, PROD));
            await upload(a, PROD); const m = brief(await look(a)); fact('main list after it', {revise: m.revise, component: m.component}); await leave(a, wiz(a), 'Cancel');
        });
        await sect('"Edit" of the HTML', async () => { await open(a, wf(a, p.id, 'workflow_5')); const w = await edit(a, PROD, 'page.html', 'html-edit'); fact('"Edit" of the HTML', brief({tabs: [], ...w})); fact('list in "Edit"', await grid(a, editWin(a))); await addDependent(a, editWin(a), 'HTML Stylesheet', f('style.css', app.name === 'ops' ? 'not-an-image.txt' : 'notes.md'), 'edit'); fact('list in "Edit", two', (await grid(a, editWin(a)) || {}).text); fact('left with nothing typed', await leave(a, editWin(a), 'Close')); await reload(a); fact('stored', await stored(app, p.id)); });
        await sect('a dependent file\'s own "Edit"', async () => { await edit(a, PROD, 'page.html'); const g = deps(a, editWin(a)); await g.locator('tr.gridRow').filter({hasText: 'plot.png'}).locator('a.show_extras').click(); await sleep(600); await g.locator('tr.row_controls a').filter({visible: true, hasText: 'Edit'}).first().click(); await sleep(1500); await idle(a.page); await snap(a.page, 'dependent-edit'); fact('the image\'s "Edit"', brief({tabs: [], ...(await windowState(editWin(a)))})); await leave(a, editWin(a), 'Cancel'); });
        await sect('XML and PDF', async () => { for (const n of ['data.xml', 'plain.pdf']) { await open(a, wf(a, p.id, 'workflow_5')); await upload(a, PROD); await pick(a, W.main); await attach(a, f(n)); await next(a, 2); await sleep(1000); fact(`${n} step 2`, {dependent: (await look(a, n.replace('.', '-'))).dependent}); await next(a, 3); await footButton(a, 'Complete').click(); await sleep(1500); await reload(a); const w = await edit(a, PROD, n); await sleep(800); fact(`${n} "Edit"`, (await windowState(editWin(a))).dependent); await leave(a, editWin(a), 'Cancel'); } });
        await sect('on "Submission Files", left by "Cancel"', async () => { await open(a, wf(a, s.id, 'workflow_1')); await upload(a, SUB); await pick(a, W.main); await attach(a, f('page.html')); await next(a, 2); await sleep(800); await addDependent(a, wiz(a), 'Image', f('plot.png'), 'sub'); fact('stored', await stored(app, s.id)); fact('"Cancel" on the main file', await leave(a, wiz(a), 'Cancel')); fact(SUB, await list(a, SUB)); fact('stored after "Cancel"', await stored(app, s.id)); });
        await sect('the HTML deleted', async () => { await open(a, wf(a, p.id, 'workflow_5')); await menu(a, PROD, 'page.html', 'Delete'); await snap(a.page, 'delete'); fact('"Delete" asks', flat(await a.page.getByRole('dialog').filter({hasText: 'Are you sure'}).last().innerText(), 300)); await a.page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2000); fact(`${PROD} after "Delete"`, await list(a, PROD)); fact('stored after "Delete"', await stored(app, p.id)); await upload(a, PROD); await pick(a, W.main); await attach(a, f('page.html')); await next(a, 2); await sleep(1000); fact('uploaded again', (await grid(a, wiz(a)) || {}).text); });
    };

    // =======================================================================================
    const galleys = (a) => a.page.locator('[data-cy="galley-manager"]').first();
    async function openGalleys(a, id) { await open(a, wf(a, id)); const {WorkflowPage} = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/pages/WorkflowPage.js')); const w = new WorkflowPage(a.page, a.ctx, isOPS ? {labels: {publicationGroup: 'Preprint', publicationHeading: 'Preprint'}} : {}); await (await w.revealPublicationEntry('Galleys')).click(); await galleys(a).locator('table').first().waitFor({timeout: 30000}); await idle(a.page); await sleep(500); return w; }
    const galleyRows = async (a) => { await idle(a.page); await sleep(500); return (await galleys(a).locator('tbody tr').allInnerTexts()).map((x) => flat(x, 120)); };
    async function newGalley(a, label) { await galleys(a).getByRole('button', {name: /Add galley/i}).or(a.page.getByRole('button', {name: /Add galley/i})).first().click(); const g = a.page.getByRole('dialog').filter({has: a.page.locator('input[name="label"]')}).last(); await g.locator('input[name="label"]').waitFor({timeout: 20000}); await idle(a.page); await g.locator('input[name="label"]').fill(label); await g.getByRole('button', {name: /^(Save|OK)$/}).last().click(); await step1In(a); }
    const galleyMenu = async (a, label, item) => { const r = galleys(a).locator('tbody tr').filter({hasText: label}).first(); await r.locator('button').last().click(); await sleep(300); const items = (await a.page.getByRole('menuitem').filter({visible: true}).allInnerTexts()).map((x) => flat(x)); if (item) { await a.page.getByRole('menuitem', {name: item, exact: true}).click(); await sleep(1000); await idle(a.page); } return items; };
    parts.galley = async () => {
        if (isOMP) return;
        const j = await journal(app, 'g', isOJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {}); const s = await submission(app, j, 'g1', {...(isOJS ? {decisions: production} : {}), galleys: [{label: 'PDF', locale: 'en', file: isOJS ? 'article.pdf' : 'preprint.pdf'}]}); const a = await as(j, 'mgr'); let w;
        await sect('"Change File"', async () => {
            await openGalleys(a, s.id); await snap(a.page, 'page'); fact('menu', await galleyMenu(a, 'PDF', 'Change File')); await step1In(a); fact('step 1', brief(await look(a, 'change-step1')));
            const o = {}; for (const [n, way] of [[1, 'Close'], [2, 'Close'], [1, 'Cancel']]) { await openGalleys(a, s.id); await galleyMenu(a, 'PDF', 'Change File'); await step1In(a); await attach(a, f(`change-${n}-${way}.pdf`)); if (n === 2) { await next(a, 2); await typeName(a, wiz(a), 'typed for a galley'); } o[`step ${n}, ${way}`] = {...(await leave(a, wiz(a), way)), reload: await reload(a), stored: await stored(app, s.id)}; } fact('"Change File" left', o);
        });
        await sect('a new galley, HTML', async () => {
            await openGalleys(a, s.id); await newGalley(a, 'HTML'); fact('new galley, step 1', brief(await look(a, 'new-step1'))); await pick(a, W.main); await attach(a, f('page.html')); await next(a, 2); await sleep(1000); fact('step 2', brief(await look(a, 'new-step2'))); fact('dependent file', await addDependent(a, wiz(a), 'Image', f('plot.png'), 'galley')); await next(a, 3); fact('step 3', brief(await look(a, 'new-step3'))); await footButton(a, 'Complete').click(); await sleep(2000); fact('galleys', await galleyRows(a)); await reload(a); fact('stored', await stored(app, s.id));
        });
        const gwin = () => a.page.getByRole('dialog').filter({has: a.page.locator('input[name="label"]')}).last(); const readEdit = async (label) => { await openGalleys(a, s.id); const items = await galleyMenu(a, 'HTML', 'Edit'); await gwin().waitFor({timeout: 20000}); await deps(a, gwin()).waitFor({timeout: 15000}).catch(() => {}); await sleep(1200); const g = await grid(a, gwin()); await snap(a.page, label); return {items, title: flat(await gwin().locator('h1,h2').first().innerText().catch(() => null)), list: g, buttons: (await gwin().getByRole('button').allInnerTexts()).map((x) => x.trim()).filter(Boolean)}; };
        await sect('its "Edit"', async () => { fact('"Edit" of the HTML galley', await readEdit('edit-unpublished')); });
        await sect('a new galley left', async () => { const o = {}; for (const [n, way] of [[1, 'Close'], [1, 'Cancel'], [2, 'Close']]) { await openGalleys(a, s.id); await newGalley(a, `L${n}${way[1]}`); await pick(a, W.main); await attach(a, f(`new-${n}-${way}.pdf`)); if (n === 2) await next(a, 2); const l = await leave(a, wiz(a), way); const rows = await galleyRows(a); const asks = await reload(a); o[`step ${n}, ${way}`] = {...l, rows, asks}; } fact('new galley left', o); await openGalleys(a, s.id); fact('galleys, reopened', await galleyRows(a)); fact('stored then', await stored(app, s.id)); });
        await sect('published', async () => {
            w = await openGalleys(a, s.id); if (isOPS) { const {postPreprint} = require(path.join(REPO, 'lines/stable-3_5_0/apps/ops/playwright/pages/PublicationPages.js')); await w.selectPage('Title & Abstract'); await postPreprint(a.page); } else { const {PublishScreen} = require(path.join(REPO, 'lines/stable-3_5_0/apps/ojs/playwright/pages/PublishSchedulePages.js')); const x = new PublishScreen(a.page, a.ctx); await x.pressPublishForIssue(); const opts = await x.issueOptions(); await x.pickIssue(opts.find((y) => /Vol/.test(y))); await x.saveIssueWindow(); await x.publishWindow().waitFor({timeout: 30000}); await sleep(800); await x.confirmationBody().getByRole('button', {name: /^(Publish|Schedule For Publication)$/}).click(); await sleep(3000); }
            await snap(a.page, 'published'); fact('"Edit" once published', await readEdit('edit-published')); const g = deps(a, gwin()); const more = g.locator('tr.row_controls a').filter({visible: true}).first(); if (await more.count()) { await more.click(); await sleep(1500); await idle(a.page); await snap(a.page, 'published-more-information'); fact('its "More Information"', flat(await a.page.locator('[role=dialog]:visible').last().innerText(), 300)); }
        });
    };

    // =======================================================================================
    parts.gswap = async () => {
        if (isOMP) return;
        const j = await journal(app, 'x', isOJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {}); const a = await as(j, 'mgr');
        const fresh = (k) => submission(app, j, k, {...(isOJS ? {decisions: production} : {}), galleys: [{label: 'PDF', locale: 'en', file: isOJS ? 'article.pdf' : 'preprint.pdf'}]});
        await sect('a new galley swapped by "Change File"', async () => {
            const s = await fresh('x1'); await openGalleys(a, s.id); await newGalley(a, 'SWAP'); await pick(a, W.main); await attach(a, f('galley-first.pdf')); const n0 = a.sent.length; await attach(a, f('galley-second.pdf')); await snap(a.page, 'swapped'); const sent = a.sent.slice(n0); await next(a, 2); fact('step 2', brief(await look(a))); await next(a, 3); await footButton(a, 'Complete').click(); await sleep(2000); const now = await galleyRows(a); await reload(a); await openGalleys(a, s.id); await snap(a.page, 'swapped-listed'); const g = galleys(a);
            fact('after "Complete"', {sent, now, reloaded: await galleyRows(a), links: await g.locator('tbody a').evaluateAll((e) => e.map((x) => `${x.innerText.trim()} ${x.getAttribute('title') || ''}`.trim())), stored: await stored(app, s.id), notices: await a.page.evaluate(() => window.__u36n || [])});
        });
        await sect('a new galley, "Cancel"', async () => {
            const s = await fresh('x2'); const o = {};
            for (const n of [1, 2, 3]) { await openGalleys(a, s.id); await newGalley(a, `C${n}`); await pick(a, W.main); await attach(a, f(`galley-cancel-${n}.pdf`)); if (n > 1) await next(a, 2); if (n > 2) await next(a, 3); const n0 = a.sent.length; const l = await leave(a, wiz(a), 'Cancel'); await sleep(3000); const open = await wiz(a).isVisible().catch(() => false); await snap(a.page, `cancel-${n}`); o[`step ${n}`] = {...l, openAfter3s: open, sent: a.sent.slice(n0), rows: await galleyRows(a), stored: await stored(app, s.id)}; await reload(a); }
            await openGalleys(a, s.id); fact('"Cancel" by step', o); fact('galleys then', await galleyRows(a));
        });
        await sect('a new galley, "Cancel" pressed again, "Close" after it', async () => {
            const s = await fresh('x3'); const o = {}; const once = async (label, way) => { const n0 = a.sent.length; const l = await leave(a, wiz(a), way); await sleep(2500); await snap(a.page, label); return {...l, open: await wiz(a).isVisible().catch(() => false), sent: a.sent.slice(n0)}; };
            for (const [k, swap] of [['plain', false], ['swapped', true]]) {
                await openGalleys(a, s.id); await newGalley(a, `A ${k}`); await pick(a, W.main); await attach(a, f(`again-${k}.pdf`)); if (swap) await attach(a, f(`again-${k}-two.pdf`));
                const r = {first: await once(`again-${k}-1`, 'Cancel')}; if (r.first.open) r.second = await once(`again-${k}-2`, 'Cancel'); if (r.second && r.second.open) r.close = await once(`again-${k}-close`, 'Close');
                r.reloadAsks = await reload(a); await openGalleys(a, s.id); r.rows = await galleyRows(a); r.links = await galleys(a).locator('tbody a').allInnerTexts(); r.stored = await stored(app, s.id); await snap(a.page, `again-${k}-listed`); o[k] = r;
            }
            fact('pressed again', o);
        });
    };

    // =======================================================================================
    parts.spaces = async () => {
        if (isOPS) return;
        const j = await journal(app, 'n'); const s = await submission(app, j, 'n1', {files: seedFile}); const a = await as(j, 'mgr');
        const said = () => a.page.evaluate(() => { const v = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'; return [...document.querySelectorAll('.app__notifications .pkpNotification, .ui-pnotify, .pkp_notification, .notifyFormError, label.error, .pkp_form_error')].filter((e) => v(e) && e.innerText.trim()).map((e) => e.innerText.replace(/\s+/g, ' ').trim()); }).catch(() => ['(page loading)']);
        const watchFor = async (ms) => { const o = []; let last = '[]'; const t0 = Date.now(); while (Date.now() - t0 < ms) { const x = JSON.stringify(await said()); if (x !== last) { o.push(`${Math.round((Date.now() - t0) / 100) / 10} s: ${x}`); last = x; } await sleep(100); } return o; };
        const spaces = async (scope) => { await nameBox(scope).click(); await a.page.keyboard.press('Control+a'); await a.page.keyboard.type('   ', {delay: 40}); await a.page.keyboard.press('Tab'); await sleep(400); };
        await sect('"Edit a file"', async () => {
            await open(a, wf(a, s.id, 'workflow_1')); await edit(a, SUB, 'article.pdf', 'edit'); await spaces(editWin(a)); await editWin(a).getByRole('button', {name: 'Save', exact: true}).click(); const after = await watchFor(20000); await snap(a.page, 'edit-saved'); const x = await windowState(editWin(a)); const l = await leave(a, editWin(a), 'Cancel'); const left = await watchFor(6000); await snap(a.page, 'edit-left'); const now = await list(a, SUB); await a.page.reload(); const reloaded = await watchFor(8000); fact('in the window for 20 s', {after, fields: x.fields, errors: x.errors}); fact('after "Cancel"', {l, left, now}); fact('after a reload', reloaded);
        });
        await sect('step 2', async () => { await open(a, wf(a, s.id, 'workflow_1')); await upload(a, SUB); await pick(a, W.main); await attach(a, f('spaces.pdf')); await next(a, 2); await spaces(wiz(a)); await footButton(a, 'Continue').click(); const after = await watchFor(12000); await snap(a.page, 'step2-continued'); fact('step 2 after "Continue"', {after, ...brief(await look(a))}); fact('left', await leave(a, wiz(a), 'Cancel')); });
    };

    // =======================================================================================
    parts.reviewer = async () => {
        if (isOPS) return;
        const j = await journal(app, 'v'); const s = await submission(app, j, 'v1', {files: seedFile, team: ['se'], decisions: toReview(app), reviewRounds: [{files: seedFile, reviewers: [{username: j.u.rv, status: 'accepted'}]}]}); const v = await as(j, 'rv');
        await sect('step 1', async () => { await L.toStep3(v, s.id); fact('step 1', await L.openUpload(v, 'step1')); const x = await windowState(wiz(v)); fact('step 1, as data', brief(x)); fact('read aloud', flat(await wiz(v).ariaSnapshot(), 900)); });
        await sect('left at step 1', async () => { for (const way of ['Close', 'Cancel']) { await L.reload3(v, s.id); await L.openUpload(v); await L.attach(v, f(`rv-${way}.pdf`)); const r = await leave(v, wiz(v), way); await snap(v.page, `left-${way}`); const now = (await L.listed(v)).rows; await L.reload3(v, s.id); fact(`"${way}" on step 1`, {...r, now, reloaded: (await L.listed(v)).rows}); } });
        await sect('left at step 2, a name typed', async () => { await L.reload3(v, s.id); await L.openUpload(v); await L.attach(v, f('rv-two.pdf')); await next(v, 2); await typeName(v, wiz(v), 'typed by the reviewer'); const r = await leave(v, wiz(v), 'Close'); const now = (await L.listed(v)).rows; const asks = await reload(v); await L.reload3(v, s.id); fact('"Close" on step 2', {...r, now, asks, reloaded: (await L.listed(v)).rows}); });
        await sect('swap', async () => { await L.reload3(v, s.id); await L.openUpload(v); await L.attach(v, f('rv-first.pdf')); const n0 = v.sent.length; await L.attach(v, f('rv-second.pdf')); const sent = v.sent.slice(n0); await next(v, 2); fact('step 2', brief(await look(v, 'step2'))); await next(v, 3); fact('step 3', brief(await look(v, 'step3'))); await footButton(v, 'Complete').click(); await sleep(2000); fact('swap, "Complete"', {sent, now: (await L.listed(v)).rows}); await L.reload3(v, s.id); fact('swap, reloaded', (await L.listed(v)).rows); fact('stored', await stored(app, s.id)); });
        await sect('the editor\'s window', async () => { const e = await as(j, 'se'); await L.openRound(e, s); await e.page.keyboard.press('Home'); const w = await L.readWindow(e, 'Rhea', 'editor-window'); fact('the editor\'s window', {title: w.title, files: w.files, text: flat(w.text, 900)}); });
    };

    // =======================================================================================
    parts.titles = async () => {
        const j = await journal(app, 't'); const a = await as(j, 'mgr'); const o = {};
        const discussion = async (id, key) => { await open(a, wf(a, id, key)); await a.page.getByRole('link', {name: 'Add discussion', exact: true}).first().click(); const g = a.page.locator('[id*="queryNoteFiles"], [id^="queryNoteFilesGrid"], .pkp_controllers_grid').filter({hasText: 'Attached Files'}).last(); await g.waitFor({timeout: 30000}); await idle(a.page); await sleep(800); await g.getByRole('link', {name: 'Upload File', exact: true}).click(); await step1In(a); const x = brief(await look(a, 'discussion')); return {title: x.title, revise: x.revise, component: x.component, box: x.box}; };
        if (isOPS) { const s = await submission(app, j, 't1', {}); await sect('discussion', async () => { fact('discussion', await discussion(s.id, 'workflow_5')); }); return; }
        const c = await submission(app, j, 't1', {files: seedFile, decisions: ['skipExternalReview']}); const r = await submission(app, j, 't2', {files: seedFile, decisions: toReview(app), reviewRounds: [{files: seedFile}]});
        await sect('select windows', async () => { for (const [id, key, n] of [[r.id, null, 'Files for Review'], [c.id, 'workflow_4', 'Draft Files'], [c.id, 'workflow_4', 'Copyedited Files']]) { await open(a, wf(a, id, key)); await wrapper(a, n).getByRole('button', {name: 'Upload/Select Files', exact: true}).click(); const w = a.page.getByRole('dialog').filter({has: a.page.locator('input[name="allStages"]')}).last(); await w.waitFor({timeout: 30000}); await idle(a.page); const link = w.getByRole('link', {name: /Upload/}).first(); const t = flat(await link.innerText()); await link.click(); await step1In(a); const x = brief(await look(a, n.replace(/\W+/g, '-'))); o[n] = {link: t, title: x.title, revise: x.revise}; if (n === 'Files for Review') { await pick(a, W.main); await attach(a, f('window.pdf')); o[`${n}, "Close" at step 1`] = await leave(a, wiz(a), 'Close'); } } fact('titles', o); });
        await sect('discussion', async () => { fact('discussion', await discussion(c.id, 'workflow_4')); });
    };

    // =======================================================================================
    parts.order = async () => {
        const j = await journal(app, 'c'); const a = await as(j, 'mgr'); const s = await submission(app, j, 'c1', isOPS ? {galleys: [{label: 'PDF', locale: 'en', file: 'preprint.pdf'}]} : {files: seedFile});
        const readList = async () => { if (isOPS) { await openGalleys(a, s.id); await newGalley(a, `O${Date.now() % 1000}`); } else { await open(a, wf(a, s.id, 'workflow_1')); await upload(a, SUB); } return (await look(a, 'component-list')).component.options; };
        const tab = async () => { await a.page.goto(app.url(`/index.php/${j.J}/management/settings/workflow#submission/components`)); await idle(a.page); await a.page.getByRole('tab', {name: 'Components', exact: true}).click(); const g = a.page.locator('[id^="component-grid-settings-genre"]').first(); await g.waitFor({timeout: 30000}); await idle(a.page); await sleep(800); return g; };
        const names = (g) => g.locator('tr.gridRow').evaluateAll((r) => r.map((x) => (x.querySelector('.label') || x).innerText.replace(/\s+/g, ' ').trim()));
        await sect('as installed', async () => { fact('the wizard\'s list', await readList()); fact('the tab', await names(await tab())); });
        await sect('reordered', async () => {
            const g = await tab(); await g.getByRole('link', {name: 'Order', exact: true}).click(); await sleep(800); await snap(a.page, 'order-mode'); const rows = g.locator('tr.gridRow'); const from = rows.filter({hasText: /Other/}).last(); await from.scrollIntoViewIfNeeded(); const b = await from.boundingBox(); const to = await rows.first().boundingBox(); await a.page.mouse.move(b.x + 12, b.y + b.height / 2); await a.page.mouse.down(); const end = to.y + 4; for (let i = 1; i <= 40; i++) { await a.page.mouse.move(b.x + 12, b.y + b.height / 2 + ((end - b.y - b.height / 2) * i) / 40); await sleep(25); } await sleep(300); await a.page.mouse.up(); await sleep(600);
            await g.getByRole('link', {name: 'Done', exact: true}).or(g.getByRole('button', {name: 'Done', exact: true})).first().click(); await sleep(1500); await idle(a.page); fact('the tab after "Done"', await names(await tab())); fact('the wizard\'s list after it', await readList());
        });
    };

    for (const p of ALL.filter((x) => WANTED.includes(x))) await part(p, parts[p]);
    void note;
});
