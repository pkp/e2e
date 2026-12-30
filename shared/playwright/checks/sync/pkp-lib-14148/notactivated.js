// A person who registered but has not pressed the activation link yet ("[email] require_validation = On"):
// the account is stored as disabled, so the PR's refusals meet it. All of it runs on a private
// copy of the install with that key on; the second context and its manager come from walk.js, run first
// on the same install (its manager's name and password are used here). Run as walk.js is.
const {forEachApp, launch, signIn, shot, record, idle, sql, ownServer} = require('../../../probe');
const H = require('../../issues/disabled-elsewhere-invitee-accept-server-error/lib.js');

forEachApp(async (fleet) => {
    const tag = `na${(process.env.PROBE_RUN || 'r').replace(/[^a-z0-9]/g, '')}`;
    const ctx = H.second(fleet);
    const who = {username: tag, email: `${tag}@mailinator.com`, password: `${tag}pass${tag}`};
    const facts = {app: fleet.name, line: fleet.line || 'main', who: who.username};
    const own = await ownServer(fleet, {config: [['email', 'require_validation', 'On']]});
    const app = own.app;
    const open = [];
    const browser = async () => { const b = await launch(app); open.push(b); return b.page; };
    try {
        const page = await browser();
        await page.goto(app.url(`/index.php/${app.contextPath}/en/user/register`));
        const form = page.locator('form#register');
        const fill = (n, v) => form.locator(`input[name="${n}"]`).fill(v);
        await fill('givenName', 'Nadia'); await fill('familyName', 'Pending'); await fill('affiliation', 'Test');
        await form.locator('select[name="country"]').selectOption('CA');
        await fill('email', who.email); await fill('username', who.username); await fill('password', who.password); await fill('password2', who.password);
        for (const n of ['privacyConsent']) if (await form.locator(`input[name="${n}"]`).count()) await form.locator(`input[name="${n}"]`).check();
        await form.getByRole('button', {name: 'Register'}).click();
        await idle(page).catch(() => {});
        await H.sleep(1500);
        facts.registered = H.flat(await page.locator('main, body').first().innerText(), 400);
        facts.account = sql(app, `select disabled, coalesce(disabled_reason,'-'), coalesce(date_validated::text,'never') from users where username = '${who.username}'`).trim();
        const mgr = await browser();
        await signIn(mgr, 'mgrpr12765', {contextPath: ctx.path, password: 'mgrpr12765mgrpr12765'});
        await mgr.goto(app.url(`/index.php/${ctx.path}/en/management/settings/access`));
        await mgr.getByRole('button', {name: 'Invite to a role'}).click();
        await mgr.getByLabel(/Search for a user by email address/).fill(who.email);
        await mgr.getByRole('button', {name: 'Search User', exact: true}).click();
        const row = mgr.getByRole('row').filter({has: mgr.getByLabel(/^Select a new role/)}).last();
        await row.waitFor({timeout: H.T});
        await idle(mgr);
        await row.getByLabel(/^Select a new role/).selectOption({label: H.ROLE[app.name]});
        await row.getByRole('textbox').fill(H.today());
        await row.getByRole('combobox').last().selectOption({label: 'Appear on the masthead'});
        const answer = mgr.waitForResponse((r) => /\/invitations\/add\//.test(r.url()), {timeout: H.T});
        await mgr.getByRole('button', {name: 'Save And Continue'}).click();
        const r = await answer;
        await H.sleep(800);
        facts.invite = {status: r.status(), body: H.flat(await r.text(), 400)};
        await shot(mgr, 'notactivated');
    } catch (error) {
        facts.error = String(error.stack || error).slice(0, 1200);
    } finally {
        record('notactivated', facts);
        for (const b of open) await b.close().catch(() => {});
        await own.close();
    }
});
