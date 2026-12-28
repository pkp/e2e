// Helpers of walk.js beside it. Requiring this file runs nothing. Page objects are required inside
// each function, after forEachApp has set the app's environment (patterns.md "Probe kit").
const {screen, shot, record, signIn, signOut} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const strip = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').slice(0, 240);

/** Sign in on the journal's Login page with "Keep me logged in" ticked or unticked. */
async function signInBox(page, username, {contextPath, remember}) {
    const {LoginPage} = require('../../../pages/LoginPage.js');
    const users = require('../../../data/users.js');
    const lp = new LoginPage(page);
    const open = () => page.goto(`/index.php/${contextPath}/en/login`);
    await open();
    if ((await lp.usernameInput.count()) === 0) {
        await signOut(page);
        await open();
    }
    const shown = await lp.rememberMeCheckbox.isChecked();
    await lp.setRememberMe(remember);
    await lp.signIn(username, users.getPassword(username));
    return {boxAsShown: shown, boxSet: remember, landed: strip(page.url())};
}

/** Open the editorial dashboard and wait for the bell. */
async function openDashboard(page, contextPath) {
    await page.goto(`/index.php/${contextPath}/en/dashboard/editorial`);
    await page.getByRole('button', {name: /^Tasks/}).waitFor({timeout: T});
    await sleep(2500);
    return {url: strip(page.url()), bell: flat(await page.getByRole('button', {name: /^Tasks/}).innerText())};
}

/** Every open window's text, the last on top. */
async function windows(page) {
    const texts = await page.getByRole('dialog', {includeHidden: true}).evaluateAll((els) =>
        els.filter((e) => e.getClientRects().length).map((e) => e.innerText)).catch(() => []);
    return texts.map((t) => flat(t, 500));
}

/** Press the bell and read what it does. */
async function pressBell(page, name, ms = 5000) {
    return watchPress(page, name, () => page.getByRole('button', {name: /^Tasks/}).click({timeout: 10000}), ms);
}

/**
 * Do `fn` and read what it does: the windows shown, any browser alert (answered "OK"), the script
 * errors, and the request's answer.
 */
async function watchPress(page, name, fn, ms = 5000) {
    const seen = [], alerts = [], errors = [];
    const onRes = (r) => { if (/\$\$\$call\$\$\$|%24%24%24call/.test(r.url())) seen.push(r); };
    const onDialog = (d) => { alerts.push(`${d.type()}: ${flat(d.message(), 300)}`); d.accept().catch(() => {}); };
    const onErr = (e) => errors.push(flat(e.message || String(e), 300));
    page.on('response', onRes); page.on('dialog', onDialog); page.on('pageerror', onErr);
    let error = null;
    try {
        await page.bringToFront();
        await fn();
    } catch (e) {
        error = flat(String(e), 300);
    }
    await sleep(ms);
    page.off('response', onRes); page.off('dialog', onDialog); page.off('pageerror', onErr);
    const requests = [];
    for (const r of seen) {
        requests.push({method: r.request().method(), url: strip(r.url()), status: r.status(),
            type: r.headers()['content-type'] || null, body: flat(await r.text().catch(() => null), 300)});
    }
    return {error, url: strip(page.url()), windows: await windows(page), alerts, pageErrors: errors, requests,
        rows: await page.getByRole('dialog', {includeHidden: true}).locator('tr.gridRow').count().catch(() => null),
        snap: await snap(page, name)};
}

/** screen() + PNG under `name`, bounded. */
async function snap(page, name, ms = 12000) {
    let s = null;
    try {
        s = await Promise.race([screen(page), sleep(ms).then(() => null)]);
    } catch (e) {
        s = {error: flat(String(e), 200)};
    }
    if (s) record(name, s);
    await shot(page, name, {viewport: true}).catch(() => {});
    return s ? name : `${name} (PNG only)`;
}

/** The user menu's "Logout" on an editorial page. */
async function logoutFromMenu(page) {
    await page.locator('[data-cy="app-user-nav"] > button').click({timeout: 10000});
    const link = page.locator('[data-cy="app-user-nav"]').getByRole('link', {name: /Log ?out/i});
    const label = flat(await link.innerText());
    await Promise.all([page.waitForURL((u) => !/dashboard/.test(u.pathname), {timeout: T}), link.click()]);
    await page.waitForLoadState('load');
    return {pressed: label, landed: strip(page.url())};
}

/** `admin` presses Administration › "Expire User Sessions" and answers "OK". */
async function expireSessions(page) {
    await signIn(page, 'admin');
    await page.goto('/index.php/index/en/admin');
    await page.waitForLoadState('load');
    const asked = [];
    page.on('dialog', (d) => { asked.push(flat(d.message(), 300)); d.accept().catch(() => {}); });
    await Promise.all([
        page.waitForURL(/\/login/, {timeout: 20000}).catch(() => {}),
        page.getByRole('button', {name: 'Expire User Sessions', exact: true}).click({timeout: 10000}),
    ]);
    await sleep(1000);
    return {asked, landed: strip(page.url())};
}

/** Where a page stands: its address and whether it shows the Login form. */
async function where(page) {
    return {url: strip(page.url()), loginForm: await page.locator('form#login').count().catch(() => null)};
}

/** The Register form filled as a newcomer would and sent (password: the username twice). */
async function registerReader(page, app, {givenName, familyName, username}) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/user/register`));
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
    await Promise.all([page.waitForLoadState('load'), form.locator('button.submit').click()]);
    await page.waitForURL(/\/user\/register/, {timeout: T}).catch(() => {});
    await page.waitForLoadState('load');
    return {url: strip(page.url()), heading: flat(await page.locator('h1').first().innerText().catch(() => null), 120)};
}

module.exports = {sleep, flat, strip, signInBox, openDashboard, windows, pressBell, watchPress, snap, logoutFromMenu,
    expireSessions, where, registerReader};
