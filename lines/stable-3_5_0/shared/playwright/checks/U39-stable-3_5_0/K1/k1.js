// U39 on stable-3_5_0, claim check chunk K1: the "Submission Library" window per role, stage and
// status, and the "Add a file", "Edit" and "Delete" windows of both libraries
// (lines/stable-3_5_0/docs/specs/U39-submission-and-publisher-libraries.md: Actors intro and rows
// 1, 2, 4; Fields; Rules 1-5; register A3, A6, A11, retired A2; note v1).
//
// One PART per process; each seeds its own scratch context (tag prefix u39k1), nothing on publicknowledge:
//   roles   every participant level opens the window and adds, renames and deletes a file someone
//           else added; the unassigned, Reviewer and Reader controls; every workflow entry; statuses
//   ebm     the Editorial Board Member: no stage, one stage, the Submission stage (note v1)
//   add     "Add a file" in both libraries: fields, refusals, uploads, "OK" before the upload
//   change  "Edit" and "Delete" in both libraries, and what a deleted file leaves
//   forms   two form languages; a primary language other than the screens'
//   ways    the ways out of a changed window; LIB=sub|pub, WIN=add|edit choose the window (all four
//           without), STATES=<state,…> some of the states only
//
// Re-run, twice (PROBE_RUN=s1, s2), per app:
//   PART=<part> PROBE_FEATURE=U39-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 PKP_E2E_LINE=stable-3_5_0 \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U39-stable-3_5_0/K1/k1.js
// It loads the version's page objects (../../../pages/LibraryPages.js) and no other script.
// No assertions: facts-<part>-<run>-<app>.json, one snapshot per screen, the log prints the facts.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, serverLog} = require('../../../probe');

const PART = process.env.PART || 'roles';
const LIBS = (process.env.LIB || 'sub,pub').split(',');
const WINS = (process.env.WIN || 'add,edit').split(',');
const ONLY = process.env.STATES ? process.env.STATES.split(',') : null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const TAB = {ojs: 'Publisher Library', omp: 'Press Library', ops: 'Preprint Server Library'};
const NEEDS_FILE = 'A library file is required.';

