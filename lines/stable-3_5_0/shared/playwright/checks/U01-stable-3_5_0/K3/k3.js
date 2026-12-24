// U01 on stable-3_5_0, claim check K3 (build-out 2026-12-24): "Login As" and "Logout as" on every screen that offers them.
// Spec: lines/stable-3_5_0/docs/specs/U01-login-and-sessions.md — Actors rows "Impersonate a user (Login As)" and "Return to
// their own account", Rules 12-15a, "On impersonation" (Side effects), "Stage participants / Reviewer assignment",
// register A4 and A15, td4, td5, notes h, i, j, f-a4, f-a15.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U01-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 [PART=rows,deny,…] \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U01-stable-3_5_0/K3/k3.js
//   PROBE_RUN=s2 for the second run. Each run seeds its own scratch contexts (kept in k3-state); RESEED=1 seeds again.
//   STEPS=<regex> runs only the steps whose fact name matches.
// The wizard helpers are ../../U21-stable-3_5_0/K4/lib.js; no other script or file is read. Beside this one, main's kept
// scripts I28 (PHASES=loginas) and SW (PHASES=imp) of shared/playwright/checks/U01/ drive the same rules.
//
// Scratch contexts: K (elsewhere) and J. J's people: mg manager; ed Editor, pe Production editor, ce copyeditor, rv reviewer,
// rm manager and reviewer {OJS OMP}; se section editor (Moderator); as Editorial Board Member {OPS}; sm Subscription Manager
// {OJS}; au author, submitter of S1 (in review; OPS in Production); rd reader; mb manager of J and K; me manager of J, once of
// K; xk author in J and K; xr reviewer in J and K; pr reviewer in J, once an author in K; pa author in J, once in K; dis disabled; no a past role only; fl flagged for
// a password change; ad author, made a second Site Administrator while a step runs; f1 f2 f3 authors who never signed in.
//
// Parts (default: all):
//   rows      per manager-level viewer and the admin: every row menu of Users & Roles, S1's Participants and Reviewers; the
//             levels below: the Users & Roles address typed, their own view of S1, its row menus; the wizard's "Users" list.
//   deny      the address "Login As" visits, taken from a row, typed by every level below, by managers for people in and
//             out of reach, for oneself and for nobody, and signed out.
//   enter     from Users & Roles and the Reviewers table: "Cancel", then "OK" for one account per level; both menus; "Logout as".
//   flow      td5: from S1's Participants panel as each impersonator; "Logout as" on the workflow, the list, the profile.
//   outaddr   the address behind "Logout as" typed signed out and not impersonating; the plain sign-out address typed.
//   wizard    Administration's "Settings wizard" › "Users": "Login As" from the site level, and back.
//   second    A4: a second "Login As" from the Participants panel, the Reviewers table and Users & Roles.
//   log       td4: a submission made and a decision recorded while impersonating; the Activity Log, the emails, a note.
//   rehash    A15, 15a: the impersonated Author's first sign-in elsewhere, before a Contact save, a wizard save and
//             "Logout as"; then a later sign-in.
//   history   what the browser's own history keeps of the address (persistent Chromium and Firefox profiles); the "Edit" page's address.
//   plain     {OPS} S on a server whose section was never saved: what covers the menu after "Login As" the author.
// publicknowledge and the roster are read only. No assertions: the script records, the reader judges (k3-facts).
const fs = require('fs');
const os = require('os');
const path = require('path');
const {chromium, firefox} = require('@playwright/test');
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, tag, outFile, sql} = require('../../../probe');
const {kit, T, sleep, flat, rel} = require('../../U21-stable-3_5_0/K4/lib.js');
const {UsersListPage, HostedContextsPage} = require('../../../pages/UsersManagementPages.js');

