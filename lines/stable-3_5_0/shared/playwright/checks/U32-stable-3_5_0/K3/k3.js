// U32 "Copyediting stage" on stable-3_5_0: claim check chunk K3, the two file lists, the "Upload/Select Files" window,
// deleting a file and its copies, the author's view, the old author-dashboard address. Spec:
// lines/stable-3_5_0/docs/specs/U32-copyediting-stage.md: the two file rows of Actors; Rules 4, 5, 6, 11, 12; register A8 and
// the retired A2; notes td8, td9, td10, td17, td18.
//
// Run (the version's fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U32-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U32-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 [PART=lists,window] \
//       bin/app-lock.sh shared <app> -- node bin/probe.js <ojs|omp|ops> \
//       lines/stable-3_5_0/shared/playwright/checks/U32-stable-3_5_0/K3/k3.js
//   then PROBE_RUN=s2 (an independent run: `seed` makes its own scratch journal or press; `publicknowledge` is not touched).
//
// PART (comma list, default all, in this order; every part after `seed` reads outFile('state-<app>.json') of the same PROBE_RUN,
// and each is driven once per seed, since each changes its own submissions):
//   seed     the scratch context, its accounts and submissions
//   lists    td8: columns, row menus on a Word file and a PDF, the name pressed, "Delete" cancelled, "Edit" left unsaved, "More
//            Information"; the notice box after each upload; the author's "Copyedited Files Uploaded" cell at every step
//   window   td9: the window above each list: title, groups, boxes, both ends of "Show files from all…", the upload wizard and each
//            of its ways out, "OK" with the box clear and ticked, "Cancel", "Close" and Escape with a tick; the review round's window
//   closing  the upload wizard's "Close" on step 1 with a file chosen, the browser's question answered "OK"; the page reloaded there
//   first    the notice box when the first copyedited file is uploaded and the window left by "Cancel" or "Close" instead of "OK"
//   strip    the row actions of another stage's file in the window ("Show files from all…" ticked), as the Editor and the Copyeditor
//   delete   td10: a file deleted under each kind of copy (list to list, another stage, a chain, the three decisions), and the control
//   roles    both lists as every role that reaches the stage: controls, menus, windows; one file uploaded and deleted by each
//   author   td17, td18: the author's view at, and before, Copyediting; the old address
//   ops      OPS alone: no such lists, and the old address (the control)
//
// Outputs in .reports/<feature>/<agent>/: facts-<part>-<run>-<app>.json (every read by step), <label>-<run>-<app>.json and .png
// (screen()), the kit's run record. No assertions; a step that stopped has a "FAILED …" key in its facts. No other script is needed.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, tag, outFile} = require('../../../probe');

const LINE = path.resolve(__dirname, '../../../../..');
const FIX = path.join(LINE, '../../apps/ojs/playwright/fixtures/files');
const PDF = fs.readFileSync(path.join(FIX, 'article.pdf'));
const DOCX = fs.readFileSync(path.join(FIX, 'article.docx'));
const payload = (name) => (/docx$/.test(name)
    ? {name, mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: DOCX}
    : {name, mimeType: 'application/pdf', buffer: PDF});
const ALL = ['seed', 'lists', 'window', 'closing', 'first', 'strip', 'delete', 'roles', 'author', 'ops'];
const PARTS = process.env.PART && process.env.PART !== 'all' ? process.env.PART.split(',') : ALL;
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const DRAFT = 'Draft Files', COPY = 'Copyedited Files';

