// U63 on stable-3_5_0, claim check chunk K5: the DOAJ Export Plugin {OJS} (spec lines/stable-3_5_0/docs/specs/U63-import-export.md: Fields 100–119, Rules 33–45 and
// 35a's DOAJ half, Side effects "DOAJ statuses" and "DOAJ receives", Settings bullets 2–5; register OJS1, OJS5 (DOAJ half), OJS6, OJS8, OJS12, retired A5, OJS7, OJS9,
// OJS11; notes o, p, q, r, s, t, u, x, q1–q8, q21). OMP and OPS run the part `ctl` alone (they have no DOAJ tool).
//
// PART= one or more, comma separated (default all, this order). Each part seeds a scratch journal of its own (tag u63vk5<run><letter>), so any one runs alone:
//   ctl        the Tools list, the Plugins list's rows that name DOAJ and the tool's address, on `publicknowledge` of each app (read only)
//   plugins    {OJS} the plugin's row on a new scratch journal: box, links, a press on the box; the Tools list (q1)
//   settings   {OJS} the "Settings" tab: both fields, "Save", "Cancel", every way out with a change unsaved, "Register" before and after a reload; Distribution › "DOIs" (q2)
//   list       {OJS} the "Articles" list: rows, links, the filter and every search, the issue's window; the other tools' searches (q3)
//   paging     {OJS} 27 articles: pages, "Items per page", ticks on two pages
//   buttons    {OJS} the buttons without and with a key, nothing ticked (also in a full Chromium), "Export" ticked and unticked, an article the format refuses (q4)
//   mark       {OJS} "Mark registered", and the status filter at every value
//   versions   {OJS} a new version, an unpublishing, a second publishing (q8)
//   roles      {OJS} the tool opened as every permission level
//   noissue    {OJS} an article imported with no issue, and the list (q21)
//   register   {OJS} "Register" with DOAJ out of reach, as on every fleet (q5)
//   stub       {OJS} on a copy of the install (ownServer) whose DOAJ is doaj-stub.js beside this file: "Register" answered 201, 400, 200, 401, 500, slowly (q6)
//   task       {OJS} the same copy: the daily task by hand, DOAJ out of reach, refusing, answering (q7)
//   created    {OJS} the same copy: a journal made on "Create Journal"; the Site Administrator with no role in a journal
// `stub`, `task` and `created` share one copy when named together.
//
// Run (each part twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U63-stable-3_5_0 PROBE_AGENT=ccK5 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U63-stable-3_5_0/K5/k5.js
// Facts: k5-<part>-<run>-<app>.json; each screen k5-<part>-<label>-<run>-<app>.json / .png. No assertions: the script records.
const fs = require('fs'); const path = require('path'); const {spawn} = require('child_process');
const {chromium} = require('@playwright/test');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql, cli, ownServer, serverLog} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1'; const T = 30_000;
const ALL = ['ctl', 'plugins', 'settings', 'list', 'paging', 'buttons', 'mark', 'versions', 'roles', 'noissue', 'register', 'stub', 'task', 'created'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL; for (const p of PARTS) if (!ALL.includes(p)) throw new Error(`no part ${p}`);
const on = (p) => PARTS.includes(p);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u == null ? '' : u).replace(/^https?:\/\/127[^/]+/, '');
/** Texts in one shape from run to run: DOAJ's address without what follows it. */
const clean = (v) => (typeof v === 'string' ? v.replace(/(doaj\.org\/api\/articles)\?[^\s`'"<]*/g, '$1?…') : Array.isArray(v) ? v.map(clean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)])) : v);
const KEY = 'u63vk5-dummy-key'; const TASK = 'APP\\plugins\\importexport\\doaj\\DOAJInfoSender';
const LIST = '#submissionsListGridContainer .pkp_controllers_grid'; const FORM = '#exportSubmissionXmlForm'; const SET = '#doajSettingsForm';
const I1 = {volume: 1, number: 1, year: 2025}; const I2 = {volume: 1, number: 2, year: 2026}; const I3 = {volume: 1, number: 3, year: 2024};
const ISSUES = [{...I1, published: true}, {...I2}, {...I3, published: true}]; const N1 = 'Vol. 1 No. 1 (2025)';
process.on('unhandledRejection', (e) => console.log('[k5 a wait nobody read]', flat(e && e.message, 200)));

forEachApp(async (fleet) => {
    const OJS = fleet.name === 'ojs'; const t0 = Date.now();
    const log = (...a) => console.log(`[k5 ${RUN} ${fleet.name} +${Math.round((Date.now() - t0) / 1000)}s]`, ...a);
    /** One part: its steps' facts go to k5-<part>; a step that throws is named and the next one runs. */
    async function part(name, fn) {
        if (!on(name)) return; log('== part', name); const o = {};
        const step = async (k, f) => { try { o[k] = clean(await f()); log(name, k, JSON.stringify(o[k]).slice(0, 500)); } catch (e) { o[k] = {ERROR: flat(e.stack || e, 700)}; log(`${name} › ${k} FAILED`, flat(e.message, 300)); } record(`k5-${name}`, o); return o[k]; };
        try { await fn(step, o); } catch (e) { o.ERROR = flat(e.stack || e, 900); log(`part ${name} FAILED`, flat(e.message, 300)); } record(`k5-${name}`, o);
    }
    const P = {}; // the part's letter → its journal
    /** A scratch journal: m, e, p manager-level, s Section Editor, c Copyeditor, a and b Authors (Ada Lovelace, Bela Quill), v Reviewer, r Reader. */
    async function journal(letter, {subs = [], few = true, context = {}, ...rest} = {}) {
        const t = tag(`u63vk5${RUN}${letter}`); const who = [['m', 'manager', 'Mona', 'Manager'], ['a', 'author', 'Ada', 'Lovelace'], ['b', 'author', 'Bela', 'Quill']];
        if (!few) who.push(['e', 'editor', 'Edda', 'Editor'], ['p', 'productionEditor', 'Pia', 'Production'], ['s', 'sectionEditor', 'Sami', 'Section'], ['c', 'copyeditor', 'Cleo', 'Copy'], ['v', 'externalReviewer', 'Vera', 'Reviewer'], ['r', 'reader', 'Rae', 'Reader']);
        const r = await fleet.api.createContext({tag: t, issues: ISSUES, context: {name: `U63 K5 ${letter} ${RUN}`, acronym: 'KFIVE', contactName: 'Pat Principal', contactEmail: `${t}pc@mail.test`, country: 'CA', ...context}, users: who.map(([k, role, givenName, familyName]) => ({username: `${t}${k}`, roles: [role], givenName, familyName})), ...rest});
        const J = {path: t, id: r.contextId, m: `${t}m`, subs: {}}; P[letter] = J;
        for (const [k, title, spec = {}] of subs) { const {by = 'a', ...more} = spec; const s = await fleet.api.createSubmission({tag: `${t}${k}`.slice(0, 32), context: t, submitter: `${t}${by}`, title, ...more}); J.subs[k] = {id: s.submissionId, pub: s.publicationId, title}; }
        log(`journal ${letter} ${t} id ${J.id}`, JSON.stringify(J.subs).slice(0, 300)); return J;
    }
    const inI1 = {published: true, issue: I1};

    /** One signed-in browser on `app` (the fleet or a copy), with its dialogs, and the screens it can be taken to. */
    async function open(app, user, contextPath, partName) {
        const {page, context, close} = await launch(app); const dialogs = []; const policy = {confirm: 'accept'};
        page.on('dialog', (d) => { const yes = d.type() === 'beforeunload' ? policy.unload !== 'stay' : d.type() !== 'confirm' || policy.confirm === 'accept'; dialogs.push({type: d.type(), text: flat(d.message(), 300), answered: yes ? 'OK' : 'Cancel'}); (yes ? d.accept() : d.dismiss()).catch(() => {}); });
        if (user) { await signIn(page, user, contextPath ? {contextPath} : {}); await idle(page).catch(() => {}); }
        const W = {page, context, close, dialogs, policy, app, posts: []}; page.on('response', (r) => { if (r.request().method() === 'POST' && /importexport\/plugin/.test(r.url())) W.posts.push(`${r.status()} ${rel(r.url()).replace(/^.*\/plugin\//, '').slice(0, 90)}`); });
        W.since = (n) => dialogs.slice(n); W.cu = (ctx, p = '') => app.url(`/index.php/${ctx}/en${p}`);
        W.go = async (u) => { let st; try { const r = await page.goto(u); st = r && r.status(); } catch (e) { st = flat(e.message, 120); } await idle(page).catch(() => {}); return st; };
        W.snap = async (label, extra = {}) => { const s = await screen(page).catch((e) => ({url: page.url(), screenError: flat(e.message, 300), notices: [], browserDialogs: []})); record(`k5-${partName}-${label}`, clean({...s, ...extra})); await shot(page, `k5-${partName}-${label}`).catch(() => {}); return s; };
        W.tabs = () => page.locator('#importExportTabs > ul > li').evaluateAll((ls) => ls.map((l) => `${l.textContent.replace(/\s+/g, ' ').trim()}${l.getAttribute('aria-selected') === 'true' ? '*' : ''}`)).catch(() => []);
        W.tab = async (name) => { await page.locator('#importExportTabs [role=tab]').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)}).first().click(); await idle(page).catch(() => {}); await sleep(700); };
        W.settled = async () => { await page.locator(`${LIST} tbody`).first().waitFor({state: 'attached', timeout: 15_000}).catch(() => {}); await idle(page).catch(() => {}); await sleep(400); };
        /** The tool, by its address; `tab` presses that tab. */
        W.tool = async (ctx, tabName) => { const status = await W.go(W.cu(ctx, '/management/importexport/plugin/DOAJExportPlugin')); await page.locator(`${SET} input[name=apiKey]`).waitFor({timeout: 15_000}).catch(() => {}); if (tabName) { await W.tab(tabName); await W.settled(); } return status; };
        W.list = () => page.locator(LIST).first().evaluate((g) => {
            const x = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const vis = (e) => !!(e && e.getClientRects().length); const f = g.querySelector('form.filter');
            return {title: x(g.querySelector('.header h4, .header h3, .header h2')), links: [...g.querySelectorAll('.header .actions a')].filter(vis).map(x), cols: [...g.querySelectorAll('thead th')].map(x),
                rows: [...g.querySelectorAll('tbody tr.gridRow')].filter(vis).map((r) => [...r.querySelectorAll('td')].map(x).slice(1).join(' | ')), empty: [...g.querySelectorAll('tbody.empty')].filter(vis).map(x), paging: x(g.querySelector('.gridPaging')),
                filterShown: vis(f), filter: f && vis(f) ? {selects: [...f.querySelectorAll('select')].map((s) => `${s.name}: ${[...s.options].map((o) => o.text.trim() + (o.selected ? '*' : '')).join(' / ')}`), box: f.querySelector('input[name=search]').value, button: [...f.querySelectorAll('button')].map(x)} : null};
        }, null, {timeout: 10_000}).catch(async () => ({none: true, panel: flat(await page.locator('#submissionsListGridContainer').innerText().catch(() => null), 200)}));
        W.rows = async () => { const l = await W.list(); return l.none ? l : l.rows.length ? l.rows : l.empty; };
        W.controls = () => page.locator(FORM).evaluate((f) => ({validation: (() => { const v = f.querySelector('input[name=validation]'); return v && {ticked: v.checked, label: (v.closest('label') || v.parentElement).innerText.trim()}; })(), buttons: [...f.querySelectorAll('ul.export_actions button')].map((b) => `${b.innerText.trim()}${b.disabled ? ' (disabled)' : ''}`)})).catch((e) => ({none: flat(e.message, 100)}));
        W.btn = (name) => page.locator(`${FORM} ul.export_actions`).getByRole('button', {name, exact: true});
        W.tick = async (...ids) => { for (const id of ids) await page.locator(`${LIST} input[type=checkbox][value="${id}"]`).first().check({timeout: 10_000}); };
        W.validation = (yes) => page.locator(`${FORM} input[name=validation]`).setChecked(yes);
        /** Press one button of the list's form: the post's answer, a download or the page it ends on, the notices. */
        W.press = async (name, label) => {
            const o = {}; const n = dialogs.length; const started = Date.now(); const answer = page.waitForResponse((r) => r.request().method() === 'POST' && /exportSubmissions/.test(r.url()), {timeout: 90_000}).catch(() => null); const dl = page.waitForEvent('download', {timeout: 90_000}).catch(() => null);
            await W.btn(name).click(); const r = await answer; if (!r) { o.post = null; await W.snap(label, {facts: o}); return o; }
            const h = r.headers(); o.post = {status: r.status(), type: h['content-type'] || null, attachment: h['content-disposition'] || null, to: h.location ? rel(h.location) : null};
            if (/attachment/i.test(o.post.attachment || '')) {
                const d = await dl; const file = outFile(`k5-${partName}-${label}.xml`); await d.saveAs(file); const xml = fs.readFileSync(file, 'utf8');
                o.download = {name: d.suggestedFilename(), bytes: xml.length, records: (xml.match(/<record>/g) || []).length, titles: [...xml.matchAll(/<title[^>]*>([^<]*)</g)].map((m) => m[1]), schema: (xml.match(/noNamespaceSchemaLocation="([^"]*)"/) || [])[1]}; await sleep(1500); o.after = await W.controls();
            } else { await page.waitForLoadState('load').catch(() => {}); await Promise.race([idle(page).catch(() => {}), sleep(r.status() >= 400 ? 1500 : 20_000)]); if (r.status() < 400) await W.settled(); }
            o.ms = Date.now() - started; const s = await W.snap(label); o.url = rel(page.url()); o.notices = s.notices; o.dialogs = dialogs.slice(n); o.tabs = await W.tabs(); o.body = r.status() >= 400 ? flat(await page.locator('body').innerText().catch(() => null), 1200) : undefined; o.rows = r.status() < 400 ? await W.rows() : undefined; return o;
        };
        W.openFilter = async () => { const f = page.locator(`${LIST} form.filter`).first(); if (!(await f.isVisible().catch(() => false))) { await page.locator(`${LIST} .header a.pkp_linkaction_search`).first().click(); await f.waitFor({state: 'visible', timeout: 10_000}); await sleep(400); } return f; };
        W.search = async ({column, text, issue, status, enter}) => {
            const f = await W.openFilter(); if (column) await f.locator('select[name=column]').selectOption({label: column}); if (text !== undefined) await f.locator('input[name=search]').fill(text); if (issue) await f.locator('select[name=issueId]').selectOption({label: issue}); if (status) await f.locator('select[name=statusId]').selectOption({label: status});
            const w = page.waitForResponse((r) => /fetch-grid|fetchGrid/.test(r.url()), {timeout: 15_000}).catch(() => null); if (enter) await f.locator('input[name=search]').press('Enter'); else await f.getByRole('button', {name: 'Search', exact: true}).click(); const r = await w; await W.settled(); const l = await W.list(); return {answer: r && r.status(), rows: l.rows && l.rows.length ? l.rows : l.empty, filterShown: l.filterShown, paging: l.paging};
        };
        W.form = () => page.locator(SET).evaluate((f) => ({key: f.querySelector('input[name=apiKey]').value, type: f.querySelector('input[name=apiKey]').type, auto: f.querySelector('input[name=automaticRegistration]').checked})).catch((e) => ({none: flat(e.message, 120)}));
        W.key = () => page.locator(`${SET} input[name=apiKey]`); W.auto = () => page.locator(`${SET} input[name=automaticRegistration]`);
        W.save = async () => { const w = page.waitForResponse((r) => r.request().method() === 'POST' && /verb=save/.test(r.url()), {timeout: T}).catch(() => null); await page.locator(SET).getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await idle(page).catch(() => {}); await sleep(800); return {answer: r && r.status(), samePage: await W.form()}; };
        W.setUp = async (ctx, key, auto) => { await W.tool(ctx); await W.key().fill(key); await W.auto().setChecked(auto); const r = await W.save(); await W.snap(`setup-${ctx.slice(-9)}`); await W.tool(ctx); return {...r, reloaded: await W.form()}; };
        W.statuses = async (ctx) => { await W.tool(ctx, 'Articles'); return W.rows(); };
        W.flow = (ctx) => { const {PublishScreen} = require(path.join(fleet.suiteDir, 'pages', 'PublishSchedulePages.js')); return new PublishScreen(page, ctx); };
        W.publish = async (ctx, id, {issue, title, label = 'Schedule For Publication', first} = {}) => { const s = W.flow(ctx); await s.gotoEditorial(id); await s.selectPage('Title & Abstract'); if (first) await first(s); if (title) await s.saveTitle(title); if (issue) await s.pressPublishAndPickIssue(issue, label); else await s.pressPublishDirect(label); await s.confirmPublishing('Publish'); await idle(page).catch(() => {}); return 'published'; };
        W.newVersion = async (ctx, id, title, {publish = true} = {}) => { const s = W.flow(ctx); await s.gotoEditorial(id); await s.selectPage('Title & Abstract'); await s.createNewVersion(); await idle(page).catch(() => {}); await s.selectPage('Title & Abstract'); await idle(page).catch(() => {}); await sleep(1000); await s.saveTitle(title); if (publish) { await s.pressPublishDirect('Publish'); await s.confirmPublishing('Publish'); } await idle(page).catch(() => {}); return publish ? 'version 2 published' : 'version 2 a draft'; };
        W.unpublish = async (ctx, id) => { const s = W.flow(ctx); await s.gotoEditorial(id); await s.selectPage('Title & Abstract'); await s.unpublish(); await idle(page).catch(() => {}); return 'unpublished'; };
        W.toolsList = async (ctx) => { await W.go(W.cu(ctx, '/management/tools')); await page.locator('.pkp_page_importexport_plugins li').first().waitFor({timeout: 15_000}).catch(() => {}); return (await page.locator('.pkp_page_importexport_plugins li').allInnerTexts()).map((x) => flat(x, 200)); };
        /** Settings › Website › "Plugins": every row that names DOAJ, and its group. */
        W.pluginRows = async (ctx) => { await W.go(W.cu(ctx, '/management/settings/website')); await page.locator('#plugins-button').click(); await idle(page).catch(() => {}); await page.locator('#component-grid-settings-plugins-settingsplugingrid tr.gridRow, [id^="component-grid-settings-plugins"] tr.gridRow').first().waitFor({timeout: T}); await sleep(600);
            return page.evaluate(() => { const x = (e) => e.innerText.replace(/\s+/g, ' ').trim(); let group = null; const out = {groups: [], doaj: []}; for (const r of document.querySelectorAll('[id^="component-grid-settings-plugins"] tr')) { if (r.classList.contains('category') || r.classList.contains('group')) { group = x(r); out.groups.push(group); } else if (r.classList.contains('gridRow') && /doaj/i.test(r.textContent)) { const b = r.querySelector('input[type=checkbox]'); out.doaj.push({group, id: r.id.replace(/^.*-row-/, ''), text: x(r), box: b && {ticked: b.checked, disabled: b.disabled, drawn: !!b.getClientRects().length}}); } } return out; }); };
        return W;
    }
    /** Settings › Website › "Setup" › "Languages" › "Submission Languages": add the languages and tick every box of their rows, then one published article in each. */
    async function articlesIn(J, partName, langs) {
        await withPage(fleet, J.m, J.path, partName, async (W) => {
            const {page} = W; await W.go(W.cu(J.path, '/management/settings/website#setup/languages')); await page.locator('#setup-button').click(); await page.locator('#languages-button').click(); await idle(page); const grid = page.locator('[id^="component-grid-settings-languages-submissionlanguagegrid"]').first(); await grid.waitFor({timeout: T});
            await grid.locator('.header .actions a').first().click(); const form = page.locator('#addLanguageForm'); await form.waitFor({timeout: T}); await idle(page); for (const l of langs) await form.locator(`input[type=checkbox][value="${l}"]`).check(); const w = page.waitForResponse((r) => /add-languages|addLanguages/.test(r.url()), {timeout: T}); await form.getByRole('button', {name: 'Save', exact: true}).click(); await w; await idle(page); await sleep(1500);
            for (const l of langs) for (let i = 0; i < 4; i++) { const b = grid.locator('tr.gridRow').filter({hasText: l}).locator('input[type=checkbox]:not(:checked):enabled').first(); if (!(await b.count())) break; await b.click(); await idle(page); await sleep(900); } await W.snap('languages'); });
        for (const l of langs) { const title = `Bilbil nest songs ${l}`; const s = await fleet.api.createSubmission({tag: `${J.path}${l}`.slice(0, 32), context: J.path, submitter: `${J.path}a`, locale: l, title: {[l]: title}, abstract: {[l]: 'Bilbil abstract'}, published: true, issue: I1}); J.subs[l] = {id: s.submissionId, title}; }
        return J.subs;
    }
    /** An article brought in published and with no issue: one exported on the command line, its issue details cut, imported on the Native XML Plugin's page. */
    async function importNoIssue(W, J, k) {
        const {page, app} = W; const src = outFile(`k5-exported-${J.path.slice(-9)}.xml`); const file = outFile(`k5-noissue-${J.path.slice(-9)}.xml`); const r0 = cli(app, 'tools/importExport.php', ['NativeImportExportPlugin', 'export', src, J.path, 'article', String(J.subs[k].id)]); const xml = fs.readFileSync(src, 'utf8'); const cut = xml.replace(/<issue_identification>[\s\S]*?<\/issue_identification>/g, '').split(J.subs[k].title).join('Quokka dawn foraging'); fs.writeFileSync(file, cut);
        await W.go(W.cu(J.path, '/management/importexport/plugin/NativeImportExportPlugin')); const up = page.waitForResponse((r) => /uploadImportXML/.test(r.url()), {timeout: T}); await page.locator('#importXmlForm input[type=file]').first().setInputFiles(file); await up; await idle(page); await sleep(800); const done = page.waitForResponse((r) => /\/import\?/.test(r.url()), {timeout: 60_000}).catch(() => null);
        await page.locator('#importXmlForm').getByRole('button', {name: 'Import', exact: true}).click(); const r = await done; await idle(page); await sleep(2000); await W.snap('import'); J.subs.qk = {id: Number(q(app, `select max(submission_id) from submissions where context_id = ${J.id}`)[0]), title: 'Quokka dawn foraging'};
        return {exportCode: r0.code, hadIssue: xml !== cut, answer: r && r.status(), text: flat(await page.locator('#importExportTabs > [role=tabpanel]:visible').innerText(), 500), stored: stored(app, J), issue: q(app, `select coalesce(issue_id::text, 'none') || ', status ' || status from publications where submission_id = ${J.subs.qk.id}`)};
    }
    const withPage = async (app, user, ctx, partName, fn) => { const W = await open(app, user, ctx, partName); try { return await fn(W); } finally { await W.close().catch(() => {}); } };
    const q = (app, s) => sql(app, s).split('\n').filter(Boolean);
    const stored = (app, J) => q(app, `select s.submission_id, coalesce(ss.setting_value, '-'), s.status from submissions s left join submission_settings ss on ss.submission_id = s.submission_id and ss.setting_name = 'doaj::status' where s.context_id = ${J.id} order by 1`).map((l) => { const [id, v, st] = l.split('|'); const k = Object.keys(J.subs).find((x) => String(J.subs[x].id) === id); return `${k || id}: ${v} (submission status ${st})`; });

    // ================================================================================================ ctl
    await part('ctl', async (step) => withPage(fleet, 'manager.maya', 'publicknowledge', 'ctl', async (W) => {
        await step('tools', async () => { const l = await W.toolsList('publicknowledge'); await W.snap('tools'); return l; });
        await step('plugins', async () => { const r = await W.pluginRows('publicknowledge'); await W.snap('plugins'); return r; });
        await step('address', async () => { const st = await W.go(W.cu('publicknowledge', '/management/importexport/plugin/DOAJExportPlugin')); await W.snap('address'); return {status: st, text: flat(await W.page.locator('body').innerText(), 200)}; });
        if (OJS) await step('search', async () => { // OJS6's other names, on the seeded journal
            await W.tool('publicknowledge', 'Articles'); const all = await W.list(); await W.snap('pk-articles'); const out = {all: {rows: all.rows, paging: all.paging}};
            for (const w of ['Signalling', 'signalling']) out[w] = (await W.search({column: 'Article Title', text: w})).rows; return out; });
    }));
    if (!OJS) return;

    // ================================================================================================ plugins
    await part('plugins', async (step) => {
        const J = await journal('g', {few: false});
        for (const [who, user] of [['manager', J.m], ['editor', `${J.path}e`], ['admin', 'admin']]) await withPage(fleet, user, J.path, 'plugins', async (W) => {
            await step(`rows-${who}`, async () => { const r = await W.pluginRows(J.path); await W.snap(`plugins-${who}`); return r; });
            await step(`row-${who}`, async () => { // the box pressed, the row's own links
                const row = W.page.locator('[id^="component-grid-settings-plugins"] tr.gridRow').filter({hasText: 'DOAJ Export Plugin'}).first(); const box = row.locator('input[type=checkbox]'); const out = {};
                out.press = await box.click({timeout: 3000}).then(() => 'taken').catch((e) => flat(e.message, 120)); await sleep(800); out.forced = await box.click({force: true, timeout: 3000}).then(() => 'sent').catch((e) => flat(e.message, 120)); await sleep(800); out.windows = await W.page.locator('[role=dialog]:visible').allInnerTexts(); out.tickedAfter = await box.isChecked();
                await row.locator('a.show_extras').click().catch((e) => { out.arrow = flat(e.message, 120); }); await sleep(700); const ctl = row.locator('xpath=following-sibling::tr[1]'); out.links = (await ctl.locator('a').allInnerTexts()).map((x) => flat(x, 50)); await W.snap(`row-${who}`);
                const link = ctl.getByRole('link', {name: 'Import/Export Data', exact: true}); if (await link.count()) { await link.click(); await W.page.waitForURL(/importexport/, {timeout: 15_000}).catch(() => {}); await idle(W.page).catch(() => {}); out.opens = {url: rel(W.page.url()), h1: await W.page.locator('h1').allInnerTexts()}; } return out;
            });
            await step(`tools-${who}`, async () => { const l = await W.toolsList(J.path); await W.snap(`tools-${who}`); return l; });
        });
    });

    // ================================================================================================ settings
    await part('settings', async (step) => {
        const J = await journal('s', {subs: [['x', 'Axolotl limb memory', inI1]]});
        await withPage(fleet, J.m, J.path, 'settings', async (W) => {
            const {page, dialogs, policy} = W;
            await step('opened', async () => {
                await W.toolsList(J.path); await page.getByRole('link', {name: 'DOAJ Export Plugin', exact: true}).click(); await page.waitForURL(/DOAJExportPlugin/); await W.key().waitFor({timeout: T}); await idle(page); const s = await W.snap('opened');
                for (const [d, l] of [['"Contact DOAJ for inclusion"', page.getByRole('link', {name: 'Contact DOAJ for inclusion'})], ['"DOAJ API Key"', W.key()], ['the automatic-deposit box', W.auto()], ['the "Articles" list', page.locator(LIST)], ['"Mark registered"', W.btn('Mark registered')]]) await loc(page, `DOAJ tool: ${d}`, l);
                return {h1: await page.locator('h1').allInnerTexts(), title: s.title, trail: flat(await page.locator('nav.app__breadcrumbs, .app__breadcrumbs').first().innerText().catch(() => null)), tabs: await W.tabs(), form: await W.form(), maxlength: await W.key().getAttribute('maxlength'), text: flat(await page.locator('#settings-tab').innerText(), 1500),
                    asterisks: await page.locator(`${SET} .req, ${SET} [aria-required=true], ${SET} [required]`).count(), buttons: await page.locator('#settings-tab').locator('button, .formButtons a, .pkp_button').allInnerTexts()};
            });
            await step('link', async () => { const a = page.getByRole('link', {name: 'Contact DOAJ for inclusion'}); await W.context.route(/doaj\.org/, (r) => r.fulfill({contentType: 'text/html', body: '<p>answered in the browser</p>'})); const pop = W.context.waitForEvent('page', {timeout: 10_000}).catch(() => null); await a.click(); const p = await pop; await sleep(700); const out = {href: await a.getAttribute('href'), target: await a.getAttribute('target'), newTab: p && p.url(), thisTab: rel(page.url())}; if (p) await p.close(); return out; });
            await step('typed55', async () => { await W.key().click(); await W.key().pressSequentially('Ab3'.repeat(18) + 'Z'); const f = await W.form(); await W.snap('typed55'); return {...f, length: f.key.length}; });
            // ---- the ways out with a change unsaved
            const toArticles = async (answer) => { policy.confirm = answer; const n = dialogs.length; await page.locator('#importExportTabs [role=tab]').filter({hasText: /^\s*Articles\s*$/}).first().click(); await sleep(1200); const r = {asked: W.since(n), tabs: await W.tabs()}; policy.confirm = 'accept'; return r; };
            for (const caret of ['in', 'out']) await step(`tab-caret-${caret}`, async () => {
                await W.tool(J.path); await W.key().click(); await W.key().pressSequentially(`unsaved-${caret}`); if (caret === 'out') await W.key().press('Tab'); await sleep(300);
                const out = {cancel: await toArticles('dismiss'), stays: await W.form()}; await W.snap(`tab-${caret}-cancel`); out.ok = await toArticles('accept'); await W.settled(); await W.snap(`tab-${caret}-ok`); const n = dialogs.length; await W.tab('Settings'); out.back = {...(await W.form()), asked: W.since(n), tabs: await W.tabs()}; out.again = await toArticles('accept'); await W.tool(J.path); out.reloaded = await W.form(); return out;
            });
            await step('tab-box-only', async () => { await W.tool(J.path); await W.auto().check(); const out = {cancel: await toArticles('dismiss'), stays: await W.form(), ok: await toArticles('accept')}; await W.tab('Settings'); out.back = await W.form(); await W.tool(J.path); out.reloaded = await W.form(); return out; });
            await step('tab-unchanged', async () => { await W.tool(J.path); return toArticles('dismiss'); });
            for (const caret of ['in', 'out']) await step(`cancel-${caret}`, async () => {
                await W.tool(J.path); await W.key().click(); await W.key().pressSequentially(`typed-${caret}`); if (caret === 'out') await W.key().press('Tab'); const n = dialogs.length; const posts = []; const h = (r) => { if (r.method() === 'POST') posts.push(rel(r.url()).slice(0, 120)); }; page.on('request', h);
                await page.locator(SET).getByRole('link', {name: 'Cancel', exact: true}).or(page.locator(SET).getByRole('button', {name: 'Cancel', exact: true})).click(); await sleep(1500); page.off('request', h); const s = await W.snap(`cancel-${caret}`); const out = {form: await W.form(), asked: W.since(n), notices: s.notices, posts, url: rel(page.url())}; out.thenArticles = await toArticles('dismiss'); await W.tab('Settings'); out.back = await W.form(); await W.tool(J.path); out.reloaded = await W.form(); return out;
            });
            for (const [k, leave] of [['sidemenu', async () => { await page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('link', {name: 'Tools', exact: true}).first().click(); await page.waitForURL(/management\/tools/, {timeout: T}); }], ['reload', async () => { await page.reload(); }], ['address', async () => { await page.goto(W.cu(J.path, '/management/tools')); }]]) for (const caret of ['in', 'out']) await step(`leave-${k}-${caret}`, async () => {
                await W.tool(J.path); await W.key().click(); await W.key().pressSequentially('left-behind'); if (caret === 'out') await W.key().press('Tab'); await sleep(300); const n = dialogs.length; await leave(); await idle(page).catch(() => {}); const out = {asked: W.since(n), url: rel(page.url())}; await W.tool(J.path); out.form = await W.form(); return out;
            });
            await step('cancel-then-leave', async () => { await W.tool(J.path); await W.key().click(); await W.key().pressSequentially('typed'); await W.key().press('Tab'); await page.locator(SET).getByRole('link', {name: 'Cancel', exact: true}).or(page.locator(SET).getByRole('button', {name: 'Cancel', exact: true})).click(); await sleep(800); const n = dialogs.length; await page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('link', {name: 'Tools', exact: true}).first().click(); await page.waitForURL(/management\/tools/, {timeout: T}); return {asked: W.since(n), url: rel(page.url())}; });
            await step('leave-stay', async () => { await W.tool(J.path); await W.key().click(); await W.key().pressSequentially('kept'); policy.unload = 'stay'; const n = dialogs.length; await page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('link', {name: 'Tools', exact: true}).first().click(); await sleep(2500); policy.unload = null; return {asked: W.since(n), url: rel(page.url()), form: await W.form()}; });
            await step('back', async () => { await W.toolsList(J.path); await page.getByRole('link', {name: 'DOAJ Export Plugin', exact: true}).click(); await page.waitForURL(/DOAJExportPlugin/); await W.key().waitFor({timeout: T}); await idle(page); await W.key().click(); await W.key().pressSequentially('before-back'); await W.key().press('Tab'); const n = dialogs.length; await page.goBack(); await idle(page).catch(() => {}); const out = {asked: W.since(n), url: rel(page.url())}; await page.goForward(); await idle(page).catch(() => {}); await W.key().waitFor({timeout: T}).catch(() => {}); await sleep(800); out.forward = {url: rel(page.url()), form: await W.form()}; await W.snap('forward'); return out; });
            // ---- "Save"
            const saveAs = async (label, key, auto) => { await W.tool(J.path); if (key != null) await W.key().fill(key); if (auto != null) await W.auto().setChecked(auto); const r = await W.save(); const s = await W.snap(`save-${label}`); const n = dialogs.length; const then = await toArticles('dismiss'); await W.settled(); const samePage = await W.controls(); await W.tool(J.path); const form = await W.form(); await W.snap(`save-${label}-reloaded`); await W.tab('Articles'); await W.settled(); return {...r, notices: s.notices, askedAfterSave: W.since(n).concat(then.asked), buttonsSamePage: samePage.buttons, reloaded: form, buttonsReloaded: (await W.controls()).buttons}; };
            await step('save-empty', () => saveAs('empty', '', false));
            await step('save-key-auto', () => saveAs('key-auto', KEY, true));
            await step('save-long', () => saveAs('long', 'L'.repeat(60), null));
            await step('save-auto-alone', () => saveAs('auto-alone', '', true)); // the tick with no key: "Nothing on the tab is required"
            await step('save-enter', async () => { await W.tool(J.path); await W.key().fill('by-enter'); const w = page.waitForResponse((r) => r.request().method() === 'POST' && /verb=save/.test(r.url()), {timeout: 6000}).catch(() => null); await W.key().press('Enter'); const r = await w; await idle(page).catch(() => {}); const s = await W.snap('enter'); await W.tool(J.path); return {answer: r && r.status(), notices: s.notices, reloaded: await W.form()}; });
            await step('save-empty-again', () => saveAs('empty-again', '', false));
            await step('dois', async () => { await W.go(W.cu(J.path, '/management/settings/distribution')); await page.getByRole('tab', {name: 'DOIs', exact: true}).click(); await idle(page); await sleep(800); const out = {}; const panel = page.getByRole('tabpanel', {name: 'DOIs', exact: true}); out.tabs = await panel.getByRole('tab').allInnerTexts(); for (const k of out.tabs) { await panel.getByRole('tab', {name: k, exact: true}).click(); await sleep(700); await W.snap(`dois-${k}`); out[k] = flat(await panel.innerText(), 2500); } out.versioning = /version/i.test(JSON.stringify(out)); return out; });
        });
    });

    // ================================================================================================ list
    await part('list', async (step) => {
        const ready = {decisions: ['skipExternalReview', 'sendToProduction']};
        const J = await journal('l', {few: false, enableDois: true, doiPrefix: '10.1234', enabledDoiTypes: ['publication'], subs: [['ax', 'Axolotl limb memory', inI1], ['ok', 'Okapi forest census', inI1], ['tp', 'Tapir seed dispersal', {published: true, issue: I3, by: 'b'}], ['un', 'Narwhal tusk acoustics'], ['sc', 'Wombat burrow geometry', {published: true, issue: I2}], ['he', 'Heron wading depth', ready], ['no', 'Ibex cliff balance', ready]]});
        await withPage(fleet, J.m, J.path, 'list', async (W) => {
            const {page, dialogs, policy} = W;
            await step('heron', async () => W.publish(J.path, J.subs.he.id, {issue: N1, first: async (s) => { const b = s.primaryColumn().locator('[id="titleAbstract-prefix-control-en"]'); await b.waitFor({timeout: T}); await b.fill('The'); const w = page.waitForResponse((r) => r.request().method() !== 'GET' && /\/publications\/\d+$/.test(new URL(r.url()).pathname)); await s.primaryColumn().getByRole('button', {name: 'Save', exact: true}).click(); await w; await s.addContributor({givenName: 'Grace', familyName: 'Hopper', email: `${J.path}gh@mail.test`}); await s.selectPage('Title & Abstract'); }}));
            await step('withoutIssue', async () => { // "Every article published on screen is in an issue"
                const s = W.flow(J.path); await s.gotoEditorial(J.subs.no.id); await s.selectPage('Title & Abstract'); await s.pressPublishForIssue(); await s.pickNoIssue(); await s.saveIssueWindow(); await idle(page); await sleep(1500); await W.snap('no-issue'); return {confirmWindow: await s.publishWindow().count(), stored: stored(fleet, J)}; });
            await step('opened', async () => { await W.toolsList(J.path); await page.getByRole('link', {name: 'DOAJ Export Plugin', exact: true}).click(); await page.waitForURL(/DOAJExportPlugin/); await W.key().waitFor({timeout: T}); const tabs = await W.tabs(); await W.tab('Articles'); await W.settled(); await W.snap('articles'); const l = await W.list(); return {tabsFirst: tabs, tabs: await W.tabs(), ...l, controls: await W.controls(), headers: await page.locator(`${LIST} thead th a`).count(), ids: J.subs, outside: await page.locator(`${LIST} .header`).evaluate((h) => { const a = h.querySelector('a.pkp_linkaction_search'); const b = h.getBoundingClientRect(), c = a.getBoundingClientRect(); return {headerRight: Math.round(b.right), linkRight: Math.round(c.right), linkTop: Math.round(c.top - b.top)}; }).catch(() => null)}; });
            await step('filter', async () => { await W.openFilter(); await W.snap('filter'); return (await W.list()).filter; });
            const one = async (key, spec) => step(`search ${key}`, async () => { await W.tool(J.path, 'Articles'); const r = await W.search(spec); await W.snap(`s-${key.replace(/\W+/g, '_')}`); return r; });
            for (const x of ['Okapi', 'okapi', 'OKAPI', 'forest', 'Forest', 'pi fo', 'Heron', 'The Heron wading depth', 'Heron wading', '%']) await one(`title ${x}`, {column: 'Article Title', text: x});
            for (const x of ['Ada Lovelace', 'ada lovelace', 'Lovelace', 'Ada', 'Lovelace, Ada', 'Ada Lovelace ', 'Grace Hopper', 'Bela Quill', 'Hopper']) await one(`author ${x}`, {column: 'Authors', text: x});
            await one('issue 1', {issue: N1}); await one('issue 3', {issue: 'Vol. 1 No. 3 (2024)'}); await one('issue 3 and Okapi', {issue: 'Vol. 1 No. 3 (2024)', column: 'Article Title', text: 'Okapi'}); await one('enter key', {column: 'Article Title', text: 'Okapi', enter: true});
            await step('searchTwice', async () => { await W.tool(J.path, 'Articles'); const a = await W.search({column: 'Article Title', text: 'Okapi'}); const shownBefore = (await W.list()).filterShown; await W.openFilter(); const kept = (await W.list()).filter; await W.snap('second-filter'); const b = await W.search({text: ''}); await W.tab('Settings'); await W.tab('Articles'); return {first: a, shownBefore, kept, second: b, afterTabs: await W.rows()}; });
            await step('titleLink', async () => { await W.tool(J.path, 'Articles'); const a = page.locator(`${LIST} tr.gridRow a`).filter({hasText: 'Okapi forest census'}).first(); const href = rel(await a.getAttribute('href')); const pop = W.context.waitForEvent('page', {timeout: 4000}).catch(() => null); await a.click(); await page.waitForURL((u) => !/importexport/.test(String(u)), {timeout: T}).catch(() => {}); await idle(page); await sleep(1500); await W.snap('workflow'); const p = await pop; return {href, newTab: !!p, url: rel(page.url()), window: flat(await page.getByRole('dialog').last().innerText().catch(() => null), 200)}; });
            const openIssue = async () => { await W.tool(J.path, 'Articles'); await page.locator(`${LIST} tr.gridRow`).filter({hasText: 'Okapi forest census'}).getByRole('link', {name: N1, exact: true}).click(); const d = page.getByRole('dialog').filter({hasText: 'Table of Contents'}).last(); await d.waitFor({timeout: T}); await idle(page); await sleep(1000); return d; };
            await step('issueWindow', async () => { const d = await openIssue(); await loc(page, 'DOAJ "Articles": the issue window', d); const out = {name: await d.getAttribute('aria-label'), headings: await d.locator('h1, h2').allInnerTexts(), tabs: await d.getByRole('tab').allInnerTexts(), text: flat(await d.innerText(), 400)}; await W.snap('issue-window'); for (const k of out.tabs.slice(1)) { await d.getByRole('tab', {name: k.trim(), exact: true}).click(); await idle(page); await sleep(900); await W.snap(`issue-${k.trim().replace(/\W+/g, '_')}`); } await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900); out.closed = (await page.getByRole('dialog').count()) === 0; out.list = await W.rows(); return out; });
            await step('issueWindowChanged', async () => { // "Issue Data" changed: closed without saving, then saved
                const out = {}; for (const save of [false, true]) { const d = await openIssue(); await d.getByRole('tab', {name: 'Issue Data', exact: true}).click(); await idle(page); const box = d.locator('input[name="number"]'); await box.waitFor({timeout: T}); await box.fill('7'); await box.press('Tab'); const n = dialogs.length; policy.confirm = 'dismiss'; if (save) { const w = page.waitForResponse((r) => r.request().method() === 'POST' && /update-issue|updateIssue/.test(r.url()), {timeout: T}).catch(() => null); await d.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await idle(page); await sleep(1200); const s = await W.snap('issue-saved'); out.save = {answer: r && r.status(), asked: W.since(n), notices: s.notices, windows: await page.getByRole('dialog').count(), list: await W.rows()}; await W.tool(J.path, 'Articles'); out.save.reloaded = await W.rows(); } else { await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1200); out.close = {asked: W.since(n), windows: await page.getByRole('dialog').count()}; policy.confirm = 'accept'; await W.snap('issue-changed-close'); } policy.confirm = 'accept'; } return out; });
            await step('otherLists', async () => { // the other tools' searches, another letter case (OJS6)
                const out = {}; for (const [k, p, tabName] of [['native', 'NativeImportExportPlugin', 'Export Articles'], ['pubmed', 'PubMedExportPlugin', 'Export Articles']]) for (const enter of ['', 'after Enter', 'Enter at once']) { // Enter once the list has narrowed, and right after the last letter
                    await W.go(W.cu(J.path, `/management/importexport/plugin/${p}`)); await page.locator('#importExportTabs [role=tab], #exportTabs [role=tab]').filter({hasText: tabName}).first().click(); await idle(page); const b = page.locator('.pkpSearch__input:visible').first(); await b.waitFor({timeout: T}); const from = W.posts.length; await b.pressSequentially('okapi'); if (enter !== 'Enter at once') await sleep(1500); if (enter) { await b.press('Enter'); await sleep(3500); } else await idle(page); await W.snap(`other-${k}${enter ? `-${enter.replace(/ /g, '-')}` : ''}`);
                    out[`${k} ${enter}`.trim()] = {box: await b.inputValue({timeout: 2000}).catch(() => null), rows: (await page.locator('.submissionsListPanel .listPanel__item:visible, .listPanel__item:visible').allInnerTexts()).map((x) => flat(x, 120)), posts: W.posts.slice(from), tabs: await page.locator('#importExportTabs > ul > li, #exportTabs > ul > li').evaluateAll((ls) => ls.map((l) => l.textContent.replace(/\s+/g, ' ').trim() + (l.getAttribute('aria-selected') === 'true' ? '*' : ''))), page: flat(await page.locator('body').innerText(), 160)}; }
                await W.go(W.cu(J.path, '/dois')); await idle(page); const b = page.locator('.pkpSearch__input:visible').first(); await b.waitFor({timeout: T}); await b.pressSequentially('okapi'); await b.press('Enter'); await idle(page); await sleep(1500); await W.snap('other-dois'); out.dois = (await page.locator('.listPanel__item:visible').allInnerTexts()).map((x) => flat(x, 120)); return out; });
        });
    });

    // ================================================================================================ paging
    await part('paging', async (step) => {
        const J = await journal('p', {subs: Array.from({length: 27}, (_, i) => [`w${i + 1}`, `Paging work ${String(i + 1).padStart(2, '0')}`, inI1])});
        await withPage(fleet, J.m, J.path, 'paging', async (W) => {
            const {page} = W; const brief = async () => { const l = await W.list(); return {n: l.rows && l.rows.length, first: l.rows && l.rows[0], last: l.rows && l.rows.at(-1), paging: l.paging, links: await page.locator(`${LIST} .gridPaging a`).allInnerTexts()}; }; const ticked = () => page.locator(`${LIST} tbody input[type=checkbox]:checked`).evaluateAll((b) => b.length);
            await step('first', async () => { await W.tool(J.path, 'Articles'); await W.snap('p1'); return {...(await brief()), select: await page.locator(`${LIST} .gridPaging select`).evaluateAll((s) => s.map((x) => [...x.options].map((o) => o.text.trim() + (o.selected ? '*' : '')).join(' ')))}; });
            const goPage = async (n) => { await page.locator(`${LIST} .gridPaging a`).filter({hasText: new RegExp(`^\\s*${n}\\s*$`)}).first().click(); await W.settled(); await sleep(600); };
            await step('ticksTwoPages', async () => { const ids = await page.locator(`${LIST} tbody input[type=checkbox]`).evaluateAll((b) => b.map((x) => x.value)); await W.tick(ids[0]); const o = {tickedP1: await ticked()}; await goPage(2); o.page2 = await brief(); await W.snap('p2'); const id2 = await page.locator(`${LIST} tbody input[type=checkbox]`).evaluateAll((b) => b.map((x) => x.value)); await W.tick(id2[0]); o.repeats = id2.filter((x) => ids.includes(x)).length; o.export = await W.press('Export', 'export-two-pages'); await goPage(1); o.tickedP1Back = await ticked(); return o; });
            await step('markTwoPages', async () => { await W.tool(J.path, 'Articles'); await W.tick(J.subs.w27.id); await goPage(2); await W.tick(J.subs.w1.id); const r = await W.press('Mark registered', 'mark-two-pages'); return {notices: r.notices, changed: stored(fleet, J).filter((x) => /marked/.test(x)), page: (await brief()).paging}; });
            for (const n of ['10', '50']) await step(`perPage${n}`, async () => { await W.tool(J.path, 'Articles'); await page.locator(`${LIST} .gridPaging select`).first().selectOption({label: n}); await W.settled(); await sleep(800); const o = await brief(); await W.snap(`per-${n}`); await W.tool(J.path, 'Articles'); o.reopened = (await brief()).paging; return o; });
            await step('headTick', async () => { const all = page.locator(`${LIST} thead input[type=checkbox], ${LIST} .header input[type=checkbox]`); return {selectAll: await all.count()}; });
        });
    });

    // ================================================================================================ buttons
    await part('buttons', async (step) => {
        const J = await journal('b', {subs: [['ax', 'Axolotl limb memory', inI1], ['ok', 'Okapi forest census', inI1]]});
        const fullBrowser = async (W, button) => { // what a full Chromium draws for the empty answer
            const b = await chromium.launch({channel: 'chromium', headless: true}); try { const c = await b.newContext({storageState: await W.context.storageState(), viewport: {width: 1280, height: 900}}); const p = await c.newPage(); await p.goto(W.cu(J.path, '/management/importexport/plugin/DOAJExportPlugin')); await p.locator('#importExportTabs [role=tab]').filter({hasText: 'Articles'}).first().click(); await p.locator(`${LIST} tr.gridRow`).first().waitFor({timeout: T}); await sleep(1000); await p.locator(`${FORM} ul.export_actions`).getByRole('button', {name: button, exact: true}).click(); await sleep(3000); await p.screenshot({path: outFile(`k5-buttons-full-${button.replace(/\W/g, '_')}.png`)}); return flat(await p.evaluate(() => document.body && document.body.innerText).catch((e) => e.message), 300); } finally { await b.close(); } };
        await withPage(fleet, J.m, J.path, 'buttons', async (W) => {
            const {page} = W;
            await step('languages', () => articlesIn(J, 'buttons', ['ckb', 'hsb']));
            await step('noKey', async () => { await W.tool(J.path, 'Articles'); await W.snap('no-key'); return W.controls(); });
            await step('validationBox', async () => { const o = {}; await W.validation(false); await W.tab('Settings'); await W.tab('Articles'); o.afterTabs = (await W.controls()).validation; await W.search({column: 'Article Title', text: 'Okapi'}); o.afterSearch = (await W.controls()).validation; await W.tick(J.subs.ok.id); await W.press('Mark registered', 'mark-then-box'); o.afterMark = (await W.controls()).validation; await W.tool(J.path, 'Articles'); o.reopened = (await W.controls()).validation; return o; });
            const none = (b) => step(`none ${b}`, async () => { await W.tool(J.path, 'Articles'); const from = serverLog(fleet); const m = from.mark(); const r = await W.press(b, `none-${b.replace(/\W/g, '_')}`); return {...r, html: (await page.content()).length, log: from.since(m, {only: `/${J.path}/`}).slice(0, 3).map((x) => flat(x, 260)), before: undefined}; });
            await none('Export'); await none('Mark registered');
            await step('export checked', async () => { await W.tool(J.path, 'Articles'); await W.tick(J.subs.ok.id); const o = await W.press('Export', 'export-checked'); o.second = await W.press('Export', 'export-checked-again').catch((e) => flat(e.message, 200)); return o; });
            await step('export unchecked, two', async () => { await W.tool(J.path, 'Articles'); await W.tick(J.subs.ok.id, J.subs.ax.id); await W.validation(false); return W.press('Export', 'export-unchecked'); });
            await step('export refused', async () => { await W.tool(J.path, 'Articles'); await W.tick(J.subs.ckb.id); return W.press('Export', 'export-refused'); });
            await step('export refused hsb', async () => { await W.tool(J.path, 'Articles'); await W.tick(J.subs.hsb.id); return W.press('Export', 'export-refused-hsb'); });
            await step('export refused among two', async () => { await W.tool(J.path, 'Articles'); await W.tick(J.subs.ckb.id, J.subs.ok.id); return W.press('Export', 'export-refused-two'); });
            await step('export refused, unchecked', async () => { await W.tool(J.path, 'Articles'); await W.tick(J.subs.ckb.id); await W.validation(false); return W.press('Export', 'export-refused-unchecked'); });
            await step('statusesAfterExports', async () => ({rows: await W.statuses(J.path), stored: stored(fleet, J)}));
            await step('key', async () => { const r = await W.setUp(J.path, KEY, false); await W.tab('Articles'); await W.settled(); await W.snap('with-key'); return {...r, controls: await W.controls()}; });
            await none('Register'); await none('Export'); await none('Mark registered');
            await step('fullBrowser', async () => ({Export: await fullBrowser(W, 'Export'), Register: await fullBrowser(W, 'Register')}));
            await step('backFromNone', async () => { await W.toolsList(J.path); await W.tool(J.path, 'Articles'); await W.press('Export', 'none-then-back'); await page.goBack(); await idle(page).catch(() => {}); await sleep(1000); await W.snap('back'); return {url: rel(page.url()), tabs: await W.tabs()}; });
        });
    });

    // ================================================================================================ mark
    await part('mark', async (step) => {
        const J = await journal('k', {subs: [['ax', 'Axolotl limb memory', inI1], ['ok', 'Okapi forest census', inI1], ['tp', 'Tapir seed dispersal', inI1]]});
        await withPage(fleet, J.m, J.path, 'mark', async (W) => {
            await step('two', async () => { await W.tool(J.path, 'Articles'); await W.tick(J.subs.ax.id, J.subs.ok.id); const r = await W.press('Mark registered', 'two'); await sleep(2500); const s = await W.snap('two-later'); return {...r, laterNotices: s.notices, reloaded: await W.statuses(J.path), stored: stored(fleet, J)}; });
            await step('again', async () => { await W.tool(J.path, 'Articles'); await W.tick(J.subs.ax.id); return W.press('Mark registered', 'again'); });
            for (const x of ['Any Status', 'Not Deposited', 'Marked registered', 'Registered']) await step(`filter ${x}`, async () => { await W.tool(J.path, 'Articles'); const r = await W.search({status: x}); await W.snap(`filter-${x.replace(/\W/g, '_')}`); return r; });
            await step('leaveTicked', async () => { await W.tool(J.path, 'Articles'); await W.tick(J.subs.tp.id); const n = W.dialogs.length; await W.tab('Settings'); await W.tab('Articles'); const kept = await W.page.locator(`${LIST} tbody input[type=checkbox]:checked`).count(); await W.go(W.cu(J.path, '/management/tools')); return {kept, asked: W.since(n)}; });
        });
    });

    // ================================================================================================ versions
    await part('versions', async (step) => {
        const J = await journal('v', {subs: [['ax', 'Axolotl limb memory', inI1], ['ok', 'Okapi forest census', inI1], ['tp', 'Tapir seed dispersal', inI1]]});
        await withPage(fleet, J.m, J.path, 'versions', async (W) => {
            const both = async (label) => { const rows = await W.statuses(J.path); await W.snap(label); return {rows, stored: stored(fleet, J)}; };
            await step('marked', async () => { await W.tool(J.path, 'Articles'); await W.tick(J.subs.ax.id); await W.press('Mark registered', 'marked'); return both('marked-list'); });
            await step('version2', async () => ({done: await W.newVersion(J.path, J.subs.ax.id, 'Axolotl limb memory revised'), ...(await both('version2'))}));
            await step('version2NotDeposited', async () => ({done: await W.newVersion(J.path, J.subs.ok.id, 'Okapi forest census revised'), ...(await both('version2-nd'))}));
            await step('draft', async () => ({done: await W.newVersion(J.path, J.subs.tp.id, 'Tapir seed dispersal revised', {publish: false}), ...(await both('draft'))}));
            await step('export', async () => { await W.tool(J.path, 'Articles'); await W.tick(J.subs.ax.id, J.subs.tp.id); return (await W.press('Export', 'export')).download; });
            await step('tabs', async () => { await W.tool(J.path); return W.tabs(); });
            await step('unpublishOne', async () => { const done = await W.unpublish(J.path, J.subs.ax.id); await W.snap('unpublish-one'); return {done, ...(await both('unpublished-one'))}; }); // version 1 is still published
            await step('unpublishAll', async () => { const s = W.flow(J.path); await s.gotoEditorial(J.subs.ax.id); await s.selectPage('Title & Abstract'); await idle(W.page); const l = flat(await s.controlsLeft().innerText(), 200); await s.chooseVersion(1); await idle(W.page); await sleep(800); await s.unpublish(); await idle(W.page); const o = {left: l, ...(await both('unpublished-all'))}; await W.tool(J.path, 'Articles'); o.anyStatus = (await W.search({status: 'Any Status'})).rows; o.markedFilter = (await W.search({status: 'Marked registered'})).rows; await W.snap('unpublished-marked-filter'); return o; });
            await step('publishAgain', async () => { const s = W.flow(J.path); await s.gotoEditorial(J.subs.ax.id); await s.selectPage('Title & Abstract'); await idle(W.page); await sleep(800); const controls = await s.controlsRight().getByRole('button').allInnerTexts(); await s.pressPublishDirect(controls.includes('Publish') ? 'Publish' : 'Schedule For Publication'); await s.confirmPublishing('Publish'); await idle(W.page); return {controls, ...(await both('published-again'))}; });
        });
    });

    // ================================================================================================ roles
    await part('roles', async (step) => {
        const J = await journal('r', {few: false, subs: [['ax', 'Axolotl limb memory', inI1], ['ok', 'Okapi forest census', inI1]]});
        await withPage(fleet, J.m, J.path, 'roles', async (W) => step('key', () => W.setUp(J.path, KEY, false)));
        for (const [k, user] of [['manager', J.m], ['editor', `${J.path}e`], ['productionEditor', `${J.path}p`], ['admin', 'admin'], ['sectionEditor', `${J.path}s`], ['copyeditor', `${J.path}c`], ['author', `${J.path}a`], ['reviewer', `${J.path}v`], ['reader', `${J.path}r`], ['signedOut', null]]) await step(k, () => withPage(fleet, user, J.path, 'roles', async (W) => {
            const status = await W.tool(J.path); const o = {status, url: rel(W.page.url()), h1: await W.page.locator('h1').allInnerTexts(), tabs: await W.tabs()}; if (!o.tabs.length) { await W.snap(k); o.text = flat(await W.page.locator('main, body').first().innerText(), 250); o.menuTools = await W.page.getByRole('link', {name: 'Tools', exact: true}).count(); return o; }
            o.form = await W.form(); await W.tab('Articles'); await W.settled(); await W.snap(k); o.rows = await W.rows(); o.controls = await W.controls(); await W.tick(J.subs.ok.id); o.export = (await W.press('Export', `${k}-export`)).download; await W.tool(J.path, 'Articles'); await W.tick(J.subs.ax.id); o.mark = (await W.press('Mark registered', `${k}-mark`)).rows; await W.tool(J.path); o.save = await W.save(); return o;
        }));
    });

    // ================================================================================================ noissue
    await part('noissue', async (step) => {
        const J = await journal('n', {subs: [['ax', 'Axolotl limb memory', inI1], ['ok', 'Okapi forest census', inI1]]});
        await withPage(fleet, J.m, J.path, 'noissue', async (W) => {
            const {page} = W; await step('before', () => W.statuses(J.path));
            await step('import', () => importNoIssue(W, J, 'ok'));
            const look = async (label) => { const m = serverLog(fleet); const from = m.mark(); await W.tool(J.path, 'Articles'); await sleep(2500); await W.snap(label); return {list: await W.list(), panel: flat(await page.locator('#submissionsListGridContainer').innerText().catch(() => null), 200), controls: await W.controls(), dialogs: W.dialogs.slice(-2), windows: (await page.locator('[role=dialog]:visible').allInnerTexts()).map((x) => flat(x, 200)), log: m.since(from, {only: `/${J.path}/`}).slice(0, 4).map((x) => flat(x, 300))}; };
            await step('list', () => look('list'));
            await step('otherScreen', async () => { const id = J.subs.qk.id; const s = W.flow(J.path); await s.gotoEditorial(Number(id)); await s.selectPage('Issue'); await idle(page); await sleep(1000); await W.snap('issue-page'); return {id, text: flat(await s.primaryColumn().innerText(), 300), controls: await s.controlsRight().getByRole('button').allInnerTexts()}; });
            await step('unpublished', async () => { await W.unpublish(J.path, J.subs.qk.id); return look('list-unpublished'); });
        });
    });

    // ================================================================================================ register (out of reach)
    await part('register', async (step) => {
        const J = await journal('o', {subs: [['ax', 'Axolotl limb memory', inI1], ['ok', 'Okapi forest census', inI1]]}); const jobs = () => q(fleet, "select (select count(*) from jobs where payload like '%DOAJ%') || ' waiting, ' || (select count(*) from failed_jobs where payload like '%DOAJ%') || ' failed'")[0];
        await withPage(fleet, J.m, J.path, 'register', async (W) => {
            await step('key', () => W.setUp(J.path, KEY, false)); const before = jobs();
            for (const yes of [true, false]) await step(`both, box ${yes ? 'ticked' : 'unticked'}`, async () => { await W.tool(J.path, 'Articles'); await W.tick(J.subs.ax.id, J.subs.ok.id); await W.validation(yes); const r = await W.press('Register', `both-${yes ? 'ticked' : 'unticked'}`); return {...r, shownNotices: r.notices.length, reloaded: await W.statuses(J.path), stored: stored(fleet, J), jobs: [before, jobs()]}; });
            await step('one', async () => { await W.tool(J.path, 'Articles'); await W.tick(J.subs.ok.id); const r = await W.press('Register', 'one'); const shownAt = await W.page.locator('.app__notifications .pkpNotification').count(); await sleep(6000); return {notices: r.notices, shownAt, afterSixSeconds: await W.page.locator('.app__notifications .pkpNotification').count(), rows: r.rows}; });
            await step('markedThenRegister', async () => { await W.tool(J.path, 'Articles'); await W.tick(J.subs.ax.id); await W.press('Mark registered', 'marked'); await W.tick(J.subs.ax.id); const r = await W.press('Register', 'marked-register'); return {notices: r.notices, rows: r.rows}; });
        });
        await step('adminJobs', () => withPage(fleet, 'admin', null, 'register', async (W) => { const o = {}; for (const k of ['jobs', 'failedJobs']) { await W.go(fleet.url(`/index.php/index/en/admin/${k}`)); await sleep(1500); await W.snap(`admin-${k}`); const x = await W.page.locator('main').innerText(); o[k] = {h1: await W.page.locator('h1').allInnerTexts(), doaj: /doaj/i.test(x), head: flat(x.replace(/FAILED AT/g, "Failed at"), 200)}; } return o; }));
    });

    // ================================================================================================ the copy of the install, its DOAJ answered by doaj-stub.js
    if (!(on('stub') || on('task') || on('created'))) return;
    const R = on('stub') && await journal('q', {subs: [['ax', 'Axolotl limb memory', inI1], ['ok', 'Okapi forest census', inI1], ['tp', 'Tapir seed dispersal', inI1]]});
    if (R) await articlesIn(R, 'stub', ['ckb']);
    const D = {}; if (on('task')) { const one = (w) => [['x', `${w} wading depth`, inI1]];
        D.auto = await journal('t', {subs: [['nd', 'Axolotl limb memory', inI1], ['mk', 'Okapi forest census', inI1], ['rg', 'Tapir seed dispersal', inI1], ['up', 'Narwhal tusk acoustics', inI1], ['un', 'Wombat burrow geometry']]});
        D.boxOff = await journal('u', {subs: one('Heron')}); D.noKey = await journal('w', {subs: one('Bittern')}); D.disabled = await journal('x', {subs: one('Egret'), context: {enabled: false}}); D.second = await journal('y', {subs: one('Puffin')}); D.broken = await journal('z', {subs: one('Curlew')}); D.after = await journal('zz', {subs: one('Dunlin')}); }
    const port = fleet.basePort + 68 + (RUN === 's2' ? 1 : 0); const dir = outFile('k5-stub.d'); const asked = outFile('k5-stub-requests.jsonl'); fs.rmSync(asked, {force: true}); fs.writeFileSync(asked, '');
    const child = spawn('node', [path.join(__dirname, 'doaj-stub.js'), '--port', String(port), '--dir', dir, '--json', asked], {stdio: 'inherit'}); process.on('exit', () => child.kill());
    const set = async (o) => (await fetch(`http://127.0.0.1:${port}/__stub/set?${new URLSearchParams(o)}`)).json(); for (let i = 0; ; i++) { try { await set({all: '201'}); break; } catch (e) { if (i > 40) throw e; await sleep(250); } }
    const requests = () => fs.readFileSync(asked, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).map(({at, ...r}) => r); const mark = () => requests().length; const since = (n) => requests().slice(n);
    process.env.PHP_INI_SCAN_DIR = `:${path.resolve(dir, 'php')}`; // the copy's PHP, server and command line, trusts the stand-in's certificate
    const own = await ownServer(fleet, {config: [['proxy', 'http_proxy', `"http://127.0.0.1:${port}"`], ['proxy', 'https_proxy', `"http://127.0.0.1:${port}"`]]}); const app = own.app;
    try {
        sql(app, "delete from plugin_settings where plugin_name = 'doajexportplugin'"); // other checkers' journals take no part in the copy's daily task
        // ============================================================================================ stub
        await part('stub', async (step) => withPage(app, R.m, R.path, 'stub', async (W) => {
            await step('key', () => W.setUp(R.path, KEY, false));
            const reg = async (label, keys, {boxTicked = true, ...answer} = {}) => step(label, async () => { await set({all: '201', refuse: '', delay: '0', ...answer}); await W.tool(R.path, 'Articles'); await W.tick(...keys.map((k) => R.subs[k].id)); await W.validation(boxTicked); const n = mark(); const r = await W.press('Register', label.replace(/\W+/g, '_')); return {ms: r.ms, url: r.url, tabs: r.tabs, notices: r.notices, rows: r.rows, asked: since(n), reloaded: await W.statuses(R.path)}; });
            await reg('one taken', ['ax']);
            await reg('one taken one refused', ['ok', 'tp'], {refuse: 'Tapir'});
            await reg('both refused', ['tp', 'ax'], {all: '400'}); // ax reads "Registered"
            await reg('key refused', ['tp'], {all: '401'}); await reg('doaj fails', ['tp'], {all: '500'}); await reg('answered 200', ['tp'], {all: '200'}); await reg('connection cut', ['tp', 'ok'], {all: 'down'});
            await reg('registered again', ['ax', 'ok']); await reg('slowly, two', ['ax', 'ok'], {delay: '2500'});
            await reg('format refused, box ticked', ['ckb']);
            await step('export of it refused', async () => { await W.tool(R.path, 'Articles'); await W.tick(R.subs.ckb.id); const r = await W.press('Export', 'ck-export'); return {post: r.post, body: r.body}; });
            await step('marked sent again', async () => { await W.tool(R.path, 'Articles'); await W.tick(R.subs.tp.id); const m = await W.press('Mark registered', 'mk'); const n = mark(); await set({all: '201', refuse: '', delay: '0'}); await W.tick(R.subs.tp.id); const r = await W.press('Register', 'mk-register'); return {marked: m.rows, notices: r.notices, rows: r.rows, asked: since(n)}; });
            await step('registered then marked', async () => { await W.tool(R.path, 'Articles'); await W.tick(R.subs.ax.id); return (await W.press('Mark registered', 'rg-mark')).rows; });
            await step('filter Registered', async () => { await W.tool(R.path, 'Articles'); return W.search({status: 'Registered'}); });
            await step('version 2 sent', async () => { const o = {done: await W.newVersion(R.path, R.subs.ok.id, 'Okapi forest census revised')}; o.before = await W.statuses(R.path); await W.tick(R.subs.ok.id); const n = mark(); const r = await W.press('Register', 'v2-register'); return {...o, rows: r.rows, notices: r.notices, asked: since(n)}; });
            await step('unpublished', async () => { const n = mark(); await W.unpublish(R.path, R.subs.tp.id); return {asked: since(n), rows: await W.statuses(R.path)}; });
            await step('key cleared on the open page', async () => { // "Register" drawn before the key went
                await W.tool(R.path); await W.key().fill(''); await W.save(); await W.tab('Articles'); await W.settled(); const o = {buttons: (await W.controls()).buttons}; await W.tick(R.subs.ckb.id); const n = mark(); const r = await W.press('Register', 'no-key-register'); return {...o, notices: r.notices, asked: since(n), rows: r.rows, after: await W.controls()}; });
        }));
        // ============================================================================================ task
        await part('task', async (step) => {
            const A = D.auto; const logDir = path.join(fs.readFileSync(app.configFile, 'utf8').match(/^files_dir\s*=\s*"?([^"\n]+?)"?\s*$/m)[1], 'scheduledTaskLogs');
            const run = async (answer) => { await set({all: '201', refuse: '', delay: '0', ...answer}); const n = mark(); const had = fs.existsSync(logDir) ? fs.readdirSync(logDir) : []; const r = cli(app, 'lib/pkp/tools/scheduler.php', ['test', `--name=${TASK}`]); const logs = (fs.existsSync(logDir) ? fs.readdirSync(logDir) : []).filter((f) => !had.includes(f)); return {code: r.code, out: flat(r.stdout + r.stderr, 400), asked: since(n), logs: logs.map((f) => ({name: f, text: fs.readFileSync(path.join(logDir, f), 'utf8').trim().split('\n').map((l) => flat(l, 400))})), stored: Object.fromEntries(Object.entries(D).map(([k, J]) => [k, stored(app, J)]))}; };
            await step('listed', async () => flat(cli(app, 'lib/pkp/tools/scheduler.php', ['list']).stdout, 4000).match(/.{60}DOAJ.{60}/g));
            await withPage(app, 'admin', null, 'task', async (W) => {
                await step('setUp', async () => { const o = {}; o.auto = await W.setUp(A.path, KEY, true); o.boxOff = await W.setUp(D.boxOff.path, KEY, false); o.noKey = await W.setUp(D.noKey.path, '', true); o.disabled = await W.setUp(D.disabled.path, KEY, true); return o; });
                await step('states', async () => { await W.tool(A.path, 'Articles'); await W.tick(A.subs.mk.id); await W.press('Mark registered', 'mk'); await W.tick(A.subs.rg.id); await W.press('Register', 'rg'); await W.unpublish(A.path, A.subs.up.id); return {rows: await W.statuses(A.path), stored: stored(app, A)}; });
                const lists = async (label) => { const o = {}; for (const k of ['auto', 'boxOff', 'noKey']) { o[k] = await W.statuses(D[k].path); await W.snap(`${label}-${k}`); } return o; };
                await step('before', () => lists('before'));
                await step('down', async () => ({...(await run({all: 'down'})), lists: await lists('down')}));
                await step('downAgain', () => run({all: 'down'}));
                await step('refused', async () => ({...(await run({all: '400'})), lists: await lists('refused')}));
                await step('newVersions', async () => ({mk: await W.newVersion(A.path, A.subs.mk.id, 'Okapi forest census revised'), rg: await W.newVersion(A.path, A.subs.rg.id, 'Tapir seed dispersal revised'), rows: await W.statuses(A.path)}));
                await step('secondJournal', () => W.setUp(D.second.path, KEY, true)); // another journal with its own key and box
                await step('taken', async () => ({...(await run({})), lists: await lists('taken')}));
                await step('takenAgain', () => run({}));
                await step('publishedAgain', async () => { const n = mark(); const done = await W.publish(A.path, A.subs.up.id); return {done, asked: since(n), run: await run({}), rows: await W.statuses(A.path)}; });
                await step('unpublishRegistered', async () => { const n = mark(); await W.unpublish(A.path, A.subs.nd.id); const askedNow = since(n); const r = await run({}); const gone = await W.statuses(A.path); await W.publish(A.path, A.subs.nd.id); return {asked: askedNow, run: r.asked, gone, back: await W.statuses(A.path)}; });
                await step('keyCleared', async () => { await W.setUp(A.path, '', true); return (await run({})).asked; });
                await step('noIssue', async () => { const o = {}; await W.setUp(D.second.path, KEY, false); await W.setUp(D.broken.path, KEY, true); await W.setUp(D.after.path, KEY, true); o.import = await importNoIssue(W, D.broken, 'x'); o.run = await run({}); o.again = (await run({})).stored; return o; });
                await step('adminJobs', async () => { const o = {}; for (const k of ['jobs', 'failedJobs']) { await W.go(app.url(`/index.php/index/en/admin/${k}`)); await sleep(1500); await W.snap(`admin-${k}`); o[k] = /doaj/i.test(await W.page.locator('main').innerText()); } return o; });
            });
        });
        // ============================================================================================ created
        await part('created', async (step) => withPage(app, 'admin', null, 'created', async (W) => {
            const {page} = W; const p = `u63k5new${RUN}`;
            await step('create', async () => { await W.go(app.url('/index.php/index/en/admin/contexts')); await page.locator('#contextGridContainer .header a[id*="createContext"]').first().click(); const f = page.locator('form').filter({has: page.locator('[id="context-urlPath-control"]')}).last(); await f.locator('[id="context-urlPath-control"]').waitFor({timeout: T}); await idle(page); await sleep(800);
                for (const [id, v] of [['name-control-en', `U63 K5 created ${RUN}`], ['acronym-control-en', 'K5N'], ['contactName-control', 'Nora New'], ['contactEmail-control', `${p}@mail.test`], ['urlPath-control', p]]) { await f.locator(`[id="context-${id}"]`).fill(v); await f.locator(`[id="context-${id}"]`).blur(); } await f.locator('select[name="country"]').selectOption({label: 'Iceland'}); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); await f.locator('input[name="enabled"][value="true"]').check();
                const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await page.waitForURL(/wizard/, {timeout: T}).catch(() => {}); await idle(page); await W.snap('created'); return {answer: r.status(), url: rel(page.url())}; });
            await step('tools', async () => { const l = await W.toolsList(p); await W.snap('tools'); return l; });
            await step('plugins', async () => { const l = await W.pluginRows(p); await W.snap('plugins'); return l; });
            await step('tool', async () => { await W.tool(p); await W.snap('settings'); const o = {tabs: await W.tabs(), form: await W.form()}; await W.tab('Articles'); await W.settled(); await W.snap('articles'); return {...o, list: await W.list(), controls: await W.controls()}; });
            await step('noRole', async () => { // the Site Administrator with no role in the journal
                sql(app, `delete from user_user_groups where user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = (select journal_id from journals where path = '${p}'))`);
                await signOut(page); await signIn(page, 'admin'); const o = {tools: await W.toolsList(p), status: await W.tool(p), tabs: await W.tabs()}; await W.snap('no-role'); if (o.tabs.length) { await W.tab('Articles'); await W.settled(); o.controls = await W.controls(); o.list = await W.rows(); } else o.text = flat(await page.locator('body').innerText(), 300); return o; });
        }));
    } finally { own.close(); child.kill(); }
    if (RUN === 's1' && on('stub')) note('ownServer() with DOAJ answered: K5/doaj-stub.js as [proxy] http_proxy and https_proxy, PHP_INI_SCAN_DIR=:<dir>/php set in the script before ownServer() so the copy\'s PHP trusts its certificate; delete plugin_settings of doajexportplugin on the copy before its daily task.');
});
