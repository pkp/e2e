// PR review of pkp/pkp-lib#9776, OJS: "Create New Subscription" refused with a yearly type and no dates, then
// saved with a type that never expires (whose dates must be empty). Campaign fleet, as expiry-date-zone.js; 20 s.
const {forEachApp, launch, signIn, idle, record, tag, sql, shot} = require('../../../probe');
const {PaymentsPage} = require('../../../pages/SubscriptionsPages.js');
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 400);
forEachApp(async (app) => {
    const t = tag('nvx'), mgr = `${t}mgr`, rd = `${t}rd`;
    const ctx = await app.api.createContext({tag: t, publishingMode: 'subscription',
        users: [{username: mgr, roles: ['manager']}, {username: rd, roles: ['reader']}],
        payments: {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'Pay.'},
        subscriptionName: 'Desk', subscriptionEmail: `${t}desk@mail.test`, subscriptionMailingAddress: 'Street 1',
        subscriptionTypes: [{name: 'Yearly', cost: 10, currency: 'USD', duration: 12}, {name: 'Forever', cost: 90, currency: 'USD', duration: 12}]});
    sql(app, `update subscription_types set duration=null where type_id=(select type_id from subscription_type_settings where setting_value='Forever' order by type_id desc limit 1)`);
    const {page, close} = await launch(app);
    const out = {};
    try {
        await signIn(page, mgr);
        const pay = new PaymentsPage(page, ctx.path);
        await pay.gotoTab('Individual Subscriptions');
        const win = await pay.openCreateSubscription('Individual Subscriptions');
        const uid = Number(sql(app, `select user_id from users where username='${rd}'`));
        await win.chooseUser(rd, uid).catch(async () => { await win.dialog.locator(`input[name="userId"][value="${uid}"]`).check(); });
        const press = async (key) => {
            const answered = page.waitForResponse((r) => /update-subscription/.test(r.url()), {timeout: 8000}).then((r) => r.status(), () => 'nothing sent');
            await win.dialog.getByRole('button', {name: 'Save', exact: true}).click();
            const res = {answered: await answered};
            await idle(page).catch(() => {});
            res.open = await win.dialog.isVisible().catch(() => false);
            if (res.open) {
                res.errors = (await win.dialog.locator('label.error, .pkp_form_error, #formErrors, .formError').allInnerTexts()).map(flat).filter(Boolean);
                res.start = await win.dialog.locator('input[name="dateStart"], input[id^="dateStart"]').evaluateAll((a) => a.map((i) => `${i.type}:${i.value}`));
            }
            await shot(page, key);
            out[key] = res;
        };
        await win.chooseType('Yearly');
        await press('1-yearly-no-dates');
        await win.chooseType('Forever');
        await press('2-forever-no-dates');
        out.stored = sql(app, `select type_id,date_start,date_end from subscriptions where journal_id=${ctx.contextId}`);
    } catch (e) { out.error = flat(e.message); } finally {
        record('never-expiring', out);
        console.log(JSON.stringify(out, null, 1));
        await close();
    }
});
