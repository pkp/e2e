// Helpers for walk.js (issue report docs/issues/pkp-lib-5887-recommend-by-author-organization-matches-everyone.md):
// the Native XML Plugin's "Import" tab, the plugin's box on the "Plugins" list, and an article's
// public page with the time the server took. Requiring this file runs nothing. importFile() and
// enablePlugin() are adapted from the native-import-publication-not-current and
// recommend-by-author-list-never-shown walks,
// addContributor() and publish() from the latter, so this folder stands alone.
const path = require('path');
const {idle, shot, sql} = require('../../../probe');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const NATIVE = '/management/importexport/plugin/NativeImportExportPlugin';
const PLUGIN = 'recommendbyauthorplugin';

/** Tools › Import/Export › "Native XML Plugin" › "Import": upload one file, press "Import", read the results tab. */
async function importFile(page, app, file) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en${NATIVE}`));
    await page.locator('#importExportTabs').waitFor({timeout: 30_000});
    await idle(page).catch(() => {});
    await page.getByRole('tab', {name: 'Import', exact: true}).first().click();
    const uploaded = page.waitForResponse((r) => r.url().includes('uploadImportXML'), {timeout: 60_000});
    await page.locator('#importXmlForm input[type=file]').first().setInputFiles(file);
    const up = await uploaded;
    await idle(page).catch(() => {});
    await sleep(500);
    const answered = page.waitForResponse((r) => /NativeImportExportPlugin\/import(\?|$)/.test(r.url()), {timeout: 900_000});
    const from = Date.now();
    await page.locator('#importXmlForm').getByRole('button', {name: 'Import', exact: true}).click();
    const done = await answered;
    const seconds = Math.round((Date.now() - from) / 1000);
    await idle(page).catch(() => {});
    await sleep(800);
    const panel = await page.locator('#importExportTabs [role="tabpanel"]:visible').first().innerText().catch(() => '');
    const items = [...panel.matchAll(/"(\d+)"\s*-\s*"([^"]+)"/g)].map((m) => ({id: Number(m[1]), title: m[2]}));
    return {upload: up.status(), status: done.status(), seconds, says: flat(panel, 160), count: items.length, last: items[items.length - 1] || null};
}

/** Settings › Website › "Plugins": "Recommend Articles by Author" ticked or unticked. */
async function setPlugin(page, app, on) {
    const {CitationStyleSettings} = require('../../../pages/ArticleLandingPages');
    const settings = new CitationStyleSettings(page, app.contextPath);
    settings.pluginId = PLUGIN;
    await settings.openPlugins();
    const was = await settings.enabledBox().isChecked();
    if (was !== on) await settings.setEnabled(on);
    await shot(page, `plugins-${on ? 'on' : 'off'}`).catch(() => {});
    return {was, now: await settings.enabledBox().isChecked(), row: flat(await settings.row().innerText())};
}

/** Open the journal's home until the queued jobs of the imports are done, so no page time includes one. */
async function settleJobs(page, app) {
    let jobs = Number(sql(app, 'SELECT count(*) FROM jobs'));
    const before = jobs;
    for (let i = 0; i < 200 && jobs > 0; i++) {
        await page.goto(app.url(`/index.php/${app.contextPath}/en/index`), {timeout: 300_000}).catch(() => {});
        await sleep(500);
        jobs = Number(sql(app, 'SELECT count(*) FROM jobs'));
    }
    return {before, after: jobs};
}

/** An article's public page, `views` times: the seconds until the server's answer, and the plugin's list. */
async function readArticle(page, app, id, views = 4) {
    const seconds = [];
    let response = null;
    for (let i = 0; i < views; i++) {
        response = await page.goto(app.url(`/index.php/${app.contextPath}/en/article/view/${id}`), {timeout: 600_000});
        const t = response.request().timing();
        seconds.push(Math.round(t.responseStart - t.requestStart) / 1000);
    }
    await idle(page).catch(() => {});
    const list = page.locator('#articlesBySameAuthorList li');
    return {
        id,
        status: response.status(),
        title: flat(await page.locator('h1').first().innerText().catch(() => null), 120),
        contributors: await page.locator('.obj_article_details .authors > li, .obj_article_details .authors li .name').evaluateAll((e) => e.filter((x) => x.classList.contains('name')).length),
        seconds,
        list: (await list.allInnerTexts()).map((t) => flat(t, 200)),
    };
}

/** A submission's Publication › "Contributors" › "Add Contributor": an organization ("Organization or group") or a person, "Author", "Save". */
async function addContributor(page, app, submissionId, {organization, given, family, email, country}) {
    const {PublicationScreen} = require(path.join(app.suiteDir, 'pages', 'PublicationMetadataPages.js'));
    const {ContributorsPanel} = require(path.join(app.suiteDir, 'pages', 'ContributorPages.js'));
    const pub = new PublicationScreen(page, app.contextPath);
    await pub.gotoWorkflow(submissionId);
    await pub.openEntry('Contributors');
    const panel = new ContributorsPanel(page);
    const dialog = await panel.openAdd();
    if (organization) {
        await panel.chooseType(dialog, 'Organization or group');
        await panel.organizationNameInput(dialog).fill(organization);
        await panel.control(dialog, 'country').selectOption({label: country});
    } else {
        await panel.fillPerson(dialog, {given, family, email, country});
    }
    const author = dialog.getByRole('checkbox', {name: 'Author', exact: true});
    if ((await author.count()) && !(await author.isChecked())) await author.check();
    await panel.savePanel(dialog);
    await idle(page);
    const rows = (await panel.rows().allInnerTexts()).map((t) => flat(t, 120));
    await shot(page, `contributors-${submissionId}`).catch(() => {});
    return {submissionId, rows};
}

/** The publish button and its window: "Assign To Current/Back Issue", the issue named. */
async function publish(page, app, submissionId, issueLabel) {
    const {PublicationScreen} = require(path.join(app.suiteDir, 'pages', 'PublicationMetadataPages.js'));
    const pub = new PublicationScreen(page, app.contextPath);
    await pub.gotoWorkflow(submissionId);
    await pub.openEntry('Title & Abstract');
    await pub.publish({backIssueLabel: issueLabel});
    await idle(page);
    return {submissionId, status: flat(await pub.leftControls().innerText().catch(() => ''), 200)};
}

module.exports = {sleep, flat, importFile, setPlugin, settleJobs, readArticle, addContributor, publish};
