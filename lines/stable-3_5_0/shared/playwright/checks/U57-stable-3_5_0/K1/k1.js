// U57 on stable-3_5_0, claim check chunk K1: the site's own languages (lines/stable-3_5_0/docs/specs/U57-languages-and-locales.md:
// Purpose, the four words, Actors rows 1-3, Fields: the site's list and "Install Locale", Rules 1-6, the Side effects of a site
// language; td3, td4, td12; A1, A7, A10, A14, OMP1). Helpers: ./lib.js, which also uses ../K2/lib.js.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U57-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 PART=<part> node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U57-stable-3_5_0/K1/k1.js
//
// Every part seeds its own scratch contexts on the fleet under the app's shared lock, which the script takes itself and gives back
// once the fleet is copied (never wrap the run in bin/app-lock.sh), then changes languages on the kit's ownServer() copy alone: the
// fleet's own site keeps English and French (Canada). Parts run side by side through bin/par.sh.
//   rules    Actors 1-3, Fields, Rules 1, 2, 3, 3a, 3b, 5: each level at the address, the list, the install window and its ways out,
//            install, disable, enable, remove (Cancel, Escape, OK), what a journal and the site then show
//   primary  Rule 4, its side effect (names copied), A10 (the site's home in a language no context has a name in)
//   emails   Side effects: the texts a manager edited in a language, the language removed and installed again
//   subs     Rule 3c, A1, td3: submission languages a change unticks; de, es, it, and sw (never on the site)
//   create   A7, td12: "Create Journal" with one site language, with two, and with a list that lost its first language; "Edit"
//   all      Rule 6, td4: every language installed: the asterisks, the names, the empty window
//   again    Actors 1-3 for an editor and a production editor with and without "Permit changes to Settings"; Rule 3c by an install
//            alone; the name of one Chinese script once the other is removed, before and after a reload
//   nb       A14: a site that holds nb_NO and a languages list without it. The copy's tables are written (a site updated since);
//            the install's own languages.json is read, never written
// Facts: facts-<part>-<run>-<app>.json; a part that stopped says FAILED there and exits 0. No assertions: the reader judges.
const {forEachApp, launch, signIn, record, tag, sql, rawKeys, loc} = require('../../../probe');
const L = require('./lib.js');
const {T, sleep, flat, rel, snap, settle} = L;

const PARTS = (process.env.PART || 'rules,primary,emails,subs,create,all,again,nb').split(',');
const WORDS = {
    ojs: {hosted: 'Hosted Journals', create: /^\s*Create Journal\s*$/, list: '/issue/archive', view: '/article/view/'},
    omp: {hosted: 'Hosted Presses', create: /^\s*Create Press\s*$/, list: '/catalog', view: '/catalog/book/'},
    ops: {hosted: 'Hosted Servers', create: /^\s*Create Server\s*$/, list: '/preprints', view: '/preprint/view/'},
};
const BLOCK = 'languagetoggleblockplugin';

