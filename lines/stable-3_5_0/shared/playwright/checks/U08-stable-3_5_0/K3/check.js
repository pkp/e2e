// U08 "Navigation menus & site chrome" on stable-3_5_0, claim check chunk K3: the public chrome
// (Rules 15-26, register A2, A3, A7, A27, A29; to-drive notes v9, v10, v11, v16), on OJS, OMP and OPS.
// Entry script; it needs no other script. No assertions: every screen is saved with screen() as
// x-<part>-<name>-<run>-<app>.json, and what a part read is in x-<part>-facts-<run>-<app>.json.
// A step that fails is recorded under `errors` and the part goes on.
//
// Re-run, each part twice (PROBE_RUN=s1, then s2); the version's probe servers must be up. Every part
// makes its own scratch contexts and accounts (tag prefix u35k3) and reads no other part's file:
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U08-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=<part> \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U08-stable-3_5_0/K3/check.js
//
// PART (a comma-separated list; the default is all of them):
//   menus    v9: the current page's mark; "About" and the username pointed at, pressed, given Enter,
//            Escape, a press elsewhere, 1280 and 992 px wide; "Open Menu" at 375 px, English and French
//   roles    Rules 18, 19, A2, A27: the user menu per level with an unread task, wide and narrow, on the
//            journal's and the site's pages, "Dashboard" pressed at both widths; the same with French
//            ticked under "Forms"
//   admin    Rule 18a: "Administration" pressed from a bilingual and a one-language journal and the site
//   links    v10: "Items per page" set to 1, 2 and 25 on screen; every paged list and category page
//   denied   v11, Rules 26a-26c, A3: refused, missing and site-level addresses, signed in and out
//   rtl      v16, A29, Rule 17: "About" dragged to the top and "Search" placed in the menu, the page set
//            right to left before and after
//   viewer   Rules 15, 20, 21: a published item's files opened from its page (PDF, HTML, XML): is the
//            journal's header, footer and sidebar there?
//   more     A3: a manager's file download address opened by a Reader and signed out; A2: the Section
//            Editor's Profile page and its side menu; Rule 22: the first Tab presses; {OJS} the
//            Subscription Manager's user menu, "Dashboard", "Edit" and refusal (Rules 18, 19, 25, 26a)
//            a manager-level role made without the Settings pages: "Edit" and where it leads (Rule 25);
//            and the trail of an article in no issue, previewed by the Journal Manager (Rule 23)
//   notes    not in the default list: appends this chunk's lines to screen-notes.md; run it once, on one app
//   frame    Rules 15a, 20, 23: names, logos, footers, trails of categories. Gives the SITE a name for a
//            few seconds through the test API and takes it away again: not beside a check of the site's name
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag} = require('../../../probe');

const ALL = ['menus', 'roles', 'admin', 'links', 'denied', 'rtl', 'viewer', 'more', 'frame'];
const PARTS = (process.env.PART || ALL.join(',')).split(',').map((s) => s.trim()).filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const rel = (u) => (u || '').replace(/^https?:\/\/[^/]+/, '');
const WIDE = {width: 1280, height: 900};
const NARROW = {width: 375, height: 800};

// ---------------------------------------------------------------------------------------------
// Reading a public page

/** What a person sees of the frame: rendered texts (innerText), not the DOM's hidden ones. */
async function frame(page) {
    return page.evaluate(() => {
        const t = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null);
        const seen = (e) => {
            if (!e) return false;
            const r = e.getBoundingClientRect();
            const c = getComputedStyle(e);
            const clipped = /^rect\((0|1)px,? (0|1)px,? (0|1)px,? (0|1)px\)$/.test(c.clip);
            return r.width > 1 && r.height > 1 && r.right > 0 && r.bottom > 0 && c.visibility !== 'hidden' && c.display !== 'none' && c.opacity !== '0' && !clipped;
        };
        const menu = (id) => {
            const ul = document.getElementById(id);
            if (!ul) return null;
            return [...ul.children].map((li) => {
                const a = li.querySelector(':scope > a');
                const sub = li.querySelector(':scope > ul');
                return {text: a.innerText.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href'), seen: seen(a),
                    listSeen: sub ? seen(sub) : null,
                    list: sub ? [...sub.querySelectorAll('a')].map((x) => ({text: x.innerText.replace(/\s+/g, ' ').trim(), dom: t(x), href: x.getAttribute('href')})) : null};
            });
        };
        const nameA = document.querySelector('.pkp_site_name a');
        const img = nameA && nameA.querySelector('img');
        const crumbs = document.querySelector('.cmp_breadcrumbs');
        const pag = document.querySelector('.cmp_pagination');
        const main = document.querySelector('.pkp_structure_main');
        const search = document.querySelector('.pkp_navigation_search_wrapper a');
        const toggle = document.querySelector('.pkp_site_nav_toggle');
        const brand = document.querySelector('.pkp_brand_footer a');
        const side = document.querySelector('.pkp_structure_sidebar');
        return {
            lang: document.documentElement.lang, title: document.title,
            header: !!document.querySelector('header.pkp_structure_head'),
            name: nameA ? {text: t(nameA), href: nameA.getAttribute('href').trim(), img: img ? {alt: img.getAttribute('alt'), src: img.getAttribute('src').split('/').slice(-3).join('/')} : null} : null,
            toggle: toggle ? {text: t(toggle), seen: seen(toggle)} : null,
            primary: menu('navigationPrimary'), user: menu('navigationUser'),
            search: search ? {text: t(search), seen: seen(search)} : null,
            skip: [...document.querySelectorAll('.cmp_skip_to_content a')].map(t),
            crumbs: crumbs ? [...crumbs.querySelectorAll('li')].map((li) => `${t(li.querySelector('a, [aria-current]')) || ''}${li.querySelector('a') ? ` -> ${li.querySelector('a').getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}` : ''}`) : null,
            crumbsText: t(crumbs),
            h1: main ? [...main.querySelectorAll('h1')].map(t) : [...document.querySelectorAll('h1')].map(t),
            main: main ? main.innerText.replace(/\s+/g, ' ').trim().slice(0, 500) : document.body.innerText.replace(/\s+/g, ' ').trim().slice(0, 300),
            links: main ? [...main.querySelectorAll('a[href]')].slice(0, 25).map((a) => `${t(a)} -> ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`) : [],
            pagination: pag ? flatText(pag) : null,
            footerText: t(document.querySelector('.pkp_footer_content')),
            brand: brand ? {href: brand.getAttribute('href').replace(/^https?:\/\/[^/]+/, ''), alt: brand.querySelector('img') && brand.querySelector('img').alt} : null,
            sidebar: side ? [...side.querySelectorAll('.pkp_block')].map(t) : null,
        };
        function flatText(e) { return e.innerText.replace(/\s+/g, ' ').trim(); }
    });
}

/** What a screen reader is given for one element: role, name, popup, expanded. */
async function spoken(page, locator) {
    const h = await locator.elementHandle();
    const cdp = await page.context().newCDPSession(page);
    try {
        await page.evaluate((e) => e.setAttribute('data-k3-ax', '1'), h);
        const {root} = await cdp.send('DOM.getDocument', {});
        const {nodeId} = await cdp.send('DOM.querySelector', {nodeId: root.nodeId, selector: '[data-k3-ax]'});
        const {nodes} = await cdp.send('Accessibility.getPartialAXTree', {nodeId, fetchRelatives: false});
        const n = nodes[0] || {};
        const p = Object.fromEntries((n.properties || []).map((x) => [x.name, x.value.value]));
        return {role: n.role && n.role.value, name: n.name && n.name.value, hasPopup: p.hasPopup, expanded: p.expanded};
    } finally {
        await page.evaluate((e) => e.removeAttribute('data-k3-ax'), h).catch(() => {});
        await cdp.detach().catch(() => {});
    }
}

