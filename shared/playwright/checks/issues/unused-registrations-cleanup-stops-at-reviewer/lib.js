// Helpers of walk.js here (issue report docs/issues/pkp-lib-10143-unused-registrations-cleanup-stops-at-reviewer.md).
// Requiring this file runs nothing. The screen helpers drive what a person uses; setConfig, backdate
// and runTask are what the site's administrator does on the server.
// invite/acceptLink/openAccept/newcomerSteps/accept are copied from ../newcomer-not-signed-in-after-accepting/lib.js,
// register from ../register-no-support-contact-empty-page/lib.js, loginAs from ../author-sign-in-ends-login-as/lib.js,
// merge and addDiscussion from ../merge-fails-for-discussion-opener/lib.js, the scheduler from ../open-access-email-sent-twice/lib.js.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {idle, sql} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** Per app, on PKP's default test dataset: the role offered, and a submission in (external) review. */
const CASES = {
    ojs: {role: 'Copyeditor', submission: 12, manager: 'Journal manager', discussion: {id: 2, menuKey: 'workflow_3_2', panelTitle: 'Review Tasks & Discussions', participant: 'dbuskins'}},
    omp: {role: 'Copyeditor', submission: 2, manager: 'Press manager', discussion: {id: 6, menuKey: 'workflow_2_7', panelTitle: 'Review Tasks & Discussions', participant: 'dbuskins'}},
    ops: {role: 'Moderator', submission: null, manager: 'Preprint Server manager', discussion: {id: 1, menuKey: 'workflow_5', panelTitle: 'Production Tasks & Discussions', participant: 'sberardo'}},
};

const configPath = (app) => path.resolve(app.root, path.basename(app.configFile));

/** Set `key = value` in the fleet's config.inc.php (each reset writes the file afresh). Returns the line. */
function setConfig(app, key, value) {
    const file = configPath(app);
    const re = new RegExp(`^${key}\\s*=.*$`, 'm');
    const text = fs.readFileSync(file, 'utf8');
    if (!re.test(text)) throw new Error(`${key} not in ${file}`);
    fs.writeFileSync(file, text.replace(re, `${key} = ${value}`));
    return fs.readFileSync(file, 'utf8').match(re)[0];
}

/** The 30 days gone by: the accounts' registration date set back. */
function backdate(app, usernames) {
    const list = usernames.map((u) => `'${u}'`).join(', ');
    sql(app, `UPDATE users SET date_registered = date_registered - INTERVAL '30 days' WHERE username IN (${list})`);
    return accounts(app, usernames);
}

/** username -> what the account holds (roles, review assignments), or null when it is gone. */
function accounts(app, usernames) {
    const out = {};
    for (const u of usernames) {
        const row = sql(app, `SELECT u.user_id, u.disabled, u.date_registered::date, u.date_validated, u.date_last_login,
            (SELECT count(*) FROM user_user_groups g WHERE g.user_id = u.user_id),
            (SELECT count(*) FROM review_assignments r WHERE r.reviewer_id = u.user_id)
            FROM users u WHERE u.username = '${u}'`);
        if (!row) { out[u] = null; continue; }
        const [id, disabled, registered, validated, lastLogin, roles, reviews] = row.split('|');
        out[u] = {id, disabled, registered, validated: validated || null, lastLogin: lastLogin || null, roles, reviews};
    }
    return out;
}

/** `scheduler.php test --name=<class>` in the app's root, as an administrator runs a task now. */
function runTask(app, cls) {
    try {
        const out = execFileSync('php', ['lib/pkp/tools/scheduler.php', 'test', `--name=${cls}`], {
            cwd: app.root, env: {...process.env, PKP_CONFIG_FILE: app.configFile}, encoding: 'utf8', timeout: 300_000, stdio: ['ignore', 'pipe', 'pipe'],
        });
        return {status: 0, out};
    } catch (e) {
        return {status: e.status, out: `${e.stdout || ''}${e.stderr || ''}`};
    }
}

