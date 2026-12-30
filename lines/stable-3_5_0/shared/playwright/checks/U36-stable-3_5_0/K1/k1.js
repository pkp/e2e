// U36 "Submission files" on stable-3_5_0: claim check chunk K1, the file lists and their row menus by role and stage,
// downloading, deleting, and what a preprint server has instead. Spec: lines/stable-3_5_0/docs/specs/U36-submission-files.md:
// Purpose; Actors but its "More Information" row's details and the "Files" panel's; Rules 1 to 4; register A2, A6, A7, A12,
// A13, A31, OPS1; the notes v1, v4, v5.
//
// Run (the version's fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U36-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U36-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 [PART=lists,roles] \
//       bin/app-lock.sh shared <app> -- node bin/probe.js <ojs|omp|ops> \
//       lines/stable-3_5_0/shared/playwright/checks/U36-stable-3_5_0/K1/k1.js
//   then PROBE_RUN=s2 (an independent run: `seed` makes its own scratch journal, press or server; `publicknowledge` is not touched).
//
// PART (comma list, default all, in this order; every part after `seed` reads outFile('state-<app>.json') of the same PROBE_RUN,
// and each is driven once per seed, since each changes its own submissions):
//   seed      the scratch contexts, accounts and submissions
//   lists     {OJS OMP} three kinds of file put on every list by the manager; an empty list; a revision's and a copy's number
//   roles     {OJS OMP} every stage of one submission as every role: lists, columns, controls, every row's menu; the unassigned
//   act       {OJS OMP} each role on a list of its own: upload, "Edit" saved, "More Information", a note, the name pressed, "Delete"
//   windows   {OJS OMP} the manager: "Edit" and "More Information" from every list; "Edit" left unsaved; "Delete"'s ways out
//   author    {OJS OMP} the Author's "Edit" and "Delete" on their own and somebody else's file; "Upload" on a round in every state
//   names     {OJS OMP} names with a space, with other signs, without an extension: the lists by role, both zips, "History", the
//             wizard's panel, a decision email
//   reviewer  {OJS OMP} the review file's name under the three review types, beside the Section Editor's
//   quick     {OJS OMP} the reviewer's "Review Files": two files pressed one after the other, and the page's script errors
//   delete    {OJS OMP} Rule 4: a file with copies on three lists, the last file of a list, an HTML file with a dependent file
//   langs     {OJS OMP} the zip's name in French (on the fleet) and in Russian (on the kit's ownServer)
//   wizard    a submission started as the Author: the steps in order, "Upload Files"; who may open a draft; "Components"
//   galley    {OJS OPS} the "Galleys" page's row menus by role, the name pressed, "Change File", an HTML galley's "Edit" and its
//             dependent file's "More Information"
//   reader    the reader's "Download" of a published PDF whose name has a space
//   ops       {OPS} the workflow by role and by the typed address of the other stages
//   own       {OPS} an HTML galley the Author added themselves: "Edit", its "Dependent Files", "Change File"; {OJS OMP} the
//             Author's "Upload" on the round of a submission that has reached Production
//   talk      {OPS} "Attached Files" of a new discussion by role: its upload window and the uploaded file's row menu
//   adminless {OJS OMP} the Site Administrator once their role in the journal is gone (last: it changes the scratch journal)
//
// Outputs in .reports/<feature>/<agent>/: facts-<part>-<run>-<app>.json (every read by step), <label>-<run>-<app>.json and .png
// (screen()), the kit's run record (the `ops` part's facts are facts-<run>-ops.json, the kit writing the app once). No assertions; a step that stopped has a "FAILED …" key in its facts. lib.js here is the
// only other file it reads.
const fs = require('fs');
const {forEachApp, signIn, idle, tag, outFile, loc, sql, launch, ownServer} = require('../../../probe');
const kit = require('./lib.js');

