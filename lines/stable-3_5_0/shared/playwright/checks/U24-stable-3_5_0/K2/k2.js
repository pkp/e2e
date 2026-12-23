// U24 on stable-3_5_0, claim check chunk K2: the workflow panel's header, the stage bubble, the side menu's "Workflow"
// group and review rounds, the no-access box, the language line, the status box, unreached stages (spec
// lines/stable-3_5_0/docs/specs/U24-workflow-screen-and-stage-access.md, Actors rows "Open a stage's panels", "View" /
// "Preview", "Activity Log", "Library"; Rules 4-8 and 13-16; register A6, A19, OPS2, OPS3, OPS7).
// It drives what the kept sweep beside it (../SW19/sw19.js: every state as the Journal Manager, Editor, Section Editor,
// Guest Editor, Copyeditor, Layout Editor, Funding Coordinator, Author) and main's checks/U24/I28/i28.js (the review
// entry, one round) do not settle.
//
// One scratch context per app and run (tag u24sk2<run>…) and, on OJS/OMP, `lim`, whose Section Editor role has no
// Review stage. On OPS the section carries `wordCount: 0`: without a stored word limit "Title & Abstract" answers 500.
// Phases (PHASES=…, default all, in this order; `seed` writes outFile('k2-seed.json'), which the others read):
//   seed     contexts, users, submissions
//   names    two contributors added on screen to S (OPS P), so the names line has three names
//   states   the manager walks every stage entry of the states SW19 has not (three rounds accepted, a press's two
//            review stages, published / scheduled from Copyediting, a French submission, an edited volume; all of OPS)
//   lists    the stage label and the names cell of every dashboard view and of My Submissions, against the panel header
//   header   Preview / View / Activity Log / Library pressed, per role; the press's work-type menu used and reloaded
//   draft    the draft's header and "Preview" as manager, assigned Section Editor / Moderator, admin
//   french   the interface in French (Canada): menu, status line, buttons, as manager and Author
//   groups   the side menu's group headings pressed, folded and unfolded
//   more     the "Participants" rows' "More Actions" menus, for who may assign and who may not
//   entry    the review stage's own entry with files in two rounds: tables, every button on it pressed (Editor)
//   roles    each assistant and two-role account on its assigned submissions, every stage entry
//   author   the Author: every entry of several states; the review entry pressed from Submission, the round and an
//            unreached Production, and typed
//   spin     A19: an upload window opened and cancelled on "Galleys" (OJS, OPS) and on "Submission Files" (OJS, OMP), the
//            reload's two answers held back, every API request logged; the galley example (OJS, OPS)
//   version  a second version made and retitled; the header's title with version 1 and 2 chosen; Unpublish
//
// Run (each app twice, on the scenario fleet):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U24-stable-3_5_0 PROBE_AGENT=ccK2 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U24-stable-3_5_0/K2/k2.js      (then PROBE_RUN=s2)
// Facts: k2-facts-<run>-<app>.json; each screen k2-<label>-<run>-<app>.json / .png; phases that died: k2-summary.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile} = require('../../../probe');

const {waitForEditorReady} = require('../../../support/richtext.js');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'names', 'states', 'lists', 'header', 'draft', 'entry', 'roles', 'author', 'french', 'more', 'groups', 'spin', 'version'];
const PHASES = process.env.PHASES ? process.env.PHASES.split(',') : ALL;
const on = (p) => PHASES.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 400));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');

