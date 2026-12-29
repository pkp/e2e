// Helpers for the walk of docs/issues/pkp-lib-10116-csv-import-books-stay-unpublished.md.
// Requiring this file runs nothing. The file, the import and the Dashboard helpers are copied from
// ../command-line-csv-import-empty-submission/lib.js; the publish step from ../amendment-notice-shown-to-no-reader/lib.js.
const fs = require('fs');
const path = require('path');
const {screen, shot, record, idle, sql, cli, outFile, serverLog} = require('../../../probe');

const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const TITLE = 'Monograph lt29f';
const HEADER = 'pressPath,authorString,title,abstract,seriesPath,year,isEditedVolume,locale,filename,doi';

/** One row of the Steps' CSV file: the plugin's sample.csv row with the given title and a PDF the checkout ships. */
function row({title = TITLE, press = 'publicknowledge', locale = 'en', pdf = 'cypress/fixtures/dummy.pdf', doi = 'https://doi.org/10.1111/hex.12487'} = {}) {
    return `${press},Author1 Surname1<author@pkp.sfu.ca>;Author2 Surname2<author2@sfu.pkp.ca>,${title},Abstract text,,2024,1,${locale},${pdf},${doi}`;
}

function writeCsv(name, rows) {
    const file = outFile(name);
    fs.writeFileSync(file, `${[HEADER, ...rows].join('\n')}\n`);
    return file;
}

/** Step 1: run the tool from the OMP directory, under the install's config. */
function runImport(app, csvFile, username) {
    const r = cli(app, 'tools/importExport.php', ['CSVImportExportPlugin', csvFile, username], {timeoutMs: 120_000});
    const strip = (s) => s.split(app.root).join('<omp>').slice(0, 3000);
    return {command: `php tools/importExport.php CSVImportExportPlugin ${path.basename(csvFile)} ${username}`, exit: r.code, stdout: strip(r.stdout), stderr: strip(r.stderr)};
}

/** Every version's state, `submission|submission status|stage|progress|publication|status|date published` (Evidence only). */
function versions(app) {
    return sql(app, `select s.submission_id, s.status, s.stage_id, s.submission_progress, p.publication_id, p.status, p.date_published
        from submissions s join publications p on p.submission_id = s.submission_id order by p.publication_id`).trim().split('\n');
}

/** What the import stored for the newest submission (Evidence only). */
function newestFacts(app) {
    const q = (s) => { try { return flat(sql(app, s), 800); } catch (e) { return `ERR ${flat(e.message, 200)}`; } };
    const pub = '(select current_publication_id from submissions order by submission_id desc limit 1)';
    const sub = '(select max(submission_id) from submissions)';
    return {
        authors: q(`select count(*) from authors where publication_id = ${pub}`),
        formats: q(`select publication_format_id, is_approved, is_available from publication_formats where publication_id = ${pub}`),
        files: q(`select count(*) from submission_files where submission_id = ${sub}`),
        settings: q(`select setting_name, setting_value from publication_settings where publication_id = ${pub} order by setting_name`),
        log: q(`select event_type, message, user_id from event_log where assoc_id = ${sub} and assoc_type = 1048585 order by log_id`),
        decisions: q(`select decision, editor_id, stage_id from edit_decisions where submission_id = ${sub}`),
    };
}

async function snap(page, name) {
    const s = await screen(page);
    record(name, s);
    await shot(page, name).catch(() => {});
    return {url: s.url, title: s.title, main: flat(s.text && s.text.main, 1200), dialog: flat(s.text && s.text.dialog, 1200)};
}

/** Open a reader address and read its status, title and text. */
async function open(app, page, rel) {
    const r = await page.goto(app.url(`/index.php/${app.contextPath}/${rel}`));
    await page.locator('body').waitFor();
    return {status: r && r.status(), title: await page.title(), text: flat(await page.locator('body').innerText(), 1500)};
}

/** Steps 2 and 3: the "Catalog" page, the book's entry, and the page its title opens. */
async function catalogThenBook(app, page, prefix) {
    const o = {};
    const catalog = await open(app, page, 'en/catalog');
    o.catalog = {status: catalog.status, title: catalog.title, text: flat(catalog.text, 700)};
    const link = page.getByRole('link', {name: TITLE}).first();
    o.listed = await link.isVisible().catch(() => false);
    await snap(page, `${prefix}-catalog`);
    if (o.listed) {
        o.href = await link.getAttribute('href');
        const [resp] = await Promise.all([
            page.waitForResponse((r) => r.request().isNavigationRequest() && r.frame() === page.mainFrame(), {timeout: T}),
            link.click(),
        ]);
        await page.waitForLoadState('load');
        o.book = {status: resp.status(), ...(await snap(page, `${prefix}-book`))};
        const pdf = page.locator('a.cmp_download_link').first();
        o.pdfLink = (await pdf.isVisible().catch(() => false)) ? flat(await pdf.innerText()) : false;
        if (o.pdfLink) {                                                 // the file itself, as pressing the link asks for it
            const file = await page.request.get(await pdf.getAttribute('href'));
            o.pdf = {status: file.status(), type: file.headers()['content-type']};
        }
    }
    return o;
}

