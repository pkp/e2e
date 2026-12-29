// U10 claim check, chunk IK6 (housekeeping 2026-12-29): three incidental rows first seen on stable-3_5_0, driven on `main`.
//   pictures  Fields, the upload boxes; Rules 18, 20, 27: a saved "Favicon", "Logo", "Homepage Image" and thumbnail (the
//             control: its file is kept, A20) removed and saved, then "Restore Original" pressed on the same page and saved;
//             the box before and after a reload (as the manager and as admin), the public pages (home, "About"), the manager's
//             own tab icon, and the file's address at each step; last the way round, the picture chosen anew.
//   summary   Rule 7: "Journal Summary" ticked with no summary typed, then with one, then with the text emptied again.
//   theme     Rule 4, 4b: a theme built on "Default Theme" ticked and chosen, "Default Theme" then unticked (and the other
//             order); "Save" under "Theme", the public pages, what the screens say; {OJS} "Eidos" (no parent) as the control.
// Runs, each twice (PROBE_RUN r1, r2):
//   PART=pictures,summary PROBE_FEATURE=inc-1229 PROBE_AGENT=ccIK6 PROBE_RUN=r1 \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> shared/playwright/checks/U10/I1229/looks.js
//   PART=theme (same env)  bin/app-lock.sh exclusive <app> -- node bin/probe.js <app> …/looks.js
//     on an installation of the script's own (ownServer); the uploaded theme's folder lands in the checkout's plugins/themes,
//     which every fleet of the app shares, hence `exclusive`; deleted on the Plugins list, and `finally` removes what is left.
// Needs lines/stable-3_5_0/shared/playwright/checks/U10-stable-3_5_0/K2/lib.js (the scratch theme's package, the pictures).
// No assertions: facts in facts-looks-<part>-<run>-<app>.json, a phase that stopped under its ERR key.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, outDir, ownServer} = require('../../../probe');
const {sleep, flat, rel, openTab, formFields, buildTheme, themeNames, themeFolder} =
    require('../../../../../lines/stable-3_5_0/shared/playwright/checks/U10-stable-3_5_0/K2/lib.js');

const PARTS = (process.env.PART || 'pictures,summary,theme').split(',');
const RUN = process.env.PROBE_RUN || 'r1';
const picture = (name, w, h, [r, g, b]) => ({name, mimeType: 'image/png', buffer: Buffer.from(execFileSync('php', ['-r', `$i=imagecreatetruecolor(${w},${h});imagefill($i,0,0,imagecolorallocate($i,${r},${g},${b}));ob_start();imagepng($i);echo base64_encode(ob_get_clean());`], {encoding: 'utf8'}), 'base64')});

/** A public page as data: the icon, the header, the homepage picture, the summary, the skip links, the styling. */
const PAGE = () => {
    const txt = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
    const bare = (h) => (h || '').replace(/^https?:\/\/[^/]+/, '');
    const pic = (i) => i && {src: bare(i.getAttribute('src')), alt: i.getAttribute('alt'), natural: i.naturalWidth, box: [Math.round(i.getBoundingClientRect().width), Math.round(i.getBoundingClientRect().height)]};
    const about = document.querySelector('.homepage_about'), head = document.querySelector('.pkp_structure_head');
    return {
        title: document.title,
        icons: [...document.querySelectorAll('link[rel~="icon"]')].map((l) => bare(l.getAttribute('href'))),
        logo: pic(document.querySelector('.pkp_site_name img')), name: txt(document.querySelector('.pkp_site_name')),
        homeImage: pic(document.querySelector('.homepage_image img, .page_homepage > img, .page_index_server > img')),
        about: about && {heading: txt(about.querySelector('h2')), text: txt(about), html: about.innerHTML.replace(/\s+/g, ' ').trim(), height: Math.round(about.getBoundingClientRect().height)},
        skip: [...document.querySelectorAll('.cmp_skip_to_content a')].map(txt),
        sheets: [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => bare(l.getAttribute('href')).slice(0, 110)),
        font: getComputedStyle(document.body).fontFamily.split(',')[0], headBg: head && getComputedStyle(head).backgroundColor,
        marker: txt(document.querySelector('[id$="-marker"]')), text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 250),
    };
};

