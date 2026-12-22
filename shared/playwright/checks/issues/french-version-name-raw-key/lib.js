// Helpers of walk.js (issue report docs/issues/U13-A1-french-version-name-raw-key.md).
// Requiring this file runs nothing. Each helper presses what a person presses. installLocale and
// tickUi are copied from the walk of pkp-e2e#1054 (deleted with its fix) so this folder stands alone.
const flat = (s, n = 400) =>
    s == null
        ? s
        : String(s)
              .replace(/[\s ]+/g, ' ')
              .trim()
              .slice(0, n);

/** Administration › Site Settings › Languages › "Install Locale": the boxes, "Save". */
async function installLocale(page, codes) {
    const {SiteLanguagesList} = require('../../../pages/LanguagesPages.js');
    const list = new SiteLanguagesList(page);
    await list.goto();
    const win = await list.openInstall();
    const labels = {};
    for (const c of codes) {
        labels[c] = flat(await win.box(c).evaluate((b) => (b.closest('label') || b.parentElement).innerText));
        await win.box(c).check();
    }
    const answer = await win.save();
    await list.reload();
    const rows = {};
    for (const c of codes) rows[c] = await list.cellTexts(c).catch((e) => String(e.message));
    return {labels, status: answer.status(), rows};
}

/** Settings › Website › Setup › Languages: "UI" ticked on each row. */
async function tickUi(page, app, codes) {
    const {JournalLanguagesTab} = require('../../../pages/LanguagesPages.js');
    const tab = new JournalLanguagesTab(page, app.contextPath, {locale: 'en'});
    await tab.goto();
    const out = {};
    for (const c of codes) {
        const r = await tab.pressWebsite(c, 'uiLocale');
        out[c] = {status: r.response && r.response.status(), alerts: r.alerts};
    }
    await page.reload();
    await tab.openTab();
    for (const c of codes) out[c].ui = await tab.website.cell(c, 'uiLocale').isChecked();
    return out;
}

/** Settings › Website › Setup › Languages: the "Primary Locale" radio on a row. */
async function makePrimary(page, app, code) {
    const {JournalLanguagesTab} = require('../../../pages/LanguagesPages.js');
    const tab = new JournalLanguagesTab(page, app.contextPath, {locale: 'en'});
    await tab.goto();
    const r = await tab.pressWebsite(code, 'contextPrimary');
    await page.reload();
    await tab.openTab();
    return {status: r.response && r.response.status(), alerts: r.alerts, checked: await tab.website.cell(code, 'contextPrimary').isChecked()};
}

/**
 * A harvester's ListRecords in a MARC format at an OAI address, as sent (no cookie, no
 * Accept-Language): the address it ended at and each record's field 251.
 */
async function harvest251(app, path, prefix) {
    const {readOai, parseMarc} = require('../../../pages/OaiPages.js');
    const a = await readOai(app.baseURL, path, `verb=ListRecords&metadataPrefix=${prefix}`);
    const records = (a.records || []).map((r) => {
        const fields = r.metadata ? parseMarc(r.metadata) : [];
        return {
            id: String(r.identifier || (r.header && r.header.identifier) || '').replace(/^.*:/, ''),
            f251: fields.filter((f) => f.tag === '251').map((f) => f.subfields.map((x) => `${x.code}=${flat(x.value)}`).join(' | ')),
        };
    });
    return {status: a.status, url: String(a.url || '').replace(/^https?:\/\/[^/]+/, ''), error: a.error || null, count: records.length, records};
}

module.exports = {flat, installLocale, tickUi, makePrimary, harvest251};
