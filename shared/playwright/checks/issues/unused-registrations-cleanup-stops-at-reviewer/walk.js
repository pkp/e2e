// Kept walk of issue report docs/issues/pkp-lib-10143-unused-registrations-cleanup-stops-at-reviewer.md
// (pkp/pkp-lib#10143): the monthly task that removes registrations nobody validated takes accounts
// an invitation or an editor made for them too: it deletes an invited person's account and stops
// with an error at a reviewer added with "Create New Reviewer".
//
// On PKP's default test dataset, with `[email] require_validation = On` (the script sets it in the
// fleet's config; `[general] user_validation_period` stays 28 as shipped):
//   steps (default)
//     1  rvaca: Users & Roles > "Invite to a role": Nova Quill, Copyeditor (OPS: Moderator)
//     2  a second, signed-out browser: Nova's emailed link, the account made (novalt29e), never signed in
//     3  (OJS, OMP) rvaca: submission 12 (OMP 2), "Add Reviewer" > "Create New Reviewer": Rhea Viewer
//     4  signed out: "Register" as Ben Otter (benlt29e); the email's link is not followed
//     5  30 days on: users.date_registered of the three set back 30 days
//     6  php lib/pkp/tools/scheduler.php test --name='PKP\task\RemoveUnvalidatedExpiredUsers'
//     7  rvaca: Users & Roles > "Users", search "lt29e"
//   neighbour   what a fix must leave alone: two registrations never validated, one 30 days old
//               (removed) and one of today (kept)
//   disabled    (OJS, OMP) a reviewer made as in step 3 whom rvaca then disables, and an old
//               registration behind them: the reviewer stays, the registration goes
//   wayround    (OJS, OMP) two such reviewers and an old registration: the task stops; one reviewer
//               signs in once with the emailed password, the other is merged into agallego; the task
//               is run after each
//   loginas     (main only) an invited manager who never signed in; rvaca uses "Login As" on them and
//               starts a discussion; then the task (edit_tasks.created_by, no delete rule)
//
// Reset first:  npm run fleet-prep -- --feature issues-lt29e --dataset 5 --reset
// Run (main):   PROBE_FEATURE=issues-lt29e PROBE_AGENT=lt29e node bin/probe.js all shared/playwright/checks/issues/unused-registrations-cleanup-stops-at-reviewer/walk.js [neighbour|disabled|wayround|loginas]
// Run (3.5):    both with PKP_E2E_LINE=stable-3_5_0 in front, feature issues-lt29e-3_5, PROBE_RUN=r35
const {forEachApp, launch, signIn, screen, shot, record, note, serverLog} = require('../../../probe');
const H = require('./lib.js');

