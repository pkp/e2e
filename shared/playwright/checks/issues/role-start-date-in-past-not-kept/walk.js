// Kept walk of issue report docs/issues/pkp-lib-11802-role-start-date-in-past-not-kept.md
// (pkp/pkp-lib#11802). On PKP's default test dataset: as `rvaca`, Settings > Users & Roles, "Invite
// to a role" for Carlo Corino (OMP: Arthur Clark), offering "Section editor" (OMP "Series editor",
// OPS "Moderator") from 15 March 2020, "Appear on the masthead"; the email read; signed out, its
// accept link and "Accept And Continue to …"; as `rvaca`, the person's row in the Users list; as a
// visitor, About > "Editorial Masthead".
//
// `neighbour` as argument walks only the neighbour check instead (dates that are not past must stay
// as typed, and a role still to come must stay off the masthead): the same path with a start date 30
// days ahead for the same person, then with today's date for a second one.
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/role-start-date-in-past-not-kept/walk.js [neighbour]
// 3.5:          prefix both with PKP_E2E_LINE=stable-3_5_0 (a 3.5 feature), and the run with PROBE_RUN=r35
// Facts: .reports/<feature>/<id>/walk[-<run>]-<app>.json (neighbour: neighbour[-<run>]-<app>.json)
const {forEachApp, launch, signIn, signOut, record, shot, serverLog} = require('../../../probe');
const H = require('./lib.js');

const neighbour = process.argv.slice(2).includes('neighbour');

forEachApp(async (app) => {
    const c = H.CASES[app.name];
    const name = neighbour ? 'neighbour' : 'walk';
    const facts = {app: app.name, line: app.line || 'main', dataset: app.dataset, today: H.today(), cases: []};
    const plan = neighbour
        ? [{who: c.invitee, dateStart: H.inDays(30)}, {who: c.other, dateStart: H.today()}]
        : [{who: c.invitee, dateStart: H.PAST}];
    const log = serverLog(app);
    const mark = log.mark();
    const save = () => record(name, facts);
    const {page, close} = await launch(app);
    try {
        for (const [n, {who, dateStart}] of plan.entries()) {
            const f = {who: who.name, typed: dateStart};
            facts.cases.push(f);
            // 1-3. "Invite to a role"
            await signIn(page, H.INVITER);
            const since = new Date(Date.now() - 2000);
            const inv = await H.invite(page, app, {email: who.email, role: c.role, dateStart});
            record(`${name}-${n}-invite`, {details: inv.details, compose: inv.compose});
            f.sent = inv.sentText;
            // 4. the email
            const mail = await H.invitationEmail(app, who.email, since);
            f.email = {subject: mail.subject, sections: mail.sections, text: mail.text};
            save();
            // 5. signed out, the accept page
            await signOut(page);
            if (!mail.accept) continue;
            const acc = await H.accept(page, app, mail.accept);
            record(`${name}-${n}-accept`, {before: acc.before, after: acc.after});
            f.acceptPageRoles = acc.rolesTable;
            f.accepted = acc.dialogText;
            save();
            // 6. the Users list
            await signIn(page, H.INVITER);
            f.userRow = await H.userRow(page, app, who.name);
            const i = (f.userRow.roles || []).indexOf(c.role);
            f.startDateShown = i >= 0 ? f.userRow.startDates[i] || null : null;
            await shot(page, `${name}-${n}-users`);
            await signOut(page);
            // 7. the public masthead
            const m = await H.masthead(page, app, who.name);
            record(`${name}-${n}-masthead`, m);
            f.masthead = m.invitee;
            await shot(page, `${name}-${n}-masthead`);
            f.keptAsTyped = f.startDateShown === dateStart;
            save();
        }
    } finally {
        facts.serverLog = log.since(mark);
        save();
        await close();
    }
});
