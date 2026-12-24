// pkp-lib#4595: a journal on a subdomain of the site's host; a visitor who has opened the
// site's page cannot stay signed in on the journal.
// Report: docs/issues/pkp-lib-4595-subdomain-journal-sign-in-lost.md.
// WALK_MODE=steps (default): the Steps, the control (journal first) and the way round
//   (sign in on the site's page); WALK_MODE=wayround: the way round alone.
//   WALK_MODE=nb: the neighbour, a journal on its own domain.
//   WALK_MODE=sitelogin: signing in on the main address's own login page, then opening the
//   journal, from several starting points (siteLoginCases; CASES=a,b narrows). SITE_SETUP=one first leaves the site one
//   language, on screen (Site Settings); SITE_SETUP=two-journals also creates a second journal.
//   Both sign in on the install's own address, so they start from a fresh reset.
//   WALK_MODE=pairs: other pairs of hosts, each: one opened first, then the sign-in on the other (hostPairs).
//   WALK_MODE=upgrade: cookies from before the fix, then the fix, then the sign-in (upgradeCases). It
//   applies and reverts FIX_DIFF itself, so it runs under the exclusive app lock on clean checkouts.
//   COOKIE_ENCRYPTION=on turns [security] cookie_encryption on for the run.
const {forEachApp, launch, signIn, screen, record, note, idle} = require('../../../probe');
const {hostConfig, addressConfig, tryFix, rewriteProxy, resolverArgs, sessionCookies, cookieName, WORDS, oneSiteLanguage, secondContext} = require('./lib');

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

const loginForm = async (page) => (await page.locator('input[name="username"]').count()) > 0;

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

/**
 * Signing in on the main address's own login page, each case in a fresh browser:
 *   main-first     the main address's login page is the first page opened
 *   after-loss     the Steps first (the sign-in on the journal is lost)
 *   journal-first  the journal's home page opened first, signed out
 *   both           after-loss, then a second sign-in on the journal's own login page
 *   main-between   no site sign-in: the journal's home page, the main address, then a sign-in on the journal
 *   next-sign-in   no site sign-in: signed in on the journal, the main address, "Logout", a sign-in on the journal
 *   signed-in      no site sign-in: signed in on the journal, then the main address opened
 */
async function siteLoginCases(app, {site, journal, args, log, cookie, crashes, lang, home}) {
    const siteLogin = `${site}/index.php/index${lang}/login`;
    const cases = {
        'main-first': async () => {},
        'after-loss': async (page, step) => {
            await page.goto(`${site}/`); await idle(page);
            await step('main address');
            await page.goto(`${journal}${lang}/login`); await idle(page);
            await login(page, 'dbarnes');
            await step('signed in on the journal');
        },
        both: (page, step) => cases['after-loss'](page, step),
        'journal-first': async (page, step) => {
            await page.goto(`${journal}/`); await idle(page);
            await step('journal home');
        },
        'main-between': async (page, step) => {
            await page.goto(`${journal}/`); await idle(page);
            await page.goto(`${site}/`); await idle(page);
            await step('main address after the journal home');
            await page.goto(`${journal}${lang}/login`); await idle(page);
            await login(page, 'dbarnes');
            await step('signed in on the journal');
        },
        'next-sign-in': async (page, step) => {
            await page.goto(`${journal}${lang}/login`); await idle(page);
            await login(page, 'dbarnes');
            await page.goto(`${site}/`); await idle(page);
            await page.goto(`${journal}${lang}/dashboard`); await idle(page);
            await step('still signed in after the main address');
            await page.locator('[data-cy="app-user-nav"] button').first().click();
            const out = page.locator('a[href*="/login/signOut"]').first();
            await out.waitFor({state: 'visible'});
            await Promise.all([page.waitForEvent('load'), out.click()]); await idle(page);
            await step('after Logout');
            await page.goto(`${journal}${lang}/login`); await idle(page);
            await login(page, 'dbarnes');
            await step('signed in on the journal again');
        },
        'signed-in': async (page, step) => {
            await page.goto(`${journal}${lang}/login`); await idle(page);
            await login(page, 'dbarnes');
            await step('signed in on the journal');
            await page.goto(siteLogin); await idle(page);
            await step('main address');
        },
    };
    const only = (process.env.CASES || '').split(',').filter(Boolean);
    for (const [name, before] of Object.entries(cases).filter(([n]) => !only.length || only.includes(n))) {
        const {page, close} = await fresh(app, args, crashes);
        const out = {mode: 'sitelogin', case: name, steps: []};
        const step = async (label) => {
            const {screen: s, ...row} = await state(page, cookie, label);
            row.header = ((s.text && s.text.header) || '').replace(/\s+/g, ' ').slice(0, 200);
            row.error = await page.locator('.pkp_form_error, .error').allInnerTexts().catch(() => []);
            row.requests = log.splice(0);
            out.steps.push(row);
            console.log(`${app.name} ${name} | ${label}: ${row.url} | ${row.title} | ${row.error.join('/').trim()} | ${JSON.stringify(row.cookies.map((c) => `${c.domain}=${c.value}`))}`);
        };
        try {
            log.splice(0);
            await before(page, step);
            if (!['signed-in', 'main-between', 'next-sign-in'].includes(name)) {
                if (home) {
                    // Two journals: the site's home page lists them and has a header of its own.
                    await page.goto(`${site}/`); await idle(page);
                    await step('site home');
                    await page.getByRole('link', {name: 'Login', exact: true}).first().click(); await idle(page);
                } else {
                    await page.goto(siteLogin); await idle(page);
                }
                await step('site login page');
                // With the fix in, a browser signed in on the journal is signed in here too: no form.
                if (await loginForm(page)) {
                    await login(page, 'dbarnes');
                    await step('after Login on the site login page');
                }
            }
            if (name === 'both') {
                await page.goto(`${journal}${lang}/login`); await idle(page);
                if (await loginForm(page)) {
                    await login(page, 'dbarnes');
                    await step('after Login on the journal as well');
                }
            }
            await page.goto(`${journal}${lang}/dashboard`); await idle(page);
            await step('journal dashboard');
            await page.goto(`${journal}${lang}/dashboard`); await idle(page);
            await step('journal dashboard again');
        } catch (e) {
            out.error = String(e).slice(0, 500);
            note(`${app.name} ${name}: ${out.error}`);
        } finally {
            out.crashes = crashes.splice(0);
            record(`sitelogin-${name}`, out);
            await close();
        }
    }
}

