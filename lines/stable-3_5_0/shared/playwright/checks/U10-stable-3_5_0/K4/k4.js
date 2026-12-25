// U10 on stable-3_5_0, claim check K4: Settings › Website › "Appearance" › "Editorial Masthead" and
// "Advanced", "Setup" › "Lists", and what the public and editorial pages make of them.
// Spec: lines/stable-3_5_0/docs/specs/U10-appearance-and-theming.md, Fields "Editorial Masthead",
// "Advanced", "Lists", Rules 26–30 and 36, Settings bullets 15–17, 19–21 and 24, register A3 (the
// masthead's half), A5, A11, A14, OMP3 and the retired OMP2.
//
// main's kept script runs on this version for the basic walk; a re-run needs it (its categories and
// covers phases stop here, and its dates phase belongs to K5):
//   L='PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U10-stable-3_5_0 PROBE_AGENT=ccK4m PROBE_RUN=s1 RUN=s1'
//   env $L PHASES=seed,fresh,masthead,enroll,mfr,advanced,lists,paging bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <app> shared/playwright/checks/U10/K4/k4.js
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U10-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U10-stable-3_5_0/K4/k4.js
// The second run is the same under s2. No other file is needed.
//
// PART: a comma list; the default is all. Each part seeds its own scratch context, tag prefix u10sk4,
// and signs in as its manager; the public side is a second, signed-out browser.
//   paging    thirteen published items in one category (a press's series, a preprint server's section):
//             category, series/section, Search, "Roles", "Users" (28 members) at 25/10, 1/2, 1/10, 1/3;
//             "Page links" refusals, very large numbers
//   masthead  roles of one level before the first save (A14: eight openings, the public page beside each),
//             a role's name clicked (A3), the end arrows, a role unticked and ticked again after a save,
//             {OMP} "Internal Reviewer" ticked, every role's "Consider role in masthead list", the French
//             tab and French public page
//   sheet     the style sheet: the box before and after "Save", a refused type, every kind of public and
//             editorial page, an item with two versions, a replacement in a browser that holds the first
//             file (OMP3), "Remove" (A5), leaving the tab unsaved
//   favicon   the favicon on the same pages, ".ico" and ".gif"; run under `xvfb-run -a` it also opens a
//             headed browser and reads which icon address that asks the server for
//   covers    {OMP} the two sizes: their refusals, and a large, a small and an unpublished book's cover, a
//             series' and a category's picture, before and after a change of size
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, apiAs, serverLog, drainJobs, outFile} = require('../../../probe');
const {execFileSync} = require('child_process');
const fs = require('fs');

