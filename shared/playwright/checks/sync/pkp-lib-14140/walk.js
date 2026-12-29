// PR review of pkp/pkp-lib#9694 (pkp/pkp-lib#14140): the "Downloads" chart's hidden table and CSV
// link, on the Default Theme's article, book and preprint pages. `dbarnes` sets the bar chart; a
// visitor then opens the item. The dataset has no download figures, so the page's own inline figures
// are replaced on the way to the browser: `short` (5 months), `long` (30 months), `empty` (none),
// beside `served` (as the server sent it).
//
// Reset first:  npm run fleet-prep -- --feature sync-a11y --dataset 7 --reset
// Run:          PROBE_FEATURE=sync-a11y PROBE_AGENT=chart PROBE_RUN=<base|head> node bin/probe.js all shared/playwright/checks/sync/pkp-lib-14140/walk.js
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, record, idle, outFile} = require('../../../probe');
const L = require('../../issues/downloads-chart-no-text-alternative/lib');

const now = new Date();
function history(n) {
    const data = {};
    for (let i = n - 1; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        (data[d.getFullYear()] = data[d.getFullYear()] || {})[d.getMonth() + 1] = 1000 + i;
    }
    return data;
}

forEachApp(async (app) => {
    const {page, close} = await launch(app);
    const run = process.env.PROBE_RUN || 'run';
    const facts = {};
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const item = L.ITEMS[app.name];
    const re = /(pkpUsageStats\.data\.Submission\[\d+\] = )(\{.*?\});/;
    try {
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        facts.option = await L.statsOption(page, app, 'Use bar type');
        await signOut(page);
        for (const [mode, months] of [['served', null], ['short', 5], ['long', 30], ['empty', 0]]) {
            const f = (facts[mode] = {});
            await page.unroute('**/*').catch(() => {});
            await page.route(`**/${item.path}*`, async (route) => {
                const r = await route.fetch();
                let body = await r.text();
                const m = body.match(re);
                f.served = m && m[2].slice(0, 300);
                if (m && months !== null) {
                    const d = JSON.parse(m[2]);
                    d.data = months ? history(months) : {};
                    body = body.replace(re, (_, a) => `${a}${JSON.stringify(d)};`);
                }
                await route.fulfill({response: r, body});
            });
            await page.setViewportSize({width: 1280, height: 900});
            await page.goto(app.url(`/index.php/${app.contextPath}/${item.path}`));
            await idle(page);
            await L.sleep(600);
            f.markup = await L.chartMarkup(page, 'section.downloads_chart');
            f.ax = await L.axReading(page, 'section.downloads_chart');
            const link = page.locator('section.downloads_chart a.usageStatsDownload');
            const toggle = page.locator('section.downloads_chart .usageStatsToggle');
            f.toggle = await toggle.count();
            f.link = await link.count();
            const say = (k) => console.log(`${app.name} ${mode} ${k}: ${JSON.stringify(f[k]).slice(0, 900)}`);
            console.log(`${app.name} ${mode}: canvas ${JSON.stringify(f.markup.canvasAttrs)} toggle ${f.toggle} link ${f.link} tables ${f.markup.tables && f.markup.tables.map((t) => `${t.caption}: ${t.rows.length} rows, last ${t.rows.slice(-1)}`)}`);
            f.reading = f.ax.reading && f.ax.reading.slice(0, 14);
            say('reading');
            if (f.link) {
                const [dl] = await Promise.all([page.waitForEvent('download', {timeout: 15000}), link.click()]);
                const p = outFile(`${run}-${mode}.csv`);
                await dl.saveAs(p);
                const csv = fs.readFileSync(p, 'utf8');
                f.csv = {name: dl.suggestedFilename(), bom: csv.charCodeAt(0) === 0xfeff, lines: csv.split('\r\n').length, head: csv.split('\r\n').slice(0, 3), last: csv.split('\r\n').slice(-1)};
                f.linkBox = await link.boundingBox();
                f.linkCss = await link.evaluate((a) => ({color: getComputedStyle(a).color, deco: getComputedStyle(a).textDecorationLine}));
                say('csv'); say('linkBox'); say('linkCss');
            }
            if (f.toggle) {
                await toggle.click(); await L.sleep(600);
                f.allTime = (await L.chartMarkup(page, 'section.downloads_chart')).tables.map((t) => `${t.caption}: ${t.rows.length} rows, first ${t.rows[0]}, last ${t.rows.slice(-1)}`);
                f.drawn = ((await L.drawnDefault(page)) || {labels: []}).labels.length;
                f.toggleText = await toggle.innerText();
                await toggle.click(); await L.sleep(600);
                f.back = (await L.chartMarkup(page, 'section.downloads_chart')).tables.map((t) => `${t.rows.length} rows`);
                say('allTime'); say('drawn'); say('toggleText'); say('back');
            }
            await page.locator('section.downloads_chart').screenshot({path: outFile(`${run}-${mode}.png`)}).catch(() => {});
            await page.setViewportSize({width: 320, height: 800});
            await L.sleep(600);
            f.narrowOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
            say('narrowOverflow');
        }
        facts.errors = errors;
        console.log(`${app.name} page errors: ${JSON.stringify(errors)}`);
    } finally {
        record(`facts-${run}`, facts);
        await close();
    }
});
