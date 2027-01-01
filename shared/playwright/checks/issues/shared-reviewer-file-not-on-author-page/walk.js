// pkp/pkp-lib#12989: a reviewer's file the editor attaches to the decision letter is listed nowhere
// for the author of an anonymous review
// (docs/issues/pkp-lib-12989-shared-reviewer-file-not-on-author-page.md).
//
// On PKP's default test dataset, freshly loaded, MODE picks one of:
//   walk  (default) the report's steps: the reviewer uploads a file and submits; the editor records
//         "Request Revisions" with that file attached; the author opens the submission and the letter.
//   nb    the neighbour of the fix: a second reviewer uploads a file the editor does not attach. The
//         author's page is read before the decision and after it: only the attached file may ever
//         show. On OMP also an Internal Review round.
//   open  the control: the same steps after the editor sets the review's type to "Open".
//
//   PROBE_FEATURE=<dataset fleet's feature> PROBE_AGENT=<id> [MODE=nb] [PROBE_RUN=<tag>] \
//     node bin/probe.js ojs,omp shared/playwright/checks/issues/shared-reviewer-file-not-on-author-page/walk.js
// A stable version: PKP_E2E_LINE=stable-3_5_0 (or stable-3_4_0, MODE=walk) in front.
const {forEachApp, launch, signIn, signOut, record, shot, sql, serverLog} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'walk';
const FILE = 'lr0101h-notes-on-tables.txt';
const KEPT = 'lr0101h-for-the-editor-only.txt';

forEachApp(async (app) => {
    if (app.name === 'ops') return; // a preprint server has no review stage
    const C = L.CASES[app.name];
    const out = {mode: MODE, line: app.line, steps: {}};
    const log = serverLog(app);
    const from = log.mark();
    const {page, close} = await launch(app);
    const as = async (user, fn) => {
        await signIn(page, user);
        const r = await fn();
        return r;
    };
    const step = async (name, fn) => {
        out.steps[name] = await fn();
        record(MODE, out);
        console.log(`[${app.name} ${MODE}] ${name}: ${L.flat(JSON.stringify(out.steps[name]), 700)}`);
    };
    const round = async (c, tag, files) => {
        const since = new Date();
        await step(`${tag}-reviewer`, () => as(c.reviewer, () => L.review(page, app, c.id, FILE)));
        if (MODE === 'nb') {
            if (tag === 'main') await step(`${tag}-second-reviewer`, () => as(C.second.reviewer, () => L.review(page, app, c.id, KEPT)));
            await step(`${tag}-author-before`, () => as(c.author, () => L.readAuthorPage(page, app, c.id, files)));
        }
        await step(`${tag}-editor`, () => as('dbarnes', () => L.requestRevisions(page, app, c.id, c.stage, FILE)));
        await step(`${tag}-author`, () => as(c.author, () => L.readAuthorPage(page, app, c.id, files)));
        await shot(page, `${MODE}-${tag}-author`);
        if (MODE === 'open') {
            await step(`${tag}-read-review`, () => L.readOpenReview(page));
            await shot(page, `${MODE}-${tag}-read-review`);
        } else {
            await step(`${tag}-letter`, () => L.readLetter(page));
            await shot(page, `${MODE}-${tag}-letter`);
        }
        await step(`${tag}-mail`, () => L.readMail(app, c.author, since));
        // what the decision stored: the flag that marks a reviewer's file as shared with the author
        out.steps[`${tag}-stored`] = sql(app, `select submission_file_id, viewable from submission_files where submission_id = ${c.id} and file_stage = 5 order by 1`);
        record(MODE, out);
    };
    try {
        if (MODE === 'open') await step('make-open', () => as('dbarnes', () => L.makeReviewOpen(page, app, C.main.id, C.main.stage, C.main.reviewerName)));
        await round(C.main, 'main', MODE === 'nb' ? [FILE, KEPT] : [FILE]);
        if (MODE === 'nb' && C.internal) await round(C.internal, 'internal', [FILE]);
        await signOut(page).catch(() => {});
    } catch (e) {
        out.failed = L.flat(e.stack || e.message, 1500);
        console.log(`[${app.name} ${MODE}] FAILED ${out.failed}`);
        await shot(page, `${MODE}-failed`).catch(() => {});
        process.exitCode = 1;
    } finally {
        out.serverErrors = log.since(from).slice(0, 10);
        record(MODE, out);
        console.log(`[${app.name} ${MODE}] server errors: ${out.serverErrors.length}; stored: ${JSON.stringify(Object.entries(out.steps).filter(([k]) => /stored/.test(k)))}`);
        await close();
    }
});
