// U08 "Navigation menus & site chrome" on stable-3_5_0, claim check chunk K4: who may do what, the
// editorial header, the journals switcher, the initials menu, the side menu (Purpose, Actors &
// permissions, Rules 27-31, the cross-feature pointers; register A21, A22, A25, OPS4; to-drive notes
// v1, v12, v13, v14, v17), on OJS, OMP and OPS. A copy of main's shared/playwright/checks/U08/K4/k4.js
// without the public-comments key (nothing behind it on 3.5) and what hung on it, with new phases.
// No assertions: every screen is saved with screen() as <name>-<run>-<app>.json, and what a phase read
// is in k4-facts-<run>-<app>.json. Needs lib.js beside it and no other script.
//
// Re-run, seed first, each phase twice (PROBE_RUN=s1, then s2: each run seeds and keeps its own
// contexts in k4-state-<run>-<app>.json; RESEED=1 makes new ones):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U08-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PHASES=<a,b> \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U08-stable-3_5_0/K4/k4.js
//
// Contexts per app (tag prefix u35k4):
//   A   one account per permission level, and accounts holding two roles; English and French; announcements off
//   A2  the "two" author (also in A), a production editor without "Permit changes to Settings" [OJS OMP],
//       `admin` holding Reader beside the manager role (ended on screen by phase adm)
//   C   announcements on; changed on screen by its manager (submissions, DOIs, payments, site access)
//   D   announcements on, the switcher's target; the manager, section editor, reviewer, reader of C are in it too
//   X   a journal not enabled publicly; the "two" author and C's manager are in it
//   T1, T2  two contexts with one name and one user in both
// Phases (PHASES=a,b; the default is all, in this order):
//   seed      the contexts above
//   actors    per level on A: the Navigation tab's address, the side menu, "Edit" on About, the user menu
//   roles     v13: every line of every group per level and per two-role account; then with "Disable
//             Submissions" ticked; the Reader presses "New Submission"; the wizard's highlight per role
//   press     every side-menu entry pressed (C with payments on [OJS]): the page, the highlight, the open group
//   pkside    the same menus on publicknowledge per roster role; Administration as admin
//   header    Rules 27, 28: header per page, help, the name, Tasks, initials menu, skip links, one language
//   names     v12: the "i" icon's name in the bar and the Tasks strip, manager and author, English and French
//   strips    Rule 27: the strip atop each kind of side window
//   site      Administration's header and side menu, the site's Navigation tab, a manager at the site's addresses
//   sitename  Rule 27a with the site named: names the SITE for a few seconds through the test API, then takes it
//             away again: not beside a check of the site's name
//   switcher  Rule 29, v14: from every page of Rule 29a, C to D as admin; the "two" author; other roles; X
//   twin      A21: two journals with one name
//   noroles   Actors rows 6, 8: a user with no role in the journal; noroles2 "/submission" opened by one
//   adm       A22, v17: admin ends its own manager role in A2 on screen, Reader left (irreversible on A2)
//   imp       Rule 28 while logged in as another user
//   custom    v1: a manager-level role made on screen without "Permit changes to Settings"
//   cond      Rule 30's "Only while": DOIs, payments
//   leave     Rule 31 by polling; leave2 by an observer from document start
//   unsaved   Settings left with an unsaved change; the item and menu windows left
//   closed    restrict site access, then registration closed (Actors rows 3-4); put back
//   extra     Administration in French, the switcher from it, the DOIs tab re-ticked with no prefix
//   pages     the user, invitation, decision and review pages: the dark bar, the side menu, what is highlighted
//   admrev    A22's script error (after adm): the same dashboard behind the window, one submission after another
//             added to A2: submitted alone, in review, in review with a reviewer assigned [OJS OMP], published
//   lastrole  A22: T2's administrator, whose only role there is manager, tries to end it on its own edit page
//   begin     a Reader presses "Begin Submission": the side menu before, at the start page, in the steps, after
const fs = require('fs');
const {forEachApp, launch, signOut, record, loc, note, idle, tag, outFile, shot, sql} = require('../../../probe');
const L = require('./lib');
const {T, sleep, flat, rel, snap, as, edHeader, sideNav, navLine, openSwitcher, openInitials, publicUser, classify, go} = L;

const ALL = ['seed', 'actors', 'roles', 'pkside', 'header', 'names', 'strips', 'site', 'sitename', 'switcher', 'twin', 'noroles', 'noroles2', 'adm', 'imp', 'custom', 'cond', 'press', 'leave', 'leave2', 'unsaved', 'closed', 'extra', 'begin', 'pages', 'admrev', 'lastrole'];
const PHASES = process.env.PHASES ? process.env.PHASES.split(',') : ALL;
const on = (p) => PHASES.includes(p);
const stateFile = (app) => outFile(`k4-state.json`); // k4-state[-<PROBE_RUN>]-<app>.json
const factsFile = (app) => outFile(`k4-facts.json`);
const PK = 'publicknowledge';

