// The Invitations table after an invitee opens the emailed link without accepting, for an account
// that is active and for one disabled after the invitation went out. Compare the PR's base with its head.
// `admin` creates a second context, invites two dataset users who hold no role there, `rvaca` disables
// one, each opens the link; `admin` reads the table. Own second context ("prtable"), so it runs beside
// walk.js on the same install. Run as walk.js is, PROBE_RUN naming the ref (base, head, fix).
const {forEachApp, launch, signIn, shot, record, idle, sql} = require('../../../probe');
const H = require('../../issues/disabled-elsewhere-invitee-accept-server-error/lib.js');

forEachApp(async (app) => {
    const tag = (process.env.PROBE_RUN || 'r').replace(/[^a-z0-9]/g, '');
    const ctx = {name: `prtable ${tag}`, initials: 'PRT', path: `prtable${tag}`, email: 'prtable@mailinator.com'};
    const people = sql(app, `select u.username || '|' || us.setting_value || '|' || fs.setting_value from users u join user_settings us on us.user_id = u.user_id and us.setting_name = 'givenName' and us.locale = 'en' join user_settings fs on fs.user_id = u.user_id and fs.setting_name = 'familyName' and fs.locale = 'en' where u.disabled = 0 and not exists (select 1 from invitations i where i.user_id = u.user_id or lower(i.email) = lower(u.email)) and exists (select 1 from user_user_groups g join user_groups ug on ug.user_group_id = g.user_group_id where g.user_id = u.user_id and ug.role_id = 65536) and not exists (select 1 from user_user_groups g join user_groups ug on ug.user_group_id = g.user_group_id where g.user_id = u.user_id and ug.role_id in (1, 16, 17)) order by u.user_id desc limit 2`)
        .trim().split('\n').map((l) => l.split('|')).map(([username, given, family]) => ({username, given, family, name: `${given} ${family}`, email: H.mailOf(username)}));
    const [active, disabled] = people;
    const facts = {app: app.name, line: app.line || 'main', active, disabled};
    const open = [];
    const browser = async () => { const b = await launch(app); open.push(b); return b.page; };
    const table = async (page) => {
        const answer = page.waitForResponse((r) => /\/invitations\/userRoleAssignment/.test(r.url()) && r.request().method() === 'GET', {timeout: H.T}).catch(() => null);
        await page.goto(app.url(`/index.php/${ctx.path}/en/management/settings/access`));
        const r = await answer;
        await idle(page).catch(() => {});
        await H.sleep(500);
        const rows = await page.getByRole('table', {name: /^Invitations \(/}).locator('tbody tr').evaluateAll((l) => l.map((tr) => [...tr.cells].map((c) => c.innerText.trim())));
        const api = r ? (await r.json()).items.map((i) => ({userId: i.userId, email: i.email, existingUser: i.existingUser && i.existingUser.email, newUser: i.newUser && i.newUser.email})) : null;
        return {rows, api};
    };
    try {
        const admin = await browser();
        await signIn(admin, 'admin');
        await H.createContext(admin, app, ctx);
        const since = new Date();
        const role = H.ROLE[app.name];
        await H.invite(admin, app, ctx.path, {...active, role});
        await H.invite(admin, app, ctx.path, {...disabled, role});
        const [a, d] = [await H.acceptLink(app, active.email, since), await H.acceptLink(app, disabled.email, since)];
        facts.before = await table(admin);
        const mgr = await browser();
        await signIn(mgr, 'rvaca', {contextPath: app.contextPath});
        await H.disableUser(mgr, app.contextPath, disabled.name);
        facts.disabledLink = await H.openAccept(await browser(), d.accept);
        // The accept request sent straight to the API for the disabled account (no page in between).
        const link = new URL(d.accept);
        const [id, key] = [link.searchParams.get('id'), link.searchParams.get('key')];
        const api = await browser();
        await api.goto(app.url(`/index.php/${ctx.path}/en/login`));
        const token = await api.locator('input[name="csrfToken"]').first().inputValue().catch(() => '');
        const put = async (verb, data) => {
            const r = await api.request.put(app.url(`/index.php/${ctx.path}/api/v1/invitations/${id}/key/${key}/${verb}`), {headers: {'X-Csrf-Token': token}, data});
            return {status: r.status(), body: H.flat(await r.text(), 300)};
        };
        facts.refine = (await put('refine', {invitationData: {username: `pr${tag}`, password: `pr${tag}pr${tag}`, givenName: {en: 'A'}, familyName: {en: 'B'}, userCountry: 'CA'}})).status;
        facts.finalize = await put('finalize', {});
        facts.afterDisabled = await table(admin);
        await shot(admin, 'table-after-disabled');
        facts.activeLink = await H.openAccept(await browser(), a.accept);
        facts.afterActive = await table(admin);
        await shot(admin, 'table-after-active');
    } catch (error) {
        facts.error = String(error.stack || error).slice(0, 1200);
    } finally {
        record('table', facts);
        for (const b of open) await b.close().catch(() => {});
    }
});
