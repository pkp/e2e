// The walk of docs/issues/U26-A16-revisions-and-review-fail-disabled-editor.md (U26 A16, U28 A25): an editor assigned
// to a submission has a disabled account; a reviewer's "Submit Review" and an author's "Upload revisions" fail on the
// server though the review and the file go in. On PKP's default test dataset (harness.md "Dataset fleets"), OJS and
// OMP; a preprint server has no review stage. The kit builds nothing. Helpers: ./lib.js. Records facts, asserts nothing.
//
// MODE=steps (default)  the report's Steps, OMP's two preconditions first; then the author's second try and the way round
// MODE=way              OJS: the way round that lasts: the account enabled, the editor removed from the submission, the
//                       account disabled again; then a second upload
// MODE=nb               the neighbour, runs alone: the Steps with every account enabled
//
// Reset before each:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):  MODE=steps PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs,omp shared/playwright/checks/issues/revisions-review-fail-disabled-editor/walk.js
// Run (3.5):   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front, with the 3.5 fleet's feature.
// Facts: .reports/<feature>/<id>/facts-<mode>[-<run>]-<app>.json
const {forEachApp, launch, signIn, screen, shot, record, serverLog, sql} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'steps';
const CASES = {
    ojs: {
        off: ['Stephanie Berardo'], reviewer: 'jjanssen', reviewerName: 'Julie Janssen', recommendation: 'Accept Submission',
        review: 12, reviewTitle: 'Sodium butyrate improves growth performance', author: 'lkumiega', revise: 13, reviseTitle: 'Hydrologic Connectivity in the Edwards Aquifer',
        component: 'Article Text', editors: ['dbuskins', 'sberardo', 'dbarnes', 'rvaca'], first: true,
    },
    omp: {
        off: ['David Buskins'], reviewer: 'jjanssen', reviewerName: 'Julie Janssen', recommendation: null,
        review: 17, reviewTitle: 'Open Development: Networked Innovations', author: 'fperini', revise: 9, reviseTitle: 'Enabling Openness',
        component: 'Book Manuscript', editors: ['dbuskins', 'dbarnes', 'rvaca'], first: false, prepare: true,
    },
};

forEachApp(async (app) => {
    const c = CASES[app.name];
    if (!c) { console.log(`[${app.name} ${MODE}] nothing to walk`); return; }
    const o = {app: app.name, line: app.line || 'main', mode: MODE};
    const {page, close} = await launch(app);
    page.on('dialog', (d) => d.accept().catch(() => {}));
    const log = serverLog(app);
    let n = 0;
    const snap = async (name) => { const id = `${MODE}-${String(++n).padStart(2, '0')}-${name}`; record(id, await screen(page).catch((e) => ({url: page.url(), error: L.flat(e.message)}))); await shot(page, id).catch(() => {}); };
    const step = async (key, fn) => {
        const from = log.mark();
        try { o[key] = await fn(); } catch (e) { o[key] = {threw: L.flat(e.message, 500)}; }
        await snap(key);
        const lines = log.since(from).filter((x) => /exception|fatal|\[5\d\d\]/i.test(x)).map((x) => L.flat(x, 330)).slice(0, 5);
        if (lines.length) o[`${key}-serverLog`] = lines;
        record(`facts-${MODE}`, o);
        console.log(`[${app.name} ${o.line} ${MODE}] ${key}: ${JSON.stringify(o[key]).slice(0, 1800)}${lines.length ? `\n    log: ${lines[0]}` : ''}`);
    };
    const as = (user) => signIn(page, user, {contextPath: app.contextPath});
    const upload = (key, name) => step(key, async () => {
        const since = new Date();
        await L.openWorkflow(page, app, c.revise, {author: true});
        const out = await L.uploadRevision(page, c.component, name);
        await snap(`${key}-attached`);
        if (out.continueEnabled) out.finished = await L.finishUpload(page);
        out.mail = await L.mails(app, [...c.editors, c.author], since, c.reviseTitle);
        await L.openWorkflow(page, app, c.revise, {author: true});
        return {...out, listed: await L.revisionRows(page), box: await L.roundBox(page)};
    });
    try {
        if (c.prepare) {
            await as('dbarnes');
            await step('prepare-assign', async () => { await L.openWorkflow(page, app, c.review); return L.assign(page, 'Series editor', 'David Buskins'); });
            await step('prepare-request', async () => { await L.openWorkflow(page, app, c.revise); return L.requestRevisions(page); });
        }
        const off = MODE === 'nb' ? [] : c.off;
        if (off.length) {
            await as('rvaca');
            for (const name of off) await step(`disable-${name.split(' ')[1]}`, () => L.disableUser(page, app, name));
        }
        o.order = sql(app, `select sa.submission_id, u.username, u.disabled from stage_assignments sa join users u using (user_id) where submission_id in (${c.review}, ${c.revise}) order by sa.submission_id, sa.stage_assignment_id`).split('\n');

        if (MODE === 'way') {
            if (app.name !== 'ojs') return;
            await as(c.author);
            await upload('upload-1', 'revision-1.txt');
            await as('rvaca');
            await step('enable', () => L.enableUser(page, app, c.off[0]));
            await step('remove', async () => { await L.openWorkflow(page, app, c.revise); const listed = await L.participants(page); return {listed, ...(await L.removeParticipant(page, c.off[0]))}; });
            await step('disable-again', () => L.disableUser(page, app, c.off[0]));
            await as(c.author);
            await upload('upload-2', 'revision-2.txt');
            return;
        }

        // Submitting a review
        await as(c.reviewer);
        await step('accept', async () => { const since = new Date(); return {...(await L.accept(page, app, c.review)), mail: await L.mails(app, c.editors, since, c.reviewTitle)}; });
        await step('submit-review', async () => {
            const since = new Date();
            return {...(await L.submitReview(page, app, {text: 'A review, hk30b.', recommendation: c.recommendation})), mail: await L.mails(app, c.editors, since, c.reviewTitle)};
        });
        await step('review-reopened', async () => { await L.wizardPage(page, app).goto(c.review); await L.sleep(2500); return L.reviewState(page); });
        await step('reviewer-tasks', () => L.tasks(page));
        await as('dbarnes');
        await step('review-editor', async () => {
            await L.openWorkflow(page, app, c.review);
            return {row: await L.reviewerRow(page, c.reviewerName), participants: await L.participants(page), history: (await L.history(page)).slice(0, 8)};
        });

        // Uploading revisions
        if (c.first) {
            await as(c.author);
            await upload('upload-1', 'revision-1.txt');
            await as('dbarnes'); // signs in since the notice, and opens the submission
            await step('editor-opens', async () => { await L.openWorkflow(page, app, c.revise); return {listed: await L.revisionRows(page)}; });
        }
        await as(c.author);
        await upload('upload-2', 'revision-2.txt');
        await as('dbarnes');
        await step('revise-editor', async () => {
            await L.openWorkflow(page, app, c.revise);
            return {listed: await L.revisionRows(page), box: await L.roundBox(page), history: (await L.history(page)).slice(0, 8)};
        });

        if (MODE === 'steps') {
            await as(c.author);
            await upload('upload-again', 'revision-2.txt');
            await as('rvaca');
            await step('manager-participants', async () => { await L.openWorkflow(page, app, c.revise); return L.participants(page); });
            await step('enable', () => L.enableUser(page, app, c.off[0]));
            await as(c.author);
            await upload('upload-enabled', 'revision-3.txt');
        }
    } finally {
        record(`facts-${MODE}`, o);
        await close();
    }
});
