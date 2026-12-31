// U20 drift sweep of 2026-12-31, claim check chunk SW1: what the kept scripts of the feature never reached.
// Spec: docs/specs/U20-search-engine-metadata-and-analytics.md — Fields ("What the sitemap lists"), Rules 1, 2, 4, 6, 9, 10, 11,
// 18, Settings 1–6 and 8–14, on a context made on "Create Journal" ("Create Press", "Create Server") instead of a seeded one; and
// the galley and file entries of the sitemap with their own "URL Path", a file for sale, a file that is not a PDF.
//
//   PROBE_RUN=r1 PROBE_FEATURE=<feature> PROBE_AGENT=ccSW1 bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <app> shared/playwright/checks/U20/SW1231/sw1.js          (then PROBE_RUN=r2)
// The other scripts of the chunk are the feature's own: K1, K2, K4, S05, INC1204 beside this folder, U60/I3-1223/check.js
// (PART=indexing), checks/sync/pkp-lib-13789/walk.js. This folder's sw1231.js is the sweep's other chunk (SW2).
// PART= one or more of (comma separated, default both); each seeds its own scratch context, neither reads the other's:
//   create  the Site Administrator makes a context on Administration › "Hosted Journals", leaving its "Enable…" box as it
//           arrives; the visitor asks for its sitemap and home page, the administrator reads them, "Search Indexing", the
//           plugin rows, "Languages", "Announcements", "Site Access Options" and {OJS} "Access"; then the box is ticked on
//           "Edit" and every address is read again; the site's index before and after
//   files   a context in English and French; OJS, OPS: one item with a PDF galley, an HTML one and a PDF one each with a
//           "URL Path", and a remote one; OMP: a book with "PDF", "HTML" with a "URL Path", "Sale" (25), "Notes" and a
//           remote format; the sitemap in both languages, every entry of the item asked for signed out
// Facts: sw1-facts-<run>-<app>.json; screens sw1-<label>-<run>-<app>.json. No assertions: the script records.
const {forEachApp, launch, signIn, signOut, screen, shot, record, note, idle, tag} = require('../../../probe');

