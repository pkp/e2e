// U24 on stable-3_5_0, claim check, chunk K1 "the doors": Purpose, "Terms used below", the Actors row "Open a
// submission's workflow", Rules 1 to 3, register A1, A3, A5, A8, A9, question v13. One script, no other file read but
// its own seed (outFile('k1-seed.json')). It holds what the reruns of SW19, I28 and I20 leave open.
//
// One scratch context per app and run (tag u24sk1<run>…), plus two for the Site Administrator (…a: admin with
// sectionEditor beside manager; …b: admin with reader beside manager).
// Users: mgr · ed (OJS/OMP) · pe productionEditor (OJS/OMP) · se sectionEditor (assigned) · seu sectionEditor (assigned to
//   nothing) · ge guestEditor (OJS, assigned to R) · ce copyeditor (assigned to R, XD) · le, fc · ebm · au, au2 authors · rv reviewer
//   of R · rd reader · ma manager+author (author of MA) · ea editor+author (author of EA) · sea sectionEditor+author (author
//   of nothing, assigned to nothing)
// Submissions: S submitted · R review round 1 (OPS: P in Production) · D published · DR draft · XD declined, deleted in `del`
//   · Q declined in `list` · A2 au2's · MA · EA
//
// PART=… (default all, in this order; every part but `seed` reads the seed of the same PROBE_RUN):
//   seed
//   list    Rule 1: "View" on the list (manager, Author), the address, an entry pressed, a title changed behind the panel, "Close"
//   matrix  Rules 2a, 2b, 3, Actors row 1: every role at every older address, the dashboard's and My Submissions'
//   pe      (OJS/OMP) an unassigned Production editor on a published and an unpublished submission
//   draft   Rule 2c, A3: a draft as the manager (pages, a decision, a participant assigned), as its Author, as a Section Editor
//   links   A9 / Rule 2: the screens that still build an older address: the manager's Tasks entry, "Login As"
//   dead    A9: reader pages and unknown addresses, signed out and as the manager
//   zoom    Rule 1 / A18: the panel at 320 x 256 CSS pixels and at 1280 x 900 (manager, Author)
//   del     Rule 3, A5, A9: "Delete" on screen, then every role at the deleted submission's addresses
//   after   A3: every entry of the draft's panel pressed (manager, Author); the manager's Tasks entry of the deleted submission
//   a8      v13, A8: the Journal Manager role ended on the admin's own edit page, Section Editor left / Reader left
//   newctx  "Terms used below", A8: a journal created on Administration › Hosted Journals; the roles its creator holds there
//   ownrev  (OJS/OMP) Rule 3's last sentence, Rule 2b: a manager (an editor) with the Author role at their own submission in
//           review, and at another author's in Submission, Review and Copyediting by the old author-dashboard address
//   index2  Rule 2d: …/workflow/index/<number>/2 (and /1, /3, /4, /5 beside it) with a real submission number, the manager
//   revman  (OJS/OMP) A4: a manager and an Editor who review a submission in Copyediting and in Production, neither scheduled
//           nor published, by its dashboard address; control: the same two stages, submissions they do not review
//
// Run (twice, each run its own contexts; one app per process):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U24-stable-3_5_0 PROBE_AGENT=ccK1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U24-stable-3_5_0/K1/k1.js     (then omp, ops; then PROBE_RUN=s2)
// Facts: k1-facts-<run>-<app>.json, merged across parts; snapshots k1-<part>-<label>-<run>-<app>.{json,png}.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, outFile} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r1';
const ALL = ['seed', 'list', 'matrix', 'pe', 'draft', 'links', 'dead', 'zoom', 'del', 'after', 'a8', 'newctx', 'ownrev', 'index2', 'revman'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 400));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const SAYS = /(The current role does not have access to this operation\.|You don't currently have access to that stage of the workflow\.|You do not currently have sufficient privileges to view the submission\.|Workflow access for incomplete submission is restricted\.|A workflow stage was not specified\.|404 Not Found|Invalid submission\.)/g;

/** The workflow panel as data, read through CSS (the panel goes aria-hidden under a dialog). */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && d.contains(root)) && !d.querySelector('[data-cy="sidemodal-header"]')).map((d) => txt(d).slice(0, 400));
    if (!root) return {panel: false, dialogs: others};
    const nav = root.querySelector('nav');
    const region = (cy) => root.querySelector(`[data-cy="${cy}"]`);
    const buttons = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => txt(b) || b.getAttribute('aria-label')).filter(Boolean) : null);
    return {
        panel: true, header: txt(header), headerButtons: buttons(header),
        heading: txt(root.querySelector('.pkp-modal-scroll-container h2')),
        menu: nav ? [...nav.querySelectorAll('a')].filter(vis).map((a) => `${(a.textContent || '').trim().replace(/\s+/g, ' ')}${/bg-selection-dark/.test(a.className) ? ' [sel]' : ''}`) : [],
        controlsLeft: txt(region('workflow-controls-left')), controlsRight: buttons(region('workflow-controls-right')),
        actions: buttons(region('workflow-action-items')), primary: (txt(region('workflow-primary-items')) || '').slice(0, 300),
        noAccess: /You don't currently have access to that stage of the workflow\./.test(root.innerText),
        text: txt(root).slice(0, 900), dialogs: others,
    };
}).catch((e) => ({error: String(e.message).slice(0, 200)}));

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs';
    const isOMP = app.name === 'omp';
    const isOPS = app.name === 'ops';
    const seedFile = outFile('k1-seed.json');
    const log = (...a) => console.log(`[k1 ${app.name} ${RUN}]`, ...a);
    const facts = {};
    const fact = (k, v) => { facts[k] = v; record('k1-facts', {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 500)); };
    async function part(name, fn) {
        if (!on(name)) return;
        const t0 = Date.now();
        try { await fn(); fact(`part:${name}`, {ok: true, s: Math.round((Date.now() - t0) / 1000)}); } catch (e) { fact(`part:${name}`, {ok: false, error: String(e.stack || e).split('\n').slice(0, 4).join(' | ').slice(0, 900)}); }
    }

    await part('seed', async () => {
        const t = tag(`u24sk1${RUN}`);
        const u = (k) => `${t}${k}`;
        const roles = {mgr: ['manager'], se: ['sectionEditor'], seu: ['sectionEditor'], ebm: ['editorialBoardMember'], au: ['author'], au2: ['author'], rd: ['reader'], ma: ['manager', 'author'], sea: ['sectionEditor', 'author'],
            ...(isOPS ? {} : {ed: ['editor'], pe: ['productionEditor'], ce: ['copyeditor'], le: ['layoutEditor'], fc: ['funding'], rv: ['externalReviewer'], ea: ['editor', 'author']}), ...(isOJS ? {ge: ['guestEditor']} : {})};
        const context = (path, users) => ({tag: path, context: {contactName: `Contact ${path}`, contactEmail: `${path}c@mail.test`}, users,
            // a word limit stored, as the section window stores one: without it "Title & Abstract" answers 500 on OPS
            ...(isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0}]} : {}),
            ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {})});
        await app.api.createContext(context(t, Object.entries(roles).map(([k, r]) => ({username: u(k), roles: r}))));
        const subs = {};
        const P = (k, role) => ({username: u(k), role});
        const mk = async (k, spec, submitter, ctx) => {
            try { const r = await app.api.createSubmission({tag: `${ctx || t}${k}`, context: ctx || t, submitter: submitter || u('au'), title: `${k} k1 ${ctx || t}`, ...spec}); subs[k] = {id: r.submissionId, pub: r.publicationId}; } catch (e) { subs[k] = {error: String(e.message).slice(0, 400)}; log('seed FAILED', k, subs[k].error); }
        };
        const ext = 'sendExternalReview';
        const se = P('se', 'sectionEditor');
        await mk('S', {participants: [se]});
        if (!isOPS) await mk('R', {decisions: [ext], reviewRounds: [{reviewers: [{username: u('rv'), status: 'accepted'}]}], participants: [se, P('ce', 'copyeditor'), P('fc', 'funding'), P('le', 'layoutEditor'), ...(isOJS ? [P('ge', 'guestEditor')] : [])]});
        await mk('D', isOPS ? {published: true} : {decisions: [ext, 'accept', 'sendToProduction'], reviewRounds: [{reviewers: []}], published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {})});
        await mk('DR', {submitted: false});
        await mk('XD', {decisions: [isOPS ? 'decline' : 'initialDecline'], participants: [se, ...(isOPS ? [] : [P('ce', 'copyeditor')])]});
        await mk('Q', {});
        await mk('A2', {}, u('au2'));
        await mk('MA', {}, u('ma'));
        if (!isOPS) await mk('EA', {}, u('ea'));
        // the Site Administrator's two contexts
        const side = {};
        for (const [k, role] of [['a', 'sectionEditor'], ['b', 'reader']]) {
            const c = tag(`u24sk1${RUN}${k}`);
            await app.api.createContext(context(c, [{username: `${c}au`, roles: ['author']}, {username: `${c}mgr`, roles: ['manager']}, {username: 'admin', roles: [role]}]));
            const keep = {...subs};
            await mk(`${k}U`, isOPS ? {} : {decisions: [ext], reviewRounds: [{reviewers: []}]}, `${c}au`, c);
            await mk(`${k}D`, isOPS ? {published: true} : {decisions: ['skipExternalReview', 'sendToProduction'], published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {})}, `${c}au`, c);
            if (k === 'a') await mk('aA', {participants: [{username: 'admin', role: 'sectionEditor'}]}, `${c}au`, c);
            if (k === 'a') await mk('aX', {decisions: [isOPS ? 'decline' : 'initialDecline']}, `${c}au`, c);
            side[k] = {context: c, subs: Object.fromEntries(Object.entries(subs).filter(([n]) => !(n in keep)))};
            for (const n of Object.keys(side[k].subs)) delete subs[n];
        }
        const seed = {context: t, users: Object.fromEntries(Object.keys(roles).map((k) => [k, u(k)])), subs, side};
        fs.writeFileSync(seedFile, JSON.stringify(seed, null, 2));
        fact('seed', seed);
        note(`K1 [${app.name}] ${RUN}: scratch context ${t}; ${Object.entries(subs).map(([k, v]) => `${k}=${v.id}`).join(' ')}; admin contexts ${side.a.context}, ${side.b.context}`);
    });
    if (!fs.existsSync(seedFile)) { log('no seed file', seedFile); return; }
    const seed = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    const t = seed.context;
    const U = seed.users;
    const S = seed.subs;
    const prodId = 5;
    const {page, close} = await launch(app);
    const errs = []; const bad = []; const alerts = [];
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 260)); });
    page.on('pageerror', (e) => errs.push(`pageerror ${String(e.message).slice(0, 260)}`));
    page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 170)}`); });
    page.on('dialog', async (d) => { alerts.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    const at = (p, ctx) => app.url(`/index.php/${ctx || t}${p}`);
    const ed = (id, key) => `/en/dashboard/editorial?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`;
    const my = (id, key) => `/en/dashboard/mySubmissions?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`;
    const as = async (who, ctx) => { await signIn(page, U[who] || who, {contextPath: ctx || t}); await idle(page); };

    async function settle() {
        await page.waitForFunction(() => {
            const h = document.querySelector('[data-cy="sidemodal-header"]');
            const d = h && h.closest('[role=dialog]');
            return d && (d.querySelector('nav a') || [...document.querySelectorAll('[role=dialog]')].some((x) => /^\s*Error/.test(x.innerText))) && !/Loading|Refreshing data/.test(d.innerText);
        }, null, {timeout: 12000}).catch(() => {});
        await idle(page); await page.waitForTimeout(500); await idle(page);
    }
    /** What is on screen now: the kit's snapshot, the panel, the list behind it, the errors since the marks. */
    async function read(label, marks = {}) {
        const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)}));
        const info = await wfInfo(page);
        const h1 = flat(await page.locator('h1').first().textContent({timeout: 1500}).catch(() => null), 120);
        record(`k1-${label}`, {...s, info, h1});
        await shot(page, `k1-${label}`).catch(() => {});
        const body = await page.evaluate(() => document.body ? document.body.innerText : '').catch(() => '');
        return {url: rel(page.url()).replace(`/index.php/${t}`, ''), h1, says: [...new Set(body.match(SAYS) || [])], bodyLen: flat(body, 9000).length,
            ...(info.panel ? {header: info.header, headerButtons: info.headerButtons, heading: info.heading, menu: info.menu} : {}), panel: info.panel,
            dialogs: info.dialogs && info.dialogs.length ? info.dialogs.map((d) => flat(d, 220)) : undefined,
            notices: s.notices && s.notices.length ? s.notices : undefined, alerts: alerts.slice(marks.a || 0).length ? alerts.slice(marks.a || 0) : undefined,
            errs: errs.slice(marks.e || 0).filter((x) => !/Failed to load resource/.test(x)), bad: bad.slice(marks.b || 0), _info: info};
    }
    const marks = () => ({e: errs.length, b: bad.length, a: alerts.length});
    const thin = (r) => { const {_info, ...x} = r; return x; };
    /** A typed address: its status, where it ends and what it shows. */
    async function door(path, label, ctx) {
        const m = marks();
        const r = await page.goto(at(path, ctx)).catch((e) => ({err: String(e.message).slice(0, 160)}));
        if (/dashboard\//.test(page.url())) await settle(); else await idle(page);
        const out = await read(label, m);
        return {status: r && r.status ? r.status() : r && r.err, ...out};
    }
    const brief = (r) => ({st: r.status, url: r.url, says: r.says.join(' / ') || undefined, len: r.bodyLen, ...(r.panel ? {hdr: r.header, head: r.heading, menu: r.menu.length} : {}), dlg: r.dialogs, h1: r.panel ? r.h1 : undefined, bad: r.bad.length ? r.bad : undefined, errs: r.errs.length ? r.errs : undefined});
    async function pressOk() {
        const d = page.locator('[role=dialog]:visible, [role=alertdialog]:visible').filter({hasText: /^\s*Error/}).last();
        if (!(await d.count())) return false;
        await d.getByRole('button', {name: 'OK', exact: true}).click({timeout: 5000}); await page.waitForTimeout(700); await idle(page);
        return true;
    }
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    async function entry(name) {
        const m = marks();
        const l = panel().locator('nav a').filter({hasText: new RegExp(`^\\s*${name.replace(/[&/()]/g, '\\$&')}\\s*$`)}).last();
        if (!(await l.count())) return {missing: name, ...thin(await read(`missing-${name.replace(/\W+/g, '')}`, m))};
        if (!(await l.isVisible())) { // a stage entry pressed again folds its rounds: open the panel afresh
            await page.goto(page.url().replace(/&workflowMenuKey=[^&]*/, '')); await settle(); await pressOk();
        }
        await l.click({timeout: 10000}); await settle();
        return m;
    }

    try {
        // ------------------------------------------------------------------ Rule 1
        await part('list', async () => {
            const o = {};
            for (const [who, path, k] of [['mgr', '/en/dashboard/editorial?currentViewId=active', 'Q'], ['au', '/en/dashboard/mySubmissions', 'Q']]) {
                const x = {};
                await as(who);
                await page.goto(at(path)); await idle(page); await page.waitForTimeout(1200);
                x.listBefore = thin(await read(`list-${who}-before`));
                const row = () => page.locator('tbody tr').filter({hasText: String(S[k].id)}).filter({hasText: 'k1'}).first();
                x.row = flat(await row().innerText().catch(() => null), 200);
                const view = row().getByRole('button', {name: /^View/}).first();
                await loc(page, `${who} list row: "View"`, view);
                await view.click(); await settle();
                x.opened = thin(await read(`list-${who}-opened`));
                await entry('Contributors');
                x.entryPressed = thin(await read(`list-${who}-entry`));
                // someone else changes the title while the panel is open
                sql(app, `update publication_settings set setting_value = 'Changed ${who} k1 ${t}' where publication_id = ${S[k].pub} and setting_name = 'title'`);
                x.rowTextBehind = flat(await row().textContent().catch(() => null), 200);
                const reqs = []; const onReq = (r) => { if (/\/api\/v1\//.test(r.url())) reqs.push(`${r.method()} ${rel(r.url()).slice(0, 150)}`); };
                page.on('request', onReq);
                const c = panel().getByRole('button', {name: 'Close', exact: true}).first();
                await loc(page, 'workflow panel: "Close"', c);
                await c.click(); await idle(page); await page.waitForTimeout(1200);
                page.off('request', onReq);
                x.closed = thin(await read(`list-${who}-closed`)); x.closeRequests = reqs;
                x.rowAfterClose = flat(await page.locator('tbody tr').filter({hasText: `Changed ${who}`}).first().innerText({timeout: 2000}).catch(() => null), 200);
                o[who] = x;
            }
            fact('list', o);
        });

        // ------------------------------------------------------------------ every role at every door
        await part('matrix', async () => {
            const words = isOMP ? ['submission', 'internalReview', 'externalReview', 'editorial', 'production'] : ['submission', 'externalReview', 'editorial', 'production'];
            const nums = isOPS ? [5] : isOMP ? [1, 2, 3, 4, 5] : [1, 3, 4, 5];
            const main = isOPS ? 'S' : 'R';
            // role, submission, what the pair is
            const pairs = [['mgr', main, 'any'], ['se', main, 'assigned'], ['seu', main, 'unassigned'], ['ebm', main, 'unassigned'], ['au', main, 'own'], ['au2', main, 'stranger'], ['rd', main, 'none'], ['ma', 'MA', 'manager, own as Author'], ['ma', main, 'manager+author, not theirs'], ['sea', main, 'sectionEditor+author, unassigned'],
                ...(isOPS ? [] : [['ed', main, 'any'], ['pe', main, 'unassigned'], ['ce', main, 'assigned'], ['ce', 'S', 'unassigned'], ['le', main, 'assigned'], ['fc', main, 'assigned'], ['rv', main, 'its reviewer'], ['ea', 'EA', 'editor, own as Author'], ['ea', main, 'editor+author, not theirs']]),
                ...(isOJS ? [['ge', main, 'assigned'], ['ge', 'S', 'unassigned']] : [])];
            let last = null;
            for (const [who, k, what] of pairs) {
                if (who !== last) { await as(who); last = who; }
                const id = S[k].id;
                const o = {what};
                const go = async (name, path) => { o[name] = brief(await door(path, `m-${who}-${k}-${name}`)); };
                await go('dash', ed(id)); if (o.dash.dlg) { await pressOk(); const r = await read(`m-${who}-${k}-dash-ok`); o.dash.afterOk = {url: r.url, hdr: r.header, head: r.heading, menu: (r.menu || []).length, panel: r.panel, dlg: r.dialogs, h1: r.h1}; }
                await go('my', my(id)); if (o.my.dlg) { await pressOk(); const r = await read(`m-${who}-${k}-my-ok`); o.my.afterOk = {url: r.url, hdr: r.header, head: r.heading, menu: (r.menu || []).length, panel: r.panel, dlg: r.dialogs, h1: r.h1}; }
                await go('access', `/workflow/access/${id}`);
                await go('authorDashboard', `/authorDashboard/submission/${id}`);
                for (const n of nums) await go(`index${n}`, `/workflow/index/${id}/${n}`);
                for (const w of words) await go(w, `/workflow/${w}/${id}`);
                fact(`m:${who}:${k}`, o);
            }
            // "whatever the submission": a number nobody has, a stranger's, a draft, for the roles the dashboard refuses at the page
            for (const who of ['au', 'rd', ...(isOPS ? [] : ['rv'])]) {
                await as(who);
                const o = {};
                for (const [n, id] of [['unknown', 999999], ['strangers', S.A2.id], ['draft', S.DR.id]]) o[n] = brief(await door(ed(id), `m-${who}-dash-${n}`));
                o.bare = brief(await door('/en/dashboard/editorial', `m-${who}-dash-bare`));
                fact(`m:${who}:whatever`, o);
            }
        });

        // ------------------------------------------------------------------ an unassigned Production editor
        if (!isOPS) await part('pe', async () => {
            await as('pe');
            const o = {};
            for (const k of ['D', 'R', 'S']) {
                const x = {landing: null, pages: {}};
                const r = await door(ed(S[k].id), `pe-${k}-landing`);
                x.landing = {...brief(r), headerButtons: r.headerButtons, menu: r.menu, left: r._info.controlsLeft, right: r._info.controlsRight, actions: r._info.actions, noAccess: r._info.noAccess};
                for (const e of [...new Set(r.menu.map((m) => m.replace(' [sel]', '')))].filter((m) => !/^(Workflow|Publication|Marketing)$/.test(m))) {
                    const m = await entry(e);
                    const q = await read(`pe-${k}-${e.replace(/\W+/g, '')}`, m);
                    x.pages[e] = {head: q.heading, noAccess: q._info.noAccess, left: q._info.controlsLeft, right: q._info.controlsRight, actions: q._info.actions, primary: flat(q._info.primary, 100), dlg: q.dialogs, bad: q.bad.length ? q.bad : undefined, errs: q.errs.length ? q.errs : undefined};
                    if (q.dialogs) await pressOk();
                }
                o[k] = x;
            }
            fact('pe', o);
        });

        // ------------------------------------------------------------------ a draft
        await part('draft', async () => {
            const o = {};
            const id = S.DR.id;
            const decisions = () => sql(app, `select count(*) from edit_decisions where submission_id=${id}`);
            const stageRow = () => sql(app, `select stage_id, status, submission_progress from submissions where submission_id=${id}`);
            await as('mgr');
            const r = await door(ed(id), 'draft-mgr-dash');
            o.dash = {...brief(r), menu: r.menu, actions: r._info.actions};
            const m = await entry('Title & Abstract');
            o.titleAbstract = thin(await read('draft-mgr-ta', m)); o.taOk = await pressOk();
            o.titleAbstractAfterOk = thin(await read('draft-mgr-ta-ok'));
            const m2 = await entry('Contributors'); o.contributors = thin(await read('draft-mgr-contributors', m2)); if (o.contributors.dialogs) await pressOk();
            // a decision: "Decline Submission", sent
            o.before = {n: decisions(), row: stageRow()};
            await entry(isOPS ? 'Production' : 'Submission');
            const act = page.locator('[data-cy="workflow-action-items"]').getByRole('button', {name: 'Decline Submission', exact: true}).first();
            await loc(page, 'draft panel, stage actions: "Decline Submission"', act);
            const m3 = marks();
            await act.click(); await idle(page); await page.waitForTimeout(2500); await idle(page);
            o.declinePressed = thin(await read('draft-mgr-decline', m3));
            const steps = [];
            for (let i = 0; i < 5; i++) {
                if (await page.locator('[role=dialog]:visible').filter({hasText: /^\s*Error/}).count()) break;
                await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'detached', timeout: 8000}).catch(() => {});
                const rec = page.getByRole('button', {name: 'Record Decision', exact: true}); const cont = page.getByRole('button', {name: 'Continue', exact: true}); const skip = page.getByRole('button', {name: 'Skip this email', exact: true});
                const b = (await rec.count()) ? rec : (await skip.count()) ? skip : (await cont.count()) ? cont : null;
                if (!b) break;
                steps.push(flat(await b.first().innerText(), 40));
                await b.first().click().catch((e) => steps.push(`click failed ${String(e.message).slice(0, 80)}`)); await idle(page); await page.waitForTimeout(1800); await idle(page);
            }
            o.declineSteps = steps;
            o.declineEnd = thin(await read('draft-mgr-decline-end', m3)); await pressOk();
            o.after = {n: decisions(), row: stageRow()};
            // A3: a participant assigned on the draft
            await door(ed(id), 'draft-mgr-again');
            const assign = panel().locator('[data-cy="workflow-secondary-items"]').getByRole('button', {name: 'Assign', exact: true}).first();
            o.assignOffered = await assign.count();
            if (o.assignOffered) {
                const m4 = marks();
                await assign.click(); await idle(page); await page.waitForTimeout(1500);
                const win = page.locator('[role=dialog]:visible').filter({has: page.locator('#addParticipantForm, form[id*="articipant"]')}).last();
                const sel = win.locator('select[name="filterUserGroupId"]');
                await sel.waitFor({timeout: 15000}).catch(() => {});
                o.assignRoles = await sel.locator('option').allInnerTexts().catch(() => null);
                await sel.selectOption({label: isOPS ? 'Moderator' : isOMP ? 'Series editor' : 'Section editor'}).catch((e) => { o.assignSelect = String(e.message).slice(0, 120); });
                await idle(page); await page.waitForTimeout(800);
                await win.locator('a.pkp_linkaction_search, button:has-text("Search")').first().click({timeout: 5000}).catch((e) => { o.assignSearch = String(e.message).slice(0, 120); });
                await idle(page); await page.waitForTimeout(1200);
                const pick = win.locator('tr').filter({hasText: U.seu}).locator('input[type=radio]').first();
                await pick.check({timeout: 8000}).catch((e) => { o.assignPick = String(e.message).slice(0, 120); });
                await read('draft-mgr-assign-window');
                const save = page.waitForResponse((x) => /save-participant/.test(x.url()), {timeout: 15000}).catch(() => null);
                await win.getByRole('button', {name: 'OK', exact: true}).click({timeout: 6000}).catch((e) => { o.assignOk = String(e.message).slice(0, 120); });
                const a = await save; o.assignAnswer = a ? {status: a.status(), body: flat(await a.text().catch(() => ''), 160)} : null;
                await idle(page); await page.waitForTimeout(1500);
                o.assigned = thin(await read('draft-mgr-assigned', m4));
                o.assignmentRow = sql(app, `select count(*) from stage_assignments sa join users u on u.user_id=sa.user_id where sa.submission_id=${id} and u.username='${U.seu}'`);
            }
            o.access = brief(await door(`/workflow/access/${id}`, 'draft-mgr-access'));
            // the Author's own draft, and the Section Editor just assigned to it
            await as('au');
            const a = await door(my(id), 'draft-au-my'); o.auMy = {...brief(a), menu: a.menu}; await pressOk();
            const m5 = await entry('Title & Abstract'); o.auTa = thin(await read('draft-au-ta', m5)); await pressOk();
            o.auOld = brief(await door(`/authorDashboard/submission/${id}`, 'draft-au-authorDashboard')); await pressOk();
            for (const p of [`/workflow/index/${id}/${isOPS ? 5 : 1}`, `/workflow/access/${id}`]) o[`au ${p.replace(String(id), '{id}')}`] = brief(await door(p, `draft-au-${p.split('/')[2]}`));
            await as('seu');
            o.seDash = brief(await door(ed(id), 'draft-se-dash')); await pressOk();
            o.seAccess = brief(await door(`/workflow/access/${id}`, 'draft-se-access'));
            o.seIndex = brief(await door(`/workflow/index/${id}/${isOPS ? 5 : 1}`, 'draft-se-index'));
            fact('draft', o);
        });

        // ------------------------------------------------------------------ screens that still build an older address
        await part('links', async () => {
            const o = {};
            await as('mgr');
            await page.goto(at('/en/dashboard/editorial')); await idle(page); await page.waitForTimeout(800);
            const bell = page.getByRole('button', {name: /^Tasks/}).first();
            await loc(page, 'top bar: "Tasks"', bell);
            await bell.click(); await idle(page); await page.waitForTimeout(2500); await idle(page);
            const tasks = await read('links-tasks'); o.tasks = {dialogs: tasks.dialogs, text: undefined};
            const links = await page.locator('[role=dialog]:visible a[href*="workflow/"], [role=dialog]:visible a[href*="workflowSubmissionId"], .pkp_modal a[href*="workflow"]').evaluateAll((as_) => as_.map((a) => ({t: a.innerText.trim().replace(/\s+/g, ' ').slice(0, 120), href: a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}))).catch(() => []);
            o.taskLinks = links.slice(0, 12); o.taskText = flat(await page.locator('[role=dialog]:visible, .pkp_modal:visible').last().innerText().catch(() => null), 600);
            const first = page.locator('[role=dialog]:visible a, .pkp_modal:visible a').filter({hasText: /editor needs to be assigned|needs an editor|assign/i}).first();
            if (await first.count()) {
                const m = marks(); const nav = []; const onNav = (r) => { if (r.isNavigationRequest() && r.frame() === page.mainFrame()) nav.push(rel(r.url()).slice(0, 160)); };
                page.on('request', onNav); await first.click(); await page.waitForTimeout(3000); await settle(); page.off('request', onNav);
                o.taskPressed = {...brief(await read('links-task-pressed', m)), nav};
            }
            // "Login As" from the Participants list: the Author, and the Section Editor
            for (const [who, name] of [['au', 'Author'], ['se', 'editor']]) {
                await as('mgr');
                await door(ed(S.S.id, 'workflow_' + (isOPS ? 5 : 1)), `links-loginas-${who}-panel`);
                const more = panel().locator('[data-cy="workflow-secondary-items"]').getByRole('button', {name: new RegExp(`${U[who]}.*More Actions|More Actions.*${U[who]}`)}).first();
                await loc(page, 'Participants row: "More Actions"', more);
                await more.click({timeout: 8000}); await page.waitForTimeout(500);
                o[`loginAs-${who}-menu`] = await page.getByRole('menuitem').allInnerTexts();
                const nav = []; const onNav = (r) => { if (r.isNavigationRequest() && r.frame() === page.mainFrame()) nav.push(rel(r.url()).slice(0, 200)); };
                page.on('request', onNav);
                await page.getByRole('menuitem', {name: 'Login As', exact: true}).click({timeout: 6000}); await page.waitForTimeout(1200);
                const dlg = page.locator('[role=dialog]:visible').last(); o[`loginAs-${who}-dialog`] = flat(await dlg.innerText().catch(() => null), 260);
                const m = marks();
                await dlg.getByRole('button', {name: /^(OK|Login As|Yes)$/}).first().click({timeout: 6000}).catch((e) => { o[`loginAs-${who}-fail`] = String(e.message).slice(0, 160); });
                await page.waitForTimeout(3000); await settle();
                page.off('request', onNav);
                o[`loginAs-${who}`] = {...brief(await read(`links-loginas-${who}`, m)), nav};
                await page.context().clearCookies();
            }
            fact('links', o);
        });

        // ------------------------------------------------------------------ dead links
        await part('dead', async () => {
            const o = {};
            const reader = isOJS ? 'article/view/999999' : isOMP ? 'catalog/book/999999' : 'preprint/view/999999';
            const paths = {reader: `/${reader}`, readerFile: `/${reader.replace('view', 'download').replace('book', 'download')}/1`, page: '/nosuchpage', custom: '/about/nosuchthing', issue: isOJS ? '/issue/view/999999' : isOMP ? '/catalog/category/nosuch' : '/preprints/category/nosuch', announcement: '/announcement/view/999999', access: '/workflow/access/999999', exists: isOJS ? `/article/view/${S.D.id}` : isOMP ? `/catalog/book/${S.D.id}` : `/preprint/view/${S.D.id}`};
            const look = async (who, k, p, ctx) => {
                const r = brief(await door(p, `dead-${who}-${k}`, ctx));
                r.dom = await page.evaluate(() => ({title: document.title, text: document.body.innerText.trim().slice(0, 120), links: document.querySelectorAll('a[href]').length, navs: document.querySelectorAll('nav, [role=navigation]').length, header: !!document.querySelector('header, [role=banner]'), css: document.querySelectorAll('link[rel=stylesheet]').length})).catch(() => null);
                return r;
            };
            await page.context().clearCookies();
            for (const [k, p] of Object.entries(paths)) o[`visitor ${k}`] = await look('visitor', k, p);
            o['visitor context'] = await look('visitor', 'context', '/en/about', 'nosuchjournal');
            await as('mgr');
            for (const [k, p] of Object.entries(paths)) o[`mgr ${k}`] = await look('mgr', k, p);
            // the browser's back button is the only way on
            await page.goto(at('/en/dashboard/editorial')); await idle(page);
            await page.goto(at('/nosuchpage')); await page.goBack(); await idle(page); o.back = rel(page.url());
            fact('dead', o);
        });

        // ------------------------------------------------------------------ 400 % zoom
        await part('zoom', async () => {
            const o = {};
            for (const who of ['mgr', 'au']) {
                await as(who);
                for (const [w, h] of [[1280, 900], [640, 512], [320, 256]]) {
                    await page.setViewportSize({width: w, height: h});
                    const r = await door(who === 'au' ? my(S.S.id) : ed(S.S.id), `zoom-${who}-${w}`);
                    const geo = await page.evaluate(() => {
                        const hd = document.querySelector('[data-cy="sidemodal-header"]'); const d = hd && hd.closest('[role=dialog]'); if (!d) return null;
                        const box = (e) => { const b = e.getBoundingClientRect(); return {x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height)}; };
                        const nav = d.querySelector('nav a'); const sc = d.querySelector('.pkp-modal-scroll-container'); const h2 = sc && sc.querySelector('h2');
                        return {dialog: box(d), header: box(hd), scroll: sc && box(sc), nav: nav && box(nav), h2: h2 && box(h2), win: [innerWidth, innerHeight], dScroll: [d.scrollHeight, d.clientHeight], docScroll: [document.documentElement.scrollHeight, innerHeight]};
                    });
                    await shot(page, `k1-zoom-${who}-${w}-window`, {viewport: true}).catch(() => {});
                    await page.mouse.move(w / 2, h - 20); await page.mouse.wheel(0, 600); await page.waitForTimeout(500);
                    const after = await page.evaluate(() => { const n = document.querySelector('[data-cy="sidemodal-header"]')?.closest('[role=dialog]')?.querySelector('nav a'); return n ? Math.round(n.getBoundingClientRect().y) : null; });
                    o[`${who} ${w}x${h}`] = {geo, navYAfterWheel: after, dlg: r.dialogs};
                }
            }
            await page.setViewportSize({width: 1280, height: 900});
            fact('zoom', o);
        });

        // ------------------------------------------------------------------ a deleted submission
        await part('del', async () => {
            const o = {};
            const id = S.XD.id;
            await as('mgr');
            await door(ed(id), 'del-landing');
            await entry(isOPS ? 'Production' : 'Submission');
            const del = panel().getByRole('button', {name: 'Delete', exact: true}).first();
            await loc(page, 'declined submission, stage actions: "Delete"', del);
            await del.click(); await page.waitForTimeout(700);
            const d = page.getByRole('dialog', {name: 'Delete', exact: true}).last();
            o.dialog = flat(await d.innerText().catch(() => null), 200);
            await read('del-dialog');
            await d.getByRole('button', {name: 'Confirm', exact: true}).click(); await page.waitForTimeout(2500); await idle(page);
            o.after = thin(await read('del-after'));
            o.gone = sql(app, `select count(*) from submissions where submission_id=${id}`);
            const words = isOMP ? ['submission', 'internalReview', 'externalReview', 'editorial', 'production'] : isOPS ? ['production', 'submission'] : ['submission', 'externalReview', 'editorial', 'production'];
            const n = isOPS ? 5 : 1;
            for (const who of ['mgr', 'se', 'seu', 'ebm', 'au', 'au2', 'rd', 'ma', ...(isOPS ? [] : ['ed', 'pe', 'ce', 'rv']), ...(isOJS ? ['ge'] : [])]) {
                await as(who);
                const x = {};
                const r = await door(ed(id), `del-${who}-dash`); x.dash = brief(r);
                if (r.dialogs) { await pressOk(); const q = await read(`del-${who}-dash-ok`); x.dash.afterOk = {url: q.url, hdr: q.header, menu: (q.menu || []).length, panel: q.panel, h1: q.h1}; }
                const r2 = await door(my(id), `del-${who}-my`); x.my = brief(r2);
                if (r2.dialogs) { await pressOk(); const q = await read(`del-${who}-my-ok`); x.my.afterOk = {url: q.url, hdr: q.header, menu: (q.menu || []).length, panel: q.panel, h1: q.h1}; }
                x.access = brief(await door(`/workflow/access/${id}`, `del-${who}-access`));
                x.authorDashboard = brief(await door(`/authorDashboard/submission/${id}`, `del-${who}-authorDashboard`));
                x.index = brief(await door(`/workflow/index/${id}/${n}`, `del-${who}-index`));
                if (['mgr', 'se', 'au'].includes(who)) for (const w of words) x[w] = brief(await door(`/workflow/${w}/${id}`, `del-${who}-${w}`));
                else x[words[0]] = brief(await door(`/workflow/${words[0]}/${id}`, `del-${who}-${words[0]}`));
                fact(`del:${who}`, x);
            }
            fact('del', o);
        });

        // ------------------------------------------------------------------ the draft's pages one by one; the Tasks entry after a deletion
        await part('after', async () => {
            const o = {};
            for (const who of ['mgr', 'au']) {
                await as(who);
                const r = await door(who === 'mgr' ? ed(S.DR.id) : my(S.DR.id), `after-draft-${who}`);
                if (r.dialogs) await pressOk();
                const pages = {};
                for (const e of r.menu.map((m) => m.replace(' [sel]', '')).filter((m) => !/^(Workflow|Publication|Preprint|Marketing)$/.test(m))) {
                    const m = await entry(e);
                    const q = await read(`after-draft-${who}-${e.replace(/\W+/g, '')}`, m);
                    pages[e] = {head: q.heading, dlg: q.dialogs, right: q._info.controlsRight, actions: q._info.actions, primary: flat(q._info.primary, 120), text: flat(q._info.text, 700).slice(-160), bad: q.bad.length ? q.bad : undefined, errs: q.errs.length ? q.errs : undefined};
                    if (q.dialogs) await pressOk();
                }
                o[`draft ${who}`] = pages;
            }
            await as('mgr');
            await page.goto(at('/en/dashboard/editorial')); await idle(page); await page.waitForTimeout(800);
            await page.getByRole('button', {name: /^Tasks/}).first().click(); await idle(page); await page.waitForTimeout(2500); await idle(page);
            const text = await page.locator('[role=dialog]:visible, .pkp_modal:visible').last().innerText().catch(() => '');
            o.tasksNameDeleted = text.includes(`XD k1 ${t}`); o.tasksNameLive = text.includes(`A2 k1 ${t}`); o.tasks = flat(text, 1200);
            await read('after-tasks');
            const blank = page.locator('[role=dialog]:visible a, .pkp_modal:visible a').filter({hasText: `XD k1 ${t}`}).first();
            if (await blank.count()) { const m = marks(); await blank.click(); await page.waitForTimeout(3000); await idle(page); o.deletedTaskPressed = brief(await read('after-task-pressed', m)); }
            fact('after', o);
        });

        // ------------------------------------------------------------------ v13 / A8
        await part('a8', async () => {
            for (const k of ['a', 'b']) {
                const {context: c, subs: X} = seed.side[k];
                const o = {context: c, left: k === 'a' ? 'sectionEditor' : 'reader'};
                const uid = sql(app, `select user_id from users where username='admin'`);
                const rows = () => sql(app, `select ug.role_id, uug.date_end from user_user_groups uug join user_groups ug on ug.user_group_id=uug.user_group_id where uug.user_id=${uid} and ug.context_id=(select ${app.contextTables.id} from ${app.contextTables.table} where path='${c}') order by 1`);
                o.rowsBefore = rows();
                await as('admin', c);
                o.control = brief(await door(ed(X[`${k}U`].id), `a8-${k}-control`, c));
                await page.goto(at(`/en/management/settings/user/${uid}`, c)); await idle(page); await page.waitForTimeout(1500);
                const removeBtn = () => page.getByRole('button', {name: /Remove Role/i});
                await removeBtn().first().waitFor({timeout: 15000}).catch(() => {});
                const roleRows = () => page.locator('tr').filter({has: removeBtn()}).evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim())).catch(() => []);
                o.editPage = {url: rel(page.url()), rows: await roleRows()}; await read(`a8-${k}-edit`);
                const remove = async (re, label) => {
                    const m = marks();
                    const row = page.locator('tr').filter({hasText: re}).filter({has: removeBtn()}).first();
                    if (!(await row.count())) return {missing: String(re)};
                    await loc(page, `user edit page, role row: "Remove Role" (${label})`, row.getByRole('button', {name: /Remove Role/i}));
                    await row.getByRole('button', {name: /Remove Role/i}).click(); await page.waitForTimeout(800);
                    const d = page.locator('[role=dialog]:visible').last();
                    const out = {dialog: flat(await d.innerText({timeout: 3000}).catch(() => null), 400)}; await read(`a8-${k}-${label}-dialog`);
                    await d.getByRole('button', {name: /^(Remove Role|OK|Yes|Confirm)$/i}).first().click({timeout: 5000}).catch((e) => { out.click = String(e.message).slice(0, 120); });
                    await idle(page); await page.waitForTimeout(1500);
                    const r = await read(`a8-${k}-${label}-after`, m);
                    return {...out, after: {dlg: r.dialogs, notices: r.notices, bad: r.bad, errs: r.errs}, rows: await roleRows(), db: rows()};
                };
                o.removeManager = await remove(/manager/i, 'remove-manager');
                await pressOk().catch(() => {});
                // the last role, on the same page still open
                o.removeLastSamePage = await remove(k === 'a' ? /editor|moderator/i : /reader/i, 'remove-last');
                if (/16\|\s*(\n|$)/.test(`${rows()}\n`)) { sql(app, `update user_user_groups set date_end = now() - interval '1 day' where user_id=${uid} and user_group_id in (select user_group_id from user_groups where role_id=16 and context_id=(select ${app.contextTables.id} from ${app.contextTables.table} where path='${c}'))`); o.endedByDatabase = true; }
                o.rowsAfter = rows();
                await as('admin', c);
                o.signInLanding = brief(await read(`a8-${k}-signin`));
                o.editPageAfter = brief(await door(`/en/management/settings/user/${uid}`, `a8-${k}-edit-after`, c));
                if (await removeBtn().count()) o.removeLastFresh = await remove(k === 'a' ? /editor|moderator/i : /reader/i, 'remove-last-fresh');
                o.dashboard = brief(await door('/en/dashboard/editorial', `a8-${k}-dashboard`, c));
                o.dashboardList = flat(await page.locator('table').first().innerText({timeout: 3000}).catch(() => null), 600);
                const one = async (sub, key, label) => {
                    const r = await door(ed(X[sub].id, key), `a8-${k}-${label}`, c);
                    const y = {...brief(r), menuItems: r.menu, headerButtons: r.headerButtons, left: r._info.controlsLeft, right: r._info.controlsRight, actions: r._info.actions, noAccess: r._info.noAccess, text: flat(r._info.text, 300)};
                    if (r.dialogs) { await pressOk(); const q = await read(`a8-${k}-${label}-ok`); y.afterOk = {url: q.url, h1: q.h1, hdr: q.header, menu: q.menu, dlg: q.dialogs, list: flat(await page.locator('table').first().textContent({timeout: 2000}).catch(() => null), 300)}; }
                    return y;
                };
                o.landing = await one(`${k}U`, null, 'U-landing');
                o.entry1 = await one(`${k}U`, `workflow_${isOPS ? 5 : 1}`, 'U-stage-first');
                o.entry5 = await one(`${k}U`, 'workflow_5', 'U-stage-production');
                o.entryPub = await one(`${k}U`, 'publication_titleAbstract', 'U-title');
                o.published = await one(`${k}D`, null, 'D-landing');
                o.publishedTitle = await one(`${k}D`, 'publication_titleAbstract', 'D-title');
                if (k === 'a') {
                    o.declined = await one('aX', `workflow_${isOPS ? 5 : 1}`, 'X-stage');
                    o.assigned = await one('aA', null, 'A-landing');
                    if (o.assigned.menuItems && o.assigned.menuItems.length) { const m = await entry('Title & Abstract'); const q = await read('a8-a-A-title', m); o.assignedTitle = {head: q.heading, right: q._info.controlsRight, left: q._info.controlsLeft, dlg: q.dialogs}; }
                }
                const uId = X[`${k}U`].id;
                o.access = brief(await door(`/workflow/access/${uId}`, `a8-${k}-access`, c)); await pressOk().catch(() => {});
                o.index = brief(await door(`/workflow/index/${uId}/5`, `a8-${k}-index5`, c)); await pressOk().catch(() => {});
                fact(`a8:${k}`, o);
            }
        });
        // ------------------------------------------------------------------ the Site Administrator who creates a journal
        await part('newctx', async () => {
            const o = {};
            const path = tag(`u24sk1${RUN}n`);
            await signIn(page, 'admin'); await idle(page);
            await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); await page.waitForTimeout(800);
            await page.locator('#contextGridContainer .header a[id*="createContext"]').click();
            const w = page.locator('[role=dialog]:visible').last();
            await page.locator('#context-name-control-en').waitFor({timeout: 20000}); await idle(page);
            const fill = async (sel, v) => { const l = page.locator(sel); if (await l.count()) await l.first().fill(v); else (o.noField = o.noField || []).push(sel); };
            await fill('#context-name-control-en', `Made on screen ${path}`); await fill('#context-acronym-control-en', 'MOS');
            await fill('#context-contactName-control', `Contact ${path}`); await fill('#context-contactEmail-control', `${path}c@mail.test`); await fill('#context-urlPath-control', path);
            const country = w.locator('select[name=country]'); if (await country.count()) await country.selectOption('CA');
            await w.locator('input[name=supportedLocales][value=en]').check({timeout: 5000}).catch((e) => { o.lang = String(e.message).slice(0, 100); });
            await w.locator('input[name=primaryLocale][value=en]').check({timeout: 5000}).catch((e) => { o.primary = String(e.message).slice(0, 100); });
            await read('newctx-form');
            const saved = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: 60000}).catch(() => null);
            await w.getByRole('button', {name: 'Save', exact: true}).click(); const a = await saved; o.save = a && a.status(); await page.waitForTimeout(3000); await idle(page);
            o.after = brief(await read('newctx-saved'));
            const uid = sql(app, `select user_id from users where username='admin'`);
            await signIn(page, 'admin', {contextPath: path}); await idle(page);
            const r = await door(`/en/management/settings/user/${uid}`, 'newctx-edit', path); await page.waitForTimeout(1500);
            const btn = page.getByRole('button', {name: /Remove Role/i}); await btn.first().waitFor({timeout: 15000}).catch(() => {});
            o.editUrl = r.url; o.roles = await page.locator('tr').filter({has: btn}).evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 80)));
            if (await btn.count()) { await btn.first().click(); await page.waitForTimeout(800); o.lastRole = flat(await page.locator('[role=dialog]:visible').last().innerText().catch(() => null), 250); await read('newctx-last-role'); }
            o.db = sql(app, `select ug.role_id, uug.date_end from user_user_groups uug join user_groups ug on ug.user_group_id=uug.user_group_id where uug.user_id=${uid} and ug.context_id=(select ${app.contextTables.id} from ${app.contextTables.table} where path='${path}')`);
            fact('newctx', o);
        });
        // ------------------------------------------------------------------ managers who hold Author, at a submission in review
        if (!isOPS) await part('ownrev', async () => {
            const o = {};
            const ext = 'sendExternalReview';
            const mk = async (k, submitter, decisions) => (await app.api.createSubmission({tag: `${t}${k}${tag('x').slice(-4)}`, context: t, submitter, title: `${k} k1 ${t}`, decisions, ...(decisions.length === 1 ? {reviewRounds: [{reviewers: []}]} : {})})).submissionId;
            const other = {Submission: S.S.id, Review: await mk('OT', U.au, [ext]), Copyediting: await mk('OC', U.au, [ext, 'accept'])};
            for (const who of ['ma', 'ea']) {
                const own = await mk(`OR${who}`, U[who], [ext]);
                await as(who);
                for (const [n, p] of [['own dash', ed(own)], ['own my', my(own)], ['own authorDashboard', `/authorDashboard/submission/${own}`], ...Object.entries(other).map(([st, id]) => [`other ${st} authorDashboard`, `/authorDashboard/submission/${id}`])]) {
                    o[`${who} ${n}`] = brief(await door(p, `ownrev-${who}-${n.replace(/ /g, '-')}`)); await pressOk();
                }
            }
            fact('ownrev', o);
        });
        // ------------------------------------------------------------------ the stage-numbered form, every number, a real submission
        await part('index2', async () => {
            const o = {};
            await as('mgr');
            for (const k of isOPS ? ['S'] : ['S', 'R']) for (const n of [2, 1, 3, 4, 5]) {
                const r = await door(`/workflow/index/${S[k].id}/${n}`, `index2-${k}-${n}`);
                o[`${k} /${n}`] = {...brief(r), body: flat(await page.locator('body').innerText().catch(() => ''), 1200).slice(-160)};
            }
            fact('index2', o);
        });
        // ------------------------------------------------------------------ A4 in Copyediting and Production, not scheduled
        if (!isOPS) await part('revman', async () => {
            const c = tag(`u24sk1${RUN}r`);
            const u = (k) => `${c}${k}`;
            await app.api.createContext({tag: c, context: {contactName: `Contact ${c}`, contactEmail: `${c}c@mail.test`}, users: [
                {username: u('au'), roles: ['author']}, {username: u('mrv'), roles: ['manager', 'externalReviewer']}, {username: u('erv'), roles: ['editor', 'externalReviewer']}]});
            const mk = async (k, decisions, reviewers) => (await app.api.createSubmission({tag: `${c}${k}`, context: c, submitter: u('au'), title: `${k} k1 ${c}`, decisions, reviewRounds: [{reviewers}]})).submissionId;
            const both = ['mrv', 'erv'].map((k) => ({username: u(k), status: 'accepted'}));
            const copy = ['sendExternalReview', 'accept']; const prod = [...copy, 'sendToProduction'];
            const ids = {C: await mk('C', copy, both), P: await mk('P', prod, both), Cctl: await mk('Cctl', copy, []), Pctl: await mk('Pctl', prod, [])};
            const o = {context: c, ids, db: sql(app, `select submission_id, stage_id, status from submissions where submission_id in (${Object.values(ids).join(',')}) order by submission_id`)};
            for (const who of ['mrv', 'erv']) {
                await as(u(who), c);
                for (const [k, id] of Object.entries(ids)) {
                    const r = await door(ed(id), `revman-${who}-${k}`, c);
                    const x = {...brief(r), buttons: r.headerButtons, menuList: r.menu, noAccess: r._info.noAccess, right: r._info.controlsRight};
                    if (k === 'C' || k === 'P') {
                        x.entries = {};
                        for (const n of ['Submission', isOMP ? 'External Review' : 'Review', 'Copyediting', 'Production']) {
                            await entry(n); const e = await read(`revman-${who}-${k}-${n.replace(/ /g, '')}`);
                            x.entries[n] = {head: e.heading, noAccess: e._info.noAccess, buttons: e.headerButtons};
                        }
                    }
                    o[`${who} ${k}`] = x;
                }
            }
            fact('revman', o);
        });
    } finally {
        record('k1-facts', {[`errs:${PARTS.join('+')}`]: errs.filter((x) => !/Failed to load resource/.test(x)), [`bad500:${PARTS.join('+')}`]: bad.filter((x) => /^5/.test(x)), [`alerts:${PARTS.join('+')}`]: alerts}, {merge: true});
        await close();
    }
});
