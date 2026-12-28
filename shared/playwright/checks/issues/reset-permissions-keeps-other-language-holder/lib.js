// Helpers for the walk of docs/issues/pkp-lib-10475-… on PKP's default test dataset: the License form, the reset
// tool, an item's "Permissions & Disclosure" in both languages, the reader's page. Requiring this file runs nothing.
const {idle, screen, record, shot, sql} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); // sampling only
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const SUCCESS = /permissions were successfully reset\./;
const wf = (page) => page.locator('[role="dialog"]:visible').first();

async function snap(page, name, extra) {
    let s;
    try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300), text: {}}; }
    if (extra) s.facts = extra;
    record(name, s);
    await shot(page, name).catch(() => {});
    return s;
}

const isWrite = (re) => (r) => re.test(r.url().split('?')[0]) && r.request().method() !== 'GET';

/** Press a form's language button reading "French", unless its boxes are already on screen. */
async function showFrench(form) {
    const button = form.locator('button.pkpFormLocales__locale').filter({hasText: 'French'}).first();
    if (!(await button.count())) return false;
    if (!(await form.locator('input[name$="-fr_CA"]:visible').count())) await button.click();
    await sleep(500);
    return true;
}

/**
 * Settings › Distribution › "License": the Copyright Holder choice, the statement per language for "Custom copyright
 * statement" ({en, fr_CA}), and the license "CC Attribution 4.0"; "Save".
 */
async function setLicense(app, page, holder, statement = {}) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/management/settings/distribution`));
    await page.getByRole('tab', {name: 'License', exact: true}).first().click({timeout: T});
    const form = page.locator('[id="license"] form').first();
    await form.waitFor({timeout: T});
    await idle(page).catch(() => {});
    const group = form.locator('input[name="copyrightHolderType"]');
    const before = await group.evaluateAll((els) => els.filter((e) => e.checked).map((e) => e.value));
    const choices = await group.evaluateAll((els) => els.map((e) => e.closest('label').innerText.trim()));
    await form.getByRole('radio', {name: holder, exact: true}).check();
    if ('en' in statement) await form.locator('input[name="copyrightHolderOther-en"]').fill(statement.en);
    if ('fr_CA' in statement) {
        await showFrench(form);
        await form.locator('input[name="copyrightHolderOther-fr_CA"]').fill(statement.fr_CA);
    }
    await form.getByRole('radio', {name: /^CC Attribution 4\.0$/}).check();
    const answered = page.waitForResponse(isWrite(/\/api\/v1\/contexts\/\d+$/), {timeout: T});
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await answered;
    await idle(page).catch(() => {});
    return {choices, before, chosen: holder, statement, status: r.status()};
}

/** Tools › "Permissions" › the reset button, OK in the browser's box. */
async function resetPermissions(app, page) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/management/tools`));
    await page.locator('#managementTabs').waitFor({timeout: T});
    await idle(page).catch(() => {});
    await page.locator('#managementTabs').getByRole('link', {name: 'Permissions', exact: true}).click();
    const button = page.locator('#resetPermissionsFormButton');
    await button.waitFor({timeout: T});
    const paragraph = flat(await page.locator('#resetPermissionsForm p').first().innerText().catch(() => null), 900);
    let asked = null;
    const onDialog = (d) => { asked = d.message(); d.accept().catch(() => {}); };
    page.on('dialog', onDialog);
    const answered = page.waitForResponse(isWrite(/\/management\/tools\/resetPermissions/), {timeout: 60_000});
    await button.click();
    const r = await answered;
    const message = page.getByText(SUCCESS).first();
    await message.waitFor({timeout: T}).catch(() => {});
    const toast = flat(await message.innerText({timeout: 1000}).catch(() => null), 200);
    page.off('dialog', onDialog);
    return {paragraph, asked, status: r.status(), toast};
}

/** An item's Publication › "Permissions & Disclosure", with the French box shown: {form, facts}. */
async function openPermissions(app, page, id) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    await wf(page).waitFor({timeout: T});
    await idle(page);
    const dialog = wf(page);
    const entry = dialog.getByRole('link', {name: 'Permissions & Disclosure', exact: true}).first();
    if (!(await entry.isVisible().catch(() => false))) {
        await dialog.getByRole('link', {name: /^(Publication|Preprint)$/}).first().click();
        await idle(page);
    }
    await entry.click({timeout: T});
    const form = dialog.locator('form').filter({hasText: 'Copyright Year'}).first();
    await form.waitFor({timeout: T});
    await idle(page);
    const french = await showFrench(form);
    return {form, facts: {id, french, ...(await holderBoxes(form)), warning: flat(await dialog.getByText(/This version has been (published|posted)/).first().innerText({timeout: 1000}).catch(() => null), 200)}};
}

async function holderBoxes(form) {
    const boxes = await form.locator('input[name^="copyrightHolder"]').evaluateAll((els) => els.map((e) => ({name: e.name, value: e.value, disabled: e.disabled, visible: e.getClientRects().length > 0})));
    const license = await form.locator('input[name="licenseUrl"]').first().inputValue().catch(() => null);
    return {boxes, license};
}

/** Type the holder per language ('' empties the box) and "Save". */
async function saveHolder(app, page, id, values) {
    const {form} = await openPermissions(app, page, id);
    for (const [locale, value] of Object.entries(values)) await form.locator(`input[name="copyrightHolder-${locale}"]`).fill(value);
    const answered = page.waitForResponse(isWrite(/\/publications\/\d+$/), {timeout: T});
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await answered;
    await idle(page);
    return {values, status: r.status(), footer: flat(await form.locator('[role="status"]').first().innerText({timeout: 2000}).catch(() => null), 100), ...(await holderBoxes(form))};
}

