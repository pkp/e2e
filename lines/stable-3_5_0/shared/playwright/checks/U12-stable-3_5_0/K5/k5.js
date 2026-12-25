// U12 on stable-3_5_0, claim check chunk K5 (2026-12-25): being told about a new announcement (the notification,
// the "New Announcement" email, the queued jobs, the Notifications tab's row), the announcement feed {OJS}, the
// programming interface, and what an add, edit and delete write to the server's error log.
// Spec: lines/stable-3_5_0/docs/specs/U12-announcements.md — Actors rows 6-7, Fields ("Send Email", the feed plugin's
// window), Rules 17-19, Side effects, Settings bullets 8-10; register A7, A14, A15, A16, A19, A20, retired A23; open
// questions td4, td10, td11. No assertions: the script records, the reader judges.
//
// Two scripts make the chunk; run both, twice each:
//   1. main's kept script, unchanged, for the defaults of the row, the registration's box, the live-at-once read, the
//      email template's window, the French journal's email, the feed as found and the OMP/OPS controls (RESEED=1, since
//      it keeps a state file per output folder):
//   for R in s1 s2; do for A in ojs omp ops; do
//     RESEED=1 PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U12-stable-3_5_0 PROBE_AGENT=rrK5 PROBE_RUN=$R \
//       bin/app-lock.sh shared $A -- node bin/probe.js $A shared/playwright/checks/U12/K5/k5.js
//   2. this one, for what that one leaves out:
//     PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U12-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=$R [PART=levels,cross,…] \
//       bin/app-lock.sh shared $A -- node bin/probe.js $A lines/stable-3_5_0/shared/playwright/checks/U12-stable-3_5_0/K5/k5.js
//   done; done
//
// Every part seeds its own contexts on the fleet (tag prefix u12k5) and is then driven on one copy of the install (the
// kit's ownServer), where this script alone queues and runs jobs; nothing of the fleet but the new contexts changes.
// After a run, grep own-server-<run>-<app>.log for "Failed to listen". Facts: k5-facts-<run>-<app>.json, one key per
// part; snapshots k5-<name>-<run>-<app>.json/.png.
//   levels  one account per permission level, one with two roles, one with an ended role, a disabled one, one of
//           another journal: who is notified and mailed, by whom, with a title alone, unticked, on an edit; what each
//           sees afterwards; the Site Administrator with no role (ended by SQL)
//   cross   td4: the row turned off in another journal or on the site-level profile, then put back
//   queue   the number of jobs; an announcement deleted before they run, try by try; "View Failed Jobs"
//   api     td11, A19, A20: what the panel requests, _href, an add by program, the server's log
//   french  A14: the email of a French journal, before and after the template's French text is typed
//   runner  (alone in its own process: PART=runner) the same French journal on a copy that runs its jobs on page loads
//           (`job_runner = On`): which language the email's link opens, by the language of the pages loaded
//   feed    {OJS} A7, A15, A16, td10, Rule 18: the box, the feed links, the window, the order, the limit, the switches
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql, cli, ownServer, apiAs} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r0';
const ALL = ['levels', 'cross', 'queue', 'api', 'french', 'feed'];
const PARTS = (process.env.PART || ALL.join(',')).split(',').map((s) => s.trim()).filter(Boolean);
const on = (p) => PARTS.includes(p);
if (on('runner') && PARTS.length > 1) throw new Error('PART=runner runs alone: its copy of the install has another config');
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const day = (n) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10);
const FEEDS = ['atom', 'rss2', 'rss'];
const GW = '/gateway/plugin/AnnouncementFeedGatewayPlugin';
const JOBS = 'lib/pkp/tools/jobs.php';

