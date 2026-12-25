// Helpers for walk.js (issue report docs/issues/pkp-lib-12705-bulk-text-update-stops-with-error.md).
// Requiring this file runs nothing. Every helper drives the screens a person uses.
const {idle} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => (u ? String(u).replace(/^https?:\/\/[^/]+/, '') : u);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const row = (page, title) => page.locator('main .listPanel').first().locator('.listPanel__item')
    .filter({has: page.locator('.listPanel__itemTitle', {hasText: new RegExp(`^\\s*${esc(title)}\\s*$`)})});

/**
 * Settings › Website › Setup › "Announcements": tick "Enable announcements"
 * and press "Save". Returns whether the box was ticked before, and "Saved".
 */
async function enableAnnouncements(app, page) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/management/settings/website`));
    await idle(page).catch(() => {});
    const setupTab = page.locator('#setup-button').first();
    await setupTab.waitFor({state: 'visible', timeout: T});
    if ((await setupTab.getAttribute('aria-selected')) !== 'true') await setupTab.click();
    await page.locator('#setup').first().getByRole('tab', {name: 'Announcements', exact: true}).click();
    const panel = page.locator('#setup').first().locator('[role="tabpanel"]:visible').first();
    const box = panel.getByRole('checkbox', {name: 'Enable announcements', exact: true});
    await box.waitFor({state: 'visible', timeout: T});
    const before = await box.isChecked();
    await box.check();
    await panel.getByRole('button', {name: 'Save', exact: true}).click();
    const saved = await panel.locator('[role="status"]').filter({hasText: 'Saved'}).first()
        .waitFor({state: 'visible', timeout: T}).then(() => true, () => false);
    return {tickedBefore: before, saved};
}

/** The management Announcements page (journal, press or server), by its address. */
async function openManagement(app, page, contextPath = app.contextPath) {
    await page.goto(app.url(`/index.php/${contextPath}/en/management/settings/announcements`));
    await idle(page).catch(() => {});
    await page.locator('main .listPanel').first().waitFor({state: 'visible', timeout: T});
}

/** One of the page's tabs: "Announcements" or "Announcement Types". */
async function openTab(page, name) {
    await page.locator('main').getByRole('tab', {name, exact: true}).click();
    if (name === 'Announcement Types') {
        await page.locator('#announcementTypes:visible').first().waitFor({state: 'visible', timeout: T});
    } else {
        await page.locator('main .listPanel').first().waitFor({state: 'visible', timeout: T});
    }
    await idle(page).catch(() => {});
}

function typesGrid(page) {
    return page.locator('#announcementTypes:visible').first();
}

/** The types grid's row names, in order. */
async function typeNames(page) {
    return typesGrid(page).locator('tr.gridRow').evaluateAll((rows) =>
        rows.map((r) => (r.innerText || '').replace(/\s+/g, ' ').trim().replace(/^Settings\s+/, '')));
}

/** "Add Announcement Type": Name, "Save". Returns the save's status and the grid's names. */
async function addType(page, name) {
    const grid = typesGrid(page);
    await grid.getByRole('link', {name: /Add Announcement Type/}).click();
    const win = page.locator('[role="dialog"]:visible').last();
    const box = win.locator('input[name="name[en]"]');
    await box.waitFor({state: 'visible', timeout: T});
    await box.fill(name);
    const [r] = await Promise.all([
        page.waitForResponse((x) => /update-announcement-type/.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null),
        win.getByRole('button', {name: 'Save', exact: true}).click(),
    ]);
    await idle(page).catch(() => {});
    await sleep(600);
    return {name, status: r ? r.status() : null, names: await typeNames(page)};
}

/**
 * The type row's arrow, then "Remove": returns the confirmation's title, text and buttons,
 * and the dialog locator, without answering it.
 */
async function openRemoveType(page, name) {
    const grid = typesGrid(page);
    const row = grid.locator('tr.gridRow').filter({hasText: new RegExp(`(^|\\s)${esc(name)}\\s*$`)});
    await row.locator('a.show_extras').click();
    const controls = row.locator('xpath=following-sibling::tr[1]');
    await controls.getByRole('link', {name: 'Remove', exact: true}).click();
    const dialog = page.locator('[role="dialog"]:visible').filter({has: page.getByRole('button', {name: 'OK', exact: true})}).last();
    await dialog.waitFor({state: 'visible', timeout: T});
    await sleep(300);
    const read = await dialog.evaluate((d) => ({
        title: (d.getAttribute('aria-label') || (d.querySelector('h1,h2,h3,.ui-dialog-title') || {}).innerText || '').trim(),
        text: (d.innerText || '').replace(/\s+/g, ' ').trim(),
        buttons: [...d.querySelectorAll('button, a.cancelButton, input[type=submit]')].map((b) => (b.innerText || b.value || '').trim()).filter(Boolean),
    }));
    return {dialog, read};
}

/** Press "OK" in the confirmation: the delete request's status. */
async function confirmOk(page, dialog) {
    const [r] = await Promise.all([
        page.waitForResponse((x) => /delete-announcement-type/.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null),
        dialog.getByRole('button', {name: 'OK', exact: true}).click(),
    ]);
    await idle(page).catch(() => {});
    await sleep(600);
    return {status: r ? r.status() : null, url: r ? rel(r.url()) : null};
}

/** The "Announcements" tab's row titles. */
async function listTitles(page) {
    return page.locator('main .listPanel').first().locator('.listPanel__itemTitle').allInnerTexts().then((a) => a.map((s) => flat(s)));
}

/**
 * "Add Announcement": Title, the "Announcement Type" radio of `type` (when given), "Save".
 * Returns the save's status, the types the panel offered and the row's number.
 */
async function addAnnouncement(page, {title, type}) {
    const list = page.locator('main .listPanel').first();
    await list.getByRole('button', {name: 'Add Announcement', exact: true}).click();
    const dialog = page.getByRole('dialog', {name: 'Add Announcement'});
    const save = dialog.getByRole('button', {name: 'Save', exact: true});
    await save.waitFor({state: 'visible', timeout: T});
    await dialog.locator('input[name="title-en"]').fill(title);
    const offered = await dialog.locator('input[name="typeId"]').evaluateAll((els) =>
        els.map((e) => (e.closest('label') ? e.closest('label').innerText : e.value).replace(/\s+/g, ' ').trim()));
    if (type) await dialog.getByRole('radio', {name: type, exact: true}).check();
    const [r] = await Promise.all([
        page.waitForResponse((x) => /\/api\/v1\/announcements(\/\d+)?$/.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null),
        save.click(),
    ]);
    const out = {title, type: type || null, typesOffered: offered, status: r ? r.status() : null};
    if (r && r.status() >= 400) out.answer = flat(await r.text().catch(() => null), 400);
    await dialog.waitFor({state: 'detached', timeout: T}).catch(() => {});
    const row = list.locator('.listPanel__item').filter({has: page.locator('.listPanel__itemTitle', {hasText: title})});
    const href = await row.getByRole('link', {name: 'View', exact: true}).getAttribute('href', {timeout: T}).catch(() => null);
    const m = (href || '').match(/\/announcement\/view\/(\d+)/);
    out.id = m ? Number(m[1]) : null;
    out.view = href ? rel(href) : null;
    return out;
}

/** "Edit" on the row, a new Title, "Save": the save's status and the row titles after it. */
async function editTitle(page, from, to) {
    await row(page, from).getByRole('button', {name: 'Edit', exact: true}).click();
    const dialog = page.getByRole('dialog', {name: 'Edit Announcement'});
    const save = dialog.getByRole('button', {name: 'Save', exact: true});
    await save.waitFor({state: 'visible', timeout: T});
    await idle(page).catch(() => {});
    await sleep(500);
    await dialog.locator('input[name="title-en"]').fill(to);
    const [r] = await Promise.all([
        page.waitForResponse((x) => /\/api\/v1\/announcements\/\d+$/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null),
        save.click(),
    ]);
    await dialog.waitFor({state: 'detached', timeout: T}).catch(() => {});
    return {from, to, status: r ? r.status() : null, rows: await listTitles(page)};
}

/** "Delete" on the row, then "Yes" in "Delete Announcement". */
async function deleteAnnouncement(page, title) {
    await row(page, title).getByRole('button', {name: 'Delete', exact: true}).click();
    const confirm = page.getByRole('dialog').filter({hasText: 'Are you sure you want to permanently delete'}).first();
    await confirm.waitFor({state: 'visible', timeout: T});
    const question = flat(await confirm.innerText());
    const resp = page.waitForResponse((x) => /\/api\/v1\/announcements\/\d+$/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await confirm.getByRole('button', {name: 'Yes', exact: true}).click();
    const r = await resp;
    await idle(page).catch(() => {});
    await sleep(600);
    return {question, status: r ? r.status() : null, rows: await listTitles(page)};
}

/** Settings › Workflow › "Submission" › "Metadata": tick an item's "Enable …" box and save. */
async function enableMetadataItem(page, app, boxLabel) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/management/settings/workflow`));
    await idle(page);
    await page.locator('#metadata-button').click();
    const panel = page.locator('#metadata');
    const box = panel.getByRole('checkbox', {name: boxLabel, exact: true});
    await box.waitFor({state: 'visible', timeout: T});
    const before = await box.isChecked();
    if (!before) await box.check();
    const form = panel.locator('form').first();
    const saved = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    const response = await saved;
    await form.locator('.pkpFormPage__status', {hasText: 'Saved'}).waitFor({state: 'visible', timeout: T}).catch(() => {});
    await idle(page);
    return {before, after: await box.isChecked(), status: response ? response.status() : null};
}

