// U06 on stable-3_5_0, claim check K1: in "Invite to a role", a member found on "Search User", then
// "Search User" pressed in the wizard's steps line (not "Back"), then a newcomer's address: what "Enter
// details" shows, whom "Invitation Sent" names, whose row the Invitations table gains, who gets the email.
// Control: the same with "Back". Seeds a scratch context of its own. Run twice (s1, s2), per app:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U06-stable-3_5_0 PROBE_AGENT=ccK1 \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U06-stable-3_5_0/K1/steps-line.js
const {forEachApp, launch, signIn, signOut, record, idle, tag, sql} = require('../../../probe');
const L = require('./lib.js');
const {T, flat, rel, sleep, invTable, usersTable, rowsOf, snap, access, wiz, dialogOf, open, search, fillRow, toCompose, invite, send, mailOf, land} = L;
const ROLE = {ojs: 'Copyeditor', omp: 'Copyeditor', ops: 'Moderator'};
const ROLE2 = {ojs: 'Proofreader', omp: 'Proofreader', ops: 'Editorial Board Member'};
const lastButton = async (page) => { await page.locator('main button').last().click(); await sleep(700); await idle(page); };

const PART = {
    async run(app, F, S, t) {
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, {username: `mem${t}`, givenName: 'Mira', familyName: 'Member', roles: ['author']}, {username: `two${t}`, givenName: 'Tom', familyName: 'Second', roles: ['author']}]});
        const p = await S.page();
        await signIn(p, `mgr${t}`);
        const press = L.press;
        await S.step('stepsLine', async () => {
            const o = F.stepsLine = {};
            const stepBack = async () => { await p.getByRole('list', {name: 'Complete the steps for this invitation'}).getByRole('button', {name: /Search User/}).click(); await p.locator('input[name="search"]').waitFor({timeout: T}); await idle(p); };
            // a member found, then a newcomer's address
            await open(p, t);
            await search(p, `mem${t}`);
            await stepBack();
            await search(p, `l3${t}@mail.test`);
            o.newcomerAfterMember = await wiz(p);
            await snap(p, 'nav-steps-newcomer-after-member');
            await fillRow(p, {role: ROLE[app.name]});
            await toCompose(p);
            o.composeAfterMember = flat((await snap(p, 'nav-steps-newcomer-after-member-compose')).text.main, 900);
            o.sentAfterMember = await invite(p, `LineMem${t}`);
            await snap(p, 'nav-steps-newcomer-after-member-sent');
            await access(p, t);
            o.rowsAfterMember = await rowsOf(invTable(p));
            await snap(p, 'nav-steps-newcomer-after-member-table');
            o.mailMember = await app.mail.count({to: `mem${t}@mail.test`, contains: `LineMem${t}`});
            o.mailNewcomer = await app.mail.count({to: `l3${t}@mail.test`, contains: `LineMem${t}`});
            // the control: the same with "Back"
            await open(p, t);
            await search(p, `two${t}`);
            await press(p, 'Back');
            await search(p, `l4${t}@mail.test`);
            o.controlBack = await wiz(p);
        });
    },
};
forEachApp(async (app) => {
    const t = tag('u06sk1l');
    const F = {app: app.name, tag: t, errors: {}};
    const open_ = {};
    const S = {
        async page(name = 'manager') { if (!open_[name]) open_[name] = await launch(app); return open_[name].page; },
        async step(name, fn) { try { await fn(); } catch (e) { F.errors[name] = String(e.message || e).slice(0, 400); } },
    };
    try { await PART.run(app, F, S, t); } catch (e) { F.errors.top = String(e.stack || e).slice(0, 800); }
    finally { record('steps-line', F); for (const b of Object.values(open_)) await b.close().catch(() => {}); }
    console.log(JSON.stringify(F, null, 1));
});
