// U60 on stable-3_5_0, claim check, chunk K1: Administration › "Site Settings" › "Site Setup" › "Settings": its fields, the
// Site Name and where it shows, the redirect, reviewer statistics, the minimum password length on every screen that takes a
// new password, leaked passwords, repeated attempts, the requests behind the tabs.
// Spec: lines/stable-3_5_0/docs/specs/U60-site-settings.md: Fields "Settings", Rules 6-12a and 22, Settings 1-6, register
// A1, A4, A8, A11, A12, OPS1, retired A14, open questions q5, q6, q7 and q4's last part, and the footnotes they cite.
// Records only; the reader judges.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U60-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 PART=<part> \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U60-stable-3_5_0/K1/k1.js      (then PROBE_RUN=s2)
//
// PART (one per run; each seeds its own scratch contexts, tag u60vk1, so parts go side by side through bin/par.sh):
//   settings  the fields in both languages; every side tab read for a password or attempts setting; the refusals with no
//             Site Name; leaving unsaved; the Site Name's places without one and with one; what the minimum's box takes
//   redirect  the list's names, languages and order; the redirect for visitors and for each level's sign-in; blank again;
//             a chosen journal taken off the site (three, one and none left); exactly one enabled and no redirect
//   stats     the figures in "Add Reviewer" over two journals, the box unticked and ticked {OJS OMP}; on OPS the box alone
//   minimum   every screen that takes a new password at 6 and at 8, a leaked password on each, 33; the older password
//   attempts  twenty wrong sign-ins and then the right one, at the site and at a journal; three resets for one address
//   api       the site's requests as every level; the formats; the empty required fields (A4) and the reset after them,
//             an API key; envelope: the same with a default envelope sender configured
// No bin/app-lock.sh in front: lib.js takes the app's shared lock for the seeding and the copy alone, and everything is
// driven on the kit's ownServer(), whose site record the script first puts in its installed state. Helpers: lib.js here and
// ../../U59-stable-3_5_0/K1/lib.js (the Hosted Journals list and form). No file of another run is read.
// Output: facts-<part>-<run>-<app>.json (a step that stopped holds "FAILED"), snapshots <part>-*.
const L = require('./lib.js');
const H = require('../../U59-stable-3_5_0/K1/lib.js');
const {kit, T, sleep, flat, strip, TITLE, REDIRECT, MIN, STATS, siteTab, readForm, options, save, siteRow, setMin, land, typeLogin, askReset, mailTo, reasons, twice} = L;
const {forEachApp, idle, loc, tag} = kit;
const fs = require('fs');


