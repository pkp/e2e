// U60 on stable-3_5_0, claim check, chunk K3: Administration > Site Settings > "Appearance" > "Theme" and "Setup", and what
// each does on the site's, a journal's and the editorial pages (Rules 17 to 21; register A5, A6, A9, OMP1; notes q9, q10).
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U60-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=look \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U60-stable-3_5_0/K3/k3.js
//   (omp, ops alike; one PART per call; then all again under PROBE_RUN=s2; one part per app at a time, since the compiled
//   style sheets and public/site are the checkout's and every installation of it shares them)
//   PART=read     both tabs field by field in English and French, a journal's "Theme" beside the site's, the site's pages as
//                 installed, and Site Settings typed by one account per permission level
//        look     "Typography" and "Colour": the site's pages, two journals, the editorial screens; a journal's own theme
//        quiet    Rule 17a: the home-page fields changed one at a time, the site's pages compared
//        cache    Rule 17b: browsers that opened the site before a "Theme" save (about 7 minutes: it waits for an old sheet;
//                 AGES=young alone takes two)
//        logo     "Logo" with and without a Site Name, in one language and in two, without "Alternate text", removed
//        footer   "Page Footer" in one language and in two, its toolbar, a journal's own, one account per permission level
//        sidebar  "Sidebar": the blocks of the site's plugins, order, a disabled plugin
//        css      "Site style sheet": refused files, every kind of public page, a journal made on "Create Journal", a journal's
//                 own sheet beside it, the editorial screens, another file in its place, "Remove"
//        old      A6's journal half: a journal's own sheet, logo, homepage image, thumbnail and favicon removed, their old addresses
//        leave    unsaved changes on the way out, "Restore Original"
// Every part seeds its own journal on the fleet and then drives an installation of its own (the kit's ownServer(): the site
// is one record every agent shares). It takes the app lock itself for the seeding and the copy, so run it without
// bin/app-lock.sh. css makes its journal with ../../U59-stable-3_5_0/K1/lib.js. The other-theme half of "Theme" (a second
// theme in the list, "Default Theme" unticked) is ../../U10-stable-3_5_0/K2/theme.js with PART=site REPS=1, under the lock
// `exclusive`. No assertions: facts in <part>-facts-<run>-<app>.json.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, ownServer, rawKeys} = kit;

const PART = process.env.PART;
const T = 30_000;
const ROOT = path.resolve(__dirname, '../../../../../../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s === null || s === undefined ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const bare = (u) => (u === null || u === undefined ? u : String(u).trim().replace(/^https?:\/\/[^/]+/, ''));

// ---- the app lock, held for the seeding and the copy only ------------------------------------------------------------
const takeLock = (name) => new Promise((resolve, reject) => {
    const h = spawn('bin/app-lock.sh', ['shared', name, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) resolve(() => new Promise((done) => { h.on('exit', () => done()); h.stdin.end(); })); });
});

// ---- files -------------------------------------------------------------------------------------------------------------
const crc = (buf) => { let c = ~0; for (const b of buf) { c ^= b; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1; } return ~c >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
const png = (w, h, rgb) => {
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
    const row = Buffer.concat([Buffer.from([0]), ...Array.from({length: w}, () => Buffer.from(rgb))]);
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(Buffer.concat(Array.from({length: h}, () => row)))), chunk('IEND', Buffer.alloc(0))]);
};
const css = (name, colour, v) => ({name, mimeType: 'text/css', buffer: Buffer.from(`h1, h2, h3, h4 { color: ${colour}; }\nhtml { --k3-site: ${v}; }\n`)});
const F = {
    logo: {name: 'k3-logo.png', mimeType: 'image/png', buffer: png(240, 60, [20, 120, 40])},
    tall: {name: 'k3-tall.png', mimeType: 'image/png', buffer: png(800, 160, [120, 20, 40])},
    logoFr: {name: 'k3-logo-fr.png', mimeType: 'image/png', buffer: png(200, 50, [20, 40, 160])},
    jLogo: {name: 'k3-journal.png', mimeType: 'image/png', buffer: png(180, 50, [200, 140, 0])},
    red: css('k3-red.css', 'rgb(255, 0, 0)', 1), green: css('k3-green.css', 'rgb(0, 128, 0)', 2), upper: css('K3-UPPER.CSS', 'rgb(255, 0, 0)', 3),
    jSheet: {name: 'k3-journal.css', mimeType: 'text/css', buffer: Buffer.from('h1, h2, h3, h4 { color: rgb(0, 0, 255); }\nhtml { --k3-journal: 1; }\n')},
    txt: {name: 'k3-notes.txt', mimeType: 'text/plain', buffer: Buffer.from('not a sheet')}, png: {name: 'k3-not-a-sheet.png', mimeType: 'image/png', buffer: png(10, 10, [0, 0, 255])},
};

/** One account per permission level (users.md); the app enrols some of them only. */
const LEVELS = {
    ojs: ['manager.maya', 'editor.diana', 'sectioneditor.ana', 'copyeditor.carla', 'reviewer.julia', 'author.alex', 'reader.rosa'],
    omp: ['manager.maya', 'editor.diana', 'sectioneditor.ana', 'copyeditor.carla', 'reviewer.julia', 'author.alex', 'reader.rosa'],
    ops: ['manager.maya', 'sectioneditor.ana', 'assistant.rita', 'author.alex', 'reader.rosa'],
};

// ---- a public page ------------------------------------------------------------------------------------------------------
const pub = (page) => page.evaluate(() => {
    const cs = (el, p) => (el ? getComputedStyle(el)[p] : null);
    const txt = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : null);
    const cut = (u) => (u ? u.trim().replace(/^https?:\/\/[^/]+/, '') : u);
    const q = (s) => document.querySelector(s);
    const head = q('.pkp_structure_head'), sn = q('.pkp_site_name'), a = sn && sn.querySelector('a'), img = sn && sn.querySelector('img'), main = q('.pkp_structure_main'), side = q('.pkp_structure_sidebar');
    const links = [...document.querySelectorAll('link[rel=stylesheet]')].map((l) => cut(l.getAttribute('href') || ''));
    const root = getComputedStyle(document.documentElement);
    const foot = q('.pkp_footer_content');
    return {
        url: cut(location.href), title: document.title, lang: document.documentElement.lang, bodyClass: document.body.className,
        head: head ? {bg: cs(head, 'backgroundColor'), name: cs(a, 'color'), nameFont: cs(a, 'fontFamily'), menu: cs(q('.pkp_navigation_user a, .pkp_navigation_primary a'), 'color')} : null,
        name: sn ? {href: a ? cut(a.getAttribute('href')) : null, text: txt(a), cls: a ? a.className : null, img: img ? {src: cut(img.getAttribute('src')), alt: img.getAttribute('alt'), shown: [img.width, img.height], loaded: img.naturalWidth > 0} : null} : null,
        fonts: {body: cs(document.body, 'fontFamily'), heading: cs(q('.pkp_structure_main h1, .pkp_structure_main h2, .pkp_structure_main h3'), 'fontFamily')},
        headings: [...document.querySelectorAll('.pkp_structure_main h1, .pkp_structure_main h2, .pkp_structure_main h3')].slice(0, 5).map((h) => `${h.tagName} ${txt(h).slice(0, 40)}: ${cs(h, 'color')}`),
        h1: [...document.querySelectorAll('h1')].map((h) => `${txt(h)} [${h.className}]`).slice(0, 3),
        links, siteSheet: links.filter((l) => /public\/site\//.test(l)), siteVar: root.getPropertyValue('--k3-site').trim() || null, journalVar: root.getPropertyValue('--k3-journal').trim() || null,
        footer: txt(foot), footerHtml: foot ? foot.innerHTML.replace(/\s+/g, ' ').trim().slice(0, 300) : null,
        sidebar: side ? [...side.querySelectorAll('.pkp_block')].map((b) => b.className.replace('pkp_block ', '')) : null,
        mainText: main ? txt(main).slice(0, 1500) : null, mainHtml: main ? main.innerHTML.replace(/value="[0-9a-f]{32,}"/g, '').replace(/\s+/g, ' ').length : null,
        bodyText: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 160),
    };
});
const SITE = {home: '', login: '/login', register: '/user/register', lost: '/login/lostPassword', privacy: '/about/privacy', system: '/about/aboutThisPublishingSystem'};

