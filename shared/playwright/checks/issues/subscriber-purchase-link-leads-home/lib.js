// Helpers of the walk for docs/issues/pkp-lib-12234-subscriber-purchase-link-leads-home.md.
// Requiring this file runs nothing. Every helper presses what a person presses or types an
// address, on OJS (the one app with subscriptions). Copied and adapted from the U51 walks'
// helpers (purchase-on-active-subscription-removes-access, expiry-reminder-task-stops-with-error)
// so that this folder stands alone.
const {idle} = require('../../../probe');

const T = 30_000;
const flat = (s, n = 400) =>
    s == null
        ? s
        : String(s)
              .replace(/[\s ]+/g, ' ')
              .trim()
              .slice(0, n);
const rel = (u) => (u == null ? u : String(u).replace(/^https?:\/\/[^/]+/, ''));

const subs = () => require('../../../pages/SubscriptionsPages.js');
const pays = () => require('../../../pages/PaymentsPages.js');

/** A journal address with the locale segment (`about/subscriptions`, `user/subscriptions`). */
function journalUrl(app, tail) {
    return app.url(`/index.php/${app.contextPath}/en/${tail}`);
}

/** Settings › Distribution › "Access": the subscription choice of the publishing mode, "Save". */
async function requireSubscriptions(page, app) {
    const {AccessSettings, SUBSCRIPTIONS_TEXT} = subs();
    const label = (SUBSCRIPTIONS_TEXT && SUBSCRIPTIONS_TEXT.modeSubscription) || 'The journal will require subscriptions to access some or all of its contents.';
    const tab = new AccessSettings(page, app.contextPath);
    await tab.goto();
    await tab.modeRadio(label).check();
    const response = await tab.save();
    return {chosen: label, save: response.status()};
}

/**
 * Settings › Distribution › "Payments": "Enable", "US Dollar", "Paypal Fee Payment", its
 * "Test Mode" ticked and the three boxes typed, "Save".
 */
async function setUpPaypal(page, app, {account, clientId, secret}) {
    const {PaymentSettingsTab} = pays();
    const tab = new PaymentSettingsTab(page, app.contextPath);
    await tab.goto();
    await tab.enableBox().check();
    await tab.currencySelect().waitFor({state: 'visible', timeout: T});
    await tab.currencySelect().selectOption('USD');
    await tab.pluginSelect().selectOption({label: 'Paypal Fee Payment'});
    // "Test Mode"'s one box ("Enable"), by its field name: 3.5's form names its group differently
    await tab.panel().locator('input[name="testMode"]').check();
    await tab.accountNameBox().fill(account);
    await tab.clientIdBox().fill(clientId);
    await tab.secretBox().fill(secret);
    const chosen = {currency: await tab.chosenOption(tab.currencySelect()), method: await tab.chosenOption(tab.pluginSelect())};
    const response = await tab.save();
    return {chosen, save: response.status()};
}

/** "Payments" › "Subscription Types" › "Create New Subscription Type", filled and saved. */
async function createType(page, app, {name, cost, institutional = false, duration = '12', format = 'Online'}) {
    const {PaymentsPage, SUBSCRIPTIONS_TEXT: TEXT} = subs();
    const pay = new PaymentsPage(page, app.contextPath);
    await pay.gotoTab('Subscription Types');
    const win = await pay.openCreateType();
    await win.fill({name, currency: 'USD', cost, format, duration});
    await win.kindRadio(institutional ? TEXT.institutional : TEXT.individual).check();
    const r = await win.saveAccepted();
    return {save: r.status(), rows: await pay.firstCells('Subscription Types')};
}

/**
 * "Payments" › "Individual Subscriptions" › "Create New Subscription": the user found by
 * username in "Locate a User", the type, "Status", the two dates typed, "Save".
 * `userId` only picks the user's round button in the list.
 */
async function createSubscription(page, app, {username, userId, type, status = 'Active', start, end}) {
    const {PaymentsPage} = subs();
    const pay = new PaymentsPage(page, app.contextPath);
    const tab = 'Individual Subscriptions';
    await pay.gotoTab(tab);
    const win = await pay.openCreateSubscription(tab);
    await win.chooseUser(username, userId);
    await win.chooseType(type);
    await win.chooseStatus(status);
    await win.typeDate('dateStart', start);
    await win.typeDate('dateEnd', end);
    const r = await win.saveAccepted();
    await pay.gotoTab(tab);
    return {save: r.status(), rows: (await pay.rows(tab).allInnerTexts()).map((t) => flat(t, 200))};
}