const ALL = ['paging', 'masthead', 'sheet', 'favicon', 'covers'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const RUN = process.env.PROBE_RUN || '';
const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const bare = (u) => String(u || '').replace(/https?:\/\/[^/]+/, '');
const gd = (kind, w, h, [r, g, b]) => Buffer.from(execFileSync('php', ['-r', `$i=imagecreatetruecolor(${w},${h});imagefill($i,0,0,imagecolorallocate($i,${r},${g},${b}));ob_start();image${kind}($i);echo base64_encode(ob_get_clean());`], {encoding: 'utf8'}), 'base64');
const ico = (p) => { const h = Buffer.alloc(22); h.writeUInt16LE(1, 2); h.writeUInt16LE(1, 4); h[6] = 32; h[7] = 32; h.writeUInt16LE(1, 10); h.writeUInt16LE(32, 12); h.writeUInt32LE(p.length, 14); h.writeUInt32LE(22, 18); return Buffer.concat([h, p]); };
const css = (name, rgb) => ({name, mimeType: 'text/css', buffer: Buffer.from(`h1, h2, h3, h4, h5, h6 { color: rgb(${rgb}); }\n`)});
const F = {
    red: css('k4-red.css', '255, 0, 0'), green: css('k4-green.css', '0, 128, 0'),
    txt: {name: 'k4-notes.txt', mimeType: 'text/plain', buffer: Buffer.from('notes\n')},
    png: {name: 'k4-icon.png', mimeType: 'image/png', buffer: gd('png', 32, 32, [0, 120, 0])},
    gif: {name: 'k4-icon.gif', mimeType: 'image/gif', buffer: gd('gif', 32, 32, [0, 0, 160])},
    ico: {name: 'k4-icon.ico', mimeType: 'image/x-icon', buffer: ico(gd('png', 32, 32, [160, 0, 0]))},
    big: {name: 'k4-big.png', mimeType: 'image/png', buffer: gd('png', 400, 300, [200, 120, 0])},
    small: {name: 'k4-small.png', mimeType: 'image/png', buffer: gd('png', 60, 40, [0, 120, 200])},
};
const SIDE = {masthead: ['appearance', 'appearance-masthead'], advanced: ['appearance', 'advanced'], setup: ['appearance', 'appearance-setup'], lists: ['setup', 'lists']};

forEachApp(async (app) => {
    const isOjs = app.name === 'ojs', isOmp = app.name === 'omp', isOps = app.name === 'ops';
    const at = (c, p = '', l = 'en') => app.url(`/index.php/${c}${l ? `/${l}` : ''}${p}`);
    const fact = (k, v) => { record('facts', {[k]: v}, {merge: true}); console.log('[k4]', new Date().toISOString().slice(11, 19), app.name, k, JSON.stringify(v).slice(0, 700)); };
    const M = await launch(app), V = await launch(app);
    const page = M.page, vis = V.page;
    const asked = [];
    page.on('dialog', (d) => { asked.push(`${d.type()}: ${d.message()}`); d.accept().catch(() => {}); });
    const snap = async (p, name) => { const s = await screen(p).catch((e) => ({error: String(e.message)})); record(name, s); await shot(p, name).catch(() => {}); return s; };
    const step = async (name, fn) => { try { await fn(); } catch (e) { fact(`ERROR-${name}`, String(e.stack || e).slice(0, 700)); await shot(page, `error-${name}`).catch(() => {}); } };
    const go = async (p, url) => { const r = await p.goto(url); await idle(p); return r ? r.status() : null; };
    const as = async (u, c) => { await signIn(page, u, {contextPath: c}); await idle(page); };
    const openSide = async (c, side, l = 'en') => {
        const [top, id] = SIDE[side];
        await page.goto('about:blank'); await go(page, at(c, '/management/settings/website', l));
        await page.locator(`#${top}-button`).first().click(); await idle(page);
        await page.locator(`#${id}-button`).first().click(); await idle(page); await sleep(600);
        return page.locator(`[role="tabpanel"]#${id}`).first();
    };
    const save = async (pn) => {
        const form = pn.locator('form').first();
        const btn = form.getByRole('button', {name: /^(Save|Enregistrer)$/}).last();
        if (await btn.isDisabled()) return {disabled: true};
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+$/.test(r.url()) && r.request().method() !== 'GET', {timeout: 30_000}).catch(() => null);
        const none = sleep(4000).then(() => null);
        await btn.click();
        const early = await form.locator('.pkpFieldError:visible').first().waitFor({timeout: 700}).then(() => true).catch(() => false);
        const r = early ? await Promise.race([w, none]) : await w;
        const saved = await form.locator('.pkpFormPage__status', {hasText: /^\s*(Saved|Enregistré.*)\s*$/}).first().waitFor({timeout: 5000}).then(() => true).catch(() => false);
        await idle(page); await sleep(300);
        return {status: r ? r.status() : 'nothing sent', saved, errors: (await form.locator('.pkpFieldError:visible').allInnerTexts()).map((x) => flat(x)), foot: saved ? undefined : flat(await form.locator('.pkpFormErrors').first().textContent().catch(() => ''))};
    };
    const people = (c, more = []) => [{username: `${c}m`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'}, {username: `${c}a`, roles: ['author'], givenName: 'Ada', familyName: 'Author'}, ...more];
    const itemUrl = (c, id) => at(c, `${isOjs ? '/article/view' : isOmp ? '/catalog/book' : '/preprint/view'}/${id}`);
    const seedItem = async (c, key, extra) => (await app.api.createSubmission({tag: `${c}${key}`, context: c, submitter: `${c}a`, published: true, ...extra})).submissionId;
    /** The Roles tab's grid. */
    const rolesGrid = async (c) => { await go(page, at(c, '/management/settings/access')); await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await idle(page); const g = page.locator('div[id^="component-grid-settings-roles-usergroupgrid"]').first(); await g.locator('tr.gridRow').first().waitFor({timeout: T}); await sleep(400); return g; };
    const roleBox = async (c, name, value) => {
        await rolesGrid(c);
        const row = page.getByRole('row', {name: new RegExp(`Settings ${name.replace(/[()]/g, '\\$&')} `)}).first();
        await row.getByRole('link', {name: 'Settings'}).click();
        await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click();
        const form = page.locator('#userGroupForm'); await form.waitFor({timeout: T}); await idle(page); await sleep(300);
        const box = form.getByRole('checkbox', {name: 'Consider role in masthead list'});
        const before = (await box.count()) ? await box.isChecked() : 'no box';
        if (value === undefined) return before;
        await box.setChecked(value);
        const w = page.waitForResponse((r) => r.url().includes('update-user-group'), {timeout: T}).catch(() => null);
        await form.getByRole('button', {name: 'OK', exact: true}).click(); const r = await w; await idle(page);
        return {before, after: value, status: r ? r.status() : null};
    };

    try {
        // ======================================================================== paging
        if (on('paging')) await step('paging', async () => {
            const c = tag('u10sk4p');
            const readers = Array.from({length: 26}, (_, i) => ({username: `${c}r${i + 1}`, roles: ['reader'], givenName: `Rita${i + 1}`, familyName: 'Reader'}));
            await app.api.createContext({tag: c, context: {name: `K4 Paging ${RUN}`, acronym: 'K4P'}, users: people(c, readers), categories: [{path: 'k4cat', title: 'K4 Category'}, {path: 'k4days', title: 'K4 Days'}], ...(isOmp ? {series: [{path: 'k4ser', title: 'K4 Series'}]} : {})});
            for (let i = 1; i <= 13; i++) await seedItem(c, `s${i}`, {title: `Zephyr item ${String(i).padStart(2, '0')}`, categories: ['k4cat'], ...(isOmp ? {series: 'k4ser'} : {})});
            // the other end of the order: items of different days
            for (let i = 1; i <= 6; i++) await seedItem(c, `d${i}`, {title: `Dated item ${i}`, categories: ['k4days'], datePublished: `2024-0${i}-10`});
            await drainJobs(app);
            note(`K4 [${app.name}] ${RUN}: paging ${c} (13 published items in one category, 28 members)`);
            await as(`${c}m`, c);
            const setLists = async (ipp, npl) => { const pn = await openSide(c, 'lists'); if (ipp !== null) await pn.locator('input[name="itemsPerPage"]').fill(String(ipp)); if (npl !== null) await pn.locator('input[name="numPageLinks"]').fill(String(npl)); return save(pn); };
            // the refusals of "Page links", each on a freshly opened tab
            const refusals = {};
            for (const v of ['abc', '2.5', '-1', '0', '']) refusals[v || 'empty'] = await setLists(null, v);
            await snap(page, 'p0-pagelinks-empty');
            const pn0 = await openSide(c, 'lists'); refusals.kept = await pn0.locator('input[name="numPageLinks"]').inputValue();
            fact('lists-refusals', refusals);
            const section = isOps ? `/preprints/section/${sql(app, `select p.setting_value from sections s join servers j on j.server_id=s.server_id join section_settings p on p.section_id=s.section_id and p.setting_name='path' where j.path='${c}' order by s.section_id limit 1`)}` : null;
            const LISTS = {category: isOps ? '/preprints/category/k4cat' : '/catalog/category/k4cat', days: isOps ? '/preprints/category/k4days' : '/catalog/category/k4days', ...(isOmp ? {series: '/catalog/series/k4ser', catalog: '/catalog'} : {}), ...(isOps ? {section, preprints: '/preprints'} : {}), search: '/search/search?query=Zephyr'};
            const SUM = isOjs ? '.obj_article_summary' : isOmp ? '.obj_monograph_summary' : '.obj_preprint_summary';
            const read = async (status) => vis.evaluate((sel) => {
                const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
                const body = document.body.innerText.replace(/\s+/g, ' ');
                const nav = document.querySelector('.cmp_pagination');
                const m = body.match(/\d+ - \d+ of \d+ items.*?(?=Search |Make a|Information|Platform|$)/);
                return {address: location.pathname.replace(/^\/index\.php\/[^/]+/, '') + location.search.replace(/.*searchPage/, '?searchPage'), h1: t(document.querySelector('h1')), titles: [...new Set([...document.querySelectorAll(sel)].map((e) => (e.innerText.match(/(Zephyr|Dated) item \d+/) || [''])[0]))].map((x) => x.replace(/^.*item /, '')).join(' '), nav: nav ? t(nav) : null, numbers: m ? m[0].slice(0, 90) : null};
            }, SUM).then((r) => ({status, ...r}));
            const follow = async (text) => { const a = vis.locator('main a, .pkp_structure_main a').filter({hasText: new RegExp(`^\\s*${text}\\s*$`)}).last(); if (!(await a.count())) return false; await a.click(); await idle(vis); return true; };
            for (const [ipp, npl] of [[25, 10], [1, 2], [1, 10], [1, 3]]) {
                const o = {save: await setLists(ipp, npl)};
                for (const [k, p] of Object.entries(LISTS)) {
                    const l = {first: await read(await go(vis, at(c, p)))};
                    await snap(vis, `p-${ipp}-${npl}-${k}`);
                    if (ipp === 1) {
                        if (k === 'search') {
                            const visit = async (n) => read(await go(vis, vis.url().replace(/#.*$/, '').replace(/([?&])searchPage=\d+/, `$1searchPage=${n}`)));
                            await follow('2'); l.p2 = await read();
                            for (const n of [3, 7, 12, 13]) l[`p${n}`] = await visit(n);
                        } else if (npl === 2) {
                            const order = [l.first.titles]; let n = 1;
                            while (await follow('Next')) { n++; const r = await read(); order.push(r.titles); if (n === 2) { l.second = r; await snap(vis, `p-${ipp}-${npl}-${k}-2`); } if (n === 7) l.middle = r; l.last = r; if (n > 15) break; }
                            l.pages = n; l.order = order.join(','); l.distinct = new Set(order).size;
                            await snap(vis, `p-${ipp}-${npl}-${k}-last`);
                        }
                    }
                    o[k] = l;
                }
                const g = await rolesGrid(c);
                const gp = async () => ({rows: await g.locator('tr.gridRow').count(), foot: flat(await g.locator('.gridPaging').innerText().catch(() => ''), 160)});
                o.roles = {first: await gp()}; await snap(page, `p-${ipp}-${npl}-roles`);
                if (ipp === 1) {
                    const total = Number((o.roles.first.foot.match(/of (\d+) items/) || [])[1]);
                    for (const n of [2, 3, 4]) { const a = g.locator('.gridPaging a').filter({hasText: new RegExp(`^\\s*${n}\\s*$`)}).first(); if (!(await a.count())) break; await a.click(); await idle(page); await sleep(700); o.roles[`p${n}`] = await gp(); }
                    const e = g.locator('.gridPaging a').filter({hasText: '>>'}).first(); if (await e.count()) { await e.click(); await idle(page); await sleep(700); o.roles.last = await gp(); }
                    o.roles.total = total;
                    const sel = g.locator('.gridPaging select').first(); await sel.selectOption('10'); await idle(page); await sleep(900); o.roles.tenChosen = await gp();
                }
                await go(page, at(c, '/management/settings/access')); await sleep(700);
                const users = page.getByRole('table', {name: /Current Users/}).first();
                o.users = {rows: await users.locator('tbody tr').count(), showing: flat((await page.getByText(/Showing \d+ to \d+ of \d+/).allInnerTexts()).join(' | '), 100)};
                await snap(page, `p-${ipp}-${npl}-users`);
                fact(`paging-${ipp}-${npl}`, o);
            }
            // a page of five: the pages of the same-day lists walked by "Next", and which items none of them held
            const five = {save: await setLists(5, 10)};
            for (const [k, p] of Object.entries(LISTS)) {
                if (['search', 'series'].includes(k)) continue;
                await go(vis, at(c, p)); const r = await read(); const pg = [r.titles]; await snap(vis, `p-5-${k}-1`);
                while (pg.length < 6 && await follow('Next')) { pg.push((await read()).titles); await snap(vis, `p-5-${k}-${pg.length}`); }
                const all = pg.join(' ').split(' '); five[k] = {pages: pg, shown: all.length, distinct: new Set(all).size, of: r.nav};
            }
            fact('paging-5', five);
            const huge = {};
            for (const v of ['99999999999', '99999999999999999999']) {
                const pn = await openSide(c, 'lists'); await pn.locator('input[name="itemsPerPage"]').fill(v); const s = await save(pn);
                const back = await (await openSide(c, 'lists')).locator('input[name="itemsPerPage"]').inputValue();
                const st = {}; for (const [k, p] of Object.entries(LISTS)) st[k] = await read(await go(vis, at(c, p)));
                await go(page, at(c, '/management/settings/access')); await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await idle(page); await sleep(800);
                huge[v] = {save: s, back, pages: st, roles: flat(await page.locator('.gridPaging').first().innerText().catch(() => 'no paging'), 120)};
            }
            await setLists(25, 10); fact('lists-huge', huge);
        });

        // ====================================================================== masthead
        if (on('masthead')) await step('masthead', async () => {
            const c = tag('u10sk4m');
            const late = isOps ? null : 'Copyeditor';
            const top = isOps ? null : 'Production editor';
            const more = [{username: `${c}se`, roles: ['sectionEditor'], givenName: 'Sami', familyName: 'Section'}, {username: `${c}px`, roles: ['reader'], givenName: 'Pia', familyName: 'Past', pastRoles: [{role: 'sectionEditor'}, {role: 'editorialBoardMember'}]}, {username: `${c}eb`, roles: ['editorialBoardMember'], givenName: 'Ebba', familyName: 'Board'}];
            if (!isOps) more.push({username: `${c}ed`, roles: ['editor'], givenName: 'Edna', familyName: 'Editor'}, {username: `${c}ce`, roles: ['copyeditor'], givenName: 'Cora', familyName: 'Copy'}, {username: `${c}pe`, roles: ['productionEditor'], givenName: 'Piet', familyName: 'Production'}, {username: `${c}le`, roles: ['layoutEditor'], givenName: 'Lea', familyName: 'Layout'});
            await app.api.createContext({tag: c, context: {name: `K4 Masthead ${RUN}`, acronym: 'K4M', primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, users: people(c, more)});
            note(`K4 [${app.name}] ${RUN}: masthead ${c} (a member in each masthead role)`);
            await as(`${c}m`, c);
            const rows = (pn) => pn.locator('label.pkpFormField--options__option').filter({has: page.locator('.orderer__up')});
            const order = async (pn) => (await rows(pn).locator('.pkpFormField--options__optionLabel').allInnerTexts()).map((x) => flat(x));
            const pub = async (l = 'en') => { const o = {}; for (const p of ['editorialMasthead', 'editorialHistory']) { await go(vis, at(c, `/about/${p}`, l)); o[p] = (await vis.locator('.pkp_structure_main h2, main h2').allInnerTexts()).map((x) => flat(x, 80)); } return o; };
            // every role's box as the context arrives
            const g = await rolesGrid(c);
            const names = (await g.locator('tr.gridRow').evaluateAll((trs) => trs.map((r) => { const td = r.querySelectorAll('td')[0]; return td.innerText.replace(/\s+/g, ' ').replace(/^\s*Settings\s*/, '').trim(); }))).filter(Boolean);
            const boxes = {}; for (const n of names) boxes[n] = await roleBox(c, n).catch((e) => `error ${flat(e.message, 80)}`);
            fact('masthead-role-boxes', boxes);
            const seen = [];
            const openings = async (label, n) => { for (let i = 0; i < n; i++) { const pn = await openSide(c, 'masthead'); seen.push({label, tab: await order(pn), pub: (await pub()).editorialMasthead}); } };
            await openings('new', 1); await snap(page, 'm-new');
            if (!isOps) {
                await roleBox(c, late, true); await openings(`${late} ticked`, 3);
                await roleBox(c, top, true); await openings(`${top} ticked`, 2);
                await roleBox(c, 'Editorial Board Member', true); await openings('"OK" on Editorial Board Member, nothing changed', 2);
                await roleBox(c, late, true); await openings(`"OK" on ${late}, nothing changed`, 2);
                if (isOmp) { await roleBox(c, 'Internal Reviewer', true); await openings('Internal Reviewer ticked', 1); }
            } else { await roleBox(c, 'Author', true); await openings('Author ticked', 2); }
            await snap(page, 'm-ticked'); fact('masthead-openings', seen);
            // A3: a role's name clicked; the first row's up arrow and the last row's down arrow
            const o = {}; let pn = await openSide(c, 'masthead');
            const saveBtn = pn.getByRole('button', {name: 'Save', exact: true}).last();
            o.before = await order(pn); o.saveEnabledUntouched = await saveBtn.isEnabled();
            await rows(pn).nth(0).locator('.orderer__up').click(); o.firstUp = await order(pn);
            await rows(pn).last().locator('.orderer__down').click(); o.lastDown = await order(pn);
            await rows(pn).last().locator('.pkpFormField--options__optionLabel').click(); await sleep(300); o.lastNameClicked = await order(pn);
            await rows(pn).nth(0).locator('.pkpFormField--options__optionLabel').click(); await sleep(300); o.firstNameClicked = await order(pn);
            await rows(pn).nth(1).locator('.orderer__dragDrop').click(); await sleep(300); o.secondHandleClicked = await order(pn);
            o.names = await rows(pn).nth(0).evaluate((e) => [...e.querySelectorAll('button')].map((b) => b.textContent.trim())); o.aria = flat(await rows(pn).nth(0).locator('xpath=ancestor::fieldset[1]').ariaSnapshot(), 900);
            await snap(page, 'm-clicked'); fact('masthead-clicks', o);
            // saved, then a role of the list unticked and ticked again with no save between
            pn = await openSide(c, 'masthead'); await rows(pn).nth(1).locator('.orderer__up').click(); await sleep(300);
            const s = {moved: await order(pn), save: await save(pn), samePage: await order(pn), reloaded: await order(await openSide(c, 'masthead')), pub: await pub()};
            const again = s.reloaded[0]; s.again = again;   // the first of the saved order
            await roleBox(c, again, false); s.unticked = await order(await openSide(c, 'masthead')); s.untickedPub = await pub();
            await roleBox(c, again, true); s.reticked = await order(await openSide(c, 'masthead'));
            await roleBox(c, again, false); pn = await openSide(c, 'masthead'); s.saveWithout = await save(pn);
            await roleBox(c, again, true); s.retickedAfterSave = await order(await openSide(c, 'masthead')); s.pubEnd = await pub();
            fact('masthead-saved', s); await snap(vis, 'm-public-history');
            // French
            pn = await openSide(c, 'masthead', 'fr_CA');
            const fr = {tab: flat(await page.locator('#appearance-masthead-button').first().innerText()), roles: await order(pn), text: flat(await pn.innerText(), 1500), arrows: (await pn.locator('button.orderer__up, button.orderer__down').allInnerTexts()).slice(0, 4)}; await snap(page, 'm-fr');
            fr.pub = await pub('fr_CA'); await snap(vis, 'm-fr-public'); fact('masthead-fr', fr);
        });

        // ==================================================== pages used by sheet and favicon
        const publicPages = (c, id) => ({home: at(c), item: itemUrl(c, id), about: at(c, '/about'), masthead: at(c, '/about/editorialMasthead'), search: at(c, '/search/search?query=Zephyr'), list: at(c, isOjs ? '/issue/archive' : isOmp ? '/catalog' : '/preprints'), login: at(c, '/login'), register: at(c, '/user/register'), contact: at(c, '/about/contact'), missing: at(c, '/about/nosuchpage')});
        const editorial = (c, id) => ({dashboard: at(c, '/dashboard/editorial'), workflow: at(c, `/dashboard/editorial?workflowSubmissionId=${id}`), website: at(c, '/management/settings/website'), access: at(c, '/management/settings/access'), wizard: at(c, '/submission'), statistics: at(c, isOps ? '/stats/publications' : '/stats/editorial'), profile: at(c, '/user/profile')});
        const head = (p, kind) => p.evaluate((k) => (k === 'icon' ? [...document.querySelectorAll('link[rel~="icon"]')] : [...document.querySelectorAll('link[rel="stylesheet"]')]).map((l) => (l.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')).filter((h) => k === 'icon' || /\/public\//.test(h) || true).slice(k === 'icon' ? 0 : -2), kind);
        const headings = (p) => p.evaluate(() => { const o = {}; for (const h of document.querySelectorAll('h1,h2,h3,h4')) { if (!h.getClientRects().length) continue; const c = getComputedStyle(h).color; (o[c] = o[c] || []).push(`${h.tagName} ${h.innerText.replace(/\s+/g, ' ').trim().slice(0, 40)}`); } return o; });
        const field = (pn, f) => pn.locator(`[id^="appearanceAdvanced-${f}-control"]`).first().locator('xpath=ancestor::div[contains(concat(" ",normalize-space(@class)," ")," pkpFormField ")][1]');
        const boxOf = (pn, f) => field(pn, f).evaluate((r) => { const v = (e) => e.getClientRects().length && !e.closest('.-screenReader'); const t = (e) => e.innerText.replace(/\s+/g, ' ').trim(); return {name: [...r.querySelectorAll('.pkpFormField--upload__fileName')].map(t), links: [...r.querySelectorAll('.pkpFormField--upload__fileName a')].map((a) => a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')), buttons: [...r.querySelectorAll('button')].filter(v).map((b) => t(b) + (b.disabled ? ' [disabled]' : '')), errors: [...r.querySelectorAll('.pkpFieldError, .dz-error-message')].filter(v).map(t).filter(Boolean)}; });
        const put = async (pn, f, file, l = null) => { const w = page.waitForResponse((r) => /temporaryFiles/.test(r.url()), {timeout: 6000}).catch(() => null); await pn.locator(`[id="appearanceAdvanced-${f}-hiddenFileId${l ? `-${l}` : ''}"]`).setInputFiles(file); const r = await w; await idle(page); await sleep(700); return r ? r.status() : 'nothing sent'; };
        const press = async (pn, f, name) => { await field(pn, f).getByRole('button', {name, exact: true}).first().click(); await sleep(500); };
        const seedSmall = async (key) => {
            const c = tag(`u10sk4${key}`);
            await app.api.createContext({tag: c, context: {name: `K4 ${key} ${RUN}`, acronym: 'K4S', primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], description: {en: '<p>K4 summary.</p>'}}, users: people(c), enableAnnouncements: true, numAnnouncementsHomepage: 1, announcements: [{title: {en: 'K4 news'}, descriptionShort: {en: '<p>Short.</p>'}}]});
            const id = await seedItem(c, 's1', {title: 'Zephyr styled item', abstract: '<p>An abstract.</p>'});
            await drainJobs(app); await as(`${c}m`, c); return {c, id};
        };

        // ========================================================================= sheet
        if (on('sheet')) await step('sheet', async () => {
            const {c, id} = await seedSmall('s');
            note(`K4 [${app.name}] ${RUN}: style sheet ${c}, item ${id}`);
            // a second published version, through the requests the workflow page sends
            const pid = sql(app, `select max(publication_id) from publications where submission_id=${id}`);
            const v = await apiAs(page, 'POST', `submissions/${id}/publications/${pid}/version`); const vid = v.ok() ? (await v.json()).id : null;
            const p2 = vid ? await apiAs(page, 'PUT', `submissions/${id}/publications/${vid}/publish`) : null;
            fact('sheet-version', {create: v.status(), publish: p2 && p2.status(), said: p2 && !p2.ok() ? flat(await p2.text(), 300) : undefined});
            const plain = {}; for (const [k, u] of Object.entries({home: at(c), item: itemUrl(c, id)})) { await go(vis, u); plain[k] = await headings(vis); }
            const o = {plain}; let pn = await openSide(c, 'advanced');
            o.empty = {box: await boxOf(pn, 'styleSheet'), languageTabs: await field(pn, 'styleSheet').locator('.pkpFormField__localeProgress, .pkpFormLocales, [class*="multilingual"]').count(), text: flat(await pn.innerText(), 900), labels: (await pn.locator('.pkpFormFieldLabel, legend').allInnerTexts()).map((x) => flat(x, 80))};
            o.accept = await pn.locator('input[type="file"]').evaluateAll((e) => e.map((x) => x.accept)); o.fileInputs = await page.locator('input.dz-hidden-input').evaluateAll((e) => e.map((x) => x.accept));
            await snap(page, 's-advanced-empty');
            o.txt = {sent: await put(pn, 'styleSheet', F.txt), box: await boxOf(pn, 'styleSheet')};
            pn = await openSide(c, 'advanced');
            o.up = {sent: await put(pn, 'styleSheet', F.red), box: await boxOf(pn, 'styleSheet')};
            o.save = await save(pn); o.afterSave = await boxOf(pn, 'styleSheet'); await sleep(12_000); o.later = await boxOf(pn, 'styleSheet'); await snap(page, 's-advanced-saved');
            o.switched = await (async () => { await page.locator('#appearance-setup-button').first().click(); await sleep(400); await page.locator('#advanced-button').first().click(); await sleep(400); return boxOf(pn, 'styleSheet'); })();
            pn = await openSide(c, 'advanced'); o.reloaded = await boxOf(pn, 'styleSheet'); await snap(page, 's-advanced-reloaded');
            fact('sheet-box', o);
            const pages = {public: {}, editorial: {}};
            for (const [k, u] of Object.entries(publicPages(c, id))) { const s = await go(vis, u); pages.public[k] = {status: s, last: await head(vis, 'css'), headings: await headings(vis)}; if (['home', 'item'].includes(k)) await snap(vis, `s-red-${k}`); }
            for (const [k, u] of Object.entries(editorial(c, id))) { const s = await go(page, u); await sleep(500); const all = await page.evaluate(() => [...document.querySelectorAll('link[rel="stylesheet"]')].filter((l) => /styleSheet\.css/.test(l.href)).length); pages.editorial[k] = {status: s, at: bare(page.url()).slice(0, 90), loads: all, headings: await headings(page)}; }
            await go(page, at(c)); pages.managerHome = {last: await head(page, 'css'), headings: await headings(page)};
            fact('sheet-pages', pages);
            // a replacement: this browser holds the first file
            const R = {before: {last: await head(vis, 'css')}}; await go(vis, at(c)); R.before = {last: await head(vis, 'css'), headings: await headings(vis)};
            const link = R.before.last[1]; const h = await vis.request.get(app.url(link)); R.fileHeaders = Object.fromEntries(Object.entries(h.headers()).filter(([k]) => /cache|expires|etag|modified/i.test(k)));
            pn = await openSide(c, 'advanced'); await press(pn, 'styleSheet', 'Remove'); R.removed = await boxOf(pn, 'styleSheet'); await press(pn, 'styleSheet', 'Restore Original').catch((e) => { R.restore = flat(e.message, 100); }); R.restored = await boxOf(pn, 'styleSheet');
            await press(pn, 'styleSheet', 'Remove'); R.up = await put(pn, 'styleSheet', F.green); R.save = await save(pn);
            await go(vis, at(c)); R.after = {last: await head(vis, 'css'), headings: await headings(vis)}; await snap(vis, 's-green-home');
            await go(vis, at(c, '/about')); R.afterAbout = {last: await head(vis, 'css'), headings: await headings(vis)}; fact('sheet-replaced', R);
            // left unsaved: "Remove", then a side tab, then a link of the side menu
            const L = {}; pn = await openSide(c, 'advanced'); await press(pn, 'styleSheet', 'Remove'); const n0 = asked.length;
            await page.locator('#appearance-setup-button').first().click(); await sleep(400); await page.locator('#advanced-button').first().click(); await sleep(400); L.back = await boxOf(pn, 'styleSheet');
            await page.locator('nav a[href*="settings/distribution"]').first().click().catch(async () => { await go(page, at(c, '/management/settings/distribution')); }); await idle(page); L.left = bare(page.url()); L.asked = asked.slice(n0);
            L.reopened = await boxOf(await openSide(c, 'advanced'), 'styleSheet'); fact('sheet-left', L);
            // "Remove" and "Save"
            const X = {}; pn = await openSide(c, 'advanced'); const href = (await boxOf(pn, 'styleSheet')).links[0]; await press(pn, 'styleSheet', 'Remove'); X.save = await save(pn); X.samePage = await boxOf(pn, 'styleSheet'); X.reloaded = await boxOf(await openSide(c, 'advanced'), 'styleSheet');
            for (const [k, u] of Object.entries({home: at(c), item: itemUrl(c, id), about: at(c, '/about')})) { await go(vis, u); X[k] = {last: await head(vis, 'css'), red: Object.keys(await headings(vis))}; } await snap(vis, 's-removed-about');
            const r = await vis.goto(app.url(href)); X.oldAddress = {href, status: r.status(), body: flat(await r.text(), 80)}; fact('sheet-removed', X);
            // the "Restore Original" the box still offers after that "Save", then "Save" again
            const Z = {}; pn = await openSide(c, 'advanced'); await put(pn, 'styleSheet', F.red); Z.put = await save(pn); pn = await openSide(c, 'advanced'); await press(pn, 'styleSheet', 'Remove'); Z.removed = await save(pn);
            await press(pn, 'styleSheet', 'Restore Original'); Z.box = await boxOf(pn, 'styleSheet'); Z.saveAgain = await save(pn); await snap(page, 's-restored-saved'); Z.reloaded = await boxOf(await openSide(c, 'advanced'), 'styleSheet');
            await go(vis, at(c)); Z.home = {last: await head(vis, 'css'), headings: await headings(vis)}; fact('sheet-restored', Z);
        });

        // ======================================================================= favicon
        if (on('favicon')) await step('favicon', async () => {
            const {c, id} = await seedSmall('f'); note(`K4 [${app.name}] ${RUN}: favicon ${c}, item ${id}`);
            const o = {none: {}}; for (const [k, u] of Object.entries(publicPages(c, id))) { await go(vis, u); o.none[k] = await head(vis, 'icon'); }
            for (const [k, u] of Object.entries(editorial(c, id))) { await go(page, u); o.none[k] = await head(page, 'icon'); }
            const headed = async (label) => {
                if (!process.env.DISPLAY) return 'no display';
                const log = serverLog(app), from = log.mark(); const H = await launch(app, {headless: false}); const heard = [];
                H.context && H.context.on('request', (r) => { if (/favicon/i.test(r.url())) heard.push(bare(r.url())); });
                await H.page.goto(at(c)); await sleep(3500); await H.close();
                const inLog = fs.existsSync ? log.requests(from).filter((r) => /favicon/i.test(r.path)).map((r) => `${r.status} ${r.path}`) : [];
                return {label, heard, inLog: [...new Set(inLog)]};
            };
            o.headedNone = await headed('none');
            const r = await vis.request.get(app.url('/favicon.ico')); o.rootIcon = {status: r.status(), type: r.headers()['content-type'], bytes: (await r.body()).length};
            for (const k of ['ico', 'gif', 'png']) {
                let pn = await openSide(c, 'advanced'); const x = {}; const had = await field(pn, 'favicon').getByRole('button', {name: 'Remove', exact: true}).count(); if (had) await press(pn, 'favicon', 'Remove');
                x.up = await put(pn, 'favicon', F[k], 'en'); x.box = await boxOf(pn, 'favicon'); x.save = await save(pn); await snap(page, `f-${k}-saved`);
                await go(vis, at(c)); x.home = await head(vis, 'icon'); const fr = await vis.request.get(app.url(x.home[0] || '/nothing')); x.file = {status: fr.status(), type: fr.headers()['content-type']}; o[k] = x;
            }
            o.txt = await (async () => { const pn = await openSide(c, 'advanced'); await press(pn, 'favicon', 'Remove'); return {sent: await put(pn, 'favicon', F.txt, 'en'), box: await boxOf(pn, 'favicon')}; })();
            o.set = {}; for (const [k, u] of Object.entries(publicPages(c, id))) { await go(vis, u); o.set[k] = await head(vis, 'icon'); }
            for (const [k, u] of Object.entries(editorial(c, id))) { await go(page, u); o.set[k] = await head(page, 'icon'); }
            o.headedSet = await headed('set');
            const Z = {}; let pz = await openSide(c, 'advanced'); await press(pz, 'favicon', 'Remove'); Z.removed = await save(pz); await go(vis, at(c)); Z.homeRemoved = await head(vis, 'icon');
            await press(pz, 'favicon', 'Restore Original'); Z.box = await boxOf(pz, 'favicon'); Z.saveAgain = await save(pz); await snap(page, 'f-restored-saved'); Z.reloaded = await boxOf(await openSide(c, 'advanced'), 'favicon'); await snap(page, 'f-restored-reloaded');
            await go(vis, at(c)); Z.home = await head(vis, 'icon'); if (Z.home[0]) Z.file = (await vis.request.get(app.url(Z.home[0]))).status(); o.restored = Z; fact('favicon', o);
        });

        // ======================================================================== covers
        if (on('covers') && isOmp) await step('covers', async () => {
            const c = tag('u10sk4c');
            await app.api.createContext({tag: c, context: {name: `K4 Covers ${RUN}`, acronym: 'K4C'}, users: people(c), series: [{path: 'k4ser', title: 'K4 Series'}], categories: [{path: 'k4cat', title: 'K4 Category'}]});
            const S = {}; for (const [k, pub] of [['big', false], ['small', false], ['waiting', false]]) S[k] = (await app.api.createSubmission({tag: `${c}${k}`, context: c, submitter: `${c}a`, title: `K4 ${k} cover`, categories: ['k4cat'], series: 'k4ser', published: pub, decisions: ['skipExternalReview']})).submissionId;
            note(`K4 [${app.name}] ${RUN}: covers ${c}, books ${JSON.stringify(S)}`); await as(`${c}m`, c);
            const bad = {}; for (const [w, h] of [['106', ''], ['106', '0'], ['106', 'abc'], ['2.5', '100'], ['-5', '-5']]) { const pn = await openSide(c, 'advanced'); await pn.locator('input[name="coverThumbnailsMaxWidth"]').fill(w); await pn.locator('input[name="coverThumbnailsMaxHeight"]').fill(h); bad[`${w}x${h || 'empty'}`] = await save(pn); }
            await snap(page, 'c-refused'); let pn = await openSide(c, 'advanced'); bad.kept = [await pn.locator('input[name="coverThumbnailsMaxWidth"]').inputValue(), await pn.locator('input[name="coverThumbnailsMaxHeight"]').inputValue()];
            bad.descriptions = (await pn.locator('.pkpFormField__description').allInnerTexts()).map((x) => flat(x)); fact('covers-refusals', bad);
            const up = {};
            for (const [k, file] of [['big', F.big], ['small', F.small], ['waiting', F.big]]) {
                await page.goto('about:blank'); await go(page, at(c, `/dashboard/editorial?workflowSubmissionId=${S[k]}`)); await sleep(1500);
                const wf = page.locator('[role="dialog"]').first(); await wf.getByRole('link', {name: 'Catalog Entry', exact: true}).first().click(); await idle(page);
                const box = page.locator('[id*="coverImage-control-en"]').first(); await box.waitFor({timeout: T}); await sleep(600);
                const w = page.waitForResponse((r) => /temporaryFiles/.test(r.url()), {timeout: 8000}).catch(() => null); await box.locator('input[type="file"]').first().setInputFiles(file).catch(async () => { await page.locator('[id*="coverImage-hiddenFileId-en"]').first().setInputFiles(file); }); const u = await w; await sleep(700);
                const form = box.locator('xpath=ancestor::form[1]'); const w1 = page.waitForResponse((r) => /publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await form.getByRole('button', {name: 'Save', exact: true}).last().click(); const r1 = await w1; await idle(page);
                up[k] = {upload: u ? u.status() : null, save: r1 ? r1.status() : null};
                if (k !== 'waiting') { const pid = sql(app, `select max(publication_id) from publications where submission_id=${S[k]}`); const r2 = await apiAs(page, 'PUT', `submissions/${S[k]}/publications/${pid}/publish`); up[k].publish = r2.status(); }
            }
            await drainJobs(app); fact('covers-seed', up);
            // the series' and the category's own pictures, each in its window
            const extra = {};
            for (const [k, url, tab, row] of [['series', '/management/settings/context', 'Series', 'K4 Series'], ['category', '/management/settings/context', 'Categories', 'K4 Category']]) await step(`covers-${k}`, async () => {
                await go(page, at(c, url)); await page.getByRole('tab', {name: tab, exact: true}).click(); await idle(page); await sleep(800);
                if (k === 'category') await page.locator('#categories').getByRole('link', {name: row, exact: true}).first().click();   // a category opens by its name
                else { const tr = page.locator('tr.gridRow').filter({hasText: row}).first(); await tr.locator('a.show_extras').click(); await sleep(300); await tr.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click(); }
                const form = page.locator('[role="dialog"] form').last(); await form.waitFor({timeout: T}); await idle(page); await sleep(800);
                const w = page.waitForResponse((r) => /upload/i.test(r.url()) && r.request().method() === 'POST', {timeout: 10_000}).catch(() => null); await form.locator('input[type="file"]').first().setInputFiles(F.big); const u = await w; await idle(page); await sleep(800); await snap(page, `c-${k}-window`);
                const w2 = page.waitForResponse((r) => /update-(series|category)/.test(r.url()), {timeout: T}).catch(() => null); await form.getByRole('button', {name: /^(Save|OK)$/}).last().click(); const s = await w2; await idle(page);
                extra[k] = {upload: u ? u.status() : null, save: s ? s.status() : null}; fact(`covers-${k}-picture`, extra[k]);
            });
            const imgs = (p) => p.evaluate(() => [...document.querySelectorAll('.pkp_structure_main img, main img')].map((i) => `${i.naturalWidth}x${i.naturalHeight} ${i.getAttribute('src').replace(/^.*\//, '').slice(0, 70)}`));
            const file = (k) => { const dir = `${app.root}/public/presses/${sql(app, `select press_id from presses where path='${c}'`)}`; const n = fs.readdirSync(dir).filter((x) => x.startsWith(`submission_${S[k]}_`) && /_t\./.test(x)); return n.map((x) => { const b = fs.readFileSync(`${dir}/${x}`); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`; }); };
            const look = async (label) => { const o = {}; for (const [k, p] of [['catalog', '/catalog'], ['series', '/catalog/series/k4ser'], ['category', '/catalog/category/k4cat'], ['book', `/catalog/book/${S.big}`]]) { await go(vis, at(c, p)); o[k] = await imgs(vis); } await go(vis, at(c, '/catalog')); await snap(vis, `c-catalog-${label}`); o.waitingFile = file('waiting'); return o; };
            const sizes = {}; const log = serverLog(app);
            sizes['106x100'] = await look('106x100');
            for (const [w, h] of [['50', '40'], ['300', '200'], ['5000', '5000'], ['106', '100']]) {
                pn = await openSide(c, 'advanced'); await pn.locator('input[name="coverThumbnailsMaxWidth"]').fill(w); await pn.locator('input[name="coverThumbnailsMaxHeight"]').fill(h); const from = log.mark(); const s = await save(pn);
                sizes[`${w}x${h}${sizes[`${w}x${h}`] ? ' again' : ''}`] = {save: s, log: log.since(from, {only: `/${c}/`}).slice(0, 4), ...(await look(`${w}x${h}`))};
            }
            fact('covers-sizes', sizes);
        });
        fact('asked', asked);
    } finally { await M.close(); await V.close(); }
});
