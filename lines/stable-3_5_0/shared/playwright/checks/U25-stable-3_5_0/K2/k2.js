// U25 on stable-3_5_0, claim check, chunk K2 "the decisions, the decline and the delete": Actors rows "Record a decision"
// to "Delete the submission", Rules 2 to 6, the Side effects, register A2, A3, OMP1, and question v4's half on who gets
// "Delete". One script; it reads no file but its own seed (outFile('k2-seed.json')). The stale and the older typed addresses
// of a deleted submission (Rule 6's second half, A3) are main's kept script's, run on this version's fleet:
// shared/playwright/checks/U25/K13a/k13a.js.
//
// Two scratch contexts per app and run (tag u25sk2<run>…). The first: mg manager · mg2 manager+sectionEditor · ed, ed2
// editor · pe, pa productionEditor · se sectionEditor · ro sectionEditor and re editor, both limited to recommendations ·
// ge guestEditor (OJS) · ce copyeditor (the role has the Submission stage added) · le layoutEditor · pr proofreader ·
// fc, fc2 funding · ma manager+author · ml manager+layoutEditor · au author. The second (…b): `admin` with Section Editor beside
// Journal Manager, whose Journal Manager role there is ended in the database (part `roster2`).
//
// PART=… (default all, in this order; every part but `seed` reads the seed of the same PROBE_RUN):
//   seed
//   roster    every role on a queued (Q) and a declined (D) submission: the buttons, the panels, "Delete" (rows 50-55, Rules
//             2, 4, 5, 6, A2, v4); the Author-manager and the assigned managers; a submission declined in Review (DR)
//   roster2   the second context: the Site Administrator with and without the manager role on a declined submission
//   moves     each decision recorded on screen and read after it: send to review (se), internal review (ge or mg, a press),
//             skip review (pe), decline (ed), revert (se), decline again and "Delete" with the mail counted (mg)
//   recommend A2: the limited editor's row, "Assign", the button pressed to the end on a queued and on a declined
//             submission; the same editor on the Review stage
//   delete    "Cancel", "Confirm" as an unassigned Production editor and an Editor; a manager whose role ended with the
//             panel open; the same submission deleted twice from two open panels
// On OPS only `seed` and `roster` run (the read-only control on "Production").
//
// Run (twice, each run its own contexts; one app per process):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U25-stable-3_5_0 PROBE_AGENT=ccK2 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U25-stable-3_5_0/K2/k2.js     (then omp, ops; then PROBE_RUN=s2)
// Facts: k2-facts-<run>-<app>.json, merged across parts; snapshots k2-<part>-<label>-<run>-<app>.{json,png}.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, outFile} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'roster', 'roster2', 'moves', 'recommend', 'delete'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 400));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');