/** The newest execution log of the task (Administration's "View Scheduled Task Logs" files). */
function lastTaskLog(app, short) {
    const m = fs.readFileSync(configPath(app), 'utf8').match(/^files_dir\s*=\s*(.+)$/m);
    const dir = path.join(m[1].trim().replace(/^"|"$/g, ''), 'scheduledTaskLogs');
    try {
        const files = fs.readdirSync(dir).filter((f) => f.includes(short)).map((f) => path.join(dir, f));
        files.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
        return files.length ? {file: path.basename(files[0]), text: fs.readFileSync(files[0], 'utf8')} : null;
    } catch {
        return null;
    }
}

const today = () => new Intl.DateTimeFormat('en-CA', {year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date());

/** As a manager: Settings > Users & Roles > "Invite to a role", a newcomer, one role; the sent window's text. */
async function invite(page, app, {email, givenName, familyName, role}) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/management/settings/access`));
    await page.getByRole('heading', {name: 'Users & Roles'}).first().waitFor({timeout: T});
    await idle(page);
    await page.getByRole('button', {name: 'Invite to a role'}).click();
    await page.getByLabel(/Search for a user by email address/).fill(email);
    await page.getByRole('button', {name: 'Search User', exact: true}).click();
    const newRow = page.getByRole('row').filter({has: page.getByLabel(/^Select a new role/)}).last();
    await newRow.waitFor({timeout: T});
    await idle(page);
    await page.getByLabel(/^Given Name/).first().fill(givenName);
    await page.getByLabel(/^Family Name/).first().fill(familyName);
    await newRow.getByLabel(/^Select a new role/).selectOption({label: role});
    await newRow.getByRole('textbox').fill(today());
    await newRow.getByRole('combobox').last().selectOption({label: 'Appear on the masthead'});
    await page.getByRole('button', {name: 'Save And Continue'}).click();
    await page.locator('input[name="subject"]').waitFor({timeout: T});
    await page.locator('.composer__loadingTemplateMask').waitFor({state: 'detached', timeout: T}).catch(() => {});
    await page.getByRole('button', {name: 'Invite user to the role'}).click();
    const sent = page.getByRole('dialog').filter({hasText: 'Invitation Sent'});
    await sent.waitFor({timeout: T});
    const text = flat(await sent.innerText());
    await sent.getByRole('button', {name: 'View All Users'}).click();
    await idle(page);
    return text;
}

/** The accept link of the newest invitation email to `email` whose link points at this install. */
async function acceptLink(app, email, since) {
    const origin = new URL(app.baseURL).origin;
    const deadline = Date.now() + 30_000;
    while (Date.now() < deadline) {
        const result = await app.mail._search({to: email, since});
        for (const m of result.messages || []) {
            const full = await app.mail.fullMessage(m.ID);
            const found = (full.HTML || '').match(/href=['"]([^'"]*\/invitation\/accept\?[^'"]+)['"]/i);
            const link = found ? found[1].replace(/&amp;/g, '&') : null;
            if (link && link.startsWith(origin)) return link;
        }
        await sleep(500);
    }
    throw new Error(`no invitation email to ${email}`);
}

/** The newcomer, signed out: the emailed link, the account's username, password and country, "Accept And Continue to …". */
async function acceptAsNewcomer(page, link, {username, country = 'Canada'}) {
    await page.goto(link);
    await page.getByRole('heading', {name: /^STEP \d/}).first().waitFor({timeout: T});
    await idle(page);
    const skip = page.getByRole('button', {name: 'Skip ORCID verification'});
    if (await skip.count()) { await skip.click(); await idle(page); }
    await page.getByLabel(/^Username/).fill(username);
    await page.getByLabel(/^Password/).fill(username + username);
    await page.getByRole('checkbox').first().check();
    await page.getByRole('button', {name: 'Save and continue'}).click();
    await page.getByRole('heading', {name: /Enter details/}).waitFor({timeout: T});
    await idle(page);
    await page.getByLabel(/^Country/).first().selectOption({label: country});
    await page.getByRole('button', {name: 'Save and continue'}).click();
    await page.getByRole('heading', {name: /Review & create account/}).waitFor({timeout: T});
    await idle(page);
    await page.getByRole('button', {name: /^Accept And Continue to/}).click();
    const dialog = page.getByRole('dialog').filter({hasText: /assigned a new role/});
    await dialog.waitFor({timeout: T});
    return flat(await dialog.innerText());
}

/** The submission's review stage: "Add Reviewer" > "Create New Reviewer", the boxes, "Add Reviewer". */
async function createReviewer(page, app, id, {givenName, familyName, email, username}) {
    const {ReviewerRequestWindow, waitForRequestEditors} = require('../../../pages/ReviewerSuggestionPages.js');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    await page.getByRole('heading', {name: /^Workflow:/}).first().waitFor({timeout: 60_000});
    await idle(page);
    await page.locator('[data-cy="reviewer-manager"]').getByRole('button', {name: 'Add Reviewer', exact: true}).click();
    await page.locator('.listPanel--selectReviewer input.pkpSearch__input').first().waitFor({timeout: T});
    await waitForRequestEditors(page);
    await idle(page);
    await page.locator('a:visible, button:visible').filter({hasText: /^\s*Create New Reviewer\s*$/}).first().click();
    const win = new ReviewerRequestWindow(page);
    await win.createHeading().waitFor({timeout: T});
    await win.expectOpen();
    await win.createGivenName().fill(givenName);
    await win.createFamilyName().fill(familyName);
    await win.username().fill(username);
    await win.createEmail().fill(email);
    const resp = await win.submit();
    await sleep(2500);
    await idle(page);
    const rows = (await page.locator('[data-cy="reviewer-manager"]').getByRole('row').allInnerTexts()).map((t) => flat(t, 160));
    return {status: resp.status(), windowsOpen: await ReviewerRequestWindow.all(page).count(), row: rows.find((r) => r.includes(familyName)) || null};
}

/** Signed out: the context's "Register" page, filled as a newcomer would; where it lands. */
async function register(page, app, {givenName, familyName, username}) {
    await page.goto(app.url(`/index.php/${app.contextPath}/user/register`));
    const form = page.locator('form#register');
    await form.waitFor({state: 'visible', timeout: T});
    for (const [name, value] of Object.entries({
        givenName, familyName, affiliation: 'None', email: `${username}@mailinator.com`, username, password: username + username, password2: username + username,
    })) await form.locator(`input[name="${name}"]`).fill(value);
    await form.locator('select[name="country"]').selectOption({label: 'Canada'});
    const consent = form.locator('input[name="privacyConsent"]');
    if (await consent.count()) await consent.check();
    const [resp] = await Promise.all([
        page.waitForResponse((r) => r.request().method() === 'POST' && /\/user\/register/.test(r.url()), {timeout: 60_000}),
        form.locator('button.submit').click(),
    ]);
    await page.waitForLoadState('load');
    return {status: resp.status(), heading: flat(await page.locator('h1').first().innerText({timeout: 5000}).catch(() => null), 200)};
}

/** Settings > Users & Roles > "Users", searched for `phrase`: the rows shown, as text. */
async function usersFound(page, app, phrase) {
    const {UsersListPage} = require('../../../pages/UsersManagementPages.js');
    const list = new UsersListPage(page, app.contextPath);
    await list.goto();
    await list.search(phrase);
    await idle(page);
    await sleep(1000);
    return (await list.rows().allInnerTexts()).map((t) => flat(t, 200));
}

/** The same list, a person's row "…" > "Disable User", "OK". */
async function disableUser(page, app, {phrase, email, fullName}) {
    const {UsersListPage, DisableUserWindow} = require('../../../pages/UsersManagementPages.js');
    const list = new UsersListPage(page, app.contextPath);
    await list.goto();
    await list.search(phrase);
    const row = list.row(email).first();
    await row.waitFor({state: 'visible', timeout: T});
    await list.chooseAction(row, 'Disable User');
    const win = new DisableUserWindow(page, `Disable ${fullName}`);
    await win.expectOpen();
    await win.ok();
    await idle(page);
}

/** The username and password in the newest "account made for you" email to `email` (from this install's step). */
async function mailedPassword(app, email, since) {
    const deadline = Date.now() + 30_000;
    while (Date.now() < deadline) {
        const result = await app.mail._search({to: email, since});
        for (const m of result.messages || []) {
            const full = await app.mail.fullMessage(m.ID);
            const found = (full.Text || '').match(/Password:\s*(\S+)/i);
            if (found) return {subject: full.Subject, password: found[1]};
        }
        await sleep(500);
    }
    throw new Error(`no password email to ${email}`);
}

/** The context's Login page with this username and password, "Login"; where it lands. */
async function login(page, app, username, password) {
    await page.goto(app.url(`/index.php/${app.contextPath}/login`));
    await page.locator('input#username').fill(username);
    await page.locator('input#password').fill(password);
    await Promise.all([page.waitForLoadState('load'), page.locator('form#login button[type="submit"]').click()]);
    await page.waitForURL((u) => !/\/login\/signIn/.test(u.pathname), {timeout: T}).catch(() => {});
    return new URL(page.url()).pathname;
}

/** Users & Roles: the row "…" > "Merge user"; the window's row of `into` > "Merge into this User" > "OK". */
async function merge(page, app, {phrase, email, intoSearch, intoEmail}) {
    const {UsersListPage, MergeUserWindow} = require('../../../pages/UsersManagementPages.js');
    const list = new UsersListPage(page, app.contextPath);
    await list.goto();
    await list.search(phrase);
    await idle(page);
    await list.chooseAction(list.row(email), 'Merge user');
    const win = new MergeUserWindow(page);
    await win.expectOpen();
    await win.grid.search({text: intoSearch});
    await win.mergeInto(intoEmail);
    const r = await win.confirm();
    await sleep(2000);
    await idle(page).catch(() => {});
    return r.status();
}

/** Users & Roles: the row "…" > "Login As" > "OK"; where it lands. */
async function loginAs(page, app, {phrase, email}) {
    const {UsersListPage} = require('../../../pages/UsersManagementPages.js');
    const list = new UsersListPage(page, app.contextPath);
    await list.goto();
    await list.search(phrase);
    await idle(page);
    await list.chooseAction(list.row(email), 'Login As');
    const dialog = page.getByRole('dialog').filter({hasText: 'Log in as this user?'});
    await dialog.waitFor({timeout: T});
    await dialog.getByRole('button', {name: 'OK', exact: true}).click();
    await page.waitForURL((u) => !u.pathname.includes('/management/settings/access') && !u.pathname.includes('signInAsUser'), {timeout: T, waitUntil: 'commit'});
    await idle(page);
    return new URL(page.url()).pathname;
}

/** `main` only: the submission's "Tasks & Discussions" panel, "Add": name, one participant, message, "Save". */
async function addDiscussion(page, app, {id, menuKey, panelTitle, participant}, {name, message}) {
    const {TasksDiscussionsPanel} = require('../../../pages/TasksDiscussionsPages.js');
    const panel = new TasksDiscussionsPanel(page, app.contextPath, {title: panelTitle});
    await panel.gotoEditorial(id, menuKey);
    await idle(page);
    const win = await panel.openAdd();
    await win.nameField().fill(name);
    await win.tick(participant);
    await win.typeMessage(message);
    const answer = await win.saveAndAnswer();
    await win.root.waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await idle(page);
    return answer.status();
}

module.exports = {T, flat, CASES, setConfig, backdate, accounts, runTask, lastTaskLog, invite, acceptLink, acceptAsNewcomer, createReviewer, register, usersFound, disableUser, mailedPassword, login, merge, loginAs, addDiscussion};
