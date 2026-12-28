// Helpers for walk.js (issue report pkp-lib-11781). Requiring this file runs nothing.
// createVersion, publishLatest, readDoiRow and readVersionsWindow began as copies of
// ../minor-version-new-galley-dois/lib.js; the Crossref file readers of ../journal-crossref-file-doi-twice/lib.js.
const fs = require('fs');
const path = require('path');
const {expect} = require('@playwright/test');

const T = 30_000;
const REPO = path.resolve(__dirname, '../../../../..');

/** The app's words, the published one-version work of the default dataset, its public address. */
const APP = {
    ojs: {sid: 17, group: 'Publication', post: 'Publish', stage: 'Version of Record', view: 'article/view/17'},
    omp: {sid: 14, group: 'Publication', post: 'Publish', stage: 'Version of Record', view: 'catalog/book/14'},
    ops: {sid: 2, group: 'Preprint', post: 'Post', stage: "Author's Original", view: 'preprint/view/2'},
};

/** Every version with its source and DOI, as stored (a read for the facts, not a step). */
function stored(sql, app, sid) {
    return sql(
        app,
        `select p.publication_id, coalesce(p.version_stage || ' ' || p.version_major || '.' || p.version_minor, 'unassigned'), p.status,
                coalesce(p.source_publication_id, 0), coalesce(d.doi, 'none')
         from publications p left join dois d on d.doi_id = p.doi_id where p.submission_id = ${sid} order by p.publication_id`
    )
        .split('\n')
        .filter(Boolean)
        .map((l) => {
            const [id, version, status, source, doi] = l.split('|');
            return {id: Number(id), version, published: Number(status) === 3, source: Number(source) || null, doi};
        });
}

/** "Create New Version" in the side menu; returns the open window once its selects are drawn. */
async function openVersionWindow(page, frame) {
    const item = await frame.revealPublicationEntry('Create New Version');
    await frame.expectVersionLoaded().catch(() => {});
    await item.click();
    const w = page.getByRole('dialog').filter({has: page.locator('select[name="versionIsMinor"]')}).last();
    await expect(w.locator('select[name="versionIsMinor"]')).toBeVisible({timeout: T});
    await page.waitForTimeout(400);
    return w;
}

/** The window's three selects as they stand: chosen option, options, greyed ones. */
async function readVersionWindow(w) {
    const rows = await w.locator('select').evaluateAll((ss) =>
        ss.map((s) => ({
            name: s.name,
            chosen: s.selectedOptions[0]?.text.trim() || null,
            options: [...s.options].map((o) => `${o.text.trim()}${o.disabled ? ' [greyed]' : ''}`),
        }))
    );
    return Object.fromEntries(rows.map((r) => [r.name, {chosen: r.chosen, options: r.options}]));
}

/** Choose the version to copy from by its name's start ("Version of Record 1.0"). */
async function chooseSource(w, start) {
    const box = w.locator('select[name="versionSource"]');
    const labels = await box.locator('option').evaluateAll((os) => os.map((o) => o.text));
    const label = labels.find((l) => l.trim().startsWith(start));
    if (!label) throw new Error(`no "${start}" among ${JSON.stringify(labels)}`);
    await box.selectOption({label});
    await w.page().waitForTimeout(400);
}

const significance = (w) => w.locator('select[name="versionIsMinor"]');
const minorGreyed = (w) => significance(w).locator('option', {hasText: 'Minor Revision'}).evaluate((o) => o.disabled);

