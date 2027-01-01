// U57 claim check on stable-3_5_0, chunk K3: reading in a language. Spec lines/stable-3_5_0/docs/specs/
// U57-languages-and-locales.md: Actors "Read the site in another language", Fields (the "Language" block,
// "Change Language"), Rules 17 to 21, Settings 1, 2, 3, 5, 6, Cross-feature interactions; A3, A11, A12, A19,
// A20, A21; td11. Records facts and screens, asserts nothing. Cut from main's shared/playwright/checks/U57/K3/k3.js.
//
// Run, per app, twice (PROBE_RUN=s1, then s2). The script takes the app's shared lock itself (and gives it up between
// screens after HOLD seconds), so it is NOT started under bin/app-lock.sh:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U57-stable-3_5_0 PROBE_AGENT=ccK3 node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U57-stable-3_5_0/K3/k3.js
//   PART=block,addr   runs only those parts. Every part seeds its own scratch contexts (tag prefix u57vk3); no state file.
// Facts: k3-<part>-<run>-<app>.json, one file per part; every screen beside it under the part's letter.
// Parts, in the order of the lines they settle:
//   block    Fields "Language" block, Rule 19, Settings 1, A3 and td11 (journal), public pages, signed in and out
//   addr     Rule 17, 17a to 17d
//   pref     Rule 18 and Settings 5, A11: twelve browser language lists on four kinds of journal
//   remember Rule 18: the remembered choice over sign-in, sign-out, a new tab, a closed browser
//   log      Rule 18's one-language sentence, A19: errors in the server log per request
//   change   Fields "Change Language", Rule 20, A12: every level, every kind of editorial screen, Administration
//   places   Rule 20 "reopens the same screen", at addresses with several parts: a view, a search, a workflow page reached by
//            pressing, the submission wizard, a Reader's "Make a Submission"
//   website  Rules 20a, 20b
//   create   Settings 1 and 2 on a journal made on "Create Journal": the "Sidebar" box, the plugin off and on
//   follow   Rule 21, the cross-feature pointers that carry a screen
//   own      on an ownServer() copy: Settings 3 and td11 (the site's "Sidebar"), A3 at a usual port, A20 and A19's
//            third paragraph (Spanish installed in the copy), Settings 6 and A21 (base_url[path]), several journals and one
//   scripts  on an ownServer() copy: A15, the block and "Change Language" with two scripts of one language (Uzbek), and after one is unticked
const fs = require('fs');
const http = require('http');
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {launch, signIn, shot, record, loc, idle, tag, sql, serverLog, rawKeys, outFile, users, ownServer} = kit;

