// U36 "Submission files" on stable-3_5_0: claim check chunk K4, "More Information" with "History" and "Notes", the
// "Upload/Select Files" window, the older file lists in other windows. Spec: lines/stable-3_5_0/docs/specs/U36-submission-files.md:
// Actors' "More Information" row; the "Add Note" field; Rules 13 to 16; register A3, A4, A10, A17 to A20, A27, A32; the notes
// v6, v15 (and v4's and v8's halves on this window).
//
// Run (the version's fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U36-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U36-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 [PART=hist,notes] \
//       bin/app-lock.sh shared <app> -- node bin/probe.js <ojs|omp|ops> \
//       lines/stable-3_5_0/shared/playwright/checks/U36-stable-3_5_0/K4/k4.js
//   then PROBE_RUN=s2 (an independent run: `seed` makes its own scratch journal, press or server).
//
// PART (comma list, default all, in this order; every part after `seed` reads outFile('state-<app>.json') of the same PROBE_RUN;
// each is driven once per seed, since each changes its own submissions):
//   seed    the scratch context, accounts and submissions
//   info    {OJS OMP} "More Information" of every list as every role: questions, "History", a note added, whose notes "Delete" shows on
//   hist    "History" after an upload, a rename, two revisions, a note: every row, every "Download" and what it holds; a copy
//   dl      the script error after "Download"s in "History" and the window closed: one or two, at once or later
//   prior   "Show events from prior versions" on a file and on a copy, by role
//   notes   the "Notes" tab: none, one, empty, long; "Delete" and its question; "Earlier Revision Notes"; "Activity Log" › "Notes"
//   long    a note long enough to be folded: "Read More", before and after the press
//   leave   text typed and not added: the tab switch, "Close", Escape, a press beside, with the caret in the box and out of it
//   win     {OJS OMP} "Upload/Select Files" by role: headings, links, a file copied, one uploaded, the ways out
//   other   {OJS OMP} the window's rows of its own stage and of another: name, "More Information", "Edit", "Delete", by role
//   old     the older file lists: rows, headings, "Search" with a part of a name, other letter case, "zzzz", nothing
//   dates   {OJS OMP} a file uploaded one day and changed on another: both kinds of list
//   colour  the date's colour in an older list by the file's age: 0, 7, 8, 28, 29 and 60 days
//   zoneread {OJS OMP} the editor's "Reviewer Files" of the review `old` submitted, on the same three servers
//   zone    the older lists on servers of the script's own in UTC, America/Vancouver and Pacific/Auckland (ZONES=utc,west,east)
//
// Outputs in .reports/<feature>/<agent>/: facts-<part>-<run>-<app>.json (every read by step), <label>-<run>-<app>.json and .png
// (screen()), the kit's run record. No assertions; a step that stopped has a "FAILED …" key. It reads lib.js here and
// ../K1/lib.js; no other script or file is needed.
const fs = require('fs');
const {forEachApp, launch, signIn, idle, tag, outFile, loc, sql, ownServer} = require('../../../probe');
const kit = require('./lib.js');

