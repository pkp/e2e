// U24 on stable-3_5_0, claim check chunk K3: the side menu's "Publication" ("Preprint") group, where the panel lands, and
// the panel's address (spec lines/stable-3_5_0/docs/specs/U24-workflow-screen-and-stage-access.md, Actors rows "See the
// "Publication" group" and "See the production-only pages"; Rules 9-12; Settings "Workflow > Submission > Metadata" and
// "The app's stage roster"; register A4, OMP1, OPS1).
// It drives what the kept sweep beside it (../SW19/sw19.js: the menus and landings of the Journal Manager, Editor, Section
// Editor, Guest Editor, Copyeditor, Layout Editor, Funding Coordinator, Author) does not settle.
//
// Scratch contexts per app and run: `main` (tag u24sk3<run>…); `lim` (OJS/OMP: Section Editor without Production,
// Copyeditor with Production); `set` (the metadata options changed on screen); `urn` (OJS/OMP: the URN plugin switched on
// screen). On OPS every section carries `wordCount: 0`: without a stored word limit "Title & Abstract" answers 500.
// Phases (PHASES=…, default all, in this order; `seed` writes outFile('k3-seed.json'), which the others read, so a phase
// run alone needs a seed of the same PROBE_RUN):
//   seed      contexts, users, submissions
//   pages     every page of the group (and "Marketing") pressed: heading and address, per role
//   lands     where the panel opens, per role and state; a panel that opens empty is pressed on, reloaded and closed
//   reviewer  A4: a manager and an Editor who are invited / accepted / declined / done reviewers of the submission
//   deep      Rule 12: typed, copied, reloaded and unknown entries; "Close"; the browser's Back
//   version   a second version: the menu, the landing, "All Versions", the address, the reload; manager, Section Editor, Author
//   leave     a page left with a change unsaved, for another entry, by "Close" and by a reload
//   discuss   (OPS) the Author's "Discussions" page, queued and posted
//   ebm       (OPS) the Editorial Board Member once its role's "Production" box is ticked, assigned to a queued and a posted
//             preprint (seeds its own context)
//   settings  the metadata options on screen: default, References not requested, References off with all others on
//   urn       the URN plugin enabled, "Articles" / "Monographs" ticked, disabled again; (OPS) the plugin list
//
// Run (each app twice, on the scenario fleet):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U24-stable-3_5_0 PROBE_AGENT=ccK3 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U24-stable-3_5_0/K3/k3.js      (then PROBE_RUN=s2)
// Facts: k3-facts-<run>-<app>.json; each screen k3-<label>-<run>-<app>.json / .png; phases that died: k3-summary.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'pages', 'lands', 'reviewer', 'deep', 'version', 'leave', 'discuss', 'ebm', 'settings', 'urn'];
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
    const menu = [...root.querySelectorAll('nav a')].map((a) => ({t: (a.textContent || '').trim().replace(/\s+/g, ' '), level: level(a), visible: vis(a), striped: /!border-s-8/.test(a.className), selected: /bg-selection-dark/.test(a.className)}));
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => txt(b) || b.getAttribute('aria-label')).filter(Boolean) : null);
    const prim = root.querySelector('[data-cy="workflow-primary-items"]'); const sec = root.querySelector('[data-cy="workflow-secondary-items"]');
    const cl = root.querySelector('[data-cy="workflow-controls-left"]'); const cr = root.querySelector('[data-cy="workflow-controls-right"]');
    const h2 = root.querySelector('.pkp-modal-scroll-container h2'); const scroll = root.querySelector('.pkp-modal-scroll-container');
    return {panel: true, headerText: txt(header), buttons: btns(header), heading: txt(h2), headingSource: h2 ? h2.textContent.trim().replace(/\s+/g, ' ') : null,
        noAccess: /You don't currently have access to that stage of the workflow\./.test(root.innerText),
        primary: prim ? txt(prim).slice(0, 700) : null, primaryH3: prim ? [...prim.querySelectorAll('h3')].filter(vis).map(txt) : [], primaryButtons: btns(prim), actions: btns(root.querySelector('[data-cy="workflow-action-items"]')),
        secondary: sec ? txt(sec).slice(0, 200) : null, left: txt(cl), right: btns(cr), scrollText: scroll ? txt(scroll).slice(0, 500) : null, menu, others};
}).catch((e) => ({error: String(e.message)}));
const shape = (i) => (i.menu || []).map((m) => `${'  '.repeat(m.level - 1)}${m.t}${m.visible ? '' : ' (hidden)'}${m.striped ? ' [stripe]' : ''}${m.selected ? ' [sel]' : ''}`);

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const seedFile = outFile('k3-seed.json');
    const facts = {}; const phases = {};
    const fact = (k, v) => { facts[k] = v; console.log(`[k3 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 260)); };
    async function sect(name, fn) {
        const t0 = Date.now();
        try { await fn(); phases[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { phases[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 4).join(' | ')}; console.log(`[${name} FAILED]`, phases[name].error); }
        record('k3-facts', facts, {merge: true}); record('k3-summary', phases, {merge: true});
    }

    if (on('seed')) await sect('seed', async () => {
        const t = tag(`u24sk3${RUN}`); const u = (k) => `${t}${k}`;
        const roles = isOPS ? {mgr: ['manager'], se: ['sectionEditor'], au: ['author'], ma: ['manager', 'author']}
            : {mgr: ['manager'], ed: ['editor'], pe: ['productionEditor'], se: ['sectionEditor'], ce: ['copyeditor'], le: ['layoutEditor'], pr: ['proofreader'], fc: ['funding'], au: ['author'],
                ma: ['manager', 'author'], ea: ['editor', 'author'], ml: ['manager', 'layoutEditor'], mc: ['manager', 'copyeditor'], mr: ['manager', 'externalReviewer'], er: ['editor', 'externalReviewer'], rv: ['externalReviewer']};
        const sections = isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {};
        const issues = isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2028}]} : {};
        const mkCtx = (c, users, extra) => app.api.createContext({tag: c, context: {contactName: `Contact ${c}`, contactEmail: `${c}c@mail.test`}, ...sections, ...issues, ...(extra || {}), users: Object.entries(users).map(([k, r]) => ({username: `${c}${k}`, roles: r}))});
        await mkCtx(t, roles);
        const subs = {}; const side = {};
        const mk = async (k, spec, ctx = t, sub = 'au') => {
            try { const r = await app.api.createSubmission({tag: `${ctx}${k}`, context: ctx, submitter: `${ctx}${sub}`, title: `${k} k3 ${ctx}`, ...spec}); subs[k] = {id: r.submissionId, pub: r.publicationId, rounds: (r.reviewRounds || []).map((x) => x.id)}; } catch (e) { subs[k] = {error: String(e.message).slice(0, 500)}; }
            console.log(app.name, 'seed', k, JSON.stringify(subs[k]));
        };
        const role = {se: 'sectionEditor', ce: 'copyeditor', le: 'layoutEditor', pr: 'proofreader', fc: 'funding', ml: 'layoutEditor', mc: 'copyeditor', pe: 'productionEditor'};
        const part = (keys, c = t) => ({participants: keys.map((k) => ({username: `${c}${k}`, role: role[k]}))});
        const now = isOJS ? {published: true, issue: {volume: 1, number: 1, year: 2025}} : {published: true};
        const later = isOJS ? {published: true, issue: {volume: 2, number: 1, year: 2028}} : {published: true, datePublished: '2028-05-05'};
        if (isOPS) {
            await mk('P', part(['se'])); await mk('X', {decisions: ['decline'], ...part(['se'])}); await mk('D', {...now, ...part(['se'])}); await mk('SF', {...later, ...part(['se'])}); await mk('V', {...now, ...part(['se'])});
            await mk('MP', {}, t, 'ma'); await mk('MX', {decisions: ['decline']}, t, 'ma'); await mk('MD', now, t, 'ma'); await mk('MF', later, t, 'ma');
        } else {
            const ext = 'sendExternalReview'; const toC = ['skipExternalReview']; const toP = ['skipExternalReview', 'sendToProduction']; const revP = [ext, 'accept', 'sendToProduction'];
            const rv = (status, ...who) => ({reviewRounds: [{reviewers: (who.length ? who : ['mr', 'er']).map((k) => ({username: u(k), status}))}]});
            const all = ['se', 'ce', 'le', 'pr', 'fc', 'ml', 'mc', 'pe'];
            await mk('S', part(all)); await mk('R', {decisions: [ext], ...rv('accepted'), ...part(all)});
            await mk('RI', {decisions: [ext], ...rv('invited')}); await mk('RD', {decisions: [ext], ...rv('declined')}); await mk('RC', {decisions: [ext], ...rv('completed')});
            await mk('R2X', {decisions: [ext, 'newExternalReviewRound', 'decline'], ...part(['se', 'ce'])});
            if (isOMP) await mk('RIX', {decisions: ['sendInternalReview', 'declineInternal'], ...part(['se', 'ce'])});
            await mk('C', {decisions: toC, ...part(all)}); await mk('P', {decisions: toP, ...part(all)});
            await mk('D', {decisions: revP, ...rv('accepted'), ...now, ...part(all)}); await mk('SF', {decisions: revP, ...rv('accepted'), ...later, ...part(all)});
            await mk('PC', {decisions: toC, ...now, ...part(all)}); await mk('SC', {decisions: toC, ...later, ...part(all)}); await mk('V', {decisions: toP, ...now, ...part(['se'])});
            await mk('MS', {}, t, 'ma'); await mk('MD', {decisions: toP, ...now}, t, 'ma'); await mk('MF', {decisions: toP, ...later}, t, 'ma'); await mk('MC', {decisions: toC, ...now}, t, 'ma');
            await mk('ED', {decisions: toP, ...now}, t, 'ea'); await mk('ER', {decisions: [ext]}, t, 'ea');
            const l = side.lim = tag(`u24sk3${RUN}l`);
            await mkCtx(l, {se: ['sectionEditor'], ce: ['copyeditor'], au: ['author']}, {roles: {sectionEditor: {stages: {production: false}}, copyeditor: {stages: {production: true}}}});
            await mk('LC', {decisions: toC, ...part(['se', 'ce'], l)}, l); await mk('LP', {decisions: toP, ...part(['se', 'ce'], l)}, l); await mk('LD', {decisions: toP, ...now, ...part(['se', 'ce'], l)}, l);
            const n = side.urn = tag(`u24sk3${RUN}n`);
            await mkCtx(n, {mgr: ['manager'], ce: ['copyeditor'], au: ['author']}); await mk('UC', {decisions: toC, ...part(['ce'], n)}, n);
        }
        const s = side.set = tag(`u24sk3${RUN}s`);
        await mkCtx(s, {mgr: ['manager'], au: ['author']}); await mk('T', {}, s);
        fs.writeFileSync(seedFile, JSON.stringify({context: t, subs, side}, null, 2));
        note(`K3 [${app.name}] ${RUN}: scratch context ${t}, side ${JSON.stringify(side)}; subs ${Object.entries(subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
        fact('seed', {context: t, subs, side});
    });
    if (PHASES.length === 1 && on('seed')) return;
    const {context: t, subs: S, side} = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    const url = (p, ctx = t) => app.url(`/index.php/${ctx}/en${p}`);
    const wf = (k, key, ctx) => url(`/dashboard/editorial?workflowSubmissionId=${S[k].id}${key ? `&workflowMenuKey=${key}` : ''}`, ctx);
    const my = (k, key, ctx) => url(`/dashboard/mySubmissions?workflowSubmissionId=${S[k].id}${key ? `&workflowMenuKey=${key}` : ''}`, ctx);
    const {page, close} = await launch(app);
    const errs = []; const bad = []; const browserDialogs = [];
    const watch = (p) => {
        p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 220)); });
        p.on('pageerror', (e) => errs.push(`pageerror ${String(e.message).slice(0, 220)}`));
        p.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 180)}`); });
    };
    watch(page);
    page.on('dialog', async (d) => { browserDialogs.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    const panel = (p = page) => p.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const params = (p = page) => { const q = new URL(p.url()).searchParams; return {id: q.get('workflowSubmissionId'), key: q.get('workflowMenuKey')}; };
    async function settle(p = page) {
        await p.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 30000}).catch(() => {});
        await p.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 20000}).catch(() => {});
        await idle(p); await p.waitForTimeout(500); await idle(p);
    }
    async function snap(label, p = page) {
        const s = await screen(p).catch((e) => ({error: String(e.message).slice(0, 200)})); const info = await wfInfo(p);
        record(`k3-${label}`, {...s, info}); await shot(p, `k3-${label}`).catch(() => {});
        return {s, info};
    }
    const read = (i, s, e0, b0, p = page) => ({...params(p), heading: i.headingSource, noAccess: i.noAccess, buttons: i.buttons, primary: flat(i.primary, 220), h3: i.primaryH3, left: i.left, right: i.right, actions: i.actions, secondary: i.secondary, scrollText: flat(i.scrollText, 200),
        others: i.others && i.others.length ? i.others : undefined, notices: s && s.notices && s.notices.length ? s.notices : undefined, errors: errs.slice(e0), bad: bad.slice(b0)});
    async function open(u_, label, p = page) { const e0 = errs.length; const b0 = bad.length; await p.goto(u_); await settle(p); const {info, s} = await snap(label, p); return {...read(info, s, e0, b0, p), url: rel(p.url()), menu: shape(info)}; }
    async function reopen(label) { const e0 = errs.length; const b0 = bad.length; await page.reload(); await settle(); const {info, s} = await snap(label); return {...read(info, s, e0, b0), url: rel(page.url()), menu: shape(info)}; }
    /** One side-menu entry pressed (its label, menu level, nth of that label), a folded round's parent unfolded first. */
    async function press(label, level, nth, snapLabel) {
        const find = async () => { const m = (await wfInfo(page)).menu || []; let n = -1; const idx = m.findIndex((x) => x.t === label && x.level === level && ++n === (nth || 0)); return {m, idx}; };
        let {m, idx} = await find();
        if (idx < 0) return {label, missing: true};
        if (!m[idx].visible) { let up = idx; while (up > 0 && m[up].level >= level) up--; await panel().locator('nav a').nth(up).click({timeout: 10000}); await page.waitForTimeout(400); ({m, idx} = await find()); }
        const e0 = errs.length; const b0 = bad.length;
        await panel().locator('nav a').nth(idx).click({timeout: 10000}).catch((x) => console.log('click failed', label, String(x.message).slice(0, 80)));
        await idle(page); await page.waitForTimeout(700); await idle(page);
        const {info, s} = await snap(snapLabel);
        return {label, ...read(info, s, e0, b0), url: rel(page.url()), menu: shape(info)};
    }
    const as = async (who, ctx) => { await signIn(page, `${ctx || t}${who}`, {contextPath: ctx || t}); await idle(page); };
    const G = isOPS ? 'Preprint' : 'Publication';
    /** The entries under one group heading, in order. */
    const under = (menu, group) => { const out = []; let g = null; for (const m of menu || []) { if (!/^ /.test(m)) { g = m.replace(/ [[(].*$/, ''); continue; } if (g === group) out.push(m.trim().replace(/ [[(].*$/, '')); } return menu && menu.some((m) => m.replace(/ [[(].*$/, '') === group) ? out : null; };
    const groupsOf = (menu) => (menu || []).filter((m) => !/^ /.test(m));
    async function pressClose() { const b = panel().getByRole('button', {name: 'Close', exact: true}).first(); await loc(page, 'workflow panel: "Close"', b); await b.click({timeout: 8000}).catch((e) => console.log('close failed', String(e.message).slice(0, 80))); await idle(page); await page.waitForTimeout(1200); await idle(page); const i = await wfInfo(page); return {panel: i.panel, others: i.others, url: rel(page.url()), ...params()}; }
    /** The "Error" dialog over the panel answered "OK", when there is one. */
    async function okError() { const d = page.getByRole('dialog').filter({hasText: /^\s*Error/}).last(); if (!(await d.count())) return false; await d.getByRole('button', {name: 'OK', exact: true}).click({timeout: 5000}).catch(() => {}); await page.waitForTimeout(700); return true; }
    const stage1 = isOPS ? 'Production' : 'Submission';

    try {
        if (on('pages')) await sect('pages', async () => {
            const plan = isOPS ? [['mgr', 'P'], ['se', 'P'], ['au', 'P'], ['au', 'D']]
                : [['mgr', 'C'], ['ed', 'R'], ['pe', 'RI'], ['se', 'P'], ['le', 'P'], ['ce', 'C'], ['fc', 'R'], ['au', 'C']];
            for (const [who, k] of plan) {
                await as(who);
                const o = await open(who === 'au' ? my(k) : wf(k), `pg-${who}-${k}`); const out = {landing: o, groups: groupsOf(o.menu), pages: under(o.menu, G), marketing: under(o.menu, 'Marketing'), read: []};
                for (const g of ['Marketing', G]) for (const pg of under(o.menu, g) || []) {
                    const r = await press(pg, 2, 0, `pg-${who}-${k}-${pg.replace(/\W+/g, '')}`);
                    out.read.push({page: pg, heading: r.heading, key: r.key, id: r.id, primary: flat(r.primary, 90), others: r.others, errors: r.errors, bad: r.bad, sel: (r.menu || []).filter((m) => /\[sel\]/.test(m)), left: r.left, right: r.right});
                }
                fact(`pages:${who}:${k}`, out);
            }
        });

        if (on('lands')) await sect('lands', async () => {
            const plan = isOPS ? {mgr: ['SF', 'X', 'D'], se: ['SF'], ma: ['MP', 'MX', 'MD', 'MF', 'my:MP', 'my:MD', 'D'], au: ['my:P', 'my:X', 'my:D', 'my:SF']}
                : {mgr: ['SF', 'SC', 'PC', 'R2X', ...(isOMP ? ['RIX'] : []), 'C', 'D'], ed: ['D', 'SF'], pe: ['R', 'P', 'D', 'RI'], se: ['R2X', 'SF', 'D', 'PC'], ce: ['S', 'R', 'R2X', 'C', 'P', 'D', 'SF', 'PC', 'SC'], fc: ['S', 'R', 'C', 'P', 'D', 'SF', 'PC'], le: ['R', 'C', 'P', 'D', 'SF', 'PC'], pr: ['R', 'D', 'SF'],
                    ml: ['R', 'P', 'D', 'RI'], mc: ['R', 'C', 'D', 'P'], ma: ['MS', 'MD', 'MF', 'MC', 'D', 'my:MS', 'my:MD'], ea: ['ED', 'ER', 'my:ED', 'D'], au: ['my:SF', 'my:R2X', ...(isOMP ? ['my:RIX'] : []), 'my:PC', 'my:SC', 'my:P']};
            for (const who of Object.keys(plan)) {
                await as(who);
                for (const x of plan[who]) {
                    const mine = x.startsWith('my:'); const k = x.replace('my:', '');
                    if (!S[k] || !S[k].id) { fact(`lands:${who}:${x}`, {notSeeded: S[k]}); continue; }
                    const L = `la-${who}-${mine ? 'my-' : ''}${k}`;
                    const o = await open(mine ? my(k) : wf(k), L); const out = {...o, groups: groupsOf(o.menu), pages: under(o.menu, G), marketing: under(o.menu, 'Marketing')};
                    if (!(o.menu || []).some((m) => /\[sel\]/.test(m))) { // an empty panel: pressed on, reloaded, its page typed, closed
                        const live = await panel().locator('nav a').allInnerTexts(); out.emptyMenu = live.length;
                        out.reload = await reopen(`${L}-reload`); out.stage = await press('Production', 2, 0, `${L}-production`); out.okPressed = await okError(); if (!isOPS) { out.stage1 = await press(stage1, 2, 0, `${L}-stage1`); await okError(); }
                        out.typedPage = await open(wf(k, 'publication_titleAbstract'), `${L}-typedpage`); out.typedNonsense = await open(wf(k, 'nonsense'), `${L}-typednonsense`); out.closed = await pressClose();
                    }
                    fact(`lands:${who}:${x}`, out);
                }
            }
            if (side.lim) for (const who of ['se', 'ce']) { await as(who, side.lim); for (const k of ['LC', 'LP', 'LD']) { const o = await open(wf(k, null, side.lim), `la-lim-${who}-${k}`); fact(`lands:lim:${who}:${k}`, {...o, pages: under(o.menu, G)}); } }
        });

        if (on('reviewer') && !isOPS) await sect('reviewer', async () => {
            for (const who of ['mr', 'er']) {
                await as(who);
                await page.goto(url('/dashboard/editorial')); await idle(page); await page.waitForTimeout(1500); await idle(page); const {s} = await snap(`rv-${who}-list`);
                const rows = async () => (await page.locator('main tbody tr').allInnerTexts().catch(() => [])).map((x) => flat(x, 120));
                const out = {list: {url: rel(page.url()), main: flat(s.text && s.text.main, 300), rows: await rows()}};
                for (const v of ['active', 'scheduled', 'published']) { // the rows of the submissions they review
                    await page.goto(url(`/dashboard/editorial?currentViewId=${v}`)); await idle(page); await page.waitForTimeout(1500); await idle(page); await snap(`rv-${who}-${v}`);
                    out[v] = (await page.locator('main tbody tr').allInnerTexts()).filter((r) => /(^|[^A-Z])(R|RI|RD|RC|D|SF|P) k3 /.test(r)).map((r) => flat(r, 420));
                }
                for (const k of ['R', 'RI', 'RD', 'RC', 'D', 'SF']) {
                    const o = await open(wf(k), `rv-${who}-${k}`); const x = {...o, groups: groupsOf(o.menu), pages: under(o.menu, G)};
                    if (!(o.menu || []).some((m) => /\[sel\]/.test(m)) || k === 'RI' || k === 'RC') { x.stages = []; for (const st of ['Submission', ...(isOMP ? ['Internal Review', 'External Review'] : ['Review']), 'Copyediting', 'Production']) { const r = await press(st, 2, 0, `rv-${who}-${k}-${st.replace(/\W/g, '')}`); x.stages.push([st, r.key, r.heading, r.noAccess, flat(r.scrollText, 120), r.errors]); } }
                    out[k] = x;
                }
                fact(`reviewer:${who}`, out);
            }
        });

        if (on('deep')) await sect('deep', async () => {
            const k = isOPS ? 'P' : 'R'; const out = {};
            const round = isOPS ? null : `workflow_3_${S.R.rounds[0]}`; const p2of = async (u_, label) => { const p2 = await page.context().newPage(); watch(p2); const r = await open(u_, label, p2); await p2.close(); return r; };
            await as('mgr');
            await page.goto(url('/dashboard/editorial?currentViewId=active')); await idle(page); await page.waitForTimeout(1500); await idle(page);
            const vb = page.locator('main tbody tr').filter({hasText: new RegExp(`(^|[^A-Z])${k} k3 `)}).first().getByRole('button', {name: /^View/}).first(); await loc(page, 'dashboard row: "View"', vb);
            const h0 = await page.evaluate(() => history.length); await vb.click({timeout: 10000}); await settle(); out.opened = {url: rel(page.url()), hist: [h0, await page.evaluate(() => history.length)]};
            out.entries = {};
            for (const [lab, lev] of [...(isOPS ? [['Production', 2]] : [['Production', 2], ['Copyediting', 2], ['Review Round 1', 3]]), ...(isOMP ? [['Audience', 2]] : []), ['Contributors', 2], ['Permissions & Disclosure', 2]]) {
                const r = await press(lab, lev, 0, `dp-press-${lab.replace(/\W+/g, '')}`); const u0 = page.url();
                const n = await p2of(u0, `dp-tab-${lab.replace(/\W+/g, '')}`); const rl = await reopen(`dp-reload-${lab.replace(/\W+/g, '')}`);
                out.entries[lab] = {url: r.url, heading: r.heading, tab: {heading: n.heading, url: n.url}, reload: {heading: rl.heading, url: rl.url}};
            }
            const editorKey = params().key; out.editorKey = editorKey;
            await press('Contributors', 2, 0, 'dp-back0'); await press('Metadata', 2, 0, 'dp-back1'); out.histAfterPresses = await page.evaluate(() => history.length);
            await page.goBack().catch(() => {}); await idle(page); await page.waitForTimeout(1500); await idle(page); { const {info} = await snap('dp-back'); out.back = {url: rel(page.url()), panel: info.panel, heading: info.headingSource}; }
            await page.goto(wf(k, 'publication_metadata')); await settle(); out.closed = await pressClose(); await snap('dp-closed');
            const type = async (view, key, label) => { const r = await open(view === 'my' ? my(k, key) : wf(k, key), label); return {typed: key, key: r.key, heading: r.heading, noAccess: r.noAccess, url: r.url, scrollText: r.scrollText, others: r.others, errors: r.errors, bad: r.bad}; };
            out.mgr = []; for (const key of ['nonsense', `publication_${S[k].pub}_license`, isOPS ? 'workflow_1' : isOJS ? 'workflow_2' : 'workflow_2_999', isOPS ? 'workflow_4' : `workflow_3_${S.RC.rounds[0]}`, 'workflow', isOMP ? 'publication_jats' : 'publication_chapters', isOPS ? 'publication_discussions' : 'workflow_5']) out.mgr.push(await type('ed', key, `dp-mgr-${key}`));
            await as('au'); out.au = []; for (const key of [editorKey, 'nonsense', 'publication_metadata', isOPS ? 'workflow_5' : 'workflow_5', ...(isOMP ? ['marketing_audience'] : []), ...(round ? [round] : ['publication_discussions'])]) out.au.push(await type('my', key, `dp-au-${key}`));
            if (!isOPS) {
                await as('ce'); out.ce = []; for (const key of ['workflow_3', round, 'workflow_1', 'publication_titleAbstract', 'nonsense', 'workflow_4']) out.ce.push(await type('ed', key, `dp-ce-${key}`)); await page.goto(wf(k, 'workflow_1')); await settle(); { const r = await reopen('dp-ce-reload'); out.ceReload = [r.key, r.heading, r.noAccess]; }
                await as('fc'); out.fc = []; for (const key of ['publication_galleys', 'publication_license', 'publication_metadata', 'workflow_5']) out.fc.push(await type('ed', key, `dp-fc-${key}`));
            }
            fact('deep', out);
        });

        if (on('version')) await sect('version', async () => {
            await as('mgr'); const out = {};
            const right = (n) => panel().locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: n, exact: true});
            const b = await open(wf('V'), 've-before'); out.before = {left: b.left, right: b.right, menu: b.menu, heading: b.heading};
            if (await right('Create New Version').count()) {
                await loc(page, 'publication page: "Create New Version"', right('Create New Version')); await right('Create New Version').click(); await page.waitForTimeout(700); const d = page.getByRole('dialog', {name: 'Create New Version', exact: true}); out.dialog = flat(await d.innerText().catch(() => null)); await d.getByRole('button', {name: 'Yes', exact: true}).click(); await page.waitForTimeout(2500); await settle();
                const {info} = await snap('ve-created'); out.created = {left: info.left, right: info.right, menu: shape(info), heading: info.headingSource, url: rel(page.url())};
            }
            const pick = async (n) => { await panel().locator('[data-cy="workflow-controls-left"]').getByRole('button', {name: 'All Versions', exact: true}).click({timeout: 8000}); await page.waitForTimeout(400); const items = await page.getByRole('menuitem').allInnerTexts(); await page.getByRole('menuitem', {name: new RegExp(`^Version ${n}:`)}).click(); await page.waitForTimeout(1200); await idle(page); return items; };
            for (const who of ['mgr', 'se', 'au']) {
                await as(who); const x = {}; const at = (r) => ({left: r.left, right: r.right, heading: r.heading, url: r.url, key: r.key, menu: r.menu});
                x.landing = at(await open(who === 'au' ? my('V') : wf('V'), `ve-${who}-landing`)); x.items = await pick(1); const u0 = rel(page.url());
                const {info} = await snap(`ve-${who}-v1`); x.v1 = {left: info.left, right: info.right, heading: info.headingSource, url: u0, menu: shape(info)};
                x.v1meta = at(await press('Metadata', 2, 0, `ve-${who}-v1-meta`)); if (!(isOPS && who === 'au')) { await press('Production', 2, 0, `ve-${who}-v1-prod`); } x.v1back = at(await press('Contributors', 2, 0, `ve-${who}-v1-back`));
                x.reload = at(await reopen(`ve-${who}-reload`)); await pick(1); x.closed = await pressClose(); x.reopened = at(await open(who === 'au' ? my('V', 'publication_contributors') : wf('V', 'publication_contributors'), `ve-${who}-reopened`));
                fact(`version:${who}`, x);
            }
            fact('version', out);
        });

        if (on('leave')) await sect('leave', async () => {
            const k = isOPS ? 'P' : 'C'; await as('mgr'); const out = {};
            const box = () => panel().locator('[data-cy="workflow-primary-items"] input[name="prefix-en"], [data-cy="workflow-primary-items"] input[id*="prefix-control-en"]').first();
            const change = async (v) => { await box().waitFor({timeout: 20000}); await box().fill(v); await box().blur(); await page.waitForTimeout(400); return box().inputValue(); };
            await page.goto(wf(k, 'publication_titleAbstract')); await settle(); await loc(page, 'Title & Abstract: "Prefix"', box());
            out.typed = await change('Left'); let d0 = browserDialogs.length; const r = await press('Contributors', 2, 0, 'lv-entry'); out.entry = {heading: r.heading, others: r.others, dialogs: browserDialogs.slice(d0)};
            const b = await press('Title & Abstract', 2, 0, 'lv-return'); await box().waitFor({timeout: 20000}).catch(() => {}); out.onReturn = {value: await box().inputValue().catch(() => null), heading: b.heading};
            await change('Shut'); d0 = browserDialogs.length; out.close = {...(await pressClose()), dialogs: browserDialogs.slice(d0)}; await snap('lv-closed');
            await page.goto(wf(k, 'publication_titleAbstract')); await settle(); await box().waitFor({timeout: 20000}).catch(() => {}); out.reopened = await box().inputValue().catch(() => null);
            await change('Gone'); d0 = browserDialogs.length; await page.reload(); await settle(); await box().waitFor({timeout: 20000}).catch(() => {}); out.reload = {value: await box().inputValue().catch(() => null), dialogs: browserDialogs.slice(d0)};
            fact('leave', out);
        });

        if (on('discuss') && isOPS) await sect('discuss', async () => {
            const out = {}; await as('au');
            for (const k of ['P', 'D', 'X']) {
                await page.goto(my(k)); await settle(); const r = await press('Discussions', 2, 0, `di-${k}`); out[k] = {last: r.menu[r.menu.length - 1], heading: r.heading, key: r.key, h3: r.h3, primary: r.primary, left: r.left, right: r.right, secondary: r.secondary, errors: r.errors, bad: r.bad};
                if (k !== 'P') continue;
                const ad = panel().getByRole('link', {name: 'Add discussion', exact: true}); await loc(page, 'Discussions page: "Add discussion"', ad); out.addShown = await ad.count();
                if (out.addShown) { await ad.first().click(); await idle(page); await page.waitForTimeout(2000); await idle(page); const {s} = await snap('di-add'); out.add = flat(s.text && s.text.dialog, 500); await page.goto(my(k, 'publication_discussions')); await settle(); const {info} = await snap('di-typed'); out.typed = {heading: info.headingSource, url: rel(page.url())}; }
            }
            await as('mgr'); const m = await open(wf('P'), 'di-mgr'); out.mgr = {h3: m.h3, primary: m.primary, heading: m.heading}; fact('discuss', out);
        });

        if (on('ebm') && isOPS) await sect('ebm', async () => {
            const c = tag(`u24sk3${RUN}e`); const part = {participants: [{username: `${c}ebm`, role: 'editorialBoardMember'}]};
            await app.api.createContext({tag: c, context: {contactName: `Contact ${c}`, contactEmail: `${c}c@mail.test`}, sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}], roles: {editorialBoardMember: {stages: {production: true}}}, users: [{username: `${c}ebm`, roles: ['editorialBoardMember']}, {username: `${c}au`, roles: ['author']}]});
            await as('ebm', c); const out = {context: c};
            for (const [k, spec] of [['Q', {}], ['D', {published: true}]]) { const x = await app.api.createSubmission({tag: `${c}${k}`, context: c, submitter: `${c}au`, title: `${k} k3 ${c}`, ...spec, ...part}); S[`E${k}`] = {id: x.submissionId}; const o = await open(wf(`E${k}`, null, c), `eb-${k}`); out[k] = {...o, groups: groupsOf(o.menu), pages: under(o.menu, G)}; }
            await page.goto(url('/dashboard/editorial', c)); await idle(page); await page.waitForTimeout(1500); const {s} = await snap('eb-list'); out.list = flat(s.text && s.text.main, 400); fact('ebm', out);
        });

        if (on('settings')) await sect('settings', async () => {
            const c = side.set; const out = {}; const form = () => page.locator('#metadata');
            const menus = async (label) => { const o = {}; for (const who of ['mgr', 'au']) { await as(who, c); const r = await open(who === 'au' ? my('T', null, c) : wf('T', null, c), `se-${label}-${who}`); o[who] = {groups: groupsOf(r.menu), pages: under(r.menu, G), marketing: under(r.menu, 'Marketing')}; } return o; };
            const openForm = async () => { await as('mgr', c); await page.goto(url('/management/settings/workflow', c)); await idle(page); await page.locator('#submission-button').click(); await page.locator('#metadata-button').click(); await form().locator('fieldset').first().waitFor({timeout: 20000}); await idle(page); };
            const boxes = () => form().evaluate((f) => [...f.querySelectorAll('fieldset.pkpFormField')].map((x) => ({legend: (x.querySelector('legend') || {innerText: ''}).innerText.trim(), boxes: [...x.querySelectorAll('input')].map((i) => ({type: i.type, on: i.checked, label: i.closest('label') ? i.closest('label').innerText.trim().slice(0, 90) : null}))})));
            const save = async () => { await form().getByRole('button', {name: 'Save', exact: true}).click(); await form().locator('[role="status"]').filter({hasText: 'Saved'}).waitFor({timeout: 20000}).catch(() => { out.noSaved = true; }); await idle(page); };
            const refs = () => form().locator('fieldset.pkpFormField').filter({has: page.locator('legend', {hasText: /^\s*References\s*$/})});
            await openForm(); await snap('se-form'); out.form = await boxes(); await loc(page, 'Settings › Workflow › Metadata: "References" box', refs().locator('input[type=checkbox]').first()); out.default = await menus('default');
            await openForm(); await refs().locator('input[type=radio]').first().check(); await save(); await openForm(); out.notRequestedForm = (await boxes()).filter((x) => /References/.test(x.legend)); out.notRequested = await menus('notrequested');
            await openForm(); await refs().locator('input[type=checkbox]').first().uncheck();
            const others = form().locator('fieldset.pkpFormField').filter({hasNot: page.locator('legend', {hasText: /^\s*References\s*$/})}).locator('input[type=checkbox]');
            for (let n = 0; n < await others.count(); n++) if (!(await others.nth(n).isChecked())) await others.nth(n).check();
            const cat = form().getByRole('radio', {name: /^Yes, add a categories field/}); if (await cat.count()) await cat.check();
            await save(); await openForm(); await snap('se-form-off'); out.offForm = (await boxes()).map((x) => [x.legend, x.boxes.filter((b) => b.on).map((b) => b.label)]); out.off = await menus('off');
            await openForm(); await refs().locator('input[type=checkbox]').first().check(); await save(); out.againMenus = await menus('again');
            fact('settings', out);
        });

        if (on('urn')) await sect('urn', async () => {
            const {UrnPluginSettings} = require('../../../../../../../shared/playwright/pages/IdentifiersPages.js');
            const out = {}; const c = isOPS ? side.set : side.urn; await as('mgr', c); const pl = new UrnPluginSettings(page, c);
            if (isOPS) { await pl.openPluginsGrid('Default Theme'); await snap('ur-plugins'); out.pubIdsHeading = await pl.categoryHeadingRow('pubIds').count(); out.pubIdsRows = await pl.categoryPluginRows('pubIds').allInnerTexts(); out.headings = await page.locator('#pluginGridContainer tr.gridRow[id*="-category-"]').evaluateAll((rs) => rs.filter((r) => /-category-(\w+)-row-\1$/.test(r.id)).map((r) => r.innerText.trim())); fact('urn', out); return; }
            const menus = async (label) => { const o = {}; for (const who of ['mgr', 'ce', 'au']) { await as(who, c); const r = await open(who === 'au' ? my('UC', null, c) : wf('UC', null, c), `ur-${label}-${who}`); o[who] = {pages: under(r.menu, G)}; if (who === 'mgr' && (o[who].pages || []).includes('Identifiers')) { const p = await press('Identifiers', 2, 0, `ur-${label}-page`); o.page = {heading: p.heading, key: p.key, scrollText: p.scrollText, errors: p.errors, bad: p.bad}; } } await as('mgr', c); return o; };
            out.fresh = await menus('fresh'); await pl.openPlugins(); out.freshEnabled = await pl.enabledBox().isChecked(); await pl.setEnabled(true); await snap('ur-enabled'); out.enabledOnly = await menus('enabledonly');
            await pl.openPlugins(); await pl.openSettings(); await snap('ur-window'); await pl.setKind(isOMP ? 'Monographs' : 'Articles', true); await pl.prefixBox().fill('urn:nbn:de:0000-'); await pl.namespaceSelect().selectOption('urn:nbn:de'); await pl.suffixRadio('customId').check(); await pl.resolverBox().fill('https://nbn-resolving.example/'); await pl.saveAccepted();
            out.kind = await menus('kind'); await pl.openPlugins(); await pl.setEnabled(false); out.disabled = await menus('disabled'); fact('urn', out);
        });
    } finally {
        record('k3-facts', {[`errs:${PHASES.join('+')}`]: errs, [`browserDialogs:${PHASES.join('+')}`]: browserDialogs, [`bad:${PHASES.join('+')}`]: bad}, {merge: true});
        await close();
    }
});