forEachApp(async (app) => {
    const isOPS = app.name === 'ops'; const W = WORDS[app.name];
    const both = {supportedLocales: ['en', 'fr_CA']};
    const mk = async (k, over = {}, more = {}) => {
        const path = tag(`u57vk1${k}`).slice(0, 30);
        const r = await app.api.createContext({tag: path, sidebar: [BLOCK], context: {name: {en: `English ${k}`, fr_CA: `Nom ${k}`}, acronym: 'KVK', contactName: 'K1 Contact', contactEmail: `${path}c@mail.test`, country: 'CA', ...over},
            users: [{username: `${path}mg`, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'}, {username: `${path}au`, roles: ['author'], givenName: 'Ari', familyName: 'Author'}], ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE'}]} : {}), ...more, ...(more.users && more.users[0] && more.users[0].suffix ? {users: more.users.map(({suffix, roles}) => ({username: `${path}${suffix}`, roles, givenName: 'Edi', familyName: suffix}))} : {})});
        return {path, id: r.contextId, mg: `${path}mg`, au: `${path}au`};
    };
    const web = (app2, j, l = '') => app2.url(`/index.php/${j.path}${l ? `/${l}` : ''}/management/settings/website`);

    const run = {
        // ---------------------------------------------------------------------------------------------------- rules
        async rules(fact) {
            const {S, own} = await L.seedAndCopy(app, async () => ({J1: await mk('a', both), J6: await mk('b', both)}));
            const A = own.app; const a = await launch(A); const u = await launch(A); const page = a.page; const up = u.page;
            page.setDefaultTimeout(T); up.setDefaultTimeout(T); const ev = L.watch(page); const evu = L.watch(up); const st = L.site(A, page, ev);
            const jread = async (j, name, user = j.mg) => { await signIn(up, user, {contextPath: j.path}); await L.openLists(up, web(A, j)); const g = await L.grids(up); await snap(up, name, {g}); return g; };
            try {
                await fact.step('levels', async () => {
                    const o = {}; const roster = ['manager.maya', ...(isOPS ? [] : ['editor.diana']), 'sectioneditor.ana', isOPS ? 'assistant.rita' : 'copyeditor.carla', ...(isOPS ? [] : ['reviewer.julia']), 'author.alex', 'reader.rosa', S.J1.mg];
                    const read = async () => { const r = await up.goto(st.url()); await settle(up, 300); return {status: r.status(), url: rel(up.url()), list: await up.locator('#languageGridContainer').count(), text: flat(await up.locator('.pkp_structure_main, main').first().innerText().catch(() => null), 160)}; };
                    o.signedOut = await read(); await snap(up, 'rules-level-signed-out');
                    for (const n of roster) { try { await signIn(up, n); o[n === S.J1.mg ? 'scratch manager' : n] = await read(); await snap(up, `rules-level-${n === S.J1.mg ? 'mg' : n}`); } catch (e) { o[n] = flat(e.message, 160); } }
                    return o;
                });
                await signIn(page, 'admin');
                await fact.step('list', async () => {
                    const o = {landed: await st.land()}; const l = await st.read(); Object.assign(o, l, {rows: l.rows}); await snap(page, 'rules-list'); await L.shot(page, 'rules-list');
                    await loc(page, 'the site\'s "Languages" list', page.locator('#languageGridContainer')); await loc(page, 'a row\'s "Enable" box', st.cell('en', 'enable')); await loc(page, '"Install Locale"', page.locator('#languageGridContainer .header a:visible'));
                    o.enArrow = await st.arrow('en', 'rules-arrow-en'); o.frArrow = await st.arrow('fr_CA', 'rules-arrow-fr');
                    await st.land('fr_CA'); const f = await st.read(); o.french = {title: f.title, columns: f.columns, above: f.above, under: f.under, rows: st.line(f)}; await snap(page, 'rules-list-french');
                    const w = await st.openInstall('rules-install-window-french'); o.frenchWindow = {...w.info, first: w.labels.slice(0, 3)}; await st.closeInstall(); await page.goto(A.url('/index.php/index/en/admin')); return o;
                });
                await fact.step('install-window', async () => {
                    await st.land(); const o = {}; let w = await st.openInstall('rules-install-window'); o.info = w.info; o.de = w.labels.filter((x) => /\((de|fr|en|fr_CA|pt_BR|und|nb|nb_NO|nn)\)$/.test(x));
                    await loc(page, 'the "Install Locale" window', page.locator('form#installLanguageForm'));
                    const ways = async (k, press, answer) => { ev.answer = answer; ev.cut(); await press(); await sleep(1500); const s = await snap(page, `rules-install-${k}`); const r = {...ev.cut(), open: await page.locator('form#installLanguageForm').isVisible().catch(() => false), notices: s.notices}; r.deTicked = r.open ? await page.locator('form#installLanguageForm input[value="de"]').isChecked() : null; ev.answer = 'accept'; return r; };
                    const close = () => page.locator('[role=dialog]:visible').last().getByRole('button', {name: 'Close', exact: true}).first().click();
                    const open = async () => { if (!(await page.locator('form#installLanguageForm').isVisible().catch(() => false))) { await sleep(700); w = await st.openInstall('rules-install-again'); } };
                    o.closeUnchanged = await ways('close-unchanged', close, 'accept'); await open();
                    await w.form.locator('input[value="de"]').check(); o.closeStay = await ways('close-stay', close, 'dismiss'); o.closeLeave = await ways('close-leave', close, 'accept'); await open();
                    await w.form.locator('input[value="de"]').check(); o.cancelChanged = await ways('cancel-changed', () => w.form.getByRole('button', {name: 'Cancel', exact: true}).or(w.form.getByRole('link', {name: 'Cancel', exact: true})).first().click(), 'accept'); await open();
                    await w.form.locator('input[value="de"]').check(); o.escapeChanged = await ways('escape-changed', () => page.keyboard.press('Escape'), 'accept'); await open();
                    await w.form.locator('input[value="de"]').check(); ev.cut(); const t0 = page.url(); await page.goto(A.url('/index.php/index/en/admin')).catch((e) => { o.addressError = flat(e.message, 100); }); await settle(page); o.otherAddress = {...ev.cut(), from: rel(t0), to: rel(page.url())};
                    await st.land(); o.listAfter = st.line(await st.read()); return o;
                });
                await fact.step('empty-save', async () => { await st.land(); const {form} = await st.openInstall('rules-empty-window'); const r = await st.saveInstall(form, [], 'rules-empty'); delete r.list; return r; });
                await fact.step('install-two', async () => { const r = await st.install(['de', 'es'], 'rules-install'); delete r.list; r.J1 = await jread(S.J1, 'rules-J1-after-install'); await st.land(); const w = await st.openInstall('rules-window-after-install'); r.offers = {boxes: w.info.boxes, de: w.labels.filter((x) => /\((de|es)\)$/.test(x))}; await st.closeInstall(); return r; });
                const reach = async (k) => {
                    const o = {site: await L.visit(A, '/index.php/index/de', `rules-${k}-site-de`), home: await L.visit(A, '/index.php/index', `rules-${k}-site-accept-de`, {accept: 'de'})};
                    await page.goto(st.url()); await settle(page); await page.locator('#setup-button').first().click(); await page.locator('#settings-button').filter({visible: true}).first().click().catch(() => {}); await settle(page, 600);
                    o.siteForm = await page.locator('.pkpFormLocales button:visible').allInnerTexts(); await snap(page, `rules-${k}-site-form`, {b: o.siteForm});
                    await up.goto(A.url('/index.php/index/en/user/profile')); await settle(up); await up.locator('#profileTabs a[name="contact"]').first().click(); await up.locator('#profileTabs input[name="email"]').first().waitFor({timeout: T}); await settle(up);
                    o.working = (await up.locator('#profileTabs input[name="locales[]"]').evaluateAll((b) => b.map((x) => (document.querySelector(`label[for="${x.id}"]`) || x.parentElement).innerText.trim()))); await snap(up, `rules-${k}-profile`, {w: o.working}); return o;
                };
                await fact.step('enabled-reaches', () => reach('enabled'));
                await fact.step('journals-take-german', async () => {
                    const o = {}; await signIn(up, S.J1.mg, {contextPath: S.J1.path}); await L.openLists(up, web(A, S.J1)); await L.press(up, evu, 'rules-J1-de-ui', 'site', 'de', 'uiLocale'); await L.press(up, evu, 'rules-J1-de-forms', 'site', 'de', 'formLocale'); await L.addRemove(up, 'de', true); await L.press(up, evu, 'rules-J1-de-subs', 'sub', 'de', 'submissionLocale'); const d = await L.press(up, evu, 'rules-J1-de-default', 'sub', 'de', 'defaultSubmissionLocale'); o.J1 = d.grids;
                    await signIn(up, S.J6.mg, {contextPath: S.J6.path}); await L.openLists(up, web(A, S.J6)); await L.press(up, evu, 'rules-J6-de-ui', 'site', 'de', 'uiLocale'); const p = await L.press(up, evu, 'rules-J6-de-primary', 'site', 'de', 'contextPrimary'); o.J6 = p.grids; return o;
                });
                await fact.step('disable-cancel', () => st.enable('de', 'rules-disable-cancel', {answer: 'Cancel'}));
                await fact.step('disable-escape', () => st.enable('de', 'rules-disable-escape', {answer: 'Escape'}));
                await fact.step('disable', async () => {
                    const o = await st.enable('de', 'rules-disable'); o.J1 = await jread(S.J1, 'rules-J1-disabled'); o.J6 = await jread(S.J6, 'rules-J6-disabled');
                    o.J1menu = await L.changeLanguage(up); o.J1home = await L.visit(A, `/index.php/${S.J1.path}`, 'rules-J1-home-disabled'); o.J1de = await L.visit(A, `/index.php/${S.J1.path}/de`, 'rules-J1-de-disabled');
                    await st.land(); const r = st.cell('de', 'sitePrimary'); o.radio = {gray: await r.isDisabled()}; await r.click({timeout: 2500, force: true}).catch((e) => { o.radio.click = flat(e.message, 80); }); await sleep(900); o.radio.asked = await page.locator('[role=dialog]:visible').count(); o.radio.list = st.line(await st.read());
                    const w = await st.openInstall('rules-window-disabled'); o.offersDisabled = w.labels.filter((x) => /\((de|es)\)$/.test(x)); await st.closeInstall(); return o;
                });
                await fact.step('disabled-reaches', () => reach('disabled'));
                await fact.step('enable', async () => { const o = await st.enable('de', 'rules-enable', {asks: false}); o.questions = await page.locator('[role=dialog]:visible').count(); o.J1 = await jread(S.J1, 'rules-J1-enabled'); o.J6 = await jread(S.J6, 'rules-J6-enabled'); return o; });
                await fact.step('disable-primary', () => st.enable('en', 'rules-disable-en'));
                await fact.step('remove-cancel', () => st.remove('de', 'rules-remove-cancel', 'Cancel'));
                await fact.step('remove-escape', () => st.remove('de', 'rules-remove-escape', 'Escape'));
                await fact.step('remove', async () => {
                    await signIn(up, S.J6.mg, {contextPath: S.J6.path}); await L.openLists(up, web(A, S.J6)); await L.press(up, evu, 'rules-J6-de-ui-2', 'site', 'de', 'uiLocale'); const before = (await L.press(up, evu, 'rules-J6-de-primary-2', 'site', 'de', 'contextPrimary')).grids;
                    await signIn(up, S.J1.mg, {contextPath: S.J1.path}); await L.openLists(up, web(A, S.J1)); await L.press(up, evu, 'rules-J1-de-ui-2', 'site', 'de', 'uiLocale'); const before1 = (await L.press(up, evu, 'rules-J1-de-subs-2', 'sub', 'de', 'submissionLocale')).grids;
                    const o = await st.remove('de', 'rules-remove'); o.J1before = before1; o.J6before = before; o.J1 = await jread(S.J1, 'rules-J1-removed'); o.J6 = await jread(S.J6, 'rules-J6-removed'); await st.land(); const w = await st.openInstall('rules-window-removed'); o.offers = w.labels.filter((x) => /\((de|es)\)$/.test(x)); await st.closeInstall(); return o;
                });
                await fact.step('remove-disabled', async () => { const d = await st.enable('es', 'rules-disable-es'); const r = await st.remove('es', 'rules-remove-disabled'); return {disabled: d.same, question: r.question && r.question.title, notices: r.notices, reload: r.reload}; });
            } finally { await a.close(); await u.close(); await own.close(); }
        },

        // ---------------------------------------------------------------------------------------------------- primary
        async primary(fact) {
            const {S, own} = await L.seedAndCopy(app, async () => ({J: await mk('c', {...both, supportedFormLocales: ['en', 'fr_CA']}), K: await mk('d', {...both, supportedFormLocales: ['en', 'fr_CA']}), N: await mk('e', {name: {en: 'English e'}}, {users: []}), G: await mk('g', both)}));
            const A = own.app; const a = await launch(A); const u = await launch(A); const page = a.page; const up = u.page; page.setDefaultTimeout(T); up.setDefaultTimeout(T);
            const ev = L.watch(page); const evu = L.watch(up); const st = L.site(A, page, ev);
            const FIELDS = ['givenName', 'familyName', 'preferredPublicName'];
            const profile = async (user, name, l = 'en') => {
                await signIn(up, user); await up.goto(A.url(`/index.php/index/${l}/user/profile`)); await settle(up); const f = up.locator('form#identityForm'); await f.locator('input[name^="givenName"]').first().waitFor({timeout: T}); await settle(up, 300);
                const o = await f.locator(FIELDS.map((n) => `input[name^="${n}"]`).join(',')).evaluateAll((is) => is.map((i) => `${i.name}=${i.value}`)); await snap(up, name, {o}); return o;
            };
            const type = async (name, l, value) => { const f = up.locator('form#identityForm'); await f.locator(`input[name^="${name}["]`).first().click(); await sleep(400); await f.locator(`input[name="${name}[${l}]"]`).fill(value); };
            const saveProfile = async () => { const w = up.waitForResponse((r) => /save-identity/.test(r.url()), {timeout: T}).catch(() => null); await up.locator('form#identityForm').getByRole('button', {name: /^(Save|Speichern)$/}).first().click(); const r = await w; await settle(up, 800); return {status: r && r.status(), errors: await up.locator('form#identityForm label.error:visible').allInnerTexts(), notices: (await snap(up, 'primary-profile-saved')).notices}; };
            const names = () => `${A.contextTables.table}`;
            const home = async (k, accept) => { const o = await L.visit(A, '/index.php/index', `primary-home-${k}`, {accept}); return {url: o.url, lang: o.lang, contexts: o.contexts.filter((n) => /Public Knowledge|connaissance|English [cde]|Nom [cd]|Changed|Modifi/i.test(n)), body: o.body}; };
            try {
                await signIn(page, 'admin');
                await fact.step('install', async () => { const r = await st.install(['de'], 'primary-install'); return r.reload; });
                await fact.step('names-before', async () => {
                    const o = {mg: await profile(S.J.mg, 'primary-mg-before')}; await type('preferredPublicName', 'en', 'Mia the Editor'); o.mgSaved = await saveProfile(); o.mgNow = await profile(S.J.mg, 'primary-mg-now');
                    o.au = await profile(S.J.au, 'primary-au-before');
                    // an account with a German given name already: its journal types its texts in German too, so the profile has the box
                    await signIn(up, S.G.mg, {contextPath: S.G.path}); await L.openLists(up, web(A, S.G)); await L.press(up, evu, 'primary-G-de-forms', 'site', 'de', 'formLocale'); o.auGerman = await profile(S.G.au, 'primary-gau-before'); await type('givenName', 'de', 'Arno'); o.auSaved = await saveProfile(); o.auNow = await profile(S.G.au, 'primary-gau-now'); return o;
                });
                await fact.step('cancel', () => st.primary('de', 'primary-cancel', {answer: 'Cancel'}));
                await fact.step('escape', () => st.primary('de', 'primary-escape', {answer: 'Escape'}));
                await fact.step('to-german', () => st.primary('de', 'primary-to-de'));
                await fact.step('arrows', async () => ({en: await st.arrow('en', 'primary-arrow-en'), de: await st.arrow('de', 'primary-arrow-de')}));
                await fact.step('disable-german', async () => { const r = await st.enable('de', 'primary-disable-de'); return {notices: r.notices, reload: r.reload}; });
                await fact.step('visitors', async () => ({ja: await home('ja', 'ja'), none: await home('none', ''), en: await home('en', 'en'), fr: await home('fr', 'fr-CA'), journalJa: (({url, lang, h1}) => ({url, lang, h1}))(await L.visit(A, `/index.php/${S.J.path}`, 'primary-journal-ja', {accept: 'ja'}))}));
                await fact.step('names-after', async () => ({mg: await profile(S.J.mg, 'primary-mg-after'), au: await profile(S.J.au, 'primary-au-after'), gau: await profile(S.G.au, 'primary-gau-after')}));
                // A10: which name the home shows when no name is in the page's language: after each name of the journal is saved on Masthead
                await fact.step('a10', async () => {
                    const stored = (j) => sql(A, `select locale||'='||setting_value from ${A.contextTables.settings} where ${A.contextTables.id}=${j.id} and setting_name='name'`).split('\n'); const o = {before: {stored: {J: stored(S.J), K: stored(S.K)}, home: (await home('a10-before', 'ja')).contexts}};
                    const change = async (j, l, value, k) => {
                        await signIn(up, j.mg, {contextPath: j.path}); await up.goto(A.url(`/index.php/${j.path}/en/management/settings/context`)); await settle(up, 800); const p = up.locator('#masthead'); const box = p.locator(`input[id$="name-control-${l}"]`).first();
                        if (!(await box.isVisible())) { await p.locator('.pkpFormLocales button').filter({hasText: l === 'en' ? 'English' : 'French'}).first().click(); await sleep(800); }
                        await box.fill(value); const w = up.waitForResponse((r) => /\/api\/v1\/contexts\//.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await p.getByRole('button', {name: 'Save', exact: true}).first().click(); const r = await w; await settle(up, 800); await snap(up, `primary-a10-${k}`);
                        return {status: r && r.status(), foot: flat(await p.locator('.pkpFormPage__footer').first().innerText().catch(() => null), 200), stored: stored(j), home: (await home(`a10-${k}`, 'ja')).contexts};
                    };
                    o.JenglishSaved = await change(S.J, 'en', 'English c Changed', 'J-en'); o.KfrenchSaved = await change(S.K, 'fr_CA', 'Nom d Modifié', 'K-fr'); o.KenglishSaved = await change(S.K, 'en', 'English d Changed', 'K-en');
                    o.journalOwnPage = {J: (await L.visit(A, `/index.php/${S.J.path}`, 'primary-a10-J-own', {accept: 'ja'})).h1}; return o;
                });
                await fact.step('back-to-english', () => st.primary('en', 'primary-to-en'));
                await fact.step('names-back', async () => ({mg: await profile(S.J.mg, 'primary-mg-back'), home: await home('back', 'ja')}));
            } finally { await a.close(); await u.close(); await own.close(); }
        },

        // ---------------------------------------------------------------------------------------------------- emails
        async emails(fact) {
            const {S, own} = await L.seedAndCopy(app, async () => ({J: await mk('f', both)}));
            const A = own.app; const a = await launch(A); const u = await launch(A); const page = a.page; const up = u.page; page.setDefaultTimeout(T); up.setDefaultTimeout(T);
            const ev = L.watch(page); const evu = L.watch(up); const st = L.site(A, page, ev); const j = S.J;
            const rows = () => ({defaults: sql(A, "select count(*) from email_templates_default_data where locale='de'").trim(), edited: sql(A, "select count(*) from email_templates_settings where locale='de'").trim()});
            const template = async (name, german) => {
                await up.goto('about:blank'); await up.goto(A.url(`/index.php/${j.path}/en/management/settings/manageEmails`)); await settle(up, 800); const find = up.locator('input[type=search]:visible, .pkpSearch input:visible').first(); const want = isOPS ? 'Submission Acknowledgement (Pending Moderation)' : 'Submission Confirmation'; await find.click(); await find.pressSequentially(want, {delay: 20}); await sleep(1000);
                await up.locator('li, .listPanel__item').filter({hasText: want}).first().getByRole('button', {name: /^Edit/}).first().click(); await up.locator('[role=dialog]:visible').last().waitFor({timeout: T}); await settle(up, 1000);
                let d = up.locator('[role=dialog]:visible').last(); const body = () => up.locator('iframe[id*="editEmailTemplate-body-control"]').count();
                if (!(await body())) { await d.getByRole('button', {name: /^Edit/}).first().click(); await sleep(900); await settle(up, 900); d = up.locator('[role=dialog]:visible').last(); }
                await up.waitForFunction(() => window.tinymce && window.tinymce.get().length && window.tinymce.get().every((e) => e.initialized), null, {timeout: 20000}).catch(() => {});
                const o = {buttons: await d.locator('.pkpFormLocales button').allInnerTexts()}; const b = d.locator('.pkpFormLocales button').filter({hasText: 'German'}).first();
                if (await b.count()) { if (!(await up.locator('iframe[id*="body-control-de"]:visible').count())) { await b.click(); await sleep(1200); } }
                const read = () => up.evaluate(() => ({subjects: [...document.querySelectorAll('input[name^="subject"]')].map((i) => `${i.name}=${i.value.slice(0, 90)}`), bodies: window.tinymce.get().filter((e) => /body-control/.test(e.id)).map((e) => `${e.id.replace(/^.*-control-?/, '')}=${e.getContent().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90)}`)}));
                Object.assign(o, await read());
                if (german) {
                    await up.frameLocator('iframe[id*="body-control-de"]').locator('body').click(); await up.keyboard.press('ControlOrMeta+a'); await up.keyboard.press('Delete'); await up.keyboard.type(german); await d.locator('input[name^="subject"]:visible').last().click(); await sleep(400);
                    const w = up.waitForResponse((r) => /emailTemplates/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await d.getByRole('button', {name: 'Save', exact: true}).first().click(); const r = await w; await settle(up, 900); o.saved = r && r.status();
                }
                await snap(up, name, o); o.rows = rows(); return o;
            };
            try {
                await signIn(page, 'admin'); fact('rows-start', rows());
                await fact.step('install', async () => ({list: (await st.install(['de'], 'emails-install')).reload, rows: rows()}));
                await fact.step('german-taken', async () => { await signIn(up, j.mg, {contextPath: j.path}); const o = {before: await template('emails-before')}; await L.openLists(up, web(A, j)); await L.press(up, evu, 'emails-de-ui', 'site', 'de', 'uiLocale'); o.grids = (await L.press(up, evu, 'emails-de-forms', 'site', 'de', 'formLocale')).grids; o.window = await template('emails-german'); o.edit = await template('emails-edit', 'Unser eigener Text.'); o.reopened = await template('emails-edited'); return o; });
                await fact.step('disabled-and-enabled', async () => { const o = {}; await st.enable('de', 'emails-disable'); o.rowsDisabled = rows(); await st.enable('de', 'emails-enable', {asks: false}); await signIn(up, j.mg, {contextPath: j.path}); await L.openLists(up, web(A, j)); await L.press(up, evu, 'emails-de-ui-2', 'site', 'de', 'uiLocale'); await L.press(up, evu, 'emails-de-forms-2', 'site', 'de', 'formLocale'); o.window = await template('emails-after-disable'); return o; });
                await fact.step('removed-and-installed', async () => { const o = {}; await st.remove('de', 'emails-remove'); o.rowsRemoved = rows(); await st.install(['de'], 'emails-install-2'); o.rowsInstalled = rows(); await signIn(up, j.mg, {contextPath: j.path}); await L.openLists(up, web(A, j)); await L.press(up, evu, 'emails-de-ui-3', 'site', 'de', 'uiLocale'); await L.press(up, evu, 'emails-de-forms-3', 'site', 'de', 'formLocale'); o.window = await template('emails-after-remove'); return o; });
            } finally { await a.close(); await u.close(); await own.close(); }
        },

        // ---------------------------------------------------------------------------------------------------- subs
        async subs(fact) {
            const {S, own} = await L.seedAndCopy(app, async () => {
                const s = {}; for (const k of ['de', 'es', 'it', 'swd', 'sw']) { s[k] = await mk(k, both); }
                for (const k of ['de', 'es', 'it']) s[k].item = (await app.api.createSubmission({tag: `${s[k].path}s`, context: s[k].path, submitter: s[k].au, title: `Item ${k}`})).submissionId; return s;
            });
            const A = own.app; const a = await launch(A); const u = await launch(A); const page = a.page; const up = u.page; page.setDefaultTimeout(T); up.setDefaultTimeout(T);
            const ev = L.watch(page); const evu = L.watch(up); const st = L.site(A, page, ev);
            const pages = async (j, k) => {
                const o = {}; await signIn(up, j.mg, {contextPath: j.path});
                for (const [n, p] of [['website', '/management/settings/website'], ['journal', '/management/settings/context'], ['workflow', '/management/settings/workflow'], ['distribution', '/management/settings/distribution'], ['access', '/management/settings/access'], ['dashboard', '/dashboard/editorial'], ['profile', '/user/profile']]) {
                    evu.cut(); const r = await up.goto(A.url(`/index.php/${j.path}${p}`)); await settle(up, 800); const c = evu.cut(); o[n] = {status: r.status(), errs: c.errs, bad: c.bad.filter((x) => !/plugin-gallery/.test(x)), buttons: [...new Set(await up.locator('.pkpFormLocales button:visible').allInnerTexts())]}; await snap(up, `subs-${k}-${n}`);
                }
                o.menu = await L.changeLanguage(up); return o;
            };
            const list = async (j, name) => { await L.openLists(up, web(A, j)); const g = await L.grids(up); await snap(up, name, {g}); return g; };
            const author = async (j, k, {submit = true, language} = {}) => { await signIn(up, j.au, {contextPath: j.path}); const o = {start: await L.startPage(A, up, j.path, `subs-${k}-start`)}; if (submit) o.wizard = await L.begin(A, up, evu, {title: `Words ${k}`, language: o.start.asked ? language : undefined, name: `subs-${k}-wizard`}); return o; };
            try {
                await signIn(page, 'admin');
                await fact.step('install', async () => (await st.install(['de', 'es', 'it'], 'subs-install')).reload);
                await fact.step('ticked', async () => {
                    const o = {};
                    for (const [k, codes] of [['de', ['fr_CA', 'de']], ['es', ['fr_CA', 'es']], ['it', ['fr_CA', 'it']], ['swd', ['sw']], ['sw', ['sw']]]) {
                        const j = S[k]; await signIn(up, j.mg, {contextPath: j.path}); await L.openLists(up, web(A, j));
                        for (const c of codes) { await L.addRemove(up, c, true); await L.press(up, evu, `subs-${k}-tick-${c}`, 'sub', c, 'submissionLocale'); if (c === k && c !== 'sw') { await L.press(up, evu, `subs-${k}-ui-${c}`, 'site', c, 'uiLocale'); await L.press(up, evu, `subs-${k}-forms-${c}`, 'site', c, 'formLocale'); } }
                        if (k === 'swd') await L.press(up, evu, `subs-${k}-default`, 'sub', 'sw', 'defaultSubmissionLocale'); o[k] = await list(j, `subs-${k}-ticked`); o[`${k} stored`] = L.lists(A, j.id);
                    }
                    return o;
                });
                for (const k of ['de', 'es', 'it', 'swd', 'sw']) await fact.step(`before-${k}`, () => author(S[k], `${k}-before`, {language: k.slice(0, 2), submit: k === 'de'}));
                await fact.step('before-pages-de', async () => ({pages: await pages(S.de, 'de-before'), title: await L.titleAbstract(A, up, evu, S.de.path, S.de.item, 'subs-de-before-title')}));
                // one site language after the other goes: German, Spanish, Italian. Swahili is never on the site
                for (const c of ['de', 'es', 'it']) {
                    const j = S[c];
                    await fact.step(`disable-${c}`, async () => { const r = await st.enable(c, `subs-disable-${c}`); return {notices: r.notices, reload: r.reload}; });
                    await fact.step(`after-${c}`, async () => { await signIn(up, j.mg, {contextPath: j.path}); const o = {lists: await list(j, `subs-${c}-after`), stored: L.lists(A, j.id), author: await author(j, `${c}-after`, {language: 'fr_CA'})}; o.home = (({lang, block, url}) => ({lang, block, url}))(await L.visit(A, `/index.php/${j.path}`, `subs-${c}-after-home`)); return o; });
                    await fact.step(`after-pages-${c}`, async () => ({pages: await pages(j, `${c}-after`), title: await L.titleAbstract(A, up, evu, j.path, j.item, `subs-${c}-after-title`)}));
                    if (c === 'de') for (const k of ['swd', 'sw']) await fact.step(`after-${k}`, async () => { const q = S[k]; await signIn(up, q.mg, {contextPath: q.path}); return {lists: await list(q, `subs-${k}-after`), stored: L.lists(A, q.id), author: await author(q, `${k}-after`, {language: 'en'})}; });
                }
                await fact.step('back-by-tick', async () => { const j = S.de; await signIn(up, j.mg, {contextPath: j.path}); await L.openLists(up, web(A, j)); await L.press(up, evu, 'subs-de-untick-fr', 'sub', 'fr_CA', 'submissionLocale'); const o = {grids: (await L.press(up, evu, 'subs-de-tick-fr', 'sub', 'fr_CA', 'submissionLocale')).grids, stored: L.lists(A, j.id)}; o.author = await author(j, 'de-back', {language: 'fr_CA'}); await signIn(up, j.mg, {contextPath: j.path}); o.title = await L.titleAbstract(A, up, evu, j.path, j.item, 'subs-de-back-title'); return o; });
                await fact.step('back-by-default', async () => { const j = S.es; await signIn(up, j.mg, {contextPath: j.path}); await L.openLists(up, web(A, j)); const o = {grids: (await L.press(up, evu, 'subs-es-default-fr', 'sub', 'fr_CA', 'defaultSubmissionLocale')).grids, stored: L.lists(A, j.id)}; o.author = await author(j, 'es-back', {submit: false}); await signIn(up, j.mg, {contextPath: j.path}); o.title = await L.titleAbstract(A, up, evu, j.path, j.item, 'subs-es-back-title'); return o; });
                await fact.step('enable-alone', async () => { const j = S.sw; await signIn(up, j.mg, {contextPath: j.path}); await L.openLists(up, web(A, j)); const o = {before: (await L.press(up, evu, 'subs-sw-tick-again', 'sub', 'sw', 'submissionLocale')).grids}; await st.enable('de', 'subs-enable-de', {asks: false}); await signIn(up, j.mg, {contextPath: j.path}); o.after = await list(j, 'subs-sw-after-enable'); return o; });
                await fact.step('remove-alone', async () => { const j = S.sw; const o = {before: (await L.press(up, evu, 'subs-sw-tick-thrice', 'sub', 'sw', 'submissionLocale')).grids}; await st.remove('it', 'subs-remove-it'); await signIn(up, j.mg, {contextPath: j.path}); o.after = await list(j, 'subs-sw-after-remove'); return o; });
            } finally { await a.close(); await u.close(); await own.close(); }
        },

        // ---------------------------------------------------------------------------------------------------- create
        async create(fact) {
            const {S, own} = await L.seedAndCopy(app, async () => ({J: await mk('g')}));
            const A = own.app; const a = await launch(A); const page = a.page; page.setDefaultTimeout(T); const ev = L.watch(page); const st = L.site(A, page, ev);
            const errs = () => { const c = ev.cut(); return {script: Object.entries(c.errs).filter(([k]) => !/status of 500/.test(k)).map(([k, n]) => `${n} x ${k}`), bad: c.bad.filter((x) => !/plugin-gallery/.test(x))}; };
            const open = async (k) => { await page.goto(A.url('/index.php/index/en/admin/contexts')); await settle(page, 500); await page.locator('#contextGridContainer .header a:visible').filter({hasText: W.create}).first().click(); await page.locator('input[id^="context-name-control"]').first().waitFor({timeout: T}); await settle(page, 800); await snap(page, `create-${k}-open`); return page.locator('[role=dialog]:visible').last(); };
            const fields = (d) => d.evaluate((f) => ({labels: [...f.querySelectorAll('.pkpFormFieldLabel, legend')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean), languages: [...f.querySelectorAll('input[name="supportedLocales"]')].map((i) => `${i.value} ${i.closest('label').innerText.trim()}`), primary: [...f.querySelectorAll('input[name="primaryLocale"]')].map((i) => `${i.value} ${i.closest('label').innerText.trim()}`), languageButtons: [...f.querySelectorAll('.pkpFormLocales button')].map((b) => b.innerText.trim())}));
            const fill = async (k, {save = true, pick = []} = {}) => {
                ev.cut(); const d = await open(k); const o = {opening: errs(), fields: await fields(d)}; const path = tag(`u57vk1h${k}`).slice(0, 30);
                const text = async (label, sel, value) => { const b = d.locator(sel).first(); await b.click(); await sleep(400); const onEntering = errs().script; await b.pressSequentially(value, {delay: 40}); await sleep(700); const typing = errs().script; await b.blur(); await sleep(600); o[label] = {characters: value.length, onEntering, typing, leaving: errs().script}; };
                await text('name', 'input[id^="context-name-control"]', 'Oak'); await text('initials', 'input[id^="context-acronym-control"]', 'OAK'); await text('contact name', 'input[id^="context-contactName-control"]', 'Hal'); await text('contact email', 'input[id^="context-contactEmail-control"]', 'hal@mail.test'); await text('path', 'input[id^="context-urlPath-control"]', path);
                await d.locator('select[id^="context-country-control"]').first().selectOption({label: 'Iceland'}); await sleep(600); o.country = errs().script;
                for (const [n, v] of pick) { await d.locator(`input[name="${n}"][value="${v}"]`).first().check(); await sleep(500); o[`${n} ${v}`] = errs().script; }
                await snap(page, `create-${k}-filled`, o);
                if (save) { const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: 60_000}).catch(() => null); await d.getByRole('button', {name: 'Save', exact: true}).first().click(); const r = await w; await page.waitForURL(/admin\/wizard\/\d+/, {timeout: 60_000}).catch(() => {}); await settle(page, 800); o.save = {status: r && r.status(), url: rel(page.url()), ...errs()}; await snap(page, `create-${k}-saved`); o.stored = sql(A, `select c.path, c.primary_locale, s.setting_value from ${A.contextTables.table} c join ${A.contextTables.settings} s using (${A.contextTables.id}) where c.path='${path}' and s.setting_name='supportedLocales'`); }
                return o;
            };
            const edit = async (k) => { await page.goto(A.url('/index.php/index/en/admin/contexts')); await settle(page, 500); const row = page.locator('#contextGridContainer tr.gridRow').filter({has: page.locator('td', {hasText: new RegExp(`^\\s*${S.J.path}\\s*$`)})}).first(); await row.locator('a.show_extras').first().click(); await sleep(500); ev.cut(); await row.locator('xpath=following-sibling::tr[1]').locator('a').filter({hasText: /^\s*Edit\s*$/}).first().click(); const b = page.locator('input[id^="context-name-control"]').first(); await b.waitFor({timeout: T}); await settle(page, 800); const d = page.locator('[role=dialog]:visible').last(); const o = {opening: errs(), fields: await fields(d)}; await b.click(); await page.keyboard.press('End'); await b.pressSequentially('abc', {delay: 40}); await sleep(600); o.typing = errs().script; await b.blur(); await sleep(500); o.leaving = errs().script; const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() !== 'GET', {timeout: 60_000}).catch(() => null); await d.getByRole('button', {name: 'Save', exact: true}).first().click(); const r = await w; await settle(page, 900); o.save = {status: r && r.status(), ...errs()}; await snap(page, `create-edit-${k}`, o); return o; };
            try {
                await signIn(page, 'admin');
                await fact.step('two-languages', () => fill('two', {pick: [['supportedLocales', 'en'], ['primaryLocale', 'en']]}));
                await fact.step('edit-two', () => edit('two'));
                await fact.step('french-off', async () => (await st.enable('fr_CA', 'create-disable-fr')).reload);
                await fact.step('one-language', () => fill('one'));
                await fact.step('edit-one', () => edit('one'));
                // other windows and forms of Administration on a one-language site
                await fact.step('site-forms-one', async () => { const o = {}; await page.goto(st.url('')); await settle(page, 800); for (const t of ['settings', 'info', 'navigationMenus', 'plugins']) { const b = page.locator(`#${t}-button`).filter({visible: true}).first(); if (!(await b.count())) { o[t] = 'no such side tab'; continue; } ev.cut(); await b.click(); await settle(page, 600); const x = page.locator(`#${t} input[type=text]:visible`).first(); if (await x.count() && /control/.test((await x.getAttribute('id')) || '')) { await x.click(); await x.pressSequentially('ab', {delay: 40}); await sleep(500); await x.blur(); await sleep(400); } o[t] = errs(); await snap(page, `create-site-${t}-one`); } o.menu = await L.changeLanguage(page); return o; });
                await fact.step('german-in', async () => { await st.enable('fr_CA', 'create-enable-fr', {asks: false}); const r = await st.install(['de'], 'create-install-de'); const q = await st.enable('fr_CA', 'create-disable-fr-2'); return {installed: r.reload, list: q.reload, stored: sql(A, 'select installed_locales, supported_locales from site')}; });
                await fact.step('list-with-a-gap', () => fill('gap', {pick: [['supportedLocales', 'en'], ['supportedLocales', 'de'], ['primaryLocale', 'de']]}));
                await fact.step('site-pages-with-a-gap', async () => { const o = {}; for (const [k, p] of [['admin', '/admin'], ['settings', '/admin/settings'], ['contexts', '/admin/contexts'], ['profile', '/user/profile']]) { ev.cut(); const r = await page.goto(A.url(`/index.php/index/en${p}`)); await settle(page, 900); o[k] = {status: r.status(), ...errs(), menu: await L.changeLanguage(page)}; await snap(page, `create-gap-${k}`); } o.home = await L.visit(A, '/index.php/index/de', 'create-gap-home'); return o; });
            } finally { await a.close(); await own.close(); }
        },

        // ---------------------------------------------------------------------------------------------------- all
        async all(fact) {
            const {S, own} = await L.seedAndCopy(app, async () => ({J: await mk('h', both)}));
            const A = own.app; const a = await launch(A); const u = await launch(A); const page = a.page; const up = u.page; page.setDefaultTimeout(T); up.setDefaultTimeout(T); const ev = L.watch(page); const evu = L.watch(up); const st = L.site(A, page, ev);
            const brief = (l) => ({line: st.line(l), starred: l.rows.filter((r) => /\*/.test(r.locale)).map((r) => r.code), plain: l.rows.filter((r) => !/\*/.test(r.locale)).map((r) => r.code), under: l.under});
            try {
                await signIn(page, 'admin');
                await fact.step('as-installed', async () => { await st.land(); const l = await st.read(); await snap(page, 'all-as-installed'); return brief(l); });
                await fact.step('a-few', async () => { const r = await st.install(['de', 'es', 'uz', 'zh_Hans'], 'all-few'); return {...brief(r.list), notices: r.notices, ms: r.ms}; });
                await fact.step('pairs', async () => { const r = await st.install(['fr', 'uz_Latn', 'es_MX', 'cnr', 'lol'], 'all-pairs'); return {line: r.reload}; });
                await fact.step('marked-in-use', async () => { const o = {}; await signIn(up, S.J.mg, {contextPath: S.J.path}); await L.openLists(up, web(A, S.J)); o.names = (await up.locator('#languageGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x, 80)); for (const c of ['uiLocale', 'formLocale']) o[c] = (await L.press(up, evu, `all-uz-${c}`, 'site', 'uz', c)).notices; o.grids = await L.grids(up); o.home = await L.visit(A, `/index.php/${S.J.path}/uz`, 'all-uz-home'); await st.land(); o.disable = (await st.enable('uz', 'all-uz-disable')).notices; o.enable = (await st.enable('uz', 'all-uz-enable', {asks: false})).notices; return o; });
                await fact.step('everything', async () => {
                    const o = {saves: []}; let codes = [];
                    for (let i = 0; i < 12; i++) { await st.land(); const w = await st.openInstall(`all-window-${i}`); codes = await w.form.locator('input[type=checkbox]').evaluateAll((b) => b.map((x) => x.value)); if (!codes.length) { o.empty = w.info; await L.shot(page, 'all-window-empty'); await st.closeInstall(); break; } const r = await st.saveInstall(w.form, codes.slice(0, 15), `all-save-${i}`); o.saves.push({asked: codes.slice(0, 15).length, status: r.status, ms: r.ms, notices: r.notices, errs: r.errs, bad: r.bad, rows: r.list.rows.length}); if (r.list.rows.length < 3) break; }
                    await st.land(); const l = await st.read(); Object.assign(o, brief(l)); o.rows = l.rows.length; o.counts = {plain: o.plain.length, starred: o.starred.length}; o.names = l.rows.map((r) => `${r.code}=${r.locale}`); o.raw = await rawKeys(page).catch((e) => flat(e.message)); await snap(page, 'all-everything'); return o;
                });
                await fact.step('everything-french', async () => { await st.land('fr_CA'); const l = await st.read(); await snap(page, 'all-everything-french'); return {names: l.rows.map((r) => `${r.code}=${r.locale}`), under: l.under}; });
            } finally { await a.close(); await u.close(); await own.close(); }
        },

        // ---------------------------------------------------------------------------------------------------- again
        async again(fact) {
            const {S, own} = await L.seedAndCopy(app, async () => ({
                sw: await mk('m', both),
                off: isOPS ? null : await mk('n', both, {roles: {editor: {permitSettings: false}, productionEditor: {permitSettings: false}}, users: [{suffix: 'ed', roles: ['editor']}, {suffix: 'pe', roles: ['productionEditor']}]}),
                on: isOPS ? null : await mk('o', both, {users: [{suffix: 'ed', roles: ['editor']}, {suffix: 'pe', roles: ['productionEditor']}]}),
            }));
            const A = own.app; const a = await launch(A); const u = await launch(A); const page = a.page; const up = u.page; page.setDefaultTimeout(T); up.setDefaultTimeout(T);
            const ev = L.watch(page); const evu = L.watch(up); const st = L.site(A, page, ev); const j = S.sw;
            const lists = async (name) => { await signIn(up, j.mg, {contextPath: j.path}); await L.openLists(up, web(A, j)); const g = await L.grids(up); await snap(up, name, {g}); return g; };
            try {
                await fact.step('editor-levels', async () => {
                    const o = {};
                    for (const k of isOPS ? [] : ['off', 'on']) for (const x of ['ed', 'pe']) { await signIn(up, `${S[k].path}${x}`, {contextPath: S[k].path}); const r = await up.goto(st.url()); await settle(up, 300); o[`${k} ${x}`] = {status: r.status(), list: await up.locator('#languageGridContainer').count(), text: flat(await up.locator('.pkp_structure_main, main').first().innerText().catch(() => null), 160)}; await snap(up, `again-${k}-${x}`); }
                    await signIn(page, 'admin'); const r = await page.goto(A.url(`/index.php/${j.path}/en/admin/settings`)); await settle(page, 300); o['admin at a journal'] = {status: r.status(), text: flat(await page.locator('body').innerText(), 300)}; await snap(page, 'again-admin-journal'); return o;
                });
                await fact.step('install-alone', async () => {
                    await signIn(up, j.mg, {contextPath: j.path}); await L.openLists(up, web(A, j)); await L.addRemove(up, 'sw', true); const o = {before: (await L.press(up, evu, 'again-sw-tick', 'sub', 'sw', 'submissionLocale')).grids};
                    const r = await st.install(['de'], 'again-install-de'); o.notices = r.notices; o.list = r.reload; o.after = await lists('again-sw-after-install'); return o;
                });
                await fact.step('one-script-left', async () => { const o = {}; o.both = (await st.install(['zh_Hans', 'zh_Hant'], 'again-install-zh')).reload; const r = await st.remove('zh_Hans', 'again-remove-zh'); o.notices = r.notices; o.same = r.same; o.reload = r.reload; return o; });
            } finally { await a.close(); await u.close(); await own.close(); }
        },

        // ---------------------------------------------------------------------------------------------------- nb
        async nb(fact) {
            const {S, own} = await L.seedAndCopy(app, async () => {
                const s = {J: await mk('i', both), P: await mk('j', both), C: await mk('k', both)}; const sub = async (j, k, o) => (await app.api.createSubmission({tag: `${j.path}${k}`, context: j.path, submitter: j.au, title: `Tekst ${k}`, ...o})).submissionId;
                s.draft = await sub(s.J, 'd', {submitted: false}); s.sent = await sub(s.J, 's', {}); s.live = await sub(s.J, 'l', {published: true}); return s;
            });
            const A = own.app; const a = await launch(A); const u = await launch(A); const page = a.page; const up = u.page; page.setDefaultTimeout(T); up.setDefaultTimeout(T); const ev = L.watch(page); const evu = L.watch(up); const st = L.site(A, page, ev); const fs = require('fs');
            const logged = () => fs.readFileSync(own.logFile, 'utf8').split('\n'); let mark = 0;
            const stored = () => ({site: sql(A, 'select installed_locales, supported_locales from site'), J: L.lists(A, S.J.id), C: L.lists(A, S.C.id), P: `${sql(A, `select primary_locale from ${A.contextTables.table} where ${A.contextTables.id}=${S.P.id}`).trim()} ${L.lists(A, S.P.id)}`});
            const at = async (k, address, who) => { evu.cut(); const r = await up.goto(A.url(address)).catch((e) => ({error: flat(e.message)})); await settle(up, 1000); const s = await snap(up, `nb-${k}`); const c = evu.cut(); return {status: r.status ? r.status() : r, url: rel(up.url()), lang: await up.locator('html').getAttribute('lang').catch(() => null), title: await up.title(), text: flat(s.text && (s.text.main || ''), 200), bad: c.bad.filter((x) => !/plugin-gallery/.test(x))}; };
            const look = async (k) => {
                const o = {}; o.nbHome = await L.visit(A, `/index.php/${S.J.path}/nb_NO`, `nb-${k}-home`); o.nbPrimary = await L.visit(A, `/index.php/${S.P.path}`, `nb-${k}-primary-home`, {accept: 'nb'}); o.published = await L.visit(A, `/index.php/${S.J.path}/en${W.view}${S.live}`, `nb-${k}-published`);
                await signIn(up, S.J.au, {contextPath: S.J.path}); o.start = await L.startPage(A, up, S.J.path, `nb-${k}-start`); o.draft = await at(`${k}-draft`, `/index.php/${S.J.path}/en/submission?id=${S.draft}`);
                await signIn(up, S.J.mg, {contextPath: S.J.path}); o.title = await L.titleAbstract(A, up, evu, S.J.path, S.sent, `nb-${k}-title`); o.metadata = await L.titleAbstract(A, up, evu, S.J.path, S.sent, `nb-${k}-metadata`, 'Metadata', 'metadata'); o.settings = await at(`${k}-settings`, `/index.php/${S.J.path}/en/management/settings/website`); o.lists = await (async () => { await L.openLists(up, web(A, S.J, 'en')); return L.grids(up); })().catch((e) => flat(e.message, 200)); return o;
            };
            try {
                const list = require('fs').readFileSync(require('path').join(A.root, 'lib/pkp/lib/weblateLanguages/languages.json'), 'utf8'); fact('languages.json', {nb: /"nb":/.test(list), nb_NO: /"nb_NO":/.test(list)});
                await fact.step('install-window', async () => { await signIn(page, 'admin'); await st.land(); const w = await st.openInstall('nb-install-window'); await st.closeInstall(); return {boxes: w.labels.length, norwegian: w.labels.filter((x) => /norw|bokm/i.test(x))}; });
                await fact.step('control', () => look('control'));
                await fact.step('site-that-held-it', async () => {
                    const add = (v) => `(case when ${v}::jsonb @> '["nb_NO"]' then ${v} else (${v}::jsonb || '["nb_NO"]'::jsonb)::text end)`; const c = A.contextTables;
                    sql(A, `update site set installed_locales=${add('installed_locales')}, supported_locales=${add('supported_locales')}`); for (const j of [S.J, S.P, S.C]) sql(A, `update ${c.settings} set setting_value=${add('setting_value')} where ${c.id}=${j.id} and setting_name in ('supportedLocales','supportedFormLocales','supportedSubmissionLocales','supportedSubmissionMetadataLocales','supportedAddedSubmissionLocales')`);
                    sql(A, `update ${c.table} set primary_locale='nb_NO' where ${c.id}=${S.P.id}`); for (const id of [S.draft, S.sent, S.live]) { sql(A, `update submissions set locale='nb_NO' where submission_id=${id}`); sql(A, `update publication_settings set locale='nb_NO' where locale='en' and publication_id in (select publication_id from publications where submission_id=${id})`); } return stored();
                });
                mark = logged().length; await fact.step('after', () => look('after')); fact('server-log', [...new Set(logged().slice(mark).filter((l) => /Exception|Fatal|\[500\]|Error/.test(l) && !/pkp\.sfu|plugin-gallery/.test(l)).map((l) => flat(l.replace(/^\[[^\]]*\] /, ''), 260)))].slice(0, 14));
                await fact.step('site-list', async () => { await st.land(); const l = await st.read(); await snap(page, 'nb-site-list'); return {list: st.line(l)}; });
                await fact.step('a-journals-own-change', async () => {
                    const o = {}; await signIn(up, S.C.mg, {contextPath: S.C.path}); await L.openLists(up, web(A, S.C, 'en')); const texts = async () => (await up.locator('#languageGridContainer tr.gridRow, #submissionLanguageGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x, 80)); o.rows = await texts();
                    o.ui = (await L.press(up, evu, 'nb-C-untick-fr', 'site', 'fr_CA', 'uiLocale')).grids; o.afterUi = L.lists(A, S.C.id); o.add = await L.addRemove(up, 'de', true); await snap(up, 'nb-C-added-german'); o.rowsAfter = await texts(); o.afterAdd = L.lists(A, S.C.id); return o;
                });
                await fact.step('another-language-disabled', async () => { const r = await st.enable('fr_CA', 'nb-disable-fr'); return {notices: r.notices, reload: r.reload, ...stored()}; });
            } finally { await a.close(); await u.close(); await own.close(); }
        },
    };

    for (const part of PARTS) {
        const fact = (k, v) => { record(`facts-${part}`, {[k]: v}, {merge: true}); console.log(`[k1 ${app.name} ${part} ${k}]`, JSON.stringify(v).slice(0, 2200)); };
        fact.step = async (k, fn) => { const t0 = Date.now(); try { const v = await fn(); fact(k, typeof v === 'object' && v ? {...v, seconds: Math.round((Date.now() - t0) / 1000)} : v); } catch (e) { fact(k, {FAILED: flat(e.stack || e, 900)}); } };
        try { await run[part](fact); } catch (e) { fact('FAILED', flat(e.stack || e, 900)); }
    }
});
