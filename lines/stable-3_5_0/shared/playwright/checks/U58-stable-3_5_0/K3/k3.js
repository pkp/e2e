// U58 on stable-3_5_0, claim check, chunk K3: Settings › Workflow › "Submission" › "Components", the list and its window.
// Spec: lines/stable-3_5_0/docs/specs/U58-submission-intake-configuration.md, Fields "Components" tab, Rules 13 to 16; register
// A1, A4, A8, A9, A10, A15, OMP3 (its list, "Book Manuscript" and the "Submissions" sentence), retired A13; notes v4, v10, v11,
// td4, td5, td13, td15. Records only; the reader judges.
//
// Run twice per app (PROBE_RUN=s1, then s2), one app per process. The script takes the app's shared lock itself and gives it up
// between steps every HOLD seconds, so it is never run under bin/app-lock.sh:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U58-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U58-stable-3_5_0/K3/k3.js
// PART= a comma list (default all, in this order; each part seeds its own scratch contexts, tag u58vk3…):
//   list      a seeded context and one made on "Create Journal": the list, every row's links and window, "Add a Component"; every
//             role's view of it (the Site Administrator with no role in the context among them); the window's own header buttons
//   french    A9, A8: the list and the windows in French, on a context with both languages from the start, one whose French is ticked
//             later, one with French screens and English forms; "Restore Defaults"; one name replaced
//   adds      Rules 13, 14, A1: components added, before and after "Order"; a name changed, read where authors and editors meet it
//   exits     Rules 15, 15a, v10, A15: every change times every way out, in "Add a Component" and in "Edit"
//   refuse    Rules 16, 16a, v11, A10: every refusal, its words and place, its "×", how long it stays, the ways out after it
//   keys      Fields "Key" and "Name": shapes taken and refused, letter case, lengths, a second language, the same key elsewhere
//   windows   A15's other windows: role, user, library, custom block, section (series), review form and item
//             (STEP= a part of a step's name, with any PART, runs the steps that carry it and no other)
//             (WINDOW= a word of one window's name drives that window alone)
//   notices   retired A13: a notice's "×" over the "Notify" window and over the workflow
//   galley    A4: what a galley's upload offers, "Multimedia" as it arrives and with "dependent" unticked {OJS OPS}; OMP the control
//   about     OMP3: the "Submissions" page with a closed series (section), and with "Disable Submissions" ticked
//   tongues   A8: the "Key" help in Spanish and German, on the kit's ownServer() (the languages switched on in the copy's database)
// No other script is needed. Never in CI.
const fs = require('fs');
const path = require('path');
const {spawn} = require('child_process');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, ownServer, axExposure, rawKeys} = require('../../../probe');

