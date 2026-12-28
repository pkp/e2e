// U25 "Submission stage" on stable-3_5_0, claim check, chunk K1 "the screen and who sees what on it": Purpose, the Actors
// head and row "See the Submission-stage panels", Fields, Rules 1, 7 to 11, Settings, Cross-feature, register OPS1 and the
// retired A1, questions v1, v2, v3, v5 and v4's half on who gets the panels. One script; it reads no file but its own seed
// (outFile('k1-seed.json')).
//
// Scratch contexts per app and run (tag u25sk1<run>…): t (the roles and states below); g (OJS/OMP: "Reviewer Suggestion at
// Submission" on); n (made on screen in `newctx`).
// Users of t: mgr · ed · pe productionEditor (assigned) · pu productionEditor (assigned to nothing) · se, rec (recommend only),
//   seu (unassigned) sectionEditor · ge guestEditor (OJS) · ce le pr ds ix mk fc assistants · fu funding, unassigned · ebm ·
//   tr translator · ve volumeEditor (OMP) · mc manager+copyeditor, assigned as copyeditor · ma manager+author · au, au2 authors
// Submissions of t, OJS/OMP: Q queued, one author file, nobody assigned · S queued, everybody assigned · N no file · F two
//   author files and one of the Section Editor's · X declined, everybody assigned · XN declined, nobody · B back from Copyediting ·
//   BR its only review round cancelled · R Review · I Internal Review (OMP) · C Copyediting · P Production · PC published from
//   Copyediting · PU published from Production · SC scheduled (OJS) · DV declined in Review · DR draft · PB for `pub` · MA ma's own
//   OPS: Q, S, X, XN, PU posted, DR, MA
//
// PART=… (default all, in this order; every part but `seed` reads the seed of the same PROBE_RUN):
//   seed
//   view     Rule 1: "View" on the two lists, no address typed (mgr, au)
//   roles    Actors row 1, Rules 1, 2 (buttons), 7: every role on S, X and Q
//   files    Rule 1: "Submission Files" with none, one and three files
//   states   Rules 7, 8, 9, A1: mgr on every state, se, rec, fc (ge) on four of them
//   author   Rules 8, 10: the Author on every state
//   old      Rule 11 / v5: the old author-dashboard address (three apps)
//   pub      Rule 7: the refusal on "Title & Abstract"
//   sugg     Rule 1, Settings 1: g with suggestions, without, moved on; the box unticked on screen, ticked again
//   suggfc   Rule 1, Actors row 1: the assigned Funding Coordinator in g, with suggestions, without, and moved on; "OK" pressed
//   newctx   Settings 1: the box on a journal made on "Create Journal"
//   rolestab Actors row 1 / v4: the Roles list; "Submission" ticked for the Copyeditor, then ce opens S (the last on t)
//   controls Fields, the sweep: every control of the stage's columns pressed once (mgr on S and X, se, fc, au on S)
//   recdecl  v2: the send-to-review button the recommend-only editor has on a declined submission, pressed to the end (a
//            submission of its own)
//   ops      OPS1, Settings 2 (OPS alone): every role, every state, every menu entry, and the typed stage keys 1, 3, 4
//
// Run (twice, each run its own contexts; one app per process):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U25-stable-3_5_0 PROBE_AGENT=ccK1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U25-stable-3_5_0/K1/k1.js     (then omp, ops; then PROBE_RUN=s2)
// Facts: k1-facts-<run>-<app>.json, merged across parts (read each `part:*`, not the exit code); snapshots
// k1-<part>-<label>-<run>-<app>.{json,png}.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, outFile, rawKeys} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r1';
const ALL = ['seed', 'view', 'roles', 'files', 'states', 'author', 'old', 'pub', 'sugg', 'suggfc', 'newctx', 'controls', 'rolestab', 'recdecl', 'ops'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 400));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');

