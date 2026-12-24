// Helpers of walk.js (docs/issues/U63-OJS13-command-line-pubmed-issue-export-fails.md).
// Requiring this file runs nothing. The page helpers are copied from ../pubmed-title-html-as-text/lib.js
// and ../../U63/I1/i1.js, so this folder stays self-contained.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {cli, idle} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => (u == null ? u : String(u).replace(/^https?:\/\/[^/]+/, ''));

/** What a PubMed file holds. */
function pubmedFile(file) {
    if (!fs.existsSync(file)) return {exists: false};
    const x = fs.readFileSync(file, 'utf8');
    return {
        exists: true, bytes: Buffer.byteLength(x), sha1: crypto.createHash('sha1').update(x).digest('hex'),
        articles: (x.match(/<Article>/g) || []).length,
        titles: [...x.matchAll(/<ArticleTitle>([\s\S]*?)<\/ArticleTitle>/g)].map((m) => flat(m[1], 160)),
    };
}

/** `php tools/importExport.php PubMedExportPlugin <file> publicknowledge <args>` from the OJS directory. */
function pubmedCli(app, file, args) {
    fs.rmSync(file, {force: true});
    const r = cli(app, 'tools/importExport.php', ['PubMedExportPlugin', file, app.contextPath, ...args]);
    const strip = (s) => s.split(path.resolve(app.root)).join('<ojs>').trim().slice(0, 3000);
    return {command: `php tools/importExport.php PubMedExportPlugin ${path.basename(file)} ${app.contextPath} ${args.join(' ')}`.trim(),
        exit: r.code, stdout: strip(r.stdout), stderr: strip(r.stderr), file: pubmedFile(file)};
}

/** Tools › Import/Export › "PubMed XML Export Plugin" › "Export Issues", reached by its links. */
async function openExportIssues(page, app) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/management/tools`));
    await idle(page);
    await page.getByRole('link', {name: 'PubMed XML Export Plugin'}).first().click();
    await page.locator('#exportTabs > ul').waitFor({timeout: T});
    await idle(page);
    await page.locator('#exportTabs > ul').getByRole('tab', {name: 'Export Issues', exact: true}).click();
    await page.locator('#exportIssues-tab tr.gridRow').first().waitFor({timeout: T});
    await idle(page);
    return page.locator('#exportIssues-tab tr.gridRow').allInnerTexts().then((a) => a.map((x) => flat(x, 160)));
}

/** Tick the issue's box and press "Export Issues"; the downloaded file goes to `file`. */
async function exportIssueOnScreen(page, issueName, file) {
    fs.rmSync(file, {force: true});
    await page.locator('#exportIssues-tab tr.gridRow').filter({hasText: issueName}).first().locator('input[type=checkbox]').check();
    const answered = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes('PubMedExportPlugin/exportIssues'), {timeout: 90_000});
    const downloaded = page.waitForEvent('download', {timeout: 90_000}).catch(() => null);
    await page.locator('#exportIssues-tab').getByRole('button', {name: 'Export Issues', exact: true}).click();
    const res = await answered;
    const out = {request: `POST ${rel(res.url()).replace(/csrfToken=[^&]+/, 'csrf')}`, status: res.status(), disposition: res.headers()['content-disposition'] || null};
    if (/attachment/.test(out.disposition || '')) {
        const dl = await downloaded;
        await dl.saveAs(file);
        out.file = pubmedFile(file);
    } else {
        await sleep(1000);
        out.page = flat(await page.locator('body').innerText().catch(() => null), 800);
    }
    return out;
}

module.exports = {flat, pubmedCli, openExportIssues, exportIssueOnScreen};