/** Helpers bound to one page of the copy. */
function kit(app, page) {
    const dialogs = [];
    page.on('dialog', async (d) => { dialogs.push({t: Date.now(), type: d.type(), msg: d.message()}); await d.accept().catch(() => {}); });
    const K = {
        page,
        cu: (ctx, p = '') => app.url(`/index.php/${ctx}${p}`),
        since: (t0) => dialogs.filter((x) => x.t >= t0).map(({t, ...x}) => x),
        async as(u, ctx) { if (!u) { await signOut(page).catch(() => {}); return; } await signIn(page, u, {contextPath: ctx}); await idle(page).catch(() => {}); },
        async snap(name, extra = {}) {
            let s; try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300)}; }
            record(`k5-${name}`, {...s, ...extra}); await shot(page, `k5-${name}`).catch(() => {}); return s;
        },
        async go(ctx, p = '') { const r = await page.goto(K.cu(ctx, p)).catch(() => null); await idle(page).catch(() => {}); return r ? r.status() : null; },
        async what() {
            const text = await page.locator('body').innerText().catch(() => ''); const u = page.url();
            const h1 = (await page.locator('h1').allInnerTexts().catch(() => [])).map((x) => flat(x, 100)).filter(Boolean).join(' / ');
            return `${/\/login(\?|$)/.test(u) ? 'LOGIN' : /The current role does not have access/.test(text) ? 'DENIED' : /404 Not Found/i.test(text) ? '404' : `H1:${h1}`} ${rel(u)}`;
        },
        panel: () => page.locator('main .listPanel').first(),
        async openPage(ctx) { const code = await K.go(ctx, '/management/settings/announcements'); await K.panel().waitFor({timeout: T}); await idle(page).catch(() => {}); return code; },
        rows: () => K.panel().locator('.listPanel__itemTitle').allInnerTexts().then((x) => x.map((y) => flat(y))),
        row: (title) => page.locator('main .listPanel__item').filter({has: page.locator('.listPanel__itemTitle', {hasText: title})}).first(),
        dlg: () => page.locator('[role="dialog"]:visible').last(),
        async closed() { for (let i = 0; i < 40 && (await page.locator('[role="dialog"]:visible').count()); i++) await sleep(250); await sleep(600); return !(await page.locator('[role="dialog"]:visible').count()); },
        async mce(id, text) {
            await page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: T});
            await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click();
            await page.keyboard.press('Control+a'); await page.keyboard.press('Delete'); if (text) await page.keyboard.type(text); await sleep(300);
        },
        /** Fills the open panel and presses "Save". `email` true or false sets the box; undefined leaves it. */
        async fillAndSave({title, short, full, expiry, email, locale = 'en', shotName}) {
            const d = K.dlg(); await d.locator('input[name^="title"]').first().waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(300);
            if (title !== undefined) await d.locator(`input[name="title-${locale}"]`).fill(title);
            if (short) await K.mce(`announcement-descriptionShort-control-${locale}`, short);
            if (full) await K.mce(`announcement-description-control-${locale}`, full);
            if (expiry !== undefined) await d.locator('input[name="dateExpire"]').fill(expiry);
            const box = d.getByRole('checkbox', {name: /Send an email about this to all registered users/});
            const boxBefore = (await box.count()) ? await box.isChecked() : null;
            if (email !== undefined) await box.setChecked(email);
            if (shotName) await K.snap(shotName);
            const w = page.waitForResponse((r) => /\/api\/v1\/announcements(\/|\?|$)/.test(r.url()) && r.request().method() === 'POST', {timeout: 20_000}).catch(() => null);
            await d.getByRole('button', {name: 'Save', exact: true}).click();
            const r = await w; const gone = await K.closed(); await idle(page).catch(() => {});
            const body = r ? await r.json().catch(() => ({})) : {};
            const posted = r ? decodeURIComponent(r.request().postData() || '').match(/sendEmail=[^&]*/) : null;
            return {http: r ? r.status() : null, closed: gone, id: body.id ?? null, boxBefore, posted: posted && posted[0], errors: r && r.status() >= 400 ? body : undefined};
        },
        async add(o) { await K.panel().getByRole('button', {name: 'Add Announcement', exact: true}).click(); return K.fillAndSave(o); },
        async edit(title, o) { await K.row(title).getByRole('button', {name: 'Edit', exact: true}).click(); return K.fillAndSave(o); },
        async del(title) {
            await K.row(title).getByRole('button', {name: 'Delete', exact: true}).click(); await K.dlg().waitFor({timeout: T});
            const w = page.waitForResponse((r) => /\/api\/v1\/announcements\/\d+/.test(r.url()), {timeout: 20_000}).catch(() => null);
            await K.dlg().getByRole('button', {name: 'Yes', exact: true}).click(); const r = await w; await K.closed(); await idle(page).catch(() => {}); return r ? r.status() : null;
        },
        // ---- Profile › Notifications
        async tab(ctx) {
            await K.go(ctx, '/user/profile/notificationSettings'); await page.locator('form#notificationSettingsForm').waitFor({timeout: T}); await idle(page).catch(() => {});
            return K.tabRow();
        },
        async tabRow() {
            const e = page.locator('#notificationNewAnnouncement'), m = page.locator('#emailNotificationNewAnnouncement');
            if (!(await e.count())) return {none: true, url: rel(page.url())};
            return {enable: await e.isChecked(), noEmail: await m.isChecked(), noEmailGray: await m.isDisabled(), url: rel(page.url())};
        },
        async setTab({enable, noEmail}) {
            if (enable !== undefined) await page.locator('#notificationNewAnnouncement').setChecked(enable);
            if (noEmail !== undefined) await page.locator('#emailNotificationNewAnnouncement').setChecked(noEmail);
            const w = page.waitForResponse((r) => /save-notification-settings/.test(r.url()), {timeout: T}).catch(() => null);
            await page.locator('form#notificationSettingsForm').getByRole('button', {name: 'Save', exact: true}).click();
            const r = await w; await sleep(800); return r ? r.status() : null;
        },
        // ---- the reader's pages of the feed
        async feedMarks() {
            return page.evaluate(() => {
                const b = document.querySelector('.block_announcement_feed');
                return {box: b ? `${b.querySelector('h2').innerText.trim()}: ${[...b.querySelectorAll('a img')].map((i) => i.alt).join(', ')}` : null,
                    links: [...document.querySelectorAll('head link[rel="alternate"]')].map((l) => l.getAttribute('href')).filter((h) => /AnnouncementFeed/.test(h)).map((h) => h.split('/').pop())};
            }).catch(() => null);
        },
    };
    return K;
}

