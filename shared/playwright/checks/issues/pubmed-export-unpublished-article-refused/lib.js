// Helpers of walk.js (docs/issues/pkp-lib-10251-pubmed-export-unpublished-article-refused.md).
// Requiring this file runs nothing. The PubMed page helpers are copied from ../pubmed-title-html-as-text/lib.js
// and ../pubmed-command-line-issue-export-fails/lib.js, the 3.5 issue window from
// ../category-order-of-articles-ignored/lib.js, so this folder stays self-contained.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {expect} = require('@playwright/test');
const {idle, serverLog, screen, shot, record} = require('../../../probe');

const T = 30_000;
const PUBLISHED_ISSUE = 'Vol. 1 No. 2 (2014)';
const DATED_ISSUE = 'Vol. 2 No. 1 (2015)';   // unpublished; the dataset gives it a "Date Published"
const NEW_ISSUE = 'Vol. 29 No. 7 (2027)';    // made on screen, "Date Published" left empty
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => (u == null ? u : String(u).replace(/^https?:\/\/[^/]+/, ''));
const is35 = (app) => app.line === 'stable-3_5_0';

/** What a PubMed file holds: its size, hash and, per article, its title and whether it has a publication date. */
function pubmedFile(xml) {
    const articles = (xml.match(/<Article>[\s\S]*?<\/Article>/g) || []).map((a) => {
        const journal = (a.match(/<Journal>[\s\S]*?<\/Journal>/) || [''])[0];
        return {
            title: flat((a.match(/<(ArticleTitle|VernacularTitle)>([\s\S]*?)<\/\1>/) || [])[2], 90),
            pubDate: flat((journal.match(/<PubDate[\s\S]*?<\/PubDate>/) || [null])[0], 160),
        };
    });
    return {bytes: Buffer.byteLength(xml), sha1: crypto.createHash('sha1').update(xml).digest('hex'), count: articles.length, articles};
}

