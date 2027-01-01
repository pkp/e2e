// U59 on stable-3_5_0, claim check, chunk K1: who opens Hosted Journals, the list, the journal form, a refused and an
// accepted save, what a new journal starts with, a one-language site, the add through the API.
// Spec: lines/stable-3_5_0/docs/specs/U59-hosted-journals.md: Purpose, Actors, the journal form (Fields), Rules 1-7,
// Side effects "Creating a journal", Settings 3, register A1, A3, A6, A11, A12, A13, OPS1 and the footnotes they cite.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U59-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 PART=<part> \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U59-stable-3_5_0/K1/k1.js      (then PROBE_RUN=s2)
//
// PART (one per run; each seeds its own scratch contexts, so parts go side by side through bin/par.sh):
//   gate    every level at the list's and the wizard's address, the site's and a journal's; no password asked; the Site Administrator with no role in the journal; the manager's own pages
//   reauth  the same presses on the +91 server: no password asked there either
//   list    the page, a row, its arrow, both reading languages
//   form    the labels, notes, options and arrival state on "Create Journal", "Edit", the wizard; Masthead and Contact
//   refuse  every refusal, when each message goes, "Jump to next error", the ways out with values typed
//   create  three journals on "Create Journal" and what each starts with; A1, A11 and OPS1 on "Edit" and the wizard
//   noname  a journal whose primary language is French and whose name was typed in English alone: every list that names it
//   longpath a 33-character path on "Edit" and the wizard
//   api     POST index/api/v1/contexts with a field empty or left out; a submission in a journal with no contact (A12)
//   own     on the kit's ownServer(): one journal, 60 journals, a site with one language, last place after "Order", a
//           site with three languages and with French as its primary one, the path "index"
// No bin/app-lock.sh in front: lib.js takes the app's shared lock and gives it up between screens (`own`: for good once the
// copy stands). lib.js holds the helpers; no other script and no file of another run is read.
// Output: facts-<part>-<run>-<app>.json (a step that stopped holds "FAILED"), snapshots <part>-*.
const path = require('path');
const L = require('./lib.js');
const {kit, T, sleep, flat, strip, NOUN, PLURAL, launch, signIn, screen, shot, record, idle, sql} = L;
const {forEachApp, loc, note, tag, ownServer, serverLog} = kit;

const PART = process.env.PART || '';
const PK = 'publicknowledge';
const LEVELS = {
    ojs: {manager: 'manager.maya', editor: 'editor.diana', subEditor: 'sectioneditor.ana', assistant: 'copyeditor.carla', funding: 'assistant.rita', reviewer: 'reviewer.julia', author: 'author.alex', reader: 'reader.rosa'},
    omp: {manager: 'manager.maya', editor: 'editor.diana', subEditor: 'sectioneditor.ana', assistant: 'copyeditor.carla', funding: 'assistant.rita', reviewer: 'reviewer.julia', author: 'author.alex', reader: 'reader.rosa'},
    ops: {manager: 'manager.maya', subEditor: 'sectioneditor.ana', assistant: 'assistant.rita', author: 'author.alex', reader: 'reader.rosa'},
};

