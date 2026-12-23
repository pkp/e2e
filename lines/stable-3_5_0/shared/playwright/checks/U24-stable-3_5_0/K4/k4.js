// U24 on stable-3_5_0, claim check chunk K4: the publication page's frame and what publishing changes (spec
// lines/stable-3_5_0/docs/specs/U24-workflow-screen-and-stage-access.md, Actors row on language and versions, Rules 17
// and 18, Side effects, notes v2, v3, v7, v8, v9, v10).
//
// One scratch context per app and run (tag u24sk4<run>…). The section carries `wordCount: 0` (on OPS "Title & Abstract"
// answers 500 without a stored limit). Phases (PHASES=…, default all, in this order; `seed` writes
// outFile('k4-seed.json'), which the others read, so a phase alone needs a seed of the same PROBE_RUN; every phase that
// changes a submission has its own one, and a second run of such a phase needs a new seed):
//   seed      context, users, submissions
//   frame     manager: each one-version state's landing, stage entries, "Title & Abstract" regions, "All Versions" open
//   pages     manager and Author: every publication page's heading and regions
//   roles     one account per permission level (assignment flags included) on the states: regions, "All Versions" open
//   press     manager: each control of the two regions pressed, dialogs cancelled
//   gate      Rule 18d: "Schedule For Publication" / "Publish" / "Post" in Submission, Review, declined
//   publish   publishing on screen from Production and Copyediting, the activity log, then "Unpublish" from Copyediting
//   date      "Scheduled" by a future date (OMP, OPS) or a future issue (OJS): regions, "Unschedule"
//   versions  a second version: "No", "Yes", new title and contributor, versions chosen, reload, unsaved text
//   vroles    the two versions as every other role
//   second    second version scheduled, unscheduled, published, unpublished; then the first one unpublished
//   relations OPS: "Relations" as manager, Moderator, Author, and on an earlier version
//   moves     OJS, OMP: a published submission's stage buttons pressed ("Send To Production", "Cancel Copyediting",
//             OMP "Back To Copyediting") and recorded; the same on a scheduled one
//   del       the declined submission deleted (frame, roles and gate read it before): the side menu's counts, mail
//
// Run (each app twice, on the scenario fleet; PROBE_RUN=s1, then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U24-stable-3_5_0 PROBE_AGENT=ccK4 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U24-stable-3_5_0/K4/k4.js
// Facts: k4-facts-<run>-<app>.json; each screen k4-<label>-<run>-<app>.json / .png; phases that died: k4-summary.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql} = require('../../../probe');
const {waitForEditorReady} = require('../../../support/richtext.js');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'frame', 'pages', 'roles', 'press', 'gate', 'publish', 'date', 'versions', 'vroles', 'second', 'relations', 'moves', 'del'];
const PHASES = process.env.PHASES ? process.env.PHASES.split(',') : ALL;
const on = (p) => PHASES.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 400));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const FUTURE = '2031-05-04';

