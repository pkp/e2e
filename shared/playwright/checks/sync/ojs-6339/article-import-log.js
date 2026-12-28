/**
 * @file shared/playwright/checks/sync/ojs-6339/article-import-log.js
 *
 * PR review of pkp/pkp-lib#11107, round 3 (pkp/ojs#6334, 3.3): the "Filter output validation failed" lines a Native XML
 * import writes to the log. An issue with two articles (three publications, five files, three galleys: the 3.3
 * dataset's native-export-sample.xml, minus the attributes 3.3's own schema rejects) is imported on Tools › "Native XML
 * Plugin" › "Import" and again with tools/importExport.php. Recorded: `filter_groups`' import rows, the results, the
 * log's lines and what the import stored. No assertions: the script records, the reader judges.
 *
 *   PKP_E2E_LINE=stable-3_3_0 PROBE_FEATURE=<fleet> PROBE_AGENT=<id> node bin/probe.js ojs \
 *     shared/playwright/checks/sync/ojs-6339/article-import-log.js
 *   NUMBER=<n> names the imported issues' first number (default 71), so one fleet takes several runs.
 */
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, record, shot, idle, outFile, sql, serverLog, cli, lineScratchContext} = require('../../../probe');

const SAMPLE = path.join(__dirname, '../../../../../checkouts/datasets/ojs/stable-3_3_0/pgsql/native-export-sample.xml');
const first = Number(process.env.NUMBER || 71);
const flat = (t) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, 700));
const validation = (text) => (text.match(/Filter output validation failed, expected "[^"]*", but found "[^"]*"/g) || []);
const count = (list) => list.reduce((n, l) => ({...n, [l]: (n[l] || 0) + 1}), {});

forEachApp(async (app) => {
    const {page, close} = await launch(app);
    page.setDefaultTimeout(20_000);
    try {
        let ctx;
        if (app.dataset) {
            ctx = {path: 'publicknowledge', username: 'rvaca'};
            await signIn(page, ctx.username, {contextPath: ctx.path});
        } else {
            await signIn(page, 'admin');
            const s = await lineScratchContext(app, page);
            ctx = {path: s.path, ...s.manager};
            await page.context().clearCookies();
            await signIn(page, ctx.username, {password: ctx.password, contextPath: ctx.path});
        }
        const journal = Number(sql(app, `select journal_id from journals where path = '${ctx.path}'`));
        const xml = fs.readFileSync(SAMPLE, 'utf8')
            .replace(/ url_path=""/g, '')
            .replace(/ date_created=""/g, '')
            .replace(/ uploader="[^"]*"/g, ` uploader="${ctx.username}"`)
            .replace(/ url_path="[^"]*"/g, '')
            .replace(/ current="1"/, ' current="0"');
        const stored = (number) => {
            const pubs = `select p.publication_id from publications p join publication_settings s on s.publication_id = p.publication_id and s.setting_name = 'issueId' join issues i on cast(i.issue_id as varchar) = s.setting_value where i.journal_id = ${journal} and i.number = '${number}'`;
            const one = (q) => Number(sql(app, q));
            return {
                publications: one(`select count(*) from (${pubs}) x`),
                articles: one(`select count(distinct submission_id) from publications where publication_id in (${pubs})`),
                galleys: one(`select count(*) from publication_galleys where publication_id in (${pubs})`),
                files: one(`select count(*) from submission_files where submission_id in (select submission_id from publications where publication_id in (${pubs}))`),
            };
        };
        const out = {context: ctx.path};
        out.version = sql(app, `select major || '.' || minor || '.' || revision || '.' || build from versions where product_type = 'core' and current = 1`).trim();
        out.filterGroups = sql(app, `select symbolic || ' ' || output_type from filter_groups where symbolic like 'native-xml=>%' order by 1`).trim().split('\n');
        const log = serverLog(app);

        const viaScreen = (out.screen = {});
        let from = log.mark();
        let file = outFile('articles-screen.xml');
        fs.writeFileSync(file, xml.replace('<number>2</number>', `<number>${first}</number>`));
        await page.goto(app.url(`/index.php/${ctx.path}/management/importexport/plugin/NativeImportExportPlugin`));
        await idle(page);
        const form = page.locator('#importXmlForm');
        await form.waitFor();
        const up = page.waitForResponse((x) => x.url().includes('uploadImportXML') && x.request().method() === 'POST');
        await form.locator('input[type=file]').setInputFiles(file);
        await up;
        await idle(page);
        const answered = page.waitForResponse((x) => /\/import\?/.test(x.url()), {timeout: 30_000}).catch(() => null);
        await form.getByRole('button', {name: 'Import', exact: true}).click();
        const resp = await answered;
        viaScreen.status = resp && resp.status();
        await idle(page);
        viaScreen.results = flat(await page.locator('[role="tabpanel"]:visible').first().innerText().catch(() => null));
        await shot(page, 'articles-screen');
        const lines = log.since(from).join('\n');
        viaScreen.validationLines = count(validation(lines));
        viaScreen.otherLines = [...new Set(lines.split('\n').filter((l) => /PHP (Fatal|Warning|Notice|Deprecated)|Exception/.test(l) && !validation(l).length).map((l) => flat(l).slice(0, 220)))].slice(0, 6);
        viaScreen.stored = stored(first);

        file = outFile('articles-cli.xml');
        fs.writeFileSync(file, xml.replace('<number>2</number>', `<number>${first + 1}</number>`));
        const run = cli(app, 'tools/importExport.php', ['NativeImportExportPlugin', 'import', file, ctx.path, ctx.username]);
        const text = `${run.stdout}\n${run.stderr}`;
        out.cli = {code: run.code, validationLines: count(validation(text)), output: flat(text), stored: stored(first + 1)};
        console.log(JSON.stringify(out, null, 1));
        record('article-import-log', out);
    } finally {
        await close();
    }
});
