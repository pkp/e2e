// U08 claim check I1224 (housekeeping 2026-12-24): what the 3.5 build-out saw, driven on main, on OJS, OMP
// and OPS: seven rows of docs/tracking/incidentals.md for docs/specs/U08-navigation-menus-and-site-chrome.md
// (Fields "URL", Rules 1b, 11, 11a, 26, 27, 29, 30a; register A3, A7, A13, A14, A18, A22) and
// docs/specs/U54-roles-configuration.md (Rule 18, A11).
// Entry script; it needs lib.js beside it, ../K2/lib.js and ../K4/lib.js (helpers, not run by themselves)
// and no other script. No assertions: every screen is saved with screen() as <part>-<name>-<run>-<app>.json,
// what a part read is in facts-<part>-<run>-<app>.json; a step that fails is under `errors` and the part
// goes on. Each part seeds its own scratch contexts (tag prefix u08i24) and reads no other part's file.
//
// Re-run, one part per call, each part twice (PROBE_RUN=r1, then r2):
//   PROBE_FEATURE=U08 PROBE_AGENT=ccI1224 PROBE_RUN=r1 PART=<part> bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <app> shared/playwright/checks/U08/I1224/i1224.js
//   `site` changes the site's own menus for some minutes and puts them back: under `bin/app-lock.sh exclusive <app>`
// PART (comma-separated; the default is all but site and more):
//   refuse    row 1: "Remote URL" with an accented host, an accented path, a space before, after, inside; the controls
//   item      Rule 11: an item added, dragged into a menu, renamed; A13: every type's description; every "Notice"
//   leave     row 2: the item window closed (back arrow, Escape, a press beside it) and the page left, per state
//   empty     an empty "Title", "URL" and "Path": the refusal in the window, then the window closed and the page left
//   skip      row 3: the two skip links with and without a side menu
//   header    Rules 27a, 27b per level
//   switcher  row 4: each level and mixed roles choose another journal; admin from the pages Rule 29a names
//   french    A7: the narrow header with French under "UI" alone and under "Forms" too
//   files     A3's report: a submission file's address and a library file's opened by who may not
//   denied    Rule 26: message pages, the access-denied page, addresses with no page, the site-level settings address
//   adm       A22, Rule 30a: admin left with Reader; every editorial page; submissions with a reviewer [OJS OMP]
//   roles     row 7 (U54): the manager role's row and window; "OK" in it on a context where the row is not the first
//   more      Rule 11a: a side-menu entry pressed beside the open item window; Rule 1b: the site menu's "Edit" and "Add Menu", read only
//   site      row 5 (A14): one item of every type in the site's header, pressed by a visitor, admin and a Reader
const {forEachApp, launch, loc, note, tag, sql} = require('../../../probe');
const L = require('./lib.js');
const N = require('../K4/lib.js');
const {M, T, sleep, flat, rel, as, idle, screen, shot, record} = L;

const ALL = ['refuse', 'item', 'leave', 'empty', 'skip', 'header', 'switcher', 'french', 'files', 'denied', 'adm', 'roles'];
const PARTS = (process.env.PART || ALL.join(',')).split(',').map((s) => s.trim()).filter(Boolean);
const PRIMARY = 'Primary Navigation Menu', USERMENU = 'User Navigation Menu';