const MODE = process.argv[2] || 'steps';
const TASK = 'PKP\\task\\RemoveUnvalidatedExpiredUsers';
const mail = (u) => `${u}@mailinator.com`;
const NOVA = {givenName: 'Nova', familyName: 'Quill', username: 'novalt29e'};
const RHEA = {givenName: 'Rhea', familyName: 'Viewer', username: 'rhealt29e'};
const BEN = {givenName: 'Ben', familyName: 'Otter', username: 'benlt29e'};
const OLD = {givenName: 'Olda', familyName: 'Register', username: 'oldlt29enb'};
const NEW = {givenName: 'Newton', familyName: 'Register', username: 'newlt29enb'};
const DIS = {givenName: 'Dina', familyName: 'Disabled', username: 'dinalt29edis'};
const DBEN = {givenName: 'Dov', familyName: 'Otter', username: 'dovlt29edis'};

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet');
    const c = H.CASES[app.name];
    if (['disabled', 'wayround'].includes(MODE) && !c.submission) return;
    const facts = {app: app.name, line: app.line || 'main', mode: MODE};
    const fact = (k, v) => { facts[k] = v; console.log(`[lt29e] ${app.name} ${k}: ${JSON.stringify(v).slice(0, 1800)}`); };
    const log = serverLog(app);
    const from = log.mark();
    fact('config', H.setConfig(app, 'require_validation', 'On'));
    const mgr = await launch(app);
    const visitor = async (fn) => {
        const v = await launch(app);
        try { return await fn(v.page); } finally { await v.close(); }
    };
    const task = (usernames) => {
        fact('before', H.accounts(app, usernames));
        const r = H.runTask(app, TASK);
        fact('task', {status: r.status, out: H.flat(r.out, 2500)});
        fact('taskLog', H.lastTaskLog(app, 'RemoveUnvalidatedExpiredUsers'));
        fact('after', H.accounts(app, usernames));
    };
    try {
        await signIn(mgr.page, 'rvaca', {contextPath: app.contextPath});
        let names;
        if (MODE === 'steps') {
            names = [NOVA, RHEA, BEN].filter((p) => p !== RHEA || c.submission).map((p) => p.username);
            const since = new Date();
            fact('1 invite', await H.invite(mgr.page, app, {...NOVA, email: mail(NOVA.username), role: c.role}));
            fact('2 accept', await visitor(async (p) => H.acceptAsNewcomer(p, await H.acceptLink(app, mail(NOVA.username), since), NOVA)));
            if (c.submission) {
                fact('3 reviewer', await H.createReviewer(mgr.page, app, c.submission, {...RHEA, email: mail(RHEA.username)}));
                record('steps-3-reviewer', await screen(mgr.page));
            }
            fact('4 register', await visitor((p) => H.register(p, app, BEN)));
        } else if (MODE === 'neighbour') {
            names = [OLD.username, NEW.username];
            fact('register old', await visitor((p) => H.register(p, app, OLD)));
            fact('register new', await visitor((p) => H.register(p, app, NEW)));
        } else if (MODE === 'wayround') {
            const [A, B, C] = [['Wanda', 'Signsin', 'wandalt29ew'], ['Wilma', 'Merged', 'wilmalt29ew'], ['Walt', 'Otter', 'waltlt29ew']]
                .map(([givenName, familyName, username]) => ({givenName, familyName, username}));
            names = [A, B, C].map((p) => p.username);
            const since = new Date();
            fact('reviewer A', await H.createReviewer(mgr.page, app, c.submission, {...A, email: mail(A.username)}));
            fact('reviewer B', await H.createReviewer(mgr.page, app, c.submission, {...B, email: mail(B.username)}));
            fact('register', await visitor((p) => H.register(p, app, C)));
            H.backdate(app, names);
            const run = (k) => {
                const r = H.runTask(app, TASK);
                fact(k, {status: r.status, out: H.flat(r.out, 420), accounts: H.accounts(app, names)});
            };
            run('run 1');
            const pw = await H.mailedPassword(app, mail(A.username), since);
            fact('A signs in', {mail: pw.subject, landed: await visitor((p) => H.login(p, app, A.username, pw.password))});
            run('run 2, A signed in once');
            fact('B merged', await H.merge(mgr.page, app, {phrase: 'lt29ew', email: mail(B.username), intoSearch: 'Gallego', intoEmail: mail('agallego')}));
            run('run 3, B merged');
            fact('after', H.accounts(app, names));
            return;
        } else if (MODE === 'loginas') {
            const NORA = {givenName: 'Nora', familyName: 'Invitee', username: 'noralt29ela'};
            names = [NORA.username];
            const since = new Date();
            fact('invite', await H.invite(mgr.page, app, {...NORA, email: mail(NORA.username), role: c.manager}));
            await visitor(async (p) => H.acceptAsNewcomer(p, await H.acceptLink(app, mail(NORA.username), since), NORA));
            const op = await launch(app);
            try {
                await signIn(op.page, 'rvaca', {contextPath: app.contextPath});
                fact('login as', await H.loginAs(op.page, app, {phrase: 'lt29ela', email: mail(NORA.username)}));
                fact('discussion', await H.addDiscussion(op.page, app, c.discussion, {name: 'lt29ela discussion', message: 'Started during Login As.'}));
            } finally { await op.close(); }
        } else {
            names = [DIS.username, DBEN.username];
            fact('reviewer', await H.createReviewer(mgr.page, app, c.submission, {...DIS, email: mail(DIS.username)}));
            await H.disableUser(mgr.page, app, {phrase: DIS.familyName, email: mail(DIS.username), fullName: `${DIS.givenName} ${DIS.familyName}`});
            fact('register', await visitor((p) => H.register(p, app, DBEN)));
        }
        const phrase = {steps: 'lt29e', neighbour: 'lt29enb', disabled: 'lt29edis', loginas: 'lt29ela'}[MODE];
        fact('users before', await H.usersFound(mgr.page, app, phrase));
        record(`${MODE}-5-users-before`, await screen(mgr.page));
        H.backdate(app, MODE === 'neighbour' ? [OLD.username] : names);
        task(names);
        fact('users after', await H.usersFound(mgr.page, app, phrase));
        record(`${MODE}-7-users-after`, await screen(mgr.page));
        await shot(mgr.page, `${MODE}-7-users-after`).catch(() => {});
    } catch (e) {
        fact('error', H.flat(e.stack, 900));
        await shot(mgr.page, `${MODE}-error`).catch(() => {});
        throw e;
    } finally {
        fact('serverLog', log.since(from).slice(0, 8));
        record(`${MODE}-facts`, facts);
        note(`${MODE} ${facts.line} ${app.name}: task exit ${facts.task && facts.task.status}; after ${JSON.stringify(facts.after)}`);
        await mgr.close();
    }
});
