// Issue report docs/issues/pkp-lib-7136-name-required-in-journal-language.md (pkp/pkp-lib#7136):
// the report's Steps to reproduce, walked through the screens on PKP's default test dataset
// (a dataset fleet, harness.md "Dataset fleets"). The kit builds nothing. Every mode starts with
// step 1-2: `admin` makes French the journal's "Primary locale" (skipped when it already is).
//   steps      (default) steps 3-5 the Settings Wizard's "Users" › "Edit User" of the author, "OK";
//              steps 6-7 the author's Profile › "Identity", "Save"; then the way round (the name typed
//              in French too). First of all the control: another author's same "Save" while
//              English is still the journal's primary language
//   reviewer   OJS and OMP: "Create New Reviewer" with the name in English alone, then in French alone
//   register   a newcomer registers on the French journal with the interface in English, then saves
//              their own Profile › "Identity"
//   name       an author retypes their English "Given Name" and presses "Save" at once, with the
//              pop-up of the other languages still open (tells the fix's PHP lines from its template lines)
//   neighbour  what a fix must leave refused: a navigation item titled in English alone (the
//              journal's own content), and a profile left without its English name
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run:          PROBE_FEATURE=<feature> PROBE_AGENT=<id> [PROBE_RUN=<r>] node bin/probe.js all shared/playwright/checks/issues/name-required-in-journal-language/walk.js [steps|reviewer|register|name|neighbour]
//               (PKP_E2E_LINE=stable-3_5_0 in front for 3.5)
// Facts:        .reports/<feature>/<id>/facts-<mode>[-<run>]-<app>.json
const {forEachApp, launch, signIn, record, screen, shot, idle, sql} = require('../../../probe');
const L = require('./lib');

const MODE = process.argv[2] || 'steps';

