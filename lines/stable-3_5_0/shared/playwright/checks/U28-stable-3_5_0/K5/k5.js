// U28 "Reviewer's review" on stable-3_5_0: claim check chunk K5, earlier rounds, a submission that moved on, and a
// press's two review stages (spec Actors "Read an earlier round's review", Rules 14 and 17, Rule 6's sentence on a
// reviewer asked on both stages, Rule 12's on a press's two discussions lists, Purpose's press paragraph, register
// A2, A11, A12, A13, OMP1; notes td6, td16; K1-6 of cc-K1.md).
// Spec: lines/stable-3_5_0/docs/specs/U28-reviewers-review.md.
//
// Run, the 3.5 fleets up (PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U28-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U28-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 \
//       PART=rounds,declines bin/app-lock.sh shared ojs -- node bin/probe.js ojs \
//       lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K5/k5.js
//
// then PART=logged,later,moved,filesblock, then omp the same way with PART=stages,lists added, then ops with PART=control, and
// all of it again as PROBE_RUN=s2 (each run on scratch journals or presses of its own). With no PART every part runs:
//   rounds      a review with a file and a sent file, then round 2: the box, the window, its ways out, the download;
//               a review form's review; keywords, no abstract, {OMP} a series; two and three rounds; a second role
//   declines    a decline typed, emptied and made twice on one day; the dates (the request backdated with SQL)
//   logged      a decline the editor records with "Log Response", as Section Editor and as Journal Manager
//   later       a later round without the reviewer (A12), before and after the submit; earlier requests never
//               answered, never finished, cancelled, unassigned (A2); a later round declined or cancelled
//   moved       Copyediting, Production, published: the list, the wizard, a full review, the editor's side
//   filesblock  A13: the window of a reviewer whose only round had a file
//   stages      {OMP} a reviewer of one stage or of both, before and after "Send to External Review"
//   lists       {OMP} td6: the discussions lists of steps 3 and 4 for each stage's reviewer
//   control     {OPS} the wizard's and the list's address for the roster (read only)
// Outputs: .reports/U28-stable-3_5_0/ccK5/<part>-<screen>-<run>-<app>.json (+ .png) and the part's answers in
// `<part>-facts-<run>-<app>.json`; a stretch that stopped is a "… FAILED" fact, whatever the exit code. Needs
// Mailpit. Helpers: ../K4/lib.js, ../K3/lib.js, ../K2/lib.js, ../../U37-stable-3_5_0/W1/lib.js (discussions).
const {forEachApp, loc, note, idle, sql, tag} = require('../../../probe');
const L = require('../K4/lib');
const D = require('../../U37-stable-3_5_0/W1/lib');
const {P, flat, sleep, fact, sect, part, snap, actor, closeActor, seed, tabsOf, topWindow, openRound, rowOf, rowText, mailTo,
    toStep3, typeBox, boxes, pick, submit, cancelReviewer} = L;

const ALL = ['rounds', 'declines', 'logged', 'later', 'moved', 'filesblock', 'stages', 'lists', 'control'];
const R = 'externalReviewer';
const PEOPLE = {
    mgr: ['Mona', 'Manager', ['manager']], se: ['Sena', 'Section', ['sectionEditor']], au: ['Avery', 'Author', ['author']],
    rv1: ['Rhea', 'Revone', [R]], rv2: ['Robin', 'Revtwo', [R]], srv: ['Seb', 'Sectionrev', ['sectionEditor', R]],
    irv: ['Ines', 'Internal', ['internalReviewer'], 'omp'], bt: ['Beda', 'Bothstages', ['internalReviewer', R], 'omp'],
};
const VIEWS = {action: 'reviewer-action-required', all: 'reviewer-assignments-all', completed: 'reviewer-assignments-completed',
    declined: 'reviewer-assignments-declined', published: 'reviewer-assignments-published', archived: 'reviewer-assignments-archived'};
const GUIDE = {reviewGuidelines: 'K5 external guidelines text.', internalReviewGuidelines: 'K5 internal guidelines text.'};

