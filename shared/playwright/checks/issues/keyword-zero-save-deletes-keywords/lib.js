// Helpers of walk.js (issue report docs/issues/pkp-lib-14130-keyword-zero-save-deletes-keywords.md).
// Requiring this file runs nothing. The "Keywords" helpers are copies of the ones in
// keywords-order-not-kept/lib.js, so this folder stands alone.
const crypto = require('crypto');
const {idle, serverLog, screen, record, shot, sql} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** Per app: the published item of the default dataset the steps open. */
const CASES = {
    ojs: {id: 17, title: 'Antimicrobial, heavy metal resistance and plasmid profile of coliforms isolated from nosocomial infections in a hospital in Isfahan, Iran'},
    omp: {id: 5, title: 'Bomb Canada and Other Unkind Remarks in the American Media'},
    ops: {id: 6, title: 'Developing efficacy beliefs in the classroom'},
};
/** The OAI-PMH formats that go through stripAssocArray(). */
const FORMATS = {ojs: ['oai_dc', 'marcxml', 'oai_marc'], omp: ['oai_dc'], ops: ['oai_dc']};

/**
 * An OAI-PMH list asked for as a harvester does (no session), and the PHP lines the server wrote while
 * answering: the status, how many records, a hash of the answer without its dates, the subjects, whether a
 * record still holds an escaped HTML tag, and each distinct log line with its count.
 */
async function harvest(app, ctx = 'publicknowledge', format = 'oai_dc') {
    const log = serverLog(app);
    const from = log.mark();
    const address = `/index.php/${ctx}/oai?verb=ListRecords&metadataPrefix=${format}`;
    const r = await fetch(app.url(address));
    const xml = await r.text();
    await sleep(600);
    const lines = {};
    for (const l of log.since(from)) {
        if (/redirectContextId/.test(l)) continue; // 3.5's own line on every request, another matter
        const k = l.replace(/^\[[^\]]*\]\s*/, '').replace(/ in \S*?\/(lib\/pkp\/|plugins\/|classes\/)/, ' in $1');
        lines[k] = (lines[k] || 0) + 1;
    }
    return {
        address,
        status: r.status,
        records: (xml.match(/<record>/g) || []).length,
        lines,
        sha: crypto.createHash('sha256').update(xml.replace(/<(responseDate|datestamp)>[^<]*<\/\1>/g, '')).digest('hex').slice(0, 16),
        escapedTags: (xml.match(/&lt;\/?(p|b|i|em|strong|br)\b/g) || []).length,
        subjects: [...xml.matchAll(/<dc:subject[^>]*>([^<]*)<\/dc:subject>/g)].map((m) => m[1]),
    };
}

const keywordBox = (page) => page.locator('input[id$="-keywords-control-en"]').first();

/** The terms in the "Keywords" box, in order. */
async function chips(page) {
    const field = keywordBox(page).locator('xpath=ancestor::*[.//button[starts-with(@aria-label,"Remove ") or starts-with(normalize-space(.),"Remove ")]][1]');
    if (!(await field.count())) return [];
    return field.getByRole('button', {name: /^Remove /}).evaluateAll((bs) => bs.map((b) => (b.getAttribute('aria-label') || b.innerText).replace(/\s+/g, ' ').trim().replace(/^Remove /, '')));
}

/** The submission from the editorial dashboard, then a page of its newest version ("Metadata", "Title & Abstract"). */
async function openEntry(page, app, id, label) {
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    const wf = new WorkflowPage(page, app.contextPath, {labels: {publicationGroup: app.name === 'ops' ? 'Preprint' : 'Publication'}});
    await wf.gotoEditorial(id);
    await idle(page);
    await wf.expandLatestVersionNode().catch(() => {}); // 3.5 has no version nodes
    const links = wf.menuLink(label);
    for (let i = (await links.count()) - 1; i >= 0; i--) {
        if (!(await links.nth(i).isVisible().catch(() => false))) continue;
        await links.nth(i).click();
        break;
    }
    if (label === 'Metadata') await keywordBox(page).waitFor({state: 'visible', timeout: T});
    else await page.locator('#titleAbstract-title-control-en_ifr').waitFor({state: 'visible', timeout: T});
    await idle(page);
    await sleep(1000);
}