/** The workflow panel as data. */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => txt(d).slice(0, 400));
    if (!root) return {panel: false, others};
    const level = (a) => { const c = a.className || ''; return /!px-(7|9)\b/.test(c) ? 2 : /!px-(10|12)\b/.test(c) ? 3 : /!px-(14|16)\b/.test(c) ? 4 : 1; };
    const menu = [...root.querySelectorAll('nav a')].map((a) => ({t: (a.textContent || '').trim().replace(/\s+/g, ' '), level: level(a), visible: vis(a), striped: /!border-s-8/.test(a.className), selected: /bg-selection-dark/.test(a.className), exp: a.getAttribute('aria-expanded')}));
    const prim = root.querySelector('[data-cy="workflow-primary-items"]');
    const sec = root.querySelector('[data-cy="workflow-secondary-items"]');
    const act = root.querySelector('[data-cy="workflow-action-items"]');
    const cl = root.querySelector('[data-cy="workflow-controls-left"]');
    const cr = root.querySelector('[data-cy="workflow-controls-right"]');
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => txt(b) || b.getAttribute('aria-label')).filter(Boolean) : null);
    const statusH = prim ? [...prim.querySelectorAll('h3')].find((x) => /Status/.test(x.innerText) && x.closest('div.border')) : null;
    const dot = header.querySelector('span[class*="bg-stage-"]');
    const lines = [...header.querySelectorAll('*')].filter((e) => vis(e) && e.children.length === 0 && e.innerText && e.innerText.trim()).map((e) => ({t: txt(e), deco: getComputedStyle(e).textDecorationLine, y: Math.round(e.getBoundingClientRect().top)}));
    return {panel: true, headerText: txt(header), lines, buttons: btns(header), bubble: dot && dot.nextElementSibling ? txt(dot.nextElementSibling) : null, bubbleColour: dot ? (dot.className.match(/bg-stage-[\w-]+/) || [])[0] : null,
        heading: txt(root.querySelector('.pkp-modal-scroll-container h2')), status: statusH ? {h3: txt(statusH), text: txt(statusH.closest('div.border')).replace(txt(statusH), '').trim()} : null,
        noAccess: /You don't currently have access to that stage of the workflow\./.test(root.innerText),
        primary: prim ? txt(prim).slice(0, 1200) : null, primaryH3: prim ? [...prim.querySelectorAll('h3')].filter(vis).map(txt) : [], primaryButtons: btns(prim),
        tables: prim ? [...prim.querySelectorAll('table')].filter(vis).map((t) => [...t.querySelectorAll('tbody tr')].map((r) => txt(r).slice(0, 160))) : [],
        actions: btns(act), secondary: sec ? txt(sec).slice(0, 400) : null, secondaryButtons: btns(sec), left: txt(cl), right: btns(cr), menu, others};
}).catch((e) => ({error: String(e.message)}));
const shape = (i) => (i.menu || []).map((m) => `${'  '.repeat(m.level - 1)}${m.t}${m.visible ? '' : ' (hidden)'}${m.striped ? ' [stripe]' : ''}${m.selected ? ' [sel]' : ''}${m.exp == null ? '' : ` {exp ${m.exp}}`}`);

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const seedFile = outFile('k2-seed.json');
    const facts = {}; const phases = {};
    const fact = (k, v) => { facts[k] = v; console.log(`[k2 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 300)); };
    async function sect(name, fn) {
        const t0 = Date.now();
        try { await fn(); phases[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { phases[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 4).join(' | ')}; console.log(`[${name} FAILED]`, phases[name].error); }
        record('k2-facts', facts, {merge: true}); record('k2-summary', phases, {merge: true});
    }

    if (on('seed')) await sect('seed', async () => {
        const t = tag(`u24sk2${RUN}`); const u = (k) => `${t}${k}`;
        const roles = isOPS ? {mgr: ['manager'], se: ['sectionEditor'], au: ['author'], ebm: ['editorialBoardMember']}
            : {mgr: ['manager'], ed: ['editor'], se: ['sectionEditor'], sl: ['sectionEditor', 'layoutEditor'], mc: ['manager', 'copyeditor'], ce: ['copyeditor'], le: ['layoutEditor'], pr: ['proofreader'], ds: ['designer'], ix: ['indexer'], mk: ['marketing'], fc: ['funding'], ebm: ['editorialBoardMember'], au: ['author'], rv: ['externalReviewer'], rv2: ['externalReviewer'], ...(isOMP ? {ri: ['internalReviewer']} : {})};
        const users = Object.entries(roles).map(([k, r]) => ({username: u(k), roles: r}));
        await app.api.createContext({tag: t, context: {contactName: `Contact ${t}`, contactEmail: `${t}c@mail.test`, supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, users,
            ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}),
            ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2027}]} : {})});
        const subs = {};
        const mk = async (k, spec, ctx = t, sub = u('au')) => {
            try { const r = await app.api.createSubmission({tag: `${ctx}${k}`, context: ctx, submitter: sub, title: `${k} k2 ${ctx}`, ...spec}); subs[k] = {id: r.submissionId, pub: r.publicationId, rounds: (r.reviewRounds || []).map((x) => x.id)}; } catch (e) { subs[k] = {error: String(e.message).slice(0, 400)}; }
            console.log(app.name, 'seed', k, JSON.stringify(subs[k]));
        };
        const P = (list) => list.map(([k, role]) => ({username: u(k), role}));
        const S = {se: 'sectionEditor', ce: 'copyeditor', le: 'layoutEditor', pr: 'proofreader', ds: 'designer', ix: 'indexer', mk: 'marketing', fc: 'funding', sl: 'layoutEditor', mc: 'copyeditor'};
        const part = (keys) => ({participants: P(keys.map((k) => [k, S[k]]))});
        const fr = {locale: 'fr_CA', title: {fr_CA: `FR k2 ${t}`}, abstract: {fr_CA: 'Un résumé.'}};
        const side = {};
        if (isOPS) {
            const g = {galleys: [{label: 'REM', locale: 'en', urlRemote: 'https://example.org/k2.pdf'}, {label: 'PDF', locale: 'en', file: 'preprint.pdf'}]};
            await mk('P', {...part(['se']), ...g}); await mk('X', {decisions: ['decline'], ...part(['se'])}); await mk('D', {published: true, ...part(['se'])});
            await mk('DV', {published: true, ...part(['se'])}); await mk('DR', {submitted: false, ...part(['se'])}); await mk('FR', {...fr, ...part(['se'])});
        } else {
            const ext = 'sendExternalReview'; const iss = isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {};
            const all = ['se', 'ce', 'le', 'pr', 'ds', 'ix', 'mk', 'fc', 'sl', 'mc'];
            const g = isOJS ? {galleys: [{label: 'REM', locale: 'en', urlRemote: 'https://example.org/k2.pdf'}, {label: 'PDF', locale: 'en', file: 'article.pdf'}]} : {};
            await mk('S', {...part(all), files: [{file: 'article.pdf'}]});
            await mk('R', {decisions: [ext], reviewRounds: [{reviewers: [{username: u('rv'), status: 'accepted'}], files: [{file: 'article.pdf'}]}, {reviewers: [{username: u('rv2'), status: 'accepted'}], files: [{file: 'notes.md'}]}], ...part(all)});
            await mk('C3', {decisions: [ext, 'newExternalReviewRound', 'newExternalReviewRound', 'accept'], reviewRounds: [{reviewers: [{username: u('rv'), status: 'accepted'}]}], ...part(['se', 'le', 'fc'])});
            await mk('C', {decisions: [ext, 'accept'], reviewRounds: [{reviewers: []}], ...part(all)});
            await mk('P', {decisions: ['skipExternalReview', 'sendToProduction'], ...part(all), ...g});
            await mk('D', {decisions: [ext, 'accept', 'sendToProduction'], reviewRounds: [{reviewers: []}], published: true, ...iss, ...part(all)});
            await mk('PC', {decisions: ['skipExternalReview'], published: true, ...iss, ...part(['se', 'ce', 'le'])});
            if (isOJS) await mk('SC', {decisions: ['skipExternalReview'], published: true, issue: {volume: 2, number: 1, year: 2027}, ...part(['se', 'ce', 'le'])});
            await mk('DV', {decisions: ['skipExternalReview', 'sendToProduction'], published: true, ...iss, ...part(['se'])});
            await mk('X', {decisions: ['initialDecline'], ...part(['se', 'ce', 'fc'])}); await mk('DR', {submitted: false, ...part(['se'])}); await mk('FR', {...fr, ...part(['se'])});
            if (isOMP) {
                await mk('RI', {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: []}], ...part(['se', 'fc'])});
                await mk('RIE', {decisions: ['sendInternalReview', 'newInternalReviewRound', ext], ...part(['se'])});
                await mk('EV', {workType: 'editedVolume', ...part(['se'])});
            }
            const l = tag(`u24sk2${RUN}l`);
            const noReview = isOMP ? {review: false, internalReview: false} : {review: false};
            await app.api.createContext({tag: l, context: {contactName: `Contact ${l}`, contactEmail: `${l}c@mail.test`}, roles: {sectionEditor: {stages: noReview}}, users: [{username: `${l}se`, roles: ['sectionEditor']}, {username: `${l}au`, roles: ['author']}]});
            const lp = {participants: [{username: `${l}se`, role: 'sectionEditor'}]};
            await mk('LR', {decisions: [ext], ...lp}, l, `${l}au`); await mk('LS', {...lp}, l, `${l}au`);
            side.lim = l;
        }
        fs.writeFileSync(seedFile, JSON.stringify({context: t, subs, side}, null, 2));
        note(`K2 [${app.name}] ${RUN}: scratch context ${t}${side.lim ? `, lim ${side.lim} (Section Editor without Review)` : ''}; subs ${Object.entries(subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
        fact('seed', {context: t, subs, side});
    });
    const {context: t, subs: S, side} = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    if (PHASES.length === 1 && on('seed')) return;
    const U = (k) => (k === 'admin' ? 'admin' : `${t}${k}`);
    const url = (p, ctx = t) => app.url(`/index.php/${ctx}/en${p}`);
    const wf = (k, key, ctx) => url(`/dashboard/editorial?workflowSubmissionId=${S[k].id}${key ? `&workflowMenuKey=${key}` : ''}`, ctx);
    const my = (k, key) => url(`/dashboard/mySubmissions?workflowSubmissionId=${S[k].id}${key ? `&workflowMenuKey=${key}` : ''}`);
    const {page, close} = await launch(app);
    const errs = []; const bad = []; const browserDialogs = [];
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 220)); });
    page.on('pageerror', (e) => errs.push(`pageerror ${String(e.message).slice(0, 220)}`));
    page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 180)}`); });
    page.on('dialog', async (d) => { browserDialogs.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    async function settle() {
        await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 30000}).catch(() => {});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 20000}).catch(() => {});
        await idle(page); await page.waitForTimeout(500); await idle(page);
    }
    async function snap(label) {
        const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)}));
        const info = await wfInfo(page);
        record(`k2-${label}`, {...s, info}); await shot(page, `k2-${label}`).catch(() => {});
        return {s, info};
    }
    const read = (i, s, e0, b0) => ({key: new URL(page.url()).searchParams.get('workflowMenuKey'), heading: i.heading, bubble: i.bubble, colour: i.bubbleColour, buttons: i.buttons, status: i.status, noAccess: i.noAccess,
        primary: flat(i.primary, 260), h3: i.primaryH3, tables: i.tables, primaryButtons: i.primaryButtons, changeInPrimary: (i.primaryButtons || []).includes('Change'), left: i.left, right: i.right, actions: i.actions, secondary: flat(i.secondary, 200), secondaryButtons: i.secondaryButtons,
        others: i.others, notices: s && s.notices, errors: errs.slice(e0), bad: bad.slice(b0)});
    async function open(u_, label) { const e0 = errs.length; const b0 = bad.length; await page.goto(u_); await settle(); const {info, s} = await snap(label); return {lines: (info.lines || []).map((l) => `${l.t}${l.deco !== 'none' ? ` {${l.deco}}` : ''} @${l.y}`), header: flat(info.headerText), menu: shape(info), ...read(info, s, e0, b0)}; }
    /** One side-menu entry pressed (label, menu level, nth of that label). */
    async function press(label, level, nth, snapLabel) {
        const i = await wfInfo(page); let n = -1;
        const idx = (i.menu || []).findIndex((m) => m.t === label && m.level === level && ++n === nth);
        if (idx < 0) return {label, missing: true};
        const e0 = errs.length; const b0 = bad.length;
        await panel().locator('nav a').nth(idx).click({timeout: 10000}).catch((x) => console.log('click failed', label, String(x.message).slice(0, 80)));
        await idle(page); await page.waitForTimeout(700); await idle(page);
        const {info, s} = await snap(snapLabel);
        return {label, menu: shape(info), ...read(info, s, e0, b0)};
    }
    /** Every entry of the "Workflow" group pressed in turn, a folded round's parent unfolded first. */
    async function walk(prefix) {
        const i0 = await wfInfo(page); const out = []; const seen = {}; let group = null; let parent = null; const targets = [];
        for (const m of i0.menu || []) {
            if (m.level === 1) { group = m.t; continue; }
            if (group !== 'Workflow' && group !== 'Flux des travaux') continue;
            if (m.level === 2) parent = m.t;
            const k = `${m.t}|${m.level}`; seen[k] = (seen[k] || 0) + 1; targets.push({...m, parent, nth: seen[k] - 1});
        }
        for (const [n, x] of targets.entries()) {
            if (x.level === 3) { let c = -1; const now = (await wfInfo(page)).menu.find((m) => m.t === x.t && m.level === 3 && ++c === x.nth); if (now && !now.visible) await press(x.parent, 2, 0, `${prefix}-${n}-unfold`); }
            const r = await press(x.t, x.level, x.nth, `${prefix}-${n}`); delete r.menu; out.push({...r, parent: x.parent});
        }
        return out;
    }
    const as = async (who, ctx) => { await signIn(page, ctx ? `${ctx}${who}` : U(who), {contextPath: ctx || t}); await idle(page); };
    /** Presses one control of the panel, records what opens, closes the top window again. */
    async function pressAndSee(locator, label) {
        const e0 = errs.length; const b0 = bad.length; const d0 = browserDialogs.length; const u0 = page.url(); const p0 = page.context().pages().length;
        if (!(await locator.count())) return {missing: true};
        await loc(page, label, locator);
        await locator.first().click({timeout: 8000}).catch((e) => console.log('press failed', label, String(e.message).slice(0, 80)));
        await idle(page); await page.waitForTimeout(1500); await idle(page);
        const s = await screen(page).catch(() => ({})); record(`k2-${label}`, s); await shot(page, `k2-${label}`).catch(() => {});
        const out = {movedTo: page.url() !== u0 ? rel(page.url()) : null, pages: page.context().pages().length - p0, dialog: flat(s.text && s.text.dialog, 700), notices: s.notices, errors: errs.slice(e0), bad: bad.slice(b0), browserDialogs: browserDialogs.slice(d0)};
        return out;
    }
    async function closeWindow() {
        const c = page.getByRole('dialog').last().getByRole('button', {name: 'Close', exact: true}).first();
        await c.click({timeout: 6000}).catch(() => {}); await page.waitForTimeout(900); await idle(page);
    }
    const headerBtn = (name) => panel().locator('[data-cy="sidemodal-header"]').getByRole('button', {name, exact: true});

    try {
        if (on('names')) await sect('names', async () => {
            const k = isOPS ? 'P' : 'S'; const out = [];
            await as('mgr');
            for (const [g, f] of [['Zora', 'Second'], ['Yann', 'Third']]) {
                await page.goto(wf(k)); await settle(); await press('Contributors', 2, 0, `na-${g}`);
                await panel().getByRole('button', {name: 'Add Contributor', exact: true}).click();
                const d = page.locator('[data-cy="active-modal"]').filter({has: page.locator('[name="givenName-en"]')}); await d.locator('[name="givenName-en"]').waitFor({timeout: 25000});
                await d.locator('[name="givenName-en"]').fill(g); await d.locator('[name="familyName-en"]').fill(f); await d.locator('[name="email"]').fill(`${t}${g.toLowerCase()}@mail.test`); await d.locator('select[name="country"]').selectOption('CA');
                await shot(page, `k2-na-form-${g}`).catch(() => {});
                await d.getByRole('button', {name: 'Save', exact: true}).click(); await page.waitForTimeout(2000); await idle(page);
                const {info, s} = await snap(`na-${g}-saved`); out.push({lines: (info.lines || []).map((l) => l.t), others: info.others, notices: s.notices});
            }
            fact('names', out);
        });

        if (on('states')) await sect('states', async () => {
            await as('mgr');
            for (const k of isOPS ? ['P', 'X', 'D', 'FR'] : ['S', 'C3', 'D', 'PC', ...(isOJS ? ['SC'] : ['RI', 'RIE', 'EV']), 'FR']) {
                if (!S[k].id) continue;
                const o = await open(wf(k), `st-${k}`); o.walk = await walk(`st-${k}`); fact(`states:${k}`, o);
            }
            await as('se');
            for (const k of isOPS ? ['P', 'X', 'D'] : ['C3', 'P', 'D', 'PC']) { const o = await open(wf(k), `st-se-${k}`); o.walk = await walk(`st-se-${k}`); fact(`states:se:${k}`, o); }
        });

        if (on('lists')) await sect('lists', async () => {
            const rows = () => page.locator('tbody tr').evaluateAll((trs) => trs.filter((r) => r.getClientRects().length).map((r) => { const d = r.querySelector('span[class*="bg-stage-"]'); return {text: r.innerText.trim().replace(/\s+/g, ' ').slice(0, 300), stage: d && d.nextElementSibling ? d.nextElementSibling.innerText.trim() : null, colour: d ? (d.className.match(/bg-stage-[\w-]+/) || [])[0] : null, underlined: [...r.querySelectorAll('*')].filter((e) => e.children.length === 0 && getComputedStyle(e).textDecorationLine === 'underline').map((e) => e.innerText.trim())}; }));
            const out = {};
            await as('mgr'); await page.goto(url('/dashboard/editorial')); await idle(page); await page.waitForTimeout(800);
            const views = await page.locator('nav a[href*="currentViewId="]').evaluateAll((as) => [...new Set(as.map((a) => new URL(a.href).searchParams.get('currentViewId')))]);
            for (const v of views) { await page.goto(url(`/dashboard/editorial?currentViewId=${v}`)); await idle(page); await page.waitForTimeout(800); record(`k2-list-${v}`, await screen(page)); await shot(page, `k2-list-${v}`).catch(() => {}); out[v] = (await rows()).filter((r) => r.stage || /k2/.test(r.text)); }
            await as('au'); await page.goto(url('/dashboard/mySubmissions')); await idle(page); await page.waitForTimeout(800);
            const mine = await page.locator('nav a[href*="mySubmissions"][href*="currentViewId="]').evaluateAll((as) => [...new Set(as.map((a) => new URL(a.href).searchParams.get('currentViewId')))]);
            for (const v of mine.length ? mine : ['']) { await page.goto(url(`/dashboard/mySubmissions${v ? `?currentViewId=${v}` : ''}`)); await idle(page); await page.waitForTimeout(800); record(`k2-mylist-${v}`, await screen(page)); await shot(page, `k2-mylist-${v}`).catch(() => {}); out[`my:${v}`] = (await rows()).filter((r) => r.stage || /k2/.test(r.text)); }
            const hdr = {};
            await as('mgr');
            for (const k of Object.keys(S)) { if (!S[k].id || /^L[RS]$/.test(k)) continue; await page.goto(wf(k)); await settle(); const i = await wfInfo(page); hdr[k] = {id: S[k].id, bubble: i.bubble, colour: i.bubbleColour, names: ((i.lines || []).find((l) => l.deco === 'underline') || {}).t, buttons: i.buttons}; }
            fact('lists', {views, mine, rows: out, header: hdr});
        });

        if (on('header')) await sect('header', async () => {
            const out = {};
            for (const [who, k] of isOPS ? [['mgr', 'P'], ['se', 'P']] : [['mgr', 'P'], ['ed', 'P'], ['se', 'P'], ['le', 'P'], ['ce', 'C'], ['fc', 'R']]) {
                await as(who); await page.goto(wf(k)); await settle();
                const o = {buttons: (await wfInfo(page)).buttons};
                o.library = await pressAndSee(headerBtn('Library'), `hd-${who}-library`); await closeWindow();
                if (await headerBtn('Activity Log').count()) { o.log = await pressAndSee(headerBtn('Activity Log'), `hd-${who}-log`); await closeWindow(); }
                if (await headerBtn('Preview').count()) o.preview = await pressAndSee(headerBtn('Preview'), `hd-${who}-preview`);
                await page.goto(wf(isOPS ? 'X' : k === 'R' ? 'C' : 'D')); await settle();
                for (const b of ['View', 'Preview']) if (await headerBtn(b).count()) { o[`second:${b}`] = await pressAndSee(headerBtn(b), `hd-${who}-second-${b}`); break; }
                out[who] = o;
            }
            if (isOPS) { await as('mgr'); await page.goto(wf('D')); await settle(); out.viewD = await pressAndSee(headerBtn('View'), 'hd-mgr-D-view'); }
            await as('au'); await page.goto(my(isOPS ? 'P' : 'S')); await settle(); out.au = {buttons: (await wfInfo(page)).buttons, library: await pressAndSee(headerBtn('Library'), 'hd-au-library')}; await closeWindow();
            await as('mgr'); await page.goto(wf('D')); await settle(); out.logPublished = await pressAndSee(headerBtn('Activity Log'), 'hd-mgr-D-log'); await closeWindow();
            if (isOMP) {
                await page.goto(wf('EV')); await settle(); const wt = {};
                const btn = (n) => panel().locator('[data-cy="sidemodal-header"]').getByRole('button', {name: n}).last();
                await btn(/Edited Volume/).click(); await page.waitForTimeout(600); wt.items = await page.getByRole('menuitem').allInnerTexts(); await shot(page, 'k2-hd-worktype', {viewport: true}).catch(() => {});
                await page.getByRole('menuitem', {name: 'Monograph', exact: true}).click(); await page.waitForTimeout(1500); await idle(page); const {info, s} = await snap('hd-worktype-changed'); wt.after = {buttons: info.buttons, others: info.others, notices: s.notices};
                await page.reload(); await settle(); wt.reloaded = (await wfInfo(page)).buttons;
                out.workType = wt;
            }
            fact('header', out);
        });

        if (on('draft')) await sect('draft', async () => {
            const out = {};
            for (const who of ['mgr', 'se', 'admin']) {
                await as(who); const o = await open(wf('DR'), `dr-${who}`);
                if (await headerBtn('Preview').count()) {
                    let st = null; const h = (r) => { if (r.request().isNavigationRequest()) st = `${r.status()} ${rel(r.url())}`; }; page.on('response', h);
                    o.preview = await pressAndSee(headerBtn('Preview'), `dr-${who}-preview`); page.off('response', h);
                    o.previewAnswer = st; o.previewBody = flat(await page.locator('body').innerText().catch(() => ''), 300);
                }
                out[who] = o;
            }
            fact('draft', out);
        });

        if (on('entry') && !isOPS) await sect('entry', async () => {
            const rev = isOMP ? 'External Review' : 'Review'; const out = {};
            await as('ed'); out.landing = await open(wf('R'), 'en-landing'); out.walk = await walk('en-R');
            await press(rev, 2, 0, 'en-entry');
            const n = (await wfInfo(page)).primaryButtons || []; out.controls = n;
            const names = [...new Set(n)].filter((x) => !/^(Change|More Actions)$/.test(x));
            for (const [j, name] of names.entries()) {
                await page.goto(wf('R', 'workflow_3')); await settle();
                const b = panel().locator('[data-cy="workflow-primary-items"]').getByRole('button', {name, exact: true});
                const a = panel().locator('[data-cy="workflow-primary-items"]').getByRole('link', {name, exact: true});
                out[`press:${name}`] = await pressAndSee((await b.count()) ? b : a, `en-press${j}`);
            }
            if (isOMP) { out.internal = await open(wf('RI', 'workflow_2'), 'en-internal'); const i = await wfInfo(page); out.internalControls = i.primaryButtons; out.internalAdd = await pressAndSee(panel().locator('[data-cy="workflow-primary-items"]').getByRole('button', {name: 'Add Reviewer', exact: true}), 'en-internal-add'); }
            fact('entry', out);
        });

        if (on('roles') && !isOPS) await sect('roles', async () => {
            const plan = {ce: ['S', 'R', 'C', 'PC', 'X'], le: ['S', 'C', 'P', 'D'], pr: ['S', 'P'], ds: ['S', 'P'], ix: ['S', 'P'], mk: ['S', 'P'], fc: ['S', 'R', 'C', 'X'], sl: ['R', 'P', 'D'], mc: ['R', 'C', 'P']};
            for (const [who, ks] of Object.entries(plan)) { await as(who); for (const k of ks) { const o = await open(wf(k), `ro-${who}-${k}`); o.walk = await walk(`ro-${who}-${k}`); fact(`roles:${who}:${k}`, o); } }
            await as('se', side.lim);
            for (const k of ['LR', 'LS']) { const o = await open(wf(k, null, side.lim), `ro-lim-${k}`); o.walk = await walk(`ro-lim-${k}`); fact(`roles:lim:${k}`, o); }
        });

        if (on('author')) await sect('author', async () => {
            await as('au');
            for (const k of isOPS ? ['P', 'X', 'D', 'FR'] : ['S', 'R', 'C3', 'D', 'PC', 'FR', ...(isOMP ? ['RI', 'RIE'] : [])]) { const o = await open(my(k), `au-${k}`); o.walk = await walk(`au-${k}`); fact(`author:${k}`, o); }
            if (isOPS) return;
            const rev = isOMP ? 'External Review' : 'Review'; const out = {};
            for (const [k, entry, key] of [['R', rev, 'workflow_3'], ...(isOMP ? [['RI', 'Internal Review', 'workflow_2']] : [])]) {
                const o = {};
                for (const from of ['round', 'Submission', 'Production']) {
                    await page.goto(my(k)); await settle();
                    if (from !== 'round') await press(from, 2, 0, `au-en-${k}-${from}-before`);
                    o[from] = await press(entry, 2, 0, `au-en-${k}-${from}`);
                }
                o.typed = await open(my(k, key), `au-en-${k}-typed`);
                out[k] = o;
            }
            fact('author:entry', out);
        });

        if (on('french')) await sect('french', async () => {
            const out = {}; const fr = (where, k, key) => app.url(`/index.php/${t}/fr_CA/dashboard/${where}?workflowSubmissionId=${S[k].id}${key ? `&workflowMenuKey=${key}` : ''}`);
            for (const [who, where, ks] of [['mgr', 'editorial', isOPS ? ['P', 'D', 'X'] : ['P', 'D']], ['au', 'mySubmissions', ['P', 'D']]]) {
                await as(who);
                for (const k of ks) for (const key of who === 'mgr' ? ['workflow_5', 'publication_titleAbstract'] : ['publication_titleAbstract']) {
                    const o = await open(fr(where, k, key), `fr-${who}-${k}-${key}`); const i = await wfInfo(page);
                    out[`${who}:${k}:${key}`] = {menu: o.menu, header: o.header, heading: o.heading, primary: flat(i.primary, 300), left: i.left, right: i.right, actions: i.actions, errors: o.errors, bad: o.bad};
                }
            }
            if (!isOPS) for (const [who, where] of [['mgr', 'editorial'], ['au', 'mySubmissions']]) {   // the review entry's name and heading
                await as(who); const o = await open(fr(where, 'R'), `fr-${who}-R`); const i = await wfInfo(page);
                out[`${who}:R`] = {menu: o.menu, header: o.header, heading: o.heading, primary: flat(i.primary, 300), errors: o.errors, bad: o.bad};
                if (who === 'mgr') { const w = await walk('fr-mgr-R'); out['mgr:R'].walk = w.map((e) => ({label: e.label, heading: e.heading, primary: flat(e.primary, 200)})); }
            }
            fact('french', out);
        });

        if (on('more')) await sect('more', async () => {   // the "Participants" column's own menus, for who may assign and who may not
            const out = {};
            for (const [who, k, key] of isOPS ? [['mgr', 'P', 'workflow_5'], ['se', 'P', 'workflow_5']] : [['mgr', 'P', 'workflow_5'], ['se', 'P', 'workflow_5'], ['le', 'P', 'workflow_5'], ['le', 'S', 'workflow_5'], ['ce', 'S', 'workflow_4'], ['fc', 'S', 'workflow_1']]) {
                await as(who); await page.goto(wf(k, key)); await settle(); const o = {};
                const sec = panel().locator('[data-cy="workflow-secondary-items"]'); o.buttons = (await wfInfo(page)).secondaryButtons;
                const menus = sec.locator('button[aria-label$="More Actions"]'); o.menus = [];
                for (let n = 0; n < await menus.count(); n++) { const name = await menus.nth(n).getAttribute('aria-label'); await menus.nth(n).click(); await page.waitForTimeout(400); o.menus.push([name, await page.getByRole('menuitem').allInnerTexts()]); if (n === 0) await shot(page, `k2-more-${who}-${k}`, {viewport: true}).catch(() => {}); await page.locator('[role="menu"]').first().press('Escape').catch(() => {}); await page.waitForTimeout(300); }
                out[`${who}:${k}`] = o;
            }
            fact('more', out);
        });

        if (on('groups')) await sect('groups', async () => {   // each group heading of the side menu pressed twice, then the page reloaded
            const out = {};
            for (const [who, u_] of [['mgr', wf('P')], ['au', my('P')]]) {
                await as(who); await page.goto(u_); await settle(); const o = {before: shape(await wfInfo(page)), presses: []};
                for (const g of (await wfInfo(page)).menu.filter((m) => m.level === 1).map((m) => m.t)) for (const n of [1, 2]) {
                    const r = await press(g, 1, 0, `gr-${who}-${g}-${n}`); o.presses.push({group: g, n, visible: r.menu.filter((m) => !/\(hidden\)/.test(m)), heading: r.heading, key: r.key, errors: r.errors});
                }
                await press('Workflow', 1, 0, `gr-${who}-folded`); await page.reload(); await settle(); o.reloaded = shape(await wfInfo(page)); out[who] = o;
            }
            fact('groups', out);
        });

        if (on('spin')) await sect('spin', async () => {
            await as('mgr'); const out = {};
            let ev = []; let t0 = Date.now(); const at = () => Date.now() - t0;
            await page.exposeFunction('k2spin', (st) => { ev.push([at(), st]); });
            const PUB = /\/submissions\/\d+\/publications\/\d+$/; const SUB = /\/submissions\/\d+$/;
            let recording = false; const wanted = (r) => recording && /\/api\/v1\//.test(r.url()); const named = (r) => decodeURIComponent(r.url().split('/v1/')[1] || '').slice(0, 110);
            page.on('request', (r) => { if (wanted(r)) ev.push([at(), `sent ${named(r)}`]); });
            page.on('requestfinished', (r) => { if (wanted(r)) ev.push([at(), `answered ${named(r)}`]); });
            const watch = () => page.evaluate(() => { let last = null; window.k2t = setInterval(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const m = h && [...h.querySelectorAll('*')].find((e) => e.children.length === 0 && /Refreshing data/.test(e.textContent)); const sp = h && h.querySelector('.pkpSpinner'); const e = m || sp; const v = !!(e && getComputedStyle(e).visibility === 'visible' && e.getClientRects().length); const rows = [...document.querySelectorAll('[data-cy="galley-manager"] tbody tr')].map((r) => r.innerText.trim().replace(/\s+/g, ' ')).join(' / '); const cover = !!document.querySelector('.pkpSpinner--fullscreen, [class*="fullScreenSpinner"], [class*="z-\\[1000\\]"]'); const st = `spinner ${v ? 'SHOWN' : 'hidden'}${v ? ` "${(m || sp).textContent.trim()}"` : ''}${cover ? ' +cover' : ''}${rows ? ` rows: ${rows}` : ''}`; if (st !== last) { last = st; window.k2spin(st); } }, 20); });
            const hold = async (subMs, pubMs) => { await page.route(PUB, async (r) => { const a = await r.fetch(); await new Promise((f) => setTimeout(f, pubMs)); await r.fulfill({response: a}); }); await page.route(SUB, async (r) => { const a = await r.fetch(); await new Promise((f) => setTimeout(f, subMs)); await r.fulfill({response: a}); }); };
            const unhold = () => page.unroute(PUB).then(() => page.unroute(SUB));
            const cancelWizard = async () => { const c = page.getByRole('dialog').last().getByRole('link', {name: 'Cancel', exact: true}); await c.waitFor({timeout: 25000}); await idle(page); await page.waitForTimeout(500); ev.push([at(), 'press Cancel']); await c.click(); };
            const menuOf = async (label) => { const row = page.locator('[data-cy="galley-manager"] tbody tr').filter({hasText: label}); await row.locator('button[aria-label="More Actions"]').click(); await page.waitForTimeout(300); const items = await page.getByRole('menuitem').allInnerTexts(); return items; };
            const closeMenu = async () => { await page.locator('[role="menu"]').first().press('Escape').catch(() => {}); await page.waitForTimeout(300); };
            // (1) an upload window opened and cancelled, both answers held (and once with nothing held); (2) the slower answer first
            // `files-*`: the same from the Submission stage's "Submission Files" (OJS, OMP), where the reload also asks for the page's lists
            const cases = [['sub1500-pub3000', 1500, 3000], ['sub3000-pub1500', 3000, 1500], ['nohold', 0, 0]];
            for (const [name, a, b, onFiles] of [...(isOMP ? [] : cases), ...(isOPS ? [] : cases.map(([n, x, y]) => [`files-${n}`, x, y, true]))]) {
                await page.goto(onFiles ? wf('S') : wf('P', 'publication_galleys')); await settle();
                if (!onFiles && !(await page.locator('[data-cy="galley-manager"]').count())) await press('Galleys', 2, 0, 'sp-galleys');
                ev = []; t0 = Date.now(); recording = true; if (a) await hold(a, b); await watch();
                if (onFiles) await panel().locator('[data-cy="workflow-primary-items"]').getByRole('button', {name: 'Upload', exact: true}).first().click({timeout: 10000});
                else { await menuOf('PDF'); await page.getByRole('menuitem', {name: 'Change File', exact: true}).click(); }
                await cancelWizard(); await page.waitForTimeout(Math.max(a, b) + 1800);
                recording = false; out[name] = ev; await page.evaluate(() => clearInterval(window.k2t)); if (a) await unhold(); await snap(`sp-${name}`);
            }
            fact('spin', out);
            if (isOMP) return;
            // the register's example: a remote galley made local
            const g = {};
            await page.goto(wf('P')); await settle(); await press('Galleys', 2, 0, 'sp-g0');
            g.menuBefore = await menuOf('REM');
            if (g.menuBefore.some((x) => /Change File/.test(x))) {   // an earlier run made it local: made remote again first
                await page.getByRole('menuitem', {name: 'Edit', exact: true}).click();
                const r = page.locator('form#articleGalleyForm, form#preprintGalleyForm'); await r.locator('[name="remotelyHostedContent"]').waitFor({timeout: 25000}); await idle(page); await page.waitForTimeout(600);
                await r.locator('[name="remotelyHostedContent"]').check(); await r.locator('[name="urlRemote"]').fill('https://example.org/k2.pdf');
                await r.getByRole('button', {name: 'Save', exact: true}).click(); await page.waitForTimeout(2500); await idle(page);
                await page.goto(wf('P')); await settle(); await press('Galleys', 2, 0, 'sp-g0'); g.menuBefore = await menuOf('REM');
            } await page.getByRole('menuitem', {name: 'Edit', exact: true}).click();
            const f = page.locator('form#articleGalleyForm, form#preprintGalleyForm'); await f.locator('[name="remotelyHostedContent"]').waitFor({timeout: 25000}); await idle(page); await page.waitForTimeout(600);
            await shot(page, 'k2-sp-galley-form').catch(() => {}); g.boxBefore = await f.locator('[name="remotelyHostedContent"]').isChecked();
            await f.locator('[name="remotelyHostedContent"]').uncheck(); ev = []; t0 = Date.now(); recording = true; await watch();
            await f.getByRole('button', {name: 'Save', exact: true}).click(); await page.waitForTimeout(2500); await idle(page); g.window = flat((await screen(page)).text.dialog, 200);
            await hold(300, 6000); await cancelWizard(); await page.waitForTimeout(2200);
            const spinning = async () => (await page.locator('[data-cy="sidemodal-header"]').first().evaluate((h) => { const m = [...h.querySelectorAll('*')].find((e) => e.children.length === 0 && /Refreshing data/.test(e.textContent)); return !!m && getComputedStyle(m).visibility === 'visible'; }).catch(() => null));
            g.spinnerWhileStale = await spinning(); g.menuWhileStale = await menuOf('REM').catch((e) => String(e.message).slice(0, 120)); await shot(page, 'k2-sp-galley-stale', {viewport: true}).catch(() => {}); await closeMenu();
            await page.waitForTimeout(6000); g.menuAfter = await menuOf('REM').catch((e) => String(e.message).slice(0, 120)); await shot(page, 'k2-sp-galley-after', {viewport: true}).catch(() => {}); await closeMenu(); await unhold(); recording = false; g.events = ev;
            fact('spin:galley', g);
        });

        if (on('version')) await sect('version', async () => {
            await as('mgr'); const out = {};
            const titleOf = async () => { const i = await wfInfo(page); return {lines: (i.lines || []).map((l) => l.t), left: i.left, right: i.right, buttons: i.buttons, bubble: i.bubble, others: i.others}; };
            await page.goto(wf('DV')); await settle(); out.published = await titleOf();
            const right = (n) => panel().locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: n, exact: true});
            if (await right('Create New Version').count()) { await right('Create New Version').click(); await page.waitForTimeout(700); const d = page.getByRole('dialog', {name: 'Create New Version', exact: true}); out.dialog = flat(await d.innerText().catch(() => null)); await d.getByRole('button', {name: 'Yes', exact: true}).click(); await page.waitForTimeout(2500); await settle(); await snap('ve-created'); await page.reload(); await settle(); } out.created = await titleOf();
            const id = await page.evaluate(() => (window.tinymce ? window.tinymce.get().map((e) => e.id).find((x) => /title-control-en/i.test(x)) : null)); out.editor = id;
            if (id) {
                await waitForEditorReady(page, id); const body = page.frameLocator(`[id="${id}_ifr"]`).locator('body');
                for (let n = 0; n < 4; n++) { await body.click(); await page.waitForTimeout(300); await body.press('ControlOrMeta+A'); await body.pressSequentially(`Second title k2 ${t}`); await page.waitForTimeout(400); if (/^Second title/.test(await body.innerText())) break; }
                out.typed = flat(await body.innerText());
                const save = panel().locator('[data-cy="workflow-primary-items"]').getByRole('button', {name: 'Save', exact: true}); await save.click(); await page.waitForTimeout(2500); await idle(page); await snap('ve-retitled'); out.retitled = await titleOf();
            }
            const pick = async (n) => { await panel().locator('[data-cy="workflow-controls-left"]').getByRole('button', {name: 'All Versions', exact: true}).click(); await page.waitForTimeout(400); const items = await page.getByRole('menuitem').allInnerTexts(); await page.getByRole('menuitem', {name: new RegExp(`^Version ${n}:`)}).click(); await page.waitForTimeout(1200); await idle(page); return items; };
            out.items = await pick(1); await snap('ve-v1'); out.v1 = await titleOf();
            await press('Production', 2, 0, 've-v1-production'); out.v1stage = await titleOf();
            await press('Title & Abstract', 2, 0, 've-v1-ta'); await pick(2); out.v2 = await titleOf(); await page.reload(); await settle(); out.reload = await titleOf();
            // the only published version unpublished: "View" gives way to "Preview"
            await page.goto(wf('D')); await settle(); if (!(await right(isOPS ? 'Unpost' : 'Unpublish').count())) await press('Title & Abstract', 2, 0, 've-D-ta');
            if (!(await right(isOPS ? 'Unpost' : 'Unpublish').count())) { out.Dalready = await titleOf(); fact('version', out); return; }
            out.Dbefore = await titleOf(); await right(isOPS ? 'Unpost' : 'Unpublish').click(); await page.waitForTimeout(800);
            const ud = page.getByRole('dialog').last(); out.unpublishDialog = flat(await ud.innerText().catch(() => null), 300); await ud.getByRole('button', {name: /^(Unpublish|Unpost|Yes|OK)$/}).last().click().catch(() => {}); await page.waitForTimeout(2500); await idle(page); await snap('ve-D-unpublished'); out.Dafter = await titleOf();
            const re = await open(wf('D'), 've-D-reopened'); out.Dreopened = {key: re.key, bubble: re.bubble, buttons: re.buttons, status: re.status, actions: re.actions};
            fact('version', out);
        });
    } finally {
        record('k2-facts', {...facts, [`errs:${PHASES.join('+')}`]: errs, [`bad:${PHASES.join('+')}`]: bad, [`browserDialogs:${PHASES.join('+')}`]: browserDialogs}, {merge: true});
        await close();
    }
});