const ALL = ['list', 'french', 'adds', 'exits', 'refuse', 'keys', 'windows', 'notices', 'galley', 'about', 'tongues'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const LINE = path.resolve(__dirname, '../../../../..'); // lines/stable-3_5_0
const REPO = path.resolve(LINE, '../..');
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const slug = (s) => s.replace(/\W+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

// ---- the lock --------------------------------------------------------------------------------------------------------
const HOLD = 150;
let holder = null, heldSince = 0, lockApp = null, free = false;
const take = () => new Promise((resolve, reject) => {
    if (free || holder) return resolve();
    const h = spawn('bin/app-lock.sh', ['shared', lockApp, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: REPO, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
const breathe = async () => { if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } };

// ---- read in the page ------------------------------------------------------------------------------------------------
const GRID = () => {
    const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const g = [...document.querySelectorAll('[id^="component-grid-settings-genre"]')].find((e) => e.getClientRects().length);
    if (!g) return null;
    const box = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; };
    return {
        heading: f((g.querySelector('.header h4, .header h3') || {}).innerText),
        buttons: [...g.querySelectorAll('.header a')].filter((a) => a.getClientRects().length).map((a) => ({text: f(a.innerText), x: Math.round(a.getBoundingClientRect().x)})),
        heads: [...g.querySelectorAll('thead th')].map((th) => ({text: f(th.textContent), cls: th.closest('thead').className || th.className, at: box(th), headAt: box(th.closest('thead'))})),
        cells: [...new Set([...g.querySelectorAll('tbody tr.gridRow')].map((tr) => tr.querySelectorAll('td').length))],
        rows: [...g.querySelectorAll('tbody tr.gridRow')].map((tr) => f((tr.querySelector('td') || tr).innerText).replace(/^(Settings|Paramètres|##[\w.]+##)\s+/, '')),
        arrow: (() => { const a = g.querySelector('tbody tr.gridRow a.show_extras'); return a && {text: f(a.textContent), cls: a.className, x: Math.round(a.getBoundingClientRect().x)}; })(),
    };
};
const FORM = () => {
    const f0 = document.querySelector('form#genreForm');
    const vis = (e) => !!(e && e.getClientRects().length);
    if (!vis(f0)) return null;
    const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const lab = (e) => f((e.closest('label') || f0.querySelector(`label[for="${CSS.escape(e.id)}"]`) || {}).innerText);
    const win = f0.closest('[role="dialog"]');
    return {
        title: f((win && win.querySelector('h1') || {}).innerText),
        names: [...f0.querySelectorAll('input[name^="name["]')].map((i) => ({name: i.name, value: i.value, max: i.getAttribute('maxlength'), shown: vis(i)})),
        boxes: [...f0.querySelectorAll('input[type=checkbox]')].map((c) => `${c.name}: ${c.checked ? 'ticked' : 'unticked'} "${lab(c)}"`),
        metadata: (() => { const s = f0.querySelector('select[name="category"]'); return s && {chosen: s.options[s.selectedIndex].text.trim(), options: [...s.options].map((o) => o.text.trim())}; })(),
        required: [...f0.querySelectorAll('input[name="required"]')].map((r) => `${r.checked ? 'chosen' : '-'} "${lab(r)}"`),
        key: (() => { const k = f0.querySelector('input[name="key"]'); return k && {value: k.value, readonly: k.readOnly, disabled: k.disabled, max: k.getAttribute('maxlength')}; })(),
        text: f(f0.innerText),
        foot: [...f0.querySelectorAll('button, a')].filter(vis).map((b) => f(b.innerText)),
        errors: [...f0.querySelectorAll('label.error, .notifyFormError, .pkp_form_error')].filter(vis).map((e) => { const b = e.getBoundingClientRect(); const i = f0.querySelector('input[name^="name["]').getBoundingClientRect(); return {text: f(e.innerText), underName: b.top >= i.bottom - 2 && b.top < i.bottom + 40}; }),
        focus: document.activeElement && (document.activeElement.name || document.activeElement.tagName),
    };
};

forEachApp(async (app) => {
    lockApp = app.name;
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const NOUN = {ojs: 'Journal', omp: 'Press', ops: 'Server'}[app.name];
    const LIST = {ojs: 'Article Components', omp: 'Monograph Components', ops: 'Preprint Components'}[app.name];
    const MAIN = {ojs: 'Article Text', omp: 'Book Manuscript', ops: 'Preprint Text'}[app.name];
    const MAINKEY = isOMP ? 'MANUSCRIPT' : 'SUBMISSION';
    const FILES = path.join(LINE, `apps/${app.name}/playwright/fixtures/files`);
    const PDF = path.join(FILES, isOPS ? 'preprint.pdf' : 'article.pdf');
    const PO = (n) => require(path.join(LINE, 'shared/playwright/pages', n));
    const {WorkflowSubmissionSettings, ComponentWindow} = PO('SubmissionIntakePages.js');

    const ROLE = {mg: 'manager', ed: 'editor', pe: 'productionEditor', se: 'sectionEditor', ce: 'copyeditor', rv: 'externalReviewer', bm: 'editorialBoardMember', au: 'author', rd: 'reader'};
    const roleKeys = isOPS ? ['mg', 'se', 'bm', 'au', 'rd'] : Object.keys(ROLE);
    const mk = async (prefix, keys = ['mg'], spec = {}) => {
        const t = tag(`u58vk3${prefix}`);
        const r = await app.api.createContext({tag: t, ...spec, context: {name: `K3 ${prefix} ${t}`, acronym: 'KTH', contactName: 'K3 Contact', contactEmail: `${t}pc@mail.test`, ...(spec.context || {})}, users: keys.map((k) => ({username: `${t}${k}`, roles: [ROLE[k]], givenName: 'Kay', familyName: ROLE[k].replace(/^./, (c) => c.toUpperCase())}))});
        return {path: r.path || t, id: r.contextId, u: Object.fromEntries(keys.map((k) => [k, `${t}${k}`]))};
    };
    const two = {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}};

    /** One browser with its books: what it asked, what notices showed and for how long. */
    const open = async () => {
        const m = await launch(app);
        const {page} = m;
        page.setDefaultTimeout(T);
        const asked = []; const answers = {confirm: 'accept', beforeunload: 'accept'};
        page.on('dialog', async (d) => { const a = answers[d.type()] || 'accept'; asked.push(`${d.type()}: ${flat(d.message(), 160) || '(no words)'} → ${a}`); await (a === 'accept' ? d.accept() : d.dismiss()).catch(() => {}); });
        await page.context().addInitScript(() => {
            window.__nt = []; const live = new Map();
            const sweep = () => {
                const now = [...document.querySelectorAll('.app__notifications .pkpNotification')];
                for (const e of now) if (!live.has(e)) { const r = {text: e.innerText.replace(/\s+/g, ' ').trim(), at: Date.now(), gone: null}; live.set(e, r); window.__nt.push(r); }
                for (const [e, r] of live) if (!r.gone && !e.isConnected) r.gone = Date.now();
            };
            new MutationObserver(sweep).observe(document, {subtree: true, childList: true});
        });
        const notices = async (from = 0) => (await page.evaluate(() => window.__nt || []).catch(() => [])).filter((n) => n.at >= from).map((n) => ({text: n.text, stayed: n.gone ? n.gone - n.at : 'still up'}));
        const takeAsked = () => asked.splice(0);
        const saves = []; page.on('response', async (r) => { if (/genre-grid\/(update-genre|delete-genre|restore-genres|save-sequence)/.test(r.url())) saves.push(`${r.status()} ${r.url().match(/genre-grid\/([a-z-]+)/)[1]} ${flat(await r.text().catch(() => ''), 160)}`); });
        const as = async (user, ctx) => { await signIn(page, user, {contextPath: ctx}); await idle(page); };
        const at = (ctx, p, l = '') => app.url(`/index.php/${ctx}${l ? `/${l}` : ''}${p}`);
        const snap = async (name, extra) => { const s = await screen(page).catch((e) => ({error: flat(e.message)})); record(name, {...s, ...(extra ? {facts: extra} : {})}); await shot(page, name, {viewport: true}).catch(() => {}); await breathe(); return s; };
        const comp = async (ctx, l = '') => {
            await page.goto('about:blank'); await page.goto(at(ctx, '/management/settings/workflow', l)); await idle(page);
            const b = page.locator('#components-button').first(); await b.waitFor(); await b.click();
            await page.locator('[id^="component-grid-settings-genre"] tr.gridRow').first().waitFor(); await idle(page); await sleep(250);
            return page.evaluate(GRID);
        };
        const grid = () => page.evaluate(GRID);
        const form = () => page.evaluate(FORM);
        const row = (n) => page.locator('[id^="component-grid-settings-genre"] tr.gridRow').filter({has: page.locator('td:first-child').filter({hasText: n})}).filter({visible: true}).first();
        const controls = async (r) => { const t = r.locator('a.show_extras'); if (await t.count()) await t.click(); const c = r.locator('xpath=following-sibling::tr[1]'); await c.locator('a').first().waitFor(); await sleep(250); return c; };
        const ready = async () => { await page.locator('form#genreForm input[name^="name["]').first().waitFor(); await idle(page); await sleep(400); return new ComponentWindow(page); };
        const openAdd = async () => { await page.locator('[id^="component-grid-settings-genre"] .header a[id*="addGenre"]').first().click(); return ready(); };
        const openRow = async (r) => { const c = await controls(r); await c.locator('a[id*="editGenre"]').first().click(); return ready(); };
        const openEdit = async (n) => openRow(row(n));
        const isOpen = async () => page.locator('form#genreForm').first().isVisible().catch(() => false);
        const cancel = async () => { if (!(await isOpen())) return; await page.locator('form#genreForm').getByRole('link', {name: /^(Cancel|Annuler)$/}).first().click(); await sleep(1100); await idle(page); };
        const save = async (settle = 1500) => { const from = Date.now(); saves.length = 0; await page.locator('form#genreForm').getByRole('button', {name: /^(Save|Enregistrer|Sauvegarder)$/}).first().click(); await sleep(settle); await idle(page); return {open: await isOpen(), errors: ((await form()) || {}).errors, notices: (await notices(from)).map((n) => n.text), sent: [...saves]}; };
        return {m, page, asked, answers, takeAsked, notices, saves, as, at, snap, comp, grid, form, row, controls, openAdd, openRow, openEdit, isOpen, cancel, save, ready, close: m.close};
    };
    const EXIT = {
        Cancel: async (b) => b.page.locator('form#genreForm').getByRole('link', {name: 'Cancel', exact: true}).click(),
        'the back arrow': async (b) => b.page.getByRole('dialog').filter({has: b.page.locator('form#genreForm')}).getByRole('button', {name: 'Close', exact: true}).first().click(),
        Escape: async (b) => b.page.keyboard.press('Escape'),
        'the dimmed page': async (b) => b.page.mouse.click(25, 450),
    };

    /** One part: its facts are written step by step, a step that dies says so and the part goes on. */
    const part = async (name, fn) => {
        if (!PARTS.includes(name)) return;
        await take();
        const t0 = Date.now(); const out = {};
        const put = () => record(`facts-${name}`, out);
        const step = async (k, f) => {
            if (process.env.STEP && !k.includes(process.env.STEP)) return undefined;
            try { out[k] = await f(); } catch (e) { out[k] = {FAILED: flat(e.stack || e, 500)}; console.log(`[k3 ${name} › ${k} FAILED]`, flat(e.message, 220)); }
            put(); await breathe(); return out[k];
        };
        try { await fn(step, out); } catch (e) { out.FAILED = flat(e.stack || e, 700); console.log(`[k3 ${name} FAILED]`, flat(e.message, 300)); }
        out.seconds = Math.round((Date.now() - t0) / 1000); put();
        console.log(`[k3 ${new Date().toISOString().slice(11, 19)} ${app.name}] ${name}: ${Object.keys(out).length} facts, ${Object.values(out).filter((v) => v && v.FAILED).length} died, ${out.seconds} s`);
    };
    /** A context made on "Create Journal" ("Create Press", "Create Server") by the Site Administrator, its languages ticked there. */
    const makeOnScreen = async (b, langs = ['en']) => {
        const {ContextFormWindow} = PO('HostedJournalsPages.js'); const s = tag('u58vk3m');
        await b.as('admin'); await b.page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(b.page);
        await b.page.locator('#contextGridContainer .header a[id*="createContext"]').first().click();
        const w = new ContextFormWindow(b.page, {heading: `Create ${NOUN}`}); await w.ready(); await idle(b.page);
        await w.type(w.title(), `Made on screen ${s}`); await w.type(w.initials(), 'MOS'); if (await w.abbreviation().count()) await w.type(w.abbreviation(), 'MOS');
        for (const l of langs) await w.setBox(w.languageBox(l), true);
        if (await w.primaryChoice('en').count()) await w.primaryChoice('en').check().catch(() => {});
        await w.country.selectOption({label: 'Canada'}); await w.type(w.contactName, 'Pat Principal'); await w.type(w.contactEmail, `${s}@mail.test`); await w.type(w.path, s); await w.setBox(w.enableBox, true);
        const r = await w.pressSave(); await sleep(2500); note(`K3 [${app.name}]: scratch context ${s} made on "Create ${NOUN}"`);
        return {path: s, status: r.status()};
    };
    const everyWindow = async (b) => {
        const g = await b.grid(); const o = {};
        for (let i = 0; i < g.rows.length; i++) {
            const r = b.page.locator('[id^="component-grid-settings-genre"] tr.gridRow').filter({visible: true}).nth(i);
            const c = await b.controls(r); const links = (await c.locator('a:visible').allInnerTexts()).map((t) => flat(t));
            await c.locator('a[id*="editGenre"]').first().click(); await b.ready(); const f = await b.form();
            o[g.rows[i]] = {links, title: f.title, names: f.names.map((n) => `${n.name}=${n.value}`), ticked: f.boxes.filter((x) => /: ticked/.test(x)).map((x) => x.split(':')[0]), metadata: f.metadata.chosen, required: f.required.find((x) => /^chosen/.test(x)), key: `${f.key.value}${f.key.readonly ? ' (not editable)' : ''}`};
            await b.cancel();
        }
        return o;
    };

    // ============================================================ list
    await part('list', async (step) => {
        const C = await mk('l', roleKeys); const b = await open();
        try {
            await b.as(C.u.mg, C.path);
            await step('seeded: the list', async () => { const g = await b.comp(C.path); await b.snap('list-seeded', g); return g; });
            await step('seeded: who hears "Name"', async () => axExposure(b.page, '[id^="component-grid-settings-genre"] thead').catch((e) => flat(e.message)));
            await step('seeded: the arrow in the accessibility tree', async () => flat(await b.row(MAIN).ariaSnapshot(), 300));
            await step('seeded: every window', async () => everyWindow(b));
            await step('"Add a Component"', async () => { await b.openAdd(); const f = await b.form(); await b.snap('list-add-window', f); return f; });
            await step('the window in screen order', async () => b.page.getByRole('dialog').filter({has: b.page.locator('form#genreForm')}).ariaSnapshot());
            await step('the window\'s buttons, pressed with "Name" typed', async () => {
                const o = {}; const w = new ComponentWindow(b.page); await w.nameBox().fill('Kept while looking'); await w.nameBox().press('Tab');
                const d = () => b.page.getByRole('dialog').filter({has: b.page.locator('form#genreForm')});
                for (const n of [/^Help$/, /^Tasks/]) {
                    const btn = d().getByRole('button', {name: n}).or(d().getByRole('link', {name: n})).first(); if (!(await btn.count())) { o[String(n)] = 'not there'; continue; }
                    b.takeAsked(); const url = b.page.url(); await btn.click().catch((e) => { o[`${n} press`] = flat(e.message, 120); }); await sleep(1500); await idle(b.page);
                    const top = b.page.getByRole('dialog').last(); o[String(n)] = {asked: b.takeAsked(), sameAddress: b.page.url() === url, top: flat(await top.innerText().catch(() => null), 160), form: await b.isOpen()}; await b.snap(`list-window-${slug(String(n))}`, o[String(n)]);
                    if (!/Add a Component/.test(o[String(n)].top || '')) { await top.getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {}); await sleep(900); } o[String(n)].formAfter = await b.isOpen(); o[String(n)].name = ((await b.form()) || {names: [{}]}).names[0].value;
                }
                const user = d().locator('header button, [class*="selection-dark"] button').last(); o.userMenu = flat(await user.innerText().catch(() => null), 80); await user.click().catch(() => {}); await sleep(700); o.userMenuOpen = flat(await b.page.locator('[role="menu"]:visible, .pkpDropdown__content:visible, [data-reka-popper-content-wrapper]:visible').first().innerText().catch(() => null), 200); await b.snap('list-window-user-menu', o);
                return o;
            });
            await step('Edit: the main component, "Image", "Multimedia" ("Figure")', async () => { const o = {}; await b.comp(C.path); for (const n of [MAIN, 'Image', isOMP ? 'Figure' : 'Multimedia']) { await b.openEdit(n); const f = await b.form(); await b.snap(`list-edit-${slug(n)}`, f); const k = b.page.locator('form#genreForm input[name="key"]'); await k.click(); await b.page.keyboard.type('X'); o[n] = {...f, keyAfterTyping: await k.inputValue()}; await b.cancel(); } return o; });
            await loc(b.page, 'Components: the grid', b.page.locator('[id^="component-grid-settings-genre"]').filter({visible: true}));
            await loc(b.page, 'Components: "Add a Component"', b.page.locator('[id^="component-grid-settings-genre"] .header a[id*="addGenre"]'));
            for (const k of roleKeys.filter((x) => x !== 'mg')) await step(`as ${ROLE[k]}`, async () => {
                await b.as(C.u[k], C.path); const r = await b.page.goto(b.at(C.path, '/management/settings/workflow')); await idle(b.page); const o = {status: r.status(), url: b.page.url().replace(/^.*index\.php/, ''), heading: flat(await b.page.locator('h1').first().innerText().catch(() => null), 120)};
                if (await b.page.locator('#components-button').count()) { const g = await b.comp(C.path); o.buttons = g.buttons.map((x) => x.text); o.rows = g.rows.length; const c = await b.controls(b.row('Other')); o.links = (await c.locator('a:visible').allInnerTexts()).map((t) => flat(t)); await b.openAdd(); o.window = (await b.form()).foot; await b.cancel(); } else o.says = flat(await b.page.locator('main, body').first().innerText(), 200);
                await b.snap(`list-as-${k}`, o); return o;
            });
            await step('as the Site Administrator with no role here', async () => {
                const ended = sql(app, `update user_user_groups set date_end = now() - interval '1 hour', date_start = now() - interval '2 days' where user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = ${C.id}) returning user_group_id`);
                await b.as('admin', C.path); const r = await b.page.goto(b.at(C.path, '/management/settings/workflow')); await idle(b.page); const o = {ended: flat(ended), status: r.status(), heading: flat(await b.page.locator('h1').first().innerText().catch(() => null), 120)};
                if (await b.page.locator('#components-button').count()) { const g = await b.comp(C.path); o.buttons = g.buttons.map((x) => x.text); o.rows = g.rows.length; await b.openAdd(); o.window = (await b.form()).foot; await b.cancel(); } await b.snap('list-as-admin-no-role', o); return o;
            });
            const S = await step('made on screen: the form', async () => makeOnScreen(b));
            await step('made on screen: the list', async () => { const g = await b.comp(S.path); await b.snap('list-made', g); return g; });
            await step('made on screen: every window', async () => everyWindow(b));
        } finally { await b.close(); }
    });

    // ============================================================ french
    await part('french', async (step) => {
        const b = await open();
        try {
            const french = async (ctx, label) => { const g = await b.comp(ctx, 'fr_CA'); const raw = (await rawKeys(b.page)).map((x) => flat(JSON.stringify(x), 140)); const o = {...g, rawRows: g.rows.filter((r) => /##/.test(r)), raw: raw.slice(0, 20)}; await b.snap(label, o); return o; };
            const frWindows = async () => { const o = {}; const n = (await b.grid()).rows.length; for (let i = 0; i < n; i++) { const r = b.page.locator('[id^="component-grid-settings-genre"] tr.gridRow').filter({visible: true}).nth(i); await b.openRow(r); const f = await b.form(); o[f.key.value] = {title: f.title, names: f.names.map((x) => `${x.name}=${x.value}`)}; await b.cancel(); } return o; };
            const restore = async () => { await b.page.locator('[id^="component-grid-settings-genre"] .header a[id*="restoreGenres"]').first().click(); const d = b.page.getByRole('dialog').last(); await d.waitFor(); await sleep(400); const words = flat(await d.innerText()); b.saves.length = 0; await d.getByRole('button').filter({hasText: /^\s*OK\s*$/}).first().click(); await sleep(1800); await idle(b.page); return {words, sent: [...b.saves]}; };
            const A = await mk('f', ['mg'], two);
            await b.as(A.u.mg, A.path);
            await step('both languages from the start: in French', async () => french(A.path, 'french-both'));
            await step('both languages: every window in French', async () => frWindows());
            await step('the window in French', async () => { await b.openAdd(); const f = await b.form(); await b.snap('french-add-window', f); await b.cancel(); return f; });
            await step('both languages: in English', async () => b.comp(A.path, 'en'));
            await step('one French name replaced, then "Restore Defaults"', async () => {
                const o = {}; const target = isOMP ? 'APPENDIX' : 'DATASET'; await b.comp(A.path, 'fr_CA');
                const idx = Object.keys(await frWindows()).indexOf(target); const r = () => b.page.locator('[id^="component-grid-settings-genre"] tr.gridRow').filter({visible: true}).nth(idx);
                await b.openRow(r()); await b.page.locator('form#genreForm input[name="name[en]"]').click(); const fr = b.page.locator('form#genreForm input[name="name[fr_CA]"]'); await fr.waitFor({state: 'visible'}).catch(() => {}); await fr.fill('Jeu de données K3'); o.save = await b.save();
                o.replaced = (await b.comp(A.path, 'fr_CA')).rows; o.restore = await restore(); o.samePage = (await b.grid()).rows; o.after = (await french(A.path, 'french-after-restore')).rows; return o;
            });
            await step('English alone, then French ticked under "UI"', async () => {
                const o = {}; const E = await mk('h', ['mg'], {context: {supportedLocales: ['en'], supportedFormLocales: ['en']}}); await b.as(E.u.mg, E.path); o.before = (await b.comp(E.path)).rows;
                const {JournalLanguagesTab} = PO('LanguagesPages.js'); const tab = new JournalLanguagesTab(b.page, E.path, {locale: 'en'}); await tab.goto();
                const box = b.page.locator('[id="languageGridContainer"] tr.gridRow').filter({hasText: 'French'}).first().locator('input[type=checkbox]'); const read = async () => box.evaluateAll((l) => l.map((x) => `${x.id || x.name}:${x.checked}`)); o.boxes = await read();
                const sent = b.page.waitForResponse((r) => /manage-language-grid\//.test(r.url()) && r.request().method() === 'POST').catch(() => null); await box.first().click(); const r = await sent; o.ticked = r && `${r.status()} ${r.url().replace(/^.*grid\//, '').slice(0, 120)}`; await sleep(1500); await idle(b.page); o.boxesAfter = await read(); await b.snap('french-ui-ticked', o);
                o.after = await french(E.path, 'french-ui-ticked-later'); o.windows = await frWindows();
                await tab.goto(); const sent2 = b.page.waitForResponse((r) => /manage-language-grid\//.test(r.url()) && r.request().method() === 'POST').catch(() => null); await box.nth(1).click(); const r2 = await sent2; o.formsTicked = r2 && `${r2.status()} ${r2.url().replace(/^.*grid\//, '').slice(0, 120)}`; await sleep(1500); await idle(b.page); o.boxesLast = await read();
                o.afterForms = await french(E.path, 'french-ui-then-forms'); o.formsWindows = await frWindows(); o.restore = await restore(); o.afterRestore = (await french(E.path, 'french-ui-forms-restored')).rows; return o;
            });
            await step('English alone, then French ticked under "Forms"', async () => {
                const o = {}; const B = await mk('g', ['mg'], {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en']}}); await b.as(B.u.mg, B.path);
                o.frenchScreensEnglishForms = await french(B.path, 'french-screens-only'); o.windowBoxes = await (async () => { await b.openAdd(); const f = await b.form(); await b.cancel(); return f.names; })();
                const {JournalLanguagesTab} = PO('LanguagesPages.js'); const tab = new JournalLanguagesTab(b.page, B.path, {locale: 'en'}); await tab.goto();
                const box = b.page.locator('[id="languageGridContainer"] tr.gridRow').filter({hasText: 'French'}).first().locator('input[type=checkbox]'); o.columns = (await b.page.locator('[id="languageGridContainer"] thead th').allInnerTexts()).map((x) => flat(x)); o.boxes = await box.evaluateAll((l) => l.map((x) => `${x.id || x.name}:${x.checked}`));
                const forms = b.page.locator('[id="languageGridContainer"] tr.gridRow').filter({hasText: 'French'}).first().locator('input[id*="formLocale"], input[name*="formLocale"]').first(); const sent = b.page.waitForResponse((r) => /manage-language-grid\//.test(r.url()) && r.request().method() === 'POST').catch(() => null);
                await ((await forms.count()) ? forms : box.nth(1)).click(); const r = await sent; o.ticked = r && `${r.status()} ${r.url().replace(/^.*grid\//, '').slice(0, 120)}`; await sleep(1500); await idle(b.page); await b.snap('french-ticked', o);
                o.after = await french(B.path, 'french-ticked-later'); return o;
            });
            const S = await step('made on "Create …" with both languages', async () => makeOnScreen(b, ['en', 'fr_CA']));
            await step('made on screen: in French', async () => french(S.path, 'french-made'));
            await step('made on screen: every window', async () => frWindows());
        } finally { await b.close(); }
    });

    // ---- where a component's name meets people ---------------------------------------------------------------------------
    const editorUpload = async (b, ctx, s, label) => {
        const page = b.page; const wiz = page.getByRole('dialog').filter({has: page.locator('div[id^="fileUploadWizard"]')}).last(); const o = {};
        await page.goto('about:blank');
        await page.goto(b.at(ctx, `/dashboard/editorial?workflowSubmissionId=${s.submissionId}${isOPS ? '' : '&workflowMenuKey=workflow_1'}`)); await idle(page); await page.locator('[data-cy="sidemodal-header"]').first().waitFor(); await idle(page); await sleep(1200);
        if (isOPS) {
            await page.getByRole('link', {name: 'Galleys', exact: true}).or(page.getByRole('button', {name: 'Galleys', exact: true})).first().click(); await idle(page); await sleep(1500);
            await page.getByRole('button', {name: /^Add galley$/i}).first().click(); await idle(page); await page.locator('input[name="label"]').last().waitFor(); await sleep(500); await page.locator('input[name="label"]').last().fill(`K3 ${Date.now() % 1000}`); await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).first().click(); await idle(page);
        } else {
            const tbl = page.getByRole('table', {name: 'Submission Files', exact: true}).first(); await tbl.waitFor(); o.rows = (await tbl.locator('tbody tr').allInnerTexts()).map((x) => flat(x)); await b.snap(`${label}-files`, o);
            const box = page.locator('div').filter({has: page.getByRole('table', {name: 'Submission Files', exact: true})}).last(); const up = box.getByRole('button', {name: 'Upload', exact: true});
            if (await up.count()) await up.first().click(); else { await box.getByRole('button', {name: 'Upload/Select Files', exact: true}).click(); const w = page.getByRole('dialog').filter({has: page.locator('input[name="allStages"]')}).last(); await w.waitFor(); await idle(page); await w.getByRole('link', {name: /Upload/}).first().click(); }
        }
        await wiz.locator('select[id^="genreId"]').first().waitFor({state: 'attached'}); await idle(page); await sleep(500);
        o.offered = await wiz.locator('select[id^="genreId"]').first().evaluate((x) => [...x.options].map((y) => y.text.trim())); await b.snap(`${label}-upload-list`, o); return o;
    };
    const authorUpload = async (b, ctx, s, label) => {
        const page = b.page; const o = {}; await page.goto('about:blank'); await page.goto(b.at(ctx, `/submission?id=${s.submissionId}`)); await idle(page); await page.locator('.submissionWizard, .pkpSteps').first().waitFor(); await sleep(1200);
        const foot = page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}); const add = page.getByRole('button', {name: 'Add File', exact: true}).filter({visible: true});
        for (let i = 0; i < 4 && !(await add.count()) && !(isOPS && (await page.getByRole('link', {name: 'Add File', exact: true}).filter({visible: true}).count())); i++) { await foot.click(); await sleep(1500); await idle(page); }
        if (isOPS) {
            o.rows = flat(await page.locator('.pkpStep:visible, .submissionWizard').last().innerText(), 900); await page.getByRole('link', {name: 'Add File', exact: true}).filter({visible: true}).first().click(); await page.locator('input[name="label"]').last().waitFor(); await idle(page); await page.locator('input[name="label"]').last().fill('K3 by author'); await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).first().click(); await idle(page);
            const wiz = page.getByRole('dialog').filter({has: page.locator('div[id^="fileUploadWizard"]')}).last(); await wiz.locator('select[id^="genreId"]').first().waitFor({state: 'attached'}); o.offered = await wiz.locator('select[id^="genreId"]').first().evaluate((x) => [...x.options].map((y) => y.text.trim()));
        } else {
            const [ch] = await Promise.all([page.waitForEvent('filechooser'), add.first().click()]); await ch.setFiles(path.join(FILES, 'notes.md')); await page.getByText('What kind of file is this?').first().waitFor().catch(() => {}); await idle(page); await sleep(800);
            o.rows = (await page.locator('.listPanel__item--submissionFile').allInnerTexts()).map((x) => flat(x, 500)); o.buttons = (await page.locator('.listPanel__item--submissionFile').last().locator('button').allInnerTexts()).map((x) => flat(x));
            const other = page.locator('.listPanel__item--submissionFile').last().getByRole('button', {name: 'Other', exact: true}); if (await other.count()) { await other.click(); await sleep(1200); await idle(page); const d = page.getByRole('dialog').last(); o.more = flat(await d.innerText().catch(() => null), 900); }
        }
        await b.snap(`${label}-author`, o); return o;
    };

    // ============================================================ adds
    await part('adds', async (step) => {
        const C = await mk('a', ['mg', 'au']); const REN = isOMP ? 'Glossary' : 'Research Materials';
        const sub = async (k, spec) => app.api.createSubmission({tag: `${C.path}${k}`.slice(0, 32), context: C.path, submitter: C.u.au, title: `K3 ${k} Quokkery`, ...spec});
        const s1 = await sub('ed', isOPS ? {galleys: [{label: 'Main', file: 'preprint.pdf'}, {label: 'Extra', file: 'preprint.pdf', genre: REN}]} : {files: [{file: 'article.pdf'}, {file: 'notes.md', genre: REN}]});
        const s2 = await sub('dr', {submitted: false, ...(isOPS ? {galleys: [{label: 'Main', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]})});
        const b = await open(); const add = async (n, more) => { const w = await b.openAdd(); await w.nameBox().fill(n); if (more) await more(w); const r = await b.save(1800); return {...r, samePage: (await b.grid()).rows}; };
        try {
            await b.as(C.u.mg, C.path); await b.comp(C.path);
            await step('add "Zed One"', async () => { const o = await add('Zed One'); await b.snap('adds-one', o); return o; });
            await step('the list on three reloads', async () => { const o = []; for (let i = 0; i < 3; i++) o.push((await b.comp(C.path)).rows.slice(0, 4)); return o; });
            await step('its own window again', async () => { await b.openEdit('Zed One'); const f = await b.form(); await b.cancel(); return f; });
            await step('the editor\'s upload list', async () => editorUpload(b, C.path, s1, 'adds-one'));
            await step('the author\'s upload list', async () => { await b.as(C.u.au, C.path); try { return await authorUpload(b, C.path, s2, 'adds-one'); } finally { await b.as(C.u.mg, C.path); } });
            await step('add "Alpha Two", the same name again, an ampersand', async () => { await b.comp(C.path); const o = {}; o.alpha = await add('Alpha Two', async (w) => { await w.dependentBox().check(); await w.supplementaryBox().check(); await b.page.locator('form#genreForm select[name="category"]').selectOption({label: 'Artwork'}); await w.keyBox().fill('ALPHA-2'); }); o.twice = await add('Alpha Two'); o.amp = await add('Maps & "Plans" <draft>'); await b.snap('adds-four', o); return o; });
            await step('the values kept', async () => { await b.comp(C.path); const o = {}; for (const n of ['Alpha Two', 'Maps &']) { const rows = b.page.locator('[id^="component-grid-settings-genre"] tr.gridRow').filter({visible: true}).filter({hasText: n}); for (let i = 0; i < await rows.count(); i++) { await b.openRow(rows.nth(i)); const f = await b.form(); o[`${n} ${i}`] = {name: f.names[0].value, boxes: f.boxes.map((x) => x.slice(0, 24)), metadata: f.metadata.chosen, key: f.key}; await b.cancel(); } } return o; });
            await step('a saved "Edit": window gone, no notice; an untouched row', async () => {
                await b.comp(C.path); const o = {}; const w = await b.openEdit(REN); await w.nameBox().fill('Field Notes K3'); await w.supplementaryBox().uncheck(); await b.page.locator('form#genreForm select[name="category"]').selectOption({label: 'Artwork'}); o.save = await b.save(2500); o.samePage = (await b.grid()).rows; await b.snap('adds-renamed', o); o.reload = (await b.comp(C.path)).rows; await b.openEdit('Field Notes K3'); const f = await b.form(); o.reopened = {name: f.names, boxes: f.boxes.map((x) => x.slice(0, 26)), metadata: f.metadata.chosen, key: f.key}; await b.cancel(); return o;
            });
            await step('the renamed component: the editor\'s files and upload list', async () => editorUpload(b, C.path, s1, 'adds-renamed'));
            await step('the renamed component: the author', async () => { await b.as(C.u.au, C.path); try { return await authorUpload(b, C.path, s2, 'adds-renamed'); } finally { await b.as(C.u.mg, C.path); } });
            await step('"Order", "Done", then another added', async () => {
                const o = {}; await b.comp(C.path); const {ComponentsList} = PO('SubmissionIntakePages.js'); const l = new ComponentsList(b.page, {title: LIST}); await l.startOrdering(); const before = (await b.grid()).rows; const src = b.page.locator('[id^="component-grid-settings-genre"] tr.gridRow').filter({visible: true}).filter({hasText: 'Zed One'}).first();
                const s = await src.boundingBox(); const t = await b.row(isOMP ? 'Bibliography' : 'Data Set').boundingBox(); await b.page.mouse.move(s.x + 40, s.y + s.height / 2); await b.page.mouse.down(); await b.page.mouse.move(s.x + 40, s.y + s.height / 2 + 6, {steps: 5}); await b.page.mouse.move(t.x + 40, t.y + t.height - 3, {steps: 25}); await sleep(300); await b.page.mouse.up(); await sleep(700); o.before = before; await l.done(); await sleep(800);
                o.afterDone = (await b.grid()).rows; o.reload = (await b.comp(C.path)).rows; o.added = await add('Late Comer'); o.reloads = []; for (let i = 0; i < 3; i++) o.reloads.push((await b.comp(C.path)).rows.slice(0, 5)); await b.snap('adds-after-order', o);
                o.stored = sql(app, `select g.seq || ' ' || s.setting_value from genres g join genre_settings s on s.genre_id = g.genre_id and s.setting_name = 'name' where g.context_id = ${C.id} and g.enabled = 1 order by g.seq, g.genre_id`).split('\n'); return o;
            });
            await step('the upload list after that', async () => editorUpload(b, C.path, s1, 'adds-after-order'));
            await step('the two at the first place, each opened and saved unchanged in turn', async () => { const o = {}; await b.comp(C.path); const two = (await b.grid()).rows.slice(0, 2); o.before = two; for (const n of [...two, ...two]) { await b.openEdit(n); await b.save(1500); (o.after = o.after || []).push({saved: n, samePage: (await b.grid()).rows.slice(0, 3), reload: (await b.comp(C.path)).rows.slice(0, 3)}); } return o; });
        } finally { await b.close(); }
    });

    // ============================================================ exits
    const CHANGE = {
        nothing: async () => {},
        'Name typed, left with Tab': async (b, w) => { await w.nameBox().click(); await b.page.keyboard.press('Control+A'); await b.page.keyboard.type('Changed K3'); await b.page.keyboard.press('Tab'); await sleep(300); },
        'Name typed, the cursor in it': async (b, w) => { await w.nameBox().click(); await b.page.keyboard.press('Control+A'); await b.page.keyboard.type('Changed K3'); await sleep(300); },
        'a "File Type" box ticked': async (b, w) => { await w.supplementaryBox().click(); await sleep(300); },
        '"File Metadata" chosen': async (b) => { await b.page.locator('form#genreForm select[name="category"]').selectOption({label: 'Artwork'}); await sleep(300); },
    };
    await part('exits', async (step) => {
        const C = await mk('x'); const OWN = 'Own One'; const b = await open();
        try {
            await b.as(C.u.mg, C.path); await b.comp(C.path); { const w = await b.openAdd(); await w.nameBox().fill(OWN); await w.keyBox().fill('OWN-1'); await b.save(); }
            CHANGE['"Key" typed, the cursor in it'] = async (bb, w) => { await w.keyBox().click(); await bb.page.keyboard.press('Control+A'); await bb.page.keyboard.type('OTHER-KEY'); await sleep(300); };
            for (const win of ['Add a Component', 'Edit']) for (const [cn, change] of Object.entries(CHANGE)) for (const [en, exit] of Object.entries(EXIT)) await step(`${win} | ${cn} | ${en}`, async () => {
                const o = {}; await b.comp(C.path); const before = (await b.grid()).rows; const w = win === 'Edit' ? await b.openEdit(OWN) : await b.openAdd(); const was = await b.form(); b.takeAsked(); await change(b, w); const changed = await b.form();
                b.answers.confirm = 'dismiss'; await exit(b); await sleep(1500); o.asked = b.takeAsked(); o.open = await b.isOpen();
                if (o.open) { const f = await b.form(); o.keptTyped = JSON.stringify([f.names, f.boxes, f.metadata, f.key]) === JSON.stringify([changed.names, changed.boxes, changed.metadata, changed.key]); b.answers.confirm = 'accept'; await exit(b); await sleep(1500); o.askedAgain = b.takeAsked(); o.openAfterOK = await b.isOpen(); }
                b.answers.confirm = 'accept'; if (en === 'Escape' || /cursor/.test(cn)) await b.snap(`exits-${slug(win)}-${slug(cn)}-${slug(en)}`, o); if (await b.isOpen()) await b.cancel(); await sleep(2000);
                o.rowsSamePage = JSON.stringify((await b.grid()).rows) === JSON.stringify(before); b.takeAsked(); await b.page.reload(); await idle(b.page); o.atTheReload = b.takeAsked(); const g = await b.comp(C.path); o.atTheNextMove = b.takeAsked(); o.rowsReloaded = JSON.stringify([...g.rows].sort()) === JSON.stringify([...before].sort());
                if (win === 'Edit') { await b.openEdit(OWN); const f = await b.form(); o.valuesOld = JSON.stringify([f.names, f.boxes, f.metadata, f.key]) === JSON.stringify([was.names, was.boxes, was.metadata, was.key]); await b.cancel(); } return o;
            });
            for (const win of ['Add a Component', 'Edit']) for (const [cn, change] of Object.entries(CHANGE)) await step(`${win} | ${cn} | the page left with the window open`, async () => {
                const o = {}; await b.comp(C.path); const w = win === 'Edit' ? await b.openEdit(OWN) : await b.openAdd(); await change(b, w); b.takeAsked();
                b.answers.beforeunload = 'dismiss'; await b.page.reload({timeout: 5000}).catch(() => {}); await sleep(500); o.reload = b.takeAsked(); o.stayed = await b.isOpen(); b.answers.beforeunload = 'accept';
                if (!o.stayed) { await b.comp(C.path); const w2 = win === 'Edit' ? await b.openEdit(OWN) : await b.openAdd(); await change(b, w2); b.takeAsked(); } else { const f = await b.form(); o.kept = {name: f.names[0].value, key: f.key.value}; }
                await b.page.goto(b.at(C.path, '/management/settings/website')); await idle(b.page); o.otherPage = b.takeAsked(); o.rows = (await b.comp(C.path)).rows.slice(0, 3); return o;
            });
            await step('the browser\'s Back, arrived from another screen, "Name" left with Tab', async () => { const o = {}; await b.page.goto(b.at(C.path, '/management/settings/website')); await idle(b.page); await b.page.getByRole('link', {name: 'Workflow', exact: true}).first().click({timeout: 8000}).catch(async () => { await b.page.goto(b.at(C.path, '/management/settings/workflow')); }); await idle(b.page); await b.page.locator('#components-button').first().click(); await idle(b.page); const w = await b.openAdd(); await CHANGE['Name typed, left with Tab'](b, w); b.takeAsked(); await b.page.goBack({timeout: 15000}).catch((e) => { o.err = flat(e.message, 120); }); await sleep(1500); await idle(b.page); o.first = {asked: b.takeAsked(), url: b.page.url().replace(/^.*index\.php/, ''), open: await b.isOpen()}; await b.page.goBack({timeout: 15000}).catch(() => {}); await sleep(1500); await idle(b.page); o.second = {asked: b.takeAsked(), url: b.page.url().replace(/^.*index\.php/, '')}; return o; });
            await step('a side tab pressed after a silent Escape', async () => { const o = {}; await b.comp(C.path); const w = await b.openAdd(); await CHANGE['Name typed, the cursor in it'](b, w); b.takeAsked(); await EXIT.Escape(b); await sleep(1500); await b.page.locator('#metadata-button').first().click(); await idle(b.page); o.sideTab = b.takeAsked(); await b.page.locator('#components-button').first().click(); await idle(b.page); await b.openAdd(); o.nextWindow = (await b.form()).names; await b.cancel(); await b.page.goto(b.at(C.path, '/management/settings/website')); o.leaving = b.takeAsked(); return o; });
            await step('"Enter" in "Name"', async () => { const o = {}; await b.comp(C.path); const w = await b.openAdd(); await w.nameBox().fill('By Enter'); await w.nameBox().press('Enter'); await sleep(2000); await idle(b.page); o.open = await b.isOpen(); o.rows = (await b.grid()).rows.slice(0, 3); return o; });
        } finally { await b.close(); }
    });

    // ============================================================ refuse
    await part('refuse', async (step) => {
        const C = await mk('r'); const b = await open(); const page = b.page;
        const REFUSE = {
            'no name': async (w) => {},
            'name typed and emptied': async (w) => { await w.nameBox().fill('Soon gone'); await w.nameBox().press('Tab'); await w.nameBox().fill(''); await w.nameBox().press('Tab'); },
            'no name, a box ticked': async (w) => { await w.supplementaryBox().check(); },
            'Key "-bad"': async (w) => { await w.nameBox().fill('Refused K3'); await w.keyBox().fill('-bad'); },
            'Key taken': async (w) => { await w.nameBox().fill('Refused K3'); await w.keyBox().fill(MAINKEY); },
            'Name of three spaces': async (w) => { await w.nameBox().fill('   '); },
        };
        const place = () => page.evaluate(() => { const q = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return {left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom)}; }; const n = document.querySelector('.app__notifications .pkpNotification'); const f = document.querySelector('form#genreForm'); const w = f && f.closest('[role=dialog]'); const r = w && w.getBoundingClientRect(); return {notice: q('.app__notifications .pkpNotification'), window: r && {left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right)}, page: innerWidth, buttons: n && [...n.querySelectorAll('button')].map((b) => b.innerText.replace(/\s+/g, ' ').trim())}; });
        try {
            await b.as(C.u.mg, C.path); await b.comp(C.path);
            for (const [rn, fill] of Object.entries(REFUSE)) {
                await step(`${rn} | the refusal`, async () => { await b.comp(C.path); const before = (await b.grid()).rows; const w = await b.openAdd(); await fill(w); const from = Date.now(); const o = {save: await b.save(900)}; o.place = await place(); await b.snap(`refuse-${slug(rn)}`, o); o.errors = (await b.form()).errors; o.flagged = await page.evaluate(() => [...document.querySelectorAll('form#genreForm .error:not(label), form#genreForm [aria-invalid="true"]')].map((e) => e.name || e.tagName)); await sleep(6500); o.noticesLeftAlone = await b.notices(from); o.stillOpen = await b.isOpen(); o.errorsLater = (await b.form()).errors; await b.cancel(); o.rowsKept = JSON.stringify((await b.comp(C.path)).rows) === JSON.stringify(before); return o; });
                await step(`${rn} | the notice's "×"`, async () => { await b.comp(C.path); const w = await b.openAdd(); await fill(w); await b.save(700); const x = page.locator('.app__notifications .pkpNotification button'); const o = {count: await x.count()}; b.takeAsked(); for (let i = 0; i < 4 && (await x.count()); i++) { await x.first().click({timeout: 4000}).catch((e) => { o.err = flat(e.message, 140); }); await sleep(350); } o.gone = (await x.count()) === 0; o.notices = (await b.notices()).slice(-3); o.open = await b.isOpen(); o.name = ((await b.form()) || {names: [{}]}).names[0].value; o.asked = b.takeAsked(); await b.snap(`refuse-x-${slug(rn)}`, o); return o; });
                for (const [en, exit] of Object.entries(EXIT)) for (const more of ['nothing more changed', 'a box ticked after', 'Name typed after, the cursor in it']) await step(`${rn} | ${more} | ${en}`, async () => {
                    const o = {}; await b.comp(C.path); const w = await b.openAdd(); await fill(w); o.refused = (await b.save(900)).open; b.takeAsked(); if (/box/.test(more)) await w.dependentBox().click(); if (/Name/.test(more)) { await w.nameBox().click(); await page.keyboard.press('End'); await page.keyboard.type('More'); } await sleep(300);
                    b.answers.confirm = 'accept'; await exit(b); await sleep(1500); o.asked = b.takeAsked(); o.open = await b.isOpen(); if (o.open) await b.cancel(); await sleep(1500); o.rows = (await b.grid()).rows.length; await page.reload(); await idle(page); o.atTheReload = b.takeAsked(); return o;
                });
            }
            await step('a refused "Key" put right and saved', async () => { await b.comp(C.path); const w = await b.openAdd(); await REFUSE['Key "-bad"'](w); const from = Date.now(); const o = {refused: await b.save(900)}; await sleep(6000); o.firstNotices = await b.notices(from); await w.keyBox().fill('GOOD-1'); const t = Date.now(); o.saved = await b.save(1500); await b.snap('refuse-put-right', o); await sleep(7000); o.noticesAfterTheGoodSave = await b.notices(t); o.rows = (await b.grid()).rows.slice(0, 3); await page.goto(b.at(C.path, '/management/settings/website')); await idle(page); await sleep(1500); o.onTheNextPage = await b.notices(); return o; });
            await step('a refused "Key" put right at once', async () => { await b.comp(C.path); const w = await b.openAdd(); await REFUSE['Key taken'](w); await b.save(700); await w.keyBox().fill('GOOD-2'); const t = Date.now(); const o = {saved: await b.save(1500)}; await sleep(6500); o.all = await b.notices(); o.after = await b.notices(t); return o; });
            await step('a refusal left by "Cancel", then the next page and the next save elsewhere', async () => { await b.comp(C.path); const w = await b.openAdd(); await REFUSE['Key "-bad"'](w); await b.save(700); await b.cancel(); const o = {}; await page.goto(b.at(C.path, '/management/settings/website')); await idle(page); await sleep(1500); o.nextPage = await b.notices(); await b.comp(C.path); const w2 = await b.openAdd(); await w2.nameBox().fill('Plain Good'); o.nextSave = await b.save(1500); return o; });
            await step('the pointer resting on the notice', async () => { await b.comp(C.path); const w = await b.openAdd(); await REFUSE['Key "-bad"'](w); const t = Date.now(); await b.save(500); const n = await page.locator('.app__notifications .pkpNotification').first().boundingBox(); if (!n) return 'no notice'; await page.mouse.move(n.x + 40, n.y + n.height / 2); await sleep(8000); const o = {after8s: await b.notices(t), open: await b.isOpen()}; await page.mouse.move(700, 800); await sleep(6500); o.pointerAway = await b.notices(t); return o; });
            await step('in "Edit": a component of one\'s own', async () => { await b.comp(C.path); const w = await b.openAdd(); await w.nameBox().fill('Own One'); await w.keyBox().fill('OWN-1'); return b.save(1500); });
            for (const [en, exit] of Object.entries(EXIT)) for (const more of ['nothing more changed', 'a box ticked after']) await step(`in "Edit": Key "-bad" | ${more} | ${en}`, async () => {
                const o = {}; await b.comp(C.path); if (!(await b.grid()).rows.includes('Own One')) { const w0 = await b.openAdd(); await w0.nameBox().fill('Own One'); await w0.keyBox().fill('OWN-1'); await b.save(1500); } const w = await b.openEdit('Own One'); await w.nameBox().fill('Lost K3'); await w.keyBox().fill('-bad'); const sv = await b.save(900); o.refused = sv.open; o.words = sv.notices; b.takeAsked(); if (/box/.test(more)) await w.dependentBox().click(); await sleep(300);
                b.answers.confirm = 'accept'; await exit(b); await sleep(1500); o.asked = b.takeAsked(); o.open = await b.isOpen(); if (o.open) await b.cancel(); await page.reload(); await idle(page); o.atTheReload = b.takeAsked(); o.rows = (await b.comp(C.path)).rows.slice(0, 3); return o;
            });
            await step('"Edit" of an install component: Name emptied, Name of spaces', async () => { const o = {}; await b.comp(C.path); let w = await b.openEdit('Other'); await w.nameBox().fill(''); o.emptied = await b.save(1200); await b.cancel(); await b.comp(C.path); w = await b.openEdit('Other'); await w.nameBox().fill('   '); o.spaces = await b.save(1200); await b.cancel(); o.rows = (await b.comp(C.path)).rows.slice(-2); return o; });
        } finally { await b.close(); }
    });

    // ============================================================ keys
    await part('keys', async (step) => {
        const C = await mk('k', ['mg'], two); const D = await mk('q'); const b = await open(); const page = b.page; let n = 0;
        const tryKey = async (key, name = `Key try ${++n}`) => { const w = await b.openAdd(); await w.nameBox().fill(name); await w.keyBox().click(); await page.keyboard.type(key); const typed = await w.keyBox().inputValue(); const s = await b.save(1100); const o = {typed, answer: s.open ? (s.notices[0] || JSON.stringify(s.errors)) : 'saved'}; if (s.open) await b.cancel(); else { const g = sql(app, `select entry_key from genres g join genre_settings s on s.genre_id = g.genre_id and s.setting_name='name' and s.setting_value = '${name}' where g.context_id in (${C.id}, ${D.id})`); o.stored = g; } return o; };
        try {
            await b.as(C.u.mg, C.path); await b.comp(C.path, 'en');
            for (const k of ['A', '7', 'A-B_9', 'lower', 'A--B', 'A_-B', 'A__B', 'bad-', '_bad', '-bad', 'two words', 'dot.key', 'clé', 'A/B', ' PAD ', '', 'k'.repeat(31)]) await step(`Key "${k}"`, async () => tryKey(k));
            await step('a second component with no "Key"', async () => tryKey(''));
            await step('the main component\'s key in small letters', async () => tryKey(MAINKEY.toLowerCase()));
            await step('"LOWER" after "lower"', async () => tryKey('LOWER'));
            await step('"lower" again', async () => tryKey('lower'));
            await step('a deleted component\'s key', async () => { const gone = isOMP ? ['Prospectus', 'PROSPECTUS'] : ['Transcripts', 'TRANSCRIPTS']; await b.comp(C.path, 'en'); const o = {}; for (const [nm, key] of [gone, ['Key try 4', 'lower']]) { const c = await b.controls(b.row(nm)); await c.getByRole('link', {name: 'Delete', exact: true}).click(); const d = page.getByRole('dialog').last(); await d.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1500); await idle(page); o[nm] = {gone: !(await b.grid()).rows.includes(nm), again: await tryKey(key)}; } return o; });
            await step('a name\'s window saved with its own key, and with another\'s', async () => { await b.comp(C.path, 'en'); let w = await b.openEdit('Key try 3'); await w.nameBox().fill('Key try three'); const o = {own: await b.save()}; w = await b.openEdit('Key try three'); await w.keyBox().fill('A'); o.anothers = await b.save(); if (o.anothers.open) await b.cancel(); w = await b.openEdit('Key try three'); await w.keyBox().fill('NEW-KEY'); o.changed = await b.save(); w = await b.openEdit('Key try three'); o.reads = (await b.form()).key; await b.cancel(); return o; });
            await step('81 characters in "Name", 31 in "Key"', async () => { const w = await b.openAdd(); await w.nameBox().click(); await page.keyboard.type('N'.repeat(81)); await w.keyBox().click(); await page.keyboard.type('k'.repeat(31)); const o = {name: (await w.nameBox().inputValue()).length, key: (await w.keyBox().inputValue()).length}; await b.cancel(); return o; });
            await step('two languages: the boxes', async () => { const w = await b.openAdd(); const o = {atFirst: (await b.form()).names}; await w.nameBox().click(); await sleep(600); o.caretInEnglish = (await b.form()).names; await b.snap('keys-two-languages', o); await w.nameBox('fr_CA').click(); await page.keyboard.type('F'.repeat(81)); o.french = (await w.nameBox('fr_CA').inputValue()).length; o.onlyFrench = await b.save(1500); await b.snap('keys-only-french', o); await b.cancel(); return o; });
            await step('two languages: English alone; French of spaces', async () => { const o = {}; let w = await b.openAdd(); await w.nameBox().fill('English alone'); o.saved = await b.save(1500); o.inFrench = (await b.comp(C.path, 'fr_CA')).rows.filter((r) => /English alone/.test(r)); await b.comp(C.path, 'en'); w = await b.openAdd(); await w.nameBox().fill('French spaces'); await w.nameBox().click(); await w.nameBox('fr_CA').fill('   '); o.frenchSpaces = await b.save(1500); if (await b.isOpen()) await b.cancel(); o.listInFrench = (await b.comp(C.path, 'fr_CA')).rows.slice(0, 8); await b.snap('keys-french-list', o); return o; });
            await step('a name of spaces with the screens in French', async () => { await b.comp(C.path, 'fr_CA'); const w = await b.openAdd(); await w.nameBox().fill('   '); const o = await b.save(1000); await b.snap('keys-spaces-french', o); await b.cancel(); return o; });
            await step('no name with the screens in French', async () => { await b.openAdd(); const o = await b.save(1000); await b.cancel(); return o; });
            await step('the same key in another journal', async () => { await b.as(D.u.mg, D.path); await b.comp(D.path); return tryKey('A-B_9', 'Elsewhere'); });
        } finally { await b.close(); }
    });

    // ============================================================ windows (A15)
    await part('windows', async (step) => {
        const C = await mk('w', ['mg', 'au']); const b = await open(); const page = b.page; const at = (p) => b.at(C.path, p);
        const {RolesTab} = PO('RolesConfigurationPages.js'); const Users = PO('UsersManagementPages.js'); const {PluginsTab, BlockManager} = PO('CustomContentPages.js'); const Lib = PO('LibraryPages.js'); const {SectionsTab} = PO('SectionsPages.js'); const Rev = PO('ReviewSettingsPages.js');
        const roles = async () => { const t = new RolesTab(page, C.path, {stages: []}); await page.goto('about:blank'); await page.goto(at('/management/settings/access')); await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await page.locator('#roleGridContainer tr.gridRow').first().waitFor(); await idle(page); return t; };
        const library = async () => { await page.goto('about:blank'); await page.goto(at('/management/settings/workflow')); await page.getByRole('tab', {name: /Library$/}).first().click(); await idle(page); await page.locator('.pkp_controllers_grid .header').filter({visible: true}).first().waitFor(); await sleep(500); };
        const blocks = async () => { const t = new PluginsTab(page, C.path); await t.goto(); if (!(await t.enabledBox('customblockmanagerplugin').isChecked())) { await t.enable('customblockmanagerplugin'); await t.goto(); } return t.openBlockManager(); };
        const sections = async () => { const t = new SectionsTab(page, C.path, isOMP ? {tab: 'Series', addLabel: 'Add Series'} : {}); await page.goto('about:blank'); await t.goto(); return t; };
        const reviews = async () => { const p = new Rev.ReviewSettingsPage(page, C.path); await page.goto('about:blank'); await p.goto('Review Forms'); await idle(page); return p.forms; };
        const gridRow = (n) => page.locator('tr.gridRow').filter({visible: true}).filter({hasText: n}).first();
        const WIN = {
            'Create New Role': {form: 'form#userGroupForm', box: 'input[name="name[en]"]', open: async () => (await roles()).openCreate()},
            'a role\'s "Edit"': {form: 'form#userGroupForm', box: 'input[name="name[en]"]', open: async () => { await roles(); const c = await b.controls(gridRow(isOPS ? 'Moderator' : 'Copyeditor')); await c.getByRole('link', {name: 'Edit', exact: true}).click(); await page.locator('form#userGroupForm select[name="roleId"]').waitFor({state: 'attached'}); }},
            '"Disable User"': {form: 'form#userDisableForm', box: 'textarea', open: async () => { const u = new Users.UsersListPage(page, C.path); await page.goto('about:blank'); await u.goto(); const r = u.rows().filter({hasText: 'Kay Author'}).first(); await u.openMenu(r); const names = (await u.menuItems.allInnerTexts()).map((x) => flat(x)); await page.getByRole('menuitem', {name: /^Disable/}).first().click(); return names; }},
            'the library\'s "Add a file"': {form: 'form#uploadForm', box: 'input[name="libraryFileName[en]"]', open: async () => { await library(); await page.getByRole('link', {name: 'Add a file', exact: true}).filter({visible: true}).first().click(); }},
            'a library file\'s "Edit"': {form: 'form#uploadForm', box: 'input[name="libraryFileName[en]"]', open: async () => { await library(); const row = gridRow('K3 library file'); if (!(await row.count())) { await page.getByRole('link', {name: 'Add a file', exact: true}).filter({visible: true}).first().click(); const w = new Lib.LibraryFileWindow(page, 'Add a file'); await w.expectOpen(); await w.typeName('K3 library file'); await w.leaveName(); const ty = (await w.typeOptions()).filter(Boolean); await w.chooseType(ty[ty.length - 1]); await w.upload(path.join(FILES, 'replacement.pdf')); await w.form().locator('button.submitFormButton').click(); await sleep(2500); await library(); } const c = await b.controls(gridRow('K3 library file')); await c.getByRole('link', {name: 'Edit', exact: true}).click(); }},
            '"Add Block"': {form: 'form#customBlockForm', box: 'input[name="blockTitle[en]"]', open: async () => { const m = await blocks(); await m.addBlock(); }},
            [isOMP ? 'a series\' "Edit"' : 'a section\'s "Edit"']: {form: isOMP ? 'form#seriesForm' : 'form#sectionForm', box: 'input[name="title[en]"]', open: async () => { const t = await sections(); if (isOMP && !(await page.locator('#seriesGridContainer tr.gridRow').count())) { const w = await t.openAdd(); await w.box('title[en]').fill('K3 Series'); await w.box('path').fill('k3series'); await w.form().getByRole('button', {name: 'Save', exact: true}).click(); await sleep(2000); await sections(); } const c = await b.controls(page.locator('#sectionsGridContainer tr.gridRow, #seriesGridContainer tr.gridRow').first()); await c.getByRole('link', {name: 'Edit', exact: true}).click(); }},
            ...(isOPS ? {} : {
                '"Create Review Form"': {form: 'form#reviewFormForm', box: 'input[name="title[en]"]', open: async () => (await reviews()).openCreateForm()},
                'a saved review form\'s "Edit"': {form: 'form#reviewFormForm', box: 'input[name="title[en]"]', open: async () => { const f = await reviews(); if (!(await gridRow('K3 form').count())) { await f.createForm('K3 form'); await reviews(); } const c = await b.controls(gridRow('K3 form')); await c.getByRole('link', {name: 'Edit', exact: true}).click(); await f.windowTab('Review Form').waitFor(); await idle(page); await f.openWindowTab('Review Form'); }},
                '"Create New Item"': {form: 'form#reviewFormElementForm', rich: true, open: async () => { const f = await reviews(); if (!(await gridRow('K3 form').count())) { await f.createForm('K3 form'); await reviews(); } const c = await b.controls(gridRow('K3 form')); await c.getByRole('link', {name: 'Edit', exact: true}).click(); await f.windowTab('Form Items').waitFor(); await idle(page); await f.openWindowTab('Form Items'); await f.openCreateItem(); }},
            }),
        };
        // Administration › the journal's "Settings wizard" › "Users", as the Site Administrator: the last one, the sign-in stays his
        WIN['"Edit User"'] = {form: 'form#userDetailsForm', box: 'input[name="givenName[en]"]', open: async () => { if (!WIN.admin) { await b.as('admin'); Object.defineProperty(WIN, 'admin', {value: true}); } await page.goto('about:blank'); await page.goto(app.url(`/index.php/index/en/admin/wizard/${C.id}`)); await idle(page); const h = new Users.HostedContextsPage(page, {hostedLabel: ''}); const g = await h.openWizardTab('Users'); await g.chooseAction(C.u.au, 'Edit User'); }};
        try {
            await b.as(C.u.mg, C.path);
            for (const [wn, W] of Object.entries(WIN).filter(([n]) => !process.env.WINDOW || n.includes(process.env.WINDOW))) for (const [cn, left] of [['the cursor in the box', false], ['left with Tab', true]]) for (const way of ['Escape', 'the dimmed page', 'the back arrow']) await step(`${wn} | ${cn} | ${way}`, async () => {
                const o = {opened: await W.open()}; if (typeof o.opened !== 'object' || !Array.isArray(o.opened)) delete o.opened;
                const form = page.locator(W.form).filter({visible: true}).first(); await form.waitFor(); await idle(page); await sleep(1200);
                const box = W.rich ? form.frameLocator('iframe').first().locator('body') : form.locator(W.box).first(); if (!(await box.count()) || !(await box.isVisible())) { o.noPlainBox = await form.locator('input, textarea, select').evaluateAll((l) => l.filter((e) => e.type !== 'hidden').map((e) => `${e.tagName} ${e.name} ${!!e.getClientRects().length}`)); return o; }
                o.title = flat(await page.getByRole('dialog').filter({has: page.locator(W.form)}).last().locator('h1').first().innerText().catch(() => null), 80); await box.click(); await page.keyboard.press('End'); await page.keyboard.type(' typed'); if (left) await page.keyboard.press('Tab'); await sleep(400); if (W.rich) o.typed = flat(await box.innerText(), 60); o.focus = await page.evaluate(() => { const e = document.activeElement; return `${e.tagName} ${e.name || e.id || ''}`; }); b.takeAsked();
                b.answers.confirm = 'dismiss'; if (way === 'Escape') await page.keyboard.press('Escape'); else if (way === 'the dimmed page') await page.mouse.click(25, 450); else await page.getByRole('dialog').filter({has: page.locator(W.form)}).last().getByRole('button', {name: 'Close', exact: true}).first().click();
                await sleep(1500); o.asked = b.takeAsked(); o.open = await form.isVisible().catch(() => false); if (!left && way === 'Escape') await b.snap(`windows-${slug(wn)}`, o); b.answers.confirm = 'accept'; if (o.open) { await form.getByRole('link', {name: 'Cancel', exact: true}).first().click().catch(() => {}); await sleep(1000); } await sleep(1500); b.takeAsked(); await page.reload(); await idle(page); o.atTheReload = b.takeAsked(); return o;
            });
        } finally { await b.close(); }
    });

    // ============================================================ notices (retired A13)
    await part('notices', async (step) => {
        const C = await mk('n', ['mg', 'au']); const s = await app.api.createSubmission({tag: `${C.path}n`.slice(0, 32), context: C.path, submitter: C.u.au, title: 'K3 notices Quokkery', ...(isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]})});
        const b = await open(); const page = b.page; const {ParticipantsPanel} = PO('StageParticipantsPages.js'); const x = () => page.locator('.app__notifications .pkpNotification button').first();
        const wfOpen = async () => ({workflow: await page.locator('[data-cy="sidemodal-header"]').filter({hasText: 'Quokkery'}).first().isVisible().catch(() => false), url: page.url().replace(/^.*index\.php/, '').slice(0, 160)});
        try {
            await b.as(C.u.mg, C.path); const p = new ParticipantsPanel(page, C.path); const who = 'Kay Author'; await p.goto(s.submissionId, {menuKey: isOPS ? 'workflow_5' : 'workflow_1'}); await idle(page);
            await step('an empty "Notify": the notice\'s "×"', async () => { const n = await p.openNotify(who); await idle(page); const t = Date.now(); await n.pressNotify(); await sleep(700); const o = {notices: (await b.notices(t)).map((y) => y.text), shown: await x().count()}; if (o.shown) await x().click({timeout: 4000}).catch((e) => { o.err = flat(e.message, 140); }); await sleep(700); o.after = await b.notices(t); o.window = await n.notifyButton().isVisible().catch(() => false); Object.assign(o, await wfOpen()); await b.snap('notices-refused', o); return o; });
            await step('a sent "Notify": the notice\'s "×" over the workflow', async () => { await p.goto(s.submissionId, {menuKey: isOPS ? 'workflow_5' : 'workflow_1'}); await idle(page); const n = await p.openNotify(who); await idle(page); await n.typeMessage('K3 says hello'); const t = Date.now(); await n.pressNotify(); await page.waitForFunction((a) => (window.__nt || []).some((y) => y.at >= a), t, {timeout: 8000}).catch(() => {}); await sleep(600); const o = {notices: (await b.notices(t)).map((y) => y.text), shown: await x().count(), window: await n.notifyButton().isVisible().catch(() => false)}; await b.snap('notices-sent', o); if (o.shown) await x().click({timeout: 4000}).catch((e) => { o.err = flat(e.message, 140); }); await sleep(1000); o.after = await b.notices(t); Object.assign(o, await wfOpen()); await b.snap('notices-sent-closed', o); return o; });
            await step('"Notify" again after a window has closed: the refusal\'s "×"', async () => { const n = await p.openNotify(who); await idle(page); const t = Date.now(); await n.pressNotify(); await sleep(700); const o = {shown: await x().count()}; if (o.shown) await x().click({timeout: 4000}).catch((e) => { o.err = flat(e.message, 140); }); await sleep(900); o.after = await b.notices(t); o.window = await n.notifyButton().isVisible().catch(() => false); Object.assign(o, await wfOpen()); await b.snap('notices-again', o); return o; });
        } finally { await b.close(); }
    });

    // ============================================================ galley (A4)
    await part('galley', async (step) => {
        const C = await mk('y', ['mg', 'au']); const s = await app.api.createSubmission({tag: `${C.path}y`.slice(0, 32), context: C.path, submitter: C.u.au, title: 'K3 galley Quokkery', ...(isOPS ? {} : {files: [{file: 'article.pdf'}], decisions: ['skipExternalReview', 'sendToProduction']})});
        const b = await open(); const page = b.page; const DEP = isOMP ? 'Image' : 'Multimedia';
        const offered = async (label) => {
            const o = {}; await page.goto('about:blank'); await page.goto(b.at(C.path, `/dashboard/editorial?workflowSubmissionId=${s.submissionId}`)); await idle(page); await page.locator('[data-cy="sidemodal-header"]').first().waitFor(); await idle(page); await sleep(1000);
            if (isOMP) return editorUpload(b, C.path, s, label);
            await page.getByRole('link', {name: 'Galleys', exact: true}).or(page.getByRole('button', {name: 'Galleys', exact: true})).first().click(); await idle(page); await sleep(1500); await page.getByRole('button', {name: /^Add galley$/i}).first().click(); await page.locator('input[name="label"]').last().waitFor(); await idle(page); await sleep(500);
            await page.locator('input[name="label"]').last().fill(`G${Date.now() % 1000}`); await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).first().click(); const sel = page.locator('div[id^="fileUploadWizard"] select[id^="genreId"]').last(); await sel.waitFor({state: 'attached'}); await idle(page); await sleep(500); o.offered = await sel.evaluate((x) => [...x.options].map((y) => y.text.trim())); await b.snap(label, o); return o;
        };
        try {
            await b.as(C.u.mg, C.path);
            await step('as it arrives', async () => offered('galley-install'));
            await step(`"${DEP}" with "dependent" unticked`, async () => { await b.comp(C.path); const w = await b.openEdit(DEP); await w.dependentBox().uncheck(); const o = {save: (await b.save()).open}; return {...o, ...(await offered('galley-unticked'))}; });
            await step(`"${DEP}" with "supplementary" unticked, "dependent" ticked again`, async () => { await b.comp(C.path); const w = await b.openEdit(DEP); await w.dependentBox().check(); if (await w.supplementaryBox().isChecked()) await w.supplementaryBox().uncheck(); const o = {save: (await b.save()).open}; return {...o, ...(await offered('galley-dependent-alone'))}; });
        } finally { await b.close(); }
    });

    // ============================================================ about (OMP3)
    await part('about', async (step) => {
        const shut = isOMP ? {series: [{path: 'only', title: 'K3 Only', editorRestricted: true}]} : {sections: [{abbrev: 'ONL', title: 'K3 Only', ...(isOPS ? {path: 'only'} : {}), editorRestricted: true}]};
        const ctx = {'no series': await mk('b0', ['mg', 'au']), closed: await mk('b1', ['mg', 'au'], shut), disabled: await mk('b2', ['mg', 'au'], {disableSubmissions: true})};
        const b = await open(); const page = b.page;
        try { for (const [cn, C] of Object.entries(ctx)) for (const who of ['visitor', 'au', 'mg']) await step(`${cn} | ${who}`, async () => { if (who === 'visitor') await signOut(page).catch(() => {}); else await b.as(C.u[who], C.path); await page.goto(b.at(C.path, '/about/submissions')); await idle(page); const o = {notice: flat(await page.locator('.cmp_notification').first().innerText().catch(() => null)), links: await page.locator('.cmp_notification a').allInnerTexts()}; await b.snap(`about-${slug(cn)}-${who}`, o); return o; }); } finally { await b.close(); }
    });

    // ============================================================ tongues (A8), on a copy
    await part('tongues', async (step) => {
        const C = await mk('t', ['mg'], {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en']}}); const own = await ownServer(app); await give(); free = true;
        try {
            const tables = {ojs: ['journal_settings', 'journal_id'], omp: ['press_settings', 'press_id'], ops: ['server_settings', 'server_id']}[app.name]; const langs = JSON.stringify(['en', 'fr_CA', 'es', 'de']);
            sql(own.app, `update site set supported_locales = '${langs}', installed_locales = '${langs}'`); sql(own.app, `update ${tables[0]} set setting_value = '${langs}' where ${tables[1]} = ${C.id} and setting_name = 'supportedLocales'`);
            const m = await launch(own.app); const page = m.page; page.setDefaultTimeout(T); try { await signIn(page, C.u.mg, {contextPath: C.path}); await idle(page);
                for (const l of ['en', 'fr_CA', 'es', 'de']) await step(l, async () => { await page.goto('about:blank'); await page.goto(own.app.url(`/index.php/${C.path}/${l}/management/settings/workflow`)); await idle(page); await page.locator('#components-button').first().click(); await page.locator('[id^="component-grid-settings-genre"] .header a[id*="addGenre"]').first().waitFor(); await idle(page); await page.locator('[id^="component-grid-settings-genre"] .header a[id*="addGenre"]').first().click(); await page.locator('form#genreForm input[name="key"]').waitFor(); await idle(page); await sleep(400); const s = await screen(page); record(`tongues-${l}`, s); await shot(page, `tongues-${l}`, {viewport: true}).catch(() => {}); return {title: flat(await page.locator('form#genreForm').evaluate((f) => f.closest('[role=dialog]').querySelector('h1').innerText)), key: await page.locator('form#genreForm input[name="key"]').evaluate((e) => e.closest('.section').innerText.replace(/\s+/g, ' ').trim()), form: flat(await page.locator('form#genreForm').innerText(), 1500)}; });
            } finally { await m.close(); }
        } finally { await own.close(); }
    });

    await give();
});
