// Helpers for walk.js (issue report U13 OPS2, OPS3). Requiring this file runs
// nothing. createVersion and postLatest are shaped after the helpers of
// ../new-version-draft-rewrites-published-date/lib.js, kept here so this
// folder stands alone.
const {expect, request} = require('@playwright/test');
const {idle, screen, record, sql} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 300) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => (u == null ? u : String(u).replace(/^https?:\/\/[^/]+/, ''));
const is35 = (app) => app.line === 'stable-3_5_0';

/**
 * Follow an address without a tab, redirect by redirect, signed out: a
 * crawler's read of a file or a page. Returns the chain and what came last.
 */
async function follow(address) {
    const ctx = await request.newContext({storageState: {cookies: [], origins: []}, timeout: T});
    const chain = [];
    try {
        let url = address;
        for (let i = 0; i < 8; i++) {
            const r = await ctx.get(url, {maxRedirects: 0});
            chain.push(`${r.status()} ${rel(url)}`);
            if (r.status() >= 300 && r.status() < 400) {
                url = new URL(r.headers().location, url).href;
                continue;
            }
            const body = await r.body();
            return {
                chain,
                status: r.status(),
                type: (r.headers()['content-type'] || '').split(';')[0],
                file: (/filename\*?=(?:UTF-8'')?"?([^";]+)/i.exec(r.headers()['content-disposition'] || '') || [])[1] || null,
                bytes: body.length,
            };
        }
        return {chain, status: 'too many redirects'};
    } finally {
        await ctx.dispose();
    }
}

/** What a search engine is handed for a preprint: its page's file tags, and the sitemap's entries under `path`. */
async function announced(app, ctx, path) {
    const c = await request.newContext({storageState: {cookies: [], origins: []}, timeout: T});
    try {
        const page = await (await c.get(app.url(`/index.php/${ctx}/en/preprint/view/${path}`))).text();
        const tag = (name) => [...page.matchAll(new RegExp(`<meta name="${name}" content="([^"]+)"`, 'g'))].map((m) => m[1]);
        const map = await (await c.get(app.url(`/index.php/${ctx}/sitemap`))).text();
        const entries = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => new RegExp(`/preprint/(view|download)/${path}(/|$)`).test(u));
        return {html: tag('citation_fulltext_html_url'), pdf: tag('citation_pdf_url'), sitemap: entries};
    } finally {
        await c.dispose();
    }
}

/** Versions and galleys as stored, for the facts: [{pub, status, path, galleys: [{id, label, path}]}]. */
function stored(app, sid) {
    const out = [];
    const rows = sql(app, `select p.publication_id, p.status, coalesce(p.url_path, ''), g.galley_id, g.label, coalesce(g.url_path, '')
        from publications p left join publication_galleys g on g.publication_id = p.publication_id where p.submission_id = ${sid} order by 1, 4`);
    for (const line of rows.split('\n').filter(Boolean)) {
        const [pub, status, path, id, label, gpath] = line.split('|');
        let v = out.find((x) => x.pub === Number(pub));
        if (!v) out.push((v = {pub: Number(pub), status: Number(status), path, galleys: []}));
        if (id) v.galleys.push({id: Number(id), label, path: gpath});
    }
    return out;
}
/** The ID the install gives the next galley. */
const nextGalley = (app) => Number(sql(app, "select last_value + 1 from publication_galleys_galley_id_seq").trim());

/** Open a version's page of the workflow (3.5 opens on the newest version, the only one these parts edit there). */
async function openEntry(page, app, frame, sid, pub, entry) {
    await page.goto('about:blank');
    await frame.gotoEditorial(sid, is35(app) ? {} : {menuKey: `publication_${pub}_titleAbstract`});
    await frame.expectVersionLoaded().catch(() => {});
    const link = page.getByRole('dialog').first().getByRole('link', {name: entry, exact: true}).last();
    await link.click({timeout: T});
    await idle(page);
}

/** "Preprint entry": type (or empty) "URL Path", "Save"; returns the save's status. */
async function setUrlPath(page, app, frame, sid, pub, value) {
    await openEntry(page, app, frame, sid, pub, 'Preprint entry');
    const box = page.locator('#issueEntry-urlPath-control');
    await expect(box).toBeVisible({timeout: T});
    await box.fill(value);
    const saved = page.waitForResponse((r) => new RegExp(`/submissions/${sid}/publications/\\d+$`).test(r.url().split('?')[0]) && r.request().method() !== 'GET', {timeout: T});
    await box.locator('xpath=ancestor::form').getByRole('button', {name: 'Save', exact: true}).click();
    const r = await saved;
    await idle(page);
    return r.status();
}

/** "Create New Version", its window confirmed as it stands; returns the new version's ID. */
async function createVersion(page, app, frame, sid, pub) {
    await openEntry(page, app, frame, sid, pub, 'Title & Abstract');
    const item = is35(app)
        ? page.getByRole('button', {name: 'Create New Version', exact: true}).first()
        : await frame.revealPublicationEntry('Create New Version');
    await expect(item).toBeVisible({timeout: T});
    await sleep(800);
    await item.click();
    const confirm = page.getByRole('dialog').getByRole('button', {name: /^(Confirm|Yes)$/}).last();
    await confirm.waitFor({state: 'visible', timeout: T});
    await sleep(800);
    const created = page.waitForResponse((r) => /\/publications\/\d+\/version$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST', {timeout: 60_000});
    await confirm.click();
    const r = await created;
    const body = await r.json();
    await idle(page);
    return body.id;
}

/** "Post" on a version, then the window's own "Post"; returns the request's status. */
async function postVersion(page, app, frame, sid, pub) {
    await openEntry(page, app, frame, sid, pub, 'Title & Abstract');
    const posted = page.waitForResponse((r) => /\/publish$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: 60_000});
    await page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: 'Post', exact: true}).first().click();
    const w = page.getByRole('dialog').filter({has: page.getByRole('button', {name: 'Post', exact: true})}).last();
    await w.waitFor({state: 'visible', timeout: T});
    await sleep(800);
    record(`post-window-${sid}-${pub}`, await screen(page));
    await w.getByRole('button', {name: 'Post', exact: true}).last().click();
    const r = await posted;
    await idle(page);
    return r.status();
}

module.exports = {T, sleep, flat, rel, is35, follow, announced, stored, nextGalley, openEntry, setUrlPath, createVersion, postVersion};