forEachApp(async (app) => {
    const isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const on = (p) => PARTS.includes(p) && (isOPS ? ['seed', 'ops'].includes(p) : p !== 'ops');
    const stateFile = outFile(`state-${app.name}.json`);
    let S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : null;
    const {UploadWizard, EditFileWindow, WIZARD_STEPS} = require(`${LINE}/shared/playwright/pages/SubmissionFilesPages.js`);
    const {DiscussionList} = require(`${LINE}/shared/playwright/pages/TasksDiscussionsPages.js`);
    const genre = isOMP ? 'Book Manuscript' : 'Article Text';

    let facts = {}, partName = '';
    const fact = (k, v) => { facts[k] = v; record(`facts-${partName}`, facts); console.log(`[${app.name} ${partName}] ${k}: ${JSON.stringify(v).slice(0, 900)}`); };
    async function step(name, fn) { try { await fn(); } catch (e) { fact(`FAILED ${name}`, String(e.stack || e).slice(0, 900)); } }
    async function part(name, fn) {
        if (!on(name)) return;
        partName = name; facts = {};
        const b = await launch(app); listen(b.page);
        try { await fn(b.page); } catch (e) { fact('FAILED part', String(e.stack || e).slice(0, 900)); } finally { await b.close(); }
    }
    // Every browser question, answered "Cancel" (a page-leave one is let through) and kept.
    let asked = [], sayOk = false;
    const listen = (page) => page.on('dialog', (d) => { asked.push(`${d.type()}: ${d.message()}`); (sayOk || d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}); });
    const asks = () => { const a = asked; asked = []; return a; };
    const snap = async (page, label) => { const s = await screen(page); record(label, s); await shot(page, label).catch(() => {}); return s; };
    const url = (p) => app.url(`/index.php/${S.path}${p}`);
    const ed = (id, key = 'workflow_4') => url(`/dashboard/editorial?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`);
    const mine = (id, key = 'workflow_4') => url(`/dashboard/mySubmissions?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`);
    const as = async (page, k) => { if (page.signedAs === k) return; await signIn(page, k === 'admin' ? 'admin' : S.users[k], {contextPath: S.path}); await idle(page); page.signedAs = k; };
    const panel = (page) => page.locator('[role="dialog"]').filter({has: page.locator('[data-cy="sidemodal-header"]')}).first();
    const settle = async (page, ms = 600) => { await idle(page); await page.waitForTimeout(ms); await idle(page); };

    // The open workflow as data. CSS alone: a closed older window hides the tables behind it from role queries.
    const read = (page) => page.evaluate(() => {
        const vis = (e) => e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const t = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
        const prim = [...document.querySelectorAll('[data-cy="workflow-primary-items"]')].filter(vis)[0];
        const root = prim ? prim.closest('[role=dialog]') : null;
        const out = {url: location.pathname + location.search, title: root ? t([...root.querySelectorAll('h2')].filter(vis).find((h) => /:/.test(h.innerText))) : null, headings: [], lists: {}};
        for (const c of prim ? [...prim.children].filter(vis) : []) {
            const h = t([...c.querySelectorAll('h2,h3,h4')].filter(vis)[0]);
            if (!h) continue;
            out.headings.push(h);
            const table = c.querySelector('table');
            if (!table) { out[h] = t([...c.querySelectorAll('p')].filter(vis)[0]) || t(c); continue; }
            const rows = [...table.querySelectorAll('tbody tr')].filter(vis);
            out.lists[h] = {
                line: t([...c.querySelectorAll('p')].filter(vis)[0]),
                columns: [...table.querySelectorAll('thead th')].map((x) => x.textContent.trim().replace(/\s+/g, ' ') + (x.querySelector('.sr-only') ? ' (screen reader)' : '')),
                above: [...c.querySelectorAll('button, a')].filter(vis).filter((b) => !table.contains(b)).map((b) => t(b) || b.getAttribute('aria-label')).filter(Boolean),
                rows: rows.map((r) => [...r.children].map(t).filter(Boolean).join(' | ')),
                rowControls: [...new Set(rows.map((r) => [...r.querySelectorAll('button, a')].filter(vis).map((b) => `${b.tagName.toLowerCase()}:${/More Actions/.test(b.getAttribute('aria-label') || b.innerText) ? 'More Actions' : 'name'}`).join(',')))],
            };
        }
        const act = document.querySelector('[data-cy="workflow-action-items"]'), sec = document.querySelector('[data-cy="workflow-secondary-items"]');
        out.actions = act ? [...act.querySelectorAll('button')].filter(vis).map(t) : [];
        out.participants = vis(sec) ? /participants/i.test(sec.innerText) : false;
        out.dialogs = [...document.querySelectorAll('[role=dialog]')].filter(vis).filter((d) => d !== root).map((d) => t(d).slice(0, 300));
        out.page = root ? undefined : t(document.querySelector('main') || document.body).slice(0, 400);
        return out;
    });
    const names = (r) => ({draft: r.lists[DRAFT] && r.lists[DRAFT].rows, copyedited: r.lists[COPY] && r.lists[COPY].rows, notice: r.Notification || null});
    async function open(page, address, {press = 'Copyediting', label} = {}) {
        await page.goto(address); await idle(page);
        await page.locator('[data-cy="workflow-primary-items"], [role="dialog"] button:has-text("OK")').first().waitFor({timeout: 20000}).catch(() => {});
        await settle(page);
        if (press) { const e = panel(page).locator('nav a').filter({hasText: new RegExp(`^\\s*${press}\\s*$`)}).first(); if (await e.isVisible().catch(() => false)) { await e.click(); await settle(page); } }
        if (label) await snap(page, label);
        return read(page);
    }
    // What the server holds, from a second tab, while a window stays open in the first.
    async function beside(page, id) { const p = await page.context().newPage(); listen(p); try { return names(await open(p, ed(id))); } finally { await p.close(); } }
    // The same page, then a reload.
    async function both(page, label) { await settle(page); const now = names(await read(page)); await snap(page, label); await page.reload(); await page.locator('[data-cy="workflow-primary-items"]').first().waitFor({timeout: 30000}); await settle(page); return {now, reloaded: names(await read(page))}; }

    const wrap = (page, list) => panel(page).locator('div').filter({has: page.locator('h3').filter({hasText: new RegExp(`^\\s*${list}\\s*$`)})}).filter({has: page.locator('table')}).last();
    const row = (page, list, name) => wrap(page, list).locator('tbody tr').filter({hasText: name}).first();
    const topDialog = (page) => page.locator('[role="dialog"]:visible').last();
    async function menu(page, list, name, press) {
        await row(page, list, name).locator('button').last().click();
        await page.locator('[role="menuitem"]:visible').first().waitFor({timeout: 15000});
        const items = (await page.locator('[role="menuitem"]:visible').allInnerTexts()).map((x) => flat(x));
        if (press) await page.locator('[role="menuitem"]:visible').filter({hasText: new RegExp(`^\\s*${press}\\s*$`)}).click();
        else await page.locator('[role="menu"]:visible').press('Escape');
        await page.waitForTimeout(400); await idle(page);
        return items;
    }
    // Row menu › "Delete" › `answer`.
    async function del(page, list, name, answer = 'OK') {
        await menu(page, list, name, 'Delete');
        const d = page.getByRole('dialog', {name: 'Delete', exact: true}); await d.waitFor({timeout: 15000});
        const out = {title: flat(await d.locator('h1,h2').first().innerText().catch(() => null)), text: flat(await d.innerText()), buttons: await d.getByRole('button').allInnerTexts()};
        await d.getByRole('button', {name: answer, exact: true}).click(); await d.waitFor({state: 'hidden', timeout: 30000}); await settle(page, 1200);
        return out;
    }
    // Press a file's name: what downloads, how large.
    async function download(page, list, name) {
        const dl = page.context().waitForEvent('download', {timeout: 15000}).catch(() => null);
        const own = page.waitForEvent('download', {timeout: 15000}).catch(() => null);
        const pop = page.waitForEvent('popup', {timeout: 5000}).catch(() => null);
        await row(page, list, name).locator('a').filter({hasText: name}).first().click();
        const p = await pop; const d = (await Promise.race([own, dl])) || (await own) || null;
        const out = {file: d && d.suggestedFilename(), bytes: d ? fs.statSync(await d.path()).size : null, newTab: !!p};
        if (p) await p.close().catch(() => {});
        return out;
    }

    // ---- the "Upload/Select Files" window
    const win = (page) => page.locator('[role="dialog"]:visible').filter({has: page.locator('input[name="allStages"]')}).last();
    async function openWin(page, list) {
        const b = wrap(page, list).locator('button').filter({hasText: 'Upload/Select Files'});
        await loc(page, `"${list}" › "Upload/Select Files"`, b);
        await b.click();
        await win(page).locator('input[name="allStages"]').waitFor({timeout: 30000}); await settle(page);
        return readWin(page);
    }
    const readWin = (page) => win(page).evaluate((d) => {
        const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const t = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
        const form = d.querySelector('input[name="allStages"]').closest('[id]') && d;
        const groups = {}; let g = null;
        for (const tr of [...form.querySelectorAll('tr')].filter(vis)) {
            if (/\bcategory\b/.test(tr.className)) { g = t(tr); groups[g] = []; continue; }
            const box = tr.querySelector('td input[type=checkbox]');
            if (box && g) groups[g].push(`${box.checked ? '[x]' : '[ ]'} ${t(tr).replace(/^Settings /, '')}`);
            else if (/^No Items$/.test(t(tr)) && g && !groups[g].length) groups[g].push('No Items');
        }
        const all = d.querySelector('input[name="allStages"]');
        return {title: t(d.querySelector('h1')), heading: [...d.querySelectorAll('h3,h4')].filter(vis).map(t), columns: [...form.querySelectorAll('thead th')].filter(vis).map(t), groups,
            showAll: {ticked: all.checked, label: t(all.closest('label') || all.parentElement)},
            controls: [...d.querySelectorAll('a, button')].filter(vis).map((b) => t(b) || b.getAttribute('aria-label')).filter((x) => /^(Upload|Cancel|OK|Close|Save|Search)/.test(x || ''))};
    });
    async function showAll(page) { await win(page).locator('input[name="allStages"]').check({force: true}); await settle(page, 1200); return readWin(page); }
    const boxOf = (page, name) => win(page).locator('tr').filter({hasText: name}).filter({has: page.locator('td input[type="checkbox"]')}).first().locator('input[type="checkbox"]').first();
    const setBox = async (page, name, to) => { await boxOf(page, name).setChecked(to, {force: true}); await idle(page); };
    const leaveWin = async (page, how) => {
        asks();
        const w = win(page);
        if (how === 'Escape') await page.keyboard.press('Escape');
        else if (how === 'Close') await w.getByRole('button', {name: 'Close', exact: true}).first().click();
        else if (how === 'Cancel') await w.locator('a').filter({hasText: /^\s*Cancel\s*$/}).last().click();
        else await w.getByRole('button', {name: 'OK', exact: true}).click();
        await page.locator('[role="dialog"]:visible input[name="allStages"]').first().waitFor({state: 'hidden', timeout: 20000}).catch(() => {});
        await settle(page, 800);
        const stays = await page.locator('[role="dialog"]:visible input[name="allStages"]').count() > 0;
        return {asked: asks(), windowStays: stays, notices: await page.locator('.app__notifications .pkpNotification:visible').allInnerTexts(), question: stays ? null : (await read(page)).dialogs};
    };
    // "Upload File" in the open window; `leave`: 'Complete', or {step: 1|2|3, by: 'Cancel'|'Close'}.
    async function upload(page, list, name, {leave = 'Complete', label} = {}) {
        const title = list === DRAFT ? 'Upload File' : 'Upload Copyedited File';
        await win(page).locator('a').filter({hasText: /^\s*Upload File\s*$/}).first().click();
        return wizard(page, title, name, {leave, label});
    }
    async function wizard(page, title, name, {leave = 'Complete', label} = {}) {
        const w = new UploadWizard(page, title); await w.expectOpen(); asks();
        const out = {title: flat(await w.heading().innerText()), steps: (await w.steps().allInnerTexts()).map((x) => flat(x))};
        if (await w.reviseSelect().count()) out.revise = await w.optionTexts(w.reviseSelect());
        const go = async (n) => {
            if (typeof leave !== 'object' || leave.step !== n) return false;
            asks(); await (leave.by === 'Close' ? w.closeButton() : w.cancelLink()).click(); await page.waitForTimeout(1500); await idle(page);
            out.left = {...leave, asked: asks(), staysOpen: await w.dialog().count() > 0};
            if (out.left.staysOpen) { await w.cancelLink().click(); await page.waitForTimeout(1500); await idle(page); out.left.thenCancel = await w.dialog().count() > 0 ? 'still open' : 'closed'; }
            return true;
        };
        await w.chooseComponent(genre); await w.attach(payload(name), name); if (label) await snap(page, `${label}-step1`);
        if (await go(1)) return out;
        await w.continueTo(WIZARD_STEPS[1]); if (label) await snap(page, `${label}-step2`); if (await go(2)) return out;
        await w.continueTo(WIZARD_STEPS[2]); out.step3 = flat(await w.dialog().innerText(), 400); if (label) await snap(page, `${label}-step3`); if (await go(3)) return out;
        await w.complete(); await settle(page, 1000);
        out.noticesAfterComplete = await page.locator('.app__notifications .pkpNotification:visible').allInnerTexts();
        return out;
    }
    // The short path: window, upload, "OK".
    async function put(page, list, name) { await openWin(page, list); await upload(page, list, name); await leaveWin(page, 'OK'); }
    // The short path: window, tick (after "Show files…" when the file is another stage's), "OK".
    async function copyInto(page, list, name, {all = false} = {}) { await openWin(page, list); if (all) await showAll(page); await setBox(page, name, true); const w = await readWin(page); const left = await leaveWin(page, 'OK'); return {window: w.groups, ...left, after: names(await read(page))}; }

    // A decision's pages: email pages skipped, every file box ticked on "Select Files"; recorded, landed.
    async function decide(page, button, label) {
        const out = {files: []};
        await panel(page).getByRole('button', {name: button, exact: true}).click();
        await page.waitForURL(/decision\/record/, {timeout: 60000}); await idle(page);
        const rec = page.getByRole('button', {name: 'Record Decision', exact: true});
        for (let i = 0; i < 7; i++) {
            await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: 30000}).catch(() => {}); await settle(page);
            if (await rec.isVisible().catch(() => false)) break;
            const skip = page.getByRole('button', {name: 'Skip this email', exact: true});
            if (await skip.isVisible().catch(() => false)) await skip.click(); else await page.getByRole('button', {name: 'Continue', exact: true}).click();
            await settle(page);
        }
        const boxes = page.locator('main input[type="checkbox"]:visible');
        for (let i = 0; i < await boxes.count(); i++) { out.files.push(`${await boxes.nth(i).isChecked() ? '[x]' : '[ ]'} ${flat(await boxes.nth(i).evaluate((e) => (e.closest('label') || e.parentElement).innerText), 120)}`); await boxes.nth(i).check({force: true}); }
        await snap(page, `${label}-files`);
        await rec.click();
        const done = page.locator('[role="dialog"]:visible').filter({hasText: 'View Submission Summary'}).first(); await done.waitFor({timeout: 60000});
        await done.getByText('View Submission Summary').click();
        await page.locator('[data-cy="workflow-primary-items"]').first().waitFor({timeout: 60000}); await settle(page);
        return out;
    }
    // The author's My Submissions cell for a submission.
    async function cell(page, sub) {
        await as(page, 'au'); await page.goto(url('/dashboard/mySubmissions')); await settle(page, 1000);
        const r = page.locator('main tr').filter({hasText: sub.title}).first(); await r.waitFor({timeout: 30000});
        return flat((await r.innerText()).replace(sub.title, ''));
    }

    // ================================================================================================ seed
    if (on('seed') && !S) {
        const t = tag('u32vk3');
        const P = [['mgr', 'Mira', 'Manager', ['manager']], ['ed', 'Edda', 'Editor', ['editor']], ['ed2', 'Emil', 'Freeeditor', ['editor']], ['pe', 'Pat', 'Production', ['productionEditor']], ['pe2', 'Per', 'Freeproduction', ['productionEditor']],
            ['se', 'Sid', 'Section', ['sectionEditor']], ['sr', 'Rex', 'Recommending', ['sectionEditor']], ['ce', 'Cora', 'Copyeditor', ['copyeditor']], ['mk', 'Mark', 'Marketing', ['marketing']],
            ['au', 'Ava', 'Author', ['author']], ['tr', 'Tia', 'Translator', ['translator']], ['rev', 'Rowan', 'Reviewer', ['externalReviewer']],
            ...(isOMP ? [['ve', 'Vic', 'Volume', ['volumeEditor']], ['ca', 'Cal', 'Chapter', ['chapterAuthor']]] : [['ge', 'Gus', 'Guest', ['guestEditor']]])];
        const PP = isOPS ? P.filter(([k]) => ['mgr', 'au'].includes(k)) : P;
        const ctx = await app.api.createContext({tag: t, context: {name: `U32 K3 ${t}`, acronym: 'U32K3', contactName: 'K3 Contact', contactEmail: `${t}contact@mail.test`},
            users: PP.map(([k, givenName, familyName, roles]) => ({username: `${t}${k}`, givenName, familyName, roles})), ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {})});
        S = {tag: t, path: ctx.path || t, users: Object.fromEntries(PP.map(([k]) => [k, `${t}${k}`])), subs: {}};
        const u = S.users;
        const sub = async (k, title, spec) => {
            try { const r = await app.api.createSubmission({tag: `${t}${k}`, context: S.path, submitter: u.au, title: `${title} ${t}`, ...spec}); S.subs[k] = {id: r.submissionId, title: `${title} ${t}`, rounds: r.reviewRounds || []}; }
            catch (e) { S.subs[k] = {error: String(e.message).slice(0, 700)}; console.log(`[seed ${k} FAILED]`, S.subs[k].error); }
        };
        const p = (k, role, more) => ({username: u[k], role, ...more});
        if (isOPS) await sub('P', 'Preprint', {});
        else {
            const toReview = isOMP ? ['skipInternalReview', 'sendExternalReview'] : ['sendExternalReview'];
            const toCopy = isOMP ? ['skipInternalReview', 'accept'] : ['sendExternalReview', 'accept'];
            const round = {files: [{file: 'notes.md'}], reviewers: [{username: u.rev, status: 'completed'}]};
            const files = [{file: 'article.pdf'}];
            const team = [p('ed', 'editor'), p('pe', 'productionEditor'), p('se', 'sectionEditor'), p('sr', 'sectionEditor', {recommendOnly: true}), p('ce', 'copyeditor'), p('mk', 'marketing'), p('tr', 'translator'),
                ...(isOMP ? [p('ve', 'volumeEditor'), p('ca', 'chapterAuthor')] : [p('ge', 'guestEditor')])];
            const E = [p('ed', 'editor'), p('ce', 'copyeditor')];
            await sub('L', 'Lists', {decisions: toCopy, files, reviewRounds: [round], participants: E});
            await sub('W', 'Window', {decisions: toCopy, files, reviewRounds: [round], participants: E});
            await sub('D', 'Deleting', {decisions: toCopy, files, reviewRounds: [round], participants: E});
            await sub('T', 'Every role', {decisions: toCopy, files, reviewRounds: [round], participants: team});
            await sub('RV', 'In review', {decisions: toReview, files, reviewRounds: [round], participants: E});
            await sub('DA', 'Accepted later', {decisions: toReview, files, reviewRounds: [round], participants: E});
            await sub('DS', 'Never reviewed', {files, participants: E});
        }
        fs.writeFileSync(stateFile, JSON.stringify(S, null, 2));
        console.log(`[seed ${app.name}]`, JSON.stringify(S.subs).slice(0, 1500));
    }
    if (!S) { console.log('no state: run PART=seed first under this PROBE_RUN'); return; }
    const sub = S.subs;
    const roundKey = (s) => { const r = s.rounds.filter((x) => x.stageId === 3).pop(); return `workflow_${r.stageId}_${r.id}`; };

    // ================================================================================================ lists
    await part('lists', async (page) => {
        const b = await launch(app); listen(b.page); const au = b.page; const L = sub.L;
        try {
            await step('cell 0', async () => fact('My Submissions, no copyedited file', await cell(au, L)));
            await as(page, 'ed');
            await step('drafts', async () => {
                fact('before any file', await open(page, ed(L.id), {label: 'lists-empty'}));
                for (const n of ['draft.docx', 'draft.pdf']) { await put(page, DRAFT, n); fact(`"Draft Files" after ${n}`, await both(page, `lists-${n}`)); }
                fact('My Submissions after two draft files', await cell(au, L));
            });
            await step('copyedited', async () => {
                for (const n of ['copyed.docx', 'copyed.pdf']) { await open(page, ed(L.id)); await put(page, COPY, n); fact(`"Copyedited Files" after ${n}`, await both(page, `lists-${n}`)); fact(`My Submissions after ${n}`, await cell(au, L)); }
                await open(page, ed(L.id)); fact('draft.pdf copied into "Copyedited Files"', await copyInto(page, COPY, 'draft.pdf')); fact('My Submissions after the copy', await cell(au, L));
                fact('the lists with rows', (await open(page, ed(L.id), {label: 'lists-full'})).lists);
            });
            for (const k of ['ed', 'ce']) await step(`menus ${k}`, async () => {
                await as(page, k); await open(page, ed(L.id)); const out = {};
                for (const [list, n] of [[DRAFT, 'draft.docx'], [DRAFT, 'draft.pdf'], [COPY, 'copyed.docx'], [COPY, 'copyed.pdf']]) { await open(page, ed(L.id)); out[`${list} ${n}`] = {menu: await menu(page, list, n), pressed: await download(page, list, n)}; }
                fact(`row menus and names pressed, ${k}`, out);
                const info = {};
                for (const [list, n] of [[DRAFT, 'draft.docx'], [COPY, 'copyed.pdf']]) {
                    await open(page, ed(L.id)); asks(); await menu(page, list, n, 'More Information'); await page.waitForTimeout(2500); await idle(page);
                    info[`${list} ${n}`] = {asked: asks(), text: flat(await topDialog(page).innerText(), 500)}; await snap(page, `lists-info-${k}-${n}`);
                    await topDialog(page).getByRole('tab', {name: 'Notes', exact: true}).click(); await settle(page, 1000); info[`${list} ${n}`].notes = flat(await topDialog(page).innerText(), 400);
                }
                fact(`"More Information", ${k}`, info);
                const edit = {};
                for (const by of ['Cancel', 'Close', 'Close, caret in the box']) {
                    await open(page, ed(L.id)); await menu(page, DRAFT, 'draft.docx', 'Edit'); const w = new EditFileWindow(page); await w.expectOpen(); await settle(page);
                    if (by === 'Cancel') { edit.window = flat(await w.dialog().innerText(), 500); await snap(page, `lists-edit-${k}`); }
                    await w.nameBox().click(); await page.keyboard.press('End'); await page.keyboard.type(' changed');
                    if (!/caret/.test(by)) { await w.dialog().getByRole('heading', {level: 1}).click(); await page.waitForTimeout(300); }
                    asks(); await (by === 'Cancel' ? w.cancelLink() : w.closeButton()).click(); await settle(page, 1200);
                    edit[by] = {asked: asks(), staysOpen: await w.dialog().count() > 0};
                }
                edit.after = names(await open(page, ed(L.id))); fact(`"Edit" left unsaved, ${k}`, edit);
                await open(page, ed(L.id)); fact(`"Delete" then "Cancel", ${k}`, {...(await del(page, DRAFT, 'draft.docx', 'Cancel')), after: names(await read(page))});
            });
            await step('edit saved', async () => {
                await as(page, 'ed'); await open(page, ed(L.id)); await menu(page, DRAFT, 'draft.docx', 'Edit'); const w = new EditFileWindow(page); await w.expectOpen(); await settle(page);
                await w.nameBox().click(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type('renamed.docx'); await w.save(); fact('"Edit" saved', await both(page, 'lists-edit-saved'));
            });
            await step('deleting and the cell', async () => {
                await as(page, 'ed'); await open(page, ed(L.id));
                fact('copyed.docx deleted', {dialog: await del(page, COPY, 'copyed.docx'), notices: await page.locator('.app__notifications .pkpNotification:visible').allInnerTexts(), ...(await both(page, 'lists-deleted'))});
                fact('My Submissions after one deletion', await cell(au, L));
                await open(page, ed(L.id)); await del(page, DRAFT, 'draft.pdf'); fact('draft.pdf, the source of a copyedited copy, deleted', await both(page, 'lists-source-deleted'));
                fact('My Submissions after the draft was deleted', await cell(au, L));
            });
        } finally { await b.close(); }
    });

    // ================================================================================================ window
    await part('window', async (page) => {
        const W = sub.W; await as(page, 'ed');
        const at = async () => open(page, ed(W.id));
        await step('empty', async () => {
            for (const list of [DRAFT, COPY]) { await at(); const w = await openWin(page, list); await snap(page, `window-empty-${list.split(' ')[0]}`); fact(`window above "${list}", no file yet`, w); fact(`the same, all stages, "${list}"`, (await showAll(page)).groups); await snap(page, `window-all-${list.split(' ')[0]}`); fact(`left by "Cancel", nothing ticked, "${list}"`, await leaveWin(page, 'Cancel')); }
        });
        for (const list of [DRAFT, COPY]) {
            const k = list === DRAFT ? 'd' : 'c';
            await step(`upload, box clear ${list}`, async () => {
                await at(); await openWin(page, list); const w = await upload(page, list, `${k}-ok-clear.pdf`, {label: `window-${k}-wizard`}); await snap(page, `window-${k}-uploaded`);
                fact(`upload into "${list}"`, {wizard: w, window: (await readWin(page)).groups, 'the list in a second tab, before "OK"': await beside(page, W.id)});
                fact(`"OK" with the new box clear, "${list}"`, {...(await leaveWin(page, 'OK')), ...(await both(page, `window-${k}-ok-clear`))});
            });
            await step(`upload, Cancel ${list}`, async () => {
                await at(); await openWin(page, list); await upload(page, list, `${k}-cancel.pdf`);
                fact(`upload, then the window's "Cancel", "${list}"`, {...(await leaveWin(page, 'Cancel')), ...(await both(page, `window-${k}-cancel`))});
            });
            await step(`upload, Close ${list}`, async () => {
                await at(); await openWin(page, list); await upload(page, list, `${k}-close.pdf`);
                fact(`upload, then the window's "Close", "${list}"`, {...(await leaveWin(page, 'Close')), ...(await both(page, `window-${k}-close`))});
            });
            await step(`upload, ticked ${list}`, async () => {
                await at(); await openWin(page, list); await upload(page, list, `${k}-ticked.pdf`); await setBox(page, `${k}-ticked.pdf`, true);
                fact(`"OK" with the new box ticked, "${list}"`, {...(await leaveWin(page, 'OK')), ...(await both(page, `window-${k}-ok-ticked`))});
                await at(); fact(`boxes on reopening, "${list}"`, (await openWin(page, list)).groups); await snap(page, `window-${k}-reopened`);
                await setBox(page, `${k}-ticked.pdf`, false); fact(`the ticked box cleared, "OK", "${list}"`, {...(await leaveWin(page, 'OK')), ...(await both(page, `window-${k}-cleared`))});
                await at(); fact(`boxes on reopening after clearing, "${list}"`, (await openWin(page, list)).groups); await leaveWin(page, 'Cancel');
                await openWin(page, list).catch(async () => { await at(); await openWin(page, list); }); await setBox(page, `${k}-ticked.pdf`, true); await leaveWin(page, 'OK');
            });
        }
        await step('the other window', async () => { for (const list of [DRAFT, COPY]) { await at(); fact(`boxes in the window above "${list}" with a ticked file in each list`, (await openWin(page, list)).groups); await leaveWin(page, 'Cancel'); } });
        await step('wizard ways out', async () => {
            const out = {};
            for (const s of [1, 2, 3]) for (const by of ['Cancel', 'Close']) {
                const n = `wiz-${s}-${by}.pdf`; await at(); await openWin(page, DRAFT); const w = await upload(page, DRAFT, n, {leave: {step: s, by}}); await settle(page, 1000);
                const listed = JSON.stringify((await readWin(page).catch(() => ({}))).groups || null).includes(n); await snap(page, `window-wizard-left-${s}-${by}`);
                await leaveWin(page, 'Cancel'); const r = names(await open(page, ed(W.id)));
                out[`step ${s}, "${by}"`] = {...w.left, rowInTheWindow: listed, rowInTheList: JSON.stringify(r.draft).includes(n)};
            }
            fact('the upload wizard left unfinished', out);
        });
        await step('ticks left unsaved', async () => {
            const out = {};
            for (const by of ['Cancel', 'Close', 'Close, heading pressed first', 'Escape', 'reload']) {
                await at(); await openWin(page, DRAFT); await showAll(page); await setBox(page, 'article.pdf', true);
                if (/heading/.test(by)) { await win(page).getByRole('heading', {level: 1}).click(); await page.waitForTimeout(300); }
                asks(); let left;
                if (by === 'reload') { await page.reload(); await settle(page, 1000); left = {asked: asks()}; } else left = await leaveWin(page, by.split(',')[0]);
                await snap(page, `window-tick-left-${by.replace(/\W+/g, '-')}`);
                out[by] = {...left, draftAfter: (names(await open(page, ed(W.id))).draft || []).filter((x) => /article\.pdf/.test(x))};
            }
            fact('a tick on another stage\'s file, left unsaved', out);
        });
        await step('ticking', async () => {
            await at(); fact('a "Submission Files" file ticked into "Draft Files"', await copyInto(page, DRAFT, 'article.pdf', {all: true}));
            fact('"Submission Files" afterwards', (await open(page, ed(W.id, 'workflow_1'), {press: 'Submission'})).lists);
            await at(); fact('the same file ticked again', await copyInto(page, DRAFT, 'article.pdf', {all: true}));
            await at(); fact('a "Files for Review" file ticked into "Copyedited Files"', await copyInto(page, COPY, 'notes.md', {all: true}));
            await at(); fact('a copyedited file ticked into "Draft Files"', await copyInto(page, DRAFT, 'c-ticked.pdf'));
            await at(); fact('boxes afterwards', (await openWin(page, DRAFT)).groups); await leaveWin(page, 'Cancel');
        });
        await step('discussion file', async () => {
            await at(); const list = new DiscussionList(page, S.path, {heading: 'Copyediting Discussions'}); const f = await list.openAdd();
            await f.subject().fill('With a file'); await f.message.type('See the file.'); await f.tick('Edda Editor', 'Cora Copyeditor').catch(() => {}); await f.files.upload(payload('attached.pdf'), 'attached.pdf'); await f.okExpectSaved();
            await at(); const w = await openWin(page, DRAFT); const all = await showAll(page); await snap(page, 'window-with-discussion-file'); fact('a file attached to a discussion of this stage', {window: w.groups, allStages: all.groups}); await leaveWin(page, 'Cancel');
        });
        await step('row controls in the window', async () => {
            await at(); await openWin(page, DRAFT); const strip = async (n) => { const r = win(page).locator('tr').filter({hasText: n}).filter({has: page.locator('td input[type="checkbox"]')}).first(); await r.locator('a.show_extras').click(); await page.waitForTimeout(500); return r.locator('xpath=following-sibling::tr[1]'); };
            const s = await strip('d-close.pdf'); const links = (await s.locator('a:visible').allInnerTexts()).map((x) => flat(x)); await snap(page, 'window-strip');
            await s.locator('a').filter({hasText: /Delete/}).first().click(); await page.waitForTimeout(1000); await idle(page);
            const q = topDialog(page); const text = flat(await q.innerText(), 300); await q.getByRole('button', {name: 'OK', exact: true}).click(); await settle(page, 1500);
            const after = (await readWin(page)).groups; await leaveWin(page, 'Cancel');
            fact('a row\'s arrow in the window, "Delete" › "OK", then the window\'s "Cancel"', {links, text, window: after, ...(await both(page, 'window-strip-deleted'))});
        });
        await step('a revision', async () => {
            await at(); await openWin(page, DRAFT); await win(page).locator('a').filter({hasText: /^\s*Upload File\s*$/}).first().click();
            const w = new UploadWizard(page, 'Upload File'); await w.expectOpen(); const options = await w.optionTexts(w.reviseSelect()); await w.chooseRevision(options.find((o) => /d-cancel\.pdf/.test(o))); await w.attach(payload('d-newer.pdf'), 'd-newer.pdf');
            await w.continueTo(WIZARD_STEPS[1]); await w.continueTo(WIZARD_STEPS[2]); await w.complete(); await settle(page); const g = (await readWin(page)).groups; await leaveWin(page, 'Cancel');
            fact('uploaded as a revision of d-cancel.pdf, then "Cancel"', {options, window: g, ...(await both(page, 'window-revision'))});
        });
        await step('review control', async () => {
            await open(page, ed(sub.RV.id, roundKey(sub.RV)), {press: null}); await wrap(page, 'Files for Review').locator('button').filter({hasText: 'Upload/Select Files'}).click();
            const w = page.locator('[role="dialog"]:visible').filter({has: page.locator('input[name="allStages"]')}).last(); await w.waitFor({timeout: 30000}); await settle(page); await showAll(page).catch(() => {});
            await setBox(page, 'article.pdf', true); fact('control: the review round\'s window, "OK"', await leaveWin(page, 'OK')); await snap(page, 'window-review-control');
        });
    });

    // ================================================================================================ closing
    await part('closing', async (page) => {
        await as(page, 'ed'); const id = sub.W.id;
        for (const list of [DRAFT, COPY]) await step(`closing ${list}`, async () => {
            const out = {}; const listed = async (n) => (names(await open(page, ed(id)))[list === DRAFT ? 'draft' : 'copyedited'] || []).filter((x) => x.includes(n));
            const n = `shut-${list.split(' ')[0]}.pdf`; await open(page, ed(id)); await openWin(page, list); sayOk = true;
            try { out['"Close", the question answered "OK"'] = (await upload(page, list, n, {leave: {step: 1, by: 'Close'}})).left; } finally { sayOk = false; }
            await snap(page, `closing-${list.split(' ')[0]}`); out['the list afterwards'] = await listed(n);
            const m = `reload-${list.split(' ')[0]}.pdf`; await openWin(page, list); await win(page).locator('a').filter({hasText: /^\s*Upload File\s*$/}).first().click();
            const w = new UploadWizard(page, list === DRAFT ? 'Upload File' : 'Upload Copyedited File'); await w.expectOpen(); await w.chooseComponent(genre); await w.attach(payload(m), m); asks();
            await page.reload(); await settle(page, 1000); out['the page reloaded on step 1'] = {asked: asks(), list: await listed(m)};
            fact(`step 1 left with a file chosen, "${list}"`, out);
        });
    });

    // ================================================================================================ first
    await part('first', async (page) => {
        for (const how of ['Cancel', 'Close', 'OK']) await step(`first ${how}`, async () => {
            const id = (await app.api.createSubmission({tag: `${S.tag}f${how}${Date.now() % 10000}`, context: S.path, submitter: S.users.au, title: `First file ${how} ${S.tag}`, decisions: isOMP ? ['skipInternalReview', 'accept'] : ['sendExternalReview', 'accept'], participants: [{username: S.users.ed, role: 'editor'}]})).submissionId;
            await as(page, 'ed'); const out = {before: names(await open(page, ed(id)))};
            await openWin(page, COPY); await upload(page, COPY, 'first.pdf'); await leaveWin(page, how); Object.assign(out, await both(page, `first-${how}`));
            if (how !== 'OK') {
                await open(page, ed(id)); await openWin(page, COPY); await leaveWin(page, 'Cancel'); out['the window opened and left by "Cancel"'] = names(await open(page, ed(id)));
                await openWin(page, COPY); await leaveWin(page, 'OK'); out['the window opened again, "OK"'] = await both(page, `first-${how}-then-ok`);
            }
            fact(`the first copyedited file, the window left by "${how}"`, out);
        });
    });

    // ================================================================================================ strip
    await part('strip', async (page) => {
        const T = sub.T;
        for (const k of ['ed', 'ce']) await step(`strip ${k}`, async () => {
            await as(page, k); const out = {};
            for (const [stage, all] of (k === 'ed' ? [['Submission', true], ['Copyediting', false]] : [['Copyediting', false]])) for (const act of ['More Information', 'Edit', 'Delete']) {
                if (!all && act === 'Delete') continue;
                await open(page, ed(T.id)); await openWin(page, DRAFT); if (all) await showAll(page);
                if (!all && !(await win(page).locator('tr').filter({hasText: 'strip.pdf'}).count())) { await upload(page, DRAFT, 'strip.pdf'); await leaveWin(page, 'OK'); await open(page, ed(T.id)); await openWin(page, DRAFT); }
                const n = all ? 'article.pdf' : 'strip.pdf';
                const r = win(page).locator('tr').filter({hasText: n}).filter({has: page.locator('td input[type="checkbox"]')}).first(); await r.locator('a.show_extras').click(); await page.waitForTimeout(500);
                const s = r.locator('xpath=following-sibling::tr[1]'); const offered = (await s.locator('a:visible').allInnerTexts()).map((x) => flat(x)); asks();
                await s.locator('a').filter({hasText: new RegExp(act)}).first().click(); await settle(page, 2000);
                if (act === 'Delete') { const ok = topDialog(page).getByRole('button', {name: 'OK', exact: true}); await ok.click(); await settle(page, 2000); }
                await snap(page, `strip-${k}-${stage}-${act.replace(' ', '')}`);
                out[`${stage} ${n}, "${act}"`] = {offered, asked: asks(), top: flat(await topDialog(page).innerText(), 260), notices: await page.locator('.app__notifications .pkpNotification:visible').allInnerTexts()};
            }
            for (const [n, all] of k === 'ed' ? [['article.pdf', true], ['strip.pdf', false]] : [['strip.pdf', false]]) {
                await open(page, ed(T.id)); await openWin(page, DRAFT); if (all) await showAll(page); await setBox(page, 'shared-copyed.pdf', true); asks();
                const dl = page.waitForEvent('download', {timeout: 8000}).catch(() => null), pop = page.waitForEvent('popup', {timeout: 3000}).catch(() => null);
                await win(page).locator('tr').filter({hasText: n}).filter({has: page.locator('td input[type="checkbox"]')}).first().locator('a').filter({hasText: n}).first().click();
                const p = await pop, d = await dl; await page.waitForTimeout(1500);
                out[`"${n}" pressed${all ? ', another stage\'s' : ''}`] = {file: d && d.suggestedFilename(), newTab: !!p, windowStays: await page.locator('input[name="allStages"]').count() > 0, asked: asks(), page: d ? undefined : flat(await page.locator('body').innerText(), 200), url: page.url().replace(/^.*index.php/, '').slice(0, 120)};
                await shot(page, `strip-${k}-name-${all ? 'other' : 'own'}`).catch(() => {});
            }
            if (k === 'ed') out['"Submission Files" afterwards'] = (await open(page, ed(T.id, 'workflow_1'), {press: 'Submission'})).lists['Submission Files'].rows;
            fact(`a row's arrow in the window, ${k}`, out);
        });
    });

    // ================================================================================================ delete
    await part('delete', async (page) => {
        const D = sub.D; await as(page, 'ed'); const at = () => open(page, ed(D.id));
        await step('copyedited to draft', async () => {
            await at(); await put(page, COPY, 'one.pdf'); await at(); const c = await copyInto(page, DRAFT, 'one.pdf'); await at();
            fact('1. "Copyedited Files" file with a copy in "Draft Files", the original deleted', {copied: c.after, dialog: await del(page, COPY, 'one.pdf'), ...(await both(page, 'delete-1'))});
        });
        await step('draft to copyedited', async () => {
            await at(); await put(page, DRAFT, 'two.pdf'); await at(); const c = await copyInto(page, COPY, 'two.pdf'); await at();
            fact('2. "Draft Files" file with a copy in "Copyedited Files", the original deleted', {copied: c.after, dialog: await del(page, DRAFT, 'two.pdf'), ...(await both(page, 'delete-2'))});
        });
        await step('control', async () => {
            await at(); await put(page, DRAFT, 'six.pdf'); await at(); const c = await copyInto(page, COPY, 'six.pdf'); await at();
            fact('6. control: the copy deleted', {copied: c.after, dialog: await del(page, COPY, 'six.pdf'), ...(await both(page, 'delete-6'))});
            await at(); fact('6. the original still downloads', await download(page, DRAFT, 'six.pdf'));
        });
        await step('a chain from Submission', async () => {
            await at(); await copyInto(page, DRAFT, 'article.pdf', {all: true}); await at(); const c = await copyInto(page, COPY, 'article.pdf');
            const s = await open(page, ed(D.id, 'workflow_1'), {press: 'Submission', label: 'delete-3-submission'}); const dialog = await del(page, 'Submission Files', 'article.pdf');
            fact('3. a "Submission Files" file copied into "Draft Files" and that copy into "Copyedited Files", the original deleted on Submission', {copied: c.after, submission: s.lists['Submission Files'].rows, dialog, submissionAfter: (await read(page)).lists['Submission Files'].rows, copyediting: names(await open(page, ed(D.id), {label: 'delete-3'}))});
        });
        await step('send to production', async () => {
            await at(); await put(page, COPY, 'four.pdf'); await at(); await put(page, COPY, 'four-b.pdf'); await at(); const d = await decide(page, 'Send To Production', 'delete-4');
            const p = await open(page, ed(D.id, 'workflow_5'), {press: 'Production', label: 'delete-4-production'}); await at(); const dialog = await del(page, COPY, 'four.pdf'); const c = await both(page, 'delete-4-copyediting');
            const q = await open(page, ed(D.id, 'workflow_5'), {press: 'Production', label: 'delete-4-production-after'});
            fact('4. sent to Production, then the copyedited original deleted', {selectFiles: d.files, before: p.lists['Production Ready Files'].rows, dialog, copyediting: c, after: q.lists['Production Ready Files'].rows});
            await del(page, 'Production Ready Files', 'four-b.pdf'); fact('4. control: the "Production Ready Files" copy deleted', {production: (await read(page)).lists['Production Ready Files'].rows, copyediting: names(await at())});
        });
        await step('accept', async () => {
            const A = sub.DA; await open(page, ed(A.id, roundKey(A)), {press: null}); await wrap(page, 'Revisions Uploaded').locator('button').filter({hasText: /^\s*Upload\s*$/}).click();
            const title = flat(await page.locator('[role="dialog"]:visible h1').last().innerText()); await wizard(page, title, 'five.pdf');
            const d = await (async () => { await open(page, ed(A.id, roundKey(A)), {press: null}); return decide(page, 'Accept Submission', 'delete-5'); })();
            const before = names(await open(page, ed(A.id))); await open(page, ed(A.id, roundKey(A)), {press: null, label: 'delete-5-round'}); const dialog = await del(page, 'Revisions Uploaded', 'five.pdf');
            fact('5. accepted with a revision, then the revision deleted on the round', {selectFiles: d.files, before, dialog, after: names(await open(page, ed(A.id), {label: 'delete-5'}))});
        });
        await step('accept and skip', async () => {
            const A = sub.DS; await open(page, ed(A.id, 'workflow_1'), {press: 'Submission'}); const d = await decide(page, 'Accept and Skip Review', 'delete-7'); const before = names(await open(page, ed(A.id)));
            await open(page, ed(A.id, 'workflow_1'), {press: 'Submission'}); const dialog = await del(page, 'Submission Files', 'article.pdf');
            fact('7. "Accept and Skip Review" with the submission file, then the file deleted on Submission', {selectFiles: d.files, before, dialog, after: names(await open(page, ed(A.id), {label: 'delete-7'}))});
        });
    });

    // ================================================================================================ roles
    await part('roles', async (page) => {
        const T = sub.T; await as(page, 'ed'); await step('a file in each', async () => { await open(page, ed(T.id)); await put(page, DRAFT, 'shared-draft.pdf'); await open(page, ed(T.id)); await put(page, COPY, 'shared-copyed.pdf'); });
        for (const k of ['admin', 'mgr', 'ed', 'ed2', 'pe', 'pe2', 'se', 'sr', ...(isOMP ? [] : ['ge']), 'ce', 'mk']) await step(`editorial ${k}`, async () => {
            await as(page, k); const r = await open(page, ed(T.id), {label: `roles-${k}`}); const out = {title: r.title, lists: Object.fromEntries([DRAFT, COPY].map((l) => [l, r.lists[l] && {above: r.lists[l].above, rows: r.lists[l].rows.length}])), dialogs: r.dialogs};
            for (const [list, n] of [[DRAFT, 'shared-draft.pdf'], [COPY, 'shared-copyed.pdf']]) {
                await open(page, ed(T.id)); const o = (out[list] = {menu: await menu(page, list, n)});
                const w = await openWin(page, list); o.window = w.title; o.groups = Object.keys(w.groups); o.allStages = Object.keys((await showAll(page)).groups); await leaveWin(page, 'Cancel');
                await open(page, ed(T.id)); await put(page, list, `by-${k}.pdf`); o.added = JSON.stringify(names(await open(page, ed(T.id)))).includes(`by-${k}.pdf`);
                await del(page, list, `by-${k}.pdf`); o.gone = !JSON.stringify(names(await open(page, ed(T.id)))).includes(`by-${k}.pdf`);
            }
            out.asked = asks(); fact(`editorial ${k}`, out);
        });
        for (const k of ['au', 'tr', ...(isOMP ? ['ve', 'ca'] : [])]) await step(`author-level ${k}`, async () => { await as(page, k); const r = await open(page, mine(T.id), {label: `roles-${k}`}); fact(`author view ${k}`, {...r, pressed: await download(page, COPY, 'shared-copyed.pdf')}); });
    });

    // ================================================================================================ author
    await part('author', async (page) => {
        const T = sub.T, RV = sub.RV;
        await step('one copyedited file', async () => {
            await as(page, 'au'); await page.goto(url('/dashboard/mySubmissions')); await settle(page, 1000);
            await page.locator('main tr').filter({hasText: T.title}).first().getByRole('button', {name: /^View/}).click(); await page.locator('[data-cy="workflow-primary-items"]').first().waitFor({timeout: 30000}); await settle(page);
            fact('"View" lands on', (await read(page)).title);
            const r = await open(page, mine(T.id), {label: 'author-copyediting'}); const buttons = await panel(page).locator('button:visible, a:visible').evaluateAll((els) => els.map((e) => `${e.tagName.toLowerCase()}: ${(e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ')}`));
            fact('the author at Copyediting', {...r, everyControl: buttons});
        });
        await step('before the stage', async () => {
            fact('the author, submission in review, "Copyediting" pressed', await open(page, mine(RV.id, null), {label: 'author-in-review'}));
            await as(page, 'mgr'); const id = (await app.api.createSubmission({tag: `${S.tag}as${Date.now() % 10000}`, context: S.path, submitter: S.users.au, title: `At submission ${S.tag}`})).submissionId; S.asub = id;
            await as(page, 'au'); fact('the author, submission at Submission, "Copyediting" pressed', await open(page, mine(id, null), {label: 'author-at-submission'}));
        });
        await step('the old address', async () => {
            await as(page, 'au'); const out = {};
            for (const [n, id] of [['at Copyediting', T.id], ['in review', RV.id], ['at Submission', S.asub]]) {
                asks(); await page.goto(url(`/authorDashboard/submission/${id}`)); await settle(page, 1500); await page.locator('[data-cy="workflow-primary-items"]').first().waitFor({timeout: 20000}).catch(() => {}); const r = await read(page); await snap(page, `author-old-${n.replace(/\W+/g, '-')}`);
                out[n] = {url: r.url, title: r.title, headings: r.headings, tabs: await page.locator('[role="tab"]:visible').allInnerTexts(), page: r.page, asked: asks()};
            }
            fact('…/authorDashboard/submission/<number>', out);
        });
    });

    // ================================================================================================ ops
    await part('ops', async (page) => {
        for (const [k, a] of [['mgr', ed], ['au', mine]]) await step(`ops ${k}`, async () => { await as(page, k); for (const key of [null, 'workflow_4', 'workflow_5']) fact(`${k} ${key || 'landing'}`, await open(page, a(sub.P.id, key), {press: null, label: `ops-${k}-${key || 'landing'}`})); });
        await step('ops old address', async () => { await as(page, 'au'); await page.goto(url(`/authorDashboard/submission/${sub.P.id}`)); await settle(page, 1500); const r = await read(page); await snap(page, 'ops-old-address'); fact('…/authorDashboard/submission/<number>', {...r, tabs: await page.locator('[role="tab"]:visible').allInnerTexts()}); });
    });
});
