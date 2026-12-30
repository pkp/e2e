// U39 "Submission & Publisher Libraries" on stable-3_5_0, claim check chunk K2: the Publisher Library (the Settings › Workflow
// tab and "View Document Library"), who downloads what and under which name, the public address, "Stage Assignment" and
// "Permit changes to Settings", register A1, A4, A7, A8, A9, A10, A12, OMP1, on OJS, OMP and OPS.
// The only script of the chunk; it reads no other script and no file of one. No assertions: every screen is saved with screen() as
// <part>-<name>-<run>-<app>.json (and .png), a part's own facts are in <part>-facts-<run>-<app>.json, a step that throws leaves a
// FAILED line and an entry in the part's `failed`, and the process still ends with 0.
//
// Re-run, twice (PROBE_RUN=s1, then s2), the version's probe servers up:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U39-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=tab \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U39-stable-3_5_0/K2/k2.js
// PART (comma separated; default: all). Each part seeds its own scratch contexts, so parts run side by side.
//   tab       Rule 9, the "Add a file"/"Edit" windows of the Settings tab and their ways out, who opens the tab
//   vdl       Rule 6 per manager-level role: "View Document Library", its "Add a file", "Edit", "Delete", "Replace file"
//   roles     every role on one submission: both lists, both downloads, a file of their own (Actors, Rule 8b, 8c, A1)
//   removed   a participant taken off the submission while the "Submission Library" window is open; a manager not assigned
//   names     Rule 8a, A4, OMP1: downloaded names
//   public    Rule 10: the public address, both ends; kinds of file; a closed and a disabled journal; two languages; browsers
//   refused   A8, A10, Rule 5: the download address of a deleted file and of a number no file has, both libraries
//   timing    A9, A12: a strip, a second name, an "OK" within two seconds of a download, in the three lists, with controls
//   stages    Settings bullet 1: the Roles list, "Submission" ticked and unticked on screen
//   settings  Settings bullet 2, A7 (v5): "Permit changes to Settings" on installed and created roles, both ends
//   composer  "Download" under "Library Files" on a decision's email page
//   fresh     a journal made on "Create Journal": its Roles list, its boxes, its library tab
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, idle, tag, outDir, sql, axExposure} = require('../../../probe');

