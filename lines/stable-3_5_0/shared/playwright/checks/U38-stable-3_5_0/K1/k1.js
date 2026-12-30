// U38 on stable-3_5_0, claim check, chunk K1: who gets the header's "Activity Log", the window itself, the
// "History" table, its language, the editor who is also the submission's author, the two date settings and the
// neighbouring records the Purpose names (lines/stable-3_5_0/docs/specs/U38-submission-activity-log-and-notes.md:
// Purpose, Actors, Rules 1, 2, 8, 9, Settings; notes v1, v10, v11; register A7, A8).
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U38-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 PART=<part> \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U38-stable-3_5_0/K1/k1.js
//
// PART (comma list, default all), each seeding its own scratch context, so parts and apps run side by side
// (bin/par.sh); run each twice, PROBE_RUN=s1 and s2. No other script and no other variable is needed.
//   roles   every permission level on one submission in review (OPS: production) and, for the assistants, on one in
//           Production: the header's buttons on each stage entry; for each reader "Download", "View Email", a note
//           added and another person's note deleted
//   window  Rules 1, 1a, 1b, 2: tabs, loading, reload, "Close", Escape, the stage entry it is opened from, a first-stage
//           submission, the number of lines against the database, the order within one second, the browser's Back
//   draft   Rule 2: a submission just begun with "Begin Submission", a seeded draft
//   lang    Rule 8, 8a, A7: lines written in English and in French (Canada), on a submission in each language, read in both
//   admin   the Site Administrator left with an assistant role, Reader, Section Editor or Editor alone
//   dates   Settings: "Date (Short)" and "Date & Time (Short)"
//   anon    Rule 9, A8 {OJS OMP}: the three review types, read by the Journal Manager and by the editor-author
//   own     Actors: a Journal Manager (and an Editor {OJS OMP}) who is on the submission in another role alone, its Author
//           or its assistant, and one who is on it as nothing
//   neigh   Purpose: a file's and a discussion's window, the email's full text, the Author's view
//
// No assertions: every screen is recorded with screen() and shot(), and facts-<part>.json carries the reads; of the
// editor-author's log, the lines Rule 9 names.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, waitForSave} = require('../../../probe');

const PARTS = (process.env.PART || 'roles,window,draft,lang,admin,dates,anon,own,neigh').split(',');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s || '').replace(/\s*\n+\s*/g, ' | ').replace(/[ \t]+/g, ' ').slice(0, n);
const pages = (f) => path.resolve(__dirname, '../../../pages', f);
const fixture = (app, f) => path.join(app.suiteDir, 'fixtures', 'files', f);
const LOG = /^(Activity Log|Journal d['’]événements)$/;
process.on('unhandledRejection', (e) => console.log('[unhandled]', String((e && e.message) || e).split('\n')[0]));

const toReview = (app) => (app.name === 'ojs' ? 'sendExternalReview' : 'skipInternalReview');
const person = (t, k, given, family, ...roles) => ({username: `${t}${k}`, roles, givenName: given, familyName: family});
/** OPS answers 500 on "Title & Abstract" of a section with no word limit stored: name one there. */
const sections = (app) => (app.name === 'ops' ? {sections: [{title: 'Preprints', abbrev: 'PRE'}]} : {});
/** The one assistant role of a preprint server has no stage as installed, so "Assign" never offers it: tick its box. */
const boardStage = (app) => (app.name === 'ops' ? {roles: {editorialBoardMember: {stages: {production: true}}}} : {});

// ---------------------------------------------------------------------------------------------------------------------
function helpers(app, page, part) {
    const facts = {};
    const h = {facts, dialogs: [], answer: 'dismiss'};
    h.L = (...a) => console.log(`[${app.name} ${part}]`, ...a);
    h.fact = (k, v) => { facts[k] = v; record(`facts-${part}`, facts); h.L(k, (typeof v === 'string' ? v : JSON.stringify(v)).slice(0, 1200)); };
    h.step = async (name, fn) => {
        try { return await fn(); } catch (e) {
            h.fact(`${name} FAILED`, String(e.stack || e).split('\n').slice(0, 4).join(' | ').slice(0, 700));
            await h.snap(`${part}-${name}-failed`).catch(() => {});
            return null;
        }
    };
    page.on('dialog', async (d) => {
        h.dialogs.push(`${d.type()}: ${d.message()}`);
        if (d.type() === 'beforeunload' || h.answer === 'accept') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {});
    });
    h.snap = async (name) => { const s = await screen(page); record(name, s); await shot(page, name).catch(() => {}); return s; };
    h.as = (u, p) => signIn(page, u, {contextPath: p});
    h.ed = (p, id, key, l = 'en') => app.url(`/index.php/${p}/${l}/dashboard/editorial?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`);
    h.au = (p, id, key, l = 'en') => app.url(`/index.php/${p}/${l}/dashboard/mySubmissions?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`);
    h.header = () => page.locator('[data-cy="sidemodal-header"]').first();
    h.open = async (url) => {
        await page.goto(url);
        const ok = await h.header().waitFor({timeout: 25000}).then(() => true).catch(() => false);
        await idle(page);
        if (ok) await h.header().getByRole('button').first().waitFor({timeout: 8000}).catch(() => {});
        await sleep(500);
        return {panel: ok, at: page.url().replace(/^.*index\.php/, '')};
    };
    h.buttons = async () => (await h.header().getByRole('button').allInnerTexts().catch(() => [])).map((s) => s.trim()).filter(Boolean);
    h.logButton = () => h.header().getByRole('button', {name: LOG});
    h.win = () => page.getByRole('dialog').filter({has: page.locator('.pkp_controllers_informationCenter')}).last();
    h.logOpen = () => h.win().isVisible().catch(() => false);
    h.panel = () => h.win().locator('.ui-tabs-panel:visible').first();
    h.tabs = () => h.win().locator('.pkp_controllers_informationCenter > ul > li').evaluateAll((l) => l.map((e) => `${e.innerText.trim()}${e.getAttribute('aria-selected') === 'true' ? ' [selected]' : ''}`));
    h.openLog = async () => {
        await sleep(500);
        await h.logButton().click();
        await h.win().waitFor({timeout: 30000});
        await h.win().locator('tr.gridRow, tbody.empty:visible').first().waitFor({timeout: 45000});
        await idle(page); await sleep(250);
    };
    h.tab = async (re) => {
        await h.win().locator('.pkp_controllers_informationCenter > ul > li > a').filter({hasText: re}).first().click();
        await idle(page);
        await h.panel().locator('tr.gridRow, .pkp_notes_list').first().waitFor({timeout: 30000});
        await idle(page); await sleep(250);
    };
    h.closeLog = async () => {
        await h.win().getByRole('button', {name: /^(Close|Fermer)$/}).first().click();
        await h.win().waitFor({state: 'hidden', timeout: 15000}).catch(() => {});
        await sleep(700);
    };
    /** "History" as data: heads, and a line per row, "* " in front of one with an arrow. */
    h.grid = () => h.panel().locator('table').first().evaluate((tb) => {
        const t = (e) => (e.innerText || '').replace(/\s+/g, ' ').trim();
        const root = tb.closest('.ui-tabs-panel');
        const vis = (e) => e.getClientRects().length > 0;
        return {
            heads: [...tb.querySelectorAll('thead th')].map(t),
            rows: [...tb.querySelectorAll('tbody tr.gridRow')].map((tr) => {
                const c = [...tr.querySelectorAll(':scope > td')].map(t);
                return {date: c[0].replace(/^(Settings|Paramètres) /, ''), user: c[1], event: c[2], arrow: !!tr.querySelector('a.show_extras')};
            }),
            controls: [...root.querySelectorAll('input, select, button, a')].filter((e) => vis(e) && e.type !== 'hidden' && !e.closest('tr.gridRow')).map((e) => `${e.tagName} ${t(e) || e.name || e.className}`),
        };
    });
    h.lines = (g) => g.rows.map((r) => `${r.arrow ? '* ' : ''}${r.date} ¦ ${r.user} ¦ ${r.event}`);
    /** Press row i's arrow and return the strip under it. */
    h.strip = async (i) => {
        const row = h.panel().locator('tr.gridRow').nth(i);
        if (await row.locator('a.show_extras').count()) await row.locator('a.show_extras').click();
        const s = row.locator('xpath=following-sibling::tr[1]');
        await s.locator('a:visible').first().waitFor({timeout: 10000});
        return s;
    };
    h.links = async (s) => (await s.locator('a:visible').allInnerTexts()).map((x) => x.trim()).filter(Boolean);
    h.download = async (i) => {
        const s = await h.strip(i); const links = await h.links(s); const got = [];
        const on = (d) => got.push(d); const onPage = (p) => p.on('download', on);
        page.on('download', on); page.context().on('page', onPage);
        await s.locator('a:visible').filter({hasText: /Download|Télécharger/}).first().click();
        for (let k = 0; k < 60 && !got.length; k++) await sleep(250);
        page.off('download', on); page.context().off('page', onPage);
        await sleep(2300); await idle(page); // the list redraws itself two seconds after a download
        return {links, file: got.length ? got[0].suggestedFilename() : 'no download'};
    };
    h.viewEmail = async (i, name) => {
        const s = await h.strip(i); const links = await h.links(s);
        await s.locator('a:visible').filter({hasText: /View Email|courriel/i}).first().click();
        const w = page.locator('.pkp_workflow_email_log_view').last();
        await w.waitFor({timeout: 20000}); await idle(page);
        const text = await w.innerText();
        if (name) await h.snap(name);
        const title = await page.locator('[role="dialog"]:visible').last().locator('h1, h2').first().innerText().catch(() => null);
        await page.locator('[role="dialog"]:visible').last().getByRole('button', {name: /^(Close|Fermer)$/}).first().click();
        await w.waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); await sleep(800);
        return {links, title: title && title.trim(), text};
    };
    h.notes = () => h.panel().evaluate((r) => ({
        notes: [...r.querySelectorAll('.pkp_notes_list .note')].map((n) => ['.user', '.date', '.message'].map((c) => ((n.querySelector(c) || {}).innerText || '').replace(/\s+/g, ' ').trim()).join(' ¦ ') + (n.querySelector('button[id^="deleteNote-"]') ? ' [Delete]' : '')),
        none: (r.querySelector('.no_notes') || {}).innerText || null,
        box: (r.querySelector('textarea[name="newNote"]') || {}).value,
    }));
    h.addNote = async (text) => {
        await h.panel().locator('textarea[name="newNote"]').fill(text);
        const answered = page.waitForResponse((r) => /save-note/.test(r.url()), {timeout: 20000});
        await h.panel().locator('#newNoteForm button[type="submit"], #newNoteForm button').last().click();
        const st = (await answered).status(); await idle(page); await sleep(350);
        return st;
    };
    h.deleteNote = async (text, name) => {
        const n = h.panel().locator('.note').filter({hasText: text}).first();
        await n.locator('button[id^="deleteNote-"]').click();
        const d = page.locator('[role="dialog"]:visible').filter({hasText: 'Are you sure you wish to delete this note?'}).last();
        await d.waitFor({timeout: 10000});
        const o = {dialog: flat(await d.innerText(), 200)};
        if (name) await h.snap(name);
        await d.getByRole('button', {name: 'OK', exact: true}).click();
        o.notice = await page.getByText('Note deleted.').first().waitFor({timeout: 8000}).then(() => 'Note deleted.').catch(() => null);
        await idle(page); await sleep(500);
        o.gone = !(await h.panel().locator('.note').filter({hasText: text}).count());
        return o;
    };
    h.windowsOpen = () => page.locator('[role="dialog"]:visible').evaluateAll((l) => l.map((d) => (d.innerText || '').replace(/\s+/g, ' ').slice(0, 140)));
    /** The workflow side menu's visible entries. */
    h.menu = () => page.locator('[role="dialog"] nav a').evaluateAll((l) => l.filter((e) => e.getClientRects().length).map((e) => e.innerText.trim())).catch(() => []);
    /** The legacy upload wizard, by its parts and not its words, so that it runs in any language. */
    h.wizard = async (file, {revise = null, genre = 1} = {}) => {
        const w = page.getByRole('dialog').filter({has: page.locator('div[id^="fileUploadWizard"]')}).last();
        await w.locator('.pkp_controller_fileUpload').first().waitFor({state: 'attached', timeout: 30000}); await idle(page);
        const rev = w.locator('select[id^="revisedFileId"]'); const g = w.locator('select[id^="genreId"]');
        if (revise && await rev.count()) await rev.selectOption({label: revise});
        else if (await g.count() && await g.isEnabled()) {
            const v = await g.locator('option').evaluateAll((o) => o.map((x) => x.value).filter(Boolean));
            await g.selectOption(v[Math.min(genre, v.length) - 1]);
        }
        await w.locator('input[type="file"]').first().setInputFiles(file);
        const next = w.locator('button[id="continueButton"], #continueButton').first();
        await page.waitForFunction(() => { const b = [...document.querySelectorAll('#continueButton')].pop(); return b && !b.disabled && !b.classList.contains('ui-state-disabled'); }, null, {timeout: 30000});
        for (const n of [2, 3]) {
            await sleep(500); await next.click();
            await w.locator(`[role="tab"][aria-selected="true"]`).filter({hasText: new RegExp(`^\\s*${n}\\.`)}).waitFor({timeout: 30000});
            await idle(page); await sleep(700);
        }
        await next.click();
        await w.waitFor({state: 'hidden', timeout: 30000}).catch(() => {}); await idle(page); await sleep(900);
    };
    return h;
}

