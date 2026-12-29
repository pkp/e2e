// U08 claim check, chunk I1229 (incidentals of 2026-12-25): the skip links of the public pages in a wide and in a
// narrow window (OJS, OMP, OPS), and the Eidos theme's own skip links (OJS).
// Spec: docs/specs/U08-navigation-menus-and-site-chrome.md Rules 15b, 22 (and 27c for the editorial twin);
// docs/specs/U76-the-eidos-theme.md Rule 5.
//
//   default  signed out, the home page and "About": every skip link at 1280, 992, 991 and 400 px; at 400 px
//            also with the menu opened first; per link: where the focus is after Enter, the scroll, and where the
//            next two Tabs land
//   signedin a Reader, "About", 400 px: "Skip to main navigation menu" with the user menu in the folded list
//   eidos    {OJS} an Eidos journal: the home page, "About", an article, an issue, the search page, 1280, 1200, 1199 and 400 px: where the focus is as the
//            page loads, and the links reached with Tab, or with Shift+Tab where the page's own focus is past them
//
// This is the only script of the rows; it seeds its own scratch contexts and reads no other file. Run per app, twice:
//   PROBE_FEATURE=inc-1229 PROBE_AGENT=ccIK1 PROBE_RUN=r1 bin/app-lock.sh shared ojs -- node bin/probe.js ojs shared/playwright/checks/U08/I1229/skip-links.js
//   PART=default,signedin,eidos (default all). Facts in skip-facts[-<run>]-<app>.json; no assertions. No screen reader runs here.
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, tag} = require('../../../probe');
const PARTS = (process.env.PART || 'default,signedin,eidos').split(',');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const at = (page) => page.evaluate(() => {
    const e = document.activeElement;
    const part = e === document.body ? 'body' : e.closest('.cmp_skip_to_content, .skip-links') ? 'skip links'
        : e.closest('.pkp_site_nav_menu') ? 'the menu' : e.closest('.pkp_site_nav_toggle') ? 'the menu button'
        : e.closest('header, .header-mobile, .header-desktop, [class*="header-mobile"], [class*="header-desktop"]') ? 'the header'
        : e.closest('footer, .pkp_structure_footer_wrapper, .footer-inner') ? 'the footer'
        : e.closest('.pkp_structure_sidebar') ? 'the sidebar'
        : e.closest('.pkp_structure_main, main, .page-container') ? 'the content' : 'elsewhere';
    const words = e === document.body ? '' : (e.innerText || e.getAttribute('aria-label') || e.title || (e.querySelector('img') || {}).alt || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    const r = e.getBoundingClientRect();
    return {tag: e.tagName.toLowerCase(), id: e.id || undefined, words, part, visible: r.width > 1 && r.height > 1, scrollY: Math.round(window.scrollY)};
});

forEachApp(async (app) => {
    const facts = {};
    const {page, close} = await launch(app);
    const step = async (name, fn) => {
        try { facts[name] = (await fn()) ?? 'done'; } catch (e) {
            facts[name] = {FAILED: String(e.message || e).slice(0, 500)};
            await shot(page, `skip-${name}-failed`).catch(() => {});
        }
        record('skip-facts', {[name]: facts[name]}, {merge: true});
        console.log(`[${app.name}] ${name}: ${JSON.stringify(facts[name]).slice(0, 1500)}`);
    };

    /** The skip links in Tab order from the top of a freshly opened page, as the reader meets them. */
    const links = async (address) => {
        await page.goto('about:blank');
        await page.goto(address);
        await idle(page);
        await sleep(400);
        const out = [];
        const passed = [], onLoad = await at(page);
        for (let i = 0; i < 10; i++) {
            await page.keyboard.press('Tab');
            await sleep(120);
            const a = await at(page);
            if (a.part === 'skip links') out.push({words: a.words, visible: a.visible, tab: i + 1});
            else if (out.length) break;
            else passed.push(a);
        }
        return out.length ? out : [{words: null, onLoad, passed}];
    };
    /** Follow the link at `tab` presses: the focus after Enter, and the next two Tabs. */
    const follow = async (address, tab, name) => {
        await page.goto('about:blank');
        await page.goto(address);
        await idle(page);
        await sleep(400);
        for (let i = 0; i < tab; i++) { await page.keyboard.press('Tab'); await sleep(60); }
        const on = await at(page);
        await page.keyboard.press('Enter');
        await sleep(600);
        const after = await at(page);
        await shot(page, `skip-${name}`, {viewport: true});
        const target = await page.evaluate(() => {
            const e = location.hash && document.getElementById(location.hash.slice(1));
            return e ? {tag: e.tagName.toLowerCase(), tabindex: e.getAttribute('tabindex'), shown: e.offsetParent !== null || e.getClientRects().length > 0} : null;
        });
        await page.keyboard.press('Tab');
        await sleep(150);
        const next = await at(page);
        await page.keyboard.press('Tab');
        await sleep(150);
        return {link: on.words, hash: new URL(page.url()).hash, target, focusAfter: after, next, second: await at(page)};
    };
    const toggle = () => page.locator('button.pkp_site_nav_toggle');

    const t = tag('ik1skp');
    const issue = {volume: 1, number: '1', year: 2026};
    const users = [{username: `${t}au`, roles: ['author'], givenName: 'Ada', familyName: 'Alpha'}, {username: `${t}rd`, roles: ['reader'], givenName: 'Rosa', familyName: 'Reader'}];
    const make = async (path, extra = {}) => {
        const c = await app.api.createContext({
            tag: path, users: users.map((u) => ({...u, username: u.username.replace(t, path)})),
            context: {name: 'Tidal Review', acronym: 'TR', contactName: 'Mia Manager', contactEmail: `${path}c@mail.test`},
            ...(app.name === 'ojs' ? {issues: [{...issue, published: true}]} : {}), ...extra,
        });
        const s = await app.api.createSubmission({tag: `${path}s`, context: c.path || path, submitter: `${path}au`, title: 'Tidal Patterns', published: true, ...(app.name === 'ojs' ? {issue} : {})});
        return {J: c.path || path, s, issues: c.issues};
    };

    try {
        let base;
        if (PARTS.includes('default') || PARTS.includes('signedin')) base = await make(t);
        if (PARTS.includes('default')) {
            for (const [pname, tail] of [['home', ''], ['about', '/about']]) {
                const address = app.url(`/index.php/${base.J}/en${tail}`);
                for (const width of [1280, 992, 991, 400]) {
                    await step(`${pname}-${width}`, async () => {
                        await page.setViewportSize({width, height: 900});
                        const list = await links(address);
                        const folded = {button: await toggle().isVisible(), menu: await page.locator('.pkp_site_nav_menu').isVisible()};
                        record(`skip-${pname}-${width}`, await screen(page));
                        const out = {list, folded, follow: []};
                        for (const l of list.filter((x) => x.words)) out.follow.push(await follow(address, l.tab, `${pname}-${width}-${l.tab}`));
                        return out;
                    });
                }
                await step(`${pname}-400-menu-opened`, async () => {
                    await page.setViewportSize({width: 400, height: 900});
                    const list = await links(address);
                    const nav = list.find((l) => /navigation menu/.test(l.words));
                    // by keyboard: on to the menu's button, Enter opens the menu, Shift+Tab back to the link
                    await page.goto('about:blank');
                    await page.goto(address);
                    await idle(page);
                    await sleep(400);
                    await loc(page, 'public header, narrow window: "Open Menu"', toggle());
                    let n = 0;
                    while (n++ < 12) { await page.keyboard.press('Tab'); await sleep(60); if ((await at(page)).part === 'the menu button') break; }
                    const button = await at(page);
                    await page.keyboard.press('Enter');
                    await sleep(300);
                    const menuShown = await page.locator('.pkp_site_nav_menu').isVisible();
                    let back = 0;
                    while (back++ < 12) { await page.keyboard.press('Shift+Tab'); await sleep(60); if (/navigation menu/.test((await at(page)).words)) break; }
                    const link = await at(page);
                    await page.keyboard.press('Enter');
                    await sleep(500);
                    const focusAfter = await at(page);
                    await shot(page, `skip-${pname}-400-opened`, {viewport: true});
                    await page.keyboard.press('Tab');
                    await sleep(150);
                    return {button, menuShown, link: link.words, focusAfter, next: await at(page), navTab: nav.tab};
                });
            }
        }
        if (PARTS.includes('signedin')) {
            await step('reader-about-400', async () => {
                await page.setViewportSize({width: 1280, height: 900});
                await signIn(page, `${base.J}rd`, {contextPath: base.J});
                await page.setViewportSize({width: 400, height: 900});
                const address = app.url(`/index.php/${base.J}/en/about`);
                const list = await links(address);
                const nav = list.find((l) => /navigation menu/.test(l.words));
                const out = await follow(address, nav.tab, 'reader-about-400');
                await page.context().clearCookies();
                return {list, ...out};
            });
        }
        if (PARTS.includes('eidos') && app.name === 'ojs') {
            const e = await make(`${t}e`, {plugins: {eidostheme: {enabled: true}}, theme: 'eidos'});
            const issueId = (e.issues && e.issues[0] || {}).id;
            const P = {home: '', about: '/about', article: `/article/view/${e.s.submissionId}`, issue: `/issue/view/${issueId}`, search: '/search'};
            for (const [pname, tail] of Object.entries(P)) {
                const address = app.url(`/index.php/${e.J}/en${tail}`);
                for (const width of [1280, 1200, 1199, 400]) {
                    await step(`eidos-${pname}-${width}`, async () => {
                        await page.setViewportSize({width, height: 900});
                        const list = await links(address);
                        record(`skip-eidos-${pname}-${width}`, await screen(page));
                        const out = {list, follow: []};
                        for (const l of list.filter((x) => x.words)) out.follow.push(await follow(address, l.tab, `eidos-${pname}-${width}-${l.tab}`));
                        if (!list[0].words) {
                            // the page put the focus past the skip links: Shift+Tab reaches them; each followed with Enter
                            out.backwards = [];
                            for (let n = 0; n < 6; n++) {
                                await page.goto('about:blank');
                                await page.goto(address);
                                await idle(page);
                                await sleep(400);
                                const start = await at(page);
                                for (let i = 0; i <= n; i++) { await page.keyboard.press('Shift+Tab'); await sleep(80); }
                                const on = await at(page);
                                if (on.part !== 'skip links') { out.backwards.push({n: n + 1, start: start.words, on}); if (on.part === 'body') break; continue; }
                                await page.keyboard.press('Enter');
                                await sleep(500);
                                const focusAfter = await at(page);
                                await page.keyboard.press('Tab');
                                await sleep(150);
                                out.backwards.push({n: n + 1, start: start.words, link: on.words, focusAfter, next: await at(page)});
                            }
                        }
                        return out;
                    });
                }
            }
        }
    } finally {
        await close();
    }
});
