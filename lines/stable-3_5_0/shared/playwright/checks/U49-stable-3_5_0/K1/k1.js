// U49 on stable-3_5_0, claim check chunk K1: who may publish, on the Publication pages and on the Production stage view;
// what publishing does to the Author's permission; the frame's readout by role (spec
// lines/stable-3_5_0/docs/specs/U49-publish-schedule-and-versions.md: Purpose, Actors, Rules 2 and 8a; register A2,
// A19, OPS3; notes a to g, k, p2, f-a2, f-a19, f-ops3).
//
// One scratch context per app and run (tag u49k1<run>…). The section carries `wordCount: 0` (on OPS "Title & Abstract"
// answers 500 without a stored limit). Parts (PART=…, comma separated, default all, in this order; `seed` writes
// outFile('k1-seed.json'), which the others read, so a part alone needs a seed of the same PROBE_RUN; `gate`, `versions`,
// `entry`, `perm`, `own`, `unsaved` and `issue` change their submissions, so a second run of one needs a new seed):
//   seed      context, users, submissions
//   roster    one account per permission level (assignment flags included): P in Production, D published, SCH scheduled:
//             the landing, the Production entry's buttons, its publish shortcut pressed, "Title & Abstract", "All Versions"
//   states    the Journal Manager: every stage, declined, published, scheduled: the right region, "Preview" pressed
//   gate      the publish button pressed in Submission, Review, Internal Review {OMP} and declined, up to the refusal
//   versions  version 1 published, version 2 made, published, unpublished, version 1 unpublished, version 3; other roles between
//   entry     "Issue" / "Catalog Entry" / "Preprint entry" per role: offered, "Assign to Issue" pressed and saved, "Save" pressed
//   perm      Rule 8a: the Author's "Permissions" box and pages before and after publish, unpublish, schedule, a second version
//   assign    (OJS) the "Assign" window's "Permissions" box as it arrives for a Guest Editor and a Section Editor
//   own       a manager / Editor / Section Editor (Moderator) who is also the Author, with and without an editor's assignment
//   author    (OPS) the Author's preprint, the page after submitting; every Settings tab and the plugin list read for a switch
//   unsaved   a title typed and not saved, then the publish button pressed and confirmed
//   issue     (OJS) the scheduled article once its issue is published on Issues > Future Issues
//
// Run (each app twice, on the scenario fleet; PROBE_RUN=s1, then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U49-stable-3_5_0 PROBE_AGENT=ccK1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U49-stable-3_5_0/K1/k1.js
// Facts: k1-facts-<run>-<app>.json; each screen k1-<label>-<run>-<app>.json / .png; parts that died: k1-summary.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql} = require('../../../probe');
const {waitForEditorReady} = require('../../../support/richtext.js');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'roster', 'states', 'gate', 'versions', 'entry', 'perm', 'assign', 'own', 'author', 'unsaved', 'issue'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 400));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const FUTURE = '2031-05-04';

