// Kept walk of issue report docs/issues/pkp-lib-12791-accept-invitation-role-already-held.md (pkp/pkp-lib#12791).
// On PKP's default test dataset: `rvaca` invites an author to two roles; `admin` gives the author the first
// of them in the Settings wizard's "Users" list; the author opens the invitation email's link and presses
// "Accept And Continue to …" twice; `rvaca` reads the Users list, then invites again to the second role alone.
//
// MODE=steps (default)  the report's Steps, then the way round
//      nb       what a fix must leave alone: (a) an invitation to two roles not held; (b) a role given while the
//               manager still fills in the invitation: sending it stays refused; (c) a role that ended, invited again
//      one      an invitation to one editorial role, "Does not appear on the masthead", given by `admin` with the
//               "Edit User" window's own choice before accepting; the public "Editorial Masthead" before and after
//      self     OJS, OMP: the invitee ticks the reviewer role on their own Profile > "Roles" before accepting
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run:          PROBE_FEATURE=<feature> PROBE_AGENT=<agent> [MODE=nb|one|self] node bin/probe.js <ojs|omp|ops|all> \
//                   shared/playwright/checks/issues/accept-invitation-role-already-held/walk.js
// 3.5:          PKP_E2E_LINE=stable-3_5_0 in front, PROBE_RUN=r35
const {forEachApp, launch, signIn, screen, shot, record, serverLog} = require('../../../probe');
const H = require('./lib.js');

const MODE = process.env.MODE || 'steps';

forEachApp(async (app) => {
    const A = H.APP[app.name];
    if (MODE === 'self' && !A.self) return;
    const facts = {app: app.name, line: app.line || 'main', mode: MODE};
    const log = serverLog(app);
    const from = log.mark();
    const open = [];
    const browser = async (user) => {
        const b = await launch(app);
        open.push(b);
        if (user) await signIn(b.page, user, {contextPath: app.contextPath});
        return b.page;
    };
    const guarded = async (key, fn) => {
        try {
            await fn();
        } catch (error) {
            facts[`${key}Error`] = String(error.stack || error).slice(0, 1200);
            console.log(`${app.name} ${key}: ${String(error.message || error).slice(0, 300)}`);
        }
    };
    const since = new Date();
    try {
        const manager = await browser('rvaca');
        if (MODE === 'steps') {
            facts.before = H.stored(app, A.invitee);
            facts.invite = await H.invite(manager, app, {username: A.invitee, roles: [A.held, A.second]});
            const mail = await H.acceptLink(app, A.invitee, since);
            facts.subject = mail.subject;

            const admin = await browser('admin');
            await H.editUserRoles(admin, app, {username: A.invitee, tick: [A.held]});
            facts.afterAdmin = H.stored(app, A.invitee);
            facts.listBefore = await H.usersList(manager, app, A.invitee);

            const invitee = await browser();
            facts.opened = await H.openAccept(invitee, mail.accept);
            record('01-accept-page', await screen(invitee));
            facts.accept1 = await H.pressAccept(invitee);
            record('02-after-accept', await screen(invitee));
            await shot(invitee, '02-after-accept');
            facts.accept2 = await H.pressAccept(invitee);
            facts.afterAccept = H.stored(app, A.invitee);

            facts.listAfter = await H.usersList(manager, app, A.invitee);
            record('03-users-list', await screen(manager));
            await shot(manager, '03-users-list');

            // The way round: invite again, to the second role alone (not offered once it is held).
            if (facts.accept1.finalize && facts.accept1.finalize.status >= 400) await guarded('wayRound', async () => {
                const later = new Date();
                facts.wayInvite = await H.invite(manager, app, {username: A.invitee, roles: [A.second]});
                const again = await browser();
                await H.openAccept(again, (await H.acceptLink(app, A.invitee, later)).accept);
                facts.wayAccept = await H.pressAccept(again);
                facts.wayStored = H.stored(app, A.invitee);
            });
        }
        if (MODE === 'nb') {
            const admin = await browser('admin');
            await guarded('a', async () => {
                const invited = await H.invite(manager, app, {username: A.other, roles: [A.held, A.second]});
                const page = await browser();
                await H.openAccept(page, (await H.acceptLink(app, A.other, since)).accept);
                facts.a = {invited: invited.sent, accept: await H.pressAccept(page), stored: H.stored(app, A.other)};
            });
            await guarded('b', async () => {
                await H.openInvite(manager, app, {username: A.late, roles: [A.held]});
                await H.editUserRoles(admin, app, {username: A.late, tick: [A.held]});
                facts.b = {send: await H.sendInvite(manager), stored: H.stored(app, A.late)};
                record('11-nb-send-refused', await screen(manager));
                await shot(manager, '11-nb-send-refused');
            });
            await guarded('c', async () => {
                await H.editUserRoles(admin, app, {username: A.ended, untick: ['Reader']});
                const invited = await H.invite(manager, app, {username: A.ended, roles: ['Reader']});
                const page = await browser();
                await H.openAccept(page, (await H.acceptLink(app, A.ended, since)).accept);
                facts.c = {invited: invited.sent, accept: await H.pressAccept(page), stored: H.stored(app, A.ended)};
            });
        }
        if (MODE === 'one') {
            facts.invite = await H.invite(manager, app, {username: A.one, roles: [A.editorial], masthead: 'Does not appear on the masthead'});
            const mail = await H.acceptLink(app, A.one, since);
            const admin = await browser('admin');
            await H.editUserRoles(admin, app, {username: A.one, tick: [A.editorial]});
            const visitor = await browser();
            facts.storedBefore = H.stored(app, A.one);
            facts.mastheadBefore = await H.onMasthead(visitor, app, A.oneName);
            const invitee = await browser();
            facts.opened = await H.openAccept(invitee, mail.accept);
            facts.accept1 = await H.pressAccept(invitee);
            facts.stored = H.stored(app, A.one);
            facts.mastheadAfter = await H.onMasthead(visitor, app, A.oneName);
            facts.listAfter = await H.usersList(manager, app, A.one);
        }
        if (MODE === 'self') {
            facts.invite = await H.invite(manager, app, {username: A.self, roles: [A.reviewer, A.held]});
            const mail = await H.acceptLink(app, A.self, since);
            const own = await browser(A.self);
            facts.ticked = await H.tickOwnRole(own, app, A.reviewer);
            facts.opened = await H.openAccept(own, mail.accept);
            facts.accept1 = await H.pressAccept(own);
            await shot(own, '21-self-after-accept');
            facts.stored = H.stored(app, A.self);
        }
    } catch (error) {
        facts.error = String(error.stack || error).slice(0, 1500);
        throw error;
    } finally {
        facts.serverLog = log.since(from);
        record(MODE, facts);
        for (const b of open) await b.close().catch(() => {});
    }
});
