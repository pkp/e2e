// Issue report docs/issues/U12-A1-remove-announcement-type-deletes-announcements.md (U12 A1):
// removing an announcement type deletes every announcement of that type, after a dialog that
// asks only about "this item".
// Takes the report's Steps on PKP's default test dataset, all three apps:
//   1. rvaca signs in
//   2. Settings › Website › Setup › "Announcements": "Enable announcements", "Save"
//   3. Announcements › "Announcement Types": add "u12r1 Event" and "u12r1 News"
//   4. reload, "Announcements" tab
//   5–7. add "u12r1 Workshop" and "u12r1 Conference" (type "u12r1 Event"), "u12r1 Newsletter" (type "u12r1 News")
//   8. signed out: the public Announcements page, "u12r1 Workshop"'s page
//   9. rvaca: "Announcement Types", "u12r1 Event" › "Remove": the dialog, "OK"
//   10. the "Announcements" tab, then after a reload
//   11. signed out: the public Announcements page, "u12r1 Workshop"'s address
// NB=1 is the neighbour check for a fix trial, alone: deleting a whole journal (press, server)
// must still delete its announcements, typed ones included. As admin: Administration › Hosted
// Journals › "Create Journal" "u12r1 Scratch" (path u12r1nb), announcements on, a type
// "u12r1 Event", "u12r1 Workshop" of that type and "u12r1 Plain" without; then the journal's
// "Remove", "OK"; the database read for what is left of its announcements and types.
// MODE=site takes the site's own types alone, as admin: a second journal (press, server) "u12r1
// Second" made on screen, which brings the Site Settings' "Announcements" tab, the site's
// announcements on, types "u12r1 Site event" and "u12r1 Site news", four announcements; one of them
// given another type before the removal (the way round) and one with no type must stay.
// MODE=stale takes the page that was not reloaded after the removal, as rvaca: "Edit" › "Save" on an
// announcement of the removed type, and "Add Announcement" with that type, which the page still
// offers; then the same with "u12r1 News"; before the removal, a save that keeps a type still there.
// Reset first: npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run: PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/remove-announcement-type-deletes-announcements/walk.js
//      (PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front for 3.5; PROBE_RUN=fix|nb-in|nb-out for the fix trial)
const {forEachApp, launch, signIn, signOut, screen, record, idle, sql} = require('../../../probe');
const L = require('./lib');

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset n --reset)');
    const nb = !!process.env.NB;
    const site = process.env.MODE === 'site';
    const stale = process.env.MODE === 'stale';
    const facts = {app: app.name, line: app.line || 'main', mode: nb ? 'neighbour' : site ? 'site' : stale ? 'stale' : 'steps'};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[fact] ${app.name} ${k}: ${String(JSON.stringify(v)).slice(0, 2000)}`);
        return v;
    };
    const step = async (k, fn) => { try { return fact(k, await fn()); } catch (e) { return fact(k, {error: L.flat(e.message, 400)}); } };
    const {table, id: idCol} = app.contextTables;
    const ctxId = (p) => Number(String(sql(app, `select ${idCol} from ${table} where path = '${p}'`)).trim()) || null;
    const rows = (cid) => String(sql(app, `select a.announcement_id, coalesce(a.type_id::text, 'null'), s.setting_value from announcements a left join announcement_settings s on s.announcement_id = a.announcement_id and s.setting_name = 'title' and s.locale = 'en' where ${cid ? `a.assoc_id = ${cid}` : 'a.assoc_id is null'} order by 1`)).trim().split('\n').filter(Boolean);
    const typeRows = (cid) => String(sql(app, `select type_id from announcement_types where context_id = ${cid} order by 1`)).trim().split('\n').filter(Boolean);
    const {page, close} = await launch(app);
    const errs = [];
    page.on('pageerror', (e) => errs.push(L.flat(e.message, 200)));
    const fails = [];
    page.on('response', (r) => { if (r.status() >= 500) fails.push(`${r.status()} ${L.rel(r.url())}`); });
    try {
        if (nb) {
            const p = 'u12r1nb';
            const ctx = {...app, contextPath: p};
            await signIn(page, 'admin');
            await step('nb create journal', () => L.createContext(page, app, {name: 'u12r1 Scratch', initials: 'U12R1', path: p, email: 'u12r1nb@mailinator.com'}));
            const cid = fact('nb context id', ctxId(p));
            await step('nb enable announcements', () => L.enableAnnouncements(ctx, page));
            await step('nb open Announcements', () => L.openManagement(app, page, p));
            await step('nb types tab', () => L.openTab(page, 'Announcement Types'));
            await step('nb add type', () => L.addType(page, 'u12r1 Event'));
            await step('nb reload', () => L.openManagement(app, page, p));
            await step('nb add typed', () => L.addAnnouncement(page, {title: 'u12r1 Workshop', type: 'u12r1 Event'}));
            await step('nb add plain', () => L.addAnnouncement(page, {title: 'u12r1 Plain'}));
            fact('nb db before', {announcements: rows(cid), types: typeRows(cid)});
            const {HostedJournalsPage} = require('../../../pages/HostedJournalsPages.js');
            const hosted = new HostedJournalsPage(page, L.WORDS[app.name]);
            await step('nb remove journal', async () => {
                await page.goto(app.url('/index.php/index/en/admin/contexts'));
                await hosted.expectOpen();
                const dialog = await hosted.openRemove(p);
                const text = L.flat(await dialog.root.innerText());
                const r = await hosted.confirmRemove(dialog);
                return {dialog: text, status: r.status(), paths: await hosted.paths()};
            });
            record('nb-hosted', await screen(page));
            fact('nb db after', {context: ctxId(p), announcements: rows(cid), types: typeRows(cid)});
        } else if (stale) {
            const cid = ctxId(app.contextPath);
            await signIn(page, 'rvaca');
            await step('R1 enable announcements', () => L.enableAnnouncements(app, page));
            await L.openManagement(app, page);
            await L.openTab(page, 'Announcement Types');
            await step('R1 add "u12r1 Event"', () => L.addType(page, 'u12r1 Event'));
            await step('R1 add "u12r1 News"', () => L.addType(page, 'u12r1 News'));
            await L.openManagement(app, page);
            await step('R1 add "u12r1 Workshop"', () => L.addAnnouncement(page, {title: 'u12r1 Workshop', type: 'u12r1 Event'}));
            await step('R1 add "u12r1 Newsletter"', () => L.addAnnouncement(page, {title: 'u12r1 Newsletter', type: 'u12r1 News'}));
            await step('R2 Edit "u12r1 Newsletter", its type kept, Save', async () => L.pressSave(page, await L.openPanel(page, 'u12r1 Newsletter')));
            await L.openTab(page, 'Announcement Types');
            await step('R3 "Remove" on "u12r1 Event", "OK"', async () => L.confirmOk(page, (await L.openRemoveType(page, 'u12r1 Event')).dialog));
            // No reload from here on.
            await L.openTab(page, 'Announcements');
            fact('R3 db', rows(cid));
            await step('R4 Edit "u12r1 Workshop", Save', async () => {
                const d = await L.openPanel(page, 'u12r1 Workshop');
                const first = await L.pressSave(page, d);
                record('stale-edit', await screen(page));
                if (!first.dialogOpen) return {first};
                await d.getByRole('radio', {name: 'u12r1 News', exact: true}).check();
                const second = await L.pressSave(page, d);
                if (second.dialogOpen) await d.getByRole('button', {name: 'Close', exact: true}).first().click();
                return {first, 'then "u12r1 News"': second};
            });
            fact('R4 db', rows(cid));
            await L.sleep(800);
            await step('R5 Add Announcement "u12r1 Late", type "u12r1 Event", Save', async () => {
                const d = await L.openPanel(page);
                await d.locator('input[name="title-en"]').fill('u12r1 Late');
                await d.getByRole('radio', {name: 'u12r1 Event', exact: true}).check();
                const first = await L.pressSave(page, d);
                record('stale-add', await screen(page));
                if (!first.dialogOpen) return {first};
                await d.getByRole('radio', {name: 'u12r1 News', exact: true}).check();
                return {first, 'then "u12r1 News"': await L.pressSave(page, d)};
            });
            fact('R5 db', rows(cid));
        } else if (site) {
            // S1, S2
            await signIn(page, 'admin');
            await step('S2 create a second journal (press, server) "u12r1 Second"', () => L.createContext(page, app, {name: 'u12r1 Second', initials: 'U12R1', path: 'u12r1second', email: 'u12r1second@mailinator.com'}));
            // S3
            await step('S3 enable the site\'s announcements', () => L.enableSiteAnnouncements(app, page));
            // S4
            L.useSiteScope(true);
            await step('S4 types tab', () => L.openSiteTab(app, page, 'Announcement Types'));
            await step('S4 add "u12r1 Site event"', () => L.addType(page, 'u12r1 Site event'));
            await step('S4 add "u12r1 Site news"', () => L.addType(page, 'u12r1 Site news'));
            // S5
            await step('S5 Announcements tab after a reload', () => L.openSiteTab(app, page, 'Announcements'));
            const notice = await step('S5 add "u12r1 Site notice"', () => L.addAnnouncement(page, {title: 'u12r1 Site notice', type: 'u12r1 Site event'}));
            await step('S5 add "u12r1 Site moved"', () => L.addAnnouncement(page, {title: 'u12r1 Site moved', type: 'u12r1 Site event'}));
            await step('S5 add "u12r1 Site bulletin"', () => L.addAnnouncement(page, {title: 'u12r1 Site bulletin', type: 'u12r1 Site news'}));
            await step('S5 add "u12r1 Site plain" (no type)', () => L.addAnnouncement(page, {title: 'u12r1 Site plain'}));
            // S6: the way round, another type before the removal
            await step('S6 Edit "u12r1 Site moved": type "u12r1 Site news"', () => L.changeType(page, 'u12r1 Site moved', 'u12r1 Site news'));
            record('site-list', await screen(page));
            fact('site db before', rows(null));
            // S7
            await signOut(page);
            await step('S7 public list before', () => L.readPublicList(app, page, 'index'));
            if (notice && notice.view) await step('S7 Site notice page before', () => L.follow(app, page, notice.view));
            // S8
            await signIn(page, 'admin');
            await step('S8 types tab', () => L.openSiteTab(app, page, 'Announcement Types'));
            let dlg = null;
            await step('S8 Remove dialog', async () => { const o = await L.openRemoveType(page, 'u12r1 Site event'); dlg = o.dialog; return o.read; });
            if (dlg) await step('S8 OK', () => L.confirmOk(page, dlg));
            const s8 = await screen(page);
            fact('S8 notices', s8.notices);
            fact('S8 types after', await L.typeNames(page).catch((e) => ({error: L.flat(e.message)})));
            record('site-after-remove', s8);
            // S9
            await step('S9 Announcements tab, no reload', async () => { await L.openSiteTab(app, page, 'Announcements', {reload: false}); return L.listTitles(page); });
            await step('S9 after a reload', async () => { await L.openSiteTab(app, page, 'Announcements'); return L.listTitles(page); });
            fact('site db after', rows(null));
            // S10
            await signOut(page);
            await step('S10 public list after', () => L.readPublicList(app, page, 'index'));
            if (notice && notice.view) await step('S10 Site notice address after', () => L.follow(app, page, notice.view));
        } else {
            const cid = ctxId(app.contextPath);
            // 1
            await signIn(page, 'rvaca');
            // 2
            await step('2 enable announcements', () => L.enableAnnouncements(app, page));
            // 3
            await step('3 open Announcements', () => L.openManagement(app, page));
            await step('3 types tab', () => L.openTab(page, 'Announcement Types'));
            await step('3 add "u12r1 Event"', () => L.addType(page, 'u12r1 Event'));
            await step('3 add "u12r1 News"', () => L.addType(page, 'u12r1 News'));
            record('3-types', await screen(page));
            // 4
            await step('4 reload', () => L.openManagement(app, page));
            // 5–7
            const ws = await step('5 add "u12r1 Workshop"', () => L.addAnnouncement(page, {title: 'u12r1 Workshop', type: 'u12r1 Event'}));
            await step('6 add "u12r1 Conference"', () => L.addAnnouncement(page, {title: 'u12r1 Conference', type: 'u12r1 Event'}));
            await step('7 add "u12r1 Newsletter"', () => L.addAnnouncement(page, {title: 'u12r1 Newsletter', type: 'u12r1 News'}));
            record('7-list', await screen(page));
            fact('db before', rows(cid));
            // 8
            await signOut(page);
            await step('8 public list before', () => L.readPublicList(app, page));
            record('8-public-before', await screen(page));
            if (ws && ws.view) await step('8 Workshop page before', () => L.follow(app, page, ws.view));
            // 9
            await signIn(page, 'rvaca');
            await step('9 open Announcements', () => L.openManagement(app, page));
            await step('9 types tab', () => L.openTab(page, 'Announcement Types'));
            let dlg = null;
            await step('9 Remove dialog', async () => { const o = await L.openRemoveType(page, 'u12r1 Event'); dlg = o.dialog; return o.read; });
            record('9-dialog', await screen(page));
            if (dlg) await step('9 OK', () => L.confirmOk(page, dlg));
            const s9 = await screen(page);
            fact('9 notices', s9.notices);
            fact('9 types after', await L.typeNames(page).catch((e) => ({error: L.flat(e.message)})));
            record('9-after', s9);
            // 10
            await step('10 Announcements tab, no reload', async () => { await L.openTab(page, 'Announcements'); return L.listTitles(page); });
            record('10-list-stale', await screen(page));
            await step('10 after reload', async () => { await L.openManagement(app, page); return L.listTitles(page); });
            record('10-list-reloaded', await screen(page));
            fact('db after', rows(cid));
            // 11
            await signOut(page);
            await step('11 public list after', () => L.readPublicList(app, page));
            record('11-public-after', await screen(page));
            if (ws && ws.view) await step('11 Workshop address after', () => L.follow(app, page, ws.view));
        }
        await idle(page).catch(() => {});
        fact('errors', {script: errs, server: fails});
    } finally {
        L.useSiteScope(false);
        record(`${nb ? 'nb' : site ? 'site' : stale ? 'stale' : 'steps'}-facts`, facts);
        await close();
    }
});
