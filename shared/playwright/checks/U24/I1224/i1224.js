// U24 claim check, chunk I1224 (2026-12-24): three incidentals rows, what the 3.5 drive of 2026-12-23 showed, on `main`.
//   Row 1  an author's own view of another author's submission in review, opened by a manager / Editor / Section Editor who
//          also holds Author, through My Submissions' address and the old author-dashboard address
//   Row 2  A12, A13, OPS6: the editorial view of a submission whose only link to the manager is that they are its Author
//   Row 3  A3, A4, A6, A9, A16, A17, A18, A19, OMP3 against the version's text
// Spec: docs/specs/U24-workflow-screen-and-stage-access.md Rules 1, 2b, 2c, 3, 4, 8a, 8b, 10, 20, 21 and those entries.
//
//   PROBE_FEATURE=U24 PROBE_AGENT=ccI1224 PROBE_RUN=r1 bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <ojs|omp|ops> shared/playwright/checks/U24/I1224/i1224.js        (then PROBE_RUN=r2)
// PHASES=<comma list> narrows (default: all, in this order). `seed` writes outFile('i1224-seed.json'), which the others
// read, so a phase run alone needs a seed of the same PROBE_RUN; `spin`, `dead`, `urn`, `noed` change what they use, so a
// second run of one needs a new seed. No other script; `urn` uses the helpers of ../../issues/publisher-id-on-tab-never-removed/lib.js
// and ../../issues/book-page-format-urn-code-label/lib.js.
//   seed      scratch contexts: main (t), zoom (z), OJS/OMP URN (n)
//   ownrev    row 1 (OPS: the control, no review stage)
//   own       A12: ma and ea on their own submission at every stage: landing, reload, every stage entry and round
//   press     A13, OPS6: every button of ma's decision area pressed alone; "Add Reviewer", each "Upload"; ea; mgr control
//   rtw       row 2: "Return to Workflow" on ma's own published submission: "Confirm"; then "Return to Done" if offered (after `own`)
//   sweep     row 2: every "More Actions" item of the round (reviewer, participant), "Add discussion", "Library"
//   reviewer  A4 (OJS/OMP): a manager and an Editor invited / accepted / declined / done / in Copyediting, Production, published
//   rvreturn  A4 (OJS/OMP, after `reviewer`): the reviewing manager's "Return to Workflow" on the published submission, "Confirm"
//   entry     A6 (OJS/OMP): the review stage's own entry: each control pressed (Editor); the Author's presses
//   resp      A6 (OJS): "Request Response" of the "Author Response" panel, on the round and on the stage's own entry
//   pool      Rule 8a (OJS/OMP): the review stage's own entry on two rounds, and on a stage the submission has left (manager)
//   draft     A3, A17: every entry of a draft's panel (manager, Author), who is offered the buttons, a decision per role
//   owndraft  A13, A17, OPS6: every button of ma's own draft pressed alone; A4: the older addresses for the reviewing manager
//   dead      A9: dead reader links, visitor and manager; the "Tasks" entry; a submission deleted, then its addresses
//   gone      A9, after `dead`: the "Tasks" list no longer names the deleted submission
//   noed      A16: sx (Section Editor assigned only in another role), with and without an editor assigned; mgr control
//   zoom      A18: titles of a few words, 50, 90, 140, 200 characters at 1280x1024, 853x683, 640x512, 320x256; mgr and au
//   spin      A19: an upload window opened and cancelled ("Submission Files" OJS/OMP, "Galleys" OJS/OPS), the reload's
//             submission and version answers held back, every API request and the spinner logged; the remote galley
//   urn       OMP3 (OMP; OJS control): "Identifiers" page and public page with the URN plugin on, off; the format's window
// Facts: i1224-facts-<run>-<app>.json; each screen i1224-<label>-<run>-<app>.json / .png; dead phases: i1224-summary.
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r0';
const ALL = ['seed', 'ownrev', 'own', 'press', 'rtw', 'sweep', 'reviewer', 'rvreturn', 'entry', 'resp', 'pool', 'draft', 'owndraft', 'dead', 'gone', 'noed', 'zoom', 'spin', 'urn'];
const PHASES = process.env.PHASES ? process.env.PHASES.split(',') : ALL;
const on = (p) => PHASES.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 400));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const TITLE = 'Seasonal water use and household income in the river towns of the northern provinces between two census years, with a note on wells and springs, on the ferries that crossed there and on the people who kept them running';