/** Tools › Import/Export › a tool (by its link) › one of its tabs. */
async function openTool(page, app, tool, tab) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/management/tools`));
    await idle(page);
    await page.getByRole('link', {name: tool}).first().click();
    await page.locator('#exportTabs > ul, #importExportTabs > ul').first().waitFor({timeout: T});
    await idle(page);
    await page.getByRole('tab', {name: tab, exact: true}).click();
    await idle(page);
    await sleep(500);
}

const panel = (page) => page.locator('#exportSubmissions-tab');
const boxes = (page) => panel(page).locator('input[name="selectedSubmissions[]"]');

/** The "Export Articles" list as shown: heading, each row's submission ID, text and tick. */
async function readList(page) {
    await panel(page).locator('.listPanel__item').first().waitFor({timeout: T}).catch(() => {});
    await idle(page);
    return {
        heading: flat(await panel(page).locator('h2').first().innerText().catch(() => null)),
        rows: await boxes(page).evaluateAll((els) => els.map((e) => ({
            id: Number(e.value), ticked: e.checked,
            text: (e.closest('.listPanel__item')?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 70),
        }))),
    };
}

/** Tick a submission's row; false when the list does not offer it. */
async function tick(page, id) {
    const box = panel(page).locator(`input[name="selectedSubmissions[]"][value="${id}"]`);
    if (!(await box.count())) return false;
    await box.check();
    return true;
}

/** Press an export button (`tabId`'s "Export Articles" / "Export Issues"); what came back. */
async function pressExport(page, app, {tabId, button, op}, saveTo) {
    fs.rmSync(saveTo, {force: true});
    const log = serverLog(app);
    const from = log.mark();
    const answered = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes(`PubMedExportPlugin/${op}`), {timeout: 90_000});
    const downloaded = page.waitForEvent('download', {timeout: 90_000}).catch(() => null);
    await page.locator(tabId).getByRole('button', {name: button, exact: true}).click();
    const res = await answered;
    const out = {request: `POST ${rel(res.url()).split('?')[0]}`, status: res.status(), disposition: res.headers()['content-disposition'] || null};
    if (/attachment/.test(out.disposition || '')) {
        const dl = await downloaded;
        await dl.saveAs(saveTo);
        out.file = pubmedFile(fs.readFileSync(saveTo, 'utf8'));
    } else {
        await page.waitForLoadState('domcontentloaded').catch(() => {});
        await sleep(800);
        out.leftFor = rel(page.url());
        out.heading = flat(await page.locator('h2').first().innerText().catch(() => null));
        const errors = (await page.locator('body > p').allInnerTexts().catch(() => [])).map((t) => flat(t, 300)).filter((t) => /^(Element|No declaration|Attribute)/.test(t));
        out.errorCount = errors.length;
        out.errors = [...new Set(errors)];
        const xml = await page.locator('pre').first().innerText().catch(() => '');
        if (xml) out.refusedFile = pubmedFile(xml);
        out.errorsNameAnArticle = out.refusedFile ? out.refusedFile.articles.some((a) => a.title && errors.join(' ').includes(a.title)) : null;
    }
    await sleep(1000);
    out.log = log.since(from).map((l) => flat(l, 260));
    return out;
}
const exportArticles = (page, app, saveTo) => pressExport(page, app, {tabId: '#exportSubmissions-tab', button: 'Export Articles', op: 'exportSubmissions'}, saveTo);
const exportIssuesPress = (page, app, saveTo) => pressExport(page, app, {tabId: '#exportIssues-tab', button: 'Export Issues', op: 'exportIssues'}, saveTo);

/** The "Export Issues" tab: tick the named issues, press "Export Issues". */
async function exportIssues(page, app, names, saveTo) {
    await openTool(page, app, 'PubMed XML Export Plugin', 'Export Issues');
    const rows = page.locator('#exportIssues-tab tr.gridRow');
    await rows.first().waitFor({timeout: T});
    await idle(page);
    const listed = (await rows.allInnerTexts()).map((x) => flat(x, 120));
    for (const n of names) await rows.filter({hasText: n}).first().locator('input[type=checkbox]').check();
    return {listed, ticked: names, ...(await exportIssuesPress(page, app, saveTo))};
}

function publication(page, app) {
    const {PublicationScreen} = require(path.join(app.suiteDir, 'pages', 'PublicationMetadataPages.js'));
    return new PublicationScreen(page, app.contextPath);
}

function workflow(page, app) {
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    return new WorkflowPage(page, app.contextPath, {labels: {publicationGroup: 'Publication'}});
}

async function openEntry(page, app, id, entry) {
    const frame = workflow(page, app);
    await frame.gotoEditorial(id);
    await idle(page);
    const link = is35(app) ? frame.menuLink(entry).last() : await frame.revealPublicationEntry(entry);
    await link.click();
    await idle(page);
    await sleep(800);
}

const isPublicationSave = (r) => /\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET';

/** 3.5: the "Issue" page's "Assign to Issue" window. */
async function assignIssue35(page, issueName) {
    await page.getByRole('button', {name: /^(Assign to Issue|Change Issue)$/}).first().click();
    const dialog = page.getByRole('dialog').filter({has: page.locator('select[name="issueId"]')}).last();
    const select = dialog.locator('select[name="issueId"]');
    await expect(select).toBeVisible({timeout: T});
    await select.selectOption((await select.locator('option').filter({hasText: issueName}).first().getAttribute('value')) || '');
    const saved = page.waitForResponse(isPublicationSave, {timeout: T});
    await dialog.getByRole('button', {name: /^(Save|Assign|OK)$/}).last().click();
    const r = (await saved).status();
    await idle(page);
    await sleep(1000);
    return r;
}

/** Issues › "Create Issue": NEW_ISSUE, with no title and no "Date Published". */
async function createIssue(page, app) {
    const {IssuesAdmin} = require('../../../pages/IssuesPages.js');
    const issues = new IssuesAdmin(page, app.contextPath);
    await issues.goto('Future Issues');
    const {form} = await issues.openCreate();
    await form.volumeBox().fill('29');
    await form.numberBox().fill('7');
    await form.yearBox().fill('2027');
    await form.setShowBoxes({Title: false});
    const out = {dateBox: await form.dateBox().inputValue(), save: (await form.save()).status()};
    await idle(page);
    out.listed = flat(await page.locator('tr.gridRow').filter({hasText: NEW_ISSUE}).first().innerText().catch(() => null), 120);
    return out;
}

/**
 * Put a submission in an unpublished issue through the workflow: main's "Publish" panel with `assignment`
 * (the radio's words); 3.5's "Schedule For Publication", which asks for the issue first.
 */
async function putInFutureIssue(page, app, id, issueName, assignment, label, stage = 'VoR') {
    const out = {id, issueName, assignment, windows: []};
    const answered = page.waitForResponse((r) => /\/publish$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: 120_000});
    answered.catch(() => {});
    await openEntry(page, app, id, 'Title & Abstract');
    if (is35(app)) {
        await page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: /^(Publish|Schedule For Publication)$/}).first().click();
        const select = page.locator('select[name="issueId"]').last();
        await select.waitFor({timeout: T});
        const dialog = page.getByRole('dialog').filter({has: page.locator('select[name="issueId"]')}).last();
        await select.selectOption((await select.locator('option').filter({hasText: issueName}).first().getAttribute('value')) || '');
        out.windows.push(flat(await dialog.locator('h1, h2').last().innerText().catch(() => null)));
        const saved = page.waitForResponse(isPublicationSave, {timeout: T});
        await dialog.getByRole('button', {name: 'Save', exact: true}).last().click();
        out.issueSave = (await saved).status();
        await idle(page);
        await sleep(1500);
    } else {
        const pub = publication(page, app);
        const pane = await pub.pressPublish();
        await pub.fillVersionDetails(pane);
        const stages = pane.locator('select[name="versionStage"]');
        await stages.selectOption(stage);
        out.stage = flat(await stages.locator('option:checked').innerText());
        await pane.getByRole('radio', {name: assignment, exact: true}).check();
        await pub.selectIssueOption(pane, new RegExp(issueName.replace(/[.()]/g, '\\$&')));
        await sleep(500);
        await pane.getByRole('button', {name: 'Confirm', exact: true}).click();
        await sleep(1500);
    }
    const confirm = page.getByRole('dialog').getByRole('button', {name: /^(Publish|Schedule For Publication|Schedule)$/}).last();
    await confirm.waitFor({timeout: T});
    await sleep(1000);
    out.windows.push(flat(await page.getByRole('dialog').last().innerText(), 400));
    await confirm.click();
    out.publish = (await answered).status();
    await idle(page);
    await sleep(1000);
    record(label, await screen(page));
    await shot(page, label).catch(() => {});
    return out;
}

/** The dashboard's "Published" view: the submission IDs it lists. */
async function readPublishedView(page, app) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial`));
    await idle(page);
    await page.getByRole('navigation').getByRole('link', {name: /Published$/}).first().click();
    await idle(page);
    await sleep(1500);
    return {heading: flat(await page.locator('h1').first().innerText().catch(() => null)),
        rows: (await page.locator('main table tbody tr').allInnerTexts()).map((t) => flat(t, 90))};
}

