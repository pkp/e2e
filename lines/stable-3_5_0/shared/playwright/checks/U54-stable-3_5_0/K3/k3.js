// U54 on stable-3_5_0, claim check K3: the role window (Settings › Users & Roles › "Roles" › "Create New Role", a row's
// "Edit"). Spec lines/stable-3_5_0/docs/specs/U54-roles-configuration.md: Fields (the role window, the level table),
// Rules 12 to 15, 17, 18, Settings bullets 2 and 3, register A7, A10, A11, A12, OPS2.
// No assertions: the script records, the reader judges. Every part seeds its own scratch contexts (tag prefix u54vk3).
//
//   for R in s1 s2; do for A in ojs omp ops; do for P in window keep save spaces ways lock masthead forms abbrev reviewer hosted; do
//     PKP_E2E_LINE=stable-3_5_0 PART=$P PROBE_RUN=$R PROBE_FEATURE=U54-stable-3_5_0 PROBE_AGENT=ccK3 \
//       node bin/probe.js $A lines/stable-3_5_0/shared/playwright/checks/U54-stable-3_5_0/K3/k3.js
//   done; done; done
// (side by side through bin/par.sh). The script takes the app's shared lock itself (bin/app-lock.sh) and gives it up between
// screens once it has held it for HOLD seconds, so it is started without the wrapper. It needs no other script or file.
// Facts: k3-<PART>-facts-<run>-<app>.json; snapshots <PART>-<nn>-<name>-<run>-<app>.json and .png, all in the agent's folder.
//
// PART:
//   window    "Create New Role" as it opens (timed), every level in sequence and on a fresh window, Reader after Reviewer,
//             ticked boxes greyed by a level change, "Edit" of every installed role, the window for every manager-level
//             account and the administrator with and without a role, the page for the other levels
//   keep      what "OK" stores: nothing changed on Reader, Production editor, a manager role, Author, Section editor; boxes
//             ticked and then greyed by a level change; the metadata box's ticked start
//   save      empty boxes, no stage, stages, a rename, the manager level, a name used twice, a name with signs, OK twice
//   spaces    a name or abbreviation of spaces (A10), the second "OK", the broken window's ways out
//   ways      "Cancel", the arrow, Escape, the shaded page, reload, another address and Back, with the caret in and out
//   lock      "Permit changes to Settings" for every manager-level account; "OK" in one's own role's window (A11); who mends it
//   masthead  "Present a masthead based on user enrollments" off and on again
//   forms     one form language, French ticked on "Languages", a journal whose primary language is French
//   abbrev    where an abbreviation shows (A7)
//   reviewer  the "Reviewer" level: filter, window, Register page, where a holder lands (OPS2; controls on OJS, OMP)
//   hosted    the windows of a context made on "Create Journal" / "Create Press" / "Create Server"
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {forEachApp, launch, signIn, signOut, shot, record, loc, note, idle, tag, sql, outFile} = kit;

const RUN = process.env.PROBE_RUN || 'r0';
const PART = process.env.PART;
const ONLY = process.env.STEPS ? process.env.STEPS.split(',') : null;
const PARTS = ['window', 'keep', 'save', 'spaces', 'ways', 'lock', 'masthead', 'forms', 'abbrev', 'reviewer', 'hosted'];
if (!PARTS.includes(PART)) throw new Error(`PART= one of ${PARTS.join(', ')}`);
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php/, '');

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

const LONG_REC = 'This role is only allowed to recommend a review decision and will require an authorised editor to record a final decision.';
const SHORT = {showTitle: 'title', permitSelfRegistration: 'selfreg', recommendOnly: 'recommend', permitMetadataEdit: 'metadata', masthead: 'masthead', permitSettings: 'settings'};
const VOC = {
    ojs: {levels: ['Journal Manager', 'Section Editor', 'Assistant', 'Author', 'Reviewer', 'Reader', 'Subscription Manager'], stage: 'Copyediting', first: 'Submission', stageWord: 'copyediting',
        mgr: 'Journal manager', editor: 'Journal editor', pe: 'Production editor', se: 'Section editor', plain: 'Copyeditor', plainKey: 'copyeditor', rev: 'Reviewer', create: 'Create Journal', wf: 'workflow_4'},
    omp: {levels: ['Press Manager', 'Series Editor', 'Assistant', 'Author', 'Reviewer', 'Reader'], stage: 'Copyediting', first: 'Submission', stageWord: 'copyediting',
        mgr: 'Press manager', editor: 'Press editor', pe: 'Production editor', se: 'Series editor', plain: 'Copyeditor', plainKey: 'copyeditor', rev: 'External Reviewer', create: 'Create Press', wf: 'workflow_4'},
    ops: {levels: ['Manager', 'Moderator', 'Assistant', 'Author', 'Reviewer', 'Reader'], stage: 'Production', first: 'Production', stageWord: 'production',
        mgr: 'Preprint Server manager', editor: null, pe: null, se: 'Moderator', plain: 'Editorial Board Member', plainKey: 'editorialBoardMember', rev: null, create: 'Create Server', wf: 'workflow_5'},
};

