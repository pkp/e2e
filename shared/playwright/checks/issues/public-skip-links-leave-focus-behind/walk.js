// Issue report check: docs/issues/pkp-lib-12645-public-skip-links-leave-focus-behind.md (pkp/pkp-lib#12645)
//
// Takes the report's Steps on PKP's default test dataset (a dataset fleet), signed out, with the keyboard:
//   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/public-skip-links-leave-focus-behind/walk.js
//   PKP_E2E_LINE=stable-3_5_0 in front for 3.5.
// The fix's neighbour check, with the fix in and out:
//   MODE=setup  (once) signed in as rvaca: announcements on and one added, the summary shown on the home page
//   MODE=nb     every skip link of the home page, the links in French, a narrow window, a mouse press in the
//               text then Tab, the address and Back, a target that is no empty anchor, the skip links of an editorial
//               screen
// The fix: fix.diff (bin/try-fix.js apply | revert <diff> <apps>). No assertions: the facts go to walk-<app>.json
// and nb-<app>.json, each screen to a PNG. No screen reader runs here: the focus and the browser's own
// accessibility tree are what is read.
const {forEachApp, launch, signIn, shot, screen, record, idle} = require('../../../probe');
const {CTX, focused, treeFocus, anchorInTree, follow, pressThenTab, enableAnnouncements, addAnnouncement, showSummary} = require('./lib');

const LINKS = {
    main: [/^Skip to main content$/, /^Main/i],
    nav: [/^Skip to main navigation menu$/, /^Navigation: Site/i],
    footer: [/^Skip to site footer$/, /^(Contentinfo|Footer)/i],
};
const HOME = {
    about: [/^Skip to about the/, /About the (Journal|Press|Server)/],
    announcements: [/^Skip to announcements$/, /Announcements/],
    issue: [/^Skip to the current issue$/, /Current Issue/],
};
const PAGES = {ojs: '/en/article/view/17', omp: '/en/catalog', ops: '/en/preprint/view/3'};

const say = (app, name, r) => console.log(app.name, name, r.focus
    ? `${r.link || `${r.button} > ${r.pressed}`} | focus: ${r.focus.element} "${r.focus.words}" in ${r.focus.part} | tree: ${r.tree.join(', ') || 'nothing'} | #${r.address} y=${r.focus.scrollY} | next Tab: "${r.nextTab.words}" in ${r.nextTab.part}, tabindex left ${r.nextTab.tabindexLeft}`
    : JSON.stringify(r));

async function steps(app, page) {
    const R = {};
    const about = app.url(`${CTX}/en/about`);
    for (const [name, [link, item]] of Object.entries(LINKS)) {
        R[name] = await follow(page, about, link, item, {shots: (f, o) => shot(page, f, o), file: `about-${name}`});
        say(app, name, R[name]);
    }
    if (app.name === 'ojs') {
        R.issue = await follow(page, app.url(`${CTX}/en`), ...HOME.issue, {shots: (f, o) => shot(page, f, o), file: 'home-issue'});
        say(app, 'issue', R.issue);
    }
    await page.goto(about);
    R.anchors = {main: await anchorInTree(page, 'pkp_content_main'), nav: await anchorInTree(page, 'siteNav'), footer: await anchorInTree(page, 'pkp_content_footer')};
    console.log(app.name, 'anchors', JSON.stringify(R.anchors));
    R.page = await screen(page);
    record('walk', R);
}

async function setup(app, page) {
    await signIn(page, 'rvaca', {contextPath: 'publicknowledge'});
    await enableAnnouncements(app, page);
    await addAnnouncement(app, page, 'lt25f announcement');
    await showSummary(app, page);
    console.log(app.name, 'setup done');
}