/** Give an article the published issue on its publication page and save, without publishing it. */
async function assignPublishedIssue(page, app, id) {
    if (is35(app)) {
        await openEntry(page, app, id, 'Issue');
        return {id, save: await assignIssue35(page, PUBLISHED_ISSUE)};
    }
    await openEntry(page, app, id, 'Publication Settings');
    await page.getByRole('radio', {name: 'Assign To Current/Back Issue', exact: true}).check();
    const select = page.locator('select[name="issueId"]:visible').first();
    await expect(select).toBeVisible({timeout: T});
    await select.selectOption((await select.locator('option').filter({hasText: PUBLISHED_ISSUE}).first().getAttribute('value')) || '');
    const saved = page.waitForResponse(isPublicationSave, {timeout: T});
    await page.getByRole('button', {name: 'Save', exact: true}).last().click();
    const r = (await saved).status();
    await idle(page);
    return {id, save: r, status: flat(await page.locator('[data-cy="workflow-controls-left"]').innerText().catch(() => null), 200)};
}

module.exports = {T, readPublishedView, PUBLISHED_ISSUE, DATED_ISSUE, NEW_ISSUE, sleep, flat, is35, openTool, readList, tick, panel, exportArticles, exportIssues, createIssue, putInFutureIssue, assignPublishedIssue};