/** The workflow panel as data, read through CSS (the panel goes aria-hidden under a dialog). */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e, n) => (e ? e.innerText.trim().replace(/\s+/g, ' ').slice(0, n || 400) : null);
    const name = (e) => txt(e, 90) || e.getAttribute('aria-label') || '';
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && d.contains(root))).map((d) => txt(d, 500)).filter(Boolean);
    if (!root) return {panel: false, others};
    const region = (cy) => root.querySelector(`[data-cy="${cy}"]`);
    // headings and controls of a column in document order: "# heading", "[control]"
    const tokens = (e) => (e ? [...e.querySelectorAll('h1,h2,h3,h4,button,a[href],a[role=button],input:not([type=hidden])')].filter(vis).map((x) => (/^H\d$/.test(x.tagName) ? `# ${txt(x, 90)}` : x.tagName === 'INPUT' ? `<${x.type} ${x.name}>` : `[${name(x)}]`)) : null);
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map(name).filter(Boolean) : null);
    const prim = region('workflow-primary-items');
    const boxes = prim ? [...prim.children].filter(vis).map((c) => ({tag: c.tagName.toLowerCase(), h: [...c.querySelectorAll('h3')].filter(vis).map((h) => txt(h)), text: txt(c, 220)})) : null;
    const nav = root.querySelector('nav');
    return {
        panel: true, header: txt(header), headerButtons: btns(header), heading: txt(root.querySelector('.pkp-modal-scroll-container h2')),
        menu: nav ? [...nav.querySelectorAll('a')].filter(vis).map((a) => `${(a.textContent || '').trim().replace(/\s+/g, ' ')}${/!border-s-8/.test(a.className) ? ' [stripe]' : ''}${/bg-selection-dark/.test(a.className) ? ' [sel]' : ''}`) : [],
        actions: btns(region('workflow-action-items')), left: txt(region('workflow-controls-left')), right: btns(region('workflow-controls-right')),
        primary: tokens(prim), secondary: tokens(region('workflow-secondary-items')), boxes,
        primaryText: txt(prim, 1200), secondaryText: txt(region('workflow-secondary-items'), 1500),
        unknown: prim ? [...root.querySelectorAll('*')].map((x) => x.tagName.toLowerCase()).filter((n) => /status$/.test(n) || n === 'submissionstatus') : [],
        noAccess: /You don't currently have access to that stage of the workflow\./.test(root.innerText), others,
    };
}).catch((e) => ({error: String(e.message).slice(0, 200)}));

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const seedFile = outFile('k1-seed.json');
    const log = (...a) => console.log(`[k1 ${app.name} ${RUN}]`, ...a);
    const fact = (k, v) => { record('k1-facts', {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 400)); };
    async function part(name, fn) {
        if (!on(name)) return;
        const t0 = Date.now();
        try { await fn(); fact(`part:${name}`, {ok: true, s: Math.round((Date.now() - t0) / 1000)}); } catch (e) { fact(`part:${name}`, {ok: false, error: String(e.stack || e).split('\n').slice(0, 5).join(' | ').slice(0, 900)}); }
    }
    const SEND = isOMP ? 'skipInternalReview' : 'sendExternalReview';
    const round = isOMP ? {stage: 'external', reviewers: []} : {reviewers: []};

    await part('seed', async () => {
        const t = tag(`u25sk1${RUN}`);
        const u = (k) => `${t}${k}`;
        const users = {mgr: ['manager'], se: ['sectionEditor'], rec: ['sectionEditor'], seu: ['sectionEditor'], ebm: ['editorialBoardMember'], ma: ['manager', 'author'], au: ['author'], au2: ['author'],
            ...(isOPS ? {} : {ed: ['editor'], pe: ['productionEditor'], pu: ['productionEditor'], ce: ['copyeditor'], le: ['layoutEditor'], pr: ['proofreader'], ds: ['designer'], ix: ['indexer'], mk: ['marketing'], fc: ['funding'], fu: ['funding'], tr: ['translator'], mc: ['manager', 'copyeditor']}),
            ...(isOJS ? {ge: ['guestEditor']} : {}), ...(isOMP ? {ve: ['volumeEditor']} : {})};
        const ctx = (path, us, extra) => ({tag: path, context: {contactName: `Contact ${path}`, contactEmail: `${path}c@mail.test`}, users: Object.entries(us).map(([k, r]) => ({username: `${path}${k}`, roles: r})),
            ...(isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0}]} : {}),
            ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2027}]} : {}), ...extra});
        await app.api.createContext(ctx(t, users));
        const P = {se: 'sectionEditor', rec: 'sectionEditor', ebm: 'editorialBoardMember', ...(isOPS ? {} : {pe: 'productionEditor', ce: 'copyeditor', le: 'layoutEditor', pr: 'proofreader', ds: 'designer', ix: 'indexer', mk: 'marketing', fc: 'funding', tr: 'translator', mc: 'copyeditor'}), ...(isOJS ? {ge: 'guestEditor'} : {}), ...(isOMP ? {ve: 'volumeEditor'} : {})};
        const people = (ks) => ks.filter((k) => P[k]).map((k) => ({username: u(k), role: P[k], ...(k === 'rec' ? {recommendOnly: true} : {})}));
        const everybody = people(Object.keys(P));
        const some = people(['se', 'rec', 'fc', 'ge']);
        const subs = {};
        const mk = async (k, spec = {}, submitter = u('au'), c = t) => {
            try { const r = await app.api.createSubmission({tag: `${c}${k}`, context: c, submitter, title: `${k} k1 ${c}`, ...spec}); subs[k] = {id: r.submissionId, pub: r.publicationId}; } catch (e) { subs[k] = {error: String(e.message).slice(0, 500)}; log('seed FAILED', k, subs[k].error); }
        };
        const iss = isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {};
        const file = isOPS ? {} : {files: [{file: 'article.pdf'}]};
        await mk('Q', file); await mk('S', {...file, participants: everybody});
        await mk('X', {...file, decisions: [isOPS ? 'decline' : 'initialDecline'], participants: everybody}); await mk('XN', {...file, decisions: [isOPS ? 'decline' : 'initialDecline']});
        await mk('DR', {submitted: false}); await mk('MA', file, u('ma')); await mk('A2', {}, u('au2'));
        if (isOPS) { await mk('PU', {published: true, participants: everybody}); } else {
            await mk('N'); await mk('F', {participants: some, files: [{file: 'article.pdf'}, {file: 'notes.md', genre: 'Other'}, {file: 'article.pdf', genre: 'Other', uploader: u('se')}]});
            await mk('B', {...file, decisions: ['skipExternalReview', 'backFromCopyediting'], participants: some});
            await mk('BR', {...file, decisions: [SEND, 'cancelReviewRound'], reviewRounds: [round], participants: some});
            await mk('R', {...file, decisions: [SEND], reviewRounds: [round], participants: some});
            if (isOMP) await mk('I', {...file, decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: []}], participants: some});
            await mk('C', {...file, decisions: ['skipExternalReview'], participants: some});
            await mk('P', {...file, decisions: ['skipExternalReview', 'sendToProduction'], participants: some});
            await mk('PC', {...file, decisions: ['skipExternalReview'], published: true, ...iss}); await mk('PU', {...file, decisions: ['skipExternalReview', 'sendToProduction'], published: true, ...iss, participants: some});
            if (isOJS) await mk('SC', {...file, decisions: ['skipExternalReview', 'sendToProduction'], published: true, issue: {volume: 2, number: 1, year: 2027}});
            await mk('DV', {...file, decisions: [SEND, 'decline'], reviewRounds: [round], participants: some});
            await mk('PB', file);
        }
        const seed = {context: t, users: Object.fromEntries(Object.keys(users).map((k) => [k, u(k)])), assigned: P, subs};
        if (!isOPS) {
            const g = tag(`u25sk1${RUN}g`);
            await app.api.createContext(ctx(g, {mgr: ['manager'], se: ['sectionEditor'], fc: ['funding'], au: ['author']}, {review: {reviewerSuggestionEnabled: true}}));
            const long = Array.from({length: 60}, (_, i) => `reason${i + 1}`).join(' ');
            const two = {participants: [{username: `${g}se`, role: 'sectionEditor'}, {username: `${g}fc`, role: 'funding'}], reviewerSuggestions: [{givenName: 'Sam', familyName: 'Suggested', email: `${g}sam@mail.test`, affiliation: 'Sam House', suggestionReason: 'Knows the field.'}, {givenName: 'Lena', familyName: 'Longreason', email: `${g}lena@mail.test`, suggestionReason: long}]};
            await mk('G', two, `${g}au`, g); await mk('GN', {participants: two.participants}, `${g}au`, g);
            await mk('GR', {...two, reviewerSuggestions: [two.reviewerSuggestions[0]], decisions: [SEND], reviewRounds: [round]}, `${g}au`, g);
            await mk('GX', {...two, reviewerSuggestions: [two.reviewerSuggestions[0]], decisions: ['initialDecline']}, `${g}au`, g);
            seed.g = g;
        }
        fs.writeFileSync(seedFile, JSON.stringify(seed, null, 2));
        fact('seed', seed);
        fact('seed:rows', sql(app, `select submission_id, stage_id, status, submission_progress from submissions where submission_id in (${Object.values(subs).filter((s) => s.id).map((s) => s.id).join(',')}) order by submission_id`).split('\n'));
        note(`K1 [${app.name}] ${RUN}: scratch context ${t}${seed.g ? `, with reviewer suggestions ${seed.g}` : ''}; ${Object.entries(subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
    });
    if (!fs.existsSync(seedFile)) { log('no seed file', seedFile); return; }
    const seed = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    const t = seed.context; const U = seed.users; const S = seed.subs;
    const {page, close} = await launch(app);
    const errs = []; const bad = []; const alerts = []; const files = [];
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 260)); });
    page.on('pageerror', (e) => errs.push(`pageerror ${String(e.message).slice(0, 260)}`));
    page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 170)}`); });
    page.on('dialog', async (d) => { alerts.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    page.on('download', (d) => files.push(d.suggestedFilename()));
    const at = (p, ctx) => app.url(`/index.php/${ctx || t}/en${p}`);
    const ed = (id, key) => `/dashboard/editorial?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`;
    const my = (id, key) => `/dashboard/mySubmissions?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`;
    const as = async (who, ctx) => { await signIn(page, who === 'admin' ? 'admin' : ctx ? `${ctx}${who}` : U[who], {contextPath: ctx || t}); await idle(page); };
    const marks = () => ({e: errs.length, b: bad.length, a: alerts.length, f: files.length});
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');

    async function settle() {
        await page.waitForFunction(() => {
            const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]');
            return d && (d.querySelector('nav a') || [...document.querySelectorAll('[role=dialog]')].some((x) => /^\s*Error/.test(x.innerText))) && !/Loading|Refreshing data/.test(d.innerText);
        }, null, {timeout: 12000}).catch(() => {});
        await idle(page); await page.waitForTimeout(500); await idle(page);
    }
    async function read(label, m = marks()) {
        const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)}));
        const info = await wfInfo(page);
        const h1 = flat(await page.locator('h1').first().textContent({timeout: 1500}).catch(() => null), 120);
        const raw = await rawKeys(page).catch(() => []);
        record(`k1-${label}`, {...s, info, h1}); await shot(page, `k1-${label}`).catch(() => {});
        const some = (a) => (a && a.length ? a : undefined);
        return {url: rel(page.url()).replace(/^\/index\.php\/[^/]+/, ''), h1, ...info, raw: some(raw), notices: some(s.notices), alerts: some(alerts.slice(m.a)), downloads: some(files.slice(m.f)), errs: some(errs.slice(m.e)), bad: some(bad.slice(m.b))};
    }
    async function door(path, label, ctx) {
        const m = marks();
        const r = await page.goto(at(path, ctx)).catch((e) => ({err: String(e.message).slice(0, 160)}));
        if (/dashboard\//.test(page.url())) await settle(); else await idle(page);
        return {status: r && r.status ? r.status() : r && r.err, ...(await read(label, m))};
    }
    /** The parts of a stage read the lines are judged by. */
    const brief = (r) => ({url: r.url, head: r.heading, menu: r.menu, hdrBtn: r.headerButtons, actions: r.actions, primary: r.primary, secondary: r.secondary, boxes: (r.boxes || []).map((b) => `${b.h.join('/') || '-'}: ${b.text.slice(0, 110)}`), noAccess: r.noAccess || undefined, others: r.others && r.others.length ? r.others : undefined, left: r.left || undefined, right: r.right || undefined, unknown: r.unknown && r.unknown.length ? r.unknown : undefined, raw: r.raw, notices: r.notices, alerts: r.alerts, errs: r.errs, bad: r.bad, ...(r.panel ? {} : {h1: r.h1, status: r.status})});
    async function pressOk() {
        const d = page.locator('[role=dialog]:visible, [role=alertdialog]:visible').filter({hasText: /^\s*Error/}).last();
        if (!(await d.count())) return false;
        await d.getByRole('button', {name: 'OK', exact: true}).click({timeout: 5000}); await page.waitForTimeout(700); await idle(page);
        return true;
    }
    async function entry(name) {
        const m = marks();
        const l = panel().locator('nav a').filter({hasText: new RegExp(`^\\s*${name.replace(/[&/()]/g, '\\$&')}\\s*$`)}).last();
        if (!(await l.count())) return null;
        await l.click({timeout: 10000}); await settle();
        return m;
    }
    /** The "Submission" entry of a submission: by its address, then by the menu entry when the address lands elsewhere. */
    async function stage(k, label, {author = false, ctx} = {}) {
        let r = await door((author ? my : ed)(S[k].id, 'workflow_1'), label, ctx);
        const out = brief(r);
        if (r.panel && !/Submission\s*$/i.test(r.heading || '')) {
            out.addressLanded = r.heading; const okd = await pressOk(); const m = await entry('Submission');
            if (m) { r = await read(`${label}-pressed`, m); Object.assign(out, brief(r), {addressLanded: out.addressLanded, okd}); }
        }
        return out;
    }

    try {
        // ------------------------------------------------------------------ the two lists' own "View"
        await part('view', async () => {
            const o = {};
            for (const [who, path] of [['mgr', '/dashboard/editorial?currentViewId=active'], ['au', '/dashboard/mySubmissions']]) {
                await as(who); await page.goto(at(path)); await idle(page); await page.waitForTimeout(1200);
                const row = page.locator('tbody tr').filter({hasText: `Q k1 ${t}`}).first();
                const v = row.getByRole('button', {name: /^View/}).first();
                await loc(page, `${who} list row: "View"`, v);
                const m = marks(); await v.click(); await settle();
                o[who] = brief(await read(`view-${who}`, m));
            }
            fact('view', o);
        });

        // ------------------------------------------------------------------ every role on a queued and a declined submission
        await part('roles', async () => {
            if (isOPS) return;
            const list = ['admin', 'mgr', 'ed', 'pu', 'pe', 'se', 'rec', 'seu', ...(isOJS ? ['ge'] : []), 'fc', 'fu', 'ce', 'le', 'pr', 'ds', 'ix', 'mk', 'ebm', 'mc'];
            for (const who of list) {
                await as(who);
                const o = {};
                for (const k of ['S', 'X']) o[k] = await stage(k, `roles-${who}-${k}`);
                if (['mgr', 'ed', 'pu', 'admin'].includes(who)) for (const k of ['Q', 'XN']) o[k] = await stage(k, `roles-${who}-${k}`);
                fact(`roles:${who}`, o);
            }
            // the author-level groups: their list is My Submissions
            for (const who of ['tr', ...(isOMP ? ['ve'] : [])]) { await as(who); fact(`roles:${who}`, {S: await stage('S', `roles-${who}-S`, {author: true}), dash: brief(await door(ed(S.S.id, 'workflow_1'), `roles-${who}-S-dash`))}); }
        });

        if (!isOPS) await part('files', async () => {
            const o = {};
            for (const who of ['mgr', 'au']) { await as(who); for (const k of ['N', 'Q', 'F']) { const r = await stage(k, `files-${who}-${k}`, {author: who === 'au'}); o[`${who} ${k}`] = {primary: r.primary, boxes: r.boxes, errs: r.errs}; } }
            fact('files', o);
        });

        // ------------------------------------------------------------------ every state
        if (!isOPS) await part('states', async () => {
            const every = ['Q', 'XN', 'DR', 'B', 'BR', 'R', ...(isOMP ? ['I'] : []), 'C', 'P', 'PC', 'PU', ...(isOJS ? ['SC'] : []), 'DV'];
            for (const [who, ks] of [['mgr', every], ['se', ['B', 'R', 'C', 'P', 'PU', 'DV']], ['rec', ['B', 'R', 'C']], ['fc', ['B', 'R', 'C', 'P']], ...(isOJS ? [['ge', ['R', 'C']]] : [])]) {
                await as(who); const o = {};
                for (const k of ks.filter((x) => S[x] && S[x].id)) o[k] = await stage(k, `states-${who}-${k}`);
                fact(`states:${who}`, o);
            }
            // control: the Production entry of a submission in Production
            await as('mgr'); fact('states:control', {P: brief(await door(ed(S.P.id, 'workflow_5'), 'states-mgr-P-production'))});
        });

        // ------------------------------------------------------------------ the Author
        if (!isOPS) await part('author', async () => {
            await as('au'); const o = {};
            for (const k of ['S', 'X', 'B', 'BR', 'R', ...(isOMP ? ['I'] : []), 'C', 'P', 'PC', 'PU', 'DV'].filter((x) => S[x] && S[x].id)) o[k] = await stage(k, `author-${k}`, {author: true});
            fact('author', o);
        });

        // ------------------------------------------------------------------ the old author-dashboard address
        await part('old', async () => {
            const o = {};
            const go = async (who, k) => { const r = await door(`/authorDashboard/submission/${S[k].id}`, `old-${who}-${k}`); const x = brief(r); x.pageH1 = r.h1; x.body = r.panel ? undefined : flat(await page.locator('body').innerText().catch(() => ''), 300); if (r.others && r.others.length && await pressOk()) x.afterOk = brief(await read(`old-${who}-${k}-ok`)); o[`${who} ${k}`] = x; };
            await as('au'); for (const k of isOPS ? ['Q', 'X', 'PU', 'A2'] : ['Q', 'X', 'R', ...(isOMP ? ['I'] : []), 'C', 'A2']) await go('au', k);
            await as('mgr'); await go('mgr', 'Q');
            await as('ma'); await go('ma', 'Q'); await go('ma', 'MA');
            await as('se'); await go('se', 'S');
            fact('old', o);
        });

        // ------------------------------------------------------------------ the refusal on the publication pages
        if (!isOPS) await part('pub', async () => {
            await as('mgr'); const o = {};
            const W = isOJS ? 'Schedule For Publication' : 'Publish';
            for (const k of ['PB', 'XN']) {
                const x = {}; await door(ed(S[k].id), `pub-${k}-landing`); const m = await entry('Title & Abstract'); x.page = brief(await read(`pub-${k}-title`, m));
                const press = async (label) => {
                    const b = panel().locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: W, exact: true}); await loc(page, `publication page: "${W}"`, b);
                    const mm = marks(); await b.click({timeout: 8000}); await idle(page); await page.waitForTimeout(1800); await idle(page);
                    return brief(await read(label, mm));
                };
                x.first = await press(`pub-${k}-first`);
                const sel = page.getByRole('dialog').last().locator('select[name="issueId"]');
                if (await sel.count()) {
                    x.issues = await sel.locator('option').allInnerTexts();
                    await sel.selectOption(await sel.locator('option').evaluateAll((os) => (os.find((q) => /Vol\. 1 /.test(q.textContent)) || {}).value));
                    const mm = marks(); await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).click(); await idle(page); await page.waitForTimeout(2200); await idle(page);
                    x.issueSaved = brief(await read(`pub-${k}-issue`, mm));
                }
                x.db = sql(app, `select stage_id, status from submissions where submission_id=${S[k].id}`);
                o[k] = x;
            }
            fact('pub', o);
        });

        // ------------------------------------------------------------------ reviewer suggestions
        if (!isOPS) await part('sugg', async () => {
            const g = seed.g; const o = {};
            const {ReviewSettingsPage} = require('../../../pages/ReviewSettingsPages.js');
            const pick = (r) => ({actions: r.actions, secondary: r.secondary, primary: r.primary, errs: r.errs, bad: r.bad, noAccess: r.noAccess, others: r.others});
            const look = async (who, ks, tagged = '') => { for (const k of ks) { const r = await stage(k, `sugg${tagged}-${who}-${k}`, {author: who === 'au', ctx: g}); const i = await wfInfo(page); o[`${who} ${k}${tagged}`] = {...pick(r), text: i.secondaryText}; } };
            await as('mgr', g); await look('mgr', ['G', 'GN', 'GR', 'GX']);
            await as('se', g); await look('se', ['G', 'GN']);
            await as('fc', g); await look('fc', ['G']);
            await as('au', g); await look('au', ['G']);
            // the setting on screen: as seeded, left unsaved, saved off, saved on
            await as('mgr', g);
            const R = new ReviewSettingsPage(page, g);
            const box = () => page.getByRole('checkbox', {name: 'Allow authors to suggest potential reviewers at submission process'});
            await R.goto('Setup'); await idle(page);
            await loc(page, 'Settings > Workflow > Review > Setup: the suggestions box', box());
            o.box = {n: await box().count(), seeded: await box().isChecked(), headings: await R.setup.headings()};
            const m = marks(); await box().uncheck(); await R.openSideTab('Reviewer Guidance'); await R.openSideTab('Setup'); o.box.sideTabAndBack = await box().isChecked();
            await R.reloadAndOpen('Setup'); await idle(page); o.box.reloadUnsaved = await box().isChecked(); o.box.asked = alerts.slice(m.a);
            await box().uncheck(); await R.setup.save(); await read('sugg-box-off'); await R.reloadAndOpen('Setup'); await idle(page); o.box.offReloaded = await box().isChecked();
            await look('mgr', ['G'], '-off');
            await R.goto('Setup'); await idle(page); await box().check(); await R.setup.save(); await R.reloadAndOpen('Setup'); await idle(page); o.box.onReloaded = await box().isChecked();
            await look('mgr', ['G'], '-on');
            // a journal nobody set it on
            await as('mgr'); const T = new ReviewSettingsPage(page, t); await T.goto('Setup'); await idle(page); o.box.unsetContext = await box().isChecked(); await read('sugg-box-default');
            fact('sugg', o);
        });

        // ------------------------------------------------------------------ the Funding Coordinator where suggestions are on
        if (!isOPS) await part('suggfc', async () => {
            const g = seed.g; const o = {};
            for (const who of ['fc', 'se']) {
                await as(who, g);
                for (const k of ['G', 'GN', 'GR']) {
                    const x = await stage(k, `suggfc-${who}-${k}`, {ctx: g}); x.okPressed = await pressOk();
                    if (x.okPressed) { const m = marks(); const r = await read(`suggfc-${who}-${k}-ok`); x.afterOk = {secondary: r.secondary, primary: r.primary, others: r.others}; await entry('Copyediting'); await entry('Submission'); const again = await read(`suggfc-${who}-${k}-again`, m); x.entryAgain = {others: again.others, bad: again.bad, secondary: again.secondary}; await pressOk(); }
                    o[`${who} ${k}`] = x;
                }
            }
            fact('suggfc', o);
        });

        await part('newctx', async () => {
            const o = {}; const path = tag(`u25sk1${RUN}n`);
            await signIn(page, 'admin'); await idle(page);
            await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); await page.waitForTimeout(800);
            await page.getByRole('link', {name: isOJS ? 'Create Journal' : isOMP ? 'Create Press' : 'Create Server', exact: true}).click();
            await page.locator('[id^="context-name-control"]').first().waitFor({timeout: 30000}); await idle(page); await page.waitForTimeout(600);
            const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first();
            await f.locator('[id^="context-name-control"]').first().fill(`K1 n ${path}`); await f.locator('[id^="context-acronym-control"]').first().fill('KON'); await f.locator('[id^="context-urlPath-control"]').fill(path);
            await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${path}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
            await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: 60000}).catch(() => null);
            await f.getByRole('button', {name: 'Save', exact: true}).click(); const a = await w; o.save = a && a.status(); await page.waitForTimeout(2500); await idle(page);
            await signIn(page, 'admin', {contextPath: path}); await idle(page);
            await page.goto(at('/management/settings/workflow', path)); await idle(page); await page.waitForTimeout(800);
            o.tabs = await page.getByRole('tab').allInnerTexts();
            const rv = page.getByRole('tab', {name: 'Review', exact: true});
            if (await rv.count()) {
                await rv.first().click(); await idle(page); await page.waitForTimeout(600);
                const box = page.getByRole('checkbox', {name: 'Allow authors to suggest potential reviewers at submission process'});
                o.box = {n: await box.count(), checked: await box.first().isChecked().catch(() => null)};
            }
            await read('newctx-review');
            o.stored = sql(app, `select setting_value from ${app.contextTables.settings} where setting_name='reviewerSuggestionEnabled' and ${app.contextTables.id}=(select ${app.contextTables.id} from ${app.contextTables.table} where path='${path}')`);
            fact('newctx', o);
        });

        // ------------------------------------------------------------------ every control of the two columns, pressed once
        if (!isOPS) await part('controls', async () => {
            const jobs = [['mgr', 'S', false], ['mgr', 'X', false], ['se', 'S', false], ['fc', 'S', false], ['au', 'S', true], ['au', 'C', true]];
            const sel = '[data-cy="workflow-action-items"] button, [data-cy="workflow-primary-items"] button, [data-cy="workflow-primary-items"] a[href], [data-cy="workflow-secondary-items"] button, [data-cy="workflow-secondary-items"] a[href]';
            for (const [who, k, author] of jobs) {
                await as(who); const o = {};
                const open = () => stage(k, `controls-${who}-${k}`, {author});
                await open();
                const names = await page.locator(sel).evaluateAll((els) => els.map((e, i) => ({i, v: e.getClientRects().length > 0, n: (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 80), d: !!e.disabled})).filter((x) => x.v));
                o.offered = names.map((x) => `${x.n}${x.d ? ' (disabled)' : ''}`);
                // one "More Actions" of the participants stands for the rest
                let more = 0;
                // a control is found again by its name and its place among its namesakes: "Add discussion" opened once leaves a row
                // behind, which moves the ones after it
                for (const [n, x] of names.entries()) x.nth = names.slice(0, n).filter((y) => y.n === x.n).length;
                for (const x of names) {
                    if (x.d) continue;
                    if (/More Actions/.test(x.n) && ++more > 3) continue;
                    const m = marks(); const popups = []; const onPop = (p) => popups.push(rel(p.url())); page.context().on('page', onPop);
                    const label = `controls-${who}-${k}-${x.i}`;
                    try {
                        const at0 = await page.locator(sel).evaluateAll((els, want) => { const same = els.map((e, i) => [e, i]).filter(([e]) => e.getClientRects().length > 0 && (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 80) === want.n); return (same[want.nth] || [null, -1])[1]; }, {n: x.n, nth: x.nth});
                        await page.locator(sel).nth(at0).click({timeout: 8000}); await idle(page); await page.waitForTimeout(1500); await idle(page);
                        const r = await read(label, m);
                        const menu = await page.locator('[role=menu]:visible [role=menuitem]').allInnerTexts();
                        o[`${x.i} ${x.n}`] = {url: r.url, h1: r.panel ? undefined : r.h1, menu: menu.length ? menu.map((y) => flat(y)) : undefined, others: r.others && r.others.map((y) => flat(y, 260)), notices: r.notices, downloads: r.downloads, popups: popups.length ? popups : undefined, alerts: r.alerts, errs: r.errs, bad: r.bad};
                    } catch (e) { o[`${x.i} ${x.n}`] = {FAILED: String(e.message).split('\n')[0].slice(0, 200)}; }
                    page.context().off('page', onPop);
                    for (const p of page.context().pages()) if (p !== page) await p.close().catch(() => {});
                    await page.goto('about:blank').catch(() => {}); await open();
                }
                // "Add discussion" left with a subject typed: the caret in the box, then out of it
                if (who === 'mgr' && k === 'S') {
                    o.leave = {};
                    for (const caret of ['in', 'out']) {
                        await open(); const m = marks();
                        await page.locator('[data-cy="workflow-primary-items"]').getByText('Add discussion', {exact: true}).first().click(); await idle(page); await page.waitForTimeout(1500);
                        const sub = page.locator('input[name^="subject"], input[id^="subject"]').last(); await sub.waitFor({timeout: 15000}); await sub.click(); await sub.pressSequentially('left behind');
                        const win = page.getByRole('dialog').last();
                        if (caret === 'out') await win.getByRole('heading').first().click();
                        await win.getByRole('button', {name: 'Close', exact: true}).first().click(); await idle(page); await page.waitForTimeout(1200);
                        const r = await read(`controls-leave-${caret}`, m); o.leave[caret] = {asked: r.alerts, others: r.others, primary: r.primary, notices: r.notices};
                    }
                }
                fact(`controls:${who}:${k}`, o);
            }
        });

        // ------------------------------------------------------------------ Settings > Users & Roles > "Roles"
        if (!isOPS) await part('rolestab', async () => {
            const o = {}; const stages = isOMP ? ['Submission', 'Internal Review', 'External Review', 'Copyediting', 'Production'] : ['Submission', 'Review', 'Copyediting', 'Production'];
            const {RolesTab} = require('../../../pages/RolesConfigurationPages.js');
            await as('ce'); o.before = await stage('S', 'rolestab-ce-before');
            await as('mgr'); const T = new RolesTab(page, t, {stages}); await T.goto(); o.columns = await T.columns(); o.paging = await T.pagingLine();
            const names = await T.rowNames(); o.rows = {};
            for (const n of names) o.rows[n] = {level: flat(await T.level(n).first().innerText().catch(() => null)), boxes: Object.entries(await T.boxStates(n)).map(([s, b]) => `${s}:${b ? (b.checked ? 'x' : '-') + (b.disabled ? 'g' : '') : '?'}`).join(' ')};
            o.guestEditorListed = names.some((n) => /guest editor/i.test(n));
            await read('rolestab-list');
            const m = marks(); const a = await T.pressStageBox('Copyeditor', 'Submission'); o.ticked = {status: a.status(), alerts: alerts.slice(m.a)}; await T.reload(); o.afterReload = await T.boxStates('Copyeditor');
            await as('ce'); o.after = await stage('S', 'rolestab-ce-after');
            await as('mgr'); await T.goto(); await T.pressStageBox('Copyeditor', 'Submission'); await T.reload(); o.untickedAgain = await T.boxStates('Copyeditor');
            await as('ce'); o.afterUntick = await stage('S', 'rolestab-ce-unticked');
            fact('rolestab', o);
        });

        // ------------------------------------------------------------------ the recommend-only editor on a declined submission
        if (!isOPS) await part('recdecl', async () => {
            const o = {};
            const r0 = await app.api.createSubmission({tag: `${t}XR${tag('x').slice(-4)}`, context: t, submitter: U.au, title: `XR k1 ${t}`, files: [{file: 'article.pdf'}], decisions: ['initialDecline'], participants: [{username: U.rec, role: 'sectionEditor', recommendOnly: true}]});
            S.XR = {id: r0.submissionId, pub: r0.publicationId};
            const db = () => ({submission: sql(app, `select stage_id, status from submissions where submission_id=${S.XR.id}`), decisions: sql(app, `select decision, stage_id from edit_decisions where submission_id=${S.XR.id} order by edit_decision_id`).split('\n'), rounds: sql(app, `select count(*) from review_rounds where submission_id=${S.XR.id}`)});
            o.before = db(); const since = new Date();
            await as('rec'); const a = await stage('XR', 'recdecl-1-stage'); o.offered = a.actions; o.header = (await wfInfo(page)).header;
            const b = panel().locator('[data-cy="workflow-action-items"]').getByRole('button', {name: isOMP ? 'Send to Internal Review' : 'Send for Review', exact: true});
            await loc(page, 'declined submission, recommend-only editor: the send-to-review button', b);
            const m = marks(); await b.click(); await idle(page); await page.waitForTimeout(2500); await idle(page);
            const p1 = await read('recdecl-2-pressed', m); o.pressed = {url: p1.url, h1: p1.h1, others: p1.others, bad: p1.bad, errs: p1.errs};
            o.steps = [];
            for (let i = 0; i < 6; i++) {
                if (await page.locator('[role=dialog]:visible').filter({hasText: /^\s*Error/}).count()) break;
                await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'detached', timeout: 10000}).catch(() => {});
                const rec = page.getByRole('button', {name: 'Record Decision', exact: true}); const cont = page.getByRole('button', {name: 'Continue', exact: true});
                const n = (await rec.count()) ? rec : (await cont.count()) ? cont : null;
                if (!n) break;
                o.steps.push(`${flat(await page.locator('h1').first().innerText(), 80)} / ${flat(await n.first().innerText(), 40)}`);
                await n.first().click(); await idle(page); await page.waitForTimeout(2000); await idle(page);
            }
            const p2 = await read('recdecl-3-end', m); o.end = {url: p2.url, h1: p2.h1, others: p2.others, dialog: flat(await page.locator('[role=dialog]:visible').last().innerText().catch(() => null), 400), notices: p2.notices, bad: p2.bad, errs: p2.errs};
            o.after = db();
            const c = await stage('XR', 'recdecl-4-reopened'); o.reopened = {...c, header: (await wfInfo(page)).header};
            await as('mgr'); const d = await stage('XR', 'recdecl-5-mgr'); o.mgr = {...d, header: (await wfInfo(page)).header};
            // where the submission opens now, for the manager and for its Author, and the email the Author got
            const e = await door(ed(S.XR.id), 'recdecl-6-mgr-landing'); o.mgrLanding = {...brief(e), header: e.header, text: flat(e.primaryText, 500)};
            await as('au'); const f = await door(my(S.XR.id), 'recdecl-7-au-landing'); o.auLanding = {...brief(f), header: f.header, text: flat(f.primaryText, 500)};
            o.mail = await app.mail.find({to: `${U.au}@mail.test`, since}).then((x) => { const y = Array.isArray(x) ? x : [x]; return y.map((z) => z && (z.Subject || z.subject)); }).catch((err) => String(err.message).slice(0, 200));
            fact('recdecl', o);
        });

        // ------------------------------------------------------------------ a preprint server
        if (isOPS) await part('ops', async () => {
            for (const who of ['mgr', 'admin', 'se', 'rec', 'ebm', 'au']) {
                await as(who); const o = {}; const author = who === 'au';
                for (const k of ['S', 'X', 'PU']) {
                    const x = {}; const r = await door((author ? my : ed)(S[k].id), `ops-${who}-${k}-landing`); x.landing = brief(r); if (r.others && r.others.length) await pressOk();
                    x.entries = {};
                    for (const e of [...new Set((r.menu || []).map((n) => n.replace(/ \[(stripe|sel)\]/g, '')))].filter((n) => !/^(Workflow|Publication|Preprint)$/.test(n))) {
                        const m = await entry(e); const q = await read(`ops-${who}-${k}-${e.replace(/\W+/g, '')}`, m || marks());
                        x.entries[e] = {head: q.heading, actions: q.actions, right: q.right, primary: (q.primary || []).filter((y) => /^#/.test(y)), secondary: q.secondary, others: q.others && q.others.length ? q.others : undefined, errs: q.errs, bad: q.bad}; if (q.others && q.others.length) await pressOk();
                    }
                    // the stage addresses a journal has, typed here
                    x.typed = {};
                    for (const key of ['workflow_1', 'workflow_3', 'workflow_4']) { const q = await door((author ? my : ed)(S[k].id, key), `ops-${who}-${k}-${key}`); x.typed[key] = {url: q.url, head: q.heading, actions: q.actions, primary: q.primary, secondary: q.secondary, boxes: brief(q).boxes, others: q.others && q.others.length ? q.others : undefined, noAccess: q.noAccess || undefined, errs: q.errs, bad: q.bad}; }
                    o[k] = x;
                }
                fact(`ops:${who}`, o);
            }
        });
    } finally {
        record('k1-facts', {[`errs:${PARTS.join('+')}`]: errs, [`bad500:${PARTS.join('+')}`]: bad.filter((x) => /^5/.test(x)), [`alerts:${PARTS.join('+')}`]: alerts}, {merge: true});
        await close();
    }
});