/** One reader's window: header, title, tabs, History, Notes. */
async function readWindow(h, page, name) {
    const o = {header: await h.buttons()};
    if (!(await h.logButton().count())) { await h.snap(`${name}-panel`); o.window = 'no "Activity Log"'; return o; }
    await h.openLog();
    o.title = await h.win().getByRole('heading').first().innerText().catch(() => null);
    o.tabs = await h.tabs();
    const g = await h.grid(); o.heads = g.heads; o.history = h.lines(g);
    await h.snap(`${name}-history`);
    await h.tab(/^Notes$/);
    o.notes = await h.notes();
    await h.snap(`${name}-notes`);
    await h.closeLog();
    return o;
}

const P = {};

// ---------------------------------------------------------------------------------------------------------------------
P.roles = async (app, h, page) => {
    const ops = app.name === 'ops'; const ojs = app.name === 'ojs';
    const t = tag('u38k1r'); const u = (k) => `${t}${k}`;
    const users = [
        person(t, 'mg', 'Mona', 'Manager', 'manager'), person(t, 'se', 'Sean', 'Section', 'sectionEditor'), person(t, 'sr', 'Rae', 'Recommend', 'sectionEditor'),
        person(t, 'su', 'Sue', 'Unassigned', 'sectionEditor'), person(t, 'au', 'Ava', 'Author', 'author'), person(t, 'rd', 'Rita', 'Reader', 'reader'),
    ];
    const assistants = ops ? ['editorialBoardMember'] : ['copyeditor', 'layoutEditor', 'proofreader', 'funding', 'designer', 'indexer', 'marketing', 'editorialBoardMember'];
    // A username holds 32 characters and the tag takes 17 of them.
    const short = (r) => `a${r.slice(0, 5).toLowerCase()}`;
    for (const r of assistants) users.push(person(t, short(r), 'Asta', r, r));
    if (!ops) users.push(person(t, 'ed', 'Eddie', 'Editor', 'editor'), person(t, 'pe', 'Pat', 'Production', 'productionEditor'), person(t, 'rv', 'Rex', 'Reviewer', 'externalReviewer'));
    if (ojs) users.push(person(t, 'ge', 'Gil', 'Guest', 'guestEditor'), person(t, 'gu', 'Gus', 'Unassigned', 'guestEditor'));
    await app.api.createContext({tag: t, users, ...sections(app), ...boardStage(app)});
    const parts = [{username: u('se'), role: 'sectionEditor'}, {username: u('sr'), role: 'sectionEditor', recommendOnly: true}];
    if (ojs) parts.push({username: u('ge'), role: 'guestEditor'});
    const base = {context: t, submitter: u('au')};
    const S1 = await app.api.createSubmission({...base, tag: `${t}s1`, title: `K1 roles ${t}`, participants: parts,
        ...(ops ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}], decisions: [toReview(app)], reviewRounds: [{reviewers: [{username: u('rv'), status: 'accepted'}]}]})});
    // One submission in Production per assistant role. A journal's and a press's Editorial Board Member has no stage, so
    // no screen assigns one: only the unassigned read counts for that role.
    const S2 = {};
    for (const r of assistants) {
        try { S2[r] = await app.api.createSubmission({...base, tag: `${t}${r}`.slice(0, 60), title: `K1 ${r} ${t}`, participants: [{username: u(short(r)), role: r}], ...(ops ? {} : {decisions: ['skipExternalReview', 'sendToProduction']})}); } catch (e) { h.fact(`assign ${r}`, `refused: ${String(e.message).slice(0, 300)}`); }
    }
    const id = S1.submissionId;
    const readers = ['mg', 'admin', 'ed', 'pe', 'se', 'sr', 'ge'].filter((k) => k === 'admin' || users.some((x) => x.username === u(k)));
    await h.as(u('mg'), t); await h.open(h.ed(t, id)); await h.openLog(); await h.tab(/^Notes$/);
    for (const k of readers) await h.addNote(`Remark for ${k}.`);
    await h.closeLog(); await signOut(page);
    for (const k of readers) await h.step(`reader ${k}`, async () => {
        await h.as(k === 'admin' ? 'admin' : u(k), t);
        const o = {open: await h.open(h.ed(t, id))};
        Object.assign(o, await readWindow(h, page, `roles-${k}`));
        if (typeof o.window === 'string') { h.fact(`reader ${k}`, o); return; }
        await h.openLog();
        const g = await h.grid();
        o.download = await h.download(g.rows.findIndex((r) => r.arrow && /was uploaded/.test(r.event)));
        if (!(await h.logOpen())) await h.openLog();
        const g2 = await h.grid();
        const m = await h.viewEmail(g2.rows.findIndex((r) => r.arrow && /An email has been sent/.test(r.event)));
        o.viewEmail = {links: m.links, title: m.title, text: flat(m.text, 300)};
        await h.tab(/^Notes$/);
        o.added = await h.addNote(`Written by ${k}.`);
        o.deleted = await h.deleteNote(k === 'mg' ? 'Remark for mg.' : `Remark for ${k}.`, `roles-${k}-delete`);
        o.notesAfter = await h.notes();
        await h.closeLog();
        await h.open(h.ed(t, id)); await h.openLog(); await h.tab(/^Notes$/); o.notesReloaded = await h.notes(); await h.closeLog();
        h.fact(`reader ${k}`, o);
        await signOut(page);
    });
    await h.step('manager deletes others', async () => {
        await h.as(u('mg'), t); await h.open(h.ed(t, id)); await h.openLog(); await h.tab(/^Notes$/);
        const o = {}; for (const k of readers.filter((x) => x !== 'mg')) o[k] = await h.deleteNote(`Written by ${k}.`);
        o.left = await h.notes(); await h.closeLog(); h.fact('manager deletes others', o); await signOut(page);
    });
    for (const k of ['su', ...(ojs ? ['gu'] : []), 'au', ...(ops ? [] : ['rv']), 'rd']) await h.step(`other ${k}`, async () => {
        await h.as(u(k), t);
        const o = {editorial: await h.open(h.ed(t, id)), header: await h.buttons()};
        const s = await h.snap(`roles-${k}-editorial`); o.text = flat(s.text.dialog || s.text.main, 400);
        if (k === 'au') { o.mine = await h.open(h.au(t, id)); o.mineHeader = await h.buttons(); o.menu = await h.menu(); const m = await h.snap('roles-au-own'); o.mineText = flat(m.text.dialog, 700); }
        if (k === 'rv') { await page.goto(app.url(`/index.php/${t}/en/reviewer/submission/${id}`)); await idle(page); const w = await h.snap('roles-rv-wizard'); o.wizardNames = {log: await page.getByRole('button', {name: LOG}).count() + await page.getByRole('link', {name: LOG}).count(), text: flat(w.text.main, 200)}; }
        h.fact(`other ${k}`, o); await signOut(page);
    });
    for (const r of assistants) await h.step(`assistant ${r}`, async () => {
        await h.as(u(short(r)), t);
        const o = {unassigned: {...await h.open(h.ed(t, id)), header: await h.buttons()}};
        await h.snap(`roles-${r}-unassigned`);
        if (S2[r]) {
            o.assigned = {...await h.open(h.ed(t, S2[r].submissionId)), header: await h.buttons()};
            const s = await h.snap(`roles-${r}-assigned`); o.assigned.text = flat(s.text.dialog, 300);
            for (const key of ops ? ['workflow_5'] : ['workflow_1', 'workflow_4', 'workflow_5']) { await h.open(h.ed(t, S2[r].submissionId, key)); o.assigned[key] = await h.buttons(); }
        }
        h.fact(`assistant ${r}`, o); await signOut(page);
    });
};

