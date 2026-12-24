// U21 claim check, housekeeping chunk I1224b (2026-12-24): seven rows of incidentals.md first driven on 3.5, on `main`.
// Actors, Rules 3, 3a, 4a, 7a, 8a, 12, 13, 16, 17, "Side effects"; register A9 A10 A21 A23 OMP1 OMP4 OPS2; U75 A8, Rule 7. Records; asserts nothing.
//
// Run per app, each PART in a call of its own, everything twice (PROBE_RUN=r1, then r2):
//   PROBE_FEATURE=U21 PROBE_AGENT=ccI1224b PROBE_RUN=r1 PART=people bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs shared/playwright/checks/U21/I1224b/i1224b.js        (omp, ops; r2)
// PART (comma list, default all); the cases of a part run several at once, POOL browsers (default 4):
//   steps     row 1, 6: every step's headings as the accessibility tree names them; "Show all steps" by window width
//   order     row 2: "Submit As" before and after the editorial and the Author role are saved, CONTEXTS (default 4) contexts
//   role3a    row 2: the role "Begin Submission" gives a Reader, before and after the author roles are saved, CONTEXTS contexts
//   refused   A14: two-role accounts: what "Submit As" offers, and "Begin Submission" with the role that is not "Author"
//   people    row 3: who opens a draft, sees "Cancel" and uses it; who begins in which role; the author roles closed
//   closed    row 3: own and others' drafts in a section (a press: a series) restricted, then deactivated
//   review    rows 3, 4: the series on "Review" (OMP); a draft with no abstract
//   mail      row 5: a second Author and contributors on the draft; the managers' notification choices; the wizard in French and in English
//   dois      row 5: OPS, "Automatic DOI Assignment" at each choice and a new server
//   admin     row 6: `admin` without a manager role in the context: the start screen opened, then "Begin Submission"
//   relation  row 7: OPS, "For Readers", "Review" and the workflow's "Relations" in French
// CASES=<case,…> runs those cases of one part and records facts-<part>-<first case>.
// Every part seeds its own scratch contexts (tag prefix u21ib); `admin` ends the administrator's manager role in its own context only.
// The wizard helpers are ../I1224a/lib-submit.js; no other script's output is read.
// Outputs: .reports/U21/ccI1224b/facts-<part>-<run>-<app>.json and <part>-<case>-<nn>-<name>-<run>-<app>. Run on demand, never in CI.
const path = require('path');
const {forEachApp, record, loc, idle, sql, tag} = require('../../../probe');
const {kit, T, sleep, flat, rel, RELATION_NONE} = require('../I1224a/lib-submit.js');

