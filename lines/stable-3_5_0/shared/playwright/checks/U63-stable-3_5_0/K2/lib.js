// Helpers of k2.js (U63 on stable-3_5_0, claim check K2: the Native XML Plugin's import). Requiring this file runs nothing.
const fs = require('fs');
const path = require('path');
const {spawnSync} = require('child_process');
const kit = require('../../../probe');
const {launch, signIn, screen, shot, record, idle, tag, sql, cli, outFile, serverLog} = kit;

const T = 30_000;
const RUN = process.env.PROBE_RUN || 's0';
const LINE = path.resolve(__dirname, '../../../../..'); // lines/stable-3_5_0
const ROOT = path.resolve(LINE, '../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 700) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const NATIVE = '/management/importexport/plugin/NativeImportExportPlugin';
const LABELS = {
    ojs: {exportTab: 'Export Articles', exportBtn: 'Export Articles', results: 'Import Results', el: 'article', els: 'articles', landing: 'article/view', section: 'ART', table: 'journal_id'},
    omp: {exportTab: 'Export', exportBtn: 'Export Submissions', results: 'Results', el: 'monograph', els: 'monographs', landing: 'catalog/book', table: 'press_id'},
    ops: {exportTab: 'Export Preprints', exportBtn: 'Export Preprints', results: 'Import Results', el: 'preprint', els: 'preprints', landing: 'preprint/view', section: 'PRE', table: 'server_id'},
};
const PEOPLE = {
    m: [['manager'], 'Mona', 'Manager'], e: [['editor'], 'Edda', 'Editor'], p: [['productionEditor'], 'Pia', 'Production'], a: [['author'], 'Ada', 'Lovelace'],
    r: [['externalReviewer'], 'Rex', 'Reviewer'],
};

function make(app, part) {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const L = LABELS[app.name];
    const K = {app, part, L, isOJS, isOMP, isOPS, facts: {run: RUN, app: app.name, part}};
    let n = 0;
    K.fact = (k, v) => { K.facts[k] = v === undefined ? null : v; record(`facts-${part}`, K.facts); console.log(`[k2 ${RUN} ${app.name}] ${part}.${k}: ${JSON.stringify(v === undefined ? null : v).slice(0, 2500)}`); return v; };
    K.cu = (c, p = '') => app.url(`/index.php/${c.t || c}/en${p}`);

    // ------------------------------------------------------------------ seeds
    K.context = async (k, {users = ['m', 'a'], context = {}, extraUsers = [], ...more} = {}) => {
        const t = tag(`u63vk2${k}`);
        const body = {tag: t, context: {name: `U63 K2 ${k} ${t}`, acronym: `K2${k}`.toUpperCase().slice(0, 8), contactName: 'Pat Principal', contactEmail: `${t}pc@mail.test`, ...context},
            users: [...users.map((u) => ({username: `${t}${u}`, roles: PEOPLE[u][0], givenName: PEOPLE[u][1], familyName: PEOPLE[u][2], email: `${t}${u}@mail.test`})), ...extraUsers.map((f) => f(t))], ...more};
        if (isOPS && !body.sections) body.sections = [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0}];
        const r = await app.api.createContext(body);
        return {t, id: r.contextId || r.id, m: `${t}m`};
    };
    K.sub = async (c, k, title, extra = {}) => {
        const r = await app.api.createSubmission({tag: `${c.t}${k}`, context: c.t, submitter: `${c.t}a`, title, ...extra});
        const id = Number(r.submissionId || r.id);
        return {c, id, title, pub: Number(r.publicationId || sql(app, `select current_publication_id from submissions where submission_id=${id}`))};
    };
    /** A submission of the app's own published kind. */
    K.publishedSpec = (issue) => (isOJS ? {files: [{file: 'article.pdf'}], decisions: ['skipExternalReview', 'sendToProduction'], galleys: [{label: 'PDF', file: 'article.pdf'}], published: true, issue}
        : isOMP ? {files: [{file: 'article.pdf'}], decisions: ['skipExternalReview', 'sendToProduction'], publicationFormats: [{name: 'PDF', file: 'article.pdf'}], published: true}
            : {galleys: [{label: 'PDF', file: 'preprint.pdf'}], published: true});
    K.plainFiles = isOPS ? {} : {files: [{file: 'article.pdf'}]};

    // ------------------------------------------------------------------ the stored side, beside the screens
    K.rows = (c) => sql(app, `select s.submission_id || ' stage ' || s.stage_id || ' status ' || s.status || ' pubstatus ' || coalesce((select p.status::text from publications p where p.publication_id=s.current_publication_id), 'none') || ' "' || coalesce((select setting_value from publication_settings ps where ps.publication_id=s.current_publication_id and setting_name='title' order by locale limit 1), '-') || '"' from submissions s where s.context_id=${c.id} order by s.submission_id`).split('\n').filter(Boolean);
    K.count = (c) => Number(sql(app, `select count(*) from submissions where context_id=${c.id}`));
    K.issues = (c) => (isOJS ? sql(app, `select issue_id || ': ' || coalesce(volume::text,'-') || '/' || coalesce(number,'-') || '/' || coalesce(year::text,'-') || case when published=1 then ' published' else ' unpublished' end || ' articles ' || (select count(*) from publication_settings ps where ps.setting_name='issueId' and ps.setting_value=i.issue_id::text) from issues i where journal_id=${c.id} order by issue_id`).split('\n').filter(Boolean) : undefined);
    K.sections = (c) => sql(app, `select s.${isOMP ? 'series_id' : 'section_id'} || ': ' || coalesce((select string_agg(setting_name || '=' || coalesce(setting_value, ''), '; ' order by setting_name) from ${isOMP ? 'series_settings' : 'section_settings'} x where x.${isOMP ? 'series_id=s.series_id' : 'section_id=s.section_id'} and setting_name in ('title','abbrev','identifyType')), '-')${isOMP ? " || ' path ' || coalesce(path,'-')" : ''} || ' seq ' || seq from ${isOMP ? 'series' : 'sections'} s where ${L.table}=${c.id} order by 1`).split('\n').filter(Boolean);

    // ------------------------------------------------------------------ a browser
    K.session = async (username, c) => {
        const {page, close, context} = await launch(app);
        page.setDefaultTimeout(T);
        const S = {page, context, close, asked: [], errors: []};
        page.on('dialog', async (d) => { S.asked.push({type: d.type(), message: flat(d.message(), 300)}); await (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}); });
        page.on('pageerror', (e) => S.errors.push({script: flat(e.message, 300), url: rel(page.url())}));
        page.on('response', (r) => { if (r.status() >= 500) S.errors.push({status: r.status(), method: r.request().method(), url: rel(r.url()).split('?')[0]}); });
        S.as = async (u, ctx) => { await signIn(page, u, {contextPath: ctx.t}); await idle(page).catch(() => {}); };
        if (username) await S.as(username, c);
        S.settle = async (ms = 500) => { await idle(page).catch(() => {}); await sleep(ms); };
        S.go = async (u) => { await page.goto('about:blank'); const r = await page.goto(u); await S.settle(300); return r ? r.status() : null; };
        S.snap = async (name, {png = true} = {}) => {
            const k = `${part}-${String(++n).padStart(2, '0')}-${name}`; let s;
            try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300), text: {}, notices: []}; }
            record(k, s); if (png) await shot(page, k).catch(() => {});
            return {...s, file: k, said: (s.notices || []).map((x) => flat(x.text || x.message || x, 300))};
        };
        S.step = async (key, fn) => {
            const t0 = Date.now(), e0 = S.errors.length;
            let v;
            try { v = await fn(); } catch (e) { v = {FAILED: flat(e.stack || e.message, 700)}; console.log(`[k2 ${RUN} ${app.name}] ${part}.${key} FAILED`); await S.snap(`FAILED-${key.replace(/\W+/g, '-')}`).catch(() => {}); }
            if (S.errors.length > e0 && v && typeof v === 'object' && !Array.isArray(v)) v.crash = S.errors.slice(e0);
            K.fact(key, v);
            console.log(`[k2 ${RUN} ${app.name}] ${part}.${key} ${Math.round((Date.now() - t0) / 1000)}s`);
            return v;
        };

        // -------------------------------------------------------------- the tool page
        const X = S.x = {};
        X.form = () => page.locator('#importXmlForm');
        X.tabs = () => page.locator('#importExportTabs > ul [role="tab"], #importExportTabs [role="tablist"] > [role="tab"]').evaluateAll((ts) => ts.map((t) => `${t.innerText.replace(/\s+/g, ' ').trim()}${t.getAttribute('aria-selected') === 'true' ? '*' : ''}`));
        X.tab = (name, i = 0) => page.locator('#importExportTabs > ul [role="tab"]').filter({hasText: new RegExp(`^\\s*${name}(\\s*Close)?\\s*$`)}).nth(i);
        X.panel = () => page.locator('#importExportTabs > [role="tabpanel"]:visible').first();
        X.panelText = async (m = 3000) => flat(await X.panel().innerText().catch(() => null), m);
        /** A results panel as read: the text, its headings in bold, its lines. */
        X.results = async () => ({text: await X.panelText(3000), headings: (await X.panel().locator('b, strong, h1, h2, h3, h4').allInnerTexts().catch(() => [])).map((x) => flat(x, 80)), lines: (await X.panel().locator('li').allInnerTexts().catch(() => [])).map((x) => flat(x, 500))});
        X.ready = async () => { await page.locator('#importExportTabs').waitFor({timeout: T}); await page.locator('#import-tab .pkp_controller_fileUpload:not(.loading)').waitFor({state: 'attached', timeout: 15_000}).catch(() => {}); await S.settle(500); };
        X.open = async (c) => { const st = await S.go(K.cu(c, NATIVE)); await X.ready(); return st; };
        X.openFromMenu = async (c) => {
            await S.go(K.cu(c, '/dashboard/editorial'));
            await page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('link', {name: 'Tools', exact: true}).first().click();
            await page.waitForURL(/management\/tools/, {timeout: T}); await S.settle(500);
            const link = page.getByRole('link', {name: 'Native XML Plugin', exact: true}).first(); await link.click(); await X.ready();
        };
        X.box = () => X.form().evaluate((f) => {
            const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const vis = (e) => !!(e && (e.offsetWidth || e.offsetHeight));
            const add = f.querySelector('.pkp_uploader_button_add'), change = f.querySelector('.pkp_uploader_button_change'), err = f.querySelector('.pkpUploaderError'), name = f.querySelector('.pkpUploaderFilename');
            return {text: t(f), error: vis(err) ? t(err) : null, file: vis(name) ? t(name) : null, button: vis(change) ? t(change) : vis(add) ? t(add) : null, held: !!(f.querySelector('[name=temporaryFileId]') || {}).value};
        }).catch(() => null);
        /** The file chosen through the button's own file picker. */
        X.choose = async (file) => {
            let started = false; const onReq = (r) => { if (r.url().includes('uploadImportXML')) started = true; };
            page.on('request', onReq);
            const up = page.waitForResponse((r) => r.url().includes('uploadImportXML'), {timeout: 60_000}).catch(() => null);
            const fcP = page.waitForEvent('filechooser', {timeout: 10_000}).catch(() => null);
            await X.form().locator('.pkp_uploader_button:visible').first().click({force: true}).catch(() => {});
            const fc = await fcP;
            if (fc) await fc.setFiles(file); else await X.form().locator('input[type=file]').first().setInputFiles(file);
            for (let i = 0; i < 8 && !started; i++) await sleep(250);
            const r = started ? await up : null; page.off('request', onReq);
            await S.settle(600);
            return {via: fc ? 'file picker' : 'input', upload: started ? (r ? r.status() : 'no answer') : 'nothing sent', ...(await X.box())};
        };
        X.press = async () => {
            const before = (await X.tabs()).length, a0 = S.asked.length, seen = [];
            const onResp = (r) => { const m = r.url().match(/NativeImportExportPlugin\/(importBounce|import)\b/); if (m) seen.push(`${m[1]} ${r.status()}`); };
            page.on('response', onResp);
            await X.form().getByRole('button', {name: 'Import', exact: true}).click();
            for (let i = 0; i < 120; i++) {
                await sleep(500);
                if ((await X.tabs()).length > before && (/completed|failed|imported/i.test((await X.panelText()) || '') || seen.some((x) => /^import [45]/.test(x)))) break;
                if (i === 11 && (await X.tabs()).length === before) break;
            }
            await S.settle(600); page.off('response', onResp);
            const tabs = await X.tabs();
            return {requests: seen, tabs, added: tabs.length - before, asked: S.asked.slice(a0), ...(tabs.length > before ? await X.results() : {})};
        };
        /** A file imported from a freshly opened page; the submissions before and after. */
        X.import = async (c, file, name, {open = true, png = true} = {}) => {
            const before = K.rows(c); const log = serverLog(app), from = log.mark();
            if (open) await X.open(c);
            const up = await X.choose(file);
            const p = await X.press();
            const s = await S.snap(name, {png});
            const after = K.rows(c);
            return {file: path.basename(file), up: up.upload === 200 ? undefined : up, ...p, added: undefined, tabsAdded: p.added, notices: s.said, screen: s.file, newRows: after.filter((r) => !before.includes(r)), count: `${before.length} -> ${after.length}`,
                log: log.since(from, {only: `/${c.t}/`}).map((l) => flat(l, 260)).filter((l) => !/Deprecated/.test(l)).slice(0, 5)};
        };
        const collect = async (before, name) => {
            for (let i = 0; i < 80; i++) { await sleep(500); if ((await X.tabs()).length > before && /Download|completed|failed/.test((await X.panelText()) || '')) break; }
            await S.settle(400);
            const r = await X.results(); const btn = X.panel().getByRole('button', {name: 'Download Exported File'});
            if (!(await btn.count())) return {...r, file: null};
            const dl = page.waitForEvent('download', {timeout: T}); await btn.first().click(); const d = await dl; const f = outFile(`${part}-${name}.xml`); await d.saveAs(f);
            return {text: r.text, file: f};
        };
        /** Tick the submissions of these ids on the export tab, export, download. */
        X.export = async (c, ids, name) => {
            await X.open(c); await X.tab(L.exportTab).click();
            const t = page.locator('#exportSubmissions-tab'); await t.locator('.listPanel__item').first().waitFor({timeout: T}); await S.settle(500);
            for (const id of ids) await t.locator(`input[type=checkbox][value="${id}"]`).check();
            const before = (await X.tabs()).length;
            await t.getByRole('button', {name: L.exportBtn, exact: true}).click();
            return collect(before, name);
        };
        X.exportIssue = async (c, label, name) => {
            await X.open(c); await X.tab('Export Issues').click();
            const t = page.locator('#exportIssues-tab'); await t.locator('tr.gridRow').first().waitFor({timeout: T}); await S.settle(500);
            await t.locator('tr.gridRow').filter({hasText: label}).locator('input[type=checkbox]').check();
            const before = (await X.tabs()).length;
            await t.getByRole('button', {name: 'Export Issues', exact: true}).click();
            return collect(before, name);
        };

        // -------------------------------------------------------------- the Dashboard and the workflow
        S.view = async (c, view) => {
            await S.go(K.cu(c, `/dashboard/editorial?currentViewId=${view}`)); await page.locator('main table tbody tr').first().waitFor({timeout: T}).catch(() => {}); await S.settle(800);
            return {heading: flat(await page.locator('main h1, main h2').first().innerText().catch(() => null), 80), rows: (await page.locator('main table tbody tr').allInnerTexts().catch(() => [])).map((x) => flat(x, 200))};
        };
        S.workflow = async (c, id, entry, name) => {
            await S.go(K.cu(c, `/dashboard/editorial?workflowSubmissionId=${id}`)); await page.getByRole('dialog').first().waitFor({timeout: T}); await S.settle(1500);
            if (entry) { await page.getByRole('dialog').getByRole('link', {name: entry, exact: true}).last().click(); await S.settle(1500); }
            const s = await S.snap(name || `workflow-${id}`); return {screen: s.file, text: flat(s.text && (s.text.dialog || s.text.main), 1500)};
        };
        return S;
    };

    // ------------------------------------------------------------------ files by hand
    K.read = (f) => fs.readFileSync(f, 'utf8');
    K.write = (name, text) => { const f = outFile(`${part}-${name}`); fs.writeFileSync(f, text); return f; };
    /** The submission elements of a file, each whole. */
    K.blocks = (xml) => [...xml.matchAll(new RegExp(`<${L.el}\\s[\\s\\S]*?</${L.el}>`, 'g'))].map((m) => m[0]);
    /** The file's wrapper around these submission elements. */
    K.wrap = (blocks) => `<?xml version="1.0" encoding="utf-8"?>\n<${L.els} xmlns="http://pkp.sfu.ca" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://pkp.sfu.ca native.xsd">\n${blocks.join('\n')}\n</${L.els}>\n`;
    K.cliImport = (file, c, user) => {
        const r = cli(app, 'tools/importExport.php', ['NativeImportExportPlugin', 'import', file, c.t, '--user_name', user]);
        const clean = (s) => s.replace(/\x1b\[[0-9;]*m/g, '').split('\n').map((l) => l.trim()).filter((l) => l && !/tempnam|Deprecated/.test(l));
        return {code: r.code, stdout: clean(r.stdout).slice(0, 25), stderr: clean(r.stderr).slice(0, 6)};
    };
    /** Submissions 1 to n of the version's dataset 1 in one file, or null where it is not loaded. Reads only. */
    K.exportDataset = (n) => {
        const config = path.join(app.root, 'config.test.ds1.inc.php'); if (!fs.existsSync(config)) return null;
        const f = outFile(`${part}-dataset.xml`); fs.rmSync(f, {force: true});
        spawnSync('php', ['tools/importExport.php', 'NativeImportExportPlugin', 'export', f, 'publicknowledge', L.els, ...Array.from({length: n}, (_, i) => String(i + 1))], {cwd: app.root, env: {...process.env, PKP_CONFIG_FILE: config}, encoding: 'utf8', timeout: 240_000});
        return fs.existsSync(f) ? f : null;
    };
    /** A submission exported by the slot's own 3.4 line (its dataset 1), or null where the line is not provisioned. Reads only. */
    K.export34 = (id) => {
        const root = path.join(ROOT, 'checkouts/stable-3_4_0', app.name), config = path.join(root, 'config.test.ds1.inc.php');
        if (!fs.existsSync(config) || !fs.existsSync('/usr/bin/php8.2')) return null;
        const f = outFile(`${part}-v34-${id}.xml`); fs.rmSync(f, {force: true});
        spawnSync('/usr/bin/php8.2', ['tools/importExport.php', 'NativeImportExportPlugin', 'export', f, 'publicknowledge', L.els, String(id)], {cwd: root, env: {...process.env, PKP_CONFIG_FILE: config}, encoding: 'utf8', timeout: 120_000});
        return fs.existsSync(f) ? f : null;
    };
    return K;
}

module.exports = {make, T, RUN, LINE, ROOT, LABELS, NATIVE, sleep, flat, rel};
