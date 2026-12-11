// Issue report docs/issues/pkp-lib-12234-subscriber-purchase-link-leads-home.md (pkp/pkp-lib#12234):
// a reader who already holds an individual subscription (one whose online payment was left
// unfinished, or an expired one) presses "Purchase New Subscription" on "Subscriptions" and lands
// on the journal's home page with no word; "My Subscriptions" holds the way to pay or renew.
// OJS only (OMP and OPS have no subscriptions), on PKP's default test dataset (a dataset fleet,
// harness.md "Dataset fleets"), journal `publicknowledge`. The kit builds nothing; every step is
// a screen. The PayPal boxes hold made-up values, so step 4 ends on OJS's PayPal error page
// instead of PayPal's: the subscription is stored before OJS contacts PayPal either way.
//
//   P1 rvaca: Settings › Distribution › "Access": subscriptions, "Save"
//   P2 "Payments": Enable, US Dollar, "Paypal Fee Payment", Test Mode, three boxes, "Save"
//   P3 "Payments" › "Subscription Types" › "Online Year lt11c", 10 USD, Online, 12, Individual
//   P4 "Payments" › "Individual Subscriptions" › dphillips, Active, 2025-01-01 – 2025-12-31
//   P5 the same for ddiouf, Active, 2026-01-01 – 2027-12-31   P6 dsokoloff, "Needs Information"
//   1–3 ccorino: "Subscriptions" › "Purchase New Subscription"   4 the type, "Save"
//   6 "Subscriptions" › "Purchase New Subscription" again        7 "My Subscriptions"   8 "Purchase"
//   9 dphillips: "Subscriptions" › "Purchase New Subscription"   10 "My Subscriptions"
//   11 ddiouf, 12 dsokoloff: "Subscriptions" › "Purchase New Subscription"
//   MODE=nb: P1–P3, then ckwantes (no subscription): "Subscriptions" › "Purchase New Subscription"
//
// Reset first: npm run fleet-prep -- --feature issues-lt11c --dataset 1 --reset
// Run (main):  bin/app-lock.sh shared ojs -- env PROBE_FEATURE=issues-lt11c PROBE_AGENT=lt11c node bin/probe.js ojs shared/playwright/checks/issues/subscriber-purchase-link-leads-home/walk.js
// Run (3.5):   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=issues-lt11c-3_5 PROBE_AGENT=lt11c node bin/probe.js ojs <this file>
// Neighbour:   MODE=nb PROBE_RUN=nb-in|nb-out … (the same command)
// Facts: .reports/<feature>/lt11c/facts[-<run>]-ojs.json
const {forEachApp, launch, signIn, signOut, screen, record, sql, serverLog} = require('../../../probe');
const L = require('./lib');

const MANAGER = 'rvaca';
const READER = 'ccorino'; // no subscription in the dataset
const EXPIRED = 'dphillips'; // given an expired one in P4
const ACTIVE = 'ddiouf'; // given a running one in P5
const HELD = 'dsokoloff'; // given one "Needs Information" in P6
const NEIGHBOUR = 'ckwantes'; // no subscription
const TYPE = 'Online Year lt11c';
const MODE = process.env.MODE || 'walk';

forEachApp(async (app) => {
    if (app.name !== 'ojs') return; // OMP and OPS have no subscriptions
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet');
    const facts = {app: app.name, line: app.line || 'main', run: process.env.PROBE_RUN || null, mode: MODE};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[fact] ${k}: ${JSON.stringify(v).slice(0, 1500)}`);
    };
    const step = async (k, fn) => {
        try {
            fact(k, await fn());
        } catch (e) {
            fact(k, {error: L.flat(e.message, 500)});
        }
    };
    const snap = async (page, name) => record(`${name}`, await screen(page));
    const stored = () =>
        sql(app, "select s.subscription_id, u.username, s.status, coalesce(s.date_start::text,'-'), coalesce(s.date_end::text,'-') from subscriptions s join users u on u.user_id = s.user_id order by 1") ||
        'no row';
    const log = serverLog(app);
    const from = log.mark();

    const {page, close} = await launch(app);
    try {
        await signIn(page, MANAGER, {contextPath: app.contextPath});
        await step('P1 access', () => L.requireSubscriptions(page, app));
        await step('P2 paypal', () => L.setUpPaypal(page, app, {account: 'lt11c-sandbox', clientId: 'lt11c-client', secret: 'lt11c-secret'}));
        await step('P3 type', () => L.createType(page, app, {name: TYPE, cost: '10'}));

        if (MODE === 'nb') {
            await signIn(page, NEIGHBOUR);
            await step('nb purchase new (no subscription)', async () => {
                const r = await L.purchaseNewFromSubscriptions(page, app);
                await snap(page, 'nb-purchase-new');
                return r;
            });
            fact('nb stored', stored());
            fact('server log', log.since(from));
            await signOut(page);
            return;
        }

        await step('P4 expired subscription', () => {
            const userId = sql(app, `select user_id from users where username = '${EXPIRED}'`).trim();
            return L.createSubscription(page, app, {username: EXPIRED, userId, type: TYPE, start: '2025-01-01', end: '2025-12-31'});
        });
        for (const [k, username, status, start, end] of [
            ['P5 active subscription', ACTIVE, 'Active', '2026-01-01', '2027-12-31'],
            ['P6 held subscription', HELD, 'Needs Information', '2026-01-01', '2026-12-31'],
        ]) {
            await step(k, () => {
                const userId = sql(app, `select user_id from users where username = '${username}'`).trim();
                return L.createSubscription(page, app, {username, userId, type: TYPE, status, start, end});
            });
        }
        fact('P stored', stored());

        await signIn(page, READER);
        await step('1-3 purchase new', async () => {
            const r = await L.purchaseNewFromSubscriptions(page, app);
            await snap(page, 'step3-purchase-page');
            return r;
        });
        await step('4 save', async () => {
            const r = await L.buy(page, app, TYPE);
            await snap(page, 'step4-after-save');
            return r;
        });
        fact('4 stored', stored());
        await step('6 purchase new again', async () => {
            const r = await L.purchaseNewFromSubscriptions(page, app);
            await snap(page, 'step6-purchase-new-again');
            return r;
        });
        await step('7 my subscriptions', async () => {
            const r = await L.readMySubscriptions(page, app);
            await snap(page, 'step7-my-subscriptions');
            return r;
        });
        await step('8 purchase button', async () => {
            const r = await L.pressRowButton(page, app, 'Purchase');
            await snap(page, 'step8-purchase-button');
            return r;
        });

        await signIn(page, EXPIRED);
        await step('9 expired: purchase new', async () => {
            const r = await L.purchaseNewFromSubscriptions(page, app);
            await snap(page, 'step9-expired-purchase-new');
            return r;
        });
        await step('10 expired: my subscriptions', async () => {
            const r = await L.readMySubscriptions(page, app);
            await snap(page, 'step10-expired-my-subscriptions');
            return r;
        });
        for (const [k, username] of [
            ['11 active: purchase new', ACTIVE],
            ['12 needs information: purchase new', HELD],
        ]) {
            await signIn(page, username);
            await step(k, async () => {
                const r = await L.purchaseNewFromSubscriptions(page, app);
                await snap(page, `step${k.split(' ')[0]}-purchase-new`);
                return r;
            });
        }
        fact('end stored', stored());
        fact('server log', log.since(from));
        await signOut(page);
    } finally {
        record('facts', facts);
        await close();
    }
});
