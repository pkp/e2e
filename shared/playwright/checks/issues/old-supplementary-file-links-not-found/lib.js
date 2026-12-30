// Helpers for walk.js (pkp-lib#8004: links to OJS 2 supplementary files). Requiring this file runs
// nothing. createVersion() and publishLatest() are copied from ../amendment-notice-shown-to-no-reader/lib.js.
const {expect} = require('@playwright/test');
const {idle, sql} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 300) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => (u == null ? u : String(u).replace(/^https?:\/\/[^/]+/, ''));

/**
 * The report's precondition SQL: the row the upgrade from OJS 2 leaves for a supplementary file
 * (stable-3_2_1 Upgrade::convertSupplementaryFiles()), here on the file of a galley of the dataset.
 */
function asUpgraded(app, galleyId, oldSuppId) {
    sql(app, `INSERT INTO submission_file_settings (submission_file_id, locale, setting_name, setting_value)
        SELECT submission_file_id, '', 'old-supp-id', '${Number(oldSuppId)}' FROM publication_galleys WHERE galley_id = ${Number(galleyId)}`);
}

/** Every "old-supp-id" row with its file and the galley that holds it: submission file|stored file|galley|publication|value. */
function oldIds(app) {
    const rows = sql(app, `SELECT s.submission_file_id, f.file_id, g.galley_id, g.publication_id, s.setting_value
        FROM submission_file_settings s JOIN submission_files f ON f.submission_file_id = s.submission_file_id
        LEFT JOIN publication_galleys g ON g.submission_file_id = s.submission_file_id
        WHERE s.setting_name = 'old-supp-id' ORDER BY 1`);
    return rows ? rows.split('\n') : [];
}

/** Type an address: every answer on the way, where it ends, what it shows or downloads. */
async function typed(page, app, address) {
    const chain = [];
    const onResponse = (r) => {
        const q = r.request();
        if (q.isNavigationRequest() && q.frame() === page.mainFrame()) {
            chain.push(`${r.status()} ${rel(r.url())}${r.headers().location ? ` -> ${rel(r.headers().location)}` : ''}`);
        }
    };
    page.on('response', onResponse);
    const download = page.waitForEvent('download', {timeout: 8000}).then((d) => d, () => null);
    const answer = await page.goto(app.url(address)).catch((e) => ({refused: flat(e.message, 160)}));
    const file = answer && answer.refused ? await download : null;
    await idle(page).catch(() => {});
    page.off('response', onResponse);
    return {
        typed: address,
        chain,
        download: file ? file.suggestedFilename() : null,
        heading: file ? null : flat(await page.locator('h1').last().innerText({timeout: 2000}).catch(() => null), 120),
        body: file ? null : flat(await page.locator('body').innerText().catch(() => null), 160),
    };
}

/** "Create New Version" on the open workflow, "Revision Significance" chosen by label. */
async function createVersion(page, frame, significance) {
    const item = await frame.revealPublicationEntry('Create New Version');
    await frame.expectVersionLoaded().catch(() => {});
    await item.click();
    const dialog = page.getByRole('dialog').filter({has: page.locator('select[name="versionIsMinor"]')}).last();
    await expect(dialog.locator('select[name="versionIsMinor"]')).toBeVisible({timeout: T});
    await dialog.getByLabel('Revision Significance').selectOption({label: significance});
    const created = page.waitForResponse((r) => /\/publications\/\d+\/version/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
    await dialog.getByRole('button', {name: 'Confirm', exact: true}).click();
    const r = await created;
    const json = r.ok() ? await r.json() : {};
    await expect(dialog).toHaveCount(0, {timeout: T});
    return {status: r.status(), id: json.id};
}

/** "Publish" on the newest version, through "Review Publishing Details" when it comes, and its confirmation. */
async function publishLatest(page, frame, ojsScreen) {
    const pages = frame.menuLink('Title & Abstract');
    await expect(frame.latestVersionNode()).toBeVisible({timeout: T});
    if (!(await pages.last().isVisible().catch(() => false))) await frame.latestVersionNode().click();
    await expect(pages.last()).toBeVisible({timeout: T});
    await pages.last().click();
    await frame.expectVersionLoaded().catch(() => {});
    const confirm = page.getByRole('dialog').filter({hasText: /Are you sure you want to (publish this|schedule this)/}).last();
    const panel = await ojsScreen.pressPublish({or: confirm});
    if (panel) await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
    await expect(confirm).toBeVisible({timeout: T});
    const published = page.waitForResponse((r) => /\/publications\/\d+\/publish/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await confirm.getByRole('button', {name: 'Publish', exact: true}).last().click();
    const r = await published;
    await expect(page.getByRole('button', {name: 'Unpublish', exact: true}).first()).toBeVisible({timeout: T});
    return r.status();
}

module.exports = {T, sleep, flat, rel, asUpgraded, oldIds, typed, createVersion, publishLatest};
