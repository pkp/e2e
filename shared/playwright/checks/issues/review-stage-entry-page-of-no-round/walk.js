// U71 OMP7 with U24 A6 issue walk: the review stage's own side-menu entry ("Review" on a journal,
// "Internal Review" / "External Review" on a press), pressed instead of one of its rounds, opens a
// page that belongs to no round, and the page's script fails. On PKP's default test dataset (a
// dataset fleet, harness.md "Dataset fleets"), journal or press `publicknowledge`. The kit builds
// nothing. A preprint server has no review stage: nothing to walk on OPS.
//
// MODE=walk (default), per case (OJS 12 "Review"; OMP 17 "Internal Review", OMP 2 "External Review"):
//   1 sign in as dbarnes, open the submission from the dashboard; 2 press the stage's entry;
//   3 "Add Reviewer"; 4 "Upload" beside "Revisions Uploaded"; 5 "Upload/Select Files" beside
//   "Files for Review" (each window read and closed); 6 press "Production"; 7 press the stage's
//   entry again;
//   8 sign in as the author, open it from My Submissions; 9 press the entry; 10 reload the page;
//   11 press "Production"; 12 press the stage's entry again.
// MODE=nb, the neighbour alone (with a fix in and out), every step recorded, none throwing:
//   a review stage without a round (OJS 4 "Review", OMP 16 "Internal Review"), editor and author:
//     the entry is still a page of its own;
//   a round's entry pressed from "Submission", its three windows opened ("Add Reviewer", "Upload",
//     "Upload/Select Files"), and the round opened by its address (OJS 12, OMP 17);
//   the stage's key typed on a submission that has left the stage (OJS 3, OMP 1) and a group's
//     key typed (`publication`, OJS 12).
// MODE=back, the way back (with no fix in): the walk's cases, as the editor and as the author, the
//   stage's entry pressed once and again (are the rounds listed under it in view after each
//   press?), then "Review Round 1" pressed with no reload in between; the same after a press
//   from "Production", then the round left and pressed again; the round pressed after a reload of
//   the stage's page, and reloaded; and what a submission past review lists on opening (OJS 3, OMP 1).
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   PROBE_FEATURE=<feature> PROBE_AGENT=<id> ONLY=ojs,omp node bin/probe.js all shared/playwright/checks/issues/review-stage-entry-page-of-no-round/walk.js
//               MODE=nb PROBE_RUN=nb … the same
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front, with the 3.5 fleet's feature.
// Facts: .reports/<feature>/<id>/entry-facts-<mode>[-<run>]-<app>.json
const {forEachApp, launch, signIn, screen, shot, record, idle} = require('../../../probe');
const H = require('./lib.js');
const W = {flat: H.flat};

const MODE = process.env.MODE || 'walk';
const CASES = {
    ojs: {
        walk: [{key: 'review', id: 12, entry: 'Review', author: 'lchristopher'}],
        nb: [
            {key: 'noRound', id: 4, author: 'cmontgomerie', ops: [['press', 'Review']], both: true},
            {key: 'round', id: 12, ops: [['press', 'Submission'], ['press', 'Review Round 1'], ['addReviewer'], ['file', 'Upload'], ['file', 'Upload/Select Files'], ['typedRound', 3]]},
            {key: 'leftStage', id: 3, ops: [['typed', 'workflow_3'], ['press', 'Review']]},
            {key: 'group', id: 12, ops: [['typed', 'publication']]},
        ],
    },
    omp: {
        walk: [
            {key: 'internal', id: 17, entry: 'Internal Review', author: 'msmith'},
            {key: 'external', id: 2, entry: 'External Review', author: 'afinkel'},
        ],
        nb: [
            {key: 'noRound', id: 16, author: 'mpower', ops: [['press', 'Internal Review']], both: true},
            {key: 'round', id: 17, ops: [['press', 'Submission'], ['press', 'Review Round 1'], ['addReviewer'], ['file', 'Upload'], ['file', 'Upload/Select Files'], ['typedRound', 2]]},
            {key: 'leftStage', id: 1, ops: [['typed', 'workflow_3'], ['press', 'External Review']]},
        ],
    },
};

