// U35 "Stage participants" on stable-3_5_0, claim check chunk K4: "Edit Assignment", the two limits, "Remove" and "Notify"
// (the Fields tables of those two windows, Rules 8 to 11, Side effects "On Edit" and "On Remove", register A1, A7, A12,
// A16, OPS4), on OJS, OMP and OPS.
// Entry script; it reads no other script, only the version's page object ProfilePage.js. No assertions: every screen is
// saved with screen() as <part>-<nn>-<name>-<run>-<app>.json (and .png), a part's own facts are in
// <part>-facts-<run>-<app>.json, a step that throws leaves a FAILED line and an entry in the part's `failed`, and the
// process still ends with 0.
//
// Re-run, twice (PROBE_RUN=s1, then s2), the version's probe servers up:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U35-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=seed,edit \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U35-stable-3_5_0/K4/k4.js
// PART (comma separated; the default is every part, in this order). "seed" comes first in every run: it writes the state
// file k4-own-state-<run>-<app>.json, which the other parts read.
//   seed     context A (everything), context J (OJS OMP: the manager role saved, so it works on every stage), submissions
//   edit     Rule 8 per viewer and row: the window, the boxes; a person with two assignments on each stage; the
//            "No changes can be made to this participant" window
//   save     "OK" per viewer (manager, Editor, Production editor, Section Editor, Guest Editor), the row on the same page
//            and after a reload, the notice, the log, the mailbox; "OK" with nothing touched
//   nochange "OK" and "Cancel" on the "No changes…" window, the assignment before and after, the log
//   ways     the ways out of "Edit Assignment" (untouched, changed) and of "Remove Participant"
//   limits   Rule 9: a recommending editor's buttons on every stage, with and without a deciding one; the metadata
//            permission and the Author's "Title & Abstract"
//   remove   Rule 10 as the manager and as a Section Editor: every row kind, every stage, mailboxes, the log, own rows
//   notice   (OJS OMP) the Copyediting and Production notice box after the person sent the request is removed
//   noticeend (OJS OMP) the same box after the manager deletes the request discussion (needs `notice` first)
//   needs    the last editor removed, on the Submission and the Review stage
//   notify   the "Notify" window, empty, blank list, a predefined message, set back to blank, to oneself; every stage
//   leave    the ways out of "Notify", per role
//   place    where "Notification sent to users." shows: ten presses and more on one page, after "Edit", "Assign", a load
//   optout   A16: the Notifications tab's two boxes, the email's "unsubscribe" link, "Notify", "Assign", "Add discussion"
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, idle, tag, outFile} = require('../../../probe');
const {ProfilePage} = require(path.join(__dirname, '../../../pages/ProfilePage.js'));

const ALL = ['seed', 'edit', 'save', 'nochange', 'ways', 'limits', 'remove', 'notice', 'noticeend', 'needs', 'notify', 'leave', 'place', 'optout'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const log = (...a) => console.log(...a);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 400));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const RO = 'Only allowed to recommend an editorial decision';

