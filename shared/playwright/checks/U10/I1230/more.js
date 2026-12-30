// Not run by itself: i1230.js PART=feedname or PART=leftover (its header tells).
//   feedname  {OJS} Rule 24: the announcement feed's box in the "Sidebar", its Settings never saved; signed out, the home
//             page by its plain address, with the language, and by pressing the journal's name; then the control with
//             "Display feed links on all journal pages." saved
//   pages     Rules 29, 30 and U63 A24: thirteen items published on one day, in one category (a journal's in no issue, so its
//             home page lists them too): five a page, which items the pages repeat and leave out; one a page with four, then
//             three page links: the numbers at both ends and in the middle; Settings > Users & Roles > "Roles" the same
//   latest    {OJS} U63 A24 on the home page: "pages" with the thirteen submission dates set to one value (in the database,
//             as a Native XML import stores them), read on the home page alone at five page sizes
//   leftover  A22: a PNG replaced by a JPEG (a GIF for the favicon), then a PNG saved again, then "Remove": which old
//             addresses still open, for each of the four pictures
//   cover     A7, A12, A16 on the publication's cover image: a ".pdf", a picture over the size limit and a BMP in English
//             and in French, and a picture picked after signing out in another tab
//   french2   A12: the French "Add Category" window's box and the French submission wizard's "Upload Files" step: the text
//             while a file is dragged over it, a file over the size limit
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, idle, tag, sql, drainJobs} = require('../../../probe');
const K = require('../../../../../lines/stable-3_5_0/shared/playwright/checks/U10-stable-3_5_0/K3/lib.js');
const {sleep, flat, bare, F, openSide, save, B, box, choose, press, look} = K;
const PARTS = (process.env.PART || '').split(',');
const THUMB = {ojs: 'journalThumbnail', omp: 'pressThumbnail', ops: 'serverThumbnail'};

