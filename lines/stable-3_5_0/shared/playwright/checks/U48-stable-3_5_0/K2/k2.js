// U48 on stable-3_5_0, claim check chunk K2: the "JATS XML" page per role, stage and status; "Upload", a dropped file, "Delete",
// "Download"; versions; the log; the absences in the three apps (spec lines/stable-3_5_0/docs/specs/U48-jats-and-body-text.md:
// Purpose, Actors, Fields, Rules 1, 3 to 5 and 7 to 9, Side effects, Settings 2; register A10, A11, A13, A20 and the retired
// entries; notes t1 to t6, t13 to t15, t17, t18). Helpers and the files that are uploaded: lib.js beside this script.
//
// Every part seeds a scratch context of its own (tag u48d<run><part>), so parts run in any order, alone or side by side:
//   roles     (OJS) one account per permission level, on every stage, unpublished, published, scheduled, with and without a
//             file; "Download" of an uploaded file; the Author's view; accounts assigned only in another role (Actors, Rule 8)
//   states    (OJS) the Journal Manager: scheduled, unscheduled, published, unpublished; a version published with an image
//   files     (OJS) each kind of file through "Upload": at once, opened again, "Download", "Delete"; the server's log (A10, A13, A20)
//   drop      (OJS) a file dragged from the computer: every state of Rule 3a, two files at once, a drag taken away again
//   replace   (OJS) Rule 4: a second upload in one visit, another version, two windows
//   delete    (OJS) Rules 5 and 7: the window, "Cancel", the names "Download" gives, the browser in another time zone
//   versions  (OJS) Rules 1 and 9: "Create New Version", "All Versions", a changed title
//   log       (OJS) Side effects: "History", emails, the Tasks bell
//   plugin    (OJS) the "JATS Template Plugin" box by role, on a seeded journal and on one made on "Create Journal"
//   admin     (OJS) the Site Administrator whose Journal Manager role in the scratch journal is ended for the read (the journal's
//             maker holds it), and the Editor who is also the Author, before and after a version is scheduled or published
//   settings  (OJS) "Permit submission metadata edit." on a role and on one assignment
//   absence   (all three) the publication pages, every file list's row menu, typed addresses, the public page, the plugin list
//   own       (OJS) the kit's ownServer(): PHP errors displayed, the server's clock in another time zone, XML that cannot be produced
//
// Run, twice (PROBE_RUN=s1, then s2), parts side by side through bin/par.sh:
//   PART=roles PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U48-stable-3_5_0 PROBE_AGENT=ccK2 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U48-stable-3_5_0/K2/k2.js
// PART= takes a comma-separated list; without it all parts of the app run in this order.
// Facts: k2-facts-<part>-<run>-<app>.json; each screen k2-<label>-<run>-<app>.json / .png; a part that died: k2-summary-<part>.
const fs = require('fs');
const path = require('path');
const {forEachApp, record, loc, note, idle, tag, sql, serverLog, ownServer, screen, shot} = require('../../../probe');
const {session, files, flat, rel, T} = require('./lib');