/** The reader-side lists read by address: home page, feed, OAI-PMH, sitemap, search. */
async function otherReaderSurfaces(app, page) {
    const o = {};
    const log = serverLog(app);
    for (const [k, rel] of Object.entries({
        home: 'en/index', feedRss: 'en/gateway/plugin/WebFeedGatewayPlugin/rss', feedRss2: 'en/gateway/plugin/WebFeedGatewayPlugin/rss2',
        feedAtom: 'en/gateway/plugin/WebFeedGatewayPlugin/atom', oai: 'oai?verb=ListRecords&metadataPrefix=oai_dc', sitemap: 'sitemap',
        search: `en/search?query=${encodeURIComponent('lt29f')}`,
    })) {
        const mark = log.mark();
        const r = await page.request.get(app.url(`/index.php/${app.contextPath}/${rel}`));
        const body = await r.text();
        o[k] = {status: r.status(), namesTitle: body.includes(TITLE), linksBook: /catalog\/book\/19\b/.test(body)};
        if (r.status() >= 500) o[k].log = log.since(mark).map((l) => flat(l, 500)).slice(0, 4);
    }
    return o;
}

async function openDashboard(app, page) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial`));
    await idle(page).catch(() => {});
    await page.locator('table').first().waitFor({timeout: T}).catch(() => {});
    await idle(page).catch(() => {});
}

const rows = (page) => page.locator('tbody tr').evaluateAll((trs) => trs.map((t) => t.innerText.replace(/\s+/g, ' ').trim()).slice(0, 25)).catch(() => []);
const views = (page) => page.locator('nav a, nav button').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 30)).catch(() => []);

/** Press a side menu view by its name; returns its rows. */
async function openView(page, name) {
    await page.locator('nav').getByRole('link', {name: new RegExp(name)}).first()
        .or(page.locator('nav').getByRole('button', {name: new RegExp(name)}).first()).first().click();
    await sleep(800);
    await idle(page).catch(() => {});
    return rows(page);
}

async function search(page, text) {
    const box = page.getByRole('searchbox').first().or(page.locator('input[type=search]').first()).first();
    await box.fill(text);
    await box.press('Enter').catch(() => {});
    await sleep(1500);
    await idle(page).catch(() => {});
    return rows(page);
}

/** Step 4: "View" on the book's row, then "Title & Abstract" of its version; reads the workflow window. */
async function openWorkflow(page) {
    await page.locator('tbody tr').filter({hasText: TITLE}).first().getByRole('button').last().click();
    const d = page.locator('[role="dialog"]').last();
    await d.waitFor({timeout: T});
    await idle(page).catch(() => {});
    await sleep(1000);
    const entry = d.getByRole('link', {name: 'Title & Abstract', exact: true}).last();
    if (!(await entry.isVisible().catch(() => false))) {
        await d.getByRole('link', {name: /^Publication$/}).first().click().catch(() => {});
        await sleep(500);
    }
    await entry.click({timeout: T}).catch(() => {});
    await idle(page).catch(() => {});
    await sleep(1500);
    const text = await d.innerText();
    return {
        status: (text.match(/Status:\s*[^\n]+/) || [null])[0],
        buttons: (await d.getByRole('button').allInnerTexts()).map((t) => flat(t, 60)).filter(Boolean),
        text: flat(text, 1500),
    };
}

/** Way round: "Publish" on the open workflow, answered in the window(s) it opens. */
async function publishByHand(page) {
    const o = {windows: []};
    const btn = page.locator('[role="dialog"]').last().getByRole('button', {name: 'Publish', exact: true}).first();
    if (!(await btn.isVisible().catch(() => false))) return {noPublishButton: true};
    const done = page.waitForResponse((r) => /\/publications\/\d+\/publish/.test(r.url()) && r.request().method() !== 'GET', {timeout: 60_000}).catch(() => null);
    await btn.click();
    for (let i = 0; i < 3; i++) {
        await idle(page).catch(() => {});
        await sleep(1500);
        const top = page.locator('[role="dialog"]').last();
        o.windows.push(flat(await top.innerText().catch(() => null), 700));
        const next = top.getByRole('button', {name: /^(Confirm|Publish|OK|Yes)$/}).last();
        if (!(await next.isVisible().catch(() => false))) break;
        await next.click();
        const r = await Promise.race([done, sleep(4000).then(() => undefined)]);
        if (r) { o.publish = r.status(); break; }
    }
    await idle(page).catch(() => {});
    await sleep(1500);
    o.after = ((await page.locator('[role="dialog"]').last().innerText().catch(() => '')).match(/Status:\s*[^\n]+/) || [null])[0];
    return o;
}

module.exports = {TITLE, flat, row, writeCsv, runImport, versions, newestFacts, snap, open, catalogThenBook, otherReaderSurfaces, openDashboard, rows, views, openView, search, openWorkflow, publishByHand};