forEachApp(async (app) => {
    const fact = (k, v) => { record('facts', {[k]: v}, {merge: true}); console.log(`[more ${app.name}] ${k}: ${JSON.stringify(v).slice(0, 3000)}`); };
    const M = await launch(app), V = await launch(app); const page = M.page, vis = V.page;
    page.on('dialog', (d) => d.accept().catch(() => {}));
    const snap = async (p, name) => { const s = await screen(p).catch((e) => ({error: flat(e.message)})); record(name, s); await shot(p, name).catch(() => {}); return s; };
    const step = async (name, fn) => { const o = {}; try { await fn(o); } catch (e) { o.ERR = flat(e.stack || e.message, 700); await snap(page, `err-${name}`); } fact(name, o); };
    const seed = async (extra = {}) => { const t = tag('u10i30mo'); const c = await app.api.createContext({tag: t, context: {name: `I1230 ${t}`, acronym: 'I30'}, ...extra, users: [{username: `${t}m`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'}, {username: `${t}a`, roles: ['author'], givenName: 'Ava', familyName: 'Author'}]}); fact('seed', {t, id: c.contextId}); await signIn(page, `${t}m`, {contextPath: t}); return {path: t, id: c.contextId}; };
    const url = (c, p = '', l = 'en') => app.url(`/index.php/${c.path}${l ? `/${l}` : ''}${p}`);
    const web = (c) => url(c, '/management/settings/website');
    const openPlugins = async (c) => { await page.goto('about:blank'); await page.goto(web(c)); await idle(page); await page.locator('#plugins-button').first().click(); await idle(page); await sleep(500); };

    if (PARTS.includes('feedname') && app.name === 'ojs') {
        const c = await seed({enableAnnouncements: true, announcements: [{title: {en: 'I30 news'}, descriptionShort: {en: '<p>Short.</p>'}}], issues: [{volume: 1, number: 1, year: 2026, published: true}]});
        const read = async (name) => { await idle(vis); await snap(vis, name); return {at: bare(vis.url()), feed: await vis.locator('.pkp_structure_sidebar .block_announcement_feed').count(), blocks: await vis.locator('.pkp_structure_sidebar .pkp_block').evaluateAll((l) => l.map((e) => `${e.className.replace('pkp_block ', '')}: ${e.innerText.replace(/\s+/g, ' ').trim().slice(0, 60)}`)), links: await vis.locator('link[type*="atom"], link[type*="rss"], link[type*="rdf"]').evaluateAll((l) => l.map((e) => e.getAttribute('href').replace(/https?:\/\/[^/]+/, '')))}; };
        const walk = async (n) => {
            const o = {};
            for (const [k, l, p] of [['plain', '', ''], ['language', 'en', ''], ['index', 'en', '/index'], ['announcements', 'en', '/announcement'], ['about', 'en', '/about'], ['archive', 'en', '/issue/archive'], ['login', 'en', '/login']]) { await vis.goto(url(c, p, l)); o[k] = await read(`feed-${n}-${k}`); }
            for (const from of ['/about', '/announcement', '']) { await vis.goto(url(c, from)); await idle(vis); await vis.locator('.pkp_site_name a').first().click(); await vis.waitForLoadState('domcontentloaded'); o[`name pressed on ${from || 'home'}`] = await read(`feed-${n}-name-from-${from.slice(1) || 'home'}`); }
            await vis.goto(url(c, '/about')); await idle(vis); const crumb = vis.locator('.cmp_breadcrumbs a').first(); if (await crumb.count()) { await crumb.click(); await vis.waitForLoadState('domcontentloaded'); o['breadcrumb "Home"'] = await read(`feed-${n}-breadcrumb`); }
            return o;
        };
        await step('place', async (o) => {
            await openPlugins(c); o.plugin = await K.setPlugin(page, 'announcementfeedplugin', true); await openSide(page, web(c), 'setup');
            await K.tick(page, 'AnnouncementFeedBlockPlugin', true); await K.tick(page, 'informationblockplugin', true).catch(() => {}); o.list = K.brief(await K.list(page)); o.save = await save(page, 'setup'); await snap(page, 'feed-setup');
        });
        await step('no-choice', async (o) => Object.assign(o, await walk('none')));
        for (const v of ['all', 'homepage', 'announcement']) await step(`choice-${v}`, async (o) => {
            await openPlugins(c); const r = page.locator('#pluginGridContainer tr.gridRow').filter({hasText: 'Announcement Feed Plugin'}).first(); await r.locator('a.show_extras').click(); await sleep(500);
            await page.locator('#pluginGridContainer tr.row_controls:visible').first().getByRole('link', {name: 'Settings', exact: true}).click(); const d = page.locator('[role="dialog"]:visible').last(); await d.getByRole('radio').first().waitFor({timeout: 20_000}); await idle(page); await sleep(400);
            o.arrival = await d.getByRole('radio').evaluateAll((l) => l.map((e) => `${e.checked ? '*' : ''}${e.closest('label') ? e.closest('label').innerText.trim() : e.value}`)); await snap(page, `feed-window-${v}`);
            await d.locator(`input[type=radio][value="${v}"]`).check(); await d.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1200); await idle(page); Object.assign(o, await walk(v));
        });
    }
    if (PARTS.includes('pages') || (PARTS.includes('latest') && app.name === 'ojs')) {
        const isOjs = app.name === 'ojs', isOps = app.name === 'ops';
        const c = await seed({categories: [{path: 'i30cat', title: 'I30 Category'}]});
        await step('seed-items', async (o) => { for (let i = 1; i <= 13; i++) await app.api.createSubmission({tag: `${c.path}s${i}`, context: c.path, submitter: `${c.path}a`, title: `Zephyr item ${String(i).padStart(2, '0')}`, published: true, datePublished: '2026-11-01', categories: ['i30cat']}); await drainJobs(app); if (PARTS.includes('latest')) sql(app, `update submissions set date_submitted='2026-11-01 00:00:00' where context_id=${c.id}`); o.dates = sql(app, `select count(distinct date_submitted) from submissions where context_id=${c.id}`); });
        const LISTS = PARTS.includes('latest') ? {home: ''} : {category: isOps ? '/preprints/category/i30cat' : '/catalog/category/i30cat', ...(isOjs ? {home: ''} : isOps ? {preprints: '/preprints'} : {catalog: '/catalog'}), search: '/search/search?query=Zephyr'};
        const lists = async (ipp, n) => {
            await page.goto('about:blank'); await page.goto(web(c)); await idle(page); await page.locator('#setup-button').first().click(); await page.locator('#lists-button').first().click(); const f = page.locator('#lists form').first(); await f.waitFor(); await sleep(500);
            await f.locator('input[name="itemsPerPage"]').fill(String(ipp)); await f.locator('input[name="numPageLinks"]').fill(String(n)); const w = page.waitForResponse((r) => /contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET'); await f.getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w; await idle(page); return r.status();
        };
        const read = async () => vis.evaluate(() => {
            const m = document.querySelector('.pkp_structure_main'); const text = m.innerText;
            const bar = [...m.querySelectorAll('*')].filter((e) => e.querySelector('a') && !/Zephyr/.test(e.innerText || '') && (/\d+ ?[-–] ?\d+ of \d+/.test(e.innerText || '') || [...e.querySelectorAll('a')].some((x) => /^\s*(>|<|<<|>>|Next|Previous|\d+)\s*$/.test(x.innerText))) && (e.innerText || '').length < 160 && !e.closest('h1,h2,h3,li,article')).map((e) => e.innerText.replace(/\s+/g, ' ').trim())[0] || null;
            return {items: [...new Set(text.match(/Zephyr item \d+/g) || [])].map((x) => x.slice(-2)).join(' '), bar};
        });
        const next = async () => { const a = vis.locator('.pkp_structure_main a').filter({hasText: /^\s*(>|Next|Next page)\s*$/}).first(); if (!(await a.count())) return false; await a.click(); await vis.waitForLoadState('domcontentloaded'); await idle(vis); return true; };
        for (const size of PARTS.includes('latest') ? [5, 2, 3, 4, 6] : [5]) await step(size === 5 ? 'five-a-page' : `${size}-a-page`, async (o) => { o.save = await lists(size, 10); for (const [k, p] of Object.entries(LISTS)) { await vis.goto(url(c, p)); await idle(vis); await snap(vis, `pages-${size}-${k}`); const pages = [await read()]; while (pages.length < 8 && await next()) { pages.push(await read()); await snap(vis, `pages-${size}-${k}-${pages.length}`); } const all = pages.map((x) => x.items).join(' ').split(' '); o[k] = {pages, shown: all.length, repeated: all.filter((x, i) => all.indexOf(x) !== i), missing: Array.from({length: 13}, (_, i) => String(i + 1).padStart(2, '0')).filter((x) => !all.includes(x))}; } });
        // three of the items stored again, as any later change of theirs does: the database now keeps them in another place
        sql(app, `update submissions set last_modified=last_modified + interval '1 minute' where submission_id in (select submission_id from submissions where context_id=${c.id} order by submission_id offset 2 limit 3)`); sql(app, `update publications set last_modified=last_modified + interval '1 minute' where submission_id in (select submission_id from submissions where context_id=${c.id} order by submission_id offset 2 limit 3)`);
        if (PARTS.includes('pages')) for (const n of [4, 3]) await step(`one-a-page-${n}-links`, async (o) => {
            o.save = await lists(1, n);
            for (const [k, p] of Object.entries(LISTS)) { await vis.goto(url(c, p)); await idle(vis); const r = [(await read()).bar]; await snap(vis, `pages-1-${n}-${k}`); const items = [(await read()).items]; while (r.length < 14 && await next()) { const x = await read(); r.push(x.bar); items.push(x.items); if (r.length === 7) await snap(vis, `pages-1-${n}-${k}-7`); } o[k] = r; o[`${k} items`] = {order: items.join(' '), distinct: new Set(items).size}; }
            await page.goto('about:blank'); await page.goto(url(c, '/management/settings/access')); await idle(page); await page.locator('#roles-button').first().click(); const g = page.locator('.gridPaging').first(); await g.waitFor(); await idle(page); const foot = async () => flat(await g.innerText(), 120); o.roles = [await foot()];
            for (const x of ['2', '3', '4', '5', '6']) { const a = page.locator('.gridPaging a').filter({hasText: new RegExp(`^\\s*${x}\\s*$`)}).first(); if (!(await a.count())) break; await a.click(); await idle(page); await sleep(900); o.roles.push(await foot()); } await snap(page, `pages-1-${n}-roles`);
        });
    }
    if (PARTS.includes('leftover')) {
        const c = await seed(); const dir = path.join(app.root, 'public', {ojs: 'journals', omp: 'presses', ops: 'contexts'}[app.name], String(c.id));
        const files = () => { try { return fs.readdirSync(dir).sort(); } catch { return []; } };
        const boxes = {logo: ['setup', B('appearanceSetup', 'pageHeaderLogoImage')], thumb: ['setup', B('appearanceSetup', THUMB[app.name])], home: ['setup', B('appearanceSetup', 'homepageImage')], favicon: ['advanced', B('appearanceAdvanced', 'favicon')]};
        const known = {};
        const put = async (pick) => { const o = {}; for (const side of ['setup', 'advanced']) { await openSide(page, web(c), side); const mine = Object.entries(boxes).filter(([, [s]]) => s === side); for (const [k, [, b]] of mine) { await press(page, b, 'Remove'); const f = pick(k); if (f) await choose(page, b, f); } o[side] = (await save(page, side)).saved; await openSide(page, web(c), side); for (const [k, [, b]] of mine) { const x = await box(page, b); if (x.picture) known[`${k} ${x.picture.src.split('?')[0].split('.').pop()}`] = x.picture.src; o[k] = x.picture ? x.picture.src.split('?')[0].split('/').pop() : null; } } o.files = files(); o.signedOut = {}; for (const [k, s] of Object.entries(known)) o.signedOut[k] = await K.anon(app, s); return o; };
        await step('1-png', async (o) => Object.assign(o, await put(() => F.red)));
        await step('2-other-type', async (o) => { Object.assign(o, await put((k) => (k === 'favicon' ? F.gif : F.jpg))); await snap(page, 'leftover-other-type'); });
        await step('3-png-again', async (o) => Object.assign(o, await put(() => F.blue)));
        await step('4-removed', async (o) => { Object.assign(o, await put(() => null)); await snap(page, 'leftover-removed'); o.visitor = (await look(vis, url(c), 'leftover-visitor')).logo; });
    }
    if (PARTS.includes('cover')) {
        const c = await seed({context: {name: `I1230 cover ${app.name}`, acronym: 'I30', primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, ...(app.name === 'ojs' ? {issues: [{volume: 1, number: '1', year: 2026, published: true}]} : {})});
        const sub = await app.api.createSubmission({tag: `${c.path}s`, context: c.path, submitter: `${c.path}a`, title: `I30 cover ${c.path}`, published: false});
        const f = page.locator('.pkpFormField--uploadImage:visible').first();
        const open = async (l) => {
            await page.goto('about:blank'); await page.goto(url(c, `/dashboard/editorial?workflowSubmissionId=${sub.submissionId}`, l)); await idle(page); await sleep(800);
            const nav = page.getByRole('dialog').last().locator('nav a, nav button, [role="navigation"] a'); const names = (await nav.allInnerTexts()).map((x) => flat(x));
            for (let i = names.length - 1; i > 0; i--) { if (/version/i.test(names[i])) continue; await nav.nth(i).click(); await idle(page); await sleep(1200); if (await f.count()) return {names, entry: names[i]}; }
            throw new Error(`no cover box: ${names.join(' | ')}`);
        };
        const read = () => f.evaluate((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 400), uploadDisabled: (e.querySelector('.pkpFormField--upload__addFile') || {}).disabled, errors: [...e.querySelectorAll('.pkpFieldError')].map((x) => ({text: x.innerText.trim(), icon: !!x.querySelector('svg')}))}));
        const form = f.locator('xpath=ancestor::form[1]'); const saveB = form.getByRole('button', {name: /^(Save|Enregistrer)$/}).last();
        const foot = async () => ({saveDisabled: await saveB.isDisabled().catch(() => null), foot: flat(await form.locator('.pkpFormErrors').first().textContent().catch(() => null))});
        const pick = async (file) => { const t = page.waitForResponse((r) => /temporaryFiles/.test(r.url()), {timeout: 7000}).catch(() => null); const ch = page.waitForEvent('filechooser', {timeout: 8000}); await f.locator('.pkpFormField--upload__addFile').click(); await (await ch).setFiles(file); const r = await t; await idle(page); await sleep(900); return r ? {status: r.status(), answer: flat(await r.text(), 200)} : 'nothing sent'; };
        for (const l of ['en', 'fr_CA']) {
            await step(`cover-${l}`, async (o) => {
                await signIn(page, `${c.path}m`, {contextPath: c.path});
                o.open = await open(l); o.empty = await read(); await snap(page, `cover-${l}-empty`);
                o.pdf = {sent: await pick(F.pdf), box: await read(), ...(await foot())}; await snap(page, `cover-${l}-pdf`);
                await open(l); o.big = {sent: await pick(F.big), box: await read(), ...(await foot())}; await snap(page, `cover-${l}-big`);
                await open(l); o.bmp = {sent: await pick(F.bmp), box: await read()};
                const ans = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 9000}).catch(() => null); await saveB.click(); const r = await ans; await idle(page); await sleep(700);
                o.bmp.save = {status: r && r.status(), answer: r && flat(await r.text(), 300), box: await read(), ...(await foot())}; const s = await snap(page, `cover-${l}-bmp`); o.bmp.notices = s.notices;
            });
        }
        await step('cover-signed-out', async (o) => {
            await signIn(page, `${c.path}m`, {contextPath: c.path}); await open('en');
            const other = await page.context().newPage(); await other.goto(url(c, '/login/signOut')); await sleep(1500); await other.close();
            o.sent = await pick(F.red); o.box = await read(); Object.assign(o, await foot()); await snap(page, 'cover-signed-out');
        });
    }
    if (PARTS.includes('french2')) {
        const c = await seed({context: {name: `I1230 fr ${app.name}`, acronym: 'I30', primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}});
        const draft = await app.api.createSubmission({tag: `${c.path}d`, context: c.path, submitter: `${c.path}a`, title: `I30 brouillon ${c.path}`, submitted: false});
        await step('category', async (o) => {
            await page.goto('about:blank'); await page.goto(url(c, '/management/settings/context', 'fr_CA')); await idle(page); await page.locator('#categories-button').click(); await idle(page); await sleep(600);
            await snap(page, 'fr-categories'); const tabP = page.locator('[role="tabpanel"]#categories'); o.buttons = (await tabP.getByRole('button').allInnerTexts()).map((x) => flat(x, 60));
            await tabP.getByRole('button').filter({hasText: /ajouter|cat[ée]gorie|##/i}).first().click(); await idle(page); await sleep(1200);
            const f = page.locator('[role="dialog"] .pkpFormField--uploadImage:visible, [role="dialog"] .pkpFormField--upload:visible').first(); o.boxes = await f.count(); await snap(page, 'fr-category-window');
            const read = () => f.evaluate((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 300), errors: [...e.querySelectorAll('.pkpFieldError')].map((x) => x.innerText.trim())}));
            o.empty = await read();
            const ch = page.waitForEvent('filechooser', {timeout: 8000}); await f.locator('.pkpFormField--upload__addFile').click(); await (await ch).setFiles(F.pdf); await idle(page); await sleep(700); o.refused = await read(); await snap(page, 'fr-category-refused');
        });
        await step('wizard', async (o) => {
            await signIn(page, `${c.path}a`, {contextPath: c.path}); await page.goto('about:blank'); await page.goto(url(c, `/submission?id=${draft.submissionId}`, 'fr_CA')); await idle(page); await sleep(1500);
            o.heading = flat(await page.locator('h1').first().innerText().catch(() => null)); await snap(page, 'fr-wizard');
            const read = () => page.locator('[class*="ropzone"], [class*="ileUploader"]').evaluateAll((e) => e.map((x) => { const s = getComputedStyle(x); return {cls: String(x.className).slice(0, 80), text: x.textContent.replace(/\s+/g, ' ').trim().slice(0, 200), shown: !!x.offsetWidth && s.opacity !== '0' && s.visibility !== 'hidden'}; }));
            o.before = await read(); o.fileInputs = await page.locator('input[type=file]').count();
            await page.evaluate(() => { const dt = new DataTransfer(); dt.items.add(new File(['x'], 'a.pdf', {type: 'application/pdf'})); const t = [document.body, ...document.querySelectorAll('[class*="ropzone"], [class*="ileUploader"]')]; for (const n of ['dragenter', 'dragover']) for (const x of t) x.dispatchEvent(new DragEvent(n, {bubbles: true, cancelable: true, dataTransfer: dt})); });
            await sleep(600); o.dragging = await read(); await shot(page, 'fr-wizard-dragging', {viewport: true});
            const inp = page.locator('input[type=file]').first();
            if (o.fileInputs) { await inp.setInputFiles({...F.big, name: 'k3-big.pdf', mimeType: 'application/pdf'}); await idle(page); await sleep(1500); const s = await snap(page, 'fr-wizard-big'); o.notices = s.notices; o.big = (await page.getByText(/too big|trop (gros|volumineux)|Max filesize/i).allInnerTexts()).map((x) => flat(x, 200)); }
        });
    }
    await M.close(); await V.close();
});