// ---------------------------------------------------------------------------------------------------------------------
P.window = async (app, h, page) => {
    const ops = app.name === 'ops'; const t = tag('u38k1w'); const u = (k) => `${t}${k}`;
    await app.api.createContext({tag: t, users: [person(t, 'mg', 'Mona', 'Manager', 'manager'), person(t, 'se', 'Sean', 'Section', 'sectionEditor'), person(t, 'au', 'Ava', 'Author', 'author')], ...sections(app)});
    const base = {context: t, submitter: u('au'), participants: [{username: u('se'), role: 'sectionEditor'}]};
    const S0 = await app.api.createSubmission({...base, tag: `${t}s0`, title: `K1 first stage ${t}`});
    const S1 = await app.api.createSubmission({...base, tag: `${t}s1`, title: `K1 further on ${t}`,
        ...(ops ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}], decisions: ['decline', 'revertDecline']} : {files: [{file: 'article.pdf'}], decisions: ['skipExternalReview', 'sendToProduction']})});
    const id = S1.submissionId;
    await h.as(u('mg'), t);
    await h.step('loading', async () => {
        await h.open(h.ed(t, id));
        const o = {before: flat((await h.snap('window-before')).text.dialog, 900), url: page.url()};
        await page.evaluate(() => {
            window.__k = []; const t0 = performance.now(); let last = '';
            const vis = (e) => e.getClientRects().length > 0;
            const read = () => {
                const c = document.querySelector('.pkp_controllers_informationCenter'); if (!c) return 'no tabs yet';
                const p = [...c.querySelectorAll('.ui-tabs-panel')].find(vis);
                const load = [...c.querySelectorAll('.pkp_loading, .pkp_spinner')].filter(vis).map((e) => (e.innerText || e.className).trim());
                const sel = (c.querySelector('li[aria-selected="true"]') || {}).innerText;
                return `tab=${sel} loading=${JSON.stringify(load)} tabLoading=${!!c.querySelector('.ui-tabs-loading')} rows=${p ? p.querySelectorAll('tr.gridRow').length : 0} list=${!!(p && p.querySelector('.pkp_notes_list'))}`;
            };
            window.__o = new MutationObserver(() => { const s = read(); if (s !== last) { last = s; window.__k.push(`${Math.round(performance.now() - t0)}ms ${s}`); } });
            window.__o.observe(document.body, {subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'aria-selected']});
        });
        const cut = () => page.evaluate(() => window.__k.splice(0));
        await h.openLog(); o.opening = await cut();
        o.title = await h.win().getByRole('heading').allInnerTexts(); o.tabs = await h.tabs();
        const g = await h.grid(); o.heads = g.heads; o.controls = g.controls; o.lines = h.lines(g);
        await h.snap('window-history');
        const reqs = []; const on = (r) => { if (/view-notes|view-history|fetch-grid/.test(r.url())) reqs.push(r.url().replace(/^.*\$\$\$call\$\$\$/, '').replace(/\?.*$/, '')); }; page.on('request', on);
        await h.tab(/^Notes$/); o.toNotes = {states: await cut(), requests: reqs.splice(0)}; o.notes = await h.notes(); o.notesTabs = await h.tabs();
        await h.snap('window-notes');
        o.added = await h.addNote('Checked the figures.');
        await cut(); await h.tab(/^History$/); o.toHistory = {states: await cut(), requests: reqs.splice(0), top: h.lines(await h.grid()).slice(0, 2)};
        page.off('request', on);
        await h.snap('window-history-again');
        await loc(page, 'the "Activity Log & Notes" window', h.win());
        await loc(page, 'a History line', h.panel().locator('tr.gridRow').first());
        await h.closeLog();
        o.after = flat((await h.snap('window-after')).text.dialog, 900); o.same = o.after === o.before; o.sameUrl = page.url() === o.url;
        h.fact('loading', o);
    });
    // The stage entry the window is opened from, "Close" and Escape from each, text typed on a page behind it.
    await h.step('stages', async () => {
        const o = {};
        for (const key of ops ? ['workflow_5'] : ['workflow_1', 'workflow_3', 'workflow_4', 'workflow_5']) {
            await h.open(h.ed(t, id, key));
            const b = await h.buttons(); await h.openLog(); const g = await h.grid();
            o[key] = {header: b, lines: [...h.lines(g)].sort().join('\n')};
            await page.keyboard.press('Escape'); await h.win().waitFor({state: 'hidden', timeout: 8000}).catch(() => {}); await sleep(700);
            o[key].escape = {log: await h.logOpen(), panel: await h.header().isVisible(), url: page.url().replace(/^.*\?/, '')};
        }
        const keys = Object.keys(o); o.sameLines = keys.every((k) => o[k].lines === o[keys[0]].lines);
        for (const k of keys.slice(1)) o[k].lines = o[k].lines === o[keys[0]].lines ? 'the same' : o[k].lines;
        h.fact('stages', o);
    });
    await h.step('publication page', async () => {
        await h.open(h.ed(t, id));
        const link = page.locator('[role="dialog"] nav a').filter({hasText: /^\s*Title & Abstract\s*$/}).first();
        if (!(await link.isVisible())) await page.locator('[role="dialog"] nav a').filter({hasText: /^\s*(Publication|Preprint)\s*$/}).first().click();
        await link.click(); await idle(page); await sleep(1500);
        const box = page.locator('[role="dialog"] input[name="prefix"], [role="dialog"] input[id*="prefix"]').first();
        const o = {header: await h.buttons(), box: await box.count()};
        if (o.box) await box.fill('The');
        o.url = page.url().replace(/^.*\?/, '');
        await h.openLog(); await h.snap('window-over-publication-page'); await h.closeLog();
        o.after = {url: page.url().replace(/^.*\?/, ''), header: await h.buttons(), typed: o.box ? await box.inputValue().catch(() => 'box gone') : null, heading: await page.locator('[role="dialog"] h2').first().innerText().catch(() => null)};
        await h.snap('window-publication-page-after');
        h.fact('publication page', o);
    });
    await h.step('back', async () => {
        await page.goto(app.url(`/index.php/${t}/en/dashboard/editorial?currentViewId=active`)); await idle(page);
        await page.getByRole('button', {name: /^View/}).or(page.getByRole('link', {name: /^View/})).filter({visible: true}).first().click();
        await h.header().waitFor({timeout: 30000}); await idle(page); await sleep(600);
        const o = {opened: page.url().replace(/^.*\?/, '')};
        await h.openLog(); await page.goBack(); await sleep(1500); await idle(page);
        o.afterBack = {url: page.url().replace(/^.*index\.php/, ''), log: await h.logOpen(), panel: await h.header().isVisible().catch(() => false), windows: await h.windowsOpen()};
        await h.snap('window-after-back'); h.fact('back', o);
    });
    // First stage; every line the submission has; lines of one second read four times; a long list.
    await h.step('lines', async () => {
        const o = {}; const id0 = S0.submissionId;
        await h.open(h.ed(t, id0)); o.firstStage = await readWindow(h, page, 'window-first-stage');
        await h.openLog(); await h.tab(/^Notes$/);
        for (let i = 1; i <= 34; i++) await h.addNote(`Remark ${i}`);
        await h.tab(/^History$/);
        const g = await h.grid(); o.rows = g.rows.length; o.controls = g.controls; await h.snap('window-long-history');
        const db = app.sql || require('../../../probe').sql;
        const assoc = '1048585';
        o.db = {events: String(db(app, `select count(*) from event_log where assoc_type=${assoc} and assoc_id=${id0}`)).trim(), emails: String(db(app, `select count(*) from email_log where assoc_type=${assoc} and assoc_id=${id0}`)).trim()};
        await h.closeLog();
        o.orders = [];
        for (let i = 0; i < 4; i++) {
            await h.open(h.ed(t, id)); await h.openLog(); const x = await h.grid(); await h.closeLog(); o.orders.push(h.lines(x));
            if (i < 3) { await h.openLog(); await h.tab(/^Notes$/); await h.addNote(`Order ${i}`); await h.closeLog(); }
        }
        const seeded = o.orders.map((l) => l.filter((x) => !/Posted new note/.test(x)));
        o.times = String(db(app, `select to_char(date_logged,'HH24:MI:SS') || ' ' || message from event_log where assoc_type=${assoc} and assoc_id=${id} order by log_id`)).split('\n').slice(0, 14);
        o.orderSame = seeded.every((l) => l.join('\n') === seeded[0].join('\n')); o.orders = seeded;
        h.fact('lines', o);
    });
    // Leaving with something typed and not added.
    await h.step('leave typed', async () => {
        const s2 = await app.api.createSubmission({...base, tag: `${t}s2`, title: `K1 leave ${t}`}); const o = {};
        for (const caret of ['in the box', 'out of the box']) {
            await h.open(h.ed(t, s2.submissionId)); await h.openLog(); await h.tab(/^Notes$/);
            await h.panel().locator('textarea[name="newNote"]').fill('Typed and not added');
            if (caret === 'out of the box') await h.win().getByRole('heading').first().click(); else await h.panel().locator('textarea[name="newNote"]').focus();
            const n = h.dialogs.length; await page.keyboard.press('Escape'); await sleep(1000);
            const e = {asked: h.dialogs.slice(n), open: await h.logOpen()};
            const c = {}; if (e.open) { const m = h.dialogs.length; h.answer = 'accept'; await h.win().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1200); h.answer = 'dismiss'; c.asked = h.dialogs.slice(m); c.open = await h.logOpen(); c.panel = await h.header().isVisible(); }
            o[caret] = {escape: e, close: c};
        }
        h.fact('leave typed', o);
    });
    await signOut(page);
};

