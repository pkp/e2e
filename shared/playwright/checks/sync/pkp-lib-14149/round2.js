// Round 2 of the PR review of pkp/pkp-lib#12807 (pkp-lib#14149 with ui-library#1116 on main, #13272
// with #1117 on 3.5): invitation links that lost their key or number, and "Change Language" on a
// page whose address holds several parameters. On PKP's default test dataset (a dataset fleet), the
// three apps; the reviewer's link on the journal and the press only:
//   PROBE_FEATURE=<dataset fleet feature> PROBE_AGENT=<id> node bin/probe.js all \
//     shared/playwright/checks/sync/pkp-lib-14149/round2.js
// (PKP_E2E_LINE=stable-3_5_0 in front for 3.5). About a minute per app.
const {forEachApp, launch, signIn, record, note, idle, shot} = require('../../../probe');
const A9 = require('../../issues/reviewer-link-dead-after-second-request/lib.js');
const L = require('../../issues/reviewer-link-blank-page-signed-in-as-another/lib.js');

const AUTHOR = {ojs: 'dsokoloff', omp: 'afinkel'};
/** The number and key are made up unless a real link is given. */
const DAMAGED = {
    'no key': '?id=1', 'empty key': '?id=1&key=', 'no number': '?key=abc123', 'word as number': '?id=abc&key=abc123',
    'html ampersand': '?id=1&amp;key=abc123', 'nothing': '', 'wrong key': '?id=1&key=abc123',
};

forEachApp(async (app) => {
    const facts = {app: app.name, line: app.line || 'main'};
    const step = async (key, fn) => {
        try {
            facts[key] = await fn();
        } catch (e) {
            facts[key] = {error: L.flat(e.message, 400)};
            note(`${app.name}: ${key} failed: ${L.flat(e.message, 200)}`);
        }
        return facts[key];
    };
    const path = (u) => String(u).replace(/^https?:\/\/[^/]+/, '').replace(/(key=)[^&#]+/, '$1…');
    /** The initials menu's link to French, as the page draws it, then pressed. */
    const french = async (page, key) => {
        const before = page.url();
        await page.locator('header, [role="banner"]').getByRole('button').last().click();
        const link = page.locator('a[href*="/user/setLocale/fr_CA"]').first();
        await link.waitFor({timeout: 10_000});
        const href = await link.getAttribute('href');
        await Promise.all([page.waitForURL(/\/fr_CA(\/|$|\?)/, {timeout: 30_000}), link.click()]);
        await idle(page).catch(() => {});
        await shot(page, key).catch(() => {});
        return {before: path(before), after: path(page.url()), sameParameters: new URL(before).search === new URL(page.url()).search,
            sameFragment: new URL(before).hash === new URL(page.url()).hash, encoded: /source=https?%3A/.test(href), lang: await page.locator('html').getAttribute('lang')};
    };

    const out = await launch(app);
    for (const op of ['accept', 'decline']) {
        await step(`links-${op}`, async () => {
            const res = {};
            for (const [name, q] of Object.entries(DAMAGED)) {
                const r = await out.page.goto(app.url(`/index.php/${app.contextPath}/en/invitation/${op}${q}`));
                res[name] = `${r.status()} ${L.flat(await out.page.locator('body').innerText(), 60)} | ${r.headers()['referrer-policy'] || 'no policy'}`;
            }
            return res;
        });
    }
    await out.close();

    const ed = await launch(app);
    const page = ed.page;
    await signIn(page, 'dbarnes');
    const id = {ojs: 7, omp: 2, ops: 1}[app.name];
    const back = () => page.goto(app.url(`/index.php/${app.contextPath}/en/user/profile`)).then(() => idle(page));
    await step('language-workflow', async () => {
        await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?currentViewId=active&searchPhrase=a%26b&page=1`));
        await idle(page);
        return french(page, 'language-workflow');
    });
    await step('language-raw-source', async () => { // what the link sent before the PRs
        await back();
        const u = app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?currentViewId=active&searchPhrase=ab&page=1`);
        await page.goto(app.url(`/index.php/${app.contextPath}/en/user/setLocale/fr_CA?source=${u}`));
        return {after: path(page.url())};
    });
    await step('language-settings-tab', async () => {
        await back();
        await page.goto(app.url(`/index.php/${app.contextPath}/en/management/settings/website#setup`));
        await idle(page);
        return french(page, 'language-settings-tab');
    });
    await step('language-administration', async () => {
        const ad = await launch(app);
        try {
            await signIn(ad.page, 'admin');
            await ad.page.goto(app.url('/index.php/index/en/user/profile'));
            await idle(ad.page);
            return await french(ad.page, 'language-administration');
        } finally {
            await ad.close();
        }
    });

    const c = A9.CASES[app.name];
    if (c) {
        const r = c.reminded;
        await back();
        await step('setting', () => A9.enableOneClick(page, app));
        const since = new Date();
        await step('add', async () => A9.addReviewer(page, await A9.openWorkflow(page, app, c.b), r.name));
        const mail = await step('mail', () => A9.waitMail(app, A9.mailOf(r.username), since, A9.REQUEST));
        if (mail.link) {
            const other = await launch(app);
            await signIn(other.page, AUTHOR[app.name]);
            await step('reviewer-link-french', async () => {
                await other.page.goto(mail.link);
                await idle(other.page);
                const sw = await french(other.page, 'reviewer-link-french');
                const signOut = other.page.locator('a[href*="/login/signOut?source="]').first();
                await signOut.click();
                await other.page.waitForURL(/\/reviewer\/submission/, {timeout: 30_000}).catch(() => {});
                await idle(other.page).catch(() => {});
                return {...sw, landed: path(other.page.url()), wizard: (await other.page.locator('#reviewTabs').count()) > 0};
            });
            await other.close();
            facts.mail = {subject: mail.subject, link: A9.masked(mail.link)};
        }
    }
    record('summary-round2', facts);
    await ed.close();
});
