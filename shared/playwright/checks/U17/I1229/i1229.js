// U17 on `main`, claim check of the incidentals rows of 2026-12-29 (chunk IK2): what stable-3_5_0 showed beside or against
// sentences of docs/specs/U17-sections.md, driven here, and one API answer (U22 A8). Records only; the reader judges.
// Spec: U17 Fields (the windows), Rules 2a, 4b, 4c, 5, 7, 8, 11, 12, 16, 17a, Settings 3 and 4, register A2, A6, A12, OMP3,
// OMP10, OMP11, OPS2, OPS3, OPS5; U09 A19, A21; U63 A6; U22 A8. 3.5's own scripts: lines/stable-3_5_0/…/U17-stable-3_5_0/K1…K6.
//
// Run twice per app (PROBE_RUN=r1, then r2), under the slot's lock; `copy` goes last, in a call of its own:
//   PART=<below> PROBE_FEATURE=inc-1229 PROBE_AGENT=ccIK2 PROBE_RUN=r1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs shared/playwright/checks/U17/I1229/i1229.js
// PART= a comma list (default: all but `copy`, in this order). `seed` first; later parts reuse outFile('i1229-state.json') of the run.
//   seed      the scratch contexts (tag ik2…)
//   deletes   drafts deleted from the wizard's "Cancel", My Submissions, the dashboard, a declined item's "Delete": each answer the
//             browser got; then DELETE submissions/{id}, which no screen sends, as the draft's author (OPS: the manager)
//   exits     the window left with a formatted box alone changed, a plain box with the caret in it, the box left; read again
//   gone      "Save" on a window whose section was deleted in another tab, then the back arrow, Escape and "Cancel" (A12)
//   spaces    a title of spaces only, in English and in French (A6)
//   order     a dragged order and "OK" on an "Inactive" question, then "Done"; "Cancel" on the question as the control
//   stats     the "Filters" of the statistics pages and of the dashboard before and after an order is kept, and with a section made last
//   disabled  a ticked person's account disabled: the table, the window, one section saved meanwhile and one not; enabled again
//   single    {OJS OPS} "Make a Submission" with one section open, with two; the "Submissions" page beside it
//   closed    a draft in a section (series) made inactive, for its owner: Author, Section Editor, manager
//   versions  a section left by an item's new version only, then by both: "Delete"
//   words     {OJS OPS} what "Word Count" keeps of typed text; drafts at -5, 5 and 0: Details, Review, "Submit"
//   counter   {OJS OPS} the abstract's word counter over a saved text, at full speed and with the browser's processor slowed
//   cover     {OMP} a picture, then a refused file; a text file named .png; a damaged PNG in "Add Series"; the "Confirm" window
//             left open; the Tab key past "Upload File"
//   api       {OJS} the sections interface with count and offset at both ends, on 102 sections
//   type      {OPS} the item type words looked for in every API answer the manager's screens get, and at the sections address
//   paths     {OPS} sections at "a b", "été", "a/b", "a b/c"; their pages
//   archive   {OPS} "Archives" at "x", "0", "-1" and past the end, and their "Next"
//   copy      on the kit's ownServer(), in the copy's publicknowledge: a Funding coordinator alone ticked; a role ended and the
//             section not saved, then saved; who takes part and who is emailed
// STEP=<regular expression> runs only a part's steps whose names match. Beside this file: lib.js. publicknowledge is read only. Never in CI.
const fs = require('fs');
const {forEachApp, launch, record, loc, note, idle, tag, outFile, apiAs, ownServer, shot, screen} = require('../../../probe');
const {PkpApi} = require('../../../support/api.js');
const {T, sleep, flat, rel, words, kit, SMALL, DAMAGED, GIF, SVG, sql, path} = require('./lib.js');

