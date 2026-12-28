// Helpers of walk.js (issue report docs/issues/pkp-lib-10996-control-character-breaks-oai-list.md).
// Requiring this file runs nothing. Every helper reads or drives what a person or a harvester reaches.
const crypto = require('crypto');
const {idle, screen, record, shot, outFile, sql} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
/** A text with every character XML refuses, and every one above U+00FF, written as <hex>. */
const codes = (s) => (s == null ? s : [...String(s)].map((c) => (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(c) || c > '\u00ff' ? `<${c.codePointAt(0).toString(16)}>` : c)).join(''));

/** U+0002 inside "resistance": the text the steps put on the clipboard. */
const TITLE = 'Antimicrobial resis\u0002tance';

/** Per app: the published item the steps change, another published one, and the feeds' and lists' words. */
const CASES = {
    ojs: {id: 17, other: 'oai:ojs2.localhost:article/1', formats: ['oai_dc', 'marcxml', 'oai_marc'], set: {tab: 'Sections', row: 'Articles'}},
    omp: {id: 5, other: null, formats: ['oai_dc'], set: {tab: 'Series', row: 'History'}},
    ops: {id: 6, other: 'oai:ops.localhost:preprint/5', formats: ['oai_dc'], set: {tab: 'Sections', row: 'Preprints'}},
};

/**
 * An XML answer read without a session, and whether the browser's XML parser takes it. `sha` is a hash of its
 * lines, sorted and without their dates: a press's list gives a book's translations in no fixed order.
 */
async function readXml(page, app, address) {
    const r = await fetch(app.url(address));
    const xml = await r.text();
    require('fs').writeFileSync(outFile(`xml-${process.env.MODE || 'steps'}-${address.replace(/^.*?(oai\?|Plugin\/)/, '').replace(/[^\w]+/g, '_')}.xml`), xml);
    const parsed = await page.evaluate((t) => {
        const doc = new DOMParser().parseFromString(t, 'text/xml');
        const e = doc.querySelector('parsererror');
        return {error: e ? e.textContent : null, token: doc.querySelector('resumptionToken') ? true : false};
    }, xml);
    return {
        address,
        status: r.status,
        records: (xml.match(/<record>/g) || []).length,
        wellFormed: !parsed.error,
        error: flat(parsed.error, 220),
        bad: xml.split('\n').filter((l) => /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/.test(l)).map((l) => flat(codes(l), 160)).slice(0, 6),
        sha: crypto.createHash('sha256').update(xml.replace(/<(responseDate|datestamp|updated|dc:date|dcterms:modified|pubDate|lastBuildDate)>[^<]*<\/\1>/g, '').replace(/<controlfield tag="00[58]">.*?<\/controlfield>/g, '').split('\n').sort().join('\n')).digest('hex').slice(0, 16),
        titles: [...xml.matchAll(/<(?:dc:title|setName)[^>]*>([^<]*)</g)].map((m) => codes(m[1])).slice(0, 25),
    };
}
const list = (page, app, format = 'oai_dc') => readXml(page, app, `/index.php/publicknowledge/oai?verb=ListRecords&metadataPrefix=${format}`);
const sets = (page, app) => readXml(page, app, '/index.php/publicknowledge/oai?verb=ListSets');
const feed = (page, app, kind) => readXml(page, app, `/index.php/publicknowledge/gateway/plugin/WebFeedGatewayPlugin/${kind}`);

/** The list opened in the browser, as a person looking at the address sees it. */
async function browserList(page, app, name) {
    const p = await page.context().newPage();
    try {
        await p.goto(app.url('/index.php/publicknowledge/oai?verb=ListRecords&metadataPrefix=oai_dc'));
        await sleep(1500);
        await shot(p, name, {viewport: true}).catch(() => {});
        return flat(await p.evaluate(() => (document.documentElement ? document.documentElement.innerText || document.documentElement.textContent : '(blank page: no document)')), 400);
    } finally {
        await p.close();
    }
}

