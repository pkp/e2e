// U50 on stable-3_5_0, claim check chunk K5: issue galleys, and what readers see (spec lines/stable-3_5_0/docs/specs/U50-issues.md:
// Fields, the "Issue Galleys" tab and window, the issue's page, the archive's summary; Rules 14, 14a, 15, 21, 22, 24 to 28; Side
// effects, "Statistics" and the closing bullet; Settings 3, 5, 6; Cross-feature; register A7 A11 A13 A24 A25 A27, retired A14;
// td9 td13 td14 td15 td17 td19 td24 td33 td34 td37 td38; block K4-12 of cc-K4.md).
//
// One script, no state file: every part seeds its own scratch journals (tag prefix u50k5<part>). PART= one or more of (comma
// separated; default all but `ctl` on OJS; on OMP and OPS only `ctl` runs):
//   gal     Rules 14, 14a, 15: the tab, both windows, refusals, replacing, ordering, deleting; as each manager-level role
//   ways    the galley window's ways out, caret in the box and out of it; "Order" left unfinished
//   lang    A11: a galley in a language later turned off for forms, then for the interface; K4-12's label on the issue's page
//   page    Fields, the issue's page and the archive's summary; Rules 21, 22, 26 (td33, td34); every role on an unpublished issue
//   ids     A24, A25, td19: "URN:" and "DOI:" lines holding & ' < "
//   names   A27: names with angle brackets on the page, the tab, the archive, the PDF reader
//   arch    Rules 24, 25, 25a, A13, Settings 6
//   set     Settings 3 and 5, the Lens plugin; pressed on the settings screens
//   newj    the defaults of Settings 3, 5, 6 on a journal made on "Create Journal"; its first issue and galley
//   site    Rule 27, Rule 24 with no issue
//   stats   Statistics
//   silent  "Nothing else sends email", with a publish that mails as the control
//   ctl     OMP, OPS (and OJS as the positive control): a scratch context each, else read-only on publicknowledge
// The script takes the app's shared lock itself and gives it up between screens every HOLD seconds, so it is NOT wrapped in
// bin/app-lock.sh. Each part twice, PROBE_RUN=s1 then s2 (s3 where a
// step was mended in between):
//   PART=gal PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U50-stable-3_5_0 PROBE_AGENT=ccK5 \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U50-stable-3_5_0/K5/k5.js      (ctl: all three apps)
// Facts: k5-facts-<part>-<run>-<app>.json; each screen k5-<part>-<label>-<run>-<app>.json / .png.
// Database and disk reads are evidence only. No assertions: the script records, the reader judges.
const fs = require('fs');
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {launch, signIn, signOut, shot, record, loc, note, idle, tag, sql, drainJobs, serverLog, usageLog, users} = kit;

const ROOT = path.resolve(__dirname, '../../../../../../..');
const HOLD = 150;
const T = 45_000;
const ALL = ['gal', 'ways', 'lang', 'page', 'ids', 'names', 'arch', 'set', 'newj', 'site', 'stats', 'silent'];
const RUN = process.env.PROBE_RUN || 's1';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 900) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+(\/index\.php)?/, '');
const V = (v, n, y) => `Vol. ${v} No. ${n} (${y})`;
const PUB = /^\s*(Schedule For Publication|Publish)\s*$/;
const FX = (f) => path.join(ROOT, 'apps/ojs/playwright/fixtures/files', f);

