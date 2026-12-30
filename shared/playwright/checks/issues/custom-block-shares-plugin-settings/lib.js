// Helpers for the custom-block-shares-plugin-settings walk (pkp/pkp-lib#6637), copied from the
// custom-block reports' lib.js files so that this folder stands alone. Requiring it runs nothing.
const {idle} = require('../../../probe');

const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

const managerDialog = (page) => page.locator('[role="dialog"]:visible')
    .filter({has: page.locator('[id*="customblockgrid"], [id*="customBlockGrid"], table[id*="customblock"]')}).first();

/** The plugins list's row of a plugin, by its name in the row's id. */
const pluginRow = (page, name) => page.locator(`tr.gridRow[id$="-row-${name}"]`).first();

/** Settings › Website on a fresh page load, on one of its top tabs (`plugins`, `appearance`). */
async function openWebsite(app, page, tab) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/management/settings/website`));
    await idle(page);
    await page.locator(`#${tab}-button`).first().click();
    await idle(page);
}

/** "Installed Plugins" on a fresh page load: each plugin's displayed name and whether it is ticked. */
async function readPlugins(app, page) {
    await openWebsite(app, page, 'plugins');
    await pluginRow(page, 'customblockmanagerplugin').waitFor({timeout: T});
    return page.locator('tr.gridRow:has(input[type="checkbox"])').evaluateAll((trs) => Object.fromEntries(trs.map((tr) => {
        const box = tr.querySelector('input[type="checkbox"]');
        const c = tr.querySelector('td').cloneNode(true);
        c.querySelectorAll('a.show_extras, a.hide_extras, script').forEach((a) => a.remove());
        return [`${c.textContent.replace(/\s+/g, ' ').trim()} [${(tr.id.match(/-row-(.*)$/) || [])[1]}]`, box.checked];
    })));
}

/** Tick a plugin in the list (nothing asks); returns whether it is ticked after. */
async function tickPlugin(page, name) {
    const box = pluginRow(page, name).getByRole('checkbox').first();
    if (await box.isChecked()) return {was: true};
    const answered = page.waitForResponse((r) => /plugin-grid\/enable/.test(r.url()), {timeout: T});
    await box.click();
    const r = await answered;
    await idle(page);
    await sleep(500);
    return {was: false, status: r.status(), now: await pluginRow(page, name).getByRole('checkbox').first().isChecked()};
}

/** Press a grid row's arrow (when it has one) and return its control row, where its links sit. */
async function rowControls(page, row) {
    const id = await row.getAttribute('id', {timeout: T});
    const opener = row.locator('a.show_extras');
    if (await opener.count()) { await opener.first().click(); await sleep(300); }
    return page.locator(`[id="${id}-control-row"]`);
}

/** "Custom Block Manager" row's arrow › "Manage Custom Blocks"; returns the rows listed. */
async function openManager(page) {
    const ctl = await rowControls(page, pluginRow(page, 'customblockmanagerplugin'));
    await ctl.getByRole('link', {name: 'Manage Custom Blocks', exact: true}).first().click();
    await managerDialog(page).waitFor({timeout: T});
    return managerRows(page);
}

/** Each row of the "Custom Block Manager" window: its id's block name, its text, whether it has an arrow. */
async function managerRows(page) {
    const d = managerDialog(page);
    await d.locator('.pkp_controllers_grid').first().waitFor({timeout: T});
    await idle(page);
    return d.locator('tr.gridRow').evaluateAll((trs) => trs.map((tr) => {
        const td = tr.querySelector('td');
        const c = td ? td.cloneNode(true) : null;
        if (c) c.querySelectorAll('a.show_extras, a.hide_extras, script').forEach((a) => a.remove());
        return {
            name: (tr.id.match(/-row-(.*)$/) || [])[1] ?? null,
            text: c ? c.textContent.replace(/\s+/g, ' ').trim() : null,
            arrow: !!tr.querySelector('a.show_extras, a.hide_extras'),
        };
    }));
}

/** The block window's form, once its content editor is ready. */
async function blockForm(page) {
    const form = page.locator('form#customBlockForm:visible').first();
    await form.waitFor({timeout: T});
    await idle(page);
    const ta = form.locator('textarea[name="blockContent[en]"]').first();
    const id = await ta.getAttribute('id');
    await page.waitForFunction((x) => window.tinymce && window.tinymce.get(x) && window.tinymce.get(x).initialized, id, {timeout: T});
    return {form, editorId: id};
}

/** Press the window's "Save" and wait for the save's answer and the window to close. */
async function saveBlockForm(page, form) {
    // the other languages' boxes open over the window's foot while a box has the focus
    await page.locator('[role="dialog"]:visible').filter({has: form}).last().locator('h1, h2').first().click();
    await sleep(300);
    const answered = page.waitForResponse((r) => /update-custom-block/.test(r.url()), {timeout: T});
    await form.locator('button[id^="submitFormButton"], button[type=submit]').first().click();
    const r = await answered;
    await page.locator('form#customBlockForm:visible').waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page);
    return r.status();
}

