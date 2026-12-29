// U33 on stable-3_5_0, claim check chunk K2: the notice box, "Production Ready Files", what an assignment with
// "Ready for Production" / "Index Requested" sends and leaves, on OJS and OMP, with OPS as the control.
// Spec: lines/stable-3_5_0/docs/specs/U33-production-stage.md, Rules 3 (3a-3e) and 4, Side effects ("On Send To
// Production", "On assigning a participant…", "On a discussion…", "On scheduling or publishing a monograph"),
// register A2, OJS1, OJS2, OMP1, OMP2; notes d, e, f, j, v3, v5, v13, v14, t1, t3, t4.
//
// PART= one or more of (comma separated, default all, this order). `seed` writes outFile('k2-seed.json'), which every
// other part reads: a part run alone needs a seed of the same PROBE_RUN, and a part that changes something needs a new
// seed for a second run.
//   seed      one scratch context, a user per role, a submission per question
//   roles     the entry as every role: notice box, list, "Upload", "Download All Files", each file's row menu (Actors 2, 3; v5)
//   empty     a Layout Editor assigned with the message empty (3b, v3, v13)
//   assign    "Ready for Production": same page, reopened; mail, links, Tasks, log; "Galleys Complete" back; {OMP} v14's two
//   disc      "Add discussion", a second one, one deleted, the last deleted (3b, v3)
//   galley    {OJS} a galley with a file, without one, a remote one; deleted, with and without a discussion on the stage (3c)
//   version   {OJS} version 1 published with a galley, version 2 made, its galley deleted, one added (3c, "the newest version")
//   words     every predefined message, and own words, on the assignment (3b)
//   late      an editor assigned at Production, message empty and not; then removed (3a, 3b, v3)
//   back      "Send To Production" and "Back To Copyediting" on screen, both entries read (3c, 3d, Side effects)
//   files     Rule 4: the wizard and its ways out, the downloads, "Edit", "More Information", "Delete"
//   wizcancel the wizard left with its own "Cancel" at each step, and with the browser's reload (after `files`)
//   pub       published, scheduled, "Unpublish", "Unschedule" on screen, no galley (3c, 3d, OJS2, OMP2); the tasks after (A2)
//   refs      the email's "#{id} {authors}" with two and three authors; a Translator's link
//   control   {OPS} no box, no list; the predefined messages offered
//
// Run (each app twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U33-stable-3_5_0 PROBE_AGENT=ccK2 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U33-stable-3_5_0/K2/k2.js
// Reads: ../../U37-stable-3_5_0/W1/lib.js (the discussions grid's helpers). Facts: k2-facts-<run>-<app>.json; parts that
// stopped: k2-summary-<run>-<app>.json; each screen k2-<label>-<run>-<app>.json / .png.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql} = require('../../../probe');
const D = require('../../U37-stable-3_5_0/W1/lib.js');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'roles', 'empty', 'assign', 'disc', 'galley', 'version', 'words', 'late', 'back', 'files', 'wizcancel', 'pub', 'refs', 'control'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 500));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+(\/index\.php)?/, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The workflow panel as data: the boxes over the first list in their order, the tables, the buttons. */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => txt(d).slice(0, 700));
    if (!root) return {panel: false, url: location.href, others, body: txt(document.body).slice(0, 300)};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`);
    const prim = q('primary-items'); const act = q('action-items');
    const boxes = prim ? [...prim.querySelectorAll('h3')].filter((h) => vis(h) && h.nextElementSibling && h.nextElementSibling.tagName === 'P').map((h) => `${txt(h)} | ${txt(h.nextElementSibling)}`) : [];
    const table = prim && [...prim.querySelectorAll('table')].find((t) => /Production Ready Files/.test(t.getAttribute('aria-label') || (document.getElementById(t.getAttribute('aria-labelledby')) || {}).innerText || ''));
    const legacy = root.querySelector('[id^="component-grid-queries-queriesgrid"]');
    return {panel: true, url: location.href, header: txt(header), heading: txt(root.querySelector('.pkp-modal-scroll-container h2')), boxes, primary: prim ? txt(prim).slice(0, 900) : null,
        files: table ? {columns: [...table.querySelectorAll('thead th')].map((th) => th.textContent.trim()), rows: [...table.querySelectorAll('tbody tr')].map((r) => txt(r))} : null,
        fileButtons: prim ? [...prim.querySelectorAll('button, a')].filter(vis).map(txt).filter((x) => /^(Upload|Download All Files|Upload\/Select Files|Select Files)/.test(x || '')) : null,
        discussions: legacy ? [...legacy.querySelectorAll('tbody:not(.empty) tr.gridRow')].map((r) => txt(r.querySelectorAll('td')[0]).slice(0, 160)) : null,
        actions: act ? [...act.querySelectorAll('button, a')].filter(vis).map(txt) : null,
        participants: [...root.querySelectorAll('button')].filter(vis).map((b) => b.getAttribute('aria-label') || txt(b) || '').filter((t) => /.+More Actions$/.test(t)).map((t) => t.replace(/ More Actions$/, '')),
        menu: [...root.querySelectorAll('nav a')].filter(vis).map((a) => (a.textContent || '').trim().replace(/\s+/g, ' ')), others};
}).catch((e) => ({error: String(e.message)}));

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const seedFile = outFile('k2-seed.json');
    const facts = {}; const parts = {};
    async function sect(name, fn) {
        const t0 = Date.now(); const o = {};
        try { await fn(o); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 6).join(' | ')}; console.log(`[${name} FAILED]`, parts[name].error); }
        facts[name] = o; console.log(`[k2 ${RUN}] ${app.name} ${name}`, JSON.stringify(parts[name]).slice(0, 200));
        record('k2-facts', facts, {merge: true}); record('k2-summary', parts, {merge: true});
    }
    const PEOPLE = {mgr: ['manager', 'Mira', 'Manager'], se: ['sectionEditor', 'Sid', 'Section'], au: ['author', 'Ava', 'Author'],
        ...(isOPS ? {} : {ed: ['editor', 'Edda', 'Editor'], pe: ['productionEditor', 'Prue', 'Prodeditor'], de: ['designer', 'Des', 'Designer'], ix: ['indexer', 'Ida', 'Indexer'], le: ['layoutEditor', 'Leo', 'Layout'], le2: ['layoutEditor', 'Lena', 'Layouttwo'], pr: ['proofreader', 'Pia', 'Proof'], tr: ['translator', 'Tara', 'Translator'], ce: ['copyeditor', 'Cora', 'Copyed'], se2: ['sectionEditor', 'Sue', 'Sectwo']}),
        ...(isOJS ? {ge: ['guestEditor', 'Gus', 'Guest']} : {}), ...(isOMP ? {ve: ['volumeEditor', 'Vic', 'Volume'], ca: ['chapterAuthor', 'Cat', 'Chapter']} : {})};
    const name = (k) => `${PEOPLE[k][1]} ${PEOPLE[k][2]}`;

    if (on('seed')) await sect('seed', async (o) => {
        const t = tag('u33v2'); const S = {t, subs: {}};
        const pub = {volume: 1, number: 1, year: 2025, published: true}; const fut = {volume: 1, number: 2, year: 2027};
        const ctx = await app.api.createContext({tag: t, context: {name: `K2 ${t}`, acronym: 'K2AC', contactName: 'K2 Contact', contactEmail: `${t}pc@mail.test`}, users: Object.entries(PEOPLE).map(([k, [r, g, f]]) => ({username: `${t}${k}`, roles: [r], givenName: g, familyName: f})), ...(isOJS ? {issues: [pub, fut]} : {}), ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {})});
        S.path = ctx.path || t;
        const P = (...ks) => ks.map((k) => ({username: `${t}${k}`, role: PEOPLE[k][0]}));
        const prod = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']}; const live = {...prod, published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {})};
        const list = 'productionReady'; const three = [{file: 'article.docx', list}, {file: 'notes.md', list}, {file: 'article.pdf', list}];
        const specs = isOPS ? {q: {participants: P('se')}, d: {participants: P('se'), decisions: ['decline']}, l: {participants: P('se'), published: true}} : {
            roles: {...prod, files: three, participants: P('se', 'de', 'ix', 'le', 'pr', 'tr', 'ce', ...(isOJS ? ['ge'] : ['ve', 'ca']))}, rolesA: {...prod, files: three, participants: P('ed', 'pe')}, rolesM: {...prod, participants: P('mgr')},
            empty: {...prod, participants: P('se')}, assign: {...prod, participants: P('se')}, disc: {...prod, participants: P('se', 'ed')}, disc2: {...prod, participants: P('se', 'ed')}, acc: {decisions: ['sendExternalReview', 'accept'], reviewRounds: [{reviewers: []}], participants: P('se')},
            ...(isOJS ? {galley: {...prod, participants: P('se')}, gdraft: {...prod, participants: P('se')}, gremote: {...prod, participants: P('se')}, gver: {...prod, participants: P('se')}, sched: {...prod, participants: P('se')}} : {index: {...prod, participants: P('se')}, sched: {...prod, participants: P('se', 'le')}}),
            w1: {...prod, participants: P('se')}, w2: {...prod, participants: P('se')}, w3: {...prod, participants: P('se')}, w4: {...prod, participants: P('se')}, w5: {...prod, participants: P('se')},
            late: {...prod, participants: P('se')}, late2: {...prod, participants: P('se')}, back: {decisions: ['skipExternalReview'], participants: P('se')}, cped: {decisions: ['skipExternalReview'], participants: P('se', 'le')}, subm: {participants: P('se')},
            files: {...prod, participants: P('se', 'le')}, publ: {...prod, participants: P('se')}, live: {...live, participants: P('se')}, two: {...prod, participants: P('se')}, three: {...prod, participants: P('se')}};
        for (const [k, spec] of Object.entries(specs)) {
            const title = `${k} k2 ${t}`;
            try { const r = await app.api.createSubmission({tag: `${t}${k}`, context: S.path, submitter: `${t}au`, title, ...spec}); S.subs[k] = {id: r.submissionId, pub: r.publicationId, title}; } catch (e) { S.subs[k] = {error: String(e.message).slice(0, 500)}; }
        }
        // further contributors without an account, copied from the first: seeding, no screen
        const more = (pubId, fams) => { const [first] = String(sql(app, `select author_id from authors where publication_id=${pubId} order by seq, author_id`)).split('\n'); fams.forEach((f, i) => { const id = String(sql(app, `insert into authors (email, include_in_browse, publication_id, seq, user_group_id) select 'x${i}${t}@mail.test', 1, publication_id, ${i + 1}, user_group_id from authors where author_id=${first} returning author_id`)).split('\n')[0]; sql(app, `insert into author_settings (author_id, locale, setting_name, setting_value) select ${id}, locale, setting_name, case when setting_name='familyName' then '${f}' else setting_value end from author_settings where author_id=${first}`); }); };
        if (!isOPS) { more(S.subs.two.pub, ['Bello']); more(S.subs.three.pub, ['Bello', 'Castro']); }
        fs.writeFileSync(seedFile, JSON.stringify(S, null, 2)); Object.assign(o, S);
        note(`K2 [${app.name}] ${RUN}: scratch context ${S.path}; ${Object.entries(S.subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
    });
    if (PARTS.length === 1 && on('seed')) return;
    const S = JSON.parse(fs.readFileSync(seedFile, 'utf8')); const u = (k) => (k === 'admin' ? 'admin' : `${S.t}${k}`); const mailOf = (k) => `${u(k)}@mail.test`;
    const at = (p) => app.url(`/index.php/${S.path}/en${p}`);
    const wf = (k, view = 'editorial', key = 'workflow_5') => at(`/dashboard/${view}?workflowSubmissionId=${S.subs[k].id}${key ? `&workflowMenuKey=${key}` : ''}`);
    const {page, close} = await launch(app);
    const errs = []; const bad = []; const asked = [];
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 260)); });
    page.on('pageerror', (e) => errs.push(`pageerror ${String(e.message).slice(0, 260)}`));
    page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 180)}`); });
    page.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 200)}`); await d.accept().catch(() => {}); });
    const marks = () => ({e: errs.length, b: bad.length, d: asked.length});
    const since = (m) => { const o = {}; if (errs.length > m.e) o.errors = errs.slice(m.e); if (bad.length > m.b) o.bad = bad.slice(m.b); if (asked.length > m.d) o.asked = asked.slice(m.d); return o; };
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`);
    const top = () => page.getByRole('dialog').last();
    const wait = async (ms = 700) => { await idle(page); await page.waitForTimeout(ms); await idle(page); };
    let who = null; const as = async (k) => { await signIn(page, u(k), {contextPath: S.path}); await idle(page); who = k; };
    async function settle() {
        await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 30000}).catch(() => {});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 20000}).catch(() => {});
        await wait(600);
        await page.locator('[id^="component-grid-queries-queriesgrid"]').first().waitFor({timeout: 6000}).catch(() => {}); await wait(300);
    }
    async function snap(label, m = marks()) {
        const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)})); const i = await wfInfo(page);
        record(`k2-${label}`, {...s, info: i, who}); await shot(page, `k2-${label}`).catch(() => {});
        const o = {boxes: i.boxes, files: i.files && i.files.rows, fileButtons: i.fileButtons, discussions: i.discussions, participants: i.participants, actions: i.actions};
        if (!i.panel) { o.noPanel = i.body; } if (i.heading && !/Production/i.test(i.heading)) o.heading = i.heading; if (i.others && i.others.length) o.others = i.others; if (s.notices && s.notices.length) o.notices = s.notices;
        return {...o, ...since(m)};
    }
    async function open(k, label, {view = 'editorial', key = 'workflow_5'} = {}) { const m = marks(); await page.goto('about:blank'); await page.goto(wf(k, view, key)); await settle(); return snap(label, m); }
    async function press(entry, label) {
        const l = panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${esc(entry)}\\s*$`)}).last(); if (!(await l.count())) return {missing: entry, menu: (await wfInfo(page)).menu};
        const m = marks(); await l.click({timeout: 10000}); await wait(900); await wait(300); return snap(label, m);
    }
    const boxes = async () => (await wfInfo(page)).boxes;
    /** The box on the page as it stands, after a press on another entry and back, and in a workflow opened anew. */
    async function reads(k, label) { const o = {samePage: await snap(`${label}-same`)}; o.samePage = {boxes: o.samePage.boxes, discussions: o.samePage.discussions, notices: o.samePage.notices}; await press('Title & Abstract', `${label}-away`); o.entryPressed = (await press('Production', `${label}-entry`)).boxes; const r = await open(k, `${label}-anew`); o.reopened = {boxes: r.boxes, discussions: r.discussions, participants: r.participants}; return o; }

    const shutMenu = async () => { await page.locator('[role="menu"][id^="headlessui-menu-items"]').press('Escape'); await page.waitForTimeout(400); };

    // --- the "Assign" window and a participant's row
    const editorUp = async (form) => { const id = await form.locator('textarea[name="message"]').getAttribute('id'); await page.waitForFunction((i) => { const e = window.tinymce && window.tinymce.get(i); return e && e.initialized; }, id, {timeout: 30000}); return id; };
    async function chooseMessage(form, template, words) {
        const id = await editorUp(form); const sel = form.locator('select[name="template"]'); const o = {offered: (await sel.locator('option').allInnerTexts()).map((x) => flat(x)), arrives: flat(await page.evaluate((i) => window.tinymce.get(i).getContent({format: 'text'}), id), 200)};
        if (template) { await sel.selectOption({label: o.offered.includes(template) ? (await sel.locator('option').allTextContents()).find((x) => x.trim() === template) : template}); await page.waitForFunction((i) => window.tinymce.get(i).getContent().length > 20, id, {timeout: 20000}); await idle(page); }
        if (words) { await page.frameLocator(`#${id}_ifr`).locator('body').click(); await page.keyboard.type(words); }
        o.message = flat(await page.evaluate((i) => window.tinymce.get(i).getContent({format: 'text'}), id), 900); return o;
    }
    async function assign(group, k, label, {template, words} = {}) {
        const o = {}; await panel().getByRole('button', {name: 'Assign', exact: true}).first().click(); const sel = page.locator('select[name="filterUserGroupId"]').last(); await sel.waitFor({timeout: 30000}); await wait(500);
        const form = page.getByRole('dialog').filter({has: page.locator('select[name="filterUserGroupId"]')}).last(); o.groups = (await sel.locator('option').allInnerTexts()).map((x) => flat(x));
        await sel.selectOption({label: (await sel.locator('option').allTextContents()).find((x) => new RegExp(`^${esc(group)}$`, 'i').test(x.trim())).trim()}); await form.locator('input[id^="namegrid-users-userselect-userselectgrid-"], input[name="name"]').first().fill(name(k)); await form.locator('form[id^="searchUserFilter"] button').first().click(); await wait(900);
        const row = form.locator('tr', {hasText: name(k)}).filter({has: page.locator('input[name="userId"]')}).first(); await row.waitFor({timeout: 20000}); await row.locator('input[name="userId"]').check({force: true}); await wait(300);
        o.message = await chooseMessage(form, template, words); await snap(`${label}-form`); const m = marks(); await form.getByRole('button', {name: 'OK', exact: true}).last().click(); await sel.waitFor({state: 'hidden', timeout: 30000}).catch(() => { o.stillOpen = true; }); await wait(1200); Object.assign(o, since(m)); return o;
    }
    async function rowDo(k, item, label) { const b = panel().getByRole('button', {name: new RegExp(`^${esc(name(k))}.*More Actions$`)}).first(); if (!(await b.count())) return {absent: name(k)}; await b.click(); await page.waitForTimeout(500); const items = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); if (!items.includes(item)) { await shutMenu(); return {items, missing: item}; } await page.getByRole('menuitem', {name: item, exact: true}).click(); await wait(1200); return {items}; }
    async function notify(k, template, label) {
        const o = await rowDo(k, 'Notify', label); if (o.absent || o.missing) return o; const form = page.getByRole('dialog').filter({has: page.locator('textarea[name="message"]')}).last(); o.message = await chooseMessage(form, template); await snap(`${label}-form`);
        const m = marks(); const b = form.locator('button[type="submit"], button.submitFormButton').last(); o.pressed = flat(await b.innerText()); await b.click(); await page.locator('textarea[name="message"]').last().waitFor({state: 'hidden', timeout: 30000}).catch(() => { o.stillOpen = true; }); await wait(1200); Object.assign(o, since(m)); return o;
    }
    async function mails(k, from = 0) { await page.waitForTimeout(1500); const r = await app.mail._search({to: mailOf(k)}); const out = []; for (const x of (r.messages || []).filter((y) => new Date(y.Created) >= new Date(from))) { const f = await app.mail.fullMessage(x.ID); out.push({from: f.From && `${f.From.Name} <${f.From.Address}>`, subject: f.Subject, text: flat(String(f.Text).replace(/validate=\S+/g, 'validate=…'), 1600), tail: flat(String(f.Text).replace(/validate=\S+/g, 'validate=…').slice(-420), 420), links: [...String(f.HTML || '').matchAll(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((x) => ({text: flat(x[2].replace(/<[^>]+>/g, ''), 80), href: x[1].replace(/&amp;/g, '&')}))}); } return out; }
    const slim = (ms) => ms.map((x) => ({...x, links: x.links.map((l) => `${l.text} -> ${rel(l.href).replace(/validate=[^&]+/, 'validate=…')}`)}));
    /** The Tasks window from the dashboard: its rows; one ticked and "Delete" pressed when asked. */
    async function tasks(k, label, del) {
        await as(k); await page.goto('about:blank'); await page.goto(at(`/dashboard/${['au', 'tr', 've', 'ca'].includes(k) ? 'mySubmissions' : 'editorial'}`)); await wait(600); const o = {}; const bell = page.getByRole('button', {name: /^Tasks( \d+)?$/}).first(); o.bell = flat(await bell.innerText()); await bell.click(); const g = page.locator('[role="dialog"]:visible').last(); await g.locator('.pkp_controllers_grid').first().waitFor({timeout: 30000}); await wait(700);
        const rows = async () => (await g.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 260)); o.rows = await rows(); await snap(`${label}-tasks`);
        if (del) { const r = g.locator('tr.gridRow').filter({hasText: del}).first(); await r.locator('input[type=checkbox]').check(); const m = marks(); await g.getByRole('link', {name: 'Delete', exact: true}).click(); await wait(1200); o.afterDelete = await rows(); o.asked = {...since(m), windows: await page.locator('[data-cy="dialog"]:visible').count()}; await snap(`${label}-tasks-deleted`); await page.reload(); await wait(600); await page.getByRole('button', {name: /^Tasks( \d+)?$/}).first().click(); await wait(1500); o.afterReload = await rows(); }
        return o;
    }
    async function log(k, label) { await open(k, `${label}-prelog`); await panel().getByRole('button', {name: 'Activity Log', exact: true}).first().click(); await wait(2000); await snap(`${label}-log`); return (await page.locator('[role="dialog"] tr.gridRow').allInnerTexts()).map((x) => flat(x, 200)); }

    // --- the publication pages
    const right = async (n, label) => { const b = region('controls-right').getByRole('button', {name: n, exact: true}).first(); if (!(await b.count())) return {missing: n, offered: (await region('controls-right').getByRole('button').allInnerTexts()).map((x) => flat(x))}; await loc(page, `publication page: "${n}"`, b); const m = marks(); await b.click(); await wait(1400); return {pressed: n, ...(await snap(label, m)).others && {window: flat(await top().innerText(), 300)}, ...since(m)}; };
    async function publish(k, label, issue = 'Vol. 1 No. 1') {
        await open(k, `${label}-0`); const o = {open: await press('Title & Abstract', `${label}-ta`)}; delete o.open; o.press = await right(isOJS ? 'Schedule For Publication' : 'Publish', `${label}-press`); if (o.press.missing) o.press = await right('Publish', `${label}-press`); if (o.press.missing) return o;
        const sel = top().locator('select[name="issueId"]'); if (isOJS && await sel.count()) { const v = await sel.locator('option').evaluateAll((os, x) => (os.find((y) => y.textContent.includes(x)) || {}).value, issue); await sel.selectOption(v); await top().locator('.pkpFormPage__footer button').last().click(); await wait(2200); await snap(`${label}-issue`); }
        const b = page.locator('.pkpWorkflow__publishModal').last().locator('.pkpFormPage__footer button').last(); o.window = flat(await page.locator('.pkpWorkflow__publishModal').last().innerText(), 400); o.button = flat(await b.innerText()); const m = marks(); await b.click(); await wait(2500); o.header = (await wfInfo(page)).header; Object.assign(o, since(m)); await snap(`${label}-done`); o.entry = (await press('Production', `${label}-entry`)).boxes; return o;
    }
    async function takeBack(k, n, label) { await open(k, `${label}-0`); await press('Title & Abstract', `${label}-ta`); const o = {press: await right(n, `${label}-ask`)}; if (o.press.missing) return o; const m = marks(); await page.locator('[data-cy="dialog"]').last().getByRole('button', {name: n, exact: true}).click(); await wait(2500); o.header = (await wfInfo(page)).header; Object.assign(o, since(m)); o.entry = (await press('Production', `${label}-entry`)).boxes; return o; }
    async function setDate(k, value, label) { await open(k, `${label}-0`); await press('Catalog Entry', `${label}-ce`); const f = region('primary-items').locator('[name="datePublished"]').first(); const was = await f.inputValue(); await f.fill(value); await f.blur(); const m = marks(); await region('primary-items').locator('.pkpFormPage__footer button').last().click(); await wait(2000); const r = await snap(`${label}-saved`, m); return {was, now: value, bad: r.bad, errors: r.errors, stored: String(sql(app, `select coalesce(date_published::text,'-'), status from publications where publication_id=${S.subs[k].pub}`))}; }
    /** A decision's wizard to its end, every email skipped. */
    async function decide(button, label) {
        const o = {steps: []}; await region('action-items').getByRole('button', {name: button, exact: true}).click(); await wait(1500);
        for (let i = 0; i < 6; i++) {
            await snap(`${label}-step${i}`); const main = page.getByRole('main'); const rec = main.getByRole('button', {name: 'Record Decision', exact: true}); const skip = main.getByRole('button', {name: 'Skip this email', exact: true});
            if (await skip.count() && await skip.first().isVisible()) { o.steps.push('Skip this email'); await skip.first().click(); await wait(900); } else if (await rec.count() && await rec.first().isVisible()) { o.steps.push('Record Decision'); await rec.first().click(); await wait(2500); break; } else { o.steps.push('Continue'); await main.getByRole('button', {name: 'Continue', exact: true}).first().click(); await wait(900); }
        }
        o.done = flat(await page.locator('[role="dialog"]:visible').last().innerText().catch(() => null), 300); await snap(`${label}-done`); return o;
    }

    // --- the file list
    const table = () => region('primary-items').getByRole('table', {name: 'Production Ready Files'}).first();
    const fileRow = (t) => table().locator('tbody tr').filter({hasText: t}).first();
    async function fileMenu(t, item) { const b = fileRow(t).locator('button').last(); if (!(await b.count())) return 'no menu'; const n = await b.getAttribute('aria-label') || flat(await b.innerText()); await b.click(); await page.waitForTimeout(500); const items = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); if (item) { await page.getByRole('menuitem', {name: item, exact: true}).click(); await wait(1300); } else await shutMenu(); return `${n}: ${items.join(' / ')}`; }
    const wiz = () => page.getByRole('dialog').filter({has: page.locator('[id^="fileUploadWizard"]')}).last();
    async function openWizard() { await region('primary-items').getByRole('button', {name: 'Upload', exact: true}).first().click(); await page.locator('input[type="file"]').last().waitFor({state: 'attached', timeout: 30000}); await wait(700); }
    async function chooseFile(f) { const g = page.locator('select[id^="genreId"]').last(); if (await g.count() && await g.isVisible()) { const v = await g.locator('option').evaluateAll((os) => (os.find((x) => x.value) || {}).value); await g.selectOption(v); await wait(400); } await page.locator('input[type="file"]').last().setInputFiles(D_fx(f)); await page.waitForTimeout(900); await wait(1000); }
    const D_fx = (f) => require('path').join(__dirname, '../../../../../apps/ojs/playwright/fixtures/files', f);
    async function wizPress(n) { const b = page.getByRole('button', {name: n, exact: true}).last(); await b.waitFor({timeout: 20000}); await page.waitForFunction((e) => !e.disabled, await b.elementHandle(), {timeout: 20000}); await b.click(); await wait(1600); }
    const rowsNow = async () => { const i = await wfInfo(page); return {rows: i.files && i.files.rows, buttons: i.fileButtons, boxes: i.boxes}; };
    async function download(l) { const d = page.waitForEvent('download', {timeout: 30000}).catch(() => null); await l.click(); const x = await d; await wait(500); return x ? x.suggestedFilename() : {none: page.url()}; }

    // --- {OJS} the "Galleys" page
    const gm = () => panel().locator('[data-cy="galley-manager"]').first(); const gform = () => page.locator('form[id$="GalleyForm"]').last();
    async function galleyOpen(k, label) { await open(k, `${label}-0`); return press('Galleys', `${label}-page`); }
    async function galleyAdd(lbl, {file, remote} = {}) {
        await gm().getByRole('button', {name: 'Add galley', exact: true}).click(); await gform().locator('[name="label"]').waitFor({timeout: 30000}); await wait(500); await gform().locator('[name="label"]').fill(lbl); const o = {};
        if (remote) { await gform().locator('input[name="remotelyHostedContent"]').check(); await wait(400); await gform().locator('[name="urlRemote"]').fill('https://example.org/article.pdf'); }
        await gform().getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(1800); o.window = flat(await top().locator('h1, h2').first().innerText().catch(() => null)); if (remote) return o;
        await page.locator('input[type="file"]').last().waitFor({state: 'attached', timeout: 30000}); await wait(500); if (!file) { await top().getByRole('button', {name: 'Close', exact: true}).first().click(); await wait(1500); return o; }
        await chooseFile(file); for (const b of ['Continue', 'Continue', 'Complete']) await wizPress(b); await wait(700); return o;
    }
    async function galleyDelete(lbl) { await gm().locator('tbody tr').filter({hasText: lbl}).first().getByRole('button', {name: /More Actions/}).click(); await page.waitForTimeout(500); await page.getByRole('menuitem', {name: 'Delete', exact: true}).click(); await wait(900); await page.locator('[data-cy="dialog"]').last().getByRole('button', {name: 'OK', exact: true}).click(); await wait(2000); return (await gm().locator('tbody tr').allInnerTexts()).map((x) => flat(x, 80)); }
    /** After something done on "Galleys": the entry pressed on the same page, then the workflow opened anew. */
    async function afterGalley(k, label) { const o = {rows: (await gm().locator('tbody tr').allInnerTexts()).map((x) => flat(x, 80)), entryPressed: (await press('Production', `${label}-entry`)).boxes}; o.reopened = (await open(k, `${label}-anew`)).boxes; return o; }

    try {
        if (!isOPS && on('roles')) await sect('roles', async (o) => {
            const authors = ['au', 'tr', 've', 'ca'];
            for (const k of ['admin', 'mgr', 'ed', 'pe', 'se', 'ge', 'de', 'ix', 'le', 'pr', 'ce', ...authors]) {
                if (k !== 'admin' && !PEOPLE[k]) continue;
                try {
                    await as(k); const r = await open('roles', `ro-${k}`, {view: authors.includes(k) ? 'mySubmissions' : 'editorial'}); o[k] = {boxes: r.boxes, fileButtons: r.fileButtons, files: r.files, columns: (((await wfInfo(page)).files) || {}).columns, noPanel: r.noPanel, others: r.others, errors: r.errors, bad: r.bad};
                    if (r.files) o[k].menus = {docx: await fileMenu('article.docx'), md: await fileMenu('notes.md'), pdf: await fileMenu('article.pdf')};
                } catch (e) { o[k] = {failed: String(e.message).slice(0, 300)}; }
            }
            for (const [k, s] of [['ed', 'rolesA'], ['pe', 'rolesA'], ['mgr', 'rolesA'], ['mgr', 'rolesM']]) { if (S.subs[s].error) { o[`${k}@${s}`] = S.subs[s].error; continue; } await as(k); const r = await open(s, `ro-${k}-${s}`); o[`${k}@${s}`] = {boxes: r.boxes, participants: r.participants}; }
        });

        if (!isOPS && on('empty')) await sect('empty', async (o) => {
            const from = Date.now() - 1000; await as('se'); o.before = (await open('empty', 'em-0')).boxes; o.assign = await assign('Layout Editor', 'le2', 'em', {}); o.reads = await reads('empty', 'em');
            await page.waitForTimeout(4000); o.mail = slim(await mails('le2', from)); o.tasks = await tasks('le2', 'em-le2');
        });

        if (!isOPS && on('assign')) await sect('assign', async (o) => {
            const jobs = [['assign', 'Layout Editor', 'le', 'Ready for Production', 'Galleys Complete', /asked to review layouts/], ...(isOMP ? [['index', 'Indexer', 'ix', 'Index Requested', 'Index Completed', /asked to create an index/]] : [])];
            for (const [k, group, w, ask, done] of jobs) {
                const x = {}; o[k] = x; let from = Date.now() - 1000; await as('se'); x.before = (await open(k, `as-${k}-0`)).boxes; x.assign = await assign(group, w, `as-${k}`, {template: ask}); x.reads = await reads(k, `as-${k}`); const ms = await mails(w, from); x.mail = slim(ms); x.tasks = await tasks(w, `as-${k}-${w}`);
                // the email's links and the two Tasks rows, pressed as the assignee
                x.links = {}; for (const l of (ms[0] ? ms[0].links : [])) if (!x.links[l.text]) { const m = marks(); await page.goto('about:blank'); await page.goto(l.href); await wait(1500); const i = await wfInfo(page); x.links[l.text] = {url: rel(page.url()).replace(/validate=[^&]+/, 'validate=…'), title: await page.title(), panel: i.panel, header: flat(i.header, 120), heading: i.heading, body: i.panel ? undefined : i.body, ...since(m)}; await snap(`as-${k}-link${Object.keys(x.links).length}`); }
                for (const n of [0, 1]) { await page.goto('about:blank'); await page.goto(at('/dashboard/editorial')); await wait(600); await page.getByRole('button', {name: /^Tasks( \d+)?$/}).first().click(); await wait(1500); const r = page.locator('[role="dialog"]:visible').last().locator('tr.gridRow').nth(n); if (!(await r.count())) continue; const m = marks(); await r.locator('a').first().click(); await wait(2500); const i = await wfInfo(page); x[`row${n}`] = {url: rel(page.url()), heading: i.heading, others: i.others, ...since(m)}; await snap(`as-${k}-row${n}`); }
                from = Date.now() - 1000; await open(k, `as-${k}-w`); x.complete = await notify('se', done, `as-${k}-done`); x.completeMail = slim(await mails('se', from)); x.tasksAfterComplete = (await tasks(w, `as-${k}-after`)).rows; await as('se'); const e = await open(k, `as-${k}-se-after`); x.entryAfterComplete = {boxes: e.boxes, discussions: e.discussions}; x.log = await log(k, `as-${k}`);
            }
        });

        if (!isOPS && on('disc')) await sect('disc', async (o) => {
            await as('ed'); o.before = (await open('disc', 'di-0')).boxes; // the assigned Editor: "Delete" is for manager-level people alone
             const add = async (subject) => { const m = marks(); const r = await D.addDiscussion(page, {tickNames: [name('au')], subject, message: `Words of ${subject}`}); return {status: r.status, open: r.formStillOpen, notListed: r.notListed, ...since(m)}; };
            const del = async (subject) => { const {actions, strip} = await D.rowActions(page, subject); const m = marks(); await strip.locator('a:visible').filter({hasText: /^\s*Delete\s*$/}).first().click(); await wait(1000); const c = await D.readConfirm(page); await snap(`di-del-${subject.slice(-1)}`); await c.dlg.getByRole('button', {name: 'OK', exact: true}).click(); await wait(2000); return {actions, ask: c.text, ...since(m)}; };
            o.add1 = await add('Talk 1'); o.after1 = await reads('disc', 'di-1'); o.add2 = await add('Talk 2'); o.del1 = await del('Talk 1'); o.afterDel1 = await reads('disc', 'di-2'); o.del2 = await del('Talk 2'); o.afterDel2 = await reads('disc', 'di-3'); await as('se'); o.seAfterDel2 = (await open('disc', 'di-3se')).boxes;
            // "Add discussion" left with "Cancel"
            await as('ed'); await open('disc2', 'dj-0'); const form = await D.openAdd(page); await form.locator('a.cancelButton, a:has-text("Cancel")').last().click(); await wait(1500); o.cancelled = await reads('disc2', 'dj-1');
        });

        if (isOJS && on('galley')) await sect('galley', async (o) => {
            await as('se'); const g = {}; o.file = g; g.before = (await open('galley', 'ga-0')).boxes; await galleyOpen('galley', 'ga'); g.add = await galleyAdd('PDF', {file: 'article.pdf'}); g.after = await afterGalley('galley', 'ga-1'); await galleyOpen('galley', 'ga-d'); await galleyDelete('PDF'); g.afterDelete = await afterGalley('galley', 'ga-2');
            // a second look with a discussion on the stage
            await D.addDiscussion(page, {tickNames: [name('au')], subject: 'Galley talk', message: 'Words'}); await galleyOpen('galley', 'ga-e'); await galleyAdd('PDF2', {file: 'article.pdf'}); g.withTalk = await afterGalley('galley', 'ga-3'); await galleyOpen('galley', 'ga-f'); await galleyDelete('PDF2'); g.withTalkDeleted = await afterGalley('galley', 'ga-4');
            const d = {}; o.noFile = d; await galleyOpen('gdraft', 'gd'); d.add = await galleyAdd('Bare'); d.after = await afterGalley('gdraft', 'gd-1');
            const r = {}; o.remote = r; await galleyOpen('gremote', 'gr'); r.add = await galleyAdd('Remote', {remote: true}); r.after = await afterGalley('gremote', 'gr-1');
        });

        // the newest version decides: version 1 with a galley published, version 2 made, its galley deleted, one added
        if (isOJS && on('version')) await sect('version', async (v) => {
            await as('se'); await galleyOpen('gver', 'gv'); await galleyAdd('PDF', {file: 'article.pdf'}); v.v1 = await afterGalley('gver', 'gv-1'); await as('mgr'); v.publish = await publish('gver', 'gv-p'); await press('Title & Abstract', 'gv-c0'); v.create = await right('Create New Version', 'gv-c'); await page.locator('[data-cy="dialog"]').last().getByRole('button', {name: 'Yes', exact: true}).click(); await wait(2500); await snap('gv-created');
            await as('se'); v.v2 = (await open('gver', 'gv-2')).boxes; await press('Galleys', 'gv-g2'); v.v2galleys = (await gm().locator('tbody tr').allInnerTexts()).map((x) => flat(x, 80)); v.v2buttons = (await gm().getByRole('button').allInnerTexts()).map((x) => flat(x)); v.deleted = await galleyDelete('PDF').catch((e) => String(e.message).slice(0, 200)); v.afterDelete = await afterGalley('gver', 'gv-3'); await press('Galleys', 'gv-g3'); v.add = await galleyAdd('PDF v2', {file: 'article.pdf'}).catch((e) => String(e.message).slice(0, 200)); v.afterAdd = await afterGalley('gver', 'gv-4');
        });

        if (!isOPS && on('words')) await sect('words', async (o) => {
            await as('se'); const list = [['w1', 'le', 'Layout Editor', 'Discussion (Production)'], ['w2', 'pr', 'Proofreader', 'Assign Editor'], ['w3', 'le', 'Layout Editor', 'Galleys Complete'], ['w4', 'le', 'Layout Editor', null, 'Own words, no template'], ['w5', 'pr', 'Proofreader', 'Ready for Production']];
            for (const [k, w, group, template, words] of list) { const x = {}; o[template || 'own words'] = x; const from = Date.now() - 1000; await open(k, `wo-${k}-0`); const a = await assign(group, w, `wo-${k}`, {template, words}); x.stillOpen = a.stillOpen; x.bad = a.bad; x.offered = a.message.offered; x.message = flat(a.message.message, 160); x.same = await boxes(); const r = await open(k, `wo-${k}-1`); x.reopened = r.boxes; x.discussions = r.discussions; x.mail = (await mails(w, from)).map((m) => m.subject); }
            for (const w of ['le', 'pr']) o[`tasks ${w}`] = (await tasks(w, `wo-${w}`)).rows;
        });

        if (!isOPS && on('late')) await sect('late', async (o) => {
            const edGroup = isOJS ? 'Journal editor' : 'Press editor'; const seGroup = isOJS ? 'Section editor' : 'Series editor';
            await as('se'); await open('late', 'la-0'); o.assign = await assign(seGroup, 'se2', 'la-se2', {}); await assign(edGroup, 'ed', 'la-ed', {}); const read = async (k, l, ws) => { const x = {}; for (const w of ws) { await as(w); x[w] = (await open(k, `la-${l}-${w}`)).boxes; } return x; };
            o.assignedEmpty = await read('late', 'empty', ['se', 'se2', 'ed']); await as('se'); await open('late', 'la-1'); await assign('Layout Editor', 'le2', 'la-le2', {}); o.afterAnotherEmpty = await read('late', 'empty2', ['se2', 'ed']);
            await as('se'); await open('late', 'la-2'); await D.addDiscussion(page, {tickNames: [name('au')], subject: 'Late talk', message: 'Words'}); o.afterDiscussion = await read('late', 'talk', ['se', 'se2', 'ed']);
            // both editors taken off the submission: the manager-level one still opens it
            await as('mgr'); await open('late', 'la-3'); const remove = async (w) => { const r = await rowDo(w, 'Remove', `la-rm-${w}`); r.ask = flat(await top().innerText(), 200); await snap(`la-rm-${w}`); const m = marks(); await top().getByRole('button', {name: 'OK', exact: true}).last().click(); await wait(2000); return {...r, ...since(m)}; };
            o.remove = await remove('ed'); o.removedParticipants = (await open('late', 'la-4')).participants; o.afterRemoved = await read('late', 'removed', ['ed', 'se', 'mgr']); await as('mgr'); await open('late', 'la-5'); await D.rowActions(page, 'Late talk').then(({strip}) => strip.locator('a:visible').filter({hasText: /^\s*Delete\s*$/}).first().click()); await wait(1000); await (await D.readConfirm(page)).dlg.getByRole('button', {name: 'OK', exact: true}).click(); await wait(2000); o.afterRemovedAndDeleted = await read('late', 'removed2', ['ed', 'se']);
            // an editor assigned with a message
            await as('se'); await open('late2', 'lb-0'); o.assignMessage = await assign(edGroup, 'ed', 'lb-ed', {template: 'Assign Editor'}); o.assignedMessage = await read('late2', 'message', ['se', 'ed']);
        });

        if (!isOPS && on('back')) await sect('back', async (o) => {
            await as('se'); const both = async (l) => { const x = {production: await open('back', `ba-${l}-prod`)}; x.copyediting = await press('Copyediting', `ba-${l}-ce`); return {production: {boxes: x.production.boxes, files: x.production.files, actions: x.production.actions, heading: x.production.heading, primary: x.production.boxes.length ? undefined : flat((await wfInfo(page)).primary, 200)}, copyediting: {boxes: x.copyediting.boxes, actions: x.copyediting.actions}}; };
            o.inCopyediting = await both('0'); await open('back', 'ba-1', {key: 'workflow_4'}); o.send = await decide('Send To Production', 'ba-send'); o.arrived = await both('1'); await as('mgr'); o.arrivedMgr = await both('1m'); await as('se'); await open('back', 'ba-2'); o.back = await decide('Back To Copyediting', 'ba-back'); o.returned = await both('2'); await as('mgr'); o.returnedMgr = await both('2m');
            await as('au'); o.returnedAuthor = (await open('back', 'ba-2au', {view: 'mySubmissions'})).boxes;
            // accepted from review: the Copyediting notice before and after
            await as('se'); o.accepted = (await open('acc', 'ba-acc0', {key: 'workflow_4'})).boxes; await decide('Send To Production', 'ba-acc-send'); o.acceptedSent = {production: (await open('acc', 'ba-acc1')).boxes, copyediting: (await press('Copyediting', 'ba-acc2')).boxes};
            // never before: a submission in Copyediting and one in Submission, read by each level
            for (const [k, w] of [['cped', 'se'], ['cped', 'mgr'], ['cped', 'le'], ['cped', 'au'], ['subm', 'se'], ['subm', 'mgr'], ['subm', 'au']]) { await as(w); const v = w === 'au' ? 'mySubmissions' : 'editorial'; const r = await open(k, `ba-${k}-${w}`, {view: v}); const p = await press('Production', `ba-${k}-${w}-pressed`); o[`${k} ${w}`] = {opened: r.boxes, pressed: p.missing ? p : p.boxes, primary: flat((await wfInfo(page)).primary, 200)}; }
        });

        if (!isOPS && on('files')) await sect('files', async (o) => {
            await as('se'); await open('files', 'fi-0'); o.empty = await rowsNow(); await loc(page, 'Production Ready Files: "Upload"', region('primary-items').getByRole('button', {name: 'Upload', exact: true}));
            await openWizard(); o.wizard = {text: flat(await wiz().innerText(), 500), title: flat(await wiz().locator('h1, h2').first().innerText())}; await snap('fi-wiz0'); const shut = async (l) => { const m = marks(); await top().getByRole('button', {name: 'Close', exact: true}).first().click(); await wait(1500); const windows = (await wfInfo(page)).others.map((x) => flat(x, 200)); await snap(`fi-${l}-closed`); return {windows, ...since(m), same: await rowsNow(), reopened: (await open('files', `fi-${l}-anew`)).files}; };
            o.closeNothing = await shut('w0'); await openWizard(); await chooseFile('notes.md'); await snap('fi-wiz1'); o.closeStep1 = await shut('w1'); await openWizard(); await chooseFile('article.docx'); await wizPress('Continue'); o.step2 = flat(await wiz().innerText(), 400); await snap('fi-wiz2'); const nameBox = () => wiz().locator('input[type="text"][name^="name"]').first(); await nameBox().fill('Caret in.docx'); o.closeStep2caretIn = await shut('w2');
            await openWizard(); await chooseFile('article.pdf'); await wizPress('Continue'); await nameBox().fill('Caret out.pdf'); await nameBox().blur(); await page.waitForTimeout(400); o.closeStep2caretOut = await shut('w3');
            await openWizard(); await chooseFile('article.pdf'); await wizPress('Continue'); await nameBox().fill('Finished.pdf'); await wizPress('Continue'); o.step3 = flat(await wiz().innerText(), 300); await snap('fi-wiz3'); await wizPress('Complete'); o.finished = {same: await rowsNow(), reopened: (await open('files', 'fi-1')).files};
            o.nameLink = await download(fileRow('Finished.pdf').locator('a').first()); const all = region('primary-items').getByText('Download All Files', {exact: true}).first(); await loc(page, 'Production Ready Files: "Download All Files"', all); o.all = {tag: await all.evaluate((e) => (e.closest('a,button') || e).tagName), file: await download(all)};
            o.edit = {menu: await fileMenu('Finished.pdf', 'Edit')}; await snap('fi-edit'); o.edit.window = flat(await top().innerText(), 400); const eb = top().locator('input[type="text"][name^="name"]').first(); await eb.fill('Unsaved.pdf'); await eb.blur(); await page.waitForTimeout(300); let m = marks(); await top().getByRole('button', {name: 'Close', exact: true}).first().click(); await wait(1500); o.edit.closed = {...since(m), rows: (await rowsNow()).rows}; await open('files', 'fi-2'); await fileMenu('Finished.pdf', 'Edit'); await top().locator('input[type="text"][name^="name"]').first().fill('Renamed.pdf'); m = marks(); await top().getByRole('button', {name: /^(Save|OK)$/}).last().click(); await wait(2000); await snap('fi-edit-saved'); o.edit.saved = {...since(m), rows: (await rowsNow()).rows, reopened: (await open('files', 'fi-3')).files};
            o.info = {menu: await fileMenu('Renamed.pdf', 'More Information')}; await snap('fi-info'); o.info.window = flat(await top().innerText(), 300); await open('files', 'fi-4');
            o.del = {menu: await fileMenu('Renamed.pdf', 'Delete')}; await snap('fi-del'); o.del.window = flat(await top().innerText(), 300); o.del.title = flat(await top().locator('h1, h2').first().innerText()); await top().getByRole('button', {name: 'Cancel', exact: true}).click(); await wait(900); o.del.cancelled = (await rowsNow()).rows; await fileMenu('Renamed.pdf', 'Delete'); m = marks(); await top().getByRole('button', {name: 'OK', exact: true}).click(); await wait(2000); o.del.ok = {...since(m), ...(await rowsNow())}; o.del.reopened = await open('files', 'fi-5'); await snap('fi-del-ok');
            const left = (await rowsNow()).rows || []; for (let i = 0; i < left.length && !/No Items/.test(((await rowsNow()).rows || ['No Items'])[0]); i++) { await table().locator('tbody tr').first().locator('button').last().click(); await page.waitForTimeout(500); await page.getByRole('menuitem', {name: 'Delete', exact: true}).click(); await wait(900); await top().getByRole('button', {name: 'OK', exact: true}).click(); await wait(1800); } o.emptied = await rowsNow();
            // the Layout Editor's own turn: upload, edit offered, delete
            await as('le'); await open('files', 'fi-le'); await openWizard(); await chooseFile('notes.md'); for (const b of ['Continue', 'Continue', 'Complete']) await wizPress(b); o.le = {uploaded: await rowsNow(), all: await download(region('primary-items').getByText('Download All Files', {exact: true}).first()), name: await download(fileRow('notes.md').locator('a').first())}; o.le.del = await fileMenu('notes.md', 'Delete'); await top().getByRole('button', {name: 'OK', exact: true}).click(); await wait(2000); o.le.deleted = await rowsNow();
        });

        if (!isOPS && on('wizcancel')) await sect('wizcancel', async (o) => {
            await as('se'); await open('files', 'wc-0'); o.before = (await rowsNow()).rows; const steps = [['step1', []], ['step2', ['Continue']], ['step3', ['Continue', 'Continue']]];
            for (const [l, presses] of steps) { await openWizard(); await chooseFile('notes.md'); for (const b of presses) await wizPress(b); const m = marks(); const c = page.locator('[role="dialog"]:visible').last().locator('a:visible, button:visible').filter({hasText: /^\s*Cancel\s*$/}).last(); await c.click(); await wait(2000); o[l] = {...since(m), windows: (await wfInfo(page)).others.map((x) => flat(x, 160)), same: (await rowsNow()).rows}; await snap(`wc-${l}`); o[l].reopened = (await open('files', `wc-${l}-anew`)).files; }
            await openWizard(); await chooseFile('article.pdf'); await wizPress('Continue'); const m = marks(); await page.reload(); await settle(); o.reload = {...since(m), rows: (await rowsNow()).rows}; await snap('wc-reload');
        });

        if (!isOPS && on('pub')) await sect('pub', async (o) => {
            const all = async (k, l) => { const x = {}; for (const w of isOJS ? ['se', 'mgr', 'au'] : ['se', 'mgr', 'au', 'le']) { if (w === 'le' && k !== 'sched') continue; await as(w); const r = await open(k, `pu-${l}-${w}`, {view: w === 'au' ? 'mySubmissions' : 'editorial'}); x[w] = r.boxes; if (w === 'se') x.primary = flat((await wfInfo(page)).primary, 260); } await as('mgr'); return x; };
            o.live = await all('live', 'live'); await as('mgr'); o.liveUnpublish = await takeBack('live', 'Unpublish', 'pu-lu'); o.liveUnpublished = await all('live', 'live-u');
            o.publish = await publish('publ', 'pu-p'); o.published = await all('publ', 'p'); o.unpublish = await takeBack('publ', 'Unpublish', 'pu-u'); o.unpublished = await all('publ', 'u'); if (isOMP) { o.again = await publish('publ', 'pu-a'); o.republished = await all('publ', 'a'); }
            if (isOMP) o.date = await setDate('sched', '2031-05-05', 'pu-d'); if (isOMP) o.dateOnly = await all('sched', 'd'); o.schedule = await publish('sched', 'pu-s', 'Vol. 1 No. 2'); o.scheduled = await all('sched', 's'); o.unschedule = await takeBack('sched', 'Unschedule', 'pu-su'); o.unscheduled = await all('sched', 'su'); if (isOMP) { o.emptied = await setDate('sched', '', 'pu-e'); o.dateEmptied = await all('sched', 'e'); }
            // the assignees' tasks once the item is published
            const jobs = isOMP ? [['assign', 'le', 'asked to review layouts'], ['index', 'ix', 'asked to create an index']] : [['assign', 'le', 'asked to review layouts']]; for (const [k, w, del] of jobs) { const x = {}; o[`tasks ${w}`] = x; if (isOJS) { await as('le'); await galleyOpen(k, 'pu-tg'); x.leGalley = await galleyAdd('LE PDF', {file: 'article.pdf'}); x.afterGalley = await tasks(w, `pu-${w}-g`); } await as('mgr'); x.publish = await publish(k, `pu-t-${k}`); x.afterPublish = (await tasks(w, `pu-${w}`)).rows; x.del = await tasks(w, `pu-${w}-del`, del); }
        });

        if (!isOPS && on('refs')) await sect('refs', async (o) => {
            for (const k of ['two', 'three']) { const from = Date.now() - 1000; await as('se'); await open(k, `re-${k}`); await assign('Proofreader', 'pr', `re-${k}`, {template: 'Ready for Production'}); const m = slim(await mails('pr', from)); o[k] = m.map((x) => ({subject: x.subject, tail: x.tail, links: x.links})); }
            const from = Date.now() - 1000; await as('se'); await open('three', 're-tr'); await assign('Translator', 'tr', 're-tr', {template: 'Ready for Production'}); const ms = await mails('tr', from); o.translator = {mail: slim(ms), tasks: await tasks('tr', 're-tr')}; const l = ms[0] && ms[0].links.find((x) => /^#\d+/.test(x.text)); if (l) { const m = marks(); await page.goto('about:blank'); await page.goto(l.href); await wait(1500); const i = await wfInfo(page); o.translator.link = {url: rel(page.url()), title: await page.title(), panel: i.panel, heading: i.heading, body: i.body, others: i.others, ...since(m)}; await snap('re-tr-link'); }
            // the Translator's own two Tasks rows, pressed
            for (const n of [0, 1]) { await page.goto('about:blank'); await page.goto(at('/dashboard/mySubmissions')); await wait(600); await page.getByRole('button', {name: /^Tasks( \d+)?$/}).first().click(); await wait(1500); const r = page.locator('[role="dialog"]:visible').last().locator('tr.gridRow').nth(n); const m = marks(); const row = flat(await r.innerText(), 80); await r.locator('a').first().click(); await wait(2500); const i = await wfInfo(page); o.translator[`row${n}`] = {row, url: rel(page.url()), panel: i.panel, heading: i.heading, body: i.body, others: i.others, ...since(m)}; await snap(`re-tr-row${n}`); }
        });

        if (isOPS && on('control')) await sect('control', async (o) => {
            for (const k of ['q', 'd', 'l']) for (const w of ['mgr', 'se', 'au', 'admin']) { await as(w); const r = await open(k, `co-${k}-${w}`, {view: w === 'au' ? 'mySubmissions' : 'editorial'}); const i = await wfInfo(page); o[`${k} ${w}`] = {boxes: r.boxes, files: r.files, fileButtons: r.fileButtons, heading: i.heading, primary: flat(i.primary, 160), actions: r.actions, noPanel: r.noPanel, menu: i.menu}; }
            await as('mgr'); await open('q', 'co-assign'); await panel().getByRole('button', {name: 'Assign', exact: true}).first().click(); await page.locator('select[name="filterUserGroupId"]').last().waitFor({timeout: 30000}); await wait(600); o.groups = (await page.locator('select[name="filterUserGroupId"]').last().locator('option').allInnerTexts()).map((x) => flat(x)); o.messages = (await page.locator('select[name="template"]').last().locator('option').allInnerTexts()).map((x) => flat(x)); await snap('co-assign-form');
        });
    } finally { await close(); }
});
