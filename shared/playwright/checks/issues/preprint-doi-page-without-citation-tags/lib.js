// Helpers for walk.js (issue report pkp-lib-7222). Requiring this file runs nothing. The version and publish
// helpers are copies of those in the walks of U45-OPS4 and U45-A17, kept here so this script stands alone.
const fs = require('fs');
const path = require('path');
const {expect} = require('@playwright/test');
const {idle} = require('../../../probe');

const T = 30_000;
/** Doi::STATUS_* as the DOIs page words them. */
const DOI_STATUS = {1: 'Unregistered', 2: 'Submitted', 3: 'Registered', 4: 'Error', 5: 'Needs Sync'};
const REPO = path.resolve(__dirname, '../../../../..');

/** The Crossref files "Export DOIs" left in the files dir's temp/ folder at or after `since` (ms), newest last. */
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

/** A Crossref file's works: per `posted_content` / `journal_article` its DOI and the address the DOI leads to. */
function worksOf(xml) {
    return [...xml.matchAll(/<(posted_content|journal_article)\b[\s\S]*?<\/\1>/g)].map((m) => {
        const own = m[0].match(/<doi_data>\s*<doi>([^<]*)<\/doi>[\s\S]*?<resource[^>]*>([^<]*)<\/resource>/) || [];
        return {doi: own[1] || null, resource: (own[2] || '').replace(/&amp;/g, '&')};
    });
}

/** Every version of the submission with its DOI, as stored (a read for the facts, not a step). */
function storedVersions(sql, app, sid) {
    const version = app.line === 'stable-3_5_0' ? `p.version::text` : `p.version_stage || ' ' || p.version_major || '.' || p.version_minor`;
    return sql(
        app,
        `select p.publication_id, ${version}, p.status, coalesce(d.doi, 'none'), coalesce(d.status, 0) from publications p
         left join dois d on d.doi_id = p.doi_id where p.submission_id = ${sid} order by p.publication_id`
    )
        .split('\n')
        .filter(Boolean)
        .map((l) => {
            const [id, v, status, doi, doiStatus] = l.split('|');
            return {id: Number(id), version: v, published: Number(status) === 3, doi, doiStatus: DOI_STATUS[doiStatus] || null};
        });
}

/** What a page's source gives a search engine: the bibliographic tags, "robots" and the canonical link. */
async function headOf(page, url) {
    const r = await page.goto(url);
    const head = await page.evaluate(() => {
        const metas = [...document.head.querySelectorAll('meta[name]')].map((m) => [m.getAttribute('name'), m.getAttribute('content')]);
        const of = (re) => metas.filter(([n]) => re.test(n)).map(([n, c]) => `${n}: ${(c || '').slice(0, 160)}`);
        return {
            title: document.title,
            citation: of(/^citation_/),
            dublinCore: of(/^DC\./),
            robots: of(/^robots$/),
            canonical: [...document.head.querySelectorAll('link[rel="canonical"]')].map((l) => l.getAttribute('href')),
            doiShown: [...document.querySelectorAll('a[href*="doi.org/"]')].map((a) => a.textContent.trim())[0] || null,
            notice: [...document.querySelectorAll('.cmp_notification')].map((n) => n.textContent.replace(/\s+/g, ' ').trim()),
        };
    });
    return {asked: url.replace(/^https?:\/\/[^/]+/, ''), landed: page.url().replace(/^https?:\/\/[^/]+/, ''), status: r && r.status(), ...head};
}

/** main: "Create New Version" on the open workflow, "Revision Significance" chosen by label. */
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
    await expect(dialog).toHaveCount(0, {timeout: T});
    return {status: r.status()};
}

/** main: the newest version's "Title & Abstract", then the header's "Post" / "Publish" and its confirmation. */
async function publishLatest(page, frame, label, ojsScreen = null) {
    const pages = frame.menuLink('Title & Abstract');
    await expect(frame.latestVersionNode()).toBeVisible({timeout: T});
    if (!(await pages.last().isVisible().catch(() => false))) await frame.latestVersionNode().click();
    await expect(pages.last()).toBeVisible({timeout: T});
    await pages.last().click();
    await frame.expectVersionLoaded().catch(() => {});
    const confirm = page.getByRole('dialog').filter({hasText: /Are you sure you want to (post this|publish this|schedule this)/}).last();
    if (ojsScreen) {
        const panel = await ojsScreen.pressPublish({or: confirm});
        if (panel) await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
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
    return {status: r.status()};
}

/** 3.5: "Create New Version" on the open workflow's "Title & Abstract" page, answered "Yes". */
async function createVersion35(page, frame) {
    await frame.menuLink('Title & Abstract').first().click();
    await idle(page);
    await page.getByRole('button', {name: 'Create New Version', exact: true}).first().click();
    const w = page.getByRole('dialog').filter({hasText: 'Are you sure you want to create a new version?'}).last();
    await expect(w).toBeVisible({timeout: T});
    const created = page.waitForResponse((r) => /\/publications\/\d+\/version/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
    await w.getByRole('button', {name: 'Yes', exact: true}).click();
    const r = await created;
    await idle(page);
    return {status: r.status()};
}

/** 3.5: the open (newest) version's "Post" / "Publish", then the window's own button of that name. */
async function publish35(page, label) {
    const button = page.getByRole('button', {name: label, exact: true}).first();
    await expect(button).toBeVisible({timeout: T});
    await button.click();
    const w = page.getByRole('dialog').filter({has: page.getByRole('button', {name: label, exact: true})}).last();
    await expect(w).toBeVisible({timeout: T});
    await page.waitForTimeout(800);
    const published = page.waitForResponse((r) => /\/publications\/\d+\/publish/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await w.getByRole('button', {name: label, exact: true}).last().click();
    const r = await published;
    await idle(page);
    return {status: r.status()};
}

module.exports = {REPO, exportedFiles, worksOf, storedVersions, headOf, createVersion, publishLatest, createVersion35, publish35};
