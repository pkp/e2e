// pkp/pkp-lib#12035: an editor limited to recommendations cannot open a new review round
// (docs/issues/pkp-lib-12035-recommending-editor-cannot-open-round.md).
//
// On PKP's default test dataset, through the screens. `minoue` is assigned "Only allowed to
// recommend" to OJS submission 2 (Review, Round 1) and OMP book 6 (Internal Review, Round 1),
// beside editors who can decide:
//   minoue opens the submission and looks for "Create New Review Round" (offered: presses it and
//   records it); dbarnes presses the same button, which gives the page's address, and records
//   nothing; minoue opens that address. On OMP, dbarnes then sends the book to External Review and
//   the same is walked there.
// MODE=nb, the neighbours a fix must leave alone, on a freshly reset install: the deciding editors'
// buttons, minoue's other buttons and the addresses of the other decisions, a declined submission,
// the Submission stage for a recommending editor, and (OJS) a published submission's header.
// MODE=wr, the way round, on a freshly reset install: `rvaca`, a manager with no assignment on the
// submission, opens the round in the limited editor's place and records it.
//
// Run (the fleet freshly reset to the dataset), PROBE_FEATURE the dataset fleet's feature:
//   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js <ojs|omp> shared/playwright/checks/issues/recommending-editor-cannot-open-round/walk.js
//   MODE=nb PROBE_RUN=nb-out … the same command
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 … the same command
const {forEachApp, launch, signIn, screen, shot, record} = require('../../../probe');
const L = require('./lib.js');

const NB = process.env.MODE === 'nb';
const WR = process.env.MODE === 'wr';
const BUTTON = 'Create New Review Round';
const SUBMISSION = {ojs: 2, omp: 6};

forEachApp(async (app) => {
    if (!SUBMISSION[app.name]) return; // a preprint server has no review stage
    const id = SUBMISSION[app.name];
    const {page, close} = await launch(app);
    const out = {};
    const snap = async (name) => { record(name, await screen(page).catch((e) => ({error: String(e.message)}))); await shot(page, name).catch(() => {}); };
    const as = async (user, sid, name) => {
        await signIn(page, user, {contextPath: app.contextPath});
        await L.openWorkflow(page, app, sid);
        await snap(name);
        return L.readWorkflow(page);
    };

    /** The Steps on the round the submission is in. */
    const round = async (key) => {
        const o = (out[key] = {roundsBefore: L.rounds(app, id)});
        o.minoue = await as('minoue', id, `${key}-1-minoue`);
        o.minouePress = await L.pressDecision(page, BUTTON);
        if (o.minouePress.onWizard) {
            await snap(`${key}-2-minoue-decision-page`);
            o.minoueRecorded = await L.throughWizard(page);
            await snap(`${key}-2-minoue-recorded`);
            await L.openWorkflow(page, app, id);
            o.minoueAfter = await L.readWorkflow(page);
            await snap(`${key}-2-minoue-after`);
        }
        o.dbarnes = await as('dbarnes', id, `${key}-3-dbarnes`);
        o.dbarnesPress = await L.pressDecision(page, BUTTON);
        await snap(`${key}-3-dbarnes-decision-page`);
        await signIn(page, 'minoue', {contextPath: app.contextPath});
        if (o.dbarnesPress.onWizard) o.minoueAddress = await L.readDecisionAddress(page, app, o.dbarnesPress.address);
        await snap(`${key}-4-minoue-address`);
        o.roundsAfter = L.rounds(app, id);
        for (const [k, v] of Object.entries(o)) console.log(`[${app.name} ${key}] ${k}: ${JSON.stringify(v)}`);
    };

    /** The neighbours. */
    const neighbours = async () => {
        out.dbarnes = await as('dbarnes', id, 'nb-1-dbarnes');
        const consts = await page.evaluate(() => Object.fromEntries(Object.entries(window.pkp.const).filter(([k]) => /^DECISION_/.test(k))));
        out.dbuskins = await as('dbuskins', id, 'nb-2-dbuskins');
        out.minoue = await as('minoue', id, 'nb-3-minoue');
        const roundId = L.rounds(app, id).pop().id;
        const others = app.name === 'omp'
            ? ['DECISION_ACCEPT_INTERNAL', 'DECISION_DECLINE_INTERNAL', 'DECISION_PENDING_REVISIONS_INTERNAL', 'DECISION_CANCEL_INTERNAL_REVIEW_ROUND', 'DECISION_EXTERNAL_REVIEW']
            : ['DECISION_ACCEPT', 'DECISION_DECLINE', 'DECISION_PENDING_REVISIONS', 'DECISION_RESUBMIT', 'DECISION_CANCEL_REVIEW_ROUND'];
        for (const name of others) {
            if (consts[name] === undefined) { out[`address ${name}`] = 'no such constant on the page'; continue; }
            const r = await L.readDecisionAddress(page, app, `/index.php/${app.contextPath}/en/decision/record/${id}?decision=${consts[name]}&reviewRoundId=${roundId}`);
            out[`address ${name}`] = `${r.status} ${r.main}`;
        }
        const first = {ojs: 4, omp: 8}[app.name];
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        out.assigned = await L.assignLimited(page, app, first, app.name === 'omp' ? 'Series editor' : 'Section editor', 'Minoti Inoue').catch((e) => ({error: L.flat(e.message)}));
        out.submissionStage = await as('minoue', first, 'nb-4-minoue-submission-stage');
        if (app.name === 'ojs') out.published = await as('sberardo', 1, 'nb-5-sberardo-published');
        await as('dbarnes', id, 'nb-6-dbarnes-before-decline');
        out.declinePress = await L.pressDecision(page, 'Decline Submission');
        out.declined = await L.throughWizard(page);
        out.dbarnesDeclined = await as('dbarnes', id, 'nb-6-dbarnes-declined');
        out.minoueDeclined = await as('minoue', id, 'nb-7-minoue-declined');
        for (const [k, v] of Object.entries(out)) console.log(`[${app.name} nb] ${k}: ${JSON.stringify(v)}`);
    };

    /** The way round: a manager who is not assigned to the submission. */
    const wayRound = async () => {
        out.rvaca = await as('rvaca', id, 'wr-1-rvaca');
        out.participants = await page.evaluate(() => [...document.querySelectorAll('[data-cy="participant-manager"] li, [data-cy="participant-manager"] tr')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
        out.press = await L.pressDecision(page, BUTTON);
        if (out.press.onWizard) out.recorded = await L.throughWizard(page);
        await L.openWorkflow(page, app, id);
        out.after = await L.readWorkflow(page);
        await snap('wr-2-rvaca-after');
        out.rounds = L.rounds(app, id);
        for (const [k, v] of Object.entries(out)) console.log(`[${app.name} wr] ${k}: ${JSON.stringify(v)}`);
    };

    try {
        if (NB) await neighbours();
        else if (WR) await wayRound();
        else {
            await round(app.name === 'omp' ? 'internal' : 'review');
            if (app.name === 'omp') {
                await as('dbarnes', id, 'send-external-1');
                out.send = await L.pressDecision(page, 'Send to External Review');
                if (out.send.absent) out.send = await L.pressDecision(page, 'Send for External Review');
                out.sent = await L.throughWizard(page);
                console.log(`[omp send] ${JSON.stringify(out.send)} ${JSON.stringify(out.sent)}`);
                await round('external');
            }
        }
    } finally {
        record(NB ? 'nb-summary' : WR ? 'wr-summary' : 'summary', out);
        await close();
    }
});
