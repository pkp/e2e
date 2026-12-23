// U24 on stable-3_5_0, claim check chunk K5: the "Delete" dialog, a manager who is the submission's Author, a stage with
// no editor assigned, and drafts (spec lines/stable-3_5_0/docs/specs/U24-workflow-screen-and-stage-access.md, Actors row
// "Confirm the "Delete" dialog"; Rules 19, 20, 21; register A12, A13, A16, A17, OPS4, OPS6).
// It drives what two kept scripts do not settle; a re-run of the chunk runs those too, each under the same environment:
//   - shared/playwright/checks/U24/I1218/i1218.js (main's), PHASES=seed,draft,draftau,del: every decision button of a
//     draft pressed to "Record Decision"; "Delete" as the manager, the Section Editor (and the API's answer to them),
//     the Editor and the Site Administrator
//   - ../SW19/sw19.js, PHASES=seed,mla,del,edX: the older addresses of a manager-author's submission, stale addresses
//
// Scratch context per app and run (tag u24sk5<run>…). Users: mgr manager · ed editor, pe productionEditor, ce copyeditor,
// rv externalReviewer (OJS/OMP) · se sectionEditor · au author · ma manager+author, ea editor+author (OJS/OMP) ·
// ml manager+layoutEditor (OJS/OMP) · sx sectionEditor + copyeditor, layoutEditor, funding (OPS: + editorialBoardMember,
// whose Production box is ticked by the seed).
// Phases (PHASES=…, default all, in this order; `seed` writes outFile('k5-seed.json'), which the others read):
//   seed    context, users, submissions
//   own     Rule 20, A12, A13, OPS6: ma and ea on their own submission at every stage: landing, reload, every stage
//           entry; My Submissions' view; the older addresses (ea); ma on somebody else's; mgr on ma's (control)
//   both    Rule 20's other end: the submission's Author who is also assigned to it as an editor (its own submission, made
//           by the phase): ea as Editor on OJS/OMP, ma as Preprint Server Manager on OPS
//   sweep   Rule 20: the menus of ma's review round (the reviewer's row, the participant's row), each item pressed, "Add
//           discussion" and the header's "Library"; OPS: the participant's row, "Add discussion", "Library"
//   press   Rule 20c, A13, OPS6: every button of ma's decision area pressed alone, each from a fresh landing, and "Add
//           Reviewer", "Request Revisions" › "Next"; ea "Request Revisions"; OPS control: mgr presses "Post the preprint"
//   internal (OMP) the control for ma's Internal Review round: the Press Manager presses "Request Revisions" there
//   noed    Rule 21, A16: no editor assigned: mgr, ed, sx on Submission, Review, Copyediting, Production; the controls
//           with an editor assigned; the editor removed on screen through "Participants"; a decision recorded by mgr and ed
//   del     Rule 19: "Delete" from the "Declined" list (heading and side-menu counts, Cancel, Confirm, reload); on a
//           review round; who is offered it (pe, ml, ma, ea); the API's answer to an assistant and to the Author; mail
//   draft   A17, OPS4, Rule 19's drafts: ed, pe and ma (own) on a draft; OPS "Post the preprint" on one; the Author's draft by
//           My Submissions and the old author address; drafts deleted from the two lists
//
// Run (each app twice, on the scenario fleet):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U24-stable-3_5_0 PROBE_AGENT=ccK5 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U24-stable-3_5_0/K5/k5.js      (then PROBE_RUN=s2)
// Facts: k5-facts-<run>-<app>.json; each screen k5-<label>-<run>-<app>.json / .png; phases that died: k5-summary.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql, apiAs} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'own', 'both', 'sweep', 'press', 'internal', 'noed', 'del', 'draft'];
const PHASES = process.env.PHASES ? process.env.PHASES.split(',') : ALL;
const on = (p) => PHASES.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 400));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The workflow panel as data. */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => txt(d).slice(0, 400));
    if (!root) return {panel: false, others};
    const level = (a) => { const c = a.className || ''; return /!px-(7|9)\b/.test(c) ? 2 : /!px-(10|12)\b/.test(c) ? 3 : /!px-(14|16)\b/.test(c) ? 4 : 1; };
    const menu = [...root.querySelectorAll('nav a')].map((a) => ({t: (a.textContent || '').trim().replace(/\s+/g, ' '), level: level(a), visible: vis(a), striped: /!border-s-8/.test(a.className), selected: /bg-selection-dark/.test(a.className)}));
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => txt(b) || b.getAttribute('aria-label')).filter(Boolean) : null);
    const prim = root.querySelector('[data-cy="workflow-primary-items"]'); const sec = root.querySelector('[data-cy="workflow-secondary-items"]');
    const h2 = root.querySelector('.pkp-modal-scroll-container h2');
    return {panel: true, headerText: txt(header), buttons: btns(header), headingSource: h2 ? h2.textContent.trim().replace(/\s+/g, ' ') : null,
        noAccess: /You don't currently have access to that stage of the workflow\./.test(root.innerText), assignSentence: /Assign an editor to enable/i.test(root.innerText),
        primary: prim ? txt(prim).slice(0, 2500) : null, primaryH3: prim ? [...prim.querySelectorAll('h3')].filter(vis).map(txt) : [], primaryButtons: btns(prim),
        actions: btns(root.querySelector('[data-cy="workflow-action-items"]')), actionText: txt(root.querySelector('[data-cy="workflow-action-items"]')),
        secondary: sec ? txt(sec).slice(0, 400) : null, secondaryButtons: btns(sec), menu, others};
}).catch((e) => ({error: String(e.message)}));
const shape = (i) => (i.menu || []).map((m) => `${'  '.repeat(m.level - 1)}${m.t}${m.visible ? '' : ' (hidden)'}${m.striped ? ' [stripe]' : ''}${m.selected ? ' [sel]' : ''}`);
/** What the round's "Files for Review" panel lists. */
const reviewFiles = (i) => { const m = /Files for Review(.*?)(Reviewers|Review Discussions|$)/.exec((i.primary || '').replace(/\s+/g, ' ')); return m ? flat(m[1], 260) : undefined; };

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const seedFile = outFile('k5-seed.json');
    const facts = {}; const phases = {};
    const fact = (k, v) => { facts[k] = v; console.log(`[k5 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 260)); };
    async function sect(name, fn) {
        const t0 = Date.now();
        try { await fn(); phases[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { phases[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 4).join(' | ')}; console.log(`[${name} FAILED]`, phases[name].error); }
        record('k5-facts', facts, {merge: true}); record('k5-summary', phases, {merge: true});
    }

    if (on('seed')) await sect('seed', async () => {
        const t = tag(`u24sk5${RUN}`); const u = (k) => `${t}${k}`;
        const roles = isOPS ? {mgr: ['manager'], se: ['sectionEditor'], au: ['author'], ma: ['manager', 'author'], sx: ['sectionEditor', 'editorialBoardMember']}
            : {mgr: ['manager'], ed: ['editor'], pe: ['productionEditor'], se: ['sectionEditor'], ce: ['copyeditor'], au: ['author'], rv: ['externalReviewer'],
                ma: ['manager', 'author'], ea: ['editor', 'author'], ml: ['manager', 'layoutEditor'], sx: ['sectionEditor', 'copyeditor', 'layoutEditor', 'funding']};
        await app.api.createContext({tag: t, context: {contactName: `Contact ${t}`, contactEmail: `${t}c@mail.test`},
            ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}], roles: {editorialBoardMember: {stages: {production: true}}}} : {}),
            ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {}),
            users: Object.entries(roles).map(([k, r]) => ({username: u(k), roles: r}))});
        const subs = {};
        const mk = async (k, spec, sub = 'au') => {
            try { const r = await app.api.createSubmission({tag: u(k), context: t, submitter: u(sub), title: `${k} k5 ${t}`, ...spec}); subs[k] = {id: r.submissionId, pub: r.publicationId, rounds: (r.reviewRounds || []).map((x) => x.id)}; } catch (e) { subs[k] = {error: String(e.message).slice(0, 500)}; }
            console.log(app.name, 'seed', k, JSON.stringify(subs[k]));
        };
        const p = (...pairs) => ({participants: pairs.map(([k, role]) => ({username: u(k), role}))});
        const now = isOJS ? {published: true, issue: {volume: 1, number: 1, year: 2025}} : {published: true};
        const draft = {submitted: false};
        if (isOPS) {
            await mk('OP', {}, 'ma'); await mk('OD', now, 'ma'); await mk('OX', {decisions: ['decline']}, 'ma'); await mk('ODR', draft, 'ma');
            await mk('NP', p(['sx', 'editorialBoardMember'])); await mk('ND', {...now, ...p(['sx', 'editorialBoardMember'])}); await mk('WP', p(['se', 'sectionEditor'], ['sx', 'editorialBoardMember'])); await mk('NR1', {});
            for (const k of ['DX1', 'DX2']) await mk(k, {decisions: ['decline'], ...p(['se', 'sectionEditor'], ['sx', 'editorialBoardMember'])});
        } else {
            const ext = 'sendExternalReview'; const toC = ['skipExternalReview']; const toP = ['skipExternalReview', 'sendToProduction'];
            const round = {reviewRounds: [{files: [{file: 'article.pdf'}], reviewers: [{username: u('rv'), status: 'accepted'}]}]};
            for (const w of ['ma', 'ea']) {
                const K = w === 'ma' ? 'O' : 'E';
                await mk(`${K}S`, {files: [{file: 'article.pdf'}]}, w); await mk(`${K}R`, {decisions: [ext], ...round}, w); await mk(`${K}C`, {decisions: toC}, w); await mk(`${K}P`, {decisions: toP}, w); await mk(`${K}X`, {decisions: ['initialDecline']}, w);
            }
            await mk('OR2', {decisions: [ext, 'newExternalReviewRound']}, 'ma'); await mk('OXR', {decisions: [ext, 'decline']}, 'ma'); await mk('OD', {decisions: toP, ...now}, 'ma'); await mk('ODR', draft, 'ma');
            if (isOMP) await mk('ORI', {decisions: ['sendInternalReview'], ...round}, 'ma');
            const sx = {S: 'funding', R: 'funding', C: 'copyeditor', P: 'layoutEditor'}; const dec = {S: {}, R: {decisions: [ext]}, C: {decisions: toC}, P: {decisions: toP}};
            for (const k of ['S', 'R', 'C', 'P']) { await mk(`N${k}`, {...dec[k], ...p(['sx', sx[k]])}); await mk(`W${k}`, {...dec[k], ...p(['se', 'sectionEditor'], ['sx', sx[k]])}); }
            await mk('NR1', {decisions: toC}); await mk('NR2', {decisions: toC});
            for (const k of ['DX1', 'DX2']) await mk(k, {decisions: ['initialDecline'], ...p(['ed', 'editor'], ['se', 'sectionEditor'], ['ml', 'layoutEditor'], ['ce', 'copyeditor'])});
            await mk('DXR', {decisions: [ext, 'decline'], ...p(['ed', 'editor'])});
        }
        for (const k of ['DRA', 'DRB', 'DRC', 'DRD']) await mk(k, draft);
        fs.writeFileSync(seedFile, JSON.stringify({context: t, subs}, null, 2));
        note(`K5 [${app.name}] ${RUN}: scratch context ${t}; subs ${Object.entries(subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
        fact('seed', {context: t, subs});
    });
    if (PHASES.length === 1 && on('seed')) return;
    const {context: t, subs: S} = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    const url = (p) => app.url(`/index.php/${t}/en${p}`);
    const wf = (k) => url(`/dashboard/editorial?workflowSubmissionId=${S[k].id}`);
    const my = (k) => url(`/dashboard/mySubmissions?workflowSubmissionId=${S[k].id}`);
    const db = (k) => { try { return sql(app, `select s.stage_id, s.status, s.submission_progress, (select count(*) from edit_decisions d where d.submission_id = s.submission_id) from submissions s where s.submission_id = ${Number(S[k].id)}`); } catch (e) { return flat(e.message, 120); } };
    const {page, close} = await launch(app);
    page.setDefaultTimeout(20000);
    const errs = []; const bad = []; const browserDialogs = [];
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 220)); });
    page.on('pageerror', (e) => errs.push(`pageerror ${String(e.message).slice(0, 220)}`));
    page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).replace(`/index.php/${t}`, '…').slice(0, 180)}`); });
    page.on('dialog', async (d) => { browserDialogs.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const key = () => new URL(page.url()).searchParams.get('workflowMenuKey');
    async function settle() {
        await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 20000}).catch(() => {});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 12000}).catch(() => {});
        await idle(page); await page.waitForTimeout(600); await idle(page);
    }
    async function snap(label) {
        const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)})); const info = await wfInfo(page);
        record(`k5-${label}`, {...s, info}); await shot(page, `k5-${label}`).catch(() => {});
        return {s, info};
    }
    const read = (i, s, e0, b0) => ({url: rel(page.url()), key: key(), heading: i.headingSource, noAccess: i.noAccess || undefined, assignSentence: i.assignSentence, buttons: i.buttons, h3: i.primaryH3, actions: i.actions, actionText: i.actionText || undefined, primaryButtons: i.primaryButtons,
        reviewFiles: reviewFiles(i), secondary: i.secondary, secondaryButtons: i.secondaryButtons, others: i.others && i.others.length ? i.others : undefined, notices: s && s.notices && s.notices.length ? s.notices : undefined,
        page: i.panel ? undefined : flat(s && s.text && s.text.main, 300), errors: errs.slice(e0), bad: bad.slice(b0)});
    async function open(u_, label) { const e0 = errs.length; const b0 = bad.length; await page.goto(u_); await settle(); const {info, s} = await snap(label); return {...read(info, s, e0, b0), menu: shape(info)}; }
    async function reload(label) { const e0 = errs.length; const b0 = bad.length; await page.reload(); await settle(); const {info, s} = await snap(label); return read(info, s, e0, b0); }
    /** The "Error" window over the panel answered "OK", when there is one: its text. */
    async function okError() { const d = page.locator('[role=dialog]:visible, [role=alertdialog]:visible').filter({hasText: /^\s*Error/}).last(); if (!(await d.count())) return null; const x = flat(await d.innerText()); await d.getByRole('button', {name: 'OK', exact: true}).click({timeout: 5000}).catch(() => {}); await idle(page); await page.waitForTimeout(700); return x; }
    /** One side-menu entry pressed (its label, menu level, nth), a folded round's parent unfolded first; an "Error" window it opens is read, then answered. */
    async function press(label, level, nth, snapLabel) {
        const find = async () => { const m = (await wfInfo(page)).menu || []; let n = -1; return {m, idx: m.findIndex((x) => x.t === label && x.level === level && ++n === (nth || 0))}; };
        let {m, idx} = await find();
        if (idx < 0) return {label, missing: true};
        if (!m[idx].visible) { let up = idx; while (up > 0 && m[up].level >= level) up--; await panel().locator('nav a').nth(up).click(); await page.waitForTimeout(400); await okError(); ({m, idx} = await find()); }
        const e0 = errs.length; const b0 = bad.length;
        await panel().locator('nav a').nth(idx).click({timeout: 10000}).catch((x) => console.log('click failed', label, String(x.message).slice(0, 80)));
        await idle(page); await page.waitForTimeout(800); await idle(page);
        const {info, s} = await snap(snapLabel); const r = {label, ...read(info, s, e0, b0)};
        if (r.others) { await okError(); const {info: j} = await snap(`${snapLabel}-ok`); r.afterOk = {others: j.others, reviewFiles: reviewFiles(j), heading: j.headingSource, panel: j.panel}; }
        return r;
    }
    const as = async (who) => { await signIn(page, who === 'admin' ? 'admin' : `${t}${who}`, {contextPath: t}); await idle(page); };
    const stages = isOPS ? ['Production'] : ['Submission', ...(isOMP ? ['Internal Review', 'External Review'] : ['Review']), 'Copyediting', 'Production'];
    /** The panel at its landing (reloaded when `twice`), its "Error" window answered, then every stage entry and round. */
    async function walk(u_, label, {twice = false} = {}) {
        const o = {landing: await open(u_, label)};
        if (twice) o.reload = await reload(`${label}-reload`);
        o.ok = await okError();
        if (o.ok) { const {info} = await snap(`${label}-ok`); o.afterOk = {others: info.others, reviewFiles: reviewFiles(info), heading: info.headingSource, actions: info.actions}; }
        o.entries = [];
        for (const s of stages) o.entries.push(await press(s, 2, 0, `${label}-${s.replace(/ /g, '')}`));
        const rounds = o.landing.menu.filter((m) => /^ {4}Review Round/.test(m)).length;
        for (let n = 0; n < rounds; n++) { const name = o.landing.menu.filter((m) => /^ {4}Review Round/.test(m))[n].trim().replace(/ [[(].*$/, ''); o.entries.push(await press(name, 3, 0, `${label}-round${n + 1}`)); }
        return o;
    }
    const actionBtn = (label) => panel().locator('[data-cy="workflow-action-items"]').getByRole('button', {name: label, exact: true});
    /** One decision-area button pressed alone from a fresh landing; "Request Revisions" goes on to "Next". */
    async function pressAction(k, label, snapLabel) {
        const o = {button: label, before: db(k)}; await page.goto(wf(k)); await settle(); o.error = await okError();
        if (isOPS && !(await actionBtn(label).count())) await press('Production', 2, 0, `${snapLabel}-production`);
        if (!(await actionBtn(label).count())) return {...o, notOffered: true};
        o.keyBefore = key(); const e0 = errs.length; const b0 = bad.length;
        await actionBtn(label).click({timeout: 10000}); await idle(page); await page.waitForTimeout(2000); await idle(page);
        let r = await snap(snapLabel); o.after = read(r.info, r.s, e0, b0); o.after.dialog = flat(r.s.text && r.s.text.dialog, 200);
        const next = page.locator('[role=dialog]:visible').last().getByRole('button', {name: 'Next', exact: true});
        if (label === 'Request Revisions' && await next.count()) {
            const e1 = errs.length; const b1 = bad.length;
            await next.click(); await idle(page); await page.waitForTimeout(2000); await idle(page);
            r = await snap(`${snapLabel}-next`); o.next = read(r.info, r.s, e1, b1);
        }
        o.db = db(k); return o;
    }
    /** The decision pages driven to "Record Decision" from where the press left the browser. */
    async function recordDecision(snapLabel) {
        const steps = [];
        for (let i = 0; i < 8; i++) {
            await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'detached', timeout: 20000}).catch(() => {}); await page.waitForTimeout(1200); await idle(page);
            const rec = page.getByRole('button', {name: 'Record Decision', exact: true}); const cont = page.getByRole('button', {name: 'Continue', exact: true});
            if (await rec.isVisible().catch(() => false)) { await rec.click(); steps.push('Record Decision'); await idle(page); await page.waitForTimeout(3000); await idle(page); break; }
            if (await cont.isVisible().catch(() => false)) { await cont.click(); steps.push('Continue'); await idle(page); continue; }
            steps.push('none'); break;
        }
        const {info, s} = await snap(snapLabel); return {steps, url: rel(page.url()), others: info.others, main: flat(s.text && s.text.main, 200), notices: s.notices};
    }

    try {
        const own = isOPS ? ['OP', 'OD', 'OX'] : ['OS', 'OR', 'OR2', ...(isOMP ? ['ORI'] : []), 'OC', 'OP', 'OD', 'OX', 'OXR'];
        const ownE = isOPS ? [] : ['ES', 'ER', 'EC', 'EP', 'EX'];
        if (on('own')) await sect('own', async () => {
            await as('ma');
            for (const k of own) fact(`own:ma:${k}`, await walk(wf(k), `own-ma-${k}`, {twice: ['OR', 'OC', 'OP'].includes(k)}));
            for (const k of isOPS ? ['OP'] : ['OR', 'OC']) fact(`own:ma:my:${k}`, await open(my(k), `own-ma-my-${k}`));
            const other = isOPS ? 'NP' : 'NC'; fact('own:ma:other', await open(wf(other), 'own-ma-other'));
            if (!isOPS) {
                await as('ea'); for (const k of ownE) fact(`own:ea:${k}`, await walk(wf(k), `own-ea-${k}`));
                fact('own:ea:my:ER', await open(my('ER'), 'own-ea-my-ER'));
                const d = {}; for (const p of [`/workflow/access/${S.ER.id}`, `/workflow/index/${S.ER.id}/3`, `/workflow/externalReview/${S.ER.id}`, `/authorDashboard/submission/${S.ER.id}`]) { const r = await open(url(p), `own-ea-door${p.replace(/\W+/g, '-')}`); d[p] = {url: r.url, page: r.page, heading: r.heading, others: r.others}; } fact('own:ea:doors', d);
            }
            await as('mgr'); for (const k of isOPS ? ['OP'] : ['OR', 'OC', 'OP']) fact(`own:mgr:${k}`, await open(wf(k), `own-mgr-${k}`));
        });

        if (on('both')) await sect('both', async () => {
            const who = isOPS ? 'ma' : 'ea'; const u = `${t}${who}`; const round = {decisions: ['sendExternalReview'], reviewRounds: [{files: [{file: 'article.pdf'}]}]};
            const r = await app.api.createSubmission({tag: `${t}B${Date.now().toString(36).slice(-4)}`, context: t, submitter: u, title: `B k5 ${t}`, ...(isOPS ? {} : round), participants: [{username: u, role: isOPS ? 'manager' : 'editor'}]});
            S.B = {id: r.submissionId}; await as(who); fact('both', await walk(wf('B'), 'both-B')); fact('both:my', await open(my('B'), 'both-B-my')); if (!isOPS) fact('both:press', await pressAction('B', 'Request Revisions', 'both-B-RequestRevisions'));
        });

        if (on('sweep')) await sect('sweep', async () => {
            await as('ma'); const k = isOPS ? 'OP' : 'OR'; const o = {menus: {}};
            const fresh = async () => { await page.goto(wf(k)); await settle(); await okError(); };
            const dots = (scope) => panel().locator(`[data-cy="workflow-${scope}-items"]`).getByRole('button', {name: /More Actions/});
            const after = async (label, b0, e0) => { await idle(page); await page.waitForTimeout(1800); await idle(page); const {info, s} = await snap(label); return {url: rel(page.url()), others: info.others, dialog: flat(s.text && s.text.dialog, 700), notices: s.notices, bad: bad.slice(b0), errors: errs.slice(e0)}; };
            for (const scope of isOPS ? ['secondary'] : ['primary', 'secondary']) {
                await fresh(); const n = await dots(scope).count(); o.menus[scope] = [];
                for (let i = 0; i < n; i++) {
                    await dots(scope).nth(i).click(); await page.waitForTimeout(500); const items = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); const m = {i, items, presses: []};
                    for (const [j, it] of items.entries()) {
                        await fresh(); await dots(scope).nth(i).click(); await page.waitForTimeout(500); const b0 = bad.length; const e0 = errs.length;
                        await page.getByRole('menuitem').nth(j).click(); const p = {item: it, ...await after(`sweep-${scope}-${i}-${j}`, b0, e0)};
                        if (/Login As/i.test(it)) { // its question answered "OK": who is signed in afterwards
                            const nav = []; const see = (r) => { if (r.request().resourceType() === 'document') nav.push(`${r.status()} ${rel(r.url())}`); }; page.on('response', see);
                            await page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click(); await page.waitForTimeout(2500); p.ok = await after(`sweep-${scope}-${i}-${j}-ok`, bad.length, errs.length); page.off('response', see);
                            p.nav = nav; p.header = flat(await page.locator('header').first().innerText().catch(() => null), 200); await as('ma');
                        }
                        m.presses.push(p);
                    }
                    o.menus[scope].push(m); await fresh();
                }
            }
            await fresh(); let b0 = bad.length; let e0 = errs.length;
            await panel().getByText('Add discussion', {exact: true}).first().click(); o.discussion = await after('sweep-discussion', b0, e0);
            await fresh(); b0 = bad.length; e0 = errs.length;
            await panel().locator('[data-cy="sidemodal-header"]').getByRole('button', {name: 'Library', exact: true}).click(); o.library = await after('sweep-library', b0, e0);
            fact('sweep:ma', o);
        });

        if (on('press')) await sect('press', async () => {
            await as('ma');
            const list = isOPS ? ['OP', 'OD', 'OX'] : ['OR', 'OS', 'OC', 'OP', 'OX', 'OXR', ...(isOMP ? ['ORI'] : [])];
            for (const k of list) {
                await page.goto(wf(k)); await settle(); await okError(); if (isOPS) await press('Production', 2, 0, `press-ma-${k}-0`);
                const offered = ((await wfInfo(page)).actions || []); const o = {offered, presses: []};
                for (const b of offered) o.presses.push(await pressAction(k, b, `press-ma-${k}-${b.replace(/\W+/g, '')}`));
                fact(`press:ma:${k}`, o);
            }
            if (!isOPS) {
                await page.goto(wf('OR')); await settle(); await okError();
                const add = panel().locator('[data-cy="workflow-primary-items"]').getByRole('button', {name: 'Add Reviewer', exact: true}).first();
                const o = {offered: await add.count()}; await loc(page, 'workflow round: "Add Reviewer"', add);
                if (o.offered) { const e0 = errs.length; const b0 = bad.length; await add.click(); await idle(page); await page.waitForTimeout(3000); await idle(page); const {info, s} = await snap('press-ma-OR-AddReviewer'); o.after = {...read(info, s, e0, b0), dialog: flat(s.text && s.text.dialog, 700)}; }
                fact('press:ma:addReviewer', o);
                // the round's other controls: the "Files for Review" upload and the participant's menu
                await page.goto(wf('OR')); await settle(); await okError();
                const up = panel().locator('[data-cy="workflow-primary-items"]').getByRole('button', {name: /^Upload/}); const ups = []; const n = await up.count();
                for (let i = 0; i < n; i++) { const e0 = errs.length; const b0 = bad.length; const name = flat(await up.nth(i).innerText()); await up.nth(i).click(); await idle(page); await page.waitForTimeout(2000); await idle(page); const {info, s} = await snap(`press-ma-OR-upload${i}`); ups.push({name, dialog: flat(s.text && s.text.dialog, 400), others: info.others, bad: bad.slice(b0), errors: errs.slice(e0)}); await page.goto(wf('OR')); await settle(); await okError(); }
                fact('press:ma:uploads', ups);
                await as('ea'); fact('press:ea:ER', {offered: ((await open(wf('ER'), 'press-ea-ER-0')).actions), press: await pressAction('ER', 'Request Revisions', 'press-ea-ER-RequestRevisions')});
                fact('press:ea:EC', await pressAction('EC', 'Send To Production', 'press-ea-EC-SendToProduction'));
                await as('mgr'); fact('press:mgr:OR', await pressAction('OR', 'Request Revisions', 'press-mgr-OR-RequestRevisions'));
            } else { await as('mgr'); fact('press:mgr:OP', await pressAction('OP', 'Post the preprint', 'press-mgr-OP-post')); }
        });

        if (on('internal') && isOMP) await sect('internal', async () => { await as('mgr'); fact('press:mgr:ORI', await pressAction('ORI', 'Request Revisions', 'press-mgr-ORI-RequestRevisions')); });

        if (on('noed')) await sect('noed', async () => {
            const N = isOPS ? ['NP', 'ND'] : ['NS', 'NR', 'NC', 'NP']; const W = isOPS ? ['WP'] : ['WS', 'WR', 'WC', 'WP'];
            for (const who of isOPS ? ['mgr', 'admin'] : ['mgr', 'ed', 'admin']) { await as(who); for (const k of N) fact(`noed:${who}:${k}`, who === 'mgr' ? await walk(wf(k), `noed-${who}-${k}`) : await open(wf(k), `noed-${who}-${k}`)); }
            await as('mgr'); for (const k of W) fact(`noed:mgr:${k}`, await open(wf(k), `noed-mgr-${k}`));
            await as('sx'); for (const k of [...N, ...W]) fact(`noed:sx:${k}`, await walk(wf(k), `noed-sx-${k}`));
            // the Section Editor's row removed on screen, then the same two readers again
            const {ParticipantsPanel} = require('../../../pages/StageParticipantsPages.js');
            const k = isOPS ? 'WP' : 'WC'; const st = isOPS ? 'workflow_5' : 'workflow_4';
            await as('mgr'); const pp = new ParticipantsPanel(page, t, isOPS ? {labels: {publicationGroup: 'Preprint'}} : {});
            await pp.goto(S[k].id, {menuKey: st}); await idle(page);
            const row = {before: (await wfInfo(page)).secondary};
            const dlg = await pp.openRemove(`${t}se`); await dlg.ok(); await idle(page); await page.waitForTimeout(1500);
            row.after = (await snap('noed-removed')).info.secondary; row.mgr = await open(wf(k), 'noed-removed-mgr');
            await as('sx'); row.sx = await open(wf(k), 'noed-removed-sx'); if (isOPS) row.sxProduction = await press('Production', 2, 0, 'noed-removed-sx-production'); fact('noed:removed', row);
            // a decision recorded by an unassigned manager, and by an unassigned Editor
            const since = new Date();
            for (const [who, sub, b] of isOPS ? [['mgr', 'NR1', 'Decline Submission']] : [['mgr', 'NR1', 'Send To Production'], ['ed', 'NR2', 'Cancel Copyediting']]) {
                await as(who); const o = await pressAction(sub, b, `noed-record-${who}`); o.recorded = await recordDecision(`noed-recorded-${who}`); o.dbEnd = db(sub);
                const p = await open(wf(sub), `noed-recorded-${who}-reopened`); o.reopened = {heading: p.heading, actions: p.actions, header: p.buttons, menu: p.menu}; fact(`noed:record:${who}`, o);
            }
            await page.waitForTimeout(5000); fact('noed:mail', {to: `${t}au@mail.test`, count: await app.mail.count({to: `${t}au@mail.test`, since}).catch((e) => flat(e.message))});
        });

        if (on('del')) await sect('del', async () => {
            const delDlg = () => page.getByRole('dialog', {name: 'Delete', exact: true}); const o = {};
            const counts = async () => page.evaluate(() => ({h1: (document.querySelector('#app-main h1, main h1') || {}).innerText, declined: [...document.querySelectorAll('nav a, nav li')].map((a) => a.innerText.replace(/\s+/g, ' ').trim()).find((x) => /Declined$|^Declined/.test(x))}));
            const rowOf = (k) => page.locator('table tbody tr').filter({hasText: `${k} k5`});
            const dlgRead = async () => ({text: flat(await delDlg().innerText()), buttons: await delDlg().getByRole('button').evaluateAll((bs) => bs.map((b) => ({t: b.innerText.trim(), bg: getComputedStyle(b).backgroundColor, color: getComputedStyle(b).color})))});
            await as('mgr'); await page.goto(url('/dashboard/editorial?currentViewId=declined')); await idle(page); await rowOf('DX1').first().waitFor().catch(() => {});
            o.before = {...await counts(), row: await rowOf('DX1').count()}; await snap('del-declined-before');
            await rowOf('DX1').getByRole('button', {name: /^View/}).first().click(); await settle(); if (isOPS) await press('Production', 2, 0, 'del-DX1-production');
            const p1 = await snap('del-DX1'); o.panel = {url: rel(page.url()), actions: p1.info.actions};
            await loc(page, 'workflow "Delete" (declined submission)', actionBtn('Delete'));
            await actionBtn('Delete').click(); await delDlg().waitFor(); o.dialog = await dlgRead(); await snap('del-DX1-dialog');
            await delDlg().getByRole('button', {name: 'Cancel', exact: true}).click(); await page.waitForTimeout(800); const c = await snap('del-DX1-cancel'); o.cancel = {panel: c.info.panel, actions: c.info.actions, others: c.info.others, url: rel(page.url())};
            const since = new Date(); const b0 = bad.length; const e0 = errs.length;
            await actionBtn('Delete').click(); await delDlg().waitFor(); await delDlg().getByRole('button', {name: 'Confirm', exact: true}).click(); await idle(page); await page.waitForTimeout(2500); await idle(page);
            const a = await snap('del-DX1-confirmed'); o.after = {url: rel(page.url()), panel: a.info.panel, others: a.info.others, notices: a.s.notices, ...await counts(), row: await rowOf('DX1').count(), db: db('DX1'), bad: bad.slice(b0), errors: errs.slice(e0)};
            await page.reload(); await idle(page); await page.waitForTimeout(1000); await snap('del-DX1-reload'); o.reload = {...await counts(), row: await rowOf('DX1').count()};
            o.left = {publications: sql(app, `select count(*) from publications where submission_id = ${Number(S.DX1.id)}`), participants: sql(app, `select count(*) from stage_assignments where submission_id = ${Number(S.DX1.id)}`), decisions: sql(app, `select count(*) from edit_decisions where submission_id = ${Number(S.DX1.id)}`), files: sql(app, `select count(*) from submission_files where submission_id = ${Number(S.DX1.id)}`)};
            fact('del:DX1', o);
            // who is offered it on DX2, and the API's answer to an assistant and to the Author
            for (const who of isOPS ? ['se', 'sx', 'admin'] : ['pe', 'ed', 'ml', 'se', 'ce', 'admin']) {
                await as(who); const x = await open(wf('DX2'), `del-DX2-${who}`); const r = {heading: x.heading, actions: x.actions, others: x.others, noAccess: x.noAccess, group: (x.menu || []).some((m) => /^(Publication|Preprint)/.test(m))};
                if (isOPS) { const y = await press('Production', 2, 0, `del-DX2-${who}-production`); r.actions = y.actions; r.others2 = y.others; }
                if (who === 'pe' && await actionBtn('Delete').count()) { await actionBtn('Delete').click(); await delDlg().waitFor(); r.dialog = await dlgRead(); await snap('del-DX2-pe-dialog'); await delDlg().getByRole('button', {name: 'Cancel', exact: true}).click(); await page.waitForTimeout(600); }
                fact(`del:DX2:${who}`, r);
            }
            for (const who of isOPS ? ['sx', 'au'] : ['ce', 'au']) {
                await as(who); await page.goto(who === 'au' ? url('/dashboard/mySubmissions') : url('/dashboard/editorial')); await idle(page);
                const r = await apiAs(page, 'DELETE', `_submissions/${S.DX2.id}`).catch((e) => ({err: flat(e.message)}));
                fact(`del:api:${who}`, r.err ? r : {status: r.status(), body: flat(await r.text(), 300), db: db('DX2')});
            }
            if (!isOPS) {
                await as('mgr'); const x = {landing: await open(wf('DXR'), 'del-DXR')};
                if (!(await actionBtn('Delete').count())) x.round = await press('Review Round 1', 3, 0, 'del-DXR-round');
                x.offered = await actionBtn('Delete').count();
                if (x.offered) { await actionBtn('Delete').click(); await delDlg().waitFor(); x.dialog = await dlgRead(); await delDlg().getByRole('button', {name: 'Confirm', exact: true}).click(); await idle(page); await page.waitForTimeout(2500); const z = await snap('del-DXR-confirmed'); x.after = {url: rel(page.url()), panel: z.info.panel, db: db('DXR')}; }
                fact('del:DXR', x);
            }
            await page.waitForTimeout(6000); const mails = {}; for (const w of ['au', 'se', 'mgr', ...(isOPS ? [] : ['ed', 'ce', 'ml'])]) mails[w] = await app.mail.count({to: `${t}${w}@mail.test`, since}).catch((e) => flat(e.message)); fact('del:mail', mails);
        });

        if (on('draft')) await sect('draft', async () => {
            for (const who of isOPS ? ['mgr', 'se'] : ['mgr', 'ed', 'pe']) { await as(who); fact(`draft:${who}`, await walk(wf('DRA'), `draft-${who}`)); }
            await as('ma'); fact('draft:ma:own', await walk(wf('ODR'), 'draft-ma-own'));
            if (isOPS) {
                await as('mgr'); const o = await pressAction('DRA', 'Post the preprint', 'draft-mgr-post'); o.ok = await okError(); const {info} = await snap('draft-mgr-post-ok'); o.afterOk = {panel: info.panel, heading: info.headingSource, others: info.others}; fact('draft:post', o);
            }
            await as('au');
            for (const [n, u_] of [['my', my('DRA')], ['old', url(`/authorDashboard/submission/${S.DRA.id}`)]]) {
                const o = {landing: await open(u_, `draft-au-${n}`)}; o.reload = await reload(`draft-au-${n}-reload`); o.ok = await okError(); const {info, s} = await snap(`draft-au-${n}-ok`); o.afterOk = {panel: info.panel, heading: info.headingSource, others: info.others, dialog: flat(s.text && s.text.dialog, 700)};
                o.titleAbstract = await press('Title & Abstract', 2, 0, `draft-au-${n}-ta`); fact(`draft:au:${n}`, o);
            }
            // the lists: what the draft's row offers, then "Delete Incomplete Submissions"
            const D = require('../../../pages/MySubmissionsPage.js'); const Cls = D.MySubmissionsPage || D;
            const bulk = async (who, base, k, label) => {
                await as(who); await page.goto(url(base)); await idle(page); const row = page.locator('table tbody tr').filter({hasText: `${k} k5`}).first(); await row.waitFor();
                const o = {row: flat(await row.innerText()), rowButtons: await row.getByRole('button').allInnerTexts(), rowLinks: await row.getByRole('link').allInnerTexts()}; await snap(`${label}-list`);
                const pg = new Cls(page, t); await pg.enterBulkDeleteSelection(); await row.getByRole('checkbox').first().check(); await snap(`${label}-ticked`);
                await pg.bulkDeleteButton().click(); await pg.bulkDeleteConfirmDialog().waitFor(); const d = pg.bulkDeleteConfirmDialog(); o.dialog = flat(await d.innerText()); o.buttons = await d.getByRole('button').allInnerTexts();
                await d.getByRole('button').filter({hasText: /Delete|Confirm|Yes|OK/}).first().click(); await idle(page); await page.waitForTimeout(2000); await snap(`${label}-deleted`);
                o.after = {row: await page.locator('table tbody tr').filter({hasText: `${k} k5`}).count(), db: db(k)}; return o;
            };
            fact('draft:bulk:au', await bulk('au', '/dashboard/mySubmissions', 'DRB', 'draft-bulk-au'));
            fact('draft:bulk:mgr', await bulk('mgr', '/dashboard/editorial?currentViewId=active', 'DRC', 'draft-bulk-mgr'));
        });
    } finally {
        fact('end', {browserDialogs, errors: [...new Set(errs)], server: bad.filter((b) => /^5/.test(b))}); record('k5-facts', facts, {merge: true});
        await close();
    }
});
