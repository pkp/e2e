// pkp-lib#4595: a journal on a subdomain of the site's host; a visitor who has opened the
// site's page cannot stay signed in on the journal. Steps: .reports/issues/lt11e/steps.md,
// the report docs/issues/pkp-lib-4595-subdomain-journal-sign-in-lost.md.
// WALK_MODE=steps (default): the Steps, the control (journal first) and the way round
//   (sign in on the site's page); WALK_MODE=wayround: the way round alone.
//   WALK_MODE=nb: the neighbour, a journal on its own domain.
const {forEachApp, launch, screen, record, note, idle} = require('../../../probe');
const {hostConfig, rewriteProxy, resolverArgs, sessionCookies, cookieName} = require('./lib');

const MODE = process.env.WALK_MODE || 'steps';
const CONTEXT_NAME = {ojs: 'Journal of Public Knowledge', omp: 'Public Knowledge Press', ops: 'Public Knowledge Preprint Server'};

async function fresh(app, args, crashes) {
    const {page, close} = await launch(app, {args});
    page.context().on('response', (r) => {
        if (r.status() >= 500) crashes.push({status: r.status(), method: r.request().method(), url: r.url()});
    });
    return {page, close};
}

// Fill the login form on the page now open and press "Login"; wait for where it lands.
async function login(page, username) {
    await page.locator('input#username, input[name="username"]').first().fill(username);
    await page.locator('input#password, input[name="password"]').first().fill(username + username);
    const remember = page.locator('input[name="remember"]');
    if ((await remember.count()) && (await remember.first().isChecked())) await remember.first().uncheck();
    await Promise.all([
        page.waitForNavigation({waitUntil: 'load', timeout: 60_000}).catch(() => {}),
        page.getByRole('button', {name: /^(Login|Log In|Sign In)$/i}).first().click(),
    ]);
    await idle(page).catch(() => {});
}

async function state(page, cookie, label) {
    const s = await screen(page);
    const headerLogin = await page.getByRole('link', {name: 'Login', exact: true}).count();
    return {
        label,
        url: page.url(),
        title: s.title,
        onLoginPage: /\/login(\/|$)/.test(new URL(page.url()).pathname),
        headerLoginLinks: headerLogin,
        cookies: await sessionCookies(page, cookie),
        text: (s.text && (s.text.main || s.text.body || '') || '').slice(0, 400),
        screen: s,
    };
}

forEachApp(async (app) => {
    const crashes = [];
    const cookie = cookieName(app);
    const ctxName = CONTEXT_NAME[app.name];
    // A subdomain base_url needs the web server's rewrite: a proxy on fleet port + 20000 does it.
    const port = Number(new URL(app.baseURL).port) + 20000;
    if (MODE === 'nb') {
        // Neighbour: the journal on a domain of its own (base_url[publicknowledge] = http://pkjournal.test).
        const {site, journal} = hostConfig(app, {siteHost: 'site.test', journalHost: 'pkjournal.test', port});
        const proxy = await rewriteProxy(app, {journalHost: 'pkjournal.test', port});
        const {page, close} = await fresh(app, resolverArgs('site.test', 'pkjournal.test'), crashes);
        const out = {mode: 'nb', site, journal, browser: page.context().browser().version(), steps: []};
        try {
            await page.goto(`${site}/`); await idle(page);
            out.steps.push(await state(page, cookie, 'site home'));
            if (new URL(page.url()).hostname === 'site.test') {
                await page.getByRole('link', {name: ctxName}).first().click(); await idle(page);
            }
            out.steps.push(await state(page, cookie, 'journal home'));
            await page.getByRole('link', {name: 'Login', exact: true}).first().click(); await idle(page);
            await login(page, 'dbarnes');
            out.steps.push(await state(page, cookie, 'after sign-in'));
            await page.goto(`${journal}/en/dashboard`); await idle(page);
            out.steps.push(await state(page, cookie, 'dashboard'));
        } finally {
            out.crashes = crashes;
            record('nb', out);
            await close();
            proxy.close();
        }
        return;
    }

    const {site, journal} = hostConfig(app, {siteHost: 'site.test', journalHost: 'publicknowledge.site.test', port});
    const proxy = await rewriteProxy(app, {journalHost: 'publicknowledge.site.test', port});
    const args = resolverArgs('site.test');
    try {

    // The Steps.
    if (MODE === 'steps') {
        const {page, close} = await fresh(app, args, crashes);
        const out = {mode: 'steps', site, journal, browser: page.context().browser().version(), steps: []};
        try {
            await page.goto(`${site}/`); await idle(page);                                     // 1
            out.steps.push(await state(page, cookie, '1 site home'));
            if (new URL(page.url()).hostname === 'site.test') {                            // 2 (a one-journal site sends the visitor on by itself)
                await page.getByRole('link', {name: ctxName}).first().click(); await idle(page);
            }
            out.steps.push(await state(page, cookie, '2 journal home'));
            await page.getByRole('link', {name: 'Login', exact: true}).first().click(); await idle(page); // 3
            out.steps.push(await state(page, cookie, '3 login page'));
            await login(page, 'dbarnes');                                                     // 4
            out.steps.push(await state(page, cookie, '4 after sign-in'));
            await page.goto(`${journal}/en/dashboard`); await idle(page);            // 5
            out.steps.push(await state(page, cookie, '5 dashboard'));
        } catch (e) {
            out.error = String(e).slice(0, 500);
            note(`${app.name} steps: ${out.error}`);
        } finally {
            out.crashes = crashes.slice();
            record('steps', out);
            await close();
        }
    }
    if (process.env.PROBE_RUN === 'fix') return;  // eslint-disable-line no-useless-return

    // Control: a fresh browser that opens the journal first.
    if (MODE === 'steps') {
        const {page, close} = await fresh(app, args, crashes);
        const out = {mode: 'control', steps: []};
        try {
            await page.goto(`${journal}/`); await idle(page);
            await page.getByRole('link', {name: 'Login', exact: true}).first().click(); await idle(page);
            await login(page, 'dbarnes');
            out.steps.push(await state(page, cookie, 'after sign-in'));
            await page.goto(`${journal}/en/dashboard`); await idle(page);
            out.steps.push(await state(page, cookie, 'dashboard'));
        } catch (e) {
            out.error = String(e).slice(0, 500);
        } finally {
            record('control', out);
            await close();
        }
    }

    // Way round: sign in on the site's own login page, then open the journal.
    {
        const {page, close} = await fresh(app, args, crashes);
        const out = {mode: 'wayround', steps: []};
        try {
            await page.goto(`${site}/index.php/index/en/login`); await idle(page);
            await login(page, 'dbarnes');
            out.steps.push(await state(page, cookie, 'after site sign-in'));
            await page.goto(`${journal}/en/dashboard`); await idle(page);
            out.steps.push(await state(page, cookie, 'journal dashboard'));
        } catch (e) {
            out.error = String(e).slice(0, 500);
        } finally {
            out.crashes = crashes;
            record('wayround', out);
            await close();
        }
    }
    } finally {
        proxy.close();
    }
});