/** The workflow panel as data, read through CSS (it goes aria-hidden under a dialog). */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')]
        .filter((d) => vis(d) && d !== root && !(root && d.contains(root))).map((d) => txt(d).slice(0, 600));
    if (!root) return {panel: false, dialogs: others, body: txt(document.body).slice(0, 300)};
    const nav = root.querySelector('nav');
    const region = (cy) => root.querySelector(`[data-cy="${cy}"]`);
    const buttons = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => txt(b) || b.getAttribute('aria-label')).filter(Boolean) : []);
    const act = region('workflow-action-items');
    const sec = region('workflow-secondary-items');
    const bubble = header.querySelector('span[class*="bg-stage-"] + span') || header.querySelector('span[class*="bg-"] + span');
    return {
        panel: true, header: txt(header), bubble: txt(bubble),
        heading: txt(root.querySelector('.pkp-modal-scroll-container h2')),
        menu: nav ? [...nav.querySelectorAll('a')].filter(vis).map((a) => `${(a.textContent || '').trim().replace(/\s+/g, ' ')}${/bg-selection-dark/.test(a.className) ? ' [sel]' : ''}`) : [],
        actions: buttons(act),
        actionClasses: act ? [...act.querySelectorAll('button')].filter(vis).map((b) => {
            const s = getComputedStyle(b);
            return `${txt(b)}: text ${s.color} on ${s.backgroundColor}`;
        }) : [],
        primaryHeadings: region('workflow-primary-items') ? [...region('workflow-primary-items').querySelectorAll('h2,h3,h4')].filter(vis).map(txt) : [],
        primary: (txt(region('workflow-primary-items')) || '').slice(0, 400),
        participants: sec ? [...sec.querySelectorAll('li')].filter(vis).map((li) => txt(li)) : null,
        secondaryButtons: buttons(sec),
        noAccess: /You don't currently have access to that stage of the workflow\./.test(root.innerText),
        dialogs: others,
    };
}).catch((e) => ({error: String(e.message).slice(0, 200)}));

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs';
    const isOMP = app.name === 'omp';
    const isOPS = app.name === 'ops';
    const seedFile = outFile('k2-seed.json');
    const log = (...a) => console.log(`[k2 ${app.name} ${RUN}]`, ...a);
    const fact = (k, v) => { record('k2-facts', {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 700)); };
    async function part(name, fn) {
        if (!on(name)) return;
        const t0 = Date.now();
        try { await fn(); fact(`part:${name}`, {ok: true, s: Math.round((Date.now() - t0) / 1000)}); } catch (e) { fact(`part:${name}`, {ok: false, error: String(e.stack || e).split('\n').slice(0, 5).join(' | ').slice(0, 1200)}); }
    }
    async function step(name, fn) {
        try { return await fn(); } catch (e) { fact(`FAILED:${name}`, String(e.stack || e).split('\n').slice(0, 5).join(' | ').slice(0, 1200)); return null; }
    }
    const stageKey = isOPS ? 'workflow_5' : 'workflow_1';
    const declined = isOPS ? 'decline' : 'initialDecline';

    // ---------------------------------------------------------------------------------------------- seed
    await part('seed', async () => {
        const t = tag(`u25sk2${RUN}`);
        const u = (k) => `${t}${k}`;
        const roles = isOPS
            ? {mg: ['manager'], se: ['sectionEditor'], ro: ['sectionEditor'], ma: ['manager', 'author'], au: ['author']}
            : {mg: ['manager'], mg2: ['manager', 'sectionEditor'], ed: ['editor'], ed2: ['editor'], re: ['editor'], pe: ['productionEditor'],
                pa: ['productionEditor'], se: ['sectionEditor'], ro: ['sectionEditor'], ce: ['copyeditor'], le: ['layoutEditor'], pr: ['proofreader'],
                fc: ['funding'], fc2: ['funding'], ma: ['manager', 'author'], ml: ['manager', 'layoutEditor'], au: ['author'], ...(isOJS ? {ge: ['guestEditor']} : {})};
        const ctxBody = (path, users, extra) => ({tag: path, context: {contactName: `Contact ${path}`, contactEmail: `${path}c@mail.test`}, users,
            ...(isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0}]} : {}), ...extra});
        await app.api.createContext(ctxBody(t, Object.entries(roles).map(([k, r]) => ({username: u(k), roles: r})),
            isOPS ? {} : {roles: {copyeditor: {stages: {submission: true}}}}));
        const S = {};
        const mk = async (k, spec, submitter, ctx) => {
            try {
                const r = await app.api.createSubmission({tag: `${ctx || t}${k}`, context: ctx || t, submitter: submitter || u('au'), title: `${k} k2 ${ctx || t}`, ...spec});
                S[k] = r.submissionId;
            } catch (e) { S[k] = null; log('seed FAILED', k, String(e.message).slice(0, 500)); fact(`FAILED:seed-${k}`, String(e.message).slice(0, 500)); }
        };
        const P = (k, role, x) => ({username: u(k), role, ...x});
        const se = P('se', 'sectionEditor');
        const ro = P('ro', 'sectionEditor', {recommendOnly: true});
        const all = isOPS ? [se, ro] : [se, ro, P('re', 'editor', {recommendOnly: true}), P('ed2', 'editor'), P('mg2', 'sectionEditor'), P('ml', 'layoutEditor'), P('pa', 'productionEditor'),
            P('ce', 'copyeditor'), P('le', 'layoutEditor'), P('pr', 'proofreader'), P('fc', 'funding'), ...(isOJS ? [P('ge', 'guestEditor')] : [])];
        const file = isOPS ? {} : {files: [{file: 'article.pdf'}]};
        await mk('Q', {participants: all, ...file});
        await mk('D', {participants: all, decisions: [declined], ...file});
        await mk('MA', {decisions: [declined], participants: [se]}, u('ma'));
        let side = null;
        if (!isOPS) {
            const ext = 'sendExternalReview';
            await mk('DR', {participants: [se], decisions: [ext, 'decline'], reviewRounds: [{reviewers: []}]});
            for (const k of ['W1', 'W3', 'W4']) await mk(k, {participants: [se], ...file});
            if (isOMP) await mk('W2', {participants: [se], ...file});
            await mk('R1', {participants: [se, ro], ...file});
            await mk('R2', {participants: [se, ro], decisions: [declined], ...file});
            await mk('RV', {participants: [se, ro], decisions: [ext], reviewRounds: [{reviewers: []}]});
            if (isOMP) await mk('RI', {participants: [se, ro], decisions: ['sendInternalReview'], reviewRounds: [{reviewers: []}]});
            for (const k of ['X1', 'X2', 'X3', 'X4']) await mk(k, {participants: [se], decisions: [declined], ...file});
            const b = tag(`u25sk2${RUN}b`);
            await app.api.createContext(ctxBody(b, [{username: `${b}au`, roles: ['author']}, {username: 'admin', roles: ['sectionEditor']}]));
            await mk('BD', {decisions: [declined]}, `${b}au`, b);
            side = {context: b};
        }
        const seed = {context: t, users: Object.fromEntries(Object.keys(roles).map((k) => [k, u(k)])), S, side};
        fs.writeFileSync(seedFile, JSON.stringify(seed, null, 2));
        fact('seed', seed);
        note(`K2 [${app.name}] ${RUN}: scratch context ${t}${side ? `, second ${side.context}` : ''}; ${Object.entries(S).map(([k, v]) => `${k}=${v}`).join(' ')}`);
    });
    if (!fs.existsSync(seedFile)) { log('no seed file', seedFile); return; }
    const {context: t, users: U, S, side} = JSON.parse(fs.readFileSync(seedFile, 'utf8'));

    // ------------------------------------------------------------------------------------------- helpers
    const editorial = (id, key, ctx) => app.url(`/index.php/${ctx || t}/en/dashboard/editorial?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`);
    async function session(user, ctx) {
        const {page, close} = await launch(app);
        const bad = [];
        page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 170)}`); });
        await signIn(page, user === 'admin' ? 'admin' : user, {contextPath: ctx || t});
        await idle(page).catch(() => {});
        return {page, close, bad};
    }
    /** The panel has drawn: a stage's content, the no-access box, or a dialog over an empty shell. */
    async function drawn(page) {
        await page.waitForFunction(() => {
            const p = document.querySelector('[data-cy="workflow-primary-items"]');
            const d = document.querySelector('[data-cy="sidemodal-header"]');
            return (p && p.innerText.trim().length > 0) || /You don't currently have access|Error|does not have access|404/.test(document.body.innerText) || (d && d.innerText.trim().length > 6);
        }, null, {timeout: T}).catch(() => {});
        await idle(page).catch(() => {});
        await sleep(300);
        await idle(page).catch(() => {});
    }
    async function read(page, name) {
        const s = await screen(page);
        const wf = await wfInfo(page);
        record(`k2-${name}`, {screen: s, wf});
        await shot(page, `k2-${name}`).catch(() => {});
        return {...wf, notices: s.notices, url: rel(s.url)};
    }
    const brief = (r) => (r.panel ? {bubble: r.bubble, heading: r.heading, actions: r.actions, noAccess: r.noAccess, headings: r.primaryHeadings, assign: (r.secondaryButtons || []).includes('Assign'),
        dialogs: r.dialogs, notices: r.notices, url: r.url} : {panel: false, dialogs: r.dialogs, body: r.body, url: r.url});
    async function openAt(page, id, name, key = stageKey, ctx) {
        await page.goto(editorial(id, key, ctx));
        await drawn(page);
        return read(page, name);
    }
    const action = (page, label) => page.locator('[data-cy="workflow-action-items"]').getByRole('button', {name: label, exact: true});
    const menuLink = (page, label) => page.locator('[role=dialog] nav a').filter({hasText: new RegExp(`^\\s*${label}\\s*$`)}).first();

    /** The decision wizard, from the button press to "Record Decision": every step's heading, sentence and buttons. */
    async function decide(page, label, name) {
        const out = {pressed: label, steps: []};
        await action(page, label).click();
        await page.waitForURL(/\/decision\/record\//, {timeout: T});
        const footerButtons = () => page.locator('.decision__footer button:visible, .decision__footer a:visible').allInnerTexts().then((a) => a.map((s) => s.trim()));
        for (let i = 0; i < 6; i++) {
            await page.locator('.decision__footer').waitFor({timeout: T});
            await idle(page).catch(() => {});
            if (await page.locator('iframe.tox-edit-area__iframe:visible').count()) {
                await page.frameLocator('iframe.tox-edit-area__iframe:visible').first().locator('body').filter({hasText: /\w/}).waitFor({timeout: T});
                await page.locator('.composer__loadingTemplateMask').waitFor({state: 'detached', timeout: T}).catch(() => {});
            }
            const buttons = await footerButtons();
            const s = await screen(page);
            record(`k2-${name}-wizard${i + 1}`, {screen: s});
            await shot(page, `k2-${name}-wizard${i + 1}`).catch(() => {});
            out.steps.push({h1: flat(await page.locator('h1').first().innerText().catch(() => null)), rail: await page.locator('.pkpSteps__step__label, .pkpSteps__buttonWrapper button').allInnerTexts().then((a) => [...new Set(a.map((x) => flat(x, 60)).filter(Boolean))]).catch(() => []), buttons, url: rel(page.url())});
            const rec = page.locator('.decision__footer').getByRole('button', {name: /^Record (Editorial )?(Decision|Recommendation)$/});
            if (await rec.count()) {
                const saved = page.waitForResponse((r) => /\/decisions(\?|$)/.test(r.url()) && r.request().method() === 'POST', {timeout: 60_000}).catch(() => null);
                await rec.click();
                const resp = await saved;
                out.saved = resp ? {status: resp.status(), body: flat(await resp.text().catch(() => ''), 260)} : null;
                await page.locator('[role=dialog]').filter({hasText: 'View Submission'}).first().waitFor({timeout: T}).catch(() => {});
                const done = await screen(page);
                record(`k2-${name}-done`, {screen: done});
                await shot(page, `k2-${name}-done`).catch(() => {});
                out.done = flat(done.text.dialog, 400);
                out.doneNotices = done.notices;
                break;
            }
            await page.locator('.decision__footer').getByRole('button', {name: 'Continue', exact: true}).click();
            await sleep(500);
        }
        return out;
    }
    /** The completion window's own way back to the submission. */
    async function backToSubmission(page, name) {
        const link = page.locator('[role=dialog]').locator('a:visible, button:visible').filter({hasText: /^\s*View Submission( Summary)?\s*$/}).first();
        const label = flat(await link.innerText().catch(() => null));
        if (label) await link.click();
        await page.waitForURL(/workflowSubmissionId=/, {timeout: T}).catch(() => {});
        await drawn(page);
        return {label, ...(await read(page, name))};
    }
    /** A part run again on the same seed leaves out what an earlier run finished (a submission deleted, moved on or assigned). */
    const still = (id, stage = 1) => sql(app, `select count(*) from submissions where submission_id=${id} and stage_id=${stage}`) === '1';
    const listing = async (page) => flat(await page.locator('main').first().innerText().catch(() => null), 900);
    const rowsOf = (id) => sql(app, `select 'submissions', count(*) from submissions where submission_id=${id}
        union all select 'publications', count(*) from publications where submission_id=${id}
        union all select 'submission_files', count(*) from submission_files where submission_id=${id}
        union all select 'stage_assignments', count(*) from stage_assignments where submission_id=${id}
        union all select 'edit_decisions', count(*) from edit_decisions where submission_id=${id}
        union all select 'review_rounds', count(*) from review_rounds where submission_id=${id}
        union all select 'event_log', count(*) from event_log where assoc_type=1048585 and assoc_id=${id}
        union all select 'email_log', count(*) from email_log where assoc_type=1048585 and assoc_id=${id}
        union all select 'notifications', count(*) from notifications where assoc_type=1048585 and assoc_id=${id}`).split('\n').join(' ');
    const mailCounts = async (since) => {
        const out = {};
        for (const [k, name] of Object.entries(U)) out[k] = await app.mail.count({to: `${name}@mail.test`, since});
        out.contact = await app.mail.count({to: `${t}c@mail.test`, since});
        return out;
    };

    // -------------------------------------------------------------------------------------------- roster
    await part('roster', async () => {
        const who = isOPS ? ['mg', 'admin', 'se', 'ro'] : ['mg', 'admin', 'ed', 'ed2', 'pe', 'pa', 'se', ...(isOJS ? ['ge'] : []), 'ro', 're', 'mg2', 'ml', 'ce', 'le', 'pr', 'fc', 'fc2'];
        const out = {};
        for (const k of who) {
            await step(`roster-${k}`, async () => {
                const {page, close, bad} = await session(k === 'admin' ? 'admin' : U[k]);
                try {
                    const q = await openAt(page, S.Q, `roster-${k}-queued`);
                    const d = await openAt(page, S.D, `roster-${k}-declined`);
                    out[k] = {queued: brief(q), declined: brief(d), bad: [...bad]};
                    if (k === 'mg') {
                        out.participants = q.participants;
                        out.look = {queued: q.actionClasses, declined: d.actionClasses};
                        for (const b of q.actions) await loc(page, `Submission stage, queued: "${b}"`, action(page, b));
                    }
                    fact(`roster:${k}`, out[k]);
                } finally { await close(); }
            });
        }
        fact('roster:look', {participants: out.participants, look: out.look});
        await step('roster-ma', async () => {
            const {page, close} = await session(U.ma);
            try { fact('roster:ma-own-declined', brief(await openAt(page, S.MA, 'roster-ma-own'))); fact('roster:ma-other-declined', brief(await openAt(page, S.D, 'roster-ma-other'))); } finally { await close(); }
        });
        if (!isOPS) {
            await step('roster-DR', async () => {
                const {page, close} = await session(U.mg);
                try { fact('roster:DR-submission-entry', brief(await openAt(page, S.DR, 'roster-DR-submission'))); fact('roster:DR-landing', brief(await openAt(page, S.DR, 'roster-DR-landing', null))); } finally { await close(); }
            });
        }
    });

    // ------------------------------------------------------------------------------------------- roster2
    if (!isOPS) await part('roster2', async () => {
        const b = side.context;
        await step('roster2-admin', async () => {
            const {page, close, bad} = await session('admin', b);
            try { fact('roster2:admin-with-manager', brief(await openAt(page, S.BD, 'roster2-admin-with', stageKey, b))); } finally { await close(); }
            const n = sql(app, `update user_user_groups set date_end = now() - interval '1 day' where user_id = (select user_id from users where username='admin')
                and user_group_id in (select ug.user_group_id from user_groups ug join ${app.contextTables.table} c on c.${app.contextTables.id} = ug.context_id where c.path='${b}' and ug.role_id=16) returning user_group_id`);
            const s2 = await session('admin', b);
            try { fact('roster2:admin-without-manager', {ended: n, ...brief(await openAt(s2.page, S.BD, 'roster2-admin-without', stageKey, b)), bad: s2.bad}); } finally { await s2.close(); }
        });
    });

    // --------------------------------------------------------------------------------------------- moves
    if (!isOPS) await part('moves', async () => {
        /** Open, record, go back, then the Submission entry afresh after a reload. */
        async function move(who, id, label, name, extra) {
            if (!still(id)) { log(`move-${name} left out: submission ${id} has moved on or is deleted`); return null; }
            return step(`move-${name}`, async () => {
                const {page, close, bad} = await session(U[who]);
                try {
                    const before = await openAt(page, id, `move-${name}-before`);
                    const d = await decide(page, label, `move-${name}`);
                    const after = await backToSubmission(page, `move-${name}-after`);
                    const again = await openAt(page, id, `move-${name}-submission-entry`);
                    const o = {who, before: brief(before), wizard: d, after: {label: after.label, ...brief(after), menu: after.menu, primary: after.primary}, submissionEntry: {...brief(again), menu: again.menu}, bad: [...bad],
                        db: sql(app, `select stage_id, status from submissions where submission_id=${id}`), rounds: sql(app, `select stage_id, round, status from review_rounds where submission_id=${id}`)};
                    if (extra) await extra(page, o);
                    fact(`move:${name}`, o);
                    return o;
                } finally { await close(); }
            });
        }
        await move('se', S.W1, isOMP ? 'Send to External Review' : 'Send for Review', 'review', async (page, o) => {
            if (isOMP) {
                await menuLink(page, 'Internal Review').click();
                await sleep(500); await idle(page);
                const r = await read(page, 'move-review-internal-entry');
                o.internalEntry = {...brief(r), primary: r.primary, menu: r.menu};
            }
        });
        if (isOMP) await move('mg', S.W2, 'Send to Internal Review', 'internal');
        await move('pe', S.W3, 'Accept and Skip Review', 'skip');
        // The decline wizard left once with its email changed, then the decline recorded, reverted, and recorded again.
        const w4 = still(S.W4);
        if (w4) await step('move-leave', async () => {
            const {page, close} = await session(U.ed);
            const native = [];
            page.on('dialog', async (d) => { native.push(`${d.type()}: ${d.message()}`); await d.accept().catch(() => {}); });
            try {
                await openAt(page, S.W4, 'leave-before');
                await action(page, 'Decline Submission').click();
                await page.waitForURL(/\/decision\/record\//, {timeout: T});
                await page.locator('.decision__footer').waitFor({timeout: T});
                await idle(page);
                const bodyEl = page.frameLocator('iframe.tox-edit-area__iframe:visible').first().locator('body');
                await bodyEl.filter({hasText: /\w/}).waitFor({timeout: T});
                await sleep(1000);
                await bodyEl.click();
                await page.keyboard.type('Changed and not sent. ');
                await page.locator('.decision__footer').getByRole('button', {name: 'Cancel', exact: true}).click();
                await sleep(500);
                const asked = await read(page, 'leave-asked');
                const leave = page.getByRole('dialog').getByRole('button', {name: 'Cancel Decision', exact: true});
                if (await leave.count()) await leave.click();
                await page.waitForURL(/workflowSubmissionId=/, {timeout: T}).catch(() => {});
                await drawn(page);
                fact('move:leave', {asked: asked.dialogs, native, after: brief(await read(page, 'leave-after')), db: sql(app, `select stage_id, status from submissions where submission_id=${S.W4}`)});
            } finally { await close(); }
        });
        const t0 = new Date();
        await move('ed', S.W4, 'Decline Submission', 'decline');
        if (w4) await step('decline-mail', async () => {
            await app.mail.find({to: `${U.au}@mail.test`, since: t0, timeoutMs: 20_000}).catch(() => null);
            fact('move:decline-mail', await mailCounts(t0));
        });
        await move('se', S.W4, 'Revert Decline', 'revert');
        const t1 = new Date();
        await move('mg', S.W4, 'Decline Submission', 'decline2');
        if (w4) await step('delete-mail', async () => {
            await app.mail.find({to: `${U.au}@mail.test`, since: t1, timeoutMs: 20_000}).catch(() => null);
            fact('move:decline2-mail', await mailCounts(t1));
            const {page, close, bad} = await session(U.mg);
            try {
                await openAt(page, S.W4, 'delete-mail-before');
                const rowsBefore = rowsOf(S.W4);
                const t2 = new Date();
                await action(page, 'Delete').click();
                await page.getByRole('dialog', {name: 'Delete', exact: true}).getByRole('button', {name: 'Confirm', exact: true}).click();
                await page.locator('[data-cy="sidemodal-header"]').waitFor({state: 'detached', timeout: T});
                await idle(page);
                const after = await read(page, 'delete-mail-after');
                await sleep(6000);
                fact('delete:mail', {rowsBefore, rowsAfter: rowsOf(S.W4), mailSinceDelete: await mailCounts(t2), mailSinceDecline: await mailCounts(t1), after: brief(after), list: await listing(page), bad});
            } finally { await close(); }
        });
    });

    // ----------------------------------------------------------------------------------------- recommend
    if (!isOPS) await part('recommend', async () => {
        const send = isOMP ? 'Send to Internal Review' : 'Send for Review';
        if (still(S.R1) && sql(app, `select count(*) from stage_assignments a join users u on u.user_id=a.user_id where a.submission_id=${S.R1} and u.username='${U.fc2}'`) === '0') await step('recommend-assign', async () => {
            const {AssignParticipantWindow} = require('../../../pages/StageParticipantsPages.js');
            const {page, close, bad} = await session(U.ro);
            try {
                const r = await openAt(page, S.R1, 'recommend-R1');
                const o = {before: brief(r), participants: r.participants};
                await page.locator('[data-cy="workflow-secondary-items"] button').filter({hasText: /^\s*Assign\s*$/}).click();
                const w = new AssignParticipantWindow(page);
                await w.expectOpen();
                o.roles = await w.roleOptions();
                const funding = o.roles.find((x) => /funding/i.test(x));
                await w.chooseRole(funding);
                await w.search(U.fc2);
                o.people = await w.peopleNames();
                await read(page, 'recommend-R1-assign');
                await w.people().first().locator('input[name="userId"]').click();
                await w.ok();
                await sleep(600);
                await idle(page);
                const a = await read(page, 'recommend-R1-assigned');
                await page.reload();
                await drawn(page);
                const b = await read(page, 'recommend-R1-reloaded');
                o.after = a.participants; o.reloaded = b.participants; o.bad = [...bad];
                fact('recommend:assign', o);
            } finally { await close(); }
        });
        for (const [k, name] of [['R1', 'queued'], ['R2', 'declined']]) {
            if (still(S[k])) await step(`recommend-${name}`, async () => {
                const {page, close, bad} = await session(U.ro);
                try {
                    const before = await openAt(page, S[k], `recommend-${name}-before`);
                    const o = {before: brief(before)};
                    if (before.actions.includes(send)) {
                        o.wizard = await decide(page, send, `recommend-${name}`);
                        const after = await backToSubmission(page, `recommend-${name}-after`);
                        o.after = {...brief(after), menu: after.menu, primary: after.primary};
                    }
                    o.db = sql(app, `select stage_id, status from submissions where submission_id=${S[k]}`);
                    o.decisions = sql(app, `select d.decision, d.stage_id, u.username from edit_decisions d join users u on u.user_id=d.editor_id where d.submission_id=${S[k]} order by d.edit_decision_id`);
                    o.bad = [...bad];
                    fact(`recommend:${name}`, o);
                } finally { await close(); }
                const m = await session(U.mg);
                try {
                    const landing = await openAt(m.page, S[k], `recommend-${name}-manager`, null);
                    const sub = await openAt(m.page, S[k], `recommend-${name}-manager-submission`);
                    await m.page.locator('[data-cy="sidemodal-header"]').getByRole('button', {name: 'Activity Log', exact: true}).click();
                    await sleep(1500); await idle(m.page);
                    const l = await screen(m.page);
                    record(`k2-recommend-${name}-log`, {screen: l});
                    await shot(m.page, `k2-recommend-${name}-log`).catch(() => {});
                    fact(`recommend:${name}-manager`, {landing: {...brief(landing), menu: landing.menu, primary: landing.primary}, submissionEntry: brief(sub), log: flat(l.text.dialog, 900), bad: m.bad});
                } finally { await m.close(); }
            });
        }
        // The Author of the declined submission the limited editor has just sent to review.
        await step('recommend-author', async () => {
            const {page, close} = await session(U.au);
            try {
                await page.goto(app.url(`/index.php/${t}/en/dashboard/mySubmissions?workflowSubmissionId=${S.R2}`));
                await drawn(page);
                const r = await read(page, 'recommend-declined-author');
                const mails = await app.mail.count({to: `${U.au}@mail.test`, contains: 'R2 k2'});
                fact('recommend:declined-author', {...brief(r), menu: r.menu, primary: r.primary, mailsNamingIt: mails});
            } finally { await close(); }
        });
        await step('recommend-review', async () => {
            const {page, close} = await session(U.ro);
            try {
                for (const k of ['RV', ...(isOMP ? ['RI'] : [])]) {
                    const r = await openAt(page, S[k], `recommend-review-${k}`, null);
                    fact(`recommend:review-${k}`, {...brief(r), participants: r.participants});
                }
            } finally { await close(); }
        });
    });

    // -------------------------------------------------------------------------------------------- delete
    if (!isOPS) await part('delete', async () => {
        const dlg = (page) => page.getByRole('dialog', {name: 'Delete', exact: true});
        for (const [who, k] of [['pe', 'X1'], ['ed', 'X2']]) {
            await step(`delete-${who}`, async () => {
                const {page, close, bad} = await session(U[who]);
                try {
                    await openAt(page, S[k], `delete-${who}-before`);
                    await action(page, 'Delete').click();
                    await dlg(page).waitFor({timeout: T});
                    const d = await read(page, `delete-${who}-dialog`);
                    await dlg(page).getByRole('button', {name: 'Cancel', exact: true}).click();
                    await dlg(page).waitFor({state: 'detached', timeout: T});
                    await sleep(500);
                    const kept = await read(page, `delete-${who}-cancelled`);
                    const rowsBefore = rowsOf(S[k]);
                    await action(page, 'Delete').click();
                    const resp = page.waitForResponse((r) => new RegExp(`/_submissions/${S[k]}$`).test(r.url()), {timeout: T});
                    await dlg(page).getByRole('button', {name: 'Confirm', exact: true}).click();
                    const r = await resp;
                    await page.locator('[data-cy="sidemodal-header"]').waitFor({state: 'detached', timeout: T});
                    await idle(page);
                    const after = await read(page, `delete-${who}-after`);
                    await page.goto(app.url(`/index.php/${t}/en/dashboard/editorial?currentViewId=declined`));
                    await idle(page);
                    const list = await listing(page);
                    await read(page, `delete-${who}-declined-view`);
                    fact(`delete:${who}`, {dialog: d.dialogs, kept: brief(kept), status: `${r.status()} ${r.request().method()} ${r.request().headers()['x-http-method-override'] || ''}`, rowsBefore, rowsAfter: rowsOf(S[k]), after: brief(after), declinedView: list, stillListed: (list || '').includes(`${k} k2`), bad});
                } finally { await close(); }
            });
        }
        await step('delete-lists', async () => {
            for (const [who, path] of [['se', 'dashboard/editorial?currentViewId=assigned-to-me'], ['au', 'dashboard/mySubmissions']]) {
                const {page, close} = await session(U[who]);
                try {
                    await page.goto(app.url(`/index.php/${t}/en/${path}`));
                    await idle(page);
                    await read(page, `delete-list-${who}`);
                    fact(`delete:list-${who}`, flat(await listing(page), 1500));
                } finally { await close(); }
            }
        });
        // The manager role ended while the panel with "Delete" is open: the button is still there and its request goes out.
        await step('delete-refused', async () => {
            const {page, close, bad} = await session(U.mg2);
            try {
                const before = await openAt(page, S.X3, 'delete-refused-before');
                const n = sql(app, `update user_user_groups set date_end = now() - interval '1 day' where user_id = (select user_id from users where username='${U.mg2}')
                    and user_group_id in (select user_group_id from user_groups where role_id=16) returning user_group_id`);
                await action(page, 'Delete').click();
                const resp = page.waitForResponse((r) => new RegExp(`/_submissions/${S.X3}$`).test(r.url()), {timeout: T});
                await dlg(page).getByRole('button', {name: 'Confirm', exact: true}).click();
                const r = await resp;
                const body = flat(await r.text().catch(() => ''), 300);
                await sleep(1500);
                const after = await read(page, 'delete-refused-after');
                fact('delete:refused', {ended: n, before: brief(before), status: r.status(), body, after: brief(after), rows: rowsOf(S.X3), bad});
            } finally { await close(); }
        });
        // Two open panels, one deletes, the other presses "Delete" after it.
        await step('delete-twice', async () => {
            const a = await session(U.mg);
            const b = await session(U.ed);
            try {
                await openAt(a.page, S.X4, 'delete-twice-a');
                await openAt(b.page, S.X4, 'delete-twice-b');
                await action(b.page, 'Delete').click();
                await dlg(b.page).getByRole('button', {name: 'Confirm', exact: true}).click();
                await b.page.locator('[data-cy="sidemodal-header"]').waitFor({state: 'detached', timeout: T});
                await action(a.page, 'Delete').click();
                const resp = a.page.waitForResponse((r) => new RegExp(`/_submissions/${S.X4}$`).test(r.url()), {timeout: T});
                await dlg(a.page).getByRole('button', {name: 'Confirm', exact: true}).click();
                const r = await resp;
                await sleep(1500);
                const after = await read(a.page, 'delete-twice-after');
                fact('delete:twice', {status: r.status(), body: flat(await r.text().catch(() => ''), 300), after: brief(after), bad: a.bad});
            } finally { await a.close(); await b.close(); }
        });
    });
});
