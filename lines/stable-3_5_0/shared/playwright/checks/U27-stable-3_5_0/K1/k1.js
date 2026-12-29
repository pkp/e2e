// U27 "Reviewer assignment & management" on stable-3_5_0: claim check chunk K1 (the Reviewers panel, its rows,
// statuses and menus by role; History; Log Response). Spec: lines/stable-3_5_0/docs/specs/
// U27-reviewer-assignment-and-management.md: Purpose, Actors, Rules 1 to 4, 20, 21, the "Log Response" window and
// side effect, register A2, A7, A47, A64 (its Log Response half), OMP1, retired A3, A6, A10, A34, A35, notes v1, v7,
// v8, v23.
//
// Run (the 3.5 fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U27-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U27-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 PART=states \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U27-stable-3_5_0/K1/k1.js
//
// PROBE_RUN names the run (s1, then s2). PART picks the parts (default all, in this order). Every run seeds its own
// scratch contexts (tag prefix u27vk1), named in outFile('k1-state.json'); every part but `badge` and `ops` uses
// the context `states` seeded, so run `states` first under one PROBE_RUN (RESEED=1 seeds afresh). `publicknowledge`
// and the roster are not touched. No assertions: the script records, the reader judges: k1-facts-<run>-<app>.json
// (one key per leg, a step that stopped reads "FAILED …"), k1-<leg>-<run>-<app>.json (screen() plus the panel).
//
//   states   (OJS OMP) Rules 1 to 3: one reviewer per state, dates set in "Edit", read as every permission level with
//            every row's menu; the Journal Manager's again after a reload; the "Assign" window's roles; {OMP} the same on
//            Internal Review
//   others   (OJS OMP) Actors: the Author, two author-editors, two editors who review the submission, a Copyeditor, an
//            unassigned Section Editor and (A3) a site administrator with no role in the journal, on the same submission
//   inside   (OJS OMP) the same four opened further: every row entry, button and "Add Reviewer" pressed by the two
//            author-editors and the two reviewing editors, and the Editor reviewing a submission they are not assigned to
//   rounds   (OJS OMP) Rule 1: one reviewer on two rounds
//   log      (OJS OMP) Rule 20, A64, v1: "Log Response" by every level, both answers; the ways out; the emails beside
//            those of a reviewer's own click; {OMP} once on Internal Review
//   walk     (OJS OMP) Rules 2, 4, 21, A2, A47, v23: rows, the round's status box and "History" along whole lives of
//            requests (waits for the clock's minute to change); "History" in French (A34)
//   dca      (OJS OMP) Rules 2, 3: a declined request cancelled (`states` does it), then re-sent
//   late     (OJS OMP) A2, A47: a round of one re-sent, late request beside a round of one late first request
//   carry    (OJS OMP) "Log Response": the answer logged for one row, then the window of the next row, pressed untouched
//   reach    (OJS OMP) Actors: a Section Editor who reviews the submission, before and after "Assign"; Rule 1: the rows' order
//   badge    (OJS OMP) Rule 2: the "Competing Interests" badge, the policy emptied; the ORCID entry with ORCID on
//   press    (OJS OMP) Actors "Manage an assignment": every row action opened as a Section Editor, Guest Editor and
//            Funding Coordinator, the changing ones carried through by the Funding Coordinator; a review read, rated and
//            confirmed by both
//   pool     (OJS OMP) Purpose, OMP1: the "Add Reviewer" window; {OMP} the searched and the opening list on both stages
//   ops      (OPS) control: no Reviewers panel on a preprint server
//
// Helpers: the version's ReviewStagePages.js and ReviewerPages.js.
'use strict';
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, idle, tag, outFile, note, loc, sql, serverLog} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const PARTS = (process.env.PART || 'states,others,inside,rounds,log,walk,dca,late,carry,reach,badge,press,pool,ops').split(',');
const on = (p) => PARTS.includes(p);
const T0 = Date.now();
const log = (...a) => console.log(`[k1 ${RUN} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 2000) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const REPO = path.resolve(__dirname, '../../../../..');
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const nextMinute = async () => { await sleep(60_000 - (Date.now() % 60_000) + 1500); };

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const statePath = outFile('k1-state.json');
    const S = fs.existsSync(statePath) && process.env.RESEED !== '1' ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : {};
    const save = () => fs.writeFileSync(statePath, JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('k1-facts', {[k]: v}, {merge: true}); log(`[${app.name} ${k}]`, JSON.stringify(v).slice(0, 900)); };
    const short = (x) => (x || '').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '').replace(/^\/index\.php\/[^/]+\//, '');
    const P = require(path.join(REPO, 'apps/ojs/playwright/pages/ReviewStagePages.js')) /* its window helpers name no app */;
    const {ReviewWizardPage} = require(path.join(REPO, 'shared/playwright/pages/ReviewerPages.js'));
    const {ReviewerGuidanceForm} = require(path.join(REPO, 'shared/playwright/pages/ReviewSettingsPages.js'));
    const {waitForLegacyFormSettled} = require(path.join(REPO, 'shared/playwright/support/legacy.js'));

    const dialogs = [], traffic = [], errors = [], bodies = {};
    let answer = 'accept';
    const {page, close} = await launch(app);
    page.setDefaultTimeout(20_000);
    page.on('dialog', (d) => { dialogs.push({at: Date.now(), type: d.type(), message: flat(d.message(), 300), answer}); (answer === 'accept' || d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}); });
    page.context().on('response', (r) => {
        const x = r.url();
        if (r.status() >= 400 || /\/api\/v1\/|\$\$\$call\$\$\$/.test(x)) traffic.push({at: Date.now(), m: r.request().method(), s: r.status(), u: short(x).slice(0, 200)});
        if (/\/api\/v1\/submissions\/\d+(\?|$)/.test(x) && r.status() === 200) r.json().then((j) => { bodies[j.id] = j; }).catch(() => {});
    });
    page.on('pageerror', (e) => errors.push({at: Date.now(), msg: flat(e.message, 300)}));
    page.on('console', (m) => { if (m.type() === 'error') errors.push({at: Date.now(), console: true, msg: flat(m.text(), 300)}); });
    const net = (t0, re = /reviews\/|\$\$\$call\$\$\$|submissions\/\d+/) => traffic.filter((x) => x.at >= t0 && (x.s >= 400 || re.test(x.u))).map((x) => `${x.m} ${x.s} ${x.u}`);
    const fails = (t0) => ({server: traffic.filter((x) => x.at >= t0 && x.s >= 500).map((x) => `${x.m} ${x.s} ${x.u}`), refused: traffic.filter((x) => x.at >= t0 && x.s >= 400 && x.s < 500).map((x) => `${x.m} ${x.s} ${x.u}`), script: errors.filter((e) => e.at >= t0).map((e) => e.msg), dialogs: dialogs.filter((d) => d.at >= t0)});

    // ------------------------------------------------------------------ reading
    /** Every Reviewers panel on the page: headers, rows (name, status lines, badge, type, buttons), the round's status box. */
    const readPanel = () => page.evaluate(() => {
        const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
        const vis = (e) => e.getClientRects().length > 0;
        const boxes = [...document.querySelectorAll('div.border h3, div.border h2')].filter((h) => /Status$/.test(t(h) || '')).map((h) => t(h.closest('div.border')));
        const panels = [...document.querySelectorAll('[data-cy="reviewer-manager"]')].map((m) => ({
            top: [...m.querySelectorAll('button')].filter((b) => !b.closest('table')).map(t),
            headers: [...m.querySelectorAll('thead th')].map((h) => ({text: (h.textContent || '').trim(), srOnly: !!h.querySelector('.sr-only')})),
            rows: [...m.querySelectorAll('tbody tr')].map((tr) => {
                const c = [...tr.children];
                const st = c[1] ? [...c[1].querySelectorAll('span')].filter((s) => !s.parentElement.closest('span')) : [];
                const title = c[1] && c[1].querySelector('span.text-base-bold');
                return {name: t(c[0]), status: st.map(t), red: !!(title && title.classList.contains('text-negative')), hover: title ? title.getAttribute('title') : null,
                    color: title ? getComputedStyle(title).color : null,
                    type: c[2] ? {text: t(c[2]), full: (c[2].textContent || '').replace(/\s+/g, ' ').trim(), icons: c[2].querySelectorAll('svg').length} : null,
                    actions: c[3] ? [...c[3].querySelectorAll('button')].map(t) : null,
                    more: c[4] ? [...c[4].querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || t(b)) : null, cells: c.length};
            }),
        }));
        const dlg = [...document.querySelectorAll('[role="dialog"]')].filter(vis);
        return {h: [...document.querySelectorAll('h1,h2,h3,h4')].filter(vis).map(t).filter(Boolean).slice(0, 40), panels, boxes,
            topDialog: dlg.length ? t(dlg[dlg.length - 1]).slice(0, 400) : null,
            denied: (document.body.innerText || '').includes('The current role does not have access to this operation.')};
    });
    async function snap(name, extra = {}, {png = false} = {}) {
        let s;
        try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 200)}; }
        const p = await readPanel().catch((e) => ({error: flat(e.message, 200)}));
        record(`k1-${name}`, {...s, panel: p, ...extra});
        if (png) await shot(page, `k1-${name}`).catch(() => {});
        return {...p, notices: s.notices, dialogText: s.text && s.text.dialog};
    }
    async function sect(name, fn) {
        log(`== ${name}`);
        const t0 = Date.now();
        try { await fn(); } catch (e) {
            fact(`${name}.FAILED`, flat(String(e.stack || e).split('\n').slice(0, 7).join(' | '), 1200));
            await snap(`zz-failed-${name}`, {}, {png: true}).catch(() => {});
        }
        fact(`${name}.fails`, fails(t0));
    }
    async function step(o, key, fn) {
        try { o[key] = await fn(); } catch (e) {
            o[key] = `FAILED ${flat(String(e.stack || e).split('\n').slice(0, 4).join(' | '), 500)}`; log('step failed', key, o[key]);
            await snap(`zz-step-${key.replace(/\W+/g, '-')}`, {}, {png: true}).catch(() => {});
        }
        return o[key];
    }
    let who = null;
    const as = async (user, ctx) => { if (who === `${user}@${ctx}`) return; await signIn(page, user, {contextPath: ctx}); await idle(page).catch(() => {}); who = `${user}@${ctx}`; };
    const cu = (ctx, p, l = 'en') => app.url(`/index.php/${ctx}/${l}/${p}`);
    async function openWf(ctx, sid, {author = false, view = 'active', key = null, l = 'en'} = {}) {
        const q = author ? `dashboard/mySubmissions?workflowSubmissionId=${sid}` : `dashboard/editorial?currentViewId=${view}&workflowSubmissionId=${sid}`;
        await page.goto(cu(ctx, q + (key ? `&workflowMenuKey=${key}` : ''), l));
        await page.locator('[role="dialog"] h1, [role="dialog"] h2').first().waitFor({timeout: 25_000}).catch(() => {});
        await idle(page).catch(() => {}); await sleep(900);
    }
    const mgr = () => page.locator('[data-cy="reviewer-manager"]').first();
    const row = (name) => mgr().locator('tbody tr').filter({hasText: name}).first();
    const rowOf = async (name) => { const p = await readPanel(); return ((p.panels[0] || {rows: []}).rows.find((r) => (r.name || '').includes(name))) || null; };
    const brief = (r) => (r ? {status: r.status, red: r.red, actions: r.actions, ...(r.hover ? {hover: r.hover} : {})} : null);
    async function menuOf(name) {
        const b = row(name).getByRole('button', {name: /More Actions/});
        await b.click();
        await page.getByRole('menuitem').first().waitFor({timeout: 10_000});
        await sleep(150);
        const items = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 60));
        await b.click({force: true}).catch(() => {});
        await page.getByRole('menu').waitFor({state: 'hidden', timeout: 5000}).catch(() => {});
        await sleep(150);
        return items;
    }
    const press = async (name, item) => {
        await row(name).getByRole('button', {name: /More Actions/}).click();
        await page.getByRole('menuitem', {name: item, exact: true}).click();
    };
    const pressBtn = (name, btn) => row(name).getByRole('button', {name: btn, exact: true}).click();
    const topDlg = () => page.locator('[role="dialog"]:visible').last();
    const topWin = () => topDlg().evaluate((d) => {
        const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const t = (e) => (e.getAttribute('aria-label') || e.innerText || e.value || '').replace(/\s+/g, ' ').trim();
        return {heading: [...d.querySelectorAll('h1,h2')].filter(vis).map(t).filter(Boolean),
            buttons: [...d.querySelectorAll('button, input[type=submit]')].filter(vis).map((b) => `${t(b)}${b.disabled ? ' [disabled]' : ''}`).filter(Boolean).slice(0, 40),
            links: [...d.querySelectorAll('a')].filter(vis).map(t).filter(Boolean).slice(0, 20),
            radios: [...d.querySelectorAll('input[type=radio],input[type=checkbox]')].filter(vis).map((i) => ({type: i.type, name: i.name, on: i.checked, label: (i.closest('label') || i.parentElement).innerText.replace(/\s+/g, ' ').trim().slice(0, 100)})).slice(0, 20),
            errors: [...d.querySelectorAll('.pkpFieldError, label.error, .pkpFormField__error')].filter(vis).map(t),
            text: (d.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 1600)};
    }).catch((e) => ({err: flat(e.message, 160)}));
    const winReady = async () => {
        await sleep(700); await idle(page).catch(() => {});
        await waitForLegacyFormSettled(page, topDlg()).catch(() => {});
        await page.waitForFunction(() => { const m = window.tinyMCE || window.tinymce; const f = [...document.querySelectorAll('[role="dialog"] form.pkp_form textarea')]; return f.every((ta) => { const e = m && m.get(ta.id); return !e || e.initialized; }); }, undefined, {timeout: 20_000}).catch(() => {});
        await sleep(500);
    };
    async function closeWin() {
        for (let i = 0; i < 2; i++) {
            const err = page.locator('[role="dialog"]:visible').filter({hasText: /^\s*Error/}).filter({has: page.getByRole('button', {name: 'OK', exact: true})});
            if (!(await err.count())) break;
            await err.last().getByRole('button', {name: 'OK', exact: true}).click().catch(() => {}); await sleep(700);
        }
        const d = topDlg();
        const b = d.getByRole('button', {name: 'Close', exact: true}).first();
        if (await b.count()) await b.click().catch(() => {});
        else await d.getByRole('button', {name: 'Cancel', exact: true}).first().click().catch(() => {});
        await sleep(1100); await idle(page).catch(() => {});
    }
    /** Submit the open legacy window (form id, submit name), optionally with "Do not send email" ticked. */
    async function submitLegacy(formId, name, {skip = false, before = null} = {}) {
        const f = page.locator(`form#${formId}`);
        await f.waitFor({timeout: 30_000}); await winReady();
        const w = await topWin();
        if (before) await before(page.getByRole('dialog').filter({has: f}));
        if (skip) await f.locator('input[name="skipEmail"]').check();
        const t0 = Date.now();
        await f.getByRole('button', {name, exact: true}).click();
        await f.waitFor({state: 'hidden', timeout: 25_000}).catch(() => {});
        await sleep(1000); await idle(page).catch(() => {}); await sleep(600);
        const s = await screen(page).catch(() => ({}));
        return {window: {heading: w.heading, text: flat(w.text, 500)}, closed: !(await f.isVisible().catch(() => false)), net: net(t0, /\$\$\$call/).slice(0, 5), notices: s.notices};
    }
    const editDates = async (name, resp, rev) => { await press(name, 'Edit'); return submitLegacy('editReviewForm', 'OK', {before: async (w) => { if (resp) await P.pickDate(page, w, 'responseDueDate', resp); if (rev) await P.pickDate(page, w, 'reviewDueDate', rev); }}); };
    const letter = async (name, item, formId, submit, o = {}) => { if (o.button) await pressBtn(name, item); else await press(name, item); return submitLegacy(formId, submit || item, o); };
    async function history(name, key = null) {
        await press(name, 'History');
        const h = page.locator('.pkp_review_history').last();
        await h.waitFor({timeout: 20_000}); await sleep(400);
        const o = await h.evaluate((e) => [...e.children].map((d) => ({line: d.innerText.replace(/\s+/g, ' ').trim(), bold: [...d.querySelectorAll('strong,b')].filter((s) => Number(getComputedStyle(s).fontWeight) >= 600).map((s) => s.innerText.trim()).join('|')})));
        const w = await topWin();
        if (key) await snap(`history-${key}`, {lines: o, window: w}, {png: true});
        await closeWin();
        return {title: w.heading, lines: o.map((x) => x.line), boldIsDate: o.every((x) => x.bold && x.line.startsWith(x.bold) && x.line !== x.bold)};
    }
    async function openReview(name, how) {
        if (how === 'button') await pressBtn(name, 'Read Review'); else await press(name, 'Review Details');
        const f = page.locator('form#readReviewForm');
        await f.getByRole('button', {name: 'Confirm', exact: true}).waitFor({timeout: 30_000}); await winReady();
        return f;
    }
    const cancelReview = async (f) => { await f.getByText('Cancel', {exact: true}).first().click(); await f.waitFor({state: 'hidden', timeout: 15_000}).catch(() => {}); await sleep(1200); await idle(page).catch(() => {}); };
    async function uploadInReview(f, file) {
        await f.locator('#readReviewAttachmentsGridContainer').getByRole('link', {name: 'Upload File', exact: true}).click();
        const wiz = page.getByRole('dialog').filter({has: page.locator('input[type="file"]')}).last();
        await wiz.locator('input[type="file"]').last().waitFor({state: 'attached', timeout: 30_000}); await sleep(800);
        const g = wiz.locator('select[id^="genreId"]'); if (await g.count()) await g.selectOption({index: 1});
        await wiz.locator('input[type="file"]').last().setInputFiles({name: file, mimeType: 'text/plain', buffer: Buffer.from(`Scratch ${file}`)});
        for (const b of ['Continue', 'Continue', 'Complete']) {
            const btn = topDlg().getByRole('button', {name: b, exact: true});
            await btn.waitFor({timeout: 20_000}); await page.waitForFunction((n) => [...document.querySelectorAll('[role="dialog"] button')].some((x) => x.innerText.trim() === n && !x.disabled && x.getClientRects().length), b, {timeout: 20_000}).catch(() => {});
            await sleep(500); await btn.click(); await sleep(1500); await idle(page).catch(() => {});
        }
        await f.getByText(file).first().waitFor({timeout: 20_000});
        await waitForLegacyFormSettled(page, topDlg()).catch(() => {}); await sleep(600);
    }
    async function confirmReview(f) {
        const t0 = Date.now();
        await f.getByRole('button', {name: 'Confirm', exact: true}).click();
        await sleep(1500);
        await f.waitFor({state: 'hidden', timeout: 10_000}).catch(() => {});
        await idle(page).catch(() => {}); await sleep(600);
        const s = await screen(page).catch(() => ({}));
        const open = await f.isVisible().catch(() => false);
        return {closed: !open, net: net(t0, /\$\$\$call/).slice(0, 4), notices: s.notices, dialogs: dialogs.filter((d) => d.at >= t0), ...(open ? {window: flat((await topWin()).text, 1200)} : {})};
    }
    async function revert(name) {
        await pressBtn(name, 'Revert Decision'); await sleep(700);
        const w = await topWin();
        await topDlg().getByRole('button', {name: 'OK', exact: true}).click();
        await sleep(1500); await idle(page).catch(() => {});
        return {dialog: flat(w.text, 300)};
    }
    // the reviewer's own wizard
    async function wizardAccept(ctx, user, sid, {interests = null} = {}) {
        await as(user, ctx);
        await page.goto(cu(ctx, `reviewer/submission/${sid}`)); await idle(page).catch(() => {});
        const w = new ReviewWizardPage(page, ctx);
        await w.expectStep(1);
        if (interests === 'none') await w.noCompetingInterestsRadio.check();
        else if (interests) { await w.hasCompetingInterestsRadio.check(); await w.typeInto(w.competingInterestsBody, interests); }
        await w.accept();
        return w;
    }
    async function wizardSubmit(w, comments) {
        if (!(await w.step3Form.count()) || !(await w.step3Form.isVisible())) await w.continueToStep3();
        await w.typeComments(comments);
        if (isOJS) await w.chooseRecommendation('Revisions Required');
        await w.submitReview(); await w.expectCompleted();
    }
    async function wizardDecline(ctx, user, sid) {
        await as(user, ctx);
        await page.goto(cu(ctx, `reviewer/submission/${sid}`)); await idle(page).catch(() => {});
        const w = new ReviewWizardPage(page, ctx);
        await w.expectStep(1); await w.decline();
    }
    const u = (t, k, roles, givenName, familyName, x = {}) => ({username: `${t}${k}`, givenName, familyName, email: `${t}${k}@mail.test`, roles, ...x});
    async function mkSub(C, k, spec) {
        try { const r = await app.api.createSubmission({tag: `${C.tag}${k}`.slice(0, 32), context: C.path, submitter: `${C.tag}au`, title: `Study ${k}`, ...spec}); C.ids[k] = r.submissionId; }
        catch (e) { C.ids[k] = null; fact(`seed.${k}.FAILED`, flat(e.message, 500)); }
        save();
    }
    const extRound = (reviewers, files) => ({...(isOMP ? {stage: 'external'} : {}), ...(files ? {files} : {}), reviewers});
    const ext = (reviewers) => ({decisions: [isOMP ? 'skipInternalReview' : 'sendExternalReview'], reviewRounds: [extRound(reviewers)]});
    const int = (reviewers) => ({decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers}]});

    // the reviewers of the state table: key → [given name, seed status]
    const ST = {inv: ['Invita', 'invited'], invt: ['Intoday', 'invited'], acc: ['Accepta', 'accepted'], acct: ['Actomorrow', 'accepted'], dec: ['Declina', 'declined'], res: ['Resenta', 'declined'], resl: ['Resentlate', 'declined'],
        sub: ['Submitta', 'completed'], vie: ['Viewa', 'completed'], con: ['Confirma', 'completed'], thk: ['Thanka', 'completed'], can: ['Cancela', 'accepted'], ovr: ['Overresp', 'invited'], ova: ['Overacc', 'accepted'],
        ovt: ['Overtoday', 'accepted'], ovb: ['Overboth', 'invited'], nrv: ['Norevinv', 'invited'], nra: ['Norevacc', 'accepted'], dca: ['Deccancel', 'declined']};
    const team = (t) => [['ed', 'editor'], ['se', 'sectionEditor'], ...(isOJS ? [['ge', 'guestEditor'], ['gr', 'guestEditor']] : []), ['sr', 'sectionEditor'], ['fc', 'funding'], ['fr', 'funding']].map(([k, role]) => ({username: `${t}${k}`, role}));
    const LEVELS = ['mg', 'admin', 'ed', 'se', ...(isOJS ? ['ge'] : []), 'fc'];
    const viewFor = (k) => (['mg', 'admin'].includes(k) ? 'active' : 'assigned-to-me');
    const name = (C, k) => (k === 'admin' ? 'admin' : `${C.tag}${k}`);

    async function seedG() {
        if (S.G) return S.G;
        const t = tag('u27vk1g');
        const orc = {orcid: 'https://orcid.org/0000-0002-1825-0097', orcidIsVerified: true}, orcNo = {orcid: 'https://orcid.org/0000-0001-5109-3700', orcidIsVerified: false};
        const RV = isOMP ? ['externalReviewer', 'internalReviewer'] : ['externalReviewer'];
        const L = Array.from({length: 14}, (_, i) => u(t, `l${i + 1}`, RV, `Logan${String.fromCharCode(65 + i)}`, 'Respond'));
        const W = Array.from({length: 7}, (_, i) => u(t, `w${i + 1}`, RV, `Walk${String.fromCharCode(65 + i)}`, 'Steps'));
        const Q = Array.from({length: 12}, (_, i) => u(t, `q${i + 1}`, RV, `Quin${String.fromCharCode(65 + i)}`, 'Press'));
        const res = await app.api.createContext({tag: t, context: {name: `K1 ${t}`, acronym: 'K1', contactName: 'K1 Contact', contactEmail: `${t}c@mail.test`, supportedLocales: ['en', 'fr_CA']},
            review: {numWeeksPerResponse: 2, numWeeksPerReview: 6},
            users: [u(t, 'mg', ['manager'], 'Mara', 'Manager'), u(t, 'ed', ['editor'], 'Edda', 'Editor'), u(t, 'se', ['sectionEditor'], 'Sela', 'Section'), u(t, 'sr', ['sectionEditor', 'externalReviewer'], 'Sera', 'Both'),
                ...(isOJS ? [u(t, 'ge', ['guestEditor'], 'Gus', 'Guest'), u(t, 'gr', ['guestEditor', 'externalReviewer'], 'Gail', 'Guestboth')] : []),
                u(t, 'fc', ['funding'], 'Fern', 'Funding'), u(t, 'fr', ['funding', 'externalReviewer'], 'Fritz', 'Fundboth'), u(t, 'ce', ['copyeditor'], 'Cora', 'Copy'), u(t, 'un', ['sectionEditor'], 'Una', 'Unassigned'),
                u(t, 'au', ['author'], 'Ada', 'Author'), u(t, 'ase', ['author', 'sectionEditor'], 'Asa', 'Authorsection'), u(t, 'aed', ['author', 'editor'], 'Aidan', 'Authoreditor'),
                u(t, 'rse', ['sectionEditor', 'externalReviewer'], 'Remy', 'Reviewsection'), u(t, 'red', ['editor', 'externalReviewer'], 'Reda', 'Revieweditor'),
                ...Object.entries(ST).map(([k, [g]]) => u(t, `s${k}`, RV, g, 'State', ['inv', 'sub', 'can', 'dec'].includes(k) ? orc : k === 'acc' ? orcNo : {})), ...L, ...W, ...Q,
                ...(isOMP ? [u(t, 'xi', ['internalReviewer'], 'Ilse', 'Innerpool'), u(t, 'xe', ['externalReviewer'], 'Elke', 'Outerpool')] : [])]});
        const C = {tag: t, path: res.path || t, id: res.contextId, ids: {}};
        S.G = C; save();
        const inv = (ks, status = 'invited') => ks.map((k) => ({username: `${t}${k}`, status}));
        const states = Object.entries(ST).map(([k, [, status]]) => ({username: `${t}s${k}`, status, ...(k === 'sub' && isOJS ? {recommendation: 'resubmitHere'} : {})}));
        // reviewer.julia (the roster's) holds no role here: the manager's "Login As" end where she may not be impersonated
        await mkSub(C, 'states', {participants: [...team(t), {username: `${t}ce`, role: 'copyeditor'}], ...ext([...states, {username: 'reviewer.julia', status: 'invited'}])});
        await mkSub(C, 'ase', {submitter: `${t}ase`, participants: [{username: `${t}ase`, role: 'sectionEditor'}, {username: `${t}se`, role: 'sectionEditor'}], ...ext([{username: `${t}q1`, status: 'accepted'}, {username: `${t}q2`, status: 'completed'}])});
        await mkSub(C, 'aed', {submitter: `${t}aed`, participants: [{username: `${t}aed`, role: 'editor'}, {username: `${t}se`, role: 'sectionEditor'}], ...ext([{username: `${t}q1`, status: 'accepted'}, {username: `${t}q2`, status: 'completed'}])});
        await mkSub(C, 'self', {participants: [{username: `${t}rse`, role: 'sectionEditor'}, {username: `${t}red`, role: 'editor'}, {username: `${t}se`, role: 'sectionEditor'}], ...ext([{username: `${t}rse`, status: 'accepted'}, {username: `${t}red`, status: 'accepted'}, {username: `${t}q3`, status: 'invited'}])});
        const two = ext([{username: `${t}q4`, status: 'completed'}, {username: `${t}q5`, status: 'invited'}]);
        two.reviewRounds.push(extRound([{username: `${t}q4`, status: 'invited'}]));
        await mkSub(C, 'rounds', {participants: team(t), ...two});
        await mkSub(C, 'log', {participants: team(t), ...ext(inv(Array.from({length: 14}, (_, i) => `l${i + 1}`)))});
        await mkSub(C, 'walk', {participants: team(t), ...ext([...inv(['w1', 'w2', 'w4', 'w5']), ...inv(['w3'], 'declined'), ...inv(['w6', 'w7'], 'accepted')])});
        await mkSub(C, 'status', {participants: team(t), ...ext([])});
        await mkSub(C, 'press', {participants: team(t), ...ext([...inv(['q1', 'q2', 'q9']), ...inv(['q3', 'q4', 'q10'], 'accepted'), ...inv(['q5', 'q6'], 'declined'), ...inv(['q7', 'q8', 'q11', 'q12'], 'completed')])});
        if (isOMP) {
            await mkSub(C, 'intstates', {participants: team(t), ...int(states.filter((x) => /s(inv|acc|dec|sub|can|res)$/.test(x.username)))});
            await mkSub(C, 'intlog', {participants: team(t), ...int(inv(['l1', 'l2', 'l3']))});
        }
        return C;
    }
    /** Bring the rows of the state table to their states through the panel's own windows. */
    async function makeStates(C, sid, keys) {
        const o = {}, N = (k) => ST[k][0], has = (k) => keys.includes(k);
        await as(name(C, 'mg'), C.path); await openWf(C.path, sid);
        const plan = [['invt', () => editDates(N('invt'), day(0), day(14))], ['acct', () => editDates(N('acct'), day(-3), day(1))], ['ovr', () => editDates(N('ovr'), day(-1), day(14))], ['ova', () => editDates(N('ova'), day(-3), day(-1))],
            ['ovt', () => editDates(N('ovt'), day(-3), day(0))], ['ovb', () => editDates(N('ovb'), day(0), day(0))],
            ['res', () => letter(N('res'), 'Resend Review Request', 'resendRequestReviewerForm', 'Resend Review Request')],
            ['resl', async () => { const a = await letter(N('resl'), 'Resend Review Request', 'resendRequestReviewerForm', 'Resend Review Request'); return {a, b: await editDates(N('resl'), day(-2), day(14))}; }],
            ['can', () => letter(N('can'), 'Cancel Reviewer', 'unassignReviewerForm')], ['dca', () => letter(N('dca'), 'Cancel Reviewer', 'unassignReviewerForm')],
            ['vie', async () => { const f = await openReview(N('vie'), 'button'); await cancelReview(f); return 'opened, "Cancel"'; }],
            ['con', async () => { const f = await openReview(N('con'), 'button'); return confirmReview(f); }],
            ['thk', async () => { const f = await openReview(N('thk'), 'button'); await confirmReview(f); return letter(N('thk'), 'Thank Reviewer', 'sendThankYouForm', 'Thank Reviewer', {button: true, skip: true}); }],
            ...['nrv', 'nra'].map((k) => [k, async () => { const f = await openReview(N(k), 'menu'); if (isOMP) await uploadInReview(f, `${k}.txt`); return confirmReview(f); }])];
        for (const [k, fn] of plan.filter(([x]) => has(x))) { await step(o, k, fn); o[`${k}.row`] = brief(await rowOf(N(k))); if (String(o[k]).startsWith('FAILED')) await openWf(C.path, sid); }
        return o;
    }
    async function readAll(C, sid, key, level, keys) {
        await as(name(C, level), C.path); await openWf(C.path, sid, {view: viewFor(level)});
        const p = await snap(key, {level}, {png: true});
        const pan = p.panels[0];
        if (!pan) return {noPanel: true, h: p.h, topDialog: p.topDialog, denied: p.denied};
        const o = {headers: pan.headers, top: pan.top, count: pan.rows.length, boxes: p.boxes, rows: {}};
        for (const k of keys) {
            const N = k === 'julia' ? 'Julia' : ST[k][0];
            const r = pan.rows.find((x) => x.name.includes(N));
            o.rows[k] = r ? {name: r.name, ...brief(r), type: r.type.full, menu: await menuOf(N).catch((e) => `err ${flat(e.message, 100)}`)} : 'NO ROW';
        }
        return o;
    }

    try {
        // ============================================================ states
        if (on('states') && !isOPS) await sect('states', async () => {
            const C = await seedG(), ALL = Object.keys(ST);
            fact('states.ids', C);
            if (!C.made) { fact('states.made', await makeStates(C, C.ids.states, ALL)); C.made = true; save(); }
            for (const l of LEVELS) { const o = {}; await step(o, 'read', () => readAll(C, C.ids.states, `states-${l}`, l, [...ALL, 'julia'])); fact(`states.${l}`, o.read); }
            const re = {};
            await as(name(C, 'mg'), C.path); await openWf(C.path, C.ids.states);
            await page.reload(); await idle(page).catch(() => {}); await sleep(1200);
            const p = await snap('states-mg-reload', {}, {png: true});
            for (const r of p.panels[0].rows) re[r.name] = r.status;
            fact('states.reload', {rows: re, boxes: p.boxes});
            await loc(page, 'the Reviewers panel', mgr());
            await loc(page, 'a reviewer row, "More Actions"', row('Invita').getByRole('button', {name: /More Actions/}));
            fact('states.db', sql(app, `select u.username, date_assigned, date_notified, date_confirmed, date_completed, date_acknowledged, date_reminded, date_response_due, date_due, declined, cancelled, request_resent, considered from review_assignments r join users u on u.user_id=r.reviewer_id where submission_id=${C.ids.states} order by 1`).split('\n'));
            // the "Assign" window's roles on this stage
            const roles = {};
            await step(roles, 'ext', async () => {
                await openWf(C.path, C.ids.states);
                await page.getByRole('button', {name: 'Assign', exact: true}).click(); await winReady();
                await snap('assign-window', {}, {png: true});
                const r = await topDlg().locator('select').evaluateAll((els) => els.map((s) => ({name: s.name, options: [...s.options].map((x) => x.text.trim())})));
                await closeWin(); return r;
            });
            if (isOMP) {
                const I = ['inv', 'acc', 'dec', 'sub', 'can', 'res'];
                if (!C.madeInt) { fact('int.made', await makeStates(C, C.ids.intstates, I)); C.madeInt = true; save(); }
                for (const l of ['mg', 'se', 'fc']) { const o = {}; await step(o, 'read', () => readAll(C, C.ids.intstates, `intstates-${l}`, l, I)); fact(`int.${l}`, o.read); }
                await step(roles, 'int', async () => {
                    await as(name(C, 'mg'), C.path); await openWf(C.path, C.ids.intstates);
                    await page.getByRole('button', {name: 'Assign', exact: true}).click(); await winReady();
                    const r = await topDlg().locator('select').evaluateAll((els) => els.map((s) => ({name: s.name, options: [...s.options].map((x) => x.text.trim())})));
                    await closeWin(); return r;
                });
            }
            fact('states.assignRoles', roles);
        });

        // ============================================================ others
        if (on('others') && !isOPS) await sect('others', async () => {
            const C = await seedG(), o = {};
            const NAMES = ['State', 'Quin', 'Press', 'Invita', 'Declina', 'Cancela'];
            const look = async (key, sid) => {
                const p = await snap(`others-${key}`, {}, {png: true});
                const all = await page.evaluate(() => document.body.innerText);
                const b = bodies[sid];
                return {panels: p.panels.length, rows: p.panels.flatMap((x) => x.rows.map((r) => `${r.name} | ${(r.status || []).join(' / ')}`)), headers: p.panels.map((x) => x.headers.map((h) => h.text)), h: p.h, denied: p.denied, topDialog: p.topDialog, boxes: p.boxes,
                    namesOnScreen: NAMES.filter((n) => all.includes(n)), url: short(page.url()),
                    traffic: b ? {assignments: (b.reviewAssignments || []).length, statuses: (b.reviewAssignments || []).map((a) => a.statusId), named: (b.reviewAssignments || []).filter((a) => a.reviewerFullName).length} : null};
            };
            const okErr = async () => { const e = page.getByRole('dialog').filter({hasText: /^\s*Error/}).getByRole('button', {name: 'OK', exact: true}); if (await e.count()) { await e.last().click().catch(() => {}); await sleep(800); } };
            const roundLink = () => page.getByRole('link', {name: 'Review Round 1', exact: true}).last();
            const walkOne = async (k, who2, sid, opts) => step(o, k, async () => {
                delete bodies[sid]; const t0 = Date.now();
                await as(who2, C.path); await openWf(C.path, sid, opts);
                const r = {landed: await look(k, sid)}; r.fails = fails(t0);
                await okErr();
                if (await roundLink().count() && await roundLink().isVisible().catch(() => false)) { await roundLink().click().catch(() => {}); await sleep(1200); await idle(page).catch(() => {}); r.round = await look(`${k}-round`, sid); await okErr(); }
                return r;
            });
            await walkOne('author', name(C, 'au'), C.ids.states, {author: true});
            await walkOne('authorEditorialAddress', name(C, 'au'), C.ids.states, {view: 'assigned-to-me'});
            await walkOne('authorSection', name(C, 'ase'), C.ids.ase, {view: 'assigned-to-me'});
            await walkOne('authorSectionMine', name(C, 'ase'), C.ids.ase, {author: true});
            await walkOne('authorEditor', name(C, 'aed'), C.ids.aed, {view: 'assigned-to-me'});
            await walkOne('authorEditorMine', name(C, 'aed'), C.ids.aed, {author: true});
            await walkOne('control-se-on-ase', name(C, 'se'), C.ids.ase, {view: 'assigned-to-me'});
            await walkOne('reviewerSection', name(C, 'rse'), C.ids.self, {view: 'assigned-to-me'});
            await walkOne('reviewerEditor', name(C, 'red'), C.ids.self, {view: 'assigned-to-me'});
            await walkOne('control-se-on-self', name(C, 'se'), C.ids.self, {view: 'assigned-to-me'});
            await walkOne('copyeditor', name(C, 'ce'), C.ids.states, {view: 'assigned-to-me'});
            await walkOne('unassignedSection', name(C, 'un'), C.ids.states, {view: 'assigned-to-me'});
            fact('others.reads', o);
            // A3: a site administrator with no role in the journal: an account of another context given the site group
            const a3 = {};
            await step(a3, 'walk', async () => {
                if (!S.O) { const t = tag('u27vk1o'); const r = await app.api.createContext({tag: t, context: {name: `K1 other ${t}`, contactName: 'O C', contactEmail: `${t}c@mail.test`}, users: [u(t, 'sa', ['reader'], 'Saul', 'Siteadmin')]}); S.O = {tag: t, path: r.path || t}; save(); }
                const uid = sql(app, `select user_id from users where username='${S.O.tag}sa'`).trim();
                const gid = sql(app, 'select user_group_id from user_groups where role_id=1').trim();
                sql(app, `insert into user_user_groups (user_group_id, user_id, date_start) values (${gid}, ${uid}, now() - interval '1 day')`);
                try {
                    const r = {};
                    who = null; await as(`${S.O.tag}sa`, S.O.path);
                    await page.goto(app.url('/index.php/index/en/admin')); await idle(page).catch(() => {});
                    r.adminPage = flat(await page.locator('body').innerText(), 300);
                    delete bodies[C.ids.states];
                    await openWf(C.path, C.ids.states); r.wf = await look('siteadmin', C.ids.states);
                    return r;
                } finally { sql(app, `delete from user_user_groups where user_group_id=${gid} and user_id=${uid}`); who = null; }
            });
            fact('others.siteAdmin', a3);
        });

        // ============================================================ inside
        if (on('inside') && !isOPS) await sect('inside', async () => {
            const C = await seedG(), t = C.tag;
            // the same two editors, reviewing a submission they are not assigned to
            if (C.ids.self2 == null) await mkSub(C, 'self2', {participants: [{username: `${t}se`, role: 'sectionEditor'}], ...ext([{username: `${t}red`, status: 'accepted'}, {username: `${t}rse`, status: 'accepted'}, {username: `${t}q3`, status: 'completed'}])});
            const nth = (i) => mgr().locator('tbody tr').nth(i);
            const okErr = async () => { const e = page.getByRole('dialog').filter({hasText: /^\s*Error/}).getByRole('button', {name: 'OK', exact: true}); if (await e.count()) { await e.last().click().catch(() => {}); await sleep(800); } };
            for (const [k, sid] of [['ase', C.ids.ase], ['aed', C.ids.aed], ['rse', C.ids.self], ['red', C.ids.self], ['red2', C.ids.self2]]) {
                const o = {}, t0 = Date.now(); await as(name(C, k.replace('2', '')), C.path);
                const again = () => openWf(C.path, sid, {view: k === 'red2' ? 'active' : 'assigned-to-me'});
                await again();
                const p = await snap(`inside-${k}`, {}, {png: true}); o.boxes = p.boxes; o.panels = p.panels.length; o.topDialog = p.panels.length ? undefined : p.topDialog;
                const opened = async (key, fn) => step(o, key, async () => { if (!(await mgr().isVisible().catch(() => false))) { o.reopened = (o.reopened || 0) + 1; await again(); } const t1 = Date.now(); await fn(); await winReady(); const w = await topWin(); await snap(`inside-${k}-${key.replace(/\W+/g, '-').toLowerCase()}`, {}, {png: true}); const f = fails(t1); await closeWin(); await okErr(); return {heading: w.heading, text: flat(w.text, 420), server: f.server, refused: f.refused, script: f.script}; });
                if (p.panels.length) {
                    for (const [i, r] of p.panels[0].rows.entries()) {
                        await nth(i).getByRole('button', {name: /More Actions/}).click(); await page.getByRole('menuitem').first().waitFor();
                        const items = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 60)); await nth(i).getByRole('button', {name: /More Actions/}).click({force: true}).catch(() => {}); await sleep(400);
                        o[`row${i}`] = {name: r.name, ...brief(r), menu: items};
                        for (const it of items.filter((x) => x !== 'Login As')) await opened(`row${i} ${it}`, async () => {
                            // the rows change places once a window has saved something: the first row of that name offering the entry
                            const now = (await readPanel()).panels[0].rows;
                            for (const j of now.keys()) {
                                if (now[j].name !== r.name) continue;
                                await nth(j).getByRole('button', {name: /More Actions/}).click(); await page.getByRole('menuitem').first().waitFor();
                                const x = page.getByRole('menuitem', {name: it, exact: true}); if (await x.count()) { await x.click(); return; }
                                await nth(j).getByRole('button', {name: /More Actions/}).click({force: true}).catch(() => {}); await sleep(300);
                            }
                            throw new Error(`no row offers ${it}`);
                        });
                        for (const it of r.actions || []) await opened(`row${i} button ${it}`, () => mgr().getByRole('button', {name: it, exact: true}).first().click());
                    }
                    await opened('Add Reviewer', () => mgr().getByRole('button', {name: 'Add Reviewer', exact: true}).click());
                }
                o.fails = fails(t0); fact(`inside.${k}`, o);
            }
        });

        // ============================================================ rounds
        if (on('rounds') && !isOPS) await sect('rounds', async () => {
            const C = await seedG(), o = {};
            for (const l of ['mg', 'fc']) await step(o, l, async () => {
                await as(name(C, l), C.path); await openWf(C.path, C.ids.rounds, {view: viewFor(l)});
                const two = await snap(`rounds-${l}-landed`, {}, {png: true});
                await page.getByRole('link', {name: 'Review Round 1', exact: true}).last().click(); await sleep(1200); await idle(page).catch(() => {});
                const one = await snap(`rounds-${l}-one`, {}, {png: true});
                const f = (p) => ({h: p.h.find((x) => /^Workflow/.test(x)), rows: p.panels.map((x) => x.rows.map((r) => `${r.name} | ${r.status.join(' / ')}`)), boxes: p.boxes, top: p.panels.map((x) => x.top)});
                return {landed: f(two), roundOne: f(one)};
            });
            fact('rounds', o);
        });

        // ============================================================ log
        if (on('log') && !isOPS) await sect('log', async () => {
            const C = await seedG(), t = C.tag, sid = C.ids.log;
            const R = (n) => `Logan${String.fromCharCode(64 + n)}`;
            const A = 'Reviewer has accepted the invitation to review', D = 'Reviewer has declined the invitation to review';
            const BOXES = ['mg', 'ed', 'se', 'ge', 'gr', 'sr', 'fc', 'fr', 'au'].filter((k) => isOJS || !/^g/.test(k));
            const mails = async (since, rv) => {
                const out = {};
                for (const k of [...BOXES, rv]) {
                    const r = await app.mail._search({to: `${t}${k}@mail.test`, since});
                    if ((r.messages || []).length) out[k] = await Promise.all(r.messages.map(async (m) => { const f = await app.mail.fullMessage(m.ID); return {subject: m.Subject, from: `${m.From.Name} <${m.From.Address}>`.replace(t, ''), replyTo: (f.ReplyTo || []).map((x) => x.Address.replace(t, '')), text: flat(f.Text, 260)}; }));
                }
                out[`${rv} (reviewer)`] = out[rv] ? out[rv].length : 0; return out;
            };
            const form = () => topDlg().filter({hasText: 'Log Response for'});
            async function openLog(nm) {
                await press(nm, 'Log Response');
                await form().getByRole('radio').first().waitFor({timeout: 20_000}); await idle(page).catch(() => {}); await sleep(400);
                return topWin();
            }
            const sendLog = async (choice) => {
                if (choice) await form().getByRole('radio', {name: choice}).check();
                const t0 = Date.now();
                await form().getByRole('button', {name: 'Log Response', exact: true}).click();
                const seen = [];
                for (let i = 0; i < 12; i++) { await sleep(250); for (const x of await page.locator('.app__notifications .pkpNotification').allInnerTexts().catch(() => [])) if (!seen.includes(flat(x, 200))) seen.push(flat(x, 200)); }
                await idle(page).catch(() => {}); await sleep(800);
                const open = await form().count();
                return {net: net(t0, /confirmReview|submissions\/\d+/).slice(0, 5), toasts: seen, windowOpen: !!open, ...(open ? {window: await topWin()} : {})};
            };
            const go = async (l) => { await as(name(C, l), C.path); await openWf(C.path, sid, {view: viewFor(l)}); };
            async function one(l, n, choice, extra = {}) {
                const o = {};
                await step(o, `${l}-${n}`, async () => {
                    await go(l);
                    const nm = R(n), r = {before: brief(await rowOf(nm)), menuBefore: await menuOf(nm)};
                    const since = new Date(Date.now() - 1000);
                    r.window = await openLog(nm);
                    await snap(`log-${l}-${n}-window`, {}, {png: true});
                    if (extra.empty) r.emptyPress = await sendLog(null);
                    r.sent = await sendLog(choice);
                    await snap(`log-${l}-${n}-sent`, {}, {png: true});
                    if (r.sent.windowOpen) {
                        const d0 = Date.now();
                        answer = extra.stay ? 'dismiss' : 'accept'; await closeWin();
                        if (extra.stay) { r.closeStay = {dialogs: dialogs.filter((d) => d.at >= d0), open: !!(await form().count()), top: flat((await topWin()).text, 200)}; answer = 'accept'; if (await form().count()) await closeWin(); }
                        r.close = {dialogs: dialogs.filter((d) => d.at >= d0), open: !!(await form().count())};
                    }
                    r.onPage = brief(await rowOf(nm));
                    await page.reload(); await idle(page).catch(() => {}); await sleep(1200);
                    r.reloaded = brief(await rowOf(nm)); r.menuAfter = await menuOf(nm);
                    await snap(`log-${l}-${n}-after`, {}, {png: true});
                    await sleep(1500);
                    r.mails = await mails(since, `l${n}`);
                    if (extra.history !== false) r.history = await history(nm);
                    return r;
                });
                fact(`log.${l}-${n}-${choice === A ? 'accept' : 'decline'}`, o[`${l}-${n}`]);
            }
            // refused levels, on one row; then those let through, a row an answer
            await one('se', 1, A, {empty: true, stay: true});
            await one('se', 1, D);
            await one('fc', 1, A);
            await one('fr', 1, A);
            if (isOJS) await one('ge', 1, A);
            await one('mg', 2, A, {empty: true}); await one('mg', 3, D);
            await one('ed', 4, A); await one('ed', 5, D);
            await one('sr', 6, A); await one('sr', 7, D);
            if (isOJS) await one('gr', 8, A);
            await one('admin', 9, A);
            // a reviewer's own click, for the emails, the row and the history beside it
            const own = {};
            await step(own, 'accept', async () => { const since = new Date(Date.now() - 1000); await wizardAccept(C.path, `${t}l10`, sid); await sleep(1500); const m = await mails(since, 'l10'); await go('mg'); return {mails: m, row: brief(await rowOf(R(10))), menu: await menuOf(R(10)), history: await history(R(10))}; });
            await step(own, 'decline', async () => { const since = new Date(Date.now() - 1000); await wizardDecline(C.path, `${t}l11`, sid); await sleep(1500); const m = await mails(since, 'l11'); await go('mg'); return {mails: m, row: brief(await rowOf(R(11))), menu: await menuOf(R(11)), history: await history(R(11))}; });
            fact('log.own', own);
            // the ways out, the choice kept for the next row, the row answered meanwhile
            const w = {};
            await step(w, 'ways', async () => {
                await go('mg'); const r = {};
                await openLog(R(12)); await form().getByRole('radio', {name: D}).check(); let d0 = Date.now();
                await closeWin(); r.closeWithChoice = {asked: dialogs.filter((d) => d.at >= d0), open: !!(await form().count()), row: brief(await rowOf(R(12)))};
                r.reopened = (await openLog(R(12))).radios; await closeWin();
                r.nextRow = (await openLog(R(13))).radios; await closeWin();
                await openLog(R(13)); d0 = Date.now(); await page.keyboard.press('Escape'); await sleep(1200); r.escape = {asked: dialogs.filter((d) => d.at >= d0), open: !!(await form().count())}; if (await form().count()) await closeWin();
                return r;
            });
            await step(w, 'answeredMeanwhile', async () => {
                await go('mg'); await openLog(R(14));
                const {page: p2, close: c2} = await launch(app);
                try { await signIn(p2, `${t}l14`, {contextPath: C.path}); await p2.goto(cu(C.path, `reviewer/submission/${sid}`)); await idle(p2).catch(() => {}); const wz = new ReviewWizardPage(p2, C.path); await wz.expectStep(1); await wz.decline(); } finally { await c2(); }
                const s = await sendLog(A); await snap('log-answered-meanwhile', {}, {png: true});
                return {sent: s, row: brief(await rowOf(R(14)))};
            });
            fact('log.ways', w);
            await step(w, 'reviewerSide', async () => { await as(`${t}l2`, C.path); await page.goto(cu(C.path, 'dashboard/reviewAssignments')); await idle(page).catch(() => {}); await sleep(1000); const a = await snap('log-reviewer-side', {}, {png: true}); return {h: a.h, main: flat(await page.locator('main').innerText().catch(() => null), 700)}; });
            await step(w, 'activityLog', async () => {
                await go('mg'); await page.getByRole('button', {name: 'Activity Log', exact: true}).click(); await winReady(); await sleep(1500);
                await snap('log-activity-log', {}, {png: true});
                const r = (await topDlg().locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 220)); await closeWin(); return r.filter((x) => /review/i.test(x)).slice(0, 30);
            });
            fact('log.ways', w);
            if (isOMP) {
                const o = {};
                for (const [l, n] of [['se', 1], ['mg', 2], ['sr', 3]]) await step(o, l, async () => { await as(name(C, l), C.path); await openWf(C.path, C.ids.intlog, {view: viewFor(l)}); await openLog(R(n)); const s = await sendLog(A); if (s.windowOpen) await closeWin(); return {sent: {net: s.net, toasts: s.toasts, open: s.windowOpen}, row: brief(await rowOf(R(n)))}; });
                fact('log.internal', o);
            }
        });

        // ============================================================ walk
        if (on('walk') && !isOPS) await sect('walk', async () => {
            const C = await seedG(), t = C.tag, sid = C.ids.walk, N = (n) => `Walk${String.fromCharCode(64 + n)}`;
            const mg = async (id = sid) => { await as(name(C, 'mg'), C.path); await openWf(C.path, id); };
            const at = async (n, key, h = true) => { const p = await readPanel(); return {row: brief(p.panels[0].rows.find((r) => r.name.includes(N(n)))), box: p.boxes, menu: await menuOf(N(n)), ...(h ? {history: await history(N(n), key)} : {})}; };
            const W = {};
            // one request from invitation to a second confirmation
            await step(W, 'w1', async () => {
                const r = {}; await mg();
                r.invited = await at(1, 'w1-invited');
                r.edit = (await editDates(N(1), day(-2), day(14))).closed; r.overdue = await at(1, null, false);
                await nextMinute(); r.remind1 = (await letter(N(1), 'Send Reminder', 'sendReminderForm', 'Send Reminder', {button: true})).notices; r.reminded = await at(1, 'w1-reminded');
                await nextMinute(); r.remind2 = (await letter(N(1), 'Send Reminder', 'sendReminderForm', 'Send Reminder', {button: true})).notices; r.remindedTwice = await at(1, 'w1-reminded-twice');
                // the same list in French (A34)
                await step(r, 'french', async () => { await openWf(C.path, sid, {l: 'fr_CA'}); const a = row(N(1)); const status = brief(await rowOf(N(1))); await a.locator('td,th').last().getByRole('button').click(); await sleep(500); const items = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 80)); await page.getByRole('menuitem').filter({hasText: /Historique/}).click(); await page.locator('.pkp_review_history').last().waitFor({timeout: 15_000}); await sleep(400); const l = await page.locator('.pkp_review_history').last().innerText(); await snap('history-w1-french', {}, {png: true}); return {status, items, lines: l.split('\n').map((x) => flat(x)).filter(Boolean)}; });
                await page.goto(cu(C.path, 'dashboard/editorial')); await idle(page).catch(() => {});
                await nextMinute(); let w = await wizardAccept(C.path, `${t}w1`, sid); await mg(); r.accepted = await at(1, 'w1-accepted');
                await nextMinute(); await as(`${t}w1`, C.path); await page.goto(cu(C.path, `reviewer/submission/${sid}?step=2`)); await idle(page).catch(() => {}); w = new ReviewWizardPage(page, C.path); await wizardSubmit(w, 'Walk review.'); await mg(); r.submitted = await at(1, 'w1-submitted');
                let f = await openReview(N(1), 'button'); await cancelReview(f); r.viewed = await at(1, null, false);
                await nextMinute(); f = await openReview(N(1), 'button'); r.confirm = await confirmReview(f); r.complete = await at(1, 'w1-complete');
                r.revert1 = await revert(N(1)); r.revertedComplete = await at(1, 'w1-reverted');
                await page.reload(); await idle(page).catch(() => {}); await sleep(1000); r.revertedCompleteReload = brief(await rowOf(N(1)));
                f = await openReview(N(1), 'button'); await confirmReview(f); r.completeAgain = brief(await rowOf(N(1)));
                await nextMinute(); r.thank = await letter(N(1), 'Thank Reviewer', 'sendThankYouForm', 'Thank Reviewer', {button: true}); r.thanked = await at(1, 'w1-thanked');
                r.revert2 = await revert(N(1)); r.revertedThanked = await at(1, 'w1-reverted-thanked');
                f = await openReview(N(1), 'button'); await confirmReview(f); r.thankedAgain = await at(1, 'w1-thanked-again');
                return r;
            });
            fact('walk.w1', W.w1);
            // the window opened before the review came
            await step(W, 'w2', async () => { const r = {}; await mg(); const f = await openReview(N(2), 'menu'); await cancelReview(f); r.opened = brief(await rowOf(N(2))); const w = await wizardAccept(C.path, `${t}w2`, sid); await wizardSubmit(w, 'Second walk review.'); await mg(); r.submitted = await at(2, null); return r; });
            fact('walk.w2', W.w2);
            // declined, re-sent, late, accepted
            await step(W, 'w3', async () => {
                const r = {}; await mg(); r.declined = await at(3, 'w3-declined');
                await nextMinute(); r.resend = await letter(N(3), 'Resend Review Request', 'resendRequestReviewerForm', 'Resend Review Request', {before: async (w) => { await P.pickDate(page, w, 'responseDueDate', day(14)); await P.pickDate(page, w, 'reviewDueDate', day(42)); }});
                r.dates = {response: ymd(day(14)), review: ymd(day(42))}; r.resent = await at(3, 'w3-resent');
                await press(N(3), 'Edit'); await page.locator('form#editReviewForm input.datepicker').first().waitFor(); await winReady(); r.editShows = await page.locator('form#editReviewForm input.datepicker').evaluateAll((e) => e.map((x) => `${x.id.replace(/-.*/, '')}=${x.value}`)); await closeWin();
                await as(`${t}w3`, C.path); await page.goto(cu(C.path, 'dashboard/reviewAssignments')); await idle(page).catch(() => {}); await sleep(1000); await snap('w3-reviewer-list', {}, {png: true}); r.reviewerList = flat(await page.locator('main table').innerText().catch(() => null), 500);
                await mg(); r.late = (await editDates(N(3), day(-2), day(14))).closed; await page.reload(); await idle(page).catch(() => {}); await sleep(1000); r.lateRow = await at(3, null, false);
                await press(N(3), 'Log Response'); await topDlg().getByRole('radio', {name: /accepted/}).check(); await topDlg().getByRole('button', {name: 'Log Response', exact: true}).click(); await sleep(2500); await idle(page).catch(() => {}); r.accepted = await at(3, 'w3-accepted');
                await editDates(N(3), day(-3), day(-1)); r.acceptedLate = await at(3, null, false);
                return r;
            });
            fact('walk.w3', W.w3);
            // a reminder, then the decline logged for the reviewer
            await step(W, 'w4', async () => {
                const r = {}; await mg(); await editDates(N(4), day(-2), day(14)); await letter(N(4), 'Send Reminder', 'sendReminderForm', 'Send Reminder', {button: true}); r.reminded = await at(4, null);
                await press(N(4), 'Log Response'); await topDlg().getByRole('radio', {name: /declined/}).check(); await topDlg().getByRole('button', {name: 'Log Response', exact: true}).click(); await sleep(2500); await idle(page).catch(() => {}); r.declined = await at(4, 'w4-declined'); return r;
            });
            fact('walk.w4', W.w4);
            // confirmed with no review: an unanswered and an accepted request
            for (const [n, k] of [[5, 'w5'], [6, 'w6']]) { await step(W, k, async () => { const r = {}; await mg(); r.before = await at(n, null); await nextMinute(); const f = await openReview(N(n), 'menu'); if (isOMP) await uploadInReview(f, `${k}.txt`); r.confirm = await confirmReview(f); r.after = await at(n, `${k}-confirmed`); r.revert = await revert(N(n)); r.reverted = await at(n, null); return r; }); fact(`walk.${k}`, W[k]); }
            // cancelled and reinstated
            await step(W, 'w7', async () => { const r = {}; await mg(); await letter(N(7), 'Cancel Reviewer', 'unassignReviewerForm'); r.cancelled = await at(7, 'w7-cancelled'); await letter(N(7), 'Reinstate Reviewer', 'reinstateReviewerForm'); r.reinstated = await at(7, 'w7-reinstated'); return r; });
            fact('walk.w7', W.w7);
            // Rule 4: the status box from no reviewer on, on a round of its own
            await step(W, 'status', async () => {
                const r = {}; const id = C.ids.status; const box = async () => { const p = await readPanel(); return {box: p.boxes, rows: p.panels[0].rows.map((x) => `${x.name} | ${x.status.join(' / ')}`)}; };
                await mg(id); r.none = await box();
                const m = await P.openAddReviewerModal(page); await P.selectReviewer(page, m, 'WalkA Steps'); await m.getByRole('button', {name: 'Add Reviewer', exact: true}).click(); await m.waitFor({state: 'detached', timeout: 30_000}).catch(() => {}); await sleep(1500); await idle(page).catch(() => {}); r.added = await box(); await snap('status-added', {}, {png: true});
                const w = await wizardAccept(C.path, `${t}w1`, id); await mg(id); r.accepted = await box();
                await as(`${t}w1`, C.path); await page.goto(cu(C.path, `reviewer/submission/${id}?step=2`)); await idle(page).catch(() => {}); await wizardSubmit(new ReviewWizardPage(page, C.path), 'Status review.'); await mg(id); r.submitted = await box();
                const f = await openReview('WalkA', 'button'); await confirmReview(f); r.confirmed = await box(); return r;
            });
            fact('walk.status', W.status);
        });

        // ============================================================ dca
        if (on('dca') && !isOPS) await sect('dca', async () => {
            const C = await seedG(), N = 'Deccancel', o = {};
            const at = async () => ({row: brief(await rowOf(N)), menu: await menuOf(N), history: await history(N), db: sql(app, `select declined, cancelled, request_resent from review_assignments r join users u on u.user_id=r.reviewer_id where submission_id=${C.ids.states} and username='${C.tag}sdca'`).trim()});
            const list = async (key) => { await as(`${C.tag}sdca`, C.path); await page.goto(cu(C.path, 'dashboard/reviewAssignments')); await idle(page).catch(() => {}); await sleep(1000); await snap(`dca-reviewer-${key}`, {}, {png: true}); const l = flat(await page.locator('main').innerText().catch(() => null), 500); await page.goto(cu(C.path, `reviewer/submission/${C.ids.states}`)); await idle(page).catch(() => {}); await sleep(500); await snap(`dca-reviewer-request-${key}`, {}, {png: true}); return {list: l, request: flat(await page.locator('main').innerText().catch(() => null), 400), url: short(page.url())}; };
            await as(name(C, 'mg'), C.path); await openWf(C.path, C.ids.states);
            await step(o, 'cancelledDeclined', at);
            await step(o, 'resend', async () => { const since = new Date(Date.now() - 1000); const r = await letter(N, 'Resend Review Request', 'resendRequestReviewerForm', 'Resend Review Request'); const x = await at(); await snap('dca-resent', {}, {png: true}); await page.reload(); await idle(page).catch(() => {}); await sleep(1000); await sleep(1000); return {notices: r.notices, ...x, reloaded: brief(await rowOf(N)), mail: await app.mail.count({to: `${C.tag}sdca@mail.test`, since})}; });
            await step(o, 'reviewer', () => list('resent'));
            fact('dca', o);
        });

        // ============================================================ late
        if (on('late') && !isOPS) await sect('late', async () => {
            const C = await seedG(), o = {};
            for (const [k, st] of [['resent', 'declined'], ['first', 'invited']]) await step(o, k, async () => {
                if (C.ids[`late${k}`] == null) await mkSub(C, `late${k}`, {participants: [{username: `${C.tag}se`, role: 'sectionEditor'}], ...ext([{username: `${C.tag}q6`, status: st}])});
                const N = 'QuinF', r = {}; await as(name(C, 'mg'), C.path); await openWf(C.path, C.ids[`late${k}`]);
                const box = async () => { const p = await readPanel(); return {row: brief(p.panels[0].rows[0]), box: p.boxes}; };
                r.start = await box();
                if (k === 'resent') { await letter(N, 'Resend Review Request', 'resendRequestReviewerForm', 'Resend Review Request'); r.resent = await box(); }
                await editDates(N, day(-2), day(14)); r.onPage = await box();
                await page.reload(); await idle(page).catch(() => {}); await sleep(1200); r.reloaded = await box(); r.menu = await menuOf(N); await snap(`late-${k}`, {}, {png: true}); return r;
            });
            fact('late', o);
        });

        // ============================================================ carry
        if (on('carry') && !isOPS) await sect('carry', async () => {
            const C = await seedG(), o = {};
            if (C.ids.carry == null) await mkSub(C, 'carry', {participants: [{username: `${C.tag}se`, role: 'sectionEditor'}], ...ext(['l1', 'l2', 'l3'].map((k) => ({username: `${C.tag}${k}`, status: 'invited'})))});
            const win = () => topDlg().filter({hasText: 'Log Response for'});
            const open = async (n) => { await press(n, 'Log Response'); await win().getByRole('radio').first().waitFor(); await idle(page).catch(() => {}); await sleep(400); };
            const chosen = async () => (await topWin()).radios.filter((x) => x.on).map((x) => x.label);
            const send = async () => { await win().getByRole('button', {name: 'Log Response', exact: true}).click(); await sleep(2500); await idle(page).catch(() => {}); return {open: !!(await win().count())}; };
            await step(o, 'walk', async () => {
                const r = {}; await as(name(C, 'mg'), C.path); await openWf(C.path, C.ids.carry);
                await open('LoganA'); r.firstOpens = await chosen(); await win().getByRole('radio', {name: /declined/}).check(); r.firstSent = await send(); r.first = brief(await rowOf('LoganA'));
                await open('LoganB'); r.secondOpens = await chosen(); await snap('carry-second', {}, {png: true}); r.secondWindow = flat((await topWin()).text, 400);
                r.secondSentUntouched = await send(); if (r.secondSentUntouched.open) await closeWin(); r.second = brief(await rowOf('LoganB'));
                await page.reload(); await idle(page).catch(() => {}); await sleep(1200); r.secondReloaded = brief(await rowOf('LoganB')); await open('LoganC'); r.thirdAfterReload = await chosen(); await closeWin();
                return r;
            });
            fact('carry', o);
        });

        // ============================================================ reach
        if (on('reach') && !isOPS) await sect('reach', async () => {
            const C = await seedG(), o = {};
            // Actors: a Section Editor who reviews the submission, assigned to it in "Assign": the stage before and after
            if (C.ids.reach == null) await mkSub(C, 'reach', {participants: [{username: `${C.tag}se`, role: 'sectionEditor'}], ...ext([{username: `${C.tag}rse`, status: 'accepted'}, {username: `${C.tag}q3`, status: 'accepted'}])});
            const sid = C.ids.reach, seen = async (key) => { await as(name(C, 'rse'), C.path); await openWf(C.path, sid, {view: 'assigned-to-me'}); const p = await snap(`reach-${key}`, {}, {png: true}); const r = {panels: p.panels.length, rows: p.panels.flatMap((x) => x.rows.map((y) => `${y.name} | ${y.status.join(' / ')}`)), top: flat(p.topDialog, 300)}; return r; };
            await step(o, 'before', () => seen('before'));
            await step(o, 'assign', async () => {
                await as(name(C, 'mg'), C.path); await openWf(C.path, sid); await page.getByRole('button', {name: 'Assign', exact: true}).click(); await winReady();
                const t0 = Date.now(); await P.completeAssignParticipantForm(page, {group: isOMP ? 'Series editor' : 'Section editor', name: 'Remy Reviewsection', searchName: 'Remy'}); await sleep(1500);
                const s = await screen(page).catch(() => ({})); return {notices: s.notices, dialogs: dialogs.filter((d) => d.at >= t0), participants: flat(await page.locator('[data-cy="participant-manager"]').innerText().catch(() => null), 300)};
            });
            await step(o, 'after', () => seen('after'));
            // Rule 1: the rows' order, after a window opened and closed, a save, a reload
            await step(o, 'order', async () => {
                const r = {}, ord = async () => (await readPanel()).panels[0].rows.map((x) => x.name); await as(name(C, 'mg'), C.path);
                if (C.ids.order == null) await mkSub(C, 'order', {participants: [{username: `${C.tag}se`, role: 'sectionEditor'}], ...ext(['l5', 'l6', 'l7', 'l8'].map((k) => ({username: `${C.tag}${k}`, status: 'invited'})))});
                await openWf(C.path, C.ids.order); r.landed = await ord(); const first = r.landed[0];
                await press(first, 'History'); await winReady(); await closeWin(); r.afterHistoryClosed = await ord();
                await press(first, 'Edit'); await winReady(); await closeWin(); r.afterEditClosed = await ord();
                await editDates(first, null, null); r.afterEditSaved = await ord();
                await page.reload(); await idle(page).catch(() => {}); await sleep(1200); r.reloaded = await ord();
                const f = await openReview(r.reloaded[0], 'menu'); await cancelReview(f); r.afterReviewDetailsCancelled = await ord(); await snap('reach-order', {}, {png: true}); return r;
            });
            fact('reach', o);
        });

        // ============================================================ badge
        if (on('badge') && !isOPS) await sect('badge', async () => {
            if (!S.B) {
                const t = tag('u27vk1b'), RV = ['externalReviewer'], orc = {orcid: 'https://orcid.org/0000-0002-1825-0097', orcidIsVerified: true};
                const res = await app.api.createContext({tag: t, context: {name: `K1 badge ${t}`, contactName: 'B C', contactEmail: `${t}c@mail.test`}, review: {competingInterests: '<p>Declare your interests.</p>'}, orcid: {enabled: true},
                    users: [u(t, 'mg', ['manager'], 'Mara', 'Manager'), u(t, 'se', ['sectionEditor'], 'Sela', 'Section'), u(t, 'fc', ['funding'], 'Fern', 'Funding'), u(t, 'au', ['author'], 'Ada', 'Author'), u(t, 'd1', RV, 'Dana', 'Declares', orc), u(t, 'd2', RV, 'Nora', 'Nothing'), u(t, 'd3', RV, 'Sid', 'Seeded'), u(t, 'd4', RV, 'Pam', 'Pending')]});
                S.B = {tag: t, path: res.path || t, ids: {}}; save();
                await mkSub(S.B, 'ci', {participants: [{username: `${t}se`, role: 'sectionEditor'}, {username: `${t}fc`, role: 'funding'}], ...ext([{username: `${t}d1`, status: 'invited'}, {username: `${t}d2`, status: 'invited'}, {username: `${t}d3`, status: 'completed'}, {username: `${t}d4`, status: 'invited'}])});
            }
            const C = S.B, t = C.tag, sid = C.ids.ci, o = {};
            const rows = async (key, l = 'mg') => { await as(name(C, l), C.path); await openWf(C.path, sid, {view: viewFor(l)}); const p = await snap(`badge-${key}`, {}, {png: true}); return Object.fromEntries(p.panels[0].rows.map((r) => [r.name, {status: r.status, actions: r.actions}])); };
            await step(o, 'before', () => rows('before'));
            await step(o, 'orcidMenu', async () => ({verified: await menuOf('Dana'), none: await menuOf('Nora')}));
            await step(o, 'step1', async () => { await wizardAccept(C.path, `${t}d1`, sid, {interests: 'I advise the publisher.'}); await wizardAccept(C.path, `${t}d2`, sid, {interests: 'none'}); return rows('step1'); });
            for (const k of ['d1', 'd2']) await step(o, `submit-${k}`, async () => { await as(`${t}${k}`, C.path); await page.goto(cu(C.path, `reviewer/submission/${sid}?step=2`)); await idle(page).catch(() => {}); await wizardSubmit(new ReviewWizardPage(page, C.path), `Review of ${k}.`); return true; });
            await step(o, 'submitted', () => rows('submitted'));
            for (const l of ['se', 'fc']) await step(o, `submitted-${l}`, () => rows(`submitted-${l}`, l));
            const win = async (nm, key) => { const f = await openReview(nm, 'menu'); await snap(`badge-window-${key}`, {}, {png: true}); const x = flat(await f.innerText(), 700); await cancelReview(f); return x; };
            await as(name(C, 'mg'), C.path); await openWf(C.path, sid);
            await step(o, 'windowDeclared', () => win('Dana', 'declared')); await step(o, 'windowNone', () => win('Nora', 'none'));
            await step(o, 'emptyPolicy', async () => {
                await page.goto(cu(C.path, 'management/settings/workflow#review/reviewerGuidance')); await idle(page).catch(() => {});
                await page.locator('#review-button').click(); await page.locator('#reviewerGuidance-button').click();
                const g = new ReviewerGuidanceForm(page); await g.richFrame('competingInterests').waitFor({timeout: 30_000}); await sleep(2500);
                const b = g.richBody('competingInterests'); await b.click(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.press('Delete'); await sleep(400);
                const t0 = Date.now(); await page.locator('[id="reviewerGuidance"] form').getByRole('button', {name: 'Save', exact: true}).click(); await sleep(2500);
                await page.reload(); await idle(page).catch(() => {}); await sleep(2500); const left = flat(await g.richBody('competingInterests').innerText().catch(() => null)); await snap('badge-policy-emptied', {}, {png: true});
                return {net: net(t0, /contexts/).slice(0, 3), policyAfterReload: left};
            });
            await step(o, 'policyGone', () => rows('policy-gone'));
            await step(o, 'windowPolicyGone', () => win('Dana', 'policy-gone'));
            fact('badge', o);
        });

        // ============================================================ press
        if (on('press') && !isOPS) await sect('press', async () => {
            const C = await seedG(), sid = C.ids.press, N = (n) => `Quin${String.fromCharCode(64 + n)} `;
            const go = async (l) => { await as(name(C, l), C.path); await openWf(C.path, sid, {view: viewFor(l)}); };
            // a row in "Overdue", "Complete" and "Request Cancelled" first
            if (!C.pressMade) { const m = {}; await go('mg'); await step(m, 'od', () => editDates(N(9), day(-1), day(14))); await step(m, 'can', () => letter(N(10), 'Cancel Reviewer', 'unassignReviewerForm')); await step(m, 'con', async () => confirmReview(await openReview(N(11), 'button'))); fact('press.made', m); C.pressMade = true; save(); }
            const PLAN = [[1, 'Email Reviewer'], [1, 'Edit'], [1, 'Unassign Reviewer'], [1, 'History'], [1, 'Login As'], [1, 'Editorial Notes'], [3, 'Review Details'], [3, 'Cancel Reviewer'], [5, 'Resend Review Request'], [5, 'Review Details'], [10, 'Reinstate Reviewer'], [10, 'Email Reviewer'], [10, 'History'], [9, 'Send Reminder', 'button'], [11, 'Thank Reviewer', 'button'], [11, 'Revert Decision', 'button']];
            for (const l of ['mg', 'se', ...(isOJS ? ['ge'] : []), 'fc']) {
                const o = {}; await go(l);
                for (const [n, item, how] of PLAN) await step(o, `${item} (${brief(await rowOf(N(n)))?.status[0]})`, async () => {
                    if (!how) { const m = await menuOf(N(n)); if (!m.includes(item)) return 'not offered'; await press(N(n), item); } else { if (!(await row(N(n)).getByRole('button', {name: item, exact: true}).count())) return 'not offered'; await pressBtn(N(n), item); }
                    const t0 = Date.now(); await winReady(); const w = await topWin();
                    await snap(`press-${l}-${n}-${item.replace(/\W+/g, '-').toLowerCase()}`);
                    await closeWin(); return {heading: w.heading, text: flat(w.text, 260), refused: fails(t0 - 3000).refused};
                });
                fact(`press.${l}`, o);
            }
            // the Funding Coordinator carries the changing ones through
            const f = {}; await go('fc');
            const thru = (k, n, fn) => step(f, k, async () => { const r = await fn(); return {notices: r && r.notices, closed: r && r.closed, net: r && r.net, row: brief(await rowOf(N(n)))}; });
            await thru('remind', 9, () => letter(N(9), 'Send Reminder', 'sendReminderForm', 'Send Reminder', {button: true}));
            await thru('edit', 1, () => editDates(N(1), day(5), day(9)));
            await thru('unassign', 2, () => letter(N(2), 'Unassign Reviewer', 'unassignReviewerForm'));
            await thru('cancel', 4, () => letter(N(4), 'Cancel Reviewer', 'unassignReviewerForm'));
            await thru('reinstate', 4, () => letter(N(4), 'Reinstate Reviewer', 'reinstateReviewerForm'));
            await thru('resend', 6, () => letter(N(6), 'Resend Review Request', 'resendRequestReviewerForm', 'Resend Review Request'));
            await thru('thank', 11, () => letter(N(11), 'Thank Reviewer', 'sendThankYouForm', 'Thank Reviewer', {button: true}));
            await thru('revert', 11, () => revert(N(11)));
            fact('press.fcThrough', f);
            // a review read, rated, given a file and (OJS) another recommendation, and confirmed
            for (const [l, n] of [['se', 7], ['fc', 8], ...(isOJS ? [['ge', 12]] : [])]) {
                const o = {};
                await step(o, 'walk', async () => {
                    const r = {}; await go(l); r.before = brief(await rowOf(N(n)));
                    let w = await openReview(N(n), 'button'); r.window = await topWin(); await snap(`review-${l}-window`, {}, {png: true});
                    await uploadInReview(w, `${l}-file.txt`);
                    if (isOJS) await w.locator('select[name="recommendation"]').selectOption({label: 'Decline Submission'}); else r.recommendationControls = await w.locator('select').count();
                    await w.locator('input[name="quality"][value="3"]').check();
                    r.confirm = await confirmReview(w); r.after = brief(await rowOf(N(n))); await page.reload(); await idle(page).catch(() => {}); await sleep(1000); r.reloaded = brief(await rowOf(N(n)));
                    w = await openReview(N(n), 'menu'); await snap(`review-${l}-again`, {}, {png: true});
                    r.again = {file: await w.getByText(`${l}-file.txt`).count(), rec: isOJS ? await w.locator('select[name="recommendation"]').evaluate((s) => s.options[s.selectedIndex].text.trim()) : null, stars: await w.locator('input[name="quality"]:checked').evaluateAll((e) => e.map((x) => x.value)), text: flat(await w.innerText(), 600)};
                    await cancelReview(w); return r;
                });
                fact(`press.review-${l}`, o.walk);
            }
        });

        // ============================================================ pool
        if (on('pool') && !isOPS) await sect('pool', async () => {
            const C = await seedG(), o = {};
            const list = async (m) => (await m.locator('.listPanel--selectReviewer .listPanel__item').allInnerTexts()).map((x) => flat(x, 60));
            const search = async (m, q) => { const s = m.locator('.listPanel--selectReviewer input.pkpSearch__input'); await s.fill(q); await s.press('Enter'); await sleep(2000); await idle(page).catch(() => {}); return {q, found: await list(m), empty: /No items found/i.test(await m.locator('.listPanel--selectReviewer').innerText())}; };
            for (const [k, sid] of [['external', C.ids.status], ...(isOMP ? [['internal', C.ids.intlog]] : [])]) await step(o, k, async () => {
                await as(name(C, 'mg'), C.path); await openWf(C.path, sid);
                const r = {}; const m = await P.openAddReviewerModal(page); await idle(page).catch(() => {}); await sleep(800);
                r.heading = (await topWin()).heading; r.links = (await topWin()).links; await snap(`pool-${k}`, {}, {png: true});
                r.opening = await list(m);
                r.more = (await m.locator('.listPanel--selectReviewer').innerText()).match(/\b\d+ of \d+\b.*/)?.[0] || null;
                r.searches = [];
                for (const q of isOMP ? ['Ilse', 'Elke', 'LoganA'] : ['LoganA']) r.searches.push(await search(m, q));
                await P.dismissAddReviewer(page, m).catch(() => closeWin()); return r;
            });
            // {OMP} the list's second page on both stages, then, in a press whose pool fits one page, the other stage's reviewer picked
            if (isOMP) for (const [k, sid] of [['external', C.ids.status], ['internal', C.ids.intlog]]) await step(o, `page2-${k}`, async () => {
                await openWf(C.path, sid); const m = await P.openAddReviewerModal(page); await idle(page).catch(() => {}); await sleep(800);
                const t0 = Date.now(); await m.getByRole('button', {name: 'Next', exact: true}).click(); await sleep(2000); await idle(page).catch(() => {});
                const l = await list(m); const r = {count: l.length, ilse: l.some((x) => /Ilse/.test(x)), elke: l.some((x) => /Elke/.test(x)), last: l.slice(-3), net: net(t0, /reviewers/)}; await P.dismissAddReviewer(page, m).catch(() => closeWin()); return r;
            });
            if (isOMP) {
                if (!S.P || !S.P.ids.int) {
                    const t = tag('u27vk1q'); const res = await app.api.createContext({tag: t, context: {name: `K1 pool ${t}`, contactName: 'P C', contactEmail: `${t}c@mail.test`}, users: [u(t, 'mg', ['manager'], 'Mara', 'Manager'), u(t, 'au', ['author'], 'Ada', 'Author'), u(t, 'xi', ['internalReviewer'], 'Ilse', 'Innerpool'), u(t, 'xe', ['externalReviewer'], 'Elke', 'Outerpool')]});
                    S.P = {tag: t, path: res.path || t, ids: {}}; save(); await mkSub(S.P, 'int', int([])); await mkSub(S.P, 'ext', ext([]));
                }
                for (const [k, other] of [['int', 'Elke Outerpool'], ['ext', 'Ilse Innerpool']]) await step(o, `otherStagePicked-${k}`, async () => {
                    const r = {}; await as(name(S.P, 'mg'), S.P.path); await openWf(S.P.path, S.P.ids[k]);
                    const m = await P.openAddReviewerModal(page); await idle(page).catch(() => {}); await sleep(800); r.opening = await list(m);
                    await P.selectReviewer(page, m, other, {search: false});
                    await m.getByRole('button', {name: 'Add Reviewer', exact: true}).click(); await m.waitFor({state: 'detached', timeout: 30_000}).catch(() => {}); await sleep(1500); await idle(page).catch(() => {});
                    const p = await snap(`pool-other-stage-${k}`, {}, {png: true}); r.rows = p.panels[0].rows.map((x) => `${x.name} | ${x.status.join(' / ')}`); r.notices = p.notices; r.h = p.h.find((x) => /^Workflow/i.test(x)); return r;
                });
            }
            fact('pool', o);
        });

        // ============================================================ ops
        if (on('ops') && isOPS) await sect('ops', async () => {
            const t = tag('u27vk1p');
            const res = await app.api.createContext({tag: t, users: [u(t, 'mg', ['manager'], 'Mara', 'Manager'), u(t, 'se', ['sectionEditor'], 'Mo', 'Moderator'), u(t, 'au', ['author'], 'Ada', 'Author')]});
            const C = {tag: t, path: res.path || t, ids: {}}, o = {};
            await mkSub(C, 'pre', {participants: [{username: `${t}se`, role: 'sectionEditor'}]});
            for (const l of ['mg', 'se']) await step(o, l, async () => { await as(name(C, l), C.path); await openWf(C.path, C.ids.pre, {view: viewFor(l), key: 'workflow_5'}); const p = await snap(`ops-${l}`, {}, {png: true}); return {panels: p.panels.length, h: p.h, buttons: (await topWin()).buttons, links: (await topWin()).links}; });
            fact('ops', o);
        });
    } finally { await close(); }
});
