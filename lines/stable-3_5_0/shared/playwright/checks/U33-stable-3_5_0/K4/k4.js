// U33 on stable-3_5_0, claim check chunk K4: the preprint server's decisions on "Production" ("Decline Submission", "Revert
// Decline", "Delete") and the same entry on a journal and a press as the control.
// Spec: lines/stable-3_5_0/docs/specs/U33-production-stage.md, Rules 9-11, Side effects "On Decline Submission", "On Revert
// Decline", "On Delete", register OPS1, OPS2, OPS3, retired A4 and OMP3, the reference tables; notes h, i, o, t7, t8, f-ops1 to f-ops3.
//
// PART= one or more of (comma separated, default all, this order). `seed` writes outFile('k4-seed.json'), which every other
// part reads: a part run alone needs a seed of the same PROBE_RUN, and a second run needs a new seed.
//  OPS
//   seed      one scratch server, a user per role, a preprint per question
//   queued    Rule 1's buttons before a decline, OPS1 ("Galleys"), as manager, Moderator, recommend-only Moderator, admin, author
//   decline   Rule 9 as the manager: the wizard, the closing window, the entry as each level, the lists, the log, the two authors' mail
//   post3     OPS3 (after `decline`): "Post the preprint" pressed on the declined preprint as each level
//   revert    Rule 10 as the Moderator (after `decline`), the same reads
//   skip      both decisions with "Skip this email": the Moderator declines, the manager reverts
//   noauthor  both decisions on a preprint whose only author was taken off the participants
//   leave     the ways out of each decision's page: "Cancel" with the caret in and out of the changed box, "Keep Working", reload,
//             the breadcrumb, the browser's Back; the preprint read after each
//   delete    Rule 11: "Delete" left by "Cancel" and Escape, confirmed by the manager and by the admin; the database before and after
//   mixed     "Delete" for a manager assigned as Moderator, as manager, and as the author, who presses the three buttons too
//   posting   OPS3: "Post" pressed on the declined preprint's "Title & Abstract"
//   posted    a posted preprint's entry: none of the three decisions
//   emails    OPS2: Settings > Workflow > Emails, the two templates, on the scratch server and on publicknowledge (read only)
//  OJS, OMP
//   seed, control   the three buttons absent on "Production" (live, sent back, declined, not begun: A4), as each level; the author
//   french    OMP3: the entry in French, before and after publishing
//   proof     the legacy "Select Files" grid: {OMP} on "Publication Formats"; {OJS} the "Galleys" page without it (OPS: in `queued`)
//
// Run (each app twice, PROBE_RUN=s1 then s2; about 3 minutes on OJS and OMP, 15 on OPS):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U33-stable-3_5_0 PROBE_AGENT=ccK4 bin/app-lock.sh shared ops -- \
//     node bin/probe.js ops lines/stable-3_5_0/shared/playwright/checks/U33-stable-3_5_0/K4/k4.js
// Facts: k4-facts-<run>-<app>.json; parts that stopped: k4-summary-<run>-<app>.json; each screen k4-<label>-<run>-<app>.json / .png.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 500));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+(\/index\.php)?/, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The workflow panel as data. */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => txt(d).slice(0, 900));
    if (!root) return {panel: false, url: location.href, others, body: txt(document.body).slice(0, 300)};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`);
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => txt(b) || b.getAttribute('aria-label')).filter(Boolean) : null);
    const [prim, sec, act, cl, cr] = ['primary-items', 'secondary-items', 'action-items', 'controls-left', 'controls-right'].map(q);
    const boxes = prim ? [...prim.querySelectorAll('h3')].filter((h) => vis(h) && h.nextElementSibling && h.nextElementSibling.tagName === 'P').map((h) => `${txt(h)} | ${txt(h.nextElementSibling)}`) : [];
    const cls = (l) => { const b = act && [...act.querySelectorAll('button')].find((x) => txt(x) === l); return b ? b.className.replace(/\s+/g, ' ').match(/\b(?:bg|text|border)-[a-z-]+/g) : undefined; };
    return {panel: true, url: location.href, header: txt(header), headerButtons: btns(header), heading: txt(root.querySelector('.pkp-modal-scroll-container h2')), boxes, primary: prim ? txt(prim).slice(0, 700) : null,
        headings: prim ? [...prim.querySelectorAll('h2,h3,h4')].filter(vis).map(txt) : null, tables: prim ? [...prim.querySelectorAll('table')].filter(vis).length : 0,
        actions: btns(act), look: act ? Object.fromEntries((btns(act) || []).map((l) => [l, cls(l)])) : null, left: txt(cl), right: btns(cr), side: sec ? txt(sec).slice(0, 400) : null, primaryButtons: btns(prim),
        menu: [...root.querySelectorAll('nav a')].filter(vis).map(txt), current: [...root.querySelectorAll('nav a')].filter((a) => vis(a) && (a.getAttribute('aria-current') || /border-selection|current|active/i.test(a.className))).map(txt), others,
        changeDecision: /Change decision/i.test(root.innerText)};
}).catch((e) => ({error: String(e.message)}));

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const ALL = isOPS ? ['seed', 'queued', 'decline', 'post3', 'revert', 'skip', 'noauthor', 'leave', 'delete', 'mixed', 'posting', 'posted', 'emails'] : ['seed', 'control', 'french', 'proof'];
    const PARTS = process.env.PART ? process.env.PART.split(',') : ALL; const on = (p) => PARTS.includes(p) && ALL.includes(p);
    const seedFile = outFile('k4-seed.json'); const facts = {}; const parts = {};
    async function sect(name, fn) {
        const t0 = Date.now(); const o = {};
        try { await fn(o); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 6).join(' | ')}; console.log(`[${name} FAILED]`, parts[name].error); }
        facts[name] = o; console.log(`[k4 ${RUN}] ${app.name} ${name}`, JSON.stringify(parts[name]).slice(0, 200));
        record('k4-facts', facts, {merge: true}); record('k4-summary', parts, {merge: true});
    }
    const PEOPLE = {mgr: [['manager'], 'Mira', 'Manager'], mod: [['sectionEditor'], 'Mo', isOPS ? 'Moderator' : 'Section'], rec: [['sectionEditor'], 'Rec', 'Recommender'], au: [['author'], 'Ava', 'Author'],
        ...(isOPS ? {au2: [['author'], 'Abe', 'Coauthor'], mgm: [['manager', 'sectionEditor'], 'Mel', 'Managermod'], mga: [['manager', 'author'], 'Max', 'Managerau'], mgp: [['manager'], 'Pia', 'Managerpart']} : {})};
    const name = (k) => `${PEOPLE[k][1]} ${PEOPLE[k][2]}`;

    if (on('seed')) await sect('seed', async (o) => {
        const t = tag('u33v4'); const S = {t, subs: {}};
        const ctx = await app.api.createContext({tag: t, context: {name: `K4 ${t}`, acronym: 'K4AC', contactName: 'K4 Contact', contactEmail: `${t}pc@mail.test`, ...(isOPS ? {} : {supportedLocales: ['en', 'fr_CA']})},
            users: Object.entries(PEOPLE).map(([k, [roles, g, f]]) => ({username: `${t}${k}`, roles, givenName: g, familyName: f})),
            ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {}), ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {})});
        S.path = ctx.path || t;
        const P = (...ks) => ks.map((k) => ({username: `${t}${k}`, role: k === 'mgm' ? 'sectionEditor' : k === 'mga' ? 'author' : PEOPLE[k][0][0], ...(k === 'rec' ? {recommendOnly: true} : {})}));
        const prod = ['skipExternalReview', 'sendToProduction']; const galley = {galleys: [{label: 'PDF', locale: 'en', file: isOPS ? 'preprint.pdf' : 'article.pdf'}]};
        const specs = isOPS ? {main: {participants: P('mod', 'rec', 'au2')}, skip: {participants: P('mod')}, noau: {participants: P('mod')}, leave: {participants: P('mod')},
            del: {decisions: ['decline'], participants: P('mod'), ...galley}, dela: {decisions: ['decline'], participants: P('mod')}, mgm: {decisions: ['decline'], participants: P('mgm')}, mga: {decisions: ['decline'], participants: P('mod'), by: 'mga'}, mgaq: {participants: P('mod'), by: 'mga'}, mgp: {decisions: ['decline'], participants: P('mod', 'mgp')},
            post: {decisions: ['decline'], participants: P('mod'), ...galley}, posted: {published: true, participants: P('mod', 'rec')}}
            : {prod: {decisions: prod, participants: P('mod', 'rec'), ...(isOMP ? {publicationFormats: [{name: 'PDF', file: 'article.pdf'}]} : galley)}, back: {decisions: [...prod, 'backFromProduction'], participants: P('mod')}, cop: {decisions: ['skipExternalReview'], participants: P('mod')}, rev: {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: []}], participants: P('mod')}, subm: {participants: P('mod')},
                dsub: {decisions: ['initialDecline'], participants: P('mod')}, drev: {decisions: ['sendExternalReview', 'decline'], reviewRounds: [{reviewers: []}], participants: P('mod')}, publ: {decisions: prod, published: true, participants: P('mod'), ...(isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {})}, bare: {decisions: prod, participants: P('mod')}};
        for (const [k, {by, ...spec}] of Object.entries(specs)) {
            const title = `${k} k4 ${t}`;
            try { const r = await app.api.createSubmission({tag: `${t}${k}`, context: S.path, submitter: `${t}${by || 'au'}`, title, ...spec}); S.subs[k] = {id: r.submissionId, pub: r.publicationId, title}; } catch (e) { S.subs[k] = {error: String(e.message).slice(0, 500)}; console.log(`[seed ${k} FAILED]`, S.subs[k].error); }
        }
        fs.writeFileSync(seedFile, JSON.stringify(S, null, 2)); Object.assign(o, S);
        note(`K4 [${app.name}] ${RUN}: scratch context ${S.path}; ${Object.entries(S.subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
    });
    if (PARTS.length === 1 && on('seed')) return;
    const S = JSON.parse(fs.readFileSync(seedFile, 'utf8')); const u = (k) => (k === 'admin' ? 'admin' : `${S.t}${k}`); const mailOf = (k) => `${u(k)}@mail.test`;
    let lang = 'en'; const at = (p, c = S.path) => app.url(`/index.php/${c}/${lang}${p}`);
    const wf = (k, key = 'workflow_5', view = 'editorial') => at(`/dashboard/${view}?workflowSubmissionId=${S.subs[k].id}${key ? `&workflowMenuKey=${key}` : ''}`);
    const {page, close} = await launch(app);
    const errs = []; const bad = []; const asked = [];
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 260)); });
    page.on('pageerror', (e) => errs.push(`pageerror ${String(e.message).slice(0, 260)}`));
    page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 180)}`); });
    page.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 200)}`); await d.accept().catch(() => {}); });
    const marks = () => ({e: errs.length, b: bad.length, d: asked.length});
    const since = (m) => { const o = {}; if (errs.length > m.e) o.errors = errs.slice(m.e); if (bad.length > m.b) o.bad = bad.slice(m.b); if (asked.length > m.d) o.asked = asked.slice(m.d); return o; };
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`);
    const top = () => page.locator('[role="dialog"]:visible').last();
    const wait = async (ms = 700) => { await idle(page); await page.waitForTimeout(ms); await idle(page); };
    let who = null; const as = async (k) => { await signIn(page, u(k), {contextPath: S.path}); await idle(page); who = k; };
    async function settle() {
        await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 30000}).catch(() => {});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 15000}).catch(() => {});
        await wait(900);
    }
    const slim = (i) => { const o = {url: rel(i.url || '')}; for (const k of ['header', 'heading', 'boxes', 'headings', 'tables', 'actions', 'look', 'left', 'right', 'side', 'menu', 'current']) if (i[k] != null && !(Array.isArray(i[k]) && !i[k].length)) o[k] = i[k]; if (i.changeDecision) o.changeDecision = true; if (!i.panel) o.noPanel = i.body; if (i.others && i.others.length) o.others = i.others; return o; };
    async function snap(label, m = marks()) {
        const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)})); const i = await wfInfo(page);
        record(`k4-${label}`, {...s, info: i, who}); await shot(page, `k4-${label}`).catch(() => {});
        return {...slim(i), ...(s.notices && s.notices.length ? {notices: s.notices} : {}), ...since(m)};
    }
    async function open(k, label, key = 'workflow_5', view = 'editorial') { const m = marks(); await page.goto('about:blank'); await page.goto(wf(k, key, view)); await settle(); return snap(label, m); }
    async function press(entry, label) {
        const l = panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${esc(entry)}\\s*$`)}).last(); if (!(await l.count())) return {missing: entry, menu: (await wfInfo(page)).menu};
        const m = marks(); await l.click({timeout: 10000}); await wait(900); return snap(label, m);
    }
    async function action(n, label) { const b = region('action-items').getByRole('button', {name: n, exact: true}); if (!(await b.count())) return {absent: n, actions: (await wfInfo(page)).actions}; await loc(page, `Production: "${n}"`, b); const m = marks(); await b.click({timeout: 10000}); await wait(1500); return snap(label, m); }
    /** The landing (no entry named in the address) and the "Production" entry pressed from there. */
    async function both(k, w, label) { await as(w); const landing = await open(k, `${label}-${w}-landing`, null); return {landing, production: await press('Production', `${label}-${w}-production`)}; }

    // --- the decision page
    const main = () => page.getByRole('main'); const btn = (n) => main().locator('button:visible').filter({hasText: new RegExp(`^\\s*${esc(n)}\\s*$`)}).first();
    const subjectBox = () => main().locator('input[id*="subject" i]').first();
    async function readWizard(label) {
        await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'hidden', timeout: 20000}).catch(() => {}); await wait(700); const m = marks(); const s = await screen(page); record(`k4-${label}`, {...s, who}); await shot(page, `k4-${label}`).catch(() => {});
        return {url: rel(page.url()), headings: (await main().locator('h1:visible,h2:visible,h3:visible').allInnerTexts()).map((x) => flat(x, 120)), steps: (await main().locator('[class*="pkpSteps__step"]:visible').allInnerTexts()).map((x) => flat(x, 80)), buttons: (await main().locator('button:visible').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean),
            subject: (await subjectBox().count()) ? await subjectBox().inputValue() : null, text: flat(await main().innerText(), 1400), ...since(m)};
    }
    async function toDecision(button) { const b = region('action-items').getByRole('button', {name: button, exact: true}); await loc(page, `the decision button "${button}"`, b); await b.click(); await page.waitForURL(/decision/, {timeout: 30000}).catch(() => {}); await wait(1200); }
    async function decide(button, label, {skip} = {}) {
        const o = {steps: []}; await toDecision(button);
        for (let i = 0; i < 6; i++) {
            const r = await readWizard(`${label}-step${i}`); o.steps.push(r);
            if (skip && await btn('Skip this email').count()) { await btn('Skip this email').click(); await wait(900); r.afterSkip = await readWizard(`${label}-step${i}-skipped`); }
            if (await btn('Record Decision').count()) { const m = marks(); await loc(page, 'the decision page: "Record Decision"', btn('Record Decision')); await btn('Record Decision').click(); await page.locator('[role="dialog"]:visible').first().waitFor({timeout: 30000}).catch(() => {}); await wait(1000); Object.assign(o, since(m)); break; }
            if (!(await btn('Continue').count())) { o.stuck = true; break; } await btn('Continue').click(); await wait(900);
        }
        o.done = flat(await top().innerText().catch(() => null), 500); o.doneButtons = (await top().locator('a:visible, button:visible').allInnerTexts().catch(() => [])).map((x) => flat(x)); await snap(`${label}-done`);
        const out = top().getByRole('link', {name: 'View Submission Summary', exact: true}); if (await out.count()) { const m = marks(); await out.click(); await settle(); o.landed = await snap(`${label}-landed`, m); }
        return o;
    }
    async function mails(k, from) { await page.waitForTimeout(2500); const r = await app.mail._search({to: mailOf(k)}); const out = []; for (const x of (r.messages || []).filter((y) => new Date(y.Created) >= new Date(from))) { const f = await app.mail.fullMessage(x.ID); out.push({from: f.From && `${f.From.Name} <${f.From.Address}>`, to: (f.To || []).map((y) => y.Address), subject: f.Subject, text: flat(String(f.Text).replace(/validate=\S+/g, 'validate=…'), 900)}); } return out; }
    async function log(k, label) { await open(k, `${label}-prelog`); await panel().getByRole('button', {name: 'Activity Log', exact: true}).first().click(); await wait(2000); await snap(`${label}-log`); return (await page.locator('[role="dialog"] tr.gridRow').allInnerTexts()).map((x) => flat(x, 200)); }
    /** A submissions list: the heading, the sidebar's views, the row of `k`. */
    async function list(view, k, label) {
        const m = marks(); await page.goto('about:blank'); await page.goto(at(`/dashboard/editorial${view ? `?currentViewId=${view}` : ''}`)); await wait(1500); await snap(label, m);
        return {url: rel(page.url()), heading: flat(await page.locator('main h1, h1').first().innerText().catch(() => null), 100), views: (await page.locator('nav a:visible, nav button:visible').allInnerTexts()).map((x) => flat(x, 60)).filter((x) => x && /\d|Assigned|Active|Declined|Posted|Needs|production/i.test(x)).slice(0, 30), row: flat(await page.locator('tbody tr').filter({hasText: S.subs[k].title}).first().innerText({timeout: 3000}).catch(() => null), 300), ...since(m)};
    }
    const PEEK = ['submissions', 'publications', 'submission_files', 'stage_assignments', 'edit_decisions', 'review_rounds'];
    const rows = (k) => { const id = S.subs[k].id; const o = {}; for (const t of PEEK) o[t] = sql(app, `select count(*) from ${t} where submission_id = ${id}`); for (const [n, q] of [['event_log', `event_log where assoc_type = 1048585 and assoc_id = ${id}`], ['email_log', `email_log where assoc_type = 1048585 and assoc_id = ${id}`], ['notifications', `notifications where assoc_type = 1048585 and assoc_id = ${id}`], ['queries', `queries where assoc_type = 1048585 and assoc_id = ${id}`], ['galleys', `publication_galleys where publication_id = ${S.subs[k].pub || 0}`]]) { try { o[n] = sql(app, `select count(*) from ${q}`); } catch (e) { o[n] = `ERR ${String(e.message).slice(0, 80)}`; } } return o; };
    const status = (k) => sql(app, `select status, stage_id from submissions where submission_id = ${S.subs[k].id}`);

    try {
        if (isOPS) {
            if (on('queued')) await sect('queued', async (o) => {
                for (const w of ['mgr', 'mod', 'rec', 'admin']) o[w] = await both('main', w, 'qu');
                await as('mgr'); await open('main', 'qu-mgr-g0'); o.galleysMgr = await press('Galleys', 'qu-mgr-galleys'); await as('mod'); await open('main', 'qu-mod-g0'); o.galleysMod = await press('Galleys', 'qu-mod-galleys');
                await as('mgr'); await open('del', 'qu-mgr-gf0'); o.galleysFile = await press('Galleys', 'qu-mgr-galleys-file'); const more = region('primary-items').locator('table tbody tr').filter({hasText: 'PDF'}).first().locator('button').last(); if (await more.count()) { await more.click(); await page.waitForTimeout(500); o.galleyMenu = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); }
                await as('au'); o.author = await open('main', 'qu-au-landing', null, 'mySubmissions'); o.authorDiscussions = await press('Discussions', 'qu-au-discussions');
            });
            if (on('decline')) await sect('decline', async (o) => {
                const from = Date.now() - 1000; await as('mgr'); o.listBefore = await list('declined', 'main', 'de-list-before'); await open('main', 'de-0'); o.decide = await decide('Decline Submission', 'de'); o.db = status('main');
                for (const w of ['mgr', 'mod', 'rec', 'admin']) o[w] = await both('main', w, 'de');
                await as('mgr'); o.lists = {mgr: await list('declined', 'main', 'de-list-mgr'), mgrActive: await list('active', 'main', 'de-list-mgr-active')}; const v = page.locator('tbody tr').filter({hasText: S.subs.main.title}); await list('declined', 'main', 'de-list-mgr-2'); await v.first().getByRole('button', {name: /View/}).first().click(); await settle(); o.fromView = await snap('de-from-view'); o.fromViewProduction = await press('Production', 'de-from-view-production');
                await as('admin'); o.lists.admin = await list('declined', 'main', 'de-list-admin'); await as('mod'); o.lists.mod = await list(null, 'main', 'de-list-mod'); o.lists.modTyped = await list('declined', 'main', 'de-list-mod-typed');
                await as('mgr'); o.log = await log('main', 'de'); o.mail = {}; for (const k of ['au', 'au2', 'mod', 'rec', 'mgr']) o.mail[k] = await mails(k, from);
            });
            if (on('post3')) await sect('post3', async (o) => { for (const w of ['mgr', 'admin', 'mod', 'rec']) { await as(w); await open('main', `p3-${w}-0`); o[w] = await action('Post the preprint', `p3-${w}-1`); o[w].left = flat(o[w].left, 200); } o.db = status('main'); });
            if (on('revert')) await sect('revert', async (o) => {
                const from = Date.now() - 1000; await as('mod'); await open('main', 're-0'); o.decide = await decide('Revert Decline', 're'); o.db = status('main');
                for (const w of ['mgr', 'mod', 'rec', 'admin']) o[w] = await both('main', w, 're');
                await as('mgr'); o.lists = {declined: await list('declined', 'main', 're-list-declined'), active: await list('active', 'main', 're-list-active')}; o.log = await log('main', 're'); o.mail = {}; for (const k of ['au', 'au2', 'mod', 'mgr']) o.mail[k] = await mails(k, from);
            });
            if (on('skip')) await sect('skip', async (o) => {
                const from = Date.now() - 1000; await as('mod'); await open('skip', 'sk-0'); o.decline = await decide('Decline Submission', 'sk-de', {skip: true}); o.dbDeclined = status('skip'); o.entry = await open('skip', 'sk-1'); await as('mgr'); await open('skip', 'sk-2'); o.revert = await decide('Revert Decline', 'sk-re', {skip: true}); o.dbReverted = status('skip'); o.log = await log('skip', 'sk'); o.mail = {au: await mails('au', from)};
            });
            if (on('noauthor')) await sect('noauthor', async (o) => {
                const from = Date.now() - 1000; await as('mgr'); await open('noau', 'na-0'); await panel().getByRole('button', {name: new RegExp(`^${esc(name('au'))}.*More Actions$`)}).first().click(); await page.waitForTimeout(500); await page.getByRole('menuitem', {name: 'Remove', exact: true}).click(); await wait(1200); o.asks = flat(await top().innerText(), 300); await top().getByRole('button', {name: 'OK', exact: true}).last().click(); await wait(2000);
                o.entry = await open('noau', 'na-1'); o.decline = await decide('Decline Submission', 'na-de'); o.dbDeclined = status('noau'); await open('noau', 'na-2'); o.revert = await decide('Revert Decline', 'na-re'); o.dbReverted = status('noau'); o.log = await log('noau', 'na'); o.mail = await mails('au', from);
            });
            if (on('leave')) await sect('leave', async (o) => {
                await as('mgr');
                for (const [n, button] of [['de', 'Decline Submission'], ['re', 'Revert Decline']]) {
                    if (n === 're') { await open('leave', 'le-mid'); o.between = await decide('Decline Submission', 'le-between', {skip: true}); }
                    const st = status('leave'); const x = {status: st}; o[n] = x;
                    const start = async (w, change) => { await open('leave', `le-${n}-${w}-0`); await toDecision(button); await readWizard(`le-${n}-${w}-1`); if (change) { await subjectBox().click(); await page.keyboard.press('End'); await page.keyboard.type(' changed'); if (change === 'out') { await main().locator('h1:visible, h2:visible').first().click(); await page.waitForTimeout(300); } } };
                    const now = async (w, m) => { await wait(1200); const s = await snap(`le-${n}-${w}`, m); return {url: s.url, window: s.others || null, panel: !!s.header, actions: s.actions, asked: s.asked, errors: s.errors, bad: s.bad, dialog: flat(await top().innerText({timeout: 1500}).catch(() => null), 200), subject: await subjectBox().inputValue({timeout: 1500}).catch(() => null), status: status('leave')}; };
                    for (const change of [null, 'in', 'out']) {
                        const w = `cancel-${change || 'untouched'}`; await start(w, change); let m = marks(); await btn('Cancel').click(); const r = {asks: await now(`${w}-asks`, m)}; x[w] = r;
                        const keep = page.getByRole('button', {name: 'Keep Working', exact: true}); if (await keep.count()) { m = marks(); await keep.click(); r.keep = await now(`${w}-keep`, m); m = marks(); await btn('Cancel').click(); await wait(600); await top().getByRole('button', {name: 'Cancel Decision', exact: true}).click(); await settle(); r.left = await now(`${w}-left`, m); }
                    }
                    for (const change of ['in', 'out']) {
                        await start(`reload-${change}`, change); let m = marks(); await page.reload(); x[`reload-${change}`] = await now(`reload-${change}`, m);
                        await start(`crumb-${change}`, change); m = marks(); await main().locator('nav a, .pkpBreadcrumbs a, ol a').first().click({timeout: 8000}); x[`crumb-${change}`] = await now(`crumb-${change}`, m);
                        await start(`back-${change}`, change); m = marks(); await page.goBack().catch(() => {}); await settle(); x[`back-${change}`] = await now(`back-${change}`, m);
                    }
                }
            });
            if (on('delete')) await sect('delete', async (o) => {
                for (const [k, w] of [['del', 'mgr'], ['dela', 'admin']]) {
                    const x = {}; o[w] = x; const from = Date.now() - 1000; await as('mod'); x.modEntry = (await open(k, `dl-${w}-mod`)).actions; await as(w); x.entry = await open(k, `dl-${w}-0`); x.before = rows(k);
                    x.dialog = (await action('Delete', `dl-${w}-1`)).others; x.dialogButtons = (await top().getByRole('button').allInnerTexts()).map((y) => flat(y)); await loc(page, 'the "Delete" dialog: "Cancel"', top().getByRole('button', {name: 'Cancel', exact: true})); await top().getByRole('button', {name: 'Cancel', exact: true}).click(); await wait(900); x.cancelled = await snap(`dl-${w}-2`);
                    await action('Delete', `dl-${w}-3`); await top().press('Escape').catch(() => {}); await wait(900); x.escaped = await snap(`dl-${w}-4`); x.kept = rows(k).submissions;
                    await open(k, `dl-${w}-5`); await action('Delete', `dl-${w}-6`); const m = marks(); await top().getByRole('button', {name: 'Confirm', exact: true}).click(); await wait(2500); x.confirmed = await snap(`dl-${w}-7`, m); x.after = rows(k); x.list = await list('declined', k, `dl-${w}-list`); x.address = await open(k, `dl-${w}-address`); x.mail = {}; for (const p of ['au', 'mod', 'mgr']) x.mail[p] = await mails(p, from);
                    await as('au'); await page.goto(at('/dashboard/mySubmissions')); await wait(1500); await snap(`dl-${w}-author-list`); x.authorRow = await page.locator('tbody tr').filter({hasText: S.subs[k].title}).count();
                }
            });
            if (on('mixed')) await sect('mixed', async (o) => { o.managerAsModerator = await both('mgm', 'mgm', 'mx'); o.managerAsAuthor = await both('mga', 'mga', 'mx-au'); await as('mga'); o.managerAsAuthorAddress = await open('mga', 'mx-au-address'); o.managerAsAuthorQueued = await open('mgaq', 'mx-au-queued'); await as('mgr'); o.otherManager = await open('mga', 'mx-other');
                o.assignedManager = await both('mgp', 'mgp', 'mx-mgp');
                await as('mgm'); await open('mgm', 'mx-mgm-post-0'); o.moderatorPost = await action('Post the preprint', 'mx-mgm-post-1');
                await as('mga'); await open('mga', 'mx-au-post-0'); o.authorPost = await action('Post the preprint', 'mx-au-post-1');
                for (const [k, b, w] of [['mga', 'Revert Decline', 'revert'], ['mgaq', 'Decline Submission', 'decline']]) { await open(k, `mx-au-${w}-0`); const m = marks(); await toDecision(b); const r = {page: await readWizard(`mx-au-${w}-1`), ...since(m)}; if (await btn('Record Decision').count()) { const n = marks(); await btn('Record Decision').click(); await wait(2500); r.recorded = await snap(`mx-au-${w}-2`, n); r.top = flat(await top().innerText({timeout: 1500}).catch(() => null), 300); } r.db = status(k); o[`author ${w}`] = r; }
            });
            if (on('posting')) await sect('posting', async (o) => {
                await as('mgr'); await open('post', 'po-0'); o.landing = await action('Post the preprint', 'po-1'); const b = region('controls-right').getByRole('button', {name: 'Post', exact: true}); if (!(await b.count())) { o.noPost = true; return; } const m = marks(); await b.click(); await wait(1800); o.window = await snap('po-2', m); o.text = flat(await top().innerText(), 700); o.buttons = (await top().locator('button:visible, a:visible').allInnerTexts()).map((x) => flat(x)); const c = top().getByRole('button', {name: 'Post', exact: true}); o.canConfirm = await c.count(); if (o.canConfirm && await c.isEnabled()) { const n = marks(); await c.click(); await wait(2500); o.after = await snap('po-3', n); } o.db = status('post'); o.reload = await open('post', 'po-4');
            });
            if (on('posted')) await sect('posted', async (o) => { for (const w of ['mgr', 'admin', 'mod', 'rec']) { await as(w); o[w] = await open('posted', `pd-${w}`); } });
            if (on('emails')) await sect('emails', async (o) => {
                for (const [c, w] of [[S.path, 'mgr'], ['publicknowledge', 'admin']]) {
                    await as(w); await page.goto('about:blank'); await page.goto(at('/management/settings/manageEmails', c)); await page.locator('.listPanel__item').first().waitFor({timeout: 30000}); await wait(700); const x = {items: (await page.locator('.listPanel__item').allInnerTexts()).map((y) => flat(y, 260)).filter((y) => /Declin|Reinstate|Revert/i.test(y))}; o[c === S.path ? 'scratch' : c] = x; await snap(`em-${w}-list`);
                    for (const n of ['Reinstate Submission Declined Without Review', 'Submission Declined']) { const e = page.locator('.listPanel__item').filter({hasText: n}).filter({hasText: n === 'Submission Declined' ? 'preprint has been declined' : 'reverted'}).getByRole('button', {name: /^Edit/}).first(); if (!(await e.count())) { x[n] = 'no Edit'; continue; } await e.click(); await wait(1200); x[n] = flat(await top().innerText(), 700); await snap(`em-${w}-${n.split(' ')[0]}`); await page.goto('about:blank'); await page.goto(at('/management/settings/manageEmails', c)); await page.locator('.listPanel__item').first().waitFor({timeout: 30000}); await wait(500); }
                }
                o.stored = sql(app, "select email_key, locale, name, subject from email_templates_default_data where email_key like '%DECLINE%' and locale = 'en'").split('\n');
            });
        } else {
            if (on('control')) await sect('control', async (o) => {
                for (const w of ['mgr', 'admin', 'mod']) { await as(w); o[w] = {}; for (const k of ['prod', 'back', 'cop', 'rev', 'subm', 'dsub', 'drev', 'publ']) { const s = await open(k, `ct-${w}-${k}`); o[w][k] = {url: s.url, header: s.header, heading: s.heading, headings: s.headings, boxes: s.boxes, actions: s.actions, side: flat(s.side, 160), changeDecision: s.changeDecision, others: s.others, errors: s.errors, bad: s.bad, noPanel: s.noPanel}; } }
                await as('rec'); o.rec = await open('prod', 'ct-rec-prod'); await as('au'); o.author = await open('prod', 'ct-au-landing', null, 'mySubmissions'); o.authorProduction = await press('Production', 'ct-au-production');
            });
            if (on('french')) await sect('french', async (o) => { lang = 'fr_CA'; for (const [w, k] of [['mod', 'bare'], ['mgr', 'bare'], ['mod', 'publ'], ['mgr', 'publ']]) { await as(w); o[`${w} ${k}`] = await open(k, `fr-${w}-${k}`); } await as('au'); o.author = await open('bare', 'fr-au-bare', 'workflow_5', 'mySubmissions'); lang = 'en'; await page.goto(at('/dashboard/mySubmissions')); await wait(500); });
            if (on('proof')) await sect('proof', async (o) => {
                for (const w of ['mgr', 'mod']) {
                    await as(w); await open('prod', `pf-${w}-0`); o[w] = {page: await press(isOMP ? 'Publication Formats' : 'Galleys', `pf-${w}-1`)}; await wait(1500); const link = region('primary-items').locator('a:visible, button:visible').filter({hasText: /Select Files/}); o[w].links = (await region('primary-items').locator('a, button').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean); o[w].selectFiles = await link.count();
                    if (await link.count()) { await loc(page, 'Publication Formats: "Select Files"', link.first()); const m = marks(); await link.first().click(); await page.locator('#manageProofFilesForm').waitFor({timeout: 20000}).catch(() => {}); await wait(1500); o[w].window = await snap(`pf-${w}-2`, m); o[w].text = flat(await top().innerText(), 900); o[w].form = await page.locator('#manageProofFilesForm').count(); }
                    if (isOJS) { const more = region('primary-items').locator('table tbody tr').filter({hasText: 'PDF'}).first().locator('button').last(); if (await more.count()) { await more.click(); await page.waitForTimeout(500); o[w].menu = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); } }
                }
            });
        }
    } finally { await close(); }
});
