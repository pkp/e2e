// U20 claim check, chunk I0101: what the 3.5 check and pkp-lib#5655's report left owing on `main` (MAINTENANCE "Incidentals").
// Spec: docs/specs/U20-search-engine-metadata-and-analytics.md, Rules 2b, 4, 5, 7-11, 19, 20; Settings 14; register A2, OPS1.
//
//   PROBE_RUN=r1 PROBE_FEATURE=U20 PROBE_AGENT=ccI0101 node bin/probe.js <app> shared/playwright/checks/U20/I0101/i0101.js
//   (then PROBE_RUN=r2; about ten minutes an app; the apps side by side through bin/par.sh)
// No `bin/app-lock.sh` in front: the script takes the app's shared lock itself, lets a waiting fix trial in after a screen once
// it has held it HOLD seconds, and gives it up once the ownServer() copy of "tongues" stands.
// It needs no other script and no file of another. PART= one or more of (comma separated; default all, this order); each part
// seeds its own scratch contexts (tag prefix u20i01) and reads no other part's:
//   address    a context in English and French and one in English alone, each with an item that has a "URL Path" and one that has
//              none (PDF, HTML; OMP also a chapter page): the sitemap by language, which entries lie outside the sitemap's own
//              folder, every entry of the items opened signed out, the file tags of their pages, the site's index by language
//   analytics  "Google Analytics Plugin" on with a number: every public page read signed out (sitemap entries, the home page's
//              links, the pages that show a file, {OJS} an issue's files, an XML galley, an earlier version's HTML galley), and the
//              file pages per role. Requests to Google are recorded and stopped in the browser: nothing leaves the machine
//   tags       "Description" and "Custom Tags" typed in French alone, then in both, then in English alone, then emptied, the
//              pages read in both languages each time; a context whose primary language is French with English texts alone;
//              "404 Not Found" pages: a context's, the site's, one not enabled publicly, signed out and as the manager
//   window     the Google Analytics window's ways out: nothing changed, changed with the caret in the box and out of it; the
//              Settings Wizard's the same
//   issues     {OJS} issues with a "URL Path"; a back issue, the current one and the last one unpublished, one published again
//   pressfile  {OMP} a file's "Publisher ID" typed, and the sitemap's entry for the file
//   missing    {OMP} a published book's format deleted on screen, its old file addresses and typed ones opened signed out (the 500 "tags" met)
//   create     "Create Journal" ("Create Press", "Create Server"): the languages on arrival; one made with two and one with one
//   tongues    the plugin's description on the Plugins list in every language it is translated into (OMP; seven on OJS and OPS),
//              on an ownServer() copy that has the languages switched on in its database
// Facts: i0101-facts-<run>-<app>.json; screens i0101-<label>-<run>-<app>. No assertions: the script records, the reader judges.
const fs = require('fs');
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {forEachApp, launch, signIn, signOut, shot, record, loc, note, idle, tag, sql, ownServer} = kit;

