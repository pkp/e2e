// U10 claim check I1229, dates (housekeeping incidentals of 2026-12-29, chunk IK5): Settings › Website ›
// "Setup" › "Date & Time" (Fields, Rules 31, 32, 33, 33a, A18).
// No assertions: the script records, the reader judges. It needs no other script or file.
//
//   for R in r1 r2; do for A in ojs omp ops; do
//     PROBE_RUN=$R PROBE_FEATURE=inc-1229 PROBE_AGENT=ccIK5 bin/app-lock.sh shared $A -- \
//       node bin/probe.js $A shared/playwright/checks/U10/I1229/dates.js
//   done; done
//
// Facts: dates-facts-<run>-<app>.json; snapshots dates-<name>-<run>-<app>. Each run seeds one scratch journal,
// press or server: French under "UI" and "Forms", manager m, author a, a published item (its date and the
// announcement's and the library file's set to 1 November 2026 in the database), a discussion, [OJS] an
// approved reader comment on the item's first version, then a second version published.
//
// PART (a comma list, default all; each seeds anew when it runs in a process of its own):
//   ready   (a) a combined group on "Custom", another date or time chosen, the ready choice pressed, "Save":
//           both combined groups, an unsaved and a saved "Custom", French, and the controls
//   codes   (b) a pattern typed under "Custom" for "Date (Short)", "Date", "Time": the ready choice's label
//   eidos   {OJS} (c) under the Eidos theme: a reader's comment, on the newest version and an older one
//   where   (c) and Rule 33a: "jS M Y" / "j F Y" / "l j F Y" patterns in both languages and a "Date & Time" pattern of its own
//           ("Y/m/d H:i"): every page that prints it ([OJS] a reader's comment, on the newest version and an older one), and the announcement's date in French and English
const {forEachApp, launch, signIn, screen, shot, record, note, idle, tag, sql, apiAs} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r0';
const PARTS = (process.env.PART || 'ready,codes,eidos,where').split(',');
const T = 30_000;
const DAY = '2026-11-01';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const DATEY = /20\d\d|\b\d{1,2}:\d{2}/;
const dated = (text) => [...new Set(String(text || '').split('\n').map((x) => flat(x, 160)).filter((x) => DATEY.test(x)))].slice(0, 30);
const LONG = /\b20\d\d\/\d\d\/\d\d \d\d:\d\d/;