/** The workflow panel as data. */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => txt(d).slice(0, 900));
    if (!root) return {panel: false, others};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`);
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => txt(b) || b.getAttribute('aria-label')).filter(Boolean) : null);
    const [prim, act, cl, cr] = ['primary-items', 'action-items', 'controls-left', 'controls-right'].map(q);
    const menu = [...root.querySelectorAll('nav a')].map((a) => ({t: (a.textContent || '').trim().replace(/\s+/g, ' '), level: /!px-(7|9)\b/.test(a.className) ? 2 : /!px-(10|12)\b/.test(a.className) ? 3 : 1, visible: vis(a), striped: /!border-s-8/.test(a.className), selected: /bg-selection-dark/.test(a.className)}));
    const statusH = prim ? [...prim.querySelectorAll('h3')].find((x) => /Status/.test(x.innerText) && x.closest('div.border')) : null;
    const bubble = header.querySelector('span[class*="bg-stage-"]');
    const dot = cl ? cl.querySelector('span[class*="bg-stage-"]') : null;
    const title = prim ? prim.querySelector('iframe[id*="-title-control-en"]') : null;
    const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
    return {panel: true, header: txt(header), buttons: btns(header), bubble: bubble && bubble.nextElementSibling ? txt(bubble.nextElementSibling) : null, heading: txt(root.querySelector('.pkp-modal-scroll-container h2')),
        status: statusH ? txt(statusH.closest('div.border')) : null, primary: prim ? txt(prim).slice(0, 700) : null, titleBox: title && title.contentDocument ? txt(title.contentDocument.body) : null,
        actions: btns(act), left: txt(cl), leftButtons: btns(cl), dot: dot ? (dot.className.match(/bg-stage-[\w-]+/) || [])[0] : null, right: btns(cr), boxes: {left: box(cl), right: box(cr), primary: box(prim)},
        createButtons: [...root.querySelectorAll('button, a')].filter((b) => vis(b) && /create new version/i.test(b.innerText || '')).length, menu, others};
}).catch((e) => ({error: String(e.message)}));
const shape = (i) => (i.menu || []).filter((m) => m.visible).map((m) => `${'  '.repeat(m.level - 1)}${m.t}${m.striped ? ' [stripe]' : ''}${m.selected ? ' [sel]' : ''}`);

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const W = isOPS ? {publish: 'Post', unpublish: 'Unpost'} : {publish: isOJS ? 'Schedule For Publication' : 'Publish', unpublish: 'Unpublish'};
    const seedFile = outFile('k4-seed.json');
    const facts = {}; const phases = {};
    const fact = (k, v) => { facts[k] = v; console.log(`[k4 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 300)); };
    async function sect(name, fn) {
        const t0 = Date.now();
        try { await fn(); phases[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { phases[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 4).join(' | ')}; console.log(`[${name} FAILED]`, phases[name].error); }
        record('k4-facts', facts, {merge: true}); record('k4-summary', phases, {merge: true});
    }

    if (on('seed')) await sect('seed', async () => {
        const t = tag(`u24sk4${RUN}`); const u = (k) => `${t}${k}`;
        const roles = isOPS ? {mgr: ['manager'], se: ['sectionEditor'], sn: ['sectionEditor'], sr: ['sectionEditor'], au: ['author']}
            : {mgr: ['manager'], ed: ['editor'], ea: ['editor'], er: ['editor'], pe: ['productionEditor'], pa: ['productionEditor'], se: ['sectionEditor'], sn: ['sectionEditor'], sr: ['sectionEditor'], ...(isOJS ? {ge: ['guestEditor']} : {}),
                ce: ['copyeditor'], cm: ['copyeditor'], le: ['layoutEditor'], pr: ['proofreader'], ds: ['designer'], ix: ['indexer'], mk: ['marketing'], fc: ['funding'], ml: ['manager', 'layoutEditor'], au: ['author']};
        await app.api.createContext({tag: t, context: {contactName: `Contact ${t}`, contactEmail: `${t}c@mail.test`, supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            users: Object.entries(roles).map(([k, r]) => ({username: u(k), roles: r})),
            ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}),
            ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2027}]} : {})});
        const role = {se: 'sectionEditor', sn: 'sectionEditor', sr: 'sectionEditor', ge: 'guestEditor', ea: 'editor', er: 'editor', pa: 'productionEditor', ce: 'copyeditor', cm: 'copyeditor', le: 'layoutEditor', pr: 'proofreader', ds: 'designer', ix: 'indexer', mk: 'marketing', fc: 'funding', ml: 'layoutEditor'};
        const flags = {sn: {canChangeMetadata: false}, sr: {recommendOnly: true}, er: {recommendOnly: true}, cm: {canChangeMetadata: true}};
        const participants = Object.keys(roles).filter((k) => role[k]).map((k) => ({username: u(k), role: role[k], ...(flags[k] || {})}));
        const few = participants.filter((p) => p.username === u('se'));
        const subs = {};
        const mk = async (k, spec) => {
            try { const r = await app.api.createSubmission({tag: `${t}${k}`, context: t, submitter: u('au'), title: `${k} k4 ${t}`, participants: few, ...spec}); subs[k] = {id: r.submissionId, pub: r.publicationId}; } catch (e) { subs[k] = {error: String(e.message).slice(0, 400)}; }
            console.log(app.name, 'seed', k, JSON.stringify(subs[k]));
        };
        if (isOPS) {
            await mk('P', {participants}); await mk('X', {decisions: ['decline'], participants}); await mk('D', {published: true, participants}); await mk('DV', {published: true, participants});
            await mk('DW', {published: true}); await mk('PP', {}); await mk('SD', {}); await mk('RL', {published: true}); await mk('RN', {});
        } else {
            const ext = 'sendExternalReview'; const iss = isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {}; const toProd = ['skipExternalReview', 'sendToProduction'];
            await mk('S', {participants}); await mk('R', {decisions: [ext], reviewRounds: [{reviewers: []}], participants});
            if (isOMP) await mk('RI', {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: []}], participants});
            await mk('C', {decisions: ['skipExternalReview'], participants}); await mk('P', {decisions: toProd, participants});
            await mk('X', {decisions: ['initialDecline'], participants});
            await mk('D', {decisions: toProd, published: true, ...iss, participants}); await mk('PC', {decisions: ['skipExternalReview'], published: true, ...iss, participants});
            if (isOJS) { const fut = {published: true, issue: {volume: 2, number: 1, year: 2027}, participants}; await mk('SCH', {decisions: toProd, ...fut}); await mk('SC', {decisions: ['skipExternalReview'], ...fut}); }
            await mk('DV', {decisions: toProd, published: true, ...iss, participants}); await mk('PCV', {decisions: ['skipExternalReview'], published: true, ...iss, participants}); await mk('DW', {decisions: toProd, published: true, ...iss});
            await mk('GS', {}); await mk('GR', {decisions: [ext], reviewRounds: [{reviewers: []}]});
            await mk('PP', {decisions: toProd}); await mk('PCP', {decisions: ['skipExternalReview']}); await mk('SD', {decisions: toProd}); await mk('SDC', {decisions: ['skipExternalReview']});
            await mk('M1', {decisions: ['skipExternalReview'], published: true, ...iss}); await mk('M2', {decisions: ['skipExternalReview'], published: true, ...iss});
            await mk('M4', {decisions: ['skipExternalReview']}); await mk('M5', {decisions: toProd});
            if (isOMP) await mk('M3', {decisions: toProd, published: true});
        }
        fs.writeFileSync(seedFile, JSON.stringify({context: t, subs}, null, 2));
        note(`K4 [${app.name}] ${RUN}: scratch context ${t}; subs ${Object.entries(subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
        fact('seed', {context: t, subs});
    });
    const {context: t, subs: S} = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    if (PHASES.length === 1 && on('seed')) return;
    const url = (p) => app.url(`/index.php/${t}/en${p}`);
    const wf = (k, key) => url(`/dashboard/editorial?workflowSubmissionId=${S[k].id}${key ? `&workflowMenuKey=${key}` : ''}`);
    const my = (k, key) => url(`/dashboard/mySubmissions?workflowSubmissionId=${S[k].id}${key ? `&workflowMenuKey=${key}` : ''}`);
    const {page, close} = await launch(app);
    const errs = []; const bad = []; const browserDialogs = []; const sent = [];
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 220)); });
    page.on('pageerror', (e) => errs.push(`pageerror ${String(e.message).slice(0, 220)}`));
    page.on('response', (r) => {
        const q = r.request();
        if (r.status() >= 400) bad.push(`${r.status()} ${q.method()} ${rel(r.url()).slice(0, 180)}`);
        if (q.method() !== 'GET' && /\/api\//.test(r.url())) sent.push(`${r.status()} ${q.headers()['x-http-method-override'] || q.method()} ${rel(r.url()).replace(/^.*\/api\/v1/, '').slice(0, 120)} ${flat(q.postData(), 200) || ''}`);
    });
    page.on('dialog', async (d) => { browserDialogs.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    const marks = () => ({e: errs.length, b: bad.length, d: browserDialogs.length, s: sent.length});
    const since = (m) => ({errors: errs.slice(m.e), bad: bad.slice(m.b), browserDialogs: browserDialogs.slice(m.d), sent: sent.slice(m.s)});
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`);
    const top = () => page.getByRole('dialog').last();
    const wait = async (ms = 700) => { await idle(page); await page.waitForTimeout(ms); await idle(page); };
    async function settle() {
        await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 30000}).catch(() => {});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 20000}).catch(() => {});
        await wait(500);
    }
    async function snap(label, m = marks()) {
        const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)}));
        const i = await wfInfo(page);
        record(`k4-${label}`, {...s, info: i}); await shot(page, `k4-${label}`).catch(() => {});
        const q = new URL(page.url()).searchParams;
        return {key: q.get('workflowMenuKey'), url: rel(page.url()), heading: i.heading, header: i.header, bubble: i.bubble, buttons: i.buttons, status: i.status, actions: i.actions, left: i.left, leftButtons: i.leftButtons, dot: i.dot, right: i.right, boxes: i.boxes,
            titleBox: i.titleBox, create: i.createButtons, menu: shape(i), primary: flat(i.primary, 260), others: i.others, notices: s.notices, ...since(m)};
    }
    async function open(u, label) { const m = marks(); await page.goto(u); await settle(); return snap(label, m); }
    /** One side-menu entry pressed by its text (the entry of the newest group when two share it). */
    async function press(label, snapLabel) {
        const i = await wfInfo(page); const idx = (i.menu || []).map((m, n) => (m.t === label && m.level > 1 && m.visible ? n : -1)).filter((n) => n >= 0).pop();
        if (idx === undefined) return {missing: label};
        const m = marks(); await panel().locator('nav a').nth(idx).click({timeout: 10000}); await wait();
        return snap(snapLabel, m);
    }
    const ta = (label) => press('Title & Abstract', label);
    const as = async (who) => { await signIn(page, who === 'admin' ? 'admin' : `${t}${who}`, {contextPath: t}); await idle(page); };
    const menuButton = () => region('controls-left').getByRole('button', {name: 'All Versions', exact: true});
    async function versionItems(label) {
        if (!(await menuButton().count())) return null;
        await menuButton().click(); await page.waitForTimeout(500);
        const items = await page.getByRole('menuitem').allInnerTexts(); if (label) await shot(page, `k4-${label}`, {viewport: true}).catch(() => {});
        await menuButton().click(); await page.waitForTimeout(400);
        return items.map((x) => flat(x));
    }
    async function choose(n, label) {
        const m = marks(); await menuButton().click(); await page.waitForTimeout(400);
        await page.getByRole('menuitem', {name: new RegExp(`^Version ${n}:`)}).click(); await page.waitForTimeout(900); await wait();
        return snap(label, m);
    }
    /** One control of the right region pressed, then what stands on top. */
    async function right(name, label, side = 'controls-right') {
        const b = region(side).getByRole('button', {name, exact: true}); if (!(await b.count())) return {missing: name};
        await loc(page, `${side}: ${name}`, b);
        const m = marks(); await b.click({timeout: 8000}); await wait(1500);
        return snap(label, m);
    }
    /** A button of the window or dialog on top. */
    async function answer(name, label) {
        const b = top().getByRole('button', {name, exact: true}).last(); const m = marks();
        if (!(await b.count())) return {missing: name, offered: await top().getByRole('button').allInnerTexts().catch(() => null)};
        await b.click({timeout: 8000}); await wait(2000);
        return snap(label, m);
    }
    /** The publish windows walked to the end: OJS's issue window first when it shows. */
    async function publishFlow(prefix, {button = W.publish, issue = '1'} = {}) {
        const out = {pressed: await right(button, `${prefix}-window`)};
        const sel = top().locator('select[name="issueId"]');
        if (isOJS && await sel.count()) {
            out.issueOptions = await sel.locator('option').allInnerTexts();
            const v = await sel.locator('option').evaluateAll((os, vol) => (os.find((o) => o.textContent.includes(`Vol. ${vol} `)) || {}).value, issue); await sel.selectOption(v);
            out.issueSaved = await answer('Save', `${prefix}-issue-saved`);
        }
        out.windowButtons = await top().getByRole('button').allInnerTexts().catch(() => null);
        for (const n of ['Publish', 'Post', 'Schedule For Publication']) if (await top().getByRole('button', {name: n, exact: true}).count() && (out.windowButtons || []).length < 6) { out.confirmed = n; out.after = await answer(n, `${prefix}-after`); break; }
        return out;
    }
    const closeTop = async () => { const b = top().getByRole('button', {name: 'Close', exact: true}).first(); await b.click({timeout: 6000}).catch(() => {}); await wait(900); };
    async function setText(name, value) { const f = region('primary-items').locator(`[name="${name}"]`).first(); await f.waitFor({timeout: 15000}); await f.fill(value); await region('primary-items').getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(1800); }
    async function typeTitle(text) {
        const id = await page.evaluate(() => (window.tinymce ? window.tinymce.get().map((e) => e.id).filter((x) => /-title-control-en/i.test(x)).pop() : null)); if (!id) return null;
        await waitForEditorReady(page, id); const body = page.frameLocator(`[id="${id}_ifr"]`).locator('body');
        for (let n = 0; n < 4; n++) { await body.click(); await page.waitForTimeout(300); await body.press('ControlOrMeta+A'); await body.pressSequentially(text); await page.waitForTimeout(400); if ((await body.innerText()).trim() === text) break; }
        return flat(await body.innerText());
    }
    const saveForm = async () => { await region('primary-items').getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(2000); };
    const dbState = (k) => ({submission: sql(app, `select status, stage_id, current_publication_id from submissions where submission_id=${S[k].id}`), publications: String(sql(app, `select publication_id, version, status, date_published from publications where submission_id=${S[k].id} order by publication_id`)).split('\n')});
    const okClose = async () => { const b = top().getByRole('button', {name: /^(OK|Close)$/}).first(); if ((await wfInfo(page)).others.length) { await b.click({timeout: 5000}).catch(() => {}); await wait(700); } };
    const issuePage = isOJS ? 'Issue' : isOMP ? 'Catalog Entry' : 'Preprint entry';
    /** A future publication: by issue on OJS, by date elsewhere. */
    async function future(prefix, on_) {
        const o = await press(issuePage, `${prefix}-entry`); if (o.missing) return o;
        if (!isOJS) { await setText('datePublished', on_ ? FUTURE : ''); return snap(`${prefix}-entry-saved`); }
        const b = region('primary-items').getByRole('button', {name: /Issue$/}).first(); o.issueButtons = await region('primary-items').getByRole('button').allInnerTexts();
        await b.click(); await wait(1200); const sel = top().locator('select[name="issueId"]'); await sel.waitFor({timeout: 15000});
        const v = await sel.locator('option').evaluateAll((os, vol) => (os.find((x) => x.textContent.includes(`Vol. ${vol} `)) || {}).value, on_ ? '2' : '1'); await sel.selectOption(v);
        await top().getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(1500);
        const save = region('primary-items').getByRole('button', {name: 'Save', exact: true}); if (await save.count()) { await save.last().click(); await wait(1800); }
        return {...await snap(`${prefix}-entry-saved`), issueButtons: o.issueButtons};
    }
    const states = isOPS ? ['P', 'X', 'D'] : ['S', 'R', ...(isOMP ? ['RI'] : []), 'C', 'P', 'X', 'D', 'PC', ...(isOJS ? ['SCH', 'SC'] : [])];

    try {
        if (on('frame')) await sect('frame', async () => {
            await as('mgr');
            for (const k of states) {
                const o = {landing: await open(wf(k), `fr-${k}`)};
                for (const e of ['Submission', 'Copyediting', 'Production']) { const r = await press(e, `fr-${k}-${e}`); if (!r.missing) o[e] = r; }
                o.ta = await ta(`fr-${k}-ta`); o.items = await versionItems(`fr-${k}-menu`);
                fact(`frame:${k}`, o);
            }
        });

        if (on('pages')) await sect('pages', async () => {
            for (const [who, k, u] of [['mgr', 'P', wf], ['mgr', 'D', wf], ['au', 'P', my], ['au', 'D', my]]) {
                await as(who); await open(u(k), `pg-${who}-${k}`); const out = [];
                const i = await wfInfo(page); let g = null; const names = [];
                for (const m of i.menu) { if (m.level === 1) g = m.t; else if (/^(Publication|Preprint)$/.test(g)) names.push(m.t); }
                for (const n of names) { const r = await press(n, `pg-${who}-${k}-${n.replace(/\W+/g, '')}`); out.push({page: n, heading: r.heading, left: r.left, right: r.right, boxes: r.boxes, primary: flat(r.primary, 120), others: r.others, errors: r.errors, bad: r.bad}); await okClose(); }
                fact(`pages:${who}:${k}`, out);
            }
        });

        if (on('roles')) await sect('roles', async () => {
            const every = ['P', 'X', 'D']; const all = ['S', 'R', 'C', 'P', 'D', 'PC']; const prod = ['P', 'D'];
            const plan = isOPS ? {se: every, sn: every, sr: every, admin: every, au: every}
                : {ed: all, ea: prod, er: prod, pe: ['S', 'P', 'D'], pa: ['C', 'P', 'D'], se: all, sn: prod, sr: prod, ...(isOJS ? {ge: ['R', 'P', 'D']} : {}), ce: ['C', 'PC'], cm: ['C', 'PC'], le: prod, pr: prod, ds: prod, ix: prod, mk: prod, fc: ['S', 'R'], ml: prod, admin: prod, au: [...all, 'X', ...(isOJS ? ['SCH'] : [])]};
            for (const [who, ks] of Object.entries(plan)) {
                await as(who);
                for (const k of ks) { const l = `ro-${who}-${k}`; const landing = await open((who === 'au' ? my : wf)(k), l); const r = await ta(`${l}-ta`); fact(`roles:${who}:${k}`, {landing: landing.heading, menu: landing.menu, bubble: landing.bubble, ta: r, items: r.missing ? null : await versionItems()}); }
            }
        });

        if (on('press')) await sect('press', async () => {
            await as('mgr'); const out = {};
            await open(wf('P'), 'pr-P'); await ta('pr-P-ta');
            out.change = await right('Change', 'pr-change', 'controls-left'); await closeTop(); out.afterChange = await snap('pr-change-closed');
            out.publishWindow = await right(W.publish, 'pr-publish'); const pm = marks(); await closeTop(); out.publishClosed = await snap('pr-publish-closed', pm);
            out.preview = await right('Preview', 'pr-preview'); out.previewUrl = rel(page.url()); out.previewBody = flat(await page.locator('body').innerText(), 300);
            await open(wf('D'), 'pr-D'); await ta('pr-D-ta');
            out.unpublish = await right(W.unpublish, 'pr-unpublish'); out.unpublishCancel = await answer('Cancel', 'pr-unpublish-cancel');
            out.create = await right('Create New Version', 'pr-create'); out.createNo = await answer('No', 'pr-create-no');
            if (isOJS) { await open(wf('SCH'), 'pr-SCH'); await ta('pr-SCH-ta'); out.unschedule = await right('Unschedule', 'pr-unschedule'); out.unscheduleCancel = await answer('Cancel', 'pr-unschedule-cancel'); out.schedPreview = await right('Preview', 'pr-SCH-preview'); out.schedPreviewUrl = rel(page.url()); out.schedPreviewBody = flat(await page.locator('body').innerText(), 300); }
            fact('press', out);
        });

        if (on('gate')) await sect('gate', async () => {
            await as('mgr');
            for (const k of isOPS ? ['X'] : ['GS', 'GR', ...(isOMP ? ['RI'] : []), 'X']) {
                const o = {db0: dbState(k)}; await open(wf(k), `ga-${k}`); await ta(`ga-${k}-ta`);
                o.first = await right(W.publish, `ga-${k}-press`);
                const sel = top().locator('select[name="issueId"]');
                if (isOJS && await sel.count()) {
                    o.issueOptions = await sel.locator('option').allInnerTexts();
                    if (k === 'GS') { o.noIssue = await answer('Save', `ga-${k}-noissue`); if (await top().locator('select[name="issueId"]').count()) await closeTop(); o.again = await right(W.publish, `ga-${k}-press2`); }
                    await sel.selectOption(await sel.locator('option').evaluateAll((os) => (os.find((x) => /Vol\. 1 /.test(x.textContent)) || {}).value)); o.withIssue = await answer('Save', `ga-${k}-issue`);
                }
                o.windowButtons = await top().getByRole('button').allInnerTexts(); await closeTop(); o.closed = await snap(`ga-${k}-closed`); o.db1 = dbState(k);
                o.secondPress = await right(W.publish, `ga-${k}-third`); await closeTop(); await page.reload(); await settle(); o.reloaded = await snap(`ga-${k}-reloaded`);
                if (isOJS) { o.issuePage = await press('Issue', `ga-${k}-issuepage`); }
                fact(`gate:${k}`, o);
            }
        });

        if (on('publish')) await sect('publish', async () => {
            await as('mgr');
            for (const k of isOPS ? ['PP'] : ['PP', 'PCP']) {
                const o = {before: await open(wf(k), `pu-${k}-before`)}; o.ta = await ta(`pu-${k}-ta`);
                o.flow = await publishFlow(`pu-${k}`); o.same = await snap(`pu-${k}-same`); o.db = dbState(k);
                o.productionSame = await press('Production', `pu-${k}-prod-same`);
                o.reopened = await open(wf(k), `pu-${k}-reopened`);
                for (const e of ['Submission', 'Copyediting', 'Production']) { const r = await press(e, `pu-${k}-re-${e}`); if (!r.missing) o[`re${e}`] = r; }
                await panel().locator('[data-cy="sidemodal-header"]').getByRole('button', {name: 'Activity Log', exact: true}).click(); await wait(2500); const s = await screen(page); record(`k4-pu-${k}-log`, s); await shot(page, `k4-pu-${k}-log`).catch(() => {}); o.log = flat(s.text && s.text.dialog, 1200); await closeTop();
                o.taAgain = await ta(`pu-${k}-ta2`); o.unpub = await right(W.unpublish, `pu-${k}-unpub`); o.unpublished = await answer(W.unpublish, `pu-${k}-unpublished`); o.db2 = dbState(k);
                o.items = await versionItems(); for (const e of ['Copyediting', 'Production']) { const r = await press(e, `pu-${k}-un-${e}`); if (!r.missing) o[`un${e}`] = r; }
                o.unReopened = await open(wf(k), `pu-${k}-un-reopened`);
                await panel().locator('[data-cy="sidemodal-header"]').getByRole('button', {name: 'Activity Log', exact: true}).click(); await wait(2500); const s2 = await screen(page); record(`k4-pu-${k}-log2`, s2); o.log2 = flat(s2.text && s2.text.dialog, 1200); await closeTop();
                fact(`publish:${k}`, o);
            }
        });

        if (on('date')) await sect('date', async () => {
            await as('mgr');
            for (const k of isOPS ? ['SD'] : ['SD', 'SDC']) {
                const o = {}; await open(wf(k), `da-${k}`);
                o.entry = await future(`da-${k}`, true); await ta(`da-${k}-ta`); o.flow = await publishFlow(`da-${k}`, {issue: '2'}); o.db = dbState(k); o.same = await snap(`da-${k}-same`); o.items = await versionItems(`da-${k}-menu`);
                o.reopened = await open(wf(k), `da-${k}-reopened`); o.production = await press('Production', `da-${k}-production`); o.ta = await ta(`da-${k}-ta2`);
                if (k === 'SD') { await as('au'); o.author = await open(my(k), `da-${k}-au`); o.authorTa = await ta(`da-${k}-au-ta`); o.authorItems = await versionItems(); await as('se'); o.se = await open(wf(k), `da-${k}-se`); o.seTa = await ta(`da-${k}-se-ta`); await as('mgr'); await open(wf(k), `da-${k}-back`); await ta(`da-${k}-ta3`); }
                o.preview = await right('Preview', `da-${k}-preview`); o.previewUrl = rel(page.url()); o.previewBody = flat(await page.locator('body').innerText(), 260);
                await open(wf(k), `da-${k}-again`); await ta(`da-${k}-ta4`);
                o.unsched = await right('Unschedule', `da-${k}-unsched`); o.unscheduled = await answer('Unschedule', `da-${k}-unscheduled`); o.db2 = dbState(k); o.unReopened = await open(wf(k), `da-${k}-un-reopened`);
                fact(`date:${k}`, o);
            }
        });

        if (on('versions')) await sect('versions', async () => {
            await as('mgr'); const o = {};
            o.v1 = await open(wf('DV'), 've-DV'); await press('Contributors', 've-DV-contributors');
            await right('Create New Version', 've-create'); o.yes = await answer('Yes', 've-created'); o.db = dbState('DV'); o.items = await versionItems('ve-menu');
            await page.reload(); await settle(); o.reloaded = await snap('ve-created-reloaded');
            if (!/Title/i.test(o.reloaded.heading || '')) await ta('ve-ta');
            o.typed = await typeTitle(`Second title ${t}`); await saveForm(); o.retitled = await snap('ve-retitled');
            await press('Contributors', 've-contributors'); await region('primary-items').getByRole('button', {name: 'Add Contributor', exact: true}).click();
            const d = page.locator('[data-cy="active-modal"]').filter({has: page.locator('[name="givenName-en"]')}); await d.locator('[name="givenName-en"]').waitFor({timeout: 25000});
            await d.locator('[name="givenName-en"]').fill('Zora'); await d.locator('[name="familyName-en"]').fill('Second'); await d.locator('[name="email"]').fill(`${t}z@mail.test`); await d.locator('select[name="country"]').selectOption('CA');
            await d.getByRole('button', {name: 'Save', exact: true}).click(); await wait(2200); o.contributorAdded = await snap('ve-contributor-saved'); o.contributorsPage = await ta('ve-v2-ta');
            o.c1 = await choose(1, 've-v1-contributors'); o.v1ta = await ta('ve-v1-ta');
            for (const e of ['Metadata', 'Production', 'Submission']) { const r = await press(e, `ve-v1-${e}`); if (!r.missing) o[`v1${e}`] = r; }
            o.v1back = await ta('ve-v1-back'); await page.reload(); await settle(); o.afterReload = await snap('ve-v1-reload');
            await ta('ve-ta-r'); await choose(1, 've-v1-again'); await panel().getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {}); await wait(900); o.closedUrl = rel(page.url());
            o.reopened = await open(wf('DV'), 've-reopened');
            // text typed and not saved, then another version, then back; then a stage entry
            await ta('ve-ta-u'); o.unsavedTyped = await typeTitle('Typed and not saved'); o.unsavedChoose = await choose(1, 've-unsaved-v1'); if ((o.unsavedChoose.others || []).length) { o.unsavedAsked = o.unsavedChoose.others; await okClose(); }
            o.unsavedBack = await choose(2, 've-unsaved-v2'); o.unsavedTyped2 = await typeTitle('Typed again'); o.unsavedMenu = await press('Contributors', 've-unsaved-menu'); if ((o.unsavedMenu.others || []).length) await okClose(); o.unsavedMenuBack = await ta('ve-unsaved-menu-back');
            o.newestUnpublished = {right: o.unsavedMenuBack.right, create: o.unsavedMenuBack.create};
            if (!isOPS) { await open(wf('PCV'), 've-PCV'); await ta('ve-PCV-ta'); await right('Create New Version', 've-PCV-create'); o.pcv = await answer('Yes', 've-PCV-created'); o.pcvReopened = await open(wf('PCV'), 've-PCV-reopened'); }
            fact('versions', o);
        });

        if (on('vroles')) await sect('vroles', async () => {
            const plan = isOPS ? {se: 'DV', sn: 'DV', admin: 'DV', au: 'DV'} : {ed: 'DV', pe: 'DV', pa: 'DV', se: 'DV', ...(isOJS ? {ge: 'DV'} : {}), le: 'DV', pr: 'DV', ds: 'DV', ix: 'DV', mk: 'DV', ml: 'DV', ce: 'PCV', cm: 'PCV', admin: 'DV', au: 'DV'};
            for (const [who, k] of Object.entries(plan)) {
                await as(who); const o = {}; o.landing = await open((who === 'au' ? my : wf)(k), `vr-${who}`); o.ta = await ta(`vr-${who}-ta`);
                if (!o.ta.missing) { o.items = await versionItems(); o.v1 = await choose(1, `vr-${who}-v1`); o.contributors = await press('Contributors', `vr-${who}-v1-contributors`); o.v2 = await choose(2, `vr-${who}-v2`); }
                fact(`vroles:${who}`, o);
            }
        });

        if (on('second')) await sect('second', async () => {
            await as('mgr'); const o = {}; const both = async (l) => { await open(wf('DW'), `${l}-open`); const r = {landing: await ta(`${l}-newest`)}; r.items = await versionItems(`${l}-menu`); r.v1 = await choose(1, `${l}-v1`); r.v2 = await choose(2, `${l}-v2`); r.db = dbState('DW'); return r; };
            await open(wf('DW'), 'se-DW'); await ta('se-DW-ta'); await right('Create New Version', 'se-create'); await answer('Yes', 'se-created'); o.created = await both('se-0');
            o.future = await future('se', true); await ta('se-ta'); o.schedule = await publishFlow('se-sched', {button: isOPS ? 'Post' : 'Publish', issue: '2'}); o.scheduled = await both('se-1');
            if ((o.scheduled.v2.right || []).includes('Unschedule')) { await right('Unschedule', 'se-unsched'); o.unscheduled = await answer('Unschedule', 'se-unscheduled'); }
            o.present = await future('se-p', false); await ta('se-ta2'); o.publish = await publishFlow('se-pub', {button: isOPS ? 'Post' : 'Publish', issue: '1'}); o.bothPublished = await both('se-2');
            o.landingBoth = await open(wf('DW'), 'se-2-landing');
            await ta('se-ta3'); await right(W.unpublish, 'se-unpub2'); o.unpub2 = await answer(W.unpublish, 'se-unpub2-done'); o.v2unpublished = await both('se-3');
            await choose(1, 'se-3-v1b'); await right(W.unpublish, 'se-unpub1'); o.unpub1 = await answer(W.unpublish, 'se-unpub1-done'); o.noneLeft = await both('se-4'); o.landingNone = await open(wf('DW'), 'se-4-landing');
            fact('second', o);
        });

        if (on('relations') && isOPS) await sect('relations', async () => {
            const out = {}; const rdb = (k) => String(sql(app, `select p.publication_id, s.setting_name, s.setting_value from publications p join publication_settings s on s.publication_id=p.publication_id where p.submission_id=${S[k].id} and s.setting_name in ('relationStatus','vorDoi') order by 1,2`)).split('\n');
            const rel_ = async (label, doi) => {
                const b = region('controls-left').getByRole('button', {name: 'Relations', exact: true}); await loc(page, 'left region: Relations', b); await b.click(); await page.waitForTimeout(700); const c = page.locator('.pkpWorkflow__publicationRelation .pkpDropdown__content');
                const o = {text: flat(await c.innerText().catch(() => null)), checked: await c.locator('input[type=radio]').evaluateAll((r) => r.map((x) => x.checked))}; await shot(page, `k4-${label}`, {viewport: true}).catch(() => {});
                o.doi = await c.locator('input[name="vorDoi"]').inputValue({timeout: 1500}).catch(() => null);
                if (doi) { const m = marks(); await c.locator('input[type=radio]').nth(1).check(); await page.waitForTimeout(400); await c.locator('input[name="vorDoi"]').fill(doi); await c.getByRole('button', {name: 'Save', exact: true}).click(); await wait(1500); o.savedText = flat(await c.innerText().catch(() => null)); o.after = await snap(`${label}-saved`, m); }
                await b.click().catch(() => {}); await page.waitForTimeout(1300); return o;
            };
            for (const [who, k, u] of [['mgr', 'P', wf], ['mgr', 'D', wf], ['se', 'RN', wf], ['se', 'D', wf], ['sn', 'P', wf], ['au', 'RN', my], ['au', 'D', my]]) { await as(who); await open(u(k), `re-${who}-${k}`); await ta(`re-${who}-${k}-ta`); const o = {save: await rel_(`re-${who}-${k}-rel`, `https://doi.org/10.1234/${who}${k}`)}; o.db = rdb(k); await page.reload(); await settle(); await ta(`re-${who}-${k}-ta2`); o.reread = await rel_(`re-${who}-${k}-again`); out[`${who}:${k}`] = o; }
            await as('mgr'); await open(wf('RL'), 're-RL'); await ta('re-RL-ta'); await right('Create New Version', 're-RL-create'); await answer('Yes', 're-RL-created'); const v = {db0: rdb('RL')};
            v.onV2 = await rel_('re-RL-v2', 'https://doi.org/10.1234/two'); v.db1 = rdb('RL'); await choose(1, 're-RL-v1'); v.v1Shows = await rel_('re-RL-v1-rel'); v.onV1 = await rel_('re-RL-v1-save', 'https://doi.org/10.1234/one'); v.db2 = rdb('RL'); await choose(2, 're-RL-v2b'); v.v2Shows = await rel_('re-RL-v2-rel'); v.pubs = dbState('RL'); out.versions = v;
            fact('relations', out);
        });

        if (on('moves') && !isOPS) await sect('moves', async () => {
            await as('mgr');
            for (const [k, stage, name] of [['M1', 'Copyediting', 'Send To Production'], ['M2', 'Copyediting', 'Cancel Copyediting'], ...(isOMP ? [['M3', 'Production', 'Back To Copyediting']] : []), ['M4', 'Copyediting', 'Send To Production'], ['M5', 'Production', 'Back To Copyediting']]) {
                const o = {}; await open(wf(k), `mo-${k}`);
                if (/M[45]/.test(k)) { await future(`mo-${k}`, true); await ta(`mo-${k}-ta0`); await publishFlow(`mo-${k}`, {issue: '2'}); await open(wf(k), `mo-${k}-scheduled`); }
                o.db0 = dbState(k); o.stage = await press(stage, `mo-${k}-stage`); const m = marks();
                await region('action-items').getByRole('button', {name, exact: true}).click(); await wait(2500); o.wizard = flat(await page.locator('main').innerText().catch(() => page.locator('body').innerText()), 300); await shot(page, `k4-mo-${k}-wizard`).catch(() => {}); o.steps = [];
                for (let i = 0; i < 6; i++) {
                    await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'detached', timeout: 8000}).catch(() => {});
                    const rec = page.getByRole('button', {name: 'Record Decision', exact: true}); const skip = page.getByRole('button', {name: 'Skip this email', exact: true}); const cont = page.getByRole('button', {name: 'Continue', exact: true});
                    const b = (await rec.count()) ? rec : (await skip.count()) ? skip : (await cont.count()) ? cont : null; if (!b) break;
                    o.steps.push(flat(await b.first().innerText(), 40)); await b.first().click(); await wait(2000);
                }
                const s = await screen(page); record(`k4-mo-${k}-end`, s); await shot(page, `k4-mo-${k}-end`).catch(() => {}); o.end = flat(s.text && s.text.dialog, 400); o.traffic = since(m); o.db1 = dbState(k);
                o.reopened = await open(wf(k), `mo-${k}-reopened`); for (const e of ['Submission', 'Copyediting', 'Production']) o[e] = await press(e, `mo-${k}-re-${e}`); o.ta = await ta(`mo-${k}-ta`);
                fact(`moves:${k}`, o);
            }
        });

        if (on('del')) await sect('del', async () => {
            const o = {}; const id = S.X.id; await as('mgr');
            const rows = () => Object.fromEntries(['submissions', 'publications', 'stage_assignments', 'submission_files', 'edit_decisions', 'review_rounds'].map((x) => [x, String(sql(app, `select count(*) from ${x} where submission_id=${id}`))]));
            const counts = () => page.evaluate(() => { const o = {}; for (const a of document.querySelectorAll('nav a')) { if (a.closest('[role=dialog]')) continue; const x = (a.textContent || '').trim().replace(/\s+/g, ' '); if (/\d/.test(x)) o[x.replace(/\d+/g, '').trim()] = Number(x.match(/\d+/)[0]); } return o; });
            await page.goto(url('/dashboard/editorial?currentViewId=declined')); await wait(2000); record('k4-de-list', await screen(page)); await shot(page, 'k4-de-list').catch(() => {}); o.before = await counts(); o.rowsBefore = rows();
            await open(`${wf('X')}&currentViewId=declined`, 'de-X'); await press(isOPS ? 'Production' : 'Submission', 'de-X-stage');
            const b = region('action-items').getByRole('button', {name: 'Delete', exact: true}); await loc(page, 'stage actions: Delete', b); await b.click(); await page.waitForTimeout(700);
            const since_ = new Date(); const m = marks(); const t0 = Date.now(); await top().getByRole('button', {name: 'Confirm', exact: true}).click();
            o.trail = []; for (let i = 0; i < 10; i++) { await page.waitForTimeout(700); o.trail.push([Date.now() - t0, await counts()]); }
            await wait(500); record('k4-de-after', await screen(page)); await shot(page, 'k4-de-after').catch(() => {}); o.url = rel(page.url()); o.traffic = since(m); o.rowsAfter = rows();
            await page.reload(); await wait(2000); o.reloaded = await counts();
            o.mail = {author: await app.mail.count({to: `${t}au@mail.test`, since: since_}), all: await app.mail.count({since: since_}).catch((e) => String(e.message).slice(0, 80))};
            await signIn(page, `${t}au`, {contextPath: t}); await page.context().clearCookies(); await page.goto(url('/login/lostPassword')); await page.locator('input[name="email"]').fill(`${t}au@mail.test`); await page.locator('form#lostPasswordForm button[type="submit"], form.lost_password button[type="submit"], form#lostPasswordForm .submit').first().click(); await wait(4000);
            o.mail.control = await app.mail.count({to: `${t}au@mail.test`, since: since_}); fact('del', o);
        });
    } finally {
        record('k4-facts', {...facts, [`errs:${PHASES.join('+')}`]: errs, [`bad:${PHASES.join('+')}`]: bad, [`browserDialogs:${PHASES.join('+')}`]: browserDialogs}, {merge: true});
        await close();
    }
});