forEachApp(async (app) => {
    const isOjs = app.name === 'ojs';
    const isOmp = app.name === 'omp';
    const isOps = app.name === 'ops';
    const cUrl = (ctx, p = '') => app.url(`/index.php/${ctx}${p}`);
    // facts merge across runs (record() overwrites; screen-notes gotcha)
    const facts = fs.existsSync(factsFile(app)) ? JSON.parse(fs.readFileSync(factsFile(app), 'utf8')) : {};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[${app.name}] ${k} ${JSON.stringify(v).slice(0, 1500)}`);
        fs.writeFileSync(factsFile(app), JSON.stringify(facts, null, 1));
    };
    let st = fs.existsSync(stateFile(app)) && !process.env.RESEED ? JSON.parse(fs.readFileSync(stateFile(app), 'utf8')) : null;

    // ── seed ────────────────────────────────────────────────────────────────────
    if (on('seed') && !st) {
        const t = tag('u35k4');
        const P = (s) => `${t}${s}`;
        const U = {m: P('m'), s: P('s'), as: P('as'), au: P('au'), rd: P('rd'), two: P('two'), m2: P('m2'), cm: P('cm'), cs: P('cs'), tw: P('tw'), tm: P('tm')};
        const usersA = [
            {username: U.m, roles: ['manager'], givenName: 'Mona', familyName: 'K4Manager'},
            {username: U.s, roles: ['sectionEditor'], givenName: 'Sami', familyName: 'K4Section'},
            {username: U.as, roles: [isOps ? 'editorialBoardMember' : 'copyeditor'], givenName: 'Asa', familyName: 'K4Assistant'},
            {username: U.au, roles: ['author'], givenName: 'Ada', familyName: 'K4Author'},
            {username: U.rd, roles: ['reader'], givenName: 'Rhea', familyName: 'K4Reader'},
            {username: U.two, roles: ['author'], givenName: 'Tove', familyName: 'K4Two'},
        ];
        if (!isOps) {
            U.e = P('e'); U.pe = P('pe'); U.rv = P('rv');
            usersA.push({username: U.e, roles: ['editor'], givenName: 'Eda', familyName: 'K4Editor'});
            usersA.push({username: U.pe, roles: ['productionEditor'], givenName: 'Pia', familyName: 'K4Production'});
            usersA.push({username: U.rv, roles: ['externalReviewer'], givenName: 'Rev', familyName: 'K4Reviewer'});
        }
        if (isOjs) {
            U.sm = P('sm');
            usersA.push({username: U.sm, roles: ['subscriptionManager'], givenName: 'Sub', familyName: 'K4SubManager'});
        }
        U.sa = P('sa'); usersA.push({username: U.sa, roles: ['author', 'sectionEditor'], givenName: 'Sia', familyName: 'K4SectionAuthor'});
        if (!isOps) {
            U.ra = P('ra'); usersA.push({username: U.ra, roles: ['externalReviewer', 'author'], givenName: 'Ria', familyName: 'K4ReviewerAuthor'});
            U.rr = P('rr'); usersA.push({username: U.rr, roles: ['externalReviewer', 'reader'], givenName: 'Ror', familyName: 'K4ReviewerReader'});
        }
        if (isOjs) { U.sr = P('sr'); usersA.push({username: U.sr, roles: ['subscriptionManager', 'reader'], givenName: 'Sur', familyName: 'K4SubReader'}); }
        const A = await app.api.createContext({tag: `${t}a`, context: {name: `U35 K4 A ${t}`, acronym: 'K4A', supportedLocales: ['en', 'fr_CA']}, users: usersA});
        const usersA2 = [
            {username: U.m2, roles: ['manager'], givenName: 'Max', familyName: 'K4A2Manager'},
            {username: U.two, roles: ['author']},
            {username: 'admin', roles: ['reader']},
        ];
        const specA2 = {tag: `${t}b`, context: {name: `U35 K4 A2 ${t}`, acronym: 'K4B'}, users: usersA2};
        if (!isOps) {
            U.pe2 = P('pe2');
            usersA2.push({username: U.pe2, roles: ['productionEditor'], givenName: 'Pat', familyName: 'K4NoSettings'});
            specA2.roles = {productionEditor: {permitSettings: false}};
        }
        const A2 = await app.api.createContext(specA2);
        const specC = {
            tag: `${t}c`, context: {name: `U35 K4 C ${t}`, acronym: 'K4C'},
            users: [
                {username: U.cm, roles: ['manager'], givenName: 'Cora', familyName: 'K4CManager'},
                {username: U.cs, roles: ['sectionEditor'], givenName: 'Cyd', familyName: 'K4CSection'},
            ],
            enableAnnouncements: true,
        };
        U.crd = P('crd'); specC.users.push({username: U.crd, roles: ['reader'], givenName: 'Cam', familyName: 'K4CReader'});
        if (!isOps) {
            U.crv = P('crv'); specC.users.push({username: U.crv, roles: ['externalReviewer'], givenName: 'Cre', familyName: 'K4CReviewer'});
            U.cpe = P('cpe'); specC.users.push({username: U.cpe, roles: ['productionEditor'], givenName: 'Cap', familyName: 'K4CNoSettings'});
            specC.roles = {productionEditor: {permitSettings: false}};
        }
        if (isOjs) { U.csm = P('csm'); specC.users.push({username: U.csm, roles: ['subscriptionManager'], givenName: 'Cas', familyName: 'K4CSubManager'}); }
        const C = await app.api.createContext(specC);
        const usersD = [{username: U.cm, roles: ['manager']}, {username: U.cs, roles: ['sectionEditor']}, {username: U.crd, roles: ['reader']}];
        if (U.crv) usersD.push({username: U.crv, roles: ['externalReviewer']});
        if (U.csm) usersD.push({username: U.csm, roles: ['subscriptionManager']});
        const D = await app.api.createContext({tag: `${t}d`, context: {name: `U35 K4 D ${t}`, acronym: 'K4D'}, users: usersD, enableAnnouncements: true});
        const X = await app.api.createContext({tag: `${t}x`, context: {name: `U35 K4 X ${t}`, acronym: 'K4X', enabled: false}, users: [{username: U.two, roles: ['author']}, {username: U.cm, roles: ['manager']}, {username: U.cs, roles: ['sectionEditor']}]});
        const twinName = `U35 K4 Twin ${t}`;
        const T1 = await app.api.createContext({tag: `${t}t1`, context: {name: twinName, acronym: 'K4T'}, users: [{username: U.tw, roles: ['author'], givenName: 'Twin', familyName: 'K4Twin'}, {username: U.tm, roles: ['manager'], givenName: 'Tim', familyName: 'K4TwinManager'}]});
        const T2 = await app.api.createContext({tag: `${t}t2`, context: {name: twinName, acronym: 'K4T'}, users: [{username: U.tw, roles: ['author']}]});
        const sub = await app.api.createSubmission({tag: `${t}s1`, context: A.path, submitter: U.au, title: `K4 submitted ${t}`, participants: [{username: U.s, role: 'sectionEditor'}]});
        // two in A2, so that the list behind the "Error" window (A22) has rows
        for (const n of [1, 2]) await app.api.createSubmission({tag: `${t}b${n}`, context: A2.path, submitter: U.two, title: `K4 A2 submission ${n} ${t}`});
        st = {t, U, A: A.path, A2: A2.path, C: C.path, D: D.path, X: X.path, T1: T1.path, T2: T2.path, twinName, sub: sub.submissionId || sub.id};
        fs.writeFileSync(stateFile(app), JSON.stringify(st, null, 1));
        fact('seed', st);
    }
    if (!st && PHASES.some((p) => p !== 'seed')) throw new Error('no seed state: run PHASES=seed first');
    const U = st.U;

    const {page, context, close} = await launch(app);
    const dialogs = [];
    page.on('dialog', async (d) => { dialogs.push({type: d.type(), message: d.message(), url: rel(page.url())}); await d.accept().catch(() => {}); });
    /** One phase: a failure is recorded as a fact and the next phase goes on. */
    const phase = async (name, fn) => {
        if (!on(name)) return;
        fact(`failed-${name}`, null);
        try { await fn(); } catch (e) { console.log(`[${app.name}] FAILED ${name}: ${e.stack}`); fact(`failed-${name}`, flat(e.message, 400)); await snap(page, `failed-${name}`, {}, true).catch(() => {}); }
    };
    /** Every group with every line, "*" on the highlighted one, "(open)" on an open group. */
    const full = (nav) => (nav && !nav.error ? nav.map((p) => `${p.label}${p.sel ? '*' : ''}${p.open ? '(open)' : ''}${p.items.length ? ' › ' + p.items.map((i) => i.label + (i.sel ? '*' : '')).join(' | ') : ''}`) : nav);
    const marked = (nav) => (nav && !nav.error ? nav.flatMap((p) => [...(p.sel ? [p.label] : []), ...p.items.filter((i) => i.sel).map((i) => `${p.label} › ${i.label}`), ...(p.open ? [`(open: ${p.label})`] : [])]) : nav);
    /** Press the Save of the form that holds this control; the answer's status and whether "Saved" showed. */
    const save = async (ctl) => {
        const form = page.locator('form').filter({has: ctl}).first();
        const w = page.waitForResponse((r) => /\/api\/v1\/(contexts|site|_payments)/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await form.getByRole('button', {name: 'Save', exact: true}).click();
        const r = await w;
        const saved = await page.locator('[role="status"]:has-text("Saved")').first().waitFor({timeout: 8000}).then(() => true, () => false);
        const errors = await form.locator('.pkpFieldError').allInnerTexts().catch(() => []);
        return {status: r ? r.status() : null, saved, errors: errors.map((e) => flat(e, 160))};
    };
    try {
        // Roster per app on publicknowledge (td17)
        const pkRoster = isOps
            ? [['manager', 'manager.maya'], ['sectionEditor', 'sectioneditor.ana'], ['editorialBoardMember', 'assistant.rita'], ['author', 'author.alex'], ['reader', 'reader.rosa']]
            : [['manager', 'manager.maya'], ['editor', 'editor.diana'], ['sectionEditor', 'sectioneditor.ana'], ['copyeditor', 'copyeditor.carla'], ['funding', 'assistant.rita'], ['reviewer', 'reviewer.julia'], ['author', 'author.alex'], ['reader', 'reader.rosa']];
        const aRoster = [['admin', 'admin'], ['manager', U.m], ['editor', U.e], ['productionEditor', U.pe], ['sectionEditor', U.s], ['assistant', U.as], ['reviewer', U.rv], ['author', U.au], ['reader', U.rd], ['subscriptionManager', U.sm]].filter(([, u]) => u);

        // ── actors: settings access, the Navigation tab, side menu, "Edit", user menu ──
        await phase('actors', async () => {
            const rows = {};
            const who = [...aRoster, ['productionEditorNoSettings', U.pe2, st.A2]].filter(([, u]) => u);
            for (const [lvl, u, ctx0] of who) {
                const ctx = ctx0 || st.A;
                await as(page, u, ctx);
                const r = {};
                // the Profile page's side menu
                await go(page, cUrl(ctx, '/user/profile'));
                r.profileNav = navLine(await sideNav(page));
                r.header = await edHeader(page);
                await snap(page, `act-${lvl}-profile`, {nav: r.profileNav, header: r.header}, false);
                // the Settings address, the Navigation tab
                const resp = await go(page, cUrl(ctx, '/management/settings/website#setup/navigationMenus'));
                r.settings = await classify(page, resp && resp.status ? resp : null);
                r.navTable = await page.locator('table[id^="component-grid-navigationmenus-navigationmenusgrid-"]').first().waitFor({timeout: 8000}).then(() => true).catch(() => false);
                r.navTabButton = await page.locator('#navigationMenus-button').count();
                r.settingsNav = navLine(await sideNav(page));
                await snap(page, `act-${lvl}-settings-website`, {settings: r.settings, navTable: r.navTable}, lvl === 'reader' || lvl === 'manager');
                // the grid's own fetch (the table's request, as the tab issues it) — read what the page shows only
                // the public "Edit" shortcut on the About page, and the user menu
                await go(page, cUrl(ctx, '/about'));
                r.edit = await page.locator('a.cmp_edit_link').evaluateAll((as) => as.map((a) => `${a.textContent.replace(/\s+/g, ' ').trim()}>${a.getAttribute('href')}`)).catch(() => []);
                r.userMenu = await publicUser(page);
                await snap(page, `act-${lvl}-about`, {edit: r.edit, user: r.userMenu}, false);
                rows[lvl] = r;
                fact(`actors-${lvl}`, {settings: r.settings, navTable: r.navTable, profileNav: r.profileNav, edit: r.edit, user: r.userMenu, switcher: r.header && r.header.switcher});
            }
            // signed out: the Settings address, the user menu
            await signOut(page).catch(() => {});
            const resp = await go(page, cUrl(st.A, '/management/settings/website'));
            fact('actors-signedout-settings', await classify(page, resp && resp.status ? resp : null));
            await snap(page, 'act-signedout-settings', {}, false);
            await go(page, cUrl(st.A, ''));
            fact('actors-signedout-user', await publicUser(page));
            await snap(page, 'act-signedout-home', {}, false);
        });

        await phase('roles', async () => {
            const who = [['admin', 'admin'], ['manager', U.m], ['editor', U.e], ['productionEditor', U.pe], ['sectionEditor', U.s], ['assistant', U.as], ['reviewer', U.rv], ['author', U.au], ['reader', U.rd], ['subscriptionManager', U.sm], ['author+sectionEditor', U.sa], ['reviewer+author', U.ra], ['reviewer+reader', U.rr], ['subscriptionManager+reader', U.sr]].filter(([, u]) => u);
            const readAll = async (when) => {
                const o = {};
                for (const [lvl, u] of who) {
                    await as(page, u, st.A);
                    await go(page, cUrl(st.A, '/user/profile'));
                    const nav = await sideNav(page);
                    o[lvl] = full(nav);
                    await snap(page, `roles-${when}-${lvl}`, {nav, navEl: await page.locator('nav#app-nav').count()}, when === 'open' && ['manager', 'author', 'reader', 'reviewer'].includes(lvl));
                }
                fact(`roles-${when}`, o);
                return o;
            };
            const box = () => page.locator('input[name="disableSubmissions"]').first();
            const toggle = async (tick) => {
                await as(page, U.m, st.A);
                await go(page, cUrl(st.A, '/management/settings/workflow'));
                await page.locator('[id="submission-button"]').first().click(); await idle(page); await sleep(500);
                if (!(await box().isVisible().catch(() => false))) { await page.locator('[role="tabpanel"]:visible [role="tab"]').filter({hasText: /Disable Submissions/}).first().click(); await sleep(400); }
                if (tick) await box().check({force: true}); else await box().uncheck({force: true});
                return save(box());
            };
            await readAll('open');
            // the Settings › Website tabs: no "Content"
            await as(page, U.m, st.A);
            await go(page, cUrl(st.A, '/management/settings/website'));
            fact('roles-website-tabs', (await page.locator('[role="tab"]:visible').allInnerTexts()).map((x) => x.trim()));
            await snap(page, 'roles-website-tabs', {}, false);
            try {
                fact('roles-disable-save', await toggle(true));
                await readAll('disabled');
                // the Reader presses "New Submission"
                await as(page, U.rd, st.A);
                await go(page, cUrl(st.A, '/user/profile'));
                await page.locator('nav#app-nav [data-pc-section="header"]').filter({hasText: 'New Submission'}).first().click();
                await page.waitForURL(/\/submission/, {timeout: 15000}).catch(() => {});
                await idle(page);
                await snap(page, 'roles-disabled-reader-pressed', {nav: await sideNav(page)}, true);
                fact('roles-disabled-reader-pressed', {url: rel(page.url()), title: await page.title(), main: flat(await page.locator('main').innerText().catch(() => ''), 400)});
            } finally {
                fact('roles-enable-save', await toggle(false));
            }
            // the wizard's highlight, submissions open (last: on a preprint server the page itself
            // gives a user without the Author role that role): the Author and the Reader (and an editor)
            const wiz = {};
            for (const [lvl, u] of [['author', U.au], ['reader', U.rd], ['sectionEditor', U.s], ['manager', U.m]]) {
                await as(page, u, st.A);
                await go(page, cUrl(st.A, '/submission'));
                const nav = await sideNav(page);
                await snap(page, `roles-wizard-${lvl}`, {nav}, true);
                await page.reload(); await idle(page);
                const again = await sideNav(page);
                await snap(page, `roles-wizard-${lvl}-reloaded`, {nav: again}, false);
                wiz[lvl] = {menu: full(nav), afterReload: full(again), url: rel(page.url()), marked: marked(nav), h1: flat(await page.locator('main h1').first().innerText().catch(() => ''), 80)};
            }
            fact('roles-wizard-highlight', wiz);
        });

        // ── pkside: td17 on the seeded journal; Administration as the Site Administrator ──
        await phase('pkside', async () => {
            for (const [lvl, u] of pkRoster) {
                await as(page, u, PK);
                const landed = rel(page.url());
                await go(page, cUrl(PK, '/user/profile'));
                const nav = await sideNav(page);
                const h = await edHeader(page);
                await snap(page, `pk-${lvl}-profile`, {nav, header: h}, lvl === 'manager' || lvl === 'reader');
                fact(`pkside-${lvl}`, {landed, nav: full(nav), switcher: h && h.switcher, title: h && h.title});
            }
            await as(page, 'admin');
            await go(page, app.url('/index.php/index/admin'));
            const nav = await sideNav(page);
            const h = await edHeader(page);
            await snap(page, 'pk-admin-administration', {nav, header: h}, true);
            fact('pkside-admin-administration', {url: rel(page.url()), nav, header: h});
            await go(page, cUrl(PK, '/user/profile'));
            const nav2 = await sideNav(page);
            await snap(page, 'pk-admin-profile', {nav: nav2}, false);
            fact('pkside-admin-pk-profile', full(nav2));
        });

        // ── header: td15, A1, Rules 27–28 on the seeded journal ──────────────────────
        await phase('header', async () => {
            await as(page, 'manager.maya', PK);
            const pages = [['dashboard', '/dashboard/editorial'], ['settings', '/management/settings/website'], ['profile', '/user/profile'], ['stats', '/stats/publications/publications'], ['tools', '/management/tools'], ['submit', '/submission']];
            for (const [k, p] of pages) {
                await go(page, cUrl(PK, p));
                const h = await edHeader(page);
                await snap(page, `hd-mgr-${k}`, {header: h}, k === 'dashboard');
                fact(`header-mgr-${k}`, {url: rel(page.url()), header: h});
            }
            await go(page, cUrl(PK, '/dashboard/editorial'));
            await loc(page, 'editorial header: help link (accessible name Help)', page.getByRole('banner').getByRole('link', {name: 'Help', exact: true}));
            await loc(page, 'editorial header: journal name link', page.locator('header.app__header a.app__contextTitle'));
            await loc(page, 'editorial header: Tasks button', page.getByRole('banner').getByRole('button', {name: /^Tasks/}));
            await loc(page, 'editorial header: initials menu button', page.locator('[data-cy="app-user-nav"] button').first());
            fact('header-help-accessible', {byRole: await page.getByRole('banner').getByRole('link', {name: '##common.help##', exact: true}).count(), byHelp: await page.getByRole('banner').getByRole('link', {name: 'Help', exact: true}).count()});
            // press the help icon: a new tab?
            const popP = context.waitForEvent('page', {timeout: 8000}).catch(() => null);
            await page.getByRole('banner').getByRole('link', {name: 'Help', exact: true}).click().catch((e) => fact('help-click-error', String(e).slice(0, 200)));
            const pop = await popP;
            let popUrl = null;
            if (pop) { await pop.waitForLoadState('domcontentloaded', {timeout: 8000}).catch(() => {}); popUrl = pop.url(); await pop.close().catch(() => {}); }
            fact('header-help-press', {newTab: !!pop, popUrl, stillOn: rel(page.url())});
            // press the journal name
            await page.locator('header.app__header a.app__contextTitle').click();
            await page.waitForLoadState('load').catch(() => {}); await idle(page);
            fact('header-title-press', {url: rel(page.url()), title: await page.title()});
            await snap(page, 'hd-title-press', {}, false);
            // Tasks: what opens, and its strip
            await go(page, cUrl(PK, '/dashboard/editorial'));
            await page.getByRole('banner').getByRole('button', {name: /^Tasks/}).click();
            await sleep(1500); await idle(page);
            const tasksDlg = page.locator('[role="dialog"]:visible').last();
            const tasksStrip = await tasksDlg.evaluate((d) => { const s = d.querySelector('a[target="_blank"]'); const box = s ? s.closest('div.flex, div') : null; return {help: s ? {href: s.getAttribute('href'), sr: s.textContent.replace(/\s+/g, ' ').trim()} : null, top: d.innerText.split('\n').slice(0, 8)}; }).catch((e) => ({error: String(e).slice(0, 200)}));
            await snap(page, 'hd-tasks-window', {tasksStrip}, true);
            fact('header-tasks-window', tasksStrip);
            // the initials menu
            await go(page, cUrl(PK, '/dashboard/editorial'));
            const im = await openInitials(page);
            await snap(page, 'hd-initials-open', {im}, true);
            fact('initials-pk-mgr', im);
            // press "Edit Profile"
            await page.locator('[data-cy="app-user-nav"] nav a').filter({hasText: 'Edit Profile'}).first().click().catch(() => {});
            await page.waitForLoadState('load').catch(() => {}); await idle(page);
            fact('initials-edit-profile-press', {url: rel(page.url()), title: await page.title()});
            // choose French
            await go(page, cUrl(PK, '/dashboard/editorial'));
            await openInitials(page);
            const fr = page.locator('[data-cy="app-user-nav"] nav a').filter({hasText: /fran/i}).first();
            fact('initials-french-link', {count: await fr.count(), href: await fr.getAttribute('href').catch(() => null)});
            await fr.click().catch(() => {});
            await page.waitForLoadState('load').catch(() => {}); await idle(page); await sleep(800);
            const hfr = await edHeader(page);
            await snap(page, 'hd-mgr-french', {header: hfr}, true);
            const imfr = await openInitials(page);
            fact('header-french', {url: rel(page.url()), lang: await page.evaluate(() => document.documentElement.lang), header: hfr, initials: imfr, nav: navLine(await sideNav(page))});
            await snap(page, 'hd-initials-french', {imfr}, false);
            // back to English through the same menu
            const en = page.locator('[data-cy="app-user-nav"] nav a').filter({hasText: /English/}).first();
            await en.click().catch(() => {});
            await page.waitForLoadState('load').catch(() => {}); await idle(page);
            fact('initials-back-english', {url: rel(page.url()), lang: await page.evaluate(() => document.documentElement.lang)});
            // skip links: the first Tab press
            await go(page, cUrl(PK, '/dashboard/editorial'));
            await page.locator('body').click({position: {x: 700, y: 500}}).catch(() => {});
            await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
            await go(page, cUrl(PK, '/dashboard/editorial'));
            await page.keyboard.press('Tab');
            await sleep(300);
            const focus1 = await page.evaluate(() => { const e = document.activeElement; const r = e.getBoundingClientRect(); const box = e.parentElement.getBoundingClientRect(); return {tag: e.tagName, text: e.textContent.trim(), visible: r.width > 2 && r.height > 2, siblings: [...e.parentElement.children].map((c) => c.textContent.trim()), boxW: Math.round(box.width)}; });
            await shot(page, 'hd-skip-first-tab');
            await page.keyboard.press('Enter');
            await sleep(400);
            const afterMain = await page.evaluate(() => ({tag: document.activeElement.tagName, id: document.activeElement.id, cls: String(document.activeElement.className).slice(0, 60)}));
            await go(page, cUrl(PK, '/dashboard/editorial'));
            await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await sleep(300);
            const focus2 = await page.evaluate(() => ({text: document.activeElement.textContent.trim()}));
            await page.keyboard.press('Enter'); await sleep(400);
            const afterNav = await page.evaluate(() => ({tag: document.activeElement.tagName, id: document.activeElement.id, inNav: !!document.activeElement.closest('#app-nav'), label: document.activeElement.getAttribute('aria-label')}));
            fact('skip-links', {focus1, afterMain, focus2, afterNav});
            // the same two on screens without a side menu: Administration, the Profile page of a user with no role
            const bare = async (url) => {
                const o = {};
                for (const n of [1, 2]) {
                    await go(page, url);
                    for (let i = 0; i < n; i++) await page.keyboard.press('Tab');
                    await sleep(300);
                    if (n === 1) await shot(page, 'hd-skip-no-side-menu');
                    const f = await page.evaluate(() => { const e = document.activeElement; const r = e.getBoundingClientRect(); return {text: e.textContent.trim(), shown: r.width > 2 && r.height > 2}; });
                    await page.keyboard.press('Enter'); await sleep(400);
                    o[f.text] = {shown: f.shown, focusAfter: await page.evaluate(() => { const e = document.activeElement; return `${e.tagName}#${e.id} ${e.textContent.trim().slice(0, 40)}`; }), navEl: await page.locator('nav#app-nav').count()};
                }
                return o;
            };
            await as(page, U.rd, st.A);
            fact('skip-links-norole-profile', await bare(cUrl(st.A2, '/user/profile')));
            await as(page, 'admin');
            fact('skip-links-administration', await bare(app.url('/index.php/index/en/admin')));
            // Logout from the initials menu
            await go(page, cUrl(PK, '/dashboard/editorial'));
            await openInitials(page);
            await page.locator('[data-cy="app-user-nav"] nav a').filter({hasText: /^\s*Logout\s*$/}).first().click().catch(() => {});
            await page.waitForLoadState('load').catch(() => {}); await sleep(800);
            fact('initials-logout-press', {url: rel(page.url()), title: await page.title()});
            // a context with one UI language: no "Change Language"
            await as(page, U.m2, st.A2);
            await go(page, cUrl(st.A2, '/dashboard/editorial'));
            const im3 = await openInitials(page);
            await snap(page, 'hd-initials-one-language', {im3}, false);
            fact('initials-one-language', im3);
            // A1 in French on a scratch context too, and the Tasks strip in French
            await as(page, U.m, st.A);
            await go(page, cUrl(st.A, '/fr_CA/dashboard/editorial'));
            const hA = await edHeader(page);
            await snap(page, 'hd-A-french', {header: hA}, false);
            fact('header-A-french', {url: rel(page.url()), help: hA && hA.help, skip: hA && hA.skip, text: hA && hA.text});
        });

        await phase('names', async () => {
            const helpNames = async (scope) => scope.locator('a[target="_blank"]').first().evaluate((a) => ({text: a.textContent.replace(/\s+/g, ' ').trim(), title: a.getAttribute('title'), aria: a.getAttribute('aria-label'), href: a.getAttribute('href'), svgTitle: (a.querySelector('svg title') || {}).textContent || null, seen: a.innerText.trim(), w: Math.round(a.getBoundingClientRect().width)})).catch((e) => ({error: flat(e.message, 120)}));
            for (const [lvl, u] of [['manager', U.m], ['author', U.au]]) {
                const o = {};
                await as(page, u, st.A);
                for (const [lang, re] of [['en', null], ['fr', /fran/i]]) {
                    await go(page, cUrl(st.A, '/user/profile'));
                    if (re) {
                        await openInitials(page);
                        await page.locator('[data-cy="app-user-nav"] nav a').filter({hasText: re}).first().click();
                        await page.waitForURL(/fr_CA/, {timeout: 15000}).catch(() => {}); await page.waitForLoadState('load'); await idle(page);
                    }
                    const bar = page.locator('header.app__header');
                    const r = {url: rel(page.url()), bar: await helpNames(bar), byRole: await bar.getByRole('link', {name: re ? 'Aide' : 'Help', exact: true}).count(), raw: await page.locator('body').evaluate((b) => (b.innerHTML.match(/##[\w.]+##/g) || []).slice(0, 5))};
                    await bar.locator('a[target="_blank"]').first().hover(); await sleep(900);
                    r.tooltips = await page.locator('[role="tooltip"]:visible, .v-popper__popper--shown, .tippy-box').allInnerTexts().catch(() => []);
                    r.barAria = await bar.ariaSnapshot().catch(() => null);
                    r.nav = full(await sideNav(page));
                    await snap(page, `names-${lvl}-${lang}-bar`, {r}, true);
                    await bar.locator('button.notif-button, button').filter({hasText: /Tasks|Tâches/}).first().click();
                    const dlg = page.locator('[role="dialog"]:visible').last();
                    await dlg.waitFor({timeout: T}); await sleep(800); await idle(page);
                    r.strip = await helpNames(dlg);
                    r.stripByRole = await dlg.getByRole('link', {name: re ? 'Aide' : 'Help', exact: true}).count();
                    await snap(page, `names-${lvl}-${lang}-tasks`, {strip: r.strip}, true);
                    o[lang] = r;
                }
                // back to English, as the next sign-in keeps the language of the session
                await go(page, cUrl(st.A, '/en/user/profile'));
                fact(`names-${lvl}`, o);
            }
        });

        await phase('strips', async () => {
            const strip = async () => page.locator('[role="dialog"]:visible').last().evaluate((d) => {
                const tc = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null);
                const help = d.querySelector('a[target="_blank"][href*="docs.pkp"]');
                const tasks = [...d.querySelectorAll('button')].find((b) => /^Tasks/.test(b.textContent.trim()));
                const ini = d.querySelector('[data-cy="app-user-nav"] button');
                const r = d.getBoundingClientRect();
                return {heading: tc(d.querySelector('h1')), help: help ? tc(help) : null, tasks: tasks ? {text: tc(tasks), disabled: tasks.disabled} : null, initials: ini ? tc(ini) : null, box: [Math.round(r.left), Math.round(r.right), innerWidth], switcher: !!d.querySelector('.app__contexts'), top: d.innerText.split('\n').filter(Boolean).slice(0, 5)};
            }).catch((e) => ({error: flat(e.message, 200)}));
            const open = async (name, path_, press, user = U.m, ctx = st.A) => {
                const r = {};
                try {
                    await as(page, user, ctx);
                    await go(page, cUrl(ctx, path_)); await sleep(600);
                    await press();
                    await page.locator('[role="dialog"]:visible').last().waitFor({timeout: T}); await sleep(1000); await idle(page);
                    r.dialogs = await page.locator('[role="dialog"]:visible').count();
                    r.strip = await strip();
                } catch (e) { r.error = flat(e.message, 300); }
                await snap(page, `strip-${name}`, r, true);
                fact(`strip-${name}`, r);
            };
            const grid = async (which) => { await page.locator(`table[id^="component-grid-navigationmenus-${which}grid-"]:visible`).first().waitFor({timeout: T}); await idle(page); };
            const nav = '/management/settings/website#setup/navigationMenus';
            await open('tasks', '/dashboard/editorial', () => page.locator('header.app__header').getByRole('button', {name: /^Tasks/}).click());
            await open('menu', nav, async () => { await grid('navigationmenus'); await page.getByRole('link', {name: 'Primary Navigation Menu', exact: true}).first().click(); });
            // from the menu window's strip: the initials, then "Tasks"
            const dlg = page.locator('[role="dialog"]:visible').last();
            await dlg.locator('[data-cy="app-user-nav"] button').first().click().catch(() => {}); await sleep(500);
            fact('strip-menu-initials', flat(await dlg.locator('[data-cy="app-user-nav"] nav').innerText().catch(() => null)));
            await snap(page, 'strip-menu-initials', {}, true);
            await dlg.getByRole('button', {name: /^Tasks/}).first().click().catch((e) => fact('strip-menu-tasks-error', flat(e.message, 200)));
            await sleep(1500); await idle(page);
            fact('strip-menu-then-tasks', {dialogs: await page.locator('[role="dialog"]:visible').count(), top: await strip()});
            await snap(page, 'strip-menu-then-tasks', {}, true);
            await open('additem', nav, async () => { await grid('navigationmenuitems'); await page.getByRole('link', {name: 'Add item', exact: true}).first().click(); });
            await open('removeitem-confirm', nav, async () => {
                await grid('navigationmenuitems');
                const row = page.locator('table[id^="component-grid-navigationmenus-navigationmenuitemsgrid-"] tr.gridRow').first();
                await row.locator('a.show_extras').click(); await sleep(400);
                await page.getByRole('link', {name: 'Remove', exact: true}).filter({visible: true}).first().click();
            });
            const wf = `/dashboard/editorial?workflowSubmissionId=${st.sub}`;
            await open('workflow', wf, async () => { await page.getByRole('dialog').first().waitFor({timeout: T}); await sleep(1500); });
            await open('workflow-activitylog', wf, async () => { await sleep(1500); await page.getByRole('button', {name: 'Activity Log', exact: true}).first().click(); await sleep(1200); });
            await open('announcement', '/management/settings/announcements', () => page.getByRole('button', {name: 'Add Announcement', exact: true}).first().click(), U.cm, st.C);
            await open('section', '/management/settings/context', async () => { await page.locator('#sections-button, #series-button').first().click(); await idle(page); await sleep(800); await page.getByRole('link', {name: /^(Create Section|Add Series|Create a Section|Add Section|Create Series)$/}).first().click(); });
            if (isOjs) await open('issue', '/manageIssues', () => page.getByRole('link', {name: 'Create Issue', exact: true}).first().click());
        });

        // ── site: Administration's header, no side menu, the site's Navigation tab ──
        await phase('site', async () => {
            await as(page, 'admin');
            for (const [k, p] of [['admin', '/index.php/index/admin'], ['contexts', '/index.php/index/admin/contexts'], ['settings', '/index.php/index/admin/settings'], ['sysinfo', '/index.php/index/admin/systemInfo']]) {
                await go(page, app.url(p));
                const h = await edHeader(page);
                const nav = await sideNav(page);
                await snap(page, `site-${k}`, {header: h, nav}, k === 'admin' || k === 'settings');
                fact(`site-${k}`, {url: rel(page.url()), title: h && h.title, switcher: h && h.switcher, nav});
            }
            // the site's Navigation tab
            await go(page, app.url('/index.php/index/admin/settings'));
            await page.locator('#setup-button').first().click().catch(() => {}); await idle(page); await sleep(500);
            const sideTabs = await page.locator('[role="tabpanel"]:visible [role="tab"]').allInnerTexts().catch(() => []);
            const navBtn = await page.locator('#nav-button').count();
            await page.locator('#nav-button').click().catch(() => {}); await idle(page); await sleep(800);
            const grids = await page.locator('table[id^="component-grid-navigationmenus-"]:visible').count();
            await snap(page, 'site-navigation-tab', {sideTabs, navBtn, grids}, true);
            fact('site-navigation-tab', {sideTabs: sideTabs.map((s) => s.trim()), navBtn, grids});
            // the site name link pressed
            await page.locator('header.app__header a.app__contextTitle').click().catch(() => {});
            await page.waitForLoadState('load').catch(() => {}); await idle(page);
            fact('site-title-press', {url: rel(page.url()), title: await page.title()});
            // a journal manager at the site's addresses
            await as(page, U.m, st.A);
            for (const [k, p] of [['admin', '/index.php/index/admin'], ['settings', '/index.php/index/admin/settings']]) {
                const resp = await go(page, app.url(p));
                const c = await classify(page, resp && resp.status ? resp : null);
                await snap(page, `site-mgr-${k}`, {c}, false);
                fact(`site-mgr-${k}`, c);
            }
        });

        await phase('sitename', async () => {
            const o = {};
            await as(page, 'admin');
            const read = async (k, p) => { await go(page, app.url(p)); const h = await edHeader(page); await snap(page, `sitename-${k}`, {header: h}, false); return {title: h && h.title, order: h && h.order}; };
            try {
                o.set = await app.api.setSite({title: {en: 'K4 site name', fr_CA: 'K4 nom du site'}});
                for (const [k, p] of [['admin', '/index.php/index/en/admin'], ['contexts', '/index.php/index/en/admin/contexts'], ['settings', '/index.php/index/en/admin/settings']]) o[k] = await read(k, p);
                await shot(page, 'sitename-settings');
                await page.locator('header.app__header a.app__contextTitle').click({timeout: 8000}).catch((e) => { o.pressError = flat(e.message, 160); });
                await page.waitForLoadState('load').catch(() => {}); await idle(page);
                o.pressed = {url: rel(page.url()), title: await page.title()};
                await snap(page, 'sitename-pressed', {}, false);
            } finally { o.reset = await app.api.setSite({title: ''}); }
            o.after = await read('after', '/index.php/index/en/admin');
            fact('sitename', o);
        });

        // ── switcher: td16 ────────────────────────────────────────────────────────────
        await phase('switcher', async () => {
            const nm = (k) => `U35 K4 ${k} ${st.t}`;
            /** Open the switcher, press the journal of that name alone, say where it lands. */
            const choose = async (k, from, name, png = false) => {
                const r = {};
                await go(page, from);
                r.from = rel(page.url()); r.title = await page.title();
                const sw = await openSwitcher(page);
                r.n = sw.entries && sw.entries.length;
                if (png) await snap(page, `sw-${k}-open`, {sw: r.n > 20 ? {n: r.n} : sw}, true);
                const target = page.locator('header.app__header .app__contexts a').getByText(name, {exact: true}).first();
                if (!(await target.count())) { r.absent = true; return r; }
                r.href = rel(await target.getAttribute('href'));
                await target.click();
                await page.waitForURL((u) => rel(u) !== r.from, {timeout: 20000}).catch(() => { r.stayed = true; });
                await page.waitForLoadState('load').catch(() => {}); await idle(page);
                r.to = rel(page.url()); r.toTitle = await page.title();
                r.main = flat(await page.locator('main, body').first().innerText().catch(() => ''), 160);
                await snap(page, `sw-${k}-landed`, {r}, false);
                return r;
            };
            // v14: admin, C to D, from every page Rule 29a names, and pages it does not
            await as(page, 'admin');
            const starts = [['dashboard', '/dashboard/editorial'], ['dashboard-view', '/dashboard/editorial?currentViewId=active'], ['settings-context', '/management/settings/context'], ['settings-website', '/management/settings/website'], ['settings-workflow', '/management/settings/workflow'], ['settings-distribution', '/management/settings/distribution'], ['settings-access', '/management/settings/access'], ['announcements', '/management/settings/announcements'], ['institutions', '/management/settings/institutions'], ['tools', '/management/tools'], ['stats', '/stats/publications/publications'], ['stats-context', '/stats/context/context'], ['stats-editorial', '/stats/editorial/editorial'], ['stats-users', '/stats/users/users'], ['stats-counter', '/stats/counterR5/counterR5'], ['stats-reports', '/stats/reports'], ['dois', '/dois'], ['submit', '/submission'], ['profile', '/user/profile']];
            if (isOjs) starts.push(['issues', '/manageIssues'], ['stats-issues', '/stats/issues/issues'], ['payments', '/payments']);
            if (isOmp) starts.push(['catalog', '/manageCatalog']);
            for (const [k, p] of starts) fact(`switcher-admin-${k}`, await choose(`admin-${k}`, cUrl(st.C, p), nm('D'), k === 'dashboard'));
            fact('switcher-admin-administration', await choose('admin-administration', app.url('/index.php/index/en/admin'), nm('D')));
            // the other end: announcements off in the chosen journal
            fact('switcher-admin-announcements-to-off', await choose('admin-announcements-to-off', cUrl(st.C, '/management/settings/announcements'), nm('A')));
            // every other journal: the list against Hosted Journals' table; the journal not enabled publicly
            await go(page, cUrl(st.C, '/user/profile'));
            const all = (await openSwitcher(page)).entries.map((e) => e.text);
            const paths = String(await sql(app, `select count(*) from ${app.contextTables.table}`)).trim();
            fact('switcher-admin-list', {listed: all.length, contexts: paths, hasX: all.includes(nm('X')), hasSelf: all.includes(nm('C')), hasPk: all.some((e) => /Public Knowledge/.test(e))});
            // the "two" author: A, A2 and X (not enabled publicly)
            await as(page, U.two, st.A);
            await go(page, cUrl(st.A, '/dashboard/mySubmissions'));
            fact('switcher-two-list', await openSwitcher(page));
            fact('switcher-two', await choose('two', cUrl(st.A, '/dashboard/mySubmissions'), nm('A2'), true));
            fact('switcher-two-profile', await choose('two-profile', cUrl(st.A, '/user/profile'), nm('A2')));
            // C's manager (C, D, X), section editor (C, D, X), reviewer and reader (C, D)
            for (const [lvl, u, p] of [['manager', U.cm, '/management/settings/website'], ['sectionEditor', U.cs, '/stats/publications/publications'], ['reviewer', U.crv, '/dashboard/reviewAssignments'], ['reader', U.crd, '/user/profile'], ['subscriptionManager', U.csm, '/user/profile']]) {
                if (!u) continue;
                await as(page, u, st.C);
                await go(page, cUrl(st.C, '/user/profile'));
                const l = await openSwitcher(page);
                fact(`switcher-${lvl}`, {list: (l.entries || []).map((e) => e.text.replace(st.t, '')), ...(await choose(lvl, cUrl(st.C, p), nm('D')))});
            }
            // the journal not enabled publicly, chosen by its manager and by admin
            for (const [lvl, u] of [['manager', U.cm], ['admin', 'admin']]) {
                await as(page, u, st.C);
                fact(`switcher-${lvl}-to-X`, await choose(`${lvl}-to-X`, cUrl(st.C, '/management/tools'), nm('X')));
            }
            // one journal: no switcher
            await as(page, U.m, st.A);
            await go(page, cUrl(st.A, '/dashboard/editorial'));
            fact('switcher-one-journal', await openSwitcher(page));
            await as(page, 'sectioneditor.ana', PK);
            await go(page, cUrl(PK, '/dashboard/editorial'));
            fact('switcher-pk-sectioneditor', await openSwitcher(page));
        });

        // ── twin: two journals with the same name ─────────────────────────────────────
        await phase('twin', async () => {
            await as(page, U.tw, st.T1);
            await go(page, cUrl(st.T1, '/dashboard/mySubmissions'));
            const sw = await openSwitcher(page);
            await snap(page, 'twin-author-open', {sw}, true);
            fact('twin-author', {url: rel(page.url()), sw});
            await as(page, 'admin');
            await go(page, cUrl(st.T1, '/dashboard/editorial'));
            const swa = await openSwitcher(page);
            fact('twin-admin', {n: swa.entries.length, twins: swa.entries.filter((e) => e.text === st.twinName).map((e) => rel(e.href))});
            await go(page, cUrl(PK, '/dashboard/editorial'));
            const swb = await openSwitcher(page);
            fact('twin-admin-from-pk', {twins: swb.entries.filter((e) => e.text === st.twinName).map((e) => rel(e.href))});
        });

        // ── noroles: a user with no role in the journal ──────────────────────────────
        await phase('noroles', async () => {
            await as(page, U.rd, st.A);
            for (const [k, p] of [['profile', '/user/profile'], ['dashboard', '/dashboard/editorial'], ['mysubs', '/dashboard/mySubmissions'], ['submit', '/submission'], ['settings', '/management/settings/website']]) {
                const resp = await go(page, cUrl(st.A2, p));
                const c = await classify(page, resp && resp.status ? resp : null);
                const h = await edHeader(page);
                const nav = await sideNav(page);
                await snap(page, `noroles-${k}`, {c, header: h, nav}, k === 'profile');
                fact(`noroles-${k}`, {c, header: h && {title: h.title, help: !!h.help, tasks: !!h.tasks, initials: !!h.initials, switcher: h.switcher}, nav: navLine(nav)});
            }
            // the seeded Author on a scratch journal's Profile page
            await as(page, 'author.alex', PK);
            await go(page, cUrl(st.A, '/user/profile'));
            const h = await edHeader(page);
            fact('noroles-pkauthor-on-A', {url: rel(page.url()), header: h && {title: h.title, tasks: h.tasks, switcher: h.switcher}, nav: navLine(await sideNav(page))});
            await snap(page, 'noroles-pkauthor-on-A', {}, false);
        });

        // ── adm: the Site Administrator reduced to Reader in A2 ───────────────────────
        await phase('adm', async () => {
            await as(page, 'admin', st.A2);
            await go(page, cUrl(st.A2, '/management/settings/access'));
            await sleep(800);
            if (!/does not have access/.test(await page.locator('body').innerText())) {
                const row = page.locator('tr').filter({hasText: 'admin@mail.test'}).first();
                await row.waitFor({timeout: T});
                await row.locator('button').last().click(); await sleep(500);
                await page.getByRole('menuitem', {name: /^Edit$/}).first().click();
                await page.waitForURL(/management\/settings\/user\/\d+/, {timeout: 30000});
                await idle(page); await sleep(800);
                await snap(page, 'adm-user-edit', {}, false);
                const mgrRow = page.locator('tr').filter({hasText: /manager/i}).filter({has: page.getByRole('button', {name: /Remove Role/i})}).first();
                await mgrRow.getByRole('button', {name: /Remove Role/i}).click(); await sleep(600);
                const w = page.waitForResponse((r) => r.request().method() !== 'GET' && /\/api\/v1\//.test(r.url()), {timeout: T}).catch(() => null);
                await page.locator('[role="dialog"]:visible').last().getByRole('button', {name: /^Remove Role$/i}).click();
                const r = await w; await idle(page); await sleep(800);
                fact('adm-remove', {removed: r ? r.status() : 'no response'});
            }
            await as(page, 'admin');
            const errs = [];
            const onC = (m) => { if (m.type() === 'error') errs.push(flat(m.text(), 200)); };
            const onP = (e) => errs.push(`pageerror ${flat(e.message, 200)}`);
            page.on('console', onC); page.on('pageerror', onP);
            const pages = [['dashboard', '/dashboard/editorial'], ['tools', '/management/tools'], ['stats', '/stats/publications/publications'], ['settings-context', '/management/settings/context'], ['settings-website', '/management/settings/website'], ['settings-navigation', '/management/settings/website#setup/navigationMenus'], ['settings-access', '/management/settings/access'], ['dois', '/dois'], ['profile', '/user/profile'], ['submit', '/submission']];
            if (isOjs) pages.unshift(['issues', '/manageIssues']);
            if (isOmp) pages.unshift(['catalog', '/manageCatalog']);
            pages.push(['tools-after-submit', '/management/tools']);
            for (const [k, p] of pages) {
                await page.goto('about:blank'); // a second address of one page would only change its hash
                errs.length = 0;
                await go(page, cUrl(st.A2, p)); await sleep(1200);
                const r = {url: rel(page.url())};
                const d = page.locator('[role="dialog"]:visible').first();
                r.window = flat(await d.innerText({timeout: 800}).catch(() => ''), 200) || null;
                r.windows = await page.locator('[role="dialog"]:visible').count();
                await snap(page, `adm-${k}`, {r}, ['dashboard', 'settings-context'].includes(k));
                for (let i = 0; i < 6 && await page.getByRole('button', {name: 'OK', exact: true}).count(); i++) { await page.getByRole('button', {name: 'OK', exact: true}).last().click().catch(() => {}); await sleep(500); r.okPresses = i + 1; }
                r.after = {windows: await page.locator('[role="dialog"]:visible').count(), headings: (await page.locator('main h1, main h2').allInnerTexts().catch(() => [])).map((x) => flat(x, 80)).slice(0, 6), main: flat(await page.locator('main').innerText().catch(() => ''), 260)};
                const nav = await sideNav(page);
                r.nav = full(nav); r.marked = marked(nav);
                r.errs = [...new Set(errs)].slice(0, 6);
                await snap(page, `adm-${k}-after-ok`, {r}, ['dashboard', 'settings-context'].includes(k));
                fact(`adm-${k}`, r);
            }
            page.off('console', onC); page.off('pageerror', onP);
            await go(page, cUrl(st.A2, '/about'));
            fact('adm-edit-shortcut', {edit: await page.locator('a.cmp_edit_link').count()});
            await snap(page, 'adm-about', {}, false);
        });



        // ── imp: the initials menu while logged in as another user (Rule 28) ─────────
        await phase('imp', async () => {
            await as(page, 'admin');
            await go(page, cUrl(st.A, '/management/settings/access'));
            await sleep(800);
            const row = page.locator('tr').filter({hasText: 'K4Author'}).first();
            await row.waitFor({timeout: T}).catch(() => {});
            await row.locator('button').last().click().catch(() => {}); await sleep(500);
            await page.getByRole('menuitem', {name: /Login As/i}).first().click().catch(() => {});
            await sleep(600);
            const d = page.getByRole('dialog').filter({hasText: /Log in as/}).last();
            await d.getByRole('button', {name: 'OK', exact: true}).click().catch(() => {});
            await page.waitForLoadState('load').catch(() => {}); await sleep(1500); await idle(page);
            fact('imp-landed', rel(page.url()));
            await go(page, cUrl(st.A, '/dashboard/mySubmissions'));
            const h = await edHeader(page);
            const im = await openInitials(page);
            await snap(page, 'imp-initials', {header: h, im}, true);
            fact('imp-initials', {header: h && h.initials, im});
            const logoutAs = page.locator('[data-cy="app-user-nav"] nav a').filter({hasText: /Logout as/}).last();
            await logoutAs.click().catch(() => {});
            await page.waitForLoadState('load').catch(() => {}); await sleep(1000); await idle(page);
            fact('imp-after-logout-as', {url: rel(page.url()), header: (await edHeader(page) || {}).initials});
            await snap(page, 'imp-after', {}, false);
        });

        // ── noroles2: a user with no role opens "Make a Submission" (OPS gave a side menu) ──
        await phase('noroles2', async () => {
            await as(page, U.s, st.A);
            const read = async (k, p) => {
                const resp = await go(page, cUrl(st.A2, p));
                const c = await classify(page, resp && resp.status ? resp : null);
                const nav = navLine(await sideNav(page));
                await snap(page, `noroles2-${k}`, {c, nav}, false);
                return {url: c.url, denied: c.denied, nav};
            };
            const before = await read('profile-before', '/user/profile');
            const submit = await read('submit', '/submission');
            const after = await read('profile-after', '/user/profile');
            // the Roles tab of the Profile page
            await page.getByRole('tab', {name: 'Roles', exact: true}).click().catch(() => {});
            await sleep(800);
            const roles = flat(await page.locator('[role="tabpanel"]:visible').first().innerText().catch(() => ''), 600);
            await snap(page, 'noroles2-profile-roles', {roles}, true);
            const home = await go(page, cUrl(st.A2, ''));
            const user = await publicUser(page);
            fact('noroles2', {before, submit, after, roles, user});
        });

        // ── custom: v1, a role made on the Roles tab at manager level with "Permit changes to Settings" unticked;
        //    A's assistant gets it in A2, where it holds nothing else (the row goes in through sql()) ──
        await phase('custom', async () => {
            const name = `K4 custom ${st.t.slice(-6)}`;
            await as(page, U.m2, st.A2);
            await go(page, cUrl(st.A2, '/management/settings/access'));
            await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await idle(page); await sleep(600);
            const o = {};
            if (!(await page.locator('tr.gridRow').filter({hasText: name}).count())) {
                await page.getByRole('link', {name: 'Create New Role', exact: true}).first().click();
                const form = page.locator('#userGroupForm');
                await form.waitFor({timeout: T}); await idle(page); await sleep(500);
                o.levels = (await form.locator('select[name="roleId"] option').allInnerTexts()).map((x) => x.trim());
                await form.locator('select[name="roleId"]').selectOption({label: o.levels.find((l) => /anager$/.test(l) && !/Subscription/.test(l))});
                await sleep(400);
                await form.locator('input[name^="name["]').first().fill(name);
                await form.locator('input[name^="abbrev["]').first().fill('K4C');
                const box = form.getByRole('checkbox', {name: 'Permit changes to Settings'});
                o.boxAtOpen = {n: await box.count(), checked: await box.isChecked().catch(() => null), disabled: await box.isDisabled().catch(() => null)};
                if (o.boxAtOpen.checked) await box.uncheck();
                await snap(page, 'custom-role-form', o, true);
                const resp = page.waitForResponse((r) => r.url().includes('update-user-group'), {timeout: 15_000}).catch(() => null);
                await form.getByRole('button', {name: 'OK'}).click();
                const r = await resp; o.save = r ? r.status() : null; await idle(page); await sleep(800);
            }
            o.grid = (await page.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 80));
            await snap(page, 'custom-roles-grid', o, false);
            const gid = String(await sql(app, `select user_group_id from user_group_settings where setting_name = 'name' and setting_value = '${name}' limit 1`)).trim();
            const uid = String(await sql(app, `select user_id from users where username = '${U.as}'`)).trim();
            o.ids = {gid, uid};
            if (gid && uid && !String(await sql(app, `select 1 from user_user_groups where user_group_id = ${gid} and user_id = ${uid}`)).trim()) await sql(app, `insert into user_user_groups (user_group_id, user_id, date_start) values (${gid}, ${uid}, now() - interval '1 day')`);
            await as(page, U.as, st.A2);
            await go(page, cUrl(st.A2, '/user/profile'));
            o.nav = full(await sideNav(page));
            await snap(page, 'custom-profile', o, true);
            await go(page, cUrl(st.A2, '/management/settings/website#setup/navigationMenus'));
            const c = await classify(page, null);
            o.tab = {url: c.url, denied: c.denied, text: c.bodyStart.slice(-120), table: await page.locator('table[id^="component-grid-navigationmenus-"]').count()};
            await snap(page, 'custom-navigation-tab', o, true);
            // the other end: the manager's tables, reloaded
            await as(page, U.m2, st.A2);
            await go(page, cUrl(st.A2, '/management/settings/website#setup/navigationMenus'));
            await page.locator('table[id^="component-grid-navigationmenus-navigationmenuitemsgrid-"]').first().waitFor({timeout: T}); await idle(page);
            o.managerTables = (await page.locator('table[id^="component-grid-navigationmenus-"] tr.gridRow').allInnerTexts()).map((x) => flat(x, 60));
            await snap(page, 'custom-manager-tab', o, false);
            fact('custom', o);
        });



        // ── cond: Rule 30's "Only while" column, OPS1 ─────────────────────────────────
        await phase('cond', async () => {
            const who = [['manager', U.cm], ['sectionEditor', U.cs], ['managerNoSettings', U.cpe], ['admin', 'admin'], ['subscriptionManager', U.csm]].filter(([, u]) => u);
            const readAll = async (k) => {
                const o = {};
                for (const [l, u] of who) {
                    await as(page, u, st.C);
                    await go(page, cUrl(st.C, '/user/profile'));
                    const nav = await sideNav(page);
                    await snap(page, `cond-${k}-${l}`, {nav}, false);
                    o[l] = navLine(nav);
                }
                fact(`cond-${k}`, o);
            };
            await readAll('0-start');
            const dois = async () => {
                await as(page, U.cm, st.C);
                await go(page, cUrl(st.C, '/management/settings/distribution'));
                await page.locator('[id="dois-button"]').first().click(); await idle(page); await sleep(600);
            };
            const en = () => page.locator('input[name="enableDois"]').first();
            const types = () => page.locator('input[name="enabledDoiTypes"]');
            await dois();
            const was = {on: await en().isChecked(), types: await types().evaluateAll((els) => els.map((e) => `${e.value}:${e.checked}`))};
            await snap(page, 'cond-dois-tab', was, false);
            // DOIs on with a prefix (the form asks for one) and every kind unticked
            const prefix = page.locator('input[name="doiPrefix"]').first();
            await prefix.fill('10.12345').catch(() => {});
            for (let i = 0; i < await types().count(); i++) await types().nth(i).uncheck({force: true}).catch(() => {});
            fact('cond-dois-nokinds-save', {was, save: await save(en()), types: await types().evaluateAll((els) => els.map((e) => `${e.value}:${e.checked}`))});
            await snap(page, 'cond-dois-nokinds', {}, true);
            await readAll('1-dois-nokinds');
            await dois();
            await types().first().check({force: true}); await sleep(300);
            fact('cond-dois-kind-save', await save(en()));
            await dois();
            await en().uncheck({force: true}); await sleep(300);
            fact('cond-dois-off-save', await save(en()));
            await readAll('2-dois-off');
            await dois();
            await en().check({force: true}); await sleep(500);
            await prefix.fill('10.12345').catch(() => {});
            if (!(await types().first().isChecked().catch(() => true))) await types().first().check({force: true});
            fact('cond-dois-on-save', await save(en()));
            // payments
            await as(page, U.cm, st.C);
            await go(page, cUrl(st.C, '/management/settings/distribution'));
            const payTab = await page.locator('[id="payments-button"]').count();
            fact('cond-payments-tab', payTab);
            if (payTab) {
                const pay = async (tick) => {
                    await as(page, U.cm, st.C);
                    await go(page, cUrl(st.C, '/management/settings/distribution'));
                    await page.locator('[id="payments-button"]').first().click(); await idle(page); await sleep(600);
                    const b = page.locator('input[name="paymentsEnabled"]').first();
                    if (tick) await b.check({force: true}); else await b.uncheck({force: true});
                    return save(b);
                };
                fact('cond-payments-on', await pay(true));
                await readAll('3-payments-on');
                fact('cond-payments-off', await pay(false));
                await readAll('4-payments-off');
            }
        });

        await phase('press', async () => {
            // payments on [OJS] first, so that "Payments" and "Institutions" stand in the menu; off again at the end
            const pay = async (tick) => {
                await as(page, U.cm, st.C);
                await go(page, cUrl(st.C, '/management/settings/distribution'));
                await page.locator('[id="payments-button"]').first().click(); await idle(page); await sleep(600);
                const b = page.locator('input[name="paymentsEnabled"]').first();
                if (tick) await b.check({force: true}); else await b.uncheck({force: true});
                await sleep(400);
                if (tick) {
                    await page.locator('select[name="currency"]').first().selectOption({label: 'US Dollar'}).catch(() => {});
                    await page.locator('select[name="paymentPluginName"]').first().selectOption({label: 'Manual Fee Payment'}).catch(() => {});
                    await sleep(700);
                    const instr = page.locator('textarea[name*="manualInstructions"], input[name*="manualInstructions"]').first();
                    if (await instr.count()) await instr.fill('K4 manual payment instructions').catch(() => {});
                }
                return save(b);
            };
            if (isOjs) fact('press-payments-on', await pay(true));
            const who = [['manager', U.cm], ['sectionEditor', U.cs], ['managerNoSettings', U.cpe], ['subscriptionManager', U.csm], ['reader', U.crd], ['reviewer', U.crv]].filter(([, u]) => u);
            for (const [lvl, u] of who) {
                await as(page, u, st.C);
                await go(page, cUrl(st.C, '/user/profile'));
                const nav = await sideNav(page);
                const steps = [];
                for (const p of nav || []) {
                    if (!p.items.length) steps.push([p.label, null]);
                    else if (/Dashboard|Assignments|My Submissions/.test(p.label)) { for (const i of [p.items[0], p.items[1], p.items[p.items.length - 1]].filter(Boolean)) steps.push([p.label, i.label]); }
                    else for (const i of p.items) steps.push([p.label, i.label]);
                }
                const out = [];
                for (const [pl, il] of steps) {
                    await go(page, cUrl(st.C, '/user/profile'));
                    const head = page.locator(`nav#app-nav [data-pc-section="header"][aria-label="${pl}"]`).first();
                    const r = {entry: il ? `${pl} › ${il}` : pl};
                    try {
                        const was = rel(page.url());
                        await head.click({timeout: 8000});
                        if (il) { await sleep(600); r.opened = await head.getAttribute('aria-expanded'); await page.locator(`nav#app-nav [role="treeitem"][aria-label="${il}"]`).filter({visible: true}).first().click({timeout: 8000}); }
                        await page.waitForFunction((w) => location.pathname + location.search + location.hash !== w, was, {timeout: 15000}).catch(() => { r.stayed = true; });
                        await page.waitForLoadState('load').catch(() => {}); await idle(page); await sleep(200);
                    } catch (e) { r.error = flat(e.message, 200); }
                    const n2 = await sideNav(page);
                    Object.assign(r, {url: rel(page.url()), title: await page.title(), marked: marked(n2), dialog: flat(await page.locator('[role="dialog"]:visible').first().innerText({timeout: 500}).catch(() => ''), 160) || undefined, denied: /does not have access to this operation/.test(await page.locator('body').innerText().catch(() => '')) || undefined});
                    await snap(page, `press-${lvl}-${out.length + 1}`, {r, nav: n2}, false);
                    out.push(r);
                }
                fact(`press-${lvl}`, out);
            }
            if (isOjs) fact('press-payments-off', await pay(false));
        });

        // ── leave: td18, the notice area while an editorial page is left ─────────────
        await phase('leave', async () => {
            await as(page, U.m, st.A);
            const cdp = await context.newCDPSession(page);
            const runs = [];
            for (const [k, fromPath, press] of [
                ['workflow-closed-side', `/dashboard/editorial?workflowSubmissionId=${st.sub}`, 'side'],
                ['workflow-closed-title', `/dashboard/editorial?workflowSubmissionId=${st.sub}`, 'title'],
                ['workflow-open-address', `/dashboard/editorial?workflowSubmissionId=${st.sub}`, 'address'],
                ['settings-side', '/management/settings/website', 'side'],
            ]) {
                await go(page, cUrl(st.A, fromPath));
                await sleep(1500); await idle(page);
                if (/workflow-closed/.test(k)) {
                    // the workflow window covers the side menu and header: close it first, as a person must
                    const wf = page.getByRole('dialog').first();
                    await wf.getByRole('button', {name: 'Close', exact: true}).first().click({timeout: 8000}).catch((e) => fact(`leave-${k}-close-error`, String(e).slice(0, 160)));
                    await sleep(800);
                }
                await snap(page, `leave-${k}-before`, {}, false);
                await cdp.send('Emulation.setCPUThrottlingRate', {rate: 6}).catch(() => {});
                const samples = [];
                let stop = false;
                const poll = (async () => {
                    const t0 = Date.now();
                    let i = 0;
                    while (!stop && Date.now() - t0 < 6000) {
                        const s = await page.evaluate(() => {
                            const n = document.querySelector('.app__notifications');
                            const app = document.getElementById('app');
                            const vis = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
                            const body = document.body ? document.body.innerText : '';
                            return {url: location.pathname + location.search, ready: document.readyState, notice: n ? n.textContent.replace(/\s+/g, ' ').trim().slice(0, 80) : null, noticeVisible: vis(n), appVisible: vis(app), rawInBodyText: body.includes('{{')};
                        }).catch((e) => ({err: String(e).slice(0, 60)}));
                        s.t = Date.now() - t0;
                        if (i % 3 === 0) {
                            const buf = await page.screenshot({clip: {x: 700, y: 0, width: 580, height: 200}, timeout: 2000}).catch(() => null);
                            if (buf && s.notice && s.notice.includes('{{')) { fs.writeFileSync(outFile(`leave-${k}-${i}.png`), buf); s.shot = `leave-${k}-${i}`; }
                        }
                        samples.push(s);
                        i++;
                        await sleep(50);
                    }
                })();
                if (press === 'side') {
                    // the side menu entry "Tools" (a manager's), pressed as a person would
                    const tools = page.locator('nav#app-nav').getByRole('button', {name: 'Tools'}).first();
                    const toolsLink = page.locator('nav#app-nav a').filter({hasText: /^\s*Tools\s*$/}).first();
                    await (await tools.count() ? tools : toolsLink).click({timeout: 8000}).catch((e) => samples.push({clickError: String(e).slice(0, 160)}));
                } else if (press === 'address') {
                    // an address typed while the workflow window is open
                    await page.goto(cUrl(st.A, '/management/tools'), {waitUntil: 'commit'}).catch((e) => samples.push({clickError: String(e).slice(0, 160)}));
                } else {
                    await page.locator('header.app__header a.app__contextTitle').click({timeout: 8000}).catch((e) => samples.push({clickError: String(e).slice(0, 160)}));
                }
                await page.waitForLoadState('load').catch(() => {});
                await sleep(1500);
                stop = true;
                await poll;
                await cdp.send('Emulation.setCPUThrottlingRate', {rate: 1}).catch(() => {});
                const raw = samples.filter((s) => s.notice && s.notice.includes('{{'));
                runs.push({k, landed: rel(page.url()), samples: samples.length, rawSamples: raw.length, rawVisible: raw.filter((s) => s.noticeVisible && s.appVisible).length, firstRaw: raw[0] || null, clickError: (samples.find((s) => s.clickError) || {}).clickError || null, shots: raw.filter((s) => s.shot).map((s) => s.shot).slice(0, 5)});
                record(`leave-${k}-samples`, samples);
                fact(`leave-${k}`, runs[runs.length - 1]);
            }
        });

        // ── leave2: td18 from inside the arriving page: an observer from document start
        //    logs the notice area's text and whether it can be seen, until the app mounts ──
        await phase('leave2', async () => {
            await as(page, U.m, st.A);
            await context.addInitScript(() => {
                const log = [];
                const t0 = performance.now();
                const read = (why) => {
                    const n = document.querySelector('.app__notifications');
                    const app = document.getElementById('app');
                    if (!n) return;
                    const cs = app ? getComputedStyle(app) : null;
                    const r = n.getBoundingClientRect();
                    log.push({why, t: Math.round(performance.now() - t0), text: n.textContent.replace(/\s+/g, ' ').trim().slice(0, 60), appDisplay: cs ? cs.display : null, cloak: app ? app.hasAttribute('v-cloak') : null, w: Math.round(r.width), h: Math.round(r.height)});
                    try { sessionStorage.setItem('k4log:' + location.pathname, JSON.stringify(log.slice(0, 40))); } catch (e) { /* ignore */ }
                };
                new MutationObserver(() => read('mutation')).observe(document, {childList: true, subtree: true, attributes: true, attributeFilter: ['v-cloak']});
                document.addEventListener('DOMContentLoaded', () => read('dcl'));
                window.addEventListener('load', () => read('load'));
            });
            const out = {};
            for (const [k, target] of [['to-tools', '/management/tools'], ['to-dashboard', '/dashboard/editorial'], ['to-settings', '/management/settings/website']]) {
                await go(page, cUrl(st.A, `/dashboard/editorial?workflowSubmissionId=${st.sub}`));
                await sleep(1000);
                await page.goto(cUrl(st.A, target)).catch(() => {});
                await idle(page).catch(() => {});
                const log = await page.evaluate(() => { const o = {}; for (let i = 0; i < sessionStorage.length; i++) { const key = sessionStorage.key(i); if (key.startsWith('k4log:')) o[key] = JSON.parse(sessionStorage.getItem(key)); } return o; });
                const entries = Object.values(log).flat();
                out[k] = {n: entries.length, raw: entries.filter((e) => e.text.includes('{{')).map((e) => `${e.why}@${e.t} display=${e.appDisplay} cloak=${e.cloak} ${e.w}x${e.h}`).slice(0, 6), lastText: entries.length ? entries[entries.length - 1].text : null};
                await page.evaluate(() => sessionStorage.clear());
            }
            fact('leave2', out);
        });

        // ── extra: the site header in French, the switcher from Administration, hosted
        //    journals vs the list, highlights, the DOIs tab re-ticked, the site's "Add Menu" ──
        await phase('extra', async () => {
            await as(page, 'admin');
            await go(page, app.url('/index.php/index/fr_CA/admin'));
            const hfr = await edHeader(page);
            await snap(page, 'ex-site-french', {header: hfr}, false);
            fact('ex-site-french', {url: rel(page.url()), title: hfr && hfr.title, help: hfr && hfr.help && hfr.help.sr, switcher: hfr && hfr.switcher});
            await go(page, app.url('/index.php/index/en/admin/contexts'));
            await sleep(1000);
            const hosted = await page.locator('main').innerText().catch(() => '');
            const m = hosted.match(/of (\d+)/g);
            const sw = await openSwitcher(page);
            const aName = `U35 K4 A ${st.t}`;
            const target = page.locator('header.app__header .app__contexts a').filter({hasText: aName}).first();
            const href = await target.getAttribute('href').catch(() => null);
            await target.click().catch(() => {});
            await page.waitForLoadState('load').catch(() => {}); await idle(page);
            fact('ex-switcher-from-admin', {hostedCounts: m, listed: sw.entries.length, href: rel(href), to: rel(page.url())});
            // the site's "Add Menu" (K1-4, read only: the page is reloaded after)
            const errs = [];
            const onC = (msg) => { if (msg.type() === 'error') errs.push(msg.text().slice(0, 160)); };
            page.on('console', onC);
            await go(page, app.url('/index.php/index/en/admin/settings'));
            await page.locator('#setup-button').first().click().catch(() => {}); await idle(page); await sleep(400);
            await page.locator('#nav-button').click().catch(() => {}); await idle(page); await sleep(800);
            await page.getByRole('link', {name: 'Add Menu', exact: true}).first().click().catch(() => {});
            await sleep(2500);
            const opened = await page.locator('#navigationMenuForm:visible').count();
            await snap(page, 'ex-site-add-menu', {opened, errs}, true);
            page.off('console', onC);
            fact('ex-site-add-menu', {opened, errs});
            await go(page, app.url('/index.php/index/en/admin'));
            // highlights as the scratch manager
            await as(page, U.cm, st.C);
            const hl = {};
            for (const [k, p] of [['tools', '/management/tools'], ['stats', '/stats/publications/publications'], ['website', '/management/settings/website'], ['access', '/management/settings/access'], ['announcements', '/management/settings/announcements'], ['submission', '/submission'], ['dashboard', '/dashboard/editorial'], ['profile', '/user/profile']]) {
                await go(page, cUrl(st.C, p));
                hl[k] = navLine(await sideNav(page)).filter((l) => /\*|\(open\)/.test(l));
            }
            await snap(page, 'ex-highlight-profile', {}, false);
            fact('ex-highlights', hl);
            // the DOIs tab: the box ticked again with no prefix
            await go(page, cUrl(st.C, '/management/settings/distribution'));
            await page.locator('[id="dois-button"]').first().click().catch(() => {}); await idle(page); await sleep(600);
            const on0 = await page.locator('input[name="enableDois"]').first().isChecked().catch(() => null);
            if (!on0) {
                await page.locator('input[name="enableDois"]').first().check({force: true}).catch(() => {}); await sleep(500);
                const form = page.locator('form').filter({has: page.locator('input[name="enableDois"]')}).first();
                const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
                await form.getByRole('button', {name: 'Save', exact: true}).click().catch(() => {});
                const r = await w; await sleep(1500);
                const errors = await page.locator('.pkpFieldError, .pkpFormPage__errors, [role="alert"]').allInnerTexts().catch(() => []);
                const statuses = await page.locator('[role="status"]').allInnerTexts().catch(() => []);
                await snap(page, 'ex-dois-retick', {errors}, true);
                fact('ex-dois-retick', {status: r ? r.status() : null, errors: errors.map((e) => flat(e, 200)), statuses: statuses.map((e) => flat(e, 80)).filter(Boolean)});
            } else {
                fact('ex-dois-retick', {already: true});
            }
        });

        // ── begin: the wizard's steps, once a Reader has pressed "Begin Submission" (Rule 30's highlight) ──
        await phase('begin', async () => {
            const o = {};
            await as(page, U.rd, st.A);
            await go(page, cUrl(st.A, '/user/profile')); o.before = full(await sideNav(page));
            await go(page, cUrl(st.A, '/submission'));
            o.start = full(await sideNav(page));
            await page.waitForFunction(() => window.tinymce && window.tinymce.get('startSubmission-title-control') && window.tinymce.get('startSubmission-title-control').initialized, null, {timeout: T});
            await page.frameLocator('#startSubmission-title-control_ifr').locator('body').fill(`K4 begun ${st.t}`);
            for (const g of await page.locator('form fieldset').filter({has: page.locator('input[type="radio"]')}).all()) if (!(await g.locator('input:checked').count())) await g.locator('input[type="radio"]').first().check({force: true});
            for (const c of await page.locator('form input[type="checkbox"]').all()) await c.check({force: true});
            await snap(page, 'begin-form', {}, false);
            await page.getByRole('button', {name: 'Begin Submission', exact: true}).click();
            await page.waitForURL(/[?&]id=\d+/, {timeout: 30000}); await idle(page); await sleep(800);
            o.url = rel(page.url());
            o.step = full(await sideNav(page));
            await snap(page, 'begin-step', {o}, true);
            await go(page, cUrl(st.A, '/user/profile')); o.after = full(await sideNav(page));
            fact('begin', o);
        });

        // ── admrev: A22's script error, by what the list behind the window holds ──────────────
        await phase('admrev', async () => {
            const o = {};
            const errs = [];
            const onC = (m) => { if (m.type() === 'error') errs.push(flat(m.text(), 200)); };
            const onP = (e) => errs.push(`pageerror ${flat(e.message, 200)}`);
            page.on('console', onC); page.on('pageerror', onP);
            const read = async (k) => {
                await as(page, 'admin'); await page.goto('about:blank'); errs.length = 0;
                await go(page, cUrl(st.A2, '/dashboard/editorial')); await sleep(1500);
                for (let i = 0; i < 6 && await page.getByRole('button', {name: 'OK', exact: true}).count(); i++) { await page.getByRole('button', {name: 'OK', exact: true}).last().click().catch(() => {}); await sleep(500); }
                const te = errs.filter((x) => /TypeError|pageerror/.test(x));
                o[k] = {heading: flat(await page.locator('main h1').first().innerText().catch(() => ''), 60), rows: (await page.locator('main tbody tr').allInnerTexts()).map((x) => flat(x, 170)), typeErrors: te.length, first: te[0] || null};
                await snap(page, `admrev-${k}`, {o: o[k]}, true);
            };
            await read('1-submitted');
            if (!isOps) {
                await app.api.createSubmission({tag: `${st.t}rv${Date.now() % 1000}`, context: st.A2, submitter: U.two, title: `K4 A2 in review ${st.t}`, decisions: ['sendExternalReview'], participants: [{username: U.m2, role: 'manager'}], reviewRounds: [{...(isOmp ? {stage: 'external'} : {}), reviewers: []}]});
                await read('2-in-review');
                await app.api.createSubmission({tag: `${st.t}rw${Date.now() % 1000}`, context: st.A2, submitter: U.two, title: `K4 A2 with a reviewer ${st.t}`, decisions: ['sendExternalReview'], participants: [{username: U.m2, role: 'manager'}], reviewRounds: [{...(isOmp ? {stage: 'external'} : {}), reviewers: [{username: U.crv, status: 'accepted'}]}]});
                await read('2b-with-reviewer');
            }
            await app.api.createSubmission({tag: `${st.t}pb${Date.now() % 1000}`, context: st.A2, submitter: U.two, title: `K4 A2 published ${st.t}`, published: true});
            await read('3-published');
            page.off('console', onC); page.off('pageerror', onP);
            // the control: the journal's own manager reads the same rows
            await as(page, U.m2, st.A2); await go(page, cUrl(st.A2, '/dashboard/editorial?currentViewId=active')); await sleep(1000);
            o.manager = (await page.locator('main tbody tr').allInnerTexts()).map((x) => flat(x, 170));
            await snap(page, 'admrev-manager', {}, true);
            fact('admrev', o);
        });

        // ── lastrole: A22, "the manager role can only be removed while the administrator holds another role" ──
        await phase('lastrole', async () => {
            const o = {};
            await as(page, 'admin', st.T2);
            await go(page, cUrl(st.T2, '/management/settings/access')); await sleep(800);
            const row = page.locator('tr').filter({hasText: 'admin@mail.test'}).first(); await row.waitFor({timeout: T});
            o.row = flat(await row.innerText(), 200);
            await row.locator('button').last().click(); await sleep(500);
            o.actions = (await page.getByRole('menuitem').allInnerTexts()).map((x) => x.trim());
            await page.getByRole('menuitem', {name: /^Edit$/}).first().click();
            await page.waitForURL(/management\/settings\/user\/\d+/, {timeout: 30000}); await idle(page); await sleep(800);
            o.roleRows = (await page.locator('main tbody tr').allInnerTexts()).map((x) => flat(x, 160));
            const b = page.getByRole('button', {name: /Remove Role/i});
            o.removeButtons = await b.count(); o.enabled = o.removeButtons ? await b.first().isEnabled() : null;
            await snap(page, 'lastrole-edit', {o}, true);
            if (o.enabled) {
                await b.first().click(); await sleep(800);
                const d = page.locator('[role="dialog"]:visible').last();
                o.window = flat(await d.innerText({timeout: 3000}).catch(() => ''), 400);
                await snap(page, 'lastrole-window', {o}, true);
                const c = d.getByRole('button', {name: /^Remove Role$/i});
                if (await c.count()) {
                    const w = page.waitForResponse((r) => r.request().method() !== 'GET' && /\/api\/v1\//.test(r.url()), {timeout: 15000}).catch(() => null);
                    await c.click(); const r = await w; await idle(page); await sleep(1000);
                    o.answer = r ? {status: r.status(), body: flat(await r.text().catch(() => ''), 300)} : 'no response';
                    o.afterText = flat(await page.locator('[role="dialog"]:visible').last().innerText({timeout: 1000}).catch(() => ''), 300);
                    await snap(page, 'lastrole-after', {o}, true);
                }
                await go(page, cUrl(st.T2, '/management/settings/access')); await sleep(800);
                o.rowAfter = flat(await page.locator('tr').filter({hasText: 'admin@mail.test'}).first().innerText({timeout: 8000}).catch(() => ''), 200);
            }
            fact('lastrole', o);
        });

        // ── pages: Rules 27 and 30 on the editorial screens no side-menu entry opens ─────────────
        await phase('pages', async () => {
            const o = {};
            const read = async (k) => {
                const h = await edHeader(page); const nav = await sideNav(page);
                await snap(page, `pages-${k}`, {header: h, nav}, true);
                o[k] = {url: rel(page.url()), h1: flat(await page.locator('main h1').first().innerText({timeout: 3000}).catch(() => ''), 80), bar: h && {bg: h.bg, order: h.order, help: h.help && h.help.sr, tasks: !!h.tasks, initials: !!h.initials}, marked: marked(nav), entries: Array.isArray(nav) ? nav.map((p) => p.label) : nav};
            };
            await as(page, U.m, st.A);
            await go(page, cUrl(st.A, '/management/settings/access')); await sleep(800);
            const row = page.locator('tr').filter({hasText: 'K4Author'}).first(); await row.waitFor({timeout: T});
            await row.locator('button').last().click(); await sleep(400);
            await page.getByRole('menuitem', {name: 'Edit', exact: true}).first().click();
            await page.waitForURL(/settings\/user\/\d+/, {timeout: 30000}); await idle(page); await sleep(500);
            await read('user-edit');
            await go(page, cUrl(st.A, '/management/settings/access')); await sleep(800);
            await page.getByRole('button', {name: 'Invite to a role', exact: true}).first().click();
            await page.waitForURL(/invitation/, {timeout: 30000}).catch(() => {}); await idle(page); await sleep(500);
            await read('invite');
            // a decision page, opened from the workflow and left without recording
            await go(page, cUrl(st.A, `/dashboard/editorial?workflowSubmissionId=${st.sub}`)); await sleep(1500);
            await page.getByRole('button', {name: 'Decline Submission', exact: true}).first().click();
            await page.waitForURL(/decision\/record/, {timeout: 30000}).catch(() => {}); await idle(page); await sleep(500);
            await read('decision');
            if (!isOps) {
                if (!st.rev) {
                    const r = await app.api.createSubmission({tag: `${st.t}r1`, context: st.A, submitter: U.au, title: `K4 in review ${st.t}`, reviewRounds: [{reviewers: [{username: U.rv}]}]});
                    st.rev = r.submissionId || r.id; fs.writeFileSync(stateFile(app), JSON.stringify(st, null, 1));
                }
                await as(page, U.rv, st.A);
                await go(page, cUrl(st.A, `/reviewer/submission/${st.rev}`)); await sleep(800);
                await read('reviewer');
            }
            fact('pages', o);
        });

        // ── unsaved: a Settings tab left with an unsaved change ───────────────────────
        await phase('unsaved', async () => {
            await as(page, U.m, st.A);
            const out = {};
            // 1: Settings › Journal › Masthead: change the name, then press the side menu's "Website"
            await go(page, cUrl(st.A, '/management/settings/context'));
            await sleep(800);
            const name = page.locator('input[name="name-en"], input[id*="name-control-en"]').first();
            out.nameBox = await name.count();
            await name.fill(`U35 K4 A ${st.t} CHANGED`).catch(() => {});
            dialogs.length = 0;
            await page.locator('nav#app-nav a').filter({hasText: /^\s*Website\s*$/}).first().click({timeout: 8000}).catch(async () => {
                await page.locator('nav#app-nav').getByRole('button', {name: 'Settings'}).first().click().catch(() => {});
                await sleep(400);
                await page.locator('nav#app-nav a').filter({hasText: /^\s*Website\s*$/}).first().click().catch(() => {});
            });
            await page.waitForLoadState('load').catch(() => {}); await sleep(1200);
            out.sideLeave = {url: rel(page.url()), dialogs: dialogs.slice()};
            await snap(page, 'unsaved-after-side', {}, false);
            // did the change stick? (it must not)
            await go(page, cUrl(st.A, ''));
            out.publicName = await page.locator('.pkp_site_name a').innerText().catch(() => null);
            // 2: Settings › Website › Setup › Information changed, then another tab, then the header's name
            await go(page, cUrl(st.A, '/management/settings/website'));
            await page.locator('#setup-button').first().click().catch(() => {}); await idle(page); await sleep(500);
            const info = page.getByRole('tab', {name: 'Information', exact: true}).filter({visible: true}).first();
            await info.click().catch(() => {}); await idle(page); await sleep(800);
            await page.waitForFunction(() => window.tinymce && window.tinymce.get().some((e) => /readerInformation/.test(e.id) && e.initialized), null, {timeout: 15000}).catch(() => {});
            out.editors = await page.evaluate(() => (window.tinymce ? window.tinymce.get().map((e) => e.id) : null)).catch(() => null);
            const fid = await page.evaluate(() => (window.tinymce ? window.tinymce.get().map((e) => e.id).find((i) => /readerInformation/.test(i) && /-en$/.test(i)) : null)).catch(() => null);
            if (fid) {
                await page.frameLocator(`[id="${fid}_ifr"]`).locator('body').click().catch(() => {});
                await page.keyboard.type(' K4 unsaved');
            }
            out.infoEditor = fid;
            dialogs.length = 0;
            await page.getByRole('tab', {name: 'Navigation', exact: true}).filter({visible: true}).first().click().catch(() => {});
            await sleep(800);
            out.tabSwitch = {dialogs: dialogs.slice(), url: rel(page.url())};
            await snap(page, 'unsaved-tab-switch', {}, false);
            dialogs.length = 0;
            await page.locator('header.app__header a.app__contextTitle').click().catch(() => {});
            await page.waitForLoadState('load').catch(() => {}); await sleep(1200);
            out.titleLeave = {url: rel(page.url()), dialogs: dialogs.slice()};
            // 3: the Navigation tab: "Add item" opened and closed, then the page left
            await go(page, cUrl(st.A, '/management/settings/website#setup/navigationMenus'));
            await page.locator('table[id^="component-grid-navigationmenus-navigationmenuitemsgrid-"]').first().waitFor({timeout: T}).catch(() => {});
            await idle(page);
            dialogs.length = 0;
            await go(page, cUrl(st.A, '/dashboard/editorial'));
            out.navTabUntouched = dialogs.slice();
            for (const closeHow of ['close', 'open']) {
                await go(page, cUrl(st.A, '/management/settings/website#setup/navigationMenus'));
                await page.locator('table[id^="component-grid-navigationmenus-navigationmenuitemsgrid-"]').first().waitFor({timeout: T}).catch(() => {});
                await idle(page);
                await page.getByRole('link', {name: 'Add item', exact: true}).click().catch(() => {});
                await page.locator('form#navigationMenuItemsForm select[name="menuItemType"]').waitFor({timeout: T}).catch(() => {});
                await idle(page); await sleep(500);
                if (closeHow === 'close') {
                    await page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'Close', exact: true}).last().click().catch(() => {});
                    await sleep(800);
                }
                dialogs.length = 0;
                await go(page, cUrl(st.A, '/dashboard/editorial'));
                out[`itemWindow-${closeHow}`] = dialogs.slice();
            }
            // the same for the Vue menu window opened and closed
            await go(page, cUrl(st.A, '/management/settings/website#setup/navigationMenus'));
            await page.locator('table[id^="component-grid-navigationmenus-navigationmenusgrid-"]:visible').first().getByRole('link', {name: 'Primary Navigation Menu', exact: true}).first().click().catch(() => {});
            await page.locator('#navigationMenuForm:visible').first().waitFor({timeout: T}).catch(() => {});
            await sleep(600);
            await page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {});
            await sleep(800);
            dialogs.length = 0;
            await go(page, cUrl(st.A, '/dashboard/editorial'));
            out.menuWindowClosed = dialogs.slice();
            fact('unsaved', out);
        });

        // ── closed: a journal closed to signed-out visitors (Actors row 3) ───────────
        await phase('closed', async () => {
            await as(page, U.cm, st.C);
            await go(page, cUrl(st.C, '/management/settings/access'));
            await sleep(800);
            await page.getByRole('tab', {name: 'Site Access Options', exact: true}).click().catch(() => {}); await idle(page); await sleep(500);
            const box = page.locator('input[name="restrictSiteAccess"]').first();
            const lbl = await box.evaluate((e) => (e.closest('label') || e.parentElement).innerText.trim()).catch(() => null);
            await box.check({force: true}).catch(() => {});
            const form = page.locator('form').filter({has: box}).first();
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
            await form.getByRole('button', {name: 'Save', exact: true}).click().catch(() => {});
            const r = await w;
            await snap(page, 'closed-access-saved', {lbl}, false);
            await signOut(page).catch(() => {});
            const out = {lbl, save: r ? r.status() : null};
            for (const [k, p] of [['home', ''], ['about', '/about'], ['search', '/search']]) {
                await go(page, cUrl(st.C, p));
                out[k] = {url: rel(page.url()), primary: await page.locator('#navigationPrimary > li > a').allInnerTexts().catch(() => []), user: await publicUser(page), footer: await page.locator('.pkp_brand_footer, .pkp_footer_content').count(), crumbs: flat(await page.locator('.cmp_breadcrumbs').innerText().catch(() => null), 100)};
                await snap(page, `closed-signedout-${k}`, {}, k === 'home');
            }
            fact('closed', out);
            // registration closed too: "Register" leaves the user menu (Actors row 4)
            await as(page, U.cm, st.C);
            await go(page, cUrl(st.C, '/management/settings/access'));
            await sleep(800);
            await page.getByRole('tab', {name: 'Site Access Options', exact: true}).click().catch(() => {}); await idle(page); await sleep(500);
            await page.locator('input[name="restrictSiteAccess"]').first().uncheck({force: true}).catch(() => {});
            await page.locator('input[name="disableUserReg"][value="true"]').first().check({force: true}).catch(() => {});
            const w2 = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
            await page.locator('form').filter({has: page.locator('input[name="disableUserReg"]')}).first().getByRole('button', {name: 'Save', exact: true}).click().catch(() => {});
            const r2 = await w2;
            await signOut(page).catch(() => {});
            await go(page, cUrl(st.C, ''));
            fact('closed-registration', {save: r2 ? r2.status() : null, url: rel(page.url()), user: await publicUser(page)});
            await snap(page, 'closed-registration-home', {}, false);
            await as(page, U.cm, st.C);
            await go(page, cUrl(st.C, '/management/settings/access'));
            await sleep(800);
            await page.getByRole('tab', {name: 'Site Access Options', exact: true}).click().catch(() => {}); await idle(page); await sleep(500);
            await page.locator('input[name="disableUserReg"][value="false"]').first().check({force: true}).catch(() => {});
            await page.locator('form').filter({has: page.locator('input[name="disableUserReg"]')}).first().getByRole('button', {name: 'Save', exact: true}).click().catch(() => {});
            await sleep(1500);
            // put it back
            await as(page, U.cm, st.C);
            await go(page, cUrl(st.C, '/management/settings/access'));
            await sleep(800);
            await page.getByRole('tab', {name: 'Site Access Options', exact: true}).click().catch(() => {}); await idle(page); await sleep(500);
            await page.locator('input[name="restrictSiteAccess"]').first().uncheck({force: true}).catch(() => {});
            await page.locator('form').filter({has: page.locator('input[name="restrictSiteAccess"]')}).first().getByRole('button', {name: 'Save', exact: true}).click().catch(() => {});
            await sleep(1500);
        });
    } finally {
        if (dialogs.length) fact('dialogs-' + PHASES.join('+'), dialogs);
        await close();
    }
});
