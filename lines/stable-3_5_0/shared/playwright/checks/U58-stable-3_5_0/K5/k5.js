// U58 on stable-3_5_0, claim check, chunk K5: Settings › Workflow › "Submission" › "Components": deleting, "Restore Defaults", "Order",
// what a component's settings decide; "Author Screening" {OPS}; the programming interface; the side effects.
// Spec: lines/stable-3_5_0/docs/specs/U58-submission-intake-configuration.md, Rules 17 to 21 and 28, the last Actors row, Side effects,
// Settings bullet 6; register A3, A12, OPS2, retired A2; notes v12, v13, v14, td6, td7, td8. Records only; the reader judges.
//
// Run twice per app (PROBE_RUN=s1, then s2), one app per process. The script takes the app's shared lock itself and gives it up
// between steps every HOLD seconds, so it is never run under bin/app-lock.sh:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U58-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U58-stable-3_5_0/K5/k5.js
// PART= a comma list (default all, in this order; each part seeds its own scratch contexts, tag u58vk5…):
//   del       Rules 17, 17b, 17c, A2, A3: the "Delete" window and its ways out; two install components and an added one deleted; every
//             place that offers components before, after, and after "Restore Defaults"; the keys of the deleted ones
//   inuse     Rule 17a, A12: the refusal and every way out of the window after it; a draft's file, a declined submission's; what frees a component
//   restore   Rule 18: names, boxes, choices, keys and places in two languages, before and after; an added component that was ordered
//   order     Rule 19: the mode, its buttons, "Done", "Cancel ordering", leaving with the order not kept; the upload lists' order
//   few       the ends of the list: two components, one, none, and the wizard then; the required component deleted
//   many      the other end: more components than "Items per page"
//   decide    Rule 20: each setting on a component of the journal's own, both ends, where it lands
//   stale     a component deleted while an upload window that offers it stands open
//   roles     delete, order and restore as the other manager-level roles and the Site Administrator
//   screening Rule 21, OPS2: the side tabs, the typed address, the installed plugins
//   api       Rule 28: the typed address as every role and signed out
//   side      Side effects: mail, notifications, tasks, log lines around every save on these tabs
// STEP= a part of a step's name runs the steps that carry it and no other. No other script is needed. Never in CI.
const fs = require('fs');
const path = require('path');
const {spawn} = require('child_process');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql} = require('../../../probe');

