// U63 on stable-3_5_0, claim check chunk K4: the Users XML Plugin {OJS OMP}, its absence on OPS
// (lines/stable-3_5_0/docs/specs/U63-import-export.md: Fields' "Users XML Plugin" and the "Current Users" filter, the Actors row of the
// "Journal Registration" email, Rules 21 to 28, Settings bullet 8, Side effects' second bullet; register A4, A13 to A16, A21 to A23,
// A27, A28, retired A2, A3, A17, A18, OMP7; notes q16 to q18).
//
// One PART per process; each seeds its own scratch contexts (tag prefix u63vk4), nothing on publicknowledge but reads:
//   ops      {OPS} the tool absent: the Tools list, its address
//   who      the page, an import and an export as each manager-level role and the Site Administrator; every other role refused
//   box      the two tabs, "Import Users" with no file, the box kept and dropped, a second press, "Close", a reload, the results tab
//            chosen again, the "Export Users" list after an import (A28)
//   list     "Current Users": paging, every search, the role list, Enter, who is left off, ticks over pages and searches
//   export   "Export All Users" and its window (A27), ticked rows, nothing ticked (A14)
//   match    which accounts (Rule 23), role names (Rule 24), affiliation and "Preferred Public Name" (q17)
//   dates    a role's dates (Rule 22c), every spelling
//   held     a role already held (Rule 24), each overlap; files imported again
//   mast     the masthead choice and the start date (Rules 24a, 24b), the reviewers' setting off and on
//   pass     passwords (Rule 25, A4, A15, A16), the emails, the sign-ins, a reset
//   bad      files refused (Rule 22a, A13, q16), a user with no registration date (A21), a 3.4 file
//   newrole  a role the file defines and the journal lacks
//   move     a file of one journal imported into another (Rule 28)
//   future   a role from a later date, by import and by invitation (A22)
//   legacy   the row a 3.5.0 release stored (A23): written by SQL on the scratch journal
//   min      the site's minimum at 10, on ownServer() (Settings bullet 8)
//   email    the "User Created" template on "Manage Emails"
//
// Re-run, twice (PROBE_RUN=s1, s2), per app and part:
//   PART=<part> PROBE_FEATURE=U63-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PKP_E2E_LINE=stable-3_5_0 \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U63-stable-3_5_0/K4/k4.js
// Beside it: lib.js; the version's AppearancePages.js. Part `bad` takes a 3.4 file from the slot's 3.4 line (checkouts/stable-3_4_0,
// dataset 1, its command line, read only); without it the step says so. PHP below 8.4 throughout: no 8.4 on the machine.
// No assertions: the facts are in facts-<part>-<run>-<app>.json, a step that stopped reads {"FAILED": …}, the exit code stays 0.
// Passwords are stripped from every file kept.
const fs = require('fs');
const path = require('path');
const {spawnSync} = require('child_process');
const {forEachApp, note, loc, outFile, sql, ownServer, signIn, idle} = require('../../../probe');
const {make, sleep, flat, rel, T, LINE, ROOT, USERS, bcrypt, md5} = require('./lib');

const PART = process.env.PART || 'box';
const today = () => new Date().toISOString().slice(0, 10);
const R = (ref, x = {}) => ({ref, ...x});
/** A screen's text with this run's tag taken out. */
const short = (c, o) => JSON.parse(JSON.stringify(o).split(c.t).join('~'));

