// U38 "Submission activity log & notes" on stable-3_5_0, claim check chunk K3: "Notes" (Fields, Rule 10 with 10a–10d,
// Side effects; register A2, A3, A9, A10), the names a person acting through "Login As" leaves on "Notes" and "History"
// (Rule 4b; v4), a file's own window (v2's file half) and the cross-feature pointers.
// Spec: lines/stable-3_5_0/docs/specs/U38-submission-activity-log-and-notes.md.
//
// Run (the 3.5 fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U38-stable-3_5_0), each app twice,
// PROBE_RUN=s1 then s2; PART picks the parts (comma list, default all), each seeds its own scratch context (tag prefix
// u38k3), so any can run alone and side by side through bin/par.sh:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U38-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=notes \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U38-stable-3_5_0/K3/k3.js
// No assertions: the script records, the reader judges. <part>-facts-<run>-<app>.json holds one key per step (a step that
// stopped has FAILED) and names its snapshots, <part>-<n>-<label>-<run>-<app>.json/.png. Text is typed on the keyboard,
// never fill()ed: fill() raises the "change" event a typing person raises only by leaving the box. No other script is
// needed; the windows' page objects are the version's own (lines/stable-3_5_0/…/pages).
//
//   notes    Fields, 10, 10a, 10b, 10c, A2, Side effects: the box, a first note, empty and blank notes, line breaks, tags,
//            tall notes by length and window width, a very long one, "Delete" and its ways out, a note deleted twice, the
//            last note deleted, another writer; mail, Tasks and the Author's view afterwards
//   leave    10d, A3, A9, A10: text typed and not added, on a submission with no note and on one with a note: "History",
//            "Close", Escape, a click beside the window, reload, another address, Back, closing the tab, each with the
//            caret in the box and out of it, each question answered both ways, and what the next page change asks
//            ("another address", reload and Back are asked for by script here, so the box keeps the focus. A person who presses
//            the address bar or the toolbar's "Reload" takes the focus out of it first: browser-bar/run.js drives those on a bare
//            page with the same "change" listener, in a headed Chromium under Xvfb; how to run it is in its first lines)
//   file     v2 (file half), A2, A3, A9 on a file's "More Information" {OJS OMP}; OPS: a galley's menu
//   point    Side effects bullet 3 and the pointers: a discussion's email and file, the review's lines, "Download",
//            "View Email", the Author's "Notifications" list
//   loginas  4b, v4: the Site Administrator and a Journal Manager as the Section Editor, against the Section Editor signed in
//            as themselves; {OMP} publication formats; {OJS OMP} as a Reviewer
//   order    Rule 10 "oldest first", 10a "joins the bottom": 24 notes, two deleted, 8 more, read four times; then ten of twenty
//            deleted, the database cleaned (`vacuum notes`, which PostgreSQL runs by itself), six more
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql} = require('../../../probe');

