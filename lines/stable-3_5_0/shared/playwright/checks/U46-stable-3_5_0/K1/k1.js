// U46 "Galleys" on stable-3_5_0, claim check chunk K1: who may do what on the "Galleys" page, the read-only window and the
// Author's permission, on OJS and OPS (OMP: no such page). Spec lines/stable-3_5_0/docs/specs/U46-galleys.md: "Actors &
// permissions", the Fields row "Dependent Files", Rules 7 and 8a to 8d, the Settings bullet "Permit submission metadata
// edit.", register OPS1, OPS2, OPS3, notes td1 to td5, td7 and td19.
// The entry script; it reads its own lib.js and the version's StageParticipantsPages.js and SubmissionWizardPages.js (OPS).
// No assertions: every screen is saved with screen() as <part>-<label>-<run>-<app>.json (and .png), what a part read is in
// <part>-facts-<run>-<app>.json; a step that throws leaves a FAILED line, an entry in the part's `failed`, exit code 0.
//
// Re-run, twice (PROBE_RUN=s1, then s2), the version's probe servers up, one PART per call or several:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U46-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 PART=roles \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U46-stable-3_5_0/K1/k1.js
// The script takes the slot's shared app lock itself and gives it up between screens, so it is NOT wrapped in
// bin/app-lock.sh. Every part seeds its own scratch context, so parts run side by side (bin/par.sh).
// STEP=<regexp> beside one PART runs that part's matching steps alone (its seed steps always run).
//   roles     OJS: one account per role: the page's buttons, each row's menu, one "Edit" saved; the Author; who has no page
//   sets      OJS: the whole set (add, order, change the file, rename, delete) at each permission level
//   anon      OJS: a section editor, an assigned and an unassigned manager-level editor who also review, by review type and state
//   mod       OPS: manager, Moderators with "Permissions" ticked and not, before posting, every control pressed
//   posted    OPS: the same Moderators once posted on screen, on a new version, scheduled and unposted
//   author    OPS: the Author before posting: the set, "Change File" and "Delete" by whose file it is
//   states    OPS: the Author through posting, a new version, scheduling, "Unpost" and the assignment's own box
//   own       OJS, OPS: a manager and a section editor (Moderator) who are the submission's Author, in both views
//   window    OJS, OPS: "Dependent Files", "More Information", the "Identifiers" tab, the ways out of the window
//   setting   OJS, OPS: the Author role's "Permit submission metadata edit." changed on screen, and the wizard after it
//   versions  OJS, OPS: the side menu, "All Versions", the list and the heading by version
//   order     OJS, OPS: ordering mode, its arrows, "Save Order", leaving without it, a galley added after it
//   admin     OJS, OPS: the Site Administrator without the manager role there, by the role left and the assignment
//   omp       OMP: the manager's and the Author's side menu
const path = require('path');
const {forEachApp, sql, axExposure, loc} = require('../../../probe');
const {make, brief, windowRead, sleep, flat, T, LINE} = require('./lib');