const PARTS = {
    async ops(app, K) {
        const S = await K.session('manager.maya', 'publicknowledge'); const {page} = S;
        await S.step('the Tools list', async () => { await S.go(S.cu('publicknowledge', '/management/tools')); const s = await S.snap('tools'); return {list: (await page.locator('.pkp_page_importexport_plugins li').allInnerTexts()).map((x) => flat(x, 200)), screen: s.file}; });
        for (const who of ['manager.maya', 'admin']) await S.step(`the tool's address as ${who}`, async () => { await S.as(who, 'publicknowledge'); const st = await S.go(S.cu('publicknowledge', USERS)); const s = await S.snap(`address-${who}`); return {st, body: flat(await page.locator('body').innerText(), 400), screen: s.file}; });
        await S.close();
    },

    async who(app, K) {
        const {SE, isOMP} = K;
        const roles = {e: 'editor', p: 'productionEditor', s: 'sectionEditor', cp: 'copyeditor', fu: 'funding', au: 'author', rv: 'externalReviewer', rd: 'reader'};
        const c = await K.context('wh', Object.fromEntries(Object.entries(roles).map(([k, r]) => [k, {roles: [r], givenName: `Who${k}`, familyName: 'Roles'}]))); note(`[${app.name}] part who: ${c.t}`);
        for (const [k, u] of [['manager', c.m], ['editor', c.u('e')], ['productionEditor', c.u('p')], ['admin', 'admin']]) {
            const S = await K.session(u, c); const {x: X, e: E} = S;
            await S.step(k, async () => {
                await X.openFromMenu(c); const s = await S.snap(`import-tab-${k}`); const o = {h1: flat(await S.page.locator('h1').first().innerText()), trail: flat(await S.page.locator('.app__breadcrumbs').first().innerText().catch(() => null)), tabs: await X.tabs(), form: flat(await X.form().innerText(), 900), screen: s.file};
                const i = await X.import(c, `import-${k}`, K.file([K.user({username: c.u(`n${k.slice(0, 2)}`), roles: [R('Reader'), R(SE)]})]), {open: false}); o.import = {status: i.requests, text: i.text, rows: K.roles(c, c.u(`n${k.slice(0, 2)}`))};
                await E.open(c); const r = await E.read(); o.list = {title: r.title, links: r.links, cols: r.cols, paging: r.paging, n: r.rows.length, button: await E.button().innerText()}; await S.snap(`export-tab-${k}`);
                const all = await E.exportAll(`all-${k}`); o.all = {status: all.status, file: all.file, n: all.n}; return short(c, o);
            });
            await S.close();
        }
        for (const k of ['s', 'cp', 'fu', 'au', 'rv', 'rd', null]) {
            const S = await K.session(k ? c.u(k) : null, c);
            await S.step(k ? roles[k] : 'signed out', async () => { const st = await S.go(S.cu(c, USERS)); const s = await S.snap(`refused-${k || 'out'}`); return short(c, {st, url: rel(S.page.url()), text: flat((s.text && s.text.main) || await S.page.locator('body').innerText(), 300), tools: await S.page.getByRole('link', {name: 'Tools', exact: true}).count(), screen: s.file}); });
            await S.close();
        }
    },

    async box(app, K) {
        const c = await K.context('bx', {r: {roles: ['reader'], givenName: 'Rita', familyName: 'Reader'}}); note(`[${app.name}] part box: ${c.t}`);
        const S = await K.session(c.m, c); const {page, x: X, e: E} = S;
        const one = (k, given) => K.file([K.user({username: c.u(k), given, family: 'Boxer', roles: [R('Reader')]})]);
        const fa = K.write('a', one('a', 'Quill')), fb = K.write('b', one('b', 'Sage')), fc = K.write('c', one('c', 'Tern'));
        await S.step('the page', async () => {
            await X.openFromMenu(c); const s = await S.snap('landed');
            await loc(page, 'Users XML Plugin: tabs', page.locator('#importExportTabs > ul [role="tab"]')); await loc(page, 'Users XML: "Import Users" button', X.form().getByRole('button', {name: 'Import Users', exact: true})); await loc(page, 'Users XML: "Upload File"', X.form().locator('.pkp_uploader_button:visible'));
            return {tabs: await X.tabs(), paragraph: flat(await X.form().locator('p').first().innerText(), 900), heading: await X.form().locator('label, legend, h3, .label').allInnerTexts(), form: flat(await X.form().innerText(), 900), buttons: await X.form().locator('button:visible, a:visible').allInnerTexts(), links: await X.form().locator('a:visible').count(), screen: s.file};
        });
        await S.step('no file, pressed three times', async () => { const o = []; for (let i = 0; i < 3; i++) { if (i) await X.tab('Import Users').click(); const p = await X.press(); o.push({tabs: p.tabs, text: p.text, requests: p.requests, asked: p.asked}); } const s = await S.snap('no-file'); return {o, notices: s.said, screen: s.file}; });
        await S.step('"Close", by mouse and by key', async () => {
            const o = {}; const read = async () => ({tabs: await X.tabs(), shown: await X.text(120)}); o.covered = await X.covered(); await X.resultsTab(0).locator('a').first().click(); await S.settle(900); o.coveredFirstOpen = await X.covered(); await X.resultsTab(2).locator('a').first().click(); await S.settle(900);
            o.mouseOnLast = {imports: await X.mouseClose(2), ...(await read())}; await S.snap('closed-open-one'); await X.tab('Import Users').click(); await sleep(300); o.mouseOnFirst = {imports: await X.mouseClose(0), ...(await read())}; await S.snap('mouse-on-covered-close');
            await X.tab('Import Users').click(); await sleep(300); o.enterOnFirst = {imports: await X.keyClose(0), ...(await read())}; o.mouseOnTheLastBehind = {imports: await X.mouseClose(1), ...(await read())}; o.enterOnTheOnlyOne = {imports: await X.keyClose(0), ...(await read())}; o.spaceOnTheOnlyOne = {imports: await X.keyClose(0, 'Space'), ...(await read())}; o.mouseOnTheOnlyOne = {imports: await X.mouseClose(0), ...(await read())}; await S.snap('closed-only-one');
            await X.tab('Import Users').click(); await X.press(); await page.reload(); await X.ready(); o.afterReload = await X.tabs(); return o;
        });
        await S.step('a file up, then another tab and back', async () => { await X.openFromMenu(c); const up = await X.choose(fa); const s = await S.snap('file-up'); await X.tab('Export Users').click(); await S.settle(700); const t = await X.tabs(); await X.tab('Import Users').click(); await S.settle(300); return {up, t, back: await X.box(), asked: S.asked.slice(), screen: s.file}; });
        const ways = {
            'the side menu': async () => { await page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('link', {name: 'Tools', exact: true}).first().click(); await page.waitForURL(/management\/tools/, {timeout: T}); await S.settle(400); await page.getByRole('link', {name: 'Users XML Plugin', exact: true}).first().click(); await X.ready(); },
            'Back, then Forward': async () => { await page.goBack(); await S.settle(900); const u = rel(page.url()); await page.goForward(); await X.ready(); return u; },
            'a reload': async () => { await page.reload(); await X.ready(); },
        };
        for (const [k, go] of Object.entries(ways)) await S.step(`left by ${k} with a file up`, async () => { await X.openFromMenu(c); const up = await X.choose(fa); const a0 = S.asked.length; await go(); const s = await S.snap(`left-${k.replace(/\W+/g, '-')}`, {png: false}); return {held: up.held, asked: S.asked.slice(a0), box: await X.box(), tabs: await X.tabs(), notices: s.said, account: K.account(c.u('a'))}; });
        await S.step('a dropped file', async () => {
            await X.open(c); const b = await page.locator('#importXmlForm .pkp_uploader_drop_zone').first().boundingBox(); const cdp = await S.context.newCDPSession(page);
            const up = page.waitForResponse((r) => r.url().includes('uploadImportXML'), {timeout: 15_000}).catch(() => null); const data = {items: [], files: [fa], dragOperationsMask: 1}, at = {x: b.x + b.width / 2, y: b.y + 20};
            for (const type of ['dragEnter', 'dragOver', 'drop']) await cdp.send('Input.dispatchDragEvent', {type, ...at, data});
            const r = await up; await S.settle(600); return {upload: r ? r.status() : 'nothing sent', ...(await X.box())};
        });
        await S.step('an import, and the list of the same page (A28)', async () => {
            const o = {}; await X.openFromMenu(c); await E.show(); o.opened = await E.who(c.t); await X.tab('Import Users').click(); await X.choose(fa); o.import = await X.press(); await S.snap('first-results'); o.boxAfter = await X.box();
            await E.show(); o.samePage = await E.who(c.t); await S.snap('list-after-import'); await E.search('Quill'); o.searched = await E.who(c.t);
            await X.tab('Import Users').click(); await S.settle(300); o.boxOnReturn = await X.box(); o.again = await X.press(); await S.snap('second-results'); o.stored = K.roles(c, c.u('a'));
            o.changeFile = await X.import(c, 'b-over', fs.readFileSync(fb, 'utf8'), {open: false}); await E.show(); o.stillSearched = await E.who(c.t);
            const reqs = []; const on = (r) => { if (/UserImportExportPlugin\/import\b/.test(r.url())) reqs.push(r.status()); }; page.on('response', on);
            await page.locator('#importExportTabs > ul li').nth(2).locator('a').first().click(); await S.settle(1500); o.firstAgain = {tabs: await X.tabs(), text: await X.text(300), imports: reqs.slice()}; page.off('response', on); await S.snap('first-results-again');
            await X.open(c); await E.show(); o.openedAgain = await E.who(c.t); o.tabsAfter = await X.tabs(); return short(c, o);
        });
        await S.step('an earlier results tab chosen again, the role ended meanwhile', async () => {
            const o = {}; await X.open(c); await X.import(c, 'role', K.file([K.user({username: c.u('d'), given: 'Dora', family: 'Boxer', roles: [R('Reader'), R('Author')]})]), {open: false}); o.given = K.roles(c, c.u('d')); await X.tab('Export Users').click();
            const B = await K.session(c.m, c); await B.rolesPage(c, c.u('d'), 'roles-d'); await B.page.locator('main table tbody tr').filter({hasText: 'Author'}).getByRole('button', {name: 'Remove Role'}).first().click(); await B.settle(600); o.asked = (await B.snap('remove-role')).text.dialog; const d = B.page.getByRole('dialog').last(); await d.getByRole('button', {name: /Remove|Yes|OK/}).first().click().catch((e) => { o.err = flat(e.message, 100); }); await B.settle(1200); o.ended = K.roles(c, c.u('d')); await B.close();
            await page.locator('#importExportTabs > ul li').nth(2).locator('a').first().click(); await S.settle(1500); o.chosen = {text: await X.text(200), roles: K.roles(c, c.u('d'))};
            await X.import(c, 'other', K.file([K.user({username: c.u('e'), given: 'Elma', family: 'Boxer', roles: [R('Reader')]})]), {open: false}); o.closingTheLast = {imports: await X.mouseClose(1), tabs: await X.tabs()}; return short(c, o);
        });
        await S.step('the list opened first after the import', async () => { const o = {}; await X.open(c); await X.choose(fc); o.import = (await X.press()).text; await E.show(); o.list = await E.who(c.t); await X.open(c); await E.show(); o.opened = await E.who(c.t); return o; });
        await S.close();
    },

    async list(app, K) {
        const {SE, JM} = K; const fill = {};
        for (let i = 1; i <= 26; i++) fill[`f${String(i).padStart(2, '0')}`] = {roles: ['reader'], givenName: `Fill${i}`, familyName: 'Rows'};
        const c = await K.context('ls', {e: {roles: ['editor'], givenName: 'Edda', familyName: 'Editor'}, h: {roles: ['sectionEditor'], givenName: 'Hidalgo', familyName: 'Quintero'}, z: {roles: ['author'], givenName: 'Zora', familyName: 'Affil', affiliation: 'Zyxwaff Institute'},
            cp: {roles: ['copyeditor'], givenName: 'Cora', familyName: 'Copy'}, two: {roles: ['reader', 'author'], givenName: 'Tova', familyName: 'Two'}, off: {roles: ['reader'], givenName: 'Dorit', familyName: 'Disabled', disabled: true},
            past: {roles: [], pastRoles: [{role: 'sectionEditor', dateStart: '2020-01-01', dateEnd: '2021-06-30'}], givenName: 'Pavel', familyName: 'Past'}, half: {roles: ['reader'], pastRoles: [{role: 'copyeditor', dateStart: '2020-01-01', dateEnd: '2021-06-30'}], givenName: 'Halina', familyName: 'Half'}, ...fill}, {});
        note(`[${app.name}] part list: ${c.t}`);
        const S = await K.session(c.m, c); const {page, x: X, e: E} = S;
        await S.step('three more by import', async () => { const i = await X.import(c, 'more', K.file([
            K.user({username: c.u('bio'), given: 'Bruno', family: 'Words', roles: [R('Reader')], bio: 'Studies bioxwaffle syntax', orcid: 'https://orcid.org/0000-0002-1825-0097', interests: 'intxwaffology'}),
            K.user({username: c.u('until'), given: 'Una', family: 'Until', roles: [R(SE, {start: '2020-01-01', end: '2030-12-31'})]}), K.user({username: c.u('later'), given: 'Lars', family: 'Later', roles: [R(SE, {start: '2029-06-01'})]})])); return {text: i.text, until: K.roles(c, c.u('until')), later: K.roles(c, c.u('later'))}; });
        await S.step('page one and two', async () => {
            await E.open(c); const r = await E.read(); const s = await S.snap('page-1'); const o = {title: r.title, links: r.links, cols: r.cols, paging: r.paging, n: r.rows.length, first: r.rows.slice(0, 4), filter: r.filter, screen: s.file};
            await E.grid().locator('a').filter({hasText: /^\s*2\s*$/}).first().click(); await S.settle(900); const r2 = await E.read(); await S.snap('page-2'); o.two = {paging: r2.paging, rows: r2.rows}; o.names = [...r.rows, ...r2.rows].map((x) => x.split(' | ')[2].replace(c.t, '')); return short(c, o);
        });
        await S.step('items per page', async () => { await E.open(c); const o = {links: await E.grid().locator('[class*="aging"] a, [class*="aging"] select').evaluateAll((x) => x.map((e) => e.tagName + ':' + e.innerText.trim().replace(/\s+/g, ' ')))}; const l = E.grid().locator('a').filter({hasText: /^\s*(10|50)\s*$/}); if (await l.count()) { await l.filter({hasText: '50'}).first().click(); } else { await E.grid().locator('[class*="aging"] select').first().selectOption({label: '50'}).catch((e) => { o.err = flat(e.message, 100); }); } await S.settle(900); const r = await E.read(); o.fifty = {paging: r.paging, n: r.rows.length}; return o; });
        await S.step('the filter', async () => {
            await E.open(c); await E.searchLink().click(); await sleep(600); const o = {shown: (await E.read()).filter}; await S.snap('filter'); await E.searchLink().click(); await sleep(600); o.pressedAgain = (await E.read()).filter;
            await loc(page, 'Users XML Export: header "Search"', E.searchLink()); await loc(page, 'Users XML Export: filter form', E.filter());
            await E.search('Hidalgo'); o.afterSearch = await E.who(c.t); await S.snap('after-search'); await E.searchLink().click(); await sleep(600); o.reopened = (await E.read()).filter; return o;
        });
        const words = {'given name, lower case': 'hidalgo', 'family name, upper case': 'QUINTERO', 'two words': 'Hidalgo Quintero', 'two words, turned round': 'Quintero Hidalgo', 'two words, one of nobody': 'Hidalgo nomatchzz', 'part of a word': 'dalg', username: c.u('h'), email: `${c.t}cp@mail`, affiliation: 'zyxwaff', 'a name and a role': 'Hidalgo editor', 'role name': 'Copyeditor', biography: 'bioxwaffle', 'ORCID iD': '0000-0002-1825-0097', 'reviewing interest': 'intxwaffology', 'a later role': 'Lars', 'an ended role': 'Pavel', disabled: 'Dorit', nobody: 'nomatchzzqq'};
        for (const [k, w] of Object.entries(words)) await S.step(`search: ${k}`, async () => { await E.open(c); await E.search(w); const r = await E.who(c.t); if (['role name', 'biography', 'disabled', 'nobody', 'ORCID iD', 'reviewing interest'].includes(k)) await S.snap(`search-${k.replace(/\W+/g, '-')}`, {png: false}); return {words: w.replace(c.t, '~'), ...r}; });
        for (const [k, role, w] of [['a role', SE, ''], ['another role', 'Copyeditor', ''], ['a role and a word', SE, 'Hidalgo'], ['a role and a word of another', 'Reader', 'Hidalgo'], ['a role two hold', 'Author', ''], ['all roles again', 'All Roles', '']]) await S.step(`filter: ${k}`, async () => { await E.open(c); await E.search(w, role); return {role, w, ...(await E.who(c.t))}; });
        await S.step('searched, then searched again', async () => { await E.open(c); await E.search('Hidalgo', SE); const a = await E.who(c.t); await E.searchLink().click(); await sleep(500); const kept = (await E.read()).filter; await E.search('', 'All Roles'); return {a, kept: {boxes: kept.boxes, list: kept.list}, whole: (await E.who(c.t)).paging}; });
        await S.step('Enter in the search box', async () => { await E.open(c); await E.searchLink().click(); await sleep(500); await E.filter().locator('input[name="search"]').fill('Hidalgo'); const dl = page.waitForEvent('download', {timeout: 4000}).then(() => 'a download').catch(() => 'no download'); await page.keyboard.press('Enter'); const d = await dl; await S.settle(1200); const s = await S.snap('enter'); return {d, url: rel(page.url()).replace(c.t, '~'), list: await E.who(c.t).catch(() => 'no list'), notices: s.said}; });
        await S.step('Enter in the search box with the role list moved', async () => { await E.open(c); await E.searchLink().click(); await sleep(500); await E.filter().locator('select[name="userGroup"]').selectOption({label: SE}); await S.settle(700); return {afterChoosing: await E.who(c.t)}; });
        await S.step('ticks over two pages', async () => {
            await E.open(c); await E.row(c.u('h')).locator('input[type=checkbox]').check(); await E.grid().locator('a').filter({hasText: /^\s*2\s*$/}).first().click(); await S.settle(900); await E.row(c.u('f26')).locator('input[type=checkbox]').check(); const o = {page2: (await E.read()).rows.filter((x) => x.startsWith('[x]'))};
            o.download = await E.download(() => E.button().click(), {name: 'two-pages'}); await E.grid().locator('a').filter({hasText: /^\s*1\s*$/}).first().click().catch(() => {}); await S.settle(900); o.page1 = (await E.read()).rows.filter((x) => x.startsWith('[x]')); await S.snap('ticks-page-1'); return short(c, o);
        });
        await S.step('a tick, then a search', async () => { await E.open(c); await E.row(c.u('h')).locator('input[type=checkbox]').check(); await E.search('Zora'); await E.row(c.u('z')).locator('input[type=checkbox]').check(); return short(c, await E.download(() => E.button().click(), {name: 'tick-then-search'})); });
        await S.step('"Export All Users" after a search', async () => { await E.open(c); await E.search('Hidalgo'); const r = await E.who(c.t); const d = await E.exportAll('all-after-search'); return short(c, {shown: r.rows, n: d.n, users: (d.users || []).map((x) => x.split(':')[0])}); });
        await S.step('Users & Roles', async () => { const u = await S.users(c, 'users-list'); return {heading: u.heading, rows: u.rows.filter((x) => /Dorit|Pavel|Lars|Una|Halina|Hidalgo/.test(x)).map((x) => x.replace(c.t, '~'))}; });
        await S.close();
    },

    async export(app, K) {
        const {SE, isOMP} = K; const c = await K.context('ex', {h: {roles: ['sectionEditor', 'reader'], givenName: 'Hidalgo', familyName: 'Quintero', masthead: {sectionEditor: false}}, a: {roles: ['author'], givenName: 'Ada', familyName: 'Lovelace'}, r: {roles: ['reader'], givenName: 'Rita', familyName: 'Reader'}}); note(`[${app.name}] part export: ${c.t}`);
        const other = await K.context('ey', {}, {}); await app.api.createContext({tag: `${c.t}o`, context: {name: 'Other'}, users: [{username: c.u('a'), roles: ['editor']}]});
        const S = await K.session(c.m, c); const {page, x: X, e: E} = S; const link = () => E.grid().locator('a.pkp_linkaction_exportAllUsers').first();
        const ask = async () => { await link().click(); await E.confirm().waitFor({timeout: T}); await sleep(500); };
        await S.step('the question, "Cancel"', async () => { await X.openFromMenu(c); await E.show(); await ask(); const s = await S.snap('question'); const o = {asked: await E.confirmState(), screen: s.file}; await loc(page, 'Users XML Export: the "Confirm" window', E.confirm()); const dl = page.waitForEvent('download', {timeout: 5000}).then(() => 'a download').catch(() => 'nothing downloaded'); await E.confirm().getByRole('button', {name: 'Cancel', exact: true}).click(); o.download = await dl; o.after = await E.confirmState(); o.list = (await E.who(c.t)).rows; return o; });
        await S.step('the question, its × or Escape', async () => { const o = {}; await sleep(800); await ask(); await page.keyboard.press('Escape'); await sleep(900); o.escape = await E.confirmState(); return o; });
        for (const [k, way] of [['Escape', async () => page.keyboard.press('Escape')], ['a press beside it', async () => page.mouse.click(30, 870)], ['a press on a tick box of the list', async () => { const b = await E.row(c.u('a')).locator('input[type=checkbox]').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); }]]) await S.step(`"OK", then ${k}`, async () => {
            await E.open(c); const o = {}; const d = await E.exportAll(`all-${k.replace(/\W+/g, '-')}`); o.download = short(c, d); await sleep(3000); o.after = await E.confirmState(); const s = await S.snap(`after-ok-${k.replace(/\W+/g, '-')}`); o.screen = s.file; o.notices = s.said; await sleep(12_000); o.fifteen = await E.confirmState();
            for (const b of ['OK', 'Cancel']) { await E.confirm().getByRole('button', {name: b, exact: true}).click({force: true, timeout: 2500}).catch((e) => { o[`press ${b}`] = flat(e.message, 80); }); } await sleep(700); o.pressed = await E.confirmState();
            await way(); await sleep(1200); o.closed = await E.confirmState(); o.ticked = (await E.read()).rows.filter((x) => x.startsWith('[x]')).length; await S.snap(`closed-${k.replace(/\W+/g, '-')}`);
            await E.row(c.u('a')).locator('input[type=checkbox]').check({timeout: 5000}).catch((e) => { o.tickFails = flat(e.message, 100); }); o.tickedThen = (await E.read()).rows.filter((x) => x.startsWith('[x]')).length; return o;
        });
        await S.step('two rows ticked', async () => { const d = await E.exportThese(c, [c.u('h'), c.u('a')], 'two'); await S.settle(500); const s = await S.snap('after-export'); return {...short(c, d), url: rel(page.url()).replace(c.t, '~'), tabs: await X.tabs(), notices: s.said, stillTicked: (await E.read()).rows.filter((x) => x.startsWith('[x]')).length}; });
        await S.step('no row ticked', async () => { await X.openFromMenu(c); await E.show(); const d = await E.download(() => E.button().click(), {name: 'none', ms: 8000}); const s = await S.snap('none-ticked'); const o = {...d, url: rel(page.url()).replace(c.t, '~'), notices: s.said, screen: s.file}; await page.goBack(); await S.settle(900); o.back = await X.tabs().catch(() => 'no tabs'); return o; });
        await S.step('exports change nothing', async () => ({h: K.roles(c, c.u('h')), a: K.roles(c, c.u('a'))}));
        await S.close();
    },

    async match(app, K) {
        const {SE} = K; const far = await K.context('mf', {one: {roles: ['reader'], givenName: 'Ona', familyName: 'One'}, uno: {roles: ['reader'], givenName: 'Ugo', familyName: 'Uno'}, two: {roles: ['author'], givenName: 'Tova', familyName: 'Two'}, off: {roles: ['reader'], givenName: 'Dorit', familyName: 'Disabled', disabled: true}});
        const c = await K.context('ma', {exr: {roles: ['reader'], givenName: 'Exa', familyName: 'Reader'}}); note(`[${app.name}] part match: ${c.t} (target), ${far.t} (the accounts already there)`); const since = new Date();
        const S = await K.session(c.m, c); const {page, x: X, e: E} = S; const fr = K.q(`select setting_value from user_group_settings s join user_groups g on g.user_group_id=s.user_group_id where g.context_id=${c.id} and setting_name='name' and locale='fr_CA' and g.role_id=1048576`)[0];
        const pw = (u) => `${u}${u}`;
        await S.step('matched on username and email', async () => {
            const before = {one: K.account(far.u('one')), two: K.account(far.u('two'))};
            const i = await X.import(c, 'match', K.file([
                K.user({username: c.u('new'), given: 'Nell', family: 'New', roles: [R('Reader')]}),
                K.user({username: far.u('one'), given: 'Changed', family: 'Renamed', pw: {plain: 'anotherpw1'}, roles: [R('Author')]}),
                K.user({username: far.u('one'), email: `${far.t}two@mail.test`, given: 'Mixed', roles: [R('Copyeditor')]}),
                K.user({username: far.u('two'), email: `${c.t}fresh@mail.test`, given: 'Mixed', roles: [R('Copyeditor')]}),
                K.user({username: c.u('fresh2'), email: `${far.t}two@mail.test`, given: 'Mixed', roles: [R('Copyeditor')]}),
                K.user({username: far.u('uno').toUpperCase(), email: `${far.t}uno@mail.test`.toUpperCase(), given: 'Upper', roles: [R('Author')]}),
                K.user({username: far.u('off'), given: 'Dorit', roles: [R('Author')]}),
                K.user({username: c.u('exr'), given: 'Changed', roles: [R('Reader'), R('Author')]}),
                K.user({username: c.u('last'), given: 'Lena', family: 'Last', roles: [R('Reader')]})])); await S.snap('match-results');
            return short(far, short(c, {before, ...i, accounts: K.accounts(c.t), new: K.account(c.u('new')), newRoles: K.roles(c, c.u('new')), one: K.account(far.u('one')), oneHere: K.roles(c, far.u('one')), two: K.account(far.u('two')), twoHere: K.roles(c, far.u('two')), uno: K.account(far.u('uno')), unoHere: K.roles(c, far.u('uno')), off: K.roles(c, far.u('off')), exr: K.account(c.u('exr')), exrHere: K.roles(c, c.u('exr')), last: K.roles(c, c.u('last'))}));
        });
        await S.step('the Users list', async () => { const u = await S.users(c, 'users'); return short(far, short(c, u)); });
        await S.step('the role names', async () => { const i = await X.import(c, 'names', K.file([K.user({username: c.u('nam'), given: 'Nan', family: 'Names', roles: [R('reader'), R(SE.toUpperCase()), R('No Such Role'), R(' Reader'), R('Author')]}), K.user({username: c.u('dup'), roles: [R('Reader'), R('Reader')]}), K.user({username: c.u('fra'), roles: [R(fr || 'Lecteur-trice')]}), K.user({username: c.u('nor'), roles: [R('No Such Role')]})])); return short(c, {fr, ...i, nam: K.roles(c, c.u('nam')), dup: K.roles(c, c.u('dup')), fra: K.roles(c, c.u('fra')), nor: K.roles(c, c.u('nor')), norAccount: K.account(c.u('nor'))}); });
        await S.step('an affiliation in two languages', async () => { const a = [['en', 'Kyoto Institute'], ['fr_CA', 'Institut de Kyoto']]; const i = await X.import(c, 'affil', K.file([K.user({username: c.u('ef'), affiliation: a, roles: [R('Reader')], pw: {plain: pw('efef')}}), K.user({username: c.u('fe'), affiliation: [...a].reverse(), roles: [R('Reader')], pw: {plain: pw('fefe')}})])); return short(c, {...i, stored: ['ef', 'fe'].map((u) => K.q(`select locale || ': ' || setting_value from user_settings where setting_name='affiliation' and user_id=(select user_id from users where username='${c.u(u)}') order by 1`))}); });
        for (const u of ['ef', 'fe']) { const P = await K.session(null, c); await P.step(`the profile of ${u}`, async () => { await P.page.goto(P.cu(c, '/login')); await P.page.locator('input#username').fill(c.u(u)); await P.page.locator('input#password').fill(pw(u + u)); await P.page.locator('form#login button[type="submit"]').click(); await P.settle(800); await P.go(P.cu(c, '/user/profile')); await P.page.getByRole('tab', {name: 'Contact'}).click(); await P.page.locator('form#contactForm').waitFor({timeout: T}); await P.settle(700); const s = await P.snap(`contact-${u}`); return {boxes: await P.page.locator('form#contactForm [name^="affiliation"]').evaluateAll((x) => x.map((e) => `${e.name}: ${e.value}`)), screen: s.file}; }); await P.close(); }
        await S.step('a "Preferred Public Name" in an export', async () => {
            const P = await K.session(c.u('exr'), c); await P.go(P.cu(c, '/user/profile')); const f = P.page.locator('form#identityForm'); await f.waitFor({timeout: T}); await P.settle(600); await f.locator('[name="preferredPublicName[en]"]').fill('Doctor Exa'); const w = P.page.waitForResponse((r) => r.request().method() === 'POST' && /save-identity/.test(r.url()), {timeout: 15_000}).catch(() => null); await f.getByRole('button', {name: 'Save'}).click(); const r = await w; await P.settle(500); const s = await P.snap('public-name'); await P.close();
            const d = await E.exportThese(c, [c.u('exr')], 'public-name'); return {saved: r ? r.status() : null, stored: K.q(`select setting_value from user_settings where setting_name='preferredPublicName' and user_id=(select user_id from users where username='${c.u('exr')}')`), n: d.n, inFile: /Doctor Exa/.test(d.raw || ''), elements: [...new Set([...(d.raw || '').matchAll(/<user>([\s\S]*?)<\/user>/g)].flatMap((m) => [...m[1].matchAll(/<(\w+)/g)].map((x) => x[1])))], screen: s.file};
        });
        await S.step('the export of two affiliations', async () => { const a = await K.context('af', {}, {}); await app.api.createContext({tag: `${a.t}x`, context: {name: 'Two languages'}, users: [{username: a.u('both'), roles: ['reader'], affiliation: {en: 'Kyoto University', fr_CA: 'Universite de Kyoto'}}]}); const cx = {t: `${a.t}x`}; const A = await K.session('admin', cx); const d = await A.e.exportThese(cx, [a.u('both')], 'both'); await A.close(); return {n: d.n, affiliation: flat(((d.raw || '').match(/<affiliation>[\s\S]*?<\/affiliation>/g) || []).join(' '), 400)}; });
        await S.step('the sign-ins', async () => ({own: await K.login(c, far.u('one'), pw(far.u('one'))), file: await K.login(c, far.u('one'), 'anotherpw1'), fresh: await K.login(c, c.u('new'), `${c.u('new')}pw12`)}));
        await S.step('the emails', async () => { const o = {}; for (const u of [c.u('new'), far.u('one'), far.u('two'), c.u('exr'), c.m]) o[u.replace(c.t, '~').replace(far.t, '=')] = await K.mails(u, since); return o; });
        await S.close();
    },

    async dates(app, K) {
        const {SE} = K; const c = await K.context('dt'); note(`[${app.name}] part dates: ${c.t}`); const S = await K.session(c.m, c); const {x: X} = S;
        const good = ['2024-01-05', '2024-1-5', '5.1.2024', '2024-W01-5', '2024-01-05 09:30', '2024-01-05 09:30:00', '2024-01-05T09:30:00', 'Fri, 05 Jan 2024 09:30:00 +0000', 'Friday, January 5, 2024', '5 January 2024', '20240105', '05/01/2024', '2024-01', '2024-01-05T09:30:00+02:00'];
        const wrong = ['soon', 'tomorrow', '2027-02-30', '0000-00-00 00:00:00', '1704447000', 'Mon, 05 Jan 2024 09:30:00 +0000', '2024', '13/13/2024'];
        const many = (list, mk) => list.map((d, i) => K.user({username: c.u(mk.k + i), given: `Day${i}`, family: mk.k, roles: [mk.role(d), R('Reader')]}));
        const read = (k, list) => Object.fromEntries(list.map((d, i) => [d, K.roles(c, c.u(k + i)).filter((x) => x.startsWith(SE)).join('; ') || 'not given']));
        await S.step('start dates that read', async () => { const i = await X.import(c, 'good', K.file(many(good, {k: 'g', role: (d) => R(SE, {start: d})}))); return {text: i.text, log: i.log, stored: read('g', good)}; });
        await S.step('end dates that read', async () => { const l = good.map((d) => d.replace(/2024/g, '2024')); const i = await X.import(c, 'good-end', K.file(many(l, {k: 'e', role: (d) => R(SE, {start: '2019-03-04', end: d})}))); return {text: i.text, stored: read('e', l)}; });
        await S.step('start dates that do not', async () => { const i = await X.import(c, 'wrong', K.file([...many(wrong, {k: 'w', role: (d) => R(SE, {start: d})}), K.user({username: c.u('only'), given: 'Olga', family: 'Only', roles: [R(SE, {start: 'soon'})]}), K.user({username: c.u('after'), given: 'Anton', family: 'After', roles: [R('Reader')]})])); return short(c, {text: i.text.slice(0, 40), lines: i.lines, stored: read('w', wrong), only: K.account(c.u('only')), onlyRoles: K.roles(c, c.u('only')), after: K.roles(c, c.u('after')), others: K.roles(c, c.u('w0')), screen: i.screen}); });
        await S.step('end dates that do not', async () => { const i = await X.import(c, 'wrong-end', K.file(many(wrong, {k: 'x', role: (d) => R(SE, {start: '2020-01-01', end: d})}))); return short(c, {lines: i.lines, stored: read('x', wrong)}); });
        const periods = [['2025-01-01', '2025-01-01'], ['2027-01-01', '2027-01-01 00:00:00'], ['2026-01-01', '2025-01-01'], ['2024-01-05 09:00', '2024-01-05 17:00'], ['2024-01-05 17:00', '2024-01-05 09:00'], ['', ''], ['', '2020-01-01'], ['2020-01-01', ''], [' 2020-01-01 ', '\n2021-01-01\n']];
        await S.step('periods', async () => { const i = await X.import(c, 'periods', K.file([...periods.map(([s, e], j) => K.user({username: c.u(`p${j}`), given: `Per${j}`, family: 'Period', roles: [R(SE, {start: s, end: e}), R('Reader')]})), K.user({username: c.u('pz'), given: 'Zed', family: 'Last', roles: [R('Reader')]})])); return short(c, {text: i.text.slice(0, 60), lines: i.lines, stored: periods.map(([s, e], j) => `${s}..${e} -> ${K.roles(c, c.u(`p${j}`)).filter((x) => x.startsWith(SE)).join('; ') || 'not given'}`), after: K.roles(c, c.u('pz'))}); });
        await S.step('the screens', async () => { const u = await S.users(c, 'users'); return short(c, {heading: u.heading, good: u.rows.filter((x) => /Day\d+ g /.test(x)), only: u.rows.filter((x) => /Olga/.test(x)), after: u.rows.filter((x) => /Anton/.test(x)), page: await S.rolesPage(c, c.u('g5'), 'roles-g5')}); });
        await S.step('the one with no role signs in', async () => K.login(c, c.u('only'), `${c.u('only')}pw12`));
        await S.close();
    },

    async held(app, K) {
        const {SE} = K; const c = await K.context('hd', {cur: {roles: ['sectionEditor'], givenName: 'Cuno', familyName: 'Current'}, past: {roles: [], pastRoles: [{role: 'sectionEditor', dateStart: '2020-01-01', dateEnd: '2021-06-30'}], givenName: 'Pavel', familyName: 'Past'}}); note(`[${app.name}] part held: ${c.t}`);
        const S = await K.session(c.m, c); const {x: X} = S; const F = '2029-06-01';
        const first = {none: {}, fut: {start: F}, span: {start: '2020-01-01', end: '2030-12-31'}, open: {start: '2020-01-01'}, ended: {start: '2020-01-01', end: '2021-06-30'}, futnone: {start: F}, futend: {start: F}, upto: {end: '2030-12-31'}, nostart: {end: '2020-12-31'}};
        const mk = (m) => K.file(Object.entries(m).map(([k, r]) => K.user({username: c.u(k), given: k, family: 'Held', roles: (Array.isArray(r) ? r : [r]).map((x) => R(SE, x))})));
        const all = (ks) => Object.fromEntries(ks.map((k) => [k, K.roles(c, c.u(k))]));
        await S.step('the roles first given', async () => { const xml = mk(first); const i = await X.import(c, 'first', xml); await X.tab('Import Users').click(); const p = await X.press(); const again = await X.import(c, 'first-again', xml); return short(c, {text: i.text, press2: p.text, uploadedAgain: again.text, stored: all(Object.keys(first))}); });
        const tries = {
            'the same period, otherwise written': {fut: {start: `${F} 00:00:00`}, span: {start: '2020-01-01T00:00', end: '31.12.2030'}, ended: {start: '2020-01-01', end: '2021-06-30'}},
            'a period inside or over the held one': {cur: {start: '2020-01-01'}, past: {start: '2021-01-01'}, span: {start: '2021-01-01'}, open: {start: '2021-01-01', end: '2022-01-01'}, fut: {start: '2029-07-01'}, ended: {start: '2021-01-01', end: '2021-03-01'}},
            'no dates, a role that has begun': {none: {}, cur: {}, span: {}, open: {}, upto: {}},
            'no dates, a role from a later date': {futnone: {}},
            'an end to come and no start, held with no end': {open: {end: '2030-06-30'}, cur: {end: '2030-06-30'}},
            'an end to come and no start, held to a later end': {span: {end: '2030-06-30'}},
            'an end to come and no start, held to an earlier end': {span: {end: '2031-06-30'}},
            'an end to come and no start, held to the same end': {upto: {end: '2030-12-31'}},
            'an end to come and no start, held from a later date, ending before it': {futend: {end: '2028-06-30'}},
            'an end to come and no start, held from a later date, ending after it': {futnone: {end: '2030-06-30'}},
            'an end passed and no start, held so': {nostart: {end: '2020-12-31'}},
            'an earlier, ended period beside the held one, and one over it, in one file': {cur: [{start: '2015-01-01', end: '2016-01-01'}, {start: '2020-01-01'}], ended: {start: '2016-01-01', end: '2017-01-01'}},
            'a later period after an ended one': {ended: {start: '2022-01-01', end: '2023-01-01'}},
            'no dates after an ended role': {past: {}},
        };
        let j = 0;
        for (const [k, m] of Object.entries(tries)) await S.step(k, async () => { const ks = Object.keys(m); const before = all(ks); const i = await X.import(c, `try-${++j}`, mk(m).replace(new RegExp(`<givenname locale="en">cur`), '<givenname locale="en">Cuno'), {png: j < 4}); const after = all(ks); return short(c, {file: m, text: i.text, before, after: JSON.stringify(after) === JSON.stringify(before) ? 'the same' : after}); });
        await S.step('Editorial History', async () => S.publicPage(c, '/about/editorialHistory', 'history'));
        await S.step('the roles page', async () => S.rolesPage(c, c.u('cur'), 'roles-cur'));
        await S.close();
    },

    async mast(app, K) {
        const {SE, isOMP} = K; const c = await K.context('mh'); const b = await K.context('mi'); note(`[${app.name}] part mast: ${c.t}, ${b.t}`); const S = await K.session(c.m, c); const {page, x: X, e: E} = S;
        const RV = isOMP ? ['Internal Reviewer', 'External Reviewer'] : ['Reviewer']; const users = {no: 'Nora Notlisted', yes: 'Yann Listed', rno: 'Rona Reviewer', ryes: 'Ryan Reviewer', span: 'Sven Span', gone: 'Gitte Gone', none: 'Nils Nodate', upto: 'Ulla Upto', hid: 'Hanna Hidden'};
        const u = (k, roles) => K.user({username: c.u(k), given: users[k].split(' ')[0], family: users[k].split(' ')[1], roles});
        await S.step('imported', async () => { const i = await X.import(c, 'in', K.file([u('no', [R(SE, {start: '2020-01-01', masthead: false}), R('Reader', {start: '2020-01-01', masthead: false})]), u('yes', [R(SE, {start: '2020-01-01'})]), u('rno', RV.map((x) => R(x, {start: '2020-01-01', masthead: false}))), u('ryes', RV.map((x) => R(x, {start: '2020-01-01'}))),
            u('span', [R(SE, {start: '2019-01-01', end: '2020-06-30'})]), u('gone', [R(SE, {end: '2020-06-30'})]), u('none', [R(SE)]), u('upto', [R(SE, {end: '2030-12-31'})]), u('hid', [R(SE, {start: '2018-01-01', end: '2019-06-30', masthead: false})])])); return {text: i.text, stored: Object.fromEntries(Object.keys(users).map((k) => [k, K.roles(c, c.u(k))]))}; });
        await S.step('the Users list', async () => { const l = await S.users(c, 'users'); return short(c, l); });
        const pages = async (tag) => { const o = {}; for (const k of Object.keys(users)) o[k] = await S.rolesPage(c, c.u(k), ['no', 'rno', 'gone'].includes(k) ? `${tag}-${k}` : null); return o; };
        await S.step('the roles pages, a new journal', () => pages('roles'));
        await S.step('Editorial Masthead', async () => S.publicPage(c, '/about/editorialMasthead', 'masthead')); await S.step('Editorial History', async () => S.publicPage(c, '/about/editorialHistory', 'history'));
        await S.step('reviewers listed', async () => { const {WebsiteSettings} = require(path.join(LINE, 'shared/playwright/pages/AppearancePages.js')); const w = new WebsiteSettings(page, c.t); await w.goto(); const f = await w.open('appearance-masthead'); const was = await f.reviewersBox.isChecked(); const label = flat(await f.reviewersField.innerText(), 400); await f.reviewersBox.check(); const r = page.waitForResponse((x) => /\/api\/v1\/contexts\/\d+/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}); await f.saveButton.click(); const st = (await r).status(); await S.settle(600); const s = await S.snap('masthead-setting'); return {was, label, st, rno: await S.rolesPage(c, c.u('rno'), 'roles-rno-listed'), ryes: await S.rolesPage(c, c.u('ryes')), no: await S.rolesPage(c, c.u('no')), masthead: await S.publicPage(c, '/about/editorialMasthead', 'masthead-listed'), screen: s.file}; });
        await S.step('exported', async () => { const d = await E.exportThese(c, ['no', 'yes', 'rno', 'ryes', 'none', 'upto'].map((k) => c.u(k)), 'six'); return short(c, d); });
        await S.step('a role ended with no start, exported beside a running one and imported back', async () => {
            const add = await X.import(c, 'give-reader', K.file([u('gone', [R('Reader', {start: '2021-01-01'})])])); const before = K.roles(c, c.u('gone')); const d = await (await E.open(c), E.exportAll("all")); const line = (d.users || []).filter((x) => x.startsWith(c.u('gone')));
            const back = await X.import(c, 'back', d.raw); const own = back.lines.filter((l) => /Given|role/.test(l)); return short(c, {add: add.text, before, line, lines: back.lines, roleLines: own.filter((l) => /The role/.test(l)), text: back.text.slice(0, 200), after: K.roles(c, c.u('gone'))});
        });
        await S.step('moved to another journal', async () => { const d = await E.exportThese(c, [c.u('no'), c.u('yes'), c.u('gone'), c.u('rno')], 'four'); const B = await K.session(b.m, b); const i = await B.x.import(b, 'moved', d.raw); const o = {lines: i.lines, no: K.roles(b, c.u('no')), yes: K.roles(b, c.u('yes')), gone: K.roles(b, c.u('gone')), rno: K.roles(b, c.u('rno')), masthead: await B.publicPage(b, '/about/editorialMasthead', 'moved-masthead'), history: await B.publicPage(b, '/about/editorialHistory', 'moved-history')}; await B.close(); return short(c, o); });
        await S.close();
    },

    async pass(app, K) {
        const c = await K.context('pw', {old: {roles: ['reader'], givenName: 'Olaf', familyName: 'Old'}, old2: {roles: ['reader'], givenName: 'Oona', familyName: 'Old'}}); note(`[${app.name}] part pass: ${c.t}`); await sleep(1100); const since = new Date();
        const pw = {p8: 'abcdefgh', p6: 'abcdef', p5: 'abcde', p3: 'abc', p0: '', b12: 'cost12pass', b10: 'cost10pass', m5: 'md5passwd', s1: 'sha1passwd', u6: 'ééé'};
        const P = {p8: {plain: pw.p8}, p6: {plain: pw.p6}, p5: {plain: pw.p5}, p3: {plain: pw.p3}, p0: {plain: ''}, b12: {enc: 'sha1', hash: bcrypt(pw.b12, 12)}, b10: {enc: 'sha1', hash: bcrypt(pw.b10, 10)}, m5: {enc: 'md5', hash: md5(pw.m5)}, s1: {enc: 'sha1', hash: require('crypto').createHash('sha1').update(pw.s1).digest('hex')}};
        const S = await K.session(c.m, c); const {page, x: X} = S;
        await S.step('the system', async () => { const A = await K.session('admin', c); await A.go(A.a.url('/index.php/index/en/admin/systemInfo')); const t = await A.page.locator('body').innerText(); await A.close(); return {php: (t.match(/PHP version\s*\S+/i) || [])[0] || null, minimum: K.q('select min_password_length from site')}; });
        await S.step('imported', async () => { const i = await X.import(c, 'in', K.file([...Object.keys(P).map((k) => K.user({username: c.u(k), given: `Pw${k}`, family: 'Pass', pw: P[k], roles: [R('Reader'), R('Author')]})), K.user({username: c.u('old'), given: 'Olaf', pw: P.m5, roles: [R('Author')]}), K.user({username: c.u('old2'), given: 'Oona', pw: P.p3, roles: [R('Author')]}), K.user({username: c.u('mm'), email: `${c.t}old@mail.test`, pw: P.m5, roles: [R('Author')]})])); return short(c, {...i, accounts: Object.fromEntries(Object.keys(P).concat('old', 'old2').map((k) => [k, `${K.account(c.u(k))} / ${K.roles(c, c.u(k)).length} roles`]))}); });
        await S.step('the Users list', async () => { const l = await S.users(c, 'users'); return short(c, l); });
        const got = {};
        await S.step('the emails', async () => { const o = {}; for (const k of ['b12', 'm5', 's1']) { const m = await K.mail(`${c.u(k)}@mail.test`, since); got[k] = m.password; o[k] = {...m, password: m.password ? 'given' : 'none'}; } for (const k of ['p8', 'p6', 'p5', 'p3', 'p0', 'b10', 'old', 'old2', 'mm', 'm']) o[k] = await K.mails(c.u(k), since); return short(c, o); });
        await S.step('the sign-ins', async () => { const o = {}; for (const k of ['p8', 'p6', 'p5', 'p3', 'b12', 'b10', 'm5', 's1']) o[`${k}, the file's password`] = await K.login(c, c.u(k), pw[k]); o['old, its own'] = await K.login(c, c.u('old'), `${c.u('old')}${c.u('old')}`); o['old, the file\'s'] = await K.login(c, c.u('old'), pw.m5); o['old2, its own'] = await K.login(c, c.u('old2'), `${c.u('old2')}${c.u('old2')}`); o['b12, the emailed one'] = await K.login(c, c.u('b12'), got.b12 || 'none');
            o['m5, the emailed one'] = await K.login(c, c.u('m5'), got.m5 || 'none', app, async (p) => { const f = p.locator('form#loginChangePassword, form[id*="hangePassword"]').first(); const t = flat(await f.innerText().catch(() => null), 200); await p.goto(app.url(`/index.php/${c.t}/en/user/profile`)); await idle(p); return {form: t, elsewhere: rel(p.url()).replace(c.t, '~')}; }); return o; });
        await S.step('a refused password reset by email', async () => { const A = await K.session(null, c); const p = A.page; await p.goto(A.cu(c, '/login/lostPassword')); const t0 = new Date(); await p.locator('form#lostPasswordForm input[name="email"], input#email').first().fill(`${c.t}p3@mail.test`); await p.locator('form#lostPasswordForm button[type="submit"], form button.submit').first().click(); await A.settle(800); const s1 = await A.snap('reset-asked'); const m = await K.mail(`${c.t}p3@mail.test`, new Date(t0 - 2000)); const href = ((m.html || '').match(/href=['"]([^'"]*resetPassword[^'"]*)['"]/i) || [])[1]; const o = {asked: flat(s1.text && s1.text.main, 250), mail: m.subject || m.none, link: !!href}; if (href) { await p.goto(href.replace(/&amp;/g, '&')); await A.settle(500); const f = p.locator('form').filter({has: p.locator('input[name="password"]')}).first(); await f.locator('input[name="password"]').fill('resetpass1'); await f.locator('input[name="password2"]').fill('resetpass1'); await f.locator('button[type="submit"]').first().click(); await A.settle(800); const s2 = await A.snap('reset-done'); o.done = flat(s2.text && s2.text.main, 250); o.login = await K.login(c, c.u('p3'), 'resetpass1'); } await A.close(); return o; });
        await S.close();
    },

    async bad(app, K) {
        const {SE, isOMP} = K; const c = await K.context('bd'); note(`[${app.name}] part bad: ${c.t}`); const S = await K.session(c.m, c); const {page, x: X} = S;
        const before = () => ({accounts: K.accounts(c.t).length, roles: Number(K.q(`select count(*) from user_groups where context_id=${c.id}`)[0])});
        const two = (k, x = {}, groups) => K.file([K.user({username: c.u(`${k}1`), given: 'Una', roles: [R('Reader')]}), K.user({username: c.u(`${k}2`), given: 'Dua', roles: [R(SE)], ...x})], groups);
        const whole = two('ok'); const files = {
            'a user with no password': two('a', {pw: null}), 'an unknown element': two('b').replace('<username>', '<shoe_size>9</shoe_size>\n<username>'), 'another document': '<?xml version="1.0"?>\n<articles xmlns="http://pkp.sfu.ca"><article/></articles>\n', 'not XML': 'name,email\nUna,una@mail.test\n', 'an empty file': ' ', 'cut short': whole.slice(0, 900),
            'a role given with no masthead choice': two('c', {roles: [R(SE, {masthead: null})]}), 'a defined role with no masthead choice': two('d', {}, [K.group('Reader'), K.group('Tapir Handler', {omit: ['masthead']})]), 'a defined role with no show title choice': two('e', {}, [K.group('Reader'), K.group('Tapir Handler', {omit: ['show_title']})]), 'a defined role of the journal with no show title choice': two('f', {}, [K.group('Reader', {omit: ['show_title']})]),
            'a user with no role': two('g', {roles: []}), 'no role defined': two('h').replace(/<user_groups>[\s\S]*<\/user_groups>/, ''), 'an empty given name': two('i', {given: ''}), 'no email': two('j').replace(/<email>[^<]*2@mail.test<\/email>\n/, ''),
        };
        let j = 0;
        for (const [k, xml] of Object.entries(files)) await S.step(k, async () => { const b = before(); const i = await X.import(c, `bad-${++j}`, xml); return short(c, {requests: i.requests, tabs: i.tabs, text: i.text, panel: flat(await X.panel().innerHTML().catch(() => null), 200), notices: i.notices, asked: i.asked, log: i.log, b, after: before(), made: K.accounts(c.t), screen: i.screen}); });
        await S.step('the same file complete', async () => { const i = await X.import(c, 'whole', whole); return {text: i.text, made: K.accounts(c.t)}; });
        await S.step('both roles defined in full', async () => { const i = await X.import(c, 'whole2', two('wh', {}, [K.group('Reader'), K.group('Tapir Handler')])); return {text: i.text, after: before()}; });
        const three = (reg) => K.file(['x1', 'x2', 'x3'].map((k) => K.user({username: c.u(k), given: k, family: 'Three', roles: [R('Reader')], registered: k === 'x2' ? reg : undefined})));
        await S.step('the second of three with no registration date', async () => { const i = await X.import(c, 'noreg', three(null)); const u = await S.users(c, 'noreg-users'); return short(c, {...i, panel: undefined, made: K.accounts(`${c.t}x`), x1: K.roles(c, c.u('x1')), users: {heading: u.heading, rows: u.rows.filter((x) => /Three/.test(x))}}); });
        await S.step('an existing account with no registration date', async () => { const i = await X.import(c, 'noreg-existing', K.file([K.user({username: c.u('x1'), registered: null, roles: [R('Author')]}), K.user({username: c.u('x4'), roles: [R('Reader')]})])); return {requests: i.requests, text: i.text, x1: K.roles(c, c.u('x1')), x4: K.roles(c, c.u('x4'))}; });
        await S.step('an empty registration date', async () => { const i = await X.import(c, 'emptyreg', K.file([K.user({username: c.u('y1'), registered: '', roles: [R('Reader')]}), K.user({username: c.u('y2'), registered: 'soon', roles: [R('Reader')]}), K.user({username: c.u('y3'), roles: [R('Reader')]})])); return short(c, {requests: i.requests, text: i.text, log: i.log, made: K.accounts(`${c.t}y`)}); });
        await S.step('the three again, each with a date', async () => { const i = await X.import(c, 'reg', three('2021-01-01 00:00:00')); return {requests: i.requests, text: i.text, made: K.accounts(`${c.t}x`)}; });
        await S.step('an empty given name between two whole users', async () => { const i = await X.import(c, 'nogiven', K.file(['z1', 'z2', 'z3'].map((k) => K.user({username: c.u(k), given: k === 'z2' ? '' : k, family: 'Given', roles: [R('Reader')]})))); return short(c, {requests: i.requests, text: i.text, made: K.accounts(`${c.t}z`), z1: K.roles(c, c.u('z1'))}); });
        await S.step('a 3.4 file', async () => {
            const root = path.join(ROOT, 'checkouts/stable-3_4_0', app.name), config = path.join(root, 'config.test.ds1.inc.php'); if (!fs.existsSync(config) || !fs.existsSync('/usr/bin/php8.2')) return '3.4 is not provisioned on this slot';
            const f = outFile('bad-v34.xml'); const r = spawnSync('/usr/bin/php8.2', ['tools/importExport.php', 'UserImportExportPlugin', 'export', f, 'publicknowledge', '3'], {cwd: root, env: {...process.env, PKP_CONFIG_FILE: config}, encoding: 'utf8', timeout: 120_000}); if (!fs.existsSync(f)) return {none: flat(`${r.stdout} ${r.stderr}`, 300)};
            // the 3.4 user's name and address made the journal's own, so that no seeded account is matched
            const xml = fs.readFileSync(f, 'utf8').replace(/<username>[^<]*</g, `<username>${c.u('v34')}<`).replace(/<email>[^<]*</g, `<email>${c.u('v34')}@mail.test<`); const i = await X.import(c, 'v34', xml); fs.writeFileSync(f, xml.replace(/\s*<password[^>]*>[\s\S]*?<\/password>/g, '')); fs.rmSync(outFile('bad-v34-import.xml'), {force: true});
            return {shape: {masthead: /<masthead>/.test(xml), show_title: /<show_title>/.test(xml), users: (xml.match(/<user>/g) || []).length}, requests: i.requests, tabs: i.tabs, text: i.text, log: i.log, account: K.account(c.u('v34'))};
        });
        await S.close();
    },

    async newrole(app, K) {
        const {SE, isOMP} = K; const c = await K.context('nr', {p: {roles: ['productionEditor'], givenName: 'Pia', familyName: 'Production'}}); note(`[${app.name}] part newrole: ${c.t}`); const S = await K.session(c.m, c); const {page, x: X, e: E} = S;
        const groups = () => K.q(`select (select min(setting_value) from user_group_settings s where s.user_group_id=g.user_group_id and setting_name='name' and locale='en') || ' role ' || role_id || ' default ' || is_default || ' show title ' || show_title || ' masthead ' || masthead || ' stages ' || coalesce((select string_agg(stage_id::text, ',') from user_group_stage x where x.user_group_id=g.user_group_id),'none') from user_groups g where context_id=${c.id} order by g.user_group_id desc limit 2`);
        const defs = [K.group('Reader'), K.group('Quokka Wrangler', {role: 4097, abbrev: 'QW'}).replace('<stage_assignments></stage_assignments>', '<stage_assignments>4:5</stage_assignments>')];
        await S.step('a role the file gives and does not define', async () => { const i = await X.import(c, 'undefined', K.file([K.user({username: c.u('a'), given: 'Ari', roles: [R('Quokka Wrangler'), R('Reader')]})])); return short(c, {text: i.text, a: K.roles(c, c.u('a')), groups: groups()}); });
        await S.step('a role the file defines and gives', async () => { const i = await X.import(c, 'defined', K.file([K.user({username: c.u('b'), given: 'Bea', roles: [R('Quokka Wrangler')]}), K.user({username: c.u('a'), roles: [R('Quokka Wrangler')]})], defs)); return short(c, {text: i.text, b: K.roles(c, c.u('b')), a: K.roles(c, c.u('a')), groups: groups()}); });
        await S.step('the same again', async () => { const i = await X.import(c, 'defined-again', K.file([K.user({username: c.u('b'), given: 'Bea', roles: [R('Quokka Wrangler')]})], defs)); return {text: i.text, b: K.roles(c, c.u('b')), groups: groups()}; });
        await S.step('the Roles list', async () => { await S.go(S.cu(c, '/management/settings/access')); await page.locator('#roles-button, button[role="tab"]:has-text("Roles")').last().click(); await page.locator('tr.gridRow').first().waitFor({timeout: T}); await S.settle(900); const s = await S.snap('roles-list'); return {rows: (await page.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 80)).filter((x) => /Quokka|Reader|Copyeditor/.test(x)), screen: s.file}; });
        await S.step('the Users list', async () => short(c, await S.users(c, 'users')));
        await S.close();
    },

    async move(app, K) {
        const {SE, JM} = K; const people = {moss: {roles: ['copyeditor'], givenName: 'Moss', familyName: 'Green'}, fern: {roles: ['author'], givenName: 'Fern', familyName: 'Leaf'}, hid: {roles: ['sectionEditor'], givenName: 'Hanna', familyName: 'Hidden', masthead: {sectionEditor: false}}, seen: {roles: ['sectionEditor'], givenName: 'Sina', familyName: 'Seen'}, cold: {roles: ['reader'], givenName: 'Cole', familyName: 'Cold'}, kee: {roles: ['keeper'], givenName: 'Kees', familyName: 'Keeper'}};
        const a = await K.context('va', people, {customRoles: [{key: 'keeper', name: 'Quokka Keeper', abbrev: 'QK', level: 'assistant', stages: ['copyediting']}]}); await sleep(2100);
        const b = await K.context('vb', {m: null, mm: {username: a.m, roles: ['manager']}}); note(`[${app.name}] part move: ${a.t} (source), ${b.t} (target)`);
        for (const u of ['m', 'moss', 'fern', 'hid', 'seen', 'kee']) await K.login(a, a.u(u), `${a.u(u)}${a.u(u)}`); await sleep(1100); const since = new Date();
        const S = await K.session(a.m, a); const {x: X, e: E} = S; let raw; const names = ['m', 'moss', 'fern', 'hid', 'seen', 'cold', 'kee'];
        const inB = () => Object.fromEntries(names.map((u) => [u, K.roles(b, a.u(u))]).concat([['admin', K.roles(b, 'admin')]])); const accounts = () => names.map((u) => K.account(a.u(u)));
        await S.step('exported from the first', async () => { await E.open(a); const d = await E.exportAll('moved'); raw = d.raw; return short(a, {...d, inA: names.map((u) => K.roles(a, a.u(u))), before: inB(), accounts: accounts()}); });
        await S.step('imported into the second', async () => { const was = accounts(); const i = await X.import(b, 'in', raw); fs.rmSync(outFile('move-in.xml'), {force: true}); return short(a, {...i, after: inB(), accounts: JSON.stringify(was) === JSON.stringify(accounts()) ? 'unchanged' : accounts(), newRole: K.q(`select count(*) from user_groups where context_id=${b.id}`)}); });
        await S.step('the second\'s screens', async () => short(a, {users: await S.users(b, 'users-b'), masthead: await S.publicPage(b, '/about/editorialMasthead', 'masthead-b'), mastheadA: await S.publicPage(a, '/about/editorialMasthead'), hid: await S.rolesPage(b, a.u('hid'), 'roles-hid')}));
        await S.step('the emails', async () => { const o = {}; await sleep(3000); for (const u of names) o[u] = await K.mails(a.u(u), since); o.admin = await app.mail.count({to: 'admin@mail.test', contains: b.t, since}); return o; });
        await S.step('the sign-ins to the second', async () => { const o = {}; for (const u of ['moss', 'cold']) o[u] = await K.login(b, a.u(u), `${a.u(u)}${a.u(u)}`); return o; });
        await S.step('imported a second time', async () => { const was = inB(); const i = await X.import(b, 'again', raw); fs.rmSync(outFile('move-again.xml'), {force: true}); return short(a, {lines: i.lines, text: i.text.slice(0, 100), same: JSON.stringify(was) === JSON.stringify(inB())}); });
        await S.close();
    },

    async future(app, K) {
        const {SE} = K; const AC = app.name.toUpperCase(); const c = await K.context('ft', {b: {roles: ['sectionEditor'], givenName: 'Bodil', familyName: 'Begun'}, e: {roles: [], pastRoles: [{role: 'sectionEditor', dateStart: '2020-01-01', dateEnd: '2021-06-30'}], givenName: 'Egon', familyName: 'Ended'}}); note(`[${app.name}] part future: ${c.t}`);
        const S = await K.session(c.m, c); const {page, x: X, e: E} = S; const inv = c.u('inv'), F = '2029-06-01';
        await S.step('by a users import', async () => { const i = await X.import(c, 'in', K.file([K.user({username: c.u('imp'), given: 'Imre', family: 'Imported', roles: [R(SE, {start: F})]}), K.user({username: c.u('d'), given: 'Dagny', family: 'During', roles: [R(SE, {start: '2020-01-01', end: '2030-12-31'})]})])); return {text: i.text, imp: K.roles(c, c.u('imp'))}; });
        await S.step('by an invitation', async () => {
            const o = {}; await S.go(S.cu(c, '/management/settings/access')); await page.getByRole('button', {name: 'Invite to a role'}).click(); await page.getByRole('heading', {name: /Search User/}).waitFor({timeout: T}); await page.getByLabel(/Search for a user by email address/).fill(`${inv}@mail.test`); await page.getByRole('button', {name: 'Search User', exact: true}).click(); await page.getByRole('heading', {name: /Enter details/}).waitFor({timeout: T}); await S.settle(300);
            await page.getByLabel(/^Given Name/).first().fill('Ingrid'); await page.getByLabel(/^Family Name/).first().fill('Invited').catch(() => {}); const row = page.getByRole('row').filter({has: page.getByLabel(/^Select a new role/)}).last(); await row.getByLabel(/^Select a new role/).selectOption({label: SE}); await row.getByRole('textbox').fill(F); await row.getByRole('combobox').last().selectOption({label: 'Appear on the masthead'}).catch(() => {}); o.details = (await S.snap('invite-details')).file;
            await page.getByRole('button', {name: 'Save And Continue'}).click(); await page.getByLabel(/^Subject/).waitFor({timeout: T}); await S.settle(800); await page.getByRole('button', {name: 'Invite user to the role'}).click(); await page.getByRole('dialog').filter({hasText: 'Invitation Sent'}).waitFor({timeout: T}).catch(() => {}); o.sent = flat((await S.snap('invite-sent')).text?.dialog, 200);
            const m = await K.mail(`${inv}@mail.test`); const link = ((m.html.match(/href=['"]([^'"]*\/invitation\/accept\?[^'"]+)['"]/i) || [])[1] || '').replace(/&amp;/g, '&'); const V = await K.session(null, c); const p = V.page; await p.goto(link); await p.getByRole('heading', {name: new RegExp(`Create ${AC} account`)}).waitFor({timeout: T}); await V.settle(1500);
            for (let i = 0; i < 3; i++) { await p.getByLabel(/^Username/).fill(inv); await p.getByLabel(/^Password/).fill(`${inv}${inv}`); if ((await p.getByLabel(/^Username/).inputValue()) === inv) break; await sleep(1000); } await p.getByRole('checkbox').check(); await p.getByRole('button', {name: 'Save and continue'}).click(); await p.getByRole('heading', {name: /Enter details/}).waitFor({timeout: T}); await V.settle(300); if (!(await p.getByLabel(/^Given Name/).first().inputValue().catch(() => ''))) await p.getByLabel(/^Given Name/).first().fill('Ingrid');
            await p.getByLabel(/^Country/).selectOption('CA'); await p.getByRole('button', {name: 'Save and continue'}).click(); await p.getByRole('heading', {name: /Review & create account/}).waitFor({timeout: T}); await V.settle(300); await p.getByRole('button', {name: new RegExp(`Accept And Continue to ${AC}`)}).click(); await p.getByRole('dialog').first().waitFor({timeout: T}).catch(() => {}); o.accepted = flat((await V.snap('invite-accepted')).text?.dialog, 200); await V.close(); o.inv = K.roles(c, inv); return o;
        });
        await S.step('"Export Users"', async () => { await E.open(c); const o = await E.who(c.t); await S.snap('export-list'); for (const w of ['Imre', 'Ingrid', 'Dagny', 'Egon']) { await E.open(c); await E.search(w); o[w] = await E.who(c.t); } await E.open(c); const d = await E.exportAll('all'); o.all = d.users; return short(c, o); });
        await S.step('Settings › Users & Roles', async () => short(c, await S.users(c, 'users')));
        await S.close();
    },

    async legacy(app, K) {
        const {SE, CT} = K; const c = await K.context('lg'); note(`[${app.name}] part legacy: ${c.t}`); const S = await K.session(c.m, c); const {x: X, e: E} = S;
        const xml = K.file([K.user({username: c.u('l'), given: 'Lotte', family: 'Legacy', roles: [R(SE, {start: '2018-01-01', end: '2020-01-01'}), R('Reader')]}), K.user({username: c.u('n'), given: 'Nico', family: 'Normal', roles: [R(SE, {start: '2018-01-01', end: '2020-01-01'}), R('Reader')]})]);
        await S.step('imported, then one row as a 3.5.0 release stored it', async () => { const i = await X.import(c, 'first', xml); const was = K.roles(c, c.u('l')); sql(app, `update user_user_groups set date_start=now()::timestamp(0) where date_end is not null and user_id=(select user_id from users where username='${c.u('l')}')`); return {text: i.text, was, now: K.roles(c, c.u('l')), history: await S.publicPage(c, '/about/editorialHistory', 'history-before')}; });
        await S.step('the same file again', async () => { const i = await X.import(c, 'again', xml); return {text: i.text, l: K.roles(c, c.u('l')), n: K.roles(c, c.u('n')), history: await S.publicPage(c, '/about/editorialHistory', 'history-after'), page: await S.rolesPage(c, c.u('l'), 'roles-l')}; });
        await S.step('exported and imported back', async () => { const d = await E.exportThese(c, [c.u('l'), c.u('n')], 'legacy'); const i = await X.import(c, 'back', d.raw); return short(c, {file: d.users, lines: i.lines, l: K.roles(c, c.u('l')), n: K.roles(c, c.u('n'))}); });
        await S.close();
    },

    async min(app, K) {
        const c = await K.context('mn'); note(`[${app.name}] part min: ${c.t} on ownServer()`); const own = await ownServer(app, {}); const a = own.app;
        try {
            const A = await K.session('admin', c, a); const p = A.page; const MIN = '#siteConfig-minPasswordLength-control';
            await A.step('the site\'s box', async () => { await A.go(a.url('/index.php/index/en/admin/settings')); await p.locator('[id="setup-button"]').first().click(); await p.locator('[id="settings-button"]').first().click(); await p.locator(MIN).waitFor({timeout: T}); await A.settle(500); const f = p.locator('form').filter({has: p.locator(MIN)}).first(); const o = {value: await p.locator(MIN).inputValue(), label: flat(await p.locator('label[for="siteConfig-minPasswordLength-control"]').innerText().catch(() => null)), tabs: [flat(await p.locator('[id="setup-button"]').first().innerText()), flat(await p.locator('[id="settings-button"]').first().innerText())]}; await A.snap('site-settings'); await p.locator('[id="siteConfig-title-control-en"]').fill('K4 site'); await p.locator(MIN).fill('10'); const w = p.waitForResponse((r) => /\/api\/v1\/site/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); o.save = (await w).status(); o.stored = sql(a, 'select min_password_length from site'); return o; });
            await A.close(); const S = await K.session(c.m, c, a); const pw = {s8: 'eightchr', s9: 'ninechars', t10: 'tencharact'};
            await S.step('8, 9 and 10 characters', async () => { const i = await S.x.import(c, 'in', K.file(Object.entries(pw).map(([k, v]) => K.user({username: c.u(k), pw: {plain: v}, roles: [R('Reader')]})))); const o = {lines: i.lines, accounts: K.accounts(c.t, a)}; for (const [k, v] of Object.entries(pw)) o[k] = await K.login(c, c.u(k), v, a); return short(c, o); });
            await S.close();
        } finally { own.close(); }
    },

    async email(app, K) {
        const c = await K.context('em'); note(`[${app.name}] part email: ${c.t}`); const S = await K.session(c.m, c); const {page} = S;
        await S.step('the way there', async () => { await S.go(S.cu(c, '/management/settings/workflow')); await page.locator('[id="emails-button"]').first().click(); await S.settle(800); const s = await S.snap('emails-tab'); const o = {text: flat(s.text && s.text.main, 300)}; await page.getByRole('link', {name: 'Add and edit templates'}).first().click().catch((e) => { o.err = flat(e.message, 120); }); await S.settle(1200); o.url = rel(page.url()).replace(c.t, '~'); return o; });
        await S.step('the template', async () => { await S.go(S.cu(c, '/management/settings/manageEmails')); const row = page.locator('.listPanel__item').filter({hasText: 'User Created'}).first(); await row.waitFor({timeout: T}); const o = {row: flat(await row.innerText(), 300)}; await row.getByRole('button').first().click(); await S.settle(4000); const s = await S.snap('template'); o.window = flat(s.text && s.text.dialog, 600); o.templates = (await page.locator('[role="dialog"] .listPanel__item').allInnerTexts()).map((x) => flat(x, 200)); o.boxes = await page.locator('[role="dialog"] input[type="text"]').evaluateAll((x) => x.map((e) => `${e.name || e.id}: ${e.value}`)); return o; });
        await S.close();
    },
};

forEachApp(async (app) => {
    const K = make(app, PART);
    if (app.name === 'ops' ? PART !== 'ops' : PART === 'ops') { console.log(`[k4] ${PART}: nothing on ${app.name}`); return; }
    if (!PARTS[PART]) throw new Error(`no PART ${PART}`);
    await PARTS[PART](app, K);
});
