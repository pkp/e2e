// U35 "Stage participants" on stable-3_5_0, claim check chunk K5: the automatic assignment and its email (Rule 12, Side
// effects "On an automatic assignment"), the settings behind it ("Editor Assigned (Auto)", "Editorial Assignments", the
// opt-out), the Cross-feature pointers, register OJS1 and OPS3, on OJS, OMP and OPS.
// Entry script. It reads no other script, only the version's page objects (EmailsPages.js, RolesConfigurationPages.js,
// StageParticipantsPages.js and each app's SubmissionWizardPage(s).js, for the upload). No assertions: every screen is
// saved with screen() as <part>-<name>-<run>-<app>.json (and .png), what a part read is in <part>-facts-<run>-<app>.json;
// a step that throws leaves a FAILED line and an entry in the part's `failed`, and the process still ends with 0.
//
// Re-run, twice (PROBE_RUN=s1, then s2), the version's probe servers up:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U35-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 PART=seed,prefs,ticks,auto \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U35-stable-3_5_0/K5/k5.js
// PART (comma separated; the default is every part, in this order). "seed" comes first in every run: it writes the state
// file k5-own-state-<run>-<app>.json, which the other parts read. "auto" needs "prefs" and "ticks" before it, "stage" the
// part "mailable" (both use context B, in this order).
//   seed      contexts A and B (the same people), R (the limited editor, the later stages), their drafts
//   prefs     the Notifications tab: the "has been submitted" row as installed, left unsaved, the opt-out saved, "Enable…" off
//   ticks     "Editorial Assignments" in a section's (series') window of A and B and in a category's window; the boxes saved
//   auto      A1 nobody on the draft (section and category ticked), A2 editors on the draft and nobody ticked, A0 nobody at
//             all, B1 both: who is on each stage's panel, who is emailed, the Activity Log, the email, its link, the Tasks
//   submitas  "Submit As": an Editor (manager) with the Author role in each of the two, an Editor alone, a Production
//             editor, a Section Editor, a Journal Manager
//   mailable  "Editor Assigned (Auto)" on "Manage Emails": found, left unsaved, changed; a submission after the change
//   stage     (OJS OMP) a role's Submission stage: Section Editor's taken off, Production editor's added; who is offered and emailed
//   limited   context R: both editor roles set to recommend only, "Permit submission metadata edit." off on one
//   metadata  after limited: "Title & Abstract" with the assignment's "Permissions" off (R2) and on (A2 of context A)
//   pointers  the dashboard's "Assign Editor", "Login As" / "Logout as", the Author's own view, a limited and an ordinary
//             editor's buttons and notice boxes on each stage
//   french    (OJS) the French letter and the French name of the button it names
//   fresh     a journal made on "Create Journal": its tab, its section's window, a submission (accounts enrolled by SQL)
// STEP=<regexp> beside one PART runs that part's matching steps alone, on a run already seeded.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql} = require('../../../probe');