const ALL = ['steps', 'order', 'role3a', 'refused', 'people', 'closed', 'review', 'mail', 'dois', 'admin', 'relation'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const CASES = process.env.CASES ? process.env.CASES.split(',') : null;
const POOL = Number(process.env.POOL || 4);
const CONTEXTS = Number(process.env.CONTEXTS || 4);
const ROOT = path.resolve(__dirname, '../../../../..');
const rootPage = (n) => require(path.join(ROOT, 'shared/playwright/pages', n));

forEachApp(async (app) => {
    const K = kit(app);
    const {isOJS, isOMP, isOPS, ED, user} = K;
    const log = (...a) => console.log(`[i1224b ${process.env.PROBE_RUN} ${app.name}]`, ...a);
    const EDITOR = {ojs: 'Journal editor', omp: 'Press editor', ops: 'Preprint Server manager'}[app.name];

    // One part: name → async (sess, o) => fills o, POOL at a time, each in browsers of its own.
    async function part(name, cases) {
        if (!PARTS.includes(name)) return;
        const F = {}, file = `facts-${name}${CASES ? `-${CASES[0]}` : ''}`;
        const run = async ([k, f]) => {
            const open = [];
            const sess = async (u, ctx) => { const S = await K.session(u, ctx, `${name}-${k}`); S.n = open.length * 30; open.push(S); return S; };
            const t0 = Date.now(), o = {};
            try { await f(sess, o); } catch (e) {
                o.ERROR = flat(e.stack || e.message, 900);
                log(`${name}.${k} ERROR ${flat(e.message, 300)}`);
                for (const S of open) await S.snap('ERROR').catch(() => {});
            }
            o.browserDialogs = open.flatMap((S) => S.dialogs);
            o.crashes = open.flatMap((S) => S.errors);
            for (const S of open) await S.close().catch(() => {});
            F[k] = o; record(file, F);
            log(`${name}.${k} ${Math.round((Date.now() - t0) / 1000)} s`);
        };
        const queue = Object.entries(cases).filter(([k, f]) => f && (!CASES || CASES.includes(k)));
        await Promise.all(Array.from({length: Math.min(POOL, queue.length)}, async (_, i) => { await sleep(i * 1500); while (queue.length) await run(queue.shift()); }));
        record(file, F);
    }

    // ---- seeds
    async function newContext(k, {users, sections, context = {}, ...extra}) {
        const t = tag(`u21ib${k}`);
        const body = {tag: t, context: {name: `U21 I1224b ${k} ${t}`, contactName: 'Check Contact', contactEmail: `${t}c@mail.test`, ...context}, users: users(t), ...extra};
        if (isOJS) body.sections = sections || [{abbrev: 'ART', title: 'Articles'}];
        if (isOPS) body.sections = (sections || [{abbrev: 'PRE', title: 'Preprints', path: 'preprints'}]).map((s) => ({wordCount: 0, ...s}));
        const C = await app.api.createContext(body);
        return {t, ctx: C.path || t, id: C.contextId, u: (x) => (x === 'admin' ? 'admin' : `${t}${x}`), m: (x) => `${t}${x}@mail.test`};
    }
    const people = (t) => [user(t, 'au', ['author'], 'Ada', 'Author'), user(t, 'mg', ['manager'], 'Mona', 'Manager')];
    const two = () => ({sections: [{abbrev: 'ALP', title: 'Alpha', ...(isOPS ? {path: 'alpha'} : {})}, {abbrev: 'BET', title: 'Beta', ...(isOPS ? {path: 'beta'} : {})}]});
    const FR = {context: {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}};

    // ---- the database, beside a screen
    const ct = app.contextTables, nameOf = 'coalesce(s.setting_value, ug.user_group_id::text)';
    const nameJoin = "left join user_group_settings s on s.user_group_id = ug.user_group_id and s.setting_name = 'name' and s.locale = 'en'";
    const inCtx = (C) => `(select ${ct.id} from ${ct.table} where path = '${C.ctx}')`;
    const rolesOf = (C, username) => sql(app, `select string_agg(${nameOf}, ', ' order by ${nameOf}) from user_user_groups uug join users u on u.user_id = uug.user_id join user_groups ug on ug.user_group_id = uug.user_group_id ${nameJoin} where u.username = '${username}' and (uug.date_end is null or uug.date_end > now()) and ug.context_id = ${inCtx(C)}`).trim();
    const storage = (C) => sql(app, `select ${nameOf} from user_groups ug ${nameJoin} where ug.context_id = ${inCtx(C)} order by ug.ctid`).trim().split('\n').filter((x) => /author|translator|volume editor|^(journal|press) editor|server manager/i.test(x));
    const assigned = (id) => sql(app, `select u.username || ' as ' || ${nameOf} from stage_assignments sa join users u on u.user_id = sa.user_id join user_groups ug on ug.user_group_id = sa.user_group_id ${nameJoin} where sa.submission_id = ${Number(id)}`).trim().split('\n');
    const stored = (id) => sql(app, `SELECT submission_progress, date_submitted, stage_id, status FROM submissions WHERE submission_id = ${id}`).trim();

    // ---- screens
    // the start screen by its address: the form, or the page shown instead
    async function startScreen(S, name) {
        const p = S.page;
        await p.goto('about:blank');
        await p.goto(S.url('/submission')); await idle(p).catch(() => {});
        const submitAs = await p.locator('input[type=radio][name="userGroupId"]').evaluateAll((els) => els.map((e) => `${e.checked ? '*' : ''}${(e.labels && e.labels[0] ? e.labels[0].innerText : '').trim()}`));
        const o = {begin: await p.getByRole('button', {name: 'Begin Submission'}).count(), notAllowed: await p.getByRole('heading', {name: 'Not Allowed'}).count(), submitAs};
        const {id, s} = await S.snap(name, o);
        o.snap = id;
        if (!o.begin) o.text = flat((s.text && (s.text.main || s.text.body)) || '', 400);
        return o;
    }
    // "Begin Submission" by a user, with the roles they hold before, on the screen and after
    async function begin(S, C, who, name) {
        const o = {roles0: rolesOf(C, who)};
        const st = await K.start(S, `Begun ${name} ${C.t}`, {name});
        Object.assign(o, {offered: st.radios.filter((r) => r.group === 'userGroupId').map((r) => r.label), post: st.answer.status, id: st.id, assigned: assigned(st.id), roles1: rolesOf(C, who)});
        await K.loaded(S.page);
        o.wizard = {details: flat(await S.page.locator('.submissionWizard__submissionDetails').innerText().catch(() => null), 200), cancel: await S.page.locator('#cancelSubmission').count()};
        return o;
    }
    const rolesTab = (S) => new (rootPage('RolesConfigurationPages.js').RolesTab)(S.page, S.ctx, {stages: []});
    async function editRole(S, role, fn) { const t = rolesTab(S); await t.goto(); const w = await t.openEdit(role); await fn(w); return (await w.save()).status(); }
    const flip = (S, role) => editRole(S, role, async (w) => { const b = w.optionBox('Consider role in masthead list'); await b.setChecked(!(await b.isChecked())); });
    const usersOnScreen = async (S, name) => {
        const p = S.page;
        await p.goto('about:blank'); await p.goto(S.url('/management/settings/access')); await idle(p);
        await p.locator('tr').filter({hasText: '@mail.test'}).first().waitFor({timeout: 20_000}).catch(() => {}); await sleep(500);
        const rows = (await p.locator('tr').filter({hasText: '@mail.test'}).allInnerTexts()).map((x) => flat(x, 200));
        await S.snap(name, {rows}); return rows;
    };
    async function shut(M, how, title) { // on screen, by the manager: a section, or a press's series
        const {SectionsTab} = rootPage('SectionsPages.js');
        const t = new SectionsTab(M.page, M.ctx, isOMP ? {tab: 'Series'} : {});
        await t.goto();
        if (how === 'inactive') { const w = await t.pressInactive(title); const text = flat(await w.root().innerText(), 300); const r = await t.confirm(w); return {text, status: r.status()}; }
        const w = await t.openEdit(title);
        const box = w.form().getByRole('checkbox', {name: /can only be submitted by|allow authors to submit directly/i});
        const label = flat(await box.evaluate((b) => (b.labels[0] || {}).innerText));
        await box.setChecked(how === 'restricted'); const r = await w.save(); await sleep(1500);
        return {label, set: how === 'restricted', status: r.status()};
    }
    // the main region's headings as the accessibility tree gives them (level, name)
    async function headings(p) {
        const cdp = await p.context().newCDPSession(p);
        try {
            const {nodes} = await cdp.send('Accessibility.getFullAXTree');
            return nodes.filter((n) => !n.ignored && n.role && n.role.value === 'heading').map((n) => `h${((n.properties || []).find((x) => x.name === 'level') || {value: {value: '?'}}).value.value} ${n.name ? n.name.value : ''}`);
        } finally { await cdp.detach().catch(() => {}); }
    }
    const mails = async (to, since) => { // oldest first
        const r = await app.mail._search({to, since}), out = [];
        const list = (x) => (x || []).map((a) => a.Address);
        for (const m of (r.messages || []).slice().reverse()) out.push({subject: m.Subject, to: list(m.To), cc: list(m.Cc), bcc: list(m.Bcc), text: flat((await app.mail.fullMessage(m.ID)).Text, 420)});
        return out;
    };
    const mailboxes = async (C, keys, since) => { await sleep(5000); const o = {}; for (const k of keys) o[k] = await mails(C.m(k), since); return o; };
    const tasks = async (S, title) => {
        const {TasksPanel} = rootPage('NotificationsPages.js');
        await S.page.goto('about:blank'); await S.page.goto(S.url('/dashboard/editorial')); await idle(S.page);
        const t = new TasksPanel(S.page); await t.open(); await sleep(600);
        const {id} = await S.snap('tasks'); return {snap: id, rows: (await t.rowTexts()).filter((x) => x.includes(title))};
    };

    // ================================================================== steps
    await part('steps', {
        async walk(sess, o) {
            const C = await newContext('w', {users: people}), D = await K.seed(C, 'w', C.u('au'));
            const S = await sess(C.u('au'), C.ctx), p = S.page;
            await K.open(S, D.id); o.steps = [];
            for (let i = 0; i < 8; i++) {
                const step = await K.curStep(p); await sleep(700);
                const r = {step, tab: await p.title(), headings: await headings(p)};
                r.buttonInH1 = await p.locator('h1 button').allInnerTexts();
                r.snap = (await S.snap(`walk-${step.toLowerCase().replace(/\W+/g, '-')}`, r)).id; o.steps.push(r);
                if (step === 'Review') break;
                if (step === 'For Readers') await p.getByRole('radio', {name: RELATION_NONE, exact: true}).check();
                await K.next(p);
            }
        },
        async narrow(sess, o) {
            const C = await newContext('n', {users: people}), D = await K.seed(C, 'n', C.u('au'));
            const S = await sess(C.u('au'), C.ctx), p = S.page;
            const button = p.locator('.pkpSteps__controls button');
            await loc(p, 'wizard: "Show all steps"', button);
            const look = () => p.evaluate(async () => {
                const at = document.querySelector('.pkpSteps__controls button'); if (at) { at.scrollIntoView({block: 'center', inline: 'center'}); await new Promise((r) => setTimeout(r, 200)); } // the page is wider than the window
                const s = document.querySelector('.pkpSteps'), c = document.querySelector('.pkpSteps__controls'), b = c && c.querySelector('button');
                const o_ = {window: innerWidth, collapsed: s.classList.contains('pkpSteps--collapsed'), reads: c ? c.innerText.replace(/\s+/g, ' ').trim() : null, controlsHiddenFromAT: c ? c.getAttribute('aria-hidden') : null, pageWidth: document.documentElement.scrollWidth,
                    shown: [...document.querySelectorAll('.pkpSteps__buttons li')].filter((l) => !l.classList.contains('-screenReader')).map((l) => l.innerText.replace(/\s+/g, ' ').trim())};
                if (b) { // how much of the button is on top, and what covers the rest
                    const r = b.getBoundingClientRect(); let free = 0, n = 0; const over = {};
                    for (let i = 0; i < 20; i++) for (let j = 0; j < 8; j++) { n++; const e = document.elementFromPoint(r.left + (i + 0.5) * r.width / 20, r.top + (j + 0.5) * r.height / 8); if (e && b.contains(e)) free++; else { const k = e ? `${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]}` : 'nothing'; over[k] = (over[k] || 0) + 1; } }
                    o_.button = {left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width), freeShare: Math.round(100 * free / n), over};
                }
                return o_;
            });
            for (const w of [375, 414, 480, 540, 600, 768]) {
                const x = o[w] = {};
                await p.setViewportSize({width: 1280, height: 900}); await K.open(S, D.id);
                await p.setViewportSize({width: w, height: 800}); await sleep(1200);
                for (const step of ['Upload Files', 'Details']) {
                    if ((await K.curStep(p)) !== step) { await K.next(p); await sleep(700); }
                    await p.locator('.pkpSteps').scrollIntoViewIfNeeded().catch(() => {}); await p.evaluate(() => window.scrollTo(0, 0));
                    const y = x[step] = {before: await look()};
                    if (!y.before.button) continue;
                    y.press = await button.click({timeout: 3000}).then(() => 'pressed').catch((e) => (e.message.match(/<[^\n]*intercepts pointer events/) || [e.message])[0].slice(0, 160));
                    await sleep(400); y.after = (await look()).shown;
                    y.snap = (await S.snap(`narrow-${w}-${step.split(' ')[0].toLowerCase()}`, y)).id;
                    if (y.after.length > 1) { await button.click({timeout: 3000}).catch(() => {}); await sleep(300); }
                    if (y.press !== 'pressed') { await button.focus(); await p.keyboard.press('Enter'); await sleep(400); y.byKeyboard = (await look()).shown; await p.keyboard.press('Enter'); await sleep(300); }
                }
x.loads = []; // three loads at this width, the last a reload
                for (let i = 0; i < 3; i++) { if (i < 2) await K.open(S, D.id); else { await p.reload(); await K.loaded(p); } await sleep(600); const l = await look(); x.loads.push(`${l.collapsed ? 'collapsed' : 'FULL'} page ${l.pageWidth}${l.button ? ` button free ${l.button.freeShare}%` : ''}`); }
            }
        },
    });

    // ================================================================== order (Rule 4a, A21)
    const numbered = (n, f) => Object.fromEntries(Array.from({length: n}, (_, i) => [`c${i + 1}`, f]));
    await part('order', numbered(CONTEXTS, async (sess, o) => {
        const r = isOPS ? 'manager' : 'editor';
        const C = await newContext('o', {users: (t) => [user(t, 'mg', ['manager'], 'Mona', 'Manager'), user(t, 'af', ['author', r], 'Ann', 'First'), user(t, 'ef', [r, 'author'], 'Eve', 'First')]});
        const V = {af: await sess(C.u('af'), C.ctx), ef: await sess(C.u('ef'), C.ctx)};
        const M = await sess(isOPS ? 'admin' : C.u('mg'), C.ctx); // on a server the saved role is the manager's own
        const read = async (w) => { const x = {storage: storage(C)}; for (const k of ['af', 'ef']) x[k] = [(await startScreen(V[k], `${w}-${k}-1`)).submitAs, (await startScreen(V[k], `${w}-${k}-2`)).submitAs]; o[w] = x; };
        await read('fresh');
        const save = async (k, role) => { // the first row of the Roles list has no "Edit" (U54 A1)
            o[`${k}List`] = await (async () => { const x = rolesTab(M); await x.goto(); return x.rowNames(); })();
            try { o[`${k}Save`] = [await flip(M, role), await flip(M, role)]; } catch (e) { o[`${k}Save`] = flat(e.message, 200); }
            await read(k);
        };
        await save('editorialSaved', EDITOR); await save('authorSaved', 'Author');
        if (typeof o.editorialSavedSave === 'string') await save('editorialSavedLate', EDITOR);
        log(JSON.stringify(['fresh', 'editorialSaved', 'authorSaved', 'editorialSavedLate'].filter((w) => o[w]).map((w) => o[w].af[0])));
    }));

    // ================================================================== role3a (Rule 3a, A23)
    await part('role3a', numbered(CONTEXTS, async (sess, o) => {
        const keys = ['r1', 'r2', 'r3', 'r4', 'r5'];
        const C = await newContext('r', {users: (t) => [...people(t), ...keys.map((k) => user(t, k, ['reader'], k.toUpperCase(), 'Reader'))]});
        const M = await sess(isOPS ? 'admin' : C.u('mg'), C.ctx);
        const go = async (k, when) => { const S = await sess(C.u(k), C.ctx); const st = storage(C); const x = o[when] = await begin(S, C, C.u(k), `${k}-${when}`); x.storage = st; log(`${when}: ${x.assigned} | ${st}`); };
        await go('r1', 'fresh');
        o.flip1 = [await flip(M, 'Author')]; await go('r2', 'authorChanged');
        o.flip2 = [await flip(M, 'Author')]; await go('r3', 'authorChangedBack');
        if (isOMP) {
            o.flip3 = [await flip(M, 'Chapter Author')]; await go('r4', 'chapterChanged');
            o.flip4 = [await flip(M, 'Chapter Author')]; await go('r5', 'chapterChangedBack');
        }
        o.onScreen = (await usersOnScreen(M, 'users')).filter((x) => /Reader/.test(x));
    }));

    // ================================================================== refused (Rule 4a, A14)
    const pairs = {sa: ['sectionEditor', 'author'], ea: [isOPS ? 'manager' : 'editor', 'author'], ...(isOPS ? {ms: ['manager', 'sectionEditor']} : {fa: ['funding', 'author'], ta: ['translator', 'author'], pa: ['productionEditor', 'author'], es: ['editor', 'sectionEditor'], sf: ['sectionEditor', 'funding']}), ...(isOJS ? {ga: ['guestEditor', 'author']} : {})};
    await part('refused', {
        async pairs(sess, o) {
            const C = await newContext('f', {users: (t) => Object.entries(pairs).map(([k, r]) => user(t, k, r, `Given${k}`, 'Person'))});
            const count = () => sql(app, `select count(*) from submissions where context_id = ${C.id}`).trim();
            for (const [k, r] of Object.entries(pairs)) {
                const S = await sess(C.u(k), C.ctx), p = S.page, x = o[k] = {holds: r, tries: {}};
                x.offered = (await startScreen(S, `${k}-form`)).submitAs;
                for (const role of x.offered.length ? x.offered.map((l) => l.replace(/^\*/, '')) : [null]) {
                    if (role === 'Author') continue;
                    await startScreen(S, `${k}-again`);
                    await K.typeRich(p, 'startSubmission-title-control', `Tried ${k}`);
                    if (role) await p.locator('label').filter({has: p.locator('input[name="userGroupId"]')}).filter({hasText: role}).first().locator('input').check();
                    for (const g of new Set(await p.locator('main input[type=radio]').evaluateAll((els) => els.map((e) => e.name)))) if (!(await p.locator(`input[name="${g}"]:checked`).count())) await p.locator(`input[name="${g}"]`).first().check();
                    for (const re of [/meets all of these requirements/, /agree to have my data collected/]) { const b = p.getByRole('checkbox', {name: re}); if (await b.count()) await b.check(); }
                    const y = x.tries[role || 'none offered'] = {before: await count()}, t0 = Date.now();
                    // settled by the POST's answer, not by a short wait: a slow server answers after 10 s
                    const answer = p.waitForResponse((r) => r.request().method() === 'POST' && /\/submissions(\?|$)/.test(r.url()), {timeout: 90_000});
                    await p.getByRole('button', {name: 'Begin Submission'}).click();
                    y.answer = (await answer).status();
                    y.opened = y.answer === 200 && await p.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 90_000}).then(() => true, () => false);
                    if (!y.opened) await p.waitForTimeout(2500);
                    if (y.opened) await K.loaded(p);
                    y.sent = S.brief(t0); y.after = await count(); y.roles = rolesOf(C, C.u(k));
                    if (y.opened) y.assigned = assigned(new URL(p.url()).searchParams.get('id'));
                    else { y.errors = (await p.locator('.pkpFieldError:visible, .pkpFormErrors:visible').allInnerTexts()).map((z) => flat(z)); y.foot = flat(await p.locator('.pkpFormPage__footer').last().innerText().catch(() => null), 300); }
                    const {id, s} = await S.snap(`${k}-pressed`); y.snap = id; y.notices = s.notices;
                }
            }
        },
    });

    // ================================================================== people (Actors, Rules 3, 16)
    const roster = isOPS ? {au: 'author', a2: 'author', mg: 'manager', se: 'sectionEditor', rd: 'reader'} : {
        au: 'author', a2: 'author', mg: 'manager', ed: 'editor', pe: 'productionEditor', se: 'sectionEditor', cp: 'copyeditor', fd: 'funding', tr: 'translator', rd: 'reader', ...(isOJS ? {ge: 'guestEditor'} : {ca: 'chapterAuthor', ve: 'volumeEditor'})};
    const all = (t) => Object.entries(roster).map(([k, r]) => user(t, k, [r], `Given${k}`, 'Person'));
    const managerial = ['ed', 'pe'].filter((k) => roster[k]);
    await part('people', {
        async open(sess, o) { // the Author's draft opened by one account per role
            const C = await newContext('p', {users: all}), D = await K.seed(C, 'p', C.u('au')); o.id = D.id;
            for (const k of [...Object.keys(roster), 'admin']) {
                const S = await sess(C.u(k), C.ctx), v = await K.visit(S, S.wizard(D.id), `open-${k}`);
                o[k] = {status: v.status, wizard: await S.page.locator('.pkpSteps').count(), cancel: v.cancel, text: flat(v.text, 160), snap: v.snap};
                await S.close();
            }
        },
        async cancel(sess, o) {
            const C = await newContext('c', {users: all});
            for (const k of [...managerial, 'mg', 'admin']) {
                const D = await K.seed(C, `c${k}`, C.u('au')), S = await sess(C.u(k), C.ctx), p = S.page, x = o[k] = {id: D.id};
                await K.open(S, D.id); await p.locator('#cancelSubmission').click();
                const d = p.getByRole('dialog').filter({hasText: 'Cancel submission'}).last(); await d.waitFor({timeout: T}); x.dialog = flat(await d.innerText(), 300);
                const t0 = Date.now(); await d.getByRole('button', {name: 'OK', exact: true}).click();
                await p.waitForURL(/submission\/cancelled/, {timeout: 15_000}).catch(() => {}); await idle(p).catch(() => {});
                Object.assign(x, {url: rel(p.url()), sent: S.brief(t0), left: stored(D.id) || 'no row', snap: (await S.snap(`cancel-${k}-after`)).id});
                x.again = (({status, text}) => ({status, text: flat(text, 120)}))(await K.visit(S, S.wizard(D.id), `cancel-${k}-address`));
            }
        },
        async begin(sess, o) { // self-registration as installed
            const C = await newContext('b', {users: all});
            for (const k of Object.keys(roster).filter((x) => !['au', 'a2', 'rd'].includes(x))) {
                const S = await sess(C.u(k), C.ctx); const x = o[k] = await begin(S, C, C.u(k), `begin-${k}`);
                if ([...managerial, 'mg'].includes(k)) { await K.toReview2(S.page, 'Contributors'); await sleep(800); x.contributors = flat(await S.page.locator('.listPanel--contributor').first().innerText().catch(() => null), 200); x.snap = (await S.snap(`begin-${k}-contributors`)).id; }
            }
        },
        async gates(sess, o) { // self-registration off on every author role
            const C = await newContext('g', {users: all}), M = await sess(C.u('mg'), C.ctx);
            o.saved = []; for (const r of isOMP ? ['Author', 'Chapter Author'] : ['Author']) o.saved.push([r, await editRole(M, r, (w) => w.optionBox('Allow user self-registration').setChecked(false))]);
            for (const k of [...Object.keys(roster), 'admin']) {
                const S = await sess(C.u(k), C.ctx), x = o[k] = await startScreen(S, `gates-${k}`);
                x.roles = rolesOf(C, C.u(k));
                if (x.begin && ['ed', 'tr'].includes(k)) x.begun = await begin(S, C, C.u(k), `gates-${k}-begin`);
            }
        },
    });

    // ================================================================== closed (Rule 17)
    const SERIES = 'Alpha series', PLACE = isOMP ? SERIES : 'Alpha';
    const seriesTwo = {series: [{path: 'alpha', title: SERIES}, {path: 'beta', title: 'Beta series'}]};
    const pickSeries = async (S, id) => { // on "For the Editors", then "Continue"
        await K.openAt(S, id, ED); const p = S.page, r = p.getByRole('radio', {name: SERIES, exact: true});
        const o = {radios: await r.count()};
        if (o.radios) await r.check(); else await p.locator('select[name="seriesId"], select[id*="seriesId"]').first().selectOption({label: SERIES});
        await sleep(300); await S.snap('series-picked'); const t0 = Date.now(); await K.next(p); await sleep(800); o.sent = S.brief(t0); return o;
    };
    await part('closed', {
        async drafts(sess, o) {
            const C = await newContext('s', {users: all, ...(isOMP ? seriesTwo : two())}), D = {};
            const who = Object.keys(roster).filter((k) => ['au', 'mg', 'ed', 'pe', 'se', 'ge'].includes(k)).concat('admin');
            const V = {}; for (const k of who) V[k] = await sess(C.u(k), C.ctx);
            for (const k of who) { D[k] = await K.seed(C, `s${k}`, C.u(k), isOMP ? {} : {section: 'ALP'}); if (isOMP) o[`picked-${k}`] = await pickSeries(V[k], D[k].id); }
            const M = await sess(C.u('mg'), C.ctx);
            for (const how of ['restricted', 'inactive']) {
                const x = o[how] = {};
                if (how === 'inactive') x.reopened = await shut(M, 'open', PLACE);
                x.shut = await shut(M, how, PLACE);
                for (const k of who) {
                    const v = await K.visit(V[k], V[k].wizard(D[k].id), `${how}-${k}`), y = x[k] = {status: v.status, wizard: await V[k].page.locator('.pkpSteps').count(), text: flat(v.text, 330), snap: v.snap};
                    if (y.wizard) { await K.loaded(V[k].page); await K.toReview2(V[k].page, 'Review'); const s = await K.state(V[k].page); y.review = {banner: s.banner, flagged: s.flagged, submit: s.submit}; }
                    if (['ed', 'pe', 'mg'].includes(k)) { const a = await K.visit(V[k], V[k].wizard(D.au.id), `${how}-${k}-opens-au`); y.authorsDraft = {wizard: await V[k].page.locator('.pkpSteps').count(), text: flat(a.text, 120)}; }
                }
            }
        },
        async onReview(sess, o) { // closed while the Author stands on "Review": "Submit"
            for (const how of ['restricted', 'inactive']) {
                const C = await newContext(`x${how[0]}`, {users: people, ...(isOMP ? seriesTwo : two())}), S = await sess(C.u('au'), C.ctx), M = await sess(C.u('mg'), C.ctx);
                const D = await K.seed(C, 'x', C.u('au'), isOMP ? {} : {section: 'ALP'}), x = o[how] = {};
                if (isOMP) await pickSeries(S, D.id); else await K.openAt(S, D.id, 'Review');
                x.shut = await shut(M, how, PLACE); x.pressed = await K.pressSubmit(S, how); x.stored = stored(D.id);
            }
        },
    });

    // ================================================================== review (Rules 12, 13)
    await part('review', {
        series: isOMP ? async (sess, o) => {
            const C = await newContext('v', {users: people, ...seriesTwo, metadata: {subjects: 'request'}}), D = await K.seed(C, 'v', C.u('au')), S = await sess(C.u('au'), C.ctx), p = S.page;
            await K.openAt(S, D.id, ED); await K.typeRich(p, K.COMMENTS, 'A note.'); await sleep(300);
            o.step = flat(await p.locator('.pkpStep:not([hidden])').first().innerText(), 900);
            o.picked = await pickSeries(S, D.id);
            o.storedSeries = sql(app, `select series_id from publications where submission_id = ${D.id}`).trim();
            o.review = (await K.readReview(p)).panels; o.snap = (await S.snap('series-review', o)).id;
            await K.openAt(S, D.id, 'Review'); await sleep(500); o.reopened = (await K.readReview(p)).panels.filter((x) => /Editor/.test(x.name)).map((x) => x.text);
        } : null,
        async noAbstract(sess, o) { // begun on screen, nothing typed but the title; a journal and a server as the control
            const C = await newContext('a', {users: people, ...(isOMP ? {metadata: {subjects: 'request'}} : {})}), S = await sess(C.u('au'), C.ctx), p = S.page;
            const st = await K.start(S, `No abstract ${C.t}`); await K.loaded(p); o.id = st.id;
            for (let i = 0; i < 8 && (await K.curStep(p)) !== 'Review'; i++) {
                if ((await K.curStep(p)) === 'Details') { o.labels = (await p.locator('.pkpStep:not([hidden]) .pkpFormField').allInnerTexts()).map((x) => flat(x, 60)); await S.snap('no-abstract-details'); }
                if ((await K.curStep(p)) === 'For Readers') await p.getByRole('radio', {name: RELATION_NONE, exact: true}).check();
                await K.next(p);
            }
            const s = await K.state(p); Object.assign(o, {banner: s.banner, flagged: s.flagged, submit: s.submit}); await S.snap('no-abstract-review', o);
            if (isOMP) { // what the press's own settings offer about the abstract
                const M = await sess(C.u('mg'), C.ctx);
                await M.page.goto(M.url('/management/settings/workflow#submission/metadata')); await idle(M.page); await sleep(1500);
                const {s: scr} = await M.snap('press-metadata-settings'); o.settingsNameAbstract = /abstract/i.test((scr.text && scr.text.main) || ''); o.settings = flat(scr.text && scr.text.main, 1500);
            }
        },
    });

    // ================================================================== mail (Side effects)
    // the wizard in a language: on by the footer's last button, whatever it reads; the comments typed; submitted
    async function submitIn(S, id, locale, comment) {
        const p = S.page, o = {steps: []}, last = () => K.footer(p).locator('button').last();
        await p.goto('about:blank'); await p.goto(app.url(`/index.php/${S.ctx}/${locale}/submission?id=${id}`)); await K.loaded(p);
        for (let i = 0; i < 8; i++) {
            o.steps.push(await K.curStep(p));
            if (await p.locator('.submissionWizard__reviewPanel').first().isVisible().catch(() => false)) break;
            if (await p.locator(`#${K.ABSTRACT()}_ifr`).isVisible().catch(() => false)) await K.abstractIfEmpty(p);
            if (await p.locator(`#${K.COMMENTS}_ifr`).isVisible().catch(() => false)) { await sleep(1000); if (comment) await K.typeRich(p, K.COMMENTS, comment); if (isOPS) await p.locator('input[type="radio"][name="relationStatus"]').first().check(); await sleep(300); await S.snap(`${locale}-comments-step`); }
            await last().click(); await sleep(2500); await idle(p).catch(() => {});
        }
        await p.locator('.submissionWizard__loadingReview').waitFor({state: 'hidden', timeout: T}).catch(() => {}); await sleep(1000); await S.snap(`${locale}-review`);
        o.button = flat(await last().innerText()); o.since = new Date(Date.now() - 1000);
        await last().click(); const d = p.getByRole('dialog').last(); await d.waitFor({timeout: T}); o.question = flat(await d.innerText(), 400);
        await d.getByRole('button').filter({hasText: o.button}).last().click(); await sleep(5000); await idle(p); await S.snap(`${locale}-submitted`); o.stored = stored(id);
        return o;
    }
    const need = (x) => ({notifications: {notificationEditorAssignmentRequired: x}});
    await part('mail', {
        async people(sess, o) {
            const C = await newContext('m', {users: (t) => [...people(t), user(t, 'a2', ['author'], 'Olga', 'Other'), user(t, 'm2', ['manager'], 'Una', 'Untick', need({enabled: false})), user(t, 'm3', ['manager'], 'Nora', 'Nomail', need({email: false})),
                ...(isOPS ? [] : [user(t, 'ed', ['editor'], 'Edna', 'Editor'), user(t, 'pe', ['productionEditor'], 'Petra', 'Production')])]});
            const contributors = [['Cora', 'co'], ['Dina', 'di']].map(([g, k]) => ({givenName: g, familyName: 'Contributor', email: C.m(k)}));
            const A = await sess(C.u('au'), C.ctx), keys = ['au', 'a2', 'co', 'di', 'mg', 'm2', 'm3', ...managerial];
            for (const k of ['second', 'alone']) { // with a second Author on the draft, and without
                const D = await K.seed(C, k, C.u('au'), {contributors, ...(k === 'second' ? {participants: [{username: C.u('a2'), role: 'author'}]} : {})});
                const x = o[k] = {id: D.id, submitted: await submitIn(A, D.id, 'en', null)}; x.mail = await mailboxes(C, keys, x.submitted.since); x.title = D.title;
                x.tasks = {}; if (k === 'alone') continue;
                for (const u of ['mg', 'm2', 'm3', ...managerial]) x.tasks[u] = await tasks(await sess(C.u(u), C.ctx), D.title);
            }
        },
        async language(sess, o) { // one journal, English and French; the Author's wizard in each
            const C = await newContext('l', {...FR, users: (t) => [...people(t), user(t, 's1', ['sectionEditor'], 'Sena', 'Section')]});
            const A = await sess(C.u('au'), C.ctx), M = await sess(C.u('mg'), C.ctx);
            for (const locale of ['fr_CA', 'en']) {
                const D = await K.seed(C, locale.slice(0, 2), C.u('au'), {participants: [{username: C.u('s1'), role: 'sectionEditor'}], contributors: [{givenName: 'Cora', familyName: 'Contributor', email: C.m('co')}]});
                const x = o[locale] = {id: D.id, submitted: await submitIn(A, D.id, locale, 'Une note.')};
                x.mail = await mailboxes(C, ['au', 'co', 's1', 'mg'], x.submitted.since);
                await M.page.goto('about:blank'); await M.page.goto(app.url(`/index.php/${C.ctx}/en/dashboard/editorial?workflowSubmissionId=${D.id}&workflowMenuKey=workflow_${isOPS ? 5 : 1}`)); await idle(M.page); await sleep(1500);
                const {id, s} = await M.snap(`${locale}-workflow`), text = flat(s.text && s.text.dialog, 9000) || '', i = text.search(/Discussions/);
                x.workflow = {snap: id, discussions: text.slice(i, i + 300)};
            }
        },
    });

    // ================================================================== dois
    const doiCase = (extra) => async (sess, o) => {
        const C = await newContext('d', {users: people, ...(extra ? {doiPrefix: '10.1234', ...extra} : {})}); o.settings = extra;
        const D = await K.seed(C, 'd', C.u('au')), A = await sess(C.u('au'), C.ctx), M = await sess(C.u('mg'), C.ctx);
        const rows = () => sql(app, `SELECT doi, status FROM dois WHERE context_id = ${C.id} ORDER BY doi_id`).trim();
        o.before = rows(); await K.openAt(A, D.id, 'Review'); const r = await K.pressSubmit(A, 'submit'); o.complete = r.complete; o.after = rows();
        const {DoisPage} = rootPage('DoisPages.js'); await new DoisPage(M.page, C.ctx).goto().catch((e) => { o.page = flat(e.message, 200); }); await sleep(800);
        const more = M.page.locator('main').getByRole('button', {name: /Show more details/i}).first(); if (await more.count()) { await more.click().catch(() => {}); await sleep(1200); }
        const {id, s} = await M.snap('dois-page'); o.screen = {snap: id, text: flat(s.text && s.text.main, 700), boxes: await M.page.locator('main input[type="text"]').evaluateAll((els) => els.map((e) => e.value).filter(Boolean))};
    };
    const kinds = {enabledDoiTypes: ['publication', 'representation']};
    await part('dois', isOPS ? {production: doiCase({doiCreationTime: 'production', ...kinds}), onPublication: doiCase({doiCreationTime: 'publication', ...kinds}), never: doiCase({doiCreationTime: 'never', ...kinds}), fresh: doiCase(null)} : {});

    // ================================================================== admin (OPS2, A9)
    await part('admin', {
        async bare(sess, o) {
            const C = await newContext('z', {users: (t) => [...people(t), {username: 'admin', roles: ['reader']}, user(t, 'rd', ['reader'], 'Rita', 'Reader'), user(t, 'se', ['sectionEditor'], 'Sena', 'Section')]});
            const X = await sess('admin', C.ctx), P = X.page; o.roles0 = rolesOf(C, 'admin');
            await usersOnScreen(X, 'users-before');
            await P.locator('tr').filter({hasText: 'admin@mail.test'}).first().locator('button').last().click(); await sleep(500);
            await P.getByRole('menuitem', {name: /^Edit$/}).first().click();
            await P.waitForURL(/management\/settings\/user\/\d+/, {timeout: T}); await idle(P); await sleep(800);
            await P.locator('tr').filter({hasText: /manager/i}).filter({has: P.getByRole('button', {name: /Remove Role/i})}).first().getByRole('button', {name: /Remove Role/i}).click(); await sleep(600);
            await P.locator('[role="dialog"]:visible').last().getByRole('button', {name: /^Remove Role$/i}).click(); await idle(P); await sleep(1500);
            o.roles1 = rolesOf(C, 'admin');
            const M = await sess(C.u('mg'), C.ctx), S = {admin: await sess('admin', C.ctx), rd: await sess(C.u('rd'), C.ctx), se: await sess(C.u('se'), C.ctx)};
            for (const k of Object.keys(S)) { const x = o[k] = {roles0: rolesOf(C, C.u(k))}; x.visit = await startScreen(S[k], `${k}-visit`); x.rolesVisited = rolesOf(C, C.u(k)); }
            o.usersAfterVisit = await usersOnScreen(M, 'users-after-visit');
            const p = S.admin.page; await startScreen(S.admin, 'admin-form'); await sleep(2500);
            const dlg = p.locator('[role="dialog"]:visible').last(); if (await dlg.count()) { o.dialogOnLoad = flat(await dlg.innerText(), 300); await S.admin.snap('admin-dialog-on-load'); }
            // U08 A22: the "Error" window of an administrator without a manager role; "OK" closes it
            const refusedWindow = p.locator('[role="dialog"]:visible').filter({hasText: 'The current role does not have access'});
            await p.addLocatorHandler(refusedWindow, () => refusedWindow.getByRole('button', {name: /^OK$/}).click());
            o.begun = await begin(S.admin, C, 'admin', 'admin-begin').catch((e) => ({ERROR: flat(e.message, 300)}));
            o.usersAfterBegin = (await usersOnScreen(M, 'users-after-begin')).filter((x) => /admin/.test(x));
        },
    });

    // ================================================================== relation (U75)
    await part('relation', isOPS ? {
        async french(sess, o) {
            const C = await newContext('q', {...FR, users: people}), D = await K.seed(C, 'q', C.u('au')), A = await sess(C.u('au'), C.ctx), p = A.page, last = () => K.footer(p).locator('button').last();
            for (const locale of ['fr_CA', 'en']) {
                const x = o[locale] = {};
                await p.goto('about:blank'); await p.goto(app.url(`/index.php/${C.ctx}/${locale}/submission?id=${D.id}`)); await K.loaded(p);
                for (let i = 0; i < 8 && !(await p.locator('input[name="relationStatus"]:visible').count()); i++) { if (await p.locator(`#${K.ABSTRACT()}_ifr`).isVisible().catch(() => false)) await K.abstractIfEmpty(p); await last().click(); await sleep(2500); await idle(p).catch(() => {}); }
                const field = () => p.locator('.pkpFormField').filter({has: p.locator('input[name="relationStatus"]')}).first();
                x.step = await K.curStep(p); x.field = flat(await field().innerText(), 500);
                await p.locator('input[name="relationStatus"]').last().check(); await sleep(500);
                x.published = flat(await p.locator('.pkpForm').filter({has: p.locator('input[name="relationStatus"]')}).first().innerText(), 700); x.snap = (await A.snap(`${locale}-for-readers`, x)).id;
                await last().click(); await sleep(3000); await idle(p).catch(() => {});
                x.review = (await K.readReview(p)).panels.map((y) => `${y.name}: ${flat(y.text, 220)}`); x.reviewSnap = (await A.snap(`${locale}-review`, x.review)).id;
            }
            const S = await K.seed(C, 'done', C.u('au'), {submitted: true}), M = await sess(C.u('mg'), C.ctx), q = M.page; o.workflow = {};
            const pub = sql(app, `select current_publication_id from submissions where submission_id = ${S.id}`).trim();
            for (const locale of ['fr_CA', 'en']) {
                await q.goto('about:blank'); await q.goto(app.url(`/index.php/${C.ctx}/${locale}/dashboard/editorial?workflowSubmissionId=${S.id}&workflowMenuKey=publication_${pub}_titleAbstract`)); await idle(q); await sleep(2000);
                const b = q.getByRole('button', {name: 'Relations', exact: true}).first(), y = o.workflow[locale] = {button: await b.count()};
                if (y.button) { await b.click(); await sleep(1000); }
                y.panel = flat(await q.locator('.pkpFormField').filter({has: q.locator('input[name="relationStatus"]')}).first().innerText({timeout: 5000}).catch(() => null), 500); y.snap = (await M.snap(`${locale}-relations-panel`, y)).id;
            }
        },
    } : {});
});
