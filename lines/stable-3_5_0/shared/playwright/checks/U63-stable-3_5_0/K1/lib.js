// Helpers of k1.js (U63 on stable-3_5_0, claim check K1: the Tools page, its list, a tool's page; the PubMed tool). Requiring this file runs nothing.
const fs = require('fs');
const path = require('path');
const {chromium} = require('@playwright/test');
const kit = require('../../../probe');
const {launch, signIn, screen, shot, record, idle, tag, sql, cli, outFile, serverLog} = kit;

const T = 60_000; // a busy machine: several checkers share each app's server
const RUN = process.env.PROBE_RUN || 's0';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/127[^/]+/, '');
const DENIED = /does not have access to this operation/i;
/** Every tool of each app: the address's last word and the name the list gives. */
const TOOLS = {
    ojs: {NativeImportExportPlugin: 'Native XML Plugin', UserImportExportPlugin: 'Users XML Plugin', PubMedExportPlugin: 'PubMed XML Export Plugin', DOAJExportPlugin: 'DOAJ Export Plugin', CrossrefExportPlugin: 'Crossref XML Export Plugin', DataciteExportPlugin: 'DataCite Export/Registration Plugin'},
    omp: {NativeImportExportPlugin: 'Native XML Plugin', UserImportExportPlugin: 'Users XML Plugin', Onix30ExportPlugin: 'ONIX 3.0 Monograph Export Plugin', CSVImportExportPlugin: 'Tab Delimited Content Import Plugin'},
    ops: {NativeImportExportPlugin: 'Native XML Plugin', CrossrefExportPlugin: 'Crossref XML Export Plugin'},
};
/** One account per role an app ships, its permission level in the name. */
const PEOPLE = {
    m: ['manager', 'Mona', 'Manager'], e: ['editor', 'Edda', 'Editor'], p: ['productionEditor', 'Pia', 'Production'], s: ['sectionEditor', 'Sami', 'Section'], g: ['guestEditor', 'Gus', 'Guest'],
    c: ['copyeditor', 'Cleo', 'Copy'], f: ['funding', 'Fay', 'Funding'], b: ['editorialBoardMember', 'Bo', 'Board'], a: ['author', 'Ada', 'Lovelace'], r: ['externalReviewer', 'Rex', 'Reviewer'], i: ['internalReviewer', 'Ira', 'Internal'],
    d: ['reader', 'Rae', 'Reader'], u: ['subscriptionManager', 'Sue', 'Subscription'],
};
const ROLES = {ojs: 'mepsgcfbardu', omp: 'mepscfbarid', ops: 'msbad'};

