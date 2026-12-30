// I1230: custom pages, the typed preview addresses, the boxes of the windows. Parts and run command: i1230.js.
const {shot, idle} = require('../../../probe');

const BOTH = {primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};

const parts = {
    // A7, Actors "Preview a page before saving it"
    async typedprev(E) {
        const {app, page, vis, fact, step, H, flat, sleep, hasStatic} = E;
        const levels = {m: 'manager', s: 'sectionEditor', c: hasStatic ? 'copyeditor' : 'editorialBoardMember', u: 'author', r: 'reader', ...(hasStatic ? {e: 'editor', p: 'productionEditor', v: 'externalReviewer'} : {})};
        const c = await E.mk('v', {plugins: E.PLUGINS, users: levels});
        const x = await E.mk('x', {plugins: E.PLUGINS, restrictSiteAccess: true});
        const n = hasStatic ? await E.mk('ns', {plugins: E.PLUGINS, roles: {editor: {permitSettings: false}}, users: {e: 'editor'}}) : null;
        const A = ['/navigationMenu/preview', ...(hasStatic ? ['/pages/preview'] : [])];
        const typed = async (p, ctx, who) => {
            const o = {};
            for (const a of A) {
                const from = E.log.mark();
                const d = await H.pub(p, E.url(ctx, a), `${who}${a.replace(/\W/g, '-')}`);
                o[a] = {status: d.status, err: d.err, url: d.url, title: d.title, served: d.served, bodyLength: d.bodyLength, text: flat(d.body, 160), log: E.log.since(from, {only: `/${ctx}/`}).map((l) => flat(l, 260)).slice(0, 2)};
            }
            return o;
        };
        for (const k of Object.keys(levels)) await step(k, async () => { await E.as(c.u(k), c.path); fact(`${k} ${levels[k]}`, await typed(page, c.path, k)); });
        await step('admin', async () => { await E.as('admin', c.path); const o = await typed(page, c.path, 'admin'); const d = await H.pub(page, app.url('/index.php/index/navigationMenu/preview'), 'admin-site'); fact('admin', {...o, site: {status: d.status, bodyLength: d.bodyLength}}); });
        if (n) await step('editor without settings', async () => { await E.as(n.u('e'), n.path); fact('editor without settings', await typed(page, n.path, 'nosettings')); });
        await step('signed out', async () => fact('signed out', {open: await typed(vis, c.path, 'anon'), closed: await typed(vis, x.path, 'anon-closed')}));
        // what full browsers draw: signed out, then as the manager
        await step('browsers', async () => {
            const pw = require('@playwright/test');
            await E.as(c.m, c.path);
            const state = await page.context().storageState();
            const o = {};
            for (const [name, start] of [['Chromium', () => pw.chromium.launch({headless: false, args: ['--headless=new']})], ['Firefox', () => pw.firefox.launch()]]) {
                const b = await start().catch((e) => ({failed: flat(e.message, 200)}));
                if (b.failed) { o[name] = b.failed; continue; }
                for (const [who, storageState] of [['signed out', undefined], ['manager', state]]) for (const a of A) {
                    const p = await (await b.newContext({viewport: {width: 1280, height: 900}, storageState})).newPage();
                    const r = await p.goto(E.url(c.path, a)).catch((e) => ({err: flat(e.message, 200)}));
                    await sleep(1500);
                    o[`${name} ${who} ${a}`] = {status: r && r.status ? r.status() : r, title: await p.title().catch(() => null), text: await p.evaluate(() => document.body.innerText).then((t) => flat(t)).catch((e) => flat(e.message, 160))};
                    await shot(p, H.pre(`${name}-${who.replace(' ', '-')}${a.replace(/\W/g, '-')}`), {viewport: true}).catch(() => {});
                }
                await b.close();
            }
            fact('browsers', o);
        });
        // the control: the window's own "Preview"
        await step('window', async () => {
            await E.as(c.m, c.path);
            await H.openNav(page, app, c.path);
            const win = await H.openItem(page);
            await win.locator('input[name="title[en]"]').fill('Unsaved'); await win.locator('input[name="path"]').fill('unsaved');
            await H.type(page, await H.boxId(win, 'content[en]'), 'Unsaved text.');
            fact('window', await H.preview(page, win, 'window-preview'));
        });
    },
    // Rules 3, 7; Fields "The formatted text boxes"
    async langs(E) {
        const {app, page, vis, fact, step, H, sleep, hasStatic} = E;
        const item = (title, path, content) => ({title, path, content});
        const c = await E.mk('b', {context: BOTH, plugins: E.PLUGINS, navigationMenuItems: [item({en: 'EN title only'}, 'half-text', {en: 'EN half text', fr_CA: 'FR demi texte'}), item({en: 'EN whole title', fr_CA: 'FR titre seul'}, 'half-title', {en: 'EN whole text'}), item({en: 'EN both', fr_CA: 'FR les deux'}, 'both', {en: 'EN text', fr_CA: 'FR texte'})]});
        const o = {};
        for (const p of ['half-text', 'half-title', 'both']) for (const l of ['en', 'fr_CA']) o[`${p} ${l}`] = H.short(await H.pub(vis, E.url(c.path, `/${p}`, l), `${p}-${l}`));
        fact('pages', o);
        await E.as(c.m, c.path);
        const windows = {
            item: async () => { await H.openNav(page, app, c.path); return [await H.openItem(page), 'title', 'content']; },
            ...(hasStatic ? {static: async () => { await H.openStaticTab(page, app, c.path); return [await H.openStatic(page), 'title', 'content']; }} : {}),
            block: async () => [await H.openAddBlock(page, app, c.path), 'blockTitle', 'blockContent'],
        };
        for (const [k, open] of Object.entries(windows)) await step(`window ${k}`, async () => {
            const [win, title, content] = await open();
            const shown = () => win.locator('input[type="text"]:not([name="path"]), .tox-tinymce').evaluateAll((e) => e.filter((x) => x.offsetParent !== null && x.getBoundingClientRect().height > 0).map((x) => x.name || `editor ${(x.parentElement.querySelector('textarea') || {}).name || ''}`));
            const id = await H.boxId(win, `${content}[en]`);
            await H.ready(page, id); await H.ready(page, await H.boxId(win, `${content}[fr_CA]`)).catch(() => {});
            const w = {open: await shown()};
            await E.snap(page, `window-${k}-open`);
            await H.body(page, id).click(); await sleep(900); w.contentPressed = await shown();
            await E.snap(page, `window-${k}-content-pressed`);
            await win.locator('h1, h2').first().click(); await sleep(900); w.left = await shown();
            await win.locator(`input[name="${title}[en]"]`).click(); await sleep(900); w.titlePressed = await shown();
            await win.locator('h1, h2').first().click(); await sleep(400);
            w.bar = await H.bar(page, id);
            fact(`window ${k}`, w);
        });
        for (const [k, open] of Object.entries(windows)) if (k !== 'block') for (const l of ['nothing', 'title only', 'content only']) await step(`preview ${k} ${l}`, async () => {
            const [win, title, content] = await open();
            if (l === 'title only') await win.locator(`input[name="${title}[en]"]`).fill('Typed title');
            if (l === 'content only') await H.type(page, await H.boxId(win, `${content}[en]`), 'Typed text.');
            const r = await H.preview(page, win, `preview-${k}-${l.replace(' ', '-')}`);
            fact(`preview ${k} ${l}`, {...r, windowStays: await win.isVisible().catch(() => false)});
        });
    },
    // Rule 6a: the search boxes that are left once an item holds "search"
    async search(E) {
        const {app, page, vis, fact, H, flat, rel} = E;
        const c = await E.mk('h', {users: {m: 'manager', u: 'author'}, navigationMenuItems: [{title: 'Search replacement', path: 'search', content: 'Search replacement text.'}, {title: 'About replacement', path: 'about', content: 'About replacement text.'}]});
        const sub = (await app.api.createSubmission({tag: `${c.path}p`, context: c.path, submitter: c.u('u'), title: `Alpha work ${c.path}`, abstract: '<p>Alpha beta.</p>', published: true})).submissionId;
        const o = {};
        for (const p of ['about', 'search', 'about/contact', 'about/editorialMasthead', 'search/search', 'search/index', 'search/search?query=alpha']) o[p] = H.short(await H.pub(vis, E.url(c.path, `/${p}`), p.replace(/\W/g, '-')));
        const boxes = () => vis.evaluate(() => ({
            forms: [...document.querySelectorAll('form')].filter((f) => f.querySelector('input[name="query"], input[type="search"]') || /search/.test(f.getAttribute('action') || '')).map((f) => ({action: (f.getAttribute('action') || '').replace(/^https?:\/\/[^/]+/, ''), button: [...f.querySelectorAll('button, input[type=submit]')].map((b) => b.innerText || b.value)})),
            links: [...document.querySelectorAll('a[href*="/search"]')].map((a) => `${a.textContent.trim()} -> ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`),
        }));
        const pages = {home: '', archives: {ojs: '/issue/archive', omp: '/catalog', ops: '/preprints'}[app.name], item: {ojs: '/article/view/', omp: '/catalog/book/', ops: '/preprint/view/'}[app.name] + sub};
        for (const [k, a] of Object.entries(pages)) {
            await vis.goto(E.url(c.path, a)); await idle(vis);
            o[`boxes ${k}`] = await boxes();
            await E.snap(vis, `boxes-${k}`);
            const f = vis.locator('form').filter({has: vis.locator('input[name="query"]')}).first();
            if (await f.count() && await f.isVisible()) {
                await f.locator('input[name="query"]').fill('alpha');
                await f.getByRole('button', {name: 'Search', exact: true}).click();
                await vis.waitForLoadState(); await idle(vis);
                await E.snap(vis, `box-${k}-used`);
                o[`used ${k}`] = H.short(await H.readPublic(vis));
            }
        }
        if (E.isOPS) {   // "Archives" as the header leads to it
            await vis.goto(E.url(c.path)); await idle(vis);
            const a = vis.locator('#navigationPrimary > li > a', {hasText: /^\s*Archives\s*$/}).first();
            o.archivesHref = await a.count() ? rel(await a.getAttribute('href')) : null;
        }
        fact('search', o);
    },
    // A10: a "Custom Page" item's "Path" with a slash at its edge
    async slashes(E) {
        const {app, page, vis, fact, step, H} = E;
        const c = await E.mk('sl', {});
        await E.as(c.m, c.path);
        const o = {};
        for (const p of ['/lead', 'trail/', 'a//b', 'nav.dot', 'good/deep', '-', 'a+b']) await step(p, async () => {
            const s = await H.addItem(page, app, c.path, {title: `T ${p}`, path: p, text: `Text of ${p}.`});
            o[p] = {save: {answer: s.answer, open: s.open, notices: s.notices, errors: s.errors}, read: H.short(await H.pub(vis, E.url(c.path, `/${p}`), `page-${p.replace(/\W/g, '_')}`))};
        });
        await H.openNav(page, app, c.path);
        await E.snap(page, 'list');
        o.rows = (await H.itemRows(page)).filter((r) => /^T /.test(r));
        // what the address without the odd slash answers
        o.bare = {lead: H.short(await H.pub(vis, E.url(c.path, '/lead'))), trail: H.short(await H.pub(vis, E.url(c.path, '/trail'))), 'a/b': H.short(await H.pub(vis, E.url(c.path, '/a/b')))};
        fact('slashes', o);
    },
};

module.exports = Object.fromEntries(Object.entries(parts).map(([k, run]) => [k, {run}]));
