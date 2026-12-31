// U50 on stable-3_5_0, claim check chunk K1: who reaches the "Issues" page and does what, the two lists, creating, naming and
// saving an issue, its cover and URL Path, the ways out of the window, the "Access" tab, the OMP and OPS absences
// (spec lines/stable-3_5_0/docs/specs/U50-issues.md: Purpose, Actors, Fields to "Issue Data", the "Access" tab, Rules 1 to 8,
// Settings 1; register A1 A4 A5 A6 A8 A16 A28 A30; td23 td36 td37, and td24 td25 for "Items").
//
// One script, no state file: every part seeds its own scratch journals (tag prefix u50k1<part>). PART= one or more, comma
// separated (default all but `ctl` on OJS; on OMP and OPS only `ctl` runs):
//   ctl    td1, td23: side menu, header, the issue addresses; read-only on publicknowledge (all three apps)
//   roles  Actors rows 1 to 4: every role on an open journal; a journal that does not publish online; galleys behind sign-in
//   acts   Actors row 1: Journal Manager, Editor, Production Editor, Site Administrator each press everything on the page
//   lists  Fields, the "Issues" page; Rule 1, A8; the short date format
//   create Rules 3, 4; A1 A4 A5 A6; the limits of each box; td37 (2)
//   late   A5 (the form after the server's failure), Escape on an unchanged form, a mistyped date on a published issue
//   adminless  Actors as the Site Administrator with no role in the journal, with Reader alone, and enrolled as a manager
//   email  Rule 2: the issue's name in the issue email
//   arch   OPS alone: "Archives" on a server holding a posted preprint
//   data   Rule 6; A4 A30; the form on a published and an unpublished issue
//   names  Rules 2, 5; A28; the tabs of the window
//   ways   td37 (1), (3); A16
//   desc   td36; the languages of "Description" and "Title"
//   cover  Rule 7, and what a refused "Save" does to a cover
//   url    Rule 8
//   newj   Settings 1, the "Access" tab, born open access or "Subscription": a journal made on "Create Journal"
//   items  "Items": unscheduled, declined, moved and re-versioned articles (td24, td25)
// The script takes the app's shared lock itself and gives it up between screens every HOLD seconds, so it is NOT wrapped in
// bin/app-lock.sh. Each part twice, PROBE_RUN=s1 then s2 (parts side by side through bin/par.sh):
//   PART=create PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U50-stable-3_5_0 PROBE_AGENT=ccK1 \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U50-stable-3_5_0/K1/k1.js      (ctl: all three apps)
// Facts: k1-facts-<part>-<run>-<app>.json; each screen k1-<part>-<label>-<run>-<app>.json / .png.
// Database reads are evidence only. No assertions: the script records, the reader judges.
const fs = require('fs');
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {launch, signIn, signOut, shot, record, loc, note, idle, tag, sql, drainJobs, serverLog, outFile} = kit;

const ROOT = path.resolve(__dirname, '../../../../../../..');
const HOLD = 150;
const T = 45_000;
const ALL = ['roles', 'acts', 'lists', 'create', 'late', 'data', 'names', 'ways', 'desc', 'cover', 'url', 'newj', 'items'];
const PARTS = process.env.PART ? process.env.PART.split(',') : null;
const RUN = process.env.PROBE_RUN || 's1';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 900) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+(\/index\.php)?/, '');
const V = (v, n, y) => `Vol. ${v} No. ${n} (${y})`;
const PUB = /^\s*(Schedule For Publication|Publish)\s*$/;
const FX = (f) => path.join(ROOT, 'apps/ojs/playwright/fixtures/files', f);
const MODE = {open: 'The journal will provide open access to its contents.', sub: 'The journal will require subscriptions to access some or all of its contents.', none: "OJS will not be used to publish the journal's contents online."};
const ROLES = [['mg', 'manager'], ['ed', 'editor'], ['pe', 'productionEditor'], ['se', 'sectionEditor'], ['ge', 'guestEditor'], ['ce', 'copyeditor'], ['ds', 'designer'], ['fc', 'funding'], ['ix', 'indexer'], ['le', 'layoutEditor'], ['mk', 'marketing'], ['pr', 'proofreader'], ['eb', 'editorialBoardMember'], ['au', 'author'], ['tr', 'translator'], ['rv', 'externalReviewer'], ['rd', 'reader'], ['sm', 'subscriptionManager']];

