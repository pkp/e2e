// PR review of pkp/pkp-lib#14115 (pkp-lib#14116, ojs#6324), beside the kept walk
// ../../issues/request-author-response-disabled-author-server-error/walk.js, run after it on the same
// dataset fleet (it leaves round A with its second author assigned and disabled, round B not asked).
//
//   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs extra.js      (and omp)
//
// ccOnly: round B's only author disabled, the page opened by its address, a CC typed: "Submit Request" is
//   refused and nothing goes to the CC (before the fix, by the code, it went to the CC alone and marked the round asked).
// oneOfTwo: round A's request goes out to the enabled author, not to the disabled one (OJS; OMP submission 16 still has
//   reviews due, so there the send is refused for that reason and only the page's "To" counts).
const {forEachApp, launch, signIn, record, shot, note, sql} = require('../../../probe');
const L = require('../../issues/request-author-response-disabled-author-server-error/lib');

const CASES = {
    ojs: {
        A: {id: 13, stageId: 3, enabled: 'lkumiega@mailinator.com', disabled: 'ccorino@mailinator.com'},
        B: {id: 10, stageId: 3, author: 'John Novak', email: 'jnovak@mailinator.com'},
    },
    omp: {
        A: {id: 16, stageId: 3, enabled: 'mpower@mailinator.com', disabled: 'aclark@mailinator.com'},
        B: {id: 12, stageId: 2, author: 'Laurent Elder', email: 'lelder@mailinator.com'},
    },
};
const SUBJECT = 'Request For Author Response To Reviewer Feedback';
const CC = 'cc-14116@mailinator.com';

forEachApp(async (app) => {
    const c = CASES[app.name];
    if (!c) return note(`${app.name}: no review stage`);
    const {RequestAuthorResponsePage} = require('../../../../../apps/ojs/playwright/pages/AuthorResponsePages.js');
    const ctx = {contextPath: app.contextPath};
    const ed = await launch(app);
    const mg = await launch(app);
    const asked = (round) => sql(app, `select setting_name || '=' || setting_value from review_round_settings where review_round_id = ${round}`);
    const count = (to, since) => app.mail.count({to, subject: SUBJECT, since}).catch((e) => String(e).slice(0, 200));
    try {
        await signIn(ed.page, 'dbarnes', ctx);
        await signIn(mg.page, 'rvaca', ctx);

        const roundB = L.roundId(app, c.B.id, c.B.stageId);
        const b = {disable: await L.disableUser(mg.page, app.contextPath, c.B.author, c.B.email)};
        b.open = await L.openRequestPage(ed.page, app, {byButton: false, id: c.B.id, stageId: c.B.stageId, round: roundB});
        const req = new RequestAuthorResponsePage(ed.page, null);
        await req.addCcBccButton().click();
        await req.ccInput().fill(CC);
        let since = new Date();
        b.submit = await L.submitRequest(ed.page);
        await L.sleep(3000);
        b.mailToCc = await count(CC, since);
        b.asked = asked(roundB);
        await shot(ed.page, 'ccOnly');
        b.enable = await L.disableUser(mg.page, app.contextPath, c.B.author, c.B.email, 'Enable User');
        record('ccOnly', b);

        const roundA = L.roundId(app, c.A.id, c.A.stageId);
        const a = {open: await L.openRequestPage(ed.page, app, {byButton: false, id: c.A.id, stageId: c.A.stageId, round: roundA})};
        since = new Date();
        a.submit = await L.submitRequest(ed.page);
        await L.sleep(3000);
        a.mailToEnabled = await count(c.A.enabled, since);
        a.mailToDisabled = await count(c.A.disabled, since);
        a.asked = asked(roundA);
        await shot(ed.page, 'oneOfTwo');
        record('oneOfTwo', a);
    } finally {
        await ed.close();
        await mg.close();
    }
});
