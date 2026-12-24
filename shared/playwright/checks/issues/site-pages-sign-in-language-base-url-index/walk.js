// pkp-lib#13713: base_url[index] set on a site with two languages. A form sent from the site's own
// pages loses what was typed (sign-in, password reset), Administration opened signed out redirects without
// end, and "Change Language" there ends in a 404.
// Report: docs/issues/pkp-lib-13713-site-pages-sign-in-language-base-url-index.md
// WALK_MODE=steps (default)  the Steps, base_url[index] = <base_url>/index.php/index
//   example   the Steps' sign-in and language change with the config's own example form,
//             base_url[index] = http://site.test, behind the rewrite that form needs
//   hosts     the same site with the journal on a host of its own (base_url[publicknowledge] =
//             http://pkjournal.test): can the administrator still reach Administration?
//   reach     the other forms on the site's pages ("Clear Data Caches", "Register"), and the way
//             round for the language (chosen on the journal's dashboard)
//   confirm   `main` only: Administration with [security] password_timeout on, for an administrator
//             signed in on the journal; Site Settings saved with it off; an old login link
//   nb        what a fix must leave alone: no override, the journal's own pages, a journal with
//             an address of its own, a site with one language
const {forEachApp, launch, screen, record, note, idle, sql} = require('../../../probe');
const {setAddresses, rewriteProxy, navigations} = require('./lib');

const MODE = process.env.WALK_MODE || 'steps';
const CTX = 'publicknowledge';

