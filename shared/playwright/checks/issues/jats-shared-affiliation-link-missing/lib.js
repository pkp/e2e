// Helpers for walk.js (pkp-lib#14143: the generated JATS XML links a shared affiliation to its first
// contributor only). Requiring this file runs nothing. The "JATS XML" page helpers are copied from
// ../jats-definition-list-runs-together/lib.js, the "Contributors" ones from
// ../affiliations-space-before-comma/lib.js.
const {expect} = require('@playwright/test');
const {idle} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => (u == null ? u : String(u).replace(/^https?:\/\/[^/]+/, ''));

function workflowFrame(page, app) {
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    return new WorkflowPage(page, app.contextPath, {labels: {publicationGroup: app.name === 'ops' ? 'Preprint' : 'Publication'}});
}

/** The workflow of a submission, by the dashboard address its "View" link opens. */
async function openWorkflow(app, page, id) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    await idle(page).catch(() => {});
}

/**
 * Open a page of one version in the workflow's side menu. `which` is 'first' or 'latest'.
 * main lists a node per version, its pages under it; 3.5 lists one version's pages, the one
 * the "All Versions" menu picks.
 */
async function openVersionPage(page, app, frame, which, label) {
    if (app.line === 'stable-3_5_0') {
        const all = page.getByRole('button', {name: 'All Versions'}).first();
        if (await all.isVisible().catch(() => false)) {
            await all.click();
            const items = page.getByRole('menuitem');
            await expect(items.first()).toBeVisible({timeout: T});
            const item = which === 'first' ? items.filter({hasText: /^\s*Version 1:/}).first() : items.last();
            await item.click();
            await idle(page);
            await sleep(800);
        }
        await frame.revealPublicationEntry(label);
        await frame.menuLink(label).first().click();
        await idle(page);
        return {version: null};
    }
    const nodes = frame.versionNodes();
    await expect(nodes.first()).toBeVisible({timeout: T});
    const node = which === 'first' ? nodes.first() : nodes.last();
    const nodeLabel = flat(await node.innerText());
    for (let attempt = 0; attempt < 2; attempt++) {
        const entries = await frame.menuEntries();
        const at = entries.findIndex((e) => e.level === 2 && e.label === nodeLabel);
        let j = at + 1;
        for (; j < entries.length && entries[j].level > 2; j++) {
            if (entries[j].label === label) break;
        }
        if (at >= 0 && j < entries.length && entries[j].label === label) {
            const nth = entries.slice(0, j).filter((e) => e.label === label).length;
            await frame.menuLink(label).nth(nth).click();
            await idle(page);
            return {version: nodeLabel};
        }
        await node.click();
        await idle(page);
        await sleep(500);
    }
    throw new Error(`no "${label}" under "${nodeLabel}"`);
}

/**
 * Open the latest version's "JATS XML" page and read it: the XML the page's own GET brought,
 * the text the page shows, the line under it, and each contributor's links to the affiliations.
 */
async function openJats(page, app, which = 'latest') {
    const frame = workflowFrame(page, app);
    const respP = page.waitForResponse((r) => /\/publications\/\d+\/jats(\?|$)/.test(r.url()) && r.request().method() === 'GET', {timeout: T}).catch(() => null);
    const opened = await openVersionPage(page, app, frame, which, 'JATS XML');
    const r = await respP;
    let json = null;
    if (r) json = await r.json().catch(() => null);
    const panel = page.locator('.jatsPanel').first();
    await panel.locator('.filePanel__fileContent').first().waitFor({state: 'visible', timeout: T}).catch(() => {});
    await idle(page);
    await sleep(500);
    const shown = await panel.locator('.filePanel__fileContent').first().innerText().catch(() => null);
    const xml = json ? json.jatsContent : null;
    return {
        version: opened.version,
        request: r ? `GET ${r.status()} ${rel(r.url()).replace(/^.*\/index\.php/, '')}` : null,
        isDefaultContent: json ? json.isDefaultContent : null,
        line: flat(await panel.locator('.filePanel__defaultContentFooter, .filePanel__fileContentFooter').first().innerText().catch(() => null), 200),
        links: linksOf(xml),
        shownLinks: linksOf(shown),
        xml,
    };
}