forEachApp(async (app) => {
    const ojs = app.name === 'ojs';
    const omp = app.name === 'omp';
    const ops = app.name === 'ops';
    const at = (ctx, p = '') => app.url(`/index.php/${ctx}${p}`);
    const SITE = '/index.php/index';
    const list = ojs ? '/issue/archive' : omp ? '/catalog' : '/preprints';
    const levels = ops
        ? [['manager', 'manager'], ['sectionEditor', 'sectionEditor'], ['assistant', 'editorialBoardMember'], ['author', 'author'], ['reader', 'reader']]
        : [['manager', 'manager'], ['editor', 'editor'], ['productionEditor', 'productionEditor'], ['sectionEditor', 'sectionEditor'],
            ...(ojs ? [['guestEditor', 'guestEditor']] : []), ['copyeditor', 'copyeditor'], ['funding', 'funding'], ['reviewer', 'externalReviewer'], ['author', 'author'], ['reader', 'reader']];
    const people = (t) => levels.map(([lvl, role]) => ({username: `${t}${lvl.toLowerCase().slice(0, 7)}`, roles: [role], givenName: lvl, familyName: 'K3'}));
    const who = (t, lvl) => `${t}${lvl.toLowerCase().slice(0, 7)}`;

    const parts = {};

    // ── menus (v9; Rules 15b, 15c, 16; A7) ──────────────────────────────────────────────────
    parts.menus = async ({page, snap, step}) => {
        const t = tag('u35k3m');
        const c = await app.api.createContext({tag: t, context: {name: `K3 menus ${t}`, acronym: 'K3M', supportedLocales: ['en', 'fr_CA']}, users: people(t)});
        const forms = await app.api.createContext({tag: `${t}f`, context: {name: `K3 menus forms ${t}`, acronym: 'K3F', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, users: [{username: `${t}fm`, roles: ['manager']}]});
        const home = at(c.path, '/en/index');
        const about = page.locator('#navigationPrimary > li').filter({has: page.locator(':scope > ul')}).first();
        const user = page.locator('#navigationUser > li').filter({has: page.locator(':scope > ul')}).first();
        const read = async (li) => {
            const a = li.locator(':scope > a');
            return {listSeen: await li.locator(':scope > ul').evaluate((u) => { const r = u.getBoundingClientRect(); const s = getComputedStyle(u); return r.width > 1 && r.height > 1 && r.right > 0 && s.visibility !== 'hidden' && s.display !== 'none' && s.opacity !== '0'; }),
                expanded: await a.getAttribute('aria-expanded'), url: rel(page.url())};
        };
        const away = async () => { await page.mouse.move(640, 880); await sleep(500); };
        const fresh = async (url = home) => { await page.goto(url); await idle(page); await page.mouse.move(640, 880); await sleep(300); };
        for (const [lvl, u] of [['signedout', null], ['manager', who(t, 'manager')]]) {
            if (u) await signIn(page, u, {contextPath: c.path}); else await signOut(page).catch(() => {});
            await page.setViewportSize(WIDE);
            await step(`${lvl}-current-mark`, async () => {
                const style = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#navigationPrimary a, #navigationUser a')].map((a) => {
                    const s = getComputedStyle(a);
                    return [a.textContent.replace(/\s+/g, ' ').trim(), [a.getAttribute('aria-current'), a.className, a.parentElement.className, s.color, s.backgroundColor, s.fontWeight, s.textDecorationLine, s.borderBottom, s.boxShadow].join('|')];
                })));
                await fresh();
                const base = await style();
                const out = {links: Object.keys(base), ariaCurrentOnHome: Object.values(base).filter((v) => !v.startsWith('|')).length};
                for (const [k, p] of [['about', '/en/about'], ['list', `/en${list}`], ['submissions', '/en/about/submissions'], [u ? 'profile' : 'login', u ? '/en/user/profile' : '/en/login']]) {
                    await fresh(at(c.path, p));
                    await snap(page, `${lvl}-on-${k}`);
                    const now = await style();
                    out[k] = {menuThere: Object.keys(now).length, marked: Object.entries(now).filter(([n, v]) => base[n] !== undefined && base[n] !== v).map(([n, v]) => `${n}: ${base[n]} => ${v}`), aria: await page.locator('header [aria-current]').count()};
                }
                return out;
            });
            for (const [name, li] of [['about', about], ...(u ? [['username', user]] : [])]) {
                await step(`${lvl}-${name}-wide`, async () => {
                    const a = li.locator(':scope > a');
                    const out = {};
                    await fresh();
                    await loc(page, `header: the "${name}" item with a list`, a);
                    out.closed = {...(await read(li)), spoken: await spoken(page, a), href: await a.getAttribute('href')};
                    await a.hover(); await sleep(500);
                    out.pointed = {...(await read(li)), spoken: await spoken(page, a)};
                    await snap(page, `${lvl}-${name}-pointed`);
                    await shot(page, `x-menus-${lvl}-${name}-pointed`, {viewport: true});
                    await li.locator(':scope > ul a').first().hover(); await sleep(400);
                    out.pointerOnList = await read(li);
                    await away(); out.pointerLeft = await read(li);
                    await fresh();
                    await a.focus(); await sleep(400);
                    out.focused = await read(li);
                    await page.keyboard.press('Tab'); await sleep(200);
                    out.tabFromClosed = await page.evaluate(() => document.activeElement.textContent.replace(/\s+/g, ' ').trim().slice(0, 60));
                    await fresh();
                    await a.click(); await sleep(400);
                    out.pressed = {...(await read(li)), spoken: await spoken(page, a)};
                    await away(); out.pressedPointerLeft = await read(li);
                    await sleep(4000); out.pressedLater = await read(li);
                    await a.click(); await sleep(400);
                    out.pressedAgainPointerOn = await read(li);
                    await away(); out.pressedAgain = await read(li);
                    await a.click(); await sleep(400); await page.keyboard.press('Escape'); await sleep(400);
                    out.escapePointerOn = await read(li); await away();
                    await a.click(); await away(); out.opened2 = await read(li);
                    await page.mouse.click(640, 860); await sleep(400);
                    out.pressedElsewhere = await read(li);
                    await a.click(); await away(); out.opened3 = await read(li);
                    await page.keyboard.press('Escape'); await sleep(400);
                    out.escape = await read(li);
                    await fresh();
                    await a.focus(); await page.keyboard.press('Enter'); await sleep(400);
                    out.enter = {...(await read(li)), spoken: await spoken(page, a)};
                    await snap(page, `${lvl}-${name}-enter`);
                    await page.keyboard.press('Tab'); await sleep(200);
                    out.enterThenTab = await page.evaluate(() => document.activeElement.textContent.replace(/\s+/g, ' ').trim().slice(0, 60));
                    const n = await li.locator(':scope > ul a').count();
                    for (let i = 0; i < n; i++) await page.keyboard.press('Tab');
                    await sleep(400);
                    out.tabbedPastTheList = {...(await read(li)), focus: await page.evaluate(() => document.activeElement.textContent.replace(/\s+/g, ' ').trim().slice(0, 60))};
                    await fresh();
                    await a.focus(); await page.keyboard.press('Enter'); await sleep(300); await page.keyboard.press('Escape'); await sleep(400);
                    out.enterEscape = await read(li);
                    await page.keyboard.press('Enter'); await sleep(300); await page.keyboard.press('Enter'); await sleep(400);
                    out.enterEnter = await read(li);
                    return out;
                });
            }
            await step(`${lvl}-992`, async () => {
                const out = {};
                for (const w of [991, 992, 993]) {
                    await page.setViewportSize({width: w, height: 900});
                    await fresh();
                    const f = await frame(page);
                    out[w] = {openMenuSeen: f.toggle.seen, primary: f.primary.map((i) => `${i.text}:${i.seen}:${i.listSeen}`), spoken: await spoken(page, about.locator(':scope > a')).catch((e) => String(e).slice(0, 80))};
                    if (w === 992) { await about.locator(':scope > a').hover(); await sleep(400); out['992-pointed'] = await read(about); await about.locator(':scope > a').click(); await away(); out['992-pressed'] = await read(about); await shot(page, `x-menus-${lvl}-992`, {viewport: true}); }
                }
                return out;
            });
            await page.setViewportSize(NARROW);
            await step(`${lvl}-narrow`, async () => {
                await fresh();
                const btn = page.locator('.pkp_site_nav_toggle');
                await loc(page, 'narrow header: "Open Menu"', page.getByRole('button', {name: 'Open Menu'}));
                const brief = (f) => ({toggle: f.toggle, primary: f.primary.map((i) => `${i.text}:${i.seen}:list=${i.listSeen}`), user: f.user.map((i) => `${i.text}:${i.seen}:list=${i.listSeen}`), search: f.search && f.search.seen});
                const out = {folded: brief(await frame(page)), spokenButton: await spoken(page, btn)};
                await btn.click(); await sleep(500);
                out.open = brief(await frame(page));
                await snap(page, `${lvl}-narrow-open`);
                await shot(page, `x-menus-${lvl}-narrow-open`);
                for (const [name, li] of [['about', about], ...(u ? [['username', user]] : [])]) {
                    const a = li.locator(':scope > a');
                    const before = {url: rel(page.url()), h: await page.title(), spoken: await spoken(page, a)};
                    await a.click(); await sleep(700); await idle(page);
                    out[`${name}Pressed`] = {before, url: rel(page.url()), title: await page.title(), ...(await read(li)), menuStillOpen: (await frame(page)).primary.map((i) => i.seen)};
                }
                await btn.click(); await sleep(500);
                out.foldedAgain = brief(await frame(page));
                return out;
            });
            await step(`${lvl}-narrow-fr`, async () => {
                const out = {};
                for (const [k, url] of [['journal', at(c.path, '/fr_CA/index')], ['seededJournal', at(app.contextPath, '/fr_CA/index')], ['frenchUnderForms', at(forms.path, '/fr_CA/index')], ['site', app.url(`${SITE}/fr_CA/index`)], ['siteEn', app.url(`${SITE}/en/index`)]]) {
                    await fresh(url);
                    await snap(page, `${lvl}-narrow-fr-${k}`);
                    const f = await frame(page);
                    out[k] = {lang: f.lang, button: await spoken(page, page.locator('.pkp_site_nav_toggle')), skip: f.skip, search: f.search && f.search.text};
                    await page.locator('.pkp_site_nav_toggle').click(); await sleep(500);
                    const g = await frame(page);
                    out[k].open = [...(g.primary || []), ...(g.user || [])].map((i) => `${i.text}:${i.seen}`);
                }
                return out;
            });
            await page.setViewportSize(WIDE);
        }
    };

    // ── roles (Rules 18, 19a-19c; A2, A27) ──────────────────────────────────────────────────
    parts.roles = async ({page, snap, step}) => {
        for (const forms of ['one', 'two']) {
            const t = tag(`u35k3r${forms[0]}`);
            const c = await app.api.createContext({tag: t, context: {name: `K3 roles ${t}`, acronym: 'K3R', ...(forms === 'two' ? {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']} : {})}, users: people(t)});
            // an unread task for everyone who can be on a discussion: "Discussion added."
            const on = levels.map(([l]) => l).filter((l) => !['reader', 'reviewer', 'author', 'manager'].includes(l));
            const role = Object.fromEntries(levels);
            await step(`${forms}-seed-discussion`, async () => {
                const parts2 = on.filter((l) => !(ops && l === 'assistant')).map((l) => ({username: who(t, l), role: role[l]}));
                const r = await app.api.createSubmission({tag: `${t}s`, context: c.path, submitter: who(t, 'author'), title: `K3 roles item ${t}`, participants: parts2});
                return {id: r.submissionId, participants: parts2.length};
            });
            await step(`${forms}-seed-tasks`, async () => {
                const inIt = ['author', ...on.filter((l) => ['sectionEditor', 'guestEditor', 'editor', 'funding'].includes(l))];
                const r = await app.api.createSubmission({tag: `${t}d`, context: c.path, submitter: who(t, 'author'), title: `K3 discussed ${t}`,
                    participants: inIt.filter((l) => l !== 'author').map((l) => ({username: who(t, l), role: role[l]})),
                    tasks: [{title: 'K3 talk', creator: who(t, 'manager'), participants: inIt.map((l) => who(t, l))}]});
                return {id: r.submissionId, inIt};
            });
            const run = forms === 'one' ? [['admin', 'admin'], ...levels.map(([l]) => [l, who(t, l)])] : [['manager', who(t, 'manager')], ['sectionEditor', who(t, 'sectionEditor')], ...(ojs ? [['guestEditor', who(t, 'guestEditor')]] : []), ['author', who(t, 'author')], ...(ops ? [] : [['reviewer', who(t, 'reviewer')], ['copyeditor', who(t, 'copyeditor')]])];
            for (const [lvl, u] of run) {
                await step(`${forms}-${lvl}`, async () => {
                    await page.setViewportSize(WIDE);
                    await signIn(page, u, {contextPath: c.path}); await idle(page);
                    const out = {landed: rel(page.url())};
                    out.tasksInEditorialHeader = flat(await page.locator('header').first().innerText().catch(() => ''), 160);
                    if (!/dashboard/.test(page.url())) { await page.goto(at(c.path, '/user/profile')); await idle(page); out.tasksInEditorialHeader = flat(await page.locator('header').first().innerText().catch(() => ''), 160); }
                    const item = page.locator('#navigationUser > li').filter({has: page.locator(':scope > ul')}).first();
                    for (const [where, url] of [['journal', at(c.path, '')], ...(forms === 'one' ? [['site', app.url(`${SITE}/index`)]] : [])]) {
                        for (const [w, size] of [['wide', WIDE], ['narrow', NARROW]]) {
                            await page.setViewportSize(size);
                            await page.goto(url); await idle(page); await sleep(200);
                            if (w === 'wide') { await item.locator(':scope > a').hover(); await sleep(400); } else { await page.locator('.pkp_site_nav_toggle').click(); await sleep(400); }
                            await snap(page, `${forms}-${lvl}-${where}-${w}`);
                            const f = await frame(page);
                            const m = (f.user || []).find((i) => i.list) || {};
                            const r = {name: m.text, listSeen: m.listSeen, list: (m.list || []).map((x) => x.text), dom: ((m.list || [])[0] || {}).dom};
                            const d = item.locator(':scope > ul a').first();
                            r.pressed = flat(await d.innerText());
                            await d.click(); await idle(page);
                            r.to = {url: rel(page.url()), title: await page.title()};
                            if (w === 'wide') await snap(page, `${forms}-${lvl}-${where}-dashboard`);
                            out[`${where}-${w}`] = r;
                        }
                    }
                    return out;
                });
            }
            await page.setViewportSize(WIDE);
        }
    };

    // ── admin (Rule 18a) ────────────────────────────────────────────────────────────────────
    parts.admin = async ({page, snap, step}) => {
        const t = tag('u35k3a');
        const one = await app.api.createContext({tag: `${t}o`, context: {name: `K3 one language ${t}`, acronym: 'K3O'}, users: [{username: `${t}m`, roles: ['manager']}]});
        const two = await app.api.createContext({tag: `${t}t`, context: {name: `K3 two languages ${t}`, acronym: 'K3T', supportedLocales: ['en', 'fr_CA']}, users: [{username: `${t}n`, roles: ['manager']}]});
        await signIn(page, 'admin', {contextPath: one.path});
        const press = async (name) => {
            const li = page.locator('#navigationUser > li').filter({has: page.locator(':scope > ul')}).first();
            await li.hover(); await sleep(300);
            const a = li.locator('ul a[href*="/admin"]').first();
            const from = {url: rel(page.url()), lang: await page.locator('html').getAttribute('lang'), text: flat(await a.innerText()), href: rel(await a.getAttribute('href'))};
            await a.click(); await idle(page);
            await snap(page, name);
            return {from, url: rel(page.url()), lang: await page.locator('html').getAttribute('lang'), title: await page.title(), h1: (await page.locator('h1').allInnerTexts()).map((x) => flat(x))};
        };
        const go = async (u) => { await page.goto(u); await idle(page); };
        await step('two-en', async () => { await go(at(two.path, '/en/index')); return press('two-en'); });
        await step('two-fr', async () => { await go(at(two.path, '/fr_CA/index')); return press('two-fr'); });
        await step('site-fr', async () => { await go(app.url(`${SITE}/fr_CA/index`)); return press('site-fr'); });
        await step('one-after-site-french', async () => { await go(app.url(`${SITE}/fr_CA/index`)); await go(at(one.path, '')); return press('one-after-french'); });
        await step('site-en', async () => { await go(app.url(`${SITE}/en/index`)); return press('site-en'); });
        await step('one-after-site-english', async () => { await go(app.url(`${SITE}/en/index`)); await go(at(one.path, '')); return press('one-after-english'); });
        await step('one-after-journal-french', async () => { await go(at(two.path, '/fr_CA/index')); await go(at(one.path, '')); return press('one-after-journal-french'); });
        await step('manager-has-none', async () => { await signIn(page, `${t}m`, {contextPath: one.path}); await go(at(one.path, '')); return (await frame(page)).user; });
    };

    // ── links (v10; Rule 24) ────────────────────────────────────────────────────────────────
    parts.links = async ({page, snap, step}) => {
        const t = tag('u35k3l');
        const c = await app.api.createContext({tag: t, context: {name: `K3 links ${t}`, acronym: 'K3L'}, users: people(t),
            categories: [{path: 'k3cat', title: 'K3 category', children: [{path: 'k3sub', title: 'K3 subcategory'}]}],
            ...(omp ? {series: [{path: 'k3series', title: 'K3 series'}]} : {}),
            ...(ops ? {sections: [{abbrev: 'K3S', path: 'k3sec', title: 'K3 section'}]} : {}),
            ...(ojs ? {issues: [1, 2, 3].map((n) => ({volume: 7, number: String(n), year: 2020, published: true}))} : {})});
        for (let i = 1; i <= 3; i++) {
            await app.api.createSubmission({tag: `${t}i${i}`, context: c.path, submitter: who(t, 'author'), title: `K3 item ${i} ${t}`, published: true, categories: ['k3sub', 'k3cat'], ...(ojs ? {issue: {volume: 7, number: '1', year: 2020}} : {}), ...(omp ? {series: 'k3series'} : {})});
        }
        const cat = ops ? '/preprints/category' : '/catalog/category';
        const lists = [...(ojs ? [['archive', '/issue/archive']] : []), ...(omp ? [['catalog', '/catalog'], ['series', '/catalog/series/k3series']] : []), ...(ops ? [['preprints', '/preprints'], ['section', '/preprints/section/k3sec']] : []),
            ['category', `${cat}/k3cat`], ['subcategory', `${cat}/k3sub`], ['home', '']];
        const setItems = async (n) => {
            await signIn(page, who(t, 'manager'), {contextPath: c.path});
            await page.goto(at(c.path, '/management/settings/website')); await idle(page);
            await page.locator('#setup-button').first().click(); await idle(page);
            await page.locator('#lists-button').first().click(); await idle(page); await sleep(400);
            const box = page.locator('input[name="itemsPerPage"]').first();
            const was = await box.inputValue();
            await box.fill(String(n));
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts\//.test(r.url()) && r.request().method() !== 'GET', {timeout: 20000});
            await page.locator('form').filter({has: box}).getByRole('button', {name: 'Save', exact: true}).click();
            const s = (await w).status();
            const saved = await page.locator('[role="status"]:has-text("Saved")').first().waitFor({timeout: 8000}).then(() => true, () => false);
            await snap(page, `lists-tab-${n}`);
            await signOut(page);
            return {was, status: s, saved};
        };
        const walk = async (k, p, label) => {
            const out = [];
            await page.goto(at(c.path, p)); await idle(page);
            for (let i = 0; i < 5; i++) {
                await snap(page, `${label}-${k}-p${i + 1}`);
                const f = await frame(page);
                out.push(`${rel(page.url())} | ${f.pagination} | h1 ${f.h1.join('/')} | ${f.crumbsText}`);
                const next = page.locator('.cmp_pagination a.next');
                if (!(await next.count())) break;
                await next.click(); await idle(page);
            }
            const back = [];
            for (let i = 0; i < 5; i++) {
                const prev = page.locator('.cmp_pagination a.prev');
                if (!(await prev.count())) break;
                await prev.click(); await idle(page);
                back.push(`${rel(page.url())} | ${(await frame(page)).pagination}`);
            }
            return {forward: out, back};
        };
        await signOut(page).catch(() => {});
        await step('default-25', async () => { const o = {}; for (const [k, p] of lists) o[k] = await walk(k, p, 'at25'); return o; });
        await step('set-1', () => setItems(1));
        for (const [k, p] of lists) await step(`at1-${k}`, () => walk(k, p, 'at1'));
        await step('set-2', () => setItems(2));
        for (const [k, p] of lists) await step(`at2-${k}`, () => walk(k, p, 'at2'));
        await step('set-25', () => setItems(25));
        await step('back-at-25', async () => { const o = {}; for (const [k, p] of lists) o[k] = await walk(k, p, 'back25'); return o; });
    };

    // ── denied (v11; Rules 26a-26c; A3) ─────────────────────────────────────────────────────
    parts.denied = async ({page, snap, step}) => {
        const t = tag('u35k3d');
        const c = await app.api.createContext({tag: t, context: {name: `K3 denied ${t}`, acronym: 'K3D', supportedLocales: ['en', 'fr_CA']}, users: people(t), pageFooter: 'K3 footer words',
            plugins: {developedbyblockplugin: {enabled: true}}, sidebar: ['developedbyblockplugin'], ...(ops ? {} : {roles: {productionEditor: {permitSettings: false}}})});
        const visit = async (url, name) => {
            const r = await page.goto(url).catch((e) => ({status: () => `failed: ${String(e.message).split('\n')[0]}`}));
            await idle(page).catch(() => {});
            await snap(page, name);
            const f = await frame(page);
            return {status: r.status(), url: rel(page.url()), title: f.title, header: f.header, name: f.name && (f.name.text || f.name.img), h1: f.h1, crumbs: f.crumbsText, main: flat(f.main, 260), links: f.links, sidebar: f.sidebar && f.sidebar.map((x) => x.slice(0, 60)), footer: f.footerText, brand: !!f.brand};
        };
        await step('control-home', () => visit(at(c.path, ''), 'control-home'));
        for (const [lvl] of [['author'], ['reader'], ['sectionEditor'], [ops ? 'assistant' : 'copyeditor'], ...(ops ? [] : [['reviewer'], ['productionEditor']]), ...(ojs ? [['guestEditor']] : [])]) {
            await step(`refused-${lvl}`, async () => {
                await signIn(page, who(t, lvl), {contextPath: c.path});
                return {settings: await visit(at(c.path, '/management/settings/context'), `refused-${lvl}-settings`), admin: await visit(app.url(`${SITE}/admin`), `refused-${lvl}-admin`)};
            });
        }
        await step('refused-pk-author', async () => {
            await signIn(page, 'author.alex', {contextPath: app.contextPath});
            return visit(at(app.contextPath, '/management/settings/context'), 'refused-pk-author');
        });
        const missing = [['page', '/nosuchpageu08'], ['aboutop', '/about/nosuchop'], ['announcement', '/announcement/view/999999'], ['announcements', '/announcement'],
            ...(ojs ? [['article', '/article/view/999999'], ['issue', '/issue/view/999999'], ['category', '/catalog/category/nosuchu08']] : []),
            ...(omp ? [['book', '/catalog/book/999999'], ['series', '/catalog/series/nosuchu08'], ['category', '/catalog/category/nosuchu08']] : []),
            ...(ops ? [['preprint', '/preprint/view/999999'], ['category', '/preprints/category/nosuchu08'], ['section', '/preprints/section/nosuchu08']] : [])];
        for (const [lvl, u] of [['signedout', null], ['reader', who(t, 'reader')], ['author', who(t, 'author')], ['manager', who(t, 'manager')], ['admin', 'admin']]) {
            await step(`missing-${lvl}`, async () => {
                if (u) await signIn(page, u, {contextPath: c.path}); else await signOut(page).catch(() => {});
                const o = {};
                for (const [k, p] of missing) o[k] = await visit(at(c.path, `/en${p}`), `missing-${lvl}-${k}`);
                return o;
            });
        }
        for (const [lvl, u] of [['signedout', null], ['admin', 'admin'], ['manager', who(t, 'manager')], ['reader', who(t, 'reader')]]) {
            await step(`sitelevel-${lvl}`, async () => {
                if (u) await signIn(page, u, {contextPath: c.path}); else await signOut(page).catch(() => {});
                const o = {};
                for (const p of ['context', 'website', 'institutions']) for (const l of ['', '/en']) o[`${p}${l}`] = await visit(app.url(`${SITE}${l}/management/settings/${p}`), `sitelevel-${lvl}-${p}${l ? '-en' : ''}`);
                return o;
            });
        }
        await step('sitelevel-sign-in-there', async () => {
            await signOut(page).catch(() => {});
            await page.goto(app.url(`${SITE}/en/management/settings/website`)); await idle(page);
            const f = page.locator('form#login');
            await f.locator('input[name="username"]').fill('admin');
            await f.locator('input[name="password"]').fill('admin');
            await f.locator('button[type="submit"]').click(); await page.waitForLoadState('load'); await idle(page);
            await snap(page, 'sitelevel-signed-in-there');
            const g = await frame(page);
            return {url: rel(page.url()), h1: g.h1, main: g.main, name: g.name};
        });
        await step('control-own-address', async () => {
            await signIn(page, 'admin', {contextPath: c.path});
            const o = {};
            for (const p of ['context', 'website', 'institutions']) { await page.goto(at(c.path, `/en/management/settings/${p}`)); await idle(page); await snap(page, `control-own-${p}`); o[p] = {url: rel(page.url()), title: await page.title(), h1: (await page.locator('h1').allInnerTexts()).map((x) => flat(x))}; }
            return o;
        });
    };

    // ── rtl (v16; A29; Rule 17's second "Search") ───────────────────────────────────────────
    parts.rtl = async ({page, snap, step}) => {
        const t = tag('u35k3x');
        const c = await app.api.createContext({tag: t, context: {name: `K3 rtl ${t}`, acronym: 'K3X'}, users: people(t)});
        const about = page.locator('#navigationPrimary > li').filter({has: page.locator(':scope > ul')}).first();
        const measure = () => about.evaluate((li) => {
            const box = (e) => { const r = e.getBoundingClientRect(); return {left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), width: Math.round(r.width)}; };
            const ul = li.querySelector(':scope > ul');
            const text = (a) => { const g = document.createRange(); g.selectNodeContents(a); const r = [...g.getClientRects()].filter((x) => x.width > 1); return r.length ? {left: Math.round(Math.min(...r.map((x) => x.left))), right: Math.round(Math.max(...r.map((x) => x.right)))} : null; };
            const de = document.documentElement;
            return {window: innerWidth, item: box(li.querySelector(':scope > a')), list: box(ul), pastRight: Math.round(ul.getBoundingClientRect().right - innerWidth), entries: [...ul.querySelectorAll('a')].map((a) => ({t: a.textContent.trim(), ...text(a)})),
                order: [...li.parentElement.children].map((x) => x.querySelector('a').textContent.trim()), canScroll: de.scrollWidth > de.clientWidth, name: document.querySelector('.pkp_site_name') && box(document.querySelector('.pkp_site_name'))};
        });
        const drive = async (label) => {
            const out = {};
            for (const dir of ['ltr', 'rtl']) {
                for (const how of ['pointed', 'pressed', 'enter']) {
                    await page.goto(at(c.path, '')); await idle(page);
                    if (dir === 'rtl') await page.evaluate(() => { document.documentElement.dir = 'rtl'; document.body.dir = 'rtl'; });
                    await sleep(200);
                    const a = about.locator(':scope > a');
                    if (how === 'pointed') await a.hover();
                    else if (how === 'pressed') { await a.click(); await page.mouse.move(640, 880); } else { await page.mouse.move(640, 880); await a.focus(); await page.keyboard.press('Enter'); }
                    await sleep(500);
                    out[`${dir}-${how}`] = await measure();
                    await snap(page, `${label}-${dir}-${how}`);
                    await shot(page, `x-rtl-${label}-${dir}-${how}`, {viewport: true});
                }
            }
            return out;
        };
        await signOut(page).catch(() => {});
        await step('installed-order', () => drive('installed'));
        await step('drag', async () => {
            await signIn(page, who(t, 'manager'), {contextPath: c.path});
            await page.goto(at(c.path, '/management/settings/website#setup/navigationMenus')); await idle(page); await sleep(600);
            await page.getByRole('link', {name: 'Primary Navigation Menu', exact: true}).first().click();
            await page.setViewportSize({width: 1280, height: 1500}); // the whole window on screen: a drag that scrolls takes another item
            const form = page.locator('#navigationMenuForm');
            await form.locator('#pkpNavAssigned > li').first().waitFor({timeout: 20000}); await idle(page); await sleep(800);
            const titles = (id) => form.locator(`#${id} > li`).evaluateAll((els) => els.map((li) => li.querySelector('.item_title').textContent.trim() + (li.querySelector('ul li') ? `[${[...li.querySelectorAll('ul li .item_title')].map((x) => x.textContent.trim()).join(',')}]` : '')));
            const drag = async (from, title) => {
                const src = form.locator(`#${from} > li > .item`).filter({has: page.locator('.item_title', {hasText: new RegExp(`^\\s*${title}\\s*$`)})}).first();
                await src.scrollIntoViewIfNeeded(); await sleep(400);
                const s = await src.boundingBox();
                await page.mouse.move(s.x + 60, s.y + s.height / 2); await page.mouse.down();
                await page.mouse.move(s.x + 64, s.y + s.height / 2 - 8, {steps: 6});
                const d = await form.locator('#pkpNavAssigned > li').first().boundingBox();
                await page.mouse.move(d.x + 64, d.y + 6, {steps: 25}); await sleep(200);
                await page.mouse.move(d.x + 64, d.y + 2, {steps: 6}); await sleep(300);
                await page.mouse.up(); await sleep(600);
            };
            const before = {assigned: await titles('pkpNavAssigned'), unassigned: await titles('pkpNavUnassigned')};
            await drag('pkpNavUnassigned', 'Search');
            const mid = await titles('pkpNavAssigned');
            await drag('pkpNavAssigned', 'About');
            const after = await titles('pkpNavAssigned');
            await snap(page, 'menu-window');
            await shot(page, 'x-rtl-menu-window', {viewport: true});
            const w = page.waitForResponse((r) => /update-navigation-menu/i.test(r.url()), {timeout: 20000}).catch(() => null);
            await form.getByRole('button', {name: 'Save', exact: true}).click();
            const r = await w; await idle(page); await sleep(800);
            await snap(page, 'menu-saved');
            await page.setViewportSize(WIDE);
            await signOut(page);
            return {before, mid, after, status: r && r.status()};
        });
        await step('about-on-top', () => drive('top'));
        await step('search-item', async () => {
            const o = {};
            for (const [k, p] of [['home', ''], ['about', '/about'], ['search', '/search']]) {
                await page.goto(at(c.path, p)); await idle(page); await snap(page, `search-item-${k}`);
                const f = await frame(page);
                o[k] = {menu: f.primary.map((i) => `${i.text} -> ${rel(i.href)}`), header: f.search};
            }
            await page.goto(at(c.path, '/about')); await idle(page);
            await page.locator('#navigationPrimary > li > a').filter({hasText: 'Search'}).first().click(); await idle(page);
            o.pressedMenuItem = rel(page.url());
            await page.goto(at(c.path, '/about')); await idle(page);
            await page.locator('.pkp_navigation_search_wrapper a').click(); await idle(page);
            o.pressedHeaderLink = rel(page.url());
            return o;
        });
    };

    // ── frame (Rules 15, 15a, 17, 20, 21, 23) ───────────────────────────────────────────────
    parts.frame = async ({page, snap, step}) => {
        const t = tag('u35k3f');
        const base = {users: people(t), categories: [{path: 'k3cat', title: 'K3 category', children: [{path: 'k3sub', title: 'K3 subcategory'}]}]};
        const c = await app.api.createContext({tag: t, context: {name: `K3 frame ${t}`, acronym: 'K3F', supportedLocales: ['en', 'fr_CA']}, ...base, pageFooter: 'K3 footer words', enableAnnouncements: true, numAnnouncementsHomepage: 1,
            announcements: [{title: `K3 news ${t}`, descriptionShort: '<p>Short.</p>', description: '<p>Long.</p>'}],
            plugins: {developedbyblockplugin: {enabled: true}}, sidebar: ['developedbyblockplugin'], ...(omp ? {series: [{path: 'k3series', title: 'K3 series'}]} : {})});
        const s = await app.api.createSubmission({tag: `${t}p`, context: c.path, submitter: who(t, 'author'), title: `K3 published ${t}`, published: true, categories: ['k3sub'], ...(omp ? {series: 'k3series'} : {})});
        const id = s.submissionId;
        const cat = ops ? '/preprints/category' : '/catalog/category';
        const look = async (url, name) => {
            const r = await page.goto(url).catch((e) => ({status: () => `failed: ${String(e.message).split('\n')[0]}`}));
            await idle(page).catch(() => {}); await snap(page, name);
            const f = await frame(page);
            const box = await page.evaluate(() => { const b = (q) => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right)]; }; return {name: b('.pkp_site_name'), primary: b('#navigationPrimary'), search: b('.pkp_navigation_search_wrapper'), user: b('#navigationUser'), main: b('.pkp_structure_main'), side: b('.pkp_structure_sidebar'), text: b('.pkp_footer_content'), brand: b('.pkp_brand_footer')}; });
            return {status: r.status(), url: rel(page.url()), title: f.title, name: f.name, search: f.search && f.search.text, skip: f.skip, crumbs: f.crumbs, h1: f.h1, sidebar: f.sidebar, footerText: f.footerText, brand: f.brand, box};
        };
        await signOut(page).catch(() => {});
        const pages = [['home', ''], ['about', '/about'], ['submissions', '/about/submissions'], ['masthead', '/about/editorialMasthead'], ['history', '/about/editorialHistory'], ['contact', '/about/contact'], ['privacy', '/about/privacy'], ['system', '/about/aboutThisPublishingSystem'],
            ['search', '/search'], ['results', '/search?query=K3'], ['login', '/login'], ['lost', '/login/lostPassword'], ['register', '/user/register'], ['announcements', '/announcement'], ['list', list], ['category', `${cat}/k3cat`], ['subcategory', `${cat}/k3sub`],
            ...(ojs ? [['current', '/issue/current'], ['article', `/article/view/${id}`], ['info', '/information/readers']] : []),
            ...(omp ? [['book', `/catalog/book/${id}`], ['series', '/catalog/series/k3series'], ['newreleases', '/catalog/newReleases'], ['info', '/information/readers']] : []),
            ...(ops ? [['preprint', `/preprint/view/${id}`]] : [])];
        for (const [k, p] of pages) await step(`journal-${k}`, () => look(at(c.path, `/en${p}`), `journal-${k}`));
        await step('trail-home-pressed', async () => { await page.goto(at(c.path, '/en/about')); await idle(page); await page.locator('.cmp_breadcrumbs a').first().click(); await idle(page); return rel(page.url()); });
        await step('trail-parent-pressed', async () => { await page.goto(at(c.path, `/en${cat}/k3sub`)); await idle(page); const a = page.locator('.cmp_breadcrumbs a').nth(1); if (!(await a.count())) return 'no second step'; await a.click(); await idle(page); return rel(page.url()); });
        await step('name-pressed', async () => { await page.goto(at(c.path, '/en/about')); await idle(page); await page.locator('.pkp_site_name a').click(); await idle(page); return rel(page.url()); });
        await step('brand-pressed', async () => { await page.goto(at(c.path, '/en/about')); await idle(page); const n = page.context().pages().length; await page.locator('.pkp_brand_footer a').click(); await idle(page); await snap(page, 'brand-dest'); return {url: rel(page.url()), h1: (await frame(page)).h1, newWindow: page.context().pages().length > n}; });
        const sitePages = [['home', '/en/index'], ['login', '/en/login'], ['register', '/en/user/register'], ['search', '/en/search'], ['about', '/en/about'], ['system', '/en/about/aboutThisPublishingSystem']];
        for (const [k, p] of sitePages) await step(`site-${k}`, () => look(app.url(`${SITE}${p}`), `site-${k}`));
        await step('site-trail-home-pressed', async () => { await page.goto(app.url(`${SITE}/en/login`)); await idle(page); await page.locator('.cmp_breadcrumbs a').first().click(); await idle(page); return rel(page.url()); });
        await step('site-named', async () => {
            const o = {};
            try {
                o.set = await app.api.setSite({title: {en: 'K3 site name', fr_CA: 'K3 nom du site'}});
                o.login = await look(app.url(`${SITE}/en/login`), 'site-named-login');
                o.home = await look(app.url(`${SITE}/en/index`), 'site-named-home');
            } finally { o.reset = await app.api.setSite({title: ''}); }
            o.after = (await look(app.url(`${SITE}/en/login`), 'site-unnamed-login')).name;
            return o;
        });
    };

    // ── viewer (Rules 15, 20, 21: "every public page") ──────────────────────────────────────
    parts.viewer = async ({page, snap, step}) => {
        const t = tag('u35k3v');
        const c = await app.api.createContext({tag: t, context: {name: `K3 viewer ${t}`, acronym: 'K3V'}, users: people(t), pageFooter: 'K3 footer words', plugins: {developedbyblockplugin: {enabled: true}}, sidebar: ['developedbyblockplugin']});
        const files = ojs ? [['PDF', 'article.pdf'], ['HTML', 'article.html'], ['XML', 'article.xml']] : omp ? [['PDF', 'article.pdf'], ['HTML', 'article.html']] : [['PDF', 'preprint.pdf'], ['HTML', 'preprint.html']];
        const s = await app.api.createSubmission({tag: `${t}p`, context: c.path, submitter: who(t, 'author'), title: `K3 with files ${t}`, published: true,
            ...(omp ? {publicationFormats: files.map(([name, file]) => ({name, file}))} : {galleys: files.map(([label, file]) => ({label, file}))})});
        const url = at(c.path, `${ojs ? '/article/view' : omp ? '/catalog/book' : '/preprint/view'}/${s.submissionId}`);
        await signOut(page).catch(() => {});
        await step('item-page', async () => { await page.goto(url); await idle(page); await snap(page, 'item'); const f = await frame(page); return {header: f.header, footer: f.footerText, links: f.links}; });
        const n = await page.locator('.pkp_structure_main a.obj_galley_link, .pkp_structure_main a.cmp_download_link').count();
        for (let i = 0; i < n; i++) {
            await step(`file-${i + 1}`, async () => {
                await page.goto(url); await idle(page);
                const a = page.locator('.pkp_structure_main a.obj_galley_link, .pkp_structure_main a.cmp_download_link').nth(i);
                const label = flat(await a.innerText());
                await a.click(); await page.waitForLoadState('load').catch(() => {}); await idle(page); await sleep(800);
                await snap(page, `file-${i + 1}`); await shot(page, `x-viewer-file-${i + 1}`, {viewport: true});
                const f = await frame(page);
                return {label, url: rel(page.url()), title: f.title, siteHeader: f.header, name: f.name, skip: f.skip, crumbs: f.crumbs, search: f.search, user: f.user, footer: f.footerText, brand: f.brand, sidebar: f.sidebar,
                    links: await page.locator('a[href]:visible').evaluateAll((els) => els.slice(0, 12).map((e) => `${e.textContent.replace(/\s+/g, ' ').trim()} -> ${e.href.replace(/^https?:\/\/[^/]+/, '')}`))};
            });
        }
        return n;
    };

    // ── more (A2, A3; Rules 18, 19, 22, 25, 26a) ────────────────────────────────────────────
    parts.more = async ({page, snap, step}) => {
        const t = tag('u35k3o');
        const subs = `${t}subs`;
        const c = await app.api.createContext({tag: t, context: {name: `K3 more ${t}`, acronym: 'K3O'}, libraryFiles: [{name: 'K3 guide', type: 'Other', publicAccess: false}], users: [...people(t), ...(ojs ? [{username: subs, roles: ['subscriptionManager'], givenName: 'subs', familyName: 'K3'}] : [])]});
        await step('skip-links', async () => {
            await signOut(page).catch(() => {});
            const o = {};
            for (const [k, p] of [['home', ''], ['about', '/about']]) {
                await page.goto(at(c.path, p)); await idle(page); await snap(page, `skip-${k}`);
                const seen = () => page.locator('.cmp_skip_to_content a').evaluateAll((els) => els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.left >= 0 && r.top >= 0; }).map((e) => e.textContent.trim()));
                o[k] = {before: await seen(), tabs: []};
                const n = await page.locator('.cmp_skip_to_content a').count();
                for (let i = 0; i <= n; i++) { await page.keyboard.press('Tab'); await sleep(150); o[k].tabs.push({focus: await page.evaluate(() => document.activeElement.textContent.replace(/\s+/g, ' ').trim().slice(0, 50)), seen: await seen()}); }
            }
            return o;
        });
        await step('refused-download', async () => {
            const s = await app.api.createSubmission({tag: `${t}s`, context: c.path, submitter: who(t, 'author'), title: `K3 file ${t}`, ...(ops ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]})});
            await signIn(page, who(t, 'manager'), {contextPath: c.path});
            await page.goto(at(c.path, `/dashboard/editorial?workflowSubmissionId=${s.submissionId}${ops ? '&workflowMenuKey=publication_galleys' : ''}`)); await idle(page);
            const a = page.locator('a[href*="download-file"], a[href*="downloadFile"], a[href*="/files/"]').first();
            await a.waitFor({timeout: 20000}); await snap(page, 'workflow-file');
            const url = await a.evaluate((e) => e.href);
            const o = {label: flat(await a.innerText()), url: rel(url).replace(/=\d+/g, '=n')};
            for (const [lvl, u] of [['reader', who(t, 'reader')], ['signedout', null]]) {
                if (u) await signIn(page, u, {contextPath: c.path}); else await signOut(page);
                let r; try { r = await page.goto(url); } catch (e) { r = {status: () => `no page: ${String(e.message).split('\n')[0].slice(0, 120)}`}; }
                await idle(page).catch(() => {}); await snap(page, `download-${lvl}`);
                const f = await frame(page);
                o[lvl] = {status: r.status(), at: rel(page.url()).split('?')[0], title: f.title, header: f.header, h1: f.h1, main: f.main.slice(0, 200)};
            }
            return o;
        });
        await step('refused-library-file', async () => {
            const url = at(c.path, `/libraryFiles/downloadPublic/${c.libraryFiles[0].id}`);
            const o = {};
            for (const [lvl, u] of [['reader', who(t, 'reader')], ['signedout', null]]) {
                if (u) await signIn(page, u, {contextPath: c.path}); else await signOut(page);
                const r = await page.goto(url); await idle(page).catch(() => {}); await snap(page, `library-${lvl}`);
                const f = await frame(page);
                o[lvl] = {status: r.status(), at: rel(page.url()).replace(/\d+$/, 'n'), title: f.title, header: f.header, main: f.main.slice(0, 200)};
            }
            return o;
        });
        await step('section-editor-profile', async () => {
            await page.setViewportSize(WIDE);
            await signIn(page, who(t, 'sectionEditor'), {contextPath: c.path});
            const landed = rel(page.url());
            await page.goto(at(c.path, '')); await idle(page);
            const li = page.locator('#navigationUser > li').filter({has: page.locator(':scope > ul')}).first();
            await li.hover(); await sleep(300); await li.locator('ul a').first().click(); await idle(page); await sleep(500);
            await snap(page, 'section-editor-profile'); await shot(page, 'x-more-section-editor-profile', {viewport: true});
            const nav = page.locator('nav').filter({hasText: /Dashboard/}).first();
            const o = {landed, url: rel(page.url()), side: flat(await nav.innerText().catch(() => 'no side menu'))};
            const d = nav.locator('a, button').filter({hasText: /Dashboard/}).first();
            if (await d.count()) { await d.click(); await sleep(1200); await idle(page); await snap(page, 'section-editor-dashboard-pressed'); o.pressed = {url: rel(page.url()), side: flat(await nav.innerText().catch(() => ''))}; }
            return o;
        });
        await step('own-manager-role', async () => {
            const o = {};
            const d = await app.api.createContext({tag: `${t}r`, context: {name: `K3 own role ${t}`, acronym: 'K3W'}, enableAnnouncements: true, customRoles: [{key: 'k3aide', level: 'manager', name: 'K3 Aide', abbrev: 'K3A'}], users: [{username: `${t}aide`, roles: ['k3aide']}]});
            await signIn(page, `${t}aide`, {contextPath: d.path});
            await page.goto(at(d.path, '/management/settings/context')); await idle(page); await snap(page, 'own-role-settings');
            o.settings = {url: rel(page.url()).split('?')[0], main: (await frame(page)).main.slice(0, 120)};
            for (const [k, p] of [['about', '/about'], ['announcements', '/announcement']]) {
                await page.goto(at(d.path, p)); await idle(page); await snap(page, `own-role-${k}`);
                const a = page.locator('.pkp_structure_main a.cmp_edit_link'); o[k] = {edit: await a.count()};
                if (o[k].edit) { await a.first().click(); await idle(page); await snap(page, `own-role-${k}-edit`); o[k].to = rel(page.url()).split('?')[0]; o[k].h1 = await page.locator('h1').allInnerTexts(); o[k].tabs = await page.getByRole('tab').allInnerTexts(); }
            }
            return o;
        });
        if (ojs) await step('article-without-issue', async () => {
            const s = await app.api.createSubmission({tag: `${t}n`, context: c.path, submitter: who(t, 'author'), title: `K3 no issue ${t}`, decisions: ['skipExternalReview', 'sendToProduction']});
            await signIn(page, who(t, 'manager'), {contextPath: c.path});
            const r = await page.goto(at(c.path, `/article/view/${s.submissionId}`)); await idle(page); await snap(page, 'article-without-issue');
            const f = await frame(page); return {status: r.status(), title: f.title, crumbs: f.crumbs, h1: f.h1, main: f.main.slice(0, 160)};
        });
        if (ojs) await step('subscription-manager', async () => {
            await signIn(page, subs, {contextPath: c.path});
            const o = {landed: rel(page.url())};
            for (const [where, url] of [['journal', at(c.path, '')], ['site', app.url(`${SITE}/index`)]]) {
                for (const [w, size] of [['wide', WIDE], ['narrow', NARROW]]) {
                    await page.setViewportSize(size); await page.goto(url); await idle(page);
                    const li = page.locator('#navigationUser > li').filter({has: page.locator(':scope > ul')}).first();
                    if (w === 'wide') await li.hover(); else await page.locator('.pkp_site_nav_toggle').click();
                    await sleep(400); await snap(page, `subs-${where}-${w}`);
                    const m = (await frame(page)).user.find((i) => i.list);
                    await li.locator('ul a').first().click(); await idle(page);
                    o[`${where}-${w}`] = {name: m.text, list: m.list.map((x) => x.text), to: rel(page.url())};
                }
            }
            await page.setViewportSize(WIDE);
            for (const p of ['/about', '/about/submissions', '/announcement']) { await page.goto(at(c.path, p)); await idle(page); await snap(page, `subs-edit${p.replace(/\//g, '-')}`); o[`edit${p}`] = await page.locator('.pkp_structure_main a.cmp_edit_link').count(); }
            await page.goto(at(c.path, '/management/settings/context')); await idle(page); await snap(page, 'subs-refused');
            const f = await frame(page); o.refused = {title: f.title, h1: f.h1, crumbs: f.crumbs, main: f.main, links: f.links};
            return o;
        });
    };

    // ── notes: what this chunk learnt, appended to screen-notes.md (only when asked for by name)
    parts.notes = async () => {
        for (const n of [
            'Public header menus: a list is `#navigationPrimary > li:has(> ul)`, `#navigationUser > li:has(> ul)`; its state is the ul\'s own box, not aria-expanded (pointed at, the list shows with aria-expanded "false"). After a second press or Escape move the pointer off the item before reading: under the pointer the list still shows.',
            'Public header widths: "Open Menu" (`.pkp_site_nav_toggle`) shows up to 991 px; at exactly 992 px the menus are unfolded but a press on "About" holds no list open. Use 1280 for the wide window.',
            'Menu window (Settings > Website > Setup > "Navigation"): `#navigationMenuForm`, lists `#pkpNavAssigned` and `#pkpNavUnassigned`, rows `li > .item`, title `.item_title`. Match the title exactly: the eye button\'s hidden text also says "About". Drag in a window at least 1500 px high; a drag that scrolls takes another item.',
            'Right to left: `dir="rtl"` set on <html> and <body> after the load is enough to measure the header\'s lists.',
            'Notices: a refused file address (`.../file-api/download-file`, `libraryFiles/downloadPublic/{id}`) shows a bare body with no header; read document.body, not the main region.',
            'A seeded submission can be previewed at `article/view/{id}` by the Journal Manager only from Copyediting on (decisions skipExternalReview, sendToProduction); at Submission the address answers "404 Not Found".',
        ]) note(n);
    };

    for (const part of PARTS) {
        const facts = {part, startedAt: new Date().toISOString(), errors: []};
        const {page, close} = await launch(app);
        const snap = async (p, name) => { const data = await screen(p); record(`x-${part}-${name}`, data); return data; };
        const step = async (name, fn) => {
            try {
                const out = await fn();
                facts[name] = out;
                console.log(`[${app.name} ${part}] ${name}: ${JSON.stringify(out)}`);
                return out;
            } catch (e) {
                const m = String(e && e.message ? e.message : e).slice(0, 500);
                facts.errors.push({name, m, url: page.url()});
                console.log(`[${app.name} ${part}] ${name} ERROR: ${m}`);
                await snap(page, `error-${name}`).catch(() => {});
                return null;
            }
        };
        try { await parts[part]({page, snap, step}); } catch (e) { facts.errors.push({name: 'part', m: String(e.message || e).slice(0, 500)}); console.log(`[${app.name} ${part}] PART ERROR ${e.message}`); }
        record(`x-${part}-facts`, facts);
        await close();
    }
});
