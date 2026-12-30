// U11 claim check I1230, the parts `home` and `roles` (run through i1230.js, whose header has the commands).
// Adapted for `main` from the 3.5 build-out's K2/k2.js.
const {forEachApp, launch, signIn, screen, shot, record, note, idle, tag} = require('../../../probe');

const PARTS = [process.env.PART];
const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const bare = (u) => String(u || '').replace(/^https?:\/\/127[^/]+/, '');
const dialog = (page) => page.locator('[role="dialog"]:visible').last();
const list = (page) => page.locator('.highlightsListPanel').first();
const ctxUrl = (app, c, p = '') => app.url(`/index.php/${c}${p}`);

async function snap(page, name, extra = {}) {
    const s = await screen(page);
    record(name, {...s, ...extra});
    await shot(page, name).catch(() => {});
    return s;
}

/** The list panel as data. */
async function panel(page) {
    if (!(await list(page).count())) return null;
    return list(page).evaluate((root) => ({
        header: [...root.querySelectorAll('.pkpHeader__actions button')].map((b) => b.innerText.trim() + (b.disabled ? ' (grayed)' : '')),
        empty: root.querySelector('.listPanel__empty')?.innerText.trim() ?? null,
        rows: [...root.querySelectorAll('.listPanel__item')].map((li) => li.querySelector('.listPanel__itemTitle')?.innerText.trim()),
        buttons: [...new Set([...root.querySelectorAll('.listPanel__item button')].map((b) => b.innerText.trim()))],
    }));
}

/** A home page's blocks from the header down, and its carousel. */
async function home(page) {
    return page.evaluate(() => {
        const main = document.querySelector('.pkp_structure_main');
        const div = main ? [...main.children].find((c) => c.tagName === 'DIV') : null;
        const one = (c) => (c.className || c.tagName.toLowerCase()) + ': ' + (c.querySelector('h1,h2,h3')?.innerText.trim() || c.innerText.replace(/\s+/g, ' ').trim().slice(0, 40));
        const h = document.querySelector('.highlights');
        const shown = (e) => !!e && e.getBoundingClientRect().height > 0;
        return {
            url: location.href.replace(/^https?:\/\/[^/]+/, ''),
            blocks: div ? [...div.children].filter((c) => c.getBoundingClientRect().height > 0).map(one) : null,
            carousels: document.querySelectorAll('.highlights').length,
            slides: h ? [...h.querySelectorAll('li.swiper-slide')].map((li) => ({title: li.querySelector('.swiper-slide-title')?.innerText.trim(), href: li.querySelector('a')?.getAttribute('href'), button: li.querySelector('a')?.innerText.trim()})) : [],
            arrows: h ? ['.swiper-button-prev', '.swiper-button-next'].map((s) => shown(h.querySelector(s))) : null,
            dots: h ? [...h.querySelectorAll('.swiper-pagination-bullet')].filter(shown).length : null,
        };
    });
}
async function visit(page, url, name) {
    const res = await page.goto(url); await idle(page);
    const h = await home(page); h.status = res ? res.status() : null;
    if (name) await snap(page, name, {home: h});
    return h;
}

/** Open the Highlights tab at a settings address; false when the page has none. */
async function openTab(page, url) {
    await page.goto('about:blank'); await page.goto(url); await idle(page);
    const top = page.locator('#setup-button').first();
    if (!(await top.count())) return false;
    if ((await top.getAttribute('aria-selected')) !== 'true') { await top.click(); await idle(page); }
    const tab = page.getByRole('tab', {name: 'Highlights', exact: true});
    if (!(await tab.count())) return false;
    await tab.click(); await idle(page); await list(page).waitFor({timeout: T}); await idle(page);
    return true;
}
const siteUrl = (app) => app.url('/index.php/index/admin/settings');
const webUrl = (app, c) => ctxUrl(app, c, '/management/settings/website');
const tabs = (page) => page.getByRole('tab').evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => e.innerText.trim()));

