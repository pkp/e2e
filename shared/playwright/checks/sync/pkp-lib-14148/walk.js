// PR review of pkp/pkp-lib#14148 (main) and pkp/pkp-lib#14147 (3.5), for pkp/pkp-lib#12765: a person
// whose account is disabled is refused an invitation, and an invitation sent before is refused at its link.
// Drives the screens on PKP's dataset install, with a second context whose only manager is a plain
// Journal manager (no site administrator). Parts, in one run per app:
//   refused   the second context's manager invites the disabled person by email: what "Save And
//             Continue" answers and shows; the same address in capitals; can that manager enable the account
//   link      the invitation went out first, the account is disabled next, the link is pressed;
//             the Invitations table and "Edit Invitation" after it
//   enabled   the account is enabled again, the same link is accepted
//   decline   a second invitation, account disabled, the email's decline link
// Reset first:  npm run fleet-prep -- --feature issues-pr12765 --dataset 6 --reset
// Run (main):   bin/app-lock.sh shared <app> -- env PROBE_FEATURE=issues-pr12765 PROBE_AGENT=pr12765 \
//                   node bin/probe.js <app> shared/playwright/checks/sync/pkp-lib-14148/walk.js
// 3.5:          PKP_E2E_LINE=stable-3_5_0 in front of both, feature issues-pr12765-3_5
const {forEachApp, launch, signIn, screen, shot, record, idle, serverLog, sql} = require('../../../probe');
const H = require('../../issues/disabled-elsewhere-invitee-accept-server-error/lib.js');

const flat = H.flat;
// Disabled first (refused), active first (link, enabled), active first (decline): dataset authors.
const THREE = {
    ojs: [['amwandenga', 'Alan Mwandenga'], ['ccorino', 'Carlo Corino'], ['ckwantes', 'Catherine Kwantes']],
    omp: [['aclark', 'Arthur Clark'], ['afinkel', 'Alvin Finkel'], ['bbarnetson', 'Bob Barnetson']],
    ops: [['ccorino', 'Carlo Corino'], ['ckwantes', 'Catherine Kwantes'], ['cmontgomerie', 'Craig Montgomerie']],
};
const MANAGER = {username: 'mgrpr12765', password: 'mgrpr12765mgrpr12765', email: 'mgrpr12765@mailinator.com', given: 'Mona', family: 'Gerrard'};
const MANAGER_ROLE = {ojs: 'Journal manager', omp: 'Press manager', ops: 'Preprint Server manager'};

async function mainText(page, n = 1500) {
    return flat(await page.locator('main, body').first().innerText().catch(() => null), n);
}

