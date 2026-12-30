// U35 "Stage participants" on stable-3_5_0, claim check chunk K1: the "Participants" panel by role and stage, the
// roles "Assign" offers, one assignment on every stage of its role, a disabled account or an ended role, a role's
// "Stage Assignment", recommend-only and metadata options (the spec's Purpose, Actors, the roles table, Rules 1, 2
// and 13, Settings' three role options, register A2, A8, A19, OPS1), on OJS, OMP and OPS.
// Entry script. It reads one other file: ../../U06-stable-3_5_0/K1/lib.js (the invitation wizard's steps, for the
// role given back in part `disabled`). No assertions: every screen is saved with screen() as
// <part>-<nn>-<name>-<run>-<app>.json (and .png), what a part read is in <part>-facts-<run>-<app>.json; a step that
// fails is a FAILED line and an entry under `errors`, and the part goes on.
//
// Re-run, each part twice (PROBE_RUN=s1, then s2), the version's probe servers up. Each part seeds its own scratch
// context, accounts and submissions and touches nothing else:
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U35-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 PART=<part> \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U35-stable-3_5_0/K1/k1.js
//
// PART (a comma-separated list; the default is every part):
//   roles     one submission in Production with every role assigned: each assigned role on every stage entry, the
//             panel, its rows and every row's menu
//   others    the same submission for people not assigned (managers of each kind, the rest), a manager and an Editor
//             assigned as Copyeditor, a manager who is its Author or its reviewer, the author-level roles
//   unreached a submission still at Submission (a press's also sent past Internal Review, and in it): every entry
//             pressed as six roles, "Assign" pressed on the unreached ones
//   recs      recommend-only editors: every entry, "Assign", the row menus, the boxes of each "Edit"; the deciding
//             editor removed by a recommending one, and a new one assigned
//   offered   the role list of every stage's "Assign", opened three times; the two boxes per role
//   rule2     assigned from the first stage with a message, read on every stage, a second role, "Edit", "Remove",
//             "Notify", "Login As" and "Logout as"
//   edit      a Section Editor's, Guest Editor's and manager's "Edit" on the Author's row; "Remove" on an Editor's
//             row and on their own
//   settings  the role forms; a stage unticked and ticked in the form and in the list; the last box; a manager-level
//             role's form saved
//   options   recommend-only and "Permit submission metadata edit." at both ends: "Assign", earlier assignments on
//             two submissions, an author's submission through the wizard, the automatic email
//   disabled  "Disable User", "Enable User", "Remove User", "Remove Role" with another role left, the role given back
//   dash      (OJS OMP) "Needs editor" › "Assign Editor"; OPS: its list has neither
//   newctx    a journal made on "Create Journal": the Roles list, the options, the roles "Assign" offers
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, idle, tag, sql, drainJobs} = require('../../../probe');
const INV = require('../../U06-stable-3_5_0/K1/lib.js');

const LINE = path.join(__dirname, '../../../../..');
const pages = (f) => require(path.join(LINE, 'shared/playwright/pages', f));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const T = 30_000;
const WANT = process.env.PART ? process.env.PART.split(',') : null;
const REC = 'This role is only allowed to recommend a review decision and will require an authorised editor to record a final decision.';
const META = 'Permit submission metadata edit.';

/** The open workflow window as data. */
const readWf = (page) => page.evaluate(() => {
    const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
    const name = (b) => (b.getAttribute('aria-label') || b.innerText || '').replace(/\s+/g, ' ').trim();
    const dlgs = [...document.querySelectorAll('[role=dialog]')].filter(vis);
    const root = dlgs.find((d) => d.querySelector('[data-cy^="workflow-"], nav')) || null;
    const dialogs = dlgs.filter((d) => d !== root).map((d) => t(d).slice(0, 400));
    if (!root) return {open: false, dialogs, url: location.href, main: t(document.querySelector('main') || document.body).slice(0, 400)};
    const q = (s) => root.querySelector(`[data-cy="${s}"]`);
    const sec = q('workflow-secondary-items'), prim = q('workflow-primary-items'), act = q('workflow-action-items');
    const h = sec ? [...sec.querySelectorAll('h3')].filter(vis).find((x) => /^\s*participants\s*$/i.test(x.textContent)) : null;
    let box = h; while (box && box !== sec && !box.querySelector('ul')) box = box.parentElement;
    const x = (e) => Math.round(e.getBoundingClientRect().left), y = (e) => Math.round(e.getBoundingClientRect().top);
    const lis = box ? [...box.querySelectorAll('li')].filter(vis).filter((l) => l.querySelector('button')) : [];
    const nav = root.querySelector('nav');
    return {
        open: true, url: location.href, heading: [...root.querySelectorAll('h2')].filter(vis).map(t).join(' | '),
        menu: nav ? nav.innerText.split('\n').map((l) => l.trim()).filter(Boolean) : null,
        panel: !!h, place: h ? {heading: [x(h), y(h)], primary: prim ? x(prim) : null, assign: [...box.querySelectorAll('button')].filter(vis).filter((b) => /^\s*Assign\s*$/.test(b.innerText)).map((b) => [x(b), y(b)])[0] || null} : null,
        top: box ? [...box.querySelectorAll('button, a')].filter(vis).filter((b) => !b.closest('li')).map(name) : [],
        rows: lis.map((l) => l.innerText.split('\n').map((s) => s.trim()).filter((s) => s && !/More Actions$/.test(s)).join(' / ')),
        rowButtons: lis.map((l) => [...l.querySelectorAll('button')].map(name).join(', ')),
        extra: box ? [...box.querySelectorAll('li')].filter(vis).filter((l) => !l.querySelector('button')).map(t) : [],
        actions: act ? [...act.querySelectorAll('button')].filter(vis).map(t) : [],
        primary: prim ? t(prim).slice(0, 260) : null, secondary: sec ? t(sec).slice(0, 700) : null, dialogs,
    };
});