// ---------------------------------------------------------------------------------------------------------------------
P.draft = async (app, h, page) => {
    const ops = app.name === 'ops'; const t = tag('u38k1b'); const u = (k) => `${t}${k}`;
    await app.api.createContext({tag: t, users: [person(t, 'mg', 'Mona', 'Manager', 'manager'), person(t, 'au', 'Ava', 'Author', 'author')], ...sections(app)});
    const D = await app.api.createSubmission({context: t, submitter: u('au'), tag: `${t}d`, title: `K1 draft ${t}`, submitted: false, ...(ops ? {} : {files: [{file: 'article.pdf'}]})});
    let id = null;
    await h.step('begin', async () => {
        await h.as(u('au'), t);
        if (app.name === 'ojs') {
            const {StartSubmissionPage} = require(path.join(app.suiteDir, 'pages', 'SubmissionWizardPage.js'));
            const s = new StartSubmissionPage(page, t); await s.goto(); await idle(page); await s.fillTitle(`K1 begun ${t}`);
            for (const b of [s.checklistBox(), s.privacyBox()]) if (await b.count()) await b.check();
            await s.beginButton().click();
        } else {
            const W = require(path.join(app.suiteDir, 'pages', 'SubmissionWizardPages.js'));
            await page.goto(app.url(W.startUrl(t))); await idle(page); await W.beginSubmission(page, {title: `K1 begun ${t}`});
        }
        await page.waitForURL(/[?&]id=\d+/, {timeout: 30000}); await idle(page); await sleep(1500);
        id = Number(page.url().match(/[?&]id=(\d+)/)[1]);
        await h.snap('draft-begun-wizard');
    });
    await signOut(page);
    await h.as(u('mg'), t);
    for (const [k, n] of [['begun', id], ['seeded', D.submissionId]]) if (n) await h.step(`read ${k}`, async () => { await h.open(h.ed(t, n)); h.fact(`read ${k}`, await readWindow(h, page, `draft-${k}`)); });
    await signOut(page);
};

