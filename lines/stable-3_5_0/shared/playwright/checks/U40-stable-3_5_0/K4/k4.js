// U40 "Publication metadata" on stable-3_5_0, claim check chunk K4: a published or scheduled version, the Author's lock and
// the submission language, on OJS, OMP and OPS.
// Spec: lines/stable-3_5_0/docs/specs/U40-publication-metadata.md: the Actors row "Change the submission language", Rules 8,
// 9 and 13, the Side effects bullets on the Author's permission and on the language, register A4, A5, A6, A14, A15, A19 and
// A22 (and the retired A16, OJS1), notes td4, td13, td15, td20, td21 (td31 for the banners in French).
// Reads lib.js beside it and, through it, the version's StageParticipantsPages.js; no other script. No assertions: every
// screen is saved with screen() as <part>-<label>-<run>-<app>.json (and .png), what a part read is in
// <part>-facts-<run>-<app>.json; a step that throws leaves a FAILED line, an entry in the part's `failed`, exit code 0.
//
// Re-run, twice (PROBE_RUN=s1, then s2), the version's probe servers up, one PART per call or several:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U40-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=who \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U40-stable-3_5_0/K4/k4.js
// The script takes the slot's shared app lock itself and gives it up between screens every HOLD seconds, so it is NOT
// wrapped in bin/app-lock.sh. Every part seeds its own scratch context, so parts run side by side (bin/par.sh).
// STEP=<regexp> beside one PART runs that part's matching steps alone (its seed step always runs).
//   who      one account per role on a one-version unpublished submission: the language line and "Change" on the pages and a
//            stage screen; then the change itself, "Confirm" included, by everyone who is offered it
//   states   the manager, an editor and the Author through every page: one version unpublished, published, unpublished
//            again, two versions, scheduled, declined; a save on a published version read signed out; the change on a
//            scheduled item
//   lock     the Author's "Permissions" box and pages through publish, unpublish, schedule, unschedule and a new version;
//            the box ticked again by the manager, an Editor and a Section Editor; the banners in French
//   panel    the panel itself: its texts, the boxes, refusals, the ways out, a stored French title, sections without an
//            abstract and with a word limit, one language, a language taken off the journal's list, unsaved text beneath
//   names    contributors, affiliations and files before and after a change, and the Activity Log
//   refuse   a Confirm in one tab after a publish, or a second version, in another
//   early    the language picked before the panel has loaded: on an ordinary link, with a slow server, on two slow links
//   slow     the title typed as the box appears: on an ordinary link, on "Slow 4G", half a second later, on a very slow one
const L = require('./lib.js');
const {forEachApp, harness, wfRead, sleep, flat, slug, rel, T, launch, signIn, screen, shot, record, loc, note, idle, tag} = L;

