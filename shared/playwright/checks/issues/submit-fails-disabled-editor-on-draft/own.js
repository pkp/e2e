// The second path of docs/issues/U21-A34-submit-fails-disabled-editor-on-draft.md: Daniel Barnes, a "Journal
// editor" ("Press editor", "Preprint Server manager"), starts a submission and saves it for later; the manager
// disables that account, then finishes the draft and submits it. No address is typed on the way.
// On a freshly reset dataset install (or after walk.js, which leaves dbarnes enabled), from the repo root:
//   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/own.js
// Records facts, asserts nothing.
const {forEachApp, launch, signIn, screen, shot, record, serverLog} = require('../../../probe');
const L = require('./lib.js');

const TITLE = 'A draft its editor began hk23d', NOTE = 'Please see my note hk23d-own';

forEachApp(async (app) => {
    const COMMENT = `${NOTE}-${app.name}-${app.line || 'main'}.`;
    const facts = {app: app.name, line: app.line || 'main'};
    const fact = (name, value) => {
        facts[name] = value;
        record('own-facts', facts);
        console.log(`[${app.name}] own ${name}: ${JSON.stringify(value)}`);
    };
    const {page, close} = await launch(app);
    try {
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        const id = await L.beginAndLeave(page, app, TITLE);
        fact('id', id);
        await signIn(page, 'rvaca', {contextPath: app.contextPath});
        fact('disabled', await L.disableUser(page, app, 'Daniel Barnes'));
        const since = new Date();
        fact('row', await L.resumeDraft(page, app, TITLE, 'editorial?currentViewId=active'));
        fact('wizard', await L.fillToReview(page, app, COMMENT));
        record('own-review', await screen(page));
        const log = serverLog(app), from = log.mark();
        fact('submit', await L.submit(page));
        record('own-submitted', await screen(page));
        await shot(page, 'own-submitted').catch(() => {});
        fact('serverLog', log.since(from).map((x) => L.flat(x, 300)).slice(0, 6));
        await L.sleep(4000);
        fact('active', await L.findRow(page, app, 'editorial?currentViewId=active', TITLE));
        await L.openWorkflow(page, app, id);
        fact('participants', await L.participants(page));
        fact('discussions', await L.discussions(page));
        const mail = {};
        for (const u of ['rvaca', 'dbarnes', 'dbuskins', 'sberardo']) mail[u] = await L.mails(app, u, since, [COMMENT]);
        fact('mail', mail);
    } finally {
        await close();
    }
});
