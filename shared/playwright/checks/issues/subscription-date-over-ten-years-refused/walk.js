// Issue walk for pkp/pkp-lib#4941 (docs/issues/pkp-lib-4941-subscription-date-over-ten-years-refused.md):
// the manager's subscription window refuses a real "Start date" or "End date" whose year is more
// than ten away from today's, so an old subscription, or one renewed far ahead, cannot be edited.
// OJS only, on an install freshly loaded from PKP's default test dataset. Everything is a screen
// but one line: the start date of a subscription entered twelve years ago, which only time makes,
// written as SubscriptionForm::execute() stored it then.
//
// Modes (first argument):
//   (none)     the Steps, and the controls (the same edit before the record is old; the exact limit)
//   neighbour  what a fix must leave alone, on its own: empty dates, a non-expiring type given
//              dates, ordinary dates
// Everything is recorded, nothing asserted, so the same script reads the window with a fix in.
//
// Run (fleet reset first; PKP_E2E_LINE=stable-3_5_0 in front for 3.5):
//   PROBE_FEATURE=<dataset fleet's feature> PROBE_AGENT=<run folder> node bin/probe.js ojs \
//     shared/playwright/checks/issues/subscription-date-over-ten-years-refused/walk.js [neighbour]
const {forEachApp, launch, signIn, screen, shot, record, sql} = require('../../../probe');
const L = require('./lib');

const NEIGHBOUR = process.argv.includes('neighbour');
const LIBRARY = 'lt31c University Library';
const CITY = 'lt31c City Library'; // the list names a subscription by its institution
const TYPE = 'lt31c Institutional Year';
const FOREVER = 'lt31c Institutional Forever';

forEachApp(async (app) => {
    if (app.name !== 'ojs') return;
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet');
    const year = new Date().getUTCFullYear();
    const day = (years, rest = '06-01') => `${year + years}-${rest}`;
    const facts = {line: app.line || 'main', run: process.env.PROBE_RUN || null, today: new Date().toISOString()};
    const step = async (k, fn) => {
        try {
            facts[k] = await fn();
        } catch (e) {
            facts[k] = {error: L.flat(e.message, 500)};
        }
        console.log(`[fact] ${k}: ${JSON.stringify(facts[k]).slice(0, 1400)}`);
    };
    const stored = () => sql(app, 'select subscription_id, user_id, date_start::text, date_end::text, reference_number from subscriptions order by 1').split('\n');
    const {page, close} = await launch(app);
    // Closing a refused window asks about its unsaved changes: yes.
    page.on('dialog', (d) => d.accept().catch(() => {}));
    let win;
    const keep = async (name) => {
        record(`${NEIGHBOUR ? 'nb-' : ''}${name}`, await screen(page));
        await shot(page, `${NEIGHBOUR ? 'nb-' : ''}${name}`).catch(() => {});
    };
    /** "Create New Subscription", filled, "Save". */
    const create = async (name, s) => {
        win = await L.openAndFill(page, app, {type: TYPE, institution: LIBRARY, ...s});
        const out = await L.save(page, win);
        await keep(name);
        return out;
    };
    /** The row's "Edit", "Reference Number" typed, "Save". */
    const edit = async (name, row, reference) => {
        win = await L.openEdit(page, app, row);
        const opened = {dateStart: await L.readDate(win, 'dateStart'), dateEnd: await L.readDate(win, 'dateEnd')};
        await win.referenceBox().fill(reference);
        const out = {opened, ...(await L.save(page, win))};
        await keep(name);
        return out;
    };
    const shut = () => L.closeIfOpen(page, win);
    try {
        await signIn(page, 'rvaca');
        await step('P1 institution', () => L.createInstitution(page, app, {name: LIBRARY, ipRanges: '192.0.2.10'}));
        await step('P1 second institution', () => L.createInstitution(page, app, {name: CITY, ipRanges: '192.0.2.20'}));
        await step('P2 type', () => L.createType(page, app, {name: TYPE}));

        if (!NEIGHBOUR) {
            await step('P3 subscription entered', () => create('p3', {user: 'ccorino', start: day(-2), end: day(1)}));
            await step('control: edited while its start is two years back', () => edit('control-edit', LIBRARY, 'PO-0'));
            await shut();
            await step('P4 the start date it was entered with twelve years ago', async () => {
                sql(app, `update subscriptions set date_start = '${day(-12)}' where reference_number = 'PO-0'`);
                return stored();
            });
            await step('1 edit the old subscription', () => edit('1-old-start', LIBRARY, 'PO-1'));
            await step('1 stored', async () => stored());
            await step('2 way round: a start date inside the limit, same window', async () => {
                if ((await win.dialog.count()) === 0) return 'the window closed at step 1';
                await L.typeDate(page, win, 'dateStart', day(-9));
                const out = await L.save(page, win);
                await keep('2-way-round');
                return out;
            });
            await shut();
            await step('2 stored', async () => stored());
            await step('3 subscription ending ten years on', () => create('3-ten-years', {user: 'dsokoloff', institution: CITY, start: day(0), end: day(10)}));
            await shut();
            await step('4 renew', () => L.renew(page, app, CITY));
            await step('4 rows', () => L.rows(page, app));
            await step('5 edit the renewed subscription', () => edit('5-renewed', CITY, 'PO-2'));
            await shut();
            await step('6 enter an old subscription', () => create('6-enter-old', {user: 'ckwantes', start: day(-12), end: day(1)}));
            await shut();
            await step('control: the last day of the year eleven back', () => create('control-limit-out', {user: 'cmontgomerie', start: day(-11, '12-31'), end: day(1)}));
            await shut();
            await step('control: the first day of the year ten back', () => create('control-limit-in', {user: 'ddiouf', start: day(-10, '01-01'), end: day(1)}));
            await shut();
        } else {
            await step('N1 both dates empty', () => create('1-empty', {user: 'ccorino'}));
            await shut();
            await step('N2 non-expiring type', () => L.createType(page, app, {name: FOREVER, duration: ''}));
            await step('N2 non-expiring type given dates', () => create('2-non-expiring', {user: 'ccorino', type: FOREVER, start: day(0), end: day(1)}));
            await shut();
            await step('N3 ordinary dates', () => create('3-ordinary', {user: 'ccorino', start: day(0), end: day(1)}));
            await shut();
        }
        await step('rows', () => L.rows(page, app));
        await step('stored', async () => stored());
    } finally {
        record(`facts${NEIGHBOUR ? '-neighbour' : ''}`, facts);
        await close();
    }
});
