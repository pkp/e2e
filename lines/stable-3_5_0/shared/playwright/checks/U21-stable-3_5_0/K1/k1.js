// U21 "Submission wizard" on stable-3_5_0, claim check chunk K1: the ways in, "Make a Submission", "Not Allowed",
// "Begin Submission" (Purpose, Actors & permissions, Fields & validation, Rules 1-5a, the first settings; register
// A1, A3, A9, A14, A21, A23, A25, A29, OMP1, OPS2, OPS7, OPS12, retired A11 and OMP3; to-drive notes v4, v5, v7), on
// OJS, OMP and OPS. No assertions: every screen is saved with screen() as <name>-<run>-<app>.json and what a phase
// read is in k1-facts-<run>-<app>.json. Needs lib.js beside it and ../../U08-stable-3_5_0/K4/lib.js.
//
// Re-run, all phases twice (PROBE_RUN=s1, then s2; each run seeds its own contexts, tag prefix u21v5k1, kept in
// k1-state-<run>-<app>.json, RESEED=1 makes new ones; PHASES=a,b narrows; `seed` comes first):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U21-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 PHASES=<a,b> \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U21-stable-3_5_0/K1/k1.js
// The chunk also rests on four of main's scripts, run on the version's fleet the same way (PROBE_AGENT=ccK1 too):
//   shared/playwright/checks/U21/I21/i21.js     PHASES=gate,nav            the gates with the author roles closed
//   shared/playwright/checks/U21/I27F/i27f.js   PHASES=control,start,closed,one   the refused "Begin Submission"
//   shared/playwright/checks/U21/I05/i05.js                                the start form by window width
//   shared/playwright/checks/U21/I1222/rule5.js (OMP, OPS; OJS stops at the upload, after what is read here)
// Phases:
//   seed     A: one account per role and the two-role accounts; C: closed on screen; G: the author roles closed to
//            self-registration; S (OJS OPS): every section closed to authors; E: the Author role edited; R: `admin`
//            left with Reader alone; N: two submission languages, guidance emptied on screen
//   menu     v4: the side menu per account (group, place of the entry), the entry pressed, the account's roles after
//   leave    the start form left with a title typed; an empty form sent
//   begin    each role begins: role on the draft, contributors, "Contributors" step, the button meanwhile; v7
//   submitas Rule 4a, A14, A21, OMP3: offers, order over three visits, before and after a role option is saved
//   order    Rule 4a, A21: the two roles given in one order and in the other; whether the editorial role's row has
//            an "Edit"; the order after each of the two roles is saved (its own context, seeded in the phase)
//   refuse   Rule 5a, OPS12: the picked section closed / restricted on screen while the form is open (OJS OPS)
//   a29      the entry pressed on the open wizard, author and manager, two steps; then from a list
//   omp1     OMP1: both types, "Change", "For the Editors", "Review"
//   open     who opens a draft; Cancel shown to whom; the closing screens; signed out
//   cancel   Actors row 4: the author, the manager-level roles and the administrator each cancel a draft
//   assigned a manager assigns the section editor on screen, who then fills, saves and submits
//   closed   Rule 2, A1, A3: per role, the stale form pressed, a draft finished; opened again
//   gates    Rule 3: the author roles closed to self-registration, every other role; begin where admitted
//   sections Rule 3: every section closed to authors, every role (OJS OPS)
//   role3a   Rule 3a, A9, A23: who becomes what before and after the Author role is saved (OJS OMP)
//   ops2     v5, OPS2: roles before the visit, after it, after "Begin Submission"
//   admin9   A9: `admin`, left with Reader alone by `ops2`, begins (a further read of ops2's last account)
//   copyright the Copyright field on Review, with a notice and without (its own two contexts)
//   site     the reader block, old wizard addresses, "Submissions" page
//   config   the settings that shape the form, Details and Review
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signOut, loc, note, idle, tag, outFile} = require('../../../probe');
const make = require('./lib');