forEachApp(async (app) => {
    const P = require('../../../pages/LibraryPages.js');
    const {ojs, omp, ops} = {ojs: app.name === 'ojs', omp: app.name === 'omp', ops: app.name === 'ops'};
    const FIX = path.join(app.root, 'classes/testing/fixtures');
    const pdf = path.join(FIX, ops ? 'preprint.pdf' : 'article.pdf');
    const facts = {part: PART, app: app.name};
    const factsName = PART === 'ways' ? `facts-ways-${LIBS.join('-')}-${WINS.join('-')}${process.env.STATES ? `-${process.env.STATES.replace(/,/g, '-')}` : ''}` : `facts-${PART}`;
    const save = () => record(factsName, facts);
    const step = async (name, fn) => {
        try { facts[name] = await fn(); } catch (e) { facts[name] = {FAILED: flat(e.message, 500)}; await shot(page, `failed-${name.replace(/\W+/g, '_')}`).catch(() => {}); }
        console.log(`[${app.name} ${PART}] ${name} ${JSON.stringify(facts[name] ?? null).slice(0, 3000)}`);
        save();
        return facts[name];
    };

    const {page, close} = await launch(app);
    page.setDefaultTimeout(30_000);
    const seen = [];
    let answer = 'accept';
    page.on('dialog', async (d) => {
        seen.push(`${d.type()}: ${flat(d.message())}`);
        if (d.type() === 'beforeunload' || answer === 'accept') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {});
    });
    const downloads = [];
    page.on('download', (d) => downloads.push(d.suggestedFilename()));

    // ---- seeding
    const context = async (t, users, extra = {}) => app.api.createContext({tag: t,
        users: Object.entries(users).map(([k, [role, g, f]]) => ({username: `${t}${k}`, roles: [role], givenName: g, familyName: f})),
        ...(ops ? {sections: [{title: 'Preprints', abbrev: 'PRE'}]} : {}), ...extra});
    // A submission past the Submission stage; a press and a journal by their own decisions.
    const inReview = () => (ops ? {} : {files: [{file: 'article.pdf'}], decisions: [ojs ? 'sendExternalReview' : 'skipInternalReview']});
    const inCopyediting = () => (ops ? {} : {files: [{file: 'article.pdf'}], decisions: ['skipExternalReview']});

    // ---- screens
    const snap = async (name) => { const s = await screen(page); record(name, s); await shot(page, name).catch(() => {}); return s; };
    const wfUrl = (ctx, id, mine, key) => app.url(`/index.php/${ctx}/en/dashboard/${mine ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`);
    const header = () => page.locator('[data-cy="sidemodal-header"]').first();
    const wfNames = async () => (await header().getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x, 60)).filter(Boolean);
    const libButton = () => page.getByRole('button', {name: 'Library', exact: true});
    const openWf = async (ctx, id, {mine = false, key} = {}) => {
        await page.goto(wfUrl(ctx, id, mine, key)).catch((e) => ({err: flat(e.message)}));
        const up = await header().waitFor({timeout: 15000}).then(() => true).catch(() => false);
        await idle(page); await sleep(600);
        return up;
    };
    // Every open window by its first heading, top last; read by CSS, since a window on top hides the others from roles.
    const windows = () => page.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].filter((d) => d.getClientRects().length && getComputedStyle(d).visibility !== 'hidden')
        .map((d) => ((d.querySelector('h1, h2') || {}).innerText || d.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 60)));
    const subList = () => new P.LibraryList(page, page.getByRole('dialog', {name: 'Submission Library', exact: true}));
    const openSub = async (ctx, id, opts) => { await openWf(ctx, id, opts); await P.pastCloseWindow(page); await libButton().first().click(); const l = subList(); await l.expectLoaded(); await idle(page); return l; };
    const pubTab = (ctx) => { const t = new P.PublisherLibraryTab(page, ctx, TAB[app.name]); t.contextUrl = (c, p) => app.url(`/index.php/${c}/en${p}`); return t; };
    const openPub = async (ctx) => { await page.goto('about:blank'); const t = pubTab(ctx); await t.goto(); await idle(page); return t.list(); };
    const openVdl = async (list) => { await P.pastCloseWindow(page); await list.viewDocumentLibraryLink().click(); const d = page.getByRole('dialog', {name: 'View Document Library', exact: true}); const l = new P.LibraryList(page, d); await l.expectLoaded(); await idle(page); return {l, d}; };
    const closeWin = async (d) => { answer = 'accept'; await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await d.waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); await P.markClosed(page); await idle(page); };

    // A library list as data: links above it, groups in order, each row's name, icon and arrow.
    const rows = async (list) => list.root().evaluate((g) => {
        const t = (e) => ((e && e.innerText) || '').replace(/\s+/g, ' ').trim();
        const vis = (e) => !!(e && e.getClientRects().length);
        return {heading: t(g.querySelector(':scope > .header h4')), above: [...g.querySelectorAll(':scope > .header a')].filter(vis).map(t), columns: [...g.querySelectorAll('thead th')].map(t),
            groups: [...g.querySelectorAll('tbody.category_grid_body')].map((b) => {
                const none = b.nextElementSibling;
                const files = [...b.querySelectorAll('a.pkp_linkaction_downloadFile')].map((a) => `${a.closest('tr').querySelector('a.show_extras, a.hide_extras') ? '▸' : ''}${t(a)}{${[...a.classList].filter((c) => c.startsWith('pkp_linkaction_icon_')).map((c) => c.slice(20)).join()}}`);
                return `${t(b.querySelector('span.label'))}: ${files.join(', ') || '-'}${none && vis(none) && none.classList.contains('category_placeholder') ? ` [${t(none)}]` : ''}`;
            })};
    });
    // What a list draws for the eye: where the column header sits, and any icon beside each name.
    const drawn = async (list) => list.root().evaluate((g) => {
        const box = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), position: c.position, clip: c.clip, display: c.display, visibility: c.visibility}; };
        const pic = (e, p) => { const c = getComputedStyle(e, p); return [c.content, c.backgroundImage].filter((v) => v && v !== 'none' && v !== 'normal' && v !== '""').join(' '); };
        const th = g.querySelector('thead th');
        return {columnHeader: th && {text: th.innerText.trim(), th: box(th), thead: box(th.closest('thead'))},
            names: [...g.querySelectorAll('a.pkp_linkaction_downloadFile')].map((a) => ({name: a.innerText.trim().slice(0, 20), kind: [...a.classList].filter((c) => c.startsWith('pkp_linkaction_icon_')).join(), icon: [pic(a, null), pic(a, '::before'), pic(a, '::after'), pic(a.closest('td'), null), pic(a.closest('td'), '::before'), pic(a.parentElement, '::before')].filter(Boolean), images: a.closest('td').querySelectorAll('img, svg, i').length}))};
    });
    const strip = async (list, name) => { const s = await list.openStrip(name); return (await s.locator('a:visible, button:visible').allInnerTexts()).map((x) => flat(x)); };

    // The open "Add a file" / "Edit" window: labels, boxes, refusals, the upload area, the "File" lines.
    const readWin = async (w) => w.form().evaluate((f) => {
        const t = (e) => ((e && e.innerText) || '').replace(/\s+/g, ' ').trim();
        const vis = (e) => !!(e && e.getClientRects().length);
        return {labels: [...f.querySelectorAll('fieldset > .section > label')].filter(vis).map(t),
            boxes: [...f.querySelectorAll('input:not([type=hidden]):not([type=file]), textarea, select')].map((e) => `${e.name}${vis(e) ? '' : ' (hidden)'}=${e.tagName === 'SELECT' ? t(e.options[e.selectedIndex]) || e.options[e.selectedIndex].text : e.type === 'checkbox' ? e.checked : e.value.slice(0, 60)}`),
            refusals: [...f.querySelectorAll('label.error')].filter(vis).map((e) => `${(e.closest('fieldset') || {}).id || '?'}: ${t(e)}`),
            upload: [...f.querySelectorAll('.pkp_controller_fileUpload')].filter(vis).map(t), lines: [...f.querySelectorAll('table tr')].map(t),
            address: [...f.querySelectorAll('blockquote')].map(t), foot: t(f).slice(-90), temporaryFile: !!(f.querySelector('input[name=temporaryFileId]') || {}).value,
            messageArea: [...f.querySelectorAll('.pkp_notification')].filter(vis).map(t).filter(Boolean)};
    });
    const isOpen = (w) => w.nameBox().isVisible().catch(() => false);
    // Press "OK" and poll the page for nine seconds at most: the file refusal's onset and end, the window's state.
    const pressOk = async (w) => {
        await screen(page); // drops earlier notices
        const t0 = Date.now(); const out = {};
        out.okEnabled = await w.okButton().isEnabled();
        await w.okButton().click();
        let on = null, off = null;
        while (Date.now() - t0 < 9000 && off == null) {
            await sleep(150);
            const [there, open] = await page.evaluate((n) => [[...document.querySelectorAll('.app__notifications .pkpNotification')].some((e) => e.innerText.includes(n)), !![...document.querySelectorAll('input[name^="libraryFileName"]')].find((e) => e.getClientRects().length)], NEEDS_FILE).catch(() => [false, null]);
            if (there && on == null) { on = Date.now() - t0; out.box = await page.locator('.app__notifications .pkpNotification').first().boundingBox().catch(() => null); out.whileShown = await readWin(w).catch(() => null); }
            if (!there && on != null) off = Date.now() - t0;
            if (on == null && open === false) break;
            if (on == null && Date.now() - t0 > 3500) break;
        }
        await idle(page);
        out.noticeFromMs = on; out.noticeToMs = off; out.open = await isOpen(w);
        if (!out.open) await P.markClosed(page);
        if (out.open) out.window = await readWin(w);
        out.notices = (await screen(page)).notices;
        return out;
    };
    // A file dropped on the upload area, through the browser's own drag events.
    const drop = async (w, file) => {
        const box = await w.uploadArea().boundingBox();
        const c = await page.context().newCDPSession(page);
        const x = box.x + box.width / 2, y = box.y + box.height / 3;
        for (const type of ['dragEnter', 'dragOver', 'drop']) await c.send('Input.dispatchDragEvent', {type, x, y, data: {items: [], files: [file], dragOperationsMask: 1}});
        await c.detach();
        await page.waitForFunction(() => [...document.querySelectorAll('input[name=temporaryFileId]')].some((e) => e.value), null, {timeout: 15000}).catch(() => {});
        await idle(page);
    };
    // The decision page's "Attach Files" › "Library Files" (Initial Decline; a preprint server's Decline).
    const composerList = async (ctx, id) => {
        await page.goto(app.url(`/index.php/${ctx}/en/decision/record/${id}?decision=8`)); await idle(page);
        await page.getByRole('button', {name: 'Attach Files', exact: true}).first().click(); await idle(page);
        await page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'Attach Library Files', exact: true}).first().click(); await sleep(900); await idle(page);
        const s = await screen(page); await shot(page, 'composer-library-files').catch(() => {});
        return flat((s.text.dialog || '').replace(/^[\s\S]*?Library Files/, 'Library Files'), 700);
    };
    // A typed address: what the browser shows, or the download it starts.
    const visit = async (url) => { const n = downloads.length; const r = await page.goto(url).catch((e) => ({err: flat(e.message, 80)})); await sleep(700); return {status: r && r.status ? r.status() : r, body: r && r.err ? null : flat(await page.locator('body').innerText().catch(() => ''), 120), downloads: downloads.slice(n)}; };
    const as = async (user, ctx) => { answer = 'accept'; await signIn(page, user, {contextPath: ctx}); await idle(page); };

    // ================================================================================ roles
    const roles = async () => {
        const t = tag('u39k1r');
        const U = {mg: ['manager', 'Mona', 'Manager'], se: ['sectionEditor', 'Sean', 'Section'], su: ['sectionEditor', 'Sue', 'Unassigned'], au: ['author', 'Ava', 'Author'], a2: ['author', 'Otto', 'Other'], rd: ['reader', 'Rita', 'Reader']};
        if (!ops) Object.assign(U, {ed: ['editor', 'Eddie', 'Editor'], pe: ['productionEditor', 'Pat', 'Production'], pu: ['productionEditor', 'Paul', 'Unassigned'], ce: ['copyeditor', 'Cora', 'Copy'], cu: ['copyeditor', 'Curt', 'Unassigned'],
            le: ['layoutEditor', 'Lee', 'Layout'], pr: ['proofreader', 'Pia', 'Proof'], de: ['designer', 'Dee', 'Designer'], ix: ['indexer', 'Ian', 'Indexer'], fu: ['funding', 'Fay', 'Funding'], mk: ['marketing', 'Max', 'Marketing'], tr: ['translator', 'Tom', 'Translator'], rv: ['externalReviewer', 'Rex', 'Reviewer']});
        if (ojs) Object.assign(U, {ge: ['guestEditor', 'Gil', 'Guest'], sm: ['subscriptionManager', 'Sam', 'Subscription']});
        if (omp) Object.assign(U, {ve: ['volumeEditor', 'Vera', 'Volume'], ca: ['chapterAuthor', 'Chad', 'Chapter']});
        const c = await context(t, U, {libraryFiles: [{name: 'Journal guide', type: 'Permissions'}]});
        const part = ['se', 'ge', 'pe', 'ce', 'le', 'pr', 'de', 'ix', 'fu', 'mk', 'tr', 've', 'ca'].filter((k) => U[k]);
        const parts = (ks) => ks.filter((k) => U[k]).map((k) => ({username: `${t}${k}`, role: U[k][0]}));
        const actors = [['admin', false], ['mg', false], ['ed', false], ...part.map((k) => [k, ['tr', 've', 'ca'].includes(k)]), ['au', true]].filter(([k]) => k === 'admin' || U[k]);
        const mkSub = (n, x) => app.api.createSubmission({tag: `${t}${n}`, context: c.path, submitter: `${t}au`, title: `K1 ${n} ${t}`, ...x});
        const S1 = await mkSub('review', {participants: parts(part), ...inReview(), ...(ops ? {} : {reviewRounds: [{reviewers: [{username: `${t}rv`, status: 'accepted'}]}]}), libraryFiles: actors.map(([k]) => ({name: `For ${k}`, type: 'Reports'}))});
        const S2 = await mkSub('start', {participants: parts(['se', 'fu']), libraryFiles: [{name: 'Other submission note', type: 'Marketing'}]});
        const st = {start: S2};
        if (!ops) st.copyediting = await mkSub('copyediting', {participants: parts(['se', 'ce', 'le']), ...inCopyediting()});
        if (!ops) st.production = await mkSub('production', {participants: parts(['se', 'ce', 'le']), files: [{file: 'article.pdf'}], decisions: ['skipExternalReview', 'sendToProduction']});
        st.published = await mkSub('published', {participants: parts(['se', 'ce', 'le']), published: true, ...(ops ? {} : {files: [{file: 'article.pdf'}]})});
        st.declined = await mkSub('declined', {participants: parts(['se', 'ce', 'le']), decisions: [ops ? 'decline' : 'initialDecline']});
        facts.seed = {t, S1: S1.submissionId, st: Object.fromEntries(Object.entries(st).map(([k, v]) => [k, v.submissionId]))};
        const name = (k) => (k === 'admin' ? 'admin' : `${t}${k}`);
        const panel = async () => { const x = (await screen(page)).text.dialog || ''; return ["You don't currently have access to that stage of the workflow.", 'The current role does not have access to this operation.'].filter((y) => x.includes(y)); };

        for (const [k, mine] of actors) await step(`participant ${k}`, async () => {
            await as(name(k), c.path);
            const o = {};
            await openWf(c.path, S1.submissionId, {mine});
            const s = await snap(`roles-${k}-workflow`);
            o.header = await wfNames(); o.panel = await panel(); o.address = page.url().replace(/^.*\?/, '');
            if (!(await libButton().count())) { o.page = flat(s.text.dialog || s.text.main, 300); return o; }
            await libButton().first().click(); const list = subList(); await list.expectLoaded(); await idle(page);
            await snap(`roles-${k}-library`);
            o.windows = await windows(); o.list = await rows(list);
            // This submission's window: another's file and the journal's file are not in it.
            const text = await list.root().innerText(); o.foreign = ['Other submission note', 'Journal guide'].filter((x) => text.includes(x));
            o.strip = await strip(list, `For ${k}`); await snap(`roles-${k}-strip`);
            let w = await list.openEdit(`For ${k}`); await w.nameBox().fill(`Renamed by ${k}`); await w.ok();
            await list.expectListed(`Renamed by ${k}`); o.renamed = true;
            w = await list.openAdd(); await w.add({name: `Added by ${k}`, type: 'Other', file: pdf}); await list.expectListed(`Added by ${k}`); o.added = true;
            const d = await list.openDelete(`Renamed by ${k}`); o.question = flat(await d.dialog().innerText()); await d.okButton().click(); await d.expectClosed(); await idle(page);
            o.deletedGone = (await list.nameLink(`Renamed by ${k}`).count()) === 0;
            const v = await openVdl(list); o.vdl = await rows(v.l); await snap(`roles-${k}-vdl`);
            await closeWin(v.d); o.afterVdl = await windows();
            await closeWin(page.getByRole('dialog', {name: 'Submission Library', exact: true})); o.afterClose = await windows();
            return o;
        });
        await step('manager afterwards', async () => { await as(`${t}mg`, c.path); const l = await openSub(c.path, S1.submissionId); await snap('roles-manager-after'); return rows(l); });
        // Not participants: nobody assigned them, or their role never reaches the workflow.
        for (const k of ['su', 'cu', 'pu', 'a2', 'rv', 'rd', 'sm'].filter((x) => U[x])) await step(`control ${k}`, async () => {
            await as(name(k), c.path); const o = {};
            for (const mine of [false, true]) {
                await openWf(c.path, S1.submissionId, {mine}); const s = await snap(`control-${k}-${mine ? 'mine' : 'editorial'}`);
                o[mine ? 'mySubmissions' : 'editorial'] = {library: await libButton().count(), page: flat(s.text.dialog || (s.text.main || '').slice(-300), 260), url: page.url().replace(/^.*\/index\.php/, '').slice(0, 130)};
            }
            return o;
        });
        // Every entry of the workflow's menu keeps "Library" in the header.
        for (const [k, mine] of [['mg', false], ['se', false], [ops ? null : 'ce', false], ['au', true]].filter(([x]) => x && U[x])) await step(`entries ${k}`, async () => {
            await as(name(k), c.path); await openWf(c.path, S1.submissionId, {mine}); const o = {};
            const nav = page.locator('[role="dialog"] nav').first();
            // The entries that open a page; a heading or a review stage only folds its list.
            const leaves = nav.locator('[role="treeitem"]:not([aria-expanded])');
            const n = await leaves.count();
            for (let i = 0; i < n; i++) {
                const e = leaves.nth(i).locator('a').first(); if (!(await e.isVisible().catch(() => false))) continue;
                const label = flat(await e.innerText(), 40);
                await e.click({timeout: 8000}).catch((x) => { o[`${label} (press)`] = flat(x.message, 80); }); await sleep(700); await idle(page);
                const err = page.getByRole('dialog', {name: 'Error', exact: true});
                const refused = (await err.count()) ? flat(await err.innerText(), 160) : null;
                if (refused) { await err.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(700); }
                o[label] = {header: await wfNames(), library: await libButton().count(), panel: await panel(), ...(refused ? {refused} : {})};
            }
            await snap(`entries-${k}`);
            return o;
        });
        // Statuses and stages, one account per permission level; on an entry closed to the role the window works as anywhere.
        for (const [sk, sub] of Object.entries(st)) for (const [k, mine] of [['mg', false], ['se', false], [sk === 'start' ? 'fu' : 'ce', false], ['au', true]].filter(([x]) => U[x])) await step(`status ${sk} ${k}`, async () => {
            await as(name(k), c.path); const l = await openSub(c.path, sub.submissionId, {mine}); const o = {header: null, panel: null};
            await snap(`status-${sk}-${k}`); o.list = await rows(l);
            const w = await l.openAdd(); await w.add({name: `Note by ${k}`, type: 'Other', file: pdf}); await l.expectListed(`Note by ${k}`);
            await closeWin(page.getByRole('dialog', {name: 'Submission Library', exact: true})); o.header = await wfNames(); o.panel = await panel();
            const again = await openSub(c.path, sub.submissionId, {mine}); o.reloaded = (await rows(again)).groups;
            return o;
        });
    };

    // ================================================================================ ebm (note v1)
    const ebm = async () => {
        const t = tag('u39k1e');
        const c = await context(t, {mg: ['manager', 'Mona', 'Manager'], eb: ['editorialBoardMember', 'Ebba', 'Board'], au: ['author', 'Ava', 'Author'], se: ['sectionEditor', 'Sean', 'Section']}, {libraryFiles: [{name: 'Journal guide', type: 'Permissions'}]});
        const mk = (n, eb) => app.api.createSubmission({tag: `${t}${n}`, context: c.path, submitter: `${t}au`, title: `K1 ${n} ${t}`, participants: [{username: `${t}se`, role: 'sectionEditor'}, ...(eb ? [{username: `${t}eb`, role: 'editorialBoardMember'}] : [])], ...inCopyediting(), libraryFiles: [{name: 'Board paper', type: 'Reports'}]});
        const mine = await mk('assigned', true), not = await mk('unassigned', false);
        facts.seed = {t, assigned: mine.submissionId, unassigned: not.submissionId};
        const read = async (label, id) => {
            const up = await openWf(c.path, id); const s = await snap(`ebm-${label}`); const o = {up, windows: await windows(), dialog: flat(s.text.dialog, 400), header: await wfNames(), library: await libButton().count()};
            const err = page.getByRole('dialog', {name: 'Error', exact: true});
            if (await err.count()) { await err.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(900); await idle(page); o.afterOk = {windows: await windows(), library: await libButton().count(), url: page.url().replace(/^.*\/index\.php/, '')}; await snap(`ebm-${label}-after-ok`); }
            return o;
        };
        const tick = (label, stage) => step(label, async () => {
            await as(`${t}mg`, c.path); await page.goto('about:blank'); await page.goto(app.url(`/index.php/${c.path}/en/management/settings/access`)); await idle(page);
            await page.getByRole('tab', {name: 'Roles', exact: true}).click(); const g = page.locator('#roleGridContainer'); await g.locator('tr.gridRow').first().waitFor(); await idle(page);
            const row = () => g.locator('tr.gridRow').filter({hasText: 'Editorial Board Member'}).first();
            const cols = async () => { const h = (await g.locator('thead th').allInnerTexts()).map((x) => flat(x)); const b = await row().locator('td').evaluateAll((a) => a.map((x) => { const i = x.querySelector('input[type=checkbox]'); return i ? (i.checked ? 'ticked' : 'unticked') : x.innerText.replace(/\s+/g, ' ').trim(); })); return h.map((x, i) => `${x}=${b[i]}`); };
            const o = {before: await cols()}; await snap(`${label.replace(/\W+/g, '-')}-roles`);
            if (!stage) return o;
            await row().locator('a.show_extras').click(); await row().locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click();
            const f = page.locator('form#userGroupForm'); await f.waitFor(); await f.locator('input[name="assignedStages[]"]').first().waitFor({state: 'attached'}); await idle(page); await sleep(500);
            o.boxes = await f.locator('input[name="assignedStages[]"]').evaluateAll((e) => e.map((x) => `${(x.closest('label') || x.labels[0] || x.parentElement).innerText.trim()}=${x.checked}`));
            await f.getByRole('checkbox', {name: stage, exact: true}).check(); await snap(`${label.replace(/\W+/g, '-')}-edit`);
            await f.getByRole('button', {name: 'OK', exact: true}).click(); await f.waitFor({state: 'hidden'}); await idle(page); await sleep(800);
            o.after = await cols(); return o;
        });
        await tick('roles as installed', null);
        await step('installed', async () => { await as(`${t}eb`, c.path); const o = {assigned: await read('installed-assigned', mine.submissionId), unassigned: await read('installed-unassigned', not.submissionId)}; await page.goto(app.url(`/index.php/${c.path}/en/dashboard/editorial`)); await idle(page); const s = await snap('ebm-installed-dashboard'); o.dashboard = flat(s.text.main, 500); return o; });
        const works = (label) => step(label, async () => {
            await as(`${t}eb`, c.path); const o = {assigned: await read(`${label.replace(/\W+/g, '-')}-assigned`, mine.submissionId)};
            if (o.assigned.library) {
                await libButton().first().click(); const l = subList(); await l.expectLoaded(); await idle(page); await snap(`${label.replace(/\W+/g, '-')}-library`);
                o.list = await rows(l); o.strip = await strip(l, 'Board paper');
                const w = await l.openAdd(); await w.add({name: `Board note ${label}`, type: 'Other', file: pdf}); await l.expectListed(`Board note ${label}`); o.added = true;
                const e = await l.openEdit(`Board note ${label}`); await e.nameBox().fill(`Board note 2 ${label}`); await e.ok(); await l.expectListed(`Board note 2 ${label}`); o.renamed = true;
                const d = await l.openDelete(`Board note 2 ${label}`); await d.okButton().click(); await d.expectClosed(); await idle(page); o.deleted = (await rows(l)).groups;
                const v = await openVdl(l); o.vdl = await rows(v.l); await snap(`${label.replace(/\W+/g, '-')}-vdl`); await closeWin(v.d);
                const n = downloads.length; await l.nameLink('Board paper').click(); await sleep(3500);
                o.pressedName = {downloads: downloads.slice(n), url: page.url().replace(/^.*\/index\.php/, '').slice(0, 160), body: flat(await page.locator('body').innerText(), 120)}; await shot(page, `${label.replace(/\W+/g, '-')}-download`);
            }
            o.unassigned = await read(`${label.replace(/\W+/g, '-')}-unassigned`, not.submissionId);
            return o;
        });
        await tick(ops ? 'tick Production' : 'tick Copyediting', ops ? 'Production' : 'Copyediting');
        await works('one stage');
        if (!ops) { await tick('tick Submission', 'Submission'); await works('with Submission'); }
    };

    // ================================================================================ add
    const add = async () => {
        const t = tag('u39k1a');
        const c = await context(t, {mg: ['manager', 'Mona', 'Manager'], au: ['author', 'Ava', 'Author']});
        const S = await app.api.createSubmission({tag: `${t}s`, context: c.path, submitter: `${t}au`, title: `K1 add ${t}`});
        facts.seed = {t, S: S.submissionId};
        const odd = outFile('odd-type.xyz'); fs.writeFileSync(odd, 'u39k1 odd\n');
        const empty = outFile('empty.txt'); fs.writeFileSync(empty, '');
        const big = outFile('big.pdf'); fs.writeFileSync(big, Buffer.concat([fs.readFileSync(pdf), Buffer.alloc(3 * 1024 * 1024, 32)]));
        const run = async (lib, user, open) => {
            let l; const st = (n, fn) => step(`${lib} ${n}`, fn);
            const fresh = async () => { l = await open(); return l; };
            await as(`${t}${user}`, c.path); await fresh();
            await st('window', async () => { const w = await l.openAdd(); const s = await snap(`add-${lib}-window`); const o = await readWin(w); o.types = await w.typeOptions(); o.title = await w.heading().innerText(); o.aria = s.aria.dialogs.slice(-1)[0]; if (lib === 'pub') o.publicSentence = flat(await w.form().locator('fieldset, .section').filter({hasText: 'Public Access'}).last().innerText(), 400);
                await loc(page, `${lib} "Add a file" OK`, w.okButton()); await loc(page, `${lib} "Add a file" Cancel`, w.cancelLink()); await w.cancel(); return o; });
            await st('OK on an empty window', async () => { const w = await l.openAdd(); const o = await pressOk(w); await snap(`add-${lib}-empty-ok`); await w.cancel(); o.after = await rows(l); return o; });
            await st('Name of 300 characters', async () => { const w = await l.openAdd(); await w.nameBox().click(); await page.keyboard.type('N'.repeat(300)); const o = {kept: (await w.nameBox().inputValue()).length}; await w.chooseType('Other'); await w.upload(pdf); await w.ok(); o.listed = (await l.nameLinks().allInnerTexts()).map((x) => flat(x, 300).length); await snap(`add-${lib}-long-name`); return o; });
            await st('OK with no file', async () => { const w = await l.openAdd(); await w.nameBox().fill('No file'); await w.chooseType('Other'); await w.descriptionBox().fill('Typed too'); const o = await pressOk(w); await snap(`add-${lib}-no-file`); await w.cancel(); o.afterCancel = (await rows(l)).groups; await fresh(); o.afterReload = (await rows(l)).groups; return o; });
            await st('OK while the file uploads', async () => { const w = await l.openAdd(); await w.nameBox().fill('Early OK'); await w.chooseType('Other'); const h = await P.holdUploads(page); await w.chooseFile(pdf); await h.intercepted; await sleep(400); const o = {area: flat(await w.uploadArea().innerText())}; await shot(page, `add-${lib}-uploading`);
                o.first = await pressOk(w); await h.release(); await sleep(800); o.afterUpload = await readWin(w); o.second = await pressOk(w); await sleep(600); o.listed = (await rows(l)).groups; await fresh(); o.afterReload = (await rows(l)).groups; return o; });
            if (user === 'au') return;
            await st('Description empty, two alike, Cancel', async () => { const o = {}; for (let i = 0; i < 2; i++) { const w = await l.openAdd(); await w.add({name: 'Twin', type: 'Permissions', file: pdf}); } o.twins = (await rows(l)).groups; const b = await l.openAdd(); await b.add({name: 'Blank words', type: 'Other', file: pdf}); const e = await l.openEdit('Blank words'); o.edit = await readWin(e); await e.cancel();
                const w = await l.openAdd(); await w.nameBox().fill('Cancelled'); await w.chooseType('Reports'); await w.upload(pdf); seen.splice(0); await w.cancel(); o.cancelAsked = seen.splice(0); o.afterCancel = (await rows(l)).groups; return o; });
            await st('one file per type', async () => { const w0 = await l.openAdd(); const types = (await w0.typeOptions()).slice(1); await w0.cancel(); const o = {types, preselected: {}}; for (const y of types) { const w = await l.openAdd(); await w.descriptionBox().fill(`Secret words ${y}`); await w.add({name: `A ${y} file`, type: y, file: pdf}); } o.groups = (await rows(l)).groups; o.descriptionShown = (await l.root().innerText()).includes('Secret words'); for (const y of types) { const e = await l.openEdit(`A ${y} file`); o.preselected[y] = [await e.selectedType(), await e.descriptionBox().inputValue()]; await e.cancel(); } await snap(`add-${lib}-types`); return o; });
            await st('kinds of file', async () => { const o = {}; for (const [n, f] of [['Picture', path.join(FIX, 'figure.png')], ['Vector', path.join(FIX, 'cover.svg')], ['Word file', path.join(FIX, ops ? 'preprint.docx' : 'article.docx')], ['Text', path.join(FIX, 'not-an-image.txt')], ['Odd type', odd]]) { if (!fs.existsSync(f)) { o[n] = 'no fixture'; continue; } const w = await l.openAdd(); await w.nameBox().fill(n); await w.chooseType('Other'); await w.upload(f); o[n] = {area: flat(await w.uploadArea().innerText())}; await w.ok(); } o.groups = (await rows(l)).groups; await snap(`add-${lib}-kinds`); await l.nameLink('Odd type').scrollIntoViewIfNeeded(); await shot(page, `add-${lib}-kinds-scrolled`, {viewport: true}); o.drawn = await drawn(l); return o; });
            await st('dropped, then changed', async () => { const w = await l.openAdd(); await w.nameBox().fill('Dropped'); await w.chooseType('Reports'); await drop(w, pdf); const o = {dropped: await readWin(w)}; await snap(`add-${lib}-dropped`); await w.chooseFile(path.join(FIX, 'replacement.pdf')); await sleep(2500); await idle(page); o.changed = await readWin(w); await snap(`add-${lib}-changed-file`); if (o.changed.temporaryFile) { await w.ok(); const e = await l.openEdit('Dropped'); o.lines = lib === 'sub' ? (await readWin(e)).lines : (await readWin(e)).lines; await e.cancel(); } else await w.cancel(); return o; });
            await st('names of blanks and marks', async () => { let w = await l.openAdd(); await w.nameBox().fill('   '); await w.chooseType('Other'); await w.upload(pdf); const o = {blanks: await pressOk(w)}; if (o.blanks.open) await w.cancel(); w = await l.openAdd(); await w.add({name: 'R&D "draft" 5 < 6', type: 'Other', file: pdf}); o.marks = (await l.nameLinks().allInnerTexts()).map((x) => flat(x, 60)); const e = await l.openEdit('R&D "draft" 5 < 6'); o.markEdit = await e.nameBox().inputValue(); await e.cancel(); return o; });
            await st('an empty file', async () => { const w = await l.openAdd(); await w.nameBox().fill('Empty file'); await w.chooseType('Other'); await w.chooseFile(empty); await sleep(3000); await idle(page); const o = {window: await readWin(w), notices: (await snap(`add-${lib}-empty-file`)).notices, asked: seen.splice(0)}; o.ok = await pressOk(w); if (o.ok.open) await w.cancel(); o.after = (await rows(l)).groups.slice(-1); return o; });
            await st('a file over the upload limit', async () => { const log = serverLog(app), from = log.mark(); const w = await l.openAdd(); await w.nameBox().fill('Too big'); await w.chooseType('Other'); await w.chooseFile(big); await sleep(5000); await idle(page); const s = await snap(`add-${lib}-too-big`); const o = {window: await readWin(w), notices: s.notices, asked: seen.splice(0), log: log.since(from, {only: `/${c.path}/`}).slice(0, 6)}; o.ok = await pressOk(w); if (o.ok.open) await w.cancel(); return o; });
            // The window's own ways out, nothing typed anywhere.
            if (lib === 'sub') for (const way of ['Escape', 'beside']) await st(`library window: ${way}`, async () => { await fresh(); const b = await page.getByRole('dialog', {name: 'Submission Library', exact: true}).boundingBox(); if (way === 'Escape') await page.keyboard.press('Escape'); else await page.mouse.click(30, 450); await sleep(1200); await snap(`library-window-${way}`); return {box: b, windows: await windows()}; });
        };
        await run('sub', 'mg', () => openSub(c.path, S.submissionId));
        await run('pub', 'mg', () => openPub(c.path));
        await run('author', 'au', () => openSub(c.path, S.submissionId, {mine: true}));
    };

    // ================================================================================ change
    const change = async () => {
        const t = tag('u39k1c');
        const c = await context(t, {mg: ['manager', 'Mona', 'Manager'], au: ['author', 'Ava', 'Author']}, {libraryFiles: [{name: 'One', type: 'Other', publicAccess: true, description: 'First words'}, {name: 'Two', type: 'Other'}, {name: 'Three', type: 'Other'}, {name: 'Alone', type: 'Reports', publicAccess: true}]});
        const S = await app.api.createSubmission({tag: `${t}s`, context: c.path, submitter: `${t}au`, title: `K1 change ${t}`, libraryFiles: [{name: 'One', type: 'Other', description: 'First words'}, {name: 'Two', type: 'Other'}, {name: 'Three', type: 'Other'}, {name: 'Alone', type: 'Reports'}].map((x) => ({...x, name: `${x.name} sub`}))});
        facts.seed = {t, S: S.submissionId};
        await as(`${t}mg`, c.path);
        for (const lib of ['sub', 'pub']) {
            const n = (x) => (lib === 'sub' ? `${x} sub` : x);
            const open = () => (lib === 'sub' ? openSub(c.path, S.submissionId) : openPub(c.path));
            const st = (x, fn) => step(`${lib} ${x}`, fn);
            let l = await open();
            await st('list and Edit window', async () => { const o = {list: await rows(l), strip: await strip(l, n('One'))}; const e = await l.openEdit(n('One')); const s = await snap(`change-${lib}-edit`); o.window = await readWin(e); o.title = await e.heading().innerText(); o.aria = s.aria.dialogs.slice(-1)[0]; await e.cancel(); return o; });
            await st('order after an edit', async () => { const o = {before: (await rows(l)).groups}; const e = await l.openEdit(n('One')); await e.nameBox().fill(n('One renamed')); await e.ok(); await l.expectListed(n('One renamed')); o.after = (await rows(l)).groups; l = await open(); o.reloaded = (await rows(l)).groups; return o; });
            await st('refusals in Edit', async () => { const o = {}; const e = await l.openEdit(n('Two')); await e.nameBox().fill(''); o.noName = await pressOk(e); await e.nameBox().fill(n('Two')); await e.typeSelect().selectOption({index: 0}); o.noType = await pressOk(e); await snap(`change-${lib}-refused`); await e.cancel(); o.after = (await rows(l)).groups; return o; });
            await st('type changed', async () => { const e = await l.openEdit(n('Two')); await e.chooseType('Marketing'); await e.ok(); const o = {after: (await rows(l)).groups}; l = await open(); o.reloaded = (await rows(l)).groups; await snap(`change-${lib}-moved`); return o; });
            await st('Cancel after a change', async () => { const e = await l.openEdit(n('Three')); await e.nameBox().fill('Never saved'); await e.chooseType('Marketing'); seen.splice(0); await e.cancel(); const o = {asked: seen.splice(0), after: (await rows(l)).groups}; l = await open(); o.reloaded = (await rows(l)).groups; return o; });
            await st('Description emptied', async () => { let e = await l.openEdit(n('One renamed')); const o = {was: await e.descriptionBox().inputValue(), labels: (await readWin(e)).labels}; await e.descriptionBox().fill(''); o.ok = await pressOk(e); if (o.ok.open) await e.cancel(); l = await open(); e = await l.openEdit(n('One renamed')); o.reloaded = await e.descriptionBox().inputValue(); await e.cancel(); return o; });
            const id = await l.fileId(n('Alone')).catch(() => null);
            const down = (i) => app.url(`/index.php/${c.path}/$$$call$$$/api/file/file-api/download-library-file?libraryFileId=${i}${lib === 'sub' ? `&submissionId=${S.submissionId}` : ''}`);
            await st('address before', async () => { const o = {href: await l.nameLink(n('Alone')).getAttribute('href'), typed: await visit(down(id))}; if (lib === 'pub') o.publicAddress = await visit(app.url(`/index.php/${c.path}/libraryFiles/downloadPublic/${id}`)); o.noSuchNumber = await visit(down(999999)); o.composer = await composerList(c.path, S.submissionId); l = await open(); return o; });
            await st('name pressed', async () => { const r = await l.download(n('Alone')); return {file: r.download.suggestedFilename(), stayed: r.before === r.after, windows: await windows()}; });
            await st('Delete dialog', async () => { const o = {}; let d = await l.openDelete(n('Alone')); const s = await snap(`change-${lib}-delete`); o.text = flat(await d.dialog().innerText()); o.buttons = (await d.dialog().getByRole('button').allInnerTexts()).map((x) => flat(x)); o.aria = s.aria.dialogs.slice(-1)[0]; await d.cancelButton().click(); await d.expectClosed(); await idle(page); o.afterCancel = (await rows(l)).groups;
                d = await l.openDelete(n('Alone')); await page.keyboard.press('Escape'); await sleep(1200); o.escape = {windows: await windows(), dialogOpen: await d.dialog().isVisible().catch(() => false)}; l = await open(); o.afterEscape = (await rows(l)).groups; return o; });
            await st('Delete OK', async () => { const d = await l.openDelete(n('Alone')); await d.okButton().click(); await d.expectClosed(); await idle(page); await sleep(500); const o = {after: (await rows(l)).groups, notices: (await snap(`change-${lib}-deleted`)).notices}; l = await open(); o.reloaded = (await rows(l)).groups; o.typed = await visit(down(id)); if (lib === 'pub') o.publicAddress = await visit(app.url(`/index.php/${c.path}/libraryFiles/downloadPublic/${id}`)); o.composer = await composerList(c.path, S.submissionId); if (lib === 'pub') { const sl = await openSub(c.path, S.submissionId); const v = await openVdl(sl); o.vdl = (await rows(v.l)).groups; } l = await open(); return o; });
            await st('one of several deleted', async () => { const d = await l.openDelete(n('Three')); await d.okButton().click(); await d.expectClosed(); await idle(page); await sleep(500); return rows(l); });
        }
        await step('author sees the end', async () => { await as(`${t}au`, c.path); const l = await openSub(c.path, S.submissionId, {mine: true}); return rows(l); });
    };

    // ================================================================================ forms
    const forms = async () => {
        for (const [label, primary] of [['english first', 'en'], ['french first', 'fr_CA']]) {
            const t = tag(primary === 'en' ? 'u39k1f' : 'u39k1g');
            const c = await context(t, {mg: ['manager', 'Fran', 'Forms'], au: ['author', 'Abe', 'Author']}, {context: {name: {en: `Forms ${t}`, fr_CA: `Formes ${t}`}, primaryLocale: primary, supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']},
                ...(ops ? {sections: [{title: {en: 'Preprints', fr_CA: 'Prépublications'}, abbrev: 'PRE'}]} : {})});
            const S = await app.api.createSubmission({tag: `${t}s`, context: c.path, submitter: `${t}au`, title: `K1 forms ${t}`, locale: primary});
            const other = primary === 'en' ? 'fr_CA' : 'en';
            await as(`${t}mg`, c.path);
            for (const lib of ['sub', 'pub']) await step(`${label} ${lib}`, async () => {
                const open = () => (lib === 'sub' ? openSub(c.path, S.submissionId) : openPub(c.path)); let l = await open(); const o = {};
                const box = (w, f, x) => w.form().locator(`[name="${f}[${x}]"]`);
                const shown = async (w) => Object.fromEntries(await Promise.all(['libraryFileName', 'description'].flatMap((f) => [primary, other].map(async (x) => [`${f} ${x}`, await box(w, f, x).isVisible()]))));
                let w = await l.openAdd(); o.opened = await shown(w); await snap(`forms-${primary}-${lib}-opened`);
                await box(w, 'libraryFileName', primary).click(); await sleep(700); o.nameFocused = await shown(w); const s = await snap(`forms-${primary}-${lib}-name-focused`); o.aria = flat((s.aria.dialogs.slice(-1)[0] || '').replace(/^[\s\S]*?heading/, 'heading'), 900);
                o.names = await w.form().locator('input[name^="libraryFileName"]').evaluateAll((e) => e.map((x) => ({name: x.name, max: x.maxLength, label: x.labels && [...x.labels].map((y) => y.innerText.trim()).join('|'), placeholder: x.placeholder, labelBox: x.labels && [...x.labels].map((y) => { const r = y.getBoundingClientRect(), c = getComputedStyle(y); return `${Math.round(r.width)}x${Math.round(r.height)} at ${Math.round(r.x)},${Math.round(r.y)} ${c.position} ${c.display} clip ${c.clip} opacity ${c.opacity}`; }).join('|')})));
                await box(w, 'libraryFileName', other).click(); await page.keyboard.type('N'.repeat(300)); await sleep(500); o.otherFocused = await shown(w); o.otherKept = (await box(w, 'libraryFileName', other).inputValue()).length;
                await w.typeSelect().focus(); await sleep(900); o.nameLeft = await shown(w);
                await box(w, 'description', primary).click(); await sleep(700); o.descriptionFocused = await shown(w); await snap(`forms-${primary}-${lib}-description-focused`);
                await w.chooseType('Other'); await w.upload(pdf); o.otherOnly = await pressOk(w); await snap(`forms-${primary}-${lib}-other-only`); if (o.otherOnly.open) await w.cancel();
                w = await l.openAdd(); await w.add({name: `Primary only ${lib}`, type: 'Other', file: pdf}); o.primaryOnly = (await rows(l)).groups;
                w = await l.openAdd(); await box(w, 'libraryFileName', primary).fill(`Both primary ${lib}`); await box(w, 'libraryFileName', primary).focus(); await box(w, 'libraryFileName', other).fill(`Both other ${lib}`); await w.chooseType('Reports'); await w.upload(pdf); await w.ok(); o.both = (await rows(l)).groups; await snap(`forms-${primary}-${lib}-list`);
                const e = await l.nameLinks().evaluateAll((a) => a.map((x) => x.innerText.trim())); o.listed = e;
                const first = e.find((x) => x.startsWith('Both')); w = await l.openEdit(first); o.edit = await shown(w); await w.nameBox().click(); await sleep(500); o.editFocused = await shown(w); o.editRead = (await readWin(w)).boxes; await w.cancel(); return o;
            });
        }
    };

    // ================================================================================ ways (Rule 3b, A11)
    const ways = async () => {
        const t = tag('u39k1w');
        const c = await context(t, {mg: ['manager', 'Mona', 'Manager'], au: ['author', 'Ava', 'Author']}, {libraryFiles: [{name: 'Kept file', type: 'Reports', description: 'Kept words'}]});
        const S = await app.api.createSubmission({tag: `${t}s`, context: c.path, submitter: `${t}au`, title: `K1 ways ${t}`, libraryFiles: [{name: 'Kept file', type: 'Reports', description: 'Kept words'}]});
        facts.seed = {t, S: S.submissionId};
        await as(`${t}mg`, c.path);
        const type = async (b, x) => { await b.click(); await page.keyboard.press('End'); await page.keyboard.type(x); };
        for (const lib of LIBS) for (const win of WINS) {
            const open = () => (lib === 'sub' ? openSub(c.path, S.submissionId) : openPub(c.path));
            // Arrived from another screen by pressing, for the browser's Back.
            const arrive = async () => {
                await page.goto(app.url(`/index.php/${c.path}/en/dashboard/editorial?currentViewId=active`)); await idle(page);
                if (lib === 'sub') {
                    await page.getByRole('row').filter({hasText: `K1 ways ${t}`}).getByRole('button', {name: /^View/}).first().click(); await header().waitFor(); await idle(page); await sleep(600); await libButton().first().click(); const l = subList(); await l.expectLoaded(); await idle(page); return l;
                }
                const wf = page.locator('nav a[href*="management/settings/workflow"]').first(); await wf.evaluate((a) => a.click()); await page.waitForURL(/settings\/workflow/); await idle(page); const tb = pubTab(c.path); await tb.select(); await idle(page); return tb.list();
            };
            const boxOf = (w) => w.nameBox();
            const states = {
                untouched: async () => {},
                typedAndLeft: async (w) => { await type(boxOf(w), ' typed'); await page.keyboard.press('Tab'); },
                typedCaret: async (w) => { await type(boxOf(w), ' typed'); },
                descriptionCaret: async (w) => { await type(w.descriptionBox(), ' typed'); },
                typeChosen: async (w) => { await w.typeSelect().focus(); await w.chooseType('Other'); },
                fieldsRefused: async (w) => { if (win === 'add') await type(boxOf(w), ' typed'); else await boxOf(w).fill(''); await w.okButton().click(); await sleep(1200); },
            };
            if (win === 'add') Object.assign(states, {
                refused: async (w) => { await type(boxOf(w), 'typed'); await w.chooseType('Other'); await w.okRefused(); },
                refusedThenLeft: async (w) => { await states.refused(w); await type(boxOf(w), ' more'); await page.keyboard.press('Tab'); },
                refusedThenCaret: async (w) => { await states.refused(w); await type(boxOf(w), ' more'); },
                refusedThenType: async (w) => { await states.refused(w); await w.typeSelect().focus(); await w.chooseType('Marketing'); },
            });
            if (win === 'edit') states.blanksRefused = async (w) => { await boxOf(w).fill('   '); await w.okRefused(); };
            if (win === 'add' || lib === 'pub') states.fileOnly = async (w) => { await w.upload(pdf); };
            if (lib === 'pub') states.publicTicked = async (w) => { await w.publicAccessBox().check(); };
            const press = {
                close: (w) => w.closeButton().click({timeout: 8000}), escape: () => page.keyboard.press('Escape'), beside: () => page.mouse.click(30, 450), cancel: (w) => w.cancelLink().click({timeout: 8000}),
                leave: () => page.goto(app.url(`/index.php/${c.path}/en/user/profile`)), back: () => page.goBack({timeout: 15000}).catch((e) => flat(e.message, 80)),
            };
            for (const sk of Object.keys(states).filter((x) => !ONLY || ONLY.includes(x))) for (const way of Object.keys(press)) await step(`${lib} ${win} / ${sk} / ${way}`, async () => {
                const l = await (way === 'back' ? arrive() : open());
                const w = win === 'add' ? await l.openAdd() : await l.openEdit('Kept file');
                await states[sk](w); await sleep(400);
                const o = {}; const was = await boxOf(w).inputValue(); const url0 = page.url();
                const go = async (a) => { answer = a; seen.splice(0); await press[way](w); await sleep(1100); await idle(page); const open1 = await isOpen(w); const r = {asked: seen.splice(0), open: open1}; if (open1) r.kept = (await boxOf(w).inputValue()) === was; else r.windows = await windows(); return r; };
                if (way === 'leave' || way === 'back') { o.accept = await go('accept'); o.moved = page.url() !== url0; o.url = page.url().replace(/^.*\/index\.php\/[^/]+/, '').slice(0, 110); if (way === 'back' && !o.accept.asked.length && sk === 'typedAndLeft') await snap(`ways-${lib}-${win}-${sk}-back`); answer = 'accept'; return o; }
                o.dismiss = await go('dismiss');
                if (o.dismiss.open) o.accept = await go('accept'); else if (!o.dismiss.asked.length && sk !== 'untouched' && way !== 'cancel') await snap(`ways-${lib}-${win}-${sk}-${way}-unasked`);
                answer = 'accept';
                return o;
            });
            await step(`${lib} ${win} / the list at the end`, async () => { const l = await open(); const e = await l.openEdit('Kept file'); const boxes = (await readWin(e)).boxes; await e.cancel(); return {list: (await rows(l)).groups, boxes}; });
        }
    };

    try {
        await ({roles, ebm, add, change, forms, ways})[PART]();
        note(`k1.js PART=${PART} run ${process.env.PROBE_RUN || 's0'} done on ${app.name}`);
    } finally {
        save();
        await close();
    }
});