forEachApp(async (app) => {
    const cases = (CASES[app.name] || {})[MODE === 'back' ? 'walk' : MODE] || [];
    if (!cases.length) { console.log(`[entry ${app.name} ${MODE}] nothing to walk on this app`); return; }
    const o = {app: app.name, line: app.line || 'main', mode: MODE};
    const {page, close} = await launch(app);
    const errors = H.watchErrors(page);
    let n = 0;
    const snap = async (name) => {
        const data = await screen(page).catch((e) => ({url: page.url(), error: W.flat(e.message)}));
        const id = `entry-${MODE}-${String(++n).padStart(2, '0')}-${name}`;
        record(id, data);
        await shot(page, id).catch(() => {});
    };
    // One step: run `fn`, then read the workflow's state and the console errors the step logged.
    const step = async (key, fn) => {
        try {
            const did = await fn();
            o[key] = {...(did === undefined ? {} : {did}), ...(await H.state(page)), console: errors.take()};
        } catch (e) {
            o[key] = {threw: W.flat(e.message, 400), console: errors.take()};
        }
        await snap(key).catch(() => {});
        console.log(`[entry ${app.name} ${MODE}] ${key}`, JSON.stringify(o[key]).slice(0, 1800));
        return o[key];
    };
    try {
        for (const c of cases) {
            o[`${c.key}Rounds`] = H.rounds(app, c.id);
            if (MODE === 'back') {
                for (const who of ['dbarnes', c.author]) {
                    const author = who !== 'dbarnes';
                    const tag = `${c.key}-${author ? 'author' : 'editor'}`;
                    const roundsInView = async () => H.roundsUnder(await H.menu(page), c.entry);
                    const press = (label) => async () => ({pressed: await H.pressUnder(page, c.entry, label), rounds: await roundsInView()});
                    await signIn(page, who);
                    errors.take();
                    await step(`${tag}-1-opens`, async () => { await H.open(page, app, c.id, {author}); return {rounds: await roundsInView()}; });
                    await step(`${tag}-2-pressed`, press(null));
                    await step(`${tag}-3-pressedAgain`, press(null));
                    await step(`${tag}-4-round`, press('Review Round 1'));
                    await step(`${tag}-5-production`, async () => ({pressed: await H.pressEntry(page, 'Production'), rounds: await roundsInView()}));
                    await step(`${tag}-6-pressed`, press(null));
                    await step(`${tag}-7-pressedAgain`, press(null));
                    await step(`${tag}-8-round`, press('Review Round 1'));
                    await step(`${tag}-9-production`, async () => ({pressed: await H.pressEntry(page, 'Production'), rounds: await roundsInView()}));
                    await step(`${tag}-10-round`, press('Review Round 1'));
                    await step(`${tag}-11-pressed`, press(null));
                    await step(`${tag}-12-reloaded`, async () => { await H.reload(page); return {rounds: await roundsInView()}; });
                    await step(`${tag}-13-round`, press('Review Round 1'));
                    await step(`${tag}-14-reloaded`, async () => { await H.reload(page); return {rounds: await roundsInView()}; });
                }
                continue;
            }
            if (MODE === 'walk') {
                await signIn(page, 'dbarnes');
                errors.take();
                await step(`${c.key}-1-editorOpens`, () => H.open(page, app, c.id));                 // 1
                await step(`${c.key}-2-editorPresses`, () => H.pressEntry(page, c.entry));           // 2
                await step(`${c.key}-3-addReviewer`, () => H.addReviewer(page));                     // 3
                await step(`${c.key}-4-upload`, () => H.fileWindow(page, 'Upload'));                 // 4
                await step(`${c.key}-5-selectFiles`, () => H.fileWindow(page, 'Upload/Select Files')); // 5
                await step(`${c.key}-6-editorPressesLater`, () => H.pressEntry(page, 'Production')); // 6
                await step(`${c.key}-7-editorPressesAgain`, () => H.pressEntry(page, c.entry));      // 7
                await signIn(page, c.author);
                errors.take();
                await step(`${c.key}-8-authorOpens`, () => H.open(page, app, c.id, {author: true})); // 8
                await step(`${c.key}-9-authorPresses`, () => H.pressEntry(page, c.entry));           // 9
                await step(`${c.key}-10-authorReloads`, () => H.reload(page));                       // 10
                await step(`${c.key}-11-authorPressesLater`, () => H.pressEntry(page, 'Production')); // 11
                await step(`${c.key}-12-authorPressesAgain`, () => H.pressEntry(page, c.entry));     // 12
                continue;
            }
            for (const who of c.both ? ['dbarnes', c.author] : ['dbarnes']) {
                const author = who !== 'dbarnes';
                const tag = `${c.key}-${author ? 'author' : 'editor'}`;
                await signIn(page, who);
                errors.take();
                await step(`${tag}-opens`, () => H.open(page, app, c.id, {author}));
                let i = 0;
                for (const [op, arg] of c.ops) {
                    const name = `${tag}-${++i}-${op}`;
                    if (op === 'press') await step(name, () => H.pressEntry(page, arg));
                    if (op === 'addReviewer') await step(name, () => H.addReviewer(page));
                    if (op === 'file') await step(`${name}-${/Select/.test(arg) ? 'select' : 'upload'}`, () => H.fileWindow(page, arg));
                    if (op === 'typed') await step(name, () => H.open(page, app, c.id, {author, key: arg}));
                    if (op === 'typedRound') {
                        const round = o[`${c.key}Rounds`].find((r) => r.stageId === arg);
                        await step(name, () => H.open(page, app, c.id, {author, key: `workflow_${arg}_${round && round.id}`}));
                    }
                }
            }
        }
        if (MODE === 'back') {
            const [id, entry] = app.name === 'ojs' ? [3, 'Review'] : [1, 'External Review'];
            await signIn(page, 'dbarnes');
            errors.take();
            await step('pastReview-1-opens', async () => { await H.open(page, app, id); return {rounds: H.roundsUnder(await H.menu(page), entry)}; });
        }
    } catch (e) {
        o.error = W.flat(e.stack || e.message, 800);
        await snap('error').catch(() => {});
    } finally {
        record(`entry-facts-${MODE}`, o);
        await idle(page).catch(() => {});
        await close();
    }
});
