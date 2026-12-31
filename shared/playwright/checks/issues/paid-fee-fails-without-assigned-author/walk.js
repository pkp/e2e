// Issue report docs/issues/pkp-lib-5904-paid-fee-fails-without-assigned-author.md (pkp/pkp-lib#5904): on a journal
// charging a publication fee, "Paid" in a submission's "Payments" menu fails when no Author is assigned to the
// submission. Takes the report's Steps on PKP's default test dataset (a dataset fleet, harness.md "Dataset
// fleets"), journal `publicknowledge`, signed in as dbarnes (Journal editor). The kit builds nothing.
//
//   setup  Settings › Distribution › "Payments" on, "Manual Fee Payment"; "Article Processing Charge" 50
//   a      submission 5: remove its Author, "Paid"; the menu after a reload, the publish window
//   b      dbarnes's own new submission (its only participants are editors): "Paid"
//   c      submission 6: "Waived", remove its Author, "Paid"; the list before and after
//   d      submission 5: assign the Author again, "Paid"; the list
//   nb     (argument `nb`, runs alone; the fix's neighbour) submission 15, its Author assigned: "Paid" names
//          the Author, "Unpaid" clears the record, "Waived" names the editor
//
// Reset first:  npm run fleet-prep -- --feature <f> --dataset <n> --apps ojs --reset
// Run (main):   PROBE_FEATURE=<f> PROBE_AGENT=<id> node bin/probe.js ojs shared/playwright/checks/issues/paid-fee-fails-without-assigned-author/walk.js [nb]
// Run (3.5):    the same two with PKP_E2E_LINE=stable-3_5_0 in front
const {forEachApp, launch, signIn, record, serverLog} = require('../../../probe');

const NB = process.argv.slice(2).includes('nb');

forEachApp(async (app) => {
    if (app.name !== 'ojs') return; // the publication fee exists only on a journal
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet');
    const L = require('./lib');
    const facts = {line: app.line || 'main', mode: NB ? 'nb' : 'walk'};
    const step = async (name, fn) => {
        try {
            facts[name] = await fn();
        } catch (e) {
            facts[name] = {failed: String(e.stack || e).split('\n').slice(0, 5).join(' | ')};
        }
        console.log(`[fact] ${name}: ${JSON.stringify(facts[name]).slice(0, 2500)}`);
    };
    const log = serverLog(app);
    const from = log.mark();
    const {page, close} = await launch(app);
    page.on('dialog', (d) => d.accept().catch(() => {}));
    try {
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        await step('setup payments', () => L.setUpPayments(page, app, {currency: 'USD', instructions: 'Pay by bank transfer.'}));
        await step('setup apc', () => L.setApc(page, app, 50));
        if (NB) {
            await step('nb participants (15)', () => L.participants(page, app, 15));
            await step('nb paid (15)', () => L.saveFee(page, app, 15, 'Paid', 'nb-paid'));
            await step('nb list after paid', () => L.paymentsList(page, app, 'nb-paid'));
            await step('nb unpaid (15)', () => L.saveFee(page, app, 15, 'Unpaid', 'nb-unpaid'));
            await step('nb list after unpaid', () => L.paymentsList(page, app, 'nb-unpaid'));
            await step('nb waived (15)', () => L.saveFee(page, app, 15, 'Waived', 'nb-waived'));
            await step('nb list after waived', () => L.paymentsList(page, app, 'nb-waived'));
        } else {
            await step('a remove author (5)', () => L.removeParticipant(page, app, 5, 'Diaga Diouf'));
            await step('a paid (5)', () => L.saveFee(page, app, 5, 'Paid', 'a-paid'));
            await step('a list', () => L.paymentsList(page, app, 'a'));
            await step('a publish window (5)', () => L.publishWindow(page, app, 5, 'a'));
            await step('b submit', () => L.submitArticle(page, app, 'lt31a editor'));
            const own = facts['b submit'].id;
            await step('b participants', () => L.participants(page, app, own));
            await step('b paid', () => L.saveFee(page, app, own, 'Paid', 'b-paid'));
            await step('c waived (6)', () => L.saveFee(page, app, 6, 'Waived', 'c-waived'));
            await step('c remove author (6)', () => L.removeParticipant(page, app, 6, 'Dana Phillips'));
            await step('c list before', () => L.paymentsList(page, app, 'c-before'));
            await step('c paid (6)', () => L.saveFee(page, app, 6, 'Paid', 'c-paid'));
            await step('c list after', () => L.paymentsList(page, app, 'c-after'));
            await step('stored before d', () => L.stored(app));
            await step('d assign author (5)', () => L.assignParticipant(page, app, 5, {role: 'Author', search: 'Diouf', name: 'Diaga Diouf'}));
            await step('d paid (5)', () => L.saveFee(page, app, 5, 'Paid', 'd-paid'));
            await step('d list', () => L.paymentsList(page, app, 'd'));
        }
        await step('stored', () => L.stored(app));
        facts.serverErrors = log.since(from);
    } finally {
        record(NB ? 'nb-facts' : 'facts', facts);
        await close();
    }
});
