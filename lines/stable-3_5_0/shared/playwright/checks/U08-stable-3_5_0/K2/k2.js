// U08 on stable-3_5_0, claim check K2: the item window, the item types, titles,
// deleting, conditions. Spec: lines/stable-3_5_0/docs/specs/
// U08-navigation-menus-and-site-chrome.md, Fields (the item window, the item
// types), Rules 10-14, Side effects; register A5, A6, A12, A13, A14, A18;
// footnotes l, m, td2, td5, td9-td12, v7, f-a5, f-a6, f-a12-f-a14, f-a18.
//
// Needs lib.js beside it and ../K1/lib.js (helpers, not run by themselves).
// Seeds per app (state file u35k2-state[-<PROBE_RUN>]-<app>.json; RESEED=1 anew):
//   W window refuse leave     E save     F titles (English and French forms)
//   D delete     H hide     P pay (OJS, a subscription type)     T types series pay places (the press with series and categories)
// Phases (PHASES=a,b; default all but site): seed window refuse leave save titles
//   delete hide types series (OMP) pay (OJS) places; `site` shows a menu of
//   every offered type on the site's pages for some minutes and removes it
//   again: run it alone, under bin/app-lock.sh exclusive.
// Run, per app and twice from the start (PROBE_RUN=r1, r2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U08-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=r1 \
//   bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//   lines/stable-3_5_0/shared/playwright/checks/U08-stable-3_5_0/K2/k2.js
//   then with PHASES=site under `bin/app-lock.sh exclusive <app>`
// Not here: French under "UI" alone (main's checks/U08/K2/k2.js PHASES=lang2) and
//   the notices of the eye icons (../K1/k1.js PHASES=icons,subs).
const fs = require('fs');
const {forEachApp, launch, signOut, screen, record, shot, loc, idle, tag, outFile} = require('../../../probe');
const L = require('../K1/lib.js');
const I = require('./lib.js');
const {sleep, snap, as, openNav, grids, openMenu, panels, brief, drag, ctxUrl, removeRow} = L;

const ALL = ['seed', 'window', 'refuse', 'leave', 'save', 'titles', 'delete', 'hide', 'types', 'series', 'pay', 'places'];
const PHASES = process.env.PHASES ? process.env.PHASES.split(',') : ALL;
const PRIMARY = 'Primary Navigation Menu', USER = 'User Navigation Menu';

