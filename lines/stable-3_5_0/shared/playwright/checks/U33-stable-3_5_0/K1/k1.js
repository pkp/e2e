// U33 "Production stage" on stable-3_5_0, claim check chunk K1: the stage by role, the "Assign" form and the
// author's view, on OJS, OMP and OPS (the spec's Purpose, Actors, Fields, Rules 1, 2, 5 and 12, register A1).
// Entry script; it needs no other script of this folder. No assertions: every screen is saved with screen() as
// <part>-<nn>-<name>-<run>-<app>.json (and .png), what a part read is in <part>-facts-<run>-<app>.json, and a
// step that fails is a FAILED line and an entry under `errors`, and the part goes on.
//
// Re-run, each part twice (PROBE_RUN=s1, then s2), the version's probe servers up. Each part seeds its own
// scratch context, accounts and submissions and touches nothing else:
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U33-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 PART=<part> \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U33-stable-3_5_0/K1/k1.js
//
// PART (a comma-separated list; the default is every part the app has):
//  OJS, OMP
//   roles     one submission, every role of the registry assigned: the entry, "Assign", "Upload", "Add discussion"
//             and "Schedule For Publication" pressed as each role that has them; the author-level roles from My
//             Submissions, and refused by the editorial dashboard
//   gate      unassigned Journal Manager, Editor, Production editor, every other role unassigned; a manager
//             assigned as Copyeditor, as Editor, as Journal Manager; a manager who is only the Author; the site
//             administrator with and without a role in the journal
//   onlyauthor a manager and an Editor who are only the Author press "Back To Copyediting"
//   notice    "Assign" with "Ready for Production" ("Index Requested", "Galleys Complete" beside it): the notice
//             box before and after for every role, the assignees' Tasks
//   a1        recommend-only Section Editor beside a deciding one, alone, and a recommend-only Editor; the same
//             people on Review and Copyediting
//   author    the Author's "Production" entry at each stage, from My Submissions' "View"; a French submission
//   arrival   three copyedited files, two ticked on "Send To Production"; the entry before and after
//   published the buttons on a published item; "Back To Copyediting" recorded on a published monograph
//   leave     "Assign" and "Add discussion" left with something typed, by "Close", "Cancel" and a reload
//  all apps
//   newctx    a journal made on "Create Journal": the Roles list's stage boxes, beside a seeded one's
//  OPS
//   ops       the preprint by role, "Assign", the recommend-only Moderator, the author's pages, decline and revert
//             recorded on screen, two versions, a preprint submitted on the wizard
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, tag, sql, closeTop} = require('../../../probe');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const T = 30_000;
const FIX = (n) => path.join(__dirname, '../../../../../apps/ojs/playwright/fixtures/files', n);
const WANT = process.env.PART ? process.env.PART.split(',') : null;

const ROLES = (omp) => [
    ['mgr', 'manager', 'Mira', 'Manager'], ['ed', 'editor', 'Edda', 'Editor'], ['pe', 'productionEditor', 'Pat', 'Production'],
    ['se', 'sectionEditor', 'Sid', 'Section'], ['se2', 'sectionEditor', 'Rec', 'Recommender'],
    ...(omp ? [] : [['ge', 'guestEditor', 'Gus', 'Guest']]),
    ['de', 'designer', 'Dee', 'Designer'], ['ix', 'indexer', 'Ida', 'Indexer'], ['le', 'layoutEditor', 'Leo', 'Layout'], ['pr', 'proofreader', 'Pia', 'Proof'],
    ['ce', 'copyeditor', 'Cora', 'Copyeditor'], ['mk', 'marketing', 'Mark', 'Marketing'], ['fu', 'funding', 'Fay', 'Funding'],
    ['tr', 'translator', 'Tia', 'Translator'], ...(omp ? [['ve', 'volumeEditor', 'Vic', 'Volume'], ['ca', 'chapterAuthor', 'Cal', 'Chapter']] : []),
    ['au', 'author', 'Ava', 'Author'], ['rev', 'externalReviewer', 'Rowan', 'Reviewer'],
];

/** The open workflow window as data: header, side menu, each column's text and controls, in screen order. */
const readWf = (page) => page.evaluate(() => {
    const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
    const name = (b) => (b.getAttribute('aria-label') || b.innerText || '').replace(/\s+/g, ' ').trim();
    const dlgs = [...document.querySelectorAll('[role=dialog]')].filter(vis);
    const root = dlgs.find((d) => d.querySelector('[data-cy^="workflow-"], nav')) || null;
    const err = dlgs.filter((d) => d !== root).map((d) => t(d).slice(0, 400));
    if (!root) return {open: false, dialogs: err, main: t(document.querySelector('main') || document.body).slice(0, 500), url: location.href};
    const q = (s) => root.querySelector(`[data-cy="${s}"]`);
    const prim = q('workflow-primary-items');
    const blocks = prim ? [...prim.children].filter(vis).map((c) => t(c).slice(0, 260)) : [];
    const h2 = [...root.querySelectorAll('h2')].filter(vis).map(t);
    const act = q('workflow-action-items');
    const sec = q('workflow-secondary-items');
    const box = (e) => (e ? (({x, y}) => ({x: Math.round(x), y: Math.round(y)}))(e.getBoundingClientRect()) : null);
    const nav = root.querySelector('nav');
    return {
        open: true, url: location.href, title: t(root.querySelector('h1')), stageHeading: h2,
        headerText: t(root).slice(0, 260),
        headerButtons: [...root.querySelectorAll('button')].filter((b) => vis(b) && !b.closest('nav') && !b.closest('[data-cy^="workflow-"]') && !b.closest('table')).map(name).slice(0, 14),
        menu: nav ? nav.innerText.split('\n').map((l) => l.trim()).filter(Boolean) : null,
        blocks,
        primaryButtons: prim ? [...prim.querySelectorAll('button, a.pkp_linkaction, a[id*="component-grid"]')].filter(vis).map(name).filter(Boolean).slice(0, 20) : [],
        actions: act ? [...act.querySelectorAll('button')].filter(vis).map((b) => ({text: t(b), highlighted: /\bbg-primary\b/.test(b.className), red: /negative/.test(b.className)})) : [],
        controlsRight: q('workflow-controls-right') ? [...q('workflow-controls-right').querySelectorAll('button')].filter(vis).map(name) : [],
        controlsLeft: t(q('workflow-controls-left')),
        participants: sec ? [...sec.querySelectorAll('li')].filter(vis).map((l) => t(l).replace(/ ?\S+ \S+ More Actions$/i, '').slice(0, 160)) : null,
        secondaryButtons: sec ? [...sec.querySelectorAll('button')].filter(vis).map(name).filter((n) => !/More Actions/.test(n)) : [],
        place: {primary: box(prim), actions: box(act), secondary: box(sec)},
        dialogs: err,
    };
});