let holder = null, heldSince = 0, appName = null;
const take = () => new Promise((resolve, reject) => {
    if (holder) return resolve();
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
async function screen(p) { const s = await kit.screen(p); if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } return s; }

/** The names a screen reader gets: every box, tick box, list, picture and heading Chromium exposes. */
async function axNames(page) {
    const cdp = await page.context().newCDPSession(page);
    try {
        const {nodes} = await cdp.send('Accessibility.getFullAXTree');
        return nodes.filter((n) => !n.ignored && n.role && /^(textbox|checkbox|combobox|image|heading|dialog)$/i.test(n.role.value))
            .map((n) => `${n.role.value}: name=${JSON.stringify(flat((n.name && n.name.value) || '', 160))}${n.value ? ` value=${JSON.stringify(flat(n.value.value, 60))}` : ''}${n.description && n.description.value ? ` description=${JSON.stringify(flat(n.description.value, 160))}` : ''}`);
    } finally { await cdp.detach().catch(() => {}); }
}

/** Type into the first language's "Description" box: a two-language journal's group holds two editors. */
async function typeDesc(f, text) {
    const body = f.form.getByRole('group', {name: 'Description'}).locator('iframe').first().contentFrame().locator('body');
    await body.waitFor({state: 'visible', timeout: 20000});
    for (let i = 0; i < 40; i++) {
        if (await f.form.evaluate((form) => { const area = form.querySelector('textarea[name^="description"]'); const ed = area && window.tinymce?.get(area.id); return Boolean(ed && ed.initialized); })) break;
        await wait(250);
    }
    await body.click(); await body.press('Control+End'); await body.pressSequentially(text);
}

kit.forEachApp(async (app) => {
    appName = app.name; await take();
    const isOJS = app.name === 'ojs';
    const pages = path.join(ROOT, 'lines/stable-3_5_0/shared/playwright/pages');
    const {IssuesAdmin, IssueForm, IssueWindow, ISSUES_TEXT: TEXT, ISSUES_REQUEST: REQ} = require(path.join(pages, 'IssuesPages.js'));
    const {PublishScreen} = isOJS ? require(path.join(ROOT, 'lines/stable-3_5_0/apps/ojs/playwright/pages/PublishSchedulePages.js')) : {};
    const {DecisionPage} = isOJS ? require(path.join(ROOT, 'lines/stable-3_5_0/apps/ojs/playwright/pages/ReviewStagePages.js')) : {};
    const slog = serverLog(app); const mark0 = slog.mark();

    for (const part of isOJS ? (PARTS || ALL) : (PARTS || ['ctl']).filter((x) => x === 'ctl' || (x === 'arch' && app.name === 'ops'))) {
        const mgr = await launch(app); const vis = await launch(app);
        const page = mgr.page; const facts = {}; const dialogs = []; const paths = [];
        let answer = 'accept';
        const fact = (k, v) => { facts[k] = v; record(`k1-facts-${part}`, facts); console.log(`[k1 ${RUN} ${app.name} ${part}] ${k}`, JSON.stringify(v).slice(0, 500)); };
        for (const b of [mgr, vis]) b.page.on('dialog', async (d) => { dialogs.push(`${d.type()}: ${d.message()} [${d.type() === 'beforeunload' ? 'accept' : answer}]`); await (d.type() === 'beforeunload' || answer === 'accept' ? d.accept() : d.dismiss()).catch(() => {}); });
        const u = (c, p) => app.url(`/index.php/${c}${p}`);
        async function snap(name, p = page) { let s; try { s = await screen(p); } catch (e) { s = {url: p.url(), screenError: flat(e.message, 300)}; } record(`k1-${part}-${name}`, s); await shot(p, `k1-${part}-${name}`).catch(() => {}); return s; }
        /** One step: a failure is recorded as FAILED and the part goes on. */
        async function step(name, fn) {
            const t0 = Date.now(); answer = 'accept';
            try { const r = await fn(); if (r !== undefined) fact(name, r); } catch (e) { fact(`${name} FAILED`, flat(e.stack || e.message, 900)); await snap(`err-${name}`.replace(/\W+/g, '-')); }
            console.log(`[k1 ${part}] ${name}: ${Math.round((Date.now() - t0) / 1000)} s`);
        }
        const who = new Map();
        async function as(user, c, p = page) { if (who.get(p) === `${user}@${c}`) return; if (user) await signIn(p, user, {contextPath: c}); else if (who.get(p)) await signOut(p).catch(() => {}); await idle(p); who.set(p, user ? `${user}@${c}` : null); }

        // -------------------------------------------------------------------------------- the Issues page
        const gridRead = (p, tab) => p.locator('[role="tabpanel"]').filter({has: p.locator(`#component-grid-issues-${tab === 'Future Issues' ? 'future' : 'back'}issuegrid, [id*="${tab === 'Future Issues' ? 'future' : 'back'}issuegrid"]`)}).locator('table').first().evaluate((tb) => {
            const f = (e) => { const c = e.querySelector('.gridCellContainer') || e; return (c.textContent || '').split('$(function')[0].replace(/\s+/g, ' ').trim(); };
            const shown = (e) => getComputedStyle(e).display !== 'none';
            return {columns: [...tb.querySelectorAll('thead th')].map((e) => e.textContent.trim()), rows: [...tb.querySelectorAll('tbody tr.gridRow')].filter(shown).map((tr) => [...tr.querySelectorAll(':scope > td')].map(f).join(' | ')),
                empty: [...tb.querySelectorAll('tbody.empty')].filter(shown).map((b) => b.innerText.trim()).join(' ')};
        });
        async function lists(c, name, {links = false} = {}) {
            const ia = new IssuesAdmin(page, c); const out = {};
            for (const [k, tab] of [['future', 'Future Issues'], ['back', 'Back Issues']]) {
                await ia.goto(tab); await idle(page); const g = await gridRead(page, tab); out[k] = g.rows.length ? g.rows : g.empty; out[`${k}Columns`] = g.columns;
                out[`${k}Heading`] = (await ia.panel(tab).locator('h1:visible,h2:visible,h3:visible,h4:visible').allInnerTexts()).map((x) => flat(x));
                out[`${k}Order`] = await ia.grid(tab).locator('.pkp_linkaction_orderItems:visible').count(); out[`${k}Create`] = await ia.panel(tab).locator('.pkp_linkaction_addIssue:visible, a:visible:text-is("Create Issue")').count();
                if (links) { out[`${k}Links`] = {}; for (const r of g.rows) { const n = r.split(' | ')[0]; out[`${k}Links`][n] = await ia.rowActionNames(tab, n); } }
                await snap(`${name}-${k}`);
            }
            return out;
        }
        const names = async (tab = 'Future Issues') => { const g = await gridRead(page, tab); return g.rows.length ? g.rows : g.empty; };
        const dbIssues = (id) => sql(app, `select issue_id, coalesce(volume::text,'-')||'/'||coalesce(number,'-')||'/'||coalesce(year::text,'-'), show_volume||''||show_number||show_year||show_title, published, date_published, access_status, url_path from issues where journal_id=${id} order by issue_id`).split('\n');
        const dbSet = (iss, n) => sql(app, `select locale||'='||setting_value from issue_settings where issue_id=${iss} and setting_name='${n}' order by locale`).split('\n').join(' ¦ ');
        async function nav(p = page) {
            const n = p.getByRole('navigation', {name: 'Site Navigation'}); if (!(await n.count())) return {present: false};
            return n.evaluate((root) => ({entries: [...root.querySelectorAll('[role="button"][aria-controls], [role="treeitem"]')].map((e) => { const g = e.closest('[role="region"]'); const a = e.matches('a') ? e : e.querySelector('a'); return `${g ? '  - ' : ''}${e.getAttribute('aria-label') || e.textContent.replace(/\s+/g, ' ').trim()}${a && a.getAttribute('href') ? ` -> ${a.getAttribute('href').replace(/^https?:\/\/[^/]+(\/index\.php)?/, '')}` : ''}`; }),
                issues: [...root.querySelectorAll('a')].filter((a) => /^\s*Issues\s*$/.test(a.textContent)).map((a) => ({href: a.getAttribute('href').replace(/^https?:\/\/[^/]+(\/index\.php)?/, ''), group: ((a.closest('[role="region"]') || {getAttribute: () => null}).getAttribute('aria-labelledby') && document.getElementById(a.closest('[role="region"]').getAttribute('aria-labelledby'))?.getAttribute('aria-label')) || null}))}));
        }
        /** Open an address and say what kind of page answers. */
        async function at(p, c, addr, label) {
            const r = await p.goto(u(c, addr)).catch((e) => ({err: flat(e.message, 160)})); await idle(p); const s = await snap(label, p); const body = await p.locator('body').innerText().catch(() => '');
            const o = {status: r && r.status ? r.status() : r && r.err, at: rel(p.url()).replace(/\?source=.*/, '?source=…'), h1: (await p.locator('h1:visible').allInnerTexts().catch(() => [])).map((x) => flat(x, 120))};
            for (const t of [TEXT.roleDenied, TEXT.invalidIssue, TEXT.notOnline, '404 Not Found']) if (body.includes(t)) o.says = t;
            if (await p.locator('.cmp_notification.warning, .cmp_notification').filter({hasText: 'Preview'}).count()) o.preview = flat(await p.locator('.cmp_notification').first().innerText(), 160);
            o.articles = (await p.locator('.obj_article_summary .title a').allInnerTexts().catch(() => [])).map((x) => flat(x, 80)); if (!o.articles.length) delete o.articles;
            return o;
        }
        const header = (p) => p.locator('.pkp_navigation_primary_row a, .pkp_navigation_primary a').evaluateAll((l) => [...new Set(l.map((a) => a.textContent.replace(/\s+/g, ' ').trim()))]);

        // -------------------------------------------------------------------------------- the form
        const formOf = () => new IssueForm(page, page.locator('form#issueForm:visible').last());
        const state = (f) => f.form.evaluate((form) => {
            const vis = (e) => e.getClientRects().length > 0; const o = {};
            for (const n of ['volume', 'number', 'year', 'urlPath']) o[n] = form.querySelector(`input[name="${n}"]`).value;
            o.titles = [...form.querySelectorAll('input[name^="title["]')].map((e) => `${e.name}${vis(e) ? '' : ' (hidden)'}=${e.value}`);
            o.date = (form.querySelector('input[name="datePublished-removed"]') || {}).value; o.datePosted = [...form.querySelectorAll('input[name="datePublished"]')].map((e) => e.value).join();
            o.ticked = ['Volume', 'Number', 'Year', 'Title'].filter((n) => form.querySelector(`input[name="show${n}"]`).checked).join('+');
            o.errors = [...form.querySelectorAll('label.error, .pkp_form_error, .error')].filter(vis).map((e) => `${e.tagName}${e.htmlFor ? `[${e.htmlFor.replace(/-[0-9a-f]{10,}$/, '')}]` : ''}: ${(e.innerText || '').replace(/\s+/g, ' ').trim()}`);
            o.invalid = [...form.querySelectorAll('[aria-invalid="true"], input.error')].map((e) => e.name);
            o.img = [...form.querySelectorAll('img')].filter(vis).map((e) => `${e.getAttribute('src').replace(/^.*\//, '').replace(/\?.*/, '')} alt=${e.getAttribute('alt')}`); const a = form.querySelector('input[name="coverImageAltText"]'); o.alt = a ? a.value : null;
            const c = [...form.querySelectorAll('fieldset, .pkp_uploader, #coverImage')].find((e) => /Upload File|Change File/.test(e.innerText || '')); o.cover = c ? c.innerText.replace(/\s+/g, ' ').trim().slice(0, 300) : null; return o;
        });
        const isOpen = () => page.locator('form#issueForm:visible').count().then((n) => n > 0);
        /** Press "Save" and say what the screen does, at once and after the answer. */
        async function press(f, label) {
            const got = page.waitForResponse((r) => REQ.saveIssue.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
            await screen(page); const n0 = dialogs.length; await f.saveButton().click(); const r = await got; await idle(page); await wait(900);
            const s = await snap(label); const open = await isOpen(); const o = {status: r && r.status(), closed: !open, notices: s.notices};
            if (dialogs.length > n0) o.dialogs = dialogs.slice(n0); if (open) { const st = await state(formOf()); Object.assign(o, {errors: st.errors, invalid: st.invalid, form: st}); }
            return o;
        }
        async function cancel() { answer = 'accept'; const l = page.locator('form:visible').last().getByRole('link', {name: 'Cancel', exact: true}); if (await l.count()) await l.click().catch(() => {}); await idle(page); await wait(700); }
        const FILL = {v: 'volumeBox', n: 'numberBox', y: 'yearBox', title: 'titleBox', path: 'urlPathBox'};
        async function fillIn(f, vals) { for (const [k, x] of Object.entries(vals)) { if (k === 'boxes') await f.setShowBoxes(x); else if (k === 'date') await f.typeDate(x); else { const b = f[FILL[k]](); await b.click(); await b.fill(''); await b.pressSequentially(String(x)); await b.blur(); } } }
        async function openCreate(c) { const ia = new IssuesAdmin(page, c); await ia.goto('Future Issues'); const {form} = await ia.openCreate(); await wait(500); return form; }
        async function create(c, vals, label) { const f = await openCreate(c); await fillIn(f, vals); return press(f, label); }
        async function openWin(c, tab, name) { const ia = new IssuesAdmin(page, c); await ia.goto(tab); await ia.issueRow(tab, name).getByRole('link', {name, exact: true}).click(); const w = new IssueWindow(page, page.getByRole('dialog').filter({has: page.getByRole('tab', {name: 'Table of Contents', exact: true})})); await w.expectOpen(); return w; }
        async function openData(c, tab, name) { const w = await openWin(c, tab, name); const f = await w.openData(); await idle(page); await wait(500); return Object.assign(f, {win: w}); }
        const title = () => page.locator('[role="dialog"]:visible h1').last().innerText().then((x) => flat(x, 300)).catch(() => null);
        const issuePage = async (c, id, label, p = vis.page, lc = '') => { const r = await p.goto(u(c, `${lc}/issue/view/${id}`)); await snap(label, p); return {status: r.status(), at: rel(p.url()), h1: flat(await p.locator('h1').first().innerText().catch(() => null)), crumb: flat(await p.locator('.cmp_breadcrumbs').innerText().catch(() => null)), tab: await p.title(), published: flat(await p.locator('.obj_issue_toc .published').first().innerText({timeout: 1500}).catch(() => null)), description: await p.locator('.obj_issue_toc .description').first().innerHTML({timeout: 1500}).then((x) => flat(x, 1200)).catch(() => null), cover: await p.locator('.obj_issue_toc .cover img').evaluateAll((l) => l.map((e) => `${e.getAttribute('src').replace(/^.*\//, '')} alt=${e.getAttribute('alt')}`))}; };
        const archive = async (c, label, p = vis.page, lc = '') => { await p.goto(u(c, `${lc}/issue/archive`)); await snap(label, p); return p.locator('.obj_issue_summary').evaluateAll((l) => l.map((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim(), cover: [...e.querySelectorAll('img')].map((i) => `${i.getAttribute('src').replace(/^.*\//, '')} alt=${i.getAttribute('alt')}`)}))); };

        // -------------------------------------------------------------------------------- the workflow
        const wfp = (c) => new PublishScreen(page, c);
        const right = (w) => w.controlsRight().getByRole('button').filter({hasText: PUB}).first();
        async function confirmPublish(w) { const b = w.confirmationBody().getByRole('button').filter({hasText: PUB}).last(); await b.waitFor({timeout: T}); await w.confirmPublishing(flat(await b.innerText())); await idle(page); await wait(600); }
        const dbArt = (id) => sql(app, `select 's'||s.status, 'v'||p.version, p.status, p.issue_id from submissions s join publications p using (submission_id) where s.submission_id=${id} order by p.publication_id`).split('\n');

        // -------------------------------------------------------------------------------- settings
        async function setMode(c, label, shotName) {
            await page.goto(u(c, '/management/settings/distribution')); await idle(page); await page.getByRole('tab', {name: 'Access', exact: true}).click(); await idle(page); await wait(500);
            const f = page.locator('[id="access"] form'); const o = {chosen: await f.locator('input[name="publishingMode"]:checked').evaluateAll((l) => l.map((e) => (e.closest('label') || e.parentElement).innerText.trim()))}; await snap(`${shotName}-before`);
            await f.getByRole('radio', {name: label}).check(); const r = page.waitForResponse((q) => /\/contexts\//.test(q.url()) && q.request().method() !== 'GET', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); o.status = (await r).status(); await idle(page); await wait(600); await snap(`${shotName}-saved`); return o;
        }

        // -------------------------------------------------------------------------------- seeds
        const t = tag(`u50k1${part}`); const U = (k) => `${t}${k}`;
        const person = (k, role, extra = {}) => ({username: U(k), givenName: k.toUpperCase(), familyName: 'Person', roles: [role], ...extra});
        async function journal(k, spec) { const c = await app.api.createContext({tag: `${t}${k}`, ...spec, context: {name: `Journal ${k} ${t}`, ...(spec.context || {})}}); paths.push(c.path); return {path: c.path, id: c.contextId, issues: c.issues, name: `Journal ${k} ${t}`}; }
        async function sub(c, k, name, spec = {}) { const r = await app.api.createSubmission({context: c.path, submitter: U('au'), tag: `${t}${k}`, title: name, ...spec}); return r.submissionId; }
        const PROD = {decisions: ['skipExternalReview', 'sendToProduction']};
        const into = (volume, number, year, more = {}) => ({published: true, issue: {volume, number, year}, ...more});
        const SECTIONS = [{title: 'Articles', abbrev: 'ART', wordCount: 0}, {title: 'Reviews', abbrev: 'REV', wordCount: 0}];
        const FR = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};

        try {
            // ================================================================================ ctl
            if (part === 'ctl') {
                const c = app.contextPath;
                for (const user of ['manager.maya', 'sectioneditor.ana', ...(app.name === 'ops' ? [] : ['copyeditor.carla']), 'admin']) await step(`nav ${user}`, async () => {
                    await as(user, c); await page.goto(u(c, '/dashboard/editorial')); await idle(page); const o = {at: rel(page.url()), nav: await nav()}; await snap(`nav-${user}`);
                    const l = page.getByRole('navigation', {name: 'Site Navigation'}).locator('a[href*="/manageIssues"]');
                    if (await l.count()) { await l.first().click(); await idle(page); await wait(600); await snap(`pressed-${user}`); o.pressed = {at: rel(page.url()), h1: await page.locator('h1:visible').allInnerTexts(), selected: (await page.locator('[role="tab"][aria-selected="true"]').allInnerTexts()).map((x) => x.trim()), tabs: (await page.getByRole('main').getByRole('tab').allInnerTexts()).map((x) => x.trim())}; await loc(page, 'Side menu: "Issues"', l.first()); }
                    o.typed = {}; for (const a of ['manageIssues', 'issue/archive', 'issue/current', 'issue/view/1', 'issue']) o.typed[a] = await at(page, c, `/${a}`, `typed-${user}-${a.replace(/\W/g, '-')}`); return o;
                });
                await step('visitor', async () => {
                    const p = vis.page; const o = {home: await at(p, c, '/index', 'visitor-home'), header: await header(p)};
                    for (const a of ['manageIssues', 'issue/archive', 'issue/current', 'issue/view/1', 'issue']) o[a] = await at(p, c, `/${a}`, `visitor-${a.replace(/\W/g, '-')}`);
                    await p.goto(u(c, '/index')); const name = isOJS || app.name === 'ops' ? 'Archives' : 'Catalog'; const l = p.locator('.pkp_navigation_primary').getByRole('link', {name, exact: true}).first();
                    await l.click(); await idle(p); const s = await snap(`visitor-pressed-${name}`, p); o[`pressed ${name}`] = {at: rel(p.url()), h1: await p.locator('h1:visible').allInnerTexts(), text: flat(await p.locator('.pkp_structure_main').innerText(), 300)}; return o;
                });
            }
            // ================================================================================ roles
            if (part === 'roles') {
                const J = {}; const S = {};
                await step('seed', async () => {
                    J.a = await journal('a', {sections: SECTIONS, users: ROLES.map(([k, r]) => person(k, r)), issues: [{volume: 1, number: 1, year: 2025, datePublished: '2025-03-01', published: true, galleys: [{label: 'PDF', file: 'article.pdf'}]}, {volume: 1, number: 2, year: 2026}]});
                    S.a = await sub(J.a, 'a', 'Scheduled tides', into(1, 2, 2026));
                    J.n = await journal('n', {publishingMode: 'none', users: ROLES.map(([k, r]) => ({...person(k, r), username: U(`n${k}`)})), issues: [{volume: 1, number: 1, year: 2025, datePublished: '2025-03-01', published: true, galleys: [{label: 'PDF', file: 'article.pdf'}]}]});
                    J.r = await journal('r', {restrictArticleAccess: true, users: [person('rr', 'reader')], issues: [{volume: 1, number: 1, year: 2025, published: true, galleys: [{label: 'PDF', file: 'article.pdf'}]}]});
                    J.s = await journal('s', {publishingMode: 'subscription', users: [person('sr', 'reader'), person('ss', 'subscriptionManager')], issues: [{volume: 1, number: 1, year: 2025, published: true, galleys: [{label: 'PDF', file: 'article.pdf'}]}]});
                    return {J, S};
                });
                const g = (c) => `/issue/view/${c.issues[0].id}/${c.issues[0].galleys[0].id}`;
                for (const k of ['visitor', 'admin', ...ROLES.map((x) => x[0])]) await step(`open ${k}`, async () => {
                    const p = k === 'visitor' ? vis.page : page; const o = {}; if (k !== 'visitor') { await as(k === 'admin' ? 'admin' : U(k), J.a.path); o.landing = rel(p.url()); o.issues = (await nav(p)).issues; await snap(`a-${k}-landing`, p); }
                    o.manage = await at(p, J.a.path, '/manageIssues', `a-${k}-manage`); o.preview = await at(p, J.a.path, `/issue/view/${J.a.issues[1].id}`, `a-${k}-preview`); o.published = await at(p, J.a.path, `/issue/view/${J.a.issues[0].id}`, `a-${k}-published`); return o;
                });
                for (const k of ['visitor', 'admin', ...ROLES.map((x) => x[0])]) await step(`notonline ${k}`, async () => {
                    const p = k === 'visitor' ? vis.page : page; if (k !== 'visitor') await as(k === 'admin' ? 'admin' : U(`n${k}`), J.n.path); const o = {};
                    for (const [l, a] of [['view', `/issue/view/${J.n.issues[0].id}`], ['current', '/issue/current'], ['archive', '/issue/archive'], ['galley', g(J.n)]]) o[l] = await at(p, J.n.path, a, `n-${k}-${l}`);
                    await p.goto(u(J.n.path, '/index')); await idle(p); await snap(`n-${k}-home`, p); o.header = await header(p); o.homeCurrent = await p.locator('.current_issue').count(); return o;
                });
                for (const [jk, users] of [['r', [null, 'rr']], ['s', [null, 'sr', 'ss']], ['a', [null, 'rd']]]) for (const k of users) await step(`galley ${jk} ${k || 'visitor'}`, async () => {
                    const p = k ? page : vis.page; if (k) await as(U(k), J[jk].path); const o = {view: await at(p, J[jk].path, `/issue/view/${J[jk].issues[0].id}`, `g-${jk}-${k || 'visitor'}-view`)}; o.links = (await p.locator('a.obj_galley_link').allInnerTexts()).map((x) => flat(x));
                    o.galley = await at(p, J[jk].path, g(J[jk]), `g-${jk}-${k || 'visitor'}-galley`); o.reader = await p.locator('iframe').count(); return o;
                });
            }
            // ================================================================================ acts
            if (part === 'acts') {
                let C; await step('seed', async () => { C = await journal('a', {enablePublisherId: ['issue'], users: [person('mg', 'manager'), person('ed', 'editor'), person('pe', 'productionEditor')], issues: [{volume: 1, number: 1, year: 2024, datePublished: '2024-03-01', published: true}]}); return C; });
                let i = 1; for (const k of ['mg', 'ed', 'pe', 'admin']) await step(`everything ${k}`, async () => {
                    const o = {}; const n = i++; const name = V(5, n, 2030), named = `${name}: Pressed by ${k}`; await as(k === 'admin' ? 'admin' : U(k), C.path); const ia = new IssuesAdmin(page, C.path);
                    o.create = await create(C.path, {v: 5, n, y: 2030, boxes: {Title: false}}, `${k}-create`); o.future = await names();
                    const f = await openData(C.path, 'Future Issues', name); await fillIn(f, {title: `Pressed by ${k}`, boxes: {Title: true}}); o.edit = await press(f, `${k}-edit`); o.edited = await names();
                    let w = await openWin(C.path, 'Future Issues', named); o.tabs = await w.tabNames(); await w.openTab('Identifiers'); const pid = page.locator('input[name="publisherId"]:visible'); await pid.fill(`id-${k}`); const sr = page.waitForResponse((r) => /update-identifiers/.test(r.url())); await page.locator('form:visible').last().getByRole('button', {name: 'Save', exact: true}).click(); o.identifiers = (await sr).status(); await idle(page); await wait(600); o.identifiersAfter = {notices: (await snap(`${k}-identifiers`)).notices, stillOpen: await page.getByRole('tab', {name: 'Identifiers', exact: true}).isVisible().catch(() => false), db: dbSet(sql(app, `select max(issue_id) from issues where journal_id=${C.id}`), 'pub-id::publisher-id')};
                    w = await openWin(C.path, 'Future Issues', named); await w.openTab('Issue Galleys'); const g = await w.openCreateGalley(); await g.upload(FX('article.pdf')); await g.labelBox().fill('PDF'); o.galley = (await g.save()).status(); o.galleys = await w.galleyLabels().allInnerTexts(); await snap(`${k}-galley`);
                    await ia.goto('Future Issues'); const d = await ia.openPublish(named); await d.mailBox().uncheck(); await d.ok(); await wait(1200); await idle(page); o.published = {notices: (await snap(`${k}-published`)).notices, future: await names()}; await ia.showTab('Back Issues'); o.published.back = await names('Back Issues'); o.links = await ia.rowActionNames('Back Issues', named);
                    const first = V(1, 1, 2024); await ia.goto('Back Issues'); let q = await ia.openQuestion('Back Issues', first, 'Current Issue', TEXT.currentQuestion); await ia.answer(q, 'OK', REQ.current); await idle(page); o.current = sql(app, `select current_issue_id from journals where journal_id=${C.id}`) === String(C.issues[0].id);
                    const order = ia.backOrdering(); await ia.goto('Back Issues'); await order.start(); const two = (await names('Back Issues')).map((x) => x.split(' | ')[0]); await ia.dragBackIssueAbove(two[1], two[0]); o.order = {before: two, status: (await order.done()).status(), after: await names('Back Issues')};
                    await ia.goto('Back Issues'); q = await ia.openQuestion('Back Issues', named, 'Unpublish Issue', TEXT.unpublishQuestion); await ia.answer(q, 'OK', REQ.unpublish); await idle(page); await wait(600); await snap(`${k}-unpublished`); o.unpublished = {back: await names('Back Issues')}; await ia.showTab('Future Issues'); o.unpublished.future = await names();
                    await ia.goto('Future Issues'); q = await ia.openQuestion('Future Issues', named, 'Delete', TEXT.confirmDelete); await ia.answer(q, 'OK', REQ.deleteIssue); await idle(page); await wait(600); await snap(`${k}-deleted`); o.deleted = await names(); return o;
                });
            }
            // ================================================================================ lists
            if (part === 'lists') {
                let C, E; const more = (v, n, y, x = {}) => ({volume: v, number: n, year: y, ...x});
                await step('seed', async () => {
                    C = await journal('a', {users: [person('mg', 'manager')], issues: [more(2, 1, 2027), more(1, 2, 2026), more(1, 10, 2026), more(10, 1, 2026), more(2, 1, 2026), more(1, 1, 2026), more(3, 1, 2025), more(1, 1, 2023, {published: true, datePublished: '2023-03-01'}), more(1, 2, 2024, {published: true, datePublished: '2024-03-09'})]});
                    E = await journal('e', {users: [person('me', 'manager')]}); return {C, E};
                });
                await as(U('me'), E.path);
                await step('empty', () => lists(E.path, 'empty'));
                await step('one published', async () => { await create(E.path, {v: 1, n: 1, y: 2026, boxes: {Title: false}}, 'e-first'); const ia = new IssuesAdmin(page, E.path); await ia.goto('Future Issues'); const d = await ia.openPublish(V(1, 1, 2026)); await d.mailBox().uncheck(); await d.ok(); await wait(1000); await idle(page); const o = {futureAtOnce: await names()}; await ia.showTab('Back Issues'); await wait(500); o.backAtOnce = await names('Back Issues'); o.orderAtOnce = await ia.grid('Back Issues').locator('.pkp_linkaction_orderItems:visible').count(); await snap('e-one-atonce'); o.lists = await lists(E.path, 'e-one', {links: true}); return o; });
                await as(U('mg'), C.path);
                await step('many', () => lists(C.path, 'many', {links: true}));
                await step('row', async () => {
                    const ia = new IssuesAdmin(page, C.path); const o = {}; await ia.goto('Future Issues'); const row = ia.issueRow('Future Issues', V(1, 2, 2026)); o.before = await row.locator('xpath=following-sibling::tr[1]').isVisible(); const c = await ia.openRowControls('Future Issues', V(1, 2, 2026)); o.controls = await c.locator('a:visible').evaluateAll((l) => l.map((a) => `${a.innerText.trim()} @${Math.round(a.getBoundingClientRect().x)}`)); await snap('row-open'); await loc(page, 'Issues: a row\'s arrow', row.locator('a.show_extras, a.hide_extras'));
                    const pop = await ia.openInNewTab('Future Issues', V(1, 2, 2026), 'Preview'); o.preview = {at: rel(pop.url()), h1: await pop.locator('h1').allInnerTexts()}; await pop.close(); await ia.goto('Back Issues'); const v = await ia.openInNewTab('Back Issues', V(1, 1, 2023), 'View'); o.view = {at: rel(v.url()), h1: await v.locator('h1').allInnerTexts()}; await v.close(); return o;
                });
                await step('title alone', async () => { const o = {saved: await create(C.path, {v: '', n: '', y: '', title: 'Only a title', boxes: {Volume: false, Number: false, Year: false}}, 'title-alone')}; o.rows = await names(); o.lists = (await lists(C.path, 'title-alone')).future; o.db = dbIssues(C.id).slice(-1); return o; });
                await step('date format', async () => {
                    await page.goto(u(C.path, '/management/settings/website')); await idle(page); await page.locator('#setup-button').click(); await idle(page); await page.locator('#dateTime-button').click(); await idle(page); const f = page.locator('[id="dateTime"] form'); await f.locator('input[name="dateFormatShort-en"][value="d.m.Y"]').check(); const r = page.waitForResponse((q) => /\/contexts\//.test(q.url()) && q.request().method() !== 'GET', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const o = {status: (await r).status()}; await idle(page); await snap('dateformat-saved');
                    o.back = (await lists(C.path, 'dateformat')).back; o.page = (await issuePage(C.path, C.issues[8].id, 'dateformat-page')).published; const d = await openData(C.path, 'Back Issues', V(1, 2, 2024)); o.box = (await state(d)).date; await snap('dateformat-data'); await cancel(); return o;
                });
            }
            // ================================================================================ create
            if (part === 'arch') {
                // OPS: "Archives" on a server that holds a posted preprint
                let c; await step('seed', async () => { const C = await app.api.createContext({tag: `${t}s`, context: {name: `Server ${t}`}, users: [person('au', 'author')]}); paths.push(C.path); c = C.path; const r = await app.api.createSubmission({context: c, submitter: U('au'), tag: `${t}p`, title: 'Posted tides', published: true}); return {c, r}; });
                await step('Archives', async () => { const p = vis.page; await p.goto(u(c, '/index')); await idle(p); await p.locator('.pkp_navigation_primary').getByRole('link', {name: 'Archives', exact: true}).first().click(); await idle(p); await snap('archives', p); return {at: rel(p.url()), h1: await p.locator('h1:visible').allInnerTexts(), preprints: (await p.locator('.obj_article_summary .title').allInnerTexts()).map((x) => flat(x))}; });
            }
            if (part === 'email') {
                // Rule 2: the name in the issue email, plain and holding "&", "<" and ">"
                let C; await step('seed', async () => { C = await journal('a', {users: [person('mg', 'manager'), person('rd', 'reader')], issues: [{volume: 1, number: '1', year: 2025, published: false}, {volume: 1, number: '2', year: 2014, published: false}]}); return C; }); await as(U('mg'), C.path); const c = C.path;
                for (const [k, id, title2, seeded] of [['signs', 0, 'Tides & <Reefs>', V(1, 1, 2025)], ['plain', 1, 'Special Issue', V(1, 2, 2014)]]) await step(k, async () => {
                    const f = await openData(c, 'Future Issues', seeded); await fillIn(f, {title: title2, boxes: {Title: true}}); await press(f, `email-${k}-save`); const named = (await names()).map((r) => r.split(' | ')[0]).find((x) => x.startsWith(seeded)); const o = {named};
                    const since = new Date(); const ia = new IssuesAdmin(page, c); await ia.goto('Future Issues'); const d = await ia.openPublish(named); o.ticked = await d.mailBox().isChecked(); await d.ok(); await wait(1200); await idle(page); await snap(`email-${k}-published`); const r = await drainJobs(app); o.drain = r.counts;
                    const got = await app.mail._get('/api/v1/search', {query: `to:"${U('rd')}@mail.test"`, limit: '20'}); const m = (got.messages || []).filter((x) => new Date(x.Created) >= since); o.subjects = m.map((x) => x.Subject);
                    if (m.length) { const full = await app.mail.fullMessage(m[0].ID); const html = full.HTML || ''; fs.writeFileSync(outFile(`k1-email-${k}.html`), html); const p = vis.page; await p.setContent(html); o.shown = flat(await p.locator('body').innerText(), 500); o.links = (await p.locator('a').allInnerTexts()).map((x) => flat(x)); await p.goto('about:blank'); } return o;
                });
            }
            if (part === 'adminless') {
                // Actors, every row the Site Administrator stands in: as a manager of the journal (the control), with Reader alone
                // (the manager role ended on the account's own Users & Roles › "Edit" page) and with no role there at all (no screen
                // ends an administrator's last role, so the row is ended in the database, a fixture and no claim)
                const pdf = [{label: 'PDF', file: 'article.pdf'}]; const A = {}, N = {}; const bad = [];
                page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).replace(/\?.*/, '')}`); });
                const held = (c) => sql(app, `select g.role_id from user_user_groups x join user_groups g using (user_group_id) where g.context_id=${c.id} and x.user_id=(select user_id from users where username='admin') and (x.date_end is null or x.date_end>now()) order by 1`).split('\n').filter(Boolean).join(',');
                await step('seed', async () => { for (const k of ['with', 'reader', 'none']) {
                    const users = [{username: U('au'), givenName: 'AU', familyName: 'Person', roles: ['author']}, ...(k === 'reader' ? [{username: 'admin', roles: ['reader']}] : [])];
                    A[k] = await journal(`a${k[0]}`, {publishingMode: 'subscription', users, sections: SECTIONS, issues: [{volume: 1, number: 1, year: 2024, datePublished: '2024-03-01', published: true}, {volume: 1, number: 2, year: 2026}]});
                    N[k] = await journal(`n${k[0]}`, {publishingMode: 'none', users, issues: [{volume: 1, number: 1, year: 2025, datePublished: '2025-03-01', published: true, galleys: pdf}, {volume: 1, number: 2, year: 2026}]});
                    for (const [x, name] of [['1', 'First tides'], ['2', 'Second tides']]) await sub(A[k], `${k[0]}${x}`, name, into(1, 2, 2026, {section: 'ART'}));
                } return {A, N}; });
                /** The "Error" window of an account without an editorial role: its text once, then closed whenever it is in the way. */
                const errors = []; const error = page.getByRole('dialog', {name: 'Error', exact: true});
                await page.addLocatorHandler(error, async () => { errors.push(flat(await error.first().innerText(), 200)); await error.first().getByRole('button', {name: 'OK', exact: true}).click(); });
                const signed = async (c) => { who.delete(page); await signIn(page, 'admin', {contextPath: c.path}); await idle(page); who.set(page, `admin@${c.path}`); };
                async function endManager(c, k) {
                    await signed(c); const o = {before: held(c)}; await page.goto(u(c.path, '/management/settings/access')); await idle(page); const row = page.locator('table tr').filter({hasText: /\badmin\b/}).first(); await row.waitFor({timeout: T}); await row.locator('button').last().click(); await page.getByRole('menuitem', {name: 'Edit', exact: true}).first().click(); await page.waitForURL(/settings\/user\/\d+/, {timeout: T});
                    const rr = page.locator('tr').filter({hasText: /manager/i}).filter({has: page.getByRole('button', {name: /Remove Role/i})}).first(); await rr.waitFor({timeout: T}); await rr.getByRole('button', {name: /Remove Role/i}).click(); await wait(600);
                    const w = page.waitForResponse((r) => r.request().method() !== 'GET' && /\/api\/v1\//.test(r.url()), {timeout: T}); await page.locator('[role="dialog"]:visible').filter({hasText: /Remove Role/i}).last().getByRole('button', {name: /^Remove Role$/i}).click(); o.status = (await w).status(); await wait(1200); await snap(`${k}-role-ended`); o.after = held(c); return o;
                }
                await step('ended reader', async () => ({A: await endManager(A.reader, 'reader-a'), N: await endManager(N.reader, 'reader-n')}));
                await step('ended none', async () => { const o = {}; for (const c of [A.none, N.none]) { sql(app, `delete from user_user_groups where user_id=(select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id=${c.id})`); o[c.path] = held(c); } return o; });
                for (const k of ['with', 'reader', 'none']) {
                    const C = A[k], c = C.path, ia = new IssuesAdmin(page, c); const S = (n, fn) => step(`${k}: ${n}`, async () => { const b0 = bad.length, e0 = errors.length; let o; try { o = await fn(); } finally { if (bad.length > b0) fact(`${k}: ${n} refused requests`, [...new Set(bad.slice(b0))]); if (errors.length > e0) fact(`${k}: ${n} error window`, [...new Set(errors.slice(e0))]); } return o; });
                    const fresh = V(5, 1, 2030), back = V(1, 1, 2024), held2 = V(1, 2, 2026); let named = fresh;
                    await S('menu and addresses', async () => {
                        await signed(C); const o = {roles: held(C), landing: rel(page.url())}; await snap(`${k}-landing`); await page.goto(u(c, '/manageIssues')); await idle(page); await wait(1200); const s = await snap(`${k}-manage`);
                        o.manage = {at: rel(page.url()), h1: await page.locator('h1:visible').allInnerTexts(), denied: (await page.locator('body').innerText()).includes(TEXT.roleDenied), dialog: s.text && s.text.dialog && flat(s.text.dialog, 300), tabs: (await page.getByRole('main').getByRole('tab').allInnerTexts()).map((x) => x.trim()), createLink: await page.locator('a:visible:text-is("Create Issue")').count()};
                        if (await error.count()) { await error.first().getByRole('button', {name: 'OK', exact: true}).click(); await wait(600); o.afterOk = await error.count(); } const m = await nav(); o.menu = m.entries || 'no side menu'; o.issues = m.issues; await snap(`${k}-manage-clear`);
                        await page.goto(u(c, '/dashboard/editorial')); await idle(page); await wait(800); await snap(`${k}-dashboard`); o.dashboard = {at: rel(page.url()), denied: (await page.locator('body').innerText()).includes(TEXT.roleDenied)}; const d = await nav(); o.dashboard.issues = d.issues; const l = page.getByRole('navigation', {name: 'Site Navigation'}).locator('a[href*="/manageIssues"]'); if (await l.count()) { await l.first().click(); await idle(page); o.pressed = rel(page.url()); }
                        o.preview = await at(page, c, `/issue/view/${C.issues[1].id}`, `${k}-preview-address`); o.published = await at(page, c, `/issue/view/${C.issues[0].id}`, `${k}-published-address`); return o;
                    });
                    await S('Create Issue', async () => { const o = {save: await create(c, {v: 5, n: 1, y: 2030, boxes: {Title: false}}, `${k}-create`)}; o.rows = await names(); return o; });
                    await S('Preview', async () => { await ia.goto('Future Issues'); const o = {links: await ia.rowActionNames('Future Issues', held2)}; const p = await ia.openInNewTab('Future Issues', held2, 'Preview'); await idle(p); o.at = rel(p.url()); o.articles = (await p.locator('.obj_article_summary .title a').allInnerTexts()).map((x) => flat(x)); o.notice = await p.locator('.cmp_notification').allInnerTexts(); await snap(`${k}-preview`, p); await p.close(); return o; });
                    await S('Edit: Table of Contents, Order', async () => { const w = await openWin(c, 'Future Issues', held2); const o = {tabs: await w.tabNames(), before: await w.tocOutline()}; const or = w.tocOrdering(); await or.start(); const l = o.before.filter((x) => !x.startsWith('#')); await w.dragArticle(l[1], l[0]); o.status = (await or.done()).status(); await idle(page); const w2 = await openWin(c, 'Future Issues', held2); o.after = await w2.tocOutline(); await snap(`${k}-toc-ordered`); return o; });
                    await S('Edit: Table of Contents, Remove', async () => { const w = await openWin(c, 'Future Issues', held2); const d = await w.openRemove('First tides'); await ia.answer(d, 'OK', REQ.removeArticle); await idle(page); await wait(600); const o = {toc: await w.tocOutline()}; await snap(`${k}-toc-removed`); await ia.goto('Future Issues'); o.rows = await names(); return o; });
                    await S('Edit: Issue Data', async () => { const f = await openData(c, 'Future Issues', fresh); await fillIn(f, {title: 'Pressed', boxes: {Title: true}}); const o = {save: await press(f, `${k}-data`)}; o.rows = await names(); if (o.rows.some((x) => x.startsWith(`${fresh}: Pressed`))) named = `${fresh}: Pressed`; return o; });
                    await S('Edit: Issue Galleys', async () => { const w = await openWin(c, 'Future Issues', named); await w.openTab('Issue Galleys'); const g = await w.openCreateGalley(); await g.upload(FX('article.pdf')); await g.labelBox().fill('PDF'); const o = {status: (await g.save()).status()}; await idle(page); o.galleys = await w.galleyLabels().allInnerTexts(); await snap(`${k}-galley`); return o; });
                    await S('Edit: Access', async () => { const w = await openWin(c, 'Future Issues', named); const f = await w.openAccess(); const sel = f.locator('select[name="accessStatus"]'); await sel.selectOption({label: 'Open access'}); const r = page.waitForResponse((q) => REQ.saveAccess.test(q.url())); await f.getByRole('button', {name: 'Save', exact: true}).click(); const o = {status: (await r).status()}; await idle(page); await wait(600); o.notices = (await snap(`${k}-access`)).notices; o.db = sql(app, `select access_status from issues where journal_id=${C.id} and volume=5`); return o; });
                    await S('Publish Issue', async () => { await ia.goto('Future Issues'); const d = await ia.openPublish(named); await d.mailBox().uncheck(); await d.ok(); await wait(1200); await idle(page); const o = {notices: (await snap(`${k}-published`)).notices, future: await names()}; await ia.showTab('Back Issues'); o.back = await names('Back Issues'); o.links = await ia.rowActionNames('Back Issues', named); return o; });
                    await S('Current Issue', async () => { await ia.goto('Back Issues'); const q = await ia.openQuestion('Back Issues', back, 'Current Issue', TEXT.currentQuestion); await ia.answer(q, 'OK', REQ.current); await idle(page); return {current: sql(app, `select current_issue_id from journals where journal_id=${C.id}`) === String(C.issues[0].id)}; });
                    await S('Order of Back Issues', async () => { const or = ia.backOrdering(); await ia.goto('Back Issues'); await or.start(); const two = (await names('Back Issues')).map((x) => x.split(' | ')[0]); await ia.dragBackIssueAbove(two[1], two[0]); const status = (await or.done()).status(); await ia.goto('Back Issues'); return {before: two, status, after: await names('Back Issues')}; });
                    await S('Unpublish Issue', async () => { await ia.goto('Back Issues'); const q = await ia.openQuestion('Back Issues', named, 'Unpublish Issue', TEXT.unpublishQuestion); await ia.answer(q, 'OK', REQ.unpublish); await idle(page); await wait(600); const o = {back: await names('Back Issues')}; await ia.showTab('Future Issues'); o.future = await names(); await snap(`${k}-unpublished`); return o; });
                    await S('Delete', async () => { await ia.goto('Future Issues'); const q = await ia.openQuestion('Future Issues', named, 'Delete', TEXT.confirmDelete); await ia.answer(q, 'OK', REQ.deleteIssue); await idle(page); await wait(600); await snap(`${k}-deleted`); return {future: await names(), db: dbIssues(C.id)}; });
                    await S('not online', async () => {
                        const M = N[k]; await signed(M); const o = {roles: held(M)}; for (const [l, a] of [['view', `/issue/view/${M.issues[0].id}`], ['current', '/issue/current'], ['archive', '/issue/archive'], ['galley', `/issue/view/${M.issues[0].id}/${M.issues[0].galleys[0].id}`], ['preview', `/issue/view/${M.issues[1].id}`]]) o[l] = await at(page, M.path, a, `${k}-n-${l}`);
                        await page.goto(u(M.path, '/index')); await idle(page); await snap(`${k}-n-home`); o.header = await header(page); o.homeCurrent = await page.locator('.current_issue').count(); return o;
                    });
                }
            }
            if (part === 'late') {
                let C; await step('seed', async () => { C = await journal('a', {users: [person('mg', 'manager')], issues: [{volume: 1, number: '1', year: 2024, published: true, datePublished: '2024-03-01'}, {volume: 1, number: '2', year: 2026, published: false}]}); return C; }); await as(U('mg'), C.path); const c = C.path;
                const buttons = () => page.locator('[role="dialog"]:visible').last().evaluate((d) => ({save: [...d.querySelectorAll('button')].filter((b) => /^\s*Save\s*$/.test(b.textContent)).map((b) => (b.disabled ? 'greyed' : 'live')).join(), spinner: [...d.querySelectorAll('.pkp_spinner')].map((e) => getComputedStyle(e).opacity !== '0' && e.getClientRects().length > 0).join(), upload: [...d.querySelectorAll('button')].filter((b) => /Upload File/.test(b.textContent)).map((b) => (b.disabled ? 'greyed' : 'live')).join()}));
                // A5: what is left of the form after the server's failure
                for (const [k, open] of [['Create Issue', () => openCreate(c)], ['Issue Data', () => openData(c, 'Back Issues', V(1, 1, 2024))]]) await step(`A5 ${k}`, async () => {
                    const f = await open(); await fillIn(f, {v: 99999, n: 7, y: 2026, boxes: {Title: false}}); const o = {before: await buttons()}; const r = await press(f, `a5-${k}`); o.status = r.status; o.notices = r.notices; await wait(12000); o.later = await buttons(); await fillIn(formOf(), {v: 7}); o.corrected = await buttons(); await snap(`a5-${k}-later`);
                    answer = 'dismiss'; const n0 = dialogs.length; await page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'Close', exact: true}).first().click(); await wait(1000); o.close = {asked: dialogs.slice(n0), open: await isOpen()}; answer = 'accept'; if (await isOpen()) await cancel(); o.db = dbIssues(C.id); return o;
                });
                // Escape on a form nobody changed, both windows
                await step('Escape unchanged', async () => { const o = {}; for (const [k, open] of [['Create Issue', () => openCreate(c)], ['Issue Data', () => openData(c, 'Future Issues', V(1, 2, 2026))]]) { await open(); const n0 = dialogs.length; await page.keyboard.press('Escape'); await wait(1000); o[k] = {open: await isOpen(), asked: dialogs.slice(n0)}; if (await isOpen()) await cancel(); } const w = await openWin(c, 'Future Issues', V(1, 2, 2026)); void w; await page.keyboard.press('Escape'); await wait(1000); o['first tab'] = await page.getByRole('tab', {name: 'Table of Contents', exact: true}).isVisible().catch(() => false); return o; });
                // a mistyped date on a published issue
                await step('mistyped date, published', async () => { const o = {}; for (const [k, d] of [['impossible', '2024-02-31'], ['european', '31/12/2024'], ['words', 'soon']]) { const f = await openData(c, 'Back Issues', V(1, 1, 2024)); await fillIn(f, {date: d}); const s = await state(f); await snap(`pubdate-${k}-typed`); const r = await press(f, `pubdate-${k}`); o[k] = {typed: d, shown: s.date, posted: s.datePosted, status: r.status, closed: r.closed, notices: r.notices, errors: r.errors}; if (!r.closed) await cancel(); o[k].list = await names('Back Issues'); o[k].page = (await issuePage(c, C.issues[0].id, `pubdate-${k}-page`)).published; } return o; });
            }
            if (part === 'create') {
                let C; await step('seed', async () => { C = await journal('a', {users: [person('mg', 'manager')]}); return C; }); await as(U('mg'), C.path); const c = C.path;
                await step('window', async () => { const f = await openCreate(c); const s = await snap('window'); const o = {title: await title(), tabs: await page.locator('[role="dialog"]:visible [role="tab"]').count(), text: flat(s.text.dialog, 1500), state: await state(f), ax: await axNames(page)}; o.accept = await f.form.locator('input[type="file"]').getAttribute('accept'); o.max = await f.form.locator('input[type="text"]').evaluateAll((l) => l.map((e) => `${e.name}:${e.maxLength}`)); await cancel(); return o; });
                await step('A1', async () => {
                    const f = await openCreate(c); await fillIn(f, {v: 1, n: 1, y: 2026}); const o = {}; const got = page.waitForResponse((r) => REQ.saveIssue.test(r.url())); await f.saveButton().click(); await got; const t0 = Date.now(); const seen = []; const n = page.locator('.app__notifications .pkpNotification').filter({hasText: TEXT.titleRequired});
                    while (Date.now() - t0 < 8000) { if (await n.count()) { seen.push(Date.now() - t0); if (seen.length === 2) { const b = await n.first().boundingBox(); o.where = b && `x ${Math.round(b.x)}..${Math.round(b.x + b.width)}, y ${Math.round(b.y)} of 1280x900`; await shot(page, 'k1-create-a1-notice', {viewport: true}); } } await wait(200); }
                    o.noticeMs = [seen[0], seen[seen.length - 1]]; const s = await snap('a1-after'); o.notices = s.notices; o.form = await state(formOf()); o.behind = await names();
                    // A1's other half, and A4: the "Title" box unticked, saved as it stands
                    await fillIn(formOf(), {boxes: {Title: false}}); o.second = await press(formOf(), 'a1-second'); o.rows = await names(); await page.reload(); await idle(page); o.reloaded = await names(); const d = await openData(c, 'Future Issues', V(1, 1, 2026)); o.savedDate = (await state(d)).date; o.db = dbIssues(C.id); await snap('a1-saved-data'); await cancel(); const w = await openWin(c, 'Future Issues', V(1, 1, 2026)); o.toc = await w.tocNoItems().isVisible(); return o;
                });
                await step('messages', async () => {
                    const o = {}; const only = (...l) => Object.fromEntries(['Volume', 'Number', 'Year', 'Title'].map((x) => [x, l.includes(x)]));
                    for (const [k, vals] of Object.entries({none: {v: 2, n: 1, y: 2026, boxes: only()}, volume: {n: 1, y: 2026, boxes: only('Volume')}, number: {v: 2, y: 2026, boxes: only('Number')}, year: {v: 2, n: 1, boxes: only('Year')}, title: {v: 2, n: 1, y: 2026, boxes: only('Title')}, all: {boxes: only('Volume', 'Number', 'Year', 'Title')}, unticked: {y: 2031, boxes: only('Year')}})) { o[k] = await create(c, vals, `msg-${k}`); if (!o[k].closed) await cancel(); }
                    o.rows = await lists(c, 'msg-after').then((x) => x.future); return o;
                });
                await step('limits', async () => {
                    const o = {}; const no = {Title: false};
                    for (const [k, vals] of Object.entries({volAbc: {v: 'abc', n: 1, y: 2026}, volMinus: {v: '-1', n: 1, y: 2026}, volZero: {v: '0', n: 1, y: 2026}, numZero: {v: 3, n: '0', y: 2026}, vol99999: {v: '99999', n: 1, y: 2026}, vol32768: {v: '32768', n: 1, y: 2026}, vol32767: {v: '32767', n: 1, y: 2026}, num41: {v: 3, n: 'N'.repeat(40) + 'X', y: 2026}, year5: {v: 3, n: 5, y: '20261'}, year20a6: {v: 3, n: '2a', y: '20a6'}, year2O26: {v: 3, n: '3b', y: '2O26'}, yearAbcd: {v: 3, n: '4c', y: 'abcd'}})) {
                        const f = await openCreate(c); await fillIn(f, {...vals, boxes: no}); const typed = await state(f); const from = slog.mark(); const n0 = dbIssues(C.id).length; const r = await press(f, `lim-${k}`); o[k] = {typed: [typed.volume, typed.number, typed.year], ...r, form: undefined, made: dbIssues(C.id).slice(n0)}; if (!r.closed) { o[k].date = r.form.date; if (r.status >= 500) o[k].log = slog.since(from, {only: `/${c}/`}).slice(0, 6).map((x) => flat(x, 400)); await cancel(); } else o[k].rows = (await names()).filter((x) => o[k].made.length).slice(0, 14);
                    }
                    return o;
                });
                await step('dates', async () => {
                    const o = {}; for (const [k, d] of [['valid', '2027-02-03'], ['words', 'soon'], ['european', '31/12/2027'], ['impossible', '2027-02-31']]) { const f = await openCreate(c); await fillIn(f, {v: 9, n: k, y: 2027, boxes: {Title: false}}); await fillIn(f, {date: d}); const s = await state(f); const r = await press(f, `date-${k}`); o[k] = {typed: d, shown: s.date, posted: s.datePosted, ...r, form: undefined, db: dbIssues(C.id).slice(-1)}; if (!r.closed) await cancel(); } return o;
                });
                await step('refused then out', async () => {
                    const o = {}; const refuse = async (l) => { const f = await openCreate(c); await fillIn(f, {v: 7, n: 7, y: 2027, path: 'kept-path'}); const r = await press(f, l); return {r, f: formOf()}; };
                    let x = await refuse('out-refused'); o.formKept = await state(x.f); const n = [dialogs.length]; await page.getByRole('dialog', {name: 'Create Issue'}).getByRole('button', {name: 'Close', exact: true}).click(); await wait(900); await idle(page); await snap('out-close'); o.close = {asked: dialogs.slice(n[0]), open: await isOpen()}; if (o.close.open) await cancel(); const f = await openCreate(c); o.reopened = await state(f); await cancel();
                    x = await refuse('out-refused2'); await fillIn(x.f, {v: 8}); n[1] = dialogs.length; await page.getByRole('dialog', {name: 'Create Issue'}).getByRole('button', {name: 'Close', exact: true}).click(); await wait(900); o.closeAfterMore = {asked: dialogs.slice(n[1]), open: await isOpen()}; if (o.closeAfterMore.open) await cancel(); o.rows = (await lists(c, 'out-after')).future.filter((r) => /Vol\. [78] /.test(r)); return o;
                });
                await step('ways', () => waysOut(async () => { await page.goto(u(c, '/dashboard/editorial')); await idle(page); await page.getByRole('navigation', {name: 'Site Navigation'}).locator('a[href*="/manageIssues"]').first().click(); await idle(page); const ia = new IssuesAdmin(page, c); const {form} = await ia.openCreate(); await wait(500); return form; }, ['Close', 'Escape', 'beside', 'Cancel', 'reload', 'Back'], 'create'));
                await step('cancel leaves nothing', async () => { const f = await openCreate(c); const o = await state(f); await cancel(); return {form: o, db: dbIssues(C.id).length}; });
            }
            /** Every way out of the form with "Volume" changed: caret in the box and out of it; the question answered "OK", then "Cancel". */
            async function waysOut(open, ways, l) {
                const o = {}; for (const way of ways) for (const caret of ['in', 'out']) for (const ans of ['dismiss', 'accept']) {
                    if (ans === 'accept' && !(o[`${way} caret ${caret} dismiss`] || {}).asked?.some((x) => /^confirm/.test(x))) continue;
                    const f = await open(); const b = f.volumeBox(); await b.click(); await b.press('ControlOrMeta+a'); await b.pressSequentially('77'); if (caret === 'out') { await f.numberBox().click(); await wait(300); }
                    answer = ans; const n0 = dialogs.length; const x = {}; const dlg = page.locator('[role="dialog"]:visible').last();
                    if (way === 'Close') await dlg.getByRole('button', {name: 'Close', exact: true}).first().click(); else if (way === 'Escape') await page.keyboard.press('Escape');
                    else if (way === 'beside') { const p = await page.evaluate(() => { const d = [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length).pop().getBoundingClientRect(); return {x: Math.max(20, Math.round(d.left / 2)), y: 600, left: Math.round(d.left)}; }); x.press = p; x.on = await page.evaluate(({x: a, y: b2}) => { const e = document.elementFromPoint(a, b2); return e && `${e.tagName}.${String(e.className).slice(0, 80)}`; }, p); await page.mouse.click(p.x, p.y); }
                    else if (way === 'Cancel') await f.cancelLink().click(); else if (way === 'tab') await page.getByRole('tab', {name: 'Table of Contents', exact: true}).click(); else if (way === 'reload') await page.reload(); else if (way === 'Back') await page.goBack();
                    await wait(1200); await idle(page); await snap(`${l}-${way}-${caret}-${ans}`); x.asked = dialogs.slice(n0); x.open = await isOpen(); x.at = rel(page.url()); if (x.open) { x.volume = await formOf().volumeBox().inputValue(); } x.selected = (await page.locator('[role="dialog"] [role="tab"][aria-selected="true"]:visible').allInnerTexts()).map((y) => y.trim()).join();
                    if (way === 'tab' && ans === 'accept' && !x.open) { await page.getByRole('tab', {name: 'Issue Data', exact: true}).click(); await idle(page); await wait(800); x.volumeOnReturn = await formOf().volumeBox().inputValue().catch(() => null); }
                    o[`${way} caret ${caret} ${ans}`] = x; answer = 'accept'; if (await isOpen()) await cancel(); }
                return o;
            }
            // ================================================================================ data
            if (part === 'data') {
                let C; await step('seed', async () => { C = await journal('a', {users: [person('mg', 'manager')], issues: [{volume: 1, number: 1, year: 2024, datePublished: '2024-03-01', published: true}, {volume: 1, number: 2, year: 2025, datePublished: '2025-03-01', published: true}, {volume: 3, number: 1, year: 2026}, {volume: 4, number: 1, year: 2027}]}); return C; }); await as(U('mg'), C.path); const c = C.path; const old = V(1, 1, 2024), fut = V(3, 1, 2026);
                await step('unpublished', async () => { const f = await openData(c, 'Future Issues', fut); const s = await snap('unpub-data'); const o = {title: await title(), tabs: await f.win.tabNames(), text: flat(s.text.dialog, 1200), state: await state(f), ax: await axNames(page)}; await fillIn(f, {n: 5}); o.save = await press(f, 'unpub-saved'); o.atOnce = await names(); await page.reload(); await idle(page); o.reloaded = await names(); o.db = dbIssues(C.id)[2]; return o; });
                await step('published form', async () => { const f = await openData(c, 'Back Issues', old); const s = await snap('pub-data'); await loc(page, 'Issue Data of a published issue: "Date Published"', f.dateBox()); const o = {text: flat(s.text.dialog, 900), state: await state(f), ax: await axNames(page), aria: await f.dateBox().ariaSnapshot()}; await cancel(); return o; });
                await step('date emptied', async () => { const f = await openData(c, 'Back Issues', old); await fillIn(f, {date: ''}); const o = {before: await state(f)}; o.first = await press(f, 'pub-empty'); o.second = await press(formOf(), 'pub-empty-again'); await cancel(); o.list = await names('Back Issues'); o.db = dbIssues(C.id)[0]; return o; });
                await step('date changed', async () => { const f = await openData(c, 'Back Issues', old); await fillIn(f, {date: '2024-03-15'}); const o = {save: await press(f, 'pub-date')}; o.atOnce = await names('Back Issues'); await page.reload(); await idle(page); const ia = new IssuesAdmin(page, c); await ia.showTab('Back Issues'); o.reloaded = await names('Back Issues'); o.page = await issuePage(c, C.issues[0].id, 'pub-date-page'); return o; });
                await step('A4 on Issue Data', async () => { const f = await openData(c, 'Future Issues', V(4, 1, 2027)); await fillIn(f, {v: 'abc'}); const o = {refused: await press(f, 'a4-refused')}; await fillIn(formOf(), {v: 4}); o.fixed = await press(formOf(), 'a4-fixed'); const g = await openData(c, 'Future Issues', V(4, 1, 2027)); o.reopened = (await state(g)).date; await cancel(); o.db = dbIssues(C.id)[3];
                    const h = await openData(c, 'Back Issues', old); await fillIn(h, {v: 'abc'}); o.publishedRefused = await press(h, 'a4-pub-refused'); await cancel(); return o; });
                await step('A5 A6 on Issue Data', async () => { const o = {}; let f = await openData(c, 'Back Issues', old); await fillIn(f, {v: '99999'}); o.vol = await press(f, 'a5-data'); await cancel(); o.dbVol = dbIssues(C.id)[0]; f = await openData(c, 'Back Issues', old); await fillIn(f, {y: '20a4'}); o.year = await press(f, 'a6-data'); o.rows = await names('Back Issues'); o.page = await issuePage(c, C.issues[0].id, 'a6-page'); f = await openData(c, 'Back Issues', V(1, 1, 20)); await fillIn(f, {y: '2024'}); await press(f, 'a6-back'); return o; });
                await step('title', async () => { const o = {}; let f = await openData(c, 'Back Issues', old); await fillIn(f, {title: 'Tides', boxes: {Title: true}}); o.set = await press(f, 'title-set'); o.rows = await names('Back Issues'); f = await openData(c, 'Back Issues', `${old}: Tides`); await f.titleBox().fill(''); await f.titleBox().blur(); o.deleted = await press(f, 'title-deleted'); await cancel(); f = await openData(c, 'Back Issues', `${old}: Tides`); await f.volumeBox().fill(''); await f.volumeBox().blur(); o.volumeEmptied = await press(f, 'title-volume-emptied'); await cancel(); o.db = dbIssues(C.id)[0]; return o; });
            }
            // ================================================================================ names
            if (part === 'names') {
                const J = {}; const urn = (issue) => ({urnpubidplugin: {enabled: true, settings: {enableIssueURN: issue, enablePublicationURN: true, urnPrefix: 'urn:nbn:de:0000-', urnSuffix: 'default', urnCheckNo: false, urnResolver: 'https://nbn-resolving.de/', urnNamespace: 'urn:nbn:de'}}});
                await step('seed', async () => { const one = [{volume: 1, number: 2, year: 2014}]; J.a = await journal('a', {users: [person('mg', 'manager')], context: FR, issues: [...one, {volume: 1, number: 1, year: 2025}, {volume: 1, number: 3, year: 2025}]}); J.p = await journal('p', {enablePublisherId: ['issue'], users: [person('mp', 'manager')], issues: one}); J.q = await journal('q', {enablePublisherId: ['issueGalley', 'publication'], users: [person('mq', 'manager')], issues: one}); J.u = await journal('u', {plugins: urn(false), users: [person('mu', 'manager')], issues: one}); J.v = await journal('v', {plugins: urn(true), publishingMode: 'subscription', users: [person('mv', 'manager')], issues: one}); return J; });
                await as(U('mg'), J.a.path); const c = J.a.path; const id = J.a.issues[0].id; let now = V(1, 2, 2014);
                const cur = () => page.locator(`[id$="row-${id}"] [id$="-identification"] a`).first().innerText().then((x) => x.trim());
                for (const l of ['VNYT', 'VY', 'T', 'Y', 'YT', 'NY', 'VT', 'NT', 'V', 'N', 'VNY']) await step(`name ${l}`, async () => {
                    const f = await openData(c, 'Future Issues', now); await fillIn(f, {title: 'Special Issue', boxes: {Volume: l.includes('V'), Number: l.includes('N'), Year: l.includes('Y'), Title: l.includes('T')}}); const o = {combo: l, save: await press(f, `n-${l}`)}; o.list = now = await cur(); const w = await openWin(c, 'Future Issues', now); o.window = await title(); await snap(`n-${l}-window`); await w.dialog.getByRole('button', {name: 'Close', exact: true}).first().click(); await wait(700); await idle(page); const p = await issuePage(c, id, `n-${l}-page`, page); o.h1 = p.h1; o.tab = p.tab; o.crumb = p.crumb; return o; });
                await step('signs', async () => {
                    const o = {}; const i2 = J.a.issues[1].id; const s1 = `${V(1, 1, 2025)}: Tides & <Reefs>`;
                    let f = await openData(c, 'Future Issues', V(1, 1, 2025)); await fillIn(f, {title: 'Tides & <Reefs>', boxes: {Title: true}}); o.save = await press(f, 'signs-save'); o.list = await names(); await openWin(c, 'Future Issues', s1).catch(() => {}); o.byName = await title(); o.byNameAx = (await axNames(page)).filter((x) => /^(dialog|heading)/.test(x)); await snap('signs-window-name'); const ia = new IssuesAdmin(page, c); await ia.goto('Future Issues'); await ia.pressRowLink('Future Issues', s1, 'Edit'); await page.getByRole('tab', {name: 'Table of Contents', exact: true}).waitFor({timeout: T}); await idle(page); o.byEdit = await title(); await snap('signs-window-edit');
                    f = await openData(c, 'Future Issues', V(1, 3, 2025)); await fillIn(f, {title: 'Ebb < Flow', boxes: {Volume: false, Number: false, Year: false, Title: true}}); await press(f, 'signs-lt-save'); await openWin(c, 'Future Issues', 'Ebb < Flow'); o.lt = await title(); await snap('signs-lt-window'); o.page = await issuePage(c, i2, 'signs-page', page);
                    await ia.goto('Future Issues'); const d = await ia.openPublish(s1); o.publishWindow = await title(); await d.mailBox().uncheck(); await d.ok(); await wait(1000); await idle(page); await ia.goto('Back Issues'); o.back = await names('Back Issues'); await openWin(c, 'Back Issues', s1); o.backWindow = await title(); await snap('signs-back-window'); o.publishedPage = await issuePage(c, i2, 'signs-published'); o.archive = await archive(c, 'signs-archive'); return o;
                });
                await step('French title alone', async () => {
                    const f = await openCreate(c); const o = {before: (await state(f)).titles}; await fillIn(f, {v: 5, n: 1, y: 2030}); await f.titleBox().click(); await wait(400); o.focused = (await state(f)).titles; await snap('fr-open'); const b = f.form.locator('input[name="title[fr_CA]"]'); await b.fill('Numéro spécial'); await b.blur(); o.save = await press(f, 'fr-saved'); o.en = await names(); const iss = sql(app, `select max(issue_id) from issues where journal_id=${J.a.id}`); o.page = await issuePage(c, iss, 'fr-page-en', page, '/en'); o.pageFr = await issuePage(c, iss, 'fr-page-fr', page, '/fr_CA'); await page.goto(u(c, '/fr_CA/manageIssues')); await idle(page); await snap('fr-list-fr'); o.fr = await names(); await page.goto(u(c, '/en/manageIssues')); await idle(page); return o;
                });
                await step('tabs', async () => { const o = {}; for (const [k, m] of [['a', 'mg'], ['p', 'mp'], ['q', 'mq'], ['u', 'mu'], ['v', 'mv']]) { await as(U(m), J[k].path); const nm = k === 'a' ? now : V(1, 2, 2014); const w = await openWin(J[k].path, 'Future Issues', nm); o[k] = {tabs: await w.tabNames(), selected: flat(await w.selectedTab().innerText())}; await snap(`tabs-${k}`); } return o; });
            }
            // ================================================================================ ways
            if (part === 'ways') {
                let C; await step('seed', async () => { C = await journal('a', {users: [person('mg', 'manager')], issues: [{volume: 1, number: 1, year: 2025, datePublished: '2025-03-01', published: true}, {volume: 1, number: 2, year: 2026}]}); return C; }); await as(U('mg'), C.path); const c = C.path; const fut = V(1, 2, 2026);
                const viaMenu = async () => { await page.goto(u(c, '/dashboard/editorial')); await idle(page); await page.getByRole('navigation', {name: 'Site Navigation'}).locator('a[href*="/manageIssues"]').first().click(); await idle(page); const ia = new IssuesAdmin(page, c); await ia.showTab('Future Issues'); const w = await ia.openManagementByName('Future Issues', fut); const f = await w.openData(); await idle(page); await wait(500); return f; };
                await step('volume', async () => ({...await waysOut(viaMenu, ['Close', 'Escape', 'beside', 'tab', 'Cancel', 'reload', 'Back'], 'vol'), db: dbIssues(C.id)}));
                await step('url path', async () => { const o = {}; for (const [way, ans] of [['tab', 'dismiss'], ['Close', 'dismiss'], ['Close', 'accept']]) { const f = await viaMenu(); await f.urlPathBox().click(); await f.urlPathBox().pressSequentially('typed-path'); await f.numberBox().click(); answer = ans; const n0 = dialogs.length; if (way === 'tab') await page.getByRole('tab', {name: 'Table of Contents', exact: true}).click(); else await page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'Close', exact: true}).first().click(); await wait(1000); await idle(page); await snap(`url-${way}-${ans}`); o[`${way} ${ans}`] = {asked: dialogs.slice(n0), open: await isOpen(), path: (await isOpen()) ? await formOf().urlPathBox().inputValue() : null}; answer = 'accept'; if (await isOpen()) await cancel(); } return o; });
                await step('tick box and date', async () => { const o = {}; for (const k of ['box', 'date']) { const f = await viaMenu(); if (k === 'box') await f.showBox('Number').click(); else await f.typeDate('2026-05-05'); answer = 'dismiss'; const n0 = dialogs.length; await page.getByRole('tab', {name: 'Table of Contents', exact: true}).click(); await wait(1000); o[k] = {asked: dialogs.slice(n0), open: await isOpen()}; answer = 'accept'; if (await isOpen()) await cancel(); } return o; });
                for (const [name, tab] of [[fut, 'Future Issues'], [V(1, 1, 2025), 'Back Issues']]) await step(`description ${tab}`, async () => {
                    const o = {}; const id = C.issues[tab === 'Future Issues' ? 1 : 0].id; for (const way of ['tab', 'tab after another box', 'Close', 'Escape', 'beside', 'Cancel', 'reload']) {
                        const f = await openData(c, tab, name); await typeDesc(f, 'An issue about tides.'); await wait(400); if (/another/.test(way)) { await f.numberBox().click(); await wait(500); } answer = 'dismiss'; const n0 = dialogs.length;
                        if (/^tab/.test(way)) await page.getByRole('tab', {name: 'Table of Contents', exact: true}).click(); else if (way === 'Close') await page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'Close', exact: true}).first().click(); else if (way === 'Escape') { await f.volumeBox().click(); await page.keyboard.press('Escape'); } else if (way === 'beside') await page.mouse.click(60, 600); else if (way === 'Cancel') await f.cancelLink().click(); else await page.reload();
                        await wait(1000); await idle(page); await snap(`desc-${tab.split(' ')[0]}-${way.replace(/\W+/g, '-')}`); const x = {asked: dialogs.slice(n0), formShown: await isOpen(), selected: (await page.locator('[role="dialog"] [role="tab"][aria-selected="true"]:visible').allInnerTexts()).map((y) => y.trim()).join()}; answer = 'accept';
                        if (/^tab/.test(way) && !x.formShown) { await page.getByRole('tab', {name: 'Issue Data', exact: true}).click(); await idle(page); await wait(1000); x.onReturn = await formOf().descriptionText().catch((e) => flat(e.message, 100)); } x.stored = dbSet(id, 'description'); o[way] = x; if (await isOpen()) await cancel(); }
                    const g = await openData(c, tab, name); o.reopened = await g.descriptionText(); await cancel(); return o; });
                await step('description with volume', async () => { const f = await openData(c, 'Future Issues', fut); await f.volumeBox().fill('9'); await typeDesc(f, 'Both.'); answer = 'dismiss'; const n0 = dialogs.length; await page.getByRole('tab', {name: 'Table of Contents', exact: true}).click(); await wait(900); const o = {asked: dialogs.slice(n0), open: await isOpen()}; answer = 'accept'; if (await isOpen()) await cancel(); return o; });
            }
            // ================================================================================ desc
            if (part === 'desc') {
                const RAW = '<p><b>Bold</b> then <i>italics</i> and <a href="https://example.org/">link</a><br/>line two</p>'; let C;
                await step('seed', async () => { C = await journal('a', {context: FR, users: [person('mg', 'manager')], issues: [{volume: 1, number: 1, year: 2026, description: RAW}, {volume: 1, number: 2, year: 2026}, {volume: 1, number: 3, year: 2026, description: '<p>Plain text.</p>'}]}); return {C, stored: dbSet(C.issues[0].id, 'description')}; }); await as(U('mg'), C.path); const c = C.path; const D = (i) => dbSet(C.issues[i].id, 'description');
                const html = () => formOf().form.evaluate((form) => [...form.querySelectorAll('textarea[name^="description"]')].map((a) => { const e = window.tinymce?.get(a.id); return {name: a.name, shown: !!(e && e.getContainer() && e.getContainer().getClientRects().length), editor: e ? e.getContent() : null}; }));
                await step('imported, saved untouched', async () => { const o = {stored: D(0), pageBefore: (await issuePage(c, C.issues[0].id, 'imp-before', page)).description}; const f = await openData(c, 'Future Issues', V(1, 1, 2026)); await wait(1200); o.editor = await html(); await snap('imp-data'); const n0 = dialogs.length; o.save = await press(f, 'imp-saved'); o.dialogs = dialogs.slice(n0); o.storedAfter = D(0); o.pageAfter = (await issuePage(c, C.issues[0].id, 'imp-after', page)).description; const g = await openData(c, 'Future Issues', V(1, 1, 2026)); await wait(1000); await press(g, 'imp-saved2'); o.storedTwice = D(0); return o; });
                await step('plain, saved untouched', async () => { const o = {stored: D(2)}; const f = await openData(c, 'Future Issues', V(1, 3, 2026)); await wait(1000); await press(f, 'plain-saved'); o.after = D(2); return o; });
                await step('untouched, tab left', async () => { sql(app, `update issue_settings set setting_value='${RAW}' where issue_id=${C.issues[2].id} and setting_name='description' and locale='en'`); const f = await openData(c, 'Future Issues', V(1, 3, 2026)); await wait(1000); const n0 = dialogs.length; await page.getByRole('tab', {name: 'Table of Contents', exact: true}).click(); await wait(800); const o = {asked: dialogs.slice(n0), stored: D(2)}; return o; });
                await step('typed', async () => {
                    const f = await openData(c, 'Future Issues', V(1, 2, 2026)); await wait(1000); const o = {boxes: await html()}; await typeDesc(f, 'An issue about tides'); for (let i = 0; i < 5; i++) await page.keyboard.press('Shift+ArrowLeft'); await f.form.getByRole('button', {name: /^Bold/}).first().click(); await wait(400); o.afterFocus = await html(); await snap('typed-bold'); o.toolbar = await f.form.locator('.tox-tbtn:visible').evaluateAll((l) => l.map((b) => b.getAttribute('aria-label') || b.title));
                    const fr = f.form.frameLocator('iframe').nth(1).locator('body'); if (await fr.isVisible().catch(() => false)) { await fr.click(); await fr.pressSequentially('Un numéro sur les marées'); o.frenchTyped = true; } await wait(400); o.editor = await html(); await snap('typed-both'); o.save = await press(f, 'typed-saved'); o.stored = D(1); o.page = (await issuePage(c, C.issues[1].id, 'typed-page', page, '/en')).description; o.pageFr = (await issuePage(c, C.issues[1].id, 'typed-page-fr', page, '/fr_CA')).description; await page.goto(u(c, '/en/manageIssues')); await idle(page);
                    const ia = new IssuesAdmin(page, c); await ia.goto('Future Issues'); const d = await ia.openPublish(V(1, 2, 2026)); await d.mailBox().uncheck(); await d.ok(); await wait(1000); await idle(page); o.archive = await archive(c, 'typed-archive', vis.page, '/en'); o.archiveFr = await archive(c, 'typed-archive-fr', vis.page, '/fr_CA'); return o; });
                await step('on Create Issue', async () => { const f = await openCreate(c); await fillIn(f, {v: 2, n: 1, y: 2027, boxes: {Title: false}}); await typeDesc(f, 'Typed at birth'); const o = {save: await press(f, 'create-desc')}; o.stored = dbSet(sql(app, `select max(issue_id) from issues where journal_id=${C.id}`), 'description'); return o; });
                await step('refused save keeps the description', async () => { const f = await openCreate(c); await fillIn(f, {v: 2, n: 2, y: 2027}); await typeDesc(f, 'Kept text'); const o = {refused: await press(f, 'refused-desc')}; await wait(1200); o.editor = await html(); await fillIn(formOf(), {boxes: {Title: false}}); o.save = await press(formOf(), 'refused-desc-saved'); o.stored = dbSet(sql(app, `select max(issue_id) from issues where journal_id=${C.id}`), 'description'); return o; });
            }
            // ================================================================================ cover
            if (part === 'cover') {
                let C; const PNG = FX('profile-image-400.png'); const pub = () => { const d = path.resolve(app.root, 'public/journals', String(C.id)); return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => /cover_issue/.test(f)) : 'no folder'; };
                await step('seed', async () => { C = await journal('a', {context: FR, users: [person('mg', 'manager')], issues: [{volume: 1, number: 1, year: 2026}, {volume: 1, number: 2, year: 2026}, {volume: 1, number: 3, year: 2026}, {volume: 1, number: 4, year: 2025, datePublished: '2025-01-01', published: true}]}); return C; }); await as(U('mg'), C.path); const c = C.path; const cov = (i) => `${dbSet(C.issues[i].id, 'coverImage')} / alt ${dbSet(C.issues[i].id, 'coverImageAltText')}`;
                await step('area', async () => { const f = await openData(c, 'Future Issues', V(1, 1, 2026)); const o = {area: flat(await f.coverArea().innerText()), accept: await f.form.locator('input[type="file"]').getAttribute('accept')}; await cancel(); return o; });
                await step('refused kinds', async () => { const o = {}; for (const [k, file] of [['svg', 'cover.svg'], ['pdf', 'article.pdf'], ['gif', 'x.gif']]) { const f = await openData(c, 'Future Issues', V(1, 1, 2026)); const n0 = dialogs.length; let from = path.isAbsolute(file) ? file : FX(file); if (k === 'gif') { from = outFile('k1-cover.gif'); fs.writeFileSync(from, Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64')); } const up = page.waitForResponse((r) => REQ.uploadCover.test(r.url()), {timeout: 6000}).catch(() => null); await f.form.locator('input[type="file"]').setInputFiles(from); const r = await up; await wait(900); const s = await snap(`kind-${k}`); o[k] = {uploaded: r && r.status(), area: flat(await f.coverArea().innerText()), notices: s.notices, asked: dialogs.slice(n0)}; if (r) o[k].save = await press(f, `kind-${k}-saved`); if (await isOpen()) await cancel(); o[k].db = cov(0); } return o; });
                await step('saved with alternate text', async () => {
                    let f = await openData(c, 'Future Issues', V(1, 1, 2026)); const o = {upload: (await f.uploadCover(PNG)).status()}; await wait(500); o.uploadedArea = flat(await f.coverArea().innerText()); o.beforeSave = {db: cov(0), files: pub()}; await snap('png-uploaded'); o.save = await press(f, 'png-saved'); o.db = cov(0); o.files = pub();
                    f = await openData(c, 'Future Issues', V(1, 1, 2026)); o.reopened = await state(f); o.area = flat(await f.coverArea().innerText()); o.ax = await axNames(page); await snap('png-reopened'); await f.altTextBox().fill('A tide pool'); await f.altTextBox().blur(); o.altSave = await press(f, 'alt-saved'); o.dbAlt = cov(0); f = await openData(c, 'Future Issues', V(1, 1, 2026)); o.altReopened = (await state(f)).alt; await cancel(); return o; });
                await step('French', async () => { const o = {}; await page.goto(u(c, '/fr_CA/manageIssues')); await idle(page); await page.locator('main tr.gridRow a:visible', {hasText: V(1, 1, 2026)}).first().click(); await page.locator('[role="dialog"]:visible [role="tab"]').nth(1).waitFor({timeout: T}); await idle(page); await page.locator('[role="dialog"]:visible [role="tab"]').nth(1).click(); await page.locator('form#issueForm:visible input[name="volume"]').waitFor({timeout: T}); await idle(page); await wait(500); const s = await snap('fr-data'); o.state = await state(formOf()).catch((e) => flat(e.message, 200)); o.text = flat(s.text.dialog, 700); o.page = await issuePage(c, C.issues[0].id, 'fr-page', page, '/fr_CA'); await page.goto(u(c, '/en/manageIssues')); await idle(page); return o; });
                await step('stored cover through a refused save', async () => { const o = {before: cov(0)}; let f = await openData(c, 'Future Issues', V(1, 1, 2026)); await fillIn(f, {v: 'abc'}); o.refused = await press(f, 'keep-refused'); await fillIn(formOf(), {v: 1}); o.saved = await press(formOf(), 'keep-saved'); o.after = cov(0); f = await openData(c, 'Future Issues', V(1, 1, 2026)); o.reopened = await state(f); await snap('keep-reopened'); await cancel(); o.page = (await issuePage(c, C.issues[0].id, 'keep-page', page)).cover; return o; });
                await step('stored cover through a server-side date refusal', async () => { const o = {}; let f = await openData(c, 'Back Issues', V(1, 4, 2025)); await f.uploadCover(PNG); await press(f, 'keep2-up'); f = await openData(c, 'Back Issues', V(1, 4, 2025)); await f.altTextBox().fill('Published cover'); await press(f, 'keep2-alt'); o.before = cov(3); o.pageBefore = (await issuePage(c, C.issues[3].id, 'keep2-page0')).cover; f = await openData(c, 'Back Issues', V(1, 4, 2025)); await fillIn(f, {date: ''}); o.refused = await press(f, 'keep2-refused'); await fillIn(formOf(), {date: '2025-01-01'}); o.saved = await press(formOf(), 'keep2-saved'); o.after = cov(3); o.pageAfter = (await issuePage(c, C.issues[3].id, 'keep2-page1')).cover; o.archive = await archive(c, 'keep2-archive'); return o; });
                await step('new cover through a refused save', async () => { const f = await openCreate(c); await fillIn(f, {v: 6, n: 1, y: 2028}); const o = {upload: (await f.uploadCover(PNG)).status()}; await wait(400); o.area = flat(await f.coverArea().innerText()); o.refused = await press(f, 'lost-refused'); o.areaAfter = flat(await formOf().coverArea().innerText()); await fillIn(formOf(), {boxes: {Title: false}}); o.saved = await press(formOf(), 'lost-saved'); const id = sql(app, `select max(issue_id) from issues where journal_id=${C.id}`); o.db = `${id}: ${dbSet(id, 'coverImage')}`; const g = await openData(c, 'Future Issues', V(6, 1, 2028)); o.reopened = (await state(g)).img; await snap('lost-reopened'); await cancel(); return o; });
                await step('replaced and dropped', async () => {
                    const o = {}; let f = await openData(c, 'Future Issues', V(1, 1, 2026)); await f.uploadCover(FX('figure.png')); await wait(400); o.save = await press(f, 'replaced'); o.db = cov(0);
                    f = await openData(c, 'Future Issues', V(1, 2, 2026)); await f.coverArea().scrollIntoViewIfNeeded(); const zone = f.coverArea().locator('.pkpUploaderDropZone, .pkp_uploader_drop_zone, [id$="-pkpUploaderDropZone"], [class*="drop"]').first(); o.zone = await zone.evaluate((e) => `${e.tagName}#${e.id}.${e.className}`).catch(() => null); const b = await (o.zone ? zone : f.coverArea()).boundingBox(); const at0 = {x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2)}; const cdp = await page.context().newCDPSession(page); const data = {items: [], files: [PNG], dragOperationsMask: 1}; const up = page.waitForResponse((r) => REQ.uploadCover.test(r.url()), {timeout: 8000}).catch(() => null); for (const type of ['dragEnter', 'dragOver', 'drop']) await cdp.send('Input.dispatchDragEvent', {type, ...at0, data}); const r = await up; await wait(700); o.dropped = {status: r && r.status(), area: flat(await f.coverArea().innerText())}; await snap('dropped'); o.dropSave = await press(f, 'dropped-saved'); o.dropDb = cov(1); return o; });
                await step('delete', async () => { const o = {}; let f = await openData(c, 'Future Issues', V(1, 1, 2026)); await f.altTextBox().fill('To go'); await press(f, 'del-alt'); o.before = cov(0); f = await openData(c, 'Future Issues', V(1, 1, 2026)); await f.coverDeleteLink().click(); const q = page.getByRole('dialog').filter({hasText: TEXT.confirmDelete}).last(); await q.waitFor({timeout: T}); await wait(400); const s = await snap('del-question'); o.question = flat(s.text.dialog); await q.getByRole('button', {name: 'Cancel', exact: true}).click(); await wait(800); o.cancelled = cov(0);
                    await f.coverDeleteLink().click(); await q.waitFor({timeout: T}); const r = page.waitForResponse((x) => REQ.deleteCover.test(x.url())); await q.getByRole('button', {name: 'OK', exact: true}).click(); o.status = (await r).status(); await idle(page); await wait(900); const s2 = await snap('del-done'); o.notices = s2.notices; o.windowOpen = await isOpen(); o.formAtOnce = o.windowOpen ? await state(formOf()) : null; o.deleteAtOnce = o.windowOpen ? await formOf().coverDeleteLink().count() : null; o.db = cov(0); o.files = pub(); if (o.windowOpen) { o.saveAfter = await press(formOf(), 'del-save-after'); o.dbAfterSave = cov(0); if (await isOpen()) await cancel(); } f = await openData(c, 'Future Issues', V(1, 1, 2026)); o.reopened = await state(f); await cancel(); o.page = (await issuePage(c, C.issues[0].id, 'del-page', page)).cover; return o; });
            }
            // ================================================================================ url
            if (part === 'url') {
                const J = {}; await step('seed', async () => { const issues = [{volume: 1, number: 1, year: 2026}, {volume: 1, number: 2, year: 2026}]; J.a = await journal('a', {users: [person('mg', 'manager')], issues}); J.b = await journal('b', {users: [person('mb', 'manager')], issues}); return J; }); await as(U('mg'), J.a.path); const c = J.a.path; const one = V(1, 1, 2026), two = V(1, 2, 2026);
                await step('refused', async () => { const o = {}; let f = await openData(c, 'Future Issues', one); await fillIn(f, {path: 'spring-2026'}); o.first = await press(f, 'first'); for (const [k, v] of Object.entries({digits: '123', used: 'spring-2026', space: 'a b', accent: 'é1', slash: 'a/b', dots: 'a..b', lead: '-ab', trail: 'ab-', underscoreEnd: 'ab_', mixed: 'a-b_c.d', upper: 'Spring-2026'})) { f = await openData(c, 'Future Issues', two); await fillIn(f, {path: v}); const r = await press(f, `path-${k}`); o[k] = {typed: v, closed: r.closed, notices: r.notices, errors: r.errors, db: dbIssues(J.a.id)[1]}; if (!r.closed) await cancel(); } return o; });
                await step('addresses', async () => { const o = {}; const id = J.a.issues[0].id; o.byPath = await at(page, c, '/issue/view/spring-2026', 'by-path'); o.byNumber = await at(page, c, `/issue/view/${id}`, 'by-number'); const ia = new IssuesAdmin(page, c); await ia.goto('Future Issues'); const p = await ia.openInNewTab('Future Issues', one, 'Preview'); o.preview = rel(p.url()); await p.close(); await ia.goto('Future Issues'); const d = await ia.openPublish(one); await d.mailBox().uncheck(); await d.ok(); await wait(1000); await idle(page); o.visitorPath = await at(vis.page, c, '/issue/view/spring-2026', 'visitor-path'); o.visitorNumber = await at(vis.page, c, `/issue/view/${id}`, 'visitor-number'); o.current = await at(vis.page, c, '/issue/current', 'visitor-current'); await vis.page.goto(u(c, '/issue/archive')); o.archiveLink = rel(await vis.page.locator('.obj_issue_summary a.title').first().getAttribute('href')); return o; });
                await step('changed and emptied', async () => { const o = {}; let f = await openData(c, 'Back Issues', one); await fillIn(f, {path: 'autumn'}); await press(f, 'path-changed'); o.old = await at(vis.page, c, '/issue/view/spring-2026', 'old-path'); o.new = await at(vis.page, c, '/issue/view/autumn', 'new-path'); f = await openData(c, 'Back Issues', one); await f.urlPathBox().fill(''); await f.urlPathBox().blur(); await press(f, 'path-emptied'); o.emptied = await at(vis.page, c, '/issue/view/autumn', 'emptied-path'); o.number = await at(vis.page, c, `/issue/view/${J.a.issues[0].id}`, 'emptied-number'); return o; });
                await step('another journal', async () => { await as(U('mb'), J.b.path); let f = await openData(J.b.path, 'Future Issues', one); await fillIn(f, {path: 'spring-2026'}); const o = {b: await press(f, 'other-b')}; await as(U('mg'), c); f = await openData(c, 'Future Issues', two); await fillIn(f, {path: 'spring-2026'}); o.a = await press(f, 'other-a'); return o; });
            }
            // ================================================================================ newj
            if (part === 'newj') {
                const c = t; const {HostedJournalsPage} = require(path.join(pages, 'HostedJournalsPages.js')); let id;
                await step('create journal', async () => { await as('admin', 'index'); const h = new HostedJournalsPage(page, {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'}); await h.goto(); const f = await h.openCreate(); await f.type(f.title(), `Made ${c}`); await f.type(f.initials(), 'MFK'); await f.type(f.path, c); await f.country.selectOption('CA'); await f.type(f.contactName, 'Mia Made'); await f.type(f.contactEmail, `${c}@mail.test`); await f.languageBox('en').check(); await f.primaryChoice('en').check(); const r = await f.pressSave(); await idle(page); await wait(1500); paths.push(c); id = sql(app, `select journal_id from journals where path='${c}'`); return {status: r.status(), id}; });
                const make = async (n, l) => { const f = await openCreate(c); const ticked = (await state(f)).ticked; await fillIn(f, {v: 1, n, y: 2026, boxes: {Title: false}}); const r = await press(f, l); return {ticked, status: r.status, closed: r.closed, db: dbIssues(id).slice(-1)}; };
                const tabsOf = async (n, l) => { const w = await openWin(c, 'Future Issues', V(1, n, 2026)); const o = {tabs: await w.tabNames()}; if (o.tabs.includes('Access')) { await w.openTab('Access'); const f = page.locator('form#issueAccessForm'); await f.locator('select').waitFor({timeout: T}); await idle(page); const s = await snap(`${l}-access`); o.text = flat(s.text.dialog, 500); o.status = await f.locator('select[name="accessStatus"]').evaluate((e) => [...e.options].map((x) => `${x.selected ? '*' : ''}${x.text}`)); o.date = await f.locator('input[name^="openAccessDate"]:visible').evaluateAll((e) => e.map((x) => `${x.name}=${x.value}`)); o.boxes = (await f.locator('label, legend, .required').allInnerTexts()).map((x) => flat(x)).filter(Boolean); o.buttons = (await f.locator('button:visible, a.cancelButton:visible').allInnerTexts()).map((x) => flat(x)); } else await snap(`${l}-window`); return o; };
                await step('first screens', async () => ({lists: await lists(c, 'new')}));
                await step('no choice made', async () => ({made: await make(1, 'nochoice-made'), tabs: await tabsOf(1, 'nochoice')}));
                await step('open access chosen', async () => ({set: await setMode(c, MODE.open, 'mode-open'), made: await make(2, 'open-made'), tabs: await tabsOf(2, 'open')}));
                await step('not online', async () => ({set: await setMode(c, MODE.none, 'mode-none'), made: await make(3, 'none-made'), tabs: await tabsOf(3, 'none')}));
                await step('subscriptions', async () => { const o = {set: await setMode(c, MODE.sub, 'mode-sub'), made: await make(4, 'sub-made')}; for (const n of [1, 2, 3, 4]) o[`issue ${n}`] = await tabsOf(n, `sub-${n}`); return o; });
                await step('access saved', async () => {
                    const o = {}; const f = page.locator('form#issueAccessForm'); const openA = async (n) => { const w = await openWin(c, 'Future Issues', V(1, n, 2026)); await w.openTab('Access'); await f.locator('select').waitFor({timeout: T}); await idle(page); await wait(400); }; const col = async (n) => { const w = await openWin(c, 'Future Issues', V(1, n, 2026)); return (await w.tocColumns().allInnerTexts()).map((x) => x.trim()).filter(Boolean); };
                    const saveA = async (l) => { const r = page.waitForResponse((x) => REQ.saveAccess.test(x.url())); await f.getByRole('button', {name: 'Save', exact: true}).click(); const s = (await r).status(); await idle(page); await wait(900); const z = await snap(l); return {status: s, notices: z.notices, closed: !(await f.isVisible().catch(() => false)), db: dbIssues(id)[3], date: sql(app, `select open_access_date from issues where journal_id=${id} order by issue_id`).split('\n')[3]}; };
                    o.columnBefore = await col(4); await openA(4); await f.locator('select[name="accessStatus"]').selectOption({label: 'Open access'}); o.open = await saveA('access-open'); o.columnOpen = await col(4); await openA(4); await f.locator('select[name="accessStatus"]').selectOption({label: 'Subscription'}); const d = f.locator('input[name="openAccessDate-removed"]'); await d.click(); await d.pressSequentially('2027-06-01'); await page.keyboard.press('Tab'); o.sub = await saveA('access-sub'); await openA(4); o.reopened = {status: await f.locator('select').evaluate((e) => e.options[e.selectedIndex].text), date: await d.inputValue()};
                    for (const [k, way] of [['Close', 'Close'], ['Cancel', 'Cancel']]) { await openA(4); await f.locator('select[name="accessStatus"]').selectOption({label: 'Open access'}); answer = 'dismiss'; const n0 = dialogs.length; if (way === 'Close') await page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'Close', exact: true}).first().click(); else await f.getByRole('link', {name: 'Cancel', exact: true}).click(); await wait(900); o[`leave ${k}`] = {asked: dialogs.slice(n0), open: await f.isVisible().catch(() => false)}; answer = 'accept'; } o.dbEnd = dbIssues(id)[3]; return o;
                });
                await step('back to open access', async () => ({set: await setMode(c, MODE.open, 'mode-open2'), tabs: await tabsOf(4, 'open2')}));
            }
            // ================================================================================ items
            if (part === 'items') {
                let C; const S = {}; const i1 = V(1, 1, 2025), i2 = V(1, 2, 2026), i3 = V(1, 3, 2027);
                await step('seed', async () => {
                    C = await journal('a', {sections: SECTIONS, users: [person('mg', 'manager'), person('au', 'author')], issues: [{volume: 1, number: 1, year: 2025, datePublished: '2025-03-01', published: true}, {volume: 1, number: 2, year: 2026}, {volume: 1, number: 3, year: 2027}]});
                    S.pub = await sub(C, 'p', 'Published one', into(1, 1, 2025, {section: 'ART'})); S.art = await sub(C, 'a', 'Scheduled article', into(1, 2, 2026, {section: 'ART'})); S.rev = await sub(C, 'r', 'Scheduled review', into(1, 2, 2026, {section: 'REV'})); S.never = await sub(C, 'n', 'Never scheduled', {...PROD, section: 'ART'}); S.decl = await sub(C, 'd', 'To be declined', into(1, 2, 2026, {section: 'ART'})); return {C, S};
                }); await as(U('mg'), C.path); const c = C.path;
                const read = async (l) => { const o = {}; for (const [n, tab] of [[i1, 'Back Issues'], [i2, 'Future Issues'], [i3, 'Future Issues']]) { const ia = new IssuesAdmin(page, c); await ia.goto(tab); const x = {items: flat(await ia.items(tab, n).innerText())}; const w = await openWin(c, tab, n); x.toc = await w.tocOutline(); if (!x.toc.length) x.toc = (await w.tocNoItems().isVisible()) ? 'No Items' : []; await snap(`${l}-${n.replace(/\W+/g, '-')}`); o[n] = x; } o.db = Object.fromEntries(Object.entries(S).map(([k, id]) => [k, dbArt(id)])); return o; };
                await step('start', () => read('start'));
                await step('assigned, never scheduled', async () => { const w = wfp(c); await w.gotoEditorial(S.never); await w.openIssuePage(); await w.assignIssueOnPage('Assign to Issue', i3); await idle(page); await wait(600); await snap('assigned'); return read('assigned'); });
                await step('declined', async () => {
                    let w = wfp(c); await w.gotoEditorial(S.decl); await w.openIssuePage(); const d = await w.openTakeBackDialog('Unschedule'); await w.confirmTakeBack(d, 'Unschedule'); await idle(page); await wait(600); const o = {unscheduled: await read('unscheduled')};
                    for (const [st, b] of [['Copyediting', 'Cancel Copyediting'], ['Submission', 'Decline Submission']]) { w = wfp(c); await w.gotoEditorial(S.decl); await w.menuLink(st).first().click(); await idle(page); await wait(700); await page.locator('[data-cy="workflow-action-items"]').getByRole('button', {name: b, exact: true}).first().click(); await page.waitForURL(/decision\/record/, {timeout: T}); await idle(page); const dp = new DecisionPage(page); for (let i = 0; i < 6; i++) { await dp.awaitComposerLoaded(); await wait(600); if (await dp.recordButton.isVisible().catch(() => false)) break; const skip = page.getByRole('button', {name: 'Skip this email', exact: true}); if (await skip.isVisible().catch(() => false)) await skip.click(); else await dp.continueButton.click(); } await dp.recordButton.click(); await wait(2500); await snap(`declined-${st}`); } o.declined = await read('declined'); return o; });
                await step('moved into the published issue', async () => { const w = wfp(c); for (const k of ['art', 'rev']) { await w.gotoEditorial(S[k]); await w.openIssuePage(); await w.assignIssueOnPage('Change Issue', i1); await idle(page); await wait(600); await snap(`moved-${k}`); } const o = await read('moved'); o.reader = await at(vis.page, c, `/issue/view/${C.issues[0].id}`, 'moved-page'); return o; });
                await step('new version given another issue', async () => { const w = wfp(c); await w.gotoEditorial(S.pub); await w.openIssuePage(); await w.createNewVersion(); await idle(page); await wait(1500); await w.gotoEditorial(S.pub); await w.openIssuePage(); await w.expectVersion(2); await w.assignIssueOnPage('Change Issue', i3); await idle(page); await wait(600); await snap('version2'); const o = {unpublished: await read('v2-unpublished')}; return o; });
                await step('that version published', async () => { const w = wfp(c); await w.gotoEditorial(S.pub); await w.openIssuePage(); await right(w).click(); await confirmPublish(w); await snap('version2-published'); return read('v2-published'); });
            }
        } finally {
            fact('dialogs', dialogs);
            fact('serverLog', paths.map((c) => slog.since(mark0, {only: `/${c}/`})));
            if (paths.length) note(`K1 [${app.name}] ${RUN} ${part}: scratch journals ${paths.join(', ')}`);
            for (const b of [mgr, vis]) await b.close().catch(() => {});
        }
    }
    await give();
}).finally(() => give());
