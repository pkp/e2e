// Helpers of k2.js (U03 on stable-3_5_0, claim check K2), grown from main's U03/SW1/lib.js and sw1-more.js.
// Requiring this file runs nothing. Reads only: no assertions.
const {launch, screen, shot, record, idle} = require('../../../probe');

const SUBJECT = 'Confirm account contact email change request';
const PENDING = 'You have requested a change of your email to';
const FORMS = {
    identity: 'identityForm', contact: 'contactForm', roles: 'rolesForm', publicProfile: 'publicProfileForm',
    changePassword: 'changePasswordForm', notificationSettings: 'notificationSettingsForm', apiSettings: 'apiProfileForm',
};
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mask = (u) => (u || '').replace(/key=[^&]+/, 'key=…');
const rel = (app, u) => mask((u || '').replace(app.baseURL, ''));

/** A browser whose dialogs are answered by `b.mode` and kept in `b.seen`; main-frame answers kept in `b.chain`. */
async function browserFor(app, label) {
    const b = await launch(app);
    Object.assign(b, {label, mode: 'accept', seen: [], chain: [], saves: [], failures: []});
    b.page.on('dialog', async (d) => {
        const answer = d.type() === 'beforeunload' ? 'accept' : b.mode;
        b.seen.push({type: d.type(), message: d.message(), answered: answer});
        await (answer === 'accept' ? d.accept() : d.dismiss()).catch(() => {});
    });
    b.page.on('response', (res) => {
        try {
            if (res.status() >= 500) b.failures.push(`${res.request().method()} ${res.status()} ${rel(app, res.url())}`);
            if (res.request().resourceType() !== 'document' || res.frame() !== b.page.mainFrame()) return;
            b.chain.push(`${res.request().method()} ${res.status()} ${rel(app, res.url())}`);
        } catch { /* frame gone */ }
    });
    b.page.on('request', (r) => {
        if (r.method() === 'POST' && /\/profile-tab\/save-/.test(r.url())) b.saves.push(rel(app, r.url()));
    });
    b.takeChain = () => b.chain.splice(0);
    b.takeFailures = () => b.failures.splice(0);
    b.takeSeen = () => b.seen.splice(0);
    return b;
}

async function snap(page, name, extra) {
    let s;
    try { s = await screen(page); } catch (e) { s = {url: page.url(), error: String(e.message).slice(0, 300), text: {}}; }
    if (extra) s.extra = extra;
    record(name, s);
    await shot(page, name).catch(() => {});
    return s;
}

const box = (page, n) => page.locator(`form#contactForm [name="${n}"]`);
const panel = (page) => page.locator('#profileTabs [role="tabpanel"][aria-hidden="false"]');
const cancelButton = (page) => page.locator('form#contactForm button[name="action"][value="cancelPendingEmail"]');
const tabLink = (page, t) => page.locator(`#profileTabs > ul > li > a[name="${t}"]`);
const selectedTab = (page) => page.locator('#profileTabs > ul > li[aria-selected="true"] > a').getAttribute('name', {timeout: 1000}).catch(() => null);
const toasts = (page) => page.locator('.app__notifications .pkpNotification').allInnerTexts().then((a) => a.map((t) => flat(t, 200))).catch(() => []);

async function waitForm(page, t, timeout = 30000) {
    await page.locator(`form#${FORMS[t]}`).first().waitFor({state: 'visible', timeout});
    await idle(page);
}

async function openTab(app, b, cp, t = 'contact') {
    await b.page.goto(app.url(`/index.php/${cp || 'index'}/user/profile/${t}`));
    await waitForm(b.page, t);
}

/** The Contact tab as the screen shows it now. */
async function contactState(page) {
    const f = page.locator('form#contactForm');
    if (!(await f.isVisible().catch(() => false))) return {contactShown: false};
    const notice = f.getByText(PENDING);
    return {
        contactShown: true,
        email: await box(page, 'email').inputValue(),
        readonly: await box(page, 'email').evaluate((i) => i.readOnly),
        notice: (await notice.count()) ? flat(await notice.first().innerText(), 300) : null,
        cancelButton: await cancelButton(page).count(),
        phone: await box(page, 'phone').inputValue(),
        country: await box(page, 'country').inputValue(),
        inTab: flat(await page.locator('#contactFormNotification').innerText().catch(() => null)),
        errors: await f.locator('label.error').allInnerTexts().then((a) => a.map((x) => flat(x)).filter(Boolean)),
        toasts: await toasts(page),
    };
}

