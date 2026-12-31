// U54 on stable-3_5_0, claim check K2: the stage boxes of the "Roles" list, the manager-level rows, "Remove"
// (Settings › Users & Roles › "Roles"). Spec lines/stable-3_5_0/docs/specs/U54-roles-configuration.md: Rules 6 to 11, 16,
// 20, 21, Side effects "A stage change applies…", register A2, A3, A4, A6, retired A5, A15; notes td6, td8, td10, td12, td16.
// No assertions: the script records, the reader judges. Every part seeds its own scratch contexts (tag prefix u54vk2).
//
//   for R in s1 s2; do for A in ojs omp ops; do for P in boxes member mgr variants remove contrib published; do
//     PKP_E2E_LINE=stable-3_5_0 PART=$P PROBE_RUN=$R PROBE_FEATURE=U54-stable-3_5_0 PROBE_AGENT=ccK2 \
//       node bin/probe.js $A lines/stable-3_5_0/shared/playwright/checks/U54-stable-3_5_0/K2/k2.js
//   done; done; done
// (side by side through bin/par.sh). The script takes the app's shared lock itself (bin/app-lock.sh) and gives it up between
// screens once it has held it for HOLD seconds, so it is started without the wrapper. STEPS=a,b narrows a part to those steps.
// Part `contrib` uses the contributor helpers of ../../U41-stable-3_5_0/K5/lib.js; nothing else is needed.
// Facts: k2-<PART>-facts-<run>-<app>.json; snapshots <PART>-<nn>-<name>-<run>-<app>.json and .png, all in the agent's folder.
//
// PART:
//   boxes      Rules 7 to 10: every row's boxes; a press on each greyed box; the open boxes of the Subscription Manager and
//              reviewer rows; a box pressed three times, timed, by keyboard, by a double click, under a filter, on page 2, after another manager's press; a
//              role's last stage in the list and in its window; one press by every manager-level account and the administrator
//   member     Rule 6, Side effects (td16): an assigned member's dashboard, stages and "Participants" while the role's boxes
//              go off and on, one stage and two; the mail and the tasks they get
//   mgr        Rules 11 and 16, A2, A3 (td10): the manager row, the stage filter, "Assign" on every stage, the windows of the
//              manager role and "Production editor" saved unchanged, what an assigned and an unassigned production editor open
//   variants   Rule 16's other saves of "Production editor": a changed name, a ticked option {OJS OMP}
//   remove     Rules 20, 21, A4, A6 (td8): "Confirm" and its ways out, every refusal, a removal under a filter and on
//              a later page, the screens that offered the role, a role gone since the list was drawn
//   contrib    Rule 21 (td12): a created Author-level role that contributors hold and no user does
//   published  A15's old symptom: a role's window saved unchanged, then a member's "Save" on a published item's title
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {forEachApp, launch, signIn, signOut, shot, record, loc, note, idle, tag, sql} = kit;