// Reads the page every 100 ms: the notices at the top right (with their place) and the stage's "Notification" box.
const SAMPLER = () => {
    window.__k4 = {on: false, seen: []};
    setInterval(() => {
        const s = window.__k4;
        if (!s.on) return;
        const vis = (e) => e.getClientRects().length > 0;
        const flat = (e) => (e.innerText || '').replace(/\s+/g, ' ').trim();
        const toasts = [...document.querySelectorAll('.app__notifications .pkpNotification')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return {text: flat(e), right: Math.round(window.innerWidth - r.right), top: Math.round(r.top)}; });
        const boxes = [...document.querySelectorAll('h3')].filter((h) => vis(h) && /^\s*Notification\s*$/.test(h.innerText)).map((h) => flat(h.parentElement));
        const windows = [...document.querySelectorAll('[role=dialog]')].filter(vis).length;
        const now = {toasts: toasts.map((x) => x.text), boxes, windows};
        const last = s.seen[s.seen.length - 1];
        const key = JSON.stringify(now);
        if (!last || last.key !== key) s.seen.push({ms: Date.now() - s.t0, key, ...now, place: toasts.map((x) => [x.right, x.top])});
    }, 100);
};

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const sf = outFile('k4-own-state.json');
    const sc = fs.existsSync(sf) ? JSON.parse(fs.readFileSync(sf, 'utf8')) : {};
    const save = () => fs.writeFileSync(sf, JSON.stringify(sc, null, 2));
    const SE = isOMP ? 'Series editor' : isOPS ? 'Moderator' : 'Section editor';
    const LETTER = isOPS ? 'Editor Assigned' : 'Assign Editor';
    const DISC1 = isOPS ? 'Discussion (Production)' : 'Discussion (Submission)';
    const W1 = isOPS ? 'workflow_5' : 'workflow_1', W4 = isOPS ? 'workflow_5' : 'workflow_4';

    // ------------------------------------------------------------------------------------------------ seed
    if (PARTS.includes('seed') && !sc.A) {
        const t = tag('u35k4');
        const people = (x) => {
            const U = (k, roles, g, f) => ({username: `${x}${k}`, roles, givenName: g, familyName: f});
            const list = [U('mgr', ['manager'], 'Mira', 'Manager'), U('au', ['author'], 'Ava', 'Author'), U('se', ['sectionEditor'], 'Sam', 'Section'), U('se2', ['sectionEditor'], 'Sue', 'Second'),
                U('ser', ['sectionEditor'], 'Rex', 'Recommender'), U('msd', ['manager', 'sectionEditor'], 'Moe', 'Both'), U('spare', ['sectionEditor'], 'Sid', 'Spare'),
                U('oe', ['sectionEditor'], 'Oda', 'Optout'), U('oa', ['sectionEditor'], 'Olaf', 'Assignee'), U('on', ['sectionEditor'], 'Ona', 'Notenabled'), U('oc', ['sectionEditor'], 'Otto', 'Control')];
            if (isOPS) list.push(U('ed', ['manager'], 'Mona', 'Othermanager'), U('edr', ['manager'], 'Erin', 'Recmanager'), U('dual', ['sectionEditor', 'author'], 'Dana', 'Dual'));
            else list.push(U('ed', ['editor'], 'Eddie', 'Editor'), U('edr', ['editor'], 'Erin', 'Receditor'), U('pe', ['productionEditor'], 'Pat', 'Production'), U('per', ['productionEditor'], 'Pia', 'Recproduction'),
                U('ce', ['copyeditor'], 'Cora', 'Copy'), U('le', ['layoutEditor'], 'Leo', 'Layout'), U('dual', ['sectionEditor', 'copyeditor'], 'Dana', 'Dual'), U('mix', ['productionEditor', 'sectionEditor'], 'Max', 'Mixed'));
            if (isOJS) list.push(U('ge', ['guestEditor'], 'Gil', 'Guest'), U('ge2', ['guestEditor'], 'Gia', 'Guesttwo'));
            return list;
        };
        sc.t = t;
        const ctx = async (key, x, extra) => {
            const users = people(x);
            const c = await app.api.createContext({tag: x, context: {name: `U35 K4 ${key} ${t}`, contactName: 'K4 Contact', contactEmail: `${x}contact@mail.test`}, ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), users, ...(extra || {})});
            sc[key] = {path: c.path || x, x, name: `U35 K4 ${key} ${t}`, u: Object.fromEntries(users.map((y) => [y.username.slice(x.length), `${y.givenName} ${y.familyName}`])), s: {}};
            save();
        };
        const mk = async (key, name, decisions, parts) => {
            const C = sc[key];
            const participants = parts.map(([k, role, extra]) => ({username: `${C.x}${k}`, role, ...(extra || {})}));
            const title = `K4 ${name} ${t}`;
            const r = await app.api.createSubmission({tag: `${C.x}${name.toLowerCase()}`.slice(0, 32), context: C.path, submitter: `${C.x}au`, title, participants, ...(decisions.length ? {decisions} : {})});
            C.s[name] = {id: r.submissionId, stage: r.stageId, rounds: r.reviewRounds || [], title};
            save(); log(`[seed] ${key}.${name} #${r.submissionId} stage ${r.stageId}`);
        };
        const S = 'sectionEditor', E = isOPS ? 'manager' : 'editor', R = {recommendOnly: true};
        await ctx('A', t);
        if (isOPS) {
            await mk('A', 'E', [], [['ed', E], ['edr', E, R], ['se', S], ['se2', S], ['ser', S, R], ['msd', S]]);
            await mk('A', 'R', [], [['ed', E], ['se', S], ['se2', S], ['dual', S], ['dual', 'author']]);
            await mk('A', 'R2', [], [['ed', E], ['se', S], ['se2', S], ['dual', S], ['dual', 'author']]);
            await mk('A', 'S', [], [['se', S], ['se2', S], ['ser', S, R], ['edr', E, R], ['oe', S], ['on', S], ['oc', S]]);
            await mk('A', 'Alone', [], [['ser', S, R], ['edr', E, R]]);
            await mk('A', 'N1', [], [['se', S], ['ed', E]]);
        } else {
            const COPY = ['sendExternalReview', 'accept'], REV = ['sendExternalReview'], PROD = [...COPY, 'sendToProduction'];
            const all = [['ed', E], ['edr', E, R], ['pe', 'productionEditor'], ['per', 'productionEditor', R], ['se', S], ['se2', S], ['ser', S, R], ['msd', S], ['ce', 'copyeditor'], ...(isOJS ? [['ge', 'guestEditor'], ['ge2', 'guestEditor']] : [])];
            await mk('A', 'E', COPY, all);
            await mk('A', 'Mix', COPY, [['mix', 'productionEditor', R], ['mix', S], ['se', S], ['ed', E]]);
            await mk('A', 'R', COPY, [['ed', E], ['se', S], ['se2', S], ['ce', 'copyeditor'], ['dual', S], ['dual', 'copyeditor']]);
            await mk('A', 'R2', COPY, [['ed', E], ['se', S], ['se2', S], ['ce', 'copyeditor'], ['dual', S], ['dual', 'copyeditor']]);
            await mk('A', 'S', [], [['se', S], ['se2', S], ['ser', S, R], ['edr', E, R], ['oe', S], ['on', S], ['oc', S]]);
            await mk('A', 'Alone', REV, [['ser', S, R], ['edr', E, R]]);
            await mk('A', 'V', REV, [['se', S], ['ser', S, R], ['edr', E, R]]);
            if (isOMP) await mk('A', 'I', ['sendInternalReview'], [['se', S], ['ser', S, R], ['edr', E, R]]);
            await mk('A', 'P', PROD, [['se', S], ['ser', S, R], ['edr', E, R], ['le', 'layoutEditor']]);
            await mk('A', 'C', COPY, [['se', S], ['ce', 'copyeditor']]);
            await mk('A', 'N1', [], [['se', S], ['ed', E]]);
            await mk('A', 'N2', REV, [['se', S]]);
            await mk('A', 'N3', [], [['se', S], ['ser', S, R]]);
            await ctx('J', `${t}j`, {roles: {manager: {masthead: false}}});
            await mk('J', 'M', [], [['mgr', 'manager', R], ['ed', E], ['se', S]]);
        }
        record('own-seed', sc);
    }
    if (!sc.A) { log('[k4] no context; run the seed part first'); return; }
    const A = sc.A;

    // ------------------------------------------------------------------------------------------------ helpers
    const nm = (k, C = A) => C.u[k];
    const mail = (k, C = A) => `${C.x}${k}@mail.test`;
    const at = (name, key, C = A) => app.url(`/index.php/${C.path}/dashboard/editorial?workflowSubmissionId=${C.s[name].id}${key ? `&workflowMenuKey=${key}` : ''}`);
    const roundKey = (name, stage, C = A) => { const r = C.s[name].rounds.find((x) => x.stageId === stage); return r ? `workflow_${stage}_${r.id}` : `workflow_${stage}`; };
    const wf = (page) => page.locator('[role="dialog"]:visible').first();

    const part = async (name, fn) => {
        if (!PARTS.includes(name)) return;
        const F = {part: name, failed: {}};
        let n = 0;
        const P = {
            F, dialogs: [], answer: 'accept', page: null, who: null, _close: null,
            async as(k, C = A) {
                await P.out();
                const {page, context, close} = await launch(app);
                await context.addInitScript(SAMPLER);
                page.on('dialog', async (d) => {
                    const leave = d.type() === 'beforeunload';
                    const answer = leave ? 'accept' : P.answer;
                    P.dialogs.push({type: d.type(), message: d.message(), answer});
                    if (answer === 'accept') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {});
                });
                P.page = page; P._close = close; P.who = k;
                await signIn(page, `${C.x}${k}`, {contextPath: C.path}); await idle(page);
                return page;
            },
            async out() { if (P._close) { await P._close().catch(() => {}); P._close = null; P.page = null; } },
            async snap(label, extra) {
                const nn = String(++n).padStart(2, '0');
                let s;
                try { s = await screen(P.page); } catch (e) { s = {url: P.page.url(), error: flat(e.message, 200)}; }
                if (extra) Object.assign(s, extra);
                const f = `${name}-${nn}-${slug(label)}`;
                record(f, s); await shot(P.page, f, {viewport: true}).catch(() => {});
                return f;
            },
            async step(label, f2) {
                try { const r = await f2(); if (r !== undefined) F[label] = r; log(`[${name}] ${label}:`, flat(JSON.stringify(r), 900)); return r; } catch (e) {
                    F.failed[label] = flat(e.stack || e, 900); log(`[${name}] ${label} FAILED`, flat(e.message, 300));
                    await P.snap(`failed-${label}`).catch(() => {});
                    return null;
                } finally { record(`${name}-facts`, F); }
            },
            async taken(f2) { const i = P.dialogs.length; const r = await f2(); return {r, asked: P.dialogs.slice(i)}; },
        };
        try { await fn(P); } catch (e) { F.failed._part = flat(e.stack || e, 900); log(`[${name} FAILED]`, flat(e.message, 300)); }
        await P.out(); record(`${name}-facts`, F);
    };

    // The panel as rows "name | role | third line"; the discussions list; the buttons; the stage's box.
    const read = (page) => page.evaluate(() => {
        const vis = (e) => e.getClientRects().length > 0;
        const d = [...document.querySelectorAll('[role=dialog]')].filter(vis)[0] || document.body;
        const side = d.querySelector('[data-cy="workflow-secondary-items"]');
        const rows = side ? [...side.querySelectorAll('li')].filter(vis).map((li) => li.innerText.split('\n').map((s) => s.trim()).filter(Boolean).slice(1).join(' | ')) : null;
        const act = d.querySelector('[data-cy="workflow-action-items"]');
        const actions = act ? [...act.querySelectorAll('button, a')].filter(vis).map((b) => b.innerText.trim()).filter(Boolean) : [];
        const boxes = [...d.querySelectorAll('h3')].filter((h) => vis(h) && /^\s*(Notification|Recommendation|Status|Awaiting approval\.)\s*$/i.test(h.innerText)).map((h) => h.parentElement.innerText.replace(/\s+/g, ' ').trim().slice(0, 300));
        const grid = [...d.querySelectorAll('[id^="component-grid-queries"] tr.gridRow')].filter(vis).map((tr) => (tr.querySelector('td a:not(.show_extras)') || tr).innerText.replace(/\s+/g, ' ').trim());
        const windows = [...document.querySelectorAll('[role=dialog]')].filter(vis).map((x) => x.innerText.replace(/\s+/g, ' ').trim().slice(0, 260));
        return {rows, actions, boxes, discussions: grid, errorWindow: windows.find((w) => /^Error/.test(w)) || null, windows: windows.length};
    });
    async function settle(page) {
        await idle(page);
        await wf(page).waitFor({timeout: 45000}).catch(() => {});
        await page.waitForFunction(() => !document.body.innerText.includes('Loading'), null, {timeout: 20000}).catch(() => {});
        await idle(page); await sleep(300); await idle(page);
    }
    async function open(P, name, key, label, C = A) {
        await P.page.goto(at(name, key, C)); await settle(P.page);
        const r = await read(P.page);
        if (label) r.file = await P.snap(label, {read: r});
        return r;
    }
    async function reland(P) { await P.page.reload(); await settle(P.page); return read(P.page); }
    async function row(page, name, role) {
        const li = page.locator('[data-cy="workflow-secondary-items"] li').filter({hasText: name});
        return role ? li.filter({has: page.getByText(role, {exact: true})}) : li;
    }
    async function menu(P, name, role) {
        const btn = (await row(P.page, name, role)).locator('button[aria-haspopup="menu"], button').first();
        if (!(await btn.count())) return null;
        await btn.click();
        await P.page.locator('[role="menuitem"]:visible').first().waitFor({timeout: 10000});
        return {btn, items: await P.page.locator('[role="menuitem"]:visible').allInnerTexts().then((x) => x.map((y) => flat(y)))};
    }
    async function menuOnly(P, name, role) { const m = await menu(P, name, role); if (!m) return null; await m.btn.click(); await sleep(250); return m.items; }
    const press = (P, item) => P.page.locator('[role="menuitem"]:visible').filter({hasText: new RegExp(`^\\s*${item}\\s*$`)}).click();

    // ---- "Edit Assignment"
    const editWin = (page) => page.locator('[role="dialog"]:visible').filter({has: page.locator('form#addParticipantForm')}).last();
    const readEdit = (page) => editWin(page).evaluate((d) => {
        const vis = (e) => e.getClientRects().length > 0;
        const f = d.querySelector('form#addParticipantForm');
        const box = (n) => { const i = f.querySelector(`input[name="${n}"]`); if (!i || !vis(i)) return 'none'; return i.checked ? 'ticked' : 'unticked'; };
        return {title: (d.querySelector('h1') || {}).innerText, text: f.innerText.replace(/\s+/g, ' ').trim(), bold: [...f.querySelectorAll('b,strong')].filter(vis).map((b) => b.innerText), privileges: box('recommendOnly'), permissions: box('canChangeMetadata'), list: f.querySelectorAll('select, textarea').length, buttons: [...f.querySelectorAll('button, a')].filter(vis).map((b) => b.innerText.trim()).filter(Boolean)};
    });
    async function openEdit(P, name, role) {
        const m = await menu(P, name, role);
        if (!m) return null;
        if (!m.items.includes('Edit')) { await m.btn.click(); await sleep(250); return {menu: m.items, offered: false}; }
        await press(P, 'Edit');
        await editWin(P.page).locator('form#addParticipantForm').getByRole('button', {name: 'OK', exact: true}).waitFor({timeout: 45000});
        await idle(P.page); await sleep(400);
        return {menu: m.items, offered: true, ...(await readEdit(P.page))};
    }
    const editOpen = (page) => editWin(page).isVisible().catch(() => false);
    async function cancelEdit(P) {
        if (!(await editOpen(P.page))) return;
        await editWin(P.page).locator('form#addParticipantForm').getByRole('link', {name: /^\s*Cancel\s*$/}).click();
        await editWin(P.page).waitFor({state: 'hidden', timeout: 10000}).catch(() => {});
        await sleep(500); await idle(P.page);
    }
    const setBox = (page, n, v) => editWin(page).locator(`input[name="${n}"]`).setChecked(v);
    // Start the 100 ms reading, press, keep reading, give what changed.
    async function sampled(P, press2, ms = 7000) {
        await P.page.evaluate(() => { window.__k4.seen = []; window.__k4.t0 = Date.now(); window.__k4.on = true; });
        const t0 = Date.now();
        await press2();
        while (Date.now() - t0 < ms) await sleep(100);
        await idle(P.page);
        return P.page.evaluate(() => { window.__k4.on = false; return window.__k4.seen.map(({key, ...x}) => x); }).catch((e) => [{error: String(e.message)}]);
    }
    const summary = (seen) => {
        const toast = seen.filter((x) => x.toasts && x.toasts.length), box = seen.filter((x) => x.boxes && x.boxes.length);
        const last = seen[seen.length - 1] || {};
        const gone = toast.length ? seen.find((x) => x.ms > toast[toast.length - 1].ms && !x.toasts.length) : null;
        return {topRight: [...new Set(toast.flatMap((x) => x.toasts))], from: toast.length ? toast[0].ms : null, to: gone ? gone.ms : null, place: toast.length ? toast[0].place[0] : null, box: [...new Set(box.flatMap((x) => x.boxes))], boxFrom: box.length ? box[0].ms : null, boxAtEnd: last.boxes || []};
    };
    async function okEdit(P, ms = 3000) {
        const resp = P.page.waitForResponse((r) => /save-?participant/i.test(r.url()), {timeout: 20000}).catch(() => null);
        const seen = await sampled(P, () => editWin(P.page).locator('form#addParticipantForm').getByRole('button', {name: 'OK', exact: true}).click(), ms);
        const r = await resp;
        const still = await editOpen(P.page);
        return {status: r ? r.status() : null, still, notice: summary(seen), after: still ? await readEdit(P.page) : null};
    }

    // ---- "Remove"
    const removeWin = (page) => page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').filter({hasText: 'You are about to remove this participant'}).last();
    async function openRemove(P, name, role) {
        const m = await menu(P, name, role);
        if (!m || !m.items.includes('Remove')) { if (m) await m.btn.click(); return {menu: m && m.items, offered: false}; }
        const color = (l) => l.evaluate((e) => getComputedStyle(e).color);
        const red = await color(P.page.locator('[role="menuitem"]:visible').filter({hasText: /^\s*Remove\s*$/}));
        const other = await color(P.page.locator('[role="menuitem"]:visible').filter({hasText: /^\s*Notify\s*$/}));
        await press(P, 'Remove');
        await removeWin(P.page).waitFor({timeout: 15000}); await sleep(300);
        const w = await removeWin(P.page).evaluate((d) => ({text: d.innerText.replace(/\s+/g, ' ').trim(), bold: [...d.querySelectorAll('strong,b')].map((b) => b.innerText), buttons: [...d.querySelectorAll('button')].map((b) => `${b.innerText.trim()} ${getComputedStyle(b).color}`)}));
        return {menu: m.items, offered: true, menuColors: {Remove: red, Notify: other}, ...w};
    }
    async function okRemove(P, ms = 3000) {
        const resp = P.page.waitForResponse((r) => /delete-?participant/i.test(r.url()), {timeout: 20000}).catch(() => null);
        const seen = await sampled(P, () => removeWin(P.page).getByRole('button', {name: 'OK', exact: true}).click(), ms);
        const r = await resp; await settle(P.page);
        return {status: r ? r.status() : null, notice: summary(seen), ...(await read(P.page))};
    }

    // ---- "Notify"
    const noteWin = (page) => page.locator('[role="dialog"]:visible').filter({has: page.locator('form#notifyForm, form select[name="template"]')}).last();
    const noteOpen = (page) => noteWin(page).isVisible().catch(() => false);
    const mceId = (page) => noteWin(page).locator('textarea[name="message"]').getAttribute('id');
    const msg = async (page) => { const id = await mceId(page); return page.evaluate((i) => window.tinymce.get(i).getContent({format: 'text'}), id); };
    async function openNotify(P, name, role) {
        const m = await menu(P, name, role);
        if (!m || !m.items.includes('Notify')) return null;
        await press(P, 'Notify');
        await noteWin(P.page).locator('textarea[name="message"]').waitFor({state: 'attached', timeout: 45000});
        const id = await mceId(P.page);
        await P.page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: 30000});
        await idle(P.page); await sleep(300);
        return m.items;
    }
    const readNote = (page) => noteWin(page).evaluate((d) => {
        const vis = (e) => e.getClientRects().length > 0;
        const f = d.querySelector('form'); const s = f.querySelector('select[name="template"]');
        return {title: (d.querySelector('h1') || {}).innerText, text: f.innerText.replace(/\s+/g, ' ').trim(), options: [...s.options].map((o) => o.text.trim()), chosen: s.options[s.selectedIndex].text.trim(),
            buttons: [...f.querySelectorAll('button, a, input[type=submit]')].filter((b) => vis(b) && !b.closest('.tox')).map((b) => (b.innerText || b.value || '').trim()).filter(Boolean), errors: [...f.querySelectorAll('.error, .pkp_form_error')].filter(vis).map((e) => e.innerText.trim())};
    });
    async function type(P, text) {
        const id = await mceId(P.page);
        await P.page.frameLocator(`#${id}_ifr`).locator('body').click();
        await P.page.keyboard.press('ControlOrMeta+a'); await P.page.keyboard.press('Delete');
        if (text) await P.page.keyboard.type(text);
        await sleep(200);
    }
    async function choose(P, label) {
        const got = P.page.waitForResponse((r) => /fetch-?template-?body/i.test(r.url()), {timeout: 15000}).catch(() => null);
        const s = noteWin(P.page).locator('select[name="template"]');
        await (label ? s.selectOption({label}) : s.selectOption({index: 0}));
        const r = await got; await idle(P.page); await sleep(700);
        return {status: r ? r.status() : 'no request', message: flat(await msg(P.page), 200)};
    }
    const caretOut = async (P) => { await noteWin(P.page).locator('h1').first().click(); await sleep(200); };
    async function send(P, ms = 3500) {
        const resp = P.page.waitForResponse((r) => /send-?notification/i.test(r.url()), {timeout: 15000}).catch(() => null);
        const seen = await sampled(P, () => noteWin(P.page).locator('form').getByRole('button', {name: 'Notify', exact: true}).click(), ms);
        const r = await resp;
        return {status: r ? r.status() : null, still: await noteOpen(P.page), notice: summary(seen)};
    }
    async function shutNote(P) {
        if (!(await noteOpen(P.page))) return;
        P.answer = 'accept';
        await noteWin(P.page).getByRole('button', {name: /^Close/}).first().click();
        await noteWin(P.page).waitFor({state: 'hidden', timeout: 10000}).catch(() => {});
        await sleep(500); await idle(P.page);
    }
    const got = async (k, contains, ms = 15000, C = A) => app.mail.find({to: mail(k, C), contains, timeoutMs: ms}).then((m) => ({id: m.ID, subject: m.Subject, from: m.From && m.From.Address})).catch(() => null);
    const count = (k, contains, C = A) => app.mail.count({to: mail(k, C), ...(contains ? {contains} : {})});

    async function logRows(P, label) {
        await wf(P.page).getByRole('button', {name: /Activity Log/}).first().click();
        const d = P.page.locator('[role="dialog"]:visible').last();
        await d.locator('table tbody tr td').first().waitFor({timeout: 45000}); await idle(P.page);
        const rows = await d.locator('table tbody tr').evaluateAll((els) => els.map((tr) => [...tr.querySelectorAll('td')].map((td) => td.innerText.trim().replace(/\s+/g, ' '))).filter((r) => r.length >= 3).map((r) => `${r[1]} :: ${r[2]}`));
        const file = await P.snap(label, {rows});
        await reland(P);
        return {file, rows};
    }
    const personRows = ['ed', 'edr', ...(isOPS ? [] : ['pe', 'per']), 'se', 'se2', 'ser', 'msd', ...(isOJS ? ['ge', 'ge2'] : []), ...(isOPS ? [] : ['ce']), 'au'];

    // ------------------------------------------------------------------------------------------------ edit
    await part('edit', async (P) => {
        for (const who of ['mgr', 'ed', ...(isOPS ? [] : ['pe', 'per']), 'edr', 'msd', 'se', 'ser', ...(isOJS ? ['ge'] : [])]) {
            await P.step(`viewer ${who}`, async () => {
                await P.as(who);
                const o = {panel: (await open(P, 'E', W4, `${who}-panel`)).rows};
                for (const k of personRows) {
                    const e = await openEdit(P, nm(k));
                    if (!e) { o[k] = 'no row'; continue; }
                    if (!e.offered) { o[k] = {menu: e.menu, edit: 'not offered'}; continue; }
                    if (who === 'mgr' || k === who || k === 'ed') await P.snap(`${who}-edit-${k}`, {edit: e});
                    o[k] = {menu: e.menu, title: e.title, text: e.text.slice(0, 120), bold: e.bold, privileges: e.privileges, permissions: e.permissions, noChanges: /No changes can be made to this participant/.test(e.text), messageOrList: e.list, buttons: e.buttons};
                    if (who === 'mgr' && k === 'se') { await loc(P.page, 'Edit Assignment window', editWin(P.page)); await loc(P.page, 'Edit Assignment: Assignment privileges box', editWin(P.page).locator('input[name="recommendOnly"]')); await loc(P.page, 'Edit Assignment: Permissions box', editWin(P.page).locator('input[name="canChangeMetadata"]')); }
                    await cancelEdit(P);
                }
                return o;
            });
        }
        if (!isOPS) await P.step('a person who recommends as Production editor and decides as Section Editor, per stage', async () => {
            await P.as('mix'); const o = {};
            for (const [label, key] of [['Submission', 'workflow_1'], ['Review', roundKey('Mix', 3)], ['Copyediting', 'workflow_4'], ['Production', 'workflow_5']]) {
                const r = await open(P, 'Mix', key, `mix-${label}`); o[label] = {rows: r.rows, actions: r.actions};
                for (const [n, role] of [[nm('se'), null], [nm('mix'), SE], [nm('mix'), 'Production editor'], [nm('ed'), null]]) {
                    const e = await openEdit(P, n, role);
                    o[label][`${n} ${role || ''}`.trim()] = e && (e.offered ? {privileges: e.privileges, permissions: e.permissions, noChanges: /No changes can/.test(e.text)} : e);
                    if (e && e.offered) { if (label === 'Submission') await P.snap(`mix-${label}-edit-${n}-${role || ''}`, {edit: e}); await cancelEdit(P); }
                }
            }
            return o;
        });
        if (sc.J) await P.step('a Journal Manager assigned as recommending manager', async () => {
            await P.as('mgr', sc.J);
            const r = await open(P, 'M', 'workflow_1', 'jmgr-panel', sc.J); const o = {rows: r.rows, actions: r.actions};
            for (const k of ['mgr', 'ed', 'se']) { const e = await openEdit(P, nm(k, sc.J)); o[k] = e && {privileges: e.privileges, permissions: e.permissions, noChanges: /No changes can/.test(e.text || ''), offered: e.offered}; if (e && e.offered) { await P.snap(`jmgr-edit-${k}`, {edit: e}); if (k === 'ed') o.ok = await okEdit(P); else await cancelEdit(P); } }
            return o;
        });
    });

    // ------------------------------------------------------------------------------------------------ save
    await part('save', async (P) => {
        const change = async (label, k, box, want) => P.step(label, async () => {
            const before = await openEdit(P, nm(k));
            if (!before || !before.offered) return before;
            const prev = before[box === 'recommendOnly' ? 'privileges' : 'permissions'];
            const to = want === undefined ? prev !== 'ticked' : want;
            await setBox(P.page, box, to);
            const ok = await okEdit(P);
            await P.snap(label);
            if (ok.still) await cancelEdit(P);
            const same = (await read(P.page)).rows.find((r) => r.startsWith(nm(k)));
            const again = await openEdit(P, nm(k)); await cancelEdit(P);
            const re = (await reland(P)).rows.find((r) => r.startsWith(nm(k)));
            const e2 = await openEdit(P, nm(k)); await cancelEdit(P);
            return {before: prev, set: to ? 'ticked' : 'unticked', ok, rowSamePage: same, reopenedSamePage: {privileges: again.privileges, permissions: again.permissions}, rowAfterReload: re, reopenedAfterReload: {privileges: e2.privileges, permissions: e2.permissions}};
        });
        const mails = {}; for (const k of ['se2', 'au']) mails[k] = await count(k);
        await P.step('mgr opens', async () => { await P.as('mgr'); return (await open(P, 'E', W4)).rows; });
        const log0 = await P.step('log before', async () => (await logRows(P, 'log-before')).rows.length);
        await change('mgr ticks privileges on se2', 'se2', 'recommendOnly', true);
        await change('mgr unticks privileges on se2', 'se2', 'recommendOnly', false);
        await change('mgr flips permissions on au', 'au', 'canChangeMetadata');
        await change('mgr flips permissions on au back', 'au', 'canChangeMetadata');
        await P.step('mgr OK with nothing touched', async () => { await openEdit(P, nm('se2')); const ok = await okEdit(P); return {ok, row: (await read(P.page)).rows.find((r) => r.startsWith(nm('se2')))}; });
        await P.step('log after five saves', async () => { const l = await logRows(P, 'log-after'); return {file: l.file, added: l.rows.length - log0, top: l.rows.slice(0, 6)}; });
        for (const who of ['ed', ...(isOPS ? [] : ['pe'])]) {
            await P.step(`${who} opens`, async () => { await P.as(who); return (await open(P, 'E', W4)).rows.length; });
            await change(`${who} flips permissions on au`, 'au', 'canChangeMetadata');
            await change(`${who} flips permissions on au back`, 'au', 'canChangeMetadata');
            await change(`${who} ticks privileges on se2`, 'se2', 'recommendOnly', true);
            await change(`${who} unticks privileges on se2`, 'se2', 'recommendOnly', false);
        }
        for (const who of ['se', 'ser', ...(isOJS ? ['ge'] : [])]) {
            await P.step(`${who} opens`, async () => { await P.as(who); return (await open(P, 'E', W4)).rows.length; });
            await change(`${who} flips permissions on au`, 'au', 'canChangeMetadata');
            if (!isOPS) await change(`${who} flips permissions on ce`, 'ce', 'canChangeMetadata');
            if (who !== 'ser') { await change(`${who} flips permissions on se2`, 'se2', 'canChangeMetadata'); await change(`${who} ticks privileges on se2`, 'se2', 'recommendOnly', true); }
            if (isOJS && who !== 'ser') await change(`${who} flips permissions on ge2`, 'ge2', 'canChangeMetadata');
        }
        await P.step('se: log after its presses', async () => { await P.as('mgr'); await open(P, 'E', W4); return (await logRows(P, 'log-after-se')).rows.slice(0, 12); });
        await P.step('mail to the edited', async () => ({before: mails, after: {se2: await count('se2'), au: await count('au')}}));
    });

    // ------------------------------------------------------------------------------------------------ nochange
    await part('nochange', async (P) => {
        const legs = [['edr', 'ed'], ['edr', 'edr'], ...(isOPS ? [] : [['per', 'pe'], ['per', 'per']]), ['msd', 'msd']];
        for (const [who, k] of legs) await P.step(`${who} on ${k}`, async () => {
            await P.as(who); const o = {};
            o.before = (await open(P, 'E', W4)).rows.find((r) => r.startsWith(nm(k)));
            const l0 = (await logRows(P, `${who}-${k}-log0`)).rows.length;
            const e = await openEdit(P, nm(k)); o.window = e.text;
            o.okDisabled = await editWin(P.page).locator('form').getByRole('button', {name: 'OK', exact: true}).isDisabled();
            const seen = await sampled(P, () => cancelEdit(P), 2500); o.cancel = {notice: summary(seen), open: await editOpen(P.page)};
            await openEdit(P, nm(k)); await P.snap(`${who}-${k}-window`); o.ok = await okEdit(P); await P.snap(`${who}-${k}-after-ok`);
            o.after = (await reland(P)).rows.find((r) => r.startsWith(nm(k)));
            const l = await logRows(P, `${who}-${k}-log1`); o.logAdded = l.rows.length - l0; o.logTop = l.rows[0];
            return o;
        });
    });

    // ------------------------------------------------------------------------------------------------ ways
    await part('ways', async (P) => {
        const close = () => editWin(P.page).getByRole('button', {name: /^Close/}).first().click();
        const esc = () => P.page.keyboard.press('Escape');
        for (const who of ['mgr', 'se']) {
            const K = 'au';
            await P.step(`${who} opens`, async () => { await P.as(who); return (await open(P, 'E', W4)).rows.length; });
            for (const changed of [false, true]) for (const [way, act] of [['close', close], ['escape', esc]]) for (const answer of ['dismiss', 'accept']) await P.step(`${who} ${changed ? 'changed' : 'untouched'} ${way} ${answer}`, async () => {
                const e = await openEdit(P, nm(K)); const was = e.permissions;
                if (changed) await setBox(P.page, 'canChangeMetadata', was !== 'ticked');
                P.answer = answer;
                const {asked} = await P.taken(async () => { await act(); await sleep(1200); await idle(P.page); });
                const o = {was, asked, stillOpen: await editOpen(P.page)};
                if (o.stillOpen) { o.inWindow = (await readEdit(P.page)).permissions; await P.snap(`${who}-${way}-${answer}-kept`); }
                P.answer = 'accept'; await cancelEdit(P);
                const r = await read(P.page); o.workflowOpen = r.rows !== null; o.windows = r.windows;
                if (!o.workflowOpen) await open(P, 'E', W4);
                const e2 = await openEdit(P, nm(K)); o.reopened = e2.permissions; await cancelEdit(P);
                return o;
            });
            await P.step(`${who} changed Cancel, then a reload`, async () => {
                const e = await openEdit(P, nm(K)); await setBox(P.page, 'canChangeMetadata', e.permissions !== 'ticked');
                const c = await P.taken(() => cancelEdit(P)); const o = {was: e.permissions, askedOnCancel: c.asked, open: await editOpen(P.page)};
                const e2 = await openEdit(P, nm(K)); o.reopened = e2.permissions; await cancelEdit(P);
                o.askedOnReload = (await P.taken(() => reland(P))).asked; return o;
            });
            await P.step(`${who} changed, a reload with the window open`, async () => {
                const e = await openEdit(P, nm(K)); await setBox(P.page, 'canChangeMetadata', e.permissions !== 'ticked');
                const asked = (await P.taken(() => reland(P))).asked; const e2 = await openEdit(P, nm(K)); await cancelEdit(P);
                return {was: e.permissions, asked, after: e2.permissions};
            });
            await P.step(`${who} "Remove Participant": Cancel, Escape`, async () => {
                const o = {rows0: (await read(P.page)).rows.length}; o.dialog = await openRemove(P, nm(K)); await P.snap(`${who}-remove-dialog`);
                await loc(P.page, 'Remove Participant dialog', removeWin(P.page));
                await removeWin(P.page).getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(800); await idle(P.page);
                o.afterCancel = {open: await removeWin(P.page).isVisible().catch(() => false), rows: (await read(P.page)).rows.length};
                await openRemove(P, nm(K)); await P.page.keyboard.press('Escape'); await sleep(800);
                o.afterEscape = {open: await removeWin(P.page).isVisible().catch(() => false), rows: ((await read(P.page)).rows || []).length};
                const re = await reland(P); o.rowsAfterReload = re.rows.length; return o;
            });
        }
    });

    // ------------------------------------------------------------------------------------------------ limits
    await part('limits', async (P) => {
        const stages = isOPS ? [['S', 'Production', 'workflow_5'], ['Alone', 'Production', 'workflow_5']]
            : [['S', 'Submission', 'workflow_1'], ...(isOMP ? [['I', 'Internal Review', roundKey('I', 2)]] : []), ['V', 'Review', roundKey('V', 3)], ['Alone', 'Review', roundKey('Alone', 3)], ['E', 'Copyediting', 'workflow_4'], ['P', 'Production', 'workflow_5']];
        for (const who of ['ser', 'edr', 'mgr', 'se']) await P.step(`${who}: the buttons per stage`, async () => {
            await P.as(who); const o = {};
            for (const [s, label, key] of stages) { if (who === 'se' && s === 'Alone') continue; const r = await open(P, s, key, `${who}-${s}-${label}`); o[`${s} ${label}`] = {rows: r.rows, actions: r.actions, boxes: r.boxes, error: r.errorWindow}; }
            return o;
        });
        const title = async (label) => {
            await P.page.goto(app.url(`/index.php/${A.path}/dashboard/mySubmissions?workflowSubmissionId=${A.s.S.id}`)); await settle(P.page);
            const link = wf(P.page).getByRole('link', {name: 'Title & Abstract', exact: true}).first(); await link.click(); await idle(P.page);
            const b = wf(P.page).getByRole('button', {name: 'Save', exact: true}).first(); await b.waitFor({timeout: 30000}).catch(() => {}); await sleep(1500); await idle(P.page);
            await P.snap(label); return {save: (await b.count()) ? ((await b.isEnabled()) ? 'enabled' : 'greyed') : 'absent'};
        };
        for (const v of [false, true]) await P.step(`the Author with "Permissions" ${v ? 'ticked' : 'unticked'}`, async () => {
            await P.as('mgr'); await open(P, 'S', W1); await openEdit(P, nm('au')); await setBox(P.page, 'canChangeMetadata', v); const ok = await okEdit(P);
            await P.as('au'); return {saved: ok.notice.topRight, ...(await title(`au-title-${v ? 'ticked' : 'unticked'}`))};
        });
    });

    // ------------------------------------------------------------------------------------------------ remove
    await part('remove', async (P) => {
        const st = isOPS ? [['Production', 'workflow_5']] : [['Submission', 'workflow_1'], ['Copyediting', 'workflow_4'], ['Production', 'workflow_5']];
        const rowsPer = async (s) => { const o = {}; for (const [l, k] of [...st, ...(isOPS ? [] : [['Review', roundKey(s, 3)]])]) o[l] = (await open(P, s, k)).rows; return o; };
        for (const [who, s] of [['mgr', 'R'], ['se', 'R2']]) {
            const m0 = {}; for (const k of ['ed', 'se2', 'dual', ...(isOPS ? [] : ['ce'])]) m0[k] = await count(k);
            await P.step(`${who} before`, async () => { await P.as(who); return rowsPer(s); });
            for (const [k, role] of [...(isOPS ? [] : [['ce', 'Copyeditor']]), ['se2', SE], ['ed', null], ['dual', isOPS ? 'Author' : 'Copyeditor']]) await P.step(`${who} removes ${k}`, async () => {
                await open(P, s, W4); const d = await openRemove(P, nm(k), role); await P.snap(`${who}-${k}-dialog`); const r = await okRemove(P); await P.snap(`${who}-${k}-removed`); return {dialog: d, ...r};
            });
            await P.step(`${who} after`, async () => rowsPer(s));
            await P.step(`${who} mailboxes`, async () => { const m1 = {}; for (const k of Object.keys(m0)) m1[k] = await count(k); return {before: m0, after: m1}; });
            await P.step(`${who} log`, async () => { await open(P, s, W4); return (await logRows(P, `${who}-log`)).rows.slice(0, 6); });
        }
        await P.step('se removes their own row, no other assignment', async () => {
            await P.as('se'); await open(P, 'R2', W4); await openRemove(P, nm('se')); const r = await okRemove(P, 4000); const o = {...r}; await P.snap('se-own-removed');
            const a = await open(P, 'R2', W4, 'se-own-reopened'); o.reopened = {error: a.errorWindow, rows: a.rows}; const b = await open(P, 'R2', null, 'se-own-reopened-nokey'); o.reopenedNoStage = {error: b.errorWindow, rows: b.rows}; return o;
        });
        await P.step('a person with a second assignment removes their own editor row', async () => {
            const name = 'E2'; await P.out();
            const parts = [{username: `${A.x}dual`, role: 'sectionEditor'}, {username: `${A.x}dual`, role: isOPS ? 'author' : 'copyeditor'}, {username: `${A.x}ed`, role: isOPS ? 'manager' : 'editor'}];
            const r0 = await app.api.createSubmission({tag: `${A.x}e2`, context: A.path, submitter: `${A.x}au`, title: `K4 ${name} ${sc.t}`, participants: parts, ...(isOPS ? {} : {decisions: ['sendExternalReview', 'accept']})});
            A.s[name] = {id: r0.submissionId, rounds: r0.reviewRounds || []}; save();
            await P.as('dual'); const o = {before: (await open(P, name, W4, 'dual-own-before')).rows}; await openRemove(P, nm('dual'), SE); const r = await okRemove(P, 4000); await P.snap('dual-own-removed');
            Object.assign(o, r); const a = await open(P, name, W4, 'dual-own-reopened'); o.reopened = a; if (!isOPS) { const b = await open(P, name, 'workflow_1', 'dual-own-submission'); o.onSubmission = {rows: b.rows, error: b.errorWindow, text: flat(await wf(P.page).innerText(), 700)}; } return o;
        });
        await P.step('an Editor (preprint server: manager) removes their own row', async () => {
            await P.as('ed'); await open(P, 'E2', W4); await openRemove(P, nm('ed')); const r = await okRemove(P, 4000); await P.snap('ed-own-removed'); const a = await open(P, 'E2', W4, 'ed-own-reopened'); return {...r, reopened: {rows: a.rows, error: a.errorWindow}};
        });
    });

    // ------------------------------------------------------------------------------------------------ notice
    if (!isOPS) await part('notice', async (P) => {
        for (const [s, key, k, role, tpl] of [['C', 'workflow_4', 'ce', 'Copyeditor', 'Request Copyedit'], ['P', 'workflow_5', 'le', 'Layout Editor', 'Ready for Production']]) await P.step(`${s}: ${tpl} to ${k}, then "Remove"`, async () => {
            await P.as('se'); const o = {before: (await open(P, s, key, `${s}-before`)).boxes};
            await openNotify(P, nm(k)); o.options = (await readNote(P.page)).options; o.chosen = await choose(P, tpl); o.sent = await send(P);
            o.afterSend = (await read(P.page)).boxes; o.afterSendReload = (await reland(P)).boxes;
            await openRemove(P, nm(k), role); const r = await okRemove(P); o.afterRemove = r.boxes; o.rows = r.rows; o.noticeOnRemove = r.notice; await P.snap(`${s}-removed`); const re = await reland(P); o.afterRemoveReload = re.boxes; o.discussions = re.discussions;
            return o;
        });
    });

    // -------------------------------------------------------------------------------------------- noticeend
    if (!isOPS) await part('noticeend', async (P) => {
        for (const [s, key, subject] of [['C', 'workflow_4', /is ready to be copyedited/], ['P', 'workflow_5', /is ready for production/]]) await P.step(`${s}: the request discussion deleted by the manager`, async () => {
            const o = {}; const lineOf = () => P.page.locator('div[id^="component-grid-queries-queriesgrid"] tr.gridRow:visible').filter({hasText: subject}).first();
            const strip = async () => { const line = lineOf(); await line.locator('a.show_extras').first().click(); const st = line.locator('xpath=following-sibling::tr[1]'); await st.locator('a').first().waitFor({timeout: 10000}); await sleep(400); return st; };
            await P.as('se'); o.seBefore = (await open(P, s, key, `${s}-se-before`)).boxes; o.seStrip = await (await strip()).locator('a').allInnerTexts();
            await P.as('mgr'); o.mgrBefore = (await open(P, s, key)).boxes; const st = await strip(); o.mgrStrip = await st.locator('a').allInnerTexts();
            await st.locator('a').filter({hasText: /^\s*Delete\s*$/}).first().click(); await sleep(1000); const d = P.page.locator('[role="dialog"]:visible, .pkp_modal_panel:visible').last(); o.dialog = flat(await d.innerText(), 200); await d.getByText(/^\s*OK\s*$/).first().click(); await sleep(2000); await idle(P.page); o.mgrRowsLeft = await lineOf().count(); o.mgrAfter = (await read(P.page)).boxes;
            await P.as('se'); const z = await open(P, s, key, `${s}-se-after`); o.seAfter = z.boxes; o.discussionsLeft = z.discussions; return o;
        });
    });

    // ------------------------------------------------------------------------------------------------ needs
    await part('needs', async (P) => {
        const view = async (s, label) => {
            await P.page.goto(app.url(`/index.php/${A.path}/dashboard/editorial`)); await idle(P.page);
            const link = P.page.locator('a[href*="dashboard/editorial"]').filter({has: P.page.getByText('Needs editor', {exact: true})}).first();
            if (!(await link.count())) {
                const active = P.page.locator('a[href*="dashboard/editorial"]').filter({has: P.page.getByText('Active submissions', {exact: true})}).first(); if (await active.count()) { await active.click(); await idle(P.page); await sleep(500); await idle(P.page); }
                await P.snap(label); return {view: false, assignEditorAnywhere: await P.page.getByRole('button', {name: 'Assign Editor'}).count()};
            }
            await link.click(); await idle(P.page); await sleep(800); await idle(P.page);
            const r = P.page.getByRole('row').filter({hasText: A.s[s].title}); await P.snap(label);
            return {view: true, listed: (await r.count()) > 0, row: (await r.count()) ? flat(await r.first().innerText(), 200) : null, assignEditor: (await r.count()) ? await r.first().getByRole('button', {name: 'Assign Editor', exact: true}).count() : null};
        };
        await P.as('mgr');
        await P.step('N1 with two editors', () => view('N1', 'n1-two'));
        await P.step('N1 the Section Editor removed, the Editor left', async () => { await open(P, 'N1', W1); await openRemove(P, nm('se')); const r = await okRemove(P); return {rows: r.rows, ...(await view('N1', 'n1-one'))}; });
        await P.step('N1 the Editor removed too', async () => { await open(P, 'N1', W1); await openRemove(P, nm('ed')); const r = await okRemove(P); return {rows: r.rows, ...(await view('N1', 'n1-none'))}; });
        if (!isOPS) {
            await P.step('N3 the deciding editor removed, a recommending one left', async () => { await open(P, 'N3', W1); await openRemove(P, nm('se')); const r = await okRemove(P); return {rows: r.rows, ...(await view('N3', 'n3-ro'))}; });
            await P.step('N2 the only editor removed on Review', async () => { await open(P, 'N2', roundKey('N2', 3)); await openRemove(P, nm('se')); const r = await okRemove(P); return {rows: r.rows, ...(await view('N2', 'n2-review'))}; });
        }
    });

    // ------------------------------------------------------------------------------------------------ notify
    await part('notify', async (P) => {
        await P.as('mgr');
        await P.step('the window', async () => { await open(P, 'S', W1); const m = await openNotify(P, nm('se')); const o = {menu: m, ...(await readNote(P.page)), message: await msg(P.page)}; await P.snap('window'); await loc(P.page, 'Notify window', noteWin(P.page)); await loc(P.page, 'Notify: Notify button', noteWin(P.page).locator('form').getByRole('button', {name: 'Notify', exact: true})); return o; });
        for (const [label, text] of [['empty', null], ['spaces only', '   ']]) await P.step(`"Notify" with "Message" ${label}`, async () => {
            if (!(await noteOpen(P.page))) await openNotify(P, nm('se'));
            const d0 = (await read(P.page)).discussions.length, m0 = await count('se'); if (text) await type(P, text);
            const r = await send(P, 8000); const w = r.still ? await readNote(P.page) : null; await P.snap(`empty-${label}`); await shutNote(P); const re = await reland(P); return {...r, inWindow: w && {errors: w.errors, text: w.text}, discussionsBefore: d0, discussionsAfter: re.discussions.length, mailsAdded: (await count('se')) - m0};
        });
        const leg = async (label, k, f2, mark, contains) => P.step(label, async () => {
            const d0 = (await read(P.page)).discussions.length; await openNotify(P, nm(k)); const o = await f2(); o.message = flat(await msg(P.page), 160); await P.snap(`${mark}-filled`);
            Object.assign(o, await send(P, 7000)); await P.snap(`${mark}-sent`); const re = await reland(P); o.discussionsAdded = re.discussions.length - d0; o.discussionNames = re.discussions; const m = await got(k, contains || mark); o.mail = m; return o;
        });
        await leg('list untouched, "Hello" typed', 'se', async () => { await type(P, `Hello k4blank ${sc.t}`); return {}; }, 'k4blank');
        await leg('a predefined message, its text kept with a line typed', 'se2', async () => { const c = await choose(P, DISC1); await type(P, `Hello k4tpl ${sc.t}`); return {chosen: c}; }, 'k4tpl');
        await leg(`"${LETTER}", then the blank entry`, 'oc', async () => { const c = await choose(P, LETTER); const b = await choose(P, null); return {letter: c, blank: b, chosen: (await readNote(P.page)).chosen, errors: (await readNote(P.page)).errors}; }, 'k4letterblank', 'submission');
        await leg(`"${LETTER}" sent as it stands`, 'ser', async () => ({letter: await choose(P, LETTER)}), 'k4letter', 'submission');
        await P.step('the message box\'s "Insert Tag"', async () => { await openNotify(P, nm('se')); const b = noteWin(P.page).locator('.tox button[aria-label="Insert Tag"], .tox button[title="Insert Tag"]').first(); if (!(await b.count())) { await shutNote(P); return 'no such button'; } await b.click(); await sleep(500); const items = await P.page.locator('.tox-menu:visible, .tox-collection:visible').allInnerTexts(); await P.snap('insert-tag'); await P.page.keyboard.press('Escape'); await sleep(300); await shutNote(P); return items.map((x) => flat(x, 600)); });
        await P.step('se notifies themselves', async () => { await P.as('se'); await open(P, 'S', W1); const d0 = (await read(P.page)).discussions.length; await openNotify(P, nm('se')); const o = {text: (await readNote(P.page)).text}; await type(P, `Hello k4self ${sc.t}`); Object.assign(o, await send(P, 6000)); await P.snap('self-sent'); await shutNote(P); const re = await reland(P); o.added = re.discussions.length - d0; o.mail = await got('se', 'k4self', 6000); return o; });
        await P.step('mgr log', async () => { await P.as('mgr'); await open(P, 'S', W1); return (await logRows(P, 'log')).rows.slice(0, 12); });
        if (!isOPS) for (const [s, label, key, who, to] of [...(isOMP ? [['I', 'Internal Review', roundKey('I', 2), 'mgr', 'se']] : []), ['V', 'Review', roundKey('V', 3), 'mgr', 'se'], ['E', 'Copyediting', 'workflow_4', 'mgr', 'se'], ['P', 'Production', 'workflow_5', 'mgr', 'se'], ['V', 'Review', roundKey('V', 3), 'se', 'ser'], ['E', 'Copyediting', 'workflow_4', 'ce', 'se2'], ['P', 'Production', 'workflow_5', 'se', 'ser']])
            await P.step(`${label} as ${who}, list untouched`, async () => { if (P.who !== who || !P.page) await P.as(who); const b = await open(P, s, key); const m = `k4${s}${who}`.toLowerCase(); await openNotify(P, nm(to)); const o = {options: (await readNote(P.page)).options}; await type(P, `Hello ${m} ${sc.t}`); Object.assign(o, await send(P, 7000)); await P.snap(`${label}-${who}-sent`); const re = await reland(P); o.added = re.discussions.length - b.discussions.length; o.names = re.discussions; o.mail = await got(to, m); return o; });
    });

    // ------------------------------------------------------------------------------------------------ leave
    await part('leave', async (P) => {
        const close = () => noteWin(P.page).getByRole('button', {name: /^Close/}).first().click();
        const esc = () => P.page.keyboard.press('Escape');
        const TPL = {mgr: DISC1, se: DISC1, ce: 'Discussion (Copyediting)'};
        for (const who of ['mgr', 'se', ...(isOPS ? [] : ['ce'])]) {
            const [s, key, to] = who === 'ce' ? ['E', 'workflow_4', 'se2'] : ['S', W1, 'se2'];
            const states = {
                'untouched': async () => {},
                'typed, caret in': async () => { await type(P, 'unsent k4leave'); },
                'typed, caret out': async () => { await type(P, 'unsent k4leave'); await caretOut(P); },
                'predefined': async () => { await choose(P, TPL[who]); },
                'predefined, typed over, caret in': async () => { await choose(P, TPL[who]); await type(P, 'unsent k4leave'); },
                'predefined, typed over, caret out': async () => { await choose(P, TPL[who]); await type(P, 'unsent k4leave'); await caretOut(P); },
                'predefined, back to blank': async () => { await choose(P, TPL[who]); await choose(P, null); },
            };
            const m0 = await count(to, 'k4leave'); let d0 = null;
            await P.step(`${who} opens`, async () => { await P.as(who); d0 = (await open(P, s, key)).discussions.length; return d0; });
            for (const [state, fill] of Object.entries(states)) {
                for (const [way, act] of [['close', close], ['escape', esc]]) await P.step(`${who} ${state}: ${way}`, async () => {
                    const o = {}; await openNotify(P, nm(to)); await fill(); if (way === 'escape' && /predefined$|blank$/.test(state)) await noteWin(P.page).locator('select[name="template"]').focus();
                    const was = flat(await msg(P.page), 80);
                    P.answer = 'dismiss'; let x = await P.taken(async () => { await act(); await sleep(1200); await idle(P.page); }); o.first = {asked: x.asked, open: await noteOpen(P.page)};
                    if (o.first.open) { o.first.kept = flat(await msg(P.page), 80) === was; o.first.chosen = (await readNote(P.page)).chosen; P.answer = 'accept'; x = await P.taken(async () => { await act(); await sleep(1200); await idle(P.page); }); o.second = {asked: x.asked, open: await noteOpen(P.page)}; if (o.second.open) await shutNote(P); }
                    P.answer = 'accept'; const r = await read(P.page); o.workflowOpen = r.rows !== null; if (!o.workflowOpen) await open(P, s, key); return o;
                });
                await P.step(`${who} ${state}: reload`, async () => { await openNotify(P, nm(to)); await fill(); const x = await P.taken(() => reland(P)); return {asked: x.asked, open: await noteOpen(P.page), discussionsAdded: x.r.discussions.length - d0}; });
            }
            await P.step(`${who}: nothing sent`, async () => ({mails: (await count(to, 'k4leave')) - m0, discussionsAdded: (await reland(P)).discussions.length - d0}));
            await P.step(`${who}: a typed message lost, the window opened again`, async () => { await openNotify(P, nm(to)); const o = {message: await msg(P.page)}; await shutNote(P); return o; });
        }
    });

    // ------------------------------------------------------------------------------------------------ place
    await part('place', async (P) => {
        const notes = []; let n = 0;
        const one = async (label, k = 'se2') => P.step(label, async () => { n += 1; await openNotify(P, nm(k)); await type(P, `Hello k4place${n}x ${sc.t}`); const r = await send(P, 6500); const after = (await read(P.page)); notes.push(label); return {topRight: r.notice.topRight, box: r.notice.box, ms: [r.notice.from, r.notice.boxFrom], place: r.notice.place, boxesAtEnd: after.boxes.length, still: r.still}; });
        await P.step('mgr opens', async () => { await P.as('mgr'); return (await open(P, 'S', W1, 'mgr-before')).boxes; });
        for (const i of [1, 2, 3]) await one(`mgr press ${i} on one page`);
        await P.snap('mgr-after-three');
        if (isOPS) await P.step('above "Discussions"?', async () => P.page.evaluate(() => { const vis = (e) => e.getClientRects().length > 0; const h = [...document.querySelectorAll('h3,h4')].filter(vis).map((x) => ({t: x.innerText.trim(), y: Math.round(x.getBoundingClientRect().top), x: Math.round(x.getBoundingClientRect().left)})); return h; }));
        await P.step('mgr "Edit" OK', async () => { await openEdit(P, nm('se2')); const r = await okEdit(P, 6500); return {topRight: r.notice.topRight, place: r.notice.place, boxesAtEnd: (await read(P.page)).boxes}; });
        await one('mgr press 4, after "Edit"');
        await P.step('mgr "Assign" OK', async () => {
            await P.page.locator('[data-cy="workflow-secondary-items"]').getByRole('button', {name: 'Assign', exact: true}).click();
            const w = P.page.locator('[role="dialog"]:visible').filter({has: P.page.locator('select[name="filterUserGroupId"]')}).last(); await w.locator('select[name="filterUserGroupId"]').waitFor({timeout: 45000}); await idle(P.page);
            await w.locator('select[name="filterUserGroupId"]').selectOption({label: SE}); await idle(P.page); await w.getByRole('button', {name: 'Search', exact: true}).click(); await idle(P.page); await sleep(800); await idle(P.page);
            await w.getByRole('row').filter({hasText: nm('spare')}).locator('input[name="userId"]').check(); await idle(P.page);
            const seen = await sampled(P, () => w.locator('form').getByRole('button', {name: 'OK', exact: true}).last().click(), 6500); const s = summary(seen); return {topRight: s.topRight, place: s.place, boxesAtEnd: (await read(P.page)).boxes};
        });
        await one('mgr press 5, after "Assign"');
        await P.step('mgr "Remove" OK', async () => { await openRemove(P, nm('spare')); const r = await okRemove(P); return {topRight: r.notice.topRight, box: r.notice.box, boxesAtEnd: r.boxes}; });
        await one('mgr press 6, after "Remove"');
        await P.step('mgr reload', async () => (await reland(P)).boxes);
        await one('mgr press 7, on a loaded page'); await P.step('mgr reload 2', async () => (await reland(P)).boxes); await one('mgr press 8, on a loaded page');
        await P.step('se opens', async () => { await P.as('se'); return (await open(P, 'S', W1)).boxes; });
        for (const i of [9, 10, 11]) await one(`se press ${i}`);
        await P.step('se reload', async () => (await reland(P)).boxes); await one('se press 12, on a loaded page');
        if (isOPS) for (const who of ['mgr', 'se']) await P.step(`${who}: fifteen presses in a row on one page`, async () => {
            await P.as(who); await open(P, 'S', W1); const o = {box: 0, topRight: 0, both: 0, neither: 0, seen: []};
            for (let i = 0; i < 15; i++) {
                n += 1; await openNotify(P, nm('se2')); await type(P, `Hello k4place${n}x ${sc.t}`); const r = await send(P, 2500); const box = (await read(P.page)).boxes.length > 0, top = r.notice.topRight.length > 0;
                o[box && top ? 'both' : box ? 'box' : top ? 'topRight' : 'neither'] += 1; o.seen.push(`${box ? 'box' : ''}${top ? 'top right' : ''}` || 'nowhere'); if (top || !box) await P.snap(`${who}-row-${i + 1}`);
            }
            return o;
        });
        await P.step('emails', async () => { const o = {}; for (let i = 1; i <= n; i++) o[i] = Boolean(await got('se2', `k4place${i}x`, 5000)); return o; });
    });

    // ------------------------------------------------------------------------------------------------ optout
    await part('optout', async (P) => {
        const pair = {on: 'input#notificationNewQuery', off: 'input#emailNotificationNewQuery'};
        const tab = async (label) => { const pp = new ProfilePage(P.page, A.path); await pp.goto('notifications'); await idle(P.page); const f = pp.form('notifications'); const s = f.locator('.section').filter({has: P.page.locator(pair.off)}).last(); const o = {row: flat(await s.innerText(), 300), enable: await f.locator(pair.on).isChecked(), noEmail: await f.locator(pair.off).isChecked()}; o.file = await P.snap(label); return {pp, f, o}; };
        await P.step('oe ticks "Do not send me an email…"', async () => { await P.as('oe'); const {pp, f, o} = await tab('oe-tab'); await f.locator(pair.off).check(); await pp.save(); const z = await tab('oe-tab-after'); return {before: o, after: z.o}; });
        await P.step('oa ticks it too', async () => { await P.as('oa'); const {pp, f} = await tab('oa-tab'); await f.locator(pair.off).check(); await pp.save(); return (await tab('oa-tab-after')).o; });
        await P.step('on unticks "Enable these types of notifications."', async () => { await P.as('on'); const {pp, f} = await tab('on-tab'); await f.locator(pair.on).uncheck(); await pp.save(); return (await tab('on-tab-after')).o; });
        await P.step('mgr notifies each', async () => { await P.as('mgr'); await open(P, 'S', W1); const o = {}; for (const k of ['oe', 'on', 'oc']) { await openNotify(P, nm(k)); await type(P, `Hello k4opt${k} ${sc.t}`); const r = await send(P); o[k] = {status: r.status, still: r.still, notice: r.notice.topRight, box: r.notice.box}; } const b = await reland(P); o.discussions = b.discussions.length; for (const k of ['oc', 'oe']) o[k].mail = await got(k, `k4opt${k}`); o.on.mail = await got('on', 'k4opton', 6000); return o; });
        await P.step('mgr assigns oa with a message', async () => {
            await P.page.locator('[data-cy="workflow-secondary-items"]').getByRole('button', {name: 'Assign', exact: true}).click();
            const w = noteWin(P.page); await w.locator('select[name="filterUserGroupId"]').waitFor({timeout: 45000}); await idle(P.page);
            await w.locator('select[name="filterUserGroupId"]').selectOption({label: SE}); await idle(P.page); await w.getByRole('button', {name: 'Search', exact: true}).click(); await idle(P.page); await sleep(800); await idle(P.page);
            await w.getByRole('row').filter({hasText: nm('oa')}).locator('input[name="userId"]').check(); await idle(P.page); await type(P, `Hello k4optassign ${sc.t}`); await P.snap('assign-filled');
            const seen = await sampled(P, () => w.locator('form').getByRole('button', {name: 'OK', exact: true}).last().click(), 4000); return {notice: summary(seen).topRight, rows: (await reland(P)).rows, mail: await got('oa', 'k4optassign')};
        });
        await P.step('mgr "Add discussion" with oe, oa, on and oc', async () => {
            await P.page.locator('[id^="component-grid-queries"]:visible').getByRole('link', {name: 'Add discussion', exact: true}).first().click();
            const f = P.page.locator('form#queryForm:visible').last(); await f.waitFor({timeout: 45000}); const id = await f.locator('textarea[name="comment"]').getAttribute('id'); await P.page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: 30000}); await idle(P.page); await sleep(500);
            for (const k of ['oe', 'oa', 'on', 'oc']) await f.locator('label').filter({has: P.page.locator('input[name="users[]"]')}).filter({hasText: nm(k)}).locator('input').check();
            await f.locator('input[name="subject"]').fill(`k4optdisc subject ${sc.t}`); await P.page.frameLocator(`#${id}_ifr`).locator('body').click(); await P.page.keyboard.type(`Words k4optdisc ${sc.t}`); await sleep(300); await P.snap('discussion-filled');
            await f.getByRole('button', {name: 'OK', exact: true}).last().click(); await f.waitFor({state: 'hidden', timeout: 30000}); await sleep(1000); const r = await reland(P); const o = {discussions: r.discussions}; o.oc = await got('oc', 'k4optdisc'); for (const k of ['oe', 'oa', 'on']) o[k] = await got(k, 'k4optdisc', 5000); return o;
        });
        await P.step('oc follows "unsubscribe" in the "Notify" email', async () => {
            const m = await app.mail.find({to: mail('oc'), contains: 'k4optoc', timeoutMs: 15000}); const html = (await app.mail.fullMessage(m.ID)).HTML || '';
            const link = [...html.matchAll(/<a[^>]*href=["']([^"']+)["'][^>]*>([^<]*)</g)].filter((x) => /unsubscribe/i.test(x[1] + x[2])).map((x) => x[1].replace(/&amp;/g, '&'))[0]; const o = {link: Boolean(link)}; if (!link) return o;
            await P.as('oc'); o.tabBefore = (await tab('oc-tab')).o; await P.page.goto(app.url(link.replace(/^https?:\/\/[^/]+/, ''))); await idle(P.page); const fm = P.page.locator('form#unsubscribeNotificationForm'); o.boxes = await fm.locator('label').allInnerTexts(); o.checked = await fm.locator('input[type="checkbox"]').evaluateAll((e) => e.map((x) => `${x.id}:${x.checked}`)); await P.snap('unsubscribe');
            await fm.locator('input#emailNotificationNewQuery').check(); await fm.locator('button.submit').click(); await idle(P.page); await sleep(1000); o.answer = await P.page.locator('h1').allInnerTexts(); await P.snap('unsubscribed'); o.tabAfter = (await tab('oc-tab-after')).o; return o;
        });
        await P.step('mgr notifies oc again', async () => { await P.as('mgr'); await open(P, 'S', W1); await openNotify(P, nm('oc')); await type(P, `Hello k4optagain ${sc.t}`); const r = await send(P); return {status: r.status, mail: await got('oc', 'k4optagain')}; });
    });
    save();
});