function make(app, part) {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const K = {app, part, isOJS, isOMP, isOPS, tools: TOOLS[app.name], roles: [...ROLES[app.name]], facts: {run: RUN, app: app.name, part}};
    let n = 0;
    K.fact = (k, v) => { K.facts[k] = v === undefined ? null : v; record(`facts-${part}`, K.facts); console.log(`[k1 ${RUN} ${app.name}] ${part}.${k}: ${JSON.stringify(v === undefined ? null : v).slice(0, 1800)}`); return v; };

    // ------------------------------------------------------------------ seeds
    K.context = async (k, {users = ['m', 'a'], context = {}, ...more} = {}) => {
        const t = tag(`u63vk1${k}`);
        const body = {tag: t, context: {name: `U63 K1 ${k} ${RUN}`, acronym: `K1${k}`.toUpperCase().slice(0, 8), contactName: 'Pat Principal', contactEmail: `${t}pc@mail.test`, country: 'CA', ...context},
            users: users.map((u) => ({username: `${t}${u}`, roles: [PEOPLE[u][0]], givenName: PEOPLE[u][1], familyName: PEOPLE[u][2], email: `${t}${u}@mail.test`})), ...more};
        const r = await app.api.createContext(body);
        kit.note(`[${app.name}] part ${part}: ${t}`);
        return {t, id: r.contextId || r.id, m: `${t}m`, issues: r.issues};
    };
    K.sub = async (c, k, title, extra = {}) => {
        const r = await app.api.createSubmission({tag: `${c.t}${k}`.slice(0, 32), context: c.t, submitter: `${c.t}a`, title, ...extra});
        const id = Number(r.submissionId || r.id);
        return {id, title, pub: Number(r.publicationId || sql(app, `select current_publication_id from submissions where submission_id=${id}`))};
    };
    K.rows = (q, a = app) => sql(a, q).split('\n').filter(Boolean);
    K.cli = (args, a = app) => {
        const r = cli(a, 'tools/importExport.php', args);
        const clean = (s) => String(s || '').replace(/\x1b\[[0-9;]*m/g, '').split('\n').map((l) => l.trimEnd()).filter((l) => l.trim() && !/Deprecated|tempnam/.test(l)).map((l) => l.slice(0, 400));
        return {code: r.code, stdout: clean(r.stdout).slice(0, 60), stderr: clean(r.stderr).slice(0, 8)};
    };

    // ------------------------------------------------------------------ a browser
    /** One signed-in browser; `on` is the fleet's app or a copy's. */
    K.session = async (username, c, on = app) => {
        const {page, close, context} = await launch(on);
        page.setDefaultTimeout(T);
        const S = {page, context, close, asked: [], errors: [], accept: true, unload: 'leave'};
        page.on('dialog', async (d) => {
            const yes = d.type() === 'beforeunload' ? S.unload === 'leave' : S.accept;
            S.asked.push({type: d.type(), message: flat(d.message(), 300), answered: yes ? 'OK' : 'Cancel'});
            await (yes ? d.accept() : d.dismiss()).catch(() => {});
        });
        page.on('pageerror', (e) => S.errors.push({script: flat(e.message, 300)}));
        page.on('response', (r) => { if (r.status() >= 500) S.errors.push({status: r.status(), method: r.request().method(), url: rel(r.url()).split('?')[0].replace(/^\/index\.php\/[^/]+(\/en)?/, '')}); });
        S.cu = (ctx, p = '') => on.url(`/index.php/${ctx.t || ctx}/en${p}`);
        S.as = async (u, ctx) => { await signIn(page, u, ctx ? {contextPath: ctx.t || ctx} : {}); await idle(page).catch(() => {}); };
        S.settle = async (ms = 400) => { await idle(page).catch(() => {}); await sleep(ms); };
        S.go = async (u) => { let r = null; try { r = await page.goto(u); } catch (e) { S.goError = flat(e.message, 120); } await S.settle(200); S.last = r; return r ? r.status() : S.goError; };
        S.snap = async (name, {png = true} = {}) => {
            const k = `${part}-${String(++n).padStart(2, '0')}-${name}`; let s;
            try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300), text: {}, notices: []}; }
            record(k, s); if (png) await shot(page, k).catch(() => {});
            return {...s, file: k, said: (s.notices || []).map((x) => flat(x.text || x.message || x, 300))};
        };
        S.step = async (key, fn) => {
            const t0 = Date.now(), e0 = S.errors.length; let v;
            try { v = await fn(); } catch (e) { v = {FAILED: flat(e.stack || e.message, 700)}; console.log(`[k1 ${RUN} ${app.name}] ${part}.${key} FAILED`); await S.snap(`FAILED-${key.replace(/\W+/g, '-').slice(0, 40)}`).catch(() => {}); }
            if (S.errors.length > e0 && v && typeof v === 'object' && !Array.isArray(v)) v.crash = S.errors.slice(e0);
            K.fact(key, v); console.log(`[k1 ${RUN} ${app.name}] ${part}.${key} ${Math.round((Date.now() - t0) / 1000)}s`); return v;
        };
        const quick = async (sel) => ((await page.locator(sel).count().catch(() => 0)) ? flat(await page.locator(sel).first().innerText({timeout: 3000}).catch(() => null), 200) : null);
        S.nav = () => page.getByRole('navigation', {name: 'Site Navigation'});
        /** The side menu's top level, and whether "Tools" and "Settings" are on it. */
        S.menu = async () => {
            if (!(await S.nav().count().catch(() => 0))) return {menu: false};
            const x = (await S.nav().first().locator('a, button, [role=button], [role=treeitem]').allInnerTexts().catch(() => [])).map((t) => flat(t, 60)).filter(Boolean);
            return {menu: true, tools: x.includes('Tools'), settings: x.includes('Settings'), top: x.slice(0, 40)};
        };
        /** What the address on screen answered and shows. */
        S.what = async () => {
            const r = S.last; const body = (await page.locator('body').innerText().catch(() => '')) || '';
            return {status: r ? r.status() : null, type: r ? (r.headers()['content-type'] || null) : null, url: rel(page.url()).replace(/^\/index\.php\/[^/]+/, '').slice(0, 160), h1: (await page.locator('h1').allInnerTexts().catch(() => [])).map((t) => flat(t, 100)), trail: await quick('.app__breadcrumbs'),
                denied: DENIED.test(body) || undefined, login: /\/login/.test(page.url()) || undefined, menu: !!(await S.nav().count().catch(() => 0)), links: await page.locator('a').count().catch(() => null), body: flat(body, 220)};
        };
        S.brief = async () => { const w = await S.what(); return w.denied ? `denied ${w.status} ${w.url.split('?')[0]}` : w.login ? `login ${w.status}` : w.type && /json/.test(w.type) ? `raw text ${w.status}` : !w.body ? `blank ${w.status}` : `${w.status} "${w.h1.join('|')}"${w.trail ? ` trail "${w.trail}"` : ''}`; };
        /** The Tools list as it stands on the page. */
        S.list = async () => { await page.locator('.pkp_page_importexport_plugins li').first().waitFor({timeout: 15_000}).catch(() => {}); return (await page.locator('.pkp_page_importexport_plugins li').allInnerTexts()).map((t) => flat(t, 260)); };
        S.names = async () => (await S.list()).map((t) => t.split(':')[0]);
        S.tabs = (sel = '#managementTabs, #importExportTabs, #exportTabs') => page.locator(sel).first().locator('> ul > li, > ul [role=tab]').evaluateAll((ts) => [...new Set(ts.filter((t) => t.tagName === 'LI'))].map((t) => `${t.textContent.replace(/\s+/g, ' ').trim()}${t.getAttribute('aria-selected') === 'true' ? '*' : ''}`)).catch(() => []);
        /** The Tools page through the side menu. */
        S.openTools = async (c) => { if (!(await S.nav().count().catch(() => 0)) || /management\/tools/.test(page.url())) await S.go(S.cu(c, '/dashboard/editorial')); const landed = page.waitForResponse((r) => r.request().resourceType() === 'document' && /management\/tools/.test(r.url()), {timeout: T}); await S.nav().getByRole('link', {name: 'Tools', exact: true}).first().click(); await landed; await page.waitForLoadState('load'); await S.list(); await S.settle(300); };
        S.plugin = async (c, name) => { const st = await S.go(S.cu(c, `/management/importexport/plugin/${name}`)); return st; };
        /** What a full Chromium draws at an address (the headless shell draws an empty error answer as a blank page). */
        S.full = async (url, name, act) => {
            const b = await chromium.launch({channel: 'chromium', headless: true});
            try { const x = await b.newContext({storageState: await context.storageState(), viewport: {width: 1280, height: 900}}); const p = await x.newPage(); const r = await p.goto(url).catch((e) => ({status: () => flat(e.message, 100)})); if (act) await act(p); await sleep(1200); await p.screenshot({path: outFile(`${part}-full-${name}.png`)}); return {status: r && r.status(), text: flat(await p.evaluate(() => document.body && document.body.innerText).catch((e) => e.message), 300)}; } finally { await b.close(); }
        };
        /** Settings › Website › "Plugins": the "Import/Export Plugins" rows and the named rows of other groups. */
        S.plugins = async (c) => {
            await S.go(S.cu(c, '/management/settings/website')); await page.locator('#plugins-button').click(); const g = page.locator('[id^="component-grid-settings-plugins-settingsplugingrid"]').first(); await g.locator('tr.gridRow').first().waitFor({timeout: T}); await S.settle(500);
            return g.evaluate((grid) => { const x = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const out = {}; for (const tb of grid.querySelectorAll('tbody.category_grid_body')) { const rows = [...tb.querySelectorAll('tr.gridRow')]; const name = x(rows[0]); const list = rows.slice(1).map((r) => { const b = r.querySelector('input[type=checkbox]'); return {id: r.id.replace(/^.*-row-/, ''), name: x(r.querySelector('td .label')) || x(r.querySelector('td')), box: b ? `${b.checked ? 'ticked' : 'unticked'}${b.disabled ? ', locked' : ''}` : 'none', arrow: !!r.querySelector('a.show_extras, a.hide_extras')}; }); const keep = /^Import\/Export/.test(name) ? list : list.filter((r) => /doaj|crossref|datacite|pubmed|xml/i.test(r.name)); if (keep.length || /^Import\/Export/.test(name)) out[name] = keep; } return out; });
        };
        S.pluginRow = (id) => page.locator('[id^="component-grid-settings-plugins-settingsplugingrid"]').first().locator(`tr.gridRow[id$="-row-${id}"]`).first();

        // ---------------------------------------------------------------- the PubMed tool
        const P = S.p = {};
        const PUB = '/management/importexport/plugin/PubMedExportPlugin';
        P.url = (c) => S.cu(c, PUB);
        P.box = () => page.locator('#pubmedSettingsForm input[name=nlmTitle], #pubmedSettingsForm input[id^=nlmTitle]').first();
        P.value = () => P.box().inputValue({timeout: 5000}).catch(() => null);
        P.open = async (c) => { const st = await S.go(P.url(c)); await P.box().waitFor({timeout: 15_000}).catch(() => {}); await S.settle(300); return st; };
        P.tab = (name) => page.locator('#exportTabs > ul > li').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)}).first();
        P.art = () => page.locator('#exportSubmissions-tab'); P.iss = () => page.locator('#exportIssues-tab');
        P.articles = async (c) => { if (c) await P.open(c); await P.tab('Export Articles').click(); await P.art().locator('.listPanel__item, .listPanel__empty').first().waitFor({timeout: T}).catch(() => {}); await S.settle(500); };
        P.issues = async (c) => { if (c) await P.open(c); await P.tab('Export Issues').click(); await P.iss().locator('tr.gridRow, tbody.empty').first().waitFor({timeout: T}).catch(() => {}); await S.settle(500); };
        P.read = () => P.art().evaluate((el) => {
            const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null), vis = (e) => !!(e && e.offsetParent !== null);
            const items = [...el.querySelectorAll('.listPanel__item')].map((li) => `${li.querySelector('input[type=checkbox]').checked ? '[x] ' : ''}${t(li)}`); const pg = el.querySelector('.pkpPagination');
            return {n: items.length, ticked: items.filter((i) => i.startsWith('[x]')).length, items: items.slice(0, 12), buttons: [...el.querySelectorAll('button')].filter(vis).map((b) => `${t(b)}${b.disabled ? ' (disabled)' : ''}`).filter(Boolean), empty: items.length ? undefined : t(el.querySelector('.listPanel__empty') || el.querySelector('.listPanel__body')), pages: pg ? t(pg) : undefined, search: (el.querySelector('input[type=search]') || {}).value};
        });
        P.issueRows = async () => ({cols: (await P.iss().locator('thead th').allInnerTexts()).map((t) => flat(t, 40)), rows: (await P.iss().locator('tr.gridRow').allInnerTexts()).map((t) => flat(t, 120)), links: (await P.iss().locator('tr.gridRow a').allInnerTexts()).map((t) => flat(t, 80)), button: (await P.iss().locator('button:visible').allInnerTexts()).map((t) => flat(t, 40))});
        P.tick = async (...ids) => { for (const id of ids) await P.art().locator(`input[type=checkbox][value="${id}"]`).check(); };
        P.tickIssue = async (...labels) => { for (const l of labels) await P.iss().locator('tr.gridRow').filter({hasText: l}).locator('input[type=checkbox]').check(); };
        /** What one press did: the post's answer, the file it downloaded or the page it ended on. */
        P.after = async (name, act, {wait = 25_000} = {}) => {
            const o = {}; const a0 = S.asked.length; const log = serverLog(on), from = log.mark();
            const answer = page.waitForResponse((r) => r.request().method() === 'POST' && /PubMedExportPlugin\/export(Submissions|Issues)/.test(r.url()), {timeout: wait}).catch(() => null);
            const dl = page.waitForEvent('download', {timeout: wait}).catch(() => null);
            await act(); const r = await answer;
            if (!r) { o.post = 'nothing sent'; const s = await S.snap(name); o.screen = s.file; return o; }
            const h = r.headers(); o.post = {op: r.url().split('/').pop(), status: r.status(), type: h['content-type'] || null, attachment: (h['content-disposition'] || '').replace(/\d{8}-\d{6}/, '{date}') || null};
            if (h['content-disposition']) { const d = await dl; const f = outFile(`${part}-${name}.xml`); await d.saveAs(f); o.name = d.suggestedFilename(); o.file = K.pubmed(fs.readFileSync(f, 'utf8')); await sleep(500); o.stays = (await S.tabs()).join(' ');  const s = await S.snap(name); o.screen = s.file; o.notices = s.said; } else {
                await page.waitForLoadState('load').catch(() => {}); await sleep(600); const s = await S.snap(name); o.screen = s.file; const body = await page.locator('body').innerText().catch(() => ''); const at = body.search(/Invalid XML:/);
                o.page = {url: rel(page.url()).replace(/^\/index\.php\/[^/]+/, ''), headings: await page.locator('h1, h2, h3').allInnerTexts(), menu: !!(await S.nav().count()), links: await page.locator('a').count(), errors: (at < 0 ? body : body.slice(0, at)).split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 12), xml: at < 0 ? null : K.pubmed(body.slice(at))};
            }
            o.asked = S.asked.slice(a0); o.log = log.since(from, {only: `/${S.ctx || ''}`}).map((l) => flat(l.replace(/^\[[^\]]*\]\s*/, ''), 200)).filter((l) => !/Deprecated/.test(l)).slice(0, 4);
            return o;
        };
        P.exportArticles = (name) => P.after(name, () => P.art().getByRole('button', {name: 'Export Articles', exact: true}).click());
        P.exportIssues = (name) => P.after(name, () => P.iss().getByRole('button', {name: 'Export Issues', exact: true}).click());
        P.save = async () => { const w = page.waitForResponse((r) => r.request().method() === 'POST' && /verb=save/.test(r.url()), {timeout: 15_000}).catch(() => null); await page.locator('#pubmedSettingsForm').getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await S.settle(700); const s = await S.snap('save'); return {answer: r && r.status(), notices: s.said, samePage: await P.value(), screen: s.file}; };
        if (c) S.ctx = c.t || c;
        if (username) await S.as(username, c);
        return S;
    };
    /** A PubMed file in short, field by field. */
    K.pubmed = (x) => {
        const un = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); const all = (e) => [...x.matchAll(new RegExp(`<${e}(?:\\s[^>]*)?>([\\s\\S]*?)</${e}>`, 'g'))].map((m) => un(m[1]).trim());
        return {doctype: (x.match(/<!DOCTYPE[^>]*>/) || [])[0], articles: (x.match(/<Article>/g) || []).length, journal: [...new Set(all('JournalTitle'))], publisher: [...new Set(all('PublisherName'))], issn: [...new Set(all('Issn'))], pubDates: (x.match(/<PubDate/g) || []).length, titles: [...all('ArticleTitle'), ...all('VernacularTitle').map((t) => `vernacular: ${t}`)], copyright: all('CopyrightInformation'), coi: all('CoiStatement'), authors: all('LastName'), objects: [...x.matchAll(/<Object Type="(\w+)"/g)].map((m) => m[1]), order: [...new Set([...x.matchAll(/^\s{4}<(\w+)/gm)].map((m) => m[1]))]};
    };
    return K;
}

module.exports = {make, T, RUN, TOOLS, PEOPLE, sleep, flat, rel};