/** A submission's workflow, on Publication › "Metadata"; returns the form's "Keywords" input. */
async function openPublicationMetadata(page, app, submissionId) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${submissionId}`));
    await idle(page);
    const entry = page.getByRole('link', {name: 'Metadata', exact: true});
    await entry.first().waitFor({state: 'attached', timeout: T}).catch(() => {});
    if (!(await entry.first().isVisible().catch(() => false))) {
        await page.getByRole('link', {name: /^(Publication|Preprint)$/}).first().click();
    }
    await entry.first().click();
    await page.locator('input[id$="-keywords-control-en"]').first().waitFor({state: 'visible', timeout: T});
    await idle(page);
}

/** The chips of a controlled-vocabulary box ("supportingAgencies", "keywords") of the open Metadata form. */
async function vocabChips(page, field, locale = 'en') {
    const input = page.locator(`input[id$="-${field}-control-${locale}"]`).first();
    const block = input.locator('xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " pkpFormField ")][1]');
    const scope = (await block.count()) ? block : page;
    return scope.getByRole('button', {name: /^Remove /}).evaluateAll((bs) => bs.map((b) => (b.getAttribute('aria-label') || b.innerText).replace(/\s+/g, ' ').trim().replace(/^Remove /, '')));
}

/** Type each term into a controlled-vocabulary box (Enter makes the chip). */
async function typeVocab(page, field, terms, locale = 'en') {
    const input = page.locator(`input[id$="-${field}-control-${locale}"]`).first();
    await input.waitFor({state: 'visible', timeout: T});
    for (const term of terms) {
        await input.click();
        await input.pressSequentially(term, {delay: 15});
        await input.press('Enter');
        await page.getByRole('button', {name: `Remove ${term}`}).first().waitFor({state: 'visible', timeout: T});
    }
}

/** Press the Metadata form's "Save"; the publication write's status. */
async function saveMetadata(page) {
    const saved = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
    await page.getByRole('button', {name: 'Save', exact: true}).first().click();
    const response = await saved;
    await page.locator('[role="status"]:has-text("Saved")').first().waitFor({state: 'visible', timeout: T}).catch(() => {});
    await idle(page);
    return response ? response.status() : null;
}

/** Press a chip's "Remove {term}" in a term box of the open Metadata form. */
async function removeVocab(page, field, term) {
    await page.locator(`input[id$="-${field}-control-en"]`).first()
        .locator('xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " pkpFormField ")][1]')
        .getByRole('button', {name: `Remove ${term}`, exact: true}).click();
}

module.exports = {enableMetadataItem, openPublicationMetadata, vocabChips, typeVocab, saveMetadata, removeVocab, flat, rel, enableAnnouncements, openManagement, openTab, typeNames, addType, openRemoveType, confirmOk, listTitles, addAnnouncement, editTitle, deleteAnnouncement};