forEachApp(async (app) => {
    const facts = (k, v) => { record(`${PART}-facts`, {[k]: v}, {merge: true}); console.log(`[k3 ${app.name} ${PART}] ${new Date().toTimeString().slice(0, 8)} ${k}`); };
    const isOMP = app.name === 'omp';
    const release = await takeLock(app.name);
    const J = tag('u60vk3');
    let own, item = null;
    try {
        const users = [{username: `${J}m`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'}, {username: `${J}a`, roles: ['author'], givenName: 'Ada', familyName: 'Author'}];
        await app.api.createContext({tag: J, context: {name: `K3 Journal ${J}`, acronym: 'K3J'}, users});
        if (PART === 'css') {
            const shared = {tag: `${J}s`, context: J, submitter: `${J}a`, title: `K3 item ${J}`, published: true};
            item = (await app.api.createSubmission({...shared, ...{
                ojs: {galleys: [{label: 'PDF', locale: 'en', file: 'article.pdf'}, {label: 'HTML', locale: 'en', file: 'article.html'}]},
                omp: {publicationFormats: [{name: 'PDF', file: 'article.pdf'}, {name: 'HTML', file: 'article.html'}]},
                ops: {galleys: [{label: 'PDF', locale: 'en', file: 'preprint.pdf'}, {label: 'HTML', locale: 'en', file: 'preprint.html'}]},
            }[app.name]})).submissionId;
        }
        own = await ownServer(app);
    } finally { await release(); }
    const me = own.app;
    const logFrom = fs.statSync(own.logFile).size; // the log is named by port: an earlier run's lines stand before
    const at = (ctx, p = '', locale = 'en') => me.url(`/index.php/${ctx}/${locale}${p}`);
    const {page, close} = await launch(me);
    const V = await launch(me), vis = V.page; // a visitor; the kit's browser keeps its cache between the loads
    const asked = [];
    page.on('dialog', (d) => { asked.push(`${d.type()}: ${flat(d.message(), 200)}`); (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}); });
    const snap = async (p, name, extra = {}) => { const s = await screen(p).catch((e) => ({error: flat(e.message)})); record(`${PART}-${name}`, {...extra, screen: s}); await shot(p, `${PART}-${name}`).catch(() => {}); return s; };
    const step = async (name, fn) => { const o = {}; try { await fn(o); } catch (e) { o.ERR = flat(e.stack || e.message, 900); await snap(page, `ERR-${name}`).catch(() => {}); } facts(name, o); return o; };
    const visitOn = async (p, url, name) => {
        let status = null; try { const r = await p.goto(url); status = r ? r.status() : null; } catch (e) { status = flat(e.message, 120); }
        await idle(p).catch(() => {}); await p.evaluate(() => document.fonts && document.fonts.ready.then(() => 1)).catch(() => {});
        const d = await pub(p).catch((e) => ({error: flat(e.message)})); if (name) await snap(p, name, {status, pub: d}); return {status, ...d};
    };
    const visit = (url, name) => visitOn(vis, url, name);
    /** A browser that never opened the site. */
    const fresh = async (fn) => { const b = await launch(me); try { return await fn(b.page); } finally { await b.close(); } };
    const freshLook = (url, name) => fresh((p) => visitOn(p, url, name));
    /** An editorial screen, as whoever is signed in on `page`. */
    const editorial = async (url, name) => {
        const r = await page.goto(url); await idle(page);
        const d = await page.evaluate(() => { const h = document.querySelector('header, .app__header'), h1 = document.querySelector('h1'), cut = (u) => (u || '').replace(/^https?:\/\/[^/]+/, ''), links = [...document.querySelectorAll('link[rel=stylesheet]')].map((l) => cut(l.getAttribute('href'))); return {url: cut(location.href), links, siteSheet: links.filter((l) => /public\/site\//.test(l)), siteVar: getComputedStyle(document.documentElement).getPropertyValue('--k3-site').trim() || null, headerBg: h ? getComputedStyle(h).backgroundColor : null, headerText: h ? h.innerText.replace(/\s+/g, ' ').trim().slice(0, 120) : null, headerImgs: h ? [...h.querySelectorAll('img')].map((i) => cut(i.getAttribute('src'))) : [], h1: h1 ? `${h1.innerText.trim().slice(0, 60)}: ${getComputedStyle(h1).color}` : null, font: getComputedStyle(document.body).fontFamily}; });
        d.status = r && r.status(); if (name) await snap(page, name, {editorial: d}); return d;
    };
    const as = async (user, ctx) => { await signOut(page).catch(() => {}); await signIn(page, user, ctx ? {contextPath: ctx} : {}); await idle(page); };
    /** Another journal-side or site form of the version's own page objects. */
    const {SiteSettingsPage} = require('../../../pages/SiteSettingsPages.js');
    const {SitePluginsPage} = require('../../../pages/PluginsPages.js');
    const site = new SiteSettingsPage(page);

    // ---- the two tabs, by CSS (their ids are the version's) -----------------------------------------------------------
    const openSide = async (base, side) => { // base: the site's or a journal's settings page
        await page.goto('about:blank'); await page.goto(base); await idle(page);
        await page.locator('#appearance-button').first().click(); await idle(page);
        await page.locator('#appearance').getByRole('tab').nth(side === 'theme' ? 0 : 1).click(); await idle(page); await sleep(500);
    };
    const siteUrl = (locale = 'en') => at('index', '/admin/settings', locale);
    const webUrl = (ctx, locale = 'en') => at(ctx, '/management/settings/website', locale);
    const themeForm = () => page.locator('#appearance form').filter({has: page.locator('input[name="typography"]')}).first();
    const setupForm = (prefix = 'siteAppearance') => page.locator('form').filter({has: page.locator(`[id^="${prefix}-"]`)}).first();
    const fields = (root) => root.evaluate((r) => {
        const txt = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : null), vis = (e) => e && e.offsetParent !== null;
        return {buttons: [...r.querySelectorAll('button')].filter(vis).map((b) => (txt(b) || b.getAttribute('aria-label')) + (b.disabled ? ' (disabled)' : '')), fields: [...r.querySelectorAll('.pkpFormField')].filter((f) => !f.parentElement.closest('.pkpFormField')).map((f) => ({
            label: txt(f.querySelector('.pkpFormFieldLabel, legend, label')), description: txt(f.querySelector('.pkpFormField__description')), shown: vis(f), required: !!f.querySelector('.pkpFormFieldLabel__required'),
            options: [...f.querySelectorAll('input[type=radio], input[type=checkbox]')].map((i) => `${i.checked ? '[x]' : '[ ]'} ${i.name}=${i.value}: ${txt(i.closest('label'))}`),
            selects: [...f.querySelectorAll('select')].map((s) => ({chosen: s.selectedIndex >= 0 ? s.options[s.selectedIndex].text.trim() : null, options: [...s.options].map((o) => o.text.trim())})),
            boxes: [...f.querySelectorAll('input:not([type=radio]):not([type=checkbox]):not([type=hidden]):not([type=file]):not([type=submit])')].filter(vis).map((i) => i.value),
            text: txt(f).slice(0, 400)}))};
    });
    const save = async (form) => {
        const w = page.waitForResponse((r) => r.request().method() !== 'GET' && /\/api\/v1\/(site|contexts)/.test(r.url()), {timeout: 15_000}).catch(() => null);
        await form.getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w;
        const saved = await page.locator('[role="status"]').filter({hasText: /^\s*Saved\s*$/}).first().waitFor({timeout: 6000}).then(() => true).catch(() => false); await idle(page);
        const errors = (await form.locator('.pkpFieldError').allInnerTexts().catch(() => [])).map((x) => flat(x));
        const bar = (await page.locator('.pkpFormPage__footer').allInnerTexts().catch(() => [])).map((x) => flat(x)).filter(Boolean);
        return {status: r ? r.status() : 'nothing sent', url: r ? bare(r.url()) : null, saved, ...(saved ? {} : {errors, bar, notices: (await screen(page)).notices, sent: r ? flat(r.request().postData(), 300) : null, body: r ? flat(await r.text().catch(() => ''), 300) : null})};
    };
    const colourBox = () => themeForm().locator('.pkpFormField--color input').first();
    const typeColour = async (hex) => { const b = colourBox(); await b.click(); await b.fill(hex); await b.press('Enter'); await b.blur(); await sleep(400); return b.inputValue(); };
    const typo = (v) => themeForm().locator(`input[name="typography"][value="${v}"]`).check();
    const themeState = async () => ({colour: await colourBox().inputValue(), typography: await themeForm().locator('input[name="typography"]:checked').inputValue()});
    // ---- upload boxes
    const ctl = (field, locale, prefix = 'siteAppearance') => page.locator(`[id="${prefix}-${field}-control${locale ? `-${locale}` : ''}"]`);
    const boxState = (field, locale, prefix) => ctl(field, locale, prefix).evaluate((el) => {
        const root = el.closest('.pkpFormField'), vis = (e) => e && e.offsetParent !== null, txt = (e) => e.innerText.replace(/\s+/g, ' ').trim(), cut = (u) => (u || '').replace(/^https?:\/\/[^/]+/, ''), img = root.querySelector('img');
        return {text: txt(root).slice(0, 300), buttons: [...root.querySelectorAll('button')].filter(vis).map(txt), alt: [...root.querySelectorAll('input[type=text]')].map((i) => i.value), img: img ? cut(img.getAttribute('src')) : null, links: [...root.querySelectorAll('a[href]')].filter(vis).map((a) => `${txt(a)} -> ${cut(a.getAttribute('href'))}`)};
    }).catch((e) => ({absent: flat(e.message, 100)}));
    const upload = async (field, locale, file, prefix = 'siteAppearance') => {
        const w = page.waitForResponse((r) => /temporaryFiles/.test(r.url()) && r.request().method() === 'POST', {timeout: 6000}).catch(() => null);
        await page.locator(`[id="${prefix}-${field}-hiddenFileId${locale ? `-${locale}` : ''}"]`).setInputFiles(file); const r = await w; await sleep(1000); await idle(page);
        return {sent: r ? r.status() : 'nothing sent', box: await boxState(field, locale, prefix)};
    };
    const inBox = async (field, locale, name) => { await ctl(field, locale).locator('xpath=ancestor-or-self::*[contains(concat(" ",normalize-space(@class)," ")," pkpFormField ")][1]').getByRole('button', {name, exact: true}).filter({visible: true}).first().click(); await sleep(500); return boxState(field, locale); };
    const altText = (locale = 'en', prefix = 'siteAppearance', field = 'pageHeaderTitleImage') => ctl(field, locale, prefix).locator('input[type="text"], textarea').first();
    const french = async (prefix = 'siteAppearance') => { const b = setupForm(prefix).locator('.pkpFormLocales button').filter({hasText: /French|fran/i}).first(); if ((await b.count()) && !(await ctl('pageFooter', 'fr_CA', prefix).isVisible().catch(() => false))) { await b.click(); await sleep(600); } return b.count(); };
    // ---- "Page Footer"
    const ready = (id) => page.waitForFunction((i) => window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized, id, {timeout: T});
    const typeFooter = async (text, locale = 'en', prefix = 'siteAppearance') => {
        const id = `${prefix}-pageFooter-control-${locale}`; await ready(id); await page.locator(`[id="${id}_ifr"]`).contentFrame().locator('body').click();
        await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Delete'); if (text) await page.keyboard.type(text); await sleep(300); return footerValue(locale, prefix);
    };
    const footerValue = async (locale = 'en', prefix = 'siteAppearance') => { const id = `${prefix}-pageFooter-control-${locale}`; await ready(id).catch(() => {}); return page.evaluate((i) => (window.tinymce && window.tinymce.get(i) ? window.tinymce.get(i).getContent() : null), id); };
    // ---- "Sidebar"
    const sidebar = () => page.locator('input[name="sidebar"]').evaluateAll((els) => els.map((e) => `${e.checked ? '[x]' : '[ ]'} ${e.value}: ${(e.closest('.pkpFormField--options__option, label') || e.parentElement).innerText.replace(/\s+/g, ' ').trim()}`));

    const shortLook = (p) => ({status: p.status, head: p.head, fonts: p.fonts});
    const shortName = (p) => ({status: p.status, url: p.url, title: p.title, name: p.name, h1: p.h1});
    const sitePages = async (prefix, pick, {keep = ['home', 'login']} = {}) => { const o = {}; for (const [k, p] of Object.entries(SITE)) o[k] = pick(await visit(at('index', p), keep.includes(k) ? `${prefix}-site-${k}` : null)); o.homeFr = pick(await visit(at('index', '', 'fr_CA'), keep.includes('homeFr') ? `${prefix}-site-home-fr` : null)); o.loginFr = pick(await visit(at('index', '/login', 'fr_CA'), null)); return o; };
    const journals = async (prefix, pick) => ({seeded: pick(await visit(at(me.contextPath), `${prefix}-seeded-home`)), scratch: pick(await visit(at(J), `${prefix}-scratch-home`)), scratchLogin: pick(await visit(at(J, '/login'), null)), scratchAbout: pick(await visit(at(J, '/about'), null))});
    const siteName = async (name) => { await site.goto(); const f = await site.settings(); await f.siteName('en').fill(name); const r = await f.pressSave(); await idle(page); return r.status(); };

    /** Without a statement the site's Privacy Statement page is a bare 404. */
    const statement = () => step('statement', async (o) => { await site.goto(); const f = await site.information(); await f.typeRich(f.privacyId('en'), 'K3 site privacy sentence.'); o.save = (await f.pressSave()).status(); await idle(page); });

    /** A server of an earlier run on the same port leaves its compiled sheets, colour included, in the checkout's cache: an unchanged "Theme" save deletes them. */
    const ownSheets = () => step('own-sheets', async (o) => { await openSide(siteUrl(), 'theme'); o.state = await themeState(); o.save = await save(themeForm()); });

    const PARTS = {
        async read() {
            await as('admin');
            await ownSheets();
            for (const [k, l] of [['en', 'en'], ['fr', 'fr_CA']]) await step(`tabs-${k}`, async (o) => {
                await openSide(siteUrl(l), 'theme'); await snap(page, `theme-${k}`); o.theme = await fields(themeForm()); o.themeKeys = await rawKeys(page);
                o.sideTabs = (await page.locator('#appearance').getByRole('tab').allInnerTexts()).map((x) => flat(x));
                if (k === 'en') { await loc(page, 'Site Settings > Appearance > Theme: the "Theme" list', themeForm().locator('select[name="themePluginPath"]')); await loc(page, 'Site Settings > Appearance > Theme: the "Colour" code', colourBox()); }
                await openSide(siteUrl(l), 'setup'); await snap(page, `setup-${k}`); o.setup = await fields(setupForm()); o.setupKeys = await rawKeys(page); o.sidebar = await sidebar(); o.footers = {en: await footerValue('en'), fr: await footerValue('fr_CA')};
                o.toolbar = await ctl('pageFooter', 'en').evaluate((el) => [...el.closest('.pkpFormField').querySelectorAll('.tox-toolbar button, .tox-toolbar__primary button, .tox-tbtn')].map((b) => b.getAttribute('aria-label') || b.title).filter((x, i, a) => x && a.indexOf(x) === i)).catch((e) => flat(e.message));
                if (k === 'en') { for (const f of ['pageHeaderTitleImage-hiddenFileId-en', 'pageFooter-control-en_ifr', 'styleSheet-hiddenFileId']) await loc(page, `Site Settings > Appearance > Setup: ${f}`, page.locator(`[id="siteAppearance-${f}"]`)); await french(); o.frenchOpen = await fields(setupForm()); await snap(page, 'setup-en-french-boxes'); }
            });
            await step('site-pages', async (o) => { o.pages = await sitePages('base', (p) => ({status: p.status, head: p.head, name: p.name, fonts: p.fonts, footer: p.footer, sidebar: p.sidebar, siteSheet: p.siteSheet, h1: p.h1}), {keep: ['home', 'login', 'homeFr', 'system']}); });
            await step('journal-theme', async (o) => { await as(`${J}m`, J); await openSide(webUrl(J), 'theme'); await snap(page, 'journal-theme'); o.scratch = await fields(themeForm()); await as('manager.maya', me.contextPath); await openSide(webUrl(me.contextPath), 'theme'); o.seeded = await fields(themeForm()); });
            await step('levels', async (o) => { for (const u of [...LEVELS[app.name], `${J}m`]) { await as(u); const r = await page.goto(siteUrl()).catch(() => null); await idle(page); const s = await snap(page, `level-${u.replace(J, 'scratch')}`); o[u.replace(J, 'scratch')] = {status: r && r.status(), url: bare(page.url()), title: s.title, text: flat(s.text && s.text.main, 120), appearance: await page.locator('#appearance-button').count()}; } await signOut(page); await page.goto(siteUrl()); await idle(page); o.signedOut = {url: bare(page.url()), appearance: await page.locator('#appearance-button').count()}; await snap(page, 'level-signed-out'); });
        },

        async look() {
            await as('admin');
            await ownSheets();
            await statement();
            await step('before', async (o) => { await openSide(siteUrl(), 'theme'); o.state = await themeState(); o.site = await sitePages('before', shortLook); o.journals = await journals('before', shortLook); o.admin = await editorial(siteUrl(), 'before-admin'); });
            for (const [n, t, c] of [['lato', 'lato', '#8B0000'], ['pair', 'notoSerif_notoSans', '#FFFF00'], ['serif', 'notoSerif', '00FF00']]) await step(n, async (o) => {
                await openSide(siteUrl(), 'theme'); await typo(t); o.typed = await typeColour(c); o.save = await save(themeForm()); o.samePage = await themeState(); await snap(page, `${n}-saved`); await openSide(siteUrl(), 'theme'); o.reloaded = await themeState();
                await fresh(async (p) => { o.site = {}; for (const [k, a] of Object.entries(SITE)) o.site[k] = shortLook(await visitOn(p, at('index', a), ['home', 'login'].includes(k) ? `${n}-site-${k}` : null)); o.site.homeFr = shortLook(await visitOn(p, at('index', '', 'fr_CA'))); o.seeded = shortLook(await visitOn(p, at(me.contextPath), `${n}-seeded`)); o.scratch = shortLook(await visitOn(p, at(J), `${n}-scratch`)); });
                if (n === 'lato') o.editorial = {site: await editorial(siteUrl(), 'lato-admin'), dashboard: await editorial(at(me.contextPath, '/dashboard/editorial'))};
            });
            await step('journal-own', async (o) => { // the same two fields on a journal: it changes alone, and keeps them over the site's next save
                await as(`${J}m`, J); await openSide(webUrl(J), 'theme'); await typo('lato'); await typeColour('#123456'); o.save = await save(themeForm()); const look = async (k) => { o[k] = {site: shortLook(await freshLook(at('index'), `own-${k}-site`)), scratch: shortLook(await freshLook(at(J), `own-${k}-scratch`)), seeded: shortLook(await freshLook(at(me.contextPath)))}; };
                await look('saved'); await as('admin'); await openSide(siteUrl(), 'theme'); await typo('notoSans'); await typeColour('#1E6292'); o.siteSave = await save(themeForm()); await look('afterSite'); await openSide(webUrl(J), 'theme'); o.journalTab = await themeState();
            });
        },

        async quiet() {
            await as('admin');
            await ownSheets();
            await step('text', async (o) => { await site.goto(); const f = await site.information(); await f.typeRich(f.aboutId('en'), 'K3 about the site sentence.'); await f.typeRich(f.privacyId('en'), 'K3 site privacy sentence.'); o.save = (await f.pressSave()).status(); await idle(page); });
            const view = (p) => ({text: p.mainText, html: p.mainHtml, head: p.head, name: p.name, fonts: p.fonts, footer: p.footer, sidebar: p.sidebar, bodyClass: p.bodyClass, links: p.links.length});
            const look = async (n) => { const o = {}; await fresh(async (p) => { for (const k of ['home', 'login', 'privacy', 'register']) o[k] = view(await visitOn(p, at('index', SITE[k]), ['home', 'login'].includes(k) ? `${n}-${k}` : null)); o.journal = view(await visitOn(p, at(J), `${n}-journal`)); }); return o; };
            let before; await step('before', async (o) => { before = o.look = await look('before'); });
            let list = []; await step('fields', async (o) => { await openSide(siteUrl(), 'theme'); list = o.list = await themeForm().locator('input[type=checkbox], input[type=radio]').evaluateAll((e) => e.filter((i) => i.name !== 'typography').map((i) => ({type: i.type, name: i.name, value: i.value, checked: i.checked, label: i.closest('label') ? i.closest('label').innerText.replace(/\s+/g, ' ').trim() : ''}))); });
            const todo = list.filter((i) => !(i.type === 'radio' && i.checked));
            for (const [n, i] of todo.entries()) await step(`field-${i.name}-${i.value}`, async (o) => { // one at a time, the earlier ones left changed
                await openSide(siteUrl(), 'theme'); const b = themeForm().locator(`input[name="${i.name}"][value="${i.value}"]`); o.label = i.label; await b.click(); o.save = await save(themeForm()); o.samePage = await b.isChecked(); await openSide(siteUrl(), 'theme'); o.reloaded = await themeForm().locator(`input[name="${i.name}"][value="${i.value}"]`).isChecked(); await snap(page, `f${n}-tab`);
                const now = await look(`f${n}`); o.same = Object.fromEntries(Object.keys(now).map((k) => [k, JSON.stringify(now[k]) === JSON.stringify(before[k])])); o.differs = Object.fromEntries(Object.keys(now).filter((k) => !o.same[k]).map((k) => [k, Object.keys(now[k]).filter((x) => JSON.stringify(now[k][x]) !== JSON.stringify(before[k][x])).map((x) => [x, before[k][x], now[k][x]])]));
            });
        },

        async cache() {
            const bg = (p) => p.evaluate(() => ({bg: getComputedStyle(document.querySelector('.pkp_structure_head')).backgroundColor, font: getComputedStyle(document.body).fontFamily.split(',')[0]}));
            const sheets = []; const watch = (p, who) => p.on('response', (r) => { if (/css\?name=stylesheet/.test(r.url())) sheets.push({who, at: new Date().toISOString().slice(11, 19), status: r.status(), url: bare(r.url()), lastModified: r.headers()['last-modified'] || null, cacheControl: r.headers()['cache-control'] || null, expires: r.headers().expires || null}); });
            const colour = async (c, t) => { await openSide(siteUrl(), 'theme'); await typo(t); await typeColour(c); const r = await save(themeForm()); return {status: r.status, saved: r.saved, at: Date.now()}; };
            await as('admin');
            await ownSheets();
            for (const [age, secs, c, t] of [['old', 200, '#8B0000', 'lato'], ['young', 0, '#006400', 'notoSans']].filter(([n]) => (process.env.AGES || 'old,young').includes(n))) await step(age, async (o) => {
                const A = await launch(me), B = await launch(me); watch(A.page, `${age} visitor`);
                try {
                    if (!secs) o.saveBefore = (await colour('#444444', 'notoSerif')).saved; // the page below then loads a sheet seconds old
                    await B.page.goto(at('index')); await idle(B.page); // the sheet is compiled now; B is the browser that opened it young
                    await sleep(secs * 1000);
                    await A.page.goto(at('index')); await idle(A.page); o.opened = {visitor: await bg(A.page), openedYoung: await bg(B.page)}; await page.goto(at('index')); await idle(page); o.adminOpened = await bg(page); const t0 = Date.now();
                    const s = await colour(c, t); o.save = {status: s.status, saved: s.saved, afterOpening: Math.round((s.at - t0) / 1000)}; const sec = () => Math.round((Date.now() - s.at) / 1000);
                    await A.page.getByRole('link', {name: 'Login', exact: true}).first().click(); await A.page.waitForURL(/login/); await idle(A.page); o.nextPage = {s: sec(), ...await bg(A.page)}; await snap(A.page, `${age}-next-page`);
                    await A.page.goto(at('index')); await idle(A.page); o.homeAgain = {s: sec(), ...await bg(A.page)}; await A.page.reload(); await idle(A.page); o.reload = {s: sec(), ...await bg(A.page)}; await snap(A.page, `${age}-reload`);
                    await page.goto(at('index')); await idle(page); o.adminsOwn = {s: sec(), ...await bg(page)};
                    o.never = {s: sec(), ...await fresh(async (p) => { await p.goto(at('index')); await idle(p); const x = await bg(p); await snap(p, `${age}-never`); return x; })};
                    await B.page.reload(); await idle(B.page); o.openedYoung = {s: sec(), ...await bg(B.page)};
                    for (const w of [20, 40, 90]) { await sleep(Math.max(0, w * 1000 - (Date.now() - s.at))); await A.page.reload(); await idle(A.page); o[`reload${w}`] = {s: sec(), ...await bg(A.page)}; }
                } finally { await A.close(); await B.close(); }
            });
            facts(`sheets-${process.env.AGES || 'both'}`, sheets);
        },

        async logo() {
            await as('admin');
            await statement();
            await step('before', async (o) => { o.site = await sitePages('before', shortName); o.admin = await editorial(siteUrl()); });
            const put = async (o, locale, file, alt) => { o.up = await upload('pageHeaderTitleImage', locale, file); if (alt) await altText(locale).fill(alt); o.save = await save(setupForm()); o.samePage = await boxState('pageHeaderTitleImage', locale); await openSide(siteUrl(), 'setup'); o.reloaded = await boxState('pageHeaderTitleImage', locale); };
            let address = null, addressFr = null;
            await step('unnamed', async (o) => { await openSide(siteUrl(), 'setup'); await put(o, 'en', F.logo, 'K3 site logo'); await snap(page, 'unnamed-tab'); o.site = await sitePages('unnamed', shortName, {keep: ['home', 'login', 'homeFr']}); address = o.site.home.name.img && o.site.home.name.img.src; o.journals = await journals('unnamed', shortName); o.admin = await editorial(siteUrl(), 'unnamed-admin'); o.administration = await editorial(at('index', '/admin')); });
            await step('named', async (o) => { o.name = await siteName('K3 Named Site'); o.site = await sitePages('named', shortName); o.admin = await editorial(siteUrl(), 'named-admin'); await vis.goto(at('index', '/login')); await idle(vis); await vis.locator('.pkp_site_name a').first().click(); await idle(vis); o.pressed = bare(vis.url()); o.signedInHome = shortName(await visitOn(page, at('index'), 'named-admin-home')); });
            await step('french', async (o) => { await openSide(siteUrl(), 'setup'); await french(); await put(o, 'fr_CA', F.logoFr, 'K3 logo du site'); o.site = await sitePages('french', shortName, {keep: ['home', 'homeFr']}); addressFr = o.site.homeFr.name.img && o.site.homeFr.name.img.src; });
            await step('journal-logo', async (o) => { await as(`${J}m`, J); await openSide(webUrl(J), 'setup'); o.up = await upload('pageHeaderLogoImage', 'en', F.jLogo, 'appearanceSetup'); await altText('en', 'appearanceSetup', 'pageHeaderLogoImage').fill('K3 journal logo'); o.save = await save(setupForm('appearanceSetup')); o.journals = await journals('journal-logo', shortName); o.siteHome = shortName(await visit(at('index'))); await as('admin'); });
            await step('bare-tall', async (o) => { await openSide(siteUrl(), 'setup'); await inBox('pageHeaderTitleImage', 'en', 'Remove'); o.emptied = await boxState('pageHeaderTitleImage', 'en'); await put(o, 'en', F.tall, null); o.site = shortName(await visit(at('index'), 'bare-tall-home')); o.linkName = flat(await vis.locator('.pkp_site_name').first().ariaSnapshot()); });
            await step('refused', async (o) => { await openSide(siteUrl(), 'setup'); await inBox('pageHeaderTitleImage', 'en', 'Remove'); o.up = await upload('pageHeaderTitleImage', 'en', F.txt); await snap(page, 'refused'); });
            await step('removed', async (o) => { await openSide(siteUrl(), 'setup'); o.removed = await inBox('pageHeaderTitleImage', 'en', 'Remove'); await french(); o.removedFr = await inBox('pageHeaderTitleImage', 'fr_CA', 'Remove'); o.beforeSave = shortName(await visit(at('index'))); o.save = await save(setupForm()); o.samePage = await boxState('pageHeaderTitleImage', 'en'); await openSide(siteUrl(), 'setup'); o.reloaded = await boxState('pageHeaderTitleImage', 'en'); o.site = await sitePages('removed', shortName); for (const [k, u] of [['address', address], ['addressFr', addressFr]]) if (u) o[k] = [u, await freshLook(me.url(u)).then((r) => r.status)]; });
        },

        async footer() {
            const pick = (p) => ({status: p.status, footer: p.footer, html: p.footerHtml});
            await as('admin');
            await statement();
            await step('english', async (o) => { await openSide(siteUrl(), 'setup'); o.typed = await typeFooter('K3 site footer sentence.'); o.save = await save(setupForm()); o.samePage = await footerValue(); await openSide(siteUrl(), 'setup'); o.reloaded = await footerValue(); await snap(page, 'english-tab'); o.site = await sitePages('english', pick, {keep: ['home', 'login', 'homeFr']}); o.journals = await journals('english', pick); o.admin = (await editorial(siteUrl(), 'english-admin'), await page.getByText('K3 site footer sentence.').count()); });
            await step('journal-own', async (o) => { await as(`${J}m`, J); await openSide(webUrl(J), 'setup'); o.typed = await typeFooter('K3 journal own footer.', 'en', 'appearanceSetup'); o.save = await save(setupForm('appearanceSetup')); o.journals = await journals('journal-own', pick); o.site = pick(await visit(at('index'))); });
            await step('levels', async (o) => { for (const u of ['admin', ...LEVELS[app.name]]) { await as(u); o[u] = pick(await visitOn(page, at('index'), `level-${u}`)); } });
            await as('admin');
            await step('french', async (o) => { await openSide(siteUrl(), 'setup'); await french(); o.typed = await typeFooter('K3 pied de page.', 'fr_CA'); o.save = await save(setupForm()); o.site = await sitePages('french', pick, {keep: ['home', 'homeFr']}); });
            await step('emptied', async (o) => { await openSide(siteUrl(), 'setup'); o.typed = await typeFooter(''); o.save = await save(setupForm()); await openSide(siteUrl(), 'setup'); o.reloaded = [await footerValue(), await footerValue('fr_CA')]; o.site = await sitePages('emptied', pick, {keep: ['home']}); });
        },

        async sidebar() {
            const pick = (p) => ({status: p.status, sidebar: p.sidebar, cls: p.bodyClass});
            const set = async (value, on) => { const b = page.locator(`input[name="sidebar"][value="${value}"]`); if ((await b.isChecked()) !== on) await b.click(); };
            const keep = async (o, k) => { o[k] = {save: await save(setupForm()), samePage: await sidebar()}; await openSide(siteUrl(), 'setup'); o[k].reloaded = await sidebar(); };
            const plugins = async (id, on) => { const p = new SitePluginsPage(page); await p.goto(); const was = await p.list.box(id).isChecked(); if (was !== on) { if (on) await p.list.tick(id); else { await p.list.pressTicked(id); await p.list.confirmDisable(id); } } return {was, now: on}; };
            const LT = 'languagetoggleblockplugin', DB = 'developedbyblockplugin';
            await as('admin');
            await statement();
            await step('language', async (o) => { await openSide(siteUrl(), 'setup'); o.fresh = await sidebar(); await set(LT, true); await keep(o, 'language'); await snap(page, 'language-tab'); o.site = await sitePages('language', pick, {keep: ['home', 'login']}); o.journals = await journals('language', pick); o.home = (await visit(at('index'))).sidebar; await as('reader.rosa'); o.reader = pick(await visitOn(page, at('index'), 'language-reader')); await as('admin'); });
            await step('two', async (o) => { o.enable = await plugins(DB, true); await openSide(siteUrl(), 'setup'); o.offered = await sidebar(); await snap(page, 'two-offered'); await set(DB, true); await keep(o, 'both'); o.home = pick(await visit(at('index'), 'two-home')); });
            await step('feed', async (o) => { o.enable = await plugins('webfeedplugin', true); await openSide(siteUrl(), 'setup'); o.offered = await sidebar(); });
            await step('moved', async (o) => { await openSide(siteUrl(), 'setup'); const first = page.locator(`input[name="sidebar"][value="${LT}"]`).locator('xpath=ancestor::*[contains(@class,"pkpFormField--options__option")][1]'); o.arrows = await first.locator('button').evaluateAll((b) => b.map((x) => x.innerText.trim() || x.getAttribute('aria-label'))); const down = first.getByRole('button', {name: /^Decrease position/}); await loc(page, 'Site Settings > Appearance > Setup: a "Sidebar" row\'s down arrow', down); await down.click(); await sleep(300); await keep(o, 'moved'); o.home = pick(await visit(at('index'), 'moved-home')); });
            await step('dragged', async (o) => { await site.goto(); const f = await site.appearanceSetup(); await f.sidebar.dragToTop('Language Toggle Block'); await sleep(400); o.list = await sidebar(); await keep(o, 'dragged'); o.home = pick(await visit(at('index'), 'dragged-home')); });
            await step('disabled', async (o) => { o.plugin = await plugins(DB, false); o.home = pick(await visit(at('index'), 'disabled-home')); await openSide(siteUrl(), 'setup'); o.list = await sidebar(); o.untouched = await save(setupForm()); await snap(page, 'disabled-save-untouched'); o.again = await plugins(DB, true); await openSide(siteUrl(), 'setup'); o.listAgain = await sidebar(); o.homeAgain = pick(await visit(at('index'), 'enabled-again-home')); });
            await step('emptied', async (o) => { await openSide(siteUrl(), 'setup'); await set(LT, false); await set(DB, false); await keep(o, 'none'); o.home = pick(await visit(at('index'), 'emptied-home')); });
        },

        async css() {
            const order = (p) => p.links.map((l) => l.replace(/^.*\/([^/?]+)(\?.*)?$/, (m, f, q) => f + (/name=/.test(q || '') ? q : '')));
            const pick = (p) => ({status: p.status, url: p.url, siteSheet: p.siteSheet, siteVar: p.siteVar, journalVar: p.journalVar, headings: p.headings, order: p.links && order(p)});
            const made = `${J}c`;
            await as('admin');
            await statement();
            await step('create', async (o) => { // a journal made on "Create Journal"
                const L = require('../../U59-stable-3_5_0/K1/lib.js'); const cf = await L.openCreate(page, me);
                await L.fill(page, cf, {name: 'K3 Made', acronym: 'MD', contactName: 'Ma De', contactEmail: 'made@mail.test', country: 'Chile', path: made, langs: ['en'], primary: 'en', enabled: true});
                const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await cf.getByRole('button', {name: 'Save', exact: true}).last().click(); o.status = (await w).status(); await idle(page); await snap(page, 'made');
            });
            await step('refused', async (o) => { await openSide(siteUrl(), 'setup'); o.fresh = await boxState('styleSheet'); for (const k of ['png', 'txt']) { o[k] = await upload('styleSheet', null, F[k]); await snap(page, `refused-${k}`); await openSide(siteUrl(), 'setup'); } o.upper = await upload('styleSheet', null, F.upper); });
            await step('saved', async (o) => { await openSide(siteUrl(), 'setup'); o.up = await upload('styleSheet', null, F.red); o.beforeSave = pick(await visit(at('index'))); o.save = await save(setupForm()); o.samePage = await boxState('styleSheet'); await openSide(siteUrl(), 'setup'); o.reloaded = await boxState('styleSheet'); await snap(page, 'saved-tab'); });
            const JP = {home: '', about: '/about', submissions: '/about/submissions', masthead: '/about/editorialMasthead', contact: '/about/contact', privacy: '/about/privacy', login: '/login', register: '/user/register', search: '/search', ...{ojs: {archive: '/issue/archive', issue: '/issue/current', item: `/article/view/${item}`}, omp: {catalog: '/catalog', item: `/catalog/book/${item}`}, ops: {preprints: '/preprints', item: `/preprint/view/${item}`}}[app.name]};
            await step('site', async (o) => { Object.assign(o, await sitePages('site', pick)); });
            await step('journals', async (o) => { for (const [k, p] of Object.entries(JP)) o[k] = pick(await visit(at(J, p), ['home', 'item', 'issue'].includes(k) ? `journal-${k}` : null)); o.seeded = pick(await visit(at(me.contextPath), 'seeded-home')); o.made = pick(await visit(at(made), 'made-home')); o.missing = pick(await visit(at(J, '/nosuchpage'))); });
            await step('viewers', async (o) => { // the pages a reader opens from the item's file links
                await visit(at(J, JP.item)); const links = await vis.locator('a.obj_galley_link, a.cmp_download_link, .galleys_links a, .files a').evaluateAll((a) => a.map((x) => [x.innerText.trim(), x.href])); o.links = links.map(([t, h]) => [t, bare(h)]);
                for (const [i, [t, h]] of links.entries()) { const p = await visit(h, `viewer-${i}`); o[`${i} ${t}`] = {...pick(p), body: p.bodyText, frames: await Promise.all(vis.frames().slice(1).map(async (f) => ({url: bare(f.url()).slice(0, 120), links: await f.locator('link[rel=stylesheet]').evaluateAll((l) => l.map((x) => x.href.replace(/^https?:\/\/[^/]+/, ''))).catch(() => null)})))}; }
            });
            await step('editorial', async (o) => { const pickE = (d) => ({status: d.status, url: d.url, siteSheet: d.siteSheet, siteVar: d.siteVar, h1: d.h1}); for (const [k, u] of Object.entries({siteSettings: siteUrl(), administration: at('index', '/admin'), hosted: at('index', '/admin/contexts'), siteProfile: at('index', '/user/profile'), dashboard: at(J, '/dashboard/editorial'), website: webUrl(J), users: at(J, '/management/settings/access'), stats: at(J, '/stats/users/users'), profile: at(J, '/user/profile')})) o[k] = pickE(await editorial(u, ['siteSettings', 'dashboard'].includes(k) ? `editorial-${k}` : null)); });
            await step('journal-own', async (o) => { await as(`${J}m`, J); await page.goto(webUrl(J)); await idle(page); await page.locator('#appearance-button').first().click(); await page.locator('#appearance').getByRole('tab', {name: 'Advanced', exact: true}).click(); await idle(page); await sleep(500); o.up = await upload('styleSheet', null, F.jSheet, 'appearanceAdvanced'); o.save = await save(setupForm('appearanceAdvanced')); o.journal = pick(await visit(at(J), 'journal-own-home')); o.site = pick(await visit(at('index'))); await as('admin'); });
            let address = null;
            await step('replaced', async (o) => { // another file in its place, and a browser that loaded the first one
                await visit(at('index')); await openSide(siteUrl(), 'setup'); const r = await boxState('styleSheet'); address = (r.links[0] || '').split(' -> ')[1] || null; o.address = address; await inBox('styleSheet', null, 'Remove'); o.up = await upload('styleSheet', null, F.green); o.save = await save(setupForm()); await openSide(siteUrl(), 'setup'); o.reloaded = await boxState('styleSheet');
                o.returning = pick(await visit(at('index', '/login'), 'replaced-returning')); await vis.reload(); await idle(vis); o.returningReload = pick(await pub(vis)); o.fresh = pick(await freshLook(at('index', '/login'), 'replaced-fresh'));
            });
            await step('removed', async (o) => { await openSide(siteUrl(), 'setup'); o.removed = await inBox('styleSheet', null, 'Remove'); o.save = await save(setupForm()); o.samePage = await boxState('styleSheet'); await snap(page, 'removed-same-page'); await openSide(siteUrl(), 'setup'); o.reloaded = await boxState('styleSheet'); o.site = pick(await visit(at('index'), 'removed-home')); o.journal = pick(await visit(at(made), null)); if (address) o.old = await fresh(async (p) => { const r = await p.goto(me.url(address)); return {address, status: r.status(), body: flat(await r.text(), 120)}; }); });
        },

        /** A6's journal half: a journal's own sheet and pictures saved, each address opened, all removed and saved, each old address opened signed out. */
        async old() {
            const thumb = {ojs: 'journalThumbnail', omp: 'pressThumbnail', ops: 'serverThumbnail'}[me.name];
            const sets = [['setup', 'appearanceSetup', [['pageHeaderLogoImage', 'en'], ['homepageImage', 'en'], [thumb, 'en']]], ['advanced', 'appearanceAdvanced', [['styleSheet', null], ['favicon', 'en']]]];
            const openJ = async (name) => { await page.goto('about:blank'); await page.goto(webUrl(J)); await idle(page); await page.locator('#appearance-button').first().click(); await page.locator('#appearance').getByRole('tab', {name: name === 'setup' ? 'Setup' : 'Advanced', exact: true}).click(); await idle(page); await sleep(500); };
            const open = (list) => fresh(async (p) => { const o = {}; for (const [k, u] of Object.entries(list)) { const r = u && await p.goto(me.url(u)).catch((e) => ({status: () => flat(e.message, 80)})); o[k] = [u, r && r.status()]; } return o; });
            const addresses = {};
            await as(`${J}m`, J);
            for (const [tab, prefix, boxes] of sets) await step(`${tab}-saved`, async (o) => {
                await openJ(tab); for (const [f, l] of boxes) o[f] = (await upload(f, l, f === 'styleSheet' ? F.jSheet : F.logo, prefix)).sent; o.save = await save(setupForm(prefix)); await openJ(tab);
                for (const [f, l] of boxes) { const b = await boxState(f, l, prefix); const u = b.img || ((b.links || []).find((x) => /styleSheet|public/.test(x)) || '').split(' -> ')[1]; addresses[f] = u ? u.split('?')[0] : null; }
            });
            await step('served', async (o) => { Object.assign(o, await open(addresses)); o.home = (({status, links, journalVar}) => ({status, links, journalVar}))(await visit(at(J), 'saved-home')); });
            for (const [tab, prefix, boxes] of sets) await step(`${tab}-removed`, async (o) => {
                await openJ(tab); for (const [f, l] of boxes) { await ctl(f, l, prefix).locator('xpath=ancestor-or-self::*[contains(concat(" ",normalize-space(@class)," ")," pkpFormField ")][1]').getByRole('button', {name: 'Remove', exact: true}).filter({visible: true}).first().click(); await sleep(400); }
                o.save = await save(setupForm(prefix)); await openJ(tab); for (const [f, l] of boxes) o[f] = await boxState(f, l, prefix); await snap(page, `${tab}-removed`);
            });
            await step('old-addresses', async (o) => { Object.assign(o, await open(addresses)); o.home = (({status, links, journalVar}) => ({status, links, journalVar}))(await visit(at(J), 'removed-home')); });
        },

        async leave() {
            await as('admin');
            const out = async (o, k, go) => { const n = asked.length; await go(); await idle(page).catch(() => {}); await sleep(600); o[k] = {url: bare(page.url()), asked: asked.slice(n), windows: (await screen(page)).text.dialog}; };
            const toTab = (name) => page.locator('#appearance').getByRole('tab', {name, exact: true}).click();
            const link = () => page.getByRole('link', {name: 'Administration', exact: true}).first().click();
            await step('setup-tabs', async (o) => { await openSide(siteUrl(), 'setup'); await typeFooter('K3 unsaved footer'); await out(o, 'sideTab', () => toTab('Theme')); await snap(page, 'tab-switched'); await toTab('Setup'); await sleep(400); o.keptOnReturn = await footerValue(); await out(o, 'topTab', () => page.locator('[role="tab"]').filter({hasText: /^\s*Plugins\s*$/}).first().click()); await out(o, 'link', link); await openSide(siteUrl(), 'setup'); o.after = await footerValue(); });
            await step('caret-in', async (o) => { await openSide(siteUrl(), 'setup'); await typeFooter('K3 unsaved, caret in'); await out(o, 'link', link); await openSide(siteUrl(), 'setup'); await typeFooter('K3 unsaved, caret in'); await out(o, 'reload', () => page.reload()); o.after = await footerValue().catch(() => null); });
            await step('caret-out', async (o) => { await openSide(siteUrl(), 'setup'); await typeFooter('K3 unsaved, caret out'); await setupForm().locator('.pkpFormFieldLabel, legend').first().click(); await out(o, 'link', link); });
            await step('back', async (o) => { await page.goto(at('index', '/admin')); await idle(page); await page.getByRole('link', {name: 'Site Settings', exact: true}).first().click(); await idle(page); await page.locator('#appearance-button').first().click(); await toTab('Setup'); await idle(page); await sleep(500); await typeFooter('K3 unsaved, Back'); for (let i = 1; i <= 4; i++) { await out(o, `press${i}`, () => page.goBack().catch(() => {})); if (/admin$/.test(o[`press${i}`].url)) break; } });
            await step('theme', async (o) => { await openSide(siteUrl(), 'theme'); o.before = await themeState(); await typeColour('#004400'); await out(o, 'sideTab', () => toTab('Setup')); await toTab('Theme'); o.keptOnReturn = await themeState(); await out(o, 'link', link); await openSide(siteUrl(), 'theme'); o.after = await themeState(); });
            await step('unread-colour', async (o) => { await openSide(siteUrl(), 'theme'); o.typed = await typeColour('red'); o.save = await save(themeForm()); o.samePage = await themeState(); await snap(page, 'unread-colour'); await openSide(siteUrl(), 'theme'); o.reloaded = await themeState(); });
            await step('unsaved-upload', async (o) => { await openSide(siteUrl(), 'setup'); o.up = await upload('pageHeaderTitleImage', 'en', F.logo); await out(o, 'link', link); await openSide(siteUrl(), 'setup'); o.after = await boxState('pageHeaderTitleImage', 'en'); });
            await step('restore', async (o) => {
                await openSide(siteUrl(), 'setup'); await upload('pageHeaderTitleImage', 'en', F.logo); await altText().fill('K3 restore'); await upload('styleSheet', null, F.red); o.save = await save(setupForm()); await openSide(siteUrl(), 'setup'); o.saved = [await boxState('pageHeaderTitleImage', 'en'), await boxState('styleSheet')];
                o.removed = [await inBox('pageHeaderTitleImage', 'en', 'Remove'), await inBox('styleSheet', null, 'Remove')]; await snap(page, 'restore-removed'); o.restored = [await inBox('pageHeaderTitleImage', 'en', 'Restore Original'), await inBox('styleSheet', null, 'Restore Original')]; await snap(page, 'restore-restored'); o.saveAgain = await save(setupForm()); await openSide(siteUrl(), 'setup'); o.end = [await boxState('pageHeaderTitleImage', 'en'), await boxState('styleSheet')];
                const h = await visit(at('index'), 'restore-home'); o.home = {name: h.name, siteSheet: h.siteSheet}; await inBox('pageHeaderTitleImage', 'en', 'Remove'); await inBox('styleSheet', null, 'Remove'); o.clean = await save(setupForm());
            });
        },
    };
    try {
        if (!PARTS[PART]) throw new Error(`PART= one of ${Object.keys(PARTS).join(', ')}`);
        await PARTS[PART]();
    } finally {
        facts('dialogs', asked);
        try { // what the server logged in this run, without the Plugin Gallery's failures every test install gives
            const lines = fs.readFileSync(own.logFile).subarray(logFrom).toString('utf8').split('\n').filter((l) => /PHP (Fatal|Warning)|\[5\d\d\]:/.test(l) && !/plugin-gallery-grid|PluginGalleryDAO|DOMDocument::loadXML|cURL error/.test(l));
            facts('serverLog', [...new Set(lines.map((l) => flat(l.replace(/\[[A-Z][a-z]{2} [^\]]*\]|127\.0\.0\.1:\d+|^\[\d+\]/g, '').split(J).join('J').replace(/\d+/g, 'N'), 240)))].sort());
        } catch (e) { facts('serverLog', flat(e.message)); }
        await V.close().catch(() => {}); await close().catch(() => {}); own.close();
    }
});
