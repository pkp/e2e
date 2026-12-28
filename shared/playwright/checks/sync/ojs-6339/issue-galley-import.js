/**
 * @file shared/playwright/checks/sync/ojs-6339/issue-galley-import.js
 *
 * PR review of pkp/pkp-lib#11107 (pkp/ojs#6334 3.3, #6335 3.4, #6336 3.5, #6338 ore, #6339 main): issue galleys in a
 * Native XML import. In a scratch journal, as its manager, each case is an XML file imported on Tools › "Native XML
 * Plugin" › "Import"; recorded: the results tab's text, and the issue, its galleys and issue files afterwards, each
 * galley's download compared with the bytes the XML carried.
 *
 *   [PKP_E2E_LINE=<line>] PROBE_FEATURE=<fleet> PROBE_AGENT=<base|pr> node bin/probe.js ojs \
 *     shared/playwright/checks/sync/ojs-6339/issue-galley-import.js
 *   CASES=two,longname,… narrows. No assertions: the script records, the reader judges.
 *
 * Cases: two (two ordinary galleys) · longname (original name of 160 characters) · badsecond (the second galley's
 * content is no base64) · empty (an empty <embed>) · longserver (file_name of 104 characters) · samename (two galleys
 * whose file_name reads the same once cleaned) · nonlatin (file_name without a Latin letter or a dot) · noext (original
 * name without an extension) · phpext (original name ending in .php) · roundtrip (the issue of case two, exported with
 * tools/importExport.php and imported back as another number; needs two in the same run)
 */
const fs = require('fs');
const crypto = require('crypto');
const {forEachApp, launch, signIn, record, shot, idle, tag, outFile, sql, serverLog, cli, lineScratchContext} = require('../../../probe');

const PDF = (t) => Buffer.from(`%PDF-1.4\n% ${t}\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n`);
const sha = (b) => crypto.createHash('sha1').update(b).digest('hex').slice(0, 10);
const flat = (t) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, 900));

const g = (label, fileName, {original = fileName, content = PDF(label), embed} = {}) => ({label, fileName, original, content, embed});
const CASES = {
    two: [g('PDF', '1-1-PB.pdf', {original: 'whole issue.pdf'}), g('PDF (FR)', '1-2-PB.pdf', {original: 'numéro complet.pdf'})],
    longname: [g('PDF', '1-3-PB.pdf', {original: `${'A very long file name '.repeat(8).slice(0, 156)}.pdf`})],
    badsecond: [g('Good', '1-4-PB.pdf'), g('Bad', '1-5-PB.pdf', {embed: '*** not base64 ***'})],
    empty: [g('PDF', '1-6-PB.pdf', {embed: ''})],
    longserver: [g('PDF', `${'journal-of-long-names-volume-one-'.repeat(4).slice(0, 100)}.pdf`)],
    samename: [g('English', 'Whole issue.pdf'), g('French', 'whole_issue.pdf')],
    nonlatin: [g('PDF', '第一期')],
    noext: [g('PDF', '1-8-PB.pdf', {original: 'volume one'})],
    phpext: [g('PDF', '1-9-PB.pdf', {original: 'issue.php'})],
};
CASES.roundtrip = CASES.two;
const wanted = (process.env.CASES || Object.keys(CASES).join(',')).split(',');

const day = (n) => `2020-01-${String(n).padStart(2, '0')}`;

const xmlFor = (number, galleys, locale) => `<?xml version="1.0" encoding="UTF-8"?>
<issue xmlns="http://pkp.sfu.ca" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" published="1" current="0" access_status="1" xsi:schemaLocation="http://pkp.sfu.ca native.xsd">
  <issue_identification><volume>9</volume><number>${number}</number><year>2020</year></issue_identification>
  <date_published>${day(number)}</date_published>
  <last_modified>${day(number)}</last_modified>
  <issue_galleys>
${galleys.map((x) => `    <issue_galley locale="${locale}"><label>${x.label}</label><issue_file><file_name>${x.fileName}</file_name><file_type>application/pdf</file_type><file_size>${x.content.length}</file_size><content_type>1</content_type><original_file_name>${x.original}</original_file_name><date_uploaded>2020-01-01</date_uploaded><date_modified>2020-01-01</date_modified><embed encoding="base64">${x.embed ?? x.content.toString('base64')}</embed></issue_file></issue_galley>`).join('\n')}
  </issue_galleys>
  <articles/>
</issue>
`;

