// Helpers of walk.js here. Requiring this file runs nothing; each helper types, presses or reads what a person does.
const {idle, sql} = require('../../../probe');
const T = 30_000;
const HOSTED = {ojs: 'Hosted Journals', omp: 'Hosted Presses', ops: 'Hosted Servers'};
/** The account the administrator edits, per app, on PKP's default test dataset. */
const EDITED = {ojs: 'ccorino', omp: 'aclark', ops: 'ccorino'};

const LINES = [
    'Department of Epidemiology and Community Health',
    'School of Population and Global Health',
    'Faculty of Medicine, Dentistry and Health Sciences',
    'University of Melbourne',
    'Level 4, Building 379',
    '207 Bouverie Street',
    'Carlton VIC 3053',
    'Australia',
];
/** The neighbour's address: the same without its third line. */
const SHORT = LINES.filter((_, i) => i !== 2);

/** The "Mailing Address" editor's body inside `form`, once the editor is ready. */
async function addressBody(page, form) {
    const frame = form.locator('iframe[id^="mailingAddress"]').first();
    await frame.waitFor({state: 'visible', timeout: T});
    await page.waitForFunction(() => ((window.tinymce && window.tinymce.get()) || []).some((e) => /^mailingAddress/.test(e.id) && e.initialized), undefined, {timeout: T});
    return frame.contentFrame().locator('body');
}

/** Type the lines, Enter after each but the last. */
async function typeAddress(page, form, lines) {
    const body = await addressBody(page, form);
    await body.click();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Delete');
    for (const [i, line] of lines.entries()) {
        await page.keyboard.type(line);
        if (i < lines.length - 1) await page.keyboard.press('Enter');
    }
    return readAddress(page, form);
}

/** The lines the box shows. */
async function readAddress(page, form) {
    const body = await addressBody(page, form);
    return (await body.innerText()).split('\n').map((l) => l.trim()).filter(Boolean);
}

/** Press `button`, read the answer of the request `pattern` names, then what the screen does for five seconds. */
async function press(page, button, pattern, form) {
    const answered = page.waitForResponse((r) => pattern.test(r.url()) && r.request().method() === 'POST', {timeout: T});
    await button.click();
    const answer = await answered;
    const text = await answer.text().catch(() => '');
    await page.waitForTimeout(5000);
    const open = (await form.count()) > 0 && (await form.isVisible());
    return {
        status: answer.status(),
        path: answer.url().replace(/^https?:\/\/[^/]+/, '').replace(/\?.*/, ''),
        answer: answer.ok() ? text.slice(0, 80) : text.slice(0, 300),
        formOpen: open,
        buttonDisabled: open ? await button.isDisabled().catch(() => null) : null,
        spinner: open ? await form.locator('.formButtons .pkp_spinner.is_visible').count() : null,
        errorsInForm: open ? await form.locator('.error:visible, .pkp_form_error:visible').allInnerTexts() : null,
    };
}

/** What the account stores: characters in the address (tags included), and the phone. */
function stored(app, username) {
    const [length, phone] = sql(app, `select coalesce(length(mailing_address), 0), coalesce(phone, '') from users where username = '${username}'`).trim().split('|');
    return {addressLength: Number(length), phone};
}

/** Administration › "Hosted …" › the arrow › "Settings wizard" › "Users" › "Edit User" › "More User Details". */
async function openEditUser(page, app, username) {
    const {HostedContextsPage, UserDetailsWindow} = require('../../../pages/UsersManagementPages.js');
    const hosted = new HostedContextsPage(page, {hostedLabel: HOSTED[app.name]});
    await hosted.gotoFromAdministration();
    await hosted.openSettingsWizard(app.contextPath);
    const grid = await hosted.openWizardTab('Users');
    await grid.search({text: username});
    await grid.chooseAction(username, 'Edit User');
    const win = new UserDetailsWindow(page, 'Edit User');
    await win.expectOpen();
    await win.openMoreDetails();
    await idle(page);
    return win;
}

module.exports = {EDITED, LINES, SHORT, typeAddress, readAddress, press, stored, openEditUser};