const ALL = ['notes', 'leave', 'file', 'point', 'loginas', 'order'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const LINE = path.resolve(__dirname, '../../../../..');
const RUN = process.env.PROBE_RUN || 's0';
const T = 30000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const pages = (f) => require(`${LINE}/shared/playwright/pages/${f}.js`);
    const fx = (f) => path.join(LINE, 'apps', app.name, 'playwright/fixtures/files', f);
    const KEY = isOPS ? 'workflow_5' : 'workflow_1';
    const LABELS = isOPS ? {labels: {publicationGroup: 'Preprint'}} : {};
    const SEROLE = isOJS ? 'Section editor' : isOMP ? 'Series editor' : 'Moderator';
    const T0 = Date.now();

    // ---- bookkeeping ------------------------------------------------------------------------------------------------
    let part = 'x', n = 0;
    const browsers = [];
    const log = (...a) => console.log(`[k3 ${RUN} ${app.name} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
    const fact = (k, v) => { record(`${part}-facts`, {[k]: v}, {merge: true}); log(`[${part}.${k}]`, (typeof v === 'string' ? v : JSON.stringify(v)).slice(0, 700)); };
    async function snap(a, label) {
        const name = `${part}-${String(++n).padStart(3, '0')}-${label}`; let s;
        try { s = await screen(a.page); } catch (e) { s = {url: a.page.url(), screenError: flat(e.message, 200)}; }
        record(name, s); await shot(a.page, name).catch(() => {}); return {name, notices: s.notices, s};
    }
    async function sect(name, fn) {
        const o = {};
        try { await fn(o); } catch (e) { o.FAILED = flat(e.stack || e, 900); for (const b of browsers) if (!b.page.isClosed()) (o.failSnaps = o.failSnaps || []).push((await snap(b, `${name}-FAILED`)).name); }
        fact(name, o); return o;
    }
    async function run(name, fn) {
        if (!PARTS.includes(name)) return; part = name; n = 0; log(`== ${name}`);
        try { await fn(); } catch (e) { fact('PART-FAILED', flat(e.stack || e, 900)); }
        while (browsers.length) await browsers.pop().close().catch(() => {});
        note(`[${app.name}] ${RUN} K3 part ${name} done`);
    }
    /** One browser per person. `answer` replies to the page's own questions, `unload` to "Leave site?". */
    async function actor(username, ctx) {
        const b = await launch(app); b.page.setDefaultTimeout(T);
        const a = {...b, username, ctx, asked: [], bad: [], answer: 'dismiss', unload: 'accept'};
        b.page.on('dialog', async (d) => {
            const how = d.type() === 'beforeunload' ? a.unload : a.answer;
            a.asked.push({at: Date.now(), q: d.type() === 'beforeunload' ? 'Leave site?' : `${d.type()}: ${flat(d.message(), 200)}`, how});
            if (how === 'accept') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {});
        });
        b.page.on('response', (r) => { if (r.status() >= 400) a.bad.push({at: Date.now(), s: r.status(), u: r.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 200)}); });
        a.since = (t) => ({asked: a.asked.filter((x) => x.at >= t).map((x) => `${x.q} -> ${x.how}`), bad: a.bad.filter((x) => x.at >= t).map((x) => `${x.s} ${x.u}`)});
        browsers.push(a); await signIn(b.page, username, {contextPath: ctx}); await idle(b.page); return a;
    }

    // ---- seeds ------------------------------------------------------------------------------------------------------
    const PEOPLE = {
        mg: ['Mona', 'Manager', ['manager']], se: ['Sean', 'Section', ['sectionEditor']], s2: ['Sara', 'Second', ['sectionEditor']], au: ['Ava', 'Author', ['author']],
        ...(isOPS ? {} : {pe: ['Pat', 'Production', ['productionEditor']], rA: ['Rhea', 'Reviewer', ['externalReviewer']], rB: ['Rolf', 'Refuser', ['externalReviewer']], rC: ['Rita', 'Ready', ['externalReviewer']]}),
    };
    async function ctx(prefix) {
        const J = tag(`u38k3${prefix}`), u = {}, name = {};
        const users = Object.entries(PEOPLE).map(([k, [g, f, roles]]) => { u[k] = `${J}${k.toLowerCase()}`; name[k] = `${g} ${f}`; return {username: u[k], givenName: g, familyName: f, roles}; });
        const r = await app.api.createContext({tag: J, context: {name: `K3 ${prefix} ${J}`, contactName: 'Connie Contact', contactEmail: `${J}c@mail.test`}, users,
            ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]})});
        fact(`context-${prefix}`, {J, id: r.contextId}); return {J, id: r.contextId, u, name};
    }
    const ROLE = {se: 'sectionEditor', s2: 'sectionEditor', pe: 'productionEditor'};
    const P = (c, ...keys) => keys.map((k) => ({username: c.u[k], role: ROLE[k]}));
    const FILE = isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]};
    const SEND = isOMP ? ['skipInternalReview'] : ['sendExternalReview'];
    async function sub(c, key, spec = {}) {
        const r = await app.api.createSubmission({tag: `${c.J}${key}`, context: c.J, submitter: c.u.au, title: `Study ${key} ${c.J}`, participants: P(c, 'se'), ...spec});
        const s = {id: r.submissionId, rounds: r.reviewRounds || [], ctx: c.J, title: `Study ${key} ${c.J}`}; fact(`seed-${key}`, s); return s;
    }
    const roundKey = (s) => { const r = s.rounds[s.rounds.length - 1]; return `workflow_${r.stageId}_${r.id}`; };

    // ---- the workflow and the window --------------------------------------------------------------------------------
    // CSS, not role queries: an open window above puts this one out of reach of roles.
    const header = (a) => a.page.locator('[data-cy="sidemodal-header"]').first();
    const wfWin = (a) => a.page.locator('[role="dialog"]').filter({has: a.page.locator('[data-cy="sidemodal-header"]')}).first();
    const win = (a) => a.page.locator('[role="dialog"]').filter({has: a.page.locator('.pkp_controllers_informationCenter')}).last();
    const frame = (a, c) => new (pages('WorkflowPage').WorkflowPage)(a.page, c.J, LABELS);
    const people = (a, c) => new (pages('StageParticipantsPages').ParticipantsPanel)(a.page, c.J, LABELS);
    async function openWf(a, s, key = KEY, view = 'editorial') {
        await a.page.goto('about:blank').catch(() => {});
        await a.page.goto(`/index.php/${s.ctx}/en/dashboard/${view}?workflowSubmissionId=${s.id}${key ? `&workflowMenuKey=${key}` : ''}`);
        await header(a).waitFor({timeout: T}); await idle(a.page); await sleep(500); await idle(a.page);
    }
    const buttons = async (a) => (await header(a).getByRole('button').allInnerTexts()).map((x) => flat(x, 40)).filter(Boolean);
    const panel = (a) => win(a).locator('.ui-tabs-panel:visible').first();
    const tabLink = (a, name) => win(a).locator('.pkp_controllers_informationCenter > ul > li > a').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)}).first();
    async function arrived(a) { await panel(a).locator('tr.gridRow, .pkp_notes_list').first().waitFor({timeout: T}); await idle(a.page); await sleep(300); }
    async function goTab(a, name) { await tabLink(a, name).click(); await sleep(150); await idle(a.page); await arrived(a); }
    async function openWin(a, tabName = 'Notes') {
        await header(a).getByRole('button', {name: 'Activity Log', exact: true}).click(); await win(a).waitFor({timeout: T}); await arrived(a);
        if (tabName !== 'History') await goTab(a, tabName);
    }
    async function openNotes(a, s, key) { await openWf(a, s, key); await openWin(a); }
    const box = (a) => win(a).locator('textarea[name="newNote"]');
    const addBtn = (a) => panel(a).getByRole('button', {name: 'Add Note', exact: true});
    const closeBtn = (a) => win(a).getByRole('button', {name: 'Close', exact: true}).first();
    async function type(a, text) { await box(a).click(); await a.page.keyboard.type(text); }
    /** The notes as data, top to bottom, with the box. */
    const read = (a) => panel(a).evaluate((r) => {
        const c = (s) => (s || '').replace(/\s+/g, ' ').trim();
        const own = r.querySelector('#informationCenterNotes > .pkp_notes_list') || r.querySelector('.pkp_notes_list');
        const ta = r.querySelector('textarea[name="newNote"]');
        const y = (e) => (e ? Math.round(e.getBoundingClientRect().top) : null);
        return {
            notes: own ? [...own.querySelectorAll('.note')].map((x) => {
                const m = x.querySelector('.pkp_controllers_revealMore'), b = x.querySelector('.revealMoreButton');
                const k = m ? m.cloneNode(true) : null; if (k) k.querySelectorAll('.reveal_more_wrapper, script').forEach((e) => e.remove());
                return {user: c(x.querySelector('.user').innerText), date: c(x.querySelector('.date').innerText), text: k ? c(k.textContent).slice(0, 160) : null, length: k ? k.textContent.trim().length : null, html: k ? k.innerHTML.trim().slice(0, 200) : null,
                    height: m ? Math.round(m.getBoundingClientRect().height) : null, width: m ? Math.round(m.getBoundingClientRect().width) : null, more: !!(b && b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden'), del: !!x.querySelector('button[id^="deleteNote-"]')};
            }) : null,
            none: own && own.querySelector('.no_notes') ? c(own.querySelector('.no_notes').innerText) : null,
            box: ta ? {value: ta.value, maxlength: ta.getAttribute('maxlength'), required: ta.required || ta.className.includes('required')} : null,
            order: {list: y(own), box: y(ta), button: y([...r.querySelectorAll('button')].filter((b) => c(b.innerText) === 'Add Note').pop())},
            controls: [...r.querySelectorAll('button, a, input, select, textarea')].filter((e) => e.type !== 'hidden' && e.getClientRects().length).map((e) => c(e.innerText) || e.name || e.id),
            words: c(r.innerText).slice(-120),
        };
    });
    const brief = (r) => ({notes: r.notes.map((x) => `${x.user} | ${x.date} | ${x.text.slice(0, 60)}${x.more ? ' [Read More]' : ''}${x.del ? '' : ' (no Delete)'}`), none: r.none, box: r.box && r.box.value});
    /** Press "Add Note" with the box as it stands; `text` is typed first. */
    async function add(a, text) {
        if (text) await type(a, text); const t = Date.now();
        const w = a.page.waitForResponse((r) => /save-note/.test(r.url()), {timeout: 15000}).then((r) => r.status()).catch(() => 'no request');
        await addBtn(a).click(); const o = {answer: await w}; await sleep(700); await idle(a.page); Object.assign(o, a.since(t)); return o;
    }
    const readRows = (a) => win(a).locator('tr.gridRow').evaluateAll((trs) => trs.map((tr, i) => {
        const f = (td) => { if (!td) return ''; const c = td.cloneNode(true); c.querySelectorAll('script, a.show_extras, a.hide_extras').forEach((e) => e.remove()); return (c.textContent || '').replace(/\s+/g, ' ').trim(); };
        const td = [...tr.querySelectorAll(':scope > td')]; return {i, user: f(td[1]), event: f(td[2]), arrow: !!tr.querySelector('a.show_extras, a.hide_extras')};
    }));
    const line = (r) => `${r.user || '(empty)'} | ${r.event}`;
    const seen = {};
    /** The lines "History" gained since the last read of this submission, newest first. */
    async function adds(a, s, label, key) {
        await openWf(a, s, key); await openWin(a, 'History'); const rows = await readRows(a), left = [...(seen[s.id] || [])];
        const out = rows.map(line).filter((x) => { const at = left.indexOf(x); if (at < 0) return true; left.splice(at, 1); return false; });
        seen[s.id] = rows.map(line); return {adds: out, gone: left, total: rows.length, snap: (await snap(a, label)).name};
    }
    async function mails(c, keys, since, wait = 4000) {
        await sleep(wait); const o = {};
        for (const k of keys) o[k] = ((await app.mail._search({to: `${c.u[k]}@mail.test`, since})).messages || []).map((m) => m.Subject);
        return o;
    }
    const now = () => new Date(Date.now() - 1000);
    /** The Tasks panel's rows. */
    async function tasks(a, c, label) {
        await a.page.goto(`/index.php/${c.J}/en/user/profile`); await idle(a.page);
        const bell = a.page.getByRole('button', {name: /^Tasks/}).first(); await bell.waitFor({timeout: T}); const o = {bell: flat(await bell.innerText(), 60)}; await bell.click();
        const d = a.page.getByRole('dialog').filter({has: a.page.getByRole('heading', {name: 'Tasks', exact: true})}); await d.locator('table').first().waitFor({timeout: 45000}); await idle(a.page);
        o.rows = (await d.locator('table tbody tr').filter({visible: true}).allInnerTexts()).map((x) => flat(x, 200)); o.snap = (await snap(a, label)).name; return o;
    }
    const deleteAsk = (a) => a.page.locator('[role="dialog"]').filter({hasText: 'Are you sure you wish to delete this note?'}).last();
    const noteOf = (a, text) => panel(a).locator('.note').filter({hasText: text}).first();
    async function pressDelete(a, text) { await noteOf(a, text).getByRole('button', {name: 'Delete', exact: true}).click(); await deleteAsk(a).waitFor({timeout: 10000}); await sleep(300); }
    async function okDelete(a) {
        const t = Date.now(), w = a.page.waitForResponse((r) => /delete-note/.test(r.url()), {timeout: 15000}).then((r) => r.status()).catch(() => 'no request');
        await deleteAsk(a).getByRole('button', {name: 'OK', exact: true}).click(); const o = {answer: await w}; await sleep(800); await idle(a.page); await sleep(400); return {...o, ...a.since(t)};
    }

    // ---- acts of the workflow ---------------------------------------------------------------------------------------
    const step = (a) => a.page.locator('.pkpStep:not([hidden])').first();
    async function decide(a, s, button, label, key = KEY) {
        const o = {pages: []}; await openWf(a, s, key); await wfWin(a).getByRole('button', {name: button, exact: true}).first().click();
        await a.page.waitForFunction(() => /decision\/record/.test(location.href) || [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length).length > 1, null, {timeout: 20000}).catch(() => {});
        if (!/decision\/record/.test(a.page.url())) { await idle(a.page); const w = a.page.locator('[role="dialog"]:visible').last(); o.window = flat(await w.innerText(), 200); const r = w.locator('input[type=radio]'); if (await r.count()) await r.first().check({force: true}); await w.getByRole('button', {name: /^(Next|Yes, Continue)$/}).first().click(); }
        await a.page.waitForURL(/decision\/record/, {timeout: T}); const rec = a.page.getByRole('button', {name: 'Record Decision', exact: true}).first();
        for (let i = 1; i < 7; i++) {
            await a.page.locator('main h1').first().waitFor({timeout: T}); await idle(a.page);
            for (const m of await a.page.locator('.composer__loadingTemplateMask').all()) await m.waitFor({state: 'hidden', timeout: 20000}).catch(() => {});
            await idle(a.page); await sleep(600); o.pages.push(flat(await step(a).locator('h2').first().innerText({timeout: 3000}).catch(() => '(no heading)'), 80));
            if (await rec.isVisible().catch(() => false)) break; await a.page.getByRole('button', {name: 'Continue', exact: true}).first().click(); await sleep(500);
        }
        await rec.click(); const done = a.page.locator('[role="dialog"]:visible').filter({has: a.page.getByRole('link', {name: /View (Submission|All)/})}).last();
        o.recorded = await done.waitFor({timeout: 60000}).then(async () => flat(await done.innerText(), 200)).catch(() => null); o.snap = (await snap(a, `${label}-recorded`)).name; return o;
    }
    async function wizard(a, file) { // the older upload window, by its parts
        const w = a.page.getByRole('dialog').filter({has: a.page.locator('div[id^="fileUploadWizard"]')}).last(); await w.locator('.pkp_controller_fileUpload').first().waitFor({state: 'attached', timeout: T}); await idle(a.page);
        const g = w.locator('select[id^="genreId"]'); if (await g.count() && await g.isEnabled()) { const v = await g.locator('option').evaluateAll((o) => o.map((x) => x.value).filter(Boolean)); await g.selectOption(v[0]); }
        await w.locator('input[type="file"]').first().setInputFiles(file); const next = w.locator('#continueButton').first();
        await a.page.waitForFunction(() => { const b = [...document.querySelectorAll('#continueButton')].pop(); return b && !b.disabled && !b.classList.contains('ui-state-disabled'); }, null, {timeout: T});
        for (const i of [2, 3]) { await sleep(500); await next.click(); await w.locator('[role="tab"][aria-selected="true"]').filter({hasText: new RegExp(`^\\s*${i}\\.`)}).waitFor({timeout: T}); await idle(a.page); await sleep(700); }
        await next.click(); await w.waitFor({state: 'hidden', timeout: T}).catch(() => {}); await idle(a.page); await sleep(900);
    }
    async function upload(a, c, s) {
        if (!isOPS) { await openWf(a, s); await wfWin(a).getByRole('button', {name: 'Upload', exact: true}).first().click(); return wizard(a, fx('not-an-image.txt')); }
        await openWf(a, s); await frame(a, c).selectPage('Galleys'); const g = new (pages('GalleysPages').GalleyManager)(a.page, frame(a, c)); await g.row('PDF').waitFor({timeout: T}); await g.choose('PDF', 'Change File'); return wizard(a, fx('replacement.pdf'));
    }
    async function fileWindow(a, c, s) {
        const F = pages('SubmissionFilesPages'), l = new F.FileList(a.page, frame(a, c), 'Submission Files'); await openWf(a, s);
        await l.choose(l.row('article.pdf'), 'More Information'); await win(a).waitFor({timeout: T}); await arrived(a);
    }

    // =================================================================================================================
    await run('notes', async () => {
        const c = await ctx('n'), s = await sub(c, 'main', FILE), m = await actor(c.u.mg, c.J), e = await actor(c.u.se, c.J), au = await actor(c.u.au, c.J), t0 = now();
        await sect('tasks-before', async (o) => { o.manager = await tasks(m, c, 'tasks-mg-before'); o.section = await tasks(e, c, 'tasks-se-before'); o.author = await tasks(au, c, 'tasks-au-before'); });
        await sect('fresh', async (o) => {
            await adds(m, s, 'history-before'); await openNotes(m, s); Object.assign(o, await read(m)); o.snap = (await snap(m, 'fresh')).name;
            await loc(m.page, '"Notes": the box, by its label', panel(m).getByRole('textbox', {name: 'Add Note'})); await loc(m.page, '"Notes": the "Add Note" button', addBtn(m));
        });
        await sect('first', async (o) => {
            o.act = await add(m, 'First remark.'); const x = await snap(m, 'first'); o.notices = x.notices; o.after = await read(m);
            await goTab(m, 'History'); o.top = (await readRows(m)).slice(0, 2).map(line); o.history = (await snap(m, 'first-history')).name;
            await openNotes(m, s); o.reloaded = brief(await read(m));
        });
        await sect('empty', async (o) => {
            o.act = await add(m, ''); const x = await snap(m, 'empty'); o.notices = x.notices; o.after = (await read(m)).notes.slice(-1); o.blanks = await add(m, '   '); o.afterBlanks = (await read(m)).notes.slice(-1);
            Object.assign(o, await adds(m, s, 'empty-history')); await openNotes(m, s); o.reloaded = brief(await read(m)); o.snap = (await snap(m, 'empty-reloaded')).name;
        });
        await sect('texts', async (o) => {
            await openNotes(m, s); const long30 = Array.from({length: 30}, (_, i) => `Line ${i + 1}`).join('\n');
            for (const x of ['First line\nSecond line', '<b>bold</b>', '<i>italic</i> and <u>under</u>', '<a href="https://example.org/">a link</a>', 'p<0.05 and n>3', 'Ask <name> about the figures', 'Tom & Jerry "quoted" \'single\'', 'Žluťoučký kůň 漢字', long30]) await add(m, x);
            o.after = (await read(m)).notes.slice(-9); o.snap = (await snap(m, 'texts')).name; await openNotes(m, s); o.same = JSON.stringify((await read(m)).notes.slice(-9).map((x) => x.html)) === JSON.stringify(o.after.map((x) => x.html));
            o.bold = await noteOf(m, 'bold').locator('b').evaluate((x) => getComputedStyle(x).fontWeight).catch(() => null); o.link = await panel(m).locator('.note a[href*="example.org"]').count();
        });
        await sect('tall', async (o) => {
            const t = await sub(c, 'tall'); await openNotes(m, t); const words = 'The reviewer remarks on the figures and the tables of this manuscript. '.repeat(40);
            for (const len of [700, 900, 1000, 1100, 1200, 1300, 1400, 1500, 1800, 4000]) { await box(m).fill(`${len}: ${words.repeat(2)}`.slice(0, len - 1).trimEnd().padEnd(len, '.')); await add(m); }
            const shape = async () => (await read(m)).notes.map((x) => `${x.length} chars: ${x.height}px high, ${x.width}px wide${x.more ? ', Read More' : ''}`);
            o.asPosted = await shape(); await openNotes(m, t); o.reloaded = await shape(); o.snap = (await snap(m, 'tall')).name;
            const b = noteOf(m, '1800:').getByRole('button', {name: 'Read More', exact: true}); await loc(m.page, 'a tall note\'s "Read More"', b); await b.click(); await sleep(500); o.afterPress = await shape(); o.pressed = (await snap(m, 'tall-pressed')).name;
            await goTab(m, 'History'); await goTab(m, 'Notes'); o.afterTabSwitch = await shape();
            for (const w of [1920, 800]) { await m.page.setViewportSize({width: w, height: 900}); await openNotes(m, t); o[`viewport ${w}`] = await shape(); } await m.page.setViewportSize({width: 1280, height: 900});
        });
        await sect('very-long', async (o) => { const t = await sub(c, 'long'); await openNotes(m, t); const x = 'A very long remark. '.repeat(3500); await box(m).fill(x); o.typed = x.trim().length; o.act = await add(m); await openNotes(m, t); o.kept = (await read(m)).notes.map((y) => y.length); o.snap = (await snap(m, 'very-long')).name; });
        await sect('other-writer', async (o) => {
            await openNotes(e, s); o.act = await add(e, 'Remark of the section editor.'); o.sees = brief(await read(e)); o.snap = (await snap(e, 'other-writer')).name; await openNotes(m, s); o.managerSees = brief(await read(m)).notes.slice(-1); Object.assign(o, await adds(m, s, 'other-writer-history'));
        });
        await sect('delete', async (o) => {
            await adds(m, s, 'delete-history-before'); await openNotes(m, s); await pressDelete(m, 'First remark.');
            o.asks = {text: flat(await deleteAsk(m).innerText(), 200), title: flat(await deleteAsk(m).locator('h1, h2').first().innerText().catch(() => null)), buttons: (await deleteAsk(m).getByRole('button').allInnerTexts()).map((x) => flat(x, 30))}; o.snap = (await snap(m, 'delete-asks')).name;
            await loc(m.page, 'a note\'s "Delete": its "Confirm" dialog', deleteAsk(m));
            await deleteAsk(m).getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(900); o.cancel = {asks: await deleteAsk(m).isVisible().catch(() => false), kept: await noteOf(m, 'First remark.').count(), window: await win(m).isVisible()};
            await pressDelete(m, 'First remark.'); await m.page.keyboard.press('Escape'); await sleep(900); o.escape = {asks: await deleteAsk(m).isVisible().catch(() => false), kept: await noteOf(m, 'First remark.').count().catch(() => null), window: await win(m).isVisible()}; o.escapeSnap = (await snap(m, 'delete-escape')).name;
            if (!o.escape.window) await openNotes(m, s); else if (o.escape.asks) { await deleteAsk(m).getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(900); }
            await pressDelete(m, 'First remark.'); o.ok = await okDelete(m); const x = await snap(m, 'deleted'); o.notices = x.notices; o.left = await noteOf(m, 'First remark.').count();
            Object.assign(o, await adds(m, s, 'delete-history')); await openNotes(m, s); o.reloaded = brief(await read(m)).notes.filter((y) => /First remark/.test(y));
        });
        await sect('delete-with-a-draft', async (o) => {
            await openNotes(m, s); await type(m, 'Draft remark'); const t = Date.now(); await pressDelete(m, 'italic'); o.askedOnPress = m.since(t).asked; o.ok = await okDelete(m); o.box = (await read(m)).box; o.snap = (await snap(m, 'delete-with-a-draft')).name;
            const t2 = Date.now(); await closeBtn(m).click(); await sleep(1200); o.close = {...m.since(t2), window: await win(m).isVisible().catch(() => false)}; if (o.close.window) { m.answer = 'accept'; await closeBtn(m).click(); await sleep(1000); m.answer = 'dismiss'; }
            m.unload = 'dismiss'; const t3 = Date.now(); await m.page.evaluate(() => { setTimeout(() => location.reload(), 30); }); await sleep(2500); o.reloadAfterwards = m.since(t3).asked; m.unload = 'accept';
        });
        await sect('add-with-another-draft', async (o) => { // text typed, the note added, and the way out at once
            await openNotes(m, s); await add(m, 'Added just now.'); const t = Date.now(); await closeBtn(m).click(); await sleep(1200); o.close = {...m.since(t), window: await win(m).isVisible().catch(() => false)};
            m.unload = 'dismiss'; const t2 = Date.now(); await m.page.evaluate(() => { setTimeout(() => location.reload(), 30); }); await sleep(2500); o.reload = m.since(t2).asked; m.unload = 'accept';
        });
        await sect('deleted-twice', async (o) => {
            await openNotes(m, s); await add(m, 'Deleted by two.'); await openNotes(e, s); await pressDelete(m, 'Deleted by two.'); await pressDelete(e, 'Deleted by two.'); o.first = await okDelete(e); o.second = await okDelete(m); const x = await snap(m, 'deleted-twice'); o.notices = x.notices;
            o.windows = (await m.page.locator('[role="dialog"]:visible').allInnerTexts()).map((y) => flat(y, 160)); o.stillListed = await noteOf(m, 'Deleted by two.').count().catch(() => null); await openNotes(m, s); o.reloaded = await noteOf(m, 'Deleted by two.').count();
        });
        await sect('last-deleted', async (o) => {
            const t = await sub(c, 'last'); await openNotes(m, t); await add(m, 'The only note.'); await pressDelete(m, 'The only note.'); await okDelete(m); o.after = brief(await read(m)); o.snap = (await snap(m, 'last-deleted')).name;
            await type(m, 'Draft remark'); const x = Date.now(); await closeBtn(m).click(); await sleep(1200); o.closeWithDraft = {...m.since(x), window: await win(m).isVisible().catch(() => false)};
        });
        await sect('side-effects', async (o) => {
            o.mails = await mails(c, ['mg', 'se', 'au'], t0); o.manager = await tasks(m, c, 'tasks-mg-after'); o.section = await tasks(e, c, 'tasks-se-after'); o.author = await tasks(au, c, 'tasks-au-after');
            await openWf(au, s, null, 'mySubmissions'); o.authorHeader = await buttons(au); const x = await snap(au, 'author-view'); o.authorReadsANote = /remark|bold|First line/.test(x.s.text.dialog || '');
            const f = now(), p = people(m, c); await p.goto(s.id, {menuKey: KEY}); const w = await p.openNotify(c.name.au); const x2 = (await w.templateOptions()).map((y) => String(y).trim()).filter(Boolean); await w.chooseTemplate(x2[0]); await w.typeMessage('The control.'); await w.send(); o.controlMails = await mails(c, ['au'], f);
        });
    });

    // =================================================================================================================
    await run('leave', async () => {
        const c = await ctx('l'), m = await actor(c.u.mg, c.J), subs = {none: await sub(c, 'none'), one: await sub(c, 'one')};
        await openNotes(m, subs.one); await add(m, 'A note already there.');
        const state = async () => { const open = await win(m).isVisible().catch(() => false); return {window: open, workflow: await header(m).isVisible().catch(() => false), tab: open ? flat(await win(m).locator('li[role="tab"][aria-selected="true"]').innerText().catch(() => null)) : null, box: open && (await box(m).count()) ? await box(m).inputValue() : null}; };
        const act = async (label, fn, {answer = 'dismiss', unload = 'dismiss', wait = 1300} = {}) => {
            const t = Date.now(); m.answer = answer; m.unload = unload; await fn(); await sleep(wait); await idle(m.page).catch(() => {}); m.answer = 'dismiss'; m.unload = 'accept'; const x = await snap(m, label); return {asked: m.since(t).asked, ...(await state()), notices: x.notices, snap: x.name};
        };
        const js = (code) => () => m.page.evaluate((k) => { setTimeout(() => { if (k === 'reload') location.reload(); else if (k === 'back') history.back(); else location.href = k; }, 30); }, code);
        const title = () => win(m).locator('h1, h2').first();
        const home = `/index.php/${c.J}/en/user/profile`;
        for (const [k, s] of Object.entries(subs)) {
            const fresh = async (draft = 'Draft remark') => { m.unload = 'accept'; await openNotes(m, s); if (draft) await type(m, draft); };
            const L = (x) => `${k}-${x}`;
            await sect(L('history'), async (o) => { // the switch, answered both ways; "Close" pressed on "History" (A10); the page left
                await fresh(); o.cancel = await act(L('history-cancel'), () => tabLink(m, 'History').click()); o.ok = await act(L('history-ok'), () => tabLink(m, 'History').click(), {answer: 'accept'});
                o.closeCancel = await act(L('history-close-cancel'), () => closeBtn(m).click()); if (o.closeCancel.window) o.closeOk = await act(L('history-close-ok'), () => closeBtn(m).click(), {answer: 'accept'});
                o.reload = await act(L('history-close-reload'), js('reload'), {wait: 3000});
            });
            await sect(L('history-escape'), async (o) => { await fresh(); o.ok = await act(L('history2-ok'), () => tabLink(m, 'History').click(), {answer: 'accept'}); o.escape = await act(L('history2-escape'), () => m.page.keyboard.press('Escape'));
                if (o.escape.window) { await title().click(); o.escapeFromTitle = await act(L('history2-escape-title'), () => m.page.keyboard.press('Escape')); if (o.escapeFromTitle.window) o.beside = await act(L('history2-beside'), () => m.page.mouse.click(90, 600)); } });
            await sect(L('history-reload'), async (o) => { await fresh(); o.ok = await act(L('history3-ok'), () => tabLink(m, 'History').click(), {answer: 'accept'}); o.reload = await act(L('history3-reload'), js('reload'), {wait: 3000}); });
            await sect(L('history-notes'), async (o) => { await fresh(); o.ok = await act(L('history4-ok'), () => tabLink(m, 'History').click(), {answer: 'accept'}); await goTab(m, 'Notes'); o.back = await state(); o.close = await act(L('history4-close'), () => closeBtn(m).click()); o.reload = await act(L('history4-reload'), js('reload'), {wait: 3000}); });
            await sect(L('close'), async (o) => {
                await fresh(); o.cancel = await act(L('close-cancel'), () => closeBtn(m).click()); if (o.cancel.window) o.ok = await act(L('close-ok'), () => closeBtn(m).click(), {answer: 'accept'});
                o.reloadStay = await act(L('close-reload-stay'), js('reload'), {wait: 3000}); o.reloadStayAgain = await act(L('close-reload-stay-again'), js('reload'), {wait: 3000}); o.leave = await act(L('close-leave'), js(home), {unload: 'accept', wait: 4000}); o.url = m.page.url().replace(/^.*index\.php/, '');
                await openNotes(m, s); o.reopened = brief(await read(m));
            });
            await sect(L('close-then-notes'), async (o) => { // after the close, the window opened again: does the stray question last?
                await fresh(); await act(L('close2'), () => closeBtn(m).click(), {answer: 'accept'}); await openWin(m); o.box = (await state()).box; o.close = await act(L('close2-again'), () => closeBtn(m).click()); o.reload = await act(L('close2-reload'), js('reload'), {wait: 3000});
            });
            await sect(L('escape'), async (o) => {
                await fresh(); o.inBox = await act(L('escape-in-box'), () => m.page.keyboard.press('Escape')); await title().click(); o.outOfBox = await act(L('escape-out'), () => m.page.keyboard.press('Escape')); if (o.outOfBox.window) o.outOfBoxOk = await act(L('escape-out-ok'), () => m.page.keyboard.press('Escape'), {answer: 'accept'});
                o.reload = await act(L('escape-reload'), js('reload'), {wait: 3000});
            });
            await sect(L('beside'), async (o) => { await fresh(); const b = await win(m).boundingBox(); o.windowBox = b; o.at = [Math.max(4, Math.round(b.x / 2)), 600]; o.click = await act(L('beside-click'), () => m.page.mouse.click(...o.at)); o.reload = await act(L('beside-reload'), js('reload'), {wait: 3000}); await openNotes(m, s); o.reopened = brief(await read(m)); });
            await sect(L('beside-caret-out'), async (o) => { await fresh(); await title().click(); o.click = await act(L('beside-out-click'), () => m.page.mouse.click(90, 600)); if (o.click.window) o.clickOk = await act(L('beside-out-ok'), () => m.page.mouse.click(90, 600), {answer: 'accept'}); o.reload = await act(L('beside-out-reload'), js('reload'), {wait: 3000}); });
            await sect(L('close-nothing-typed'), async (o) => { await fresh(null); o.close = await act(L('close-nothing'), () => closeBtn(m).click()); o.reload = await act(L('close-nothing-reload'), js('reload'), {wait: 3000}); });
            await sect(L('typed-and-erased'), async (o) => { await fresh('Dr'); for (const _ of 'Dr') await m.page.keyboard.press('Backspace'); await title().click(); o.box = (await state()).box; o.history = await act(L('erased-history'), () => tabLink(m, 'History').click()); });
            for (const caret of ['in', 'out']) {
                const start = async () => { m.unload = 'accept'; await m.page.goto(home); await idle(m.page); await fresh(); if (caret === 'out') await title().click(); };
                await sect(L(`page-caret-${caret}`), async (o) => {
                    await start(); o.reload = await act(L(`${caret}-reload-stay`), js('reload'), {wait: 3500}); if (o.reload.window) o.reloadLeave = await act(L(`${caret}-reload-leave`), js('reload'), {unload: 'accept', wait: 5000});
                    await start(); o.address = await act(L(`${caret}-address-stay`), js(home), {wait: 3500}); o.urlAfter = m.page.url().replace(/^.*index\.php/, '').slice(0, 80);
                    await start(); o.back = await act(L(`${caret}-back-stay`), js('back'), {wait: 3500}); o.urlAfterBack = m.page.url().replace(/^.*index\.php/, '').slice(0, 80);
                    await openNotes(m, s); o.reopened = brief(await read(m));
                });
            }
        }
        await sect('tab-closed', async (o) => {
            for (const caret of ['in', 'out']) { const b = await actor(c.u.mg, c.J); await openNotes(b, subs.none); await type(b, 'Draft remark'); if (caret === 'out') await win(b).locator('h1, h2').first().click(); b.unload = 'dismiss'; const t = Date.now(); await b.page.close({runBeforeUnload: true}).catch(() => {}); await sleep(2500); o[caret] = {asked: b.since(t).asked, closed: b.page.isClosed()}; }
        });
        await sect('escape-by-focus', async (o) => { // nothing typed: from which places does Escape close the window?
            const s = subs.one, focus = () => m.page.evaluate(() => { const e = document.activeElement; return `${e.tagName.toLowerCase()}${e.className ? '.' + String(e.className).split(' ').slice(0, 2).join('.') : ''} "${(e.innerText || '').trim().slice(0, 20)}"`; });
            const at = async (k, tabName, fn) => { await openWf(m, s); await openWin(m, tabName); await fn(); const f = await focus(); o[k] = {focus: f, closed: !(await act(`focus-${k}`, () => m.page.keyboard.press('Escape'))).window}; };
            await at('just opened', 'History', async () => {}); await at('"History" pressed', 'Notes', async () => { await goTab(m, 'History'); }); await at('"Notes" pressed', 'Notes', async () => {}); await at('a line of "History" pressed', 'History', async () => { await win(m).locator('tr.gridRow td').nth(2).click(); });
            await at('beside the notes', 'Notes', async () => { const b = await panel(m).boundingBox(); await m.page.mouse.click(b.x + b.width - 10, b.y + b.height - 5); }); await at('"Add Note" pressed', 'Notes', async () => { await add(m, 'Another note.'); }); await at('title pressed', 'Notes', async () => { await title().click(); });
        });
        await sect('second-note', async (o) => { // the first note of the submission added in this same window, then a draft and "Close" (A3's axis)
            const s = await sub(c, 'grow'); await openNotes(m, s); await add(m, 'The first note.'); await type(m, 'Draft remark'); o.close = await act('grow-close', () => closeBtn(m).click()); o.reload = await act('grow-reload', js('reload'), {wait: 3000});
        });
    });

    // =================================================================================================================
    await run('file', async () => {
        const c = await ctx('f'), s = await sub(c, 'file', FILE), m = await actor(c.u.mg, c.J), au = await actor(c.u.au, c.J);
        if (isOPS) return void await sect('galley-menu', async (o) => {
            await openWf(m, s); await frame(m, c).selectPage('Galleys'); const g = new (pages('GalleysPages').GalleyManager)(m.page, frame(m, c)); await g.row('PDF').waitFor({timeout: T}); await g.row('PDF').locator('button').last().click(); await m.page.getByRole('menuitem').first().waitFor({timeout: 10000}); o.menu = (await m.page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 40)); o.snap = (await snap(m, 'galley-menu')).name;
        });
        const reload = async () => { m.unload = 'dismiss'; const t = Date.now(); await m.page.evaluate(() => { setTimeout(() => location.reload(), 30); }); await sleep(3000); m.unload = 'accept'; return m.since(t).asked; };
        await sect('window', async (o) => {
            await fileWindow(m, c, s); o.title = flat(await win(m).locator('h1').first().innerText(), 100); o.tabs = (await win(m).locator('li[role="tab"]').allInnerTexts()).map((x) => flat(x, 30)); o.lines = (await readRows(m)).map(line); o.controls = (await panel(m).locator('a:visible, button:visible').allInnerTexts()).map((x) => flat(x, 40)); o.snap = (await snap(m, 'window')).name;
            await panel(m).locator('a:visible, button:visible').filter({hasText: /^\s*Search\s*$/}).first().click(); await sleep(700); o.search = flat(await panel(m).innerText(), 200); o.searchSnap = (await snap(m, 'window-search')).name;
            await goTab(m, 'Notes'); Object.assign(o, {notes: await read(m)}); o.notesSnap = (await snap(m, 'window-notes')).name;
        });
        await sect('close-no-note', async (o) => { await fileWindow(m, c, s); await goTab(m, 'Notes'); await type(m, 'Draft remark'); const t = Date.now(); await closeBtn(m).click(); await sleep(1200); o.close = {...m.since(t), window: await win(m).isVisible().catch(() => false)}; o.reload = await reload(); });
        await sect('empty', async (o) => { await fileWindow(m, c, s); await goTab(m, 'Notes'); o.act = await add(m, ''); const x = await snap(m, 'empty'); o.notices = x.notices; o.notes = brief(await read(m)); await goTab(m, 'History'); o.top = (await readRows(m)).slice(0, 2).map(line); });
        await sect('note', async (o) => {
            await fileWindow(m, c, s); await goTab(m, 'Notes'); o.act = await add(m, 'Remark on the file.'); o.notes = brief(await read(m)); await goTab(m, 'History'); o.fileLines = (await readRows(m)).map(line); o.snap = (await snap(m, 'note-file-history')).name;
            Object.assign(o, await adds(m, s, 'note-own-history')); o.ownLines = seen[s.id]; await openNotes(m, s); o.own = brief(await read(m)); o.ownSnap = (await snap(m, 'note-own-notes')).name; await add(m, 'Remark on the submission.'); await fileWindow(m, c, s); await goTab(m, 'Notes'); o.fileNotesAfter = brief(await read(m));
        });
        await sect('draft-with-note', async (o) => {
            await fileWindow(m, c, s); await goTab(m, 'Notes'); await type(m, 'Draft remark'); const t = Date.now(); await tabLink(m, 'History').click(); await sleep(1000); o.tab = m.since(t).asked; const t2 = Date.now(); await closeBtn(m).click(); await sleep(1200); o.close = {...m.since(t2), window: await win(m).isVisible().catch(() => false)}; o.reload = await reload();
            await fileWindow(m, c, s); await goTab(m, 'Notes'); await type(m, 'Draft remark'); await win(m).locator('h1').first().click(); const t3 = Date.now(); await m.page.keyboard.press('Escape'); await sleep(1200); o.escape = {...m.since(t3), window: await win(m).isVisible().catch(() => false)};
        });
        await sect('author', async (o) => {
            const l = new (pages('SubmissionFilesPages').FileList)(au.page, frame(au, c), 'Submission Files'); await openWf(au, s, KEY, 'mySubmissions'); o.header = await buttons(au); o.snap = (await snap(au, 'author')).name; o.menuButtons = await wfWin(au).getByRole('button', {name: /More Actions/}).count();
            if (o.menuButtons) o.menu = await l.menuEntries(l.row('article.pdf')).catch((x) => flat(x.message, 160));
        });
    });

    // =================================================================================================================
    await run('point', async () => {
        const c = await ctx('p'), m = await actor(c.u.mg, c.J), au = await actor(c.u.au, c.J), s = await sub(c, 'disc', FILE), t0 = now();
        const list = new (pages('TasksDiscussionsPages').DiscussionList)(m.page, c.J, {heading: isOPS ? 'Discussions' : 'Pre-Review Discussions'});
        await sect('quiet', async (o) => { // opening, "Download", "View Email"
            await adds(m, s, 'quiet-before'); await openWf(m, s); await openWin(m, 'History'); await goTab(m, 'Notes'); await closeBtn(m).click(); await sleep(800); o.opened = (await adds(m, s, 'quiet-opened')).adds;
            const strip = async (re) => { const r = (await readRows(m)).find((x) => x.arrow && re.test(x.event)); const tr = win(m).locator('tr.gridRow').nth(r.i); await tr.locator('a.show_extras').first().click(); await sleep(350); return tr.locator('xpath=following-sibling::tr[1]'); };
            const d = await strip(/was uploaded/), w = m.page.waitForEvent('download', {timeout: 20000}); await d.getByText('Download').first().click(); o.download = (await w).suggestedFilename(); await sleep(2500); o.downloaded = (await adds(m, s, 'quiet-downloaded')).adds;
            await (await strip(/^An email/)).getByText('View Email').first().click(); await m.page.getByRole('dialog', {name: 'View Email', exact: true}).last().getByText('Subject:').first().waitFor({timeout: T}); o.view = (await snap(m, 'quiet-view')).name; o.viewed = (await adds(m, s, 'quiet-viewed')).adds; o.mails = await mails(c, ['mg', 'se', 'au'], t0);
        });
        await sect('discussion', async (o) => {
            await list.gotoEditorial(s.id, KEY); const f = await list.openAdd(); await f.subject().fill('About the figures'); await f.message.type('Please send larger figures.'); await f.tick(c.name.au); await f.files.upload({name: 'figures.txt', mimeType: 'text/plain', buffer: Buffer.from('Figures.')}, 'figures.txt'); await f.okExpectSaved();
            Object.assign(o, await adds(m, s, 'discussion-history')); await openNotes(m, s); o.notes = brief(await read(m)); o.notesSnap = (await snap(m, 'discussion-own-notes')).name; o.mails = await mails(c, ['au'], t0);
        });
        const r = isOPS ? s : await sub(c, 'rev', {decisions: SEND, reviewRounds: [{files: [{file: 'article.pdf'}], reviewers: [{username: c.u.rA, status: 'completed'}, {username: c.u.rB, status: 'declined'}]}]}), key = isOPS ? KEY : roundKey(r);
        if (!isOPS) await sect('review-lines', async (o) => { Object.assign(o, await adds(m, r, 'review-history', key)); });
        await sect('author-letters', async (o) => {
            const view = async (label) => { await openWf(au, r, isOPS ? null : key, 'mySubmissions'); const x = await snap(au, label), t = x.s.text.dialog || ''; return {snap: x.name, notifications: /notifications/i.test(t) ? flat(t.split(/notifications/i).slice(1).join(' '), 200) : null, namesTheLetter: /Your submission has been/.test(t)}; };
            await adds(m, r, 'letters-before', key); o.before = await view('author-before'); o.act = await decide(m, r, isOPS ? 'Decline Submission' : 'Request Revisions', 'letter', key); Object.assign(o, await adds(m, r, 'letters-history', key)); o.after = await view('author-after');
        });
    });

    // =================================================================================================================
    await run('loginas', async () => {
        const c = await ctx('i'), N = c.name, m = await actor(c.u.mg, c.J);
        const as = async (a, s, name, o, key = KEY) => { // the Participants row's "Login As"
            const p = people(a, c); await p.goto(s.id, {menuKey: key}); await p.openMenu(name); o.menu = await p.menuLabels(); await p.menuItem('Login As').click(); const d = a.page.getByRole('dialog').filter({hasText: 'Log in as this user?'}).last(); o.asks = flat(await d.innerText(), 200);
            await d.getByRole('button', {name: 'OK', exact: true}).click(); await a.page.waitForLoadState('load'); await sleep(2500); await idle(a.page); o.landed = a.page.url().replace(/^.*index\.php/, '').slice(0, 140); const x = await snap(a, 'signed-in-as'); o.snap = x.name; o.header = flat(x.s.text.header, 200);
        };
        const acts = async (a, s, k) => {
            const step1 = async (name, fn) => sect(`${k}-${name}`, async (o) => { await fn(o); Object.assign(o, await adds(m, s, `${k}-${name}-history`)); });
            await adds(m, s, `${k}-before`);
            await step1('note', async (o) => { await openNotes(a, s); o.act = await add(a, `Note of ${k}.`); o.notes = brief(await read(a)); o.actorTop = await (async () => { await goTab(a, 'History'); return (await readRows(a)).slice(0, 1).map(line); })(); });
            await step1('upload', async () => { await upload(a, c, s); });
            if (!isOPS) await step1('file-details', async (o) => {
                const F = pages('SubmissionFilesPages'), l = new F.FileList(a.page, frame(a, c), 'Submission Files'); await openWf(a, s); await l.choose(l.row('article.pdf'), 'Edit'); const w = new F.EditFileWindow(a.page); await w.expectOpen(); await idle(a.page); await w.nameBox().fill('Renamed.pdf'); o.filled = (await snap(a, `${k}-file-details`)).name; await w.save();
            });
            if (!isOPS) await step1('file-deleted', async () => { const F = pages('SubmissionFilesPages'), l = new F.FileList(a.page, frame(a, c), 'Submission Files'); await openWf(a, s); await l.choose(l.row('Renamed.pdf'), 'Delete'); await new F.DeleteFileDialog(a.page).confirm(); });
            await step1('title', async () => { const w = frame(a, c); await openWf(a, s); await w.selectPage('Title & Abstract'); await w.saveTitle(`Second title ${k}`); });
            await step1('notify', async () => { const p = people(a, c); await p.goto(s.id, {menuKey: KEY}); const w = await p.openNotify(N.au); const x = (await w.templateOptions()).map((y) => String(y).trim()).filter(Boolean); await w.chooseTemplate(x[0]); await w.typeMessage('A message.'); await w.send(); });
            await step1('assign', async () => { const p = people(a, c); await p.goto(s.id, {menuKey: KEY}); const w = await p.openAssign(); await w.chooseRole(SEROLE); await w.search('Sara'); await w.choosePerson(N.s2); await w.ok(); });
            if (isOMP) await formats(a, s, k);
            await step1('decision', async (o) => { o.act = await decide(a, s, 'Decline Submission', `${k}-decision`); });
            await sect(`${k}-whole`, async (o) => { await openWf(m, s); await openWin(m, 'History'); const t = await panel(m).innerText(); o.rows = (await readRows(m)).map(line); o.saysActingAs = /acting as|logged in as|on behalf/i.test(t); await goTab(m, 'Notes'); o.notes = brief(await read(m)); o.notesSayActingAs = /acting as|logged in as|on behalf/i.test(await panel(m).innerText()); o.snap = (await snap(m, `${k}-whole-notes`)).name; });
        };
        const formats = async (a, s, k, key = KEY) => sect(`${k}-formats`, async (o) => {
            const X = require(`${LINE}/apps/omp/playwright/pages/PublicationFormatPages.js`), f = new X.PublicationFormatsPage(a.page, c.J); await openWf(a, s, key); await f.frame.selectPage('Publication Formats'); await sleep(1500); await idle(a.page); o.offered = await f.addLink().count(); o.snap = (await snap(a, `${k}-formats`)).name; if (!o.offered) return;
            const each = async (name, fn) => { try { await fn(); } catch (x) { o[`${name} FAILED`] = flat(x.message, 300); await snap(a, `${k}-formats-${name}-FAILED`); await openWf(a, s, key); await f.frame.selectPage('Publication Formats'); await sleep(1500); await idle(a.page); } o[name] = (await adds(m, s, `${k}-format-${name}`, key)).adds; };
            await each('created', async () => { const w = await f.openAdd(); await w.typeName('Paperback'); await w.ok(); });
            for (const [name, link] of [['approved', 'Awaiting Approval'], ['available', 'Not Available'], ['unavailable', 'Available'], ['unapproved', 'Approved']]) await each(name, async () => { const r = f.formatRow('Paperback'); await r.locator('a').filter({hasText: new RegExp(`^\\s*${link}\\s*$`)}).first().click(); const d = a.page.locator('[role="dialog"]:visible').last(); await d.getByRole('button', {name: 'OK', exact: true}).waitFor({timeout: T}); await idle(a.page); o[`${name} asks`] = flat(await d.innerText(), 200); await d.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2000); await idle(a.page); });
            await each('deleted', async () => { const d = await f.openDelete('Paperback'); await d.ok(); });
        });
        const S = {admin: await sub(c, 'admin', FILE), manager: await sub(c, 'manager', FILE), self: await sub(c, 'self', FILE)};
        for (const [k, who] of [['admin', 'admin'], ['manager', c.u.mg], ['self', c.u.se]]) { const a = await actor(who, c.J); if (k !== 'self') await sect(`${k}-login-as`, async (o) => { await as(a, S[k], N.se, o); }); await acts(a, S[k], k); }
        if (isOMP) { // the formats by a manager-level editor, acted as and signed in
            const PR = 'workflow_5', s = await sub(c, 'press', {participants: P(c, 'se', 'pe'), decisions: ['skipExternalReview', 'sendToProduction']}); await adds(m, s, 'press-before', PR); const a = await actor('admin', c.J); await sect('press-login-as', async (o) => { await as(a, s, N.pe, o, PR); }); await formats(a, s, 'press', PR); const b = await actor(c.u.pe, c.J); await formats(b, s, 'press-self', PR);
        }
        if (!isOPS) { // the reviewer's answer, given through the Reviewers row's "Login As"
            const s = await sub(c, 'rev', {decisions: SEND, reviewRounds: [{files: [{file: 'article.pdf'}], reviewers: [{username: c.u.rA, status: 'invited'}, {username: c.u.rB, status: 'invited'}]}]}), key = roundKey(s); await adds(m, s, 'reviewer-before', key);
            const {ReviewWizardPage} = pages('ReviewerPages');
            await sect('reviewer-login-as', async (o) => {
                const a = await actor('admin', c.J); await openWf(a, s, key); const row = a.page.locator('[data-cy="reviewer-manager"] tr').filter({hasText: N.rA}).first(); await row.getByRole('button', {name: /More Actions/}).click(); await a.page.getByRole('menuitem', {name: 'Login As', exact: true}).click();
                const d = a.page.getByRole('dialog').filter({hasText: 'Log in as this user?'}).last(); await d.getByRole('button', {name: 'OK', exact: true}).click(); await a.page.waitForLoadState('load'); await sleep(2500); await idle(a.page); const w = new ReviewWizardPage(a.page, c.J); await w.goto(s.id); await w.accept(); o.snap = (await snap(a, 'reviewer-accepted')).name; Object.assign(o, await adds(m, s, 'reviewer-history', key));
            });
            await sect('reviewer-self', async (o) => { const a = await actor(c.u.rB, c.J), w = new ReviewWizardPage(a.page, c.J); await w.goto(s.id); await w.accept(); Object.assign(o, await adds(m, s, 'reviewer-self-history', key)); });
        }
    });

    // =================================================================================================================
    await run('order', async () => {
        const c = await ctx('o'), m = await actor(c.u.mg, c.J), nn = (i) => `Remark ${String(i).padStart(2, '0')}`;
        // `stored`: the notes in the order the database keeps them on disk (read only), to set beside the order on screen.
        const reads = async (s, o, label) => {
            o.reads = []; for (let i = 0; i < 4; i++) { await openNotes(m, s); const t = (await read(m)).notes.map((x) => x.text); o.reads.push({count: t.length, inOrder: t.every((x, j) => !j || x > t[j - 1]), ...(i ? {} : {list: t.join(', ')})}); if (!i) o.snap = (await snap(m, label)).name; }
            o.stored = String(sql(app, `select contents from notes where assoc_type = 1048585 and assoc_id = ${s.id} order by ctid`)).trim().split('\n').join(', ');
        };
        const post = async (s, o, from, to) => { for (let i = from; i <= to; i++) { await add(m, nn(i)); const last = (await read(m)).notes.slice(-1)[0].text; if (last !== nn(i)) (o.notLast = o.notLast || []).push(`${nn(i)} posted, "${last}" last`); } };
        await sect('order', async (o) => { const s = await sub(c, 'order'); await openNotes(m, s); await post(s, o, 1, 24); for (const i of [5, 12]) { await pressDelete(m, nn(i)); await okDelete(m); } await post(s, o, 25, 32); await reads(s, o, 'order'); });
        // The cause, on a PostgreSQL install: the room of deleted notes is given out again after the database's own cleaning (autovacuum), run here at once.
        await sect('after-deletions', async (o) => { const s = await sub(c, 'gaps'); await openNotes(m, s); await post(s, o, 1, 20); for (let i = 1; i <= 10; i++) { await pressDelete(m, nn(i)); await okDelete(m); } o.vacuum = String(sql(app, 'vacuum notes')).trim(); await openNotes(m, s); await post(s, o, 21, 26); await reads(s, o, 'after-deletions'); });
    });
});