/** One browser: `drive(page, step)`, each step's screen, cookies and requests recorded as `<mode>-<name>`. */
async function runCase(app, {mode, name, args, log, cookie, crashes, extra = {}}, drive) {
    const {page, close} = await fresh(app, args, crashes);
    const out = {mode, case: name, ...extra, steps: []};
    const step = async (label) => {
        const {screen: s, ...row} = await state(page, cookie, label);
        row.requests = log.splice(0);
        out.steps.push(row);
        console.log(`${app.name} ${mode} ${name} | ${label}: ${row.url} | ${row.title} | ${JSON.stringify(row.cookies.map((c) => `${c.domain}=${c.value}`))}`);
    };
    try {
        log.splice(0);
        await drive(page, step);
    } catch (e) {
        out.error = String(e).slice(0, 500);
        note(`${app.name} ${name}: ${out.error}`);
    } finally {
        out.crashes = crashes.splice(0);
        record(`${mode}-${name}`, out);
        await close();
    }
}

/**
 * Pairs of hosts one install answers on. `first` is opened, then the login page on `then`; `map`
 * is what the web server puts in front of a path on each host (the bare and the www. name alike).
 */
async function hostPairs(app, {port, log, cookie, crashes}) {
    const CTX = 'publicknowledge';
    const u = (host) => `http://${host}:${port}`;
    const template = {base: 'www.site.test', overrides: {index: 'www.site.test', [CTX]: 'journal.site.test'}, map: {'www.site.test': 'index', 'site.test': 'index', 'journal.site.test': CTX}, login: '/en/login', then: 'journal.site.test'};
    const plain = {map: {}, login: `/index.php/${CTX}/en/login`, then: 'www.site.test', first: 'site.test'};
    const pairs = {
        // The config template's own example: www.example.com beside myOtherJournal.example.com.
        template: {...template, first: 'www.site.test'},
        // The same install, the bare name answered by the app too and opened first.
        'template-bare': {...template, first: 'site.test'},
        // No base_url[...] line: one install answering on its name with and without www.
        plain: {...plain, base: 'site.test'},
        'plain-www': {...plain, base: 'www.site.test'},
        // The site on site.test, the journal on a domain of its own with and without www.
        'own-www': {base: 'site.test', overrides: {index: 'site.test', [CTX]: 'www.pkjournal.test'}, map: {'site.test': 'index', 'www.pkjournal.test': CTX, 'pkjournal.test': CTX}, login: '/en/login', then: 'www.pkjournal.test', first: 'pkjournal.test'},
    };
    const only = (process.env.CASES || '').split(',').filter(Boolean);
    for (const [name, p] of Object.entries(pairs).filter(([n]) => !only.length || only.includes(n))) {
        const hosts = [...new Set([...Object.keys(p.map), p.first, p.then])];
        addressConfig(app, {base: u(p.base), overrides: Object.fromEntries(Object.entries(p.overrides || {}).map(([k, h]) => [k, u(h)])), hosts, port});
        const proxy = await rewriteProxy(app, {prefixes: p.map, port, log, cookie});
        try {
            await runCase(app, {mode: 'pairs', name, args: resolverArgs('site.test', 'pkjournal.test'), log, cookie, crashes, extra: {setup: p}}, async (page, step) => {
                await page.goto(`${u(p.first)}/`); await idle(page);
                await step(`${p.first} opened`);
                await page.goto(`${u(p.then)}${p.login}`); await idle(page);
                await step(`${p.then} login page`);
                await login(page, 'dbarnes');
                await step(`signed in on ${p.then}`);
            });
        } finally { proxy.close(); }
    }
}