forEachApp(async (app) => {
    const {page, close} = await launch(app);
    page.setDefaultTimeout(20_000);
    try {
        const locale = app.primaryLocale || 'en';
        let ctx;
        if (app.testApi) {
            const p = tag('ig');
            await app.api.createContext({tag: p, users: [{username: `${p}mgr`, roles: ['manager']}]});
            ctx = {path: p, username: `${p}mgr`, password: `${p}mgr${p}mgr`};
        } else {
            await signIn(page, 'admin');
            const s = await lineScratchContext(app, page);
            ctx = {path: s.path, ...s.manager};
            await page.context().clearCookies();
        }
        await signIn(page, ctx.username, {password: ctx.password, contextPath: ctx.path});
        const journal = Number(sql(app, `select journal_id from journals where path = '${ctx.path}'`));
        const out = {line: app.line, context: ctx.path, cases: {}};
        const log = serverLog(app);

        for (const [i, name] of Object.keys(CASES).entries()) {
            if (!wanted.includes(name)) continue;
            const number = i + 1;
            const from = log.mark();
            const file = outFile(`${name}.xml`);
            const r = (out.cases[name] = {});
            if (name === 'roundtrip') {
                const source = sql(app, `select issue_id from issues where journal_id = ${journal} and number = '1'`).trim();
                const run = cli(app, 'tools/importExport.php', ['NativeImportExportPlugin', 'export', file, ctx.path, 'issue', source]);
                r.export = {code: run.code, stderr: flat(run.stderr)};
                const xml = fs.readFileSync(file, 'utf8');
                r.exportedNames = [...xml.matchAll(/<(?:original_)?file_name>([^<]*)</g)].map((m) => m[1]);
                fs.writeFileSync(file, xml.replace(/<number>1<\/number>/, `<number>${number}</number>`));
            } else {
                fs.writeFileSync(file, xmlFor(number, CASES[name], locale));
            }
            try {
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
                r.status = resp && resp.status();
                await idle(page);
                r.results = flat(await page.locator('[role="tabpanel"]:visible').first().innerText().catch(() => null));
                await shot(page, `results-${name}`);
            } catch (e) {
                r.error = flat(e.message);
            }
            const issue = sql(app, `select issue_id from issues where journal_id = ${journal} and number = '${number}'`).trim();
            r.issueStored = issue !== '';
            r.galleys = [];
            if (issue) {
                const rows = sql(app, `select g.galley_id || '|' || g.label || '|' || f.file_name || '|' || char_length(f.original_file_name) || '|' || f.original_file_name from issue_galleys g join issue_files f on f.file_id = g.file_id where g.issue_id = ${issue} order by g.seq, g.galley_id`).trim();
                for (const row of rows ? rows.split('\n') : []) {
                    const [id, label, server, len, original] = row.split('|');
                    const res = await page.request.get(app.url(`/index.php/${ctx.path}/issue/download/${issue}/${id}`));
                    const body = await res.body();
                    const sent = CASES[name].find((x) => x.label === label).content;
                    r.galleys.push({label, server, originalLength: Number(len), original, status: res.status(), bytes: body.length, sameBytes: sha(body) === sha(sent)});
                }
            }
            r.log = [...new Set(log.since(from, {only: ctx.path}).map((l) => flat(l).slice(0, 260)))].slice(0, 6);
            console.log(`[${app.line || 'main'}] ${name}: ${JSON.stringify(r)}`);
        }
        record('issue-galley-import', out);
    } finally {
        await close();
    }
});
