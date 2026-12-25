// Helpers of walk.js here (issue report docs/issues/pkp-lib-12791-accept-invitation-role-already-held.md).
// Requiring this file runs nothing. Every helper drives the screens as a person does.
const {idle, sql} = require('../../../probe');

const T = 30_000;
const flat = (s, n = 500) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const mailOf = (username) => `${username}@mailinator.com`;
const today = () => new Intl.DateTimeFormat('en-CA', {year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date());

/** Per app, on PKP's default test dataset: the invitees (each holds Author and Reader), the two roles, the words. */
const APP = {
    ojs: {hosted: 'Hosted Journals', invitee: 'ccorino', other: 'ckwantes', late: 'cmontgomerie', ended: 'ddiouf', self: 'dphillips', one: 'eostrom', oneName: 'Elinor Ostrom', editorial: 'Section editor', held: 'Copyeditor', second: 'Layout Editor', reviewer: 'Reviewer'},
    omp: {hosted: 'Hosted Presses', invitee: 'aclark', other: 'afinkel', late: 'bbarnetson', ended: 'bbeaty', self: 'callan', one: 'dbernnard', oneName: 'Deborah Bernnard', editorial: 'Series editor', held: 'Copyeditor', second: 'Layout Editor', reviewer: 'External Reviewer'},
    ops: {hosted: 'Hosted Servers', invitee: 'ccorino', other: 'ckwantes', late: 'cmontgomerie', ended: 'ddiouf', self: null, one: 'dphillips', oneName: 'Dana Phillips', editorial: 'Moderator', held: 'Moderator', second: 'Editorial Board Member', reviewer: null},
};

const usersPath = (app) => app.url(`/index.php/${app.contextPath}/en/management/settings/access`);
const roleRows = (page) => page.getByRole('row').filter({has: page.locator('select[name="userGroupId"], select[id*="userGroupId"]')});

/** Settings > Users & Roles > "Invite to a role" > the person's address > the role rows, filled; stops before "Save And Continue". */
async function openInvite(page, app, {username, roles, masthead = 'Appear on the masthead'}) {
    await page.goto(usersPath(app));
    await page.getByRole('heading', {name: 'Users & Roles'}).first().waitFor({timeout: T});
    await idle(page);
    await page.getByRole('button', {name: 'Invite to a role'}).click();
    await page.getByLabel(/Search for a user by email address/).fill(mailOf(username));
    await page.getByRole('button', {name: 'Search User', exact: true}).click();
    await roleRows(page).first().waitFor({timeout: T});
    await idle(page);
    const offered = await roleRows(page).first().locator('select').first().locator('option').allInnerTexts();
    for (const [i, role] of roles.entries()) {
        if (i > 0) await page.getByRole('button', {name: 'Add Another Role'}).click();
        const row = roleRows(page).nth(i);
        await row.waitFor({timeout: T});
        await row.locator('select').first().selectOption({label: role});
        await row.locator('input').first().fill(today());
        // a reviewer role shows fixed masthead text in place of the select
        if ((await row.locator('select').count()) > 1) await row.locator('select').last().selectOption({label: masthead});
    }
    return {offered: offered.map((o) => flat(o)).filter(Boolean)};
}

/** "Save And Continue", "Invite user to the role": sent, or where the wizard refused and with what text. */
async function sendInvite(page) {
    const answers = [];
    const on = async (r) => {
        if (r.request().method() !== 'GET' && /\/invitations\//.test(r.url())) answers.push({url: r.url().replace(/^.*\/api/, '/api'), status: r.status(), body: r.status() >= 400 ? flat(await r.text().catch(() => null)) : undefined});
    };
    page.on('response', on);
    const out = {};
    await page.getByRole('button', {name: 'Save And Continue'}).click();
    await page.waitForResponse((r) => /\/populate/.test(r.url()), {timeout: T}).catch(() => null);
    await idle(page);
    const subject = page.locator('input[name="subject"]');
    await subject.waitFor({timeout: 8000}).catch(() => {});
    if (await subject.isVisible().catch(() => false)) {
        await page.locator('.composer__loadingTemplateMask').waitFor({state: 'detached', timeout: T}).catch(() => {});
        await page.getByRole('button', {name: 'Invite user to the role'}).click();
        const sent = page.getByRole('dialog').filter({hasText: 'Invitation Sent'});
        await sent.waitFor({timeout: T}).catch(() => {});
        out.sent = (await sent.count()) ? flat(await sent.innerText()) : null;
        if (out.sent) await sent.getByRole('button', {name: 'View All Users'}).click();
        await idle(page);
    } else {
        out.sent = null;
        out.refusedText = flat(await page.locator('main').innerText(), 1500);
    }
    page.off('response', on);
    out.answers = answers;
    return out;
}

async function invite(page, app, opts) {
    const opened = await openInvite(page, app, opts);
    return {...opened, ...(await sendInvite(page))};
}

/** The accept link of the newest invitation email to the person that points at this install. */
async function acceptLink(app, username, since) {
    const origin = new URL(app.baseURL).origin;
    const deadline = Date.now() + 30_000;
    while (Date.now() < deadline) {
        const result = await app.mail._search({to: mailOf(username), since});
        for (const m of result.messages || []) {
            const full = await app.mail.fullMessage(m.ID);
            const found = (full.HTML || '').match(/href=['"]([^'"]*\/invitation\/accept\?[^'"]+)['"]/i);
            const link = found ? found[1].replace(/&amp;/g, '&') : null;
            if (link && link.startsWith(origin)) return {subject: full.Subject, accept: link};
        }
        await new Promise((r) => setTimeout(r, 500));
    }
    return {subject: null, accept: null};
}

/** As admin: Administration > Hosted … > the context's arrow > "Settings wizard" > "Users" > the person's "Edit User": tick or untick roles, "OK". */
async function editUserRoles(page, app, {username, tick = [], untick = []}) {
    const {HostedContextsPage, UserDetailsWindow} = require('../../../pages/UsersManagementPages.js');
    const hosted = new HostedContextsPage(page, {hostedLabel: APP[app.name].hosted});
    await hosted.gotoFromAdministration();
    await hosted.openSettingsWizard(app.contextPath);
    const grid = await hosted.openWizardTab('Users');
    await grid.search({text: username, includeNoRole: true});
    await grid.chooseAction(username, 'Edit User');
    const win = new UserDetailsWindow(page, 'Edit User');
    await win.expectOpen();
    for (const role of tick) await win.roleBox(role).check();
    for (const role of untick) await win.roleBox(role).uncheck();
    await win.pressOk();
    await win.expectClosed();
    await idle(page).catch(() => {});
}

/** Open the accept link and wait for the page's step; returns the step heading and the page's text. */
async function openAccept(page, link) {
    await page.goto(link);
    await page.getByRole('heading', {name: /^STEP \d/}).first().waitFor({timeout: T});
    await idle(page);
    const skip = page.getByRole('button', {name: 'Skip ORCID verification'});
    if (await skip.count()) {
        await skip.click();
        await idle(page);
    }
    return pageState(page);
}

async function pageState(page) {
    const main = page.locator('main');
    const step = page.getByRole('heading', {name: /^STEP \d/});
    return {
        step: (await step.count()) ? flat(await step.first().innerText()) : null,
        main: flat(await main.innerText().catch(() => null), 1500),
        notices: await page.locator('main [role="alert"], main [role="status"], .pkpNotification').evaluateAll((l) => l.filter((n) => n.offsetParent !== null).map((n) => n.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)),
        dialogs: (await page.getByRole('dialog').allInnerTexts().catch(() => [])).map((t) => flat(t, 400)),
        acceptButton: await page.getByRole('button', {name: /^Accept And Continue to/}).isVisible().catch(() => false),
    };
}

/** Press "Accept And Continue to …"; the finalize answer, the page at once and 5 seconds later. */
async function pressAccept(page) {
    const button = page.getByRole('button', {name: /^Accept And Continue to/});
    if (!(await button.isVisible().catch(() => false)) || (await page.getByRole('dialog').count())) return {pressed: false, state: await pageState(page)};
    const label = flat(await button.innerText());
    const [answer] = await Promise.all([
        page.waitForResponse((r) => /\/finalize/.test(r.url()), {timeout: T}).catch(() => null),
        button.click(),
    ]);
    const finalize = answer ? {status: answer.status(), body: answer.status() >= 400 ? flat(await answer.text().catch(() => null)) : undefined} : null;
    await idle(page);
    await page.waitForTimeout(5000);
    return {pressed: true, label, finalize, state: await pageState(page)};
}

/** As the manager: the person's rows in Settings > Users & Roles after a search, and each row's "…" menu. */
async function usersList(page, app, username) {
    await page.goto(usersPath(app));
    await page.getByRole('heading', {name: 'Users & Roles'}).first().waitFor({timeout: T});
    await idle(page);
    const all = page.locator('main table tbody tr');
    await all.first().waitFor({timeout: T});
    const search = page.getByRole('searchbox').or(page.getByLabel(/Enter a user's name/)).first();
    if (await search.count()) {
        await search.fill(username);
        await search.press('Enter');
        await idle(page);
        await page.waitForTimeout(1000);
    }
    const rows = all.filter({hasText: mailOf(username)});
    const out = [];
    for (let i = 0; i < (await rows.count()); i++) {
        const row = rows.nth(i);
        const cells = (await row.locator('td, th').allInnerTexts()).map((c) => c.trim().split(/\n+/).map((x) => x.trim()).filter(Boolean).join(' / '));
        const table = flat(await row.locator('xpath=ancestor::table[1]').evaluate((t) => t.getAttribute('aria-label') || (t.caption && t.caption.innerText) || (document.getElementById(t.getAttribute('aria-labelledby') || '') || {}).innerText || null), 120);
        await row.locator('button').last().click().catch(() => {});
        await page.waitForTimeout(400);
        const menu = (await page.getByRole('menuitem').allInnerTexts().catch(() => [])).map((t) => flat(t, 60));
        await page.keyboard.press('Escape');
        out.push({table, cells, menu});
    }
    return out;
}

/** The public "Editorial Masthead" page, signed out: the lines that hold the person's name. */
async function onMasthead(page, app, name) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/about/editorialMasthead`));
    await idle(page);
    const text = await page.locator('body').innerText();
    return {url: page.url().replace(/^https?:\/\/[^/]+/, ''), lines: text.split('\n').map((l) => l.trim()).filter((l) => l.includes(name))};
}

/** The person's own Profile > "Roles": tick a role offered there and save. */
async function tickOwnRole(page, app, role) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/user/profile`));
    await page.getByRole('tab', {name: 'Roles', exact: true}).or(page.getByRole('link', {name: 'Roles', exact: true})).first().click();
    const form = page.locator('form#rolesForm');
    await form.waitFor({timeout: T});
    await idle(page);
    const box = form.getByRole('checkbox', {name: role, exact: true}).first();
    const before = await box.isChecked();
    await box.check();
    await form.getByRole('button', {name: 'Save'}).click();
    await idle(page);
    return {before, after: await box.isChecked()};
}

/** The stored role rows and invitations of the person (Evidence only). */
function stored(app, username) {
    return {
        roles: sql(app, `select s.setting_value, uug.date_start, uug.date_end, uug.masthead from user_user_groups uug join users u using (user_id) join user_group_settings s on s.user_group_id = uug.user_group_id and s.setting_name = 'name' and s.locale = 'en' where u.username = '${username}' order by uug.user_user_group_id`).split('\n').filter(Boolean),
        invitations: sql(app, `select i.status, i.expiry_date from invitations i join users u on u.user_id = i.user_id where u.username = '${username}' order by i.invitation_id`).split('\n').filter(Boolean),
    };
}

module.exports = {APP, flat, openInvite, sendInvite, invite, acceptLink, editUserRoles, openAccept, pageState, pressAccept, usersList, onMasthead, tickOwnRole, stored};