async function neighbour(app, page) {
    const R = {};
    const part = async (name, fn) => {
        try { R[name] = await fn(); } catch (e) { R[name] = {error: e.message.slice(0, 300)}; }
        if (R[name].focus) say(app, name, R[name]); else console.log(app.name, name, JSON.stringify(R[name]));
    };
    for (const [name, [link, item]] of Object.entries({...LINKS, ...HOME})) {
        if (name === 'issue' && app.name !== 'ojs') continue;
        await part(`home-${name}`, () => follow(page, app.url(`${CTX}/en`), link, item, {shots: (f, o) => shot(page, f, o), file: `nb-home-${name}`}));
    }
    await part('french', () => follow(page, app.url(`${CTX}/fr_CA/about`), /^Aller directement au contenu principal$/, /^(Main|Principal)/i, {shots: (f, o) => shot(page, f, o), file: 'nb-french'}));

    // The address and the browser's Back after a link, then the same link a second time without a reload.
    await part('back', async () => {
        const at = () => page.evaluate(() => ({address: location.pathname.replace(/^.*index.php/, '') + location.hash, scrollY: Math.round(window.scrollY), entries: history.length}));
        await page.goto(app.url(`${CTX}/en`)); await idle(page).catch(() => {});
        const before = await at();
        const again = async () => {
            await page.evaluate(() => window.scrollTo(0, 0));
            await page.locator('.cmp_skip_to_content a[href="#pkp_content_footer"]').focus();
            await page.keyboard.press('Enter');
            await page.waitForTimeout(600);
            return {...await at(), focus: (await focused(page)).element};
        };
        if (!await page.locator('.cmp_skip_to_content a').count()) return {links: 0};
        const first = await again();
        const second = await again();
        await page.goBack({waitUntil: 'commit'}).catch(() => {});
        await page.waitForTimeout(600);
        return {before, first, second, afterBack: await at()};
    });
    // A target that is the part or its heading itself, not an empty anchor, as OMP 3.4 and 3.3 have on the home page
    // (set here in the page, not by the fix).
    for (const [name, tag] of [['idOnHeading', 'h2'], ['idOnPart', 'section']]) {
        await part(name, () => follow(page, app.url(`${CTX}/en`), ...HOME.announcements, {prepare: () => page.evaluate((t) => {
            const a = document.getElementById('homepageAnnouncements');
            const to = t === 'h2' ? a.nextElementSibling : a.parentElement;
            a.remove();
            to.id = 'homepageAnnouncements';
        }, tag)}));
    }

    // A mouse press in the text, on a page nothing was done on, after a skip link and a Tab, right after a skip
    // link, and with the tabindex left on the main content for good (set here in the page, not by the fix).
    const open = async () => { await page.goto(app.url(CTX + PAGES[app.name])); await idle(page).catch(() => {}); };
    await part('press', async () => { await open(); return pressThenTab(page); });
    await part('pressAfterSkip', async () => {
        const f = await follow(page, app.url(CTX + PAGES[app.name]), ...LINKS.main);
        return {after: f.nextTab && f.nextTab.words, ...await pressThenTab(page)};
    });
    await part('pressRightAfterSkip', async () => {
        await open();
        await page.keyboard.press('Tab');
        await page.keyboard.press('Enter');
        await page.waitForTimeout(500);
        return pressThenTab(page);
    });
    await part('pressTabindexForGood', async () => {
        await open();
        await page.evaluate(() => document.querySelector('.pkp_structure_main').setAttribute('tabindex', '-1'));
        return pressThenTab(page);
    });

    await page.setViewportSize({width: 400, height: 700});
    await part('narrow-main', () => follow(page, app.url(`${CTX}/en/about`), ...LINKS.main, {shots: (f, o) => shot(page, f, o), file: 'nb-narrow-main'}));
    await part('narrow-nav', () => follow(page, app.url(`${CTX}/en/about`), ...LINKS.nav));
    await page.setViewportSize({width: 1280, height: 720});

    await part('editorial', async () => {
        await signIn(page, 'dbarnes', {contextPath: 'publicknowledge'});
        await page.goto(app.url(`${CTX}/en/dashboard/editorial`)); await idle(page);
        await page.keyboard.press('Tab');
        const first = (await focused(page)).words;
        await page.keyboard.press('Enter');
        await page.waitForTimeout(400);
        return {first, focusOn: (await focused(page)).element, tree: await treeFocus(page)};
    });
    record('nb', R);
}

forEachApp(async (app) => {
    const {page, close} = await launch(app);
    try {
        await page.setViewportSize({width: 1280, height: 720});
        await ({nb: neighbour, setup}[process.env.MODE] || steps)(app, page);
    } finally {
        await close();
    }
});