/**
 * "Add Block" (any language), the English "Block Name" and "Content" only,
 * "Save"; returns the save's answer and the rows.
 */
async function addBlock(page, name, content) {
    await managerDialog(page).locator('a[id*="addCustomBlock-button"]').first().click();
    const {form, editorId} = await blockForm(page);
    await form.locator('input[name="blockTitle[en]"]').first().fill(name);
    await page.locator(`[id="${editorId}_ifr"]`).contentFrame().locator('body').click();
    await page.keyboard.type(content);
    const status = await saveBlockForm(page, form);
    return {status, rows: await managerRows(page)};
}

/** Untick a plugin in the list and answer its question with "OK"; returns whether it is ticked after. */
async function untickPlugin(page, name) {
    const box = pluginRow(page, name).getByRole('checkbox').first();
    const answered = page.waitForResponse((r) => /plugin-grid\/disable/.test(r.url()), {timeout: T});
    await box.click();
    const ask = page.locator('[role="dialog"]:visible').last();
    await ask.waitFor({timeout: T});
    const question = flat(await ask.innerText());
    await ask.getByRole('button', {name: 'OK', exact: true}).click();
    const r = await answered;
    await idle(page);
    await sleep(500);
    return {question, status: r.status(), now: await pluginRow(page, name).getByRole('checkbox').first().isChecked()};
}

/** A block row's arrow › "Edit", a new English "Block Name", "Save"; returns the answer and the rows. */
async function editBlock(page, blockName, title) {
    const row = managerDialog(page).locator(`tr.gridRow[id$="-row-${blockName}"]`).first();
    const ctl = await rowControls(page, row);
    await ctl.getByRole('link', {name: 'Edit', exact: true}).first().click();
    const {form} = await blockForm(page);
    await form.locator('input[name="blockTitle[en]"]').first().fill(title);
    const status = await saveBlockForm(page, form);
    return {status, rows: await managerRows(page)};
}

/** A block row's arrow › "Delete" › "OK"; returns the question, the answer and the rows left. */
async function deleteBlock(page, blockName) {
    const row = managerDialog(page).locator(`tr.gridRow[id$="-row-${blockName}"]`).first();
    const ctl = await rowControls(page, row);
    await ctl.getByRole('link', {name: 'Delete', exact: true}).first().click();
    const ask = page.locator('[role="dialog"]:visible').filter({hasText: 'Are you sure you wish to delete this item?'}).last();
    await ask.waitFor({timeout: T});
    const question = flat(await ask.innerText());
    const answered = page.waitForResponse((r) => /delete-custom-block/.test(r.url()), {timeout: T});
    await ask.getByRole('button', {name: 'OK', exact: true}).click();
    const r = await answered;
    await sleep(2000);
    return {question, status: r.status(), rows: await managerRows(page)};
}

/** Settings › Website › "Appearance" › "Setup" on a fresh load: the "Sidebar" entries. */
async function readSidebar(app, page) {
    await openWebsite(app, page, 'appearance');
    await page.locator('#appearance').getByRole('tab', {name: 'Setup', exact: true}).first().click();
    await page.locator('input[name="sidebar"]').first().waitFor({timeout: T});
    await idle(page);
    return page.locator('input[name="sidebar"]').evaluateAll((els) => els.map((e) => ({
        value: e.value, checked: e.checked, label: (e.closest('label') || e.parentElement).innerText.trim().split('\n')[0],
    })));
}

/** On that screen: tick these "Sidebar" values and "Save"; returns the answer and whether "Saved" showed. */
async function placeInSidebar(page, values) {
    for (const v of values) await page.locator(`input[name="sidebar"][value="${v}"]`).first().check();
    const form = page.locator('form').filter({has: page.locator('input[name="sidebar"]')}).first();
    const answered = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await answered;
    const saved = await page.locator('[role="status"]:has-text("Saved")').first().waitFor({timeout: 5000}).then(() => true).catch(() => false);
    return {status: r.status(), saved};
}

/** A signed-out reader's home page: its feed links in the head, and the sidebar's blocks. */
async function readHome(app, page) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en`));
    await idle(page);
    return {
        feedLinks: await page.locator('link[rel="alternate"][href*="WebFeed"]').evaluateAll((els) => els.map((e) => e.getAttribute('href').replace(/^https?:\/\/[^/]+/, ''))),
        sidebar: await page.locator('.pkp_structure_sidebar .pkp_block').evaluateAll((els) => els.map((b) => b.innerText.replace(/\s+/g, ' ').trim())),
    };
}

/** The address of the RSS feed, opened by a signed-out reader. */
async function readFeed(app, page) {
    const r = await page.request.get(app.url(`/index.php/${app.contextPath}/en/gateway/plugin/WebFeedGatewayPlugin/rss2`), {maxRedirects: 0});
    return {status: r.status(), type: r.headers()['content-type'] || null, start: flat(await r.text(), 90)};
}

module.exports = {
    readPlugins, openWebsite, tickPlugin, openManager, managerRows, addBlock, editBlock, deleteBlock, untickPlugin,
    readSidebar, placeInSidebar, readHome, readFeed, flat,
};