forEachApp(async (app) => {
    const isOPS = app.name === 'ops', isOMP = app.name === 'omp', isOJS = app.name === 'ojs';
    const {ParticipantsPanel, AssignParticipantWindow} = pages('StageParticipantsPages.js');
    const {RolesTab} = pages('RolesConfigurationPages.js');
    const {UsersListPage, RemoveUserDialog} = pages('UsersManagementPages.js');
    const STAGES = isOPS ? ['Production'] : isOMP ? ['Submission', 'Internal Review', 'External Review', 'Copyediting', 'Production'] : ['Submission', 'Review', 'Copyediting', 'Production'];
    const L = {se: isOMP ? 'Series editor' : isOPS ? 'Moderator' : 'Section editor', ed: isOMP ? 'Press editor' : 'Journal editor', mgr: isOMP ? 'Press manager' : isOPS ? 'Preprint Server manager' : 'Journal manager',
        pe: 'Production editor', ge: 'Guest editor', ce: 'Copyeditor', au: 'Author', fu: 'Funding coordinator', le: 'Layout Editor', eb: 'Editorial Board Member'};
    const VIA = isOMP ? ['sendInternalReview', 'sendExternalReview', 'accept', 'sendToProduction'] : ['sendExternalReview', 'accept', 'sendToProduction'];
    const REVIEW = isOMP ? ['skipInternalReview'] : ['sendExternalReview'];

    // [key, scenario role(s), given, family]
    const REG = isOPS ? [['mgr', 'manager', 'Mira', 'Manager'], ['mgr2', 'manager', 'Mel', 'Othermanager'], ['se', 'sectionEditor', 'Sid', 'Moderator'], ['se4', 'sectionEditor', 'Ada', 'Zebra'], ['eb', 'editorialBoardMember', 'Eb', 'Board'], ['au', 'author', 'Ava', 'Author'], ['rd', 'reader', 'Rosa', 'Reader']] : [
        ['mgr', 'manager', 'Mira', 'Manager'], ['ed', 'editor', 'Edda', 'Editor'], ['pe', 'productionEditor', 'Pat', 'Production'], ['se', 'sectionEditor', 'Sid', 'Section'], ['se4', 'sectionEditor', 'Ada', 'Zebra'],
        ...(isOJS ? [['ge', 'guestEditor', 'Gus', 'Guest']] : []), ['fu', 'funding', 'Fay', 'Funding'], ['ce', 'copyeditor', 'Cora', 'Copyeditor'], ['mk', 'marketing', 'Mark', 'Marketing'],
        ['de', 'designer', 'Dee', 'Designer'], ['ix', 'indexer', 'Ida', 'Indexer'], ['le', 'layoutEditor', 'Leo', 'Layout'], ['pr', 'proofreader', 'Pia', 'Proof'],
        ['tr', 'translator', 'Tia', 'Translator'], ...(isOMP ? [['ve', 'volumeEditor', 'Vic', 'Volume'], ['ca', 'chapterAuthor', 'Cal', 'Chapter']] : []),
        ['au', 'author', 'Ava', 'Author'], ['rev', 'externalReviewer', 'Rowan', 'Reviewer'], ['rd', 'reader', 'Rosa', 'Reader'], ['eb', 'editorialBoardMember', 'Eb', 'Board']];

    async function seedCtx(t, users, extra = {}) {
        const {userExtra = {}, ...rest} = extra;
        const body = {tag: t, context: {name: `U35 K1 ${t}`, acronym: 'U35K1', contactName: 'K1 Contact', contactEmail: `${t}contact@mail.test`}, ...(isOPS && !rest.sections ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), ...rest,
            users: users.map(([k, role, g, f]) => ({username: `${t}${k}`, roles: [].concat(role), givenName: g, familyName: f, ...(userExtra[k] || {})}))};
        const ctx = await app.api.createContext(body);
        const role = Object.fromEntries(users.map(([k, r]) => [k, [].concat(r)[0]]));
        const C = {path: ctx.path || t, id: ctx.contextId, u: (k) => (k === 'admin' ? 'admin' : `${t}${k}`), part: (k, o = {}) => ({username: `${t}${k}`, role: role[k], ...o}), full: (k) => { const r = users.find((x) => x[0] === k); return `${r[2]} ${r[3]}`; }, mail: (k) => `${t}${k}@mail.test`};
        C.sub = async (name, spec = {}) => { const s = await app.api.createSubmission({tag: `${t}${name}`, context: C.path, submitter: C.u('au'), title: `K1 ${name} ${t}`, ...spec}); return {id: s.submissionId, stageId: s.stageId, rounds: s.reviewRounds || [], title: spec.title || `K1 ${name} ${t}`}; };
        return C;
    }
    /** The stage entries of a submission with their address keys. */
    const entries = (s) => {
        if (isOPS) return [{n: 'Production', id: 5, key: 'workflow_5'}];
        const r = (st) => { const l = s.rounds.filter((x) => x.stageId === st); return l.length ? `workflow_${st}_${l[l.length - 1].id}` : null; };
        return [{n: 'Submission', id: 1, key: 'workflow_1'}, ...(isOMP ? [{n: 'Internal Review', id: 2, key: r(2)}] : []), {n: isOMP ? 'External Review' : 'Review', id: 3, key: r(3)}, {n: 'Copyediting', id: 4, key: 'workflow_4'}, {n: 'Production', id: 5, key: 'workflow_5'}];
    };

    const run = async (part, fn) => {
        if (WANT && !WANT.includes(part)) return;
        const facts = {part, startedAt: new Date().toISOString(), errors: []};
        const {page, close} = await launch(app);
        const asked = [];
        page.on('dialog', (d) => { asked.push({type: d.type(), message: d.message()}); d.accept().catch(() => {}); });
        let n = 0, who = null;
        const k = {
            page, facts, asked,
            async snap(name) { n += 1; const f = `${part}-${String(n).padStart(2, '0')}-${name}`; const s = await screen(page); record(f, s); await shot(page, f).catch(() => {}); return {...s, file: f}; },
            async step(name, f) {
                try { const o = await f(); if (o !== undefined) facts[name] = o; console.log(`[${app.name} ${part}] ${name}: ${JSON.stringify(o === undefined ? 'done' : o).slice(0, 1800)}`); return o; } catch (e) {
                    const m = String(e.stack || e).split('\n').slice(0, 5).join(' | ').slice(0, 700);
                    facts.errors.push({name, error: m}); console.log(`[${app.name} ${part}] ${name} FAILED: ${m}`); await k.snap(`FAILED-${name.replace(/[^a-z0-9]+/gi, '-')}`).catch(() => {}); return null;
                } finally { record(`${part}-facts`, facts); }
            },
            async as(C, u) { const w = `${C.path}/${u}`; if (who === w) return; await signIn(page, C.u(u), {contextPath: C.path}); await idle(page); who = w; },
            forget() { who = null; },
            async now(name) { await idle(page); await sleep(400); await idle(page); const r = await readWf(page); const s = await k.snap(name); return {...r, file: s.file, notices: s.notices}; },
            async wf(C, s, e, name, view = 'editorial') {
                await page.goto(app.url(`/index.php/${C.path}/dashboard/${view}?workflowSubmissionId=${s.id}${e && e.key ? `&workflowMenuKey=${e.key}` : ''}`)); await idle(page);
                await page.locator('[data-cy^="workflow-"], [role=dialog]').first().waitFor({timeout: 12_000}).catch(() => {});
                await page.locator('[data-cy="workflow-secondary-items"] li').first().waitFor({timeout: 4000}).catch(() => {});
                return k.now(name);
            },
            async press(label, name) { await page.locator('[role=dialog] nav a').filter({hasText: new RegExp(`^\\s*${esc(label)}\\s*$`)}).first().click(); await sleep(500); return k.now(name); },
            async okError() { const b = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}); if (await b.count()) { await b.last().click(); await sleep(700); return true; } return false; },
        };
        try { await fn(k); } catch (e) { console.log(`[${app.name} ${part}] part FAILED: ${String(e.stack || e).slice(0, 700)}`); facts.errors.push({part: String(e.stack || e).slice(0, 700)}); }
        facts.browserQuestions = asked; facts.endedAt = new Date().toISOString(); record(`${part}-facts`, facts);
        await close();
    };
    const panelOf = (k, C) => new ParticipantsPanel(k.page, C.path, {});
    const brief = (r) => (r.open ? {file: r.file, heading: r.heading, panel: r.panel, place: r.place, top: r.top, rows: r.rows, ...(r.panel ? {} : {primary: r.primary}), ...(r.extra.length ? {extra: r.extra} : {}), actions: r.actions, dialogs: r.dialogs, ...(r.notices && r.notices.length ? {notices: r.notices} : {})} : {file: r.file, open: false, url: r.url.replace(/^https?:\/\/[^/]+/, ''), dialogs: r.dialogs, main: r.main});
    /** Every row's menu, opened and closed with its own button. */
    async function menus(k, max = 99) {
        const btns = k.page.locator('[data-cy="workflow-secondary-items"] li button[aria-haspopup="menu"]'); const out = [];
        for (let i = 0; i < Math.min(await btns.count(), max); i++) {
            await btns.nth(i).click(); await k.page.getByRole('menuitem').first().waitFor({timeout: 6000});
            const items = (await k.page.getByRole('menuitem').allTextContents()).map((x) => flat(x));
            await btns.nth(i).click(); await k.page.getByRole('menuitem').first().waitFor({state: 'hidden', timeout: 6000});
            const li = await k.page.locator('[data-cy="workflow-secondary-items"] li').filter({has: k.page.locator('button[aria-haspopup="menu"]')}).nth(i).innerText();
            out.push(`${li.split('\n').map((s) => s.trim()).filter((s) => s && !/More Actions$/.test(s)).slice(1).join(' / ')}: ${items.join(', ')}`);
        }
        return out;
    }
    const boxes = async (w) => { const b = async (l) => ((await l.count()) && (await l.isVisible()) ? ((await l.isChecked()) ? 'ticked' : 'unticked') : 'absent'); return {recommendOnly: await b(w.recommendOnlyBox()), permissions: await b(w.metadataBox())}; };
    async function editBoxes(k, C, name, role, file) {
        const w = await panelOf(k, C).openEdit(name, role); await idle(k.page); await sleep(300); const s = file ? await k.snap(file) : null;
        const o = {...(s ? {file: s.file} : {}), ...(await boxes(w)), text: flat(await w.root.innerText(), 160)}; await w.cancel(); await sleep(700); await idle(k.page); return o;
    }
    /** "Assign" pressed: the title, the roles in order and the chosen one; left by "Cancel". */
    async function readAssign(k, C, name) {
        const b = panelOf(k, C).assignButton(); if (!(await b.count())) return {assign: false};
        const w = await panelOf(k, C).openAssign(); await idle(k.page); await sleep(300); const s = await k.snap(name);
        const o = {file: s.file, title: flat(await w.title().innerText()), roles: await w.roleOptions(), chosen: await w.selectedRole()}; await w.cancel(); await sleep(700); await idle(k.page); return o;
    }
    async function assign(k, C, {role, person, message, type, name}) {
        const w = await panelOf(k, C).openAssign(); await w.chooseRole(role); await w.search(person); await w.choosePerson(person); const b = await boxes(w);
        const templates = await w.templateOptions();
        if (message) { await w.chooseTemplate(message); if (type) await w.typeMessage(type); }
        const s = await k.snap(`${name}-filled`); await w.ok(); await sleep(500); const after = await k.now(`${name}-saved`); return {file: s.file, boxes: b, templates, after: brief(after)};
    }
    /** Who "Assign" › the role › "Search" lists. */
    async function people(k, C, role, name = '') {
        const w = await panelOf(k, C).openAssign(); const roles = await w.roleOptions(); if (!roles.includes(role)) { await w.cancel(); return {roles, missing: role}; }
        await w.chooseRole(role); await w.search(name); await idle(k.page); const list = await w.peopleNames(); await w.cancel(); await sleep(700); await idle(k.page); return list;
    }

    // ------------------------------------------------------------------------------------------------ roles, others
    const S1 = async (C) => {
        const keys = REG.map((r) => r[0]);
        return C.sub('S1', {...(isOPS ? {} : {decisions: VIA, reviewRounds: [...(isOMP ? [{stage: 'internal', reviewers: []}] : []), {...(isOMP ? {stage: 'external'} : {}), reviewers: [{username: C.u('rev')}, ...(C.mrv ? [{username: C.u('mrv')}] : [])]}]}),
            participants: (isOPS ? ['mgr2', 'se', 'se4'] : keys.filter((x) => !['mgr', 'au', 'rev', 'rd', 'eb'].includes(x))).map((x) => C.part(x)).concat(C.more || [])});
    };
    await run('roles', async (k) => {
        const C = await seedCtx(tag('u35k1r'), REG); const s = await S1(C); k.facts.context = C.path;
        for (const v of isOPS ? ['mgr2', 'se'] : ['ed', 'pe', 'se', ...(isOJS ? ['ge'] : []), 'fu', 'ce', 'mk', 'de', 'ix', 'le', 'pr']) for (const e of entries(s)) await k.step(`${v} ${e.n}`, async () => {
            await k.as(C, v); const r = await k.wf(C, s, e, `${v}-${e.id}`); const o = brief(r); if (r.panel) o.menus = await menus(k); return o;
        });
        for (const v of ['tr', ...(isOMP ? ['ve', 'ca'] : []), 'au'].filter((x) => !isOPS || x === 'au')) {
            await k.step(`${v} editorial`, async () => { await k.as(C, v); return brief(await k.wf(C, s, null, `${v}-editorial`)); });
            for (const e of entries(s)) await k.step(`${v} own ${e.n}`, async () => { await k.as(C, v); return brief(await k.wf(C, s, e, `${v}-own-${e.id}`, 'mySubmissions')); });
        }
        await loc(k.page, 'Participants column', k.page.locator('[data-cy="workflow-secondary-items"]'));
    });
    await run('others', async (k) => {
        const more = isOPS ? [['mau', ['manager', 'author'], 'Max', 'Manauthor'], ['se2', 'sectionEditor', 'Una', 'Unassigned']]
            : [['ed2', 'editor', 'Ernest', 'Unassigned'], ['pe2', 'productionEditor', 'Paul', 'Unassigned'], ['se2', 'sectionEditor', 'Una', 'Unassigned'], ...(isOJS ? [['ge2', 'guestEditor', 'Gil', 'Unassigned']] : []), ['ce2', 'copyeditor', 'Cid', 'Unassigned'], ['fu2', 'funding', 'Finn', 'Unassigned'],
                ['mce', ['manager', 'copyeditor'], 'Moe', 'Mancopy'], ['edc', ['editor', 'copyeditor'], 'Ern', 'Edcopy'], ['pse', ['productionEditor', 'sectionEditor'], 'Pru', 'Prodsection'], ['mau', ['manager', 'author'], 'Max', 'Manauthor'], ['mrv', ['manager', 'externalReviewer'], 'Mo', 'Manreviewer'], ['m3', 'manager', 'Mona', 'Thirdmanager']];
        const C = await seedCtx(tag('u35k1o'), [...REG, ...more]); k.facts.context = C.path;
        if (!isOPS) { C.mrv = true; C.more = [C.part('mce', {role: 'copyeditor'}), C.part('edc', {role: 'copyeditor'}), C.part('pse', {role: 'sectionEditor'})]; }
        const s = await S1(C); const own = await C.sub('Own', {submitter: C.u('mau'), participants: [C.part('se')]});
        for (const v of ['admin', 'mgr', ...(isOPS ? [] : ['ed2', 'pe2', 'mce', 'edc', 'pse', 'mrv'])]) for (const e of entries(s)) await k.step(`${v} ${e.n}`, async () => {
            await k.as(C, v); const r = await k.wf(C, s, e, `${v}-${e.id}`); const o = brief(r); if (r.panel && (e.id === 5 || (e.id === 4 && ['mce', 'edc'].includes(v)) || (v === 'pe2' && e.id === 1))) o.menus = await menus(k); return o;
        });
        for (const v of ['se2', ...(isOJS ? ['ge2'] : []), ...(isOPS ? [] : ['ce2', 'fu2', 'rev']), 'eb', 'rd']) await k.step(`${v} not assigned`, async () => { await k.as(C, v); return brief(await k.wf(C, s, entries(s)[0], `${v}-out`)); });
        if (!isOPS) await k.step('rev my submissions', async () => { await k.as(C, 'rev'); return brief(await k.wf(C, s, null, 'rev-mysub', 'mySubmissions')); });
        await k.step('manager who is its Author', async () => { await k.as(C, 'mau'); const r = await k.wf(C, own, entries(own)[0], 'mau-own'); const o = brief(r); await k.okError(); if (r.panel) o.menus = await menus(k).catch((e) => String(e.message).slice(0, 120)); o.author = brief(await k.wf(C, own, entries(own)[0], 'mau-own-author', 'mySubmissions')); return o; });
    });

    // ------------------------------------------------------------------------------------------------ unreached
    await run('unreached', async (k) => {
        const C = await seedCtx(tag('u35k1u'), REG); k.facts.context = C.path;
        const all = (isOPS ? ['se'] : ['ed', 'pe', 'se', ...(isOJS ? ['ge'] : []), 'fu', 'ce', 'le']).map((x) => C.part(x));
        const subs = {U1: await C.sub('U1', {participants: all})};
        if (isOMP) { subs.U2 = await C.sub('U2', {decisions: ['skipInternalReview'], participants: all}); subs.U3 = await C.sub('U3', {decisions: ['sendInternalReview'], participants: all}); }
        for (const [name, s] of Object.entries(subs)) for (const v of name === 'U1' ? ['mgr', ...(isOPS ? ['se'] : ['ed', 'pe', 'se', ...(isOJS ? ['ge'] : []), 'fu', 'ce', 'le'])] : ['mgr', 'se', 'fu']) await k.step(`${name} ${v}`, async () => {
            await k.as(C, v); const o = {}; const first = await k.wf(C, s, null, `${name}-${v}-opened`); o.opened = brief(first); o.menu = first.menu;
            for (const n of STAGES) { const r = await k.press(n, `${name}-${v}-${n.replace(/ /g, '')}`); o[n] = brief(r); if (r.panel) o[n].menus = await menus(k, 3); if (r.top.includes('Assign') && ['mgr', 'se', 'pe'].includes(v)) { o[n].assign = await readAssign(k, C, `${name}-${v}-${n.replace(/ /g, '')}-assign`); await k.wf(C, s, null, `${name}-${v}-again`); } }
            return o;
        });
    });

    // ------------------------------------------------------------------------------------------------ recs (v1, A2)
    await run('recs', async (k) => {
        const {page} = k;
        const R = [...REG, ['ser', 'sectionEditor', 'Rex', 'Recommender'], ['se2', 'sectionEditor', 'Sue', 'Newdecider'], ...(isOPS ? [['mgrr', 'manager', 'Mia', 'Recmanager']] : [['edr', 'editor', 'Erin', 'Receditor'], ...(isOJS ? [['ger', 'guestEditor', 'Gwen', 'Recguest']] : [])])];
        const C = await seedCtx(tag('u35k1v'), R); k.facts.context = C.path; const rec = {recommendOnly: true};
        const V1 = await C.sub('V1', {participants: [C.part('ser', rec), C.part('se'), ...(isOPS ? [] : [C.part('ce'), C.part('le')])]});
        const rr = isOPS ? {} : {decisions: REVIEW, reviewRounds: [{...(isOMP ? {stage: 'external'} : {}), reviewers: []}]};
        const V2 = await C.sub('V2', {...rr, participants: [C.part('ser', rec), C.part('se'), ...(isOPS ? [C.part('mgrr', rec), C.part('mgr2')] : [C.part('edr', rec), C.part('ed'), C.part('fu'), ...(isOJS ? [C.part('ge'), C.part('ger', rec)] : [])])]});
        const V3 = await C.sub('V3', {...rr, participants: [C.part('ser', rec), C.part('se')]});
        for (const v of ['ser', 'se', ...(isOPS ? [] : ['ce'])]) await k.step(`V1 ${v}`, async () => {
            await k.as(C, v); const o = {opened: brief(await k.wf(C, V1, null, `v1-${v}-opened`))};
            for (const n of STAGES) { const r = await k.press(n, `v1-${v}-${n.replace(/ /g, '')}`); o[n] = brief(r); if (r.panel) o[n].menus = await menus(k); if (r.top.includes('Assign')) { o[n].assign = await readAssign(k, C, `v1-${v}-${n.replace(/ /g, '')}-assign`); await k.wf(C, V1, null, `v1-${v}-again`); } }
            return o;
        });
        const e2 = entries(V2).find((x) => x.id === (isOPS ? 5 : 3));
        for (const v of isOPS ? ['ser', 'mgrr', 'se', 'mgr2', 'mgr'] : ['ser', 'edr', ...(isOJS ? ['ger', 'ge'] : []), 'se', 'ed', 'mgr']) await k.step(`V2 ${v}`, async () => {
            await k.as(C, v); const r = await k.wf(C, V2, e2, `v2-${v}`); const o = {...brief(r), menus: await menus(k), edits: {}};
            for (const line of o.menus.filter((m) => /: Edit,/.test(m))) { const [n, role] = line.split(':')[0].split(' / '); await k.wf(C, V2, e2, `v2-${v}-edit-from`); o.edits[`${n} (${role})`] = await editBoxes(k, C, n, role, `v2-${v}-edit-${n.split(' ')[0]}`); }
            return o;
        });
        const e3 = entries(V3).find((x) => x.id === (isOPS ? 5 : 3));
        await k.step('A2 before', async () => { await k.as(C, 'ser'); return brief(await k.wf(C, V3, e3, 'a2-before')); });
        await k.step('A2 remove the deciding editor', async () => { const d = await panelOf(k, C).openRemove(C.full('se'), L.se); const s = await k.snap('a2-dialog'); const o = {file: s.file, dialog: flat(await d.root.innerText())}; await d.root.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1200); o.after = brief(await k.now('a2-removed')); o.reload = brief(await k.wf(C, V3, e3, 'a2-reloaded')); return o; });
        await k.step('A2 manager assigns a new one', async () => { await k.as(C, 'mgr'); await k.wf(C, V3, e3, 'a2-mgr'); return assign(k, C, {role: L.se, person: C.full('se2'), name: 'a2-assign'}); });
        await k.step('A2 the recommending editor after', async () => { await k.as(C, 'ser'); return brief(await k.wf(C, V3, e3, 'a2-again')); });
        void page;
    });

    // ------------------------------------------------------------------------------------------------ offered
    await run('offered', async (k) => {
        const C = await seedCtx(tag('u35k1f'), REG); k.facts.context = C.path; const {page} = k;
        const s = await C.sub('O1', {...(isOPS ? {} : {decisions: VIA, reviewRounds: [...(isOMP ? [{stage: 'internal', reviewers: []}] : []), {...(isOMP ? {stage: 'external'} : {}), reviewers: []}]}), participants: [C.part('se4')]});
        for (const v of ['mgr', 'se4']) for (const e of entries(s)) await k.step(`${v} ${e.n}`, async () => {
            await k.as(C, v); const o = {reads: []};
            for (let i = 0; i < 3; i++) { await k.wf(C, s, e, `${v}-${e.id}-${i}`); const a = await readAssign(k, C, `${v}-${e.id}-assign-${i}`); o.title = a.title; o.reads.push(a.roles && a.roles.join(', ')); o.chosen = [...(o.chosen || []), a.chosen]; }
            if (v !== 'mgr') return o;
            await k.wf(C, s, e, `${v}-${e.id}-boxes-from`); const w = await panelOf(k, C).openAssign(); o.boxes = {};
            for (const role of await w.roleOptions()) { await w.chooseRole(role); await w.search(''); const l = await w.peopleNames(); if (!l.length) { o.boxes[role] = 'nobody'; continue; } await w.choosePerson(l[0]); await sleep(250); o.boxes[role] = {who: l[0], ...(await boxes(w))}; }
            await k.snap(`${v}-${e.id}-boxes`); await w.cancel(); await sleep(700); return o;
        });
        await loc(page, 'Assign: role list', page.locator('select[name="filterUserGroupId"]'));
    });

    // ------------------------------------------------------------------------------------------------ rule2
    await run('rule2', async (k) => {
        const {page} = k; const second = isOPS ? ['author', L.au] : ['copyeditor', L.ce];
        const C = await seedCtx(tag('u35k1t'), [...REG, ['two', ['sectionEditor', second[0]], 'Tess', 'Tworoles']]); k.facts.context = C.path;
        const s = await C.sub('T1', {...(isOPS ? {} : {decisions: VIA, reviewRounds: [...(isOMP ? [{stage: 'internal', reviewers: []}] : []), {...(isOMP ? {stage: 'external'} : {}), reviewers: []}]}), participants: [C.part('se')]});
        const E = entries(s); const first = E[0], last = E[E.length - 1], mid = isOPS ? first : E.find((x) => x.id === 4); const name = C.full('two');
        const everywhere = async (label) => { const o = {}; for (const e of E) { const r = await k.wf(C, s, e, `${label}-${e.id}`); o[e.n] = r.rows; } return o; };
        await k.as(C, 'mgr');
        await k.step('before', () => everywhere('before'));
        await k.step('assign with a message', async () => { await k.wf(C, s, first, 'assign-from'); const m = isOPS ? 'Discussion (Production)' : 'Discussion (Submission)'; return assign(k, C, {role: L.se, person: name, message: m, type: 'Welcome to the team.', name: 'assign'}); });
        await k.step('the discussion', async () => { const r = await k.wf(C, s, first, 'discussion'); return {primary: r.primary, rows: await page.locator('[role=dialog] tr.gridRow').allInnerTexts().then((x) => x.map((y) => flat(y, 160)))}; });
        await k.step('assigned', () => everywhere('assigned'));
        await k.step('offered again', async () => { const o = {}; await k.wf(C, s, first, 'again-first'); o.se = await people(k, C, L.se); await k.wf(C, s, first, 'again-first-2'); o.seByName = await people(k, C, L.se, name); await k.wf(C, s, mid, 'again-mid'); o.second = await people(k, C, second[1]); return o; });
        await k.step('second role', async () => { await k.wf(C, s, mid, 'second-from'); return assign(k, C, {role: second[1], person: name, name: 'second'}); });
        await k.step('two rows', () => everywhere('second'));
        await k.step('edit on the last stage', async () => { await k.wf(C, s, last, 'edit-from'); const w = await panelOf(k, C).openEdit(name, L.se); const b = await boxes(w); await w.recommendOnlyBox().check(); await k.snap('edit-ticked'); await w.ok(); const a = await k.now('edit-saved'); return {before: b, at: brief(a), everywhere: await everywhere('edited')}; });
        await k.step('notify', async () => { await k.wf(C, s, mid, 'notify-from'); const w = await panelOf(k, C).openNotify(name, second[1]); const t = flat(await w.root.innerText(), 300); await w.typeMessage('Please have a look.'); await k.snap('notify-filled'); await w.send(); const a = await k.now('notify-sent'); await k.wf(C, s, mid, 'notify-after'); return {window: t, notices: a.notices, rows: await page.locator('[role=dialog] tr.gridRow').allInnerTexts().then((x) => x.map((y) => flat(y, 160)))}; });
        await k.step('remove on a middle stage', async () => { await k.wf(C, s, mid, 'remove-from'); const d = await panelOf(k, C).openRemove(name, L.se); const f = await k.snap('remove-dialog'); const o = {file: f.file, dialog: flat(await d.root.innerText())}; await d.root.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1200); o.at = brief(await k.now('remove-done')); o.everywhere = await everywhere('removed'); return o; });
        await k.step('login as', async () => {
            await k.wf(C, s, last, 'loginas-from'); const b = panelOf(k, C); await b.chooseAction(C.full('se'), 'Login As'); const d = page.getByRole('dialog').last(); await sleep(600); const f = await k.snap('loginas-dialog'); const o = {file: f.file, dialog: flat(await d.innerText(), 300)};
            await d.getByRole('button', {name: /^(OK|Yes|Login As)$/}).first().click(); await sleep(2500); await idle(page); o.landed = page.url().replace(/^https?:\/\/[^/]+/, ''); o.as = brief(await k.wf(C, s, last, 'loginas-panel'));
            const out = page.locator('[data-cy="workflow-secondary-items"]').getByText(/^\s*Logout as /).first(); o.item = flat(await out.innerText().catch(() => null)); await out.click(); await sleep(2500); await idle(page); o.back = brief(await k.now('loginas-back')); k.forget(); return o;
        });
    });

    // ------------------------------------------------------------------------------------------------ edit (td3, td10)
    await run('edit', async (k) => {
        const {page} = k; const C = await seedCtx(tag('u35k1e'), REG); k.facts.context = C.path;
        const parts = () => (isOPS ? ['mgr2', 'se', 'se4'] : ['ed', 'pe', 'se', 'se4', ...(isOJS ? ['ge'] : []), 'le']).map((x) => C.part(x));
        const prod = isOPS ? {} : {decisions: isOMP ? ['skipInternalReview', 'accept', 'sendToProduction'] : ['skipExternalReview', 'sendToProduction']};
        const s = await C.sub('E1', {...prod, participants: parts()}); const e = entries(s).pop();
        for (const v of ['se', ...(isOJS ? ['ge'] : []), ...(isOPS ? [] : ['pe', 'ed']), 'mgr']) for (const target of ['au', 'se4']) await k.step(`${v} edits ${target}`, async () => {
            await k.as(C, v); await k.wf(C, s, e, `${v}-${target}`); const role = target === 'au' ? L.au : L.se; let w = await panelOf(k, C).openEdit(C.full(target), role); const o = {before: await boxes(w)};
            const box = w.metadataBox(); const to = !(await box.isChecked()); await box.setChecked(to); await k.snap(`${v}-${target}-changed`); const saved = page.waitForResponse((r) => r.url().includes('save-participant'), {timeout: T}); await w.okButton().click(); const res = await saved; o.answer = {status: res.status(), json: flat(await res.text().catch(() => ''), 60)};
            await sleep(1500); await idle(page); const f = await k.snap(`${v}-${target}-ok`); o.file = f.file; o.notices = f.notices; o.stillOpen = (await w.root.count()) > 0; if (o.stillOpen) { o.boxesNow = await boxes(w); await w.cancel(); }
            await k.wf(C, s, e, `${v}-${target}-reopen`); o.reopened = await editBoxes(k, C, C.full(target), role, `${v}-${target}-reopened`); o.wanted = to; return o;
        });
        const s2 = await C.sub('E2', {...prod, participants: parts()}); const e2 = entries(s2).pop();
        await k.step('se removes a manager-level row', async () => { await k.as(C, 'se'); await k.wf(C, s2, e2, 'rm-from'); const x = isOPS ? ['mgr2', L.mgr] : ['ed', L.ed]; const d = await panelOf(k, C).openRemove(C.full(x[0]), x[1]); await k.snap('rm-dialog'); const o = {dialog: flat(await d.root.innerText())}; await d.root.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1200); o.after = brief(await k.now('rm-done')); o.reload = brief(await k.wf(C, s2, e2, 'rm-reload')); return o; });
        await k.step('se removes their own row', async () => { await k.wf(C, s2, e2, 'own-from'); const d = await panelOf(k, C).openRemove(C.full('se'), L.se); await d.root.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1800); const o = {after: brief(await k.now('own-done'))}; await k.okError(); o.reopen = brief(await k.wf(C, s2, e2, 'own-reopen')); await k.okError(); await page.goto(app.url(`/index.php/${C.path}/dashboard/editorial?currentViewId=assigned-to-me`)); await idle(page); const l = await k.snap('own-list'); o.list = {file: l.file, text: flat(l.text.main, 500)}; return o; });
    });

    // ------------------------------------------------------------------------------------------------ settings (v13)
    const rolesTab = async (k, C) => { const t = new RolesTab(k.page, C.path, {stages: STAGES}); await k.page.goto(app.url(`/index.php/${C.path}/management/settings/access#roles`)); await idle(k.page); await k.page.locator('#roles-button').click(); await k.page.locator('#roleGridContainer tbody tr.gridRow').first().waitFor({timeout: T}); await idle(k.page); await sleep(400); return t; };
    const grid = async (k) => k.page.locator('#roleGridContainer tbody tr.gridRow:visible').evaluateAll((trs) => trs.map((tr) => `${tr.querySelector('[id$="-name"] .label')?.innerText.trim()} | ${tr.querySelector('[id$="-roleId"] .label')?.innerText.trim()} | ${[...tr.querySelectorAll('input[type=checkbox]')].map((b) => (b.checked ? 'x' : '-') + (b.disabled ? 'd' : '')).join(' ')}`).sort());
    const readForm = async (w) => ({level: await w.levelLabel(), stageBoxes: (await w.stageSection.isVisible()) ? await w.stageBoxes().evaluateAll((els) => els.map((i) => `${(i.closest('li') || i.parentElement).innerText.trim()}:${i.checked ? 'ticked' : 'unticked'}${i.disabled ? ' (off)' : ''}`)) : 'not shown',
        options: Object.fromEntries(await Promise.all([['recommendOnly', REC], ['metadata', META], ['settings', 'Permit changes to Settings']].map(async ([n, l]) => { const b = w.optionBox(l); return [n, (await b.count()) ? `${(await b.isChecked()) ? 'ticked' : 'unticked'}${(await b.isDisabled()) ? ' (greyed)' : ''}` : 'absent']; })))});
    const ALLROLES = isOPS ? [L.mgr, L.se, L.au, L.eb, 'Reader'] : [L.mgr, L.ed, L.pe, L.se, ...(isOJS ? [L.ge] : []), L.fu, L.ce, 'Marketing and sales coordinator', 'Designer', 'Indexer', L.le, 'Proofreader', 'Translator', ...(isOMP ? ['Volume editor', 'Chapter Author'] : []), L.au, 'Reader', L.eb, ...(isOJS ? ['Reviewer', 'Subscription Manager'] : ['Internal Reviewer', 'External Reviewer'])];
    await run('settings', async (k) => {
        const {page} = k; const t = tag('u35k1g'); const C = await seedCtx(t, [...REG, ['two', 'sectionEditor', 'Tess', 'Second']]); k.facts.context = C.path;
        const prod = isOPS ? {} : {decisions: isOMP ? ['skipInternalReview', 'accept', 'sendToProduction'] : ['skipExternalReview', 'sendToProduction']};
        const s = await C.sub('G1', {...prod, participants: [C.part('se'), ...(isOPS ? [] : [C.part('fu'), C.part('ce'), C.part('pe')])]}); const E = entries(s).filter((e) => e.key);
        const read = async (label, e) => { const r = await k.wf(C, s, e, `${label}-${e.id}`); const a = await readAssign(k, C, `${label}-${e.id}-assign`); return {rows: r.rows, roles: a.roles && a.roles.join(', ')}; };
        const at = (id) => E.find((e) => e.id === id); await k.as(C, 'mgr');
        await k.step('list', async () => { await rolesTab(k, C); const f = await k.snap('list'); return {file: f.file, columns: (await page.locator('#roleGridContainer thead th').allInnerTexts()).map((x) => flat(x)), rows: await grid(k)}; });
        for (const role of ALLROLES) await k.step(`form ${role}`, async () => {
            const tab = await rolesTab(k, C); const w = await tab.openEdit(role); const f = await k.snap(`form-${role.replace(/ /g, '')}`); const o = {file: f.file, ...(await readForm(w))};
            const b = w.optionBox(REC); if (!(await b.isDisabled())) { await b.check(); o.recommendTicks = await b.isChecked(); } await w.cancel(); return o;
        });
        await k.step('recommend-only after Cancel', async () => { const tab = await rolesTab(k, C); const w = await tab.openEdit(L.mgr); const o = await readForm(w); await w.cancel(); return o; });
        const save = async (role, fn, name) => { const tab = await rolesTab(k, C); const w = await tab.openEdit(role); await fn(w); await k.snap(`${name}-form`); const r = await w.save(); const f = await k.snap(`${name}-saved`); await rolesTab(k, C); return {status: r.status(), notices: f.notices, row: (await grid(k)).find((x) => x.startsWith(`${role} |`))}; };
        const click = async (role, stage, name) => { const tab = await rolesTab(k, C); const r = await tab.pressStageBox(role, stage); await sleep(900); const f = await k.snap(`${name}-pressed`); await rolesTab(k, C); return {status: r.status(), notices: f.notices, row: (await grid(k)).find((x) => x.startsWith(`${role} |`))}; };
        if (!isOPS) {
            await k.step('before', async () => ({submission: await read('before', at(1)), copyediting: await read('before', at(4)), production: await read('before', at(5))}));
            await k.step('Funding coordinator: Submission unticked', async () => ({save: await save(L.fu, (w) => w.stageBox('Submission').uncheck(), 'fu-untick'), submission: await read('fu-untick', at(1)), copyediting: await read('fu-untick', at(4))}));
            await k.step('Funding coordinator: Submission ticked, Copyediting too', async () => ({save: await save(L.fu, async (w) => { await w.stageBox('Submission').check(); await w.stageBox('Copyediting').check(); }, 'fu-tick'), submission: await read('fu-tick', at(1)), copyediting: await read('fu-tick', at(4))}));
            await k.step('Copyeditor: its only stage unticked in the form', async () => ({save: await save(L.ce, (w) => w.stageBox('Copyediting').uncheck(), 'ce-last'), copyediting: await read('ce-last', at(4))}));
            await k.step('Copyeditor: its only stage unticked in the list', async () => ({press: await click(L.ce, 'Copyediting', 'ce-list'), copyediting: await read('ce-list', at(4))}));
            await k.step('the Copyeditor then', async () => { await k.as(C, 'ce'); const o = brief(await k.wf(C, s, at(4), 'ce-list-ce')); await k.okError(); await k.as(C, 'mgr'); return o; });
            await k.step('Copyeditor: ticked again in the list', async () => ({press: await click(L.ce, 'Copyediting', 'ce-back'), copyediting: await read('ce-back', at(4))}));
            await k.step('Production editor: "OK" with nothing changed', async () => ({save: await save(L.pe, async () => {}, 'pe-ok'), submission: await read('pe-ok', at(1))}));
            await k.step('the assigned Production editor then', async () => { await k.as(C, 'pe'); const o = brief(await k.wf(C, s, at(1), 'pe-ok-pe')); await k.as(C, 'mgr'); return o; });
        } else {
            await k.step('before', () => read('before', at(5)));
            await k.step('Moderator: its only stage unticked in the form', async () => ({save: await save(L.se, (w) => w.stageBox('Production').uncheck(), 'se-last'), production: await read('se-last', at(5))}));
            await k.step('Moderator: its only stage unticked in the list', async () => ({press: await click(L.se, 'Production', 'se-list'), production: await read('se-list', at(5))}));
            await k.step('the Moderator then', async () => { await k.as(C, 'se'); const o = brief(await k.wf(C, s, at(5), 'se-list-se')); await k.okError(); await k.as(C, 'mgr'); return o; });
            await k.step('Moderator: ticked again in the form', async () => ({save: await save(L.se, (w) => w.stageBox('Production').check(), 'se-back'), production: await read('se-back', at(5))}));
            await k.step('Editorial Board Member: Production ticked', async () => ({save: await save(L.eb, (w) => w.stageBox('Production').check(), 'eb-tick'), production: await read('eb-tick', at(5))}));
        }
        await k.step('left by Close with a box changed', async () => { const tab = await rolesTab(k, C); const w = await tab.openEdit(L.au); const b = w.optionBox(META); await b.setChecked(!(await b.isChecked())); const n0 = k.asked.length; await w.closeButton.first().click(); await sleep(1200); await rolesTab(k, C); const w2 = await (new RolesTab(page, C.path, {stages: STAGES})).openEdit(L.au); const o = {asked: k.asked.slice(n0), after: await readForm(w2)}; await w2.cancel(); return o; });
        // last: "OK" on the manager role's own form (the Settings pages go with it, on this scratch context alone)
        if (!isOPS) await k.step('manager role: "OK" with nothing changed', async () => { const tab = await rolesTab(k, C); const w = await tab.openEdit(L.mgr); await k.snap('mgr-ok-form'); const r = await w.save(); const f = await k.snap('mgr-ok-saved'); const o = {status: r.status(), notices: f.notices}; for (const id of [1, 5]) o[`stage ${id}`] = await read('mgr-ok', at(id)); return o; });
    });

    // ------------------------------------------------------------------------------------------------ options (v10, td12)
    const wizard = async (k, C, d) => {
        const {page} = k; const dir = path.join(LINE, 'apps', app.name, 'playwright/pages'); await k.as(C, 'au');
        if (isOJS) { const {SubmissionWizardPage} = require(path.join(dir, 'SubmissionWizardPage.js')); const w = new SubmissionWizardPage(page, C.path); await w.goto(d.id); for (const x of ['Upload Files', 'Contributors', 'For the Editors']) await w.continueTo(x); await w.continueToReview(d.id); await w.submitAndConfirm(); } else {
            const W = require(path.join(dir, 'SubmissionWizardPages.js')); await page.goto(app.url(`/index.php/${C.path}/submission?id=${d.id}`)); await W.expectWizardOpen(page); if (isOMP) await W.completeAndSubmitDraft(page, 'k1.txt'); else await W.completeAndSubmitDraft(page, {galley: true}); }
    };
    const files = isOJS ? {files: [{file: 'article.pdf'}]} : {};
    await run('options', async (k) => {
        const {page} = k; const t = tag('u35k1p');
        const extraUsers = [['asg', 'sectionEditor', 'Asa', 'Assigned'], ['later', 'sectionEditor', 'Lee', 'Later'], ...(isOPS ? [] : [['dual', ['editor', 'sectionEditor'], 'Dana', 'Dual']])];
        const secs = isOMP ? {series: [{path: 'monographs', title: 'Monographs'}]} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', ...(isOPS ? {wordCount: 0} : {})}]};
        const inSec = isOMP ? {series: ['monographs']} : {sections: [isOPS ? 'PRE' : 'ART']};
        const C = await seedCtx(t, [...REG, ...extraUsers], {...secs, userExtra: {se: inSec, ...(isOPS ? {} : {ed: inSec})}}); k.facts.context = C.path;
        const ser = isOMP ? {series: 'monographs'} : {};
        const p1 = await C.sub('P1', {participants: [C.part('asg')], ...ser}); const p2 = await C.sub('P2', {participants: [C.part('asg', {canChangeMetadata: false})], ...ser});
        const first = {key: isOPS ? 'workflow_5' : 'workflow_1'};
        const earlier = async (l) => { const o = {}; await k.as(C, 'mgr'); for (const [n, s] of [['P1', p1], ['P2', p2]]) { const r = await k.wf(C, s, first, `${l}-${n}`); o[n] = {row: r.rows.filter((x) => x.includes(C.full('asg'))), edit: await editBoxes(k, C, C.full('asg'), L.se, `${l}-${n}-edit`)}; } return o; };
        const preset = async (l) => { await k.as(C, 'mgr'); await k.wf(C, p1, first, `${l}-from`); const w = await panelOf(k, C).openAssign(); await w.chooseRole(L.se); await w.search(C.full('later')); await w.choosePerson(C.full('later')); await sleep(300); const f = await k.snap(`${l}-assign`); const o = {file: f.file, ...(await boxes(w))}; await w.cancel(); await sleep(700); return o; };
        const submit = async (n, extra = {}) => {
            const d = await C.sub(n, {submitted: false, ...files, ...ser, ...extra}); const since = new Date(Date.now() - 1000); await wizard(k, C, d); await k.snap(`${n}-submitted`); await drainJobs(app).catch(() => {}); await k.as(C, 'mgr');
            const r = await k.wf(C, d, first, `${n}-panel`); const o = {rows: r.rows, mails: {}, edits: {}}; await sleep(3000);
            for (const x of ['se', 'asg', 'mgr', 'au', ...(isOPS ? [] : ['ed', 'pe', 'fu', 'dual'])]) o.mails[x] = ((await app.mail._search({to: C.mail(x)})).messages || []).filter((m) => new Date(m.Created) >= since).map((m) => m.Subject);
            for (const x of ['se', ...(isOPS ? [] : ['ed'])]) { await k.wf(C, d, first, `${n}-edit-from`); o.edits[x] = await editBoxes(k, C, C.full(x), x === 'se' ? L.se : L.ed, `${n}-edit-${x}`).catch((e) => String(e.message).slice(0, 160)); } return {id: d.id, ...o};
        };
        const setRole = async (role, fn, name) => { await k.as(C, 'mgr'); const tab = await rolesTab(k, C); const w = await tab.openEdit(role); await fn(w); await k.snap(`${name}-form`); const r = await w.save(); const f = await k.snap(`${name}-saved`); return {status: r.status(), notices: f.notices}; };
        await k.step('at install: earlier assignments', () => earlier('install'));
        await k.step('at install: Assign', () => preset('install'));
        await k.step('at install: submitted by its author', () => submit('D0', isOPS ? {participants: [C.part('mgr2')]} : {participants: [C.part('dual', {role: 'editor'}), C.part('dual', {role: 'sectionEditor'}), C.part('pe'), C.part('fu')]}));
        await k.step('recommend-only ticked', () => setRole(L.se, (w) => w.optionBox(REC).check(), 'rec-on'));
        await k.step('recommend-only ticked: earlier assignments', () => earlier('rec-on'));
        await k.step('recommend-only ticked: Assign', () => preset('rec-on'));
        await k.step('recommend-only ticked: submitted by its author', () => submit('D1'));
        await k.step('metadata unticked', () => setRole(L.se, (w) => w.optionBox(META).uncheck(), 'meta-off'));
        await k.step('metadata unticked: earlier assignments', () => earlier('meta-off'));
        await k.step('metadata unticked: Assign', () => preset('meta-off'));
        await k.step('metadata unticked: submitted by its author', () => submit('D2'));
        await k.step('both back', () => setRole(L.se, async (w) => { await w.optionBox(META).check(); await w.optionBox(REC).uncheck(); }, 'back'));
        await k.step('both back: earlier assignments', () => earlier('back'));
        await k.step('both back: Assign', () => preset('back'));
        await k.step('both back: submitted by its author', () => submit('D3'));
        await k.step('P1 one assignment unticked by hand, the role saved with nothing changed', async () => { await k.as(C, 'mgr'); await k.wf(C, p1, first, 'hand-from'); const w = await panelOf(k, C).openEdit(C.full('asg'), L.se); await w.metadataBox().uncheck(); await w.ok(); await sleep(700); const o = {save: await setRole(L.se, async () => {}, 'same')}; return {...o, ...(await earlier('same'))}; });
        void page;
    });

    // ------------------------------------------------------------------------------------------------ disabled (v16, A19)
    await run('disabled', async (k) => {
        const {page} = k; const other = isOPS ? ['author', L.au] : ['copyeditor', L.ce];
        const C = await seedCtx(tag('u35k1d'), [['mgr', 'manager', 'Mira', 'Manager'], ['se', 'sectionEditor', 'Sid', 'Section'], ['dis', ['sectionEditor', other[0]], 'Dora', 'Disabled'], ['rm', 'sectionEditor', 'Remy', 'Removed'], ['one', 'sectionEditor', 'Olga', 'Onlyrole'], ['left', ['sectionEditor', 'reader'], 'Lars', 'Readerleft'], ['keep', ['sectionEditor', other[0]], 'Kit', 'Otherended'], ['au', 'author', 'Ava', 'Author']]); k.facts.context = C.path;
        const P = ['dis', 'rm', 'one', 'left', 'keep'];
        const s = await C.sub('X1', {...(isOPS ? {} : {decisions: REVIEW, reviewRounds: [{...(isOMP ? {stage: 'external'} : {}), reviewers: []}]}), participants: [C.part('se'), ...P.map((x) => C.part(x, x === 'dis' ? {recommendOnly: true, canChangeMetadata: false} : {}))],
            tasks: [{title: 'Before the change', creator: C.u('se'), participants: [C.u('se'), ...P.map((x) => C.u(x))], stage: isOPS ? 'production' : 'submission', message: 'Hello all.'}]});
        const E = entries(s).filter((e) => e.key); const first = E[0]; const list = new UsersListPage(page, C.path);
        const panel = async (l) => { const o = {}; for (const e of E) { const r = await k.wf(C, s, e, `${l}-${e.id}`); o[e.n] = r.rows; } return o; };
        const who = async (l) => {
            await k.wf(C, s, first, `${l}-who`); const a = page.locator('[role=dialog] tr.gridRow a').filter({hasText: 'Before the change'}).first(); await a.click(); await sleep(1500); await idle(page); const f = await k.snap(`${l}-discussion`);
            const o = {file: f.file, text: flat(f.text.dialog, 700)}; await k.wf(C, s, first, `${l}-who-2`); return o;
        };
        const offered = async (l) => { const o = {}; await k.wf(C, s, first, `${l}-offer`); o[L.se] = await people(k, C, L.se); const e = isOPS ? first : E.find((x) => x.id === 4) || {key: 'workflow_4'}; await k.wf(C, s, e, `${l}-offer-2`); o[other[1]] = await people(k, C, other[1]); return o; };
        const row = async (x) => { await list.goto(); return list.row(C.mail(x)).first(); };
        const users = async (x, l) => { await row(x); const f = await k.snap(l); return {file: f.file, row: flat(await list.row(C.mail(x)).first().innerText().catch(() => null), 240)}; };
        const account = async (x, action, l) => { const r = await row(x); await list.chooseAction(r, action); const form = page.locator('#userDisableForm'); await form.waitFor({timeout: T}); await idle(page); await sleep(700); const f = await k.snap(`${l}-window`); await form.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1800); await idle(page); return {file: f.file, window: flat(f.text.dialog, 200), users: await users(x, `${l}-users`)}; };
        const all = async (l) => ({panel: await panel(l), offered: await offered(l), discussion: await who(l)});
        await k.as(C, 'mgr');
        await k.step('before', async () => ({menus: (await list.goto(), await list.menuLabels(list.row(C.mail('dis')).first())), ...(await all('before')), edit: await (async () => { await k.wf(C, s, first, 'before-edit-from'); return editBoxes(k, C, C.full('dis'), L.se, 'before-edit'); })()}));
        await k.step('disable', () => account('dis', 'Disable User', 'disable'));
        await k.step('disabled', () => all('disabled'));
        await k.step('disabled, for a Section Editor', async () => { await k.as(C, 'se'); const o = await panel('disabled-se'); await k.as(C, 'mgr'); return o; });
        await k.step('enable', () => account('dis', 'Enable User', 'enable'));
        await k.step('enabled', async () => ({...(await all('enabled')), menus: (await k.wf(C, s, first, 'enabled-menus'), await menus(k)), edit: await editBoxes(k, C, C.full('dis'), L.se, 'enabled-edit')}));
        await k.step('Remove User', async () => { const r = await row('rm'); const labels = await list.menuLabels(r); await list.chooseAction(r, 'Remove User'); const d = new RemoveUserDialog(page); await d.expectOpen(); const f = await k.snap('removeuser-dialog'); const o = {labels, dialog: flat(await d.dialog.innerText(), 300), file: f.file}; await d.okButton.click(); await sleep(1800); await idle(page); o.users = await users('rm', 'removeuser-users'); return o; });
        await k.step('removed', () => all('removed'));
        const held = (role) => page.locator('main tbody tr').filter({hasNot: page.locator('select[name="userGroupId"]')}).filter({hasText: role});
        const editPage = async (x) => { const r = await row(x); await list.chooseAction(r, 'Edit'); await page.waitForURL(/settings\/user\/\d+/, {timeout: T}); await page.locator('main tbody tr').first().waitFor({timeout: T}); await idle(page); };
        const endRole = async (x, role, l) => { await editPage(x); const f = await k.snap(`${l}-page`); const o = {file: f.file, rows: (await page.locator('main tbody tr').allInnerTexts()).map((y) => flat(y, 160))}; const b = held(role).first().getByRole('button', {name: 'Remove Role'}); o.button = (await b.count()) ? ((await b.isEnabled()) ? 'offered' : 'greyed') : 'absent'; if (o.button !== 'offered') return o; await b.click(); const d = page.getByRole('dialog').last(); await sleep(700); o.dialog = flat(await d.innerText(), 300); const c = d.getByRole('button', {name: 'Remove Role'}); if (await c.count()) { await c.click(); await sleep(1500); await idle(page); } const g = await k.snap(`${l}-done`); o.after = (await page.locator('main tbody tr').allInnerTexts()).map((y) => flat(y, 160)); o.notices = g.notices; o.left = flat(g.text.dialog, 200); return o; };
        await k.step('Remove Role: the only role', () => endRole('one', L.se, 'onlyrole'));
        await k.step('Remove Role: the assigned role, Reader left', () => endRole('left', L.se, 'readerleft'));
        await k.step('Remove Role: another role than the assigned one', () => endRole('keep', other[1], 'otherended'));
        await k.step('roles ended', async () => ({...(await all('ended')), menus: (await k.wf(C, s, first, 'ended-menus'), await menus(k))}));
        await k.step('the person whose role ended', async () => { await k.as(C, 'left'); const o = brief(await k.wf(C, s, first, 'ended-left')); await k.okError().catch(() => {}); await k.as(C, 'mgr'); return o; });
        await k.step('the role given back', async () => {
            await INV.open(page, C.path); await INV.search(page, C.mail('rm')); await k.snap('back-found'); if (!(await page.locator('select[name="userGroupId"]').count())) await INV.press(page, 'Add Another Role'); await INV.fillRow(page, {role: L.se}); await INV.toCompose(page); const o = {sent: await INV.invite(page, `Back${C.path}`)}; const m = await INV.mailOf(app, C.mail('rm'), `Back${C.path}`); o.link = !!m.accept;
            await signOut(page).catch(() => {}); k.forget(); await page.goto(m.accept); await idle(page); const b = page.getByRole('button', {name: /^Accept And Continue/}); await b.waitFor({timeout: T}); await idle(page); await b.click(); await page.getByRole('dialog').last().waitFor({timeout: T}); o.accepted = flat(await page.getByRole('dialog').last().innerText(), 200); k.forget(); await k.as(C, 'mgr'); o.users = await users('rm', 'back-users'); return o;
        });
        await k.step('given back', async () => ({panel: await panel('back'), edit: (await k.wf(C, s, first, 'back-edit-from'), await editBoxes(k, C, C.full('rm'), L.se, 'back-edit'))}));
        await k.step('the assignments kept', () => sql(app, `SELECT u.username, sa.recommend_only, sa.can_change_metadata FROM stage_assignments sa JOIN users u USING (user_id) WHERE sa.submission_id = ${Number(s.id)} ORDER BY 1`).split('\n').map((x) => x.replace(C.path, '')));
    });

    // ------------------------------------------------------------------------------------------------ dash
    await run('dash', async (k) => {
        const {page} = k; const C = await seedCtx(tag('u35k1n'), REG); k.facts.context = C.path; const s = await C.sub('N1', {title: `Needsone ${C.path}`}); await k.as(C, 'mgr');
        await k.step('the list', async () => { await page.goto(app.url(`/index.php/${C.path}/dashboard/editorial?currentViewId=${isOPS ? 'active' : 'needs-editor'}`)); await idle(page); await sleep(800); const f = await k.snap('list'); return {file: f.file, main: flat(f.text.main, 500), views: flat(await page.locator('nav').first().innerText(), 500), button: await page.getByRole('button', {name: 'Assign Editor', exact: true}).count()}; });
        await k.step('the panel', async () => { const r = await k.wf(C, s, entries(s)[0], 'panel'); return {...brief(r), assign: await readAssign(k, C, 'panel-assign')}; });
        if (!isOPS) await k.step('Assign Editor', async () => {
            await page.goto(app.url(`/index.php/${C.path}/dashboard/editorial?currentViewId=needs-editor`)); await idle(page); await page.getByRole('button', {name: 'Assign Editor', exact: true}).first().click(); const w = new AssignParticipantWindow(page); await w.expectOpen(); await idle(page); const f = await k.snap('window');
            const o = {file: f.file, title: flat(await w.title().innerText()), roles: await w.roleOptions(), text: flat(await w.root.innerText(), 400), messages: await w.templateOptions()}; await w.chooseRole(L.se); await w.search(''); await w.choosePerson(C.full('se')); o.boxes = await boxes(w); await w.ok(); await sleep(1500); await idle(page); const g = await k.snap('assigned'); o.notices = g.notices; o.after = flat(g.text.main, 300); o.panel = brief(await k.wf(C, s, entries(s)[0], 'after')); return o;
        });
    });

    // ------------------------------------------------------------------------------------------------ newctx
    await run('newctx', async (k) => {
        const {page} = k; const c = tag('u35k1c'); const C = {path: c, u: (x) => x}; k.facts.context = c;
        await k.step('made on screen', async () => {
            await signIn(page, 'admin'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); await page.locator('#contextGridContainer a[id*="createContext"]').first().click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
            const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().fill(`K1 made ${c}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(c);
            await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const st = (await w).status(); await sleep(2500); await idle(page); return {status: st};
        });
        await k.step('roles', async () => { await rolesTab(k, C); const f = await k.snap('roles'); return {file: f.file, rows: await grid(k)}; });
        for (const role of ALLROLES) await k.step(`form ${role}`, async () => { const tab = await rolesTab(k, C); const w = await tab.openEdit(role); const o = await readForm(w); await w.cancel(); return o; });
        await k.step('offered', async () => {
            const d = isOPS ? [] : isOMP ? ['skipInternalReview', 'accept', 'sendToProduction'] : ['skipExternalReview', 'sendToProduction'];
            const r = await app.api.createSubmission({tag: `${c}s`, context: c, submitter: 'admin', title: `K1 made ${c}`, ...(d.length ? {decisions: d} : {})}); const s = {id: r.submissionId, rounds: r.reviewRounds || []}; const o = {};
            const m = await C2(c); await k.as(m, 'admin'); for (const e of entries(s).filter((x) => x.key)) { const p = await k.wf(m, s, e, `made-${e.id}`); await k.okError(); o[e.n] = {panel: p.panel, top: p.top, rows: p.rows, assign: p.panel ? await readAssign(k, m, `made-${e.id}-assign`) : null}; } return o;
        });
    });
    async function C2(p) { return {path: p, u: () => 'admin'}; }
});
