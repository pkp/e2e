// Helpers of check.js here. Requiring this file runs nothing.
const {screen, shot, record, idle, signIn} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+(\/index\.php)?/, '');

/** Each app's own words. */
const WORDS = {
    ojs: {acr: 'OJS', role: 'Copyeditor', settings: 'Journal Settings', noun: 'Journal', manager: 'manager'},
    omp: {acr: 'OMP', role: 'Copyeditor', settings: 'Setup', noun: 'Press', manager: 'manager'},
    ops: {acr: 'OPS', role: 'Moderator', settings: 'Server Settings', noun: 'Server', manager: 'manager'},
};

/** A recorder for one part: numbered snapshots, facts, steps that never throw (a throw is listed under `errors`). */
function recorder(part) {
    const facts = {part, errors: []};
    let n = 0;
    return {
        facts,
        async snap(page, name, {picture = true} = {}) {
            n += 1;
            const file = `${part}-${String(n).padStart(2, '0')}-${name}`;
            const data = await screen(page).catch((e) => ({url: page.url(), error: flat(e.message), text: {}, notices: []}));
            record(file, data);
            if (picture) await shot(page, file).catch(() => {});
            return {file, notices: data.notices, data};
        },
        /** The window as it stands, without waiting for the page's requests. */
        async glance(page, name) {
            n += 1;
            const file = `${part}-${String(n).padStart(2, '0')}-${name}`;
            await shot(page, file, {viewport: true}).catch(() => {});
            return file;
        },
        async step(name, fn) {
            try {
                const out = await fn();
                facts[name] = out === undefined ? 'done' : out;
                console.log(`[${part}] ${name}: ${JSON.stringify(facts[name]).slice(0, 1200)}`);
                return out;
            } catch (error) {
                const text = String((error && error.message) || error).slice(0, 700);
                facts.errors.push({step: name, error: text});
                console.log(`[${part}] ${name}: ERROR ${text}`);
                return null;
            } finally {
                record(`${part}-facts`, facts);
            }
        },
    };
}

/** Today in the site's zone (UTC on the fleets), as the wizard's date box takes it. */
const today = () => new Date().toISOString().slice(0, 10);

/**
 * "Invite to a role", sent through the wizard as the page's signed-in manager.
 * Returns the emailed accept link.
 */
async function invite(app, page, ctxPath, {to, given, role, marker, existing = false}) {
    const {expect} = require('@playwright/test');
    await page.goto(app.url(`/index.php/${ctxPath}/en/management/settings/access`));
    await page.getByRole('button', {name: 'Invite to a role'}).click();
    await page.getByLabel(/Search for a user by email address/).fill(to);
    await page.getByRole('button', {name: 'Search User', exact: true}).click();
    await expect(page.getByRole('heading', {name: /Enter details/})).toBeVisible({timeout: T});
    await idle(page);
    if (!existing) await page.getByLabel(/^Given Name/).first().fill(given);
    const rows = page.getByRole('row').filter({has: page.locator('select[name="userGroupId"]')});
    if (!(await rows.count())) await page.getByRole('button', {name: 'Add Another Role'}).click();
    const row = rows.last();
    await row.locator('select[name="userGroupId"]').selectOption({label: role});
    await row.locator('input[name="dateStart"]').fill(today());
    await row.locator('select[name="masthead"]').selectOption({label: 'Appear on the masthead'}).catch(() => {});
    await page.getByRole('button', {name: 'Save And Continue'}).click();
    const subject = page.getByLabel(/^Subject/);
    await expect(subject).toBeVisible({timeout: T});
    await expect(page.locator('.composer__loadingTemplateMask')).toHaveCount(0, {timeout: T});
    await expect(subject).not.toHaveValue('', {timeout: T});
    await idle(page);
    await subject.fill(marker);
    await page.getByRole('button', {name: 'Invite user to the role'}).click();
    await expect(page.getByRole('dialog').filter({hasText: 'Invitation Sent'})).toBeVisible({timeout: T});
    const m = await app.mail.find({to, contains: marker, timeoutMs: T});
    const full = await app.mail.fullMessage(m.ID);
    const href = (full.HTML || '').match(/href=['"]([^'"]*\/invitation\/accept\?[^'"]+)['"]/i);
    if (!href) throw new Error(`no accept link in the mail to ${to}`);
    return href[1].replace(/&amp;/g, '&');
}

/** The Settings Wizard's "Users" tab; returns the grid's panel. */
async function wizardUsers(app, page, contextId) {
    await page.goto(app.url(`/index.php/index/en/admin/wizard/${contextId}`));
    await idle(page);
    await page.getByRole('tab', {name: 'Users', exact: true}).first().click();
    const panel = page.locator('[role="tabpanel"]:visible').filter({has: page.locator('.pkp_controllers_grid')}).last();
    await panel.locator('tr.gridRow').first().waitFor({timeout: T});
    await idle(page);
    await sleep(400);
    return panel;
}
async function userForm(page) {
    const form = page.locator('form#userDetailsForm').last();
    await form.waitFor({timeout: T});
    await idle(page);
    await sleep(600);
    return form;
}
async function openAddUser(app, page, contextId) {
    const panel = await wizardUsers(app, page, contextId);
    await panel.locator('a').filter({hasText: /^\s*Add User\s*$/}).first().click();
    return userForm(page);
}
async function openEditUser(app, page, contextId, username) {
    const panel = await wizardUsers(app, page, contextId);
    const row = panel.locator('tr.gridRow').filter({hasText: username}).first();
    await row.locator('a.show_extras').click();
    const link = row.locator('xpath=following-sibling::tr[1]').locator('a').filter({hasText: /^\s*Edit User\s*$/}).first();
    await link.waitFor({timeout: T});
    await link.click();
    return userForm(page);
}
/** The two password boxes of a legacy form, their 32-character limit lifted. */
async function twice(form, password, names = ['password', 'password2']) {
    for (const name of names) {
        const box = form.locator(`input[name="${name}"]`).first();
        await box.evaluate((el) => el.removeAttribute('maxlength'));
        await box.fill(password);
    }
}
/** The red reasons a form or page shows now. */
async function reasons(scope) {
    return (await scope.locator('label.error:visible, .error:visible, #formErrors li:visible, .pkp_form_error:visible, .pkpFieldError:visible').allInnerTexts())
        .map((x) => flat(x, 300)).filter(Boolean).filter((x, i, all) => all.indexOf(x) === i);
}
/** Type into a Login page and press "Login", whatever page follows. */
async function login(app, page, ctxPath, username, password) {
    await page.goto(app.url(`/index.php/${ctxPath}/en/login`));
    await page.locator('input#username').fill(username);
    await page.locator('input#password').evaluate((el) => el.removeAttribute('maxlength'));
    await page.locator('input#password').fill(password);
    await Promise.all([page.waitForNavigation({timeout: T}).catch(() => {}), page.locator('form#login button[type="submit"]').click()]);
    await page.waitForLoadState('load').catch(() => {});
    await idle(page).catch(() => {});
    return {url: rel(page.url()), h1: flat(await page.locator('h1').first().innerText().catch(() => ''), 100)};
}

module.exports = {T, sleep, flat, rel, WORDS, recorder, invite, wizardUsers, userForm, openAddUser, openEditUser, twice, reasons, login, signIn};