/** The reader's page in one language: its status, "Copyright (c) …" line and DC.Rights header. */
async function readerPage(app, page, locale, path) {
    const r = await page.goto(app.url(`/index.php/${app.contextPath}/${locale}/${path}`));
    await idle(page).catch(() => {});
    const meta = page.locator('meta[name="DC.Rights"]');
    return {
        path: `/${locale}/${path}`, status: r && r.status(),
        copyright: flat(await page.locator('.item.copyright').first().innerText({timeout: 1000}).catch(() => null), 300),
        dcRights: await meta.evaluateAll((els) => els.map((e) => e.content)),
    };
}

/** The Atom feed as a visitor of that language is served it: the first entries' <rights>. */
async function feedRights(app, page, locale) {
    const r = await page.request.get(app.url(`/index.php/${app.contextPath}/${locale}/gateway/plugin/WebFeedGatewayPlugin/atom`));
    const xml = await r.text();
    return {status: r.status(), rights: [...new Set([...xml.matchAll(/<rights>([^<]*)<\/rights>/g)].map((m) => m[1].trim()))].slice(0, 6)};
}

/** What the database holds: how many versions hold each French holder, and a digest of every other stored text. */
function stored(app, id) {
    return {
        item: sql(app, `select ps.publication_id, ps.locale, ps.setting_value from publication_settings ps join publications p using (publication_id) where p.submission_id = ${id} and setting_name = 'copyrightHolder' order by 1, 2`).split('\n'),
        french: sql(app, "select count(*), (setting_value = '') from publication_settings where setting_name = 'copyrightHolder' and locale = 'fr_CA' group by 2").split('\n'),
        others: sql(app, "select count(*), md5(string_agg(publication_id || '|' || locale || '|' || setting_name || '|' || coalesce(setting_value, ''), '~' order by publication_id, locale, setting_name)) from publication_settings where setting_name not in ('copyrightHolder', 'copyrightYear', 'licenseUrl')"),
    };
}

/** OJS: the page object of the workflow's Publication area, on a submission's "Title & Abstract". */
async function openTitles(app, page, id) {
    const {PublicationScreen} = require(require('path').join(app.suiteDir, 'pages', 'PublicationMetadataPages.js'));
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    await wf(page).waitFor({timeout: T});
    await idle(page);
    const entry = wf(page).getByRole('link', {name: 'Title & Abstract', exact: true}).first();
    if (!(await entry.isVisible().catch(() => false))) await wf(page).getByRole('link', {name: 'Publication', exact: true}).first().click();
    await entry.click({timeout: T});
    await idle(page);
    await sleep(1200);
    return new PublicationScreen(page, app.contextPath);
}

/** OJS: "Change" beside "Current Submission Language" › "French (Canada)", a French title and abstract, "Confirm". */
async function toFrench(page, title) {
    await page.getByRole('button', {name: 'Change', exact: true}).first().click();
    const panel = page.getByRole('dialog', {name: /Change Submission Language/i});
    await panel.getByRole('button', {name: 'Confirm', exact: true}).waitFor({timeout: T});
    await panel.getByText(title).first().waitFor({timeout: T});
    await idle(page).catch(() => {});
    await sleep(800);
    await panel.getByRole('radio', {name: /French/}).first().check();
    await sleep(1200);
    for (const id of await panel.locator('iframe[id$="_ifr"]').evaluateAll((els) => els.map((e) => e.id.replace(/_ifr$/, '')))) {
        await page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: T});
        const text = await page.evaluate((i) => window.tinymce.get(i).getContent({format: 'text'}), id);
        if (text && text.trim()) continue;
        await page.frameLocator(`#${id}_ifr`).locator('body').click();
        await page.keyboard.type('Texte en langue de Racine');
        await sleep(300);
    }
    const answered = page.waitForResponse((r) => /\/changeLocale$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T});
    await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
    const r = await answered;
    await sleep(1500);
    await idle(page).catch(() => {});
    return r.status();
}

/** OJS: a submission made French and published (unpublished first when it is out). */
async function publishInFrench(app, page, id, title, published) {
    const pub = await openTitles(app, page, id);
    if (published) { await pub.unpublish(); await openTitles(app, page, id); }
    const changed = await toFrench(page, title);
    const again = await openTitles(app, page, id);
    await again.publish();
    return {id, changeLocale: changed, language: sql(app, `select locale from submissions where submission_id = ${id}`), holder: stored(app, id).item};
}

/** OJS: the article's MARC21 record in the journal's OAI-PMH list: field 540. */
async function marcRights(app, page, id) {
    const r = await page.request.get(app.url(`/index.php/${app.contextPath}/oai?verb=ListRecords&metadataPrefix=marcxml`));
    const rec = (await r.text()).split('<record>').find((x) => new RegExp(`<identifier>[^<]*article/${id}</identifier>`).test(x));
    const f = rec && rec.match(/tag="540"[^>]*>([\s\S]*?)<\/(?:\w+:)?datafield>/);
    return {status: r.status(), found: !!rec, field540: f ? flat(f[1].replace(/<[^>]+>/g, ' '), 200) : null};
}

module.exports = {publishInFrench, marcRights, flat, snap, setLicense, resetPermissions, openPermissions, saveHolder, readerPage, feedRights, stored};