const RUN = process.env.PROBE_RUN || 'r0';
const PART = process.env.PART;
const ONLY = process.env.STEPS ? process.env.STEPS.split(',') : null;
const PARTS = ['boxes', 'member', 'mgr', 'variants', 'remove', 'contrib', 'published'];
if (!PARTS.includes(PART)) throw new Error(`PART= one of ${PARTS.join(', ')}`);
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php/, '');
const whole = (s) => new RegExp(`^\\s*${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);

// ---- the app lock, given up between screens (the pattern of shared/playwright/checks/U10/I1230/i1230.js)
const HOLD = 150;
let holder = null, heldSince = 0, appName = null;
const take = () => new Promise((resolve, reject) => {
    if (holder) return resolve();
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: path.join(__dirname, '../../../../../../..'), stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });

const VOC = {
    ojs: {stages: ['Submission', 'Review', 'Copyediting', 'Production'], keys: ['workflow_1', 'workflow_3', 'workflow_4', 'workflow_5'], mgr: 'Journal manager', editor: 'Journal editor', pe: 'Production editor', se: 'Section editor',
        ce: 'Copyeditor', ceKey: 'copyeditor', ceStage: 'Copyediting', other: 'Production', level: 'Journal Manager'},
    omp: {stages: ['Submission', 'Internal Review', 'External Review', 'Copyediting', 'Production'], keys: ['workflow_1', 'workflow_2', 'workflow_3', 'workflow_4', 'workflow_5'], mgr: 'Press manager', editor: 'Press editor', pe: 'Production editor', se: 'Series editor',
        ce: 'Copyeditor', ceKey: 'copyeditor', ceStage: 'Copyediting', other: 'Production', level: 'Press Manager'},
    ops: {stages: ['Production'], keys: ['workflow_5'], mgr: 'Preprint Server manager', editor: null, pe: null, se: 'Moderator', ce: 'Editorial Board Member', ceKey: 'editorialBoardMember', ceStage: 'Production', other: null, level: 'Manager'},
};
const ROWS = (g) => [...g.querySelectorAll('tr.gridRow')].filter((r) => r.getClientRects().length).map((r) => {
    const tds = [...r.querySelectorAll('td')];
    const l = tds[0] && tds[0].querySelector('.label');
    return {name: ((l || tds[0] || {}).innerText || '').replace(/\s+/g, ' ').trim(), level: (tds[1] ? tds[1].innerText : '').trim(),
        boxes: [...r.querySelectorAll('input[type=checkbox]')].map((c) => `${c.checked ? 'x' : '-'}${c.disabled ? 'd' : ''}`).join(' '), arrow: !!r.querySelector('a.show_extras, a.hide_extras')};
});

forEachApp(async (app) => {
    appName = app.name; await take();
    const V = VOC[app.name];
    const isOPS = app.name === 'ops', isOJS = app.name === 'ojs', isOMP = app.name === 'omp';
    const F = {};
    const save = () => record(`k2-${PART}-facts`, F);

    // ------------------------------------------------------------------------------------------------ one browser
    async function browser(label) {
        const b = await launch(app); const {page} = b;
        page.setDefaultTimeout(15_000); page.setDefaultNavigationTimeout(90_000);
        const st = {dialogs: [], answer: true, posts: [], bad: [], errs: [], n: 0};
        page.on('dialog', async (d) => { const yes = st.answer; st.dialogs.push(`${d.type()}: ${flat(d.message(), 200)} -> ${yes ? 'OK' : 'Cancel'}`); await (yes ? d.accept() : d.dismiss()).catch(() => {}); });
        page.on('request', (r) => { if (/user-group/i.test(r.url()) && r.method() === 'POST') st.posts.push(rel(r.url()).replace(/^.*\$\$\$call\$\$\$/, '').replace(/csrfToken=[^&]*&?/, '')); });
        page.on('response', (r) => { if (r.status() >= 400) st.bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 160)}`); });
        page.on('pageerror', (e) => st.errs.push(flat(e.message, 200)));
        const k = {page, st, close: b.close};
        k.snap = async (name, extra) => {
            const n = `${PART}-${String(++st.n).padStart(2, '0')}-${label ? `${label}-` : ''}${name}`;
            const s = await kit.screen(page).catch((e) => ({url: page.url(), error: flat(e.message, 200), notices: []}));
            if (extra !== undefined) s.facts = extra;
            record(n, s); await shot(page, n, {viewport: true}).catch(() => {});
            k.last = s; k.lastName = n;
            if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); }
            return s;
        };
        k.told = (s) => (s.notices || []).map((x) => flat(typeof x === 'string' ? x : x.text || JSON.stringify(x), 260));
        k.settle = async (ms = 350) => { await idle(page).catch(() => {}); await page.waitForFunction(() => !window.jQuery || window.jQuery(':animated').length === 0, null, {timeout: 5000}).catch(() => {}); await sleep(ms); };
        k.go = async (u) => { await page.goto('about:blank').catch(() => {}); const r = await page.goto(u).catch((e) => ({err: flat(e.message, 150)})); await idle(page).catch(() => {}); return r && r.status ? r.status() : r; };
        k.at = (ctx, p) => app.url(`/index.php/${ctx}${p}`);
        k.as = async (u, ctx) => { await signOut(page).catch(() => {}); await signIn(page, u, {contextPath: ctx}); await idle(page).catch(() => {}); };
        // ---- the list
        k.grid = () => page.locator('#roleGridContainer');
        k.count = async () => { const m = flat(await k.grid().innerText().catch(() => ''), 1e6).match(/\d+ - \d+ of \d+ items/); return m ? m[0] : null; };
        k.per = async (n) => { const got = page.waitForResponse((r) => /fetch-grid/.test(r.url()), {timeout: 10000}).catch(() => null); await k.grid().locator('select.itemsPerPage').selectOption({label: String(n)}); await got; await k.settle(900); };
        k.pageLink = async (t) => { const got = page.waitForResponse((r) => /fetch-grid/.test(r.url()), {timeout: 10000}).catch(() => null); await k.grid().locator('.gridPages a').filter({hasText: whole(t)}).first().click(); await got; await k.settle(700); };
        k.openRoles = async (ctx, {whole: all = true} = {}) => {
            await k.go(k.at(ctx, '/en/management/settings/access'));
            if (!(await page.locator('#roles-button').count())) await k.go(k.at(ctx, '/management/access'));
            const err = page.getByRole('dialog', {name: 'Error'}); if (await err.count()) await err.getByRole('button', {name: 'OK'}).click().catch(() => {});
            await page.locator('#roles-button').click({timeout: 8000});
            await k.grid().locator('tr.gridRow').first().waitFor({timeout: T}); await k.settle(400);
            const m = String(await k.count()).match(/- (\d+) of (\d+)/);
            if (all && m && Number(m[1]) < Number(m[2])) { const opts = (await k.grid().locator('select.itemsPerPage option').allInnerTexts()).map((x) => x.trim()); const big = opts.find((x) => Number(x) >= Number(m[2])); if (big) await k.per(big); }
        };
        k.rows = () => k.grid().evaluate(ROWS).catch(() => []);
        k.names = async () => (await k.rows()).map((r) => r.name);
        k.row = async (name) => (await k.rows()).find((r) => r.name === name) || null;
        k.boxes = async (name) => { const r = await k.row(name); return r ? r.boxes : 'NOT LISTED'; };
        k.rowLoc = (name) => k.grid().locator('tr.gridRow').filter({has: page.locator('.label', {hasText: whole(name)})}).first();
        k.box = (name, stage) => k.rowLoc(name).locator('input[type=checkbox]').nth(V.stages.indexOf(stage));
        /** One press on one box: the box over time with no reload, what was sent, the notices, the browser's dialogs. */
        k.press = async (name, stage, {how = 'click', snap = null, times = false} = {}) => {
            const o = {row: name, stage, before: await k.boxes(name)}; const m = {d: st.dialogs.length, p: st.posts.length, b: st.bad.length};
            await kit.screen(page).catch(() => {}); // empties the notices read so far
            for (const c of await page.locator('.app__notifications button').all()) await c.click({timeout: 1000}).catch(() => {}); // notices of earlier presses can lie over a box of the last column
            const w = page.waitForResponse((r) => /assign-stage/.test(r.url()), {timeout: 6000}).catch(() => null);
            const box = k.box(name, stage);
            if (how === 'click') await box.click(); else if (how === 'dbl') await box.dblclick(); else if (how === 'space') { await box.focus(); await page.keyboard.press('Space'); } else await box.click({force: true, timeout: 3000}).catch(() => {});
            if (times) { o.over = {}; const t0 = Date.now(); for (const ms of [0, 100, 300, 600, 1200]) { await sleep(Math.max(0, ms - (Date.now() - t0))); o.over[ms] = await k.boxes(name); } }
            const r = await w; o.answer = r ? r.status() : 'nothing sent'; await k.settle(500);
            o.after = await k.boxes(name); const s = snap ? await k.snap(snap) : await kit.screen(page).catch(() => ({notices: []}));
            o.notices = k.told(s); o.sent = st.posts.slice(m.p).length; if (st.dialogs.length > m.d) o.dialogs = st.dialogs.slice(m.d); if (st.bad.length > m.b) o.failed = st.bad.slice(m.b);
            o.windows = await page.locator('[role=dialog]:visible').count(); return o;
        };
        k.brief = (o) => `${o.before} -> ${o.after} | ${o.answer} | ${o.notices.join(' / ')}${o.dialogs ? ` | ${o.dialogs.join(' / ')}` : ''}${o.windows ? ` | ${o.windows} window(s)` : ''}`;
        k.filter = async (which, label) => {
            const f = k.grid().locator('#userGroupSearchForm');
            if (!(await f.isVisible())) { await k.grid().locator('.header a').filter({hasText: whole('Search')}).first().click(); await f.waitFor({state: 'visible', timeout: 5000}); await sleep(400); }
            const got = page.waitForResponse((r) => /fetch-grid/.test(r.url()), {timeout: 10000}).catch(() => null);
            await f.locator(`select[name="${which === 'stage' ? 'selectedStageId' : 'selectedRoleId'}"]`).selectOption({label}); await got; await k.settle(700);
        };
        // ---- a row's line, the role window
        k.action = async (name, act) => {
            const row = k.rowLoc(name); const more = row.locator('a.show_extras');
            if (await more.count()) { await more.first().click(); await sleep(350); }
            await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: act, exact: true}).click();
        };
        k.form = () => page.locator('form#userGroupForm');
        k.openEdit = async (name) => { await k.action(name, 'Edit'); await k.form().locator('select[name=roleId]').waitFor({state: 'attached', timeout: T}); await k.settle(700); };
        k.winStages = () => k.form().evaluate((f) => [...f.querySelectorAll('input[name="assignedStages[]"]')].map((i) => `${(i.closest('label') || f.querySelector(`label[for="${i.id}"]`) || {innerText: i.value}).innerText.trim()}=${i.checked ? 'x' : '-'}${i.disabled ? 'd' : ''}${i.getClientRects().length ? '' : 'h'}`).join(' | '));
        k.cancel = async () => { await k.form().getByRole('link', {name: 'Cancel', exact: true}).click(); await sleep(900); };
        k.ok = async (name) => {
            const n = st.dialogs.length; const w = page.waitForResponse((r) => r.url().includes('update-user-group'), {timeout: 8000}).catch(() => null);
            await k.form().getByRole('button', {name: 'OK', exact: true}).click(); const r = await w; await sleep(900); await k.settle(400);
            const s = await k.snap(`${name}-ok`); return {answer: r ? r.status() : 'nothing sent', notices: k.told(s), dialogs: st.dialogs.slice(n), open: await k.form().isVisible().catch(() => false)};
        };
        // ---- "Remove"
        k.confirm = () => page.getByRole('dialog').filter({hasText: 'You are about to remove this role'}).last();
        k.askRemove = async (name) => { await k.action(name, 'Remove'); await k.confirm().getByRole('button', {name: 'OK', exact: true}).waitFor({timeout: T}); await sleep(300); };
        k.remove = async (name, snapName) => {
            const o = {before: {row: !!(await k.row(name)), count: await k.count(), shown: (await k.rows()).length}}; const m = {d: st.dialogs.length, b: st.bad.length};
            await k.askRemove(name); o.text = flat(await k.confirm().innerText()); if (snapName) await k.snap(`${snapName}-confirm`); else await kit.screen(page).catch(() => {});
            const w = page.waitForResponse((r) => r.url().includes('remove-user-group'), {timeout: 10000}).catch(() => null);
            await k.confirm().getByRole('button', {name: 'OK', exact: true}).click(); const r = await w; await sleep(700); await k.settle(500);
            const s = snapName ? await k.snap(`${snapName}-after`) : await kit.screen(page).catch(() => ({notices: []}));
            o.answer = r ? r.status() : 'nothing sent'; o.notices = k.told(s); o.after = {row: !!(await k.row(name)), count: await k.count(), shown: (await k.rows()).length};
            if (st.dialogs.length > m.d) o.dialogs = st.dialogs.slice(m.d); if (st.bad.length > m.b) o.failed = st.bad.slice(m.b); return o;
        };
        k.saysRemoved = (o) => `${o.answer} | ${o.notices.join(' / ')} | row ${o.before.row} -> ${o.after.row} | ${o.before.count} -> ${o.after.count} | rows shown ${o.before.shown} -> ${o.after.shown}${o.dialogs ? ` | ${o.dialogs.join(' / ')}` : ''}`;
        // ---- a submission
        k.stage = async (ctx, sid, key, snapName, view = 'editorial', round = false) => {
            await k.go(k.at(ctx, `/en/dashboard/${view}?workflowSubmissionId=${sid}${key ? `&workflowMenuKey=${key}` : ''}`)); await k.settle(900);
            // the stage's own key opens "Review" with no round chosen, its lists empty: press the round
            // (an item seeded here has rounds in one review stage only)
            if (round) { const l = page.locator('[role=dialog] nav a:visible').filter({hasText: whole('Review Round 1')}); if (await l.count()) { await l.first().click(); await k.settle(1200); } }
            if (snapName) await k.snap(snapName); return k.stageRead();
        };
        k.stageRead = () => page.evaluate(() => {
            const vis = (e) => e.getClientRects().length > 0; const f = (x) => (x || '').replace(/\s+/g, ' ').trim();
            const d = [...document.querySelectorAll('[role=dialog]')].filter(vis); const t = d.map((x) => x.innerText).join('\n'); const col = document.querySelector('[data-cy="workflow-secondary-items"]');
            return {gate: /You don't currently have access to that stage of the workflow\./.test(t) ? 'NO ACCESS TO THE STAGE' : /The current role does not have access to this operation\./.test(t) ? 'ERROR DIALOG: role has no access' : 'open', windows: d.length,
                heads: d.length ? [...d[0].querySelectorAll('h1,h2,h3')].filter(vis).map((h) => f(h.innerText)).filter(Boolean).slice(0, 14) : [], buttons: d.length ? [...d[0].querySelectorAll('button')].filter(vis).map((x) => f(x.innerText)).filter((x) => x && x.length < 40).slice(0, 24) : [],
                participants: col ? [...col.querySelectorAll('li')].filter((l) => l.querySelector('button')).map((l) => f(l.innerText).replace(/ More Actions$/, '')) : null, text: f(t).slice(0, 700)};
        });
        k.gate = (r) => `${r.gate}${r.participants ? ` | participants: ${r.participants.join('; ') || 'none'}` : ' | no Participants panel'} | ${r.heads.join(' > ')}`;
        k.assign = async () => {
            const btn = page.locator('[data-cy="workflow-secondary-items"]').getByRole('button', {name: 'Assign', exact: true}); if (!(await btn.count())) return 'no "Assign"';
            await btn.click(); const sel = page.locator('select[name="filterUserGroupId"]').last(); await sel.waitFor({timeout: T}); await k.settle(400);
            const o = (await sel.locator('option').allInnerTexts()).map((x) => x.trim()); return o;
        };
        return k;
    }
    const step = async (name, fn, k) => {
        if (ONLY && !ONLY.includes(name)) return;
        const o = F[name] = {}; const t0 = Date.now(); const m = k ? {b: k.st.bad.length, e: k.st.errs.length} : null;
        try { const r = await fn(o); if (r !== undefined) F[name] = r; } catch (e) { (F[name] = o).FAILED = flat(e.stack || e.message, 700); if (k) await k.snap(`zz-failed-${name}`).catch(() => {}); }
        if (k) { k.st.answer = true; const c = {server: k.st.bad.slice(m.b).filter((x) => /^5/.test(x)), script: k.st.errs.slice(m.e)}; if (c.server.length || c.script.length) F[`${name}.crash`] = c; }
        console.log(`[k2 ${app.name} ${RUN} ${PART}] ${name} (${Math.round((Date.now() - t0) / 1000)}s): ${JSON.stringify(F[name]).slice(0, 1500)}`); save();
    };
    const PEOPLE = {m: ['Mia', 'Manager'], n: ['Nan', 'Second'], me: ['Mel', 'Both'], e: ['Eda', 'Editor'], pe: ['Pia', 'Production'], pu: ['Pam', 'Unassigned'], cm: ['Cato', 'Custom'], se: ['Sena', 'Section'], ce: ['Cora', 'Copy'], au: ['Ada', 'Author'], a: ['Quilla', 'Brandt'], rv: ['Rhea', 'Reviewer'], h: ['Hana', 'Holder'], h2: ['Hugo', 'Holder'], ps: ['Paz', 'Past']};
    const world = async (suffix, people, extra = {}) => {
        const p = tag(`u54vk2${suffix}`);
        const users = Object.entries(people).map(([s, r]) => ({username: `${p}${s}`, ...(Array.isArray(r) ? {roles: r} : typeof r === 'string' ? {roles: [r]} : r), givenName: (PEOPLE[s] || [s.toUpperCase()])[0], familyName: (PEOPLE[s] || ['', 'Person'])[1]}));
        const {context, ...rest} = extra;
        // a preprint section seeded without a word count leaves "Title & Abstract" answering 500 (U17's spec, td20): no subject here
        const c = await app.api.createContext({tag: p, context: {name: `U54 K2 ${p}`, acronym: 'KTW', country: 'CA', ...(context || {})}, users, ...(isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0}]} : {}), ...rest});
        note(`[${app.name}] ${RUN} ${PART}: scratch ${p}`);
        return {p, t: p, id: c.contextId, u: (s) => (s === 'admin' ? 'admin' : `${p}${s}`)};
    };
    const item = async (W, k, title, more = {}) => (await app.api.createSubmission({tag: `${W.p}${k}`, context: W.p, submitter: W.u('au'), title, ...more})).submissionId;
    const dropAdmin = (W) => sql(app, `delete from user_user_groups where user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = ${W.id})`);
    const role = (key, level, name, stages) => ({key, level, name, abbrev: `K${key.toUpperCase()}`.slice(0, 6), ...(stages ? {stages} : {})});

    const K = await browser('');
    const {page} = K;
    try {
        // ================================================================================================ boxes
        if (PART === 'boxes') {
            const W = await world('b', {m: 'manager', cm: 'kmgr', se: 'sectionEditor', ...(isOPS ? {} : {e: 'editor', pe: 'productionEditor'})}, {customRoles: [
                role('kmgr', 'manager', 'K2 Manager'), role('kasst', 'assistant', 'K2 Assistant'), role('krev', 'reviewer', 'K2 Reviewer'), role('kread', 'reader', 'K2 Reader'), role('kauth', 'author', 'K2 Author'), role('ksub', 'subEditor', 'K2 Subeditor'),
                role('kone', 'assistant', 'K2 One stage', ['production']), ...(isOJS ? [role('kssm', 'subscriptionManager', 'K2 Subscription')] : [])]});
            const N = await world('bn', {m: 'manager'}); dropAdmin(N);
            const ONE = isOPS ? 'K2 One stage' : V.ce; const PR = 'Production';
            await K.as(W.u('m'), W.p); await K.openRoles(W.p);
            await step('table', async (o) => {
                const r = await K.rows(); await K.snap('list', r); o.rows = r.map((x) => `${x.name} | ${x.level} | ${x.boxes}`); o.count = await K.count();
                await loc(page, 'Roles list: a row by name', K.rowLoc(V.ce)); await loc(page, 'Roles list: a row\'s stage boxes, in column order', K.rowLoc(V.ce).locator('input[type=checkbox]'));
            }, K);
            await step('greyed', async (o) => {
                for (const r of await K.rows()) { const bs = r.boxes.split(' '); for (let i = 0; i < bs.length; i++) { if (!/d/.test(bs[i])) continue; const n = K.st.posts.length; await K.box(r.name, V.stages[i]).click({force: true, timeout: 3000}).catch(() => {}); await sleep(250); (o[r.name] = o[r.name] || []).push(K.st.posts.length === n ? 'nothing' : 'SENT'); } }
                await K.settle(600); await K.snap('greyed-pressed'); o.unchanged = JSON.stringify((await K.rows()).map((r) => [r.name, r.boxes]).sort()) === JSON.stringify(F.table.rows.map((x) => { const p = x.split(' | '); return [p[0], p[2]]; }).sort());
            }, K);
            await step('open', async (o) => {
                const targets = isOJS ? [['Subscription Manager', V.stages], ['K2 Subscription', V.stages], ['Reviewer', ['Review']], ['K2 Reviewer', ['Review']]] : isOMP ? ['Internal Reviewer', 'External Reviewer', 'K2 Reviewer'].map((n) => [n, ['Internal Review', 'External Review']]) : [];
                targets.push(['K2 Author', V.stages], ['K2 Subeditor', V.stages], ['Author', V.stages.slice(0, 1)]);
                for (const [n, ss] of targets) for (const s of ss) { const a = await K.press(n, s); const b = await K.press(n, s); o[`${n}: ${s}`] = [K.brief(a), K.brief(b)]; }
                await K.openRoles(W.p); o.sameAfterReload = JSON.stringify((await K.rows()).map((r) => [r.name, r.boxes]).sort()) === JSON.stringify(F.table.rows.map((x) => { const p = x.split(' | '); return [p[0], p[2]]; }).sort());
            }, K);
            await step('thrice', async (o) => {
                await K.openRoles(W.p); const S0 = isOPS ? 'K2 Assistant' : V.ce;
                for (const i of [1, 2, 3]) { const r = await K.press(S0, PR, {times: true, snap: `press-${i}`}); o[i] = K.brief(r); o[`${i} over time`] = r.over; }
                const s = await page.locator('.app__notifications, .ui-pnotify').evaluateAll((e) => e.map((x) => { const b = x.getBoundingClientRect(); return `x${Math.round(b.x)} y${Math.round(b.y)}`; })); o.place = s;
                await K.openRoles(W.p); o.reload = await K.boxes(S0); o.off = K.brief(await K.press(S0, PR)); await K.openRoles(W.p); o.reloadOff = await K.boxes(S0);
            }, K);
            await step('stay', async (o) => { // a press, another screen's tab and back, with no reload
                const S0 = isOPS ? 'K2 Assistant' : V.ce; o.on = K.brief(await K.press(S0, PR)); await page.locator('#users-button, #access-button').first().click(); await K.settle(500); await page.locator('#roles-button').click(); await K.settle(700); o.back = await K.boxes(S0); o.off = K.brief(await K.press(S0, PR));
            }, K);
            await step('fast', async (o) => {
                const S0 = isOPS ? 'K2 Assistant' : V.ce; const a = await K.press(S0, PR, {how: 'dbl', snap: 'double-click'}); o.double = K.brief(a); o.sent = a.sent; await sleep(800); o.settled = await K.boxes(S0); await K.openRoles(W.p); o.reload = await K.boxes(S0);
                if (/x$/.test(o.reload)) await K.press(S0, PR); o.space = K.brief(await K.press(S0, PR, {how: 'space'})); o.spaceAgain = K.brief(await K.press(S0, PR, {how: 'space'}));
                const c = K.rowLoc(S0).locator('td').last(); const n = K.st.posts.length; await c.click({position: {x: 3, y: 3}}).catch(() => {}); await sleep(600); o.besideTheBox = K.st.posts.length - n;
            }, K);
            await step('last', async (o) => {
                await K.openRoles(W.p); o.start = await K.boxes(ONE); o.untick = K.brief(await K.press(ONE, isOPS ? PR : V.ceStage, {snap: 'last-unticked'})); await K.openRoles(W.p); o.reload = await K.boxes(ONE);
                await K.openEdit(ONE); o.window = await K.winStages(); await K.snap('last-window'); await K.cancel();
                o.okWithNone = await (async () => { await K.openEdit(ONE); const r = await K.ok('none-unchanged'); return {...r, row: await K.boxes(ONE)}; })();
                o.tick = K.brief(await K.press(ONE, isOPS ? PR : V.ceStage)); await K.openRoles(W.p); await K.openEdit(ONE);
                const bs = K.form().locator('input[name="assignedStages[]"]'); for (let i = 0; i < await bs.count(); i++) if (await bs.nth(i).isChecked()) await bs.nth(i).uncheck();
                o.windowUnticked = await K.winStages(); o.ok = await K.ok('last-in-window'); o.rowAtOnce = await K.boxes(ONE); await K.openRoles(W.p); o.rowReload = await K.boxes(ONE); await K.openEdit(ONE); o.reopened = await K.winStages(); await K.snap('last-reopened'); await K.cancel();
            }, K);
            await step('filtered', async (o) => {
                await K.openRoles(W.p); const s = isOPS ? PR : V.ceStage; await K.filter('stage', s); o.start = {count: await K.count(), names: await K.names()}; o.untick = K.brief(await K.press(ONE, s, {snap: 'filtered-unticked'})); o.after = {count: await K.count(), listed: !!(await K.row(ONE))};
                await K.openRoles(W.p); o.reload = await K.boxes(ONE); await K.filter('level', 'Assistant'); o.level = {count: await K.count()}; o.tick = K.brief(await K.press(ONE, s)); o.levelAfter = {count: await K.count(), listed: !!(await K.row(ONE))}; o.again = K.brief(await K.press(ONE, s)); o.third = K.brief(await K.press(ONE, s));
                await K.openRoles(W.p); o.end = await K.boxes(ONE);
            }, K);
            await step('two managers', async (o) => { // a box another manager has changed since this list was drawn
                await K.openRoles(W.p); const S0 = isOPS ? 'K2 Assistant' : V.ce; const Q = await browser('other'); try {
                    await Q.as(W.u('m'), W.p); await Q.openRoles(W.p); o.first = K.brief(await K.press(S0, PR)); const a = await Q.press(S0, PR, {snap: 'ticked-by-another'}); o.tickAgain = Q.brief(a); o.tickFailed = a.failed; const b = await Q.press(S0, PR, {how: 'force'}); o.pressAfter = Q.brief(b); await Q.openRoles(W.p); o.reload = await Q.boxes(S0);
                    await K.openRoles(W.p); o.off = K.brief(await K.press(S0, PR)); const c = await Q.press(S0, PR, {snap: 'unticked-by-another'}); o.untickAgain = Q.brief(c); o.untickFailed = c.failed; await Q.openRoles(W.p); o.end = await Q.boxes(S0);
                } finally { await Q.close(); }
            }, K);
            await step('page2', async (o) => {
                await K.openRoles(W.p, {whole: false}); if (!(await K.grid().locator('select.itemsPerPage option').count())) { o.none = await K.count(); return; }
                await K.per(10); await K.pageLink('2'); const r = (await K.rows()).find((x) => /^K2 (Assistant|Author|Subeditor)$|^(Indexer|Layout Editor|Proofreader|Author)$/.test(x.name)); o.row = r && r.name; o.count = await K.count();
                for (const i of [1, 2]) o[i] = K.brief(await K.press(r.name, PR, i === 1 ? {snap: 'page-2'} : {})); o.countAfter = await K.count();
            }, K);
            await step('who', async (o) => {
                await K.openRoles(W.p); await K.openEdit('K2 Manager'); await K.form().locator('input[name="permitSettings"]').check(); o.given = (await K.ok('given')).notices;
                const S0 = isOPS ? 'K2 Assistant' : V.ce;
                for (const [u, X] of [['cm', W], ...(isOPS ? [] : [['e', W], ['pe', W]]), ['admin', W], ['admin', N]]) {
                    const key = X === N ? 'admin with no role' : u; await K.as(X.u(u), X.p); await K.openRoles(X.p); const n = X === N && isOPS ? V.ce : S0; await K.snap(`as-${key.replace(/ /g, '-')}`);
                    const greyed = (await K.rows()).filter((r) => /d/.test(r.boxes)).map((r) => r.name); o[key] = {greyedRows: greyed, on: K.brief(await K.press(n, PR)), off: K.brief(await K.press(n, PR))};
                }
            }, K);
        }

        // ================================================================================================ member (Rule 6, Side effects, td16)
        if (PART === 'member') {
            const ST = V.ceStage;
            const W = await world('m', {m: 'manager', ce: V.ceKey, se: 'sectionEditor', au: 'author'}, {});
            await K.as(W.u('m'), W.p); await K.openRoles(W.p); if (isOPS) await step('boardProduction', async () => K.brief(await K.press(V.ce, ST)), K);
            const parts = [{username: W.u('ce'), role: V.ceKey}, {username: W.u('se'), role: 'sectionEditor'}];
            const A = await item(W, 'a', 'First held item', {participants: parts, ...(isOPS ? {} : {decisions: ['skipExternalReview'], files: [{file: 'article.pdf'}]})});
            const B = await item(W, 'b', 'Second held item', {participants: parts, ...(isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']})});
            const C = await browser('member'); await C.as(W.u('ce'), W.p); const since = new Date();
            const tasks = async () => sql(app, `select count(*) from notifications n join users u using (user_id) where u.username = '${W.u('ce')}'`).trim();
            const look = async (o, label) => {
                const c = C.page; await C.go(C.at(W.p, '/en/dashboard/editorial')); await C.settle(900); const s = await C.snap(`${label}-dashboard`);
                o.dashboard = {url: rel(c.url()), titles: ['First held item', 'Second held item'].filter((x) => (s.text.main || '').includes(x)), dialog: flat(s.text.dialog, 200), menu: flat(await c.locator('nav').first().innerText().catch(() => ''), 300)};
                const v = c.getByRole('row').filter({hasText: 'First held item'}).getByRole('button', {name: /^View/}).first();
                if (await v.count()) { await v.click(); await C.settle(1200); const q = await C.snap(`${label}-pressed-view`); o.pressedView = {...(await C.stageRead()), url: rel(c.url()), dialog: flat(q.text.dialog, 300)}; o.pressedView = `${C.gate(o.pressedView)} | ${o.pressedView.text.slice(0, 260)}`; const okb = c.getByRole('button', {name: 'OK', exact: true}); if (/ERROR/.test(o.pressedView) && await okb.count()) { await okb.first().click(); await sleep(900); const z = await C.snap(`${label}-error-closed`); o.errorClosed = {dialog: flat(z.text.dialog, 200), main: flat(z.text.main, 200), url: rel(c.url())}; } } else o.pressedView = 'no "View" on the row';
                o.stages = {}; for (const [n, id] of [['first', A], ['second', B]]) for (const key of V.keys) o.stages[`${n} ${key}`] = C.gate(await C.stage(W.p, id, key, `${label}-${n}-${key}`));
                await K.as(W.u('m'), W.p); o.manager = {}; for (const [n, id] of [['first', A], ['second', B]]) for (const key of V.keys) o.manager[`${n} ${key}`] = (await K.stage(W.p, id, key, `${label}-manager-${n}-${key}`)).participants;
                await K.stage(W.p, A, isOPS ? 'workflow_5' : 'workflow_4'); o.assign = await K.assign(); await K.openRoles(W.p); o.row = await K.boxes(V.ce); o.mails = await app.mail.count({to: `${W.u('ce')}@mail.test`, since}); o.tasks = await tasks();
            };
            await step('before', (o) => look(o, 'before'), C);
            await step('open while unticked', async (o) => { // the member's stage stays open in their browser while the box goes off
                await C.stage(W.p, A, isOPS ? 'workflow_5' : 'workflow_4'); o.press = K.brief(await K.press(V.ce, ST, {snap: 'unticked'})); await sleep(1500); const s = await C.snap('open-meanwhile'); o.member = {...(await C.stageRead()), notices: C.told(s)}; o.member = `${C.gate(o.member)} | ${o.member.notices.join(' / ')}`;
            }, K);
            await step('no stage', (o) => look(o, 'none'), C);
            await step('back', async (o) => { o.press = K.brief(await K.press(V.ce, ST)); await look(o, 'back'); }, C);
            if (!isOPS) {
                await step('two stages', async (o) => { o.press = K.brief(await K.press(V.ce, V.other)); await look(o, 'two'); }, C);
                await step('other stage only', async (o) => { o.press = K.brief(await K.press(V.ce, ST)); await look(o, 'other'); }, C);
                await step('se one off', async (o) => { o.press = K.brief(await K.press(V.se, 'Copyediting')); await C.as(W.u('se'), W.p); for (const key of V.keys) o[key] = C.gate(await C.stage(W.p, A, key, `se-off-${key}`)); o.back = K.brief(await K.press(V.se, 'Copyediting')); for (const key of V.keys) o[`${key} back`] = C.gate(await C.stage(W.p, A, key)); }, C);
            }
            await step('author off', async (o) => { const s = isOPS ? 'Production' : 'Copyediting'; const key = isOPS ? 'workflow_5' : 'workflow_4'; await C.as(W.u('au'), W.p); const seen = async (l) => { const r = await C.stage(W.p, A, key, `author-${l}`, 'mySubmissions'); return `${C.gate(r)} | ${r.text.slice(0, 200)}`; };
                o.before = await seen('before'); o.press = K.brief(await K.press('Author', s)); o.off = await seen('off'); o.back = K.brief(await K.press('Author', s)); o.on = await seen('on'); }, C);
            // `many`: is the notice always the pressed row's? 24 presses, with what the page itself saw clicked (one run of s1 answered for the row below)
            await step('many', async (o) => { const s = isOPS ? 'Production' : 'Copyediting'; await K.openRoles(W.p);
                await K.page.evaluate(() => { window.hits = []; document.addEventListener('click', (e) => { const r = e.target.closest('tr.gridRow'); if (r) window.hits.push(`${e.target.tagName} ${r.querySelector('.label').innerText.trim()}`); }, true); });
                o.odd = []; o.n = 0; for (let i = 0; i < 12; i++) for (const r of ['Author', V.ce]) { const x = K.brief(await K.press(r, s)); const hit = await K.page.evaluate(() => window.hits.splice(0).join(' + ')); o.n++; if (!x.includes(`${r} role`) || hit !== `INPUT ${r}`) o.odd.push(`${r} | hit ${hit} | ${x}`); }
            }, K);
            await step('mails', async (o) => { for (const u of ['ce', 'se', 'au']) o[u] = await app.mail.count({to: `${W.u(u)}@mail.test`, since}); o.tasks = await tasks(); });
            await C.close();
        }

        // ================================================================================================ mgr (Rules 11, 16, A2, A3, td10)
        if (PART === 'mgr') {
            const W = await world('g', {m: 'manager', me: isOPS ? ['manager', 'kmgr'] : ['manager', 'editor'], cm: 'kmgr', au: 'author', ...(isOPS ? {} : {e: 'editor', pe: 'productionEditor', pu: 'productionEditor', rv: isOMP ? ['externalReviewer', 'internalReviewer'] : 'externalReviewer'})}, {customRoles: [role('kmgr', 'manager', 'K2 Manager')]});
            const parts = isOPS ? [] : [{username: W.u('pe'), role: 'productionEditor'}];
            const files = isOPS ? {} : {files: [{file: 'article.pdf'}], reviewRounds: [{files: [{file: 'article.pdf'}], reviewers: [{username: W.u('rv'), status: 'completed'}]}]};
            // one item past review (every stage reached) and one still in review
            const DONE = await item(W, 'd', 'Item in production', isOPS ? {} : {participants: parts, decisions: ['sendExternalReview', 'accept', 'sendToProduction'], ...files});
            const REV = isOPS ? null : await item(W, 'r', 'Item in review', {participants: parts, decisions: ['sendExternalReview'], ...files});
            // a press's item in internal review: its "Internal Review" entry is read there, the two others never had that stage
            const INT = isOMP ? await item(W, 'i', 'Item in internal review', {participants: parts, decisions: ['sendInternalReview'], files: [{file: 'article.pdf'}], reviewRounds: [{stage: 'internal', files: [{file: 'article.pdf'}], reviewers: [{username: W.u('rv'), status: 'completed'}]}]}) : null;
            const at = (id, key) => (key === 'workflow_2' ? INT : id); const rounds = (key) => /workflow_[23]$/.test(key);
            await K.as(W.u('m'), W.p); await K.openRoles(W.p);
            const mgrRows = async () => (await K.rows()).filter((r) => r.level === V.level).map((r) => `${r.name}: ${r.boxes}`);
            const filters = async () => { const o = {}; await K.openRoles(W.p); for (const s of V.stages) { await K.filter('stage', s); o[s] = (await K.rows()).filter((r) => r.level === V.level).map((r) => r.name); await K.snap(`filter-${s.replace(/ /g, '')}`); } await K.openRoles(W.p); return o; };
            const assigns = async (who, label) => { const o = {}; await K.as(W.u(who), W.p); for (const key of V.keys) { const r = await K.stage(W.p, at(DONE, key), key, `${label}-${who}-${key}`, 'editorial', rounds(key)); const a = await K.assign(); if (Array.isArray(a)) await K.snap(`${label}-assign-${key}`); o[key] = {gate: r.gate, first: r.heads[1], assign: a}; } return o; };
            await step('start', async (o) => { o.rows = await mgrRows(); await K.snap('list'); o.filters = await filters(); o.m = await assigns('m', 'start'); }, K);
            await step('people', async (o) => { // whom each manager-level choice of "Assign" lists
                const {ParticipantsPanel} = require('../../../pages/StageParticipantsPages.js'); const P = new ParticipantsPanel(page, W.p);
                for (const r of [V.mgr, V.editor, V.pe, 'K2 Manager'].filter(Boolean)) { await P.goto(DONE, {menuKey: 'workflow_5'}); const w = await P.openAssign(); if (!(await w.roleOptions()).map((x) => x.trim()).includes(r)) { o[r] = 'not offered'; continue; } await w.chooseRole(r); await K.settle(600); o[r] = await w.peopleNames(); await K.snap(`people-${r.replace(/ /g, '')}`); }
            }, K);
            const peLook = async (label) => {
                const o = {}; const C = await browser('pe'); try {
                    for (const u of ['pe', 'pu']) { await C.as(W.u(u), W.p); for (const [n, id] of [['done', DONE], ['review', REV]]) for (const key of V.keys) { const r = await C.stage(W.p, at(id, key), key, `${label}-${u}-${n}-${key}`, 'editorial', rounds(key)); o[`${u} ${n} ${key}`] = `${C.gate(r)} | names the reviewer: ${/Rhea Reviewer/.test(await C.page.locator('body').innerText())} | Add Reviewer: ${r.buttons.includes('Add Reviewer')} | file: ${/article\.pdf/.test(await C.page.locator('body').innerText())}`; } }
                } finally { await C.close(); } return o;
            };
            if (!isOPS) {
                await step('peBefore', () => peLook('before'), K);
                await step('peSaved', async (o) => { await K.as(W.u('m'), W.p); await K.openRoles(W.p); o.before = await K.boxes(V.pe); await K.openEdit(V.pe); o.window = await K.winStages(); await K.snap('pe-window'); o.ok = await K.ok('pe-unchanged'); o.atOnce = await K.boxes(V.pe); await K.openRoles(W.p); o.reload = await K.boxes(V.pe); o.greyedPress = await (async () => { const n = K.st.posts.length; await K.box(V.pe, 'Submission').click({force: true}).catch(() => {}); await sleep(600); return K.st.posts.length - n; })(); o.filters = await filters(); }, K);
                await step('peAfter', () => peLook('after'), K);
                await step('assignAfterPe', () => assigns('m', 'after-pe'), K);
            }
            await step('mgrSaved', async (o) => { // the manager role's window, "OK" with nothing changed, by a manager who holds a second manager-level role
                await K.as(W.u('me'), W.p); if (isOPS) { await K.as(W.u('m'), W.p); await K.openRoles(W.p); await K.openEdit('K2 Manager'); await K.form().locator('input[name="permitSettings"]').check(); o.given = (await K.ok('given')).notices; await K.as(W.u('me'), W.p); }
                await K.openRoles(W.p); o.before = await mgrRows(); await K.openEdit(V.mgr); o.settingsBox = await K.form().locator('input[name="permitSettings"]').evaluate((b) => `${b.checked ? 'x' : '-'}${b.disabled ? 'd' : ''}`); o.window = await K.winStages(); await K.snap('mgr-window'); o.ok = await K.ok('mgr-unchanged'); o.atOnce = await mgrRows(); await K.openRoles(W.p); o.reload = await mgrRows(); await K.snap('mgr-saved-list'); o.filters = await filters();
            }, K);
            await step('assignAfterMgr', () => assigns('m', 'after-mgr'), K);
            const opens = async (u) => { await K.as(W.u(u), W.p); await K.go(K.at(W.p, '/en/management/settings/access')); const s = await K.snap(`settings-as-${u}`); return `${await page.locator('#roles-button').count() ? 'opens' : 'denied'} ${rel(page.url())} ${flat(s.text.main, 120)}`; };
            await step('settingsKept', async (o) => { o.m = await opens('m'); }, K);
            await step('mgrAlone', async (o) => { await K.openRoles(W.p); await K.openEdit(V.mgr); o.settingsBox = await K.form().locator('input[name="permitSettings"]').evaluate((b) => `${b.checked ? 'x' : '-'}${b.disabled ? 'd' : ''}`); o.ok = await K.ok('mgr-alone'); o.m = await opens('m'); }, K);
        }

        // ================================================================================================ variants (Rule 16's other saves)
        if (PART === 'variants' && !isOPS) {
            for (const [k, change] of [['name', async () => K.form().locator('input[name="name[en]"]').fill('Production lead')], ['option', async () => K.form().locator('input[name="masthead"]').check()], ['editor', null]]) await step(k, async (o) => {
                const W = await world(`v${k[0]}`, {m: 'manager'}); await K.as(W.u('m'), W.p); await K.openRoles(W.p); const n = k === 'editor' ? V.editor : V.pe; const now = k === 'name' ? 'Production lead' : n;
                o.before = await K.boxes(n); await K.openEdit(n); if (change) await change(); o.ok = await K.ok(k); o.atOnce = await K.boxes(now); await K.openRoles(W.p); o.reload = await K.boxes(now); await K.snap(`${k}-list`);
            }, K);
        }

        // ================================================================================================ remove (Rules 20, 21, A4, A6, td8)
        if (PART === 'remove') {
            const spare = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta', 'Theta', ...(isOPS ? ['Iota', 'Kappa', 'Lambda'] : [])];
            const W = await world('r', {m: 'manager', se: 'sectionEditor', h: ['reader', 'cur'], h2: ['reader', 'mix'], ps: {roles: ['reader'], pastRoles: [{role: 'past'}]}, x: {roles: ['reader'], pastRoles: [{role: 'mix'}]}, y: {roles: ['again', 'reader'], pastRoles: [{role: 'again'}]}, z: {roles: [], pastRoles: [{role: 'gone'}]}, dis: {roles: ['off'], disabled: true}, au: 'author', nw: 'reader'}, {customRoles: [
                role('cur', 'assistant', 'K2 Current', ['production']), role('past', 'assistant', 'K2 Past'), role('mix', 'assistant', 'K2 Mix'), role('again', 'assistant', 'K2 Again'), role('gone', 'assistant', 'K2 Gone'), role('off', 'assistant', 'K2 Disabled'),
                role('free', 'assistant', 'K2 Free', ['production']), role('pen', 'author', 'K2 Penfold', ['production']), ...spare.map((n, i) => role(`s${i}`, 'assistant', `K2 ${n}`, ['production']))]});
            const S = await item(W, 's', 'Item offering roles', isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']});
            await K.as(W.u('m'), W.p); await K.openRoles(W.p); const start = await K.names();
            await step('confirm', async (o) => {
                o.count = await K.count(); await K.askRemove('K2 Free'); const s = await K.snap('confirm'); o.text = s.text.dialog; o.aria = await K.confirm().ariaSnapshot(); await loc(page, 'Remove: the "Confirm" window', K.confirm());
                for (const how of ['Cancel', 'Escape', 'arrow', 'outside']) {
                    if (!(await K.confirm().isVisible().catch(() => false))) await K.askRemove('K2 Free'); const n = K.st.posts.length, d = K.st.dialogs.length; let pressed = true;
                    if (how === 'Cancel') await K.confirm().getByRole('button', {name: 'Cancel', exact: true}).click(); else if (how === 'Escape') await page.keyboard.press('Escape'); else if (how === 'outside') await page.mouse.click(8, 450);
                    else { const x = K.confirm().getByRole('button', {name: /Close/}); pressed = await x.count(); if (pressed) await x.first().click(); }
                    await sleep(1000); o[how] = {pressed, closed: !(await K.confirm().isVisible().catch(() => false)), sent: K.st.posts.length - n, dialogs: K.st.dialogs.slice(d), listed: !!(await K.row('K2 Free')), notices: K.told(await K.snap(`way-${how}`))};
                }
                await K.openRoles(W.p); o.sameAfterReload = JSON.stringify([...start].sort()) === JSON.stringify((await K.names()).sort());
            }, K);
            await step('installed', async (o) => { // every installed role, held ones included
                await K.openRoles(W.p); for (const n of start.filter((x) => !/^K2 /.test(x))) { const r = await K.remove(n, [V.mgr, 'Reader', V.ce].includes(n) ? `installed-${n.replace(/ /g, '')}` : null); o[n] = K.saysRemoved(r); } await K.openRoles(W.p); o.allStill = start.filter((x) => !/^K2 /.test(x)).every((n) => true) && JSON.stringify([...start].sort()) === JSON.stringify((await K.names()).sort());
            }, K);
            await step('held', async (o) => { for (const n of ['K2 Current', 'K2 Past', 'K2 Mix', 'K2 Again', 'K2 Gone', 'K2 Disabled']) o[n] = K.saysRemoved(await K.remove(n, `held-${n.slice(3)}`)); await K.openRoles(W.p); o.allStill = JSON.stringify([...start].sort()) === JSON.stringify((await K.names()).sort()); }, K);
            await step('membersKeep', async (o) => { await K.go(K.at(W.p, '/en/management/settings/access')); await K.settle(1200); await K.snap('users-list'); const r = await page.locator('table tbody tr').evaluateAll((t) => t.map((x) => x.innerText.replace(/\s+/g, ' ').trim().slice(0, 160))); o.users = r.filter((x) => /Holder|K2/.test(x)); }, K);
            // the screens that offer a role
            const offered = async (label) => {
                const o = {}; await K.stage(W.p, S, 'workflow_5'); const a = await K.assign(); await K.snap(`${label}-assign`); o.assign = Array.isArray(a) ? a.filter((x) => /^K2/.test(x)) : a;
                await K.go(K.at(W.p, '/en/management/settings/access')); await page.getByRole('button', {name: 'Invite to a role'}).click(); const f = page.getByLabel(/Search for a user by email address/); await f.waitFor({timeout: T}); await f.fill(`${W.u('nw')}@mail.test`); await page.getByRole('button', {name: 'Search User', exact: true}).click(); await page.getByRole('heading', {name: /Enter details/}).first().waitFor({timeout: T}).catch(() => {}); await K.settle(700);
                let r = page.getByRole('row').filter({hasText: 'Select a new role'}).last(); if (!(await r.count())) { await page.getByRole('button', {name: 'Add Another Role'}).click().catch(() => {}); await sleep(600); r = page.getByRole('row').filter({hasText: 'Select a new role'}).last(); }
                o.invite = (await r.getByRole('combobox').first().locator('option').allInnerTexts().catch(() => [])).map((x) => x.trim()).filter((x) => /^K2/.test(x)); await K.snap(`${label}-invite`);
                await K.go(K.at(W.p, `/en/dashboard/editorial?workflowSubmissionId=${S}&workflowMenuKey=publication_contributors`)); await K.settle(1000); await page.getByRole('button', {name: /^Add Contributor/}).first().click(); await page.locator('input[name^="givenName"]').first().waitFor({timeout: T}); await K.settle(900);
                o.contributor = (await page.locator('[data-cy="active-modal"] label').filter({has: page.locator('input[type=radio]')}).allInnerTexts()).map((x) => x.trim()); await K.snap(`${label}-contributor`);
                await K.go(K.at(W.p, '/en/management/settings/website')); await page.locator('#appearance-button').click().catch(() => {}); await sleep(500); const mb = page.locator('#appearance-masthead-button'); if (await mb.count()) { await mb.click(); await K.settle(700); const ms = await K.snap(`${label}-masthead-order`); o.mastheadOrder = (ms.text.main.match(/^\s*K2 .*$/gm) || []).map((x) => x.trim()); } else o.mastheadOrder = 'no tab';
                await K.go(K.at(W.p, '/en/user/profile')); await page.getByRole('tab', {name: 'Roles', exact: true}).first().click(); await K.settle(1000); const pr = await K.snap(`${label}-profile-roles`); o.profile = (String(pr.text.main).match(/K2 (Free|Penfold|[A-Z][a-z]+)\b/g) || []).filter((x) => !/K2 u54/.test(x));
                await K.openRoles(W.p); return o;
            };
            await step('options', async (o) => { // the two options that put a role on further screens
                await K.openRoles(W.p); await K.openEdit('K2 Penfold'); await K.form().locator('input[name="permitSelfRegistration"]').check(); o.pen = (await K.ok('penfold-selfreg')).notices; await K.openEdit('K2 Free'); await K.form().locator('input[name="masthead"]').check(); o.free = (await K.ok('free-masthead')).notices; await K.openRoles(W.p);
            }, K);
            await step('offeredBefore', () => offered('before'), K);
            await step('removed', async (o) => { o.free = K.saysRemoved(await K.remove('K2 Free', 'free')); o.names = (await K.names()).filter((x) => /^K2 (Free|Penfold)/.test(x)); o.pen = K.saysRemoved(await K.remove('K2 Penfold', 'penfold')); await K.openRoles(W.p); o.reload = {count: await K.count(), listed: (await K.names()).filter((x) => /^K2 (Free|Penfold)/.test(x))}; }, K);
            await step('offeredAfter', () => offered('after'), K);
            await step('underFilters', async (o) => {
                await K.openRoles(W.p); await K.filter('level', 'Assistant'); o.level = K.saysRemoved(await K.remove('K2 Alpha', 'level-filter')); await K.openRoles(W.p); await K.filter('stage', 'Production'); o.stage = K.saysRemoved(await K.remove('K2 Beta', 'stage-filter')); o.refusedUnderFilter = K.saysRemoved(await K.remove('K2 Current')); await K.openRoles(W.p); o.reload = await K.count();
            }, K);
            await step('page2', async (o) => {
                await K.openRoles(W.p, {whole: false}); const per = K.grid().locator('select.itemsPerPage option'); o.choices = (await per.allInnerTexts()).map((x) => x.trim()); await K.per(o.choices.includes('10') ? 10 : o.choices[0]); let mine = []; for (const n of ['2', '3', '4']) { if (mine.length || !(await K.grid().locator('.gridPages a').filter({hasText: whole(n)}).count())) continue; await K.pageLink(n); o.page = n; mine = (await K.names()).filter((x) => /^K2 (Gamma|Delta|Epsilon|Zeta|Eta|Theta|Iota|Kappa|Lambda)$/.test(x)); } await K.snap('later-page');
                o.page2 = await K.names(); o.removed = mine[0]; o.first = mine[0] ? K.saysRemoved(await K.remove(mine[0], 'later-page')) : 'no removable role on page 2'; o.namesAfter = await K.names(); o.refused = K.saysRemoved(await K.remove((await K.names()).find((x) => !/^K2 (Gamma|Delta|Epsilon|Zeta|Eta|Theta|Iota|Kappa|Lambda)$/.test(x)))); await K.openRoles(W.p); o.reload = {count: await K.count(), listed: (await K.names()).includes(mine[0])};
            }, K);
            await step('gone', async (o) => { // a role another manager has removed, still in this list: a box, "Remove" and "Edit"
                await K.openRoles(W.p); const left = (await K.names()).filter((x) => /^K2 (Gamma|Delta|Epsilon|Zeta|Eta|Theta|Iota|Kappa|Lambda)$/.test(x)); const Q = await browser('other'); try {
                    await Q.as(W.u('m'), W.p); await Q.openRoles(W.p); for (const n of left.slice(0, 3)) await K.remove(n); o.roles = left.slice(0, 3);
                    const all = async (fn) => { const m = {b: Q.st.bad.length, d: Q.st.dialogs.length, e: Q.st.errs.length}; let r; try { r = await fn(); } catch (e) { r = `script stopped: ${flat(e.message, 160)}`; } return {r, failed: Q.st.bad.slice(m.b), dialogs: Q.st.dialogs.slice(m.d), script: Q.st.errs.slice(m.e)}; };
                    o.box = await all(async () => Q.brief(await Q.press(left[0], 'Production', {snap: 'gone-box'})));
                    o.edit = await all(async () => { await Q.action(left[2], 'Edit'); await sleep(2500); const s = await Q.snap('gone-edit'); return {window: flat(s.text.dialog, 300), notices: Q.told(s)}; });
                    { const d = Q.page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}); if (await d.count()) { await d.last().click(); await sleep(1500); const z = await Q.snap('gone-edit-ok'); o.editAfterOk = flat(z.text.dialog, 200) || 'no window left'; } if (await Q.page.locator('[role=dialog]:visible').count()) { o.emptyEditWindow = true; await Q.page.locator('[role=dialog]:visible').getByRole('button', {name: /^Close/}).last().click({timeout: 5000}).catch((e) => { o.closeFailed = flat(e.message, 160); }); await sleep(1500); o.editClosed = !(await Q.page.locator('[role=dialog]:visible').count()); } }
                    o.remove = await all(async () => { const r = Q.saysRemoved(await Q.remove(left[1], 'gone-remove')); const open = await Q.confirm().isVisible().catch(() => false); const w = {r, windowStays: open}; if (open) { const n = Q.st.posts.length; await Q.confirm().getByRole('button', {name: 'OK', exact: true}).click({timeout: 3000}).catch(() => {}); await sleep(1500); w.okAgainSent = Q.st.posts.length - n; await Q.confirm().getByRole('button', {name: 'Cancel', exact: true}).click({timeout: 3000}).catch(() => {}); await sleep(900); w.afterCancel = await Q.confirm().isVisible().catch(() => false); await Q.snap('gone-remove-cancelled'); if (w.afterCancel) await Q.openRoles(W.p); } return w; });
                    await Q.openRoles(W.p); o.listedAfterReload = (await Q.names()).filter((x) => left.slice(0, 3).includes(x));
                } finally { await Q.close(); }
            }, K);
        }

        // ================================================================================================ contrib (Rule 21, td12)
        if (PART === 'contrib') {
            const L = require('../../U41-stable-3_5_0/K5/lib.js').make(app, 'contrib-lib');
            const W = await world('c', {m: 'manager', a: 'author', h: 'held'}, {customRoles: [role('free', 'author', 'Freebooter'), role('held', 'author', 'Heldrole'), role('idle', 'author', 'Idlerole')], ...(isOJS ? {sections: [{abbrev: 'ART', title: 'Articles'}], issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {})});
            const U = await L.submission(W, 'u', {title: 'Unpublished item'}); const P = await L.submission(W, 'p', {title: 'Published item', published: true});
            const M = await L.session(W.u('m'), W); const R = await L.session();
            await K.as(W.u('m'), W.p);
            const read = async (label) => { const o = {}; for (const [n, X] of [['unpublished', U], ['published', P]]) { await L.openList(M, W, X.id); o[n] = await L.rows(M.page); await L.snap(M.page, `${label}-${n}-list`); } const a = await L.landing(R, W, P.id, `${label}-reader`); o.reader = {status: a.status, text: a.textNoHeading || a.body, how: a.how}; o.errors = {m: M.errors.splice(0), r: R.errors.splice(0)}; return o; };
            await step('contributors', async (o) => { for (const [n, X] of [['U', U], ['P', P]]) { await L.openList(M, W, X.id); await L.add(M, {given: 'Fay', family: `Free${n}`, email: `${W.p}fay${n}@mail.test`, role: 'Freebooter'}); await L.add(M, {given: 'Hope', family: `Held${n}`, email: `${W.p}hope${n}@mail.test`, role: 'Heldrole'}); } o.done = true; }, K);
            await step('before', () => read('before'), K);
            await K.openRoles(W.p);
            await step('heldByUserAndContributors', async (o) => { const r = await K.remove('Heldrole', 'heldrole'); o.said = K.saysRemoved(r); }, K);
            await step('cancelled', async (o) => { await K.askRemove('Freebooter'); await K.confirm().getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(900); o.listed = !!(await K.row('Freebooter')); o.rows = (await read('cancelled')).published; }, K);
            await step('freebooter', async (o) => { const r = await K.remove('Freebooter', 'freebooter'); o.confirm = r.text; o.said = K.saysRemoved(r); }, K);
            await step('after', () => read('after'), K);
            await step('idlerole', async (o) => { const r = await K.remove('Idlerole', 'idlerole'); o.confirm = r.text; o.said = K.saysRemoved(r); }, K);
            await step('author', async (o) => { o.said = K.saysRemoved(await K.remove('Author', 'author')); }, K);
            await M.close(); await R.close();
        }

        // ================================================================================================ published (A15's old symptom)
        if (PART === 'published') {
            const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
            const W = await world('p', {m: 'manager', se: 'sectionEditor', au: 'author'}, isOJS ? {sections: [{abbrev: 'ART', title: 'Articles'}], issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {});
            const P = await item(W, 'p', 'Published first title', {published: true, submitted: true, abstract: 'An abstract.', participants: [{username: W.u('se'), role: 'sectionEditor'}], ...(isOJS ? {issue: {volume: 1, number: 1, year: 2026}} : {})});
            const C = await browser('se');
            const change = async (title) => {
                await C.as(W.u('se'), W.p); await C.go(C.at(W.p, `/en/dashboard/editorial?workflowSubmissionId=${P}&workflowMenuKey=publication_titleAbstract`)); await C.settle(1500); const s = await C.snap(`form-${title.replace(/ /g, '')}`); const o = {text: flat(s.text.dialog, 500)};
                const sv = C.page.getByRole('button', {name: 'Save', exact: true}).last(); o.save = {count: await C.page.getByRole('button', {name: 'Save', exact: true}).count(), disabled: await sv.isDisabled({timeout: 3000}).catch(() => null)}; if (o.save.disabled !== false) return o;
                const n = C.st.bad.length; const w = C.page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 10000}).catch(() => null);
                const f = new WorkflowPage(C.page, W.p, {labels: isOPS ? {publicationGroup: 'Preprint'} : {}}); o.typed = await f.saveTitle(title).then(() => 'saved').catch((e) => flat(e.message, 200)); const r = await w; o.answer = r ? r.status() : 'nothing sent'; const z = await C.snap(`saved-${title.replace(/ /g, '')}`); o.notices = C.told(z); o.failed = C.st.bad.slice(n); return o;
            };
            const reader = async () => { const Q = await browser('reader'); try { await Q.go(Q.at(W.p, `/en/${isOJS ? 'article/view' : isOMP ? 'catalog/book' : 'preprint/view'}/${P}`)); await Q.snap('reader'); return flat(await Q.page.locator('h1').first().innerText(), 100); } finally { await Q.close(); } };
            await step('beforeRoleSave', async (o) => { Object.assign(o, await change('Second title')); o.reader = await reader(); }, C);
            await K.as(W.u('m'), W.p); await K.openRoles(W.p);
            await step('roleSave', async (o) => { o.before = await K.boxes(V.se); await K.openEdit(V.se); o.ok = await K.ok('se-unchanged'); o.after = await K.boxes(V.se); }, K);
            await step('afterRoleSave', async (o) => { Object.assign(o, await change('Third title')); o.reader = await reader(); }, C);
            await C.close();
        }
    } finally {
        F.dialogs = K.st.dialogs; F.bad = [...new Set(K.st.bad)]; F.errs = [...new Set(K.st.errs)]; save();
        await K.close(); await give();
    }
});
