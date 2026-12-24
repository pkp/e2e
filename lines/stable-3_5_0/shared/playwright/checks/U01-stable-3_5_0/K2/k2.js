// U01 on stable-3_5_0, claim check K2 (2026-12-24): the emailed reset and the forced change.
// Spec: lines/stable-3_5_0/docs/specs/U01-login-and-sessions.md, Actors rows "Request a password reset" to "Flag an
// account…", the Fields of the three password pages, Rules 7-11a, Side effects "On a reset request", Settings
// "Minimum password length", A5, A10, A11, A19 (retired A3).
//
//   PART=reset   shared. The lost-password page; a reset for one account per permission level; the "Reset Password" page's
//                refusals and six characters; the other session; a link used, dead by a sign-in, by a password change on
//                Profile, altered, of a merged account; a flagged account's reset; who is signed in and opens the link.
//   PART=forced  shared. The wizard's "Users" list, "Add User" and "Edit User" with the box; the forced page per permission
//                level at a journal's Login and the site's; its refusals; the other sessions; a held address; "Keep me
//                logged in"; leaving a password page half filled; who can open the wizard; Users & Roles; "Create New
//                Reviewer" {OJS OMP}.
//   PART=misc    shared. The PHP messages a reset request raises (CLI replay with E_ALL); ALTCHA on the default server and
//                the validation variant, with and without JavaScript; registration disabled; a link whose life is set
//                short by a configuration copy; Site Settings of a site with one journal (a copy of the database with the
//                others removed, the page rendered by the PHP CLI; database and configuration copies removed after).
//   PART=site    EXCLUSIVE (site-wide minimum length and Site Name, both put back). Site Settings' side tabs; 9 characters
//                on both pages; the email and the PHP messages with a Site Name.
//
// Run, per app, part and run (r1, then r2; s1/s2 on this version), from the repo root:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PART=reset PROBE_FEATURE=U01-stable-3_5_0 PROBE_AGENT=ccK2 \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U01-stable-3_5_0/K2/k2.js
//   STEPS=<regex> drives only the steps of the part whose name matches (reset's `signedInOpens` needs its `level-…` steps).
// Helpers: lib.js beside this; the CLI replay is main's shared/playwright/checks/U01/I07A/cli-request.php.
// No assertions: <part>-facts-<run>-<app>.json holds what was read, <part>-<name>-<run>-<app>.json/png the screens.
const {execFileSync} = require('child_process');
const {forEachApp, signIn, sql, loc, note} = require('../../../probe');
const {REPO, T, sleep, flat, strip, pw, toolkit, fs, path, tag, outFile} = require('./lib.js');

const PART = process.env.PART;
if (!['reset', 'forced', 'misc', 'site'].includes(PART)) throw new Error('PART=reset|forced|misc|site');
const GOOD = 'Fine-pass-1';

