// U57 on stable-3_5_0, claim check, chunk K5: a journal's submission and metadata languages, who reaches the lists, two saves at once.
// Spec: lines/stable-3_5_0/docs/specs/U57-languages-and-locales.md: Actors "Change a journal's ..." and "Reload defaults" (45-46),
// Fields "Submission Languages" and "Add/Remove Languages" (92-117), Rules 14 to 16 (336-364), Rule 21a's quoted notice (442-446),
// td1, td8, register A6, A16, A17. Helpers: ../K2/lib.js and ../K1/lib.js.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U57-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 PART=<part> \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U57-stable-3_5_0/K5/k5.js        (then PROBE_RUN=s2)
// No bin/app-lock.sh in front: each part takes the app's shared lock itself (../K2/lib.js) and gives it up after it. Parts, each
// seeding its own contexts; one part of an app at a time (two "Forms" ticks at once can fail, A6):
//   admin    td1: the Site Administrator with a manager role, a lower role, Reader alone and no role: the journal's own tab, the wizard
//   list     Fields, Rules 14 to 16: every manager-level role, the window, the order of the codes, "Default", the author's start page
//   ways     Fields: the ways out of "Add/Remove Languages" and "Install Locale", changed and unchanged, by button, key and address
//   french   td8, Rule 21a: both lists and the window read in French, the three notices and the alert
//   race     A16, A17: "Forms" and "Submissions" ticks at set offsets; one manager in two tabs; a tick beside a form's save.
//            Browser A is on the probe server, browser B on the validation server (two server processes on one install)
// Main's kept scripts cover the rest, on this line with the same PROBE_AGENT and PROBE_RUN, under bin/app-lock.sh shared <app>:
//   PHASES=seed,sublang,leave node bin/probe.js <app> shared/playwright/checks/U57/K2/k2.js
//   PHASES=seed,overlap,a6,rdef,r15a,leave node bin/probe.js <app> shared/playwright/checks/U57/I27A/i27a.js   (A6, 15a; never two at once on an app)
// Facts: facts-<part>-<run>-<app>.json ("FAILED" = the step stopped); snapshots <part>-*. No assertions: the reader judges.
const path = require('path');
const {forEachApp, launch, signIn, record, shot, tag, sql, rawKeys, loc} = require('../../../probe');
const L = require('../K2/lib.js');
const K1 = require('../K1/lib.js');
const {T, sleep, flat, watch, snap, settle, topTab, sideTab, openLists, grids, press, addRemove, stored, lists, cell} = L;