/** The workflow panel as data, read through CSS (the panel goes aria-hidden under a dialog). */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => txt(d).slice(0, 500));
    if (!root) return {panel: false, others};
    const level = (a) => { const c = a.className || ''; return /!px-(7|9)\b/.test(c) ? 2 : /!px-(10|12)\b/.test(c) ? 3 : /!px-(14|16)\b/.test(c) ? 4 : 1; };
    const menu = [...root.querySelectorAll('nav a')].map((a) => ({t: (a.textContent || '').trim().replace(/\s+/g, ' '), level: level(a), visible: vis(a), striped: /!border-s-8/.test(a.className), selected: /bg-selection-dark/.test(a.className)}));
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => txt(b) || b.getAttribute('aria-label')).filter(Boolean) : null);
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`);
    const prim = q('primary-items'); const sec = q('secondary-items'); const h2 = root.querySelector('.pkp-modal-scroll-container h2');
    const names = header.querySelector('h1 span.underline');
    return {panel: true, header: txt(header), names: names ? txt(names) : null, buttons: btns(header), heading: h2 ? h2.textContent.trim().replace(/\s+/g, ' ') : null,
        noAccess: /You don't currently have access to that stage of the workflow\./.test(root.innerText), sentence: /Assign an editor to enable/i.test(root.innerText),
        primary: prim ? txt(prim).slice(0, 2500) : null, h3: prim ? [...prim.querySelectorAll('h3')].filter(vis).map(txt) : [], primaryButtons: btns(prim),
        actions: btns(q('action-items')), secondary: sec ? txt(sec).slice(0, 400) : null, left: txt(q('controls-left')), right: btns(q('controls-right')), menu, others};
}).catch((e) => ({error: String(e.message)}));
const shape = (i) => (i.menu || []).map((m) => `${'  '.repeat(m.level - 1)}${m.t}${m.visible ? '' : ' (hidden)'}${m.striped ? ' [stripe]' : ''}${m.selected ? ' [sel]' : ''}`);
const reviewFiles = (i) => { const m = /Files for Review(.*?)(Reviewers|Review Discussions|$)/.exec(i.primary || ''); return m ? flat(m[1], 260) : undefined; };

/** Boxes of the panel's parts in CSS pixels. */
const geometry = (page) => page.evaluate(() => {
    const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return {x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right)}; };
    const header = document.querySelector('[data-cy="sidemodal-header"]'); const dlg = header && header.closest('[role=dialog]'); if (!dlg) return {open: false};
    const seen = (e) => { const b = e.getBoundingClientRect(); const [x, y] = [b.left + b.width / 2, b.top + b.height / 2]; if (!b.width || x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false; const top = document.elementFromPoint(x, y); return !!top && (e.contains(top) || top.contains(e)); };
    const sc = dlg.querySelector('.pkp-modal-scroll-container');
    return {open: true, window: [innerWidth, innerHeight], dialog: r(dlg), header: r(header), area: sc && r(sc), title: (header.querySelector('p') || {}).innerText,
        buttons: [...header.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => { const x = r(b); return `${(b.innerText || b.getAttribute('aria-label') || '').trim()} ${x.x}-${x.right}${seen(b) && x.right <= innerWidth && x.x >= 0 ? '' : ' OUT'}`; })};
});

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const seedFile = outFile('i1224-seed.json');
    const facts = {}; const phases = {};
    const fact = (k, v) => { facts[k] = v; console.log(`[i1224 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 200)); };
    const errs = []; const bad = []; const alerts = [];
    async function sect(name, fn) {
        if (!on(name)) return;
        const t0 = Date.now(); const e0 = errs.length; const b0 = bad.length;
        try { await fn(); phases[name] = {ok: true}; } catch (e) { phases[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 6).join(' | ')}; console.log(`[${name} FAILED]`, phases[name].error); }
        Object.assign(phases[name], {s: Math.round((Date.now() - t0) / 1000), errors: [...new Set(errs.slice(e0))], server: bad.slice(b0).filter((x) => /^5/.test(x))});
        console.log(`[i1224 ${RUN}] ${app.name} == ${name} ${phases[name].ok ? 'ok' : 'FAILED'} ${phases[name].s}s`);
        record('i1224-facts', facts, {merge: true}); record('i1224-summary', phases, {merge: true});
    }
    const ext = 'sendExternalReview'; const toC = ['skipExternalReview']; const toP = ['skipExternalReview', 'sendToProduction'];
    const now = isOPS ? {published: true} : {decisions: toP, published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {})};

    await sect('seed', async () => {
        const t = tag(`u24i24${RUN}`); const u = (k) => `${t}${k}`; const S = {}; const ctx = {t};
        const base = {...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {})};
        const mkCtx = (c, roles) => app.api.createContext({tag: c, context: {contactName: `Contact ${c}`, contactEmail: `${c}c@mail.test`}, ...base, users: Object.entries(roles).map(([k, r]) => ({username: `${c}${k}`, roles: r}))});
        await mkCtx(t, isOPS ? {mgr: ['manager'], se: ['sectionEditor'], au: ['author'], ma: ['manager', 'author'], sea: ['sectionEditor', 'author'], sx: ['sectionEditor', 'editorialBoardMember']}
            : {mgr: ['manager'], ed: ['editor'], pe: ['productionEditor'], se: ['sectionEditor'], ce: ['copyeditor'], au: ['author'], rv: ['externalReviewer'], ...(isOMP ? {ri: ['internalReviewer']} : {}),
                ma: ['manager', 'author'], ea: ['editor', 'author'], pea: ['productionEditor', 'author'], sea: ['sectionEditor', 'author'], mrv: ['manager', 'externalReviewer'], erv: ['editor', 'externalReviewer'], sx: ['sectionEditor', 'copyeditor', 'layoutEditor', 'funding']});
        const mk = async (k, spec, sub = 'au', c = t) => {
            try { const r = await app.api.createSubmission({tag: `${c}${k}`, context: c, submitter: `${c}${sub}`, title: `${k} i1224 ${c}`, ...spec}); S[k] = {id: r.submissionId, pub: r.publicationId, rounds: (r.reviewRounds || []).map((x) => x.id)}; } catch (e) { S[k] = {error: String(e.message).slice(0, 500)}; }
            console.log(app.name, 'seed', k, JSON.stringify(S[k]));
        };
        const p = (...pairs) => ({participants: pairs.map(([k, role]) => ({username: u(k), role}))});
        const file = [{file: isOPS ? 'preprint.pdf' : 'article.pdf'}];
        const round = (...rs) => ({decisions: [ext], reviewRounds: [{files: file, reviewers: rs.map(([k, status]) => ({username: u(k), status}))}]});
        const draft = {submitted: false};
        await mk('D', now); await mk('DR', draft); await mk('DRS', {...draft, ...p(['se', 'sectionEditor'])}); await mk('ODR', draft, 'ma');
        await mk('XD', {decisions: [isOPS ? 'decline' : 'initialDecline']});
        if (isOPS) {
            await mk('OP', {}, 'ma'); await mk('OD', now, 'ma'); await mk('OX', {decisions: ['decline']}, 'ma'); await mk('QP', {});
            await mk('NP', p(['sx', 'editorialBoardMember'])); await mk('WP', p(['se', 'sectionEditor'], ['sx', 'editorialBoardMember']));
        } else {
            await mk('OS', {files: file}, 'ma'); await mk('OR', round(['rv', 'accepted']), 'ma'); await mk('OR2', {decisions: [ext, 'newExternalReviewRound']}, 'ma'); await mk('OC', {decisions: toC}, 'ma'); await mk('OP', {decisions: toP}, 'ma');
            await mk('OD', now, 'ma'); await mk('OX', {decisions: ['initialDecline']}, 'ma'); await mk('OXR', {decisions: [ext, 'decline']}, 'ma');
            if (isOMP) await mk('ORI', {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', files: file, reviewers: [{username: u('ri'), status: 'accepted'}]}]}, 'ma');
            await mk('ER', round(['rv', 'accepted']), 'ea'); await mk('EC', {decisions: toC}, 'ea'); await mk('EP', {decisions: toP}, 'ea');
            await mk('PR', round(), 'pea');
            // others' submissions: row 1, A6
            await mk('QS', {files: file}); await mk('QR', round(['rv', 'accepted'])); await mk('QC', {decisions: toC}); await mk('QP', {decisions: toP});
            if (isOMP) await mk('QRI', {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', files: file, reviewers: [{username: u('ri'), status: 'accepted'}]}]});
            // A4
            for (const [k, st] of [['RI', 'invited'], ['RA', 'accepted'], ['RD', 'declined'], ['RC', 'completed']]) await mk(k, round(['mrv', st], ['erv', st]));
            const both = (dec, more = {}) => ({...more, decisions: [ext, ...dec], reviewRounds: [{reviewers: ['mrv', 'erv'].map((k) => ({username: u(k), status: 'accepted'}))}]});
            await mk('RCE', both(['accept'])); await mk('RPR', both(['accept', 'sendToProduction'])); await mk('RPB', both(['accept', 'sendToProduction'], {published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {})}));
            // A16
            const sx = {S: 'funding', R: 'funding', C: 'copyeditor', P: 'layoutEditor'}; const dec = {S: {}, R: {decisions: [ext]}, C: {decisions: toC}, P: {decisions: toP}};
            for (const k of ['S', 'R', 'C', 'P']) { await mk(`N${k}`, {...dec[k], ...p(['sx', sx[k]])}); await mk(`W${k}`, {...dec[k], ...p(['se', 'sectionEditor'], ['sx', sx[k]])}); }
        }
        if (!isOMP) await mk('GA', {...(isOPS ? {} : {decisions: toP}), galleys: [{label: 'PDF', locale: 'en', file: file[0].file}, {label: 'REM', locale: 'en', urlRemote: 'https://example.org/remote.pdf'}]});
        ctx.z = tag(`u24i24${RUN}z`); await mkCtx(ctx.z, {mgr: ['manager'], au: ['author']});
        for (const n of [30, 50, 90, 140, 200]) await mk(`T${n}`, {...now, title: TITLE.slice(0, n).trim()}, 'au', ctx.z);
        if (!isOPS) {
            ctx.n = tag(`u24i24${RUN}n`); await mkCtx(ctx.n, {mgr: ['manager'], au: ['author']});
            const files = isOMP ? {publicationFormats: [{name: 'PDF', file: 'article.pdf'}, {name: 'EPUB', file: 'article.pdf'}]} : {galleys: [{label: 'PDF', locale: 'en', file: 'article.pdf'}]};
            await mk('U1', {...now, ...files}, 'au', ctx.n); await mk('U2', {decisions: toP, ...files}, 'au', ctx.n);
        }
        fs.writeFileSync(seedFile, JSON.stringify({ctx, S}, null, 2));
        note(`I1224 [${app.name}] ${RUN}: scratch contexts ${Object.values(ctx).join(', ')}; ${Object.entries(S).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
        fact('seed', {ctx, S});
    });
    if (PHASES.length === 1 && on('seed')) return;
    const {ctx, S} = JSON.parse(fs.readFileSync(seedFile, 'utf8')); const t = ctx.t;
    const url = (p, c = t) => app.url(`/index.php/${c}/en${p}`);
    const wf = (k, key, c) => url(`/dashboard/editorial?workflowSubmissionId=${S[k].id}${key ? `&workflowMenuKey=${key}` : ''}`, c);
    const my = (k, key, c) => url(`/dashboard/mySubmissions?workflowSubmissionId=${S[k].id}${key ? `&workflowMenuKey=${key}` : ''}`, c);
    const old = (k) => url(`/authorDashboard/submission/${S[k].id}`);
    const db = (k) => { try { return sql(app, `select s.stage_id, s.status, s.submission_progress, (select count(*) from edit_decisions d where d.submission_id = s.submission_id) from submissions s where s.submission_id = ${Number(S[k].id)}`); } catch (e) { return flat(e.message, 120); } };
    const {page, close} = await launch(app);
    page.setDefaultTimeout(20000);
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 240)); });
    page.on('pageerror', (e) => errs.push(`pageerror ${String(e.message).slice(0, 240)}`));
    page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).replace(/\/index\.php\/u24i24\w+/, '…').slice(0, 190)}`); });
    page.on('dialog', async (d) => { alerts.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`);
    const key = () => new URL(page.url()).searchParams.get('workflowMenuKey');
    const as = async (who, c = t) => { await signIn(page, who === 'admin' ? 'admin' : `${c}${who}`, {contextPath: c}); await idle(page); };
    const pause = async (ms = 700) => { await idle(page); await page.waitForTimeout(ms); await idle(page); };
    async function settle() {
        await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 20000}).catch(() => {});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 12000}).catch(() => {});
        await pause(600);
    }
    const marks = () => ({e: errs.length, b: bad.length, a: alerts.length});
    async function snap(label, m = marks()) {
        const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)})); const i = await wfInfo(page);
        record(`i1224-${label}`, {...s, info: i}); await shot(page, `i1224-${label}`).catch(() => {});
        const o = {url: rel(page.url()).replace(`/index.php/${t}`, '…'), key: key(), panel: i.panel, names: i.names, heading: i.heading, noAccess: i.noAccess || undefined, sentence: i.sentence || undefined, buttons: i.buttons, h3: i.h3, actions: i.actions, primaryButtons: i.primaryButtons,
            reviewFiles: reviewFiles(i), left: i.left, right: i.right, secondary: flat(i.secondary, 160), others: i.others && i.others.length ? i.others : undefined, dialog: flat(s.text && s.text.dialog, 700),
            notices: s.notices && s.notices.length ? s.notices : undefined, page: i.panel ? undefined : flat(s.text && s.text.main, 400), errors: errs.slice(m.e), bad: bad.slice(m.b), alerts: alerts.slice(m.a), menu: shape(i), primary: flat(i.primary, 500)};
        return o;
    }
    const thin = (r) => { const {menu, primary, dialog, ...x} = r; return x; };
    async function open(u, label) { const m = marks(); const r = await page.goto(u).catch((e) => ({err: flat(e.message, 160)})); if (/dashboard\//.test(page.url())) await settle(); else await pause(400); return {status: r && r.status ? r.status() : r && r.err, ...await snap(label, m)}; }
    async function reload(label) { const m = marks(); await page.reload(); await settle(); return snap(label, m); }
    /** The "Error" window over the panel answered "OK", when there is one: its text. */
    async function okError() {
        const d = page.locator('[role=dialog]:visible, [role=alertdialog]:visible').filter({hasText: /^\s*Error/}).last(); if (!(await d.count())) return null;
        const x = flat(await d.innerText()); await d.getByRole('button', {name: 'OK', exact: true}).click({timeout: 5000}).catch(() => {}); await pause(600); return x;
    }
    /** One side-menu entry pressed (its label, the nth of that label at that level), a folded parent unfolded first. */
    async function press(label, level, snapLabel, nth = 0) {
        const find = async () => { const m = (await wfInfo(page)).menu || []; let n = -1; return {m, idx: m.findIndex((x) => x.t === label && (level == null ? x.level > 1 : x.level === level) && ++n === nth)}; };
        let {m, idx} = await find(); if (idx < 0) return {label, missing: true};
        if (!m[idx].visible) { let up = idx; while (up > 0 && m[up].level >= m[idx].level) up--; await panel().locator('nav a').nth(up).click(); await pause(400); await okError(); ({m, idx} = await find()); }
        const k = marks(); await panel().locator('nav a').nth(idx).click({timeout: 10000}).catch((x) => console.log('click failed', label, String(x.message).slice(0, 80)));
        await pause(800); const r = {label, ...await snap(snapLabel, k)};
        if (r.others) { r.error = await okError(); if (r.error) { const j = await snap(`${snapLabel}-ok`); r.afterOk = {panel: j.panel, heading: j.heading, reviewFiles: j.reviewFiles, h3: j.h3, primary: j.primary, right: j.right, others: j.others}; } }
        return r;
    }
    const stages = isOPS ? ['Production'] : ['Submission', ...(isOMP ? ['Internal Review', 'External Review'] : ['Review']), 'Copyediting', 'Production'];
    const slug = (s) => s.replace(/\W+/g, '');
    /** The panel at its landing (reloaded when `twice`), its "Error" window answered, then every stage entry and round. */
    async function walk(u, label, {twice = false} = {}) {
        const o = {landing: await open(u, label)}; if (twice) o.reload = thin(await reload(`${label}-reload`));
        o.error = await okError(); if (o.error) o.afterOk = await snap(`${label}-ok`);
        o.entries = []; for (const s of stages) o.entries.push(thin(await press(s, 2, `${label}-${slug(s)}`)));
        const rounds = o.landing.menu.filter((m) => /^ +Review Round \d/.test(m)).map((m) => m.trim().replace(/ [[(].*$/, ''));
        const seen = {}; for (const [n, r] of rounds.entries()) { seen[r] = (seen[r] || 0) + 1; o.entries.push(thin(await press(r, 3, `${label}-round${n + 1}`, seen[r] - 1))); }
        return o;
    }
    const actionBtn = (label) => region('action-items').getByRole('button', {name: label, exact: true});
    /** One decision-area button pressed alone from a fresh landing; "Request Revisions" goes on to "Next". */
    async function pressAction(k, label, snapLabel) {
        const o = {button: label, before: db(k)}; await page.goto(wf(k)); await settle(); await okError();
        if (!(await actionBtn(label).count())) await press(isOPS || label === 'Schedule For Publication' ? 'Production' : 'Submission', 2, `${snapLabel}-entry`);
        if (!(await actionBtn(label).count())) return {...o, notOffered: true};
        o.keyBefore = key(); let m = marks(); await actionBtn(label).click({timeout: 10000}); await pause(2000);
        o.after = thin(await snap(snapLabel, m)); o.after.dialog = flat((o.after.others || []).join(' || '), 300);
        const next = page.locator('[role=dialog]:visible').last().getByRole('button', {name: 'Next', exact: true});
        if (label === 'Request Revisions' && await next.count()) { m = marks(); await next.click(); await pause(2000); o.next = thin(await snap(`${snapLabel}-next`, m)); }
        o.db = db(k); return o;
    }

    try {
        // ------------------------------------------------------------------ row 1
        await sect('ownrev', async () => {
            const own = isOPS ? {ma: 'OP'} : {ma: 'OR', ea: 'ER', pea: 'PR'}; const others = isOPS ? ['QP'] : ['QR', ...(isOMP ? ['QRI'] : []), 'QS', 'QC', 'QP'];
            for (const who of isOPS ? ['ma', 'sea'] : ['ma', 'ea', 'pea', 'sea']) {
                await as(who); const o = {};
                const list = await open(url('/dashboard/mySubmissions'), `ownrev-${who}-list`); o.list = list.page;
                if (own[who]) o.ownMy = await walk(my(own[who]), `ownrev-${who}-own`);
                for (const k of others) {
                    if (k === 'QR' || k === 'QRI' || isOPS) { o[`${k} my`] = await walk(my(k), `ownrev-${who}-${k}-my`, {twice: k === 'QR'}); }
                    else o[`${k} my`] = await open(my(k), `ownrev-${who}-${k}-my`), await okError();
                    const r = await open(old(k), `ownrev-${who}-${k}-old`); r.ok = await okError(); if (r.ok) r.afterOk = await snap(`ownrev-${who}-${k}-old-ok`); o[`${k} old`] = r;
                }
                fact(`ownrev:${who}`, o);
            }
            await as('au'); fact('ownrev:au', await walk(my(isOPS ? 'QP' : 'QR'), 'ownrev-au')); // control: the submission's own Author
        });

        // ------------------------------------------------------------------ row 2
        await sect('own', async () => {
            await as('ma');
            for (const k of isOPS ? ['OP', 'OD', 'OX'] : ['OS', 'OR', 'OR2', ...(isOMP ? ['ORI'] : []), 'OC', 'OP', 'OD', 'OX', 'OXR']) fact(`own:ma:${k}`, await walk(wf(k), `own-ma-${k}`, {twice: ['OR', 'OC', 'OP'].includes(k)}));
            if (!isOPS) { await as('ea'); for (const k of ['ER', 'EC', 'EP']) fact(`own:ea:${k}`, await walk(wf(k), `own-ea-${k}`)); await as('pea'); fact('own:pea:PR', await walk(wf('PR'), 'own-pea-PR')); }
            await as('mgr'); for (const k of isOPS ? ['OP'] : ['OR', 'OC', 'OP']) fact(`own:mgr:${k}`, await open(wf(k), `own-mgr-${k}`));
        });

        await sect('press', async () => {
            await as('ma');
            for (const k of isOPS ? ['OP', 'OD', 'OX'] : ['OS', 'OR', 'OC', 'OP', 'OX', 'OXR', ...(isOMP ? ['ORI'] : [])]) {
                await page.goto(wf(k)); await settle(); await okError(); if (isOPS) await press('Production', 2, `press-ma-${k}-0`);
                const offered = (await wfInfo(page)).actions || []; const o = {offered, presses: []};
                for (const b of offered) o.presses.push(await pressAction(k, b, `press-ma-${k}-${slug(b)}`));
                fact(`press:ma:${k}`, o);
            }
            if (isOPS) { await as('mgr'); fact('press:mgr:OP', await pressAction('OP', 'Post the preprint', 'press-mgr-OP-post')); return; }
            const roundBtns = async (who, k, entry) => {
                const out = []; const back = async () => { await page.goto(wf(k)); await settle(); await okError(); };
                await as(who); await back(); const b = () => region('primary-items').getByRole('button', {name: /^(Add Reviewer|Upload)/}); const n = await b().count();
                for (let i = 0; i < n; i++) { if (i) await back(); const m = marks(); const name = flat(await b().nth(i).innerText()); await b().nth(i).click(); await pause(2500); const r = await snap(`press-${who}-${k}-rb${i}-${slug(name)}`, m); out.push({name, others: r.others, dialog: r.dialog, bad: r.bad, errors: r.errors}); }
                return out;
            };
            fact('press:ma:roundButtons', await roundBtns('ma', 'OR')); if (isOMP) fact('press:ma:roundButtonsInternal', await roundBtns('ma', 'ORI'));
            fact('press:ea:roundButtons', await roundBtns('ea', 'ER')); fact('press:mgr:roundButtons', await roundBtns('mgr', 'OR'));
            await as('ea'); fact('press:ea:ER', await pressAction('ER', 'Request Revisions', 'press-ea-ER-RR')); fact('press:ea:EC', await pressAction('EC', 'Send To Production', 'press-ea-EC-STP')); fact('press:ea:EP', await pressAction('EP', 'Schedule For Publication', 'press-ea-EP-SFP'));
            await as('mgr'); fact('press:mgr:OR', await pressAction('OR', 'Request Revisions', 'press-mgr-OR-RR')); fact('press:mgr:OP', await pressAction('OP', 'Schedule For Publication', 'press-mgr-OP-SFP'));
        });

        const returns = async (who, k) => {
            await as(who); const o = {before: db(k)}; o.landing = await open(wf(k), `rtw-${who}-${k}-landing`); o.firstError = await okError();
            for (const name of ['Return to Workflow', 'Return to Done']) {
                const b = panel().locator('[data-cy="sidemodal-header"]').getByRole('button', {name, exact: true}); const x = {offered: await b.count()}; o[name] = x; if (!x.offered) continue;
                await loc(page, `header: "${name}"`, b); const lb = `rtw-${who}-${k}-${slug(name)}`; let m = marks(); await b.click(); await pause(1500); x.asks = (await snap(lb, m)).others; const c = page.getByRole('dialog').last().getByRole('button', {name: 'Confirm', exact: true});
                if (await c.count()) { m = marks(); await c.click(); await pause(2500); x.after = thin(await snap(`${lb}-confirmed`, m)); x.db = db(k); x.error = await okError(); x.reload = thin(await reload(`${lb}-reload`)); await okError(); }
            }
            fact(`rtw:${who}:${k}`, o);
        };
        await sect('rtw', () => returns('ma', 'OD'));

        await sect('sweep', async () => {
            for (const who of ['ma', 'mgr']) {
                await as(who); const k = isOPS ? 'OP' : 'OR'; const o = {menus: {}}; const fresh = async () => { await page.goto(wf(k)); await settle(); await okError(); };
                const dots = (scope) => region(`${scope}-items`).getByRole('button', {name: /More Actions/});
                await fresh(); const r0 = await wfInfo(page); o.reviewers = flat((/Reviewers(.*)$/.exec(r0.primary || '') || [])[1], 500);
                o.rows = await region('primary-items').locator('tbody tr').allInnerTexts().then((x) => x.map((y) => flat(y, 200))); o.dotLabels = await region('primary-items').getByRole('button', {name: /More Actions/}).evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label') || b.innerText));
                for (const scope of isOPS ? ['secondary'] : ['primary', 'secondary']) {
                    await fresh(); const n = await dots(scope).count(); o.menus[scope] = [];
                    for (let i = 0; i < n; i++) {
                        await fresh(); await dots(scope).nth(i).click(); await page.waitForTimeout(500); const items = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); const m = {i, items, presses: []};
                        for (const [j, it] of items.entries()) {
                            if (who === 'mgr' || /Login As/i.test(it)) continue;
                            await fresh(); await dots(scope).nth(i).click(); await page.waitForTimeout(500); const k0 = marks();
                            await page.getByRole('menuitem').nth(j).click(); await pause(1800); const r = await snap(`sweep-${who}-${scope}-${i}-${j}`, k0); m.presses.push({item: it, url: r.url, others: r.others, dialog: r.dialog, notices: r.notices, bad: r.bad, errors: r.errors});
                        }
                        o.menus[scope].push(m);
                    }
                }
                if (who === 'ma') {
                    await fresh(); let k0 = marks(); const add = panel().getByRole('button', {name: /^Add( discussion)?$/}).first(); o.addLabel = (await add.count()) ? flat(await add.innerText()) : null;
                    if (o.addLabel) { await add.click(); await pause(1800); const r = await snap('sweep-ma-discussion', k0); o.discussion = {others: r.others, bad: r.bad, errors: r.errors}; }
                    await fresh(); k0 = marks(); await panel().locator('[data-cy="sidemodal-header"]').getByRole('button', {name: 'Library', exact: true}).click(); await pause(1800); const r = await snap('sweep-ma-library', k0); o.library = {others: r.others, dialog: r.dialog, bad: r.bad, errors: r.errors};
                }
                fact(`sweep:${who}`, o);
            }
        });

        // ------------------------------------------------------------------ A4
        if (!isOPS) await sect('reviewer', async () => {
            for (const who of ['mrv', 'erv']) {
                await as(who); const out = {};
                for (const v of ['assigned-to-me', 'active', 'published']) {
                    await page.goto(url(`/dashboard/editorial${v === 'assigned-to-me' ? '' : `?currentViewId=${v}`}`)); await pause(1500); const r = await snap(`rv-${who}-${v}`);
                    out[v] = {main: flat(r.page, 160), rows: (await page.locator('tbody tr').allInnerTexts()).filter((x) => /\bR(I|A|D|C|CE|PR|PB) i1224/.test(x)).map((x) => flat(x, 420))};
                }
                for (const k of ['RI', 'RA', 'RD', 'RC', 'RCE', 'RPR', 'RPB']) { const w = await walk(wf(k), `rv-${who}-${k}`); out[k] = {landing: w.landing, error: w.error, entries: w.entries.map((e) => [e.label, e.key, e.heading, e.noAccess, e.buttons, e.errors])}; }
                out.control = await open(wf('QC'), `rv-${who}-control`); fact(`reviewer:${who}`, out);
            }
        });

        if (!isOPS) await sect('rvreturn', () => returns('mrv', 'RPB'));

        // ------------------------------------------------------------------ A6
        if (!isOPS) await sect('entry', async () => {
            const cases = [['QR', isOMP ? 'External Review' : 'Review', 'workflow_3'], ...(isOMP ? [['QRI', 'Internal Review', 'workflow_2']] : [])]; const ob = {};
            for (const [k, name, mk] of cases) {
                for (const who of k === 'QR' ? ['ed', 'mgr'] : ['ed']) {
                    await as(who); await page.goto(wf(k)); await settle(); const o = {pressed: await press(name, 2, `en-${who}-${k}-pressed`), typed: await open(wf(k, mk), `en-${who}-${k}-typed`), presses: []};
                    const b = () => region('primary-items').locator('button, a').filter({visible: true}); const names = (await wfInfo(page)).primaryButtons || [];
                    if (who === 'ed') for (let i = 0; i < names.length; i++) {
                        if (/^(Change|More Actions)$/.test(names[i])) continue;
                        await page.goto(wf(k, mk)); await settle(); const m = marks(); const dl = page.waitForEvent('download', {timeout: 6000}).catch(() => null); await b().nth(i).click({timeout: 8000}).catch((e) => console.log('press failed', names[i], flat(e.message, 80))); const d = await dl; await pause(1500);
                        const r = await snap(`en-${who}-${k}-b${i}-${slug(names[i]).slice(0, 24)}`, m); o.presses.push({name: names[i], download: d && d.suggestedFilename(), others: r.others, dialog: r.dialog, bad: r.bad, errors: r.errors});
                    }
                    ob[`${who} ${k}`] = o;
                }
                await as('au'); const a = {};
                for (const from of ['round', 'Production']) { await page.goto(my(k)); await settle(); if (from !== 'round') await press(from, 2, `en-au-${k}-${from}-0`); a[from] = await press(name, 2, `en-au-${k}-${from}`); }
                a.typed = await open(my(k, mk), `en-au-${k}-typed`); ob[`au ${k}`] = a;
            }
            fact('entry', ob);
        });
        if (!isOPS && !isOMP) await sect('resp', async () => {
            await as('ed'); const ob = {}; const btn = () => page.getByRole('button', {name: 'Request Response', exact: true});
            // QR: a reviewer has yet to answer, the button is greyed out; RC: the review is in
            for (const k of ['QR', 'RC']) for (const where of ['round', 'stage']) {
                await page.goto(wf(k)); await settle(); if (where === 'stage') await press('Review', 2, `resp-${k}-stage-0`);
                const m = marks(); const o = {offered: await btn().count()}; if (o.offered) o.enabled = await btn().first().isEnabled();
                if (o.enabled) { await btn().first().click(); await pause(2000); const r = await snap(`resp-${k}-${where}`, m); Object.assign(o, thin(r), {dialog: flat(await page.getByRole('dialog').last().innerText().catch(() => ''), 400), url: r.url}); }
                ob[`${k} ${where}`] = o;
            }
            fact('resp', ob);
        });
        if (!isOPS) await sect('pool', async () => {
            const ob = {}; const name = isOMP ? 'External Review' : 'Review'; const one = [{file: 'article.pdf'}];
            // two rounds, each with a file of its own (the walk's OR2 has none)
            const r2 = await app.api.createSubmission({tag: `${t}PL${Date.now() % 1e5}`, context: t, submitter: `${t}au`, title: `PL i1224 ${t}`, decisions: [ext, 'newExternalReviewRound'], reviewRounds: [{files: one}, {files: one}]});
            S.PL = {id: r2.submissionId, pub: r2.publicationId, rounds: (r2.reviewRounds || []).map((x) => x.id)}; await as('mgr');
            for (const k of ['PL', 'RCE']) {
                await page.goto(wf(k)); await settle(); const o = {stage: null, rounds: []}; const pick = (r) => ({key: r.key, heading: r.heading, h3: r.h3, primary: flat(r.primary, 260), reviewFiles: r.reviewFiles, errors: r.errors});
                o.stage = pick(await open(wf(k, 'workflow_3'), `pool-${k}-stage`));
                for (const n of k === 'PL' ? [1, 2] : [1]) { await page.goto(wf(k)); await settle(); if (k === 'RCE') await press(name, 2, `pool-${k}-unfold`); o.rounds.push(pick(await press(`Review Round ${n}`, null, `pool-${k}-round${n}`))); }
                ob[k] = o;
            }
            fact('pool', ob);
        });

        // ------------------------------------------------------------------ A3, A17
        await sect('draft', async () => {
            const pagesOf = async (u, label) => {
                const land = await open(u, label); const o = {landing: land, error: await okError(), entries: []}; const labels = [];
                const m = (await wfInfo(page)).menu || []; for (const [i, x] of m.entries()) if (x.level > 1 && !(m[i + 1] && m[i + 1].level > x.level)) labels.push([x.t, x.level]);
                for (const [n, [l, lv]] of labels.entries()) { const r = await press(l, lv, `${label}-p${n}-${slug(l).slice(0, 24)}`); o.entries.push({label: l, key: r.key, heading: r.heading, error: r.error, afterOk: r.afterOk && {primary: flat(r.afterOk.primary, 200), right: r.afterOk.right}, others: r.others, actions: r.actions, primary: flat(r.primary, 120), bad: r.bad, errors: r.errors}); }
                return o;
            };
            await as('mgr'); fact('draft:mgr', await pagesOf(wf('DR'), 'draft-mgr')); fact('draft:mgr:index', thin(await open(url(`/workflow/index/${S.DR.id}/${isOPS ? 5 : 1}`), 'draft-mgr-index'))); fact('draft:mgr:access', thin(await open(url(`/workflow/access/${S.DR.id}`), 'draft-mgr-access')));
            await as('au'); fact('draft:au', await pagesOf(my('DR'), 'draft-au'));
            const record_ = async () => { const steps = []; for (let i = 0; i < 6; i++) { await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'detached', timeout: 15000}).catch(() => {}); await pause(900); const rec = page.getByRole('button', {name: 'Record Decision', exact: true}); const cont = page.getByRole('button', {name: 'Continue', exact: true}); const b = await rec.isVisible().catch(() => false) ? rec : await cont.isVisible().catch(() => false) ? cont : null; if (!b) break; steps.push(flat(await b.innerText())); await b.click(); await pause(1500); if (b === rec) break; } return steps; };
            for (const [who, k] of [...(isOPS ? [] : [['ed', 'DR'], ['pe', 'DR']]), ['se', 'DRS'], ['admin', 'DR'], ['ma', 'ODR']]) {
                await as(who); const o = {}; await page.goto(wf(k)); await settle(); o.firstError = await okError(); const r = await press(isOPS ? 'Production' : 'Submission', 2, `draft-${who}`); o.actions = r.actions; o.others = r.others; o.before = db(k);
                if (await actionBtn('Decline Submission').count()) { const m = marks(); await actionBtn('Decline Submission').click(); await pause(1500); o.steps = await record_(); const e = await snap(`draft-${who}-decline`, m); o.end = {url: e.url, others: e.others, page: flat(e.page, 200), dialog: flat(e.dialog, 200), bad: e.bad}; o.ok = await okError(); const f = await snap(`draft-${who}-decline-ok`); o.afterOk = {url: f.url, page: flat(f.page, 200)}; }
                o.after = db(k); fact(`draft:${who}`, o);
            }
            const lbl = isOPS ? 'Post the preprint' : 'Schedule For Publication';
            await as('mgr'); const x = await pressAction('DR', lbl, 'draft-mgr-sfp'); fact('draft:mgr:publish', x);
        });

        await sect('owndraft', async () => {
            await as('ma'); await page.goto(wf('ODR')); await settle(); const o = {error: await okError(), presses: []};
            if (isOPS) await press('Production', 2, 'owndraft-0');
            o.offered = (await wfInfo(page)).actions || [];
            for (const b of [...o.offered, ...(isOMP ? ['Schedule For Publication'] : [])]) o.presses.push(await pressAction('ODR', b, `owndraft-${slug(b)}`));
            fact('owndraft:ma', o);
            if (isOPS) return;
            await as('mrv'); for (const k of ['RA', 'RPB']) for (const a of [`access/${S[k].id}`, `index/${S[k].id}/3`]) fact(`older:mrv:${k}:${a.split('/')[0]}`, thin(await open(url(`/workflow/${a}`), `older-mrv-${k}-${a.split('/')[0]}`)));
        });

        // ------------------------------------------------------------------ A9
        await sect('dead', async () => {
            const o = {}; const reader = isOJS ? ['article/view/999999', 'article/download/999999/1'] : isOMP ? ['catalog/book/999999', 'catalog/download/999999/1/1'] : ['preprint/view/999999', 'preprint/download/999999/1'];
            const paths = {reader: `/${reader[0]}`, readerFile: `/${reader[1]}`, page: '/nosuchpage', op: '/about/nosuchthing', ...(isOJS ? {issue: '/issue/view/999999'} : {category: `/${isOMP ? 'catalog' : 'preprints'}/category/nosuch`}), announcement: '/announcement/view/999999', access: '/workflow/access/999999',
                exists: isOJS ? `/article/view/${S.D.id}` : isOMP ? `/catalog/book/${S.D.id}` : `/preprint/view/${S.D.id}`};
            const look = async (who, k, p, c = t) => {
                const m = marks(); const r = await page.goto(url(p, c)).catch((e) => ({err: flat(e.message, 120)})); await idle(page); const s = await screen(page).catch(() => ({})); record(`i1224-dead-${who}-${k}`, s); await shot(page, `i1224-dead-${who}-${k}`).catch(() => {});
                const d = await page.evaluate(() => ({title: document.title, h1: (document.querySelector('h1') || {}).innerText, text: document.body.innerText.replace(/\s+/g, ' ').trim(), links: document.querySelectorAll('a[href]').length, header: !!document.querySelector('header, [role=banner]')})).catch(() => ({}));
                return {status: r && r.status ? r.status() : r && r.err, url: rel(page.url()).replace(`/index.php/${t}`, '…'), title: d.title, len: (d.text || '').length, text: flat(d.text, 100), says: ((d.text || '').match(/404 Not Found|An invalid published submission was specified\.|Invalid issue requested!|[^.]{0,60}(does not exist|not found|no longer)[^.]{0,40}/gi) || []).slice(0, 3), links: d.links, header: d.header, bad: bad.slice(m.b).filter((x) => /^5/.test(x))};
            };
            await signOut(page).catch(() => {}); await page.context().clearCookies(); for (const [k, p] of Object.entries(paths)) o[`visitor ${k}`] = await look('visitor', k, p); o['visitor context'] = await look('visitor', 'context', '/about', 'nosuchjournal');
            await as('mgr'); for (const [k, p] of Object.entries(paths)) o[`mgr ${k}`] = await look('mgr', k, p); fact('dead', o);
            // the "Tasks" entry of a submission that needs an editor
            const q = {}; await page.goto(url('/dashboard/editorial')); await pause(1200); const bell = page.getByRole('button', {name: /^Tasks/}).first(); await loc(page, 'top bar: "Tasks"', bell); await bell.click(); await pause(2500); const ts = await snap('dead-tasks'); q.text = flat(ts.dialog, 500);
            const a = page.locator('[role=dialog]:visible a, .pkp_modal:visible a').filter({hasText: /needs to be assigned/i}).first(); q.found = await a.count();
            if (q.found) { q.entry = flat(await a.innerText(), 200); q.href = rel(await a.getAttribute('href')); const nav = []; const see = (r) => { if (r.isNavigationRequest() && r.frame() === page.mainFrame()) nav.push(rel(r.url()).replace(t, '…').slice(0, 160)); }; page.on('request', see); const m = marks(); await a.click(); await page.waitForTimeout(3000); await settle(); page.off('request', see); q.nav = nav; q.pressed = thin(await snap('dead-task-pressed', m)); }
            fact('dead:tasks', q);
            // a submission deleted on screen, then its addresses
            const x = {}; await page.goto(wf('XD')); await settle(); await press(isOPS ? 'Production' : 'Submission', 2, 'dead-XD'); await actionBtn('Delete').click(); const dlg = page.getByRole('dialog', {name: 'Delete', exact: true}); await dlg.waitFor(); await dlg.getByRole('button', {name: 'Confirm', exact: true}).click(); await pause(2500); x.gone = db('XD') || '(no row)';
            x.dash = thin(await open(wf('XD'), 'dead-XD-dash')); await okError(); x.access = await look('mgr', 'XD-access', `/workflow/access/${S.XD.id}`); x.old = await look('mgr', 'XD-old', `/authorDashboard/submission/${S.XD.id}`); x.index = await look('mgr', 'XD-index', `/workflow/index/${S.XD.id}/${isOPS ? 5 : 1}`);
            await as('au'); x.auOld = await look('au', 'XD-old', `/authorDashboard/submission/${S.XD.id}`); fact('dead:deleted', x);
        });

        await sect('gone', async () => {
            await as('mgr'); await page.goto(url('/dashboard/editorial')); await pause(1200); await page.getByRole('button', {name: /^Tasks/}).first().click(); await pause(2500); const r = await snap('gone-tasks');
            const text = (await page.locator('[role=dialog]:visible, .pkp_modal:visible').last().innerText()); fact('gone', {entries: (text.match(/needs to be assigned/g) || []).length, deleted: /\bXD i1224/.test(text), kept: /\bD i1224|\bQP i1224/.test(text), notices: r.notices});
        });

        // ------------------------------------------------------------------ A16
        await sect('noed', async () => {
            // OPS: the one other role is the Editorial Board Member, whose "Production" box is ticked in a context of the phase's own
            const N = isOPS ? ['NP'] : ['NS', 'NR', 'NC', 'NP']; const W = isOPS ? ['WP'] : ['WS', 'WR', 'WC', 'WP']; let c = t;
            if (isOPS) {
                c = tag(`u24i24${RUN}e`); await app.api.createContext({tag: c, context: {contactName: `Contact ${c}`, contactEmail: `${c}c@mail.test`}, sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}], roles: {editorialBoardMember: {stages: {production: true}}}, users: Object.entries({mgr: ['manager'], se: ['sectionEditor'], au: ['author'], sx: ['sectionEditor', 'editorialBoardMember']}).map(([k, r]) => ({username: `${c}${k}`, roles: r}))});
                for (const [k, ps] of [['NP', ['sx']], ['WP', ['se', 'sx']]]) { const r = await app.api.createSubmission({tag: `${c}${k}`, context: c, submitter: `${c}au`, title: `${k} i1224 ${c}`, participants: ps.map((x) => ({username: `${c}${x}`, role: x === 'sx' ? 'editorialBoardMember' : 'sectionEditor'}))}); S[k] = {id: r.submissionId, pub: r.publicationId}; }
            }
            for (const who of ['sx', 'mgr', ...(isOPS ? [] : ['ed'])]) { await as(who, c); for (const k of who === 'ed' ? N : [...N, ...W]) { const r = await open(wf(k, null, c), `noed-${who}-${k}`); fact(`noed:${who}:${k}`, {key: r.key, heading: r.heading, buttons: r.buttons, actions: r.actions, noAccess: r.noAccess, sentence: r.sentence, others: r.others, secondary: r.secondary, bad: r.bad}); } }
            // the one button left to sx on an active Production, pressed
            const lbl = isOPS ? 'Post the preprint' : 'Schedule For Publication'; await as('sx', c); const b = actionBtn(lbl); const y = {};
            for (const k of ['NP', 'WP']) { await page.goto(wf(k, null, c)); await settle(); y[k] = {offered: await b.count()}; if (y[k].offered) { const m = marks(); await b.click(); await pause(1500); y[k].after = thin(await snap(`noed-sx-${k}-press`, m)); await okError(); } }
            fact('noed:sx:press', y);
        });

        // ------------------------------------------------------------------ A18
        await sect('zoom', async () => {
            // the contributor's name in the header: an ordinary one ("Daniel Barnes", a context of the phase's own), and the seed's one unbroken word of 24 letters
            const all = {100: [1280, 1024], 150: [853, 683], 200: [640, 512], 400: [320, 256]}; const o = {}; const zo = tag(`u24i24${RUN}zo`);
            await app.api.createContext({tag: zo, context: {contactName: `Contact ${zo}`, contactEmail: `${zo}c@mail.test`}, ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {}), users: [{username: `${zo}mgr`, roles: ['manager']}, {username: `${zo}au`, roles: ['author'], givenName: 'Daniel', familyName: 'Barnes'}]});
            for (const n of [30, 50, 90, 140, 200]) S[`Z${n}`] = {id: (await app.api.createSubmission({tag: `${zo}Z${n}`, context: zo, submitter: `${zo}au`, title: TITLE.slice(0, n).trim(), ...now})).submissionId};
            for (const [z, pre, sizes] of [[zo, 'Z', all], [ctx.z, 'T', {200: all[200]}]]) for (const who of ['mgr', 'au']) {
                await page.setViewportSize({width: 1280, height: 1024}); await as(who, z);
                for (const n of [30, 50, 90, 140, 200]) for (const [s, [w, h]] of Object.entries(sizes)) {
                    await page.setViewportSize({width: w, height: h}); const m = marks(); await page.goto((who === 'au' ? my : wf)(`${pre}${n}`, null, z)); await settle(); const g = await geometry(page); const lb = `zoom-${pre}-${who}-${n}-${s}`; await snap(lb, m); await shot(page, `i1224-${lb}-window`, {viewport: true}).catch(() => {});
                    const x = {titleLength: (g.title || '').length, dialog: g.dialog && `${g.dialog.w} wide`, header: g.header && g.header.h, area: g.area && g.area.h, buttons: g.buttons};
                    if (s !== '100') { const y = () => page.evaluate(() => { const e = document.querySelector('[data-cy="sidemodal-header"]').closest('[role=dialog]').querySelector('nav a'); return e ? Math.round(e.getBoundingClientRect().y) : null; }); const y0 = await y(); await page.mouse.move(Math.round(w * 0.6), h - 12); for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 200); await page.waitForTimeout(100); } x.menuY = [y0, await y()]; }
                    o[`${pre}:${who}:${n}:${s}`] = x;
                }
            }
            await page.setViewportSize({width: 1280, height: 900}); fact('zoom', o);
        });

        // ------------------------------------------------------------------ A19
        await sect('spin', async () => {
            await as('mgr'); const out = {}; let ev = []; let t0 = Date.now(); const at = () => Date.now() - t0; let rec = false;
            const PUB = /\/submissions\/\d+\/publications\/\d+$/; const SUB = /\/submissions\/\d+$/; const wanted = (r) => rec && /\/api\/v1\//.test(r.url()); const named = (r) => decodeURIComponent(r.url().split('/v1/')[1] || '').slice(0, 110);
            await page.exposeFunction('i1224spin', (st) => { ev.push([at(), st]); });
            page.on('request', (r) => { if (wanted(r)) ev.push([at(), `sent ${named(r)}`]); }); page.on('requestfinished', (r) => { if (wanted(r)) ev.push([at(), `answered ${named(r)}`]); });
            const watch = () => page.evaluate(() => { let last = null; window.i1224t = setInterval(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const m = h && [...h.querySelectorAll('*')].find((e) => e.children.length === 0 && /Refreshing data/.test(e.textContent)); const v = !!(m && getComputedStyle(m).visibility === 'visible' && m.getClientRects().length); const st = `spinner ${v ? 'SHOWN' : 'hidden'}`; if (st !== last) { last = st; window.i1224spin(st); } }, 25); });
            const held = (ms) => async (r) => { const a = await r.fetch(); await new Promise((f) => setTimeout(f, ms)); await r.fulfill({response: a}).catch(() => {}); };
            const hold = async (a, b) => { await page.route(PUB, held(b)); await page.route(SUB, held(a)); }; const unhold = async () => { await page.unroute(PUB); await page.unroute(SUB); };
            const cancelWizard = async () => { const c = page.getByRole('dialog').last().getByRole('link', {name: 'Cancel', exact: true}); await c.waitFor({timeout: 25000}); await pause(500); ev.push([at(), 'press Cancel']); await c.click(); };
            const row = (l) => page.locator('[data-cy="galley-manager"] tbody tr').filter({hasText: l}); const menuOf = async (l) => { await row(l).locator('button[aria-label="More Actions"]').click(); await page.waitForTimeout(300); return page.getByRole('menuitem').allInnerTexts(); }; const closeMenu = async () => { await page.locator('[role="menu"]').first().press('Escape').catch(() => {}); await page.waitForTimeout(300); };
            const galleys = async () => { await page.goto(wf('GA', `publication_${S.GA.pub}_galleys`)); await settle(); if (!(await page.locator('[data-cy="galley-manager"]').count())) await press('Galleys', null, 'spin-galleys'); };
            const cases = [['sub1500-pub3000', 1500, 3000], ['sub3000-pub1500', 3000, 1500], ['nohold', 0, 0]];
            for (const [name, a, b, files] of [...(isOMP ? [] : cases), ...(isOPS ? [] : cases.map(([n, x, y]) => [`files-${n}`, x, y, true]))]) {
                if (files) { await page.goto(wf('QS')); await settle(); } else await galleys();
                ev = []; t0 = Date.now(); rec = true; if (a) await hold(a, b); await watch();
                if (files) await region('primary-items').getByRole('button', {name: 'Upload', exact: true}).first().click(); else { await menuOf('PDF'); await page.getByRole('menuitem', {name: 'Change File', exact: true}).click(); }
                await cancelWizard(); await page.waitForTimeout(Math.max(a, b) + 1800); rec = false; out[name] = ev; await page.evaluate(() => clearInterval(window.i1224t)); if (a) await unhold(); await snap(`spin-${name}`);
            }
            fact('spin', out); if (isOMP) return;
            const g = {}; await galleys(); g.before = await menuOf('REM'); await page.getByRole('menuitem', {name: 'Edit', exact: true}).click();
            const f = page.locator('form#articleGalleyForm, form#preprintGalleyForm'); await f.locator('[name="remotelyHostedContent"]').waitFor({timeout: 25000}); await pause(600); await f.locator('[name="remotelyHostedContent"]').uncheck(); ev = []; t0 = Date.now(); rec = true; await watch();
            await f.getByRole('button', {name: 'Save', exact: true}).click(); await pause(2500); await hold(300, 6000); await cancelWizard(); await page.waitForTimeout(2200);
            g.whileStale = await menuOf('REM').catch((e) => flat(e.message, 120)); await shot(page, 'i1224-spin-stale', {viewport: true}).catch(() => {}); await closeMenu(); await page.waitForTimeout(6000); g.after = await menuOf('REM').catch((e) => flat(e.message, 120)); await closeMenu(); await unhold(); rec = false; g.events = ev; fact('spin:galley', g);
        });

        // ------------------------------------------------------------------ OMP3
        if (!isOPS) await sect('urn', async () => {
            const {UrnPluginSettings} = require('../../../pages/IdentifiersPages.js'); const {setUpUrn, openTab, readTab, closeWindow} = require('../../issues/publisher-id-on-tab-never-removed/lib.js'); const {readBookFormats} = require('../../issues/book-page-format-urn-code-label/lib.js');
            const n = ctx.n; const bag = {...app, contextPath: n}; const o = {};
            const idPage = async (k, l) => { const r = await open(wf(k, null, n), `urn-${l}-${k}`); const listed = r.menu.some((x) => /^\s+Identifiers/.test(x)); const out = {listed}; if (listed) { const x = await press('Identifiers', null, `urn-${l}-${k}-page`); Object.assign(out, {heading: x.heading, primary: x.primary, primaryButtons: x.primaryButtons, left: x.left, right: x.right, others: x.others, bad: x.bad, errors: x.errors}); } return out; };
            const publicPage = async (l) => { await signOut(page); let r = {}; if (isOMP) { const b = await readBookFormats(page, bag, S.U1.id); r = {status: b.status, formats: b.blocks.map((x) => ({format: x.heading, urn: x.rows.filter((y) => /urn/i.test(`${y.label} ${y.value}`)).map((y) => `${y.label} ${y.value}`)})), headTag: b.urnHeadTag}; } else { await page.goto(url(`/article/view/${S.U1.id}`, n)); await idle(page); } r.urns = await page.evaluate(() => [...new Set(document.body.innerText.match(/urn:nbn:de:[\w.\-:]+/g) || [])]); record(`i1224-urn-public-${l}`, await screen(page)); await shot(page, `i1224-urn-public-${l}`).catch(() => {}); await as('mgr', n); return r; };
            await as('mgr', n); o.fresh = {U1: await idPage('U1', 'fresh')};
            await setUpUrn(page, bag, isOMP ? ['Monographs', 'Publication Formats'] : ['Articles', 'Galleys']); o.on = {U1: await idPage('U1', 'on'), U2: await idPage('U2', 'on')};
            const tab = (item) => openTab(page, bag, {kind: isOMP ? 'format' : 'galley', sid: S.U1.id, pubId: S.U1.pub, item});
            try { const win = await tab('PDF'); await win.assignBox().check(); await win.save(); o.assigned = true; } catch (e) { o.assignError = flat(e.message, 400); await snap('urn-assign-error'); }
            o.onPublic = await publicPage('on');
            const pl = new UrnPluginSettings(page, n); await pl.openPlugins(); const m = marks(); await pl.setEnabled(false); o.disabled = (await snap('urn-disabled', m)).notices; o.box = await pl.enabledBox().isChecked();
            o.off = {U1: await idPage('U1', 'off'), U2: await idPage('U2', 'off')}; o.offPublic = await publicPage('off');
            if (isOMP) {
                try { const win = await tab('PDF'); o.offTab = {...await readTab(win), form: flat(await win.form().innerText(), 600)}; await snap('urn-off-tab');
                    if (await win.clearLink().count()) { const k0 = marks(); const {CLEAR_REQUEST, URN_TEXTS} = require('../../../pages/IdentifiersPages.js'); void CLEAR_REQUEST; void URN_TEXTS; await win.clearLink().click(); await pause(900); const q = page.getByRole('dialog').last(); o.clearAsks = flat(await q.innerText(), 200); await q.getByRole('button', {name: 'OK', exact: true}).click(); await pause(1800); const r = await snap('urn-off-cleared', k0); o.cleared = {others: r.others, notices: r.notices, bad: r.bad, errors: r.errors}; }
                    await closeWindow(page, win).catch(() => {}); } catch (e) { o.offTab = {...o.offTab, error: flat(e.message, 300)}; await snap('urn-off-tab-error'); }
                o.clearedPublic = await publicPage('cleared');
            } else { try { const win = await tab('PDF'); o.offTab = await readTab(win); } catch (e) { o.offTab = {error: flat(e.message, 300)}; await snap('urn-off-tab'); } }
            fact('urn', o);
        });
    } finally {
        record('i1224-facts', {[`end:${PHASES.join('+')}`]: {errors: [...new Set(errs)], alerts, server: bad.filter((b) => /^5/.test(b))}}, {merge: true});
        await close();
    }
});