const ALL = ['seed', 'menu', 'leave', 'begin', 'submitas', 'order', 'refuse', 'a29', 'omp1', 'open', 'cancel', 'assigned', 'closed', 'gates', 'sections', 'role3a', 'ops2', 'admin9', 'copyright', 'site', 'config'];
const PHASES = (process.env.PHASES || ALL.join(',')).split(',');
const ROOT = path.resolve(__dirname, '../../../../../../..');
const rootPage = (n) => require(path.join(ROOT, 'shared/playwright/pages', n));
const linePage = (n) => require(path.join(ROOT, 'lines/stable-3_5_0/shared/playwright/pages', n));

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const stateFile = outFile('k1-state.json'), factsFile = outFile('k1-facts.json');
    const facts = fs.existsSync(factsFile) ? JSON.parse(fs.readFileSync(factsFile, 'utf8')) : {};
    const fact = (k, v) => {
        facts[k] = v;
        fs.writeFileSync(factsFile, JSON.stringify(facts, null, 1));
        console.log(`[${app.name}] ${k} ${JSON.stringify(v).slice(0, 700)}`);
    };
    let st = fs.existsSync(stateFile) && !process.env.RESEED ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : null;
    const save = () => fs.writeFileSync(stateFile, JSON.stringify(st, null, 1));

    const ub = await launch(app), mb = await launch(app);
    const U = make(app, ub.page);   // the account under test
    const M = make(app, mb.page);   // the manager beside it
    const {sleep, flat, rel} = U;
    const phase = async (n, fn) => {
        if (!PHASES.includes(n)) return;
        const t0 = Date.now();
        try { await fn(); } catch (e) {
            fact(`${n}-FAILED`, flat(String(e.stack || e), 900));
            await U.snap(`${n}-FAILED`).catch(() => {});
            await M.snap(`${n}-FAILED-manager`).catch(() => {});
        }
        console.log(`[${app.name}] phase ${n} ${Math.round((Date.now() - t0) / 1000)} s`);
    };
    const authorRoles = isOMP ? ['Author', 'Chapter Author'] : ['Author'];
    const roles = (ctx) => new (rootPage('RolesConfigurationPages.js').RolesTab)(M.page, ctx, {stages: []});
    /** As the manager: a role's window, `fn(win)`, "OK". */
    async function editRole(ctx, role, fn) {
        const tab = roles(ctx);
        await tab.goto();
        const win = await tab.openEdit(role);
        if (fn) await fn(win);
        return (await win.save()).status();
    }
    const selfReg = (ctx, role, on) => editRole(ctx, role, (w) => w.optionBox('Allow user self-registration').setChecked(on));
    const flipMasthead = (ctx, role) => editRole(ctx, role, async (w) => { const b = w.optionBox('Consider role in masthead list'); await b.setChecked(!(await b.isChecked())); });
    /** As the manager: the Users list's rows. */
    async function usersOnScreen(ctx, name) {
        await M.go(M.url(ctx, '/management/settings/access'));
        await M.page.locator('tr').filter({hasText: '@mail.test'}).first().waitFor({timeout: 20_000}).catch(() => {});
        await sleep(500);
        const rows = await M.page.locator('tr').filter({hasText: '@mail.test'}).evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
        await M.snap(name, {rows});
        return rows;
    }

    // ================================================================ seed
    if (!st) {
        const t = tag('u21v5k1');
        const P = (k) => `${t}${k}`;
        const u = (k, r, extra = {}) => ({username: P(k), roles: r, givenName: k.toUpperCase(), familyName: 'Kone', ...extra});
        const se = 'sectionEditor';
        const roster = () => [
            u('mg', ['manager']), u('se', [se]), u('au', ['author'], {affiliation: 'Kone University'}), u('an', ['author']), u('rd', ['reader']), u('eb', ['editorialBoardMember']),
            ...(isOPS ? [] : [u('ed', ['editor']), u('pe', ['productionEditor']), u('cp', ['copyeditor']), u('fd', ['funding']), u('rv', ['externalReviewer']), u('tr', ['translator']), u('rr', ['externalReviewer', 'reader']), u('ra', ['externalReviewer', 'author'])]),
            ...(isOJS ? [u('ge', ['guestEditor']), u('sm', ['subscriptionManager'])] : []),
            ...(isOMP ? [u('ca', ['chapterAuthor']), u('ve', ['volumeEditor']), u('ri', ['internalReviewer'])] : []),
        ];
        const sect = (abbrev, title, x = {}) => ({abbrev, title, ...(isOPS ? {path: title.toLowerCase().replace(/\W+/g, '')} : {}), ...x});
        const base = (k, users, x = {}) => ({tag: `${t}${k}`, context: {name: `U21 K1 ${k} ${t}`, acronym: `K1${k}`, contactName: 'K1 Contact', contactEmail: `${t}contact@mail.test`, ...(x.context || {})}, users,
            ...(isOMP ? {series: [{path: 'seriesone', title: 'Series One'}]} : {sections: x.sections || [sect('MAI', 'Main Section')]})});
        const known = (list) => list.map((x) => ({username: x.username, roles: x.roles}));
        const mk = async (b) => { const c = await app.api.createContext(b); return c.path || b.tag; };
        const A = roster().concat([u('su', ['author', se]), u('mu', ['author', 'manager']), u('m2', ['manager'])], isOPS ? [] : [u('eu', ['author', 'editor']), u('ue', ['editor', 'author'])]);
        st = {t, users: Object.fromEntries(A.map((x) => [x.username.slice(t.length), x.username]))};
        st.A = await mk(base('a', A, {sections: [sect('MAI', 'Main Section'), sect('ALP', 'Alpha', {policy: 'Alpha policy text.'}), sect('RES', 'Restricted'), sect('INA', 'Shut', {isInactive: true})].map((s) => (s.title === 'Restricted' ? {...s, editorRestricted: true} : s))}));
        const R = roster();
        st.C = await mk(base('c', known(R)));
        st.G = await mk(base('g', known(R)));
        st.gx = isOPS ? [] : ['ed', 'pe', 'cp', 'fd', 'ge'].filter((k) => st.users[k]);
        if (!isOMP) st.S = await mk(base('s', known(R), {sections: [sect('RES', 'Restricted', {editorRestricted: true}), sect('INA', 'Shut', {isInactive: true})]}));
        const readers = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'].map((k) => u(k, ['reader']));
        const eds = ['s1', 's2'].map((k) => u(k, [se]));
        st.E = await mk(base('e', [u('mg', ['manager']), ...known(isOPS ? [] : [u('fd', ['funding']), u('cp', ['copyeditor'])]), ...readers, ...eds].map((x) => (x.username === P('mg') ? {username: x.username, roles: x.roles} : x))));
        for (const x of [...readers, ...eds]) st.users[x.username.slice(t.length)] = x.username;
        st.R = await mk(base('r', [{username: P('mg'), roles: ['manager']}, {username: P('rd'), roles: ['reader']}, {username: P('se'), roles: [se]}, {username: P('eb'), roles: ['editorialBoardMember']}, {username: 'admin', roles: ['reader']}]));
        st.N = await mk(base('n', known(R), {context: {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}, sections: [sect('MAI', 'Main Section', {wordCount: 5}), sect('NOA', 'No Abstract', {abstractsNotRequired: true})]}));
        save();
        fact('seed', st);
    }
    const {users} = st;
    const keys = Object.keys(users);
    const inC = keys.filter((k) => !['su', 'mu', 'm2', 'eu', 'ue', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 's1', 's2'].includes(k));
    const inA = keys.filter((k) => !/^[rs]\d$/.test(k));
    /** The side menu's groups that hold an entry starting a submission, and its place. */
    const menuBrief = (nav) => (nav && nav.map ? nav.map((g) => ({group: g.label, open: g.open, last: g.items.length ? g.items[g.items.length - 1].label : null, start: [g.label, ...g.items.map((i) => i.label)].filter((x) => /New Submission|Make a Submission/i.test(x || ''))})).filter((g) => g.start.length || /Dashboard|My Submissions/.test(g.group || '')) : nav);
    const ENTRY = /^\s*(Start A New Submission|New Submission)\s*$/;
    async function pressEntry(P2) {
        const nav = P2.page.locator('nav#app-nav');
        const link = nav.locator('a').filter({hasText: ENTRY}).first();
        if (!(await link.count())) return {entry: 0};
        const o = {entry: await nav.locator('a').filter({hasText: ENTRY}).count(), text: flat(await link.evaluate((x) => x.textContent).catch(() => ''))};
        if (!(await link.isVisible())) {
            await nav.locator('[data-pc-section="panel"]').filter({has: P2.page.locator('a').filter({hasText: ENTRY})}).last().locator('[data-pc-section="header"]').first().click();
            o.groupOpened = await link.waitFor({state: 'visible', timeout: 5000}).then(() => true, () => false);
            await sleep(500);
        }
        const from = P2.page.url();
        await link.click();
        await P2.page.waitForURL((x) => x.href !== from, {timeout: 6000, waitUntil: 'commit'}).catch(() => {});
        await idle(P2.page).catch(() => {});
        Object.assign(o, {from: rel(from), to: rel(P2.page.url()), h1: await P2.h1(), begin: await P2.page.getByRole('button', {name: 'Begin Submission'}).count()});
        return o;
    }

    // ================================================================ menu (v4), open
    await phase('menu', async () => {
        for (const k of ['admin', ...inA]) {
            const who = k === 'admin' ? 'admin' : users[k];
            await U.as(who, st.A);
            const o = {landed: rel(U.page.url()), roles0: U.groupsOf(who, st.A)};
            const s = await U.snap(`menu-${k}-landing`, null, false);
            o.menu = menuBrief(s.nav);
            if (!s.nav || !s.nav.length) { await U.go(U.url(st.A, '/user/profile')); const s1 = await U.snap(`menu-${k}-profile`, null, false); o.dashboard = rel(U.page.url()); o.menu = menuBrief(s1.nav); }
            o.press = await pressEntry(U);
            const s2 = await U.snap(`menu-${k}-after-entry`, o.press, ['au', 'rd', 'mg', 'se'].includes(k));
            o.formSections = s2 && (await U.readForm()).fields.filter((f) => /^(Section|Submit As|Submission Type)/.test(f.label)).map((f) => ({label: f.label, options: f.options}));
            o.roles1 = U.groupsOf(who, st.A);
            fact(`menu-${k}`, o);
        }
        await loc(U.page, 'side menu: the entry that starts a submission', U.page.locator('nav#app-nav a').filter({hasText: ENTRY}));
    });

    // ================================================================ leave, and an empty form sent
    await phase('leave', async () => {
        await U.as(users.au, st.A);
        fact('start-au', await U.readStart(st.A, 'leave-au-start'));
        await U.page.getByRole('button', {name: 'Begin Submission'}).click();
        await sleep(1500);
        const empty = {form: await U.readForm(), url: rel(U.page.url())};
        const s = await U.snap('leave-empty-form-sent', empty);
        fact('empty-form', {...empty, notices: s.notices});
        await U.readStart(st.A, 'leave-au-start-2');
        if (!isOMP) {
            await U.page.getByRole('radio', {name: 'Alpha', exact: true}).check();
            await sleep(400);
            fact('policy-alpha', (await U.readForm()).fields.map((f) => `${f.label}: ${f.desc}`)); await U.snap('leave-section-policy');
            await U.page.getByRole('radio', {name: 'Main Section', exact: true}).check(); await sleep(400);
            fact('policy-main', (await U.readForm()).fields.map((f) => f.label));
        }
        await U.typeRich(U.TITLE, 'Left behind');
        const t0 = Date.now();
        const views = U.page.locator('nav#app-nav a').filter({hasText: /Active submissions/}).first();
        if (!(await views.isVisible())) await U.page.locator('nav#app-nav').getByText('My Submissions as Author').first().click();
        await sleep(400);
        await views.click();
        await U.page.waitForURL(/dashboard/, {timeout: 15_000}).catch(() => {});
        await idle(U.page).catch(() => {});
        fact('leave-by-menu', {url: rel(U.page.url()), windows: await U.page.locator('[role="dialog"]:visible').count(), ...U.since(t0)});
        await U.snap('leave-by-menu');
        await U.page.goBack().catch(() => {}); await idle(U.page).catch(() => {});
        await U.page.locator(`#${U.TITLE}_ifr`).waitFor({timeout: 10_000}).catch(() => {}); await sleep(1500);
        fact('leave-back', {url: rel(U.page.url()), title: await U.richValue(U.TITLE)});
        await U.typeRich(U.TITLE, 'Left behind again');
        const t1 = Date.now();
        await U.go(U.url(st.A, '/about'));
        fact('leave-by-address', {url: rel(U.page.url()), ...U.since(t1)});
    });

    // ================================================================ begin, per role
    await phase('begin', async () => {
        st.drafts = st.drafts || {};
        for (const k of ['au', 'an', 'mg', 'ed', 'pe', 'tr', 'ca', 've', 'ge', 'se'].filter((x) => users[x])) {
            await U.as(users[k], st.A);
            const o = {roles0: U.groupsOf(users[k], st.A), start: await U.readStart(st.A, `begin-${k}-start`)};
            if (!o.start.begin) { fact(`begin-${k}`, o); continue; }
            await U.fillStart(`Begun by ${k}`, isOMP ? {} : {section: 'Alpha'});
            o.begin = await U.pressBegin(st.A, `begin-${k}-wizard`);
            o.roles1 = U.groupsOf(users[k], st.A);
            if (o.begin.id) st.drafts[k] = o.begin.id;
            save();
            if (o.begin.id && !(isOMP && k === 'ca')) {
                try {
                    o.path = await U.walkTo('Contributors');
                    o.contributorsStep = flat(await U.page.locator('.submissionWizard__stepPanels, .pkpSteps, main').last().innerText(), 1200);
                    await U.snap(`begin-${k}-contributors`);
                    if (k === 'au' || k === 'an') {
                        await U.page.locator('.listPanel__item').filter({hasText: 'Kone'}).first().getByRole('button', {name: 'Edit', exact: true}).click();
                        const win = U.page.locator('[data-cy="active-modal"]').filter({has: U.page.locator('[id^="contributor-givenName"]')});
                        await win.locator('[id^="contributor-givenName"]').first().waitFor({timeout: 20_000});
                        o.affiliations = flat(await win.locator('#contributor-affiliations').innerText().catch(() => null), 400);
                        await sleep(1200);
                        o.editWindow = flat(await win.innerText(), 2500);
                        await U.snap(`begin-${k}-contributor-edit`);
                    }
                } catch (e) { o.walkError = flat(e.message, 300); }
            }
            fact(`begin-${k}`, o);
        }
        // the draft's date where the lists' own traffic carries it
        await M.as(users.mg, st.A);
        const got = [];
        const h = async (r) => { if (/_submissions/.test(r.url()) && r.request().method() === 'GET') { const j = await r.json().catch(() => null); if (j && j.items) got.push(...j.items.map((i) => ({id: i.id, dateSubmitted: i.dateSubmitted, progress: i.submissionProgress}))); } };
        M.page.on('response', h);
        await M.go(M.url(st.A, '/dashboard/editorial?currentViewId=active'));
        await sleep(1500);
        await M.snap('begin-manager-active');
        M.page.off('response', h);
        fact('begin-dates', {got, rows: Object.values(st.drafts).map((id) => U.draftRow(id))});
    });

    // ================================================================ submitas
    await phase('submitas', async () => {
        const pick = (r) => r.submitAs;
        const two = ['eu', 'ue', 'su', 'mu'].filter((k) => users[k]);
        for (const k of two) {
            await U.as(users[k], st.A);
            const v = [];
            for (let i = 1; i <= 3; i++) v.push(pick(await U.readStart(st.A, `submitas-${k}-visit${i}`)));
            fact(`submitas-${k}-visits`, v);
        }
        fact('submitas-storage-before', U.storage(st.A));
        const edLabel = isOMP ? 'Press editor' : isOPS ? 'Preprint Server manager' : 'Journal editor';
        const seLabel = isOMP ? 'Series editor' : 'Section editor';
        // the editorial role chosen
        const ek = isOPS ? 'mu' : 'eu';
        await U.as(users[ek], st.A);
        await U.readStart(st.A, `submitas-${ek}-form`);
        await U.fillStart('Editorial draft', {submitAs: edLabel, ...(isOMP ? {} : {section: 'Alpha'})});
        const ed = await U.pressBegin(st.A, `submitas-${ek}-editorial-wizard`);
        ed.path = await U.walkTo('Contributors').catch((e) => flat(e.message));
        await U.snap(`submitas-${ek}-editorial-contributors`);
        ed.contributorsText = flat(await U.page.locator('main').innerText(), 1500);
        fact('submitas-editorial', ed);
        if (ed.id) {
            await M.as(users.mg, st.A);
            await M.go(M.url(st.A, `/dashboard/editorial?workflowSubmissionId=${ed.id}`));
            await sleep(1500);
            const s = await M.snap('submitas-editorial-workflow');
            fact('submitas-editorial-workflow', flat(s.text && s.text.dialog, 1500));
        }
        await U.readStart(st.A, `submitas-${ek}-form-author`);
        await U.fillStart('Author draft', {submitAs: 'Author', ...(isOMP ? {} : {section: 'Alpha'})});
        fact('submitas-as-author', await U.pressBegin(st.A, `submitas-${ek}-author-wizard`));
        // the Section Editor who is also an Author
        await U.as(users.su, st.A);
        await U.readStart(st.A, 'submitas-su-form');
        await U.fillStart('Refused draft', {...(isOPS ? {} : {submitAs: seLabel}), ...(isOMP ? {} : {section: 'Alpha'})});
        fact('submitas-su-editorial', await U.pressBegin(st.A, 'submitas-su-editorial-pressed'));
        if (!isOPS) {
            await U.page.getByRole('radio', {name: 'Author', exact: true}).check();
            await sleep(600);
            fact('submitas-su-then-author', await U.pressBegin(st.A, 'submitas-su-then-author'));
        }
        // the editorial role's option changed and changed back (A21)
        await M.as(users.mg, st.A);
        const target = isOPS ? 'Author' : edLabel;
        const saves = [await flipMasthead(st.A, target)];
        const visits = async (w) => { for (const k of two) { await U.as(users[k], st.A); const v = []; for (let i = 1; i <= 2; i++) v.push(pick(await U.readStart(st.A, `submitas-${k}-${w}${i}`))); fact(`submitas-${k}-${w}`, v); } fact(`submitas-storage-${w}`, U.storage(st.A)); };
        await visits('changed');
        saves.push(await flipMasthead(st.A, target));
        await visits('changedback');
        const saves2 = [await flipMasthead(st.A, isOPS ? 'Moderator' : 'Author'), await flipMasthead(st.A, isOPS ? 'Moderator' : 'Author')];
        await visits('othersaved');
        fact('submitas-role-saves', {target, saves, saves2});
        // the seeded context's own order, read only
        await M.as('manager.maya', app.contextPath);
        const tab = roles(app.contextPath);
        await tab.goto();
        fact('submitas-publicknowledge', {list: await tab.rowNames(), storage: U.storage(app.contextPath), both: U.db(`select u.username, string_agg(ug.role_id::text, ',') from user_user_groups uug join users u on u.user_id=uug.user_id join user_groups ug on ug.user_group_id=uug.user_group_id where ug.context_id=1 group by 1 having count(*)>1`)});
        await M.snap('submitas-publicknowledge-roles', null, false);
    });

    // ================================================================ order
    await phase('order', async () => {
        const t = tag('u21v5k1o');
        const r = isOPS ? 'manager' : 'editor';
        const C = await app.api.createContext({tag: t, context: {name: `U21 K1 order ${t}`}, users: [{username: `${t}mg`, roles: ['manager']}, {username: `${t}af`, roles: ['author', r]}, {username: `${t}ef`, roles: [r, 'author']}]});
        const ctx = C.path || t;
        const read = async (w) => {
            const o = {};
            for (const k of ['af', 'ef']) { await U.as(`${t}${k}`, ctx); o[k] = [(await U.readStart(ctx, `order-${k}-${w}-1`)).submitAs, (await U.readStart(ctx, `order-${k}-${w}-2`)).submitAs].map((x) => x && x.options); }
            o.storage = U.storage(ctx).filter((x) => /^(Author|Journal editor|Press editor|Preprint Server manager) /.test(x));
            fact(`order-${w}`, o);
        };
        await read('fresh');
        await M.as(`${t}mg`, ctx);
        const label = isOMP ? 'Press editor' : isOPS ? 'Preprint Server manager' : 'Journal editor';
        const tab = roles(ctx);
        await tab.goto();
        fact('order-roles-list', {rows: await tab.rowNames(), arrow: await tab.arrow(label).count()});
        await M.snap('order-roles-list');
        const o = {};
        try { o.editorial = [await flipMasthead(ctx, label), await flipMasthead(ctx, label)]; } catch (e) { o.editorialError = flat(e.message, 300); }
        await read('editorial-saved');
        if (isOPS) await M.as('admin', ctx); // a manager who saves their own only settings role loses Settings (U54 A11)
        o.author = [await flipMasthead(ctx, 'Author'), await flipMasthead(ctx, 'Author')];
        await tab.goto();
        o.rows = await tab.rowNames(); o.arrowNow = await tab.arrow(label).count();
        await read('author-saved');
        if (!o.editorial) { try { o.editorial2 = [await flipMasthead(ctx, label)]; } catch (e) { o.editorialError2 = flat(e.message, 300); } await read('editorial-saved-2'); }
        fact('order-saves', o);
    });

    // ================================================================ refuse (OJS OPS)
    await phase('refuse', async () => {
        if (isOMP) return;
        const {SectionsTab} = rootPage('SectionsPages.js');
        const tab = new SectionsTab(M.page, st.A);
        await M.as(users.mg, st.A);
        const setRestricted = async (on) => {
            await tab.goto();
            const w = await tab.openEdit('Alpha');
            const box = w.form().getByRole('checkbox', {name: /can only be submitted by/});
            const label = flat(await box.evaluate((b) => (b.labels[0] || {}).innerText));
            await box.setChecked(on);
            const r = await w.save(); await sleep(1500);
            return {label, status: r.status()};
        };
        const pressInactive = async () => { await tab.goto(); const w = await tab.pressInactive('Alpha'); const text = flat(await w.root().innerText()); const r = await tab.confirm(w); return {text, status: r.status()}; };
        await U.as(users.au, st.A);
        for (const [k, shut, open] of [['restricted', () => setRestricted(true), () => setRestricted(false)], ['inactive', pressInactive, pressInactive]]) {
            const o = {};
            await U.readStart(st.A, `refuse-${k}-form`);
            await U.fillStart(`Refused ${k}`, {section: 'Alpha'});
            o.shut = await shut();
            const h = [];
            const w = setInterval(async () => { const n = await U.page.locator('.app__notifications .pkpNotification').allInnerTexts().catch(() => []); for (const x of n) if (!h.includes(flat(x))) h.push(flat(x)); }, 200);
            o.pressed = await U.pressBegin(st.A, `refuse-${k}-pressed`);
            await sleep(1500); clearInterval(w);
            o.noticesSeen = h;
            const r = await U.readStart(st.A, `refuse-${k}-reloaded`);
            o.reloaded = {sections: r.sections, title: await U.richValue(U.TITLE)};
            o.open = await open();
            fact(`refuse-${k}`, o);
        }
    });

    // ================================================================ a29
    await phase('a29', async () => {
        for (const [k, who] of [['au', users.au], ['mg', users.mg]]) {
            await U.as(who, st.A);
            await U.readStart(st.A, `a29-${k}-start`);
            await U.fillStart(`A29 ${k}`, isOMP ? {} : {section: 'Alpha'});
            const o = {begin: (await U.pressBegin(st.A, `a29-${k}-wizard`)).id, steps: []};
            const s = await U.snap(`a29-${k}-wizard-menu`, null, false);
            o.menuOnWizard = menuBrief(s.nav);
            for (const step of ['Details', 'Upload Files']) {
                if (step !== 'Details') await U.walkTo(step);
                const t0 = Date.now();
                const before = await U.wizardHead();
                const press = await pressEntry(U);
                await sleep(4000);
                const after = await U.wizardHead();
                await U.snap(`a29-${k}-${step.replace(' ', '')}-pressed`);
                o.steps.push({step, press, before, after, windows: await U.page.locator('[role="dialog"]:visible').count(), ...U.since(t0)});
            }
            const list = U.page.locator('nav#app-nav a').filter({hasText: /Active submissions/}).filter({visible: true}).first();
            o.listVisible = await list.count();
            if (o.listVisible) { const t0 = Date.now(); await list.click(); await U.page.waitForURL(/dashboard/, {timeout: 15_000}).catch(() => {}); await idle(U.page).catch(() => {}); o.list = {url: rel(U.page.url()), ...U.since(t0)}; o.fromList = await pressEntry(U); }
            fact(`a29-${k}`, o);
        }
    });

    // ================================================================ omp1
    await phase('omp1', async () => {
        if (!isOMP) return;
        await U.as(users.au, st.A);
        for (const [k, re] of [['monograph', /^Monograph:/], ['edited', /^Edited Volume:/]]) {
            await U.readStart(st.A, `omp1-${k}-start`);
            await U.fillStart(`Book ${k}`, {type: re});
            const o = await U.pressBegin(st.A, `omp1-${k}-details`);
            o.detailsText = flat(await U.page.locator('main').innerText(), 2500);
            await U.page.locator('#submission-configuration').getByRole('button', {name: 'Change'}).click();
            await sleep(1500);
            const d = await U.snap(`omp1-${k}-change`);
            o.change = flat(d.text && d.text.dialog, 900);
            await U.page.locator('[role="dialog"]:visible').last().getByRole('button', {name: /Close/}).first().click().catch(() => {});
            await sleep(800);
            o.path = await U.walkTo('For the Editors');
            o.editors = await U.page.evaluate(() => [...document.querySelectorAll('input[type=radio]')].filter((i) => i.getClientRects().length).map((i) => `${i.name}: ${(i.labels[0] || {}).innerText}${i.checked ? ' *' : ''}`));
            await U.snap(`omp1-${k}-editors`);
            await U.walkTo('Review');
            const rv = await U.snap(`omp1-${k}-review`);
            o.review = flat(rv.text && rv.text.main, 2500);
            fact(`omp1-${k}`, o);
        }
        // the chapters on Review: a draft that has two
        const X = await app.api.createSubmission({tag: `${st.t}chp`, context: st.A, submitter: users.au, submitted: false, title: 'Book with chapters', chapters: [{title: 'Chapter one'}, {title: 'Chapter two'}]});
        await U.go(U.url(st.A, `/submission?id=${X.submissionId || X.id}`));
        const o = {head: await U.wizardHead(), path: await U.walkTo('Review')};
        const rv = await U.snap('omp1-chapters-review');
        o.review = flat(rv.text && rv.text.main, 1500);
        fact('omp1-chapters', o);
    });

    // ================================================================ open: who opens a draft
    await phase('open', async () => {
        const X = await app.api.createSubmission({tag: `${st.t}open`, context: st.A, submitter: users.au, submitted: false, title: 'Opened draft'});
        const id = X.submissionId || X.id;
        const D = await app.api.createSubmission({tag: `${st.t}done`, context: st.A, submitter: users.au, title: 'Finished one'});
        const doneId = D.submissionId || D.id;
        fact('open-seed', {id, doneId, assigned: U.assigned(id)});
        const probe = async (k, address, name) => {
            const t0 = Date.now();
            const r = await U.go(address);
            const s = await U.snap(name, null, false);
            return {status: r ? r.status() : null, h1: await U.h1(), url: rel(U.page.url()), cancel: await U.page.locator('#cancelSubmission').count(), wizard: await U.page.locator('.pkpSteps').count(), text: flat((s.text && (s.text.main || s.text.body)) || await U.page.locator('body').innerText().catch(() => ''), 300), errors: U.since(t0).errors};
        };
        for (const k of ['admin', ...inA.filter((x) => !['su', 'mu', 'eu', 'ue', 'm2'].includes(x))]) {
            await U.as(k === 'admin' ? 'admin' : users[k], st.A);
            const o = {};
            o.wizard = await probe(k, U.url(st.A, `/submission?id=${id}`), `open-${k}-wizard`);
            o.saved = await probe(k, U.url(st.A, `/submission/saved?id=${id}`), `open-${k}-saved`);
            o.complete = await probe(k, U.url(st.A, `/submission?id=${doneId}`), `open-${k}-complete`);
            o.cancelled = await probe(k, U.url(st.A, '/submission/cancelled'), `open-${k}-cancelled`);
            fact(`open-${k}`, o);
        }
        await signOut(U.page).catch(() => {});
        fact('open-signedout', {start: await probe('', U.url(st.A, '/submission'), 'open-signedout-start'), wizard: await probe('', U.url(st.A, `/submission?id=${id}`), 'open-signedout-wizard'), saved: await probe('', U.url(st.A, `/submission/saved?id=${id}`), 'open-signedout-saved'), cancelled: await probe('', U.url(st.A, '/submission/cancelled'), 'open-signedout-cancelled')});
    });

    // ================================================================ cancel (Actors row 4)
    await phase('cancel', async () => {
        for (const k of ['au', 'mg', 'admin', ...['ed', 'pe'].filter((x) => inA.includes(x))]) {
            const X = await app.api.createSubmission({tag: `${st.t}cn${k}`, context: st.A, submitter: users.au, submitted: false, title: `To cancel ${k}`});
            const id = X.submissionId || X.id;
            await U.as(k === 'admin' ? 'admin' : users[k], st.A);
            await U.go(U.url(st.A, `/submission?id=${id}`));
            const o = {id, control: await U.page.locator('#cancelSubmission').count()};
            const t0 = Date.now();
            await U.page.locator('#cancelSubmission').click();
            const w = U.page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').last();
            await w.waitFor({timeout: 10_000}); await sleep(500);
            o.dialog = flat(await w.innerText(), 300);
            await U.snap(`cancel-${k}-dialog`);
            await w.getByRole('button', {name: 'OK', exact: true}).click();
            await U.page.waitForURL(/submission\/cancelled/, {timeout: 8000}).catch(() => {});
            await sleep(1000);
            const s = await U.snap(`cancel-${k}-after`);
            Object.assign(o, {url: rel(U.page.url()), h1: await U.h1(), window: flat(s.text && s.text.dialog, 300), notices: s.notices, row: U.draftRow(id), ...U.since(t0)});
            fact(`cancel-${k}`, o);
        }
    });

    // ================================================================ assigned
    await phase('assigned', async () => {
        const spec = {tag: `${st.t}asg`, context: st.A, submitter: users.au, submitted: false, title: 'Assigned draft'};
        if (isOPS) spec.galleys = [{label: 'PDF', file: 'preprint.pdf'}]; else spec.files = [{file: 'article.pdf'}];
        const X = await app.api.createSubmission(spec);
        const id = X.submissionId || X.id;
        await M.as(users.mg, st.A);
        const {ParticipantsPanel} = linePage('StageParticipantsPages.js');
        const panel = new ParticipantsPanel(M.page, st.A, {});
        const o = {id};
        try { await panel.goto(id); } catch (e) { o.panelError = flat(e.message, 300); await M.go(M.url(st.A, `/dashboard/editorial?workflowSubmissionId=${id}`)); }
        const s = await M.snap('assigned-manager-workflow'); o.workflow = flat(s.text && s.text.dialog, 700);
        const win = await panel.openAssign();
        o.roles = await win.roleOptions();
        await win.chooseRole(isOMP ? 'Series editor' : isOPS ? 'Moderator' : 'Section editor');
        await win.search('SE');
        o.people = await win.peopleNames();
        await win.choosePerson('SE Kone');
        await M.snap('assigned-window');
        await win.ok();
        o.assigned = U.assigned(id);
        await U.as(users.se, st.A);
        await U.go(U.url(st.A, `/submission?id=${id}`));
        o.open = await U.wizardHead();
        await U.snap('assigned-se-wizard');
        const t0 = Date.now();
        await U.typeRich('titleAbstract-title-control-en', 'Retitled by the editor');
        o.change = await U.page.locator('#submission-configuration').innerText({timeout: 1000}).then((x) => flat(x), () => null);
        if (o.change) {
            await U.page.locator('#submission-configuration').getByRole('button', {name: 'Change'}).click(); await sleep(1500);
            const w = U.page.locator('[role="dialog"]:visible').last();
            await w.getByRole('radio', {name: isOMP ? /^(Edited Volume|Monograph):/ : /^(Alpha|Main Section)$/}).and(U.page.locator(':not(:checked)')).first().check().catch(() => {});
            await U.snap('assigned-se-change');
            await w.getByRole('button', {name: 'Save', exact: true}).click().catch((e) => { o.changeError = flat(e.message, 200); });
            await sleep(3000); await idle(U.page).catch(() => {});
            o.afterChange = await U.wizardHead();
        }
        o.path = await U.walkTo('Review').catch((e) => flat(e.message, 300));
        const rv = await U.snap('assigned-se-review'); o.review = flat(rv.text && rv.text.main, 700);
        o.writes = U.since(t0);
        await U.footer().getByRole('button', {name: 'Save for Later', exact: true}).click();
        await U.page.getByRole('heading', {name: 'Saved for Later'}).waitFor({timeout: 30_000}).catch(() => {});
        o.savedScreen = await U.h1(); await U.snap('assigned-se-saved');
        await U.go(U.url(st.A, `/submission?id=${id}`));
        o.reopened = await U.wizardHead();
        if (!/Review$/.test(o.reopened.step)) await U.walkTo('Review');
        else { await U.page.locator('.submissionWizard__loadingReview').waitFor({state: 'hidden', timeout: 20_000}).catch(() => {}); }
        o.submit = await U.submitNow();
        await U.snap('assigned-se-complete');
        o.row = U.draftRow(id);
        fact('assigned', o);
    });

    // ================================================================ closed (Rule 2, A1, A3)
    await phase('closed', async () => {
        const {WorkflowSubmissionSettings} = rootPage('SubmissionIntakePages.js');
        await U.as(users.au, st.C);
        const spec = {tag: `${st.t}cls`, context: st.C, submitter: users.au, submitted: false, title: 'Begun before the closure'};
        if (isOPS) spec.galleys = [{label: 'PDF', file: 'preprint.pdf'}]; else spec.files = [{file: 'article.pdf'}];
        const X = await app.api.createSubmission(spec);
        const id = X.submissionId || X.id;
        await M.as(users.mg, st.C);
        const settings = new WorkflowSubmissionSettings(M.page, st.C);
        const set = async (on) => {
            await settings.goto('Disable Submissions');
            await settings.disableBox().setChecked(on, {force: true});
            const r = await settings.disableForm.pressSave(); await sleep(800);
            await M.snap(`closed-setting-${on}`);
            return r.status();
        };
        await set(false); // a run stopped half-way leaves the context closed
        fact('closed-start-one-section', await U.readStart(st.C, 'closed-au-open-form'));
        await U.fillStart('Too late');
        await M.as(users.mg, st.C);
        const o = {save: await set(true)};
        o.stale = await U.pressBegin(st.C, 'closed-au-stale-pressed');
        fact('closed-stale', o);
        for (const k of ['admin', ...inC]) {
            await U.as(k === 'admin' ? 'admin' : users[k], st.C);
            const r = {landed: rel(U.page.url())};
            let s = await U.snap(`closed-${k}-landing`, null, false);
            if (!s.nav || !s.nav.length) { await U.go(U.url(st.C, '/user/profile')); s = await U.snap(`closed-${k}-profile`, null, false); }
            r.menu = menuBrief(s.nav);
            r.press = await pressEntry(U);
            const f = await U.readStart(st.C, `closed-${k}-start`);
            r.start = {h1: f.form.h1, begin: f.begin, notAllowed: f.notAllowed, text: f.text, raw: f.raw};
            r.links = await U.page.locator('main a').evaluateAll((els) => els.map((a) => a.innerText.trim()));
            r.roles = U.groupsOf(k === 'admin' ? 'admin' : users[k], st.C);
            fact(`closed-${k}`, r);
        }
        await U.as(users.au, st.C);
        await U.go(U.url(st.C, '/dashboard/mySubmissions'));
        await sleep(800);
        await U.snap('closed-au-mysubmissions');
        await U.page.getByRole('button', {name: 'Complete submission', exact: true}).or(U.page.getByRole('link', {name: 'Complete submission', exact: true})).first().click().catch(async () => { await U.go(U.url(st.C, `/submission?id=${id}`)); });
        await U.page.locator('.pkpSteps').waitFor({timeout: 30_000});
        await idle(U.page).catch(() => {});
        const d = {id, open: await U.wizardHead(), row0: U.draftRow(id)};
        const s0 = await U.snap('closed-au-wizard'); d.text = flat(s0.text && s0.text.main, 400);
        await U.typeRich('titleAbstract-title-control-en', 'Finished after the closure');
        d.path = await U.walkTo('Review');
        await U.snap('closed-au-review');
        d.submit = await U.submitNow();
        const s1 = await U.snap('closed-au-complete'); d.complete = flat(s1.text && s1.text.main, 500);
        d.row1 = U.draftRow(id);
        fact('closed-draft', d);
        fact('closed-reopen', {save: await set(false)});
        await U.as(users.au, st.C);
        const again = await U.snap('closed-au-reopened', null, false);
        fact('closed-reopened-au', {menu: menuBrief(again.nav), begin: (await U.readStart(st.C, 'closed-au-reopened-start')).begin});
    });

    // ================================================================ gates: self-registration off
    await phase('gates', async () => {
        await M.as(users.mg, st.G);
        const o = {saves: []};
        for (const r of authorRoles) o.saves.push([r, await selfReg(st.G, r, false)]);
        fact('gates-close', o);
        const order = ['admin', ...inC];
        for (const k of order) {
            const who = k === 'admin' ? 'admin' : users[k];
            await U.as(who, st.G);
            const r = {roles0: U.groupsOf(who, st.G)};
            const f = await U.readStart(st.G, `gates-${k}-start`);
            Object.assign(r, {h1: f.form.h1, begin: f.begin, notAllowed: f.notAllowed, text: f.text, raw: f.raw, submitAs: f.submitAs, roles1: U.groupsOf(who, st.G)});
            if (isOPS && f.notAllowed) { const g = await U.readStart(st.G, `gates-${k}-start-again`); r.again = {h1: g.form.h1, begin: g.begin}; }
            if (f.begin && !['au', 'an'].includes(k)) { await U.fillStart(`Gate ${k}`); const b = await U.pressBegin(st.G, `gates-${k}-begin`); r.pressed = {post: b.post, id: b.id, assigned: b.assigned, contributors: b.contributors, notices: b.notices, form: b.form && b.form.foot}; r.roles2 = U.groupsOf(who, st.G); }
            fact(`gates-${k}`, r);
        }
    });

    // ================================================================ sections: every one closed to authors
    await phase('sections', async () => {
        if (isOMP) return;
        for (const k of ['admin', ...inC]) {
            const who = k === 'admin' ? 'admin' : users[k];
            await U.as(who, st.S);
            const f = await U.readStart(st.S, `sections-${k}-start`);
            const r = {h1: f.form.h1, begin: f.begin, notAllowed: f.notAllowed, text: f.text, raw: f.raw, fields: (f.form.fields || []).map((x) => x.label), roles: U.groupsOf(who, st.S)};
            if (f.begin && ['mg', 'se'].includes(k)) { await U.fillStart(`Restricted ${k}`); const b = await U.pressBegin(st.S, `sections-${k}-begin`); r.pressed = {post: b.post, id: b.id, assigned: b.assigned, wizard: b.wizard, foot: b.form && b.form.foot, notices: b.notices}; }
            fact(`sections-${k}`, r);
        }
    });

    // ================================================================ role3a
    await phase('role3a', async () => {
        await M.as(users.mg, st.E);
        const begin = async (k, when) => {
            await U.as(users[k], st.E);
            const o = {when, storage: U.storage(st.E).filter((x) => /Author|Translator|Volume/.test(x)), roles0: U.groupsOf(users[k], st.E)};
            const f = await U.readStart(st.E, `role3a-${k}-start`);
            Object.assign(o, {submitAs: f.submitAs, begin: f.begin, rolesVisited: U.groupsOf(users[k], st.E)});
            await U.fillStart(`Role ${k}`);
            const b = await U.pressBegin(st.E, `role3a-${k}-wizard`);
            Object.assign(o, {post: b.post, id: b.id, assigned: b.assigned, contributors: b.contributors, head: b.wizard, errors: b.errors, notices: b.notices, roles1: U.groupsOf(users[k], st.E)});
            if (['r1', 's1'].includes(k)) { await U.walkTo('Contributors').catch((e) => { o.walk = flat(e.message, 200); }); const s = await U.snap(`role3a-${k}-contributors`); o.step = flat(s.text && s.text.main, 700); }
            fact(`role3a-${k}`, o);
        };
        await begin('r1', 'fresh');
        await begin('s1', 'fresh');
        await begin('au', 'fresh, no role in the journal');
        if (!isOPS) { await begin('fd', 'fresh'); await begin('cp', 'fresh'); }
        fact('role3a-users-fresh', await usersOnScreen(st.E, 'role3a-users-fresh'));
        fact('role3a-ok-unchanged', await editRole(st.E, 'Author'));
        await begin('r2', '"OK" with nothing changed');
        fact('role3a-flip1', await flipMasthead(st.E, 'Author'));
        await begin('r3', 'an option changed');
        fact('role3a-flip2', await flipMasthead(st.E, 'Author'));
        await begin('r4', 'the option changed back');
        await begin('s2', 'the option changed back');
        if (isOMP) {
            fact('role3a-flip3', [await flipMasthead(st.E, 'Chapter Author')]);
            await begin('r5', 'Chapter Author changed too');
            fact('role3a-flip4', [await flipMasthead(st.E, 'Chapter Author')]);
            await begin('r6', 'Chapter Author changed back');
        }
        fact('role3a-users-after', await usersOnScreen(st.E, 'role3a-users-after'));
    });

    // ================================================================ ops2
    await phase('ops2', async () => {
        const P = M.page;
        // the administrator ends its own manager role on screen, Reader left
        await M.as('admin', st.R);
        if (/manager/i.test(U.groupsOf('admin', st.R))) {
            await M.go(M.url(st.R, '/management/settings/access'));
            const row = P.locator('tr').filter({hasText: 'admin@mail.test'}).first();
            await row.waitFor({timeout: 20_000});
            await row.locator('button').last().click(); await sleep(500);
            await P.getByRole('menuitem', {name: /^Edit$/}).first().click();
            await P.waitForURL(/management\/settings\/user\/\d+/, {timeout: 30_000});
            await idle(P); await sleep(800);
            await P.locator('tr').filter({hasText: /manager/i}).filter({has: P.getByRole('button', {name: /Remove Role/i})}).first().getByRole('button', {name: /Remove Role/i}).click();
            await sleep(600);
            await P.locator('[role="dialog"]:visible').last().getByRole('button', {name: /^Remove Role$/i}).click();
            await idle(P); await sleep(1500);
        }
        await M.as(users.mg, st.R);
        const who = {rd: users.rd, se: users.se, eb: users.eb, au: users.au, admin: 'admin'}; // au holds no role here
        fact('ops2-before', {screen: await usersOnScreen(st.R, 'ops2-users-before'), db: Object.fromEntries(Object.entries(who).map(([k, n]) => [k, U.groupsOf(n, st.R)]))});
        for (const [k, n] of Object.entries(who)) {
            await U.as(n, st.R);
            const f = await U.readStart(st.R, `ops2-${k}-visit`);
            fact(`ops2-${k}-visit`, {h1: f.form.h1, begin: f.begin, submitAs: f.submitAs, text: f.text, roles: U.groupsOf(n, st.R), errors: f.errors});
        }
        fact('ops2-after-visit', {screen: await usersOnScreen(st.R, 'ops2-users-after-visit')});
        for (const [k, n] of Object.entries(who)) {
            await U.as(n, st.R);
            const f = await U.readStart(st.R, `ops2-${k}-form`);
            if (!f.begin) continue;
            // a site administrator without a role that opens the editorial lists meets an "Error" dialog on load
            await sleep(2500);
            const dlg = U.page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').last();
            let onLoad = null;
            if (await dlg.count()) { onLoad = flat(await dlg.innerText(), 300); await U.snap(`ops2-${k}-dialog-on-load`); await dlg.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(600); }
            const refusedOnLoad = U.since(0).refused || null;
            await U.fillStart(`Begun by ${k}`);
            const b = await U.pressBegin(st.R, `ops2-${k}-begin`);
            const o = {onLoad, refusedOnLoad, post: b.post, id: b.id, assigned: b.assigned, contributors: b.contributors, head: b.wizard, errors: b.errors, notices: b.notices, roles: U.groupsOf(n, st.R)};
            if (k === 'admin' && b.id) { await U.walkTo('Contributors').catch(() => {}); const s = await U.snap('ops2-admin-contributors'); o.step = flat(s.text && s.text.main, 600); }
            fact(`ops2-${k}-begin`, o);
        }
        fact('ops2-after-begin', {screen: await usersOnScreen(st.R, 'ops2-users-after-begin')});
    });

    // ================================================================ admin9 (A9): the administrator alone, after `ops2` left it Reader
    await phase('admin9', async () => {
        await U.as('admin', st.R);
        const o = {roles0: U.groupsOf('admin', st.R)};
        const f = await U.readStart(st.R, 'admin9-form');
        Object.assign(o, {begin: f.begin, submitAs: f.submitAs, rolesVisited: U.groupsOf('admin', st.R)});
        await sleep(2500);
        const dlg = U.page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').last();
        if (await dlg.count()) { o.onLoad = flat(await dlg.innerText(), 300); await dlg.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(600); }
        await U.fillStart('Begun by the administrator');
        const b = await U.pressBegin(st.R, 'admin9-begin');
        Object.assign(o, {post: b.post, id: b.id, assigned: b.assigned, contributors: b.contributors, head: b.wizard, errors: b.errors, notices: b.notices, roles1: U.groupsOf('admin', st.R)});
        if (b.id) { await U.walkTo('Contributors').catch((e) => { o.walk = flat(e.message, 200); }); const s = await U.snap('admin9-contributors'); o.step = flat(s.text && s.text.main, 600); }
        await M.as(users.mg, st.R);
        o.screen = (await usersOnScreen(st.R, 'admin9-users')).filter((x) => /admin/.test(x));
        fact('admin9', o);
    });

    // ================================================================ copyright (the Copyright field): with a notice, and without
    await phase('copyright', async () => {
        const t = tag('u21v5k1y');
        const out = {};
        for (const [k, settings] of [['with', {copyrightNotice: '<p>Kone terms.</p>'}], ['without', null]]) {
            const b = {tag: `${t}${k[4] ? 'n' : 'y'}`, context: {name: `U21 K1 copyright ${t}`}, ...(settings || {}), users: [{username: `${t}${k[4] ? 'n' : 'y'}au`, roles: ['author'], affiliation: 'Kone University'}]};
            const c = await app.api.createContext(b);
            const ctx = c.path || b.tag;
            const spec = {tag: `${b.tag}d`, context: ctx, submitter: b.users[0].username, submitted: false, title: 'Copyright draft'};
            if (isOPS) spec.galleys = [{label: 'PDF', file: 'preprint.pdf'}]; else spec.files = [{file: 'article.pdf'}];
            const X = await app.api.createSubmission(spec);
            const id = X.submissionId || X.id;
            await U.as(b.users[0].username, ctx);
            await U.go(U.url(ctx, `/submission?id=${id}`));
            const o = {id, path: await U.walkTo('Review').catch((e) => flat(e.message, 300))};
            const box = U.page.getByRole('checkbox', {name: /I agree to the copyright statement/});
            const submit = U.footer().getByRole('button', {name: 'Submit', exact: true});
            const s = await U.snap(`copyright-${k}-review`);
            o.text = flat(s.text && s.text.main, 6000).slice(-700);
            o.problems = /problems that need to be fixed/.test(s.text ? s.text.main : '');
            o.box = await box.count(); o.disabled = await submit.isDisabled();
            if (o.box) {
                await box.check(); await sleep(1200); o.disabledTicked = await submit.isDisabled(); await U.snap(`copyright-${k}-ticked`);
                await box.uncheck(); await sleep(1200); o.disabledUnticked = await submit.isDisabled();
                await box.check(); await sleep(800);
            }
            o.submitted = await U.submitNow();
            out[k] = o;
        }
        fact('copyright', out);
    });

    // ================================================================ site
    await phase('site', async () => {
        const o = {};
        await M.as(users.mg, st.N);
        const pp = new (rootPage('PluginsPages.js').WebsitePluginsPage)(M.page, st.N);
        await pp.goto();
        const rows = await M.page.locator('tr.gridRow').evaluateAll((els) => els.map((e) => ({id: e.id, text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 160), box: (e.querySelector('input[type=checkbox]') || {}).checked})));
        o.plugin = rows.filter((r) => /submission/i.test(r.text + r.id));
        await M.snap('site-plugins', null, false);
        const visitor = async (name) => { await signOut(U.page).catch(() => {}); await U.go(U.url(st.N, '/about')); const s = await U.snap(name); void s; return U.page.locator('.pkp_block, [class*="block_"]').evaluateAll((els) => els.map((e) => ({cls: e.className, text: e.innerText.replace(/\s+/g, ' ').trim(), links: [...e.querySelectorAll('a')].map((a) => `${a.innerText.trim()} -> ${a.getAttribute('href')}`)}))); };
        const sidebarOptions = async (name) => { await M.go(M.url(st.N, '/management/settings/website#appearance/appearance-setup')); await M.page.locator('#appearance-setup-button').click().catch(() => {}); await sleep(800); const r = await M.page.locator('input[name="sidebar"]').evaluateAll((els) => els.map((i) => `${i.closest('label') ? i.closest('label').innerText.trim() : i.value}${i.checked ? ' *' : ''}`)); await M.snap(name, r); return r; };
        o.sidebarBefore = await sidebarOptions('site-sidebar-before');
        o.visitorBefore = await visitor('site-visitor-before');
        if (!isOPS) {
            await pp.goto();
            const box = M.page.locator('tr.gridRow').filter({hasText: /Make a Submission/i}).locator('input[type=checkbox]').first();
            await box.click(); await sleep(2500); await idle(M.page).catch(() => {});
            o.enabledOnly = await visitor('site-visitor-enabled-only');
            o.sidebarEnabled = await sidebarOptions('site-sidebar-enabled');
            await M.page.locator('label').filter({hasText: /Make a Submission/}).locator('input[name="sidebar"]').check();
            const p = M.page.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/v1\/contexts/.test(r.url()), {timeout: 20_000}).catch(() => null);
            await M.page.locator('form').filter({has: M.page.locator('input[name="sidebar"]')}).getByRole('button', {name: 'Save', exact: true}).click();
            const r = await p; o.sidebarSave = r && r.status(); await sleep(800);
            o.visitorPlaced = await visitor('site-visitor-placed');
            await U.page.locator('.block_make_submission a, [class*="make_submission"] a').first().click().catch(() => {});
            await idle(U.page).catch(() => {});
            o.blockLands = {url: rel(U.page.url()), h1: await U.h1(), links: await U.page.locator('.pkp_structure_main a, main a').evaluateAll((els) => els.map((a) => `${a.innerText.trim()} -> ${a.getAttribute('href')}`).filter((x) => /ubmission|ogin|egister/.test(x)))};
            await U.snap('site-block-lands');
        }
        await U.as(users.au, st.N);
        await U.go(U.url(st.N, '/about/submissions'));
        const main = U.page.locator('.pkp_structure_main, main').first();
        o.aboutSignedIn = await main.locator('a').evaluateAll((els) => els.map((a) => `${a.innerText.trim()} -> ${a.getAttribute('href')}`).filter((x) => /ubmission/.test(x)));
        await U.snap('site-about-submissions');
        const link = main.getByRole('link', {name: /new submission/i}).first();
        if (await link.count()) { await link.click(); await idle(U.page).catch(() => {}); o.aboutLeadsTo = {url: rel(U.page.url()), h1: await U.h1(), begin: await U.page.getByRole('button', {name: 'Begin Submission'}).count()}; }
        // old wizard addresses
        const X = await app.api.createSubmission({tag: `${st.t}old`, context: st.N, submitter: users.au, submitted: false, title: 'Old address'});
        const id = X.submissionId || X.id;
        o.old = {};
        for (const p of ['/submission/wizard', '/submission/wizard/1', `/submission/wizard/2?submissionId=${id}`, `/submission/wizard/3?submissionId=${id}#step-3`, `/submission/wizard?submissionId=${id}`]) {
            const t0 = Date.now();
            const r = await U.go(U.url(st.N, p));
            o.old[p.replace(String(id), '{id}')] = {status: r ? r.status() : null, url: rel(U.page.url()), h1: await U.h1(), step: await U.curText(), errors: U.since(t0).errors};
        }
        await signOut(U.page).catch(() => {});
        await U.go(U.url(st.N, '/submission'));
        o.signedOut = {url: rel(U.page.url()), h1: await U.h1()};
        fact('site', o);
    });

    // ================================================================ config
    await phase('config', async () => {
        await U.as(users.au, st.N);
        fact('config-two-languages', (await U.readStart(st.N, 'config-two-languages')).form);
        const sec = isOMP ? [null] : ['Main Section', 'No Abstract'];
        for (const s of sec) {
            for (const lang of (s === 'No Abstract' ? ['English'] : ['English', 'French'])) {
                const k = `${(s || 'press').replace(/\W/g, '')}-${lang}`;
                await U.readStart(st.N, `config-${k}-start`);
                await U.fillStart(`Config ${k}`, {language: new RegExp(`^${lang}`), ...(s ? {section: s} : {})});
                const b = await U.pressBegin(st.N, `config-${k}-details`);
                const o = {head: b.wizard, row: b.row};
                await U.page.locator('#submission-configuration').getByRole('button', {name: 'Change'}).click();
                await sleep(1500);
                const ch = await U.snap(`config-${k}-change`);
                o.change = flat(ch.text && ch.text.dialog, 700);
                await U.page.locator('[role="dialog"]:visible').last().getByRole('button', {name: /Close/}).first().click().catch(() => {});
                await sleep(800);
                o.details = await U.readForm();
                o.detailsText = flat(await U.page.locator('main').innerText(), 1200);
                if (lang === 'English') {
                    o.path = await U.walkTo('Review').catch((e) => flat(e.message, 200));
                    const rv = await U.snap(`config-${k}-review`);
                    o.panels = await U.page.locator('.submissionWizard__reviewPanel h3, .submissionWizard__reviewPanel h2, .submissionWizard__reviewPanel__header').allInnerTexts().then((x) => x.map((y) => flat(y, 100)));
                    o.review = flat(rv.text && rv.text.main, 1800);
                }
                fact(`config-${k}`, o);
            }
        }
        // the guidance, checklist and privacy statement emptied on screen
        const {WorkflowSubmissionSettings} = rootPage('SubmissionIntakePages.js');
        const {SettingsPages} = rootPage('ContextIdentityPages.js');
        await M.as(users.mg, st.C);
        const w = new WorkflowSubmissionSettings(M.page, st.C);
        const o = {};
        await U.as(users.au, st.C);
        o.asInstalled = (await U.readStart(st.C, 'config-as-installed')).form;
        try {
            await w.goto('Author Guidance');
            await w.guidance.type('Before you begin', '');
            await w.guidance.type('Submission Checklist', '');
            o.guidanceSave = (await w.guidance.pressSave()).status(); await sleep(800);
            await M.snap('config-guidance-emptied');
        } catch (e) { o.guidanceError = flat(e.message, 300); }
        o.noGuidance = (await U.readStart(st.C, 'config-no-guidance')).form;
        try {
            const f = await new SettingsPages(M.page, st.C).openWebsiteSetupTab('privacy');
            await f.typeRich('privacy-privacyStatement-control', '');
            o.privacySave = (await f.pressSave()).status(); await sleep(800);
            await M.snap('config-privacy-emptied');
        } catch (e) { o.privacyError = flat(e.message, 300); }
        o.nothing = (await U.readStart(st.C, 'config-nothing')).form;
        await U.fillStart('Bare form');
        const b = await U.pressBegin(st.C, 'config-nothing-begun');
        o.begun = {post: b.post, id: b.id, line: b.wizard && b.wizard.line};
        fact('config-unconfigured', o);
    });

    note(`k1.js ran phases ${PHASES.join(',')} on ${app.name} (${process.env.PROBE_RUN || 'no run'})`);
    await ub.close(); await mb.close();
});
