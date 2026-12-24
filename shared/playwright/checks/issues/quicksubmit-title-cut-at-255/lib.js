// Helpers of walk.js here (issue report docs/issues/pkp-lib-5266-quicksubmit-title-cut-at-255.md).
// Requiring this file runs nothing. Every step drives the screens a person uses.
const {idle} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 800) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const CTX = 'publicknowledge';

/** Tools › "Import/Export" › "QuickSubmit Plugin". */
async function openQuickSubmit(page, app) {
    await page.goto(app.url(`/index.php/${CTX}/en/management/tools`));
    await idle(page);
    const link = page.getByRole('link', {name: 'QuickSubmit Plugin'}).first();
    const listed = await link.waitFor({timeout: T}).then(() => true, () => false);
    if (!listed) throw new Error('"QuickSubmit Plugin" is not on the Import/Export page');
    await link.click();
    await page.locator('#quickSubmitForm').waitFor({timeout: T});
    await idle(page);
    await sleep(1500);
}

/** "Section": a change sends the form and loads it again. */
async function pickSection(page, label) {
    const select = page.locator('select#sectionId');
    const before = await select.evaluate((e) => e.selectedOptions[0] && e.selectedOptions[0].text.trim());
    if (before !== label) {
        await Promise.all([page.waitForLoadState('load'), select.selectOption({label})]);
        await sleep(3000);
        await page.locator('#quickSubmitForm').waitFor({timeout: T});
        await idle(page);
        await sleep(1000);
    }
    return {before, after: await page.locator('select#sectionId').evaluate((e) => e.selectedOptions[0].text.trim())};
}

/** One of the form's English boxes: "title", "subtitle", "prefix". */
const box = (page, name) => page.locator(`#quickSubmitForm input[id^="${name}-en-"]`).first();

/** What a person sees after entering `text`: `how` "paste" (the clipboard, Ctrl+V) or "type" (key by key). */
async function enter(page, name, text, how = 'paste') {
    const b = box(page, name);
    await b.click();
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Delete');
    if (how === 'type') {
        await page.keyboard.type(text);
    } else {
        await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.evaluate((t) => navigator.clipboard.writeText(t), text);
        await page.keyboard.press('Control+V');
    }
    await sleep(300);
    const value = await b.inputValue();
    return {how, sent: text.length, kept: value.length, value, maxlength: await b.getAttribute('maxlength'), messages: await messages(page)};
}

/** Every message the form shows: field errors, notifications. */
async function messages(page) {
    return page
        .locator('#quickSubmitForm label.error:visible, #quickSubmitForm .pkp_form_error:visible, #quickSubmitForm .error:visible, .pkp_notification:visible, .app__notifications :visible')
        .evaluateAll((els) => [...new Set(els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean))]);
}

/** "Abstract" (English), typed. */
async function typeAbstract(page, text) {
    const frame = page.frameLocator('iframe[id^="abstract-en-"]').locator('body');
    await frame.click();
    await page.keyboard.type(text);
}