const ALL = ['roles', 'sets', 'anon', 'mod', 'posted', 'author', 'states', 'own', 'window', 'setting', 'versions', 'order', 'admin', 'omp'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const STEP = process.env.STEP ? new RegExp(process.env.STEP) : null;

forEachApp(async (app) => {
    const {part, context, isOJS, isOPS, isOMP, G, file, toProd} = make(app, {PARTS, STEP, prefix: 'u46vk1'});
    const both = !isOMP;

    // ============================================================================================================ roles
    if (isOJS) await part('roles', async (k) => {
        const ROLE = {pe: 'productionEditor', se: 'sectionEditor', ge: 'guestEditor', le: 'layoutEditor', de: 'designer', ix: 'indexer', pr: 'proofreader', ce: 'copyeditor', fc: 'funding'}; let C, s, r;
        await k.step('seed', async () => {
            C = await context('r', {mgr: ['manager'], ed: ['editor'], au: ['author'], ax: ['author'], ...Object.fromEntries(Object.entries(ROLE).map(([a, b]) => [a, [b]]))});
            const participants = Object.entries(ROLE).map(([a, b]) => C.p(a, b, ['se', 'ge'].includes(a) ? {canChangeMetadata: false} : {}));
            s = await C.sub('A', {...toProd, participants, galleys: [G.pdf(), G.html(), G.remote()]}); r = await C.sub('R', {decisions: ['sendExternalReview'], participants, galleys: [G.pdf()]}); return {t: C.t, s, r};
        });
        await k.step('a galley without a file', async () => { await k.as(C, 'mgr'); await k.galleys(C, s); return k.add(C, s, 'NoFile', null); });
        for (const who of ['mgr', 'ed', 'pe', 'se', 'ge', 'le', 'de', 'ix', 'pr', 'admin', 'au', 'ce', 'fc']) await k.step(`offers: ${who}`, async () => { await k.as(C, who); return k.offers(C, s, `offers-${who}`); });
        for (const who of ['mgr', 'ed', 'pe', 'se', 'ge', 'le', 'de', 'ix', 'pr', 'admin']) await k.step(`edit: ${who}`, async () => { await k.as(C, who); const q = await k.galleys(C, s); const label = q.rows.map((x) => x.name).find((x) => /^PDF/.test(x)); return k.edit(C, s, label, `PDF ${who}`, {snap: `edit-${who}`}); });
        await k.step('the Author: the label pressed', async () => { await k.as(C, 'au'); const q = await k.galleys(C, s); const label = q.rows.map((x) => x.name).find((x) => /^PDF/.test(x)); return k.served(label); });
        for (const who of ['se', 'ge', 'le', 'ce', 'au']) await k.step(`in Review: ${who}`, async () => { await k.as(C, who); return k.offers(C, r, `review-${who}`); });
        await k.step('the Author typing the editorial address', async () => { await k.as(C, 'au'); return k.offers(C, s, 'au-editorial', {view: 'editorial'}); });
        await k.step('another author typing the address', async () => { await k.as(C, 'ax'); return k.offers(C, s, 'ax-own', {view: 'mySubmissions'}); });
    });

    // ============================================================================================================= sets
    if (isOJS) await part('sets', async (k) => {
        const ROLE = {pe: 'productionEditor', se: 'sectionEditor', ge: 'guestEditor', le: 'layoutEditor'}; let C; const S = {};
        await k.step('seed', async () => {
            C = await context('s', {ed: ['editor'], au: ['author'], ...Object.fromEntries(Object.entries(ROLE).map(([a, b]) => [a, [b]]))});
            for (const w of ['se', 'ge', 'le', 'pe', 'ed', 'admin']) S[w] = await C.sub(w, {...toProd, participants: ROLE[w] ? [C.p(w, ROLE[w], ['se', 'ge'].includes(w) ? {canChangeMetadata: false} : {})] : [], galleys: [G.pdf('One'), G.html('Two')]}); return {t: C.t, S};
        });
        for (const w of ['se', 'ge', 'le', 'pe', 'ed', 'admin']) await k.step(`the set: ${w}`, async () => { await k.as(C, w); return {...(await k.set(C, S[w], w)), stored: k.stored(S[w])}; });
    });

    // ============================================================================================================= anon
    if (isOJS) await part('anon', async (k) => {
        const contributors = async (C, s) => { await k.open(C, s); await k.okAll(); if (!(await k.press('Contributors'))) return 'no entry'; await k.wait(700); return flat((await k.snap(`contributors-${k.who}-${s.key}`)).primary, 200); };
        for (const [mode, states] of [['doubleAnonymous', ['invited', 'accepted', 'completed', 'declined']], ['anonymous', ['accepted']], ['open', ['accepted']]]) {
            let C; const S = {};
            await k.step(`seed ${mode}`, async () => {
                C = await context(`n${mode[0]}`, {mgr: ['manager'], au: ['author'], er: ['sectionEditor', 'externalReviewer'], mr: ['manager', 'externalReviewer'], ea: ['editor', 'externalReviewer'], se: ['sectionEditor']}, {review: {defaultReviewMode: mode}});
                const participants = [C.p('er', 'sectionEditor'), C.p('se', 'sectionEditor'), C.p('ea', 'editor')];
                for (const st of states) S[st] = await C.sub(`${st}`, {decisions: ['sendExternalReview'], participants, galleys: [G.pdf()], reviewRounds: [{reviewers: [{username: C.u('er'), status: st}, {username: C.u('mr'), status: st}, {username: C.u('ea'), status: st}]}]});
                if (mode === 'doubleAnonymous') S.production = await C.sub('production', {decisions: ['sendExternalReview', 'accept', 'sendToProduction'], participants, galleys: [G.pdf()], reviewRounds: [{reviewers: [{username: C.u('er'), status: 'completed'}, {username: C.u('mr'), status: 'completed'}, {username: C.u('ea'), status: 'completed'}]}]});
                return {t: C.t, S, methods: sql(app, `select submission_id, reviewer_id, review_method from review_assignments where submission_id in (${Object.values(S).map((x) => x.id).join(',')})`).split('\n')};
            });
            for (const [key, s] of Object.entries(S)) for (const who of ['er', 'mr', 'ea']) await k.step(`${mode} ${key}: ${who}`, async () => { await k.as(C, who); return {...(await k.offers(C, s, `${mode}-${key}-${who}`)), contributors: await contributors(C, s)}; });
            const s = S.accepted; for (const who of ['er', 'ea']) await k.step(`${mode}: ${who} adds a galley`, async () => { await k.as(C, who); await k.galleys(C, s); return {...(await k.add(C, s, `By ${who}`, file(`${who}.pdf`), {snap: `${mode}-${who}-add`})), stored: k.stored(s)}; });
            for (const who of ['mgr', 'se']) await k.step(`${mode}: ${who} after them`, async () => { await k.as(C, who); return {...(await k.offers(C, s, `${mode}-${who}-after`)), contributors: await contributors(C, s)}; });
        }
    });

    // ============================================================================================================== mod
    const opsPeople = {mgr: ['manager'], mo: ['manager', 'sectionEditor'], sn: ['sectionEditor'], sy: ['sectionEditor'], sx: ['sectionEditor'], eb: ['editorialBoardMember'], au: ['author']};
    if (isOPS) await part('mod', async (k) => {
        let C; const S = {};
        await k.step('seed', async () => {
            C = await context('m', opsPeople, {roles: {editorialBoardMember: {stages: {production: true}}}}); const team = [C.p('sn', 'sectionEditor', {canChangeMetadata: false}), C.p('sy', 'sectionEditor', {canChangeMetadata: true}), C.p('mo', 'sectionEditor', {canChangeMetadata: false}), C.p('eb', 'editorialBoardMember', {canChangeMetadata: false})];
            S.A = await C.sub('A', {participants: team, galleys: [G.pdf(), G.html(), G.remote()]}); for (const w of ['sy', 'mo', 'mgr', 'eb']) S[w] = await C.sub(w, {participants: team, galleys: [G.pdf('One'), G.html('Two')]}); return {t: C.t, S};
        });
        await k.step('a galley without a file', async () => { await k.as(C, 'mgr'); await k.galleys(C, S.A); return k.add(C, S.A, 'NoFile', null); });
        for (const w of ['mgr', 'sy', 'sn', 'mo', 'eb', 'admin', 'sx', 'au']) await k.step(`offers: ${w}`, async () => { await k.as(C, w); return k.offers(C, S.A, `offers-${w}`); });
        for (const l of ['PDF', 'HTML', 'Remote', 'NoFile']) await k.step(`sn "Edit" on ${l}`, async () => { await k.as(C, 'sn'); await k.galleys(C, S.A); const m = k.mark(); await k.menu(l, 'Edit'); await k.winIn(); await sleep(1500); const w = await k.winRead(`sn-edit-${l}`); const left = await k.closeWin(k.win()); return {title: w.title, tabs: w.tabs, fields: w.fields, buttons: w.buttons, dependent: w.dependent, left, ...k.since(m)}; });
        await k.step('sn "Upload File" under "Dependent Files"', async () => { await k.galleys(C, S.A); const m = k.mark(); await k.menu('HTML', 'Edit'); await k.winIn(); await sleep(1500); const o = {}; const deps = () => k.win().locator('[id^="dependentFilesGridDiv"], [id*="ependentFiles"]').first(); await deps().locator('a').filter({hasText: /^\s*Upload File\s*$/}).first().click(); await sleep(1500); await k.wizIn(); o.upload = await k.upload(file('plot.png'), 'Image'); await sleep(2500); o.list = (await k.winRead('sn-dependent')).dependent; o.left = await k.closeWin(k.win()); return {...o, ...k.since(m)}; });
        await k.step('sn "Add galley", "Save"', async () => {
            await k.as(C, 'sn'); await k.galleys(C, S.A); const m = k.mark(); await k.addOpen(); const o = {opened: await k.winRead('sn-add-open')}; const b = k.win().locator('input[name="label"]'); await b.click(); await b.fill('SN new'); await b.press('Tab'); await k.save(); await sleep(1500); const w = await k.winRead('sn-add-saved'); o.after = {title: w.title, fields: w.fields, buttons: w.buttons, errors: w.errors, gone: w.gone, text: w.text}; o.refusal = k.since(m);
            const m2 = k.mark(); o.left = await k.closeWin(k.win()).catch((e) => flat(e.message, 160)); o.now = (await k.now('sn-add-closed')).rows; o.closing = k.since(m2); const m3 = k.mark(); o.reloaded = brief(await k.galleys(C, S.A, {label: 'sn-add-reloaded'})).rows; await sleep(1500); o.nextPage = k.since(m3); o.stored = k.stored(S.A); return o;
        });
        await k.step('sn "Order", "Save Order"', async () => { await k.galleys(C, S.A); return {...(await k.order(C, S.A, {snap: 'sn-order'})), stored: k.stored(S.A)}; });
        for (const l of ['HTML', 'Remote', 'NoFile']) await k.step(`sn "Delete" on ${l}`, async () => { await k.galleys(C, S.A); return {...(await k.del(C, S.A, l, {snap: `sn-delete-${l}`})), stored: k.stored(S.A)}; });
        for (const l of ['PDF', 'NoFile']) await k.step(`sn "Change File" on ${l}`, async () => { await k.galleys(C, S.A); return {...(await k.change(C, S.A, l, file(`sn-${l}.pdf`, 'replacement.pdf'), {snap: `sn-change-${l}`})), stored: k.stored(S.A)}; });
        await k.step('sn on the Contributors and "Title & Abstract" pages', async () => { await k.open(C, S.A); const o = {}; for (const e of ['Title & Abstract', 'Contributors']) { await k.press(e); await k.wait(800); const r = await k.snap(`sn-${e}`); o[e] = flat(r.primary, 200); } return o; });
        for (const w of ['sy', 'mo', 'mgr', 'eb']) await k.step(`the set: ${w}`, async () => { await k.as(C, w); return {...(await k.set(C, S[w], w)), stored: k.stored(S[w])}; });
    });

    // =========================================================================================================== posted
    if (isOPS) await part('posted', async (k) => {
        let C; const S = {};
        await k.step('seed', async () => {
            C = await context('p', opsPeople); const team = [C.p('sn', 'sectionEditor', {canChangeMetadata: false}), C.p('sy', 'sectionEditor', {canChangeMetadata: true})]; const galleys = [G.pdf('One'), G.html('Two')];
            S.A = await C.sub('A', {participants: team, galleys}); S.V = await C.sub('V', {participants: team, galleys}); S.F = await C.sub('F', {participants: team, galleys, datePublished: '2031-03-04'}); S.U = await C.sub('U', {participants: team, galleys}); return {t: C.t, S};
        });
        await k.step('posted on screen', async () => { await k.as(C, 'mgr'); const o = {}; for (const n of ['A', 'V', 'F', 'U']) o[n] = await k.post(C, S[n], `post-${n}`); o.version = await k.newVersion(C, S.V, 'version'); o.unpost = await k.unpost(C, S.U, 'U'); return o; });
        for (const w of ['mgr', 'sy', 'sn']) await k.step(`posted, offers: ${w}`, async () => { await k.as(C, w); return k.offers(C, S.A, `posted-${w}`); });
        await k.step('posted, the set: sn', async () => { await k.as(C, 'sn'); return {...(await k.set(C, S.A, 'sn')), stored: k.stored(S.A)}; });
        for (const [n, version, what] of [['V', 2, 'the new version, not posted'], ['V', 1, 'the posted version 1 beside it'], ['F', null, 'scheduled'], ['U', null, 'unposted again']]) {
            await k.step(`sn on ${what}: offers`, async () => { await k.as(C, 'sn'); return k.offers(C, S[n], `sn-${n}-${version || ''}`, {version}); });
            await k.step(`sn on ${what}: the set`, async () => ({...(await k.set(C, S[n], `sn ${n}${version || ''}`, {version})), stored: k.stored(S[n])}));
        }
        for (const [n, version] of [['V', 2], ['F', null]]) await k.step(`sy on ${n}: "Edit"`, async () => { await k.as(C, 'sy'); await k.galleys(C, S[n], {version}); return k.edit(C, S[n], 'One', 'One sy', {version, snap: `sy-${n}`}); });
    });

    // =========================================================================================================== author
    if (isOPS) await part('author', async (k) => {
        let C, s, d;
        await k.step('seed', async () => { C = await context('a', {mgr: ['manager'], sy: ['sectionEditor'], au: ['author']}); const o = {participants: [C.p('sy', 'sectionEditor')], galleys: [G.pdf('Seeded')]}; s = await C.sub('A', o); d = await C.sub('B', {participants: [C.p('sy', 'sectionEditor')], galleys: [G.pdf('One'), G.html('Two')]}); return {t: C.t, s, d}; });
        for (const [w, l] of [['mgr', 'ByManager'], ['sy', 'ByModerator'], ['au', 'ByAuthor']]) await k.step(`${w} adds ${l}`, async () => { await k.as(C, w); await k.galleys(C, s); return k.add(C, s, l, file(`${l}.pdf`), {snap: `add-${w}`}); });
        await k.step('the manager adds one without a file and a remote one', async () => { await k.as(C, 'mgr'); await k.galleys(C, s); const o = {nofile: await k.add(C, s, 'NoFile', null)}; await k.galleys(C, s); await k.addOpen(); await k.win().locator('input[name="label"]').fill('Remote'); await k.win().locator('input[name="remotelyHostedContent"], input[id^="remotelyHostedContent"]').first().click(); await k.win().locator('input[name="urlRemote"]').fill('https://example.org/paper'); await k.save(); o.remote = (await k.now()).rows; return o; });
        await k.step('offers', async () => { await k.as(C, 'au'); return k.offers(C, s, 'offers'); });
        for (const l of ['Seeded', 'ByManager', 'ByModerator', 'ByAuthor', 'NoFile']) await k.step(`"Change File" on ${l}`, async () => { await k.as(C, 'au'); await k.galleys(C, s); return k.change(C, s, l, file(`au-${l}.pdf`, 'replacement.pdf'), {snap: `change-${l}`}); });
        for (const l of ['Seeded', 'ByAuthor']) await k.step(`"Edit" on ${l}`, async () => { await k.galleys(C, s); return k.edit(C, s, l, `${l} edited`, {snap: `edit-${l}`}); });
        await k.step('the manager changes the Author\'s file, then the Author', async () => { await k.as(C, 'mgr'); await k.galleys(C, s); const o = {mgr: await k.change(C, s, 'ByAuthor edited', file('mgr-over.pdf'))}; await k.as(C, 'au'); await k.galleys(C, s); o.au = await k.change(C, s, 'ByAuthor edited', file('au-again.pdf', 'replacement.pdf'), {snap: 'change-after-manager'}); return o; });
        for (const l of ['ByManager', 'Remote']) await k.step(`"Delete" on ${l}`, async () => { await k.as(C, 'au'); await k.galleys(C, s); return {...(await k.del(C, s, l, {snap: `delete-${l}`})), stored: k.stored(s)}; });
        await k.step('another way to replace the file: delete and add', async () => { await k.galleys(C, s); const o = {del: await k.del(C, s, 'Seeded edited')}; await k.galleys(C, s); o.add = await k.add(C, s, 'Seeded', file('au-own.pdf')); return o; });
        await k.step('the set', async () => { await k.as(C, 'au'); return {...(await k.set(C, d, 'au')), stored: k.stored(d)}; });
    });

    // =========================================================================================================== states
    if (isOPS) await part('states', async (k) => {
        let C; const S = {};
        await k.step('seed', async () => { C = await context('t', {mgr: ['manager'], au: ['author']}); const galleys = [G.pdf(), G.html()]; S.A = await C.sub('A', {galleys}); S.F = await C.sub('F', {galleys, datePublished: '2031-03-04'}); S.U = await C.sub('U', {galleys}); S.B = await C.sub('B', {galleys}); S.P = await C.sub('P', {galleys, published: true}); return {t: C.t, S}; });
        const view = async (s, l, o = {}) => { await k.galleys(C, s, o); const m = k.mark(); const items = await k.menu(l, 'View'); if (items.noItem) return items; await k.winIn(); await sleep(1500); const w = await k.winRead(`view-${s.key}-${l}`); return {title: w.title, tabs: w.tabs, fields: w.fields, buttons: w.buttons, dependent: w.dependent, left: await k.closeWin(k.win()), ...k.since(m)}; };
        await k.step('unposted: offers', async () => { await k.as(C, 'au'); return k.offers(C, S.A, 'unposted'); });
        await k.step('the manager posts A, F and U', async () => { await k.as(C, 'mgr'); const o = {box: await k.box(C, S.A, 'au')}; for (const n of ['A', 'F', 'U']) o[n] = await k.post(C, S[n], `post-${n}`); o.boxes = {A: await k.box(C, S.A, 'au'), F: await k.box(C, S.F, 'au')}; return o; });
        await k.step('posted: offers', async () => { await k.as(C, 'au'); return k.offers(C, S.A, 'posted'); });
        for (const l of ['PDF', 'HTML']) await k.step(`posted: "View" on ${l}`, async () => view(S.A, l));
        await k.step('scheduled: offers', async () => k.offers(C, S.F, 'scheduled'));
        await k.step('seeded as posted: offers', async () => k.offers(C, S.P, 'seeded-posted'));
        await k.step('the manager makes version 2 of A and unposts U', async () => { await k.as(C, 'mgr'); return {A: await k.newVersion(C, S.A, 'version'), U: await k.unpost(C, S.U, 'U'), boxes: {A: await k.box(C, S.A, 'au'), U: await k.box(C, S.U, 'au')}}; });
        for (const v of [2, 1]) await k.step(`version ${v}: offers`, async () => { await k.as(C, 'au'); return {...(await k.offers(C, S.A, `version-${v}`, {version: v})), versions: k.versions}; });
        await k.step('version 2: "View"', async () => view(S.A, 'PDF', {version: 2}));
        await k.step('unposted again: offers', async () => k.offers(C, S.U, 'unposted-again'));
        await k.step('the box ticked on U, on A (version 1 posted) and on F (scheduled)', async () => { await k.as(C, 'mgr'); const o = {}; for (const n of ['U', 'A', 'F']) o[n] = await k.box(C, S[n], 'au', true); return o; });
        for (const [n, v] of [['U', null], ['A', 2], ['A', 1], ['F', null]]) await k.step(`box ticked again: ${n}${v || ''}`, async () => { await k.as(C, 'au'); return k.offers(C, S[n], `ticked-${n}${v || ''}`, {version: v}); });
        await k.step('U: "Edit" then', async () => { await k.galleys(C, S.U); return k.edit(C, S.U, 'PDF', 'PDF again'); });
        await k.step('B, never posted: the box unticked', async () => { await k.as(C, 'mgr'); const o = {box: await k.box(C, S.B, 'au', false)}; await k.as(C, 'au'); o.offers = await k.offers(C, S.B, 'unticked'); o.view = await view(S.B, 'HTML'); return o; });
    });

    // ============================================================================================================== own
    if (both) await part('own', async (k) => {
        let C; const S = {}; const se = 'sectionEditor';
        await k.step('seed', async () => {
            C = await context('o', {mgr: ['manager'], ma: ['manager', 'author'], sa: [se, 'author'], ...(isOJS ? {la: ['layoutEditor', 'author']} : {})}); const galleys = [G.pdf()];
            S.ma = await C.sub('ma', {...toProd, by: 'ma', galleys}); S.sa = await C.sub('sa', {...toProd, by: 'sa', galleys, participants: [C.p('sa', se, {canChangeMetadata: false})]}); S.sb = await C.sub('sb', {...toProd, by: 'sa', galleys}); if (isOJS) S.la = await C.sub('la', {...toProd, by: 'la', galleys, participants: [C.p('la', 'layoutEditor')]});
            for (const x of ['ma', 'sa']) S[`${x}p`] = await C.sub(`${x}p`, {...toProd, by: x, galleys, published: true, ...(x === 'sa' ? {participants: [C.p('sa', se, {canChangeMetadata: false})]} : {})}); return {t: C.t, S};
        });
        for (const [who, n] of [['ma', 'ma'], ['ma', 'map'], ['sa', 'sa'], ['sa', 'sap'], ['sa', 'sb'], ...(isOJS ? [['la', 'la']] : [])]) for (const view of ['editorial', 'mySubmissions']) await k.step(`${who} on ${n} in ${view}`, async () => {
            await k.as(C, who); const o = await k.offers(C, S[n], `${n}-${view}`, {view}); const row = (o.rows || []).map((x) => x.split(' · ')[0]).find((x) => /^PDF/.test(x)); const items = (o.menus || {})[row]; if (!Array.isArray(items) || !items.includes('Edit')) return o; await k.galleys(C, S[n], {view}); o.edit = await k.edit(C, S[n], row, `PDF ${view.slice(0, 2)}`, {view, snap: `edit-${n}-${view}`}); return o;
        });
    });

    // =========================================================================================================== window
    if (both) await part('window', async (k) => {
        let C, I; const S = {}; const {page} = k; const deps = () => k.win().locator('[id^="dependentFilesGridDiv"], [id*="ependentFiles"]').first();
        const uploadDependent = async (f, component) => { await deps().locator('a').filter({hasText: /^\s*Upload File\s*$/}).first().click(); await sleep(1500); await k.wizIn(); const u = await k.upload(f, component); await sleep(2500); await k.wait(500); return u; };
        const look = async (s, l, item, label, o = {}) => { await k.galleys(C, s, o); const m = k.mark(); const items = await k.menu(l, item); if (items.noItem) return items; await k.winIn(); await sleep(2000); const w = await k.winRead(label); return {items, title: w.title, tabs: w.tabs, fields: w.fields, buttons: w.buttons, dependent: w.dependent, ...k.since(m)}; };
        await k.step('seed', async () => { C = await context('w', {mgr: ['manager'], au: ['author']}); S.A = await C.sub('A', {...toProd, galleys: [G.pdf(), G.html('Seeded')]}); S.X = await C.sub('X', {...toProd, galleys: [G.remote()]}); return {t: C.t, S}; });
        await k.step('the menu of a PDF and of an HTML galley', async () => { await k.as(C, 'mgr'); const o = await k.offers(C, S.A, 'menus'); o.elsewhere = await page.evaluate(() => { const r = document.querySelector('[data-cy="workflow-primary-items"]'); return [...r.querySelectorAll('a, button, [title], [aria-label]')].map((e) => `${e.tagName.toLowerCase()} ${(e.innerText || '').trim()} title=${e.getAttribute('title')} aria=${e.getAttribute('aria-label')}`); }); return o; });
        await k.step('"Create New Galley"', async () => { await k.galleys(C, S.A); const m = k.mark(); await k.addOpen(); await sleep(1000); const w = await k.winRead('create'); await loc(page, 'the "Galleys" list', page.locator('[data-cy="galley-manager"]')); await loc(page, 'the galley window\'s form', page.locator(`form#${isOPS ? 'preprint' : 'article'}GalleyForm`)); return {title: w.title, tabs: w.tabs, fields: w.fields, buttons: w.buttons, dependent: w.dependent, text: w.text, left: await k.closeWin(k.win(), 'Cancel'), ...k.since(m)}; });
        await k.step('"Edit" on the PDF', async () => { const o = await look(S.A, 'PDF', 'Edit', 'edit-pdf'); o.left = await k.closeWin(k.win(), 'Cancel'); return o; });
        await k.step('"Edit" on the HTML, a dependent file and its menu', async () => {
            const o = await look(S.A, 'Seeded', 'Edit', 'edit-html'); o.upload = await uploadDependent(file('plot.png'), 'Image'); o.list = (await k.winRead('dependent-listed')).dependent; await loc(page, 'the "Dependent Files" list in the galley window', page.locator('[id^="dependentFilesGridDiv"]')); const row = deps().locator('tr.gridRow').filter({hasText: 'plot.png'}).first(); await row.locator('a.show_extras').click(); await sleep(700); o.items = (await deps().locator('tr.row_controls a').filter({visible: true}).allInnerTexts()).map((x) => flat(x)); await k.snap('dependent-menu');
            await deps().locator('tr.row_controls a').filter({visible: true, hasText: 'More Information'}).first().click(); await sleep(1800); await k.wait(700); o.information = flat(await k.top().innerText(), 500); await k.snap('dependent-information'); await k.closeWin(k.top()); o.left = await k.closeWin(k.win(), 'Cancel'); return o;
        });
        await k.step('"Edit" on an XML galley, one without a file and a remote one', async () => { const o = {}; await k.galleys(C, S.X); await k.add(C, S.X, 'NoFile', null); for (const [l, f] of [['XML', file('galley.xml', '../../../../ojs/playwright/fixtures/files/article.xml')], ['HTM', file('other.html')]]) { await k.galleys(C, S.X); await k.add(C, S.X, l, f); } for (const l of ['Remote', 'NoFile', 'XML', 'HTM']) { o[l] = await look(S.X, l, 'Edit', `edit-${l}`); await k.closeWin(k.win(), 'Cancel'); } return o; });
        if (isOPS) await k.step('the address of the "Identifiers" form, "Publisher ID" never saved', async () => { await k.as(C, 'mgr'); const o = {saved: sql(app, `select setting_name, setting_value from server_settings where server_id=${C.id} and setting_name='enablePublisherId'`)}; const id = sql(app, `select galley_id from publication_galleys where publication_id=${S.A.pub} order by galley_id limit 1`).trim(); const r = await page.request.get(app.url(`/index.php/${C.t}/$$$call$$$/grid/preprint-galleys/preprint-galley-grid/identifiers?submissionId=${S.A.id}&publicationId=${S.A.pub}&representationId=${id}`)); return {...o, http: r.status(), body: flat(await r.text(), 200)}; });
        for (const [caret, way] of [['in the box', 'Close'], ['out of it', 'Close'], ['in the box', 'Cancel'], ['out of it', 'Cancel']]) await k.step(`a label typed, caret ${caret}, "${way}"`, async () => { await look(S.A, 'PDF', 'Edit', null); const b = k.win().locator('input[name="label"]'); await b.click(); await page.keyboard.press('End'); await page.keyboard.type(' typed', {delay: 10}); if (caret === 'out of it') await b.press('Tab'); await sleep(300); const o = {left: await k.closeWin(k.win(), way)}; o.now = (await k.now()).rows; return o; });
        if (isOPS) {
            await k.step('the manager and the Author each add an HTML galley', async () => { const o = {}; await k.galleys(C, S.A); o.mgr = await k.add(C, S.A, 'Mgr HTML', file('mgr.html')); await k.as(C, 'au'); await k.galleys(C, S.A); o.au = await k.add(C, S.A, 'Au HTML', file('au.html')); return o; });
            for (const l of ['Seeded', 'Mgr HTML', 'Au HTML', 'PDF']) await k.step(`the Author's "Edit" on ${l}`, async () => { await k.as(C, 'au'); const o = await look(S.A, l, 'Edit', `au-edit-${l}`); await sleep(6000); o.sixSecondsOn = (await k.winRead()).dependent; if (l === 'Au HTML') { o.upload = await uploadDependent(file('own.png', 'figure.png'), 'Image'); o.list = (await k.winRead('au-dependent')).dependent; } o.left = await k.closeWin(k.win(), 'Cancel'); return o; });
            await k.step('the manager posts it', async () => { await k.as(C, 'mgr'); return k.post(C, S.A, 'post'); });
            for (const l of ['Seeded', 'Mgr HTML', 'Au HTML', 'PDF']) await k.step(`posted, the Author's "View" on ${l}`, async () => { await k.as(C, 'au'); const o = await look(S.A, l, 'View', `au-view-${l}`); await sleep(6000); o.sixSecondsOn = (await k.winRead()).dependent; o.left = await k.closeWin(k.win()); return o; });
        }
        // the "Identifiers" tab: "Enable for Galleys" on
        await k.step('seed with identifiers', async () => { I = await context('i', {mgr: ['manager'], au: ['author'], sn: ['sectionEditor']}, {enablePublisherId: ['galley']}); const x = {...toProd, participants: [I.p('sn', 'sectionEditor', {canChangeMetadata: false})], galleys: [G.pdf()]}; S.I = await I.sub('I', x); S.J = await I.sub('J', {...x, published: true}); return {t: I.t}; });
        const ident = async (who, s, item) => { C = I; await k.as(I, who); const o = await look(s, 'PDF', item, `ident-${who}-${s.key}`); if (o.noItem) return o; const tab = k.win().locator('[role=tab] a, [role=tab]').filter({hasText: /^\s*Identifiers\s*$/}).last(); if (!(await tab.count())) return {...o, noTab: true}; await tab.click(); await sleep(1500); await k.wait(700); const d = page.locator('[role="dialog"]:visible').last(); o.tab = await windowRead(d); await k.snap(`ident-${who}-${s.key}-tab`); o.left = await k.closeWin(d); return o; };
        await k.step('identifiers: the manager', async () => ident('mgr', S.I, 'Edit'));
        await k.step('identifiers: the section editor or Moderator, "Permissions" unticked', async () => ident('sn', S.I, 'Edit'));
        if (isOPS) { await k.step('identifiers: the Author before posting', async () => ident('au', S.I, 'Edit')); await k.step('identifiers: the Author once posted', async () => ident('au', S.J, 'View')); }
    });

    // ========================================================================================================== setting
    if (both) await part('setting', async (k) => {
        let C; const S = {}; const {page} = k;
        await k.step('seed', async () => { C = await context('g', {mgr: ['manager'], au: ['author']}, isOJS ? {roles: {author: {permitMetadataEdit: true}}} : {}); S.A = await C.sub('A', {...toProd, galleys: [G.pdf()]}); return {t: C.t, S}; });
        await k.step('ticked: the Author', async () => { await k.as(C, 'au'); return k.offers(C, S.A, 'ticked'); });
        await k.step('the manager unticks it', async () => { await k.as(C, 'mgr'); return {role: await k.role(C, false, 'untick'), box: await k.box(C, S.A, 'au')}; });
        await k.step('unticked: the Author', async () => { await k.as(C, 'au'); return k.offers(C, S.A, 'unticked'); });
        if (isOPS) {
            const W = require(path.join(LINE, 'apps/ops/playwright/pages/SubmissionWizardPages.js'));
            await k.step('unticked: a preprint begun, "Add File", submitted', async () => {
                await k.as(C, 'au'); const o = {}; await page.goto(app.url(W.startUrl(C.t))); await k.wait(); await W.beginSubmission(page, {title: `K1 begun ${C.t}`}); o.id = Number(new URL(page.url()).searchParams.get('id')); S.N = {id: o.id, key: 'N'};
                const body = page.frameLocator('iframe[id*="abstract-control-en"]').locator('body'); await body.waitFor({timeout: T}); await body.click(); await body.pressSequentially('An abstract.');
                await W.continueTo(page, 'Upload Files'); await k.wait(800); await k.snap('wizard-files'); o.links = (await W.galleyGrid(page).locator('a').filter({visible: true}).allInnerTexts()).map((x) => flat(x)).filter(Boolean);
                await W.addGalleyFile(page); await k.snap('wizard-added'); await W.galleyRows(page).first().locator('a.show_extras').click().catch(() => {}); await sleep(700); o.rowItems = (await W.galleyGrid(page).locator('tr.row_controls a').filter({visible: true}).allInnerTexts()).map((x) => flat(x)); await k.snap('wizard-row');
                await W.continueTo(page, 'Contributors'); await W.continueTo(page, 'For Readers'); await W.setRelationStatus(page); await W.openReview(page); await W.confirmSubmit(page); await k.snap('wizard-submitted'); return o;
            });
            await k.step('unticked: the submitted preprint', async () => { const o = await k.offers(C, S.N, 'unticked-new'); await k.galleys(C, S.N); await k.menu('PDF', 'View'); await k.winIn(); const w = await k.winRead('unticked-view'); o.view = {title: w.title, fields: w.fields, buttons: w.buttons}; await k.closeWin(k.win()); return o; });
        }
        await k.step('the manager ticks it again', async () => { await k.as(C, 'mgr'); const o = {role: await k.role(C, true, 'tick'), box: await k.box(C, S.A, 'au')}; if (S.N) o.new = await k.box(C, S.N, 'au'); return o; });
        for (const n of ['A', 'N']) if (S[n]) await k.step(`ticked again: ${n}`, async () => { await k.as(C, 'au'); const o = await k.offers(C, S[n], `ticked-again-${n}`); if (isOPS) { await k.galleys(C, S[n]); o.edit = await k.edit(C, S[n], 'PDF', 'PDF au'); } return o; });
    });

    // ========================================================================================================= versions
    if (both) await part('versions', async (k) => {
        let C, s, one;
        await k.step('seed', async () => { C = await context('v', {mgr: ['manager'], au: ['author']}); s = await C.sub('A', {...toProd, galleys: [G.pdf('First')], published: true}); one = await C.sub('B', {...toProd, galleys: [G.pdf('Only')]}); return {t: C.t, s, one}; });
        await k.step('one version', async () => { await k.as(C, 'mgr'); const r = await k.galleys(C, one, {label: 'one'}); return {menu: r.menu, ...brief(r), address: k.page.url().replace(/^.*\?/, '')}; });
        await k.step('version 2 made, its galley renamed', async () => { const o = {made: await k.newVersion(C, s, 'new')}; o.galleys = brief(await k.galleys(C, s)); o.edit = await k.edit(C, s, 'First', 'Second'); return o; });
        for (const who of ['mgr', 'au']) await k.step(`two versions: ${who}`, async () => {
            await k.as(C, who); const o = {}; const land = await k.open(C, s, {view: who === 'au' ? 'mySubmissions' : 'editorial'}); o.landing = {heading: land.heading, menu: land.menu, left: land.left}; await k.press('Galleys'); await k.wait(700); o.opened = brief(await k.snap(`${who}-opened`)); o.entries = await k.choose(1); o.v1 = brief(await k.snap(`${who}-v1`)); o.v1menu = (await k.read()).menu; await k.press('Contributors'); await k.wait(600); o.contributors = (await k.read()).left; await k.press('Galleys'); await k.wait(600); o.backOnGalleys = brief(await k.read()); await k.choose(2); o.v2 = brief(await k.read()); await k.choose(1);
            o.address = k.page.url().replace(/^.*\?/, ''); await k.page.reload(); await k.settle(); o.reloaded = brief(await k.snap(`${who}-reloaded`)); return o;
        });
    });

    // ============================================================================================================ order
    if (both) await part('order', async (k) => {
        let C, s; const {page} = k; const btn = (n) => k.region('primary-items').locator('button').filter({hasText: new RegExp(`^\\s*${n}\\s*$`)}).first(); const names = async () => (await k.read()).rows.map((x) => x.name);
        await k.step('seed', async () => { C = await context('d', {mgr: ['manager'], au: ['author']}); s = await C.sub('A', {...toProd, galleys: [G.pdf('One'), G.pdf('Two'), G.pdf('Three')]}); return {t: C.t, s}; });
        await k.step('ordering mode', async () => {
            await k.as(C, 'mgr'); await k.galleys(C, s, {label: 'before'}); const o = {before: await names()}; await btn('Order').click(); await sleep(500); o.mode = brief(await k.snap('mode')); const rows = page.locator('[data-cy="galley-manager"] tbody tr');
            o.arrows = await rows.evaluateAll((tr) => tr.map((r) => [...r.querySelectorAll('button')].map((b) => ({text: b.innerText.trim(), aria: b.getAttribute('aria-label'), title: b.getAttribute('title'), disabled: b.disabled})))); o.exposed = await axExposure(page, '[data-cy="galley-manager"] tbody').catch((e) => flat(e.message, 100));
            await rows.first().locator('button').first().click(); await sleep(400); o.firstUp = await names(); await rows.last().locator('button').last().click(); await sleep(400); o.lastDown = await names(); await rows.first().locator('button').last().click(); await sleep(400); o.moved = await names(); o.stored = k.stored(s); return o;
        });
        await k.step('left for another page without "Save Order"', async () => { const m = k.mark(); await k.press('Contributors'); await k.wait(700); const o = {on: (await k.read()).heading, over: (await k.read()).over}; await k.press('Galleys'); await k.wait(700); o.back = brief(await k.snap('left')); o.asked = k.since(m); await k.galleys(C, s); o.reloaded = await names(); return o; });
        await k.step('left by a reload, and by the panel\'s "Close"', async () => { const o = {}; for (const way of ['reload', 'Close']) { await k.galleys(C, s); const m = k.mark(); await btn('Order').click(); await sleep(400); await page.locator('[data-cy="galley-manager"] tbody tr').first().locator('button').last().click(); await sleep(400); const moved = await names(); if (way === 'reload') { await page.reload(); await k.settle(); } else { await k.panel().locator('[data-cy="sidemodal-header"] button').filter({hasText: /Close/}).first().click().catch(async () => { await k.panel().getByRole('button', {name: 'Close', exact: true}).first().click(); }); await k.wait(800); } o[way] = {moved, ...k.since(m)}; await k.galleys(C, s); o[way].after = await names(); } return o; });
        await k.step('a galley added before any order is saved', async () => { await k.galleys(C, s); return {...(await k.add(C, s, 'Before', file('before.pdf'))), stored: k.stored(s)}; });
        await k.step('"Save Order"', async () => { await k.galleys(C, s); return {...(await k.order(C, s, {snap: 'saved'})), stored: k.stored(s)}; });
        await k.step('a galley added after it', async () => { await k.galleys(C, s); return {...(await k.add(C, s, 'After', file('after.pdf'))), stored: k.stored(s)}; });
        await k.step('"Order", "Save Order" fixes its place', async () => { await k.galleys(C, s); return {...(await k.order(C, s)), stored: k.stored(s)}; });
        await k.step('"Add galley" pressed in ordering mode', async () => { await k.galleys(C, s); const m = k.mark(); await btn('Order').click(); await sleep(400); await k.addOpen(); const w = await k.winRead('add-in-mode'); await k.closeWin(k.win(), 'Cancel'); return {title: w.title, after: brief(await k.read()), ...k.since(m)}; });
        await k.step('the Author sees that order', async () => { await k.as(C, 'au'); return k.offers(C, s, 'author'); });
    });

    // ============================================================================================================ admin
    if (both) await part('admin', async (k) => {
        const {page} = k;
        for (const role of [isOJS ? 'copyeditor' : 'editorialBoardMember', 'sectionEditor', ...(isOJS ? ['layoutEditor'] : [])]) { let C; const S = {};
        await k.step(`seed: ${role}`, async () => { C = await context(`x${role[0]}`, {mgr: ['manager'], au: ['author']}, {users: [{username: 'admin', roles: [role]}]}); const galleys = [G.pdf('One'), G.html('Two')]; S.A = await C.sub('A', {...toProd, galleys}); S.M = await C.sub('M', {...toProd, galleys, participants: [{username: 'admin', role, canChangeMetadata: false}]}); S.P = await C.sub('P', {...toProd, galleys, published: true}); return {t: C.t, S}; });
        await k.step(`the manager role ended, ${role} left`, async () => {
            await k.as(C, 'mgr'); const o = {}; await page.goto(app.url(`/index.php/${C.t}/en/management/settings/access`)); await k.wait(); const row = page.locator('table tr').filter({hasText: 'admin@mail.test'}).first(); await row.waitFor({timeout: T}); await row.locator('button').last().click(); o.menu = (await page.locator('[role="menuitem"]:visible').allInnerTexts()).map((x) => flat(x)); await k.snap('row-menu'); await page.locator('[role="menu"]:visible').first().press('Escape').catch(() => {});
            // a manager may not administer the Site Administrator's account; the administrator ends the role themselves
            await k.as(C, 'admin'); await page.goto(app.url(`/index.php/${C.t}/en/management/settings/access`)); await k.wait(); const own = page.locator('table tr').filter({hasText: 'admin@mail.test'}).first(); await own.waitFor({timeout: T}); await own.locator('button').last().click(); await page.locator('[role="menuitem"]:visible').filter({hasText: /^\s*Edit\s*$/}).first().click(); await page.waitForURL(/settings\/user\/\d+/, {timeout: T}); await k.wait();
            const rr = page.locator('tr').filter({has: page.getByRole('button', {name: /Remove Role/i})}); await rr.first().waitFor({timeout: T}); o.before = (await rr.allInnerTexts()).map((x) => flat(x, 60)); await rr.filter({hasText: /manager/i}).first().getByRole('button', {name: /Remove Role/i}).click(); const d = page.locator('[role="dialog"]:visible').filter({hasText: /Remove Role/i}).last(); await d.waitFor({timeout: T}); await d.getByRole('button', {name: /^Remove Role$/i}).click(); await k.wait(1500); o.after = (await rr.allInnerTexts()).map((x) => flat(x, 60)); await k.snap('role-ended'); k.forget(); return o;
        });
        for (const n of ['A', 'M', 'P']) await k.step(`admin, ${role} only, on ${{A: 'one not theirs', M: 'one assigned to them', P: 'a published one not theirs'}[n]}`, async () => { await k.as(C, 'admin'); const o = await k.offers(C, S[n], `admin-${role}-${n}`); if (o.rows && o.rows.length) { o.set = await k.set(C, S[n], `admin ${n}`); o.stored = k.stored(S[n]); }; return o; });
        }
    });

    // ============================================================================================================== omp
    if (isOMP) await part('omp', async (k) => {
        let C, s; await k.step('seed', async () => { C = await context('b', {mgr: ['manager'], se: ['sectionEditor'], au: ['author']}); s = await C.sub('A', {decisions: ['skipInternalReview', 'skipExternalReview', 'sendToProduction'], participants: [C.p('se', 'sectionEditor')]}).catch(async () => C.sub('A', {participants: [C.p('se', 'sectionEditor')]})); return {t: C.t, s}; });
        for (const who of ['mgr', 'se', 'au']) await k.step(who, async () => { await k.as(C, who); const o = await k.offers(C, s, who); o.menu = (await k.read()).menu; if (await k.press('Publication Formats')) o.formats = flat((await k.snap(`${who}-formats`)).primary, 200); return o; });
    });
});