/** The wizard up to "Save And Continue" on "Enter details"; returns what the screen and the API said. */
async function tryInvite(page, app, contextPath, {email, given, family, role}) {
    await page.goto(app.url(`/index.php/${contextPath}/en/management/settings/access`));
    await page.getByRole('button', {name: 'Invite to a role'}).click();
    await page.getByLabel(/Search for a user by email address/).fill(email);
    await page.getByRole('button', {name: 'Search User', exact: true}).click();
    const row = page.getByRole('row').filter({has: page.getByLabel(/^Select a new role/)}).last();
    await row.waitFor({timeout: H.T});
    await idle(page);
    await page.getByLabel(/^Given Name/).first().fill(given);
    await page.getByLabel(/^Family Name/).first().fill(family);
    await row.getByLabel(/^Select a new role/).selectOption({label: role});
    await row.getByRole('textbox').fill(H.today());
    await row.getByRole('combobox').last().selectOption({label: 'Appear on the masthead'});
    const answer = page.waitForResponse((r) => /\/invitations\/add\//.test(r.url()), {timeout: H.T}).catch(() => null);
    await page.getByRole('button', {name: 'Save And Continue'}).click();
    const r = await answer;
    await idle(page).catch(() => {});
    await H.sleep(800);
    return {
        add: r && {status: r.status(), body: flat(await r.text().catch(() => null), 600)},
        step: await H.stepHeading(page),
        composer: await page.locator('input[name="subject"]').count(),
        errors: await page.locator('.pkpFormField__error, [id$="-error"]').allInnerTexts().catch(() => []),
        text: await mainText(page),
    };
}

/** Settings › Users & Roles: the row's "Enable User", then "OK" in the window. */
async function enableUser(page, contextPath, name) {
    const {UsersListPage, afterWindowClose} = require('../../../pages/UsersManagementPages.js');
    const list = new UsersListPage(page, contextPath);
    await list.goto();
    await list.search(name);
    await list.chooseAction(list.row(name).first(), 'Enable User');
    const dialog = page.getByRole('dialog').last();
    await dialog.getByRole('button', {name: 'OK', exact: true}).click({timeout: H.T});
    await afterWindowClose(page);
    return 'pressed';
}

forEachApp(async (app) => {
    const ctx = H.second(app);
    const role = H.ROLE[app.name];
    const [first, second, third] = THREE[app.name].map(([username, name]) => {
        const [given, family] = name.split(' ');
        return {username, name, given, family, email: H.mailOf(username)};
    });
    const facts = {app: app.name, line: app.line || 'main'};
    const log = serverLog(app);
    const from = log.mark();
    const open = [];
    const browser = async () => {
        const b = await launch(app);
        open.push(b);
        return b.page;
    };
    const status = (p) => sql(app, `select status, coalesce(user_id::text,'-') as u, coalesce(email,'-') as e from invitations where lower(email) = lower('${p.email}') or user_id = (select user_id from users where username = '${p.username}') order by invitation_id`).trim();
    try {
        const admin = await browser();
        await signIn(admin, 'admin');
        facts.create = await H.createContext(admin, app, ctx);
        // The second context's own manager: invited by admin, who accepts as a newcomer.
        let since = new Date();
        await H.invite(admin, app, ctx.path, {email: MANAGER.email, given: MANAGER.given, family: MANAGER.family, role: MANAGER_ROLE[app.name]});
        const own = await H.acceptLink(app, MANAGER.email, since);
        const mp = await browser();
        facts.manager = {open: await H.openAccept(mp, own.accept)};
        await H.newAccountSteps(mp, MANAGER);
        facts.manager.accept = (await H.pressAccept(mp)).finalize?.status;
        const mgrB = await browser();
        await signIn(mgrB, MANAGER.username, {contextPath: ctx.path, password: MANAGER.password});

        const mgrA = await browser();
        await signIn(mgrA, 'rvaca', {contextPath: app.contextPath});

        // refused
        await H.disableUser(mgrA, app.contextPath, first.name);
        facts.refused = await tryInvite(mgrB, app, ctx.path, {...first, role});
        record('10-refused', await screen(mgrB));
        await shot(mgrB, '10-refused');
        facts.refusedCapitals = await tryInvite(mgrB, app, ctx.path, {...first, email: first.email.toUpperCase(), role});
        facts.refusedRows = status(first);
        await mgrB.goto(app.url(`/index.php/${ctx.path}/en/management/settings/access`));
        await idle(mgrB);
        facts.managerSeesAccount = (await mainText(mgrB, 6000)).includes(first.name);

        // link
        since = new Date();
        facts.linkInvite = await H.invite(mgrB, app, ctx.path, {...second, role});
        facts.declineInvite = await H.invite(mgrB, app, ctx.path, {...third, role});
        const mail2 = await H.acceptLink(app, second.email, since);
        const mail3 = await H.acceptLink(app, third.email, since);
        await H.disableUser(mgrA, app.contextPath, second.name);
        await H.disableUser(mgrA, app.contextPath, third.name);
        const inv = await browser();
        facts.link = await H.openAccept(inv, mail2.accept);
        facts.link.title = await inv.title();
        record('20-link', await screen(inv));
        await shot(inv, '20-link');
        facts.linkRow = status(second);
        await mgrB.goto(app.url(`/index.php/${ctx.path}/en/management/settings/access`));
        await idle(mgrB);
        facts.tableAfter = await mgrB.getByRole('table', {name: /^Invitations \(/}).innerText().then((t) => flat(t, 900)).catch((e) => String(e).slice(0, 200));
        await shot(mgrB, '21-table');
        const id = sql(app, `select invitation_id from invitations where lower(email) = lower('${second.email}') or user_id = (select user_id from users where username = '${second.username}') order by invitation_id desc limit 1`).trim();
        const er = await mgrB.goto(app.url(`/index.php/${ctx.path}/en/invitation/edit/${id}`));
        await idle(mgrB).catch(() => {});
        facts.edit = {status: er.status(), text: await mainText(mgrB)};
        await shot(mgrB, '22-edit');

        // decline
        const dec = await browser();
        const dr = await dec.goto(mail3.accept.replace('/invitation/accept?', '/invitation/decline?'));
        await idle(dec).catch(() => {});
        facts.decline = {status: dr.status(), text: await mainText(dec, 500), buttons: await dec.getByRole('button').allInnerTexts()};
        const confirm = dec.locator('main, .pkp_structure_main').getByRole('button', {name: /decline/i}).or(dec.locator('main, .pkp_structure_main').getByRole('link', {name: /decline/i}));
        if (await confirm.count()) {
            await confirm.first().click();
            await dec.waitForLoadState('load');
            facts.decline.after = {url: H.rel(dec.url()), text: await mainText(dec, 300)};
        }
        facts.declineRow = status(third);

        // enabled
        facts.enable = await enableUser(mgrA, app.contextPath, second.name);
        facts.disabledFlag = sql(app, `select disabled from users where username = '${second.username}'`).trim();
        const again = await browser();
        facts.enabled = await H.openAccept(again, mail2.accept);
        if (facts.enabled.wizard) facts.enabled.accept = await H.pressAccept(again);
        await shot(again, '30-enabled');
        facts.enabledRow = status(second);
    } catch (error) {
        facts.error = String(error.stack || error).slice(0, 1500);
    } finally {
        facts.serverLog = log.since(from);
        record('walk', facts);
        for (const b of open) await b.close().catch(() => {});
    }
});