const ALL = ['block', 'addr', 'pref', 'remember', 'log', 'change', 'places', 'website', 'create', 'follow', 'own', 'scripts'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const BLOCK = 'languagetoggleblockplugin';
const WORDS = {
    ojs: {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal', list: '/issue/archive', item: '/article/view/'},
    omp: {hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press', list: '/catalog', item: '/catalog/book/'},
    ops: {hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server', list: '/preprints', item: '/preprint/view/'},
};

// ---- the app lock, given up between screens (pattern: shared/playwright/checks/U10/I1230/i1230.js)
const ROOT = path.join(__dirname, '../../../../../../..');
const HOLD = 150;
let holder = null, heldSince = 0, appName = null, off = false;
const take = () => new Promise((resolve, reject) => {
    if (off || holder) return resolve();
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
const screen = async (page) => {
    const s = await kit.screen(page).catch((e) => ({url: page.url(), screenError: flat(e.message), text: {}, notices: []}));
    if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); }
    return s;
};

// ---- readers
const publicRead = (page) => page.evaluate(() => {
    const txt = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null);
    const b = document.querySelector('.block_language'), side = document.querySelector('.pkp_structure_sidebar');
    const here = location.pathname.match(/^\/(?:index\.php\/)?([^/]+)/);
    return {
        url: location.href.replace(/^https?:\/\/[^/]+/, ''), origin: location.origin, lang: document.documentElement.lang, title: document.title, h1: txt(document.querySelector('h1')),
        nav: [...document.querySelectorAll('#navigationPrimary > li > a')].map(txt), userNav: [...document.querySelectorAll('#navigationUser > li > a')].map(txt),
        block: b ? {heading: txt(b.querySelector('h2, .title')), items: [...b.querySelectorAll('li')].map((li) => { const a = li.querySelector('a'); return {text: txt(a), href: a && a.getAttribute('href'), cls: li.className, current: a && a.getAttribute('aria-current')}; })} : null,
        sidebar: side ? [...side.querySelectorAll('.pkp_block')].map((x) => x.className) : null,
        rawKeys: [...new Set((document.body.innerText || '').match(/##[^#\s]+##/g) || [])],
        otherLanguageLinks: [...document.querySelectorAll('a[href*="setLocale"]')].filter((a) => !a.closest('.block_language')).length,
        context: here && here[1],
        pageLinks: [...new Set([...document.querySelectorAll('a[href*="/index.php/"]')].map((a) => a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '').split('?')[0]))],
    };
}).catch((e) => ({error: String(e).slice(0, 200)}));
const brief = (r) => ({url: r.url, lang: r.lang, h1: r.h1, block: r.block ? [r.block.heading, ...r.block.items.map((i) => i.text + (/current/.test(i.cls) ? '*' : ''))].join(' | ') : null, rawKeys: r.rawKeys});
/** The page's links to a context (or the site) that carry no language after its path. */
const unlocalized = (r, ctx) => (r.pageLinks || []).filter((h) => h.startsWith(`/index.php/${ctx}`) && !new RegExp(`^/index\\.php/${ctx}/(en|fr_CA|es)(/|$)`).test(h));

const go = async (page, u) => {
    let status;
    try { const r = await page.goto(u); status = r ? r.status() : null; } catch (e) { status = flat(e.message, 160); }
    await idle(page).catch(() => {});
    return status;
};
/** Press something that leaves the page; every navigation's status and address on the way, and where it ends. */
const hopping = async (page, press) => {
    const hops = [], on = (r) => { if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) hops.push(`${r.status()} ${r.url().slice(0, 260)}`); };
    const failed = [], bad = (q) => { if (q.isNavigationRequest()) failed.push(`${(q.failure() || {}).errorText} ${q.url().slice(0, 200)}`); };
    page.on('response', on); page.on('requestfailed', bad);
    const loaded = page.waitForEvent('load', {timeout: T}).catch((e) => flat(e.message, 100));
    let error = null;
    await press().catch((e) => { error = flat(e.message, 200); });
    await loaded; await idle(page).catch(() => {}); await sleep(300);
    page.off('response', on); page.off('requestfailed', bad);
    return {hops, failed, error};
};
const blockLink = (page, name) => page.locator('.block_language').getByRole('link', {name, exact: true});
const cookieLanguage = async (page) => ((await page.context().cookies()).find((c) => c.name === 'currentLocale') || {}).value || null;

const nav = (page) => page.locator('[data-cy="app-user-nav"]:visible').last();
const openMenu = async (page) => {
    const menu = nav(page);
    if (!(await menu.count())) return {present: false};
    const list = menu.locator('nav').first();
    if (!(await list.isVisible().catch(() => false))) await menu.locator('button').first().click({timeout: 10_000}).catch(() => {});
    await list.waitFor({state: 'visible', timeout: 10_000}).catch(() => {});
    return {present: true, ...(await list.evaluate((n) => ({
        entries: n.innerText.split('\n').map((s) => s.trim()).filter(Boolean),
        languages: [...n.querySelectorAll('a[href*="setLocale"]')].map((a) => a.textContent.replace(/\s+/g, ' ').trim() + (a.querySelector('svg') ? ' [tick]' : '')),
        hrefs: [...n.querySelectorAll('a[href*="setLocale"]')].map((a) => a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')),
    })).catch((e) => ({error: flat(e.message, 150)})))};
};
const chooseMenu = async (page, code) => {
    const menu = await openMenu(page);
    const link = nav(page).locator(`a[href*="/user/setLocale/${code}"]`).first();
    if (!(await link.count())) return {menu, missing: true};
    const before = rel(page.url());
    const way = await hopping(page, () => link.click());
    await sleep(1000);
    return {before, menu, ...way, after: await ed(page)};
};
const ed = (page) => page.evaluate(() => {
    const txt = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null);
    return {url: location.href.replace(/^https?:\/\/[^/]+/, ''), lang: document.documentElement.lang, title: document.title,
        h1: [...document.querySelectorAll('h1')].map(txt).filter(Boolean).slice(0, 3),
        tabs: [...document.querySelectorAll('[role="tab"][aria-selected="true"]')].filter((e) => e.offsetParent !== null).map((e) => `${e.id}:${txt(e)}`),
        dialog: txt(document.querySelector('[role="dialog"] h2, [role="dialog"] h1')),
        rawKeys: [...new Set((document.body.innerText || '').match(/##[^#\s]+##/g) || [])],
        unlocalized: [...new Set([...document.querySelectorAll('a[href*="/index.php/"]')].map((a) => a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '').split('?')[0]))].filter((h) => !/^\/index\.php\/[^/]+\/(en|fr_CA|es)(\/|$)/.test(h)).slice(0, 12)};
}).catch((e) => ({error: String(e).slice(0, 200)}));

kit.forEachApp(async (app) => {
    appName = app.name;
    await take();
    const W = WORDS[app.name];
    let F = {}, part = null;
    const fact = (k, v) => { F[k] = v; record(`k3-${part}`, F); console.log(`[k3 ${app.name} ${part}] ${k}: ${JSON.stringify(v).slice(0, 700)}`); };
    const snap = async (page, name, png = false) => { const s = await screen(page); record(`${part}-${name}`, s); if (png) await shot(page, `${part}-${name}`).catch(() => {}); return s; };
    const step = async (name, fn) => { try { await fn(); } catch (e) { fact(`FAILED ${name}`, flat(e.stack || e.message, 700)); } };
    const withPage = async (options, fn) => { const b = await launch(app, options); b.page.setDefaultTimeout(T); try { return await fn(b.page, b.context); } finally { await b.close(); } };
    const at = (ctx, p = '', l = 'en') => `/index.php/${ctx}${l ? `/${l}` : ''}${p}`;
    const two = (t, more = {}) => ({tag: t, ...more, context: {name: {en: `Two ${t}`, fr_CA: `Deux ${t}`}, supportedLocales: ['en', 'fr_CA'], ...(more.context || {})}});
    const one = (t, more = {}) => ({tag: t, ...more, context: {name: {en: `One ${t}`}, supportedLocales: ['en'], ...(more.context || {})}});
    const LEVELS = [['mgr', 'manager'], ...(app.name === 'ops' ? [] : [['ed', 'editor']]), ['sub', 'sectionEditor'], ['ast', app.name === 'ops' ? 'editorialBoardMember' : 'copyeditor'],
        ...(app.name === 'ops' ? [] : [['rev', 'externalReviewer']]), ['au', 'author'], ['rd', 'reader']];
    const roster = (t) => LEVELS.map(([k, r]) => ({username: t + k, roles: [r]}));

    const parts = {
        // ------------------------------------------------------------------------------------------------------ block
        block: async () => {
            const A = tag('u57vk3a'), B = tag('u57vk3b'), C = tag('u57vk3c');
            await app.api.createContext(two(A, {sidebar: [BLOCK], users: roster(A)}));
            await app.api.createContext(one(B, {sidebar: [BLOCK]}));
            await app.api.createContext(two(C));
            const item = (await app.api.createSubmission({tag: `${A}s`, context: A, submitter: `${A}au`, title: `Item ${A}`, published: true})).submissionId;
            fact('seed', {A, B, C, item});
            const pages = [['home', ''], ['index', '/index'], ['about', '/about'], ['submissions', '/about/submissions'], ['masthead', '/about/editorialMasthead'], ['contact', '/about/contact'], ['privacy', '/about/privacy'],
                ['search', '/search'], ['login', '/login'], ['lostPassword', '/login/lostPassword'], ['register', '/user/register'], ['list', W.list], ['item', `${W.item}${item}`], ['notfound', '/nosuchpage']];
            await withPage({}, async (page) => {
                const seen = {};
                for (const [k, p] of pages) { const status = await go(page, at(A, p)); const r = await publicRead(page); await snap(page, `A-${k}`, ['home', 'about'].includes(k)); seen[k] = {status, ...brief(r), otherLanguageLinks: r.otherLanguageLinks}; }
                fact('pages', seen);
                await go(page, at(A, '/about'));
                await loc(page, 'public sidebar: the "Language" block', page.locator('.block_language'));
                fact('links', (await publicRead(page)).block);
                fact('marks', await page.evaluate(() => {
                    const lis = [...document.querySelectorAll('.block_language li')], cur = lis.find((l) => l.classList.contains('current')), oth = lis.find((l) => !l.classList.contains('current'));
                    if (!cur || !oth) return {classes: lis.map((l) => l.className)};
                    const diff = (a, b) => { const x = getComputedStyle(a), y = getComputedStyle(b), o = {}; for (const k of x) if (x.getPropertyValue(k) !== y.getPropertyValue(k)) o[k] = [x.getPropertyValue(k), y.getPropertyValue(k)]; return o; };
                    return {li: diff(cur, oth), a: diff(cur.querySelector('a'), oth.querySelector('a')), pseudo: [cur, oth, cur.querySelector('a'), oth.querySelector('a')].map((e) => getComputedStyle(e, '::before').content + getComputedStyle(e, '::after').content)};
                }));
                await page.locator('.block_language').screenshot({path: outFile('block-crop.png')}).catch(() => {});
            });
            const press = async (key, from, name, {user} = {}) => step(key, () => withPage({}, async (page) => {
                if (user) { await signIn(page, user, {contextPath: A}); await idle(page); }
                await go(page, from);
                const before = await publicRead(page), link = blockLink(page, name), href = await link.getAttribute('href');
                const way = await hopping(page, () => link.click());
                await snap(page, `press-${key}`, key === 'about');
                const after = await publicRead(page);
                const backs = await (async () => { await page.goBack().catch(() => {}); await idle(page).catch(() => {}); return brief(await publicRead(page)); })();
                await go(page, at(A, '/about', ''));
                fact(`press ${key}`, {from: before.url, beforeLang: before.lang, href, ...way, landed: {origin: after.origin, ...brief(after)}, back: backs, bareAboutAfter: brief(await publicRead(page))});
            }));
            await press('about', at(A, '/about'), 'français');
            await press('about-en-from-fr', at(A, '/about', 'fr_CA'), 'English');
            await press('same-language', at(A, '/about'), 'English');
            await press('search', at(A, '/search?query=Item'), 'français');
            await press('item', at(A, `${W.item}${item}`), 'français');
            await press('home', at(A), 'français');
            await press('reader', at(A, '/about'), 'français', {user: `${A}rd`});
            await press('manager', at(A, '/about'), 'français', {user: `${A}mgr`});
            await withPage({}, async (page) => {
                const o = {};
                for (const [k, u] of [['B-home', at(B, '', '')], ['B-about', at(B, '/about', '')], ['C-home', at(C)], ['C-about', at(C, '/about')], ['pk-about', at('publicknowledge', '/about')]]) { await go(page, u); const r = await publicRead(page); await snap(page, k); o[k] = {...brief(r), sidebar: r.sidebar}; }
                fact('no-block', o);
            });
        },

        // ------------------------------------------------------------------------------------------------------- addr
        addr: async () => {
            const A = tag('u57vk3d'), B = tag('u57vk3e'), C = tag('u57vk3f'), A2 = tag('u57vk3g');
            const us = [{username: `${A}mgr`, roles: ['manager']}];
            await app.api.createContext(two(A, {users: us}));
            await app.api.createContext(two(A2, {users: us}));
            await app.api.createContext(one(B, {users: us}));
            await app.api.createContext({tag: C, context: {name: {fr_CA: `Seul ${C}`}, primaryLocale: 'fr_CA', supportedLocales: ['fr_CA']}});
            fact('seed', {A, A2, B, C});
            const walk = async (key, steps, options = {}) => step(key, () => withPage(options, async (page) => {
                const out = [];
                for (const [k, u] of steps) {
                    const status = await go(page, u), r = await publicRead(page), s = await snap(page, `${key}-${k}`);
                    out.push({k, asked: u, status, url: r.url, lang: r.lang, h1: r.h1, title: r.title, remembered: await cookieLanguage(page), notices: s.notices, main: /404|Not Found/.test(`${r.h1} ${r.title}`) ? flat(s.text.main, 200) : undefined});
                }
                fact(key, out);
            }));
            await walk('17a', [['home', at(A, '', '')], ['about', at(A, '/about', '')], ['search', at(A, '/search?query=test', '')], ['login', at(A, '/login', '')], ['site', at('index', '', '')], ['site-login', at('index', '/login', '')]]);
            await step('17-links', () => withPage({}, async (page) => {
                const o = {};
                for (const [k, ctx, u] of [['A-home', A, at(A)], ['A-about', A, at(A, '/about')], ['A-login', A, at(A, '/login')], ['A-fr-home', A, at(A, '', 'fr_CA')], ['B-home', B, at(B, '', '')], ['site-home', 'index', at('index')]]) {
                    await go(page, u); const r = await publicRead(page); o[k] = {url: r.url, total: r.pageLinks.filter((h) => h.startsWith(`/index.php/${ctx}`)).length, without: unlocalized(r, ctx)};
                }
                fact('17-links', o);
            }));
            await walk('17b', [['en', at(A)], ['fr-about', at(A, '/about', 'fr_CA')], ['bare-home', at(A, '', '')], ['bare-search', at(A, '/search', '')], ['other-journal', at(A2, '/about', '')], ['site', at('index', '', '')], ['en-again', at(A, '/about')], ['bare', at(A, '/search', '')]]);
            await step('17b-press', () => withPage({}, async (page) => {
                await go(page, at(A, '/about', 'fr_CA'));
                const link = page.locator('#navigationPrimary a').first(); const href = await link.getAttribute('href');
                const way = await hopping(page, () => link.click());
                fact('17b-press', {href, ...way, landed: brief(await publicRead(page))});
            }));
            await walk('17c-fresh', ['de', 'es', 'ja', 'fr', 'fr_FR', 'xx', 'en_US', 'EN', 'FR_ca'].map((l) => [l, at(A, '/about', l)]).concat([['de-home', at(A, '', 'de')], ['de-query', at(A, '/search?query=test', 'de')], ['xx-home', at(A, '', 'xx')], ['site-de', at('index', '', 'de')], ['site-xx', at('index', '', 'xx')]]));
            await walk('17c-after-fr', [['fr', at(A, '', 'fr_CA')], ['de', at(A, '/about', 'de')], ['bare', at(A, '/about', '')], ['xx', at(A, '/about', 'xx')], ['bare-2', at(A, '/about', '')]]);
            await walk('17d-fresh', [['bare', at(B, '/about', '')], ['en', at(B, '/about')], ['fr', at(B, '/about', 'fr_CA')], ['de', at(B, '/about', 'de')], ['xx', at(B, '/about', 'xx')], ['en-home', at(B)], ['en-query', at(B, '/search?query=test')]]);
            await walk('17d-switch-en', [['A-fr', at(A, '', 'fr_CA')], ['B-en-about', at(B, '/about')], ['A-bare', at(A, '/about', '')], ['site-bare', at('index', '', '')]]);
            await walk('17d-control', [['A-fr', at(A, '', 'fr_CA')], ['B-bare-about', at(B, '/about', '')], ['A-bare', at(A, '/about', '')]]);
            await walk('17d-switch-fr', [['A-fr', at(A, '', 'fr_CA')], ['B-fr-about', at(B, '/about', 'fr_CA')], ['A-bare', at(A, '/about', '')]]);
            await walk('17d-switch-de', [['A-fr', at(A, '', 'fr_CA')], ['B-de-about', at(B, '/about', 'de')], ['A-bare', at(A, '/about', '')]]);
            await walk('17d-french-only', [['A-en', at(A)], ['C-fr-about', at(C, '/about', 'fr_CA')], ['A-bare', at(A, '/about', '')]]);
            await walk('17d-french-only-en', [['A-en', at(A)], ['C-en-about', at(C, '/about', 'en')], ['A-bare', at(A, '/about', '')]]);
            await step('editorial', () => withPage({}, async (page) => {
                await signIn(page, `${A}mgr`, {contextPath: A}); await idle(page);
                const o = {};
                for (const [k, u] of [['A-dashboard', at(A, '/dashboard/editorial')], ['A-bare-settings', at(A, '/management/settings/context', '')], ['A-de-settings', at(A, '/management/settings/context', 'de')], ['A-xx-settings', at(A, '/management/settings/context', 'xx')],
                    ['B-dashboard', at(B, '/dashboard/editorial', '')], ['B-en-settings', at(B, '/management/settings/context')], ['B-fr-settings', at(B, '/management/settings/context', 'fr_CA')]]) {
                    const status = await go(page, u); await sleep(600); await snap(page, `ed-${k}`); o[k] = {status, ...(await ed(page))};
                }
                fact('editorial', o);
                await signIn(page, 'admin'); await go(page, at('index', '/admin', '')); await sleep(500); await snap(page, 'ed-admin');
                fact('editorial-site', await ed(page));
            }));
        },

        // ------------------------------------------------------------------------------------------------------- pref
        pref: async () => {
            const E = tag('u57vk3h'), D = tag('u57vk3i'), B = tag('u57vk3j');
            await app.api.createContext(two(D, {sidebar: [BLOCK]}));
            await app.api.createContext(two(E, {context: {primaryLocale: 'fr_CA', supportedFormLocales: ['en', 'fr_CA']}}));
            await app.api.createContext(one(B));
            fact('seed', {D, E, B});
            const lists = ['', 'en', 'en-US', 'en-CA', 'en-US,en;q=0.9', 'fr', 'fr-CA', 'fr-FR', 'fr-FR,fr;q=0.9', 'fr-CA,fr;q=0.9,en;q=0.5', 'ja', 'ja,fr-CA;q=0.8,en;q=0.5', 'de-DE,de;q=0.9,en;q=0.5'];
            const out = {};
            for (const accept of lists) for (const [k, ctx] of [['en-primary', D], ['fr-primary', E], ['english-only', B], ['site', 'index']]) await step(`${accept} ${k}`, () => withPage({}, async (page) => {
                await page.context().setExtraHTTPHeaders({'Accept-Language': accept});
                let sent = null; page.on('request', async (q) => { if (q.isNavigationRequest() && !sent) sent = (await q.allHeaders())['accept-language']; });
                await go(page, at(ctx, '', '')); const r = await publicRead(page);
                if (['en-US', 'fr-FR'].includes(accept)) await snap(page, `${accept}-${k}`);
                (out[accept || '(none)'] = out[accept || '(none)'] || {})[k] = `${r.lang} ${r.url.replace(ctx, '{j}')}${sent === accept ? '' : ` (sent ${sent})`}`;
            }));
            fact('preferred', out);
            await step('browser-locales', async () => {
                const o = {};
                for (const l of ['en-US', 'fr-FR', 'fr-CA']) for (const [k, ctx] of [['en-primary', D], ['fr-primary', E]]) await withPage({locale: l}, async (page) => { await go(page, at(ctx, '', '')); o[`${l} ${k}`] = (await publicRead(page)).lang; });
                fact('browser-locales', o);
            });
            await step('chosen-over-preferred', () => withPage({locale: 'fr-CA'}, async (page) => {
                await go(page, at(D, '', '')); const first = brief(await publicRead(page));
                await hopping(page, () => blockLink(page, 'English').click());
                await go(page, at(D, '/about', '')); await snap(page, 'chosen-over-preferred');
                const chosen = brief(await publicRead(page));
                await go(page, at(E, '', '')); fact('chosen-over-preferred', {first, chosen, frenchPrimaryAfter: brief(await publicRead(page))});
            }));
        },

        // --------------------------------------------------------------------------------------------------- remember
        remember: async () => {
            const {LoginPage} = require('../../../pages/LoginPage.js');
            const A = tag('u57vk3k'), A2 = tag('u57vk3l');
            await app.api.createContext(two(A, {sidebar: [BLOCK], users: [{username: `${A}rd`, roles: ['reader']}, {username: `${A}mgr`, roles: ['manager']}]}));
            await app.api.createContext(two(A2));
            fact('seed', {A, A2});
            for (const who of ['rd', 'mgr']) await step(`walk ${who}`, () => withPage({}, async (page, context) => {
                const r = [], user = `${A}${who}`;
                const where = async (k) => { await idle(page).catch(() => {}); await snap(page, `${who}-${k}`); r.push({k, url: rel(page.url()), lang: await page.locator('html').getAttribute('lang')}); fact(`walk ${who}`, r); };
                await go(page, at(A, '', '')); await where('first-visit');
                await hopping(page, () => blockLink(page, 'français').click()); await where('chosen');
                await go(page, at(A, '', '')); await where('bare-after');
                await hopping(page, () => page.locator('#navigationUser a[href*="/login"]').first().click()); await where('login-page');
                await hopping(page, () => new LoginPage(page).signIn(user, users.getPassword(user))); await where('signed-in');
                await go(page, at(A, '/about', '')); await where('bare-signed-in');
                // the page's own "Logout": in the public header's user menu
                const out = page.locator('#navigationUser a[href*="signOut"]').first();
                r.push({k: 'logout-link', href: rel(await out.getAttribute('href').catch(() => null))});
                await page.locator('#navigationUser > li').last().hover().catch(() => {});
                await hopping(page, () => out.click({timeout: 8000})); await where('signed-out');
                await go(page, at(A, '', '')); await where('bare-signed-out');
                await hopping(page, () => page.locator('#navigationUser a[href*="/login"]').first().click());
                await hopping(page, () => new LoginPage(page).signIn(user, users.getPassword(user))); await where('signed-in-again');
                await go(page, at(A2, '', '')); await where('other-journal');
                const cookies = await context.cookies();
                r.push({k: 'cookies', list: cookies.map((c) => `${c.name.replace(/[A-Za-z0-9]{20,}/, '…')} ${c.expires > 0 ? `${Math.round((c.expires - Date.now() / 1000) / 86400)}d` : 'session'}`)});
                const tab = await context.newPage(); await tab.goto(at(A, '', '')); await idle(tab); r.push({k: 'new-tab', url: rel(tab.url())}); await tab.close();
                await withPage({}, async (p, c) => { await c.addCookies(cookies.filter((x) => x.expires > 0)); await go(p, at(A, '', '')); r.push({k: 'browser-closed-and-reopened', url: rel(p.url()), lang: await p.locator('html').getAttribute('lang')}); });
                await withPage({}, async (p) => { await go(p, at(A, '/login', '')); await hopping(p, () => new LoginPage(p).signIn(user, users.getPassword(user))); r.push({k: 'another-browser-signed-in', url: rel(p.url()), lang: await p.locator('html').getAttribute('lang')}); });
                fact(`walk ${who}`, r);
            }));
        },

        // -------------------------------------------------------------------------------------------------------- log
        log: async () => {
            const A = tag('u57vk3m'), B = tag('u57vk3n'), C = tag('u57vk3o'), us = [{username: `${A}mgr`, roles: ['manager']}];
            await app.api.createContext(two(A, {users: us}));
            await app.api.createContext(one(B, {users: us}));
            await app.api.createContext({tag: C, context: {name: {fr_CA: `Seul ${C}`}, primaryLocale: 'fr_CA', supportedLocales: ['fr_CA']}, users: us});
            fact('seed', {A, B, C});
            const srv = serverLog(app);
            const open = async (page, ctx, u) => {
                const from = srv.mark(), status = await go(page, u); await sleep(600);
                const r = srv.requests(from).filter((q) => q.path.includes(ctx));
                const p = await publicRead(page), n = (await screen(page)).notices;
                const errs = (q) => q.lines.filter((l) => /Invalid\/unsupported locale/.test(l));
                return {asked: u, status, url: p.url, lang: p.lang, notices: n, requests: r.map((q) => `${q.status} ${q.path.slice(0, 110)} errors=${errs(q).length}`), errors: r.reduce((s, q) => s + errs(q).length, 0), first: flat((r.flatMap(errs)[0]), 200), trace: r.some((q) => q.lines.some((l) => /^#\d+ /.test(l.trim())))};
            };
            const walk = async (key, steps) => step(key, () => withPage({}, async (page) => { const o = []; for (const [ctx, u] of steps) o.push(await open(page, ctx, u)); await shot(page, `log-${key}`); fact(key, o); }));
            await walk('french-then-english-only', [[A, at(A, '', 'fr_CA')], [B, at(B, '', '')], [B, at(B, '/about', '')], [B, at(B, '/oai?verb=Identify', '')], [B, at(B, '/en/about', '').replace('//', '/')], [B, at(B, '/about', '')]]);
            await walk('english-then-french-only', [[A, at(A)], [C, at(C, '', '')], [C, at(C, '/about', '')]]);
            await walk('fresh-control', [[B, at(B, '', '')], [B, at(B, '/about', '')]]);
            await walk('offered-control', [[A, at(A, '', 'fr_CA')], [A, at(A, '/about', '')]]);
            await step('signed-in', () => withPage({}, async (page) => {
                await signIn(page, `${A}mgr`, {contextPath: A}); await go(page, at(A, '/dashboard/editorial'));
                const chosen = await chooseMenu(page, 'fr_CA');
                fact('signed-in', {chosen: chosen.after && chosen.after.url, dashboard: await open(page, B, at(B, '/dashboard/editorial', '')), settings: await open(page, B, at(B, '/management/settings/context', '')), menu: await openMenu(page)});
            }));
        },

        // ----------------------------------------------------------------------------------------------------- change
        change: async () => {
            const A = tag('u57vk3p'), B = tag('u57vk3q');
            // OPS: the default section has no word limit, and its "Title & Abstract" page answers 500 (NOTES.md)
            await app.api.createContext(two(A, {users: roster(A), ...(app.name === 'omp' ? {} : {sections: [{title: 'K3 Section', abbrev: 'K3'}]})}));
            await app.api.createContext(one(B, {users: roster(B)}));
            const sub = (await app.api.createSubmission({tag: `${A}s`, context: A, submitter: `${A}au`, title: `Item ${A}`, participants: [{username: `${A}sub`, role: 'sectionEditor'}]})).submissionId;
            fact('seed', {A, B, sub});
            for (const [k] of LEVELS) await step(`level ${k}`, () => withPage({}, async (page) => {
                await signIn(page, A + k, {contextPath: A}); await idle(page); await sleep(800);
                const o = {landed: rel(page.url()), menuOnLanding: await openMenu(page)};
                await snap(page, `level-${k}-landing`, k === 'mgr' || k === 'rd');
                if (!o.menuOnLanding.present) {
                    o.publicHeader = (await publicRead(page)).userNav;
                    for (const p of ['/dashboard', '/dashboard/mySubmissions', '/dashboard/editorial', '/dashboard/reviewAssignments', '/submission']) { const status = await go(page, at(A, p)); await sleep(500); const s = await snap(page, `level-${k}${p.replace(/\//g, '-')}`); o[p] = {status, url: rel(page.url()), main: flat(s.text.main || s.text.header, 160), menu: await openMenu(page)}; }
                }
                await go(page, at(A, '/user/profile')); await sleep(600);
                o.profileFr = await chooseMenu(page, 'fr_CA'); o.profileMenuFr = await openMenu(page); await snap(page, `level-${k}-profile-fr`, k === 'rd');
                fact(`level ${k}`, o);
                if (k !== 'rd') { await go(page, at(A, '/dashboard')); await sleep(800); o.dashboardFr = await ed(page); o.dashboardEn = await chooseMenu(page, 'en'); await snap(page, `level-${k}-dashboard-en`); }
                await go(page, at(A, '/about')); o.publicAbout = {menu: await page.locator('[data-cy="app-user-nav"]').count(), otherLanguageLinks: (await publicRead(page)).otherLanguageLinks};
                fact(`level ${k}`, o);
                await signIn(page, B + k, {contextPath: B}); await go(page, at(B, '/user/profile', '')); await sleep(500);
                fact(`one-language ${k}`, await openMenu(page)); await snap(page, `one-language-${k}`);
            }));
            await step('manager-screens', () => withPage({}, async (page) => {
                await signIn(page, `${A}mgr`, {contextPath: A}); const o = {};
                await loc(page, 'editorial header: the initials button', page.locator('[data-cy="app-user-nav"] button').first());
                for (const [k, p] of [['dashboard-view', '/dashboard/editorial?currentViewId=active'], ['workflow', `/dashboard/editorial?workflowSubmissionId=${sub}&workflowMenuKey=publication_titleAbstract`], ['settings-journal', '/management/settings/context'], ['settings-workflow', '/management/settings/workflow'],
                    ['settings-distribution', '/management/settings/distribution'], ['users', '/management/settings/access'], ['tools', '/management/tools'], ['statistics', '/stats/publications/publications'], ['announcements', '/management/settings/announcements']]) await step(`screen ${k}`, async () => {
                    await go(page, at(A, p)); await sleep(1200); const before = await ed(page);
                    o[k] = {before, chose: await chooseMenu(page, 'fr_CA')}; await snap(page, `screen-${k}-fr`, k === 'workflow'); fact('manager-screens', o);
                });
            }));
            await step('admin-site', () => withPage({}, async (page) => {
                await signIn(page, 'admin'); const o = {};
                for (const [k, p] of [['administration', '/admin'], ['hosted', '/admin/contexts'], ['site-settings', '/admin/settings'], ['system-info', '/admin/systemInfo'], ['jobs', '/admin/jobs'], ['profile', '/user/profile']]) for (const l of ['en', 'fr_CA']) {
                    await go(page, at('index', p, l)); await sleep(700); const m = await openMenu(page); await snap(page, `admin-${k}-${l}`, k === 'site-settings');
                    o[`${k} ${l}`] = {h1: (await ed(page)).h1, entries: m.entries, languages: m.languages}; fact('admin-site', o);
                }
                for (const [k, p] of [['administration', '/admin'], ['hosted', '/admin/contexts'], ['site-settings', '/admin/settings']]) { await go(page, at('index', p)); await sleep(500); const c = await chooseMenu(page, 'fr_CA'); o[`choose ${k}`] = {before: c.before, hops: c.hops, after: c.after}; }
                const id = sql(app, `SELECT ${app.contextTables.id} FROM ${app.contextTables.table} WHERE path = '${A}'`).trim();
                await go(page, at('index', `/admin/wizard/${id}`)); await sleep(800); const m = await openMenu(page); await snap(page, 'admin-wizard'); o.wizard = {url: rel(page.url()), h1: (await ed(page)).h1, languages: m.languages};
                fact('admin-site', o);
            }));
            await step('admin-journal', () => withPage({}, async (page) => {
                const o = {};
                await signIn(page, 'admin'); await go(page, at(A, '/dashboard/editorial')); await sleep(800);
                o.enrolled = await chooseMenu(page, 'fr_CA'); await snap(page, 'admin-enrolled');
                // the Site Administrator with no role in the journal: its manager role there ended, as its "Edit" page would
                const id = sql(app, `SELECT ${app.contextTables.id} FROM ${app.contextTables.table} WHERE path = '${A}'`).trim();
                sql(app, `UPDATE user_user_groups SET date_end = now() - interval '1 day' WHERE user_id = (SELECT user_id FROM users WHERE username = 'admin') AND user_group_id IN (SELECT user_group_id FROM user_groups WHERE context_id = ${id})`);
                await signIn(page, 'admin');
                for (const p of ['/dashboard/editorial', '/management/settings/website', '/user/profile']) { await go(page, at(A, p)); await sleep(800); const s = await snap(page, `admin-no-role${p.replace(/\//g, '-')}`); o[`no role ${p}`] = {url: rel(page.url()), main: flat(s.text.main || s.text.header, 140), chose: await chooseMenu(page, 'fr_CA')}; }
                fact('admin-journal', o);
            }));
        },

        // ----------------------------------------------------------------------------------------------------- places
        places: async () => {
            const A = tag('u57vk3w');
            // a preprint server's section with no word limit answers 500 on "Title & Abstract" (NOTES.md); a seeded section has one
            await app.api.createContext(two(A, {users: roster(A), ...(app.name === 'omp' ? {} : {sections: [{title: 'K3 Section', abbrev: 'K3'}]})}));
            const mk = (k, more = {}) => app.api.createSubmission({tag: `${A}${k}`, context: A, submitter: `${A}au`, title: `Item ${k} ${A}`, participants: [{username: `${A}sub`, role: 'sectionEditor'}], ...more});
            const one1 = (await mk('x')).submissionId; await mk('y');
            const draft = (await app.api.createSubmission({tag: `${A}d`, context: A, submitter: `${A}au`, title: `Draft ${A}`, submitted: false, participants: []})).submissionId;
            fact('seed', {A, one1, draft});
            const state = async (page) => {
                const e = await ed(page), d = page.locator('[role="dialog"]:visible').last();
                return {url: e.url, lang: e.lang, h1: e.h1, rows: await page.locator('main table tbody tr').count().catch(() => null), search: await page.locator('input[type="search"]').first().inputValue({timeout: 1000}).catch(() => null),
                    panel: (await d.count()) ? flat((await d.locator('h2, h3').allInnerTexts()).join(' | '), 220) : null};
            };
            const turn = async (page, key) => {
                await sleep(1200); const before = await state(page); await snap(page, `${key}-before`);
                const c = await chooseMenu(page, 'fr_CA'); await sleep(1500); const after = await state(page); await snap(page, `${key}-fr`, true);
                await page.goBack().catch(() => {}); await idle(page).catch(() => {}); await sleep(900);
                fact(key, {before, sent: c.menu && (c.menu.hrefs || [])[1], hops: c.hops, missing: c.missing, after, browserBack: await state(page)});
            };
            const each = (key, who, fn) => step(key, () => withPage({}, async (page) => { await signIn(page, A + who, {contextPath: A}); await go(page, at(A, '/dashboard')); await sleep(900); await fn(page); await turn(page, key); }));
            const entry = (page, name) => page.getByRole('treeitem', {name}).first();
            await each('view-pressed', 'mgr', async (page) => { await entry(page, /Active submissions/).click(); await page.waitForURL(/currentViewId=active/, {timeout: 15_000}); await idle(page); });
            await each('search-typed', 'mgr', async (page) => { await entry(page, /Active submissions/).click(); await page.waitForURL(/currentViewId=active/, {timeout: 15_000}); await idle(page); await page.getByRole('searchbox').first().fill('Item x'); await page.getByRole('searchbox').first().press('Enter'); await page.waitForURL(/searchPhrase/, {timeout: 15_000}); await idle(page); });
            for (const who of ['mgr', 'sub', 'au']) await each(`workflow-page-${who}`, who, async (page) => {
                if (who === 'mgr') { await entry(page, /Active submissions/).click(); await page.waitForURL(/currentViewId=active/, {timeout: 15_000}); await idle(page); }
                await page.locator('main table tbody tr').filter({hasText: 'Item x'}).first().getByRole('button', {name: /View/}).first().click();
                const d = page.locator('[role="dialog"]:visible').last(); await d.getByText('Contributors', {exact: true}).first().waitFor({timeout: T}).catch(() => {});
                await idle(page); await sleep(800); await d.getByText('Contributors', {exact: true}).first().click(); await page.waitForURL(/contributors/, {timeout: 15_000}); await idle(page);
            });
            await each('wizard', 'au', async (page) => { await go(page, at(A, `/submission?id=${draft}`)); await sleep(1500); await page.getByRole('button', {name: 'Continue', exact: true}).first().click(); await sleep(2500); });
            await step('reader-submission', () => withPage({}, async (page) => {
                await signIn(page, `${A}rd`, {contextPath: A}); await go(page, at(A, '/about/submissions')); await snap(page, 'reader-about-submissions');
                const links = page.locator('.page a[href*="/submission"]:not([href*="about"])'); const o = {links: await links.evaluateAll((els) => els.map((e) => `${e.textContent.trim()} ${e.getAttribute('href')}`))};
                if (o.links.length) await hopping(page, () => links.first().click());
                o.landed = await state(page); o.choice = await chooseMenu(page, 'fr_CA'); await snap(page, 'reader-submission-fr', true); fact('reader-submission', o);
            }));
        },

        // ---------------------------------------------------------------------------------------------------- website
        website: async () => {
            const A = tag('u57vk3r');
            await app.api.createContext(two(A, {users: [{username: `${A}mgr`, roles: ['manager']}]}));
            fact('seed', {A});
            const W1 = at(A, '/management/settings/website');
            await withPage({}, async (page) => {
                const asked = []; page.on('dialog', (d) => { asked.push(`${d.type()}: ${d.message()}`); d.accept().catch(() => {}); });
                await signIn(page, `${A}mgr`, {contextPath: A});
                const open = async () => { await page.goto('about:blank'); await go(page, W1); await sleep(700); };
                await open(); await snap(page, 'arrival', true);
                // every tab pressed: where the address ends at once, and a moment after
                const tabsNow = () => page.evaluate(() => [...document.querySelectorAll('[role="tab"]')].filter((e) => e.offsetParent !== null).map((e) => ({id: e.id, text: e.textContent.trim(), selected: e.getAttribute('aria-selected')})));
                const o = {arrival: {url: rel(page.url()), tabs: await tabsNow()}};
                const top = await page.evaluate(() => { const l = document.querySelector('[role="tablist"]'); return [...l.querySelectorAll('[role="tab"]')].map((e) => e.id); });
                for (const t of top) {
                    await open(); await page.locator(`#${t}`).first().click(); const now = rel(page.url()); await sleep(1500);
                    const list = await tabsNow(); o[t] = {atOnce: now, later: rel(page.url()), tabs: list, sides: {}};
                    for (const s of list.filter((x) => !top.includes(x.id))) { await page.locator(`#${s.id}:visible`).last().click({timeout: 5000}).catch(() => {}); await sleep(1300); o[t].sides[`${s.id} ${s.text}`] = rel(page.url()); }
                }
                fact('20a-addresses', o);
                const choose = async (key, before) => step(key, async () => {
                    await open(); await before(); asked.length = 0;
                    const c = await chooseMenu(page, 'fr_CA'); await sleep(1000); await snap(page, key, true);
                    const c2 = {before: c.before, hops: c.hops, error: c.error, after: await ed(page), asked: [...asked]};
                    await page.reload(); await idle(page).catch(() => {}); await sleep(900); c2.reloaded = await ed(page);
                    fact(key, c2);
                });
                const press = async (id, wait = 1500) => { await page.locator(`#${id}-button:visible`).last().click(); await sleep(wait); };
                await choose('20a-no-tab', async () => {});
                await choose('20a-setup', () => press('setup'));
                await choose('20a-setup-languages', async () => { await press('setup'); await press('languages'); });
                await choose('20a-setup-at-once', () => press('setup', 0));
                await choose('20a-plugins', () => press('plugins'));
                await choose('20a-appearance-pressed', () => press('appearance'));
                const second = o['setup-button'] ? o['setup-button'].tabs.filter((x) => !top.includes(x.id)).map((x) => x.id.replace(/-button$/, '')) : [];
                for (const s of second.filter((x) => x !== 'languages').slice(0, 3)) await choose(`20a-setup-${s}`, async () => { await press('setup'); await press(s); });
                await choose('20a-setup-then-side-then-setup', async () => { await press('setup'); await press('languages'); await press('setup'); });
                // 20b
                await step('20b', async () => {
                    await open(); asked.length = 0;
                    const radio = page.locator('input[type="radio"][value="notoSerif"]').first(), r = {before: await radio.isChecked()};
                    await radio.check(); r.picked = await radio.isChecked();
                    const fr = await chooseMenu(page, 'fr_CA'); r.fr = {hops: fr.hops, after: fr.after, checked: await page.locator('input[type="radio"][value="notoSerif"]').first().isChecked(), asked: [...asked]}; await snap(page, '20b-fr', true);
                    const en = await chooseMenu(page, 'en'); r.en = {after: en.after, checked: await page.locator('input[type="radio"][value="notoSerif"]').first().isChecked(), asked: [...asked]}; await snap(page, '20b-en');
                    r.otherChecked = await page.locator('input[type="radio"]:checked').evaluateAll((e) => e.map((x) => `${x.name}=${x.value}`));
                    fact('20b', r);
                });
                // the other end: a page left by the side menu, and a typed box on another Settings page
                await step('20b-neighbours', async () => {
                    const r = {};
                    await open(); await page.locator('input[type="radio"][value="notoSerif"]').first().check(); asked.length = 0;
                    await hopping(page, () => page.locator('a[href*="/management/settings/workflow"]').first().evaluate((a) => a.click())); r.sideMenu = {url: rel(page.url()), asked: [...asked]};
                    await go(page, at(A, '/management/settings/context')); await sleep(900); asked.length = 0;
                    const box = page.locator('input[type="text"]:visible').first(); r.boxBefore = await box.inputValue(); await box.click(); await page.keyboard.type('zz'); r.typed = await box.inputValue();
                    const c = await chooseMenu(page, 'fr_CA'); await snap(page, '20b-masthead-fr'); r.masthead = {after: c.after, hops: c.hops, asked: [...asked], box: await page.locator('input[type="text"]:visible').first().inputValue().catch(() => null)};
                    fact('20b-neighbours', r);
                });
            });
        },

        // ----------------------------------------------------------------------------------------------------- create
        create: async () => {
            const {HostedJournalsPage} = require('../../../pages/HostedJournalsPages.js');
            const N = tag('u57vk3s');
            const boxes = (page) => page.locator('input[name="sidebar"]').evaluateAll((els) => els.map((e) => `${((e.closest('label') || e.parentElement).innerText || '').replace(/\s+/g, ' ').trim()}=${e.checked}`));
            const openSetup = async (page) => { await page.goto('about:blank'); await go(page, at(N, '/management/settings/website')); await page.locator('#appearance-button').first().click(); await page.locator('#appearance-setup-button:visible, #appearance [role="tab"]:visible').filter({hasText: /^\s*Setup\s*$/}).first().click(); await sleep(900); };
            const visitor = () => withPage({}, async (v) => { const o = {}; for (const [k, u] of [['home', at(N)], ['about', at(N, '/about')], ['about-fr', at(N, '/about', 'fr_CA')]]) { const status = await go(v, u); o[k] = {status, ...brief(await publicRead(v))}; } await snap(v, `visitor-${Date.now() % 1e6}`); return o; });
            await withPage({}, async (page) => {
                await signIn(page, 'admin');
                const hosted = new HostedJournalsPage(page, W); await hosted.goto();
                const win = await hosted.openCreate();
                await win.type(win.title('en'), `Made ${N}`); await win.type(win.initials('en'), 'MK3');
                await win.type(win.contactName, 'K Three'); await win.type(win.contactEmail, `${N}@mail.test`); await win.country.selectOption({label: 'Canada'}); await win.type(win.path, N);
                await win.setBox(win.languageBox('en'), true); await win.setBox(win.languageBox('fr_CA'), true); await win.setBox(win.primaryChoice('en'), true); await win.setBox(win.enableBox, true);
                await snap(page, 'form', true);
                const r = await win.pressSave(); await page.waitForURL(/\/admin\/wizard\//, {timeout: T}).catch(() => {}); await idle(page).catch(() => {});
                fact('made', {N, status: r.status(), url: rel(page.url())});
                fact('visitor-arrival', await visitor());
                await openSetup(page); await snap(page, 'sidebar-arrival', true); fact('sidebar-arrival', await boxes(page));
                // place it, as the Sidebar list is used
                await page.locator(`input[name="sidebar"][value="${BLOCK}"]`).check();
                const save = async () => { const w = page.waitForResponse((x) => /\/api\/v1\/contexts\//.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null); await page.locator('#appearance-setup, [id="appearance-setup"]').getByRole('button', {name: 'Save', exact: true}).first().click(); const a = await w; await sleep(800); return a && a.status(); };
                fact('placed', {status: await save(), boxes: await boxes(page)}); await openSetup(page); fact('placed-reloaded', await boxes(page));
                fact('visitor-placed', await visitor());
                const toggle = async (key) => {
                    await page.goto('about:blank'); await go(page, at(N, '/management/settings/website')); await page.locator('#plugins-button').first().click(); await idle(page); await sleep(1000);
                    const row = page.locator(`tr.gridRow[id$="-row-${BLOCK}"]`).first(); await row.waitFor({timeout: T});
                    const box = row.locator('input[type="checkbox"]').first(), o = {row: flat(await row.innerText(), 200), before: await box.isChecked()};
                    await box.click({noWaitAfter: true}); await sleep(1200);
                    const dlg = page.locator('[role="dialog"]:visible').last();
                    if (await dlg.count()) { o.asks = flat(await dlg.innerText(), 200); await dlg.getByRole('button', {name: /^(OK|Yes)$/}).first().click(); }
                    await sleep(1500); const s = await snap(page, `plugin-${key}`, true); o.notices = s.notices; o.after = await row.locator('input[type="checkbox"]').first().isChecked().catch(() => null);
                    await openSetup(page); o.sidebar = await boxes(page); o.visitor = await visitor(); fact(`plugin ${key}`, o);
                };
                await step('disable', () => toggle('disable')); await step('enable', () => toggle('enable'));
            });
        },

        // ----------------------------------------------------------------------------------------------------- follow
        follow: async () => {
            const A = tag('u57vk3t');
            await app.api.createContext(two(A, {sidebar: [BLOCK], users: roster(A), context: {supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA'], acronym: 'K3T', country: 'CA', description: {en: '<p>English description K3.</p>'}}}));
            const pub = (await app.api.createSubmission({tag: `${A}p`, context: A, submitter: `${A}au`, title: {en: `English title ${A}`, fr_CA: `Titre ${A}`}, published: true})).submissionId;
            const sub = (await app.api.createSubmission({tag: `${A}s`, context: A, submitter: `${A}au`, title: `Item ${A}`, participants: [{username: `${A}sub`, role: 'sectionEditor'}], tasks: [{title: `Talk ${A}`, creator: `${A}sub`, participants: [`${A}au`, `${A}sub`], stage: app.name === 'ops' ? 'production' : 'submission', message: 'Hello'}]}).catch((e) => ({error: flat(e.message)})));
            fact('seed', {A, pub, sub});
            await step('public', () => withPage({}, async (page) => {
                const o = {};
                for (const l of ['en', 'fr_CA']) for (const [k, p] of [['home', ''], ['about', '/about'], ['submissions', '/about/submissions'], ['privacy', '/about/privacy'], ['contact', '/about/contact'], ['login', '/login'], ['register', '/user/register'], ['search', '/search'], ['list', W.list], ['item', `${W.item}${pub}`], ['404', '/nosuchpage']]) {
                    await go(page, at(A, p, l)); const r = await publicRead(page), s = await snap(page, `public-${k}-${l}`, k === 'about'); o[`${k} ${l}`] = {...brief(r), nav: r.nav, userNav: r.userNav, main: flat(s.text.main, 260), keys: (await rawKeys(page).catch(() => [])).slice(0, 8)};
                }
                fact('public', o);
            }));
            await step('outputs', () => withPage({}, async (page) => {
                const o = {}, get = async (u) => { const r = await page.request.get(u); const t = await r.text(); return {status: r.status(), url: rel(r.url()), lang: (t.match(/<language>([^<]+)|xml:lang="([^"]+)/) || []).slice(1).find(Boolean) || null, names: (t.match(/Two u57[a-z0-9]+|Deux u57[a-z0-9]+/g) || []).slice(0, 2), locs: (t.match(/<loc>[^<]+/g) || []).slice(0, 3).map((x) => rel(x.slice(5))), head: flat(t, 240)}; };
                const outs = [['atom', '/gateway/plugin/WebFeedGatewayPlugin/atom'], ['rss2', '/gateway/plugin/WebFeedGatewayPlugin/rss2'], ['oai', '/oai?verb=Identify'], ['oai-sets', '/oai?verb=ListSets'], ['sitemap', '/sitemap']];
                for (const l of ['en', 'fr_CA']) { await go(page, at(A, '', l)); for (const [k, p] of outs) { o[`${k} ${l}`] = await get(at(A, p, l)); o[`${k} bare after ${l}`] = await get(at(A, p, '')); } }
                fact('outputs', o);
            }));
            await step('editorial', () => withPage({}, async (page) => {
                const o = {}; await signIn(page, `${A}mgr`, {contextPath: A});
                for (const l of ['en', 'fr_CA']) for (const [k, p] of [['dashboard', '/dashboard/editorial'], ['users', '/management/settings/access'], ['journal', '/management/settings/context'], ['website', '/management/settings/website'], ['workflow', `/dashboard/editorial?workflowSubmissionId=${sub.submissionId}`],
                    ['contributors', `/dashboard/editorial?workflowSubmissionId=${sub.submissionId}&workflowMenuKey=publication_contributors`], ['galleys', `/dashboard/editorial?workflowSubmissionId=${sub.submissionId}&workflowMenuKey=publication_galleys`]]) {
                    await go(page, at(A, p, l)); await sleep(1500); const s = await snap(page, `editorial-${k}-${l}`, l === 'fr_CA' && k === 'dashboard'); const e = await ed(page);
                    o[`${k} ${l}`] = {url: e.url, lang: e.lang, h1: e.h1, header: flat(s.text.header, 160), text: flat(s.text.dialog || s.text.main, 260), keys: (await rawKeys(page).catch(() => [])).slice(0, 12)}; fact('editorial', o);
                }
            }));
            await step('wizard-and-profile', () => withPage({}, async (page) => {
                const o = {}; await signIn(page, `${A}au`, {contextPath: A});
                await go(page, at(A, '/submission')); await sleep(1200); const s = await snap(page, 'wizard-start', true); o.start = flat(s.text.main, 900);
                o.languageChoices = await page.locator('input[name="locale"]').evaluateAll((els) => els.map((e) => (e.closest('label') || e.parentElement).innerText.trim()));
                await go(page, at(A, '/user/profile')); await page.getByRole('tab', {name: /Contact/}).first().click(); await sleep(1500); await snap(page, 'profile-contact', true);
                o.working = await page.locator('input[name^="locales"], input[name^="userLocales"]').evaluateAll((els) => els.map((e) => `${e.value} ${(e.closest('label') || e.parentElement).innerText.trim()}=${e.checked}`));
                o.workingText = flat((await page.locator('form:visible').first().innerText()).match(/Working Languages[\s\S]{0,120}/), 150);
                fact('wizard-and-profile', o);
            }));
        },

        // -------------------------------------------------------------------------------------------------------- own
        own: async () => {
            const A = tag('u57vk3u'), B = tag('u57vk3v'), us = [{username: `${A}mgr`, roles: ['manager']}, {username: `${A}rd`, roles: ['reader']}];
            await app.api.createContext(two(A, {sidebar: [BLOCK], users: us}));
            await app.api.createContext(one(B, {users: us}));
            const mine = await ownServer(app, {});
            await give(); off = true; // the copy is this part's own
            const fleet = app; app = mine.app;
            const cfg = app.configFile, base = fs.readFileSync(cfg, 'utf8');
            const port = Number(new URL(app.baseURL).port), proxyPort = port + 20000;
            const setHosts = (hosts, overrides = {}) => {
                let t = base.replace(/^allowed_hosts\s*=.*$/m, `allowed_hosts = ${hosts == null ? "''" : `'${JSON.stringify(hosts)}'`}`);
                t = t.replace(/^base_url\s*=.*$/m, (m) => [m, ...Object.entries(overrides).map(([k, v]) => `base_url[${k}] = "${v}"`)].join('\n'));
                fs.writeFileSync(cfg, t);
            };
            fact('seed', {A, B, baseURL: app.baseURL, allowed: (base.match(/^allowed_hosts.*$/m) || [])[0], base_url: (base.match(/^base_url\s*=.*$/m) || [])[0]});
            const pressBlock = async (key, options, from, name = 'français') => step(key, () => withPage(options, async (page) => {
                const status = await go(page, from); const before = await publicRead(page), link = blockLink(page, name);
                if (!(await link.count())) return fact(key, {status, before: brief(before), origin: before.origin, noBlock: true});
                const href = await link.getAttribute('href'), way = await hopping(page, () => link.click()); await snap(page, key.replace(/[^a-z0-9]+/gi, '-'));
                fact(key, {status, from: before.origin + before.url, href, ...way, landed: {...brief(await publicRead(page)), origin: (await publicRead(page)).origin}});
            }));
            // A3 at a usual port: the browser's port 80 is led to the copy's port
            const usual = (host) => ({args: [`--host-resolver-rules=MAP ${host}:80 127.0.0.1:${port}`]});
            setHosts(['127.0.0.1']);
            await pressBlock('usual-port same name', usual('127.0.0.1'), `http://127.0.0.1${at(A, '/about')}`);
            setHosts(['site.test', '127.0.0.1']);
            await pressBlock('usual-port other name, hosts listed with the server name', usual('site.test'), `http://site.test${at(A, '/about')}`);
            setHosts(['site.test']);
            await pressBlock('usual-port other name, hosts listed', usual('site.test'), `http://site.test${at(A, '/about')}`);
            setHosts(null);
            await pressBlock('usual-port other name, hosts empty', usual('site.test'), `http://site.test${at(A, '/about')}`);
            fs.writeFileSync(cfg, base);
            await pressBlock('own-port several journals', {}, at(A, '/about'));

            // Settings 3: the site's "Sidebar"
            await step('site-sidebar', () => withPage({}, async (page) => {
                await signIn(page, 'admin'); const o = {};
                const openSetup = async () => { await page.goto('about:blank'); await go(page, at('index', '/admin/settings')); await page.locator('#appearance-button').first().click(); await page.locator('#appearance [role="tab"]:visible').filter({hasText: /^\s*Setup\s*$/}).first().click(); await sleep(900); };
                const boxes = () => page.locator('input[name="sidebar"]').evaluateAll((els) => els.map((e) => `${((e.closest('label') || e.parentElement).innerText || '').trim()}=${e.checked}`));
                await withPage({}, async (v) => { await go(v, at('index')); o.visitorBefore = {...brief(await publicRead(v)), sidebar: (await publicRead(v)).sidebar}; });
                await openSetup(); o.arrival = await boxes(); await snap(page, 'site-setup', true);
                await page.locator(`input[name="sidebar"][value="${BLOCK}"]`).check();
                const w = page.waitForResponse((x) => /\/api\/v1\/site/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null);
                await page.locator('form').filter({has: page.locator('input[name="sidebar"]')}).getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w; await sleep(900); o.save = r && r.status();
                await openSetup(); o.reloaded = await boxes();
                await withPage({}, async (v) => { for (const [k, u] of [['home', at('index')], ['login', at('index', '/login')], ['register', at('index', '/user/register')], ['home-fr', at('index', '', 'fr_CA')], ['one-language-journal', at(B, '/about', '')]]) { await go(v, u); await snap(v, `site-${k}`, k === 'home'); o[k] = brief(await publicRead(v)); } });
                fact('site-sidebar', o);
            }));
            await pressBlock('site-login several journals', {}, at('index', '/login'));
            await pressBlock('site-login usual port', usual('127.0.0.1'), `http://127.0.0.1${at('index', '/login')}`);

            // Settings 6, A21: an address of the journal's own, the web server's rewriting done by a small proxy
            const target = new URL(app.baseURL), root = path.resolve(app.root);
            const proxy = http.createServer((req, res) => {
                const host = (req.headers.host || '').replace(/:\d+$/, ''); let url = req.url;
                if (host === 'site.test') url = url.replace(new RegExp(`^/${A}(?=[/?]|$)`), '') || '/';
                const file = path.join(root, decodeURIComponent(url.split('?')[0]));
                const isFile = file !== `${root}/` && file.startsWith(root) && fs.existsSync(file) && fs.statSync(file).isFile();
                if (!isFile && !url.startsWith('/index.php')) url = `/index.php/${A}${url === '/' ? '' : url}`;
                const up = http.request({host: target.hostname, port: target.port, method: req.method, path: url, headers: req.headers}, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
                up.on('error', (e) => { res.writeHead(502); res.end(String(e)); }); req.pipe(up);
            });
            await new Promise((r) => proxy.listen(proxyPort, '127.0.0.1', r));
            const cases = {none: [null, `${app.baseURL}/index.php/${A}`], full: [`${app.baseURL}/index.php/${A}`, `${app.baseURL}/index.php/${A}`], host: [`http://pkjournal.test:${proxyPort}`, `http://pkjournal.test:${proxyPort}`], path: [`http://site.test:${proxyPort}/${A}`, `http://site.test:${proxyPort}/${A}`]};
            const ownAddress = async (label) => {
                for (const [name, [override, J]] of Object.entries(cases)) for (const [who, where] of [['mgr', '/en/management/settings/workflow'], ['rd', '/en/user/profile']]) await step(`A21 ${label} ${name} ${who}`, () => withPage({args: ['--host-resolver-rules=MAP site.test 127.0.0.1, MAP pkjournal.test 127.0.0.1']}, async (page) => {
                    setHosts(['127.0.0.1', `127.0.0.1:${port}`, 'site.test', `site.test:${proxyPort}`, 'pkjournal.test', `pkjournal.test:${proxyPort}`], override ? {[A]: override} : {});
                    await page.goto(`${J}/en/login`);
                    await page.locator('form#login input[name="username"]').fill(A + who); await page.locator('form#login input[name="password"]').evaluate((e) => e.removeAttribute('maxlength')); await page.locator('form#login input[name="password"]').fill(users.getPassword(A + who));
                    await hopping(page, () => page.locator('form#login button[type="submit"]').click());
                    await go(page, `${J}${where}`); await sleep(600); const before = {...(await ed(page)), full: page.url()};
                    const c = await chooseMenu(page, 'fr_CA'); await snap(page, `A21-${label}-${name}-${who}`, who === 'mgr' && name === 'host');
                    const after = {...(c.after || {}), full: page.url()};
                    await go(page, `${J}${where.replace('/en/', '/')}`);
                    fact(`A21 ${label} ${name} ${who}`, {override, before: {url: before.full, h1: before.h1}, menu: c.menu && c.menu.hrefs, hops: c.hops, missing: c.missing, after: {url: after.full, lang: after.lang, h1: after.h1, title: after.title}, reopened: {url: page.url(), lang: (await ed(page)).lang}});
                }));
                fs.writeFileSync(cfg, base);
            };
            await ownAddress('several');

            // A20, A19's third paragraph: Spanish on the site alone, remembered, then journals that do not offer it
            await step('spanish', () => withPage({}, async (page) => {
                const {SiteLanguagesList} = require('../../../pages/LanguagesPages.js');
                await signIn(page, 'admin'); const site = new SiteLanguagesList(page); await site.goto();
                const win = await site.openInstall(); await win.box('es').check(); const r = await win.save(); await site.reload();
                if (!(await site.enableBox('es').isChecked())) { await site.press('es', 'enable', {endpoint: /admin-language-grid\//}); await site.reload(); }
                await snap(page, 'spanish-installed', true); fact('spanish', {status: r.status(), enabled: await site.enableBox('es').isChecked()});
            }));
            const ownErrors = (from) => (fs.readFileSync(mine.logFile).subarray(from).toString('utf8').match(/Invalid\/unsupported locale "[^"]*"/g) || []);
            for (const [k, accept] of [['french-browser', 'fr-CA,fr;q=0.9'], ['english-browser', 'en-US,en;q=0.9']]) for (const [j, ctx] of [['two', A], ['one', B]]) await step(`A20 ${k} ${j}`, () => withPage({}, async (page) => {
                await page.context().setExtraHTTPHeaders({'Accept-Language': accept}); const o = [];
                for (const u of [at('index', '', 'es'), at(ctx, '', ''), at(ctx, '/about', ''), at(ctx, '/search', '')]) { const from = fs.statSync(mine.logFile).size; await go(page, u); await sleep(500); const r = brief(await publicRead(page)); o.push({asked: u, url: r.url, lang: r.lang, remembered: await cookieLanguage(page), errors: ownErrors(from)}); }
                await snap(page, `A20-${k}-${j}`); fact(`A20 ${k} ${j}`, o);
            }));
            await step('A20 control', () => withPage({}, async (page) => { await page.context().setExtraHTTPHeaders({'Accept-Language': 'fr-CA,fr;q=0.9'}); await go(page, at(A, '', '')); fact('A20 control', brief(await publicRead(page))); }));

            // the same site with one journal: every other one no longer "appears publicly" (enabled = 0, what its box stores)
            sql(app, `UPDATE ${app.contextTables.table} SET enabled = 0 WHERE path <> '${A}'`);
            await pressBlock('own-port one journal', {}, at(A, '/about'));
            await pressBlock('site-login one journal', {}, at('index', '/login'));
            await ownAddress('one');
            proxy.close(); await mine.close(); app = fleet; off = false; await take();
        },

        // ---------------------------------------------------------------------------------------------------- scripts
        scripts: async () => {
            const A = tag('u57vk3x'), us = [{username: `${A}mgr`, roles: ['manager']}];
            await app.api.createContext(two(A, {sidebar: [BLOCK], users: us}));
            const mine = await ownServer(app, {});
            await give(); off = true;
            const fleet = app; app = mine.app;
            fact('seed', {A, baseURL: app.baseURL});
            const {SiteLanguagesList, JournalLanguagesTab} = require('../../../pages/LanguagesPages.js');
            await step('install', () => withPage({}, async (page) => {
                await signIn(page, 'admin'); const site = new SiteLanguagesList(page); await site.goto();
                const win = await site.openInstall(); await win.box('uz').check(); await win.box('uz_Latn').check(); const r = await win.save(); await site.reload();
                const o = {status: r.status()}; for (const c of ['uz', 'uz_Latn']) { o[c] = await site.cellTexts(c); o[`${c} enabled`] = await site.enableBox(c).isChecked(); }
                await snap(page, 'site-list', true); fact('site-list', o);
            }));
            const read = (key) => step(key, async () => {
                const o = {};
                await withPage({}, async (v) => { for (const l of ['en', 'fr_CA', 'uz_Latn']) { o[`block ${l}`] = [await go(v, at(A, '/about', l)), brief(await publicRead(v))]; await snap(v, `${key}-block-${l}`, l === 'en'); } });
                await withPage({}, async (page) => { await signIn(page, `${A}mgr`); await go(page, at(A, '/management/settings/website')); await sleep(800); o.menu = await openMenu(page); await snap(page, `${key}-menu`, true); });
                fact(key, o);
            });
            const ticks = (key, list) => step(key, () => withPage({}, async (page) => {
                await signIn(page, `${A}mgr`); const tab = new JournalLanguagesTab(page, A, {locale: 'en'}); await tab.goto(); const o = {};
                for (const c of list) { const {alerts} = await tab.pressWebsite(c, 'uiLocale'); o[c] = {cells: await tab.website.cellTexts(c), alerts}; }
                await snap(page, key); fact(key, o);
            }));
            await ticks('tick-both', ['uz', 'uz_Latn']); await read('both');
            await ticks('untick-uz', ['uz']); await read('latin-alone');
            await mine.close(); app = fleet; off = false; await take();
        },
    };
    for (const p of PARTS) { part = p; F = {}; const t0 = Date.now(); await step('part', parts[p]); fact('seconds', Math.round((Date.now() - t0) / 1000)); }
    await give();
});