const RUN = process.env.PROBE_RUN || 'r0';
const PARTS = (process.env.PART || 'rows,deny,enter,flow,outaddr,wizard,second,log,rehash,history,plain').split(',');
const STEPS = process.env.STEPS ? new RegExp(process.env.STEPS) : null;
const T0 = Date.now();
const say = (...a) => console.log(`[k3 ${RUN} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const K = kit(app);
    const statePath = outFile('k3-state.json');
    const S = fs.existsSync(statePath) && process.env.RESEED !== '1' ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : {};
    const fact = (k, v) => { record('k3-facts', {[k]: v}, {merge: true}); say(`[${app.name} ${k}]`, JSON.stringify(v).slice(0, 1200)); };
    await app.api.bootstrapProbe(app.contextPath);

    // ── seed ───────────────────────────────────────────────────────────────────
    if (!S.t) {
        const t = tag('u01k3'), k = `${t}k`;
        const N = {mg: 'Mona Manager', ed: 'Edda Editor', pe: 'Pat Producer', se: 'Sid Sectioned', ce: 'Cora Copy', as: 'Abe Board', sm: 'Sue Subscriptions',
            rv: 'Rob Reviewer', rm: 'Rita Bothroles', au: 'Ava Authored', rd: 'Rae Readonly', mb: 'Max Twojournals', me: 'Mel Onceelsewhere', xk: 'Xena Elsewhere',
            xr: 'Xavi Reviewer', pr: 'Piet Pastreviewer', pa: 'Pia Pastrole', dis: 'Dan Disabled', no: 'Nora Norole', fl: 'Flo Flagged', ad: 'Ada Second', f1: 'Fay Firstone', f2: 'Fred Firsttwo', f3: 'Fern Firstthree'};
        const U = (x, roles, more = {}) => { const [givenName, familyName] = N[x].split(' '); return {username: `${t}${x}`, roles, givenName, familyName, ...more}; };
        const past = (role) => [{role, dateStart: '2026-01-10', dateEnd: '2026-06-10'}];
        const old = (x, roles) => ({username: `${t}${x}`, roles});
        const wc = isOPS ? {wordCount: 0} : {};
        const sections = isOJS ? {sections: [{abbrev: 'ART', title: 'Articles'}]} : isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints', ...wc}]} : {};
        await app.api.createContext({tag: k, context: {name: `U01 K3 Elsewhere ${t}`, contactName: 'K3 Contact', contactEmail: `${k}c@mail.test`}, ...sections, users: [
            U('mb', ['manager']), U('xk', ['author']), U('me', [], {pastRoles: past('manager')}), U('pa', [], {pastRoles: past('author')}), ...(isOPS ? [] : [U('xr', ['externalReviewer']), U('pr', [], {pastRoles: past('author')})])]});
        const users = [U('mg', ['manager']), U('se', ['sectionEditor'], isOMP ? {} : {sections: [isOPS ? 'PRE' : 'ART']}), U('au', ['author']), U('rd', ['reader']),
            old('mb', ['manager']), old('me', ['manager']), old('xk', ['author']), old('pa', ['author']), U('dis', ['author'], {disabled: true}),
            U('no', [], {pastRoles: past('author')}), U('fl', ['author']), U('ad', ['author']), U('f1', ['author']), U('f2', ['author']), U('f3', ['author'])];
        if (isOPS) users.push(U('as', ['editorialBoardMember']));
        else users.push(U('ed', ['editor']), U('pe', ['productionEditor']), U('ce', ['copyeditor']), U('rv', ['externalReviewer']), U('rm', ['manager', 'externalReviewer']), old('xr', ['externalReviewer']), old('pr', ['externalReviewer']));
        if (isOJS) users.push(U('sm', ['subscriptionManager']));
        const ctx = await app.api.createContext({tag: t, context: {name: `U01 K3 ${t}`, contactName: 'K3 Contact', contactEmail: `${t}c@mail.test`}, ...sections, users});
        const people = [{username: `${t}se`, role: 'sectionEditor'}, {username: `${t}xk`, role: 'author'}, {username: `${t}pa`, role: 'author'}];
        if (!isOPS) people.push({username: `${t}ed`, role: 'editor'});
        const s1 = await app.api.createSubmission({tag: `${t}s1`, context: t, submitter: `${t}au`, title: `K3 First ${t}`, abstract: 'An abstract.', participants: people,
            ...(isOPS ? {} : {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: ['rv', 'xr', 'pr', 'rm'].map((x) => ({username: `${t}${x}`, status: 'accepted'}))}]})});
        const draft = await app.api.createSubmission({tag: `${t}d2`, context: t, submitter: `${t}f2`, title: `K3 Draft ${t}`, submitted: false});
        // the "other end" of td4: an author's own draft, submitted by themselves
        const own = await app.api.createSubmission({tag: `${t}own`, context: t, submitter: `${t}au`, title: `K3 Own ${t}`, abstract: 'An abstract.', submitted: false, ...(isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]})});
        sql(app, `UPDATE users SET must_change_password = 1 WHERE username = '${t}fl'`);
        const ids = Object.fromEntries(sql(app, `SELECT username, user_id FROM users WHERE username LIKE '${t}%' OR username = 'admin'`).split('\n').filter(Boolean).map((l) => l.split('|')).map(([u, id]) => [u.replace(t, ''), Number(id)]));
        Object.assign(S, {t, k, ctxId: ctx.contextId, ids, names: N, s1: s1.submissionId, draft: draft.submissionId, own: own.submissionId, users: users.map((u) => u.username.slice(t.length))});
        fs.writeFileSync(statePath, JSON.stringify(S, null, 1));
        fact('seed', S);
    }
    const {t} = S, J = t;
    const un = (x) => (x === 'admin' ? 'admin' : `${t}${x}`), em = (x) => `${un(x)}@mail.test`;
    const has = (x) => x === 'admin' || S.users.includes(x);
    const cu = (p) => app.url(`/index.php/${J}${p}`);
    const wf = (id, view = 'editorial') => cu(`/dashboard/${view}?workflowSubmissionId=${id}`);

    // ── one browser ────────────────────────────────────────────────────────────
    let OPEN = [];
    async function sess(x, name, ctx = J) {
        const b = await K.session(un(x), ctx, name);
        b.docs = []; b.asked = [];
        b.page.on('response', (r) => { if (r.request().resourceType() === 'document') b.docs.push(`${r.request().method()} ${r.status()} ${rel(r.url()).slice(0, 260)}`); });
        b.page.on('request', (r) => { if (/signInAsUser|signOutAsUser/.test(r.url())) b.asked.push(rel(r.url())); });
        OPEN.push(b);
        return b;
    }
    const quiet = async (p, ms = 700) => { await p.waitForLoadState('load').catch(() => {}); await Promise.race([idle(p).catch(() => {}), sleep(45_000)]); await sleep(ms); };
    async function where(b, name) {
        const p = b.page;
        const {id, s} = await b.snap(name);
        return {snap: id, url: rel(p.url()), title: await p.title().catch(() => null), h1: flat(await p.locator('h1').first().innerText({timeout: 1500}).catch(() => null), 120),
            login: await p.locator('form#login').count(), nav: flat(await p.locator('[data-cy="app-user-nav"] > button').last().innerText({timeout: 1000}).catch(() => null), 120),
            publicUser: flat(await p.locator('#navigationUser').first().innerText({timeout: 700}).catch(() => null), 200),
            windows: await p.locator('[role="dialog"]').evaluateAll((ds) => ds.filter((d) => d.getClientRects().length && getComputedStyle(d).visibility !== 'hidden').map((d) => d.innerText.replace(/\s+/g, ' ').trim().slice(0, 160))).catch(() => []),
            main: flat(s.text && (s.text.main || s.text.body), 350), notices: s.notices};
    }
    async function go(b, url, name) {
        const d0 = b.docs.length;
        await b.page.goto('about:blank').catch(() => {});
        const r = await b.page.goto(url).catch((e) => ({status: () => flat(e.message, 200)}));
        await quiet(b.page);
        return {status: r && r.status(), ...(await where(b, name)), docs: b.docs.slice(d0)};
    }
    const nav = (p) => p.locator('[data-cy="app-user-nav"]').last();
    async function menu(b, name, {close = true} = {}) {
        const p = b.page, n = nav(p);
        if (!(await n.count())) return {absent: true, publicUser: flat(await p.locator('#navigationUser').first().innerText({timeout: 700}).catch(() => null), 200)};
        const o = {button: flat(await n.locator('> button').innerText(), 120)};
        try { await n.locator('> button').click({timeout: 8000}); } catch (e) { return {...o, covered: flat(e.message, 700)}; }
        await n.locator('nav').waitFor({timeout: 8000}).catch(() => {}); await sleep(250);
        o.links = await n.locator('nav a').evaluateAll((as) => as.map((a) => `${a.innerText.replace(/\s+/g, ' ').trim()} → ${(a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')}`));
        o.text = flat(await n.locator('nav').innerText().catch(() => null), 400);
        o.snap = (await b.snap(name)).id;
        if (close) { await n.locator('> button').click().catch(() => {}); await sleep(250); }
        return o;
    }
    // "Logout as": the menu's link by position (0 = after "You are currently logged in as", 1 = after "Edit Profile"), the panel's button, or the public header's
    async function out(b, how, name) {
        const p = b.page, d0 = b.docs.length;
        let el;
        if (how === 'panel') el = p.locator('[data-cy="participant-manager"]').last().getByRole('button', {name: /^Logout as/});
        else if (how === 'public') { const u = p.locator('#navigationUser > li > a').last(); await u.click(); await sleep(500); el = p.locator('#navigationUser li li a').filter({hasText: /Logout as/}); }
        else { await nav(p).locator('> button').click(); await sleep(300); el = nav(p).locator('nav').getByRole('link', {name: /^Logout as/}).nth(how); }
        const o = {count: await el.count(), pressed: flat(await el.first().innerText().catch(() => null), 120)};
        if (!o.count) return o;
        await Promise.all([p.waitForNavigation({timeout: T}).catch(() => {}), el.first().click()]);
        await quiet(p, 1200);
        return {...o, ...(await where(b, name)), docs: b.docs.slice(d0)};
    }
    const labelsOf = (p) => p.getByRole('menuitem').evaluateAll((els) => els.map((e) => e.textContent.trim().replace(/\s+/g, ' ')));

    // a row's menu is closed by its own button (3.5's menus are not reka's, so support/menus.js closeMenu() times out on them)
    const fold = async (p, button) => { await button.click({timeout: 5000}).catch(() => {}); await p.getByRole('menuitem').first().waitFor({state: 'detached', timeout: 5000}).catch(() => {}); await sleep(150); };

    // ── the rows' menus ────────────────────────────────────────────────────────
    async function usersRows(b, name, {need = null} = {}) {
        const list = new UsersListPage(b.page, J);
        await list.goto(); await quiet(b.page);
        const o = {snap: (await b.snap(name)).id, rows: {}};
        const n = await list.rows().count();
        for (let i = 0; i < n; i++) {
            const row = list.rows().nth(i);
            const text = flat(await row.innerText(), 200);
            const who = [...S.users].find((x) => text.includes(em(x))) || (/admin/.test(text) ? 'admin' : text);
            if (need && !need.includes(who)) continue;
            o.rows[who] = await list.menuLabels(row);
        }
        o.loginAs = Object.keys(o.rows).filter((x) => o.rows[x].includes('Login As'));
        o.without = Object.keys(o.rows).filter((x) => !o.rows[x].includes('Login As'));
        return o;
    }
    async function openS(b, id, name, view = 'editorial') {
        const p = b.page;
        await p.goto('about:blank'); await p.goto(wf(id, view)); await quiet(p);
        await p.locator('[role="dialog"]').first().waitFor({timeout: 20_000}).catch(() => {});
        await p.locator('[data-cy="participant-manager"]').last().waitFor({timeout: 8000}).catch(() => {});
        await quiet(p, 900);
        return where(b, name);
    }
    async function blockRows(b, block, name) {
        const p = b.page, box = p.locator(`[data-cy="${block}"]`).last();
        if (!(await box.count())) return {absent: true};
        const o = {rows: {}};
        const more = box.getByRole('button', {name: /More Actions$/});
        const n = await more.count();
        if (block === 'participant-manager') o.items = await box.locator('li').evaluateAll((ls) => ls.map((l) => l.innerText.replace(/\s+/g, ' ').trim()));
        else o.table = await box.locator('tbody tr').evaluateAll((ls) => ls.map((l) => l.innerText.replace(/\s+/g, ' ').trim().slice(0, 160)));
        for (let i = 0; i < n; i++) {
            const label = flat(await more.nth(i).getAttribute('aria-label').catch(() => null) || await more.nth(i).innerText());
            await more.nth(i).click(); await p.getByRole('menuitem').first().waitFor({timeout: 10_000}).catch(() => {});
            o.rows[`${i} ${label}`] = await labelsOf(p);
            if (i === 0 && name) o.snap = (await b.snap(name)).id;
            await fold(p, more.nth(i));
        }
        return o;
    }
    const both = async (b, id, name, view) => ({at: await openS(b, id, name, view), participants: await blockRows(b, 'participant-manager', `${name}-pmenu`), reviewers: await blockRows(b, 'reviewer-manager', `${name}-rmenu`)});

    // ── "Login As" from each place ─────────────────────────────────────────────
    const dialog = (p) => p.getByRole('dialog').filter({hasText: 'Log in as this user?'}).last();
    async function confirm(b, name, press = 'OK') {
        const p = b.page, d = dialog(p);
        await d.waitFor({timeout: 15_000});
        const o = {text: flat(await d.innerText(), 300), buttons: await d.getByRole('button').evaluateAll((els) => els.map((e) => (e.innerText || e.getAttribute('aria-label') || '').trim()))};
        o.snap = (await b.snap(`${name}-dialog`)).id;
        const d0 = b.docs.length, a0 = b.asked.length;
        const button = d.getByRole('button', {name: press, exact: true});
        if (press !== 'OK') { await button.click(); await sleep(1200); await quiet(p); return {...o, dialogLeft: await d.count(), docs: b.docs.slice(d0), asked: b.asked.slice(a0), after: await where(b, `${name}-cancelled`)}; }
        await Promise.all([p.waitForNavigation({timeout: T}).catch(() => {}), button.click()]);
        await quiet(p, 1500);
        return {...o, asked: b.asked.slice(a0), landed: await where(b, `${name}-landed`), docs: b.docs.slice(d0)};
    }
    async function viaUsers(b, x, name, press) {
        const list = new UsersListPage(b.page, J);
        await list.goto(); await quiet(b.page, 300);
        await list.search(un(x)); await quiet(b.page, 400);
        const row = list.row(em(x)).first();
        const labels = await list.menuLabels(row);
        if (!labels.includes('Login As')) return {labels, notOffered: true};
        await list.chooseAction(row, 'Login As');
        return {labels, ...(await confirm(b, name, press))};
    }
    async function viaBlock(b, block, x, name, press) { // on the open workflow
        const p = b.page, box = p.locator(`[data-cy="${block}"]`).last();
        const btn = box.getByRole('button', {name: `${S.names[x]} More Actions`, exact: true}).or(box.locator('tr, li').filter({hasText: S.names[x]}).getByRole('button', {name: /More Actions$/})).first();
        if (!(await btn.count())) return {noRow: true};
        await btn.click(); await p.getByRole('menuitem').first().waitFor({timeout: 10_000});
        const labels = await labelsOf(p);
        const item = p.getByRole('menuitem', {name: 'Login As', exact: true});
        if (!(await item.count())) { await fold(p, btn); return {labels, notOffered: true}; }
        await item.click();
        return {labels, ...(await confirm(b, name, press))};
    }
    const viaPanel = (b, x, name, press) => viaBlock(b, 'participant-manager', x, name, press);
    const viaReviewers = (b, x, name, press) => viaBlock(b, 'reviewer-manager', x, name, press);

    // ── parts and steps ────────────────────────────────────────────────────────
    async function step(name, fn) {
        if (STEPS && !STEPS.test(name)) return;
        const mine = OPEN.length;
        let v;
        try { v = await fn(); } catch (e) { v = {FAILED: String(e.stack || e).split('\n').slice(0, 5).join(' | ').slice(0, 900)}; }
        const crashes = OPEN.slice(mine).flatMap((b) => b.errors), dialogs = OPEN.slice(mine).flatMap((b) => b.dialogs);
        fact(name, {...v, ...(crashes.length ? {crashes} : {}), ...(dialogs.length ? {browserDialogs: dialogs} : {})});
        for (const b of OPEN.splice(mine)) await b.close().catch(() => {});
    }
    const part = async (name, fn) => { if (PARTS.includes(name)) { say(`== ${app.name} ${name}`); await fn(); } };
    async function secondAdmin(fn) { // `ad` is a Site Administrator while fn runs
        const g = sql(app, `SELECT user_group_id FROM user_groups WHERE role_id = 1 LIMIT 1`).trim();
        sql(app, `INSERT INTO user_user_groups (user_group_id, user_id, date_start, masthead) VALUES (${g}, ${S.ids.ad}, now() - interval '1 day', 0)`);
        try { return await fn(); } finally { sql(app, `DELETE FROM user_user_groups WHERE user_group_id = ${g} AND user_id = ${S.ids.ad}`); }
    }

    await part('rows', async () => {
        await secondAdmin(async () => {
            for (const x of ['admin', 'mg', 'ed', 'pe', 'mb', 'me', 'rm'].filter(has)) await step(`rows.${x}`, async () => {
                const b = await sess(x, `rows-${x}`);
                return {users: await usersRows(b, 'users'), s1: await both(b, S.s1, 's1')};
            });
            // what the offer on the second administrator's row leads to
            await step('rows.secondAdminPressed', async () => { const b = await sess('admin', 'rows-ad2'); return viaUsers(b, 'ad', 'ad2'); });
            await step('rows.secondAdminWizard', async () => { const b = await sess('admin', 'rows-ad2w'); return {rows: await gridRows(b, 'grid')}; });
        });
        await step('rows.mePressed', async () => { // a manager here, once a manager elsewhere: the person who works in both
            const b = await sess('me', 'rows-mex'); const o = {users: await viaUsers(b, 'xk', 'me-xk')};
            if (o.users.landed && /Logout as/.test((await menu(b, 'me-xk-menu')).text || '')) o.back = await out(b, 0, 'me-xk-back');
            o.at = await openS(b, S.s1, 'me-s1'); o.panel = await blockRows(b, 'participant-manager', null); return o;
        });
        await step('rows.pastPressed', async () => { // a role once held elsewhere: the list's menu, the panel's
            const b = await sess('mg', 'rows-past'); const o = {users: await usersRows(b, 'users', {need: ['pa', 'xk', 'no', 'pr', 'xr']})};
            await openS(b, S.s1, 's1'); o.panel = await viaPanel(b, 'pa', 'mg-pa');
            if (o.panel.landed) o.back = await out(b, 0, 'mg-pa-back');
            if (!isOPS) { await openS(b, S.s1, 's1r'); o.reviewers = await viaReviewers(b, 'pr', 'mg-pr'); if (o.reviewers.landed) o.reviewersBack = await out(b, 0, 'mg-pr-back'); }
            return o;
        });
        for (const x of ['se', 'ce', 'as', 'sm', 'rv', 'au', 'rd'].filter(has)) await step(`rows.below.${x}`, async () => {
            const b = await sess(x, `below-${x}`);
            return {users: await go(b, cu('/management/settings/access'), 'users'), editorial: await both(b, S.s1, 's1'), mine: await both(b, S.s1, 's1-mine', 'mySubmissions'),
                ...(x === 'rv' ? {review: await go(b, cu(`/reviewer/submission/${S.s1}`), 'review')} : {}), buttons: await b.page.getByRole('button', {name: /Login As/}).count()};
        });
    });

    // Administration › the hosted list › the context's "Settings wizard" › "Users"
    async function openGrid(b) {
        const h = new HostedContextsPage(b.page, {hostedLabel: isOMP ? 'Hosted Presses' : isOPS ? 'Hosted Servers' : 'Hosted Journals'});
        await b.page.goto(app.url(`/index.php/index/admin/wizard/${S.ctxId}`)); await quiet(b.page);
        const g = await h.openWizardTab('Users');
        await quiet(b.page);
        return g;
    }
    async function gridRows(b, name) {
        const g = await openGrid(b), o = {rows: {}};
        for (const x of [...S.users, 'admin']) {
            const text = x === 'admin' ? 'admin@' : em(x);
            const row = g.row(text);
            if (!(await row.count())) { o.rows[x] = 'no row'; continue; }
            o.rows[x] = await g.actionLabels(text).catch((e) => flat(e.message, 150));
        }
        o.snap = (await b.snap(name)).id;
        return o;
    }

    await part('deny', async () => {
        const addr = {};
        await step('deny.address', async () => {
            const b = await sess('admin', 'deny-addr');
            const r = await viaUsers(b, 'au', 'admin-au');
            const back = await out(b, 0, 'back');
            await openS(b, S.s1, 's1');
            const r2 = await viaPanel(b, 'au', 'admin-au-panel');
            return {list: r.asked, listDocs: r.docs, panel: r2.asked, panelDocs: r2.docs, back: back.url};
        });
        const as = (x) => cu(`/login/signInAsUser/${typeof x === 'number' ? x : S.ids[x]}`);
        addr.as = as;
        const typed = async (b, x, name) => {
            const o = await go(b, as(x), name);
            const m = await menu(b, `${name}-menu`);
            o.worn = /You are currently logged in as/.test(m.text || '') || /Logout as/.test(o.publicUser || ''); o.menu = m.text || m.publicUser;
            if (!o.login && !o.worn) { const h = await go(b, cu('/user/profile'), `${name}-still`); o.still = h.nav || h.url; }
            return o;
        };
        for (const x of ['se', 'ce', 'as', 'sm', 'rv', 'au', 'rd'].filter(has)) await step(`deny.below.${x}`, async () => {
            const b = await sess(x, `deny-${x}`);
            const o = {journal: await typed(b, x === 'rd' ? 'au' : 'rd', 'journal')};
            o.site = await go(b, app.url(`/index.php/index/login/signInAsUser/${S.ids.rd}`), 'site');
            return o;
        });
        for (const [x, targets] of Object.entries({mg: ['xk', ...(isOPS ? [] : ['xr']), 'admin', 'mg', 'pa', 'no', 'dis', 99999999, ...(isOPS ? [] : ['pr'])], ed: ['xk', 'au'], pe: ['xk', 'au'], mb: ['xk'], me: ['xk'], admin: ['admin', 99999999]})) {
            if (has(x)) for (const y of targets) if (typeof y === 'number' || has(y)) await step(`deny.manager.${x}.${typeof y === 'number' ? 'nobody' : y}`, async () => {
                const b = await sess(x, `deny-${x}-${typeof y === 'number' ? 'nobody' : y}`);
                const o = await typed(b, y, 'typed');
                const body = await go(b, as(y), 'again');
                o.links = await b.page.locator('main a, .page a').evaluateAll((els) => els.map((a) => `${a.innerText.replace(/\s+/g, ' ').trim()} → ${(a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')}`)).catch(() => []);
                o.full = flat(await b.page.locator('body').innerText(), 1500); o.again = body.url;
                const link = b.page.getByRole('link', {name: 'All Enrolled Users'});
                if (await link.count()) { await link.first().click(); await quiet(b.page); o.backLink = await where(b, 'backlink'); }
                return o;
            });
        }
        await step('deny.secondAdmin', async () => secondAdmin(async () => { const b = await sess('admin', 'deny-ad2'); return typed(b, 'ad', 'typed'); }));
        await step('deny.signedOut', async () => {
            const b = await sess('rd', 'deny-out');
            await b.page.context().clearCookies();
            return {typed: await go(b, as('au'), 'typed')};
        });
    });

    await part('enter', async () => {
        await step('enter.cancel', async () => {
            const b = await sess('mg', 'enter-cancel');
            const o = {users: await viaUsers(b, 'au', 'users', 'Cancel'), menu: await menu(b, 'users-menu')};
            await openS(b, S.s1, 's1'); o.panel = await viaPanel(b, 'au', 'panel', 'Cancel');
            if (!isOPS) { await openS(b, S.s1, 's1b'); o.reviewers = await viaReviewers(b, 'rv', 'reviewers', 'Cancel'); }
            o.menuAfter = await menu(b, 'after-menu');
            return o;
        });
        for (const [x, y] of [...['au', 'se', 'ce', 'as', 'rv', 'rd', 'sm', 'ed', 'pe', 'dis', 'fl', 'no'].map((y) => ['mg', y]), ['admin', 'mg'], ['admin', 'dis'], ['ed', 'au'], ['pe', 'au']]) {
            if (has(x) && has(y)) await step(`enter.${x}.${y}`, async () => {
                const b = await sess(x, `enter-${x}-${y}`);
                const o = {in: await viaUsers(b, y, 'in')};
                if (!o.in.landed) return o;
                o.menu = await menu(b, 'menu');
                if (o.menu.absent) { // the public site: a Reader's home
                    await b.page.locator('#navigationUser > li > a').last().click().catch(() => {}); await sleep(500); o.publicOpen = (await b.snap('public-menu')).id;
                    o.publicLinks = await b.page.locator('#navigationUser a').evaluateAll((as) => as.map((a) => `${a.innerText.replace(/\s+/g, ' ').trim()} → ${(a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')}`));
                    await b.page.locator('#navigationUser > li > a').last().click().catch(() => {}); await sleep(400);
                    o.back = await out(b, 'public', 'back');
                } else o.back = await out(b, 1, 'back');
                o.menuBack = await menu(b, 'back-menu');
                return o;
            });
        }
        if (!isOPS) for (const x of ['mg', 'admin']) await step(`enter.reviewers.${x}`, async () => {
            const b = await sess(x, `enter-rev-${x}`);
            const o = {at: await openS(b, S.s1, 's1')};
            o.in = await viaReviewers(b, 'rv', 'rv'); o.menu = await menu(b, 'rv-menu');
            o.review = await go(b, cu(`/reviewer/submission/${S.s1}`), 'rv-review'); o.reviewMenu = await menu(b, 'rv-review-menu');
            o.back = await out(b, 0, 'rv-back');
            return o;
        });
    });

    await part('flow', async () => {
        for (const x of ['mg', 'admin', 'ed', 'pe'].filter(has)) await step(`flow.${x}`, async () => {
            const b = await sess(x, `flow-${x}`), p = b.page, o = {};
            o.before = await openS(b, S.s1, 's1');
            o.au = await viaPanel(b, 'au', 'au'); // td5
            o.auMenu = await menu(b, 'au-menu');
            o.auPanel = await blockRows(b, 'participant-manager', null);
            o.auBack = await out(b, 0, 'au-back');
            o.auBackMenu = await menu(b, 'au-back-menu');
            o.auBackPanel = await blockRows(b, 'participant-manager', null);
            await openS(b, S.s1, 's1b');
            o.se = await viaPanel(b, 'se', 'se');
            o.sePanel = await blockRows(b, 'participant-manager', 'se-panel');
            o.seMenu = await menu(b, 'se-menu');
            if (x === 'mg') await loc(p, 'Participants panel: "Logout as {full name}"', p.locator('[data-cy="participant-manager"]').last().getByRole('button', {name: /^Logout as/}));
            // another page of the same submission first
            const page = p.getByRole('link', {name: isOPS ? 'Contributors' : 'Title & Abstract', exact: true}).first();
            await page.click().catch(() => {}); await quiet(p); o.sePage = await where(b, 'se-page');
            await openS(b, S.s1, 's1c');
            o.seBack = await out(b, 'panel', 'se-back');
            o.seBackMenu = await menu(b, 'se-back-menu');
            return o;
        });
        await step('flow.elsewhere', async () => { // "Login As" from Users & Roles; "Logout as" on the list, on a profile, on a workflow opened from the list, on the wizard, on the public site
            const b = await sess('mg', 'flow-else'), p = b.page, o = {};
            o.in = (await viaUsers(b, 'au', 'au1')).landed; o.list = await out(b, 1, 'from-list');
            await viaUsers(b, 'au', 'au2'); await go(b, cu('/user/profile'), 'profile'); o.profile = await out(b, 0, 'from-profile');
            await viaUsers(b, 'au', 'au3'); await go(b, cu('/dashboard/mySubmissions'), 'mysubs');
            await p.getByRole('row').filter({hasText: `K3 First ${t}`}).getByRole('button', {name: 'View', exact: true}).first().click(); await quiet(p, 1200);
            o.workflowAt = await where(b, 'wf-from-list'); o.workflowMenu = await menu(b, 'wf-from-list-menu'); o.workflow = await out(b, 1, 'from-workflow');
            await viaUsers(b, 'au', 'au4'); await go(b, cu(`/submission?id=${S.own}`), 'wizard'); o.wizard = await out(b, 0, 'from-wizard');
            await viaUsers(b, 'au', 'au5'); await go(b, cu('/index'), 'public'); o.public = await out(b, 'public', 'from-public');
            await viaUsers(b, 'au', 'au6'); await go(b, app.url('/index.php/index/user/profile'), 'site'); o.siteMenu = await menu(b, 'site-menu'); o.site = await out(b, 0, 'from-site');
            return o;
        });
    });

    await part('outaddr', async () => {
        const plain = cu('/login/signOutAsUser'), withS = `${plain}?redirectUrl=${encodeURIComponent(wf(S.s1))}`;
        await step('outaddr.signedOut', async () => {
            const b = await sess('rd', 'outaddr-out'); await b.page.context().clearCookies();
            const o = {plain: await go(b, plain, 'plain'), withSubmission: await go(b, withS, 'with')};
            return o;
        });
        for (const x of ['mg', 'au']) await step(`outaddr.notImpersonating.${x}`, async () => { const b = await sess(x, `outaddr-${x}`); return {plain: await go(b, plain, 'plain'), menu: await menu(b, 'plain-menu')}; });
        for (const x of ['admin', 'mg']) await step(`outaddr.typedSignOut.${x}`, async () => {
            const b = await sess(x, `outaddr-type-${x}`), o = {};
            await go(b, cu('/dashboard/editorial'), 'own');
            const m = await menu(b, 'own-menu'); o.copied = m.links.find((l) => /^Logout →/.test(l));
            await viaUsers(b, 'au', 'au'); const w = await menu(b, 'au-menu'); o.whileWorn = w.links;
            o.typed = await go(b, app.url(o.copied.split('→ ')[1]), 'typed');
            o.asSelf = await go(b, cu('/management/settings/access'), 'after-users'); o.asAuthor = await go(b, cu('/dashboard/mySubmissions'), 'after-mysubs');
            return o;
        });
    });

    await part('wizard', async () => {
        await step('wizard.rows', async () => { const b = await sess('admin', 'wiz-rows'); return gridRows(b, 'grid'); });
        for (const y of ['mg', 'au', 'rd']) await step(`wizard.${y}`, async () => {
            const b = await sess('admin', `wiz-${y}`), o = {};
            const g = await openGrid(b);
            if (y === 'mg') { await g.chooseAction(em(y), 'Login As'); o.cancel = await confirm(b, 'cancel', 'Cancel'); }
            const g2 = await openGrid(b);
            await g2.chooseAction(em(y), 'Login As'); Object.assign(o, await confirm(b, 'in'));
            o.menu = await menu(b, 'menu');
            o.administration = await go(b, app.url(`/index.php/index/admin/wizard/${S.ctxId}`), 'worn-wizard');
            await go(b, app.url('/index.php/index/user/profile'), 'worn-site');
            o.back = await out(b, 0, 'back'); o.backMenu = await menu(b, 'back-menu');
            return o;
        });
    });

    await part('second', async () => {
        const mid = isOPS ? 'mg' : 'ed';
        await step('second.offers', async () => {
            const b = await sess('admin', 'second-offers'), o = {};
            o.first = (await viaUsers(b, mid, 'first')).landed;
            o.users = await usersRows(b, 'users'); o.s1 = await both(b, S.s1, 's1');
            return o;
        });
        await step('second.offersToSectionEditor', async () => {
            const b = await sess('admin', 'second-se'), o = {};
            o.first = (await viaUsers(b, 'se', 'first')).landed; o.s1 = await both(b, S.s1, 's1'); o.users = await go(b, cu('/management/settings/access'), 'users');
            return o;
        });
        for (const [how, y] of [['panel', 'au'], ...(isOPS ? [] : [['reviewers', 'rv']]), ['users', 'au']]) await step(`second.${how}`, async () => {
            const b = await sess('admin', `second-${how}`), o = {};
            o.first = (await viaUsers(b, mid, 'first')).landed; o.firstMenu = await menu(b, 'first-menu');
            if (how !== 'users') await openS(b, S.s1, 's1');
            o.second = how === 'panel' ? await viaPanel(b, y, 'second') : how === 'reviewers' ? await viaReviewers(b, y, 'second') : await viaUsers(b, y, 'second');
            o.secondMenu = await menu(b, 'second-menu');
            o.out = await out(b, 0, 'out'); o.outMenu = await menu(b, 'out-menu');
            o.outAgain = await go(b, cu('/login/signOutAsUser'), 'out-again'); // the address again: a way back?
            if (how === 'users') { // "Logout", then one's own password
                await nav(b.page).locator('> button').click(); await sleep(300);
                await Promise.all([b.page.waitForNavigation({timeout: T}).catch(() => {}), nav(b.page).getByRole('link', {name: 'Logout', exact: true}).click()]); await quiet(b.page);
                o.loggedOut = await where(b, 'logged-out'); await signIn(b.page, 'admin', {contextPath: J}); await quiet(b.page); o.own = await menu(b, 'own-menu');
            }
            return o;
        });
    });

    await part('log', async () => {
        const mails = async (to, since) => { const r = await app.mail._search({to, since}); const o = []; for (const m of r.messages || []) { const f = await app.mail.fullMessage(m.ID); o.push({subject: m.Subject, from: m.From, replyTo: f.ReplyTo, text: flat(f.Text, 700)}); } return o; };
        const readLog = async (b, id, name) => {
            const p = b.page;
            await openS(b, id, `${name}-wf`);
            await p.getByRole('button', {name: 'Activity Log', exact: true}).first().click();
            const top = p.getByRole('dialog').last();
            await top.locator('tr.gridRow').first().waitFor({timeout: T}); await quiet(p, 900);
            const o = {snap: (await b.snap(name)).id, tabs: await top.getByRole('tab').allInnerTexts()};
            o.lines = await top.locator('tr.gridRow').evaluateAll((rows) => rows.map((tr) => { const c = tr.cloneNode(true); c.querySelectorAll('script, a.show_extras').forEach((e) => e.remove()); return [...c.querySelectorAll('td')].map((d) => d.textContent.replace(/\s+/g, ' ').trim()).join(' | '); }));
            const notes = top.getByRole('tab', {name: 'Notes', exact: true});
            if (await notes.count()) { await notes.click(); await quiet(p, 900); o.notesSnap = (await b.snap(`${name}-notes`)).id; o.notes = flat(await top.innerText(), 700); }
            return o;
        };
        const L = S.log || {};
        await step('log.submit', async () => {
            const b = await sess('admin', 'log-submit'), o = {};
            o.in = (await viaUsers(b, 'au', 'au')).landed;
            const since = new Date(Date.now() - 1000);
            const st = await K.start(b, `K3 Worn ${t}`); o.id = st.id;
            await K.loaded(b.page);
            for (let i = 0; i < 6 && (await K.curStep(b.page)) !== 'Upload Files'; i++) { if ((await K.curStep(b.page)) === 'Details') await K.abstractIfEmpty(b.page); await K.next(b.page); } // every step's markup is on the page from the start, so only the step says where it is
            o.file = isOPS ? await K.addGalley(b, 'PDF') : await K.uploadFile(b.page);
            o.path = await K.toReview2(b.page, 'Review');
            o.submit = await K.pressSubmit(b, 'worn');
            S.log = {id: o.id}; fs.writeFileSync(statePath, JSON.stringify(S, null, 1));
            o.back = await out(b, 0, 'back');
            await sleep(2500); o.mail = await mails(em('au'), since);
            return o;
        });
        await step('log.own', async () => { // the other end: the Author, signed in as themselves
            const b = await sess('au', 'log-own'), o = {}, since = new Date(Date.now() - 1000);
            o.path = (await K.openAt(b, S.own)).path; o.submit = await K.pressSubmit(b, 'own');
            await sleep(2500); o.mail = await mails(em('au'), since);
            return o;
        });
        await step('log.decide', async () => {
            const id = S.log.id, b = await sess('admin', 'log-decide'), p = b.page, o = {id}, who = isOPS ? 'se' : 'ed';
            o.in = (await viaUsers(b, who, 'in')).landed;
            o.at = await openS(b, id, 'wf');
            // a note first, on "Activity Log" › "Notes"
            await p.getByRole('button', {name: 'Activity Log', exact: true}).first().click();
            const top = p.getByRole('dialog').last(); await top.locator('tr.gridRow').first().waitFor({timeout: T}); await quiet(p);
            const notes = top.getByRole('tab', {name: 'Notes', exact: true});
            if (await notes.count()) {
                await notes.click(); await quiet(p, 900);
                const area = top.locator('textarea[id^="newNote"]').first(); const id2 = await area.getAttribute('id').catch(() => null);
                if (id2 && await p.locator(`[id="${id2}_ifr"]`).count()) await p.frameLocator(`[id="${id2}_ifr"]`).locator('body').fill('A note typed while impersonating.'); else await area.fill('A note typed while impersonating.');
                await top.locator('form#newNoteForm button[type="submit"], form#newNoteForm .submitFormButton').first().click(); await quiet(p, 1500);
                o.note = flat(await top.innerText(), 600); o.noteSnap = (await b.snap('note')).id;
            }
            await openS(b, id, 'wf2');
            const since = new Date(Date.now() - 1000);
            await p.getByRole('button', {name: 'Decline Submission', exact: true}).first().click();
            await p.waitForURL(/decision\/record/, {timeout: 45_000}); await quiet(p, 1500);
            o.steps = [];
            for (let i = 0; i < 6; i++) {
                await p.locator('.composer__loadingTemplateMask').first().waitFor({state: 'detached', timeout: 20_000}).catch(() => {}); await quiet(p, 1500);
                const w = await where(b, `step${i + 1}`); o.steps.push({h1: w.h1, main: w.main});
                o.body = o.body || flat(await p.locator('iframe').first().contentFrame().locator('body').innerText({timeout: 3000}).catch(() => null), 900);
                const rec = p.getByRole('button', {name: 'Record Decision', exact: true});
                if (await rec.isVisible().catch(() => false)) { await rec.click(); await quiet(p, 3000); break; }
                await p.getByRole('button', {name: 'Continue', exact: true}).click();
            }
            o.recorded = await where(b, 'recorded');
            await openS(b, id, 'wf3'); o.back = await out(b, 'panel', 'back'); if (!o.back.count) o.back = await out(b, 0, 'back');
            await sleep(2500); o.mail = await mails(em('au'), since);
            return o;
        });
        await step('log.read', async () => { const b = await sess('mg', 'log-read'); return {worn: await readLog(b, S.log.id, 'worn'), own: await readLog(b, S.own, 'own')}; });
        void L;
    });

    await part('rehash', async () => {
        const cost = (x) => sql(app, `SELECT substr(password, 1, 7) FROM users WHERE username = '${un(x)}'`).trim();
        const elsewhere = async (x, name) => { const b = await sess(x, name); await quiet(b.page); return where(b, 'in'); };
        const phone = (x) => sql(app, `SELECT COALESCE(phone, 'NULL') FROM users WHERE username = '${un(x)}'`).trim();
        const contact = async (b, x, number, name) => {
            const p = b.page, f = p.locator('form#contactForm');
            await p.goto('about:blank'); await p.goto(cu('/user/profile/contact')); await quiet(p); if (!(await f.isVisible().catch(() => false))) await p.getByRole('tab', {name: 'Contact', exact: true}).or(p.getByRole('link', {name: 'Contact', exact: true})).first().click();
            await f.waitFor({timeout: T}); await quiet(p);
            await f.locator('select[name="country"]').selectOption('IS'); await f.locator('input[name^="phone"]').first().fill(number); await b.page.keyboard.press('Tab');
            return (await b.snap(name)).id;
        };
        const save = async (b, name) => {
            const p = b.page, d0 = b.docs.length, sent = []; const on = (r) => sent.push(`${r.request().method()} ${r.status()} ${rel(r.url()).slice(0, 200)}`); p.on('response', on);
            await p.locator('form#contactForm').getByRole('button', {name: 'Save', exact: true}).click(); await sleep(6000); p.off('response', on);
            const notices = await p.locator('.pkpNotification').allInnerTexts().catch(() => []);
            const s = await Promise.race([where(b, name), sleep(60_000).then(() => ({snapshot: 'timed out'}))]);
            return {sent, notices, docs: b.docs.slice(d0), typed: await p.locator('form#contactForm input[name^="phone"]').first().inputValue({timeout: 2000}).catch(() => null), formErrors: await p.locator('form#contactForm .error:visible, form#contactForm .notifyFormError:visible').allInnerTexts().catch(() => []), ...s};
        };
        await step('rehash.contact', async () => {
            const b = await sess('mg', 'rehash-contact'), o = {before: cost('f1')};
            o.in = (await viaUsers(b, 'f1', 'f1')).landed; o.menu = (await menu(b, 'f1-menu')).text;
            await contact(b, 'f1', '555-0101', 'typed'); o.elsewhere = await elsewhere('f1', 'rehash-contact-f1'); o.after = cost('f1');
            o.save = await save(b, 'saved'); o.stored = phone('f1');
            o.next = await go(b, cu('/user/profile/contact'), 'next');
            o.managerAddress = await go(b, cu('/management/settings/access'), 'next-users');
            // again, the password now in the current form
            await signIn(b.page, un('mg'), {contextPath: J}); await quiet(b.page);
            await viaUsers(b, 'f1', 'again'); await contact(b, 'f1', '555-0102', 'again-typed'); o.elsewhere2 = await elsewhere('f1', 'rehash-contact-f1b');
            o.save2 = await save(b, 'again-saved'); o.stored2 = phone('f1'); o.next2 = await go(b, cu('/user/profile/contact'), 'again-next'); o.menu2 = (await menu(b, 'again-menu')).text; o.back2 = await out(b, 0, 'again-back');
            return o;
        });
        await step('rehash.wizard', async () => {
            const b = await sess('mg', 'rehash-wizard'), p = b.page, o = {before: cost('f2')};
            await viaUsers(b, 'f2', 'f2'); await K.open(b, S.draft); await K.typeRich(p, K.TITLE(), `K3 Draft ${t} retitled`).catch(async (e) => { o.typeError = flat(e.message, 200); });
            await sleep(500); o.typed = (await b.snap('typed')).id; o.elsewhere = await elsewhere('f2', 'rehash-wizard-f2'); o.after = cost('f2');
            const t0 = Date.now(); await p.getByRole('button', {name: 'Save for Later', exact: true}).last().click(); await sleep(8000);
            o.sent = b.brief(t0); o.at = await Promise.race([where(b, 'pressed'), sleep(60_000).then(() => 'timed out')]);
            o.stored = sql(app, `SELECT ps.setting_value FROM publication_settings ps JOIN publications p ON p.publication_id = ps.publication_id WHERE p.submission_id = ${S.draft} AND ps.setting_name = 'title'`).trim();
            o.next = await go(b, cu('/dashboard/mySubmissions'), 'next');
            return o;
        });
        await step('rehash.logoutAs', async () => {
            const b = await sess('mg', 'rehash-out'), o = {before: cost('f3')};
            await viaUsers(b, 'f3', 'f3'); o.elsewhere = await elsewhere('f3', 'rehash-out-f3'); o.after = cost('f3');
            o.out = await out(b, 1, 'out'); o.next = await go(b, cu('/dashboard/editorial'), 'next');
            return o;
        });
    });

    await part('history', async () => {
        await step('history.page', async () => {
            const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'k3-hist-')), o = {};
            const c = await chromium.launchPersistentContext(dir, {channel: 'chromium', headless: true, baseURL: app.baseURL, viewport: {width: 1280, height: 900}});
            try {
                const p = await c.newPage(), b = {page: p, docs: [], asked: [], snap: async (n) => { const s = await screen(p); record(`history-${n}`, s); await shot(p, `history-${n}`); return {id: `history-${n}`, s}; }};
                p.on('request', (r) => { if (/signInAsUser/.test(r.url())) b.asked.push(rel(r.url())); });
                await signIn(p, un('mg'), {contextPath: J}); await quiet(p);
                o.in = await viaUsers(b, 'au', 'au');
                const h = await c.newPage(); await h.goto('chrome://history/').catch((e) => { o.chromePage = flat(e.message, 200); }); await sleep(2500);
                await h.screenshot({path: outFile('history-chrome.png').replace(/\.json$/, '')}).catch(() => {});
                o.items = await h.evaluate(() => { const out = []; const walk = (r) => { for (const e of r.querySelectorAll('*')) { if (e.id === 'link' || e.tagName === 'A') out.push(`${(e.textContent || '').trim().slice(0, 80)} → ${e.href}`); if (e.shadowRoot) walk(e.shadowRoot); } }; walk(document); return out; }).catch((e) => flat(e.message, 200));
            } finally { await c.close(); }
            const db = path.join(dir, 'Default', 'History');
            const {execFileSync} = require('child_process');
            try { o.visits = execFileSync('python3', ['-c', 'import sqlite3,sys\nfor u,h,t in sqlite3.connect(sys.argv[1]).execute("select u.url,u.hidden,v.transition from visits v join urls u on u.id=v.url order by v.id"): print(u.split("index.php")[-1][:110],"hidden",h,"chain_end",bool(t&0x20000000),"redirect",bool(t&0xC0000000))', db]).toString().trim().split('\n'); } catch (e) { o.visits = flat(e.message, 300); }
            fs.rmSync(dir, {recursive: true, force: true});
            return o;
        });
        await step('history.firefox', async () => { // Firefox lists no visit it marks hidden
            const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'k3-histf-')), o = {};
            const c = await firefox.launchPersistentContext(dir, {headless: true, baseURL: app.baseURL, viewport: {width: 1280, height: 900}, firefoxUserPrefs: {'places.history.enabled': true, 'browser.privatebrowsing.autostart': false}});
            try {
                const p = await c.newPage(), b = {page: p, docs: [], asked: [], snap: async (n) => ({id: n, s: await screen(p)})};
                p.on('request', (r) => { if (/signInAsUser/.test(r.url())) b.asked.push(rel(r.url())); });
                await signIn(p, un('mg'), {contextPath: J}); await quiet(p);
                const r = await viaUsers(b, 'au', 'au'); o.asked = r.asked; o.landed = r.landed.url; await sleep(3000);
            } finally { await c.close(); }
            const {execFileSync} = require('child_process');
            try { o.visits = execFileSync('python3', ['-c', 'import sqlite3,sys\nfor u,h,t in sqlite3.connect(sys.argv[1]).execute("select p.url,p.hidden,v.visit_type from moz_historyvisits v join moz_places p on p.id=v.place_id order by v.id"): print(u.split("index.php")[-1][:110],"hidden",h,"type",t)', path.join(dir, 'places.sqlite')]).toString().trim().split('\n'); } catch (e) { o.visits = flat(e.message, 300); }
            fs.rmSync(dir, {recursive: true, force: true});
            return o;
        });
        await step('history.editAddress', async () => { // where a manager can read a person's number without "Login As"
            const b = await sess('mg', 'history-edit'), list = new UsersListPage(b.page, J);
            await list.goto(); await quiet(b.page, 300); await list.search(un('xk')); await quiet(b.page, 400);
            await list.chooseAction(list.row(em('xk')).first(), 'Edit'); await quiet(b.page, 1200);
            return {id: S.ids.xk, at: await where(b, 'edit')};
        });
    });

    if (isOPS) await part('plain', async () => {
        await step('plain.window', async () => {
            const q = `${t}q`;
            await app.api.createContext({tag: q, context: {name: `U01 K3 Plain ${q}`, contactName: 'K3 Contact', contactEmail: `${q}c@mail.test`}, users: [{username: `${q}m`, roles: ['manager'], givenName: 'Mia', familyName: 'Plain'}, {username: `${q}a`, roles: ['author'], givenName: 'Ann', familyName: 'Plain'}]});
            const s = await app.api.createSubmission({tag: `${q}s`, context: q, submitter: `${q}a`, title: `K3 Plain ${q}`, abstract: 'An abstract.'});
            const b = await K.session(`${q}m`, q, 'plain'); b.docs = []; b.asked = []; OPEN.push(b);
            const p = b.page, o = {limit: sql(app, `SELECT section_id, COALESCE(abstract_word_count::text, 'NULL') FROM sections WHERE server_id = (SELECT server_id FROM servers WHERE path = '${q}')`)};
            await p.goto(app.url(`/index.php/${q}/dashboard/editorial?workflowSubmissionId=${s.submissionId}`)); await quiet(p, 1500);
            o.mgr = await where(b, 'mgr');
            S.names.pa_ = 'Ann Plain'; o.in = await viaPanel(b, 'pa_', 'ann'); o.menu = await menu(b, 'ann-menu');
            const ok = p.getByRole('dialog', {name: 'Error', exact: true}).getByRole('button', {name: 'OK', exact: true});
            if (await ok.count()) { await ok.first().click(); await quiet(p); o.afterOk = await where(b, 'after-ok'); o.menuAfterOk = await menu(b, 'after-ok-menu'); }
            o.back = await out(b, 0, 'back').catch((e) => flat(e.message, 300));
            return o;
        });
    });
    void launch;
});
