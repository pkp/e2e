// U23 "Submissions dashboard (editorial)" on stable-3_5_0: claim check chunk K4 (the activity cell in review, the
// reviewers' indicators). Spec: lines/stable-3_5_0/docs/specs/U23-submissions-dashboard.md, Rules 9e, 9f, 10,
// Settings "Minimum Confirmed Reviews Required", register A20, A21, OMP2, note v11.
//
// Run (the 3.5 fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U23-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U23-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=rows,press \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U23-stable-3_5_0/K4/k4.js
//
// PROBE_RUN names the run (s1, then s2). PART picks the parts (default all, in this order). Every run seeds its own
// scratch contexts (tag prefix u23vk4), named in outFile('k4-state.json'); `press`, `after` and `roles` use the
// context `rows` seeded, so run them in that order under one PROBE_RUN (RESEED=1 seeds afresh). `publicknowledge`
// and the roster are not touched. No assertions: the script records, the reader judges: k4-facts-<run>-<app>.json
// (one key per leg, a step that stopped reads "FAILED …"), k4-<leg>-<run>-<app>.json (screen() plus the rows).
//
//   rows     (OJS OMP) 9e, 10, A20: one round per state, read as the unassigned Journal Manager, the Site
//            Administrator, the assigned Journal editor, Section Editor and Funding Coordinator
//   press    (OJS OMP) 10, v11: as the Journal Manager every popover button pressed alone, the overdue states by
//            "Edit Due Date", cancel, reinstate, unassign and resend carried through, the review read and confirmed,
//            the ways out of a changed window, the Reviewers panel's windows for the same reviewers
//   after    (OJS OMP) 10, A21: the due dates from browsers at UTC, UTC+14 and UTC-11; the attention color
//   roles    (OJS OMP) 10: the Section Editor's and Funding Coordinator's buttons, one carried through; their "Assign Reviewers"
//   rec      (OJS OMP) 9f: recommending editors, before, after one and after both recommendations, and after the
//            deciding editor's "Request Revisions" and new round
//   revs     (OJS OMP) 9e: "Request Revisions" with each choice, then the author's upload
//   minimum  (OJS OMP) 9e, Settings: the minimum at none, 1 and 2, the "Needs reviews" view, the setting changed on screen;
//            runs `minrec` too: a minimum beside recommending editors (PART=minrec runs that leg alone)
//   mix      (OMP; OJS as the control) OMP2: a book in External Review after Internal Review; the on-screen walk
//   ops      (OPS) control: no review state, indicator or view on a preprint server
//   zone     (three apps) 10: does any screen show or change the site's time zone (System Information)?
//   late     (OJS OMP) A21: own servers whose site's day is in its last and in its first hour. Drives the kit's
//            ownServer(): the seeding and the copy need the lock, the drive does not.
//
// Helpers: ../../U26-stable-3_5_0/K2/lib.js (the decision wizard), the version's ReviewStagePages.js.
'use strict';
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, idle, tag, outFile, ownServer, note, loc} = require('../../../probe');
const W = require('../../U26-stable-3_5_0/W1/lib');
const K2 = require('../../U26-stable-3_5_0/K2/lib');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = 'rows,press,after,roles,rec,revs,minimum,mix,ops,zone,late';
const PHASES = (process.env.PART || ALL).split(',');
const on = (p) => PHASES.includes(p);
const T0 = Date.now();
const log = (...a) => console.log(`[k4 ${RUN} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 2000) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const REPO = path.resolve(__dirname, '../../../../..');
const appPages = (name, f) => path.join(REPO, 'apps', name, 'playwright/pages', f);
const ymd = (d) => d.toISOString().slice(0, 10);
const daysFromNow = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const statePath = outFile('k4-state.json');
    const S = fs.existsSync(statePath) && process.env.RESEED !== '1' ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : {};
    const save = () => fs.writeFileSync(statePath, JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('k4-facts', {[k]: v}, {merge: true}); log(`[${app.name} ${k}]`, JSON.stringify(v).slice(0, 1200)); };
    const strip = (x) => (x || '').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '');
    const short = (x) => strip(x).replace(/^\/index\.php\/[^/]+\/en\/dashboard\/editorial/, '…dash').replace(/^\/index\.php\//, '');
    const u = (t, k, roles, givenName, familyName) => ({username: `${t}${k}`, givenName, familyName, email: `${t}${k}@mail.test`, roles});
    const extDecision = isOMP ? 'skipInternalReview' : 'sendExternalReview';
    const GENRE = isOMP ? 'Book Manuscript' : 'Article Text';

    // The browser every helper reads: the fleet's, or (part `late`) one on an own server.
    let page, close, urlOf = (p) => app.url(p);
    const dialogs = [];
    const traffic = [];
    const errors = [];
    async function openPage(onApp) {
        ({page, close} = await launch(onApp));
        urlOf = (p) => onApp.url(p);
        page.setDefaultTimeout(20_000);
        page.on('dialog', (d) => { dialogs.push({at: Date.now(), type: d.type(), message: flat(d.message(), 300)}); d.accept().catch(() => {}); });
        page.context().on('response', onResponse);
        page.on('pageerror', (e) => errors.push({at: Date.now(), msg: flat(e.message, 300)}));
        page.on('console', (m) => { if (m.type() === 'error') errors.push({at: Date.now(), console: true, msg: flat(m.text(), 300)}); });
    }
    // the `_submissions` answers the page itself fetched: per submission its stage, rounds and review assignments
    const seen = {};
    const onResponse = (r) => {
        const x = r.url();
        if (r.status() >= 400 || /\/api\/v1\/|\$\$\$call\$\$\$/.test(x)) traffic.push({at: Date.now(), m: r.request().method(), s: r.status(), u: short(x).slice(0, 220)});
        if (/\/api\/v1\/_submissions(\/assigned)?\?/.test(x) && r.request().method() === 'GET' && r.status() === 200) {
            r.json().then((j) => {
                for (const it of (j && j.items) || []) {
                    seen[it.id] = {stageId: it.stageId, rounds: (it.reviewRounds || []).map((q) => ({id: q.id, round: q.round, stageId: q.stageId, statusId: q.statusId})),
                        assignments: (it.reviewAssignments || []).map((a) => ({id: a.id, round: a.round, roundId: a.roundId, statusId: a.statusId, name: a.reviewerFullName}))};
                }
            }).catch(() => {});
        }
    };
    await openPage(app);
    const mark = () => Date.now();
    const net = (t0, re = /_submissions|reviewAssignments|decisions|reviewRound|\$\$\$call\$\$\$/) => traffic.filter((x) => x.at >= t0 && (x.s >= 400 || re.test(x.u))).map((x) => `${x.m} ${x.s} ${x.u.replace(/assignedWithRoles%5B%5D=/g, 'r=').slice(0, 200)}`);
    const fails = (t0) => ({server: traffic.filter((x) => x.at >= t0 && x.s >= 500).map((x) => `${x.m} ${x.s} ${x.u}`), script: errors.filter((e) => e.at >= t0).map((e) => e.msg), dialogs: dialogs.filter((d) => d.at >= t0)});

    // ------------------------------------------------------------------ reading the page
    async function readDash() {
        return page.evaluate(() => {
            const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
            const main = document.querySelector('#app-main') || document.body;
            const rows = [...main.querySelectorAll('table tbody tr')].map((tr) => ({cells: [...tr.children].map(t), buttons: [...tr.querySelectorAll('button')].map((b) => (b.getAttribute('aria-label') || t(b) || '').slice(0, 160))}));
            const nav = [...document.querySelectorAll('#app-nav a')].map((a) => ({text: t(a), href: (a.getAttribute('href') || '').replace(/^.*index\.php\/[^/]+\/(en\/)?/, '')}));
            return {url: location.pathname.replace(/^.*\/dashboard/, '…/dashboard') + location.search, h1: t(main.querySelector('h1')), rows, nav,
                denied: (document.body.innerText || '').includes('The current role does not have access to this operation.')};
        });
    }
    async function snap(name, extra = {}, {png = false} = {}) {
        let s;
        try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 200)}; }
        let d;
        try { d = await readDash(); } catch (e) { d = {error: flat(e.message, 200)}; }
        record(`k4-${name}`, {...s, read: d, ...extra});
        if (png) await shot(page, `k4-${name}`).catch(() => {});
        return {...d, notices: s.notices, dialogText: s.text && s.text.dialog};
    }
    async function sect(name, fn) {
        log(`== ${name}`);
        const t0 = mark();
        try { await fn(); } catch (e) {
            fact(`${name}.FAILED`, flat(String(e.stack || e).split('\n').slice(0, 6).join(' | '), 900));
            await snap(`zz-failed-${name}`, {}, {png: true}).catch(() => {});
        }
        fact(`${name}.fails`, fails(t0));
    }
    async function step(o, key, fn) {
        try { o[key] = await fn(); } catch (e) { o[key] = `FAILED ${flat(String(e.stack || e).split('\n').slice(0, 3).join(' | '), 400)}`; log('step failed', key, o[key]); }
    }
    async function go(url) {
        const r = await page.goto(url).catch((e) => ({err: flat(e.message, 200)}));
        await idle(page).catch(() => {});
        await page.locator('#app-main h1').first().waitFor({timeout: 15_000}).catch(() => {});
        await idle(page).catch(() => {});
        await page.waitForFunction(() => ![...document.querySelectorAll('#app-main table tbody tr')].some((tr) => /^\s*Loading/.test(tr.innerText)), null, {timeout: 15_000}).catch(() => {});
        await sleep(400);
        return r && typeof r.status === 'function' ? r.status() : r;
    }
    const dash = (ctx, q = '') => urlOf(`/index.php/${ctx}/en/dashboard/editorial${q}`);
    const as = async (user, ctx) => { for (const k of Object.keys(seen)) delete seen[k]; await signIn(page, user, ctx ? {contextPath: ctx} : {}); await idle(page).catch(() => {}); };
    const h1 = () => page.locator('#app-main h1').first();
    const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // a row by its title, matched whole and case-sensitively (screen-notes: a hasText filter is a substring)
    const row = (text) => page.locator('#app-main table tbody tr').filter({has: page.getByText(new RegExp(`(^|— )${esc(text)}\\s*$`))}).first();
    const IND = 'button[id^="headlessui-popover-button"], button[aria-haspopup]';
    async function indicators(title) {
        return row(title).locator(IND).evaluateAll((els) => els.map((b) => {
            const cls = [...new Set([...b.querySelectorAll('*')].concat([b]).flatMap((e) => String(e.getAttribute('class') || '').split(/\s+/)).filter((c) => /attention|negative|success|stroke-|fill-/.test(c)))].slice(0, 12);
            const num = b.querySelector('span[aria-hidden="true"]');
            return {name: (b.getAttribute('aria-label') || b.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 200), ring: num ? num.innerText.trim() : null, cls};
        })).catch((e) => [`err ${String(e.message).slice(0, 80)}`]);
    }
    const popPanel = (title) => row(title).locator('[id^="headlessui-popover-panel"]');
    async function openPopover(title, i) {
        await row(title).locator(IND).nth(i).click();
        await popPanel(title).first().waitFor({timeout: 10_000}).catch(() => {});
        await sleep(300);
        const p = popPanel(title).first();
        return {text: flat(await p.innerText().catch(() => null), 600), buttons: await p.getByRole('button').evaluateAll((els) => els.map((b) => (b.getAttribute('aria-label') || b.innerText || '').replace(/\s+/g, ' ').trim())).catch(() => [])};
    }
    async function closePopover(title) {
        if (await popPanel(title).count()) { await h1().click().catch(() => {}); await sleep(400); }
    }
    async function readAllPopovers(title) {
        const inds = await indicators(title);
        const out = [];
        for (let i = 0; i < inds.length; i++) {
            const p = await openPopover(title, i).catch((e) => ({err: flat(e.message, 120)}));
            out.push({...inds[i], popover: p});
            await closePopover(title);
        }
        return out;
    }
    const cellOf = async (title) => flat(await row(title).locator('td').nth(3).innerText().catch(() => null), 400);
    async function readRows(titles) {
        const out = {};
        for (const ti of titles) out[ti] = (await row(ti).count()) ? {cell: await cellOf(ti), buttons: await row(ti).getByRole('button').evaluateAll((els) => els.map((b) => (b.getAttribute('aria-label') || b.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80))).catch(() => []), ind: await indicators(ti)} : null;
        return out;
    }
    const topDialogText = async () => flat(await page.locator('[role="dialog"]:visible').last().innerText().catch(() => null), 500);
    const topDialogName = async () => page.locator('[role="dialog"]:visible').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') || (e.querySelector('h1,h2') ? e.querySelector('h1,h2').innerText.trim() : ''))).catch(() => []);
    async function closeTopDialog() {
        // an "Error" window over the opened one (a refused review assignment) is answered with its "OK" first
        for (let i = 0; i < 2; i++) {
            const err = page.locator('[role="dialog"]:visible').filter({has: page.getByRole('button', {name: 'OK', exact: true})}).filter({hasText: /^\s*Error/});
            if (!(await err.count())) break;
            await err.last().getByRole('button', {name: 'OK', exact: true}).click().catch(() => {});
            await sleep(800);
        }
        const d = page.locator('[role="dialog"]:visible').last();
        const btn = d.getByRole('button', {name: /^(Close|Cancel)$/}).first();
        if (await btn.count()) await btn.click().catch(() => {});
        else await d.getByRole('link', {name: 'Cancel', exact: true}).first().click().catch(() => {});
        await sleep(1200); await idle(page).catch(() => {});
    }
    async function mkCtx(key, users, extra = {}) {
        const t = tag(`u23vk4${key}`);
        const c = await app.api.createContext({tag: t, context: {name: `K4 ${key} ${t}`, acronym: 'K4', contactName: 'K4 Contact', contactEmail: `${t}c@mail.test`},
            users: users(t), ...extra});
        return {tag: t, path: c.path || t, ids: {}};
    }
    async function mkSub(C, k, spec) {
        try {
            const r = await app.api.createSubmission({tag: `${C.tag}${k}`, context: C.path, ...spec});
            C.ids[k] = r.submissionId;
            C.rounds = {...(C.rounds || {}), [k]: r.reviewRounds};
        } catch (e) { C.ids[k] = `error ${flat(e.message, 300)}`; }
        save();
    }
    const idxOf = async (ti, re) => (await indicators(ti)).findIndex((x) => re.test(x.name));
    // a popover button pressed alone: the window it opens, then closed by its own Close/Cancel; the refetch after
    async function pressIn(ti, idx, btn, key) {
        await openPopover(ti, idx);
        const t0 = mark();
        await popPanel(ti).first().getByRole('button', {name: btn, exact: true}).click();
        await sleep(2500); await idle(page).catch(() => {});
        const w = {pressed: btn, title: await topDialogText(), names: await topDialogName()};
        await snap(key);
        const t1 = mark();
        await closeTopDialog();
        await closePopover(ti);
        await sleep(800);
        w.netOpen = net(t0).filter((x) => !/\$\$\$call/.test(x) || /fetch|Review|reviewer/i.test(x)).slice(0, 6);
        w.netClose = net(t1).slice(0, 6);
        return w;
    }
    async function pressAllButtons(ti, re, key) {
        const k = await idxOf(ti, re);
        if (k < 0) return 'no indicator';
        const p = await openPopover(ti, k);
        await closePopover(ti);
        const out = {popover: p, windows: {}};
        for (const b of p.buttons.filter((x) => x && !/Reviewer\/|Anonymous|Open$|^Open /.test(x))) {
            const kk = await idxOf(ti, re);
            out.windows[b] = await pressIn(ti, kk, b, `${key}-${b.replace(/\W+/g, '-').toLowerCase()}`).catch((e) => `err ${flat(e.message, 120)}`);
        }
        return out;
    }
    // a list answer not caught yet (none since the sign-in): reload the view once
    const subBrief = async (id) => {
        if (!seen[id]) { await go(page.url()); await sleep(1500); }
        return seen[id] || null;
    };
    const allBriefs = async (ids) => { const out = {}; for (const [k, id] of Object.entries(ids)) out[k] = await subBrief(id); return out; };
    const workflowHeading = () => page.getByRole('heading', {name: /^Workflow:/});
    async function closeWorkflow() {
        await page.getByRole('dialog').filter({has: workflowHeading()}).getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {});
        await page.waitForURL((x) => !x.searchParams.get('workflowSubmissionId'), {timeout: 15_000}).catch(() => {});
        await idle(page).catch(() => {}); await sleep(600);
    }
    // the workflow panel's Reviewers list as the panel shows it (the round the panel lands on)
    async function readPanelReviewers(id, key) {
        await go(dash(S.cur, `?currentViewId=active&workflowSubmissionId=${id}`));
        await workflowHeading().first().waitFor({timeout: 30_000}).catch(() => {});
        await idle(page).catch(() => {}); await sleep(1200);
        const d = await snap(key, {}, {png: true});
        const tbl = page.getByRole('table', {name: 'Reviewers', exact: true}).first();
        const rows = await tbl.locator('tbody tr').allInnerTexts().then((a) => a.map((x) => flat(x, 200))).catch(() => []);
        const nav = await page.getByRole('dialog').filter({has: workflowHeading()}).locator('nav a, nav button').allInnerTexts().then((a) => a.map((x) => flat(x, 60)).filter(Boolean)).catch(() => []);
        const heading = flat(await workflowHeading().first().innerText().catch(() => null), 200);
        return {heading, rows, nav, dialog: flat(d.dialogText, 900)};
    }
    // the dashboard's "Assign Reviewers" opens the Add Reviewer form: search, select, add (as ReviewStagePages addReviewer)
    // search false: press the listed reviewer's button without searching first
    async function addReviewerFromRow(ti, name, key, {search: useSearch = true} = {}) {
        const {waitForLegacyFormSettled} = require(path.join(REPO, 'shared/playwright/support/legacy.js'));
        const o = {};
        await row(ti).getByRole('button', {name: 'Assign Reviewers', exact: true}).click();
        const modal = page.getByRole('dialog').filter({has: page.locator('.listPanel--selectReviewer')});
        const search = modal.locator('.listPanel--selectReviewer input.pkpSearch__input');
        await search.waitFor({timeout: 30_000});
        await idle(page).catch(() => {});
        o.window = await topDialogName();
        await snap(`${key}-a-add-reviewer`, {}, {png: true});
        o.locate = flat(await modal.locator('.listPanel--selectReviewer').innerText().catch(() => null), 900);
        const tS = mark();
        if (useSearch) { await search.fill(name); await search.press('Enter'); }
        await page.waitForFunction(() => {
            const ta = document.querySelector('#reviewerFormFooter textarea[name="personalMessage"]');
            const mce = window.tinyMCE || window.tinymce;
            return !!(ta && mce && mce.get(ta.id) && mce.get(ta.id).initialized);
        }, undefined, {timeout: 30_000});
        await sleep(800);
        await idle(page).catch(() => {});
        o.searchNet = net(tS, /users\/reviewers/).slice(0, 4);
        o.found = flat(await modal.locator('.listPanel--selectReviewer').innerText().catch(() => null), 300);
        const pick = modal.getByRole('button', {name: `Select ${name}`, exact: true});
        if (!(await pick.count())) { await snap(`${key}-search-empty`, {}, {png: true}); await closeTopDialog(); return {...o, notFound: true}; }
        await pick.click();
        await idle(page).catch(() => {});
        await modal.frameLocator('iframe[id^="personalMessage"]').locator('body').filter({hasText: /\S/}).waitFor({timeout: 30_000}).catch(() => {});
        await waitForLegacyFormSettled(page, modal);
        const t0 = mark();
        await modal.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        await modal.waitFor({state: 'detached', timeout: 30_000}).catch(() => {});
        await idle(page).catch(() => {}); await sleep(2500);
        o.net = net(t0).slice(0, 8);
        return o;
    }

    // ------------------------------------------------------------------ this chunk's own helpers
    const {waitForLegacyFormSettled} = require(path.join(REPO, 'shared/playwright/support/legacy.js'));
    const P = require(appPages('ojs', 'ReviewStagePages.js'));
    const seeOne = (reviewers) => ({decisions: [extDecision], reviewRounds: [isOMP ? {stage: 'external', reviewers} : {reviewers}]});
    const formWin = (id) => page.getByRole('dialog').filter({has: page.locator(`form#${id}`)});
    /** The top window as data: names, visible buttons and links, boxes, text. */
    const topWin = () => page.locator('[role="dialog"]:visible').last().evaluate((d) => {
        const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const t = (e) => (e.getAttribute('aria-label') || e.innerText || e.value || '').replace(/\s+/g, ' ').trim();
        return {
            heading: [...d.querySelectorAll('h1,h2')].filter(vis).map(t).filter(Boolean),
            buttons: [...d.querySelectorAll('button, input[type=submit]')].filter(vis).map((b) => `${t(b)}${b.disabled ? ' [disabled]' : ''}`).filter(Boolean).slice(0, 40),
            links: [...d.querySelectorAll('a')].filter(vis).map(t).filter(Boolean).slice(0, 20),
            selects: [...d.querySelectorAll('select')].filter(vis).map((s) => ({name: s.name, value: s.options[s.selectedIndex] && s.options[s.selectedIndex].text.trim()})),
            text: (d.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 1500),
        };
    }).catch((e) => ({err: flat(e.message, 160)}));
    /** Open the popover of the nth (re) indicator and press one button in it. */
    async function pressPop(ti, re, btn, {name = null} = {}) {
        const inds = await indicators(ti);
        for (let i = 0; i < inds.length; i++) {
            if (!re.test(inds[i].name)) continue;
            const p = await openPopover(ti, i);
            if (name && !p.text.includes(name)) { await closePopover(ti); continue; }
            await popPanel(ti).first().getByRole('button', {name: btn, exact: true}).click();
            return p;
        }
        throw new Error(`no indicator ${re} ${name || ''} in "${ti}": ${JSON.stringify(inds.map((x) => x.name))}`);
    }
    async function loaded(id) {
        const w = formWin(id);
        await w.locator(`form#${id}`).waitFor({timeout: 30_000});
        await waitForLegacyFormSettled(page, w).catch(() => {});
        await idle(page).catch(() => {});
        return w;
    }
    /** A letter window (unassign, cancel, resend, reinstate): the editor in, its submit pressed, the list read. */
    async function sendLetter(ti, re, btn, formId, submit, key, opts = {}) {
        const o = {popover: await pressPop(ti, re, btn, opts)};
        const w = await loaded(formId);
        await page.waitForFunction((f) => {
            const ta = document.querySelector(`form#${f} textarea[name="personalMessage"]`);
            const mce = window.tinyMCE || window.tinymce;
            return !ta || !!(mce && mce.get(ta.id) && mce.get(ta.id).initialized);
        }, formId, {timeout: 30_000}).catch(() => {});
        await sleep(1200);
        o.window = await topWin();
        await snap(`${key}-window`, {}, {png: true});
        const t0 = mark();
        await w.locator(`form#${formId}`).getByRole('button', {name: submit, exact: true}).click();
        await w.locator(`form#${formId}`).waitFor({state: 'hidden', timeout: 30_000}).catch(() => {});
        await idle(page).catch(() => {}); await sleep(2500);
        o.net = net(t0).slice(0, 6);
        await closePopover(ti);
        const d = await snap(`${key}-after`, {}, {png: true});
        o.notices = d.notices;
        o.onPage = {cell: await cellOf(ti), pops: await readAllPopovers(ti)};
        return o;
    }
    async function editDates(ti, re, dates, key, opts = {}) {
        await pressPop(ti, re, 'Edit Due Date', opts);
        const w = await loaded('editReviewForm');
        for (const [f, dt] of dates) await P.pickDate(page, w, f, dt);
        const t0 = mark();
        await w.getByRole('button', {name: 'OK', exact: true}).click();
        await w.locator('form#editReviewForm').waitFor({state: 'hidden', timeout: 30_000}).catch(() => {});
        await idle(page).catch(() => {}); await sleep(2500);
        await closePopover(ti);
        const d = await snap(key);
        return {net: net(t0).slice(0, 6), notices: d.notices, after: await readAllPopovers(ti)};
    }
    const viewHref = async (name) => page.evaluate((n) => {
        const a = [...document.querySelectorAll('#app-nav a')].find((x) => (x.innerText || '').replace(/\s+/g, ' ').trim().replace(/\s*[\d-]+$/, '').replace(/^\d+\s*/, '') === n);
        return a ? a.getAttribute('href') : null;
    }, name);
    const readerOpen = async (C, who, view = 'active') => {
        S.cur = C.path;
        await as(who === 'admin' ? 'admin' : `${C.tag}${who}`, C.path);
        await go(dash(C.path, `?currentViewId=${view}`));
    };
    const viewFor = (who) => (['mg', 'admin'].includes(who) ? 'active' : 'assigned-to-me');

    try {
        // ============================================================ rows (9e, 10, A20): every state, every reader
        const TITLES = ['Bare study', 'Second bare study', 'Pending study', 'Accepted study', 'Completed study', 'Confirmed study', 'Mixed study', 'Unread study', 'Declinedonly study', 'Cancelonly study', 'Cancel study', 'Single study', 'Detail study', 'Crowd study', 'Returned study', 'Newround study'];
        if (on('rows') && !isOPS) await sect('rows', async () => {
            if (!S.G) {
                const rv = (t, k, g) => u(t, k, ['externalReviewer'], g, 'Reviewer');
                const C = await mkCtx('g', (t) => [u(t, 'mg', ['manager'], 'Mara', 'Manager'), u(t, 'ed', ['editor'], 'Edda', 'Editor'), u(t, 'se', ['sectionEditor'], 'Sela', 'Section'),
                    u(t, 'fc', ['funding'], 'Fern', 'Funding'), u(t, 'au', ['author'], 'Ada', 'Author'),
                    rv(t, 'r1', 'Rae'), rv(t, 'r2', 'Ron'), rv(t, 'r3', 'Ria'), rv(t, 'r4', 'Rob'), rv(t, 'r5', 'Rua'), rv(t, 'r6', 'Rik'), rv(t, 'r7', 'Rio'), rv(t, 'r8', 'Rex')]);
                S.G = C; save();
                const t = C.tag;
                const team = [['ed', 'editor'], ['se', 'sectionEditor'], ['fc', 'funding']].map(([k, role]) => ({username: `${t}${k}`, role}));
                const R = (k, status, x = {}) => ({username: `${t}${k}`, status, ...x});
                const conf = {confirmed: true};
                const sub = (k, title, reviewers, extra = {}) => mkSub(C, k, {submitter: `${t}au`, title, participants: team, ...seeOne(reviewers), ...extra});
                await sub('bare', 'Bare study', []);
                await sub('bare2', 'Second bare study', []);
                await sub('pend', 'Pending study', [R('r1', 'invited'), R('r2', 'invited'), R('r3', 'declined')]);
                await sub('acc', 'Accepted study', [R('r4', 'accepted')]);
                await sub('done', 'Completed study', [R('r5', 'completed')]);
                await sub('conf', 'Confirmed study', [R('r6', 'completed', conf)]);
                await sub('mixd', 'Mixed study', [R('r6', 'completed', conf), R('r8', 'invited')]);
                await sub('unread', 'Unread study', [R('r6', 'completed', conf), R('r8', 'completed')]);
                await sub('donly', 'Declinedonly study', [R('r7', 'declined')]);
                await sub('conly', 'Cancelonly study', [R('r7', 'accepted')]);
                await sub('canc', 'Cancel study', [R('r8', 'accepted'), R('r2', 'completed')]);
                await sub('single', 'Single study', [R('r1', 'invited')]);
                await sub('detail', 'Detail study', [R('r1', 'invited')]);
                await sub('crowd', 'Crowd study', [R('r1', 'invited'), R('r2', 'accepted'), R('r3', 'declined'), R('r4', 'completed'), R('r5', 'completed', conf), R('r6', 'invited'), R('r7', 'accepted'), R('r8', 'completed')]);
                await sub('ret', 'Returned study', [R('r6', 'completed', conf)], {decisions: [extDecision, 'accept', 'backFromCopyediting']});
                await sub('newr', 'Newround study', [R('r6', 'completed', conf)], {decisions: [extDecision, 'newExternalReviewRound']});
                // a journal or press whose default review type is open, and one-side anonymous
                for (const [k, mode] of [['open', 'open'], ['anon', 'anonymous']]) {
                    const M = await mkCtx(k, (x) => [u(x, 'mg', ['manager'], 'Mara', 'Manager'), u(x, 'au', ['author'], 'Ada', 'Author'), u(x, 'r1', ['externalReviewer'], 'Rae', 'Reviewer')], {review: {defaultReviewMode: mode}});
                    S[`T${k}`] = M;
                    await mkSub(M, 'one', {submitter: `${M.tag}au`, title: 'Type study', ...seeOne([{username: `${M.tag}r1`, status: 'invited'}])});
                }
            }
            const C = S.G;
            fact('rows.seed', {ctx: C.path, ids: C.ids});
            for (const who of ['mg', 'admin', 'ed', 'se', 'fc']) {
                const o = {};
                await readerOpen(C, who, viewFor(who));
                const d = await snap(`r-${who}`, {}, {png: true});
                o.h1 = d.h1;
                o.rows = await readRows(TITLES);
                o.pops = {};
                for (const ti of who === 'mg' ? TITLES : ['Pending study', 'Crowd study', 'Returned study']) await step(o.pops, ti, () => readAllPopovers(ti));
                if (who === 'mg') o.api = await allBriefs(C.ids);
                fact(`rows.${who}`, o);
            }
            for (const k of ['open', 'anon']) {
                const o = {};
                await readerOpen(S[`T${k}`], 'mg');
                await openPopover('Type study', 0);
                await snap(`r-type-${k}`, {}, {png: true});
                o.popover = flat(await popPanel('Type study').first().innerText(), 500);
                await step(o, 'iconPressed', async () => {
                    const icon = popPanel('Type study').first().locator('button').first();
                    const name = flat(await icon.innerText());
                    await icon.click(); await sleep(500);
                    await snap(`r-type-${k}-icon`, {}, {png: true});
                    return {name, popoverAfter: flat(await popPanel('Type study').first().innerText().catch(() => null), 500), dialogs: await topDialogName()};
                });
                fact(`rows.type-${k}`, o);
            }
        });

        // ============================================================ press (10, v11), as the unassigned manager
        if (on('press') && !isOPS) await sect('press', async () => {
            const C = S.G;
            const b = {};
            await readerOpen(C, 'mg');
            const all = async (k, ti, re) => { await step(b, k, () => pressAllButtons(ti, re, `p-${k}`)); fact('press.buttons', b); };
            await all('awaiting', 'Pending study', /Awaiting Response/);
            await all('declined', 'Pending study', /declined/i);
            await all('accepted', 'Accepted study', /Ongoing/);
            await all('confirmed', 'Confirmed study', /confirmed/i);
            // the popover's own ways out: Escape, a press elsewhere, a second press on the indicator
            const po = {};
            await step(po, 'escape', async () => { await openPopover('Accepted study', 0); await popPanel('Accepted study').first().press('Escape'); await sleep(500); return popPanel('Accepted study').count(); });
            await step(po, 'again', async () => { await closePopover('Accepted study'); await openPopover('Accepted study', 0); await row('Accepted study').locator(IND).first().click(); await sleep(500); return popPanel('Accepted study').count(); });
            await step(po, 'elsewhere', async () => { await closePopover('Accepted study'); await openPopover('Accepted study', 0); await h1().click(); await sleep(500); return popPanel('Accepted study').count(); });
            await closePopover('Accepted study');
            fact('press.popoverWaysOut', po);
            // v11: the unread review, closed without "Confirm", then confirmed
            const v = {};
            await step(v, 'first', async () => { const p = await pressPop('Completed study', /completed/i, 'View unread recommendation'); await loaded('readReviewForm'); await sleep(1500); const w = await topWin(); await snap('p-v11-window', {}, {png: true}); await closeTopDialog(); await closePopover('Completed study'); return {popover: p, window: w}; });
            await step(v, 'afterClose', async () => readAllPopovers('Completed study'));
            await step(v, 'confirm', async () => {
                await pressPop('Completed study', /completed/i, 'View recommendation');
                const w = await loaded('readReviewForm'); await sleep(1000);
                const t0 = mark();
                await w.locator('form#readReviewForm').getByRole('button', {name: 'Confirm', exact: true}).click();
                await w.locator('form#readReviewForm').waitFor({state: 'hidden', timeout: 30_000}).catch(() => {});
                await idle(page).catch(() => {}); await sleep(2500); await closePopover('Completed study');
                const d = await snap('p-v11-confirmed', {}, {png: true});
                return {net: net(t0).slice(0, 6), notices: d.notices, dialogs: await topDialogName(), cell: await cellOf('Completed study'), pops: await readAllPopovers('Completed study')};
            });
            await go(dash(C.path, '?currentViewId=active'));
            await step(v, 'reload', async () => ({cell: await cellOf('Completed study'), pops: await readAllPopovers('Completed study')}));
            fact('press.v11', v);
            // "Confirm" in the window "View details" opens on a request nobody answered
            const dt = {};
            await step(dt, 'open', async () => { const p = await pressPop('Detail study', /Awaiting/, 'View details'); await loaded('readReviewForm'); await sleep(1500); const w = await topWin(); await snap('p-detail-window', {}, {png: true}); return {popover: p, window: w}; });
            await step(dt, 'confirm', async () => {
                const f = page.locator('form#readReviewForm');
                const t0 = mark();
                await f.getByRole('button', {name: 'Confirm', exact: true}).click();
                await f.waitFor({state: 'hidden', timeout: 15_000}).catch(() => {});
                await idle(page).catch(() => {}); await sleep(2500);
                const open = await f.isVisible().catch(() => false);
                const d = await snap('p-detail-confirmed', {}, {png: true});
                const r = {stillOpen: open, notices: d.notices, net: net(t0).slice(0, 8)};
                if (open) await closeTopDialog();
                await closePopover('Detail study');
                return {...r, cell: await cellOf('Detail study'), pops: await readAllPopovers('Detail study')};
            });
            await go(dash(C.path, '?currentViewId=active'));
            await step(dt, 'reload', async () => ({cell: await cellOf('Detail study'), pops: await readAllPopovers('Detail study')}));
            fact('press.detailsOfUnanswered', dt);
            // "Edit Due Date": the ways out of a changed window, the caret in the box and out of it
            const wo = {};
            for (const [k, out, caretIn] of [['x-caret-in', 'Close', true], ['x-caret-out', 'Close', false], ['cancel', 'Cancel', false]]) {
                await step(wo, k, async () => {
                    const t0 = mark();
                    await pressPop('Accepted study', /Ongoing/, 'Edit Due Date');
                    const w = await loaded('editReviewForm');
                    const box = w.locator('input[name="reviewDueDate-removed"]');
                    const before = await box.inputValue();
                    await box.click(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.press('Delete');
                    await box.pressSequentially(ymd(daysFromNow(40)));
                    if (!caretIn) { await page.keyboard.press('Tab'); await sleep(400); }
                    await snap(`p-edit-${k}`);
                    if (out === 'Close') await w.getByRole('button', {name: 'Close', exact: true}).first().click();
                    else await w.locator('form#editReviewForm').getByRole('link', {name: 'Cancel', exact: true}).or(w.locator('form#editReviewForm').getByRole('button', {name: 'Cancel', exact: true})).click();
                    await sleep(1500); await idle(page).catch(() => {});
                    const r = {before, asked: dialogs.filter((d) => d.at >= t0).map((d) => d.message), open: await page.locator('form#editReviewForm').isVisible().catch(() => false), net: net(t0).slice(0, 6)};
                    if (r.open) await closeTopDialog();
                    await closePopover('Accepted study');
                    r.after = (await indicators('Accepted study')).map((x) => x.ring);
                    return r;
                });
            }
            fact('press.editWaysOut', wo);
            // the due dates: tomorrow, yesterday (request), yesterday (review)
            const due = {};
            await step(due, 'reqTomorrow', () => editDates('Pending study', /Awaiting/, [['responseDueDate', daysFromNow(1)]], 'p-due-tomorrow', {name: 'Rae Reviewer'}));
            await step(due, 'reqYesterday', () => editDates('Pending study', /Awaiting/, [['responseDueDate', daysFromNow(-1)]], 'p-due-req-yesterday', {name: 'Ron Reviewer'}));
            await step(due, 'revYesterday', () => editDates('Accepted study', /Ongoing/, [['responseDueDate', daysFromNow(-3)], ['reviewDueDate', daysFromNow(-1)]], 'p-due-rev-yesterday'));
            await step(due, 'crowdReqWeek', () => editDates('Crowd study', /Awaiting/, [['responseDueDate', daysFromNow(-7)]], 'p-due-crowd', {name: 'Rik Reviewer'}));
            fact('press.due', due);
            await go(dash(C.path, '?currentViewId=active'));
            const sh = await snap('p-due-reload', {}, {png: true});
            fact('press.dueReload', {h1: sh.h1, pend: await readAllPopovers('Pending study'), acc: await readAllPopovers('Accepted study'), rows: await readRows(['Pending study', 'Accepted study', 'Crowd study'])});
            await all('reqOverdue', 'Pending study', /overdue/i);
            await all('revOverdue', 'Accepted study', /overdue/i);
            // cancel, reinstate, unassign, resend: carried through
            const act = {};
            const keep = async (k, fn) => { await step(act, k, fn); fact('press.acts', act); };
            await keep('cancel', () => sendLetter('Cancelonly study', /Ongoing/, 'Cancel Reviewer', 'unassignReviewerForm', 'Cancel Reviewer', 'p-cancel'));
            await go(dash(C.path, '?currentViewId=active'));
            await keep('cancelReload', async () => ({cell: await cellOf('Cancelonly study'), pops: await readAllPopovers('Cancelonly study')}));
            await all('cancelled', 'Cancelonly study', /cancelled/i);
            await keep('panelCancelled', async () => {
                const p = await readPanelReviewers(C.ids.conly, 'p-panel-cancelled');
                return {rows: p.rows, status: flat((p.dialog.match(/Round 1 Status.{0,120}/) || [''])[0]), windows: await panelWindows('Rio Reviewer', ['Reinstate Reviewer'], 'p-panel-cancelled')};
            });
            await go(dash(C.path, '?currentViewId=active'));
            await keep('reinstate', () => sendLetter('Cancelonly study', /cancelled/i, 'Reinstate Reviewer', 'reinstateReviewerForm', 'Reinstate Reviewer', 'p-reinstate'));
            await keep('cancelBeside', () => sendLetter('Cancel study', /Ongoing/, 'Cancel Reviewer', 'unassignReviewerForm', 'Cancel Reviewer', 'p-cancel-beside'));
            await keep('cancelDeclined', () => sendLetter('Crowd study', /declined/i, 'Cancel Reviewer', 'unassignReviewerForm', 'Cancel Reviewer', 'p-cancel-declined').then((x) => x, async (e) => { throw e; }));
            await go(dash(C.path, '?currentViewId=active'));
            await keep('unassign', () => sendLetter('Single study', /Awaiting/, 'Unassign', 'unassignReviewerForm', 'Unassign Reviewer', 'p-unassign'));
            await keep('resend', () => sendLetter('Declinedonly study', /declined/i, 'Resend Review Request', 'resendRequestReviewerForm', 'Resend Review Request', 'p-resend'));
            await go(dash(C.path, '?currentViewId=active'));
            await keep('reload', async () => ({rows: await readRows(TITLES), resend: await readAllPopovers('Declinedonly study')}));
            // "Assign Reviewers" from the row
            const as1 = {};
            await step(as1, 'closeTyped', async () => {
                const t0 = mark();
                await row('Bare study').getByRole('button', {name: 'Assign Reviewers', exact: true}).click();
                const s = page.locator('.listPanel--selectReviewer input.pkpSearch__input');
                await s.waitFor({timeout: 30_000}); await idle(page).catch(() => {});
                const w = await topWin();
                await s.pressSequentially('Rae'); await sleep(1200); await idle(page).catch(() => {});
                await snap('p-add-typed', {}, {png: true});
                await closeTopDialog();
                return {window: {heading: w.heading, buttons: w.buttons.slice(0, 12)}, asked: dialogs.filter((d) => d.at >= t0).map((d) => d.message), cell: await cellOf('Bare study')};
            });
            await step(as1, 'assign', () => addReviewerFromRow('Bare study', 'Rex Reviewer', 'p-add'));
            await step(as1, 'onPage', async () => { await snap('p-add-after', {}, {png: true}); return {cell: await cellOf('Bare study'), pops: await readAllPopovers('Bare study')}; });
            fact('press.assign', as1);
            // the Reviewers panel's windows for the same reviewers (v11)
            const pw = {};
            await step(pw, 'awaiting', async () => { const p = await readPanelReviewers(C.ids.pend, 'p-panel-pend'); return {rows: p.rows, tomorrow: await panelWindows('Rae Reviewer', ['Review Details', 'Edit', 'Unassign Reviewer'], 'p-panel-await'), declined: await panelWindows('Ria Reviewer', ['Resend Review Request', 'Review Details', 'Cancel Reviewer'], 'p-panel-declined')}; });
            await step(pw, 'accepted', async () => { const p = await readPanelReviewers(C.ids.acc, 'p-panel-acc'); return {rows: p.rows, w: await panelWindows('Rob Reviewer', ['Cancel Reviewer'], 'p-panel-acc')}; });
            await step(pw, 'unread', async () => {
                const p = await readPanelReviewers(C.ids.unread, 'p-panel-unread');
                const r = page.getByRole('dialog').getByRole('row').filter({hasText: 'Rex Reviewer'}).first();
                const buttons = await r.getByRole('button').allInnerTexts();
                await r.getByRole('button', {name: 'Read Review', exact: true}).click();
                await loaded('readReviewForm'); await sleep(1200);
                const w = await topWin(); await snap('p-panel-read-review', {}, {png: true});
                await closeTopDialog();
                return {rows: p.rows, buttons, window: w, w: await panelWindows('Rex Reviewer', ['Review Details'], 'p-panel-unread')};
            });
            await go(dash(C.path, '?currentViewId=active'));
            await step(pw, 'unreadPopoverAfterPanel', () => readAllPopovers('Unread study'));
            fact('press.panel', pw);
        });
        /** The menu of one reviewer's row in the open workflow panel, and the windows the named entries open. */
        async function panelWindows(name, entries, key) {
            const o = {};
            const r = () => page.getByRole('dialog').getByRole('row').filter({hasText: name}).first();
            await r().getByRole('button', {name: /More Actions/}).click();
            const menu = page.getByRole('menu');
            await menu.getByRole('menuitem').first().waitFor({timeout: 15_000});
            o.menu = (await menu.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 60));
            await r().getByRole('button', {name: /More Actions/}).click({timeout: 3000}).catch(async () => { await menu.first().press('Escape'); });
            await sleep(500);
            for (const e of entries) {
                await step(o, e, async () => {
                    if (!(await page.getByRole('menu').count())) await r().getByRole('button', {name: /More Actions/}).click();
                    await page.getByRole('menuitem', {name: e, exact: true}).click();
                    await sleep(2500); await idle(page).catch(() => {});
                    const w = await topWin(); await snap(`${key}-${e.replace(/\W+/g, '-').toLowerCase()}`);
                    await closeTopDialog();
                    return {heading: w.heading, text: flat(w.text, 260)};
                });
            }
            return o;
        }

        // ============================================================ after (A21 browser zones, the colors)
        if (on('after') && !isOPS) await sect('after', async () => {
            const C = S.G, o = {nodeNow: new Date().toISOString()};
            await readerOpen(C, 'mg');
            const cdp = await page.context().newCDPSession(page);
            for (const tz of ['UTC', 'Pacific/Kiritimati', 'Pacific/Pago_Pago']) {
                await cdp.send('Emulation.setTimezoneOverride', {timezoneId: tz});
                await go(dash(C.path, '?currentViewId=active'));
                await snap(`t-${tz.replace(/\W+/g, '-')}`);
                o[tz] = {local: await page.evaluate(() => new Date().toString()), siteZone: await page.evaluate(() => window.pkp && window.pkp.context && window.pkp.context.timeZone), pend: await readAllPopovers('Pending study'), acc: await readAllPopovers('Accepted study')};
            }
            await cdp.send('Emulation.setTimezoneOverride', {timezoneId: ''}).catch(() => {});
            fact('after.zones', o);
            await go(dash(C.path, '?currentViewId=active'));
            await sleep(6000);
            await snap('t-colors', {}, {png: true});
            fact('after.colors', await page.evaluate(() => {
                const col = (e, prop) => (e ? getComputedStyle(e)[prop] : null);
                const badge = (n) => { const l = [...document.querySelectorAll('#app-nav a')].find((a) => a.innerText.includes(n)); const s = l && [...l.querySelectorAll('span')].find((x) => /^\s*\d+\s*$/.test(x.innerText || '')); return s ? {n: s.innerText.trim(), bg: col(s, 'backgroundColor'), color: col(s, 'color')} : null; };
                const rows = [...document.querySelectorAll('#app-main table tbody tr')].map((tr) => ({row: tr.innerText.replace(/\s+/g, ' ').slice(0, 60), ind: [...tr.querySelectorAll('td button[id^="headlessui-popover-button"]')].map((b) => {
                    const shapes = [...b.querySelectorAll('circle, path, svg, div, span')].map((e) => ({tag: e.tagName, cls: String(e.getAttribute('class') || ''), stroke: col(e, 'stroke'), fill: col(e, 'fill'), color: col(e, 'color'), bg: col(e, 'backgroundColor')})).filter((x) => /stroke-|fill-|text-|bg-/.test(x.cls));
                    return {name: b.innerText.replace(/\s+/g, ' ').trim().slice(0, 70), shapes: shapes.slice(0, 6)};
                })}));
                return {overdue: badge('Reviews overdue'), active: badge('Active submissions'), rows};
            }));
        });

        // ============================================================ roles (10): what an assigned editor's and assistant's press does
        if (on('roles') && !isOPS) await sect('roles', async () => {
            const C = S.G;
            for (const who of ['se', 'fc']) {
                const o = {};
                const keep = async (k, fn) => { await step(o, k, fn); fact(`roles.${who}`, o); };
                await readerOpen(C, who, 'assigned-to-me');
                const d = await snap(`o-${who}`, {}, {png: true}); o.h1 = d.h1;
                await keep('rows', () => readRows(TITLES));
                for (const [k, ti, re] of [['reqOverdue', 'Pending study', /overdue/i], ['awaiting', 'Pending study', /Awaiting/], ['declined', 'Pending study', /declined/i], ['revOverdue', 'Accepted study', /overdue/i], ['accepted', 'Crowd study', /Ongoing/], ['completed', 'Crowd study', /completed/i], ['confirmed', 'Confirmed study', /confirmed/i], ['cancelled', 'Cancel study', /cancelled/i]]) {
                    await keep(k, () => pressAllButtons(ti, re, `o-${who}-${k}`));
                }
                if (who === 'se') await keep('editDue', () => editDates('Crowd study', /Awaiting/, [['responseDueDate', daysFromNow(5)]], 'o-se-due', {name: 'Rae Reviewer'}));
                if (who === 'fc') {
                    await keep('cancel', () => sendLetter('Crowd study', /Ongoing/, 'Cancel Reviewer', 'unassignReviewerForm', 'Cancel Reviewer', 'o-fc-cancel', {name: 'Ron Reviewer'}));
                    await keep('assign', () => addReviewerFromRow('Second bare study', 'Rae Reviewer', 'o-fc-add'));
                    await keep('assignListed', () => addReviewerFromRow('Second bare study', 'Rae Reviewer', 'o-fc-add-listed', {search: false}));
                    await keep('assigned', async () => ({cell: await cellOf('Second bare study'), pops: await readAllPopovers('Second bare study')}));
                }
            }
        });

        // ============================================================ rec (9f)
        if (on('rec') && !isOPS) await sect('rec', async () => {
            W.startPart(`k4-rec`);
            if (!S.R) {
                const C = await mkCtx('r', (t) => [u(t, 'mg', ['manager'], 'Mara', 'Manager'), u(t, 'ed', ['editor'], 'Edda', 'Editor'), u(t, 'sd', ['sectionEditor'], 'Sid', 'Decider'),
                    u(t, 's1', ['sectionEditor'], 'Sam', 'Recone'), u(t, 's2', ['sectionEditor'], 'Sue', 'Rectwo'), u(t, 'fc', ['funding'], 'Fern', 'Funding'), u(t, 'au', ['author'], 'Ada', 'Author'),
                    u(t, 'r1', ['externalReviewer'], 'Rae', 'Reviewer'), u(t, 'r2', ['externalReviewer'], 'Ron', 'Reviewer')]);
                S.R = C; save();
                const t = C.tag;
                const ro = (k) => ({username: `${t}${k}`, role: 'sectionEditor', recommendOnly: true});
                const team = [{username: `${t}ed`, role: 'editor'}, {username: `${t}sd`, role: 'sectionEditor'}, ro('s1'), ro('s2'), {username: `${t}fc`, role: 'funding'}];
                const R = (k, status, x = {}) => ({username: `${t}${k}`, status, ...x});
                const sub = (k, title, reviewers, participants = team) => mkSub(C, k, {submitter: `${t}au`, title, participants, ...seeOne(reviewers)});
                await sub('bare', 'Recbare study', []);
                await sub('pend', 'Recpending study', [R('r1', 'invited'), R('r2', 'accepted')]);
                await sub('done', 'Reccompleted study', [R('r1', 'completed')]);
                await sub('conf', 'Recconfirmed study', [R('r1', 'completed', {confirmed: true})]);
                await sub('decl', 'Recdeclined study', [R('r1', 'declined')]);
                await sub('sole', 'Recsole study', [R('r1', 'invited')], [{username: `${t}ed`, role: 'editor'}, ro('s1')]);
                await sub('none', 'Recundecided study', [R('r1', 'invited')], [ro('s1')]);
            }
            const C = S.R;
            fact('rec.seed', {ctx: C.path, ids: C.ids});
            const T = ['Recbare study', 'Recpending study', 'Reccompleted study', 'Recconfirmed study', 'Recdeclined study', 'Recsole study', 'Recundecided study'];
            const readAll = async (key, whos = ['ed', 'sd', 'mg', 's1', 's2', 'fc']) => {
                const o = {};
                for (const who of whos) {
                    await readerOpen(C, who, viewFor(who));
                    await snap(`rec-${key}-${who}`, {}, {png: true});
                    const rows = await readRows(T);
                    o[who] = Object.fromEntries(T.map((ti) => [ti, rows[ti] && {cell: rows[ti].cell, n: rows[ti].ind.length, buttons: rows[ti].buttons.filter((x) => /^(Assign Reviewers|View)$/.test(x))}]));
                }
                fact(`rec.${key}`, o);
            };
            await readAll('before', ['ed', 'sd', 'mg', 'admin', 's1', 's2', 'fc']);
            const o = {};
            const recommend = async (who, k, button, label) => step(o, label, async () => {
                await as(`${C.tag}${who}`, C.path);
                const a = {page, ctx: C.path, app};
                await W.openEditorial(a, C.ids[k], `${label}-before`);
                const steps = await K2.decide(app, a, button, label);
                return steps;
            });
            await recommend('s1', 'pend', 'Recommend Accept', 's1-pend');
            await recommend('s1', 'conf', 'Recommend Accept', 's1-conf');
            await recommend('s1', 'sole', 'Recommend Decline', 's1-sole');
            await recommend('s1', 'done', 'Recommend Accept', 's1-done');
            fact('rec.acts', o);
            await readAll('one');
            await recommend('s2', 'pend', 'Recommend Accept', 's2-pend');
            await recommend('s2', 'conf', 'Recommend Accept', 's2-conf');
            fact('rec.acts', o);
            await readAll('both');
            // the deciding editor's own decisions after the recommendations: revisions, and a new round
            await step(o, 'ed-revisions', async () => {
                await as(`${C.tag}ed`, C.path);
                const a = {page, ctx: C.path, app};
                await W.openEditorial(a, C.ids.conf, 'ed-conf-before');
                const c = await K2.openChoice(a, 'ed-conf-choice');
                await c.modal.getByRole('button', {name: 'Next', exact: true}).click();
                return K2.finishDecision(app, a, 'ed-conf-revisions');
            });
            await step(o, 'ed-newround', async () => {
                const a = {page, ctx: C.path, app};
                await W.openEditorial(a, C.ids.done, 'ed-done-before');
                return K2.decide(app, a, 'Create New Review Round', 'ed-done-newround');
            });
            fact('rec.acts', o);
            await readAll('decided');
        });

        // ============================================================ revs (9e's revision sentences)
        if (on('revs') && !isOPS) await sect('revs', async () => {
            W.startPart('k4-revs');
            if (!S.V) {
                const C = await mkCtx('v', (t) => [u(t, 'ed', ['editor'], 'Edda', 'Editor'), u(t, 'au', ['author'], 'Ada', 'Author'), u(t, 'r1', ['externalReviewer'], 'Rae', 'Reviewer'), u(t, 'r2', ['externalReviewer'], 'Ron', 'Reviewer')]);
                S.V = C; save();
                for (const [k, ti] of [['rq', 'Request study'], ['rs', 'Resubmit study']]) {
                    await mkSub(C, k, {submitter: `${C.tag}au`, title: ti, participants: [{username: `${C.tag}ed`, role: 'editor'}], ...seeOne([{username: `${C.tag}r1`, status: 'completed'}, {username: `${C.tag}r2`, status: 'invited'}])});
                }
            }
            const C = S.V, T = ['Request study', 'Resubmit study'], a = {page, ctx: C.path, app}, o = {};
            fact('revs.seed', {ctx: C.path, ids: C.ids});
            await as(`${C.tag}ed`, C.path);
            for (const [k, newRound] of [['rq', false], ['rs', true]]) await step(o, `${k}.decision`, async () => {
                await W.openEditorial(a, C.ids[k], `${k}-ed-before`);
                const c = await K2.openChoice(a, `${k}-choice`);
                await c.modal.getByRole('radio', {name: newRound ? /will be subject/ : /will not be subject/}).check();
                await c.modal.getByRole('button', {name: 'Next', exact: true}).click();
                return {radios: c.radios, steps: await K2.finishDecision(app, a, `${k}-decision`)};
            });
            await readerOpen(C, 'ed');
            await snap('v-requested', {}, {png: true});
            o.requested = {rows: await readRows(T), pops: await readAllPopovers('Request study')};
            await as(`${C.tag}au`, C.path);
            for (const k of ['rq', 'rs']) await step(o, `${k}.upload`, async () => {
                await W.openAuthor(a, C.ids[k], `${k}-au-before`);
                await page.getByRole('button', {name: 'Upload revisions', exact: true}).first().click();
                await P.uploadViaWizard(page, {genre: GENRE, file: W.txtNamed(`${C.tag}${k}-rev.txt`)});
                return W.statusText(await W.reread(a, `${k}-au-after`));
            });
            await readerOpen(C, 'ed');
            await snap('v-uploaded', {}, {png: true});
            o.uploaded = {rows: await readRows(T), pops: await readAllPopovers('Request study')};
            fact('revs', o);
        });

        // ============================================================ minimum (9e, the Settings bullet)
        if (on('minimum') && !isOPS) await sect('minimum', async () => {
            const T = ['Minone study', 'Minmixed study', 'Mintwo study', 'Minunread study', 'Mindeclined study', 'Minbare study', 'Mininternal study'];
            const read = async (C, key) => {
                await go(dash(C.path, '?currentViewId=active'));
                await snap(`n-${key}`, {}, {png: true});
                const rows = await readRows(T);
                const o = {active: Object.fromEntries(T.map((ti) => [ti, rows[ti] && rows[ti].cell]))};
                const href = await viewHref('Needs reviews');
                await go(href && !/^http/.test(href) ? app.url(href) : href || dash(C.path, '?currentViewId=needs-reviews'));
                const d = await snap(`n-${key}-needs`);
                o.needs = {h1: d.h1, rows: d.rows.map((r) => flat(r.cells[1], 80))};
                fact(`minimum.${key}`, o);
            };
            for (const [key, min] of [['M1', 1], ['M2', 2]]) {
                if (!S[key]) {
                    const C = await mkCtx(key.toLowerCase(), (t) => [u(t, 'mg', ['manager'], 'Mara', 'Manager'), u(t, 'au', ['author'], 'Ada', 'Author'),
                        u(t, 'r1', ['externalReviewer'], 'Rae', 'Reviewer'), u(t, 'r2', ['externalReviewer'], 'Ron', 'Reviewer'), u(t, 'r3', ['externalReviewer'], 'Ria', 'Reviewer'),
                        ...(isOMP ? [u(t, 'i1', ['internalReviewer'], 'Ida', 'Inward')] : [])], {review: {numReviewsPerSubmission: min}});
                    S[key] = C; save();
                    const R = (k, status, x = {}) => ({username: `${C.tag}${k}`, status, ...x}), conf = {confirmed: true};
                    const sub = (k, title, reviewers) => mkSub(C, k, {submitter: `${C.tag}au`, title, ...seeOne(reviewers)});
                    await sub('one', 'Minone study', [R('r1', 'completed', conf)]);
                    await sub('mixed', 'Minmixed study', [R('r1', 'completed', conf), R('r2', 'invited')]);
                    await sub('two', 'Mintwo study', [R('r1', 'completed', conf), R('r2', 'completed', conf), R('r3', 'invited')]);
                    await sub('unread', 'Minunread study', [R('r1', 'completed')]);
                    await sub('decl', 'Mindeclined study', [R('r1', 'declined')]);
                    await sub('bare', 'Minbare study', []);
                    if (isOMP) await mkSub(C, 'int', {submitter: `${C.tag}au`, title: 'Mininternal study', decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: [R('i1', 'completed', conf)]}]});
                }
                fact(`minimum.${key}.seed`, {ctx: S[key].path, min, ids: S[key].ids});
                await readerOpen(S[key], 'mg');
                await read(S[key], `${key}-seeded`);
            }
            // the setting changed on screen: 1 to 2, then emptied
            const C = S.M1, o = {};
            await readerOpen(C, 'mg');
            const {ReviewSettingsPage} = require(path.join(REPO, 'shared/playwright/pages/ReviewSettingsPages.js'));
            for (const v of ['2', '']) await step(o, `set-${v || 'empty'}`, async () => {
                const st = new ReviewSettingsPage(page, C.path);
                await page.goto(app.url(`/index.php/${C.path}/management/settings/workflow`));
                await idle(page).catch(() => {});
                await st.goto('Setup');
                const box = page.locator('#reviewSetup input[name="numReviewsPerSubmission"]');
                const before = await box.inputValue();
                const group = flat(await box.locator('xpath=ancestor::*[contains(@class,"pkpFormField")][1]').innerText(), 500);
                await snap(`n-setting-${v || 'empty'}`, {}, {png: true});
                await box.fill(v);
                await st.setup.save();
                return {before, group};
            }).then(() => read(C, `M1-set-${v || 'empty'}`));
            fact('minimum.setting', o);
        });

        // ============================================================ minrec (9e's minimum beside 9f's recommending editors; also run with `minimum`)
        if ((on('minrec') || on('minimum')) && !isOPS) await sect('minrec', async () => {
            const T = ['Minrecone study', 'Minrecmixed study', 'Minrecbare study'];
            if (!S.MR) {
                const C = await mkCtx('q', (t) => [u(t, 'mg', ['manager'], 'Mara', 'Manager'), u(t, 'ed', ['editor'], 'Edda', 'Editor'), u(t, 's1', ['sectionEditor'], 'Sam', 'Recone'),
                    u(t, 'fc', ['funding'], 'Fern', 'Funding'), u(t, 'au', ['author'], 'Ada', 'Author'), u(t, 'r1', ['externalReviewer'], 'Rae', 'Reviewer'), u(t, 'r2', ['externalReviewer'], 'Ron', 'Reviewer')],
                {review: {numReviewsPerSubmission: 1}});
                S.MR = C; save();
                const team = [{username: `${C.tag}ed`, role: 'editor'}, {username: `${C.tag}s1`, role: 'sectionEditor', recommendOnly: true}, {username: `${C.tag}fc`, role: 'funding'}];
                const conf = {username: `${C.tag}r1`, status: 'completed', confirmed: true};
                await mkSub(C, 'one', {submitter: `${C.tag}au`, title: T[0], participants: team, ...seeOne([conf])});
                await mkSub(C, 'mixed', {submitter: `${C.tag}au`, title: T[1], participants: team, ...seeOne([conf, {username: `${C.tag}r2`, status: 'invited'}])});
                await mkSub(C, 'bare', {submitter: `${C.tag}au`, title: T[2], participants: team, ...seeOne([])});
            }
            const o = {ctx: S.MR.path};
            for (const who of ['ed', 'mg', 's1', 'fc']) {
                await readerOpen(S.MR, who, viewFor(who));
                await snap(`n-minrec-${who}`, {}, {png: true});
                const rows = await readRows(T);
                o[who] = Object.fromEntries(T.map((ti) => [ti, rows[ti] && {cell: rows[ti].cell, n: rows[ti].ind.length}]));
            }
            fact('minrec', o);
        });

        // ============================================================ mix (OMP2; the journal's round 2 as the control)
        if (on('mix') && !isOPS) await sect('mix', async () => {
            if (!S.X) {
                const C = await mkCtx('x', (t) => [u(t, 'ed', ['editor'], 'Dana', 'Editor'), u(t, 'mg', ['manager'], 'Mara', 'Manager'), u(t, 'se', ['sectionEditor'], 'Sela', 'Series'),
                    u(t, 'fc', ['funding'], 'Fern', 'Funding'), u(t, 'au', ['author'], 'Ada', 'Author'),
                    ...(isOMP ? ['Ida', 'Ivo', 'Isa', 'Ike'].map((g, i) => u(t, `i${i + 1}`, ['internalReviewer'], g, 'Inward')) : []),
                    ...['Eli', 'Eva', 'Ezra'].map((g, i) => u(t, `e${i + 1}`, ['externalReviewer'], g, 'Outward'))]);
                S.X = C; save();
                const t = C.tag, R = (k, status) => ({username: `${t}${k}`, status});
                const base = {submitter: `${t}au`, participants: [{username: `${t}ed`, role: 'editor'}, {username: `${t}se`, role: 'sectionEditor'}, {username: `${t}fc`, role: 'funding'}]};
                const int = (...r) => ({stage: 'internal', reviewers: r}), ext = (...r) => ({...(isOMP ? {stage: 'external'} : {}), reviewers: r});
                if (isOMP) {
                    const both = ['sendInternalReview', 'sendExternalReview'];
                    await mkSub(C, 'rich', {...base, title: 'Rich study', decisions: both, reviewRounds: [int(R('i1', 'declined'), R('i2', 'invited'), R('i3', 'accepted'), R('i4', 'completed')), ext(R('e1', 'invited'))]});
                    await mkSub(C, 'noext', {...base, title: 'Noext study', decisions: both, reviewRounds: [int(R('i1', 'declined'), R('i2', 'invited')), ext()]});
                    await mkSub(C, 'ext2', {...base, title: 'Exttwo study', decisions: both, reviewRounds: [int(R('i1', 'declined')), ext(R('e1', 'invited')), ext(R('e2', 'invited'))]});
                    await mkSub(C, 'int2', {...base, title: 'Inttwo study', decisions: both, reviewRounds: [int(R('i1', 'accepted')), ext(R('e1', 'invited')), int(R('i2', 'accepted'))]});
                    await mkSub(C, 'both2', {...base, title: 'Bothtwo study', decisions: both, reviewRounds: [int(R('i1', 'accepted')), ext(R('e1', 'invited')), int(R('i2', 'accepted')), ext(R('e2', 'invited'))]});
                    await mkSub(C, 'intr2', {...base, title: 'Internalround study', decisions: ['sendInternalReview'], reviewRounds: [int(R('i1', 'declined')), int(R('i2', 'invited'))]});
                    await mkSub(C, 'allc', {...base, title: 'Extconfirmed study', decisions: both, reviewRounds: [int(R('i2', 'invited')), {stage: 'external', reviewers: [{...R('e1', 'completed'), confirmed: true}]}]});
                    await mkSub(C, 'scr', {...base, title: 'Walk study', decisions: ['sendInternalReview'], reviewRounds: [int(R('i3', 'accepted'))]});
                } else await mkSub(C, 'r2', {...base, title: 'Roundtwo study', decisions: [extDecision], reviewRounds: [ext(R('e1', 'declined'), R('e2', 'invited')), ext(R('e3', 'invited'))]});
            }
            const C = S.X;
            fact('mix.seed', {ctx: C.path, ids: C.ids, rounds: C.rounds});
            const T = isOMP ? ['Rich study', 'Noext study', 'Exttwo study', 'Inttwo study', 'Bothtwo study', 'Internalround study', 'Extconfirmed study', 'Walk study'] : ['Roundtwo study'];
            for (const who of ['ed', 'mg', 'se', 'fc']) {
                const o = {};
                for (const v of who === 'mg' ? ['active'] : ['assigned-to-me', 'active']) {
                    await readerOpen(C, who, v);
                    await snap(`x-${who}-${v}`, {}, {png: true});
                    o[v] = {stage: Object.fromEntries((await readDash()).rows.map((r) => [flat(r.cells[1], 60), r.cells.slice(2, 4)]))};
                    for (const ti of T) await step(o[v], ti, async () => ((await row(ti).count()) ? {cell: await cellOf(ti), who: (await readAllPopovers(ti)).map((p) => p.popover.text.slice(0, 90))} : 'no row'));
                }
                if (who === 'ed') o.api = await allBriefs(C.ids);
                fact(`mix.${who}`, o);
            }
            const pr = {};
            await readerOpen(C, 'ed');
            if (isOMP) {
                for (const [k, re] of [['declined', /declined/i], ['accepted', /Ongoing/], ['completed', /completed/i]]) await step(pr, k, () => pressAllButtons('Rich study', re, `x-press-${k}`));
                await step(pr, 'awaitingInternal', async () => { await pressPop('Rich study', /Awaiting/, 'Unassign', {name: 'Ivo Inward'}); await sleep(2500); await idle(page).catch(() => {}); const w = await topWin(); await closeTopDialog(); await closePopover('Rich study'); return w; });
                await step(pr, 'completedAfter', () => readAllPopovers('Rich study'));
                fact('mix.press', pr);
                await step(pr, 'panelRich', () => readPanelReviewers(C.ids.rich, 'x-panel-rich'));
                await step(pr, 'panelExtconf', () => readPanelReviewers(C.ids.allc, 'x-panel-extconf'));
                fact('mix.press', pr);
                // the walk on screen: an internal reviewer cancelled, "Send to External Review", "Assign Reviewers"
                const w = {}, ti = 'Walk study';
                await go(dash(C.path, '?currentViewId=active'));
                await step(w, 'cancel', () => sendLetter(ti, /Ongoing/, 'Cancel Reviewer', 'unassignReviewerForm', 'Cancel Reviewer', 'x-walk-cancel'));
                await step(w, 'send', async () => { const a = {page, ctx: C.path, app}; W.startPart('k4-mix'); await W.openEditorial(a, C.ids.scr, 'walk-before'); return K2.decide(app, a, 'Send to External Review', 'walk-send'); });
                await go(dash(C.path, '?currentViewId=active'));
                await step(w, 'sent', async () => { await snap('x-walk-sent', {}, {png: true}); return cellOf(ti); });
                await step(w, 'assign', () => addReviewerFromRow(ti, 'Ezra Outward', 'x-walk'));
                await step(w, 'onPage', async () => ({cell: await cellOf(ti), pops: await readAllPopovers(ti)}));
                await go(dash(C.path, '?currentViewId=active'));
                await step(w, 'reload', async () => { await snap('x-walk-end', {}, {png: true}); return {cell: await cellOf(ti), pops: await readAllPopovers(ti)}; });
                await step(w, 'panel', async () => (await readPanelReviewers(C.ids.scr, 'x-walk-panel')).rows);
                fact('mix.walk', w);
            } else { await step(pr, 'panel', async () => (await readPanelReviewers(C.ids.r2, 'x-panel-r2')).rows); fact('mix.press', pr); }
        });

        // ============================================================ ops (control)
        if (on('ops') && isOPS) await sect('ops', async () => {
            if (!S.O) {
                const C = await mkCtx('o', (t) => [u(t, 'mg', ['manager'], 'Mara', 'Manager'), u(t, 'se', ['sectionEditor'], 'Mo', 'Derator'), u(t, 'au', ['author'], 'Ada', 'Author')]);
                S.O = C; save();
                await mkSub(C, 'p', {submitter: `${C.tag}au`, title: 'Preprint study', participants: [{username: `${C.tag}se`, role: 'sectionEditor'}]});
                await mkSub(C, 'q', {submitter: `${C.tag}au`, title: 'Unassigned study'});
            }
            for (const who of ['mg', 'se', 'admin']) {
                const o = {};
                await readerOpen(S.O, who, viewFor(who));
                const d = await snap(`o01-${who}`, {}, {png: true});
                o.h1 = d.h1; o.nav = (d.nav || []).filter((n) => /dashboard\/editorial/.test(n.href)).map((n) => n.text);
                o.rows = await readRows(['Preprint study', 'Unassigned study']);
                fact(`ops.${who}`, o);
            }
            await step({}, 'setting', async () => {
                await readerOpen(S.O, 'mg');
                await page.goto(app.url(`/index.php/${S.O.path}/management/settings/workflow`)); await idle(page).catch(() => {}); await sleep(1500);
                await snap('o02-workflow-settings', {}, {png: true});
                fact('ops.setting', {tabs: (await page.locator('main [role="tab"]').allInnerTexts()).map((x) => flat(x, 60)), min: await page.locator('input[name="numReviewsPerSubmission"]').count()});
            });
        });

        // ============================================================ zone (10: "no screen shows or changes it")
        if (on('zone')) await sect('zone', async () => {
            const o = {};
            await as('admin');
            for (const [k, url] of [['systemInfo', '/index.php/index/en/admin/systemInfo'], ['siteSettings', '/index.php/index/en/admin/settings']]) await step(o, k, async () => {
                await page.goto(app.url(url)); await idle(page).catch(() => {}); await sleep(1500);
                await snap(`z-${k}`, {}, {png: true});
                const text = await page.evaluate(() => (document.querySelector('main') || document.body).textContent || '');
                return {hits: (text.match(/.{0,40}time.?zone.{0,60}/gi) || []).map((x) => flat(x, 140)), rows: await page.locator('main tr').filter({hasText: /time.?zone/i}).allInnerTexts().then((x) => x.map((y) => flat(y, 160))), editable: await page.locator('main input:visible, main select:visible, main textarea:visible').count()};
            });
            const G = S.G || S.O;
            if (G) for (const [k, p] of [['website', 'website'], ['workflow', 'workflow'], ['context', 'context']]) await step(o, `manager.${k}`, async () => {
                await as(`${G.tag}mg`, G.path);
                await page.goto(app.url(`/index.php/${G.path}/management/settings/${p}`)); await idle(page).catch(() => {}); await sleep(1500);
                await snap(`z-mg-${k}`);
                const html = await page.content();
                return {textHits: (await page.evaluate(() => (document.querySelector('main') || document.body).textContent || '')).match(/.{0,40}time.?zone.{0,60}/gi) || [], optionHits: (html.match(/time.?zone[^<]{0,60}/gi) || []).slice(0, 4).map((x) => flat(x, 90))};
            });
            fact('zone', o);
        });

        // ============================================================ late (A21: the site's day in its last and first hour)
        if (on('late') && !isOPS) await sect('late', async () => {
            if (!S.L) {
                const C = await mkCtx('l', (t) => [u(t, 'mg', ['manager'], 'Mara', 'Manager'), u(t, 'au', ['author'], 'Ada', 'Author'),
                    ...['Rae', 'Ron', 'Ria', 'Rob', 'Rua', 'Rik'].map((g, i) => u(t, `r${i + 1}`, ['externalReviewer'], g, 'Reviewer'))]);
                S.L = C; save();
                const R = (k, status) => ({username: `${C.tag}${k}`, status});
                await mkSub(C, 'req', {submitter: `${C.tag}au`, title: 'Laterequest study', ...seeOne([R('r1', 'invited'), R('r2', 'invited'), R('r3', 'invited')])});
                await mkSub(C, 'rev', {submitter: `${C.tag}au`, title: 'Latereview study', ...seeOne([R('r4', 'accepted'), R('r5', 'accepted'), R('r6', 'accepted')])});
            }
            const C = S.L;
            const at = (z) => Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone: z, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'}).formatToParts(new Date()).map((p) => [p.type, p.value]));
            // one zone per whole-hour offset, names every browser knows (Chromium refuses the newest ones Node lists)
            const ZONES = ['Pacific/Pago_Pago', 'Pacific/Honolulu', 'America/Anchorage', 'America/Los_Angeles', 'America/Phoenix', 'America/Mexico_City', 'America/Bogota', 'America/Caracas', 'America/Sao_Paulo',
                'America/Noronha', 'Atlantic/Azores', 'UTC', 'Africa/Lagos', 'Africa/Johannesburg', 'Africa/Nairobi', 'Asia/Dubai', 'Asia/Karachi', 'Asia/Dhaka', 'Asia/Bangkok', 'Asia/Shanghai',
                'Asia/Tokyo', 'Australia/Brisbane', 'Pacific/Noumea', 'Pacific/Fiji', 'Pacific/Tongatapu', 'Pacific/Kiritimati'];
            const pick = (h) => ZONES.find((z) => { const p = at(z); return Number(p.hour) === h && Number(p.minute) < 56; });
            const outer = {page, close};
            for (const [k, h] of [['last', 23], ['first', 0]]) {
                // each drive takes about two minutes: in the last four of the hour, wait for the next one
                while (!pick(h)) await sleep(20_000);
                const zone = pick(h);
                const o = {zone};
                await step(o, 'drive', async () => {
                    const own = await ownServer(app, {config: [['general', 'time_zone', `"${zone}"`]]});
                    try {
                        await openPage(own.app);
                        const p = at(zone);
                        o.siteClock = `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
                        const day = (n) => new Date(Number(p.year), Number(p.month) - 1, Number(p.day) + n, 12);
                        await readerOpen(C, 'mg');
                        await snap(`l-${k}-before`);
                        o.siteZone = await page.evaluate(() => window.pkp.context.timeZone);
                        o.before = {req: (await indicators('Laterequest study')).map((x) => x.ring), rev: (await indicators('Latereview study')).map((x) => x.ring)};
                        const lab = {'-1': 'yesterday', 0: 'today', 1: 'tomorrow'};
                        for (const [n, a, b] of [[1, 'Rae', 'Rob'], [0, 'Ron', 'Rua'], [-1, 'Ria', 'Rik']]) {
                            await step(o, `set-${lab[n]}-req`, () => editDates('Laterequest study', /Awaiting/, [['responseDueDate', day(n)]], `l-${k}-req-${lab[n]}`, {name: `${a} Reviewer`}).then((x) => x.net));
                            await step(o, `set-${lab[n]}-rev`, () => editDates('Latereview study', /Ongoing/, [['responseDueDate', day(-3)], ['reviewDueDate', day(n)]], `l-${k}-rev-${lab[n]}`, {name: `${b} Reviewer`}).then((x) => x.net));
                        }
                        const cdp = await page.context().newCDPSession(page);
                        for (const tz of [zone, 'UTC', 'Pacific/Kiritimati', 'Pacific/Pago_Pago']) {
                            await cdp.send('Emulation.setTimezoneOverride', {timezoneId: tz});
                            await go(dash(C.path, '?currentViewId=active'));
                            await snap(`l-${k}-${tz.replace(/\W+/g, '-')}`, {}, {png: true});
                            const brief = (x) => x.map((i) => `${i.ring} | ${i.popover.text.slice(0, 190)}`);
                            o[tz === zone ? 'site zone' : tz] = {local: await page.evaluate(() => new Date().toString()), req: brief(await readAllPopovers('Laterequest study')), rev: brief(await readAllPopovers('Latereview study'))};
                        }
                        const q = at(zone); o.siteClockEnd = `${q.year}-${q.month}-${q.day} ${q.hour}:${q.minute}`;
                    } finally {
                        if (page !== outer.page) await close().catch(() => {});
                        ({page, close} = outer); urlOf = (p) => app.url(p);
                        await own.close();
                    }
                });
                fact(`late.${k}`, o);
            }
        });
    } finally {
        await close();
    }
});