const ALL = ['seed', 'deletes', 'exits', 'gone', 'spaces', 'order', 'stats', 'disabled', 'single', 'closed', 'versions', 'words', 'counter', 'cover', 'api', 'type', 'paths', 'archive'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const TYPE = 'Zymurgy Digest';

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const skip = isOMP ? ['single', 'words', 'counter', 'api', 'type', 'paths', 'archive'] : isOPS ? ['cover', 'api'] : ['cover', 'type', 'paths', 'archive'];
    const on = (p) => PARTS.includes(p) && !skip.includes(p);
    const stateFile = outFile('i1229-state.json'); const S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {subs: {}}; const save = () => fs.writeFileSync(stateFile, JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('facts', {[k]: v}, {merge: true}); console.log(`[i1229 ${new Date().toISOString().slice(11, 19)} ${app.name}] ${k}`, JSON.stringify(v).slice(-240)); };
    const PDF = isOPS ? 'preprint.pdf' : 'article.pdf'; const RICH = isOMP ? 'description[en]' : 'policy[en]'; const SUBED = isOJS ? 'Section editor' : isOMP ? 'Series editor' : 'Moderator';
    const FILES = path.join(app.suiteDir, 'fixtures/files');
    const withFile = isOPS ? {galleys: [{label: 'PDF', file: PDF}]} : {files: [{file: PDF}]};
    const ISS = {volume: 1, number: '1', year: 2024}; const issues = isOJS ? {issues: [{...ISS, published: true}]} : {}; const live = (x = {}) => ({published: true, ...(isOJS ? {issue: ISS} : {}), ...x});
    const inn = (ab) => (isOMP ? {series: ab.toLowerCase()} : {section: ab});
    const secs = (list) => (isOMP ? {series: list.map(([ab, title, x = {}]) => ({path: ab.toLowerCase(), title, ...(x.policy ? {description: x.policy} : {})}))} : {sections: list.map(([ab, title, x = {}]) => ({abbrev: ab, title, ...(isOPS ? {path: ab.toLowerCase(), wordCount: 0} : {}), ...x}))});
    const ROLE = {mg: 'manager', se: 'sectionEditor', di: 'sectionEditor', au: 'author', rd: 'reader', ed: 'editor'}; const NAME = {mg: ['Mia', 'Manager'], se: ['Sam', 'Section'], di: ['Dis', 'Abled'], au: ['Amy', 'Author'], rd: ['Rae', 'Reader'], ed: ['Eda', 'Editor']};
    const mk = async (c, keys, spec) => { const p = `${S.t}${c}`; const r = await app.api.createContext({tag: p, ...spec, context: {name: `IK2 ${c} ${S.t}`, acronym: 'IKT', contactName: 'IK2 Contact', contactEmail: `${p}pc@mail.test`, ...(spec.context || {})}, users: keys.map((k) => ({username: `${p}${k}`, roles: [ROLE[k]], givenName: NAME[k][0], familyName: NAME[k][1]}))}); S[c] = r.path || p; save(); };
    const sub = async (c, key, by, spec) => { try { const r = await app.api.createSubmission({tag: `${S.t}${key}`.slice(0, 32), context: S[c], submitter: `${S[c]}${by}`, ...withFile, ...spec}); S.subs[key] = {id: r.submissionId, pub: r.publicationId, title: spec.title}; } catch (e) { S.subs[key] = {error: flat(e.message, 400)}; console.log('[i1229] seed FAILED', key, S.subs[key].error); } save(); };

    // ================================================================== seed
    if (on('seed') && !S.seeded) {
        S.t = S.t || tag('ik2'); save();
        const two = {context: {supportedLocales: ['en', 'fr_CA']}};
        await mk('w', ['mg'], {...two, ...secs([['MAI', 'Main', {policy: 'Main policy'}], ['TWO', 'Second Two', {policy: 'Old policy'}], ['GO1', 'Gone One'], ['GO2', 'Gone Two'], ['GO3', 'Gone Three']])});
        await mk('o', ['mg', 'au'], {...issues, ...secs([['ALP', 'Alpha'], ['BET', 'Beta'], ['GAM', 'Gamma']])});
        await sub('o', 'op', 'au', {title: 'IK2 Published in Alpha', ...inn('ALP'), ...live()});
        await mk('x', ['mg', 'se', 'di'], secs([['KPT', 'Kept'], ['SVD', 'Saved']]));
        await mk('d', ['mg', 'au'], secs([['ART', 'Only']]));
        for (const [k, by] of [['d1', 'au'], ['d2', 'au'], ['d3', 'au'], ['d4', 'au'], ['d5', 'au'], ['d6', 'au'], ['d7', 'mg']]) await sub('d', k, by, {title: `IK2 Draft ${k}`, submitted: false, ...inn('ART')});
        await sub('d', 'dd', 'au', {title: 'IK2 Declined', ...inn('ART'), decisions: [isOPS ? 'decline' : 'initialDecline']});
        await mk('c', ['mg', 'se', 'au'], secs([['MAI', 'Main'], ['RDY', 'Ready']]));
        for (const k of ['au', 'se', 'mg']) await sub('c', `c${k}`, k, {title: `IK2 Draft of ${k}`, submitted: false, ...inn('RDY')});
        await mk('v', ['mg', 'au'], {...issues, ...secs([['MAI', 'Main'], ['IOT', 'Iota']])}); await sub('v', 'vi', 'au', {title: 'IK2 Two versions', ...inn('IOT'), ...live()});
        if (!isOMP) {
            await mk('g', ['mg', 'se', 'au', 'rd'], secs([['SOL', 'Solo', {policy: 'Solo policy'}], ['GON', 'Gone', {policy: 'Gone policy', isInactive: true}]]));
            await mk('k', ['mg', 'se', 'au'], secs([['ONE', 'Onlyone', {policy: 'One policy'}], ['STA', 'Staffonly', {policy: 'Staffonly policy', editorRestricted: true}]]));
            await mk('n', ['mg', 'au'], {});
            await mk('a', ['mg', 'au'], secs([['PLN', 'Plain'], ['NEG', 'Negative'], ['NOP', 'Negative Optional'], ['WDS', 'Words'], ['TYP', 'Typed']]));
            for (const [k, ab, title, abstract] of [['n3', 'NEG', 'Negative three', words(3)], ['n0', 'NEG', 'Negative none', words(3)], ['o3', 'NOP', 'Optional three', words(3)], ['o0', 'NOP', 'Optional none', words(3)], ['d6', 'WDS', 'Six words', words(6)], ['d5', 'WDS', 'Five words', words(5)], ['p6', 'PLN', 'Plain six', words(6)]]) await sub('a', `a${k}`, 'au', {title, abstract, submitted: false, section: ab});
        }
        if (isOJS) await mk('m', ['mg'], {sections: Array.from({length: 102}, (_, i) => ({abbrev: `S${i + 1}`, title: `S${String(i + 1).padStart(3, '0')}`}))});
        if (isOPS) {
            await mk('p', ['mg', 'au'], secs([['PRE', 'Preprints']])); await sub('p', 'pp', 'au', {title: 'IK2 In Preprints', section: 'PRE', published: true, datePublished: '2024-02-01'});
            await mk('r', ['mg', 'au'], {...secs([['PRE', 'Preprints']]), itemsPerPage: 2}); for (let i = 1; i <= 5; i++) await sub('r', `r${i}`, 'au', {title: `IK2 Day ${i}`, section: 'PRE', published: true, datePublished: `2024-03-0${i}`});
        }
        S.seeded = true; save(); record('seed', S); console.log('[i1229] seeded', S.t);
    }
    if (!S.seeded) { console.log('[i1229] no state; run PART=seed first'); return; }
    if (PARTS.length === 1 && PARTS[0] === 'seed') return;

    const {page, close} = await launch(app); page.setDefaultTimeout(T); const K = kit(page, app); const user = (c, k) => (k === 'admin' ? 'admin' : `${S[c]}${k}`);
    const mkPart = (Kx) => async (name, fn) => {
        if (!on(name)) return; const out = {}; const step = async (k, f) => { if (process.env.STEP && !new RegExp(process.env.STEP).test(k)) return undefined; try { out[k] = await f(); } catch (e) { out[k] = {FAILED: flat(e.stack || e, 500)}; console.log(`[i1229 ${name} › ${k} FAILED]`, flat(e.message, 200)); await Kx.snap(`zz-${name}-${k.replace(/\W+/g, '-')}`, {}, true).catch(() => {}); } fact(`${name}${process.env.STEP ? ' (steps)' : ''}`, out); return out[k]; };
        const t0 = Date.now(); try { await fn(step, out); } catch (e) { out.FAILED = flat(e.stack || e, 600); await Kx.snap(`zz-${name}`, {}, true).catch(() => {}); } await Kx.visitor(); out.seconds = Math.round((Date.now() - t0) / 1000); fact(`${name}${process.env.STEP ? ' (steps)' : ''}`, out);
    };
    const part = mkPart(K);

    // ================================================================== deletes: the row "Deleting a never-submitted draft"
    await part('deletes', async (step) => {
        const seen = []; page.on('response', async (r) => { const m = r.request(); if (!/submissions/.test(r.url()) || !(m.method() === 'DELETE' || m.headers()['x-http-method-override'] === 'DELETE')) return; seen.push(`${r.status()} ${m.method()}${m.headers()['x-http-method-override'] ? '→DELETE' : ''} ${rel(r.url())} ${flat(await r.text().catch(() => ''), 160)}`); });
        const gone = (k) => (sql(app, `select count(*) from submissions where submission_id=${S.subs[k].id}`).trim() === '0' ? 'gone' : 'still there');
        const wizardCancel = async (who, k) => { await K.as(user('d', who), S.d); await K.wizard(S.d, S.subs[k].id); await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(900); const d = page.getByRole('dialog').last(); const asks = flat(await d.innerText(), 260); await K.snap(`d-cancel-${who}`, {asks}, true); await d.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(3000); await idle(page); const s = await K.snap(`d-cancelled-${who}`, {}, true); return {asks, answers: seen.splice(0), h1: flat(await page.locator('h1').first().innerText().catch(() => null)), notices: s.notices, draft: gone(k)}; };
        await step('the wizard\'s "Cancel", its author', () => wizardCancel('au', 'd1')); await step('the wizard\'s "Cancel", the manager', () => wizardCancel('mg', 'd2'));
        const bulk = async (who, view, k) => {
            await K.as(user('d', who), S.d); await K.go(K.at(S.d, `/dashboard/${view}`)); await page.getByRole('button', {name: 'More Actions', exact: true}).first().click(); await page.getByRole('menuitem', {name: 'Delete Incomplete Submissions'}).click(); await sleep(900);
            const row = page.getByRole('row').filter({hasText: `IK2 Draft ${k}`}).first(); await row.locator('input[type=checkbox]').first().check({force: true}); await page.getByRole('button', {name: 'Delete Incomplete Submissions', exact: true}).click(); await sleep(800); const d = page.getByRole('dialog').last(); const asks = flat(await d.innerText(), 260); await d.getByRole('button', {name: 'Confirm', exact: true}).click(); await sleep(3000); await idle(page);
            const s = await K.snap(`d-bulk-${who}-${view}`, {}, true); return {asks, answers: seen.splice(0), notices: s.notices, windows: await page.locator('[role=dialog]:visible').allInnerTexts().then((x) => x.map((y) => flat(y, 200))), rowListed: await page.getByRole('row').filter({hasText: `IK2 Draft ${k}`}).count(), draft: gone(k)};
        };
        await step('My Submissions, the author', () => bulk('au', 'mySubmissions', 'd3')); await step('the dashboard, the manager', () => bulk('mg', 'editorial', 'd7'));
        await step('a declined item\'s "Delete", the manager', async () => { await K.as(user('d', 'mg'), S.d); await K.workflow(S.d, S.subs.dd.id, isOPS ? 'workflow_5' : 'workflow_1'); const b = page.locator('[role=dialog]:visible').first().getByRole('button', {name: 'Delete', exact: true}); const offered = await b.count(); await K.snap('d-declined', {offered}, true); if (!offered) return {offered}; await b.first().click(); await sleep(900); const d = page.getByRole('dialog', {name: 'Delete', exact: true}).last(); const asks = flat(await d.innerText(), 200); await d.getByRole('button', {name: 'Confirm', exact: true}).click(); await sleep(3000); await idle(page); const s = await K.snap('d-declined-after', {}, true); return {asks, answers: seen.splice(0), notices: s.notices, item: gone('dd')}; });
        // no screen sends this one (U22 A8, "Side effects"): the direct check the frame allows, on scratch drafts, as the draft's own author; on a preprint server as the manager
        for (const [who, k] of [...(isOPS ? [] : [['au', 'd5']]), ['mg', 'd6']]) await step(`DELETE submissions/{id}, ${who === 'au' ? 'the author' : 'the manager'}`, async () => { await K.as(user('d', who), S.d); await K.go(K.at(S.d, `/dashboard/${who === 'au' ? 'mySubmissions' : 'editorial'}`)); const r = await apiAs(page, 'DELETE', `submissions/${S.subs[k].id}`); return {answer: `${r.status()} ${flat(await r.text(), 300)}`, draft: gone(k)}; });
    });

    // ================================================================== exits: Fields; U09 A19 and A21
    await part('exits', async (step) => {
        await K.as(user('w', 'mg'), S.w); const other = isOMP ? 'path' : 'abbrev[en]';
        const changes = {
            [`${RICH.split('[')[0]} alone, caret in it`]: async (w) => { const b = await w.richTextBody(RICH); await b.click(); await b.pressSequentially(' typed'); await sleep(400); },
            [`${RICH.split('[')[0]} alone, box left`]: async (w) => { const b = await w.richTextBody(RICH); await b.click(); await b.pressSequentially(' typed'); await w.box('title[en]').click(); await sleep(700); },
            'title, caret in it': async (w) => { await w.box('title[en]').click(); await w.box('title[en]').pressSequentially(' more'); },
            'title, box left': async (w) => { await w.box('title[en]').click(); await w.box('title[en]').pressSequentially(' more'); await w.box(other).click(); },
            'a tick box': async () => { await page.locator('form#sectionForm input[type=checkbox]:visible, form#seriesForm input[type=checkbox]:visible').nth(1).click(); },
        };
        for (const [cn, change] of Object.entries(changes)) for (const [en, exit] of Object.entries(K.exits)) await step(`${cn} | ${en}`, async () => {
            const t = await K.open(S.w); const w = await K.edit(t, 'Second Two'); const before = (await K.form()).values; await change(w); const typed = (await K.form()).values; K.taken(); await exit(w, S.w); await sleep(1500); await idle(page).catch(() => {});
            const o = {typed: {title: typed['title[en]'], rich: typed[RICH]}, asked: K.taken(), windowOpen: (await K.form()).open}; await K.snap(`e-${cn}-${en}`.replace(/\W+/g, '-'), o, /caret/.test(cn) && en === 'Escape');
            if (o.windowOpen) await K.cancel(); if (en !== 'leaving the page') { await K.go(K.at(S.w, '/dashboard')); o.askedAtTheNextMove = K.taken(); }
            await K.edit(await K.open(S.w), 'Second Two'); const f = (await K.form()).values; o.keptOld = f['title[en]'] === before['title[en]'] && f[RICH] === before[RICH]; await K.cancel(); return o;
        });
        await step('unchanged | Escape', async () => { const t = await K.open(S.w); await K.edit(t, 'Second Two'); K.taken(); await page.keyboard.press('Escape'); await sleep(1200); return {asked: K.taken(), windowOpen: (await K.form()).open}; });
    });

    // ================================================================== gone: A12, the ways out
    await part('gone', async (step) => {
        await K.as(user('w', 'mg'), S.w);
        for (const [title, way] of [['Gone One', 'the back arrow'], ['Gone Two', 'Escape'], ['Gone Three', 'Cancel']]) await step(way, async () => {
            const t = await K.open(S.w); const w = await K.edit(t, title); const p2 = await page.context().newPage(); p2.setDefaultTimeout(T); const K2 = kit(p2, app); const t2 = await K2.open(S.w); await t2.confirm(await t2.openDelete(title)); const other = await K2.rows(); await p2.close();
            const o = {rowsInTheOtherTab: other, save: await K.save(`g-${way.replace(/\W+/g, '-')}-saved`, true)}; K.taken(); if (way === 'Cancel') await w.cancelLink().click(); else await K.exits[way](w); await sleep(1500); o.asked = K.taken(); o.windowOpen = (await K.form()).open; await K.snap(`g-${way.replace(/\W+/g, '-')}-out`, o, true); await K.open(S.w); o.rowsAfter = await K.rows(); return o;
        });
    });

    // ================================================================== spaces: A6 in two languages
    await part('spaces', async (step) => {
        await K.as(user('w', 'mg'), S.w);
        for (const l of ['en', 'fr_CA']) await step(l, async () => { const t = await K.open(S.w, l); if (l === 'en') { const w = await K.edit(t, 'Second Two'); await w.type('title[en]', ' '); } else { const r = t.rows().filter({hasText: 'Second Two'}).first(); await r.locator('a.show_extras').click(); await sleep(500); await r.locator('xpath=following-sibling::tr[1]').locator('a[id*="edit"]').first().click(); await page.locator('[name="title[en]"]:visible').first().waitFor(); await K.ready(); await page.locator('[name="title[en]"]').first().fill(' '); } const r = await K.save(`s-${l}`, true); await K.cancel(); return r; });
        await K.go(K.at(S.w, '/dashboard'));
    });

    // ================================================================== order: 3.5's A13
    await part('order', async (step) => {
        await K.as(user('o', 'mg'), S.o); const names = async () => (await K.rows()).map((r) => r.split(' | ')[0]);
        const ordering = async () => ({done: await page.getByRole('link', {name: 'Done', exact: true}).isVisible().catch(() => false)});
        // every run starts from a kept order, so that "the order last kept" is a real one
        await step('an order kept', async () => { const t = await K.open(S.o); const before = await names(); await t.startOrdering(); await sleep(500); await t.drag(before[2], before[0]); await sleep(700); const dragged = await names(); const links = await t.grid().locator('a:visible').allInnerTexts(); await t.done(); await sleep(800); const at = await names(); await K.open(S.o); return {before, dragged, linksWhileOrdering: links.map((x) => flat(x)).filter(Boolean), atOnce: at, reloaded: await names()}; });
        for (const [label, answer, which] of [['"OK" on the dragged row', 'OK', 'dragged'], ['"OK" on another row', 'OK', 'other'], ['"Cancel" on the question', 'Cancel', 'dragged']]) await step(label, async () => {
            const t = await K.open(S.o); const kept = await names(); await t.startOrdering(); await sleep(500); await t.drag(kept[2], kept[0]); await sleep(700); const o = {kept, dragged: await names()}; await screen(page).catch(() => {});
            const row = which === 'dragged' ? kept[2] : kept[1]; const w = await t.pressInactive(row); o.asks = flat(await w.root().innerText()); await K.snap(`o-${label.replace(/\W+/g, '-')}-asks`, o, true); await w.answer(answer); await sleep(1800); await idle(page); const s = await K.snap(`o-${label.replace(/\W+/g, '-')}-answered`, {rows: await K.rows()}, true);
            o.rows = await K.rows(); o.notices = s.notices; o.stillOrdering = (await ordering()).done; if (o.stillOrdering) { const r = await t.done(); o.doneAnswer = r.status(); o.doneNotices = (await screen(page)).notices; await sleep(800); o.atOnce = await K.rows(); } await K.open(S.o); o.reloaded = await K.rows();
            const back = (o.reloaded.find((x) => /inactive/.test(x)) || '').split(' | ')[0]; if (back) { const t2 = await K.open(S.o); await t2.confirm(await t2.pressInactive(back)); } return o;
        });
    });

    // ================================================================== stats: 3.5's A14
    await part('stats', async (step) => {
        await K.as(user('o', 'mg'), S.o); const ids = () => sql(app, `select ${isOMP ? 'x.series_id' : 'x.section_id'}, ${isOMP ? 's.seq' : 's.seq'}, x.setting_value from ${isOMP ? 'series s join series_settings x on x.series_id=s.series_id' : 'sections s join section_settings x on x.section_id=s.section_id'} where x.setting_name='title' and x.locale='en' and s.${app.contextTables.id}=(select ${app.contextTables.id} from ${app.contextTables.table} where path='${S.o}') order by 1`).trim().split('\n');
        const all = async (k) => {
            const o = {}; await K.open(S.o); o.table = await K.rows(); o.stored = ids(); o.articles = await K.statsFilters(S.o, '/stats/publications/publications', `f-${k}-articles`); o.editorial = await K.statsFilters(S.o, '/stats/editorial/editorial', `f-${k}-editorial`);
            await K.go(K.at(S.o, '/dashboard/editorial')); await page.getByRole('button', {name: 'Filters', exact: true}).first().click(); await sleep(1500); await idle(page); o.dashboard = await page.getByRole('dialog').last().locator('fieldset, .pkpFormField').evaluateAll((els) => els.filter((e) => /^\s*(Section|Series)/.test(e.innerText)).map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 200))); await K.snap(`f-${k}-dashboard`, o.dashboard); await page.getByRole('dialog').last().getByRole('button', {name: 'Close'}).first().click().catch(() => {}); return o;
        };
        const turn = async () => { const t = await K.open(S.o); const n = (await K.rows()).map((r) => r.split(' | ')[0]); await t.startOrdering(); await sleep(500); await t.drag(n[2], n[0]); await sleep(700); await t.done(); await sleep(700); return n; };
        await step('as it stands', () => all('first')); await step('another order kept', async () => { const was = await turn(); return {was, ...(await all('second'))}; }); await step('and another', async () => { const was = await turn(); return {was, ...(await all('third'))}; });
        // made last, first in the alphabet: tells the order they were made from the alphabet
        await step('one made later, "Aardvark"', async () => { const w = await K.add(await K.open(S.o)); await w.type('title[en]', 'Aardvark'); if (isOMP) await w.box('path').fill('aardvark'); else await w.type('abbrev[en]', 'AAR'); if (isOPS) await w.box('path').fill('aardvark'); const s = await K.save('f-aardvark'); return {notices: s.notices, open: s.open, ...(await all('fourth'))}; });
    });

    // ================================================================== disabled: 3.5's A15
    await part('disabled', async (step) => {
        await K.as(user('x', 'mg'), S.x); const look = async (title) => { await K.edit(await K.open(S.x), title); const f = await K.form(); await K.snap(`x-${title}`, f, true); await K.cancel(); return f.assignments; };
        const both = async () => { await K.open(S.x); const r = {rows: await K.rows()}; for (const x of ['Kept', 'Saved']) r[x] = await look(x); return r; };
        await step('ticked', async () => { for (const x of ['Kept', 'Saved']) { const w = await K.edit(await K.open(S.x), x); for (const n of ['Sam Section', 'Dis Abled']) await w.checkbox(`Assign ${n} as ${SUBED}`).check(); await K.save(`x-tick-${x}`); } return both(); });
        await step('the account disabled', async () => ({asks: await K.userAction(S.x, `${S.x}di@`, 'Disable User').catch((e) => flat(e.message)), disabled: sql(app, `select disabled from users where username='${S.x}di'`).trim(), ...(await both())}));
        await step('"Saved" saved for another change', async () => { const w = await K.edit(await K.open(S.x), 'Saved'); if (isOMP) await w.type('subtitle[en]', 'Another change'); else await w.type('abbrev[en]', 'SVE'); const s = await K.save('x-saved-meanwhile', true); return {save: s, ...(await both())}; });
        await step('the account enabled', async () => ({asks: await K.userAction(S.x, `${S.x}di@`, 'Enable User').catch((e) => flat(e.message)), disabled: sql(app, `select disabled from users where username='${S.x}di'`).trim(), ...(await both())}));
    });

    // ================================================================== single: 3.5's A16
    await part('single', async (step) => {
        const start = async (label, png) => { await page.locator('h1').first().waitFor(); await idle(page); await sleep(900); const o = await page.evaluate(() => { const t = (s) => (s || '').replace(/\s+/g, ' ').trim(); const vis = (e) => e.getClientRects().length > 0; const m = document.querySelector('main') || document.body; return {choices: [...m.querySelectorAll('input[name=sectionId][type=radio]')].filter(vis).map((e) => `${e.checked ? 'x' : '-'} ${t((e.closest('label') || e.parentElement).innerText)}`), fields: [...m.querySelectorAll('.pkpFormField')].filter(vis).map((f) => t(f.innerText).slice(0, 110)), policies: (t(m.innerText).match(/(Solo|Gone|One|Staffonly|Section default|Main) policy/g) || [])}; }); await K.snap(label, o, png); return o; };
        const about = async (c, label) => { await K.go(K.at(S[c], '/about/submissions')); const o = await page.locator('.section_policy').allInnerTexts(); await K.snap(label, o); return o.map((x) => flat(x, 160)); };
        for (const [c, who] of [['g', 'au'], ['g', 'rd'], ['g', 'se'], ['g', 'mg'], ['k', 'au'], ['k', 'se'], ['k', 'mg'], ['n', 'au'], ['n', 'mg']]) await step(`${{g: 'one open, one inactive', k: 'one open, one for editors', n: 'a new journal\'s first section'}[c]}: ${who}`, async () => {
            await K.as(user(c, who), S[c]); const o = {submissionsPage: await about(c, `q-${c}-${who}-about`)}; await K.go(K.at(S[c], '/submission')); o.form = await start(`q-${c}-${who}-form`, who === 'au');
            for (const n of ['Onlyone', 'Staffonly']) if (o.form.choices.some((x) => x.includes(n))) { await page.getByRole('radio', {name: n, exact: true}).check(); await sleep(600); o[`picked ${n}`] = (await start(`q-${c}-${who}-picked-${n}`, true)).policies; } return o;
        });
        await step('begun: the wizard\'s steps', async () => { await K.as(user('g', 'au'), S.g); await K.go(K.at(S.g, '/submission')); await page.waitForFunction(() => window.tinymce?.get('startSubmission-title-control')?.initialized, null, {timeout: T}); await page.frameLocator('#startSubmission-title-control_ifr').locator('body').click(); await page.keyboard.type('IK2 begun with one section'); for (const b of await page.locator('main input[type=checkbox]').all()) if (await b.isVisible()) await b.check(); await page.getByRole('button', {name: 'Begin Submission'}).click(); await page.waitForURL(/[?&]id=\d+/, {timeout: 45_000}); await idle(page); const o = {policyOnSteps: {}}; for (let i = 0; i < 6; i++) { const x = flat(await page.locator('main').innerText(), 9000); o.policyOnSteps[i] = /Solo policy/.test(x); const c = page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}); if (!(await c.count())) break; await c.click(); await sleep(1500); await idle(page); } return o; });
    });

    // ================================================================== closed: Rule 5a, the press too
    await part('closed', async (step) => {
        const draft = async (k, label) => { await K.as(user('c', k), S.c); const http = await K.wizard(S.c, S.subs[`c${k}`].id); const o = {http, h1: flat(await page.locator('h1').first().innerText().catch(() => null)), text: flat(await page.locator('main, .pkp_structure_main, body').first().innerText().catch(() => ''), 420)}; await K.snap(`c-${label}-${k}`, o, true); return o; };
        const press = async () => { await K.as(user('c', 'mg'), S.c); const t = await K.open(S.c); await t.confirm(await t.pressInactive('Ready')); return K.rows(); };
        await step('active: Author', () => draft('au', 'active')); await step('made inactive', press); for (const k of ['au', 'se', 'mg']) await step(`inactive: ${k}`, () => draft(k, 'inactive')); await step('made active', press); await step('active again: Author', () => draft('au', 'again'));
    });

    // ================================================================== versions: Rule 7a, 7c
    await part('versions', async (step) => {
        await K.as(user('v', 'mg'), S.v); const name = isOMP ? 'seriesId' : 'sectionId'; const ENTRY = isOJS ? 'Publication Settings' : isOMP ? 'Catalog Entry' : /^Preprint Entry$/i; const wf = () => page.locator('[role=dialog]:visible').first(); const sel = () => wf().locator(`select[name="${name}"]`).first(); const id = S.subs.vi.id;
        const del = async (label) => { const t = await K.open(S.v); await screen(page).catch(() => {}); const w = await t.openDelete('Iota'); await t.confirm(w); await sleep(1200); const s = await K.snap(label, {rows: await K.rows()}, true); const atOnce = await K.rows(); await K.open(S.v); return {notices: s.notices, atOnce, reloaded: await K.rows()}; };
        const versions = () => sql(app, `select p.publication_id||' '||coalesce(x.setting_value,'-')||' status '||p.status from publications p left join ${isOMP ? "series_settings x on x.series_id=p.series_id" : "section_settings x on x.section_id=p.section_id"} and x.setting_name='title' and x.locale='en' where p.submission_id=${id} order by 1`).trim().split('\n');
        const move = async (pub, label) => {
            await K.workflow(S.v, id, `publication_${pub}_${isOMP ? 'catalogEntry' : isOPS ? 'preprintEntry' : 'issue'}`); const link = wf().getByRole('navigation').getByRole('link', {name: ENTRY}); if (!(await sel().count()) && (await link.count())) { await link.last().click(); await sleep(1500); } await sel().waitFor({timeout: T}); await idle(page); const o = {address: rel(page.url()), was: await sel().evaluate((s) => s.options[s.selectedIndex]?.text.trim()), off: await sel().isDisabled()};
            const f = sel().locator('xpath=ancestor::form[1]'); await sel().selectOption({label: 'Main'}); const b = f.getByRole('button', {name: 'Save', exact: true}).last(); o.saveOff = await b.isDisabled().catch(() => 'no Save'); if (o.saveOff !== false) { await K.snap(label, o, true); return o; }
            const w = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null); await b.click(); const r = await w; await sleep(1500); await idle(page); o.answer = r && r.status(); o.errors = await f.locator('.pkpFieldError').allInnerTexts(); const s = await K.snap(label, o, true); o.notices = s.notices; o.stored = versions(); return o;
        };
        await step('one version in it', () => del('v-delete-1'));
        await step('a new version made', async () => {
            await K.workflow(S.v, id); const link = wf().getByRole('navigation').getByRole('link', {name: 'Create New Version', exact: true}); if (!(await link.isVisible().catch(() => false))) await wf().getByRole('navigation').getByRole('link', {name: isOPS ? 'Preprint' : 'Publication', exact: true}).click(); await link.click(); const d = page.getByRole('dialog').filter({hasText: 'Which version should metadata be copied from?'}); await d.waitFor(); await sleep(2500);
            const o = {window: flat(await d.innerText(), 400)}; for (const s of await d.locator('select').all()) { const v = await s.inputValue(); if (!v) { const op = await s.locator('option').evaluateAll((e) => e.map((x) => x.value).filter(Boolean)); if (op.length) await s.selectOption(op[0]); } } await K.snap('v-new-version', o, true); await d.getByRole('button', {name: 'Confirm', exact: true}).click(); await sleep(4000); await idle(page); o.versions = versions(); S.vp = o.versions.map((x) => Number(x.split(' ')[0])); save(); return o;
        });
        await step('the new version moved', () => move(S.vp[1], 'v-moved-2')); await step('the older version still in it', () => del('v-delete-2')); await step('the older version moved', () => move(S.vp[0], 'v-moved-1')); await step('no version in it', () => del('v-delete-3'));
    });

    // ================================================================== words: Fields "Word Count", A2, Settings 4
    await part('words', async (step) => {
        await K.as(user('a', 'mg'), S.a);
        for (const v of ['5,000', '5.7', '12 words', 'many', ' 7', '-5', '1e3', '', '0']) await step(`typed "${v}"`, async () => { const w = await K.edit(await K.open(S.a), 'Typed'); await w.type('wordCount', v); const s = await K.save(`w-typed-${v.replace(/\W+/g, '_')}`); await K.edit(await K.open(S.a), 'Typed'); const kept = (await K.form()).values.wordCount; await K.snap(`w-kept-${v.replace(/\W+/g, '_')}`, {kept}); await K.cancel(); return {answer: s.answer, open: s.open, notices: s.notices, kept}; });
        for (const [title, n, opt] of [['Negative', '-5'], ['Negative Optional', '-5', true], ['Words', '5']]) await step(`"${title}" set`, async () => { const w = await K.edit(await K.open(S.a), title); await w.type('wordCount', n); if (opt) await w.box('abstractsNotRequired').check(); const s = await K.save(`w-set-${title.replace(/\W+/g, '_')}`); await K.edit(await K.open(S.a), title); const f = (await K.form()).values; await K.cancel(); return {notices: s.notices, wordCount: f.wordCount, notRequired: f.abstractsNotRequired}; });
        const read = async (k, change, submit) => { await K.as(user('a', 'au'), S.a); await K.wizard(S.a, S.subs[k].id); await K.toDetails(); const o = {}; if (change !== undefined) await K.typeAbstract(change); const count = page.locator('.pkpFormField--richTextarea__wordLimit:visible'); o.details = (await count.allInnerTexts()).map((x) => flat(x)); await K.snap(`w-${k}-details${change === undefined ? '' : '-typed'}`, o, true); Object.assign(o, await K.toReview(S.subs[k].id)); await K.snap(`w-${k}-review${change === undefined ? '' : '-typed'}`, o, true); if (submit && o.submit === 'enabled') o.submitted = await K.submit().catch((e) => flat(e.message, 200)); return o; };
        await step('limit 5: six words', () => read('ad6')); await step('limit 5: five words', () => read('ad5')); await step('limit 5: typed to eight', () => read('ad5', words(8))); await step('limit 0: six words', () => read('ap6'));
        await step('limit -5, an abstract asked for: three words', () => read('an3')); await step('limit -5, an abstract asked for: none', () => read('an0', ''));
        await step('limit -5, none asked for: three words', () => read('ao3')); await step('limit -5, none asked for: none, submitted', () => read('ao0', '', true));
        await step('the submitted one on "Title & Abstract"', async () => { await K.as(user('a', 'mg'), S.a); await K.workflow(S.a, S.subs.ao0.id, `publication_${S.subs.ao0.pub}_titleAbstract`); await page.waitForFunction(() => window.tinymce?.get().some((x) => /titleAbstract-abstract-control/.test(x.id) && x.initialized), null, {timeout: 20_000}).catch(() => {}); const d = page.locator('[role=dialog]:visible').first(); const o = {count: (await d.locator('.pkpFormField--richTextarea__wordLimit').allInnerTexts()).map((x) => flat(x))}; const w = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 12_000}).catch(() => null); await d.getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w; await sleep(1200); o.answer = r && `${r.status()} ${r.status() >= 400 ? flat(await r.text(), 260) : ''}`; o.errors = (await d.locator('.pkpFieldError').allInnerTexts()).map((x) => flat(x)); await K.snap('w-title-abstract', o, true); return o; });
    });

    // ================================================================== counter: "Word Count: {n}/{limit}" over a saved abstract, at once and on a slow computer
    await part('counter', async (step) => {
        const line = async () => (await page.locator('.pkpFormField--richTextarea__wordLimit:visible').allInnerTexts()).map((x) => flat(x)); const cdp = await page.context().newCDPSession(page); const slow = (rate) => cdp.send('Emulation.setCPUThrottlingRate', {rate});
        const look = async (label) => { const o = {}; for (const s of [3, 12]) { await sleep(s * 1000); o[`after ${s} s more`] = await line(); } await K.snap(label, o, true); return o; };
        for (const rate of [1, 6]) for (const n of [1, 2, 3]) await step(`the wizard's "Details", computer ${rate} times slower, ${n}`, async () => {
            await K.as(user('a', 'au'), S.a); await slow(rate); await K.wizard(S.a, S.subs.ad6.id); await K.toDetails(); const o = await look(`w-counter-${rate}-${n}`); await slow(1);
            await page.locator('#titleAbstract-abstract-control-en_ifr').contentFrame().locator('body').click(); await page.keyboard.press('Control+End'); await page.keyboard.type(' x'); await sleep(1500); o['a word typed'] = await line(); return o;
        });
    });

    // ================================================================== cover {OMP}: OMP3, OMP10, OMP11; 3.5's category A34; U63 A6; U09 A19
    await part('cover', async (step) => {
        await K.as(user('w', 'mg'), S.w); const f = (n, b) => { const p = outFile(n); fs.writeFileSync(p, b); return p; }; const png = path.join(FILES, 'profile-image-400.png'); const small = f('sound.png', SMALL), bad = f('damaged.png', DAMAGED), gif = f('refused.gif', GIF), svg = f('cover.svg', SVG), text = path.join(FILES, 'not-an-image.png');
        const cover = async (title) => { await K.edit(await K.open(S.w), title); const r = await K.form(); await K.snap(`r-${title}-reopened`, r, true); await K.cancel(); return {cover: r.cover, subtitle: r.values['subtitle[en]']}; };
        const made = async (title, p, file) => { const w = await K.add(await K.open(S.w)); await w.type('title[en]', title); await w.box('path').fill(p); const up = file ? await K.upload(file) : null; const s = await K.save(`r-add-${p}`, true); if (s.open) await K.cancel(); return {upload: up, save: s}; };
        const pub = async (p) => { const r = await K.go(K.at(S.w, `/catalog/series/${p}`)); const o = {status: r, pictures: await page.locator('.cover img, .series_image img, img[src*="series"]').evaluateAll((e) => e.map((i) => ({src: i.getAttribute('src').replace(/^https?:\/\/[^/]+/, ''), width: i.naturalWidth})))}; await K.snap(`r-public-${p}`, o, true); return o; };
        await step('three series for it', async () => ({one: (await made('Cover One', 'cone')).save.notices, two: (await made('Cover Two', 'ctwo', png)).save.notices, two2: await cover('Cover Two')}));
        for (const [title, start] of [['Cover One', 'no cover'], ['Cover Two', 'a cover']]) await step(`a picture, then a refused GIF, "Save" (${start})`, async () => { const w = await K.edit(await K.open(S.w), title); const o = {picture: await K.upload(small), refused: await K.upload(gif)}; await K.snap(`r-refused-${start.replace(' ', '-')}`, o, true); await w.type('subtitle[en]', 'After the GIF'); o.save = await K.save(`r-refused-${start.replace(' ', '-')}-saved`, true); o.after = await cover(title); return o; });
        await step('a refused GIF alone, "Save"', async () => { await made('Cover Three', 'cthree'); const w = await K.edit(await K.open(S.w), 'Cover Three'); const o = {refused: await K.upload(gif)}; await w.type('subtitle[en]', 'Only a GIF'); o.save = await K.save('r-gif-only', true); o.after = await cover('Cover Three'); return o; });
        for (const [k, file] of [['a text file named .png', text], ['an SVG', svg]]) await step(k, async () => { const w = await K.edit(await K.open(S.w), 'Cover Three'); await w.type('subtitle[en]', `With ${k}`); const o = {upload: await K.upload(file)}; o.save = await K.save(`r-${k.replace(/\W+/g, '-')}`, true); o.cancel = await K.cancel(); o.after = await cover('Cover Three'); return o; });
        await step('a damaged PNG in "Add Series"', async () => { const o = {first: await made('Broken New', 'brokennew', bad)}; o.rowsAtOnce = await K.rows(); const w = await K.add(K.tab(S.w)); await w.type('title[en]', 'Broken New'); await w.box('path').fill('brokennew'); o.second = await K.save('r-add-again', true); await K.cancel(); await K.open(S.w); o.rows = await K.rows(); o.reopened = await cover('Broken New'); return o; });
        await step('the "Confirm" window left open, then Escape', async () => {
            const o = {made: (await made('Stale One', 'stale', png)).save.notices}; await K.edit(await K.open(S.w), 'Stale One'); const p2 = await page.context().newPage(); p2.setDefaultTimeout(T); const K2 = kit(p2, app); await K2.edit(await K2.open(S.w), 'Stale One'); await p2.locator('#coverImagePreview a').first().click(); await sleep(1000); await p2.locator('[role=dialog]:visible').last().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2000); await p2.close();
            K.taken(); await page.locator('#coverImagePreview a').first().click(); await sleep(1000); const win = () => page.locator('[role=dialog]:visible').last(); o.asks = flat(await win().innerText()); await win().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2200); o.message = K.taken(); const state = async () => ({windows: await page.locator('[role=dialog]').evaluateAll((e) => e.filter((x) => x.offsetHeight && !x.querySelector('form#seriesForm')).map((x) => ({text: x.innerText.replace(/\s+/g, ' ').trim().slice(0, 140), buttons: [...x.querySelectorAll('button')].map((b) => `${b.innerText.trim()}${b.disabled ? ' (greyed)' : ''}`)}))), series: await K.form().then((x) => ({open: x.open, cover: x.cover}))});
            o.after = await state(); await K.snap('r-confirm-left', o, true); await page.keyboard.press('Escape'); await sleep(1500); o.asked = K.taken(); o.afterEscape = await state(); await K.snap('r-confirm-escape', o, true); if ((o.afterEscape.windows || []).length) { await win().getByRole('button', {name: 'Cancel', exact: true}).click({force: true, timeout: 4000}).catch((e) => { o.cancelPress = flat(e.message, 120); }); await sleep(1200); o.afterCancel = await state(); } await K.open(S.w); return o;
        });
        await step('a picture alone chosen, the back arrow', async () => { const w = await K.edit(await K.open(S.w), 'Cover One'); await K.upload(png); K.taken(); await K.exits['the back arrow'](w); await sleep(1300); return {asked: K.taken(), open: (await K.form()).open, after: await cover('Cover One')}; });
        await step('the Tab key through the window', async () => { const w = await K.edit(await K.open(S.w), 'Cover One'); await w.closeButton().focus(); const stops = []; for (let i = 0; i < 45; i++) { await page.keyboard.press('Tab'); stops.push(await page.evaluate(() => { const e = document.activeElement; const l = e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`); return `${e.tagName.toLowerCase()} ${(e.getAttribute('aria-label') || l?.innerText || e.innerText || e.name || e.title || '').replace(/\s+/g, ' ').trim().slice(0, 60)}`; })); } const o = {stops, uploadStops: stops.filter((x) => /upload/i.test(x)), button: await page.locator('form#seriesForm .pkpUploaderButton, form#seriesForm .pkp_controller_fileUpload button').evaluateAll((e) => e.map((x) => `${x.tagName} "${x.innerText.trim()}" tabindex=${x.getAttribute('tabindex')}`))}; await K.snap('r-tab-key', o, true); await loc(page, 'series window: "Upload File"', page.locator('form#seriesForm .pkpUploaderButton')); await K.cancel(); return o; });
        await step('the public pages', async () => ({one: await pub('cone'), two: await pub('ctwo'), broken: await pub('brokennew')}));
    });

    // ================================================================== api {OJS}: Rule 17a
    await part('api', async (step) => {
        await K.as(user('m', 'mg'), S.m); await K.go(K.at(S.m, '/dashboard/editorial'));
        for (const q of ['', '?count=1', '?count=100', '?count=101', '?count=-1', '?count=-7', '?count=0', '?count=many', '?offset=100', '?offset=-1', '?count=-1&offset=5']) await step(q || 'no number', async () => { const r = await apiAs(page, 'GET', `sections${q}`); const j = await r.json().catch(() => null); record(`i-${q.replace(/\W+/g, '_')}`, {status: r.status(), body: j}); return {status: r.status(), given: j?.items?.length, itemsMax: j?.itemsMax, first: j?.items?.[0]?.title?.en, last: j?.items?.at(-1)?.title?.en, ...(j?.items ? {} : {body: flat(JSON.stringify(j), 200)})}; });
    });

    // ================================================================== type {OPS}: OPS2
    await part('type', async (step) => {
        await K.as(user('v', 'mg'), S.v); const hits = []; const read = []; const jobs = []; page.on('response', (r) => { if (/\/api\/v1\//.test(r.url())) jobs.push(r.text().then((x) => { read.push(rel(r.url()).split('?')[0]); if (x.includes(TYPE)) hits.push(rel(r.url())); }).catch(() => {})); });
        await step('the words saved', async () => { const w = await K.edit(await K.open(S.v), 'Main'); await w.type('identifyType[en]', TYPE); const s = await K.save('t-saved'); await K.edit(await K.open(S.v), 'Main'); const f = (await K.form()).values; await K.cancel(); return {notices: s.notices, kept: f['identifyType[en]']}; });
        await step('the manager\'s screens', async () => { const id = S.subs.vi.id; await K.go(K.at(S.v, '/dashboard/editorial')); for (const p of ['titleAbstract', 'issue', 'metadata']) await K.workflow(S.v, id, `publication_${S.subs.vi.pub}_${p}`); await K.go(K.at(S.v, '/management/settings/context')); await K.go(K.at(S.v, '/stats/publications/publications')); await K.go(K.at(S.v, '/dois')); await Promise.all(jobs); return {answersRead: [...new Set(read)], withTheWords: hits}; });
        await step('typed addresses', async () => { const o = {}; await K.go(K.at(S.v, '/dashboard/editorial')); const sid = sql(app, `select section_id from publications where publication_id=${S.subs.vi.pub}`).trim(); for (const a of ['sections', `sections/${sid}`, `submissions/${S.subs.vi.id}`, `submissions/${S.subs.vi.id}/publications/${S.subs.vi.pub}`]) { const r = await apiAs(page, 'GET', a); const x = await r.text(); o[a.replace(/\d+/g, 'n')] = `${r.status()} words: ${x.includes(TYPE)} ${r.status() >= 400 ? flat(x, 120) : ''}`; } return o; });
    });

    // ================================================================== paths {OPS}: OPS3
    const publicPage = async (c, p, label) => { const r = await K.go(K.at(S[c], p)); const o = await page.evaluate(() => { const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const a = document.querySelector('.cmp_pagination'); return {h1: t(document.querySelector('h1')), items: [...document.querySelectorAll('.obj_preprint_summary .title')].map(t), empty: t(document.querySelector('.section_empty')), pager: t(a), next: a?.querySelector('a.next')?.getAttribute('href')?.replace(/^https?:\/\/[^/]+/, '') || null}; }); await K.snap(label, o, true); return {status: r, ...o}; };
    await part('paths', async (step) => {
        const made = [['Spaced', 'SPC', 'a b'], ['Accented', 'ACC', 'été'], ['Slashed', 'SLS', 'a/b'], ['Mixed', 'MIX', 'a b/c'], ['Two Spaces', 'TSP', 'c d e'], ['Ampersand', 'AMP', 'q&a'], ['Question', 'QUE', 'why?']];
        await step('made on screen', async () => { await K.as(user('p', 'mg'), S.p); const o = {}; for (const [t, a, p] of made) { const w = await K.add(await K.open(S.p)); await w.type('title[en]', t); await w.type('abbrev[en]', a); await w.box('path').fill(p); const s = await K.save(`p-made-${a}`); o[t] = {notices: s.notices, open: s.open}; if (s.open) await K.cancel(); await sub('p', `p${a}`, 'au', {title: `IK2 In ${t}`, section: a, published: true, datePublished: '2024-02-02'}); } return o; });
        await step('their pages, a visitor', async () => { await K.visitor(); const o = {}; for (const p of ['pre', 'a b', 'a%20b', 'a+b', 'été', 'a/b', 'a%2Fb', 'a b/c', 'c d e', 'q&a', 'why?', 'why%3F']) o[p] = await publicPage('p', `/preprints/section/${p}`, `p-page-${encodeURIComponent(p).replace(/\W/g, '_')}`); return o; });
    });
    await part('archive', async (step) => { // OPS5
        await K.visitor(); for (const p of ['', '/index/1', '/index/2', '/index/3', '/index/4', '/index/x', '/index/0', '/index/-1', '/index/1x']) await step(p || 'the menu\'s own address', async () => { const l = `a-${p.replace(/\W+/g, '_')}`; const o = await publicPage('r', `/preprints${p}`, l); const n = page.locator('.cmp_pagination a.next'); if (await n.count()) { await n.click(); await page.waitForLoadState('load'); await idle(page); o.next = {url: rel(page.url()), h1: flat(await page.locator('h1').first().innerText()), items: await page.locator('.obj_preprint_summary .title').allInnerTexts().then((x) => x.map((y) => flat(y)))}; } return o; });
    });
    await close();

    // ================================================================== copy: Rule 8 on the first context, in a copy of the install
    if (PARTS.includes('copy')) {
        const own = await ownServer(app); const O = own.app; const {request} = require('@playwright/test'); const api = new PkpApi(await request.newContext({baseURL: O.baseURL, extraHTTPHeaders: {'X-Test-Key': app.testApiKey}, timeout: 90_000}));
        const b = await launch(O); const Q = kit(b.page, O); const PK = app.contextPath; const cp = async (name, fn) => { PARTS.push(name); await mkPart(Q)(name, fn); }; b.page.setDefaultTimeout(T);
        try {
            const mail = (k) => `${k}@mail.test`; const people = {maya: mail('manager.maya'), diana: mail('editor.diana'), ana: mail('sectioneditor.ana'), omar: mail('sectioneditor.omar'), ravi: mail('sectioneditor.ravi'), rita: mail('assistant.rita'), alex: mail('author.alex')};
            const first = isOJS ? ['ART', 'Articles'] : isOMP ? ['monographs', 'Monographs'] : ['PRE', 'Preprints'];
            const arrive = async (label) => { const r = await api.createSubmission({tag: tag('ik2arr'), context: PK, submitter: 'author.alex', title: `IK2 Arriving ${label}`, abstract: words(4), submitted: false, ...withFile, ...(isOMP ? {series: first[0]} : {section: first[0]})}); const from = new Date(Date.now() - 1000); await Q.as('author.alex', PK); await Q.wizard(PK, r.submissionId); const o = await Q.toReview(r.submissionId); if (o.submit !== 'enabled') return o; const done = await Q.submit(); const m = await Q.inbox(people, from); await Q.as('manager.maya', PK); return {done, participants: await Q.participants(PK, r.submissionId, `y-${label.replace(/\W+/g, '-')}`), mail: m}; };
            const setBoxes = async (names) => { const w = await Q.edit(await Q.open(PK), first[1]); for (const c of await w.assignmentBoxes().all()) { const n = await c.evaluate((e) => e.closest('label').innerText.replace(/\s+/g, ' ').trim()); await c.setChecked(names.some((x) => n.includes(x))); } const s = await Q.save('y-boxes', true); await Q.open(PK); return {notices: s.notices, rows: await Q.rows()}; };
            const read = async (l) => { const t = await Q.open(PK); const rows = await Q.rows(); await Q.edit(t, first[1]); const f = await Q.form(); await Q.snap(l, f, true); await Q.cancel(); return {rows, boxes: f.assignments}; };
            await cp('copy: as seeded', async (step) => { await Q.as('manager.maya', PK); await step('the table and the window', () => read('y-seeded')); await step('a submission arrives', () => arrive('as seeded')); });
            if (!isOPS) await cp('copy: a Funding coordinator alone', async (step) => { await Q.as('manager.maya', PK); await step('ticked', () => setBoxes(['as Funding coordinator'])); await step('a submission arrives', () => arrive('funding alone')); await step('the manager\'s "Tasks"', async () => { await Q.go(Q.at(PK, '/dashboard/editorial')); await b.page.getByRole('button', {name: /^Tasks/}).first().click(); await sleep(2500); const x = flat(await b.page.getByRole('dialog').last().innerText(), 900); await Q.snap('y-tasks', x, true); return x; }); });
            await cp('copy: a role ended', async (step) => {
                await Q.as('manager.maya', PK); await step('two ticked', () => setBoxes(['Ana ', 'Omar ']));
                await step('the role ended', async () => { const g = sql(O, `select ug.user_group_id from user_groups ug join ${app.contextTables.table} c on c.${app.contextTables.id}=ug.context_id where c.path='${PK}' and ug.role_id=65536 order by 1 limit 1`).trim(); sql(O, `insert into user_user_groups (user_group_id, user_id, date_start) select ${g}, user_id, now() - interval '1 day' from users where username='sectioneditor.ana'`); return Q.endRole(PK, 'sectioneditor.ana', SUBED); }); // a last role has no "Remove Role", so the copy gives Ana a second one
                await step('the table and the window', () => read('y-ended')); await step('a submission arrives, the section not saved', () => arrive('role ended')); await step('the section saved', async () => { await Q.as('manager.maya', PK); await Q.edit(await Q.open(PK), first[1]); const s = await Q.save('y-saved-after'); return {save: s.notices, ...(await read('y-after-save'))}; });
            });
        } finally { await b.close(); await api.dispose(); await own.close(); }
    }
    note(`[${app.name}] sections and series: SectionsTab/SectionWindow of SectionsPages.js drive both windows; the window's editors are ready when every textarea's TinyMCE is initialized; a press's uploader is "form#seriesForm input[type=file]"`);
});