const ROOT = path.join(__dirname, '../../../../..');
const PARTS = (process.env.PART || 'address,analytics,tags,window,issues,pressfile,missing,create,tongues').split(',');
const RUN = process.env.PROBE_RUN || '';
const T = 30_000;
const NUM = 'G-TEST12345';
const GA = 'Google Analytics Plugin';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '').replace(/^\/index\.php\//, '');

// ------------------------------------------------------------------ the app lock (the pattern of checks/U10/I1230)
const HOLD = 150;
let holder = null, heldSince = 0, appName = null, never = false;
const take = () => new Promise((resolve, reject) => {
    if (never || holder) return resolve();
    const asked = Date.now();
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); console.log(`[i0101] ${appName}: lock held after ${Math.round((heldSince - asked) / 1000)} s`); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
const breathe = async () => { if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } };
const screen = async (...a) => { const s = await kit.screen(...a); await breathe(); return s; };

/** The tags of a page's hidden header, as the source holds them: what this chunk is about. */
function headOf(html) {
    const head = (html.match(/<head[\s\S]*?<\/head>/i) || [''])[0];
    const all = [...head.matchAll(/<(meta|link)\b[^>]*>/gi)].map((m) => m[0]);
    const val = (re) => all.filter((t) => re.test(t)).map((t) => (t.match(/content="([^"]*)"/) || t.match(/content='([^']*)'/) || [])[1]);
    return {generator: val(/name=["']generator/i)[0] || null, robots: val(/name=["']robots/i), description: val(/name=["']description/i), custom: val(/name=["']u20-/i),
        alternates: all.filter((t) => /hreflang/i.test(t)).map((t) => (t.match(/hreflang=["']([^"']*)/i) || [])[1]),
        gtag: (html.match(/https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=/g) || []).length, number: (html.match(/G-TEST\d+/) || [])[0] || null, title: flat((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1], 120)};
}

async function drive(app) {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const T0 = Date.now();
    const fact = (k, v) => { record('i0101-facts', {[k]: v}, {merge: true}); console.log(`[i0101 ${RUN} ${app.name} +${Math.round((Date.now() - T0) / 1000)}s] ${k}`, JSON.stringify(v).slice(0, 700)); };
    await app.api.bootstrapProbe(app.contextPath);
    const M = await launch(app), V = await launch(app);      // M signs in, V is the visitor
    const page = M.page, g = V.page;
    let answer = 'accept'; let dialogs = []; const google = []; let fails = [];
    for (const [who, p] of [['signed in', page], ['visitor', g]]) {
        p.on('dialog', async (d) => { dialogs.push(`${d.type()}: ${flat(d.message(), 160)} -> ${answer}`); await d[answer]().catch(() => {}); });
        p.on('response', (r) => { if (r.status() >= 500 && !/plugin-gallery-grid/.test(r.url())) fails.push(`${who}: ${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 170)}`); });
        p.on('pageerror', (e) => fails.push(`${who}: script ${flat(e.message, 200)} @ ${rel(p.url())}`));
        await p.context().route(/googletagmanager\.com|google-analytics\.com/, (route) => { google.push(route.request().url().slice(0, 90)); route.abort(); });
    }
    const snap = async (name, {p = page, extra = {}, png = true} = {}) => { const s = await screen(p).catch((e) => ({error: flat(e.message)})); record(`i0101-${name}`, {...s, ...extra}); if (png) await shot(p, `i0101-${name}`).catch(() => {}); return s; };
    const wait = async (ms = 600, p = page) => { await idle(p); await sleep(ms); await idle(p); };
    async function part(name, fn, when = true) {
        if (!PARTS.includes(name) || !when) return;
        const o = {}; fails = []; dialogs = [];
        try { await fn(o); } catch (e) { o.FAILED = flat(e.stack, 700); console.log(`[${name} FAILED]`, o.FAILED); await snap(`zz-failed-${name}`); }
        o.crashes = [...new Set(fails)]; fact(name, o);
    }
    const step = async (o, k, fn) => { try { o[k] = await fn(); } catch (e) { o[k] = {FAILED: flat(e.message, 500)}; console.log(`[step ${k} FAILED]`, flat(e.message, 300)); await snap(`zz-step-${k}`); } return o[k]; };

    // ------------------------------------------------------------------ seeding and addresses
    const cu = (c, p = '', l = '') => app.url(`/index.php/${c.path || c}${l ? `/${l}` : ''}${p}`);
    const TWO = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']};
    async function world(key, extra = {}) {
        const p = tag('u20i01').slice(0, 20) + key; const {context = {}, ...rest} = extra;
        const r = await app.api.createContext({tag: p, context: {name: `I0101 ${key} ${p}`, acronym: 'KIO', country: 'CA', ...context},
            users: [['mg', 'manager', 'Mona'], ['au', 'author', 'Ada'], ['rd', 'reader', 'Rita']].map(([k, role, n]) => ({username: `${p}${k}`, roles: [role], givenName: n, familyName: 'Person'})), ...rest});
        note(`I0101 [${app.name}] ${RUN} ${key}: scratch context ${p}`);
        return {path: p, id: r.contextId, subs: {}, issues: r.issues || []};
    }
    const ISSUE = {volume: 1, number: 1, year: 2024};
    async function sub(C, key, spec) {
        const r = await app.api.createSubmission({tag: `${C.path}s${Object.keys(C.subs).length}`, context: C.path, submitter: `${C.path}au`, title: `${key} ${C.path}`, published: true, ...(isOJS ? {issue: ISSUE} : {}), ...spec});
        C.subs[key] = {id: r.submissionId, pub: r.publicationId, galleys: r.galleys, formats: r.publicationFormats, chapters: r.chapters}; return C.subs[key];
    }
    const PDF = isOPS ? 'preprint.pdf' : 'article.pdf', HTML = isOPS ? 'preprint.html' : isOMP ? 'press.html' : 'article.html';
    const files = (list) => (isOMP ? {publicationFormats: list.map(([name, file, x = {}]) => ({name, file, ...x}))} : {galleys: list.map(([label, file, x = {}]) => ({label, file, ...x}))});
    const itemPath = (id) => `${isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/'}${id}`;
    const visitor = async () => { await g.context().clearCookies(); };
    const as = async (C, who) => { answer = 'accept'; await signIn(page, who === 'admin' ? 'admin' : `${C.path}${who}`, {contextPath: C.path}); await idle(page); };

    // ------------------------------------------------------------------ reading
    async function sitemap(C, l = '', {p = g, name = null, index = false} = {}) {
        const url = index ? app.url(`/index.php/index${l ? `/${l}` : ''}/sitemap`) : cu(C, '/sitemap', l); const hops = [];
        const on = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === p.mainFrame()) hops.push(`${r.status()} ${rel(r.url())}`); } catch { /* gone */ } };
        p.on('response', on); const r = await p.goto(url); p.off('response', on);
        const body = await r.text().catch(() => ''); const entries = [...body.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => rel(m[1].replace(/&amp;/g, '&')));
        const o = {hops, landed: rel(p.url()), status: r.status(), root: (body.match(/<(urlset|sitemapindex)\b/) || [])[1] || null, entries};
        if (name) await snap(name, {p, extra: {sitemap: o}, png: false}); return o;
    }
    /** An address opened in the visitor's browser: every hop, where it ends, or the file it saves. */
    async function follow(u, {p = g} = {}) {
        const hops = [], dl = []; const onR = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === p.mainFrame()) hops.push(`${r.status()} ${(r.headers()['content-type'] || '').split(';')[0]} ${rel(r.url())}`); } catch { /* gone */ } };
        const onD = (d) => { dl.push(d.suggestedFilename()); d.cancel().catch(() => {}); };
        await p.goto('about:blank').catch(() => {}); p.on('response', onR); p.on('download', onD);
        await p.goto(/^http/.test(u) ? u : app.url(`/index.php/${u}`)).catch(() => {}); await idle(p).catch(() => {}); await sleep(300); p.off('response', onR); p.off('download', onD);
        return `${u} => ${hops.join(' > ')}${dl.length ? ` [saved ${dl[0]}]` : ` | ${flat(await p.title().catch(() => ''), 90)} | ${flat(await p.locator('h1').first().innerText({timeout: 800}).catch(() => null), 90)}`}`;
    }
    /** A page's source as the browser got it, and what the browser asked Google for. */
    async function src(url, {p = g, name = null, ms = 300} = {}) {
        google.length = 0; const r = await p.goto(url).catch((e) => ({err: flat(e.message, 160)})); await idle(p).catch(() => {}); await sleep(ms);
        if (r.err) return {asked: rel(url), err: r.err};
        const html = await r.text().catch(() => ''); const o = {asked: rel(url), status: r.status(), landed: rel(p.url()), ...headOf(html), google: google.length, first: flat(await p.locator('body').innerText().catch(() => ''), 110)};
        if (name) o.snap = (await snap(name, {p, extra: {head: o}}), name); return o;
    }
    const links = (p, re) => p.locator('a[href]').evaluateAll((l) => l.map((a) => a.href)).then((l) => [...new Set(l)].filter((u) => re.test(u)));

    // ------------------------------------------------------------------ screens
    const siForm = () => page.locator('form').filter({has: page.locator('[id^="searchIndexing-searchDescription-control"]')}).first();
    const box = (f, l) => page.locator(`[id^="searchIndexing-${f}-control-${l}"]`).first();
    async function openIndexing(C) { await page.goto('about:blank'); await page.goto(cu(C, '/management/settings/distribution', 'en')); await idle(page); await page.getByRole('tab', {name: 'Search Indexing', exact: true}).first().click(); await wait(500); }
    async function showOther() { for (const n of ['French', 'English', 'Français', 'Anglais']) { const b = siForm().getByRole('button', {name: n, exact: true}).first(); if (await b.count() && await b.isVisible()) { await b.click(); await sleep(400); return n; } } return null; }
    /** Types {en: [description, tags], fr_CA: […]} on the tab and presses "Save"; the boxes read at once and after a reload. */
    async function saveIndexing(C, texts, name) {
        const values = async () => Object.fromEntries(await page.locator('[id^="searchIndexing-"][id*="-control-"]').evaluateAll((l) => l.map((e) => [e.id.replace('searchIndexing-', ''), e.value])));
        await openIndexing(C); const o = {other: await box('searchDescription', 'fr_CA').isVisible().catch(() => false) && await box('searchDescription', 'en').isVisible().catch(() => false) ? 'both shown' : await showOther()};
        for (const [l, [d, t]] of Object.entries(texts)) { await box('searchDescription', l).fill(d, {timeout: 8000}); await box('customHeaders', l).fill(t, {timeout: 8000}); }
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts\//.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await siForm().getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; o.status = r && r.status();
        o.says = flat(await siForm().locator('[role="status"]').filter({hasText: /\S/}).first().innerText({timeout: 5000}).catch(() => null)); o.atOnce = await values(); await snap(`${name}-saved`);
        await openIndexing(C); o.afterReload = await values(); return o;
    }
    const pRow = (name) => page.locator('tr.gridRow').filter({hasText: name}).first();
    async function openPlugins(C, wizard = false) {
        await page.goto('about:blank');
        if (wizard) { await page.goto(app.url(`/index.php/index/en/admin/wizard/${C.id}`)); await idle(page); await page.getByRole('tab', {name: 'Plugins', exact: true}).first().click(); }
        else { await page.goto(cu(C, '/management/settings/website')); await idle(page); await page.locator('#plugins-button').click(); }
        await idle(page); await pRow(GA).waitFor({timeout: T}); await sleep(400);
    }

    // ------------------------------------------------------------------ the workflow (checks/U20/SW1231's)
    const fillVersion = async (scope) => { const s = scope.locator('select[name="versionStage"]'); if (await s.isVisible().catch(() => false) && !(await s.inputValue())) await s.selectOption(isOPS ? 'AO' : 'VoR'); const k = scope.locator('select[name="versionIsMinor"]'); if (await k.isVisible().catch(() => false) && !(await k.inputValue())) await k.selectOption('false'); };
    async function secondVersion(C, key, name) {
        await page.goto(cu(C, `/dashboard/editorial?workflowSubmissionId=${C.subs[key].id}&workflowMenuKey=publication_${C.subs[key].pub}_titleAbstract`)); await wait(1500); const o = {};
        await page.getByRole('link', {name: 'Create New Version', exact: true}).or(page.getByRole('button', {name: 'Create New Version', exact: true})).first().click({timeout: T});
        const w = page.getByRole('dialog').filter({has: page.locator('select[name="versionStage"]')}).last(); await w.locator('select[name="versionStage"]').waitFor({timeout: T}); await wait(700); await fillVersion(w);
        const r = page.waitForResponse((x) => /\/publications\/\d+\/version/.test(x.url()) && x.request().method() === 'POST', {timeout: T}); await w.getByRole('button', {name: 'Confirm', exact: true}).click(); o.version = (await r).status(); await w.waitFor({state: 'detached', timeout: T}).catch(() => {}); await wait(1500);
        const controls = page.locator('[data-cy="workflow-controls-right"]'); await controls.getByRole('button', {name: /^(Schedule For Publication|Publish|Post)$/}).first().click({timeout: T});
        const panel = page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'}).last(); const confirm = page.getByRole('dialog').filter({hasText: /Are you sure you want to|make this catalog entry public|requirements have been met/}).last();
        const boxes = panel.locator('select[name="versionStage"], input[name="assignment"]').first(); await boxes.or(confirm).first().waitFor({timeout: T}); await wait(1200);
        if (await boxes.isVisible().catch(() => false)) { await fillVersion(panel); const none = panel.getByRole('radio', {name: "Don't Assign To An Issue"}); if (await none.isVisible().catch(() => false)) await none.check(); await sleep(400); await panel.getByRole('button', {name: 'Confirm', exact: true}).click(); await confirm.waitFor({timeout: T}); }
        await wait(500); const p = page.waitForResponse((x) => /\/publish/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}); await confirm.getByRole('button', {name: /^(Publish|Post)$/}).last().click(); o.publish = (await p).status(); await wait(1200); await snap(`${name}-second-version`); return o;
    }

    try {
        // ============================================================ address
        await part('address', async (o) => {
            for (const [key, context] of [['two', TWO], ['one', {}]]) {
                const C = await world(key, {context, ...(isOJS ? {issues: [{...ISSUE, published: true}]} : {})}); const x = {path: C.path}; o[key] = x;
                const ch = isOMP ? {chapters: [{title: 'Tides', page: true}]} : {};
                await sub(C, 'Bare', {...files([['PDF', PDF], ['HTML', HTML]]), ...ch}); await sub(C, 'Named', {urlPath: 'sea-study', ...files([['PDF', PDF, {urlPath: 'the-pdf'}], ['HTML', HTML]]), ...ch});
                x.ids = {Bare: C.subs.Bare.id, Named: C.subs.Named.id};
                for (const l of key === 'two' ? ['', 'en', 'fr_CA'] : ['']) {
                    await visitor(); const s = await sitemap(C, l, {name: `ad-${key}-${l || 'plain'}`}); const folder = s.landed.replace(/sitemap$/, '');
                    x[l || 'plain'] = {hops: s.hops, folder, entries: s.entries.map((e) => e.replace(`${C.path}`, '~')), outside: s.entries.filter((e) => !`${e}/`.startsWith(folder)).map((e) => e.replace(C.path, '~')), n: s.entries.length};
                    if (l === 'en' || key === 'one') {
                        await visitor(); x.followed = []; for (const e of s.entries.filter((z) => /\/(article|preprint|catalog)\/(view|download|book)\//.test(z))) x.followed.push((await follow(e)).replaceAll(C.path, '~'));
                        for (const k of ['Bare', 'Named']) {
                            await visitor(); await g.goto(cu(C, itemPath(k === 'Named' ? 'sea-study' : C.subs[k].id), key === 'two' ? 'en' : '')); await idle(g); await snap(`ad-${key}-item-${k}`, {p: g});
                            const t = {tags: await g.locator('meta[name="citation_pdf_url"], meta[name="citation_fulltext_html_url"]').evaluateAll((m) => m.map((e) => [e.name, e.content])), links: await g.locator('a.obj_galley_link, .entry_details a[href*="/view/"]').evaluateAll((a) => a.map((e) => [e.innerText.replace(/\s+/g, ' ').trim(), e.href]))};
                            x[`item${k}`] = {tags: [], links: []}; for (const kind of ['tags', 'links']) for (const [n, u] of t[kind]) x[`item${k}`][kind].push(`${n}: ${await follow(u)}`.replaceAll(C.path, '~'));
                            x[`item${k}`].tagsInSitemap = t.tags.map(([n, u]) => `${n} ${s.entries.includes(rel(u)) ? 'listed' : 'not listed'} ${rel(u).replace(C.path, '~')}`);
                        }
                    }
                }
            }
            const own = (e) => e.filter((z) => z.startsWith(`${o.two.path}/`) || z.startsWith(`${o.one.path}/`) || z.startsWith(`${app.contextPath}/`)).map((z) => z.replace(o.two.path, '~two').replace(o.one.path, '~one'));
            o.index = {}; for (const l of ['', 'en', 'fr_CA']) { await visitor(); const s = await sitemap(null, l, {index: true, name: `ad-index-${l || 'plain'}`}); o.index[l || 'plain'] = {hops: s.hops, root: s.root, listed: own(s.entries)}; }
            const fr = await launch(app, {locale: 'fr-CA'}); try { const s = await sitemap(null, '', {index: true, p: fr.page}); o.index.frenchBrowser = {hops: s.hops, listed: own(s.entries)}; } finally { await fr.close(); }
            o.robotsTxt = await (await g.request.get(app.url('/robots.txt'))).text().then((t) => flat(t, 300)).catch((e) => flat(e.message));
        });

        // ============================================================ analytics
        await part('analytics', async (o) => {
            const C = await world('ga', {enableAnnouncements: true, announcements: [{title: 'News', descriptionShort: 'Now.', description: 'Now.'}], navigationMenuItems: [{title: 'Reader notes', path: 'reader-notes', content: 'Notes.'}],
                plugins: {googleanalyticsplugin: {enabled: true, settings: {googleAnalyticsSiteId: NUM}}}, ...(isOJS ? {issues: [{...ISSUE, published: true, galleys: [{label: 'PDF', file: 'article.pdf'}, {label: 'HTML', file: 'article.html'}]}]} : {})});
            await sub(C, 'Item', {...files([['PDF', PDF], ['HTML', HTML], ...(isOJS ? [['XML', 'article.xml']] : [])]), ...(isOMP ? {chapters: [{title: 'Tides', page: true}]} : {})}); await sub(C, 'Older', files([['PDF', PDF], ['HTML', HTML]])); o.path = C.path;
            await visitor(); const s = await sitemap(C); await g.goto(cu(C)); await idle(g); const home = (await links(g, new RegExp(`/${C.path}(/|$)`))).map(rel);
            await g.goto(cu(C, itemPath(C.subs.Item.id))); await idle(g); const item = (await links(g, new RegExp(`/${C.path}/(article|preprint|catalog|issue)/`))).map(rel); let issueLinks = [];
            if (isOJS) { await g.goto(cu(C, `/issue/view/${C.issues[0].id}`)); await idle(g); issueLinks = (await links(g, new RegExp(`/${C.path}/(article|issue)/`))).map(rel); await snap('ga-issue', {p: g}); }
            const extra = ['/about', '/about/privacy', '/about/aboutThisPublishingSystem', '/login/lostPassword', '/user/register', '/search/search?query=tides', '/nosuchpage', itemPath(99999999)].map((p) => `${C.path}${p}`);
            const all = [...new Set([...s.entries, ...home, ...item, ...issueLinks, ...extra])].filter((u) => !/signOut|gateway|#|\/download\//.test(u)); o.pages = [];
            for (const [i, u] of all.entries()) {
                const r = await src(app.url(`/index.php/${u}`), {ms: /\/view\/\d+\/\d+/.test(u) ? 2500 : 300}); const file = /\/view\/\d+\/\d+/.test(u);
                if (file) await snap(`ga-file-${i}`, {p: g, extra: {head: r}});
                o.pages.push(r.err ? `${u.replace(C.path, '~')}: ${r.err}` : `${r.gtag && r.number === NUM ? 'SCRIPT' : 'none  '} google=${r.google} ${r.status} ${r.asked.replace(C.path, '~')}${r.landed !== r.asked ? ` -> ${r.landed.replace(C.path, '~')}` : ''} | ${r.title}`);
            }
            const viewers = all.filter((u) => /\/(article|preprint|catalog)\/view\/\d+\/\d+/.test(u)); o.roles = {};
            for (const w of ['rd', 'au', 'mg', 'admin']) { await as(C, w); o.roles[w] = []; for (const u of [itemPath(C.subs.Item.id), ...viewers.map((v) => v.slice(C.path.length))]) { const r = await src(cu(C, u), {p: page, ms: 1000}); o.roles[w].push(`${r.err || `${r.gtag ? 'SCRIPT' : 'none'} google=${r.google} ${r.status}`} ${u}`); } }
            if (isOJS) await step(o, 'earlier', async () => {
                await as(C, 'mg'); const x = await secondVersion(C, 'Older', 'ga'); await visitor(); await g.goto(cu(C, itemPath(C.subs.Older.id))); await idle(g); await snap('ga-older-item', {p: g}); const old = (await links(g, /\/version\/\d+$/))[0]; x.link = rel(old); await g.goto(old); await idle(g); x.pages = [];
                for (const u of [old, ...(await links(g, /\/version\/\d+\/\d+$/))]) { const r = await src(u, {name: `ga-earlier-${x.pages.length}`, ms: 2000}); x.pages.push(`${r.gtag ? 'SCRIPT' : 'none'} google=${r.google} ${r.status} ${r.landed} | ${r.first}`); } return x; });
        });

        // ============================================================ tags
        await part('tags', async (o) => {
            const ga = {plugins: {googleanalyticsplugin: {enabled: true, settings: {googleAnalyticsSiteId: NUM}}}};
            const A = await world('ta', {context: TWO, ...ga}); await sub(A, 'Item', isOJS ? {issue: undefined} : {}).catch(async (e) => { o.seed = flat(e.message, 200); });
            const B = await world('tb', {context: {...TWO, primaryLocale: 'fr_CA', name: {en: 'English name', fr_CA: 'Nom français'}}}); const N = await world('tn', {context: {...TWO, enabled: false}, ...ga}); const L = await world('tl', ga);
            const pages = (C) => [['home', ''], ['about', '/about'], ['login', '/login'], ['search', '/search'], ['item', C.subs.Item ? itemPath(C.subs.Item.id) : '/about/contact']];
            const both = async (C, name) => { await visitor(); const r = {}; for (const l of ['en', 'fr_CA']) for (const [k, p] of pages(C)) { const s = await src(cu(C, p, l), {name: k === 'home' ? `ta-${name}-${l}` : null}); r[`${l} ${k}`] = `description ${JSON.stringify(s.description)} custom ${JSON.stringify(s.custom)}`; } return r; };
            const t = (x) => `<meta name="u20-${x}" content="${x}">`;
            for (const [k, v] of [['frenchOnly', {en: ['', ''], fr_CA: ["Lettres sur l'eau.", t('fr')]}], ['both', {en: ['Letters about water.', t('en')], fr_CA: ["Lettres sur l'eau.", t('fr')]}], ['englishOnly', {en: ['Letters about water.', t('en')], fr_CA: ['', '']}], ['tagsFrenchDescriptionEnglish', {en: ['Letters about water.', ''], fr_CA: ['', t('fr')]}], ['emptied', {en: ['', ''], fr_CA: ['', '']}]])
                await step(o, k, async () => { await as(A, 'mg'); const save = await saveIndexing(A, v, `ta-${k}`); return {save, read: await both(A, k)}; });
            await step(o, 'primaryFrenchEnglishOnly', async () => { await as(B, 'mg'); const save = await saveIndexing(B, {en: ['Letters about water.', t('en')], fr_CA: ['', '']}, 'ta-primaryfr'); return {save, read: await both(B, 'primaryfr')}; });
            // the "404 Not Found" pages, every tag switched on
            await step(o, 'again', async () => { await as(A, 'mg'); const x = {A: (await saveIndexing(A, {en: ['Letters about water.', t('en')], fr_CA: ["Lettres sur l'eau.", t('fr')]}, 'ta-404')).says}; await as(N, 'mg'); x.N = (await saveIndexing(N, {en: ['Closed water.', t('en')], fr_CA: ['', '']}, 'ta-404n')).says; return x; });
            const missing = ['/nosuchpage', '/about/nosuchpage', itemPath(99999999), itemPath('no-such-item'), ...(A.subs.Item ? [`${isOJS ? '/article/view/' : isOMP ? '/catalog/view/' : '/preprint/view/'}${A.subs.Item.id}/99999`] : []), '/announcement/view/99999', ...(isOJS ? ['/issue/view/99999'] : []), '/catalog/category/nosuch', ...(isOMP ? ['/catalog/series/nosuch'] : [])];
            const line = (r) => r.err || {status: r.status, landed: r.landed === r.asked ? undefined : r.landed, title: r.title, generator: r.generator, robots: r.robots, description: r.description, custom: r.custom, alternates: r.alternates.length, gtag: r.gtag, google: r.google, first: r.first, snap: r.snap};
            o.notFound = {}; await visitor(); for (const [i, p] of ['', ...missing].entries()) o.notFound[`visitor /en${p}`] = line(await src(cu(A, p, 'en'), {name: `ta-nf-v${i}`}));
            o.notFound['visitor one language /nosuchpage'] = line(await src(cu(L, '/nosuchpage'), {name: 'ta-nf-one'})); await as(A, 'mg'); for (const [i, p] of [...missing, '/management/settings/nosuch', '/dashboard/nosuch'].entries()) o.notFound[`manager /en${p}`] = line(await src(cu(A, p, 'en'), {p: page, name: `ta-nf-m${i}`}));
            o.notFoundClosed = {}; await visitor(); for (const p of ['', '/nosuchpage']) o.notFoundClosed[`visitor /en${p}`] = line(await src(cu(N, p, 'en'), {name: `ta-nc-v${p.length}`})); await as(N, 'mg'); for (const p of ['', '/nosuchpage', itemPath(99999999), '/dashboard/editorial']) o.notFoundClosed[`manager /en${p}`] = line(await src(cu(N, p, 'en'), {p: page, name: `ta-nc-m${p.replace(/\W/g, '')}`}));
            o.notFoundSite = {}; await visitor(); for (const p of ['index/en', 'index/en/nosuchpage', 'index/en/login', 'nosuchcontext', 'nosuchcontext/en/about']) o.notFoundSite[`visitor ${p}`] = line(await src(app.url(`/index.php/${p}`), {name: `ta-ns-v${p.replace(/\W/g, '')}`})); await as(A, 'admin'); for (const p of ['index/en/nosuchpage', 'index/en/admin/nosuch']) o.notFoundSite[`administrator ${p}`] = line(await src(app.url(`/index.php/${p}`), {p: page, name: `ta-ns-a${p.replace(/\W/g, '')}`}));
        });

        // ============================================================ window
        await part('window', async (o) => {
            const C = await world('wi', {plugins: {googleanalyticsplugin: {enabled: true, settings: {googleAnalyticsSiteId: NUM}}}}); const {id: ID} = app.contextTables;
            const stored = () => sql(app, `select setting_value from plugin_settings where plugin_name='googleanalyticsplugin' and setting_name='googleAnalyticsSiteId' and context_id=${C.id}`).trim() || ID;
            const form = () => page.locator('#gaSettingsForm'); const num = () => form().locator('input[name="googleAnalyticsSiteId"]'); const isOpen = async () => (await form().count()) > 0 && form().isVisible().catch(() => false);
            const openWin = async () => { const row = pRow(GA); if (await row.locator('a.show_extras').count()) { await row.locator('a.show_extras').first().click(); await sleep(500); } await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Settings', exact: true}).click(); await num().waitFor({timeout: T}); await wait(600); return num().inputValue(); };
            const closeBtn = () => page.locator('[role="dialog"]:visible').filter({has: form()}).last().getByRole('button', {name: 'Close', exact: true}); const cancel = () => form().locator('a, button').filter({hasText: /^\s*Cancel\s*$/});
            async function way(how, {value = null, caretIn = false, reply = 'accept', wizard = false} = {}) {
                await openPlugins(C, wizard); const was = await openWin(); if (value !== null) { await num().click(); await num().fill(''); await num().pressSequentially(value); if (!caretIn) { await num().blur(); await sleep(300); } }
                const focus = await page.evaluate(() => document.activeElement && document.activeElement.name); answer = reply; dialogs = []; await kit.screen(page); const at = page.url();
                if (how === 'close') await closeBtn().click(); else if (how === 'cancel') await cancel().first().click(); else if (how === 'escape') await page.keyboard.press('Escape'); else if (how === 'beside') await page.mouse.click(12, 500); else if (how === 'address') await page.goto(cu(C, '/dashboard/editorial'), {timeout: 15_000}).catch(() => {}); else await page.reload({timeout: 15_000}).catch(() => {});
                await sleep(1200); const open = await isOpen(); const r = {was, caret: focus || 'out', asked: [...dialogs], window: open ? `open, "${await num().inputValue()}"` : 'closed', left: page.url() !== at, notices: (await kit.screen(page)).notices};
                await snap(`wi-${wizard ? 'wizard-' : ''}${how}-${value === null ? 'unchanged' : caretIn ? 'in' : 'out'}-${reply}`, {extra: {r}}); answer = 'accept'; r.stored = stored(); await openPlugins(C, wizard); r.reopens = await openWin(); return r;
            }
            await as(C, 'mg'); await openPlugins(C); await openWin(); await snap('wi-window'); await loc(page, 'GA window: the back arrow "Close"', closeBtn()); await loc(page, 'GA window: "Cancel"', cancel());
            for (const how of ['cancel', 'close', 'escape', 'beside']) await step(o, `${how}, unchanged`, () => way(how));
            for (const caretIn of [true, false]) { for (const how of ['cancel', 'close', 'escape', 'beside', 'address', 'reload']) await step(o, `${how}, caret ${caretIn ? 'in' : 'out'}`, () => way(how, {value: 'G-UNSAVED1', caretIn})); for (const how of ['close', 'escape', 'beside']) await step(o, `${how}, caret ${caretIn ? 'in' : 'out'}, refused`, () => way(how, {value: 'G-UNSAVED2', caretIn, reply: 'dismiss'})); }
            await as(C, 'admin'); for (const caretIn of [true, false]) for (const how of ['close', 'escape', 'beside']) await step(o, `wizard ${how}, caret ${caretIn ? 'in' : 'out'}`, () => way(how, {value: 'G-UNSAVED3', caretIn, wizard: true}));
        });

        // ============================================================ issues {OJS}
        await part('issues', async (o) => {
            const I = [1, 2, 3].map((number) => ({volume: 1, number, year: 2023 + number})); const label = (i) => `Vol. ${i.volume} No. ${i.number} (${i.year})`;
            const C = await world('is', {context: TWO, issues: I.map((i) => ({...i, published: true}))}); for (const i of I) await sub(C, `In ${i.number}`, {issue: i}); o.issues = C.issues.map((i) => `${i.id} ${label(i)}`); await as(C, 'mg');
            const ids = Object.fromEntries(C.issues.map((i) => [String(i.number), i.id]));
            async function row(tabName, i, action) { await page.goto('about:blank'); await page.goto(cu(C, '/manageIssues', 'en')); await page.getByRole('main').getByRole('tab', {name: tabName, exact: true}).click(); await wait(600); const r = page.getByRole('tabpanel', {name: tabName}).locator('tr.gridRow').filter({hasText: label(i)}).first(); await r.waitFor({timeout: T}); await r.locator('a.show_extras').click(); await sleep(400); await r.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: action, exact: true}).click(); await wait(900); }
            async function act(tabName, i, action, name) { await row(tabName, i, action); const ok = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last(); await ok.waitFor({timeout: T}); const asks = flat(await page.getByRole('dialog').last().innerText(), 200); const m = page.locator('input[name="sendIssueNotification"]'); if (await m.count()) await m.uncheck(); await ok.click(); await wait(1500); return {asks, notices: (await snap(name)).notices}; }
            async function state(name) {
                await visitor(); const s = await sitemap(C, 'en', {name: `is-${name}-sitemap`}); const e = s.entries.filter((z) => /issue/.test(z)).map((z) => z.replace(C.path, '~')); const r = {issueEntries: e, articles: s.entries.filter((z) => /article/.test(z)).length, followed: []};
                for (const z of [...new Set([...e, '~/en/issue/current', '~/en/issue/archive'])]) r.followed.push((await follow(z.replace('~', C.path))).replaceAll(C.path, '~'));
                await g.goto(cu(C, '/issue/archive', 'en')); await idle(g); r.archives = [...new Set(await g.locator('.obj_issue_summary a').evaluateAll((l) => l.map((a) => a.href)))].map((u) => rel(u).replace(C.path, '~')); await snap(`is-${name}-archives`, {p: g});
                await g.goto(cu(C, '/issue/current', 'en')); await idle(g); const c = await snap(`is-${name}-current`, {p: g}); r.current = flat(c.text.main || c.aria, 160); await g.goto(cu(C, '', 'en')); await idle(g); const h = await snap(`is-${name}-home`, {p: g}); r.home = flat(h.text.main || h.aria, 160); return r;
            }
            async function setPath(i, v) { await row('Back Issues', i, 'Edit'); const w = page.locator('[role="dialog"]:visible').last(); await w.getByRole('tab', {name: 'Issue Data', exact: true}).click(); await wait(900); const f = w.locator('form').filter({has: page.locator('input[name="urlPath"]')}).last(); await f.locator('input[name="urlPath"]').fill(v); await f.locator('input[name="urlPath"]').blur(); await snap(`is-path-${v}`); await f.getByRole('button', {name: 'Save', exact: true}).click(); await wait(1500); await row('Back Issues', i, 'Edit'); const w2 = page.locator('[role="dialog"]:visible').last(); await w2.getByRole('tab', {name: 'Issue Data', exact: true}).click(); await wait(900); return w2.locator('input[name="urlPath"]').last().inputValue(); }
            o.ids = ids; await step(o, '0 as seeded', () => state('0')); await step(o, '1 path', async () => ({back: await setPath(I[0], 'spring-issue'), current: await setPath(I[2], 'autumn-issue')})); await step(o, '1 with paths', () => state('1'));
            await step(o, '1 numbers', async () => { const r = []; for (const u of [`issue/view/${ids[1]}`, 'issue/view/spring-issue']) r.push((await follow(`${C.path}/en/${u}`)).replaceAll(C.path, '~')); return r; });
            await step(o, '2 back issue unpublished', () => act('Back Issues', I[1], 'Unpublish Issue', 'is-unpublish-back')); await step(o, '2 after', () => state('2'));
            await step(o, '3 current unpublished', () => act('Back Issues', I[2], 'Unpublish Issue', 'is-unpublish-current')); await step(o, '3 after', () => state('3'));
            await step(o, '4 last unpublished', () => act('Back Issues', I[0], 'Unpublish Issue', 'is-unpublish-last')); await step(o, '4 after', () => state('4'));
            await step(o, '5 published again', () => act('Future Issues', I[1], 'Publish Issue', 'is-publish')); await step(o, '5 after', () => state('5'));
        }, isOJS);

        // ============================================================ pressfile {OMP}
        await part('pressfile', async (o) => {
            const P = require(path.join(ROOT, 'shared/playwright/checks/issues/issue-and-press-file-publisher-id-never-kept/lib.js')); const C = await world('pf', {enablePublisherId: ['file']}); const S = await sub(C, 'Book', files([['PDF', PDF], ['HTML', HTML]])); const here = {...app, contextPath: C.path};
            await visitor(); const list = async (n) => (await sitemap(C, '', {name: `pf-${n}`})).entries.filter((e) => /\/(view|download)\//.test(e)).map((e) => e.replace(C.path, '~')); o.before = await list('before'); o.files = S.formats; await as(C, 'mg');
            const open = async (f, n) => (await P.openFileTab(page, await P.openFormats(page, here, S.id, S.pub), f, f === 'PDF' ? PDF : HTML, n)).win;
            for (const f of ['PDF', 'HTML']) await step(o, f, async () => { const w = await open(f, `i0101-pf-${f}`); const x = {box: (await P.readTab(w)).publisherIdBox}; x.save = await P.typeAndSave(page, app, w, `my-${f.toLowerCase()}`, `i0101-pf-${f}`); x.reopened = (await P.readTab(await open(f, `i0101-pf-${f}-again`))).publisherIdBox; return x; });
            await visitor(); o.after = await list('after'); o.followed = []; for (const e of o.after) o.followed.push((await follow(e.replace('~', C.path))).replaceAll(C.path, '~'));
        }, isOMP);

        // ============================================================ missing {OMP}
        await part('missing', async (o) => {
            const P = require(path.join(ROOT, 'shared/playwright/checks/issues/issue-and-press-file-publisher-id-never-kept/lib.js')); const C = await world('mi'); const S = await sub(C, 'Book', files([['PDF', PDF], ['HTML', HTML], ['Kept', PDF]])); o.files = S.formats;
            const f = Object.fromEntries(S.formats.map((x) => [x.name, x])); const list = async (n) => (await sitemap(C, '', {name: `mi-${n}`})).entries.filter((e) => /\/(view|download)\//.test(e)).map((e) => e.replace(C.path, '~'));
            const ask = async () => { const r = []; for (const u of [`view/${S.id}/${f.PDF.id}/${f.PDF.submissionFileId}`, `download/${S.id}/${f.PDF.id}/${f.PDF.submissionFileId}`, `view/${S.id}/${f.HTML.id}/${f.HTML.submissionFileId}`, `view/${S.id}/${f.Kept.id}/${f.Kept.submissionFileId}`, `view/${S.id}/${f.Kept.id}/99999`, `view/${S.id}/99999/1`, `download/${S.id}/99999/1`, `view/${S.id}/no-such/1`]) r.push((await follow(`${C.path}/catalog/${u}`)).replaceAll(C.path, '~')); return r; };
            await visitor(); o.before = {sitemap: await list('before'), asked: await ask()}; await as(C, 'mg');
            for (const n of ['PDF', 'HTML']) await step(o, `delete ${n}`, async () => { const p = await P.openFormats(page, {...app, contextPath: C.path}, S.id, S.pub); const d = await p.openDelete(n); await snap(`mi-delete-${n}`); await page.getByRole('dialog', {name: 'Delete', exact: true}).getByRole('button', {name: 'OK', exact: true}).click(); await wait(1500); const s = await snap(`mi-deleted-${n}`); return {asked: !!d, notices: s.notices, left: sql(app, `select count(*) from publication_formats where publication_id=${S.pub}`)}; });
            await visitor(); o.after = {sitemap: await list('after'), asked: await ask()}; await g.goto(cu(C, `/catalog/view/${S.id}/${f.PDF.id}/${f.PDF.submissionFileId}`)).catch(() => {}); await snap('mi-old-link', {p: g});
        }, isOMP);

        // ============================================================ create
        await part('create', async (o) => {
            for (const [key, langs] of [['two', ['en', 'fr_CA']], ['one', ['en']]]) await step(o, key, async () => {
                const c = tag('u20i01') + 'c'; const x = {path: c}; await as({path: app.contextPath}, 'admin'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await wait(400);
                await page.getByRole('link', {name: isOJS ? 'Create Journal' : isOMP ? 'Create Press' : 'Create Server', exact: true}).click(); const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first(); await f.waitFor({timeout: T}); await wait(700);
                x.arrives = await f.locator('input[name="supportedLocales"], input[name="primaryLocale"]').evaluateAll((l) => l.map((e) => `${e.name} ${e.value} ${e.checked ? 'ticked' : 'unticked'}`)); await snap(`cr-${key}-window`);
                const fill = (id, v) => f.locator(`[id^="${id}"]`).first().fill(v); await fill('context-name-control', `I0101 made ${key}`); await fill('context-acronym-control', 'KMD'); await fill('context-urlPath-control', c); await fill('context-contactName-control', 'Cora Create'); await fill('context-contactEmail-control', `${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
                if (key === 'two') { await f.getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(800); x.savedWithNoLanguage = {errors: (await f.locator('.pkpFieldError').allInnerTexts()).map((e) => flat(e)), still: await f.isVisible()}; await snap('cr-no-language'); }
                for (const l of langs) await f.locator(`input[name="supportedLocales"][value="${l}"]`).check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); await f.locator('input[name="enabled"]').check();
                const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).last().click(); x.status = (await w).status(); await wait(1500);
                await visitor(); const s = await sitemap({path: c}, '', {name: `cr-${key}-sitemap`}); x.sitemap = {hops: s.hops, entries: s.entries.map((e) => e.replace(c, '~'))}; x.home = (await src(cu(c))).alternates; x.index = (await sitemap(null, 'en', {index: true})).entries.filter((e) => e.startsWith(`${c}/`)).map((e) => e.replace(c, '~'));
                await page.goto(cu(c, '/management/settings/website')); await idle(page); await page.locator('#setup-button').click(); await page.locator('[id="languages-button"]').first().click(); await wait(900); x.languages = await page.locator('tr.gridRow:visible').evaluateAll((l) => l.map((r) => `${r.innerText.replace(/\s+/g, ' ').trim()}: ${[...r.querySelectorAll('input')].map((i) => (i.checked ? 'x' : '-')).join('')}`)); await snap(`cr-${key}-languages`); return x;
            });
        });

        // ============================================================ tongues (last: the lock is given up)
        await part('tongues', async (o) => {
            const dir = path.join(ROOT, 'checkouts', app.name, 'plugins/generic/googleAnalytics/locale'); const all = fs.readdirSync(dir).sort(); const some = isOMP ? all : ['en', 'fr_CA', 'ar', 'az', 'fa', 'pt', 'tr'];
            const own = await ownServer(app); await give(); never = true; const A = own.app; const {table, id, settings} = app.contextTables;
            try {
                const list = JSON.stringify([...new Set(['en', 'fr_CA', ...all])]); sql(A, `update site set installed_locales='${list}', supported_locales='${list}'`); sql(A, `update ${settings} set setting_value='${list}' where setting_name='supportedLocales' and ${id}=(select ${id} from ${table} where path='${app.contextPath}')`);
                const W = await launch(A); const p = W.page; await signIn(p, 'manager.maya'); o.folders = all.length; o.shown = {};
                for (const l of some) { const r = await p.goto(A.url(`/index.php/${app.contextPath}/${l}/management/settings/website`)).catch((e) => ({err: flat(e.message, 100)})); await idle(p).catch(() => {}); if (r.err) { o.shown[l] = r.err; continue; }
                    await p.locator('#plugins-button').click({timeout: T}).catch(() => {}); await idle(p).catch(() => {}); const row = p.locator('tr.gridRow[id*="googleanalyticsplugin" i]').first(); await row.waitFor({timeout: T}).catch(() => {});
                    o.shown[l] = {lang: await p.locator('html').getAttribute('lang'), at: rel(p.url()).replace(/^[^/]+\//, '').slice(0, 30), text: flat(await row.innerText().catch(() => null), 900)}; if (['az', 'ar', 'fa', 'pt', 'tr', 'fr_CA'].includes(l)) await snap(`to-${l}`, {p}); }
                const v = Object.entries(o.shown); o.saysOJS = v.filter(([, x]) => /OJS/.test(x.text || '')).map(([l]) => l); o.saysNoOJS = v.filter(([, x]) => !/OJS/.test(x.text || '')).map(([l]) => l); await W.close();
            } finally { await own.close(); }
        });
    } finally { await signOut(page).catch(() => {}); await M.close(); await V.close(); }
}

forEachApp(async (app) => { appName = app.name; await take(); try { await drive(app); } finally { await give(); } });