async function journal(app, prefix, keys, extra = {}) {
    const J = tag(`u28sk5${prefix}`); const u = {}; const n = {}; const users = [];
    for (const k of keys) {
        const [g, f, roles, only] = PEOPLE[k]; if (only && only !== app.name) continue;
        u[k] = `${J}${k}`; n[k] = `${g} ${f}`; users.push({username: u[k], givenName: g, familyName: f, roles});
    }
    const ctx = await app.api.createContext({tag: J, context: {contactName: 'Carla Contact', contactEmail: `${J}contact@mail.test`}, users, ...extra});
    fact(`context ${prefix}`, {path: J, id: ctx.contextId});
    return {J, id: ctx.contextId, u, n};
}
/** The "Previous Reviews" box as data, or null. */
const box = (page) => page.evaluate(() => {
    const t = (e) => (e.innerText || '').trim().replace(/\s+/g, ' ');
    const h = [...document.querySelectorAll('main h2, h2')].find((x) => t(x) === 'Previous Reviews' && x.getClientRects().length); if (!h) return null;
    const b = h.parentElement; const tabs = document.querySelector('[role=tablist]');
    return {lines: [...b.querySelectorAll('p')].map((p) => t(p.querySelector('span') || p)), buttons: [...b.querySelectorAll('button')].map(t), links: b.querySelectorAll('a').length, aboveTabs: tabs ? b.getBoundingClientRect().bottom <= tabs.getBoundingClientRect().top : null};
});
/** The wizard opened by its address, settled, as data; a refused page says so. */
async function wizard(a, s, label, {reload = false} = {}) {
    const {page, W} = a;
    if (reload) await page.reload(); else await page.goto(W.url(s.id));
    const up = await page.getByRole('tab').first().waitFor({timeout: 12000}).then(() => true).catch(() => false);
    if (up) await W.expectStep(Number((await page.locator('[role=tab][aria-selected=true]').first().innerText()).trim()[0])).catch(() => {});
    await idle(page); if (label) await snap(page, label);
    if (!up) return {refused: flat(await page.locator('body').innerText(), 400), url: page.url().split('index.php')[1]};
    const sel = await page.locator('[role=tabpanel]:visible').first();
    return {heading: flat(await page.locator('h1').first().innerText()), tabs: await tabsOf(page), box: await box(page), panel: flat(await sel.innerText(), 260),
        dates: await page.locator('#reviewStep1Form input[type=text]:visible').evaluateAll((e) => e.map((x) => x.value)),
        buttons: (await page.locator('main button:visible, main a.cancelButton:visible').evaluateAll((e) => e.map((x) => `${x.innerText.trim()}${x.disabled ? ' (disabled)' : ''}`))).filter(Boolean),
        over: /round is over|no longer needed|no longer required|moved on|not needed/i.test(await page.locator('main').innerText())};
}
/** "Read Round {n} Review" pressed: the window as data, closed by `how`. */
async function round(a, n, label, how = 'Close', inside = null) {
    const c0 = (await a.page.getByRole('dialog').count());
    const dlg = await a.W.openRoundHistory(n); await idle(a.page); await sleep(400);
    await snap(a.page, label);
    const w = await topWindow(a.page); const d0 = a.dialogs.length;
    const o = {headings: w.headings, text: flat(w.text, 1500).replace(/^.*?Close \| /, ''), buttons: w.buttons.slice(-3), links: w.links, recommendationWord: /Recommendation/.test(w.text)};
    if (inside) o.inside = await inside(dlg);
    if (how === 'Escape') await a.page.keyboard.press('Escape'); else await dlg.getByRole('button', {name: 'Close', exact: true}).click();
    o.closed = await dlg.waitFor({state: 'hidden', timeout: 8000}).then(() => true).catch(() => false); o.asked = a.dialogs.slice(d0); o.before = c0;
    await sleep(700); return o;
}
const short = (w) => (w.refused ? w : {tabs: w.tabs, box: w.box, over: w.over, panel: w.panel.slice(0, 120), buttons: w.buttons});
/** Every row of the six views whose title names one of `keys`: key → [view: activity / buttons]. */
async function views(a, keys, label) {
    const out = {}; for (const k of keys) out[k] = [];
    for (const [v, id] of Object.entries(VIEWS)) {
        await a.page.goto(a.app.url(`/index.php/${a.ctx}/dashboard/reviewAssignments?currentViewId=${id}`));
        await a.page.locator('main table').first().waitFor({timeout: 30000}); await idle(a.page);
        await a.page.waitForFunction(() => { const t = document.querySelector('main table'); return t && !/Loading/.test(t.innerText); }, null, {timeout: 30000}); await sleep(300);
        if (label) await snap(a.page, `${label}-${v}`);
        const rows = await a.page.locator('main table tbody tr').evaluateAll((r) => r.map((tr) => [...tr.querySelectorAll('td, th')].map((c) => c.innerText.replace(/\s+/g, ' ').trim())));
        for (const k of keys) for (const r of rows.filter((x) => (x[1] || '').startsWith(`Study ${k.toUpperCase()} `))) out[k].push(`${v}: ${r[2]} [${r[3]}]`);
    }
    return out;
}
/** A row's button on the list pressed. */
async function pressRow(a, view, key, label) {
    await a.page.goto(a.app.url(`/index.php/${a.ctx}/dashboard/reviewAssignments?currentViewId=${VIEWS[view]}`));
    const row = a.page.locator('main table tbody tr').filter({hasText: `Study ${key.toUpperCase()} `}); await row.first().waitFor({timeout: 30000}); await idle(a.page);
    const b = row.first().getByRole('button').first(); const name = (await b.innerText()).trim(); await b.click();
    await a.page.waitForURL(/reviewer\/submission/, {timeout: 30000}); await a.page.getByRole('tab').first().waitFor({timeout: 30000}); await idle(a.page); await snap(a.page, label);
    return {rows: await row.count().catch(() => null), button: name, url: a.page.url().split('index.php')[1].replace(/^\/[^/]+/, ''), tabs: await tabsOf(a.page), box: await box(a.page)};
}

// --------------------------------------------------------------------------------------------------- the editor
const heading = async (a) => flat(await a.page.getByRole('heading', {name: /^Workflow:/}).first().innerText(), 80);
async function decide(a, button) {
    await a.page.getByRole('button', {name: button, exact: true}).click();
    await a.page.waitForURL(/decision/, {timeout: 30000}); await idle(a.page); await new P.DecisionPage(a.page).completeAll(); await idle(a.page); await sleep(500);
    return heading(a);
}
async function open(a, s) {
    await a.page.goto(a.app.url(`/index.php/${a.ctx}/user/profile`)).catch(() => {}); await a.page.goto(a.app.url(`/index.php/${a.ctx}/dashboard/editorial?workflowSubmissionId=${s.id}`));
    await a.page.getByRole('heading', {name: /^Workflow:/}).first().waitFor({timeout: 45000}); await idle(a.page); await sleep(500); return heading(a);
}
const newRound = async (a, s) => { await open(a, s); return decide(a, 'Create New Review Round'); };
async function add(a, name, label) { await P.addReviewer(a.page, name); await idle(a.page); await sleep(500); if (label) await snap(a.page, label); return rowText(a, name); }
/** Step 3 written and submitted from wherever the wizard opens. */
async function review(a, s, {ae, eo, rec = 'Revisions Required', label, before} = {}) {
    await toStep3(a, s.id); if (ae) await typeBox(a, 'both', ae); if (eo) await typeBox(a, 'private', eo); await pick(a, rec);
    if (before) await before();
    const r = await submit(a, label); return {q: r.q, tabs: r.tabs, main: (r.main || '').slice(0, 160), errors: r.errors, box: await box(a.page), answers: (r.answers || []).map((x) => x.status)};
}
const brief = (ms) => ms.map((m) => ({subject: m.subject, to: m.to, text: m.text.slice(0, 700)}));

