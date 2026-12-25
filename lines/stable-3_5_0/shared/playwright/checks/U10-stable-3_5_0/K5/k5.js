// U10 on stable-3_5_0, claim check K5: "Date & Time" and where its formats print, who may do what, the
// Settings Wizard's "Appearance", side effects, "Publishing Mode".
// Spec: lines/stable-3_5_0/docs/specs/U10-appearance-and-theming.md, Purpose, Actors, Fields' opening and
// "Date & Time", Rules 31–34, Side effects, Settings bullets 22, 25, 27, the cross-feature pointers,
// register A8, A9, A18, A19 and the retired OJS4; notes td39–td42, td46, td47.
//
// Two of main's kept scripts run on this version and hold the basic walk; a re-run needs them, per app:
//   L='PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U10-stable-3_5_0 PROBE_AGENT=ccK5m PROBE_RUN=s1 RUN=s1'
//   env $L bin/app-lock.sh shared <app> -- node bin/probe.js <app> shared/playwright/checks/U10/K5/k5.js
//   env $L PHASES=seed,fresh,dates bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <app> shared/playwright/checks/U10/K4/k4.js
// then this file:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U10-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U10-stable-3_5_0/K5/k5.js
// The second run is the same under PROBE_RUN=s2. Facts are in facts-<run>-<app>.json. The pictures and files
// of Side effects (replaced, removed, their old addresses) are K3/k3.js, PART=remove.
//
// PART: a comma list, default all, in this order. The date parts share the scratch context D of the part
// "seed" (its state in outFile('k5-state.json')) and need it once per run; the others seed their own.
//   seed     D: French under "UI" and "Forms", a published item with two versions, an item in review with a
//            reviewer in each state, a discussion with a reply, a library file, a file with a note; every
//            date of theirs written as 1 November 2026, 15:05 (a day with an ordinal ending, "1er" in French)
//   base     every screen that prints a date, before the tab is ever saved, in English and French
//   short    "24.09.2026" under "Date (Short)", "24 September 2026" under "Date": the same screens; what the
//            saves leave in the mail catcher, the notifications and the activity log
//   time     "3:05PM" under "Time": the same screens
//   custom   "jS M Y" and "jS M Y H:i" typed under "Custom", in both languages: the same screens
//   empty    "Custom" with an empty box, one group at a time
//   ready    the ready combined choice pressed after the date above it was changed, on one page
//   more     "24 September 2026" under "Date" and a "Custom" of its own under each other group, so that a date
//            tells its group: a reviewer's "History", "Upload/Select Files", Statistics by day
//   admin    the Site Administrator holding Reader alone, then no role: Settings › Website, the wizard
//   perm     manager-level roles without and with "Permit changes to Settings"
//   wizard   the wizard's fields beside the own tab's, before and after a first issue; a save of several
//            fields; a change left unsaved
//   posting  {OPS} "Posting Mode"; {OJS} "Publishing Mode": the home page
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, apiAs, drainJobs, outFile} = require('../../../probe');

const ALL = ['seed', 'base', 'short', 'time', 'custom', 'empty', 'ready', 'more', 'admin', 'perm', 'wizard', 'posting'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const DATED = ['base', 'short', 'time', 'custom', 'empty', 'ready', 'more'];
const RUN = process.env.PROBE_RUN || '';
const T = 30_000;
const DAY = '2026-11-01';
const AT = `${DAY} 15:05:00`;
const REPLY = `${DAY} 21:07:00`; // later than the first message: the list takes the earliest one for the discussion's own
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const bare = (u) => String(u || '').replace(/https?:\/\/[^/]+/, '').replace(/^\/index\.php/, '');
const DATEY = /20\d\d|\b\d{1,2}:\d{2}/;
/** The lines of a text that carry a date or a time, each with the line before it. */
const dated = (text) => { const l = String(text || '').split('\n').map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean); const out = []; l.forEach((x, i) => { if (DATEY.test(x)) out.push(`${flat(l[i - 1] || '', 60)} | ${flat(x, 160)}`); }); return [...new Set(out)].slice(0, 40); };

