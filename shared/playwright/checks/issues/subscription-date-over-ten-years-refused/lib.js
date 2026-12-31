// Helpers of walk.js (issue report docs/issues/pkp-lib-4941-subscription-date-over-ten-years-refused.md).
// Requiring this file runs nothing. Every helper presses what a journal manager presses, or reads
// what the screen shows, on OJS (the one app with subscriptions).
const {idle, sql} = require('../../../probe');

const TAB = 'Institutional Subscriptions';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/[\s\u00a0]+/g, ' ').trim().slice(0, n));
const pages = () => require('../../../pages/SubscriptionsPages.js');

/** The dataset user's id (to find their round button in "Locate a User"). */
const userId = (app, username) => Number(String(sql(app, `select user_id from users where username = '${username}'`)).trim());

/** Settings › "Institutions" › "Add Institution": the name and the IP range, "Save". */
async function createInstitution(page, app, {name, ipRanges}) {
    const {InstitutionsPage} = require('../../../pages/InstitutionsPages.js');
    const list = new InstitutionsPage(page, app.contextPath);
    await list.goto();
    const panel = await list.openAdd();
    await panel.nameBox('en').fill(name);
    await panel.ipRangesBox.fill(ipRanges);
    return {save: (await panel.saveAccepted({refetch: true})).status()};
}

/** The "Payments" page on a tab. */
async function payments(page, app, tab = TAB) {
    const {PaymentsPage} = pages();
    const pay = new PaymentsPage(page, app.contextPath);
    await pay.gotoTab(tab);
    return pay;
}

/** "Subscription Types" › "Create New Subscription Type": USD, Online, Institutional; no duration makes it non-expiring. */
async function createType(page, app, {name, cost = '100', duration = '12'}) {
    const pay = await payments(page, app, 'Subscription Types');
    const win = await pay.openCreateType();
    await win.fill({name, currency: 'USD', cost, format: 'Online', duration});
    await win.kindRadio(pages().SUBSCRIPTIONS_TEXT.institutional).check();
    return {save: (await win.saveAccepted()).status()};
}

/** A date box: what it shows and what the form sends (the hidden field, lib/pkp textInput.tpl). */
async function readDate(win, which) {
    return {
        shows: await win.dateBox(which).inputValue().catch(() => null),
        sends: await win.dialog.locator(`input[type="hidden"][name="${which}"]`).inputValue().catch(() => null),
    };
}

/** Type a date as a person does: click the box, select all, Delete, the date key by key, Tab. */
async function typeDate(page, win, which, value) {
    await win.dateBox(which).click();
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Delete');
    await win.dateBox(which).pressSequentially(value, {delay: 40});
    await page.keyboard.press('Tab');
    await sleep(200);
    return readDate(win, which);
}

/** Fill "Create New Subscription" on the institutional tab. A date left out stays empty. */
async function openAndFill(page, app, {user, type, start, end, institution}) {
    const pay = await payments(page, app);
    const win = await pay.openCreateSubscription(TAB);
    await win.chooseUser(user, userId(app, user));
    await win.chooseType(type);
    await win.chooseStatus('Active');
    if (start) await typeDate(page, win, 'dateStart', start);
    if (end) await typeDate(page, win, 'dateEnd', end);
    await win.chooseInstitution(institution);
    return win;
}

/** The row's "Edit": the window. A row is found by a text it holds. */
async function openEdit(page, app, text) {
    const pay = await payments(page, app);
    return pay.openEditSubscription(TAB, text);
}

/** "Save", then what the window or the page says. */
async function save(page, win) {
    const answer = await win.save();
    await idle(page).catch(() => {});
    await sleep(400);
    const notice = flat((await page.locator('.app__notifications .pkpNotification').allInnerTexts().catch(() => [])).join(' | '), 300);
    if ((await win.dialog.count()) === 0) return {status: answer.status(), closed: true, notice};
    const text = (await win.dialog.innerText().catch(() => '')) || '';
    const at = text.indexOf('Errors occurred processing this form');
    const till = text.indexOf('Locate a User', at);
    return {
        status: answer.status(),
        closed: false,
        notice,
        errorBox: at < 0 ? null : flat(text.slice(at, till > at ? till : at + 400)),
        fieldErrors: (await win.fieldErrors().allInnerTexts().catch(() => [])).map((t) => flat(t, 200)),
        dateStart: await readDate(win, 'dateStart'),
        dateEnd: await readDate(win, 'dateEnd'),
        institution: flat(await win.institutionSelect().locator('option:checked').innerText().catch(() => null)),
        reference: await win.referenceBox().inputValue().catch(() => null),
    };
}

/** "Close" when the window is still open, taking the page's question about unsaved changes. */
async function closeIfOpen(page, win) {
    if ((await win.dialog.count()) > 0) await win.close().catch(() => {});
}

/** The list's rows, as their cells. */
async function rows(page, app) {
    const pay = await payments(page, app);
    return pay.rows(TAB).evaluateAll((trs) =>
        trs.map((tr) =>
            [...tr.querySelectorAll(':scope > td')].map((td) => {
                const c = td.cloneNode(true);
                c.querySelectorAll('a.show_extras, a.hide_extras').forEach((a) => a.remove());
                return (c.textContent || '').replace(/\s+/g, ' ').trim();
            })
        )
    );
}

/** The row's "Renew", answered "OK". */
async function renew(page, app, text) {
    const {SUBSCRIPTIONS_TEXT: TEXT, SUBSCRIPTIONS_REQUEST: REQUEST} = pages();
    const pay = await payments(page, app);
    const dialog = await pay.openQuestion(TAB, text, 'Renew', TEXT.renewQuestion);
    return {status: (await pay.answer(dialog, 'OK', REQUEST.renewSubscription)).status()};
}

module.exports = {TAB, flat, createInstitution, createType, openAndFill, openEdit, typeDate, readDate, save, closeIfOpen, rows, renew};
