// The same mistake in another place, for the reach in docs/issues/U21-A34-submit-fails-disabled-editor-on-draft.md:
// the manager disables Stephanie Berardo's account, an editor of the submission under review below, and a reviewer
// of it submits their review. On a freshly reset dataset install, OJS or OMP, from the repo root:
//   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/review-submit.js
// Records facts, asserts nothing.
const {forEachApp, launch, signIn, screen, shot, record, serverLog, sql} = require('../../../probe');
const L = require('./lib.js');

// "Sodium butyrate improves growth performance of weaned piglets…": round 1, editors dbarnes, dbuskins, sberardo.
const ID = 12, REVIEWER = 'jjanssen';

forEachApp(async (app) => {
    if (app.name !== 'ojs') return;
    const facts = {app: app.name, line: app.line || 'main'};
    const fact = (name, value) => {
        facts[name] = value;
        record('review-facts', facts);
        console.log(`[${app.name}] review ${name}: ${JSON.stringify(value)}`);
    };
    const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js');
    const {page, close} = await launch(app);
    try {
        await signIn(page, 'rvaca', {contextPath: app.contextPath});
        fact('disabled', await L.disableUser(page, app, 'Stephanie Berardo'));
        const since = new Date();
        await signIn(page, REVIEWER, {contextPath: app.contextPath});
        const wizard = new ReviewWizardPage(page, app.contextPath);
        await wizard.goto(ID);
        await wizard.accept();
        await wizard.continueToStep3();
        await wizard.typeComments('A review for the hk23d walk.');
        const options = await wizard.recommendationOptions().catch(() => []);
        const pick = options.find((o) => /Accept/.test(o));
        if (pick) await wizard.chooseRecommendation(pick);
        const log = serverLog(app), from = log.mark();
        const answer = page.waitForResponse((r) => /save-?step/i.test(r.url()) && r.request().method() === 'POST', {timeout: 30_000}).catch(() => null);
        await wizard.submitReview().catch((e) => fact('submitError', L.flat(e.message, 200)));
        const r = await answer;
        fact('answer', r && {status: r.status(), body: L.flat(await r.text().catch(() => null), 200)});
        await L.sleep(3000);
        record('review-submitted', await screen(page));
        await shot(page, 'review-submitted').catch(() => {});
        fact('screen', L.flat((await screen(page)).text.main, 500));
        fact('serverLog', log.since(from).map((x) => L.flat(x, 300)).slice(0, 6));
        const mail = {};
        for (const u of ['dbarnes', 'dbuskins', 'sberardo']) mail[u] = await L.mails(app, u, since, ['Sodium butyrate']);
        fact('mail', mail);
        fact('stored', sql(app, `SELECT date_completed IS NOT NULL, step FROM review_assignments ra JOIN users u ON u.user_id = ra.reviewer_id WHERE submission_id = ${ID} AND username = '${REVIEWER}'`).trim());
    } finally {
        await close();
    }
});