forEachApp(async (fleet) => {
    const isOjs = fleet.name === 'ojs', isOmp = fleet.name === 'omp', isOps = fleet.name === 'ops';
    const facts = {};
    const fact = (k, v) => { facts[k] = v; record('k5-facts', {[k]: v}, {merge: true}); console.log(`[k5 ${fleet.name}] ${k} done`); };
    const step = async (name, fn) => { try { await fn(); } catch (e) { console.log(`ERROR ${fleet.name} ${name}: ${flat(e.stack || e.message, 700)}`); record('k5-errors', {[name]: flat(e.stack || e.message, 1500)}, {merge: true}); } };
    const mail = fleet.mail, addr = (u) => `${u}@mail.test`;
    const person = (u, role, givenName, familyName, more = {}) => ({username: u, roles: role ? [].concat(role) : [], givenName, familyName, ...more});
    const S = {}; // the seeds
    const seed = (spec) => fleet.api.createContext(spec);

    // ================================================================== the seeds, on the fleet
    if (on('levels')) {
        const t = tag('u12k5l'); const U = (k) => `${t}${k}`;
        const L = [['mg', 'manager', 'Mira', 'Manager']];
        if (!isOps) L.push(['ed', 'editor', 'Edgar', 'Editor'], ['pe', 'productionEditor', 'Petra', 'Production'], ['ce', 'copyeditor', 'Cora', 'Copy'], ['rv', 'externalReviewer', 'Rene', 'Reviewer']);
        if (isOmp) L.push(['ir', 'internalReviewer', 'Ines', 'Internal']);
        if (isOjs) L.push(['sm', 'subscriptionManager', 'Sam', 'Subscriptions']);
        if (isOps) L.push(['eb', 'editorialBoardMember', 'Ebba', 'Board']);
        L.push(['se', 'sectionEditor', 'Sonia', 'Section'], ['au', 'author', 'Aria', 'Author'], ['rd', 'reader', 'Rex', 'Reader'], ['tw', ['author', 'reader'], 'Tova', 'Tworoles']);
        const users = L.map(([k, r, g, f]) => person(U(k), r, g, f));
        users.push(person(U('pa'), null, 'Pat', 'Past', {pastRoles: [{role: 'reader'}]}), person(U('di'), 'reader', 'Dina', 'Disabled', {disabled: true}));
        const c = await seed({tag: t, context: {name: 'Levels Journal', acronym: 'LJ'}, enableAnnouncements: true, users});
        const o = await seed({tag: `${t}o`, context: {name: 'Other Journal', acronym: 'OJ'}, enableAnnouncements: true, users: [person(U('ou'), 'reader', 'Olga', 'Outside')]});
        S.levels = {t, U, path: c.path, id: c.contextId, other: o.path, keys: [...L.map((x) => x[0]), 'pa', 'di', 'ou'], poster: isOps ? 'mg' : 'ed'};
    }
    if (on('cross')) {
        const t = tag('u12k5x'); const U = (k) => `${t}${k}`; const R = [['ea', 'Email', 'Ina'], ['na', 'Enable', 'Ina'], ['es', 'Email', 'Site'], ['ns', 'Enable', 'Site'], ['ct', 'Default', 'Control']];
        const a = await seed({tag: `${t}a`, context: {name: 'Journal A', acronym: 'JA'}, enableAnnouncements: true, users: [person(U('ma'), 'manager', 'Mia', 'Manager'), ...R.map(([k, g, f]) => person(U(k), 'reader', g, f))]});
        const b = await seed({tag: `${t}b`, context: {name: 'Journal B', acronym: 'JB'}, enableAnnouncements: true, users: [person(U('mb'), 'manager', 'Moa', 'Manager'), ...R.map(([k]) => ({username: U(k), roles: ['reader']}))]});
        S.cross = {U, A: a.path, B: b.path, Bid: b.contextId, Aid: a.contextId, R: R.map((x) => x[0])};
    }
    if (on('queue')) {
        const t = tag('u12k5q'); const U = (k) => `${t}${k}`;
        const c = await seed({tag: t, context: {name: 'Queue Journal', acronym: 'QJ'}, enableAnnouncements: true, users: [person(U('mg'), 'manager', 'Mira', 'Manager'), person(U('rd'), 'reader', 'Rex', 'Reader'), person(U('qu'), 'reader', 'Quin', 'Quiet', {notifications: {notificationNewAnnouncement: {email: false}}}), person(U('of'), 'reader', 'Otto', 'Off', {notifications: {notificationNewAnnouncement: {enabled: false}}})]});
        const c2 = await seed({tag: `${t}b`, context: {name: 'Queue Journal Two', acronym: 'QT'}, enableAnnouncements: true, users: [person(U('m2'), 'manager', 'Moa', 'Manager'), person(U('r2'), 'reader', 'Rita', 'Reader')]});
        S.queue = {U, path: c.path, id: c.contextId, path2: c2.path};
    }
    if (on('api')) {
        const t = tag('u12k5p'); const U = (k) => `${t}${k}`;
        const c = await seed({tag: t, context: {name: 'Program Journal', acronym: 'PJ'}, enableAnnouncements: true, users: [person(U('mg'), 'manager', 'Mira', 'Manager'), person(U('au'), 'author', 'Aria', 'Author'), person(U('rd'), 'reader', 'Rex', 'Reader')],
            announcements: [{title: 'Read back', descriptionShort: '<p>Short.</p>', description: '<p>Full.</p>'}, {title: 'Another one', descriptionShort: '<p>Short two.</p>'}], highlights: [{title: 'Read this', url: 'https://example.org/', urlText: 'Go'}]});
        S.api = {U, path: c.path, id: c.contextId, ann: c.announcements.find((x) => /Read back/.test(JSON.stringify(x.title))).id, hl: c.highlights[0].id};
    }
    if (on('french') || on('runner')) {
        const t = tag('u12k5f'); const U = (k) => `${t}${k}`;
        const c = await seed({tag: t, context: {name: {fr_CA: 'Revue de test', en: 'Test Journal'}, acronym: {fr_CA: 'RT', en: 'TJ'}, primaryLocale: 'fr_CA', supportedLocales: ['fr_CA', 'en'], supportedFormLocales: ['fr_CA', 'en']}, enableAnnouncements: true, users: [person(U('mg'), 'manager', 'Marie', 'Gestion'), person(U('rd'), 'reader', 'Remi', 'Lecteur')]});
        S.french = {U, path: c.path, id: c.contextId};
    }
    if (on('feed') && isOjs) {
        const t = tag('u12k5g'); const U = (k) => `${t}${k}`; const F = {plugins: {announcementfeedplugin: {enabled: true}}, sidebar: ['AnnouncementFeedBlockPlugin']};
        const mk = (k, name, more, mgr = true) => seed({tag: `${t}${k}`, context: {name, acronym: `F${k.toUpperCase()}`, ...(more.context || {})}, enableAnnouncements: true, ...F, ...Object.fromEntries(Object.entries(more).filter(([x]) => x !== 'context')), users: mgr ? [person(U(`m${k}`), 'manager', 'Mira', 'Manager'), person(U(`r${k}`), 'reader', 'Rex', 'Reader')] : []});
        const f = await mk('f', 'Feed & Journal', {numAnnouncementsHomepage: 2, announcements: [{title: 'First call', descriptionShort: '<p>Short one.</p>', description: '<p>Full one.</p>'}]});
        const e = await mk('e', 'Empty Feed', {announcements: [{title: 'Gone', dateExpire: day(-1)}]});
        const c = await mk('c', 'Off Feed', {enableAnnouncements: false, announcements: [{title: 'Hidden', descriptionShort: '<p>Off.</p>'}]});
        const r = await mk('r', 'Closed Feed', {restrictSiteAccess: true, announcements: [{title: 'Members only', description: '<p>For members.</p>'}]});
        const l = await mk('l', 'Two Languages', {context: {primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, announcements: [{title: {en: 'English title', fr_CA: 'Titre français'}, description: {en: '<p>English text.</p>', fr_CA: '<p>Texte français.</p>'}}, {title: {en: 'English only'}, description: {en: '<p>Only English.</p>'}}]});
        S.feed = {U, F: f.path, Fid: f.contextId, E: e.path, C: c.path, R: r.path, L: l.path, ids: f.announcements};
    }
    record('k5-seed', S);

    // ================================================================== the copy
    const own = await ownServer(fleet, on('runner') ? {config: [['queues', 'job_runner', 'On']]} : {});
    const app = own.app;
    const b = await launch(app); const Q = kit(app, b.page); const page = b.page; page.setDefaultTimeout(20_000);
    const jobsNow = () => sql(app, 'select id, attempts, extract(epoch from now())::int - available_at, reserved_at from jobs order by id').split('\n').filter(Boolean).map((l) => { const [id, attempts, dueFor] = l.split('|'); return {id: +id, attempts: +attempts, dueForSeconds: +dueFor}; });
    const jobCount = () => Number(sql(app, 'select count(*) from jobs'));
    const drain = () => { const r = cli(app, JOBS, ['work', '--stop-when-empty=1']); return flat(r.stdout + r.stderr, 700); };
    const clearJobs = () => { sql(app, 'delete from jobs'); };
    const notified = (title, prefix) => sql(app, `select u.username from notifications n join users u on u.user_id = n.user_id join notification_settings s on s.notification_id = n.notification_id where n.type = 8 and s.setting_name = 'contents' and s.setting_value = '${title}' order by 1`).split('\n').filter(Boolean).map((u) => u.replace(prefix, ''));
    const logSize = () => fs.statSync(own.logFile).size;
    const logSince = (from) => fs.readFileSync(own.logFile).subarray(from).toString('utf8').split('\n').filter((l) => /warning|error|exception|fatal|\[5\d\d\]/i.test(l)).map((l) => flat(l.replace(/^\[[^\]]*\]\s*/, '').replace(fleet.root, ''), 300));
    const mailed = async (keys, U, title, since) => { const o = {}; for (const k of keys) o[k] = await mail.count({to: addr(k === 'admin' ? 'admin' : U(k)), subject: title, since}).catch((e) => flat(e.message, 100)); return o; };
    const readMail = async (to, title, since) => {
        const m = await mail.find({to, subject: title, since}); const f = await mail.fullMessage(m.ID); const html = f.HTML || '';
        return {from: `${f.From.Name} <${f.From.Address}>`, to: f.To.map((x) => x.Address), subject: f.Subject, replyTo: f.ReplyTo, text: flat(f.Text, 900), html: flat(html, 900), links: [...html.matchAll(/<a\s[^>]*href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gis)].map((x) => `${x[2].replace(/<[^>]+>/g, '').trim()} -> ${rel(x[1]).replace(/validate=[^&]*/, 'validate=…')}`)};
    };
    try {
        // ============================================================== levels
        if (on('levels')) await step('levels', async () => {
            const {U, path: C, id: cid, keys, poster, t} = S.levels; const o = {}; clearJobs();
            const everyone = [...keys, 'admin'];
            // the editor posts, the box ticked
            await Q.as(U(poster), C); await Q.openPage(C); let t0 = new Date();
            const title = `Level call ${t}`;
            o.ticked = await Q.add({title, short: 'Deadline 1 June.', full: 'The full text.', email: true, shotName: 'levels-add-ticked'});
            o.ticked.notices = (await Q.snap('levels-after-add')).notices; o.ticked.jobs = jobsNow();
            await Q.go(C, '/announcement'); await Q.go(C); await Q.openPage(C); await sleep(3000); o.ticked.jobsAfterFourPages = jobsNow();
            o.ticked.notifiedBeforeRun = notified(title, t); o.ticked.mailedBeforeRun = await mailed(['rd'], U, title, t0);
            o.ticked.run = drain(); await mail.find({to: addr(U('rd')), subject: title, since: t0}); await sleep(1500);
            o.ticked.mailed = await mailed(everyone, U, title, t0); o.ticked.notified = notified(title, t);
            o.ticked.readerMail = await readMail(addr(U('rd')), title, t0);
            // an edit, the box ticked
            o.edit = await Q.edit(title, {title: `${title} edited`, email: true}); o.edit.jobs = jobCount(); o.edit.run = drain(); o.edit.mailed = await mailed(['rd', poster], U, `${title} edited`, t0); o.edit.notifiedSame = notified(title, t).length === o.ticked.notified.length;
            // a title alone, the box ticked, posted by the manager
            await Q.as(U('mg'), C); await Q.openPage(C); t0 = new Date(); const bare = `Bare call ${t}`;
            o.bare = await Q.add({title: bare, email: true}); o.bare.run = drain(); o.bare.mail = await readMail(addr(U('rd')), bare, t0);
            // the box left alone, then the control
            t0 = new Date(); const quiet = `Quiet call ${t}`; o.quiet = await Q.add({title: quiet, short: 'No email.'}); o.quiet.jobs = jobCount(); o.quiet.run = drain(); o.quiet.notified = notified(quiet, t);
            // the Site Administrator without a role here (no screen ends an administrator's last role)
            const gid = `(select user_id from users where username = 'admin')`;
            o.adminRolesEnded = sql(app, `with d as (delete from user_user_groups where user_id = ${gid} and user_group_id in (select user_group_id from user_groups where context_id = ${cid}) returning 1) select count(*) from d`);
            const last = `Last call ${t}`; o.last = await Q.add({title: last, short: 'The administrator holds no role now.', email: true}); o.last.run = drain(); await mail.find({to: addr(U('rd')), subject: last, since: t0}); await sleep(1500);
            o.last.mailed = await mailed(['admin', 'rd', 'mg'], U, last, t0); o.last.notified = notified(last, t); o.quiet.mailedAfterControl = await mailed(everyone, U, quiet, t0);
            // what each sees
            o.sees = {};
            for (const k of ['mg', ...(isOps ? ['eb'] : ['ed', 'ce', 'rv']), 'se', 'au', 'rd']) {
                await Q.as(U(k), C); const code = await Q.go(C, '/submissions'); const s = {landed: `${code} ${await Q.what()}`};
                const bell = page.getByRole('button', {name: /^Tasks/}).first();
                if (await bell.count()) { s.bell = flat(await bell.innerText()); await bell.click(); await idle(page).catch(() => {}); await sleep(800); s.tasks = flat(await Q.dlg().innerText().catch(() => ''), 300).replace(/^.*?Tasks Tasks/, 'Tasks'); await Q.snap(`levels-sees-${k}`); } else { s.bell = null; await Q.snap(`levels-sees-${k}`); }
                await Q.go(C); s.homeMenu = await page.locator('#navigationUser').innerText().then((x) => flat(x, 200)).catch(() => null); s.homeCounts = await page.locator('.task_count').evaluateAll((e) => e.map((x) => x.innerText.trim())).catch(() => []);
                o.sees[k] = s;
            }
            fact('levels', o);
        });

        // ============================================================== cross (td4)
        if (on('cross')) await step('cross', async () => {
            const {U, A, B, R} = S.cross; const o = {set: {}, back: {}}; clearJobs();
            const plan = {ea: [A, {noEmail: true}, {noEmail: false}], na: [A, {enable: false}, {enable: true}], es: ['index', {noEmail: true}, {noEmail: false}], ns: ['index', {enable: false}, {enable: true}]};
            const tabs = async (k) => ({A: await Q.tab(A), B: await Q.tab(B), site: await Q.tab('index')});
            for (const k of Object.keys(plan)) {
                const [ctx, off] = plan[k]; await Q.as(U(k), A); await Q.tab(ctx); const http = await Q.setTab(off); const after = await tabs(k); o.set[k] = {where: ctx === A ? 'A' : 'site', http, ...after};
                await Q.tab(B); await Q.snap(`cross-B-tab-${k}`);
            }
            const post = async (word, ctx, m) => {
                await Q.as(U(m), ctx); await Q.openPage(ctx); const t0 = new Date(); const title = `${word} ${U('')}`;
                const r = await Q.add({title, short: 'Cross.', email: true}); r.jobs = jobCount(); r.run = drain(); await mail.find({to: addr(U('ct')), subject: title, since: t0}); await sleep(1500);
                r.mailed = await mailed(R, U, title, t0); r.notified = notified(title, U('')); return r;
            };
            o.inB = await post('Call in B', B, 'mb'); o.inA = await post('Call in A', A, 'ma');
            for (const k of Object.keys(plan)) { const [ctx, , back] = plan[k]; await Q.as(U(k), A); await Q.tab(ctx); const http = await Q.setTab(back); o.back[k] = {http, ...(await tabs(k))}; }
            o.inBafter = await post('Second call in B', B, 'mb');
            fact('cross', o);
        });

        // ============================================================== queue
        if (on('queue')) await step('queue', async () => {
            const {U, path: C, path2: C2} = S.queue; const o = {tries: []}; clearJobs(); sql(app, 'delete from failed_jobs');
            await Q.as(U('m2'), C2); await Q.openPage(C2);
            o.allEmailed = await Q.add({title: 'Nobody notified alone', email: true}); o.allEmailed.jobs = jobCount(); clearJobs();
            await Q.as(U('mg'), C); await Q.openPage(C);
            o.unticked = await Q.add({title: 'Unticked'}); o.unticked.jobs = jobCount(); clearJobs();
            // two jobs, then deleted before they run
            const t0 = new Date(); const doomed = `Cancelled meeting ${U('')}`, kept = `Kept meeting ${U('')}`;
            o.doomed = await Q.add({title: doomed, short: 'Off.', email: true}); o.doomed.jobs = jobsNow(); o.doomed.deleted = await Q.del(doomed); o.doomed.jobsAfterDelete = jobsNow(); await Q.snap('queue-after-delete');
            const admin = await launch(app); const P = kit(app, admin.page); await P.as('admin');
            const failedPage = async (name) => {
                const code = await P.go('index', '/admin/failedJobs'); const s = await P.snap(name);
                return {code, h1: flat(await admin.page.locator('h1').first().innerText().catch(() => null)), head: await admin.page.locator('main th').allInnerTexts().catch(() => []), rows: (await admin.page.locator('main tbody tr').allInnerTexts().catch(() => [])).map((x) => flat(x, 300)), says: flat(s.text && s.text.main, 300)};
            };
            await P.go('index', '/admin'); o.adminLinks = (await admin.page.locator('main a').allInnerTexts()).map((x) => flat(x)).filter((x) => /job/i.test(x));
            const run = async (label) => { const at = new Date().toISOString(); const r = cli(app, JOBS, ['run']); const t = {label, at, says: flat(r.stdout + r.stderr, 500), jobs: jobsNow(), failed: Number(sql(app, 'select count(*) from failed_jobs'))}; t.page = await failedPage(`queue-failed-${label}`); o.tries.push(t); };
            await run('first'); 
            sql(app, 'select 1'); const quick = cli(app, JOBS, ['run']); o.atOnceAgain = {says: flat(quick.stdout + quick.stderr, 300), jobs: jobsNow()};
            for (const label of ['second', 'third', 'fourth', 'fifth']) { await sleep(6500); await run(label); if (!jobsNow().length) break; }
            o.failedRows = sql(app, `select id, queue, connection, failed_at, left(exception, 90), payload like '%Cancelled meeting%' from failed_jobs order by id`).split('\n');
            // the control: one that stays
            await Q.openPage(C); o.kept = await Q.add({title: kept, short: 'On.', email: true}); o.kept.run = drain(); await mail.find({to: addr(U('rd')), subject: kept, since: t0}); await sleep(1500);
            o.kept.mailed = await mailed(['mg', 'rd', 'qu', 'of'], U, kept, t0); o.kept.notified = notified(kept, U(''));
            o.doomed.mailed = await mailed(['mg', 'rd', 'qu', 'of'], U, doomed, t0); o.doomed.notified = notified(doomed, U(''));
            await admin.close(); fact('queue', o);
        });

        // ============================================================== api
        if (on('api')) await step('api', async () => {
            const {U, path: C, ann, hl} = S.api; const o = {}; clearJobs();
            const calls = []; page.on('request', (r) => { if (/api\/v1\/announcements/.test(r.url())) calls.push(`${r.headers()['x-http-method-override'] || r.method()} ${rel(r.url())}`); });
            const take = () => calls.splice(0);
            const logged = async (fn) => { const from = logSize(); const r = await fn(); await sleep(400); return {result: r, log: logSince(from), calls: take()}; };
            await Q.as(U('mg'), C); take();
            o.panelOpens = await logged(() => Q.openPage(C));
            o.panelSearch = await logged(async () => { await Q.panel().getByRole('searchbox').first().pressSequentially('read'); await sleep(1500); const r = await Q.rows(); await page.reload(); await idle(page).catch(() => {}); return r; });
            o.panelAdd = await logged(() => Q.add({title: 'Screen add', short: 'By hand.'}));
            o.panelEditOpened = await logged(async () => { await Q.row('Screen add').getByRole('button', {name: 'Edit', exact: true}).click(); await Q.dlg().locator('input[name="title-en"]').waitFor(); await idle(page).catch(() => {}); await sleep(800); });
            o.panelEditSaved = await logged(() => Q.fillAndSave({title: 'Screen edit'}));
            o.panelDelete = await logged(() => Q.del('Screen edit'));
            o.publicPages = await logged(async () => [await Q.go(C, '/announcement'), await Q.go(C, `/announcement/view/${ann}`), await Q.go(C)]);
            // by program: an add without the choice, with "true", then an edit and a delete
            await Q.openPage(C); clearJobs(); const t0 = new Date(); const w = (x) => `${x} ${U('')}`; const body = async (r) => ({http: r.status(), ...(await r.json().then((j) => ({id: j.id, title: j.title, _href: j._href, url: rel(j.url), error: j.error, errorMessage: j.errorMessage})).catch(() => ({})))});
            o.progNoChoice = await logged(async () => body(await apiAs(page, 'POST', 'announcements', {title: {en: w('No choice')}, descriptionShort: {en: '<p>By program.</p>'}}))); o.progNoChoice.jobs = jobCount(); o.progNoChoice.run = drain();
            o.progFalse = await logged(async () => body(await apiAs(page, 'POST', 'announcements', {title: {en: w('Choice false')}, sendEmail: false}))); o.progFalse.jobs = jobCount(); clearJobs();
            o.progTrue = await logged(async () => body(await apiAs(page, 'POST', 'announcements', {title: {en: w('Choice true')}, sendEmail: true}))); o.progTrue.jobs = jobCount(); o.progTrue.run = drain();
            await mail.find({to: addr(U('rd')), subject: w('Choice true'), since: t0}); await sleep(1500); o.progTrue.mailed = await mailed(['mg', 'au', 'rd'], U, w('Choice true'), t0); o.progNoChoice.mailed = await mailed(['mg', 'au', 'rd'], U, w('No choice'), t0); o.progNoChoice.notified = notified(w('No choice'), U(''));
            await Q.openPage(C); o.rowsAfterPrograms = await Q.rows();
            // reading one back: each role, both addresses, opened in the browser
            const list = await (await apiAs(page, 'GET', 'announcements')).json(); const item = list.items.find((x) => x.id === ann); o.list = {count: list.itemsMax, keys: Object.keys(item), _href: rel(item._href), url: rel(item.url)};
            const open = async (address) => { const from = logSize(); const r = await page.goto(app.url(address)).catch((e) => ({status: () => flat(e.message, 100)})); const says = flat(await page.locator('body').innerText().catch(() => ''), 260); await sleep(300); return {http: r.status(), says, log: logSince(from)}; };
            o.reads = {}; const own1 = `/index.php/${C}/api/v1/announcements/${ann}`;
            for (const [who, u] of [['manager', U('mg')], ['administrator', 'admin'], ['author', U('au')], ['reader', U('rd')], ['signed out', null]]) {
                await Q.as(u, C); const x = {list: await open(`/index.php/${C}/api/v1/announcements`)}; x.list.says = x.list.says.slice(0, 120); x.href = await open(o.list._href); await Q.snap(`api-href-${who.replace(' ', '-')}`); x.journal = await open(own1); x.unknown = await open(`/index.php/${C}/api/v1/announcements/999999`);
                if (who === 'administrator') { const h = (await page.request.get(app.url(`/index.php/${C}/api/v1/highlights`)).then((r) => r.json())).items.find((i) => i.id === hl); x.highlight = {_href: rel(h._href), atHref: await open(rel(h._href)), atJournal: await open(`/index.php/${C}/api/v1/highlights/${hl}`)}; }
                o.reads[who] = x;
            }
            // the site's own, by program, as the administrator
            await Q.as('admin'); await Q.go('index', '/admin/settings'); clearJobs();
            o.siteNoChoice = await logged(async () => { const base = await page.evaluate(() => window.pkp.context.apiBaseUrl); return {base: rel(base), ...(await body(await apiAs(page, 'POST', 'announcements', {title: {en: w('Site no choice')}})))}; }); o.siteNoChoice.jobs = jobCount();
            fact('api', o);
        });

        // ============================================================== french (A14)
        if (on('french')) await step('french', async () => {
            const {U, path: C} = S.french; const o = {}; clearJobs(); const t0 = new Date();
            await Q.as(U('mg'), C); await Q.openPage(C);
            const send = async (title) => { const r = await Q.add({title, short: 'Date limite le 1er juin.', email: true, locale: 'fr_CA'}); r.run = drain(); r.mail = await readMail(addr(U('rd')), title, t0); r.managerText = (await readMail(addr(U('mg')), title, t0)).text; return r; };
            o.before = await send(`Premier appel ${U('')}`);
            // the template's French boxes, typed by the manager
            await Q.go(C, '/management/settings/manageEmails'); await page.locator('.listPanel__item').first().waitFor({timeout: T});
            await page.getByRole('searchbox').first().pressSequentially('New Announcement'); await idle(page).catch(() => {}); await sleep(1200);
            await page.locator('.listPanel__item').filter({hasText: /New Announcement/}).first().getByRole('button', {name: /Edit/}).first().click();
            const d = Q.dlg(); await d.locator('input[name^="subject"]').first().waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(1000);
            const vals = () => page.evaluate(() => ({inputs: [...document.querySelectorAll('[role="dialog"] input[type=text]')].map((i) => `${i.name}=${i.value}`), bodies: (window.tinymce ? window.tinymce.get() : []).filter((e) => /body/.test(e.id)).map((e) => `${e.id}=${e.getContent({format: 'text'}).replace(/\s+/g, ' ')}`)}));
            o.template = await vals(); await Q.snap('french-template');
            const frBody = page.locator('iframe[id*="body"][id*="fr_CA"]').first(); const id = (await frBody.getAttribute('id')).replace(/_ifr$/, '');
            if (!(await frBody.isVisible())) { await d.locator('.pkpFormLocales button').filter({hasText: /French|fran/i}).first().click(); await sleep(400); }
            const subj = d.locator('input[name="subject-fr_CA"]'); if (!(await subj.inputValue())) await subj.fill('{$announcementTitle}');
            await Q.mce(id, 'Annonce : {$announcementTitle}. Lisez la suite sur notre site.');
            const w = page.waitForResponse((r) => /emailTemplates/.test(r.url()) && r.request().method() !== 'GET', {timeout: 20_000}).catch(() => null);
            await d.getByRole('button', {name: 'Save', exact: true}).click(); o.templateSave = (await w)?.status() ?? null; await idle(page).catch(() => {}); await sleep(800); await Q.snap('french-template-saved');
            await Q.openPage(C); o.after = await send(`Second appel ${U('')}`);
            // which language the email's link opens, posted from the English screens and from the French ones
            const opens = async (m) => { const l = m.links.find((x) => /announcement\/view/.test(x)); if (!l) return null; await page.goto(app.url(l.split(' -> ')[1])); return {link: l, lang: await page.locator('html').getAttribute('lang'), h1: flat(await page.locator('h1').last().innerText().catch(() => null))}; };
            o.linkFromEnglish = await opens(o.before.mail);
            sql(app, `delete from email_templates where context_id = ${S.french.id}`);
            await Q.go(C, '/fr_CA/management/settings/announcements'); const frTitle = `Troisième appel ${U('')}`;
            const r = await apiAs(page, 'POST', 'announcements', {title: {fr_CA: frTitle, en: `Third call ${U('')}`}, sendEmail: true}); o.french = {http: r.status(), at: rel(r.url()), run: drain(), mail: await readMail(addr(U('rd')), frTitle, t0)}; o.linkFromFrench = await opens(o.french.mail);
            fact('french', o);
        });

        // ============================================================== runner
        if (on('runner')) await step('runner', async () => {
            const {U, path: C} = S.french; const o = {}; clearJobs(); await Q.as(U('mg'), C);
            for (const [k, base, visit] of [['english', '/en', '/en'], ['french', '/fr_CA', '/fr_CA'], ['frenchAgain', '/fr_CA', '/fr_CA'], ['englishAgain', '/en', '/en']]) {
                const t0 = new Date(); const title = `Appel ${k} ${U('')}`; await Q.go(C, `${base}/management/settings/announcements`);
                const r = await apiAs(page, 'POST', 'announcements', {title: {fr_CA: title, en: `Call ${k} ${U('')}`}, sendEmail: true}); const x = {http: r.status(), at: rel(r.url()), jobsAtOnce: jobCount(), loads: 0};
                while (x.loads < 8 && !(await mail.count({to: addr(U('rd')), subject: title, since: t0}))) { await Q.go(C, `${visit}/announcement`); x.loads++; await sleep(1500); }
                const m = await readMail(addr(U('rd')), title, t0).catch((e) => ({error: flat(e.message, 200), links: []})); x.links = m.links; x.text = (m.text || m.error || '').slice(0, 200); o[k] = x;
            }
            fact('runner', o);
        });

        // ============================================================== feed {OJS}
        if (on('feed') && isOjs) await step('feed', async () => {
            const {U, F, E, C, R, L} = S.feed; const o = {}; const out = await launch(app); const V = kit(app, out.page); const vp = out.page; const mgr = U('mf');
            const wellFormed = (xml) => vp.evaluate((x) => { const e = new DOMParser().parseFromString(x, 'application/xml').querySelector('parsererror'); return e ? e.textContent.slice(0, 200) : true; }, xml).catch((e) => flat(e.message, 100));
            const feed = async (ctx, type, loc2 = '') => {
                const from = logSize(); const r = await vp.request.get(app.url(`/index.php/${ctx}${loc2}${GW}/${type}`), {failOnStatusCode: false}); const x = await r.text(); const g = (s, t) => { const m = s.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`)); return m ? m[1].trim() : null; };
                const items = [...x.matchAll(/<(entry|item)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g)].map((m) => m[2]);
                return {http: r.status(), landed: rel(r.url()), type: r.headers()['content-type'], title: g(x, 'title'), date: g(x.split(/<entry|<item/)[0], 'updated') || g(x.split(/<entry|<item[ >]/)[0], 'pubDate'), items: items.map((i) => ({title: g(i, 'title'), text: g(i, 'summary') ?? g(i, 'description'), updated: g(i, 'updated'), published: g(i, 'published'), pubDate: g(i, 'pubDate'), dc: g(i, 'dc:date'), link: rel((i.match(/<link[^>]*href="([^"]+)"/) || [])[1] || g(i, 'link'))})), wellFormed: /xml/.test(r.headers()['content-type'] || '') ? await wellFormed(x) : null, log: logSince(from)};
            };
            const feeds = async (ctx) => { const x = {}; for (const f of FEEDS) x[f] = await feed(ctx, f); return x; };
            const titles = (x) => Object.fromEntries(FEEDS.map((f) => [f, `${x[f].http} ${x[f].items.map((i) => i.title).join(' | ')}`]));
            const pages = async (ctx, view, name) => {
                const x = {};
                for (const [k, p] of [['home', ''], ['list', '/announcement'], ['view', `/announcement/view/${view}`], ['about', '/about'], ['archive', '/issue/archive']]) { await V.go(ctx, p); x[k] = await V.feedMarks(); if (name) await V.snap(`feed-${name}-${k}`); }
                await V.go(ctx, '/announcement'); await vp.locator('.pkp_site_name a').first().click(); await vp.waitForLoadState('domcontentloaded'); await idle(vp).catch(() => {}); x.homeByJournalName = {url: rel(vp.url()), ...(await V.feedMarks())}; if (name) await V.snap(`feed-${name}-home-by-name`);
                return x;
            };
            // four announcements, a moment apart, one with characters XML minds
            await Q.as(mgr, F); await Q.openPage(F);
            for (const x of [{title: 'Second & "third" <call>', full: 'Full two.'}, {title: 'Short only', short: 'Never printed.'}, {title: 'Newest call', full: 'Full four.'}]) { await sleep(1100); await Q.add(x); }
            o.managerRows = await Q.rows(); const first = S.feed.ids[0].id;
            o.none = {pages: await pages(F, first, 'none'), feeds: await feeds(F)};
            // the three logos, pressed
            o.pressed = {};
            for (const alt of ['Atom logo', 'RSS2 logo', 'RSS1 logo']) { await V.go(F); const dl = vp.waitForEvent('download', {timeout: 6000}).catch(() => null); await vp.locator('.block_announcement_feed').getByRole('link', {name: alt}).click().catch(() => {}); const d = await dl; await sleep(500); o.pressed[alt] = d ? `download ${d.suggestedFilename()} ${rel(d.url())}` : `page ${rel(vp.url())}`; }
            // the settings window
            const grid = page.locator('#pluginGridContainer'); const fr = () => grid.locator('tr.gridRow').filter({hasText: 'Announcement Feed Plugin'}).first();
            const plugins = async () => { await Q.go(F, '/management/settings/website'); await page.locator('#plugins-button').click(); await fr().waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(500); };
            const win = async () => { await plugins(); await fr().locator('a.show_extras').click(); await sleep(500); await grid.locator('tr.row_controls:visible').first().getByRole('link', {name: 'Settings', exact: true}).click(); await Q.dlg().getByRole('radio').first().waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(400); };
            const state = async () => ({chosen: (await Q.dlg().getByRole('radio', {checked: true}).evaluateAll((e) => e.map((x) => x.value))).join() || null, limit: await Q.dlg().locator('input[name="recentItems"]').inputValue()});
            const ok = async ({choice, limit}) => { if (choice) await Q.dlg().locator(`input[type=radio][value="${choice}"]`).check(); if (limit !== undefined) await Q.dlg().locator('input[name="recentItems"]').fill(limit); const w = page.waitForResponse((r) => r.request().method() === 'POST' && /manage/.test(r.url()), {timeout: T}).catch(() => null); await Q.dlg().getByRole('button', {name: 'OK', exact: true}).click(); const r = await w; await sleep(900); await idle(page).catch(() => {}); return {http: r ? r.status() : null, json: r ? flat(await r.text().catch(() => ''), 120) : null, open: await page.locator('[role="dialog"]:visible').count(), notices: (await screen(page)).notices}; };
            o.limits = {}; await win(); await Q.snap('feed-window'); o.windowFirst = await state();
            for (const v of ['abc', '0', '-3', '2.5', '3 calls', '1e1']) { const s = await ok({limit: v}); await win(); const kept = await state(); await Q.dlg().getByRole('link', {name: 'Cancel', exact: true}).click(); await Q.closed(); o.limits[v] = {save: s, kept, atom: titles(await feeds(F)).atom}; await win(); }
            // a number with no choice: the box stays where it was; then the ways out with something changed
            await ok({limit: '2'}); o.limitTwoNoChoice = {pages: await pages(F, first), feeds: await feeds(F)}; await win(); o.limitTwoNoChoice.kept = await state();
            o.waysOut = {};
            const change = async () => { await Q.dlg().locator('input[type=radio][value="all"]').check(); await Q.dlg().locator('input[name="recentItems"]').fill('7'); await Q.dlg().locator('h1, h2').first().click().catch(() => {}); };
            await change(); let t1 = Date.now(); await Q.dlg().getByRole('link', {name: 'Cancel', exact: true}).click(); await sleep(1500); o.waysOut.cancel = {asked: Q.since(t1), open: await page.locator('[role="dialog"]:visible').count()}; await win(); o.waysOut.cancel.then = await state();
            await change(); t1 = Date.now(); await Q.dlg().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1500); o.waysOut.close = {asked: Q.since(t1), open: await page.locator('[role="dialog"]:visible').count()}; await win(); o.waysOut.close.then = await state();
            await change(); t1 = Date.now(); await Q.go(F, '/management/settings/announcements'); o.waysOut.address = {asked: Q.since(t1), landed: rel(page.url())}; await win(); o.waysOut.address.then = await state();
            // with the limit at two: a new one, then the oldest gets an expiry date (its row is written again)
            await Q.openPage(F); await sleep(1100); await Q.add({title: 'Later still', full: 'Full five.'}); o.limitTwoAfterNew = titles(await feeds(F));
            const dated = await Q.edit('First call', {expiry: day(30)}); o.limitTwoAfterExpiryEdit = {save: dated.http, stored: sql(app, `select date_expire from announcements where announcement_id = ${first}`), feeds: titles(await feeds(F)), rows: await Q.rows()};
            await win(); await ok({limit: ''}); o.orderAfterExpiryEdit = titles(await feeds(F));
            await Q.openPage(F); await Q.edit('Short only', {title: 'Short only, retitled'}); o.orderAfterTitleEdit = titles(await feeds(F));
            // each choice
            o.choices = {}; for (const c of ['all', 'homepage', 'announcement']) { await win(); const s = await ok({choice: c}); o.choices[c] = {http: s.http, pages: await pages(F, first, `choice-${c}`)}; }
            // the plugin switched off with the box placed, then on again
            const toggle = async (yes) => { await plugins(); const x = fr().getByRole('checkbox').first(); await x.click({noWaitAfter: true}).catch(() => {}); await sleep(1200); const d = page.locator('[role="dialog"]:visible'); let asks = null; if (await d.count()) { asks = flat(await d.last().innerText(), 200); await d.last().getByRole('button', {name: /^(OK|Yes)$/}).first().click(); } await idle(page).catch(() => {}); await sleep(1500); return {asks, notices: (await screen(page)).notices, ticked: await fr().getByRole('checkbox').first().isChecked().catch(() => null), wanted: yes}; };
            const setup = async (press, name) => {
                await Q.go(F, '/management/settings/website'); await page.locator('#appearance-button').click(); await page.locator('#appearance').getByRole('tab', {name: 'Setup', exact: true}).click(); await idle(page).catch(() => {}); await sleep(600);
                const form = page.locator('[id="appearance"] form').filter({hasText: 'Sidebar'}).filter({visible: true}).first(); const opts = await form.locator('.pkpFormField').filter({hasText: 'Sidebar'}).first().getByRole('checkbox').evaluateAll((e) => e.map((x) => `${x.checked ? '[x]' : '[ ]'} ${x.value}`)); let save = null;
                if (press) { const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null); await form.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await idle(page).catch(() => {}); await sleep(500); save = {http: r ? r.status() : null, body: r && r.status() >= 400 ? flat(await r.text(), 300) : undefined, errors: await form.locator('.pkpFieldError').allInnerTexts(), foot: flat(await form.locator('.pkpFormPage__footer').innerText().catch(() => ''))}; }
                await Q.snap(name); return {opts, save};
            };
            await win(); await ok({choice: 'all'}); o.sidebarOn = await setup(false, 'feed-sidebar-on');
            o.off = {toggle: await toggle(false), feeds: titles(await feeds(F)), pages: await pages(F, first)}; { const code = await V.go(F, `${GW}/atom`); o.off.opened = `${code} ${await V.what()}`; await V.snap('feed-off-opened'); }
            o.off.sidebar = await setup(true, 'feed-sidebar-off-saved');
            o.onAgain = {toggle: await toggle(true), feeds: titles(await feeds(F)), sidebar: await setup(false, 'feed-sidebar-on-again'), home: null}; await V.go(F); o.onAgain.home = await V.feedMarks();
            // announcements off, the plugin on; an unknown kind; nothing current; closed to visitors; two languages
            { const code = await V.go(C, `${GW}/atom`); o.annOff = {opened: `${code} ${await V.what()}`, feeds: Object.fromEntries(Object.entries(await feeds(C)).map(([k, v]) => [k, `${v.http} ${v.landed}`]))}; await V.snap('feed-ann-off-opened'); await V.go(C); o.annOff.home = await V.feedMarks(); }
            { const code = await V.go(F, `${GW}/foo`); o.unknownKind = `${code} ${await V.what()}`; }
            o.empty = [await feeds(E), await feeds(E)];
            o.closed = {signedOut: Object.fromEntries(Object.entries(await feeds(R)).map(([k, v]) => [k, {http: v.http, landed: v.landed, type: v.type, items: v.items.length}]))}; await V.as(U('rr'), R); o.closed.reader = Object.fromEntries(Object.entries(await feeds(R)).map(([k, v]) => [k, {http: v.http, landed: v.landed, items: v.items.length}])); await V.as(null);
            o.languages = {en: await feed(L, 'atom', '/en'), fr: await feed(L, 'atom', '/fr_CA'), frRss: await feed(L, 'rss2', '/fr_CA')}; await V.go(L, '/fr_CA'); o.languages.frBox = await V.feedMarks();
            await out.close(); fact('feed', o);
        });
    } finally { await b.close(); await own.close(); }
});
