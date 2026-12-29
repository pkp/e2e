// Helpers of walk.js (issue report docs/issues/U02-A6-register-mail-down-says-email-sent.md).
// Requiring this file runs nothing. validationServer(), register(), tryLogin(), enableUser() and
// mailFor() are copied from ../register-no-support-contact-empty-page/lib.js.
const fs = require('fs');
const path = require('path');
const http = require('http');
const net = require('net');
const {spawn} = require('child_process');
const {idle, outFile, sql} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 3000) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const REPO_ROOT = path.resolve(__dirname, '../../../../..');

function answers(url) {
    return new Promise((resolve) => {
        const req = http.get(url, (res) => {
            res.resume();
            resolve(res.statusCode);
        });
        req.on('error', () => resolve(0));
        req.setTimeout(5000, () => {
            req.destroy();
            resolve(0);
        });
    });
}

/**
 * Serve the fleet's install (its database, files and code) on `port` under a copy of its
 * config.inc.php with base_url on that port, a session cookie of its own and the `[email]` keys of
 * `email` ({require_validation: 'On', smtp_port: 1}); a key the file holds commented out is
 * written in. The fleet's own file is never edited. Returns {url, config, mark(), since(m), stop()}.
 */
async function validationServer(app, {port, name, email}) {
    const url = `http://127.0.0.1:${port}`;
    let text = fs
        .readFileSync(path.resolve(REPO_ROOT, app.configFile), 'utf8')
        .replace(/^base_url\s*=.*$/m, `base_url = "${url}"`)
        .replace(/^session_cookie_name\s*=\s*(\S+)\s*$/m, (m, v) => `session_cookie_name = ${v.replace(/"/g, '')}V${port}`);
    for (const [k, v] of Object.entries(email)) {
        text = text.replace(new RegExp(`^${k}\\s*=.*\\n`, 'm'), '').replace(/^\[email\]\s*$/m, (m) => `${m.trim()}\n${k} = ${v}`);
        if (!new RegExp(`^${k} = `, 'm').test(text)) throw new Error(`${k} not written to the config`);
    }
    const config = outFile(`config-${name}.inc.php`);
    fs.writeFileSync(config, text);
    const log = outFile(`server-${name}.log`);
    if (await answers(`${url}/index.php/index`)) throw new Error(`port ${port} is taken`);
    const fd = fs.openSync(log, 'a');
    const root = path.resolve(REPO_ROOT, app.root);
    const child = spawn('php', ['-d', 'max_execution_time=120', '-S', `127.0.0.1:${port}`, '-t', root], {
        cwd: root,
        env: {...process.env, PKP_CONFIG_FILE: config},
        stdio: ['ignore', fd, fd],
    });
    for (let i = 0; i < 60 && !(await answers(`${url}/index.php/index`)); i++) await sleep(500);
    return {
        url,
        config,
        mark: () => fs.statSync(log).size,
        since: (from) =>
            fs
                .readFileSync(log, 'utf8')
                .slice(from)
                .split('\n')
                .filter((l) => /error|exception|warning|could not be established|expected response|authenticate|connection to|could not be started|\[5\d\d\]/i.test(l))
                .map((l) => flat(l, 600)),
        stop: async () => {
            child.kill('SIGTERM');
            await sleep(500);
        },
    };
}

/**
 * A mail server on a free local port that refuses one thing and says so: the login ('AUTH', 535),
 * the sender ('MAIL', 550) or the recipient ('RCPT', 550). Returns {port, talk (its lines), stop()}.
 */