forEachApp(async (app) => {
    const isOjs = app.name === 'ojs', isOmp = app.name === 'omp', isOps = app.name === 'ops';
    const CT = app.contextTables;
    const stateFile = outFile('k5-state.json');
    let st = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : null;
    const saveState = () => fs.writeFileSync(stateFile, JSON.stringify(st, null, 2));
    const fact = (k, v) => { record('facts', {[k]: v}, {merge: true}); console.log(`[k5 ${app.name} ${RUN}] ${k}: ${JSON.stringify(v).slice(0, 1800)}`); };
    const url = (c, p = '', lc = 'en') => app.url(`/index.php/${c}${lc ? `/${lc}` : ''}${p}`);
    const itemPath = (id) => (isOjs ? `/article/view/${id}` : isOmp ? `/catalog/book/${id}` : `/preprint/view/${id}`);

    const M = await launch(app), A = await launch(app), V = await launch(app);
    const page = M.page, author = A.page, vis = V.page;
    const dialogs = [];
    for (const p of [page, author, vis]) p.on('dialog', (d) => { dialogs.push(`${d.type()}: ${flat(d.message(), 200)}`); d.accept().catch(() => {}); });
    const snap = async (p, name, extra = {}) => { const s = await screen(p).catch((e) => ({url: p.url(), screenError: flat(e.message, 200)})); record(name, {...s, ...extra}); await shot(p, name).catch(() => {}); return s; };
    const go = async (p, u) => { await p.goto('about:blank').catch(() => {}); const r = await p.goto(u).catch(() => null); await idle(p).catch(() => {}); await sleep(400); return r ? r.status() : null; };
    const step = async (name, fn) => { const o = {}; const n = dialogs.length; try { await fn(o); } catch (e) { o.ERR = flat(e.stack || e.message, 700); await snap(page, `err-${name}`); } if (dialogs.length > n) o.dialogs = dialogs.slice(n); fact(name, o); return o; };
    const as = async (p, who, c) => { await signIn(p, who, {contextPath: c}); await idle(p).catch(() => {}); };

    // ------------------------------------------------------------------ Settings › Website
    const openTab = async (c, top, side, lc = 'en') => {
        await go(page, url(c, '/management/settings/website', lc));
        await page.locator(`#${top}-button`).first().click(); await sleep(300);
        await page.locator(`[id="${side}-button"]`).first().click();
        const f = page.locator(`[id="${side}"] form`).first(); await f.waitFor({timeout: T}); await idle(page); await sleep(500);
        return f;
    };
    const press = async (f) => {
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null);
        await f.getByRole('button', {name: /^(Save|Enregistrer)$/}).last().click();
        const r = await w;
        const saved = await f.locator('[role="status"]').filter({hasText: /Saved|Enregistr/}).first().waitFor({timeout: 6000}).then(() => true, () => false);
        await idle(page); return {status: r && r.status(), saved};
    };
    const GROUPS = ['dateFormatLong', 'dateFormatShort', 'timeFormat', 'datetimeFormatLong', 'datetimeFormatShort'];
    const radios = (f, g, lc = 'en') => f.locator(`input[type="radio"][name="${g}-${lc}"]`);
    const labelOf = (r) => r.locator('xpath=ancestor::label[1]');
    const choices = async (f, g, lc = 'en') => radios(f, g, lc).evaluateAll((l) => l.map((e) => { const x = e.closest('label'); const t = x.querySelector('input[type="text"]'); return `${e.checked ? '*' : ''}${x.innerText.replace(/\s+/g, ' ').trim()}${t ? ` [${t.value}]` : ''}`; }));
    const tabState = async (f, lcs = ['en']) => { const o = {}; for (const lc of lcs) for (const g of GROUPS) o[`${g} ${lc}`] = await choices(f, g, lc); return o; };
    const custom = async (f, g, text, lc = 'en') => { const r = radios(f, g, lc).last(); await r.check(); await sleep(200); const box = labelOf(r).locator('input[type="text"]'); await box.fill(text); await sleep(300); };
    const stored = (c) => sql(app, `select setting_name||' '||locale||' = '||coalesce(setting_value,'<null>') from ${CT.settings} where ${CT.id}=${c} and (setting_name like 'date%Format%' or setting_name='timeFormat') order by 1`).split('\n').filter(Boolean);
    const dateTab = (lc) => openTab(st.D, 'setup', 'dateTime', lc);
    /** Every group back on its first choices, the combined ones on the ready choice. */
    const reset = async (lcs = ['en']) => {
        let f = await dateTab(); if (lcs.includes('fr_CA')) { await f.locator('.pkpFormLocales button').filter({hasText: 'French'}).first().click(); await sleep(300); }
        for (const lc of lcs) for (const [g, v] of [['dateFormatLong', 'F j, Y'], ['dateFormatShort', 'Y-m-d'], ['timeFormat', 'h:i A']]) await f.locator(`input[type="radio"][name="${g}-${lc}"][value="${v}"]`).check();
        await press(f);
        f = await dateTab(); if (lcs.includes('fr_CA')) { await f.locator('.pkpFormLocales button').filter({hasText: 'French'}).first().click(); await sleep(300); }
        for (const lc of lcs) for (const g of ['datetimeFormatLong', 'datetimeFormatShort']) await radios(f, g, lc).first().check();
        return press(f);
    };

    // ------------------------------------------------------------------ the screens that print a date
    const workflow = (id, key, lc, mine = false) => url(st.D, `/dashboard/${mine ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`, lc);
    const readLibrary = async (label, lc) => {
        await go(page, url(st.D, '/management/settings/workflow', lc)); await page.locator('#library-button').first().click();
        const row = page.locator('tr.gridRow').filter({hasText: 'K5 library file'}).first(); await row.waitFor({timeout: T}); await idle(page);
        await row.locator('a.show_extras').first().click(); await sleep(400); await row.locator('xpath=following-sibling::tr[1]').locator('a').first().click();
        await page.locator('[role="dialog"]:visible td.value').first().waitFor({timeout: T}); await idle(page); await sleep(500); await snap(page, `${label}-library`);
        return (await page.locator('[role="dialog"]:visible tr').filter({has: page.locator('td.label')}).allInnerTexts()).map((x) => flat(x)).filter((x) => DATEY.test(x) || /\d/.test(x));
    };
    const readDiscussion = async (label, lc) => {
        const list = page.locator('div[id^="component-grid-queries-queriesgrid"]').filter({visible: true}).first(); await list.waitFor({timeout: 45_000});
        const row = list.locator('tr.gridRow').filter({hasText: 'K5 discussion'}).first(); await row.waitFor({timeout: T}); await idle(page);
        const o = {row: (await row.locator('td').allInnerTexts()).map((x) => flat(x))};
        await row.locator('td').first().locator('a').filter({hasText: 'K5 discussion'}).first().click();
        const msg = page.locator('#readQueryContainer:visible div[id^="component-grid-queries-querynotesgrid"] tr.gridRow'); await msg.first().waitFor({timeout: T}); await idle(page); await sleep(500);
        o.messages = (await msg.allInnerTexts()).map((x) => flat(x)); await snap(page, `${label}-discussion`); return o;
    };
    const readEditorial = async (label, lc) => {
        const o = {}; const n = `${label}-${lc}`;
        const part = async (k, fn) => { try { o[k] = await fn(); } catch (e) { o[k] = `ERR ${flat(e.message, 260)}`; await snap(page, `err-${n}-${k}`); } };
        await part('library', () => readLibrary(n, lc));
        await part('stage', async () => { await go(page, workflow(st.talk, st.stageKey, lc)); await page.locator('div[id^="component-grid-queries-queriesgrid"]').filter({visible: true}).first().waitFor({timeout: 45_000}); await idle(page); await sleep(1200); const s = await snap(page, `${n}-stage`); return dated(s.text && s.text.dialog); });
        await part('discussion', () => readDiscussion(n, lc));
        if (!isOps) {
            await part('readReview', async () => { await go(page, workflow(st.talk, st.stageKey, lc)); const rv = page.getByRole('row').filter({hasText: 'K5Reviewer3'}).first(); await rv.waitFor({timeout: T}); await idle(page); const b = rv.getByRole('button', {name: /^(Read Review|Lire l.*valuation)$/}); let menu = null;
                if (await b.count()) await b.first().click(); else { await rv.getByRole('button').last().click(); await sleep(400); const m = page.getByRole('menuitem'); menu = (await m.allInnerTexts()).map((x) => flat(x)); await m.filter({hasText: /Review Details|Read Review|valuation/}).first().click(); } await sleep(1500); await idle(page); await sleep(800); const s = await snap(page, `${n}-read-review`); return {menu, lines: dated(await page.locator('[role="dialog"]:visible').last().innerText())}; });
            await part('fileNote', async () => {
                await go(page, workflow(st.talk, 'workflow_1', lc)); const row = page.locator('[role="dialog"]').getByRole('row').filter({hasText: 'article.pdf'}).first(); await row.waitFor({timeout: T}); const r = {list: flat(await row.innerText())};
                await row.getByRole('button').last().click(); await sleep(400); await page.getByRole('menuitem').filter({hasText: /More Information|Information d.taill/}).first().click(); await sleep(1500); await idle(page);
                const win = page.locator('[role="dialog"]:visible').last(); await win.getByRole('tab').filter({hasText: /^\s*Notes\s*$/}).first().click(); await idle(page); await sleep(1000); await snap(page, `${n}-file-note`); r.notes = dated(await win.innerText());
                await win.getByRole('tab').first().click(); await idle(page); await sleep(1000); r.history = dated(await win.innerText()).slice(0, 4); return r;
            });
            await part('dashboard', async () => {
                await go(page, url(st.D, '/dashboard/editorial?currentViewId=active', lc)); const row = page.getByRole('row').filter({hasText: 'Talk Item'}).first(); await row.waitFor({timeout: T}); await idle(page); await snap(page, `${n}-dashboard`);
                const r = {row: flat(await row.innerText())}; const b = row.locator('button[id^="headlessui-popover-button"]'); r.names = await b.evaluateAll((l) => l.map((e) => (e.getAttribute('aria-label') || e.innerText || '').replace(/\s+/g, ' ').trim())); r.popovers = [];
                for (let i = 0; i < await b.count(); i++) { await b.nth(i).click(); const p = row.locator('[id^="headlessui-popover-panel"]').first(); await p.waitFor({timeout: 8000}).catch(() => {}); r.popovers.push(flat(await p.innerText().catch(() => null), 260)); if (i === 0) await snap(page, `${n}-dashboard-popover`); await b.nth(i).click().catch(() => {}); await sleep(300); }
                return r;
            });
        }
        await part('users', async () => { await go(page, url(st.D, '/management/settings/access', lc)); const row = page.locator('table tr').filter({hasText: 'K5Reader'}).first(); await row.waitFor({timeout: T}); await idle(page); await sleep(500); await snap(page, `${n}-users`); const t = page.locator('table').filter({hasText: 'K5Reader'}).first(); return {heads: (await t.locator('th').allInnerTexts()).map((x) => flat(x, 60)).slice(0, 8), row: flat(await row.innerText())}; });
        await part('author', async () => { await go(author, workflow(st.talk, isOps ? null : st.stageKey, lc, true)); await sleep(1500); const s = await snap(author, `${n}-author`); const txt = (s.text && s.text.dialog) || ''; return {hasNotifications: /\n(Notifications|Avis)\n/.test(txt), lines: dated(txt)}; });
        if (isOjs) await part('authorEmail', async () => { const h = author.locator('h3').filter({hasText: /^\s*(Notifications|Avis)\s*$/}).filter({visible: true}).first(); await h.locator('xpath=following-sibling::ul[1]/li').first().locator('a, button').first().click(); await sleep(1200); await idle(author); const s = await snap(author, `${n}-author-email`); return dated(s.text && s.text.dialog).slice(0, 6); });
        return o;
    };
    const readPublic = async (label, lc) => {
        const o = {}; const n = `${label}-${lc}`;
        const pages = {home: '', item: itemPath(st.pub), announcements: '/announcement', announcement: `/announcement/view/${st.ann}`, search: '/search?query=Dated',
            ...(isOjs ? {issue: '/issue/current', archive: '/issue/archive'} : {}), ...(isOmp ? {catalog: '/catalog', chapter: `${itemPath(st.pub)}/chapter/${st.chapter}`} : {}), ...(isOps ? {preprints: '/preprints'} : {})};
        for (const [k, p] of Object.entries(pages)) { const s = await go(vis, url(st.D, p, lc)); const x = await snap(vis, `${n}-pub-${k}`); o[k] = {status: s, dates: dated(x.text && x.text.main).slice(0, 8)}; }
        return o;
    };
    const readAll = async (label, lcs) => { for (const lc of lcs) { await step(`${label}-${lc}-public`, async (o) => Object.assign(o, await readPublic(label, lc))); await step(`${label}-${lc}-editorial`, async (o) => Object.assign(o, await readEditorial(label, lc))); } };

    try {
        // ================================================================ seed
        if (on('seed') || (DATED.some(on) && !st)) {
            const D = tag('u10sk5d');
            const who = [[`${D}m`, ['manager'], 'Mia', 'K5Manager'], [`${D}a`, ['author'], 'Abe', 'K5Author'], [`${D}r`, ['reader'], 'Rae', 'K5Reader']];
            if (!isOps) for (const [i, g] of [[1, 'Ira'], [2, 'Ana'], [3, 'Cy'], [4, 'Dee']]) who.push([`${D}v${i}`, ['externalReviewer'], g, `K5Reviewer${i}`]);
            const ctx = await app.api.createContext({tag: D, context: {name: {en: `K5 Dates ${RUN}`}, acronym: 'KFD', country: 'CA', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
                users: who.map(([username, roles, givenName, familyName]) => ({username, roles, givenName, familyName})), enableAnnouncements: true, numAnnouncementsHomepage: 1, announcements: [{title: {en: 'K5 news'}, descriptionShort: {en: '<p>Short.</p>'}}],
                libraryFiles: [{name: 'K5 library file', type: 'Other'}], ...(isOjs ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {}), ...(isOps ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {})});
            const pub = await app.api.createSubmission({tag: `${D}s1`, context: D, submitter: `${D}a`, title: 'Dated Item', published: true, datePublished: DAY, ...(isOjs ? {issue: {volume: 1, number: 1, year: 2026}} : {}), ...(isOmp ? {chapters: [{title: 'Tides', page: true, authors: [`${D}a`]}]} : {})});
            const talk = await app.api.createSubmission({tag: `${D}s2`, context: D, submitter: `${D}a`, title: 'Talk Item',
                ...(isOps ? {} : {decisions: ['sendExternalReview'], files: [{file: 'article.pdf', note: 'K5 note'}], reviewRounds: [{files: [{file: 'article.pdf'}], reviewers: [{username: `${D}v1`, status: 'invited'}, {username: `${D}v2`, status: 'accepted'}, {username: `${D}v3`, status: 'completed'}, {username: `${D}v4`, status: 'declined'}]}]}),
                tasks: [{title: 'K5 discussion', creator: `${D}m`, participants: [`${D}m`, `${D}a`], message: 'K5 message'}]});
            st = {D, idD: ctx.contextId, ann: ctx.announcements[0].id, pub: pub.submissionId, chapter: pub.chapters ? pub.chapters[0].id : null, talk: talk.submissionId, rounds: talk.reviewRounds || null};
            st.stageKey = isOps ? 'workflow_5' : `workflow_3_${st.rounds[0].id}`; saveState(); fact('seed', st);
            note(`K5 [${app.name}] ${RUN}: dates ${D} (id ${st.idD}, French under UI and Forms; item ${st.pub} with two versions, item ${st.talk} in review; every date 1 November 2026 15:05)`);
            await as(page, `${D}m`, D);
            await step('seed-version', async (o) => {
                const pid = sql(app, `select max(publication_id) from publications where submission_id=${st.pub}`);
                const v = await apiAs(page, 'POST', `submissions/${st.pub}/publications/${pid}/version`); const vid = v.ok() ? (await v.json()).id : null; o.create = v.status();
                const p2 = vid ? await apiAs(page, 'PUT', `submissions/${st.pub}/publications/${vid}/publish`) : null; o.publish = p2 && p2.status(); if (p2 && !p2.ok()) o.said = flat(await p2.text(), 300);
            });
            await step('seed-reply', async (o) => {
                const {DiscussionList} = require('../../../pages/TasksDiscussionsPages.js'); void DiscussionList;
                await go(page, workflow(st.talk, st.stageKey, 'en')); await readDiscussion('seed-before-reply', 'en');
                const box = page.locator('#readQueryContainer:visible'); await box.locator('a').filter({hasText: /Add Message/}).first().click();
                const f = page.locator('#noteForm:visible, form[id^="noteForm"]:visible').last(); await f.waitFor({timeout: T}); await idle(page); await sleep(1200);
                await f.frameLocator('iframe').first().locator('body').click(); await page.keyboard.type('K5 reply'); await sleep(300);
                await f.getByRole('button', {name: /^OK$/}).first().click(); await sleep(1500); await idle(page); await snap(page, 'seed-reply'); o.row = flat(await page.locator('div[id^="component-grid-queries-queriesgrid"]').filter({visible: true}).first().locator('tr.gridRow').first().innerText());
            });
            if (isOjs) await step('seed-decision', async (o) => {
                const {DecisionPage} = require('../../../../../apps/ojs/playwright/pages/ReviewStagePages.js');
                await go(page, url(D, `/decision/record/${st.talk}?decision=4&reviewRoundId=${st.rounds[0].id}`)); const d = new DecisionPage(page); await d.completeAll(); await snap(page, 'seed-decision'); o.at = bare(page.url());
            });
            await drainJobs(app);
            // every date at one moment: the state a journal reaches by itself on that day
            const subs = `${st.pub},${st.talk}`;
            const notes = `select note_id from notes n where (n.assoc_type=1048586 and n.assoc_id in (select query_id from queries where assoc_id in (${subs}))) or (n.assoc_type=515 and n.assoc_id in (select submission_file_id from submission_files where submission_id in (${subs})))`;
            for (const q of [
                `update notes set date_created='${AT}', date_modified='${AT}' where note_id in (${notes})`,
                `update notes set date_created='${REPLY}' where contents like '%K5 reply%' and note_id in (${notes})`,
                `update library_files set date_uploaded='${AT}', date_modified='${AT}' where context_id=${st.idD}`,
                `update submission_files set created_at='${AT}', updated_at='${AT}' where submission_id in (${subs})`,
                `update email_log set date_sent='${AT}' where assoc_id in (${subs}) and assoc_type=1048585`,
                `update event_log set date_logged='${AT}' where (assoc_type=1048585 and assoc_id in (${subs})) or (assoc_type=515 and assoc_id in (select submission_file_id from submission_files where submission_id in (${subs})))`,
                `update user_user_groups set date_start='${AT}' where user_group_id in (select user_group_id from user_groups where context_id=${st.idD}) and user_id<>(select user_id from users where username='admin')`,
                `update review_assignments set date_assigned='${AT}', date_notified='${AT}', date_due='${AT}', date_response_due='${AT}', date_confirmed=case when date_confirmed is null then null else timestamp '${AT}' end, date_completed=case when date_completed is null then null else timestamp '${AT}' end where submission_id in (${subs})`,
                `update publications set date_published='${DAY}' where submission_id=${st.pub}`,
                `update submissions set date_submitted='${AT}' where submission_id in (${subs})`,
                `update announcements set date_posted='${AT}' where announcement_id=${st.ann}`,
                ...(isOjs ? [`update issues set date_published='${AT}' where journal_id=${st.idD}`] : []),
            ]) { try { sql(app, q); } catch (e) { fact('seed-sql-error', flat(`${q} :: ${e.message}`, 600)); } }
        }
        if (DATED.some(on)) { await as(page, `${st.D}m`, st.D); await as(author, `${st.D}a`, st.D); }

        // ================================================================ base (Settings 27, Fields)
        if (on('base')) {
            await step('base-tab', async (o) => { o.stored = stored(st.idD); const f = await dateTab(); await f.locator('.pkpFormLocales button').filter({hasText: 'French'}).first().click(); await sleep(300); Object.assign(o, await tabState(f, ['en', 'fr_CA'])); o.link = await f.locator('a').evaluateAll((l) => l.map((a) => `${a.innerText} -> ${a.href}`)); o.sideTabs = await page.locator('[role="tab"]').evaluateAll((l) => l.filter((t) => t.offsetParent).map((t) => t.innerText.trim())); await snap(page, 'base-tab'); });
            await readAll('base', ['en', 'fr_CA']);
        }
        // ================================================================ short (Rules 31, 32; td46; Side effects)
        const traces = () => ({tasks: sql(app, `select count(*) from notifications where context_id=${st.idD}`), log: sql(app, `select count(*) from event_log where user_id=(select user_id from users where username='${st.D}m')`), emailLog: sql(app, `select count(*) from email_log where assoc_id in (${st.pub},${st.talk})`)});
        const mails = async () => { let n = 0; for (const s of ['m', 'a', 'r']) n += await app.mail.count({to: `${st.D}${s}@mail.test`}); return n; };
        if (on('short')) {
            await step('short-save', async (o) => {
                o.before = {...traces(), mail: await mails()};
                const f = await dateTab(); await f.locator('input[name="dateFormatShort-en"][value="d.m.Y"]').check(); await f.locator('input[name="dateFormatLong-en"][value="j F Y"]').check(); await sleep(300);
                o.onPage = await tabState(f); o.save = await press(f); await snap(page, 'short-saved'); o.stored = stored(st.idD); o.reloaded = await tabState(await dateTab()); await sleep(2000); o.after = {...traces(), mail: await mails()};
            });
            await readAll('short', ['en']);
        }
        // ================================================================ time (A8, td41)
        if (on('time')) {
            await step('time-save', async (o) => { o.reset = await reset(); const f = await dateTab(); await f.locator('input[name="timeFormat-en"][value="g:ia"]').check(); await sleep(300); o.onPage = await tabState(f); o.save = await press(f); o.stored = stored(st.idD); o.reloaded = await tabState(await dateTab()); await snap(page, 'time-tab'); });
            await readAll('time', ['en']);
        }
        // ================================================================ custom (Rules 33, 33a; A18; td47)
        if (on('custom')) {
            await step('custom-save', async (o) => {
                o.reset = await reset(['en', 'fr_CA']); let f = await dateTab(); await f.locator('.pkpFormLocales button').filter({hasText: 'French'}).first().click(); await sleep(300);
                await custom(f, 'dateFormatShort', 'jS M Y'); o.afterShortOnly = await choices(f, 'datetimeFormatShort');
                if (isOmp) for (const lc of ['en', 'fr_CA']) await custom(f, 'dateFormatLong', 'jS M Y', lc);
                await custom(f, 'datetimeFormatShort', 'jS M Y H:i'); for (const g of ['dateFormatShort', 'datetimeFormatShort']) await custom(f, g, g === 'dateFormatShort' ? 'jS M Y' : 'jS M Y H:i', 'fr_CA');
                o.onPage = await tabState(f, ['en', 'fr_CA']); await snap(page, 'custom-typed'); o.save = await press(f); o.stored = stored(st.idD);
                f = await dateTab(); await f.locator('.pkpFormLocales button').filter({hasText: 'French'}).first().click(); await sleep(300); o.reloaded = await tabState(f, ['en', 'fr_CA']); await snap(page, 'custom-tab');
            });
            await readAll('custom', ['en', 'fr_CA']);
            await step('custom-short-alone', async (o) => { // the pattern under "Date (Short)" alone: the combined choice follows it
                o.reset = await reset(['en', 'fr_CA']); let f = await dateTab(); await custom(f, 'dateFormatShort', 'jS M Y'); o.onPage = await choices(f, 'datetimeFormatShort'); o.save = await press(f); o.stored = stored(st.idD).filter((x) => / en /.test(x)); f = await dateTab(); o.reloaded = await choices(f, 'datetimeFormatShort'); o.library = await readLibrary('custom-short-alone', 'en');
            });
        }
        // ================================================================ empty (Rule 33, A9, Settings 27)
        if (on('empty')) for (const g of ['dateFormatShort', 'timeFormat', 'dateFormatLong', 'datetimeFormatShort', 'datetimeFormatLong']) await step(`empty-${g}`, async (o) => {
            o.reset = await reset(['en', 'fr_CA']); let f = await dateTab();
            // another choice first, so that a return to the installation's default shows
            if (g === 'dateFormatShort') await f.locator('input[name="dateFormatShort-en"][value="d.m.Y"]').check(); if (g === 'timeFormat') await f.locator('input[name="timeFormat-en"][value="H:i"]').check(); if (g === 'dateFormatLong') await f.locator('input[name="dateFormatLong-en"][value="j F Y"]').check(); if (/^datetime/.test(g)) await custom(f, g, 'd/m/Y'); await press(f);
            o.storedBefore = stored(st.idD).filter((x) => / en /.test(x));
            f = await dateTab(); await custom(f, g, ''); o.onPage = await tabState(f); await snap(page, `empty-${g}-typed`); o.save = await press(f); o.stored = stored(st.idD).filter((x) => / en /.test(x));
            f = await dateTab(); o.reloaded = await tabState(f); await snap(page, `empty-${g}-reloaded`);
            o.library = await readLibrary(`empty-${g}`, 'en'); await go(page, workflow(st.talk, st.stageKey, 'en')); o.discussion = await readDiscussion(`empty-${g}`, 'en');
            await go(vis, url(st.D, itemPath(st.pub))); o.item = dated((await snap(vis, `empty-${g}-item`)).text.main).slice(0, 6);
            if (g === 'dateFormatShort') { f = await dateTab(); await f.locator('input[name="dateFormatShort-en"][value="d.m.Y"]').check(); o.repairPage = await choices(f, 'datetimeFormatShort'); o.repair = await press(f); o.repairLibrary = await readLibrary('empty-repair', 'en'); }
        });
        // ================================================================ ready (Rule 32)
        if (on('ready')) await step('ready', async (o) => {
            o.reset = await reset(['en', 'fr_CA']); let f = await dateTab(); await custom(f, 'datetimeFormatShort', 'd/m/Y H:i'); await f.locator('input[name="dateFormatShort-en"][value="d.m.Y"]').check(); await sleep(300); o.onCustom = await choices(f, 'datetimeFormatShort');
            await radios(f, 'datetimeFormatShort').first().check(); await sleep(300); o.readyPressed = await choices(f, 'datetimeFormatShort'); await snap(page, 'ready-pressed'); o.save = await press(f); o.samePage = await choices(f, 'datetimeFormatShort'); o.stored = stored(st.idD).filter((x) => / en /.test(x));
            f = await dateTab(); o.reloaded = await tabState(f); await snap(page, 'ready-reloaded'); o.library = await readLibrary('ready', 'en');
            // the same with "Date" and "Time"
            o.reset2 = await reset(['en', 'fr_CA']); f = await dateTab(); await custom(f, 'datetimeFormatLong', 'd/m/Y H:i'); await f.locator('input[name="timeFormat-en"][value="H:i"]').check(); await sleep(300); await radios(f, 'datetimeFormatLong').first().check(); o.longPressed = await choices(f, 'datetimeFormatLong'); o.save2 = await press(f); o.stored2 = stored(st.idD).filter((x) => / en /.test(x)); o.reloaded2 = await tabState(await dateTab());
            // the control: the date changed, the ready choice never left
            o.reset3 = await reset(['en', 'fr_CA']); f = await dateTab(); await f.locator('input[name="dateFormatShort-en"][value="d.m.Y"]').check(); await sleep(300); o.control = await choices(f, 'datetimeFormatShort'); o.save3 = await press(f); o.stored3 = stored(st.idD).filter((x) => / en /.test(x));
        });

        // ================================================================ more (Rule 31, A18)
        if (on('more')) {
            await step('more-save', async (o) => { o.reset = await reset(['en', 'fr_CA']); const f = await dateTab(); await custom(f, 'dateFormatShort', 'jS M Y'); await f.locator('input[name="dateFormatLong-en"][value="j F Y"]').check(); await custom(f, 'datetimeFormatLong', 'Y/m/d H:i'); await custom(f, 'datetimeFormatShort', 'jS M Y H:i'); o.save = await press(f); o.stored = stored(st.idD).filter((x) => / en /.test(x)); });
            if (!isOps) await step('more-history', async (o) => { await go(page, workflow(st.talk, st.stageKey, 'en')); const rv = page.getByRole('row').filter({hasText: 'K5Reviewer3'}).first(); await rv.waitFor({timeout: T}); await idle(page); await rv.getByRole('button').last().click(); await sleep(400); await page.getByRole('menuitem', {name: 'History', exact: true}).click(); await sleep(1500); await idle(page); await sleep(500); await snap(page, 'more-history'); o.lines = flat(await page.locator('[role="dialog"]:visible').last().innerText(), 900); });
            if (!isOps) await step('more-select-files', async (o) => { await go(page, workflow(st.talk, st.stageKey, 'en')); const b = page.getByRole('button', {name: 'Upload/Select Files', exact: true}).first(); await b.waitFor({timeout: T}); await idle(page); await b.click(); await sleep(1500); await idle(page); await sleep(800); await snap(page, 'more-select-files'); o.lines = dated(await page.locator('[role="dialog"]:visible').last().innerText()); });
            await step('more-stats', async (o) => {
                await go(page, url(st.D, '/stats/publications/publications')); await sleep(1500); await idle(page); const day = page.getByRole('button', {name: 'Daily', exact: true}); o.daily = await day.count(); if (o.daily) { await day.first().click(); await sleep(1500); await idle(page); }
                await snap(page, 'more-stats'); o.lines = dated(await page.locator('main, [role="main"], .app__main').first().innerText()).slice(0, 12); o.hiddenTable = await page.locator('table').evaluateAll((l) => l.map((t) => [...t.querySelectorAll('tr')].slice(0, 4).map((x) => x.textContent.replace(/\s+/g, ' ').trim().slice(0, 80))));
            });
        }

        // ------------------------------------------------------------------ the wizard
        const fieldsOf = (form) => form.evaluate((f) => [...f.querySelectorAll('.pkpFormField')].filter((x) => !x.parentElement.closest('.pkpFormField') && x.offsetParent).map((x) => { const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : ''); return `${t(x.querySelector('legend, .pkpFormFieldLabel, label'))}: ${[...x.querySelectorAll('input[type=radio],input[type=checkbox]')].map((i) => `${i.checked ? '*' : ''}${t(i.closest('label')).slice(0, 60)}`).join(' / ') || [...x.querySelectorAll('select')].map((s) => [...s.options].map((p) => `${p.selected ? '*' : ''}${p.text.trim()}`).join(', ')).join() || (x.querySelector('input') || {}).value}`; }));
        const openWizard = async (name, o) => {
            await go(page, app.url('/index.php/index/en/admin/contexts')); const row = page.locator('tr.gridRow').filter({hasText: name}).first(); await row.waitFor({timeout: T}); await row.locator('a.show_extras').click(); await sleep(400);
            const act = row.locator('xpath=following-sibling::tr[1]'); if (o) o.rowActions = (await act.locator('a').allInnerTexts()).map((x) => flat(x)).filter(Boolean); await act.getByRole('link', {name: 'Settings wizard', exact: true}).click(); await page.waitForURL(/admin\/wizard\//, {timeout: T}); await idle(page); await sleep(400);
            if (o) { o.tabs = await page.locator('[role="tablist"]').evaluateAll((l) => l.map((x) => [...x.querySelectorAll('[role="tab"]')].filter((t) => t.closest('[role="tablist"]') === x && t.offsetParent).map((t) => t.innerText.trim())).filter((x) => x.length)); o.h1 = flat(await page.locator('h1').first().innerText()); }
        };
        const wizardForm = async () => { await page.locator('#appearance-button').first().click(); const f = page.locator('#appearance form').first(); await f.waitFor({timeout: T}); await idle(page); await sleep(500); return f; };
        const colour = (f) => f.locator('.pkpFormField--color input').first();
        const typeColour = async (f, v) => { const b = colour(f); await b.fill(v); await b.press('Enter').catch(() => {}); await b.blur(); await sleep(400); return b.inputValue(); };
        const header = async (c, name) => { const v = await launch(app); try { const s = await v.page.goto(url(c)); await idle(v.page); const d = await v.page.evaluate(() => ({bg: getComputedStyle(document.querySelector('.pkp_structure_head')).backgroundColor, font: getComputedStyle(document.body).fontFamily.split(',')[0], headings: [...document.querySelectorAll('.pkp_structure_main h2')].map((h) => h.innerText.trim())})); await snap(v.page, name, {read: d}); return {status: s && s.status(), ...d}; } finally { await v.close(); } };
        const who = (c, extra = []) => [{username: `${c}m`, roles: ['manager'], givenName: 'Zoe', familyName: 'K5Manager'}, {username: `${c}a`, roles: ['author'], givenName: 'Abe', familyName: 'K5Author'}, ...extra];

        // ================================================================ admin (Actors, td39)
        if (on('admin')) {
            const X = tag('u10sk5x'), name = `K5 Admin ${X}`; const cx = await app.api.createContext({tag: X, context: {name, acronym: 'KFX'}, users: who(X, [{username: 'admin', roles: ['reader'], givenName: 'Site', familyName: 'Admin'}])});
            note(`K5 [${app.name}] ${RUN}: admin ${X} (id ${cx.contextId}; admin holds Reader, then nothing)`);
            const rolesHeld = () => sql(app, `select coalesce((select setting_value from user_group_settings s where s.user_group_id=g.user_group_id and s.setting_name='nameLocaleKey' limit 1),g.role_id::text) from user_user_groups u join user_groups g using (user_group_id) where g.context_id=${cx.contextId} and u.user_id=(select user_id from users where username='admin') and (u.date_end is null or u.date_end>now())`).split('\n').filter(Boolean);
            await step('admin-end-role', async (o) => {
                await as(page, 'admin', X); o.before = rolesHeld(); await go(page, url(X, '/management/settings/access')); const row = page.locator('table tr').filter({hasText: /\badmin\b/}).first(); await row.waitFor({timeout: T}); await row.locator('button').last().click(); await idle(page);
                o.menu = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); await page.getByRole('menuitem', {name: /^Edit$/}).first().click(); await page.waitForURL(/management\/settings\/user\/\d+/, {timeout: T}); const rr = page.locator('tr').filter({hasText: /manager/i}).filter({has: page.getByRole('button', {name: /Remove Role/i})}).first(); await rr.waitFor({timeout: T}); await rr.getByRole('button', {name: /Remove Role/i}).click(); await sleep(600);
                const dlg = page.locator('[role="dialog"]:visible').filter({hasText: /Remove Role/i}).last(); const w = page.waitForResponse((r) => r.request().method() !== 'GET' && /\/api\/v1\//.test(r.url()), {timeout: 15_000}).catch(() => null); await dlg.getByRole('button', {name: /^Remove Role$/i}).click(); const r = await w; o.answer = r && r.status(); await sleep(1500); o.after = rolesHeld(); await snap(page, 'admin-roles');
            });
            const visit = async (o, tagName, items) => {
                await as(page, 'admin', 'index'); await go(page, url(X, '/management/settings/website')); await sleep(1200); const s = await snap(page, `admin-website-${tagName}`); o.at = bare(page.url()); o.window = s.text && flat(s.text.dialog, 300); o.denied = /does not have access to this operation/.test(s.text ? s.text.main || '' : ''); o.sideMenu = await page.getByRole('navigation', {name: 'Site Navigation'}).locator('a, [role="button"]').evaluateAll((l) => l.map((e) => (e.getAttribute('aria-label') || e.innerText || '').trim()).filter(Boolean)).catch(() => []);
                const ok = page.locator('[role="dialog"]:visible').getByRole('button', {name: 'OK', exact: true}); o.okShown = await ok.count(); if (o.okShown) { o.buttons = await page.locator('[role="dialog"]:visible button').allInnerTexts(); await ok.first().click(); await sleep(900); o.windowAfterOk = await page.locator('[role="dialog"]:visible').count(); }
                if (!/authorizationDenied/.test(o.at)) {
                    const dismiss = async () => { await sleep(1200); const b = page.locator('[role="dialog"]:visible').getByRole('button', {name: 'OK', exact: true}); if (await b.count()) { await b.first().click(); await sleep(900); return true; } return false; };
                    const goTab = async (top, side) => { await go(page, url(X, '/management/settings/website')); const again = await dismiss(); await page.locator(`#${top}-button`).first().click(); await page.locator(`[id="${side}-button"]`).first().click(); const f = page.locator(`[id="${side}"] form`).first(); await f.waitFor({timeout: T}); await sleep(500); return {f, again}; };
                    let {f, again} = await goTab('setup', 'lists'); o.windowEachLoad = again; const box = f.locator('input[name="itemsPerPage"], input[id^="lists-itemsPerPage"]').first(); await box.fill(items); o.save = await press(f); await snap(page, `admin-lists-saved-${tagName}`); ({f} = await goTab('setup', 'lists')); o.reloaded = await f.locator('input[name="itemsPerPage"], input[id^="lists-itemsPerPage"]').first().inputValue();
                    ({f} = await goTab('appearance', 'theme')); await typeColour(f, '#7a1f1f'); o.themeSave = await press(f); ({f} = await goTab('setup', 'dateTime')); await f.locator('input[name="dateFormatShort-en"][value="d.m.Y"]').check(); o.dateSave = await press(f);
                }
            };
            const wiz = async (o, tagName, col) => { await openWizard(name, o); const f = await wizardForm(); o.fields = (await fieldsOf(f)).map((x) => x.split(':')[0]); o.typed = await typeColour(f, col); o.save = await press(f); await snap(page, `admin-wizard-${tagName}`); o.home = await header(X, `admin-home-${tagName}`); };
            await step('admin-reader', async (o) => { o.roles = rolesHeld(); await visit(o, 'reader', '41'); });
            await step('admin-reader-wizard', (o) => wiz(o, 'reader', '#4a148c'));
            // no role at all: no screen ends an administrator's last role, so the row is ended in the database
            sql(app, `delete from user_user_groups where user_id=(select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id=${cx.contextId})`);
            await step('admin-none', async (o) => { o.roles = rolesHeld(); await visit(o, 'none', '42'); });
            await step('admin-none-wizard', (o) => wiz(o, 'none', '#1b5e20'));
        }

        // ================================================================ perm (Actors, preamble)
        if (on('perm')) await step('perm', async (o) => {
            const P = tag('u10sk5p');
            await app.api.createContext({tag: P, context: {name: `K5 Perm ${RUN}`, acronym: 'KFP'}, ...(isOps ? {} : {roles: {editor: {permitSettings: false}}}), customRoles: [{key: 'chief', level: 'manager', name: 'K5 Chief', abbrev: 'KC'}],
                users: who(P, [{username: `${P}c`, roles: ['chief'], givenName: 'Cho', familyName: 'K5Chief'}, ...(isOps ? [] : [{username: `${P}e`, roles: ['editor'], givenName: 'Eda', familyName: 'K5Editor'}, {username: `${P}b`, roles: ['editor', 'productionEditor'], givenName: 'Bo', familyName: 'K5Both'}])])});
            const tick = async () => {
                await as(page, `${P}m`, P); await go(page, url(P, '/management/settings/access')); await page.locator('#roles-button').first().click(); const row = page.locator('tr.gridRow').filter({hasText: 'K5 Chief'}).first(); await row.waitFor({timeout: T}); await idle(page); await row.locator('a.show_extras').first().click(); await sleep(400);
                await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click(); const w = page.locator('[role="dialog"]:visible').last(); const box = w.getByRole('checkbox', {name: /Permit changes to Settings/}); await box.waitFor({timeout: T}); await idle(page); await sleep(500); o.boxBefore = await box.isChecked(); await box.check(); await snap(page, 'perm-tick'); await w.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1500); await idle(page);
            };
            for (const [k, u] of Object.entries({manager: 'm', custom: 'c', customTicked: 'c', ...(isOps ? {} : {editorOff: 'e', editorAndProduction: 'b'})})) { if (k === 'customTicked') await tick(); await as(page, `${P}${u}`, P); await go(page, url(P, '/dashboard')); const menu = await page.getByRole('navigation', {name: 'Site Navigation'}).locator('[role="button"], a').evaluateAll((l) => l.map((e) => (e.getAttribute('aria-label') || e.innerText || '').trim())); await go(page, url(P, '/management/settings/website')); await snap(page, `perm-${k}`); o[k] = {settingsInMenu: menu.includes('Settings'), at: bare(page.url()), tabs: await page.locator('#appearance-button').count(), denied: /does not have access to this operation/.test(await page.locator('body').innerText())}; }
        });

        // ================================================================ wizard (Rule 34, td40)
        if (on('wizard')) {
            const Q = tag('u10sk5q'), name = `K5 Wizard ${Q}`; const cq = await app.api.createContext({tag: Q, context: {name, acronym: 'KFQ', description: {en: '<p>K5 summary.</p>'}}, users: who(Q)}); note(`K5 [${app.name}] ${RUN}: wizard ${Q} (id ${cq.contextId}, no issue at first)`);
            const issues = () => (isOjs ? sql(app, `select count(*) from issues where journal_id=${cq.contextId}`) : null);
            const both = async (o, n) => { await as(page, `${Q}m`, Q); o.own = await fieldsOf(await openTab(Q, 'appearance', 'theme')); await snap(page, `wizard-own-${n}`); await as(page, 'admin', 'index'); await openWizard(name, o); o.wizard = await fieldsOf(await wizardForm()); await snap(page, `wizard-tab-${n}`); o.same = JSON.stringify(o.own) === JSON.stringify(o.wizard); o.issues = issues(); };
            await step('wizard-fields', (o) => both(o, 'new'));
            await step('wizard-save', async (o) => {
                await as(page, 'admin', 'index'); await openWizard(name); let f = await wizardForm(); o.colour = await typeColour(f, '#1b5e20'); await f.locator('input[name="typography"][value="lora"]').check(); await f.locator('input[name^="showDescriptionIn"]').check(); await f.locator('input[name="displayStats"][value="bar"]').check(); if (isOmp) await f.locator('input[name="showCatalogSeriesListing"], input[name="showCatalogSeriesListings"]').first().check().catch((e) => { o.series = flat(e.message, 120); });
                o.save = await press(f); o.samePage = await fieldsOf(f); await snap(page, 'wizard-saved'); await page.reload(); await idle(page); o.reloaded = await fieldsOf(await wizardForm()); o.home = await header(Q, 'wizard-home');
                await as(page, `${Q}m`, Q); o.own = await fieldsOf(await openTab(Q, 'appearance', 'theme')); o.same = JSON.stringify(o.own) === JSON.stringify(o.reloaded);
                await typeColour(page.locator('[id="theme"] form').first(), '#7a1f1f'); o.ownSave = await press(page.locator('[id="theme"] form').first()); await as(page, 'admin', 'index'); await openWizard(name); o.wizardAfterOwn = await colour(await wizardForm()).inputValue();
            });
            await step('wizard-leave', async (o) => {
                await openWizard(name); let f = await wizardForm(); await typeColour(f, '#225522'); o.side = {}; for (const id of ['context', 'languages', 'indexing', 'restrictBulkEmails']) { await page.locator(`#${id}-button`).first().click(); await idle(page); await sleep(500); await snap(page, `wizard-side-${id}`); f = await wizardForm(); o.side[id] = await colour(f).inputValue(); }
                for (const id of ['plugins', 'users']) { await page.locator(`#${id}-button`).first().click(); await idle(page); await sleep(700); await snap(page, `wizard-top-${id}`); await page.locator('#setup-button').first().click(); await sleep(400); f = await wizardForm(); o.side[`top ${id}`] = await colour(f).inputValue(); }
                let n = dialogs.length; await page.reload(); await idle(page); o.reload = {colour: await colour(await wizardForm()).inputValue(), asked: dialogs.slice(n)};
                await typeColour(await wizardForm(), '#225522'); n = dialogs.length; const link = page.getByRole('navigation', {name: 'Site Navigation'}).locator('a:visible').first(); o.link = flat(await page.locator('nav[aria-label*="breadcrumb" i] a, .app__breadcrumbs a').first().innerText().catch(() => null)); await page.locator('nav[aria-label*="breadcrumb" i] a, .app__breadcrumbs a').first().click({timeout: 5000}).catch(async () => { o.link = flat(await link.innerText()); await link.click(); }); await page.waitForURL((u) => !/admin\/wizard/.test(String(u)), {timeout: T}).catch(() => { o.stayed = true; }); await idle(page); o.leftTo = bare(page.url()); o.windows = await page.locator('[role="dialog"]:visible').count(); o.asked = dialogs.slice(n); await openWizard(name); o.back = await colour(await wizardForm()).inputValue();
            });
            await step('wizard-first-issue', async (o) => { await app.api.createSubmission({tag: `${Q}s1`, context: Q, submitter: `${Q}a`, title: 'First Item', published: true}); await both(o, 'item'); o.home = await header(Q, 'wizard-home-item'); });
        }

        // ================================================================ posting (Settings 25)
        if (on('posting') && !isOmp) await step('posting', async (o) => {
            const G = tag('u10sk5g'); await app.api.createContext({tag: G, context: {name: `K5 Mode ${RUN}`, acronym: 'KFG'}, users: who(G), categories: [{title: 'K5 Category', path: 'k5cat'}], ...(isOjs ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]})});
            const s = await app.api.createSubmission({tag: `${G}s1`, context: G, submitter: `${G}a`, title: 'Mode Item', published: true, ...(isOjs ? {issue: {volume: 1, number: 1, year: 2026}} : {}), galleys: [{label: 'PDF', file: isOps ? 'preprint.pdf' : 'article.pdf'}]});
            const read = async (n) => { const r = {}; for (const [k, p] of Object.entries({home: '', item: itemPath(s.submissionId), search: '/search', list: isOjs ? '/issue/archive' : '/preprints'})) { const status = await go(vis, url(G, p)); const x = await snap(vis, `posting-${n}-${k}`); r[k] = {status, at: bare(vis.url()), text: flat(x.text && x.text.main, 500), searchBoxes: await vis.locator('form[role="search"], form.pkp_search').count(), menu: (await vis.locator('#navigationPrimary a, .pkp_navigation_search_wrapper a').allInnerTexts()).map((y) => flat(y))}; } return r; };
            o.before = await read('before'); await as(page, `${G}m`, G);
            for (const [k, re] of [['none', isOjs ? /OJS will not be used/ : /OPS will not be used/], ['open', /will provide open access/]]) {
                await go(page, url(G, '/management/settings/distribution')); await page.getByRole('tab', {name: 'Access', exact: true}).first().click(); const f = page.locator('#access form').first(); await f.waitFor({timeout: T}); await sleep(400); o[`fields ${k}`] = await fieldsOf(f); await f.getByRole('radio', {name: re}).check(); o[`save ${k}`] = await press(f); await snap(page, `posting-access-${k}`); o[k] = await read(k);
            }
        });
        await loc(page, 'Settings › Website › "Date & Time": a choice', page.locator('input[type="radio"][name="dateFormatShort-en"]'));
    } finally {
        record('dialogs', {dialogs}, {merge: false}); await M.close(); await A.close(); await V.close();
    }
});
