// U07 on stable-3_5_0, claim check chunk K3 (2026-12-25): Rules 12, 13, 17-22, Settings bullets 5-7 and 9-11, register A6, OMP2
// of lines/stable-3_5_0/docs/specs/U07-journal-identity-and-about-pages.md. No assertions: the script records, the reader judges.
// It adds the ends that `main`'s kept sweeps leave out; those run unchanged on this version and belong to a re-run:
//   shared/playwright/checks/U07/SW2/sw2.js  PART=pages (shared lock), PART=site and PART=a14 (exclusive lock, one app per call)
//   shared/playwright/checks/U07/SW3/sw3.js  PART=read  (shared lock)
//
// PART= one or more of, in this order (default all but `one`; `seed` writes outFile('k3-seed.json'), which the others read):
//   seed     contexts (tag prefix u07k3), accounts, a published item, a galley
//   foot     a: every public page signed out: breadcrumb, heading, browser title, the application's logo in the footer; the logo
//            pressed from five of them; the header's "About" opened with the mouse
//   edit     a: "Edit" on every About page per account: place on the page, name, window; then "Editorial Masthead" not based on
//            enrollments: its "Edit", pressed, and the "Editorial History" address; then based on them again
//   contact  c: the Contact tab filled one box at a time, the public page after each save, then the boxes emptied again
//   privacy  c: the statement emptied, a lone space, a text again; l (French under "UI", forms in English): emptied
//   info     c [OJS OMP]: the block placed on screen; each text emptied alone; all three; filled again; the plugin disabled and
//            enabled; the block on every public page. [OPS] the tab, the block, the plugin and the addresses that are not there
//   french   l [OJS OMP]: the block, French under "UI" and forms in English: the three Information texts emptied, block and pages after
//   closed   r: closed with "Users must be registered…": every About page signed out, the sign-in return from each; unticked again.
//            n: un-enabled on Hosted Journals: the same, for a Journal Manager, a Section Editor, an Author and a Reader; both at once
//   leave    c: four settings tabs left with a change unsaved
//   one      (EXCLUSIVE lock) every other context un-enabled in the database, so that the site hosts one, then two; put back in a
//            `finally`, and from outFile('k3-enabled.json') at the next start should the process die
//
// Run, each app twice (PROBE_RUN=s1, s2), then PART=one with "exclusive" in place of "shared":
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U07-stable-3_5_0 PROBE_AGENT=ccK3 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U07-stable-3_5_0/K3/k3.js
// Facts: k3-facts-<run>-<app>.json, one key per part; screens k3-<label>-<run>-<app>.json / .png. Nothing else is read.
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql} = require('../../../probe');
const {LoginPage} = require('../../../pages/LoginPage.js');
const {getPassword} = require('../../../data/users.js');