const ALL = ['admin', 'list', 'ways', 'french', 'race'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const words = K1.words;
const SAVE = /languages\/(manage-language-grid\/save-language-setting|submission-language-grid\/(save-language-setting|add-languages|set-default))|\/api\/v1\/contexts\//;

forEachApp(async (app) => {
    const isOPS = app.name === 'ops'; L.lock.app = app.name;
    const {HostedJournalsPage} = require(path.join(L.ROOT, 'lines/stable-3_5_0/shared/playwright/pages/HostedJournalsPages.js'));
    const W = {ojs: {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'}, omp: {hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press'}, ops: {hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server'}}[app.name];
    const u = (c, p, l = 'en') => `/index.php/${c}${l ? `/${l}` : ''}${p}`;
    const web = (c, l = 'en') => app.url(u(c, '/management/settings/website', l));
    const open1 = async (bag = app) => { const b = await launch(bag); b.page.setDefaultTimeout(T); b.ev = watch(b.page); return b; };
    const scratch = async (k, context = {}, users = () => [], extra = {}) => {
        const t = tag(`u57vk5${k}`);
        const r = await app.api.createContext({tag: t, ...extra, context: {name: `Harbour ${k} ${t}`, acronym: 'HRB', contactName: 'Hanna Contact', contactEmail: `${t}c@mail.test`, country: 'CA', supportedLocales: ['en', 'fr_CA'], ...context},
            users: [{username: `${t}mg`, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'}, {username: `${t}au`, roles: ['author'], givenName: 'Ari', familyName: 'Author'}, ...users(t)]});
        return {path: r.path || t, id: r.contextId || r.id, mg: `${t}mg`, au: `${t}au`, t};
    };
    const formSel = {add: 'form#addLanguageForm', install: 'form#installLanguageForm'};
    const opener = {add: '#submissionLanguageGridContainer .header a', install: '#languageGridContainer .header a'};
    const openWin = async (page, k = 'add') => { await page.locator(`${opener[k]}:visible`).first().click(); const f = page.locator(formSel[k]).first(); await f.waitFor({timeout: T}); await settle(page, 600); return f; };
    const box = (f, code) => f.locator(`input[type=checkbox][value="${code}"]`).first();
    const setBoxes = async (f, want) => { for (const [c, on] of Object.entries(want)) if ((await box(f, c).isChecked()) !== on) await box(f, c).click(); };
    const ticked = (f) => f.locator('input[type=checkbox]:checked').evaluateAll((b) => b.map((x) => x.value));
    const winRead = async (page, f) => {
        const d = page.locator('[role=dialog]:visible').last();
        const labels = await f.locator('input[type=checkbox]').evaluateAll((b) => b.map((x) => ({v: x.value, c: x.checked, t: (document.querySelector(`label[for="${x.id}"]`) || x.closest('label') || x.closest('li')).innerText.replace(/\s+/g, ' ').trim()})));
        const names = labels.map((x) => x.t);
        return {title: flat(await d.getByRole('heading').first().innerText()), words: (await f.innerText()).split('\n').map((s) => s.trim()).filter((s) => s && !names.includes(s)), boxes: labels.length, ticked: labels.filter((x) => x.c).map((x) => x.t),
            sample: names.filter((x) => /^\[ (de|en|fr|fr_CA|af|ar|pt_BR|uz_Latn) \]/.test(x)), first: names.slice(0, 2), last: names.slice(-1),
            buttons: (await f.locator('button:visible, a:visible').allInnerTexts()).map((x) => flat(x)).filter(Boolean), close: await d.getByRole('button', {name: /^(Close|Fermer)$/}).first().boundingBox().catch(() => null), window: await d.boundingBox()};
    };
    /** "Save" in the open window: its answer, where the notice stands, whether the window stays. */
    const winSave = async (page, ev, f, name) => {
        ev.cut(); const w = page.waitForResponse((r) => r.request().method() === 'POST' && /add-languages/.test(r.url()), {timeout: T}).catch(() => null);
        await f.locator('button[type=submit], .submitFormButton').filter({visible: true}).first().click(); const r = await w; await sleep(900);
        const notice = await page.evaluate(() => [...document.querySelectorAll('.app__notifications .pkpNotification, .ui-pnotify')].map((e) => { const b = e.getBoundingClientRect(); return {text: e.innerText.replace(/\s+/g, ' ').trim(), right: Math.round(innerWidth - b.right), top: Math.round(b.top), height: Math.round(b.height)}; }).filter((x) => x.height));
        await settle(page, 600); const open = await page.locator('form#addLanguageForm').first().isVisible().catch(() => false);
        const o = {status: r && r.status(), notice, windowOpen: open, tickedInWindow: open ? await ticked(page.locator('form#addLanguageForm').first()) : undefined, grids: await grids(page), ...ev.cut()};
        const s = await snap(page, name, {save: o}); o.notices = words(s.notices); return o;
    };
    const cancel = async (page) => { const f = page.locator('form#addLanguageForm').first(); if (await f.isVisible().catch(() => false)) { await f.locator('a:visible, button:visible').filter({hasText: /^\s*(Cancel|Annuler)\s*$/}).first().click(); await sleep(1000); } };

    const run = {
        // ------------------------------------------------------------------------------------ Actors 45-46, td1
        async admin(fact) {
            const states = {manager: [], ...(isOPS ? {} : {productionEditor: ['productionEditor']}), sectionEditor: ['sectionEditor'], reader: ['reader'], none: []};
            for (const [k, roles] of Object.entries(states)) await fact.step(k, async () => {
                const c = await scratch('a', {}, () => (roles.length ? [{username: 'admin', roles}] : [])); const o = {};
                const mine = `user_id = (select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id=${c.id}`;
                // every seeded context enrols admin as manager; that role is ended the way "Edit" on Users & Roles ends one (no screen ends a last role)
                if (k !== 'manager') sql(app, `update user_user_groups set date_end = now() - interval '1 day' where ${mine} ${roles.length ? `and user_group_id not in (select uug.user_group_id from user_user_groups uug join user_groups g using (user_group_id) where g.context_id=${c.id} and uug.user_id=(select user_id from users where username='admin') and uug.user_group_id<>(select min(user_group_id) from user_groups where context_id=${c.id} and role_id=16))` : ''})`);
                o.roles = sql(app, `select g.role_id||' permit='||g.permit_settings||' '||case when uug.date_end is null then 'current' else 'ended' end from user_user_groups uug join user_groups g using (user_group_id) where g.context_id=${c.id} and uug.user_id=(select user_id from users where username='admin') order by 1`).split('\n');
                const {page, ev, close} = await open1();
                const ok = async () => { const n = []; for (let i = 0; i < 6; i++) { const d = page.locator('[role=dialog]:visible').last(); if (!(await d.count())) break; n.push(flat(await d.innerText(), 200)); await d.getByRole('button', {name: /^(OK|Close)$/}).first().click().catch(() => {}); await sleep(900); } return n; };
                try {
                    await signIn(page, 'admin'); await page.goto(app.url(u(c.path, '/dashboard/editorial'))); await settle(page, 900);
                    o.dashboard = {at: K1.rel(page.url()), settingsInMenu: await page.locator('nav a, nav button').filter({hasText: /^\s*Settings\s*$/}).count()}; await snap(page, `admin-${k}-dashboard`, o.dashboard);
                    o.dashboard.errorWindow = await ok(); const site = page.locator('nav a').filter({hasText: /^\s*Website\s*$/}).first();
                    if (await site.count()) { const s = page.locator('nav a, nav button').filter({hasText: /^\s*Settings\s*$/}).first(); if (!(await site.isVisible())) await s.click().catch(() => {}); await sleep(600); await site.click().catch((e) => { o.pressError = flat(e.message, 120); }); await page.waitForURL(/settings\/website/, {timeout: 15000}).catch(() => {}); await settle(page, 700); o.pressedWebsite = K1.rel(page.url()); await snap(page, `admin-${k}-pressed-website`); }
                    ev.cut(); await page.goto('about:blank'); const r = await page.goto(web(c.path)); await settle(page, 700);
                    o.typed = {status: r.status(), at: K1.rel(page.url()), text: flat(await page.locator('main, .pkp_structure_main, body').first().innerText(), 200), setupTab: await page.locator('#setup-button').count()}; await snap(page, `admin-${k}-typed`, o.typed);
                    // an administrator left with Reader alone gets an "Error" window on each visit: read, then answered "OK"
                    if (o.typed.setupTab) { o.typed.errorWindow = await ok(); await topTab(page, 'setup'); await sideTab(page, 'languages'); await L.listsReady(page).catch((e) => { o.typed.listsError = flat(e.message, 160); }); o.typed.grids = await grids(page); o.typed.ui = await press(page, ev, `admin-${k}-own-ui`, 'site', 'fr_CA', 'uiLocale').catch((e) => flat(e.message, 160)); }
                    // Administration › "Hosted ..." › the row's arrow › "Settings wizard" › "Languages"
                    const h = new HostedJournalsPage(page, W); await h.goto(); const row = h.row(c.path); await row.locator('a.show_extras').first().click(); await sleep(500); ev.cut();
                    await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Settings wizard', exact: true}).click(); await page.waitForURL(/admin\/wizard/, {timeout: T}).catch(() => {}); await settle(page, 1200);
                    o.wizard = {at: K1.rel(page.url()), heading: flat(await page.locator('h1').first().innerText().catch(() => null)), onArrival: {dialogs: (await page.locator('[role=dialog]:visible').allInnerTexts()).map((x) => flat(x, 200)), ...ev.cut()}}; await snap(page, `admin-${k}-wizard-arrival`, o.wizard);
                    o.wizard.answered = await ok();
                    await page.locator('#languages-button').filter({visible: true}).first().click().catch((e) => { o.wizard.tabError = flat(e.message, 160); }); await settle(page, 2500);
                    o.wizard.tab = {dialogs: (await page.locator('[role=dialog]:visible').allInnerTexts()).map((x) => flat(x, 200)), grids: await grids(page), panel: flat(await page.locator('#languages').first().innerText().catch(() => null), 300), ...ev.cut()}; const s = await snap(page, `admin-${k}-wizard-languages`, o.wizard.tab); o.wizard.tab.notices = words(s.notices); o.wizard.answered2 = await ok();
                    if (/fr_CA:/.test(o.wizard.tab.grids)) {
                        o.wizard.ui = await press(page, ev, `admin-${k}-wizard-ui`, 'site', 'fr_CA', 'uiLocale'); o.wizard.add = await addRemove(page, 'fr_CA', true).catch((e) => flat(e.message, 160)); o.wizard.submissions = await press(page, ev, `admin-${k}-wizard-submissions`, 'sub', 'fr_CA', 'submissionLocale').catch((e) => flat(e.message, 160));
                        await page.goto('about:blank'); await page.goto(app.url(o.wizard.at.split('#')[0])); await settle(page); await sideTab(page, 'languages'); await L.listsReady(page); o.wizard.afterReload = await grids(page); await snap(page, `admin-${k}-wizard-reload`);
                    }
                    o.stored = lists(app, c.id);
                } finally { await close(); }
                return o;
            });
        },

        // ------------------------------------------------------------------------------------ Fields 92-106, Rules 14 to 16
        async list(fact) {
            const c = await scratch('l', {}, (t) => (isOPS ? [] : [{username: `${t}ed`, roles: ['editor'], givenName: 'Eli', familyName: 'Editor'}, {username: `${t}pe`, roles: ['productionEditor'], givenName: 'Pat', familyName: 'Production'}]));
            const {page, ev, close} = await open1(); const A = await open1(); const go = () => openLists(page, web(c.path));
            const author = async (name, language, begin = true) => { await signIn(A.page, c.au, {contextPath: c.path}); const o = {start: await K1.startPage(app, A.page, c.path, `list-${name}-start`)}; if (begin) o.begun = await K1.begin(app, A.page, A.ev, {title: `Tides ${name}`, language, name: `list-${name}-wizard`}); return o; };
            try {
                await fact.step('window', async () => {
                    await signIn(page, c.mg, {contextPath: c.path}); await go(); const o = {start: await grids(page), columns: (await page.locator('#submissionLanguageGridContainer thead th').allInnerTexts()).map((x) => flat(x)), rows: (await page.locator('#submissionLanguageGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x)), arrows: await page.locator('#submissionLanguageGridContainer a.show_extras').count()};
                    await loc(page, '"Submission Languages": "Add/Remove Languages"', page.locator(opener.add)); const f = await openWin(page); o.window = await winRead(page, f); await loc(page, '"Add/Remove Languages": a language\'s box', box(f, 'fr_CA')); await snap(page, 'list-window', o); await cancel(page); return o;
                });
                for (const who of ['mg', ...(isOPS ? [] : ['ed', 'pe'])]) await fact.step(`level-${who}`, async () => {
                    await signIn(page, `${c.t}${who}`, {contextPath: c.path}); await go(); const o = {before: await grids(page)};
                    const f = await openWin(page); await setBoxes(f, {de: true}); o.add = await winSave(page, ev, f, `list-${who}-added`); await go(); o.addedReload = await grids(page); o.names = (await page.locator('#submissionLanguageGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x));
                    o.submissions = await press(page, ev, `list-${who}-submissions`, 'sub', 'de', 'submissionLocale'); o.untickSubmissions = await press(page, ev, `list-${who}-submissions-off`, 'sub', 'de', 'submissionLocale'); o.submissionsAgain = await press(page, ev, `list-${who}-submissions-again`, 'sub', 'de', 'submissionLocale'); o.untickMetadata = await press(page, ev, `list-${who}-metadata-off`, 'sub', 'de', 'submissionMetadataLocale'); o.metadataAlone = await press(page, ev, `list-${who}-metadata-on`, 'sub', 'de', 'submissionMetadataLocale');
                    o.default = await press(page, ev, `list-${who}-default`, 'sub', 'de', 'defaultSubmissionLocale'); o.refusedSubmissions = await press(page, ev, `list-${who}-refused-submissions`, 'sub', 'de', 'submissionLocale'); o.refusedMetadata = await press(page, ev, `list-${who}-refused-metadata`, 'sub', 'de', 'submissionMetadataLocale'); o.defaultBack = await press(page, ev, `list-${who}-default-back`, 'sub', 'en', 'defaultSubmissionLocale');
                    await go(); o.reload = await grids(page); const g = await openWin(page); await setBoxes(g, {de: false}); o.removed = await winSave(page, ev, g, `list-${who}-removed`); await go(); o.removedReload = await grids(page); return o;
                });
                // "Default" pressed on a language with nothing ticked: both boxes; are its default texts filled as by a "Submissions" tick (15a)?
                await fact.step('default-and-texts', async () => {
                    // on a journal made with English alone, which holds no French text (one made with French under "UI" holds them all, Rule 8a)
                    const e = await scratch('e', {supportedLocales: ['en']}); const at = () => openLists(page, web(e.path)); await signIn(page, e.mg, {contextPath: e.path}); await at(); const o = {add: await addRemove(page, 'fr_CA', true), before: Object.keys(stored(app, e.id))};
                    o.default = await press(page, ev, 'list-fr-default', 'sub', 'fr_CA', 'defaultSubmissionLocale'); o.afterDefault = Object.keys(stored(app, e.id)); o.back = (await press(page, ev, 'list-fr-default-back', 'sub', 'en', 'defaultSubmissionLocale')).grids;
                    o.metadataOff = (await press(page, ev, 'list-fr-metadata-off', 'sub', 'fr_CA', 'submissionMetadataLocale')).grids; o.metadataOn = (await press(page, ev, 'list-fr-metadata-on', 'sub', 'fr_CA', 'submissionMetadataLocale')).grids; o.afterMetadata = Object.keys(stored(app, e.id)); o.metadataOffAgain = (await press(page, ev, 'list-fr-metadata-off2', 'sub', 'fr_CA', 'submissionMetadataLocale')).grids;
                    o.submissions = (await press(page, ev, 'list-fr-submissions-control', 'sub', 'fr_CA', 'submissionLocale')).grids; o.afterSubmissions = Object.keys(stored(app, e.id));
                    await signIn(page, c.mg, {contextPath: c.path}); await go(); o.main = (await addRemove(page, 'fr_CA', true)).grids; o.mainMetadata = (await press(page, ev, 'list-fr-metadata-main', 'sub', 'fr_CA', 'submissionMetadataLocale')).grids; return o;
                });
                // French under "Metadata" alone: one submission language, two metadata languages
                await fact.step('author-metadata-alone', async () => { await go(); return {grids: await grids(page), ...(await author('metadata-alone'))}; });
                await fact.step('author-two', async () => {
                    await go(); const o = {tick: (await press(page, ev, 'list-fr-submissions', 'sub', 'fr_CA', 'submissionLocale')).grids, texts: Object.keys(stored(app, c.id)), ...(await author('two', undefined, false))};
                    // "Begin Submission" with everything but the language given
                    const P = A.page; await P.frameLocator('iframe[id*="title"]').first().locator('body').click(); await P.keyboard.type('Tides unasked'); for (const n of ['sectionId', 'workType']) { const x = P.locator(`input[type=radio][name="${n}"]`).first(); if (await x.count()) await x.check(); } for (const b of await P.locator('form input[type=checkbox]').all()) await b.check();
                    A.ev.cut(); await P.getByRole('button', {name: 'Begin Submission'}).click(); await settle(P, 2000); o.unasked = {at: K1.rel(P.url()), errors: (await P.locator('.pkpFormField__error:visible, .pkpFormErrors:visible, .pkpFormPage__status:visible').allInnerTexts()).map((x) => flat(x, 200)), ...A.ev.cut()}; await snap(P, 'list-two-unasked', o.unasked);
                    o.chosenFrench = await author('two-french', 'fr_CA'); return o;
                });
                await fact.step('author-french-alone', async () => { await go(); const f = await openWin(page); await setBoxes(f, {en: false}); const o = {save: await winSave(page, ev, f, 'list-french-alone')}; await go(); o.reload = await grids(page); Object.assign(o, await author('french-alone')); return o; });
                // the "Default" unticked while a language with an earlier code is ticked in the same window; then with one of a later code
                await fact.step('default-dropped', async () => {
                    await go(); const o = {}; let f = await openWin(page); await setBoxes(f, {en: true}); o.s0 = (await winSave(page, ev, f, 'list-drop-0')).grids;
                    f = await openWin(page); await setBoxes(f, {fr_CA: false, af: true}); o.earlierNew = await winSave(page, ev, f, 'list-drop-earlier-new'); await go(); o.earlierNewReload = await grids(page);
                    f = await openWin(page); await setBoxes(f, {af: false, zu: true}); o.laterNew = await winSave(page, ev, f, 'list-drop-later-new'); await go(); o.laterNewReload = await grids(page); return o;
                });
                await fact.step('empty-save', async () => {
                    const o = {before: await grids(page)}; const f = await openWin(page); for (const v of await ticked(f)) await box(f, v).click(); o.tickedBefore = await ticked(f); o.save = await winSave(page, ev, f, 'list-empty-save'); const g = page.locator('form#addLanguageForm').first(); o.words = (await g.innerText()).split('\n').map((s) => s.trim()).filter((s) => s && !/^\[ /.test(s)).slice(0, 6);
                    o.saveAgain = await winSave(page, ev, g, 'list-empty-save-again'); await cancel(page); await go(); o.reload = await grids(page); return o;
                });
            } finally { await close(); await A.close(); }
        },

        // ------------------------------------------------------------------------------------ Fields 108-114: the ways out
        async ways(fact) {
            const c = await scratch('w'); const {page, ev, close} = await open1();
            const dlg = () => page.locator('[role=dialog]:visible').last();
            const out = {close: () => dlg().getByRole('button', {name: 'Close', exact: true}).first().click(), cancel: (f) => f.locator('a:visible, button:visible').filter({hasText: /^\s*Cancel\s*$/}).first().click(), escape: () => page.keyboard.press('Escape')};
            const siteUrl = app.url('/index.php/index/en/admin/settings');
            const win = {add: {land: () => openLists(page, web(c.path)), read: async () => (await grids(page)).split(' | ')[1]}, install: {land: async () => { await page.goto('about:blank'); await page.goto(siteUrl); await settle(page); await topTab(page, 'setup'); await sideTab(page, 'languages'); await page.locator('#languageGridContainer tr.gridRow').first().waitFor({timeout: T}); await settle(page, 400); }, read: async () => (await grids(page)).split(' | ')[0]}};
            try {
                for (const [k, who] of [['add', c.mg], ['install', 'admin']]) {
                    await fact.step(`${k}-sign-in`, async () => { await signIn(page, who, k === 'add' ? {contextPath: c.path} : undefined); await win[k].land(); return {list: await win[k].read()}; });
                    const way = (name, {change = true, blur = false, press: how, answer = 'accept', undo = false}) => fact.step(`${k}-${name}`, async () => {
                        let f = page.locator(formSel[k]).first(); if (!(await f.isVisible().catch(() => false))) { await sleep(700); f = await openWin(page, k); }
                        if (change) await setBoxes(f, {de: true}); if (undo) await setBoxes(f, {de: false}); if (blur) { await box(f, 'de').blur(); await sleep(300); }
                        ev.answer = answer; ev.cut(); await out[how](f); await sleep(1500); const o = {...ev.cut(), windowOpen: await f.isVisible().catch(() => false)}; o.german = o.windowOpen ? await box(f, 'de').isChecked() : undefined; o.list = await win[k].read(); await snap(page, `ways-${k}-${name}`, o); ev.answer = 'accept'; return o;
                    });
                    for (const how of ['close', 'escape', 'cancel']) {
                        await way(`${how}-unchanged`, {press: how, change: false}); await way(`${how}-changed-question-cancel`, {press: how, answer: 'dismiss'}); await way(`${how}-changed-question-ok`, {press: how}); await way(`${how}-blurred-question-cancel`, {press: how, blur: true, answer: 'dismiss'}); await way(`${how}-blurred-question-ok`, {press: how, blur: true});
                    }
                    await way('close-ticked-and-unticked', {press: 'close', undo: true});
                    for (const change of [false, true]) await fact.step(`${k}-address-${change ? 'changed' : 'unchanged'}`, async () => {
                        await win[k].land(); const f = await openWin(page, k); if (change) { await box(f, 'de').click(); await box(f, 'de').blur(); } ev.cut();
                        await page.goto(k === 'add' ? app.url(u(c.path, '/management/settings/context')) : app.url('/index.php/index/en/admin')).catch((e) => flat(e.message)); await settle(page, 700); const o = {...ev.cut(), at: K1.rel(page.url())}; await snap(page, `ways-${k}-address-${change ? 'changed' : 'unchanged'}`, o); await win[k].land(); o.list = await win[k].read(); return o;
                    });
                }
            } finally { await close(); }
        },

        // ------------------------------------------------------------------------------------ Rule 21a's notice, td8
        async french(fact) {
            const c = await scratch('f'); const {page, ev, close} = await open1();
            try {
                await signIn(page, c.mg, {contextPath: c.path});
                for (const l of ['fr_CA', 'en']) await fact.step(l, async () => {
                    const go = () => openLists(page, web(c.path, l)); await go(); const o = {url: K1.rel(page.url()), panel: flat(await page.locator('#languages').first().innerText(), 700), rows: (await page.locator('#submissionLanguageGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x)), rawPage: await rawKeys(page).catch((e) => flat(e.message))};
                    await snap(page, `french-${l}-lists`, o); let f = await openWin(page); o.window = await winRead(page, f); o.rawWindow = await rawKeys(page).catch((e) => flat(e.message)); await snap(page, `french-${l}-window`);
                    await setBoxes(f, {de: true}); o.save = await winSave(page, ev, f, `french-${l}-saved`); await go(); o.savedReload = await grids(page); o.rowsAfter = (await page.locator('#submissionLanguageGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x));
                    f = await openWin(page); for (const v of await ticked(f)) await box(f, v).click(); o.empty = await winSave(page, ev, f, `french-${l}-empty`); await cancel(page); await go(); o.emptyReload = await grids(page);
                    o.tick = await press(page, ev, `french-${l}-submissions`, 'sub', 'de', 'submissionLocale'); o.refused = await press(page, ev, `french-${l}-refused`, 'sub', 'en', 'submissionLocale');
                    f = await openWin(page); await setBoxes(f, {de: false}); o.removed = (await winSave(page, ev, f, `french-${l}-removed`)).notices; return o;
                });
            } finally { await close(); }
        },

        // ------------------------------------------------------------------------------------ A16, A17
        async race(fact) {
            const c = await scratch('r', {}, (t) => [{username: `${t}mgb`, roles: ['manager'], givenName: 'Bea', familyName: 'Manager'}]);
            const v = app.variant('validation'); const app2 = {...app, baseURL: v, url: (p) => `${v}${p}`};
            const A = await open1(); const B = await open1(app2); const a = A.page; const b = B.page; const webB = app2.url(u(c.path, '/management/settings/website'));
            const log = []; const timed = (page, who) => { page.on('request', (r) => { if (r.method() === 'POST' && SAVE.test(r.url())) { r.__k5 = {who, sent: Date.now(), u: (r.url().match(/setting=(\w+)|(add-languages|contexts\/\d+)/) || [])[0]}; log.push(r.__k5); } }); page.on('response', async (r) => { const s = r.request().__k5; if (s) { s.ms = Date.now() - s.sent; s.status = r.status(); } }); };
            timed(a, 'a'); timed(b, 'b');
            const state = () => lists(app, c.id).replace(/supported/g, '').replace(/SubmissionMetadataLocales/, 'Meta').replace(/AddedSubmissionLocales/, 'Added').replace(/SubmissionLocales/, 'Sub');
            // the kit's idle() waits about 10 s on this page, so the rounds wait for the lists' own rows and answers instead; a round that fails or
            // that leaves a pair Rules 15a and 15b never make is saved with screen() as well
            const quick = async (page, url) => {
                await page.goto('about:blank'); await page.goto(url); await page.locator('#setup-button').first().waitFor({timeout: T}); await topTab(page, 'setup'); const t = page.locator('#languages-button').filter({visible: true}).first(); await t.waitFor({timeout: T}); await t.click();
                for (const c2 of ['languageGridContainer', 'submissionLanguageGridContainer']) await page.locator(`#${c2} tr.gridRow`).first().waitFor({timeout: T});
                await page.waitForFunction(() => window.jQuery && window.jQuery.active === 0, undefined, {timeout: 8000}).catch(() => {}); await sleep(250);
            };
            const both = (pa = a, pb = b) => Promise.all([quick(pa, web(c.path)), quick(pb, webB)]);
            const off = async (page, grid, code, col) => { const x = page.locator(cell(grid, code, col)).first(); if ((await x.count()) && (await x.isChecked())) { const w = page.waitForResponse((r) => SAVE.test(r.url()) && r.request().method() === 'POST'); await x.click(); await w; await sleep(700); } };
            const fire = async (offset, pa, pb) => { log.length = 0; const first = offset >= 0 ? pa : pb; const second = offset >= 0 ? pb : pa; const p = first(); await sleep(Math.abs(offset)); await Promise.all([p, second()]); for (let i = 0; i < 200 && (log.length < 2 || log.some((x) => !x.status)); i++) await sleep(50); };
            const times = () => { const x = log.find((s) => s.who === 'a') || {}; const y = log.find((s) => s.who === 'b') || {}; return {offset: y.sent - x.sent, a: `${x.status} ${x.ms}ms`, b: `${y.status} ${y.ms}ms`, overlap: Math.min(x.sent + x.ms, y.sent + y.ms) - Math.max(x.sent, y.sent)}; };
            const shown = (page) => page.evaluate(() => [...document.querySelectorAll('.app__notifications .pkpNotification, #privacy .pkpFormPage__status')].filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').replace(/ × Close$/, '').trim()).join(' / '));
            const round = async (name, offset, pa, pb, pages = [a, b]) => {
                A.ev.cut(); B.ev.cut(); const before = state(); await fire(offset, pa, pb); await sleep(500); const notices = [await shown(pages[0]), await shown(pages[1])]; await sleep(900);
                const r = {asked: offset, ...times(), before, after: state(), same: [await grids(pages[0]), await grids(pages[1])], notices, bad: [A.ev.cut(), B.ev.cut()].map((e) => ({bad: e.bad, dialogs: e.dialogs}))};
                const odd = /\b5\d\d /.test(`${r.a} ${r.b} `); for (const [i, n] of ['a', 'b'].entries()) if (odd) await snap(pages[i], `race-${name}-${n}`, {round: r}); else await shot(pages[i], `race-${name}-${n}`).catch(() => {});
                await both(...pages); r.reload = [await grids(pages[0]), await grids(pages[1])]; r.stored = state(); const s = r.reload[1].split(' | ')[1]; if (odd || /:-X-/.test(s)) await snap(pages[1], `race-${name}-reload`, {round: r});
                if (/^5/.test(r.a)) { const t0 = pages[0]; log.length = 0; await t0.locator(cell('site', 'fr_CA', 'formLocale')).first().click(); await sleep(2500); r.again = `${log[0] && log[0].status} ${await grids(t0)}`; }
                return r;
            };
            const tick = (page, grid, col) => () => page.locator(cell(grid, 'fr_CA', col)).first().click();
            try {
                await signIn(a, c.mg, {contextPath: c.path}); await signIn(b, `${c.t}mgb`, {contextPath: c.path}); await both(); await addRemove(b, 'fr_CA', true);
                await fact.step('alone', async () => { const o = {}; await openLists(b, webB); for (const [k, ...x] of [['submissions, "Metadata" off', 'sub', 'fr_CA', 'submissionLocale'], ['submissions off', 'sub', 'fr_CA', 'submissionLocale'], ['submissions, "Metadata" on', 'sub', 'fr_CA', 'submissionLocale'], ['metadata off', 'sub', 'fr_CA', 'submissionMetadataLocale'], ['metadata on', 'sub', 'fr_CA', 'submissionMetadataLocale'], ['metadata off again', 'sub', 'fr_CA', 'submissionMetadataLocale'], ['forms', 'site', 'fr_CA', 'formLocale'], ['forms off', 'site', 'fr_CA', 'formLocale'], ['ui off', 'site', 'fr_CA', 'uiLocale'], ['ui', 'site', 'fr_CA', 'uiLocale']]) { log.length = 0; await b.locator(cell(...x)).first().click(); for (let i = 0; i < 100 && !(log[0] && log[0].status); i++) await sleep(50); await sleep(1200); o[k] = `${log[0] && log[0].ms}ms ${await grids(b)}`; } return o; });
                // A17: A ticks "Forms", B ticks "Submissions" ("Metadata" unticked before) at a set offset (B after A, in ms)
                const offsets = (process.env.OFFSETS || '-350,-300,-250,-200,-150,-100,-50,0,50,100,150,200,250,300,325,350,375,400,425,450,475,500').split(',').map(Number);
                await fact.step('forms-submissions', async () => {
                    const rounds = [];
                    for (const d of offsets) { await both(); await off(a, 'site', 'fr_CA', 'formLocale'); await quick(b, webB); await off(b, 'sub', 'fr_CA', 'submissionLocale'); await off(b, 'sub', 'fr_CA', 'submissionMetadataLocale'); await both(); const r = await round(`fs${d}`, d, tick(a, 'site', 'formLocale'), tick(b, 'sub', 'submissionLocale')); rounds.push(r); console.log(`[k5 ${app.name} fs ${d}]`, JSON.stringify({o: r.offset, a: r.a, b: r.b, after: r.stored, bad: r.bad.map((x) => x.bad.length)})); }
                    return {rounds};
                });
                // A16: the same manager in two tabs of one browser, the second tab on the other server process
                await fact.step('two-tabs', async () => {
                    const t2 = await A.context.newPage(); t2.setDefaultTimeout(T); timed(t2, 'b'); const rounds = []; await openLists(t2, webB); const o = {secondTab: {at: K1.rel(t2.url()), as: flat(await t2.locator('[data-cy="app-user-nav"]').last().innerText().catch(() => null), 60)}};
                    for (const d of [0, 100, 200, 300]) { await both(a, t2); await off(a, 'site', 'fr_CA', 'formLocale'); await quick(t2, webB); if (await t2.locator('#submissionLanguageGridContainer tr.gridRow[id$="-row-es"]').count()) await addRemove(t2, 'es', false); await both(a, t2); const f = await openWin(t2); await setBoxes(f, {es: true}); const r = await round(`tabs${d}`, d, tick(a, 'site', 'formLocale'), () => f.getByRole('button', {name: 'Save', exact: true}).first().click(), [a, t2]); rounds.push(r); }
                    await t2.close(); return {...o, rounds};
                });
                // "Any two saves of one journal's settings": the "Forms" tick beside "Privacy Statement" › "Save"
                await fact.step('tick-and-form', async () => {
                    const rounds = [];
                    for (const d of [0, 100, 200, 300, 400]) { await quick(a, web(c.path)); await off(a, 'site', 'fr_CA', 'formLocale'); await quick(a, web(c.path)); await b.goto('about:blank'); await b.goto(webB); await settle(b); await topTab(b, 'setup'); await sideTab(b, 'privacy'); await L.typeRich(b, 'privacyStatement-control-en', `Harbour policy ${d}.`); await b.keyboard.press('Tab');
                        const r = await round(`form${d}`, d, tick(a, 'site', 'formLocale'), () => b.locator('#privacy').getByRole('button', {name: 'Save', exact: true}).first().click()); r.privacy = stored(app, c.id, 'en').privacyStatement; rounds.push(r); }
                    return {rounds};
                });
            } finally { await A.close(); await B.close(); }
        },
    };

    try {
        for (const part of PARTS) {
            await L.take();
            const fact = (k, v) => { record(`facts-${part}`, {[k]: v}, {merge: true}); console.log(`[k5 ${app.name} ${part} ${k}]`, JSON.stringify(v).slice(0, 2400)); };
            fact.step = async (k, fn) => { const t0 = Date.now(); try { const v = await fn(); fact(k, {...(v || {}), seconds: Math.round((Date.now() - t0) / 1000)}); } catch (e) { fact(k, {FAILED: flat(e.stack || e, 900)}); } };
            try { await run[part](fact); } catch (e) { fact('FAILED', flat(e.stack || e, 900)); }
            await L.give(); await sleep(1500);
        }
    } finally { await L.give(); }
});
