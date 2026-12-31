// PR review of pkp/pkp-lib#9776, OJS: {$expiryDate} of the "Subscription Notify" email, time_zone from ZONE
// (a server of its own on the campaign fleet: fleet-prep --feature sync --apps ojs --reset). About 20 s:
//   ZONE=America/New_York PROBE_FEATURE=sync PROBE_AGENT=<id> node bin/probe.js ojs <this file>
const K = '../../../';
const {forEachApp, launch, signIn, idle, record, tag, sql, ownServer, shot} = require(K + 'probe');
const ZONE = process.env.ZONE || 'America/New_York';
const END = '2027-03-15';
forEachApp(async (app) => {
    const {PaymentsPage} = require(K + 'pages/SubscriptionsPages.js');
    const t = tag('rrs1');
    const mgr = `${t}mgr`, rd = `${t}rd`;
    const ctx = await app.api.createContext({tag: t, publishingMode: 'subscription',
        users: [{username: mgr, roles: ['manager']}, {username: rd, roles: ['reader']}],
        payments: {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'Pay.'},
        subscriptionName: 'Sub Desk', subscriptionEmail: `${t}desk@mail.test`, subscriptionMailingAddress: 'Street 1',
        subscriptionTypes: [{name: 'Yearly', cost: 10, currency: 'USD', duration: 12}],
        subscriptions: [{user: rd, type: 'Yearly'}]});
    sql(app, `update user_user_groups set date_start = now() - interval '2 days' where user_id in (select user_id from users where username like '${t}%')`);
    const {app: own, close: stop} = await ownServer(app, {config: [['general', 'time_zone', `"${ZONE}"`]]});
    const {page, close} = await launch(own);
    const out = {zone: ZONE, typed: END};
    try {
        await signIn(page, mgr);
        await page.goto(own.url(`/index.php/${ctx.path}/management/settings/workflow`));
        await idle(page);
        out.template = await page.evaluate(async (path) => {
            const r = await fetch(`/index.php/${path}/api/v1/emailTemplates/SUBSCRIPTION_NOTIFY`, {method: 'POST',
                headers: {'Content-Type': 'application/json', 'X-Csrf-Token': pkp.currentUser.csrfToken, 'X-Http-Method-Override': 'PUT'},
                body: JSON.stringify({body: {en: '<p>Expires: [{$expiryDate}]</p>'}})});
            return {status: r.status, body: (await r.text()).slice(0, 400)};
        }, ctx.path);
        const pay = new PaymentsPage(page, ctx.path);
        await pay.gotoTab('Individual Subscriptions');
        const win = await pay.openEditSubscription('Individual Subscriptions', 'Yearly');
        await idle(page);
        await win.typeDate('dateEnd', END);
        await win.dialog.locator('[name="notifyEmail"]').check();
        await shot(page, 'window');
        const since = new Date();
        await win.save();
        await idle(page);
        out.stored = sql(own, `select date_end from subscriptions where journal_id = ${ctx.contextId}`);
        await pay.gotoTab('Individual Subscriptions');
        out.list = await page.locator('tr.gridRow').allInnerTexts();
        await shot(page, 'list');
        const m = await app.mail.find({to: `${rd}@mail.test`, since});
        const full = await app.mail.fullMessage(m.ID);
        out.email = {subject: full.Subject, text: full.Text};
    } finally {
        record('s1', out);
        console.log(JSON.stringify(out, null, 1));
        await close();
        stop();
    }
});
