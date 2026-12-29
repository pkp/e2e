// Issue report docs/issues/pkp-lib-10421-articles-report-last-modified-stays.md (pkp/pkp-lib#10421):
// "Last modified" in the "Articles Report" (OMP "Monograph Report") does not follow the work done on a submission.
//
// On PKP's default test dataset, `publicknowledge`, through the screens (the kit builds nothing):
//   1  dbarnes: Statistics › Reports › the report; "Last modified" of the submission (OJS 12, OMP 2)
//   2  the reviewer (jjanssen; alzacharia) accepts, writes a comment and submits the review
//   3  dbarnes: "Upload" at "Revisions Uploaded", one PDF
//   4  "Accept Submission", "Record Decision"
//   5  the report again
//   control  "Unassign Reviewer" on another submission (OJS 20, OMP 16); its "Last modified"
//   Beside each step, read only: the submission's address under /api/v1, `lastModified` and `dateLastActivity`.
//   OPS has no reports: "Decline Submission" on preprint 1, the same address before and after.
// MODE=decline (alone; OJS, OMP): "Decline Submission" on a new submission (OJS 4, OMP 3), its dates before and after.
// MODE=nb (the neighbour alone, what a fix must leave as it is; OJS, OMP): a file uploaded to the Production stage
//   of a published item (OJS 17, OMP 14); its OAI-PMH datestamp and `lastModified` before and after, and the
//   report's file kept, to compare every other column with the fix in and out.
//
// Reset first:  npm run fleet-prep -- --feature issues-lt29a --dataset 1 --reset
// Run (main):   PROBE_FEATURE=issues-lt29a PROBE_AGENT=lt29a node bin/probe.js all shared/playwright/checks/issues/articles-report-last-modified-stays/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=issues-lt29a-3_5 PROBE_AGENT=lt29a node bin/probe.js all <this file>
// Facts: .reports/<feature>/lt29a/facts[-<run>]-<app>.json
const {forEachApp, launch, signIn, signOut, screen, shot, record, outFile} = require('../../../probe');
const L = require('./lib');

const NB = process.env.MODE === 'nb';
const DECLINE = process.env.MODE === 'decline';

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset)');
    const c = L.CASES[app.name];
    if (NB && !c.nb) return;
    const facts = {app: app.name, line: app.line || 'main', mode: process.env.MODE || 'steps'};
    const step = async (k, fn) => {
        try { facts[k] = await fn(); } catch (e) { facts[k] = {error: L.flat(e.stack || e.message, 500)}; await shot(page, `error-${k.replace(/\W+/g, '-')}`).catch(() => {}); }
        console.log(`[fact] ${app.name} ${k}: ${L.flat(JSON.stringify(facts[k]), 900)}`);
    };
    const report = (name, ids) => async () => L.dates(await L.downloadReport(app, c.report, name, outFile(`${name}-${app.name}.csv`)), ids);
    const {page, close} = await launch(app);
    const editor = () => signIn(page, 'dbarnes', {contextPath: app.contextPath});
    try {
        if (NB) {
            await step('nb report before', report('nb-before', [c.nb.id]));
            await step('nb datestamp before', () => L.oaiDatestamp(app, c.nb.oai));
            await editor();
            await step('nb api before', () => L.apiDates(page, app, c.nb.id));
            await step('nb upload', async () => { await L.openWorkflow(page, app, c.nb.id, 'workflow_5'); return L.uploadFile(page, c.component, 'lt29a-nb.pdf'); });
            await step('nb api after', () => L.apiDates(page, app, c.nb.id));
            await step('nb datestamp after', () => L.oaiDatestamp(app, c.nb.oai));
            await step('nb report after', report('nb-after', [c.nb.id]));
            return;
        }
        if (DECLINE && c.report) {
            await step('decline report before', report('decline-before', [c.declined]));
            await editor();
            await step('decline api before', () => L.apiDates(page, app, c.declined));
            await step('decline', async () => { await L.openWorkflow(page, app, c.declined); return L.decide(page, 'Decline Submission'); });
            await step('decline api after', () => L.apiDates(page, app, c.declined));
            await step('decline report after', report('decline-after', [c.declined]));
            return;
        }
        if (!c.report) {
            await editor();
            await step('api before', () => L.apiDates(page, app, c.id));
            await step('decline', async () => { await L.openWorkflow(page, app, c.id); return L.decide(page, 'Decline Submission'); });
            await step('api after decline', () => L.apiDates(page, app, c.id));
            return;
        }
        const ids = [c.id, c.control.id];
        await step('1 report', report('1-report', ids));
        await editor();
        await step('1 api', () => L.apiDates(page, app, c.id));
        await signOut(page);
        await signIn(page, c.reviewer, {contextPath: app.contextPath});
        await step('2 review', () => L.completeReview(page, app, c));
        record('2-review', await screen(page));
        await signOut(page);
        await editor();
        await step('2 api', () => L.apiDates(page, app, c.id));
        await L.sleep(2000);
        await step('3 upload', async () => { await L.openWorkflow(page, app, c.id); return L.uploadFile(page, c.component, 'lt29a-revision.pdf'); });
        record('3-uploaded', await screen(page));
        await shot(page, '3-uploaded');
        await step('3 api', () => L.apiDates(page, app, c.id));
        await L.sleep(2000);
        await step('4 accept', async () => { await L.openWorkflow(page, app, c.id); return L.decide(page, 'Accept Submission'); });
        record('4-accepted', await screen(page));
        await step('4 api', () => L.apiDates(page, app, c.id));
        await step('5 report', report('5-report', ids));
        await step('control unassign', async () => { await L.openWorkflow(page, app, c.control.id); return L.unassign(page, c.control.reviewer); });
        await step('control api', () => L.apiDates(page, app, c.control.id));
        await step('control report', report('6-report-control', ids));
    } finally {
        record('facts', facts);
        await close();
    }
});
