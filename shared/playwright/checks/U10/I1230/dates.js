// Not run by itself: i1230.js PART=dates (its header tells). The 3.5 check K5/k5.js with main's discussions panel and window.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, apiAs, drainJobs, outFile} = require('../../../probe');

const ALL = ['seed', 'base', 'short', 'time', 'custom', 'empty', 'ready', 'more'];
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
    const panel = () => page.locator('[data-cy="discussion-manager"]:visible').first();
    const openDiscussion = async () => {
        const b = panel().locator('button').filter({hasText: 'K5 discussion'}).first(); await b.waitFor({timeout: 45_000}); await idle(page);
        const row = panel().getByRole('row').filter({hasText: 'K5 discussion'}).first();
        const r = {heads: (await panel().locator('th').allInnerTexts()).map((x) => flat(x, 60)), row: (await row.locator('td, th').allInnerTexts()).map((x) => flat(x))};
        await b.click(); const dlg = page.getByRole('dialog', {name: 'K5 discussion', exact: true}).last(); await dlg.locator('li p').first().waitFor({timeout: T}); await idle(page); await sleep(600);
        return {...r, dlg};
    };
    const readDiscussion = async (label, lc) => {
        const {dlg, ...o} = await openDiscussion(); await snap(page, `${label}-discussion`); o.window = dated(await dlg.innerText()); return o;
    };
    const readEditorial = async (label, lc) => {
        const o = {}; const n = `${label}-${lc}`;
        const part = async (k, fn) => { try { o[k] = await fn(); } catch (e) { o[k] = `ERR ${flat(e.message, 260)}`; await snap(page, `err-${n}-${k}`); } };
        await part('library', () => readLibrary(n, lc));
        await part('stage', async () => { await go(page, workflow(st.talk, st.stageKey, lc)); await panel().locator('button').filter({hasText: 'K5 discussion'}).first().waitFor({timeout: 45_000}); await idle(page); await sleep(1200); const s = await snap(page, `${n}-stage`); return dated(s.text && s.text.dialog); });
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
                const {DiscussionWindow} = require('../../../pages/TasksDiscussionsPages.js');
                await go(page, workflow(st.talk, st.stageKey, 'en')); await openDiscussion(); await snap(page, 'seed-before-reply');
                const w = new DiscussionWindow(page, 'K5 discussion'); await w.addNewMessage(); await w.typeReply('K5 reply'); await w.saveReply(); await sleep(800); await snap(page, 'seed-reply'); o.window = dated(await w.root.innerText());
            });
            if (isOjs) await step('seed-decision', async (o) => {
                const {DecisionPage} = require('../../../../../apps/ojs/playwright/pages/ReviewStagePages.js');
                await go(page, url(D, `/decision/record/${st.talk}?decision=4&reviewRoundId=${st.rounds[0].id}`)); const d = new DecisionPage(page); await d.completeAll(); await snap(page, 'seed-decision'); o.at = bare(page.url());
            });
            await drainJobs(app);
            // every date at one moment: the state a journal reaches by itself on that day
            const subs = `${st.pub},${st.talk}`;
            const notes = `select note_id from notes n where (n.assoc_type=1048586 and n.assoc_id in (select edit_task_id from edit_tasks where assoc_id in (${subs}))) or (n.assoc_type=515 and n.assoc_id in (select submission_file_id from submission_files where submission_id in (${subs})))`;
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
                `update edit_tasks set created_at='${AT}', updated_at='${AT}', date_started=case when date_started is null then null else timestamp '${AT}' end where assoc_id in (${subs})`,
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
            await readAll('more', ['en']);
            if (!isOps) await step('more-history', async (o) => { await go(page, workflow(st.talk, st.stageKey, 'en')); const rv = page.getByRole('row').filter({hasText: 'K5Reviewer3'}).first(); await rv.waitFor({timeout: T}); await idle(page); await rv.getByRole('button').last().click(); await sleep(400); await page.getByRole('menuitem', {name: 'History', exact: true}).click(); await sleep(1500); await idle(page); await sleep(500); await snap(page, 'more-history'); o.lines = flat(await page.locator('[role="dialog"]:visible').last().innerText(), 900); });
            if (!isOps) await step('more-select-files', async (o) => { await go(page, workflow(st.talk, st.stageKey, 'en')); const b = page.getByRole('button', {name: 'Upload/Select Files', exact: true}).first(); await b.waitFor({timeout: T}); await idle(page); await b.click(); await sleep(1500); await idle(page); await sleep(800); await snap(page, 'more-select-files'); o.lines = dated(await page.locator('[role="dialog"]:visible').last().innerText()); });
            await step('more-stats', async (o) => {
                await go(page, url(st.D, '/stats/publications/publications')); await sleep(1500); await idle(page); const day = page.getByRole('button', {name: 'Daily', exact: true}); o.daily = await day.count(); if (o.daily) { await day.first().click(); await sleep(1500); await idle(page); }
                await snap(page, 'more-stats'); o.lines = dated(await page.locator('main, [role="main"], .app__main').first().innerText()).slice(0, 12); o.hiddenTable = await page.locator('table').evaluateAll((l) => l.map((t) => [...t.querySelectorAll('tr')].slice(0, 4).map((x) => x.textContent.replace(/\s+/g, ' ').trim().slice(0, 80))));
            });
        }

        // ------------------------------------------------------------------ the wizard
        await loc(page, 'Settings › Website › "Date & Time": a choice', page.locator('input[type="radio"][name="dateFormatShort-en"]'));
    } finally {
        record('dialogs', {dialogs}, {merge: false}); await M.close(); await A.close(); await V.close();
    }
});