async function fillPanel(page, {title, url, label}) {
    const d = dialog(page);
    if (title) {
        const frame = d.locator('.pkpFormField:has([id^="highlight-title-control-en"]) iframe').first();
        const body = frame.contentFrame().locator('body[contenteditable="true"]');
        await body.waitFor({timeout: T}); await body.click();
        await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Delete');
        await body.pressSequentially(title); await sleep(200);
    }
    if (url) await d.locator('input[name="url"]').fill(url);
    if (label) await d.locator('input[name^="urlText"]').first().fill(label);
}
/** The panel's values and texts as they stand. */
const panelForm = (page) => dialog(page).evaluate((d) => ({
    heading: d.querySelector('h1,h2')?.innerText.trim(),
    values: [...d.querySelectorAll('input[name="url"], input[name^="urlText"]')].map((i) => `${i.name}=${i.value}`),
    title: [...d.querySelectorAll('iframe')].map((f) => f.contentDocument?.body?.innerText.trim())[0] ?? null,
    errors: [...d.querySelectorAll('.pkpFieldError, .pkpFormErrors')].map((e) => e.innerText.trim()).filter(Boolean),
    saveGrayed: [...d.querySelectorAll('button')].filter((b) => b.innerText.trim() === 'Save').map((b) => b.disabled),
})).catch(() => null);
async function openPanel(page, button) {
    await button.click();
    await dialog(page).locator('.pkpFormPage__footer').waitFor({timeout: T}); await idle(page); await sleep(400);
}
/** Press a button and give the answer the interface gave, plus what the page then holds. */
async function pressFor(page, button, re = /\/api\/v1\/highlights/) {
    const w = page.waitForResponse((r) => re.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await button.click();
    const r = await w; const body = r ? await r.text().catch(() => '') : '';
    await idle(page); await sleep(600);
    return {status: r ? r.status() : null, sent: r ? `${r.request().headers()['x-http-method-override'] || r.request().method()} ${bare(r.url())}` : null, body: r && r.status() >= 400 ? flat(body, 200) : undefined};
}
const openDialogText = async (page) => ((await dialog(page).count()) ? flat(await dialog(page).innerText(), 300) : null);
const save = (page) => dialog(page).getByRole('button', {name: 'Save', exact: true});
const row = (page, title) => list(page).locator('.listPanel__item').filter({hasText: title}).first();

async function add(page, h) {
    await openPanel(page, list(page).getByRole('button', {name: 'Add Highlight', exact: true}));
    await fillPanel(page, h);
    const r = await pressFor(page, save(page));
    await page.locator('[role="dialog"]:visible').waitFor({state: 'hidden', timeout: 5000}).catch(() => {});
    return {...r, panelOpen: (await page.locator('[role="dialog"]:visible').count()) > 0};
}

forEachApp(async (app) => {
    const isOjs = app.name === 'ojs', isOmp = app.name === 'omp', isOps = app.name === 'ops';
    const facts = {app: app.name, run: process.env.PROBE_RUN || null};
    const put = (k, v) => { facts[k] = v; record(`facts-${k}`, v); console.log(`[i1230] ${app.name} ${k}`, JSON.stringify(v)); };
    const part = async (name, fn) => {
        if (!PARTS.includes(name)) return;
        try { await fn(); } catch (e) { put(`${name}-FAILED`, flat(e.stack || e.message, 900)); }
    };

    await part('home', async () => {
        const t = tag('u11i30h'), Z = `${t}z`, Y = `${t}y`, o = {contexts: {Z, Y}};
        const users = (c) => [{username: `${c}mgr`, roles: ['manager'], givenName: 'Kay', familyName: 'Manager'}, {username: `${c}au`, roles: ['author'], givenName: 'Al', familyName: 'Author'}];
        const common = (c) => ({tag: c, users: users(c), categories: [{path: 'cat', title: 'I1230 Category'}], ...(isOmp ? {series: [{path: 'ser', title: 'I1230 Series'}]} : {})});
        await app.api.createContext({...common(Z), context: {name: `I1230 on ${t}`, description: {en: '<p>The I1230 summary text.</p>'}},
            enableAnnouncements: true, numAnnouncementsHomepage: 3, announcements: [{title: {en: 'I1230 announcement'}, descriptionShort: {en: '<p>Short.</p>'}, description: {en: '<p>Long.</p>'}}],
            homepageImage: {file: 'profile-image-400.png', altText: 'I1230 homepage image'},
            themeOptions: {[{ojs: 'showDescriptionInJournalIndex', omp: 'showDescriptionInPressIndex', ops: 'showDescriptionInServerIndex'}[app.name]]: true},
            ...(isOmp ? {displayFeaturedBooks: true, displayNewReleases: true} : {})});
        await app.api.createContext({...common(Y), context: {name: `I1230 off ${t}`, description: {en: '<p>The I1230 summary text.</p>'}}});
        for (const c of [Z, Y]) {
            const r = await app.api.createSubmission({tag: `${c}s`, context: c, submitter: `${c}au`, title: `I1230 work ${c}`, published: true, categories: ['cat'], ...(isOmp ? {featured: [{in: 'catalog'}], newRelease: [{in: 'catalog'}]} : {})});
            o[`sub-${c === Z ? 'Z' : 'Y'}`] = r.submissionId;
        }
        note(`I1230 ${app.name}: scratch contexts ${Z} (every home page block on) and ${Y} (none), each with one published work and a category; manager <path>mgr`);
        const {page, close} = await launch(app), {page: out, context: outCtx, close: closeOut} = await launch(app);
        try {
            o.before = {Z: await visit(out, ctxUrl(app, Z), 'home-on-none'), Y: await visit(out, ctxUrl(app, Y), 'home-off-none')};
            await signIn(page, `${Z}mgr`, {contextPath: Z});
            await openTab(page, webUrl(app, Z));
            o.add1 = await add(page, {title: 'I1230 call for papers', url: 'https://example.org/cfp?a=1&b=two#top', label: 'Read more'});
            o.one = {Z: await visit(out, ctxUrl(app, Z), 'home-on-one'), Y: await visit(out, ctxUrl(app, Y))};
            o.add2 = await add(page, {title: 'I1230 conference', url: 'https://example.org/conf', label: 'Register'});
            o.two = await visit(out, ctxUrl(app, Z), 'home-on-two');
            await signIn(page, `${Y}mgr`, {contextPath: Y});
            await openTab(page, webUrl(app, Y));
            o.addY = await add(page, {title: 'I1230 plain', url: 'https://example.org/plain', label: 'Go'});
            o.Yone = await visit(out, ctxUrl(app, Y), 'home-off-one');
            // the button of slide 1, followed to an address outside the install
            await out.route(/^https?:\/\/example\.org\//, (r) => r.fulfill({status: 200, contentType: 'text/html', body: '<title>outside</title><h1>Outside</h1>'}));
            await visit(out, ctxUrl(app, Z));
            await out.locator('.highlights .swiper-slide-button').first().click(); await out.waitForURL(/example\.org/, {timeout: T}).catch(() => {});
            o.followed = out.url();
            // every page the home page links to, one level further for the pages themselves
            await visit(out, ctxUrl(app, Z));
            const origin = app.baseURL, seen = {}, links = () => out.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.href));
            const keep = (u) => u.startsWith(`${origin}/index.php/${Z}`) && !/signOut|setLocale|\/download|gateway|\/pdf|\$\$\$/i.test(u);
            const queue = [...new Set((await links()).filter(keep).map((u) => u.replace(/#.*/, '')))];
            const extra = {ojs: ['/issue/current', '/issue/archive', '/catalog/category/cat', `/article/view/${o['sub-Z']}`], omp: ['/catalog', '/catalog/category/cat', '/catalog/series/ser', `/catalog/book/${o['sub-Z']}`], ops: ['/preprints', '/preprints/category/cat', `/preprint/view/${o['sub-Z']}`]}[app.name];
            for (const p of [...extra, '/about', '/about/submissions', '/about/editorialMasthead', '/about/privacy', '/about/contact', '/information/readers', '/announcement', '/search', '/login', '/user/register', '/user/lostPassword', '/no-such-page']) queue.push(ctxUrl(app, Z, p));
            for (const u of queue) {
                const key = bare(u).replace(`/index.php/${Z}`, '') || '/';
                if (seen[key] || Object.keys(seen).length > 45) continue;
                const h = await visit(out, u).catch((e) => ({error: flat(e.message, 100)}));
                seen[key] = `${h.status ?? h.error} ${h.carousels}`;
            }
            o.pages = seen;
        } finally { await close(); await closeOut(); put('home', o); }
    });

    // Rule 2's far ends: the homepage image as the header's background, additional content, and on OJS every "Journal Content Organization" box
    await part('blocks', async () => {
        const t = tag('u11i30b'), o = {context: t};
        await app.api.createContext({tag: t, context: {name: `I1230 blocks ${t}`, description: {en: '<p>The I1230 summary text.</p>'}},
            additionalHomeContent: '<p>The I1230 additional content.</p>', ...(isOjs ? {issues: [{volume: 1, number: '1', year: 2026, published: true}]} : {}),
            users: [{username: `${t}mgr`, roles: ['manager']}, {username: `${t}au`, roles: ['author']}], categories: [{path: 'cat', title: 'I1230 Category'}],
            enableAnnouncements: true, numAnnouncementsHomepage: 3, announcements: [{title: {en: 'I1230 announcement'}, descriptionShort: {en: '<p>Short.</p>'}, description: {en: '<p>Long.</p>'}}],
            homepageImage: {file: 'profile-image-400.png', altText: 'I1230 homepage image'}, ...(isOmp ? {displayFeaturedBooks: true, displayNewReleases: true} : {}),
            themeOptions: {useHomepageImageAsHeader: true, [{ojs: 'showDescriptionInJournalIndex', omp: 'showDescriptionInPressIndex', ops: 'showDescriptionInServerIndex'}[app.name]]: true, ...(isOjs ? {journalContentOrganization: [1, 2, 3]} : {})}});
        await app.api.createSubmission({tag: `${t}s`, context: t, submitter: `${t}au`, title: `I1230 work ${t}`, published: true, categories: ['cat'], ...(isOmp ? {featured: [{in: 'catalog'}], newRelease: [{in: 'catalog'}]} : {})});
        const {page, close} = await launch(app), {page: out, close: closeOut} = await launch(app);
        try {
            await signIn(page, `${t}mgr`, {contextPath: t});
            await openTab(page, webUrl(app, t));
            o.add = await add(page, {title: 'I1230 slide', url: 'https://example.org/b', label: 'Go'});
            o.home = await visit(out, ctxUrl(app, t), 'blocks-home');
            o.headerImage = await out.evaluate(() => [...document.querySelectorAll('header, header *')].map((e) => getComputedStyle(e).backgroundImage).filter((b) => /url\(/.test(b)).slice(0, 3));
        } finally { await close(); await closeOut(); put('blocks', o); }
    });

    let R = null;
    const rolesContext = async () => {
        if (R) return R;
        const t = tag('u11i30r');
        const users = [{username: `${t}mgr`, roles: ['manager']}, {username: `${t}desk`, roles: ['desk']}];
        if (!isOps) users.push({username: `${t}ed`, roles: ['editor']}, {username: `${t}pe`, roles: ['productionEditor']});
        if (isOjs) users.push({username: `${t}sub`, roles: ['subscriptionManager']});
        users.push({username: `${t}se`, roles: ['sectionEditor']}, {username: `${t}au`, roles: ['author']}, {username: `${t}rd`, roles: ['reader']});
        if (!isOps) users.push({username: `${t}as`, roles: ['copyeditor']}, {username: `${t}rv`, roles: ['externalReviewer']});
        await app.api.createContext({tag: t, context: {name: `I1230 roles ${t}`}, users, customRoles: [{key: 'desk', level: 'manager', name: 'Desk manager', abbrev: 'DM'}]});
        note(`I1230 ${app.name}: scratch context ${t}: ${users.map((u) => u.username.replace(t, '')).join(', ')} (desk = a manager-level role with "Permit changes to Settings" unticked)`);
        return (R = t);
    };

    await part('roles', async () => {
        const t = await rolesContext(), o = {context: t};
        const {page, close} = await launch(app), {page: out, close: closeOut} = await launch(app);
        try {
            for (const who of ['mgr', ...(isOps ? [] : ['ed', 'pe']), 'admin']) {
                const w = (o[who] = {});
                await signIn(page, who === 'admin' ? 'admin' : `${t}${who}`, who === 'admin' ? undefined : {contextPath: t});
                w.tab = await openTab(page, webUrl(app, t));
                await snap(page, `roles-${who}-tab`); w.arrived = await panel(page);
                w.add = await add(page, {title: `By ${who}`, url: `https://example.org/${who}`, label: 'Go'});
                w.add2 = await add(page, {title: `Second ${who}`, url: `https://example.org/${who}2`, label: 'Go'});
                await openPanel(page, row(page, `By ${who}`).getByRole('button', {name: 'Edit', exact: true}));
                await fillPanel(page, {label: 'Go now'});
                w.edit = await pressFor(page, save(page)); w.afterEdit = await panel(page);
                await list(page).getByRole('button', {name: 'Order', exact: true}).click(); await idle(page);
                await page.getByRole('button', {name: `Increase position of Second ${who}`, exact: true}).click(); await idle(page);
                w.order = await pressFor(page, list(page).getByRole('button', {name: 'Save Order', exact: true}));
                w.afterOrder = (await panel(page)).rows; await snap(page, `roles-${who}-ordered`);
                w.home = (await visit(out, ctxUrl(app, t))).slides.map((s) => `${s.title}|${s.button}`);
                for (const title of [`By ${who}`, `Second ${who}`]) {
                    await row(page, title).getByRole('button', {name: 'Delete', exact: true}).click(); await dialog(page).waitFor({timeout: T});
                    (w.deletes ||= []).push({asks: await openDialogText(page), ...(await pressFor(page, dialog(page).getByRole('button', {name: 'Yes', exact: true})))});
                }
                await openTab(page, webUrl(app, t)); w.reloaded = await panel(page);
                w.homeAfter = (await visit(out, ctxUrl(app, t))).carousels;
            }
            for (const who of ['desk', ...(isOjs ? ['sub'] : []), 'se', 'au', 'rd', ...(isOps ? [] : ['as', 'rv'])]) {
                await signIn(page, `${t}${who}`, {contextPath: t}); await idle(page);
                const w = (o[who] = {landed: bare(page.url())});
                w.menu = await page.locator('nav').allInnerTexts().then((a) => flat(a.join(' | '), 500));
                await snap(page, `roles-${who}-landing`);
                w.tab = await openTab(page, webUrl(app, t)); w.url = bare(page.url());
                w.text = flat(await page.locator('.pkp_structure_main, main').first().innerText().catch(() => ''), 200);
                await snap(page, `roles-${who}-settings`);
            }
        } finally { await close(); await closeOut(); put('roles', o); }
    });

});