/**
 * The upgrade: a browser with cookies from before the fix, the fix applied, then the sign-in on the journal.
 *   journal-cookie  the journal's home page was opened (one cookie, for the journal's host)
 *   lost            the Steps were taken (two cookies, the sign-in lost)
 *   signed-in       signed in on the journal, the main address never opened
 */
async function upgradeCases(app, {site, journal, args, log, cookie, crashes}) {
    const diff = process.env.FIX_DIFF;
    if (!diff) throw new Error('WALK_MODE=upgrade needs FIX_DIFF=<fix.diff>');
    const before = {
        'journal-cookie': async (page) => { await page.goto(`${journal}/`); await idle(page); },
        lost: async (page) => {
            await page.goto(`${site}/`); await idle(page);
            await page.goto(`${journal}/en/login`); await idle(page);
            await login(page, 'dbarnes');
        },
        'signed-in': async (page) => {
            await page.goto(`${journal}/en/login`); await idle(page);
            await login(page, 'dbarnes');
        },
    };
    for (const [name, prepare] of Object.entries(before)) {
        await runCase(app, {mode: 'upgrade', name, args, log, cookie, crashes, extra: {diff}}, async (page, step) => {
            await prepare(page);
            await step('before the fix');
            tryFix(app, 'apply', diff);
            try {
                await page.goto(`${journal}/en/dashboard`); await idle(page);
                await step('fix in: journal dashboard');
                if (await loginForm(page)) {
                    await login(page, 'dbarnes');
                    await step('fix in: signed in');
                }
                await page.goto(`${journal}/en/dashboard`); await idle(page);
                await step('fix in: journal dashboard again');
            } finally { tryFix(app, 'revert', diff); }
        });
    }
}

forEachApp(async (app) => {
    const crashes = [];
    const cookie = cookieName(app);
    const ctxName = CONTEXT_NAME[app.name];
    // A subdomain base_url needs the web server's rewrite: a proxy on fleet port + 20000 does it.
    const port = Number(new URL(app.baseURL).port) + 20000;
    if (MODE === 'pairs') {
        await hostPairs(app, {port, log: [], cookie, crashes});
        return;
    }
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

    const setup = MODE === 'sitelogin' ? process.env.SITE_SETUP || '' : '';
    if (setup) {
        const {page, close} = await fresh(app, [], crashes);
        try {
            await signIn(page, 'admin');
            const made = {languages: await oneSiteLanguage(page)};
            if (setup === 'two-journals') {
                made.second = await secondContext(page, app, {name: `h24a Second ${WORDS[app.name].noun}`, initials: 'H24A', path: 'h24asecond', email: 'h24a.second@mailinator.com'});
            }
            record('sitelogin-setup', made);
            console.log(app.name, 'setup', JSON.stringify(made));
        } finally { await close(); }
    }
    const {site, journal} = hostConfig(app, {siteHost: 'site.test', journalHost: 'publicknowledge.site.test', port, encryptCookies: process.env.COOKIE_ENCRYPTION === 'on'});
    const log = [];
    const proxy = await rewriteProxy(app, {journalHost: 'publicknowledge.site.test', port, log, cookie});
    const args = resolverArgs('site.test');
    try {

    if (MODE === 'upgrade') {
        await upgradeCases(app, {site, journal, args, log, cookie, crashes});
        return;
    }
    if (MODE === 'sitelogin') {
        await siteLoginCases(app, {site, journal, args, log, cookie, crashes, lang: setup ? '' : '/en', home: setup === 'two-journals'});
        return;
    }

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