/** The workflow panel as data. */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => txt(d).slice(0, 1200));
    if (!root) return {panel: false, others, body: txt(document.body).slice(0, 300)};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`);
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => (txt(b) || b.getAttribute('aria-label')) + (b.disabled ? ' [disabled]' : '')).filter(Boolean) : null);
    const [prim, act, cl, cr] = ['primary-items', 'action-items', 'controls-left', 'controls-right'].map(q);
    const menu = [...root.querySelectorAll('nav a')].map((a) => ({t: (a.textContent || '').trim().replace(/\s+/g, ' '), level: /!px-(7|9)\b/.test(a.className) ? 2 : /!px-(10|12)\b/.test(a.className) ? 3 : 1, visible: vis(a), selected: /bg-selection-dark/.test(a.className)}));
    const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
    const title = prim ? prim.querySelector('iframe[id*="-title-control-en"]') : null;
    const tb = title && title.contentDocument ? title.contentDocument.body : null;
    return {panel: true, header: txt(header), buttons: btns(header), heading: txt(root.querySelector('.pkp-modal-scroll-container h2')), primary: prim ? txt(prim).slice(0, 900) : null,
        primaryButtons: prim ? btns(prim).filter((b) => !/^(Undo|Redo|Bold|Italic|Superscript|Subscript|Underline|Insert|Upload|Source|Numbered|Bullet)/.test(b)).slice(0, 30) : null,
        title: tb ? {text: txt(tb), editable: tb.isContentEditable} : null, fields: prim ? [...prim.querySelectorAll('input:not([type=hidden]), select, textarea')].filter(vis).map((x) => `${x.name || x.id}${x.disabled ? ' [disabled]' : ''}`).slice(0, 30) : null,
        actions: btns(act), left: txt(cl), right: btns(cr), boxes: {left: box(cl), right: box(cr), primary: box(prim), root: box(root)}, menu, others};
}).catch((e) => ({error: String(e.message)}));
const shape = (i) => (i.menu || []).filter((m) => m.visible).map((m) => `${'  '.repeat(m.level - 1)}${m.t}${m.selected ? ' [sel]' : ''}`);

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const W = isOPS ? {publish: 'Post', unpublish: 'Unpost'} : {publish: isOJS ? 'Schedule For Publication' : 'Publish', unpublish: 'Unpublish'};
    const SHORTCUT = /^(Schedule For Publication|Post the preprint|Publish|Post)$/;
    const issuePage = isOJS ? 'Issue' : isOMP ? 'Catalog Entry' : 'Preprint entry';
    const seedFile = outFile('k1-seed.json');
    const facts = {}; const parts = {};
    const fact = (k, v) => { facts[k] = v; console.log(`[k1 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 260)); };
    async function sect(name, fn) {
        const t0 = Date.now();
        try { await fn(); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 5).join(' | ')}; console.log(`[${name} FAILED]`, parts[name].error); }
        record('k1-facts', facts, {merge: true}); record('k1-summary', parts, {merge: true});
    }

    if (on('seed')) await sect('seed', async () => {
        const t = tag(`u49k1${RUN}`); const u = (k) => `${t}${k}`;
        const roles = isOPS
            ? {mgr: ['manager'], mm: ['manager'], ms: ['manager', 'sectionEditor'], se: ['sectionEditor'], sr: ['sectionEditor'], sn: ['sectionEditor'], ma: ['manager', 'author'], mx: ['manager', 'author'], sx: ['sectionEditor', 'author'], au: ['author'], rd: ['reader']}
            : {mgr: ['manager'], mm: ['manager'], ml: ['manager', 'layoutEditor'], ms: ['manager', 'sectionEditor'], mb: ['editor', 'layoutEditor'], ed: ['editor'], ea: ['editor'], er: ['editor'], pe: ['productionEditor'], pa: ['productionEditor'],
                se: ['sectionEditor'], sr: ['sectionEditor'], sn: ['sectionEditor'], ...(isOJS ? {ge: ['guestEditor'], gm: ['guestEditor'], gu: ['guestEditor'], su: ['sectionEditor']} : {}),
                le: ['layoutEditor'], lm: ['layoutEditor'], cm: ['copyeditor'], fc: ['funding'], ma: ['manager', 'author'], mx: ['editor', 'author'], sx: ['sectionEditor', 'author'], au: ['author'], rv: ['externalReviewer'], rd: ['reader']};
        await app.api.createContext({tag: t, context: {contactName: `Contact ${t}`, contactEmail: `${t}c@mail.test`}, users: Object.entries(roles).map(([k, r]) => ({username: u(k), roles: r})),
            ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}),
            ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2027}, {volume: 3, number: 1, year: 2028}]} : {})});
        const as_ = {mm: ['manager'], ms: ['sectionEditor'], ml: ['layoutEditor'], mb: ['editor', 'layoutEditor'], ea: ['editor'], er: ['editor'], pa: ['productionEditor'], se: ['sectionEditor'], sr: ['sectionEditor'], sn: ['sectionEditor'], ge: ['guestEditor'], gm: ['guestEditor'], le: ['layoutEditor'], lm: ['layoutEditor'], cm: ['copyeditor'], fc: ['funding']};
        const flags = {sn: {canChangeMetadata: false}, sr: {recommendOnly: true}, er: {recommendOnly: true}, gm: {canChangeMetadata: true}, lm: {canChangeMetadata: true}, cm: {canChangeMetadata: true}};
        const participants = Object.keys(roles).filter((k) => as_[k]).flatMap((k) => as_[k].map((role) => ({username: u(k), role, ...(flags[k] || {})})));
        const few = participants.filter((p) => [u('se'), u('le')].includes(p.username));
        const subs = {};
        const mk = async (k, spec, who = 'au') => {
            try { const r = await app.api.createSubmission({tag: `${t}${k}`, context: t, submitter: u(who), title: `${k} k1 ${t}`, participants: few, ...spec}); subs[k] = {id: r.submissionId, pub: r.publicationId}; } catch (e) { subs[k] = {error: String(e.message).slice(0, 400)}; }
            console.log(app.name, 'seed', k, JSON.stringify(subs[k]));
        };
        const toP = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']}; const toC = {decisions: ['skipExternalReview']};
        const now = {published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {})};
        const later = {published: true, ...(isOJS ? {issue: {volume: 3, number: 1, year: 2028}} : {datePublished: FUTURE})};
        await mk('P', {...toP, participants}); await mk('D', {...toP, ...now, participants}); await mk('SCH', {...toP, ...later, participants});
        await mk('X', {decisions: [isOPS ? 'decline' : 'initialDecline'], participants}); await mk('EN', {...toP, participants}); await mk('VV', {...toP, ...now, participants});
        for (const k of ['E0', 'E1', 'E2', 'E3', 'UV']) await mk(k, toP);
        await mk('MO', toP, 'ma'); await mk('MX', {...toP, participants: [{username: u('mx'), role: isOPS ? 'manager' : 'editor'}]}, 'mx'); await mk('SX', {...toP, participants: [{username: u('sx'), role: 'sectionEditor'}]}, 'sx'); await mk('SXD', {...toP, ...now, participants: [{username: u('sx'), role: 'sectionEditor'}]}, 'sx');
        if (!isOPS) {
            const ext = {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: []}]};
            await mk('S', {participants}); await mk('R', {...ext, participants}); await mk('C', {...toC, participants}); await mk('CD', {...toC, ...now, participants});
            await mk('GS', {}); await mk('GR', ext); if (isOMP) await mk('GI', {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: []}]}); await mk('GX', {decisions: ['initialDecline']});
        } else await mk('GX', {decisions: ['decline']});
        fs.writeFileSync(seedFile, JSON.stringify({context: t, subs}, null, 2));
        note(`K1 [${app.name}] ${RUN}: scratch context ${t}; subs ${Object.entries(subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
        fact('seed', {context: t, subs});
    });
    if (PARTS.length === 1 && on('seed')) return;
    const {context: t, subs: S} = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    const url = (p) => app.url(`/index.php/${t}/en${p}`);
    const wf = (k) => url(`/dashboard/editorial?workflowSubmissionId=${S[k].id}`);
    const my = (k) => url(`/dashboard/mySubmissions?workflowSubmissionId=${S[k].id}`);
    const publicPath = (k) => url(isOJS ? `/article/view/${S[k].id}` : isOMP ? `/catalog/book/${S[k].id}` : `/preprint/view/${S[k].id}`);
    const {page, close} = await launch(app);
    const errs = []; const bad = []; const browserDialogs = []; const sent = [];
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 220)); });
    page.on('pageerror', (e) => errs.push(`pageerror ${String(e.message).slice(0, 220)}`));
    page.on('response', (r) => {
        const q = r.request();
        if (r.status() >= 400) bad.push(`${r.status()} ${q.method()} ${rel(r.url()).slice(0, 180)}`);
        if (q.method() !== 'GET') sent.push(`${r.status()} ${q.headers()['x-http-method-override'] || q.method()} ${rel(r.url()).replace(/^.*\/api\/v1/, '').slice(0, 140)} ${flat(q.postData(), 200) || ''}`);
    });
    page.on('dialog', async (d) => { browserDialogs.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    const marks = () => ({e: errs.length, b: bad.length, d: browserDialogs.length, s: sent.length});
    const since = (m) => ({errors: errs.slice(m.e), bad: bad.slice(m.b), browserDialogs: browserDialogs.slice(m.d), sent: sent.slice(m.s)});
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`);
    const top = () => page.getByRole('dialog').last();
    const wait = async (ms = 700) => { await idle(page); await page.waitForTimeout(ms); await idle(page); };
    async function settle() {
        await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 15000}).catch(() => {});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 15000}).catch(() => {});
        await wait(500);
    }
    async function snap(label, m = marks()) {
        const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)}));
        const i = await wfInfo(page);
        record(`k1-${label}`, {...s, info: i}); await shot(page, `k1-${label}`).catch(() => {});
        return {url: rel(page.url()), heading: i.heading, header: i.header, buttons: i.buttons, actions: i.actions, left: i.left, right: i.right, boxes: i.boxes, title: i.title, fields: i.fields,
            menu: shape(i), primary: flat(i.primary, 700), primaryButtons: i.primaryButtons, others: i.others, body: i.body, notices: s.notices, ...since(m)};
    }
    async function open(u, label) { const m = marks(); await page.goto(u); await settle(); return snap(label, m); }
    /** One side-menu entry pressed by its text; {missing} when the menu does not list it. */
    async function press(label, snapLabel) {
        const i = await wfInfo(page); const idx = (i.menu || []).map((m, n) => (m.t === label && m.level > 1 && m.visible ? n : -1)).filter((n) => n >= 0).pop();
        if (idx === undefined) return {missing: label};
        const m = marks(); await panel().locator('nav a').nth(idx).click({timeout: 10000}); await wait();
        return snap(snapLabel, m);
    }
    const ta = (label) => press('Title & Abstract', label);
    const as = async (who) => { await signIn(page, who === 'admin' ? 'admin' : `${t}${who}`, {contextPath: t}); await idle(page); };
    const menuButton = () => region('controls-left').getByRole('button', {name: 'All Versions', exact: true});
    async function versionItems() {
        if (!(await menuButton().count())) return null;
        await menuButton().click(); await page.waitForTimeout(500);
        const items = await page.getByRole('menuitem').allInnerTexts(); await menuButton().click(); await page.waitForTimeout(400);
        return items.map((x) => flat(x));
    }
    async function choose(n, label) {
        const m = marks(); await menuButton().click(); await page.waitForTimeout(400);
        await page.getByRole('menuitem', {name: new RegExp(`^Version ${n}:`)}).click(); await page.waitForTimeout(900); await wait();
        return snap(label, m);
    }
    /** One control of a region pressed, then what stands on top. */
    async function pressIn(side, name, label) {
        const b = region(side).getByRole('button', {name, ...(typeof name === 'string' ? {exact: true} : {})}); if (!(await b.count())) return {missing: String(name)};
        await loc(page, `${side}: ${name}`, b); const label_ = flat(await b.first().innerText());
        const m = marks(); await b.first().click({timeout: 8000}); await wait(1500);
        return {pressed: label_, ...await snap(label, m)};
    }
    const right = (name, label) => pressIn('controls-right', name, label);
    /** A button of the window or dialog on top. */
    async function answer(name, label) {
        const b = top().getByRole('button', {name, exact: true}).last(); const m = marks();
        if (!(await b.count())) return {missing: name, offered: await top().getByRole('button').allInnerTexts().catch(() => null)};
        await b.click({timeout: 8000}); await wait(2000);
        return snap(label, m);
    }
    const issueSelect = () => top().locator('select[name="issueId"]');
    const pickIssue = async (vol) => { const v = await issueSelect().locator('option').evaluateAll((os, x) => (os.find((o) => o.textContent.includes(`Vol. ${x} `)) || {}).value, String(vol)); await issueSelect().selectOption(v); };
    const windowText = async () => ({text: flat(await top().innerText().catch(() => null), 900), buttons: (await top().getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x))});
    /** The publish windows walked to the end: OJS's issue window first when it shows. */
    async function publishFlow(prefix, {button = W.publish, issue = 1, confirm = true} = {}) {
        const out = {pressed: await right(button, `${prefix}-window`)}; if (out.pressed.missing) return out;
        if (isOJS && await issueSelect().count()) { out.issueWindow = await windowText(); await pickIssue(issue); out.issueSaved = await answer('Save', `${prefix}-issue-saved`); }
        out.window = await windowText();
        if (confirm) for (const n of ['Publish', 'Post', 'Schedule For Publication']) if (await top().getByRole('button', {name: n, exact: true}).count() && out.window.buttons.length < 6) { out.confirmed = n; out.after = await answer(n, `${prefix}-after`); break; }
        return out;
    }
    const closeTop = async () => { const b = top().getByRole('button', {name: 'Close', exact: true}).first(); await b.click({timeout: 6000}).catch(() => {}); await wait(900); };
    const okAny = async () => { const b = page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}); if (await b.count()) { await b.first().click({timeout: 5000}).catch(() => {}); await wait(700); return true; } return false; };
    async function typeTitle(text) {
        const id = await page.evaluate(() => (window.tinymce ? window.tinymce.get().map((e) => e.id).filter((x) => /-title-control-en/i.test(x)).pop() : null)); if (!id) return null;
        await waitForEditorReady(page, id); const body = page.frameLocator(`[id="${id}_ifr"]`).locator('body');
        for (let n = 0; n < 4; n++) { await body.click(); await page.waitForTimeout(300); await body.press('ControlOrMeta+A'); await body.pressSequentially(text); await page.waitForTimeout(400); if ((await body.innerText()).trim() === text) break; }
        return flat(await body.innerText());
    }
    const saveButton = () => region('primary-items').getByRole('button', {name: 'Save', exact: true});
    const db = (k) => ({submission: sql(app, `select status, stage_id, current_publication_id from submissions where submission_id=${S[k].id}`), publications: String(sql(app, `select publication_id, version, status, date_published${isOJS ? ', issue_id' : ''} from publications where submission_id=${S[k].id} order by publication_id`)).split('\n')});
    /** A public page read by a visitor who is not signed in. */
    async function visitor(path) {
        const c = await page.context().browser().newContext(); const p = await c.newPage();
        try { const r = await p.goto(path); return {status: r && r.status(), title: await p.title(), text: flat(await p.locator('body').innerText(), 500)}; } finally { await c.close(); }
    }
    /** The "Permissions" box of a participant's "Edit Assignment" window, on the Production entry; `set` ticks or unticks it. */
    async function permission(k, who, label, set) {
        await page.goto(wf(k)); await settle(); const p = await press('Production', `${label}-stage`);
        const out = {stage: p.heading, participants: (await region('secondary-items').locator('li').allInnerTexts()).map((x) => flat(x, 120))};
        const row = region('secondary-items').locator('li').filter({hasText: `${t}${who}`}).first();
        await row.locator('button[aria-haspopup="menu"]').click(); await page.waitForTimeout(500); out.menu = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x));
        await page.getByRole('menuitem', {name: 'Edit', exact: true}).click();
        const win = page.getByRole('dialog', {name: 'Edit Assignment', exact: true}); await win.getByRole('button', {name: 'OK', exact: true}).waitFor({timeout: 30000}); await wait(500);
        const box = win.locator('input[name="canChangeMetadata"]'); out.ticked = (await box.count()) ? await box.isChecked() : 'no box'; out.window = flat(await win.innerText(), 600);
        const s = await screen(page); record(`k1-${label}`, s); await shot(page, `k1-${label}`).catch(() => {}); await loc(page, 'Edit Assignment: the Permissions box', box);
        if (set !== undefined) { const m = marks(); await box.setChecked(set); await win.getByRole('button', {name: 'OK', exact: true}).click(); await wait(1500); const s2 = await screen(page); record(`k1-${label}-ok`, s2); await shot(page, `k1-${label}-ok`).catch(() => {}); out.saved = {set, ...since(m), notices: s2.notices, windowStays: (await win.count()) ? {ticked: (await win.locator('input[name="canChangeMetadata"]').count()) ? await win.locator('input[name="canChangeMetadata"]').isChecked() : null, text: flat(await win.innerText(), 500)} : null}; } else { await win.getByRole('link', {name: 'Cancel', exact: true}).click().catch(() => {}); await wait(700); }
        out.db = sql(app, `select sa.can_change_metadata from stage_assignments sa join users u on u.user_id=sa.user_id where sa.submission_id=${S[k].id} and u.username='${t}${who}'`);
        return out;
    }
    /** The Author on "Title & Abstract": the notice, the form, and with `save` a title typed and saved, then reloaded. */
    async function authorView(k, label, save) {
        await as('au'); const o = {landing: await open(my(k), `${label}-land`)}; o.ta = await ta(`${label}-ta`); o.items = await versionItems();
        if (save) { o.canSave = await saveButton().count(); if (o.canSave) { const m = marks(); o.typed = await typeTitle(save); o.enabled = await saveButton().last().isEnabled(); if (o.enabled) { await saveButton().last().click(); await wait(2000); } o.after = await snap(`${label}-saved`, m); await page.reload(); await settle(); o.reloaded = await ta(`${label}-reloaded`); } }
        return o;
    }

    try {
        if (on('roster')) await sect('roster', async () => {
            const three = ['P', 'D', 'SCH']; const two = ['P', 'D'];
            const plan = isOPS ? {mgr: three, mm: two, admin: three, ms: two, se: three, sr: two, sn: two, au: three, rd: ['P']}
                : {mgr: three, mm: two, admin: three, ed: three, ea: two, er: three, pe: three, pa: two, ml: two, ms: two, mb: two, se: three, sr: two, sn: two, ...(isOJS ? {ge: three, gm: two} : {}), le: three, lm: two, cm: ['C', 'CD', 'P'], fc: ['R', 'P'], au: three, rv: ['P'], rd: ['P']};
            for (const [who, ks] of Object.entries(plan)) {
                await as(who);
                for (const k of ks) {
                    const l = `ro-${who}-${k}`; const o = {landing: await open((who === 'au' ? my : wf)(k), l)};
                    const err = await okAny(); if (err) o.errorClosed = true;
                    o.production = await press('Production', `${l}-prod`); if (await okAny()) o.errorOnProduction = true;
                    if (!o.production.missing) o.shortcut = await pressIn('action-items', SHORTCUT, `${l}-shortcut`);
                    if (who !== 'rv' && who !== 'rd') { await okAny(); o.ta = await ta(`${l}-ta`); if (!o.ta.missing) o.items = await versionItems(); }
                    fact(`roster:${who}:${k}`, o);
                }
            }
        });

        if (on('states')) await sect('states', async () => {
            await as('mgr');
            for (const k of isOPS ? ['P', 'X', 'D', 'SCH'] : ['S', 'R', 'C', 'P', 'X', 'D', 'CD', 'SCH']) {
                const o = {landing: await open(wf(k), `st-${k}`)};
                for (const e of ['Submission', 'Copyediting', 'Production']) { const r = await press(e, `st-${k}-${e}`); if (!r.missing) o[e] = {actions: r.actions, heading: r.heading, primary: flat(r.primary, 160)}; }
                for (const e of ['Contributors', issuePage, 'Title & Abstract']) o[e] = await press(e, `st-${k}-${e.replace(/\W+/g, '')}`);
                if ((o['Title & Abstract'].right || []).includes('Preview')) {
                    const m = marks(); const popup = page.context().waitForEvent('page', {timeout: 6000}).catch(() => null); await region('controls-right').getByRole('button', {name: 'Preview', exact: true}).click(); const pop = await popup; await wait(1500); const q = pop || page;
                    o.preview = {newTab: !!pop, url: rel(q.url()), title: await q.title(), text: flat(await q.locator('body').innerText(), 300), ...since(m)}; if (pop) await pop.close();
                }
                fact(`states:${k}`, o);
            }
        });

        if (on('gate')) await sect('gate', async () => {
            await as('mgr');
            for (const k of isOPS ? ['GX'] : ['GS', 'GR', ...(isOMP ? ['GI'] : []), 'GX']) {
                const o = {db0: db(k)}; await open(wf(k), `ga-${k}`); o.ta = await ta(`ga-${k}-ta`);
                o.flow = await publishFlow(`ga-${k}`, {confirm: false}); await closeTop(); o.closed = await snap(`ga-${k}-closed`); o.db1 = db(k);
                fact(`gate:${k}`, o);
            }
        });

        if (on('versions')) await sect('versions', async () => {
            const o = {}; const button = isOPS ? 'Post' : 'Publish';
            const both = async (l, n) => { await open(wf('VV'), `${l}-open`); const r = {newest: await ta(`${l}-newest`)}; r.items = await versionItems(); for (let v = 1; v <= n; v++) r[`v${v}`] = await choose(v, `${l}-v${v}`); r.production = await press('Production', `${l}-prod`); r.db = db('VV'); return r; };
            const others = async (l) => { const r = {}; for (const who of ['se', ...(isOPS ? [] : ['le', 'ml']), ...(isOJS ? ['ge'] : []), 'au']) { await as(who); await open((who === 'au' ? my : wf)('VV'), `${l}-${who}`); const x = {newest: await ta(`${l}-${who}-ta`)}; x.items = await versionItems(); x.v1 = await choose(1, `${l}-${who}-v1`); x.v2 = await choose(2, `${l}-${who}-v2`); r[who] = x; } await as('mgr'); return r; };
            await as('mgr'); await open(wf('VV'), 've-VV'); o.v1 = await ta('ve-ta'); o.window = await right('Create New Version', 've-create'); o.windowText = await windowText(); o.created = await answer('Yes', 've-created');
            o.one = await both('ve-1', 2); o.oneOthers = await others('ve-1');
            await open(wf('VV'), 've-p2'); await ta('ve-p2-ta'); o.publish2 = await publishFlow('ve-pub2', {button}); o.two = await both('ve-2', 2); o.twoOthers = await others('ve-2');
            await open(wf('VV'), 've-u2'); await ta('ve-u2-ta'); await right(W.unpublish, 've-unpub2'); o.unpub2 = await answer(W.unpublish, 've-unpub2-done'); o.three = await both('ve-3', 2);
            await open(wf('VV'), 've-u1'); await ta('ve-u1-ta'); await choose(1, 've-u1-v1'); await right(W.unpublish, 've-unpub1'); o.unpub1 = await answer(W.unpublish, 've-unpub1-done'); o.four = await both('ve-4', 2);
            await open(wf('VV'), 've-p2b'); await ta('ve-p2b-ta'); await choose(2, 've-p2b-v2'); o.publish2b = await publishFlow('ve-pub2b'); o.five = await both('ve-5', 2);
            await open(wf('VV'), 've-c3'); await ta('ve-c3-ta'); await right('Create New Version', 've-create3'); o.created3 = await answer('Yes', 've-created3'); o.six = await both('ve-6', 3);
            fact('versions', o);
        });

        if (on('entry')) await sect('entry', async () => {
            const plan = isOPS ? ['mgr', 'admin', 'ms', 'se', 'sr', 'sn', 'au'] : ['mgr', 'admin', 'ed', 'ea', 'er', 'pa', 'ml', 'se', 'sr', 'sn', ...(isOJS ? ['ge', 'gm'] : []), 'le', 'lm', 'au'];
            let vol = 1;
            const page_ = async (who, k, l, act) => {
                await open((who === 'au' ? my : wf)(k), l); const o = {page: await press(issuePage, `${l}-page`)}; if (o.page.missing) return o;
                if (!act) return o;
                if (isOJS) {
                    const m = marks(); const b = region('primary-items').getByRole('button', {name: /^(Assign to Issue|Change Issue)$/});
                    if (await b.count()) { o.issueButton = flat(await b.first().innerText()); await b.first().click(); await wait(1500); o.issueWindow = {...await windowText(), chosen: await issueSelect().evaluate((s) => s.options[s.selectedIndex].text.trim()).catch(() => null)}; await snap(`${l}-issue-window`); if (await issueSelect().count()) { vol = vol === 1 ? 2 : 1; await pickIssue(vol); o.issueSaved = await answer('Save', `${l}-issue-saved`); o.chose = vol; if (await issueSelect().count()) await closeTop(); } else await closeTop(); o.issueTraffic = since(m); o.db = db(k); }
                    await open(wf(k), `${l}-re`); o.reloaded = await press(issuePage, `${l}-re-page`);
                }
                const f = region('primary-items').locator('[name="urlPath"]').first(); o.saveOffered = await saveButton().count(); o.urlField = await f.count();
                if (o.urlField) { o.fieldEnabled = await f.isEnabled(); if (o.fieldEnabled) await f.fill(`k1-${who}`); if (o.saveOffered) { o.saveEnabled = await saveButton().last().isEnabled(); if (o.saveEnabled) { const m = marks(); await saveButton().last().click(); await wait(2000); o.save = await snap(`${l}-saved`, m); } } }
                o.dbPath = String(sql(app, `select setting_value from publication_settings where publication_id=${S[k].pub} and setting_name='urlPath'`)); o.dbPathColumn = String(sql(app, `select url_path from publications where publication_id=${S[k].pub}`));
                return o;
            };
            for (const who of plan) { await as(who); fact(`entry:${who}`, await page_(who, 'EN', `en-${who}`, true)); }
            if (!isOPS) { await as('cm'); fact('entry:cm', await page_('cm', 'C', 'en-cm', false)); }
            await as('mgr'); for (const k of ['D', 'SCH']) fact(`entry:mgr:${k}`, await page_('mgr', k, `en-mgr-${k}`, false));
            await as('se'); for (const k of ['D', 'SCH']) fact(`entry:se:${k}`, await page_('se', k, `en-se-${k}`, false));
        });

        if (on('perm')) await sect('perm', async () => {
            // E0: the box as it stands by default. E1: publish, unpublish. E2: schedule, unschedule. E3: version 1 published, version 2 not.
            const T = (x) => `Author's title ${x} ${t}`; const o = {};
            await as('mgr'); o.default = await permission('E0', 'au', 'pe-E0'); o.defaultAuthor = await authorView('E0', 'pe-E0-au', T('E0'));
            await as('mgr'); const e1 = {ticked: await permission('E1', 'au', 'pe-E1-tick', true)}; e1.read = await permission('E1', 'au', 'pe-E1-read'); e1.seBefore = await permission('E1', 'se', 'pe-E1-se'); e1.author = await authorView('E1', 'pe-E1-au', T('one'));
            await as('mgr'); await open(wf('E1'), 'pe-E1'); await ta('pe-E1-ta'); e1.publish = await publishFlow('pe-E1-pub'); e1.db = db('E1'); e1.visitor = await visitor(publicPath('E1')); e1.afterPublish = await permission('E1', 'au', 'pe-E1-pubbed'); e1.seAfter = await permission('E1', 'se', 'pe-E1-se2'); e1.authorPublished = await authorView('E1', 'pe-E1-au2', T('two'));
            await as('mgr'); await open(wf('E1'), 'pe-E1-u'); await ta('pe-E1-u-ta'); e1.unpubWindow = await right(W.unpublish, 'pe-E1-unpub'); e1.unpub = await answer(W.unpublish, 'pe-E1-unpubbed'); e1.afterUnpublish = await permission('E1', 'au', 'pe-E1-unread'); e1.authorUnpublished = await authorView('E1', 'pe-E1-au3', T('three'));
            await as('se'); e1.tickedBySe = await permission('E1', 'au', 'pe-E1-tick2', true); e1.reReadBySe = await permission('E1', 'au', 'pe-E1-tick2b'); e1.authorAfterSe = await authorView('E1', 'pe-E1-au4', T('four'));
            await as('mgr'); e1.tickedAgain = await permission('E1', 'au', 'pe-E1-tick3', true); e1.authorAgain = await authorView('E1', 'pe-E1-au5', T('five')); fact('perm:E1', e1);
            await as('mgr'); const e2 = {ticked: await permission('E2', 'au', 'pe-E2-tick', true)};
            await open(wf('E2'), 'pe-E2');
            if (!isOJS) { await press(issuePage, 'pe-E2-entry'); await region('primary-items').locator('[name="datePublished"]').first().fill(FUTURE); await saveButton().last().click(); await wait(1800); }
            await ta('pe-E2-ta'); e2.schedule = await publishFlow('pe-E2-sched', {issue: 2}); e2.db = db('E2'); e2.visitor = await visitor(publicPath('E2')); e2.afterSchedule = await permission('E2', 'au', 'pe-E2-schedd'); e2.authorScheduled = await authorView('E2', 'pe-E2-au', T('two'));
            await as('mgr'); await open(wf('E2'), 'pe-E2-u'); await ta('pe-E2-u-ta'); e2.unschedWindow = await right('Unschedule', 'pe-E2-unsched'); e2.unsched = await answer('Unschedule', 'pe-E2-unschedd'); e2.afterUnschedule = await permission('E2', 'au', 'pe-E2-unread'); e2.authorUnscheduled = await authorView('E2', 'pe-E2-au2', T('three'));
            await as(isOPS ? 'mgr' : 'ed'); e2.tickedAgain = await permission('E2', 'au', 'pe-E2-tick2', true); e2.authorAgain = await authorView('E2', 'pe-E2-au3', T('four')); fact('perm:E2', e2);
            await as('mgr'); const e3 = {ticked: await permission('E3', 'au', 'pe-E3-tick', true)}; await open(wf('E3'), 'pe-E3'); await ta('pe-E3-ta'); await publishFlow('pe-E3-pub'); await open(wf('E3'), 'pe-E3-v'); await ta('pe-E3-v-ta'); await right('Create New Version', 'pe-E3-create'); e3.created = await answer('Yes', 'pe-E3-created');
            e3.read = await permission('E3', 'au', 'pe-E3-read'); e3.author = await authorView('E3', 'pe-E3-au', T('two')); await as('mgr'); e3.tickedAgain = await permission('E3', 'au', 'pe-E3-tick2', true); e3.authorTicked = await authorView('E3', 'pe-E3-au2', T('three'));
            await as('mgr'); await open(wf('E3'), 'pe-E3-w'); await ta('pe-E3-w-ta'); await choose(1, 'pe-E3-w-v1'); await right(W.unpublish, 'pe-E3-unpub'); e3.unpub = await answer(W.unpublish, 'pe-E3-unpubbed'); e3.afterUnpublish = await permission('E3', 'au', 'pe-E3-unread'); e3.authorNone = await authorView('E3', 'pe-E3-au3', T('four')); fact('perm:E3', e3); fact('perm:E0', o);
        });

        if (on('assign') && isOJS) await sect('assign', async () => {
            await as('mgr'); const o = {}; await open(wf('E0'), 'as-E0'); await press('Production', 'as-E0-prod'); await region('secondary-items').getByRole('button', {name: 'Assign', exact: true}).click();
            const win = page.getByRole('dialog').filter({has: page.locator('select[name="filterUserGroupId"]')}).last(); await win.locator('select[name="filterUserGroupId"]').waitFor({timeout: 30000}); await wait(800);
            for (const [who, label] of [['gu', /guest editor/i], ['su', /section editor/i]]) {
                const opts = await win.locator('select[name="filterUserGroupId"] option').evaluateAll((x) => x.map((y) => [y.value, y.textContent.trim()])); const v = (opts.find((x) => label.test(x[1])) || [])[0]; o.roles = opts.map((x) => x[1]);
                await win.locator('select[name="filterUserGroupId"]').selectOption(v); await wait(500); await win.getByRole('button', {name: 'Search', exact: true}).click(); await wait(1200);
                await win.locator('tr').filter({hasText: `${t}${who}`}).locator('input[name="userId"]').first().click(); await wait(700); const box = win.locator('input[name="canChangeMetadata"]');
                o[who] = {visible: await box.isVisible(), ticked: await box.isChecked(), recommend: await win.locator('input[name="recommendOnly"]').isChecked().catch(() => null)}; const s = await screen(page); record(`k1-as-${who}`, s); await shot(page, `k1-as-${who}`).catch(() => {});
            }
            fact('assign', o);
        });

        if (on('own')) await sect('own', async () => {
            for (const [who, k] of [['ma', 'MO'], ['mx', 'MX'], ['sx', 'SX'], ['sx', 'SXD']]) {
                await as(who); const o = {editorial: await open(wf(k), `ow-${k}`)}; o.error = await okAny(); o.production = await press('Production', `ow-${k}-prod`); o.error2 = await okAny();
                o.shortcut = o.production.missing ? null : await pressIn('action-items', SHORTCUT, `ow-${k}-shortcut`); o.ta = await ta(`ow-${k}-ta`);
                if (!o.ta.missing && (o.ta.right || []).includes(W.publish)) { o.flow = await publishFlow(`ow-${k}`, {confirm: true}); o.end = await snap(`ow-${k}-end`); o.db = db(k); await page.reload(); await settle(); o.reloaded = await ta(`ow-${k}-reloaded`); }
                o.mine = await open(my(k), `ow-${k}-my`); o.mineTa = await ta(`ow-${k}-my-ta`); fact(`own:${k}`, o);
            }
        });

        if (on('author') && isOPS) await sect('author', async () => {
            const o = {}; await as('au'); await page.goto(url(`/submission?id=${S.E0.id}`)); await wait(1200); record('k1-au-complete', await screen(page)); await shot(page, 'k1-au-complete').catch(() => {}); o.complete = {url: rel(page.url()), text: flat(await page.locator('main').innerText().catch(() => page.locator('body').innerText()), 900)};
            await as('mgr'); await page.goto(url(`/submission?id=${S.E0.id}`)); await wait(1200); o.completeManager = {url: rel(page.url()), text: flat(await page.locator('body').innerText(), 900)};
            const link = page.locator('main a').filter({hasText: 'post your preprint'}); o.postLink = {href: rel(await link.getAttribute('href'))}; await link.click(); await settle(); o.postLink.opens = await snap('au-post-link');
            o.settings = {};
            for (const p of ['context', 'website', 'workflow', 'distribution', 'access']) {
                await page.goto(url(`/management/settings/${p}`)); await wait(1200); const seen = []; const tops = page.locator('main [role="tablist"]').first().locator('[role="tab"]'); const n = await tops.count();
                const readPanel = async (path) => { const s = await screen(page); record(`k1-set-${p}-${path.replace(/\W+/g, '')}`, s); seen.push({path, hits: String((s.text && s.text.main) || '').split('\n').map((x) => x.trim()).filter((x) => /\b(post|posts|posted|posting|screening|moderat\w*)\b/i.test(x)).slice(0, 25)}); };
                for (let a = 0; a < n; a++) {
                    await tops.nth(a).click(); await wait(700); const name = flat(await tops.nth(a).innerText());
                    const inner = page.locator('main [role="tabpanel"]:visible [role="tablist"]:visible').first().locator('[role="tab"]:visible'); const m = await inner.count();
                    if (!m) await readPanel(name); for (let b = 0; b < m; b++) { const nm = flat(await inner.nth(b).innerText()); await inner.nth(b).click(); await wait(700); await readPanel(`${name} > ${nm}`); }
                }
                o.settings[p] = seen;
            }
            fact('author', o);
        });

        if (on('unsaved')) await sect('unsaved', async () => {
            await as('mgr'); const o = {}; await open(wf('UV'), 'un-UV'); await ta('un-ta'); o.typed = await typeTitle(`Typed not saved ${t}`); o.flow = await publishFlow('un', {confirm: false}); await closeTop(); o.closed = await snap('un-closed');
            o.away = await press('Contributors', 'un-away'); o.back = await ta('un-back'); o.typed2 = await typeTitle(`Typed again ${t}`); o.flow2 = await publishFlow('un2'); o.after = await snap('un-after'); await page.reload(); await settle(); o.reloaded = await ta('un-reloaded'); o.visitor = await visitor(publicPath('UV')); fact('unsaved', o);
        });

        if (on('issue') && isOJS) await sect('issue', async () => {
            await as('mgr'); const o = {before: await open(wf('SCH'), 'is-before'), visitor0: await visitor(publicPath('SCH'))}; o.ta = await ta('is-before-ta');
            await page.goto(url('/manageIssues#futureIssues')); await wait(1500); record('k1-is-list', await screen(page)); const row = page.locator('tr.gridRow').filter({hasText: 'Vol. 3 No. 1'}).first(); await row.locator('a.show_extras').click(); await wait(500);
            const m = marks(); await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Publish Issue', exact: true}).click(); await wait(1500); o.window = await windowText(); await shot(page, 'k1-is-window').catch(() => {});
            const mail = top().locator('input[name="sendIssueNotification"]'); if (await mail.count()) await mail.uncheck(); await top().getByRole('button', {name: 'OK', exact: true}).click(); await wait(2500); o.traffic = since(m);
            o.after = await open(wf('SCH'), 'is-after'); o.taAfter = await ta('is-after-ta'); o.visitor = await visitor(publicPath('SCH')); o.db = db('SCH'); fact('issue', o);
        });
    } finally {
        record('k1-facts', {...facts, [`errs:${PARTS.join('+')}`]: errs, [`bad:${PARTS.join('+')}`]: bad, [`browserDialogs:${PARTS.join('+')}`]: browserDialogs}, {merge: true});
        await close();
    }
});