forEachApp(async (app) => {
    const {isOJS, isOMP, isOPS, RUN, WORD, W, ROLE, toProd, toCopy, PROD, issue1, context, part, lang, FR} = harness(app);
    const far = isOJS ? {} : {datePublished: '2031-03-04'};
    const yes = {canChangeMetadata: true}, no = {canChangeMetadata: false};
    const brief = (r) => ({heading: r.heading, lang: r.lang, change: r.change, save: r.save, ...(r.banner ? {banner: r.banner} : {}), ...(r.noAccess ? {noAccess: true} : {})});

    // ================================================================================================================== who
    await part('who', async (k) => {
        const people = {mgr: ['manager'], se: ['sectionEditor'], sn: ['sectionEditor'], sr: ['sectionEditor'], au: ['author'], ay: ['author'],
            ...(isOPS ? {mo: ['manager', 'sectionEditor'], eb: ['editorialBoardMember'], ep: ['editorialBoardMember']} : {ed: ['editor'], ea: ['editor'], pe: ['productionEditor'], ce: ['copyeditor'], cp: ['copyeditor'], le: ['layoutEditor'], lp: ['layoutEditor'], ml: ['manager', 'layoutEditor'], mp: ['manager', 'layoutEditor'], ...(isOJS ? {ge: ['guestEditor'], gx: ['guestEditor']} : {})})};
        const as = {se: ['sectionEditor'], sn: ['sectionEditor', no], sr: ['sectionEditor', {recommendOnly: true}], ay: ['author', yes], mo: ['sectionEditor', no], eb: ['editorialBoardMember', no], ep: ['editorialBoardMember', yes], ea: ['editor'], ce: ['copyeditor'], cp: ['copyeditor', yes], le: ['layoutEditor'], lp: ['layoutEditor', yes], ml: ['layoutEditor'], mp: ['layoutEditor', yes], ge: ['guestEditor'], gx: ['guestEditor', yes]};
        let C; const S = {}; const copy = ['ce', 'cp'];
        const plan = Object.keys(people).concat('admin');
        await k.step('seed', async () => {
            C = await context('w', people, isOPS ? {roles: {editorialBoardMember: {stages: {production: true}}}} : {});
            const all = Object.entries(as).filter(([p]) => people[p]).map(([p, [r, o]]) => C.p(p, r, o || {}));
            S.P = await C.sub('P', {...toProd, participants: all}); if (!isOPS) S.C = await C.sub('C', {...toCopy, participants: all});
            for (const p of plan) S[p] = await C.sub(`X${p}`, {...(copy.includes(p) ? toCopy : toProd), ...(p === 'au' ? {} : {participants: as[p] ? [C.p(p, as[p][0], as[p][1] || {})] : []})});
            return {t: C.t, S};
        });
        for (const p of plan) await k.step(`reads: ${p}`, async () => {
            await k.as(C, p); const view = p === 'au' || p === 'ay' ? 'mySubmissions' : 'editorial'; const o = {}; const s = copy.includes(p) ? S.C : S.P;
            await k.open(C, s, {view}); await k.okAll(); o.landing = brief((await k.snap(`${p}-landing`)).i);
            for (const e of ['Title & Abstract', 'Metadata', 'Contributors', 'Permissions & Disclosure']) if (await k.press(e)) o[e] = brief((await k.snap(`${p}-${slug(e)}`)).i); else o[e] = 'no entry';
            for (const e of ['Copyediting', 'Production']) if (await k.press(e)) { await k.okAll(); o[e] = brief((await k.snap(`${p}-${slug(e)}`)).i); } return o;
        });
        for (const p of plan.filter((x) => x !== 'au')) await k.step(`changes: ${p}`, async () => {
            await k.as(C, p); const view = p === 'ay' ? 'mySubmissions' : 'editorial'; await k.open(C, S[p], {view}); await k.okAll(); if (!(await k.press('Title & Abstract'))) return 'no entry'; await k.ready(); const r = await wfRead(k.page); if (!r.change) return {offered: false, lang: r.lang, save: r.save};
            const m = k.mark(); const o = {offered: true, ...(await k.change(`w-${p}`))}; await k.open(C, S[p]); await k.okAll(); await k.press('Title & Abstract'); await k.ready(); const a = (await k.snap(`w-${p}-reloaded`)).i; o.reloaded = {left: a.left, form: await k.lang.form()}; o.stored = k.stored(S[p]); return {...o, ...k.since(m)};
        });
    });

    // =============================================================================================================== states
    await part('states', async (k) => {
        const {page} = k; let C; const S = {};
        await k.step('seed', async () => {
            C = await context('s', {mgr: ['manager'], se: ['sectionEditor'], au: ['author'], ...(isOPS ? {} : {le: ['layoutEditor']})});
            const participants = [C.p('se', 'sectionEditor'), ...(isOPS ? [] : [C.p('le', 'layoutEditor')])];
            S.A = await C.sub('A', {...toProd, participants}); S.B = await C.sub('B', {...toProd, participants, ...far}); S.D = await C.sub('D', {participants, decisions: [isOPS ? 'decline' : 'initialDecline']}); return {t: C.t, S};
        });
        const guest = async (s) => { const g = await launch(app); try { await g.page.goto(app.url(`/index.php/${C.t}/en/${isOMP ? 'catalog/book' : isOPS ? 'preprint/view' : 'article/view'}/${s.id}`)); await idle(g.page); return flat(await g.page.locator('h1').last().innerText(), 200); } finally { await g.close(); } };
        const all = async (state, s, o = {}) => { for (const w of ['mgr', 'au']) await k.step(`${state}: ${w}`, async () => { await k.as(C, w); return k.tour(C, s, `${slug(state)}-${w}`, {view: w === 'au' ? 'mySubmissions' : 'editorial', ...o}); }); };
        const go = async (s) => { await k.as(C, 'mgr'); await k.open(C, s); await k.okAll(); await k.press('Title & Abstract'); await k.ready(); };
        await all('A unpublished', S.A);
        await k.step('A published on screen', async () => { await go(S.A); return k.publish('A-publish'); });
        await all('A published', S.A);
        for (const w of isOPS ? ['se'] : ['se', 'le']) await k.step(`A published: ${w}`, async () => { await k.as(C, w); return k.tour(C, S.A, `a-published-${w}`); });
        await k.step('A published: a save read signed out', async () => { const o = {before: await guest(S.A)}; await go(S.A); o.typed = await k.type(' amended'); o.save = await k.save(); o.after = await guest(S.A); await go(S.A); o.reloaded = await k.title(); return o; });
        await k.step('A unpublished on screen', async () => { await go(S.A); return k.takeBack('A-unpublish'); });
        await all('A unpublished again', S.A);
        await k.step('A published again, new version', async () => { await go(S.A); const o = {publish: await k.publish('A-publish2')}; await k.press('Title & Abstract'); o.version = await k.newVersion('A-v2'); return o; });
        for (const v of [2, 1]) await all(`A two versions, on ${v}`, S.A, {version: v});
        await k.step('A version 1 unpublished beside version 2', async () => { await go(S.A); await k.choose(1); const o = {back: await k.takeBack('A-v1-unpublish')}; await k.press('Title & Abstract'); for (const v of [1, 2]) { await k.choose(v); o[`v${v}`] = brief((await k.snap(`A-none-published-v${v}`)).i); } return o; });
        await all('B unscheduled', S.B, {snaps: false});
        await k.step('B scheduled on screen', async () => { await go(S.B); return k.publish('B-schedule', {issue: '2'}); });
        await all('B scheduled', S.B);
        await k.step('B: the language changed while scheduled', async () => { await go(S.B); const m = k.mark(); const o = {before: brief(await wfRead(page)), left: (await wfRead(page)).left, change: await k.change('B')}; await go(S.B); const r = (await k.snap('B-reloaded')).i; return {...o, reloaded: {left: r.left, right: r.right, lang: r.lang, form: await k.lang.form()}, stored: k.stored(S.B), ...k.since(m)}; });
        await k.step('B unscheduled on screen', async () => { await go(S.B); return k.takeBack('B-unschedule'); });
        await k.step('D declined', async () => { await k.as(C, 'mgr'); return k.tour(C, S.D, 'd-mgr'); });
    });

    // ================================================================================================================= lock
    await part('lock', async (k) => {
        const {page} = k; let C; const S = {};
        const ED = isOPS ? 'm2' : 'ed';
        await k.step('seed', async () => {
            C = await context('l', {mgr: ['manager'], [ED]: [isOPS ? 'manager' : 'editor'], se: ['sectionEditor'], au: ['author'], co: ['author']});
            const participants = [C.p('se', 'sectionEditor'), C.p('co', 'author', yes)];
            for (const n of ['A', 'E', 'N']) S[n] = await C.sub(n, {...toProd, participants}); S.B = await C.sub('B', {...toProd, participants, ...far}); return {t: C.t, S};
        });
        const go = async (s, who = 'mgr') => { await k.as(C, who); await k.open(C, s); await k.okAll(); await k.press('Title & Abstract'); await k.ready(); };
        const box = async (s, p, want, by = 'mgr') => { await k.as(C, by); return k.box(C, s, p, want, PROD, ROLE.au); };
        const boxes = async (s) => ({au: (await box(s, 'au')).box, co: (await box(s, 'co')).box});
        const author = async (s, label, {who = 'au', version = null} = {}) => {
            await k.as(C, who); const m = k.mark(); await k.open(C, s, {view: 'mySubmissions'}); await k.okAll(); const o = {}; await k.press('Title & Abstract'); if (version) await k.choose(version); await k.ready(); const r = (await k.snap(`${label}-ta`)); o.ta = {...brief(r.i), left: r.i.left, right: r.i.right, notices: r.s.notices};
            const x = `q${Math.random().toString(36).slice(2, 6)}`; o.typed = await k.type(` ${x}`); o.saved = await k.save();
            for (const e of ['Contributors', 'Metadata', 'References']) if (await k.press(e)) o[e] = {...brief((await k.snap(`${label}-${slug(e)}`)).i), ...(e === 'Contributors' ? {buttons: (await k.region('primary-items').getByRole('button').allInnerTexts()).map((y) => flat(y, 40)).filter(Boolean)} : {})};
            await page.reload(); await k.settle(); await k.okAll(); await k.press('Title & Abstract'); if (version) await k.choose(version); await k.ready(); o.kept = (await k.title() || '').includes(x); return {...o, ...k.since(m)};
        };
        if (!isOPS) await k.step('A: au before any box', () => author(S.A, 'a-untouched'));
        await k.step('boxes as made', () => boxes(S.A));
        if (!isOPS) await k.step('boxes ticked for au', async () => { const o = {}; for (const n of ['A', 'B', 'E', 'N']) o[n] = await box(S[n], 'au', true); return o; });
        await k.step('A: au, box ticked, unpublished', () => author(S.A, 'a-before'));
        await k.step('A: co, box ticked, unpublished', () => author(S.A, 'a-before-co', {who: 'co'}));
        await k.step('A published', async () => { await go(S.A); return k.publish('lock-A'); });
        await k.step('A: boxes after publishing', () => boxes(S.A));
        await k.step('A: au, published', () => author(S.A, 'a-published'));
        await k.step('A: banners in French', async () => {
            const o = {}; for (const w of ['au', 'mgr']) { await k.as(C, w); await page.goto('about:blank'); await page.goto(app.url(`/index.php/${C.t}/fr_CA/dashboard/${w === 'au' ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${S.A.id}`)); await k.settle(); const l = (await k.snap(`fr-${w}-landing`)).i; o[w] = {menu: l.menu, pages: []};
                const n = await page.locator('[role=dialog] nav a').count(); for (let i = 0; i < n; i++) { const a = k.panel().locator('nav a').nth(i); const nested = /!px-(7|9|10|12)\b/.test(await a.getAttribute('class') || ''); if (!nested || !(await a.isVisible())) continue; await a.click(); await k.wait(500); const s = (await k.snap(`fr-${w}-${i}`)); const text = flat(s.s.text && s.s.text.dialog, 6000) || ''; o[w].pages.push({heading: s.i.heading, left: s.i.left, banner: (text.match(/##publication\.edit\w+##|Cette version a été[^.]*\.|Attention[^.]*\.[^.]*\./) || [])[0] || null}); } }
            return o;
        });
        await k.step('back to English', async () => { for (const w of ['au', 'mgr']) { await k.as(C, w); await page.goto(app.url(`/index.php/${C.t}/en/dashboard/mySubmissions`)); await idle(page); } });
        await k.step('A unpublished', async () => { await go(S.A); return k.takeBack('lock-A-back'); });
        await k.step('A: boxes after unpublishing', () => boxes(S.A));
        await k.step('A: au, unpublished', () => author(S.A, 'a-back'));
        await k.step('A: co, unpublished', () => author(S.A, 'a-back-co', {who: 'co'}));
        await k.step('A: the Section Editor ticks the box', async () => { const m = k.mark(); const set = await box(S.A, 'au', true, 'se').catch((e) => `the window stays: ${flat(e.message, 120)}`); const s = await k.snap('se-box-ok'); return {set, over: s.i.others, notices: s.s.notices, ...k.since(m), then: (await box(S.A, 'au')).box}; });
        await k.step('A: the manager ticks the box', async () => ({set: await box(S.A, 'au', true), then: (await box(S.A, 'au')).box}));
        await k.step('A: au, box ticked again', () => author(S.A, 'a-ticked'));
        await k.step('E published and unpublished', async () => { await go(S.E); const p = await k.publish('lock-E'); await k.press('Title & Abstract'); return {p, back: await k.takeBack('lock-E-back')}; });
        await k.step('E: the Editor ticks the box', async () => ({set: await box(S.E, 'au', true, ED), then: (await box(S.E, 'au')).box}));
        await k.step('E: au, box ticked again', () => author(S.E, 'e-ticked'));
        await k.step('B: au, before', () => author(S.B, 'b-before'));
        await k.step('B scheduled', async () => { await go(S.B); return k.publish('lock-B', {issue: '2'}); });
        await k.step('B: boxes after scheduling', () => boxes(S.B));
        await k.step('B: au, scheduled', () => author(S.B, 'b-scheduled'));
        await k.step('B unscheduled', async () => { await go(S.B); return k.takeBack('lock-B-back'); });
        await k.step('B: boxes after unscheduling', () => boxes(S.B));
        await k.step('B: au, unscheduled', () => author(S.B, 'b-back'));
        await k.step('B: ticked again', () => box(S.B, 'au', true));
        await k.step('B: au, box ticked again', () => author(S.B, 'b-ticked'));
        await k.step('N published, new version, box ticked', async () => { await go(S.N); const o = {p: await k.publish('lock-N')}; await k.press('Title & Abstract'); o.v = await k.newVersion('lock-N2'); o.box = await box(S.N, 'au', true); return o; });
        for (const v of [2, 1]) await k.step(`N: au on version ${v}`, () => author(S.N, `n-v${v}`, {version: v}));
    });

    // ================================================================================================================ panel
    await part('panel', async (k) => {
        const {page} = k; let C, O; const S = {}; const P = k.lang;
        await k.step('seed', async () => {
            C = await context('p', {mgr: ['manager'], au: ['author']}, isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: 'ART', wordCount: 0}, {title: 'Notes', abbrev: 'NOT', wordCount: 0, abstractsNotRequired: true}, {title: 'Briefs', abbrev: 'BRI', wordCount: 5}]});
            for (const n of ['A', 'F', 'U', 'M', 'R', 'S']) S[n] = await C.sub(n, toProd); if (!isOMP) { S.N = await C.sub('N', {...toProd, section: 'NOT'}); S.L = await C.sub('L', {...toProd, section: 'BRI', abstract: 'Four words stand here'}); }
            O = await context('o', {mgr: ['manager'], au: ['author']}, {context: {supportedLocales: ['en'], supportedSubmissionLocales: ['en']}}); S.O = await O.sub('O', toProd); return {t: C.t, o: O.t, S};
        });
        const go = async (s, c = C) => { await k.as(c, 'mgr'); await k.open(c, s); await k.okAll(); await k.press('Title & Abstract'); await k.ready(); };
        await k.step('the panel as it opens', async () => { await go(S.A); await loc(page, 'Publication page: "Change" beside the language line', page.locator('[data-cy="workflow-controls-left"]').getByRole('button', {name: 'Change', exact: true})); const p = await P.open(); await k.snap('open', p); await loc(page, 'the panel', P.win()); return p; });
        await k.step('the other language picked', async () => { const p = await P.pick(); await k.snap('picked', p); return p; });
        await k.step('Title clicked into', async () => { await P.body('title').click(); await sleep(700); const p = await P.read(); await k.snap('title-focus', p); return {tools: p.tools, buttons: p.buttons}; });
        await k.step('Confirm with the boxes empty', async () => { const o = await P.confirm(); await k.snap('empty-refused', o); return o; });
        if (!isOMP) await k.step('Confirm with the Abstract empty', async () => { await P.type('title', 'Titre seul'); const g = await P.read(); const o = {afterRefusal: {buttons: g.buttons.slice(-3), footer: g.footer, errorLines: g.errorLines}}; await P.leave(); await P.open(); await P.pick(); await P.type('title', 'Titre seul'); o.confirm = await P.confirm(); await k.snap('abstract-refused', o); return o; });
        await k.step('Confirm with the Title empty', async () => { await P.leave(); await P.open(); await P.pick(); if (!isOMP) await P.type('abstract', 'Résumé seul'); const o = await P.confirm(); await k.snap('title-refused', o); return o; });
        await k.step('the first language picked again, then the other', async () => { await P.type('title', 'Titre gardé'); const a = await P.pick('English'); await k.snap('english-again', a); const b = await P.pick(); return {english: a.fields, french: b.fields}; });
        for (const by of ['Cancel', 'Close', 'Escape']) await k.step(`left by ${by}`, async () => { const m = k.mark(); if (!(await P.read()).open) { await P.open(); await P.pick(); } await P.type('title', `Titre ${by}`); if (by === 'Escape') { await P.win().getByRole('radio').last().focus(); } const o = {closed: await P.leave(by)}; const r = (await k.snap(`left-${by}`)).i; o.under = r.left; o.others = r.others; if (o.closed) { const p = await P.open(); o.reopened = p.radios; const q = await P.pick(); o.boxes = q.fields.map((f) => `${f.label}: ${f.box}`); } return {...o, ...k.since(m)}; });
        await k.step('Escape with the caret in the Title', async () => { const m = k.mark(); if (!(await P.read()).open) { await P.open(); await P.pick(); } await P.type('title', 'Titre caret'); await page.keyboard.press('Escape'); await sleep(1200); const p = await P.read(); if (p.open) await P.leave('Cancel'); return {open: p.open, ...k.since(m)}; });
        await k.step('nothing changed after leaving', async () => { await go(S.A); return {left: (await wfRead(page)).left, stored: k.stored(S.A)}; });
        await k.step('English kept, Confirm', async () => { const m = k.mark(); await go(S.S); await P.open(); const o = await P.confirm(); if (o.reloaded) o.after = await k.landed('same-language'); return {...o, stored: k.stored(S.S), ...k.since(m)}; });
        await k.step('A changed', async () => { const m = k.mark(); await go(S.A); const o = await k.change('A'); await page.reload(); await k.settle(); await k.press('Title & Abstract'); await k.ready(); const r = (await k.snap('A-reloaded')).i; o.reload = {left: r.left, form: await P.form()}; await k.region('primary-items').locator('.pkpFormLocales').getByRole('button').first().click(); await sleep(1500); await k.snap('A-other-language'); o.behind = await P.form(); o.stored = k.stored(S.A); return {...o, ...k.since(m)}; });
        await k.step('A changed back', async () => { await go(S.A); const p = await P.open(); const q = await P.pick('English'); await k.snap('back-prefilled', q); const o = {radios: p.radios, boxes: q.fields, confirm: await P.confirm()}; if (o.confirm.reloaded) o.after = await k.landed('A-back'); o.stored = k.stored(S.A); return o; });
        await k.step('French stored before', async () => { await go(S.F); const o = {save: await k.french('Titre déjà là', isOMP ? null : 'Résumé déjà là')}; await go(S.F); await P.open(); const q = await P.pick(); await k.snap('prefilled', q); o.boxes = q.fields; o.confirm = await P.confirm(); if (o.confirm.reloaded) o.after = await k.landed('F-after'); o.stored = k.stored(S.F); return o; });
        if (!isOMP) await k.step('a section that asks for no abstract', async () => { await go(S.N); await P.open(); const q = await P.pick(); await k.snap('no-abstract', q); const o = {fields: q.fields}; await P.type('title', 'Titre sans résumé'); o.confirm = await P.confirm(); if (o.confirm.reloaded) o.after = await k.landed('N-after'); o.stored = k.stored(S.N); return o; });
        if (!isOMP) await k.step('a section with a word limit', async () => { const m = k.mark(); await go(S.L); await P.open(); await P.pick(); await P.type('title', 'Titre court'); await P.type('abstract', 'Un résumé de neuf mots qui dépasse la limite'); await sleep(1200); const q = await P.read(); await k.snap('over-limit', q); const o = {fields: q.fields, confirm: await P.confirm()}; if (o.confirm.reloaded) o.after = await k.landed('L-after'); else { await k.snap('over-limit-refused'); await P.leave(); } o.stored = k.stored(S.L); return {...o, ...k.since(m)}; });
        await k.step('unsaved text beneath, Cancel, then Confirm', async () => { const m = k.mark(); await go(S.U); const o = {typed: await k.type(' unsaved')}; await P.open(); await P.leave('Cancel'); o.afterCancel = await k.title(); o.change = await k.change('U'); o.stored = k.stored(S.U); return {...o, ...k.since(m)}; });
        await k.step('changed from "Metadata"', async () => { await go(S.M); await k.press('Metadata'); const o = await k.change('M'); return {after: o.after, status: o.confirm.request}; });
        await k.step('one submission language', async () => { await go(S.O, O); const r = (await k.snap('one-language-page')).i; const o = {left: r.left}; if (!r.change) return o; const p = await P.open(); await k.snap('one-language', p); return {...o, radios: p.radios, fields: p.fields, buttons: p.buttons}; });
        await k.step('the current language taken off the list', async () => {
            const o = {}; await go(S.R); o.change = (await k.change('R')).confirm; const grid = () => page.locator('#submissionLanguageGridContainer');
            await page.goto('about:blank'); await page.goto(app.url(`/index.php/${C.t}/en/management/settings/website`)); await idle(page); await page.locator('#setup-button').click(); await page.getByRole('tab', {name: 'Languages', exact: true}).click(); await grid().locator('tr.gridRow').first().waitFor({timeout: T}); await idle(page);
            const read = () => grid().evaluate((c) => ({head: [...c.querySelectorAll('thead th')].map((x) => x.innerText.trim()), rows: [...c.querySelectorAll('tr.gridRow')].map((r) => [...r.querySelectorAll('td')].map((d) => { const i = d.querySelector('input'); return i ? (i.checked ? '[x]' : '[ ]') : d.innerText.trim(); }).join(' '))})); o.before = await read();
            const n = o.before.head.findIndex((h) => /submissions/i.test(h)); await grid().locator('tr.gridRow').filter({hasText: 'French'}).locator('td').nth(n).locator('input').click(); await idle(page); await sleep(1200); o.unticked = await read(); await k.snap('languages');
            await go(S.R); const a = await P.open(); await k.snap('off-list', a); o.french = a.radios; const b = await P.pick('English'); o.boxes = b.fields.map((f) => `${f.label}: ${f.box}`); await P.leave(); await go(S.S); const c = await P.open(); o.english = c.radios; await P.leave(); return o;
        });
    });

    // ================================================================================================================ names
    await part('names', async (k) => {
        const {page} = k; let C; const S = {};
        await k.step('seed', async () => {
            const ada = `${tag('u40vk4z')}ada`; C = await context('n', {mgr: ['manager'], au: ['author']}, {users: [{username: ada, roles: ['author'], givenName: 'Ada', familyName: 'Author', affiliation: 'Harbour Institute'}]});
            const r = await app.api.createSubmission({tag: `${C.t}n`, context: C.t, submitter: ada, title: `K4 N ${C.t}`, ...(isOPS ? {galleys: [{label: 'PDF', locale: 'en', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}, {file: 'notes.md'}]})});
            S.N = {id: r.submissionId, pub: r.publicationId, title: `K4 N ${C.t}`}; return {t: C.t, ada, S};
        });
        const top = () => k.top(); const list = () => k.region('primary-items').locator('li.listPanel__item');
        const contributors = async () => { await k.as(C, 'mgr'); await k.open(C, S.N); await k.okAll(); await k.press('Contributors'); await list().first().waitFor({timeout: T}); };
        const inputs = () => top().evaluate((d) => Object.fromEntries([...d.querySelectorAll('input[name], select[name]')].filter((i) => /Name|^name/.test(i.name)).map((i) => [i.name, i.value])));
        const inFrench = async () => { const b = top().locator('.pkpFormLocales').getByRole('button', {name: FR, exact: true}); if (await b.count()) { await b.first().click(); await sleep(600); } };
        const save = async () => { const w = page.waitForResponse((r) => /\/contributors/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null); await top().getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await k.wait(1500); return r ? r.status() : flat(await top().innerText(), 400); };
        const add = async (p) => {
            await contributors(); await k.region('primary-items').getByRole('button', {name: 'Add Contributor', exact: true}).click(); await top().locator('input[name="givenName-en"]').waitFor({timeout: T}); await k.wait(500);
            for (const [n, v] of Object.entries(p.en)) await top().locator(`input[name="${n}-en"]`).fill(v); await top().locator('input[name="email"]').fill(`${C.t}${p.en.givenName.toLowerCase()}@mail.test`); await top().locator('select[name="country"]').selectOption('CA'); const role = top().getByRole('radio', {name: 'Author', exact: true}); if (await role.count()) await role.check();
            await inFrench(); for (const [n, v] of Object.entries(p.fr || {})) await top().locator(`input[name="${n}-fr_CA"]`).fill(v); await k.snap(`add-${p.en.givenName}`); return save();
        };
        await k.step('contributors added', async () => ({fay: await add({en: {givenName: 'Fay', familyName: 'Fern'}, fr: {givenName: 'Fée'}}), gil: await add({en: {givenName: 'Gil', familyName: 'Gate'}, fr: {familyName: 'Portail'}}), kim: await add({en: {givenName: 'Kim', familyName: 'Kay', preferredPublicName: 'KK the Author'}}), lou: await add({en: {givenName: 'Lou', familyName: 'Lake'}, fr: {givenName: 'Loup', familyName: 'Lac'}})}));
        const people = async (label) => { await contributors(); const o = {rows: (await list().allInnerTexts()).map((x) => flat(x, 120)), people: []}; for (let i = 0; i < o.rows.length; i++) { await list().nth(i).getByRole('button', {name: 'Edit', exact: true}).click(); await top().locator('input[name^="givenName-"]').first().waitFor({state: 'attached', timeout: T}); await k.wait(700); const aff = top().locator('.pkpFormField').filter({hasText: /Affiliation/}).last(); const p = await inputs(); p.affiliation = flat(await aff.innerText().catch(() => null), 400); await k.snap(`${label}-person-${i}`); o.people.push(p); await top().getByRole('button', {name: 'Close', exact: true}).first().click(); await k.wait(900); } return o; };
        const rowMenu = async (name, press) => { const row = k.panel().locator('tbody tr').filter({hasText: name === 'notes.md' ? /notes\.md|remarques\.md/ : name}).first(); await row.waitFor({timeout: T}); await row.locator('button').last().click(); await page.locator('[role="menuitem"]:visible').first().waitFor({timeout: 15_000}); const items = (await page.locator('[role="menuitem"]:visible').allInnerTexts()).map((x) => flat(x)); await page.locator('[role="menuitem"]:visible').filter({hasText: new RegExp(`^\\s*${press}\\s*$`)}).click(); await k.wait(1500); return items; };
        const fileBoxes = () => top().evaluate((d) => ({text: d.innerText.replace(/\s+/g, ' ').slice(0, 300), boxes: Object.fromEntries([...d.querySelectorAll('input[name^="name"]')].map((i) => [i.name, i.value]))}));
        const files = async (label, names) => { if (isOPS) return null; await k.as(C, 'mgr'); const o = {}; for (const n of names) { await k.open(C, S.N, {key: 'workflow_1'}); await k.okAll(); o[n] = {menu: await rowMenu(n, 'Edit'), ...(await fileBoxes())}; await k.snap(`${label}-file-${n}`); } return o; };
        if (!isOPS) await k.step('one file named in French', async () => { await k.as(C, 'mgr'); await k.open(C, S.N, {key: 'workflow_1'}); await k.okAll(); await rowMenu('notes.md', 'Edit'); const en = top().locator('input[name="name[en]"]'); await en.click(); await sleep(400); const fr = top().locator('input[name="name[fr_CA]"]'); await fr.fill('remarques.md'); await en.click(); await k.snap('file-french'); await top().getByRole('button', {name: 'Save', exact: true}).click(); await k.wait(1500); return fileBoxes().catch(() => null); });
        await k.step('people before', () => people('before')); await k.step('files before', () => files('before', ['article.pdf', 'notes.md']));
        const db = () => ({authors: L.sql(app, `select a.author_id, s.setting_name, s.locale, s.setting_value from authors a join author_settings s using (author_id) where a.publication_id = ${S.N.pub} and s.setting_name in ('givenName', 'familyName', 'preferredPublicName') order by 1, 2, 3`).split('\n'), affiliations: L.sql(app, `select f.author_affiliation_id, s.setting_name, s.locale, s.setting_value from author_affiliations f join author_affiliation_settings s using (author_affiliation_id) join authors a using (author_id) where a.publication_id = ${S.N.pub} order by 1, 2, 3`).split('\n'), files: L.sql(app, `select f.submission_file_id, s.setting_name, s.locale, s.setting_value from submission_files f join submission_file_settings s using (submission_file_id) where f.submission_id = ${S.N.id} and s.setting_name = 'name' order by 1, 3`).split('\n')});
        await k.step('stored before', db);
        await k.step('log before', () => k.log1(C, S.N));
        await k.step('changed', async () => { await k.as(C, 'mgr'); await k.open(C, S.N); await k.okAll(); await k.press('Title & Abstract'); await k.ready(); return k.change('names'); });
        await k.step('stored after', db);
        await k.step('people after', () => people('after')); await k.step('files after', () => files('after', ['article.pdf', 'notes.md']));
        if (isOPS) await k.step('galley after', async () => { await k.open(C, S.N); await k.press('Galleys'); return (await k.snap('galleys')).i.primary; });
        await k.step('log after', () => k.log1(C, S.N));
        await k.step('mail', async () => { const o = {}; for (const u of ['mgr', 'au']) { const r = await app.mail._search({to: `${C.u(u)}@mail.test`}); o[u] = (r.messages || []).map((x) => x.Subject); } return o; });
    });

    // =============================================================================================================== refuse
    await part('refuse', async (k) => {
        const {page} = k; let C; const S = {};
        await k.step('seed', async () => { C = await context('r', {mgr: ['manager'], au: ['author']}); for (const n of ['P', 'V', 'S']) S[n] = await C.sub(n, {...toProd, ...(n === 'S' ? far : {})}); return {t: C.t, S}; });
        const go = async (s) => { await k.as(C, 'mgr'); await k.open(C, s); await k.okAll(); await k.press('Title & Abstract'); await k.ready(); };
        for (const [n, acts] of [['P', ['publish']], ['V', ['publish', 'version']], ['S', ['schedule']]]) await k.step(`${n}: ${acts.join(' and ')} in another tab, then Confirm`, async () => {
            await k.as(C, 'mgr'); const two = await page.context().newPage(); const o = {}; try {
                await two.goto(k.addr(C, S[n])); await idle(two); const a = two.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]').locator('nav a').filter({hasText: /^\s*Title & Abstract\s*$/}).last(); await a.click(); await idle(two); await sleep(1500);
                const P = lang(two); await P.open(); await P.pick(); await P.type('title', `Titre tardif ${n}`); if (!isOMP) await P.type('abstract', 'Résumé tardif'); o.filled = (await P.read()).fields.map((f) => `${f.label}: ${f.box}`);
                await go(S[n]); o.published = (await k.publish(`${n}-publish`, {issue: acts[0] === 'schedule' ? '2' : '1'})).left; if (acts[1]) { await k.press('Title & Abstract'); o.version = (await k.newVersion(`${n}-version`)).left; }
                await two.bringToFront(); o.confirm = await P.confirm(); await sleep(500); const s = await screen(two); record(`refuse-${n}-tab`, s); await shot(two, `refuse-${n}-tab`); o.dialog = flat(s.text && s.text.dialog, 700); if ((await P.read()).open) o.cancel = await P.leave(); await two.reload(); await idle(two); await sleep(1200); o.reloaded = flat(await two.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]').innerText(), 300); o.stored = k.stored(S[n]);
            } finally { await two.close(); } return o;
        });
    });

    // ================================================================================================================ early
    const sessions = new WeakMap(); // one session a page: the conditions of an earlier session outlive a second session's
    const profile = async (page, p) => { if (!sessions.has(page)) sessions.set(page, await page.context().newCDPSession(page)); const cdp = sessions.get(page); await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', {cacheDisabled: !!p}); await cdp.send('Network.emulateNetworkConditions', p ? {offline: false, latency: p.latency, downloadThroughput: p.down * 125, uploadThroughput: p.up * 125} : {offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1}); return cdp; };
    const SLOW4G = {latency: 562.5, down: 1440, up: 675}, CRAWL = {latency: 0, down: 8, up: 1000};
    await part('early', async (k) => {
        const {page} = k; let C; const S = {}; const P = k.lang; const modes = {settled: {}, early: {}, early2: {}, held: {hold: 4000}, slow4g: {net: SLOW4G}, crawl: {net: CRAWL}, bare: {hold: 4000, bare: true}};
        await k.step('seed', async () => { C = await context('e', {mgr: ['manager'], au: ['author']}); for (const n of Object.keys(modes)) S[n] = await C.sub(n, toProd); return {t: C.t, S}; });
        const go = async (s) => { await k.as(C, 'mgr'); await k.open(C, s); await k.okAll(); await k.press('Title & Abstract'); await k.ready(); };
        for (const [n, x] of Object.entries(modes)) await k.step(n, async () => {
            const o = {}; await go(S[n]); if (!x.bare) { o.french = await k.french('Titre stocké', isOMP ? null : 'Résumé stocké'); await go(S[n]); }
            const re = new RegExp(`/publications/${S[n].pub}$`); if (x.hold) await page.route(re, async (r) => { if (r.request().method() === 'GET') await sleep(x.hold); await r.continue().catch(() => {}); }); if (x.net) await profile(page, x.net);
            const t0 = Date.now(); await P.press(); o.choicesAt = Date.now() - t0; if (n === 'settled') { await P.subtitled(); await sleep(900); } o.subtitleAtPick = (await P.read()).subtitle; await P.pick(FR, {ready: false}); o.pickedAt = Date.now() - t0; const sub = P.subtitled().then(() => Date.now() - t0); await P.ready(); const a = await P.read(); await k.snap(`${n}-picked`, a); o.first = a.fields.filter((f) => f.box !== undefined); o.subtitleAt = await sub;
            if (x.net) await profile(page, null); await idle(page); await sleep(1500); const b = await P.read(); await k.snap(`${n}-loaded`, b); o.later = b.fields.filter((f) => f.box !== undefined); o.subtitle = b.subtitle; o.radios = b.radios; await page.unroute(re).catch(() => {});
            if (n === 'held') { await P.pick('English'); const c = await P.pick(); o.pickedAgain = c.fields.filter((f) => f.box !== undefined); }
            o.confirm = await P.confirm(); if (o.confirm.reloaded) o.after = await k.landed(`${n}-after`); else await P.leave(); o.stored = k.stored(S[n]); return o;
        });
    });

    // ================================================================================================================= slow
    await part('slow', async (k) => {
        const {page} = k; let C; const S = {}; const P = k.lang; const modes = {ordinary: {}, slow4g: {net: SLOW4G}, late: {net: SLOW4G, wait: 700}, crawl: {net: CRAWL}, after: {net: SLOW4G, ready: true}};
        await k.step('seed', async () => { C = await context('t', {mgr: ['manager'], au: ['author']}); for (const n of Object.keys(modes)) S[n] = await C.sub(n, toProd); return {t: C.t, S}; });
        const see = (t0) => page.evaluate((at) => { const f = document.querySelector('iframe[id^="changeSubmissionLanguageMetadata-title-control"]'); const e = window.tinymce && window.tinymce.get('changeSubmissionLanguageMetadata-title-control'); const b = f && f.contentDocument && f.contentDocument.body; const box = f && f.closest('.tox-tinymce'); const chain = []; for (let x = f; x && chain.length < 9; x = x.parentElement) { const s = getComputedStyle(x); if (Number(s.opacity) < 1) chain.push(`${String(x.className).slice(0, 60)} opacity ${s.opacity}`); } return {at: Date.now() - at, ready: !!(e && e.initialized), text: b ? b.innerText.trim() : null, bodyOpacity: b ? getComputedStyle(b).opacity : null, hidden: f ? getComputedStyle(f).visibility : null, throb: box ? !!box.querySelector('.tox-throbber:not([style*="none"])') : null, pale: chain}; }, t0).catch(() => null);
        for (const [n, x] of Object.entries(modes)) await k.step(n, async () => {
            const o = {seen: []}; await k.as(C, 'mgr'); await k.open(C, S[n]); await k.okAll(); await k.press('Title & Abstract'); await k.ready(); if (x.net) await profile(page, x.net);
            await P.press(); await P.subtitled(); if (!x.net) await sleep(500); await P.pick(FR, {ready: false}); const frame = page.locator('iframe[id^="changeSubmissionLanguageMetadata-title-control"]'); await frame.waitFor({state: 'attached', timeout: 120_000}); const t0 = Date.now(); if (x.ready) await P.ready(); if (x.wait) await sleep(x.wait); o.before = await see(t0);
            await P.body('title').click({timeout: 60_000}).catch((e) => { o.click = flat(e.message, 120); }); const text = `Titre ${n}`; for (const c of text) { await page.keyboard.type(c); o.seen.push(await see(t0)); await sleep(60); } await k.page.screenshot({path: L.outFile(`slow-${n}-typed.png`)}).catch(() => {});
            await P.ready(); o.readyAt = Date.now() - t0; await sleep(500); o.end = await see(t0); if (x.net) await profile(page, null); await idle(page); await sleep(800); const p = await P.read(); await k.snap(`${n}-settled`, p); o.boxes = p.fields.filter((f) => f.box !== undefined).map((f) => `${f.label}: ${f.box}`);
            if (!isOMP) await P.type('abstract', 'Résumé tapé ensuite'); o.confirm = await P.confirm(); if (o.confirm.reloaded) o.after = await k.landed(`${n}-after`); else { await k.snap(`${n}-refused`); await P.leave(); } o.stored = k.stored(S[n]); return o;
        });
    });

    note(`k4.js: parts ${process.env.PART || 'all'} on ${app.name} ${RUN}: facts in ccK4/<part>-facts-${RUN}-${app.name}.json`);
});