/** Press the open tab's "Save" and read the tab once it has settled. */
async function save(b) {
    const n = b.saves.length;
    await panel(b.page).getByRole('button', {name: 'Save', exact: true}).click();
    await sleep(1200);
    await idle(b.page);
    return {sent: b.saves.length - n, ...(await contactState(b.page))};
}

/** Profile › Contact at `cp` (null: the site-level profile): a new address, "Save". */
async function requestChange(app, b, cp, newEmail, {phone, label} = {}) {
    await openTab(app, b, cp);
    if (!(await box(b.page, 'country').inputValue())) await box(b.page, 'country').selectOption('CA');
    if (phone) await box(b.page, 'phone').fill(phone);
    await box(b.page, 'email').fill(newEmail);
    const st = await save(b);
    st.url = rel(app, b.page.url());
    if (label) st.notices = (await snap(b.page, label)).notices;
    return st;
}

/** The change message to `to` naming `contains`: its people, words and links. */
async function changeMail(app, {to, contains, since, subject = SUBJECT}) {
    const summary = await app.mail.find({to, contains, subject, since, timeoutMs: 40000});
    const full = await app.mail.fullMessage(summary.ID);
    const grab = (op) => {
        const m = (full.HTML || '').match(new RegExp(`href=['"]([^'"]*/invitation/${op}\\?[^'"]+)['"]`, 'i'));
        return m ? m[1].replace(/&amp;/g, '&') : null;
    };
    const text = full.Text || '';
    return {
        subject: full.Subject, from: full.From, to: (full.To || []).map((t) => `${t.Name} <${t.Address}>`),
        confirm: grab('accept'), reject: grab('decline'),
        signOff: flat(text.slice(text.lastIndexOf('Kind regards')), 120),
        text: flat(text.replace(/key=[^&\s)]+/g, 'key=…'), 1500),
    };
}
const shown = (m) => ({...m, confirm: mask(m.confirm), reject: mask(m.reject)});

/** Open an address and say where the browser ends: chain, title, header, the Contact tab or the page's words. */
async function land(app, b, act, label) {
    b.takeChain(); b.takeFailures(); b.takeSeen();
    await act().catch((e) => b.failures.push(String(e.message).slice(0, 200)));
    await b.page.waitForLoadState('load').catch(() => {});
    await b.page.locator('#profileTabs form, form#login, h1').first().waitFor({timeout: 15000}).catch(() => {});
    await idle(b.page).catch(() => {});
    await sleep(500);
    const s = await snap(b.page, label);
    return {
        url: rel(app, b.page.url()), title: s.title, header: flat(s.text && s.text.header, 160),
        h1: flat(await b.page.locator('h1').first().innerText({timeout: 2000}).catch(() => null)),
        main: flat(s.text && s.text.main, 300), notices: s.notices, login: await b.page.locator('form#login').count(),
        tab: await selectedTab(b.page), contact: await contactState(b.page), chain: b.takeChain(), failures: b.takeFailures(),
    };
}
const follow = (app, b, url, label) => land(app, b, () => b.page.goto(url), label);
const declineButton = (page) => page.getByRole('button', {name: 'Confirm Decline Invitation', exact: true});
async function confirmDecline(app, b, label) {
    if (!(await declineButton(b.page).count())) return {noButton: true};
    return land(app, b, () => declineButton(b.page).click(), label);
}

module.exports = {
    SUBJECT, PENDING, flat, sleep, mask, rel, browserFor, snap, box, panel, cancelButton, tabLink, selectedTab, toasts, waitForm,
    openTab, contactState, save, requestChange, changeMail, shown, land, follow, declineButton, confirmDecline,
};