// ---------------------------------------------------------------------------------------------------------------------
P.lang = async (app, h, page) => {
    const ops = app.name === 'ops'; const omp = app.name === 'omp'; const t = tag('u38k1l'); const u = (k) => `${t}${k}`;
    await app.api.createContext({tag: t, context: {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}, users: [person(t, 'mg', 'Mona', 'Manager', 'manager'), person(t, 'se', 'Sean', 'Section', 'sectionEditor'), person(t, 'sx', 'Sol', 'Second', 'sectionEditor'), person(t, 'au', 'Ava', 'Author', 'author')], ...sections(app)});
    const S = {};
    for (const [k, locale] of [['EN', 'en'], ['FR', 'fr_CA']]) {
        await h.step(`seed ${k}`, async () => { S[k] = await app.api.createSubmission({context: t, submitter: u('au'), tag: `${t}${k}`, title: {[locale]: `K1 ${k} ${t}`}, abstract: {[locale]: 'Text.'}, locale,
            participants: [{username: u('se'), role: 'sectionEditor'}], ...(ops ? {galleys: [{label: 'PDF', locale, file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]})}); });
    }
    const addFile = async (id, l, file, revise = null) => {
        if (!ops) {
            await h.open(h.ed(t, id, 'workflow_1', l));
            await page.locator('[role="dialog"]').getByRole('button', {name: /^(Upload|Téléverser)$/}).first().click();
            await h.wizard(file, {revise}); return;
        }
        await h.open(h.ed(t, id, null, l));
        const link = page.locator('[role="dialog"] nav a').filter({hasText: /^\s*(Galleys|Épreuves)\s*$/}).first();
        if (!(await link.isVisible())) await page.locator('[role="dialog"] nav a').filter({hasText: /^\s*(Preprint|Prépublication)\s*$/}).first().click();
        await link.click(); await idle(page); await sleep(1200);
        await h.snap(`lang-galleys-${l}`);
        await page.locator('[data-cy="galley-manager"]').getByRole('button', {name: /^(Add galley|Ajouter des épreuves)$/i}).first().click();
        const f = page.locator('#preprintGalleyForm').last(); await f.waitFor({timeout: 30000}); await idle(page);
        await f.locator('input[name="label"]').fill(`G-${l}`); await f.locator('button[id^="submitFormButton"], button[type="submit"]').last().click();
        await h.wizard(file);
    };
    const newest = (all, was) => { const seen = new Map(); for (const x of was) seen.set(x, (seen.get(x) || 0) + 1); return all.filter((x) => { const n = seen.get(x) || 0; if (n) { seen.set(x, n - 1); return false; } return true; }); };
    const read = async (id, l) => { await h.open(h.ed(t, id, null, l)); await h.openLog(); const g = await h.grid(); const tabs = await h.tabs(); const title = await h.win().getByRole('heading').first().innerText(); const s = await h.snap(`lang-${id === (S.EN || {}).submissionId ? 'EN' : 'FR'}-read-${l}`); await h.closeLog(); return {l, title, tabs, heads: g.heads, lines: h.lines(g), snap: s.url}; };
    await h.as(u('mg'), t);
    for (const k of ['EN', 'FR']) if (S[k]) await h.step(`submission ${k}`, async () => {
        const id = S[k].submissionId; const o = {};
        const act = async (name, fn) => { const was = (await read(id, 'en')).lines; await h.step(`${k} ${name}`, fn); o[name] = newest((await read(id, 'en')).lines, was); };
        await act('uploaded in English', () => addFile(id, 'en', fixture(app, 'not-an-image.txt')));
        await act('uploaded in French', () => addFile(id, 'fr_CA', fixture(app, 'profile-image-400.png')));
        if (!ops && k === 'EN') {
            const F = require(pages('SubmissionFilesPages.js')); const {WorkflowPage} = require(pages('WorkflowPage.js')); const list = new F.FileList(page, new WorkflowPage(page, t), 'Submission Files');
            await act('revised in English', () => addFile(id, 'en', fixture(app, 'replacement.pdf'), 'article.pdf'));
            await act('details saved in English', async () => { await h.open(h.ed(t, id, 'workflow_1')); await list.choose(list.row('not-an-image.txt'), 'Edit'); // With two submission languages the window has a name box per language, outside EditFileWindow's reach.
                const w = page.getByRole('dialog', {name: 'Edit a file', exact: true}); const b = w.locator('input[name="name[en]"]'); await b.waitFor({timeout: 30000}); await idle(page); await h.snap('lang-edit-window'); await b.fill('Renamed.txt'); await w.getByRole('button', {name: 'Save', exact: true}).click(); await w.waitFor({state: 'hidden', timeout: 30000}); await idle(page); });
            await act('deleted in English', async () => { await h.open(h.ed(t, id, 'workflow_1')); await list.choose(list.row('Renamed.txt'), 'Delete'); await new F.DeleteFileDialog(page).confirm(); });
        }
        if (k === 'EN') await act('participant assigned', async () => {
            const {ParticipantsPanel} = require(pages('StageParticipantsPages.js')); await h.open(h.ed(t, id, ops ? 'workflow_5' : 'workflow_1'));
            const w = await new ParticipantsPanel(page, t).openAssign(); const roles = await w.roleOptions(); await w.chooseRole(roles.find((r) => /^(Section editor|Series editor|Moderator)$/i.test(r))); await w.search(); await w.choosePerson('Sol Second'); await w.ok();
        });
        if (omp && k === 'EN') await act('format created and deleted', async () => {
            const {PublicationFormatsPage} = require(path.join(app.suiteDir, 'pages', 'PublicationFormatPages.js')); await h.open(h.ed(t, id)); const f = new PublicationFormatsPage(page, t); await f.openFromMenu();
            const w = await f.openAdd(); await w.typeName('K1 Format'); await w.ok(); await sleep(1500); await idle(page); const d = await f.openDelete('K1 Format'); await d.ok(); await idle(page);
        });
        await act('note posted in French', async () => { await h.open(h.ed(t, id, null, 'fr_CA')); await h.openLog(); await h.tab(/^Notes$/); await h.addNote('Note en français.'); await h.snap(`lang-${k}-notes-fr`); await h.closeLog(); });
        o.fr = await read(id, 'fr_CA'); o.en = await read(id, 'en');
        // A line posted in the same second as another may change place: pair by the file's or the person's number of times.
        h.fact(`submission ${k}`, o);
        const g = await h.open(h.ed(t, id, null, 'fr_CA')).then(() => h.openLog()).then(() => h.grid());
        const i = g.rows.findIndex((r) => r.arrow && /téléversée/.test(r.event)); if (i >= 0) h.fact(`${k} download in French`, {line: g.rows[i].event, ...(await h.download(i))});
    });
    await page.goto(app.url(`/index.php/${t}/en/dashboard/editorial`)); await signOut(page).catch(() => {});
};

// ---------------------------------------------------------------------------------------------------------------------
P.admin = async (app, h, page) => {
    const ops = app.name === 'ops'; const assistant = ops ? 'editorialBoardMember' : 'copyeditor';
    for (const [k, role] of [['a', assistant], ['r', 'reader'], ['s', 'sectionEditor'], ...(ops ? [] : [['e', 'editor']])]) await h.step(role, async () => {
        const t = tag(`u38k1${k}`); const o = {};
        const seed = (extra = {}) => app.api.createContext({tag: t, users: [person(t, 'mg', 'Mina', 'Manager', 'manager'), person(t, 'au', 'Abe', 'Author', 'author'), {username: 'admin', roles: [role]}], ...sections(app), ...boardStage(app), ...extra});
        await seed();
        const sub = (n, participants) => app.api.createSubmission({context: t, submitter: `${t}au`, tag: `${t}${n}`, title: `K1 ${n} ${t}`, participants, ...(ops ? {} : {decisions: ['skipExternalReview']})});
        const other = await sub('other', []); let mine = null;
        if (role !== 'reader') { try { mine = await sub('mine', [{username: 'admin', role}]); } catch (e) { o.assign = `refused: ${String(e.message).slice(0, 250)}`; } }
        await h.as('admin', t);
        await h.open(h.ed(t, other.submissionId)); o.asManager = await readWindow(h, page, `admin-${k}-asmanager`);
        await h.openLog(); await h.tab(/^Notes$/); await h.addNote('Before.'); o.asManager.notesAfter = await h.notes(); await h.closeLog();
        // Users & Roles › the administrator's "Edit" page › "Remove Role" on the manager role.
        await page.goto(app.url(`/index.php/${t}/en/management/settings/access`)); await idle(page);
        const row = page.locator('table tr').filter({hasText: 'admin@mail.test'}).first(); await row.waitFor({timeout: 30000}); await row.locator('button').last().click();
        await page.getByRole('menuitem').filter({hasText: /^\s*Edit\s*$/}).first().click(); await page.waitForURL(/settings\/user\/\d+/, {timeout: 30000}); await idle(page);
        const rr = page.locator('tr').filter({has: page.getByRole('button', {name: /Remove Role/i})}); await rr.first().waitFor({timeout: 20000});
        o.rolesBefore = (await rr.allInnerTexts()).map((x) => flat(x, 40));
        await rr.filter({hasText: /(Journal|Press|Preprint Server|Server) manager/i}).first().getByRole('button', {name: /Remove Role/i}).click();
        const d = page.locator('[role="dialog"]:visible').filter({hasText: /Remove Role/i}).last(); await d.waitFor({timeout: 15000}); await d.getByRole('button', {name: /^Remove Role$/i}).click(); await idle(page); await sleep(1500);
        o.rolesAfter = (await rr.allInnerTexts()).map((x) => flat(x, 40)); await h.snap(`admin-${k}-roles-after`);
        await signOut(page).catch(() => {});
        await h.as('admin', t); o.landing = page.url().replace(/^.*index\.php/, '');
        for (const [n, s] of [['other', other], ['mine', mine]]) if (s) {
            // From the dashboard's own list where it lists the submission, else by the address.
            await page.goto(app.url(`/index.php/${t}/en/dashboard/editorial`)); await idle(page); await sleep(800);
            const listed = page.locator('table tbody tr').filter({hasText: `K1 ${n} `}).getByRole('button', {name: /View/}).first(); const x = {listed: await listed.count()};
            if (x.listed) { await listed.click(); await h.header().waitFor({timeout: 20000}).catch(() => {}); await idle(page); await sleep(900); x.fromList = {header: await h.buttons(), text: flat(((await h.snap(`admin-${k}-${n}-fromlist`)).text.dialog), 400)}; }
            x.at = await h.open(h.ed(t, s.submissionId)); await sleep(800); x.header = await h.buttons(); const sn = await h.snap(`admin-${k}-${n}`);
            x.text = flat(sn.text.dialog || sn.text.main, 500); x.windows = await h.windowsOpen();
            const ok = page.locator('[role="dialog"]:visible').filter({hasText: 'does not have access'}).getByRole('button', {name: 'OK', exact: true});
            if (await ok.count()) { await ok.first().click(); await sleep(900); x.afterOk = {header: await h.buttons(), windows: await h.windowsOpen()}; await h.snap(`admin-${k}-${n}-after-ok`); }
            if (await h.logButton().count()) { const r = await readWindow(h, page, `admin-${k}-${n}-log`); x.log = {tabs: r.tabs, lines: r.history && r.history.length, notes: r.notes}; }
            o[n] = x;
        }
        h.fact(`left with ${role}`, o); await signOut(page).catch(() => {});
    });
};

// ---------------------------------------------------------------------------------------------------------------------
P.dates = async (app, h, page) => {
    const t = tag('u38k1e'); await app.api.createContext({tag: t, users: [person(t, 'mg', 'Dana', 'Dates', 'manager'), person(t, 'au', 'Axel', 'Author', 'author')], ...sections(app)});
    const s = await app.api.createSubmission({context: t, submitter: `${t}au`, tag: `${t}s`, title: `K1 dates ${t}`}); const id = s.submissionId; const o = {};
    const openForm = async (ctx) => {
        await page.goto(app.url(`/index.php/${ctx}/en/management/settings/website`)); await idle(page); await page.locator('#setup-button').first().click(); await idle(page);
        await page.getByRole('tab', {name: 'Date & Time', exact: true}).first().click(); await idle(page); const f = page.locator('form').filter({hasText: 'Date (Short)'}).first(); await f.waitFor({timeout: 20000}); await sleep(500); return f;
    };
    const field = (f, name) => f.locator('fieldset.pkpFormField').filter({has: page.locator('legend').filter({hasText: new RegExp(`^\\s*${name.replace(/[()&]/g, '\\$&')}\\s*$`)})}).first();
    const readForm = async (f) => { const r = {}; for (const n of ['Date (Short)', 'Date & Time (Short)']) r[n] = await field(f, n).locator('input[type=radio]').evaluateAll((l) => l.map((e) => `${e.closest('label') ? e.closest('label').innerText.trim() : e.value}${e.checked ? ' [chosen]' : ''}`)); return r; };
    const readLog = async (name, add) => { await h.open(h.ed(t, id)); await h.openLog(); await h.tab(/^Notes$/); if (add) await h.addNote(add); const n = await h.notes(); await h.snap(`dates-${name}-notes`); await h.tab(/^History$/); const g = await h.grid(); await h.snap(`dates-${name}-history`); await h.closeLog(); return {notes: n.notes, dates: [...new Set(g.rows.map((r) => r.date))], rows: g.rows.length}; };
    const choose = async (short, shortCustom, dt, dtCustom, name) => {
        const f = await openForm(t); const a = field(f, 'Date (Short)'); const b = field(f, 'Date & Time (Short)');
        const set = async (x, v, custom) => { if (custom) { await x.locator('input[type=radio]').last().check(); await x.locator('input[type=text]').first().fill(custom); } else await x.locator(`input[type=radio][value="${v}"]`).check(); };
        if (short || shortCustom) await set(a, short, shortCustom); if (dt || dtCustom) await set(b, dt, dtCustom);
        const saved = waitForSave(page, '/contexts/', {method: 'PUT'}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const st = (await saved).status();
        await sleep(600); await h.snap(`dates-form-${name}`); return st;
    };
    await h.step('dates', async () => {
        await h.as('manager.maya', 'publicknowledge'); o.publicknowledge = await readForm(await openForm('publicknowledge')); await signOut(page);
        await h.as(`${t}mg`, t); o.form = await readForm(await openForm(t)); await h.snap('dates-form-default'); o.default = await readLog('default', 'At the default.');
        o.save1 = await choose('d.m.Y', null, null, null, 'short-only'); o.shortOnly = await readLog('short-only', 'Date (Short) changed.');
        o.save2 = await choose(null, null, null, 'd.m.Y H:i', 'datetime-custom'); o.dateTimeCustom = await readLog('datetime-custom', 'Date & Time (Short) changed.');
        o.save3 = await choose(null, 'j M y', null, null, 'short-custom'); o.shortCustom = await readLog('short-custom');
        h.fact('dates', o); await signOut(page);
    });
};

// ---------------------------------------------------------------------------------------------------------------------
P.anon = async (app, h, page) => {
    if (app.name === 'ops') return;
    const {ReviewWizardPage} = require(pages('ReviewerPages.js')); const {ReadReviewWindow} = require(pages('ReadReviewPages.js'));
    const R = require(path.resolve(__dirname, '../../../../../apps/omp/playwright/pages/ReviewerAssignmentPages.js'));
    for (const mode of (process.env.MODES || 'doubleAnonymous,anonymous,open').split(',')) await h.step(mode, async () => {
        const t = tag(`u38k1${mode.slice(0, 2)}`); const o = {}; const u = (k) => `${t}${k}`;
        const names = {r1: 'Rhea Done', r2: 'Rob Accepted', r3: 'Ray Declined', r4: 'Ruth Invited', r5: 'Rolf Invited'};
        await app.api.createContext({tag: t, review: {defaultReviewMode: mode}, users: [person(t, 'ae', 'Erin', 'Authoreditor', 'author', 'sectionEditor'), person(t, 'me', 'Mel', 'Authoreditor', 'author', 'editor'), person(t, 'mg', 'Milo', 'Manager', 'manager'), person(t, 'se', 'Sean', 'Section', 'sectionEditor'),
            ...Object.entries(names).map(([k, n]) => person(t, k, ...n.split(' '), 'externalReviewer'))]});
        const s = await app.api.createSubmission({context: t, submitter: u('ae'), tag: `${t}s`, title: `K1 ${mode} ${t}`, decisions: [toReview(app)], participants: [{username: u('ae'), role: 'sectionEditor'}, {username: u('se'), role: 'sectionEditor'}],
            reviewRounds: [{files: [{file: 'article.pdf'}], reviewers: [{username: u('r1'), status: 'completed'}, {username: u('r2'), status: 'accepted'}, {username: u('r3'), status: 'declined'}, {username: u('r4'), status: 'invited'}, {username: u('r5'), status: 'invited'}]}]});
        const id = s.submissionId;
        // r2 attaches two files on step 3; the review itself stays unsent.
        await h.step(`${mode} reviewer files`, async () => {
            await h.as(u('r2'), t); const wz = new ReviewWizardPage(page, t); await wz.goto(id); await wz.accept(); await wz.continueToStep3(); await wz.expectReviewerFilesSettled();
            for (const f of ['not-an-image.txt', 'notes.md']) { await wz.uploadFileLink.click(); await h.wizard(fixture(app, f)); }
            await h.snap(`anon-${mode}-reviewer-files`); o.files = (await wz.reviewerFileRows().allInnerTexts()).map((x) => flat(x, 80));
            await signOut(page);
        });
        // The manager's acts on the round.
        await h.as(u('mg'), t); const dlg = page.getByRole('dialog').first(); const row = (k) => page.locator('[data-cy="reviewer-manager"]').getByRole('row').filter({hasText: names[k]});
        const round = async () => { await h.open(h.ed(t, id)); await row('r1').waitFor({timeout: 30000}); await sleep(600); };
        await round(); o.rowsBefore = (await page.locator('[data-cy="reviewer-manager"]').getByRole('row').allInnerTexts()).map((x) => flat(x, 160));
        await h.step(`${mode} confirm and revert`, async () => { const w = new ReadReviewWindow(page); await w.openFromRow(row('r1')); await w.confirm(); await round(); o.rowConfirmed = flat(await row('r1').innerText(), 160); await R.revertDecision(page, row('r1')); await sleep(900); await idle(page); o.rowReverted = flat(await row('r1').innerText(), 160); await h.snap(`anon-${mode}-reverted`); });
        await h.step(`${mode} resend`, async () => { await round(); await R.resendReviewRequest(page, row('r3')); });
        await h.step(`${mode} unassign`, async () => { await round(); await R.unassignReviewer(page, row('r4')); });
        await h.step(`${mode} cancel and reinstate`, async () => {
            await round(); await R.cancelReviewer(page, row('r2')); await round();
            const m = await R.openRowMenu(page, row('r2')); await m.getByRole('menuitem', {name: 'Reinstate Reviewer', exact: true}).click();
            const f = page.locator('form#reinstateReviewerForm').last(); await f.getByRole('button', {name: 'Reinstate Reviewer', exact: true}).waitFor({timeout: 30000}); await idle(page); await sleep(1200); await f.getByRole('button', {name: 'Reinstate Reviewer', exact: true}).click(); await f.waitFor({state: 'hidden', timeout: 30000}); await idle(page);
        });
        await round(); o.rowsAfter = (await page.locator('[data-cy="reviewer-manager"]').getByRole('row').allInnerTexts()).map((x) => flat(x, 160));
        const read = async (who) => {
            await h.open(h.ed(t, id)); const r = {header: await h.buttons()}; await h.openLog(); const g = await h.grid();
            // Rule 9's lines: the review event lines and the file lines.
            const keep = (x) => /has been assigned to review|has accepted|has declined|has been accepted|has been declined|as unconsidered|has been cleared|reinitiated|Resent the request|was uploaded for file|The metadata for file|has confirmed a review/.test(x.event) && !/^An email/.test(x.event);
            r.lines = h.lines({rows: g.rows.filter(keep)}); if (who === 'mg') { r.all = h.lines(g); await h.snap(`anon-${mode}-mg-history`); }
            r.strips = {}; for (let i = 0; i < g.rows.length; i++) if (g.rows[i].arrow && keep(g.rows[i])) r.strips[`${i} ${g.rows[i].event}`] = await h.links(await h.strip(i));
            await h.closeLog(); return r;
        };
        o.mg = await read('mg'); await signOut(page);
        await h.as(u('ae'), t); o.ae = await read('ae'); await signOut(page);
        await h.as(u('se'), t); o.seSame = JSON.stringify([...(await read('se')).lines].sort()) === JSON.stringify([...o.mg.lines].sort()); await signOut(page);
        // A manager-level reader (Editor) who submitted and is assigned as Editor too; one who is the author alone.
        if (mode === 'doubleAnonymous') await h.step('manager-level author', async () => {
            for (const [n, participants] of [['editor and author', [{username: u('me'), role: 'editor'}]], ['author alone', []]]) {
                const x = await app.api.createSubmission({context: t, submitter: u('me'), tag: `${t}${n.replace(/ /g, '')}`, title: `K1 ${n} ${t}`, decisions: [toReview(app)], participants, reviewRounds: [{reviewers: [{username: u('r5'), status: 'accepted'}]}]});
                await h.as(u('me'), t); await h.open(h.ed(t, x.submissionId)); const y = {header: await h.buttons(), windows: await h.windowsOpen()}; await h.snap(`anon-me-${n.replace(/ /g, '-')}`);
                const ok = page.locator('[role="dialog"]:visible').getByRole('button', {name: 'OK', exact: true}); if (await ok.count()) { await ok.first().click(); await sleep(700); y.headerAfterOk = await h.buttons(); }
                if (await h.logButton().count()) { await h.openLog(); y.lines = h.lines(await h.grid()).filter((l) => /has been assigned to review|has accepted/.test(l) && !/An email/.test(l)); await h.closeLog(); }
                h.fact(`manager-level: ${n}`, y); await signOut(page);
            }
        });
        h.fact(mode, o);
    });
};

// ---------------------------------------------------------------------------------------------------------------------
P.own = async (app, h, page) => {
    const ops = app.name === 'ops'; const t = tag('u38k1o'); const assistant = ops ? 'editorialBoardMember' : 'layoutEditor';
    const levels = ops ? ['manager'] : ['manager', 'editor'];
    await app.api.createContext({tag: t, users: [person(t, 'au', 'Ava', 'Author', 'author'), ...levels.map((l) => person(t, l.slice(0, 2), 'Una', l, l, 'author', assistant))], ...sections(app), ...boardStage(app)});
    for (const l of levels) for (const [k, submitter, participants] of [['its author', l, []], ['its assistant', 'author', [assistant]], ['nothing', 'author', []]]) await h.step(`${l} ${k}`, async () => {
        const me = `${t}${l.slice(0, 2)}`;
        const s = await app.api.createSubmission({context: t, submitter: submitter === l ? me : `${t}au`, tag: `${t}${l.slice(0, 2)}${k.slice(-5).replace(/ /g, '')}`, title: `K1 ${l} ${k} ${t}`, participants: participants.map((role) => ({username: me, role})), ...(ops ? {} : {decisions: ['skipExternalReview', 'sendToProduction']})});
        await h.as(me, t); const o = {at: await h.open(h.ed(t, s.submissionId)), header: await h.buttons(), windows: await h.windowsOpen()}; await h.snap(`own-${l}-${k.replace(/ /g, '-')}`);
        const ok = page.locator('[role="dialog"]:visible').getByRole('button', {name: 'OK', exact: true}); if (await ok.count()) { await ok.first().click(); await sleep(700); o.headerAfterOk = await h.buttons(); await h.snap(`own-${l}-${k.replace(/ /g, '-')}-after-ok`); }
        if (await h.logButton().count()) { await h.openLog(); o.lines = h.lines(await h.grid()).length; await h.closeLog(); }
        h.fact(`${l} ${k}`, o); await signOut(page);
    });
};

// ---------------------------------------------------------------------------------------------------------------------
P.neigh = async (app, h, page) => {
    const ops = app.name === 'ops'; const t = tag('u38k1n'); const u = (k) => `${t}${k}`; const o = {};
    await app.api.createContext({tag: t, users: [person(t, 'mg', 'Mona', 'Manager', 'manager'), person(t, 'se', 'Sean', 'Section', 'sectionEditor'), person(t, 'au', 'Ava', 'Author', 'author'), ...(ops ? [] : [person(t, 'rv', 'Rex', 'Reviewer', 'externalReviewer')])], ...sections(app)});
    const s = await app.api.createSubmission({context: t, submitter: u('au'), tag: `${t}s`, title: `K1 neighbours ${t}`, participants: [{username: u('se'), role: 'sectionEditor'}],
        ...(ops ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}], decisions: [toReview(app)], reviewRounds: [{reviewers: [{username: u('rv'), status: 'accepted'}]}]})});
    const id = s.submissionId; const T = require(pages('TasksDiscussionsPages.js'));
    const letter = async (since, subject) => { const m = await app.mail.find({to: `${u('au')}@mail.test`, since, subject}); const f = await app.mail.fullMessage(m.ID).catch(() => null); return {subject: m.Subject, text: f ? (f.Text || f.text) : null, html: f ? (f.HTML || f.html) : null}; };
    const words = (x) => (x || '').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim();
    await h.as(u('mg'), t);
    // A discussion with the Author and a file attached: what its window offers; what the log lists.
    await h.step('discussion', async () => {
        await h.open(h.ed(t, id)); const link = page.locator('[role="dialog"]').getByRole('link', {name: 'Add discussion', exact: true}).filter({visible: true}).first(); await link.waitFor({timeout: 30000}); await link.click();
        const f = new T.DiscussionForm(page, {isNew: true}); await f.expectOpen(); const people = await f.participantLabels().allInnerTexts?.() || []; o.people = people.map((x) => flat(x, 60));
        const f0 = page.locator('form#queryForm:visible').last(); for (const n of ['Ava Author']) await f0.locator('label').filter({hasText: n}).first().click();
        await f.subject().fill('About the figures'); await f.message.type('Please send larger figures.'); await f.files.upload({name: 'figures.txt', mimeType: 'text/plain', buffer: Buffer.from('Figures.')}, 'figures.txt'); await h.snap('neigh-discussion-form');
        const since = new Date(Date.now() - 1500); await f.okButton().click(); await f0.waitFor({state: 'hidden', timeout: 30000}).catch(() => {}); await idle(page); await sleep(1500);
        const mail = await letter(since).catch((e) => ({error: String(e.message).slice(0, 200)}));
        await h.open(h.ed(t, id)); await page.locator('[role="dialog"]').getByRole('link', {name: 'About the figures', exact: true}).filter({visible: true}).first().click(); await sleep(1500); await idle(page);
        const w = page.locator('[role="dialog"]:visible').last(); o.window = {text: flat(await w.innerText(), 700), tabs: await w.getByRole('tab').allInnerTexts(), controls: (await w.locator('a:visible, button:visible').allInnerTexts()).map((x) => x.trim()).filter(Boolean), history: await w.getByText(/^\s*History\s*$/).count()}; await h.snap('neigh-discussion-window');
        await h.open(h.ed(t, id)); await h.openLog(); const g = await h.grid(); o.lines = h.lines(g).slice(0, 6); await h.snap('neigh-log-after-discussion'); const i = g.rows.findIndex((r) => /An email has been sent/.test(r.event)); const v = await h.viewEmail(i, 'neigh-view-email-discussion'); o.viewEmail = v.text; await h.closeLog();
        o.mail = {subject: mail.subject, words: words(mail.html || mail.text).slice(0, 1500), error: mail.error, same: words(v.text).includes(words(mail.html || mail.text).slice(0, 60))};
    });
    h.fact('discussion', o);
    // A file's own window (on a preprint server a galley's).
    await h.step('file window', async () => {
        const f = {};
        if (!ops) { await h.open(h.ed(t, id, 'workflow_1')); const r = page.locator('[role="dialog"]').getByRole('row').filter({hasText: 'article.pdf'}).first(); await r.waitFor({timeout: 30000}); await r.getByRole('button', {name: /More Actions/}).click(); }
        else { await h.open(h.ed(t, id)); await page.locator('[role="dialog"] nav a').filter({hasText: /^\s*Galleys\s*$/}).first().click(); await idle(page); await sleep(1200); await page.locator('[data-cy="galley-manager"] tbody tr').first().locator('button').last().click(); }
        await sleep(400); f.menu = (await page.getByRole('menuitem').allInnerTexts()).map((x) => x.trim()); const mi = page.getByRole('menuitem', {name: 'More Information', exact: true});
        if (await mi.count()) {
            await mi.click(); const w = page.locator('[role="dialog"]:visible').filter({hasText: 'Information Center'}).last(); await w.waitFor({timeout: 30000}); await w.locator('tr.gridRow').first().waitFor({timeout: 30000}); await idle(page);
            f.title = (await w.locator('h1, h2').first().innerText()).trim(); f.tabs = (await w.locator('.pkp_controllers_informationCenter > ul > li').allInnerTexts()).map((x) => x.trim()); f.lines = (await w.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 200)); await h.snap('neigh-file-window');
            await w.locator('.pkp_controllers_informationCenter > ul > li > a').filter({hasText: /^Notes$/}).click(); await w.locator('textarea[name="newNote"]').waitFor({timeout: 20000}); await idle(page); await w.locator('textarea[name="newNote"]').fill('A remark on the file.'); await w.locator('#newNoteForm button').last().click(); await idle(page); await sleep(1200); f.notes = (await w.locator('.note').allInnerTexts()).map((x) => flat(x, 120)); await h.snap('neigh-file-window-notes');
        }
        await h.open(h.ed(t, id)); await h.openLog(); f.ownTop = h.lines(await h.grid()).slice(0, 2); await h.tab(/^Notes$/); f.ownNotes = await h.notes(); await h.snap('neigh-own-notes'); await h.closeLog(); h.fact('file window', f);
    });
    // The Author before any decision; a decision with its email; the log's line and "View Email"; the Author after.
    const author = async (name) => { await h.as(u('au'), t); await h.open(h.au(t, id)); const r = {header: await h.buttons(), menu: await h.menu()}; const views = {};
        for (const label of [...new Set(r.menu)].filter((x) => x && !/^(Workflow|Publication|Preprint|((Internal|External) )?Review)$/.test(x))) { await page.locator('[role="dialog"] nav a').filter({hasText: new RegExp(`^\\s*${label.replace(/[.*+?^${}()|[\]\\&]/g, '\\$&')}\\s*$`)}).filter({visible: true}).first().click().catch(() => {}); await idle(page); await sleep(1000); const s0 = await h.snap(`neigh-author-${name}-${label}`); const x = s0.text.dialog || ''; views[label] = {notifications: /Notifications/i.test(x) ? flat(x.split(/Notifications/i)[1], 300) : null, declined: /has been declined|submission declined/i.test(x) ? flat(x.match(/.{0,80}(has been declined|submission declined).{0,80}/is)[0], 200) : null, log: LOG.test(x)}; }
        r.views = views; await signOut(page); return r; };
    await signOut(page); await h.step('author before', async () => h.fact('author before', await author('before')));
    await h.step('decision', async () => {
        const d = {}; await h.as(u('mg'), t); await h.open(h.ed(t, id, ops ? 'workflow_5' : null));
        await page.locator('[role="dialog"]').getByRole('button', {name: ops ? 'Decline Submission' : 'Request Revisions', exact: true}).first().click();
        if (!ops) { const w = page.getByRole('dialog', {name: 'Request Revisions', exact: true}).last(); await w.getByRole('button', {name: 'Next', exact: true}).click(); }
        const since = new Date(Date.now() - 1500);
        for (let i = 0; i < 6; i++) { await page.getByRole('button', {name: /^(Continue|Record Decision)$/}).first().waitFor({timeout: 30000}); await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: 30000}).catch(() => {}); await idle(page); await sleep(800); const rec = page.getByRole('button', {name: 'Record Decision', exact: true}); if (await rec.isVisible()) { await h.snap('neigh-decision-compose'); await rec.click(); break; } await page.getByRole('button', {name: 'Continue', exact: true}).click(); }
        await page.getByRole('link', {name: 'View Submission'}).first().waitFor({timeout: 45000});
        const mail = await letter(since); await h.open(h.ed(t, id, ops ? 'workflow_5' : null)); await h.openLog(); const g = await h.grid(); d.lines = h.lines(g).slice(0, 4); await h.snap('neigh-log-after-decision');
        const v = await h.viewEmail(g.rows.findIndex((r) => /An email has been sent: Your submission/.test(r.event)), 'neigh-view-email-decision'); await h.closeLog();
        d.viewEmail = v.text; d.mailSubject = mail.subject; d.mailWords = words(mail.html || mail.text); d.viewWords = words(v.text); const m0 = d.mailWords; d.bodyInView = d.viewWords.includes(m0) || {firstDifference: [...m0].findIndex((c, i) => !d.viewWords.includes(m0.slice(0, i + 1)))};
        h.fact('decision', d); await signOut(page);
    });
    await h.step('author after', async () => h.fact('author after', await author('after')));
};

// ---------------------------------------------------------------------------------------------------------------------
forEachApp(async (app) => {
    for (const part of PARTS) {
        const {page, close} = await launch(app); const h = helpers(app, page, part);
        try { await P[part](app, h, page); } catch (e) { h.fact('PART FAILED', String(e.stack || e).split('\n').slice(0, 4).join(' | ').slice(0, 900)); await h.snap(`${part}-part-failed`).catch(() => {}); } finally { h.facts.dialogs = h.dialogs; record(`facts-${part}`, h.facts); await close(); }
    }
    if (process.env.PROBE_RUN === 's1' && app.name === 'ojs') {
        note('K1: the upload wizard runs in any language by its parts: #continueButton, select[id^="genreId"], select[id^="revisedFileId"], the selected tab\'s leading number.');
    }
});