forEachApp(async (app) => {
    const {HostedJournalsPage} = require('../../../pages/HostedJournalsPages.js');
    const {JournalLanguagesTab} = require('../../../pages/LanguagesPages.js');
    const {HostedContextsPage} = require('../../../pages/UsersManagementPages.js');
    const W = L.WORDS[app.name];
    if (MODE === 'reviewer' && !W.sub) return console.log(`[walk] ${app.name}: no review stage`);
    const attempt = async (key, page, fn) => {
        let v;
        try {
            v = await fn();
        } catch (e) {
            v = {error: L.flat(e.message, 400)};
            await shot(page, `${MODE}-${key}-error`).catch(() => {});
        }
        record(`facts-${MODE}`, {[key]: v}, {merge: true});
        console.log('[walk]', app.name, key, JSON.stringify(v));
    };
    const primary = () => sql(app, `select primary_locale from ${app.contextTables.table} where path = '${app.contextPath}'`).trim();

    let {page, close} = await launch(app);
    const identity = (p) => p.locator('form#identityForm');
    const openProfile = async (p, locale = 'en') => {
        await p.goto(app.url(`/index.php/${app.contextPath}/${locale}/user/profile`));
        await identity(p).waitFor({timeout: L.T});
        await idle(p);
    };

    if (MODE === 'steps' && primary() === 'en') {
        // Control: another author, before the journal's primary language changes.
        await signIn(page, W.control);
        await attempt('control-before-change', page, async () => {
            const posts = L.watchPosts(page, /profile-tab\/save-identity/);
            await openProfile(page);
            const before = await L.boxes(identity(page), 'givenName');
            await L.typeName(identity(page), 'preferredPublicName', 'en', 'Control lt30h');
            const after = await L.pressAndRead(page, identity(page), 'Save', posts, 'steps-control');
            return {before, after, stored: L.names(app, W.control)};
        });
        await close();
        ({page, close} = await launch(app));
    }
    await signIn(page, 'admin');

    // Steps 1-2: French made the journal's primary language.
    await attempt('2-primary-french', page, async () => {
        if (primary() === 'fr_CA') return {already: true};
        const tab = new JournalLanguagesTab(page, app.contextPath, {locale: 'en'});
        await tab.goto();
        const r = await tab.pressWebsite('fr_CA', 'contextPrimary');
        await tab.website.waitReady();
        return {status: r.response && r.response.status(), alerts: r.alerts, notices: (await screen(page)).notices, primary: primary()};
    });

    if (MODE === 'steps') {
        const names = L.names(app, W.author);
        await attempt('names-before', page, async () => names);

        // Steps 3-5: the Settings Wizard's "Users" tab, "Edit User", "OK".
        await attempt('5-edit-user', page, async () => {
            const posts = L.watchPosts(page, /user-grid\/update-user/);
            const hosted = new HostedJournalsPage(page, W);
            await hosted.goto();
            await hosted.openWizard(app.contextPath, W);
            const grid = await new HostedContextsPage(page, {hostedLabel: W.hosted}).openWizardTab('Users');
            await grid.search({text: W.author});
            await grid.chooseAction(W.author, 'Edit User');
            const form = page.locator('form#userDetailsForm').last();
            await form.waitFor({timeout: L.T});
            await idle(page);
            const before = await L.boxes(form, 'givenName');
            return {before, after: await L.pressAndRead(page, form, 'OK', posts, 'steps-5-edit-user')};
        });
        await close();

        // Steps 6-7: the author's own Profile › "Identity".
        ({page, close} = await launch(app));
        await signIn(page, W.author);
        const posts = L.watchPosts(page, /profile-tab\/save-identity/);
        const form = identity(page);
        await attempt('7-profile', page, async () => {
            await openProfile(page);
            const before = await L.boxes(form, 'givenName');
            await L.typeName(form, 'preferredPublicName', 'en', 'Name lt30h');
            const after = await L.pressAndRead(page, form, 'Save', posts, 'steps-7-profile');
            return {before, after, stored: L.names(app, W.author)};
        });
        // The same page in the French interface.
        await attempt('7-profile-french-interface', page, async () => {
            page.once('dialog', (d) => d.accept());
            await openProfile(page, 'fr_CA');
            return L.boxes(form, 'givenName');
        });
        // The way round: the name typed in the journal's language too.
        await attempt('way-round', page, async () => {
            await openProfile(page);
            await L.typeName(form, 'givenName', 'fr_CA', W.given);
            const after = await L.pressAndRead(page, form, 'Save', posts, 'steps-way-round');
            return {after, stored: L.names(app, W.author)};
        });
    } else if (MODE === 'reviewer') {
        await close();
        ({page, close} = await launch(app));
        await signIn(page, 'dbarnes');
        const posts = L.watchPosts(page, /reviewer-grid\/(create-reviewer|update-reviewer)/);
        for (const [key, locale, n] of [['french-alone', 'fr_CA', 1], ['english-alone', 'en', 2]]) {
            await attempt(key, page, async () => {
                await L.openWorkflow(page, app, W.sub);
                const win = await L.openCreateReviewer(page);
                const form = page.locator('form#createReviewerForm').last();
                const before = await L.boxes(form, 'givenName');
                await L.typeName(form, 'givenName', locale, 'Nadia');
                await L.typeName(form, 'familyName', locale, 'Okafor-lt30h');
                await win.username().fill('');
                await win.suggestUsernameButton().click();
                await idle(page);
                const suggested = await win.username().inputValue();
                await win.username().fill(`lt30hrev${n}`);
                await win.createEmail().fill(`lt30hrev${n}@mailinator.com`);
                await win.settled();
                const after = await L.pressAndRead(page, form, 'Add Reviewer', posts, `reviewer-${key}`);
                return {before, suggested, after, account: sql(app, `select count(*) from users where username = 'lt30hrev${n}'`).trim()};
            });
        }
    } else if (MODE === 'register') {
        await close();
        ({page, close} = await launch(app));
        await attempt('register-english', page, async () => {
            await L.register(page, app, {givenName: 'Ines', familyName: 'Newcomer-lt30h', username: 'lt30hnew', email: 'lt30hnew@mailinator.com'});
            return {landed: page.url().replace(/^https?:\/\/[^/]+/, ''), errors: await page.locator('#formErrors li').allInnerTexts(), stored: L.names(app, 'lt30hnew')};
        });
        await attempt('register-profile', page, async () => {
            const posts = L.watchPosts(page, /profile-tab\/save-identity/);
            await openProfile(page);
            const before = await L.boxes(identity(page), 'givenName');
            await L.typeName(identity(page), 'preferredPublicName', 'en', 'Name lt30h');
            return {before, after: await L.pressAndRead(page, identity(page), 'Save', posts, 'register-profile'), stored: L.names(app, 'lt30hnew')};
        });
    } else if (MODE === 'name') {
        await close();
        ({page, close} = await launch(app));
        await signIn(page, W.renamer);
        await attempt('name-retyped', page, async () => {
            const posts = L.watchPosts(page, /profile-tab\/save-identity/);
            await openProfile(page);
            const before = await L.boxes(identity(page), 'givenName');
            await L.typeName(identity(page), 'givenName', 'en', 'Renamed-lt30h');
            const first = await L.pressAndRead(page, identity(page), 'Save', posts, 'name-first-press');
            const again = first.posts.length ? null : await L.pressAndRead(page, identity(page), 'Save', posts, 'name-second-press');
            return {before, first, again, stored: L.names(app, W.renamer)};
        });
    } else if (MODE === 'neighbour') {
        // The journal's own content: a navigation item titled in English alone.
        await attempt('nb-navigation-item', page, async () => {
            const {NavigationTab, ItemWindow} = require('../../../pages/NavigationChromePages.js');
            const posts = L.watchPosts(page, /navigation-menu-items-grid\/update/);
            const tab = new NavigationTab(page, app.contextPath, {locale: 'en'});
            await tab.goto();
            await tab.addItemLink.click();
            const win = new ItemWindow(page);
            await win.waitOpen();
            const before = await L.boxes(win.form, 'title');
            await win.typeSelect.selectOption({label: 'Custom Page'});
            await L.typeName(win.form, 'title', 'en', 'Item lt30h');
            await win.pathInput.fill('item-lt30h');
            const after = await L.pressAndRead(page, win.form, 'Save', posts, 'neighbour-item');
            return {before, after: {...after, title: after.open ? await L.boxes(win.form, 'title') : null}};
        });
        await close();
        // A profile left without its English name.
        ({page, close} = await launch(app));
        await signIn(page, W.author);
        await attempt('nb-no-english-name', page, async () => {
            const posts = L.watchPosts(page, /profile-tab\/save-identity/);
            await page.goto(app.url(`/index.php/${app.contextPath}/en/user/profile`));
            const form = page.locator('form#identityForm');
            await form.waitFor({timeout: L.T});
            await idle(page);
            await L.typeName(form, 'givenName', 'fr_CA', W.given);
            await L.typeName(form, 'givenName', 'en', '');
            await L.typeName(form, 'familyName', 'en', '');
            const after = await L.pressAndRead(page, form, 'Save', posts, 'neighbour-no-english');
            return {after, stored: L.names(app, W.author)};
        });
    }
    await close();
});
