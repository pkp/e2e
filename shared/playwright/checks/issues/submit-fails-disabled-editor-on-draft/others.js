// The further cases of docs/issues/U21-A34-submit-fails-disabled-editor-on-draft.md, one per MODE, each on a
// freshly reset dataset install:
//   MODE=second      steps 10 to 12: a second author assigned to the draft, then disabled; the author submits with a
//                    comment; the account is enabled again afterwards and its "Tasks" are read
//   MODE=first       the draft's own author is disabled and the manager finishes the draft, with a comment
//   MODE=first-quiet the same with the comments box left empty
//   MODE=first-second the same, with a comment and an enabled second author on the draft
//   MODE=several     a copyright notice is set; David Buskins, Minoti Inoue and Stephanie Berardo are assigned in that
//                    order and Minoti Inoue is disabled; the author ticks the copyright box and submits
//   MODE=several-on  the same with nobody disabled, the control
//   MODE=<mode> PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/others.js
// 3.5: the same with PKP_E2E_LINE=stable-3_5_0 in front. Records facts, asserts nothing.
const {forEachApp, launch, signIn, screen, shot, record, serverLog, sql} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'second';

forEachApp(async (app) => {
    const line = app.line || 'main', w = L.WORDS[app.name], omp = app.name === 'omp';
    // the app and line in the title and the comment keep the mailboxes of installs that share one mail catcher apart
    const title = `Disabled ${MODE} xhk25c ${app.name} ${line}`, comment = `Please see my note xhk25c-${MODE}-${app.name}-${line}.`;
    const first = MODE.startsWith('first'), quiet = MODE.endsWith('quiet');
    const second = omp ? {name: 'Alvin Finkel', user: 'afinkel'} : {name: 'Craig Montgomerie', user: 'cmontgomerie'};
    const own = omp ? 'Arthur Clark' : 'Carlo Corino';
    const several = MODE.startsWith('several');
    const facts = {mode: MODE, app: app.name, line};
    const fact = (name, value) => {
        facts[name] = value;
        record(`${MODE}-facts`, facts);
        console.log(`[${app.name}] ${MODE} ${name}: ${JSON.stringify(value)}`);
    };
    const a = await launch(app), m = await launch(app);
    try {
        await signIn(m.page, 'rvaca', {contextPath: app.contextPath});
        if (several) fact('notice', await L.setCopyrightNotice(m.page, app, 'Authors keep their copyright.'));
        await signIn(a.page, w.author, {contextPath: app.contextPath});
        const id = await L.beginAndLeave(a.page, app, title);
        fact('id', id);
        const people = MODE === 'first' || quiet ? [] : MODE.endsWith('second') ? [['Author', second.name]] : ['David Buskins', 'Minoti Inoue', 'Stephanie Berardo'].map((n) => [w.role, n]);
        for (const [role, name] of people) {
            await L.openWorkflow(m.page, app, id);
            fact(`assign ${name}`, await L.assign(m.page, role, name));
        }
        await L.openWorkflow(m.page, app, id);
        fact('participants-before', await L.participants(m.page));
        const gone = {second: second.name, first: own, 'first-quiet': own, 'first-second': own, several: 'Minoti Inoue'}[MODE];
        if (gone) fact('disabled', await L.disableUser(m.page, app, gone));
        const since = new Date();
        const s = first ? m : a; // who finishes the draft
        fact('row', await L.resumeDraft(s.page, app, title, first ? 'editorial?currentViewId=active' : undefined));
        fact('wizard', await L.fillToReview(s.page, app, quiet ? '' : comment));
        if (several) {
            const box = s.page.getByRole('checkbox', {name: /I agree to the copyright statement/});
            await box.check();
            fact('copyright-box', await box.isChecked());
            await L.sleep(500);
        }
        record(`${MODE}-review`, await screen(s.page));
        const log = serverLog(app), from = log.mark();
        fact('submit', await L.submit(s.page));
        record(`${MODE}-submitted`, await screen(s.page));
        await shot(s.page, `${MODE}-submitted`).catch(() => {});
        fact('serverLog', log.since(from).map((x) => L.flat(x, 400)).slice(0, 6));
        await L.sleep(4000);
        fact('stored', sql(app, `SELECT submission_progress, date_submitted IS NOT NULL, stage_id FROM submissions WHERE submission_id = ${id}`).trim());
        fact('active', await L.findRow(m.page, app, 'editorial?currentViewId=active', title));
        await L.openWorkflow(m.page, app, id);
        fact('participants', await L.participants(m.page));
        fact('discussions', await L.discussions(m.page));
        await shot(m.page, `${MODE}-workflow`).catch(() => {});
        fact('log', await L.activityLog(m.page));
        const mail = {};
        for (const u of [w.author, second.user, 'rvaca', 'dbarnes', 'dbuskins', 'minoue', 'sberardo']) mail[u] = await L.mails(app, u, since, [comment, title]);
        fact('mail', mail);
        if (MODE === 'second') { // what waits for the person once the account is enabled again
            fact('enabled', await L.enableUser(m.page, app, second.name));
            await signIn(a.page, second.user, {contextPath: app.contextPath});
            await a.page.goto(app.url(`${L.base(app)}/dashboard/mySubmissions`));
            fact('tasks-second', await L.tasks(a.page, [title, comment]));
        }
    } finally {
        await a.close();
        await m.close();
    }
});