forEachApp(async (app) => {
    const {WebsitePluginsPage} = require('../../../pages/PluginsPages.js');
    const root = path.resolve(app.root);
    const facts = (part) => (k, v) => { record(`facts-looks-${part}`, {[k]: v}, {merge: true}); console.log(`[looks ${app.name} ${RUN}] ${part}/${k}: ${JSON.stringify(v).slice(0, 2500)}`); };
    const people = (c) => [{username: `${c}m`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'}];

    /** One part's two browsers (the manager's, a visitor's) and helpers, on the fleet or on an own installation. */
    const stage = async (me, part) => {
        const M = await launch(me), V = await launch(me), page = M.page, vis = V.page, fact = facts(part), dialogs = [];
        page.on('dialog', (d) => { dialogs.push(`${d.type()}: ${flat(d.message(), 200)}`); d.accept().catch(() => {}); });
        const at = (c, p = '', l = 'en') => me.url(`/index.php/${c}${l ? `/${l}` : ''}${p}`);
        const snap = async (p, name, extra = {}) => { const s = await screen(p).catch((e) => ({screenError: flat(e.message)})); record(name, {...s, ...extra}); await shot(p, name).catch(() => {}); return s; };
        const step = async (name, fn) => { const o = {}; try { await fn(o); } catch (e) { o.ERR = flat(e.stack || e.message, 700); await snap(page, `err-${part}-${name}`).catch(() => {}); } fact(name, o); return o; };
        const read = async (p, url, name) => {
            const bad = []; const on = (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${rel(r.url()).slice(0, 120)}`); }; p.on('response', on);
            const r = await p.goto(url); await idle(p); p.off('response', on);
            const d = {status: r && r.status(), url: rel(p.url()), ...(await p.evaluate(PAGE)), bad}; if (name) await snap(p, name, {read: d}); return d;
        };
        const file = async (address) => { if (!address) return null; const r = await vis.request.get(me.url(address.replace(/\?.*$/, ''))); return `${r.status()} ${r.headers()['content-type'] || ''}`; };
        const as = async (u, c) => { await signOut(page).catch(() => {}); await signIn(page, u, c ? {contextPath: c} : {}); await idle(page); };
        const save = async (panel, re = /\/api\/v1\/contexts\/\d+(\/theme)?$/) => {
            const w = page.waitForResponse((r) => re.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: 30_000}).catch(() => null);
            await panel.getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w;
            const saved = await panel.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: 6000}).then(() => true).catch(() => false); await idle(page);
            return {status: r && r.status(), body: r && r.status() !== 200 ? flat(await r.text().catch(() => ''), 250) : undefined, saved, errors: await panel.locator('.pkpFieldError:visible').allInnerTexts()};
        };
        const close = async () => { await M.close().catch(() => {}); await V.close().catch(() => {}); };
        return {page, vis, fact, dialogs, at, snap, step, read, file, as, save, close, me};
    };

    if (PARTS.includes('pictures')) {
        const S = await stage(app, 'pictures'), {page, vis, at, snap, step, read, file, as, save} = S;
        const c = tag('ik6p'); const seeded = await app.api.createContext({tag: c, context: {name: `IK6 Pictures ${RUN}`, acronym: 'IKP'}, users: people(c)});
        note(`[${app.name}] ${RUN}: pictures ${c}`);
        const thumb = {ojs: 'journalThumbnail', omp: 'pressThumbnail', ops: 'serverThumbnail'}[app.name];
        const BOXES = {
            favicon: {form: 'appearanceAdvanced', side: 'advanced', f: picture('ik6-icon.png', 32, 32, [0, 120, 0]), of: (d) => d.icons[0]},
            pageHeaderLogoImage: {form: 'appearanceSetup', side: 'appearance-setup', f: picture('ik6-logo.png', 240, 80, [160, 30, 30]), alt: 'IK6 logo', of: (d) => d.logo && d.logo.src},
            homepageImage: {form: 'appearanceSetup', side: 'appearance-setup', f: picture('ik6-home.png', 600, 200, [30, 60, 160]), alt: 'IK6 home', of: (d) => d.homeImage && d.homeImage.src},
            [thumb]: {form: 'appearanceSetup', side: 'appearance-setup', f: picture('ik6-thumb.png', 100, 100, [160, 160, 0]), alt: 'IK6 thumb', of: () => null},
        };
        const stored = (n) => flat(sql(app, `SELECT setting_value FROM ${app.contextTables.settings} WHERE ${app.contextTables.id}=${seeded.contextId} AND setting_name='${n}'`), 300);
        try {
            await as(`${c}m`, c);
            for (const [n, b] of Object.entries(BOXES)) await step(n, async (o) => {
                const field = (pn) => pn.locator(`[id="${b.form}-${n}-control-en"]`).locator('xpath=ancestor::*[contains(concat(" ",normalize-space(@class)," ")," pkpFormField ")][1]');
                const box = (pn) => field(pn).evaluate((r) => {
                    const v = (e) => e.getClientRects().length && !e.closest('.-screenReader'); const t = (e) => e.innerText.replace(/\s+/g, ' ').trim(); const i = [...r.querySelectorAll('img.pkpFormField--uploadImage__thumbnail')][0];
                    return {buttons: [...r.querySelectorAll('button')].filter(v).map((x) => t(x) + (x.disabled ? ' [disabled]' : '')), preview: i ? {src: i.getAttribute('src').replace(/^https?:\/\/[^/]+/, ''), natural: i.naturalWidth, alt: i.getAttribute('alt')} : null, altText: [...r.querySelectorAll('input[type=text]')].filter(v).map((x) => x.value), dropArea: [...r.querySelectorAll('.dropzone')].some(v)};
                });
                const open = async () => { const pn = await openTab(page, app, c, 'appearance', b.side); await field(pn).scrollIntoViewIfNeeded(); await sleep(800); return pn; };
                const press = async (pn, name) => { await field(pn).locator('button:not(.-screenReader button)').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)}).first().click(); await sleep(800); };
                const put = async (pn) => {
                    const w = page.waitForResponse((r) => /temporaryFiles/.test(r.url()), {timeout: 15_000}); await pn.locator(`[id="${b.form}-${n}-hiddenFileId-en"]`).setInputFiles(b.f); const r = await w; await idle(page); await sleep(900);
                    if (b.alt) await field(pn).locator('input[type=text]').first().fill(b.alt); return r.status();
                };
                const publicly = async (name) => { const d = await read(vis, at(c), name); const m = await page.context().newPage(); let manager; try { await m.goto(at(c, '/dashboard/editorial')); await idle(m); manager = await m.evaluate(() => [...document.querySelectorAll('link[rel~="icon"]')].map((l) => l.getAttribute('href').replace(/^https?:\/\/[^/]+/, ''))); } finally { await m.close(); } const a = await read(vis, at(c, '/about')); return {icons: d.icons, logo: d.logo, name: d.name, homeImage: d.homeImage, bad: d.bad, about: {icons: a.icons, logo: a.logo, bad: a.bad}, managerIcons: manager}; };
                // set
                let pn = await open(); o.fresh = await box(pn); o.upload = await put(pn); o.save = await save(pn); o.boxSaved = await box(pn);
                pn = await open(); o.boxOpened = await box(pn); o.stored = stored(n); await snap(page, `${n}-1-set`); await loc(page, `${n}: the field`, field(pn));
                o.set = await publicly(`${n}-1-home`); const name = JSON.parse(o.stored).uploadName; const dir = rel((o.boxOpened.preview || {}).src).replace(/[^/]*$/, ''); const address = o.address = b.of(o.set) || `${dir}${name}`; o.file = await file(address);
                // removed and saved, the page kept
                await press(pn, 'Remove'); o.boxRemoved = await box(pn); o.removeSave = await save(pn); o.boxRemovedSaved = await box(pn); await snap(page, `${n}-2-removed-saved`);
                o.storedRemoved = stored(n); o.removed = await publicly(`${n}-2-home`); o.fileRemoved = await file(address);
                // "Restore Original" on the same page, saved
                await press(pn, 'Restore Original'); o.boxRestored = await box(pn); await snap(page, `${n}-3-restored`); o.restoreSave = await save(pn); o.boxRestoredSaved = await box(pn); const s = await snap(page, `${n}-4-restored-saved`); o.notices = s.notices;
                o.storedRestored = stored(n); o.restored = await publicly(`${n}-4-home`); o.fileRestored = await file(b.of(o.restored) || address);
                pn = await open(); o.boxReloaded = await box(pn); await snap(page, `${n}-5-reloaded`);
                await as('admin'); pn = await open(); o.boxAdmin = await box(pn); await as(`${c}m`, c);
                // removed again, saved, the page loaded again: is "Restore Original" still offered?
                pn = await open(); await press(pn, 'Remove'); o.removeAgain = await save(pn); pn = await open(); o.boxRemovedReloaded = await box(pn); await snap(page, `${n}-6-removed-reloaded`);
                // the way round: chosen anew
                await put(pn); o.anewSave = await save(pn); o.anew = await publicly(null); o.fileAnew = await file(b.of(o.anew) || address);
            });
        } finally { S.fact('end', {dialogs: S.dialogs}); await S.close(); }
    }

    if (PARTS.includes('summary')) {
        const S = await stage(app, 'summary'), {page, vis, at, snap, step, read, as, save} = S;
        const c = tag('ik6s'); await app.api.createContext({tag: c, context: {name: `IK6 Summary ${RUN}`, acronym: 'IKS', country: 'CA'}, users: people(c)});
        note(`[${app.name}] ${RUN}: summary ${c}`);
        const look = async (name) => { const v = await read(vis, at(c), name); const m = await read(page, at(c)); return {visitor: {about: v.about, skip: v.skip, bad: v.bad}, manager: {about: m.about, skip: m.skip}, aboutPage: flat((await read(vis, at(c, '/about'))).text, 250)}; };
        const themeBox = async (value) => { const pn = await openTab(page, app, c, 'appearance', 'theme'); const b = pn.getByRole('checkbox', {name: /^Show the (journal|press|server) summary on the homepage\.$/}); const was = await b.isChecked(); await b.setChecked(value); const r = await save(pn); const s = await snap(page, `summary-tab-${value}`); return {was, ...r, notices: s.notices, fields: (await formFields(pn)).fields.filter((f) => /Summary/.test(f.label || '')).map((f) => ({label: f.label, description: f.description, options: f.options}))}; };
        const type = async (text) => {
            await page.goto(at(c, '/management/settings/context')); await idle(page); const id = 'masthead-description-control-en';
            await page.waitForFunction((x) => window.tinymce && window.tinymce.get(x) && window.tinymce.get(x).initialized, id, {timeout: 30_000});
            const body = page.frameLocator(`[id="${id}_ifr"]`).locator('body'); const was = flat(await body.innerText()); await body.click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); if (text) await page.keyboard.type(text); await sleep(400);
            const r = await save(page.locator(`[id="${id}"]`).locator('xpath=ancestor::form[1]')); await snap(page, `summary-masthead-${text ? 'typed' : 'emptied'}`); return {was, ...r};
        };
        try {
            await as(`${c}m`, c);
            await step('unticked', async (o) => { o.home = await look('summary-0-home'); });
            await step('ticked-empty', async (o) => { o.save = await themeBox(true); o.home = await look('summary-1-home-empty'); });
            await step('typed', async (o) => { o.masthead = await type('A summary of the IK6 check.'); o.home = await look('summary-2-home-typed'); });
            await step('emptied', async (o) => { o.masthead = await type(''); o.home = await look('summary-3-home-emptied'); });
            await step('unticked-again', async (o) => { o.save = await themeBox(false); o.home = await look('summary-4-home-unticked'); });
        } finally { S.fact('end', {dialogs: S.dialogs}); await S.close(); }
    }

    if (PARTS.includes('theme')) {
        const c = tag('ik6t'); const {contextId} = await app.api.createContext({tag: c, context: {name: `IK6 Themed ${RUN}`, acronym: 'IKT'}, users: people(c)});
        const product = c.replace(/[^a-z0-9]/g, ''), T = themeNames(product), DID = 'defaultthemeplugin';
        const own = await ownServer(app), S = await stage(own.app, 'theme'), {page, vis, at, snap, step, read, as, save} = S;
        const git = () => execFileSync('git', ['-C', root, 'status', '--porcelain', '--', 'plugins']).toString().trim();
        const list = async () => { const p = new WebsitePluginsPage(page, c); await p.goto(); return p.list; };
        const tick = async (id) => { await (await list()).tick(id); await sleep(400); return (await screen(page)).notices; };
        const untick = async (id, name) => { const l = await list(); const w = await l.pressTicked(id); const said = flat(await w.innerText()); if (name) await snap(page, `${name}-window`); await l.confirmDisable(id); await sleep(400); const s = await snap(page, name || 'theme-untick'); return {window: said, notices: s.notices}; };
        const brief = (d) => ({status: d.status, font: d.font, headBg: d.headBg, sheets: d.sheets, marker: d.marker, bad: d.bad});
        const looks = async (name) => ({home: brief(await read(vis, at(c), `${name}-home`)), about: brief(await read(vis, at(c, '/about'))), login: brief(await read(vis, at(c, '/login'))), manager: brief(await read(page, at(c)))});
        const tab = async (name, {choose, press = false} = {}) => {
            const pn = await openTab(page, own.app, c, 'appearance', 'theme'); const sel = pn.locator('select').first();
            const now = async () => ({...(await sel.evaluate((s) => ({options: [...s.options].map((x) => x.text.trim()), chosen: s.selectedIndex >= 0 ? s.options[s.selectedIndex].text.trim() : null}))), fields: ((await formFields(pn)).fields || []).map((f) => flat(f.label, 50))});
            const o = {opened: await now()}; if (choose) { await sel.selectOption({label: choose}); await sleep(700); o.chosen = await now(); }
            if (choose || press) o.save = await save(pn); const s = await snap(page, name); o.notices = s.notices; o.panel = flat(await pn.innerText(), 700); return o;
        };
        const stored = () => sql(own.app, `SELECT setting_value FROM ${own.app.contextTables.settings} WHERE ${own.app.contextTables.id}=${contextId} AND setting_name='themePluginPath'`);
        S.fact('start', {c, product, git: git()}); note(`[${app.name}] ${RUN}: theme ${c}, on an ownServer()`);
        try {
            await as('admin');
            await step('install', async (o) => { const w = await (await list()).openUpload(); await w.chooseFile(buildTheme(outDir(), {appName: app.name, appRoot: root, product})); o.status = (await w.save()).status(); await idle(page); o.folder = !!themeFolder(root, product); });
            await as(`${c}m`, c);
            await step('chosen', async (o) => { o.before = await looks('theme-0'); o.tick = await tick(T.id); o.tab = await tab('theme-1-tab', {choose: T.display}); o.stored = stored(); o.looks = await looks('theme-1'); });
            await step('default-off', async (o) => { o.untick = await untick(DID, 'theme-2-untick'); o.looks = await looks('theme-2'); o.tab = await tab('theme-2-tab'); o.saved = await tab('theme-2-tab-saved', {press: true}); o.stored = stored(); o.looksSaved = await looks('theme-2-saved'); });
            await step('default-on', async (o) => { o.tick = await tick(DID); o.looks = await looks('theme-3'); o.back = await tab('theme-3-tab', {choose: 'Default Theme'}); });
            await step('off-first', async (o) => { await untick(DID); o.tab = await tab('theme-4-tab', {choose: T.display}); o.stored = stored(); o.looks = await looks('theme-4'); await tick(DID); o.looksOn = await looks('theme-4-on'); });
            if (app.name === 'ojs') await step('eidos', async (o) => { const l = await list(); const eid = 'eidostheme'; await l.tick(eid); o.tab = await tab('theme-5-tab', {choose: 'Eidos'}); o.on = await looks('theme-5'); await untick(DID); o.off = await looks('theme-6'); o.save = await tab('theme-6-tab', {press: true}); await tick(DID); });
        } finally {
            await step('clean', async (o) => { await as('admin'); const l = await list(); await l.openDelete(T.id); o.status = (await l.confirmDelete()).status(); await idle(page); });
            const left = themeFolder(root, product); if (left) fs.rmSync(left, {recursive: true, force: true});
            S.fact('end', {left, git: git(), dialogs: S.dialogs}); await S.close(); own.close();
        }
    }
});
