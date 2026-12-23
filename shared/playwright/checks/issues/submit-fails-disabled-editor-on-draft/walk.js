// Issue report docs/issues/U21-A34-submit-fails-disabled-editor-on-draft.md (spec U21 A34), on PKP's default
// test dataset. An author starts a submission and saves it for later; the manager assigns a Section Editor
// (Series Editor, Moderator) to it and disables that person's account; the author finishes and submits it.
//   MODE=steps (the default)  the report's Steps: Minoti Inoue is assigned, then disabled
//   MODE=nb                   the neighbour, also the control: David Buskins is assigned and stays enabled
// On a freshly reset dataset install, from the repo root:
//   MODE=steps PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/walk.js
// 3.5: the same with PKP_E2E_LINE=stable-3_5_0 in front. Records facts, asserts nothing.
const {forEachApp, launch, signIn, screen, shot, record, serverLog, sql} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'steps';
const CASE = {
    steps: {title: 'Disabled editor on a draft hk23d', person: 'Minoti Inoue', user: 'minoue', disable: true, comment: 'Please see my note hk23d-steps'},
    nb: {title: 'Enabled editor on a draft hk23d', person: 'David Buskins', user: 'dbuskins', disable: false, comment: 'Please see my note hk23d-nb'},
}[MODE];

forEachApp(async (app) => {
    // the app and line in the comment keep the mailboxes of installs that share one mail catcher apart
    const w = L.WORDS[app.name], c = {...CASE, comment: `${CASE.comment}-${app.name}-${app.line || 'main'}.`}, facts = {mode: MODE, app: app.name, line: app.line || 'main'};
    const fact = (name, value) => {
        facts[name] = value;
        record(`${MODE}-facts`, facts);
        console.log(`[${app.name}] ${name}: ${JSON.stringify(value)}`);
    };
    const snap = async (page, name, png) => {
        record(`${MODE}-${name}`, await screen(page));
        if (png) await shot(page, `${MODE}-${name}`).catch(() => {});
    };
    const a = await launch(app), m = await launch(app);
    try {
        // 1. the author starts the submission and saves it for later
        await signIn(a.page, w.author, {contextPath: app.contextPath});
        const id = await L.beginAndLeave(a.page, app, c.title);
        fact('1-id', id);
        // 2-3. the manager finds it, opens it, assigns the editor
        await signIn(m.page, 'rvaca', {contextPath: app.contextPath});
        fact('2-row', await L.findRow(m.page, app, 'editorial?currentViewId=active', c.title));
        await snap(m.page, '2-active');
        fact('2-buttons', await L.rows(m.page, c.title).first().getByRole('button').allInnerTexts().catch(() => null));
        await L.openWorkflow(m.page, app, id);
        fact('3-assign', await L.assign(m.page, w.role, c.person));
        await L.openWorkflow(m.page, app, id);
        fact('3-participants', await L.participants(m.page));
        await snap(m.page, '3-assigned');
        // 4. the manager disables the account
        if (c.disable) fact('4-disabled', await L.disableUser(m.page, app, c.person));
        // 5. the author finishes the submission and submits it
        const since = new Date();
        fact('5-row', await L.resumeDraft(a.page, app, c.title));
        fact('5-wizard', await L.fillToReview(a.page, app, c.comment));
        await snap(a.page, '5-review');
        const log = serverLog(app), from = log.mark();
        fact('5-submit', await L.submit(a.page));
        await snap(a.page, '5-submitted', true);
        fact('5-serverLog', log.since(from).map((x) => L.flat(x, 300)).slice(0, 6));
        if (!facts['5-submit'].complete) {
            // the way out a person tries: the button again, "Back" and "Continue", the address afresh
            const foot = L.footer(a.page);
            await foot.getByRole('button', {name: 'Back', exact: true}).click();
            await L.sleep(1200);
            await foot.getByRole('button', {name: 'Continue', exact: true}).click();
            await L.sleep(2500);
            fact('5-back-continue', {problems: await L.problems(a.page), footer: await L.footerButtons(a.page)});
        }
        await a.page.goto('about:blank');
        await a.page.goto(app.url(`${L.base(app)}/submission?id=${id}`));
        await L.sleep(1500);
        fact('5-address-again', L.flat((await screen(a.page)).text.main, 220));
        fact('5-author-row', await L.findRow(a.page, app, 'mySubmissions?currentViewId=active', c.title));
        await L.sleep(4000);
        // 6. what the manager and the mailboxes have
        fact('6-active', await L.findRow(m.page, app, 'editorial?currentViewId=active', c.title));
        fact('6-needs-editor', await L.findRow(m.page, app, 'editorial?currentViewId=needs-editor', c.title));
        await snap(m.page, '6-needs-editor');
        fact('6-tasks-rvaca', await L.tasks(m.page, [c.title, c.comment]));
        await L.openWorkflow(m.page, app, id);
        fact('6-participants', await L.participants(m.page));
        fact('6-discussions', await L.discussions(m.page));
        await snap(m.page, '6-workflow', true);
        fact('6-log', await L.activityLog(m.page));
        const mail = {};
        for (const u of [w.author, 'rvaca', 'dbarnes', 'dbuskins', 'sberardo', 'minoue']) mail[u] = await L.mails(app, u, since, [c.comment]);
        fact('6-mail', mail);
        fact('6-stored', sql(app, `SELECT submission_progress, date_submitted IS NOT NULL, stage_id FROM submissions WHERE submission_id = ${id}`).trim());
        // a section's own editor, who was assigned at the submit
        if (app.name !== 'omp') {
            await signIn(m.page, app.name === 'ojs' ? 'dbarnes' : 'dbuskins', {contextPath: app.contextPath});
            fact('6-section-editor-row', await L.findRow(m.page, app, 'editorial?currentViewId=assigned-to-me', c.title));
            fact('6-section-editor-tasks', await L.tasks(m.page, [c.title, c.comment]));
        }
    } finally {
        await a.close();
        await m.close();
    }
});