forEachApp(async (app) => {
    const isOPS = app.name === 'ops', isOMP = app.name === 'omp', isOJS = app.name === 'ojs';
    const pages = (f) => require(path.join(app.suiteDir, '../../..', 'shared/playwright/pages', f));
    const {ParticipantsPanel} = pages('StageParticipantsPages.js');
    const {RolesTab} = pages('RolesConfigurationPages.js');
    const run = async (part, fn) => {
        if (WANT ? !WANT.includes(part) : false) return;
        const facts = {part, startedAt: new Date().toISOString(), errors: []};
        const {page, close} = await launch(app);
        const asked = [];
        // Answers for the browser's own questions: accepted, and kept.
        page.on('dialog', (d) => { asked.push({type: d.type(), message: d.message()}); d.accept().catch(() => {}); });
        let n = 0; let who = null;
        const k = {
            page, facts, asked,
            async snap(name) { n += 1; const f = `${part}-${String(n).padStart(2, '0')}-${name}`; const s = await screen(page); record(f, s); await shot(page, f).catch(() => {}); return {...s, file: f}; },
            async step(name, f) {
                try { const o = await f(); if (o !== undefined) facts[name] = o; console.log(`[${app.name} ${part}] ${name}: ${JSON.stringify(o === undefined ? 'done' : o).slice(0, 1500)}`); return o; } catch (e) {
                    const m = String(e.stack || e).split('\n').slice(0, 4).join(' | ').slice(0, 600);
                    facts.errors.push({name, error: m}); console.log(`[${app.name} ${part}] ${name} FAILED: ${m}`); await k.snap(`FAILED-${name.replace(/[^a-z0-9]+/gi, '-')}`).catch(() => {}); return null;
                } finally { record(`${part}-facts`, facts); }
            },
            async as(ctx, u) { if (who === `${ctx}/${u}`) return; await signIn(page, u, {contextPath: ctx}); await idle(page); who = `${ctx}/${u}`; },
            /** The workflow at an entry, settled, recorded and read. */
            async wf(ctx, id, {key = 'workflow_5', view = 'editorial', name}) {
                await page.goto(app.url(`/index.php/${ctx}/dashboard/${view}?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`)); await idle(page);
                await page.locator('[data-cy^="workflow-"]').first().waitFor({timeout: 12_000}).catch(() => {});
                await idle(page); await sleep(500); await idle(page);
                const r = await readWf(page); const s = await k.snap(name); return {...r, file: s.file, notices: s.notices};
            },
            async now(name) { await idle(page); await sleep(500); await idle(page); const r = await readWf(page); const s = await k.snap(name); return {...r, file: s.file, notices: s.notices}; },
            action: (name) => page.locator('[data-cy="workflow-action-items"] button').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)}),
            uploadBtn: () => page.locator('[data-cy="workflow-primary-items"] button').filter({hasText: /^\s*Upload\s*$/}).first(),
        };
        try { await fn(k); } catch (e) { console.log(`[${app.name} ${part}] part FAILED: ${String(e.stack || e).slice(0, 600)}`); facts.errors.push({part: String(e).slice(0, 600)}); }
        facts.browserQuestions = asked; facts.endedAt = new Date().toISOString(); record(`${part}-facts`, facts);
        await close();
    };
    const brief = (r) => (r.open ? {file: r.file, menu: r.menu && r.menu.join(' > '), heading: r.stageHeading, top: flat(r.headerText, 170), header: r.headerButtons, blocks: r.blocks, prim: r.primaryButtons, actions: r.actions.map((a) => `${a.text}${a.highlighted ? '*' : ''}${a.red ? ' (red)' : ''}`), participants: r.participants, sec: r.secondaryButtons, right: r.controlsRight, left: r.controlsLeft, place: r.place, dialogs: r.dialogs} : {file: r.file, open: false, url: r.url, dialogs: r.dialogs, main: r.main});

    async function seedCtx(t, roleUsers, extra = {}) {
        const ctx = await app.api.createContext({tag: t, context: {name: `U33 K1 ${t}`, acronym: 'U33K1', contactName: 'K1 Contact', contactEmail: `${t}contact@mail.test`, ...(extra.context || {})}, ...(extra.sections ? {sections: extra.sections} : {}), users: roleUsers.map(([k, role, g, f]) => ({username: `${t}${k}`, roles: [].concat(role), givenName: g, familyName: f}))});
        const role = Object.fromEntries(roleUsers.map(([k, r]) => [k, [].concat(r)[0]]));
        const C = {path: ctx.path || t, id: ctx.contextId, u: (k) => `${t}${k}`, part: (k, o = {}) => ({username: `${t}${k}`, role: role[k], ...o}), full: (k) => { const r = roleUsers.find((x) => x[0] === k); return `${r[2]} ${r[3]}`; }};
        C.sub = async (name, spec) => (await app.api.createSubmission({tag: `${t}${name}`, context: C.path, submitter: C.u('au'), title: `K1 ${name} ${t}`, ...spec}));
        return C;
    }
    const VIA = isOMP ? ['skipInternalReview', 'sendExternalReview', 'accept'] : ['sendExternalReview', 'accept'];
    const SKIP = ['skipExternalReview'];
    const PROD = [...SKIP, 'sendToProduction'];
    const ROLE_LABEL = {le: 'Layout Editor', ix: 'Indexer', se: isOMP ? 'Series editor' : isOPS ? 'Moderator' : 'Section editor', ed: isOMP ? 'Press editor' : 'Journal editor'};
    const SCHED = isOPS ? 'Post the preprint' : 'Schedule For Publication';

    // --- the windows of the stage -------------------------------------------------------------------------
    const panelOf = (k, ctx) => new ParticipantsPanel(k.page, ctx, {});
    async function readAssign(k, ctx, name) {
        const b = panelOf(k, ctx).assignButton();
        if (!(await b.count())) return {assignButton: false};
        await loc(k.page, 'Participants "Assign"', b);
        const w = await panelOf(k, ctx).openAssign(); await idle(k.page);
        const s = await k.snap(name);
        const out = {file: s.file, title: flat(await w.title().innerText()), roles: await w.roleOptions(), chosenRole: await w.selectedRole(), messages: await w.templateOptions(), chosenMessage: await w.templateSelect().evaluate((x) => x.options[x.selectedIndex].text.trim()),
            label: /Choose a predefined message to use, or fill out the form below\./.test(await w.root.innerText()), message: flat(await w.messageText().catch(() => null))};
        await w.cancelLink().click(); await w.expectClosed(); await idle(k.page);
        return out;
    }
    async function assign(k, ctx, {role, person, message, name}) {
        const w = await panelOf(k, ctx).openAssign();
        await w.chooseRole(role); await w.search(person); await w.choosePerson(person);
        if (message) await w.chooseTemplate(message);
        const before = await k.snap(`${name}-filled`);
        await w.ok(); const after = await k.now(`${name}-saved`);
        return {file: before.file, after: brief(after), notices: after.notices};
    }
    async function pressSchedule(k, name) {
        const b = k.action(SCHED);
        if (!(await b.count())) return {button: false};
        await b.click(); await sleep(1200); const r = await k.now(name);
        return {file: r.file, heading: r.stageHeading, key: new URL(r.url).searchParams.get('workflowMenuKey'), right: r.controlsRight, dialogs: r.dialogs, open: r.open};
    }
    async function openUpload(k, name, file) {
        const {page} = k; const b = k.uploadBtn();
        if (!(await b.count())) return {upload: false};
        await b.click();
        const w = page.getByRole('dialog').filter({has: page.locator('div[id^="fileUploadWizard"]')}).last();
        await w.locator('input[type="file"]').waitFor({state: 'attached', timeout: T}); await idle(page);
        const s = await k.snap(name); const out = {file: s.file, title: flat(await w.locator('h1').first().innerText())};
        if (!file) return {...out, left: await closeTop(page)};
        await wizard(page, w, file); const r = await k.now(`${name}-done`); return {...out, blocks: r.blocks, listFile: r.file};
    }
    async function wizard(page, w, file) {
        const g = w.locator('select[id^="genreId"]');
        if (await g.count()) await g.selectOption({index: 1});
        await w.locator('input[type="file"]').setInputFiles(file);
        const go = w.getByRole('button', {name: 'Continue', exact: true});
        await go.waitFor({timeout: T}); await idle(page); await sleep(500); await go.click(); await idle(page); await sleep(500);
        await go.click(); await idle(page);
        const done = w.getByRole('button', {name: 'Complete', exact: true}); await done.waitFor({timeout: T}); await done.click(); await w.waitFor({state: 'hidden', timeout: T}).catch(() => {}); await idle(page);
    }
    const addLink = (page) => page.locator('[id^="component-grid-queries-queriesgrid"] a').filter({hasText: 'Add discussion'}).first();
    async function openAdd(k, name) {
        const {page} = k; const a = addLink(page);
        if (!(await a.count()) || !(await a.isVisible())) return {add: false};
        await a.click(); const f = page.locator('form#queryForm').last(); await f.waitFor({timeout: T}); await idle(page); await sleep(700);
        const s = await k.snap(name);
        return {file: s.file, title: flat(await page.getByRole('dialog').filter({has: f}).last().locator('h1').first().innerText()), form: f};
    }
    async function tasks(k, name) {
        const {page} = k; await page.getByRole('button', {name: /^Tasks/}).first().click();
        const w = page.getByRole('dialog').filter({has: page.getByRole('heading', {name: 'Tasks', exact: true})}); await w.waitFor({timeout: T}); await idle(page); await sleep(400);
        const s = await k.snap(name); return {file: s.file, text: flat(await w.innerText(), 900)};
    }
    async function record_(k, decision, name) {
        const {page} = k; await k.action(decision).click(); await page.waitForURL(/decision/, {timeout: T}); await idle(page);
        const rec = page.getByRole('button', {name: 'Record Decision', exact: true}); const out = {pages: []};
        for (let i = 0; i < 5; i++) {
            await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: T}).catch(() => {}); await idle(page); await sleep(500);
            const s = await k.snap(`${name}-page${i + 1}`); out.pages.push({file: s.file, heads: flat(await page.locator('main h1, main h2').first().innerText().catch(() => null)), files: await page.locator('main input[type=checkbox]').evaluateAll((els) => els.map((e) => `${e.checked ? '[x]' : '[ ]'} ${(e.closest('li, tr, div, label') || e.parentElement).innerText.replace(/\s+/g, ' ').trim().slice(0, 80)}`))});
            if (k.onPage) await k.onPage(i, out);
            if (await rec.isVisible().catch(() => false)) break;
            await page.getByRole('button', {name: 'Continue', exact: true}).first().click(); await idle(page);
        }
        await rec.click(); await idle(page); await sleep(1500); await idle(page);
        const s = await k.snap(`${name}-recorded`); out.recorded = {file: s.file, text: flat(await page.locator('[role=dialog]:visible').last().innerText().catch(() => null) || s.text.main, 500), notices: s.notices, url: page.url()};
        const go = page.locator('[role=dialog]:visible').last().locator('a, button').filter({hasText: /View Submission/}).first();
        if (await go.count()) { await go.click(); await page.waitForURL(/dashboard/, {timeout: T}).catch(() => {}); await page.locator('[data-cy^="workflow-"]').first().waitFor({timeout: T}).catch(() => {}); out.landed = brief(await k.now(`${name}-landed`)); }
        return out;
    }

    if (!isOPS) {
        const R = ROLES(isOMP); const keys = R.map((r) => r[0]);
        const AUTHORS = ['tr', 've', 'ca', 'au'].filter((x) => keys.includes(x));

        await run('roles', async (k) => {
            const C = await seedCtx(tag('u33v1r'), R); const {page} = k;
            const P = await C.sub('P1', {decisions: [...VIA, 'sendToProduction'], reviewRounds: [{reviewers: [{username: C.u('rev'), status: 'completed'}]}], files: [{file: 'article.pdf', list: 'productionReady'}],
                participants: keys.filter((x) => !['mgr', 'ed', 'se2', 'au', 'rev'].includes(x)).map((x) => C.part(x))});
            for (const x of ['admin', ...keys.filter((y) => !['se2', 'rev', ...AUTHORS].includes(y))]) {
                await k.step(x, async () => {
                    await k.as(C.path, x === 'admin' ? 'admin' : C.u(x));
                    const o = {read: brief(await k.wf(C.path, P.submissionId, {name: `${x}`}))};
                    if (!o.read.blocks || !o.read.blocks.some((b) => /Production Ready Files/.test(b))) return o;
                    const menu = page.locator('[data-cy="workflow-primary-items"] table tbody tr button').first(); await menu.click(); await sleep(300);
                    o.rowMenu = await page.locator('[role=menuitem]:visible').allInnerTexts(); await menu.click().catch(() => {}); await sleep(300);
                    o.assign = await readAssign(k, C.path, `${x}-assign`);
                    if (o.assign.title) await k.wf(C.path, P.submissionId, {name: `${x}-again`});
                    o.schedule = await pressSchedule(k, `${x}-schedule`);
                    await k.wf(C.path, P.submissionId, {name: `${x}-third`});
                    o.upload = await openUpload(k, `${x}-upload`, ['ix', 'de'].includes(x) ? FIX('notes.md') : null);
                    if (['mgr', 'se', 'le', 'pr'].includes(x)) { await k.wf(C.path, P.submissionId, {name: `${x}-fourth`}); const a = await openAdd(k, `${x}-add`); delete a.form; o.add = a; }
                    return o;
                });
            }
            for (const x of AUTHORS) {
                await k.step(x, async () => {
                    await k.as(C.path, C.u(x)); const o = {};
                    await page.goto(app.url(`/index.php/${C.path}/dashboard/editorial`)); await idle(page); let s = await k.snap(`${x}-editorial`); o.editorial = {file: s.file, url: page.url(), main: flat(s.text.main, 200)};
                    await page.goto(app.url(`/index.php/${C.path}/dashboard/mySubmissions`)); await idle(page); s = await k.snap(`${x}-mysub`); o.list = {file: s.file, main: flat(s.text.main, 300)};
                    await page.getByRole('button', {name: /View/}).first().click(); await page.locator('[data-cy^="workflow-"]').first().waitFor({timeout: T});
                    o.viewed = brief(await k.now(`${x}-viewed`));
                    await page.locator('[role=dialog] nav a').filter({hasText: /^\s*Production\s*$/}).first().click(); o.production = brief(await k.now(`${x}-production`));
                    const a = await openAdd(k, `${x}-add`); delete a.form; o.add = a; return o;
                });
            }
        });

        await run('gate', async (k) => {
            const C = await seedCtx(tag('u33v1g'), [...R, ['mce', ['manager', 'copyeditor'], 'Moe', 'Mancopy'], ['mau', ['manager', 'author'], 'Max', 'Manauthor'], ['eau', ['editor', 'author'], 'Eve', 'Edauthor'], ['edc', ['editor', 'copyeditor'], 'Ern', 'Edcopy']]);
            const G1 = await C.sub('G1', {decisions: PROD, participants: [C.part('se')]});
            const G2 = await C.sub('G2', {decisions: PROD, participants: [C.part('se'), C.part('mce', {role: 'copyeditor'}), C.part('edc', {role: 'copyeditor'}), C.part('ed')]});
            const G3 = await C.sub('G3', {decisions: PROD, participants: [C.part('mgr')]});
            const G4 = await C.sub('G4', {submitter: C.u('mau'), decisions: PROD, participants: [C.part('se')]});
            const G5 = await C.sub('G5', {submitter: C.u('eau'), decisions: PROD, participants: [C.part('se')]});
            for (const x of keys.filter((y) => !AUTHORS.includes(y))) {
                if (x === 'se') continue;
                await k.step(`unassigned ${x}`, async () => { await k.as(C.path, C.u(x)); return brief(await k.wf(C.path, G1.submissionId, {name: `un-${x}`})); });
            }
            for (const [x, id] of [['mce', G2], ['edc', G2], ['ed', G2], ['mgr', G2], ['mgr', G3], ['mce', G1]]) {
                await k.step(`${x} on ${['', 'G1', 'G2', 'G3'][[null, G1, G2, G3].indexOf(id)]}`, async () => { await k.as(C.path, C.u(x)); return brief(await k.wf(C.path, id.submissionId, {name: `as-${x}-${id.submissionId}`})); });
            }
            for (const [x, id] of [['mau', G4], ['eau', G5]]) {
                await k.step(`${x} only the Author`, async () => {
                    await k.as(C.path, C.u(x)); const o = {editorial: brief(await k.wf(C.path, id.submissionId, {name: `only-${x}`}))};
                    const ok = k.page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}); if (await ok.count()) { await ok.last().click(); await sleep(700); o.afterOk = brief(await k.now(`only-${x}-ok`)); }
                    const b = k.action(SCHED); if (await b.count()) { const before = k.page.url(); await b.click(); await sleep(1500); o.schedule = {before, ...brief(await k.now(`only-${x}-schedule`)), url: k.page.url()}; }
                    o.author = brief(await k.wf(C.path, id.submissionId, {view: 'mySubmissions', name: `only-${x}-author`})); return o;
                });
            }
            await k.step('admin with the enrolment', async () => { await k.as(C.path, 'admin'); return brief(await k.wf(C.path, G1.submissionId, {name: 'admin-role'})); });
            await k.step('admin without a role here', async () => {
                const q = `from user_user_groups uug using user_groups ug where uug.user_group_id=ug.user_group_id and ug.context_id=${C.id} and uug.user_id=(select user_id from users where username='admin')`;
                sql(app, `delete ${q}`); await signIn(k.page, 'admin', {contextPath: C.path}); await idle(k.page);
                return brief(await k.wf(C.path, G1.submissionId, {name: 'admin-no-role'}));
            });
        });

        await run('onlyauthor', async (k) => {
            const C = await seedCtx(tag('u33v1m'), [...R, ['mau', ['manager', 'author'], 'Max', 'Manauthor'], ['eau', ['editor', 'author'], 'Eve', 'Edauthor']]); const {page} = k;
            for (const x of ['mau', 'eau']) {
                const P = await C.sub(`M-${x}`, {submitter: C.u(x), decisions: PROD, participants: [C.part('se')]});
                await k.step(`${x} presses "Back To Copyediting"`, async () => {
                    await k.as(C.path, C.u(x)); await k.wf(C.path, P.submissionId, {name: `${x}-open`});
                    const ok = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}); if (await ok.count()) { await ok.last().click(); await sleep(700); }
                    await k.action('Back To Copyediting').click(); await sleep(1500); await idle(page); const s = await k.snap(`${x}-pressed`); const o = {file: s.file, url: page.url(), main: flat(s.text.main, 500), dialog: flat(s.text.dialog, 300), notices: s.notices};
                    const rec = page.getByRole('button', {name: 'Record Decision', exact: true});
                    if (await rec.isVisible().catch(() => false)) { await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: T}).catch(() => {}); await rec.click(); await sleep(1500); await idle(page); const r = await k.snap(`${x}-recorded`); o.recorded = {file: r.file, url: page.url(), main: flat(r.text.main, 400), dialog: flat(r.text.dialog, 300), notices: r.notices}; }
                    await k.as(C.path, C.u('se')); o.after = brief(await k.wf(C.path, P.submissionId, {name: `${x}-after-se`})); return o;
                });
            }
        });

        await run('notice', async (k) => {
            const extra = [['le2', 'layoutEditor', 'Lou', 'Layouttwo'], ['ix2', 'indexer', 'Ivy', 'Indextwo']];
            const C = await seedCtx(tag('u33v1n'), [...R, ...extra]);
            const N = await C.sub('N1', {decisions: PROD, participants: ['se', 'pe', 'de', 'ix', 'pr'].map((x) => C.part(x)).concat(C.part('se2', {recommendOnly: true}))});
            const who = ['se', 'se2', 'pe', 'mgr', 'ed', 'de', 'ix', 'pr'];
            const all = async (when, list) => { for (const x of list) await k.step(`${when} ${x}`, async () => { await k.as(C.path, C.u(x)); const r = await k.wf(C.path, N.submissionId, {name: `${when}-${x}`}); return {file: r.file, blocks: r.blocks}; }); };
            await all('before', who);
            await k.step('assign le2 "Galleys Complete"', async () => { await k.as(C.path, C.u('se')); await k.wf(C.path, N.submissionId, {name: 'se-a'}); return assign(k, C.path, {role: ROLE_LABEL.le, person: 'Lou Layouttwo', message: 'Galleys Complete', name: 'as-le2'}); });
            if (isOMP) await k.step('assign ix2 "Index Requested"', async () => { await k.wf(C.path, N.submissionId, {name: 'se-b'}); return assign(k, C.path, {role: ROLE_LABEL.ix, person: 'Ivy Indextwo', message: 'Index Requested', name: 'as-ix2'}); });
            await k.step('assign le "Ready for Production"', async () => { await k.wf(C.path, N.submissionId, {name: 'se-c'}); return assign(k, C.path, {role: ROLE_LABEL.le, person: 'Leo Layout', message: 'Ready for Production', name: 'as-le'}); });
            await all('after', [...who, 'le']);
            for (const x of ['le', 'le2', ...(isOMP ? ['ix2'] : [])]) await k.step(`tasks ${x}`, async () => { await k.as(C.path, C.u(x)); await k.page.goto(app.url(`/index.php/${C.path}/dashboard/editorial`)); await idle(k.page); return tasks(k, `tasks-${x}`); });
        });

        await run('a1', async (k) => {
            const C = await seedCtx(tag('u33v1a'), R);
            const rec = (x) => C.part(x, {recommendOnly: true});
            const round = {reviewRounds: [{reviewers: [{username: C.u('rev'), status: 'completed'}]}]};
            const subs = {
                beside: await C.sub('A1', {decisions: PROD, participants: [C.part('se'), rec('se2')]}),
                alone: await C.sub('A2', {decisions: PROD, participants: [rec('se2')]}),
                editor: await C.sub('A3', {decisions: PROD, participants: [C.part('se'), rec('ed')]}),
                prodEditor: await C.sub('A4', {decisions: PROD, participants: [C.part('se'), rec('pe')]}),
                copyediting: await C.sub('A5', {decisions: SKIP, participants: [C.part('se'), rec('se2')]}),
                review: await C.sub('A6', {decisions: VIA.slice(0, -1), ...round, participants: [C.part('se'), rec('se2')]}),
                reviewAlone: await C.sub('A7', {decisions: VIA.slice(0, -1), ...round, participants: [rec('se2')]}),
            };
            for (const [name, x] of [['beside', 'se2'], ['beside', 'se'], ['alone', 'se2'], ['editor', 'ed'], ['prodEditor', 'pe']]) {
                await k.step(`${name} ${x}`, async () => {
                    await k.as(C.path, C.u(x)); const id = subs[name].submissionId; const o = {read: brief(await k.wf(C.path, id, {name: `${name}-${x}`}))};
                    if (x === 'se') return o;
                    o.upload = await openUpload(k, `${name}-${x}-upload`, FIX('notes.md')); await k.wf(C.path, id, {name: `${name}-${x}-2`});
                    o.assign = await readAssign(k, C.path, `${name}-${x}-assign`); await k.wf(C.path, id, {name: `${name}-${x}-3`});
                    o.schedule = await pressSchedule(k, `${name}-${x}-schedule`); return o;
                });
            }
            await k.step('copyediting se2', async () => { await k.as(C.path, C.u('se2')); return brief(await k.wf(C.path, subs.copyediting.submissionId, {key: 'workflow_4', name: 'copy-se2'})); });
            for (const name of ['review', 'reviewAlone']) await k.step(`${name} se2`, async () => { await k.as(C.path, C.u('se2')); return brief(await k.wf(C.path, subs[name].submissionId, {key: `workflow_3_${subs[name].reviewRounds[0].id}`, name: `${name}-se2`})); });
        });

        await run('author', async (k) => {
            const C = await seedCtx(tag('u33v1u'), R, {context: {supportedLocales: ['en', 'fr_CA']}}); const {page} = k;
            const round = {reviewRounds: [{reviewers: [{username: C.u('rev'), status: 'completed'}]}]};
            const subs = {
                submission: await C.sub('S1', {participants: [C.part('se')]}), review: await C.sub('S2', {decisions: VIA.slice(0, -1), ...round, participants: [C.part('se')]}),
                copyediting: await C.sub('S3', {decisions: SKIP, participants: [C.part('se')]}), production: await C.sub('S4', {decisions: PROD, participants: [C.part('se')]}),
                french: await C.sub('S5', {locale: 'fr_CA', title: {fr_CA: 'K1 S5 français'}, abstract: {fr_CA: '<p>Résumé</p>'}, decisions: PROD, participants: [C.part('se')]}).catch((e) => { k.facts.errors.push({frenchSeed: String(e).slice(0, 400)}); return null; }),
            };
            await k.as(C.path, C.u('au'));
            for (const [name, sub] of Object.entries(subs)) {
                if (!sub) continue;
                await k.step(`author ${name}`, async () => {
                    await page.goto(app.url(`/index.php/${C.path}/dashboard/mySubmissions`)); await idle(page); await sleep(400);
                    await page.locator('main tr').filter({has: page.locator('td, th').filter({hasText: new RegExp(`^\\s*${sub.submissionId}\\s*$`)})}).getByRole('button', {name: /View/}).first().click(); await page.locator('[data-cy^="workflow-"]').first().waitFor({timeout: T});
                    const o = {landing: brief(await k.now(`${name}-landing`))};
                    await page.locator('[role=dialog] nav a').filter({hasText: /^\s*Production\s*$/}).first().click(); await sleep(500); o.production = brief(await k.now(`${name}-production`)); return o;
                });
            }
            for (const name of ['copyediting', 'french']) if (subs[name]) await k.step(`se ${name}`, async () => { await k.as(C.path, C.u('se')); return brief(await k.wf(C.path, subs[name].submissionId, {name: `${name}-se`})); });
        });

        await run('arrival', async (k) => {
            const C = await seedCtx(tag('u33v1v'), R); const {page} = k; const P = await C.sub('V1', {decisions: SKIP, participants: [C.part('se')]}); const id = P.submissionId;
            await k.as(C.path, C.u('se'));
            await k.step('three copyedited files', async () => {
                const out = [];
                for (const f of ['article.pdf', 'notes.md', 'notes.docx']) {
                    await k.wf(C.path, id, {key: 'workflow_4', name: `copy-${f}`});
                    await page.getByRole('button', {name: 'Upload/Select Files', exact: true}).nth(1).click(); await idle(page);
                    const w = page.getByRole('dialog').filter({has: page.locator('input[name="allStages"]')}).last(); await w.waitFor({timeout: T});
                    await w.getByRole('link', {name: /Upload File/}).first().click(); const z = page.getByRole('dialog').filter({has: page.locator('div[id^="fileUploadWizard"]')}).last(); await z.locator('input[type="file"]').waitFor({state: 'attached', timeout: T});
                    await wizard(page, z, FIX(f)); await sleep(800); await idle(page);
                    const top = page.locator('[role=dialog]:visible').last(); const ticks = await top.locator('input[type=checkbox]:checked').count();
                    await top.locator('button, a').filter({hasText: /^\s*OK\s*$/}).last().click(); await idle(page); await sleep(700); out.push({f, ticks});
                }
                const r = await k.wf(C.path, id, {key: 'workflow_4', name: 'copy-three'}); return {out, blocks: r.blocks};
            });
            await k.step('before', async () => brief(await k.wf(C.path, id, {name: 'production-before'})));
            await k.step('send', async () => {
                await k.wf(C.path, id, {key: 'workflow_4', name: 'copy-send'});
                k.onPage = async (i, out) => { const c = page.locator('main li, main tr, main label, main div').filter({hasText: 'notes.docx'}).filter({has: page.locator('input[type=checkbox]')}).last().locator('input[type=checkbox]').first(); if (await c.isVisible().catch(() => false)) { await c.click(); await sleep(300); const s = await k.snap('send-unticked'); out.unticked = {file: s.file, checked: await page.locator('main input[type=checkbox]').evaluateAll((e) => e.map((x) => x.checked))}; } };
                return record_(k, 'Send To Production', 'send');
            });
            await k.step('after', async () => brief(await k.wf(C.path, id, {name: 'production-after'})));
            await k.step('unassigned mgr after', async () => { await k.as(C.path, C.u('mgr')); return brief(await k.wf(C.path, id, {name: 'production-after-mgr'})); });
        });

        await run('published', async (k) => {
            const C = await seedCtx(tag('u33v1p'), R); const P = await C.sub('B1', {decisions: PROD, published: true, participants: ['se', 'le'].map((x) => C.part(x)).concat(C.part('se2', {recommendOnly: true}))}); const id = P.submissionId;
            for (const x of ['ed', 'se', 'le', 'se2']) await k.step(`published ${x}`, async () => { await k.as(C.path, C.u(x)); return brief(await k.wf(C.path, id, {name: `pub-${x}`})); });
            await k.step('published au', async () => { await k.as(C.path, C.u('au')); return brief(await k.wf(C.path, id, {view: 'mySubmissions', name: 'pub-au'})); });
            if (isOMP) await k.step('back on published', async () => { await k.as(C.path, C.u('ed')); await k.wf(C.path, id, {name: 'pub-ed-2'}); const o = await record_(k, 'Back To Copyediting', 'pub-back'); o.after = brief(await k.wf(C.path, id, {name: 'pub-after'})); return o; });
        });

        await run('leave', async (k) => {
            const C = await seedCtx(tag('u33v1l'), R); const {page} = k; const P = await C.sub('L1', {decisions: PROD, participants: [C.part('se')]}); const id = P.submissionId; await k.as(C.path, C.u('se'));
            for (const way of ['Close', 'Cancel', 'reload']) for (const caret of ['in', 'out']) {
                await k.step(`assign ${way} caret ${caret}`, async () => {
                    await k.wf(C.path, id, {name: `as-${way}-${caret}`}); const w = await panelOf(k, C.path).openAssign(); await w.chooseRole(ROLE_LABEL.le); await w.search('Leo Layout'); await w.choosePerson('Leo Layout'); await w.typeMessage('Unsaved words');
                    if (caret === 'out') { await w.root.locator('h1').first().click(); await sleep(300); }
                    const n0 = k.asked.length; const s = await k.snap(`as-${way}-${caret}-typed`);
                    if (way === 'reload') await page.reload(); else if (way === 'Close') await w.closeControl().click(); else await w.cancelLink().click();
                    await sleep(1500); const r = await k.now(`as-${way}-${caret}-left`); const again = await k.wf(C.path, id, {name: `as-${way}-${caret}-again`});
                    return {file: s.file, asked: k.asked.slice(n0), dialogs: r.dialogs, participants: again.participants, blocks: again.blocks};
                });
                await k.step(`add ${way} caret ${caret}`, async () => {
                    await k.wf(C.path, id, {name: `add-${way}-${caret}`}); const a = await openAdd(k, `add-${way}-${caret}-open`); await a.form.locator('input[name="subject"]').fill('Unsaved subject');
                    if (caret === 'out') { await a.form.locator('input[name="subject"]').blur(); await sleep(300); }
                    const n0 = k.asked.length; const w = page.getByRole('dialog').filter({has: a.form}).last();
                    if (way === 'reload') await page.reload(); else if (way === 'Close') await w.getByRole('button', {name: 'Close', exact: true}).click(); else await w.getByRole('link', {name: 'Cancel', exact: true}).click();
                    await sleep(1500); const r = await k.now(`add-${way}-${caret}-left`); const again = await k.wf(C.path, id, {name: `add-${way}-${caret}-again`});
                    return {asked: k.asked.slice(n0), dialogs: r.dialogs, blocksAtOnce: r.blocks, blocks: again.blocks};
                });
            }
        });
    }

    await run('newctx', async (k) => {
        const {page} = k; const c = tag('u33v1c');
        const STAGES = isOPS ? ['Production'] : isOMP ? ['Submission', 'Internal Review', 'External Review', 'Copyediting', 'Production'] : ['Submission', 'Review', 'Copyediting', 'Production'];
        const rolesOf = async (ctx, name) => {
            const tab = new RolesTab(page, ctx, {stages: STAGES}); tab.stages = STAGES; await page.goto(app.url(`/index.php/${ctx}/management/settings/access#roles`)); await idle(page);
            await page.locator('#roles-button').click(); await idle(page); await sleep(800); await idle(page); const s = await k.snap(name);
            const rows = await page.locator('#roleGridContainer tbody tr.gridRow:visible').evaluateAll((trs) => trs.map((tr) => ({name: tr.querySelector('[id$="-name"] .label')?.innerText.trim(), level: tr.querySelector('[id$="-roleId"] .label')?.innerText.trim(), boxes: [...tr.querySelectorAll('input[type=checkbox]')].map((b) => (b.checked ? 1 : 0)).join('')})));
            return {file: s.file, columns: (await page.locator('#roleGridContainer thead th').allInnerTexts()).map((x) => flat(x)), rows: rows.map((r) => `${r.name} | ${r.level} | ${r.boxes}`).sort()};
        };
        await k.step('made on screen', async () => {
            await k.as('index', 'admin').catch(async () => { await signIn(page, 'admin'); }); await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page);
            await page.locator('#contextGridContainer a[id*="createContext"]').first().click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
            const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first();
            await f.locator('[id^="context-name-control"]').first().fill(`K1 made ${c}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(c);
            await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
            await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const st = (await w).status(); await sleep(2500); await idle(page);
            return {status: st, roles: await rolesOf(c, 'made-roles')};
        });
        await k.step('seeded', async () => { const C = await seedCtx(tag('u33v1d'), [['mgr', 'manager', 'Mira', 'Manager']]); return rolesOf(C.path, 'seeded-roles'); });
    });

    if (isOPS) await run('ops', async (k) => {
        const {page} = k; const wiz = require(path.join(app.suiteDir, 'pages/SubmissionWizardPages.js'));
        const R = [['mgr', 'manager', 'Mira', 'Manager'], ['mgr2', 'manager', 'Mel', 'Managertwo'], ['mod', 'sectionEditor', 'Mo', 'Moderator'], ['mod2', 'sectionEditor', 'Rec', 'Recommender'], ['mod3', 'sectionEditor', 'Una', 'Unassigned'], ['eb', 'editorialBoardMember', 'Eb', 'Board'], ['au', 'author', 'Ava', 'Author'], ['au2', 'author', 'Bo', 'Stranger']];
        // a section with no abstract word limit stored makes "Title & Abstract" answer 500 (NOTES.md): Z keeps the server's own, C has one
        const C = await seedCtx(tag('u33v1o'), R, {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]});
        const Z = await seedCtx(tag('u33v1z'), R);
        const q1 = await C.sub('Q1', {participants: [C.part('mod'), C.part('eb'), C.part('mgr2')]});
        const q2 = await C.sub('Q2', {participants: [C.part('mod2', {recommendOnly: true})]});
        const q2b = await C.sub('Q2b', {participants: [C.part('mod'), C.part('mod2', {recommendOnly: true})]});
        const d1 = await C.sub('D1', {decisions: ['decline'], participants: [C.part('mod'), C.part('mod2', {recommendOnly: true})]});
        const d2 = await C.sub('D2', {participants: [C.part('mod')]});
        const q3 = await C.sub('Q3', {published: true, participants: [C.part('mod')]});
        const okError = async () => { const b = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}); if (await b.count()) { await b.last().click(); await sleep(700); return true; } return false; };
        for (const x of ['admin', 'mgr', 'mgr2', 'mod', 'mod3', 'eb', 'au', 'au2']) await k.step(`Q1 ${x}`, async () => {
            await k.as(C.path, x === 'admin' ? 'admin' : C.u(x)); const o = {editorial: brief(await k.wf(C.path, q1.submissionId, {name: `q1-${x}`}))};
            if (x === 'eb') { await okError(); const s = await k.snap('q1-eb-after-ok'); o.list = {file: s.file, main: flat(s.text.main, 400)}; return o; }
            if (o.editorial.sec && o.editorial.sec.includes('Assign')) { o.assign = await readAssign(k, C.path, `q1-${x}-assign`); await k.wf(C.path, q1.submissionId, {name: `q1-${x}-2`}); }
            if (o.editorial.actions && o.editorial.actions.length) o.schedule = await pressSchedule(k, `q1-${x}-post`);
            if (x === 'mod') { await k.wf(C.path, q1.submissionId, {name: 'q1-mod-3'}); const a = await openAdd(k, 'q1-mod-add'); delete a.form; o.add = a; }
            return o;
        });
        for (const [q, id] of [['Q2', q2], ['Q2b', q2b], ['D1', d1]]) await k.step(`${q} mod2 recommend-only`, async () => { await k.as(C.path, C.u('mod2')); const o = {read: brief(await k.wf(C.path, id.submissionId, {name: `${q}-mod2`}))}; if (q === 'Q2') { o.assign = await readAssign(k, C.path, 'Q2-mod2-assign'); await k.wf(C.path, id.submissionId, {name: 'Q2-mod2-2'}); o.post = await pressSchedule(k, 'Q2-mod2-post'); } return o; });
        for (const x of ['mod', 'mgr', 'admin']) await k.step(`D1 ${x}`, async () => { await k.as(C.path, x === 'admin' ? 'admin' : C.u(x)); return brief(await k.wf(C.path, d1.submissionId, {name: `d1-${x}`})); });
        const authorPages = async (id, name) => {
            const o = {landing: brief(await k.wf(C.path, id, {key: null, view: 'mySubmissions', name: `${name}-landing`}))}; o.landing.main = flat(await page.locator('[data-cy="workflow-primary-items"]').innerText().catch(() => null), 500);
            o.error = await okError(); o.status = flat((await page.locator('[role=dialog]').first().innerText()).match(/Status:\s*\S+/)?.[0]); o.discussions = [];
            const e = page.locator('[role=dialog] nav a').filter({hasText: /^\s*Discussions\s*$/}); if (await e.count()) { await e.first().click(); await sleep(600); o.discussions = brief(await k.now(`${name}-discussions`)); const a = await openAdd(k, `${name}-add`); delete a.form; o.add = a; } return o;
        };
        const list = async (view, name) => { await page.goto(app.url(`/index.php/${C.path}/dashboard/mySubmissions${view ? `?currentViewId=${view}` : ''}`)); await idle(page); await sleep(500); const s = await k.snap(name); return {file: s.file, main: flat(s.text.main, 700)}; };
        await k.step('author queued', async () => { await k.as(C.path, C.u('au')); return authorPages(q1.submissionId, 'au-q1'); });
        await k.step('author list before', async () => list(null, 'au-list-before'));
        const since = new Date();
        await k.step('mod declines D2', async () => { await k.as(C.path, C.u('mod')); await k.wf(C.path, d2.submissionId, {name: 'd2-mod'}); return record_(k, 'Decline Submission', 'd2-decline'); });
        await k.step('author list after', async () => { await k.as(C.path, C.u('au')); return list(null, 'au-list-after'); });
        await k.step('author declined', async () => authorPages(d2.submissionId, 'au-d2'));
        await k.step('author Tasks after the decline', async () => { await page.goto(app.url(`/index.php/${C.path}/dashboard/mySubmissions`)); await idle(page); return tasks(k, 'au-tasks'); });
        await k.step('mail', async () => { const m = await app.mail.find({to: `${C.u('au')}@mail.test`, since}).catch((e) => String(e).slice(0, 200)); return m && m.Subject ? {subject: m.Subject} : m; });
        await k.step('mgr reverts D2', async () => { await k.as(C.path, C.u('mgr')); await k.wf(C.path, d2.submissionId, {name: 'd2-mgr'}); return record_(k, 'Revert Decline', 'd2-revert'); });
        await k.step('two versions', async () => {
            await k.as(C.path, C.u('mgr')); const o = {posted: brief(await k.wf(C.path, q3.submissionId, {name: 'q3-mgr'}))}; await page.locator('[role=dialog] nav a').filter({hasText: /^\s*Title & Abstract\s*$/}).first().click(); await k.now('q3-mgr-title');
            await page.locator('[data-cy="workflow-controls-right"] button').filter({hasText: 'Create New Version'}).click(); await sleep(700); await page.getByRole('dialog').getByRole('button', {name: 'Yes', exact: true}).click(); await sleep(1500); o.made = brief(await k.now('q3-mgr-version'));
            await k.as(C.path, C.u('au')); o.author = await authorPages(q3.submissionId, 'au-q3'); return o;
        });
        await k.step('own section, "Post the preprint"', async () => { const z = await Z.sub('Z1', {participants: [Z.part('mod')]}); await k.as(Z.path, Z.u('mod')); await k.wf(Z.path, z.submissionId, {name: 'z1-mod'}); return pressSchedule(k, 'z1-mod-post'); });
        await k.step('mgr "Delete" on D1', async () => {
            await k.as(C.path, C.u('mgr')); await k.wf(C.path, d1.submissionId, {name: 'd1-mgr-2'}); await k.action('Delete').click(); await sleep(700); const o = {asked: flat(await page.locator('[role=dialog]:visible').last().innerText())}; await k.snap('d1-delete');
            await page.locator('[role=dialog]:visible').last().getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(700); o.cancelled = brief(await k.now('d1-cancel')); await k.action('Delete').click(); await sleep(700);
            await page.locator('[role=dialog]:visible').last().getByRole('button', {name: /^(Confirm|OK|Yes)$/}).click(); await sleep(1500); const s = await k.snap('d1-deleted'); o.after = {file: s.file, url: page.url(), notices: s.notices, main: flat(s.text.main, 300)}; return o;
        });
        await k.step('submitted on the wizard', async () => {
            const dr = await C.sub('W1', {submitted: false}); await k.as(C.path, C.u('au')); await page.goto(app.url(wiz.wizardUrl(C.path, dr.submissionId))); await idle(page); await k.snap('w1-wizard'); await wiz.completeAndSubmitDraft(page, {galley: true}); await k.snap('w1-complete');
            await k.as(C.path, C.u('mgr')); return brief(await k.wf(C.path, dr.submissionId, {key: null, name: 'w1-mgr'}));
        });
    });
});