const PARTS = (process.env.PART || 'create,files').split(',');
const T = 30_000;
const flat = (s, n = 400) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const short = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php\//, '');

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const T0 = Date.now();
    const fact = (k, v) => { record('sw1-facts', {[k]: v}, {merge: true}); console.log(`[sw1 +${Math.round((Date.now() - T0) / 1000)}s ${app.name}] ${k}`, JSON.stringify(v).slice(0, 1800)); };
    await app.api.bootstrapProbe(app.contextPath);
    const {page, close} = await launch(app);
    const wait = (ms) => page.waitForTimeout(ms);
    const cu = (c, p = '') => app.url(`/index.php/${c}${p}`);
    const snap = async (name, png = false) => { const s = await screen(page).catch((e) => ({error: String(e.message)})); record(`sw1-${name}`, s); if (png) await shot(page, `sw1-${name}`).catch(() => {}); return s; };
    const visitor = () => signOut(page).catch(() => {});
    const admin = async () => { await signIn(page, 'admin'); await idle(page); };

    /** One address as the browser gets it: the chain of answers, the landing, its head tags, and a sitemap's entries. */
    const read = async (url, name) => {
        const r = await page.goto(url).catch((e) => ({err: flat(e.message, 120)}));
        await idle(page).catch(() => {});
        if (r && r.err) return {asked: short(url), err: r.err};
        const text = await r.text().catch(() => ''); const head = text.split(/<\/head>/i)[0];
        const tags = [...head.matchAll(/<(meta|link)\b[^>]*>/gi)].map((m) => m[0]);
        const xml = /<(urlset|sitemapindex)/.test(text);
        if (name) await snap(name);
        return {asked: short(url), landed: short(page.url()), status: r.status(), title: await page.title().catch(() => null),
            ...(xml ? {entries: [...text.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => short(m[1]))} : {
                description: tags.filter((x) => /name=["']description/.test(x)), robots: tags.filter((x) => /name=["']robots/.test(x)),
                generator: tags.filter((x) => /name=["']generator/.test(x)), alternates: tags.filter((x) => /hreflang/.test(x)).length,
                gtm: /googletagmanager/.test(text), denied: /does not have access/.test(await page.locator('body').innerText().catch(() => ''))})};
    };
    const part = async (name, fn) => { if (!PARTS.includes(name)) return; const o = {}; try { await fn(o); } catch (e) { o.FAILED = flat(e.stack, 500); await snap(`zz-failed-${name}`, true); } fact(name, o); };

    await part('create', async (o) => {
        const c = tag(`sw1c`).toLowerCase(); o.path = c;
        await visitor(); await admin();
        await page.goto(cu('index', '/admin/contexts')); await idle(page);
        await page.getByRole('link', {name: isOJS ? 'Create Journal' : isOMP ? 'Create Press' : 'Create Server', exact: true}).click();
        await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await wait(500);
        const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first();
        const boxes = () => f.locator('input[type=checkbox], input[type=radio]').evaluateAll((l) => l.map((e) => `${e.type} ${e.name} ${e.value} ${e.checked}: ${(e.closest('label') || e.parentElement).textContent.replace(/\s+/g, ' ').trim().slice(0, 90)}`));
        o.boxesOnArrival = await boxes();
        await f.locator('[id^="context-name-control-en"]').fill(`SW1 Made ${c}`); await f.locator('[id^="context-acronym-control-en"]').fill('SWM');
        await f.locator('[id^="context-urlPath-control"]').fill(c); await f.locator('[id^="context-contactName-control"]').fill('Cora Create');
        await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
        await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
        await snap('create-01-window', true);
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
        await f.getByRole('button', {name: 'Save', exact: true}).click(); o.saved = (await w).status(); await wait(1500); await idle(page);
        o.after = short(page.url()); await snap('create-02-after-save');
        const id = (page.url().match(/wizard\/(\d+)/) || [])[1]; o.id = id;

        const publicReads = async (k) => { const x = {}; for (const [n, p] of [['sitemap', '/sitemap'], ['home', ''], ['login', '/login']]) x[n] = await read(cu(c, p), `create-${k}-${n}`); x.index = ((await read(cu('index', '/sitemap'))).entries || []).filter((e) => e.startsWith(`${c}/`)); return x; };
        await visitor(); o.visitorBefore = await publicReads('v1');
        await admin(); o.adminBefore = await publicReads('a1');

        // the settings the spec gives defaults for, on the new context's own pages
        const s = {}; o.settings = s;
        const open = async (p, ...tabs) => { await page.goto('about:blank'); await page.goto(cu(c, p)); await idle(page); for (const t of tabs) { await page.getByRole('tab', {name: t, exact: true}).first().click({timeout: T}); await wait(800); await idle(page); } };
        const checks = () => page.locator('input[type=checkbox]:visible, input[type=radio]:visible').evaluateAll((l) => l.map((e) => `${e.name}=${e.value} ${e.checked}: ${(e.closest('label') || e.parentElement).textContent.replace(/\s+/g, ' ').trim().slice(0, 110)}`));
        await open('/management/settings/distribution', 'Search Indexing');
        s.indexing = await page.locator('[id^="searchIndexing-"][id*="-control-"]').evaluateAll((l) => l.map((e) => `${e.id}: "${e.value}"`)); await snap('create-03-search-indexing');
        if (isOJS) { await open('/management/settings/distribution', 'Access'); s.access = await checks(); await snap('create-04-access'); }
        await open('/management/settings/access', 'Site Access Options'); s.siteAccess = await checks(); await snap('create-05-site-access');
        await open('/management/settings/website', 'Setup', 'Announcements'); s.announcements = await checks(); await snap('create-06-announcements');
        await open('/management/settings/website', 'Setup', 'Languages'); s.languages = await checks(); await snap('create-07-languages');
        await open('/management/settings/website', 'Plugins');
        await page.locator('tr.gridRow').filter({hasText: 'Google Analytics Plugin'}).first().waitFor({timeout: T});
        s.plugins = await page.locator('tr.gridRow').evaluateAll((l) => l.filter((r) => /Dublin Core Indexing|Google Scholar Indexing|Google Analytics/.test(r.textContent)).map((r) => `${r.innerText.replace(/\s+/g, ' ').trim().slice(0, 70)} | ticked ${(r.querySelector('input[type=checkbox]') || {}).checked}`)); await snap('create-08-plugins');

        // enabled publicly on "Edit"
        await page.goto(cu('index', '/admin/contexts')); await idle(page);
        const row = page.locator('tr.gridRow').filter({hasText: `SW1 Made ${c}`}).first();
        if (await row.locator('a.show_extras').count()) await row.locator('a.show_extras').click(); await wait(400);
        await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click();
        const box = page.locator('input[name="enabled"]').last(); await box.waitFor({timeout: T}); o.boxOnEdit = await box.isChecked(); await box.check(); await snap('create-09-edit-ticked');
        const w2 = page.waitForResponse((r) => /\/api\/v1\/contexts\//.test(r.url()) && r.request().method() === 'POST', {timeout: T});
        await page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).last().getByRole('button', {name: 'Save', exact: true}).click(); o.ticked = (await w2).status(); await wait(1200);
        await visitor(); o.visitorAfter = await publicReads('v2');
    });

    await part('files', async (o) => {
        const c = tag(`sw1f`).toLowerCase(); o.path = c; const au = {username: `${c}au`, roles: ['author'], givenName: 'Ada', familyName: 'Author'};
        await app.api.createContext({tag: c, context: {name: `SW1 Files ${c}`, acronym: 'SWF', country: 'CA', supportedLocales: ['en', 'fr_CA']}, users: [au], ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2024, published: true}]} : {})});
        const [pdf, html] = isOPS ? ['preprint.pdf', 'preprint.html'] : ['article.pdf', 'article.html'];
        const files = isOMP
            ? {publicationFormats: [{name: 'PDF', file: pdf}, {name: 'HTML', file: html, urlPath: 'read-html'}, {name: 'Sale', file: 'replacement.pdf', price: '25', urlPath: 'for-sale'}, {name: 'Notes', file: 'notes.md'}, {name: 'Remote', urlRemote: 'https://example.org/remote-book'}]}
            : {galleys: [{label: 'PDF', file: pdf}, {label: 'HTML', file: html, urlPath: 'read-html'}, {label: 'PDF Two', file: 'replacement.pdf', urlPath: 'second-pdf'}, {label: 'Remote', urlRemote: 'https://example.org/remote-item'}]};
        const sub = await app.api.createSubmission({tag: `${c}p`.slice(0, 32), context: c, submitter: au.username, title: `SW1 Tides ${c}`, submitted: true, published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2024}} : {}), ...files});
        o.id = sub.submissionId || sub.id; const seg = isOJS ? 'article' : isOMP ? 'catalog' : 'preprint';
        await visitor();
        for (const l of ['en', 'fr_CA']) {
            const m = await read(cu(c, `/${l}/sitemap`), `files-${l}-sitemap`); o[l] = {landed: m.landed, entries: m.entries};
            o[l].asked = [];
            for (const e of (m.entries || []).filter((x) => new RegExp(`/${seg}/(view|download|book)/`).test(x))) {
                const r = await page.request.get(app.url(`/index.php/${e}`)).catch((x) => ({err: flat(x.message, 120)}));
                o[l].asked.push(r.err ? {e, err: r.err} : {e, status: r.status(), landed: short(r.url()), type: r.headers()['content-type'], disposition: r.headers()['content-disposition'] || null});
            }
        }
        const itemUrl = o.en.entries.find((x) => new RegExp(isOMP ? '/catalog/book/' : `/${seg}/view/`).test(x));
        await page.goto(app.url(`/index.php/${itemUrl}`)); await idle(page); await snap('files-item');
        o.links = await page.locator('a').evaluateAll((l, s) => l.filter((a) => new RegExp(`/${s}/(view|download)/|example\\.org`).test(a.href)).map((a) => `${a.textContent.replace(/\s+/g, ' ').trim()} → ${a.href.replace(/^https?:\/\/127[^/]+\/index\.php\//, '')}`), seg);
        o.pdfTags = [...(await page.content()).matchAll(/<meta name="(citation_(?:pdf|fulltext_html)_url)" content="([^"]*)"/g)].map((m) => `${m[1]} ${short(m[2])}`);
    });

    await close();
});