forEachApp(async (app) => {
    const isOMP = app.name === 'omp'; const parts = {};
    const team = (j) => [{username: j.u.se, role: 'sectionEditor'}];
    const rr = (j, ...lists) => lists.map((l) => (Array.isArray(l) ? {reviewers: l.map(([k, status, x = {}]) => ({username: j.u[k], status, ...x}))} : {...l, reviewers: l.reviewers.map(([k, status, x = {}]) => ({username: j.u[k], status, ...x}))}));
    const mk = (j, key, lists, rest = {}) => seed(app, j, key, {rounds: rr(j, ...lists), participants: team(j), ...rest});
    const PUBLISHED = {decisions: [isOMP ? 'skipInternalReview' : 'sendExternalReview', 'accept', 'sendToProduction'], published: true};
    const stageTo = (...more) => ({decisions: [isOMP ? 'skipInternalReview' : 'sendExternalReview', ...more]});
    const base = {review: isOMP ? GUIDE : {reviewGuidelines: GUIDE.reviewGuidelines}};

    parts.rounds = async () => {
        const j = await journal(app, 'r', ['mgr', 'se', 'au', 'rv1', 'rv2', 'srv'], {...base, reviewForms: L.formList('none'), ...(isOMP ? {series: [{title: 'K5 Series', path: 'k5series'}]} : {})});
        const S = {};
        S.b1 = await mk(j, 'b1', [{files: [{file: 'article.pdf'}], reviewers: [['rv1', 'invited']]}]);
        S.b8 = await mk(j, 'b8', [[['rv1', 'accepted', {reviewForm: 'K4 none required'}]]]);
        S.b12 = await mk(j, 'b12', [[['srv', 'completed', {comments: 'Second role, round one.'}]], [['srv', 'invited']]]);
        S.b13 = await mk(j, 'b13', [[['rv1', 'completed', {comments: 'Text of round one.'}]], [['rv1', 'completed', {comments: 'Text of round two.', ...(isOMP ? {} : {recommendation: 'decline'})}]], [['rv1', 'invited']]]);
        S.b14 = await mk(j, 'b14', [[['rv1', 'completed']]]);
        await sect('seed keywords', async () => { S.b10 = await mk(j, 'b10', [[['rv1', 'completed']], [['rv1', 'invited']]], {keywords: ['alpha', 'beta'], ...(isOMP ? {series: 'k5series'} : {})}); });
        await sect('seed empty abstract', async () => { S.b11 = await mk(j, 'b11', [[['rv1', 'completed']], [['rv1', 'invited']]]); sql(app, `delete from publication_settings where setting_name='abstract' and publication_id in (select publication_id from publications where submission_id=${S.b11.id})`); });

        const a = await actor(app, j.u.rv1, j.J); const se = await actor(app, j.u.se, j.J);
        await sect('b1 before', async () => fact('b1 before', short(await wizard(a, S.b1, 'b1-before'))));
        await sect('b1 review', async () => fact('b1 review', await review(a, S.b1, {ae: 'K5 text for author and editor.', eo: 'K5 text for the editor only.', label: 'b1-submitted',
            before: async () => { fact('b1 step3 files', flat(await a.page.locator('#reviewStep3Form').innerText(), 260)); const up = await L.upload(a, L.file('notes.txt')); fact('b1 upload', up.list); }})));
        await sect('b1 window of round 1 while it is the latest', async () => fact('b1 one round only', (await wizard(a, S.b1, 'b1-one-round')).box));
        await sect('b1 round 2', async () => { fact('b1 heading', await newRound(se, S.b1)); fact('b1 box before asked again', (await wizard(a, S.b1, 'b1-round2-not-asked')).box); await se.page.reload(); await idle(se.page); fact('b1 row', await add(se, j.n.rv1, 'b1-editor-round2')); });
        await sect('b1 box', async () => fact('b1 wizard', await wizard(a, S.b1, 'b1-round2')));
        await sect('b1 window', async () => fact('b1 window', await round(a, 1, 'b1-window', 'Close', async (dlg) => {
            const link = dlg.getByRole('link', {name: /notes\.txt/}).first(); if (!(await link.count())) return 'no link';
            const got = []; const on = (r) => { if (/download-file/.test(r.url())) got.push(`${r.status()} ${r.headers()['content-disposition']}`); }; a.page.context().on('response', on);
            const dl = a.page.waitForEvent('download', {timeout: 12000}).then((d) => d.suggestedFilename()).catch(() => null); await link.click(); const f = await dl; await sleep(500); a.page.context().off('response', on); return {file: f, got, stillOpen: await dlg.isVisible()};
        })));
        await sect('b1 window Escape', async () => { const w = await round(a, 1, 'b1-window-again', 'Escape'); fact('b1 window Escape', {closed: w.closed, asked: w.asked}); if (!w.closed) await wizard(a, S.b1); });
        await sect('b1 text under the window', async () => {
            await toStep3(a, S.b1.id); await typeBox(a, 'both', 'Half a second review.'); const st3 = await box(a.page); await round(a, 1, 'b1-window-over-step3');
            fact('b1 step 3 around the window', {box: st3, boxes: await boxes(a), tabs: await tabsOf(a.page)});
            await loc(a.page, 'wizard › "Previous Reviews" › "Read Round 1 Review"', a.page.getByRole('button', {name: 'Read Round 1 Review', exact: true}));
        });
        await sect('b8 form', async () => {
            await toStep3(a, S.b8.id, {form: true}); await L.answer(a, 'radio', 'radio'); await L.answer(a, 'line', 'line'); await L.answer(a, 'area', 'area'); await pick(a, 'Accept Submission'); await sleep(500);
            const r = await submit(a, 'b8-submitted'); fact('b8 submitted', {tabs: r.tabs, errors: r.errors});
            fact('b8 heading', await newRound(se, S.b8)); fact('b8 row', await add(se, j.n.rv1)); fact('b8 box', (await wizard(a, S.b8, 'b8-round2')).box); fact('b8 window', await round(a, 1, 'b8-window'));
        });
        for (const k of ['b10', 'b11']) if (S[k]) await sect(`${k} window`, async () => { await wizard(a, S[k]); fact(`${k} window`, await round(a, 1, `${k}-window`)); });
        await sect('b13 three rounds', async () => { fact('b13 wizard', short(await wizard(a, S.b13, 'b13-round3'))); fact('b13 window 1', await round(a, 1, 'b13-window1')); fact('b13 window 2', await round(a, 2, 'b13-window2')); });
        await sect('b14 control', async () => fact('b14 single round', short(await wizard(a, S.b14, 'b14-single'))));
        await sect('b12 second role', async () => { const x = await actor(app, j.u.srv, j.J); fact('b12 wizard', short(await wizard(x, S.b12, 'b12-round2'))); fact('b12 window', await round(x, 1, 'b12-window')); await closeActor(x); });
        fact('views', await views(a, ['b1', 'b8', 'b13', 'b14']));
    };

    parts.declines = async () => {
        const j = await journal(app, 'd', ['mgr', 'se', 'au', 'rv1', 'rv2'], base); const S = {};
        for (const k of ['d1', 'd2', 'd3']) S[k] = await mk(j, k, [[['rv1', 'invited']]]);
        S.d5 = await mk(j, 'd5', [[['rv1', 'completed']], [['rv1', 'invited']]]);
        // The request sent six days ago, so that the decline's date and the request's differ.
        sql(app, `update review_assignments set date_assigned=date_assigned-interval '6 days', date_notified=date_notified-interval '6 days' where submission_id in (${S.d1.id},${S.d2.id})`);
        const a = await actor(app, j.u.rv1, j.J); const se = await actor(app, j.u.se, j.J);
        const decline = async (s, text) => { await wizard(a, s); await a.W.decline(text === null ? {} : {replace: text}); await idle(a.page).catch(() => {}); return a.page.url().split('index.php')[1]; };
        const again = async (s) => { const h = await newRound(se, s); return {heading: h, row: await add(se, j.n.rv1)}; };
        await sect('d1 typed', async () => { fact('d1 landed', await decline(S.d1, 'No time this month.')); fact('d1 refused in between', (await wizard(a, S.d1, 'd1-refused')).refused); fact('d1 again', await again(S.d1)); fact('d1 wizard', short(await wizard(a, S.d1, 'd1-round2'))); fact('d1 window', await round(a, 1, 'd1-window')); });
        await sect('d2 emptied', async () => { await decline(S.d2, ''); fact('d2 again', await again(S.d2)); fact('d2 box', (await wizard(a, S.d2, 'd2-round2')).box); fact('d2 window', await round(a, 1, 'd2-window')); });
        await sect('d3 twice in a day', async () => {
            await decline(S.d3, 'First reason: no time.'); fact('d3 again', await again(S.d3)); await decline(S.d3, 'Second reason: not my field.'); fact('d3 again 2', await again(S.d3));
            fact('d3 wizard', short(await wizard(a, S.d3, 'd3-round3'))); fact('d3 window 1', await round(a, 1, 'd3-window1')); fact('d3 window 2', await round(a, 2, 'd3-window2'));
        });
        await sect('d5 later round declined', async () => {
            fact('d5 box before', (await wizard(a, S.d5, 'd5-before')).box); await decline(S.d5, 'Not again.'); fact('d5 after', await wizard(a, S.d5, 'd5-after')); fact('d5 views', (await views(a, ['d5'], 'd5')).d5);
        });
    };

    parts.logged = async () => {
        const j = await journal(app, 'g', ['mgr', 'se', 'au', 'rv1', 'rv2'], base); const S = {};
        for (const k of ['g1', 'g2']) S[k] = await mk(j, k, [[['rv1', 'invited']]]);
        const a = await actor(app, j.u.rv1, j.J);
        for (const [k, who] of [['g1', 'se'], ['g2', 'mgr']]) await sect(`${k} logged by ${who}`, async () => {
            const e = await actor(app, j.u[who], j.J); const page = e.page; const seen = [];
            page.on('response', async (r) => { if (/confirmReview/.test(r.url())) seen.push({status: r.status(), method: r.request().method(), body: flat(await r.text().catch(() => ''), 200)}); });
            await openRound(e, S[k]); await P.clickRowAction(page, rowOf(e, j.n.rv1), 'Log Response');
            const f = page.getByRole('dialog').filter({hasText: 'Log Response for'}).last(); const no = f.getByRole('radio', {name: 'Reviewer has declined the invitation to review'}); await no.waitFor({timeout: 30000}); await idle(page); await sleep(800);
            await no.check(); const btn = f.getByRole('button', {name: 'Log Response', exact: true}); await btn.click(); await sleep(3000); await idle(page); await snap(page, `${k}-pressed`);
            fact(`${k} pressed`, {answers: seen, checked: await no.isChecked().catch(() => null), open: await btn.isVisible().catch(() => false), text: flat(await f.innerText().catch(() => ''), 500)});
            await openRound(e, S[k]); fact(`${k} row`, await rowText(e, j.n.rv1)); await snap(page, `${k}-row`);
            if (/Declined/.test(await rowText(e, j.n.rv1))) { fact(`${k} round`, [await newRound(e, S[k]), await add(e, j.n.rv1)]); fact(`${k} box`, (await wizard(a, S[k], `${k}-round2`)).box); fact(`${k} window`, await round(a, 1, `${k}-window`)); }
            await closeActor(e);
        });
    };

    parts.later = async () => {
        const j = await journal(app, 'l', ['mgr', 'se', 'au', 'rv1', 'rv2'], base); const S = {};
        S.a1 = await mk(j, 'a1', [[['rv1', 'invited']]]); S.a2 = await mk(j, 'a2', [{files: [{file: 'article.pdf'}], reviewers: [['rv1', 'completed']]}, [['rv2', 'invited']]]);
        S.a3 = await mk(j, 'a3', [[['rv1', 'invited']]]); S.a4 = await mk(j, 'a4', [[['rv1', 'accepted']], [['rv1', 'invited']]]);
        S.a5 = await mk(j, 'a5', [[['rv1', 'accepted'], ['rv2', 'accepted']]]); S.a6 = await mk(j, 'a6', [[['rv1', 'invited'], ['rv2', 'accepted']]]);
        S.a7 = await mk(j, 'a7', [[['rv1', 'completed']], [['rv1', 'accepted']]]); S.a8 = await mk(j, 'a8', [[['rv1', 'accepted']]]);
        const a = await actor(app, j.u.rv1, j.J); const se = await actor(app, j.u.se, j.J);
        await sect('a1 opened without them', async () => {
            fact('a1 before', short(await wizard(a, S.a1, 'a1-before'))); fact('a1 heading', await newRound(se, S.a1)); fact('a1 after', await wizard(a, S.a1, 'a1-after-no-reviewer')); await se.page.reload(); await idle(se.page); fact('a1 row', await add(se, j.n.rv2));
            fact('a1 with another reviewer', short(await wizard(a, S.a1, 'a1-after'))); fact('a1 window unanswered', await round(a, 1, 'a1-window-unanswered'));
            fact('a1 review', await review(a, S.a1, {ae: 'Late for round one.', eo: 'Late, private.', label: 'a1-submitted'})); fact('a1 reloaded', short(await wizard(a, S.a1, 'a1-reloaded', {reload: true}))); fact('a1 window', await round(a, 1, 'a1-window'));
            const o = await actor(app, j.u.rv2, j.J); fact('a1 the other reviewer', short(await wizard(o, S.a1, 'a1-other'))); await closeActor(o);
        });
        await sect('a2 submitted, later round without them', async () => { fact('a2 wizard', short(await wizard(a, S.a2, 'a2-wizard'))); fact('a2 window', await round(a, 1, 'a2-window')); });
        await sect('a3 never answered, asked again', async () => {
            fact('a3 heading', await newRound(se, S.a3)); const m = await P.openAddReviewerModal(se.page); await P.searchReviewerList(se.page, m, j.n.rv1); await idle(se.page); await snap(se.page, 'a3-add-list'); fact('a3 list', flat(await m.locator('.listPanel--selectReviewer').innerText(), 500)); await se.page.reload(); await idle(se.page);
            fact('a3 row', await add(se, j.n.rv1)); fact('a3 wizard', short(await wizard(a, S.a3, 'a3-round2'))); fact('a3 window', await round(a, 1, 'a3-window'));
        });
        await sect('a4 never finished', async () => { fact('a4 wizard', short(await wizard(a, S.a4, 'a4-round2'))); fact('a4 window', await round(a, 1, 'a4-window')); });
        await sect('a5 cancelled in round 1', async () => { await openRound(se, S.a5); await cancelReviewer(se, j.n.rv1); fact('a5 refused', (await wizard(a, S.a5, 'a5-cancelled')).refused); fact('a5 heading', await newRound(se, S.a5)); fact('a5 row', await add(se, j.n.rv1)); fact('a5 wizard', short(await wizard(a, S.a5, 'a5-round2'))); if ((await box(a.page))) fact('a5 window', await round(a, 1, 'a5-window')); });
        await sect('a6 unassigned in round 1', async () => {
            await openRound(se, S.a6); await P.clickRowAction(se.page, rowOf(se, j.n.rv1), 'Unassign Reviewer'); const m = P.legacyModal(se.page, 'unassignReviewerForm'); await m.locator('.tox-tinymce').waitFor({timeout: 30000}); await L.waitForLegacyFormSettled(se.page, m); await sleep(800);
            await m.locator('form#unassignReviewerForm').getByRole('button', {name: 'Unassign Reviewer', exact: true}).click(); await m.locator('form#unassignReviewerForm').waitFor({state: 'hidden', timeout: 30000}); await idle(se.page);
            fact('a6 heading', await newRound(se, S.a6)); fact('a6 row', await add(se, j.n.rv1)); fact('a6 wizard', short(await wizard(a, S.a6, 'a6-round2')));
        });
        await sect('a7 later round cancelled', async () => { fact('a7 before', (await wizard(a, S.a7, 'a7-before')).box); await openRound(se, S.a7, 'Review Round 2'); await cancelReviewer(se, j.n.rv1); fact('a7 after', await wizard(a, S.a7, 'a7-after')); });
        await sect('a8 moved on from a later round', async () => { fact('a8 heading', await newRound(se, S.a8)); fact('a8 copyediting', await decide(se, 'Accept Submission')); fact('a8 wizard', short(await wizard(a, S.a8, 'a8-wizard'))); });
        fact('views', await views(a, ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'], 'later'));
    };

    parts.moved = async () => {
        const j = await journal(app, 'm', ['mgr', 'se', 'au', 'rv1', 'rv2'], base); const S = {};
        S.m1 = await mk(j, 'm1', [[['rv1', 'accepted']]], stageTo('accept')); S.m2 = await mk(j, 'm2', [[['rv1', 'invited']]], stageTo('accept', 'sendToProduction'));
        S.m3 = await mk(j, 'm3', [[['rv1', 'invited'], ['rv2', 'completed']]]); S.m4 = await mk(j, 'm4', [[['rv1', 'completed']]], stageTo('accept'));
        S.m5 = await mk(j, 'm5', [[['rv1', 'accepted']]], PUBLISHED); S.m6 = await mk(j, 'm6', [[['rv1', 'completed']]], PUBLISHED); S.m7 = await mk(j, 'm7', [[['rv1', 'invited']]], stageTo('accept'));
        const a = await actor(app, j.u.rv1, j.J); const se = await actor(app, j.u.se, j.J); const keys = Object.keys(S);
        await sect('m3 draft saved', async () => { await toStep3(a, S.m3.id); await typeBox(a, 'both', 'Draft kept for later.'); fact('m3 saved', (await L.save(a, 'm3-saved')).notices); fact('m3 accept', [await open(se, S.m3), await decide(se, 'Accept Submission')]); });
        fact('views before', await views(a, keys, 'before'));
        const since = new Date();
        for (const [k, ae] of [['m1', 'Late, from step 1.'], ['m2', 'Late, unanswered.'], ['m5', 'Late, after the publication.']]) await sect(`${k} late review`, async () => { fact(`${k} wizard`, await wizard(a, S[k], `${k}-wizard`)); fact(`${k} review`, await review(a, S[k], {ae, rec: 'Accept Submission', label: `${k}-submitted`})); });
        await sect('m3 late review', async () => { const w = await wizard(a, S.m3, 'm3-wizard'); await L.editorsReady(a.page); fact('m3 wizard', {...short(w), boxes: await boxes(a)}); await pick(a, 'Accept Submission'); const r = await submit(a, 'm3-submitted'); fact('m3 review', {tabs: r.tabs, errors: r.errors, main: r.main.slice(0, 120)}); });
        await sect('m7 late decline', async () => { fact('m7 wizard', short(await wizard(a, S.m7, 'm7-wizard'))); await a.W.decline({replace: 'Too late.'}); await idle(a.page).catch(() => {}); fact('m7 after', (await wizard(a, S.m7, 'm7-after')).refused); });
        fact('views after', await views(a, keys, 'after'));
        await sect('m4 View', async () => fact('m4 View', await pressRow(a, 'completed', 'm4', 'm4-view')));
        await sect('m6 View', async () => fact('m6 View', await pressRow(a, 'published', 'm6', 'm6-view')));
        await sect('editor mail', async () => { await sleep(1500); for (const k of ['m1', 'm3', 'm5', 'm2']) fact(`${k} editor mail`, brief(await mailTo(app, `${j.u.se}@mail.test`, {contains: S[k].tag, since}))); });
        for (const k of ['m1', 'm3']) await sect(`${k} editor`, async () => { fact(`${k} editor lands on`, await open(se, S[k])); await snap(se.page, `${k}-editor`); await openRound(se, S[k]); const link = se.page.getByRole('link', {name: 'Review Round 1', exact: true}); if (!(await link.isVisible().catch(() => false))) await se.page.getByRole('link', {name: isOMP ? 'External Review' : 'Review', exact: true}).first().click(); await link.click().catch(() => {}); await idle(se.page); await sleep(600); await snap(se.page, `${k}-editor-round`); fact(`${k} editor row`, await rowText(se, j.n.rv1)); });
        await sect('editor tasks', async () => fact('editor tasks', (await L.tasks(se, 'editor-tasks')).slice(0, 12)));
    };

    parts.filesblock = async () => {
        const j = await journal(app, 'f', ['mgr', 'se', 'au', 'rv1', 'rv2'], base);
        const s = await mk(j, 'f1', [{files: [{file: 'article.pdf'}], reviewers: [['rv1', 'completed']]}, [['rv2', 'invited']]]);
        const a = await actor(app, j.u.rv1, j.J); await wizard(a, s, 'fleet-wizard'); fact('window on the fleet', await round(a, 1, 'fleet-window')); await closeActor(a);
    };

    if (isOMP) parts.stages = async () => {
        const j = await journal(app, 's', ['mgr', 'se', 'au', 'rv1', 'irv', 'bt'], base); const S = {};
        const int = (reviewers, x = {}) => ({stage: 'internal', reviewers, ...x}); const ext = (reviewers) => ({stage: 'external', reviewers});
        const both = {decisions: ['sendInternalReview', 'sendExternalReview']};
        S.p1 = await mk(j, 'p1', [int([['irv', 'invited']])], {decisions: ['sendInternalReview']}); S.p2 = await mk(j, 'p2', [int([['irv', 'completed'], ['bt', 'completed', {comments: 'Internal text.'}]]), ext([['rv1', 'invited'], ['bt', 'invited']])], both);
        S.p3 = await mk(j, 'p3', [int([['bt', 'invited']])], {decisions: ['sendInternalReview']}); S.p4 = await mk(j, 'p4', [int([['bt', 'completed'], ['irv', 'completed']]), int([['bt', 'accepted'], ['irv', 'invited']])], {decisions: ['sendInternalReview']});
        S.p5 = await mk(j, 'p5', [int([['irv', 'accepted']])], {decisions: ['sendInternalReview']}); S.p6 = await mk(j, 'p6', [int([['irv', 'completed']])], {decisions: ['sendInternalReview']});
        sql(app, `update review_assignments set date_due=date_due+interval '9 days', date_response_due=date_response_due+interval '9 days' where submission_id=${S.p2.id} and stage_id=2`);
        fact('rounds', Object.fromEntries(Object.entries(S).map(([k, s]) => [k, sql(app, `select stage_id, round, review_id from review_assignments where submission_id=${s.id} order by review_id`).split('\n')])));
        const i = await actor(app, j.u.irv, j.J); const b = await actor(app, j.u.bt, j.J); const x = await actor(app, j.u.rv1, j.J); const se = await actor(app, j.u.se, j.J);
        const guide = async (a, s, label) => {
            await a.W.goto(s.id); const one = await a.page.locator('[role=tab][aria-selected=true]').innerText(); if (/^\s*1\./.test(one)) await a.W.accept(); await a.W.selectStep(2); await idle(a.page); await snap(a.page, `${label}-step2`);
            const o = {step2: flat(await a.page.locator('[role=tabpanel]:visible').first().innerText(), 200)}; await a.W.continueToStep3(); await idle(a.page); await snap(a.page, `${label}-step3`); o.recommendation = /recommendation/i.test(await a.page.locator('#reviewStep3Form').innerText()); o.lists = await a.page.locator('#reviewStep3Form select').count();
            const d = await a.W.openGuidelines(); o.dialog = flat(await d.innerText(), 200); await snap(a.page, `${label}-dialog`); await d.getByRole('button', {name: 'OK', exact: true}).click(); await L.pastLegacyModalCleanup(a.page); return o;
        };
        await sect('p1 on Internal Review', async () => { fact('p1 before', short(await wizard(i, S.p1, 'p1-before'))); fact('p1 guidelines', await guide(i, S.p1, 'p1-internal')); await L.editorsReady(i.page); await typeBox(i, 'both', 'Internal draft.'); fact('p1 saved', (await L.save(i, 'p1-saved')).notices); });
        await sect('p3 draft', async () => { await toStep3(b, S.p3.id); await typeBox(b, 'both', 'Internal draft of the double.'); fact('p3 saved', (await L.save(b, 'p3-saved')).notices); });
        fact('views before', {irv: await views(i, ['p1', 'p5', 'p6']), bt: await views(b, ['p3'])});
        for (const k of ['p1', 'p3', 'p4', 'p5', 'p6']) await sect(`${k} sent on`, async () => fact(`${k} sent on`, [await open(se, S[k]), await decide(se, 'Send to External Review')]));
        await sect('p1 no external reviewer yet', async () => fact('p1 after', {...short(await wizard(i, S.p1, 'p1-after')), boxes: await boxes(i)}));
        for (const k of ['p3', 'p4']) await sect(`${k} asked again`, async () => { await open(se, S[k]); fact(`${k} row`, await add(se, j.n.bt)); });
        fact('views sent on', {irv: await views(i, ['p1', 'p2', 'p4', 'p5', 'p6'], 'sent-irv'), bt: await views(b, ['p2', 'p3', 'p4'], 'sent-bt')});
        await sect('p1 submitted late', async () => {
            fact('p1 window', await round(i, 1, 'p1-window').catch(async () => { await wizard(i, S.p1); return round(i, 1, 'p1-window'); })); await wizard(i, S.p1); await L.editorsReady(i.page); const since = new Date(); const r = await submit(i, 'p1-submitted');
            fact('p1 submitted', {tabs: r.tabs, errors: r.errors, main: r.main.slice(0, 120), box: await box(i.page)}); fact('p1 reloaded', short(await wizard(i, S.p1, 'p1-reloaded', {reload: true}))); fact('p1 window submitted', await round(i, 1, 'p1-window-submitted')); await sleep(1500); fact('p1 mail', brief(await mailTo(app, `${j.u.se}@mail.test`, {contains: S.p1.tag, since})));
        });
        await sect('p5 accepted, never opened', async () => fact('p5 wizard', short(await wizard(i, S.p5, 'p5-wizard')))); await sect('p6 submitted', async () => { fact('p6 wizard', short(await wizard(i, S.p6, 'p6-wizard'))); fact('p6 View', await pressRow(i, 'completed', 'p6', 'p6-view')); });
        await sect('p2 both, internal submitted', async () => { fact('p2 wizard', await wizard(b, S.p2, 'p2-wizard')); fact('p2 the internal reviewer', await wizard(i, S.p2, 'p2-internal')); fact('p2 row pressed', await pressRow(b, 'action', 'p2', 'p2-pressed')); fact('p2 guidelines', await guide(b, S.p2, 'p2-both')); fact('p2 step 3', await boxes(b)); });
        await sect('p2 external', async () => { fact('p2 external wizard', short(await wizard(x, S.p2, 'p2-external'))); fact('p2 external guidelines', await guide(x, S.p2, 'p2-ext')); });
        await sect('p3 both, internal draft', async () => { fact('p3 wizard', short(await wizard(b, S.p3, 'p3-wizard'))); await toStep3(b, S.p3.id); fact('p3 step 3', {boxes: await boxes(b), box: await box(b.page)}); await snap(b.page, 'p3-step3'); });
        await sect('p4 two internal rounds', async () => { fact('p4 both', short(await wizard(b, S.p4, 'p4-both'))); const w = await wizard(i, S.p4, 'p4-internal'); fact('p4 internal', short(w)); for (const n of [1, 2]) if (w.box && w.box.buttons.includes(`Read Round ${n} Review`)) fact(`p4 internal window ${n}`, await round(i, n, `p4-window${n}`)); });
        fact('views at the end', {irv: await views(i, ['p1', 'p2', 'p4', 'p5', 'p6'], 'end-irv'), bt: await views(b, ['p2', 'p3', 'p4'], 'end-bt')});
    };

    if (isOMP) parts.lists = async () => {
        const j = await journal(app, 't', ['mgr', 'se', 'au', 'rv1', 'irv', 'bt'], base);
        const T = (title, stage, k) => ({title, stage, creator: j.u.se, participants: [j.u.se, j.u[k]]});
        const t1 = await mk(j, 't1', [{stage: 'internal', reviewers: [['irv', 'accepted'], ['bt', 'accepted']]}, {stage: 'external', reviewers: [['rv1', 'accepted'], ['bt', 'accepted']]}], {decisions: ['sendInternalReview', 'sendExternalReview'],
            tasks: [T('Internal for Ines', 'internalReview', 'irv'), T('Internal for Beda', 'internalReview', 'bt'), T('External for Rhea', 'review', 'rv1'), T('External for Beda', 'review', 'bt')]});
        const t2 = await mk(j, 't2', [{stage: 'internal', reviewers: [['irv', 'accepted']]}], {decisions: ['sendInternalReview'], tasks: [T('Internal only', 'internalReview', 'irv')]});
        const list = async (page) => { await D.grid(page).waitFor({timeout: 30000}); await idle(page); await sleep(500); const g = await page.locator('[id^="component-grid-queries-queriesgrid"]:visible').first().evaluate((e) => ({heading: (e.querySelector('h4') || e).innerText.trim(), rows: [...e.querySelectorAll('tbody:not(.empty) tr.gridRow')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()), empty: !!(e.querySelector('tbody.empty') && e.querySelector('tbody.empty').getClientRects().length), add: /Add discussion/.test(e.innerText)})); return g; };
        for (const [k, s] of [['irv', t2], ['irv', t1], ['rv1', t1], ['bt', t1]]) await sect(`${k} on ${s.key}`, async () => {
            const a = await actor(app, j.u[k], j.J); const id = `${s.key}-${k}`; await toStep3(a, s.id); const o = {step3: await list(a.page)}; await snap(a.page, `${id}-step3`);
            if (k !== 'bt') {
                const f = await D.openAdd(a.page); o.offered = await D.boxes(a.page, f); await f.locator('input[name="subject"]').fill(`Asked at step 3 by ${k}`); await D.typeMessage(a.page, f, 'A question.'); await D.tick(a.page, j.n.se); await snap(a.page, `${id}-add`);
                o.save = await D.pressOk(a.page, f); await snap(a.page, `${id}-add-after`);
                if (o.save.formStillOpen) { o.refusal = (await D.readForm(a.page).catch(() => ({}))).notice; o.text = flat(await D.queryForm(a.page).innerText(), 500); }
                await a.page.goto(a.W.url(s.id, 3)); await a.W.expectStep(3); await idle(a.page); await L.editorsReady(a.page); o.step3After = await list(a.page);
            }
            await pick(a, 'Accept Submission'); const r = await submit(a, `${id}-submitted`); o.tabs = r.tabs;
            await a.page.goto(a.W.url(s.id)); await a.W.expectStep(4); await idle(a.page); await snap(a.page, `${id}-step4`); o.step4 = await list(a.page).catch((e) => flat(e.message, 200)); fact(`${id}`, o); await closeActor(a);
        });
        await sect('the editor’s two panels', async () => { const se = await actor(app, j.u.se, j.J); for (const [s, r] of [[t1, 0], [t1, 1], [t2, 0]]) { const round_ = s.rounds[r]; await D.openStage(se.page, app, j.J, s.id, `workflow_${round_.stageId}_${round_.id}`); await snap(se.page, `editor-${s.key}-${round_.stageId}`); fact(`editor ${s.key} stage ${round_.stageId}`, {heading: await heading(se), ...(await D.readGrid(se.page))}); } });
    };

    if (app.name === 'ops') parts.control = async () => {
        for (const u of ['manager.maya', 'sectioneditor.ana', 'author.alex', 'reader.rosa']) await sect(u, async () => {
            const a = await actor(app, u, 'publicknowledge');
            for (const [n, p] of [['wizard', '/reviewer/submission/1'], ['list', '/dashboard/reviewAssignments']]) { const o = await L.openPage(a, `/index.php/publicknowledge${p}`, `${u}-${n}`); fact(`${u} ${n}`, {status: o.status, title: o.title, h1: o.h1, text: o.text.slice(0, 160)}); }
            fact(`${u} side menu`, await a.page.goto(app.url('/index.php/publicknowledge/dashboard')).then(() => idle(a.page)).then(() => a.page.getByText('My Assignments as Reviewer').count()));
            await closeActor(a);
        });
    };

    const want = (process.env.PART || ALL.join(',')).split(',');
    for (const p of ALL) if (want.includes(p)) { if (app.name === 'ops' ? p !== 'control' : !parts[p]) console.log(`(${p}: not on ${app.name})`); else await part(p, parts[p]); }
    if (process.env.PROBE_RUN === 's1' && want.includes('rounds')) {
        note('K5: a new round on this version is the editor’s "Create New Review Round" (External Review and a journal); "Read Round N Review" is a button in the box above the tabs, its window a side window whose only button is "Close".');
    }
});