forEachApp(async (app) => {
    const isOPS = app.name === 'ops', isOMP = app.name === 'omp', isOJS = app.name === 'ojs';
    const K = toolkit(app, PART), {step, facts} = K;
    const t = tag(`u01k2${PART[0]}`);
    const un = (k) => `${t}${k}`, mail = (k) => `${un(k)}@mail.test`;
    const J = t, at = (p) => app.url(`/index.php/${J}${p}`);
    const flagOf = (k) => sql(app, `select must_change_password from users where username='${un(k)}'`);
    async function seed(list, extra = {}) {
        const users = list.filter(Boolean).map(([k, role]) => ({username: un(k), roles: [role], givenName: `K2${k}`, familyName: 'Probe'}));
        const ctx = await app.api.createContext({tag: t, context: {name: `U01 K2 ${t}`, acronym: 'K2', contactName: 'K2 Contact', contactEmail: `${t}contact@mail.test`, supportedLocales: ['en', 'fr_CA']},
            ...(isOJS ? {sections: [{abbrev: 'ART', title: 'Articles'}]} : {}), ...(isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints'}]} : {}), users, ...extra});
        facts.seed = {t, contextId: ctx.contextId};
        K.save();
        return ctx;
    }
    const withBrowser = async (fn, opts) => { const b = await K.browser(opts); try { return await fn(b); } finally { await b.close(); } };
    const goneBack = (page) => page.locator('main a, .page a, .app__page a').evaluateAll((as) => as.filter((a) => a.getClientRects().length).map((a) => a.innerText.trim()).filter(Boolean));

    // ═════════════════════════════════════════════════════════════════ reset
    async function partReset() {
        const levels = [['mg', 'manager'], !isOPS && ['ed', 'editor'], !isOPS && ['pe', 'productionEditor'], ['se', 'sectionEditor'], !isOPS && ['as', 'copyeditor'], !isOPS && ['rv', 'externalReviewer'], ['au', 'author'], ['rd', 'reader']].filter(Boolean);
        const ctx = await seed([...levels, ['f1', 'author'], ['b1', 'author'], ['d1', 'author'], ['p1', 'author'], ['m1', 'author'], ['m2', 'author'], ['g1', 'author'], ['s1', 'author'], ['w1', 'author']]);

        await step('lostPage', () => withBrowser(async ({page}) => {
            const o = {};
            for (const [k, c, l] of [['journal', J, 'en'], ['site', 'index', 'en'], ['french', J, 'fr_CA']]) {
                await page.goto(app.url(`/index.php/${c}/${l}/login`)); await K.settle(page);
                const forgot = page.locator('form#login a[href*="lostPassword"]');
                const text = flat(await forgot.innerText());
                await forgot.click(); await page.waitForURL(/lostPassword/); await K.settle(page);
                o[k] = {forgot: text, ...(await K.look(page, `lost-${k}`)), form: await K.formFacts(K.lostForm(page)), altcha: await page.locator('altcha-widget').count()};
            }
            await page.goto(at('/en/login/lostPassword')); await K.settle(page);
            const box = K.lostForm(page).locator('input[name="email"]'), button = K.lostForm(page).locator('button[type="submit"]');
            await loc(page, 'lost-password page: email box', box);
            o.boxType = await box.getAttribute('type');
            for (const [k, v] of [['empty', ''], ['notAnAddress', 'not-an-address'], ['username', un('f1')]]) {
                await box.fill(v);
                const posts = await K.press(page, button);
                o[k] = {sent: posts.length, browserSays: await box.evaluate((e) => e.validationMessage).catch(() => null), url: strip(page.url())};
            }
            // left with an address typed and unsent
            await box.fill('typed@mail.test');
            await page.goto(at('/en/login')); await K.settle(page);
            o.leftTyped = strip(page.url());
            return o;
        }));

        await step('unknownAddress', () => withBrowser(async ({page}) => {
            const a = await K.askReset(page, J, 'nobody@mail.test', 'ask-unknown');
            const button = page.locator('main a, .page a').filter({hasText: /^\s*Login\s*$/}).last();
            await K.press(page, button);
            const back = await K.look(page, 'ask-unknown-login-link');
            await sleep(4000);
            return {answer: a, loginLinkLeadsTo: {url: back.url.replace(/\?.*/, ''), h1: back.h1, loginForm: back.loginForm}, mails: await app.mail.count({to: 'nobody@mail.test', since: a.since})};
        }));

        // One account per permission level, plus the Site Administrator (whose password is left alone).
        for (const [k] of levels) await step(`level-${k}`, () => withBrowser(async ({page}) => {
            const o = {}, a = await K.askReset(page, J, mail(k), `lvl-${k}-asked`);
            const m = await K.resetMail(mail(k), a.since);
            Object.assign(o, {answer: a.text, mail: K.pub(m)});
            o.form = await K.go(page, m.link, `lvl-${k}-form`);
            o.saved = await K.saveReset(page, 'Ab-123', 'Ab-123', `lvl-${k}-saved`);
            o.links = await goneBack(page);
            await K.press(page, page.locator('main a, .page a').filter({hasText: /^\s*Login\s*$/}).last());
            const l = await K.look(page, `lvl-${k}-login-link`);
            o.loginLink = {url: l.url.replace(/\?.*/, ''), loginForm: l.loginForm, initials: l.initials};
            await K.submitLogin(page, un(k), 'Ab-123');
            o.signedIn = await K.look(page, `lvl-${k}-signed-in`);
            await sleep(1500);
            o.mailsInAll = await app.mail.count({to: mail(k), since: a.since});
            return o;
        }));
        await step('level-admin', () => withBrowser(async ({page}) => {
            const a = await K.askReset(page, 'index', 'admin@mail.test', 'lvl-admin-asked');
            const m = await K.resetMail('admin@mail.test', a.since);
            return {answer: a.text, mail: K.pub(m), form: await K.go(page, m.link, 'lvl-admin-form')};
        }));
        await step('french', () => withBrowser(async ({page}) => {
            const a = await K.askReset(page, J, mail('f1'), 'fr-asked', {locale: 'fr_CA'});
            const m = await K.resetMail(mail('f1'), a.since);
            return {answer: a, mail: K.pub(m), form: await K.go(page, m.link, 'fr-form')};
        }));
        await step('upperCaseAddress', () => withBrowser(async ({page}) => {
            const a = await K.askReset(page, J, mail('f1').toUpperCase(), 'upper-asked');
            return {answer: a.text, mail: K.pub(await K.resetMail(mail('f1'), a.since, 6000))};
        }));

        // The form's own refusals.
        await step('refusals', () => withBrowser(async ({page}) => {
            const o = {}, a = await K.askReset(page, J, mail('f1'), 'ref-asked');
            const m = await K.resetMail(mail('f1'), a.since);
            o.first = {...(await K.go(page, m.link, 'ref-first')), form: await K.formFacts(K.resetForm(page))};
            await loc(page, 'Reset Password: "New password"', K.resetForm(page).locator('input[name="password"]'));
            for (const [k, x, y] of [['empty', '', ''], ['onlyFirst', GOOD, ''], ['five', 'Ab-12', 'Ab-12'], ['mismatch', GOOD, `${GOOD}x`]]) {
                await page.goto(m.link); await K.settle(page);
                o[k] = {...(await K.saveReset(page, x, y, `ref-${k}`)), form: await K.formFacts(K.resetForm(page))};
            }
            o.mismatchThenRight = await K.saveReset(page, 'password1', 'password1', 'ref-then-password1');
            o.password1SignsIn = await K.login({page}, J, un('f1'), 'password1', 'ref-password1-signin');
            return o;
        }));

        // The other session; the used link; the old password; the link and a second one asked for the same account.
        await step('otherSession', async () => {
            const o = {}, B = await K.browser(), A = await K.browser();
            try {
                o.bSignedIn = await K.login(B, J, un('b1'), pw(un('b1')), 'os-b-signed-in');
                const a = await K.askReset(A.page, J, mail('b1'), 'os-asked');
                const m1 = await K.resetMail(mail('b1'), a.since);
                const a2 = await K.askReset(A.page, J, mail('b1'), 'os-asked-again');
                const m2 = await K.resetMail(mail('b1'), a2.since);
                o.bAfterRequest = await K.go(B.page, at('/en/user/profile'), 'os-b-after-request');
                o.firstLinkAfterSecondRequest = await K.go(A.page, m1.link, 'os-first-link');
                o.secondLink = await K.go(A.page, m2.link, 'os-second-link');
                o.saved = await K.saveReset(A.page, GOOD, GOOD, 'os-saved');
                o.resetterAfter = await K.go(A.page, at('/en/dashboard/mySubmissions'), 'os-resetter-dashboard');
                o.bAfterReset = await K.go(B.page, at('/en/user/profile'), 'os-b-after-reset');
                o.usedLink = await K.go(A.page, m2.link, 'os-used-link');
                o.usedLinkLinks = await goneBack(A.page);
                await K.press(A.page, A.page.locator('main a, .page a').filter({hasText: /^\s*Reset Password\s*$/}).last());
                o.backLink = await K.look(A.page, 'os-used-link-back');
                o.otherLink = await K.go(A.page, m1.link, 'os-first-link-after');
                o.oldPassword = await K.login(A, J, un('b1'), pw(un('b1')), 'os-old-password');
                o.newPassword = await K.login(A, J, un('b1'), GOOD, 'os-new-password');
                return o;
            } finally { await A.close(); await B.close(); }
        });

        // Dead by a sign-in, the account's password already stored the app's own way; and a form held open through one.
        await step('deadBySignIn', async () => {
            const o = {}, A = await K.browser(), B = await K.browser();
            try {
                await K.login(B, J, un('d1'), pw(un('d1')), 'ds-first-ever');
                await sleep(1500);
                const a = await K.askReset(A.page, J, mail('d1'), 'ds-asked');
                const m = await K.resetMail(mail('d1'), a.since);
                o.open = await K.go(A.page, m.link, 'ds-open');
                o.openAgain = await K.go(A.page, m.link, 'ds-open-again');
                const C = await K.browser();
                o.signIn = await K.login(C, J, un('d1'), pw(un('d1')), 'ds-signin');
                await C.close();
                o.heldFormSaved = await K.saveReset(A.page, GOOD, GOOD, 'ds-held-form-saved');
                o.after = await K.go(A.page, m.link, 'ds-after');
                o.oldPasswordStill = await K.login(A, J, un('d1'), pw(un('d1')), 'ds-old-password');
                return o;
            } finally { await A.close(); await B.close(); }
        });
        await step('deadByProfileChange', async () => {
            const o = {}, A = await K.browser(), B = await K.browser();
            try {
                await K.login(B, J, un('p1'), pw(un('p1')), 'dp-signed-in');
                await sleep(1500);
                const a = await K.askReset(A.page, J, mail('p1'), 'dp-asked');
                const m = await K.resetMail(mail('p1'), a.since);
                o.open = await K.go(A.page, m.link, 'dp-open');
                await B.page.goto(at('/en/user/profile')); await K.settle(B.page);
                o.tabs = (await B.page.getByRole('tab').allInnerTexts()).map((x) => flat(x, 40));
                await B.page.getByRole('tab', {name: 'Password', exact: true}).click();
                const f = B.page.locator('form#changePasswordForm');
                await f.waitFor({timeout: T}); await K.settle(B.page);
                // a refusal here first: the profile's page keeps its title (A11's contrast)
                await K.fill(f, {oldPassword: 'not-this-one', password: GOOD, password2: GOOD});
                await f.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500); await K.settle(B.page);
                o.profileRefused = await K.look(B.page, 'dp-profile-refused');
                await K.fill(f, {oldPassword: pw(un('p1')), password: GOOD, password2: GOOD});
                await f.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500); await K.settle(B.page);
                o.profileSaved = await K.look(B.page, 'dp-profile-saved');
                o.after = await K.go(A.page, m.link, 'dp-after');
                return o;
            } finally { await A.close(); await B.close(); }
        });
        await step('alteredLinks', () => withBrowser(async ({page}) => {
            const o = {}, a = await K.askReset(page, J, mail('m2'), 'al-asked');
            const m = await K.resetMail(mail('m2'), a.since), L = m.link;
            const swap = (c) => (c === 'a' ? 'b' : 'a');
            for (const [k, l] of [['hashChanged', L.replace(/confirm=(.)/, (x, c) => `confirm=${swap(c)}`)], ['laterExpiry', L.replace(/(\d)$/, (c) => String((Number(c) + 1) % 10))],
                ['noConfirm', L.replace(/\?.*/, '')], ['unknownUsername', L.replace(`/${un('m2')}`, `/${t}nosuch`)], ['noUsername', L.replace(`/${un('m2')}`, '')], ['untouched', L]]) {
                o[k] = await K.go(page, l, `al-${k}`);
            }
            return o;
        }));
        // The username gone for real: the account merged into another by the Site Administrator.
        await step('mergedAccount', async () => {
            const {UserGrid} = require('../../../pages/UsersManagementPages.js');
            const o = {}, A = await K.browser(), B = await K.browser();
            try {
                const a = await K.askReset(A.page, J, mail('m1'), 'mg-asked');
                const m = await K.resetMail(mail('m1'), a.since);
                o.open = await K.go(A.page, m.link, 'mg-open');
                await signIn(B.page, 'admin'); await K.settle(B.page);
                await (await K.rowLink(await K.wizardUsers(B.page, ctx.contextId), un('m1'), 'Merge User')).click();
                // titled "Merge User" from this list ("Merge user" from Users & Roles)
                const w = B.page.getByRole('dialog').filter({has: B.page.getByRole('heading', {name: /^Merge user$/i})}).last();
                await w.locator('tr.gridRow').first().waitFor({timeout: T}); await K.settle(B.page);
                await new UserGrid(B.page, w).chooseAction(un('m2'), 'Merge into this User');
                await K.snap(B.page, 'mg-confirm');
                await B.page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last().click(); await sleep(2000); await K.settle(B.page);
                o.accountLeft = sql(app, `select count(*) from users where username='${un('m1')}'`);
                o.after = await K.go(A.page, m.link, 'mg-after');
                return o;
            } finally { await A.close(); await B.close(); }
        });
        // A flagged account resets by the emailed link: is it still asked for a new password?
        await step('flaggedThenReset', async () => {
            const o = {}, A = await K.browser(), B = await K.browser();
            try {
                await signIn(B.page, 'admin'); await K.settle(B.page);
                o.flag = await K.flag(B.page, ctx.contextId, un('g1'));
                o.flagStored = flagOf('g1');
                o.diverted = await K.login(A, J, un('g1'), pw(un('g1')), 'fr-diverted');
                const a = await K.askReset(A.page, J, mail('g1'), 'fl-asked');
                const m = await K.resetMail(mail('g1'), a.since);
                o.form = await K.go(A.page, m.link, 'fl-form');
                o.saved = await K.saveReset(A.page, GOOD, GOOD, 'fl-saved');
                o.flagAfter = flagOf('g1');
                o.signIn = await K.login(A, J, un('g1'), GOOD, 'fl-signin');
                return o;
            } finally { await A.close(); await B.close(); }
        });
        // Signed in: the lost-password page and the link, one account per level.
        await step('signedInOpens', async () => {
            const o = {}, A = await K.browser();
            const a = await K.askReset(A.page, J, mail('s1'), 'si-asked');
            const m = await K.resetMail(mail('s1'), a.since);
            await A.close();
            for (const who of ['admin', ...levels.map(([k]) => un(k))]) o[who.replace(t, '')] = await withBrowser(async ({page}) => {
                const k = who.replace(t, '');
                await page.goto(at('/en/login')); await K.settle(page);
                await K.submitLogin(page, who, who === 'admin' ? 'admin' : 'Ab-123');
                const x = await K.go(page, at('/en/login/lostPassword'), `si-${k}-lost`), y = await K.go(page, m.link, `si-${k}-link`);
                return {lost: {url: x.url, h1: x.h1}, link: {url: y.url, h1: y.h1}};
            });
            return o;
        });
        // The site-level Login's reset, from the request to the landing.
        await step('siteLevel', () => withBrowser(async ({page}) => {
            const o = {}, a = await K.askReset(page, 'index', mail('w1'), 'sl-asked');
            const m = await K.resetMail(mail('w1'), a.since);
            Object.assign(o, {answer: a, mail: K.pub(m), form: await K.go(page, m.link, 'sl-form')});
            o.mismatch = await K.saveReset(page, GOOD, `${GOOD}x`, 'sl-mismatch');
            o.saved = await K.saveReset(page, GOOD, GOOD, 'sl-saved');
            await K.press(page, page.locator('main a, .page a').filter({hasText: /^\s*Login\s*$/}).last());
            await K.submitLogin(page, un('w1'), GOOD);
            o.signedIn = await K.look(page, 'sl-signed-in');
            return o;
        }));
    }

    // ═════════════════════════════════════════════════════════════════ forced
    async function partForced() {
        const lv = [['mg', 'manager'], !isOPS && ['ed', 'editor'], !isOPS && ['pe', 'productionEditor'], ['se', 'sectionEditor'], !isOPS && ['as', 'copyeditor'], !isOPS && ['rv', 'externalReviewer'], ['au', 'author'], ['rd', 'reader']].filter(Boolean);
        const fl = lv.map(([k, r]) => [`f${k}`, r]);
        const ctx = await seed([...lv, ...fl, ['st', 'author'], ['cl', 'author'], ['ho', 'manager'], ['lt', 'author'], ['rk', 'author'], ['ok', 'author'], ['bs', 'author']]);
        const cid = ctx.contextId;
        const D = await K.browser(), dp = D.page;
        await signIn(dp, 'admin'); await K.settle(dp);

        await step('wayToTheList', async () => {
            const {HostedJournalsPage} = require('../../../pages/HostedJournalsPages.js');
            const words = {ojs: 'Hosted Journals', omp: 'Hosted Presses', ops: 'Hosted Servers'}[app.name];
            const h = new HostedJournalsPage(dp, {hosted: words, table: '', create: ''});
            await h.gotoFromAdministration();
            const o = {hosted: await K.look(dp, 'way-hosted'), rowLinks: await h.rowControlNames(J)};
            await K.snap(dp, 'way-hosted-row');
            await (await h.rowControls(J)).getByRole('link', {name: 'Settings wizard', exact: true}).click();
            await dp.waitForURL(/admin\/wizard\/\d+/); await K.settle(dp);
            o.wizardTabs = (await dp.getByRole('tab').allInnerTexts()).map((x) => flat(x, 40)).filter(Boolean);
            await dp.getByRole('tab', {name: 'Users', exact: true}).first().click();
            const p = K.gridPanel(dp);
            await p.locator('tr.gridRow').first().waitFor({timeout: T}); await K.settle(dp);
            const l = await K.rowLink(p, un('au'), 'Edit User');
            o.rowActions = (await l.locator('xpath=ancestor::tr[1]').locator('a').allInnerTexts()).map((x) => flat(x, 40)).filter(Boolean);
            o.gridLinks = (await p.locator('.header a').allInnerTexts()).map((x) => flat(x, 40)).filter(Boolean);
            o.list = await K.look(dp, 'way-users-list');
            return o;
        });
        const boxText = (form) => K.flagBox(form).evaluate((el) => (el.closest('.section') || el.closest('fieldset') || el.parentElement).innerText.replace(/\s+/g, ' ').trim());
        const add = (k, tick) => step(`add-${tick ? 'ticked' : 'unticked'}`, async () => {
            const o = {}, p = await K.wizardUsers(dp, cid);
            await p.locator('a').filter({hasText: /^\s*Add User\s*$/}).first().click();
            const form = await K.userForm(dp);
            o.opensTicked = await K.flagBox(form).isChecked(); o.box = await boxText(form);
            o.window = await K.look(dp, `add-${k}-open`);
            await K.fill(form, {'givenName[en]': 'Added', 'familyName[en]': k, username: un(k), email: mail(k), password: GOOD, password2: GOOD});
            await K.flagBox(form).setChecked(tick);
            const since = new Date();
            await K.pressOK(dp, form);
            const rf = dp.locator('form#userRoleForm').last();
            await rf.waitFor({timeout: T}); await K.settle(dp);
            o.second = await K.look(dp, `add-${k}-roles`);
            await rf.getByRole('checkbox', {name: 'Author', exact: true}).first().check().catch(async (e) => { o.roleTick = flat(e.message, 150); });
            await rf.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500); await K.settle(dp);
            o.flagStored = flagOf(k);
            o.mails = await app.mail.count({to: mail(k), since});
            o.firstSignIn = await withBrowser((b) => K.login(b, J, un(k), GOOD, `add-${k}-first-signin`));
            return o;
        });
        await add('a1', true);
        await add('a2', false);

        await step('editBox', async () => {
            const o = {};
            let form = await K.openEdit(dp, cid, un('cl'));
            o.opensTicked = await K.flagBox(form).isChecked(); o.box = await boxText(form); o.form = await K.formFacts(form);
            await loc(dp, 'Edit User: the "Change Password" box', K.flagBox(form));
            await K.snap(dp, 'edit-open');
            await K.flagBox(form).check();
            o.cancelled = {...(await K.cancel(dp, form)), stored: flagOf('cl')};
            form = await K.openEdit(dp, cid, un('cl'), {samePage: true});
            o.afterCancelTicked = await K.flagBox(form).isChecked();
            await K.flagBox(form).check();
            o.saved = {...(await K.pressOK(dp, form)), look: await K.look(dp, 'edit-saved'), stored: flagOf('cl')};
            form = await K.openEdit(dp, cid, un('cl'), {samePage: true});
            o.reopenedSamePage = await K.flagBox(form).isChecked();
            await K.snap(dp, 'edit-reopened-same-page');
            await K.cancel(dp, form);
            o.storedAfterCancel = flagOf('cl');
            o.divertsWhileFlagged = await withBrowser((b) => K.login(b, J, un('cl'), pw(un('cl')), 'edit-flagged-signin'));
            form = await K.openEdit(dp, cid, un('cl'));
            o.reopenedAfterReload = await K.flagBox(form).isChecked();
            o.resaved = {...(await K.pressOK(dp, form)), look: await K.look(dp, 'edit-resaved'), stored: flagOf('cl')};
            o.signsStraightIn = await withBrowser((b) => K.login(b, J, un('cl'), pw(un('cl')), 'edit-cleared-signin'));
            return o;
        });

        await D.close();
        // Each flag in a browser of its own: one page through a dozen wizard loads crashes the browser's tab.
        const flagBy = (username) => withBrowser(async ({page}) => { await signIn(page, 'admin'); await K.settle(page); return K.flag(page, cid, username); });

        // One flagged account per permission level: an earlier session, the flag, the divert, the change, the landing.
        for (const [k] of fl) await step(`level-${k}`, async () => {
            const o = {}, A = await K.browser(), B = await K.browser();
            try {
                o.earlier = await K.login(B, J, un(k), pw(un(k)), `lv-${k}-earlier`);
                o.flag = await flagBy(un(k)); o.flagStored = flagOf(k);
                o.earlierAfterFlag = await K.go(B.page, at('/en/user/profile'), `lv-${k}-earlier-after-flag`);
                const since = new Date();
                o.divert = await K.login(A, J, un(k), pw(un(k)), `lv-${k}-divert`);
                o.form = await K.formFacts(K.changeForm(A.page));
                o.typedInstead = await K.go(A.page, at('/en/user/profile'), `lv-${k}-typed-instead`);
                await K.login(A, J, un(k), pw(un(k)), `lv-${k}-divert-again`);
                if (k === 'fau') {
                    await loc(A.page, 'Change Password: "Current password"', K.changeForm(A.page).locator('input[name="oldPassword"]'));
                    const P = pw(un(k));
                    for (const [n, ...v] of [['empty', '', '', ''], ['wrongCurrent', 'not-this-one', GOOD, GOOD], ['five', P, 'Ab-12', 'Ab-12'], ['mismatch', P, GOOD, `${GOOD}x`], ['same', P, P, P]].slice(0, 4)) {
                        await K.login(A, J, un(k), P, `lv-${k}-again-${n}`);
                        o[n] = {...(await K.change(A.page, ...v, `lv-${k}-${n}`)), form: await K.formFacts(K.changeForm(A.page)), stored: flagOf(k)};
                    }
                }
                o.earlierBeforeChange = strip((await K.go(B.page, at('/en/user/profile'), `lv-${k}-earlier-before-change`)).url);
                const six = k === 'fau' ? 'Ab-123' : GOOD;
                o.done = await K.change(A.page, pw(un(k)), six, six, `lv-${k}-done`);
                o.storedAfter = flagOf(k);
                o.earlierAfterChange = await K.go(B.page, at('/en/user/profile'), `lv-${k}-earlier-after-change`);
                o.nextOrdinary = await withBrowser((b) => K.login(b, J, un(k), six, `lv-${k}-next`));
                await sleep(1500);
                o.mails = await app.mail.count({to: mail(k), since});
                return o;
            } finally { await A.close(); await B.close(); }
        });

        await step('siteLogin', async () => {
            const o = {flag: await flagBy(un('st'))};
            return withBrowser(async (b) => {
                o.divert = await K.login(b, 'index', un('st'), pw(un('st')), 'st-divert');
                o.wrongCurrent = await K.change(b.page, 'not-this-one', GOOD, GOOD, 'st-wrong');
                o.done = await K.change(b.page, pw(un('st')), GOOD, GOOD, 'st-done');
                o.nextOrdinary = await withBrowser((c) => K.login(c, 'index', un('st'), GOOD, 'st-next'));
                return o;
            });
        });
        // A held address: a private page typed signed out, then the flagged account's sign-in; the same unflagged after.
        await step('heldAddress', async () => {
            const o = {flag: await flagBy(un('ho'))}, held = at('/en/management/settings/context');
            await withBrowser(async (b) => {
                o.typed = await K.go(b.page, held, 'ho-typed');
                await K.submitLogin(b.page, un('ho'), pw(un('ho')));
                o.divert = await K.look(b.page, 'ho-divert');
                o.done = await K.change(b.page, pw(un('ho')), GOOD, GOOD, 'ho-done');
            });
            await withBrowser(async (b) => { await K.go(b.page, held, 'ho-control-typed'); await K.submitLogin(b.page, un('ho'), GOOD); o.ordinary = await K.look(b.page, 'ho-control'); });
            return o;
        });
        // Leaving "Change Password" and "Reset Password" with a box typed and left, nothing pressed: does the browser ask?
        await step('leaveTyped', async () => {
            const o = {};
            await withBrowser(async (b) => {
                const a = await K.askReset(b.page, J, mail('lt'), 'lt-asked'), m = await K.resetMail(mail('lt'), a.since);
                const leave = async (form, name) => {
                    const asked = [], on = (d) => asked.push(d.type());
                    b.page.on('dialog', on);
                    const box = form.locator('input[name="password"]');
                    await box.pressSequentially(GOOD); await box.press('Tab'); await sleep(400);
                    const after = await K.go(b.page, at('/en/login'), name);
                    b.page.off('dialog', on);
                    return {asked: asked.length, after};
                };
                o.form = await K.go(b.page, m.link, 'lt-reset');
                o.leftReset = await leave(K.resetForm(b.page), 'lt-reset-left');
                o.flag = await flagBy(un('lt'));
                o.divert = await K.login(b, J, un('lt'), pw(un('lt')), 'lt-divert');
                o.leftChange = await leave(K.changeForm(b.page), 'lt-change-left');
            });
            return o;
        });
        // "Keep me logged in" ticked: does it outlive the forced change? The session cookie dropped, a page typed.
        await step('keepMeLoggedIn', async () => {
            const o = {flag: await flagBy(un('rk'))};
            const drop = async (b, name) => {
                const all = await b.context.cookies(), keep = all.filter((c) => /remember/i.test(c.name));
                const out = {cookies: all.map((c) => `${c.name.replace(/_[0-9a-f]{40}$/, '_…')}${c.expires > 0 ? ` ${Math.round((c.expires - Date.now() / 1000) / 3600)}h` : ' session'}`)};
                await b.context.clearCookies(); await b.context.addCookies(keep);
                out.after = await K.go(b.page, at('/en/user/profile'), name);
                return out;
            };
            await withBrowser(async (b) => { await K.login(b, J, un('rk'), pw(un('rk')), 'rk-divert', {remember: true}); o.done = await K.change(b.page, pw(un('rk')), GOOD, GOOD, 'rk-done'); o.forced = await drop(b, 'rk-forced-next'); });
            await withBrowser(async (b) => { await K.login(b, J, un('ok'), pw(un('ok')), 'ok-signin', {remember: true}); o.ordinary = await drop(b, 'rk-ordinary-next'); });
            await withBrowser(async (b) => { await K.login(b, J, un('bs'), pw(un('bs')), 'bs-signin', {remember: false}); o.unticked = await drop(b, 'rk-unticked-next'); });
            return o;
        });

        // Who can reach the wizard, by its address; the journal's own users screen.
        await step('whoReachesWizard', async () => {
            const o = {};
            for (const who of [null, ...lv.map(([k]) => k)]) o[who || 'signedOut'] = await withBrowser(async (b) => {
                if (who) await K.login(b, J, un(who), pw(un(who)), `wz-${who}-in`);
                const x = await K.go(b.page, app.url(`/index.php/index/en/admin/wizard/${cid}`), `wz-${who || 'out'}`);
                return {url: x.url, h1: x.h1, text: x.text};
            });
            return o;
        });
        await step('usersAndRoles', async () => {
            const o = {};
            for (const who of ['admin', 'mg', ...(isOPS ? [] : ['ed', 'pe'])]) o[who] = await withBrowser(async (b) => {
                await K.login(b, J, who === 'admin' ? 'admin' : un(who), who === 'admin' ? 'admin' : pw(un(who)), `ur-${who}-in`);
                const r = {list: await K.go(b.page, at('/en/management/settings/access'), `ur-${who}-list`)};
                const row = b.page.locator('tr').filter({hasText: mail('au')}).first();
                await row.waitFor({timeout: T}).catch(() => {});
                const btn = row.getByRole('button').last();
                if (await btn.count()) { await btn.click(); await sleep(500); r.menu = (await b.page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 40)); await K.snap(b.page, `ur-${who}-menu`); }
                await b.page.getByRole('menuitem', {name: 'Edit', exact: true}).click().catch((e) => { r.edit = flat(e.message, 120); });
                await b.page.waitForURL(/settings\/user\//, {timeout: T}).catch(() => {}); await K.settle(b.page); await sleep(1200);
                r.editPage = await K.look(b.page, `ur-${who}-edit`);
                r.controls = await b.page.locator('main input, main select, main button').evaluateAll((e) => e.filter((x) => x.getClientRects().length).map((x) => `${x.tagName.toLowerCase()}:${x.type} ${(x.innerText || x.name || '').trim().replace(/\s+/g, ' ').slice(0, 40)}`));
                const whole = await b.page.locator('main').innerText();
                r.saysPassword = /password/i.test(whole);
                return r;
            });
            return o;
        });

        if (!isOPS) await step('createNewReviewer', async () => {
            const o = {};
            const sub = await app.api.createSubmission({tag: `${t}s`, context: J, submitter: un('au'), title: `K2 forced ${t}`, abstract: `Abstract ${t}.`,
                participants: [{username: un('se'), role: 'sectionEditor'}], decisions: [isOMP ? 'skipInternalReview' : 'sendExternalReview'], ...(isOMP ? {reviewRounds: [{stage: 'external'}]} : {})});
            // the third: "Do not send email to Reviewer." ticked
            for (const who of ['mg', 'se', 'mgNoMail']) o[who] = await withBrowser(async (b) => {
                const {page} = b, r = {}, ru = un(`n${who.toLowerCase()}`), as = who.slice(0, 2);
                await K.login(b, J, un(as), pw(un(as)), `nr-${who}-in`);
                await page.goto(at(`/en/dashboard/editorial?workflowSubmissionId=${sub.submissionId}`)); await K.settle(page);
                const rm = page.locator('[data-cy="reviewer-manager"]').first();
                await rm.waitFor({timeout: T});
                await rm.getByRole('button', {name: 'Add Reviewer'}).first().click();
                const cnr = page.getByRole('link', {name: 'Create New Reviewer'}).last();
                await cnr.waitFor({timeout: T}); await cnr.click();
                const form = page.locator('form#createReviewerForm').last();
                await form.waitFor({timeout: T}); await K.settle(page); await sleep(800);
                r.form = await K.formFacts(form); r.boxOffered = await K.flagBox(form).count();
                await K.snap(page, `nr-${who}-form`);
                await K.fill(form, {'givenName[en]': 'Nora', 'familyName[en]': 'Created', username: ru, email: `${ru}@mail.test`});
                await page.locator('[data-cy="active-modal"]').last().frameLocator('iframe[id^="personalMessage"]').locator('body').filter({hasText: /\w/}).first().waitFor({timeout: 20_000}).catch(() => {});
                const since = new Date(Date.now() - 1000);
                if (who === 'mgNoMail') await form.locator('input[name="skipEmail"]').check();
                await form.getByRole('button', {name: 'Add Reviewer'}).click(); await sleep(2500); await K.settle(page);
                await K.snap(page, `nr-${who}-added`);
                r.flagStored = flagOf(`n${who.toLowerCase()}`);
                if (who === 'mgNoMail') { await sleep(6000); r.mails = await app.mail.count({to: `${ru}@mail.test`, since}); if (!r.mails) return r; }
                const m = await app.mail.find({to: `${ru}@mail.test`, subject: 'Registration as Reviewer', since, timeoutMs: 20_000});
                const full = await app.mail.fullMessage(m.ID), text = full.Text || full.HTML.replace(/<[^>]+>/g, ' ');
                const gen = (text.match(/Password:\s*(\S+)/) || [])[1];
                r.mail = {subject: m.Subject, carriesPassword: !!gen};
                await withBrowser(async (c) => { r.firstSignIn = await K.login(c, J, ru, gen, `nr-${who}-first`); r.done = await K.change(c.page, gen, GOOD, GOOD, `nr-${who}-done`); });
                return r;
            });
            return o;
        });
    }

    // ═════════════════════════════════════════════════════════════════ misc
    async function partMisc() {
        await seed([['mg', 'manager'], ['au', 'author'], ['ex', 'author']]);
        const ask = async (c, locale, address, configFile) => {
            await sleep(1200);
            const since = new Date();
            const r = K.cli({method: 'POST', path: `/${c}/${locale}/login/requestResetPassword`, post: {email: address}, configFile});
            const m = await K.resetMail(address, since, address.startsWith('nobody') ? 2500 : 15_000);
            return {ended: r.ended, exit: r.exit, php: r.php, m, mail: K.pub(m)};
        };
        const bare = ({m, ...r}) => r;
        await step('phpMessages', async () => {
            const o = {siteName: sql(app, "select locale||'='||coalesce(setting_value,'') from site_settings where setting_name='title'")};
            for (const [k, c, l, a] of [['journalEn', J, 'en', mail('au')], ['journalEnAgain', J, 'en', mail('au')], ['journalFr', J, 'fr_CA', mail('au')], ['siteEn', 'index', 'en', mail('au')], ['unknownAddress', J, 'en', 'nobody@mail.test']]) o[k] = bare(await ask(c, l, a));
            o.pageItself = K.cli({path: `/${J}/en/login/lostPassword`}).php;
            return o;
        });
        await step('browserRequestAndServerLog', () => withBrowser(async ({page}) => {
            const {serverLog} = require('../../../probe');
            const log = serverLog(app, {match: /PHP /}), from = log.mark();
            const a = await K.askReset(page, J, mail('au'), 'log-asked');
            return {answer: a.text, notices: a.notices, lines: log.requests ? log.requests(from, {only: `/${J}/`}).map((r) => ({path: r.path, status: r.status, php: (r.lines || []).filter((l) => /PHP /.test(l)).map((l) => flat(l, 200))})) : log.since(from)};
        }));

        for (const [k, origin] of [['default', app.baseURL], ['altchaOn', app.variant('validation')]]) for (const noScript of [false, true]) await step(`altcha-${k}-${noScript ? 'noScript' : 'script'}`, () => withBrowser(async ({page}) => {
            const o = {}, name = `al-${k}-${noScript ? 'nojs' : 'js'}`;
            await page.goto(`${origin}/index.php/${J}/en/login`); await K.settle(page);
            o.loginWidget = await page.locator('altcha-widget').count();
            await page.goto(`${origin}/index.php/${J}/en/login/lostPassword`); await K.settle(page);
            o.page = await K.look(page, `${name}-page`);
            o.widget = await page.locator('altcha-widget').count();
            o.widgetShows = flat(await page.locator('fieldset.altcha_wrapper').innerText().catch(() => null), 100);
            o.widgetVisible = await page.locator('altcha-widget').first().isVisible().catch(() => false);
            await sleep(1200);
            const since = new Date();
            await K.lostForm(page).locator('input[name="email"]').fill(mail('au'));
            const posts = await K.press(page, K.lostForm(page).locator('button[type="submit"]'));
            await sleep(1500);
            o.sent = posts.length; o.answer = await K.look(page, `${name}-answer`);
            o.mail = !!(await K.resetMail(mail('au'), since, noScript ? 4000 : 15_000));
            return o;
        }, {noScript}));

        await step('registrationDisabled', async () => {
            const o = {};
            const links = (page) => page.locator('main a, .page a').evaluateAll((as) => as.filter((a) => a.getClientRects().length && /register/i.test(a.className + a.innerText + a.href)).map((a) => a.innerText.trim()));
            const read = (k) => withBrowser(async ({page}) => {
                const r = {};
                for (const [n, c, p] of [['login', J, 'login'], ['lost', J, 'login/lostPassword'], ['siteLogin', 'index', 'login'], ['siteLost', 'index', 'login/lostPassword']]) { await K.go(page, app.url(`/index.php/${c}/en/${p}`), `rg-${k}-${n}`); r[n] = await links(page); }
                return r;
            });
            o.open = await read('open');
            await withBrowser(async (b) => {
                const {page} = b;
                await K.login(b, J, un('mg'), pw(un('mg')), 'rg-mg-in');
                await page.goto(at('/en/management/settings/access')); await K.settle(page);
                await page.getByRole('tab', {name: 'Site Access Options', exact: true}).click(); await K.settle(page);
                const panel = page.getByRole('tabpanel', {name: 'Site Access Options'});
                await panel.locator('input[name="disableUserReg"][value="true"]').check();
                await panel.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500);
                o.saved = await K.look(page, 'rg-saved');
            });
            o.closed = await read('closed');
            return o;
        });

        const own = path.resolve(REPO, app.configFile);
        await step('expiry', async () => {
            // The request sent under a configuration copy with a short life; the link opened on the running server.
            const o = {}, cfg = outFile('config-short.inc.php'), LIFE = 45;
            const text = fs.readFileSync(own, 'utf8');
            fs.writeFileSync(cfg, text.replace(/^reset_seconds = \d+$/m, `reset_seconds = ${LIFE}`));
            try {
                o.setting = {installed: (text.match(/^reset_seconds = .*$/m) || [])[0], copy: (fs.readFileSync(cfg, 'utf8').match(/^reset_seconds = .*$/m) || [])[0]};
                await withBrowser(async ({page}) => {
                    const r = await ask(J, 'en', mail('ex'), cfg), t0 = Date.now();
                    o.mail = r.mail;
                    o.inTime = {after: Math.round((Date.now() - t0) / 1000), ...(await K.go(page, r.m.link, 'ex-in-time'))};
                    await sleep(Math.max(0, (LIFE + 5) * 1000 - (Date.now() - t0)));
                    o.heldFormSaved = await K.saveReset(page, GOOD, GOOD, 'ex-held-form');
                    o.late = {after: Math.round((Date.now() - t0) / 1000), ...(await K.go(page, r.m.link, 'ex-late'))};
                    o.oldPassword = strip((await K.login({page}, J, un('ex'), pw(un('ex')), 'ex-old-password')).url);
                });
            } finally { fs.rmSync(cfg, {force: true}); }
            return o;
        });

        await step('oneJournalSite', async () => {
            // No fleet hosts exactly one journal: a copy of this database, the other journals removed there, its Site
            // Settings page rendered by the PHP CLI with the administrator's own session and shown in the browser.
            const {table} = app.contextTables, copy = `${app.db}_u01k2_${process.env.PROBE_RUN || 'x'}`.toLowerCase(), cfg = outFile('config-one.inc.php'), o = {copy};
            const psql = (q) => execFileSync('psql', ['-X', '-tA', '-d', copy, '-c', q], {encoding: 'utf8'}).trim();
            await withBrowser(async ({page, context}) => {
                await signIn(page, 'admin'); await K.settle(page);
                const url = app.url('/index.php/index/en/admin/settings');
                const tabs = async (name) => ({look: await K.look(page, name), tabs: (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x, 40)).filter(Boolean)});
                await page.goto(url); await K.settle(page);
                o.many = {journals: sql(app, `select count(*) from ${table}`), ...(await tabs('one-many'))};
                const cookies = Object.fromEntries((await context.cookies()).map((c) => [c.name, c.value]));
                try {
                    execFileSync('createdb', [copy]);
                    execFileSync('bash', ['-c', `set -o pipefail; pg_dump --no-owner -d "${app.db}" | psql -X -q -v ON_ERROR_STOP=1 -d "${copy}" >/dev/null`]);
                    fs.writeFileSync(cfg, fs.readFileSync(own, 'utf8').replace(/^name = \S+$/m, `name = ${copy}`));
                    const get = () => K.cli({path: '/index/en/admin/settings', cookies, configFile: cfg});
                    for (const [k, prep] of [['copyWithAll', null], ['copyWithOne', `truncate submissions cascade; delete from ${table} where path <> 'publicknowledge'`]]) {
                        if (prep) psql(prep);
                        const r = get();
                        await page.unroute(url).catch(() => {});
                        await page.route(url, (route) => route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: r.html}));
                        await page.goto('about:blank'); await page.goto(url); await K.settle(page);
                        o[k] = {journals: psql(`select count(*) from ${table}`), ended: r.ended, bytes: (r.html || '').length, ...(await tabs(`one-${k}`))};
                    }
                } finally {
                    fs.rmSync(cfg, {force: true});
                    execFileSync('dropdb', ['--if-exists', '--force', copy]);
                }
            });
            return o;
        });
    }

    // ═════════════════════════════════════════════════════════════════ site (exclusive)
    async function partSite() {
        const {SiteSettingsPage} = require('../../../pages/SiteSettingsPages.js');
        const ctx = await seed([['zf', 'author'], ['zr', 'author'], ['zn', 'author']]);
        const dbMin = () => sql(app, 'select min_password_length from site');
        const dbTitle = () => sql(app, "select locale||'='||coalesce(setting_value,'<null>') from site_settings where setting_name='title' order by locale");
        const before = {min: dbMin(), title: dbTitle()};
        facts.before = before; K.save();
        const D = await K.browser(), dp = D.page;
        await signIn(dp, 'admin'); await K.settle(dp);
        const sp = new SiteSettingsPage(dp);
        const panel = () => dp.locator('[role="tabpanel"]:visible').filter({has: dp.locator('[id^="siteConfig-minPasswordLength-control"]')}).last();
        const minBox = () => dp.locator('[id^="siteConfig-minPasswordLength-control"]');
        const nameBox = (l) => dp.locator(`[id="siteConfig-title-control-${l}"]`);
        const open = async (name) => {
            await dp.goto('about:blank'); await sp.goto(); await sp.openTop('Site Setup');
            const sides = (await sp.sideTabs('Site Setup').allInnerTexts()).map((x) => flat(x, 60));
            await sp.sideTab('Site Setup', 'Settings').click(); await minBox().waitFor({timeout: T}); await K.settle(dp);
            const fr = panel().locator('.pkpFormLocales button').filter({hasText: 'French'});
            if (await fr.count() && !(await nameBox('fr_CA').isVisible().catch(() => false))) await fr.first().click();
            await sleep(500);
            return {sides, min: await minBox().inputValue(), name: await nameBox('en').inputValue(), nameFr: await nameBox('fr_CA').inputValue().catch(() => null),
                labels: (await panel().locator('.pkpFormFieldLabel, legend').allInnerTexts()).map((x) => flat(x, 80)), look: await K.look(dp, name)};
        };
        const save = async (name) => {
            const answered = dp.waitForResponse((r) => /\/index\/api\/v1\/site(\?|$)/.test(r.url()) && r.request().method() === 'POST', {timeout: 15_000}).catch(() => null);
            await panel().getByRole('button', {name: 'Save', exact: true}).click();
            const r = await answered; await sleep(800);
            return {status: r && r.status(), ...(await K.look(dp, name)), db: {min: dbMin(), title: dbTitle()}};
        };
        const request = async (k, label) => {
            const o = {};
            await withBrowser(async ({page}) => {
                for (const l of ['en', 'fr_CA']) {
                    const a = await K.askReset(page, J, mail(k), `${label}-asked-${l}`, {locale: l});
                    const m = await K.resetMail(mail(k), a.since); o[l] = K.pub(m); o.link = m.link;
                }
            });
            o.php = {en: K.cli({method: 'POST', path: `/${J}/en/login/requestResetPassword`, post: {email: mail(k)}}).php, fr: K.cli({method: 'POST', path: `/${J}/fr_CA/login/requestResetPassword`, post: {email: mail(k)}}).php};
            return o;
        };
        const bare = ({link, ...r}) => r;
        try {
            await step('settingsTab', () => open('settings-before'));
            await step('unnamed', async () => bare(await request('zn', 'unnamed')));
            await step('leftUnsaved', async () => {
                await minBox().fill('8'); await sp.sideTab('Site Setup', 'Languages').click().catch(() => {}); await sleep(600);
                const o = {away: await K.look(dp, 'settings-unsaved-away')};
                o.back = (await open('settings-unsaved-back')).min; o.db = dbMin();
                return o;
            });
            await step('saveNine', async () => {
                await minBox().fill('9'); await nameBox('en').fill('K2 Site'); await nameBox('fr_CA').fill('K2 Site fr').catch(() => {});
                return {saved: await save('settings-nine'), reloaded: await open('settings-nine-reloaded')};
            });
            await step('flag', () => K.flag(dp, ctx.contextId, un('zf')));
            await step('forcedAtNine', () => withBrowser(async (b) => {
                const o = {divert: await K.login(b, J, un('zf'), pw(un('zf')), 'nine-divert')};
                o.eight = await K.change(b.page, pw(un('zf')), 'Abc-1234', 'Abc-1234', 'nine-forced-eight');
                o.nine = await K.change(b.page, pw(un('zf')), 'Abc-12345', 'Abc-12345', 'nine-forced-nine');
                return o;
            }));
            await step('resetAtNine', () => withBrowser(async ({page}) => {
                const a = await K.askReset(page, J, mail('zr'), 'nine-asked'), m = await K.resetMail(mail('zr'), a.since);
                const o = {form: await K.go(page, m.link, 'nine-reset-form')};
                o.eight = await K.saveReset(page, 'Abc-1234', 'Abc-1234', 'nine-reset-eight');
                o.nine = await K.saveReset(page, 'Abc-12345', 'Abc-12345', 'nine-reset-nine');
                return o;
            }));
            await step('named', async () => bare(await request('zn', 'named')));
        } finally {
            await step('putBack', async () => {
                await open('settings-put-back');
                // the number through the screen; an emptied "Site Name" is refused there, so its rows go by SQL
                const o = {};
                await minBox().fill(before.min);
                o.saved = await save('settings-restored');
                await nameBox('en').fill('');
                o.emptyName = await save('settings-name-emptied');
                if (dbMin() !== before.min) { sql(app, `update site set min_password_length=${Number(before.min)}`); o.minBySql = true; }
                if (dbTitle() !== before.title && !before.title) { o.titleRowsLeft = dbTitle(); sql(app, "delete from site_settings where setting_name='title'"); }
                o.now = {min: dbMin(), title: dbTitle()}; o.same = JSON.stringify(o.now) === JSON.stringify(before);
                o.reloaded = await open('settings-after');
                return o;
            });
            await D.close();
        }
        await step('unnamedAgain', async () => bare(await request('zn', 'unnamed-again')));
    }

    await {reset: partReset, forced: partForced, misc: partMisc, site: partSite}[PART]();
    facts.ended = new Date().toISOString();
    K.save();
    console.log(`[${app.name} ${PART}] errors: ${facts.errors.map((e) => e.step).join(', ') || 'none'}`);
});