/** Steps 2-3: the submission by its address, then "Contributors" under the newest version. */
async function openContributors(page, wf, sid) {
    await wf.gotoEditorial(sid);
    await idle(page);
    await wf.expandLatestVersionNode().catch(() => {}); // 3.5 has no version nodes
    const links = wf.menuLink('Contributors');
    let opened = false;
    for (let i = (await links.count()) - 1; i >= 0; i--) {
        if (await links.nth(i).isVisible().catch(() => false)) {
            await links.nth(i).click();
            opened = true;
            break;
        }
    }
    await idle(page);
    await sleep(500);
    const add = page.getByRole('button', {name: 'Add Contributor', exact: true});
    return {
        opened,
        warning: flat(await wf.dialog().getByText(/This version has been published/).first().innerText().catch(() => null), 200),
        addEnabled: (await add.count()) ? await add.first().isEnabled().catch(() => false) : false,
    };
}

/** The "Affiliations" rows of an open contributor form, as text. */
async function affiliationRows(dlg) {
    return (await dlg.locator('.pkpFormField--affiliations tbody tr').allInnerTexts().catch(() => [])).map((t) => flat(t, 200));
}

/** Press "Edit" on the contributor; the open window. */
async function openEdit(page, wf, contributor) {
    const item = wf.dialog().locator('li.listPanel__item').filter({hasText: contributor}).first();
    await item.waitFor({timeout: T});
    await item.getByRole('button', {name: /^Edit/}).first().click();
    const dlg = page.getByRole('dialog', {name: 'Edit', exact: true});
    await dlg.locator('.pkpFormField--affiliations').first().waitFor({timeout: T});
    await idle(page);
    return dlg;
}

/** Press "Save" in the contributor's window; the save's status. */
async function saveEdit(page, dlg) {
    const answer = page
        .waitForResponse((r) => /\/contributors\/\d+/.test(r.url()) && r.request().method() === 'POST', {timeout: T})
        .catch(() => null);
    await dlg.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await answer;
    await dlg.waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await idle(page);
    return r ? r.status() : null;
}

/**
 * "Edit" on the contributor; under "Affiliations" the name typed, then the typed text chosen (the
 * suggestion without a ROR mark) or, with `ror`, the registry's entry of exactly that name; "Add",
 * "Save". Returns the rows and the save's status.
 */
async function addAffiliation(page, wf, contributor, name, {ror = false} = {}) {
    const dlg = await openEdit(page, wf, contributor);
    const field = dlg.locator('.pkpFormField--affiliations');
    const before = await affiliationRows(dlg);
    const search = field.locator('input.pkpAutosuggest__input');
    await search.click();
    await search.pressSequentially(name, {delay: 20});
    const mark = page.locator('a[href^="https://ror.org/"]');
    const items = field.locator('li.autosuggest__results-item').filter({hasText: ror ? new RegExp(`^\\s*${name}\\b(?! of| at)`) : name});
    const choice = (ror ? items.filter({has: mark}) : items.filter({hasNot: mark})).first();
    await choice.waitFor({timeout: T});
    const chosen = flat(await choice.innerText());
    await choice.click();
    const add = field.getByRole('button', {name: 'Add', exact: true});
    await add.waitFor({timeout: T});
    await add.click();
    await expect(field.locator('tbody tr')).toHaveCount(before.length + 1, {timeout: T});
    const inForm = await affiliationRows(dlg);
    return {chosen, rowsBefore: before, rowsBeforeSave: inForm, saveStatus: await saveEdit(page, dlg)};
}

/** "Edit" on the contributor, "Homepage URL" filled, "Save". */
async function setHomepage(page, wf, contributor, url) {
    const dlg = await openEdit(page, wf, contributor);
    await dlg.locator('input[name="url"]').fill(url);
    return {saveStatus: await saveEdit(page, dlg)};
}

/** Each contributor of a generated XML with the affiliations it links to, and the <aff> elements. */
function linksOf(xml) {
    if (!xml) return null;
    const text = (s, re) => (s.match(re) || [])[1] || null;
    return {
        contributors: [...xml.matchAll(/<contrib\b[^>]*>[\s\S]*?<\/contrib>/g)].map(([c]) => ({
            name: `${text(c, /<given-names>([^<]*)/)} ${text(c, /<surname>([^<]*)/)}`,
            aff: [...c.matchAll(/<xref\b[^>]*ref-type="aff"[^>]*>/g)].map(([x]) => text(x, /rid="([^"]*)"/)),
            uri: (c.match(/<uri\b[^>]*>[^<]*/) || [])[0],
        })),
        affiliations: [...xml.matchAll(/<aff id="([^"]*)"[^>]*>[\s\S]*?<\/aff>/g)].map(([a, id]) => ({id, name: flat(a.replace(/<[^>]+>/g, ' '))})),
    };
}

module.exports = {T, sleep, flat, rel, workflowFrame, openWorkflow, openJats, openContributors, addAffiliation, setHomepage, linksOf};