/** Put `text` on the clipboard, as copying it does. */
const copy = (page, text) => page.evaluate((t) => navigator.clipboard.writeText(t), text);

/** The item from the editorial dashboard, then "Title & Abstract" or "Metadata" of its newest version. */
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
    const ready = label === 'Metadata' ? 'input[id$="-keywords-control-en"]' : '#titleAbstract-title-control-en_ifr';
    await page.locator(ready).first().waitFor({state: 'visible', timeout: T});
    await idle(page);
    await sleep(800);
}

/** The open form's "Save": its status, the notice, and the English values the server answers with. */
async function save(page, name) {
    const answered = page.waitForResponse((r) => /\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await page.getByRole('button', {name: 'Save', exact: true}).last().click();
    const r = await answered;
    const j = r ? await r.json().catch(() => ({})) : {};
    await sleep(800);
    const savedShown = await page.locator('[role="status"]').filter({hasText: 'Saved'}).first().isVisible().catch(() => false);
    record(name, await screen(page));
    await shot(page, name, {viewport: true}).catch(() => {});
    return {
        status: r ? r.status() : null,
        savedShown,
        title: codes(j.title && j.title.en),
        abstract: codes(j.abstract && j.abstract.en),
        keywords: codes((((j.keywords || {}).en) || []).map((k) => k.name || k).join(' | ')),
    };
}

/** Click into a "Title & Abstract" box, Ctrl+A, Ctrl+V; what the editor then shows and holds. */
async function pasteRich(page, field, text) {
    const id = `titleAbstract-${field}-control-en`;
    await page.waitForFunction((x) => !!window.tinymce?.get(x)?.initialized, id, {timeout: T});
    await copy(page, text);
    const body = page.frameLocator(`#${id}_ifr`).locator('body');
    await body.click();
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Control+v');
    await sleep(500);
    return {shown: codes(flat(await body.innerText())), holds: codes(await page.evaluate((x) => window.tinymce.get(x).getContent(), id))};
}

/** "Title & Abstract": the title pasted over, "Save". */
async function pasteTitle(page, app, id, text, name) {
    await openEntry(page, app, id, 'Title & Abstract');
    const box = await pasteRich(page, 'title', text);
    return {box, save: await save(page, name)};
}

/** "Metadata" › "Keywords": the term pasted, Enter, "Save". */
async function pasteKeyword(page, app, id, text, name) {
    await openEntry(page, app, id, 'Metadata');
    const box = page.locator('input[id$="-keywords-control-en"]').first();
    await copy(page, text);
    await box.click();
    await page.keyboard.press('Control+v');
    const holds = codes(await box.inputValue());
    await page.keyboard.press('Enter');
    await sleep(500);
    return {holds, save: await save(page, name)};
}

/** The section's (series') window opened, `text` pasted over its English title, "Save". */
async function pasteSectionTitle(page, app, set, text, name) {
    const {SectionsTab} = require('../../../pages/SectionsPages.js');
    const tab = new SectionsTab(page, app.contextPath, {tab: set.tab, addLabel: set.tab === 'Series' ? 'Add Series' : 'Create Section'});
    await tab.goto();
    const win = await tab.openEdit(set.row);
    await copy(page, text);
    await win.box('title[en]').click();
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Control+v');
    const holds = codes(await win.box('title[en]').inputValue());
    const r = await win.save();
    await sleep(800);
    record(name, await screen(page));
    await shot(page, name, {viewport: true}).catch(() => {});
    return {holds, status: r.status(), stillOpen: await win.form().isVisible().catch(() => false)};
}

/** The editor's way to the item: the side menu's "Published" view, its row, the title box as the screen draws it. */
async function fromPublished(page, app, id, name) {
    const {EditorialDashboardPage} = require('../../../pages/EditorialDashboardPage.js');
    await page.goto(app.url(`/index.php/${app.contextPath}/dashboard/editorial`));
    await idle(page);
    const rows = () => page.locator('table tbody tr').filter({has: page.locator('td').filter({hasText: new RegExp(`^\\s*${id}\\s*$`)})});
    const out = {landing: flat(await page.locator('h1').first().innerText().catch(() => null), 60), landingHasItem: await rows().count()};
    const link = new EditorialDashboardPage(page, app.contextPath).viewLink('Published');
    out.link = flat(await link.first().innerText().catch(() => null), 60);
    await link.first().click();
    await idle(page);
    await sleep(1000);
    out.view = flat(await page.locator('h1').first().innerText().catch(() => null), 60);
    out.hasItem = await rows().count();
    out.row = codes(flat(await rows().first().innerText().catch(() => null), 160));
    await shot(page, `${name}-view`, {viewport: true}).catch(() => {});
    await openEntry(page, app, id, 'Title & Abstract');
    await page.locator('#titleAbstract-title-control-en_ifr').screenshot({path: outFile(`${name}-title-box.png`)});
    return out;
}

/** An address opened in Firefox, signed out: the text it shows, or that it offers a download. */
async function inFirefox(app, address, name) {
    const {firefox} = require('@playwright/test');
    const browser = await firefox.launch();
    try {
        const p = await browser.newPage();
        const download = p.waitForEvent('download', {timeout: 4000}).then(() => true).catch(() => false);
        const failed = await p.goto(app.url(address)).then(() => null).catch((e) => flat(e.message, 120));
        await sleep(2000);
        await p.screenshot({path: outFile(`${name}.png`)}).catch(() => {});
        const text = await p.evaluate(() => (document.documentElement ? document.documentElement.textContent : null)).catch(() => null);
        return {version: browser.version(), failed, download: failed ? await download : false, text: codes(text && text.slice(0, 420))};
    } finally {
        await browser.close();
    }
}

/** An author account of the dataset, per app. */
const AUTHOR = {ojs: 'ccorino', omp: 'afinkel', ops: 'ccorino'};

/** "Make a Submission" with the title pasted, "Begin Submission"; the submission's id. */
async function submitPasted(page, app, text, name) {
    await page.goto(app.url(`/index.php/${app.contextPath}/submission`));
    await page.getByRole('heading', {name: /Make a Submission/}).first().waitFor({timeout: T});
    await idle(page);
    await copy(page, text);
    await page.frameLocator('iframe.tox-edit-area__iframe').first().locator('body').click();
    await page.keyboard.press('Control+v');
    await sleep(500);
    for (const box of [page.getByRole('checkbox', {name: /meets all of these requirements/}), page.getByRole('checkbox', {name: /agree to have my data collected/})]) {
        if (await box.count()) await box.check();
    }
    const radios = await page.getByRole('radio').evaluateAll((els) => els.map((e) => ({name: e.name, checked: e.checked})));
    const groups = {};
    for (const r of radios) (groups[r.name] ||= []).push(r);
    for (const [g, l] of Object.entries(groups)) if (!l.some((r) => r.checked)) await page.locator(`input[type=radio][name="${g}"]`).first().check();
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 45_000});
    await idle(page);
    await shot(page, name, {viewport: true}).catch(() => {});
    const id = Number(new URL(page.url()).searchParams.get('id'));
    const stored = sql(app, `select ps.setting_value from publication_settings ps join publications p on p.publication_id = ps.publication_id where p.submission_id = ${id} and ps.setting_name = 'title' and ps.locale = 'en'`);
    return {id, stored: codes(stored)};
}

module.exports = {AUTHOR, fromPublished, inFirefox, submitPasted, T, TITLE, CASES, sleep, flat, codes, readXml, list, sets, feed, browserList, openEntry, save, pasteRich, pasteTitle, pasteKeyword, pasteSectionTitle};
