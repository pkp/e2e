// U36 "Submission files" on stable-3_5_0: claim check chunk K3, a file revised and a revision cancelled, on the lists and
// on a galley; what each leaves in "History" and the Activity Log; the emails, the round's text and the tasks.
// Spec: lines/stable-3_5_0/docs/specs/U36-submission-files.md, Rules 8, 9 with 9a to 9c, Side effects; register A1, A5,
// A16, A22, A24, retired A23; notes v8, v9, v10, v11, v17.
//
// Every part seeds a scratch journal, press or preprint server of its own and changes nothing else, so parts run alone and
// in any order; no state file, no other script. Helpers: ./lib.js, on ../K2/lib.js and ../../U28-stable-3_5_0/{K2,K3,K4}/lib.js.
//   history   a file uploaded, renamed, revised twice, noted on, deleted: "History", the Activity Log, every "Download"  (ojs, omp)
//   cancel    a revision cancelled at steps 1, 2, 3 by its uploader and by an editor, nobody having renamed the file     (ojs, omp)
//   renamed   the same after a rename: by the uploader, the editor, a second manager; on step 2; a closed revision       (ojs, omp)
//   levels    each account that is offered the wizard cancels on the Author's file, as uploaded and renamed              (ojs, omp)
//   lists     the same on the other lists, and in the "Upload/Select Files" windows                                      (ojs, omp)
//   langs     English and French: the editor cancels on files uploaded through the wizard and in the seed                (ojs, omp)
//   galley    "Change File": step 1, "Cancel" at each step, "Close", by the uploader and by others, one language and two (ojs, ops)
//   gleft     "Cancel" on a galley's change that a manager left with "Close"; a French submission's Activity Log               (ojs, ops)
//   glog      a galley's file replaced twice: the Activity Log and its "Download" links                                  (ojs, ops)
//   format    the control: a publication format's "Change File"                                                          (omp)
//   swap      a second pick, then "Cancel": a list and a galley                                                          (all)
//   two       one file revised in two windows, by one person and by two, both orders                                     (all)
//   round     the Author's new file and new version on a round: the email, the round's text, the task, step by step      (ojs, omp)
//   others    an editor's upload, "Edit" and new version on a round whose Author has the task                            (ojs, omp)
//   quiet     every other act, then everybody's emails and tasks                                                         (all)
//   deleted   a file with a dependent file and a copy deleted; the notice; the log                                       (ojs, omp)
// Run (twice, s1 then s2; PART=a,b for some of them; default all):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U36-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=history,cancel \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U36-stable-3_5_0/K3/k3.js
// Outputs: .reports/U36-stable-3_5_0/ccK3/<part>-facts-<run>-<app>.json, the snapshots <part>-<screen>-<run>-<app>.json and
// .png. A file the script uploads carries its own mark, and "holds" says whose bytes a download brought ("the seeded file"
// for the fixture). No assertions: the script records, the reader judges.
const {forEachApp} = require('../../../probe');
const L = require('./lib');
const {fact, sect, part, snap, actor, sleep, flat, words, toReview, submission, wf, own, open, list, wrapper, upload, wiz, step1In, brief, look, attach, next, typeName, leave, reload, menu, edit, editWin, watch, loc, pick, pickRevise,
    SUB, REV, PROD, FFR, DRAFT, COPY, journal, doc, fetched, pressName, history, activity, kept, walk, complete, put, rename, cancel, tab, galleys, openGalleys, galleyRow, changeFile, newGalley, serves, roundSays, tasks, mails, requestRevisions, shut} = L;

