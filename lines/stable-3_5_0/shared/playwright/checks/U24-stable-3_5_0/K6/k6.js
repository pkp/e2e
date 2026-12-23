// U24 on stable-3_5_0, claim check chunk K6: the workflow panel in French, in a narrow window, and the settings that
// change it (spec lines/stable-3_5_0/docs/specs/U24-workflow-screen-and-stage-access.md: Actors row "Payments", Fields,
// Settings but for "References" and the stage roster, Cross-feature interactions; register A11, A18, OMP3; notes v15,
// v20, f-a11).
//
// Scratch contexts per app and run (tag u24sk6<run>…): the main one (`t`), `q` whose roles' stage boxes are changed, `y`
// for payments (OJS from a fresh journal, OMP with payments enabled), `n` and `n2` for the URN plugin (OJS, OMP). The
// section carries `wordCount: 0` (on OPS "Title & Abstract" answers 500 without a stored limit). Phases (PHASES=…,
// default all, in this order; `seed` writes outFile('k6-seed.json'), which the others read, so a phase alone needs a seed
// of the same PROBE_RUN; `states`, `sets`, `pay`, `urn` and `access` change their submissions or context, so a second run
// of one needs a new seed):
//   seed    contexts, users, submissions
//   states  on screen: a second version on DV; OMP, OPS: SD scheduled by a future date
//   french  the interface in French (Canada): every state's frame, every publication page's heading, "All Versions" open,
//           the frame's dialogs opened and cancelled, D unpublished; manager, Section Editor / Moderator, Author
//   zoom    1280x1024, 640x512 (200 %), 427x341 (300 %), 320x256 (400 %), 320x800: a short and a long title, a stage
//           page, manager and Author: boxes, wheel, Tab walk, a menu entry clicked where it shows
//   mid     titles of 50, 90 and 140 characters at 1280x1024, 853x683 (150 %) and 640x512, on its own context
//   pay     OJS: "Payments" in the header at every step of the setup, per role and state, the menu opened, saved as the
//           Copyeditor; in French; OMP: payments enabled; OPS: the Distribution tabs
//   sets    a role's stage box unticked and ticked on Settings > Users & Roles > "Roles", read on two submissions, by a
//           reader who had the panel open, for a Section Editor / Moderator, a Copyeditor and an Author
//   urn     OJS, OMP: the URN plugin set up, a URN given to one publication format (OMP) or the article (OJS), the public
//           page and the "Identifiers" page with the plugin on and off; n2 with "Monographs" / "Articles" never ticked
//   access  the Section Editor / Moderator and the Author removed from the submission's "Participants"
//
// Run (each app twice, on the scenario fleet; PROBE_RUN=s1, then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U24-stable-3_5_0 PROBE_AGENT=ccK6 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U24-stable-3_5_0/K6/k6.js
// Facts: k6-facts-<run>-<app>.json; each screen k6-<label>-<run>-<app>.json / .png; phases that died: k6-summary.
// Uses page objects and helpers of the repo root (PaymentsPages, IdentifiersPages, the issue checks' libs).
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql, rawKeys} = require('../../../probe');

const ROOT = path.resolve(__dirname, '../../../../../../../shared/playwright');
const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'states', 'french', 'zoom', 'mid', 'pay', 'sets', 'urn', 'access'];
const PHASES = process.env.PHASES ? process.env.PHASES.split(',') : ALL;
const on = (p) => PHASES.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 400));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const FUTURE = '2031-05-04';
const LONG = 'A long title that a submission may well carry when its author describes the whole study, its setting, its method, its sample and its main finding in one sentence, as many titles in the health and social sciences do';