forEachApp(async (app) => {
    const out = {mode: MODE, steps: []};
    const base = app.baseURL;
    let site = base; // the address a person types
    let page, close, nav, proxy;

    const open = async (options) => {
        ({page, close} = await launch(app, options));
        nav = navigations(page);
    };
    const state = async (label, extra = {}) => {
        const s = gaveUp ? {title: ''} : await screen(page);
        const went = nav.take();
        const row = {
            label, url: page.url(), title: s.title, gaveUp, hops: went.length, went: went.slice(0, 8),
            heading: await page.locator('h1').allInnerTexts().catch(() => []),
            error: await page.locator('.pkp_form_error, .pkp_form_error_list, .error').allInnerTexts().catch(() => []),
            body: (await page.locator('body').innerText().catch(() => '')).slice(0, 700),
            ...extra,
        };
        out.steps.push(row);
        console.log(`${app.name} ${label}: ${row.url} | ${row.title} | ${row.error.join(' / ').slice(0, 100)} ${gaveUp || ''}`);
        gaveUp = null;
        return row;
    };
    // Open an address; a browser that gives up on it (too many redirects) is recorded, not thrown.
    let gaveUp = null;
    const go = async (p) => {
        gaveUp = await page.goto(`${site}${p}`).then(() => null, (e) => String(e).split('\n')[0]);
        if (!gaveUp) await idle(page);
    };
    const login = async (username, password = username + username) => {
        const action = await page.locator('form#login').getAttribute('action');
        await page.locator('form#login input[name="username"]').fill(username);
        await page.locator('form#login input[name="password"]').fill(password);
        await Promise.all([page.waitForEvent('load'), page.locator('form#login button[type="submit"]').click()]);
        await idle(page);
        return {action};
    };
    const menu = async (locator) => {
        await page.locator('[data-cy="app-user-nav"] button').first().click();
        const link = page.locator(locator).first();
        await link.waitFor({state: 'visible'});
        const href = await link.getAttribute('href');
        await Promise.all([page.waitForEvent('load'), link.click()]);
        await idle(page);
        return {href};
    };
    const adminOnJournal = async () => {
        await go(`/index.php/${CTX}/en/login`);
        await login('admin', 'admin');
    };
    const toFrench = () => menu('a[href*="/user/setLocale/fr_CA"]');
    const signInAtSite = async (label) => {
        await adminOnJournal();
        await go('/index.php/index/en/admin');
        await state(`${label} Administration`);
        const {href} = await menu('a[href*="/login/signOut"]');
        await state(`${label} after Logout`, {href});
        const {action} = await login('admin', 'admin');
        return state(`${label} after Login on the site's login page`, {action, signedIn: await signedIn()});
    };
    // Whether the browser is signed in: the profile page of `context`, opened in a second tab.
    const signedIn = async (context = CTX) => {
        const tab = await page.context().newPage();
        try {
            await tab.goto(`${site}/index.php/${context}/en/user/profile`);
            return {profile: tab.url(), signedIn: !/\/login/.test(tab.url())};
        } finally { await tab.close(); }
    };
    const changeLanguage = async (label, address) => {
        await go(address);
        await state(`${label} before`);
        const {href} = await toFrench();
        return state(`${label} after French`, {href});
    };
    const run = async (label, fn) => {
        await open(site === base ? {} : {args: ['--host-resolver-rules=MAP site.test 127.0.0.1, MAP pkjournal.test 127.0.0.1']});
        try { await fn(); } catch (e) {
            await state(`${label} STOPPED`, {stopped: String(e).slice(0, 400)}).catch(() => {});
            note(`${app.name} ${label}: ${String(e).slice(0, 200)}`);
        } finally { await close(); }
    };
    // Press "Save" on the Site Settings tab now open; what the browser's request got, and the notice.
    const saveSettings = async () => {
        const seen = [];
        const onResponse = (r) => { if (r.request().method() !== 'GET') seen.push(`${r.request().method()} ${r.status()} ${r.url()}`); };
        const onFailed = (r) => { if (/\/api\//.test(r.url())) seen.push(`${r.method()} FAILED ${r.failure()?.errorText} ${r.url()}`); };
        page.on('response', onResponse); page.on('requestfailed', onFailed);
        await page.getByRole('button', {name: 'Save', exact: true}).filter({visible: true}).first().click();
        await page.waitForTimeout(3000); await idle(page);
        page.off('response', onResponse); page.off('requestfailed', onFailed);
        return {seen, says: await page.locator('[role="status"], .pkpNotification, [role="dialog"]').allInnerTexts()};
    };
    const resetPassword = async (label, loginAddress) => {
        await go(loginAddress);
        await page.locator('a[href*="/login/lostPassword"]').first().click();
        await page.locator('form#lostPasswordForm').waitFor();
        await state(`${label} form`);
        const since = new Date();
        await page.locator('form#lostPasswordForm input[name="email"]').fill('dbarnes@mailinator.com');
        await Promise.all([page.waitForEvent('load'), page.locator('form#lostPasswordForm button[type="submit"]').click()]);
        await idle(page);
        const mail = await app.fleetMail.find({to: 'dbarnes@mailinator.com', since, timeoutMs: 10_000}).then((m) => m.Subject, () => null);
        await state(`${label} sent`, {mail});
    };

    try {
        if (MODE === 'steps') {
            setAddresses(app, {overrides: {index: `${base}/index.php/index`}});
            await run('sign-in', () => signInAtSite('sign-in'));
            await run('password', () => resetPassword('password', '/index.php/index/en/login'));
            await run('signed out', async () => {
                await go('/index.php/index/en/admin');
                await state('signed out: Administration');
            });
            await run('language', async () => {
                await adminOnJournal();
                await changeLanguage('language', '/index.php/index/en/admin/settings');
            });
            // Control in the same setup: the journal's own login page and its password form.
            await run('journal password', () => resetPassword('journal password', `/index.php/${CTX}/en/login`));
        }

        if (MODE === 'example') {
            const port = Number(new URL(base).port) + 20000;
            site = `http://site.test:${port}`;
            proxy = await rewriteProxy(app, port, {'site.test': 'index'});
            setAddresses(app, {base: site, overrides: {index: site}, hosts: ['site.test', `site.test:${port}`]});
            await run('sign-in', () => signInAtSite('sign-in'));
            await run('language', async () => {
                await adminOnJournal();
                // The address the app itself links Administration's screens by.
                await go('/index.php/index/en/admin');
                const link = page.locator('a[href*="/admin/settings"]').first();
                await Promise.all([page.waitForEvent('load'), link.click()]);
                await idle(page);
                await state('language before');
                const {href} = await toFrench();
                await state('language after French', {href});
            });
        }

        if (MODE === 'hosts') {
            const port = Number(new URL(base).port) + 20000;
            const journal = `http://pkjournal.test:${port}`;
            site = `http://site.test:${port}`;
            proxy = await rewriteProxy(app, port, {'site.test': 'index', 'pkjournal.test': CTX});
            setAddresses(app, {base: site, overrides: {index: site, [CTX]: journal}, hosts: ['site.test', `site.test:${port}`, 'pkjournal.test', `pkjournal.test:${port}`]});
            await run('site', async () => {
                await go('/index.php/index/en/login');
                const {action} = await login('admin', 'admin');
                await state("site: after Login on the site's login page", {action});
                await go('/index.php/index/en/admin');
                await state('site: Administration');
            });
            await run('journal', async () => {
                await page.goto(`${journal}/en/login`);
                await login('admin', 'admin');
                await state("journal: after Login on the journal's login page");
                await go('/index.php/index/en/admin');
                await state('journal: Administration');
                // Administration typed on the journal's own host, where the session is.
                await page.goto(`${journal}/index.php/index/en/admin`); await idle(page);
                await state("journal: Administration typed on the journal's host", {addresses: await page.evaluate(() => [
                    ...[...document.querySelectorAll('a[href*="/admin"], pkp-button[href]')].map((a) => a.getAttribute('href')),
                    ...[...document.querySelectorAll('form[action]')].map((f) => `FORM ${f.action}`),
                    `pageBaseUrl ${window.pkp?.context?.pageBaseUrl}`, `apiBaseUrl ${window.pkp?.context?.apiBaseUrl}`,
                ])});
                await page.goto(`${journal}/index.php/index/en/admin/settings`); await idle(page);
                await state("journal: Site Settings typed on the journal's host", {save: await saveSettings()});
                await page.goto(`${journal}/index.php/index/en/admin`); await idle(page);
                await Promise.all([page.waitForEvent('load'), page.locator('form[action*="clearDataCache"] button').click()]).catch((e) => note(String(e).slice(0, 200)));
                await idle(page).catch(() => {});
                await state("journal: Clear Data Caches pressed on the journal's host");
                const {href} = await page.goto(`${journal}/en/management/settings/workflow`).then(() => idle(page)).then(toFrench);
                await state('journal: its own settings after French', {href});
            });
        }

        if (MODE === 'confirm') {
            const overrides = {index: `${base}/index.php/index`};
            const gate = '/index.php/index/en/admin/confirmAccess?source=%2Findex.php%2Findex%2Fen%2Fadmin';
            setAddresses(app, {overrides});
            await run('save', async () => {
                await adminOnJournal();
                await go('/index.php/index/en/admin/settings');
                await state('save: Site Settings', {save: await saveSettings()});
            });
            await run('old link', async () => {
                await go('/index.php/index/login?source=%2Findex.php%2Findex%2Fen%2Fadmin');
                await state('old link: login with a source and no language');
            });
            setAddresses(app, {overrides, passwordTimeout: 30});
            await run('confirm', async () => {
                await adminOnJournal();
                await go('/index.php/index/en/admin');
                await state('confirm: Administration');
                await go(gate);
                await state('confirm: Confirm Access');
                const action = await page.locator('form[action*="confirmAccessSubmit"]').getAttribute('action');
                await page.locator('form[action*="confirmAccessSubmit"] input[type="password"]').fill('admin');
                await Promise.all([page.waitForEvent('load').catch(() => {}), page.getByRole('button', {name: 'Submit', exact: true}).click()]);
                await idle(page).catch(() => {});
                await state('confirm: after Submit', {action});
            });
            setAddresses(app, {passwordTimeout: 30});
            await run('confirm control', async () => {
                await adminOnJournal();
                await go('/index.php/index/en/admin');
                await state('confirm, no base_url[index]: Administration');
            });
        }

        if (MODE === 'reach') {
            setAddresses(app, {overrides: {index: `${base}/index.php/index`}});
            await run('caches', async () => {
                await adminOnJournal();
                await go('/index.php/index/en/admin');
                await Promise.all([page.waitForEvent('load'), page.locator('form[action*="clearDataCache"] button').click()]);
                await idle(page);
                await state('caches after Clear Data Caches');
            });
            await run('language way round', async () => {
                await adminOnJournal();
                await changeLanguage('way round: journal', `/index.php/${CTX}/en/management/settings/workflow`);
                await go('/index.php/index/admin/settings');
                await state('way round: Site Settings from a link');
            });
            await run('language after the 404', async () => {
                await adminOnJournal();
                await changeLanguage('after the 404: site', '/index.php/index/en/admin/settings');
                await page.goBack(); await idle(page);
                await state('after the 404: Back');
                await go('/index.php/index/admin/settings');
                await state('after the 404: Back, then Site Settings from a link');
            });
            await run('register', async () => {
                await go('/index.php/index/en/user/register');
                await state('register form');
                const f = page.locator('form#register');
                await f.locator('input[name="givenName"]').fill('Lt24d');
                await f.locator('input[name="familyName"]').fill('Walker');
                await f.locator('input[name="affiliation"]').fill('Testing');
                await f.locator('select[name="country"]').selectOption('CA');
                await f.locator('input[name="email"]').fill('lt24dwalker@mailinator.com');
                await f.locator('input[name="username"]').fill('lt24dwalker');
                await f.locator('input[name="password"]').fill('lt24dwalker1');
                await f.locator('input[name="password2"]').fill('lt24dwalker1');
                await Promise.all([page.waitForEvent('load'), f.locator('button[type="submit"]').first().click()]);
                await idle(page);
                await state('register sent', {
                    givenName: await page.locator('form#register input[name="givenName"]').inputValue({timeout: 2000}).catch(() => 'no form'),
                    account: sql(app, "select count(*) from users where username='lt24dwalker'"),
                });
            });
        }

        if (MODE === 'nb') {
            const links = async (address) => {
                await go(address);
                await state(`links on ${address}`, {links: await page.evaluate(() => [...new Set([
                    ...[...document.querySelectorAll('a[href]')].map((a) => a.href),
                    ...[...document.querySelectorAll('form[action]')].map((f) => `FORM ${f.action}`),
                    `pageBaseUrl ${window.pkp?.context?.pageBaseUrl}`,
                ])].sort())});
            };
            const cases = {
                none: {},
                index: {index: `${base}/index.php/index`},
                journal: {index: `${base}/index.php/index`, [CTX]: `${base}/index.php/${CTX}`},
            };
            for (const [name, overrides] of Object.entries(cases)) {
                setAddresses(app, {overrides});
                await run(name, async () => {
                    await links(`/index.php/${CTX}/en/about`);
                    await go(`/index.php/${CTX}/en/dashboard`);
                    await state(`${name}: the journal's dashboard signed out`);
                    await adminOnJournal();
                    await state(`${name}: after Login on the journal's login page`, {signedIn: await signedIn()});
                    await links('/index.php/index/en/admin/contexts');
                    await changeLanguage(`${name}: journal`, `/index.php/${CTX}/en/management/settings/workflow`);
                    if (name === 'none') await changeLanguage(`${name}: site`, '/index.php/index/en/admin/settings');
                });
                if (name === 'none') await run(`${name} sign-in`, () => signInAtSite(`${name}: sign-in`));
            }
            // A site with one language: its addresses must stay without a language.
            sql(app, `update site set supported_locales='["en"]'`);
            setAddresses(app, {overrides: cases.index});
            await run('one language', async () => {
                await links('/index.php/index/login');
                const {action} = await login('admin', 'admin');
                await state('one language: after Login', {action, signedIn: await signedIn()});
            });
        }
    } finally {
        if (proxy) proxy.close();
        record(MODE, out);
    }
});