const ALL = ['seed', 'info', 'hist', 'dl', 'prior', 'notes', 'long', 'leave', 'win', 'other', 'old', 'dates', 'colour', 'zoneread', 'zone'];
const PARTS = process.env.PART && process.env.PART !== 'all' ? process.env.PART.split(',') : ALL;
const SUB = 'Submission Files', FFR = 'Files for Review', REV = 'Revisions Uploaded', DRAFT = 'Draft Files', COPY = 'Copyedited Files', PROD = 'Production Ready Files';
const DAY = '2026-12-10', EARLIER = '2026-12-05', HOURS = ['00:30', '09:00', '12:30', '13:30', '16:30', '17:30', '23:30'];

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const K = kit(app); const {flat, whole, fact, step, snap, settle, open, ed, mine, as, read} = K;
    const on = (p) => PARTS.includes(p) && !(isOPS && ['info', 'win', 'other', 'dates'].includes(p));
    const part = async (p, fn) => { if (on(p)) await K.part(p, fn); };
    const stateFile = outFile(`state-${app.name}.json`);
    let S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : null;
    const save = () => fs.writeFileSync(stateFile, JSON.stringify(S, null, 2));
    const P = isOPS ? null : require(`${K.LINE}/apps/ojs/playwright/pages/ReviewStagePages.js`);

    // ================================================================================================ seed
    if (on('seed') && !S) {
        const t = tag('u36vk4');
        const who = isOPS
            ? [['mgr', 'Mira', 'Manager', 'manager'], ['mod', 'Mo', 'Moderator', 'sectionEditor'], ['au', 'Ava', 'Author', 'author']]
            : [['mgr', 'Mira', 'Manager', 'manager'], ['ed', 'Edda', 'Editor', 'editor'], ['pe', 'Pat', 'Freeproduction', 'productionEditor'], ['pe2', 'Per', 'Production', 'productionEditor'], ['se', 'Sid', 'Section', 'sectionEditor'],
                ...(isOJS ? [['ge', 'Gus', 'Guest', 'guestEditor']] : []), ['fu', 'Fay', 'Funding', 'funding'], ['ce', 'Cora', 'Copyeditor', 'copyeditor'], ['mk', 'Mark', 'Marketing', 'marketing'],
                ['de', 'Dee', 'Designer', 'designer'], ['ix', 'Ida', 'Indexer', 'indexer'], ['le', 'Leo', 'Layout', 'layoutEditor'], ['pr', 'Pia', 'Proof', 'proofreader'], ['au', 'Ava', 'Author', 'author'], ['rv', 'Rowan', 'Reviewer', 'externalReviewer'], ['r2', 'Rita', 'Second', 'externalReviewer'],
                ['r3', 'Uma', 'Utc', 'externalReviewer'], ['r4', 'Wes', 'West', 'externalReviewer'], ['r5', 'Eve', 'East', 'externalReviewer']];
        const ctx = await app.api.createContext({tag: t, context: {name: `U36 K4 ${t}`, acronym: 'KFOUR', contactName: 'K4 Contact', contactEmail: `${t}contact@mail.test`}, users: who.map(([k, givenName, familyName, role]) => ({username: `${t}${k}`, givenName, familyName, roles: [role]})), ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {})});
        S = {tag: t, path: ctx.path || t, id: ctx.contextId, users: Object.fromEntries(who.map(([k]) => [k, `${t}${k}`])), names: Object.fromEntries(who.map(([k, g, f]) => [k, `${g} ${f}`])), subs: {}};
        // The seed dates each role in UTC: on a server west of it the roles would start hours from now.
        sql(app, `update user_user_groups set date_start = now() - interval '2 days' where user_id in (select user_id from users where username like '${t}%')`);
        const u = S.users, role = Object.fromEntries(who.map(([k, , , r]) => [k, r])), p = (k) => ({username: u[k], role: role[k]});
        const sub = async (k, spec) => { try { const r = await app.api.createSubmission({tag: `${t}${k}`, context: S.path, submitter: u.au, title: `${k} paper ${t}`, ...spec}); S.subs[k] = {id: r.submissionId, pub: r.publicationId, rounds: r.reviewRounds || [], path: S.path}; } catch (e) { S.subs[k] = {error: String(e.message).slice(0, 700)}; console.log(`[seed ${k} FAILED]`, S.subs[k].error); } save(); };
        if (isOPS) for (const k of ['H', 'N', 'O', 'Z']) await sub(k, {participants: [p('mod')], galleys: [{label: 'HTML', file: 'preprint.html'}]});
        else {
            const team = [...(isOJS ? [p('ge')] : []), ...['se', 'fu', 'ce', 'mk', 'de', 'ix', 'le', 'pr', 'pe2'].map(p)]; const pdf = {file: 'article.pdf'}, md = {file: 'notes.md'};
            const ext = isOMP ? ['skipInternalReview'] : ['sendExternalReview'], both = isOMP ? ['sendInternalReview', 'sendExternalReview'] : ext; const rounds = (files) => (isOMP ? [{stage: 'internal', files}, {stage: 'external', files}] : [{files}]);
            const full = {decisions: [...both, 'accept', 'sendToProduction'], files: [pdf, md, {...pdf, list: 'productionReady'}], reviewRounds: rounds([pdf, md]), participants: team};
            await sub('T', full); await sub('W', full); await sub('X', full);
            for (const k of ['H', 'D', 'N', 'L']) await sub(k, {files: k === 'H' ? [] : [pdf, md], participants: [p('se'), p('fu')]});
            await sub('C', {decisions: [...ext, 'accept'], files: [pdf, md], reviewRounds: [{files: [pdf]}], participants: [p('se'), p('ce')]});
            await sub('R', {decisions: ext, files: [{file: 'article.html'}], reviewRounds: [{files: [pdf, md], reviewers: [{username: u.rv, status: 'accepted'}]}], participants: [p('se'), p('fu')]});
            if (isOMP) await sub('RI', {decisions: ['sendInternalReview'], files: [pdf], reviewRounds: [{stage: 'internal', files: [pdf, md]}], participants: [p('se')]});
            await sub('Z', {decisions: ext, files: [{file: 'article.html'}], reviewRounds: [{files: HOURS.map(() => pdf), reviewers: [{username: u.rv, status: 'accepted'}, {username: u.r2, status: 'accepted'}]}], participants: [p('se')]});
            if (isOJS) await sub('G', {decisions: ['skipExternalReview', 'sendToProduction'], participants: [p('se'), p('le')], galleys: [{label: 'HTML', file: 'article.html'}]});
        }
        save(); console.log(`[seed ${app.name}]`, JSON.stringify(Object.fromEntries(Object.entries(S.subs).map(([k, v]) => [k, v.error ? 'FAILED' : v.id]))));
    }
    if (!S) { console.log('no state: run PART=seed first under this PROBE_RUN'); return; }
    K.S = S; const sub = S.subs, u = S.users;
    const stages = (s) => [['Submission', 'workflow_1'], ...(isOMP ? [['Internal Review', K.roundKey(s, -1, 2)]] : []), ['Review', K.roundKey(s)], ['Copyediting', 'workflow_4'], ['Production', 'workflow_5']];
    const listNames = (r) => Object.keys(r.lists).filter((l) => !/Discussions|^Reviewers/.test(l));
    const fileOf = (r, list) => ((K.rowsOf(r, list) || [])[0] || '').split(' | ')[1];
    // On a preprint server the window is reached from a file of an HTML galley's "Dependent Files".
    const depInfo = async (page, s, name, label) => { await K.galleys(page, s, 'HTML'); await K.strip(page, K.depRow(page, name), 'More Information'); return K.infoIn(page, label); };

    // ================================================================================================ info
    await part('info', async (page) => {
        await step('fill', async () => { await as(page, 'mgr'); for (const [n, key] of stages(sub.T)) { if (/Review/.test(n)) { await open(page, ed(sub.T.id, key)); await K.upload(page, REV, 'revised.pdf'); } } for (const [list, n] of [[DRAFT, 'draft.pdf'], [COPY, 'copyed.pdf']]) { await open(page, ed(sub.T.id, 'workflow_4')); await K.put(page, list, n); } });
        for (const k of ['admin', 'mgr', 'ed', 'pe', 'pe2', 'se', ...(isOJS ? ['ge'] : []), 'fu', 'ce', 'mk', 'de', 'ix', 'le', 'pr']) await step(`info ${k}`, async () => {
            await as(page, k); const out = {}; let first = true;
            for (const [n, key] of stages(sub.T)) {
                const r = await open(page, ed(sub.T.id, key));
                for (const list of listNames(r)) {
                    await open(page, ed(sub.T.id, key)); const name = fileOf(r, list); if (!name) { out[`${n}, ${list}`] = 'no file'; continue; } K.taken(page);
                    const i = await K.infoOpen(page, list, name, first ? `info-${k}` : null); const h = K.taken(page); const o = {menu: i.items.join(), title: i.title, tabs: i.tabs.join(), history: i.loading ? 'Loading' : (i.rows || []).length ? `${i.rows.length} rows` : 'no rows', search: i.search, box: i.box, said: h.said, sent: h.sent};
                    let t = await K.tab(page, 'Notes'); if (first) { t = await K.addNote(page, `Note of ${k}`); o.notices = t.notices; await snap(page, `info-${k}-notes`); } o.notes = (t.notes || []).map((x) => `${x.by}: ${x.text}${x.del ? ` [${x.del}]` : ''}`); o.saidInNotes = K.taken(page).said;
                    if (first) { const back = await K.tab(page, 'History'); o.backToHistory = {rows: back.rows, loading: back.loading, said: K.taken(page).said}; }
                    o.left = await K.shut(page); o.after = K.taken(page); out[`${n}, ${list}`] = o; first = false;
                }
            }
            fact(k, out);
        });
        await step('delete by role', async () => {
            // one note each on the same file, then each role that sees "Delete" takes away somebody else's
            const out = {}; const at = async (k) => { await as(page, k); await open(page, ed(sub.T.id, 'workflow_5')); await K.infoOpen(page, PROD, 'article.pdf'); return K.tab(page, 'Notes'); };
            for (const k of ['mgr', 'ed', 'pe2', 'se', ...(isOJS ? ['ge'] : []), 'admin', 'pe']) { let t = await at('le'); t = await K.addNote(page, `Layout for ${k}`); out[`the Layout Editor on ${k}'s turn`] = t.notes.map((x) => `${x.by}: ${x.text}${x.del ? ` [${x.del}]` : ''}`); t = await at(k); const n = K.infoWin(page).locator('.pkp_notes_list .note').filter({hasText: `Layout for ${k}`}).first(); await n.getByRole('button', {name: 'Delete', exact: true}).click(); await settle(page, 700); const q = K.top(page); const text = flat(await q.innerText(), 200); await q.getByRole('button', {name: 'OK', exact: true}).click(); await page.waitForTimeout(800); const notices = await K.notices(page); await settle(page, 700); out[k] = {question: text, notices, left: (await K.infoRead(page)).notes.map((x) => `${x.by}: ${x.text}`)}; }
            fact('somebody else\'s note deleted', out);
        });
        await step('author', async () => { await as(page, 'au'); const out = {}; for (const [n, key] of stages(sub.T)) { const r = await open(page, mine(sub.T.id, key), {label: `info-au-${n.replace(' ', '-')}`}); out[n] = {lists: listNames(r), menus: await K.menus(page, r)}; } fact('au', out); });
    });

    // ================================================================================================ hist
    await part('hist', async (page) => {
        const H = sub.H; const facts = {}; const keep = (k, v) => { facts[k] = v; fact(k, v); };
        if (isOPS) {
            for (const [k, first] of [['mgr', 'first.png']]) {
                await as(page, k); const at = (n, label) => depInfo(page, H, n, label);
                await step('upload', async () => { await K.galleys(page, H, 'HTML'); await K.depUpload(page, first); const i = await at(first, 'hist-ops-upload'); keep('uploaded first.png', {i, files: await K.historyFiles(page)}); });
                await step('rename', async () => { await K.galleys(page, H, 'HTML'); const links = await K.strip(page, K.depRow(page, first), 'Edit'); const w = K.top(page); await w.locator('input[name^="name"]:visible').first().fill('Second name'); await page.keyboard.press('Tab'); await w.getByRole('button', {name: 'Save', exact: true}).click(); await settle(page, 1500); keep('renamed "Second name"', {links, ...(await at('Second name', 'hist-ops-rename'))}); });
                await step('revise', async () => { await K.galleys(page, H, 'HTML'); const w = await K.depUpload(page, 'third.png', {revise: 'Second name'}); keep('revised with third.png', {wizard: w.reviseList, grid: await K.grid(K.dep(page))}); const i = await at('third.png', 'hist-ops-revise'); keep('its History', {i, files: await K.historyFiles(page)}); });
                await step('mod', async () => { await as(page, 'mod'); keep('the Moderator', await at('third.png', 'hist-ops-mod')); });
            }
            return;
        }
        await as(page, 'mgr'); const at = () => open(page, ed(H.id, 'workflow_1')); const see = async (name, label) => { await at(); const i = await K.infoOpen(page, SUB, name, label); return i; };
        await step('upload', async () => { await at(); await K.upload(page, SUB, 'first.pdf'); const i = await see('first.pdf', 'hist-1-upload'); fact('uploaded first.pdf', {i, files: await K.historyFiles(page)}); await K.shut(page); });
        await step('rename', async () => { await at(); const e = await K.edit(page, SUB, 'first.pdf'); await e.box.fill('Second name'); await page.keyboard.press('Tab'); await e.d.getByRole('button', {name: 'Save', exact: true}).click(); await settle(page, 1200); const i = await see('Second name', 'hist-2-rename'); fact('renamed "Second name"', i); await K.shut(page); });
        await step('revise', async () => { await at(); await K.upload(page, SUB, 'third.pdf', {revise: 'Second name'}); const i = await see('third.pdf', 'hist-3-revise'); fact('revised with third.pdf', {i, files: await K.historyFiles(page)}); await K.shut(page); });
        await step('revise again by the Section Editor', async () => { await as(page, 'se'); await at(); await K.upload(page, SUB, 'fourth.pdf', {revise: 'third.pdf', rename: 'Named on step 2'}); const i = await see('Named on step 2', 'hist-4-revise'); fact('revised with fourth.pdf, named "Named on step 2" on the second step, by the Section Editor', {i, files: await K.historyFiles(page)}); await K.shut(page); await at(); fact('the name in the list, pressed', await K.fetched(page, () => K.row(page, SUB, 'Named on step 2').locator('a').first().click())); });
        await step('note', async () => { await as(page, 'mgr'); await see('Named on step 2'); await K.tab(page, 'Notes'); await K.addNote(page, 'Stays in History'); const a = await K.tab(page, 'History'); await K.tab(page, 'Notes'); await K.infoWin(page).getByRole('button', {name: 'Delete', exact: true}).first().click(); await settle(page, 700); await K.top(page).getByRole('button', {name: 'OK', exact: true}).click(); await settle(page, 1200); const b = await K.tab(page, 'History'); await snap(page, 'hist-5-note'); fact('a note posted, then deleted', {posted: a.rows, deleted: b.rows}); await K.shut(page); const c = await see('Named on step 2'); fact('the same, opened again', c.rows); });
        await step('fresh upload named on step 2', async () => { await at(); await K.upload(page, SUB, 'raw.pdf', {rename: 'Named at once'}); const i = await see('Named at once', 'hist-6-named'); fact('uploaded raw.pdf, named "Named at once" on the second step', {i, files: await K.historyFiles(page)}); });
        await step('locators', async () => { await see('Named at once'); await loc(page, '"Information Center" window', page.getByRole('dialog', {name: 'Information Center: Named at once', exact: true})); await loc(page, 'a History row\'s arrow', K.infoWin(page).getByRole('link', {name: 'Settings', exact: true}).first()); await loc(page, 'History\'s "Search"', K.infoWin(page).locator('a.pkp_linkaction_search')); await K.shut(page); });
        await step('a copy', async () => { const C = sub.C; await open(page, ed(C.id, 'workflow_1')); await K.upload(page, SUB, 'later.pdf', {revise: 'article.pdf'}); await open(page, ed(C.id, 'workflow_1')); const src = await K.infoOpen(page, SUB, 'later.pdf'); await K.shut(page); await as(page, 'se'); await open(page, ed(C.id, 'workflow_4')); await K.copyInto(page, DRAFT, 'later.pdf'); await open(page, ed(C.id, 'workflow_4')); const i = await K.infoOpen(page, DRAFT, 'later.pdf', 'hist-7-copy'); fact('a copy made by the Section Editor of a file revised by the manager', {source: src.rows, copy: i.rows, files: await K.historyFiles(page), stored: K.filesOf(C.id)}); await K.shut(page); });
    });

    // ================================================================================================ dl
    await part('dl', async (page) => {
        const s = isOPS ? sub.N : sub.D; await as(page, 'mgr'); const name = isOPS ? 'dl2.png' : 'dl2.pdf';
        await step('fill', async () => { if (isOPS) { await K.galleys(page, s, 'HTML'); await K.depUpload(page, 'dl1.png'); await K.galleys(page, s, 'HTML'); await K.depUpload(page, name, {revise: 'dl1.png'}); } else { await open(page, ed(s.id, 'workflow_1')); await K.upload(page, SUB, name, {revise: 'article.pdf'}); } });
        const press = async (match) => { const r = K.infoWin(page).locator('tr.gridRow').filter({hasText: match}).first(); if (await r.locator('a.show_extras').count()) await r.locator('a.show_extras').click(); await page.waitForTimeout(400); const l = r.locator('xpath=following-sibling::tr[1]').locator('a:visible').filter({hasText: 'Download'}).first(); return K.fetched(page, () => l.click()); };
        const rev = 'A file revision', up = 'A file "';
        for (const [label, rows, gap, wait, way] of [
            ['no download, "Close"', [], 0, 0, 'Close'], ['one, "Close" at once', [rev], 0, 0, 'Close'], ['one, "Close" after five seconds', [rev], 0, 5000, 'Close'],
            ['two, the second at once, "Close" at once', [rev, up], 0, 0, 'Close'], ['the same again', [rev, up], 0, 0, 'Close'], ['two, the upload\'s first, "Close" at once', [up, rev], 0, 0, 'Close'], ['two, the second at once, "Close" after five seconds', [rev, up], 0, 5000, 'Close'],
            ['two, five seconds apart, "Close" after five seconds', [rev, up], 5000, 5000, 'Close'], ['one, the "Notes" tab at once', [rev], 0, 0, 'Notes'], ['two, nothing closed', [rev, up], 0, 8000, null]]) await step(label, async () => {
            if (isOPS) await depInfo(page, s, name); else { await open(page, ed(s.id, 'workflow_1')); await K.infoOpen(page, SUB, name); } K.taken(page); const files = [];
            for (const [i, m] of rows.entries()) { files.push(await press(m).catch((e) => flat(e.message, 200))); if (gap && i < rows.length - 1) await page.waitForTimeout(gap); }
            await page.waitForTimeout(wait); const before = page.errs.length; let left = null; if (way === 'Notes') left = (await K.tab(page, 'Notes')).tabs; else if (way) left = await K.shut(page, way);
            await page.waitForTimeout(5000); const t = K.taken(page); await snap(page, `dl-${label.replace(/\W+/g, '-')}`); fact(label, {files, errorsBeforeClosing: before, errors: t.errs, said: t.said, left, notices: await K.notices(page), sent: t.sent});
        });
    });

    // ================================================================================================ prior
    await part('prior', async (page) => {
        const tick = async (label) => {
            const before = await K.infoRead(page); const d = K.infoWin(page); const box = d.locator('input[name="allEvents"]').first(); await d.locator('a.pkp_linkaction_search').click(); await page.waitForTimeout(800); const opened = await K.infoRead(page); await snap(page, `${label}-open`); K.taken(page);
            await box.click({force: true}); await page.waitForTimeout(900); await settle(page, 900); const ticked = await K.infoRead(page); const sent = K.taken(page).sent; await snap(page, `${label}-ticked`);
            await d.locator('a.pkp_linkaction_search').click(); await page.waitForTimeout(800); const again = await K.infoRead(page); await box.click({force: true}); await page.waitForTimeout(900); await settle(page, 900); const un = await K.infoRead(page);
            return {before: {rows: before.rows, search: before.search, box: before.box}, opened: opened.box, ticked: {rows: ticked.rows, box: ticked.box, same: JSON.stringify(ticked.rows) === JSON.stringify(before.rows)}, sent, searchPressedAgain: again.box, unticked: {box: un.box, same: JSON.stringify(un.rows) === JSON.stringify(before.rows)}};
        };
        if (isOPS) { await step('fill', async () => { await as(page, 'mgr'); await K.galleys(page, sub.O, 'HTML'); await K.depUpload(page, 'prior.png'); }); for (const k of ['mgr', 'mod']) await step(`prior ${k}`, async () => { await as(page, k); await depInfo(page, sub.O, 'prior.png'); fact(k, await tick(`prior-${k}`)); }); return; }
        for (const k of ['mgr', 'se', 'ed', 'pe2', 'admin']) await step(`prior ${k}`, async () => {
            await as(page, k); const out = {}; await open(page, ed(sub.W.id, 'workflow_4')); if (!(K.rowsOf(await read(page), DRAFT) || []).some((x) => /article\.pdf/.test(x))) { await K.copyInto(page, DRAFT, 'article.pdf'); await open(page, ed(sub.W.id, 'workflow_4')); }
            await K.infoOpen(page, DRAFT, 'article.pdf'); out['a copy, "Draft Files"'] = await tick(`prior-${k}-copy`); await K.shut(page); if (k !== 'pe2') { await open(page, ed(sub.W.id, 'workflow_1')); await K.infoOpen(page, SUB, 'article.pdf'); out['its source, "Submission Files"'] = await tick(`prior-${k}-source`); await K.shut(page); } fact(k, out);
        });
    });

    // ================================================================================================ notes
    await part('notes', async (page) => {
        const N = sub.N; await as(page, 'mgr'); const since = new Date(); const file = isOPS ? 'notes.png' : 'article.pdf';
        const at = async (label) => { if (isOPS) await depInfo(page, N, file, label); else { await open(page, ed(N.id, 'workflow_1')); await K.infoOpen(page, SUB, file, label); } return K.tab(page, 'Notes'); };
        const brief = (t) => ({notes: t.notes, none: t.none, earlier: t.earlier, box: t.box2, notices: t.notices});
        const del = async (match, answer) => { const n = K.infoWin(page).locator('.pkp_notes_list .note').filter({hasText: match}).first(); await n.getByRole('button', {name: 'Delete', exact: true}).click(); await settle(page, 700); const q = K.top(page); const o = {title: flat(await q.locator('h1,h2').first().innerText().catch(() => null)), text: flat(await q.innerText(), 250), buttons: (await q.getByRole('button').allInnerTexts()).map((x) => flat(x))}; await snap(page, `notes-delete-${answer}`); if (answer === 'Escape') await page.keyboard.press('Escape'); else await q.getByRole('button', {name: answer, exact: true}).click(); await page.waitForTimeout(800); o.notices = await K.notices(page); await settle(page, 700); o.after = await K.infoWin(page).count() ? brief(await K.infoRead(page)) : 'the window is gone too'; return o; };
        await step('none, the empty box, one note', async () => {
            if (isOPS) { await K.galleys(page, N, 'HTML'); await K.depUpload(page, file); } const t = await at(); await snap(page, 'notes-none'); await loc(page, '"Add Note" box', K.infoWin(page).getByRole('textbox', {name: 'Add Note'})); await loc(page, '"Add Note" button', K.infoWin(page).getByRole('button', {name: 'Add Note', exact: true})); fact('no notes', {...brief(t), order: t.order});
            K.taken(page); const e = await K.addNote(page, ''); await snap(page, 'notes-empty'); fact('"Add Note" with the box empty', {...brief(e), sent: K.taken(page).sent}); const one = await K.addNote(page, 'First check'); await snap(page, 'notes-one'); fact('"First check"', brief(one)); await K.infoWin(page).locator('textarea:visible').first().fill('   '); const sp = await K.addNote(page, null); fact('a box with spaces alone', brief(sp)); const h = await K.tab(page, 'History'); fact('"History" after them', h.rows); await K.shut(page); const again = await at(); fact('opened again after a page load', brief(again));
        });
        await step('a long note', async () => { const t = await K.addNote(page, `Long note. ${'The tables need another look before the file goes on. '.repeat(20)}End of note.`); await snap(page, 'notes-long'); const n = K.infoWin(page).locator('.pkp_notes_list .note').filter({hasText: 'Long note.'}).first(); fact('a note of a thousand signs', {shown: flat(await n.locator('.message').innerText(), 1300).length, controls: (await n.locator('a:visible, button:visible').allInnerTexts()).map((x) => flat(x)), height: await n.evaluate((e) => Math.round(e.getBoundingClientRect().height)), notices: t.notices}); await K.infoWin(page).locator('textarea:visible').first().fill('Line one\nLine two'); const two = await K.addNote(page, null); fact('a note of two lines', two.notes.slice(-1)); });
        await step('delete', async () => { fact('"Delete", "Cancel"', await del('First check', 'Cancel')); fact('"Delete", Escape', await del('First check', 'Escape')); if (!await K.infoWin(page).count()) await at(); fact('"Delete", "OK"', await del('First check', 'OK')); fact('after a page load', brief(await at())); });
        await step('the second role', async () => { await as(page, isOPS ? 'mod' : 'se'); const t = await at(); fact(isOPS ? 'the Moderator' : 'the Section Editor', brief(t)); const a = await K.addNote(page, 'Second reader'); fact('their note', {last: a.notes.slice(-1), notices: a.notices}); });
        if (!isOPS) await step('earlier notes', async () => {
            const C = sub.C; const out = {}; const openEarlier = async () => { await K.infoWin(page).locator('#showPastNotesLink a.toggleExtras').first().click(); await page.waitForTimeout(900); return (await K.infoRead(page)).earlier; };
            await as(page, 'mgr'); await open(page, ed(C.id, 'workflow_1')); await K.infoOpen(page, SUB, 'notes.md'); await K.tab(page, 'Notes'); await K.addNote(page, 'From submission'); await K.shut(page);
            await open(page, ed(C.id, 'workflow_4')); await K.copyInto(page, DRAFT, 'notes.md'); await open(page, ed(C.id, 'workflow_4')); await K.openWin(page, COPY); await (await K.winRow(page, 'Copyediting', 'notes.md')).locator('input[type=checkbox]').first().check({force: true}); await K.okWin(page);
            await open(page, ed(C.id, 'workflow_4')); await K.infoOpen(page, DRAFT, 'notes.md'); let t = await K.tab(page, 'Notes'); out.copyClosed = brief(t); out.copyOpened = await openEarlier(); await snap(page, 'notes-earlier-copy'); out.copyClosedAgain = await openEarlier(); await K.addNote(page, 'From draft'); await K.shut(page);
            for (const k of ['se', 'ce']) { await as(page, k); await open(page, ed(C.id, 'workflow_4')); await K.infoOpen(page, DRAFT, 'notes.md'); t = await K.tab(page, 'Notes'); out[`${k}, the copy`] = {...brief(t), opened: await openEarlier()}; await K.shut(page); }
            await as(page, 'mgr'); await open(page, ed(C.id, 'workflow_4')); await K.infoOpen(page, COPY, 'notes.md'); t = await K.tab(page, 'Notes'); out['a copy of the copy, on "Copyedited Files"'] = {...brief(t), opened: await openEarlier()}; await snap(page, 'notes-earlier-second-copy'); await K.shut(page);
            await open(page, ed(C.id, 'workflow_1')); await K.infoOpen(page, SUB, 'notes.md'); t = await K.tab(page, 'Notes'); out['not a copy'] = {...brief(t), opened: await openEarlier()}; await snap(page, 'notes-earlier-original'); await K.shut(page); out.stored = K.filesOf(C.id); fact('"Earlier Revision Notes"', out);
        });
        await step('Activity Log', async () => {
            await as(page, 'mgr'); await open(page, ed(N.id, isOPS ? 'workflow_5' : 'workflow_1')); await K.panel(page).getByRole('button', {name: 'Activity Log', exact: true}).first().click(); await settle(page, 1500); const d = K.top(page); const out = {title: flat(await d.locator('h1').first().innerText()), tabs: (await d.locator('[role=tab]').allInnerTexts()).map((x) => flat(x))};
            await d.locator('[role=tab]').filter({hasText: 'Notes'}).click(); await settle(page, 1000); out.before = flat(await d.locator('#informationCenterNotes').innerText(), 300); await d.getByRole('button', {name: 'Add Note', exact: true}).click(); await page.waitForTimeout(700); out.notices = await K.notices(page); await settle(page, 900); out.after = flat(await d.locator('#informationCenterNotes').innerText(), 300); await snap(page, 'notes-activity-empty'); await d.locator('[role=tab]').filter({hasText: 'History'}).click(); await settle(page, 1200); out.history = (await d.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 160)).slice(0, 3);
            await d.locator('[role=tab]').filter({hasText: 'Notes'}).click(); await settle(page, 900); await d.getByRole('button', {name: 'Delete', exact: true}).first().click(); await settle(page, 700); out.question = flat(await K.top(page).innerText(), 200); await K.top(page).getByRole('button', {name: 'OK', exact: true}).click(); await page.waitForTimeout(800); out.deleted = await K.notices(page); await settle(page, 900); await d.locator('[role=tab]').filter({hasText: 'History'}).click(); await settle(page, 1200); out.historyAfterDelete = (await d.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 160)).slice(0, 3); fact('the submission\'s "Notes", the box empty', out);
        });
        await step('mail', async () => { await page.waitForTimeout(4000); const out = {}; for (const k of Object.keys(u)) { const r = await app.mail._search({to: `${u[k]}@mail.test`, since}); if ((r.messages || []).length) out[k] = r.messages.map((m) => m.Subject); } fact('emails since the first note', out); });
    });

    // ================================================================================================ long
    await part('long', async (page) => {
        const N = sub.N; const file = isOPS ? 'notes.png' : 'article.pdf'; const at = async () => { if (isOPS) await depInfo(page, N, file, null); else { await open(page, ed(N.id, 'workflow_1')); await K.infoOpen(page, SUB, file); } return K.tab(page, 'Notes'); };
        const note = () => K.infoWin(page).locator('.pkp_notes_list .note').filter({hasText: 'Longer note.'}).last(); const see = async () => ({controls: (await note().locator('a:visible, button:visible').allInnerTexts()).map((x) => flat(x)), box: await note().locator('.message').evaluate((e) => ({height: Math.round(e.getBoundingClientRect().height), text: e.scrollHeight}))});
        await step('a longer note', async () => {
            await as(page, 'mgr'); await at(); await K.addNote(page, `Longer note. ${'The tables need another look before the file goes on. '.repeat(40)}End of note.`); await snap(page, 'notes-longer'); const out = {posted: await see()}; await note().getByRole('button', {name: 'Read More', exact: true}).click(); await page.waitForTimeout(800); out.pressed = await see(); await snap(page, 'notes-longer-open'); await at(); out.again = await see(); fact('a note of two thousand signs', out);
        });
    });

    // ================================================================================================ leave
    await part('leave', async (page) => {
        const s = isOPS ? sub.O : sub.L; const file = isOPS ? 'leave.png' : 'article.pdf'; await as(page, 'mgr'); if (isOPS) await step('fill', async () => { await K.galleys(page, s, 'HTML'); await K.depUpload(page, file); });
        const at = async () => { if (isOPS) await depInfo(page, s, file); else { await open(page, ed(s.id, 'workflow_1')); await K.infoOpen(page, SUB, file); } await K.tab(page, 'Notes'); K.taken(page); };
        const type = async (caret) => { const b = K.infoWin(page).locator('textarea:visible').first(); await b.click(); await page.keyboard.type('Unsent text', {delay: 8}); if (caret === 'out') await page.keyboard.press('Tab'); await page.waitForTimeout(400); };
        const boxOf = async () => (await K.infoWin(page).count() ? K.infoRead(page).then((r) => ({tabs: r.tabs.join(), box: r.box2, notes: r.notes})) : 'the window is gone');
        for (const caret of ['in', 'out']) {
            for (const reply of ['dismiss', 'accept']) await step(`tab ${caret} ${reply}`, async () => { await at(); await type(caret); page.reply = reply; await K.tab(page, 'History'); const said = K.taken(page).said; const now = await boxOf(); page.reply = 'dismiss'; await snap(page, `leave-tab-${caret}-${reply}`); const back = reply === 'accept' ? (await K.tab(page, 'Notes'), await boxOf()) : null; const closed = await K.shut(page); page.said = []; await page.reload(); await idle(page); fact(`to "History", the caret ${caret}, answered ${reply === 'accept' ? '"OK"' : '"Cancel"'}`, {said, now, back, closed, reloadAsks: K.taken(page).said}); });
            for (const way of ['Close', 'Escape', 'Beside']) await step(`${way} ${caret}`, async () => {
                await at(); await type(caret); const left = await K.shut(page, way); const said = K.taken(page).said; await page.waitForTimeout(2500); await snap(page, `leave-${way}-${caret}`); let went = null;
                if (left === 'the window is gone') { page.stay = true; await page.goto(K.url('/dashboard/editorial')).catch((e) => { went = flat(e.message, 100); }); page.stay = false; } const nextMove = K.taken(page).said; const stopped = went; await page.goto(K.url('/dashboard/editorial')).catch(() => {}); await idle(page); K.taken(page); const again = (await at(), await boxOf());
                fact(`${way}, the caret ${caret}`, {left, said, 'the next address, the question answered "Cancel"': {asked: nextMove, stopped}, openedAgain: again}); await page.goto('about:blank');
            });
        }
        await step('no text', async () => { await at(); const left = await K.shut(page); const said = K.taken(page).said; await page.reload(); await idle(page); fact('nothing typed, "Close"', {left, said, reloadAsks: K.taken(page).said}); });
        for (const way of ['Escape', 'Beside']) for (const tab of ['Notes', 'History']) await step(`nothing typed ${way} ${tab}`, async () => { await at(); if (tab === 'History') await K.tab(page, 'History'); const left = await K.shut(page, way); fact(`nothing typed, on "${tab}", ${way}`, {left, said: K.taken(page).said}); await page.goto('about:blank'); });
        await step('added, then closed', async () => { await at(); await K.addNote(page, 'Sent text'); const left = await K.shut(page); await page.reload(); await idle(page); fact('a note added, "Close", a reload', {left, said: K.taken(page).said}); });
    });

    // ================================================================================================ win
    await part('win', async (page) => {
        const W = sub.W; const lists = [[FFR, K.roundKey(W)], ...(isOMP ? [[FFR, K.roundKey(W, -1, 2), 'internal']] : []), [DRAFT, 'workflow_4'], [COPY, 'workflow_4']];
        for (const k of ['mgr', 'ed', 'pe', 'pe2', 'admin', 'se', ...(isOJS ? ['ge'] : []), 'fu', 'ce', 'mk']) await step(`win ${k}`, async () => {
            await as(page, k); const out = {};
            for (const [list, key, more] of lists) {
                const r = await open(page, ed(W.id, key)); const l = `${list}${more ? `, ${more}` : ''}`; if (!r.lists[list]) { out[l] = {stage: r.stage, text: flat(Object.values(r.text).join(' '), 160)}; continue; }
                K.taken(page); await K.openWin(page, list); const a = await K.winRead(page); await snap(page, `win-${k}-${l.replace(/\W+/g, '-')}`); const b = await K.allStages(page); await snap(page, `win-${k}-${l.replace(/\W+/g, '-')}-all`); out[l] = {title: a.title, links: a.links, own: a.rows, all: b.rows, headings: b.rows.filter((x) => /^# /.test(x)).map((x) => x.slice(2)), said: K.taken(page).said, left: await K.leaveWin(page, 'Cancel')};
            }
            fact(k, out);
        });
        await step('copy', async () => {
            await as(page, 'mgr'); const s = sub.C; const out = {}; await open(page, ed(s.id, 'workflow_4')); out.before = {list: K.rowsOf(await read(page), DRAFT), stored: K.filesOf(s.id)}; await K.openWin(page, DRAFT); await K.allStages(page); (await K.winRow(page, 'Submission', 'article.pdf').catch(() => K.winRow(page, 'Submission', 'later.pdf'))).locator('input[type=checkbox]').first().check({force: true}); await page.waitForTimeout(500);
            await K.okWin(page); out.after = K.rowsOf(await read(page), DRAFT); await page.reload(); await K.landed(page); out.reloaded = K.rowsOf(await read(page), DRAFT); out[SUB] = K.rowsOf(await open(page, ed(s.id, 'workflow_1')), SUB); out.stored = K.filesOf(s.id); fact('a Submission file ticked, "OK"', out);
        });
        for (const [list, key, sid] of [[DRAFT, 'workflow_4', 'C'], [FFR, null, 'R']]) await step(`upload and ways out ${list}`, async () => {
            const s = sub[sid]; const at = () => open(page, ed(s.id, key || K.roundKey(s))); await as(page, 'mgr'); const out = {}; await at(); out.before = K.rowsOf(await read(page), list); await K.openWin(page, list); await K.win(page).locator('a').filter({hasText: /^\s*Upload/}).first().click(); const w = await K.wizard(page, 'inwin.pdf'); out.wizard = {title: w.title, steps: w.steps, revise: w.reviseList, step1: w.step1}; await settle(page, 800); out.window = await K.winRead(page); await snap(page, `win-uploaded-${sid}`); K.taken(page);
            out.cancel = await K.leaveWin(page, 'Cancel'); out.said = K.taken(page).said; out.afterCancel = K.rowsOf(await read(page), list); await page.reload(); await K.landed(page); out.reloadAsks = K.taken(page).said; out.reloaded = K.rowsOf(await read(page), list); fact(`"${list}": a file uploaded in the window, then "Cancel"`, out);
            for (const way of ['Close', 'Escape', 'Cancel']) { await at(); const n = K.rowsOf(await read(page), list); await K.openWin(page, list); await K.allStages(page); const b = K.win(page).locator('tbody input[type=checkbox]:not(:checked)').first(); await b.check({force: true}); await page.waitForTimeout(400); K.taken(page); const left = await K.leaveWin(page, way); const said = K.taken(page).said; const after = await K.win(page).count() ? null : K.rowsOf(await read(page), list); await page.reload(); await K.landed(page); fact(`"${list}": a box ticked, ${way}`, {left, said, before: n && n.length, after: after && after.length, reloadAsks: K.taken(page).said, reloaded: K.rowsOf(await read(page), list).length}); }
        });
        await step('locators', async () => { await open(page, ed(sub.C.id, 'workflow_4')); await K.openWin(page, DRAFT); await loc(page, '"Upload/Select Files" window', K.win(page)); await loc(page, '"Show files from all accessible workflow stages."', page.getByRole('checkbox', {name: 'Show files from all accessible workflow stages.'})); await loc(page, 'its "Upload File"', K.win(page).getByRole('link', {name: 'Upload File', exact: true})); fact('for a screen reader', await K.win(page).ariaSnapshot()); });
    });

    // ================================================================================================ other
    await part('other', async (page) => {
        const X = sub.X; const wins = [[DRAFT, 'workflow_4', 'Copyediting', 'Draft'], [COPY, 'workflow_4', 'Copyediting', 'Copyedited'], [FFR, K.roundKey(X), 'Review', 'Review'], ...(isOMP ? [[FFR, K.roundKey(X, -1, 2), 'Internal Review', 'Internal']] : [])];
        await step('fill', async () => { await as(page, 'mgr'); for (const [list, n] of [[DRAFT, 'own-draft.pdf'], [COPY, 'own-copyed.pdf']]) { await open(page, ed(X.id, 'workflow_4')); await K.put(page, list, n); } });
        const names = async () => { const f = {}; for (const r of (await K.winRead(page)).rows) { if (/^# /.test(r)) f.at = r.slice(2); else if (f.at) (f[f.at] = f[f.at] || []).push((r.match(/\d+ (\S.*?) \|/) || r.match(/\| ([^|]+\.\w+) \|/) || [])[1]); } return f; };
        for (const k of ['mgr', 'se', 'ed', 'pe2', 'admin', 'fu', 'ce']) await step(`other ${k}`, async () => {
            await as(page, k);
            for (const [list, key, own0, short] of k === 'pe2' ? wins.slice(0, 1) : wins) {
                const r = await open(page, ed(X.id, key)); if (!r.lists[list]) { fact(`${k}, ${short}`, `no list: ${r.stage}`); continue; } const back = async () => { await page.goto('about:blank'); await open(page, ed(X.id, key)); await K.openWin(page, list); await K.allStages(page); K.taken(page); };
                await back(); const have = await names(); await snap(page, `other-${k}-${short}`); const own = Object.keys(have).find((h) => h === own0 || (own0 === 'Review' && /^(External )?Review$/.test(h))); const out = {rows: have}; const targets = [[own, 'own stage'], [k === 'pe2' ? 'Production' : 'Submission', 'another stage'], ...(k === 'mgr' ? [['Production', 'another stage']] : [])];
                for (const [h, kind] of targets) {
                    const f = (have[h] || [])[0]; if (!f || (h === own && kind !== 'own stage')) { out[`${h}, ${kind}`] = 'no row'; continue; } const o = {file: f}; const row = () => K.winRow(page, h, f);
                    await back(); o.links = await K.strip(page, await row()); const link = (await row()).locator('a').filter({hasText: whole(f)}).first(); o.name = await K.fetched(page, () => link.click()); if (o.name.opens) await snap(page, `other-${k}-${short}-${kind.split(' ')[0]}-name`); o.nameSaid = K.taken(page);
                    if (o.links.includes('More Information')) { await back(); await K.strip(page, await row(), 'More Information'); const i = await K.infoIn(page, `other-${k}-${short}-${kind.split(' ')[0]}-info`); o.info = {title: i.title, history: i.loading ? 'Loading' : `${(i.rows || []).length} rows`, ...K.taken(page)}; const n = await K.tab(page, 'Notes'); o.info.notes = n.loading ? 'Loading' : n.none || n.notes; o.info.notesSaid = K.taken(page).said; }
                    if (o.links.includes('Edit')) { await back(); await K.strip(page, await row(), 'Edit'); await page.waitForTimeout(1200); await settle(page, 500); const d = K.top(page); o.edit = {title: flat(await d.locator('h1').first().innerText().catch(() => null)), text: flat(await d.innerText(), 260), box: await d.locator('input[name^="name"]:visible').count(), ...K.taken(page)}; await snap(page, `other-${k}-${short}-${kind.split(' ')[0]}-edit`); }
                    if (o.links.includes('Delete')) { await back(); await K.strip(page, await row(), 'Delete'); const d = K.top(page); o.delete = {asks: flat(await d.innerText(), 220), buttons: (await d.getByRole('button').allInnerTexts()).map((x) => flat(x))}; if (!(k === 'admin' && kind !== 'own stage') || short === 'Draft') { if (kind === 'own stage') { await d.getByRole('button', {name: 'Cancel', exact: true}).click(); await settle(page, 700); o.delete.cancelled = await K.win(page).count() ? (await names())[h] : 'the window is gone'; } else {
                        await d.getByRole('button', {name: 'OK', exact: true}).click(); await page.waitForTimeout(8000); const e = K.top(page); o.delete.after8s = {top: flat(await e.innerText(), 160), buttons: await e.getByRole('button').evaluateAll((b) => b.map((x) => `${x.innerText.trim()}${x.disabled ? ' (greyed)' : ''}`)), notices: await K.notices(page), ...K.taken(page)}; await snap(page, `other-${k}-${short}-delete`); await page.keyboard.press('Escape'); await page.waitForTimeout(1200); o.delete.escape = {top: flat(await K.top(page).innerText().catch(() => null), 120), window: await K.win(page).count()}; await page.goto('about:blank'); o.delete.source = K.rowsOf(await open(page, ed(X.id, h === 'Production' ? 'workflow_5' : 'workflow_1')), h === 'Production' ? PROD : SUB); } } }
                    out[`${h}, ${kind}`] = o;
                }
                fact(`${k}, ${short}`, out);
            }
        });
        await step('a note on another stage\'s file', async () => {
            await as(page, 'mgr'); await open(page, ed(X.id, 'workflow_4')); await K.openWin(page, DRAFT); await K.allStages(page); const f = (await names()).Submission[0]; await K.strip(page, await K.winRow(page, 'Submission', f), 'More Information'); await K.infoIn(page, 'other-note-info'); await K.tab(page, 'Notes'); K.taken(page); const added = await K.addNote(page, 'From the window'); const said = K.taken(page); await page.goto('about:blank'); await open(page, ed(X.id, 'workflow_1')); await K.infoOpen(page, SUB, f); const n = await K.tab(page, 'Notes'); fact('a note on another stage\'s file', {file: f, added, ...said, 'the same file on "Submission Files"': n.notes || n.none});
        });
        await step('own stage: Edit saved, Delete confirmed', async () => {
            await as(page, 'se'); const out = {}; const back = async () => { await open(page, ed(X.id, 'workflow_4')); await K.openWin(page, DRAFT); }; await back(); await K.strip(page, await K.winRow(page, null, 'own-draft.pdf'), 'Edit'); const d = K.top(page); await d.locator('input[name^="name"]:visible').first().fill('Renamed in the window'); await page.keyboard.press('Tab'); await d.getByRole('button', {name: 'Save', exact: true}).click(); await settle(page, 1500); out.renamed = (await K.winRead(page)).rows; await K.leaveWin(page, 'Cancel'); out.list = K.rowsOf(await read(page), DRAFT); await page.reload(); await K.landed(page); out.reloaded = K.rowsOf(await read(page), DRAFT);
            await back(); await K.strip(page, await K.winRow(page, null, 'Renamed in the window'), 'Delete'); await K.top(page).getByRole('button', {name: 'OK', exact: true}).click(); await settle(page, 1800); out.deletedInWindow = (await K.winRead(page)).rows; out.notices = await K.notices(page); await K.leaveWin(page, 'Cancel'); out.listAfter = K.rowsOf(await read(page), DRAFT); await page.reload(); await K.landed(page); out.listReloaded = K.rowsOf(await read(page), DRAFT); fact('the window\'s own stage, the Section Editor', out);
        });
        await step('the administrator deletes another stage\'s file that has a copy', async () => {
            const s = sub.W; await as(page, 'mgr'); await open(page, ed(s.id, 'workflow_4')); await K.openWin(page, COPY); await K.allStages(page); await (await K.winRow(page, 'Submission', 'notes.md')).locator('input[type=checkbox]').first().check({force: true}); await K.okWin(page); const out = {copy: K.rowsOf(await read(page), COPY)}; await as(page, 'admin'); await open(page, ed(s.id, 'workflow_4')); await K.openWin(page, DRAFT); await K.allStages(page); await K.strip(page, await K.winRow(page, 'Submission', 'notes.md'), 'Delete'); K.taken(page); await K.top(page).getByRole('button', {name: 'OK', exact: true}).click(); await settle(page, 2500); out.sent = K.taken(page); out.window = (await K.winRead(page).catch(() => ({}))).rows; await page.goto('about:blank'); out.copyAfter = K.rowsOf(await open(page, ed(s.id, 'workflow_4')), COPY); out[SUB] = K.rowsOf(await open(page, ed(s.id, 'workflow_1')), SUB); fact('admin', out);
        });
    });

    // ================================================================================================ old
    const {ReviewWizardPage} = K.pagesOf('ReviewerPages.js'); const {ReadReviewWindow} = K.pagesOf('ReadReviewPages.js'); const {DiscussionList} = K.pagesOf('TasksDiscussionsPages.js');
    const reviewerRow = (page, name) => page.locator('[data-cy="reviewer-manager"]').getByRole('row').filter({hasText: name}).first();
    const review = async (page, s, key) => { await page.goto('about:blank'); await open(page, ed(s.id, key || K.roundKey(s))); await page.locator('[data-cy="reviewer-manager"]').waitFor({timeout: 30000}); };
    const limit = (page) => page.locator('#limitReviewFilesGrid').last();
    const reachStep3 = async (page, s) => { const w = new ReviewWizardPage(page, S.path); await w.goto(s.id); await settle(page, 800); if (await w.saveAndContinueButton.isVisible().catch(() => false)) { await w.expectReviewFilesSettled(1); await w.saveAndContinueButton.click(); await w.expectStep(2); } if (await w.continueToStep3Button.isVisible().catch(() => false)) await w.continueToStep3(); await w.expectReviewFilesSettled(3); await w.expectReviewerFilesSettled(); await settle(page, 600); return w; };
    const TERMS = ['notes', 'NOTES', '.', 'zzzz', ''];
    await part('old', async (page) => {
        const see = async (g, label, name, terms = TERMS) => { const r = await K.grid(g()); const first = g().locator('tr.gridRow').first(); r.strip = await first.locator('a.show_extras').count() ? await K.strip(page, first) : 'no arrow'; await snap(page, `old-${label}`); const pressed = name ? await K.byName(page, g, name) : null; await page.waitForTimeout(3000); await settle(page, 300); return {...r, pressed, searches: await K.searches(page, g, terms, `old-${label}`)}; };
        if (!isOPS) {
            const R = sub.R;
            for (const k of ['mgr', 'se']) await step(`to be reviewed ${k}`, async () => {
                await as(page, k); const out = {}; await review(page, R); await P.openEditReview(page, reviewerRow(page, 'Rowan Reviewer')); await settle(page, 600); out['the row\'s "Edit"'] = await see(() => limit(page), `edit-${k}`, 'notes.md'); if (k === 'mgr') await loc(page, '"Files To Be Reviewed" list', limit(page));
                await review(page, R); const win = await P.openAddReviewerModal(page); await P.selectReviewer(page, win, 'Rita Second'); await P.openFilesToBeReviewed(page, win); await settle(page, 500); out['"Add Reviewer"'] = await see(() => limit(page), `add-${k}`, 'notes.md'); fact(`"Files To Be Reviewed", ${k}`, out);
                await review(page, R); await P.openEditReview(page, reviewerRow(page, 'Rowan Reviewer')); await settle(page, 600); K.taken(page); await K.strip(page, limit(page).locator('tr.gridRow').first(), 'More Information'); const i = await K.infoIn(page, `old-edit-info-${k}`); fact(`"Files To Be Reviewed" › "More Information", ${k}`, {title: i.title, tabs: i.tabs, rows: i.rows, loading: i.loading, said: K.taken(page).said});
            });
            await step('reviewer', async () => {
                await as(page, 'rv'); const w = new ReviewWizardPage(page, S.path); await w.goto(R.id); await w.expectReviewFilesSettled(1); await settle(page, 500); const out = {}; out['"Review Files", step 1'] = await see(() => w.reviewFilesGrid(1), 'reviewer-1', 'notes.md'); const x = await reachStep3(page, R); out['"Review Files", step 3'] = await see(() => x.reviewFilesGrid(3), 'reviewer-3', 'notes.md');
                await x.uploadReviewerFile('notes-r.txt'); await x.uploadReviewerFile('table-r.txt'); await settle(page, 600); out['"Reviewer Files", step 3'] = await see(() => x.reviewerFilesGrid, 'reviewer-files', 'notes-r.txt'); await loc(page, '"Reviewer Files" list', x.reviewerFilesGrid); fact('the reviewer', out);
            });
            await step('submitted', async () => { const w = await reachStep3(page, R); const f = page.locator('iframe[id^="comments"]:not([id^="commentsPrivate"])').first(); await f.waitFor({timeout: 20000}); await page.waitForTimeout(2500); await f.contentFrame().locator('body').click(); await page.keyboard.type('Read with care.', {delay: 10}); if (isOJS) await w.recommendationSelect.selectOption({label: 'Accept Submission'}); await w.submitReviewButton.click(); await K.top(page).getByRole('button', {name: 'OK', exact: true}).click(); await w.completedHeading.waitFor({timeout: 30000}); fact('the review is submitted', true); });
            for (const k of ['mgr', 'se']) await step(`read review ${k}`, async () => { await as(page, k); await review(page, R); const w = new ReadReviewWindow(page, S.path); await reviewerRow(page, 'Rowan Reviewer').getByRole('button', {name: 'Read Review', exact: true}).click(); await w.expectLoaded(); await settle(page, 600); const g = () => page.locator('#readReviewAttachmentsGridContainer').last(); fact(`"Reviewer Files" in the submitted review's window, ${k}`, {title: flat(await K.top(page).locator('h1').first().innerText()), ...(await see(g, `readreview-${k}`, 'notes-r.txt'))}); });
            await step('dependent, Submission Files', async () => { await as(page, 'mgr'); await K.depOf(page, R, SUB, 'article.html'); for (const n of ['notes-d.png', 'table-d.png']) await K.depUpload(page, n); for (const k of ['mgr', 'se', 'fu']) { await as(page, k); await K.depOf(page, R, SUB, 'article.html'); fact(`"Dependent Files" of "Edit a file", ${k}`, await see(() => K.dep(page), `dependent-${k}`, 'notes-d.png')); } });
        }
        if (!isOMP) await step('dependent, a galley', async () => { const s = isOPS ? sub.O : sub.G; await as(page, 'mgr'); await K.galleys(page, s, 'HTML'); for (const n of ['notes-g.png', 'table-g.png']) await K.depUpload(page, n); for (const k of ['mgr', isOPS ? 'mod' : 'le']) { await as(page, k); await K.galleys(page, s, 'HTML'); fact(`"Dependent Files" of a galley, ${k}`, await see(() => K.dep(page), `galley-${k}`, 'notes-g.png')); } });
        for (const k of ['mgr', isOPS ? 'mod' : 'se', 'au', ...(isOPS ? [] : ['fu'])]) await step(`discussion ${k}`, async () => {
            const s = isOPS ? sub.O : sub.R; await as(page, k); const out = {}; const url = k === 'au' ? mine(s.id, isOPS ? null : 'workflow_1') : ed(s.id, isOPS ? 'workflow_5' : 'workflow_1'); const l = new DiscussionList(page, S.path, {heading: isOPS ? 'Discussions' : 'Pre-Review Discussions'});
            const go = async () => { await open(page, url); if (k === 'au' && isOPS) { await K.panel(page).locator('nav a').filter({hasText: whole('Discussions')}).first().click(); await settle(page, 1200); } await l.expectOpen(); }; await go(); const f = await l.openAdd(); for (const n of [`notes-${k}.pdf`, `table-${k}.pdf`]) { await f.files.offer('Upload File').click(); await K.wizard(page, n); await settle(page, 900); }
            const o = (g, label) => see(g, label, `notes-${k}.pdf`); out['"Add discussion"'] = await o(() => f.files.root(), `talk-${k}`); if (k === 'mgr') await loc(page, '"Attached Files" list', f.files.root());
            await f.subject().fill(`Files of ${k}`); await f.message.type('See the files.'); const boxes = f.form().locator('input[name="users[]"]:not(:disabled)'); for (const b of await boxes.all()) await b.check({force: true}); await f.okExpectSaved(); await settle(page, 700);
            if (k === 'mgr') { const e = await l.openEdit(`Files of ${k}`); out['the row\'s "Edit"'] = await o(() => e.files.root(), `talk-edit-${k}`); await go(); const w = await l.openDiscussion(`Files of ${k}`); await snap(page, 'old-talk-window'); const m = await w.addMessage(); const rg = () => m.form().locator('[id^="component-grid-files-query"]').first(); await rg().locator('.header a').filter({hasText: whole('Upload File')}).click(); await K.wizard(page, 'notes-mgr.pdf'); await settle(page, 900); out['"Add Message"'] = await see(rg, 'talk-reply', null); }
            fact(`"Attached Files", ${k}`, out);
        });
    });

    // ================================================================================================ dates
    await part('dates', async (page) => {
        const R = sub.R; const ids = Object.fromEntries(K.filesOf(R.id).filter((x) => x.split('|')[1] === '4').map((x) => [x.split('|')[2], x.split('|')[0]])); const today = new Date().toISOString().slice(0, 10);
        const both = async (label) => { await as(page, 'mgr'); await review(page, R); const list = K.rowsOf(await read(page), FFR); await P.openEditReview(page, reviewerRow(page, 'Rowan Reviewer')).catch(async () => { await review(page, R); const win = await P.openAddReviewerModal(page); await P.selectReviewer(page, win, 'Rita Second'); await P.openFilesToBeReviewed(page, win); }); await settle(page, 700); const old = (await K.grid(limit(page))).rows; await snap(page, `dates-${label}`); return {[FFR]: list, 'Files To Be Reviewed': old}; };
        await step('dates', async () => {
            for (const id of Object.values(ids)) K.stamp(id, {uploaded: `${EARLIER} 10:00:00`, changed: `${EARLIER} 10:00:00`}); fact(`both files uploaded and last changed ${EARLIER}`, {today, ...(await both('before'))});
            await review(page, R); const e = await K.edit(page, FFR, 'article.pdf'); await e.box.fill('Changed today.pdf'); await page.keyboard.press('Tab'); await e.d.getByRole('button', {name: 'Save', exact: true}).click(); await settle(page, 1200); fact('article.pdf renamed on screen today', await both('renamed'));
            await review(page, R); await K.infoOpen(page, FFR, 'notes.md'); await K.tab(page, 'Notes'); await K.addNote(page, 'A note alone'); await K.shut(page); fact('a note added to notes.md', await both('noted'));
            await review(page, R); await K.openWin(page, FFR); await K.win(page).locator('a').filter({hasText: /^\s*Upload/}).first().click(); await K.wizard(page, 'notes2.md', {revise: 'notes.md'}); await settle(page, 700); await K.leaveWin(page, 'Cancel'); fact('notes.md revised on screen today', await both('revised')); fact('stored', sql(app, `select submission_file_id, created_at, updated_at from submission_files where submission_file_id in (${Object.values(ids).map(Number).join()}) order by 1`));
        });
    });

    // ================================================================================================ colour
    await part('colour', async (page) => {
        const s = isOPS ? sub.O : sub.R; const list = isOPS ? () => K.dep(page) : () => limit(page); const reach = async () => { if (isOPS) await K.galleys(page, s, 'HTML'); else { await review(page, s); await P.openEditReview(page, reviewerRow(page, 'Rowan Reviewer')).catch(async () => { await review(page, s); const win = await P.openAddReviewerModal(page); await P.selectReviewer(page, win, 'Rita Second'); await P.openFilesToBeReviewed(page, win); }); } await settle(page, 700); };
        await step('colours', async () => {
            await as(page, 'mgr'); await reach(); const ids = (await K.grid(list())).rows.map((r) => r.match(/\d+/)[0]); const out = {}; const ago = (d) => new Date(Date.now() - d * 864e5 - 36e5).toISOString().slice(0, 19).replace('T', ' ');
            for (const ages of [[0, 7], [8, 28], [29, 60]]) { ages.forEach((d, i) => K.stamp(ids[i], {uploaded: ago(d), changed: ago(d)})); await page.goto('about:blank'); await reach(); for (const [i, d] of ages.entries()) { const c = list().locator('tr.gridRow').filter({hasText: new RegExp(`\\b${ids[i]}\\b`)}).first().locator('span.label:not(:has(span))').filter({hasText: /\w+ \d+, \d{4}/}).first(); out[`${d} days ago`] = {date: flat(await c.innerText()), colour: await c.evaluate((e) => getComputedStyle(e).color)}; } await snap(page, `colour-${ages[0]}`); }
            fact(isOPS ? '"Dependent Files", a galley' : '"Files To Be Reviewed"', out);
        });
    });

    // ================================================================================================ zoneread
    if (on('zoneread') && !isOPS) {
        const R = sub.R; const id = (n) => K.filesOf(R.id).filter((x) => x.split('|')[2] === n).pop().split('|')[0]; K.stamp(id('notes-r.txt'), {uploaded: `${EARLIER} 00:30:00`, changed: `${DAY} 00:30:00`}); K.stamp(id('table-r.txt'), {uploaded: `${EARLIER} 23:30:00`, changed: `${DAY} 23:30:00`});
        for (const [key, zone] of [['utc', 'UTC'], ['west', 'America/Vancouver'], ['east', 'Pacific/Auckland']]) {
            const own = await ownServer(app, {config: [['general', 'time_zone', `"${zone}"`]]});
            try {
                const Q = kit(own.app); Q.S = S;
                await Q.part(`zoneread-${key}`, async (page) => { await Q.step('submitted review', async () => { await Q.as(page, 'mgr'); await Q.open(page, Q.ed(R.id, Q.roundKey(R))); await page.locator('[data-cy="reviewer-manager"]').waitFor({timeout: 30000}); const w = new ReadReviewWindow(page, S.path); await reviewerRow(page, 'Rowan Reviewer').getByRole('button', {name: 'Read Review', exact: true}).click(); await w.expectLoaded(); await Q.settle(page, 600); Q.fact('"Reviewer Files", the submitted review\'s window', (await Q.grid(page.locator('#readReviewAttachmentsGridContainer').last())).rows); await Q.snap(page, `zoneread-${key}`); }); });
            } finally { own.close(); }
        }
    }

    // ================================================================================================ zone
    if (on('zone')) {
        const Z = sub.Z, GZ = isOPS ? Z : isOJS ? sub.G : null; const png = (l) => [`${l}-early.png`, `${l}-late.png`]; const clock = (zone) => new Intl.DateTimeFormat('en-CA', {timeZone: zone, dateStyle: 'short', timeStyle: 'short', hour12: false}).format(new Date());
        const heading = isOPS ? 'Discussions' : 'Pre-Review Discussions'; const talkKey = isOPS ? 'workflow_5' : 'workflow_1';
        await K.part('zone-seed', async (page) => {
            const at = (id, h) => K.stamp(id, {uploaded: `${EARLIER} ${h}:00`, changed: `${DAY} ${h}:00`}); const id = (s, n) => K.filesOf(s.id).filter((x) => x.split('|')[2] === n).pop().split('|')[0]; const ends = (s, names) => names.forEach((n, i) => at(id(s, n), i ? '23:30' : '00:30'));
            await step('files', async () => {
                if (!isOPS) { K.filesOf(Z.id).filter((x) => x.split('|')[1] === '4').forEach((x, i) => { const f = Number(x.split('|')[0]); sql(app, `update submission_file_settings set setting_value='at-${HOURS[i].replace(':', '')}.pdf' where setting_name='name' and submission_file_id=${f}`); at(f, HOURS[i]); }); await as(page, 'mgr'); await K.depOf(page, Z, SUB, 'article.html'); for (const n of png('dep')) await K.depUpload(page, n); ends(Z, png('dep')); await as(page, 'rv'); const w = await reachStep3(page, Z); for (const n of ['early-r.txt', 'late-r.txt']) await w.uploadReviewerFile(n); ends(Z, ['early-r.txt', 'late-r.txt']); }
                if (GZ) { await as(page, 'mgr'); await K.galleys(page, GZ, 'HTML'); for (const n of png('gal')) await K.depUpload(page, n); ends(GZ, png('gal')); }
                await as(page, 'mgr'); await open(page, ed(Z.id, talkKey)); const l = new DiscussionList(page, S.path, {heading}); await l.expectOpen(); const f = await l.openAdd(); for (const n of ['early-q.pdf', 'late-q.pdf']) { await f.files.offer('Upload File').click(); await K.wizard(page, n); await settle(page, 900); } await f.subject().fill('Zone files'); await f.message.type('Files.'); for (const b of await f.form().locator('input[name="users[]"]:not(:disabled)').all()) await b.check({force: true}); await f.okExpectSaved(); ends(Z, ['early-q.pdf', 'late-q.pdf']); fact('stored', K.filesOf(Z.id));
            });
        });
        for (const [key, zone] of [['utc', 'UTC'], ['west', 'America/Vancouver'], ['east', 'Pacific/Auckland']]) {
            if (!(process.env.ZONES || 'utc,west,east').split(',').includes(key)) continue;
            const own = await ownServer(app, {config: [['general', 'time_zone', `"${zone}"`]]});
            try {
                const Q = kit(own.app); Q.S = S; const rowsOf = async (g) => (await Q.grid(g)).rows; const spare = {utc: 'Uma Utc', west: 'Wes West', east: 'Eve East'}[key];
                await Q.part(`zone-${key}`, async (page) => {
                    Q.fact('clock', {zone, there: clock(zone), utc: clock('UTC'), 'changed on': `${DAY} at ${HOURS.join(', ')}`}); await Q.as(page, 'mgr');
                    const rev = async () => { await page.goto('about:blank'); await Q.open(page, Q.ed(Z.id, Q.roundKey(Z))); await page.locator('[data-cy="reviewer-manager"]').waitFor({timeout: 30000}); };
                    if (!isOPS) {
                        await Q.step('workflow list', async () => { await rev(); Q.fact(`"${FFR}"`, Q.rowsOf(await Q.read(page), FFR)); await Q.snap(page, `zone-${key}-list`); });
                        await Q.step('edit', async () => { await rev(); await P.openEditReview(page, reviewerRow(page, 'Rowan Reviewer')); await Q.settle(page, 600); Q.fact('"Files To Be Reviewed", "Edit"', await rowsOf(limit(page))); await Q.snap(page, `zone-${key}-edit`); });
                        await Q.step('add', async () => { await rev(); const win = await P.openAddReviewerModal(page); await P.selectReviewer(page, win, spare); await P.openFilesToBeReviewed(page, win); await Q.settle(page, 500); Q.fact('"Files To Be Reviewed", "Add Reviewer"', await rowsOf(limit(page))); await Q.snap(page, `zone-${key}-add`); });
                        await Q.step('dependent', async () => { await page.goto('about:blank'); await Q.depOf(page, Z, SUB, 'article.html'); await Q.depUpload(page, `now-${key}.png`); Q.fact('"Dependent Files", "Edit a file"', await rowsOf(Q.dep(page))); await Q.snap(page, `zone-${key}-dependent`); });
                        await Q.step('reviewer', async () => { await Q.as(page, 'r2'); const w = new ReviewWizardPage(page, S.path); await w.goto(Z.id); await w.expectReviewFilesSettled(1); await Q.settle(page, 500); Q.fact('"Review Files", step 1', await rowsOf(w.reviewFilesGrid(1))); await Q.as(page, 'rv'); const x = await reachStep3(page, Z); await x.uploadReviewerFile(`now-${key}.txt`); await Q.settle(page, 600); Q.fact('"Review Files", step 3', await rowsOf(x.reviewFilesGrid(3))); Q.fact('"Reviewer Files", step 3', await rowsOf(x.reviewerFilesGrid)); await Q.snap(page, `zone-${key}-reviewer`); await Q.as(page, 'mgr'); });
                    }
                    if (GZ) await Q.step('galley', async () => { await page.goto('about:blank'); await Q.galleys(page, GZ, 'HTML'); await Q.depUpload(page, `now-${key}-g.png`); Q.fact('"Dependent Files", a galley', await rowsOf(Q.dep(page))); await Q.snap(page, `zone-${key}-galley`); });
                    await Q.step('discussion', async () => { await page.goto('about:blank'); await Q.open(page, Q.ed(Z.id, talkKey)); const l = new DiscussionList(page, S.path, {heading}); await l.expectOpen(); const f = await l.openEdit('Zone files'); await Q.settle(page, 600); Q.fact('"Attached Files", "Edit"', await rowsOf(f.files.root())); await Q.snap(page, `zone-${key}-talk`); });
                });
            } finally { own.close(); }
        }
    }
});