/** The open form's "Save": the request's status, what the screen shows after it, and the server's log lines. */
async function save(page, app, name) {
    const log = serverLog(app);
    const from = log.mark();
    const saved = page.waitForResponse((r) => /\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await page.getByRole('button', {name: 'Save', exact: true}).last().click();
    const r = await saved;
    const out = {status: r ? r.status() : null};
    if (r && r.status() >= 400) out.answer = flat(await r.text().catch(() => ''), 400);
    await sleep(2500);
    const s = await screen(page);
    record(name, s);
    await shot(page, name, {viewport: true}).catch(() => {});
    out.notices = s.notices;
    out.savedShown = await page.locator('[role="status"]').filter({hasText: 'Saved'}).first().isVisible().catch(() => false);
    const dialogs = await page.getByRole('dialog').allInnerTexts().catch(() => []);
    out.topWindow = dialogs.length > 1 ? flat(dialogs[dialogs.length - 1], 300) : null;
    out.log = log.since(from).filter((l) => !/redirectContextId/.test(l)).map((l) => flat(l, 300)).slice(0, 4);
    return out;
}

/** "Metadata" › "Keywords": each term typed and Enter pressed, then "Save". */
async function addKeywords(page, app, id, terms, name) {
    await openEntry(page, app, id, 'Metadata');
    const out = {before: await chips(page)};
    for (const term of terms) {
        await keywordBox(page).click();
        await keywordBox(page).pressSequentially(term, {delay: 20});
        await keywordBox(page).press('Enter');
        await sleep(500);
    }
    out.typed = await chips(page);
    out.save = await save(page, app, name);
    return out;
}

/** "Metadata" opened afresh: the terms in "Keywords". */
async function readKeywords(page, app, id, name) {
    await openEntry(page, app, id, 'Metadata');
    const terms = await chips(page);
    record(name, await screen(page));
    await shot(page, name, {viewport: true}).catch(() => {});
    return terms;
}

/** A page of the publication opened and saved with nothing changed. */
async function saveUnchanged(page, app, id, label, name) {
    await openEntry(page, app, id, label);
    return save(page, app, name);
}

/** The way round: "Remove null" on "Keywords", "Save". */
async function removeNull(page, app, id, name) {
    await openEntry(page, app, id, 'Metadata');
    const b = page.getByRole('button', {name: 'Remove null'}).first();
    if (!(await b.count())) return {offered: false};
    await b.click();
    await sleep(500);
    return {offered: true, save: await save(page, app, name)};
}

const controls = (page) => page.locator('[data-cy="workflow-controls-right"]');
const HEADER = /^(Publish|Post|Schedule For Publication|Unpublish|Unpost|Unschedule|Preview|View)$/;

/** The item reopened from the dashboard on "Title & Abstract": the publishing buttons and the "Status:" line. */
async function publishState(page, app, id, name) {
    await openEntry(page, app, id, 'Title & Abstract');
    const buttons = (await page.getByRole('button').or(page.getByRole('link')).allInnerTexts()).map((t) => t.trim()).filter((t) => HEADER.test(t));
    const left = flat(await page.locator('[data-cy="workflow-controls-left"]').innerText().catch(() => null), 200);
    record(name, await screen(page));
    await shot(page, name, {viewport: true}).catch(() => {});
    return {buttons, left};
}

/**
 * "Title & Abstract" › "Publish" ("Schedule For Publication", "Post") through "Review Publishing Details" when
 * it opens (on a journal: "Version of Record", a major version, the first assignment and issue offered) and the
 * confirmation. The answer, what the screen shows and the server's log.
 */
async function publish(page, app, id, name) {
    await openEntry(page, app, id, 'Title & Abstract');
    const log = serverLog(app);
    const from = log.mark();
    const out = {};
    const button = controls(page).getByRole('button', {name: /^(Schedule For Publication|Publish|Post)$/}).first();
    await button.waitFor({state: 'visible', timeout: T});
    out.button = flat(await button.innerText(), 60);
    await button.click();
    const panel = page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'}).last();
    const confirm = page.getByRole('dialog').filter({hasText: /Are you sure you want to/}).last();
    const opened = await Promise.race([
        panel.getByRole('button', {name: 'Confirm', exact: true}).waitFor({state: 'visible', timeout: T}).then(() => 'panel'),
        confirm.waitFor({state: 'visible', timeout: T}).then(() => 'confirm'),
    ]).catch(() => null);
    await idle(page).catch(() => {});
    await sleep(2000);
    if (opened === 'panel') {
        const stage = panel.locator('select[name="versionStage"]');
        if ((await stage.isVisible().catch(() => false)) && !(await stage.inputValue())) await stage.selectOption('VoR').catch(() => {});
        const minor = panel.locator('select[name="versionIsMinor"]');
        if ((await minor.isVisible().catch(() => false)) && !(await minor.inputValue())) await minor.selectOption('false').catch(() => {});
        const radios = panel.locator('input[name="assignment"]');
        if ((await radios.count()) && !(await panel.locator('input[name="assignment"]:checked').count())) await radios.first().check();
        await sleep(800);
        const issue = panel.locator('select[name="issueId"]');
        if ((await issue.isVisible().catch(() => false)) && !(await issue.inputValue())) {
            const values = await issue.locator('option').evaluateAll((os) => os.map((o) => o.value).filter(Boolean));
            if (values.length) await issue.selectOption(values[0]);
        }
        if (await issue.isVisible().catch(() => false)) out.issue = flat(await issue.locator('option:checked').innerText(), 80);
        out.assignment = flat(await panel.locator('input[name="assignment"]:checked').locator('xpath=..').innerText().catch(() => null), 120);
        const refused = [];
        const on = (r) => { if (r.status() >= 400 && /\/api\/v1\//.test(r.url())) refused.push(r); };
        page.on('response', on);
        await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
        for (let i = 0; i < 40 && !refused.length && !(await confirm.isVisible().catch(() => false)); i++) await sleep(500);
        page.off('response', on);
        if (refused.length) {
            // "Confirm" saves the publication: a save that fails ends here, before the confirmation
            await sleep(2500);
            const s = await screen(page);
            record(name, s);
            await shot(page, name, {viewport: true}).catch(() => {});
            const r = refused[0];
            out.panelRefused = {status: r.status(), request: `${r.request().method()} ${new URL(r.url()).pathname}`, answer: flat(await r.text().catch(() => ''), 200)};
            out.notices = s.notices;
            out.log = log.since(from).filter((l) => !/redirectContextId/.test(l)).map((l) => flat(l, 200)).slice(0, 4);
            return out;
        }
    }
    await confirm.waitFor({state: 'visible', timeout: T});
    await idle(page).catch(() => {});
    await sleep(1500);
    out.window = flat(await confirm.innerText().catch(() => null), 300);
    const answered = page.waitForResponse((r) => /\/publications\/\d+\/publish/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await confirm.getByRole('button', {name: /^(Publish|Post|Schedule For Publication)$/}).last().click();
    const r = await answered;
    out.status = r.status();
    if (out.status >= 400) out.answer = flat(await r.text().catch(() => ''), 200);
    await sleep(3000);
    const s = await screen(page);
    record(name, s);
    await shot(page, name, {viewport: true}).catch(() => {});
    out.notices = s.notices;
    out.log = log.since(from).filter((l) => !/redirectContextId/.test(l)).map((l) => flat(l, 200)).slice(0, 4);
    return out;
}

/** "Unpublish" ("Unpost"), confirmed: the request's status. */
async function unpublish(page, app, id) {
    await openEntry(page, app, id, 'Title & Abstract');
    await sleep(1000);
    const button = controls(page).getByRole('button', {name: /^(Unpublish|Unpost)$/}).first();
    if (!(await button.isVisible().catch(() => false))) return {offered: false};
    await button.click();
    const win = page.getByRole('dialog').filter({hasText: /Are you sure you don't want this to be/}).last();
    await win.waitFor({state: 'visible', timeout: T});
    const answered = page.waitForResponse((r) => /\/unpublish/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await win.getByRole('button', {name: /^(Unpublish|Unpost)$/}).last().click();
    const r = await answered;
    await sleep(2500);
    return {status: r.status()};
}

/** "Create New Version", its window confirmed as it opens; the answer, then every version's own row counts (read in the database). */
async function newVersion(page, app, id, name) {
    await openEntry(page, app, id, 'Title & Abstract');
    await page.getByRole('link', {name: 'Create New Version', exact: true}).click();
    const win = page.getByRole('dialog').filter({has: page.locator('#version-versionSource-control')}).last();
    await win.locator('#version-versionSource-control').waitFor({state: 'visible', timeout: T});
    await idle(page);
    await sleep(1000);
    for (const f of ['versionStage', 'versionIsMinor']) {
        const sel = win.locator(`select[name="${f}"]`);
        if ((await sel.isVisible().catch(() => false)) && !(await sel.inputValue())) {
            const values = await sel.locator('option').evaluateAll((os) => os.map((o) => o.value).filter(Boolean));
            if (values.length) await sel.selectOption(values[0]);
        }
    }
    const answered = page.waitForResponse((r) => /\/publications\/\d+\/version/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await win.getByRole('button', {name: 'Confirm', exact: true}).click();
    const r = await answered;
    const out = {status: r.status()};
    await sleep(3000);
    const s = await screen(page);
    record(name, s);
    await shot(page, name, {viewport: true}).catch(() => {});
    out.notices = s.notices;
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    const wf = new WorkflowPage(page, app.contextPath, {labels: {publicationGroup: app.name === 'ops' ? 'Preprint' : 'Publication'}});
    await wf.gotoEditorial(id);
    await idle(page);
    await sleep(1500);
    out.versions = await wf.versionNodeLabels().catch((e) => flat(e.message, 100));
    record(`${name}-reopened`, await screen(page));
    await shot(page, `${name}-reopened`, {viewport: true}).catch(() => {});
    out.stored = await sql(app, `select p.publication_id, p.status, (select count(*) from authors a where a.publication_id = p.publication_id) as contributors, (select count(*) from controlled_vocab_entries e join controlled_vocabs v on v.controlled_vocab_id = e.controlled_vocab_id where v.symbolic = 'submissionKeyword' and v.assoc_id = p.publication_id) as keywords from publications p where p.submission_id = ${Number(id)} order by 1`);
    return out;
}

// ---------------------------------------------------------------- Tools > Import/Export > "Native XML Plugin" (OJS)

const tabCount = (page) => page.locator('#importExportTabs > ul [role="tab"]').count();
const panelText = async (page) => flat(await page.locator('#importExportTabs [role="tabpanel"]:visible').first().innerText().catch(() => null), 900);

async function openNative(page, app) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/management/importexport/plugin/NativeImportExportPlugin`));
    await page.locator('#importExportTabs').waitFor({timeout: T});
    await idle(page).catch(() => {});
}

/** Press a tab's button and wait for the results tab it adds. */
async function pressForResults(page, button) {
    const before = await tabCount(page);
    await button.click();
    for (let i = 0; i < 60; i++) {
        await sleep(500);
        if ((await tabCount(page)) > before && /completed|failed|error|warning|Download/i.test((await panelText(page)) || '')) break;
    }
    await idle(page).catch(() => {});
    await sleep(800);
    return panelText(page);
}

/** "Export Articles", article `id` ticked: the downloaded file's text and its keywords part. */
async function exportArticle(page, app, id, title) {
    await openNative(page, app);
    await page.getByRole('tab', {name: 'Export Articles', exact: true}).first().click();
    await idle(page).catch(() => {});
    const tab = page.locator('#exportSubmissions-tab');
    await tab.locator('.listPanel__item').first().waitFor({timeout: T});
    let box = tab.locator(`input[type=checkbox][value="${id}"]`);
    if (!(await box.count())) {
        await tab.locator('input[type=search]').first().fill(title);
        await sleep(2000);
        await idle(page).catch(() => {});
        box = tab.locator(`input[type=checkbox][value="${id}"]`);
    }
    await box.first().check();
    const panel = await pressForResults(page, tab.getByRole('button', {name: 'Export Articles', exact: true}));
    const waiting = page.waitForEvent('download', {timeout: T});
    await page.locator('#importExportTabs [role="tabpanel"]:visible').first().getByRole('button', {name: 'Download Exported File'}).click();
    const xml = require('fs').readFileSync(await (await waiting).path(), 'utf8');
    return {panel: flat(panel, 200), xml, keywords: flat((/<keywords[\s\S]*?<\/keywords>/.exec(xml) || [null])[0], 400)};
}

/** "Import": the file uploaded and imported; what the results tab reads, the server's log, and how many submissions the journal then has. */
async function importArticle(page, app, xml, name) {
    const count = async () => flat(await sql(app, 'select count(*) from submissions'));
    const file = require('path').join(require('os').tmpdir(), `${name}-${process.pid}.xml`);
    require('fs').writeFileSync(file, xml);
    const log = serverLog(app);
    try {
        await openNative(page, app);
        const out = {before: await count()};
        await page.getByRole('tab', {name: 'Import', exact: true}).first().click();
        await idle(page).catch(() => {});
        const up = page.waitForResponse((r) => r.url().includes('uploadImportXML'), {timeout: T});
        await page.locator('#importXmlForm input[type=file]').first().setInputFiles(file);
        await up;
        await sleep(800);
        const from = log.mark();
        out.panel = await pressForResults(page, page.locator('#importXmlForm').getByRole('button', {name: 'Import', exact: true}));
        record(name, await screen(page));
        await shot(page, name).catch(() => {});
        out.after = await count();
        out.log = log.since(from).filter((l) => /PHP|ERROR|\[500\]/.test(l)).map((l) => flat(l, 250)).slice(0, 4);
        return out;
    } finally {
        require('fs').unlinkSync(file);
    }
}

/** The item's public page: its "Keywords" line, read without a session. */
async function publicKeywords(app, id) {
    const at = {ojs: 'article/view', omp: 'catalog/book', ops: 'preprint/view'}[app.name];
    const log = serverLog(app);
    const from = log.mark();
    const r = await fetch(app.url(`/index.php/publicknowledge/en/${at}/${id}`));
    const html = await r.text();
    await sleep(500);
    const m = html.match(/<(section|div) class="item keywords">([\s\S]*?)<\/\1>/);
    return {
        status: r.status,
        line: m ? flat(m[2].replace(/<[^>]+>/g, ' ')) : null,
        log: log.since(from).filter((l) => !/redirectContextId/.test(l)).map((l) => flat(l, 220)).slice(0, 4),
    };
}

/** Items of the dataset that are ready to publish and not published. */
const UNPUBLISHED = {ojs: 5, omp: 4, ops: 1};
/** OJS: the unpublished article the import mode exports. */
const EXPORTED = {id: 8, title: 'Traditions and Trends in the Study of the Commons'};

module.exports = {T, CASES, FORMATS, sleep, flat, harvest, addKeywords, readKeywords, saveUnchanged, removeNull, publicKeywords, publish, publishState, unpublish, newVersion, exportArticle, importArticle, UNPUBLISHED, EXPORTED};