const ALL = ['seed', 'foot', 'edit', 'contact', 'privacy', 'info', 'french', 'closed', 'leave'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const RUN = process.env.PROBE_RUN || '';
const T = 20_000;
const flat = (s, n = 1500) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const seedFile = outFile('k3-seed.json');
    let page = null;
    async function sect(name, fn) {
        const o = {};
        try { await fn(o); } catch (e) {
            o.FAILED = {error: String(e.stack || e).split('\n').slice(0, 6).join(' | '), url: rel(page && page.url())};
            console.log(`[k3 ${RUN} ${app.name}] ${name} FAILED`, o.FAILED.error.slice(0, 400));
            if (page) await shot(page, `k3-err-${name}`).catch(() => {});
        }
        record('k3-facts', {[name]: o}, {merge: true});
        console.log(`[k3 ${RUN} ${app.name}] ${name} done`);
    }

    if (on('seed')) await sect('seed', async (o) => {
        const t = tag(`u07k3${RUN}`); const S = {t};
        const u = (c, k, r, g, f) => ({username: `${t}${c}${k}`, roles: [r], givenName: g, familyName: f});
        const sec = isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]};
        const iss = isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {};
        const ctx = (c, name, users, extra = {}, more = {}) => app.api.createContext({tag: `${t}${c}`, context: {name: `K3 ${name} ${t}`, acronym: `K${c.toUpperCase()}`, country: 'CA', ...more}, users, ...extra});
        const block = isOPS ? {} : {sidebar: ['informationblockplugin']};
        await ctx('a', 'Alpha', [u('a', 'mgr', 'manager', 'Mona', 'Manager'), u('a', 'se', 'sectionEditor', 'Sam', 'Section'), u('a', 'as', isOPS ? 'editorialBoardMember' : 'copyeditor', 'Asa', 'Assistant'),
            u('a', 'au', 'author', 'Ada', 'Author'), u('a', 'rd', 'reader', 'Rita', 'Reader'),
            {...u('a', 'pa', 'reader', 'Paul', 'Past'), pastRoles: [{role: 'sectionEditor'}]},
            ...(isOPS ? [] : [u('a', 'ed', 'editor', 'Eve', 'Editor'), u('a', 'pe', 'productionEditor', 'Pia', 'Production'), u('a', 'rv', 'externalReviewer', 'Rex', 'Reviewer')])],
        {...sec, ...iss, ...block, enableAnnouncements: true});
        await ctx('c', 'Charlie', [u('c', 'mgr', 'manager', 'Mona', 'Manager')]);
        await ctx('l', 'Lima', [u('l', 'mgr', 'manager', 'Mona', 'Manager')], block, {supportedLocales: ['en', 'fr_CA']});
        await ctx('r', 'Romeo', [u('r', 'mgr', 'manager', 'Mona', 'Manager'), u('r', 'rd', 'reader', 'Rita', 'Reader')]);
        await ctx('n', 'Nova', [u('n', 'mgr', 'manager', 'Mona', 'Manager'), u('n', 'se', 'sectionEditor', 'Sam', 'Section'), u('n', 'au', 'author', 'Ada', 'Author'), u('n', 'rd', 'reader', 'Rita', 'Reader')]);
        const r = await app.api.createSubmission({tag: `${t}s`, context: `${t}a`, submitter: `${t}aau`, title: `Public item ${t}`, published: true,
            ...(isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']}), ...(isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {}),
            ...(isOMP ? {} : {galleys: [{label: 'PDF', file: isOPS ? 'preprint.pdf' : 'article.pdf'}]})});
        S.sub = r.submissionId;
        fs.writeFileSync(seedFile, JSON.stringify(S, null, 2)); Object.assign(o, S);
        note(`K3 [${app.name}] ${RUN}: scratch contexts ${t}{a,c,l,r,n}`);
    });
    if (PARTS.length === 1 && on('seed')) return;
    const S = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    const at = (c, p = '') => app.url(`/index.php/${S.t}${c}${p}`);

    const main = await launch(app); page = main.page;
    const guest = await launch(app); const g = guest.page;
    const asked = [];
    for (const p of [page, g]) p.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 200)}`); await d.accept().catch(() => {}); });
    const wait = async (ms = 500, p = page) => { await idle(p).catch(() => {}); await p.waitForTimeout(ms); };
    const as = async (c, who) => { await signIn(page, who === 'admin' ? 'admin' : `${S.t}${c}${who}`, who === 'admin' ? undefined : {contextPath: `${S.t}${c}`}); await idle(page).catch(() => {}); };
    const snap = async (label, extra = {}, p = page) => { const s = await screen(p).catch((e) => ({error: String(e.message).slice(0, 200)})); record(`k3-${label}`, {...s, ...extra}); await shot(p, `k3-${label}`).catch(() => {}); return s; };

    /** A public page as data, `p` the browser (the signed-out one by default). */
    const facts = (p) => p.evaluate(() => {
        const txt = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        const m = document.querySelector('.pkp_structure_main'); const pageBox = m && (m.querySelector('.page') || m);
        const logo = document.querySelector('.pkp_brand_footer a'); const edit = m && m.querySelector('a.cmp_edit_link');
        const kids = pageBox ? [...pageBox.children] : [];
        return {
            title: document.title, h1: [...document.querySelectorAll('h1')].map(txt).filter(Boolean), crumbs: txt(document.querySelector('.cmp_breadcrumbs')),
            order: kids.map((k) => `${k.tagName}${k.classList.contains('cmp_edit_link') ? '.edit' : ''}`).join(' '),
            edit: edit ? {text: txt(edit), href: edit.getAttribute('href').replace(/^https?:\/\/[^/]+/, ''), target: edit.getAttribute('target')} : null,
            logo: logo ? {href: logo.getAttribute('href').replace(/^https?:\/\/[^/]+/, ''), alt: logo.querySelector('img') && logo.querySelector('img').alt, shown: !!logo.getClientRects().length} : null,
            blocks: [...document.querySelectorAll('.pkp_structure_sidebar .pkp_block')].map((b) => `${txt(b.querySelector('h2, .title'))}: ${[...b.querySelectorAll('a')].map(txt).join(' | ')}`),
            about: [...document.querySelectorAll('#navigationPrimary ul a')].map((a) => a.textContent.trim()),
            login: !!document.querySelector('input[name="username"]'),
            main: pageBox ? pageBox.innerText.trim().slice(0, 1200) : document.body.innerText.trim().slice(0, 400),
        };
    });
    async function visit(url, label, p = g) {
        const r = await p.goto(url).catch((e) => ({err: String(e.message).slice(0, 160)}));
        await idle(p).catch(() => {});
        const f = await facts(p).catch((e) => ({error: String(e.message).slice(0, 200)}));
        const out = {status: r && r.status ? r.status() : r, url: rel(p.url()), ...f};
        if (label) await snap(label, {facts: out}, p);
        return out;
    }
    const brief = (f) => ({status: f.status, url: f.url, h1: f.h1, main: flat(f.main, 260), blocks: f.blocks, privacyItem: (f.about || []).includes('Privacy Statement')});

    // ---- Settings screens
    const editors = () => page.waitForFunction(() => { const l = window.tinymce ? window.tinymce.get() : []; return l.every((e) => e.initialized); }, null, {timeout: T}).catch(() => {});
    const ANCHOR = {contact: '#contact-contactName-control', masthead: '[id^="masthead-name-control"]', information: '[id^="information-readerInformation-control"]', privacy: '[id^="privacy-privacyStatement-control"]', sidebar: 'input[name="sidebar"]', enrol: 'input[name="enableEnrollmentMasthead"]', restrict: 'input[name="restrictSiteAccess"]'};
    const WHERE = {contact: ['context', 'contact'], masthead: ['context', 'masthead'], information: ['website', 'setup', 'information'], privacy: ['website', 'setup', 'privacy'], sidebar: ['website', 'appearance', 'appearance-setup'], enrol: ['website', 'appearance', 'appearance-masthead'], restrict: ['access', 'access']};
    const formOf = (w) => page.locator('form').filter({has: page.locator(ANCHOR[w])}).first();
    async function openTab(c, w) {
        await page.goto('about:blank'); await page.goto(at(c, `/management/settings/${WHERE[w][0]}`)); await wait(400);
        for (const id of WHERE[w].slice(1)) { await page.locator(`[id="${id}-button"]`).first().click(); await wait(400); }
        const f = formOf(w); await f.waitFor({state: 'visible', timeout: T}); await editors(); await wait(200); return f;
    }
    async function save(f) {
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts\//.test(r.url()) && r.request().method() !== 'GET', {timeout: 6000}).catch(() => null);
        await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w;
        const saved = r && r.ok() ? await f.locator('.pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({timeout: 8000}).then(() => true).catch(() => false) : false;
        return {status: r ? r.status() : 'nothing sent', saved, errors: (await f.locator('.pkpFieldError').allInnerTexts()).map((e) => flat(e, 160))};
    }
    async function type(id, text) {
        const body = page.frameLocator(`[id="${id}_ifr"]`).locator('body'); await body.click();
        await page.keyboard.press('Control+a'); await page.keyboard.press('Delete'); if (text) await page.keyboard.type(text);
        await page.waitForTimeout(300); return page.evaluate((i) => window.tinymce.get(i).getContent(), id);
    }
    const box = (id) => page.locator(`[id="${id}"]`);
    const PAGES = [['about', '/about'], ['masthead', '/about/editorialMasthead'], ['history', '/about/editorialHistory'], ['contact', '/about/contact'], ['privacy', '/about/privacy'], ['software', '/about/aboutThisPublishingSystem'],
        ...(isOPS ? [] : [['readers', '/information/readers'], ['authors', '/information/authors'], ['librarians', '/information/librarians']])];
    const item = `${isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/'}${S.sub}`;
    const PUBLIC = [['home', ''], ...PAGES, ['submissions', '/about/submissions'], ['item', item], ['search', '/search'], ['login', '/login'], ['lost', '/login/lostPassword'], ['register', '/user/register'], ['announcements', '/announcement'],
        ...(isOJS ? [['current', '/issue/current'], ['archive', '/issue/archive']] : isOMP ? [['catalog', '/catalog']] : [['preprints', '/preprints']])];

    try {
        if (on('foot')) await sect('foot', async (o) => {
            o.pages = {};
            for (const [k, p] of PUBLIC) { const f = await visit(at('a', p), `foot-${k}`); o.pages[k] = {status: f.status, url: f.url, title: f.title, h1: f.h1, crumbs: f.crumbs, logo: f.logo, blocks: f.blocks, order: f.order}; }
            if (!isOMP) { // the PDF of the item, opened from the item's page
                await g.goto(at('a', item)); await idle(g); const l = g.locator('a.obj_galley_link').first();
                if (await l.count()) { await l.click(); await g.waitForLoadState('load'); await idle(g).catch(() => {}); o.pages.pdf = {url: rel(g.url()), title: await g.title(), logo: await g.locator('.pkp_brand_footer a').count(), blocks: await g.locator('.pkp_block').count()}; await snap('foot-pdf', {}, g); }
            }
            o.pressed = {};
            for (const k of ['home', 'item', 'search', 'login', 'masthead']) {
                await g.goto(at('a', PUBLIC.find(([x]) => x === k)[1])); await idle(g).catch(() => {});
                await g.locator('.pkp_brand_footer a').click(); await g.waitForLoadState('load'); await idle(g).catch(() => {});
                const f = await facts(g); o.pressed[k] = {url: rel(g.url()), h1: f.h1};
            }
            // the header's "About", opened with the mouse
            await g.goto(at('a')); await idle(g); const about = g.locator('#navigationPrimary > li > a').filter({hasText: /^\s*About\s*$/});
            await loc(g, 'header menu: "About"', about); await about.hover(); await g.waitForTimeout(500);
            o.menuOpen = (await g.locator('#navigationPrimary ul a:visible').allInnerTexts()).map((x) => x.trim()); await shot(g, 'k3-foot-menu-open', {viewport: true});
            await g.locator('#navigationPrimary ul a:visible').filter({hasText: 'Contact'}).click(); await g.waitForLoadState('load'); o.menuPressed = rel(g.url());
            // the masthead's own link to the history, and the names the history page goes by (A6)
            await g.goto(at('a', '/about/editorialMasthead')); await idle(g); const h = g.locator('.pkp_structure_main a[href*="editorialHistory"]');
            o.historyLink = await h.innerText(); await h.click(); await g.waitForLoadState('load'); const f = await facts(g); o.history = {link: o.historyLink, title: f.title, crumbs: f.crumbs, h1: f.h1};
        });

        if (on('edit')) await sect('edit', async (o) => {
            const who = [['mgr', 'mgr'], ...(isOPS ? [] : [['ed', 'ed'], ['pe', 'pe']]), ['admin', 'admin'], ['se', 'se'], ['as', 'as'], ['au', 'au'], ['rd', 'rd'], ...(isOPS ? [] : [['rv', 'rv']])];
            await as('a', 'mgr'); let f = await openTab('a', 'masthead'); await type('masthead-editorialHistory-control-en', 'Founded in 2001.'); await type('masthead-about-control-en', 'About words.'); o.texts = await save(f);
            const landed = async () => ({url: rel(page.url()), windows: page.context().pages().length, heading: flat(await page.locator('main h1').first().innerText().catch(() => null)), tabs: await page.locator('[role="tab"][aria-selected="true"]').evaluateAll((l) => l.filter((e) => e.offsetParent).map((e) => e.innerText.trim()))});
            const press = async (p) => { await page.goto(at('a', p)); await idle(page); const l = page.locator('a.cmp_edit_link'); await l.click(); await page.waitForLoadState('load'); await wait(1200); return landed(); };
            for (const [k, w] of who) {
                await as('a', w); o[k] = {};
                for (const [n, p] of PAGES) { const v = await visit(at('a', p), k === 'mgr' ? `edit-mgr-${n}` : null, page); o[k][n] = v.edit ? {...v.edit, order: v.order} : null; }
            }
            await as('a', isOPS ? 'mgr' : 'pe'); o.pressed = {}; for (const [n, p] of PAGES) if (!['masthead', 'privacy', 'software'].includes(n)) o.pressed[n] = await press(p);
            await loc(page, '"Edit" on an About page', page.locator('a.cmp_edit_link'));
            await as('a', 'mgr'); f = await openTab('a', 'enrol'); await f.locator(ANCHOR.enrol).uncheck(); o.off = await save(f);
            for (const [k, w] of [['mgr', 'mgr'], ['rd', 'rd']]) {
                await as('a', w); const v = await visit(at('a', '/about/editorialMasthead'), `edit-off-${k}`, page); const h = await visit(at('a', '/about/editorialHistory'), null, page);
                o[`off-${k}`] = {edit: v.edit, order: v.order, main: flat(v.main), history: {url: h.url, edit: h.edit}};
            }
            const v = await visit(at('a', '/about/editorialMasthead'), 'edit-off-anon'); o['off-anon'] = {edit: v.edit, main: flat(v.main)};
            await as('a', 'mgr'); o['off-pressed'] = await press('/about/editorialMasthead');
            f = await openTab('a', 'enrol'); await f.locator(ANCHOR.enrol).check(); o.on = await save(f);
            const b = await visit(at('a', '/about/editorialMasthead'), 'edit-on-again', page); o['on-mgr'] = {edit: b.edit, main: flat(b.main)};
        });

        if (on('contact')) await sect('contact', async (o) => {
            const read = async (k) => { const v = await visit(at('c', '/about/contact'), `contact-${k}`); o[k].page = v.main.split('\n').map((x) => x.trim()).filter(Boolean); o[k].mailto = await g.locator('.page_contact a').evaluateAll((l) => l.map((a) => `${a.innerText.trim()} -> ${a.getAttribute('href')}`)); };
            o.fresh = {}; await read('fresh');
            await as('c', 'mgr');
            const set = async (k, vals) => { const f = await openTab('c', 'contact'); for (const [id, v] of Object.entries(vals)) await box(`contact-${id}-control`).fill(v); o[k] = {save: await save(f)}; await snap(`contact-tab-${k}`); await read(k); };
            await set('support', {supportName: 'Sam Support', supportEmail: 'support@mail.test'});
            await set('address', {mailingAddress: '1 Probe Street\nProbe City\n\nK1A 0B1'});
            const setAff = async (k, aff, vals) => { const f = await openTab('c', 'contact'); await box('contact-contactAffiliation-control-en').fill(aff); for (const [id, v] of Object.entries(vals)) await box(`contact-${id}-control`).fill(v); o[k] = {save: await save(f)}; await read(k); };
            await setAff('affiliation', 'Probe University', {mailingAddress: ''});
            await setAff('phone', '', {contactPhone: '+1 555 0100'});
            await setAff('supportPhone', '', {contactPhone: '', supportPhone: '+1 555 0199'});
            await setAff('all', 'Probe University', {mailingAddress: '1 Probe Street\nProbe City', contactPhone: '+1 555 0100'});
            await setAff('emptied', '', {mailingAddress: '', contactPhone: '', supportPhone: ''});
        });

        if (on('privacy')) await sect('privacy', async (o) => {
            const read = async (c, k) => {
                const r = o[k]; const v = await visit(at(c, '/about/privacy'), `privacy-${k}`); const h = await visit(at(c), null); const a = await visit(at(c, '/about'), null);
                r.page = brief(v); r.homeMenu = h.about; r.aboutMenu = a.about;
            };
            const id = 'privacy-privacyStatement-control-en';
            for (const [k, c, text] of [['emptied', 'c', ''], ['space', 'c', ' '], ['words', 'c', 'Privacy words again.'], ['frenchLeft', 'l', '']]) {
                await as(c, 'mgr'); const f = await openTab(c, 'privacy'); const typed = await type(id, text); o[k] = {typed, save: await save(f)}; await snap(`privacy-tab-${k}`);
                await openTab(c, 'privacy'); o[k].afterReload = await page.evaluate((i) => window.tinymce.get(i).getContent(), id);
                await read(c, k); const m = await visit(at(c, '/about/privacy'), null, page); o[k].asManager = {status: m.status, h1: m.h1, edit: m.edit, main: flat(m.main, 200)};
            }
            const fr = await visit(at('l', '/fr_CA/about/privacy'), 'privacy-frenchLeft-fr'); o.frenchLeft.fr = brief(fr);
        });

        if (on('info')) await sect('info', async (o) => {
            const addresses = ['', '/readers', '/authors', '/librarians'];
            if (isOPS) {
                await as('c', 'mgr'); await page.goto(at('c', '/management/settings/website')); await wait(); await page.locator('#setup-button').click(); await wait(); o.setupTabs = await page.locator('#setup [role="tab"]').allInnerTexts(); await snap('info-ops-setup');
                await openTab('c', 'sidebar'); o.sidebar = await page.locator(ANCHOR.sidebar).evaluateAll((l) => l.map((e) => `${e.value} ${e.checked}`)); await snap('info-ops-sidebar');
                await page.locator('#plugins-button').click(); await wait(1500); o.plugins = (await page.locator('#pluginGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x, 80)); await snap('info-ops-plugins');
                o.addresses = {}; for (const a of addresses) { const v = await visit(at('c', `/information${a}`), null); const m = await visit(at('c', `/information${a}`), null, page); o.addresses[`/information${a}`] = `signed out ${v.status} ${v.h1}; manager ${m.status} ${m.h1}`; }
                return;
            }
            const ids = {readers: 'information-readerInformation-control-en', authors: 'information-authorInformation-control-en', librarians: 'information-librarianInformation-control-en'};
            await as('c', 'mgr'); let f = await openTab('c', 'sidebar'); const row = () => page.locator(ANCHOR.sidebar).evaluateAll((l) => l.map((e) => `${e.value} ${e.checked}`));
            o.sidebarFresh = await row(); o.homeFresh = brief(await visit(at('c'), null)).blocks;
            await page.locator(`${ANCHOR.sidebar}[value="informationblockplugin"]`).check(); o.place = await save(f); await snap('info-sidebar-placed'); o.placed = brief(await visit(at('c'), 'info-home-placed')).blocks;
            const read = async (k, extra = {}) => {
                const h = await visit(at('c'), `info-home-${k}`); o[k] = {...extra, home: h.blocks, pages: {}};
                for (const n of Object.keys(ids)) { const v = await visit(at('c', `/information/${n}`), null); o[k].pages[n] = `${v.status} ${v.h1} [${v.order}] ${flat(v.main.replace(v.h1[0] || '', ''), 120)}`; }
            };
            const texts = async (k, vals) => { f = await openTab('c', 'information'); for (const [n, v] of Object.entries(vals)) await type(ids[n], v); const s = await save(f); await read(k, {save: s}); };
            await read('all');
            await texts('noReaders', {readers: ''}); await texts('noAuthors', {readers: 'Reader words.', authors: ''}); await texts('noLibrarians', {authors: 'Author words.', librarians: ''}); await texts('none', {readers: '', authors: ''});
            const m = await visit(at('c', '/information/readers'), 'info-empty-as-manager', page); o.none.managerPage = {h1: m.h1, edit: m.edit, order: m.order, main: flat(m.main)};
            await texts('back', {readers: 'Reader words.', authors: 'Author words.', librarians: 'Librarian words.'});
            // each link pressed from an About page
            o.pressed = {}; for (const n of ['For Readers', 'For Authors', 'For Librarians']) { await g.goto(at('c', '/about')); await idle(g); const l = g.locator('.pkp_structure_sidebar').getByRole('link', {name: n, exact: true}); await l.click(); await g.waitForLoadState('load'); const x = await facts(g); o.pressed[n] = {url: rel(g.url()), h1: x.h1, main: flat(x.main, 160)}; }
            await loc(g, 'sidebar Information block: "For Readers"', g.locator('.pkp_structure_sidebar').getByRole('link', {name: 'For Readers', exact: true}));
            // the plugin disabled, then enabled again
            const toggle = async (k) => {
                await page.goto('about:blank'); await page.goto(at('c', '/management/settings/website')); await wait(); await page.locator('#plugins-button').click(); const r = page.locator('#pluginGridContainer tr.gridRow').filter({hasText: 'Information Block'}).first(); await r.waitFor({timeout: T}); const cb = r.getByRole('checkbox').first();
                const x = {before: await cb.isChecked()}; await cb.click({noWaitAfter: true}); await page.waitForTimeout(800); const d = page.locator('[role="dialog"]:visible').last(); if (await d.count()) { x.asks = flat(await d.innerText()); await d.getByRole('button', {name: /^(OK|Yes)$/}).first().click(); }
                await wait(900); x.notice = (await page.locator('.app__notifications .pkpNotification').allInnerTexts()).map((t) => flat(t)); await snap(`info-plugin-${k}`); x.after = await page.locator('#pluginGridContainer tr.gridRow').filter({hasText: 'Information Block'}).first().getByRole('checkbox').first().isChecked();
                await openTab('c', 'sidebar'); x.sidebar = await row(); await snap(`info-sidebar-${k}`); await read(k, x);
            };
            await toggle('disabled'); await toggle('enabled');
        });

        if (on('french') && !isOPS) await sect('french', async (o) => {
            await as('l', 'mgr'); const names = ['reader', 'author', 'librarian'];
            const read = async (k) => { o[k] = {}; for (const lang of ['en', 'fr_CA']) { const h = await visit(at('l', `/${lang}`), `french-${k}-${lang}`); o[k][lang] = {url: h.url, blocks: h.blocks}; for (const n of names) { const v = await visit(at('l', `/${lang}/information/${n}s`), null); o[k][lang][n] = `${v.status} ${v.h1} ${flat(v.main, 200)}`; } } };
            await read('before'); const f = await openTab('l', 'information'); for (const n of names) await type(`information-${n}Information-control-en`, ''); o.save = await save(f); await snap('french-tab-emptied'); await read('emptied');
        });

        if (on('closed')) await sect('closed', async (o) => {
            const sweep = async (c, p = g) => { const r = {}; for (const [k, a] of [...PAGES, ['submissions', '/about/submissions'], ['home', '']]) { const v = await visit(at(c, a), null, p); r[k] = `${v.status} ${v.login ? 'LOGIN' : v.h1} ${v.url}`; } return r; };
            const back = async (c, who, a, label) => {
                await signOut(page).catch(() => {}); await page.goto(at(c, a)); await idle(page).catch(() => {}); const landed = rel(page.url()); const lp = new LoginPage(page); if (label) await snap(`closed-${label}-login`);
                await lp.submitCredentials(`${S.t}${c}${who}`, getPassword(`${S.t}${c}${who}`)); await page.waitForLoadState('load').catch(() => {}); await wait(900); if (label) await snap(`closed-${label}-after`);
                return {landed, after: rel(page.url()), h1: (await page.locator('h1').allInnerTexts()).map((x) => flat(x)).filter(Boolean)};
            };
            await as('r', 'mgr'); let f = await openTab('r', 'restrict'); const cb = f.locator(ANCHOR.restrict); o.label = flat(await f.locator('label').filter({has: page.locator(ANCHOR.restrict)}).innerText()); o.default = await cb.isChecked(); await cb.check(); o.tick = await save(f);
            o.restrictedOut = await sweep('r'); await snap('closed-restricted-out', {}, g); o.restrictedReturn = {};
            for (const [k, a] of PAGES) for (const w of ['mgr', 'rd']) o.restrictedReturn[`${k} ${w}`] = await back('r', w, a, k === 'contact' ? `restricted-${w}` : null);
            // Hosted Journals: "Enable this journal to appear publicly on the site" unticked for n, by the Site Administrator
            const enable = async (c, name, v) => {
                await as(c, 'admin'); await page.goto(app.url('/index.php/index/admin/contexts')); await wait(600); const r = page.locator('tr.gridRow').filter({hasText: name}).first(); await r.locator('a.show_extras').click(); await page.waitForTimeout(400);
                await r.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click(); const b = page.getByRole('checkbox', {name: /appear publicly on the site/}); await b.waitFor({timeout: T}); const was = await b.isChecked(); if (v) await b.check(); else await b.uncheck();
                const w = page.waitForResponse((x) => /\/api\/v1\/contexts\/\d+/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null); await page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'Save', exact: true}).click(); const s = await w; await wait(1200); return {was, status: s && s.status()};
            };
            o.unenable = await enable('n', `K3 Nova ${S.t}`, false); o.unenabledOut = await sweep('n'); o.unenabledReturn = {};
            for (const [w, a] of [['mgr', '/about/contact'], ['mgr', '/about'], ['rd', '/about/editorialMasthead'], ['rd', '/about/privacy'], ['se', '/about/contact'], ['au', '/about/contact']]) o.unenabledReturn[`${w} ${a}`] = await back('n', w, a, a === '/about/contact' ? `unenabled-${w}` : null);
            await as('n', 'rd'); o.unenabledReader = await sweep('n', page);
            // both at once, then the box alone unticked
            o.unenableR = await enable('r', `K3 Romeo ${S.t}`, false); o.bothOut = await sweep('r'); o.bothReturn = await back('r', 'rd', '/about/contact'); o.reenableR = await enable('r', `K3 Romeo ${S.t}`, true);
            await as('r', 'mgr'); f = await openTab('r', 'restrict'); await f.locator(ANCHOR.restrict).uncheck(); o.untick = await save(f); o.openOut = await sweep('r');
        });

        if (on('leave')) await sect('leave', async (o) => {
            await as('c', 'mgr');
            const go = async (k, w, change, read, otherTab) => {
                const f = await openTab('c', w); const n = asked.length; const before = await read(); await change(f); const typed = await read(); if (otherTab) { await page.locator(`[id="${otherTab}-button"]`).first().click(); await wait(300); }
                const afterTab = asked.slice(n); await page.goto(at('c', '/about')).catch(() => {}); await wait(); const afterLeave = asked.slice(n); await openTab('c', w); o[k] = {before, typed, afterTab, afterLeave, reopened: await read()};
            };
            await go('contact', 'contact', () => box('contact-contactPhone-control').fill('+9 999'), () => box('contact-contactPhone-control').inputValue(), 'masthead');
            await go('restrict', 'restrict', (f) => f.locator(ANCHOR.restrict).check(), () => page.locator(ANCHOR.restrict).isChecked(), null);
            await go('sidebar', 'sidebar', async () => { const b = page.locator(ANCHOR.sidebar).first(); await b.setChecked(!(await b.isChecked())); }, () => page.locator(ANCHOR.sidebar).first().isChecked(), 'appearance-masthead');
            if (!isOPS) { const id = 'information-readerInformation-control-en'; await go('information', 'information', () => type(id, 'Unsaved words.'), () => page.evaluate((i) => window.tinymce.get(i).getContent(), id), 'privacy'); }
        });

        if (on('one')) await sect('one', async (o) => {
            const {table, id} = app.contextTables; const keep = outFile('k3-enabled.json');
            const restore = () => { if (!fs.existsSync(keep)) return; const l = JSON.parse(fs.readFileSync(keep, 'utf8')); if (l.length) sql(app, `UPDATE ${table} SET enabled=1 WHERE ${id} IN (${l.join(',')})`); fs.unlinkSync(keep); };
            restore();
            const enabled = () => sql(app, `SELECT ${id} FROM ${table} WHERE enabled=1 ORDER BY ${id}`).split('\n').filter(Boolean).map(Number);
            const before = enabled(); fs.writeFileSync(keep, JSON.stringify(before)); o.before = before.length;
            const base = sql(app, `SELECT ${id} FROM ${table} WHERE path='${app.contextPath}'`); const other = sql(app, `SELECT ${id} FROM ${table} WHERE path='${S.t}a'`);
            const look = async (k) => {
                const h = await visit(app.url('/index.php/index'), `one-${k}-home`); const r = await visit(app.url('/'), null); const w = await visit(app.url('/index.php/index/about/aboutThisPublishingSystem'), `one-${k}-software`);
                o[k] = {enabled: enabled().length, home: {url: h.url, h1: h.h1, main: flat(h.main, 300), logo: h.logo && h.logo.href}, root: r.url, software: {url: w.url, main: flat(w.main), logo: w.logo && w.logo.href}};
                await g.goto(app.url('/index.php/index')); await idle(g); await g.locator('.pkp_brand_footer a').click(); await g.waitForLoadState('load'); const f = await facts(g); o[k].logoPressed = {url: rel(g.url()), h1: f.h1, main: flat(f.main, 220)};
            };
            try {
                sql(app, `UPDATE ${table} SET enabled=0 WHERE ${id} <> ${base}`); await look('oneContext');
                sql(app, `UPDATE ${table} SET enabled=1 WHERE ${id} = ${other}`); await look('twoContexts');
            } finally { restore(); }
            o.after = enabled().length;
        });
    } finally {
        record('k3-facts', {[`asked-${PARTS.join('+').slice(0, 40)}`]: asked}, {merge: true});
        await main.close().catch(() => {}); await guest.close().catch(() => {});
    }
});
