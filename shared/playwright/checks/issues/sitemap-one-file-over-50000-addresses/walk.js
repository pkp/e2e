// Issue walk for pkp/pkp-lib#5655 (docs/issues/pkp-lib-5655-sitemap-one-file-over-50000-addresses.md):
// a journal's, press's or server's sitemap is one file however many addresses it lists, so one with
// 25,000 published items and a PDF each passes the sitemap standard's 50,000 addresses per file.
//
// Takes the report's Steps on an install freshly loaded from PKP's default test dataset, signed out:
//   0. the size: stage-<app>.sql (beside this file), run here through psql
//   1-2. {journal address}/sitemap in the browser, and the count of its entries
//   3. the first copy's address (…/100001), its place in the list, opened (it is a real page)
//   4. the site's index of sitemaps, and every address it names, followed to the files of addresses
// Modes (first argument):
//   (none)     the Steps
//   neighbour  the fix's neighbour check, alone, on the dataset as loaded (no size): the journal's
//              sitemap and the site's index, whose bytes must be the same with the fix in and out
// Everything is recorded, nothing asserted, so the same script reads the pages with a fix in.
//
// Run (fleet reset first; PKP_E2E_LINE=stable-3_5_0 in front for 3.5):
//   PROBE_FEATURE=<dataset fleet's feature> PROBE_AGENT=<run folder> node bin/probe.js all \
//     shared/playwright/checks/issues/sitemap-one-file-over-50000-addresses/walk.js [neighbour]
const path = require('path');
const crypto = require('crypto');
const {execFileSync} = require('child_process');
const {forEachApp, launch, sql, record, shot, idle} = require('../../../probe');

const MODE = process.argv[2] || 'steps';
const LIMIT = 50000;
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const flat = (s, n = 300) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const decode = (s) => s.replace(/&amp;/g, '&');

/** One XML address as a signed-out reader gets it: its kind, size and addresses. */
async function read(page, url) {
    const t0 = Date.now();
    const res = await page.request.get(url, {timeout: 600_000});
    const seconds = Math.round((Date.now() - t0) / 100) / 10;
    const xml = await res.text();
    const locs = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => decode(m[1]));
    const root = (xml.match(/<(urlset|sitemapindex)\b/) || [])[1] || null;
    return {
        locs,
        fact: {
            asked: rel(url), landed: rel(res.url()), status: res.status(), type: res.headers()['content-type'] || null,
            root, urlsets: (xml.match(/<urlset\b/g) || []).length, entries: locs.length, distinct: new Set(locs).size,
            overLimit: locs.length > LIMIT, bytes: Buffer.byteLength(xml), seconds,
            sha1: crypto.createHash('sha1').update(xml).digest('hex'), first: rel(locs[0]), last: rel(locs[locs.length - 1]),
            head: xml.slice(0, 260),
        },
    };
}

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset n --reset)');
    const facts = {app: app.name, line: app.line || 'main', mode: MODE};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[fact] ${app.name} ${k}: ${JSON.stringify(v).slice(0, 1500)}`);
        return v;
    };
    const step = async (k, fn) => { try { return fact(k, await fn()); } catch (e) { return fact(k, {error: flat(e.message, 400)}); } };
    const contextMap = app.url(`/index.php/${app.contextPath}/en/sitemap`);
    const siteMap = app.url('/index.php/index/en/sitemap');
    const {page, close} = await launch(app);
    const fails = [];
    page.on('response', (r) => { if (r.status() >= 500) fails.push(`${r.status()} ${rel(r.url())}`); });
    try {
        if (MODE === 'steps') {
            await step('0 size', () => {
                execFileSync('psql', ['-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', app.db, '-f', path.join(__dirname, `stage-${app.name}.sql`)], {encoding: 'utf8'});
                return {published: sql(app, 'select count(*) from submissions where status = 3')};
            });
        }
        // 1-2
        let map = null;
        await step('1 sitemap opened in the browser', async () => {
            const res = await page.goto(contextMap, {timeout: 600_000, waitUntil: 'commit'});
            return {status: res.status(), landed: rel(page.url())};
        });
        await step('2 sitemap', async () => { map = await read(page, contextMap); return map.fact; });
        // Every file the sitemap leads to: itself, or the files its index names.
        const files = map && map.fact.root === 'sitemapindex' ? map.locs : [];
        const all = map && !files.length ? [...map.locs] : [];
        for (const f of files) {
            await step(`2 file ${rel(f)}`, async () => { const r = await read(page, f); all.push(...r.locs); return r.fact; });
        }
        fact('2 all addresses', {count: all.length, distinct: new Set(all).size, sha1OfSorted: crypto.createHash('sha1').update([...new Set(all)].sort().join('\n')).digest('hex')});
        // 3
        if (MODE === 'steps') {
            const copy = app.url(`/index.php/${app.contextPath}/en/${{ojs: 'article/view', omp: 'catalog/book', ops: 'preprint/view'}[app.name]}/100001`);
            await step('3 a copy the list holds', async () => {
                const place = all.indexOf(copy) + 1;
                const res = await page.goto(copy);
                await idle(page).catch(() => {});
                await shot(page, `${MODE}-3-item`).catch(() => {});
                return {place, address: rel(copy), status: res.status(), heading: flat(await page.locator('main h1, .pkp_structure_main h1').first().innerText({timeout: 5000}).catch(() => null))};
            });
        }
        // 4
        let site = null;
        await step("4 the site's index", async () => { site = await read(page, siteMap); return {...site.fact, names: site.locs.map(rel)}; });
        for (const f of (site && site.locs) || []) {
            await step(`4 names ${rel(f)}`, async () => { const {fact: x} = await read(page, f); return {root: x.root, entries: x.entries, status: x.status, overLimit: x.overLimit}; });
        }
        // An address of a file that does not exist
        await step('part past the end', async () => { const {fact: x} = await read(page, `${contextMap}?part=99`); return {status: x.status, root: x.root, entries: x.entries}; });
        fact('server errors', fails);
    } finally {
        record(`${MODE}-facts`, facts);
        await close();
    }
});