const ALL = ['seed', 'lists', 'roles', 'act', 'windows', 'author', 'names', 'reviewer', 'quick', 'delete', 'langs', 'wizard', 'galley', 'reader', 'ops', 'own', 'talk', 'adminless'];
const PARTS = process.env.PART && process.env.PART !== 'all' ? process.env.PART.split(',') : ALL;
const SUB = 'Submission Files', FFR = 'Files for Review', REV = 'Revisions Uploaded', DRAFT = 'Draft Files', COPY = 'Copyedited Files', PROD = 'Production Ready Files';
const PLAIN = 'Plainfigure.pdf', SPACE = 'Figure renamed.pdf', OTHER = 'Été 1+2 (a) & b.pdf';

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const K = kit(app); const {flat, whole, fact, step, snap, settle, open, ed, mine, as, read} = K;
    const on = (p) => PARTS.includes(p) && (isOPS ? ['seed', 'wizard', 'galley', 'reader', 'ops', 'own', 'talk'].includes(p) : !['ops', 'talk'].includes(p) && !(isOMP && p === 'galley'));
    const part = async (p, fn) => { if (on(p)) await K.part(p, fn); };
    const stateFile = outFile(`state-${app.name}.json`);
    let S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : null;
    const save = () => fs.writeFileSync(stateFile, JSON.stringify(S, null, 2));
    const pagesOf = (f) => require(`${K.LINE}/shared/playwright/pages/${f}`);
    const TEAM = ['admin', 'mgr', 'ed', 'pe', 'pe2', 'se', ...(isOJS ? ['ge'] : []), 'fu', 'ce', 'mk', 'de', 'ix', 'le', 'pr'];

    // ================================================================================================ seed
    if (on('seed') && !S) {
        const t = tag('u36vk1');
        const P = isOPS
            ? [['mgr', 'Mira', 'Manager', 'manager'], ['mod', 'Mo', 'Moderator', 'sectionEditor'], ['mod2', 'Max', 'Freemoderator', 'sectionEditor'], ['au', 'Ava', 'Author', 'author'], ['rd', 'Rex', 'Reader', 'reader']]
            : [['mgr', 'Mira', 'Manager', 'manager'], ['ed', 'Edda', 'Editor', 'editor'], ['pe', 'Pat', 'Freeproduction', 'productionEditor'], ['pe2', 'Per', 'Production', 'productionEditor'], ['se', 'Sid', 'Section', 'sectionEditor'], ['se2', 'Sol', 'Freesection', 'sectionEditor'],
                ...(isOJS ? [['ge', 'Gus', 'Guest', 'guestEditor'], ['ge2', 'Gil', 'Freeguest', 'guestEditor']] : []), ['fu', 'Fay', 'Funding', 'funding'], ['fu2', 'Fio', 'Freefunding', 'funding'], ['ce', 'Cora', 'Copyeditor', 'copyeditor'], ['mk', 'Mark', 'Marketing', 'marketing'],
                ['de', 'Dee', 'Designer', 'designer'], ['ix', 'Ida', 'Indexer', 'indexer'], ['le', 'Leo', 'Layout', 'layoutEditor'], ['pr', 'Pia', 'Proof', 'proofreader'], ['au', 'Ava', 'Author', 'author'], ['au2', 'Abe', 'Otherauthor', 'author'], ['rv', 'Rowan', 'Reviewer', 'externalReviewer'], ['rd', 'Rex', 'Reader', 'reader']];
        const sections = isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {};
        const ctx = await app.api.createContext({tag: t, context: {name: `U36 K1 ${t}`, acronym: 'KONE', contactName: 'K1 Contact', contactEmail: `${t}contact@mail.test`, ...(isOPS ? {} : {supportedLocales: ['en', 'fr_CA']})},
            users: P.map(([k, givenName, familyName, role]) => ({username: `${t}${k}`, givenName, familyName, roles: [role]})), ...sections});
        S = {tag: t, path: ctx.path || t, id: ctx.contextId, users: Object.fromEntries(P.map(([k]) => [k, `${t}${k}`])), subs: {}, others: {}};
        const u = S.users, role = Object.fromEntries(P.map(([k, , , r]) => [k, r])), p = (k, more) => ({username: u[k], role: role[k], ...more});
        const sub = async (k, spec, cp) => {
            try { const r = await app.api.createSubmission({tag: `${t}${k}`, context: cp || S.path, submitter: u.au, title: `${k} paper ${t}`, ...spec}); S.subs[k] = {id: r.submissionId, pub: r.publicationId, rounds: r.reviewRounds || [], ras: r.reviewAssignments || [], path: cp || S.path}; }
            catch (e) { S.subs[k] = {error: String(e.message).slice(0, 700)}; console.log(`[seed ${k} FAILED]`, S.subs[k].error); }
            save();
        };
        if (isOPS) {
            const g = {galleys: [{label: 'PDF', file: 'preprint.pdf'}, {label: 'HTML', file: 'preprint.html'}, {label: 'Remote', urlRemote: 'https://example.org/preprint'}]};
            await sub('P', {participants: [p('mod')], ...g}); await sub('DR', {submitted: false, galleys: [{label: 'PDF', file: 'preprint.pdf'}]}); await sub('PUB', {published: true, galleys: [{label: 'PDF', file: 'preprint.pdf'}]});
            const c2 = await app.api.createContext({tag: `${t}b`, context: {name: `U36 K1 locked ${t}`}, roles: {author: {permitMetadataEdit: false}}, users: [{username: u.mgr, roles: ['manager']}, {username: u.au, roles: ['author']}], ...sections});
            S.others.locked = c2.path || `${t}b`; await sub('LK', g, S.others.locked);
        } else {
            const team = [...(isOJS ? [p('ge')] : []), ...['se', 'fu', 'ce', 'mk', 'de', 'ix', 'le', 'pr', 'pe2'].map((k) => p(k))];
            const three = [{file: 'article.pdf'}, {file: 'article.docx'}, {file: 'notes.md', uploader: u.se}];
            const round = {files: [{file: 'article.pdf'}, {file: 'article.docx'}, {file: 'notes.md'}]};
            const ext = isOMP ? ['skipInternalReview'] : ['sendExternalReview'], R1 = [{files: [{file: 'article.pdf'}]}];
            const full = {decisions: [...(isOMP ? ['sendInternalReview', 'sendExternalReview'] : ext), 'accept', 'sendToProduction'], files: [...three, ...['article.pdf', 'article.docx', 'notes.md'].map((file) => ({file, list: 'productionReady'}))], reviewRounds: isOMP ? [{stage: 'internal', ...round}, {stage: 'external', ...round}] : [round], participants: team};
            await sub('T', full); await sub('A', full);
            await sub('E', {participants: [p('se')]}); await sub('X', {files: [{file: 'article.pdf'}]});
            await sub('AS', {files: three, participants: [p('se')]});
            const rounds = {RN: ext, RR: [...ext, 'requestRevisions'], RS: [...ext, 'resubmit'], RA: [...ext, 'accept'], RD: [...ext, 'decline'], RW: [...ext, 'newExternalReviewRound'], RP: [...ext, 'requestRevisions', 'newExternalReviewRound']};
            for (const [k, decisions] of Object.entries(rounds)) await sub(k, {decisions, files: [{file: 'article.pdf'}], reviewRounds: R1, participants: [p('se')]});
            if (isOMP) for (const [k, decisions] of Object.entries({IN: ['sendInternalReview'], IR: ['sendInternalReview', 'requestRevisionsInternal'], IA: ['sendInternalReview', 'acceptFromInternal'], IE: ['sendInternalReview', 'sendExternalReview']})) await sub(k, {decisions, files: [{file: 'article.pdf'}], reviewRounds: [{stage: 'internal', files: [{file: 'article.pdf'}]}], participants: [p('se')]});
            await sub('N', {files: [{file: 'article.pdf'}, {file: 'notes.md'}], participants: [p('se')]});
            await sub('D', {decisions: [...ext, 'accept'], files: [{file: 'article.pdf'}, {file: 'notes.md'}, {file: 'article.html'}], reviewRounds: [{files: [{file: 'article.docx'}]}], participants: [p('se')]});
            await sub('DR', {submitted: false, files: [{file: 'article.pdf'}], participants: [p('se')]}); await sub('DX', {submitted: false});
            await sub('PUB', {published: true, ...(isOMP ? {publicationFormats: [{name: 'PDF', file: 'article.pdf'}]} : {galleys: [{label: 'PDF', file: 'article.pdf'}]})});
            if (isOJS) await sub('G', {decisions: ['skipExternalReview', 'sendToProduction'], participants: [p('se'), p('ge'), p('le')], galleys: [{label: 'PDF', file: 'article.pdf'}, {label: 'HTML', file: 'article.html'}, {label: 'Remote', urlRemote: 'https://example.org/article'}]});
            // the three review types, a journal or press each (the type comes from the context's default)
            const rev = {decisions: ext, reviewRounds: [{files: [{file: 'article.pdf'}, {file: 'notes.md'}], reviewers: [{username: u.rv, status: 'accepted'}]}], participants: [p('se')]};
            await sub('V0', rev);
            for (const [k, defaultReviewMode] of [['V1', 'anonymous'], ['V2', 'open']]) {
                const c = await app.api.createContext({tag: `${t}${k.toLowerCase()}`, context: {name: `U36 K1 ${defaultReviewMode} ${t}`, acronym: 'KTWO'}, review: {defaultReviewMode}, users: [{username: u.se, roles: ['sectionEditor']}, {username: u.au, roles: ['author']}, {username: u.rv, roles: ['externalReviewer']}]});
                S.others[k] = c.path || `${t}${k.toLowerCase()}`; await sub(k, rev, S.others[k]);
            }
        }
        save(); console.log(`[seed ${app.name}]`, JSON.stringify(Object.fromEntries(Object.entries(S.subs).map(([k, v]) => [k, v.error ? 'FAILED' : v.id]))));
    }
    if (!S) { console.log('no state: run PART=seed first under this PROBE_RUN'); return; }
    K.S = S; const sub = S.subs;
    // The stages of a submission that has been through all of them: [name, menu key].
    const stages = (s) => [['Submission', 'workflow_1'], ...(isOMP ? [['Internal Review', K.roundKey(s, -1, 2)]] : []), ['Review', K.roundKey(s)], ['Copyediting', 'workflow_4'], ['Production', 'workflow_5']];
    const brief = (r) => ({stage: r.stage, lists: Object.fromEntries(Object.entries(r.lists).filter(([l]) => !/Discussions/.test(l)).map(([l, x]) => [l, {above: x.above, below: x.below, rows: x.rows.length}])), ...(r.dialogs.length ? {dialogs: r.dialogs} : {}), ...(r.page ? {page: r.page} : {})});

    // ================================================================================================ lists
    await part('lists', async (page) => {
        await as(page, 'mgr');
        await step('empty lists', async () => { const r = await open(page, ed(sub.E.id, 'workflow_1'), {label: 'lists-empty'}); fact('"Submission Files" with no file', r.lists); });
        for (const k of ['T', 'A']) await step(`fill ${k}`, async () => {
            const s = sub[k];
            for (const n of ['rev.pdf', 'rev.docx', 'rev.md']) { await open(page, ed(s.id, K.roundKey(s))); await K.upload(page, REV, n); if (isOMP && n === 'rev.pdf') { await open(page, ed(s.id, K.roundKey(s, -1, 2))); await K.upload(page, REV, n); } }
            for (const [list, a] of [[DRAFT, 'draft'], [COPY, 'copyed']]) for (const e of ['pdf', 'docx', 'md']) { await open(page, ed(s.id, 'workflow_4')); await K.put(page, list, `${a}.${e}`); }
        });
        await step('every list', async () => { const out = {}; for (const [n, key] of stages(sub.T)) out[n] = (await open(page, ed(sub.T.id, key), {label: `lists-${n.replace(' ', '-')}`})).lists; fact('every list, as the manager', out); });
        await step('locators', async () => { await open(page, ed(sub.T.id, 'workflow_1')); await loc(page, '"Submission Files" table by its name', page.getByRole('table', {name: SUB, exact: true})); await loc(page, '"Submission Files" heading', page.getByRole('heading', {name: SUB, level: 3})); await loc(page, 'a row\'s "More Actions"', page.getByRole('row').filter({hasText: 'article.pdf'}).getByRole('button', {name: 'More Actions', exact: true})); await loc(page, '"Download All Files"', page.getByRole('button', {name: 'Download All Files', exact: true})); fact('"Submission Files" for a screen reader', await K.wrap(page, SUB).ariaSnapshot()); });
        await step('numbers', async () => {
            const at = () => open(page, ed(sub.D.id, 'workflow_1')); const a = K.rowsOf(await at(), SUB);
            await K.upload(page, SUB, 'notes2.md', {revise: 'notes.md'}); const b = K.rowsOf(await at(), SUB); await open(page, ed(sub.D.id, 'workflow_4')); const c = await K.copyInto(page, DRAFT, 'article.pdf'); await snap(page, 'lists-copy');
            fact('numbers: before, after a revision of notes.md, and article.pdf copied into "Draft Files"', {before: a, revised: b, draft: c});
        });
    });

    // ================================================================================================ roles
    await part('roles', async (page) => {
        for (const k of TEAM) await step(`role ${k}`, async () => {
            await as(page, k); const out = {};
            for (const [n, key] of stages(sub.T)) { const r = await open(page, ed(sub.T.id, key), {label: `roles-${k}-${n.replace(' ', '-')}`}); out[n] = {...brief(r), menus: r.dialogs.length ? undefined : await K.menus(page, r), actions: r.actions, asked: K.asks()}; }
            fact(`${k}`, out);
        });
        await step('role au', async () => {
            await as(page, 'au'); const out = {};
            for (const [n, key] of stages(sub.T)) { const r = await open(page, mine(sub.T.id, key), {label: `roles-au-${n.replace(' ', '-')}`}); out[n] = {...brief(r), headings: r.headings, text: r.text, menus: r.dialogs.length ? undefined : await K.menus(page, r), actions: r.actions}; }
            fact('au', out); const r = await open(page, ed(sub.T.id, 'workflow_1'), {label: 'roles-au-editorial-address'}); fact('au, the editorial address', brief(r));
            fact('au, a submission with no file', brief(await open(page, mine(sub.E.id, 'workflow_1'), {label: 'roles-au-empty'})));
        });
        for (const k of ['mgr', 'ed', 'pe', 'pe2', 'se2', ...(isOJS ? ['ge2'] : []), 'fu2', 'ce', 'le', 'au2', 'rv', 'rd']) await step(`unassigned ${k}`, async () => { await as(page, k); fact(`unassigned ${k}`, brief(await open(page, ed(sub.X.id, 'workflow_1'), {label: `roles-unassigned-${k}`}))); });
    });

    // ================================================================================================ act
    await part('act', async (page) => {
        const A = sub.A; const where = {ce: DRAFT, mk: DRAFT, pe2: PROD, de: PROD, ix: PROD, le: PROD, pr: PROD};
        const spot = {[SUB]: ['workflow_1', 'article.pdf'], [DRAFT]: ['workflow_4', 'draft.pdf'], [PROD]: ['workflow_5', 'article.pdf']};
        for (const k of TEAM) await step(`act ${k}`, async () => {
            const list = where[k] || SUB, [key, shared] = spot[list], mineName = `by-${k}.pdf`, at = () => open(page, ed(A.id, key)); await as(page, k); const out = {list};
            await at(); const w = list === DRAFT ? await K.put(page, list, mineName) : await K.upload(page, list, mineName);
            out.upload = {title: w.title, steps: w.steps, components: w.components, listed: K.rowsOf(await at(), list).filter((x) => x.includes(mineName))};
            const e = await K.edit(page, list, mineName, `act-${k}-edit`); out.edit = e.out; await e.box.fill(`renamed-${k}.pdf`); await e.d.getByRole('button', {name: 'Save', exact: true}).click(); await page.waitForTimeout(800); out.edit.notices = await K.notices(page); await settle(page, 900);
            const b = await K.both(page, list); out.edit.saved = {now: b.samePage.rows.some((x) => x.includes(`renamed-${k}`)), reloaded: b.reloaded.rows.some((x) => x.includes(`renamed-${k}`))};
            out.info = await K.info(page, list, shared, {note: `Note by ${k}`, label: `act-${k}`, deleteOne: ['mgr', 'se', 'ge', 'ed', 'pe', 'pe2'].includes(k) ? null : undefined});
            await at(); out.pressed = await K.pressName(page, list, shared);
            await at(); out.cancel = await K.del(page, list, `renamed-${k}.pdf`, 'Cancel'); out.afterCancel = K.rowsOf(await read(page), list).some((x) => x.includes(`renamed-${k}`));
            out.ok = await K.del(page, list, `renamed-${k}.pdf`); const g = await K.both(page, list); out.gone = {now: !g.samePage.rows.some((x) => x.includes(`renamed-${k}`)), reloaded: !g.reloaded.rows.some((x) => x.includes(`renamed-${k}`))};
            fact(k, out);
        });
        await step('notes deleted', async () => {
            const out = {};
            for (const [k, list, n, whose] of [['mgr', DRAFT, 'draft.pdf', 'Note by ce'], ['ed', SUB, 'article.pdf', 'Note by mgr'], ['pe', SUB, 'article.pdf', 'Note by ed'], ['se', SUB, 'article.pdf', 'Note by pe'], ...(isOJS ? [['ge', SUB, 'article.pdf', 'Note by se']] : []), ['pe2', PROD, 'article.pdf', 'Note by le']]) { await as(page, k); await open(page, ed(A.id, spot[list][0])); const i = await K.info(page, list, n, {deleteOne: whose}); out[`${k} deletes "${whose}"`] = {before: i.notes, deletes: i.noteDeletes, question: i.noteQuestion, after: i.notesAfterDelete}; }
            for (const [k, list, n] of [['fu', SUB, 'article.pdf'], ['ce', DRAFT, 'draft.pdf'], ['le', PROD, 'article.pdf']]) { await as(page, k); await open(page, ed(A.id, spot[list][0])); const i = await K.info(page, list, n, {label: `act-notes-${k}`}); out[`${k} reads`] = {notes: i.notes, deletes: i.noteDeletes}; }
            fact('notes: who deletes whose', out);
        });
    });

    // ================================================================================================ windows
    await part('windows', async (page) => {
        await as(page, 'mgr'); const T = sub.T;
        const LISTS = [[SUB, 'workflow_1', ['article.pdf', 'article.docx', 'notes.md']], [FFR, K.roundKey(T), ['article.pdf', 'article.docx', 'notes.md']], [REV, K.roundKey(T), ['rev.pdf', 'rev.docx', 'rev.md']], [DRAFT, 'workflow_4', ['draft.pdf', 'draft.docx', 'draft.md']], [COPY, 'workflow_4', ['copyed.pdf', 'copyed.docx', 'copyed.md']], [PROD, 'workflow_5', ['article.pdf', 'article.docx', 'notes.md']]];
        for (const [list, key, names] of LISTS) await step(`windows ${list}`, async () => {
            const out = {}, w = list.split(' ')[0];
            for (const n of names) { await open(page, ed(T.id, key)); const e = await K.edit(page, list, n, n === names[0] ? `windows-${w}-edit` : null); out[`${n} Edit`] = {title: e.out.title, nameBox: e.out.nameBox, controls: e.out.controls, left: await K.leave(page, e.d, 'Cancel')}; }
            await open(page, ed(T.id, key)); const i = await K.info(page, list, names[0], {label: `windows-${w}-info`}); out[`${names[0]} More Information`] = {title: i.title, tabs: i.tabs, asked: i.asked, history: i.history, left: i.left};
            await open(page, ed(T.id, key)); const u = K.wrap(page, list).locator('button').filter({hasText: whole('Upload')}); out.above = await u.count() ? 'Upload' : 'Upload/Select Files';
            if (await u.count()) { await u.click(); out.wizard = await K.wizard(page, 'x.pdf', {stopAt: 0, label: `windows-${w}-wizard`}); } else out.window = await K.openWin(page, list);
            fact(list, out);
        });
        await step('edit unsaved', async () => {
            const out = {};
            for (const [how, by, blur] of [['"Cancel", caret in the box', 'Cancel', false], ['"Cancel", caret out', 'Cancel', true], ['"Close", caret in the box', 'Close', false], ['"Close", caret out', 'Close', true]]) {
                await open(page, ed(T.id, 'workflow_1')); const e = await K.edit(page, SUB, 'article.pdf'); await e.box.click(); await page.keyboard.press('End'); await page.keyboard.type('X'); if (blur) { await e.d.locator('h1').first().click(); await page.waitForTimeout(300); }
                out[how] = {...(await K.leave(page, e.d, by)), rows: K.rowsOf(await open(page, ed(T.id, 'workflow_1')), SUB)};
            }
            fact('"Edit" left with a changed name', out);
        });
        await step('delete ways out', async () => {
            const out = {}; const has = async () => K.rowsOf(await read(page), SUB);
            for (const by of ['Cancel', 'Escape']) { await open(page, ed(T.id, 'workflow_1')); out[by] = {...(await K.del(page, SUB, 'article.docx', by, `windows-delete-${by}`)), rows: await has(), workflowOpen: !!(await read(page)).stage}; }
            await open(page, ed(T.id, 'workflow_1')); await K.menu(page, K.row(page, SUB, 'article.docx'), 'Delete'); const d = page.getByRole('dialog', {name: 'Delete', exact: true}); await d.waitFor(); await page.mouse.click(5, 450); await settle(page, 700); out['a press beside it'] = {dialogStays: await d.count() > 0, rows: K.rowsOf(await open(page, ed(T.id, 'workflow_1')), SUB)};
            fact('"Delete" left without "OK"', out);
        });
    });

    // ================================================================================================ author
    await part('author', async (page) => {
        await step('submission files', async () => {
            await as(page, 'au'); const at = () => open(page, mine(sub.AS.id, 'workflow_1')); const r = await at(); await snap(page, 'author-submission'); const out = {screen: brief(r), headings: r.headings, text: r.text, menus: await K.menus(page, r)};
            for (const [k, n] of [['own', 'article.pdf'], ['somebody else\'s', 'notes.md'], ['own, Word', 'article.docx']]) { await at(); const e = await K.edit(page, SUB, n, `author-edit-${n}`); out[`"Edit", ${k}`] = e.out; if (k === 'own') { await e.box.fill('Manuscript'); await e.d.getByRole('button', {name: 'Save', exact: true}).click(); await settle(page, 1200); out['saved as "Manuscript"'] = await K.both(page, SUB); } else out[`"Edit", ${k}`].left = await K.leave(page, e.d, 'Close'); }
            await at(); out['"Download All Files"'] = await K.download(page, K.below(page, SUB), {zip: true}); for (const n of ['Manuscript', 'notes.md', 'article.docx']) out[`${n} pressed`] = await K.pressName(page, SUB, n);
            fact('the Author on "Submission Files"', out);
        });
        // the manager's file on three rounds, then the Author on each
        await step('a manager\'s revision file', async () => { await as(page, 'mgr'); for (const k of ['RN', 'RR', 'RA']) { await open(page, ed(sub[k].id, K.roundKey(sub[k]))); await K.upload(page, REV, 'manager.pdf'); fact(`the manager's file on ${k}`, K.rowsOf(await open(page, ed(sub[k].id, K.roundKey(sub[k]))), REV)); } });
        const tryUpload = async (s, key, label) => {
            const r = await open(page, mine(s.id, key), {label}); const out = {stage: r.stage, text: r.text, actions: r.actions, lists: brief(r).lists, menu: r.menu};
            if (!r.lists[REV] || !r.lists[REV].above.includes('Upload')) return out;
            await K.wrap(page, REV).locator('button').filter({hasText: whole('Upload')}).click(); await page.waitForTimeout(1200); await settle(page, 500); const d = K.top(page);
            if (await d.locator('div[id^="fileUploadWizard"] [role=tab]').count()) { const w = await K.wizard(page, 'author.pdf'); out.upload = {title: w.title, steps: w.steps, components: w.components}; } else { out.upload = {title: flat(await d.locator('h1').first().innerText()), text: flat(await d.innerText(), 400), controls: (await d.locator('a:visible, button:visible').allInnerTexts()).map((x) => flat(x)).filter(Boolean)}; await snap(page, `${label}-refused`); await K.leave(page, d, 'Close'); }
            out.after = K.rowsOf(await open(page, mine(s.id, key)), REV); return out;
        };
        const ROUNDS = [['RN', 'no decision'], ['RR', '"Request Revisions"'], ['RS', '"Resubmit for Review"'], ['RA', '"Accept Submission"'], ['RD', '"Decline Submission"']];
        for (const [k, d] of ROUNDS) await step(`round ${k}`, async () => { await as(page, 'au'); fact(`"Upload" on a round with ${d}`, await tryUpload(sub[k], K.roundKey(sub[k]), `author-${k}`)); });
        for (const [k, d] of [['RW', 'followed by a new one, nothing asked before'], ['RP', 'followed by a new one after "Request Revisions"']]) for (const n of [0, 1]) await step(`round ${k} ${n + 1}`, async () => {
            await as(page, 'au'); if (n >= 1 && sub[k].rounds.filter((x) => x.stageId === 3).length < 2) { const r = await open(page, mine(sub[k].id)); fact(`${k}: the round the address lands on`, {url: r.url, ...(await tryUpload(sub[k], r.url.match(/workflowMenuKey=(\w+)/)[1], `author-${k}-latest`))}); return; }
            fact(`"Upload" on round ${n + 1} of a submission ${d}`, await tryUpload(sub[k], `workflow_3_${sub[k].rounds.filter((x) => x.stageId === 3)[n].id}`, `author-${k}-${n + 1}`));
        });
        if (isOMP) for (const [k, d] of [['IN', 'no decision'], ['IR', 'revisions requested'], ['IA', 'accepted from internal review'], ['IE', 'sent on to External Review']]) await step(`internal ${k}`, async () => { await as(page, 'au'); if (sub[k].error) return fact(`internal round, ${d}`, sub[k]); fact(`"Upload" on an Internal Review round, ${d}`, await tryUpload(sub[k], K.roundKey(sub[k], 0, 2), `author-${k}`)); });
        await step('Upload revisions', async () => { await as(page, 'au'); await open(page, mine(sub.RR.id, K.roundKey(sub.RR))); const b = K.panel(page).locator('button').filter({hasText: /^\s*Upload revisions\s*$/i}); await loc(page, 'the "Upload revisions" button beside the round', b); const n = await b.count(); if (!n) return fact('"Upload revisions"', 'absent'); await b.first().click(); await page.waitForTimeout(1500); await settle(page); const d = K.top(page); fact('"Upload revisions" pressed', {title: flat(await d.locator('h1').first().innerText()), text: flat(await d.innerText(), 400)}); await snap(page, 'author-upload-revisions'); });
        for (const k of ['RN', 'RR', 'RA']) await step(`others' file ${k}`, async () => {
            await as(page, 'au'); const s = sub[k], at = () => open(page, mine(s.id, K.roundKey(s))); const r = await at(); const out = {menus: await K.menus(page, r)};
            const e = await K.edit(page, REV, 'manager.pdf', `author-${k}-edit-others`); out['"Edit"'] = {...e.out, left: await K.leave(page, e.d, 'Close')};
            await at(); out['"Delete" › "OK"'] = await K.del(page, REV, 'manager.pdf'); await snap(page, `author-${k}-delete-others`); out.reloaded = K.rowsOf(await at(), REV); out['the name pressed'] = await K.pressName(page, REV, 'manager.pdf');
            if (k !== 'RN') { await at(); const f = await K.edit(page, REV, 'author.pdf', `author-${k}-edit-own`); out['own "Edit"'] = f.out; await f.box.fill('author renamed.pdf'); await f.d.getByRole('button', {name: 'Save', exact: true}).click(); await settle(page, 1200); out['own saved'] = await K.both(page, REV); out['own "Delete" › "Cancel"'] = {...(await K.del(page, REV, 'author renamed.pdf', 'Cancel')), rows: K.rowsOf(await read(page), REV)}; out['own "Delete" › "OK"'] = {...(await K.del(page, REV, 'author renamed.pdf')), ...(await K.both(page, REV, `author-${k}-deleted`))}; }
            fact(`"Revisions Uploaded", ${k}: the manager's file${k === 'RN' ? '' : ' and their own'}`, out);
        });
    });

    // ================================================================================================ names
    await part('names', async (page) => {
        const N = sub.N, at = () => open(page, ed(N.id, 'workflow_1'));
        await step('upload', async () => { await as(page, 'mgr'); for (const n of [PLAIN, SPACE, OTHER]) { await at(); await K.upload(page, SUB, n); } await at(); const e = await K.edit(page, SUB, 'article.pdf'); await e.box.fill('Manuscript'); await e.d.getByRole('button', {name: 'Save', exact: true}).click(); await settle(page, 1200); fact('the list', K.rowsOf(await open(page, ed(N.id, 'workflow_1'), {label: 'names-list'}), SUB)); });
        for (const k of ['mgr', 'se', 'au']) await step(`names ${k}`, async () => { await as(page, k); await open(page, (k === 'au' ? mine : ed)(N.id, 'workflow_1')); const out = {}; for (const n of [PLAIN, SPACE, OTHER, 'Manuscript', 'notes.md']) out[n] = await K.pressName(page, SUB, n); out['"Download All Files"'] = await K.download(page, K.below(page, SUB), {zip: true}); out.page = page.url().replace(/^.*index.php/, ''); fact(`names pressed, ${k}`, out); });
        await step('production zip', async () => { await as(page, 'mgr'); await open(page, ed(sub.T.id, 'workflow_5')); fact('"Download All Files" under "Production Ready Files"', await K.download(page, K.below(page, PROD), {zip: true})); });
        await step('history', async () => {
            await as(page, 'mgr'); await at(); await K.menu(page, K.row(page, SUB, SPACE), 'More Information'); await page.waitForTimeout(1500); await settle(page, 800); const d = K.top(page); const row = d.locator('tr.gridRow').filter({hasText: /uploaded/}).first(); await row.locator('a.show_extras').click(); await page.waitForTimeout(500); await snap(page, 'names-history');
            fact('"Download" on "History"', await K.download(page, row.locator('xpath=following-sibling::tr[1]').locator('a').filter({hasText: /Download/}).first()));
        });
        await step('wizard panel', async () => {
            await as(page, 'au'); await page.goto(K.url(`/submission?id=${sub.DX.id}`)); await settle(page, 1000); const {WizardFilesPanel} = pagesOf('SubmissionFilesPages.js'); const p = new WizardFilesPanel(page);
            const rail = page.locator('.pkpSteps__buttons'); if (!(await p.emptyState().isVisible().catch(() => false))) { await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}).click(); await settle(page, 1200); }
            const row = await p.add(p.addFileButton(), K.payload(SPACE), SPACE); await snap(page, 'names-wizard-panel'); fact('the submission wizard\'s panel', {rail: flat(await rail.innerText().catch(() => null)), asks: flat(await row.innerText()), ...(await K.download(page, p.nameLink(row)))});
        });
        await step('decision email', async () => {
            await as(page, 'mgr'); await at(); await K.panel(page).getByRole('button', {name: 'Decline Submission', exact: true}).first().click(); await page.waitForURL(/decision\/record/, {timeout: 60000}); await settle(page, 1500);
            const D = require(`${K.LINE}/apps/${app.name}/playwright/pages/DecisionWizardPages.js`); const C = Object.values(D).find((c) => typeof c === 'function' && c.prototype && c.prototype.openAttachWindow); const c = new C(page);
            await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: 30000}).catch(() => {}); await c.openAttachWindow(); const sources = await c.attachSourceLabels(); const w = await c.openAttachSource('Attach Submission Files', SUB); await c.attachSelected(w, SPACE, SPACE); await snap(page, 'names-decision'); const since = new Date();
            await page.getByRole('button', {name: 'Record Decision', exact: true}).last().click(); const m = await app.mail.find({to: `${S.users.au}@mail.test`, since, timeoutMs: 45000}); const f = await app.mail.fullMessage(m.ID); fact('a file attached to the decision email', {sources, subject: f.Subject, attachments: (f.Attachments || []).map((a) => a.FileName)});
        });
    });

    // ================================================================================================ reviewer
    await part('reviewer', async (page) => {
        const {ReviewWizardPage} = pagesOf('ReviewerPages.js');
        for (const k of ['V0', 'V1', 'V2']) await step(`reviewer ${k}`, async () => {
            const s = sub[k], out = {}; await as(page, 'se', s.path); const at = () => open(page, ed(s.id, K.roundKey(s), s.path)); const r0 = await at(); if (K.rowsOf(r0, FFR).some((x) => /article\.pdf/.test(x))) { const e = await K.edit(page, FFR, 'article.pdf'); await e.box.fill(SPACE); await e.d.getByRole('button', {name: 'Save', exact: true}).click(); await settle(page, 1200); }
            const r = await at(); out.editor = {rows: K.rowsOf(r, FFR)}; for (const n of [SPACE, 'notes.md']) out.editor[n] = await K.pressName(page, FFR, n);
            await as(page, 'rv', s.path); const w = new ReviewWizardPage(page, s.path); await w.goto(s.id); await w.expectReviewFilesSettled(1); await settle(page); await snap(page, `reviewer-${k}`); const link = (n) => w.reviewFilesGrid(1).getByRole('link', {name: n, exact: true});
            out.type = flat(((await page.locator('main').innerText()).match(/Review Type[\s\S]{0,70}/) || [null])[0]); out.grid = flat(await w.reviewFilesGrid(1).innerText()); out.reviewer = {}; /* the pressed link loses its address for a while, so each is found by name */ for (const n of [SPACE, 'notes.md']) { out.reviewer[n] = await K.download(page, link(n)); out.reviewer[`${n}, right after`] = {href: await link(n).getAttribute('href').catch(() => 'no link'), html: (await link(n).evaluate((e) => e.outerHTML).catch(() => 'no link')).slice(0, 300)}; await settle(page, 3000); out.reviewer[`${n}, pressed again`] = await K.download(page, link(n)).catch((e) => String(e.message).slice(0, 160)); }
            fact(k, out);
        });
    });

    // ================================================================================================ quick
    await part('quick', async (page) => {
        // The script error of the reviewer's "Review Files": one file, two files apart, two files in quick succession.
        const {ReviewWizardPage} = pagesOf('ReviewerPages.js'); const s = sub.V2; await as(page, 'rv', s.path); const errs = []; page.on('pageerror', (e) => errs.push(flat(e.message, 120)));
        const link = (n) => new ReviewWizardPage(page, s.path).reviewFilesGrid(1).getByRole('link', {name: n, exact: true});
        for (const [name, files, gap] of [['one file', [SPACE], 0], ['two files, five seconds apart', [SPACE, 'notes.md'], 5000], ['two files, the second at once', [SPACE, 'notes.md'], 0]]) await step(`quick ${name}`, async () => {
            const w = new ReviewWizardPage(page, s.path); await w.goto(s.id); await w.expectReviewFilesSettled(1); await settle(page, 1500); errs.length = 0; const saved = [];
            for (const n of files) { saved.push((await K.download(page, link(n))).savedAs); await page.waitForTimeout(gap); }
            await page.waitForTimeout(5000); fact(name, {saved, errors: [...errs], listed: flat(await w.reviewFilesGrid(1).innerText(), 200)});
        });
    });

    // ================================================================================================ delete
    await part('delete', async (page) => {
        const D = sub.D; await as(page, 'mgr'); const at = () => open(page, ed(D.id, 'workflow_1')); const copies = async () => ({[DRAFT]: K.rowsOf(await open(page, ed(D.id, 'workflow_4')), DRAFT), [COPY]: K.rowsOf(await read(page), COPY), [FFR]: K.rowsOf(await open(page, ed(D.id, K.roundKey(D))), FFR)});
        await step('copies', async () => { await open(page, ed(D.id, 'workflow_4')); if (!K.rowsOf(await read(page), DRAFT).some((x) => /article\.pdf/.test(x))) await K.copyInto(page, DRAFT, 'article.pdf'); await open(page, ed(D.id, 'workflow_4')); await K.copyInto(page, COPY, 'article.pdf'); await open(page, ed(D.id, K.roundKey(D))); await K.copyInto(page, FFR, 'article.pdf'); await open(page, ed(D.id, K.roundKey(D))); await K.copyInto(page, FFR, 'notes'); fact('the copies', {[SUB]: K.rowsOf(await at(), SUB), ...(await copies())}); });
        await step('a copy deleted', async () => { await open(page, ed(D.id, K.roundKey(D))); const n = K.rowsOf(await read(page), FFR).find((x) => /notes/.test(x)).match(/notes\S*/)[0]; const d = await K.del(page, FFR, n); fact('control: a copy deleted, the original stays', {name: n, notices: d.notices, [FFR]: K.rowsOf(await read(page), FFR), [SUB]: K.rowsOf(await at(), SUB)}); });
        await step('the original deleted', async () => { await at(); const c = await K.del(page, SUB, 'article.pdf', 'Cancel', 'delete-dialog'); const kept = K.rowsOf(await read(page), SUB); const d = await K.del(page, SUB, 'article.pdf'); await snap(page, 'delete-ok'); fact('article.pdf deleted on "Submission Files"', {cancel: c, kept, ok: d, ...(await K.both(page, SUB)), copies: await copies()}); await snap(page, 'delete-copies-after'); });
        await step('dependent', async () => {
            await at(); const e = await K.edit(page, SUB, 'article.html', 'delete-html-edit'); const up = e.d.locator('[id^="component-grid-files-dependent"]').getByRole('link', {name: /Upload/}).first(); await up.click(); const w = await K.wizard(page, 'picture.png'); await settle(page, 800); const listed = flat(await e.d.locator('[id^="component-grid-files-dependent"]').first().innerText(), 200); await K.leave(page, e.d, 'Cancel');
            await at(); const d = await K.del(page, SUB, 'article.html'); const b = await K.both(page, SUB); fact('an HTML file with a dependent file deleted', {window: e.out.text, wizard: {title: w.title, components: w.components}, listed, ok: d, ...b});
        });
        await step('the last file', async () => { const r = await at(); for (const row of K.rowsOf(r, SUB)) { const n = row.match(/\| (.+?) \| \d{4}-/); if (!n) continue; fact(`"${n[1]}", the last file, deleted`, {...(await K.del(page, SUB, n[1])), ...(await K.both(page, SUB, 'delete-last'))}); } });
        await step('log', async () => { await at(); fact('the Activity Log\'s deletion lines', await K.log(page, /delet|remov/i, 'delete-log')); });
    });

    // ================================================================================================ langs
    await part('langs', async (page) => {
        const press = async (pg, url, list) => { await pg.goto(url); await idle(pg); await K.landed(pg); const r = await read(pg); const name = Object.keys(r.lists).find((l) => !/iscussion|бсужден/.test(l)); const b = K.wrap(pg, name).locator('button, a').filter({hasText: whole(r.lists[name].below[0])}); return {list: name, button: r.lists[name].below, ...(await K.download(pg, b, {zip: true}))}; };
        await step('French', async () => { await as(page, 'mgr'); const f = (id, key) => app.url(`/index.php/${S.path}/fr_CA/dashboard/editorial?workflowSubmissionId=${id}&workflowMenuKey=${key}`); fact('French', {submission: await press(page, f(sub.N.id, 'workflow_1')), production: await press(page, f(sub.T.id, 'workflow_5'))}); await snap(page, 'langs-fr'); });
        await step('Russian', async () => {
            const own = await ownServer(app); const b = await launch(own.app);
            try {
                const c = app.contextTables; const two = `'["en","ru"]'`;
                sql(own.app, `update site set installed_locales = ${two}, supported_locales = ${two}`); sql(own.app, `update ${c.settings} set setting_value = ${two} where ${c.id} = ${Number(S.id)} and setting_name = 'supportedLocales'`);
                await signIn(b.page, S.users.mgr, {contextPath: S.path}); await idle(b.page); const f = (id, key) => own.app.url(`/index.php/${S.path}/ru/dashboard/editorial?workflowSubmissionId=${id}&workflowMenuKey=${key}`);
                fact('Russian', {submission: await press(b.page, f(sub.N.id, 'workflow_1')), production: await press(b.page, f(sub.T.id, 'workflow_5'))}); await snap(b.page, 'langs-ru');
            } finally { await b.close(); own.close(); }
        });
    });

    // ================================================================================================ wizard
    await part('wizard', async (page) => {
        await step('started', async () => {
            await as(page, 'au'); const title = `Started ${S.tag}`;
            if (isOJS) { const {StartSubmissionPage} = require(`${K.LINE}/apps/ojs/playwright/pages/SubmissionWizardPage.js`); const s = new StartSubmissionPage(page, S.path); await s.goto(); await snap(page, 'wizard-start'); await page.locator('iframe').first().waitFor({timeout: 30000}).catch(() => {}); await settle(page, 1500); await (s.fillTitle ? s.fillTitle(title) : page.frameLocator('iframe').first().locator('body').fill(title)); for (const b of await page.locator('main input[type=checkbox]:visible, form input[type=checkbox]:visible').all()) await b.check({force: true}); }
            else { const W = require(`${K.LINE}/apps/${app.name}/playwright/pages/SubmissionWizardPages.js`); await page.goto(W.startUrl(S.path)); await settle(page, 1500); await snap(page, 'wizard-start'); await W.fillStartForm(page, {title}); }
            await page.getByRole('button', {name: 'Begin Submission', exact: true}).click(); await page.waitForURL(/submission\?id=\d+/, {timeout: 45000}); await settle(page, 1500);
            const rail = async () => ({steps: (await page.locator('.pkpSteps__buttons .pkpSteps__step__label').allInnerTexts()).map((x) => flat(x)), current: flat(await page.locator('.pkpSteps__step__label--current').first().innerText()), headings: (await page.locator('main h1:visible, main h2:visible, main h3:visible, .submissionWizard h1:visible, .submissionWizard h2:visible, .submissionWizard h3:visible').allInnerTexts()).map((x) => flat(x))});
            const out = {landed: await rail()}; await snap(page, 'wizard-landed');
            if (!/Upload Files/.test(out.landed.current)) { await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}).click(); await settle(page, 1500); }
            out.files = {...(await rail()), body: flat(await page.locator('.submissionWizard').innerText().catch(() => page.locator('main').innerText()), 900), panel: await page.locator('.submissionFilesListPanel:visible').count(), tables: (await page.locator('table:visible').allInnerTexts()).map((x) => flat(x, 200))}; await snap(page, 'wizard-files');
            if (!isOPS) { const {WizardFilesPanel} = pagesOf('SubmissionFilesPages.js'); const p = new WizardFilesPanel(page); const row = await p.add(p.addFileButton(), K.payload('mine.pdf'), 'mine.pdf'); out.uploaded = flat(await row.innerText()); await snap(page, 'wizard-files-uploaded'); }
            else { const add = page.locator('a:visible, button:visible').filter({hasText: /^\s*Add (File|galley)\s*$/i}).first(); await loc(page, 'the OPS "Upload Files" step\'s "Add File"', add); if (await add.count()) { await add.click(); await settle(page, 1500); out.add = flat(await K.top(page).innerText().catch(() => null), 500); await snap(page, 'wizard-files-add'); } }
            fact('a submission started as the Author', out);
        });
        for (const k of ['au', 'mgr', ...(isOPS ? ['mod2'] : ['ed', 'pe', 'se', 'se2', 'fu2', 'au2'])]) await step(`draft ${k}`, async () => { await as(page, k); await page.goto(K.url(`/submission?id=${sub.DR.id}`)); await settle(page, 1000); await snap(page, `wizard-draft-${k}`); fact(`the draft's address, ${k}`, {url: page.url().replace(/^.*index.php/, ''), steps: (await page.locator('.pkpSteps__buttons .pkpSteps__step__label').allInnerTexts()).map((x) => flat(x)), text: flat(await page.locator('main, body').first().innerText(), 250)}); });
        await step('submitted', async () => { await as(page, 'au'); await page.goto(K.url(`/submission?id=${(sub.X || sub.P).id}`)); await settle(page, 1000); await snap(page, 'wizard-submitted'); fact('the wizard\'s address once submitted', {url: page.url().replace(/^.*index.php/, ''), panel: await page.locator('.submissionFilesListPanel').count(), text: flat(await page.locator('main, body').first().innerText(), 300)}); });
        await step('components', async () => { await as(page, 'mgr'); await page.goto(K.url('/management/settings/workflow')); await settle(page, 800); await page.getByRole('tab', {name: 'Submission', exact: true}).first().click(); await settle(page); const t = page.getByRole('tab', {name: 'Components', exact: true}).first(); await t.click(); await settle(page, 1200); await snap(page, 'wizard-components'); fact('Settings › Workflow › "Submission" › "Components"', {tabs: (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x)), rows: (await page.locator('tr.gridRow:visible').allInnerTexts()).map((x) => flat(x, 80))}); });
    });

    // ================================================================================================ galley
    await part('galley', async (page) => {
        const main = isOPS ? sub.P : sub.G; const table = (pg) => K.panel(pg).locator('[data-cy="galley-manager"]').first(); const row = (label) => table(page).locator('tbody tr').filter({has: page.locator('td, th').filter({hasText: whole(label)})}).first();
        const at = async (s, author, label) => { await page.goto((author ? mine : ed)(s.id, null, s.path)); await idle(page); await K.landed(page, 'Galleys'); await table(page).locator('tbody tr').first().waitFor({timeout: 20000}); await settle(page, 600); if (label) await snap(page, label); };
        for (const [k, s, author] of [['mgr', main], [isOPS ? 'mod' : 'se', main], ...(isOJS ? [['ge', main], ['le', main]] : []), ['au', main, true], ...(isOPS ? [['mgr', sub.LK], ['au', sub.LK, true]] : [])]) await step(`galleys ${k} ${s === main ? 'main' : 'locked'}`, async () => {
            await as(page, k, s.path); await at(s, author, `galley-${k}-${s === main ? 'main' : 'locked'}`); const out = {text: flat(await table(page).innerText(), 400), controls: (await table(page).locator('button:visible, a:visible').allInnerTexts()).map((x) => flat(x)).filter(Boolean), menus: {}};
            for (const l of ['PDF', 'HTML', 'Remote']) { const b = row(l).locator('button'); out.menus[l] = await b.count() ? await K.menu(page, row(l)) : 'no button'; }
            out.pressed = await K.download(page, row('PDF').locator('a').first()).catch((e) => String(e.message).slice(0, 150));
            for (const l of ['PDF', 'HTML']) for (const act of ['Edit', 'View', 'Change File']) if (Array.isArray(out.menus[l]) && out.menus[l].includes(act)) {
                await at(s, author); K.asks(); await K.menu(page, row(l), act); await page.waitForTimeout(1500); await settle(page, 800); const d = K.top(page); out[`${l} "${act}"`] = {title: flat(await d.locator('h1').first().innerText().catch(() => null)), text: flat(await d.innerText(), 500), steps: (await d.locator('div[id^="fileUploadWizard"] [role=tab]').allInnerTexts()).map((x) => flat(x)), dependent: await d.locator('[id^="component-grid-files-dependent"]').count(), asked: K.asks()}; await snap(page, `galley-${k}-${s === main ? 'main' : 'locked'}-${l}-${act.replace(' ', '')}`);
            }
            fact(`${k}, ${s === main ? 'the galleys page' : 'an Author without the permission to edit'}`, out);
        });
        for (const k of ['mgr', isOPS ? 'mod' : 'se', ...(isOPS ? [] : ['le'])]) await step(`dependent ${k}`, async () => {
            await as(page, k); await at(main); await K.menu(page, row('HTML'), 'Edit'); await page.waitForTimeout(1500); await settle(page, 1000); const g = () => K.top(page).locator('[id^="component-grid-files-dependent"]').first(); const out = {before: flat(await g().innerText(), 250)};
            await g().getByRole('link', {name: /Upload/}).first().click(); const w = await K.wizard(page, `dep-${k}.png`); out.wizard = {title: w.title, steps: w.steps, components: w.components}; await settle(page, 1000); out.after = flat(await g().innerText(), 300); const r = g().locator('tr.gridRow').filter({hasText: `dep-${k}.png`}).first(); await r.locator('a.show_extras').click(); await page.waitForTimeout(600); const s = r.locator('xpath=following-sibling::tr[1]'); out.rowControls = (await s.locator('a:visible').allInnerTexts()).map((x) => flat(x)); await snap(page, `galley-dependent-${k}`);
            const m = s.locator('a').filter({hasText: 'More Information'}).first(); if (await m.count()) { K.asks(); await m.click(); await page.waitForTimeout(1500); await settle(page, 2500); const d = K.top(page); out.info = {title: flat(await d.locator('h1').first().innerText()), tabs: (await d.locator('[role=tab]').allInnerTexts()).map((x) => flat(x)), text: flat(await d.innerText(), 300), asked: K.asks()}; await snap(page, `galley-dependent-info-${k}`); await d.locator('[role=tab]').filter({hasText: 'Notes'}).click(); await settle(page, 900); out.info.notes = flat(await d.innerText(), 250); }
            fact(`an HTML galley's "Dependent Files", ${k}`, out);
        });
        await step('html change file', async () => { await as(page, 'mgr'); await at(main); await K.menu(page, row('HTML'), 'Change File'); const w = await K.wizard(page, isOPS ? 'new.html' : 'new.html', {label: 'galley-changefile'}); fact('"Change File" on the HTML galley, walked to its end', w); await at(main, false, 'galley-after-changefile'); });
        await step('a PDF galley\'s way to the history', async () => { await as(page, 'mgr'); await at(main); fact('every control of the "Galleys" page', {page: (await K.panel(page).locator('button:visible, a:visible').allInnerTexts()).map((x) => flat(x)).filter(Boolean)}); });
    });

    // ================================================================================================ reader
    await part('reader', async (page) => {
        const s = sub.PUB; sql(app, `update submission_file_settings set setting_value = '${SPACE}' where setting_name = 'name' and submission_file_id in (select submission_file_id from submission_files where submission_id = ${Number(s.id)})`);
        await step('reader', async () => {
            await page.goto(K.url(`/${isOMP ? 'catalog/book' : isOPS ? 'preprint/view' : 'article/view'}/${s.id}`)); await settle(page); await snap(page, 'reader-landing'); const l = page.locator('a.obj_galley_link, a.cmp_download_link').first(); const label = flat(await l.innerText()); await l.click(); await page.waitForLoadState('load').catch(() => {}); await settle(page, 800); await snap(page, 'reader-viewer');
            fact('a reader\'s "Download"', {label, viewer: page.url().replace(/^.*index.php/, ''), ...(await K.download(page, page.locator('a.download').first()))});
        });
        if (!isOMP) await step('galleys page', async () => { await as(page, 'mgr'); await page.goto(ed(s.id)); await idle(page); await K.landed(page, 'Galleys'); const a = K.panel(page).locator('[data-cy="galley-manager"] tbody a').first(); await a.waitFor({timeout: 20000}); fact('the file\'s link on the "Galleys" page', {link: flat(await a.innerText()), ...(await K.download(page, a))}); await snap(page, 'reader-galleys-page'); });
    });

    // ================================================================================================ ops
    await part('ops', async (page) => {
        for (const k of ['admin', 'mgr', 'mod', 'mod2', 'au', 'rd']) await step(`ops ${k}`, async () => {
            await as(page, k); const out = {};
            for (const key of [null, 'workflow_5', 'workflow_1', 'workflow_3', 'workflow_4']) { const r = await open(page, (k === 'au' ? mine : ed)(sub.P.id, key), {label: `ops-${k}-${key || 'none'}`}); out[key || 'no stage named'] = {url: r.url, stage: r.stage, headings: r.headings, lists: Object.keys(r.lists), text: r.text, menu: r.menu, actions: r.actions, dialogs: r.dialogs, page: r.page, fileControls: await K.panel(page).locator('button:visible, a:visible').filter({hasText: /^\s*(Upload|Upload\/Select Files|Download All Files)\s*$/}).count().catch(() => 0)}; }
            fact(k, out);
        });
        await step('roles grid', async () => { await as(page, 'mgr'); await page.goto(K.url('/management/settings/access#roles')); await settle(page, 800); const t = page.getByRole('tab', {name: 'Roles', exact: true}).first(); await t.click(); await settle(page, 1000); fact('the Roles list\'s columns', (await page.locator('th:visible').allInnerTexts()).map((x) => flat(x))); });
    });

    // ================================================================================================ own
    await part('own', async (page) => {
        await as(page, 'au');
        if (!isOPS) return step('a round behind Production', async () => {
            const s = sub.T, key = K.roundKey(s), r = await open(page, mine(s.id, key), {label: 'own-round-behind-production'}); await K.wrap(page, REV).locator('button').filter({hasText: whole('Upload')}).click(); await page.waitForTimeout(1200); await settle(page, 600); const d = K.top(page); const wiz = await d.locator('div[id^="fileUploadWizard"] [role=tab]').count();
            const out = {text: r.text, actions: r.actions, before: K.rowsOf(r, REV), window: flat(await d.innerText(), 300)}; if (wiz) await K.wizard(page, 'late.pdf'); else await K.leave(page, d, 'Close'); fact('"Upload" on the round once the submission is in Production', {...out, after: K.rowsOf(await open(page, mine(s.id, key)), REV)});
        });
        const table = () => K.panel(page).locator('[data-cy="galley-manager"]').first(); const row = (l) => table().locator('tbody tr').filter({has: page.locator('td, th').filter({hasText: whole(l)})}).first();
        const at = async () => { await page.goto(mine(sub.P.id)); await idle(page); await K.landed(page, 'Galleys'); await table().locator('tbody tr').first().waitFor({timeout: 20000}); await settle(page, 600); };
        await step('own galley', async () => {
            const out = {}; await at(); await table().locator('button, a').filter({hasText: whole('Add galley')}).click(); await page.waitForTimeout(1200); await settle(page, 800); const d = K.top(page); out.window = flat(await d.innerText(), 300); await d.locator('input[name="label"], input[id^="label"]').first().fill('Own'); await d.getByRole('button', {name: 'Save', exact: true}).click(); await page.waitForTimeout(1500); await settle(page, 800);
            out.wizard = await K.wizard(page, 'own.html'); await at(); await snap(page, 'own-listed'); out.menu = await K.menu(page, row('Own')); out.pressed = await K.download(page, row('Own').locator('a').first());
            K.asks(); await K.menu(page, row('Own'), 'Edit'); await page.waitForTimeout(1500); await settle(page, 1500); out.edit = {asked: K.asks(), text: flat(await K.top(page).innerText(), 500)}; await snap(page, 'own-edit');
            const g = () => K.top(page).locator('[id^="component-grid-files-dependent"]').first();
            if (await g().count()) { await g().getByRole('link', {name: /Upload/}).first().click(); const w = await K.wizard(page, 'own-dep.png'); out.dependent = {title: w.title, components: w.components}; await settle(page, 1000); const r = g().locator('tr.gridRow').filter({hasText: 'own-dep.png'}).first(); await r.locator('a.show_extras').click(); await page.waitForTimeout(600); const s = r.locator('xpath=following-sibling::tr[1]'); out.rowControls = (await s.locator('a:visible').allInnerTexts()).map((x) => flat(x)); await snap(page, 'own-dependent');
                const m = s.locator('a').filter({hasText: 'More Information'}).first(); if (await m.count()) { K.asks(); await m.click(); await page.waitForTimeout(1500); await settle(page, 2500); out.info = {asked: K.asks(), text: flat(await K.top(page).innerText(), 300)}; await snap(page, 'own-dependent-info'); } }
            fact('an HTML galley the Author added', out);
        });
        await step('own change file', async () => { await at(); await K.menu(page, row('Own'), 'Change File'); await page.waitForTimeout(1500); await settle(page, 600); fact('"Change File" on it', await K.wizard(page, 'own2.html', {label: 'own-changefile'})); });
    });

    // ================================================================================================ talk
    await part('talk', async (page) => {
        // The other way to the wizard and the file window on a preprint server: "Attached Files" of a discussion.
        for (const k of ['mgr', 'mod', 'au']) await step(`talk ${k}`, async () => {
            const out = {}; await as(page, k); await open(page, k === 'au' ? mine(sub.P.id) : ed(sub.P.id, 'workflow_5')); if (k === 'au') { await K.panel(page).locator('nav a, nav button, a, button').filter({hasText: whole('Discussions')}).first().click(); await settle(page, 1200); }
            out.side = flat(await K.panel(page).innerText(), 700);
            await K.panel(page).locator('a, button').filter({hasText: whole('Add discussion')}).first().click(); const form = page.locator('form#queryForm:visible').last(); await form.waitFor({timeout: 30000}); await settle(page, 1500);
            const g = form.locator('[id^="component-grid-files-query"]').first(); await g.waitFor({timeout: 20000}); out.grid = flat(await g.innerText(), 300); out.offers = (await g.locator('.header a:visible').allInnerTexts()).map((x) => flat(x));
            await g.locator('.header a').filter({hasText: whole('Upload File')}).click(); const w = await K.wizard(page, `talk-${k}.pdf`, {label: `talk-${k}`}); out.wizard = {title: w.title, steps: w.steps, step1: w.step1, components: w.components}; await settle(page, 1200);
            const r = g.locator('tr.gridRow').filter({hasText: `talk-${k}.pdf`}).first(); await r.waitFor({timeout: 20000}); await r.locator('a.show_extras').click(); await page.waitForTimeout(600); const strip = r.locator('xpath=following-sibling::tr[1]'); out.rowControls = (await strip.locator('a:visible').allInnerTexts()).map((x) => flat(x)); await snap(page, `talk-${k}-row`);
            const m = strip.locator('a').filter({hasText: 'More Information'}).first(); if (await m.count()) { K.asks(); await m.click(); await page.waitForTimeout(1500); await settle(page, 2500); const d = K.top(page); out.info = {asked: K.asks(), title: flat(await d.locator('h1').first().innerText()), tabs: (await d.locator('[role=tab]').allInnerTexts()).map((x) => flat(x)), text: flat(await d.innerText(), 300)}; await snap(page, `talk-${k}-info`); }
            fact(`"Attached Files" of a new discussion, ${k}`, out); await open(page, k === 'au' ? mine(sub.P.id) : ed(sub.P.id, 'workflow_5'));
        });
    });

    // ================================================================================================ adminless
    await part('adminless', async (page) => {
        await step('admin', async () => {
            const q = `from user_user_groups uug using user_groups ug where uug.user_group_id=ug.user_group_id and ug.context_id=${Number(S.id)} and uug.user_id=(select user_id from users where username='admin')`;
            await as(page, 'admin'); const out = {with: brief(await open(page, ed(sub.X.id, 'workflow_1')))}; sql(app, `delete ${q}`); await signIn(page, 'admin', {contextPath: S.path}); await idle(page); out.without = brief(await open(page, ed(sub.X.id, 'workflow_1'), {label: 'adminless'})); fact('the Site Administrator with and without a role in the journal', out);
        });
    });
});