const ALL = ['tab', 'vdl', 'roles', 'removed', 'names', 'public', 'refused', 'timing', 'stages', 'settings', 'composer', 'fresh'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 45000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s*\n+\s*/g, ' | ').replace(/[ \t]+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u).replace(/^.*\/index\.php/, '');
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
const SUB = 'div[id^="component-grid-files-submissiondocuments-submissiondocumentsfilesgrid"]';
const PUB = 'div[id^="component-grid-settings-library-libraryfileadmingrid"]';
const TAB = {ojs: 'Publisher Library', omp: 'Press Library', ops: 'Preprint Server Library'};
const AUTHORS = ['au', 'tr', 've', 'ca'];

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const PDF = isOPS ? 'preprint.pdf' : 'article.pdf';
    const pdfBody = fs.readFileSync(path.join(app.root, 'classes/testing/fixtures', PDF));
    const MGRROLE = isOJS ? 'Journal manager' : isOMP ? 'Press manager' : 'Preprint Server manager';

    /** A file named as the claim needs it, handed to the upload box from memory. */
    const file = (name, body) => {
        const ext = name.split('.').pop();
        const mimeType = {pdf: 'application/pdf', txt: 'text/plain', png: 'image/png', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', doc: 'application/msword'}[ext] || 'application/octet-stream';
        const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
        return {name, mimeType, buffer: body || (ext === 'txt' ? Buffer.from('U39 K2 plain text\n') : ext === 'png' ? png : pdfBody)};
    };
    const OTHERPDF = Buffer.concat([pdfBody, Buffer.from('\n% U39 K2 replacement, longer than the fixture\n')]);

    async function world(key, people, extra = {}) {
        const p = tag(`u39k2${key}`);
        const users = Object.entries(people).map(([k, r]) => ({username: `${p}${k}`, roles: [].concat(r), givenName: k.toUpperCase(), familyName: 'Person'}));
        const {context, ...rest} = extra;
        const c = await app.api.createContext({tag: p, context: {name: `U39 K2 ${key} ${p}`, acronym: 'KTWO', country: 'CA', contactName: 'K2 Contact', contactEmail: `${p}contact@mail.test`, ...(context || {})},
            ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), users, ...rest});
        const W = {p, path: c.path, id: c.contextId, lib: Object.fromEntries((c.libraryFiles || []).map((f) => [f.name, f.id])), n: 0};
        W.sub = async (name, participants, more = {}) => {
            const r = await app.api.createSubmission({tag: `${p}s${++W.n}`, context: W.path, submitter: `${p}au`, title: `K2 ${name} ${p}`, participants: participants.map(([k, role]) => ({username: `${p}${k}`, role})), ...more});
            return {id: r.submissionId, lib: Object.fromEntries((r.libraryFiles || []).map((f) => [f.name, f.id]))};
        };
        return W;
    }
    const lf = (name, type, publicAccess, f = PDF) => ({name, type, ...(publicAccess === undefined ? {} : {publicAccess}), file: f});

    async function browser() {
        const {page, context, close} = await launch(app);
        const b = {page, context, close, dialogs: [], errors: [], grids: [], who: null};
        page.on('dialog', async (d) => { b.dialogs.push(`${d.type()}: ${d.message()}`); await d.accept().catch(() => {}); });
        page.on('pageerror', (e) => b.errors.push({at: Date.now(), text: String(e.message)}));
        page.on('request', (r) => { if (/fetch-grid/.test(r.url()) && /library|submission-documents/.test(r.url())) b.grids.push(Date.now()); });
        return b;
    }

    /** Everything a part does in one browser. */
    function hands(b, part) {
        const {page} = b;
        const k = {...b, b, page};
        const at = (W, x) => app.url(`/index.php/${W.path}${x}`);
        k.at = at;
        k.snap = async (name, extra) => { const s = await screen(page).catch((e) => ({error: flat(e.message)})); record(`${part}-${name}`, extra ? {...s, read: extra} : s); await shot(page, `${part}-${name}`).catch(() => {}); return s; };
        k.as = async (W, u) => { const n = u === 'admin' ? 'admin' : `${W.p}${u}`; if (b.who === `${W.path}/${n}`) return; await signIn(page, n, {contextPath: W.path}); await idle(page); b.who = `${W.path}/${n}`; };
        k.out = async () => { await signOut(page).catch(() => {}); b.who = null; };
        k.sub = () => page.locator(SUB).last();
        k.pub = () => page.locator(PUB).last();
        k.name = (g, n) => g.locator('a.pkp_linkaction_downloadFile').filter({hasText: new RegExp(`^\\s*${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`)}).first();
        k.info = async (g) => g.evaluate((el) => {
            const vis = (e) => !!(e && e.getClientRects().length); const text = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
            const rows = [];
            for (const tr of el.querySelectorAll('tbody tr')) {
                if (!vis(tr)) continue;
                const dl = tr.querySelector('a.pkp_linkaction_downloadFile'); const arrow = tr.querySelector('a.show_extras, a.hide_extras');
                if (dl) rows.push(`${text(dl)}${arrow && vis(arrow) ? ' >' : ''}`);
                else if (/row_controls/.test(tr.className)) rows.push(`{${[...tr.querySelectorAll('a')].filter(vis).map(text).join(', ')}}`);
                else rows.push(`[${text(tr)}]`);
            }
            const h = el.querySelector('.header h4');
            return {heading: vis(h) ? text(h) : null, actions: [...el.querySelectorAll('.header a')].filter(vis).map(text), columns: [...el.querySelectorAll('thead th')].filter(vis).map(text), rows, arrows: rows.filter((r) => / >$/.test(r)).length,
                publicLinks: [...el.querySelectorAll('a[href*="downloadPublic"]')].length};
        });
        k.openWf = async (W, id, u) => {
            await page.goto('about:blank');
            await page.goto(at(W, `/en/dashboard/${AUTHORS.includes(u) ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${id}`)); await idle(page);
            const lib = page.locator('[role="dialog"]').getByRole('button', {name: 'Library', exact: true}).first();
            await lib.waitFor({timeout: 25000}).catch(() => {}); await idle(page);
            // An assistant's "Error" window, or a stage's, hides the header from role reads: its "OK" first.
            for (let i = 0; i < 3 && !(await lib.count()); i++) { const ok = page.getByRole('dialog', {name: 'Error', exact: true}).getByRole('button', {name: 'OK', exact: true}); if (!(await ok.count())) break; await ok.first().click(); await sleep(800); }
            return lib;
        };
        k.openLib = async (W, id, u) => { const lib = await k.openWf(W, id, u); if (!(await lib.count())) return null; await lib.click(); await k.sub().locator('thead th').first().waitFor({timeout: T}); await idle(page); return k.sub(); };
        k.openVdl = async () => { await k.sub().locator('a').filter({hasText: /View Document Library/}).first().click(); await k.pub().locator('thead th').first().waitFor({timeout: T}); await idle(page); return k.pub(); };
        k.openTab = async (W) => {
            await page.goto('about:blank'); await page.goto(at(W, '/en/management/settings/workflow')); await idle(page);
            const t = page.getByRole('tab', {name: TAB[app.name], exact: true}); if (!(await t.count())) return null;
            await t.click(); await k.pub().locator('thead th').first().waitFor({timeout: T}); await idle(page); return k.pub();
        };
        k.form = () => page.locator('form:visible').filter({has: page.locator('input[name^="libraryFileName"]')}).last();
        k.formRead = async () => k.form().evaluate((f) => {
            const pa = f.querySelector('input[name="publicAccess"]'); const s = f.querySelector('select[name="fileType"]');
            return {text: f.innerText.replace(/\s*\n+\s*/g, ' | ').replace(/\s+/g, ' ').slice(0, 1200), types: [...s.options].map((o) => o.text.trim()), type: s.options[s.selectedIndex].text.trim(), names: [...f.querySelectorAll('input[name^="libraryFileName"]')].map((i) => `${i.name}=${i.value}${i.getClientRects().length ? '' : ' (hidden)'}`),
                publicAccess: pa ? pa.checked : null, address: (f.innerText.match(/https?:\/\/\S*downloadPublic\S*/) || [null])[0], uploads: f.querySelectorAll('input[type="file"]').length};
        });
        k.ready = async () => { await k.form().locator('select[name="fileType"]').waitFor({timeout: T}); await idle(page); await sleep(300); return k.form(); };
        k.upload = async (f) => { await k.form().locator('input[type="file"]').first().setInputFiles(f); await page.waitForFunction(() => [...document.querySelectorAll('form input[name="temporaryFileId"]')].some((i) => i.value), null, {timeout: 30000}); };
        k.fill = async ({name, type, file: f, open}) => {
            if (name !== undefined) await k.form().locator('input[name^="libraryFileName"]').first().fill(name);
            if (type) await k.form().locator('select[name="fileType"]').selectOption({label: type});
            if (f) await k.upload(f);
            if (open !== undefined) await k.form().locator('input[name="publicAccess"]').setChecked(open);
        };
        k.button = (t) => k.form().locator('button, a').filter({hasText: new RegExp(`^\\s*${t}\\s*$`)}).first();
        k.ok = async () => {
            const w = page.waitForResponse((r) => /save-file|update-file/.test(r.url()), {timeout: 20000}).then(async (r) => ({http: r.status(), status: await r.json().then((j) => j.status).catch(() => null)})).catch(() => null);
            await k.button('OK').click(); const r = await w; await page.waitForFunction(() => ![...document.querySelectorAll('form input[name^="libraryFileName"]')].some((i) => i.getClientRects().length), null, {timeout: 15000}).catch(() => {});
            await idle(page); await sleep(500); return r;
        };
        k.add = async (g, spec) => { await g.locator('a').filter({hasText: /^\s*Add a file\s*$/}).first().click(); await k.ready(); const read = await k.formRead(); await k.fill(spec); const saved = await k.ok(); return {read, saved}; };
        k.strip = async (g, n) => {
            const row = g.locator('tr.gridRow').filter({has: page.locator('a.pkp_linkaction_downloadFile').filter({hasText: new RegExp(`^\\s*${n}\\s*$`)})}).first();
            // A strip stays open after its "Edit" window is left by "Cancel": the arrow is then a.hide_extras.
            const s = row.locator('xpath=following-sibling::tr[1]'); if (!(await row.locator('a.hide_extras').count())) await row.locator('a.show_extras').first().click();
            await s.locator('a').filter({hasText: /^\s*Edit\s*$/}).first().waitFor({timeout: 10000}); return s;
        };
        k.edit = async (g, n, spec) => { const s = await k.strip(g, n); await s.locator('a').filter({hasText: /^\s*Edit\s*$/}).first().click(); await k.ready(); const read = await k.formRead(); if (!spec) return read; await k.fill(spec); const saved = await k.ok(); return {read, saved}; };
        k.cancel = async () => { await k.button('Cancel').click(); await sleep(900); await idle(page); };
        k.del = async (g, n, answer = 'OK') => {
            const s = await k.strip(g, n); await s.locator('a').filter({hasText: /^\s*Delete\s*$/}).first().click();
            const d = page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').filter({hasText: /Are you sure you wish to delete/}).last(); await d.waitFor({timeout: 15000}); await sleep(400);
            const text = flat(await d.innerText()); await d.locator('button').filter({hasText: new RegExp(`^\\s*${answer}\\s*$`)}).last().click(); await sleep(900); await idle(page); return {text, pressed: answer, listed: await k.name(g, n).count()};
        };
        /** Presses a link that downloads, alone, and says what came: a download, a page in its place, or a new tab. */
        k.press = async (link, label, {wait = 2700} = {}) => {
            const before = page.url(); let answer = null; const from = b.errors.length;
            const on = (r) => { if (/download-library-file/.test(r.url())) answer = {status: r.status(), type: r.headers()['content-type'] || null, disposition: r.headers()['content-disposition'] || null, address: rel(r.url())}; };
            b.context.on('response', on);
            let dl = null, tab = null; const gd = (d) => { dl = d; }, gt = (p) => { tab = p; p.on('download', gd); };
            page.on('download', gd); b.context.on('page', gt);
            const o = {};
            try {
                await link.click();
                for (let i = 0; i < 150 && !dl && page.url() === before && !(tab && answer); i++) await sleep(100);
                await sleep(700);
                if (dl) { o.got = 'download'; o.name = dl.suggestedFilename(); const p = await dl.path().catch(() => null); o.bytes = p ? fs.statSync(p).size : null; } else if (tab) { o.got = 'new tab'; await tab.waitForLoadState('domcontentloaded').catch(() => {}); o.text = flat(await tab.locator('body').innerText().catch(() => null), 200); o.address = rel(tab.url()); } else if (page.url() !== before) { o.got = 'page'; await page.waitForLoadState('domcontentloaded').catch(() => {}); o.text = flat(await page.locator('body').innerText().catch(() => null), 200); o.links = await page.locator('a').count(); } else o.got = 'nothing';
                o.stayed = page.url() === before; o.answer = answer;
                if (label && o.got === 'page') await k.snap(label);
                if (tab) { o.pageStill = rel(page.url()).slice(0, 80); await tab.close().catch(() => {}); }
                if (o.got === 'download') await sleep(wait);
            } finally { page.off('download', gd); b.context.off('page', gt); b.context.off('response', on); }
            if (b.errors.length > from) o.pageErrors = b.errors.slice(from).map((e) => e.text);
            return o;
        };
        /** Opens an address in this tab: what it answers with, a file or a page. */
        k.address = async (url, pg = page) => {
            let ans = null, dl = null; const on = (r) => { if (r.url() === url) ans = {status: r.status(), type: r.headers()['content-type'] || null, disposition: r.headers()['content-disposition'] || null, location: r.headers().location || null}; }; const gd = (d) => { dl = d; };
            pg.on('response', on); pg.on('download', gd); let err = null;
            try { await pg.goto(url, {waitUntil: 'load', timeout: 20000}); } catch (e) { err = String(e.message).split('\n')[0]; } await sleep(900);
            pg.off('response', on); pg.off('download', gd);
            return {answer: ans, saved: dl ? dl.suggestedFilename() : null, ...(err && !dl ? {error: err} : {}), landed: rel(pg.url()), text: dl ? null : flat(await pg.locator('body').innerText().catch(() => null), 160)};
        };
        k.pa = (W, id) => at(W, `/libraryFiles/downloadPublic/${id}`);
        k.titles = async () => page.locator('[role="dialog"]').evaluateAll((d) => d.map((x) => ({title: ((x.querySelector('h1,h2') || {}).innerText || '').replace(/\s+/g, ' ').trim(), hiddenBy: (() => { let e = x; while (e) { if (e.getAttribute && e.getAttribute('aria-hidden') === 'true') return `${e.tagName.toLowerCase()}${e === x ? ' (itself)' : ''}`; e = e.parentElement; } return null; })()})));
        k.close = async () => { const d = page.locator('[role="dialog"]').last(); await d.locator('button').filter({hasText: /^\s*Close\s*$/}).first().click().catch(async () => { await page.getByRole('button', {name: 'Close', exact: true}).last().click(); }); await sleep(900); await idle(page); };
        // Settings › Users & Roles › "Roles"
        k.openRoles = async (W) => { await page.goto('about:blank'); await page.goto(at(W, '/en/management/settings/access')); await idle(page); await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await page.locator('#roleGridContainer tr.gridRow, tr.gridRow').first().waitFor({timeout: T}); await idle(page); await sleep(500); };
        k.rolesList = async () => page.locator('[id^="component-grid-settings-roles-usergroupgrid"]').first().evaluate((el) => ({columns: [...el.querySelectorAll('thead th')].map((t) => t.innerText.trim()), rows: [...el.querySelectorAll('tr.gridRow')].map((tr) => [...tr.querySelectorAll('td')].map((td) => { const i = td.querySelector('input[type=checkbox]'); return i ? `${i.checked ? '[x]' : '[ ]'}${i.disabled ? ' grey' : ''}` : td.innerText.replace(/Settings/, '').replace(/\s+/g, ' ').trim(); }).join(' | '))}));
        k.rf = () => page.locator('#userGroupForm');
        k.permit = () => k.rf().locator('input[name="permitSettings"]');
        k.box = async (l) => ({there: await l.count(), shown: await l.isVisible().catch(() => null), ticked: await l.isChecked().catch(() => null), grey: await l.isDisabled().catch(() => null)});
        k.openRole = async (W, n) => {
            await k.openRoles(W); const r = page.locator('tr.gridRow').filter({hasText: new RegExp(`^\\s*(Settings\\s*)?${n}\\b`, 'i')}).first(); await r.waitFor({timeout: T});
            await r.locator('a.show_extras').first().click(); await r.locator('xpath=following-sibling::tr[1]').locator('a').filter({hasText: /^\s*Edit\s*$/}).first().click(); await k.rf().waitFor({timeout: T}); await idle(page); await sleep(600);
        };
        k.stageBoxes = async () => k.rf().evaluate((f) => [...f.querySelectorAll('input[name^="assignedStages"]')].filter((i) => i.getClientRects().length).map((i) => `${i.checked ? '[x]' : '[ ]'} ${((f.querySelector(`label[for="${i.id}"]`) || i.closest('label,li') || {}).innerText || '').trim()}`));
        k.roleOk = async () => { const w = page.waitForResponse((r) => /update-user-group/.test(r.url()), {timeout: 15000}).then(async (r) => ({http: r.status(), status: await r.json().then((j) => j.status).catch(() => null)})).catch(() => null); await k.rf().getByRole('button', {name: 'OK', exact: true}).click(); const r = await w; await idle(page); await sleep(900); return r; };
        k.roleCancel = async () => { await k.rf().locator('a, button').filter({hasText: /^\s*Cancel\s*$/}).first().click(); await sleep(900); };
        k.nav = async (W) => { await page.goto('about:blank'); await page.goto(at(W, '/en/dashboard/editorial')); await idle(page); await sleep(500); return page.locator('nav').evaluateAll((n) => n.flatMap((x) => [...x.querySelectorAll('a, button')].map((e) => e.innerText.trim())).filter((t) => /^(Settings|Workflow|Website|Distribution|Users & Roles|Statistics|Tools)$/.test(t))); };
        return k;
    }

    const part = async (name, fn) => {
        if (!PARTS.includes(name)) return;
        const t0 = Date.now(); const F = {part: name, failed: {}}; const b = await browser(); const k = hands(b, name); const more = [];
        k.other = async () => { const c = await browser(); more.push(c); return hands(c, name); };
        k.F = F;
        k.step = async (label, f) => { try { const v = await f(); if (v !== undefined) F[label] = v; return v; } catch (e) { console.log(`[${app.name} ${name} ${label} FAILED]`, flat(e.stack || e, 500)); F.failed[label] = String(e.stack || e).slice(0, 1500); await k.snap(`FAILED-${slug(label)}`); return null; } finally { record(`${name}-facts`, F); } };
        try { await fn(k); } catch (e) { console.log(`[${app.name} ${name} FAILED]`, flat(e.stack || e, 700)); F.failed.part = String(e.stack || e).slice(0, 1500); await shot(b.page, `${name}-FAILED-part`).catch(() => {}); } finally {
            F.dialogs = b.dialogs; F.pageErrors = b.errors.map((e) => e.text); record(`${name}-facts`, F); for (const c of more) await c.close().catch(() => {}); await b.close();
            console.log(`[${app.name} ${name}] ${Math.round((Date.now() - t0) / 1000)} s, failed: ${Object.keys(F.failed).join(', ') || 'none'}`);
        }
    };
    const DEC = isOPS ? {} : {decisions: ['skipExternalReview']};
    const LIB = [lf('Seeded public guide', 'Other', true), lf('Seeded private', 'Reports', false)];

    // ================================================================================================= tab
    await part('tab', async (k) => {
        const {page} = k;
        const W = await world('t', {mg: 'manager', se: 'sectionEditor', au: 'author', rd: 'reader', ...(isOPS ? {} : {ed: 'editor', pe: 'productionEditor', ce: 'copyeditor'})}, {libraryFiles: LIB});
        const S1 = await W.sub('S1', [['se', 'sectionEditor']], {libraryFiles: [lf('Seeded notes', 'Other')]}); const S2 = await W.sub('S2', [['se', 'sectionEditor']]);
        await k.as(W, 'mg');
        await k.step('page', async () => { const g = await k.openTab(W); const o = {heading: (await page.locator('main h1, h1').allInnerTexts()).map((x) => x.trim()), tabs: (await page.getByRole('tab').allInnerTexts()).map((x) => x.trim()), address: rel(page.url()), list: await k.info(g)}; await loc(page, 'Settings › Workflow library tab', page.getByRole('tab', {name: TAB[app.name], exact: true})); await loc(page, 'the library list on the tab', g); await k.snap('list', o); return o; });
        await k.step('addWindow', async () => { await k.pub().locator('a').filter({hasText: /^\s*Add a file\s*$/}).click(); await k.ready(); const o = {read: await k.formRead(), titles: await k.titles()}; await k.snap('add-window', o); await k.cancel(); return o; });
        await k.step('add', async () => { const g = await k.openTab(W); const o = {saved: (await k.add(g, {name: 'Tab guide', type: 'Other', file: file('guide.pdf'), open: true})).saved, now: (await k.info(k.pub())).rows}; if (isOMP) await k.add(k.pub(), {name: 'Tab contract', type: 'Contracts', file: file('c.pdf')}); o.reloaded = (await k.info(await k.openTab(W))).rows; await k.snap('after-add', o); return o; });
        await k.step('edit', async () => { const o = {read: await k.edit(k.pub(), 'Tab guide')}; await k.snap('edit-window', o); await k.cancel(); o.saved = (await k.edit(k.pub(), 'Tab guide', {name: 'Tab guide renamed', type: 'Marketing'})).saved; o.now = (await k.info(k.pub())).rows; o.reloaded = (await k.info(await k.openTab(W))).rows; return o; });
        await k.step('delete', async () => { await k.add(k.pub(), {name: 'Tab delete', type: 'Other', file: file('d.pdf')}); const o = {cancel: await k.del(k.pub(), 'Tab delete', 'Cancel'), ok: null}; await k.openTab(W); o.ok = await k.del(k.pub(), 'Tab delete'); o.reloaded = (await k.info(await k.openTab(W))).rows; return o; });
        await k.step('everySubmission', async () => { const o = {}; for (const [n, s] of [['S1', S1], ['S2', S2]]) { const g = await k.openLib(W, s.id, 'mg'); o[n] = {sub: (await k.info(g)).rows, vdl: (await k.info(await k.openVdl())).rows}; await k.snap(`${n}-vdl`, o[n]); } return o; });
        await k.step('leaves', async () => {
            const o = {}; const start = async () => { const g = await k.openTab(W); await g.locator('a').filter({hasText: /^\s*Add a file\s*$/}).click(); await k.ready(); await k.fill({name: 'Unsaved name'}); };
            const seen = async (f) => { const n = k.dialogs.length; await f(); await sleep(900); return {asked: k.dialogs.slice(n), open: await k.form().count()}; };
            await start(); o.closeCaretIn = await seen(() => k.close());
            await start(); await k.form().locator('input[name^="libraryFileName"]').first().blur(); o.closeCaretOut = await seen(() => k.close());
            await start(); o.pageCaretIn = await seen(() => page.goto(k.at(W, '/en/management/settings/context')));
            await start(); await k.form().locator('input[name^="libraryFileName"]').first().blur(); o.pageCaretOut = await seen(() => page.goto(k.at(W, '/en/management/settings/context')));
            o.list = (await k.info(await k.openTab(W))).rows; return o;
        });
        // A keyboard alone in "Add a file" and in "Edit": every stop of the Tab key, and what the "Upload File" button is.
        await k.step('keyboard', async () => {
            const o = {}; const stops = async () => { const s = []; await k.form().locator('input[name^="libraryFileName"]').first().focus(); for (let i = 0; i < 9; i++) { s.push(await page.evaluate(() => { const e = document.activeElement; return `${e.tagName.toLowerCase()} ${(e.name || '')} ${(e.innerText || e.value || '').trim().slice(0, 30)}`.replace(/\s+/g, ' ').trim(); })); await page.keyboard.press('Tab'); } return s; };
            const up = () => k.form().evaluate((f) => [...f.querySelectorAll('button, a, input[type="file"]')].filter((e) => e.type === 'file' || /Upload File/.test(e.textContent)).map((e) => `${e.tagName.toLowerCase()} ${e.type || ''} tabindex=${e.getAttribute('tabindex')}`));
            let g = await k.openTab(W); await g.locator('a').filter({hasText: /^\s*Add a file\s*$/}).click(); await k.ready(); o.add = await stops(); o.addUpload = await up(); await k.snap('keyboard-add', o); await k.cancel(); g = await k.openTab(W); await k.edit(g, 'Seeded private'); o.edit = await stops(); o.editUpload = await up(); await k.cancel(); return o;
        });
        for (const u of ['admin', ...(isOPS ? [] : ['ed', 'pe', 'ce']), 'se', 'au', 'rd']) await k.step(`as-${u}`, async () => { await k.as(W, u); const g = await k.openTab(W); const o = {landed: rel(page.url()), tab: g ? await k.info(g) : null}; if (!g) o.text = flat((await page.locator('main, .pkp_structure_main').first().innerText().catch(() => null)) || (await page.locator('body').innerText()), 300); await k.snap(`as-${u}`, o); return o; });
    });

    // ================================================================================================= vdl
    await part('vdl', async (k) => {
        const {page} = k; const mgrs = isOPS ? ['mg', 'admin'] : ['mg', 'ed', 'pe', 'admin'];
        const W = await world('v', {mg: 'manager', se: 'sectionEditor', au: 'author', ...(isOPS ? {} : {ed: 'editor', pe: 'productionEditor'})}, {libraryFiles: LIB});
        const S = await W.sub('S', [['se', 'sectionEditor']], {libraryFiles: [lf('Seeded notes', 'Other')]});
        for (const u of mgrs) await k.step(`as-${u}`, async () => {
            await k.as(W, u); const o = {}; const g = await k.openLib(W, S.id, u); o.sub = await k.info(g); const v = await k.openVdl(); o.vdl = await k.info(v); o.titles = await k.titles(); await k.snap(`${u}-window`, o);
            // The fourth window: which part of it a screen reader reaches, before any press in it.
            await v.locator('a').filter({hasText: /^\s*Add a file\s*$/}).first().click(); await k.ready(); await sleep(700);
            o.addTitles = await k.titles(); o.addRead = await k.formRead();
            await page.locator('[role="dialog"]').last().evaluate((d) => d.setAttribute('data-k2', 'top')); o.addExposure = await axExposure(page, '[data-k2="top"]'); o.addByRole = await page.getByRole('button', {name: 'OK', exact: true}).count(); o.focus = await page.evaluate(() => { const e = document.activeElement; return `${e.tagName} ${e.name || (e.innerText || '').trim().slice(0, 40)}`; });
            await k.snap(`${u}-add-window`, o);
            await k.fill({name: `By ${u}`, type: 'Other', file: file('vdl.pdf'), open: true}); o.saved = await k.ok(); o.afterAdd = (await k.info(k.pub())).rows; o.subAfterAdd = (await k.info(k.sub())).rows;
            o.editRead = await k.edit(k.pub(), `By ${u}`); o.editTitles = await k.titles(); await k.snap(`${u}-edit-window`, o); await k.cancel();
            o.edited = (await k.edit(k.pub(), `By ${u}`, {name: `Renamed by ${u}`, type: 'Reports', file: file('replacement.pdf', OTHERPDF)})).saved; o.afterEdit = (await k.info(k.pub())).rows; o.download = await k.press(k.name(k.pub(), `Renamed by ${u}`));
            await k.add(k.pub(), {name: `Gone by ${u}`, type: 'Marketing', file: file('gone.pdf')}); o.delCancel = await k.del(k.pub(), `Gone by ${u}`, 'Cancel'); await sleep(500); o.del = await k.del(k.pub(), `Gone by ${u}`); o.end = (await k.info(k.pub())).rows; return o;
        });
        await k.step('tabAfter', async () => { await k.as(W, 'mg'); const o = await k.info(await k.openTab(W)); await k.snap('tab-after', o); return o; });
        await k.step('leave', async () => {
            await k.as(W, 'mg'); const o = {}; await k.openLib(W, S.id, 'mg'); await k.openVdl(); await k.pub().locator('a').filter({hasText: /^\s*Add a file\s*$/}).first().click(); await k.ready(); await k.fill({name: 'Unsaved'}); await k.form().locator('input[name^="libraryFileName"]').first().blur();
            const n = k.dialogs.length; await page.locator('[role="dialog"]').last().locator('button').filter({hasText: /Close/}).first().click(); await sleep(1200); o.asked = k.dialogs.slice(n); o.titles = await k.titles(); o.list = (await k.info(k.pub())).rows; return o;
        });
        // A keyboard alone in the fourth window: Tab from "Name", then Enter on "OK".
        await k.step('keyboard', async () => {
            await k.openLib(W, S.id, 'mg'); await k.openVdl(); await k.pub().locator('a').filter({hasText: /^\s*Add a file\s*$/}).first().click(); await k.ready(); await sleep(600); const stops = [];
            for (let i = 0; i < 12; i++) { stops.push(await page.evaluate(() => { const e = document.activeElement; const d = e.closest('[role="dialog"]'); return `${e.tagName.toLowerCase()}:${e.name || (e.innerText || '').trim().slice(0, 30)} in ${d ? ((d.querySelector('h1,h2') || {}).innerText || '').trim() : 'no window'}`; })); await page.keyboard.press('Tab'); }
            await k.cancel(); return stops;
        });
    });

    // ================================================================================================= roles
    await part('roles', async (k) => {
        const {page} = k;
        const R = isOPS ? {se: 'sectionEditor', eb: 'editorialBoardMember'}
            : {se: 'sectionEditor', ...(isOJS ? {ge: 'guestEditor'} : {}), ce: 'copyeditor', le: 'layoutEditor', pr: 'proofreader', ds: 'designer', ix: 'indexer', mk: 'marketing', fc: 'funding', tr: 'translator', eb: 'editorialBoardMember', ...(isOMP ? {ve: 'volumeEditor', ca: 'chapterAuthor'} : {})};
        const W = await world('r', {mg: 'manager', au: 'author', rd: 'reader', ...(isOPS ? {} : {ed: 'editor', pe: 'productionEditor'}), ...R}, {libraryFiles: LIB, roles: {editorialBoardMember: {stages: {[isOPS ? 'production' : 'copyediting']: true}}}});
        const S = await W.sub('S', Object.entries(R), {...DEC, libraryFiles: [lf('Seeded notes', 'Other')]});
        for (const u of ['admin', 'mg', ...(isOPS ? [] : ['ed', 'pe']), ...Object.keys(R), 'au']) await k.step(u, async () => {
            await k.as(W, u); const o = {role: R[u] || u}; const g = await k.openLib(W, S.id, u); if (!g) { o.noLibrary = flat(await page.locator('body').innerText(), 300); await k.snap(`${u}-no-library`, o); return o; }
            o.sub = await k.info(g); await k.snap(`${u}-sub`, o.sub);
            const v = await k.openVdl(); o.vdl = await k.info(v); o.titles = (await k.titles()).map((x) => x.title); await k.snap(`${u}-vdl`, o.vdl);
            o.publisherFile = await k.press(k.name(v, 'Seeded public guide')); o.publisherUnticked = await k.press(k.name(k.pub(), 'Seeded private')); await k.close();
            const own = !['admin', 'mg', 'ed', 'pe'].includes(u);
            if (own) { await k.openLib(W, S.id, u); o.ownSaved = (await k.add(k.sub(), {name: `Own ${u}`, type: 'Other', file: file('own.pdf')})).saved; o.ownFile = await k.press(k.name(k.sub(), `Own ${u}`), `${u}-own-pressed`); }
            await k.openLib(W, S.id, u); o.submissionFile = await k.press(k.name(k.sub(), 'Seeded notes'), `${u}-notes-pressed`);
            if (o.submissionFile.got === 'page' && ['ce', 'au', 'se'].includes(u)) { await page.goBack().catch(() => {}); await idle(page); await sleep(1200); o.back = {landed: rel(page.url()), titles: (await k.titles()).map((x) => x.title)}; await k.snap(`${u}-back`, o.back); }
            return o;
        });
        await k.step('rd', async () => { await k.as(W, 'rd'); await k.openWf(W, S.id, 'rd'); return {landed: rel(page.url()), text: flat(await page.locator('body').innerText(), 300)}; });
    });

    // ================================================================================================= removed
    await part('removed', async (k) => {
        const {page} = k; const W = await world('x', {mg: 'manager', se: 'sectionEditor', au: 'author'});
        const S = await W.sub('S', [['se', 'sectionEditor']], {libraryFiles: [lf('Seeded notes', 'Other')]});
        if (isOPS) return; // no preprint server role below the manager reads the file, assigned or not
        await k.step('taken-off', async () => {
            const o = {}; await k.as(W, 'se'); await k.openLib(W, S.id, 'se'); o.assigned = await k.press(k.name(k.sub(), 'Seeded notes'));
            const m = await k.other(); await m.as(W, 'mg'); await m.openWf(W, S.id, 'mg'); const li = m.page.locator('[data-cy="participant-manager"], [data-cy="workflow-secondary-items"]').first(); await li.waitFor({timeout: T}); await sleep(600);
            await m.page.getByRole('button', {name: /SE Person More Actions/}).first().click(); o.menu = (await m.page.getByRole('menuitem').allInnerTexts()).map((x) => x.trim()); await m.page.getByRole('menuitem').filter({hasText: /Remove|Unassign/}).first().click(); await sleep(1500); await m.snap('remove-window');
            const w = m.page.locator('[role="dialog"]:visible').last(); o.window = flat(await w.innerText(), 300); await w.locator('button').filter({hasText: /^\s*OK\s*$/}).last().click(); await sleep(1500); await idle(m.page);
            o.assignments = await sql(app, `select count(*) from stage_assignments sa join users u using (user_id) where sa.submission_id = ${S.id} and u.username = '${W.p}se'`);
            o.pressedAfter = await k.press(k.name(k.sub(), 'Seeded notes'), 'taken-off-pressed'); o.workflow = (await k.openWf(W, S.id, 'se'), flat(await page.locator('body').innerText(), 600)); await k.snap('taken-off-workflow'); return o;
        });
    });

    // ================================================================================================= names
    await part('names', async (k) => {
        const LIBTYPES = isOMP ? ['Contracts', 'Marketing', 'Permissions', 'Reports', 'Other'] : ['Marketing', 'Permissions', 'Reports', 'Other'];
        const W = await world('n', {mg: 'manager', au: 'author'}); const Z = await world('nz', {mg: 'manager', au: 'author'}); const S1 = await W.sub('S1', []); const S2 = await W.sub('S2', []);
        await k.as(W, 'mg'); const cd = (r) => `${r.got} ${r.name || r.text} (${r.bytes}) stayed=${r.stayed} ${((r.answer || {}).disposition || '')}`;
        await k.step('count', async () => {
            const o = {}; await k.openLib(W, S1.id, 'mg'); const first = await k.add(k.sub(), {name: 'Contract', type: 'Marketing', file: file('contract.pdf')}); o.subTypes = first.read.types; await k.add(k.sub(), {name: 'Contract two', type: 'Marketing', file: file('contract.pdf')});
            o.first = cd(await k.press(k.name(k.sub(), 'Contract'))); o.second = cd(await k.press(k.name(k.sub(), 'Contract two')));
            await k.edit(k.sub(), 'Contract', {type: 'Other'}); o.rowsAfterType = (await k.info(k.sub())).rows; o.typeAlone = cd(await k.press(k.name(k.sub(), 'Contract')));
            await k.openLib(W, S2.id, 'mg'); await k.add(k.sub(), {name: 'Contract S2', type: 'Marketing', file: file('contract.pdf')}); o.otherSubmission = cd(await k.press(k.name(k.sub(), 'Contract S2')));
            await k.openTab(W); await k.add(k.pub(), {name: 'Contract PL', type: 'Marketing', file: file('contract.pdf')}); o.publisherLibrary = cd(await k.press(k.name(k.pub(), 'Contract PL')));
            await k.openLib(W, S1.id, 'mg'); await k.del(k.sub(), 'Contract two'); await k.openTab(W); await k.add(k.pub(), {name: 'After delete', type: 'Marketing', file: file('contract.pdf')}); o.freedName = cd(await k.press(k.name(k.pub(), 'After delete')));
            await k.snap('count-tab', o); return o;
        });
        await k.step('codes', async () => { const o = {}; await k.openTab(W); for (const t of LIBTYPES) { await k.add(k.pub(), {name: `Code ${t}`, type: t, file: file('codes.pdf')}); o[t] = cd(await k.press(k.name(k.pub(), `Code ${t}`))); } o.list = await k.info(k.pub()); await k.snap('codes', o); await k.openLib(W, S1.id, 'mg'); for (const t of LIBTYPES) await k.add(k.sub(), {name: `SL ${t}`, type: t, file: file('sl.pdf')}); o.subList = await k.info(k.sub()); await k.snap('codes-sub', o.subList); return o; });
        await k.step('replace', async () => {
            const o = {}; await k.openTab(W); await k.add(k.pub(), {name: 'Swap', type: 'Marketing', file: file('swap.pdf')}); o.before = cd(await k.press(k.name(k.pub(), 'Swap'))); await k.edit(k.pub(), 'Swap', {type: 'Permissions', file: file('replacement.pdf', OTHERPDF)}); o.withType = cd(await k.press(k.name(k.pub(), 'Swap')));
            await k.add(k.pub(), {name: 'Later', type: 'Marketing', file: file('later.pdf')}); await k.edit(k.pub(), 'Later', {type: 'Reports'}); o.typeAlone = cd(await k.press(k.name(k.pub(), 'Later'))); await k.edit(k.pub(), 'Later', {file: file('newer.pdf', OTHERPDF)}); o.replacedLater = cd(await k.press(k.name(k.pub(), 'Later')));
            await k.add(k.pub(), {name: 'Same', type: 'Other', file: file('same.pdf')}); o.sameBefore = cd(await k.press(k.name(k.pub(), 'Same'))); await k.edit(k.pub(), 'Same', {file: file('same.pdf', OTHERPDF)}); o.sameReplaced = cd(await k.press(k.name(k.pub(), 'Same'))); await k.edit(k.pub(), 'Same', {file: file('same.pdf')}); o.sameReplacedAgain = cd(await k.press(k.name(k.pub(), 'Same'))); return o;
        });
        await k.step('shapes', async () => {
            const o = {}; const long = (n, ext) => 'minutes-of-the-board-'.repeat(12).slice(0, n - ext.length - 1).replace(/-$/, 'x') + `.${ext}`; await k.openTab(W);
            const names = {'pdf-guide': 'pdf-guide.pdf', 'notes-pdf': 'notes-pdf-draft.pdf', 'notes-PDF': 'notes-PDF-draft.pdf', 'PDF-guide': 'PDF-guide.pdf', document: 'document.doc', 'no-extension': 'README', 'two-dots': 'minutes.v2.pdf', cyrillic: 'договор.pdf', accents: 'procès verbal.pdf', L120: long(120, 'pdf'), L123: long(123, 'pdf'), L124: long(124, 'pdf'), L125: long(125, 'pdf'), L126: long(126, 'pdf'), L127: long(127, 'pdf'), L140: long(140, 'pdf'), D123: long(123, 'docx'), D124: long(124, 'docx'), D126: long(126, 'docx')};
            for (const [n, f] of Object.entries(names)) { try { const a = await k.add(k.pub(), {name: `Shape ${n}`, type: 'Marketing', file: file(f)}); const r = await k.press(k.name(k.pub(), `Shape ${n}`)); o[n] = {uploaded: f, length: f.length, saved: a.saved, got: r.got, name: r.name, bytes: r.bytes, disposition: (r.answer || {}).disposition, text: r.text}; if (r.got !== 'download') await k.openTab(W); } catch (e) { o[n] = {uploaded: f, error: flat(e.message, 300)}; await k.snap(`shape-${n}-error`); await k.openTab(W); } }
            await k.snap('shapes', o); return o;
        });
        await k.step('otherJournal', async () => { await k.as(Z, 'mg'); await k.openTab(Z); await k.add(k.pub(), {name: 'Contract Z', type: 'Marketing', file: file('contract.pdf')}); return cd(await k.press(k.name(k.pub(), 'Contract Z'))); });
    });

    // ================================================================================================= public
    await part('public', async (k) => {
        const {page} = k; const people = {mg: 'manager', au: 'author'};
        const W = await world('p', people, {libraryFiles: LIB}); const O = await world('po', people, {libraryFiles: LIB}); const C = await world('pc', people, {libraryFiles: LIB, restrictSiteAccess: true}); const D = await world('pd', people, {libraryFiles: LIB, context: {enabled: false}});
        const L = await world('pl', people, {libraryFiles: LIB, context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}});
        const S = await W.sub('S', [], {libraryFiles: [lf('Seeded notes', 'Other')]}); const ids = {};
        await k.step('kinds', async () => { await k.as(W, 'mg'); await k.openTab(W); const o = {}; for (const f of ['shown.pdf', 'plain.txt', 'picture.png', 'letter.docx']) { await k.add(k.pub(), {name: `Kind ${f}`, type: 'Other', file: file(f), open: true}); const r = await k.edit(k.pub(), `Kind ${f}`); ids[f] = Number((r.address || '').split('/').pop()); o[f] = r.address; await k.cancel(); } await k.snap('edit-address'); o.linksInList = (await k.info(k.pub())).publicLinks; await k.out(); for (const f of Object.keys(ids)) o[`open ${f}`] = await k.address(k.pa(W, ids[f])); return o; });
        await k.step('signedOut', async () => { await k.out(); const o = {ticked: await k.address(k.pa(W, W.lib['Seeded public guide'])), unticked: await k.address(k.pa(W, W.lib['Seeded private']))}; await k.snap('refused', o.unticked); o.submissionFile = await k.address(k.pa(W, S.lib['Seeded notes'])); o.noSuch = await k.address(k.pa(W, 999999)); o.otherJournals = await k.address(k.pa(W, O.lib['Seeded public guide'])); o.otherAtItsOwn = await k.address(k.pa(O, O.lib['Seeded public guide'])); await page.goto(k.at(W, '')); await idle(page); o.homeLinks = await page.locator('a[href*="downloadPublic"]').count(); return o; });
        await k.step('signedIn', async () => { const o = {}; for (const u of ['mg', 'au']) { await k.as(W, u); o[u] = {ticked: await k.address(k.pa(W, W.lib['Seeded public guide'])), unticked: await k.address(k.pa(W, W.lib['Seeded private']))}; } return o; });
        await k.step('untick', async () => {
            const o = {}; const a = await k.other(); await k.as(W, 'mg'); await k.openTab(W); const u = k.pa(W, ids['plain.txt']); o.before = await a.address(u); await k.edit(k.pub(), 'Kind plain.txt', {open: false}); o.after = await a.address(u); o.boxAfter = (await k.edit(k.pub(), 'Kind plain.txt')).publicAccess; await k.cancel(); await k.edit(k.pub(), 'Kind plain.txt', {open: true}); o.tickedAgain = await a.address(u); await k.del(k.pub(), 'Kind plain.txt'); o.deleted = await a.address(u); return o;
        });
        await k.step('replace', async () => { const o = {}; const a = await k.other(); await k.as(W, 'mg'); await k.openTab(W); o.window = await k.edit(k.pub(), 'Seeded public guide'); await k.snap('replace-before', o.window); await k.cancel(); const u = k.pa(W, W.lib['Seeded public guide']); o.before = await a.address(u); o.saved = (await k.edit(k.pub(), 'Seeded public guide', {file: file('replacement.pdf', OTHERPDF)})).saved; o.windowAfter = await k.edit(k.pub(), 'Seeded public guide'); await k.snap('replace-after', o.windowAfter); await k.cancel(); const c = await k.other(); o.after = await c.address(u); return o; });
        await k.step('closedJournals', async () => { await k.out(); const o = {}; for (const [n, X] of [['restricted', C], ['disabled', D]]) { o[n] = {home: await k.address(k.at(X, '')), file: await k.address(k.pa(X, X.lib['Seeded public guide'])), unticked: await k.address(k.pa(X, X.lib['Seeded private']))}; await k.snap(`${n}-address`, o[n]); } await k.as(C, 'au'); o.restrictedSignedIn = await k.address(k.pa(C, C.lib['Seeded public guide'])); await k.as(D, 'mg'); o.disabledSignedIn = await k.address(k.pa(D, D.lib['Seeded public guide'])); return o; });
        await k.step('languages', async () => {
            const o = {}; await k.as(L, 'mg'); for (const l of ['en', 'fr_CA']) { await page.goto('about:blank'); await page.goto(k.at(L, `/${l}/management/settings/workflow#library`)); await idle(page); await k.pub().locator('thead th').first().waitFor({timeout: T}).catch(() => {}); await sleep(600); const s = k.pub().locator('tr.gridRow').filter({hasText: 'Seeded public guide'}).first(); await s.locator('a.show_extras').click(); await s.locator('xpath=following-sibling::tr[1]').locator('a').first().click(); await k.ready(); o[l] = await k.formRead(); await k.snap(`language-${l}`, o[l]); }
            const a = await k.other(); for (const l of ['en', 'fr_CA']) if (o[l]) o[`open-${l}`] = await a.address(o[l].address); o.openBare = await a.address(k.pa(L, L.lib['Seeded public guide'])); return o;
        });
        await k.step('browsers', async () => { // a full Chromium and Firefox: does the PDF show in the tab, or save?
            const pw = require('@playwright/test'); const o = {}; const u = k.pa(W, W.lib['Seeded public guide']);
            for (const [n, start] of Object.entries({chromium: () => pw.chromium.launch({channel: 'chromium'}), firefox: () => pw.firefox.launch()})) { const br = await start(); try { const p = await br.newPage(); let saved = null; p.on('download', (d) => { saved = d.suggestedFilename(); }); await p.goto(u, {timeout: 20000}).catch((e) => { o[`${n}-error`] = flat(e.message, 120); }); await sleep(2500); o[n] = {address: rel(p.url()), saved, title: await p.title().catch(() => null), shows: await p.evaluate(() => (document.contentType || '') + ' ' + [...document.querySelectorAll('embed, #viewer, canvas')].map((e) => e.tagName).slice(0, 3).join(',')).catch((e) => flat(e.message, 100))}; await shot(p, `public-browser-${n}`).catch(() => {}); } finally { await br.close(); } } return o;
        });
    });

    // ================================================================================================= refused
    await part('refused', async (k) => {
        const {page} = k; const W = await world('f', {mg: 'manager', au: 'author'}, {libraryFiles: LIB}); const S = await W.sub('S', [], {libraryFiles: [lf('Seeded notes', 'Other'), lf('Kept', 'Other')]});
        const m = await k.other(); await k.as(W, 'mg'); await m.as(W, 'mg');
        await k.step('submissionLibrary', async () => { const o = {}; await k.openLib(W, S.id, 'mg'); o.before = await k.press(k.name(k.sub(), 'Seeded notes')); await m.openLib(W, S.id, 'mg'); o.del = await m.del(m.sub(), 'Seeded notes'); o.staleName = await k.press(k.name(k.sub(), 'Seeded notes'), 'sub-stale-pressed'); o.addressAgain = await k.address(app.url(`/index.php${o.before.answer.address}`)); await k.snap('sub-deleted-address', o.addressAgain); o.noSuch = await k.address(app.url(`/index.php${o.before.answer.address}`).replace(/libraryFileId=\d+/, 'libraryFileId=999999')); return o; });
        await k.step('publisherLibrary', async () => { const o = {}; await k.openTab(W); o.before = await k.press(k.name(k.pub(), 'Seeded public guide')); await m.openTab(W); o.del = await m.del(m.pub(), 'Seeded public guide'); o.staleName = await k.press(k.name(k.pub(), 'Seeded public guide'), 'pub-stale-pressed'); o.addressAgain = await k.address(app.url(`/index.php${o.before.answer.address}`)); await k.snap('pub-deleted-address', o.addressAgain); o.noSuch = await k.address(app.url(`/index.php${o.before.answer.address}`).replace(/libraryFileId=\d+/, 'libraryFileId=999999')); return o; });
    });

    // ================================================================================================= timing
    await part('timing', async (k) => {
        const {page, b} = k; const W = await world('i', {mg: 'manager', se: 'sectionEditor', au: 'author'}, {libraryFiles: LIB}); const S = await W.sub('S', [['se', 'sectionEditor']], {libraryFiles: [lf('Seeded notes', 'Other'), lf('Seeded report', 'Reports')]});
        const lists = {tab: {u: 'mg', open: () => k.openTab(W), g: () => k.pub(), a: 'Seeded public guide', z: 'Seeded private'}, sub: {u: 'mg', open: () => k.openLib(W, S.id, 'mg'), g: () => k.sub(), a: 'Seeded notes', z: 'Seeded report'}, vdl: {u: 'mg', open: async () => { await k.openLib(W, S.id, 'mg'); await k.openVdl(); }, g: () => k.pub(), a: 'Seeded public guide', z: 'Seeded private'},
            ...(isOPS ? {} : {subSe: {u: 'se', open: () => k.openLib(W, S.id, 'se'), g: () => k.sub(), a: 'Seeded notes', z: 'Seeded report'}, subAu: {u: 'au', open: () => k.openLib(W, S.id, 'au'), g: () => k.sub(), a: 'Seeded notes', z: 'Seeded report'}}), vdlRead: {u: 'se', open: async () => { await k.openLib(W, S.id, 'se'); await k.openVdl(); }, g: () => k.pub(), a: 'Seeded public guide', z: 'Seeded private', readOnly: true}};
        const strip = (g, n) => g.locator('tr.gridRow').filter({has: page.locator('a.pkp_linkaction_downloadFile').filter({hasText: n})}).first();
        const state = async (g, n) => { const r = strip(g, n); return {edit: await r.locator('xpath=following-sibling::tr[1]').locator('a').filter({hasText: /^\s*Edit\s*$/}).first().isVisible().catch(() => null), arrow: await r.locator('a.show_extras, a.hide_extras').first().getAttribute('class').catch(() => null)}; };
        const saves = () => { const s = []; const f = (d) => s.push(d.suggestedFilename()); page.on('download', f); return {s, off: () => page.off('download', f)}; };
        for (const [n, x] of Object.entries(lists)) await k.step(n, async () => {
            await k.as(W, x.u); const o = {}; const mark = () => { const t = Date.now(), e = b.errors.length, g = b.grids.length; return () => ({ms: Date.now() - t, errors: b.errors.slice(e).map((y) => `${y.at - t} ms ${y.text}`), redraws: b.grids.slice(g).map((y) => `${y - t} ms`)}); };
            if (!x.readOnly) {
                await x.open(); await sleep(800); let end = mark(); await strip(x.g(), x.a).locator('a.show_extras').click(); await sleep(3200); o.stripAlone = {...(await state(x.g(), x.a)), ...end()};
                await x.open(); await sleep(800); let sv = saves(); end = mark(); await k.name(x.g(), x.a).click(); await sleep(1000); await strip(x.g(), x.a).locator('a.show_extras').click(); await sleep(300); const early = await state(x.g(), x.a); await sleep(2700); o.stripAfterDownload = {early, late: await state(x.g(), x.a), saved: sv.s, ...end()}; sv.off(); await k.snap(`${n}-strip`, o.stripAfterDownload);
                await strip(x.g(), x.a).locator('a.show_extras').click(); await sleep(2500); o.stripAgain = await state(x.g(), x.a);
            }
            await x.open(); await sleep(800); let sv = saves(); let end = mark(); await k.name(x.g(), x.a).click(); await sleep(1000); await k.name(x.g(), x.z).click(); await sleep(4000); o.twoNames1s = {saved: sv.s, ...end()}; sv.off();
            o.listStillWorks = await k.press(k.name(x.g(), x.a));
            await x.open(); await sleep(800); sv = saves(); end = mark(); await k.name(x.g(), x.a).click(); await sleep(3500); await k.name(x.g(), x.z).click(); await sleep(4000); o.twoNames3s = {saved: sv.s, ...end()}; sv.off();
            if (!x.readOnly && x.u === 'mg') { // an "OK" within the two seconds, at a script's pace; then the same window with a wait before the press on the name's follower
                await x.open(); await sleep(800); end = mark(); const p = page.waitForEvent('download', {timeout: 15000}); await k.name(x.g(), x.a).click(); await p; await strip(x.g(), x.z).locator('a.show_extras').click(); await strip(x.g(), x.z).locator('xpath=following-sibling::tr[1]').locator('a').filter({hasText: /^\s*Edit\s*$/}).first().click(); await k.form().locator('select[name="fileType"]').waitFor({timeout: T}); await k.form().locator('input[name^="libraryFileName"]').first().fill(`${x.z}`); await k.button('OK').click(); const pressed = end().ms; await sleep(4500); o.okAfterDownload = {okPressedAt: pressed, formOpen: await k.form().count(), list: (await k.info(x.g())).rows, ...end()};
                await x.open(); await sleep(800); end = mark(); const p2 = page.waitForEvent('download', {timeout: 15000}); await k.name(x.g(), x.a).click(); await p2; await sleep(2600); await k.edit(x.g(), x.z, {name: x.z}); await sleep(3000); o.okAfterWait = end();
            }
            return o;
        });
    });

    // ================================================================================================= stages
    await part('stages', async (k) => {
        const {page} = k; const R = isOPS ? {se: 'sectionEditor'} : {ce: 'copyeditor', fc: 'funding'};
        const W = await world('s', {mg: 'manager', au: 'author', eb: 'editorialBoardMember', ...R}); const S = await W.sub('S', [...Object.entries(R), ['eb', 'editorialBoardMember']], {...DEC, libraryFiles: [lf('Seeded notes', 'Other')]});
        await k.step('list', async () => { await k.as(W, 'mg'); await k.openRoles(W); const o = await k.rolesList(); await k.snap('roles-list', o); return o; });
        const get = async (u) => { await k.as(W, u); const g = await k.openLib(W, S.id, u); if (!g) return {noLibrary: flat(await page.locator('body').innerText(), 200)}; return k.press(k.name(g, 'Seeded notes'), `${u}-pressed`); };
        const set = async (role, box, want) => { await k.as(W, 'mg'); await k.openRole(W, role); const o = {before: await k.stageBoxes(), section: flat(await k.rf().locator('fieldset, .section').filter({hasText: 'Stage Assignment'}).first().innerText().catch(() => null), 200)}; await k.rf().getByRole('checkbox', {name: box, exact: true}).setChecked(want); await k.snap(`role-${slug(role)}`, o); o.saved = await k.roleOk(); await k.openRole(W, role); o.after = await k.stageBoxes(); await k.roleCancel(); return o; };
        for (const [u, role, box, want] of isOPS ? [['eb', 'Editorial Board Member', 'Production', true], ['se', 'Moderator', 'Production', false]] : [['ce', 'Copyeditor', 'Submission', true], ['fc', 'Funding coordinator', 'Submission', false], ['eb', 'Editorial Board Member', 'Submission', true]]) await k.step(u, async () => ({before: await get(u), role: await set(role, box, want), after: await get(u)}));
        await k.step('manager', async () => { await k.as(W, 'mg'); return k.press(k.name(await k.openLib(W, S.id, 'mg'), 'Seeded notes')); });
        await k.step('listAfter', async () => { await k.as(W, 'mg'); await k.openRoles(W); const o = await k.rolesList(); await k.snap('roles-list-after', o); return o.rows; });
    });

    // ================================================================================================= settings
    await part('settings', async (k) => {
        const {page} = k; const W = await world('g', {mg: 'manager', au: 'author', cu: 'reader', ...(isOPS ? {} : {ed: 'editor', pe: 'productionEditor', two: ['manager', 'editor']})}, {libraryFiles: LIB}); const S = await W.sub('S', []);
        const ROLE = isOJS ? 'Journal editor' : 'Press editor'; const CUSTOM = `K2 desk ${W.p.slice(-5)}`;
        const read = async (n, label) => { await k.openRole(W, n); const o = await k.box(k.permit()); await k.snap(label, o); await k.roleCancel(); return o; };
        /** What a member of the role gets: the side menu, the typed address, and the Publisher Library from a submission. */
        const gets = async (u, label, change) => {
            await k.as(W, u); const o = {menu: await k.nav(W)}; await k.snap(`${label}-dashboard`); const g = await k.openTab(W); o.address = {landed: rel(page.url()), list: g ? (await k.info(g)).actions : null, text: g ? null : flat(await page.locator('main, .pkp_structure_main').first().innerText().catch(() => null), 200)}; await k.snap(`${label}-address`);
            if (!(await k.openLib(W, S.id, u))) { o.noLibrary = flat(await page.locator('body').innerText(), 300); await k.snap(`${label}-no-library`); return o; }
            const v = await k.openVdl(); o.vdl = await k.info(v); await k.snap(`${label}-vdl`, o.vdl);
            if (change) { o.add = (await k.add(v, {name: `Desk ${label}`, type: 'Other', file: file('desk.pdf')})).saved; o.edit = (await k.edit(k.pub(), `Desk ${label}`, {name: `Desk ${label} renamed`})).saved; await k.add(k.pub(), {name: `Desk ${label} gone`, type: 'Other', file: file('gone.pdf')}); o.del = await k.del(k.pub(), `Desk ${label} gone`); o.after = (await k.info(k.pub())).rows; await k.as(W, 'mg'); o.managersTab = (await k.info(await k.openTab(W))).rows; }
            return o;
        };
        await k.step('managerRole', async () => { await k.as(W, 'mg'); return read(MGRROLE, 'role-manager'); });
        if (!isOPS) {
            await k.step('installed', async () => ({editor: await read(ROLE, 'role-editor'), productionEditor: await read('Production editor', 'role-production')}));
            await k.step('editorTicked', () => gets('ed', 'editor-ticked', false));
            await k.step('untick', async () => { await k.as(W, 'mg'); await k.openRole(W, ROLE); await k.permit().uncheck(); const o = {saved: await k.roleOk()}; o.after = await read(ROLE, 'role-editor-unticked'); return o; });
            await k.step('editorUnticked', () => gets('ed', 'editor-unticked', true));
            await k.step('twoRoles', async () => { await k.as(W, 'two'); const o = {editorUnticked: await read(MGRROLE, 'two-roles-one-ticked')}; return o; });
        }
        await k.step('admin', async () => { await k.as(W, 'admin'); return read(MGRROLE, 'role-manager-admin'); });
        await k.step('newRole', async () => {
            await k.as(W, 'mg'); await k.openRoles(W); await page.locator('a').filter({hasText: /^\s*Create New Role\s*$/}).first().click(); await k.rf().waitFor({timeout: T}); await idle(page); await sleep(500); const o = {atOpen: await k.box(k.permit())};
            const levels = (await k.rf().locator('select[name="roleId"] option').allInnerTexts()).map((x) => x.trim()); o.levels = levels; await k.rf().locator('select[name="roleId"]').selectOption({label: levels.find((l) => /anager$/.test(l) && !/Subscription/.test(l))}); await sleep(500); o.atManagerLevel = await k.box(k.permit());
            await k.rf().locator('input[name^="name["]').first().fill(CUSTOM); await k.rf().locator('input[name^="abbrev["]').first().fill('KDK'); await k.snap('new-role', o); o.saved = await k.roleOk(); o.reopened = await read(CUSTOM, 'new-role-reopened');
            const gid = sql(app, `select s.user_group_id from user_group_settings s join user_groups g using (user_group_id) where s.setting_name = 'name' and s.setting_value = '${CUSTOM}' and g.context_id = ${W.id} limit 1`); const uid = sql(app, `select user_id from users where username = '${W.p}cu'`);
            sql(app, `insert into user_user_groups (user_group_id, user_id, date_start) values (${Number(gid)}, ${Number(uid)}, now() - interval '1 day')`); return o;
        });
        await k.step('customUnticked', () => gets('cu', 'custom-unticked', true));
        await k.step('customTicked', async () => { await k.as(W, 'mg'); await k.openRole(W, CUSTOM); const o = {box: await k.box(k.permit())}; await k.permit().check(); o.saved = await k.roleOk(); o.member = await gets('cu', 'custom-ticked', false); await k.as(W, 'cu'); o.memberOnManagerRole = await read(MGRROLE, 'custom-on-manager-role'); o.memberOnOwnRole = await read(CUSTOM, 'custom-on-own-role'); return o; });
        await k.step('customUntickedAgain', async () => { await k.as(W, 'mg'); await k.openRole(W, CUSTOM); const o = {box: await k.box(k.permit())}; await k.permit().uncheck(); o.saved = await k.roleOk(); o.member = (await gets('cu', 'custom-unticked-again', false)).menu; return o; });
    });

    // ================================================================================================= composer
    await part('composer', async (k) => {
        const {page} = k; const W = await world('c', {mg: 'manager', se: 'sectionEditor', au: 'author', ...(isOPS ? {} : {ed: 'editor'})}, {libraryFiles: LIB}); const S = await W.sub('S', [['se', 'sectionEditor']], {...DEC, libraryFiles: [lf('Seeded notes', 'Other')]});
        for (const u of isOPS ? ['se', 'mg'] : ['se', 'ed']) await k.step(u, async () => {
            await k.as(W, u); await k.openWf(W, S.id, u); const d = page.getByRole('button', {name: isOPS ? /^Decline/ : /^Send To Production$/}).first(); const o = {decision: (await d.innerText()).trim()}; await d.click(); await page.waitForURL(/decision/, {timeout: T}); await idle(page);
            const a = page.locator('.tox-tbtn:visible').filter({hasText: /^Attach Files$/}).first(); await a.waitFor({timeout: T}); await a.click(); const win = page.getByRole('dialog', {name: 'Attach Files', exact: true}); await win.getByRole('button', {name: 'Attach Library Files', exact: true}).first().click();
            const l = page.getByRole('dialog', {name: 'Library Files', exact: true}); await l.getByRole('link', {name: 'Download'}).first().waitFor({timeout: T}); await idle(page); o.rows = await l.locator('.selectSubmissionFileListItem').evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').trim())); await k.snap(`${u}-library-files`, o);
            const item = (n) => l.locator('.selectSubmissionFileListItem').filter({hasText: n}).first().getByRole('link', {name: 'Download'}).first(); for (const n of ['Seeded notes', 'Seeded public guide', 'Seeded private']) o[n] = await k.press(item(n), null, {wait: 500}); return o;
        });
    });

    // ================================================================================================= fresh
    await part('fresh', async (k) => {
        const {page} = k; const c = tag('u39k2q'); const W = {p: c, path: c}; await signIn(page, 'admin'); await idle(page);
        await k.step('create', async () => {
            await page.goto(app.url('/index.php/index/admin/contexts')); await idle(page); await page.getByRole('link', {name: isOJS ? 'Create Journal' : isOMP ? 'Create Press' : 'Create Server', exact: true}).click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
            const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first(); await f.locator('[id="context-name-control-en"], [id="context-name-control"]').first().fill(`K2 new ${c}`); await f.locator('[id="context-acronym-control-en"], [id="context-acronym-control"]').first().fill('KNEW'); await f.locator('[id^="context-urlPath-control"]').fill(c);
            await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); await f.locator('input[name="enabled"]').check();
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const s = (await w).status(); await sleep(1500); return {status: s, path: c};
        });
        k.b.who = `${c}/admin`;
        await k.step('library', async () => { const g = await k.openTab(W); const o = {list: await k.info(g)}; await g.locator('a').filter({hasText: /^\s*Add a file\s*$/}).click(); await k.ready(); o.window = await k.formRead(); await k.snap('library', o); await k.cancel(); return o; });
        await k.step('rolesList', async () => { await k.openRoles(W); const o = await k.rolesList(); await k.snap('roles-list', o); return o; });
        await k.step('permit', async () => { const o = {}; for (const n of [MGRROLE, ...(isOPS ? ['Moderator'] : [isOJS ? 'Journal editor' : 'Press editor', 'Production editor', isOJS ? 'Section editor' : 'Series editor', 'Copyeditor'])]) { await k.openRole(W, n); o[n] = await k.box(k.permit()); await k.snap(`role-${slug(n)}`, o[n]); await k.roleCancel(); } return o; });
    });
});