const PARTS = {
    // ─────────────────────────────────────────────────────────────────────────────────────────
    async settings(fleet) {
        const t = tag('u60vk1s');
        const {S, app, q, own} = await L.copyOf(fleet, async (api) => api.createContext({tag: t, context: {name: `Settings ${t}`}, users: [{username: `${t}rs`, roles: ['reader']}]}));
        const B = L.bench(app, 'settings'), {step, snap, open, visitor} = B;
        try {
            const {page, ev} = await open('admin');
            await step('fields', async () => {
                const p = await siteTab(page, app); await snap(page, 'fresh');
                await loc(page, 'Site Setup › Settings: "Site Name"', p.locator(TITLE)); await loc(page, 'Site Setup › Settings: "Journal redirect"', p.locator(REDIRECT));
                await loc(page, 'Site Setup › Settings: "Minimum password length (characters)"', p.locator(MIN)); await loc(page, 'Site Setup › Settings: "Disable aggregated reviewer statistics"', p.locator(STATS));
                return {db: siteRow(q), ...(await readForm(p))};
            });
            await step('sideTabs', async () => {
                await page.goto('about:blank'); await page.goto(app.url('/index.php/index/en/admin/settings')); await idle(page);
                const out = {top: (await page.locator('[role="tab"]:visible').allInnerTexts()).map((x) => flat(x))};
                out.sides = {};
                for (const id of await page.locator('[role="tabpanel"]#setup [role="tab"]').evaluateAll((els) => els.map((e) => e.id))) {
                    await page.locator(`[id="${id}"]`).click(); await idle(page); await sleep(400);
                    const s = await snap(page, `side-${id}`);
                    const text = await page.locator(`[role="tabpanel"]#${id.replace(/-button$/, '')}`).first().innerText().catch(() => '');
                    out.sides[id] = {n: text.length, hits: (`${text}`.match(/[^\n]*(password|compromis|leak|attempt|rate limit|lockout|lock out|secur)[^\n]*/gi) || []).map((x) => flat(x, 160)), notices: s.notices};
                }
                return out;
            });
            await step('emptyName', async () => {
                const p = await siteTab(page, app);
                await p.locator(REDIRECT).selectOption({label: `Settings ${t}`}); await p.locator(MIN).fill('9'); await p.locator(STATS).check();
                const r = await save(page, ev, p); const s = await snap(page, 'empty-refused');
                const after = {boxes: (await readForm(p)).fields.map((f) => [f.label, f.value]), db: siteRow(q), notices: s.notices, dialogs: ev.dialogs.splice(0)};
                const p2 = await siteTab(page, app);
                return {r, after, reload: (await readForm(p2)).fields.map((f) => [f.label, f.value]), leaveDialogs: ev.dialogs.splice(0)};
            });
            await step('frenchOnly', async () => {
                const p = await siteTab(page, app); await p.getByRole('button', {name: 'French', exact: true}).click(); await sleep(400);
                await p.locator('[id="siteConfig-title-control-fr_CA"]').fill('Le site K1');
                const r = await save(page, ev, p); await snap(page, 'french-only'); return {r, db: siteRow(q)};
            });
            await step('unsaved', async () => {
                const out = {}; ev.dialogs.splice(0);
                let p = await siteTab(page, app); await p.locator(TITLE).fill('K1 unsaved');
                await page.locator('#info-button').first().click(); await sleep(700); out.side = {dialogs: ev.dialogs.splice(0)};
                await page.locator('#settings-button').first().click(); await sleep(400); out.sideBack = await p.locator(TITLE).inputValue();
                await page.locator('#appearance-button').first().click(); await sleep(700); out.top = {dialogs: ev.dialogs.splice(0)};
                await page.locator('#setup-button').first().click(); await page.locator('#settings-button').first().click(); await sleep(400); out.topBack = await p.locator(TITLE).inputValue();
                for (const caret of ['in', 'out']) {
                    p = await siteTab(page, app); ev.dialogs.splice(0); await p.locator(TITLE).click(); await page.keyboard.type('K1 unsaved');
                    if (caret === 'out') await p.locator(TITLE).blur();
                    await page.goto(app.url('/index.php/index/en/admin')); await idle(page); out[`leave, caret ${caret}`] = {dialogs: ev.dialogs.splice(0), at: strip(page.url())};
                }
                p = await siteTab(page, app); out.onReturn = await p.locator(TITLE).inputValue(); return out;
            });
            // Rule 7: the places, read the same way without a name and with one
            const header = (p) => p.locator('.pkp_site_name').first().evaluate((el) => { const a = el.querySelector('a'), i = el.querySelector('img'); return {text: el.innerText.trim(), href: a && a.getAttribute('href').trim().replace(/^https?:\/\/[^/]+/, ''), img: i && {src: i.getAttribute('src').replace(/^https?:\/\/[^/]+/, ''), alt: i.alt}}; }, null, {timeout: 3000}).catch((e) => flat(e.message, 100));
            const places = async (k) => {
                const out = {};
                await visitor(null, async (p) => {
                    for (const [n, a] of Object.entries({home: '', login: '/login', register: '/user/register', reset: '/login/lostPassword', privacy: '/about/privacy', about: '/about/aboutThisPublishingSystem', denied: '/user/authorizationDenied?message=user.authorization.roleBasedAccessDenied', journal: null})) {
                        const s = await land(p, app, a === null ? `/index.php/${t}/en` : `/index.php/index/en${a}`, `${k}-${n}`, snap);
                        out[n] = {...s, hidden: await p.locator('h1.pkp_screen_reader').allInnerTexts(), header: await header(p)};
                    }
                    await p.goto(app.url('/index.php/index/en/login')); await p.locator('.pkp_site_name a').first().click(); await p.waitForLoadState('load'); await idle(p); out.headerPressed = {url: strip(p.url()), siteHome: await p.locator('.page_index_site').count()};
                    const xml = await (await p.request.get(app.url('/index.php/index/oai?verb=Identify'))).text(); out.oai = (xml.match(/<repositoryName>([\s\S]*?)<\/repositoryName>/) || xml.match(/<repositoryName\s*\/>/) || [null, '(none)'])[1];
                    const r = await askReset(p, app, `${t}rs@mail.test`); const m = await mailTo(app, `${t}rs@mail.test`, r.since); out.mail = m && {subject: m.subject, from: m.from, text: flat(m.text, 400)};
                });
                const bar = async (p) => ({title: await p.title(), head: await p.locator('.app__contextTitle').first().evaluate((e) => ({tag: e.tagName, text: e.innerText.trim(), href: (e.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')})).catch((e) => flat(e.message, 80))});
                for (const [n, a] of Object.entries({admin: 'index/en/admin', siteSettings: 'index/en/admin/settings', hosted: 'index/en/admin/contexts', profile: 'index/en/user/profile', journalSettings: `${t}/en/management/settings/context`})) { await page.goto('about:blank'); await page.goto(app.url(`/index.php/${a}`)); await idle(page); await snap(page, `${k}-bar-${n}`); out[`bar ${n}`] = {url: strip(page.url()), ...(await bar(page))}; }
                await page.goto(app.url('/index.php/index/en/admin')); await idle(page);
                const link = page.locator('a.app__contextTitle').first();
                if (await link.count()) { await link.click(); await page.waitForLoadState('load'); await idle(page); out.barPressed = {url: strip(page.url()), siteHome: await page.locator('.page_index_site').count()}; }
                return out;
            };
            await step('placesWithout', () => places('without'));
            await step('name', async () => {
                const NAME = "K1 Women's Arts & Letters"; const p = await siteTab(page, app); await p.locator(TITLE).fill(NAME);
                const r = await save(page, ev, p); const s = await snap(page, 'named');
                const same = {box: await p.locator(TITLE).inputValue(), bar: flat(await page.locator('.app__contextTitle').first().innerText()), title: await page.title(), notices: s.notices};
                const p2 = await siteTab(page, app); return {r, same, reload: {box: await p2.locator(TITLE).inputValue(), bar: flat(await page.locator('.app__contextTitle').first().innerText()), title: await page.title()}, db: siteRow(q)};
            });
            await step('placesWith', () => places('with'));
            await step('minimumBox', async () => {
                const out = {};
                for (const v of ['3', 'abc', '', '4.5', '-1', '0', '7x', ' 7 ', '4', '33', '32767', '32768', '8']) { const r = await setMin(page, ev, app, v); await snap(page, `min-${v.replace(/\W/g, '_') || 'empty'}`); const p = await siteTab(page, app); out[`"${v}"`] = {...r, db: siteRow(q).redirect_min, reload: await p.locator(MIN).inputValue()}; }
                return out;
            });
            await step('refusedWithOthers', async () => { // a name typed, a bad minimum: are the other fields stored?
                const p = await siteTab(page, app); await p.locator(TITLE).fill('K1 Second name'); await p.locator(REDIRECT).selectOption({label: `Settings ${t}`}); await p.locator(MIN).fill('3'); await p.locator(STATS).check();
                const r = await save(page, ev, p); return {r, db: siteRow(q)};
            });
            await step('emptiedAgain', async () => { const p = await siteTab(page, app); await p.locator(TITLE).fill(''); const r = await save(page, ev, p); return {r, db: siteRow(q)}; });
            await step('statsBox', async () => { const p = await siteTab(page, app); const was = await p.locator(STATS).isChecked(); await p.locator(STATS).check(); const r = await save(page, ev, p); const p2 = await siteTab(page, app); return {was, r, db: siteRow(q), reload: await p2.locator(STATS).isChecked()}; });
            await step('french', async () => { const p = await siteTab(page, app, 'settings', {loc: 'fr_CA'}); await snap(page, 'fr'); return readForm(p); });
        } finally { await B.closeAll(); own.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async redirect(fleet) {
        const t = tag('u60vk1r'), OPS = fleet.name === 'ops';
        const level = {mg: 'manager', se: 'sectionEditor', au: 'author', as: OPS ? 'editorialBoardMember' : 'copyeditor', ...(OPS ? {} : {ed: 'editor', rv: 'externalReviewer'}), rd: 'reader'};
        const {S, app, q, own} = await L.copyOf(fleet, async (api) => {
            const mk = async (k, name, extra = {}, users = []) => { const c = await api.createContext({tag: `${t}${k}`, context: {name, acronym: k.toUpperCase(), country: 'CA', contactName: 'K1 Contact', contactEmail: `${t}${k}@mail.test`, ...extra}, users}); return {k, path: c.path || `${t}${k}`, id: c.contextId}; };
            const fr = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};
            return {
                B: await mk('b', `Zulu ${t}`, {}, [{username: `${t}bb`, roles: ['reader']}]),
                A: await mk('a', `Arts & Women's Studies ${t}`, {}, Object.entries(level).map(([k, r]) => ({username: `${t}${k}`, roles: [r]}))),
                C: await mk('c', `Mike ${t}`),
                F: await mk('f', {fr_CA: `Nom seul ${t}`}, {...fr, primaryLocale: 'fr_CA', supportedFormLocales: ['fr_CA', 'en']}),
                E: await mk('e', {en: `English only ${t}`}, {...fr, primaryLocale: 'fr_CA', supportedFormLocales: ['fr_CA', 'en']}),
                D: await mk('d', {en: `Both ${t}`, fr_CA: `Les deux ${t}`}, fr),
                X: await mk('x', `Not public ${t}`, {enabled: false}),
            };
        });
        const {table, id: ID} = app.contextTables;
        const B = L.bench(app, 'redirect'), {step, snap, open, visitor} = B;
        try {
            q(`update ${table} set enabled = 0 where path not like '${t}%'`);
            const {page, ev} = await open('admin');
            const list = async (lc) => { const p = await siteTab(page, app, 'settings', {loc: lc}); await snap(page, `list-${lc}`); return {label: flat(await p.locator(`label[for="${REDIRECT.slice(1)}"]`).innerText()), options: (await options(p)).map((o) => `${o.v ? Object.values(S).find((c) => String(c.id) === o.v)?.k || o.v : '(blank)'}: ${o.t.replace(t, '…')}${o.sel ? ' [selected]' : ''}`)}; };
            const orders = async () => {
                const p = await siteTab(page, app); const opts = (await options(p)).filter((o) => o.v).map((o) => Object.values(S).find((c) => String(c.id) === o.v)?.k);
                const bulk = await siteTab(page, app, 'bulkEmails'); const names = (await bulk.locator('input[name="enableBulkEmails"]').evaluateAll((els) => els.map((e) => ({v: e.value, t: e.closest('label').innerText.trim()})))).map((x) => ({k: Object.values(S).find((c) => String(c.id) === x.v)?.k, t: x.t.replace(t, '…')})).filter((x) => x.k);
                await H.landList(page, app); const hosted = (await H.readList(page)).rows.map((r) => ({k: Object.values(S).find((c) => String(c.id) === r.id)?.k, name: r.cells[0]})).filter((r) => r.k);
                return {redirect: opts.join(''), hosted: hosted.map((r) => r.k).join(''), bulk: names.map((x) => x.k).join(''), seq: q(`select path from ${table} where path like '${t}%' order by seq`).split('\n').map((x) => x.slice(t.length)).join(''), stored: q(`select path from ${table} where enabled = 1`).split('\n').map((x) => x.slice(t.length)).join(''), bulkNames: names.map((x) => x.t), hostedNames: hosted.map((x) => x.name.replace(t, '…'))};
            };
            await step('listEnglish', () => list('en'));
            await step('listFrench', async () => { const r = await list('fr_CA'); await page.goto(app.url('/index.php/index/en/admin')); return r; });
            await step('orderAsMade', orders);
            await step('orderChanged', async () => { // Hosted Journals › "Order": C dragged above B
                await H.landList(page, app); await page.getByRole('link', {name: 'Order', exact: true}).first().click(); await sleep(700);
                const src = H.gridRow(page, S.C.id), dst = H.gridRow(page, S.B.id); await dst.scrollIntoViewIfNeeded();
                const a = await src.boundingBox(), b = await dst.boundingBox();
                await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down(); await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2 - 5, {steps: 3}); await page.mouse.move(b.x + b.width / 2, b.y + 3, {steps: 20}); await sleep(300); await page.mouse.up(); await sleep(500);
                await page.getByRole('link', {name: 'Done', exact: true}).or(page.getByRole('button', {name: 'Done', exact: true})).first().click(); await sleep(1000); await idle(page);
                return orders();
            });
            const edit = async (C, on) => { // the journal's "Edit" window, its "Enable … publicly" box set, "Save"
                const f = await H.openEdit(page, app, C.id); const box = f.locator('input[type="checkbox"][name="enabled"]').first(); const was = await box.isChecked();
                if (on !== undefined) await box.setChecked(on);
                const r = page.waitForResponse((x) => /\/api\/v1\/contexts\//.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null);
                await f.getByRole('button', {name: 'Save', exact: true}).last().click(); const x = await r; await sleep(1200); await idle(page);
                return {was, status: x && x.status(), errors: x && x.status() >= 400 ? await x.json().catch(() => null) : undefined, enabled: q(`select path from ${table} where enabled = 1 order by seq`).split('\n').filter(Boolean).map((p) => p.slice(t.length)).join('')};
            };
            await step('orderAfterSave', async () => ({save: await edit(S.B), ...(await orders())}));
            // the site's address for a visitor and signed in
            const SITE = ['/', '/index.php', '/index.php/index', '/index.php/index/en', '/index.php/index/en/index', '/index.php/index/fr_CA/index', '/index.php/index/index/index'];
            const everyone = async (k, all = false) => {
                const out = {};
                await visitor(null, async (p) => { for (const a of all ? SITE : ['/index.php/index']) out[`signed out ${a}`] = await land(p, app, a, `${k}-out${SITE.indexOf(a)}`, snap); });
                for (const [n, who] of [['Reader of the journal', `${t}rd`], ['Reader of another', `${t}bb`], ['manager of the journal', `${t}mg`], ['Site Administrator', 'admin']]) await visitor(who, async (p) => { out[n] = await land(p, app, '/index.php/index', `${k}-${who === 'admin' ? 'admin' : who.slice(-2)}`, snap); }, {ctx: who === 'admin' ? undefined : who.endsWith('bb') ? S.B.path : S.A.path});
                return out;
            };
            const choose = async (C) => { const p = await siteTab(page, app); if (!(await p.locator(TITLE).inputValue())) await p.locator(TITLE).fill('K1 Site'); await p.locator(REDIRECT).selectOption(C ? {value: String(C.id)} : {index: 0}); const r = await save(page, ev, p); return {...r, db: siteRow(q).redirect_min}; };
            const signins = async (k, who, where = 'index') => {
                const out = {};
                for (const u of who) await visitor(null, async (p) => {
                    const pre = await land(p, app, `/index.php/${where}/en/login`, `${k}-login-${u.slice(-2)}`, snap);
                    const source = await p.locator('form#login input[name="source"]').inputValue().catch(() => null);
                    await typeLogin(p, u, u === 'admin' ? 'admin' : `${u}${u}`); const s = await snap(p, `${k}-signed-${where === 'index' ? 'site' : 'journal'}-${u.slice(-2)}`);
                    out[u.replace(t, '') + (level[u.replace(t, '')] ? ` (${level[u.replace(t, '')]})` : '')] = {loginAt: pre.url, source, landed: strip(p.url()), title: s.title, h1: flat(await p.locator('h1').first().innerText().catch(() => null), 80)};
                });
                return out;
            };
            const all = ['admin', ...Object.keys(level).map((k) => `${t}${k}`), `${t}bb`];
            await step('blankSeveralPublic', () => everyone('blank', true));
            await step('signinsNoRedirect', () => signins('plain', ['admin', `${t}mg`, `${t}rd`]));
            await step('chosen', async () => ({save: await choose(S.A), lands: await everyone('chosen', true)}));
            await step('chosenOtherPages', () => visitor(null, async (p) => {
                const out = {}; for (const a of ['login', 'user/register', 'login/lostPassword', 'about/privacy', 'about', 'search']) out[a] = await land(p, app, `/index.php/index/en/${a}`, `chosen-page-${a.replace(/\W/g, '')}`, snap);
                await p.goto(app.url('/index.php/index/en/login')); await p.locator('.pkp_site_name a').first().click(); await p.waitForLoadState('load'); await idle(p); out.siteNamePressed = strip(p.url()); return out;
            }));
            await step('signinsAtSite', () => signins('chosen', all));
            await step('signinsAtJournal', () => signins('chosen', all, S.A.path));
            await step('blankAgain', async () => ({save: await choose(null), lands: await everyone('blankagain')}));
            // q7: the chosen journal taken off the site
            await step('chosenThenOff', async () => ({save: await choose(S.A), off: await edit(S.A, false), list: await list('en'), lands: await everyone('off')}));
            await step('savedWhileOff', async () => { const p = await siteTab(page, app); const r = await save(page, ev, p); return {r, db: siteRow(q).redirect_min, lands: await everyone('off-saved')}; });
            await step('clearedWhileOff', async () => { const p = await siteTab(page, app); const read = await p.locator(REDIRECT).evaluate((e) => ({value: e.value, index: e.selectedIndex})); await p.locator(REDIRECT).selectOption({index: 0}); const r = await save(page, ev, p); const db = siteRow(q).redirect_min; const lands = await visitor(null, (v) => land(v, app, '/index.php/index', 'off-cleared', snap)); q(`update site set redirect_context_id = ${S.A.id}`); return {read, r, db, lands}; });
            await step('backOn', async () => { const x = {before: siteRow(q).redirect_min}; x.on = await edit(S.A, true); x.list = await list('en'); x.lands = await everyone('backon'); return x; });
            await step('offUntouched', async () => ({save: await choose(S.A), off: await edit(S.A, false), on: await edit(S.A, true), list: await list('en'), db: siteRow(q).redirect_min, lands: await everyone('offon')}));
            await step('offTwoLeft', async () => { q(`update ${table} set enabled = 0 where path in ('${S.F.path}', '${S.E.path}', '${S.D.path}')`); return {off: await edit(S.A, false), list: await list('en'), lands: await everyone('offtwo')}; });
            await step('offOneLeft', async () => ({off: await edit(S.C, false), list: await list('en'), lands: await everyone('offone', true), signins: await signins('offone', ['admin', `${t}mg`, `${t}bb`])}));
            await step('offNoneLeft', async () => ({off: await edit(S.B, false), form: (await readForm(await siteTab(page, app))).fields.map((f) => f.label), db: siteRow(q).redirect_min, lands: await everyone('offnone', true)}));
            await step('savedWithNone', async () => { const p = await siteTab(page, app); const r = await save(page, ev, p); return {r, db: siteRow(q).redirect_min}; });
            await step('onePublicNoRedirect', async () => { const on = await edit(S.B, true); const s = await choose(null); return {on, s, lands: await everyone('one', true), signins: await signins('one', ['admin', `${t}bb`, `${t}mg`])}; });
        } finally { await B.closeAll(); own.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async stats(fleet) {
        const t = tag('u60vk1t'), OPS = fleet.name === 'ops', u = (k) => `${t}${k}`;
        const {S, app, q, own} = await L.copyOf(fleet, async (api) => {
            const people = (k) => [{username: u(`m${k}`), roles: ['manager']}, {username: u(`s${k}`), roles: ['sectionEditor']}, {username: u(`a${k}`), roles: ['author']}, ...(OPS ? [] : [{username: u('rv'), givenName: 'Kayo', familyName: `Reviewer${t}`, roles: ['externalReviewer']}])];
            const A = await api.createContext({tag: u('a'), context: {name: `Stats A ${t}`}, users: people('a')}), B = await api.createContext({tag: u('b'), context: {name: `Stats B ${t}`}, users: people('b')});
            const sub = (c, k, n, status) => api.createSubmission({tag: u(`${k}${n}`), context: c.path || u(k), submitter: u(`a${k}`), ...(OPS ? {participants: [{username: u(`s${k}`), role: 'sectionEditor'}]} : {decisions: ['sendExternalReview'], participants: [{username: u(`s${k}`), role: 'sectionEditor'}], ...(status ? {reviewRounds: [{reviewers: [{username: u('rv'), status}]}]} : {})})});
            const r = {A: u('a'), B: u('b')};
            if (!OPS) { // A: two completed, one declined, two active, one to cancel; B: one of each kind but none cancelled
                r.a = []; for (const [n, s] of [['1', 'completed'], ['2', 'completed'], ['3', 'declined'], ['4', 'accepted'], ['5', 'invited'], ['6', 'accepted']]) r.a.push((await sub(A, 'a', n, s)).submissionId);
                r.b = [(await sub(B, 'b', '1', 'completed')).submissionId, (await sub(B, 'b', '2', 'accepted')).submissionId];
            }
            r.open = await sub(B, 'b', '9'); r.openA = await sub(A, 'a', '9');
            return r;
        });
        const B = L.bench(app, 'stats'), {step, snap, open, visitor} = B;
        try {
            const {page, ev} = await open('admin');
            const tick = async (on) => { const p = await siteTab(page, app); if (!(await p.locator(TITLE).inputValue())) await p.locator(TITLE).fill('K1 Site'); const was = await p.locator(STATS).isChecked(); await p.locator(STATS).setChecked(on); const r = await save(page, ev, p); const p2 = await siteTab(page, app); return {was, status: r.status, foot: r.foot, reload: await p2.locator(STATS).isChecked()}; };
            if (OPS) {
                const look = (k) => visitor(u('mb'), async (p) => { await p.goto(app.url(`/index.php/${S.B}/en/dashboard/editorial?workflowSubmissionId=${S.open.submissionId}`)); await p.locator('[role="dialog"]:visible').first().waitFor({timeout: T}); await idle(p); await sleep(800); const s = await snap(p, `workflow-${k}`); return {addReviewer: await p.getByRole('button', {name: /reviewer/i}).count(), says: (s.text.dialog || '').match(/[^\n]*review[^\n]*/gi), text: flat(s.text.dialog, 700)}; }, {ctx: S.B});
                await step('unticked', () => look('unticked')); await step('tick', () => tick(true)); await step('ticked', () => look('ticked')); await step('untick', () => tick(false));
                await step('roles', () => q(`select count(*) from user_groups where role_id = 4096`));
                return;
            }
            // figures no seed gives: a cancelled request, ratings and days taken, each different in the two
            await step('figures', () => {
                q(`update review_assignments set cancelled = 1 where submission_id = ${S.a[5]}`);
                q(`update review_assignments set quality = 5, date_notified = date_completed - interval '20 days' where submission_id in (${S.a[0]}, ${S.a[1]})`);
                q(`update review_assignments set quality = 2, date_notified = date_completed - interval '5 days' where submission_id = ${S.b[0]}`);
                q(`update review_assignments set date_assigned = now() - interval '40 days' where submission_id in (${S.b.join(',')})`);
                q(`update review_assignments set date_assigned = now() - interval '3 days' where submission_id in (${S.a.join(',')})`);
                return q(`select s.context_id, ra.date_completed is not null, ra.declined, ra.cancelled, ra.quality from review_assignments ra join submissions s using (submission_id) where ra.submission_id in (${[...S.a, ...S.b].join(',')}) order by ra.submission_id`).split('\n');
            });
            const look = (k, who, ctx, sub) => visitor(u(who), async (p) => {
                await p.goto(app.url(`/index.php/${ctx}/en/dashboard/editorial?workflowSubmissionId=${sub.submissionId}`));
                await p.locator('[role="dialog"]:visible').first().waitFor({timeout: T}); await idle(p);
                const add = p.getByRole('button', {name: 'Add Reviewer', exact: true}).first();
                if (!(await add.isVisible().catch(() => false))) { await p.getByRole('dialog').first().getByRole('link', {name: /^Review Round 1/}).or(p.getByRole('dialog').first().getByRole('button', {name: /^Review Round 1/})).first().click({timeout: 8000}).catch(() => {}); await idle(p); }
                await add.click(); await idle(p);
                const d = p.getByRole('dialog', {name: /Add Reviewer/i}).last(); await d.locator('.listPanel__item').first().waitFor({timeout: T}); await idle(p);
                const search = d.getByRole('searchbox').or(d.locator('input[type="search"]')).first(); await search.click(); await search.pressSequentially(`Reviewer${t}`); await search.press('Enter'); await idle(p); await sleep(1000);
                const item = d.locator('.listPanel__item').filter({hasText: `Reviewer${t}`}).first(); const row = flat(await item.innerText());
                const more = item.locator('button').filter({hasText: /Details|Read More|More|Show/i}).first(); let pressed = null;
                if (await more.count()) { pressed = flat(await more.innerText()); await more.click(); await sleep(600); }
                await snap(p, `reviewer-${k}`); return {row, pressed, open: flat(await item.innerText(), 900)};
            }, {ctx});
            const round = async (k) => ({managerB: await look(`${k}-mb`, 'mb', S.B, S.open), sectionEditorB: await look(`${k}-sb`, 'sb', S.B, S.open), managerA: await look(`${k}-ma`, 'ma', S.A, S.openA)});
            await step('unticked', () => round('unticked')); await step('tick', () => tick(true)); await step('ticked', () => round('ticked')); await step('untick', () => tick(false)); await step('untickedAgain', async () => look('again-mb', 'mb', S.B, S.open));
        } finally { await B.closeAll(); own.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async minimum(fleet) {
        const t = tag('u60vk1m'), u = (k) => `${t}${k}`, ROUNDS = ['x', 'y', 'z'];
        const {S, app, q, own} = await L.copyOf(fleet, async (api) => api.createContext({tag: t, context: {name: `Minimum ${t}`}, users: [{username: u('mg'), roles: ['manager']}, ...ROUNDS.flatMap((r) => ['pw', 'rs', 'fz', 'ed'].map((k) => ({username: u(k + r), roles: ['reader']})))]}));
        const id = S.contextId, role = {ojs: 'Copyeditor', omp: 'Copyeditor', ops: 'Moderator'}[app.name];
        const B = L.bench(app, 'minimum'), {step, snap, open, visitor} = B;
        const hash = (n) => q(`select password from users where username = '${n}'`);
        const said = async (p, name) => { const s = await snap(p, name); return {url: strip(p.url()), reasons: await reasons(p.locator('body')), notices: s.notices}; };
        const hint = async (p) => (((await p.locator('body').innerText().catch(() => '')).match(/[^\n.]*at least[^\n.]*\.?/gi)) || []).map((x) => flat(x, 200));
        try {
            const {page, ev} = await open('admin');
            await step('flags', async () => { for (const r of ROUNDS) { const f = await L.openEdit(page, app, id, u(`fz${r}`)); await f.locator('input[name="mustChangePassword"]').check(); await L.pressOK(page, f); } return q(`select username, must_change_password from users where username like '${t}fz%'`); });
            /** Every screen that takes a new password, each password of `tries` in turn; `r` names the accounts. */
            const round = async (label, r, tries) => {
                const each = async (k, fn) => { const out = {}; for (const pw of tries) { out[`${pw} (${pw.length})`] = await fn(pw, `${label}-${k}-${pw.length}`); } return out; };
                await step(`${label} register`, () => visitor(null, async (p) => { const out = {}; for (const where of ['index', t]) Object.assign(out, {[where === t ? 'journal' : 'site']: await each(`register-${where === t ? 'journal' : 'site'}`, async (pw, n) => {
                    await p.context().clearCookies(); await p.goto(app.url(`/index.php/${where}/en/user/register`)); await idle(p); const f = p.locator('form#register'), name = `${t}g${r}${where === t ? 'j' : 's'}${pw.length}`;
                    await twice(f, {givenName: 'Rae', familyName: 'Registrant', affiliation: 'PKP', email: `${name}@mail.test`, username: name, password: pw, password2: pw}); await f.locator('select[name="country"]').selectOption('CA');
                    const c = f.locator('input[name="privacyConsent"]'); if (await c.count()) await c.check();
                    const h = await hint(p); await f.locator('button.submit').click(); await p.waitForLoadState('load').catch(() => {}); await idle(p); return {hint: h, ...(await said(p, n)), account: q(`select count(*) from users where username = '${name}'`)}; })}); return out; }));
                await step(`${label} profile`, () => visitor(u(`pw${r}`), async (p) => { let old = `${u(`pw${r}`)}${u(`pw${r}`)}`; return each('profile', async (pw, n) => {
                    await p.goto('about:blank'); await p.goto(app.url(`/index.php/${t}/en/user/profile#changePassword`)); await idle(p); await p.locator('a[name="changePassword"], #changePassword-button, [role="tab"]:has-text("Password")').first().click().catch(() => {}); const f = p.locator('form#changePasswordForm'); await f.waitFor({timeout: T}); await idle(p); const was = hash(u(`pw${r}`));
                    await twice(f, {oldPassword: old, password: pw, password2: pw}); const h = await hint(p); await f.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500); await idle(p).catch(() => {}); const ch = hash(u(`pw${r}`)) !== was; if (ch) old = pw; return {hint: h, ...(await said(p, n)), changed: ch}; }); }, {ctx: t}));
                await step(`${label} reset`, () => visitor(null, async (p) => { const a = await askReset(p, app, `${u(`rs${r}`)}@mail.test`, t); const m = await mailTo(app, `${u(`rs${r}`)}@mail.test`, a.since); await p.goto(m.reset); await idle(p); return each('reset', async (pw, n) => {
                    const f = p.locator('form#updateResetPassword'); if (!(await f.count())) return 'no form left'; const was = hash(u(`rs${r}`)), h = await hint(p); await twice(f, {password: pw, password2: pw}); await f.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1200); await p.waitForLoadState('load').catch(() => {}); await idle(p).catch(() => {}); return {hint: h, ...(await said(p, n)), changed: hash(u(`rs${r}`)) !== was}; }); }));
                await step(`${label} forced`, () => visitor(null, async (p) => { const n0 = u(`fz${r}`); await p.goto(app.url(`/index.php/${t}/en/login`)); await typeLogin(p, n0, n0 + n0); const at = strip(p.url()); const out = await each('forced', async (pw, n) => {
                    const f = p.locator('form#loginChangePassword'); if (!(await f.count())) return 'no form left'; const was = hash(n0), h = await hint(p); await twice(f, {oldPassword: n0 + n0, password: pw, password2: pw}); await f.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1200); await p.waitForLoadState('load').catch(() => {}); await idle(p).catch(() => {}); return {hint: h, ...(await said(p, n)), changed: hash(n0) !== was}; }); return {at, ...out}; }));
                await step(`${label} edit`, async () => { const n0 = u(`ed${r}`), f = await L.openEdit(page, app, id, n0); return each('edit', async (pw, n) => { const was = hash(n0), h = await hint(page); await twice(f, {password: pw, password2: pw}); await L.pressOK(page, f); return {hint: h, ...(await said(page, n)), windowOpen: await f.isVisible().catch(() => false), changed: hash(n0) !== was}; }); });
                await step(`${label} add`, async () => { const n0 = `${t}ad${r}`, f = await L.openAdd(page, app, id); await twice(f, {'givenName[en]': 'Ada', 'familyName[en]': 'Added', username: n0, email: `${n0}@mail.test`}); return each('add', async (pw, n) => { const h = await hint(page); await twice(f, {password: pw, password2: pw}); await L.pressOK(page, f); return {hint: h, ...(await said(page, n)), account: q(`select count(*) from users where username = '${n0}'`)}; }); });
                await step(`${label} invitation`, () => visitor(u('mg'), async (m) => { const to = `${t}iv${r}@mail.test`, link = await L.invite(app, m, t, {to, role}); return visitor(null, async (p) => {
                    await p.goto(link); await idle(p); await sleep(700); const out = await each('invitation', async (pw, n) => { const box = p.getByLabel(/^Password/); if (!(await box.isVisible().catch(() => false))) return 'no box left'; const h = await hint(p); await p.getByLabel(/^Username/).fill(`${t}iv${r}`); await box.fill(pw); const c = p.locator('main').getByRole('checkbox').first(); if (!(await c.isChecked())) await c.check();
                        await p.getByRole('button', {name: 'Save and continue'}).click(); await idle(p); await sleep(900); return {hint: h, ...(await said(p, n)), step: flat(await p.locator('h2').filter({hasText: /^\s*STEP/}).first().innerText().catch(() => null), 80)}; });
                    return out; }); }, {ctx: t}));
            };
            await round('at6', 'x', ['k1-55', 'k1-666']);
            await step('set8', async () => ({r: await setMin(page, ev, app, 8), db: siteRow(q).redirect_min}));
            await round('at8', 'y', ['k1-7777', 'k1-88888']);
            await step('olderAt8', () => visitor(null, async (p) => { await p.goto(app.url(`/index.php/${t}/en/login`)); await typeLogin(p, u('pwx'), 'k1-666'); const s = await said(p, 'older-at-8'); return {...s, login: await p.locator('form#login').count()}; }));
            await step('set6', async () => ({r: await setMin(page, ev, app, 6), db: siteRow(q).redirect_min}));
            await round('leaked', 'z', ['qwerty123456']);
            await step('set33', async () => ({r: await setMin(page, ev, app, 33), db: siteRow(q).redirect_min}));
            await step('at33 typed', () => visitor(null, async (p) => { await p.goto(app.url('/index.php/index/en/user/register')); await idle(p); const f = p.locator('form#register'), n = `${t}big`, long = 'k'.repeat(33); await twice(f, {givenName: 'Rae', familyName: 'Registrant', affiliation: 'PKP', email: `${n}@mail.test`, username: n}); await f.locator('select[name="country"]').selectOption('CA'); await p.goto(app.url('/index.php/index/en/user/register')); await idle(p);
                await twice(f, {givenName: 'Rae', familyName: 'Registrant', affiliation: 'PKP', email: `${n}@mail.test`, username: n}); await f.locator('select[name="country"]').selectOption('CA'); for (const b of ['password', 'password2']) { await f.locator(`input[name="${b}"]`).click(); await p.keyboard.type(long); } // typed by keys: the box's own limit counts
                const kept = (await f.locator('input[name="password"]').inputValue()).length; const c = f.locator('input[name="privacyConsent"]'); if (await c.count()) await c.check(); await f.locator('button.submit').click(); await p.waitForLoadState('load').catch(() => {}); await idle(p); return {kept, ...(await said(p, 'at33-register')), account: q(`select count(*) from users where username = '${n}'`)}; }));
            await step('back6', async () => ({r: await setMin(page, ev, app, 6), db: siteRow(q).redirect_min}));
        } finally { await B.closeAll(); own.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async attempts(fleet) {
        const t = tag('u60vk1a'), u = (k) => `${t}${k}`;
        const {app, own} = await L.copyOf(fleet, async (api) => api.createContext({tag: t, context: {name: `Attempts ${t}`}, users: ['w1', 'w2', 'rs'].map((k) => ({username: u(k), roles: ['reader']}))}));
        const B = L.bench(app, 'attempts'), {step, snap, visitor} = B;
        try {
            for (const [k, where] of [['w1', 'index'], ['w2', t]]) await step(`signin at ${where === t ? 'a journal' : 'the site'}`, () => visitor(null, async (p) => {
                const said = {}; await p.goto(app.url(`/index.php/${where}/en/login`));
                for (let i = 1; i <= 20; i++) { await typeLogin(p, u(k), `wrong-${i}`); const m = flat(await p.locator('.pkp_form_error, form#login .error, .cmp_notification').allInnerTexts().then((x) => x.join(' | ')), 300); said[m] = (said[m] || 0) + 1; }
                await snap(p, `wrong-20-${k}`); const from = Date.now(); await typeLogin(p, u(k), u(k) + u(k)); const s = await snap(p, `right-${k}`);
                return {said, right: {url: strip(p.url()), title: s.title, login: await p.locator('form#login').count(), ms: Date.now() - from}};
            }));
            await step('resets', () => visitor(null, async (p) => {
                const to = `${u('rs')}@mail.test`, start = new Date(), out = []; for (let i = 1; i <= 6; i++) { const r = await askReset(p, app, to, i % 2 ? 'index' : t); out.push({status: r.status, url: r.url, text: flat(r.text, 300)}); }
                await snap(p, 'reset-6'); for (let i = 0; i < 30 && (await app.mail.count({to, since: start})) < 6; i++) await sleep(500); return {out, mails: await app.mail.count({to, since: start})};
            }));
        } finally { await B.closeAll(); own.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async api(fleet) {
        const t = tag('u60vk1p'), OPS = fleet.name === 'ops', u = (k) => `${t}${k}`;
        const level = {mg: 'manager', se: 'sectionEditor', au: 'author', as: OPS ? 'editorialBoardMember' : 'copyeditor', ...(OPS ? {} : {ed: 'editor', rv: 'externalReviewer'}), rd: 'reader'};
        const {app, q, own} = await L.copyOf(fleet, async (api) => api.createContext({tag: t, context: {name: `Requests ${t}`}, users: [...Object.entries(level).map(([k, r]) => ({username: u(k), roles: [r]})), ...['r1', 'r2', 'r3'].map((k) => ({username: u(k), roles: ['reader']}))]}));
        const B = L.bench(app, 'api'), {step, snap, open, visitor} = B;
        /** The site's request as the signed-in page sends it, the token read from the page. */
        const ask = async (page, method, p, data, headers = {}) => {
            const token = await page.evaluate(() => (window.pkp && window.pkp.currentUser && window.pkp.currentUser.csrfToken) || (document.querySelector('input[name="csrfToken"]') || {}).value || null).catch(() => null);
            const r = await page.request.fetch(app.url(`/index.php/index/api/v1/${p}`), {method, headers: {...(token ? {'X-Csrf-Token': token} : {}), ...headers}, ...(data ? {data} : {}), failOnStatusCode: false});
            const body = await r.json().catch(async () => flat(await r.text().catch(() => ''), 200)); return {status: r.status(), token: !!token, body: r.status() < 300 ? `(answer with ${Object.keys(body).length} keys)` : body};
        };
        try {
            await step('levels', async () => {
                const out = {}, before = JSON.stringify(siteRow(q));
                for (const [k, who] of [['signed out', null], ...Object.entries(level).map(([x, r]) => [r, u(x)]), ['Site Administrator', 'admin']]) await visitor(who, async (p) => {
                    await p.goto(app.url(who ? '/index.php/index/en/user/profile' : '/index.php/index/en/login')); await idle(p); const r = {page: strip(p.url())};
                    for (const [m, a] of [['GET', 'site'], ['GET', 'site/theme']]) r[`${m} ${a}`] = await ask(p, m, a);
                    if (who !== 'admin') { r['PUT site'] = await ask(p, 'PUT', 'site', {title: {en: `by ${k}`}}); r['PUT site/theme'] = await ask(p, 'PUT', 'site/theme', {themePluginPath: 'default'}); }
                    out[k] = r;
                }, who && who !== 'admin' ? {ctx: t} : {});
                return {out, unchanged: before === JSON.stringify(siteRow(q))};
            });
            const {page, ev} = await open('admin');
            const home = async () => { await page.goto('about:blank'); await page.goto(app.url('/index.php/index/en/admin/settings')); await idle(page); };
            await step('formats', async () => { await home(); const out = {}; for (const [k, d] of Object.entries({'min 3': {minPasswordLength: 3}, 'min "abc"': {minPasswordLength: 'abc'}, 'min 4.5': {minPasswordLength: 4.5}, 'min -1': {minPasswordLength: -1}, 'min empty': {minPasswordLength: ''}, 'min 7': {minPasswordLength: 7}, 'email not-an-address': {contactEmail: {en: 'not-an-address'}}})) out[k] = {...(await ask(page, 'PUT', 'site', d)), db: siteRow(q)}; await ask(page, 'PUT', 'site', {minPasswordLength: 6}); return out; });
            await step('named', async () => ({...(await ask(page, 'PUT', 'site', {title: {en: 'K1 Site'}})), db: siteRow(q)}));
            const reset = (k, where) => visitor(null, async (p) => { const log = fs.existsSync(own.logFile) ? fs.statSync(own.logFile).size : 0; const r = await askReset(p, app, `${u(k)}@mail.test`, where); await snap(p, `reset-${k}`); const m = await mailTo(app, `${u(k)}@mail.test`, r.since, 6000); return {...r, since: undefined, mail: m && {from: m.from, subject: m.subject}, log: fs.readFileSync(own.logFile, 'utf8').slice(log).split('\n').filter(Boolean).filter((x) => /rror|xception|atal|\[500\]/.test(x)).slice(0, 4).map((x) => flat(x, 260))}; });
            await step('resetControl', () => reset('r1', t));
            await step('empties', async () => { await home(); const out = {}; for (const [k, d] of Object.entries({title: {title: {en: ''}}, contactName: {contactName: {en: ''}}, contactEmail: {contactEmail: {en: ''}}})) out[k] = {...(await ask(page, 'PUT', 'site', d)), db: siteRow(q).rows}; return out; });
            await step('resetEmptyAtJournal', () => reset('r2', t));
            await step('resetEmptyAtSite', () => reset('r3', 'index'));
            await step('tabAfterwards', async () => {
                const p = await siteTab(page, app, 'info'); const s = await snap(page, 'info-empty'); const out = {boxes: (await readForm(p)).fields.map((f) => [f.label, f.value]), notices: s.notices}; out.emptySave = await save(page, ev, p);
                await p.locator('input[id="siteInfo-contactName-control-en"]').fill('K1 Contact'); await p.locator('input[id="siteInfo-contactEmail-control-en"]').fill('admin@mail.test'); out.typed = await save(page, ev, p); out.db = siteRow(q).rows; return out;
            });
            await step('resetAfterTyped', () => reset('r2', t));
            await step('apiKey', async () => { // Profile › "API Key": the same request with the key alone
                await page.goto(app.url('/index.php/index/en/user/profile')); await idle(page); await page.getByRole('tab', {name: 'API Key'}).or(page.locator('a[name="apiSettings"]')).first().click(); const f = page.locator('form#apiProfileForm'); await f.waitFor({timeout: T}); await idle(page);
                const on = f.locator('input[name="apiKeyEnabled"]'), out = {text: flat(await f.innerText(), 500)}; if ((await on.count()) && !(await on.isChecked())) { await on.check(); } const b = f.getByRole('button', {name: /Save|Create|Generate/}).first(); out.pressed = flat(await b.innerText()); await b.click(); await sleep(1500); await idle(page);
                const f2 = page.locator('form#apiProfileForm'); const key = await f2.locator('input[name="apiKey"]').inputValue().catch(() => ''); out.key = key.length;
                out.answer = await visitor(null, async (p) => { const r = await p.request.fetch(app.url('/index.php/index/api/v1/site'), {method: 'PUT', headers: {Authorization: `Bearer ${key}`}, data: {contactEmail: {en: ''}}, failOnStatusCode: false}); return {status: r.status(), body: r.status() < 300 ? 'ok' : flat(await r.text(), 200)}; }); out.db = siteRow(q).rows; return out;
            });
            await step('oneJournal', async () => { const {table, id: ID} = app.contextTables; q(`truncate submissions cascade; delete from ${table} where path <> '${t}'`); await home(); const s = await snap(page, 'one-journal'); return {left: q(`select count(*) from ${table}`), tabs: (await page.locator('[role="tab"]:visible').allInnerTexts()).map((x) => flat(x)), title: s.title}; });
        } finally { await B.closeAll(); own.close(); }
    },

    /** A4's other end: a default envelope sender in the configuration, alone and forced; the contact email emptied the same way. */
    async envelope(fleet) {
        for (const [k, config] of [['default', [['email', 'default_envelope_sender', 'envelope@mail.test']]], ['forced', [['email', 'default_envelope_sender', 'envelope@mail.test'], ['email', 'force_default_envelope_sender', 'On']]], ['allowed', [['email', 'default_envelope_sender', 'envelope@mail.test'], ['email', 'allow_envelope_sender', 'On']]]]) {
            const t = tag(`u60vk1${k[0]}`), who = `${t}r1`;
            const {app, q, own} = await L.copyOf(fleet, async (api) => api.createContext({tag: t, context: {name: `Envelope ${t}`}, users: [{username: who, roles: ['reader']}]}), {config});
            const B = L.bench(app, `envelope-${k}`), {step, snap, open, visitor} = B;
            try {
                const {page} = await open('admin'); await page.goto(app.url('/index.php/index/en/admin/settings')); await idle(page);
                await step('empty', async () => { const token = await page.evaluate(() => window.pkp.currentUser.csrfToken); const r = await page.request.fetch(app.url('/index.php/index/api/v1/site'), {method: 'PUT', headers: {'X-Csrf-Token': token}, data: {contactEmail: {en: ''}}, failOnStatusCode: false}); return {status: r.status(), db: siteRow(q).rows}; });
                for (const where of [t, 'index']) await step(`reset at ${where === t ? 'the journal' : 'the site'}`, () => visitor(null, async (p) => { const r = await askReset(p, app, `${who}@mail.test`, where); await snap(p, `reset-${where === t ? 'journal' : 'site'}`); const m = await mailTo(app, `${who}@mail.test`, r.since, 6000); return {...r, since: undefined, mail: m && {from: m.from, subject: m.subject}}; }));
            } finally { await B.closeAll(); own.close(); }
        }
    },
};

forEachApp(async (app) => {
    for (const p of (process.env.PART || Object.keys(PARTS).join(',')).split(',')) await PARTS[p](app);
});