forEachApp(async (fleet) => {
    let app = fleet;
    const N = NOUN[app.name], OJS = app.name === 'ojs', OMP = app.name === 'omp', OPS = app.name === 'ops';
    const {table, id: ID, settings} = app.contextTables;
    const lock = L.locker(fleet);
    const F = {}, browsers = [], t = tag('u59k1');
    const ctxRow = (p) => { const r = sql(app, `select ${ID}, enabled, seq, primary_locale from ${table} where path = '${p}'`); if (!r) return null; const [id, enabled, seq, primary] = r.split('|'); return {id: Number(id), enabled, seq: Number(seq), primary}; };
    const count = () => Number(sql(app, `select count(*) from ${table}`));
    const setting = (id, names) => sql(app, `select setting_name || '[' || coalesce(locale,'') || ']=' || coalesce(setting_value,'(null)') from ${settings} where ${ID} = ${id} and setting_name in (${names.map((n) => `'${n}'`).join(',')}) order by 1`).split('\n').filter(Boolean);
    const snap = async (page, name, extra) => { const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200), notices: []})); record(`${PART}-${name}`, extra ? {...s, extra} : s); await shot(page, `${PART}-${name}`, {viewport: true}).catch(() => {}); await lock.turn(); return s; };
    const step = async (n, f) => { const t0 = Date.now(); try { const r = await f(); if (r !== undefined) F[n] = r; } catch (e) { F[n] = {...(F[n] || {}), FAILED: String(e.message).slice(0, 700)}; console.log(`[k1] ${app.name} ${PART} ${n} FAILED ${String(e.message).split('\n')[0].slice(0, 200)}`); } record(`facts-${PART}`, F); console.log(`[k1] ${app.name} ${PART} ${n} ${Math.round((Date.now() - t0) / 1000)} s`); };
    const open = async (who, {ctx = null, on = app, origin = ''} = {}) => {
        const l = await launch(on); browsers.push(l); l.ev = L.watch(l.page);
        if (who) for (let i = 0; ; i++) { try { await signIn(l.page, who, {origin, ...(ctx ? {contextPath: ctx} : {})}); break; } catch (e) { if (i === 2) throw e; await sleep(3000); } }
        await idle(l.page).catch(() => {});
        l.done = async () => { browsers.splice(browsers.indexOf(l), 1); await l.close(); };
        return l;
    };
    const at = async (page, name) => { const s = await snap(page, name); return {url: strip(page.url()), text: flat(s.text && s.text.main, 260) || flat(await page.locator('body').innerText().catch(() => ''), 260), password: await page.locator('input[type="password"]:visible').count(), login: await page.locator('form input[name="username"]:visible').count()}; };
    const pkId = ctxRow(PK).id;
    const context = (suffix, ctx = {}, more = {}) => fleet.api.createContext({tag: `${t}${suffix}`, context: {name: `U59 K1 ${suffix} ${t}`, acronym: `K${suffix}`, ...ctx}, ...more});

    const tour = async (l, G, tg, where) => { // the way a Site Administrator goes, by presses; does anything ask for the password?
        const {page} = l, out = {};
        await page.goto(where.url('/index.php/index/en/admin')); await idle(page);
        await page.locator('main').getByRole('link', {name: `Hosted ${PLURAL[app.name]}`, exact: true}).click(); await page.waitForURL(/admin\/contexts/); await L.settleList(page);
        out.list = await at(page, `${tg}-list`);
        await L.pressCreate(page); out.create = await at(page, `${tg}-create`); await L.closeX(page).click(); await sleep(900);
        let r = await L.openRow(page, G.id); await r.ctl.getByRole('link', {name: 'Edit', exact: true}).click(); await L.formReady(page); out.edit = await at(page, `${tg}-edit`); await L.closeX(page).click(); await sleep(900);
        r = await L.openRow(page, G.id); await r.ctl.getByRole('link', {name: 'Remove', exact: true}).click(); await page.getByRole('dialog').last().getByRole('button', {name: 'Cancel', exact: true}).waitFor({timeout: T});
        out.remove = {...await at(page, `${tg}-remove`), dialog: flat(await page.getByRole('dialog').last().innerText(), 300)}; await page.getByRole('dialog').last().getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(900);
        out.stillListed = await L.gridRow(page, G.id).count();
        r = await L.openRow(page, G.id); await r.ctl.getByRole('link', {name: 'Settings wizard', exact: true}).click(); await page.waitForURL(/admin\/wizard/); await L.formReady(page); out.wizard = await at(page, `${tg}-wizard`);
        return {...out, asked: l.ev.dialogs.map((d) => d.t)};
        };

    const PARTS = {
        // ============================================================================================ gate
        async gate() {
            await context('g', {}, {users: [{username: `${t}mg`, roles: ['manager']}, ...(OJS ? [{username: `${t}sb`, roles: ['subscriptionManager']}] : [])]});
            await context('n');
            const G = {path: `${t}g`, ...ctxRow(`${t}g`)}, NR = {path: `${t}n`, ...ctxRow(`${t}n`)};
            // no role in the journal: the seeding enrols admin in every scratch context
            sql(app, `delete from user_user_groups where user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = ${NR.id})`);
            const A = await open('admin');
            await step('tour', () => tour(A, G, 'tour', fleet));
            await step('adminAddresses', async () => {
                const out = {};
                for (const [k, a] of Object.entries({siteList: '/index/en/admin/contexts', siteWizard: `/index/en/admin/wizard/${pkId}`, pkList: `/${PK}/en/admin/contexts`, pkWizard: `/${PK}/en/admin/wizard/${pkId}`, ownList: `/${G.path}/en/admin/contexts`, noRoleList: `/${NR.path}/en/admin/contexts`, noRoleWizard: `/${NR.path}/en/admin/wizard/${NR.id}`, disabledLocaleless: `/${PK}/admin/contexts`})) { await A.page.goto(app.url(`/index.php${a}`)); await idle(A.page); out[k] = await at(A.page, `admin-${k}`); }
                return out;
            });
            await step('noRole', async () => { // the wizard and a save of its "Journal" tab, holding no role there
                const cf = await L.openWizard(A.page, app, NR.id); const out = {roles: sql(app, `select count(*) from user_user_groups join user_groups using (user_group_id) where context_id = ${NR.id}`)};
                await L.pickCountry(cf); await L.setText(cf, 'contactName-control', 'Nora Norole'); out.save = await L.pressSave(A.page, cf, A.ev, snap, 'norole-wizard-save'); out.stored = setting(NR.id, ['contactName', 'country']); return out;
            });
            for (const [lvl, u] of [...Object.entries(LEVELS[app.name]).map(([k, v]) => [k, v, PK]), ['scratchManager', `${t}mg`, G.path], ...(OJS ? [['subscriptionManager', `${t}sb`, G.path]] : []), ['signedOut', null, PK]]) await step(`level-${lvl}`, async () => {
                const l = await open(u), out = {}, j = lvl.startsWith('s') && lvl !== 'signedOut' && lvl !== 'subEditor' ? G : {path: PK, id: pkId};
                for (const [k, a] of Object.entries({siteList: '/index/en/admin/contexts', siteWizard: `/index/en/admin/wizard/${j.id}`, journalList: `/${j.path}/en/admin/contexts`, journalWizard: `/${j.path}/en/admin/wizard/${j.id}`})) { await l.page.goto(app.url(`/index.php${a}`)); await idle(l.page); const r = await at(l.page, `${lvl}-${k}`); out[k] = `${r.url} | login form ${r.login} | ${r.text.slice(-110)}`; }
                if (['signedOut', 'reader', 'manager'].includes(lvl)) { await l.page.goto(app.url('/index.php/index/en')); await idle(l.page); await snap(l.page, `${lvl}-home`); out.home = {url: strip(l.page.url()), names: (await l.page.locator('.page_index_site h3').allInnerTexts()).map((x) => flat(x, 120)).length, first: flat(await l.page.locator('.page_index_site h3').first().innerText().catch(() => null), 100)}; }
                if (lvl === 'scratchManager') for (const [k, h] of [['masthead', ''], ['contact', '#contact']]) { // the journal's own pages, and "Country" there
                    await l.page.goto('about:blank'); await l.page.goto(app.url(`/index.php/${G.path}/en/management/settings/context${h}`)); await idle(l.page); if (h) await l.page.locator('#contact-button').first().click(); await sleep(900); await snap(l.page, `manager-${k}`);
                    out[k] = {tabs: (await l.page.locator('main [role="tab"]').allInnerTexts()).map((x) => flat(x, 40)), labels: await l.page.locator('main .pkpFormFieldLabel, main legend').evaluateAll((ls) => ls.filter((x) => x.getClientRects().length).map((x) => x.innerText.replace(/\s+/g, ' ').trim())), path: await l.page.locator('main input[name="urlPath"], main input[name="enabled"]').count()};
                }
                await l.done(); return out;
            });
            await step('tourAgain', () => tour(A, G, 'again', fleet));
        },
        // ============================================================================================ reauth
        async reauth() { // the same way on the +91 server, whose config asks again for a password where a screen has that step
            await context('g'); const origin = fleet.variant('reauth'), v = {url: (p) => origin + p}, A = await open('admin', {origin});
            await step('tour', () => tour(A, ctxRow(`${t}g`), 'reauth', v));
        },
        // ============================================================================================ list
        async list() {
            await context('e'); await context('d', {enabled: false, name: {en: `U59 K1 d ${t}`, fr_CA: `U59 K1 d français ${t}`}, supportedLocales: ['en', 'fr_CA']});
            const E = ctxRow(`${t}e`), D = ctxRow(`${t}d`), A = await open('admin'), {page, ev} = A;
            await step('list', async () => {
                await L.landList(page, app); const l = await L.readList(page); await snap(page, 'page');
                const mine = (o) => l.rows.find((r) => r.id === String(o.id));
                return {...l, rows: l.rows.length, enabledRow: mine(E), disabledRow: mine(D), sameOrderAsStored: JSON.stringify(l.rows.map((r) => r.id)) === JSON.stringify(sql(app, `select ${ID} from ${table} order by seq, ${ID}`).split('\n')), stored: count()};
            });
            await step('arrow', async () => {
                const out = {}; for (const [k, o] of [['enabled', E], ['disabled', D]]) { const r = await L.openRow(page, o.id); out[k] = r.links; await snap(page, `arrow-${k}`); }
                out.wizardHref = await page.locator(`[id$="-row-${E.id}-control-row"]`).getByRole('link', {name: 'Settings wizard'}).getAttribute('href').catch(() => null);
                await L.gridRow(page, E.id).locator('a').first().click().catch(() => {}); await sleep(600); await snap(page, 'arrow-again'); out.afterSecondPress = await page.locator(`[id$="-row-${E.id}-control-row"] a:visible`).count();
                return {...out, ...ev.since(0)};
            });
            await step('trailLink', async () => { await page.locator('nav.app__breadcrumbs a').first().click(); await page.waitForURL(/\/admin$/); await idle(page); await snap(page, 'administration'); return {url: strip(page.url()), links: (await page.locator('main a:visible').allInnerTexts()).map((x) => flat(x, 60))}; });
            await step('french', async () => { await L.landList(page, app, 'fr_CA'); const l = await L.readList(page); await snap(page, 'french'); return {crumbs: l.crumbs, heading: l.heading, columns: l.columns, actions: l.actions, rows: l.rows.filter((r) => [E.id, D.id, pkId].map(String).includes(r.id)).map((r) => r.cells.join(' | '))}; });
        },
        // ============================================================================================ form
        async form() {
            await context('f'); const S = ctxRow(`${t}f`), A = await open('admin'), {page, ev} = A;
            await step('create', async () => {
                const cf = await L.openCreate(page, app); await snap(page, 'create');
                const out = {heading: flat(await page.getByRole('dialog').last().getByRole('heading').first().innerText(), 60), form: await L.readForm(cf)};
                out.countries = await cf.locator('select[name="country"]').evaluate((s) => ({n: s.options.length, selected: s.selectedIndex, blank: [...s.options].filter((o) => !o.value || !o.text.trim()).length, names: [...s.options].map((o) => o.text.trim())}));
                await L.pickCountry(cf, 'Chile'); out.afterPick = await cf.locator('select[name="country"]').evaluate((s) => ({value: s.value, blank: [...s.options].filter((o) => !o.value || !o.text.trim()).length}));
                out.editors = await cf.locator('iframe').count(); out.initialsBox = await cf.locator('[id="context-acronym-control-en"]').evaluate((i) => Math.round(i.getBoundingClientRect().width)); out.titleBox = await cf.locator('[id="context-name-control-en"]').evaluate((i) => Math.round(i.getBoundingClientRect().width));
                await L.showLanguage(cf, 'French', 'fr_CA'); await snap(page, 'create-french'); out.french = (await L.readForm(cf)).fields.filter((f) => f.shown).map((f) => f.label);
                return {...out, ...ev.since(0)};
            });
            await step('edit', async () => { const cf = await L.openEdit(page, app, S.id); await snap(page, 'edit'); return {heading: flat(await page.getByRole('dialog').last().getByRole('heading').first().innerText(), 60), form: await L.readForm(cf)}; });
            await step('wizard', async () => { const cf = await L.openWizard(page, app, S.id); await snap(page, 'wizard'); return {form: await L.readForm(cf)}; });
            await step('own', async () => { const out = {}; await page.goto(app.url(`/index.php/${t}f/en/management/settings/context`)); await idle(page); await sleep(800); await snap(page, 'masthead'); const read = () => page.locator('main .pkpFormFieldLabel, main legend').evaluateAll((ls) => ls.filter((x) => x.getClientRects().length).map((x) => x.innerText.replace(/\s+/g, ' ').trim())); out.masthead = await read(); await page.locator('#contact-button').first().click(); await sleep(900); await snap(page, 'contact'); out.contact = await read(); return out; });
            await step('shownAddress', async () => { // A3: the address shown before "Path", with the path after it, and the journal's own
                const out = {real: null}; await page.goto(app.url(`/index.php/${t}f`)); await idle(page); out.real = page.url();
                const r = await page.goto(app.url(`/${t}f`)).catch((e) => e); await idle(page).catch(() => {}); await snap(page, 'shown-address'); out.shown = {asked: app.url(`/${t}f`), status: r && r.status ? r.status() : String(r), url: page.url()}; return out;
            });
        },
        // ============================================================================================ refuse
        async refuse() {
            await context('m'); const M = {path: `${t}m`, ...ctxRow(`${t}m`)}, A = await open('admin'), {page, ev} = A, before = count();
            const good = {name: `U59 K1 r ${t}`, acronym: 'K1R', contactName: 'Rae Principal', contactEmail: `${t}rae@mail.test`, path: `${t}r`, langs: ['en'], primary: 'en'};
            const press = (cf, n) => L.pressSave(page, cf, ev, snap, n);
            await step('q3', async () => { // the empty "Save", then one box after another, the two language fields last
                const cf = await L.openCreate(page, app), out = {empty: await press(cf, 'empty')};
                const seq = [['title', {name: 'Typed'}], ['initials', {acronym: 'TY'}], ['contactName', {contactName: 'Ty Ped'}], ['contactEmail', {contactEmail: 'ty@mail.test'}], ['country', {country: 'Chile'}], ['path', {path: `${t}q`}], ['languagesEnglish', {langs: ['en']}], ['primaryEnglish', {primary: 'en'}]];
                for (const [k, v] of seq) { await L.fill(page, cf, v); out[k] = await L.readErrors(cf); if (/Engl/.test(k)) await snap(page, `q3-${k}`); }
                await L.closeX(page).click(); await sleep(900); return out;
            });
            await step('q3order', async () => { // the other order: "Primary locale" before "Languages"; a box emptied again after its message went
                const cf = await L.openCreate(page, app), out = {}; await press(cf, 'empty2');
                await L.fill(page, cf, {primary: 'fr_CA'}); out.primaryFrench = await L.readErrors(cf); await L.fill(page, cf, {langs: ['en']}); out.thenEnglishTicked = await L.readErrors(cf);
                await L.fill(page, cf, {name: 'X'}); await L.fill(page, cf, {name: ''}); out.titleEmptiedAgain = await L.readErrors(cf); await L.closeX(page).click(); await sleep(900); return out;
            });
            await step('primary', async () => { // the primary language not ticked; the message's two ways out
                let cf = await L.openCreate(page, app); const out = {};
                await L.fill(page, cf, {...good, country: 'Chile', primary: 'fr_CA'}); out.refused = await press(cf, 'primary-not-ticked');
                await L.box(cf, 'supportedLocales', 'fr_CA').check(); out.frenchTicked = await L.readErrors(cf); await snap(page, 'primary-french-ticked');
                await L.box(cf, 'supportedLocales', 'fr_CA').uncheck(); out.unticked = await L.readErrors(cf); out.again = await press(cf, 'primary-not-ticked-2');
                await L.box(cf, 'primaryLocale', 'en').check(); out.englishChosen = await L.readErrors(cf); await L.closeX(page).click(); await sleep(900); return out;
            });
            await step('each', async () => { // each refusal alone, and the message's going once the field is changed
                const cf = await L.openCreate(page, app), out = {}; await L.fill(page, cf, good);
                out.noCountry = await press(cf, 'no-country'); await L.pickCountry(cf); out.countryPicked = await L.readErrors(cf);
                for (const [k, id, good_] of [['noTitle', 'name-control-en', good.name], ['noInitials', 'acronym-control-en', 'K1R'], ['noContactName', 'contactName-control', 'Rae'], ['noEmail', 'contactEmail-control', good.contactEmail], ['noPath', 'urlPath-control', good.path]]) { await L.setText(cf, id, ''); out[k] = await press(cf, k); await L.setText(cf, id, good_); }
                await L.box(cf, 'supportedLocales', 'en').uncheck(); out.noLanguages = await press(cf, 'noLanguages'); await L.box(cf, 'supportedLocales', 'en').check(); out.languagesBack = await L.readErrors(cf);
                for (const [k, v] of [['plain', 'x'], ['spaces', 'a b@mail.test'], ['twoAt', 'a@b@mail.test']]) { await L.setText(cf, 'contactEmail-control', v); out[`email-${k}`] = await press(cf, `email-${k}`); }
                await L.setText(cf, 'contactEmail-control', 'x'); await L.setText(cf, 'urlPath-control', PK); out.two = await press(cf, 'two'); await L.setText(cf, 'contactEmail-control', good.contactEmail); out.emailBack = await L.readErrors(cf); await L.setText(cf, 'urlPath-control', good.path); out.pathBack = await L.readErrors(cf);
                await L.closeX(page).click(); await sleep(900); return out;
            });
            await step('paths', async () => {
                const cf = await L.openCreate(page, app), out = {}; await L.fill(page, cf, {...good, country: 'Chile'});
                for (const [k, v] of Object.entries({space: 'a b', dashFirst: '-ab', dashLast: 'ab-', underscoreLast: 'ab_', dot: 'a.b', slash: 'a/b', accent: 'é1', taken: PK, zero: '0', zeros2: '00', zeros3: '000', zeroE5: '0e5', twoDashes: `${t}a--b`, dashUnderscore: `${t}a-_b`})) {
                    await L.setText(cf, 'urlPath-control', v); const r = await press(cf, `path-${k}`); out[k] = {typed: v, status: r.status, errors: r.errors, foot: r.foot, notices: r.notices, left: r.left, bad: r.bad}; if (r.left) { out.STOPPED = k; break; }
                }
                return out;
            });
            await step('pathLong', async () => { // 33 characters: one more than the address column holds
                const cf = await L.openCreate(page, app), long = `${t}long`.padEnd(33, 'x'), log = serverLog(app), from = log.mark();
                await L.fill(page, cf, {...good, country: 'Chile', path: long}); const r = await press(cf, 'path-33'); await sleep(1500); await snap(page, 'path-33-later');
                return {typed: long, length: long.length, ...r, later: await L.readErrors(cf).catch(() => null), stored: !!ctxRow(long), log: log.since(from, {only: '/index/'}).map((x) => (/SQLSTATE|Connection:/.test(x) ? '[a database exception line]' : flat(x, 260))).slice(0, 5)};
            });
            await step('language', async () => { // whose language a required value is asked in
                const out = {}; let cf = await L.openCreate(page, app);
                await L.fill(page, cf, {...good, name: null, acronym: null, nameFr: 'Titre', acronymFr: 'TI', country: 'Chile', langs: ['en', 'fr_CA'], primary: 'fr_CA'}); out.primaryFrench = await press(cf, 'french-only');
                cf = await L.openCreate(page, app, 'fr_CA'); await L.fill(page, cf, {contactName: 'Q', contactEmail: 'q@mail.test', path: `${t}q`, country: 'Chili', langs: ['fr_CA'], primary: 'fr_CA'});
                const fr = cf.locator('[id="context-name-control-fr_CA"]'); if (!(await fr.isVisible())) { await cf.locator('.pkpFormLocales button').first().click(); await sleep(500); } await fr.fill('Titre'); await cf.locator('[id="context-acronym-control-fr_CA"]').fill('TI');
                out.readInFrench = await press(cf, 'read-in-french'); return out;
            });
            await step('jump', async () => { // A6: five presses, with the title refused and with it typed; then another form
                const view = () => page.evaluate(() => { const a = document.activeElement; return {inView: [...document.querySelectorAll('.pkpFormField__error, .pkpFieldError')].filter((e) => e.getClientRects().length).map((e) => { const g = e.closest('.pkpFormField'); return {f: g.querySelector('.pkpFormFieldLabel, legend').innerText.replace(/\s+/g, ' ').replace(/ \* Required$/, '').trim(), top: Math.round(g.getBoundingClientRect().top)}; }).filter((v) => v.top > 0 && v.top < 900).map((v) => `${v.f}@${v.top}`), focus: `${a.tagName} ${(a.innerText || a.id || '').slice(0, 30)}`}; });
                const five = async (root) => { const r = [await view()], j = root.getByRole('button', {name: 'Jump to next error', exact: true}); for (let i = 0; i < 5; i++) { await j.click(); await sleep(900); r.push(await view()); } return r; };
                const cf = await L.openCreate(page, app), out = {}; await press(cf, 'jump-empty'); out.exposed = (await page.getByRole('dialog').last().getByRole('button', {name: /^Go to /}).allInnerTexts()).map((x) => flat(x, 90)); out.goToHidden = await cf.evaluate((f) => [...f.querySelectorAll('button')].filter((b) => /^Go to/.test(b.innerText)).every((b) => !!b.closest('.-screenReader')));
                await loc(page, 'journal form: "Jump to next error"', cf.getByRole('button', {name: 'Jump to next error', exact: true})); out.allEmpty = await five(cf); await snap(page, 'jump-five');
                await L.fill(page, cf, {name: 'T', acronym: 'T'}); out.titleTyped = await five(cf);
                const g = cf.getByRole('button', {name: /^Go to Path/}); await g.focus(); await page.keyboard.press('Enter'); await sleep(900); out.goToPath = await view(); await snap(page, 'go-to-path');
                await page.goto(app.url(`/index.php/${M.path}/en/management/settings/context`)); await idle(page); await sleep(900); const mf = page.locator('#masthead form, [id="masthead"] form').first();
                await mf.locator('input[name="name-en"]').fill(''); await mf.locator('input[name="acronym-en"]').fill(''); await mf.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1200); out.mastheadForm = {errors: (await L.readErrors(mf)), presses: await five(mf)}; await snap(page, 'jump-masthead'); return out;
            });
            await step('leave', async () => { // each way out with a title typed
                const out = {}, gone = async () => ({windowOpen: await page.getByRole('dialog', {name: new RegExp(`^Create ${N}$`)}).count(), formShown: await page.locator('[id^="context-urlPath-control"]:visible').count()});
                const ways = {closeCaretIn: async (cf) => { await cf.locator('[id="context-name-control-en"]').focus(); await L.closeX(page).click(); }, closeCaretOut: async (cf) => { await cf.locator('[id="context-name-control-en"]').blur(); await L.closeX(page).click(); }, escapeCaretIn: async (cf) => { await cf.locator('[id="context-name-control-en"]').focus(); await page.keyboard.press('Escape'); }, pressOutside: async () => { await page.mouse.click(60, 500); }};
                for (const [k, way] of Object.entries(ways)) {
                    const cf = await L.openCreate(page, app); await cf.locator('[id="context-name-control-en"]').fill('Unsaved'); await cf.locator('[id="context-urlPath-control"]').fill(`${t}uu`); await cf.locator('[id="context-name-control-en"]').focus();
                    const t0 = Date.now(); await way(cf); await sleep(1500); const s = await snap(page, `leave-${k}`); out[k] = {...await gone(), notices: s.notices, ...ev.since(t0)};
                    if (out[k].formShown) out[k].kept = await page.locator('[id="context-name-control-en"]').inputValue(); else { const cf2 = await L.pressCreate(page); out[k].reopened = [await cf2.locator('[id="context-name-control-en"]').inputValue(), await cf2.locator('[id="context-urlPath-control"]').inputValue()]; await snap(page, `leave-${k}-reopened`); }
                }
                for (const [k, go] of [['back', () => page.goBack()], ['reload', () => page.reload()], ['address', () => page.goto(app.url('/index.php/index/en/admin/settings'))]]) {
                    await page.goto(app.url('/index.php/index/en/admin')); await idle(page); await page.locator('main').getByRole('link', {name: `Hosted ${PLURAL[app.name]}`, exact: true}).click(); await page.waitForURL(/admin\/contexts/); await L.settleList(page);
                    const cf = await L.pressCreate(page); await L.fill(page, cf, {name: 'Unsaved'}); const t0 = Date.now(); await go(); await idle(page).catch(() => {}); await sleep(800); await snap(page, `leave-${k}`); out[k] = {url: strip(page.url()), ...ev.since(t0)};
                }
                return out;
            });
            await step('stored', () => ({before, after: count(), mine: sql(app, `select path from ${table} where path like '${t}%'`).split('\n')}));
        },
        // ============================================================================================ create
        async create() {
            await context('c'); await context('w'); const S = ctxRow(`${t}c`), W = ctxRow(`${t}w`), A = await open('admin'), {page, ev} = A, roles = {};
            const J = {
                A: {path: `${t}a`, name: `U59 K1 A ${t}`, nameFr: `U59 K1 A français ${t}`, acronym: 'K1A', contactName: 'Ada Principal', contactEmail: `${t}ada@mail.test`, country: 'Iceland', description: 'Description of A.', langs: ['en', 'fr_CA'], primary: 'en'},
                B: {path: `${t}B_c-1`, name: `U59 K1 B ${t}`, acronym: 'K1B', contactName: 'Bo Principal', contactEmail: `${t}bo@mail.test`, country: 'Canada', description: 'Description of B.', langs: ['en'], primary: 'en', enabled: true},
                C: {path: `${t}c32`.padEnd(32, 'z'), name: `U59 K1 C ${t}`, nameFr: `U59 K1 C français ${t}`, acronym: 'K1C', acronymFr: 'K1CF', contactName: 'Cy Principal', contactEmail: `${t}cy@mail.test`, country: 'France', langs: ['en', 'fr_CA'], primary: 'fr_CA'},
            };
            const users = async (p, name) => { await page.goto(app.url(`/index.php/${p}/en/management/settings/access`)); await idle(page); const tb = page.getByRole('table', {name: /Current Users/}); await tb.locator('tbody tr').first().waitFor({timeout: T}); await sleep(500); await snap(page, name); return tb.evaluate((x) => [[...x.querySelectorAll('thead th')], ...[...x.querySelectorAll('tbody tr')].map((r) => [...r.querySelectorAll('td')])].map((r) => r.map((c) => c.innerText.replace(/\s+/g, ' ').trim()).join(' | '))); };
            const home = async (name) => { const V = await open(null); await V.page.goto(app.url('/index.php/index/en')); await idle(V.page); await snap(V.page, name); const r = (await V.page.locator('.page_index_site li').evaluateAll((ls) => ls.filter((x) => x.querySelector('h3')).map((x) => x.innerText.replace(/\s+/g, ' ').trim()))).filter((x) => x.includes(t)); return {V, r}; };
            for (const [k, v] of Object.entries(J)) await step(`new${k}`, async () => {
                const cf = await L.openCreate(page, app); await L.fill(page, cf, v); const out = {save: await L.pressSave(page, cf, ev, snap, `${k}-saved`)};
                await L.formReady(page).catch(() => {}); await sleep(600); await snap(page, `${k}-landing`); v.row = ctxRow(v.path); out.row = v.row; out.maxSeq = Number(sql(app, `select max(seq) from ${table}`));
                out.landing = {url: strip(page.url()), h1: flat(await page.locator('main h1').first().innerText().catch(() => null), 60), sideTab: flat(await page.locator('main [role="tab"][aria-selected="true"]').allInnerTexts().then((x) => x.join(' / ')), 120), fields: (await L.readForm(L.formOf(page))).fields.filter((f) => f.shown).map((f) => `${f.label}: ${f.value !== undefined ? f.value : f.options.join(', ')}`)};
                await L.landList(page, app); const l = await L.readList(page); out.lastRow = l.rows[l.rows.length - 1]; await snap(page, `${k}-list`);
                out.users = await users(v.path, `${k}-users`); roles[k] = out.users.slice(1); out.languages = setting(v.row.id, ['supportedLocales', 'supportedFormLocales', 'supportedSubmissionLocales']);
                return out;
            });
            await step('edits', async () => { const out = {}; for (const k of ['A', 'C']) { const cf = await L.openEdit(page, app, J[k].row.id); await snap(page, `${k}-edit`); const f = await L.readForm(cf); out[k] = {shown: f.fields.filter((x) => x.shown).map((x) => x.label), buttons: f.localeButtons}; } return out; });
            await step('names', async () => { const out = {}; for (const lg of ['en', 'fr_CA']) { await L.landList(page, app, lg); out[lg] = (await L.readList(page)).rows.filter((r) => Object.values(J).some((v) => v.row && String(v.row.id) === r.id)).map((r) => r.cells.join(' | ')); await snap(page, `names-${lg}`); } return out; });
            await step('starts', async () => { // what A starts with
                const out = {}, p = J.A.path; await page.goto(app.url(`/index.php/${p}/en/management/settings/context`)); await idle(page); await sleep(800); await snap(page, 'A-masthead');
                out.tabs = (await page.locator('main [role="tab"]').allInnerTexts()).map((x) => flat(x, 40)); out.summary = await page.evaluate(() => (window.tinymce ? window.tinymce.get() : []).filter((e) => /description/.test(e.id)).map((e) => e.getContent()));
                await page.locator('#contact-button').first().click(); await sleep(900); await snap(page, 'A-contact'); out.contact = await page.locator('main input:visible').evaluateAll((is) => is.filter((i) => /contact|support/.test(i.name)).map((i) => `${i.name}=${i.value}`));
                await page.getByRole('tab', {name: OMP ? 'Series' : 'Sections', exact: true}).first().click(); await idle(page); await sleep(1200); await snap(page, 'A-sections'); out.sections = flat(await page.locator('main [role="tabpanel"]:visible').last().innerText(), 300);
                await page.goto(app.url(`/index.php/${p}/en/management/settings/website#setup`)); await idle(page); await page.locator('#setup-button').first().click(); await sleep(700); await snap(page, 'A-website-setup'); out.setupTabs = (await page.locator('main [role="tab"]:visible').allInnerTexts()).map((x) => flat(x, 40));
                await page.locator('#languages-button').filter({visible: true}).first().click(); await page.locator('#languageGridContainer tr.gridRow').first().waitFor({timeout: T}); await idle(page); await snap(page, 'A-languages'); out.languages = await page.locator('#languageGridContainer tr.gridRow').evaluateAll((rs) => rs.map((r) => `${r.id.replace(/^.*-row-/, '')}: ${[...r.querySelectorAll('input')].map((b) => `${(b.id.match(/-(contextPrimary|uiLocale|formLocale|submissionLocale)/) || [])[1]}${b.checked ? 'X' : '-'}`).join(' ')}`));
                for (const w of ['readers', 'authors']) { const r = await page.goto(app.url(`/index.php/${p}/en/information/${w}`)); await idle(page).catch(() => {}); await snap(page, `A-for-${w}`); out[w] = {status: r.status(), links: await page.locator('.page_information a').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute('href')))]), text: flat(await page.locator('body').innerText(), 200)}; }
                return out;
            });
            await step('joins', async () => { // switcher, "Bulk Emails" list, the site's home page; then A enabled on "Edit"
                const out = {}; await L.landList(page, app); const sw = page.locator('header .app__contexts').first(); await sw.locator('button').first().click(); await sleep(600); await snap(page, 'switcher'); out.switcher = (await sw.locator('a').allInnerTexts()).map((x) => flat(x, 120)).filter((x) => x.includes(t));
                await page.goto(app.url('/index.php/index/en/admin/settings#setup/bulkEmails')); await idle(page); const be = page.locator('input[name="enableBulkEmails"]').first(); if (!(await be.isVisible())) await page.locator('#bulkEmails-button').first().click(); await be.waitFor({timeout: T}); await snap(page, 'bulk'); out.bulk = (await page.locator('input[name="enableBulkEmails"]').evaluateAll((is) => is.map((i) => i.closest('label').innerText.trim()))).filter((x) => x.includes(t));
                let h = await home('home-before'); out.homeBefore = h.r; await h.V.page.goto(app.url(`/index.php/${J.A.path}`)); await idle(h.V.page); await snap(h.V.page, 'A-visitor'); out.visitorAtA = strip(h.V.page.url()); await h.V.done();
                const cf = await L.openEdit(page, app, J.A.row.id); await L.box(cf, 'enabled', 'true').check(); out.enable = await L.pressSave(page, cf, ev, snap, 'A-enabled'); h = await home('home-after'); out.homeAfter = h.r; await h.V.done(); return out;
            });
            const noCountry = async (openIt, k) => { // A1: untouched, then "Enable…" alone in a fresh form
                const out = {}; let cf = await openIt(); await snap(page, `${k}-open`); out.country = await cf.locator('select[name="country"]').evaluate((s) => s.selectedIndex); out.label = (await L.readForm(cf)).fields.filter((f) => /^Country/.test(f.label)).map((f) => f.label); out.untouched = await L.pressSave(page, cf, ev, snap, `${k}-untouched`);
                cf = await openIt(); await L.box(cf, 'enabled', 'true').uncheck(); out.enableAlone = await L.pressSave(page, cf, ev, snap, `${k}-enable-alone`); return out;
            };
            await step('a1Edit', async () => ({...await noCountry(() => L.openEdit(page, app, S.id), 'a1-edit'), stored: ctxRow(`${t}c`).enabled}));
            await step('a1Wizard', async () => ({...await noCountry(() => L.openWizard(page, app, W.id), 'a1-wizard'), stored: ctxRow(`${t}w`).enabled}));
            const zeros = async (openIt, k) => { const out = {}, cf = await openIt(); if (!(await cf.locator('select[name="country"]').inputValue())) await L.pickCountry(cf); for (const v of ['0', '00', '000', '']) { await L.setText(cf, 'urlPath-control', v); const r = await L.pressSave(page, cf, ev, snap, `${k}-path-${v || 'empty'}`); out[v || 'empty'] = {sent: r.sent, status: r.status, errors: r.errors, notices: r.notices}; } return out; };
            await step('zerosEdit', async () => ({...await zeros(() => L.openEdit(page, app, S.id), 'zeros-edit'), stored: !!ctxRow(`${t}c`)}));
            await step('zerosWizard', async () => ({...await zeros(() => L.openWizard(page, app, W.id), 'zeros-wizard'), stored: !!ctxRow(`${t}w`)}));
            F.rolesHeld = {...roles, database: Object.values(J).filter((v) => v.row).map((v) => `${v.path}: ${sql(app, `select string_agg(name_locale_key || '/' || role_id || '/start ' || coalesce(uug.date_start::text, 'null'), ', ') from (select ug.user_group_id, ug.role_id, (select setting_value from user_group_settings s where s.user_group_id = ug.user_group_id and s.setting_name = 'nameLocaleKey' limit 1) name_locale_key from user_groups ug where context_id = ${v.row.id}) g join user_user_groups uug using (user_group_id)`)}`)};
            record(`facts-${PART}`, F);
        },
        // ============================================================================================ noname
        async noname() { // French the primary language, the name typed in English alone, as the window asks for it: who shows what
            const A = await open('admin'), {page, ev} = A, p = `${t}z`, who = (x) => x.map((y) => flat(y, 120));
            await step('made', async () => { const cf = await L.openCreate(page, app); await L.fill(page, cf, {path: p, name: `U59 K1 Z ${t}`, acronym: 'K1Z', contactName: 'Zoe Principal', contactEmail: `${t}zoe@mail.test`, country: 'France', langs: ['en', 'fr_CA'], primary: 'fr_CA', enabled: true}); const save = await L.pressSave(page, cf, ev, snap, 'saved'); const r = ctxRow(p); return {save: {status: save.status, url: save.url}, row: r, stored: setting(r.id, ['name', 'acronym', 'supportedFormLocales'])}; });
            const id = ctxRow(p).id, control = ctxRow(PK);
            await step('list', async () => { const out = {}; for (const lg of ['en', 'fr_CA']) { await L.landList(page, app, lg); out[lg] = (await L.readList(page)).rows.filter((r) => r.id === String(id)).map((r) => r.cells.join(' | ')); await snap(page, `list-${lg}`); } return out; });
            await step('switcher', async () => { await L.landList(page, app); const sw = page.locator('header .app__contexts').first(); await sw.locator('button').first().click(); await sleep(600); await snap(page, 'switcher'); const all = await sw.locator('a').evaluateAll((as) => as.map((a) => ({text: a.innerText.trim(), href: a.getAttribute('href')}))); return {n: all.length, mine: all.filter((a) => a.href.includes(p)), control: all.filter((a) => a.href.includes(PK))}; });
            await step('bulk', async () => { await page.goto(app.url('/index.php/index/en/admin/settings#setup/bulkEmails')); await idle(page); const be = page.locator('input[name="enableBulkEmails"]').first(); if (!(await be.isVisible())) await page.locator('#bulkEmails-button').first().click(); await be.waitFor({timeout: T}); const all = await page.locator('input[name="enableBulkEmails"]').evaluateAll((is) => is.map((i) => ({value: i.value, text: i.closest('label').innerText.trim()}))); await page.locator(`input[name="enableBulkEmails"][value="${id}"]`).scrollIntoViewIfNeeded().catch(() => {}); await snap(page, 'bulk'); return {n: all.length, mine: all.filter((a) => a.value === String(id)), control: all.filter((a) => a.value === String(control.id))}; });
            await step('visitor', async () => { const V = await open(null), out = {}; for (const lg of ['en', 'fr_CA']) { await V.page.goto(app.url(`/index.php/index/${lg}`)); await idle(V.page); await snap(V.page, `home-${lg}`); out[lg] = who(await V.page.locator(`.page_index_site li:has(a[href*="/${p}"])`).allInnerTexts()); await V.page.goto(app.url(`/index.php/${p}/${lg}`)); await idle(V.page); await snap(V.page, `journal-${lg}`); out[`journal-${lg}`] = {title: await V.page.title(), header: flat(await V.page.locator('header .pkp_site_name').first().innerText().catch(() => null), 100)}; } await V.done(); return out; });
            await step('own', async () => { await page.goto(app.url(`/index.php/${p}/en/management/settings/context`)); await idle(page); await sleep(800); await snap(page, 'masthead'); return {labels: await page.locator('main .pkpFormFieldLabel').evaluateAll((ls) => ls.filter((x) => x.getClientRects().length).map((x) => x.innerText.replace(/\s+/g, ' ').trim())), name: await page.locator('main [id^="masthead-name-control"]').evaluateAll((is) => is.map((i) => `${i.id.replace(/.*control-/, '')}${i.getClientRects().length ? '' : ' (hidden)'}=${i.value}`)), header: flat(await page.locator('header .app__contextTitle').first().innerText().catch(() => null), 120)}; });
        },
        // ============================================================================================ longpath
        async longpath() { // a 33-character path on "Edit" and the wizard, then a 32-character one (the control)
            await context('p', {country: 'IS'}); const id = ctxRow(`${t}p`).id, A = await open('admin'), {page, ev} = A, now = () => sql(app, `select path from ${table} where ${ID} = ${id}`);
            for (const [k, openIt] of [['edit', () => L.openEdit(page, app, id)], ['wizard', () => L.openWizard(page, app, id)]]) await step(k, async () => {
                const out = {}, cf = await openIt();
                for (const n of [33, 32]) { const v = `${t}${k}`.padEnd(n, 'x'); await L.setText(cf, 'urlPath-control', v); const r = await L.pressSave(page, cf, ev, snap, `${k}-${n}`); out[n] = {typed: v.length, status: r.status, errors: r.errors, notices: r.notices, save: r.save, storedNow: now() === v}; }
                return out;
            });
        },
        // ============================================================================================ api
        async api() {
            await context('p', {}, {users: [{username: `${t}au`, roles: ['author']}]}); // an account that is an author elsewhere
            const A = await open('admin'), {page, ev} = A, log = serverLog(app);
            const body = (p) => ({urlPath: `${t}${p}`, name: {en: `U59 K1 ${p} ${t}`}, acronym: {en: 'AP'}, contactName: 'Api Contact', contactEmail: `${t}api@mail.test`, country: 'IS', supportedLocales: ['en', 'fr_CA'], primaryLocale: 'en', enabled: true});
            const add = async (k, b) => {
                const before = count(), from = log.mark();
                const r = await page.evaluate(async ({url, b_}) => { const x = await fetch(url, {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json', 'X-Csrf-Token': window.pkp.currentUser.csrfToken}, body: JSON.stringify(b_)}); return {status: x.status, text: await x.text()}; }, {url: app.url('/index.php/index/api/v1/contexts'), b_: b});
                let j = null; try { j = JSON.parse(r.text); } catch { /* not JSON */ }
                const out = {left: Object.keys(body('x')).filter((x) => !(x in b)), status: r.status, answer: r.status >= 500 ? `database error text: ${/SQLSTATE/.test(r.text)}, null path: ${/null value in column/.test(r.text)}` : r.status >= 400 ? j : {id: j.id, urlPath: j.urlPath, name: j.name, acronym: j.acronym, contactName: j.contactName, contactEmail: j.contactEmail, primaryLocale: j.primaryLocale, supportedLocales: j.supportedLocales, country: j.country}, added: count() - before, log: r.status >= 500 ? log.since(from, {only: '/index/api/'}).length : undefined};
                F[`add-${k}`] = out; record(`facts-${PART}`, F); return j && j.id ? {id: j.id, path: j.urlPath} : null;
            };
            const without = (p, ...keys) => { const b = body(p); for (const k of keys) delete b[k]; return b; }, made = {};
            await L.landList(page, app); await snap(page, 'list-before');
            await step('adds', async () => {
                made.full = await add('full', body('full'));
                for (const [k, v] of Object.entries({urlPath: '', name: {en: ''}, acronym: {en: ''}, contactName: '', contactEmail: '', country: '', supportedLocales: [], primaryLocale: ''})) made[`empty-${k}`] = await add(`empty-${k}`, {...body(`em${k.slice(0, 5)}`), [k]: v});
                await add('noPath', without('x', 'urlPath')); await add('pathKey', {...without('x', 'urlPath'), path: `${t}px`}); F.pathKeyStored = !!ctxRow(`${t}px`);
                made.noName = await add('noName', without('nn', 'name')); made.noContact = await add('noContact', without('nc', 'contactName', 'contactEmail')); made.noInitials = await add('noInitials', without('ni', 'acronym')); made.noLanguages = await add('noLanguages', without('nl', 'supportedLocales', 'primaryLocale')); made.noCountry = await add('noCountry', without('co', 'country'));
                made.frenchName = await add('frenchName', {...body('fr'), name: {fr_CA: `U59 K1 seulement français ${t}`}, primaryLocale: 'fr_CA'});
            });
            await step('rows', async () => { const out = {}; for (const lg of ['en', 'fr_CA']) { await L.landList(page, app, lg); await snap(page, `list-after-${lg}`); out[lg] = (await L.readList(page)).rows.filter((r) => Object.values(made).some((m) => m && String(m.id) === r.id)).map((r) => r.cells.join(' | ')); } return out; });
            await step('unnamed', async () => { // "Remove"'s question, the wizard, and the name typed on "Edit"
                const out = {}; await L.landList(page, app); const r = await L.openRow(page, made.noName.id); await r.ctl.getByRole('link', {name: 'Remove', exact: true}).click(); const d = page.getByRole('dialog').last(); await d.getByRole('button', {name: 'Cancel', exact: true}).waitFor({timeout: T}); await snap(page, 'unnamed-remove'); out.question = flat(await d.innerText(), 250); await d.getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(900);
                await L.openWizard(page, app, made.noName.id); await snap(page, 'unnamed-wizard'); out.wizard = strip(page.url());
                const cf = await L.openEdit(page, app, made.noName.id); await L.setText(cf, 'name-control-en', `U59 K1 named ${t}`); out.save = await L.pressSave(page, cf, ev, snap, 'unnamed-edit-saved'); await L.landList(page, app); await snap(page, 'named'); out.row = (await L.readList(page)).rows.filter((x) => x.id === String(made.noName.id)).map((x) => x.cells.join(' | ')); return out;
            });
            const submit = async (p, n) => { // the author's wizard from "Make a Submission" to "Submit"
                const l = await open(`${t}au`), pg = l.page, dir = path.join(app.suiteDir, 'pages'), since = new Date(Date.now() - 1000), title = `U59 K1 ${n} ${t}`, answers = [], from = log.mark(); let id = null, stop = null;
                pg.on('response', (r) => { if (/\/submissions\/\d+\/submit/.test(r.url())) answers.push(`${r.status()} ${/_validateOnly/.test(r.request().postData() || '') ? 'check' : 'submit'}`); });
                try {
                    await pg.goto(app.url(`/index.php/${p}/en/submission`)); await idle(pg); await snap(pg, `${n}-start`); const en = pg.getByRole('radio', {name: 'English', exact: true}), language = (await en.count()) ? 'English' : null;
                    if (OJS) {
                        const O = require(path.join(dir, 'SubmissionWizardPage.js')), s = new O.StartSubmissionPage(pg, p); await s.fillTitle(title); if (language) await en.first().check(); for (const b of [s.checklistBox(), s.privacyBox()]) if (await b.count()) await b.check(); await s.begin(); await idle(pg);
                        id = Number(new URL(pg.url()).searchParams.get('id')); const w = new O.SubmissionWizardPage(pg, p); await w.expectLoaded(); if (await pg.locator('#titleAbstract-abstract-control-en_ifr').count()) await w.fillRichText('titleAbstract-abstract-control-en', 'An abstract.'); await w.continueTo('Upload Files'); await w.uploadFile(); await w.continueTo('Contributors'); await w.continueTo('For the Editors'); await w.continueToReview(id); await snap(pg, `${n}-review`); await w.submitAndConfirm();
                    } else { const W = require(path.join(dir, 'SubmissionWizardPages.js')); await W.beginSubmission(pg, {title, language}); id = Number(new URL(pg.url()).searchParams.get('id')); const ab = '#titleAbstract-abstract-control-en_ifr'; if (await pg.locator(ab).count()) { const {waitForEditorReady} = require(path.join(L.ROOT, 'shared/playwright/support/richtext.js')); await waitForEditorReady(pg, 'titleAbstract-abstract-control-en'); await pg.frameLocator(ab).locator('body').fill('An abstract.'); } if (OMP) await W.completeAndSubmitDraft(pg, 'k1.txt'); else await W.completeAndSubmitDraft(pg, {galley: true, message: /Are you sure you want to submit/}); }
                } catch (e) { stop = flat(e.message, 300); }
                await idle(pg).catch(() => {}); await sleep(2500); await snap(pg, `${n}-after-submit`);
                const out = {id, stop, answers, url: strip(pg.url()), step: flat(await pg.locator('.pkpSteps__step__label--current').first().innerText({timeout: 2000}).catch(() => null), 60), complete: await pg.getByRole('heading', {name: 'Submission complete'}).count(), main: flat(await pg.locator('main').first().innerText().catch(() => null), 350), database: id ? sql(app, `select submission_progress, date_submitted is not null from submissions where submission_id = ${id}`) : null, log: log.since(from, {only: `/${p}/`}).map((x) => flat(x, 200)).slice(0, 4)};
                out.mails = {author: await mailsFor(since, `${t}au@mail.test`), administrator: (await mailsFor(since, 'admin@mail.test')).filter((x) => x.includes(title))}; await l.done(); return out;
            };
            const mailsFor = async (since, to) => { const r = await fetch(`${fleet.mail.url}/api/v1/search?limit=50&query=${encodeURIComponent(`to:"${to}"`)}`).then((x) => x.json()); return (r.messages || []).filter((m) => new Date(m.Created) >= since).map((m) => m.Subject); };
            await step('submitControl', () => submit(made.full.path, 'full'));
            await step('submitNoContact', () => submit(made.noContact.path, 'nocontact'));
            await step('contactSet', async () => { // the manager's way out, on Settings › "Contact"
                await page.goto(app.url(`/index.php/${made.noContact.path}/en/management/settings/context`)); await idle(page); await page.locator('#contact-button').first().click(); await sleep(900); await snap(page, 'contact-empty'); const f = page.locator('[id="contact"] form').first();
                const out = {before: await f.locator('input[name^="contact"], input[name^="support"]').evaluateAll((is) => is.map((i) => `${i.name}=${i.value}`))}; for (const [n, v] of [['contactName', 'Nia Now'], ['contactEmail', `${t}nia@mail.test`], ['supportName', 'Sol Support'], ['supportEmail', `${t}sol@mail.test`]]) await f.locator(`input[name="${n}"]`).fill(v);
                const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); out.status = (await w).status(); await idle(page); await snap(page, 'contact-saved'); out.stored = setting(made.noContact.id, ['contactName', 'contactEmail']); return out;
            });
            await step('submitContactSet', () => submit(made.noContact.path, 'contactset'));
        },
        // ============================================================================================ own
        async own() {
            const own = await ownServer(fleet); await lock.give(); lock.turn = async () => {}; app = own.app;
            try {
                sql(app, 'delete from jobs'); const A = await open('admin'), {page, ev} = A;
                await step('many', async () => {
                    sql(app, `insert into ${table} (path, seq, primary_locale, enabled) select 'many' || i, 1000 + i, 'en', 0 from generate_series(1, 60) i`); sql(app, `insert into ${settings} (${ID}, locale, setting_name, setting_value) select ${ID}, 'en', 'name', 'Many ' || path from ${table} where path like 'many%'`);
                    await L.landList(page, app); const l = await L.readList(page); await snap(page, 'many'); return {rows: l.rows.length, stored: count(), paging: l.paging, actions: l.actions, last: l.rows[l.rows.length - 1].cells, tail: flat(await page.locator('#contextGridContainer').innerText(), 20000).slice(-120)};
                });
                await step('one', async () => { sql(app, `delete from ${table} where path <> '${PK}'`); await L.landList(page, app); const l = await L.readList(page); await snap(page, 'one'); return {rows: l.rows.length, actions: l.actions}; });
                const site = async () => { await page.goto(app.url('/index.php/index/en/admin/settings')); await idle(page); await page.locator('#setup-button').first().click(); await page.locator('#languages-button').filter({visible: true}).first().click(); await page.locator('#languageGridContainer tr.gridRow').first().waitFor({timeout: T}); await idle(page); await sleep(500); };
                const grid = () => page.locator('#languageGridContainer tr.gridRow').evaluateAll((rs) => rs.map((r) => `${r.id.replace(/^.*-row-/, '')}: ${[...r.querySelectorAll('input')].map((b) => `${(b.id.match(/-(enable|sitePrimary)/) || [])[1]}${b.checked ? 'X' : '-'}`).join(' ')}`));
                const tick = async (id) => { const w = page.waitForResponse((r) => r.request().method() === 'POST' && /language-grid/.test(r.url()), {timeout: 120_000}); await page.locator(`#languageGridContainer input[id^="select-cell-${id}"]`).first().click(); const ok = page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}); if (await ok.waitFor({timeout: 5000}).then(() => true).catch(() => false)) await ok.click(); const r = await w; await idle(page); await sleep(1200); return r.status(); };
                const make = async (p, more, name) => { const cf = await L.openCreate(page, app); await snap(page, `${name}-form`); const form = await L.readForm(cf), t0 = Date.now(); await L.fill(page, cf, {name: `U59 K1 ${p}`, acronym: 'OW', contactName: 'Own Er', contactEmail: 'own@mail.test', country: 'Chile', path: p, ...more}); const filling = ev.since(t0).errs; const save = await L.pressSave(page, cf, ev, snap, `${name}-saved`); return {labels: form.fields.filter((f) => f.shown).map((f) => f.label), options: form.fields.flatMap((f) => f.options || []), buttons: form.localeButtons, scriptErrorsWhileFilling: filling.length, scriptError: filling[0], save, row: ctxRow(p), languages: ctxRow(p) ? setting(ctxRow(p).id, ['supportedLocales', 'supportedFormLocales', 'supportedSubmissionLocales']) : null}; };
                await step('oneLanguage', async () => { await site(); const out = {before: await grid(), disable: await tick('fr_CA-enable')}; await site(); out.after = await grid(); await snap(page, 'site-languages-one'); out.made = await make('onelang', {}, 'onelang'); await L.landList(page, app); out.actionsWithTwo = (await L.readList(page)).actions; await snap(page, 'two-journals'); return out; });
                await step('orderThenCreate', async () => { // a new journal stands last after the order was changed too
                    const {HostedJournalsPage} = require(path.join(L.ROOT, 'lines/stable-3_5_0/shared/playwright/pages/HostedJournalsPages.js')), h = new HostedJournalsPage(page, {hosted: `Hosted ${PLURAL[app.name]}`, table: PLURAL[app.name], create: `Create ${N}`});
                    await L.landList(page, app); await h.startOrdering(); await h.drag('onelang', PK); await h.done(); await L.landList(page, app); const out = {ordered: await h.paths()}; const m = await make('afterorder', {}, 'afterorder'); out.status = m.save.status; await L.landList(page, app); out.after = await h.paths(); await snap(page, 'after-order'); return out;
                });
                await step('threeLanguages', async () => { sql(app, `update site set supported_locales = '["en","fr_CA","de"]', installed_locales = '["en","fr_CA","de"]'`); await site(); const out = {grid: await grid()}; const cf = await L.openCreate(page, app); await snap(page, 'three-form'); const f = await L.readForm(cf); out.options = f.fields.filter((x) => x.options.length).map((x) => `${x.label}: ${x.options.join(', ')}`); out.buttons = f.localeButtons; return out; });
                await step('frenchSite', async () => { // the site's primary language French: whose value "required" means then
                    await site(); const out = {press: await tick('fr_CA-sitePrimary')}; await site(); out.grid = await grid(); const cf = await L.openCreate(page, app); await snap(page, 'french-site-form'); const f = await L.readForm(cf); out.shown = f.fields.filter((x) => x.shown).map((x) => x.label); out.buttons = f.localeButtons; out.empty = await L.pressSave(page, cf, ev, snap, 'french-site-empty');
                    const en = cf.locator('[id="context-name-control-en"]'); if (!(await en.isVisible())) await L.showLanguage(cf, 'English', 'en'); await L.fill(page, cf, {name: 'English only', acronym: 'EO', contactName: 'F', contactEmail: 'f@mail.test', country: 'Chile', path: 'frsite', langs: ['en', 'fr_CA'], primary: 'en'}); out.englishOnly = {...await L.readErrors(cf)}; await cf.locator('[id="context-name-control-fr_CA"]').fill('Titre'); await cf.locator('[id="context-acronym-control-fr_CA"]').fill('TI'); await sleep(400); out.withFrench = await L.pressSave(page, cf, ev, snap, 'french-site-saved'); return out;
                });
                await step('pathIndex', async () => { const cf = await L.openCreate(page, app); await L.fill(page, cf, {name: 'Index', acronym: 'IX', contactName: 'I', contactEmail: 'i@mail.test', country: 'Chile', path: 'index', langs: ['en'], primary: 'en', enabled: true}); const fr = cf.locator('[id="context-name-control-fr_CA"]'); await fr.fill('Index'); await cf.locator('[id="context-acronym-control-fr_CA"]').fill('IX'); const out = {save: await L.pressSave(page, cf, ev, snap, 'index-saved'), row: ctxRow('index')}; await page.goto(app.url('/index.php/index/en')); await idle(page); await snap(page, 'index-home'); out.opens = {url: strip(page.url()), heading: flat(await page.locator('.page_index_site h2').first().innerText().catch(() => null), 60)}; return out; });
            } finally { for (const b of browsers.splice(0)) await b.close().catch(() => {}); await own.close(); }
        },
    };
    if (!PARTS[PART]) throw new Error(`PART= one of ${Object.keys(PARTS).join(', ')}`);
    await lock.take();
    try { F.tag = t; await PARTS[PART](); } finally { for (const b of browsers) await b.close().catch(() => {}); await lock.give(); record(`facts-${PART}`, F); }
});
