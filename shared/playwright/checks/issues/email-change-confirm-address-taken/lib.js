// Helpers of walk.js (issue report docs/issues/U03-A30-email-change-confirm-address-taken-blank-page.md).
// Requiring this file runs nothing. Page objects are required inside each function, after
// forEachApp has set the app's environment. `register` follows the helper of the same name in
// ../activation-pages-no-heading/lib.js, `readChangeMail` the one in
// ../site-profile-email-change-signs-off-array/lib.js.
const {idle, screen, shot, record, sql, serverLog} = require('../../../probe');

const SUBJECT = 'Confirm account contact email change request';
const T = 60_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => (u == null ? u : String(u).replace(/^https?:\/\/[^/]+/, '').replace(/key=[^&]+/, 'key=…'));

/** The journal's Profile page on "Contact", as the screen shows it, page notices included. */
async function openContact(page, app) {
    const {ProfilePage} = require('../../../pages/ProfilePage.js');
    const profile = new ProfilePage(page, app.contextPath);
    await page.goto(app.url(`/index.php/${app.contextPath}/en/user/profile/contact`));
    await profile.expectOpen('contact');
    return {profile, state: await contactState(page, profile)};
}

async function contactState(page, profile) {
    await idle(page).catch(() => {});
    const s = await screen(page);
    return {
        url: rel(page.url()),
        email: await profile.email().inputValue({timeout: 5000}).catch(() => null),
        readOnly: await profile.email().evaluate((i) => i.readOnly).catch(() => null),
        pendingNotice: flat(await profile.pendingEmailNotice().innerText({timeout: 2000}).catch(() => null)),
        cancel: await profile.cancelPendingEmailButton().count(),
        emailLabel: flat(await profile.emailLabel().innerText({timeout: 2000}).catch(() => null)),
        notices: s.notices,
    };
}

/** "Contact" › "Email" typed, "Save"; the tab afterwards. */
async function requestChange(page, app, newEmail, {wait = T} = {}) {
    const {profile} = await openContact(page, app);
    if (!(await profile.country().inputValue())) await profile.country().selectOption({label: 'Canada'});
    await profile.email().fill(newEmail);
    await profile.save();
    await profile.pendingEmailNotice().waitFor({state: 'visible', timeout: wait}).catch(() => {});
    return contactState(page, profile);
}

/** The Register form filled as a visitor would (password the username twice) and sent. */
async function register(page, app, {givenName, familyName, username, email}) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/user/register`));
    const form = page.locator('form').filter({has: page.locator('input[name="username"]')}).first();
    await form.waitFor({state: 'visible', timeout: T});
    const fill = (name, v) => form.locator(`input[name="${name}"]`).fill(v);
    await fill('givenName', givenName);
    await fill('familyName', familyName);
    await fill('affiliation', 'PKP');
    await form.locator('select[name="country"]').selectOption({label: 'Canada'});
    await fill('email', email);
    await fill('username', username);
    await fill('password', username + username);
    await fill('password2', username + username);
    const consent = form.locator('input[name="privacyConsent"]');
    if (await consent.count()) await consent.check({force: true});
    const [resp] = await Promise.all([
        page.waitForResponse((r) => r.request().method() === 'POST' && /\/user\/register/.test(r.url()), {timeout: T}),
        form.locator('button[type="submit"]').first().click(),
    ]);
    await page.waitForLoadState('load');
    return {
        status: resp.status(),
        url: rel(page.url()),
        heading: flat(await page.locator('h1').first().innerText({timeout: 5000}).catch(() => null)),
        errors: await page.locator('#formErrors li').allInnerTexts().catch(() => []),
    };
}

/** The change message to `to` naming `newEmail`: its words and its two links. */
async function readChangeMail(app, {to, newEmail, since}) {
    const m = await app.fleetMail.find({to, subject: SUBJECT, contains: newEmail, since, timeoutMs: T});
    const full = await app.fleetMail.fullMessage(m.ID).catch(() => app.mail.fullMessage(m.ID));
    const links = [...String(full.HTML || '').matchAll(/<a[^>]*href=['"]([^'"]+)['"][^>]*>([\s\S]*?)<\/a>/gi)]
        .map((x) => ({href: x[1].replace(/&amp;/g, '&'), text: flat(x[2].replace(/<[^>]+>/g, ''))}));
    const link = (op) => links.find((l) => new RegExp(`/invitation/${op}\\b`).test(l.href));
    return {
        subject: full.Subject,
        text: flat(String(full.Text || '').replace(/key=[^&\s)]+/g, 'key=…'), 1200),
        linkTexts: links.map((l) => l.text),
        confirm: (link('accept') || {}).href,
        reject: (link('decline') || {}).href,
    };
}

/** Open an emailed link: every main-frame answer, and what the browser then shows. */
async function follow(page, app, url, label) {
    const chain = [];
    const onResponse = (r) => {
        try {
            if (r.request().resourceType() === 'document' && r.frame() === page.mainFrame()) chain.push(`${r.status()} ${rel(r.url())}`);
        } catch { /* frame gone */ }
    };
    page.on('response', onResponse);
    const log = serverLog(app);
    const from = log.mark();
    const error = await page.goto(url).then(() => null, (e) => flat(e.message, 200));
    await page.locator('#profileTabs form, form#login, h1').first().waitFor({timeout: 10_000}).catch(() => {});
    await idle(page).catch(() => {});
    await sleep(500);
    page.off('response', onResponse);
    const s = await screen(page).catch((e) => ({error: flat(e.message)}));
    record(label, s);
    await shot(page, label).catch(() => {});
    return {
        chain, error, url: rel(page.url()), title: await page.title().catch(() => null),
        bodyText: flat(await page.locator('body').innerText().catch(() => null), 400),
        login: await page.locator('form#login').count(),
        notices: s.notices,
        serverLog: log.since(from).map((l) => String(l).slice(0, 700)),
    };
}

const userEmail = (app, username) => sql(app, `select email from users where username = '${username}'`);
const requests = (app, username) => sql(app, `select status from invitations where type = 'changeProfileEmail' and user_id = (select user_id from users where username = '${username}') order by invitation_id`);

module.exports = {SUBJECT, flat, rel, openContact, contactState, requestChange, register, readChangeMail, follow, userEmail, requests};