/** The workflow panel as data; `codes` holds the raw locale codes per region. */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const raw = (e) => (e ? (e.textContent || '').trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => txt(d).slice(0, 700));
    if (!root) return {panel: false, others, body: txt(document.body).slice(0, 300)};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`);
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => raw(b) || b.getAttribute('aria-label')).filter(Boolean) : null);
    const h2 = root.querySelector('.pkp-modal-scroll-container h2');
    const menu = [...root.querySelectorAll('nav a')].map((a) => ({t: raw(a), level: /!px-(7|9)\b/.test(a.className) ? 2 : /!px-(10|12)\b/.test(a.className) ? 3 : 1, visible: vis(a), striped: /!border-s-8/.test(a.className), selected: /bg-selection-dark/.test(a.className)}));
    const bubble = header.querySelector('span[class*="bg-stage-"]');
    const prim = q('primary-items');
    const regions = {header, menu: root.querySelector('nav'), heading: h2, left: q('controls-left'), right: q('controls-right'), actions: q('action-items'), primary: prim, secondary: q('secondary-items')};
    const codes = {};
    for (const [k, e] of Object.entries(regions)) { const m = e ? (e.textContent || '').match(/##[^#\s]+##/g) : null; if (m) codes[k] = [...new Set(m)]; }
    return {panel: true, header: txt(header), buttons: btns(header), bubble: bubble && bubble.nextElementSibling ? raw(bubble.nextElementSibling) : null, heading: raw(h2), primary: prim ? txt(prim).slice(0, 500) : null, primaryH3: prim ? [...prim.querySelectorAll('h3')].filter(vis).map(raw) : [],
        primaryControls: prim ? prim.querySelectorAll('input:not([type=hidden]), textarea, select, button').length : null, noAccess: /You don't currently have access to that stage of the workflow\./.test(root.innerText),
        actions: btns(regions.actions), left: txt(regions.left), right: btns(regions.right), secondary: regions.secondary ? txt(regions.secondary).slice(0, 300) : null, menu, codes, others};
}).catch((e) => ({error: String(e.message)}));
const shape = (i) => (i.menu || []).filter((m) => m.visible).map((m) => `${'  '.repeat(m.level - 1)}${m.t}${m.striped ? ' [stripe]' : ''}${m.selected ? ' [sel]' : ''}`);

/** Boxes of the panel and its parts, in CSS pixels, and what of it is really on screen. */
const geometry = (page) => page.evaluate(() => {
    const W = innerWidth; const H = innerHeight; const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return {x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right), bottom: Math.round(b.bottom)}; };
    /** Shown: its centre is inside the window and the element drawn there is it (or in it). */
    const seen = (e) => { const b = e.getBoundingClientRect(); if (!b.width || !b.height) return false; const [x, y] = [b.left + b.width / 2, b.top + b.height / 2]; if (x < 0 || y < 0 || x > W || y > H) return false; const top = document.elementFromPoint(x, y); return !!top && (e.contains(top) || top.contains(e) && top.textContent.trim() === e.textContent.trim()); };
    const header = document.querySelector('[data-cy="sidemodal-header"]'); const dlg = header && header.closest('[role=dialog]'); if (!dlg) return {open: false};
    const sc = dlg.querySelector('.pkp-modal-scroll-container'); const list = (sel) => [...dlg.querySelectorAll(sel)].filter((e) => e.getClientRects().length).map((e) => ({t: (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40), ...r(e), seen: seen(e)}));
    return {open: true, window: [W, H], page: [document.documentElement.scrollWidth, document.documentElement.scrollHeight, Math.round(scrollX), Math.round(scrollY)], dialog: r(dlg), dialogScroll: [dlg.scrollWidth, dlg.scrollHeight], header: r(header),
        area: sc ? {...r(sc), clientH: sc.clientHeight, scrollH: sc.scrollHeight, clientW: sc.clientWidth, scrollW: sc.scrollWidth, top: Math.round(sc.scrollTop), left: Math.round(sc.scrollLeft)} : null,
        headerButtons: list('[data-cy="sidemodal-header"] button'), menu: list('nav a'), heading: list('.pkp-modal-scroll-container h2'), actions: list('[data-cy="workflow-action-items"] button'), right: list('[data-cy="workflow-controls-right"] button')};
});
const brief = (g) => (g.open ? {window: g.window, page: g.page, dialog: g.dialog, dialogScroll: g.dialogScroll, header: g.header, area: g.area, seen: Object.fromEntries(['headerButtons', 'menu', 'heading', 'actions', 'right'].map((k) => [k, `${g[k].filter((x) => x.seen).length}/${g[k].length} ${g[k].filter((x) => x.seen).map((x) => x.t).join(' | ')}`])), headerButtons: g.headerButtons.map((b) => `${b.t} ${b.x}-${b.right}${b.seen ? '' : ' OUT'}`)} : g);

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const W = isOPS ? {publish: 'Post', unpublish: 'Unpost'} : {publish: isOJS ? 'Schedule For Publication' : 'Publish', unpublish: 'Unpublish'};
    const seedFile = outFile('k6-seed.json');
    const facts = {}; const phases = {};
    const fact = (k, v) => { facts[k] = v; console.log(`[k6 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 300)); };
    async function sect(name, fn) {
        const t0 = Date.now();
        try { await fn(); phases[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { phases[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 5).join(' | ')}; console.log(`[${name} FAILED]`, phases[name].error); }
        record('k6-facts', facts, {merge: true}); record('k6-summary', phases, {merge: true});
    }
    const toProd = ['skipExternalReview', 'sendToProduction']; const ext = 'sendExternalReview'; const review = {decisions: [ext], reviewRounds: [{reviewers: []}]};
    const iss = isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {};
    const pub = isOPS ? {published: true} : {decisions: toProd, published: true, ...iss};

    if (on('seed')) await sect('seed', async () => {
        const S = {}; const ctx = {};
        const ctxOf = async (key, roles, extra = {}, context = {}) => {
            const c = tag(`u24sk6${RUN}${key}`); ctx[key || 't'] = c;
            await app.api.createContext({tag: c, context: {contactName: `Contact ${c}`, contactEmail: `${c}c@mail.test`, supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], ...context},
                users: Object.entries(roles).map(([k, r]) => ({username: `${c}${k}`, roles: r})),
                ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}),
                ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2027}]} : {}), ...extra});
            return c;
        };
        const mk = async (k, c, spec) => {
            try { const r = await app.api.createSubmission({tag: `${c}${k}`, context: c, submitter: `${c}au`, title: `${k} k6 ${c}`, ...spec}); S[k] = {id: r.submissionId, pub: r.publicationId}; } catch (e) { S[k] = {error: String(e.message).slice(0, 400)}; }
            console.log(app.name, 'seed', k, JSON.stringify(S[k]));
        };
        const R = {se: 'sectionEditor', ge: 'guestEditor', ce: 'copyeditor', le: 'layoutEditor', pr: 'proofreader', fc: 'funding', mk: 'marketing'};
        const part = (c, keys) => ({participants: keys.map((k) => ({username: `${c}${k}`, role: R[k]}))});
        const t = await ctxOf('', {mgr: ['manager'], se: ['sectionEditor'], au: ['author']}); const p = part(t, ['se']);
        if (isOPS) { await mk('P', t, p); await mk('SD', t, p); await mk('X', t, {decisions: ['decline'], ...p}); } else {
            await mk('S', t, p); await mk('R', t, {...review, ...p}); if (isOMP) { await mk('RI', t, {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: []}], ...p}); await mk('EV', t, {workType: 'editedVolume', ...p}); }
            await mk('C', t, {decisions: ['skipExternalReview'], ...p}); await mk('P', t, {decisions: toProd, ...p}); await mk('X', t, {decisions: ['initialDecline'], ...p});
            await mk('SD', t, {decisions: toProd, ...(isOJS ? {published: true, issue: {volume: 2, number: 1, year: 2027}} : {}), ...p});
        }
        await mk('D', t, {...pub, ...p}); await mk('DV', t, {...pub, ...p}); await mk('LT', t, {...pub, title: LONG, ...p}); await mk('A', t, p);
        const q = await ctxOf('q', {mgr: ['manager'], se: ['sectionEditor'], au: ['author'], ...(isOPS ? {} : {ce: ['copyeditor']})}); const pq = part(q, isOPS ? ['se'] : ['se', 'ce']);
        if (isOPS) await mk('Q1', q, pq); else { await mk('Q1', q, {...review, ...pq}); await mk('QS', q, pq); }
        await mk('Q2', q, isOPS ? {...pub, ...pq} : {...review, ...pq});
        if (!isOPS) {
            const y = await ctxOf('y', isOJS ? {mgr: ['manager'], ed: ['editor'], pe: ['productionEditor'], se: ['sectionEditor'], ge: ['guestEditor'], ce: ['copyeditor'], le: ['layoutEditor'], pr: ['proofreader'], fc: ['funding'], mk: ['marketing'], ma: ['manager', 'author'], mr: ['manager', 'externalReviewer'], au: ['author']} : {mgr: ['manager'], ce: ['copyeditor'], au: ['author']},
                isOMP ? {payments: {enabled: true, currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'Pay by cheque.'}} : {});
            const all = part(y, isOJS ? ['se', 'ge', 'ce', 'le', 'pr', 'fc', 'mk'] : ['ce']);
            await mk('YC', y, {decisions: ['skipExternalReview'], ...all});
            if (isOJS) { await mk('YS', y, all); await mk('YR', y, {decisions: [ext], reviewRounds: [{reviewers: [{username: `${y}mr`, status: 'accepted'}]}], ...all}); await mk('YP', y, {decisions: toProd, ...all}); await mk('YD', y, {...pub, ...all}); await mk('YX', y, {decisions: ['initialDecline'], ...all}); await mk('YDR', y, {submitted: false}); await mk('YMA', y, {submitter: `${y}ma`, decisions: ['skipExternalReview']}); }
            for (const [key, a, b] of [['n', 'U1', 'U2'], ['m', 'M1', null]]) {
                const n = await ctxOf(key, {mgr: ['manager'], au: ['author']});
                const files = isOMP ? {publicationFormats: [{name: 'PDF', file: 'article.pdf'}, {name: 'EPUB', file: 'article.pdf'}]} : {galleys: [{label: 'PDF', locale: 'en', file: 'article.pdf'}]};
                await mk(a, n, {...(isOMP ? pub : {decisions: toProd, ...iss}), ...files}); if (b) await mk(b, n, {...pub, ...files});
            }
        }
        fs.writeFileSync(seedFile, JSON.stringify({ctx, S}, null, 2));
        note(`K6 [${app.name}] ${RUN}: scratch contexts ${Object.entries(ctx).map(([k, v]) => `${k}=${v}`).join(' ')}; subs ${Object.entries(S).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
        fact('seed', {ctx, S});
    });
    const {ctx, S} = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    if (PHASES.length === 1 && on('seed')) return;
    const at = (c, p, l = 'en') => app.url(`/index.php/${c}/${l}${p}`);
    const wf = (k, c = ctx.t, l = 'en', key) => at(c, `/dashboard/editorial?workflowSubmissionId=${S[k].id}${key ? `&workflowMenuKey=${key}` : ''}`, l);
    const my = (k, c = ctx.t, l = 'en') => at(c, `/dashboard/mySubmissions?workflowSubmissionId=${S[k].id}`, l);
    const {browser, page, close} = await launch(app);
    page.setDefaultTimeout(25000);
    const errs = []; const bad = []; const browserDialogs = [];
    const watch = (p) => {
        p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 220)); });
        p.on('pageerror', (e) => errs.push(`pageerror ${String(e.message).slice(0, 220)}`));
        p.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 180)}`); });
        p.on('dialog', async (d) => { browserDialogs.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    };
    watch(page);
    const marks = () => ({e: errs.length, b: bad.length, d: browserDialogs.length});
    const since = (m) => ({errors: errs.slice(m.e), bad: bad.slice(m.b), browserDialogs: browserDialogs.slice(m.d)});
    const panel = (p = page) => p.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const region = (n, p = page) => panel(p).locator(`[data-cy="workflow-${n}"]`);
    const headerBtn = (name) => panel().locator('[data-cy="sidemodal-header"]').getByRole('button', {name});
    const top = () => page.getByRole('dialog').last();
    const wait = async (ms = 700, p = page) => { await idle(p); await p.waitForTimeout(ms); await idle(p); };
    async function settle(p = page) {
        await p.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 25000}).catch(() => {});
        await p.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 12000}).catch(() => {});
        await wait(500, p);
    }
    async function snap(label, m = marks(), p = page) {
        const s = await screen(p).catch((e) => ({error: String(e.message).slice(0, 200)})); const i = await wfInfo(p);
        record(`k6-${label}`, {...s, info: i}); await shot(p, `k6-${label}`).catch(() => {});
        const {menu, ...rest} = i;
        return {key: new URL(p.url()).searchParams.get('workflowMenuKey'), url: rel(p.url()), ...rest, menu: shape({menu}), notices: s.notices, ...since(m)};
    }
    async function open(u, label, p = page) { const m = marks(); await p.goto(u); await settle(p); return snap(label, m, p); }
    /** The side-menu entry at a place: by its text, or by a function over the menu (for French). */
    async function press(which, label, p = page) {
        const i = await wfInfo(p); const f = typeof which === 'function' ? which : (m) => m.t === which && m.level > 1;
        const idx = (i.menu || []).findIndex((m, n) => m.visible && f(m, n, i.menu)); if (idx < 0) return {missing: String(which).slice(0, 80)};
        const m = marks(); await panel(p).locator('nav a').nth(idx).click({timeout: 10000}); await wait(800, p); return snap(label, m, p);
    }
    const as = async (who, c = ctx.t, p = page) => { await signIn(p, who === 'admin' ? 'admin' : `${c}${who}`, {contextPath: c}); await idle(p); };
    const closeAll = async () => { for (let n = 0; n < 3 && ((await wfInfo(page)).others || []).length; n++) { const b = top().getByRole('button', {name: /^(Annuler|Cancel|Fermer|Close|OK|Non|No)$/}).first(); if (!(await b.count())) break; await b.click({timeout: 5000}).catch(() => {}); await wait(900); } };
    /** A button of a region pressed by its exact text; what then stands on top, its raw codes; dismissed. */
    async function ask(where, name, label, answer) {
        const b = region(where).getByRole('button', {name, exact: true}); if (!(await b.count())) return {missing: name};
        await loc(page, `${where}: ${name}`, b); const m = marks(); await b.click({timeout: 8000}); await wait(1500); const r = await snap(label, m);
        const out = {pressed: name, others: r.others, codes: await rawKeys(page, {scope: '[role=dialog]:last-of-type'}).catch(() => null), buttons: r.others && r.others.length ? (await top().getByRole('button').allTextContents()).map((x) => flat(x)) : null, key: r.key, heading: r.heading, bad: r.bad, errors: r.errors};
        if (answer) { const a = top().getByRole('button', {name: answer, exact: true}).last(); if (await a.count()) { await a.click(); await wait(2000); out.after = await snap(`${label}-after`); } else out.noAnswer = answer; } else await closeAll();
        return out;
    }
    const versionsBtn = () => region('controls-left').getByRole('button', {name: /versions/i}).first();
    async function versionItems(label) { if (!(await versionsBtn().count())) return null; await versionsBtn().click(); await page.waitForTimeout(600); const items = (await page.getByRole('menuitem').allTextContents()).map((x) => flat(x)); await shot(page, `k6-${label}`, {viewport: true}).catch(() => {}); await versionsBtn().click().catch(() => {}); await page.waitForTimeout(400); return {button: flat(await versionsBtn().textContent()), items}; }
    /** Publishing on screen, to its end. */
    async function publishFlow(label, button) {
        const b = region('controls-right').getByRole('button', {name: button || W.publish, exact: true}); await b.click(); await wait(1500);
        const sel = top().locator('select[name="issueId"]'); if (isOJS && await sel.count()) { await sel.selectOption({index: 1}).catch(() => {}); await top().getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(1800); }
        for (const n of ['Publish', 'Post', 'Schedule For Publication']) { const c = top().getByRole('button', {name: n, exact: true}); if (await c.count() && ((await wfInfo(page)).others || []).length) { await c.last().click(); await wait(2500); break; } }
        return snap(label);
    }

    try {
        if (on('states')) await sect('states', async () => {
            await as('mgr'); const o = {};
            await open(wf('DV'), 'st-DV'); await press('Title & Abstract', 'st-DV-ta'); await region('controls-right').getByRole('button', {name: 'Create New Version', exact: true}).click(); await wait(900); await top().getByRole('button', {name: 'Yes', exact: true}).click(); await wait(2500); o.DV = await snap('st-DV-created');
            if (!isOJS) {
                await open(wf('SD'), 'st-SD'); await press(isOMP ? 'Catalog Entry' : 'Preprint entry', 'st-SD-entry');
                const f = region('primary-items').locator('[name="datePublished"]').first(); await f.fill(FUTURE); await region('primary-items').getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(2000);
                await press('Title & Abstract', 'st-SD-ta'); o.SD = await publishFlow('st-SD-scheduled');
            }
            fact('states', o);
        });

        if (on('french')) await sect('french', async () => {
            const title = (m) => m.level > 1 && /^Titre/.test(m.t); const keep = (r) => (r.missing ? r : {key: r.key, header: r.header, buttons: r.buttons, bubble: r.bubble, heading: r.heading, menu: r.menu, left: r.left, right: r.right, actions: r.actions, h3: r.primaryH3, primary: flat(r.primary, 200), codes: r.codes, others: r.others, errors: r.errors, bad: r.bad});
            const states = isOPS ? ['P', 'SD', 'X', 'D', 'DV'] : ['S', 'R', ...(isOMP ? ['RI', 'EV'] : []), 'C', 'P', 'SD', 'X', 'D', 'DV'];
            for (const [who, ks] of [['mgr', states], ['se', isOPS ? states : ['R', 'P', 'D']], ['au', states]]) {
                await as(who);
                for (const k of ks) {
                    const u = who === 'au' ? my(k, ctx.t, 'fr_CA') : wf(k, ctx.t, 'fr_CA'); const l = `fr-${who}-${k}`; const o = {landing: keep(await open(u, l))};
                    o.landingAll = await rawKeys(page); if ((o.landing.others || []).length) await closeAll();
                    o.ta = keep(await press(title, `${l}-ta`)); o.taAll = await rawKeys(page); o.versions = await versionItems(`${l}-versions`);
                    if (k === 'DV' && o.versions) { await versionsBtn().click(); await page.waitForTimeout(500); await page.getByRole('menuitem').first().click(); await wait(1500); o.v1 = keep(await snap(`${l}-v1`)); }
                    if (['P', 'S'].includes(k)) {
                        const n = (await wfInfo(page)).menu.length; o.entries = [];
                        for (let j = 0; j < n; j++) { const e = (await wfInfo(page)).menu[j]; if (!e || e.level === 1) continue; const r = await press((m, x) => x === j, `${l}-e${j}`); o.entries.push({entry: e.t, heading: r.heading, codes: r.codes, h3: r.primaryH3, others: r.others}); await closeAll(); }
                    }
                    fact(`french:${who}:${k}`, o);
                }
            }
            // the frame's own dialogs, as the manager
            await as('mgr'); const d = {}; const C = {pub: isOPS ? '##publication.publish##' : null, un: isOPS ? '##publication.unpublish##' : 'Dépublier'};
            await open(wf('P', ctx.t, 'fr_CA'), 'fr-d-P'); await press(title, 'fr-d-P-ta'); const pr = (await wfInfo(page)).right || []; d.publish = await ask('controls-right', C.pub || pr[pr.length - 1], 'fr-d-publish'); d.change = await ask('controls-left', 'Modifier', 'fr-d-change');
            await open(wf('SD', ctx.t, 'fr_CA'), 'fr-d-SD'); await press(title, 'fr-d-SD-ta'); d.unschedule = await ask('controls-right', 'Retirer de la planification', 'fr-d-unschedule');
            await open(wf('X', ctx.t, 'fr_CA'), 'fr-d-X'); if (isOPS) await press('Production', 'fr-d-X-prod'); d.delete = await ask('action-items', 'Supprimer', 'fr-d-delete');
            if (isOMP) for (const k of ['S', 'EV']) { await open(wf(k, ctx.t, 'fr_CA'), `fr-d-${k}`); const b = headerBtn(/.*/).last(); const was = flat(await b.textContent()); await b.click(); await page.waitForTimeout(700); d[`workType:${k}`] = {button: was, items: (await page.getByRole('menuitem').allTextContents()).map((x) => flat(x))}; await shot(page, `k6-fr-d-worktype-${k}`, {viewport: true}).catch(() => {}); await page.keyboard.press('Escape'); }
            await open(wf('D', ctx.t, 'fr_CA'), 'fr-d-D'); await press(title, 'fr-d-D-ta'); d.create = await ask('controls-right', 'Créer une nouvelle version', 'fr-d-create');
            d.unpublish = await ask('controls-right', C.un, 'fr-d-unpublish'); await ask('controls-right', C.un, 'fr-d-unpublish2', C.un).then((r) => { d.unpublished = r; }); d.unpublishedVersions = await versionItems('fr-d-D-versions');
            fact('frenchDialogs', d);
        });

        if (on('zoom')) await sect('zoom', async () => {
            const sizes = {100: [1280, 1024], 200: [640, 512], 300: [427, 341], 400: [320, 256], tall: [320, 800]};
            const plan = [['mgr', 'D'], ['mgr', 'LT'], ['mgr', isOPS ? 'P' : 'S'], ['au', 'D'], ['au', 'LT']];
            for (const [who, k] of plan) {
                await page.setViewportSize({width: 1280, height: 1024}); await as(who);
                for (const [z, [w, h]] of Object.entries(sizes)) {
                    const l = `zo-${who}-${k}-${z}`; await page.setViewportSize({width: w, height: h}); const r = await open((who === 'au' ? my : wf)(k), l); if ((r.others || []).length) await closeAll();
                    await shot(page, `k6-${l}-window`, {viewport: true}).catch(() => {}); const g = await geometry(page); const o = {at: brief(g)};
                    if (z !== '100') {
                        // the wheel over the lower part of the window, then over its middle; what came into view on the way
                        const came = new Set(); const look = async () => { const x = await geometry(page); for (const n of ['menu', 'heading', 'actions', 'right']) x[n].filter((e) => e.seen).forEach((e) => came.add(`${n}: ${e.t}`)); return x; };
                        await page.mouse.move(Math.round(w * 0.6), h - 12); for (let n = 0; n < 12; n++) { await page.mouse.wheel(0, Math.round(h / 3)); await page.waitForTimeout(120); await look(); }
                        await page.mouse.move(Math.round(w * 0.6), Math.round(h / 2)); for (let n = 0; n < 4; n++) { await page.mouse.wheel(0, 200); await page.waitForTimeout(120); } o.wheel = brief(await look());
                        for (let n = 0; n < 6; n++) { await page.mouse.wheel(200, 0); await page.waitForTimeout(120); await look(); } o.wheelSideways = brief(await look()); o.cameIntoView = [...came];
                        await shot(page, `k6-${l}-wheeled`, {viewport: true}).catch(() => {});
                        // the keyboard: Tab through the panel
                        await page.goto('about:blank'); await page.goto((who === 'au' ? my : wf)(k)); await settle(); if (((await wfInfo(page)).others || []).length) await closeAll(); o.tab = [];
                        for (let n = 0; n < 34; n++) {
                            await page.keyboard.press('Tab'); await page.waitForTimeout(60);
                            o.tab.push(await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return 'body'; const b = e.getBoundingClientRect(); const [x, y] = [b.left + b.width / 2, b.top + Math.min(b.height / 2, 20)]; const at_ = x >= 0 && y >= 0 && x <= innerWidth && y <= innerHeight ? document.elementFromPoint(x, y) : null; return `${(e.innerText || e.getAttribute('aria-label') || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 30)}${at_ && (e.contains(at_) || at_.contains(e)) ? '' : ' [not in view]'}`; }));
                        }
                        await shot(page, `k6-${l}-tabbed`, {viewport: true}).catch(() => {}); o.afterTab = brief(await geometry(page));
                        // a menu entry clicked with the mouse where it shows, as a person would
                        await page.goto((who === 'au' ? my : wf)(k)); await settle(); if (((await wfInfo(page)).others || []).length) await closeAll(); let target = null;
                        await page.mouse.move(Math.round(w * 0.3), h - 12); for (let n = 0; n < 12 && !target; n++) { target = (await geometry(page)).menu.find((e) => e.seen && e.t === 'Contributors'); if (!target) { await page.mouse.wheel(0, Math.round(h / 4)); await page.waitForTimeout(150); } }
                        if (target) { await page.mouse.click(target.x + target.w / 2, target.y + target.h / 2); await wait(900); o.clicked = (await wfInfo(page)).heading; } else o.clicked = 'Contributors never in view';
                    }
                    fact(`zoom:${who}:${k}:${z}`, o);
                }
            }
            await page.setViewportSize({width: 1280, height: 900});
        });

        if (on('mid')) await sect('mid', async () => {
            // how long a title the panel bears at 150 % and 200 %: published submissions whose titles have 50, 90 and 140 characters
            const c = tag(`u24sk6${RUN}w`); const text = 'Seasonal water use and household income in the river towns of the northern provinces between two census years, with a note on wells and springs'; const o = {};
            await app.api.createContext({tag: c, context: {contactName: `Contact ${c}`, contactEmail: `${c}c@mail.test`}, users: [{username: `${c}mgr`, roles: ['manager']}, {username: `${c}au`, roles: ['author']}], ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}), ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {})});
            const ids = {}; for (const n of [50, 90, 140]) ids[n] = (await app.api.createSubmission({tag: `${c}w${n}`, context: c, submitter: `${c}au`, title: text.slice(0, n).trim(), ...pub})).submissionId;
            for (const who of ['mgr', 'au']) { await page.setViewportSize({width: 1280, height: 1024}); await as(who, c); for (const n of [50, 90, 140]) for (const [z, [w, h]] of Object.entries({100: [1280, 1024], 150: [853, 683], 200: [640, 512]})) {
                await page.setViewportSize({width: w, height: h}); await open(at(c, `/dashboard/${who === 'au' ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${ids[n]}`), `mi-${who}-${n}-${z}`); await shot(page, `k6-mi-${who}-${n}-${z}-window`, {viewport: true}).catch(() => {});
                const g = brief(await geometry(page)); o[`${who}:${n}:${z}`] = {header: g.header.h, area: g.area.h, seen: g.seen};
            } }
            await page.setViewportSize({width: 1280, height: 900}); fact('mid', o);
        });

        if (on('pay')) await sect('pay', async () => {
            const y = ctx.y; const head = async (who, k, label) => { const r = await open((who === 'au' ? my : wf)(k, y), `pa-${label}-${who}-${k}`); return {buttons: r.buttons, bubble: r.bubble, others: r.others}; };
            if (isOPS) { await as('mgr'); await page.goto(at(ctx.t, '/management/settings/distribution')); await wait(); await snap('pa-distribution'); fact('pay', {tabs: (await page.getByRole('main').getByRole('tab').allTextContents()).map((x) => flat(x))}); return; }
            if (isOMP) { const o = {}; await as('mgr', y); await page.goto(at(y, '/management/settings/distribution')); await wait(); o.tabs = (await page.getByRole('main').getByRole('tab').allTextContents()).map((x) => flat(x)); await page.locator('#payments-button').click(); await wait(); o.enabled = await page.locator('#payments input[name="paymentsEnabled"]').isChecked(); await snap('pa-omp-tab'); for (const who of ['mgr', 'ce', 'au']) { await as(who, y); o[who] = await head(who, 'YC', 'omp'); } fact('pay', o); return; }
            const {PaymentSettingsTab, JournalPaymentsPage} = require(path.join(ROOT, 'pages/PaymentsPages.js'));
            const st = new PaymentSettingsTab(page, y); const jp = new JournalPaymentsPage(page, y); const o = {steps: {}}; facts.pay = o;
            const tab = async (f, label) => { await st.goto(); await f(); await st.save(); await snap(`pa-tab-${label}`); };
            const fee = async (v) => { await jp.goto(); const f = await jp.showPaymentTypes(); await f.type('Article Processing Charge', v); const r = await f.save(); return r.status(); };
            const step = async (label) => { const r = {mgr: await head('mgr', 'YC', label)}; o.steps[label] = r; };
            await as('mgr', y); await step('0-fresh');
            await tab(async () => { await st.enableBox().check(); await st.currencySelect().selectOption('USD'); await st.pluginSelect().selectOption('ManualPayment'); }, '1'); await step('1-enabled-no-fee-no-instructions');
            o.fee50 = await fee('50'); await step('2-fee-no-instructions');
            await tab(async () => { await st.instructionsBox().fill('Pay by cheque.'); }, '3'); await step('3-all-set');
            o.roles = {};
            for (const [who, ks] of Object.entries({mgr: ['YS', 'YR', 'YC', 'YP', 'YD', 'YX', 'YDR'], ed: ['YS', 'YD'], pe: ['YS', 'YP'], se: ['YS', 'YR', 'YC', 'YP', 'YD'], ge: ['YR', 'YP'], ce: ['YS', 'YC'], le: ['YC', 'YP'], pr: ['YR', 'YP'], fc: ['YS', 'YP'], mk: ['YC', 'YS'], mr: ['YR'], ma: ['YMA'], admin: ['YC'], au: ['YS', 'YC', 'YP', 'YD', 'YX', 'YDR']})) {
                await as(who, y); o.roles[who] = {};
                for (const k of ks) o.roles[who][k] = await head(who, k, 'role');
                const pb = headerBtn(/^Payments/).first();
                if (await pb.count()) { await loc(page, 'workflow header: "Payments"', pb); await pb.click(); await wait(600); const c = page.locator('.pkpWorkflow__submissionPayments .pkpDropdown__content'); o.roles[who].menu = {text: flat(await c.innerText().catch(() => null)), radios: await c.locator('input[type=radio]').evaluateAll((r) => r.map((x) => `${(x.closest('label') || x.parentElement).textContent.trim()}${x.checked ? ' *' : ''}`)).catch(() => null)}; await shot(page, `k6-pa-menu-${who}`, {viewport: true}).catch(() => {}); }
            }
            await as('ma', y); { const r = await open(my('YMA', y), 'pa-ma-my'); o.roles.ma.mySubmissions = {buttons: r.buttons}; }
            await as('ce', y); await head('ce', 'YC', 'save'); await headerBtn(/^Payments/).first().click(); await wait(500); { const c = page.locator('.pkpWorkflow__submissionPayments .pkpDropdown__content'); const m = marks(); await c.locator('input[type=radio]').nth(1).check(); await c.getByRole('button', {name: 'Save', exact: true}).click(); await wait(1500); const r = await snap('pa-ce-saved', m); await page.reload(); await settle(); await headerBtn(/^Payments/).first().click(); await wait(500); o.ceSaved = {text: flat(await c.innerText().catch(() => null)), notices: r.notices, others: r.others, bad: r.bad, again: await c.locator('input[type=radio]').evaluateAll((x) => x.map((e) => e.checked))}; }
            await as('mgr', y); { const r = await open(wf('YC', y, 'fr_CA'), 'pa-fr'); await headerBtn(/^(Paiements|##)/).first().click().catch(() => {}); await wait(600); o.french = {buttons: r.buttons, codes: r.codes, open: await rawKeys(page), menu: flat(await page.locator('.pkpWorkflow__submissionPayments .pkpDropdown__content').innerText().catch(() => null))}; await shot(page, 'k6-pa-fr-menu', {viewport: true}).catch(() => {}); }
            await open(wf('YC', y), 'pa-back-en'); // the French address leaves the session in French, and the page object's address names no language
            o.fee0 = await fee('0'); await step('4-fee-0'); o.feeHalf = await fee('0.5'); await step('5-fee-half');
            await tab(async () => { await st.instructionsBox().fill(''); }, '6'); await step('6-instructions-emptied');
            await tab(async () => { await st.pluginSelect().selectOption('PaypalPayment'); }, '7'); await step('7-paypal-no-account');
            await tab(async () => { await st.accountNameBox().fill('k6-scratch'); }, '8'); await step('8-paypal-account-name');
            await tab(async () => { await st.enableBox().uncheck(); }, '9'); await step('9-payments-off');
            fact('pay', o);
        });

        if (on('sets')) await sect('sets', async () => {
            const q = ctx.q; const out = {}; const rev = isOMP ? 'External Review' : 'Review'; const round = 'Review Round 1';
            const ctx2 = await browser.newContext({viewport: {width: 1280, height: 900}, baseURL: app.baseURL}); const p2 = await ctx2.newPage(); watch(p2);
            const box = async (role, stage) => {
                await page.goto(at(q, '/management/settings/access')); await idle(page); await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await page.locator('#roleGridContainer tbody tr.gridRow').first().waitFor(); await wait();
                const cols = (await page.locator('#roleGridContainer thead th').allTextContents()).map((x) => flat(x)).slice(2); const row = page.locator('#roleGridContainer tbody tr.gridRow').filter({has: page.locator('[id$="-name"] .label').filter({hasText: new RegExp(`^\\s*${role}\\s*$`, 'i')})}).first();
                const b = row.locator('input[type="checkbox"]').nth(cols.indexOf(stage)); const before = await b.isChecked(); const ans = page.waitForResponse((r) => /user-group-grid\/(un)?assign-stage/.test(r.url()), {timeout: 15000}).catch(() => null);
                await b.click(); const r = await ans; await wait(); const s = await snap(`sg-${role}-${stage}-${before ? 'off' : 'on'}`.replace(/ /g, '')); return {role, stage, cols, before, after: await b.isChecked(), answer: r && r.status(), notices: s.notices, others: s.others};
            };
            const brief2 = (r) => ({key: r.key, heading: r.heading, noAccess: r.noAccess, buttons: r.buttons, menu: r.menu, h3: r.primaryH3, primary: flat(r.primary, 160), actions: r.actions, others: r.others, bad: r.bad});
            const seRole = isOPS ? 'Moderator' : isOMP ? 'Series editor' : 'Section editor';
            const cases = isOPS ? [['se', seRole, 'Production', ['Q1', 'Q2'], 'Production']] : [['se', seRole, rev, ['Q1', 'Q2'], round], ['ce', 'Copyeditor', rev, ['Q1', 'Q2'], round], ['ce', 'Copyeditor', 'Submission', ['QS'], 'Submission']];
            cases.push(['au', 'Author', isOPS ? 'Production' : rev, ['Q1', 'Q2'], isOPS ? 'Title & Abstract' : round]);
            await as('mgr', q);
            for (const [who, role, stage, subs, entry] of cases) {
                const u = (k) => (who === 'au' ? my : wf)(k, q); const k0 = `${who}-${stage.replace(/ /g, '')}`; const o = {};
                await as(who, q, p2); const read = async (l) => { const r = {}; for (const k of subs) r[k] = brief2(await open(u(k), `se-${k0}-${l}-${k}`, p2)); return r; };
                o.before = await read('before'); o.press1 = await box(role, stage);
                o.stillOpen = brief2(await press('Copyediting', `se-${k0}-open-other`, p2)); o.stillOpenBack = brief2(await press(entry, `se-${k0}-open-back`, p2));
                o.changed = await read('changed'); o.press2 = await box(role, stage); o.back = await read('back'); out[k0] = o;
            }
            await ctx2.close(); fact('sets', out);
        });

        if (on('urn') && !isOPS) await sect('urn', async () => {
            const {UrnPluginSettings, IdentifiersPage} = require(path.join(ROOT, 'pages/IdentifiersPages.js')); const {WorkflowPage} = require(path.join(ROOT, 'pages/WorkflowPage.js'));
            const {setUpUrn, openTab} = require(path.join(ROOT, 'checks/issues/publisher-id-on-tab-never-removed/lib')); const {readBookFormats} = require(path.join(ROOT, 'checks/issues/book-page-format-urn-code-label/lib'));
            const {n, m} = ctx; const bag = (c) => ({...app, line: 'stable-3_5_0', contextPath: c, url: app.url}); const own = isOMP ? 'Monographs' : 'Articles'; const item = isOMP ? 'Publication Formats' : 'Galleys'; const o = {};
            const pages = (r) => (r.menu || []).map((x) => x.trim().replace(/ \[.*$/, ''));
            const idPage = async (k, c, l) => { const r = await open(wf(k, c), `ur-${l}-${k}`); const listed = pages(r).includes('Identifiers'); const out = {listed}; if (listed) { const x = await press('Identifiers', `ur-${l}-${k}-page`); Object.assign(out, {heading: x.heading, primary: x.primary, controls: x.primaryControls, left: x.left, right: x.right, others: x.others, bad: x.bad, errors: x.errors}); } return out; };
            const pub_ = async (k, c, l) => {
                await signOut(page); const u = at(c, isOMP ? `/catalog/book/${S[k].id}` : `/article/view/${S[k].id}`); let r;
                if (isOMP) { const b = await readBookFormats(page, bag(c), S[k].id); r = {status: b.status, formats: b.blocks.map((x) => ({format: x.heading, urn: x.rows.filter((y) => /urn/i.test(`${y.label} ${y.value}`))})), headTag: b.urnHeadTag}; } else { const x = await page.goto(u); await idle(page); r = {status: x.status()}; }
                r.urns = await page.evaluate(() => [...new Set((document.documentElement.outerHTML.match(/urn:nbn:de:[\w.\-:]+/g) || []))]); r.shown = flat(await page.locator('body').innerText(), 4000).match(/.{0,30}urn:nbn:de:\S+/gi); record(`k6-ur-public-${l}-${k}`, await screen(page)); await shot(page, `k6-ur-public-${l}-${k}`).catch(() => {}); return r;
            };
            await as('mgr', n); o.fresh = {U1: await idPage('U1', n, 'fresh')};
            try { o.kinds = await setUpUrn(page, bag(n), isOMP ? [own, item] : [own]); } catch (e) { o.kindsError = flat(e.message, 300); }
            // the item's own URN, on "Identifiers"
            { const x = await idPage('U1', n, 'on0'); o.on0 = x; const f = new WorkflowPage(page, n, {labels: {publicationGroup: 'Publication'}}); const ids = new IdentifiersPage(page, f); if (x.listed && await ids.assignButton().count()) { await ids.assignButton().click(); await wait(600); o.assignBox = await ids.box().inputValue(); if (await ids.saveButton().isEnabled().catch(() => false)) { await ids.saveButton().click(); await wait(1800); } o.assigned = await snap('ur-assigned'); } }
            if (isOMP) { try { const win = await openTab(page, bag(n), {kind: 'format', sid: S.U1.id, pubId: S.U1.pub, item: 'PDF'}); await snap('ur-format-tab'); await win.assignBox().check(); await win.save(); o.formatAssigned = true; } catch (e) { o.formatError = flat(e.message, 400); await snap('ur-format-error'); } }
            if (isOJS) { await open(wf('U1', n), 'ur-U1-publish'); await press('Title & Abstract', 'ur-U1-publish-ta'); o.published = await publishFlow('ur-U1-published'); }
            o.on = {U1: await idPage('U1', n, 'on'), U2: await idPage('U2', n, 'on')}; o.onPublic = {U1: await pub_('U1', n, 'on'), U2: await pub_('U2', n, 'on')};
            await as('mgr', n); const pl = new UrnPluginSettings(page, n); await pl.openPlugins(); await pl.setEnabled(false); const s = await snap('ur-disabled'); o.disableNotices = s.notices; o.box = await pl.enabledBox().isChecked();
            o.off = {U1: await idPage('U1', n, 'off'), U2: await idPage('U2', n, 'off')}; o.offPublic = {U1: await pub_('U1', n, 'off'), U2: await pub_('U2', n, 'off')};
            await as('mgr', n); if (isOMP) { try { const win = await openTab(page, bag(n), {kind: 'format', sid: S.U1.id, pubId: S.U1.pub, item: 'PDF'}); o.offFormatTab = {tabs: await win.tabNames(), text: flat(await win.form().innerText())}; await snap('ur-off-format-tab'); } catch (e) { o.offFormatTab = {error: flat(e.message, 300)}; await snap('ur-off-format-tab'); } }
            // the other end: the item's own kind never ticked
            await as('mgr', m); try { await setUpUrn(page, bag(m), [item]); } catch (e) { o.m = {error: flat(e.message, 300)}; }
            o.otherKind = {on: await idPage('M1', m, 'otherkind-on')}; const pm = new UrnPluginSettings(page, m); await pm.openPlugins(); await pm.setEnabled(false); o.otherKind.off = await idPage('M1', m, 'otherkind-off');
            fact('urn', o);
        });

        if (on('access')) await sect('access', async () => {
            const o = {};
            for (const who of ['se', 'au']) {
                const u = (who === 'au' ? my : wf)('A'); await as(who); const r0 = await open(u, `ac-${who}-before`); o[who] = {before: {panel: r0.panel, heading: r0.heading, others: r0.others}};
                await as('mgr'); await open(wf('A'), `ac-${who}-mgr`); const full = `${ctx.t}${who}`; o[who].participants = (await wfInfo(page)).secondary;
                const more = region('secondary-items').getByRole('button', {name: new RegExp(`${full}.*More Actions`)}).first(); await loc(page, 'Participants: a row\'s "More Actions"', more); await more.click(); await page.waitForTimeout(600); o[who].menu = await page.getByRole('menuitem').allInnerTexts();
                await page.getByRole('menuitem', {name: 'Remove', exact: true}).click(); await wait(1200); o[who].asked = (await wfInfo(page)).others; await top().getByRole('button', {name: 'OK', exact: true}).last().click(); await wait(1800); const s = await snap(`ac-${who}-removed`); o[who].after = {secondary: s.secondary, notices: s.notices, others: s.others};
                await as(who); const r1 = await open(u, `ac-${who}-after`); o[who].reopened = {panel: r1.panel, header: r1.header, heading: r1.heading, menu: r1.menu, others: r1.others, bad: r1.bad}; await closeAll();
                await page.goto(at(ctx.t, who === 'au' ? '/dashboard/mySubmissions' : '/dashboard/editorial')); await wait(900); const l = await snap(`ac-${who}-list`); o[who].listed = (await page.locator('tbody tr').allInnerTexts()).map((x) => flat(x, 100)).filter((x) => /\bA k6 /.test(x)); void l;
            }
            fact('access', o);
        });
    } finally {
        record('k6-facts', {...facts, [`errs:${PHASES.join('+')}`]: errs, [`bad:${PHASES.join('+')}`]: bad, [`browserDialogs:${PHASES.join('+')}`]: browserDialogs}, {merge: true}); record('k6-summary', phases, {merge: true});
        await close();
    }
});