const ALL = ['del', 'inuse', 'restore', 'order', 'few', 'many', 'decide', 'stale', 'roles', 'screening', 'api', 'side'];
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
        const t = tag(`u58vk5${prefix}`);
        const r = await app.api.createContext({tag: t, ...spec, context: {name: `K5 ${prefix} ${t}`, acronym: 'KFI', contactName: 'K5 Contact', contactEmail: `${t}pc@mail.test`, ...(spec.context || {})}, users: keys.map((k) => ({username: `${t}${k}`, roles: [ROLE[k]], givenName: 'Kay', familyName: ROLE[k].replace(/^./, (c) => c.toUpperCase())}))});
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
            try { out[k] = await f(); } catch (e) { out[k] = {FAILED: flat(e.stack || e, 500)}; console.log(`[k5 ${name} › ${k} FAILED]`, flat(e.message, 220)); }
            put(); await breathe(); return out[k];
        };
        try { await fn(step, out); } catch (e) { out.FAILED = flat(e.stack || e, 700); console.log(`[k5 ${name} FAILED]`, flat(e.message, 300)); }
        out.seconds = Math.round((Date.now() - t0) / 1000); put();
        console.log(`[k5 ${new Date().toISOString().slice(11, 19)} ${app.name}] ${name}: ${Object.keys(out).length} facts, ${Object.values(out).filter((v) => v && v.FAILED).length} died, ${out.seconds} s`);
    };
    /** A context made on "Create Journal" ("Create Press", "Create Server") by the Site Administrator, its languages ticked there. */
    const makeOnScreen = async (b, langs = ['en']) => {
        const {ContextFormWindow} = PO('HostedJournalsPages.js'); const s = tag('u58vk5m');
        await b.as('admin'); await b.page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(b.page);
        await b.page.locator('#contextGridContainer .header a[id*="createContext"]').first().click();
        const w = new ContextFormWindow(b.page, {heading: `Create ${NOUN}`}); await w.ready(); await idle(b.page);
        await w.type(w.title(), `Made on screen ${s}`); await w.type(w.initials(), 'MOS'); if (await w.abbreviation().count()) await w.type(w.abbreviation(), 'MOS');
        for (const l of langs) await w.setBox(w.languageBox(l), true);
        if (await w.primaryChoice('en').count()) await w.primaryChoice('en').check().catch(() => {});
        await w.country.selectOption({label: 'Canada'}); await w.type(w.contactName, 'Pat Principal'); await w.type(w.contactEmail, `${s}@mail.test`); await w.type(w.path, s); await w.setBox(w.enableBox, true);
        const r = await w.pressSave(); await sleep(2500); note(`K5 [${app.name}]: scratch context ${s} made on "Create ${NOUN}"`);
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

    const editorUpload = async (b, ctx, s, label) => {
        const page = b.page; const wiz = page.getByRole('dialog').filter({has: page.locator('div[id^="fileUploadWizard"]')}).last(); const o = {};
        await page.goto('about:blank');
        await page.goto(b.at(ctx, `/dashboard/editorial?workflowSubmissionId=${s.submissionId}${isOPS ? '' : '&workflowMenuKey=workflow_1'}`)); await idle(page); await page.locator('[data-cy="sidemodal-header"]').first().waitFor(); await idle(page); await sleep(1200);
        if (isOPS) {
            await page.getByRole('link', {name: 'Galleys', exact: true}).or(page.getByRole('button', {name: 'Galleys', exact: true})).first().click(); await idle(page); await sleep(1500);
            await page.getByRole('button', {name: /^Add galley$/i}).first().click(); await idle(page); await page.locator('input[name="label"]').last().waitFor(); await sleep(500); await page.locator('input[name="label"]').last().fill(`K5 ${Date.now() % 1000}`); await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).first().click(); await idle(page);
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
            o.rows = flat(await page.locator('.pkpStep:visible, .submissionWizard').last().innerText(), 900); await page.getByRole('link', {name: 'Add File', exact: true}).filter({visible: true}).first().click(); await page.locator('input[name="label"]').last().waitFor(); await idle(page); await page.locator('input[name="label"]').last().fill('K5 by author'); await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).first().click(); await idle(page);
            const wiz = page.getByRole('dialog').filter({has: page.locator('div[id^="fileUploadWizard"]')}).last(); await wiz.locator('select[id^="genreId"]').first().waitFor({state: 'attached'}); o.offered = await wiz.locator('select[id^="genreId"]').first().evaluate((x) => [...x.options].map((y) => y.text.trim()));
        } else {
            const [ch] = await Promise.all([page.waitForEvent('filechooser'), add.first().click()]); await ch.setFiles(path.join(FILES, 'notes.md')); await page.getByText('What kind of file is this?').first().waitFor().catch(() => {}); await idle(page); await sleep(800);
            o.rows = (await page.locator('.listPanel__item--submissionFile').allInnerTexts()).map((x) => flat(x, 500)); o.buttons = (await page.locator('.listPanel__item--submissionFile').last().locator('button').allInnerTexts()).map((x) => flat(x));
            const other = page.locator('.listPanel__item--submissionFile').last().getByRole('button', {name: 'Other', exact: true}); if (await other.count()) { await other.click(); await sleep(1200); await idle(page); const d = page.getByRole('dialog').last(); o.more = flat(await d.innerText().catch(() => null), 900); }
        }
        await b.snap(`${label}-author`, o); return o;
    };

    // ---- K5's own tools --------------------------------------------------------------------------------------------------
    const {WorkflowPage} = PO('WorkflowPage.js'); const {FileList, UploadWizard, EditFileWindow} = PO('SubmissionFilesPages.js'); const {GalleyManager} = PO('GalleysPages.js');
    const INSTALL = isOMP ? ['Appendix', 'Bibliography', 'Book Manuscript', 'Chapter Manuscript', 'Glossary', 'Index', 'Preface', 'Prospectus', 'Table', 'Figure', 'Photo', 'Illustration', 'Image', 'HTML Stylesheet', 'Other']
        : [MAIN, 'Research Instrument', 'Research Materials', 'Research Results', 'Transcripts', 'Data Analysis', 'Data Set', 'Source Texts', 'Multimedia', 'Image', 'HTML Stylesheet', 'Other'];
    const INUSE = isOMP ? 'Index' : 'Data Set', GONE = isOMP ? 'Prospectus' : 'Transcripts', GONEKEY = GONE.toUpperCase(), DEP = isOMP ? 'HTML Stylesheet' : 'Multimedia';
    const DRAFTS = isOMP ? 'Preface' : 'Source Texts', DECL = isOMP ? 'Bibliography' : 'Data Analysis';
    const MAINFILE = isOPS ? 'preprint.pdf' : 'article.pdf', HTMLFILE = isOPS ? 'preprint.html' : 'article.html', GALLEYWIN = 'Upload a File Ready for Publication';
    const managers = isOPS ? ['mg'] : ['mg', 'ed', 'pe'];
    const seed = async (C, k, spec = {}) => { const s = await app.api.createSubmission({tag: `${C.path}${k}`.slice(0, 32), context: C.path, submitter: C.u.au, title: `K5 ${k} Quokkery`, ...spec}); s.title = `K5 ${k} Quokkery`; return s; };
    /** The small window on top ("Delete", "Confirm"): its words, each button, whether the spinner turns. */
    const DLG = () => {
        const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const d = [...document.querySelectorAll('[data-cy="dialog"]')].filter((e) => e.getClientRects().length).pop(); if (!d) return null;
        return {text: f(d.innerText), title: f((d.querySelector('h1, h2, [id*="title"]') || {}).innerText), buttons: [...d.querySelectorAll('button')].map((x) => `${f(x.innerText) || x.getAttribute('aria-label')}: ${x.disabled ? 'disabled' : 'can be pressed'} (${['color', 'backgroundColor', 'borderColor', 'opacity', 'cursor'].map((p) => getComputedStyle(x)[p]).join(' | ')})`),
            spinner: [...d.querySelectorAll('.pkpSpinner, [class*="pinner"]')].some((e) => e.getClientRects().length), focus: f((document.activeElement || {}).innerText).slice(0, 40)};
    };
    const dlg = (b) => b.page.evaluate(DLG);
    const ctl = async (b, n) => { const r = b.row(n); const c = r.locator('xpath=following-sibling::tr[1]'); if (!(await c.locator('a:visible').count())) await r.locator('a.show_extras').click(); await c.locator('a:visible').first().waitFor(); await sleep(250); return c; };
    const ask = async (b, n) => { await (await ctl(b, n)).getByRole('link', {name: 'Delete', exact: true}).click(); await b.page.locator('[data-cy="dialog"]').first().waitFor(); await sleep(450); return dlg(b); };
    const askRestore = async (b) => { await b.page.locator('[id^="component-grid-settings-genre"] .header a[id*="restoreGenres"]').first().click(); await b.page.locator('[data-cy="dialog"]').first().waitFor(); await sleep(450); return dlg(b); };
    const inDlg = (b, n) => b.page.locator('[data-cy="dialog"]').last().getByRole('button', {name: n, exact: true});
    /** "OK" in the small window, and everything that came of it. */
    const ok = async (b, settle = 1500) => { const from = Date.now(); b.saves.length = 0; b.takeAsked(); await inDlg(b, 'OK').click(); await sleep(settle); await idle(b.page); return {asked: b.takeAsked(), sent: [...b.saves], notices: (await b.notices(from)).map((n) => n.text), window: await dlg(b), rows: ((await b.grid()) || {}).rows}; };
    const del = async (b, n) => { const question = await ask(b, n); return {question, ...(await ok(b))}; };
    const restoreAll = async (b) => { const question = await askRestore(b); return {question, ...(await ok(b, 2200))}; };
    /** A mouse press at the middle of a button, grayed out or not. */
    const mouseOn = async (b, n) => { const x = await inDlg(b, n).boundingBox(); await b.page.mouse.click(x.x + x.width / 2, x.y + x.height / 2); };
    const WAYS = {Cancel: async (b) => mouseOn(b, 'Cancel'), Escape: async (b) => b.page.keyboard.press('Escape'), 'beside the window': async (b) => b.page.mouse.click(25, 450)};
    const addOne = async (b, n, o = {}) => {
        const w = await b.openAdd(); await w.nameBox().fill(n); if (o.fr) { await w.nameBox().click(); const fr = b.page.locator('form#genreForm input[name="name[fr_CA]"]'); await fr.waitFor({state: 'visible'}).catch(() => {}); await fr.fill(o.fr); }
        if (o.dep) await w.dependentBox().check(); if (o.sup) await w.supplementaryBox().check(); if (o.meta) await b.page.locator('form#genreForm select[name="category"]').selectOption({label: o.meta});
        if (o.req) await b.page.locator('form#genreForm').getByRole('radio', {name: /^Yes, require/}).check(); if (o.key) await w.keyBox().fill(o.key);
        const r = await b.save(1700); return {...r, rows: ((await b.grid()) || {}).rows};
    };
    const change = async (b, n, f) => { await b.comp(b.ctx); const w = await b.openEdit(n); await f(w); return b.save(1700); };
    const options = async (w) => w.locator('select[id^="genreId"]').first().evaluate((x) => [...x.options].map((y) => y.text.trim()));
    const wf = async (b, s, {author = false, key = null} = {}) => { const f = new WorkflowPage(b.page, b.ctx, isOPS ? {labels: {publicationGroup: 'Preprint'}} : {}); await b.page.goto('about:blank'); if (author) await f.gotoAuthor(s.submissionId, {menuKey: key}); else await f.gotoEditorial(s.submissionId, {menuKey: key}); await idle(b.page); await sleep(900); return f; };
    /** "Add galley", its label saved, and the upload wizard's list. */
    const galleyList = async (b, s, label) => { const f = await wf(b, s); const g = new GalleyManager(b.page, f); await g.openPage(); const w = await g.openCreate(); await w.type(w.labelBox(), `G${Date.now() % 10000}`); await w.save(); const z = new UploadWizard(b.page, GALLEYWIN); await z.expectOpen(); const offered = await options(z.dialog()); await b.snap(`${label}-galley`, {offered}); return offered; };
    /** What "Upload File" under "Dependent Files" offers: an HTML file's "Edit" {OJS OMP}, an HTML galley's {OPS}. */
    const dependentList = async (b, s, label) => {
        const o = {}; const z = new UploadWizard(b.page, 'Upload a Dependent File');
        if (isOPS) { const f = await wf(b, s); const g = new GalleyManager(b.page, f); await g.openPage(); const w = await g.openEdit('HTML'); await w.expectDependentFiles(); await idle(b.page); await w.dependentUploadLink().click(); }
        else { const f = await wf(b, s, {key: 'workflow_1'}); const l = new FileList(b.page, f, 'Submission Files'); const r = l.row(HTMLFILE); await r.waitFor(); o.menu = await l.menuEntries(r); await sleep(400); await l.choose(r, 'Edit'); const e = new EditFileWindow(b.page); await e.expectOpen(); await idle(b.page); o.editWindow = flat(await e.dialog().innerText(), 900); o.editHasComponent = await e.dialog().locator('select[name="genreId"], select[id^="genreId"], input[name="genreId"]').count(); await e.dependentUploadLink().click(); }
        await z.expectOpen(); o.offered = await options(z.dialog()); await b.snap(`${label}-dependent`, o); return o;
    };
    const offers = async (b, C, S, label) => {
        const o = {}; const t = async (k, f) => { try { o[k] = await f(); } catch (e) { o[k] = {FAILED: flat(e.message, 200)}; console.log(`[k5 ${label} ${k} FAILED]`, flat(e.message, 160)); } await breathe(); };
        await t('editor', async () => (await editorUpload(b, C.path, S.sent, label)).offered); await t('dependent', async () => dependentList(b, S.sent, label)); if (isOJS) await t('galley', async () => galleyList(b, S.prod, label));
        await b.as(C.u.au, C.path); await t('author', async () => authorUpload(b, C.path, S.draft, label)); await b.as(C.u.mg, C.path); return o;
    };
    const threeSubs = async (C) => ({
        sent: await seed(C, 'sn', isOPS ? {galleys: [{label: 'PDF', file: MAINFILE}, {label: 'HTML', file: HTMLFILE}]} : {files: [{file: MAINFILE}, {file: HTMLFILE}]}),
        draft: await seed(C, 'dr', {submitted: false, ...(isOPS ? {galleys: [{label: 'PDF', file: MAINFILE}]} : {files: [{file: MAINFILE}]})}),
        ...(isOJS ? {prod: await seed(C, 'pr', {files: [{file: MAINFILE}], decisions: ['skipExternalReview', 'sendToProduction']})} : {}),
    });
    /** The author's draft opened and taken to "Upload Files". */
    const toFiles = async (b, C, s) => { const page = b.page; await page.goto('about:blank'); await page.goto(b.at(C.path, `/submission?id=${s.submissionId}`)); await idle(page); await page.locator('.submissionWizard, .pkpSteps').first().waitFor(); await sleep(1200); const there = page.getByRole('button', {name: 'Add File', exact: true}).or(page.getByRole('link', {name: 'Add File', exact: true})).filter({visible: true}); for (let i = 0; i < 4 && !(await there.count()); i++) { await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}).click(); await sleep(1500); await idle(page); } await there.first().waitFor(); };
    const drag = async (b, from, to, where = 'above') => {
        await b.page.locator('[id^="component-grid-settings-genre"]').first().evaluate((g) => g.scrollIntoView({block: 'start'})); await sleep(200);
        const s = await b.row(from).boundingBox(), t = await b.row(to).boundingBox(); const y = where === 'above' ? t.y + 3 : t.y + t.height - 3; const m = b.page.mouse;
        await m.move(s.x + 40, s.y + s.height / 2); await m.down(); await m.move(s.x + 40, s.y + s.height / 2 + (y > s.y ? 6 : -6), {steps: 5}); await m.move(s.x + 40, y, {steps: 25}); await sleep(300); await m.up(); await sleep(700); return (await b.grid()).rows;
    };
    const gridLink = (b, n) => b.page.locator('[id^="component-grid-settings-genre"]').filter({visible: true}).first().getByRole('link', {name: n, exact: true});
    /** The list while ordering: the links that show, grayed or not, and what each row has. */
    const MODE = () => { const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const g = [...document.querySelectorAll('[id^="component-grid-settings-genre"]')].find((e) => e.getClientRects().length); if (!g) return null; const v = (e) => e.getClientRects().length > 0;
        const r = [...g.querySelectorAll('tbody tr.gridRow')]; return {links: [...g.querySelectorAll('a')].filter((a) => v(a) && !a.closest('tr.gridRow')).map((a) => `${f(a.innerText)}${/disabled|ui-state-disabled/.test(a.className) ? ' (disabled class)' : ''}`), rowsWithArrow: r.filter((x) => [...x.querySelectorAll('a.show_extras')].some(v)).length, rowsWithHandle: r.filter((x) => [...x.querySelectorAll('.pkp_linkaction_moveItem')].some(v)).length, cursor: r[0] && getComputedStyle(r[0]).cursor, rows: r.length}; };
    const mode = (b) => b.page.evaluate(MODE);
    const startOrder = async (b) => { await gridLink(b, 'Order').click(); await gridLink(b, 'Done').waitFor(); await sleep(400); };
    const finish = async (b, n) => { b.saves.length = 0; const from = Date.now(); b.takeAsked(); await gridLink(b, n).click(); await sleep(1500); await idle(b.page); return {rows: (await b.grid()).rows, sent: [...b.saves], asked: b.takeAsked(), notices: (await b.notices(from)).map((x) => x.text), mode: await mode(b)}; };
    /** The author's wizard taken to "Review": what it says of files, and "Submit". */
    const review = async (b, C, s, label) => {
        const page = b.page; await b.as(C.u.au, C.path);
        try {
            await page.goto('about:blank'); await page.goto(b.at(C.path, `/submission?id=${s.submissionId}`)); await idle(page); await page.locator('.submissionWizard, .pkpSteps').first().waitFor(); await sleep(1000);
            const foot = page.locator('.submissionWizard__footer'); const submit = foot.getByRole('button', {name: 'Submit', exact: true});
            for (let i = 0; i < 9 && !(await submit.count()); i++) { await foot.getByRole('button', {name: 'Continue', exact: true}).click(); await sleep(1500); await idle(page); }
            await submit.waitFor(); await idle(page); await sleep(2000); const t = flat(await page.locator('.submissionWizard').last().innerText(), 9000);
            const o = {says: t.match(/(You must upload|No files have been uploaded|There are one or more problems)[^.]*\./g), submit: (await submit.isEnabled()) ? 'can be pressed' : 'grayed out'}; await b.snap(`${label}-review`, o); return o;
        } finally { await b.as(C.u.mg, C.path); }
    };
    const start = async (prefix, keys, spec) => { const C = await mk(prefix, keys, spec); const b = await open(); b.ctx = C.path; await b.as(C.u.mg || C.u[keys[0]], C.path); return {C, b}; };
    const endAdmin = (C) => sql(app, `update user_user_groups set date_end = now() - interval '1 hour', date_start = now() - interval '2 days' where user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = ${C.id}) returning user_group_id`);

    // ============================================================ del
    await part('del', async (step) => {
        const {C, b} = await start('d', ['mg', 'au']); const S = await threeSubs(C); const page = b.page;
        try {
            await step('the places that offer components, before', async () => offers(b, C, S, 'del-before'));
            await step('"Delete" and the ways out of it', async () => { await b.comp(C.path); const o = {}; for (const [w, f] of Object.entries(WAYS)) { const q = await ask(b, GONE); await b.snap(`del-window-${slug(w)}`, q); b.saves.length = 0; await f(b); await sleep(1200); await idle(page); o[w] = {question: q, window: await dlg(b), sent: [...b.saves], asked: b.takeAsked(), rows: (await b.grid()).rows.length, stillListed: (await b.grid()).rows.includes(GONE)}; if (o[w].window) { await page.keyboard.press('Escape'); await sleep(900); } } o.reload = (await b.comp(C.path)).rows; return o; });
            await step('an added component, then deleted', async () => { const o = {}; await b.comp(C.path); o.added = await addOne(b, 'K5 Mine', {key: 'MINE-K5'}); o.del = await del(b, 'K5 Mine'); o.reload = (await b.comp(C.path)).rows; return o; });
            await step('two install components deleted', async () => { const o = {}; o.first = await del(b, GONE); await b.snap('del-first-gone', o.first); o.second = await del(b, DEP); o.reload = (await b.comp(C.path)).rows; await b.snap('del-after-reload', o); return o; });
            await step('the places that offer components, after', async () => offers(b, C, S, 'del-after'));
            for (const who of ['mg', 'au']) await step(`the publication's menu as ${ROLE[who]}`, async () => { await b.as(C.u[who], C.path); try { const f = await wf(b, S.prod || S.sent, {author: who === 'au'}); await f.dialog().getByText('Title & Abstract', {exact: true}).first().waitFor().catch(() => {}); const o = {entries: await f.menuEntries().catch((e) => flat(e.message, 200)), links: (await f.dialog().locator('nav a, nav button').allInnerTexts()).map((t) => flat(t, 60)), media: await f.dialog().getByText('Media', {exact: true}).count()}; await b.snap(`del-menu-${who}`, o); return o; } finally { await b.as(C.u.mg, C.path); } });
            await step('the deleted ones\' keys typed for a new component', async () => { const o = {}; for (const k of [GONEKEY, 'MINE-K5']) { await b.comp(C.path); const r = await addOne(b, `New ${k}`, {key: k}); o[k] = r; await b.snap(`del-key-${slug(k)}`, r); if (r.open) await b.cancel(); } return o; });
            await step('"Restore Defaults" after that', async () => { const o = {}; await b.comp(C.path); o.restore = await restoreAll(b); o.reload = (await b.comp(C.path)).rows; return o; });
            await step('the places that offer components, restored', async () => offers(b, C, S, 'del-restored'));
        } finally { await b.close(); }
    });

    // ============================================================ inuse
    await part('inuse', async (step) => {
        const {C, b} = await start('i', ['mg', 'au']); const page = b.page;
        const S = {
            sent: await seed(C, 'us', isOPS ? {galleys: [{label: 'PDF', file: MAINFILE}, {label: 'Data', file: MAINFILE, genre: INUSE}]} : {files: [{file: MAINFILE}, {file: 'notes.md', genre: INUSE}]}),
            draft: await seed(C, 'ud', {submitted: false, ...(isOPS ? {galleys: [{label: 'PDF', file: MAINFILE}, {label: 'Draft', file: MAINFILE, genre: DRAFTS}]} : {files: [{file: MAINFILE}, {file: 'notes.md', genre: DRAFTS}]})}),
            declined: await seed(C, 'uc', isOPS ? {galleys: [{label: 'PDF', file: MAINFILE, genre: DECL}], decisions: ['decline']} : {files: [{file: MAINFILE, genre: DECL}], decisions: ['initialDecline']}),
        };
        try {
            await step('the refusal, watched for 15 seconds', async () => { await b.comp(C.path); const o = {question: await ask(b, INUSE)}; o.ok = await ok(b, 1000); await b.snap('inuse-refused', o.ok); for (const s of [6, 15]) { await sleep(s === 6 ? 5000 : 9000); o[`after ${s} s`] = await dlg(b); } return o; });
            for (const [n, f] of Object.entries({'OK again': async () => mouseOn(b, 'OK'), ...Object.fromEntries(Object.entries(WAYS).map(([k, g]) => [k, () => g(b)])), 'Enter': async () => page.keyboard.press('Enter')})) await step(`after the refusal: ${n}`, async () => {
                await b.comp(C.path); await ask(b, INUSE); const r = await ok(b, 1200); b.saves.length = 0; b.takeAsked(); await f(); await sleep(1300); await idle(page); const o = {refusal: r.asked, before: r.window, after: await dlg(b), sent: [...b.saves], asked: b.takeAsked(), listed: (await b.grid()).rows.includes(INUSE)}; await b.snap(`inuse-way-${slug(n)}`, o);
                if (o.after) { await page.keyboard.press('Escape'); await sleep(1000); o.escapeThen = await dlg(b); }
                const q = await ask(b, GONE).catch((e) => ({FAILED: flat(e.message, 120)})); o.anotherDelete = q; if (await dlg(b)) { await mouseOn(b, 'Cancel'); await sleep(900); o.itsCancel = await dlg(b); } o.reload = (await b.comp(C.path)).rows.includes(INUSE); return o;
            });
            await step('the page reloaded while the indicator turns', async () => { await b.comp(C.path); await ask(b, INUSE); await ok(b, 1000); b.takeAsked(); await page.reload(); await idle(page); await sleep(800); return {asked: b.takeAsked(), window: await dlg(b), listed: ((await b.comp(C.path)).rows).includes(INUSE)}; });
            await step('a draft\'s file, a declined submission\'s file, the control', async () => { const o = {}; for (const n of [DRAFTS, DECL, MAIN]) { await b.comp(C.path); const r = await del(b, n); o[n] = {asked: r.asked, window: r.window, listed: r.rows.includes(n), reload: (await b.comp(C.path)).rows.includes(n)}; } const g = await del(b, GONE); o[`${GONE}, no file`] = {asked: g.asked, window: g.window, listed: g.rows.includes(GONE)}; return o; });
            await step('where a manager could choose another component for the file', async () => {
                const o = {};
                if (isOPS) { const f = await wf(b, S.sent); const g = new GalleyManager(page, f); await g.openPage(); o.menu = await g.menuOffers('Data').catch((e) => flat(e.message, 200)); const w = await g.openEdit('Data'); o.edit = flat(await w.dialog().innerText(), 900); o.componentControl = await w.dialog().locator('select[name="genreId"], select[id^="genreId"]').count(); await b.snap('inuse-edit-galley', o); await w.cancel(); await sleep(700); const z = await g.openChangeFile('Data'); o.changeFile = {says: flat(await z.dialog().innerText(), 600), componentControl: await z.componentSelect().count()}; await b.snap('inuse-change-file', o); }
                else { const f = await wf(b, S.sent, {key: 'workflow_1'}); const l = new FileList(page, f, 'Submission Files'); const r = l.row('notes.md'); await r.waitFor(); o.menu = await l.menuEntries(r); await sleep(400); await l.choose(r, 'Edit'); const e = new EditFileWindow(page); await e.expectOpen(); await idle(page); o.edit = flat(await e.dialog().innerText(), 900); o.componentControl = await e.dialog().locator('select[name="genreId"], select[id^="genreId"], input[type=radio]').count(); await b.snap('inuse-edit-file', o); await e.cancel(); await sleep(700);
                    await l.uploadButton().or(l.uploadSelectButton()).first().click(); await sleep(1500); const sel = page.getByRole('dialog').filter({has: page.locator('input[name="allStages"]')}).last(); if (await sel.count()) await sel.getByRole('link', {name: /Upload/}).first().click(); const z = new UploadWizard(page, 'Upload Submission File'); await z.expectOpen(); const names = await z.optionTexts(z.reviseSelect()); o.revise = names; await z.chooseRevision(names.find((x) => /notes\.md/.test(x))); await sleep(700); o.componentWhileRevising = {shown: await z.componentSelect().isVisible(), enabled: await z.componentSelect().isEnabled().catch(() => null), chosen: await z.selectedText(z.componentSelect())}; await b.snap('inuse-revise', o); }
                return o;
            });
            await step('the draft\'s file given another component by its author, then the delete', async () => {
                const o = {}; await b.as(C.u.au, C.path);
                try { await toFiles(b, C, S.draft);
                    if (isOPS) { o.step = flat(await page.locator('.submissionWizard').last().innerText(), 1200); const g = page.locator('[id^="component-grid-preprintgalleys"], [id*="galleygrid"], .pkp_controllers_grid').filter({visible: true}).first(); o.grid = flat(await g.innerText().catch(() => null), 500); const a = g.locator('tr.gridRow').filter({hasText: 'Draft'}).first(); await a.locator('a.show_extras').click(); await sleep(600); const c = a.locator('xpath=following-sibling::tr[1]'); o.rowOffers = (await c.locator('a:visible').allInnerTexts()).map((t) => flat(t)); await b.snap('inuse-author-galley', o); await c.getByRole('link', {name: 'Delete', exact: true}).click(); await sleep(900); o.question = await dlg(b); await inDlg(b, 'OK').click(); await sleep(1500); await idle(page); o.after = flat(await g.innerText().catch(() => null), 500); }
                    else { const it = page.locator('.listPanel__item--submissionFile').filter({hasText: 'notes.md'}).first(); await it.waitFor(); await it.getByRole('button', {name: 'Edit', exact: true}).click(); const d = page.getByRole('dialog').last(); await d.getByRole('radio').first().waitFor(); o.panel = flat(await d.innerText(), 900); await d.getByRole('radio', {name: GONE === 'Prospectus' ? 'Glossary' : 'Research Results', exact: true}).check(); await d.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1800); await idle(page); o.row = flat(await it.innerText(), 300); await b.snap('inuse-author-changed', o); }
                } finally { await b.as(C.u.mg, C.path); }
                await b.comp(C.path); const r = await del(b, DRAFTS); o.delete = {asked: r.asked, window: r.window, listed: r.rows.includes(DRAFTS), reload: (await b.comp(C.path)).rows.includes(DRAFTS)}; return o;
            });
            await step('the submitted file deleted by the manager, then the delete', async () => {
                const o = {}; if (isOPS) { const f = await wf(b, S.sent); const g = new GalleyManager(page, f); await g.openPage(); await g.deleteGalley('Data'); o.left = await g.labels(); }
                else { const f = await wf(b, S.sent, {key: 'workflow_1'}); const l = new FileList(page, f, 'Submission Files'); await l.choose(l.row('notes.md'), 'Delete'); const d = page.getByRole('dialog').last(); await sleep(900); o.question = flat(await d.innerText(), 300); await d.getByRole('button', {name: /^(OK|Yes|Delete)$/}).first().click(); await sleep(1800); await idle(page); o.left = await l.names(); }
                await b.comp(C.path); const r = await del(b, INUSE); o.delete = {asked: r.asked, window: r.window, listed: r.rows.includes(INUSE), reload: (await b.comp(C.path)).rows.includes(INUSE)}; return o;
            });
        } finally { await b.close(); }
    });

    // ============================================================ restore
    await part('restore', async (step) => {
        const {C, b} = await start('r', ['mg', 'au'], two); const S = {draft: await seed(C, 'rd', {submitted: false})}; const page = b.page; const REN = 'Other', MOVED = isOMP ? 'Table' : 'Image';
        try {
            await step('untouched: every window', async () => { await b.comp(C.path, 'en'); return everyWindow(b); });
            await step('"Restore Defaults" on an untouched list', async () => { const o = {}; await b.comp(C.path, 'en'); o.r = await restoreAll(b); o.reload = (await b.comp(C.path, 'en')).rows; return o; });
            await step('the changes made', async () => {
                const o = {}; const names = async (n, en, fr) => { await b.openEdit(n); await page.locator('form#genreForm input[name="name[en]"]').click(); const f = page.locator('form#genreForm input[name="name[fr_CA]"]'); await f.waitFor({state: 'visible'}).catch(() => {}); await f.fill(fr); await page.locator('form#genreForm input[name="name[en]"]').fill(en); };
                await b.comp(C.path, 'en'); await names(REN, 'Other Files', 'Autres fichiers'); await page.locator('form#genreForm input[name="supplementary"]').uncheck(); await page.locator('form#genreForm input[name="dependent"]').check(); await page.locator('form#genreForm select[name="category"]').selectOption({label: 'Artwork'}); o.renamed = await b.save();
                await b.openEdit(MAIN); await page.locator('form#genreForm').getByRole('radio', {name: /^No, allow/}).check(); o.main = await b.save(); o.deleted = (await del(b, GONE)).rows;
                o.first = await addOne(b, 'Probe First', {sup: true, meta: 'Artwork', req: true, key: 'PROBE-1', fr: 'Sonde un'}); o.second = await addOne(b, 'Probe Ordered', {key: 'PROBE-2'}); await startOrder(b); o.dragged = await drag(b, 'Probe Ordered', INUSE, 'below'); o.dragged2 = await drag(b, MOVED, GONE === 'Prospectus' ? 'Bibliography' : 'Research Materials'); o.done = await finish(b, 'Done'); o.reload = (await b.comp(C.path, 'en')).rows; await b.snap('restore-changed', o); return o;
            });
            await step('the wizard\'s "Review" with the main component at "No"', async () => review(b, C, S.draft, 'restore-changed'));
            await step('the question and the ways out of it', async () => { const before = (await b.comp(C.path, 'en')).rows; const o = {}; for (const [w, f] of Object.entries(WAYS)) { const q = await askRestore(b); await b.snap(`restore-window-${slug(w)}`, q); b.saves.length = 0; await f(b); await sleep(1200); await idle(page); o[w] = {question: q, window: await dlg(b), sent: [...b.saves], same: JSON.stringify((await b.grid()).rows) === JSON.stringify(before)}; if (o[w].window) { await page.keyboard.press('Escape'); await sleep(900); } } return o; });
            await step('"OK"', async () => { const o = {}; await b.comp(C.path, 'en'); o.r = await restoreAll(b); await b.snap('restore-done', o.r); o.reload = (await b.comp(C.path, 'en')).rows; await b.snap('restore-reload', o); o.stored = sql(app, `select g.seq || ' ' || coalesce(g.entry_key,'-') || ' ' || g.enabled from genres g where g.context_id = ${C.id} order by g.seq, g.genre_id`).split('\n'); return o; });
            await step('restored: every window', async () => { await b.comp(C.path, 'en'); return everyWindow(b); });
            await step('restored: the list in French', async () => (await b.comp(C.path, 'fr_CA')).rows);
            await step('restored: the wizard\'s "Review"', async () => review(b, C, S.draft, 'restore-restored'));
        } finally { await b.close(); }
    });

    // ============================================================ order
    await part('order', async (step) => {
        const {C, b} = await start('o', ['mg', 'au']); const S = await threeSubs(C); const page = b.page; const LAST = 'Other', SECOND = INSTALL[1];
        try {
            await step('"Order" pressed', async () => { await b.comp(C.path); const o = {before: await mode(b)}; await startOrder(b); o.ordering = await mode(b); await b.snap('order-mode', o); return o; });
            await step('the other buttons while ordering', async () => { const o = {}; for (const n of ['Add a Component', 'Restore Defaults', 'Order']) { await gridLink(b, n).click({timeout: 5000}).catch((e) => { o[`${n} press`] = flat(e.message, 120); }); await sleep(1300); await idle(page); o[n] = {formOpen: await b.isOpen(), window: await dlg(b), mode: await mode(b)}; await b.snap(`order-press-${slug(n)}`, o[n]); if (o[n].formOpen) await b.cancel(); if (o[n].window) { await mouseOn(b, 'Cancel'); await sleep(900); } } return o; });
            await step('"Cancel ordering"', async () => { await b.comp(C.path); await startOrder(b); const o = {dragged: await drag(b, LAST, SECOND)}; await b.snap('order-dragged', o); o.cancel = await finish(b, 'Cancel ordering'); await b.snap('order-cancelled', o.cancel); o.reload = (await b.comp(C.path)).rows; return o; });
            await step('left with the order not kept: another side tab and back', async () => { await b.comp(C.path); await startOrder(b); const o = {dragged: await drag(b, LAST, SECOND)}; b.takeAsked(); await page.locator('#metadata-button').first().click(); await sleep(900); o.askedOnLeaving = b.takeAsked(); o.window = await dlg(b); await page.locator('#components-button').first().click(); await sleep(900); await idle(page); o.back = {rows: (await b.grid()).rows, mode: await mode(b)}; await b.snap('order-back', o); return o; });
            await step('left with the order not kept: a reload, another page', async () => { const o = {}; b.takeAsked(); await page.reload(); await idle(page); await sleep(900); o.askedAtReload = b.takeAsked(); o.reload = (await b.comp(C.path)).rows; await startOrder(b); await drag(b, LAST, SECOND); b.takeAsked(); await page.goto(b.at(C.path, '/management/settings/website')); await idle(page); o.askedAtOtherPage = b.takeAsked(); o.after = (await b.comp(C.path)).rows; return o; });
            await step('"Done" with nothing moved', async () => { await b.comp(C.path); await startOrder(b); const o = await finish(b, 'Done'); o.reload = (await b.comp(C.path)).rows; return o; });
            await step('"Done"', async () => { await b.comp(C.path); await startOrder(b); const o = {dragged: await drag(b, LAST, SECOND)}; if (!isOMP) o.dragged2 = await drag(b, 'HTML Stylesheet', 'Multimedia'); else o.dragged2 = await drag(b, 'HTML Stylesheet', 'Image'); o.done = await finish(b, 'Done'); await b.snap('order-done', o.done); o.reload = (await b.comp(C.path)).rows; return o; });
            await step('the upload lists after "Done"', async () => offers(b, C, S, 'order'));
        } finally { await b.close(); }
    });

    // ============================================================ few
    await part('few', async (step) => {
        /** A context that keeps the components named, its list read without waiting for a row, and the author's wizard on a fresh draft. */
        const only = async (keep) => {
            const {C, b} = await start('w', ['mg', 'au'], {components: Object.fromEntries(INSTALL.filter((n) => !keep.includes(n)).map((n) => [n, false]))}); const page = b.page;
            const list = async (label) => { await page.goto('about:blank'); await page.goto(b.at(C.path, '/management/settings/workflow')); await idle(page); await page.locator('#components-button').first().click(); await page.locator('[id^="component-grid-settings-genre"]').first().waitFor(); await idle(page); await sleep(500); const g = await b.grid(); const o = {buttons: g.buttons.map((x) => x.text), rows: g.rows, says: flat(await page.locator('[id^="component-grid-settings-genre"]').first().innerText(), 300)}; await b.snap(`few-${label}-list`, o); return o; };
            const wizard = async (label) => { const s = await seed(C, label, {submitted: false}); const t = async (f) => f().catch((e) => ({FAILED: flat(e.message, 200)})); await b.as(C.u.au, C.path); const upload = await t(() => authorUpload(b, C.path, s, `few-${label}`)); await b.as(C.u.mg, C.path); return {upload, review: await t(() => review(b, C, s, `few-${label}`))}; };
            return {C, b, list, wizard};
        };
        const gone = async (b, n) => { const d = await del(b, n); return {asked: d.asked, window: d.window, rows: d.rows, notices: d.notices}; };
        const t = await only([MAIN, 'Other']);
        try {
            await step('two components', async () => ({list: await t.list('two'), ...(await t.wizard('two'))}));
            await step('one component', async () => { await t.list('two-again'); const o = {deleted: await gone(t.b, 'Other'), samePage: await mode(t.b)}; return {...o, list: await t.list('one'), ...(await t.wizard('one'))}; });
        } finally { await t.b.close(); }
        const r = await only([MAIN, 'Other']);
        try { await step('the required component deleted', async () => { await r.list('main-before'); const o = {deleted: await gone(r.b, MAIN)}; return {...o, list: await r.list('nomain'), ...(await r.wizard('nomain'))}; }); } finally { await r.b.close(); }
        const n = await only(['Other']);
        try {
            await step('no component', async () => { await n.list('last'); const o = {deleted: await gone(n.b, 'Other')}; return {...o, samePage: flat(await n.b.page.locator('[id^="component-grid-settings-genre"]').first().innerText(), 300), list: await n.list('none'), ...(await n.wizard('none'))}; });
            await step('no component: what an editor\'s upload window offers', async () => { const s = await seed(n.C, 'ze', {}); const o = await editorUpload(n.b, n.C.path, s, 'few-none').catch((e) => ({FAILED: flat(e.message, 200)})); const z = new UploadWizard(n.b.page, isOPS ? GALLEYWIN : 'Upload Submission File'); o.says = flat(await z.dialog().innerText().catch(() => null), 700); o.uploadBoxHidden = /pkp_screen_reader/.test(await z.uploadBox().getAttribute('class').catch(() => '')); return o; });
            await step('"Restore Defaults" on the empty list', async () => { await n.list('none-again'); const x = await restoreAll(n.b); return {rows: x.rows, list: await n.list('restored')}; });
        } finally { await n.b.close(); }
    });

    // ============================================================ many
    await part('many', async (step) => {
        const extra = (n) => Object.fromEntries(Array.from({length: n}, (_, i) => [`Extra ${String(i + 1).padStart(2, '0')}`, {}])); const total = 27; const add = total - INSTALL.length;
        const stored = (C) => sql(app, `select g.seq || ' ' || s.setting_value from genres g join genre_settings s on s.genre_id = g.genre_id and s.setting_name = 'name' where g.context_id = ${C.id} and g.enabled = 1 order by g.seq, g.genre_id`).split('\n');
        for (const [cn, spec, n] of [[`${total} components, 25 a page`, {components: extra(add)}, total], ['install components, 5 a page', {itemsPerPage: 5}, INSTALL.length]]) {
            const {C, b} = await start('n', ['mg', 'au'], spec); const sub = await seed(C, 'mn', isOPS ? {galleys: [{label: 'PDF', file: MAINFILE}]} : {files: [{file: MAINFILE}]}); const page = b.page;
            try {
                await step(`${cn}: the list`, async () => { const g = await b.comp(C.path); const all = stored(C); const o = {stored: all.length, shown: g.rows.length, rows: g.rows, missing: all.map((x) => x.replace(/^\S+ /, '')).filter((x) => !g.rows.includes(x)), pager: flat(await page.locator('[id^="component-grid-settings-genre"] .gridPaging, [id^="component-grid-settings-genre"] .pkp_linkaction_moreItems, [id^="component-grid-settings-genre"] tfoot').first().innerText().catch(() => null)), text: flat(await page.locator('[id^="component-grid-settings-genre"]').first().innerText(), 1200)}; await b.snap(`many-${n}-list`, o); return o; });
                await step(`${cn}: the upload list`, async () => { const u = await editorUpload(b, C.path, sub, `many-${n}`); return {count: u.offered.length, offered: u.offered}; });
                await step(`${cn}: one moved, "Done"`, async () => { const g = await b.comp(C.path); await startOrder(b); const o = {dragged: await drag(b, g.rows[3], g.rows[1])}; o.done = await finish(b, 'Done'); o.reload = (await b.comp(C.path)).rows; o.stored = stored(C); await b.snap(`many-${n}-ordered`, o); return o; });
                await step(`${cn}: one deleted`, async () => { await b.comp(C.path); const r = await del(b, (await b.grid()).rows.find((x) => x !== MAIN && !(isOMP && x === 'Book Manuscript'))); return {rows: r.rows, asked: r.asked, reload: (await b.comp(C.path)).rows}; });
                await step(`${cn}: "Restore Defaults"`, async () => { await b.comp(C.path); const r = await restoreAll(b); return {rows: r.rows, reload: (await b.comp(C.path)).rows, stored: stored(C)}; });
                if (n === total) await step(`${cn}: "Items per page" raised to 30`, async () => { const o = {before: (await b.comp(C.path)).rows.length}; await shot(page, 'many-27-whole').catch(() => {}); await page.goto(b.at(C.path, '/management/settings/website')); await idle(page); await page.locator('#setup-button').first().click(); await page.locator('#lists-button').first().click(); const box = page.locator('input[name="itemsPerPage"]'); await box.waitFor(); await box.fill('30'); const r = page.waitForResponse((x) => /api\/v1\/contexts\/\d+/.test(x.url()) && x.request().method() === 'POST'); await page.locator('form').filter({has: box}).getByRole('button', {name: 'Save', exact: true}).click(); o.save = (await r).status(); o.after = (await b.comp(C.path)).rows.length; return o; });
            } finally { await b.close(); }
        }
    });

    // ============================================================ decide
    await part('decide', async (step) => {
        const {C, b} = await start('e', ['mg', 'au']); const page = b.page; const S = await threeSubs(C); S.empty = await seed(C, 'em', {submitted: false}); const TITLE = isOPS ? GALLEYWIN : 'Upload Submission File';
        const fields = async (n) => { if (isOPS) await galleyList(b, S.sent, `decide-${slug(n)}`); else await editorUpload(b, C.path, S.sent, `decide-${slug(n)}`); const z = new UploadWizard(page, TITLE); await z.expectOpen(); await z.chooseComponent(n); await z.attach(path.join(FILES, isOPS ? 'not-an-image.txt' : 'notes.md'), isOPS ? 'not-an-image.txt' : 'notes.md'); await z.continueTo('2. Review Details'); const o = {labels: await z.fieldLabels(), text: flat(await z.reviewDetailsPanel().innerText(), 900)}; await b.snap(`decide-step2-${slug(n)}`, o); return o; };
        try {
            await step('three components added', async () => { await b.comp(C.path); return {survey: await addOne(b, 'Survey Data', {sup: true, meta: 'Supplementary Content', req: true, key: 'SURVEY'}), art: await addOne(b, 'Art Plate', {meta: 'Artwork'}), part: await addOne(b, 'Page Part', {dep: true}), plain: await addOne(b, 'Plain Note')}; });
            await step('the lists that offer them', async () => offers(b, C, S, 'decide'));
            for (const n of ['Survey Data', 'Art Plate', 'Plain Note']) await step(`step 2 with "${n}"`, async () => fields(n));
            await step('required: a draft with its main file, a draft with none', async () => ({main: await review(b, C, S.draft, 'decide-req-main'), none: await review(b, C, S.empty, 'decide-req-none')}));
            await step('required set to "No" on both', async () => { const no = async () => page.locator('form#genreForm').getByRole('radio', {name: /^No, allow/}).check(); const o = {a: (await change(b, 'Survey Data', no)).open, main: await review(b, C, S.draft, 'decide-noreq-main'), none: await review(b, C, S.empty, 'decide-noreq-none')}; o.b = (await change(b, MAIN, no)).open; o.noneAtAll = await review(b, C, S.empty, 'decide-nothing-required'); return o; });
            if (!isOMP) await step('the article page: a galley of each, then its boxes changed', async () => {
                const o = {}; const pub = await seed(C, 'pb', {...(isOPS ? {} : {files: [{file: MAINFILE}], decisions: ['skipExternalReview', 'sendToProduction']}), published: true, galleys: [{label: 'MainPDF', file: MAINFILE, genre: MAIN}, {label: 'SurveyPDF', file: MAINFILE, genre: 'Survey Data'}, {label: 'PlatePDF', file: MAINFILE, genre: 'Art Plate'}]});
                const look = async (k) => { await signOut(page).catch(() => {}); await page.goto(b.at(C.path, `/${isOPS ? 'preprint' : 'article'}/view/${pub.submissionId}`)); await idle(page); o[k] = await page.evaluate(() => { const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const r = (q) => [...document.querySelectorAll(q)].map((e) => f(e.innerText)); return {main: r('ul.galleys_links:not(.supplementary_galleys_links) a.obj_galley_link'), additional: r('.supplementary_galleys_links a'), every: r('a[class*="obj_galley_link"]'), headings: r('.entry_details h2, .entry_details h3')}; }); await b.snap(`decide-article-${slug(k)}`, o[k]); await b.as(C.u.mg, C.path); };
                await look('as added'); await change(b, 'Survey Data', (w) => w.supplementaryBox().uncheck()); await change(b, 'Art Plate', (w) => w.supplementaryBox().check()); await look('swapped'); await change(b, 'Survey Data', (w) => w.dependentBox().check()); await look('Survey Data dependent'); return o;
            });
            await step('the boxes swapped: the lists', async () => { const o = {}; await change(b, 'Page Part', (w) => w.dependentBox().uncheck()); await change(b, 'Plain Note', (w) => w.dependentBox().check()); o.offers = await offers(b, C, S, 'decide-swapped'); return o; });
        } finally { await b.close(); }
    });

    // ============================================================ stale
    await part('stale', async (step) => {
        const {C, b} = await start('s', ['mg', 'au']); const S = await threeSubs(C); const m = await open(); m.ctx = C.path; await m.as(C.u.mg, C.path); const page = b.page;
        try {
            await step(`the editor's upload window open, "${GONE}" deleted, then chosen`, async () => {
                const o = {}; if (isOPS) o.offered = await galleyList(b, S.sent, 'stale-editor'); else o.offered = (await editorUpload(b, C.path, S.sent, 'stale-editor')).offered; await m.comp(C.path); o.delete = (await del(m, GONE)).rows.includes(GONE);
                const z = new UploadWizard(page, isOPS ? GALLEYWIN : 'Upload Submission File'); await z.chooseComponent(GONE); b.takeAsked(); const from = Date.now(); await z.fileInput().setInputFiles(path.join(FILES, isOPS ? 'not-an-image.txt' : 'notes.md')); await sleep(3500); await idle(page); o.step1 = {says: flat(await z.dialog().innerText(), 500), asked: b.takeAsked(), notices: await b.notices(from), continue: await z.continueButton().isEnabled()}; await b.snap('stale-editor-step1', o);
                if (o.step1.continue) { await z.continueTo('2. Review Details').catch((e) => { o.step2 = flat(e.message, 200); }); await z.continueTo('3. Confirm').catch(() => {}); await z.complete().catch((e) => { o.complete = flat(e.message, 200); }); const f = await wf(b, S.sent, {key: isOPS ? null : 'workflow_1'}); if (isOPS) { const g = new GalleyManager(page, f); await g.openPage(); o.labels = await g.labels(); } else o.rows = (await page.getByRole('table', {name: 'Submission Files', exact: true}).first().locator('tbody tr').allInnerTexts()).map((t) => flat(t)); await b.snap('stale-editor-list', o); }
                return o;
            });
            if (!isOPS) await step(`the author's "Edit" window open, "${INUSE}" deleted, then chosen`, async () => {
                const o = {}; await b.as(C.u.au, C.path); o.before = await authorUpload(b, C.path, S.draft, 'stale-author'); await m.comp(C.path); o.delete = (await del(m, INUSE)).rows.includes(INUSE);
                const d = page.getByRole('dialog').last(); const from = Date.now(); await d.getByRole('radio', {name: INUSE, exact: true}).check(); await d.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(2500); await idle(page); o.after = {row: (await page.locator('.listPanel__item--submissionFile').allInnerTexts()).map((t) => flat(t)), top: flat(await page.getByRole('dialog').last().innerText().catch(() => null), 200), notices: await b.notices(from), asked: b.takeAsked()}; await b.snap('stale-author-saved', o);
                await toFiles(b, C, S.draft); o.reload = (await page.locator('.listPanel__item--submissionFile').allInnerTexts()).map((t) => flat(t)); return o;
            });
            await step('the two lists after that', async () => ({list: (await m.comp(C.path)).rows}));
        } finally { await m.close(); await b.close(); }
    });

    // ============================================================ roles
    await part('roles', async (step) => {
        const {C, b} = await start('q', [...managers, 'au']);
        const walk = async (label) => { const o = {}; const g = await b.comp(C.path); o.buttons = g.buttons.map((x) => x.text); const d = await del(b, GONE); o.delete = {question: d.question && d.question.text, rows: d.rows.length, listed: d.rows.includes(GONE), asked: d.asked}; await startOrder(b); await drag(b, 'Other', INSTALL[1]); o.order = (await finish(b, 'Done')).rows.slice(0, 4); const r = await restoreAll(b); o.restore = {question: r.question && r.question.text, rows: r.rows}; o.reload = (await b.comp(C.path)).rows; await b.snap(`roles-${label}`, o); return o; };
        try {
            for (const k of managers.slice(1)) await step(ROLE[k], async () => { await b.as(C.u[k], C.path); return walk(k); });
            await step('the Site Administrator, a manager here', async () => { await b.as('admin', C.path); return walk('admin'); });
            await step('the Site Administrator with no role here', async () => { const o = {ended: flat(endAdmin(C))}; await b.as('admin', C.path); const r = await b.page.goto(b.at(C.path, '/management/settings/workflow')); await idle(b.page); o.status = r.status(); if (await b.page.locator('#components-button').count()) Object.assign(o, await walk('admin-no-role')); else { o.says = flat(await b.page.locator('body').innerText(), 300); await b.snap('roles-admin-no-role', o); } return o; });
        } finally { await b.close(); }
    });

    // ============================================================ screening
    await part('screening', async (step) => {
        const C = await mk('c', [...managers, 'au']); const b = await open(); const page = b.page;
        const tabs = async (ctx, label) => { await page.goto('about:blank'); await page.goto(b.at(ctx, '/management/settings/workflow')); await idle(page); await page.locator('#components-button').first().waitFor(); const r = async () => (await page.locator('#submission [role="tab"]').allInnerTexts()).map((t) => flat(t)); const o = {top: (await page.locator('main [role="tablist"]').first().getByRole('tab').allInnerTexts()).map((t) => flat(t)), side: await r()}; const words = []; for (const t of await page.locator('#submission [role="tab"]').all()) { await t.click(); await sleep(500); await idle(page); if (/screening/i.test(await page.locator('main').innerText())) words.push(await t.innerText()); } o.tabsThatSayScreening = words; await b.snap(`screening-${label}`, o); return o; };
        try {
            for (const k of managers) await step(`${ROLE[k]}, a scratch context`, async () => { await b.as(C.u[k], C.path); return tabs(C.path, k); });
            await step('the typed address', async () => { const o = {}; for (const h of ['#submission/authorScreening', '#authorScreening']) { await page.goto('about:blank'); await page.goto(b.at(C.path, `/management/settings/workflow${h}`)); await idle(page); await sleep(700); o[h] = {open: (await page.locator('[role="tab"][aria-selected="true"]:visible').allInnerTexts()).map((t) => flat(t)), asked: b.takeAsked(), window: await dlg(b)}; } return o; });
            await step('the installed plugins', async () => { await b.as(C.u.mg, C.path); await page.goto(b.at(C.path, '/management/settings/website')); await idle(page); await page.locator('#plugins-button').first().click(); await page.locator('[id^="component-grid-settings-plugins"] tr.gridRow').first().waitFor(); await idle(page); const names = (await page.locator('[id^="component-grid-settings-plugins-settingsplugingrid"] tr.gridRow').allInnerTexts()).map((t) => flat(t, 160)); await b.snap('screening-plugins', names); return {count: names.length, screening: names.filter((n) => /screen/i.test(n)), names}; });
            await step('the seeded context, its manager', async () => { await b.as('manager.maya', 'publicknowledge'); return tabs('publicknowledge', 'seeded'); });
            await step('the Site Administrator', async () => { await b.as('admin', C.path); return tabs(C.path, 'admin'); });
            const S = await step('made on screen', async () => makeOnScreen(b)); await step('made on screen: its tabs', async () => tabs(S.path, 'made'));
        } finally { await b.close(); }
    });

    // ============================================================ api
    await part('api', async (step) => {
        const C = await mk('p', roleKeys); const b = await open(); const page = b.page;
        const visit = async (who) => { const o = {}; for (const p of ['/api/v1/genres', '/api/v1/genres/', '/api/v1/genres?count=100', '/api/v1/contexts/0']) { await page.goto('about:blank'); const r = await page.goto(b.at(C.path, p)); await sleep(300); o[p] = {status: r.status(), says: flat(await page.locator('body').innerText(), 200), at: page.url().replace(/^.*index\.php/, '').slice(0, 80)}; if (p === '/api/v1/genres') await shot(page, `api-${who}`, {viewport: true}).catch(() => {}); } return o; };
        try {
            await step('signed out', async () => visit('visitor'));
            for (const k of roleKeys) await step(ROLE[k], async () => { await b.as(C.u[k], C.path); return visit(k); });
            await step('the Site Administrator', async () => { await b.as('admin', C.path); return visit('admin'); });
            await step('the Site Administrator with no role here', async () => { const o = {ended: flat(endAdmin(C))}; await b.as('admin', C.path); return {...o, ...(await visit('admin-no-role'))}; });
            await step('what the "Components" tab itself asks the server', async () => { await b.as(C.u.mg, C.path); const seen = []; const f = (r) => { if (/\/api\/v1\/|\$\$\$call\$\$\$/.test(r.url())) seen.push(`${r.method()} ${r.url().replace(/^.*index\.php\/[^/]+/, '').replace(/\?.*/, '')}`); }; page.on('request', f); await b.comp(C.path); await b.openAdd(); await b.cancel(); page.off('request', f); return [...new Set(seen)]; });
        } finally { await b.close(); }
    });

    // ============================================================ side
    await part('side', async (step) => {
        const C = await mk('x', ['mg', ...managers.slice(1), 'se', 'au']); const s = await seed(C, 'sd', isOPS ? {galleys: [{label: 'PDF', file: MAINFILE}, {label: 'Data', file: MAINFILE, genre: INUSE}]} : {files: [{file: MAINFILE}, {file: 'notes.md', genre: INUSE}]}); const b = await open(); b.ctx = C.path; const page = b.page; await b.as(C.u.mg, C.path);
        const ids = Object.values(C.u).map((u) => `'${u}'`).join(','); const since = new Date();
        const count = async () => { const q = (x) => +sql(app, x); const o = {notifications: q(`select count(*) from notifications where context_id = ${C.id}`), newestNotification: q(`select coalesce(max(notification_id), 0) from notifications where context_id = ${C.id} or user_id in (select user_id from users where username in (${ids}))`), logLines: q(`select count(*) from event_log where user_id in (select user_id from users where username in (${ids})) or (assoc_type = 1048585 and assoc_id = ${s.submissionId})`), emailLog: q(`select count(*) from email_log where assoc_id = ${s.submissionId}`), jobs: sql(app, `select count(*) from jobs where payload like '%${C.path}%' or payload like '%contextId%i:${C.id};%'`).trim(), mail: 0}; for (const u of Object.values(C.u)) o.mail += await app.mail.count({to: `${u}@mail.test`, since}); o.mail += await app.mail.count({to: `${C.path}pc@mail.test`, since}); return o; };
        const seen = async (who) => { await b.as(C.u[who], C.path); await page.goto(b.at(C.path, who === 'au' ? '/dashboard/mySubmissions' : '/dashboard/editorial')); await idle(page); await sleep(700); const t = page.getByRole('button', {name: /Tasks/}).first(); const o = {tasks: flat(await t.innerText().catch(() => null), 60)}; await t.click().catch(() => {}); await sleep(1200); await idle(page); o.window = flat(await page.getByRole('dialog').last().innerText().catch(() => null), 700); await b.snap(`side-tasks-${who}-${Object.keys(o).length}`, o); return o; };
        const log = async () => { await b.as(C.u.mg, C.path); const f = await wf(b, s); await f.openActivityLog(); await idle(page); await sleep(800); return (await f.activityLogDialog().getByRole('row').allInnerTexts()).map((t) => flat(t, 200)); };
        const around = async (name, f) => step(name, async () => { const before = await count(); const r = await f(); await sleep(1500); const after = await count(); return {before, after, moved: Object.keys(before).filter((k) => String(before[k]) !== String(after[k])), did: r}; });
        const W = async () => { const w = new WorkflowSubmissionSettings(page, C.path, {listTitle: LIST}); await page.goto('about:blank'); return w; };
        try {
            await step('before: tasks and the log', async () => ({mg: await seen('mg'), au: await seen('au'), log: await log()}));
            await around('"Disable Submissions" ticked and saved', async () => { const w = await W(); await w.goto('Disable Submissions'); await w.disableBox().check(); return (await w.disableForm.pressSave()).status(); });
            await around('"Disable Submissions" unticked and saved', async () => { const w = await W(); await w.goto('Disable Submissions'); await w.disableBox().uncheck(); return (await w.disableForm.pressSave()).status(); });
            await around('"Author Guidance" saved', async () => { const w = await W(); await w.goto('Author Guidance'); await w.guidance.type('Author Guidelines', 'K5 guidelines changed'); return (await w.guidance.pressSave()).status(); });
            await around('"Metadata" saved', async () => { const w = await W(); await w.goto('Metadata'); const x = w.metadata.panel.getByRole('checkbox').first(); await x.click(); return (await w.metadata.pressSave()).status(); });
            await around('a component added', async () => { await b.comp(C.path); return (await addOne(b, 'K5 Side', {key: 'SIDE'})).rows; });
            await around('a component edited', async () => { await b.comp(C.path); const w = await b.openEdit('K5 Side'); await w.nameBox().fill('K5 Side Two'); return (await b.save()).sent; });
            await around('a component a file carries edited', async () => { await b.comp(C.path); const w = await b.openEdit(INUSE); await w.nameBox().fill(`${INUSE} K5`); return (await b.save()).sent; });
            await around('a component deleted', async () => { await b.comp(C.path); return (await del(b, 'K5 Side Two')).sent; });
            await around('a delete refused', async () => { await b.comp(C.path); return (await del(b, `${INUSE} K5`)).asked; });
            await around('the order changed', async () => { await b.comp(C.path); await startOrder(b); await drag(b, 'Other', INSTALL[1]); return (await finish(b, 'Done')).sent; });
            await around('"Restore Defaults"', async () => { await b.comp(C.path); return (await restoreAll(b)).sent; });
            await step('after: tasks and the log', async () => ({mg: await seen('mg'), au: await seen('au'), log: await log()}));
            await step('the counts see a change when one is made', async () => { const before = await count(); const r = await seed(C, 'ct'); await sleep(500); return {before, after: await count(), id: r.submissionId}; });
        } finally { await b.close(); }
    });

    await give();
});