/** "Add Contributor": a person with the role Author, "Save". On main a Vue form, on 3.5 and 3.4 the older grid's window. */
async function addContributor(page, person) {
    await page.locator('#quickSubmitForm').getByText('Add Contributor', {exact: true}).first().click();
    const dlg = page.getByRole('dialog').last();
    const field = (n) => dlg.locator(`input[name="${n}-en"], input[name="${n}[en]"], input[name="${n}"]`).first();
    await field('givenName').waitFor({timeout: T});
    await idle(page);
    await sleep(800);
    await field('givenName').fill(person.given);
    await field('familyName').fill(person.family);
    await field('email').fill(person.email);
    await dlg.locator('select[name="country"]').selectOption({label: person.country});
    const roles = dlg.locator('input[name="contributorRoles"], input[name="userGroupId"]');
    let role = null;
    for (let i = 0; i < (await roles.count()); i++) {
        const label = flat(await roles.nth(i).evaluate((e) => (e.closest('label') || e.parentElement).innerText), 60);
        if (label === 'Author') {
            await roles.nth(i).check();
            role = label;
        }
    }
    const answer = page.waitForResponse((r) => /\/contributors(\?|$)|author-grid\/update-author/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
    await dlg.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await answer;
    await idle(page);
    await sleep(1500);
    return {role, status: r ? r.status() : null, listed: flat(await page.locator('#quickSubmitForm').getByText(new RegExp(`${person.given}\\s+${person.family}`)).first().innerText().catch(() => null), 80)};
}

/** "Published", the issue, the date. */
async function publishInto(page, issue, date) {
    await page.locator('input#articlePublished').check();
    await page.locator('select#issueId').selectOption({label: issue});
    const d = page.locator('input[id^="datePublished-"]:visible').first();
    await d.fill(date);
    await d.press('Tab');
    await page.keyboard.press('Escape');
    await sleep(500);
}

/** The form's "Save", and the page it leads to. */
async function save(page) {
    const answer = page.waitForResponse((r) => /saveSubmit/.test(r.url()), {timeout: 20_000}).catch(() => null);
    await page.locator('#quickSubmitForm').getByRole('button', {name: 'Save', exact: true}).click();
    const r = await answer;
    await page.waitForLoadState('load').catch(() => {});
    await idle(page);
    const go = page.getByRole('link', {name: 'Go to Submission'});
    const href = (await go.count()) ? await go.first().getAttribute('href') : null;
    const id = href && /workflowSubmissionId=(\d+)|access\/(\d+)/.exec(href);
    return {
        status: r ? r.status() : null,
        heading: flat(await page.locator('h1').first().innerText().catch(() => null), 120),
        text: flat(await page.locator('.app__contentPanel').first().innerText().catch(() => null), 400),
        messages: await messages(page),
        submission: id ? Number(id[1] || id[2]) : null,
    };
}

const controls = (page) => page.locator('[data-cy="workflow-controls-right"]');

/** The submission's "Title & Abstract" page: opened from the workflow's menu. */
async function openTitleAbstract(page, app, sid) {
    await page.goto(app.url(`/index.php/${CTX}/en/dashboard/editorial?workflowSubmissionId=${sid}`));
    await idle(page);
    await controls(page).waitFor({timeout: T});
    await sleep(1500);
    const link = page.getByRole('dialog').getByRole('link', {name: 'Title & Abstract', exact: true});
    for (const node of [/^Publication$/, /Version of Record|Unassigned version|Version/i]) {
        if (await link.first().isVisible().catch(() => false)) break;
        await page.getByRole('dialog').locator('nav a, nav button').filter({hasText: node}).last().click().catch(() => {});
        await sleep(800);
    }
    await link.first().click();
    await idle(page);
    await sleep(2000);
    const save = page.getByRole('dialog').getByRole('button', {name: 'Save', exact: true}).last();
    return {
        controls: flat(await controls(page).innerText().catch(() => null), 200),
        saveEnabled: (await save.count()) ? await save.isEnabled() : null,
    };
}

/** "Unpublish", confirmed. */
async function unpublish(page) {
    await controls(page).getByRole('button', {name: 'Unpublish', exact: true}).first().click();
    const win = page.getByRole('dialog').filter({hasText: /Are you sure you don't want this to be/}).last();
    await win.waitFor({timeout: T});
    const w = page.waitForResponse((x) => /\/unpublish/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await win.getByRole('button', {name: 'Unpublish', exact: true}).last().click();
    const r = await w;
    await sleep(2500);
    return r ? r.status() : null;
}

/** The whole title pasted into Title & Abstract's "Title" box, "Save". */
async function titleInWorkflow(page, text) {
    const id = await page.evaluate(() => (window.tinymce ? window.tinymce.get().map((e) => e.id).find((i) => /title-control-en$/.test(i) && !/subtitle/.test(i)) : null));
    if (!id) return {editor: null};
    const target = page.locator(`#${id.replace(/([^\w-])/g, '\\$1')}_ifr`);
    const body = (await target.count()) ? target.contentFrame().locator('body') : page.locator(`#${id.replace(/([^\w-])/g, '\\$1')}`);
    await body.click();
    await page.keyboard.press('Control+A');
    await page.keyboard.insertText(text);
    await sleep(500);
    const inBox = await page.evaluate((i) => window.tinymce.get(i).getContent({format: 'text'}).trim(), id);
    const w = page.waitForResponse((x) => /\/publications\/\d+(\?|$)/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await page.getByRole('dialog').getByRole('button', {name: 'Save', exact: true}).last().click();
    const r = await w;
    await sleep(1500);
    return {kept: inBox.length, status: r ? r.status() : null};
}

/** The published article, reached from the issue's page, signed in or out. */
async function readArticle(page, app, issueId, start) {
    await page.goto(app.url(`/index.php/${CTX}/en/issue/view/${issueId}`));
    const link = page.locator('.obj_article_summary .title a').filter({hasText: start}).first();
    const inIssue = flat(await link.innerText().catch(() => null), 500);
    if (inIssue == null) return {inIssue};
    await link.click();
    await page.waitForLoadState('load');
    const heading = flat(await page.locator('h1.page_title').first().innerText(), 500);
    return {
        address: new URL(page.url()).pathname,
        inIssue,
        heading,
        headingLength: heading.length,
        citationTitle: await page.locator('meta[name="citation_title"]').getAttribute('content').catch(() => null),
        howToCite: flat(await page.locator('.csl-entry').first().innerText().catch(() => null), 600),
    };
}

module.exports = {T, CTX, sleep, flat, openQuickSubmit, pickSection, box, enter, messages, typeAbstract, addContributor, publishInto, save, openTitleAbstract, unpublish, titleInWorkflow, readArticle};