const RUN = process.env.PROBE_RUN || 's1';
const OJS_PARTS = ['roles', 'states', 'files', 'drop', 'replace', 'delete', 'versions', 'log', 'plugin', 'admin', 'settings', 'absence', 'own'];

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const parts = (process.env.PART ? process.env.PART.split(',') : OJS_PARTS).filter((p) => isOJS || p === 'absence');
    const F = files(isOJS ? app : app);
    const toP = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
    const toC = {decisions: ['skipExternalReview']}, toR = {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: []}]};
    const live = {published: true, issue: {volume: 1, number: 1, year: 2025}}, later = {published: true, issue: {volume: 3, number: 1, year: 2028}};
    const jats = {jats: {file: 'article.xml'}};

    async function part(name, fn) {
        if (!parts.includes(name)) return;
        const t0 = Date.now(), facts = {}, open = [];
        const fact = (k, v) => { facts[k] = v; console.log(`[k2 ${RUN}] ${app.name} ${name} ${k}`, JSON.stringify(v).slice(0, 300)); };
        /** One step: what fails in it is recorded and the part goes on. */
        const step = async (k, f) => { try { const v = await f(); if (v !== undefined) fact(k, v); return v; } catch (e) { fact(k, {FAILED: String(e.stack || e).split('\n').slice(0, 4).join(' | ').slice(0, 700)}); console.log(`[${name} ${k} FAILED]`, facts[k].FAILED); for (const s of open.slice(-1)) await s.snap(`failed-${name}-${k.replace(/\W+/g, '-')}`.slice(0, 80)).catch(() => {}); return null; } };
        const t = tag(`u48d${RUN}${name.slice(0, 3)}`); const S = {path: t};
        const u = (k) => (k === 'admin' ? 'admin' : `${t}${k}`);
        const seed = async (roles, extra = {}) => { const c = await app.api.createContext({tag: t, context: {contactName: `Contact ${t}`, contactEmail: `${t}c@mail.test`, ...(extra.context || {})}, users: Object.entries(roles).map(([k, r]) => ({username: u(k), roles: [].concat(r)})),
            ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 3, number: 1, year: 2028}]} : {}), ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), ...Object.fromEntries(Object.entries(extra).filter(([k]) => k !== 'context'))}); S.id = c.contextId; note(`K2 [${app.name}] ${RUN} ${name}: scratch context ${t}`); };
        const sub = async (k, spec = {}, who = 'au') => { const r = await app.api.createSubmission({tag: `${t}${k}`, context: t, submitter: u(who), title: `${k} k2 ${t}`, ...spec}); S[k] = {id: r.submissionId, pub: r.publicationId}; return S[k]; };
        const as = async (who, o = {}) => { const s = await session(app, S, who, {login: u(who), ...o}); open.push(s); return s; };
        const done = async (s) => { open.splice(open.indexOf(s), 1); await s.close(); };
        const db = (k) => ({files: String(sql(app, `select sf.submission_file_id, sf.assoc_id, sf.uploader_user_id, sf.created_at from submission_files sf where sf.submission_id=${S[k].id} and sf.file_stage=21 order by 1`)).split('\n').filter(Boolean)});
        let failed = null;
        try { await fn({S, u, seed, sub, as, done, step, fact, db, t}); } catch (e) { failed = String(e.stack || e).split('\n').slice(0, 5).join(' | '); console.log(`[${name} FAILED]`, failed); for (const s of open.slice(-1)) await s.snap(`failed-${name}`).catch(() => {}); }
        for (const s of [...open]) await s.close().catch(() => {});
        record(`k2-facts-${name}`, facts); record(`k2-summary-${name}`, {ok: !failed, failed, steps: Object.entries(facts).filter(([, v]) => v && v.FAILED).map(([k]) => k), seconds: Math.round((Date.now() - t0) / 1000)});
    }
    /** What a role sees, in one line per read. */
    const brief = (d) => ({listed: d.listed, heading: d.heading, box: d.box, buttons: d.buttons, line: d.line, title: d.title, ...(d.over && d.over.length ? {over: d.over} : {}), ...(d.errorsBefore ? {errorsBefore: d.errorsBefore} : {}), ...(d.listed === false ? {menu: d.menu, primary: d.primary} : {}), ...(d.workflow === false ? {body: d.body} : {})});

    // ================================================================================================ roles
    await part('roles', async ({S, seed, sub, as, done, step, u, db}) => {
        const roles = {mgr: 'manager', ed: 'editor', pe: 'productionEditor', eda: 'editor', mse: ['manager', 'sectionEditor'], mst: ['manager', 'sectionEditor'], mle: ['manager', 'layoutEditor'], admin: 'layoutEditor', se: 'sectionEditor', sen: 'sectionEditor', ser: 'sectionEditor', sx: 'sectionEditor',
            ge: 'guestEditor', get: 'guestEditor', le: 'layoutEditor', let: 'layoutEditor', pr: 'proofreader', ce: 'copyeditor', cet: 'copyeditor', fc: 'funding', fct: 'funding', au: 'author', eau: ['editor', 'author'], rd: 'reader', rv: 'externalReviewer'};
        await seed(roles);
        const P = (k, role, x = {}) => ({username: u(k), role, ...x}); const yes = {canChangeMetadata: true}, no = {canChangeMetadata: false};
        const eds = [P('eda', 'editor'), P('mse', 'sectionEditor', no), P('mst', 'sectionEditor', yes), P('mle', 'layoutEditor'), P('se', 'sectionEditor'), P('sen', 'sectionEditor', no), P('ser', 'sectionEditor', {recommendOnly: true}), P('ge', 'guestEditor'), P('get', 'guestEditor', yes)];
        const prod = [P('le', 'layoutEditor'), P('let', 'layoutEditor', yes), P('pr', 'proofreader')], copy = [P('ce', 'copyeditor'), P('cet', 'copyeditor', yes)], fund = [P('fc', 'funding'), P('fct', 'funding', yes)];
        const all = {participants: [...eds, ...prod, ...copy, ...fund]};
        await sub('P', {...toP, ...all}); await sub('PF', {...toP, ...all, ...jats}); await sub('D', {...toP, ...all, ...live}); await sub('DF', {...toP, ...all, ...live, ...jats}); await sub('SCH', {...toP, ...all, ...later}); await sub('SCF', {...toP, ...all, ...later, ...jats});
        await sub('C', {...toC, ...all}); await sub('CF', {...toC, ...all, ...jats}); await sub('R', {...toR, ...all}); await sub('RF', {...toR, ...all, ...jats}); await sub('S', all); await sub('SF', {...all, ...jats});
        await sub('AD', {...toP, participants: [P('admin', 'layoutEditor')]}); await sub('ADF', {...toP, participants: [P('admin', 'layoutEditor')], ...jats}); await sub('EA', {...toP, participants: [P('eau', 'editor')]}, 'eau'); await sub('EAD', {...toP, ...live, participants: [P('eau', 'editor')]}, 'eau');
        const inP = ['P', 'PF', 'D', 'DF', 'SCH', 'SCF'], early = ['S', 'SF', 'R', 'RF', 'C', 'CF'];
        const plan = {mgr: [...inP, ...early, 'EAD'], ed: [...inP, 'R'], pe: [...inP, 'SF', 'RF'], eda: ['P', 'PF', 'D', 'SF'], mse: ['P', 'PF', 'D', 'RF'], mst: ['P', 'PF', 'DF'], mle: ['P', 'PF', 'DF', 'RF'], admin: [...inP, 'S', 'AD', 'ADF'], se: [...inP, ...early], sen: ['P', 'PF', 'DF', 'SCF', 'RF'], ser: ['P', 'PF', 'DF', 'RF'], sx: ['P'],
            ge: [...inP, ...early], get: ['P', 'PF', 'DF', 'SCF', 'RF'], le: [...inP, 'CF'], let: [...inP], pr: ['P', 'PF', 'DF'], ce: ['C', 'CF', 'P', 'RF'], cet: ['C', 'CF'], fc: ['R', 'RF', 'S', 'SF', 'P'], fct: ['R', 'RF', 'SF'], eau: ['EA', 'EAD'], rd: ['P'], rv: ['P']};
        const save = {mgr: ['P', 'PF', 'DF'], eda: ['PF'], mse: ['PF'], mle: ['PF', 'RF'], admin: ['ADF'], se: ['PF', 'RF', 'SF'], ge: ['PF', 'RF', 'CF'], le: ['P', 'PF', 'DF'], pr: ['PF'], ce: ['C', 'CF'], cet: ['CF'], fc: ['R', 'RF', 'SF'], fct: ['RF'], pe: ['SF']};
        for (const [who, ks] of Object.entries(plan)) await step(who, async () => {
            const s = await as(who); const o = {};
            for (const k of ks) {
                const d = await s.open(S[k].id, `ro-${who}-${k}`); o[k] = brief(d);
                if (who === 'mgr' && k === 'P') { await loc(s.page, 'JATS XML: the box', s.jats()); await loc(s.page, 'JATS XML: "Upload"', s.button('Upload')); await loc(s.page, 'JATS XML: "Download"', s.button('Download')); o.P.places = d.places; o.P.colours = d.colours; o.P.editable = d.editable; o.P.controls = d.controls; o.P.menu = d.menu; }
                if (who === 'mgr' && k === 'PF') { o.PF.places = d.places; o.PF.editable = d.editable; o.PF.controls = d.controls; await loc(s.page, 'JATS XML: "Delete"', s.button('Delete')); }
                if (d.jats && (save[who] || []).includes(k)) o[k].download = await s.download(`ro-${who}-${k}-download`, /F$/.test(k) ? {same: F.article} : {});
            }
            if (who === 'mgr') { // version 2 of the Editor-Author's published article, for the read below
                await s.open(S.EAD.id, 'ro-mgr-EAD-again'); o.EADversion = (await s.newVersion()).status;
            }
            await done(s); return o;
        });
        await step('au', async () => {
            const s = await as('au'); const o = {};
            for (const k of ['P', 'PF', 'DF', 'RF']) { const errors = await s.workflow(S[k].id, {author: true}); const d = await s.snap(`ro-au-${k}`); o[k] = {errors, heading: d.heading, menu: d.menu}; }
            o.typedKey = await s.workflow(S.PF.id, {author: true, key: 'publication_jats'}); const d = await s.snap('ro-au-PF-typed'); o.typed = {heading: d.heading, jats: d.jats, primary: d.primary, at: rel(s.page.url())};
            await s.page.goto(s.at(`/dashboard/editorial?workflowSubmissionId=${S.PF.id}&workflowMenuKey=publication_jats`)); await s.wait(900); const e = await s.snap('ro-au-PF-editorial'); o.editorial = {body: e.body, heading: e.heading, at: rel(s.page.url())}; await done(s); return o;
        });
    });

    // ================================================================================================ states
    await part('states', async ({S, seed, sub, as, step, db}) => {
        await seed({mgr: 'manager', au: 'author'}); await sub('A', toP); await sub('B', {...toP, ...jats}); await sub('AP', toP); await sub('BP', {...toP, ...jats}); await sub('X', toP);
        const s = await as('mgr');
        // An unscheduled version keeps its issue, so "published" takes a second article of the same kind.
        for (const [k, by, back, vol] of [['A', 'scheduled', 'Unschedule', 3], ['B', 'scheduled', 'Unschedule', 3], ['AP', 'published', 'Unpublish', 1], ['BP', 'published', 'Unpublish', 1]]) await step(`article ${k}`, async () => {
            const o = {}; const both = async (l) => { o[l] = {atOnce: brief(await s.snap(`st-${k}-${l}`)), status: (await s.read()).left}; const d = await s.open(S[k].id, `st-${k}-${l}-again`); o[l].again = brief(d); o[l].statusAgain = d.left; };
            o.start = brief(await s.open(S[k].id, `st-${k}-start`)); o.pressed = await s.publish(vol); await both(by); await s.takeBack(back); await both(`${by}-back`); return o;
        });
        await step('a version published with an image', async () => {
            const o = {}; await s.open(S.X.id, 'st-X-start'); o.upload = await s.upload(F.image, 'st-X-upload'); const e = await s.open(S.X.id, 'st-X-open'); o.open = brief(e); o.ok = await s.ok(); o.publishedBy = await s.publish(1); o.okAfterPublish = await s.ok();
            o.published = brief(await s.snap('st-X-published')); const r = await s.open(S.X.id, 'st-X-published-again'); o.publishedAgain = brief(r); o.ok2 = await s.ok(); await s.takeBack('Unpublish'); o.ok3 = await s.ok(); o.unpublished = brief(await s.snap('st-X-unpublished')); o.unpublishedAgain = brief(await s.open(S.X.id, 'st-X-unpublished-again')); o.ok4 = await s.ok();
            o.remove = await s.remove('st-X-delete'); o.after = brief(await s.open(S.X.id, 'st-X-after')); return o;
        });
    });

    // ================================================================================================ files
    await part('files', async ({S, seed, sub, as, step, db}) => {
        await seed({mgr: 'manager', au: 'author'}); const s = await as('mgr'); const log = serverLog(app, {match: /warning|error|exception|fatal|\[5\d\d\]/i});
        const kinds = ['article', 'text', 'plainPdf', 'realPdf', 'image', 'latin1', 'accents', 'docx', 'empty', 'big'];
        for (const k of kinds) await step(k, async () => {
            await sub(k, toP); const o = {}; await s.open(S[k].id, `fi-${k}-start`); if (k === 'accents') await s.zone('Asia/Tokyo');
            const from = log.mark(); o.upload = await s.upload(F[k], `fi-${k}-upload`); o.log = log.since(from, {only: `/${S.path}/`}).map((x) => flat(x, 260)); o.serverClock = new Date(o.upload.to).toISOString(); o.stored = db(k);
            const d = await s.open(S[k].id, `fi-${k}-again`); o.again = {...brief(d), refused: d.refused, notices: d.notices, scriptErrors: d.scriptErrors, xmlHead: d.xmlHead, xmlLength: d.xmlLength, buttons: d.buttons}; o.ok = await s.ok(); if (o.ok) o.afterOk = brief(await s.snap(`fi-${k}-after-ok`));
            o.download = await s.download(`fi-${k}-download`, {same: F[k]}); await s.ok();
            if (await s.button('Delete').isVisible().catch(() => false)) { o.remove = await s.remove(`fi-${k}-delete`); o.afterDelete = brief(await s.open(S[k].id, `fi-${k}-after-delete`)); }
            return o;
        });
        await step('two files picked', async () => { await sub('two', toP); await s.open(S.two.id, 'fi-two-start'); const o = {upload: await s.upload([F.first, F.second], 'fi-two-upload')}; o.stored = db('two'); o.again = brief(await s.open(S.two.id, 'fi-two-again')); return o; });
        await step('after a refused upload, another version of the page in the same visit', async () => { // the loading sign, then a menu entry and back
            await sub('ref', toP); await s.open(S.ref.id, 'fi-ref-start'); const o = {big: await s.upload(F.big, 'fi-ref-big')}; await s.entry('Title & Abstract'); await s.entry('JATS XML'); await s.loaded(); o.back = brief(await s.snap('fi-ref-back')); o.good = await s.upload(F.first, 'fi-ref-good'); return o;
        });
    });

    // ================================================================================================ drop
    await part('drop', async ({S, seed, sub, as, done, step, u, db}) => {
        await seed({mgr: 'manager', se: 'sectionEditor', le: 'layoutEditor', let: 'layoutEditor', au: 'author'});
        const team = {participants: [{username: u('se'), role: 'sectionEditor'}, {username: u('le'), role: 'layoutEditor'}, {username: u('let'), role: 'layoutEditor', canChangeMetadata: true}]};
        for (const k of ['N', 'TWO', 'CAN', 'IMG', 'LN']) await sub(k, {...toP, ...team}); await sub('F', {...toP, ...team, ...jats});
        for (const k of ['D', 'DS', 'DT', 'DL']) await sub(k, {...toP, ...live, ...team}); await sub('DF', {...toP, ...live, ...team, ...jats}); await sub('SCH', {...toP, ...later, ...team});
        const go = async (s, k, f, more) => step(`${s.who} ${k}`, async () => { const l = `dr-${s.who}-${k}`; const o = {start: brief(await s.open(S[k].id, `${l}-start`)), drag: await s.drag(f, l)}; o.stored = db(k); await s.ok(); o.again = brief(await s.open(S[k].id, `${l}-again`)); await s.ok(); if (more) Object.assign(o, await more()); return o; });
        let s = await as('mgr');
        await go(s, 'N', F.first); await go(s, 'F', F.second); await go(s, 'SCH', F.first); await go(s, 'TWO', [F.first, F.second]); await go(s, 'IMG', F.image); await go(s, 'DF', F.second);
        await go(s, 'D', F.first, async () => { const o = {download: await s.download('dr-mgr-D-download', {same: F.first})}; await s.takeBack('Unpublish'); o.unpublished = brief(await s.snap('dr-mgr-D-unpublished')); o.remove = await s.remove('dr-mgr-D-delete'); return o; });
        await step('mgr CAN: dragged over, then away', async () => { const start = brief(await s.open(S.CAN.id, 'dr-mgr-CAN-start')); return {start, drag: await s.drag(F.first, 'dr-mgr-CAN', {drop: false}), stored: db('CAN')}; });
        await step('mgr: the same drag on "Title & Abstract"', async () => { await s.workflow(S.CAN.id); await s.entry('Title & Abstract'); return s.drag(F.first, 'dr-mgr-TA', {drop: false}); });
        await step('mgr CAN: dropped beside the drop area, on the panel\'s header', async () => { await s.open(S.CAN.id, 'dr-mgr-side-start'); const o = {drag: await s.drag(F.first, 'dr-mgr-side', {at: s.page.locator('[data-cy="sidemodal-header"]').first()}), at: rel(s.page.url())}; o.stored = db('CAN'); return o; });
        await done(s);
        s = await as('se'); await go(s, 'DS', F.first); await done(s); s = await as('let'); await go(s, 'DT', F.first); await done(s);
        s = await as('le'); await go(s, 'LN', F.first); await go(s, 'DL', F.first); await go(s, 'F', F.third); await done(s);
    });

    // ================================================================================================ replace
    await part('replace', async ({S, seed, sub, as, done, step, db}) => {
        await seed({mgr: 'manager', ed: 'editor', au: 'author'}); await sub('A', toP); await sub('C', toP); await sub('V', {...toP, ...live}); await sub('V2', {...toP, ...live}); await sub('W', toP); await sub('WD', {...toP, ...jats}); await sub('T', toP);
        const s = await as('mgr');
        const second = async (k, l, between) => { const o = {}; await s.open(S[k].id, `re-${l}-start`); o.first = (await s.upload(F.first, `re-${l}-first`)).page; o.first = brief(o.first); o.removed = brief((await s.remove(`re-${l}-delete`)).page); if (between) await between(); await s.page.waitForTimeout(1200); const up = await s.upload(F.second, `re-${l}-second`); o.second = {...brief(up.page), answer: up.answer}; o.stored = db(k); o.download = await s.download(`re-${l}-second-download`, {same: F.second}); o.again = brief(await s.open(S[k].id, `re-${l}-again`)); o.downloadAgain = await s.download(`re-${l}-again-download`, {same: F.second}); return o; };
        await step('A: delete and upload in one visit', () => second('A', 'A'));
        await step('C: the page left in between', () => second('C', 'C', async () => { await s.entry('Title & Abstract'); await s.entry('JATS XML'); await s.loaded(); }));
        await step('T: a third file in the same visit', async () => { const o = {}; await s.open(S.T.id, 're-T-start'); for (const [i, f] of [F.first, F.second, F.third].entries()) { const up = await s.upload(f, `re-T-up${i + 1}`); o[`upload ${i + 1}`] = brief(up.page); if (i < 2) o[`delete ${i + 1}`] = brief((await s.remove(`re-T-del${i + 1}`)).page || {}); } o.again = brief(await s.open(S.T.id, 're-T-again')); return o; });
        for (const [k, leave] of [['V', false], ['V2', true]]) await step(`${k}: another version chosen${leave ? ', the page left first' : ''}`, async () => {
            const o = {}; await s.open(S[k].id, `re-${k}-start`); o.version = await s.newVersion(); await s.open(S[k].id, `re-${k}-two`); await s.version(1); await s.takeBack('Unpublish'); o.v2 = brief(await s.open(S[k].id, `re-${k}-v2`)); o.up2 = brief((await s.upload(F.first, `re-${k}-v2-up`)).page);
            if (leave) { await s.entry('Title & Abstract'); await s.entry('JATS XML'); await s.loaded(); } o.items = await s.version(1); o.v1 = {...brief(await s.snap(`re-${k}-v1`)), left: (await s.read()).left}; const up = await s.upload(F.second, `re-${k}-v1-up`); o.up1 = {...brief(up.page), answer: up.answer, left: up.page.left}; o.download1 = await s.download(`re-${k}-v1-download`, {same: F.second}); o.stored = db(k);
            o.again2 = brief(await s.open(S[k].id, `re-${k}-again-v2`)); o.again1 = brief(await s.open(S[k].id, `re-${k}-again-v1`, {version: 1})); return o;
        });
        const e = await as('ed');
        await step('W: two windows, two uploads', async () => { const o = {}; o.one = brief(await s.open(S.W.id, 're-W-one')); o.two = brief(await e.open(S.W.id, 're-W-two')); o.upOne = brief((await s.upload(F.first, 're-W-one-up')).page); o.upTwo = await e.upload(F.second, 're-W-two-up'); o.stored = db('W'); o.twoAgain = brief(await e.open(S.W.id, 're-W-two-again')); o.oneAgain = brief(await s.open(S.W.id, 're-W-one-again')); return o; });
        await step('WD: the file deleted in the other window', async () => { const o = {}; await s.open(S.WD.id, 're-WD-one'); await e.open(S.WD.id, 're-WD-two'); o.removed = brief((await s.remove('re-WD-one-delete')).page); o.download = await e.download('re-WD-two-download', {same: F.article}); o.ok0 = await e.ok(); o.remove = await e.remove('re-WD-two-delete'); o.ok = await e.ok(); o.after = brief(await e.snap('re-WD-two-after')); return o; });
    });

    // ================================================================================================ delete
    await part('delete', async ({S, seed, sub, as, step, db}) => {
        await seed({mgr: 'manager', au: 'author'}); await sub('A', {...toP, ...jats}); await sub('B', {...toP, ...jats}); await sub('G', toP); const s = await as('mgr');
        await step('A', async () => { const o = {start: brief(await s.open(S.A.id, 'de-A-start'))}; o.download = await s.download('de-A-download', {same: F.article}); o.cancel = await s.remove('de-A-cancel', 'Cancel'); o.stored = db('A'); o.confirm = await s.remove('de-A-confirm'); o.left = db('A'); o.downloadGenerated = await s.download('de-A-generated'); o.pub = S.A.pub; o.again = brief(await s.open(S.A.id, 'de-A-again')); o.downloadAgain = await s.download('de-A-again-download'); return o; });
        await step('B: the window left by its other ways', async () => { const o = {}; await s.open(S.B.id, 'de-B-start'); o.window = await s.remove('de-B', null); const close = s.page.getByRole('dialog', {name: 'Confirm deleting JATS XML'}).last().getByRole('button', {name: 'Close', exact: true}); o.closeOffered = await close.count(); if (o.closeOffered) { await close.first().click(); await s.wait(900); o.closed = brief(await s.snap('de-B-closed')); } o.stored = db('B'); return o; });
        await step('G: the browser in another time zone', async () => { await s.zone('Asia/Tokyo'); await s.open(S.G.id, 'de-G-start'); return {pub: S.G.pub, download: await s.download('de-G-download'), server: new Date().toISOString()}; });
    });

    // ================================================================================================ versions
    await part('versions', async ({S, seed, sub, as, done, step, db, t}) => {
        await seed({mgr: 'manager', ed: 'editor', au: 'author'}); await sub('F', toP); await sub('G', {...toP, ...live}); let s = await as('ed');
        await step('the Editor uploads', async () => { await s.open(S.F.id, 've-F-start'); return brief((await s.upload(F.article, 've-F-upload')).page); }); await done(s); s = await as('mgr');
        await step('F: a new version of a version with a file', async () => {
            const o = {}; await s.open(S.F.id, 've-F-open'); o.publishedBy = await s.publish(1); o.v1 = brief(await s.snap('ve-F-v1')); await s.page.waitForTimeout(3000); o.version = await s.newVersion(); o.createdAt = new Date(o.version.at).toISOString(); o.landed = brief(await s.snap('ve-F-landed'));
            o.v2 = brief(await s.open(S.F.id, 've-F-v2')); o.stored = db('F'); o.download2 = await s.download('ve-F-v2-download', {same: F.article}); o.items = await s.version(1); o.v1again = brief(await s.snap('ve-F-v1-chosen')); await s.version(2); o.removed = brief((await s.remove('ve-F-v2-delete')).page); o.storedAfter = db('F'); await s.version(1); o.v1after = brief(await s.snap('ve-F-v1-after')); o.download1 = await s.download('ve-F-v1-download', {same: F.article}); o.v1reopened = brief(await s.open(S.F.id, 've-F-v1-again', {version: 1})); o.v2reopened = brief(await s.open(S.F.id, 've-F-v2-again')); return o;
        });
        await step('G: generated, a title changed on version 2', async () => {
            const o = {v1: brief(await s.open(S.G.id, 've-G-v1'))}; o.version = await s.newVersion(); o.v2 = brief(await s.open(S.G.id, 've-G-v2')); await s.entry('Title & Abstract'); const {WorkflowPage} = require(path.join(app.suiteDir, '..', '..', '..', 'shared', 'playwright', 'pages', 'WorkflowPage.js')); const w = new WorkflowPage(s.page, t);
            await w.saveTitle(`Retitled k2 ${t}`); await s.wait(800); await s.entry('JATS XML'); await s.loaded(); o.v2changed = brief(await s.snap('ve-G-v2-changed')); await s.version(1); o.v1chosen = {...brief(await s.snap('ve-G-v1-chosen')), left: (await s.read()).left}; await s.version(2); o.v2chosen = {...brief(await s.snap('ve-G-v2-chosen')), left: (await s.read()).left}; return o;
        });
    });

    // ================================================================================================ log
    await part('log', async ({S, u, seed, sub, as, done, step, db}) => {
        await seed({mgr: 'manager', ed: 'editor', se: 'sectionEditor', au: 'author'}); const team = {participants: [{username: u('ed'), role: 'editor'}, {username: u('se'), role: 'sectionEditor'}]}; await sub('A', {...toP, ...team}); await sub('I', {...toP, ...team});
        const who = ['mgr', 'ed', 'se', 'au']; const from = new Date(); const mails = async () => Object.fromEntries(await Promise.all([...who.map((k) => [k, `${u(k)}@mail.test`]), ['contact', `${S.path}c@mail.test`]].map(async ([k, to]) => [k, await app.mail.count({to, since: from}).catch((e) => flat(e.message, 80))])));
        const rows = () => String(sql(app, `select n.type, usr.username, n.date_created from notifications n join users usr on usr.user_id=n.user_id where n.context_id=${S.id} order by n.notification_id`)).split('\n').filter(Boolean).length;
        const bells = async () => { const o = {}; for (const k of who) { const x = await as(k); o[k] = await x.bell(); await done(x); } return o; };
        const o = {}; await step('before', async () => ({bells: await bells(), notifications: rows(), mails: await mails()}));
        const m = await as('mgr');
        await step('upload, delete by the manager', async () => { await m.open(S.A.id, 'lo-A-start'); o.h0 = await m.history('lo-A-history0'); const a = await m.upload(F.first, 'lo-A-up'); const h1 = await m.history('lo-A-history1'); const b = await m.remove('lo-A-del'); const h2 = await m.history('lo-A-history2'); return {upload: a.page.notices, requests: a.page.requests, before: o.h0, uploaded: h1.slice(0, h1.length - o.h0.length), removed: h2.slice(0, h2.length - h1.length), removedNotices: b.page.notices}; });
        await step('an upload by the Editor', async () => { const e = await as('ed'); await e.open(S.A.id, 'lo-A-ed'); const n = await e.history('lo-A-history3'); await e.upload(F.article, 'lo-A-ed-up'); const h = await e.history('lo-A-history4'); await done(e); return {added: h.slice(0, h.length - n.length)}; });
        await step('an image, a refused file, a dropped file', async () => { await m.open(S.I.id, 'lo-I-start'); const h0 = await m.history('lo-I-history0'); await m.upload(F.big, 'lo-I-big'); await m.open(S.I.id, 'lo-I-1'); const h1 = await m.history('lo-I-history1'); await m.drag(F.first, 'lo-I-drop'); await m.open(S.I.id, 'lo-I-2'); const h2 = await m.history('lo-I-history2'); return {refused: h1.slice(0, h1.length - h0.length), dropped: h2.slice(0, h2.length - h1.length)}; });
        await step('after', async () => ({mails: await mails(), notifications: rows(), bells: await bells()}));
        await step('the copy of "Create New Version"', async () => { await m.open(S.A.id, 'lo-A-pub'); await m.publish(1); const h0 = await m.history('lo-A-history5'); const v = await m.newVersion(); await m.open(S.A.id, 'lo-A-v2'); const h1 = await m.history('lo-A-history6'); await m.entry('JATS XML'); await m.loaded(); await m.remove('lo-A-v2-del'); const h2 = await m.history('lo-A-history7'); return {status: v.status, version: h1.slice(0, h1.length - h0.length), removed: h2.slice(0, h2.length - h1.length), whole: h2}; });
    });

    // ================================================================================================ plugin
    const plugins = async (s, ctx = s.ctx) => {
        await s.page.goto(app.url(`/index.php/${ctx}/en/management/settings/website`)); await s.wait(700); const tab = s.page.locator('#plugins-button'); if (!(await tab.count())) return {tab: false};
        await tab.click(); await s.page.locator('tr.gridRow').first().waitFor({timeout: T}).catch(() => {}); await s.wait(800); const rows = await s.page.locator('tr.gridRow').evaluateAll((l) => l.map((r) => ({text: r.innerText.replace(/\s+/g, ' ').trim(), box: r.querySelector('input[type=checkbox]') ? r.querySelector('input[type=checkbox]').checked : null})));
        return {tab: true, count: rows.length, jats: rows.filter((r) => /JATS/i.test(r.text)), textEditor: rows.filter((r) => /body text|text editor|sciflow/i.test(r.text))};
    };
    await part('plugin', async ({S, u, seed, sub, as, done, step, t}) => {
        await seed({mgr: 'manager', ed: 'editor', pe: 'productionEditor', se: 'sectionEditor', le: 'layoutEditor', au: 'author'}); await sub('A', toP);
        const row = (s) => s.page.locator('tr.gridRow').filter({hasText: 'JATS Template Plugin'}).first(); const box = (s) => row(s).getByRole('checkbox').first();
        for (const k of ['mgr', 'ed', 'pe', 'admin']) await step(k, async () => {
            const s = await as(k); const o = {rows: await plugins(s)}; await s.snap(`pl-${k}-list`); if (!o.rows.tab) { await done(s); return o; } await loc(s.page, 'Plugins: the "JATS Template Plugin" box', box(s));
            s.cut(); await box(s).click(); await s.wait(900); const d = s.top(); o.asks = {text: flat(await d.innerText().catch(() => null)), buttons: (await d.getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x))}; await s.snap(`pl-${k}-question`);
            await d.getByRole('button', {name: 'Cancel', exact: true}).click(); await s.wait(1200); o.cancelled = {ticked: await box(s).isChecked(), notices: (await s.snap(`pl-${k}-cancel`)).notices}; await box(s).click(); await s.wait(900); await s.top().getByRole('button', {name: 'OK', exact: true}).click(); await s.wait(1800); const off = await s.snap(`pl-${k}-off`); o.off = {ticked: await box(s).isChecked(), notices: off.notices, requests: off.requests}; o.offAgain = (await plugins(s)).jats;
            if (k === 'mgr') { o.page = brief(await s.open(S.A.id, 'pl-mgr-jats-off')); await plugins(s); }
            await s.page.waitForTimeout(5500); s.cut(); await box(s).click(); await s.wait(1800); const on = await s.snap(`pl-${k}-on`); o.on = {over: on.over, ticked: await box(s).isChecked(), notices: on.notices}; o.onAgain = (await plugins(s)).jats; await done(s); return o;
        });
        for (const k of ['se', 'le']) await step(k, async () => { const s = await as(k); await s.page.goto(s.at('/management/settings/website')); await s.wait(900); const d = await s.snap(`pl-${k}-settings`); const r = {body: d.body, at: rel(s.page.url()), refused: d.refused}; await done(s); return r; });
        await step('a journal made on "Create Journal"', async () => {
            const s = await as('admin'); const c = `${t}n`; await s.page.goto(app.url('/index.php/index/en/admin/contexts')); await s.page.getByRole('link', {name: 'Create Journal', exact: true}).click(); await s.page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await s.wait(800);
            const f = s.page.locator('form').filter({has: s.page.locator('[id^="context-urlPath-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().fill(`K2 made ${c}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(c); await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
            await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); const w = s.page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const status = (await w).status(); await s.page.waitForTimeout(2500); await s.wait(500);
            const rows = await plugins(s, c); await s.snap('pl-created-list'); await done(s); return {status, rows};
        });
    });

    // ================================================================================================ admin
    await part('admin', async ({S, u, seed, sub, as, done, step}) => {
        await seed({mgr: 'manager', eau: ['editor', 'author'], sau: ['sectionEditor', 'author'], au: 'author'}); await sub('P', toP); await sub('PF', {...toP, ...jats}); await sub('DF', {...toP, ...live, ...jats});
        const read = async (who, l, ks) => { const s = await as(who); const o = {}; for (const k of ks) { const d = await s.open(S[k].id, `ad-${l}-${k}`); o[k] = {...brief(d), left: d.left}; } await done(s); return o; };
        await step('admin, Journal Manager here too', () => read('admin', 'both', ['P', 'PF', 'DF']));
        await step('admin without a role here', async () => {
            const where = `where user_id=(select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id=${S.id}) and date_end is null`;
            const ids = String(sql(app, `select user_user_group_id from user_user_groups ${where}`)).split('\n').map((x) => x.trim()).filter(Boolean).join(','); if (!ids) return 'admin holds no role here';
            sql(app, `update user_user_groups set date_end=now() - interval '1 day' where user_user_group_id in (${ids})`);
            try { return {ended: ids, ...(await read('admin', 'alone', ['P', 'PF', 'DF']))}; } finally { sql(app, `update user_user_groups set date_end=null where user_user_group_id in (${ids})`); }
        });
        for (const [who, role] of [['eau', 'editor'], ['sau', 'sectionEditor']]) await step(`${who}: also the Author`, async () => {
            const part = {participants: [{username: u(who), role}]}; await sub(`${who}N`, {...toP, ...part}, who); await sub(`${who}S`, {...toP, ...part, ...later}, who); await sub(`${who}D`, {...toP, ...part, ...live}, who);
            const m = await as('mgr'); await m.open(S[`${who}D`].id, `ad-mgr-${who}D`); const v = (await m.newVersion()).status; await done(m); return {v, ...(await read(who, who, [`${who}N`, `${who}S`, `${who}D`]))};
        });
    });

    // ================================================================================================ settings
    await part('settings', async ({S, u, seed, sub, as, step}) => {
        await seed({mgr: 'manager', le: 'layoutEditor', let: 'layoutEditor', se: 'sectionEditor', ge: 'guestEditor', au: 'author'});
        const team = {participants: [{username: u('le'), role: 'layoutEditor'}, {username: u('let'), role: 'layoutEditor', canChangeMetadata: true}, {username: u('se'), role: 'sectionEditor'}, {username: u('ge'), role: 'guestEditor'}]}; await sub('P', {...toP, ...team}); await sub('PF', {...toP, ...team, ...jats});
        const {RoleOptionsForm} = require(path.join(app.suiteDir, '..', '..', '..', 'shared', 'playwright', 'pages', 'StageParticipantsPages.js')); const s = await as('mgr'); const form = new RoleOptionsForm(s.page, S.path); const who = {}; for (const k of ['le', 'let', 'se', 'ge']) who[k] = await as(k);
        const read = async (l) => { const o = {}; for (const [k, x] of Object.entries(who)) { o[k] = {P: (await x.open(S.P.id, `se-${l}-${k}-P`)).buttons, PF: (await x.open(S.PF.id, `se-${l}-${k}-PF`)).buttons}; } return o; };
        await step('the box on each role', async () => { await form.gotoRoles(); const names = (await form.gridRow(null).locator('td:first-child').allInnerTexts()).map((x) => flat(x).replace(/^Settings /, '')); const o = {}; for (const n of names) { try { await form.gotoRoles(); await form.openRole(n); const b = form.permitMetadataEditBox(); o[n] = `${(await b.isChecked()) ? 'ticked' : 'unticked'}${(await b.isDisabled()) ? ' (greyed)' : ''}`; } catch (e) { o[n] = `not read: ${flat(e.message, 80)}`; } } return o; });
        await step('before', () => read('before'));
        const set = async (role, on, l) => { await form.gotoRoles(); await form.openRole(role); await form.permitMetadataEditBox().setChecked(on); await screen(s.page).then((x) => record(`k2-se-${l}-window`, x)); await form.save(); const d = await s.snap(`se-${l}-saved`); return d.notices; };
        await step('Layout Editor ticked', async () => ({notices: await set('Layout Editor', true, 'le-on'), pages: await read('le-on')})); await step('Layout Editor unticked', async () => ({notices: await set('Layout Editor', false, 'le-off'), pages: await read('le-off')}));
        await step('Section editor unticked', async () => ({notices: await set('Section editor', false, 'se-off'), pages: await read('se-off')})); await step('Section editor ticked', async () => ({notices: await set('Section editor', true, 'se-on'), pages: await read('se-on')}));
        await step('one assignment\'s "Permissions" box', async () => {
            const o = {}; for (const on of [true, false]) { await s.workflow(S.P.id); await s.entry('Production'); const row = s.region('secondary-items').locator('li').filter({hasText: u('ge')}).first(); await row.locator('button[aria-haspopup="menu"]').click(); await s.page.waitForTimeout(500); await s.page.getByRole('menuitem', {name: 'Edit', exact: true}).click(); const w = s.page.getByRole('dialog', {name: 'Edit Assignment', exact: true}); const b = w.locator('input[name="canChangeMetadata"]'); await b.waitFor({state: 'attached', timeout: T}); await s.wait(600); const was = await b.isChecked(); const text = flat(await w.innerText(), 600); await b.setChecked(on); await w.getByRole('button', {name: 'OK', exact: true}).click(); await s.wait(1500); await s.snap(`se-ge-${on}`); o[on ? 'ticked' : 'unticked'] = {was, text, ge: (await who.ge.open(S.P.id, `se-ge-${on}-P`)).buttons, other: (await who.ge.open(S.PF.id, `se-ge-${on}-PF`)).buttons}; } return o;
        });
    });

    // ================================================================================================ absence (the three apps)
    await part('absence', async ({S, u, seed, sub, as, done, step}) => {
        const doc = isOPS ? [] : [{file: 'article.docx', uploader: null}]; const docx = isOPS ? {} : {files: [{file: 'article.docx'}, {file: 'article.pdf'}]};
        await seed({mgr: 'manager', se: 'sectionEditor', au: 'author', ...(isOPS ? {} : {le: 'layoutEditor', ce: 'copyeditor', ed: 'editor'})});
        const pdf = isOPS ? 'preprint.pdf' : 'article.pdf'; const team = {participants: [{username: u('se'), role: 'sectionEditor'}, ...(isOPS ? [] : [{username: u('le'), role: 'layoutEditor'}, {username: u('ce'), role: 'copyeditor'}])]};
        const prod = isOPS ? {} : {files: [...docx.files, {file: 'article.docx', list: 'productionReady'}]}; const reader = isOMP ? {publicationFormats: [{name: 'PDF', file: pdf, genre: 'Book Manuscript'}]} : {galleys: [{label: 'PDF', file: pdf}]};
        await step('seed', async () => { await sub('P', {...toP, ...team, ...prod, ...reader}); await sub('D', {...toP, ...team, ...reader, published: true, ...(isOJS ? {...live, ...jats} : {})}); if (!isOPS) { await sub('R', {decisions: ['sendExternalReview'], reviewRounds: [{files: [{file: 'article.docx'}], reviewers: []}], ...team, ...docx}); await sub('C', {...toC, ...team, ...docx}); if (isOMP) await sub('I', {decisions: ['sendInternalReview'], reviewRounds: [{files: [{file: 'article.docx'}], reviewers: []}], ...team, ...docx}); } return S; });
        const pages = path.join(app.suiteDir, '..', '..', '..', 'shared', 'playwright', 'pages'); const {FileList, SelectFilesWindow} = require(path.join(pages, 'SubmissionFilesPages.js')); const {WorkflowPage} = require(path.join(pages, 'WorkflowPage.js'));
        const lists = async (s, k, entry, l) => { await s.workflow(S[k].id); if (entry) await s.entry(entry); const names = await s.panel().locator('table').evaluateAll((ts) => ts.filter((x) => x.getClientRects().length).map((x) => { const id = x.getAttribute('aria-labelledby'); return (x.getAttribute('aria-label') || (id && (document.getElementById(id) || {}).innerText) || '').trim(); }).filter(Boolean)); const o = {heading: (await s.read()).heading}; for (const n of names) { const f = new FileList(s.page, new WorkflowPage(s.page, S.path), n); const c = await f.rows().count().catch(() => 0); if (!c) { o[n] = 'no rows'; continue; } o[n] = []; for (let i = 0; i < c; i++) { const r = f.rows().nth(i); if (!(await f.menuButton(r).count())) { o[n].push(`${flat(await r.innerText(), 80)}: no menu`); continue; } o[n].push(`${flat(await r.getByRole('rowheader').innerText())}: ${(await f.menuEntries(r)).join(', ')}`); } } await s.snap(`ab-${l}`, {lists: o}); return o; };
        for (const who of isOPS ? ['mgr', 'admin', 'se'] : ['mgr', 'admin', 'ed', 'se', 'le', 'ce']) await step(who, async () => {
            const s = await as(who); const o = {}; for (const k of who === 'ce' ? ['C'] : ['P', 'D']) { const errors = await s.workflow(S[k].id); await s.entry('Title & Abstract'); const d = await s.snap(`ab-${who}-${k}-menu`); o[`${k} menu`] = d.menu; if (errors.length) o[`${k} errors`] = errors; }
            if (!isOPS && ['mgr', 'se', 'le', 'ce'].includes(who)) {
                if (who === 'mgr' ) await step('a copy in "Draft Files" and "Copyedited Files"', async () => { const r = {}; for (const n of ['Draft Files', 'Copyedited Files']) { await s.workflow(S.C.id); await s.entry('Copyediting'); const w = new SelectFilesWindow(s.page); await w.openFrom(new FileList(s.page, new WorkflowPage(s.page, S.path), n)); await w.showAllStages(); await w.tick('article.docx', 'Submission'); await w.ok(); r[n] = 'copied'; } return r; });
                for (const [k, e] of who === 'ce' ? [['C', 'Copyediting']] : who === 'le' ? [['P', 'Production']] : [['P', 'Submission'], ['P', 'Production'], ['R', null], ['C', 'Copyediting'], ...(isOMP ? [['I', null]] : [])]) o[`${k} ${e || 'landing'} lists`] = await lists(s, k, e, `${who}-${k}-${e || 'landing'}`);
            }
            if (who === 'mgr') { for (const key of ['publication_jats', 'publication_bodyText', 'publication_media']) { const errors = await s.workflow(S.P.id, {key}); const d = await s.snap(`ab-mgr-${key}`); o[key] = {errors, heading: d.heading, jats: d.jats, primary: flat(d.primary, 160), selected: d.menu && d.menu.filter((x) => /\[sel\]/.test(x))}; } o.plugins = await plugins(s); await s.snap('ab-mgr-plugins'); }
            await done(s); return o;
        });
        await step('the public page, signed out', async () => { const s = await as('au'); const b = await s.page.context().browser().newContext(); const p = await b.newPage(); const r = await p.goto(app.url(`/index.php/${S.path}/en/${isOJS ? 'article/view' : isOMP ? 'catalog/book' : 'preprint/view'}/${S.D.id}`)); await p.waitForTimeout(800); const o = {status: r.status(), jats: await p.locator('a').filter({hasText: /JATS/i}).count(), text: /JATS/i.test(await p.locator('body').innerText()), fileLinks: (await p.locator('a[class*="galley"], a[class*="cmp_download"], .galleys_links a, .entry_details a').allInnerTexts()).map((x) => flat(x, 60)).slice(0, 15)}; record('k2-ab-public', {...(await screen(p)), o}); await shot(p, 'k2-ab-public').catch(() => {}); await b.close(); await done(s); return o; });
    });

    // ================================================================================================ own
    await part('own', async ({S, u, seed, sub, as, step, fact}) => {
        await seed({mgr: 'manager', au: 'author'}); await sub('A', toP); await sub('H', {...toP, galleys: [{label: 'HTML', file: 'article.html'}]}); await sub('U', {...toP, ...jats}); await sub('C', toP);
        const own = await ownServer(app, {config: [['debug', 'display_errors', 'On'], ['general', 'time_zone', '"Asia/Tokyo"']]}); const mine = own.app;
        try {
            const s = await session(app, S, 'mgr', {login: u('mgr'), bag: mine});
            await step('an upload with PHP errors displayed', async () => { const o = {start: brief(await s.open(S.A.id, 'ow-A-start'))}; o.upload = await s.upload(F.first, 'ow-A-upload'); o.utc = new Date(o.upload.to).toISOString(); o.again = brief(await s.open(S.A.id, 'ow-A-again')); return o; });
            const gone = (k, stage) => { const p = String(sql(mine, `select f.path from files f join submission_files sf on sf.file_id=f.file_id where sf.submission_id=${S[k].id} and sf.file_stage=${stage}`)).trim(); const dir = (fs.readFileSync(mine.configFile, 'utf8').match(/^files_dir\s*=\s*"?([^"\n]+?)"?\s*$/m) || [])[1]; const file = path.join(dir, p); if (!p || !file.includes('own-files')) throw new Error(`not the copy's file: ${file}`); fs.rmSync(file); return p; };
            await step('the generated XML cannot be produced: the galley\'s file is gone from the disk', async () => { const before = brief(await s.open(S.H.id, 'ow-H-before')); gone('H', 10); const d = await s.open(S.H.id, 'ow-H-gone'); const o = {before, gone: {...brief(d), xmlHead: d.xmlHead, refused: d.refused, spinner: d.spinner}}; o.ok = await s.ok(); if (await s.button('Upload').isVisible().catch(() => false)) o.upload = brief((await s.upload(F.first, 'ow-H-upload')).page); return o; });
            await step('the uploaded file is gone from the disk', async () => { gone('U', 21); const d = await s.open(S.U.id, 'ow-U-gone'); const o = {gone: {...brief(d), xmlHead: d.xmlHead, refused: d.refused}}; o.ok = await s.ok(); return o; });
            await s.close();
        } finally { own.close(); }
    });
});
