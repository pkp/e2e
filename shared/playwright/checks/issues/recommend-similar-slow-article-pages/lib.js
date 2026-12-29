// Helpers for walk.js (issue report docs/issues/pkp-lib-9897-recommend-similar-slow-article-pages.md):
// the Native XML Plugin's "Import" tab, the plugin's box on the "Plugins" list, and an article's
// public page with the time the server took and its "Similar Articles" list. Requiring this file runs
// nothing. Adapted from the recommend-by-author-slow-article-pages walk, so this folder stands alone.
const os = require('os');
const {idle, shot, sql, cli} = require('../../../probe');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const NATIVE = '/management/importexport/plugin/NativeImportExportPlugin';
const PLUGIN = 'recommendbysimilarityplugin';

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

/** Settings › Website › "Plugins": "Recommend Similar Articles" ticked or unticked. */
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

/** The queued jobs the imports left (they fill the search index), run with the app's own tool. */
async function settleJobs(app) {
    const count = () => Number(sql(app, 'SELECT count(*) FROM jobs'));
    const before = count();
    for (let i = 0; i < 10 && count() > 0; i++) cli(app, 'lib/pkp/tools/jobs.php', ['work', '--stop-when-empty=1']);
    return {before, after: count(), failed: Number(sql(app, 'SELECT count(*) FROM failed_jobs'))};
}

/** An article's public page, `views` times: the seconds until the server's answer, and the "Similar Articles" list. */
async function readArticle(page, app, id, {views = 4, query = ''} = {}) {
    const seconds = [];
    const load = [os.loadavg()[0]]; // the machine's, beside each time: other work on it slows the page
    let response = null;
    for (let i = 0; i < views; i++) {
        response = await page.goto(app.url(`/index.php/${app.contextPath}/en/article/view/${id}${query}`), {timeout: 900_000});
        const t = response.request().timing();
        seconds.push(Math.round(t.responseStart - t.requestStart) / 1000);
    }
    load.push(os.loadavg()[0]);
    await idle(page).catch(() => {});
    const section = page.locator('#articlesBySimilarityList');
    const shown = (await section.count()) > 0;
    const links = section.locator('ul').first().locator('li');
    return {
        id: `${id}${query}`,
        status: response.status(),
        title: flat(await page.locator('h1').first().innerText().catch(() => null), 120),
        seconds,
        middle: [...seconds].sort((a, b) => a - b)[Math.floor((seconds.length - 1) / 2)],
        load: load.map((l) => Math.round(l * 10) / 10),
        heading: shown ? flat(await section.locator('h2').innerText()) : null,
        list: shown ? (await links.allInnerTexts()).map((t) => flat(t, 200)) : [],
        ids: shown ? await links.locator('a[href*="/article/view/"]').evaluateAll((a) => a.map((x) => Number(x.href.split('/').pop()))) : [],
        pages: shown ? flat(await section.locator('.cmp_pagination').innerText().catch(() => ''), 120) : null,
    };
}

/**
 * Each listed article's rank as the plugin defines it, `<distinct keywords matched>/<matches>`, read
 * from the search index: the list's order says nothing about articles of equal rank, so two runs
 * are compared by these.
 */
function ranks(app, articleId, ids) {
    if (!ids.length) return [];
    const rows = sql(app, `WITH words AS (
            SELECT DISTINCT regexp_split_to_table(lower(es.setting_value), '\\s+') AS word
            FROM submissions s
            JOIN controlled_vocabs v ON v.assoc_id = s.current_publication_id AND v.symbolic = 'submissionKeyword'
            JOIN controlled_vocab_entries e ON e.controlled_vocab_id = v.controlled_vocab_id
            JOIN controlled_vocab_entry_settings es ON es.controlled_vocab_entry_id = e.controlled_vocab_entry_id AND es.setting_name = 'name'
            WHERE s.submission_id = ${articleId})
        SELECT o.submission_id, count(DISTINCT k.keyword_id), count(*)
        FROM submission_search_objects o
        JOIN submission_search_object_keywords ok ON ok.object_id = o.object_id
        JOIN submission_search_keyword_list k ON k.keyword_id = ok.keyword_id
        WHERE k.keyword_text IN (SELECT word FROM words) AND o.submission_id IN (${ids.join(',')})
        GROUP BY o.submission_id`);
    const byId = new Map(rows.split('\n').filter(Boolean).map((r) => r.split('|')).map(([i, d, n]) => [Number(i), `${d}/${n}`]));
    return ids.map((i) => byId.get(i) || '0/0');
}

/** A phrase typed into the search box above a submissions list: the list's answer to it. */
async function searchList(page, box, phrase) {
    const answered = page.waitForResponse((r) => /\/_submissions/.test(r.url()) && new URL(r.url()).searchParams.get('searchPhrase') === phrase, {timeout: 60_000}).catch(() => null);
    await box.fill('');
    await box.pressSequentially(phrase, {delay: 25});
    const r = await answered;
    if (!r) return {phrase, answer: null};
    const body = await r.json().catch(() => ({}));
    const t = r.request().timing();
    return {phrase, status: r.status(), seconds: Math.round(t.responseStart - t.requestStart) / 1000, total: body.itemsMax, ids: (body.items || []).map((i) => i.id)};
}

module.exports = {searchList, ranks, sleep, flat, importFile, setPlugin, settleJobs, readArticle};