forEachApp(async (app) => {
    const ojs = app.name === 'ojs', omp = app.name === 'omp', ops = app.name === 'ops';
    const PK = app.contextPath;
    const at = (ctx, p = '') => app.url(`/index.php/${ctx}${p}`);
    const parts = {};

    /** One account per permission level the app has: [key, role key]. */
    const LEVELS = ops
        ? [['mgr', 'manager'], ['se', 'sectionEditor'], ['as', 'editorialBoardMember'], ['au', 'author'], ['rd', 'reader']]
        : [['mgr', 'manager'], ['ed', 'editor'], ['se', 'sectionEditor'], ['as', 'copyeditor'], ['rv', 'externalReviewer'], ['au', 'author'], ['rd', 'reader'], ...(ojs ? [['sm', 'subscriptionManager']] : [])];
    const seed = async (sfx, users, extra = {}) => {
        const t = tag(`u08i24${sfx}`);
        const {context = {}, ...rest} = extra;
        const c = await app.api.createContext({tag: t, context: {name: `U08 I24 ${sfx} ${t}`, acronym: 'I24', ...context}, users: Object.entries(users).map(([k, r]) => ({username: t + k, roles: [].concat(r)})), ...rest});
        return {t, path: c.path, id: c.contextId, name: `U08 I24 ${sfx} ${t}`, c, ...Object.fromEntries(Object.keys(users).map((k) => [k, t + k]))};
    };

    for (const part of PARTS) {
        const {page, close} = await launch(app);
        await page.setViewportSize({width: 1280, height: ['refuse', 'item', 'leave', 'empty', 'site'].includes(part) ? 1800 : 900});
        const d = L.watchDialogs(page);
        const facts = {part, startedAt: new Date().toISOString(), errors: []};
        const errs = [];
        page.on('console', (m) => { if (m.type() === 'error') errs.push(flat(m.text(), 200)); });
        page.on('pageerror', (e) => errs.push(`pageerror ${flat(e.message, 200)}`));
        const snap = async (name, png = true) => { const s = await screen(page); record(`${part}-${name}`, s); if (png) await shot(page, `${part}-${name}`).catch(() => {}); return s; };
        const step = async (name, fn) => {
            errs.length = 0;
            try { facts[name] = await fn(); } catch (e) { facts.errors.push({step: name, error: flat(e.message, 300), url: rel(page.url())}); console.log(`[i1224 ${app.name} ${part}] STEP FAILED ${name}: ${flat(e.message, 300)}`); await snap(`failed-${name}`).catch(() => {}); }
            const te = errs.filter((x) => /pageerror|TypeError|ReferenceError/.test(x));
            if (te.length) (facts.scriptErrors ||= {})[name] = [...new Set(te)].slice(0, 5);
            console.log(`[i1224 ${app.name} ${part}] ${name} ${JSON.stringify(facts[name] ?? null).slice(0, 1500)}`);
            record(`facts-${part}`, facts);
        };
        const visit = async (url) => { const r = await page.goto(url).catch((e) => ({status: () => `failed: ${flat(e.message, 100)}`})); await idle(page).catch(() => {}); return r; };

        // ---------------------------------------------------------------- refuse
        parts.refuse = async () => {
            const S = await seed('rf', {mgr: 'manager'});
            await as(page, S.mgr, S.path);
            const cases = [
                ['plain', 'https://pkp.sfu.ca/'], ['accented host', 'https://bücher.example/'], ['same host in ASCII', 'https://xn--bcher-kva.example/'],
                ['accented path', 'https://pkp.sfu.ca/página'], ['accented path encoded', 'https://pkp.sfu.ca/p%C3%A1gina'],
                ['space before', ' https://pkp.sfu.ca/'], ['space after', 'https://pkp.sfu.ca/ '], ['spaces around', ' https://pkp.sfu.ca/ '],
                ['space inside', 'https://pkp.sfu.ca/my page'], ['no scheme', 'pkp.sfu.ca'], ['empty', ''],
            ];
            for (const [k, v] of cases) await step(`add / ${k}`, async () => {
                await M.openNav(page, app, S.path);
                const r = L.short(await L.add(page, `I24 ${k}`, 'Remote URL', {'remoteUrl[en]': v}));
                await snap(`add-${k.replace(/ /g, '-')}`, ['accented host', 'spaces around'].includes(k));
                await M.openNav(page, app, S.path);
                r.listed = (await M.grids(page)).items.rows.includes(`I24 ${k}`);
                return r;
            });
            await loc(page, 'Navigation tab: Add item', page.getByRole('link', {name: 'Add item', exact: true}));
            for (const [k, v] of cases.filter(([k]) => /^(accented host|space after)$/.test(k))) await step(`edit / ${k}`, async () => {
                await M.openNav(page, app, S.path);
                await L.open(page, 'I24 plain');
                await L.field(page, 'remoteUrl[en]').fill(v);
                const r = L.short(await L.save(page));
                await M.openNav(page, app, S.path);
                await L.open(page, 'I24 plain');
                r.storedAfter = await L.field(page, 'remoteUrl[en]').inputValue();
                return r;
            });
            // what the browser itself makes of the same addresses, typed in its address bar
            await step('as a browser reads them', async () => page.evaluate((c) => Object.fromEntries(c.map(([k, v]) => { try { return [k, new URL(v).href]; } catch (e) { return [k, 'not an address']; } })), cases));
        };

        // ---------------------------------------------------------------- item
        parts.item = async () => {
            const S = await seed('it', {mgr: 'manager'});
            await as(page, S.mgr, S.path);
            await step('descriptions', async () => {
                await M.openNav(page, app, S.path);
                await L.open(page);
                const st = await L.state(page), o = {};
                await snap('add-item');
                for (const t of st.options.slice(1)) { await L.setType(page, t); o[t] = (await L.state(page)).typeTexts; if (/Archives|About/.test(t)) await snap(`type-${t}`); }
                return o;
            });
            for (const menu of [PRIMARY, USERMENU]) await step(`notices ${menu}`, async () => {
                await M.openNav(page, app, S.path);
                await M.openMenu(page, menu);
                await snap(`menu-${menu.split(' ')[0]}`);
                const o = {};
                for (const i of (await M.panels(page)).assigned.items) for (const kind of i.icons.map((x) => x.kind)) {
                    const b = M.panelItem(page, 'assigned', i.title).locator('button[title]');
                    const idx = i.icons.findIndex((x) => x.kind === kind);
                    await b.nth(idx).click();
                    const box = page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').filter({hasText: 'Notice'}).last();
                    await box.getByRole('button', {name: 'OK', exact: true}).waitFor({timeout: 6000});
                    o[`${i.title} ${kind}`] = flat(await box.innerText(), 600);
                    if (/^About$/.test(i.title)) await snap(`notice-${i.title}-${kind}`);
                    await box.getByRole('button', {name: 'OK', exact: true}).click();
                    await sleep(700);
                }
                return o;
            });
            await step('rule 11', async () => {
                const o = {};
                await M.openNav(page, app, S.path);
                o.added = L.short(await L.add(page, 'I24 link', 'Remote URL', {'remoteUrl[en]': 'https://pkp.sfu.ca/one'}));
                o.listed = (await M.grids(page)).items.rows.includes('I24 link');
                for (const m of [PRIMARY, USERMENU]) { await M.openNav(page, app, S.path); await M.openMenu(page, m); o[`waits in ${m}`] = (await M.panels(page)).unassigned.items.some((i) => i.title === 'I24 link'); }
                await M.openNav(page, app, S.path); await M.openMenu(page, PRIMARY);
                o.assigned = await M.assignTop(page, 'I24 link'); o.menuSaved = await M.saveMenu(page);
                await visit(at(S.path)); o.header1 = (await L.frame(page)).primary.filter((i) => /I24/.test(i.title));
                await M.openNav(page, app, S.path); await L.open(page, 'I24 link');
                await L.field(page, 'title[en]').fill('I24 renamed'); await L.field(page, 'remoteUrl[en]').fill('https://pkp.sfu.ca/two');
                o.updated = L.short(await L.save(page));
                await visit(at(S.path)); o.header2 = (await L.frame(page)).primary.filter((i) => /I24/.test(i.title));
                await snap('header-renamed');
                return o;
            });
        };

        // ---------------------------------------------------------------- leave
        parts.leave = async () => {
            const S = await seed('lv', {mgr: 'manager'});
            await as(page, S.mgr, S.path);
            const NAME = 'I24 kept text';
            await step('seed page', async () => { await M.openNav(page, app, S.path); return L.short(await L.add(page, 'I24 page', 'Custom Page', {path: 'i24-page'})); });
            const caret = async (text) => { await L.field(page, 'title[en]').click(); await page.keyboard.press('End'); await page.keyboard.type(text); };
            const refuse = async (type, boxes) => { await L.field(page, 'title[en]').fill(NAME); if (type) await L.setType(page, type); for (const [k, v] of Object.entries(boxes)) await L.field(page, k).fill(v); const r = await L.save(page, {wait: 1500}); if (!r.open) throw new Error('the save was not refused'); return r.notices.map((n) => n.text); };
            const badUrl = () => refuse('Remote URL', {'remoteUrl[en]': 'pkp.sfu.ca'});
            const states = {
                untouched: async () => {},
                typed: async () => { await L.field(page, 'title[en]').fill(NAME); await L.field(page, 'title[en]').press('Tab'); },
                typedCaret: async () => { await caret(NAME); },
                refusedEmptyTitle: async () => { await L.field(page, 'title[en]').fill(''); await L.setType(page, 'Remote URL'); await L.field(page, 'remoteUrl[en]').fill('https://pkp.sfu.ca/x'); await L.saveBtn(page).click(); await sleep(1500); return (await L.state(page)).errors; },
                refusedNoType: () => refuse(null, {}),
                refusedUrl: badUrl,
                refusedPath: () => refuse('Custom Page', {path: 'my page'}),
                refusedPathUsed: () => refuse('Custom Page', {path: 'i24-page'}),
                refusedThenTyped: async () => { await badUrl(); await L.field(page, 'title[en]').fill(NAME + ' 2'); await L.field(page, 'title[en]').press('Tab'); },
                refusedThenCaret: async () => { await badUrl(); await caret(' more'); },
            };
            const editStates = ['refusedEmptyTitle', 'refusedUrl', 'refusedThenTyped', 'refusedThenCaret'];
            for (const how of ['add', 'edit']) for (const st of how === 'add' ? Object.keys(states) : editStates) for (const way of Object.keys(L.WAYS)) {
                await step(`${how} / ${st} / ${way}`, async () => {
                    const r = {};
                    for (const answer of ['dismiss', 'accept']) {
                        await M.openNav(page, app, S.path);
                        await L.open(page, how === 'edit' ? 'I24 page' : null);
                        const said = await states[st]();
                        if (answer === 'dismiss' && way === 'back') await snap(`${how}-${st}`, how === 'add');
                        d.take(); d.answer = answer;
                        await L.WAYS[way](page);
                        await sleep(1000);
                        const open = await L.isOpen(page);
                        r[answer] = {asked: d.take(), open, title: open ? await L.field(page, 'title[en]').inputValue() : null, ...(said ? {said} : {})};
                        if (!r[answer].asked.length) { await snap(`${how}-${st}-${way}-unasked`, false); break; }
                    }
                    d.answer = 'accept';
                    return r;
                });
            }
            const dest = at(S.path, '/management/settings/workflow');
            for (const st of Object.keys(states)) for (const [k, go] of [['typed address', () => page.goto(dest)], ['reload', () => page.reload()]]) {
                await step(`page / ${st} / ${k}`, async () => {
                    await M.openNav(page, app, S.path); await L.open(page); await states[st]();
                    d.take(); await go(); await idle(page);
                    return {asked: d.take().map((x) => x.split(':')[0]), at: rel(page.url())};
                });
            }
            await step('closed first, then left', async () => {
                const o = {};
                for (const st of ['untouched', 'typed', 'refusedUrl']) {
                    await M.openNav(page, app, S.path); await L.open(page); await states[st]();
                    d.take(); await L.WAYS.back(page); await sleep(3000);
                    const closing = d.take(), open = await L.isOpen(page);
                    await page.goto(dest); await idle(page);
                    o[st] = {closing, open, leaving: d.take()};
                }
                await M.openNav(page, app, S.path);
                o.items = (await M.grids(page)).items.rows;
                return o;
            });
        };

        // ---------------------------------------------------------------- empty
        parts.empty = async () => {
            const S = await seed('em', {mgr: 'manager'});
            await as(page, S.mgr, S.path);
            const cases = {title: ['', 'Remote URL', {'remoteUrl[en]': 'https://pkp.sfu.ca/x'}], url: ['I24 empty', 'Remote URL', {}], path: ['I24 empty', 'Custom Page', {}]};
            const fill = async ([title, type, boxes]) => { await M.openNav(page, app, S.path); await L.open(page); await L.field(page, 'title[en]').fill(title); await L.setType(page, type); for (const [k, v] of Object.entries(boxes)) await L.field(page, k).fill(v); return L.short(await L.save(page, {wait: 2500})); };
            for (const [k, c] of Object.entries(cases)) await step(k, async () => {
                const o = {};
                for (const way of Object.keys(L.WAYS)) { o.refusal = await fill(c); if (way === 'back') await snap(`refused-${k}`); d.take(); d.answer = 'dismiss'; await L.WAYS[way](page); await sleep(1000); o[way] = {asked: d.take(), open: await L.isOpen(page)}; d.answer = 'accept'; }
                await fill(c); d.take(); await page.goto(at(S.path, '/management/settings/workflow')); await idle(page); o['typed address'] = d.take();
                return o;
            });
        };

        // ---------------------------------------------------------------- skip
        /** Tab to the n-th skip link, press Enter: what was shown, where the focus went, what the next Tab reaches. */
        const skipLinks = async (url, name) => {
            const o = {};
            for (const n of [1, 2]) {
                await page.goto('about:blank'); await visit(url);
                if (n === 1) o.at = rel(page.url());
                o.sideMenu = await page.locator('nav#app-nav, #app-nav').count();
                for (let i = 0; i < n; i++) await page.keyboard.press('Tab');
                await sleep(300);
                const f = await page.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(); return {tag: e.tagName, text: e.textContent.trim().slice(0, 60), shown: r.width > 2 && r.height > 2, offered: [...e.parentElement.querySelectorAll('button')].map((b) => b.textContent.trim())}; });
                await snap(`${name}-tab${n}`, true);
                await page.keyboard.press('Enter'); await sleep(500);
                const where = () => page.evaluate(() => { const e = document.activeElement; return `${e.tagName}${e.id ? '#' + e.id : ''} ${(e.getAttribute('aria-label') || e.textContent).trim().replace(/\s+/g, ' ').slice(0, 40)}`; });
                const after = await where();
                await page.keyboard.press('Tab'); await sleep(200);
                o[`press ${n}`] = {...f, focusAfterEnter: after, nextTab: await where(), url: rel(page.url())};
            }
            return o;
        };
        parts.skip = async () => {
            const S = await seed('sk', {mgr: 'manager', rd: 'reader', ...(ojs ? {sm: 'subscriptionManager'} : {})});
            const C = await seed('sc', {rd: 'reader', ...(ojs ? {sm: 'subscriptionManager'} : {})}, {disableSubmissions: true});
            await as(page, S.mgr, S.path);
            await step('control: manager, settings', () => skipLinks(at(S.path, '/management/settings/website'), 'control-manager'));
            await as(page, S.rd, S.path);
            await step('control: reader, profile, with a side menu', () => skipLinks(at(S.path, '/user/profile'), 'control-reader'));
            await step('no role: reader of another journal, profile', () => skipLinks(at(C.path, '/user/profile'), 'norole-profile'));
            await step('no role: the site profile', () => skipLinks(at('index', '/en/user/profile'), 'site-profile'));
            await as(page, C.rd, C.path);
            await step('reader, "Disable Submissions" on', () => skipLinks(at(C.path, '/user/profile'), 'reader-nothing-offered'));
            if (ojs) { await as(page, C.sm, C.path); await step('subscription manager, "Disable Submissions" on', () => skipLinks(at(C.path, '/user/profile'), 'subs-nothing-offered')); }
            await as(page, 'author.alex', PK);
            await step('no role: the seeded Author, profile', () => skipLinks(at(S.path, '/user/profile'), 'norole-author'));
            await as(page, 'admin');
            for (const [k, p] of [['administration', '/en/admin'], ['hosted journals', '/en/admin/contexts'], ['site settings', '/en/admin/settings'], ['system information', '/en/admin/systemInfo']]) await step(`admin, ${k}`, () => skipLinks(at('index', p), `admin-${k.replace(/ /g, '-')}`));
        };

        // ---------------------------------------------------------------- header
        parts.header = async () => {
            const users = Object.fromEntries(LEVELS);
            const S = await seed('hd', users);
            const pages = {mgr: ['/dashboard/editorial', '/management/settings/website', '/management/tools', '/stats/publications/publications'], ed: ['/dashboard/editorial'], se: ['/dashboard/editorial'], as: ['/dashboard/editorial'], rv: ['/dashboard/reviewAssignments'], au: ['/dashboard/mySubmissions', '/submission'], rd: [], sm: []};
            for (const [k] of LEVELS) await step(k, async () => {
                await as(page, S[k], S.path);
                const o = {};
                for (const p of [...pages[k], '/user/profile']) { await visit(at(S.path, p)); const h = await N.edHeader(page); await snap(`${k}${p.replace(/\W+/g, '-')}`, false); o[p] = {at: rel(page.url()), text: h.text, order: h.order, title: h.title, help: h.help, tasks: h.tasks, initials: h.initials, skip: h.skip}; }
                return o;
            });
            await step('admin at the site', async () => { await as(page, 'admin'); const o = {}; for (const p of ['/en/admin', '/en/admin/settings', '/en/admin/contexts']) { await visit(at('index', p)); const h = await N.edHeader(page); await snap(`site${p.replace(/\W+/g, '-')}`, false); o[p] = {text: h.text, order: h.order, title: h.title, help: h.help}; } return o; });
            await step('the "i" icon and the name pressed', async () => {
                await as(page, S.mgr, S.path); await visit(at(S.path, '/dashboard/editorial'));
                const pop = page.context().waitForEvent('page', {timeout: 10_000}).catch(() => null);
                await page.getByRole('banner').getByRole('link', {name: 'Help', exact: true}).click();
                const p = await pop; const o = {newTab: !!p};
                if (p) { await p.waitForLoadState('domcontentloaded', {timeout: 10_000}).catch(() => {}); o.url = p.url(); await p.close().catch(() => {}); }
                await page.locator('header.app__header a.app__contextTitle').click(); await page.waitForLoadState('load'); await idle(page); await sleep(500);
                o.name = {url: rel(page.url()), title: await page.title()};
                return o;
            });
        };

        // ---------------------------------------------------------------- switcher
        parts.switcher = async () => {
            const same = Object.fromEntries(LEVELS);
            const C = await seed('c', {...same, x1: 'author', x2: 'reader'});
            const D = await app.api.createContext({tag: `${C.t}d`, context: {name: `U08 I24 D ${C.t}`, acronym: 'I24D'}, users: [...LEVELS.map(([k, r]) => ({username: C[k], roles: [r]})), {username: C.x1, roles: ['reader']}, {username: C.x2, roles: ['author']}, {username: `${C.t}only`, roles: ['reader']}]});
            const target = `U08 I24 D ${C.t}`;
            const choose = async (name, from) => {
                await visit(at(C.path, from));
                const o = {from: rel(page.url())};
                const sw = await N.openSwitcher(page);
                o.present = sw.present; o.listed = sw.entries && (sw.entries.length > 10 ? sw.entries.length : sw.entries.map((e) => e.text.replace(C.t, '')));
                await snap(`${name}-open`, o.listed && o.listed.length < 10);
                const a = page.locator('header.app__header .app__contexts a').getByText(target, {exact: true}).first();
                if (!sw.present || !(await a.count())) return {...o, absent: true};
                o.href = rel(await a.getAttribute('href'));
                await a.click();
                await page.waitForURL((u) => rel(u.href) !== o.from, {timeout: T}).catch(() => { o.stayed = true; });
                await page.waitForLoadState('load').catch(() => {}); await idle(page); await sleep(400);
                o.to = rel(page.url()); o.title = await page.title();
                o.h1 = (await page.locator('h1').allInnerTexts()).map((x) => flat(x, 80));
                o.main = flat(await page.locator('.pkp_structure_main, main').first().innerText().catch(() => ''), 160);
                await snap(`${name}-landed`);
                return o;
            };
            /** Where the same user lands after signing in on the chosen journal's own login page. */
            const landing = async (u) => { await as(page, u, D.path); return {url: rel(page.url()), title: await page.title()}; };
            for (const [k, u] of [...LEVELS.map(([k]) => [k, C[k]]), ['author here, reader there', C.x1], ['reader here, author there', C.x2], ['no role here, reader there', `${C.t}only`]]) {
                await step(k, async () => { await as(page, u, C.path); return {pressed: await choose(k.replace(/\W+/g, '-'), '/user/profile'), signedIn: await landing(u)}; });
            }
            await step('one journal: no control', async () => { await as(page, 'sectioneditor.ana', PK); await visit(at(PK, '/dashboard/editorial')); return N.openSwitcher(page); });
            const starts = ['/dashboard/editorial', '/management/settings/context', '/management/settings/website', '/management/settings/access', '/management/settings/announcements', '/management/settings/institutions', '/management/tools', '/stats/publications/publications', '/dois', '/submission', '/user/profile', ...(ojs ? ['/manageIssues', '/payments'] : []), ...(omp ? ['/manageCatalog'] : [])];
            await as(page, 'admin');
            for (const p of starts) await step(`admin from ${p}`, () => choose(`admin${p.replace(/\W+/g, '-')}`, p));
        };

        // ---------------------------------------------------------------- french
        parts.french = async () => {
            const U = await seed('fu', {rd: 'reader'}, {context: {supportedLocales: ['en', 'fr_CA']}});
            const F = await seed('ff', {rd: 'reader'}, {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}});
            const read = async (url, name) => {
                await page.setViewportSize({width: 375, height: 800});
                await visit(url);
                const b = page.locator('.pkp_site_nav_toggle');
                await snap(`${name}-folded`);
                const o = {name: await b.evaluate((e) => e.textContent.trim()), byRole: await page.getByRole('button', {name: 'Open Menu', exact: true}).count()};
                await b.click(); await sleep(500);
                await snap(`${name}-open`);
                const f = await L.frame(page);
                Object.assign(o, {lang: f.lang, toggle: f.toggle, primary: L.names(f.primary), user: L.names(f.user), search: f.search, skip: f.skip, stillNamed: await b.evaluate((e) => e.textContent.trim())});
                await page.setViewportSize({width: 1280, height: 900}); await sleep(300);
                o.wideToggleShown = (await L.frame(page)).toggle.shown;
                return o;
            };
            for (const [who, uu, uf] of [['signed out', null, null], ['reader', U.rd, F.rd]]) {
                const w = who.replace(' ', '');
                await as(page, uu, U.path);
                await step(`${who}: "UI" alone`, () => read(at(U.path, '/fr_CA'), `${w}-ui`));
                await step(`${who}: "UI" alone, English`, () => read(at(U.path, '/en'), `${w}-ui-en`));
                await as(page, uf, F.path);
                await step(`${who}: "UI" and "Forms"`, () => read(at(F.path, '/fr_CA'), `${w}-forms`));
                await step(`${who}: the seeded journal`, () => read(at(PK, '/fr_CA'), `${w}-seeded`));
                await step(`${who}: the site`, () => read(at('index', '/fr_CA'), `${w}-site`));
            }
        };

        // ---------------------------------------------------------------- files
        parts.files = async () => {
            const users = {...Object.fromEntries(LEVELS), au2: 'author'};
            const S = await seed('fl', users, {libraryFiles: [{name: 'I24 guide', type: 'Other', publicAccess: false}, {name: 'I24 open guide', type: 'Other', publicAccess: true}]});
            const s = await app.api.createSubmission({tag: `${S.t}s`, context: S.path, submitter: S.au, title: `I24 file ${S.t}`, ...(ops ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]})});
            let url;
            await step('address', async () => {
                await as(page, S.mgr, S.path);
                await visit(at(S.path, `/dashboard/editorial?workflowSubmissionId=${s.submissionId}`));
                if (ops) { await page.getByRole('dialog').first().getByRole('link', {name: 'Galleys', exact: true}).last().click(); await idle(page); await sleep(800); await snap('galleys'); }
                const a = page.locator('a[href*="download-file"], a[href*="downloadFile"], [role="dialog"] a[href*="/files/"], [role="dialog"] a[href*="/view/"]').first();
                await a.waitFor({timeout: T}); await snap('workflow');
                url = await a.evaluate((e) => e.href);
                return {link: flat(await a.innerText()), url: rel(url)};
            });
            const openIt = async (u, name) => {
                let dl = null; const on = (x) => { dl = x.suggestedFilename(); }; page.on('download', on);
                await page.goto('about:blank');
                const r = await page.goto(u).catch((e) => ({status: () => null, headers: () => ({}), failed: flat(e.message, 90)}));
                await sleep(700); page.off('download', on);
                if (!dl) await snap(name);
                return {downloaded: dl, status: r.status(), type: r.headers()['content-type'], at: rel(page.url()).split('?')[0], title: await page.title(), body: dl ? null : flat(await page.locator('body').innerText().catch(() => ''), 300)};
            };
            for (const [k, u] of [['signed out', null], ...Object.keys(users).map((k) => [k, S[k]]), ['admin', 'admin']]) {
                await step(`submission file: ${k}`, async () => { await as(page, u, S.path); return openIt(url, `submission-file-${k.replace(' ', '')}`); });
                await step(`library files: ${k}`, async () => { const o = {}; for (const [i, n] of [[0, 'closed'], [1, 'open']]) o[n] = await openIt(at(S.path, `/libraryFiles/downloadPublic/${S.c.libraryFiles[i].id}`), `library-${n}-${k.replace(' ', '')}`); return o; });
            }
        };

        // ---------------------------------------------------------------- denied
        parts.denied = async () => {
            const S = await seed('dn', Object.fromEntries(LEVELS));
            const Z = await seed('dz', {rd: 'reader'});
            const read = async (url, name) => { const r = await visit(url); await snap(name, /signedout|rd-settings/.test(name)); const f = await L.frame(page); return {status: r.status(), url: f.url, title: f.title, h1: f.h1, crumbs: f.crumbs, main: f.main, links: f.links, header: f.header, sidebar: f.sidebar, footer: f.footer}; };
            for (const [k] of LEVELS.filter(([k]) => !['mgr', 'ed'].includes(k))) await step(`refused ${k}`, async () => { await as(page, S[k], S.path); return {settings: await read(at(S.path, '/management/settings/context'), `${k}-settings`), admin: await read(at('index', '/en/admin'), `${k}-admin`)}; });
            const missing = {page: '/nosuchpage', about: '/about/nosuchop', announcement: '/announcement/view/999999', announcements: '/announcement',
                ...(ojs ? {article: '/article/view/999999', issue: '/issue/view/999999'} : {}), ...(omp ? {book: '/catalog/book/999999', series: '/catalog/series/nosuch'} : {}), ...(ops ? {preprint: '/preprint/view/999999', category: '/preprints/category/nosuch'} : {})};
            const who = [['signedout', null], ['rd', S.rd], ['au', S.au], ['mgr', S.mgr], ['admin', 'admin']];
            for (const [k, u] of who) await step(`missing ${k}`, async () => { await as(page, u, S.path); const o = {}; for (const [m, p] of Object.entries(missing)) o[m] = await read(at(S.path, `/en${p}`), `${k}-missing-${m}`); return o; });
            for (const [k, u] of who) await step(`site level ${k}`, async () => { await as(page, u, S.path); const o = {}; for (const p of ['context', 'website', 'institutions']) o[p] = await read(at('index', `/en/management/settings/${p}`), `${k}-site-${p}`); return o; });
            await step('password reset', async () => {
                await as(page, null); await visit(at(S.path, '/login/lostPassword'));
                await page.locator('input[name="email"]').fill(`${S.rd}@mail.test`);
                await page.locator('form').filter({has: page.locator('input[name="email"]')}).locator('button[type="submit"]').click(); await page.waitForLoadState('load'); await idle(page);
                await snap('password-reset'); const f = await L.frame(page); return {url: f.url, title: f.title, h1: f.h1, crumbs: f.crumbs, main: f.main, links: f.links};
            });
            await step('registration closed', async () => {
                await as(page, 'admin', Z.path); await visit(at(Z.path, '/management/settings/access#access'));
                await page.getByRole('tab', {name: 'Site Access Options', exact: true}).click().catch(() => {}); await idle(page); await sleep(500);
                await page.locator('input[name="disableUserReg"][value="true"], input[name="disableUserReg"][value="1"]').first().check({force: true});
                await page.locator('form').filter({has: page.locator('input[name="disableUserReg"]')}).first().getByRole('button', {name: 'Save', exact: true}).click();
                const saved = await page.getByRole('status').filter({hasText: /^\s*Saved\s*$/}).first().waitFor({timeout: 8000}).then(() => true, () => false);
                await as(page, null); return {saved, ...(await read(at(Z.path, '/user/register'), 'signedout-registration-closed'))};
            });
            await step('registration complete', async () => {
                await as(page, null); await visit(at(S.path, '/user/register'));
                const f = page.locator('form#register'), u = `${S.t}new`;
                await f.locator('[name="givenName"]').fill('Nia'); await f.locator('[name="familyName"]').fill('I24'); await f.locator('[name="affiliation"]').fill('I24');
                await f.locator('[name="country"]').selectOption('CA'); await f.locator('[name="email"]').fill(`${u}@mail.test`); await f.locator('[name="username"]').fill(u);
                await f.locator('[name="password"]').fill(u + u); await f.locator('[name="password2"]').fill(u + u);
                for (const b of await f.locator('input[name="privacyConsent"]').all()) await b.check();
                await f.locator('button[type="submit"]').click(); await page.waitForLoadState('load'); await idle(page);
                await snap('registration-complete'); const g = await L.frame(page); return {url: g.url, title: g.title, h1: g.h1, crumbs: g.crumbs, main: g.main, links: g.links};
            });
        };

        // ---------------------------------------------------------------- adm
        parts.adm = async () => {
            const S = await seed('ad', {mgr: 'manager', au: 'author', ...(ops ? {} : {rv: 'externalReviewer'})}, {});
            await app.api.createContext({tag: `${S.t}q`, users: [{username: `${S.t}q`, roles: ['reader']}]});
            const sub = async (sfx, title, extra = {}) => app.api.createSubmission({tag: `${S.t}${sfx}`, context: S.path, submitter: S.au, title, ...extra});
            const first = await sub('a', `I24 submitted ${S.t}`);
            if (!ops) await sub('b', `I24 with a reviewer ${S.t}`, {decisions: ['sendExternalReview'], participants: [{username: S.mgr, role: 'manager'}], reviewRounds: [{...(omp ? {stage: 'external'} : {}), reviewers: [{username: S.rv, status: 'accepted'}]}]});
            await sub('p', `I24 published ${S.t}`, {published: true});
            await step('give Reader, end the manager role', async () => {
                await as(page, 'admin', S.path);
                await visit(at(S.path, '/user/profile#roles')); await page.locator('a[href*="roles"], [role="tab"]').filter({hasText: /^\s*Roles\s*$/}).first().click(); await idle(page); await sleep(600);
                const f = page.locator('form#rolesForm');
                await f.locator('label').filter({hasText: /Reader/}).first().click(); await sleep(200);
                const o = {ticked: await f.locator("input[type=checkbox]").evaluateAll((e) => e.map((x) => `${((x.closest("label") || (x.labels && x.labels[0]) || x.parentElement).innerText || "").replace(/\s+/g, " ").trim()}=${x.checked}`))};
                await f.getByRole('button', {name: 'Save', exact: true}).click(); await idle(page); await sleep(800); await snap('profile-roles');
                await visit(at(S.path, '/management/settings/access')); await sleep(800);
                const row = page.locator('tr').filter({hasText: 'admin@mail.test'}).first(); await row.waitFor({timeout: T});
                await row.locator('button').last().click(); await sleep(500);
                await page.getByRole('menuitem', {name: /^Edit$/}).first().click(); await page.waitForURL(/management\/settings\/user\/\d+/, {timeout: 30_000}); await idle(page); await sleep(800);
                await snap('user-edit');
                await page.locator('tr').filter({hasText: /manager/i}).filter({has: page.getByRole('button', {name: /Remove Role/i})}).first().getByRole('button', {name: /Remove Role/i}).click(); await sleep(600);
                const w = page.waitForResponse((r) => r.request().method() !== 'GET' && /\/api\/v1\//.test(r.url()), {timeout: T}).catch(() => null);
                await page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').last().getByRole('button', {name: /^Remove Role$/i}).click();
                const r = await w; await idle(page); await sleep(800); o.removed = r && r.status(); await snap('role-removed');
                return o;
            });
            const pages = [['dashboard', '/dashboard/editorial'], ...(ojs ? [['issues', '/manageIssues']] : []), ...(omp ? [['catalog', '/manageCatalog']] : []), ['tools', '/management/tools'], ['stats', '/stats/publications/publications'], ['settings-context', '/management/settings/context'], ['settings-website', '/management/settings/website'], ['settings-workflow', '/management/settings/workflow'], ['settings-distribution', '/management/settings/distribution'], ['settings-access', '/management/settings/access'], ['announcements', '/management/settings/announcements'], ['dois', '/dois'], ['profile', '/user/profile'], ['administration', null], ['submit', '/submission'], ['tools-after-submit', '/management/tools'], ['dashboard-after-submit', '/dashboard/editorial']];
            await as(page, 'admin');
            const editorial = async (k, p) => {
                await page.goto('about:blank'); errs.length = 0;
                await visit(p === null ? at('index', '/en/admin') : at(S.path, p)); await sleep(1300);
                const o = {at: rel(page.url())};
                o.window = flat(await page.locator('[role="dialog"]:visible').first().innerText({timeout: 800}).catch(() => ''), 200) || null;
                await snap(k, /dashboard|settings-context|submit/.test(k));
                for (let i = 0; i < 6 && await page.getByRole('button', {name: 'OK', exact: true}).count(); i++) { await page.getByRole('button', {name: 'OK', exact: true}).last().click().catch(() => {}); await sleep(600); o.okPresses = i + 1; }
                o.windowsLeft = await page.locator('[role="dialog"]:visible').count();
                o.h1 = (await page.locator('h1').allInnerTexts()).map((x) => flat(x, 80)); o.main = flat(await page.locator('main, .pkp_structure_main').first().innerText().catch(() => ''), 220);
                o.nav = N.navLine(await N.sideNav(page)); o.errors = [...new Set(errs)].slice(0, 6);
                if (/dashboard/.test(k)) o.rows = (await page.locator('main tbody tr').allInnerTexts()).map((x) => flat(x, 120));
                await snap(`${k}-after-ok`, /dashboard/.test(k));
                return o;
            };
            for (const [k, p] of pages) await step(k, () => editorial(k, p));
            await step('search', async () => {
                await editorial('search-start', '/dashboard/editorial');
                const g = page.getByRole('navigation', {name: 'Site Navigation'}); const box = g.getByPlaceholder(/Search submissions/).or(g.getByRole('textbox')).first();
                if (!(await box.isVisible().catch(() => false))) { await g.getByRole('button', {name: /Editor Dashboard/}).first().click(); await sleep(500); }
                await box.fill('I24'); await box.press('Enter'); await sleep(1500); await idle(page);
                await snap('searched');
                return {window: flat(await page.locator('[role="dialog"]:visible').first().innerText({timeout: 800}).catch(() => ''), 160) || null, main: flat(await page.locator('main').innerText().catch(() => ''), 220)};
            });
            await step('a submission by its address', () => editorial('workflow-by-address', `/dashboard/editorial?workflowSubmissionId=${first.submissionId}`));
            if (omp) await step('"View Submission" on the catalog', async () => {
                await editorial('catalog-again', '/manageCatalog');
                await page.getByRole('link', {name: /View Submission/}).first().click(); await page.waitForLoadState('load').catch(() => {}); await idle(page); await sleep(1500); await snap('view-submission-pressed');
                return {at: rel(page.url()), windows: (await page.locator('[role="dialog"]:visible').allInnerTexts()).map((x) => flat(x, 200))};
            });
            await step('control: the manager', async () => { await as(page, S.mgr, S.path); return editorial('manager-dashboard', '/dashboard/editorial?currentViewId=active'); });
        };

        // ---------------------------------------------------------------- roles
        parts.roles = async () => {
            const NAME = ojs ? 'Journal manager' : omp ? 'Press manager' : 'Preprint Server manager';
            const S = {};
            const row = (n) => page.locator('#roleGridContainer tr.gridRow, tr.gridRow').filter({hasText: new RegExp(`^\\s*(Settings\\s*)?${n}\\b`, 'i')}).first();
            const form = page.locator('form#userGroupForm');
            const permit = () => form.getByRole('checkbox', {name: 'Permit changes to Settings'});
            const openRoles = async (user, ctx) => { await as(page, user, ctx); await page.goto('about:blank'); await visit(at(ctx, '/management/settings/access')); await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await idle(page); await sleep(700); };
            const order = async () => (await page.locator('tr.gridRow').evaluateAll((e) => e.map((r) => `${r.innerText.replace(/\s+/g, ' ').trim().slice(0, 60)} | arrow=${!!r.querySelector('a.show_extras, a.hide_extras')}`)));
            const openRole = async (n) => {
                const r = row(n), o = {arrow: await r.locator('a.show_extras').count()};
                if (!o.arrow) return o;
                await r.locator('a.show_extras').first().click(); await sleep(400);
                const ctl = r.locator('xpath=following-sibling::tr[1]');
                o.links = (await ctl.locator('a:visible').allInnerTexts()).map((x) => x.trim()).filter(Boolean);
                await ctl.getByRole('link', {name: 'Edit', exact: true}).click(); await form.waitFor({timeout: T}); await idle(page); await sleep(700);
                o.permit = {ticked: await permit().isChecked(), greyed: await permit().isDisabled()};
                return o;
            };
            const ok = async () => { d.take(); const w = page.waitForResponse((r) => /update-user-group/.test(r.url()), {timeout: T}).then(async (r) => ({http: r.status(), status: await r.json().then((j) => j.status).catch(() => null)})).catch(() => null); await form.getByRole('button', {name: 'OK', exact: true}).click(); const answer = await w; await idle(page); await sleep(900); return {answer, dialogs: d.take(), windowOpen: await form.isVisible().catch(() => false)}; };
            const nav = async (ctx) => { await visit(at(ctx, '/user/profile')); return N.navLine(await N.sideNav(page)); };
            const settings = async (ctx, name) => { await visit(at(ctx, '/management/settings/access')); await snap(name); const f = await L.frame(page); return {url: f.url, h1: f.h1, main: f.main.slice(0, 120)}; };
            await step('as installed', async () => {
                const Z = await seed('ra', {mgr: 'manager', ...(ops ? {} : {two: ['manager', 'editor']})}); const o = {};
                for (const [k, u] of [['manager', Z.mgr], ...(ops ? [] : [['manager and editor', Z.two]]), ['admin', 'admin']]) {
                    await openRoles(u, Z.path); await snap(`list-${k.replace(/ /g, '-')}`); o[k] = {list: await order(), window: await openRole(NAME)};
                    if (o[k].window.arrow) await snap(`own-window-${k.replace(/ /g, '-')}`);
                }
                return o;
            });
            /** "OK" with nothing changed by `u`, the only settings role of whom is `n`; then what everyone has. */
            const okOwn = async (Z, u, n, others, tagName) => {
                const o = {before: {[u.replace(Z.t, '')]: await (as(page, u, Z.path).then(() => nav(Z.path)))}};
                await openRoles(u, Z.path); await snap(`${tagName}-list`); o.window = await openRole(n); await snap(`${tagName}-window`);
                if (!o.window.arrow) return o;
                o.ok = await ok(); o.notices = (await snap(`${tagName}-after-ok`)).notices;
                o.settings = await settings(Z.path, `${tagName}-settings`); o.navNow = await nav(Z.path);
                for (const w of others) { await as(page, w, Z.path); o[`then ${w.replace(Z.t, '')}`] = {nav: await nav(Z.path), settings: await settings(Z.path, `${tagName}-settings-${w.replace(Z.t, '')}`)}; }
                await openRoles('admin', Z.path); o.adminSees = await openRole(n); await snap(`${tagName}-admin-window`);
                if (o.adminSees.arrow && !o.adminSees.permit.ticked) { await permit().check(); o.adminOk = await ok(); await as(page, u, Z.path); o.back = await nav(Z.path); }
                return o;
            };
            // The Roles list keeps the order the rows are stored in (U54 A13). Moving the manager role's row out of
            // the context and back in one database transaction stores it last with every value as before, so that it is not
            // the first row; no screen does this, and no request is made up: the window and its "OK" are the screen's own.
            await step('manager role not the first row: "OK"', async () => {
                const Z = await seed('rb', {mgr: 'manager', mg2: 'manager', ...(ops ? {} : {two: ['manager', 'editor'], ed: 'editor'})});
                const gid = String(await sql(app, `select ug.user_group_id from user_groups ug join user_group_settings s on s.user_group_id = ug.user_group_id where ug.context_id = ${Z.id} and s.setting_name = 'name' and s.locale = 'en' and lower(s.setting_value) = lower('${NAME}')`)).trim();
                const pk = String(await sql(app, `select ${app.contextTables.id} from ${app.contextTables.table} where path = '${PK}'`)).trim();
                await sql(app, `begin; update user_groups set context_id = ${pk} where user_group_id = ${gid}; update user_groups set context_id = ${Z.id} where user_group_id = ${gid}; commit`);
                const o = {};
                if (Z.two) { await openRoles(Z.two, Z.path); o.twoRoles = await openRole(NAME); await snap('two-roles-window'); }
                Object.assign(o, await okOwn(Z, Z.mgr, NAME, [Z.mg2, ...(Z.two ? [Z.two, Z.ed] : [])], 'manager-role'));
                return o;
            });
            if (!ops) await step('control: the Editor\'s own role', async () => { const Z = await seed('rc', {mgr: 'manager', ed: 'editor', ed2: 'editor'}); return okOwn(Z, Z.ed, ojs ? 'Journal editor' : 'Press editor', [Z.ed2, Z.mgr], 'editor-role'); });
        };

        // ---------------------------------------------------------------- more
        parts.more = async () => {
            const S = await seed('mo', {mgr: 'manager'});
            await as(page, S.mgr, S.path);
            await step('a side-menu entry with the item window open', async () => {
                await M.openNav(page, app, S.path); await L.open(page);
                const box = await page.evaluate(() => { const a = [...document.querySelectorAll('nav#app-nav a, #app-nav a, nav a')].find((e) => /^\s*Tools\s*$/.test(e.textContent)); if (!a) return null; const b = a.getBoundingClientRect(); const x = b.left + 14, y = b.top + b.height / 2; const top = document.elementFromPoint(x, y); return {x, y, topIsEntry: a.contains(top), top: `${top.tagName}.${String(top.className).slice(0, 60)}`}; });
                const from = rel(page.url()); d.take(); await page.mouse.click(box.x, box.y); await sleep(1200);
                const asked = d.take(); await snap('side-menu-entry'); return {box, asked, from, at: rel(page.url()), open: await L.isOpen(page)};
            });
            await as(page, 'admin');
            await step('the site menu, "Edit" and "Add Menu"', async () => {
                const o = {};
                await M.openNav(page, app, 'index'); await M.rowAction(page, 'menus', USERMENU, 'Edit'); await M.waitMenuWindow(page); await sleep(600);
                o.edit = flat(await M.menuWindow(page).innerText(), 700); o.title = await M.menuWindow(page).locator('input[type="text"]').first().inputValue(); await snap('site-menu-edit');
                await M.openNav(page, app, 'index'); await page.getByRole('link', {name: 'Add Menu', exact: true}).click(); await M.waitMenuWindow(page); await sleep(600);
                o.add = flat(await M.menuWindow(page).innerText(), 700); await snap('site-menu-add');
                return o;
            });
        };

        // ---------------------------------------------------------------- site
        parts.site = async () => {
            const X = await seed('st', {rd: 'reader', mgr: 'manager'});
            await as(page, 'admin');
            const clean = async () => {
                await M.openNav(page, app, 'index'); const g = await M.grids(page);
                if (g.menus.rows.some((m) => m.title === 'I24 site menu')) await L.removeRow(page, 'menus', 'I24 site menu');
                for (const t of g.items.rows.filter((x) => /^S /.test(x))) { await M.openNav(page, app, 'index'); await L.removeRow(page, 'items', t); }
                await M.openNav(page, app, 'index'); return M.grids(page);
            };
            let options = [], shown = {};
            try {
                await step('the item window', async () => { const g = await clean(); await L.open(page); const s = await L.state(page); options = s.options.slice(1); await snap('add-item'); return {before: g, state: s}; });
                await step('one item of each type', async () => { const o = {}; for (const t of options) { await M.openNav(page, app, 'index'); o[t] = L.short(await L.add(page, `S ${t}`, t, t === 'Custom Page' ? {path: 'i24-site-page'} : t === 'Remote URL' ? {'remoteUrl[en]': 'https://pkp.sfu.ca/'} : {}, {wait: 1500})).notices; } return o; });
                await step('the menu', async () => {
                    await M.openNav(page, app, 'index'); await page.getByRole('link', {name: 'Add Menu', exact: true}).click(); await M.waitMenuWindow(page);
                    const w = M.menuWindow(page); await w.locator('input[type="text"]').first().fill('I24 site menu'); await w.locator('select').first().selectOption({label: 'primary'});
                    const o = {missed: []}; for (const t of options) if (!(await M.assignTop(page, `S ${t}`))) o.missed.push(t);
                    await snap('menu-window'); o.saved = await M.saveMenu(page); return o;
                });
                for (const [k, u] of [['visitor', null], ['reader', X.rd], ['manager', X.mgr], ['admin', 'admin']]) await step(`header ${k}`, async () => { await as(page, u, u && u !== 'admin' ? X.path : undefined); await visit(at('index', '/en/index')); await snap(`header-${k}`); const f = await L.frame(page); shown[k] = f.primary.map((i) => i.title.replace(/^S /, '').replace(/\s*\d+$/, '')); return Object.fromEntries(f.primary.map((i) => [i.title, rel(i.href)])); });
                await page.route('https://pkp.sfu.ca/**', (r) => r.fulfill({contentType: 'text/html', body: '<h1>outside</h1>'}));
                for (const [k, u] of [['visitor', null], ['reader', X.rd], ['manager', X.mgr], ['admin', 'admin']]) await step(`pressed ${k}`, async () => {
                    await as(page, u, u && u !== 'admin' ? X.path : undefined); const o = {};
                    for (const t of (shown[k] || []).filter((x) => !/^Logout/.test(x))) {
                        await visit(at('index', '/en/index'));
                        const a = page.locator('#navigationPrimary > li > a').filter({hasText: new RegExp(`^\\s*S ${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\d*\\s*$`)}).first();
                        const resp = page.waitForResponse((r) => r.request().isNavigationRequest() && r.status() < 300 || r.status() >= 400, {timeout: 10_000}).then((r) => r.status()).catch(() => null);
                        await a.click(); const status = await resp; await page.waitForLoadState('load').catch(() => {}); await idle(page); await sleep(300);
                        const f = await L.frame(page); o[t] = {status, url: f.url, title: f.title, h1: f.h1, main: f.main.slice(0, 200), login: await page.locator('form#login').count()};
                        await snap(`pressed-${k}-${t.replace(/\W+/g, '-')}`, ['About', 'Submissions', 'Editorial Masthead', 'Catalog', 'Archives'].includes(t));
                    }
                    return o;
                });
            } finally {
                await step('put back', async () => { await as(page, 'admin'); const g = await clean(); return {items: g.items.rows, menus: g.menus.rows}; });
            }
        };

        try { await parts[part](); } catch (e) { facts.errors.push({step: 'part', error: flat(e.stack, 600)}); console.log(`[i1224 ${app.name} ${part}] PART ERROR ${flat(e.message, 300)}`); }
        facts.endedAt = new Date().toISOString();
        record(`facts-${part}`, facts);
        console.log(`[i1224 ${app.name} ${part}] DONE errors=${facts.errors.length} scriptErrors=${JSON.stringify(facts.scriptErrors || null)}`);
        await close();
    }
});