async function refusingMailServer(refuse) {
    const talk = [];
    const server = net.createServer((socket) => {
        const say = (line) => {
            talk.push(`S: ${line.replace(/\r\n/g, ' / ')}`);
            socket.write(`${line}\r\n`);
        };
        let buffer = '';
        socket.on('error', () => {});
        say('220 refusing.test ESMTP');
        socket.on('data', (chunk) => {
            buffer += chunk;
            let end;
            while ((end = buffer.indexOf('\r\n')) >= 0) {
                const line = buffer.slice(0, end);
                buffer = buffer.slice(end + 2);
                const verb = line.slice(0, 4).toUpperCase();
                talk.push(`C: ${verb === 'AUTH' ? 'AUTH …' : line}`);
                if (verb === 'EHLO') say(refuse === 'AUTH' ? '250-refusing.test\r\n250 AUTH PLAIN' : '250 refusing.test');
                else if (verb === refuse) say(refuse === 'AUTH' ? '535 5.7.8 Authentication credentials invalid' : '550 5.7.1 Refused by policy');
                else if (verb === 'QUIT') {
                    say('221 Bye');
                    socket.end();
                } else say('250 OK');
            }
        });
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    return {port: server.address().port, talk, stop: () => new Promise((resolve) => server.close(resolve))};
}

/**
 * The Register form at `/index.php/<contextPath>/user/register`, filled as a newcomer would
 * (email <username>@mailinator.com, password the username twice) and sent. Returns the POST's
 * status, where it landed, the page title, heading, body text, the form's errors and what the
 * form still holds when it is shown again.
 */
async function register(page, contextPath, {givenName, familyName, username}) {
    await page.goto(`/index.php/${contextPath}/user/register`);
    const form = page.locator('form#register');
    await form.waitFor({state: 'visible', timeout: T});
    await form.locator('input[name="givenName"]').fill(givenName);
    await form.locator('input[name="familyName"]').fill(familyName);
    await form.locator('input[name="affiliation"]').fill(familyName);
    await form.locator('select[name="country"]').selectOption({label: 'Canada'});
    await form.locator('input[name="email"]').fill(`${username}@mailinator.com`);
    await form.locator('input[name="username"]').fill(username);
    await form.locator('input[name="password"]').fill(username + username);
    await form.locator('input[name="password2"]').fill(username + username);
    const consent = form.locator('input[name="privacyConsent"]');
    if (await consent.count()) await consent.check();
    const [resp] = await Promise.all([
        page.waitForResponse((r) => r.request().method() === 'POST' && /\/user\/register/.test(r.url()), {timeout: 60_000}),
        form.locator('button.submit').click(),
    ]);
    await page.waitForLoadState('load');
    const again = (await form.count()) > 0;
    return {
        status: resp.status(),
        url: page.url().replace(/^https?:\/\/[^/]+/, ''),
        title: await page.title(),
        heading: flat(await page.locator('h1').first().innerText({timeout: 2000}).catch(() => null), 200),
        main: flat(await page.locator('main, .pkp_structure_main').first().innerText({timeout: 2000}).catch(() => ''), again ? 300 : 700),
        errors: await page.locator('#formErrors li').allInnerTexts().catch(() => []),
        formAgain: again && {
            givenName: await form.locator('input[name="givenName"]').inputValue(),
            email: await form.locator('input[name="email"]').inputValue(),
            username: await form.locator('input[name="username"]').inputValue(),
        },
    };
}

/** The context's Login page: type the username and its password, press "Login"; what it shows. */
async function tryLogin(page, contextPath, username) {
    await page.goto(`/index.php/${contextPath}/login`);
    await page.locator('input#username').fill(username);
    await page.locator('input#password').fill(username + username);
    await Promise.all([page.waitForLoadState('load'), page.locator('form#login button[type="submit"]').click()]);
    await page.waitForURL((u) => !/\/login\/signIn/.test(u.pathname), {timeout: T}).catch(() => {});
    await idle(page).catch(() => {});
    const onLogin = (await page.locator('form#login').count()) > 0;
    return {
        signedIn: !onLogin,
        url: page.url().replace(/^https?:\/\/[^/]+/, ''),
        message: flat(await page.locator('form#login .pkp_form_error, .pkp_form_error').first().innerText({timeout: 2000}).catch(() => null), 600),
    };
}

/** "Forgot your password?" on the context's Login page, sent with `email`: what the page shows. */
async function forgotPassword(page, contextPath, email) {
    await page.goto(`/index.php/${contextPath}/login`);
    await page.getByRole('link', {name: 'Forgot your password?'}).click();
    const form = page.locator('form#lostPasswordForm');
    await form.waitFor({state: 'visible', timeout: T});
    await form.locator('input[name="email"]').fill(email);
    await Promise.all([
        page.waitForResponse((r) => r.request().method() === 'POST', {timeout: 60_000}),
        form.locator('button[type="submit"]').click(),
    ]);
    await page.waitForLoadState('load');
    return flat(await page.locator('main, .pkp_structure_main').first().innerText({timeout: 5000}).catch(() => ''), 700);
}

/**
 * Settings › Users & Roles › "Users" of `contextPath`: search `username`; the rows found, and when
 * `fullName` is given and the row is there, its "…" menu, "Enable User", "OK".
 */
async function findAndEnable(page, contextPath, {username, fullName}) {
    const {UsersListPage, DisableUserWindow} = require('../../../pages/UsersManagementPages.js');
    const list = new UsersListPage(page, contextPath);
    await list.goto();
    await list.search(username);
    await sleep(1500);
    const rows = (await list.rows().allInnerTexts()).map((t) => flat(t, 200));
    const row = list.row(`${username}@mailinator.com`);
    if (!fullName || !(await row.count())) return {rows};
    const labels = await list.menuLabels(row.first());
    await list.chooseAction(row.first(), 'Enable User');
    const win = new DisableUserWindow(page, `Enable ${fullName}`);
    await win.expectOpen();
    await win.ok();
    return {rows, labels, enabled: true};
}

/**
 * As admin: Administration › "Hosted Journals" (Presses, Servers) › the context's arrow › "Settings
 * wizard" › "Users" › "Search" `username`, first as the form stands, then with "Include users with no
 * roles in this journal." ticked; the row's actions; "Enable", "OK". From
 * ../accept-invitation-role-already-held/lib.js (editUserRoles).
 */
async function enableInWizard(page, app, username) {
    const {HostedContextsPage} = require('../../../pages/UsersManagementPages.js');
    const hosted = new HostedContextsPage(page, {hostedLabel: {ojs: 'Hosted Journals', omp: 'Hosted Presses', ops: 'Hosted Servers'}[app.name]});
    await hosted.gotoFromAdministration();
    await hosted.openSettingsWizard(app.contextPath);
    const grid = await hosted.openWizardTab('Users');
    const out = {};
    await grid.search({text: username});
    out.foundUnticked = await grid.row(username).count();
    await grid.search({text: username, includeNoRole: true});
    out.box = flat(await grid.filterForm.innerText(), 300);
    out.foundTicked = await grid.row(username).count();
    if (!out.foundTicked) return out;
    out.row = await grid.rowCells(username);
    out.actions = await grid.actionLabels(username);
    await grid.chooseAction(username, 'Enable');
    const form = page.locator('form#userDisableForm').last();
    await form.waitFor({state: 'visible', timeout: T});
    await form.getByRole('button', {name: 'OK', exact: true}).click();
    await form.waitFor({state: 'detached', timeout: T});
    await idle(page).catch(() => {});
    out.enabled = true;
    return out;
}

/**
 * As a manager: Users & Roles › "Invite to a role" › the address › `role`, from today › "Save And
 * Continue" › "Invite user to the role". From ../author-editor-editorial-view-refused/lib.js.
 */
async function inviteToRole(page, contextPath, {email, role}) {
    await page.goto(`/index.php/${contextPath}/en/management/settings/access`);
    await page.getByRole('heading', {name: 'Users & Roles'}).first().waitFor({timeout: T});
    await idle(page);
    await page.getByRole('button', {name: 'Invite to a role'}).click();
    await page.getByLabel(/Search for a user by email address/).fill(email);
    await page.getByRole('button', {name: 'Search User', exact: true}).click();
    const row = page.getByRole('row').filter({has: page.locator('select[name="userGroupId"], select[id*="userGroupId"]')}).first();
    await row.waitFor({timeout: T});
    await idle(page);
    const details = flat(await page.locator('main').innerText(), 500);
    await row.locator('select').first().selectOption({label: role});
    await row.locator('input').first().fill(new Date().toISOString().slice(0, 10));
    if ((await row.locator('select').count()) > 1) await row.locator('select').last().selectOption({label: 'Appear on the masthead'});
    await page.getByRole('button', {name: 'Save And Continue'}).click();
    await page.locator('input[name="subject"]').waitFor({timeout: T});
    await page.locator('.composer__loadingTemplateMask').waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page);
    await page.getByRole('button', {name: 'Invite user to the role'}).click();
    const sent = page.getByRole('dialog').filter({hasText: 'Invitation Sent'});
    await sent.waitFor({timeout: T});
    return {details, sent: flat(await sent.innerText(), 300)};
}

/**
 * The invitation's link, signed out, through the steps a person without an account gets (it does not
 * find the locked one): username and password, name and country, "Accept And Continue to …". Returns
 * what the page says at each step; stops where it is refused. From
 * ../unused-registrations-cleanup-stops-at-reviewer/lib.js (acceptAsNewcomer).
 */
async function acceptAsNewcomer(page, link, {username, givenName, familyName}) {
    const out = {answers: []};
    page.on('response', async (r) => {
        if (r.request().method() !== 'GET' && /\/invitations\//.test(r.url())) {
            out.answers.push(`${r.status()} ${r.url().replace(/^.*\/api/, '')}${r.status() >= 400 ? ` ${flat(await r.text().catch(() => ''), 300)}` : ''}`);
        }
    });
    const heading = () => page.getByRole('heading', {name: /^STEP \d/}).first();
    const say = async (key) => {
        out[key] = flat(await heading().innerText({timeout: 3000}).catch(() => null), 120);
        out[`${key} errors`] = (await page.locator('.pkpFormField__error, [role="alert"]').allInnerTexts()).map((t) => flat(t, 200)).filter(Boolean);
    };
    await page.goto(link);
    await heading().waitFor({timeout: T});
    await idle(page);
    const skip = page.getByRole('button', {name: 'Skip ORCID verification'});
    if (await skip.count()) {
        await skip.click();
        await idle(page);
    }
    await say('1');
    try {
        await page.getByLabel(/^Username/).fill(username);
        await page.getByLabel(/^Password/).fill(username + username);
        await page.getByRole('checkbox').first().check();
        await page.getByRole('button', {name: 'Save and continue'}).click();
        await page.getByRole('heading', {name: /Enter details/}).waitFor({timeout: 15_000});
        await idle(page);
        await say('2');
        await page.getByLabel(/^Given Name/).first().fill(givenName);
        await page.getByLabel(/^Family Name/).first().fill(familyName);
        await page.getByLabel(/^Country/).first().selectOption({label: 'Canada'});
        await page.getByRole('button', {name: 'Save and continue'}).click();
        await page.getByRole('heading', {name: /Review & create account/}).waitFor({timeout: 15_000});
        await idle(page);
        await say('3');
        await page.getByRole('button', {name: /^Accept And Continue to/}).click();
        await sleep(6000);
    } catch (e) {
        out.stopped = flat(e.message, 200);
    }
    await say('end');
    out.dialogs = (await page.getByRole('dialog').allInnerTexts()).map((t) => flat(t, 300));
    return out;
}

/**
 * The newest message to `to` since `since` that this server sent (its links are on `url`; the apps
 * share one mailbox and the walk's addresses): subject, sender and link, or null after `wait` ms.
 */
async function mailFor(app, url, to, since, wait = 8_000) {
    try {
        const m = await app.mail.fullMessage((await app.mail.find({to, contains: url.replace(/^https?:\/\//, ''), since, timeoutMs: wait})).ID);
        const link = ((m.HTML || '').match(/href=['"]([^'"]*(?:activateUser|invitation\/accept)[^'"]*)['"]/) || [])[1];
        return {subject: m.Subject, from: m.From && `${m.From.Name} <${m.From.Address}>`, link: link && link.replace(/&amp;/g, '&')};
    } catch (e) {
        return /no message to/.test(e.message) ? null : {error: flat(e.message, 200)};
    }
}

/** The account's row, the notices stored for it and its pending invitations (read only). */
function account(app, username) {
    const row = sql(app, `SELECT user_id, disabled, disabled_reason, date_validated FROM users WHERE username = '${username}'`);
    if (!row) return 'no such account';
    const id = row.split('|')[0];
    return {
        row,
        notifications: sql(app, `SELECT count(*) FROM notifications WHERE user_id = ${id}`),
        invitations: sql(app, `SELECT status FROM invitations WHERE user_id = ${id}`),
    };
}

module.exports = {T, sleep, flat, validationServer, refusingMailServer, register, tryLogin, forgotPassword, findAndEnable, enableInWizard, inviteToRole, acceptAsNewcomer, mailFor, account};