forEachApp(async (app) => {
    const file = outFile('u35k2-state.json');
    const isOmp = app.name === 'omp', isOjs = app.name === 'ojs', isOps = app.name === 'ops';
    const log = (p, o) => console.log(`[k2] ${app.name} ${p} ${JSON.stringify(o)}`);
    let S = fs.existsSync(file) && !process.env.RESEED ? JSON.parse(fs.readFileSync(file)) : null;
    if (!S) {
        const role = {mgr: 'manager', rd: 'reader', se: 'sectionEditor', au: 'author'};
        const mk = async (p, users, extra = {}) => {
            const t = tag(`u35k2${p}`);
            await app.api.createContext({tag: t, users: users.map((u) => ({username: t + u, roles: [role[u]]})), ...extra});
            return {path: t, ...Object.fromEntries(users.map((u) => [u, t + u]))};
        };
        const tree = isOmp ? {series: [{path: 'k2-one', title: 'K2 series one'}, {path: 'k2-two', title: 'K2 series two'}], categories: [{path: 'k2-top', title: 'K2 top category', children: [{path: 'k2-child', title: 'K2 child category'}]}, {path: 'k2-other', title: 'K2 other category'}]} : {};
        S = {
            W: await mk('w', ['mgr']),
            E: await mk('e', ['mgr', 'rd']),
            F: await mk('f', ['mgr'], {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}}),
            D: await mk('d', ['mgr']),
            H: await mk('h', ['mgr']),
            T: await mk('t', ['mgr', 'rd', 'se'], {enableAnnouncements: true, ...tree}),
        };
        if (isOjs) S.P = await mk('p', ['mgr', 'rd'], {publishingMode: 'subscription', payments: {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'K2 instructions'}, subscriptionTypes: [{name: 'K2 yearly', cost: 10, currency: 'USD', duration: 12}]});
        fs.writeFileSync(file, JSON.stringify(S, null, 1));
    }
    const {W, E, F, D, H, T: X} = S;
    const top = isOmp ? 'Catalog' : 'Archives';
    const aboutIt = {ojs: 'About the Journal', omp: 'About the Press', ops: 'About the Server'}[app.name];

    const phase = async (name, fn) => {
        if (!PHASES.includes(name)) return;
        const {page, close} = await launch(app);
        await page.setViewportSize({width: 1280, height: 1800});
        const out = {};
        const d = L.watchDialogs(page);
        try { await fn({page, out, d}); } catch (e) { out.FAILED = String(e.stack || e).slice(0, 900); await snap(page, `x-${name}-failed`).catch(() => {}); console.log(`[k2] ${app.name} ${name} FAILED ${out.FAILED}`); } finally {
            record(`z-${name}`, out);
            await close();
        }
    };
    /** Leave whatever window is open and load the tab again. */
    const fresh = async (page, ctx, locale = '') => { await openNav(page, app, ctx, locale); };
    const items = async (page) => (await grids(page)).items.rows;
    const menusNow = async (page) => Object.fromEntries((await grids(page)).menus.rows.map((r) => [r.title, r.items]));

    // Fields: headings, foot, every type's description and boxes, the kept description (A12, A13, v7)
    await phase('window', async ({page, out}) => {
        await as(page, W.mgr, W.path);
        await fresh(page, W.path);
        await I.open(page);
        out.add = await I.state(page);
        await snap(page, '10-add-item', {state: out.add});
        await loc(page, 'item window: Navigation Menu Type', I.typeList(page));
        await loc(page, 'item window: Title', I.field(page, 'title[en]'));
        await loc(page, 'item window: Save', I.saveBtn(page));
        await loc(page, 'item window: back arrow', I.backBtn(page));
        out.types = {};
        for (const t of out.add.options.slice(1)) {
            await I.setType(page, t);
            const s = await I.state(page);
            out.types[t] = {texts: s.typeTexts, boxes: s.boxes.map((b) => b.name), labels: s.labels, notes: s.notes, buttons: s.formButtons.map((b) => b.text)};
            if (t === 'Custom Page' || t === 'Remote URL') await snap(page, `11-type-${t.replace(/ /g, '-')}`, {state: s});
        }
        await I.setType(page, 'Announcements');
        await I.setType(page, 'Choose a type...');
        out.back = await I.state(page);
        await snap(page, '12-back-to-choose', {state: out.back});
        // lengths
        await I.field(page, 'title[en]').pressSequentially('t'.repeat(260));
        await I.setType(page, 'Remote URL');
        await I.field(page, 'remoteUrl[en]').pressSequentially('https://' + 'u'.repeat(260));
        const l = await I.state(page);
        out.lengths = l.boxes.map((b) => [b.name, b.length, b.max]);
        // "Edit" of an installed item, of the username item
        for (const t of ['Announcements', W.mgr]) {
            await fresh(page, W.path);
            await I.open(page, t);
            out[`edit ${t === W.mgr ? 'username' : t}`] = await I.state(page);
            await snap(page, `13-edit-${t === W.mgr ? 'username' : t}`);
        }
        log('window', {heading: out.add.heading, foot: out.add.formButtons, winButtons: out.add.windowButtons, options: out.add.options, addTexts: out.add.typeTexts, name: out.add.typeName, back: out.back.typeTexts, backName: out.back.typeName, lengths: out.lengths, editHead: out['edit Announcements'].heading, editTexts: out['edit Announcements'].typeTexts, userEdit: {type: out['edit username'].type, boxes: out['edit username'].boxes}});
        for (const [k, v] of Object.entries(out.types)) log(`window ${k}`, v);
    });

    // Fields: every refusal, in "Add item" and in "Edit"
    await phase('refuse', async ({page, out, d}) => {
        await as(page, W.mgr, W.path);
        await fresh(page, W.path);
        out.seedPage = I.short(await I.add(page, 'K2 page', 'Custom Page', {path: 'a.b/c-d_E9'}));
        await fresh(page, W.path);
        out.seedUrl = I.short(await I.add(page, 'K2 remote', 'Remote URL', {'remoteUrl[en]': 'https://pkp.sfu.ca/'}));
        await fresh(page, W.path);
        const before = (await items(page)).slice().sort();
        const cases = [
            ['no type', 'Choose a type...', {}],
            ['path with a space', 'Custom Page', {path: 'my page'}],
            ['path taken', 'Custom Page', {path: 'a.b/c-d_E9'}],
            ['path empty', 'Custom Page', {path: ''}],
            ['path accents', 'Custom Page', {path: 'página'}],
            ['url without scheme', 'Remote URL', {'remoteUrl[en]': 'pkp.sfu.ca'}],
            ['url empty', 'Remote URL', {'remoteUrl[en]': ''}],
            ['url of this site', 'Remote URL', {'remoteUrl[en]': '/about'}],
            ['title empty', 'Search', {}, ''],
            ['title of spaces', 'Search', {}, '   '],
        ];
        for (const how of ['add', 'edit']) for (const [k, type, boxes, title] of cases) {
            await fresh(page, W.path);
            await I.open(page, how === 'edit' ? 'Search' : null);
            await I.field(page, 'title[en]').fill(title ?? 'K2 refused');
            await I.setType(page, type);
            for (const [n, v] of Object.entries(boxes)) await I.field(page, n).fill(v);
            const r = await I.save(page);
            out[`${how} / ${k}`] = r;
            if (how === 'add') await snap(page, `20-refuse-${k.replace(/ /g, '-')}`, {r});
            log(`refuse ${how} / ${k}`, I.short(r));
        }
        await fresh(page, W.path);
        out.unchanged = JSON.stringify((await items(page)).slice().sort()) === JSON.stringify(before);
        await I.open(page, 'Search');
        out.searchAfter = (await I.state(page)).type;
        // other whole addresses
        for (const [k, v] of [['accented host', 'https://bücher.example/'], ['spaces around', ' https://pkp.sfu.ca/ '], ['accented path', 'https://pkp.sfu.ca/página']]) {
            await fresh(page, W.path);
            out[`url / ${k}`] = I.short(await I.add(page, `K2 url ${k}`, 'Remote URL', {'remoteUrl[en]': v}));
            log(`refuse url / ${k}`, out[`url / ${k}`]);
        }
        // Enter in each box saves, or not
        for (const [k, type, name, v] of [['Title', 'Search', 'title[en]', 'K2 enter title'], ['Path', 'Custom Page', 'path', 'k2-enter'], ['URL', 'Remote URL', 'remoteUrl[en]', 'https://pkp.sfu.ca/enter']]) {
            await fresh(page, W.path);
            await I.open(page);
            await I.field(page, 'title[en]').fill(`K2 enter ${k.toLowerCase()}`);
            await I.setType(page, type);
            const pages = page.context().pages().length;
            await I.field(page, name).fill(v);
            const r = await I.save(page, {press: () => I.field(page, name).press('Enter')});
            out[`enter / ${k}`] = {...I.short(r), popups: page.context().pages().length - pages, dialogs: d.take()};
            await snap(page, `21-enter-${k}`);
            log(`refuse enter / ${k}`, out[`enter / ${k}`]);
            for (const p of page.context().pages().slice(1)) await p.close();
        }
        // the same title twice, and a refused window corrected and saved
        await fresh(page, W.path);
        out.sameTitle = I.short(await I.add(page, 'Search', 'Search'));
        await fresh(page, W.path);
        await I.open(page);
        await I.field(page, 'title[en]').fill('K2 corrected');
        out.correct1 = I.short(await I.save(page));
        await I.setType(page, 'Search');
        out.correct2 = I.short(await I.save(page));
        await fresh(page, W.path);
        out.items = await items(page);
        out.dialogs = d.take();
        log('refuse', {seedPage: out.seedPage, seedUrl: out.seedUrl, unchanged: out.unchanged, searchAfter: out.searchAfter, sameTitle: out.sameTitle, correct: [out.correct1, out.correct2], items: out.items, dialogs: out.dialogs});
    });

    // Rule 11a, A18
    await phase('leave', async ({page, out, d}) => {
        await as(page, W.mgr, W.path);
        const NAME = 'K2 kept text';
        const states = {
            untouched: async () => {},
            typed: async () => { await I.field(page, 'title[en]').fill(NAME); await I.field(page, 'title[en]').press('Tab'); },
            typedCaret: async () => { await I.field(page, 'title[en]').click(); await page.keyboard.press('Control+a'); await page.keyboard.type(NAME); },
            refused: async () => { await I.field(page, 'title[en]').fill(NAME); await I.setType(page, 'Remote URL'); await I.field(page, 'remoteUrl[en]').fill('pkp.sfu.ca'); await I.save(page, {wait: 2500}); },
            refusedEmptyTitle: async () => { await I.field(page, 'title[en]').fill(''); await I.saveBtn(page).click(); await sleep(1500); },
            refusedThenTyped: async () => { await states.refused(); await I.field(page, 'title[en]').fill(NAME + ' 2'); await I.field(page, 'title[en]').press('Tab'); },
            refusedThenCaret: async () => { await states.refused(); await I.field(page, 'title[en]').click(); await page.keyboard.type('x'); },
        };
        for (const how of ['add', 'edit']) for (const st of Object.keys(states)) for (const way of Object.keys(I.WAYS)) {
            if (how === 'edit' && way !== 'back') continue;
            const r = {};
            for (const answer of ['dismiss', 'accept']) {
                await fresh(page, W.path);
                await I.open(page, how === 'edit' ? 'Contact' : null);
                await states[st]();
                d.take(); d.answer = answer;
                await I.WAYS[way](page);
                await sleep(900);
                const open = await I.isOpen(page);
                r[answer] = {asked: d.take().map((x) => `${x.type}: ${x.message}`), open, title: open ? await I.field(page, 'title[en]').inputValue() : null};
                if (st === 'untouched' && way === 'back' && how === 'add') await snap(page, `30-leave-${answer}`);
                if (!r[answer].asked.length) break;                       // nothing asked: one answer is enough
            }
            out[`${how} / ${st} / ${way}`] = r;
            log(`leave ${how} / ${st} / ${way}`, r);
        }
        d.answer = 'accept';
        const dest = ctxUrl(app, W.path, '/management/settings/workflow');
        // the tab reached as a manager does (side menu page, then the tabs), so "back" has the page before to go to
        const arrive = async () => {
            await page.goto('about:blank');
            await page.goto(ctxUrl(app, W.path, '/submissions')); await idle(page);
            await page.goto(ctxUrl(app, W.path, '/management/settings/website')); await idle(page);
            await page.locator('#setup-button').first().click(); await sleep(400);
            await page.getByRole('tab', {name: 'Navigation', exact: true}).filter({visible: true}).first().click(); await idle(page);
            await L.itemsTable(page).waitFor(); await sleep(500);
            await I.open(page);
        };
        for (const st of Object.keys(states)) {
            for (const [k, go] of [['typed address', () => page.goto(dest)], ['reload', () => page.reload()]]) {
                await arrive();
                await states[st]();
                d.take();
                await go(); await idle(page);
                out[`page / ${st} / ${k}`] = d.take().map((x) => x.type);
            }
            await arrive();
            await states[st]();
            d.take();
            const steps = [];
            for (let i = 0; i < 6 && /settings\/website/.test(page.url()); i++) { await page.goBack().catch((e) => steps.push(String(e).slice(0, 80))); await sleep(1200); steps.push({at: page.url().replace(/^.*index\.php\/[^/]+/, ''), open: await I.isOpen(page), asked: d.take().map((x) => x.type)}); }
            out[`page / ${st} / back button`] = steps;
        }
        for (const st of ['untouched', 'typed', 'refused']) for (const way of Object.keys(I.WAYS)) {
            await fresh(page, W.path);
            await I.open(page);
            await states[st]();
            d.take();
            await I.WAYS[way](page);
            await sleep(3000);
            const closing = d.take().map((x) => x.type), open = await I.isOpen(page);
            await page.goto(dest); await idle(page);
            out[`closed by ${way} (${st}), then left`] = {closing, open, leaving: d.take().map((x) => x.type)};
        }
        await fresh(page, W.path);
        out.items = await items(page);
        log('leave pages', Object.fromEntries(Object.entries(out).filter(([k]) => /^(page|closed)/.test(k))));
        log('leave items', out.items);
    });

    // Rules 10, 11, Side effects
    await phase('save', async ({page, out, d}) => {
        const since = new Date();
        const anon = await launch(app);                                   // a visitor whose pages are already cached
        const seen = async (k, ctx = E.path) => { out[k] = I.names((await I.links(anon.page, app, ctx)).primary).concat(I.names((await I.links(anon.page, app, ctx)).user)); };
        await seen('visitor0'); await seen('visitor0b');
        const tasks = async () => { await page.goto(ctxUrl(app, E.path, '/submissions')); await idle(page); await sleep(500); return (await page.getByRole('button', {name: /^Tasks/}).first().innerText()).replace(/\s+/g, ' ').trim(); };
        await as(page, E.mgr, E.path);
        out.tasks0 = await tasks();
        await fresh(page, E.path);
        out.g0 = await grids(page);
        out.managerHeader = I.names((await I.links(page, app, E.path)).user);
        await fresh(page, E.path);
        const r = await I.add(page, 'K2 news', 'Remote URL', {'remoteUrl[en]': 'https://pkp.sfu.ca/'});
        out.added = I.short(r);
        out.afterAdd = {items: await items(page), menus: await menusNow(page)};
        await snap(page, '40-added');
        await fresh(page, E.path);
        out.afterAddReloaded = await items(page);
        await seen('visitor1 added, in no menu');
        // Rule 11: it waits in both menus; placed in both; then renamed and readdressed
        for (const m of [PRIMARY, USER]) {
            await fresh(page, E.path);
            await openMenu(page, m);
            const p = brief(await panels(page));
            out[`offered in ${m}`] = {right: p.unassigned.includes('K2 news'), left: p.assigned.includes('K2 news')};
            const r2 = await drag(page, 'K2 news', 'Unassigned', {before: m === PRIMARY ? 'About' : 'Login'});
            const s = await L.save(page);
            out[`placed in ${m}`] = {landed: r2.landed, notices: s.notices.map((n) => n.text), open: s.open};
        }
        await seen('visitor2 placed');
        await fresh(page, E.path);
        await I.open(page, 'K2 news');
        await I.field(page, 'title[en]').fill('K2 news renamed');
        await I.field(page, 'remoteUrl[en]').fill('https://docs.pkp.sfu.ca/');
        out.updated = I.short(await I.save(page));
        out.afterEdit = {items: await items(page), menus: await menusNow(page)};
        await snap(page, '41-updated');
        const l = await I.links(anon.page, app, E.path);
        out['visitor3 renamed'] = [...l.primary, ...l.user].filter((n) => /K2 news/.test(n.title));
        for (const who of ['mgr', 'rd']) { await as(page, E[who], E.path); const h = await I.links(page, app, E.path); out[`renamed as ${who}`] = [...h.primary, ...h.user].filter((n) => /K2 news/.test(n.title)).map((n) => n.href); }
        // an installed item renamed
        await as(page, E.mgr, E.path);
        await fresh(page, E.path);
        await I.open(page, 'Contact');
        await I.field(page, 'title[en]').fill('Reach us');
        out.contact = I.short(await I.save(page));
        await seen('visitor4 Contact renamed');
        // Rule 10: where an edited item goes, saved unchanged and changed
        out.order = [];
        for (const t of ['Search', 'Login', 'About', 'Submissions', 'Search', 'K2 news renamed']) {
            await fresh(page, E.path);
            const a = await items(page);
            await I.open(page, t);
            await I.save(page, {wait: 2500});
            const at = await items(page);
            await fresh(page, E.path);
            const b = await items(page);
            out.order.push({item: t, before: a.indexOf(t), after: b.indexOf(t), atOnce: at.indexOf(t), of: b.length});
        }
        out.finalItems = await items(page);
        // "Preview", and the item followed in the same tab
        await fresh(page, E.path);
        await I.open(page);
        await I.field(page, 'title[en]').fill('K2 preview');
        await I.setType(page, 'Custom Page');
        await I.field(page, 'path').fill('k2-preview');
        const id = await page.evaluate(() => window.tinymce.get().map((e) => e.id).find((i) => /content/.test(i)));
        await page.waitForFunction((i) => window.tinymce.get(i)?.initialized, id);
        await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click();
        await page.keyboard.type('K2 unsaved words');
        const pop = page.context().waitForEvent('page', {timeout: 8000}).catch(() => null);
        await I.form(page).getByRole('button', {name: 'Preview', exact: true}).or(I.form(page).getByRole('link', {name: 'Preview', exact: true})).click();
        const p2 = await pop;
        if (p2) { await sleep(1500); out.preview = {url: p2.url(), text: (await p2.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 400), windowStillOpen: await I.isOpen(page)}; await p2.close(); }
        out.previewSave = I.short(await I.save(page));
        await anon.page.goto(ctxUrl(app, E.path, '/k2-preview')); out.customPage = await I.landing(anon.page);
        await I.links(anon.page, app, E.path);
        await anon.page.route('https://docs.pkp.sfu.ca/**', (r3) => r3.fulfill({contentType: 'text/html', body: '<h1>outside</h1>'}));
        const tabs = anon.page.context().pages().length;
        await anon.page.locator('#navigationPrimary').getByRole('link', {name: 'K2 news renamed', exact: true}).click();
        await anon.page.waitForURL(/docs\.pkp/, {timeout: 10000}).catch(() => {});
        out.followed = {url: anon.page.url(), newTabs: anon.page.context().pages().length - tabs};
        // side effects
        out.tasks1 = await tasks();
        await page.locator('[role="button"], button').filter({hasText: /^\s*Tasks/}).first().click().catch(() => {});
        await sleep(1500); await idle(page);
        await snap(page, '42-tasks-after');
        out.mail = {};
        for (const u of ['mgr', 'rd']) out.mail[u] = await app.mail.count({to: `${E[u]}@mail.test`, since}).catch((e) => String(e).slice(0, 120));
        await anon.close();
        await as(page, 'admin'); await page.goto(app.url('/index.php/index/admin')); await idle(page);
        out.logsOffered = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
        await snap(page, '43-administration');
        out.dialogs = d.take();
        log('save', out);
    });

    // Rule 12
    await phase('titles', async ({page, out}) => {
        const anon = await launch(app);
        const head = async (k) => { out[k] = {}; for (const lc of ['en', 'fr_CA']) { const h = await I.links(anon.page, app, F.path, lc); out[k][lc] = I.names(h.primary); } };
        const boxes = (s) => s.boxes.map((b) => `${b.name}=${b.value}`);
        const all = async () => form2(await page.evaluate(() => [...document.querySelectorAll('form#navigationMenuItemsForm input[type=text]')].map((e) => `${e.name}=${e.value}`)));
        const form2 = (x) => x.filter((y) => /^(title|remoteUrl)/.test(y));
        const fr = async (v, name = 'title') => { await I.field(page, `${name}[en]`).click(); await sleep(400); await I.field(page, `${name}[fr_CA]`).fill(v); await I.field(page, `${name}[fr_CA]`).press('Tab'); };
        await head('installed');
        await as(page, F.mgr, F.path);
        await fresh(page, F.path, 'en');
        await I.open(page);
        await I.setType(page, 'Custom Page');
        out.customLang = (await I.state(page)).langBoxes;
        await I.field(page, 'title[en]').click(); await sleep(500);
        out.titleFocused = await I.state(page);
        await snap(page, '50-add-two-languages', {state: out.titleFocused});
        out.menuTitle = null;
        // a typed English title on an installed item
        await fresh(page, F.path, 'en');
        await I.open(page, top);
        out.topOpened = await all();
        await I.field(page, 'title[en]').fill('Back issues');
        out.topSaved = I.short(await I.save(page));
        // created with an English title and address alone
        await fresh(page, F.path, 'en');
        out.news = I.short(await I.add(page, 'Our news', 'Remote URL', {'remoteUrl[en]': 'https://pkp.sfu.ca/'}));
        await fresh(page, F.path, 'en');
        await openMenu(page, PRIMARY);
        out.placed = (await drag(page, 'Our news', 'Unassigned', {before: 'About'})).landed;
        out.menuSaved = (await L.save(page)).notices.map((n) => n.text);
        // a typed French title, and French filled alone with English emptied
        await fresh(page, F.path, 'en');
        await I.open(page, 'Submissions');
        await fr('Soumissions K2');
        out.subSaved = I.short(await I.save(page));
        await head('typed');
        out.newsHrefFr = (await I.links(anon.page, app, F.path, 'fr_CA')).primary.find((n) => n.title === 'Our news')?.href;
        await fresh(page, F.path, 'en');
        await I.open(page, 'Our news');
        out.newsReopened = await all();
        await fr('Nos nouvelles');
        await I.field(page, 'title[en]').fill('');
        out.englishEmptied = I.short(await I.save(page));
        await snap(page, '51-english-title-emptied');
        await I.field(page, 'title[en]').fill('Our news');
        await fr('pas une adresse', 'remoteUrl');
        out.frenchUrlBad = I.short(await I.save(page));
        await fr('https://docs.pkp.sfu.ca/fr/', 'remoteUrl');
        out.frenchUrlGood = I.short(await I.save(page));
        await head('newsFrench');
        out.newsHrefFr2 = (await I.links(anon.page, app, F.path, 'fr_CA')).primary.find((n) => n.title === 'Nos nouvelles')?.href;
        // typed titles emptied again in French
        for (const [k, t] of [['Submissions', 'Submissions'], ['Our news', 'Our news'], [top, 'Back issues']]) {
            await fresh(page, F.path, 'en');
            await I.open(page, t);
            await fr('');
            out[`emptied ${k}`] = I.short(await I.save(page));
            await fresh(page, F.path, 'en');
            await I.open(page, t);
            out[`emptied ${k} reopened`] = await all();
        }
        await head('emptied');
        await fresh(page, F.path, 'en');
        out.itemsEn = await items(page);
        await fresh(page, F.path, 'fr_CA');
        out.itemsFr = await items(page);
        await snap(page, '52-tables-french');
        // the English title emptied is refused, spaces included
        await anon.close();
        log('titles', {...out, titleFocused: out.titleFocused.labels, boxes: boxes(out.titleFocused)});
    });

    // Rule 13
    await phase('delete', async ({page, out, d}) => {
        const anon = await launch(app);
        const head = async (k) => { const h = await I.links(anon.page, app, D.path); out[k] = {primary: I.names(h.primary), user: I.names(h.user)}; };
        await as(page, D.mgr, D.path);
        await fresh(page, D.path);
        await openMenu(page, USER);
        out.placed = (await drag(page, 'About', 'Unassigned', {before: 'Login'})).landed;
        out.placedChild = (await drag(page, 'Search', 'Unassigned', {slot: 'About'})).landed;
        out.placedBrief = brief(await panels(page));
        out.saved = (await L.save(page)).notices.map((n) => n.text);
        await head('before');
        await fresh(page, D.path);
        out.cancel = await removeRow(page, 'items', 'About', 'Cancel');
        out.itemsCancelled = (await items(page)).includes('About');
        out.ok = await removeRow(page, 'items', 'About', 'OK');
        await snap(page, '60-removed');
        out.itemsAfter = await items(page);
        await head('after');
        for (const m of [PRIMARY, USER]) { await fresh(page, D.path); await openMenu(page, m); out[`window ${m}`] = brief(await panels(page)); await snap(page, `61-after-remove-${m.split(' ')[0]}`); }
        out.dialogs = d.take();
        // a nested item removed: its parent stays
        await fresh(page, D.path);
        out.nested = (await removeRow(page, 'items', 'Dashboard', 'OK')).notices.map((n) => n.text);
        await as(page, D.mgr, D.path);
        const h = await I.links(page, app, D.path); out.nestedAfter = I.names(h.user);
        await anon.close();
        log('delete', out);
    });

    // Rule 14a, 14b: announcements off, then on
    await phase('hide', async ({page, out, d}) => {
        await as(page, H.mgr, H.path);
        const see = async (k) => {
            const m = await I.links(page, app, H.path); out[`${k} manager`] = I.names(m.primary); await snap(page, `70-hide-${k}-manager`);
            const a = await launch(app); const v = await I.links(a.page, app, H.path); out[`${k} visitor`] = I.names(v.primary); await snap(a.page, `70-hide-${k}-visitor`); await a.close();
        };
        await fresh(page, H.path);
        await I.open(page, 'Announcements'); out.windowOff = (await I.state(page)).typeTexts;
        await snap(page, '71-announcements-window-off');
        await fresh(page, H.path);
        out.parent = I.short(await I.add(page, 'K2 parent', 'Remote URL', {'remoteUrl[en]': 'https://pkp.sfu.ca/'}));
        await fresh(page, H.path);
        await openMenu(page, PRIMARY);
        out.landed = [(await drag(page, 'Search', 'Unassigned', {slot: 'Announcements'})).landed, (await drag(page, 'K2 parent', 'Unassigned', {before: 'About'})).landed, (await drag(page, 'Login', 'Unassigned', {slot: 'K2 parent'})).landed];
        out.arranged = brief(await panels(page)).assigned;
        out.saved = (await L.save(page)).notices.map((n) => n.text);
        await see('off');
        await I.settings(page, app, H.path, 'website', 'setup', 'Announcements');
        await page.locator('input[name="enableAnnouncements"]').first().check({force: true});
        out.on = await I.saveForm(page, 'input[name="enableAnnouncements"]');
        await see('on');
        await fresh(page, H.path);
        await I.open(page, 'Announcements'); out.windowOn = (await I.state(page)).typeTexts;
        log('hide', out);
    });

    // The item types table: one item of every type in the header, per visitor, and each one pressed
    await phase('types', async ({page, out, d}) => {
        await as(page, X.mgr, X.path);
        await fresh(page, X.path);
        await I.open(page);
        out.options = (await I.state(page)).options.slice(1);
        const extra = {'Custom Page': {path: 'k2/own-page'}, 'Remote URL': {'remoteUrl[en]': 'https://pkp.sfu.ca/'}};
        out.made = {};
        if (!S.typed) {
            for (const t of out.options) {
                await fresh(page, X.path);
                if (t === 'Series') { await I.open(page); await I.setType(page, t); out.seriesWindow = await I.state(page); await snap(page, '80-type-series', {state: out.seriesWindow}); extra.Series = {relatedSeriesId: 'K2 series two'}; await fresh(page, X.path); }
                if (t === 'Category') { await I.open(page); await I.setType(page, t); out.categoryWindow = await I.state(page); await snap(page, '80-type-category', {state: out.categoryWindow}); out.categoryList = await I.field(page, 'relatedCategoryId').locator('option').allInnerTexts(); extra.Category = {relatedCategoryId: 'K2 other category'}; await fresh(page, X.path); }
                out.made[t] = I.short(await I.add(page, `T ${t}`, t, extra[t] || {}));
            }
            await fresh(page, X.path);
            await openMenu(page, PRIMARY);
            await drag(page, 'About', 'Assigned', {panel: 'Unassigned'});
            for (const t of [...out.options].reverse()) { const r = await drag(page, `T ${t}`, 'Unassigned', {before: 'Announcements'}); if (!r.landed) (out.missed ||= []).push(t); }
            out.assigned = brief(await panels(page)).assigned;
            out.menuSaved = (await L.save(page)).notices.map((n) => n.text);
            S.typed = true; fs.writeFileSync(file, JSON.stringify(S, null, 1));
        }
        for (const who of ['visitor', 'rd', 'se', 'mgr', 'admin']) {
            if (who === 'visitor') await signOut(page).catch(() => {}); else await as(page, X[who] || who, X.path);
            const h = await I.links(page, app, X.path);
            out[`header ${who}`] = Object.fromEntries(h.primary.filter((n) => /^T /.test(n.title)).map((n) => [n.title.slice(2), {href: String(n.href).replace(/^https?:\/\/127\.0\.0\.1:\d+/, ''), target: n.target}]));
            await snap(page, `81-types-header-${who}`);
        }
        // each pressed: signed out what a visitor sees, the rest as the manager, "Administration" as admin; "Logout" last
        await page.route('https://pkp.sfu.ca/**', (r) => r.fulfill({contentType: 'text/html', body: '<h1>outside</h1>'}));
        out.pressed = {};
        for (const [who, set] of [['visitor', Object.keys(out['header visitor'])], ['mgr', ['Dashboard', 'View Profile']], ['rd', ['Dashboard']], ['admin', ['Administration']], ['mgr', ['Logout']]]) {
            if (who === 'visitor') await signOut(page).catch(() => {}); else await as(page, X[who] || who, X.path);
            for (const t of set) {
                await I.links(page, app, X.path);
                const tabs = page.context().pages().length;
                await page.locator('#navigationPrimary').getByRole('link', {name: new RegExp(`^T ${t}( \\d+)?$`)}).click().catch((e) => { out.pressed[`${who} ${t} error`] = String(e).slice(0, 200); });
                await sleep(500);
                out.pressed[`${who} ${t}`] = {...(await I.landing(page)), newTabs: page.context().pages().length - tabs || undefined};
            }
        }
        out.afterLogout = I.names((await I.links(page, app, X.path)).user);
        out.dialogs = d.take();
        log('types', {options: out.options, missed: out.missed, saved: out.menuSaved, categoryList: out.categoryList, seriesWindow: out.seriesWindow?.labels, categoryWindow: out.categoryWindow?.labels, dialogs: out.dialogs});
        for (const [k, v] of Object.entries(out.made)) if (!v.notices.some((n) => /successfully added/.test(n))) log(`types NOT MADE ${k}`, v);
        for (const w of ['visitor', 'rd', 'se', 'mgr', 'admin']) log(`types header ${w}`, out[`header ${w}`]);
        for (const [k, v] of Object.entries(out.pressed)) log(`types pressed ${k}`, v);
        log('types after logout', out.afterLogout);
    });

    // {OMP} the series and category types: "Edit" keeps the choice; the item once its series or category is gone
    if (isOmp) await phase('series', async ({page, out, d}) => {
        await as(page, X.mgr, X.path);
        for (const [t, n] of [['T Series', 'relatedSeriesId'], ['T Category', 'relatedCategoryId']]) {
            await fresh(page, X.path);
            await I.open(page, t);
            out[`edit ${t}`] = {chosen: await I.field(page, n).evaluate((s) => s.options[s.selectedIndex]?.text), texts: (await I.state(page)).typeTexts};
        }
        await I.settings(page, app, X.path, 'context', 'sections', null).catch(async () => { await page.goto(ctxUrl(app, X.path, '/management/settings/context')); await idle(page); });
        await snap(page, '90-press-series-tab');
        out.tabs = await page.locator('[role="tab"]:visible').allInnerTexts();
        d.answer = 'accept';
        const rm = async (title, tabRe) => {
            await page.goto('about:blank'); await page.goto(ctxUrl(app, X.path, '/management/settings/context')); await idle(page);
            await page.getByRole('tab', {name: tabRe}).first().click(); await idle(page); await sleep(800);
            const row = page.locator('tr.gridRow:visible').filter({hasText: title}).first();
            if (!(await row.count())) { await snap(page, `91-no-legacy-row-${title.replace(/ /g, '-')}`); return 'no row'; }
            await row.locator('a.show_extras').first().click(); await sleep(400);
            await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: /^(Delete|Remove)$/}).first().click(); await sleep(800);
            const b = await L.box(page);
            await L.topBox(page).getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1500); await idle(page);
            await snap(page, `91-removed-${title.replace(/ /g, '-')}`);
            return b.map((x) => x.text.slice(0, 200));
        };
        out.removeSeries = await rm('K2 series two', /^Series$/);
        out.removeCategory = await rm('K2 other category', /^Categories$/);
        const h = await I.links(page, app, X.path);
        out.headerAfter = I.names(h.primary).filter((n) => /Series|Category/.test(n));
        await fresh(page, X.path);
        await I.open(page, 'T Series');
        const s = await I.state(page); out.orphan = {type: s.type, boxes: s.boxes};
        await snap(page, '92-orphan-edit');
        out.removeSeries1 = await rm('K2 series one', /^Series$/);
        await fresh(page, X.path);
        await I.open(page);
        out.optionsNoSeries = (await I.state(page)).options;
        await fresh(page, X.path);
        await I.open(page, 'T Series');
        const s2 = await I.state(page); out.orphanNoSeries = {type: s2.type, texts: s2.typeTexts, boxes: s2.boxes};
        await snap(page, '93-orphan-edit-no-series');
        out.dialogs = d.take();
        log('series', out);
    });

    // {OJS} "Subscriptions", "My Subscriptions", "Current Issue", "Archives" with the settings behind them
    if (isOjs) await phase('pay', async ({page, out}) => {
        const read = async (k) => {
            for (const who of ['visitor', 'rd', 'mgr']) {
                if (who === 'visitor') await signOut(page).catch(() => {}); else await as(page, X[who], X.path);
                const h = await I.links(page, app, X.path);
                out[`${k} / ${who}`] = I.names(h.primary).filter((n) => /Subscriptions|Issue|Archives/.test(n));
            }
            await as(page, X.mgr, X.path);
            log(`pay ${k}`, Object.fromEntries(['visitor', 'rd', 'mgr'].map((w) => [w, out[`${k} / ${w}`]])));
        };
        await read('off');
        await as(page, X.mgr, X.path);
        const mode = async (re) => { await I.settings(page, app, X.path, 'distribution', 'access', null); const l = await page.locator('input[name="publishingMode"]').evaluateAll((e) => e.map((x) => (x.closest('label') || x.parentElement).innerText.trim())); await page.locator('input[name="publishingMode"]').nth(l.findIndex((x) => re.test(x))).check({force: true}); return I.saveForm(page, 'input[name="publishingMode"]'); };
        out.modeSub = await mode(/require subscriptions/);
        await read('subscription mode, payments off');
        await I.settings(page, app, X.path, 'distribution', 'payments', null);
        await page.locator('input[name="paymentsEnabled"]').first().check({force: true}); await sleep(600);
        await page.locator('select[name="currency"]').first().selectOption({label: 'US Dollar'});
        out.paySaveNoPlugin = await I.saveForm(page, 'input[name="paymentsEnabled"]');
        await snap(page, '95-payments-no-plugin');
        await read('payments enabled, no way to pay chosen');
        await I.settings(page, app, X.path, 'distribution', 'payments', null);
        await page.locator('select[name="paymentPluginName"]').first().selectOption({label: 'Manual Fee Payment'}); await sleep(700);
        const ins = page.locator('textarea[name*="manualInstructions"], input[name*="manualInstructions"]').first();
        if (await ins.count()) await ins.fill('K2 instructions');
        out.paySave = await I.saveForm(page, 'input[name="paymentsEnabled"]');
        await snap(page, '96-payments-set-up');
        await read('payments set up, subscription mode');
        for (const [who, t] of [['visitor', 'Subscriptions'], ['rd', 'Subscriptions'], ['rd', 'My Subscriptions']]) {
            if (who === 'visitor') await signOut(page).catch(() => {}); else await as(page, X[who], X.path);
            await I.links(page, app, X.path);
            await page.locator('#navigationPrimary').getByRole('link', {name: `T ${t}`, exact: true}).click(); await sleep(500);
            out[`pressed ${who} ${t}`] = await I.landing(page);
            await snap(page, `97-pressed-${who}-${t.replace(' ', '-')}`);
            log(`pay pressed ${who} ${t}`, out[`pressed ${who} ${t}`]);
        }
        // the other end: a journal that has a subscription type
        if (S.P) {
            await as(page, S.P.mgr, S.P.path);
            await fresh(page, S.P.path);
            out.pMade = (await I.add(page, 'T My Subscriptions', 'My Subscriptions')).notices.map((n) => n.text);
            await fresh(page, S.P.path);
            await openMenu(page, PRIMARY);
            await drag(page, 'T My Subscriptions', 'Unassigned', {before: 'About'});
            out.pSaved = (await L.save(page)).notices.map((n) => n.text);
            await as(page, S.P.rd, S.P.path);
            await I.links(page, app, S.P.path);
            await page.locator('#navigationPrimary').getByRole('link', {name: 'T My Subscriptions', exact: true}).click(); await sleep(500);
            out['pressed rd My Subscriptions, a type exists'] = await I.landing(page);
            await snap(page, '97-pressed-rd-My-Subscriptions-with-type');
            log('pay pressed with a type', [out.pMade, out.pSaved, out['pressed rd My Subscriptions, a type exists']]);
        }
        await as(page, X.mgr, X.path);
        out.modeOpen = await mode(/open access/);
        await read('payments set up, open access');
        out.modeNone = await mode(/will not be used/);
        await read('payments set up, not published online');
        log('pay saves', {modeSub: out.modeSub, noPlugin: out.paySaveNoPlugin, set: out.paySave, open: out.modeOpen, none: out.modeNone});
    });

    // A5, A6: the empty "About the Journal", and where the privacy statement and the contact are
    await phase('places', async ({page, out}) => {
        await as(page, X.mgr, X.path);
        for (const [k, sec, topTab] of [['Settings > context', 'context', null], ['Website > Setup', 'website', 'setup'], ['Workflow > Submission', 'workflow', 'submission']]) {
            await I.settings(page, app, X.path, sec, topTab, null);
            out[k] = (await page.locator('[role="tab"]').filter({visible: true}).allInnerTexts()).map((t) => t.trim());
            await snap(page, `98-place-${sec}`);
        }
        await I.settings(page, app, X.path, 'context', 'contact', null);
        out.contactPage = (await I.landing(page)).h1;
        out.sideSettings = await page.getByRole('navigation', {name: 'Site Navigation'}).evaluate((n) => { const g = [...n.querySelectorAll('[role="button"][aria-controls]')].find((e) => /Settings/.test(e.textContent)); const r = g && document.getElementById(g.getAttribute('aria-controls')); return r ? [...r.querySelectorAll('[role="treeitem"]')].map((x) => x.textContent.trim()) : null; });
        await signOut(page).catch(() => {});
        const h = await I.links(page, app, X.path);
        out.about = h.primary.filter((n) => n.title === 'T About');
        await page.goto(ctxUrl(app, X.path, '/about')); await idle(page);
        out.aboutPage = await I.landing(page);
        await snap(page, '99-about-empty');
        log('places', out);
    });

    // A14: the site's item window, and what each offered type does in the site's header (undone at the end)
    await phase('site', async ({page, out, d}) => {
        await as(page, 'admin');
        await openNav(page, app, 'index');
        const before = await grids(page); out.before = before.items.rows;
        await I.open(page);
        const s = await I.state(page);
        out.options = s.options.slice(1); out.langBoxes = s.langBoxes; out.heading = s.heading; out.buttons = [s.formButtons, s.windowButtons];
        await snap(page, 's0-site-add-item', {state: s});
        const extra = {'Custom Page': {path: 'k2-site-page'}, 'Remote URL': {'remoteUrl[en]': 'https://pkp.sfu.ca/'}};
        out.made = {};
        try {
            for (const t of out.options) { await openNav(page, app, 'index'); out.made[t] = I.short(await I.add(page, `S ${t}`, t, extra[t] || {})).notices; }
            await openNav(page, app, 'index');
            await openMenu(page, null);
            await L.titleBox(page).fill('K2 site menu'); await L.areaList(page).selectOption('primary');
            await drag(page, `S ${out.options[0]}`, 'Unassigned', {panel: 'Assigned'});
            for (const t of out.options.slice(1)) { const r = await drag(page, `S ${t}`, 'Unassigned', {before: `S ${out.options[0]}`}); if (!r.landed) (out.missed ||= []).push(t); }
            out.assigned = brief(await panels(page)).assigned;
            out.menuSaved = (await L.save(page)).notices.map((n) => n.text);
            for (const who of ['admin', 'visitor']) {
                if (who === 'visitor') await signOut(page).catch(() => {});
                const h = await I.links(page, app, 'index');
                out[`header ${who}`] = Object.fromEntries((h.primary || []).map((n) => [n.title, String(n.href).replace(/^https?:\/\/127\.0\.0\.1:\d+/, '')]));
                await snap(page, `s1-site-header-${who}`);
            }
            await page.route('https://pkp.sfu.ca/**', (r) => r.fulfill({contentType: 'text/html', body: '<h1>outside</h1>'}));
            out.pressed = {};
            const press = async (who, list) => {
                for (const t of list) {
                    await I.links(page, app, 'index');
                    await page.locator('#navigationPrimary').getByRole('link', {name: `S ${t}`, exact: true}).click().catch((e) => { out.pressed[`${who} ${t} error`] = String(e).slice(0, 150); });
                    await sleep(400);
                    out.pressed[`${who} ${t}`] = await I.landing(page);
                    if (['About', 'Submissions', 'Catalog', 'My Subscriptions'].includes(t)) await snap(page, `s2-site-pressed-${who}-${t.replace(' ', '-')}`);
                }
            };
            await press('visitor', Object.keys(out['header visitor']).map((x) => x.replace(/^S /, '')));
            await as(page, 'admin');
            await press('admin', Object.keys(out['header admin']).map((x) => x.replace(/^S /, '')).filter((t) => ['About', 'Editorial Masthead', 'Submissions', 'Catalog', 'New Releases', 'Subscriptions', 'My Subscriptions', 'Search'].includes(t)));
            const rd = X.rd;                                                // someone signed in who holds a role in a journal alone
            await as(page, rd, X.path);
            await press('reader', ['About', 'Submissions', isOmp ? 'Catalog' : 'Editorial Masthead']);
        } finally {
            await as(page, 'admin');
            await openNav(page, app, 'index');
            const g = await grids(page);
            if (g.menus.rows.some((m) => m.title === 'K2 site menu')) await removeRow(page, 'menus', 'K2 site menu', 'OK');
            for (const t of g.items.rows.filter((x) => /^S /.test(x))) { await openNav(page, app, 'index'); await removeRow(page, 'items', t, 'OK'); }
            await openNav(page, app, 'index');
            out.after = await grids(page);
        }
        log('site', {options: out.options, langBoxes: out.langBoxes, missed: out.missed, menuSaved: out.menuSaved, admin: out['header admin'], visitor: out['header visitor'], after: out.after.items.rows, menusAfter: out.after.menus.rows.length});
        for (const [k, v] of Object.entries(out.pressed || {})) log(`site pressed ${k}`, v);
    });
});