let holder = null, heldSince = 0, appName = null;
const take = () => new Promise((resolve, reject) => {
    if (holder) return resolve();
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
async function screen(p) { const s = await kit.screen(p); if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } return s; }

/** What a reader page offers, read in the page (issue page, archive, home, site home, PDF reader). */
const PARTS = () => {
    const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const q = (sel, r = document) => r.querySelector(sel); const qa = (sel, r = document) => [...r.querySelectorAll(sel)];
    const vis = (e) => e && e.getClientRects().length > 0; const href = (a) => (a.getAttribute('href') || '').replace(/^https?:\/\/127[^/]*(\/index\.php)?/, '');
    const out = {title: document.title, h1: qa('h1').filter(vis).map((e) => f(e.innerText))};
    const bc = q('.cmp_breadcrumbs'); if (bc) out.breadcrumb = {text: f(bc.innerText), links: qa('a', bc).map((a) => `${f(a.innerText)} -> ${href(a)}`)};
    const toc = (t) => ({
        topBlocks: [...t.children].map((e) => e.className), headingBlocks: qa('.heading > *', t).map((e) => e.className), notices: qa('.cmp_notification', t).map((e) => f(e.innerText)),
        cover: qa('.heading .cover img', t).map((i) => ({alt: f(i.getAttribute('alt')), linked: !!i.closest('a'), loaded: i.naturalWidth > 0})), description: f(q('.heading .description', t)?.innerText),
        pubIds: qa('.heading .pub_id', t).map((e) => ({text: f(e.innerText), href: q('a', e)?.getAttribute('href')})), published: f(q('.heading .published', t)?.innerText),
        fullIssue: q('.galleys', t) ? {heading: f(q('.galleys h2, .galleys h3', t)?.innerText), links: qa('.galleys a', t).map((a) => `${f(a.innerText)} -> ${href(a)} [${a.className}]`)} : null,
        sections: qa('.sections > .section', t).filter((s) => s.children.length).map((s) => ({heading: f(q(':scope > h2, :scope > h3, :scope > h4', s)?.innerText) || null, articles: qa('.obj_article_summary .title', s).map((x) => f(x.innerText))}))});
    if (q('.obj_issue_toc')) out.toc = toc(q('.obj_issue_toc'));
    const arch = qa('.obj_issue_summary'); if (arch.length) out.archive = arch.map((s) => ({order: [...s.children].map((e) => e.className || e.tagName), cover: q('a.cover', s) ? {to: href(q('a.cover', s)), alt: q('.cover img', s).getAttribute('alt')} : null, title: f(q('a.title', s)?.innerText), to: href(q('a.title', s)), series: f(q('.series', s)?.innerText) || null, desc: f(q('.description', s)?.innerText) || null}));
    const pag = q('.cmp_pagination'); if (pag) out.pagination = {text: f(pag.innerText), links: qa('a', pag).map((a) => `${f(a.innerText)} -> ${href(a)}`)};
    const cur = q('.current_issue'); if (cur) out.homeCurrent = {children: [...cur.children].map((e) => `${e.tagName}.${e.className}: ${f(e.innerText).slice(0, 60)}`), viewAll: qa('a.read_more', cur).map((a) => `${f(a.innerText)} -> ${href(a)}`)};
    const nav = q('.pkp_navigation_primary'); if (nav) out.nav = qa(':scope > li > a, :scope > li > button', nav).map((a) => f(a.innerText));
    const hv = q('.header_view'); if (hv) out.reader = {links: qa('a', hv).map((a) => `${a.className}: ${f(a.innerText)} | hidden: ${f(q('.pkp_screen_reader', a)?.innerText)} -> ${href(a)}`), iframe: !!q('iframe')};
    out.main = f((q('.pkp_structure_main') || document.body).innerText).slice(0, 500);
    return out;
};

kit.forEachApp(async (app) => {
    appName = app.name; await take();
    const isOJS = app.name === 'ojs';
    const pages = path.join(ROOT, 'lines/stable-3_5_0/shared/playwright/pages');
    const {IssuesAdmin, IssueWindow, ISSUES_TEXT: TEXT, ISSUES_REQUEST: REQ} = require(path.join(pages, 'IssuesPages.js'));
    const {WebsitePluginsPage} = require(path.join(pages, 'PluginsPages.js'));
    const {PublishScreen} = isOJS ? require(path.join(ROOT, 'lines/stable-3_5_0/apps/ojs/playwright/pages/PublishSchedulePages.js')) : {};
    const slog = serverLog(app); const mark0 = slog.mark();

    for (const part of isOJS ? (process.env.PART ? process.env.PART.split(',') : ALL) : ['ctl']) {
        if (!isOJS && process.env.PART && !process.env.PART.split(',').includes('ctl')) return;
        const mgr = await launch(app); const vis = await launch(app);
        const page = mgr.page; const facts = {}; const dialogs = []; const paths = []; let answer = 'accept';
        const fact = (k, v) => { facts[k] = v; record(`k5-facts-${part}`, facts); console.log(`[k5 ${RUN} ${app.name} ${part}] ${k}`, JSON.stringify(v).slice(0, 600)); };
        page.on('dialog', async (d) => { dialogs.push({type: d.type(), message: d.message(), answer}); await (answer === 'accept' || d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}); });
        const u = (c, p) => app.url(`/index.php/${c}${p}`);
        async function snap(name, p = page) { let s; try { s = await screen(p); } catch (e) { s = {url: p.url(), screenError: flat(e.message, 300)}; } record(`k5-${part}-${name}`, s); await shot(p, `k5-${part}-${name}`).catch(() => {}); return s; }
        async function step(name, fn) {
            const t0 = Date.now(); const m = slog.mark();
            try { const r = await fn(); if (r !== undefined) fact(name, r); } catch (e) { fact(`${name} FAILED`, flat(e.stack || e.message, 900)); await snap(`err-${name}`.replace(/\W+/g, '-')); }
            const lines = paths.flatMap((c) => slog.since(m, {only: `/${c}/`})).filter((l) => !/latest version info/.test(l)); if (lines.length) fact(`${name} serverLog`, [...new Set(lines)].map((l) => flat(l, 400)).slice(0, 8));
            console.log(`[k5 ${part}] ${name}: ${Math.round((Date.now() - t0) / 1000)} s`);
        }
        const who = new Map();
        async function as(user, c, p = page) { const k = user ? `${user}@${c}` : null; if ((who.get(p) || null) === k) return; if (user) await signIn(p, user, {contextPath: c}); else await signOut(p); await idle(p); who.set(p, k); }

        // ---------------------------------------------------------------- the reader side
        /** Open an address, follow what it does, record the screen and its parts. */
        async function land(address, label, p = vis.page, {picture = true} = {}) {
            const chain = []; const on = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === p.mainFrame()) chain.push(`${r.status()} ${rel(r.url())}`); } catch (e) { /* none */ } };
            p.on('response', on); const r = await p.goto(address.startsWith('http') ? address : app.url(`/index.php${address}`)).catch((e) => ({err: flat(e.message, 200)})); await idle(p).catch(() => {}); p.off('response', on);
            const parts = await p.evaluate(PARTS).catch((e) => ({err: flat(e.message, 200)})); let s; try { s = await screen(p); } catch (e) { s = {screenError: flat(e.message, 200)}; }
            const o = {status: r && r.status ? r.status() : r && r.err, at: rel(p.url()), chain, ...parts}; record(`k5-${part}-${label}`, {...s, land: o}); if (picture) await shot(p, `k5-${part}-${label}`).catch(() => {}); return o;
        }
        const brief = (o) => ({status: o.status, at: o.at, title: o.title, h1: o.h1, breadcrumb: o.breadcrumb && o.breadcrumb.text, notices: o.toc && o.toc.notices, main: flat(o.main, 160)});
        /** Press a "Full Issue" link by its label; what comes: a reader, a download, another page. */
        async function press(issue, label, name, p = vis.page) {
            await p.goto(app.url(`/index.php${issue}`)); await idle(p); const link = p.locator('.obj_issue_toc .galleys a').filter({hasText: label}).first(); const heads = [];
            const on = (r) => { if (/issue\/(download|view)/.test(r.url())) heads.push(`${r.status()} ${rel(r.url())} ${r.headers()['content-type'] || ''} ${r.headers()['content-disposition'] || ''}`); };
            p.on('response', on); const dl = p.waitForEvent('download', {timeout: 6000}).catch(() => null); const m = slog.mark(); await link.click(); const d = await dl; await idle(p).catch(() => {}); await wait(600); p.off('response', on);
            const parts = await p.evaluate(PARTS).catch(() => ({})); await snap(name, p);
            return {download: d ? d.suggestedFilename() : null, at: rel(p.url()), title: parts.title, reader: parts.reader, h1: parts.h1, responses: heads, log: slog.since(m).filter((l) => /Lens|Pdf|handle the hook|rror/.test(l) && !/latest version/.test(l)).map((l) => flat(l, 300))};
        }
        /** The names a screen reader gets for the links under "Full Issue". */
        const linkNames = async (p) => { const a = await p.locator('.obj_issue_toc .galleys').first().ariaSnapshot().catch(() => null); return a; };

        // ---------------------------------------------------------------- the Issues page
        /** The "Issue Management" window of an issue, found whatever its title makes of "&" and "<" (A28). */
        async function manage(ia, tab, name) { await ia.issueRow(tab, name).getByRole('link', {name, exact: true}).click(); const w = new IssueWindow(page, page.getByRole('dialog', {name: /^Issue Management/})); await w.expectOpen(); return w; }
        async function galleys(c, tab, name, l) { const ia = new IssuesAdmin(page, c); await page.goto(u(c, '/en/manageIssues')); await idle(page); await ia.showTab(tab); const w = await manage(ia, tab, name); await w.openTab('Issue Galleys'); await idle(page); await wait(400); if (l) await snap(l); return w; }
        const readGrid = async (w) => { const g = w.galleyGrid(); return {columns: (await g.locator('thead th').allInnerTexts()).map((x) => flat(x)), rows: await g.locator('tr.gridRow:visible').evaluateAll((e) => e.map((r) => [...r.querySelectorAll(':scope > td')].map((x) => (x.innerText || '').replace(/\s+/g, ' ').trim()).join(' | '))), says: (await g.locator('tbody.empty:visible').allInnerTexts()).map((x) => flat(x)).filter(Boolean), create: await w.createGalleyLink().isVisible(), order: await g.locator('.pkp_linkaction_orderItems:visible').count()}; };
        const outline = (g) => g.dialog.evaluate((d) => {
            const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const form = [...d.querySelectorAll('form')].pop(); const seen = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
            return {title: f(d.querySelector('h1, h2, .pkp-modal-title')?.innerText), order: [...form.querySelectorAll('label, .label, legend, input:not([type=hidden]), select, button, a')].filter(seen).map((e) => e.tagName === 'INPUT' ? `[${e.type} ${e.name || e.id}=${e.value}]` : e.tagName === 'SELECT' ? `[select ${[...e.options].map((o) => (o.selected ? '*' : '') + o.text).join(', ')}]` : `${e.tagName === 'A' || e.tagName === 'BUTTON' ? `<${e.tagName.toLowerCase()}> ` : ''}${f(e.innerText)}`).filter((x) => x.trim()),
                errors: [...form.querySelectorAll('label.error, .error')].filter(seen).map((e) => f(e.innerText)).filter(Boolean)};
        });
        const save = async (g, l) => {
            const a = page.waitForResponse((r) => REQ.galleySave.test(r.url()) && r.request().method() === 'POST', {timeout: 6000}).catch(() => null); await g.saveButton().click(); const r = await a; await wait(900); await idle(page); const s = await snap(l);
            const open = await g.dialog.isVisible().catch(() => false); if (!open) await wait(500);
            return {status: r ? r.status() : 'nothing sent', stillOpen: open, notices: s.notices, marked: open ? (await outline(g)).errors : null};
        };
        const dbGal = (id) => sql(app, `select g.galley_id, g.label, g.locale, g.seq, coalesce(g.url_path,'-'), f.file_name, f.original_file_name from issue_galleys g left join issue_files f on f.file_id=g.file_id where g.issue_id=${id} order by g.seq, g.galley_id`).split('\n').filter(Boolean);
        const filesDir = (() => { const c = fs.readFileSync(path.isAbsolute(app.configFile) ? app.configFile : path.join(ROOT, app.configFile), 'utf8'); return (c.match(/^files_dir\s*=\s*"?([^"\n]+?)"?\s*$/m) || [])[1]; })();
        const disk = (jid, iid) => { const d = path.join(filesDir, 'journals', String(jid), 'issues', String(iid), 'public'); return fs.existsSync(d) ? fs.readdirSync(d).sort() : 'no folder'; };
        const issueRowsNow = async (c, tab) => { const ia = new IssuesAdmin(page, c); await ia.goto(tab); await idle(page); return (await ia.names(tab).allInnerTexts()).map((x) => flat(x)); };
        async function publish(c, name, {mail = false, label = 'publish', urn = true} = {}) { const ia = new IssuesAdmin(page, c); await ia.goto('Future Issues'); const w = await ia.openPublish(name); const s = await snap(`${label}-window`); if (!mail) await w.mailBox().uncheck(); const since = new Date(); await w.ok(); await wait(1000); await idle(page); void urn; return {window: flat(s.text.dialog, 300), since}; }
        async function question(c, tab, name, link, text, req, label) { const ia = new IssuesAdmin(page, c); await ia.goto(tab); const d = await ia.openQuestion(tab, name, link, text); await snap(`${label}-question`); const r = await ia.answer(d, 'OK', req); return r && r.status ? r.status() : null; }
        /** "Issue Data" of an issue: what `fn` does with its form, then "Save". */
        async function data(c, tab, name, fn, label) { const ia = new IssuesAdmin(page, c); await ia.goto(tab); const w = await ia.openManagementByName(tab, name); const f = await w.openData(); await fn(f); await snap(label); const r = await f.save(); await idle(page); await wait(700); return {status: r.status(), notices: (await screen(page)).notices}; }
        async function createIssue(c, {v, n, y, title}, label) { const ia = new IssuesAdmin(page, c); await ia.goto('Future Issues'); const {form} = await ia.openCreate(); await form.volumeBox().fill(String(v)); await form.numberBox().fill(String(n)); await form.yearBox().fill(String(y)); if (title) await form.titleBox().fill(title); else await form.setShowBoxes({Title: false}); await snap(label); const r = await form.save(); await idle(page); await wait(600); return r.status(); }
        const dbIssues = (id) => sql(app, `select issue_id, volume||'.'||number||'/'||year, published, date_published::date, (issue_id = (select current_issue_id from journals j where j.journal_id=i.journal_id)) from issues i where journal_id=${id} order by issue_id`).split('\n');
        // ---------------------------------------------------------------- settings screens
        async function websiteTab(c, side) { await page.goto('about:blank'); await page.goto(u(c, '/management/settings/website')); await idle(page); await page.locator('#setup-button').first().click(); await idle(page); await page.getByRole('tab', {name: side, exact: true}).filter({visible: true}).first().click(); await idle(page); await wait(500); }
        async function itemsPerPage(c, n, label) {
            await websiteTab(c, 'Lists'); const b = page.locator('input[name="itemsPerPage"]').first(); const o = {before: await b.inputValue()}; await snap(`${label}-lists`); if (n == null) return o;
            await b.fill(String(n)); const f = page.locator('form').filter({has: b}).first(); await f.getByRole('button', {name: 'Save', exact: true}).click(); o.saved = await f.locator('.pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({timeout: 10000}).then(() => true).catch(() => false); await websiteTab(c, 'Lists'); o.after = await b.inputValue(); return o;
        }
        async function accessTab(c) { await page.goto('about:blank'); await page.goto(u(c, '/management/settings/access')); await idle(page); await page.getByRole('tab', {name: 'Site Access Options', exact: true}).first().click(); await idle(page); await wait(500); return page.locator('[role="tabpanel"]:visible form').first(); }
        const accessBoxes = (f) => f.evaluate((x) => ({headings: [...x.querySelectorAll('legend')].map((l) => l.innerText.replace(/\s+/g, ' ').trim()), boxes: [...x.querySelectorAll('input[type=checkbox]')].map((c) => `${c.checked ? '[x]' : '[ ]'} ${(c.labels?.[0]?.innerText || c.name).replace(/\s+/g, ' ').trim()}`)}));
        async function readerBox(c, want, label) {
            const f = await accessTab(c); const o = {before: await accessBoxes(f)}; await snap(`${label}-before`); if (want == null) return o; const b = f.locator('input[name="restrictArticleAccess"]');
            await b.setChecked(want); await f.getByRole('button', {name: 'Save', exact: true}).click(); o.saved = await f.locator('.pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({timeout: 10000}).then(() => true).catch(() => false); o.notices = (await snap(`${label}-saved`)).notices; o.after = await accessBoxes(await accessTab(c)); return o;
        }
        async function plugin(c, id, want, label) {
            const p = new WebsitePluginsPage(page, c); await page.goto('about:blank'); await p.goto(); const b = p.list.box(id).first(); await b.waitFor({timeout: T}); const o = {name: flat(await p.list.rowName(id).first().innerText()), before: await b.isChecked()}; await snap(`${label}-plugins`); if (want == null || o.before === want) return o;
            const a = page.waitForResponse((r) => new RegExp(`plugin-grid/${want ? 'enable' : 'disable'}`).test(r.url()), {timeout: T}); await b.click(); if (!want) await p.list.disableWindow.getByRole('button', {name: 'OK', exact: true}).click(); o.status = (await a).status(); await idle(page); await wait(800); await p.reload(); o.after = await p.list.box(id).first().isChecked(); return o;
        }
        async function language(c, kind, label) {
            await websiteTab(c, 'Languages'); const g = page.locator('#languageGridContainer'); await g.locator('tr.gridRow').first().waitFor({timeout: T}); const read = () => g.locator('tr.gridRow').evaluateAll((e) => e.map((r) => `${r.innerText.replace(/\s+/g, ' ').trim()} | ${[...r.querySelectorAll('input[type=checkbox]')].map((b) => `${(b.id.match(/(uiLocale|formLocale|submissionLocale|\w+Locale)/) || [b.id])[0]}=${b.checked}${b.disabled ? ' (disabled)' : ''}`).join(' ')}`));
            const o = {before: await read()}; await snap(`${label}-before`); if (!kind) return o; const n0 = dialogs.length;
            const a = page.waitForResponse((r) => r.request().method() === 'POST' && /language-setting/.test(r.url()), {timeout: 10000}).then((r) => r.status()).catch(() => null); await g.locator(`input[type=checkbox][id*="fr_CA-${kind}"]`).first().click({noWaitAfter: true}); o.status = await a; await wait(1200); await idle(page); o.notices = (await snap(`${label}-pressed`)).notices; o.dialogs = dialogs.slice(n0); await websiteTab(c, 'Languages'); await g.locator('tr.gridRow').first().waitFor({timeout: T}); o.after = await read(); return o;
        }
        // ---------------------------------------------------------------- workflow
        async function newVersionInto(c, id, {title, issue}) {
            const w = new PublishScreen(page, c); await w.gotoEditorial(id); await w.openIssuePage(); await w.createNewVersion(); await idle(page); await wait(1500);
            await w.gotoEditorial(id); await w.openIssuePage(); await w.expectVersion(2); await w.assignIssueOnPage('Change Issue', issue); await idle(page); await wait(600);
            if (title) { await w.gotoEditorial(id); await w.openIssuePage(); await w.selectPage('Title & Abstract'); await idle(page); await w.saveTitle(title); } await wait(500); await snap(`newversion-${id}`);
            return sql(app, `select p.version, p.status, p.issue_id from publications p where p.submission_id=${id} order by p.publication_id`).split('\n');
        }
        // ---------------------------------------------------------------- mail
        async function inbox(user, since) { const r = await app.mail._get('/api/v1/search', {query: `to:"${user}@mail.test"`, limit: '50'}).catch((e) => ({error: flat(e.message)})); return r.error ? r.error : (r.messages || []).filter((m) => !since || new Date(m.Created) >= since).map((m) => m.Subject); }
        // ---------------------------------------------------------------- seeds
        const t = tag(`u50k5${part}`);
        const person = (k, role, extra = {}) => ({username: `${t}${k}`, givenName: k.toUpperCase(), familyName: 'Person', roles: [role], ...extra}); const U = (k) => `${t}${k}`;
        async function journal(k, spec) { const c = await app.api.createContext({tag: `${t}${k}`, ...spec, context: {name: `Journal ${k} ${t}`, ...(spec.context || {})}}); paths.push(c.path); return {path: c.path, id: c.contextId, issues: c.issues, name: `Journal ${k} ${t}`}; }
        async function sub(c, k, title, spec = {}) { const r = await app.api.createSubmission({context: c.path, submitter: spec.submitter || U('au'), tag: `${t}${k}`, title, ...spec}); return r.submissionId; }
        const into = (volume, number, year, more = {}) => ({published: true, issue: {volume, number, year}, ...more});
        const old = (n, y, more = {}) => ({volume: 1, number: n, year: y, datePublished: `${y}-03-01`, published: true, ...more}); const G = (label, file, more = {}) => ({label, file, ...more});
        const TWO = {supportedLocales: ['en', 'fr_CA']}; const BOTH = {...TWO, supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']};

        try {
            // ================================================================================ gal
            if (part === 'gal') {
                let A, B; const i1 = V(1, 1, 2025), i2 = V(1, 2, 2026);
                await step('seed', async () => { A = await journal('a', {context: TWO, users: [person('mg', 'manager'), person('ed', 'editor'), person('pe', 'productionEditor')], issues: [old(1, 2025), {volume: 1, number: 2, year: 2026}]}); B = await journal('b', {users: [person('m2', 'manager')], issues: [old(1, 2025, {galleys: [G('PDF', 'article.pdf')]})]}); return {A, B}; });
                await as(U('mg'), A.path); let w, g;
                await step('empty', async () => { w = await galleys(A.path, 'Back Issues', i1, 'empty'); return readGrid(w); });
                await step('window', async () => { g = await w.openCreateGalley(); const s = await snap('window'); await loc(page, 'Create Issue Galley: "Language"', g.localeSelect()); await loc(page, 'Create Issue Galley: "Upload File"', g.dialog.getByRole('button', {name: 'Upload File'})); return {outline: await outline(g), aria: s.aria && s.aria.dialogs ? s.aria.dialogs.slice(-1) : null}; });
                await step('nothing filled', () => save(g, 'refuse-empty'));
                await step('no file', async () => { await g.labelBox().fill('PDF'); return save(g, 'refuse-nofile'); });
                await step('file, no label', async () => { await g.labelBox().fill(''); await g.upload(FX('article.pdf')); const o = {uploaded: (await outline(g)).order}; await snap('uploaded'); return {...o, ...await save(g, 'refuse-nolabel')}; });
                await step('number path', async () => { await g.labelBox().fill('PDF'); await g.urlPathBox().fill('123'); return save(g, 'refuse-number'); });
                await step('blank in path', async () => { await g.urlPathBox().fill('a b'); return save(g, 'refuse-blank'); });
                await step('french', async () => { await g.urlPathBox().fill('full'); await g.localeSelect().selectOption({label: 'French'}).catch(() => g.localeSelect().selectOption('fr_CA')); return {...await save(g, 'refuse-french'), db: dbGal(A.issues[0].id)}; });
                await step('english', async () => { await g.localeSelect().selectOption('en'); const r = await save(g, 'saved-first'); return {...r, list: await readGrid(w), db: dbGal(A.issues[0].id)}; });
                await step('same path', async () => { g = await w.openCreateGalley(); await g.upload(FX('notes.md')); await g.labelBox().fill('Notes'); await g.urlPathBox().fill('full'); return save(g, 'refuse-same'); });
                await step('second', async () => { await g.urlPathBox().fill('notes'); const r = await save(g, 'saved-second'); return {...r, list: await readGrid(w)}; });
                await step('other kinds', async () => { const o = {}; for (const [l, f] of [['Picture', 'figure.png'], ['Word', 'article.docx'], ['XML', 'article.xml'], ['Web page', 'article.html']]) { g = await w.openCreateGalley(); await g.upload(FX(f)); await g.labelBox().fill(l); o[l] = await save(g, `saved-${l.replace(/\W/g, '')}`); } o.list = await readGrid(w); return o; });
                await step('path free in another issue', async () => { w = await galleys(A.path, 'Future Issues', i2); g = await w.openCreateGalley(); await g.upload(FX('article.pdf')); await g.labelBox().fill('PDF'); await g.urlPathBox().fill('full'); return {...await save(g, 'other-issue'), list: await readGrid(w)}; });
                await step('edit window', async () => {
                    w = await galleys(A.path, 'Back Issues', i1, 'reopened'); const o = {list: await readGrid(w)}; g = await w.openEditGalley('PDF'); await snap('edit-window'); o.outline = await outline(g); const a = g.dialog.locator('form a[target="_blank"]').first(); o.link = {text: flat(await a.innerText()), target: await a.getAttribute('target')}; await loc(page, 'Edit Issue Galley: the stored file', a);
                    const n = page.context().waitForEvent('page', {timeout: 8000}).catch(() => null); const dl = Promise.race([page.waitForEvent('download', {timeout: 8000}), page.context().waitForEvent('page', {timeout: 8000}).then((q) => q.waitForEvent('download', {timeout: 8000}))]).catch(() => null); await a.click(); const q = await n; const d = await dl; o.pressed = {newTab: !!q, download: d && d.suggestedFilename(), editorStays: rel(page.url())}; if (q && !q.isClosed()) await q.close().catch(() => {}); return o;
                });
                await step('edit label kept file', async () => { await g.labelBox().fill('PDF (full)'); const r = await save(g, 'edit-label'); return {...r, list: await readGrid(w), db: dbGal(A.issues[0].id), disk: disk(A.id, A.issues[0].id)}; });
                await step('edit emptied label', async () => { g = await w.openEditGalley('PDF (full)'); await g.labelBox().fill(''); const r = await save(g, 'edit-nolabel'); await g.labelBox().fill('PDF (full)'); await g.urlPathBox().fill('notes'); r.taken = await save(g, 'edit-takenpath'); await g.urlPathBox().fill('full'); return r; });
                await step('replace', async () => { await g.upload(FX('replacement.pdf')); await snap('replace-uploaded'); const o = {window: (await outline(g)).order, ...await save(g, 'replace-saved')}; o.db = dbGal(A.issues[0].id); o.disk = disk(A.id, A.issues[0].id); g = await w.openEditGalley('PDF (full)'); o.linkNow = flat(await g.dialog.locator('form a[target="_blank"]').first().innerText()); await snap('replace-reopened'); await g.cancel(); o.orphans = sql(app, `select count(*) from issue_files where issue_id=${A.issues[0].id}`); return o; });
                const iss = `/${A.path}/issue/view/${A.issues[0].id}`;
                await step('reader after replace', async () => { const o = {page: (await land(iss, 'reader-replaced')).toc.fullIssue}; const p = vis.page; await p.locator('.galleys a').first().click(); await idle(p); const d = p.waitForEvent('download', {timeout: 10000}).catch(() => null); await p.locator('a.download').first().click(); const x = await d; o.file = x && x.suggestedFilename(); o.address = rel(p.url()); return o; });
                await step('order cancelled', async () => { w = await galleys(A.path, 'Back Issues', i1); const o = {before: await w.galleyLabels().allInnerTexts()}; const s = w.galleyOrdering(); await s.start(); const sn = await snap('ordering'); o.offers = flat(sn.text.dialog, 400); await w.dragGalleyAbove('Notes', 'PDF (full)'); o.dragged = await w.galleyLabels().allInnerTexts(); await s.cancel(); await wait(600); o.after = await w.galleyLabels().allInnerTexts(); await snap('order-cancelled'); o.db = dbGal(A.issues[0].id); return o; });
                await step('order done', async () => { const o = {}; const s = w.galleyOrdering(); await s.start(); await w.dragGalleyAbove('Notes', 'PDF (full)'); o.status = (await s.done()).status(); o.now = await w.galleyLabels().allInnerTexts(); await snap('order-done'); w = await galleys(A.path, 'Back Issues', i1, 'order-reopened'); o.reopened = await w.galleyLabels().allInnerTexts(); o.page = (await land(iss, 'reader-ordered')).toc.fullIssue; return o; });
                await step('joins the end', async () => { g = await w.openCreateGalley(); await g.upload(FX('article.pdf')); await g.labelBox().fill('Late PDF'); const r = await save(g, 'late'); return {...r, list: (await readGrid(w)).rows, db: dbGal(A.issues[0].id), page: (await land(iss, 'reader-late')).toc.fullIssue}; });
                await step('delete', async () => {
                    const id = dbGal(A.issues[0].id).find((x) => /\|Notes\|/.test(x)).split('|')[0]; const o = {before: disk(A.id, A.issues[0].id)}; let d = await w.openDeleteGalley('Notes'); o.question = flat(await d.innerText()); await snap('delete-question'); await d.getByRole('button', {name: 'Cancel', exact: true}).click(); await wait(800); o.cancelled = await w.galleyLabels().allInnerTexts();
                    d = await w.openDeleteGalley('Notes'); const a = page.waitForResponse((r) => REQ.galleyDelete.test(r.url()), {timeout: T}); await d.getByRole('button', {name: 'OK', exact: true}).click(); o.status = (await a).status(); await idle(page); await wait(900); o.now = await w.galleyLabels().allInnerTexts(); o.notices = (await snap('deleted')).notices; w = await galleys(A.path, 'Back Issues', i1); o.reopened = await w.galleyLabels().allInnerTexts(); o.disk = disk(A.id, A.issues[0].id); o.files = sql(app, `select count(*) from issue_files where issue_id=${A.issues[0].id}`); o.page = (await land(iss, 'reader-deleted')).toc.fullIssue; o.oldAddress = brief(await land(`${iss}/${id}`, 'reader-deleted-address')); o.oldPath = brief(await land(`${iss}/notes`, 'reader-deleted-path')); return o;
                });
                await step('editor and production editor', async () => { const o = {}; for (const k of ['ed', 'pe']) { await as(U(k), A.path); w = await galleys(A.path, 'Future Issues', i2, `role-${k}`); g = await w.openCreateGalley(); await g.upload(FX('article.pdf')); await g.labelBox().fill(`By ${k}`); o[k] = {...await save(g, `role-${k}-saved`), list: (await readGrid(w)).rows}; const d = await w.openDeleteGalley(`By ${k}`); await d.getByRole('button', {name: 'OK', exact: true}).click(); await idle(page); await wait(900); o[k].deleted = (await readGrid(w)).rows; } await as('admin', A.path); w = await galleys(A.path, 'Future Issues', i2, 'role-admin'); g = await w.openCreateGalley(); await g.upload(FX('article.pdf')); await g.labelBox().fill('By admin'); o.admin = {...await save(g, 'role-admin-saved'), list: (await readGrid(w)).rows}; return o; });
                await step('one language', async () => { await as(U('m2'), B.path); w = await galleys(B.path, 'Back Issues', i1, 'one-language'); const o = await readGrid(w); g = await w.openCreateGalley(); o.window = (await outline(g)).order; await snap('one-language-window'); await g.cancel(); const row = w.galleyRow('PDF'); await row.locator('a.show_extras').click(); await wait(500); o.links = (await w.galleyGrid().locator('tr.row_controls:visible a:visible').allInnerTexts()).map((x) => flat(x)); return o; });
            }
            // ================================================================================ ways
            if (part === 'ways') {
                let A, w, g; const i1 = V(1, 1, 2025);
                await step('seed', async () => { A = await journal('a', {context: BOTH, users: [person('mg', 'manager')], issues: [old(1, 2025, {galleys: [G('PDF', 'article.pdf'), G('Notes', 'notes.md')]})]}); return A; });
                await as(U('mg'), A.path);
                const out = async (way) => { if (way === 'Cancel') await g.dialog.getByRole('link', {name: 'Cancel', exact: true}).click(); else if (way === 'Close') await g.dialog.getByRole('button', {name: 'Close', exact: true}).first().click(); else if (way === 'Escape') await page.keyboard.press('Escape'); else await page.mouse.click(8, 450); await wait(1300); };
                const change = {label: () => g.labelBox().fill('Typed over'), path: () => g.urlPathBox().fill('typed'), language: () => g.localeSelect().selectOption('fr_CA'), file: () => g.upload(FX('replacement.pdf')), nothing: async () => {}};
                for (const kind of ['create', 'edit']) for (const what of ['label', 'path', 'language', 'file', 'nothing']) await step(`${kind} ${what}`, async () => {
                    const o = {}; for (const way of ['Cancel', 'Close', 'Escape', 'beside']) for (const caret of what === 'label' ? ['in', 'out'] : ['out']) {
                        if (what !== 'label' && way === 'beside') continue; w = await galleys(A.path, 'Back Issues', i1); g = kind === 'create' ? await w.openCreateGalley() : await w.openEditGalley('PDF'); await change[what](); if (caret === 'out') await (what === 'path' ? g.labelBox() : g.urlPathBox()).focus(); await wait(300); answer = 'accept'; const n0 = dialogs.length; await out(way); const s = await snap(`${kind}-${what}-${way}-${caret}`);
                        o[`${way}, caret ${caret}`] = {asks: dialogs.slice(n0).map((d) => d.message), galleyWindowOpen: await g.dialog.isVisible().catch(() => false), managementOpen: await page.getByRole('dialog', {name: /^Issue Management/}).count(), notices: s.notices, db: dbGal(A.issues[0].id).length};
                    } return o;
                });
                await step('question answered Cancel', async () => { w = await galleys(A.path, 'Back Issues', i1); g = await w.openEditGalley('PDF'); await g.labelBox().fill('Kept typing'); await g.urlPathBox().focus(); answer = 'dismiss'; const n0 = dialogs.length; await out('Close'); const o = {asked: dialogs.slice(n0), open: await g.dialog.isVisible(), label: await g.labelBox().inputValue()}; answer = 'accept'; await snap('question-cancel'); await out('Close'); o.thenOK = {open: await g.dialog.isVisible().catch(() => false), rows: await w.galleyLabels().allInnerTexts()}; return o; });
                await step('refused, then Close', async () => { w = await galleys(A.path, 'Back Issues', i1); g = await w.openCreateGalley(); await g.labelBox().fill('No file yet'); const o = await save(g, 'refused'); const n0 = dialogs.length; await out('Close'); o.asks = dialogs.slice(n0).map((d) => d.message); o.open = await g.dialog.isVisible().catch(() => false); return o; });
                await step('order left', async () => { const o = {}; for (const way of ['tab', 'Close', 'reload']) { w = await galleys(A.path, 'Back Issues', i1); await w.galleyOrdering().start(); await w.dragGalleyAbove('Notes', 'PDF'); const n0 = dialogs.length; if (way === 'tab') { await w.openTab('Issue Data'); await w.openTab('Issue Galleys'); } else if (way === 'Close') await page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'Close', exact: true}).first().click(); else await page.reload(); await idle(page); await wait(900); await snap(`order-left-${way}`); o[way] = {asks: dialogs.slice(n0).map((d) => d.message), rows: way === 'tab' ? await w.galleyLabels().allInnerTexts() : null, db: dbGal(A.issues[0].id)}; } return o; });
            }
            // ================================================================================ lang
            if (part === 'lang') {
                let A, w, g; const i1 = V(1, 1, 2025); let iss;
                await step('seed', async () => { A = await journal('a', {context: BOTH, users: [person('mg', 'manager')], issues: [old(1, 2025, {galleys: [G('PDF', 'article.pdf'), G('Texte', 'article.pdf', {locale: 'fr_CA'})]})]}); iss = `issue/view/${A.issues[0].id}`; return A; });
                const both = async (l) => { const o = {}; for (const x of ['en', 'fr_CA']) { const r = await land(`/${A.path}/${x}/${iss}`, `${l}-page-${x}`); o[x] = r.toc ? {heading: r.toc.fullIssue && r.toc.fullIssue.heading, links: r.toc.fullIssue && r.toc.fullIssue.links, readOut: await linkNames(vis.page)} : brief(r); } const h = await land(`/${A.path}/en`, `${l}-home`); o.home = h.toc && h.toc.fullIssue; return o; };
                await step('labels', () => both('both'));
                await step('french reader', async () => press(`/${A.path}/en/${iss}`, 'Texte', 'french-pdf'));
                await as(U('mg'), A.path);
                await step('list, both languages', async () => { w = await galleys(A.path, 'Back Issues', i1, 'list-both'); g = await w.openEditGalley('Texte'); const o = {list: (await readGrid(w)).rows, language: (await outline(g)).order.find((x) => /select/.test(x))}; const s = await save(g, 'edit-both'); return {...o, ...s}; });
                await step('French off for forms', () => language(A.path, 'formLocale', 'forms-off'));
                await step('edit after', async () => { w = await galleys(A.path, 'Back Issues', i1, 'list-formsoff'); g = await w.openEditGalley('Texte'); const o = {language: (await outline(g)).order.find((x) => /select/.test(x))}; o.unchanged = await save(g, 'edit-formsoff'); await g.labelBox().fill('Texte 2'); o.renamed = await save(g, 'edit-formsoff-label'); o.db = dbGal(A.issues[0].id); await g.localeSelect().selectOption('en'); await g.labelBox().fill('Texte'); await out2(); o.readers = await both('formsoff'); return o; });
                async function out2() { await g.dialog.getByRole('link', {name: 'Cancel', exact: true}).click(); await wait(1000); }
                await step('French on for forms again', () => language(A.path, 'formLocale', 'forms-on'));
                await step('French off for the interface', () => language(A.path, 'uiLocale', 'ui-off'));
                await step('create without the interface language', async () => { w = await galleys(A.path, 'Back Issues', i1, 'list-uioff'); const o = {list: await readGrid(w)}; g = await w.openEditGalley('Texte'); o.editLanguage = (await outline(g)).order.find((x) => /select/.test(x)); await snap('edit-uioff'); await out2(); g = await w.openCreateGalley(); o.createLanguage = (await outline(g)).order.find((x) => /select/.test(x)); await out2(); const r = await land(`/${A.path}/${iss}`, 'uioff-page'); o.page = r.toc && r.toc.fullIssue; return o; });
                await step('label alone changed, without the interface language', async () => { w = await galleys(A.path, 'Back Issues', i1); g = await w.openEditGalley('Texte'); await g.labelBox().fill('Texte 3'); const o = {before: dbGal(A.issues[0].id), save: await save(g, 'uioff-saved'), after: dbGal(A.issues[0].id)}; const r = await land(`/${A.path}/${iss}`, 'uioff-page-saved'); o.page = r.toc && r.toc.fullIssue; return o; });
            }
            // ================================================================================ page
            if (part === 'page') {
                let R, X; const S = {}; const names = {admin: 'Site Administrator', mg: 'manager', ed: 'editor', pe: 'productionEditor', se: 'sectionEditor', ge: 'guestEditor', ce: 'copyeditor', de: 'designer', fu: 'funding', ix: 'indexer', le: 'layoutEditor', ma: 'marketing', pr: 'proofreader', eb: 'editorialBoardMember', au: 'author', rv: 'externalReviewer', tr: 'translator', rd: 'reader', sm: 'subscriptionManager'};
                const cover = (a) => ({coverImage: {file: 'profile-image-400.png', ...(a ? {altText: a} : {})}});
                await step('seed', async () => {
                    R = await journal('r', {context: BOTH, sections: [{title: 'Articles', abbrev: 'ART', wordCount: 0}, {title: 'Hidden notes', abbrev: 'HID', hideTitle: true, wordCount: 0}, {title: 'Reviews', abbrev: 'REV', wordCount: 0}], users: Object.entries(names).filter(([k]) => k !== 'admin').map(([k, r]) => person(k, r)),
                        issues: [old(3, 2023), old(1, 2024, {...cover('A lighthouse'), description: 'Tides of the first year.', galleys: [G('PDF', 'article.pdf')]}), old(2, 2025, {...cover(), description: 'The second year.', galleys: [G('PDF', 'article.pdf'), G('Notes', 'notes.md'), G('XML', 'article.xml'), G('Page', 'article.html'), G('Texte', 'article.pdf', {locale: 'fr_CA'})]}), {volume: 2, number: 1, year: 2026, ...cover(), galleys: [G('PDF', 'article.pdf')]}]}); R.issues.push(R.issues.shift());
                    X = await journal('x', {users: [person('xm', 'manager')], issues: [old(1, 2025)]});
                    S.a = await sub(R, 'a', 'Coral light', into(1, 2, 2025, {section: 'ART'})); S.h = await sub(R, 'h', 'Hidden heading', into(1, 2, 2025, {section: 'HID'})); S.r = await sub(R, 'r', 'Read reefs', into(1, 2, 2025, {section: 'REV'})); S.s = await sub(R, 's', 'Scheduled swell', into(2, 1, 2026, {section: 'REV'})); S.v = await sub(R, 'v', 'Versioned waves', into(1, 1, 2024, {section: 'ART'})); return {R, X, S};
                });
                const id = (i) => R.issues[i].id; const at = (i) => `/${R.path}/en/issue/view/${id(i)}`; const one = V(1, 1, 2024), two = V(1, 2, 2025), three = V(2, 1, 2026);
                await as(U('mg'), R.path);
                await step('title and URL Path', async () => data(R.path, 'Back Issues', one, async (f) => { await f.setShowBoxes({Title: true}); await f.titleBox().fill('Spring tides'); await f.urlPathBox().fill('spring'); }, 'title-typed'));
                await step('version placed in the future issue', () => newVersionInto(R.path, S.v, {title: 'Versioned waves, newer', issue: three}));
                await step('issue pages', async () => { const o = {}; for (const [k, a] of [['two', at(1)], ['one by ID', at(0)], ['one by URL Path', `/${R.path}/en/issue/view/spring`], ['one, URL Path in capitals', `/${R.path}/en/issue/view/SPRING`], ['no cover', at(3)], ['two in French', `/${R.path}/fr_CA/issue/view/${id(1)}`]]) { const r = await land(a, `issue-${k.replace(/\W+/g, '-')}`); o[k] = {status: r.status, at: r.at, title: r.title, h1: r.h1, breadcrumb: r.breadcrumb, toc: r.toc, ...(r.toc ? {} : {main: r.main})}; if (k === 'two') o.readOut = await linkNames(vis.page); } return o; });
                await step('breadcrumb pressed', async () => { const o = {}; for (const l of ['Home', 'Archives']) { await land(at(1), `crumb-${l}`, vis.page, {picture: false}); await vis.page.locator('.cmp_breadcrumbs a').filter({hasText: l}).click(); await idle(vis.page); o[l] = {at: rel(vis.page.url()), h1: (await vis.page.locator('h1').allInnerTexts()).map((x) => flat(x))}; } return o; });
                await step('archive', async () => { const o = {}; for (const x of ['en', 'fr_CA']) { const r = await land(`/${R.path}/${x}/issue/archive`, `archive-${x}`); o[x] = {h1: r.h1, title: r.title, breadcrumb: r.breadcrumb, archive: r.archive, readOut: flat(await vis.page.locator('.issues_archive').first().ariaSnapshot().catch(() => null), 1500)}; } const c = vis.page.locator('.obj_issue_summary a.cover').first(); await c.click(); await idle(vis.page); o.coverPressed = rel(vis.page.url()); return o; });
                await step('home', async () => { const r = await land(`/${R.path}/en`, 'home'); const o = {homeCurrent: r.homeCurrent, toc: r.toc}; await vis.page.locator('.current_issue a.read_more').click(); await idle(vis.page); o.viewAll = rel(vis.page.url()); return o; });
                await step('article page', async () => { const r = await land(`/${R.path}/en/article/view/${S.a}`, 'article'); const p = vis.page; const o = {breadcrumb: r.breadcrumb, issueLine: await p.locator('.item.issue').innerText().then((x) => flat(x)).catch(() => null)}; await p.locator('.item.issue').getByRole('link').first().click(); await idle(p); o.issuePressed = rel(p.url()); await p.goBack(); await p.locator('.cmp_breadcrumbs').getByRole('link').last().click(); await idle(p); o.crumbPressed = rel(p.url()); return o; });
                await step('row links', async () => { const o = {}; for (const [tab, n, l] of [['Future Issues', three, 'Preview'], ['Back Issues', two, 'View']]) { const ia = new IssuesAdmin(page, R.path); await ia.goto(tab); const p = await ia.openInNewTab(tab, n, l); await idle(p); o[l] = {at: rel(p.url()), title: await p.title(), notice: flat(await p.locator('.obj_issue_toc .cmp_notification').innerText({timeout: 2000}).catch(() => null))}; await snap(`row-${l}`, p); await p.close(); } const w = await (async () => { const ia = new IssuesAdmin(page, R.path); await ia.goto('Future Issues'); return ia.openManagementByName('Future Issues', three); })(); o.toc = await w.tocOutline(); await snap('future-toc'); return o; });
                // every role: the preview (Rule 22), its "Full Issue", an address that names no issue (Rule 21)
                await step('refused addresses', async () => {
                    const o = {}; const bad = {number: `/${R.path}/en/issue/view/99999999`, word: `/${R.path}/en/issue/view/nosuchpath`, 'another journal\'s issue': `/${R.path}/en/issue/view/${X.issues[0].id}`, 'the issue\'s Number': `/${R.path}/en/issue/view/2`, 'no issue': `/${R.path}/en/issue/view`, unpublished: at(2), 'unpublished galley': `${at(2)}/${R.issues[2].galleys[0].id}`, 'unpublished galley, download': `/${R.path}/en/issue/download/${id(2)}/${R.issues[2].galleys[0].id}`};
                    for (const k of [null, 'rd', 'mg']) { await as(k && U(k), R.path, vis.page); const x = o[k || 'signed out'] = {}; for (const [n, a] of Object.entries(bad)) { if (/download/.test(n) && k === 'mg') continue; const r = await land(a, `bad-${k || 'out'}-${n.replace(/\W+/g, '-')}`); x[n] = {...brief(r), chain: r.chain}; } } return o;
                });
                await step('preview per role', async () => { const o = {}; for (const k of Object.keys(names)) { await as(k === 'admin' ? k : U(k), R.path, vis.page); const r = await land(at(2), `preview-${k}`, vis.page, {picture: ['mg', 'rd'].includes(k)}); o[names[k]] = r.toc ? {opens: r.toc.notices, first: r.toc.topBlocks[0], sections: r.toc.sections, published: r.toc.published, fullIssue: r.toc.fullIssue && r.toc.fullIssue.links, cover: r.toc.cover} : {refused: r.at, main: flat(r.main, 120)}; } await as(U('ce'), R.path, vis.page); o.galleyAsCopyeditor = await press(at(2), 'PDF', 'preview-galley'); await as(null, null, vis.page); return o; });
                await step('full issue', async () => {
                    const o = {}; for (const l of ['PDF', 'Notes', 'XML', 'Page', 'Texte']) o[l] = await press(at(1), l, `full-${l}`);
                    const p = vis.page; await p.goto(app.url(`/index.php${at(1)}/${R.issues[1].galleys[0].id}`)); await idle(p); await snap('reader', p); o.readOut = await p.locator('.header_view').ariaSnapshot();
                    for (const c of ['return', 'title']) { await p.goto(app.url(`/index.php${at(1)}/${R.issues[1].galleys[0].id}`)); await idle(p); await p.locator(`.header_view a.${c}`).click(); await idle(p); o[`${c} pressed`] = rel(p.url()); }
                    await p.goto(app.url(`/index.php${at(1)}/${R.issues[1].galleys[0].id}`)); await idle(p); const d = p.waitForEvent('download', {timeout: 10000}).catch(() => null); await p.locator('.header_view a.download').click(); const x = await d; o.download = {file: x && x.suggestedFilename(), at: rel(p.url())}; await loc(p, 'PDF reader: "Download"', p.locator('.header_view a.download'));
                    o.home = await (async () => { await p.goto(u(R.path, '/en')); await idle(p); await p.locator('.current_issue .galleys a').first().click(); await idle(p); return rel(p.url()); })(); return o;
                });
                await step('galley addresses', async () => {
                    const o = {}; const other = R.issues[1].galleys[0].id, own = R.issues[0].galleys[0].id, un = R.issues[2].galleys[0].id;
                    for (const [bk, b] of [['ID', id(0)], ['URL Path', 'spring']]) for (const op of ['view', 'download']) for (const [k, g] of [['999', '999'], ['word', 'nosuch'], ['another issue\'s', other], ['an unpublished issue\'s', un], ['its own', own], ['none', '']]) { const p = vis.page; if (op === 'view' && k === 'none') continue; if (op === 'download' && k === 'its own') { const r = await p.request.get(app.url(`/index.php/${R.path}/issue/${op}/${b}/${g}`)); o[`${bk} ${op} ${k}`] = `${r.status()} ${r.headers()['content-type']} ${r.headers()['content-disposition']}`; continue; } const r = await land(`/${R.path}/en/issue/${op}/${b}${g ? `/${g}` : ''}`, `gal-${bk.replace(/\W/g, '')}-${op}-${k.replace(/\W+/g, '-')}`, p, {picture: false}); o[`${bk} ${op} ${k}`] = `${r.status} ${r.at} | ${r.h1} | ${flat(r.title, 60)}`; } return o;
                });
            }
            // ================================================================================ ids
            if (part === 'ids') {
                const hits = []; for (const pat of ['https://doi.org/**', 'https://nbn-resolving.de/**']) await vis.context.route(pat, (r) => { hits.push(r.request().url()); return r.fulfill({status: 200, contentType: 'text/html', body: '<p>resolver stub</p>'}); });
                const urn = (p) => ({urnpubidplugin: {enabled: true, settings: {enableIssueURN: true, urnPrefix: 'urn:nbn:de:0000-', urnSuffix: 'pattern', urnIssueSuffixPattern: p, urnCheckNo: false, urnNamespace: 'urn:nbn:de', urnResolver: 'https://nbn-resolving.de/'}}});
                const dois = (p) => ({enableDois: true, doiPrefix: '10.99999', enabledDoiTypes: ['publication', 'issue'], doiSuffixType: 'customPattern', doiPublicationSuffixPattern: 'a%a', doiIssueSuffixPattern: p}); const J = {};
                await step('seed', async () => { for (const [k, d, n] of [['a', 'jpk.v%vi%i&x', 'jpk.v%vi%i&u'], ['q', `jpk.v%vi%i<x"q'`, `jpk.v%vi%i'u`], ['p', 'jpk.v%vi%i', 'jpk.v%vi%i']]) { J[k] = await journal(k, {...dois(d), plugins: urn(n), users: [person(`${k}m`, 'manager'), person(`${k}u`, 'author')], issues: [old(1, 2025), {volume: 1, number: 2, year: 2026}]}); await sub(J[k], k, 'Tidal patterns', into(1, 2, 2026, {submitter: U(`${k}u`)})); } return J; });
                const held = (id) => sql(app, `select i.volume||'.'||i.number, i.published, d.doi, (select setting_value from issue_settings s where s.issue_id=i.issue_id and setting_name='pub-id::other::urn') from issues i left join dois d on d.doi_id=i.doi_id where i.journal_id=${id} order by i.issue_id`).split('\n');
                for (const k of ['a', 'q', 'p']) await step(`journal ${k}`, async () => {
                    const c = J[k]; const o = {}; await as(U(`${k}m`), c.path); const pv = await land(`/${c.path}/issue/view/${c.issues[1].id}`, `${k}-preview`, page); o.preview = {ids: pv.toc && pv.toc.pubIds, published: pv.toc && pv.toc.published, blocks: pv.toc && pv.toc.headingBlocks}; o.window = (await publish(c.path, V(1, 2, 2026), {label: k})).window; o.held = held(c.id);
                    for (const [l, a] of [['page', `/issue/view/${c.issues[1].id}`], ['current', '/issue/current'], ['home', ''], ['archive', '/issue/archive'], ['first issue', `/issue/view/${c.issues[0].id}`]]) { const r = await land(`/${c.path}${a}`, `${k}-${l.replace(' ', '-')}`); o[l] = r.toc ? {ids: r.toc.pubIds, blocks: r.toc.headingBlocks} : {text: flat(r.main, 200)};
                        if (l === 'page' || l === 'home') { const links = vis.page.locator('.obj_issue_toc .heading .pub_id a'); o[l].pressed = []; for (let i = 0; i < await links.count(); i++) { const h0 = hits.length; await links.nth(i).click(); await wait(900); o[l].pressed.push(hits.slice(h0)); await vis.page.goto(app.url(`/index.php/${c.path}${a}`)); await idle(vis.page); } o[l].markup = [...(await (await vis.page.request.get(app.url(`/index.php/${c.path}${a}`))).text()).matchAll(/<div class="pub_id[^>]*>[\s\S]*?href="([^"]*)"/g)].map((m) => m[1]); } } return o;
                });
            }
            // ================================================================================ names
            if (part === 'names') {
                let C; const list = [[1, 'Tides & <Reefs>'], [2, 'Ebb < Flow'], [3, 'Plain "tides"'], [4, '<Reefs>']];
                await step('seed', async () => { C = await journal('a', {context: TWO, users: [person('mg', 'manager')]}); return C; }); await as(U('mg'), C.path);
                await step('create and publish', async () => { const o = {}; for (const [v, title] of list) { const n = `${V(v, 1, 2025)}: ${title}`; o[title] = {create: await createIssue(C.path, {v, n: 1, y: 2025, title}, `create-${v}`)}; const w = await galleys(C.path, 'Future Issues', n, `window-${v}`); const g = await w.openCreateGalley(); await g.upload(FX('article.pdf')); await g.labelBox().fill(v === 1 ? 'PDF & <more>' : 'PDF'); o[title].galley = await save(g, `galley-${v}`); o[title].list = (await readGrid(w)).rows; o[title].windowTitle = flat(await page.getByRole('dialog', {name: /^Issue Management/}).first().getAttribute('aria-label').catch(() => null)); await publish(C.path, n, {label: `p${v}`}); } return {...o, db: dbIssues(C.id)}; });
                await step('readers', async () => { const o = {}; const ids = dbIssues(C.id).map((x) => x.split('|')[0]); for (const [i, [v, title]] of list.entries()) for (const x of ['en', 'fr_CA']) { const r = await land(`/${C.path}/${x}/issue/view/${ids[i]}`, `page-${v}-${x}`); o[`${title} ${x}`] = {title: r.title, h1: r.h1, breadcrumb: r.breadcrumb.text, full: r.toc.fullIssue}; if (x === 'en') { const q = await press(`/${C.path}/en/issue/view/${ids[i]}`, 'PDF', `pdf-${v}`); o[`${title} PDF`] = {title: q.title, reader: q.reader}; } } for (const a of ['issue/current', 'issue/archive', '']) { const r = await land(`/${C.path}/en/${a}`, `other-${a.replace('/', '-') || 'home'}`); o[a || 'home'] = {title: r.title, h1: r.h1, archive: r.archive && r.archive.map((s) => `${s.title} / ${s.series}`), homeCurrent: r.homeCurrent && r.homeCurrent.children}; } return o; });
            }
            // ================================================================================ arch
            if (part === 'arch') {
                let M; const years = [2021, 2024, 2019, 2026, 2022, 2018, 2025, 2020, 2023]; const nm = (i) => V(1, i + 1, years[i]);
                await step('seed', async () => { M = await journal('a', {users: [person('mg', 'manager')], issues: [...years.map((y, i) => old(i + 1, y)), {volume: 9, number: 9, year: 2026}]}); return M; }); await as(U('mg'), M.path);
                const walk = async (l, size) => { const o = {pages: []}; for (let n = 1; n <= Math.ceil(9 / size) + 1; n++) { const r = await land(`/${M.path}/issue/archive${n > 1 ? `/${n}` : ''}`, `${l}-p${n}`, vis.page, {picture: n < 3}); o.pages.push({status: r.status, h1: r.h1, title: r.title, breadcrumb: r.breadcrumb && r.breadcrumb.text, list: (r.archive || []).map((s) => s.title), links: r.pagination, ...(r.archive ? {} : {main: flat(r.main, 100)})}); } const all = o.pages.flatMap((x) => x.list); o.repeated = [...new Set(all.filter((x, i) => all.indexOf(x) !== i))]; o.missing = years.map((y, i) => nm(i)).filter((x) => !all.includes(x)); o.order = all; return o; };
                const back = async (l) => { const r = await issueRowsNow(M.path, 'Back Issues'); await snap(l); return r; };
                await step('as seeded', async () => ({back: await back('back-seeded'), archive: await walk('seeded', 25), db: dbIssues(M.id)}));
                await step('another made current', async () => { const s = await question(M.path, 'Back Issues', nm(4), 'Current Issue', TEXT.currentQuestion, REQ.current, 'current'); return {status: s, back: await back('back-current'), archive: (await walk('current', 25)).order}; });
                await step('Current pressed', async () => { const o = {}; const p = vis.page; await land(`/${M.path}`, 'home', p); for (const l of ['Current', 'Archives']) { await p.locator('.pkp_navigation_primary').getByRole('link', {name: l, exact: true}).click(); await idle(p); o[l] = {at: rel(p.url()), h1: (await p.locator('h1').allInnerTexts()).map((x) => flat(x))}; } for (const a of ['issue', 'issue/current']) o[a] = brief(await land(`/${M.path}/${a}`, `addr-${a.replace('/', '-')}`, p)); return o; });
                await step('two a page', async () => ({setting: await itemsPerPage(M.path, 2, 'ipp'), ...await walk('two', 2)}));
                await step('three a page', async () => ({setting: await itemsPerPage(M.path, 3, 'ipp3'), ...await walk('three', 3)}));
                await step('odd pages', async () => { const o = {}; for (const x of ['0', '-1', 'abc', '99']) o[x] = {...brief(await land(`/${M.path}/issue/archive/${x}`, `odd-${x}`, vis.page, {picture: false}))}; return o; });
                await step('Issue Data saved unchanged', async () => ({save: await data(M.path, 'Back Issues', nm(1), async () => {}, 'resave'), back: await back('back-resaved'), ...await walk('resaved', 3)}));
                await step('order saved', async () => { const ia = new IssuesAdmin(page, M.path); await ia.goto('Back Issues'); const o = {before: (await ia.names('Back Issues').allInnerTexts()).map((x) => flat(x))}; const s = ia.backOrdering(); await s.start(); await ia.dragBackIssueAbove(o.before[3], o.before[1]); o.status = (await s.done()).status(); o.back = await back('back-ordered'); o.archive = await walk('ordered', 3); await itemsPerPage(M.path, 2, 'ipp2'); o.two = await walk('ordered-two', 2); return o; });
                await step('page link pressed', async () => { const o = []; const p = vis.page; await land(`/${M.path}/issue/archive`, 'links', p); for (const l of ['Next', 'Next', 'Previous']) { await p.locator('.cmp_pagination a').filter({hasText: l}).click(); await idle(p); o.push(`${l}: ${rel(p.url())} ${flat(await p.locator('h1').first().innerText())}`); } return o; });
            }
            // ================================================================================ set
            if (part === 'set') {
                let C; const at = () => `/${C.path}/issue/view/${C.issues[0].id}`;
                await step('seed', async () => { C = await journal('a', {users: [person('mg', 'manager'), person('rd', 'reader'), person('r2', 'reader')], issues: [old(1, 2025, {galleys: [G('PDF', 'article.pdf'), G('Notes', 'notes.md'), G('XML', 'article.xml')]})]}); return C; }); await as(U('mg'), C.path);
                await step('unticked', async () => ({settings: await readerBox(C.path, null, 'box'), pdf: await press(at(), 'PDF', 'unticked-pdf')}));
                await step('ticked', async () => readerBox(C.path, true, 'tick'));
                const login = async (user, label) => { const p = vis.page; await p.locator('input#username').fill(user); await p.locator('input#password').evaluate((e) => e.removeAttribute('maxlength')); await p.locator('input#password').fill(users.getPassword(user)); const d = p.waitForEvent('download', {timeout: 6000}).catch(() => null); await p.locator('form#login button[type="submit"]').click(); const x = await d; await idle(p).catch(() => {}); await snap(label, p); return {at: rel(p.url()), title: await p.title().catch(() => null), download: x && x.suggestedFilename()}; };
                await step('ticked, signed out', async () => { const o = {}; for (const [k, a] of [['issue', at()], ['current', `/${C.path}/issue/current`], ['archive', `/${C.path}/issue/archive`], ['home', `/${C.path}`]]) o[k] = brief(await land(a, `ticked-${k}`)); o.pdf = await press(at(), 'PDF', 'ticked-pdf'); o.signedIn = await login(U('rd'), 'ticked-signedin'); await signOut(vis.page); o.notes = await press(at(), 'Notes', 'ticked-notes'); o.notesSignedIn = await login(U('r2'), 'ticked-notes-signedin'); await signOut(vis.page); return o; });
                await step('left unsaved', async () => { const f = await accessTab(C.path); await f.locator('input[name="restrictArticleAccess"]').uncheck(); const n0 = dialogs.length; const tabs = page.getByRole('tab').filter({visible: true}); await tabs.first().click(); await idle(page); const o = {toTab: flat(await tabs.first().innerText()), asks: dialogs.slice(n0)}; await page.getByRole('tab', {name: 'Site Access Options', exact: true}).click(); o.back = (await accessBoxes(page.locator('[role="tabpanel"]:visible form').first())).boxes; await snap('left-unsaved'); o.reloaded = (await accessBoxes(await accessTab(C.path))).boxes; return o; });
                await step('unticked again', async () => ({settings: await readerBox(C.path, false, 'untick'), pdf: await press(at(), 'PDF', 'untickedagain-pdf')}));
                await step('PDF viewer off', async () => ({plugin: await plugin(C.path, 'pdfjsviewerplugin', false, 'pdfoff'), pdf: await press(at(), 'PDF', 'pdfoff-pdf')}));
                await step('PDF viewer on', async () => ({plugin: await plugin(C.path, 'pdfjsviewerplugin', true, 'pdfon'), pdf: await press(at(), 'PDF', 'pdfon-pdf')}));
                await step('Lens on', async () => ({plugin: await plugin(C.path, 'lensgalleyplugin', null, 'lens'), xml: await press(at(), 'XML', 'lenson-xml')}));
                await step('Lens off', async () => ({plugin: await plugin(C.path, 'lensgalleyplugin', false, 'lensoff'), xml: await press(at(), 'XML', 'lensoff-xml')}));
            }
            // ================================================================================ newj
            if (part === 'newj') {
                const c = t; const {HostedJournalsPage} = require(path.join(pages, 'HostedJournalsPages.js'));
                await step('create', async () => { await as('admin', 'index'); const h = new HostedJournalsPage(page, {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'}); await h.goto(); const f = await h.openCreate(); await f.type(f.title(), `Made ${c}`); await f.type(f.initials(), 'MFK'); await f.type(f.path, c); await f.country.selectOption('CA'); await f.type(f.contactName, 'Mia Made'); await f.type(f.contactEmail, `${c}@mail.test`); await f.languageBox('en').check(); await f.primaryChoice('en').check(); const enabled = await page.locator('[role="dialog"] input[name="enabled"]:visible, input[name="enabled"]:visible').first().isChecked().catch(() => null); const r = await f.pressSave(); await idle(page); await wait(1500); paths.push(c); return {status: r.status(), enabledTicked: enabled}; });
                await step('defaults', async () => ({box: await readerBox(c, null, 'box'), pdf: await plugin(c, 'pdfjsviewerplugin', null, 'pdf'), lens: await plugin(c, 'lensgalleyplugin', null, 'lens'), items: await itemsPerPage(c, null, 'items')}));
                await step('no issue', async () => { const o = {}; const p = page; for (const a of ['issue/current', 'issue', 'issue/archive', 'issue/archive/2', '']) { const r = await land(`/${c}/${a}`, `none-${a.replace(/\//g, '-') || 'home'}`, p); o[a || 'home'] = {...brief(r), links: r.breadcrumb && r.breadcrumb.links, homeCurrent: r.homeCurrent || null, nav: r.nav}; } return o; });
                await step('first issue', async () => { const o = {create: await createIssue(c, {v: 1, n: 1, y: 2026}, 'issue')}; const w = await galleys(c, 'Future Issues', V(1, 1, 2026), 'galleys'); o.empty = await readGrid(w); const g = await w.openCreateGalley(); o.window = (await outline(g)).order; await snap('galley-window'); await g.upload(FX('article.pdf')); await g.labelBox().fill('PDF'); o.save = await save(g, 'galley'); await publish(c, V(1, 1, 2026)); const id = sql(app, `select issue_id from issues i join journals j using (journal_id) where j.path='${c}'`); o.page = (await land(`/${c}/issue/view/${id}`, 'page')).toc; const e = sql(app, `select enabled from journals where path='${c}'`); o.enabled = e; await as(null, null); o.visitor = brief(await land(`/${c}/issue/view/${id}`, 'page-visitor', page)); if (/issue\/view/.test(o.visitor.at)) o.pdf = await press(`/${c}/issue/view/${id}`, 'PDF', 'pdf', page); return o; });
            }
            // ================================================================================ site
            if (part === 'site') {
                let E, F, N;
                await step('seed', async () => { E = await journal('e', {users: [person('em', 'manager')]}); F = await journal('f', {users: [person('fm', 'manager')], issues: [old(1, 2025)]}); N = await journal('n', {publishingMode: 'none', users: [person('nm', 'manager')], issues: [old(1, 2025)]}); return {E, F, N}; });
                await step('site home', async () => { const p = vis.page; const o = {}; const s = await land('/index', 'site-home', p); o.at = s.at; o.pagination = s.pagination || null; o.entries = await p.locator('.journals > ul > li').count(); o.linkWords = await p.locator('.journals li ul.links, .journals li .links').evaluateAll((e) => { const m = {}; for (const x of e) { const k = [...x.querySelectorAll('a')].map((a) => a.innerText.trim()).join(' / '); m[k] = (m[k] || 0) + 1; } return m; }); const entry = (c) => p.locator('.journals li').filter({has: p.getByRole('link', {name: c.name, exact: true})}); await loc(p, 'Site home: "Current Issue"', entry(F).getByRole('link', {name: 'Current Issue', exact: true})); for (const [k, c] of [['no issue', E], ['an issue', F], ['not online', N]]) for (const l of ['View Journal', 'Current Issue']) { await p.goto(app.url('/index.php/index')); await idle(p); await entry(c).getByRole('link', {name: l, exact: true}).click(); await idle(p); const x = await p.evaluate(PARTS); await snap(`${k.replace(' ', '-')}-${l.replace(' ', '-')}`, p); o[`${k}: ${l}`] = {at: rel(p.url()), title: x.title, h1: x.h1, breadcrumb: x.breadcrumb, main: flat(x.main, 160)}; } return o; });
                await step('unpublished only', async () => { await as(U('fm'), F.path); const s = await question(F.path, 'Back Issues', V(1, 1, 2025), 'Unpublish Issue', TEXT.unpublishQuestion, REQ.unpublish, 'unpublish'); const o = {status: s}; for (const a of ['issue/current', 'issue/archive', '']) { const r = await land(`/${F.path}/${a}`, `unpub-${a.replace('/', '-') || 'home'}`); o[a || 'home'] = {...brief(r), homeCurrent: r.homeCurrent || null}; } return o; });
            }
            // ================================================================================ stats
            if (part === 'stats') {
                let C; const n = V(1, 1, 2025); await step('seed', async () => { C = await journal('a', {users: [person('mg', 'manager')], issues: [old(1, 2025, {galleys: [G('PDF', 'article.pdf'), G('Notes', 'notes.md')], usage: [{daysAgo: 1, views: 4, galleyDownloads: [2, 1]}]}), old(2, 2026, {galleys: [G('PDF', 'article.pdf')]})]}); return C; });
                const read = async (l) => { await page.goto(u(C.path, '/stats/issues')); await idle(page); await wait(1200); await idle(page); const s = await snap(l); return {at: rel(page.url()), range: flat((s.text.main || '').match(/\d{4}-\d\d-\d\d\s*[—-]\s*\d{4}-\d\d-\d\d/)?.[0]), rows: await page.locator('table').last().locator('tbody tr').evaluateAll((e) => e.map((r) => r.innerText.replace(/\s+/g, ' ').trim()).slice(0, 5)), count: flat((s.text.main || '').match(/\d+ of \d+ issues/)?.[0]), heads: flat(await page.locator('table').last().locator('thead').innerText().catch(() => null))}; };
                await as(U('mg'), C.path); await step('before', () => read('stats-before'));
                await step('visits', async () => {
                    const log = usageLog(app, {contextId: C.id}); const p = vis.page; const o = {}; const a = `/index.php/${C.path}/issue/view/${C.issues[1].id}`; const lines = async (k, fn) => { const m = log.mark(); await fn(); await idle(p).catch(() => {}); await wait(1500); o[k] = log.since(m).map((x) => `type ${x.assocType} issue ${x.issueId} galley ${x.issueGalleyId || '-'} ${rel(x.canonicalUrl || '')}`); };
                    await lines('issue page', () => p.goto(app.url(a))); await lines('PDF pressed', () => p.locator('.galleys a').first().click()); await lines('Download pressed', async () => { const d = p.waitForEvent('download', {timeout: 10000}); await p.locator('a.download').click(); await d; }); await lines('return arrow', () => p.locator('.header_view a.return').click());
                    await lines('Notes page and press', async () => { await p.goto(app.url(`/index.php/${C.path}/issue/view/${C.issues[0].id}`)); const d = p.waitForEvent('download', {timeout: 10000}); await p.locator('.galleys a').filter({hasText: 'Notes'}).click(); await d; }); await lines('home', () => p.goto(u(C.path, ''))); await lines('archive', () => p.goto(u(C.path, '/issue/archive'))); await lines('as manager, preview tab', () => page.goto(app.url(a))); return o;
                });
                await step('after', async () => ({today: new Date().toISOString().slice(0, 10), title: n, ...await read('stats-after')}));
            }
            // ================================================================================ silent
            if (part === 'silent') {
                let C; const S = {}; const people = ['mg', 'ed', 'au', 'rd']; let since; const a = V(1, 1, 2024), b = V(1, 2, 2025), f = V(1, 3, 2026);
                await step('seed', async () => { C = await journal('a', {users: [person('mg', 'manager'), person('ed', 'editor'), person('au', 'author'), person('rd', 'reader')], issues: [old(1, 2024), old(2, 2025), {volume: 1, number: 3, year: 2026}]}); S.a = await sub(C, 'a', 'Alpha', into(1, 1, 2024)); S.b = await sub(C, 'b', 'Beta', into(1, 1, 2024)); S.c = await sub(C, 'c', 'Gamma', into(1, 2, 2025)); S.d = await sub(C, 'd', 'Delta', into(1, 3, 2026)); return {C, S}; }); await as(U('mg'), C.path); since = new Date();
                await step('acts', async () => {
                    const o = {}; const does = async (k, fn) => { try { o[k] = await fn(); } catch (e) { o[k] = `FAILED ${flat(e.message, 300)}`; await snap(`err-${k.replace(/\W+/g, '-')}`); } };
                    await does('create', () => createIssue(C.path, {v: 7, n: 7, y: 2027}, 'create')); await does('edit', async () => (await data(C.path, 'Back Issues', b, async (x) => { await x.volumeBox().fill('1'); await x.urlPathBox().fill('edited'); }, 'edit')).status);
                    await does('galley created, edited, deleted', async () => { const w = await galleys(C.path, 'Back Issues', b); let g = await w.openCreateGalley(); await g.upload(FX('article.pdf')); await g.labelBox().fill('PDF'); const r = [await save(g, 'g1')]; g = await w.openEditGalley('PDF'); await g.labelBox().fill('PDF 2'); r.push(await save(g, 'g2')); const d = await w.openDeleteGalley('PDF 2'); await d.getByRole('button', {name: 'OK', exact: true}).click(); await idle(page); await wait(900); r.push(await w.galleyLabels().allInnerTexts()); return r; });
                    await does('contents ordered', async () => { const ia = new IssuesAdmin(page, C.path); await ia.goto('Back Issues'); const w = await ia.openManagementByName('Back Issues', a); const x = w.tocOrdering ? w.tocOrdering() : null; if (!x) return 'no ordering helper'; const l = (await w.tocOutline()).filter((y) => !y.startsWith('#')); await x.start(); await w.dragArticle(l[1], l[0]); return (await x.done()).status(); });
                    await does('article removed', async () => { const ia = new IssuesAdmin(page, C.path); await ia.goto('Back Issues'); const w = await ia.openManagementByName('Back Issues', a); const d = await w.openRemove('Beta'); const r = page.waitForResponse((x) => REQ.removeArticle.test(x.url()), {timeout: T}); await d.getByRole('button', {name: 'OK', exact: true}).click(); return (await r).status(); });
                    await does('back issues ordered', async () => { const ia = new IssuesAdmin(page, C.path); await ia.goto('Back Issues'); const l = (await ia.names('Back Issues').allInnerTexts()).map((x) => flat(x)); const x = ia.backOrdering(); await x.start(); await ia.dragBackIssueAbove(l[1], l[0]); return (await x.done()).status(); });
                    await does('made current', () => question(C.path, 'Back Issues', a, 'Current Issue', TEXT.currentQuestion, REQ.current, 'current')); await does('unpublished', () => question(C.path, 'Back Issues', b, 'Unpublish Issue', TEXT.unpublishQuestion, REQ.unpublish, 'unpublish')); await does('deleted', () => question(C.path, 'Future Issues', b, 'Delete', TEXT.confirmDelete, REQ.deleteIssue, 'delete')); await does('published without the box', async () => (await publish(C.path, f, {label: 'nomail'})).window);
                    o.db = dbIssues(C.id); return o;
                });
                await step('mail', async () => { const r = await drainJobs(app); await wait(2000); const o = {drained: r.counts}; for (const k of people) o[k] = await inbox(U(k), since); o.tasks = sql(app, `select type, count(*) from notifications where context_id=${C.id} group by 1 order by 1`).split('\n'); return o; });
                await step('control: published with the box', async () => { const p = await publish(C.path, V(7, 7, 2027), {mail: true, label: 'mail'}); await drainJobs(app); await wait(2000); const o = {}; for (const k of people) o[k] = await inbox(U(k), p.since); return o; });
            }
            // ================================================================================ ctl
            if (part === 'ctl') {
                const c = app.contextPath; let X; await step('seed', async () => { X = await app.api.createContext({tag: t, context: {name: `Second ${t}`}, users: [person('mg', 'manager')]}); return {path: X.path}; });
                await step('reads', async () => { const o = {}; for (const a of ['issue', 'issue/current', 'issue/archive', 'issue/view/1', '']) { const r = await land(`/${c}/${a}`, `ctl-${a.replace(/\//g, '-') || 'home'}`); o[a || 'home'] = {...brief(r), nav: r.nav, currentIssue: !!r.homeCurrent}; } const s = await land('/index', 'ctl-site'); o.site = {at: s.at, words: await vis.page.evaluate(() => { const m = {}; for (const x of document.querySelectorAll('.page_index_site li .links, .journals li .links, .presses li .links, .servers li .links, .contexts li .links')) { const k = [...x.querySelectorAll('a')].map((a) => a.innerText.trim()).join(' / '); m[k] = (m[k] || 0) + 1; } return m; }), main: flat(s.main, 300)}; return o; });
                await as(U('mg'), X.path); await step('settings', async () => { const f = await accessTab(X.path); const o = {box: await accessBoxes(f)}; await snap('ctl-access'); const p = new WebsitePluginsPage(page, X.path); await p.goto(); await snap('ctl-plugins'); o.plugins = await p.list.grid.locator('tr.gridRow').evaluateAll((e) => e.map((r) => `${r.querySelector('input[type=checkbox]')?.checked ? '[x]' : '[ ]'} ${r.innerText.replace(/\s+/g, ' ').trim().slice(0, 60)}`).filter((x) => /PDF|Lens/i.test(x))); o.sideMenuIssues = await page.locator('nav a[href*="manageIssues"]').count(); return o; });
            }
        } finally {
            fact('dialogs', dialogs);
            fact('serverLog', [...new Set(paths.flatMap((c) => slog.since(mark0, {only: `/${c}/`})).filter((l) => !/latest version info/.test(l)))].map((l) => flat(l, 300)).slice(0, 25));
            if (paths.length) note(`K5 [${app.name}] ${RUN} ${part}: scratch journals ${paths.join(', ')}`);
            for (const b of [mgr, vis]) await b.close().catch(() => {});
        }
    }
    await give();
}).finally(() => give());