/** What a page shows: address, heading, the main area's text, the refusals of a form. */
async function readLanding(page) {
    const main = page.locator('.pkp_structure_main');
    return {
        url: rel(page.url()),
        title: await page.title().catch(() => null),
        home: (await page.locator('.page_index_journal').count()) > 0,
        heading: flat(
            await main
                .locator('h1')
                .first()
                .innerText()
                .catch(() => null),
            120,
        ),
        form: (await page.locator('form#subscriptionForm').count()) > 0,
        messages: flat(
            await page
                .locator('#formErrors, .pkp_notification, .cmp_notification, [role="alert"]')
                .allInnerTexts()
                .then((a) => a.join(' | '))
                .catch(() => ''),
            300,
        ),
        text: flat(await main.innerText().catch(() => ''), 400),
    };
}

/** Open "Subscriptions" by its address and press the individual "Purchase New Subscription". */
async function purchaseNewFromSubscriptions(page, app) {
    const {SubscriptionsReader} = subs();
    const about = new SubscriptionsReader(page, app.contextPath);
    await about.goto();
    await idle(page).catch(() => {});
    const link = page.locator('.subscriptions_individual_purchase a');
    const offered = (await link.count()) > 0;
    if (!offered) return {offered, page: await readLanding(page)};
    const href = rel(await link.getAttribute('href'));
    const hops = [];
    const on = (r) => {
        if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) hops.push(`${r.status()} ${rel(r.url())}`);
    };
    page.on('response', on);
    try {
        await Promise.all([page.waitForNavigation({waitUntil: 'domcontentloaded', timeout: T}), link.click()]);
        await idle(page).catch(() => {});
    } finally {
        page.off('response', on);
    }
    return {offered, href, hops, landed: await readLanding(page)};
}

/** On the purchase page: choose the type by the start of its option, press "Save"; where it leads. */
async function buy(page, app, type) {
    const {PurchasePage} = subs();
    const p = new PurchasePage(page, app.contextPath);
    const label = (await p.typeOptions()).find((o) => o.startsWith(type));
    if (!label) throw new Error(`no type option for ${type}: ${JSON.stringify(await p.typeOptions())}`);
    await p.typeSelect().selectOption({label});
    const hops = [];
    const on = (r) => {
        if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) hops.push(`${r.status()} ${rel(r.url())}`);
    };
    page.on('response', on);
    try {
        await p.submit();
        await idle(page).catch(() => {});
    } finally {
        page.off('response', on);
    }
    return {chose: label, hops, landed: await readLanding(page)};
}

/** "My Subscriptions" by its address: the individual part's rows and buttons, and its "Purchase New Subscription". */
async function readMySubscriptions(page, app) {
    const {MySubscriptionsPage} = subs();
    const my = new MySubscriptionsPage(page, app.contextPath);
    await my.goto();
    await idle(page).catch(() => {});
    const part = my.individualPart();
    if ((await part.count()) === 0) return {url: rel(page.url()), individual: null, landed: await readLanding(page)};
    const rows = my.rows(part);
    const out = [];
    for (let i = 0; i < (await rows.count()); i++) {
        const row = rows.nth(i);
        out.push({cells: await my.rowCells(row), buttons: (await my.rowButtons(row).allInnerTexts()).map((t) => flat(t))});
    }
    return {url: rel(page.url()), individual: out, purchaseNew: (await my.purchaseLink(part).count()) > 0};
}

/** Press a button ("Purchase", "Renew") on the page's first individual row; where it leads. */
async function pressRowButton(page, app, label) {
    const {MySubscriptionsPage} = subs();
    const my = new MySubscriptionsPage(page, app.contextPath);
    if (!/\/user\/subscriptions$/.test(page.url())) await my.goto();
    const row = my.rows(my.individualPart()).first();
    const button = my.rowButtons(row).filter({hasText: new RegExp(`^\\s*${label}\\s*$`)});
    if ((await button.count()) === 0) return {pressed: false, buttons: (await my.rowButtons(row).allInnerTexts()).map((t) => flat(t))};
    const href = rel(await button.first().getAttribute('href'));
    await Promise.all([page.waitForNavigation({waitUntil: 'domcontentloaded', timeout: T}), button.first().click()]);
    await idle(page).catch(() => {});
    return {pressed: true, href, landed: await readLanding(page)};
}

module.exports = {
    T,
    flat,
    rel,
    journalUrl,
    requireSubscriptions,
    setUpPaypal,
    createType,
    createSubscription,
    readLanding,
    purchaseNewFromSubscriptions,
    buy,
    readMySubscriptions,
    pressRowButton,
};
