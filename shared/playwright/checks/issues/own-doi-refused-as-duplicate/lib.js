// Helpers of walk.js (issue report docs/issues/pkp-lib-13421-own-doi-refused-as-duplicate.md).
// Requiring this file runs nothing. Copied, so this folder stands alone: takeNotices and
// watchDoiAnswers from checks/issues/bulk-action-refusal-no-message/lib.js; createVersion from
// checks/issues/minor-version-new-galley-dois/lib.js.
const {expect} = require('@playwright/test');

const T = 30_000;

/** Take the top-right notices seen since the last call (DoisPages `recordNotices` keeps them). */
async function takeNotices(page) {
    return page.evaluate(() => {
        const w = /** @type {any} */ (window);
        const seen = w.__doiNotices || [];
        w.__doiNotices = [];
        return seen;
    });
}

/** Record every non-GET DOI request of the page (method, address, what it sends, status, body); take() hands them over. */
function watchDoiAnswers(page) {
    let answers = [];
    page.on('response', async (r) => {
        if (!/\/api\/v1\/_?dois/.test(r.url()) || r.request().method() === 'GET') return;
        const h = r.request().headers();
        const body = await r.text().catch(() => '(unread)');
        answers.push({
            method: h['x-http-method-override'] || r.request().method(),
            url: r.url().replace(/^https?:\/\/[^/]+/, ''),
            sent: r.request().postData(),
            status: r.status(),
            body: body.slice(0, 300),
        });
    });
    return {
        take() {
            const out = answers;
            answers = [];
            return out;
        },
    };
}

/** The `dois` rows and the versions of submission `sid` with the record each holds (a read for the facts). */
function stored(sql, app, sid, like) {
    const lines = (q) => sql(app, q).split('\n').map((l) => l.trim()).filter(Boolean);
    return {
        dois: lines(`select doi_id, doi, status from dois where lower(doi) like '${like.toLowerCase()}%' order by doi_id`),
        versions: lines(`select publication_id, doi_id from publications where submission_id = ${sid} order by publication_id`),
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
    const j = await r.json();
    await expect(dialog).toHaveCount(0, {timeout: T});
    return {status: r.status(), id: j.id, version: `${j.versionStage} ${j.versionMajor}.${j.versionMinor}`};
}

module.exports = {T, takeNotices, watchDoiAnswers, stored, createVersion};