const LINE = path.join(__dirname, '../../../../..');
const {ManageEmailsPage} = require(path.join(LINE, 'shared/playwright/pages/EmailsPages.js'));
const ALL = ['seed', 'prefs', 'ticks', 'auto', 'submitas', 'mailable', 'stage', 'limited', 'metadata', 'pointers', 'french', 'fresh'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const STEP = process.env.STEP ? new RegExp(process.env.STEP) : null; // only the steps of a part whose label matches, facts in <part>-facts-steps
const T = 45_000;
const log = (...a) => console.log(...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const REC = 'This role is only allowed to recommend a review decision and will require an authorised editor to record a final decision.';
const META = 'Permit submission metadata edit.';

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const {ParticipantsPanel} = require(path.join(LINE, 'shared/playwright/pages/StageParticipantsPages.js'));
    const {RolesTab} = require(path.join(LINE, 'shared/playwright/pages/RolesConfigurationPages.js'));
    const wizardPages = () => require(path.join(LINE, `apps/${app.name}/playwright/pages/${isOJS ? 'SubmissionWizardPage.js' : 'SubmissionWizardPages.js'}`));
    const STAGES = isOPS ? ['Production'] : isOMP ? ['Submission', 'Internal Review', 'External Review', 'Copyediting', 'Production'] : ['Submission', 'Review', 'Copyediting', 'Production'];
    const L = {se: isOMP ? 'Series editor' : isOPS ? 'Moderator' : 'Section editor', ed: isOMP ? 'Press editor' : isOPS ? 'Preprint Server manager' : 'Journal editor', pe: 'Production editor', fc: 'Funding coordinator', ge: 'Guest editor'};
    const EDKEY = isOPS ? 'manager' : 'editor'; // the manager-level editor role with a stage of its own
    const FIRSTSTAGE = isOPS ? 'workflow_5' : 'workflow_1';
    const MAILABLE = isOPS ? 'Moderator Assigned (Auto)' : 'Editor Assigned (Auto)';
    const ROW = isOJS ? /^A new article, / : isOMP ? /^A new monograph, / : /^A new preprint ?, /;
    const SECTION = isOPS ? 'Preprints' : isOMP ? 'Monographs' : 'Articles';
    const FORM = isOMP ? 'form#seriesForm' : 'form#sectionForm';
    const GRID = isOMP ? '#seriesGridContainer' : '#sectionsGridContainer';
    const sf = outFile('k5-own-state.json');
    const sc = fs.existsSync(sf) ? JSON.parse(fs.readFileSync(sf, 'utf8')) : {};
    const save = () => fs.writeFileSync(sf, JSON.stringify(sc, null, 2));

    // ------------------------------------------------------------------------------------------------ seed
    const PEOPLE = [['mgr', ['manager'], 'Mira', 'Manager'], ['au', ['author'], 'Ava', 'Author'], ['sea', ['sectionEditor'], 'Auto', 'Assigned'], ['dut', [EDKEY, 'sectionEditor'], 'Dot', 'Twice'],
        ['edt', [EDKEY], 'Ted', 'Ticked'], ['opt', ['sectionEditor'], 'Otto', 'Optout'], ['enf', ['sectionEditor'], 'Enid', 'Enableoff'], ['cat', ['sectionEditor'], 'Cat', 'Category'],
        ['se2', ['sectionEditor'], 'Sue', 'Second'], ['op2', ['sectionEditor'], 'Oona', 'Optpresent'], ['dual', [EDKEY, 'sectionEditor'], 'Dana', 'Dual'], ['ed2', [EDKEY], 'Eddie', 'Editor'],
        ['nw', ['sectionEditor'], 'Nell', 'Fresh'], ['ser', ['sectionEditor'], 'Rex', 'Recommender'], ['edau', [EDKEY, 'author'], 'Edna', 'Editorauthor'], ['seau', ['sectionEditor', 'author'], 'Sal', 'Sectionauthor'],
        ...(isOPS ? [] : [['pe', ['productionEditor'], 'Pat', 'Production'], ['fc', ['funding'], 'Fay', 'Funding'], ['fct', ['funding'], 'Flo', 'Fundticked'], ['edo', ['editor'], 'Olga', 'Editoronly'],
            ['peau', ['productionEditor', 'author'], 'Pia', 'Prodauthor'], ['mgau', ['manager', 'author'], 'Max', 'Managerauthor']]),
        ...(isOJS ? [['get', ['guestEditor'], 'Gil', 'Guestticked']] : [])];
    const NAME = Object.fromEntries(PEOPLE.map(([k, , g, f]) => [k, `${g} ${f}`]));
    async function ctx(key, extra = {}) {
        const x = tag(`u35k5${key.toLowerCase()}`);
        const {context = {}, ...rest} = extra;
        const c = await app.api.createContext({tag: x, context: {name: `U35 K5 ${key} ${x}`, acronym: 'UKF', contactName: 'K5 Contact', contactEmail: `${x}contact@mail.test`, ...context},
            ...(isOMP ? {series: [{path: 'mono', title: SECTION}, {path: 'bare', title: 'Bare'}]} : {sections: [{abbrev: 'ART', title: SECTION, ...(isOPS ? {wordCount: 0} : {})}, {abbrev: 'BAR', title: 'Bare', ...(isOPS ? {wordCount: 0} : {})}]}),
            users: PEOPLE.map(([k, roles, g, f]) => ({username: `${x}${k}`, roles, givenName: g, familyName: f})), ...rest});
        sc[key] = {path: c.path || x, id: c.contextId, x, name: `U35 K5 ${key} ${x}`, s: {}}; save();
        return sc[key];
    }
    const inSec = (which) => (isOMP ? {series: which === 'bare' ? 'bare' : 'mono'} : {section: which === 'bare' ? 'BAR' : 'ART'});
    async function sub(C, name, spec = {}) {
        const {people = [], ...rest} = spec;
        const title = `K5 ${name} ${C.x}`;
        const files = rest.submitted === false ? (isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]}) : {};
        const r = await app.api.createSubmission({tag: `${C.x}${name.toLowerCase()}`.slice(0, 32), context: C.path, submitter: `${C.x}au`, title, abstract: `Abstract of ${name} ${C.x}.`, ...files, ...rest,
            ...(people.length ? {participants: people.map(([k, role, o = {}]) => ({username: `${C.x}${k}`, role, ...o}))} : {})});
        C.s[name] = {id: r.submissionId, stage: r.stageId, rounds: r.reviewRounds || [], title}; save(); log(`[seed] ${name} #${r.submissionId} stage ${r.stageId}`);
        return C.s[name];
    }
    const PRESENT = [['ed2', EDKEY], ['dual', EDKEY], ['dual', 'sectionEditor'], ['se2', 'sectionEditor'], ['op2', 'sectionEditor'], ...(isOPS ? [] : [['pe', 'productionEditor'], ['fc', 'funding']])];
    if (PARTS.includes('seed') && !sc.R) {
        const withCat = {submitWithCategories: true, categories: [{path: 'cat1', title: 'Cat One'}]};
        const users = (k) => (isOPS ? {} : {}); void users;
        const A = await ctx('A', withCat);
        await sub(A, 'A1', {submitted: false, ...inSec()});
        await sub(A, 'A2', {submitted: false, ...inSec('bare'), people: PRESENT});
        await sub(A, 'A0', {submitted: false, ...inSec('bare')});
        const B = await ctx('B', withCat);
        await sub(B, 'B1', {submitted: false, ...inSec(), people: PRESENT});
        for (const n of ['B2', 'B3', 'B4']) await sub(B, n, {submitted: false, ...inSec()});
        const R = await ctx('R');
        await sub(R, 'R1', {submitted: false, ...inSec()}); await sub(R, 'R2', {submitted: false, ...inSec()});
        const two = [['se2', 'sectionEditor'], ['ser', 'sectionEditor', {recommendOnly: true}]];
        await sub(R, 'St', {...inSec('bare'), people: two});
        if (!isOPS) {
            await sub(R, 'Rv', {...inSec('bare'), decisions: ['sendExternalReview'], people: two});
            await sub(R, 'Cp', {...inSec('bare'), decisions: ['sendExternalReview', 'accept'], people: two});
            await sub(R, 'Pd', {...inSec('bare'), decisions: ['skipExternalReview', 'sendToProduction'], people: two});
        }
        record('seed', sc);
    }
    if (!sc.R) { log('[k5] no context; run the seed part first'); return; }

    // ------------------------------------------------------------------------------------------------ helpers
    const part = async (name, fn) => {
        if (!PARTS.includes(name)) return;
        const F = {part: STEP ? `${name} (steps ${process.env.STEP})` : name, startedAt: new Date().toISOString(), failed: {}};
        const file = `${name}-facts${STEP ? '-steps' : ''}`;
        const {page, close} = await launch(app);
        const asked = []; let answer = 'accept', who = null;
        page.on('dialog', async (d) => { asked.push({type: d.type(), message: d.message(), answer: d.type() === 'beforeunload' ? 'accept' : answer}); if (answer === 'accept' || d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {}); });
        const k = {
            page, F, asked, answer: (a) => { answer = a; },
            snap: async (label, read) => { let s; try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message)}; } record(`${name}-${label}`, {...s, ...(read === undefined ? {} : {read})}); await shot(page, `${name}-${label}`).catch(() => {}); return s; },
            step: async (label, f) => { if (STEP && !STEP.test(label)) return undefined; try { const v = await f(); if (v !== undefined) F[label] = v; log(`[${app.name} ${name}] ${label}:`, JSON.stringify(v === undefined ? 'done' : v).slice(0, 700)); return v; } catch (e) { log(`[${name} ${label} FAILED]`, flat(e.stack || e, 500)); F.failed[label] = String(e.stack || e).slice(0, 1500); await k.snap(`FAILED-${slug(label)}`).catch(() => {}); return null; } finally { record(file, F); } },
            as: async (C, u) => { const n = u === 'admin' ? 'admin' : `${C.x}${u}`, w = `${C.path}/${n}`; if (who === w) return; await signIn(page, n, {contextPath: C.path}); await idle(page); who = w; },
            forget: () => { who = null; },
        };
        try { await fn(k); } catch (e) { log(`[${name} FAILED]`, flat(e.stack || e, 500)); F.failed.part = String(e.stack || e).slice(0, 1500); } finally { F.asked = asked; F.endedAt = new Date().toISOString(); record(file, F); await close(); }
    };
    const url = (C, p) => app.url(`/index.php/${C.path}/en${p}`);
    const go = async (k, u) => { await k.page.goto('about:blank'); await k.page.goto(u, {waitUntil: 'domcontentloaded'}); await idle(k.page); };
    // {key: [subjects]} of what each person got since a moment
    const inbox = async (C, keys, since) => { await sleep(4000); const o = {}; for (const u of keys) o[u] = ((await app.mail._search({to: `${C.x}${u}@mail.test`})).messages || []).filter((m) => new Date(m.Created) >= since).map((m) => ({subject: m.Subject, id: m.ID})); return o; };
    const subjects = (m) => Object.fromEntries(Object.entries(m).map(([u, l]) => [u, l.map((x) => x.subject)]));
    const everybody = PEOPLE.map(([u]) => u);
    const wf = (page) => page.locator('[role="dialog"]:visible').first();
    const readWf = (page) => page.evaluate(() => {
        const vis = (e) => e.getClientRects().length > 0; const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        const sec = document.querySelector('[data-cy="workflow-secondary-items"]'), act = document.querySelector('[data-cy="workflow-action-items"]'), prim = document.querySelector('[data-cy="workflow-primary-items"]');
        const h = sec ? [...sec.querySelectorAll('h2,h3,h4')].filter(vis).find((x) => /^\s*participants\s*$/i.test(x.textContent)) : null;
        const root = (prim || act || sec || document.body).closest('[role=dialog]') || document.body;
        return {heading: [...root.querySelectorAll('h2')].filter(vis).map(t).join(' | '), panel: !!h, assign: h ? [...sec.querySelectorAll('button')].filter(vis).some((b) => /^\s*Assign\s*$/.test(b.innerText)) : false,
            rows: h ? [...sec.querySelectorAll('li')].filter(vis).map((l) => l.innerText.split('\n').map((s) => s.trim()).filter((s) => s && !/More Actions$/.test(s) && !/^[A-Z]{1,3}$/.test(s)).join(' / ')) : null,
            actions: act ? [...act.querySelectorAll('button, a')].filter(vis).map(t) : [], notices: [...root.querySelectorAll('h2,h3')].filter(vis).filter((x) => /^(Notification|Awaiting|Assign a|Status)/i.test(x.textContent.trim())).map((x) => `${t(x)} | ${t(x.nextElementSibling) || ''}`),
            dialogs: [...document.querySelectorAll('[role=dialog]')].filter(vis).filter((d) => d !== root).map((d) => t(d).slice(0, 300))};
    });
    async function open(k, C, s, key, label, view = 'editorial') {
        await go(k, url(C, `/dashboard/${view}?workflowSubmissionId=${s.id}${key ? `&workflowMenuKey=${key}` : ''}`));
        await wf(k.page).waitFor({timeout: T}).catch(() => {});
        await k.page.locator('[data-cy="workflow-secondary-items"] li').first().waitFor({timeout: 8000}).catch(() => {});
        await idle(k.page); await sleep(500);
        const r = await readWf(k.page); if (label) await k.snap(label, r); return r;
    }
    const panelOf = (k, C) => new ParticipantsPanel(k.page, C.path, {});
    // Every stage entry pressed in the workflow's menu, reached or not.
    async function everyStage(k, C, s, label) {
        const o = {}; await open(k, C, s, FIRSTSTAGE);
        for (const [st, name] of isOPS ? [['Production', 'Production']] : [['Submission', 'Submission'], ...(isOMP ? [['Internal Review', 'Internal Review']] : []), [isOMP ? 'External Review' : 'Review', 'Review'], ['Copyediting', 'Copyediting'], ['Production', 'Production']]) {
            await k.page.locator('[role=dialog] nav a').filter({hasText: new RegExp(`^\\s*${esc(st)}\\s*$`)}).first().click(); await sleep(700); await idle(k.page); await sleep(400);
            const r = await readWf(k.page); await k.snap(`${label}-${slug(name)}`, r); o[st] = r.rows;
        }
        return o;
    }
    async function activity(k, label) {
        await wf(k.page).getByRole('button', {name: 'Activity Log', exact: true}).first().click(); await sleep(1000);
        const win = k.page.locator('[role="dialog"]:visible').last(); await win.locator('table tbody tr td').first().waitFor({timeout: T}); await idle(k.page);
        const rows = await win.locator('table tbody tr').evaluateAll((els) => els.map((tr) => [...tr.querySelectorAll('td')].map((td) => td.innerText.split('$(function')[0].replace(/Settings/g, '').replace(/\s+/g, ' ').trim())).filter((r) => r.length > 2));
        await k.snap(label, rows); return rows;
    }
    async function tasks(k, C, u, label) {
        await k.as(C, u); await go(k, url(C, '/user/profile'));
        await k.page.getByRole('button', {name: /Tasks/}).first().click();
        const d = k.page.locator('[role="dialog"]:visible').last(); await d.locator('.pkp_controllers_grid').first().waitFor({timeout: T}).catch(() => {}); await idle(k.page); await sleep(800);
        const rows = (await d.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 400)); await k.snap(label, rows); return rows;
    }

    // ---- the wizard: Details, Upload Files, Contributors, For the Editors (For Readers), Review
    const cur = (p) => p.locator('.pkpSteps__step__label--current');
    const curStep = async (p) => flat(await cur(p).innerText().catch(() => ''), 80).replace(/^\d+\s*/, '');
    const footer = (p) => p.locator('.submissionWizard__footer');
    async function next(p) {
        const from = await curStep(p);
        for (let i = 0; ; i++) {
            await footer(p).getByRole('button', {name: 'Continue', exact: true}).click({timeout: 15_000});
            try { await p.waitForFunction((f) => { const e = document.querySelector('.pkpSteps__step__label--current'); return e && e.textContent.replace(/\s+/g, ' ').trim().replace(/^\d+\s*/, '') !== f; }, from, {timeout: 8000}); break; } catch (e) { if (i >= 2) throw e; }
        }
        await p.locator('.submissionWizard__loadingReview').waitFor({state: 'hidden', timeout: T}).catch(() => {}); await idle(p); await sleep(400);
    }
    // The kind of an uploaded file, chosen by hand: the answer, what the page says at once and after three seconds.
    async function chooseKind(p, k, label) {
        await p.locator('.submissionFilesListPanel input[type="file"]').setInputFiles({name: 'k5.txt', mimeType: 'text/plain', buffer: Buffer.from('K5')});
        const kind = p.locator('.submissionFilesListPanel').getByRole('button', {name: isOJS ? 'Article Text' : 'Book Manuscript', exact: true}); await kind.waitFor({timeout: T});
        const w = p.waitForResponse((r) => r.request().method() === 'POST' && /\/files\/\d+/.test(r.url()), {timeout: T}); await kind.click(); const r = await w; const said = async () => ({dialogs: (await p.locator('[role="dialog"]:visible').allInnerTexts()).map((x) => flat(x, 300)), notices: (await p.locator('.app__notifications').allInnerTexts()).map((x) => flat(x, 300)), panel: flat(await p.locator('.submissionFilesListPanel').innerText(), 500)});
        await sleep(700); const at = await said(); await k.snap(`${label}-kind`, at); await sleep(3000); const o = {status: r.status(), answer: flat(await r.text(), 200), at, later: await said()}; const ok = p.locator('[role="dialog"]:visible').getByRole('button', {name: 'OK', exact: true}); if (await ok.count()) await ok.first().click(); return o;
    }
    async function walk(k, label, {category = null, upload = false} = {}) {
        const p = k.page, o = {steps: []}; await p.locator('.pkpSteps').waitFor({timeout: T}); await idle(p); await sleep(600);
        for (let i = 0; i < 8; i++) {
            const c = await curStep(p); o.steps.push(c); if (c === 'Review') break;
            if (c === 'Details' && upload && (await p.locator('#titleAbstract-abstract-control-en_ifr').count())) { const W = wizardPages(); await p.waitForFunction(() => { const e = window.tinymce && window.tinymce.get('titleAbstract-abstract-control-en'); return e && e.initialized; }, null, {timeout: T}); void W; const b = p.frameLocator('#titleAbstract-abstract-control-en_ifr').locator('body'); if (!flat(await b.innerText())) { await b.click(); await p.keyboard.type('An abstract typed by the K5 check.'); } }
            if (c === 'Upload Files' && upload) { const W = wizardPages(); if (label === 'pe-only') o.kind = await chooseKind(p, k, label); else if (isOJS) await new W.SubmissionWizardPage(p, '').uploadFile(); else if (isOMP) await W.uploadWizardFile(p, 'k5.txt'); else await W.addGalleyFile(p); }
            if (c === 'For Readers') { const r = p.getByRole('radio', {name: 'This preprint has not been published elsewhere.', exact: true}); if (await r.count()) await r.check(); }
            if (/^For /.test(c)) { o.seriesOrCategories = (await p.locator('.pkpStep:not([hidden]) .pkpFormField--options').allInnerTexts()).map((x) => flat(x, 300)); if (category) { await p.getByRole('checkbox', {name: category, exact: true}).check(); await sleep(500); } await k.snap(`${label}-editors-step`, o); }
            await next(p);
        }
        const b = footer(p).getByRole('button', {name: 'Submit', exact: true}); o.canSubmit = (await b.count()) ? await b.isEnabled() : 'no button'; await k.snap(`${label}-review`, o); if (o.canSubmit !== true) return o;
        await b.click(); const d = p.getByRole('dialog').filter({has: p.getByRole('button', {name: 'Submit', exact: true})}).last(); await d.waitFor({timeout: T}); await d.getByRole('button', {name: 'Submit', exact: true}).click();
        await p.getByRole('heading', {name: 'Submission complete'}).waitFor({timeout: 60_000}); await idle(p); await k.snap(`${label}-complete`); return o;
    }
    // A draft submitted by its author; then who was emailed.
    async function submit(k, C, name, label, opts = {}) { const s = C.s[name]; await k.as(C, 'au'); await go(k, url(C, `/submission?id=${s.id}`)); const since = new Date(Date.now() - 1000); const w = await walk(k, label, opts); const m = await inbox(C, everybody, since); return {since: since.toISOString(), steps: w.steps, mails: subjects(m), raw: m}; }

    // ---- a section's (series') window
    async function openSections(k, C) { await go(k, url(C, '/management/settings/context')); await k.page.getByRole('tab', {name: isOMP ? 'Series' : 'Sections', exact: true}).first().click(); await k.page.locator(`${GRID} tr.gridRow, ${GRID} tbody.empty`).first().waitFor({state: 'attached', timeout: T}); await idle(k.page); await sleep(500); }
    const form = (k) => k.page.locator(FORM).first();
    async function waitForm(k) { await form(k).locator('input[name^="title"]').first().waitFor({timeout: T}); await k.page.waitForFunction((s) => [...document.querySelectorAll(`${s} textarea`)].every((e) => { const x = window.tinymce && window.tinymce.get(e.id); return !x || x.initialized; }), FORM, {timeout: T}).catch(() => {}); await idle(k.page); await sleep(700); }
    async function openSection(k, C, title) {
        await openSections(k, C); const row = k.page.locator(`${GRID} tr.gridRow`).filter({hasText: new RegExp(`(^|\\s)${title}(\\s|$)`)}).first();
        const a = row.locator('a.show_extras').first(); if (await a.isVisible().catch(() => false)) { await a.click(); await sleep(400); }
        await k.page.locator(`tr#${await row.getAttribute('id')} + tr`).getByRole('link', {name: 'Edit', exact: true}).first().click(); await waitForm(k);
    }
    const boxesOf = (k, sel) => k.page.locator(sel).first().evaluate((f) => [...f.querySelectorAll('input[name^="subEditors"]')].map((e) => `${e.checked ? 'x' : '-'} ${(e.labels && e.labels[0] ? e.labels[0].innerText : '').trim()}`));
    async function saveSection(k) { const w = k.page.waitForResponse((r) => r.request().method() === 'POST' && /update-?(section|series)/i.test(r.url()), {timeout: T}); await form(k).getByRole('button', {name: 'Save', exact: true}).click(); const st = (await w).status(); await sleep(1500); await idle(k.page); return {status: st, windowOpen: await form(k).isVisible().catch(() => false)}; }
    const cancelSection = async (k) => { if (await form(k).isVisible().catch(() => false)) await form(k).getByRole('link', {name: 'Cancel', exact: true}).first().click().catch(() => {}); await sleep(800); };
    async function tick(k, C, title, people, label) {
        await openSection(k, C, title); const before = await boxesOf(k, FORM);
        for (const [u, role] of people) await form(k).getByRole('checkbox', {name: `Assign ${NAME[u]} as ${role}`, exact: true}).check();
        await k.snap(`${label}-ticked`); const saved = await saveSection(k); await cancelSection(k); await openSection(k, C, title); const after = await boxesOf(k, FORM); await k.snap(`${label}-saved`, after); await cancelSection(k); return {offered: before, saved, after: after.filter((x) => x.startsWith('x'))};
    }
    const TICKED = [['sea', L.se], ['edt', L.ed], ['dut', L.ed], ['dut', L.se], ['opt', L.se], ['enf', L.se], ...(isOPS ? [] : [['fct', L.fc]]), ...(isOJS ? [['get', L.ge]] : [])];

    // ------------------------------------------------------------------------------------------------ prefs
    const tabForm = (k) => k.page.locator('form#notificationSettingsForm');
    async function tabRow(k, C) { await go(k, url(C, '/user/profile/notificationSettings')); await tabForm(k).waitFor({timeout: T}); await idle(k.page); return rowRead(k); }
    const rowRead = (k) => tabForm(k).evaluate((f) => { let group = null; const out = []; for (const n of f.querySelectorAll('#notificationSettings > h4, #notificationSettings > .section')) { if (n.tagName === 'H4') { group = n.textContent.trim(); continue; } const l = n.querySelector('ul.checkbox_and_radiobutton > label'); out.push({group, row: l ? l.textContent.trim() : null, boxes: [...n.querySelectorAll('input[type=checkbox]')].map((i) => ({id: i.id, checked: i.checked, disabled: i.disabled, label: (i.closest('li') || i.parentElement).innerText.trim()}))}); } return out; });
    const savePrefs = async (k) => { const w = k.page.waitForResponse((r) => r.request().method() === 'POST', {timeout: T}); await tabForm(k).getByRole('button', {name: 'Save', exact: true}).click(); const st = (await w).status(); await sleep(800); await idle(k.page); return st; };
    await part('prefs', async (k) => {
        const C = sc.A;
        await k.step('as installed, every row', async () => { await k.as(C, 'nw'); const r = await tabRow(k, C); await k.snap('installed', r); return r.map((x) => `${x.group} | ${x.row} | ${x.boxes.map((b) => (b.checked ? 'x' : '-')).join('')}`); });
        await k.step('left with the box ticked and unsaved', async () => {
            const row = (await tabRow(k, C)).find((x) => ROW.test(x.row || '')); await k.page.locator(`#${row.boxes[1].id}`).check(); const n = k.asked.length; k.answer('dismiss');
            await k.page.locator('a[href*="identity"], a[name="identity"]').first().click(); await sleep(1500); const stayed = await tabForm(k).isVisible().catch(() => false); k.answer('accept'); if (stayed) await k.page.locator('a[href*="identity"], a[name="identity"]').first().click(); await sleep(1500); await k.snap('left-unsaved');
            const back = (await tabRow(k, C)).find((x) => ROW.test(x.row || '')); return {asked: k.asked.slice(n), stayedOnCancel: stayed, back: back.boxes.map((b) => b.checked)};
        });
        for (const u of ['opt', 'op2', 'enf']) await k.step(`${u} saves`, async () => {
            await k.as(C, u); const row = (await tabRow(k, C)).find((x) => ROW.test(x.row || '')); const b = k.page.locator(`#${row.boxes[u === 'enf' ? 0 : 1].id}`); if (u === 'enf') await b.uncheck(); else await b.check();
            const st = await savePrefs(k); const same = (await rowRead(k)).find((x) => ROW.test(x.row || '')); await k.snap(`${u}-saved`); const after = (await tabRow(k, C)).find((x) => ROW.test(x.row || '')); await k.snap(`${u}-reloaded`); return {row: row.row, group: row.group, status: st, samePage: same.boxes, reloaded: after.boxes};
        });
    });

    // ------------------------------------------------------------------------------------------------ ticks
    await part('ticks', async (k) => {
        for (const key of ['A', 'B']) {
            const C = sc[key]; await k.as(C, 'mgr');
            await k.step(`${key}: ${SECTION}`, () => tick(k, C, SECTION, TICKED, `${key}-section`));
            await k.step(`${key}: the category's window`, async () => {
                await go(k, url(C, '/management/settings/context')); await k.page.getByRole('tab', {name: 'Categories', exact: true}).first().click(); const g = k.page.locator('#categoriesContainer'); await g.waitFor({timeout: T}); await idle(k.page);
                const openIt = async () => { await g.getByRole('link', {name: 'Cat One', exact: true}).first().click(); await k.page.locator('form#categoryForm input[name^="name"]').first().waitFor({timeout: T}); await idle(k.page); await sleep(800); };
                await openIt(); const f = k.page.locator('form#categoryForm'); const offered = await boxesOf(k, 'form#categoryForm'); await k.snap(`${key}-category`, offered); const text = flat(await f.innerText(), 2500); const o = {heading: (text.match(/Editorial Assignments.*?category\./) || [])[0], offered};
                if (offered.length) { await f.getByRole('checkbox', {name: `Assign ${NAME.cat} as ${L.se}`, exact: true}).check(); const w = k.page.waitForResponse((r) => r.request().method() === 'POST' && /update-?category/i.test(r.url()), {timeout: T}); await f.getByRole('button', {name: 'OK', exact: true}).click(); o.status = (await w).status(); await sleep(1500); await idle(k.page); await openIt(); o.after = (await boxesOf(k, 'form#categoryForm')).filter((x) => x.startsWith('x')); await k.snap(`${key}-category-saved`, o.after); }
                return o;
            });
        }
    });

    // ------------------------------------------------------------------------------------------------ auto
    await part('auto', async (k) => {
        for (const [key, name, o] of [['A', 'A1', {category: isOPS ? null : 'Cat One'}], ['A', 'A2', {}], ['A', 'A0', {}], ['B', 'B1', {}]]) {
            const C = sc[key]; let m = null;
            await k.step(`${name}: submitted`, async () => { m = await submit(k, C, name, name, o); C.s[name].mails = m.raw; save(); return {steps: m.steps, mails: Object.fromEntries(Object.entries(m.mails).filter(([, v]) => v.length)), nothing: Object.keys(m.mails).filter((u) => !m.mails[u].length)}; });
            await k.as(C, 'mgr');
            await k.step(`${name}: every stage`, () => everyStage(k, C, C.s[name], name));
            await k.step(`${name}: log`, async () => { await open(k, C, C.s[name], FIRSTSTAGE); return activity(k, `${name}-log`); });
        }
        const fulls = {}; const read = async (C, name, u) => { const l = ((C.s[name].mails || {})[u] || []).filter((m) => /assigned as/.test(m.subject)); if (!l.length) return null; const f = await app.mail.fullMessage(l[0].id); return {to: u, count: l.length, subject: f.Subject, from: f.From, replyTo: f.ReplyTo, text: flat(f.Text, 3000), links: [...String(f.HTML || '').matchAll(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((x) => ({href: x[1].replace(/&amp;/g, '&').replace(/validate=[^&]+/, 'validate=…'), text: flat(x[2].replace(/<[^>]+>/g, ''), 160)}))}; };
        await k.step('the email', async () => { for (const [key, n, u] of [['A', 'A1', 'sea'], ['A', 'A1', 'edt'], ['A', 'A1', 'dut'], ['A', 'A1', 'cat'], ['A', 'A2', 'ed2'], ['A', 'A2', 'dual'], ['B', 'B1', 'sea']]) fulls[`${n} ${u}`] = await read(sc[key], n, u); return fulls; });
        await k.step('its link', async () => { const m = fulls['A1 sea']; if (!m || !m.links.length) return 'no email'; await k.as(sc.A, 'sea'); await go(k, app.url(m.links[0].href.replace(/^https?:\/\/[^/]+/, ''))); await wf(k.page).waitFor({timeout: T}).catch(() => {}); await idle(k.page); await sleep(800); const r = await readWf(k.page); await k.snap('link-opened', r); return {href: m.links[0].href, landed: k.page.url().replace(/^https?:\/\/[^/]+/, ''), ...r}; });
        for (const u of ['sea', 'ed2', 'mgr', ...(isOPS ? [] : ['fct'])]) await k.step(`tasks ${u}`, () => tasks(k, sc.A, u, `tasks-${u}`));
    });

    // ------------------------------------------------------------------------------------------------ submitas
    async function start(k, C, title, role, label) {
        const p = k.page; await go(k, url(C, '/submission')); const o = {h1: flat(await p.locator('h1').first().innerText().catch(() => null), 100)};
        const radios = await p.getByRole('radio').evaluateAll((els) => els.map((e) => ({group: e.name, label: (e.labels && e.labels[0] ? e.labels[0].innerText : '').trim(), checked: e.checked, value: e.value})));
        o.submitAs = radios.filter((r) => r.group === 'userGroupId').map((r) => `${r.checked ? 'x' : '-'} ${r.label}`); o.legends = (await p.locator('legend').allInnerTexts()).map((x) => flat(x, 60)); await k.snap(`${label}-start`, o);
        await p.waitForFunction(() => { const e = window.tinymce && window.tinymce.get('startSubmission-title-control'); return e && e.initialized; }, null, {timeout: T}); await p.frameLocator('#startSubmission-title-control_ifr').locator('body').click(); await p.keyboard.type(title);
        for (const b of [p.getByRole('checkbox', {name: /meets all of these requirements/}), p.getByRole('checkbox', {name: /agree to have my data collected/})]) if (await b.count()) await b.check();
        const bare = p.getByRole('radio', {name: 'Bare', exact: true}); if (await bare.count()) await bare.check();
        if (role) { const r = radios.find((x) => x.group === 'userGroupId' && x.label === role); if (r) await p.locator(`input[type=radio][name="userGroupId"][value="${r.value}"]`).check(); o.picked = r ? r.label : 'not offered'; }
        for (const g of new Set(radios.map((r) => r.group))) if (!(await p.locator(`input[type=radio][name="${g}"]:checked`).count())) await p.locator(`input[type=radio][name="${g}"]`).first().check();
        const w = p.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/v1\/submissions(\?|$)/.test(r.url()), {timeout: T}); await p.getByRole('button', {name: 'Begin Submission'}).click(); const r = await w; o.status = r.status();
        if (r.status() >= 400) { await sleep(1500); o.errors = (await p.locator('.pkpFieldError, .pkpFormField__error').allInnerTexts()).map((x) => flat(x)); await k.snap(`${label}-refused`, o); return o; }
        await p.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: T}); o.id = Number(new URL(p.url()).searchParams.get('id')); return o;
    }
    await part('submitas', async (k) => {
        const C = sc.A;
        const cases = isOPS ? [['edau', L.ed], ['edau', 'Author'], ['seau', L.se]] : [['edau', L.ed], ['edau', 'Author'], ['edo', null], ['pe', null], ['peau', L.pe], ['seau', L.se], ['mgau', null]];
        for (const [u, role] of cases) await k.step(`${u} as ${role || 'whatever the form gives'}`, async () => {
            const label = `${u}-${slug(role || 'only')}`; await k.as(C, u); const title = `K5 ${label} ${C.x}`; const o = await start(k, C, title, role, label); if (!o.id || (role && o.picked === 'not offered')) return o;
            const since = new Date(Date.now() - 1000); const w = await walk(k, label, {upload: true}); o.steps = w.steps; o.mails = subjects(await inbox(C, [u, 'mgr'], since)); await k.as(C, 'mgr'); o.panel = (await open(k, C, {id: o.id}, FIRSTSTAGE, `${label}-panel`)).rows; o.log = (await activity(k, `${label}-log`)).map((x) => x.join(' | ')); return o;
        });
    });

    // ------------------------------------------------------------------------------------------------ mailable
    await part('mailable', async (k) => {
        const C = sc.B, page = k.page; const E = new ManageEmailsPage(page, C.path); E.goto = async () => { await go(k, url(C, '/management/settings/manageEmails')); await E.waitForList(); await idle(page); };
        const reopen = async () => { await E.goto(); const r = await E.openEmail(MAILABLE); await sleep(500); return r; };
        const box = async () => ({name: await E.nameBox().inputValue(), subject: await E.subjectBox().inputValue(), body: flat(await E.bodyHtml(), 3000)});
        await k.as(C, 'mgr');
        await k.step('the way in', async () => { await go(k, url(C, '/management/settings/workflow')); await page.locator('#emails-button').click(); await sleep(800); await page.locator('#emails').getByRole('link', {name: 'Add and edit templates', exact: true}).click(); await E.waitForList(); await idle(page); await E.search('Assigned'); await sleep(800); await k.snap('found'); return {url: page.url().replace(/^.*index\.php/, ''), rows: await E.rowsRead()}; });
        await k.step('its window', async () => { const {kind} = await reopen(); await k.snap('window'); return {kind, ...(await box())}; });
        for (const [how, blur] of [['the caret in the box', false], ['the caret out of the box', true]]) await k.step(`left changed, ${how}`, async () => { await reopen(); await E.subjectBox().click(); await page.keyboard.press('End'); await page.keyboard.type(' LEFT'); if (blur) await E.nameBox().click(); const n = k.asked.length; await E.closeButton(E.templateWindow()).click(); await sleep(2000); const o = {open: await E.templateWindow().isVisible().catch(() => false), asked: k.asked.slice(n)}; await k.snap(`left-${blur ? 'out' : 'in'}`); await reopen(); o.subjectAfter = await E.subjectBox().inputValue(); return o; });
        await k.step('changed', async () => { await reopen(); await E.subjectBox().fill('K5 changed subject'); await E.typeBody('K5 changed letter.'); await k.snap('changed-filled'); const r = await E.pressTemplateSave(); const o = {status: r.status, saved: await r.sawSaved()}; await sleep(2000); await reopen(); await k.snap('changed-reopened'); return {...o, ...(await box())}; });
        await k.step('B2 submitted after it', async () => { const m = await submit(k, C, 'B2', 'B2'); const o = {mails: Object.fromEntries(Object.entries(m.mails).filter(([, v]) => v.length))}; const x = m.raw.sea[0]; if (x) o.text = flat((await app.mail.fullMessage(x.id)).Text, 600); await k.as(C, 'mgr'); o.rows = (await open(k, C, C.s.B2, FIRSTSTAGE, 'B2-panel')).rows; o.log = await activity(k, 'B2-log'); return o; });
    });

    // ------------------------------------------------------------------------------------------------ stage
    const rolesTab = async (k, C) => { const t = new RolesTab(k.page, C.path, {stages: STAGES}); await go(k, url(C, '/management/settings/access')); await k.page.locator('#roles-button').click(); await k.page.locator('#roleGridContainer tbody tr.gridRow').first().waitFor({timeout: T}); await idle(k.page); await sleep(400); return t; };
    if (!isOPS) await part('stage', async (k) => {
        const C = sc.B; const press = async (role) => { const t = await rolesTab(k, C); const r = await t.pressStageBox(role, 'Submission'); await sleep(1000); await k.snap(`${slug(role)}-pressed`); const t2 = await rolesTab(k, C); return {status: r.status(), box: (await t2.boxStates(role)).Submission}; };
        const after = async (name) => { const m = await submit(k, C, name, name); await k.as(C, 'mgr'); return {mails: Object.fromEntries(Object.entries(m.mails).filter(([, v]) => v.length)), stages: await everyStage(k, C, C.s[name], name)}; };
        const offered = async (label) => { await openSection(k, C, SECTION); const b = await boxesOf(k, FORM); await k.snap(label, b); await cancelSection(k); return b; };
        await k.as(C, 'mgr');
        await k.step(`${L.se}: Submission unticked`, async () => ({press: await press(L.se), window: await offered('se-window')}));
        await k.step('B3 submitted then', () => after('B3'));
        await k.as(C, 'mgr');
        // A manager-level role's stage boxes are greyed out in the list and absent from its form; "OK" there stores every stage (cc-K1).
        await k.step(`${L.pe}: its form saved with nothing changed`, async () => { const w = await (await rolesTab(k, C)).openEdit(L.pe); const st = (await w.save()).status(); const box = (await (await rolesTab(k, C)).boxStates(L.pe)).Submission; return {status: st, box, window: await tick(k, C, SECTION, [['pe', L.pe]], 'pe-window')}; });
        await k.step('B4 submitted then', () => after('B4'));
    });

    // ------------------------------------------------------------------------------------------------ limited
    await part('limited', async (k) => {
        const C = sc.R; await k.as(C, 'mgr');
        const people = [['sea', L.se], ['edt', L.ed], ...(isOPS ? [] : [['fct', L.fc]])];
        const edits = async (name) => { const o = {}; for (const [u, role] of people) { await k.as(C, 'mgr'); await open(k, C, C.s[name], FIRSTSTAGE); const w = await panelOf(k, C).openEdit(NAME[u], role); await idle(k.page); await sleep(300); const b = async (l) => ((await l.count()) && (await l.isVisible()) ? ((await l.isChecked()) ? 'ticked' : 'unticked') : 'absent'); o[u] = {recommendOnly: await b(w.recommendOnlyBox()), permissions: await b(w.metadataBox())}; await k.snap(`${name}-edit-${u}`, o[u]); await w.cancel(); } return o; };
        const setRole = async (role, fn) => { const t = await rolesTab(k, C); const w = await t.openEdit(role); await fn(w); await k.snap(`role-${slug(role)}-form`); const r = await w.save(); await k.snap(`role-${slug(role)}-saved`); return r.status(); };
        await k.step('ticked', () => tick(k, C, SECTION, people, 'section'));
        await k.step('R1 submitted, the roles as installed', async () => { const m = await submit(k, C, 'R1', 'R1'); await k.as(C, 'mgr'); return {mails: Object.fromEntries(Object.entries(m.mails).filter(([, v]) => v.length)), rows: (await open(k, C, C.s.R1, FIRSTSTAGE, 'R1-panel')).rows, edits: await edits('R1')}; });
        await k.step(`${L.se}: recommend only, no metadata edit`, () => setRole(L.se, async (w) => { await w.optionBox(REC).check(); await w.optionBox(META).uncheck(); }));
        if (!isOPS) await k.step(`${L.ed}: recommend only`, () => setRole(L.ed, (w) => w.optionBox(REC).check()));
        await k.step('R2 submitted then', async () => { const m = await submit(k, C, 'R2', 'R2'); await k.as(C, 'mgr'); return {mails: Object.fromEntries(Object.entries(m.mails).filter(([, v]) => v.length)), rows: (await open(k, C, C.s.R2, FIRSTSTAGE, 'R2-panel')).rows, edits: await edits('R2')}; });
        await k.step('R1 afterwards', async () => { await k.as(C, 'mgr'); return {rows: (await open(k, C, C.s.R1, FIRSTSTAGE, 'R1-afterwards')).rows, edits: await edits('R1')}; });
        for (const u of ['sea', 'edt']) await k.step(`R2 as ${u}`, async () => { await k.as(C, u); return open(k, C, C.s.R2, FIRSTSTAGE, `R2-as-${u}`); });
        await k.step('R1 as sea', async () => { await k.as(C, 'sea'); return open(k, C, C.s.R1, FIRSTSTAGE, 'R1-as-sea'); });
    });

    // ------------------------------------------------------------------------------------------------ metadata
    await part('metadata', async (k) => {
        for (const [name, C, s, u] of [['off', sc.R, sc.R.s.R2, 'sea'], ['on', sc.A, sc.A.s.A2, 'se2']]) await k.step(`Permissions ${name}`, async () => {
            await k.as(C, u); await open(k, C, s, FIRSTSTAGE); const d = k.page.locator('[role="dialog"]:visible').last();
            await d.getByRole('link', {name: 'Title & Abstract', exact: true}).first().click(); await d.getByRole('heading', {name: /Title & Abstract/}).first().waitFor({timeout: T}); await idle(k.page); await sleep(1500);
            const save = d.getByRole('button', {name: 'Save', exact: true}); const o = {save: (await save.count()) ? (await save.first().isEnabled() ? 'enabled' : 'greyed') : 'no button'};
            await k.snap(`permissions-${name}-opened`, o);
            const body = d.locator('iframe.tox-edit-area__iframe').first().contentFrame().locator('body'); await body.click(); await k.page.keyboard.press('End'); await k.page.keyboard.type(' x'); await sleep(1000); o.typed = flat(await body.innerText()); o.saveAfterTyping = (await save.first().isEnabled()) ? 'enabled' : 'greyed';
            await k.snap(`permissions-${name}`, o); return o;
        });
    });

    // ------------------------------------------------------------------------------------------------ pointers
    await part('pointers', async (k) => {
        const C = sc.A, page = k.page, D = sc.R;
        await k.step('"Needs editor" and "Assign Editor"', async () => {
            await k.as(C, 'mgr'); const s = C.s.A0; await go(k, url(C, '/dashboard/editorial')); await sleep(1000); const link = page.locator('a[href*="dashboard/editorial"]').filter({has: page.getByText('Needs editor', {exact: true})}).first();
            const o = {view: await link.count()}; if (o.view) { o.count = flat(await link.innerText()); await link.click(); await idle(page); await sleep(1200); }
            const row = page.getByRole('row').filter({hasText: s.title}).first(); o.row = (await row.count()) ? flat(await row.innerText(), 300) : null; const b = row.getByRole('button', {name: /Assign Editor/}); o.button = (await row.count()) ? await b.count() : 0; await k.snap('needs-editor', o); if (!o.button) return o;
            await b.first().click(); const win = page.getByRole('dialog').filter({has: page.locator('select[name="filterUserGroupId"]')}).last(); await win.locator('select[name="filterUserGroupId"]').waitFor({timeout: T}); await idle(page); o.window = flat(await win.locator('h1,h2').first().innerText()); await k.snap('assign-editor-window');
            await win.locator('select[name="filterUserGroupId"]').selectOption({label: L.se}); await win.getByRole('textbox', {name: 'Search User By Name'}).fill(`${C.x}se2`); await win.getByRole('button', {name: 'Search', exact: true}).click(); await idle(page); await win.getByRole('row').filter({hasText: NAME.se2}).locator('input[name="userId"]').check(); await win.getByRole('button', {name: 'OK', exact: true}).click(); await win.waitFor({state: 'hidden', timeout: T}).catch(() => {}); await idle(page); await sleep(1500);
            const again = async () => ({count: (await link.count()) ? flat(await link.innerText()) : null, listed: await page.getByRole('row').filter({hasText: s.title}).count()}); o.samePage = await again(); await k.snap('assigned'); await go(k, url(C, '/dashboard/editorial')); await sleep(1000); if (await link.count()) { await link.click(); await idle(page); await sleep(1200); } o.reloaded = await again(); await k.snap('needs-editor-after', o); return o;
        });
        await k.step('"Login As", "Logout as"', async () => {
            await k.as(C, 'mgr'); await open(k, C, C.s.A2, FIRSTSTAGE); const p = panelOf(k, C); await p.openMenu(NAME.se2, L.se); const o = {menu: await p.menuLabels()}; await page.getByRole('menuitem', {name: 'Login As', exact: true}).click(); const d = page.locator('[role="dialog"]:visible').last(); await sleep(600); o.question = flat(await d.innerText()); await d.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(3000); await idle(page); k.forget(); o.landed = page.url().replace(/^.*index\.php/, '');
            const r = await open(k, C, C.s.A2, FIRSTSTAGE, 'worn'); o.rows = r.rows; const out = page.locator('[data-cy="workflow-secondary-items"]').getByText(`Logout as ${NAME.se2}`).first(); o.logoutAs = await out.count(); if (o.logoutAs) { await out.click(); await sleep(3000); await idle(page); await k.snap('worn-off'); o.after = page.url().replace(/^.*index\.php/, ''); o.header = flat(await page.locator('header').first().innerText().catch(() => null), 200); } return o;
        });
        await k.step('the Author\'s view', async () => { k.forget(); await k.as(C, 'au'); return open(k, C, C.s.A2, FIRSTSTAGE, 'author', 'mySubmissions'); });
        const keyOf = (n) => (n === 'Rv' ? `workflow_3_${D.s.Rv.rounds[D.s.Rv.rounds.length - 1].id}` : n === 'Cp' ? 'workflow_4' : n === 'Pd' ? 'workflow_5' : FIRSTSTAGE);
        for (const u of ['ser', 'se2', 'mgr']) for (const n of isOPS ? ['St'] : ['St', 'Rv', 'Cp', 'Pd']) await k.step(`${n} as ${u}`, async () => { await k.as(D, u); const r = await open(k, D, D.s[n], keyOf(n), `${n}-${u}`); return {rows: r.rows, actions: r.actions, notices: r.notices, dialogs: r.dialogs}; });
    });

    // ------------------------------------------------------------------------------------------------ french
    if (isOJS) await part('french', async (k) => {
        const x = tag('u35k5f'); const c = await app.api.createContext({tag: x, context: {name: `U35 K5 French ${x}`, contactName: 'K5 Contact', contactEmail: `${x}contact@mail.test`, supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, users: [{username: `${x}mgr`, roles: ['manager']}, {username: `${x}au`, roles: ['author']}]});
        const C = {path: c.path || x, x}; const s = await app.api.createSubmission({tag: `${x}s`, context: C.path, submitter: `${x}au`, title: `K5 French ${x}`}); const E = new ManageEmailsPage(k.page, C.path); await k.as(C, 'mgr');
        await k.step('the letter', async () => { await go(k, url(C, '/management/settings/manageEmails')); await E.waitForList(); await idle(k.page); await E.openEmail(MAILABLE); await E.languageButton('French').click().catch(() => {}); await sleep(1000); await k.snap('letter'); return {fr: flat(await E.bodyHtml('fr_CA'), 2500), en: flat(await E.bodyHtml('en'), 2500)}; });
        await k.step('the button', async () => { await go(k, app.url(`/index.php/${C.path}/fr_CA/dashboard/editorial?workflowSubmissionId=${s.submissionId}&workflowMenuKey=workflow_1`)); await wf(k.page).waitFor({timeout: T}); await sleep(1500); await idle(k.page); const r = await readWf(k.page); await k.snap('button', r); return r.actions; });
    });

    // ------------------------------------------------------------------------------------------------ fresh
    await part('fresh', async (k) => {
        const c = tag('u35k5n'), page = k.page, A = sc.A; const C = {path: c, x: A.x, s: {}}; // the people are A's, enrolled here
        await k.step('made on screen', async () => {
            await signIn(page, 'admin'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); await page.locator('#contextGridContainer a[id*="createContext"]').first().click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
            const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().fill(`K5 made ${c}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(c);
            await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const st = (await w).status(); await sleep(2500); await idle(page); k.forget(); return st;
        });
        await k.step('people enrolled', async () => {
            const {table, id} = app.contextTables; const cid = sql(app, `select ${id} from ${table} where path='${c}'`);
            for (const [u, g] of [['sea', 'sectionEditor'], ['edt', EDKEY], ['au', 'author']]) sql(app, `insert into user_user_groups (user_group_id, user_id, date_start, masthead) select ug.user_group_id, u.user_id, now() - interval '1 day', 1 from user_groups ug join user_group_settings s on s.user_group_id = ug.user_group_id and s.setting_name = 'nameLocaleKey' and s.setting_value = 'default.groups.name.${g}', users u where ug.context_id = ${cid} and u.username = '${A.x}${u}'`);
            return {context: cid};
        });
        await k.step('the tab as installed', async () => { await k.as(C, 'sea'); const r = (await tabRow(k, C)).find((x) => ROW.test(x.row || '')); await k.snap('tab', r); return r; });
        const title = isOMP ? 'Made series' : SECTION;
        await k.step('the window', async () => {
            await k.as(C, 'admin'); if (isOMP) { await openSections(k, C); await page.locator(GRID).getByRole('link', {name: /Add Series/}).first().click(); await waitForm(k); await form(k).locator('input[name="title[en]"]').fill(title); await form(k).locator('input[name="path"]').fill('made'); const s = await saveSection(k); await cancelSection(k); if (s.windowOpen) return s; }
            return tick(k, C, title, [['sea', L.se], ['edt', L.ed]], 'section');
        });
        await k.step('a submission', async () => {
            const r = await app.api.createSubmission({tag: `${c}s`, context: c, submitter: `${A.x}au`, title: `K5 made ${c}`, abstract: 'Abstract of the made one.', submitted: false, ...(isOMP ? {series: 'made'} : {}), ...(isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]})}); C.s.N = {id: r.submissionId};
            const m = await submit(k, C, 'N', 'N'); const o = {mails: Object.fromEntries(Object.entries(m.mails).filter(([, v]) => v.length))}; const x = (m.raw.sea || [])[0]; if (x) o.from = (await app.mail.fullMessage(x.id)).From; await k.as(C, 'admin'); o.rows = (await open(k, C, C.s.N, FIRSTSTAGE, 'N-panel')).rows; o.log = await activity(k, 'N-log'); return o;
        });
    });
    void signOut; void loc; void note;
});