/** "Confirm"; returns the answer's status and new version, or the refusal and the window's error text. */
async function confirmVersion(page, w) {
    const answered = page.waitForResponse((r) => /\/publications\/\d+\/version/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
    await w.getByRole('button', {name: 'Confirm', exact: true}).click();
    const r = await answered;
    const j = await r.json().catch(() => null);
    if (!r.ok()) {
        await page.waitForTimeout(1500);
        const open = await w.isVisible();
        return {status: r.status(), body: j, windowOpen: open, errors: open ? await w.locator('.pkpFormField__error, .pkpFieldError').allInnerTexts() : []};
    }
    await expect(w).toHaveCount(0, {timeout: T});
    return {status: r.status(), id: j.id, version: `${j.versionStage} ${j.versionMajor}.${j.versionMinor}`, name: j.versionString};
}

/** Open the newest version's "Title & Abstract", press "Publish" / "Post" and confirm; the answer's status, and what OJS's "Review Publishing Details" held. */
async function publishLatest(page, frame, label, ojsScreen = null) {
    const pages = frame.menuLink('Title & Abstract');
    await expect(frame.latestVersionNode()).toBeVisible({timeout: T});
    if (!(await pages.last().isVisible().catch(() => false))) await frame.latestVersionNode().click();
    await expect(pages.last()).toBeVisible({timeout: T});
    await pages.last().click();
    await frame.expectVersionLoaded().catch(() => {});
    const confirm = page.getByRole('dialog').filter({hasText: /Are you sure you want to (post this|publish this|schedule this|make this catalog entry public)/}).last();
    let details = null;
    if (ojsScreen) {
        const panel = await ojsScreen.pressPublish({or: confirm});
        if (panel) {
            // OJS's "Review Publishing Details", confirmed as it arrives
            details = await panel.evaluate((p) => ({
                heading: p.querySelector('h1, h2')?.textContent.trim() || null,
                selects: [...p.querySelectorAll('select')].map((x) => `${x.name}: ${x.selectedOptions[0]?.text.trim() || ''}`),
                radios: [...p.querySelectorAll('input[type="radio"]:checked')].map((x) => x.closest('label')?.textContent.trim() || x.value),
            }));
            await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
        }
    } else {
        const button = page.getByRole('button', {name: label, exact: true}).first();
        await expect(button).toBeVisible({timeout: T});
        await button.click();
    }
    await expect(confirm).toBeVisible({timeout: T});
    const published = page.waitForResponse((r) => /\/publications\/\d+\/publish/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await confirm.getByRole('button', {name: label, exact: true}).last().click();
    const r = await published;
    await expect(page.getByRole('button', {name: label === 'Post' ? 'Unpost' : 'Unpublish', exact: true}).first()).toBeVisible({timeout: T});
    return {status: r.status(), details};
}

/** The DOIs page's row, expanded: its version, its DOIs, and the "View all" window's blocks. */
async function readDois(page, dois, sid) {
    await dois.goto();
    const row = dois.row(sid);
    await dois.expand(row, sid);
    const rows = [];
    for (const type of await dois.doiTypes(row)) rows.push(`${type}: ${await dois.doiBox(row, type).inputValue()}`);
    const out = {version: (await dois.versionName(row).innerText().catch(() => '')).trim(), rows, viewAll: null};
    if (await dois.viewAllButton(row).count()) {
        await dois.openVersionsWindow(row);
        out.viewAll = await dois
            .versionsWindow()
            .locator('.doiListItem__versionContainer')
            .evaluateAll((cs) =>
                cs.map((c) => ({
                    heading: (c.querySelector(':scope > a')?.textContent || '').replace(/\s+/g, ' ').trim(),
                    rows: [...c.querySelectorAll('tbody tr')].map(
                        (tr) =>
                            `${(tr.querySelector('td label')?.textContent || '').trim()} ${/** @type {HTMLInputElement|null} */ (tr.querySelector('input[type="text"]'))?.value ?? null} ${(tr.querySelector('.doiListItem__itemMetadata--badge')?.textContent || '').trim()}`
                    ),
                }))
            );
    }
    return out;
}

/** The DOI and the versions list a visitor reads on a public page of the work. */
async function readPublic(page, url) {
    const r = await page.goto(url);
    const doi = await page.locator('.item.doi').first().innerText().catch(() => null);
    const versions = await page.locator('.item.versions, .versions').first().innerText().catch(() => null);
    const flat = (s) => (s ? s.replace(/\s+/g, ' ').trim() : s);
    return {status: r.status(), doi: flat(doi), versions: flat(versions)};
}

/** The fleet's Crossref files written since `since` (ms) in the files dir's temp/ folder, newest last. */
function exportedFiles(app, since) {
    const config = fs.readFileSync(path.isAbsolute(app.configFile) ? app.configFile : path.join(REPO, app.configFile), 'utf8');
    const dir = path.join((config.match(/^files_dir\s*=\s*"?([^"\n]+?)"?\s*$/m) || [])[1], 'temp');
    if (!fs.existsSync(dir)) return [];
    return fs
        .readdirSync(dir)
        .filter((f) => /^crossref(plugin)?-.*\.xml$/.test(f))
        .map((f) => ({f: path.join(dir, f), m: fs.statSync(path.join(dir, f)).mtimeMs}))
        .filter((x) => x.m >= since - 1000)
        .sort((a, b) => a.m - b.m)
        .map((x) => x.f);
}

/** Per `journal_article` of a Crossref file: its DOI, the page it names and its version relations. */
function journalRecords(xml) {
    return [...xml.matchAll(/<journal_article\b[\s\S]*?<\/journal_article>/g)].map(([block]) => ({
        doi: (block.match(/<doi>([^<]*)<\/doi>/) || [])[1] || null,
        page: ((block.match(/<resource[^>]*>([^<]*)<\/resource>/) || [])[1] || '').replace(/&amp;/g, '&').replace(/^https?:\/\/[^/]+/, ''),
        relations: [...block.matchAll(/<rel:intra_work_relation[^>]*relationship-type="([^"]+)"[^>]*>([^<]*)</g)].map((r) => `${r[1]} ${r[2]}`),
    }));
}

module.exports = {APP, stored, openVersionWindow, readVersionWindow, chooseSource, significance, minorGreyed, confirmVersion, publishLatest, readDois, readPublic, exportedFiles, journalRecords};