forEachApp(async (app) => {
    const isOjs = app.name === 'ojs', isOmp = app.name === 'omp', isOps = app.name === 'ops';
    const CT = app.contextTables;
    const fact = (k, v) => { record('dates-facts', {[k]: v}, {merge: true}); console.log(`[dates ${app.name} ${RUN}] ${k}: ${JSON.stringify(v).slice(0, 3500)}`); };
    const M = await launch(app), V = await launch(app); const page = M.page, vis = V.page;
    for (const p of [page, vis]) p.on('dialog', (d) => d.accept().catch(() => {}));
    const snap = async (p, name) => { const s = await screen(p).catch((e) => ({url: p.url(), error: flat(e.message)})); record(`dates-${name}`, s); await shot(p, `dates-${name}`).catch(() => {}); return s; };
    const go = async (p, u) => { await p.goto('about:blank').catch(() => {}); const r = await p.goto(u).catch(() => null); await idle(p).catch(() => {}); await sleep(400); return r ? r.status() : null; };
    const step = async (name, fn) => { const o = {}; try { await fn(o); } catch (e) { o.FAILED = flat(e.stack || e.message, 600); await snap(page, `err-${name}`); } fact(name, o); };

    // ---- seed
    const D = tag('ik5d'), m = `${D}m`, a = `${D}a`;
    const ctx = await app.api.createContext({tag: D, context: {name: {en: `IK5 Dates ${RUN}`}, acronym: 'KFD', country: 'CA', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
        users: [{username: m, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'}, {username: a, roles: ['author'], givenName: 'Abe', familyName: 'Author'}],
        enableAnnouncements: true, numAnnouncementsHomepage: 1, announcements: [{title: {en: 'IK5 news'}, descriptionShort: {en: '<p>Short.</p>'}}], enablePublicComments: true,
        libraryFiles: [{name: 'IK5 library file', type: 'Other'}], ...(isOjs ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {})});
    const idD = ctx.contextId, ann = ctx.announcements[0].id;
    const pub = await app.api.createSubmission({tag: `${D}s1`, context: D, submitter: a, title: 'Dated Item', published: true, datePublished: DAY, ...(isOjs ? {issue: {volume: 1, number: 1, year: 2026}, userComments: [{user: a, text: 'IK5 comment', approved: true}]} : {})});
    const talk = await app.api.createSubmission({tag: `${D}s2`, context: D, submitter: a, title: 'Talk Item', tasks: [{title: 'IK5 discussion', creator: m, participants: [m, a], message: 'IK5 message'}]});
    sql(app, `update announcements set date_posted='${DAY} 15:05:00' where announcement_id=${ann}`);
    sql(app, `update library_files set date_uploaded='${DAY} 15:05:00', date_modified='${DAY} 15:05:00' where context_id=${idD}`);
    note(`[${app.name}] ${RUN}: U10 dates scratch ${D}`); fact('seed', {D, idD, ann, pub: pub.submissionId, talk: talk.submissionId});
    let at = D; const url = (p = '', lc = 'en') => app.url(`/index.php/${at}/${lc}${p}`);
    await signIn(page, m, {contextPath: D}); await idle(page).catch(() => {});

    // ---- the tab
    const dateTab = async (french = false) => {
        await go(page, url('/management/settings/website')); await page.locator('#setup-button').first().click(); await sleep(300); await page.locator('[id="dateTime-button"]').first().click();
        const f = page.locator('[id="dateTime"] form').first(); await f.waitFor({timeout: T}); await idle(page); await sleep(500);
        if (french) { await f.locator('.pkpFormLocales button').filter({hasText: 'French'}).first().click(); await sleep(300); }
        return f;
    };
    const radios = (f, g, lc = 'en') => f.locator(`input[type="radio"][name="${g}-${lc}"]`);
    const choices = (f, g, lc = 'en') => radios(f, g, lc).evaluateAll((l) => l.map((e) => { const x = e.closest('label'); const t = x.querySelector('input[type="text"]'); return `${e.checked ? '*' : ''}${x.innerText.replace(/\s+/g, ' ').trim()}${t ? ` [${t.value}]` : ''}`; }));
    const both = async (f, lc = 'en') => ({long: await choices(f, 'datetimeFormatLong', lc), short: await choices(f, 'datetimeFormatShort', lc)});
    const pick = async (f, g, v, lc = 'en') => { await f.locator(`input[type="radio"][name="${g}-${lc}"][value="${v}"]`).check(); await sleep(250); };
    const custom = async (f, g, text, lc = 'en') => { const r = radios(f, g, lc).last(); await r.check(); await sleep(200); await r.locator('xpath=ancestor::label[1]').locator('input[type="text"]').fill(text); await sleep(300); };
    const save = async (f) => {
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null);
        await f.getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w;
        const saved = await f.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: 6000}).then(() => true, () => false);
        const sent = r ? Object.fromEntries([...new URLSearchParams(r.request().postData() || '')].filter(([k]) => /^date|^time/.test(k))) : null;
        await idle(page); return {status: r && r.status(), saved, sent};
    };
    const stored = (lc = 'en') => sql(app, `select setting_name||' = '||coalesce(setting_value,'<null>') from ${CT.settings} where ${CT.id}=${idD} and locale='${lc}' and (setting_name like 'date%Format%' or setting_name='timeFormat') order by 1`).split('\n').filter(Boolean);
    /** Every group back on the installation's defaults, as a new journal has them. */
    const reset = () => sql(app, `delete from ${CT.settings} where ${CT.id}=${idD} and (setting_name like 'date%Format%' or setting_name='timeFormat')`);
    const library = async (label, lc = 'en') => {
        await go(page, url('/management/settings/workflow', lc)); await page.locator('#library-button').first().click();
        const row = page.locator('tr.gridRow').filter({hasText: 'IK5 library file'}).first(); await row.waitFor({timeout: T}); await idle(page);
        await row.locator('a.show_extras').first().click(); await sleep(400); await row.locator('xpath=following-sibling::tr[1]').locator('a').first().click();
        await page.locator('[role="dialog"]:visible td.value').first().waitFor({timeout: T}); await idle(page); await sleep(400); await snap(page, `${label}-library`);
        return (await page.locator('[role="dialog"]:visible tr').filter({has: page.locator('td.label')}).allInnerTexts()).map((x) => flat(x)).filter((x) => /\d/.test(x));
    };
    const discussion = async (label, lc = 'en') => {
        await go(page, url(`/dashboard/editorial?workflowSubmissionId=${talk.submissionId}&workflowMenuKey=${isOps ? 'workflow_5' : 'workflow_1'}`, lc));
        const panel = page.locator('[data-cy="discussion-manager"]:visible').first(); await panel.waitFor({timeout: T}); const b = panel.locator('button').filter({hasText: 'IK5 discussion'}).first(); await b.waitFor({timeout: T}); await idle(page);
        const stage = dated(await page.locator('[role="dialog"]:visible').last().innerText()); await b.click();
        const dlg = page.getByRole('dialog', {name: 'IK5 discussion', exact: true}).last(); await dlg.locator('li p').first().waitFor({timeout: T}); await idle(page); await sleep(500); await snap(page, `${label}-discussion`);
        return {message: dated(await dlg.innerText()), stage};
    };

    // ---- (a)
    if (PARTS.includes('ready')) {
        const settle = async (o, f, lc = 'en') => { o.save = await save(f); o.samePage = await both(f, lc); o.stored = stored(lc); o.reloaded = await both(await dateTab(lc !== 'en'), lc); };
        await step('ready-short', async (o) => {
            reset(); let f = await dateTab(); o.arrival = await both(f); await custom(f, 'datetimeFormatShort', 'd/m/Y H:i'); await pick(f, 'dateFormatShort', 'd.m.Y'); o.onCustom = await both(f);
            await radios(f, 'datetimeFormatShort').first().check(); await sleep(300); o.readyPressed = await both(f); await snap(page, 'ready-short-pressed'); await settle(o, f); await snap(page, 'ready-short-reloaded');
            o.library = await library('ready-short'); o.discussion = await discussion('ready-short');
            // the way round: the ready choice again, on the page loaded anew
            f = await dateTab(); await radios(f, 'datetimeFormatShort').first().check(); await sleep(300); o.again = await save(f); o.againStored = stored(); o.againLibrary = await library('ready-short-again');
        });
        await step('ready-short-saved-custom', async (o) => { reset(); let f = await dateTab(); await custom(f, 'datetimeFormatShort', 'd/m/Y H:i'); o.first = await save(f); f = await dateTab(); o.arrival = await both(f); await pick(f, 'dateFormatShort', 'd.m.Y'); await radios(f, 'datetimeFormatShort').first().check(); await sleep(300); o.readyPressed = await both(f); await settle(o, f); o.library = await library('ready-saved-custom'); });
        await step('ready-short-time', async (o) => { reset(); const f = await dateTab(); await custom(f, 'datetimeFormatShort', 'd/m/Y H:i'); await pick(f, 'timeFormat', 'H:i'); await radios(f, 'datetimeFormatShort').first().check(); await sleep(300); o.readyPressed = await both(f); await settle(o, f); o.library = await library('ready-time'); });
        await step('ready-long', async (o) => { reset(); const f = await dateTab(); await custom(f, 'datetimeFormatLong', 'd/m/Y H:i'); await pick(f, 'dateFormatLong', 'j F Y'); await radios(f, 'datetimeFormatLong').first().check(); await sleep(300); o.readyPressed = await both(f); await settle(o, f); });
        await step('ready-french', async (o) => { reset(); const f = await dateTab(true); await custom(f, 'datetimeFormatShort', 'd/m/Y H:i', 'fr_CA'); await pick(f, 'dateFormatShort', 'd.m.Y', 'fr_CA'); await radios(f, 'datetimeFormatShort', 'fr_CA').first().check(); await sleep(300); o.readyPressed = await both(f, 'fr_CA'); await settle(o, f, 'fr_CA'); o.library = await library('ready-french', 'fr_CA'); });
        await step('control-never-left', async (o) => { reset(); const f = await dateTab(); await pick(f, 'dateFormatShort', 'd.m.Y'); o.onPage = await both(f); await settle(o, f); o.library = await library('control'); });
        await step('control-ready-first', async (o) => { reset(); const f = await dateTab(); await custom(f, 'datetimeFormatShort', 'd/m/Y H:i'); await radios(f, 'datetimeFormatShort').first().check(); await sleep(300); await pick(f, 'dateFormatShort', 'd.m.Y'); o.onPage = await both(f); await settle(o, f); });
        await step('ready-after-change', async (o) => { reset(); const f = await dateTab(); await pick(f, 'dateFormatShort', 'd.m.Y'); await custom(f, 'datetimeFormatShort', 'd/m/Y H:i'); await radios(f, 'datetimeFormatShort').first().check(); await sleep(300); o.readyPressed = await both(f); await settle(o, f); });
    }
    // ---- (b)
    if (PARTS.includes('codes')) for (const [g, text, back] of [['dateFormatShort', 'jS M Y', 'd.m.Y'], ['dateFormatLong', 'l j F Y', 'j F Y'], ['timeFormat', 'H\\hi', 'H:i']]) await step(`codes-${g}`, async (o) => {
        reset(); let f = await dateTab(); await custom(f, g, text); o.typed = await both(f); await snap(page, `codes-${g}-typed`); o.save = await save(f); o.samePage = await both(f); o.stored = stored(); f = await dateTab(); o.reloaded = await both(f); await snap(page, `codes-${g}-reloaded`);
        await custom(f, g, `${text} `); o.typedAgain = await both(f); await pick(f, g, back); o.backToReadyDate = await both(f);
    });
    // ---- (c) under the Eidos theme {OJS}: the comments of the item's page
    if (PARTS.includes('eidos') && isOjs) await step('eidos', async (o) => {
        const E = tag('ik5e');
        await app.api.createContext({tag: E, context: {name: `IK5 Eidos ${RUN}`, acronym: 'KFE', country: 'CA'}, users: [{username: `${E}m`, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'}, {username: `${E}a`, roles: ['author'], givenName: 'Abe', familyName: 'Author'}], plugins: {eidostheme: {enabled: true}}, theme: 'eidos', enablePublicComments: true, issues: [{volume: 1, number: 1, year: 2026, published: true}]});
        const i = await app.api.createSubmission({tag: `${E}s1`, context: E, submitter: `${E}a`, title: 'Dated Item', published: true, issue: {volume: 1, number: 1, year: 2026}, userComments: [{user: `${E}a`, text: 'IK5 comment', approved: true}]});
        note(`[${app.name}] ${RUN}: U10 dates, Eidos scratch ${E}`);
        await signIn(page, `${E}m`, {contextPath: E}); at = E;
        const read = async (label) => { await go(vis, url(`/article/view/${i.submissionId}?section=comments`)); await vis.getByText('IK5 comment', {exact: true}).first().waitFor({timeout: 10_000}).catch(() => {}); await idle(vis); await snap(vis, `eidos-${label}`); return {time: await vis.locator('time').evaluateAll((l) => l.map((e) => ({text: e.innerText.trim(), hover: e.title, datetime: e.getAttribute('datetime')}))), lines: (await vis.locator('body').innerText()).split('\n').filter((x) => LONG.test(x)).map((x) => flat(x))}; };
        try {
            o.before = await read('before'); const f = await dateTab(); await custom(f, 'datetimeFormatLong', 'Y/m/d H:i'); o.save = await save(f); o.newest = await read('newest');
            const pid = sql(app, `select max(publication_id) from publications where submission_id=${i.submissionId}`); const v = await apiAs(page, 'POST', `submissions/${i.submissionId}/publications/${pid}/version`); o.version = [v.status(), (await apiAs(page, 'PUT', `submissions/${i.submissionId}/publications/${(await v.json()).id}/publish`)).status()]; o.older = await read('older');
        } finally { at = D; await signIn(page, m, {contextPath: D}); }
    });
    // ---- (c), Rule 33a
    if (PARTS.includes('where')) {
        const item = isOjs ? `/article/view/${pub.submissionId}` : isOmp ? `/catalog/book/${pub.submissionId}` : `/preprint/view/${pub.submissionId}`;
        const PUBLIC = {home: '', item, announcements: '/announcement', announcement: `/announcement/view/${ann}`, search: '/search?query=Dated', ...(isOjs ? {issue: '/issue/current', archive: '/issue/archive'} : isOmp ? {catalog: '/catalog'} : {preprints: '/preprints'})};
        const hidden = (p) => p.locator('[title], time').evaluateAll((l) => l.map((e) => `<${e.tagName.toLowerCase()}> title="${e.getAttribute('title') || ''}" datetime="${e.getAttribute('datetime') || ''}" text="${e.innerText.trim().slice(0, 60)}"`).filter((x) => /20\d\d/.test(x))).catch(() => []);
        const publicRead = async (label, lc, who = vis) => { const o = {}; for (const [k, p] of Object.entries(PUBLIC)) { const s = await go(who, url(p, lc)); const x = await snap(who, `${label}-${lc}-${k}`); const all = await who.locator('body').innerText(); o[k] = {status: s, dates: dated(x.text && x.text.main).slice(0, 8), long: LONG.test(all), hidden: (await hidden(who)).slice(0, 4)}; } return o; };
        // a reader's comment, signed out: on the newest version, then under the older one's name
        const comments = async (label, lc) => {
            await go(vis, url(item, lc)); const c = vis.locator('.pkp_structure_main').getByText('IK5 comment', {exact: true}).first(); const b = vis.locator('.pkp_structure_main button').filter({hasText: /\(1\)\s*$/}).first(); const o = {button: flat(await b.innerText().catch(() => null))};
            if (!(await c.isVisible().catch(() => false)) && await b.count()) { await b.click(); o.pressed = true; } o.shown = await c.waitFor({timeout: 8000}).then(() => true, () => false); await idle(vis); await sleep(400); await snap(vis, `comments-${label}-${lc}`);
            o.time = await vis.locator('.pkp_structure_main time').evaluateAll((l) => l.map((e) => ({text: e.innerText.trim(), hover: e.title, datetime: e.getAttribute('datetime')}))); o.lines = dated(await vis.locator('.pkp_structure_main').innerText()).filter((x) => LONG.test(x)); return o;
        };
        if (isOjs) await step('comments-newest', async (o) => { reset(); const f = await dateTab(true); for (const lc of ['en', 'fr_CA']) await custom(f, 'datetimeFormatLong', 'Y/m/d H:i', lc); o.save = await save(f); for (const lc of ['en', 'fr_CA']) o[lc] = await comments('newest', lc); });
        if (isOjs) await step('where-version', async (o) => { const pid = sql(app, `select max(publication_id) from publications where submission_id=${pub.submissionId}`); const v = await apiAs(page, 'POST', `submissions/${pub.submissionId}/publications/${pid}/version`); o.create = v.status(); if (v.ok()) { const p = await apiAs(page, 'PUT', `submissions/${pub.submissionId}/publications/${(await v.json()).id}/publish`); o.publish = p.status(); if (!p.ok()) o.said = flat(await p.text()); } });
        if (isOjs) await step('comments-older', async (o) => { for (const lc of ['en', 'fr_CA']) o[lc] = await comments('older', lc); });
        sql(app, `update publications set date_published='${DAY}' where submission_id=${pub.submissionId}`);
        await step('where-default-fr', async (o) => { reset(); Object.assign(o, await publicRead('default', 'fr_CA')); });
        for (const [n, short] of [['jS', 'jS M Y'], ['words', 'l j F Y']]) {
            await step(`where-${n}-save`, async (o) => { reset(); const f = await dateTab(true); for (const lc of ['en', 'fr_CA']) { await custom(f, 'dateFormatShort', short, lc); await pick(f, 'dateFormatLong', 'j F Y', lc); await custom(f, 'datetimeFormatLong', 'Y/m/d H:i', lc); } o.save = await save(f); o.storedFr = stored('fr_CA'); o.storedEn = stored('en'); });
            for (const lc of ['fr_CA', 'en']) await step(`where-${n}-public-${lc}`, async (o) => Object.assign(o, await publicRead(n, lc)));
        }
        await step('where-manager-fr', async (o) => { for (const k of ['announcements', 'announcement']) { await go(page, url(PUBLIC[k], 'fr_CA')); o[k] = dated((await snap(page, `manager-fr-${k}`)).text.main); } });
        await step('where-editorial', async (o) => { // which editorial screens print "Date & Time"
            const seen = async (k) => { const t = await page.locator('body').innerText(); o[k] = {long: LONG.test(t), dates: dated(t).slice(0, 6), hidden: (await hidden(page)).slice(0, 3)}; };
            await library('where'); await seen('library'); await discussion('where'); await seen('discussion');
            for (const [k, p] of Object.entries({dashboard: '/dashboard/editorial?currentViewId=active', published: `/dashboard/editorial?workflowSubmissionId=${pub.submissionId}`, users: '/management/settings/access', statistics: '/stats/publications/publications', announcements: '/management/settings/announcements', comments: '/management/settings/userComments', ...(isOjs ? {issues: '/manageIssues'} : {})})) { await go(page, url(p)); await sleep(1200); await idle(page); await snap(page, `where-${k}`); await seen(k); }
            if (isOjs) { await go(page, url('/management/settings/userComments')); const b = page.getByRole('row').filter({hasText: 'IK5 comment'}).first(); o.commentRow = flat(await b.innerText().catch(() => null)); if (await b.count()) { await b.getByRole('button').last().click(); await sleep(500); const i = page.getByRole('menuitem', {name: 'View Comment', exact: true}); o.menu = await i.count(); if (o.menu) await i.click(); await sleep(1200); await idle(page); await snap(page, 'where-comment-panel'); await seen('commentPanel'); } }
        });
    }
});