// The role window as data.
const FORM_READ = (f) => {
    const vis = (e) => !!(e && e.getClientRects().length) && getComputedStyle(e).visibility !== 'hidden';
    const lab = (i) => { const l = (i.id && f.querySelector(`label[for="${i.id}"]`)) || i.closest('label'); return l ? l.innerText.replace(/\s+/g, ' ').trim() : null; };
    const dlg = f.closest('[role=dialog]');
    const sel = f.querySelector('select[name=roleId]');
    const cont = f.querySelector('#userGroupStageContainer');
    return {
        title: dlg ? ((dlg.querySelector('h1') || {}).innerText || '').trim() : null,
        level: sel ? {text: (sel.options[sel.selectedIndex] || {}).text, disabled: sel.disabled, options: [...sel.options].map((o) => o.text)} : null,
        stage: cont ? {visible: vis(cont), height: Math.round(cont.getBoundingClientRect().height), text: cont.innerText.replace(/\s+/g, ' ').trim().slice(0, 200)} : null,
        texts: [...f.querySelectorAll('input[type=text]')].map((i) => ({name: i.name, value: i.value, visible: vis(i), label: lab(i)})),
        boxes: [...f.querySelectorAll('input[type=checkbox]')].map((i) => ({name: i.name, label: lab(i), checked: i.checked, disabled: i.disabled, visible: vis(i)})),
        errors: [...f.querySelectorAll('label.error, span.error, .pkp_form_error, .notifyFormError')].filter(vis).map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 200)),
        order: [...f.querySelectorAll('h3, label, legend, .label, .formRequired, a, button')].filter(vis).map((h) => h.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 40),
    };
};
const ROWS = (g) => [...g.querySelectorAll('tr.gridRow')].map((r) => {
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
    const save = () => record(`k3-${PART}-facts`, F);
    const brief = (r) => (r && r.boxes ? r.boxes.map((b) => `${SHORT[b.name] || b.label}=${b.checked ? 'x' : '-'}${b.disabled ? 'd' : ''}${b.visible ? '' : 'h'}`).join(' | ') : r);
    const both = (r) => (r && r.boxes ? {level: r.level && `${r.level.text}${r.level.disabled ? ' (greyed)' : ''}`, stage: r.stage && r.stage.visible, boxes: brief(r)} : r);

    // ------------------------------------------------------------------------------------------------ one browser
    async function browser(label) {
        const b = await launch(app); const {page} = b;
        page.setDefaultTimeout(15_000); page.setDefaultNavigationTimeout(90_000);
        const st = {dialogs: [], answer: true, posts: [], bad: [], errs: [], reqs: 0, n: 0};
        page.on('dialog', async (d) => { const yes = st.answer; st.dialogs.push(`${d.type()}: ${flat(d.message(), 200)} -> ${yes ? 'OK' : 'Cancel'}`); await (yes ? d.accept() : d.dismiss()).catch(() => {}); });
        page.on('request', (r) => { if (!/\.(js|css|png|svg|woff2?|ico)(\?|$)/.test(r.url())) st.reqs++; if (/user-group/i.test(r.url()) && r.method() === 'POST') st.posts.push([...new URLSearchParams(r.postData() || '')].filter(([k]) => k !== 'csrfToken').map(([k, v]) => `${k}=${v}`).join(' & ')); });
        page.on('response', (r) => { if (r.status() >= 400) st.bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 160)}`); });
        page.on('pageerror', (e) => st.errs.push(flat(e.message, 200)));
        const k = {page, st, close: b.close};
        k.snap = async (name, extra) => {
            const n = `${PART}-${String(++st.n).padStart(2, '0')}-${label ? `${label}-` : ''}${name}`;
            const s = await kit.screen(page).catch((e) => ({url: page.url(), error: flat(e.message, 200)}));
            if (extra !== undefined) s.facts = extra;
            record(n, s); await shot(page, n, {viewport: true}).catch(() => {});
            k.last = s; k.lastName = n;
            if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); }
            return s;
        };
        k.settle = async (ms = 350) => { await idle(page).catch(() => {}); await page.waitForFunction(() => !window.jQuery || window.jQuery(':animated').length === 0, null, {timeout: 5000}).catch(() => {}); await sleep(ms); };
        k.go = async (u) => { await page.goto('about:blank').catch(() => {}); const r = await page.goto(u).catch((e) => ({err: flat(e.message, 150)})); await idle(page).catch(() => {}); return r && r.status ? r.status() : r; };
        k.at = (ctx, p) => app.url(`/index.php/${ctx}${p}`);
        k.as = async (u, ctx) => { await signOut(page).catch(() => {}); await signIn(page, u, {contextPath: ctx}); await idle(page).catch(() => {}); };
        k.grid = () => page.locator('#roleGridContainer');
        k.form = () => page.locator('form#userGroupForm');
        k.openRoles = async (ctx, lang = 'en') => {
            await k.go(k.at(ctx, `/${lang}/management/settings/access`));
            // an administrator with no role on a press or a preprint server: the shorter address alone opens the page
            if (!(await page.locator('#roles-button').count())) { k.shorter = rel(page.url()); await k.go(k.at(ctx, '/management/access')); await k.snap('shorter-address'); }
            await page.locator('#roles-button').click({timeout: 8000}).catch(async () => { await page.getByRole('tab', {name: /^(Roles|Rôles)$/}).first().click(); });
            await k.grid().locator('tr.gridRow').first().waitFor({timeout: T}); await k.settle(400);
            const line = flat(await k.grid().innerText(), 1e6).match(/(\d+) - (\d+) (?:of|de) (\d+)/);
            if (line && Number(line[2]) < Number(line[3])) { const opts = (await k.grid().locator('select.itemsPerPage option').allInnerTexts()).map((x) => x.trim()); const big = opts.find((x) => Number(x) >= Number(line[3])); const got = page.waitForResponse((r) => /fetch-grid/.test(r.url()), {timeout: 10000}).catch(() => null); if (big) await k.grid().locator('select.itemsPerPage').selectOption({label: big}); await got; await k.settle(900); k.paged = {line: line[0], opts, big, rows: (await k.rows()).length}; }
        };
        k.rows = () => k.grid().evaluate(ROWS).catch(() => []);
        k.row = async (name) => (await k.rows()).find((r) => r.name === name) || null;
        k.ready = async (ms = 400) => { await k.form().locator('select[name=roleId]').waitFor({state: 'attached', timeout: T}); await k.settle(ms); };
        k.pressCreate = () => k.grid().getByRole('link', {name: 'Create New Role', exact: true}).click();
        k.openCreate = async (ms) => { await k.pressCreate(); await k.ready(ms); };
        k.openEdit = async (name, action = 'Edit') => {
            const i = (await k.rows()).findIndex((r) => r.name === name);
            if (i < 0) throw new Error(`no row "${name}"`);
            const row = k.grid().locator('tr.gridRow').nth(i);
            if (await row.locator('a.show_extras').count()) { await row.locator('a.show_extras').first().click(); await sleep(350); }
            await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: action, exact: true}).click();
            if (action === 'Edit') await k.ready();
        };
        k.read = () => k.form().evaluate(FORM_READ).catch((e) => ({error: flat(e.message, 200)}));
        k.level = async (label, ms = 2000) => { await k.form().locator('select[name=roleId]').selectOption({label}); await sleep(ms); };
        k.boxOf = (name) => k.form().getByRole('checkbox', {name: name === 'recommend' ? LONG_REC : name, exact: true}).first();
        k.option = (n) => k.form().locator(`input[name="${Object.keys(SHORT).find((x) => SHORT[x] === n)}"]`);
        k.state = async (n) => { const b = k.option(n); if (!(await b.count())) return 'absent'; return `${await b.isChecked() ? 'ticked' : 'unticked'}, ${await b.isDisabled() ? 'greyed' : 'open'}`; };
        k.names = async (name, abbrev, l = 'en') => {
            if (name !== undefined) await k.form().locator(`input[name="name[${l}]"]`).fill(name);
            if (abbrev !== undefined) await k.form().locator(`input[name="abbrev[${l}]"]`).fill(abbrev);
        };
        k.cancel = async () => { const n = st.dialogs.length; await k.form().getByRole('link', {name: 'Cancel', exact: true}).click(); await sleep(900); return {open: await k.form().isVisible().catch(() => false), dialogs: st.dialogs.slice(n)}; };
        /** Presses "OK" alone and says what came: the answer, the post, the notices, the browser's dialogs, the window. */
        k.ok = async (label, {twice = false} = {}) => {
            const m = {d: st.dialogs.length, p: st.posts.length, b: st.bad.length, e: st.errs.length};
            const w = page.waitForResponse((r) => r.url().includes('update-user-group'), {timeout: 6000}).catch(() => null);
            const b = k.form().getByRole('button', {name: 'OK', exact: true});
            if (twice) await b.dblclick(); else await b.click();
            const r = await w; await sleep(1200); await k.settle(300);
            const body = r ? await r.text().catch(() => '') : '';
            const s = await k.snap(`${label}-ok`);
            const open = await k.form().isVisible().catch(() => false);
            return {sent: r ? r.status() : 'nothing sent', refusedForm: body.includes('userGroupForm'), posted: st.posts.slice(m.p), notices: s.notices, dialogs: st.dialogs.slice(m.d), open, window: open ? await k.read() : null, url: rel(page.url()), failed: st.bad.slice(m.b), scriptErrors: st.errs.slice(m.e), snap: k.lastName};
        };
        /** What a signed-in user gets on two Settings pages, by address, and in the side menu. */
        k.settings = async (ctx, snapName) => {
            const o = {};
            for (const p of ['access', 'website']) {
                await k.go(k.at(ctx, `/en/management/settings/${p}`)); const t = await page.locator('body').innerText().catch(() => '');
                o[p] = /does not have access to this operation|Access denied/i.test(t) ? `DENIED ${rel(page.url())}` : `opens "${flat(await page.locator('h1').first().innerText().catch(() => ''), 60)}"`;
                if (p === 'access' && snapName) await k.snap(snapName);
            }
            await k.go(k.at(ctx, '/en/dashboard/editorial')); await sleep(400);
            o.menuSettings = await page.locator('nav').getByText('Settings', {exact: true}).count();
            return o;
        };
        return k;
    }
    const step = async (name, fn, k) => {
        if (ONLY && !ONLY.includes(name)) return;
        const o = F[name] = {};
        const m = k ? {b: k.st.bad.length, e: k.st.errs.length} : null;
        try { const r = await fn(o); if (r !== undefined) F[name] = r; } catch (e) { (F[name] = o).FAILED = flat(e.stack || e.message, 700); if (k) await k.snap(`zz-failed-${name}`).catch(() => {}); }
        if (k) { k.st.answer = true; const c = {server: k.st.bad.slice(m.b).filter((x) => /^5/.test(x)), script: k.st.errs.slice(m.e)}; if (c.server.length || c.script.length) F[`${name}.crash`] = c; }
        console.log(`[k3 ${app.name} ${RUN} ${PART}] ${name}: ${JSON.stringify(F[name]).slice(0, 1200)}`); save();
    };
    /** A scratch context: {p: its path, u(s): a username, id}. `people` is {suffix: role key or list}. */
    const world = async (suffix, people, extra = {}) => {
        const p = tag(`u54vk3${suffix}`);
        const NAMES = {m: ['Mia', 'Manager'], n: ['Nan', 'Second'], b: ['Bo', 'Both'], e: ['Eda', 'Editor'], e2: ['Eli', 'Editor'], pe: ['Pia', 'Production'], cm: ['Cato', 'Custom'], h: ['Hana', 'Holder'], se: ['Sena', 'Section'], au: ['Ada', 'Author']};
        const users = Object.entries(people).map(([s, r]) => (s === 'admin' ? {username: 'admin', roles: [].concat(r)} : {username: `${p}${s}`, roles: [].concat(r), givenName: (NAMES[s] || [s.toUpperCase(), ''])[0], familyName: (NAMES[s] || ['', 'Person'])[1]}));
        const {context, ...rest} = extra;
        const c = await app.api.createContext({tag: p, context: {name: `U54 K3 ${p}`, acronym: 'KVT', country: 'CA', ...(context || {})}, users, ...rest});
        note(`[${app.name}] ${RUN} ${PART}: scratch ${p}`);
        return {p, id: c.contextId, u: (s) => (s === 'admin' ? 'admin' : `${p}${s}`)};
    };
    /** What is stored for a role, read from the database. */
    const stored = (W, name) => sql(app, `select 'level ' || g.role_id || ' title=' || coalesce((select setting_value from user_group_settings t where t.user_group_id = g.user_group_id and t.setting_name = 'showTitle' limit 1), '?') || ' selfreg=' || g.permit_self_registration || ' metadata=' || g.permit_metadata_edit || ' settings=' || g.permit_settings || ' masthead=' || g.masthead || ' stages=' || coalesce((select string_agg(s.stage_id::text, ',' order by s.stage_id) from user_group_stage s where s.user_group_id = g.user_group_id), 'none') from user_groups g join user_group_settings n on n.user_group_id = g.user_group_id and n.setting_name = 'name' where g.context_id = ${W.id} and n.setting_value = '${name.replace(/'/g, "''")}' group by g.user_group_id`);
    const mgrRole = [{key: 'cmgr', level: 'manager', name: 'K3 Manager', abbrev: 'KMG'}];
    const dropAdmin = (W) => sql(app, `delete from user_user_groups where user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = ${W.id})`);

    const K = await browser('');
    const {page} = K;
    try {
        // ================================================================================================ window
        if (PART === 'window') {
            const W = await world('w', {m: 'manager', cm: 'cmgr', se: 'sectionEditor', x: V.plainKey, au: 'author', rd: 'reader', ...(isOPS ? {} : {e: 'editor', pe: 'productionEditor', rv: 'externalReviewer'})}, {customRoles: mgrRole});
            const N = await world('wn', {m: 'manager'}); dropAdmin(N);
            await K.as(W.u('m'), W.p);
            await step('open', async (o) => {
                await K.openRoles(W.p); await K.pressCreate(); await K.form().locator('select[name=roleId]').waitFor({state: 'attached', timeout: T});
                o.timed = {}; const t0 = Date.now();
                for (const ms of [50, 200, 400, 700, 1000, 2000, 3000]) { await sleep(Math.max(0, ms - (Date.now() - t0))); const r = await K.read(); o.timed[ms] = {stage: r.stage && r.stage.visible, height: r.stage && r.stage.height}; }
                const r = await K.read(); o.form = r; o.brief = both(r); await K.snap('create-open', r);
                await loc(page, 'Role window: "Permission level"', K.form().locator('select[name=roleId]')); await loc(page, 'Role window: "Stage Assignment" section', K.form().locator('#userGroupStageContainer')); await loc(page, 'Role window: the arrow at the top', page.getByRole('dialog').filter({has: K.form()}).getByRole('button', {name: 'Close', exact: true}));
            }, K);
            await step('sequence', async (o) => {
                const n0 = K.st.reqs; for (const l of [...V.levels.slice(1), V.levels[0]]) { await K.level(l); o[l] = both(await K.read()); await K.snap(`seq-${l.replace(/ /g, '')}`, o[l]); }
                o.requestsMeanwhile = K.st.reqs - n0; o.cancel = await K.cancel();
            }, K);
            await step('fresh', async (o) => { for (const l of V.levels.slice(1)) { await K.openCreate(); await K.level(l); o[l] = both(await K.read()); await K.snap(`fresh-${l.replace(/ /g, '')}`, o[l]); await K.cancel(); } }, K);
            await step('readerAfterReviewer', async (o) => {
                await K.openCreate(); await K.level('Reviewer'); o.reviewer = both(await K.read()); await K.form().locator('select[name=roleId]').selectOption({label: 'Reader'}); o.timed = {}; const t0 = Date.now();
                for (const ms of [50, 300, 700, 2000]) { await sleep(Math.max(0, ms - (Date.now() - t0))); const r = await K.read(); o.timed[ms] = {stage: r.stage.visible, height: r.stage.height}; }
                o.reader = both(await K.read()); await K.snap('reader-after-reviewer', o); await K.cancel();
            }, K);
            await step('greying', async (o) => {
                await K.openCreate(); for (const b of ['recommend', 'masthead', 'settings']) await K.option(b).check(); o.ticked = both(await K.read());
                for (const l of [V.levels[1], 'Assistant', V.levels[0]]) { await K.level(l); o[`then ${l}`] = both(await K.read()); }
                await K.snap('greying-manager', o); await K.cancel();
                await K.openCreate(); await K.level('Author'); for (const b of ['title', 'selfreg']) await K.option(b).check(); await K.option('metadata').uncheck(); await K.boxOf(V.first).check(); o.authorTicked = both(await K.read());
                for (const l of ['Assistant', 'Reviewer', 'Reader', V.levels[1], V.levels[0], 'Author']) { await K.level(l); o[`author then ${l}`] = both(await K.read()); }
                await K.snap('greying-author', o); await K.cancel();
            }, K);
            await step('edits', async (o) => {
                await K.openRoles(W.p); const rows = await K.rows(); o.rows = rows;
                for (const r of rows) { await K.openEdit(r.name); await sleep(1600); const f = await K.read(); o[r.name] = {title: f.title, texts: f.texts.map((t) => t.value), ...both(f)}; if ([V.mgr, V.editor, V.pe, V.se, V.plain, 'Reader', 'Author', 'K3 Manager'].includes(r.name)) await K.snap(`edit-${r.name.replace(/ /g, '')}`, f); await K.cancel(); }
            }, K);
            await step('levelKept', async (o) => { await K.openEdit(V.plain); const s = K.form().locator('select[name=roleId]'); o.greyed = await s.isDisabled(); await s.focus({timeout: 2000}).catch(() => {}); o.focused = await s.evaluate((e) => e === document.activeElement); await page.keyboard.press('ArrowDown'); o.after = (await K.read()).level.text; await K.cancel(); }, K);
            await step('accounts', async (o) => {
                await K.openEdit('K3 Manager'); await K.option('settings').check(); o.tick = (await K.ok('settings-given')).notices;
                for (const [u, X] of [['cm', W], ...(isOPS ? [] : [['e', W], ['pe', W]]), ['admin', W], ['admin', N]]) {
                    const key = X === N ? 'admin with no role' : u; await K.as(X.u(u), X.p); await K.openRoles(X.p); await K.openCreate(1200); const c = await K.read(); await K.snap(`create-as-${key.replace(/ /g, '-')}`, c); await K.cancel();
                    await K.openEdit(V.plain); const e = await K.read(); await K.cancel(); o[key] = {create: both(c), options: c.level.options, edit: both(e), editTitle: e.title};
                }
            }, K);
            await step('others', async (o) => { for (const u of ['se', 'x', 'au', 'rd', ...(isOPS ? [] : ['rv'])]) { await K.as(W.u(u), W.p); await K.go(K.at(W.p, '/en/management/settings/access')); await K.snap(`page-as-${u}`); o[u] = {url: rel(page.url()), grid: await K.grid().count(), text: flat(await page.locator('body').innerText(), 300)}; } }, K);
        }

        // ================================================================================================ keep
        if (PART === 'keep') {
            const W = await world('k', {m: 'manager', b: ['manager', 'cmgr'], se: 'sectionEditor', au: 'author'}, {customRoles: mgrRole});
            await K.as(W.u('m'), W.p); await K.openRoles(W.p);
            const okNothing = async (o, name, tagName) => { await K.openEdit(name); o.before = both(await K.read()); o.storedBefore = stored(W, name); await K.snap(`${tagName}-before`, o.before); const r = await K.ok(tagName); o.ok = {posted: r.posted, notices: r.notices, dialogs: r.dialogs, open: r.open}; o.rowRightAfter = await K.row(name); await K.openEdit(name); o.samepage = both(await K.read()); await K.cancel(); await K.openRoles(W.p); o.rowReloaded = await K.row(name); await K.openEdit(name); o.reloaded = both(await K.read()); await K.snap(`${tagName}-reopened`, o.reloaded); await K.cancel(); o.storedAfter = stored(W, name); };
            const screens = async () => { const o = {}; await K.go(K.at(W.p, '/en/about/editorialMasthead')); o.masthead = flat(await page.locator('.pkp_structure_main').innerText(), 1500); await K.go(K.at(W.p, '/en/management/settings/access')); await sleep(800); o.users = flat(await page.locator('main').innerText(), 3000); return o; };
            let first; await step('screensBefore', async () => { first = await screens(); return first; }, K);
            await K.openRoles(W.p);
            await step('reader', (o) => okNothing(o, 'Reader', 'reader'), K);
            if (!isOPS) await step('productionEditor', (o) => okNothing(o, V.pe, 'pe'), K);
            await step('author', (o) => okNothing(o, 'Author', 'author'), K);
            await step('sectionEditor', (o) => okNothing(o, V.se, 'se'), K);
            await step('givenSettings', async (o) => { await K.openEdit('K3 Manager'); await K.option('settings').check(); o.ok = (await K.ok('given')).notices; o.stored = stored(W, 'K3 Manager'); }, K);
            await step('managerRole', async (o) => { await K.as(W.u('b'), W.p); await K.openRoles(W.p); await okNothing(o, V.mgr, 'mgr'); }, K);
            await step('managerKeepsPages', async (o) => { await K.as(W.u('m'), W.p); o.m = await K.settings(W.p, 'm-after-b'); }, K);
            await step('screensAfter', async (o) => { const s = await screens(); o.same = {masthead: s.masthead === first.masthead, users: s.users === first.users}; if (!o.same.masthead || !o.same.users) o.now = s; }, K);
            await K.openRoles(W.p);
            const made = async (o, name, abbr, act) => { await K.openCreate(); await act(); await K.names(name, abbr); o.before = both(await K.read()); const r = await K.ok(name.replace(/ /g, '')); o.ok = {posted: r.posted, notices: r.notices, open: r.open}; await K.openRoles(W.p); o.row = await K.row(name); await K.openEdit(name); o.reopened = both(await K.read()); await K.snap(`${name.replace(/ /g, '')}-reopened`, o.reopened); await K.cancel(); o.stored = stored(W, name); };
            await step('titleThenReader', (o) => made(o, 'K3 TitleReader', 'KA', async () => { await K.level('Author'); await K.option('title').check(); await K.option('selfreg').check(); await K.level('Reader'); }), K);
            await step('selfregThenAssistant', (o) => made(o, 'K3 SelfAssist', 'KB', async () => { await K.level('Author'); await K.option('selfreg').check(); await K.option('title').check(); await K.level('Assistant'); }), K);
            await step('stageThenReviewer', (o) => made(o, 'K3 StageRev', 'KC', async () => { await K.level('Author'); await K.boxOf(V.first).check(); await K.level('Reviewer'); }), K);
            await step('managerBoxesThenAssistant', (o) => made(o, 'K3 MgrAssist', 'KD', async () => { for (const b of ['recommend', 'masthead', 'settings']) await K.option(b).check(); await K.level('Assistant'); }), K);
            await step('metadataUnticked', (o) => made(o, 'K3 NoMeta', 'KE', async () => { await K.level('Author'); await K.option('metadata').uncheck(); await K.level('Assistant'); }), K);
            await step('metadataBackTicked', (o) => made(o, 'K3 MetaBack', 'KF', async () => { await K.level('Author'); await K.option('metadata').uncheck(); await K.level(V.levels[0]); await K.level('Assistant'); }), K);
        }

        // ================================================================================================ save
        if (PART === 'save') {
            const W = await world('s', {m: 'manager'}); await K.as(W.u('m'), W.p); await K.openRoles(W.p);
            const okd = (r) => ({sent: r.sent, posted: r.posted, notices: r.notices, dialogs: r.dialogs, open: r.open, errors: r.window && r.window.errors, snap: r.snap, failed: r.failed, scriptErrors: r.scriptErrors});
            await step('empty', async (o) => {
                await K.openCreate(); await K.level('Assistant'); await K.boxOf(V.stage).check(); await K.names('', 'TR'); o.nameEmpty = okd(await K.ok('empty-name')); await K.names('K3 Nameless', ''); o.abbrevEmpty = okd(await K.ok('empty-abbrev')); await K.names('', ''); o.bothEmpty = okd(await K.ok('empty-both'));
                await K.names('K3 Then Good', 'KTG'); o.corrected = okd(await K.ok('empty-corrected')); o.rowRightAfter = await K.row('K3 Then Good'); await K.openRoles(W.p); o.row = await K.row('K3 Then Good');
            }, K);
            await step('noStage', async (o) => { await K.openCreate(); await K.level('Assistant'); await K.names('K3 Nostage', 'KNS'); o.ok = okd(await K.ok('nostage')); o.notice = await page.locator('.app__notifications .pkpNotification').first().evaluate((e) => { const b = e.getBoundingClientRect(); return {x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), page: innerWidth}; }).catch(() => null); o.rowRightAfter = await K.row('K3 Nostage'); await K.openRoles(W.p); o.row = await K.row('K3 Nostage'); }, K);
            await step('rename', async (o) => { await K.openEdit('K3 Nostage'); await K.names('K3 Renamed'); o.ok = okd(await K.ok('rename')); o.right = {old: await K.row('K3 Nostage'), now: await K.row('K3 Renamed')}; await K.openRoles(W.p); o.reloaded = {old: await K.row('K3 Nostage'), now: await K.row('K3 Renamed')}; }, K);
            await step('renameInstalled', async (o) => { await K.openEdit(V.plain); await K.names('K3 Desk'); o.ok = okd(await K.ok('rename-installed')); o.right = await K.row('K3 Desk'); await K.openRoles(W.p); o.reloaded = await K.row('K3 Desk'); }, K);
            await step('managerLevel', async (o) => { await K.openCreate(); await K.names('K3 NewMgr', 'KNM'); o.ok = okd(await K.ok('newmgr')); o.right = await K.row('K3 NewMgr'); await K.openEdit('K3 NewMgr'); o.edit = both(await K.read()); await K.cancel(); }, K);
            // the sweep: a name in use, signs in a name, "OK" pressed twice, Enter in a box
            await step('sameName', async (o) => { await K.openCreate(); await K.level('Assistant'); await K.names('K3 Renamed', 'KNS'); o.ok = okd(await K.ok('samename')); await K.openRoles(W.p); o.rows = (await K.rows()).filter((r) => r.name === 'K3 Renamed').length; }, K);
            await step('signs', async (o) => { await K.openCreate(); await K.level('Reader'); await K.names('Arts & "Letters" <5', 'A&L'); o.ok = okd(await K.ok('signs')); o.right = (await K.rows()).filter((r) => /Arts/.test(r.name)); await K.openRoles(W.p); o.reloaded = (await K.rows()).filter((r) => /Arts/.test(r.name)); if (o.reloaded[0]) { await K.openEdit(o.reloaded[0].name); o.edit = (await K.read()).texts; await K.cancel(); } }, K);
            await step('okTwice', async (o) => { await K.openCreate(); await K.level('Reader'); await K.names('K3 Double', 'KDB'); o.ok = okd(await K.ok('double', {twice: true})); await K.openRoles(W.p); o.rows = (await K.rows()).filter((r) => r.name === 'K3 Double').length; }, K);
            await step('enter', async (o) => { await K.openCreate(); await K.level('Reader'); await K.names('K3 Enter', 'KEN'); const n = K.st.posts.length; await K.form().locator('input[name="abbrev[en]"]').press('Enter'); await sleep(2500); await K.settle(); o.posts = K.st.posts.slice(n); o.open = await K.form().isVisible().catch(() => false); await K.snap('enter'); if (o.open) await K.cancel(); await K.openRoles(W.p); o.row = await K.row('K3 Enter'); }, K);
        }

        // ================================================================================================ spaces (A10)
        if (PART === 'spaces') {
            const W = await world('p', {m: 'manager'}); await K.as(W.u('m'), W.p); await K.openRoles(W.p);
            const refused = (r) => ({sent: r.sent, posted: r.posted, notices: r.notices, open: r.open, title: r.window && r.window.title, level: r.window && r.window.level, stage: r.window && r.window.stage, boxes: r.window && brief(r.window), texts: r.window && r.window.texts.map((t) => `${t.name}=[${t.value}]`), errors: r.window && r.window.errors, order: r.window && r.window.order, scriptErrors: r.scriptErrors, snap: r.snap});
            const second = async (o, label) => {
                const n = K.st.posts.length; await K.form().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2500); await page.waitForLoadState('load').catch(() => {});
                o.second = {url: rel(page.url()), body: flat(await page.locator('body').innerText().catch(() => ''), 500), posted: K.st.posts.slice(n), dialogs: K.st.dialogs.slice(-2)}; await K.snap(`${label}-second-ok`, o.second);
                await page.goBack().catch(() => {}); await idle(page).catch(() => {}); await sleep(800); o.back = {url: rel(page.url()), window: await K.form().count(), tab: await page.locator('[role=tab][aria-selected=true]').allInnerTexts()}; await K.snap(`${label}-back`);
                await page.reload().catch(() => {}); await idle(page).catch(() => {}); o.backReloaded = {tab: await page.locator('[role=tab][aria-selected=true]').allInnerTexts()}; await K.openRoles(W.p);
            };
            const create = async (o, name, abbr, {lvl, blank, good}) => { await K.openCreate(); if (lvl !== V.levels[0]) { await K.level(lvl); await K.boxOf(V.stage).check(); } await K.names(...blank); o.before = both(await K.read()); o.first = refused(await K.ok(`${name}-spaces`)); await K.names(...good); await second(o, name); o.row = await K.row(good[0]); o.stored = stored(W, good[0]); };
            await step('createName', (o) => create(o, 'create-name', 'KS1', {lvl: 'Assistant', blank: ['   ', 'KS1'], good: ['K3 Spaced one', 'KS1']}), K);
            await step('createAbbrev', (o) => create(o, 'create-abbrev', 'KS2', {lvl: 'Author', blank: ['K3 Spaced two', '   '], good: ['K3 Spaced two', 'KS2']}), K);
            await step('createBothManager', (o) => create(o, 'create-both', 'KS3', {lvl: V.levels[0], blank: ['  ', '  '], good: ['K3 Spaced three', 'KS3']}), K);
            const edit = async (o, name, blank, good, label) => { const names = (await K.rows()).map((r) => r.name).sort(); o.storedBefore = stored(W, name); o.rowBefore = await K.row(name); await K.openEdit(name); o.before = both(await K.read()); await K.names(...blank); o.first = refused(await K.ok(`${label}-spaces`)); await K.names(...good); await second(o, label); o.row = await K.row(name); o.storedAfter = stored(W, name); o.sameRoles = JSON.stringify((await K.rows()).map((r) => r.name).sort()) === JSON.stringify(names); };
            await step('editAbbrev', (o) => edit(o, V.plain, [undefined, '   '], [undefined, 'KGD'], 'edit-abbrev'), K);
            await step('editName', (o) => edit(o, 'Author', ['   ', undefined], ['Author again', undefined], 'edit-name'), K);
            // the broken window's ways out, and what it asks
            for (const way of ['cancel', 'arrow', 'escape', 'level']) await step(`broken-${way}`, async (o) => {
                await K.openRoles(W.p); await K.openCreate(); await K.level('Assistant'); await K.names('   ', 'KQQ'); await K.ok(`broken-${way}`); await K.names('K3 Broken'); await K.form().locator('input[name="abbrev[en]"]').click(); K.st.answer = false; const n = K.st.dialogs.length;
                if (way === 'cancel') await K.form().getByText('Cancel', {exact: true}).first().click();
                if (way === 'arrow') await page.getByRole('dialog').filter({has: K.form()}).getByRole('button', {name: 'Close', exact: true}).click();
                if (way === 'escape') await page.keyboard.press('Escape');
                if (way === 'level') { await K.level('Reader'); o.boxes = both(await K.read()); }
                await sleep(1200); o.dialogs = K.st.dialogs.slice(n); o.open = await K.form().isVisible().catch(() => false); o.url = rel(page.url()); await K.snap(`broken-${way}-after`, o); K.st.answer = true;
            }, K);
        }

        // ================================================================================================ ways (Rule 17)
        if (PART === 'ways') {
            const W = await world('y', {m: 'manager'}); await K.as(W.u('m'), W.p);
            const nameBox = () => K.form().locator('input[name="name[en]"]'); const abbrBox = () => K.form().locator('input[name="abbrev[en]"]');
            const CHANGE = {
                nothing: async () => {},
                caretIn: async () => { await nameBox().click(); await page.keyboard.type(' typed'); },
                caretOut: async () => { await nameBox().click(); await page.keyboard.type(' typed'); await abbrBox().click(); },
                stageBox: async () => { await K.boxOf(V.stage).click(); },
                optionBox: async () => { await K.option('masthead').click(); },
                level: async () => { await K.level('Author', 900); },
                refused: async () => { await nameBox().click(); await page.keyboard.type(' typed'); await abbrBox().fill(''); await K.form().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(700); },
            };
            const EXIT = {
                arrow: async () => { await page.getByRole('dialog').filter({has: K.form()}).getByRole('button', {name: 'Close', exact: true}).click({timeout: 5000}); },
                escape: async () => { await page.keyboard.press('Escape'); },
                shade: async () => { await page.mouse.click(12, 600); },
                reload: async () => { await page.evaluate(() => { window.__k3here = true; setTimeout(() => location.reload(), 0); }); },
                address: async () => { await page.evaluate((u) => { window.__k3here = true; setTimeout(() => { location.href = u; }, 0); }, K.at(W.p, '/en/management/settings/context')); },
                back: async () => { await page.evaluate(() => { window.__k3here = true; setTimeout(() => history.back(), 0); }); },
                cancel: async () => { await K.form().getByRole('link', {name: 'Cancel', exact: true}).click(); },
            };
            const LEAVES = ['reload', 'address', 'back'];
            const read = async (exit, n) => { await sleep(LEAVES.includes(exit) ? 1800 : 1100); await page.waitForLoadState('load').catch(() => {}); return {asked: K.st.dialogs.slice(n), open: await K.form().isVisible().catch(() => false), left: LEAVES.includes(exit) ? !(await page.evaluate(() => window.__k3here === true).catch(() => false)) : undefined, name: await nameBox().inputValue({timeout: 500}).catch(() => null)}; };
            const drive = async (o, opener, change, exit) => {
                if (exit === 'back') { await K.go(K.at(W.p, '/en/management/settings/context')); await page.goto(K.at(W.p, '/en/management/settings/access')); await idle(page); await page.locator('#roles-button').click(); await K.grid().locator('tr.gridRow').first().waitFor({timeout: T}); await K.settle(400); }
                else await K.openRoles(W.p); // a page of its own each time: a window closed with a change left can still ask on the next leave ("leftover")
                if (opener === 'edit') await K.openEdit(V.plain); else await K.openCreate();
                await CHANGE[change](); K.st.answer = false; let n = K.st.dialogs.length; await EXIT[exit](); const r = o[`${opener} ${change} ${exit}`] = {first: await read(exit, n)}; await K.snap(`${opener}-${change}-${exit}`, r);
                if (exit === 'back' && !r.first.asked.length && r.first.open) { n = K.st.dialogs.length; await EXIT.back(); r.secondBack = {...await read(exit, n), url: rel(page.url())}; await K.snap(`${opener}-${change}-back-2`, r.secondBack); if (r.secondBack.asked.length && r.secondBack.open) { K.st.answer = true; n = K.st.dialogs.length; await EXIT.back(); r.secondBackOK = {...await read(exit, n), url: rel(page.url())}; } }
                if (r.first.asked.length && r.first.open) { K.st.answer = true; n = K.st.dialogs.length; await EXIT[exit](); r.answeredOK = await read(exit, n); }
                K.st.answer = true; if (await K.form().isVisible().catch(() => false)) await K.cancel();
            };
            for (const change of ['nothing', 'caretIn', 'caretOut', 'stageBox', 'optionBox', 'refused']) await step(`edit-${change}`, async (o) => { for (const exit of Object.keys(EXIT)) await drive(o, 'edit', change, exit); }, K);
            for (const change of ['nothing', 'caretIn', 'caretOut', 'level']) await step(`create-${change}`, async (o) => { for (const exit of ['arrow', 'escape', 'shade', 'reload', 'cancel']) await drive(o, 'create', change, exit); }, K);
            // does a window that has closed still make the page ask on the way out?
            await step('leftover', async (o) => {
                for (const [change, exit, settleFirst] of [['nothing', 'escape'], ['caretIn', 'escape'], ['caretIn', 'shade'], ['caretIn', 'cancel'], ['caretOut', 'cancel'], ['caretOut', 'arrow'], ['caretOut', 'escape'], ['stageBox', 'cancel'], ['caretIn', 'escape', 5000]]) {
                    await K.openRoles(W.p); await K.openEdit(V.plain); await CHANGE[change](); K.st.answer = true; let n = K.st.dialogs.length; await EXIT[exit](); await sleep(settleFirst || 2000); const r = o[`${change} ${exit}${settleFirst ? ' waited' : ''}`] = {closing: K.st.dialogs.slice(n), open: await K.form().isVisible().catch(() => false)};
                    n = K.st.dialogs.length; await EXIT.address(); await sleep(1800); r.leavingAfter = K.st.dialogs.slice(n); r.left = rel(page.url()); await K.snap(`leftover-${change}-${exit}`, r);
                }
            }, K);
            await step('nothingSaved', async (o) => { await K.openRoles(W.p); o.rows = (await K.rows()).map((r) => r.name); await K.openEdit(V.plain); o.edit = {texts: (await K.read()).texts.map((t) => t.value), ...both(await K.read())}; await K.cancel(); o.posts = K.st.posts.length; }, K);
        }

        // ================================================================================================ lock (Rule 18, A11)
        if (PART === 'lock') {
            const W = await world('l', {m: 'manager', n: 'manager', cm: 'cmgr', c2: 'cmgr', b: ['manager', 'cmgr'], ...(isOPS ? {} : {e: 'editor', e2: 'editor', be: ['manager', 'editor'], pe: 'productionEditor', pe2: 'productionEditor'})}, {customRoles: mgrRole});
            const box = async (u, role, X = W) => { await K.as(X.u(u), X.p); await K.openRoles(X.p); await K.openEdit(role); const s = await K.state('settings'); await K.snap(`box-${u}-${role.replace(/ /g, '')}`, s); return s; };
            const tick = async (u, role, X = W) => { const s = await box(u, role, X); const o = {box: s}; if (/greyed/.test(s)) { await K.cancel(); return o; } await K.option('settings').check(); const r = await K.ok(`tick-${u}`); o.ok = {posted: r.posted, notices: r.notices, dialogs: r.dialogs}; o.stored = stored(X, role); return o; };
            const press = async (o, u, role, X = W) => { o.box = await box(u, role, X); o.storedBefore = stored(X, role); const r = await K.ok(`own-${u}`); o.ok = {posted: r.posted, notices: r.notices, dialogs: r.dialogs, open: r.open, failed: r.failed, url: r.url, snap: r.snap}; o.listStillShown = (await K.rows()).length; o.storedAfter = stored(X, role); o.next = await K.settings(X.p, `next-${u}`); };
            const gets = async (u, X = W) => { await K.as(X.u(u), X.p); return K.settings(X.p, `gets-${u}`); };
            await step('customUnticked', async (o) => { o.member = await gets('cm'); o.given = await tick('m', 'K3 Manager'); o.memberNow = await gets('cm'); }, K);
            await step('boxes', async (o) => {
                const who = {m: [V.mgr, 'K3 Manager', V.editor, V.pe], b: [V.mgr, 'K3 Manager'], cm: ['K3 Manager', V.mgr], admin: [V.mgr, 'K3 Manager', V.editor], ...(isOPS ? {} : {e: [V.editor, V.mgr, V.pe], be: [V.mgr, V.editor], pe: [V.pe, V.mgr, V.editor]})};
                for (const [u, roles] of Object.entries(who)) { await K.as(W.u(u), W.p); await K.openRoles(W.p); for (const r of roles.filter(Boolean)) { await K.openEdit(r); o[`${u}: ${r}`] = await K.state('settings'); await K.snap(`boxes-${u}-${r.replace(/ /g, '')}`, o[`${u}: ${r}`]); await K.cancel(); } }
            }, K);
            await step('customOwn', async (o) => { await press(o, 'cm', 'K3 Manager'); o.otherHolder = await gets('c2'); o.holderOfTwo = await gets('b'); o.mended = await tick('m', 'K3 Manager'); o.after = await gets('cm'); }, K);
            if (!isOPS) {
                await step('editorOwn', async (o) => { await press(o, 'e', V.editor); o.otherEditor = await gets('e2'); o.managerAndEditor = await gets('be'); o.mended = await tick('m', V.editor); o.after = await gets('e'); }, K);
                await step('productionOwn', async (o) => { await press(o, 'pe', V.pe); o.other = await gets('pe2'); o.mended = await tick('m', V.pe); o.after = await gets('pe'); }, K);
            }
            await step('managerOwn', async (o) => {
                const S = await browser('n'); try {
                    await S.as(W.u('n'), W.p); await S.openRoles(W.p); await S.snap('open-before'); const since = new Date();
                    await press(o, 'm', V.mgr); await sleep(1500);
                    o.otherManager = {pageOpenMeanwhile: {notices: (await S.snap('open-after')).notices, dialogs: S.st.dialogs}, next: await S.settings(W.p, 'next')}; o.mails = await app.mail.count({to: `${W.u('n')}@mail.test`, since}).catch((e) => flat(e.message));
                } finally { await S.close(); }
                o.holderOfTwo = await gets('b'); o.admin = await gets('admin'); o.custom = await gets('cm'); if (!isOPS) { o.editor = await gets('e'); o.managerAndEditor = await gets('be'); }
            }, K);
            if (!isOPS) await step('editorMends', async (o) => { o.mended = await tick('e', V.mgr); o.m = await gets('m'); o.n = await gets('n'); }, K);
            else await step('customMends', async (o) => { o.mended = await tick('cm', V.mgr); o.m = await gets('m'); o.n = await gets('n'); }, K);
            await step('adminMends', async (o) => { await press(o, 'm', V.mgr); await K.as('admin', W.p); await K.go(K.at(W.p, '/en/dashboard/editorial')); const l = page.locator('nav a').filter({hasText: 'Users & Roles'}); o.menuEntry = await l.count(); if (o.menuEntry) { if (!(await l.first().isVisible())) await page.locator('nav').getByText('Settings', {exact: true}).first().click(); await sleep(500); await l.first().click(); await page.waitForLoadState('load'); await idle(page); o.menuOpens = {url: rel(page.url()), h1: flat(await page.locator('h1').first().innerText().catch(() => ''))}; await K.snap('admin-by-menu'); } o.mended = await tick('admin', V.mgr); o.m = await gets('m'); o.adminAgain = await box('admin', V.mgr); await K.cancel(); }, K);
            // the administrator, enrolled as a manager when the context was made: "OK" in the manager role's window
            await step('adminOwn', async (o) => { await press(o, 'admin', V.mgr); o.m = await gets('m'); o.mended = await tick('admin', V.mgr); o.mAfter = await gets('m'); }, K);
            const N = await world('ln', {m: 'manager', n: 'manager'}); dropAdmin(N);
            await step('adminNoRoleMends', async (o) => { await press(o, 'm', V.mgr, N); o.n = await gets('n', N); o.mended = await tick('admin', V.mgr, N); o.m = await gets('m', N); o.adminAgain = await box('admin', V.mgr, N); await K.cancel(); o.shorter = K.shorter; }, K);
        }

        // ================================================================================================ masthead (Settings bullet 3)
        if (PART === 'masthead') {
            const W = await world('h', {m: 'manager'}); await K.as(W.u('m'), W.p);
            const setting = async (on) => {
                await K.go(K.at(W.p, '/en/management/settings/website')); await page.locator('#appearance-button').click().catch(() => {}); await sleep(400); await page.locator('#appearance-masthead-button').click(); await sleep(500);
                const f = page.locator('[id="appearance-masthead"] form').first(); const b = f.getByRole('checkbox', {name: 'Present a masthead based on user enrollments'}); await b.waitFor({timeout: T}); const o = {before: await b.isChecked()}; await K.snap(`setting-${on === null ? 'read' : on}`); if (on === null) return o;
                await (on ? b.check() : b.uncheck()); const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); o.saved = (await w).status(); await sleep(800); return o;
            };
            const boxOf = async (name) => { await K.openEdit(name); const s = await K.state('masthead'); await K.snap(`box-${name.replace(/ /g, '')}`, s); await K.cancel(); return s; };
            const createBox = async () => { const o = {}; await K.openCreate(); for (const l of V.levels) { await K.level(l, 900); o[l] = await K.state('masthead'); } await K.snap('create', o); await K.cancel(); return o; };
            await step('on', async (o) => { o.setting = await setting(null); await K.openRoles(W.p); o.se = await boxOf(V.se); o.plain = await boxOf(V.plain); o.author = await boxOf('Author'); o.create = await createBox(); await K.openCreate(); await K.level('Assistant'); await K.names('K3 Shown', 'KSH'); await K.option('masthead').check(); o.made = (await K.ok('made-on')).notices; o.stored = stored(W, 'K3 Shown'); }, K);
            await step('off', async (o) => {
                o.setting = await setting(false); await K.openRoles(W.p); o.storedBefore = Object.fromEntries([V.se, 'K3 Shown', 'Author'].map((n) => [n, stored(W, n)]));
                for (const n of [V.se, 'K3 Shown', 'Author']) { o[n] = await boxOf(n); await K.openEdit(n); const r = await K.ok(`off-${n.replace(/ /g, '')}`); o[`${n} OK`] = {notices: r.notices, posted: r.posted}; }
                o.create = await createBox(); await K.openCreate(); await K.level('Assistant'); await K.names('K3 Made off', 'KMO'); o.made = (await K.ok('made-off')).notices; o.storedAfter = Object.fromEntries([V.se, 'K3 Shown', 'Author', 'K3 Made off'].map((n) => [n, stored(W, n)]));
            }, K);
            await step('onAgain', async (o) => { o.setting = await setting(true); await K.openRoles(W.p); for (const n of [V.se, 'K3 Shown', 'Author', 'K3 Made off']) o[n] = await boxOf(n); }, K);
        }

        // ================================================================================================ forms (Settings bullet 2)
        if (PART === 'forms') {
            const W = await world('f', {m: 'manager'}, {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en']}}); await K.as(W.u('m'), W.p);
            const texts = (r) => r.texts.map((t) => `${t.name}${t.visible ? '' : ' (hidden)'}=[${t.value}]`);
            const okd = (r) => ({sent: r.sent, posted: r.posted, notices: r.notices, open: r.open, errors: r.window && r.window.errors, texts: r.window && texts(r.window), snap: r.snap, scriptErrors: r.scriptErrors});
            const fr = async (which, v) => { await K.form().locator(`input[name="${which}[en]"]`).focus(); await sleep(400); const b = K.form().locator(`input[name="${which}[fr_CA]"]`); const o = await b.isVisible(); await b.fill(v); return o; };
            await step('one', async (o) => { await K.openRoles(W.p); await K.openCreate(); await K.form().locator('input[name="name[en]"]').focus(); await sleep(500); o.texts = texts(await K.read()); await K.snap('one-language', o); await K.cancel(); }, K);
            await step('tickFrench', async (o) => {
                await K.go(K.at(W.p, '/en/management/settings/website')); await page.locator('#setup-button').click().catch(() => {}); await sleep(400); await page.locator('#languages-button').locator('visible=true').first().click(); await page.locator('#languageGridContainer tr.gridRow').first().waitFor({timeout: T}); await K.settle(400);
                o.head = (await page.locator('#languageGridContainer thead th').allInnerTexts()).map((x) => flat(x)); const b = page.locator('#languageGridContainer input[id^="select-cell-fr_CA-formLocale"]').first(); o.before = await b.isChecked(); await K.snap('languages-before'); await b.click(); await sleep(1500); await K.settle(); o.after = await b.isChecked(); await K.snap('languages-after');
            }, K);
            await step('two', async (o) => {
                await K.openRoles(W.p); await K.openCreate(); await K.level('Assistant'); o.opened = texts(await K.read()); await K.snap('two-opened'); for (const w of ['name', 'abbrev']) { await K.form().locator(`input[name="${w}[en]"]`).focus(); await sleep(500); o[`${w} focused`] = texts(await K.read()); await K.snap(`two-${w}-focused`); }
                o.frenchShown = [await fr('name', 'K3 Rôle'), await fr('abbrev', 'KFR')]; o.frenchOnly = okd(await K.ok('french-only')); await K.names('K3 Bilingual', 'KBI'); o.both = okd(await K.ok('both')); o.row = await K.row('K3 Bilingual');
                await K.openCreate(); await K.level('Assistant'); await K.names('K3 English only', 'KEO'); o.englishOnly = okd(await K.ok('english-only')); await K.openRoles(W.p); o.rowEnglish = await K.row('K3 English only'); await K.openEdit('K3 Bilingual'); o.stored = texts(await K.read()); await K.cancel();
                await K.openEdit('Author'); o.installed = texts(await K.read()); await K.cancel();
            }, K);
            await step('frenchSpaces', async (o) => { await K.openCreate(); await K.level('Assistant'); await K.names('K3 Spaced FR', 'KSF'); await fr('name', '   '); await fr('abbrev', '  '); o.ok = okd(await K.ok('french-spaces')); await K.openRoles(W.p); o.row = await K.row('K3 Spaced FR'); }, K);
            await step('frenchPage', async (o) => { await K.openRoles(W.p, 'fr_CA'); o.rows = (await K.rows()).filter((r) => /K3/.test(r.name) || r.name === '').map((r) => r.name); o.all = (await K.rows()).map((r) => r.name); await K.snap('french-page', o); await K.go(K.at(W.p, '/en/management/settings/access')); }, K);
            const P = await world('fp', {m: 'manager'}, {context: {primaryLocale: 'fr_CA', supportedLocales: ['fr_CA', 'en'], supportedFormLocales: ['fr_CA', 'en']}});
            await step('primaryFrench', async (o) => {
                await K.as(P.u('m'), P.p); await K.openRoles(P.p); await K.openCreate(); await K.level('Assistant'); o.opened = texts(await K.read()); const main = K.form().locator('input[name="name[fr_CA]"]'); await main.focus(); await sleep(500); o.focused = texts(await K.read()); await K.names('K3 In English', undefined, 'en'); await K.form().locator('input[name="abbrev[fr_CA]"]').focus(); await sleep(500); await K.names(undefined, 'KIE', 'en'); o.englishOnly = okd(await K.ok('primary-english-only'));
                await K.names('  ', '  ', 'fr_CA'); o.frenchSpaces = okd(await K.ok('primary-french-spaces')); await K.openRoles(P.p); await K.openCreate(); await K.level('Assistant'); await K.names('K3 En français', 'KEF', 'fr_CA'); o.frenchOnly = okd(await K.ok('primary-french-only')); o.rows = (await K.rows()).filter((r) => /K3/.test(r.name));
            }, K);
        }

        // ================================================================================================ abbrev (A7)
        if (PART === 'abbrev') {
            const {ParticipantsPanel} = require('../../../pages/StageParticipantsPages.js');
            const W = await world('a', {m: 'manager', h: ['reader', 'desk'], au: ['author', 'co']}, {customRoles: [{key: 'desk', level: 'assistant', name: 'K3 Desk', abbrev: 'ZZQ', stages: [V.stageWord]}, {key: 'co', level: 'author', name: 'K3 Coauthor', abbrev: 'ZZQA', stages: [V.stageWord]}], bulkEmails: true});
            const seed = {tag: `${W.p}s`, context: W.p, submitter: W.u('au'), title: `Desk item ${W.p}`, ...(isOPS ? {} : {decisions: ['skipExternalReview']})}; const S = await app.api.createSubmission(seed);
            const look = async (o, name, ms = 600) => { await K.settle(ms); const s = await K.snap(name); const html = await page.evaluate(() => { const vis = document.body.innerText; const opts = [...document.querySelectorAll('option, [title], [aria-label]')].map((e) => `${e.textContent} ${e.title || ''} ${e.getAttribute('aria-label') || ''}`).join(' '); return `${vis} ${opts}`; }); o[name] = {url: rel(s.url), abbreviation: /ZZQ/.test(html), roleNamed: /K3 (Desk|Coauthor)/.test(html)}; };
            await K.as(W.u('m'), W.p);
            await step('own', async (o) => { await K.openRoles(W.p); await look(o, 'roles-list'); await K.openEdit('K3 Desk'); o.window = (await K.read()).texts.map((t) => t.value); await K.snap('own-window'); await K.option('masthead').check(); o.shown = (await K.ok('own-masthead')).notices; await K.openEdit('K3 Coauthor'); await K.option('selfreg').check(); o.offered = (await K.ok('own-selfreg')).notices; }, K);
            await step('assign', async (o) => {
                const P = new ParticipantsPanel(page, W.p); await P.goto(S.submissionId, {menuKey: V.wf}); const win = await P.openAssign(); await look(o, 'assign-window'); o.options = await win.roleOptions(); await win.chooseRole('K3 Desk'); await win.search(); await win.choosePerson('Hana Holder'); await look(o, 'assign-chosen'); await win.ok(); await K.settle(1500); await P.goto(S.submissionId, {menuKey: V.wf}); await look(o, 'participants', 1200);
            }, K);
            await step('manager', async (o) => {
                await K.go(K.at(W.p, '/en/management/settings/access')); await look(o, 'users-list', 1200);
                const uid = sql(app, `select user_id from users where username = '${W.u('h')}'`).trim(); await K.go(K.at(W.p, `/en/management/settings/user/${uid}`)); await look(o, 'user-edit', 1200);
                await K.go(K.at(W.p, '/en/management/settings/access')); await page.getByRole('button', {name: 'Invite to a role'}).click(); await page.getByLabel(/Search for a user by email address/).fill(`${W.u('m')}@mail.test`); await page.getByRole('button', {name: 'Search User', exact: true}).click(); await page.getByRole('heading', {name: /Enter details/}).waitFor({timeout: T}); await K.settle(600); if (!(await page.locator('select[name="userGroupId"]').count())) await page.getByRole('button', {name: 'Add Another Role'}).click(); await look(o, 'invite');
                await K.go(K.at(W.p, '/en/management/settings/access')); await page.getByRole('tab', {name: 'Notify', exact: true}).click(); await look(o, 'notify-tab');
                await K.go(K.at(W.p, '/en/stats/users/users')); await look(o, 'statistics-users'); await K.go(K.at(W.p, '/en/dashboard/editorial')); await look(o, 'dashboard');
                await K.go(K.at(W.p, '/en/about/editorialMasthead')); await look(o, 'masthead');
            }, K);
            await step('contributor', async (o) => {
                await K.go(K.at(W.p, `/en/dashboard/editorial?workflowSubmissionId=${S.submissionId}`)); await K.settle(1200); await page.getByRole('link', {name: 'Contributors', exact: true}).or(page.getByRole('button', {name: 'Contributors', exact: true})).last().click(); await K.settle(1200); await look(o, 'contributors'); await page.getByRole('button', {name: 'Add Contributor', exact: true}).first().click(); await K.settle(1200); await look(o, 'contributor-form');
            }, K);
            await step('member', async (o) => { await K.as(W.u('h'), W.p); await look(o, 'member-landing', 1000); await K.go(K.at(W.p, '/en/user/profile')); await page.getByRole('tab', {name: 'Roles', exact: true}).or(page.getByRole('link', {name: 'Roles', exact: true})).first().click(); await look(o, 'member-profile-roles', 1200); await K.go(K.at(W.p, `/en/dashboard/editorial?workflowSubmissionId=${S.submissionId}&workflowMenuKey=${V.wf}`)); await look(o, 'member-workflow', 1500); }, K);
            if (!isOPS) await step('usersXml', async (o) => { // Tools › "Users XML Plugin" › "Export Users" (a preprint server has no such tool)
                await K.as(W.u('m'), W.p); await K.go(K.at(W.p, '/en/management/importexport/plugin/UserImportExportPlugin')); await K.settle(600); o.tabs = await page.locator('[role=tab]').allInnerTexts(); await look(o, 'users-xml-page');
                await page.locator('[role=tab]').filter({hasText: /Export Users/}).first().click(); await K.settle(1500); const f = page.locator('form').filter({has: page.locator('input[name="selectedUsers[]"]')}).first(); for (const b of await f.locator('input[name="selectedUsers[]"]').all()) await b.check(); await look(o, 'users-xml-export');
                o.buttons = (await f.locator('button, input[type=submit], a').allInnerTexts()).map((t) => t.trim()).filter(Boolean);
                const d = page.waitForEvent('download', {timeout: 15000}).catch(() => null); await f.getByRole('button', {name: /Export/}).last().click(); const got = await d; if (!got) { await K.settle(1000); await look(o, 'users-xml-after'); return; }
                const to = outFile('users.xml'); await got.saveAs(to); const x = require('fs').readFileSync(to, 'utf8'); o.abbrevTags = (x.match(/<abbrev[^>]*>[^<]*<\/abbrev>/g) || []).filter((a) => /ZZQ/.test(a));
            }, K);
        }

        // ================================================================================================ reviewer (OPS2)
        if (PART === 'reviewer') {
            const W = await world('r', {m: 'manager'});
            const X = await world('rx', {m: 'manager', rv: 'ref', ra: ['ref', 'author'], rr: ['ref', 'reader'], rs: ['ref', 'sectionEditor']}, {customRoles: [{key: 'ref', level: 'reviewer', name: 'K3 Referee', abbrev: 'KRF'}]});
            await K.as(W.u('m'), W.p);
            const filter = async (label) => { await K.openRoles(W.p); await K.grid().locator('a.pkp_linkaction_search').first().click(); await sleep(600); const s = K.grid().locator('select[name=selectedRoleId]'); const o = {options: (await s.locator('option').allInnerTexts()).map((t) => t.trim())}; await s.selectOption({label: 'Reviewer'}); await sleep(600); await K.settle(700); o.rows = (await K.rows()).map((r) => r.name); o.foot = flat((await K.grid().innerText()).match(/[\d -]*(of \d+ )?items|No Items/i)?.[0]); await K.snap(label, o); return o; };
            await step('filterBefore', () => filter('filter-before'), K);
            const V2 = await browser('v');
            const register = async (label) => { await V2.go(V2.at(W.p, '/en/user/register')); await V2.settle(500); const o = {text: flat((await V2.page.locator('form#register').innerText().catch(() => '')).replace(/[\s\S]*?(Would you|Yes,|##)/, '$1'), 500), boxes: await V2.page.locator('form#register input[type=checkbox]').evaluateAll((l) => l.map((i) => `${i.name}: ${(i.closest('label') || {innerText: ''}).innerText.replace(/\s+/g, ' ').trim()}`)), interests: await V2.page.getByText('Reviewing interests').first().isVisible().catch(() => false)}; await V2.snap(label, o); return o; };
            await step('registerBefore', () => register('register-before'), V2);
            const make = async (o, name, abbr, sr) => { await K.openRoles(W.p); await K.openCreate(); await K.level('Reviewer'); o.window = both(await K.read()); if (sr) await K.option('selfreg').check(); await K.names(name, abbr); const r = await K.ok(name.replace(/ /g, '')); o.ok = {notices: r.notices, posted: r.posted}; await K.openRoles(W.p); o.row = await K.row(name); o.stored = stored(W, name); await K.snap(`${name.replace(/ /g, '')}-row`, o.row); };
            await step('createPlain', async (o) => { await make(o, 'K3 Judge', 'KJU', false); o.register = await register('register-plain'); }, K);
            await step('createSelfreg', async (o) => { await make(o, 'K3 Referee', 'KRE', true); o.register = await register('register-one'); }, K);
            await step('createSecond', async (o) => { await make(o, 'K3 Assessor', 'KAS', true); o.register = await register('register-two'); }, K);
            await step('filterAfter', () => filter('filter-after'), K);
            await step('holders', async (o) => { for (const u of ['rv', 'ra', 'rr', 'rs']) { await K.as(X.u(u), X.p); await K.settle(1500); const s = await K.snap(`lands-${u}`); o[u] = {url: rel(page.url()), h1: flat(await page.locator('h1').first().innerText().catch(() => '')), dialog: flat(s.text && s.text.dialog, 200), main: flat(s.text && s.text.main, 250)}; } }, K);
            await V2.close();
        }

        // ================================================================================================ hosted
        if (PART === 'hosted') {
            const c = tag('u54vk3c'); await signIn(page, 'admin'); await idle(page);
            await step('create', async (o) => {
                await K.go(app.url('/index.php/index/en/admin/contexts')); await page.getByRole('link', {name: V.create, exact: true}).click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
                const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first(); await page.locator('[id^="context-name-control"]').first().fill(`K3 new ${c}`); await page.locator('[id^="context-acronym-control"]').first().fill('KNEW'); await f.locator('[id^="context-urlPath-control"]').fill(c); await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
                await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); await f.locator('input[name="enabled"]').check(); const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).last().click(); o.status = (await w).status(); await sleep(1500); note(`[${app.name}] ${RUN} hosted: ${c}`);
            }, K);
            await step('windows', async (o) => {
                await K.openRoles(c); o.rows = await K.rows(); await K.snap('list'); await K.openCreate(2000); const r = await K.read(); o.create = {...both(r), texts: r.texts}; await K.snap('create', o.create); for (const l of V.levels.slice(1)) { await K.level(l, 1200); o[`create ${l}`] = both(await K.read()); } await K.cancel();
                for (const row of o.rows) { await K.openEdit(row.name); await sleep(900); o[row.name] = both(await K.read()); if (['Reader', V.mgr, V.pe].includes(row.name)) await K.snap(`edit-${row.name.replace(/ /g, '')}`, o[row.name]); await K.cancel(); }
            }, K);
            await step('mastheadSetting', async (o) => { await K.go(K.at(c, '/en/management/settings/website')); await page.locator('#appearance-button').click().catch(() => {}); await sleep(400); await page.locator('#appearance-masthead-button').click(); await sleep(500); o.ticked = await page.getByRole('checkbox', {name: 'Present a masthead based on user enrollments'}).isChecked(); await K.snap('masthead-setting', o); }, K);
        }
        void isOJS; void isOMP;
    } finally { save(); await K.close(); await give(); }
});