const ALL = ['history', 'cancel', 'renamed', 'levels', 'lists', 'langs', 'galley', 'gleft', 'glog', 'format', 'swap', 'two', 'round', 'others', 'quiet', 'deleted'];
const WANTED = process.env.PART ? process.env.PART.split(',') : ALL;
const BOTH = {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']};

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const W = words(app); const parts = {}; const d = (n, m) => doc(app, n, m); const seedFile = [{file: 'article.pdf'}]; const production = ['skipExternalReview', 'sendToProduction'];
    const seedGalley = {...(isOJS ? {decisions: production} : {}), galleys: [{label: 'PDF', locale: 'en', file: isOJS ? 'article.pdf' : 'preprint.pdf'}]};
    const people = (j) => { const open_ = {}; return async (k) => (open_[k] = open_[k] || await watch(await actor(app, j.u[k] || k, j.J))); };
    const sub = (a, id) => wf(a, id, 'workflow_1');

    // ======================================================================================= history
    parts.history = async () => {
        if (isOPS) return;
        const j = await journal(app, 'h'); const a = await people(j)('mgr'); const s = await submission(app, j, 'h1', {files: seedFile}); const url = sub(a, s.id);
        const read = async (label, file, downloads) => fact(label, {list: (await open(a, url), await list(a, SUB)), history: await history(a, url, SUB, file, {downloads, label: `history-${label.replace(/\W+/g, '-')}`}), log: await activity(a, url, {label: `log-${label.replace(/\W+/g, '-')}`})});
        await sect('uploaded', async () => { await put(a, url, SUB, d('first.pdf'), {component: W.supp}); await read('1 uploaded', 'first.pdf', true); });
        await sect('renamed', async () => { fact('"Save"', await rename(a, url, SUB, 'first.pdf', 'Second name')); await read('2 renamed', 'Second name', true); });
        await sect('revised', async () => { await open(a, url); await upload(a, SUB); await pickRevise(a, 'Second name'); await snap(a.page, 'revise-chosen'); fact('the component once the file is chosen', brief(await look(a)).component); await attach(a, d('third.pdf')); await next(a, 2); fact('step 2 of the revision', brief(await look(a, 'revision-step2'))); await next(a, 3); await complete(a); fact('the list at once', await list(a, SUB)); await read('3 revised', 'third.pdf', true); });
        await sect('revised again', async () => { await put(a, url, SUB, d('fourth.pdf'), {revise: 'third.pdf', name: 'Fourth named on step 2'}); await read('4 revised again, named on step 2', 'Fourth named', true); fact('the Activity Log\'s downloads', await activity(a, url, {downloads: true, label: 'log-downloads'})); fact('the name in the list downloads', await pressName(a, SUB, 'Fourth named')); });
        await sect('a note', async () => { await open(a, url); await menu(a, SUB, 'Fourth named', 'More Information'); const w = a.page.getByRole('dialog').filter({hasText: 'Information Center'}).last(); await sleep(1500); await w.getByRole('tab', {name: 'Notes', exact: true}).click(); await w.locator('textarea').first().waitFor({timeout: 20000}); await sleep(600); await w.locator('textarea').first().fill('A note on the file'); await w.getByRole('button', {name: 'Add Note', exact: true}).click(); await sleep(1500); await shut(a, w); await read('5 noted', 'Fourth named', false); });
        await sect('deleted', async () => { await open(a, url); await menu(a, SUB, 'Fourth named', 'Delete'); await a.page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1800); fact('after "Delete"', {notices: await a.page.evaluate(() => window.__u36n), list: await list(a, SUB)}); fact('the Activity Log then', await activity(a, url, {downloads: true, label: 'log-deleted'})); });
    };

    // ======================================================================================= cancel, renamed, levels
    /** One case: `who` revises `from` on `s`, as far as `step`, and presses "Cancel". */
    const tryCancel = async (a, s, key, {from = 'article.pdf', step = 1, name, deep = false, listName = SUB, url, component} = {}) => {
        const at = url || sub(a, s.id); const before = kept(app, s.id); await open(a, at); await upload(a, listName); await walk(a, d(`rev-${key}.pdf`), {revise: from, step, name, component}); await snap(a.page, `${key}-ready`);
        const c = await cancel(a, {label: key, read: () => list(a, listName)}); const o = {before, ...c, stored: kept(app, s.id)};
        const file = (c.reloaded || []).map((x) => x.split(' | ')[1]).find((x) => x === from || x === `rev-${key}.pdf` || x === name) || from; o.nameDownloads = await pressName(a, listName, file); o.history = await history(a, at, listName, file, {downloads: deep, label: deep ? `${key}-history` : null}); if (deep) o.log = await activity(a, at, {label: `${key}-log`}); return o;
    };
    parts.cancel = async () => {
        if (isOPS) return;
        const j = await journal(app, 'c'); const who = people(j); const mgr = await who('mgr'), ed = await who('ed'); let i = 0; const fresh = () => submission(app, j, `c${++i}`, {files: seedFile});
        for (const step of [1, 2, 3]) await sect(`uploader, step ${step}`, async () => { const s = await fresh(); await put(mgr, sub(mgr, s.id), SUB, d('own.pdf'), {component: W.supp}); fact(`(a) the uploader, step ${step}`, await tryCancel(mgr, s, `a${step}`, {from: 'own.pdf', step, deep: step === 1})); });
        for (const step of [1, 2, 3]) await sect(`editor, step ${step}`, async () => { const s = await fresh(); fact(`(c) an editor on the Author's file, step ${step}`, await tryCancel(ed, s, `c${step}`, {step, deep: step === 1})); });
        await sect('a name typed on step 2, "Cancel" on step 3', async () => { const s = await fresh(); fact('(c) with a name typed on step 2', await tryCancel(ed, s, 'cn', {step: 3, name: 'Typed for the revision', deep: true})); });
        await sect('"Close" instead', async () => { for (const step of [1, 2, 3]) { const s = await fresh(); await open(ed, sub(ed, s.id)); await upload(ed, SUB); await walk(ed, d(`closed${step}.pdf`), {revise: 'article.pdf', step}); const l = await leave(ed, wiz(ed), 'Close'); const now = await list(ed, SUB); await reload(ed); fact(`"Close" at step ${step}`, {...l, now, reloaded: await list(ed, SUB), history: await history(ed, sub(ed, s.id), SUB, `closed${step}.pdf`, {downloads: true}), nameDownloads: await (async () => { await open(ed, sub(ed, s.id)); return pressName(ed, SUB, `closed${step}.pdf`); })()}); } });
        await sect('cancelled twice over', async () => { const s = await fresh(); const o = {}; for (const n of [1, 2]) o[n] = await tryCancel(ed, s, `again${n}`, {deep: n === 2}); fact('the same file, a second cancelled revision', o); });
        await loc(ed.page, 'wizard › Cancel', wiz(ed).getByRole('link', {name: 'Cancel', exact: true}));
    };
    parts.renamed = async () => {
        if (isOPS) return;
        const j = await journal(app, 'r'); const who = people(j); const mgr = await who('mgr'), ed = await who('ed'), mg2 = await who('mg2'), au = await who('au'); let i = 0; const fresh = () => submission(app, j, `r${++i}`, {files: seedFile});
        for (const step of [1, 2, 3]) await sect(`uploader after a rename, step ${step}`, async () => { const s = await fresh(); await put(mgr, sub(mgr, s.id), SUB, d('own.pdf'), {component: W.supp}); await rename(mgr, sub(mgr, s.id), SUB, 'own.pdf', 'Own renamed'); fact(`(b) the uploader after a rename, step ${step}`, await tryCancel(mgr, s, `b${step}`, {from: 'Own renamed', step, deep: step === 1})); });
        await sect('uploader, renamed by somebody else', async () => { const s = await fresh(); await put(mgr, sub(mgr, s.id), SUB, d('own.pdf'), {component: W.supp}); await rename(ed, sub(ed, s.id), SUB, 'own.pdf', 'Renamed by the editor'); fact('(b) the uploader after an editor\'s rename', await tryCancel(mgr, s, 'bx', {from: 'Renamed by the editor'})); });
        for (const step of [1, 2, 3]) await sect(`editor renames, step ${step}`, async () => { const s = await fresh(); await rename(ed, sub(ed, s.id), SUB, 'article.pdf', 'Ed name'); const o = await tryCancel(ed, s, `d${step}`, {from: 'Ed name', step, deep: step === 1}); await open(au, own(au, s.id, 'workflow_1')); o.theAuthorSees = await list(au, SUB); const f = o.theAuthorSees && o.theAuthorSees[0].split(' | ')[1]; o.theAuthorGets = f && await pressName(au, SUB, f); fact(`(d) an editor after their own rename, step ${step}`, o); });
        await sect('the Author renames', async () => { const s = await fresh(); const r = await rename(au, own(au, s.id, 'workflow_1'), SUB, 'article.pdf', 'Au name'); fact('(d) an editor after the Author\'s rename', {r, ...(await tryCancel(ed, s, 'da', {from: 'Au name'}))}); });
        await sect('a second manager renames', async () => { const s = await fresh(); await rename(mg2, sub(mg2, s.id), SUB, 'article.pdf', 'Mg name'); fact('(d) an editor after a second manager\'s rename', await tryCancel(ed, s, 'dm', {from: 'Mg name'})); });
        await sect('renamed and named back', async () => { const s = await fresh(); await rename(ed, sub(ed, s.id), SUB, 'article.pdf', 'Away'); await rename(ed, sub(ed, s.id), SUB, 'Away', 'article.pdf'); fact('(d) renamed and named back', await tryCancel(ed, s, 'db', {})); });
        for (const step of [1, 3]) await sect(`named on step 2, cancelled at ${step}`, async () => { const s = await fresh(); await put(mgr, sub(mgr, s.id), SUB, d('own.pdf'), {component: W.supp, name: 'Named on step 2'}); fact(`(e) an editor on a file its uploader named on step 2, step ${step}`, await tryCancel(ed, s, `e${step}`, {from: 'Named on step 2', step})); });
        await sect('new file, by how its upload was left', async () => { const o = {}; for (const [k, way, step] of [['Complete', 'Complete', 3], ['"Close" at step 1', 'Close', 1], ['"Close" at step 2', 'Close', 2], ['"Close" at step 3', 'Close', 3]]) { const s = await fresh(); await put(mgr, sub(mgr, s.id), SUB, d('own.pdf'), {component: W.supp, way, step}); const x = await tryCancel(ed, s, `n${step}${way[1]}`, {from: 'own.pdf'}); o[k] = {closes: !x.first.open, reloaded: x.reloaded, stored: x.stored}; } fact('an editor on a manager\'s new file, by how the upload was left', o); });
        await sect('current version is a revision', async () => { for (const [k, way, step] of [['"Close" at step 1', 'Close', 1], ['"Close" at step 2', 'Close', 2], ['"Complete"', 'Complete', 3]]) { const s = await fresh(); await put(mgr, sub(mgr, s.id), SUB, d('mid.pdf'), {revise: 'article.pdf', way, step}); fact(`(f) an editor on a manager's revision left by ${k}`, await tryCancel(ed, s, `f${step}`, {from: 'mid.pdf', deep: step === 1})); if (step === 1) { const t = await fresh(); await put(mgr, sub(mgr, t.id), SUB, d('mid.pdf'), {revise: 'article.pdf', way, step}); fact('(f) the reviser themself on it', await tryCancel(mgr, t, 'fo', {from: 'mid.pdf'})); } } });
    };
    parts.levels = async () => {
        if (isOPS) return;
        const j = await journal(app, 'l'); const who = people(j); const ed = await who('ed'); let i = 0; const o = {};
        for (const k of ['admin', 'mgr', 'ed', 'pe', 'se', 'fc', 'au']) await sect(k, async () => {
            const a = await who(k); const r = {}; for (const renamed of [false, true]) {
                const s = await submission(app, j, `l${++i}`, {files: seedFile, team: ['se', 'fc']}); if (renamed) await rename(ed, sub(ed, s.id), SUB, 'article.pdf', 'Ed name'); const url = (k === 'au' ? own : wf)(a, s.id, 'workflow_1'); await open(a, url); if (!renamed) await snap(a.page, `${k}-page`);
                const b = wrapper(a, SUB).getByRole('button', {name: 'Upload', exact: true}); if (!(await b.count())) { r.offered = 'no "Upload"'; break; }
                const x = await tryCancel(a, s, `${k}${renamed ? 'r' : 'p'}`, {from: renamed ? 'Ed name' : 'article.pdf', url}); r[renamed ? 'renamed' : 'as uploaded'] = {first: x.first, second: x.second && !x.second.open, reloaded: x.reloaded, holds: x.nameDownloads.holds, windowSays: x.windowSays};
            } fact(k, r); if (k !== 'ed') await L.closeActor(a);
        });
    };

    // ======================================================================================= lists
    const selWin = (a) => a.page.getByRole('dialog').filter({has: a.page.locator('input[name="allStages"]')}).last();
    const fromWindow = async (a, url, name) => { await open(a, url); await wrapper(a, name).getByRole('button', {name: 'Upload/Select Files', exact: true}).click(); await selWin(a).waitFor({timeout: 30000}); await L.idle(a.page); await sleep(700); const l = selWin(a).getByRole('link', {name: /Upload/}).first(); await l.click(); await step1In(a); };
    const outOfWindow = async (a) => { await selWin(a).getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1800); await L.idle(a.page); await reload(a); };
    parts.lists = async () => {
        if (isOPS) return;
        const j = await journal(app, 'i'); const who = people(j); const mgr = await who('mgr'), se = await who('se'); let i = 0;
        const readAs = (n) => (l) => (l || []).filter((x) => n.test(x));
        await sect(PROD, async () => { const le = await who('le'); for (const renamed of [false, true]) { const s = await submission(app, j, `p${++i}`, {files: seedFile, team: ['se', 'le'], decisions: production}); const url = wf(mgr, s.id, 'workflow_5'); await put(mgr, url, PROD, d('ready.pdf'), {component: W.main}); if (renamed) await rename(mgr, url, PROD, 'ready.pdf', 'Ready renamed'); fact(`${PROD}, the Layout Editor, ${renamed ? 'renamed' : 'as uploaded'}`, await tryCancel(le, s, `prod${renamed ? 'r' : 'p'}`, {from: renamed ? 'Ready renamed' : 'ready.pdf', listName: PROD, url: wf(le, s.id, 'workflow_5')})); } });
        await sect(REV, async () => { const au = await who('au'); for (const renamed of [false, true]) { const s = await submission(app, j, `v${++i}`, {files: seedFile, team: ['se'], decisions: [...toReview(app), 'requestRevisions'], reviewRounds: [{files: seedFile}]}); await put(au, own(au, s.id), REV, d('author-rev.pdf'), {component: W.main}); if (renamed) await rename(se, wf(se, s.id), REV, 'author-rev.pdf', 'Se name'); fact(`${REV}, the Section Editor on the Author's file, ${renamed ? 'renamed' : 'as uploaded'}`, await tryCancel(se, s, `rev${renamed ? 'r' : 'p'}`, {from: renamed ? 'Se name' : 'author-rev.pdf', listName: REV, url: wf(se, s.id)})); await open(au, own(au, s.id)); await upload(au, REV); fact(`${REV}, the Author's list to revise`, brief(await look(au)).revise); } });
        for (const [name, key, spec] of [[FFR, null, {decisions: toReview(app), reviewRounds: [{files: seedFile}]}], [DRAFT, 'workflow_4', {decisions: ['skipExternalReview']}], [COPY, 'workflow_4', {decisions: ['skipExternalReview']}]]) await sect(name, async () => {
            for (const renamed of [false, true]) {
                const s = await submission(app, j, `w${++i}`, {files: seedFile, team: ['se'], ...spec}); const url = wf(mgr, s.id, key); await fromWindow(mgr, url, name); await walk(mgr, d('window.pdf'), {component: W.main}); await complete(mgr); await outOfWindow(mgr); await open(mgr, url); const o = {listed: await list(mgr, name)}; if (renamed) await rename(mgr, url, name, 'window.pdf', 'Window renamed');
                await fromWindow(se, url, name); const x = await look(se, `${name.replace(/\W+/g, '-')}-window-step1`); o.revise = brief(x).revise; const pickThis = renamed ? 'Window renamed' : 'window.pdf'; if (!x.revise || !x.revise.options.includes(pickThis)) { fact(`${name}, ${renamed ? 'renamed' : 'as uploaded'}`, {...o, note: 'not among the files to revise'}); await leave(se, wiz(se), 'Cancel'); continue; }
                await walk(se, d(`rev-window${i}.pdf`), {revise: pickThis, step: 1}); o.cancel = await cancel(se, {label: `win${i}`}); o.window = flat(await selWin(se).innerText().catch(() => null), 500); await reload(se); await open(se, url); o.reloaded = await list(se, name); o.stored = kept(app, s.id); fact(`${name}, the Section Editor, ${renamed ? 'renamed' : 'as uploaded'}`, o);
            }
        });
        void readAs;
    };

    // ======================================================================================= langs
    parts.langs = async () => {
        if (isOPS) return;
        const j = await journal(app, 'g', {context: BOTH}); const who = people(j); const mgr = await who('mgr'), ed = await who('ed'); let i = 0; const fresh = (x = {}) => submission(app, j, `g${++i}`, {files: seedFile, locale: 'en', ...x});
        await sect('the seeded file', async () => { const s = await fresh(); fact('an editor on the Author\'s file from the submission wizard', await tryCancel(ed, s, 'g-seed', {deep: true})); });
        for (const [k, way, step, name] of [['completed, step 2 untouched', 'Complete', 3], ['closed at step 1', 'Close', 1], ['completed, named on step 2', 'Complete', 3, 'Named']]) await sect(k, async () => { const s = await fresh(); await put(mgr, sub(mgr, s.id), SUB, d('own.pdf'), {component: W.supp, way, step, name}); fact(`an editor on a file from the upload wizard, ${k}`, await tryCancel(ed, s, `g-${step}${name || ''}`, {from: name || 'own.pdf'})); });
        await sect('the uploader', async () => { const s = await fresh(); await put(mgr, sub(mgr, s.id), SUB, d('own.pdf'), {component: W.supp}); fact('the uploader on it', await tryCancel(mgr, s, 'g-own', {from: 'own.pdf'})); });
        await sect('a name in both languages', async () => { const s = await fresh(); const a = mgr; await put(a, sub(a, s.id), SUB, d('own.pdf'), {component: W.supp}); await open(a, sub(a, s.id)); await edit(a, SUB, 'own.pdf'); await L.nameBox(editWin(a)).click(); await sleep(500); const fr = editWin(a).locator('input[name^="name"]').nth(1); await fr.fill('Nom'); await fr.press('Tab'); await sleep(400); await L.save(a); await reload(a); fact('stored with two names', kept(app, s.id)); const x = await tryCancel(a, s, 'g-two', {from: 'own.pdf'}); fact('the uploader cancels a revision of a file named in both languages', x); await open(a, sub(a, s.id)); await upload(a, SUB); await walk(a, d('done.pdf'), {revise: 'own.pdf'}); await complete(a); fact('a completed revision of it, stored', kept(app, s.id)); });
        await sect('a round', async () => { const au = await who('au'), se = await who('se'); const s = await fresh({team: ['se'], decisions: [...toReview(app), 'requestRevisions'], reviewRounds: [{files: seedFile}]}); await put(au, own(au, s.id), REV, d('author-rev.pdf'), {component: W.main}); fact(`${REV}: the Section Editor on the Author's file`, await tryCancel(se, s, 'g-rev', {from: 'author-rev.pdf', listName: REV, url: wf(se, s.id)})); });
        await sect('a French submission', async () => { const s = await fresh({locale: 'fr_CA', title: {fr_CA: `Fichiers ${j.J}`}}); await put(mgr, sub(mgr, s.id), SUB, d('own.pdf'), {component: W.supp}); fact('a French submission, an editor on a file from the wizard', await tryCancel(ed, s, 'g-fr', {from: 'own.pdf'})); });
        await sect('one submission language of two form languages', async () => { const k = await journal(app, 'go', {context: {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en']}}); const w2 = people(k); const m = await w2('mgr'), e = await w2('ed'); const s = await submission(app, k, 'o1', {files: seedFile}); await put(m, sub(m, s.id), SUB, d('own.pdf'), {component: W.supp}); fact('French on the screens only, an editor', await tryCancel(e, s, 'g-ui', {from: 'own.pdf'})); });
    };

    // ======================================================================================= galley
    parts.galley = async () => {
        if (isOMP) return;
        for (const [lang, context] of [['one language', {}], ['two languages', BOTH]]) {
            const two = lang[0] === 't'; const j = await journal(app, two ? 'q2' : 'q1', {context}); const who = people(j); const up = isOPS ? 'au' : 'le'; const mgr = await who('mgr'), se = await who('se'), U = await who(up); let i = 0; const at = isOPS ? own : wf;
            const fresh = () => submission(app, j, `q${++i}`, {...seedGalley, team: isOPS ? ['se'] : ['se', 'le'], ...(isOPS ? {participants: [{username: j.u.se, role: 'sectionEditor'}, {username: j.u.au, role: 'author', canChangeMetadata: true}]} : {}), locale: 'en'});
            const add = async (s, name) => { await openGalleys(U, s.id, at); await newGalley(U, 'OWN'); await walk(U, d('own.pdf'), {component: W.main, name}); await complete(U); await reload(U); };
            const run = async (a, s, label, key, {way = 'Cancel', step = 1, name} = {}) => { const path_ = a === U ? at : wf; await openGalleys(a, s.id, path_); await changeFile(a, label); await walk(a, d(`gal-${key}.pdf`), {step, name}); if (step === 1) await snap(a.page, `${key}-uploaded`); const o = way === 'Cancel' ? await cancel(a, {label: key}) : {left: await leave(a, wiz(a), way)}; o.reloadAsks = await reload(a); await openGalleys(a, s.id, path_); o.serves = await serves(a, label); o.stored = kept(app, s.id); return o; };
            await sect(`${lang}: step 1`, async () => { const s = await fresh(); const o = {}; for (const [k, a] of [['the manager', mgr], ['the Section Editor', se]]) { await openGalleys(a, s.id); const items = await changeFile(a, 'PDF'); const x = await look(a, `${two ? 'two' : 'one'}-step1-${k.split(' ').pop()}`); o[k] = {items, ...brief(x), panel: x.panel}; await attach(a, d('shown.pdf')); const y = await look(a, `${two ? 'two' : 'one'}-step1-file-${k.split(' ').pop()}`); o[k].withFile = {panel: y.panel, box: brief(y).box}; o[k].left = await leave(a, wiz(a), 'Cancel'); } fact(`${lang}: step 1`, o); await loc(mgr.page, 'galley row', galleyRow(mgr, 'PDF')); });
            await sect(`${lang}: on a seeded galley`, async () => { for (const step of two ? [1] : [1, 2, 3]) { const s = await fresh(); fact(`${lang}: the manager, "Cancel" at step ${step}, admin's file`, await run(mgr, s, 'PDF', `${two ? 't' : 'o'}s${step}`, {step})); } });
            await sect(`${lang}: the uploader's galley`, async () => {
                for (const [k, name] of [['as uploaded', undefined], ['named on step 2', 'Galley named']]) for (const [w, a] of [['the manager', mgr], ['the Section Editor', se], ['the uploader', U]]) { const s = await fresh(); await add(s, name); const before = kept(app, s.id); const x = await run(a, s, 'OWN', `${two ? 't' : 'o'}${name ? 'n' : 'u'}${w.split(' ').pop()[0]}`, {}); fact(`${lang}: ${w}, "Cancel", ${k}`, {before, ...x}); }
                if (two) { const s = await fresh(); await openGalleys(U, s.id, at); await newGalley(U, 'OWN'); await walk(U, d('own.pdf'), {component: W.main, step: 1}); await leave(U, wiz(U), 'Close'); await reload(U); fact(`${lang}: the manager, "Cancel", uploaded and closed at step 1`, {before: kept(app, s.id), ...(await run(mgr, s, 'OWN', 'tc'))}); }
            });
            await sect(`${lang}: "Close"`, async () => { for (const step of [1, 2, 3]) { const s = await fresh(); await add(s); fact(`${lang}: "Close" at step ${step}`, await run(mgr, s, 'OWN', `${two ? 't' : 'o'}x${step}`, {way: 'Close', step})); if (step === 1 && !two) { await openGalleys(mgr, s.id); await changeFile(mgr, 'OWN'); fact('"Change File" opened again after it', brief(await look(mgr, 'opened-again'))); await leave(mgr, wiz(mgr), 'Close'); await openGalleys(mgr, s.id); const pv = mgr.page.getByRole('link', {name: /^Preview$/}).or(mgr.page.getByRole('button', {name: /^Preview$/})).first(); fact('"Preview" offered', await pv.count()); await mgr.page.goto(app.url(`/index.php/${j.J}/${isOPS ? 'preprint' : 'article'}/view/${s.id}`)); await L.idle(mgr.page); await snap(mgr.page, 'preview'); const g = mgr.page.locator('a.obj_galley_link').filter({hasText: 'OWN'}).first(); await g.click(); await mgr.page.waitForLoadState('load'); await sleep(1500); fact('the galley on the preview page downloads', await fetched(mgr, () => mgr.page.locator('a.download').first().click())); } } });
            if (isOPS && !two) await sect('the Author on somebody else\'s galley', async () => { const s = await fresh(); await openGalleys(U, s.id, own); await galleyRow(U, 'PDF').locator('button').last().click(); await sleep(300); await U.page.getByRole('menuitem', {name: 'Change File', exact: true}).click(); await sleep(2500); await L.idle(U.page); await snap(U.page, 'author-others'); fact('the Author, "Change File" on admin\'s galley', flat(await U.page.locator('[role=dialog]:visible').last().innerText(), 300)); });
        }
    };
    parts.gleft = async () => {
        if (isOMP) return;
        for (const [lang, context] of [['one language', {}], ['two languages', BOTH]]) await sect(lang, async () => {
            const two = lang[0] === 't'; const j = await journal(app, two ? 'w2' : 'w1', {context}); const who = people(j); const mgr = await who('mgr'), se = await who('se'); let i = 0;
            const fresh = (x = {}) => submission(app, j, `w${++i}`, {...seedGalley, team: ['se'], ...(isOPS ? {participants: [{username: j.u.se, role: 'sectionEditor'}]} : {}), locale: 'en', ...x});
            const change = async (a, s, file, o) => { await openGalleys(a, s.id); await changeFile(a, 'PDF'); await walk(a, d(file), o); };
            for (const [way, step] of [['Close', 1], ['Close', 2], ['Complete', 3]]) for (const [w, a] of [['the Section Editor', se], ['the manager themself', mgr]]) {
                const s = await fresh(); await change(mgr, s, 'left.pdf', {step}); if (way === 'Complete') await complete(mgr); else await leave(mgr, wiz(mgr), way); await reload(mgr); const before = kept(app, s.id);
                await change(a, s, 'other.pdf', {step: 1}); const o = await cancel(a, {label: `${two ? 't' : 'o'}${step}${w.includes('manager') ? 'm' : 'E'}`}); await reload(a); await openGalleys(a, s.id); fact(`${lang}: ${w}, "Cancel" on the manager's change left by "${way}" at step ${step}`, {before, ...o, serves: await serves(a, 'PDF'), stored: kept(app, s.id)});
            }
            if (two) { const s = await fresh({locale: 'fr_CA', title: {fr_CA: `Fichiers ${j.J}`}}); await openGalleys(mgr, s.id); await newGalley(mgr, 'FR'); await walk(mgr, d('fr.pdf'), {component: W.main}); await complete(mgr); fact('a French submission: stored', kept(app, s.id)); fact('a French submission: the Activity Log, the screens in English', await activity(mgr, wf(mgr, s.id), {label: 'log-fr'})); }
        });
    };
    parts.glog = async () => {
        if (isOMP) return;
        const j = await journal(app, 'o'); const mgr = await people(j)('mgr'); const s = await submission(app, j, 'o1', seedGalley); const url = wf(mgr, s.id);
        await sect('the seed', async () => fact('the Activity Log at first', await activity(mgr, url, {label: 'log-0'})));
        await sect('added on screen', async () => { await openGalleys(mgr, s.id); await newGalley(mgr, 'OWN'); await walk(mgr, d('first.pdf'), {component: W.main}); await complete(mgr); fact('a galley\'s new file', await activity(mgr, url, {label: 'log-1'})); });
        await sect('changed, completed', async () => { await openGalleys(mgr, s.id); await changeFile(mgr, 'OWN'); await walk(mgr, d('third.pdf'), {name: 'Third named'}); await complete(mgr); fact('"Change File", "Complete"', await activity(mgr, url, {label: 'log-2'})); });
        await sect('changed again, cancelled', async () => { await openGalleys(mgr, s.id); await changeFile(mgr, 'OWN'); await walk(mgr, d('fourth.pdf'), {step: 1}); fact('"Cancel"', await cancel(mgr)); await openGalleys(mgr, s.id); fact('the galley then', await serves(mgr, 'OWN')); fact('"Change File", "Cancel": the log with its downloads', await activity(mgr, url, {downloads: true, label: 'log-3'})); });
        await sect('deleted', async () => { await openGalleys(mgr, s.id); await galleyRow(mgr, 'OWN').locator('button').last().click(); await sleep(300); await mgr.page.getByRole('menuitem', {name: 'Delete', exact: true}).click(); await sleep(800); await mgr.page.getByRole('dialog').getByRole('button', {name: /^(OK|Delete|Yes)$/}).last().click(); await sleep(2000); fact('the galley deleted', {rows: (await galleys(mgr).locator('tbody tr').allInnerTexts()).map((x) => flat(x, 120)), log: await activity(mgr, url, {label: 'log-4'})}); });
    };
    parts.format = async () => {
        if (!isOMP) return;
        const j = await journal(app, 'f'); const mgr = await people(j)('mgr'); const s = await submission(app, j, 'f1', {decisions: production, files: seedFile, publicationFormats: [{name: 'PDF', file: 'article.pdf'}]});
        const at = async () => { const {WorkflowPage} = require(`${L.REPO}/lines/stable-3_5_0/shared/playwright/pages/WorkflowPage.js`); await open(mgr, wf(mgr, s.id)); const w = new WorkflowPage(mgr.page, mgr.ctx); await (await w.revealPublicationEntry('Publication Formats')).click(); await mgr.page.getByRole('link', {name: 'Change File', exact: true}).first().waitFor({timeout: 30000}); await L.idle(mgr.page); await sleep(600); };
        await sect('"Change File"', async () => { await at(); await snap(mgr.page, 'formats'); await mgr.page.getByRole('link', {name: 'Change File', exact: true}).first().click(); await sleep(1000); await step1In(mgr); const x = await look(mgr, 'format-step1'); fact('"Change File" of a publication format', {...brief(x), panel: x.panel}); await pick(mgr, W.main); await attach(mgr, d('fmt.pdf')); const y = await look(mgr, 'format-step1-file'); fact('with a file chosen', {...brief(y), panel: y.panel}); fact('left', await leave(mgr, wiz(mgr), 'Close')); });
    };

    // ======================================================================================= swap
    parts.swap = async () => {
        const j = await journal(app, 's'); const who = people(j); const mgr = await who('mgr'); let i = 0;
        if (!isOPS) {
            const ed = await who('ed');
            for (const [k, renamed, step] of [['an editor on the Author\'s file', false, 1], ['an editor on the Author\'s file, at step 3', false, 3], ['an editor on a renamed file', true, 1]]) await sect(k, async () => {
                const s = await submission(app, j, `s${++i}`, {files: seedFile}); if (renamed) await rename(ed, sub(ed, s.id), SUB, 'article.pdf', 'Ed name'); await open(ed, sub(ed, s.id)); await upload(ed, SUB); await pickRevise(ed, renamed ? 'Ed name' : 'article.pdf'); await attach(ed, d('one.pdf')); await attach(ed, d('two.pdf')); await snap(ed.page, `swap-${i}`); if (step === 3) { await next(ed, 2); await next(ed, 3); }
                const o = await cancel(ed, {label: `swap-${i}`, read: () => list(ed, SUB)}); const f = (o.reloaded || [''])[0].split(' | ')[1]; o.nameDownloads = await pressName(ed, SUB, f); o.history = await history(ed, sub(ed, s.id), SUB, f, {downloads: true, label: `swap-${i}-history`}); o.stored = kept(app, s.id); fact(`list: ${k}`, o);
            });
            await sect('the uploader, renamed', async () => { const s = await submission(app, j, `s${++i}`, {files: seedFile}); await put(mgr, sub(mgr, s.id), SUB, d('own.pdf'), {component: W.supp}); await rename(mgr, sub(mgr, s.id), SUB, 'own.pdf', 'Own renamed'); await open(mgr, sub(mgr, s.id)); await upload(mgr, SUB); await pickRevise(mgr, 'Own renamed'); await attach(mgr, d('one.pdf')); await attach(mgr, d('two.pdf')); const o = await cancel(mgr, {read: () => list(mgr, SUB)}); o.nameDownloads = await pressName(mgr, SUB, 'Own renamed'); fact('list: the uploader on their renamed file', o); });
        }
        if (!isOMP) for (const [k, own_] of [['admin\'s galley', false], ['a galley of their own', true]]) await sect(`galley: ${k}`, async () => {
            const s = await submission(app, j, `s${++i}`, seedGalley); const label = own_ ? 'OWN' : 'PDF'; if (own_) { await openGalleys(mgr, s.id); await newGalley(mgr, 'OWN'); await walk(mgr, d('own.pdf'), {component: W.main, name: 'Own named'}); await complete(mgr); }
            await openGalleys(mgr, s.id); await changeFile(mgr, label); await attach(mgr, d('one.pdf')); await attach(mgr, d('two.pdf')); await snap(mgr.page, `swap-galley-${i}`); const o = await cancel(mgr, {label: `swap-galley-${i}`}); await openGalleys(mgr, s.id); o.serves = await serves(mgr, label); o.log = await activity(mgr, wf(mgr, s.id), {downloads: true, label: `swap-galley-${i}-log`}); fact(`galley: the manager on ${k}`, o);
        });
    };

    // ======================================================================================= two
    parts.two = async () => {
        const j = await journal(app, 't'); const who = people(j); const mgr = await who('mgr'); const other = await who(isOPS ? 'se' : 'ed'); let i = 0;
        const run = async (label, A, B, order, {file = 'article.pdf', prepare, galley = false} = {}) => sect(label, async () => {
            const s = await submission(app, j, `t${++i}`, {...(galley ? seedGalley : {files: seedFile}), ...(isOPS ? {team: ['se']} : {})}); if (prepare) await prepare(s); const o = {};
            const openIn = async (a) => { if (galley) { await openGalleys(a, s.id); await changeFile(a, 'PDF'); } else { await open(a, sub(a, s.id)); await upload(a, SUB); await pickRevise(a, file); } };
            await openIn(A); await openIn(B); await attach(A, d(`win-A${i}.pdf`)); await attach(B, d(`win-B${i}.pdf`)); const one = async (a) => { const c = await cancel(a, {label: `two-${i}-${a === A ? 'A' : 'B'}`}); return c; };
            const look_ = async () => { if (galley) { await openGalleys(C, s.id); return serves(C, 'PDF'); } await open(C, sub(C, s.id)); return list(C, SUB); }; const C = await tab(mgr);
            for (const w of order) { o[`"Cancel" in ${w}`] = await one(w === 'A' ? A : B); o[`the file after ${w}`] = await look_(); } if (!galley) { o.history = await history(C, sub(C, s.id), SUB, (o[`the file after ${order[1]}`] || [''])[0].split(' | ')[1], {downloads: true}); } o.stored = kept(app, s.id); await C.page.close(); fact(label, o); await reload(A); await reload(B);
        });
        const mgrB = await tab(mgr);
        if (!isOPS) {
            await run('one person, the last upload cancelled first', mgr, mgrB, ['B', 'A']); await run('one person, the first upload cancelled first', mgr, mgrB, ['A', 'B']);
            const ren = async (s) => { await rename(other, sub(other, s.id), SUB, 'article.pdf', 'Ed name'); };
            await run('one person, a renamed file, last first', mgr, mgrB, ['B', 'A'], {file: 'Ed name', prepare: ren}); await run('one person, a renamed file, first first', mgr, mgrB, ['A', 'B'], {file: 'Ed name', prepare: ren});
            await run('two people, the last upload cancelled first', mgr, other, ['B', 'A']); await run('two people, the first upload cancelled first', mgr, other, ['A', 'B']);
        }
        if (!isOMP) { await run('a galley, one person, last first', mgr, mgrB, ['B', 'A'], {galley: true}); await run('a galley, one person, first first', mgr, mgrB, ['A', 'B'], {galley: true}); }
    };

    // ======================================================================================= round, others
    const roundSeed = {files: seedFile, team: ['se'], decisions: [...toReview(app), 'requestRevisions'], reviewRounds: [{files: seedFile}]};
    parts.round = async () => {
        if (isOPS) return;
        const j = await journal(app, 'n'); const who = people(j); const au = await who('au'), se = await who('se'); const au2 = await tab(au); const s = await submission(app, j, 'n1', roundSeed); let t = new Date();
        const state = async (label) => { await open(se, wf(se, s.id)); await snap(se.page, `${label}-editor`); const editor = {says: await roundSays(se), list: await list(se, REV)}; await open(au2, own(au2, s.id)); const author = {says: await roundSays(au2), list: await list(au2, REV)}; await snap(au2.page, `${label}-author`); return {editor, author, tasks: await tasks(au2, `${label}-tasks`), emails: await mails(app, j, t)}; };
        await sect('a new file', async () => {
            fact('before', await state('new-0')); t = new Date(); await open(au, own(au, s.id)); await au.page.getByRole('button', {name: 'Upload revisions', exact: true}).click(); await step1In(au); await pick(au, W.main); await attach(au, d('au-new.pdf')); fact('a new file, at step 1', await state('new-1')); t = new Date(); await next(au, 2); await next(au, 3); fact('a new file, step 2 saved', await state('new-2')); t = new Date(); await complete(au); fact('a new file, "Complete"', await state('new-3')); const m = await app.mail._search({to: `${j.u.se}@mail.test`}); fact('the editor\'s emails', (m.messages || []).map((x) => `${x.Subject} | ${flat(x.Snippet, 200)}`));
        });
        await sect('revisions requested again', async () => { t = new Date(); await requestRevisions(se, wf(se, s.id)); fact('requested again', await state('again-0')); });
        await sect('a new version, cancelled', async () => { t = new Date(); await open(au, own(au, s.id)); await upload(au, REV); await pickRevise(au, 'au-new.pdf'); await attach(au, d('au-v2.pdf')); fact('a new version, at step 1', await state('ver-1')); t = new Date(); fact('its "Cancel"', await cancel(au, {read: () => list(au, REV)})); fact('a new version, cancelled at step 1', await state('ver-c')); });
        await sect('a new version, completed', async () => { t = new Date(); await open(au, own(au, s.id)); await upload(au, REV); await pickRevise(au, 'au-new.pdf'); await attach(au, d('au-v3.pdf')); fact('a new version again, at step 1', await state('ver2-1')); await next(au, 2); fact('a new version, step 2 open', {tasks: await tasks(au2, 'ver2-2-tasks')}); await next(au, 3); fact('a new version, step 2 saved', await state('ver2-3')); await complete(au); fact('a new version, "Complete"', await state('ver2-4')); });
        await sect('a new version, step 2 saved, then "Cancel"', async () => { const s2 = await submission(app, j, 'n2', roundSeed); await put(au, own(au, s2.id), REV, d('second.pdf'), {component: W.main}); t = new Date(); await requestRevisions(se, wf(se, s2.id)); const before = await tasks(au2); await open(au, own(au, s2.id)); await upload(au, REV); await walk(au, d('second-v2.pdf'), {revise: 'second.pdf'}); const c = await cancel(au, {read: () => list(au, REV)}); await open(se, wf(se, s2.id)); fact('cancelled at step 3', {before, c, says: await roundSays(se), tasks: await tasks(au2, 'cancel3-tasks')}); });
        await sect('a new file cancelled', async () => { const s3 = await submission(app, j, 'n3', roundSeed); t = new Date(); await open(au, own(au, s3.id)); await upload(au, REV); await walk(au, d('third.pdf'), {component: W.main, step: 1}); const c = await cancel(au, {read: () => list(au, REV)}); await open(se, wf(se, s3.id)); await snap(se.page, 'new-cancelled'); fact('a new file cancelled at step 1', {c, says: await roundSays(se), tasks: await tasks(au2), emails: await mails(app, j, t)}); });
    };
    parts.others = async () => {
        if (isOPS) return;
        const j = await journal(app, 'm'); const who = people(j); const au = await who('au'), se = await who('se'), mgr = await who('mgr'); let i = 0;
        const fresh = async (withFile) => { const s = await submission(app, j, `m${++i}`, roundSeed); if (withFile) { await put(au, own(au, s.id), REV, d('au-file.pdf'), {component: W.main}); await put(se, wf(se, s.id), REV, d('se-file.pdf'), {component: W.main}); await requestRevisions(se, wf(se, s.id)); } return s; };
        const mine = (l, s) => l.filter((x) => x.includes(`${j.J}`) && x.includes(`Files ${s.key} `)); const says = async (s) => { await open(se, wf(se, s.id)); return {says: await roundSays(se), task: mine(await tasks(au), s)}; };
        for (const [k, act] of [
            ['the Section Editor uploads a new file, "Close" at step 1', async (s) => put(se, wf(se, s.id), REV, d('e1.pdf'), {component: W.main, way: 'Close', step: 1})],
            ['the Section Editor uploads a new file, "Complete"', async (s) => put(se, wf(se, s.id), REV, d('e2.pdf'), {component: W.main})],
            ['the Section Editor saves "Edit" on a file there', async (s) => rename(se, wf(se, s.id), REV, 'se-file.pdf', 'Se renamed')],
            ['the Author saves "Edit" on a version there', async (s) => rename(au, own(au, s.id), REV, 'au-file.pdf', 'Au renamed')],
            ['the manager uploads a new version, "Close" at step 1', async (s) => put(mgr, wf(mgr, s.id), REV, d('e3.pdf'), {revise: 'se-file.pdf', way: 'Close', step: 1})],
            ['the manager uploads a new version, "Complete"', async (s) => put(mgr, wf(mgr, s.id), REV, d('e4.pdf'), {revise: 'se-file.pdf'})],
        ]) await sect(k, async () => { const s = await fresh(/there|version/.test(k)); const before = await says(s); const t = new Date(); await act(s); const after = await says(s); await snap(se.page, `others-${i}`); fact(k, {before, after, emails: await mails(app, j, t)}); });
    };

    // ======================================================================================= quiet
    parts.quiet = async () => {
        const j = await journal(app, 'u'); const who = people(j); const mgr = await who('mgr'), au = await who('au'), se = await who('se'); const t = new Date();
        const s = await submission(app, j, 'u1', {...(isOPS ? seedGalley : {files: seedFile}), team: ['se']}); const count = async () => ({mgr: await tasks(mgr), se: await tasks(se), au: await tasks(au)}); const before = await count();
        if (!isOPS) {
            const url = sub(mgr, s.id); await sect('acts on a list', async () => {
                await put(mgr, url, SUB, d('q-new.pdf'), {component: W.supp}); await put(mgr, url, SUB, d('q-rev.pdf'), {revise: 'article.pdf'}); await open(mgr, url); await upload(mgr, SUB); await walk(mgr, d('q-cancel.pdf'), {revise: 'q-new.pdf', step: 2}); await cancel(mgr); await rename(mgr, url, SUB, 'q-new.pdf', 'Q renamed'); await rename(au, own(au, s.id, 'workflow_1'), SUB, 'q-rev.pdf', 'Au renamed').catch((e) => fact('the Author\'s rename', flat(e.message, 200)));
                await open(mgr, url); fact('a name pressed', await pressName(mgr, SUB, 'Q renamed'));
                await menu(mgr, SUB, 'Q renamed', 'More Information'); const w = mgr.page.getByRole('dialog').filter({hasText: 'Information Center'}).last(); await sleep(1500); await w.getByRole('tab', {name: 'Notes', exact: true}).click(); await w.locator('textarea').first().waitFor({timeout: 20000}); await sleep(600); const n0 = await mgr.page.evaluate(() => window.__u36n.length); await w.locator('textarea').first().fill('A quiet note'); await w.getByRole('button', {name: 'Add Note', exact: true}).click(); await sleep(1800); await snap(mgr.page, 'note-added'); const added = await mgr.page.evaluate((n) => window.__u36n.slice(n), n0); await w.locator('.pkp_notes_list a, .pkp_notes_list button').filter({visible: true}).filter({hasText: /^\s*Delete\s*$/}).first().click(); await sleep(900); await mgr.page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last().click(); await sleep(1800); await snap(mgr.page, 'note-deleted'); fact('the note\'s notices', {added, all: await mgr.page.evaluate((n) => window.__u36n.slice(n), n0)}); await shut(mgr, w);
                await open(mgr, url); await menu(mgr, SUB, 'Q renamed', 'Delete'); await mgr.page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1800); fact('list at the end', await list(mgr, SUB));
            });
        } else await sect('acts on a galley', async () => { await openGalleys(mgr, s.id); await changeFile(mgr, 'PDF'); await walk(mgr, d('q-rev.pdf'), {name: 'Q named'}); await complete(mgr); await openGalleys(mgr, s.id); await changeFile(mgr, 'PDF'); await walk(mgr, d('q-c.pdf'), {step: 1}); await cancel(mgr); await openGalleys(mgr, s.id); await newGalley(mgr, 'NEW'); await walk(mgr, d('q-new.pdf'), {component: W.main}); await complete(mgr); });
        await sect('who heard of it', async () => { fact('emails', await mails(app, j, t)); fact('tasks', {before, after: await count()}); });
    };

    // ======================================================================================= deleted
    parts.deleted = async () => {
        if (isOPS) return;
        const j = await journal(app, 'd'); const mgr = await people(j)('mgr'); const s = await submission(app, j, 'd1', {files: [{file: 'article.html'}, {file: 'article.pdf'}], decisions: ['skipExternalReview']}); const at = sub(mgr, s.id), cp = wf(mgr, s.id, 'workflow_4');
        await sect('a dependent file and a copy', async () => {
            await open(mgr, at); await edit(mgr, SUB, 'article.html'); const g = editWin(mgr).locator('[id^="dependentFilesGridDiv"]').first(); await g.getByRole('link', {name: 'Upload File', exact: true}).click(); await sleep(1500); await step1In(mgr); await walk(mgr, d('plot.png'), {component: 'Image'}); await complete(mgr); await leave(mgr, editWin(mgr), 'Cancel');
            await open(mgr, cp); fact('drafts at first', await list(mgr, DRAFT)); await wrapper(mgr, DRAFT).getByRole('button', {name: 'Upload/Select Files', exact: true}).click(); await selWin(mgr).waitFor({timeout: 30000}); await L.idle(mgr.page); await sleep(700); await selWin(mgr).locator('input[name="allStages"]').check({force: true}); await sleep(1500); await L.idle(mgr.page); const r = selWin(mgr).locator('tr').filter({hasText: 'article.html'}).filter({has: mgr.page.locator('td input[type="checkbox"]')}).first(); if (await r.count()) await r.locator('input[type="checkbox"]').first().check({force: true}); await snap(mgr.page, 'copy-window'); await selWin(mgr).getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2000); await open(mgr, cp); fact('before "Delete"', {drafts: await list(mgr, DRAFT), stored: kept(app, s.id)});
        });
        await sect('"Delete"', async () => { await open(mgr, at); const n0 = await mgr.page.evaluate(() => window.__u36n.length); await menu(mgr, SUB, 'article.html', 'Delete'); await mgr.page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1500); await snap(mgr.page, 'deleted'); const o = {notices: await mgr.page.evaluate((n) => window.__u36n.slice(n), n0), list: await list(mgr, SUB)}; await reload(mgr); o.reloaded = await list(mgr, SUB); await open(mgr, cp); o.drafts = await list(mgr, DRAFT); await snap(mgr.page, 'drafts-after'); o.stored = kept(app, s.id); fact('after "Delete"', o); fact('the Activity Log', await activity(mgr, at, {label: 'deleted-log'})); });
    };

    for (const p of ALL.filter((x) => WANTED.includes(x))) await part(p, parts[p]);
    void complete;
});
