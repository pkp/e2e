// U10 on stable-3_5_0, claim check K3: Settings › Website › "Appearance" › "Setup" and its upload
// boxes ("Advanced"'s two among them), "Page Footer", "Sidebar", what the public pages make of them.
// Spec: lines/stable-3_5_0/docs/specs/U10-appearance-and-theming.md, Fields "The upload boxes" and
// "Setup", Rules 20–25 and 35, Settings bullets 9–14 and 23, register A2, A3 (the Sidebar's half),
// A4, A7, A12, A15, A16, A17, A20, A22, OMP1 and the retired A21.
//
// main's kept scripts run on this version as they stand and hold the basic walk. A re-run needs them:
//   L='PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U10-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1'
//   env $L bin/app-lock.sh shared <app> -- node bin/probe.js <app> shared/playwright/checks/U10/K3/k3.js
//   env $L bin/app-lock.sh shared <app> -- node bin/probe.js <app> shared/playwright/checks/U10/SW04/sw04.js
//   env $L PHASES=block,a3,a3b,thumb bin/app-lock.sh shared <app> -- node bin/probe.js <app> shared/playwright/checks/U10/I05/i05.js
//   env $L bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U10-stable-3_5_0/K3/k3.js
// The second run is the same under PROBE_RUN=s2. Beside this file: lib.js, no script of its own.
//
// PART: a comma list; the default is every part. Each part seeds its own scratch context(s), tag
// prefix u10sk3, and signs in as that context's manager; the public side is a second, signed-out browser.
//   boxes    the five upload boxes: empty, holding an unsaved picture, saved (same page and reload), the
//            keyboard's hidden "Upload File", "Restore Original", a replacement saved without a description
//   refuse   a file each box refuses, by "Upload File" and by a drop; "Remove file"; a picture after it;
//            two form languages; a picture over the size limit; what a reload loses (A7, A15)
//   server   A16: a picture of a type the server does not store (BMP, SVG, WebP, a mismatched ending) at
//            "Save", per box; a good picture lost beside it; the style sheet whatever it holds (A21)
//   request  A16: an upload the server refuses, on an ownServer() whose PHP limits are both 8M (through
//            PHP_INI_SCAN_DIR), and one sent after the session ended in another tab
//   remove   A20, A22: "Remove", and a replacement of the same and of another type, for the four pictures;
//            the old addresses signed out; the thumbnail in two languages; the site's list
//   logo     Rule 20 at its ends: a tall, a small and a wide logo; the link's name without a description
//   pages    Rules 20, 22, 24: logo, footer and sidebar on every kind of public page
//   footer   "Page Footer": the bar's buttons, the source-code view, a picture, per language
//   sidebar  Rules 23–24, A3, A17: every block plugin turned on by its box, the list, the arrows, the saved
//            order, the public sidebar, the boxes' and arrows' names in English and French
//   rule25   Rule 25, A4: a block between two others, its plugin off and on; the list on the page still
//            open; the refused "Save"; the three ways round
//   french   Rule 35, A12, A7's and A16's reach: the French boxes of both tabs, then the announcement,
//            highlight, category and cover windows and the submission wizard
//   site     the site's "Sidebar" list and "Logo" (A3, A16, A22), on an ownServer()
//   reach    A16's reach: the same upload after signing out, at every other box: the thumbnail, "Favicon",
//            the style sheet, an announcement's, a highlight's and a cover's picture, the site's logo and
//            style sheet (nothing is saved)
//   feedblock  {OJS} the pages the announcement feed's placed block shows on (Rule 24)
//   books    {OMP} "Featured Books", "New Releases", "Order of monographs"
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, outDir, ownServer, serverLog} = require('../../../probe');
const K = require('./lib');
const {T, sleep, flat, bare, F, openSide, save, foot, B, box, choose, drop, press, alt, look} = K;

const ALL = ['boxes', 'refuse', 'server', 'request', 'remove', 'logo', 'pages', 'footer', 'sidebar', 'rule25', 'french', 'site', 'reach', 'feedblock', 'books'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const THUMB = {ojs: 'journalThumbnail', omp: 'pressThumbnail', ops: 'serverThumbnail'};
const BILING = {primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};
const UIFR = {primaryLocale: 'en', supportedLocales: ['en', 'fr_CA']};

forEachApp(async (app) => {
    const isOMP = app.name === 'omp';
    const isOPS = app.name === 'ops';
    const facts = {app: app.name, run: process.env.PROBE_RUN || null};
    const M = await launch(app);
    const V = await launch(app);
    const page = M.page;
    const vis = V.page;
    const dialogs = [];
    page.on('dialog', (d) => { dialogs.push({type: d.type(), message: d.message()}); d.accept().catch(() => {}); });
    let part = '';
    const fact = (k, v) => {
        (facts[part] ??= {})[k] = v;
        console.log(`[k3 ${app.name}] ${part}/${k}: ${flat(JSON.stringify(v), 700)}`);
        fs.writeFileSync(outFile(`k3-facts-${part}.json`), JSON.stringify(facts[part], null, 1));
    };
    const snap = async (name, p = page) => { record(`${part}-${name}`, await screen(p).catch((e) => ({error: String(e.message)}))); await shot(p, `${part}-${name}`).catch(() => {}); };
    const step = async (name, fn) => {
        if (process.env.STEP && !process.env.STEP.split(',').includes(name)) return;
        const n = dialogs.length;
        try { await fn(); } catch (e) { fact(`ERROR-${name}`, flat(e.stack, 900)); await shot(page, `${part}-error-${name}`).catch(() => {}); }
        if (dialogs.length > n) fact(`dialogs-${name}`, dialogs.slice(n));
    };
    const seed = async (sfx, {context = {}, ...rest} = {}) => {
        const t = `${tag('u10sk3')}${sfx}`;
        const c = await app.api.createContext({tag: t, context: {name: `K3 ${sfx} ${t}`, acronym: 'K3', ...context}, users: [
            {username: `${t}mgr`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'},
            {username: `${t}au`, roles: ['author'], givenName: 'Ava', familyName: 'Author'}], ...rest});
        fact(`seed-${sfx}`, {path: t, id: c.contextId});
        return {path: t, id: c.contextId, mgr: `${t}mgr`, au: `${t}au`};
    };
    const url = (c, p = '', l = 'en') => app.url(`/index.php/${c.path}/${l}${p}`);
    const bareUrl = (c, p = '') => app.url(`/index.php/${c.path}${p}`);
    const website = (c, l) => (l ? url(c, '/management/settings/website', l) : bareUrl(c, '/management/settings/website'));
    const boxes = {
        logo: ['setup', B('appearanceSetup', 'pageHeaderLogoImage')],
        thumb: ['setup', B('appearanceSetup', THUMB[app.name])],
        home: ['setup', B('appearanceSetup', 'homepageImage')],
        favicon: ['advanced', B('appearanceAdvanced', 'favicon')],
        sheet: ['advanced', B('appearanceAdvanced', 'styleSheet', null)],
    };
    const inFr = (b) => ({...b, sfx: '-fr_CA'});
    const showFrench = async (side) => { await K.formOf(page, side).locator('.pkpFormLocales').getByRole('button', {name: /French|Français/}).first().click(); await sleep(700); };

    const run = {};

    // ---------------------------------------------------------------- boxes
    run.boxes = async () => {
        const c = await seed('bx');
        await signIn(page, c.mgr, {contextPath: c.path});
        for (const side of ['setup', 'advanced']) {
            const mine = Object.entries(boxes).filter(([, [s]]) => s === side);
            await step(`${side}-first`, async () => {
                await openSide(page, website(c), side);
                for (const [k, [, b]] of mine) {
                    const file = k === 'sheet' ? F.css : F.red;
                    const o = {empty: await box(page, b)};
                    o.choose = await choose(page, b, file);
                    o.held = await box(page, b);
                    if (k === 'logo') { await snap('logo-held'); await loc(page, 'Setup: "Logo" › "Upload File"', K.at(page, b, 'clickable')); await loc(page, 'Setup: "Logo" › "Alternate text"', alt(page, b)); }
                    o.removePressed = await press(page, b, 'Remove');
                    o.removed = await box(page, b);
                    o.again = await choose(page, b, file);
                    if (k !== 'sheet') await alt(page, b).fill(`Text of ${k}`);
                    fact(`${k}-1-new`, o);
                }
                fact(`${side}-2-save`, await save(page, side));
                for (const [k, [, b]] of mine) {
                    const o = {savedSamePage: await box(page, b)};
                    o.removePressed = await press(page, b, 'Remove');
                    o.removedSamePage = await box(page, b);
                    fact(`${k}-2-same-page`, o);
                }
                await snap(`${side}-saved-then-removed-unsaved`);
            });
            await step(`${side}-reloaded`, async () => {
                await openSide(page, website(c), side);
                await snap(`${side}-reloaded`);
                for (const [k, [, b]] of mine) {
                    const o = {opened: await box(page, b)};
                    o.mouseOnHidden = await choose(page, b, F.blue);
                    // Tab from the last thing on screen in the box to the hidden "Upload File"
                    await K.fieldOf(page, b).getByRole('button', {name: 'Remove', exact: true}).first().focus();
                    const up = K.at(page, b, 'clickable');
                    let tabs = 0;
                    for (; tabs < 6; tabs++) { if (await up.evaluate((e) => e === document.activeElement)) break; await page.keyboard.press('Tab'); }
                    o.tabsToHiddenUpload = await up.evaluate((e) => e === document.activeElement) ? tabs : null;
                    o.keyboard = await choose(page, b, k === 'sheet' ? F.css2 : F.blue, {keyboard: true});
                    o.replaced = await box(page, b);
                    o.restorePressed = await press(page, b, 'Restore Original');
                    o.restored = await box(page, b);
                    o.removePressed = await press(page, b, 'Remove');
                    o.removed = await box(page, b);
                    o.restorePressed2 = await press(page, b, 'Restore Original');
                    o.restored2 = await box(page, b);
                    fact(`${k}-3-saved`, o);
                }
                // each saved picture replaced and saved as it is, the "Alternate text" box left empty
                for (const [k, [, b]] of mine) { await press(page, b, 'Remove'); fact(`${k}-4-replace`, {choose: await choose(page, b, k === 'sheet' ? F.css2 : F.blue), box: await box(page, b)}); }
                await snap(`${side}-replaced-unsaved`);
                const before = await look(vis, url(c), `${side}-visitor-before-save`);
                fact(`${side}-4-visitor-before-save`, {logo: before.logo});
                fact(`${side}-4-save`, await save(page, side));
                await openSide(page, website(c), side);
                for (const [k, [, b]] of mine) fact(`${k}-5-reloaded`, await box(page, b));
                const after = await look(vis, url(c), `${side}-visitor-after`);
                fact(`${side}-5-visitor`, {logo: after.logo, link: after.link});
            });
            await step(`${side}-leave`, async () => {
                await openSide(page, website(c), side);
                const [k, [, b]] = mine[0];
                await press(page, b, 'Remove');
                await page.locator('[id="theme-button"]').click(); await sleep(500);
                await page.locator(`[id="${K.SIDE[side]}-button"]`).click(); await sleep(500);
                const back = await box(page, b);
                await page.goto(url(c, '/management/settings/context')); await idle(page);
                const away = bare(page.url());
                await openSide(page, website(c), side);
                fact(`${side}-6-left-unsaved`, {box: k, afterSideTab: back, away, onReturn: await box(page, b)});
            });
        }
    };

    // ---------------------------------------------------------------- refuse
    run.refuse = async () => {
        const c = await seed('rf', {context: BILING});
        await signIn(page, c.mgr, {contextPath: c.path});
        for (const [k, [side, b]] of Object.entries(boxes)) {
            const bad = k === 'sheet' ? F.red : F.pdf;
            const good = k === 'sheet' ? F.css : F.red;
            await step(k, async () => {
                const o = {};
                await openSide(page, website(c), side);
                o.beforeFoot = await foot(page, side);
                o.refused = await choose(page, b, bad);
                o.box = await box(page, b); o.foot = await foot(page, side);
                await snap(`${k}-refused`);
                o.secondTry = await choose(page, b, good);
                o.jump = await (async () => { const j = K.formOf(page, side).getByRole('button', {name: 'Jump to next error', exact: true}); if (!(await j.count())) return null; await j.click(); await sleep(500); return page.evaluate(() => { const e = document.activeElement; return `${e.tagName}#${e.id}`; }); })();
                o.removeFile = await K.hoverAndRemove(page, b);
                o.footAfterRemoveFile = await foot(page, side);
                await snap(`${k}-remove-file`);
                o.pictureAfter = await choose(page, b, good);
                o.boxAfterPicture = await box(page, b); o.footAfterPicture = await foot(page, side);
                await openSide(page, website(c), side);
                o.refused2 = await choose(page, b, bad);
                o.droppedGood = await drop(page, b, good);
                o.boxAfterDrop = await box(page, b); o.footAfterDrop = await foot(page, side);
                await openSide(page, website(c), side);
                o.droppedBad = await drop(page, b, bad);
                o.boxAfterBadDrop = await box(page, b); o.footAfterBadDrop = await foot(page, side);
                fact(k, o);
            });
        }
        const lb = boxes.logo[1];
        await step('two-languages', async () => {
            const o = {};
            await openSide(page, website(c), 'setup');
            await showFrench('setup');
            await choose(page, lb, F.pdf); o.enRefused = await foot(page, 'setup');
            await choose(page, inFr(lb), F.pdf); o.bothRefused = await foot(page, 'setup');
            await snap('two-languages-refused');
            const r = await K.hoverAndRemove(page, lb);
            o.enRemoved = {pressed: r.pressed, en: r.after.errors, fr: await box(page, inFr(lb)), foot: await foot(page, 'setup')};
            await snap('two-languages-en-removed');
            o.save = o.enRemoved.foot.saveDisabled ? null : await save(page, 'setup');
            fact('two-languages', o);
        });
        await step('big', async () => {
            const o = {};
            await openSide(page, website(c), 'setup');
            o.choose = await choose(page, lb, F.big);
            o.box = await box(page, lb); o.foot = await foot(page, 'setup');
            await snap('big');
            fact('big', o);
        });
        await step('reload-loses', async () => {
            await openSide(page, website(c), 'setup');
            await K.typeFooter(page, 'Typed before the refusal');
            await choose(page, lb, F.pdf);
            const f = await foot(page, 'setup');
            await page.reload(); await idle(page);
            await openSide(page, website(c), 'setup');
            fact('reload-loses', {foot: f, footer: await K.footerOf(page), box: await box(page, lb), after: await foot(page, 'setup')});
        });
    };

    // ---------------------------------------------------------------- server (A16's "Save", A21)
    run.server = async () => {
        const c = await seed('sv', {context: BILING});
        await signIn(page, c.mgr, {contextPath: c.path});
        const visitor = async () => { const v = await look(vis, url(c)); return {logo: v.logo, name: v.link && v.link.text}; };
        for (const k of ['logo', 'thumb', 'home', 'favicon']) {
            const [side, b] = boxes[k];
            await step(`${k}-bmp`, async () => {
                const o = {};
                await openSide(page, website(c), side);
                o.chosen = await choose(page, b, F.bmp); o.save = await save(page, side); o.box = await box(page, b);
                await snap(`${k}-bmp-over-nothing`);
                o.pressedAgain = await save(page, side);
                await openSide(page, website(c), side);
                o.reloaded = await box(page, b); o.visitor = await visitor();
                // over a saved one
                await choose(page, b, F.red); await alt(page, b).fill(`Saved ${k}`); o.good = await save(page, side);
                await openSide(page, website(c), side);
                const src = (await box(page, b)).picture;
                o.stored = src; if (src) o.storedRead = await K.anon(app, src.src);
                await press(page, b, 'Remove');
                o.chosen2 = await choose(page, b, F.bmp); o.save2 = await save(page, side); o.box2 = await box(page, b);
                await snap(`${k}-bmp-over-saved`);
                o.visitor2 = await visitor();
                await openSide(page, website(c), side);
                o.reloaded2 = await box(page, b); if (src) o.storedRead2 = await K.anon(app, src.src);
                o.visitor3 = await visitor();
                fact(`${k}-bmp`, o);
            });
        }
        await step('types', async () => {
            for (const n of ['svg', 'pngAsJpg', 'webp', 'gif', 'jpg']) {
                const b = boxes.logo[1];
                await openSide(page, website(c), 'setup');
                await press(page, b, 'Remove');
                const o = {chosen: await choose(page, b, F[n]), save: await save(page, 'setup'), box: await box(page, b)};
                await openSide(page, website(c), 'setup');
                o.reloaded = await box(page, b); o.visitor = await visitor();
                fact(`type-${n}`, o);
            }
        });
        await step('favicon-types', async () => {
            for (const n of ['jpgAsPng', 'ico']) {
                const b = boxes.favicon[1];
                await openSide(page, website(c), 'advanced');
                await press(page, b, 'Remove').catch(() => {});
                const o = {chosen: await choose(page, b, F[n]), save: await save(page, 'advanced'), box: await box(page, b)};
                await openSide(page, website(c), 'advanced');
                o.reloaded = await box(page, b);
                fact(`favicon-${n}`, o);
            }
        });
        await step('mixed', async () => {
            const o = {}; const lb = boxes.logo[1]; const hb = boxes.home[1];
            await openSide(page, website(c), 'setup');
            await press(page, lb, 'Remove'); await press(page, hb, 'Remove');
            await choose(page, hb, F.blue); await choose(page, lb, F.bmp);
            await K.typeFooter(page, 'Footer beside a refused logo');
            o.save = await save(page, 'setup'); o.logo = await box(page, lb); o.home = await box(page, hb);
            await snap('mixed-refused');
            await press(page, lb, 'Remove'); o.logoAgain = await choose(page, lb, F.red);
            o.save2 = await save(page, 'setup'); o.home2 = await box(page, hb); o.logo2 = await box(page, lb);
            await snap('mixed-second-save');
            await press(page, hb, 'Remove'); o.homeAgain = await choose(page, hb, F.blue);
            o.save3 = await save(page, 'setup');
            await openSide(page, website(c), 'setup');
            o.reloaded = {logo: await box(page, lb), home: await box(page, hb), footer: await K.footerOf(page)};
            fact('mixed', o);
        });
        await step('sheet', async () => {
            const b = boxes.sheet[1];
            for (const n of ['css', 'cssEmpty', 'cssText']) {
                const o = {};
                await openSide(page, website(c), 'advanced');
                await press(page, b, 'Remove');
                o.chosen = await choose(page, b, F[n]); o.box = await box(page, b); o.save = await save(page, 'advanced');
                await openSide(page, website(c), 'advanced');
                o.reloaded = await box(page, b);
                const v = await look(vis, url(c));
                o.linked = await vis.locator('link[rel="stylesheet"]').evaluateAll((ls) => ls.map((l) => l.href.replace(/https?:\/\/[^/]+/, '')).filter((h) => /styleSheet/.test(h)));
                if (o.linked[0]) o.file = await K.anon(app, o.linked[0]);
                o.status = v.status;
                fact(`sheet-${n}`, o);
            }
        });
    };

    // ---------------------------------------------------------------- request (A16's upload)
    run.request = async () => {
        const c = await seed('rq');
        await step('limits', async () => {
            const d = outFile('ini.d'); fs.mkdirSync(d, {recursive: true});
            fs.writeFileSync(path.join(d, 'k3.ini'), 'upload_max_filesize=8M\npost_max_size=8M\ndisplay_errors=Off\n');
            const old = process.env.PHP_INI_SCAN_DIR;
            process.env.PHP_INI_SCAN_DIR = `:${d}`;
            const own = await ownServer(app);
            if (old === undefined) delete process.env.PHP_INI_SCAN_DIR; else process.env.PHP_INI_SCAN_DIR = old;
            const W = await launch(own.app);
            try {
                const p = W.page;
                await signIn(p, c.mgr, {contextPath: c.path});
                await openSide(p, own.app.url(`/index.php/${c.path}/management/settings/website`), 'setup');
                for (const k of ['logo', 'home']) {
                    const b = boxes[k][1];
                    const o = {};
                    o.exact = await choose(p, b, K.pngOf('k3-exactly-8mib.png', 8 * 1024 * 1024));
                    o.box = await box(p, b); o.foot = await foot(p, 'setup');
                    record(`${part}-${k}-exact`, await screen(p)); await shot(p, `${part}-${k}-exact`, {viewport: true});
                    o.icon = await K.fieldOf(p, b).locator('.pkpFieldError').evaluateAll((e) => e.map((x) => ({w: x.offsetWidth, h: x.offsetHeight, svg: !!x.querySelector('svg')})));
                    fact(`limits-${k}`, o);
                }
                const lb = boxes.logo[1];
                await openSide(p, own.app.url(`/index.php/${c.path}/management/settings/website`), 'setup');
                const over = {chosen: await choose(p, lb, K.pngOf('k3-9mib.png', 9 * 1024 * 1024)), box: await box(p, lb)};
                await openSide(p, own.app.url(`/index.php/${c.path}/management/settings/website`), 'setup');
                fact('limits-neighbours', {over, under: {chosen: await choose(p, lb, K.pngOf('k3-7mib.png', 7 * 1024 * 1024)), box: await box(p, lb)}});
            } finally { await W.close().catch(() => {}); own.close(); fs.rmSync(d, {recursive: true, force: true}); }
        });
        await step('signed-out', async () => {
            await signIn(page, c.mgr, {contextPath: c.path});
            await openSide(page, website(c), 'setup');
            const other = await page.context().newPage();
            await other.goto(url(c, '/login/signOut')); await sleep(1500);
            const o = {otherTab: bare(other.url())};
            await other.close();
            o.chosen = await choose(page, boxes.logo[1], F.red);
            o.box = await box(page, boxes.logo[1]); o.foot = await foot(page, 'setup');
            await shot(page, 'request-signed-out', {viewport: true});
            fact('signed-out', o);
        });
    };

    // ---------------------------------------------------------------- remove (A20, A22)
    run.remove = async () => {
        const c = await seed('rm', {context: BILING});
        const dir = path.join(app.root, 'public', {ojs: 'journals', omp: 'presses', ops: 'contexts'}[app.name], String(c.id));
        const files = () => { try { return fs.readdirSync(dir).sort(); } catch { return []; } };
        const pics = ['logo', 'thumb', 'home', 'favicon'];
        await signIn(page, c.mgr, {contextPath: c.path});
        const put = async (file, {first = false} = {}) => {
            const o = {};
            for (const side of ['setup', 'advanced']) {
                await openSide(page, website(c), side);
                for (const k of pics.filter((x) => boxes[x][0] === side)) {
                    const b = boxes[k][1];
                    if (!first) await press(page, b, 'Remove');
                    if (file) await choose(page, b, typeof file === 'function' ? file(k) : file);
                }
                o[side] = await save(page, side);
                for (const k of pics.filter((x) => boxes[x][0] === side)) o[`${k}-samePage`] = await box(page, boxes[k][1]).then((x) => ({buttons: x.onScreenButtons, picture: x.picture && x.picture.src}));
            }
            return o;
        };
        const read = async (known = {}) => {
            const o = {src: {}};
            for (const side of ['setup', 'advanced']) {
                await openSide(page, website(c), side);
                for (const k of pics.filter((x) => boxes[x][0] === side)) { const x = await box(page, boxes[k][1]); o.src[k] = x.picture ? x.picture.src : null; }
            }
            o.files = files();
            o.signedOut = {};
            for (const [k, s] of Object.entries({...known, ...Object.fromEntries(Object.entries(o.src).filter(([, s]) => s).map(([k, s]) => [`${k}-now`, s]))})) o.signedOut[k] = `${s.split('?')[0].split('/').pop()} ${await K.anon(app, s)}`;
            return o;
        };
        const siteEntry = async () => {
            await vis.goto(app.url('/index.php/index/en')); await idle(vis);
            const li = vis.locator(`a[href*="/index.php/${c.path}"]`).first().locator('xpath=ancestor::li[1]');
            if (!(await li.count())) return null;
            const im = li.locator('img').first();
            return {text: flat(await li.innerText(), 120), aria: await li.ariaSnapshot().catch(() => null), img: (await im.count()) ? {src: bare(await im.getAttribute('src')), alt: await im.getAttribute('alt')} : null};
        };
        await step('same-and-other-type', async () => {
            fact('0-site-list', await siteEntry());
            fact('1-first', {save: await put(F.red, {first: true}), files: files()});
            const png = await read(); fact('1-read', png);
            fact('1-site-list', await siteEntry());
            fact('2-other-png', {save: await put(F.blue), read: await read(png.src)});
            fact('3-other-type', {save: await put((k) => (k === 'favicon' ? F.gif : F.jpg)), read: await read(png.src), header: (await look(vis, url(c), 'other-type-visitor')).logo});
            const now = (await read()).src;
            const old = {...Object.fromEntries(Object.entries(png.src).map(([k, v]) => [`${k}-png`, v])), ...Object.fromEntries(Object.entries(now).map(([k, v]) => [`${k}-second`, v]))};
            fact('4-removed', {save: await put(null), read: await read(old), header: (await look(vis, url(c), 'removed-visitor')).link});
            await snap('4-removed-reloaded');
            fact('4-site-list', await siteEntry());
        });
        await step('two-languages', async () => {
            const o = {}; const tb = boxes.thumb[1]; const lb = boxes.logo[1];
            await openSide(page, website(c), 'setup'); await showFrench('setup');
            for (const b of [tb, inFr(tb), lb, inFr(lb)]) { await choose(page, b, F.red); await alt(page, b).fill(`Text${b.sfx}`); }
            o.save = await save(page, 'setup');
            await openSide(page, website(c), 'setup'); await showFrench('setup');
            const src = {};
            for (const [k, b] of Object.entries({thumb: tb, thumbFr: inFr(tb), logo: lb, logoFr: inFr(lb)})) src[k] = (await box(page, b)).picture?.src;
            o.src = src;
            o.siteBefore = await siteEntry();
            o.pressed = [await press(page, tb, 'Remove'), await press(page, lb, 'Remove')];
            o.saveRemoved = await save(page, 'setup');
            o.samePage = {thumb: (await box(page, tb)).onScreenButtons, thumbPicture: (await box(page, tb)).picture, logo: (await box(page, lb)).onScreenButtons};
            await openSide(page, website(c), 'setup'); await showFrench('setup');
            o.reloaded = {};
            for (const [k, b] of Object.entries({thumb: tb, thumbFr: inFr(tb), logo: lb, logoFr: inFr(lb)})) { const x = await box(page, b); o.reloaded[k] = {picture: x.picture?.src ?? null, alt: x.altText?.value ?? null}; }
            await snap('two-languages-reloaded');
            o.signedOut = {}; for (const [k, s] of Object.entries(src)) if (s) o.signedOut[k] = await K.anon(app, s);
            o.siteAfter = await siteEntry(); o.files = files();
            fact('5-two-languages', o);
        });
    };

    // ---------------------------------------------------------------- logo
    run.logo = async () => {
        const c = await seed('lg');
        await signIn(page, c.mgr, {contextPath: c.path});
        const b = boxes.logo[1];
        for (const n of ['red', 'tall', 'small', 'wide']) {
            await step(n, async () => {
                await openSide(page, website(c), 'setup');
                await press(page, b, 'Remove');
                await choose(page, b, F[n]);
                await alt(page, b).fill(n === 'small' ? '' : `Logo ${n}`);
                const s = await save(page, 'setup');
                const v = await look(vis, url(c), `logo-${n}`);
                const link = await K.axName(vis, vis.locator('.pkp_site_name a'));
                await vis.goto(url(c, '/about')); await idle(vis);
                await vis.locator('.pkp_site_name a').click(); await idle(vis);
                fact(n, {save: s.saved, logo: v.logo, link: v.link, readAs: link, pressedLeadsTo: bare(vis.url())});
            });
        }
        await step('no-logo', async () => {
            await openSide(page, website(c), 'setup');
            await press(page, b, 'Remove');
            const s = await save(page, 'setup');
            const v = await look(vis, url(c), 'logo-none');
            fact('no-logo', {save: s.saved, logo: v.logo, link: v.link, readAs: await K.axName(vis, vis.locator('.pkp_site_name a'))});
        });
    };

    // ---------------------------------------------------------------- pages
    run.pages = async () => {
        const plugins = {developedbyblockplugin: {enabled: true}};
        const c = await seed('pg', {
            context: UIFR, plugins, enableAnnouncements: true,
            logo: {file: 'profile-image-400.png', altText: 'Logo of the pages'}, pageFooter: 'Footer of the pages',
            sidebar: ['languagetoggleblockplugin', 'developedbyblockplugin'],
            ...(app.name === 'ojs' ? {issues: [{volume: 1, number: '1', year: 2026, published: true}]} : {}),
        });
        const s = await app.api.createSubmission({tag: `${c.path}s`, context: c.path, submitter: c.au, title: `K3 item ${c.path}`, published: true, ...(app.name === 'ojs' ? {issue: {volume: 1, number: '1', year: 2026}} : {})});
        const id = s.submissionId;
        const item = {ojs: `/article/view/${id}`, omp: `/catalog/book/${id}`, ops: `/preprint/view/${id}`}[app.name];
        const list = {
            home: '', about: '/about', submissions: '/about/submissions', masthead: '/about/editorialMasthead', contact: '/about/contact', privacy: '/about/privacy',
            announcements: '/announcement', search: '/search', login: '/login', register: '/user/register', lostPassword: '/login/lostPassword', item,
            ...(app.name === 'ojs' ? {archive: '/issue/archive', issue: '/issue/current'} : isOMP ? {catalog: '/catalog'} : {preprints: '/preprints'}),
            notFound: '/no-such-page',
        };
        await step('walk', async () => {
            for (const [k, p] of Object.entries(list)) {
                const v = await look(vis, url(c, p), `pages-${k}`);
                fact(k, {status: v.status, at: v.at, title: v.title, link: v.link, logo: v.logo && {alt: v.logo.alt, shown: v.logo.shown}, footer: v.footer && {text: v.footer.text, aboveLogo: v.footer.y < v.footer.logoY}, sidebar: v.sidebar, main: v.main, side: v.side});
            }
            const fr = await look(vis, url(c, '', 'fr_CA'), 'pages-home-fr');
            fact('home-fr', {logo: fr.logo && fr.logo.alt, footer: fr.footer && fr.footer.text, sidebar: fr.sidebar});
        });
    };

    // ---------------------------------------------------------------- footer
    run.footer = async () => {
        const c = await seed('ft', {context: BILING});
        await signIn(page, c.mgr, {contextPath: c.path});
        const bar = () => page.locator(`[id="${K.footerId()}"] ~ .tox-tinymce`).first();
        await step('bar', async () => {
            await openSide(page, website(c), 'setup');
            await K.editorReady(page, K.footerId());
            const names = await bar().locator('.tox-toolbar__primary button, .tox-toolbar-overlord button').evaluateAll((bs) => [...new Set(bs.map((x) => x.getAttribute('aria-label')).filter(Boolean))]);
            const out = {};
            for (const n of ['Bold', 'Italic', 'Superscript', 'Subscript', 'Blockquote', 'Bullet list', 'Numbered list']) {
                await K.typeFooter(page, 'Words'); await page.keyboard.press('Control+A');
                const x = bar().getByRole('button', {name: n, exact: true});
                if (await x.count()) { await x.first().click(); await sleep(250); out[n] = await K.footerOf(page); if (/list/.test(n)) await x.first().click(); else await x.first().click(); }
            }
            await K.typeFooter(page, 'Linked'); await page.keyboard.press('Control+A');
            await bar().getByRole('button', {name: 'Insert/edit link', exact: true}).first().click(); await sleep(600);
            const d = page.locator('.tox-dialog:visible');
            out.linkWindow = flat(await d.innerText().catch(() => null));
            await d.locator('input[type="url"], .tox-textfield').first().fill('https://example.org/');
            await d.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(400);
            out.link = await K.footerOf(page);
            fact('bar', {names, out});
        });
        await step('code-and-picture', async () => {
            await openSide(page, website(c), 'setup');
            await K.typeFooter(page, 'x');
            await bar().getByRole('button', {name: 'Source code', exact: true}).first().click(); await sleep(600);
            const d = page.locator('.tox-dialog:visible');
            await d.locator('textarea').fill('<p class="k3">Typed <strong>as code</strong></p><ul><li>One</li></ul>');
            await d.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(500);
            const code = await K.footerOf(page);
            await page.frameLocator(`[id="${K.footerId()}_ifr"]`).locator('body').click(); await page.keyboard.press('Control+End');
            await bar().getByRole('button', {name: 'Insert/edit image', exact: true}).first().click(); await sleep(600);
            const w = {window: flat(await d.innerText())};
            const up = d.getByRole('tab', {name: 'Upload', exact: true});
            if (await up.count()) {
                await up.click(); await sleep(400);
                const ans = page.waitForResponse((r) => /_uploadPublicFile/.test(r.url()), {timeout: T}).catch(() => null);
                await d.locator('input[type=file]').setInputFiles(F.red);
                const r = await ans; w.status = r ? r.status() : null; await idle(page); await sleep(800);
            }
            await d.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(500);
            const s = await save(page, 'setup');
            const samePage = await K.footerOf(page);
            await openSide(page, website(c), 'setup');
            const reloaded = await K.footerOf(page);
            await snap('reloaded');
            const v = await look(vis, url(c), 'footer-en');
            const img = await vis.locator('.pkp_footer_content img').evaluateAll((e) => e.map((x) => [x.naturalWidth, x.naturalHeight, x.alt]));
            const fr = await look(vis, url(c, '', 'fr_CA'), 'footer-fr-before');
            await openSide(page, website(c), 'setup'); await showFrench('setup');
            await K.typeFooter(page, 'Pied de page', 'fr_CA');
            const s2 = await save(page, 'setup');
            const fr2 = await look(vis, url(c, '', 'fr_CA'), 'footer-fr-after');
            fact('code-and-picture', {code, picture: w, save: s, samePage, reloaded, public: v.footer, img, frBefore: fr.footer && fr.footer.text, save2: s2.saved, frAfter: fr2.footer && fr2.footer.text});
        });
    };

    // ---------------------------------------------------------------- sidebar
    const openPlugins = async (c) => { await page.goto('about:blank'); await page.goto(website(c)); await idle(page); await page.locator('#plugins-button').first().click(); await idle(page); await sleep(500); };
    run.sidebar = async () => {
        const c = await seed('sb', {context: UIFR, enableAnnouncements: true});
        await signIn(page, c.mgr, {contextPath: c.path});
        await step('enable', async () => {
            await openPlugins(c);
            const blocks = await page.locator('tr.gridRow[id*="settingsplugingrid"]').evaluateAll((trs) => trs.map((tr) => ({id: tr.id.replace(/^.*-row-/, ''), text: tr.innerText.replace(/\s+/g, ' ').trim().slice(0, 60), on: tr.querySelector('input[type=checkbox]') ? tr.querySelector('input[type=checkbox]').checked : null})).filter((r) => /block|feed/i.test(r.id)));
            const o = {blocks, before: null, turnedOn: {}};
            await openSide(page, website(c), 'setup'); o.before = K.brief(await K.list(page));
            await openPlugins(c);
            for (const r of blocks.filter((x) => x.on === false)) o.turnedOn[r.id] = await K.setPlugin(page, r.id, true);
            // the "Setup" tab of the page still open, then opened again
            await page.locator('#appearance-button').first().click(); await page.locator('[id="appearance-setup-button"]').click(); await sleep(600);
            o.samePage = K.brief(await K.list(page));
            await openSide(page, website(c), 'setup'); o.reloaded = await K.list(page);
            await snap('all-blocks-offered');
            fact('enable', o);
        });
        await step('arrows', async () => {
            const o = {};
            await openSide(page, website(c), 'setup');
            const l = await K.list(page);
            const reqs = []; const onReq = (r) => { if (r.method() !== 'GET') reqs.push(bare(r.url())); }; page.on('request', onReq);
            o.start = K.brief(l);
            await K.move(page, l[0].value, 'up'); o.firstUp = K.brief(await K.list(page));
            await K.move(page, l[l.length - 1].value, 'down'); o.lastDown = K.brief(await K.list(page));
            await K.move(page, l[1].value, 'up'); o.secondUp = K.brief(await K.list(page));
            await K.move(page, l[1].value, 'down'); o.thenDown = K.brief(await K.list(page));
            const h = K.rows(page).nth(2).locator('.orderer__dragDrop');
            const before = (await K.list(page))[2]; await h.click(); await sleep(300); o.handleClicked = [before.checked, (await K.list(page))[2].checked];
            page.off('request', onReq); o.requests = reqs;
            const first = (await K.list(page))[0];
            o.names = {box: await K.axName(page, K.rowOf(page, first.value).locator('input')), up: await K.axName(page, K.rowOf(page, first.value).locator('.orderer__up')), down: await K.axName(page, K.rowOf(page, first.value).locator('.orderer__down'))};
            const dev = K.rowOf(page, 'developedbyblockplugin');
            o.developedBy = {label: (await K.list(page)).find((x) => x.value === 'developedbyblockplugin'), box: await K.axName(page, dev.locator('input')), up: await K.axName(page, dev.locator('.orderer__up')), down: await K.axName(page, dev.locator('.orderer__down'))};
            fact('arrows', o);
        });
        await step('all-placed', async () => {
            const o = {};
            await openSide(page, website(c), 'setup');
            const l = await K.list(page);
            for (const x of l) await K.tick(page, x.value, true);
            for (let i = 0; i < l.length; i++) await K.move(page, l[l.length - 1].value, 'up'); // the last one to the top
            o.order = K.brief(await K.list(page)); o.save = await save(page, 'setup');
            await openSide(page, website(c), 'setup'); o.reloaded = K.brief(await K.list(page));
            for (const [k, p] of Object.entries({home: '', about: '/about', search: '/search'})) { const v = await look(vis, url(c, p), `placed-${k}`); o[k] = {sidebar: v.sidebar, main: v.main, side: v.side}; }
            fact('all-placed', o);
        });
        await step('some-unticked', async () => {
            const o = {};
            await openSide(page, website(c), 'setup');
            const l = await K.list(page);
            for (const [i, x] of l.entries()) await K.tick(page, x.value, i % 2 === 1);
            o.arranged = K.brief(await K.list(page)); o.save = await save(page, 'setup'); o.samePage = K.brief(await K.list(page));
            await openSide(page, website(c), 'setup'); o.reloaded = K.brief(await K.list(page));
            const v = await look(vis, url(c), 'some-unticked'); o.sidebar = v.sidebar; o.main = v.main;
            fact('some-unticked', o);
        });
        await step('none', async () => {
            const o = {};
            await openSide(page, website(c), 'setup');
            for (const x of await K.list(page)) await K.tick(page, x.value, false);
            o.save = await save(page, 'setup');
            for (const [k, p] of Object.entries({home: '', about: '/about'})) { const v = await look(vis, url(c, p), `none-${k}`); o[k] = {sidebar: v.sidebar, main: v.main, side: v.side}; }
            // the only placed block has nothing to show: "Language Toggle Block" is empty with one language, so a block of
            // no content stands alone here on a context of one language
            fact('none', o);
        });
        await step('french-names', async () => {
            await openSide(page, website(c, 'fr_CA'), 'setup');
            await snap('french-list');
            const l = await K.list(page);
            const o = {rows: l, names: {}};
            for (const x of l.filter((r) => /["'&’«]|&/.test(r.up) || /["'&]/.test(r.label))) o.names[x.value] = {box: await K.axName(page, K.rowOf(page, x.value).locator('input')), up: await K.axName(page, K.rowOf(page, x.value).locator('.orderer__up')), down: await K.axName(page, K.rowOf(page, x.value).locator('.orderer__down'))};
            fact('french-names', o);
        });
        await step('empty-block', async () => {
            const one = await seed('s1', {sidebar: ['languagetoggleblockplugin']});
            const v = await look(vis, bareUrl(one), 'one-language-toggle-alone');
            fact('empty-block', {sidebar: v.sidebar, main: v.main, side: v.side});
        });
    };

    // ---------------------------------------------------------------- rule25
    run.rule25 = async () => {
        const c = await seed('r5', {context: UIFR, plugins: {developedbyblockplugin: {enabled: true}}});
        await signIn(page, c.mgr, {contextPath: c.path});
        const LT = 'languagetoggleblockplugin'; const DEV = 'developedbyblockplugin';
        const place = async () => {
            await openSide(page, website(c), 'setup');
            const l = await K.list(page); const web = l.find((x) => /webfeed/i.test(x.value)).value;
            for (const x of l) await K.tick(page, x.value, [LT, DEV, web].includes(x.value));
            const want = [web, LT, DEV];
            for (const w of [...want].reverse()) for (let i = 0; i < 8 && (await K.list(page))[0].value !== w; i++) await K.move(page, w, 'up');
            const s = await save(page, 'setup');
            await openSide(page, website(c), 'setup');
            return {save: s.saved, list: K.brief(await K.list(page)), web};
        };
        const read = async (n) => { const o = {}; for (const [k, p] of [['home', ''], ['about', '/about']]) o[k] = (await look(vis, url(c, p), `${n}-${k}`)).sidebar; return o; };
        let web;
        await step('off-and-on', async () => {
            const o = {placed: await place()}; web = o.placed.web; o.placedPublic = await read('placed');
            await openPlugins(c);
            o.off = await K.setPlugin(page, LT, false);
            await page.locator('#appearance-button').first().click(); await page.locator('[id="appearance-setup-button"]').click(); await sleep(600);
            o.samePageList = K.brief(await K.list(page));
            await snap('off-same-page');
            o.offPublic = await read('off');
            await openSide(page, website(c), 'setup');
            o.offList = K.brief(await K.list(page));
            await K.typeFooter(page, 'Footer while the block is off');
            o.save = await save(page, 'setup');
            await snap('off-save-refused');
            o.saveAgain = await save(page, 'setup');
            await openSide(page, website(c), 'setup');
            o.footerAfterReload = await K.footerOf(page);
            await openPlugins(c);
            o.on = await K.setPlugin(page, LT, true);
            await openSide(page, website(c), 'setup');
            o.onList = K.brief(await K.list(page)); o.onPublic = await read('on-again');
            fact('off-and-on', o);
        });
        const way = async (name, change) => step(name, async () => {
            const o = {placed: await place()}; web = web || o.placed.web;
            await openPlugins(c); await K.setPlugin(page, LT, false);
            await openSide(page, website(c), 'setup');
            await K.typeFooter(page, `Footer ${name}`);
            const refused = await save(page, 'setup'); o.refused = refused.foot.fieldErrors;
            await change(); o.changed = K.brief(await K.list(page)); o.footAfterChange = await foot(page, 'setup');
            o.save = await save(page, 'setup'); o.public = await read(`way-${name}`);
            const v = await look(vis, url(c)); o.footer = v.footer && v.footer.text;
            await openPlugins(c); await K.setPlugin(page, LT, true);
            await openSide(page, website(c), 'setup');
            o.onList = K.brief(await K.list(page)); o.onPublic = await read(`way-${name}-on`);
            fact(name, o);
        });
        await way('moved', async () => { await K.move(page, DEV, 'up'); });
        await way('unticked', async () => { await K.tick(page, DEV, false); });
        await way('ticked-back', async () => { await K.tick(page, web, false); await K.tick(page, web, true); });
        // the page left open while the plugin goes off in it: the list still offers the block
        await step('same-page-save', async () => {
            const o = {placed: await place()};
            await openPlugins(c); await K.setPlugin(page, LT, false);
            await page.locator('#appearance-button').first().click(); await page.locator('[id="appearance-setup-button"]').click(); await sleep(600);
            await K.move(page, DEV, 'up'); o.list = K.brief(await K.list(page));
            o.save = await save(page, 'setup');
            await openPlugins(c); await K.setPlugin(page, LT, true);
            await openSide(page, website(c), 'setup'); o.onList = K.brief(await K.list(page));
            fact('same-page-save', o);
        });
    };

    // ---------------------------------------------------------------- french (Rule 35, A12, the reach of A7 and A16)
    run.french = async () => {
        const c = await seed('fr', {context: UIFR, enableAnnouncements: true, ...(app.name === 'ojs' ? {issues: [{volume: 1, number: '1', year: 2026, published: true}]} : {})});
        const sub = await app.api.createSubmission({tag: `${c.path}s`, context: c.path, submitter: c.au, title: `K3 fr ${c.path}`, published: false});
        const draft = await app.api.createSubmission({tag: `${c.path}d`, context: c.path, submitter: c.au, title: `K3 brouillon ${c.path}`, submitted: false});
        await signIn(page, c.mgr, {contextPath: c.path});
        for (const [k, [side, b]] of Object.entries(boxes)) {
            await step(k, async () => {
                const o = {};
                await openSide(page, website(c, 'fr_CA'), side);
                o.empty = await box(page, b);
                if (k === 'logo') await snap('logo-empty');
                await choose(page, b, k === 'sheet' ? F.red : F.pdf);
                o.refused = await box(page, b); o.foot = await foot(page, side);
                if (k === 'logo') await snap('logo-refused');
                await openSide(page, website(c, 'fr_CA'), side);
                await choose(page, b, k === 'sheet' ? {...F.big, name: 'k3-big.css', mimeType: 'text/css'} : F.big);
                o.big = (await box(page, b)).errors;
                await openSide(page, website(c, 'fr_CA'), side);
                await choose(page, b, k === 'sheet' ? F.css : F.red); o.held = await box(page, b);
                fact(k, o);
            });
        }
        // every other window on the same component: the drop area, a refused file, the window's own "Save"
        const reach = async (name, open) => step(name, async () => {
            const o = {};
            await open();
            await idle(page); await sleep(800);
            const f = page.locator('.pkpFormField--uploadImage:visible, .pkpFormField--upload:visible').first();
            o.present = await f.count();
            await snap(`${name}-window`);
            if (o.present) {
                const rd = () => f.evaluate((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 400), uploadDisabled: (e.querySelector('.pkpFormField--upload__addFile') || {}).disabled, removeLink: (e.querySelector('.dz-remove') || {}).textContent || null, errors: [...e.querySelectorAll('.pkpFieldError')].map((x) => x.innerText.trim())}));
                const pick = async (file) => { const ch = page.waitForEvent('filechooser', {timeout: 5000}); await f.locator('.pkpFormField--upload__addFile').click(); await (await ch).setFiles(file); await idle(page); await sleep(900); };
                o.empty = await rd();
                await pick(F.pdf); o.refused = await rd();
                const form = f.locator('xpath=ancestor::form[1]');
                o.saveDisabled = await form.getByRole('button', {name: 'Enregistrer', exact: true}).last().isDisabled().catch(() => null);
                o.footReader = flat(await form.locator('.pkpFormErrors').first().textContent().catch(() => null));
                await snap(`${name}-refused`);
            } else o.windowText = flat(await page.locator('[role="dialog"]:visible, form:visible').last().innerText().catch(() => null), 1200);
            if (!o.present) o.fileInputs = await page.locator('input[type=file]').evaluateAll((e) => e.map((x) => x.closest('[id]') ? x.closest('[id]').id : null));
            fact(`reach-${name}`, o);
        });
        const go = async (p) => { await page.goto('about:blank'); await page.goto(url(c, p, 'fr_CA')); await idle(page); };
        await reach('announcement', async () => { await go('/management/settings/announcements'); await page.getByRole('button', {name: 'Ajouter une annonce', exact: true}).first().click(); });
        await reach('highlight', async () => { await go('/management/settings/website'); await page.locator('#setup-button').first().click(); await page.locator('#highlights-button').click(); await sleep(500); await page.locator('#highlights').getByRole('button', {name: 'Mettre en vedette', exact: true}).first().click(); });
        await reach('category', async () => { await go('/management/settings/context'); await page.locator('#categories-button').click(); await idle(page); await page.locator('#categories').getByRole('link', {name: /cat[ée]gorie/i}).first().click(); await sleep(1500); });
        const openCover = async () => {
            await go(`/dashboard/editorial?workflowSubmissionId=${sub.submissionId}`);
            const w = page.getByRole('dialog').last();
            const nav = w.locator('nav a, nav button, [role="navigation"] a');
            const names = (await nav.allInnerTexts()).map((x) => flat(x)); fact('cover-menu', names);
            for (const n of names.slice(names.lastIndexOf('Publication') + 1).reverse()) {   // the entry that holds the cover differs per app
                await nav.filter({hasText: n}).last().click(); await idle(page); await sleep(1200);
                if (await page.locator('.pkpFormField--uploadImage:visible').count()) { fact('cover-entry', n); break; }
            }
        };
        await reach('cover', openCover);
        // A16's reach: a BMP cover refused at the publication form's "Save"
        await step('cover-bmp', async () => {
            const f = page.locator('.pkpFormField--uploadImage:visible').first();
            await openCover();
            if (!(await f.count())) return fact('cover-bmp', 'no cover box on screen');
            const ch = page.waitForEvent('filechooser', {timeout: 8000}); await f.locator('.pkpFormField--upload__addFile').click(); await (await ch).setFiles(F.bmp); await idle(page); await sleep(800);
            const form = f.locator('xpath=ancestor::form[1]');
            const ans = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 8000}).catch(() => null);
            await form.getByRole('button', {name: 'Enregistrer', exact: true}).last().click();
            const r = await ans; await idle(page); await sleep(700);
            fact('cover-bmp', {status: r ? r.status() : null, answer: r ? flat(await r.text(), 400) : null, box: flat(await f.innerText()), errors: await f.locator('.pkpFieldError').allInnerTexts(), foot: flat(await form.locator('.pkpFormErrors').first().textContent().catch(() => null))});
            await snap('cover-bmp');
        });
        // the submission wizard's file panel: the text a dragged file raises, a refused file
        await step('wizard', async () => {
            await signIn(page, c.au, {contextPath: c.path});
            await go(`/submission?id=${draft.submissionId}`);
            const o = {url: bare(page.url()), step: flat(await page.locator('.pkpSteps, [class*="steps"]').first().innerText().catch(() => null), 200)};
            await page.getByRole('button', {name: 'Continuer', exact: true}).first().click().catch(() => {}); await idle(page); await sleep(1500);
            o.heading = flat(await page.locator('h1').first().innerText().catch(() => null));
            await snap('wizard');
            o.dropTexts = await page.locator('.dropzone, .pkpFileUploader, [class*="dropzone"], [class*="Uploader"]').evaluateAll((e) => e.map((x) => ({cls: String(x.className).slice(0, 90), text: x.textContent.replace(/\s+/g, ' ').trim().slice(0, 160), shown: !!x.offsetParent})));
            const dz = page.locator('.fileUploader, .dropzone').first();
            if (await dz.count()) {
                await dz.evaluate((el) => { const dt = new DataTransfer(); dt.items.add(new File(['x'], 'a.pdf', {type: 'application/pdf'})); for (const t of ['dragenter', 'dragover']) for (const x of [document.body, el]) x.dispatchEvent(new DragEvent(t, {bubbles: true, cancelable: true, dataTransfer: dt})); });
                await sleep(500); await shot(page, 'french-wizard-dragging', {viewport: true});
                o.dragging = await page.locator('.dropzone, [class*="dropzone"]').evaluateAll((e) => e.map((x) => ({text: x.innerText.replace(/\s+/g, ' ').trim().slice(0, 160), shown: !!(x.offsetWidth && getComputedStyle(x).opacity !== '0' && getComputedStyle(x).visibility !== 'hidden')})));
            }
            const inp = page.locator('input[type=file]').first();
            if (await inp.count()) { await inp.setInputFiles({...F.big, name: 'k3-big.pdf', mimeType: 'application/pdf'}); await idle(page); await sleep(1200); await snap('wizard-big'); o.big = flat(await page.locator('.listPanel--submissionFiles, .submissionFilesListPanel, .pkpNotification, [class*="submissionFiles"], [role="dialog"]').allInnerTexts().then((x) => x.join(' | ')), 600); }
            fact('wizard', o);
        });
    };

    // ---------------------------------------------------------------- reach (A16)
    run.reach = async () => {
        const c = await seed('rc', {enableAnnouncements: true, ...(app.name === 'ojs' ? {issues: [{volume: 1, number: '1', year: 2026, published: true}]} : {})});
        const sub = await app.api.createSubmission({tag: `${c.path}s`, context: c.path, submitter: c.au, title: `K3 rc ${c.path}`, published: false});
        const go = async (u) => { await page.goto('about:blank'); await page.goto(u); await idle(page); };
        const f = page.locator('.pkpFormField--uploadImage:visible, .pkpFormField--upload:visible').first();
        const site = async (tab) => {
            await go(app.url('/index.php/index/en/admin/settings'));
            await page.locator('#appearance-button').first().click(); await sleep(500);
            await page.locator('[role="tab"]:visible').filter({hasText: new RegExp(`^\\s*${tab}\\s*$`)}).last().click();
        };
        const at = {
            thumb: ['mgr', () => openSide(page, website(c), 'setup'), boxes.thumb[1]],
            favicon: ['mgr', () => openSide(page, website(c), 'advanced'), boxes.favicon[1]],
            sheet: ['mgr', () => openSide(page, website(c), 'advanced'), boxes.sheet[1]],
            announcement: ['mgr', async () => { await go(url(c, '/management/settings/announcements')); await page.getByRole('button', {name: 'Add Announcement', exact: true}).first().click(); }],
            highlight: ['mgr', async () => { await go(url(c, '/management/settings/website')); await page.locator('#setup-button').first().click(); await page.locator('#highlights-button').click(); await sleep(500); await page.locator('#highlights').getByRole('button', {name: 'Add Highlight', exact: true}).first().click(); }],
            cover: ['mgr', async () => {
                await go(url(c, `/dashboard/editorial?workflowSubmissionId=${sub.submissionId}`));
const nav = page.getByRole('dialog').last().locator('nav a, nav button, [role="navigation"] a');
                const names = (await nav.allInnerTexts()).map((x) => flat(x));
                for (const n of names.slice(names.lastIndexOf('Publication') + 1).reverse()) {
                    await nav.filter({hasText: n}).last().click(); await idle(page); await sleep(1200);
                    if (await page.locator('.pkpFormField--uploadImage:visible').count()) break;
                }
            }],
            siteLogo: ['admin', () => site('Setup')],
            siteSheet: ['admin', () => site('Setup')],
        };
        for (const [k, [who, open, b]] of Object.entries(at)) {
            await step(k, async () => {
                await signIn(page, who === 'admin' ? 'admin' : c.mgr, {contextPath: who === 'admin' ? undefined : c.path});
                await open(); await idle(page); await sleep(900);
                const field = b ? K.fieldOf(page, b) : k === 'siteSheet' ? page.locator('.pkpFormField--upload:not(.pkpFormField--uploadImage):visible').first() : f;
                const other = await page.context().newPage();
                await other.goto(who === 'admin' ? app.url('/index.php/index/en/login/signOut') : url(c, '/login/signOut')); await sleep(1500); await other.close();
                const ans = page.waitForResponse((r) => /temporaryFiles/.test(r.url()), {timeout: 9000}).catch(() => null);
                const ch = page.waitForEvent('filechooser', {timeout: 8000}); await field.locator('.pkpFormField--upload__addFile').click();
                await (await ch).setFiles(/heet/.test(k) ? F.css : F.red);
                const r = await ans; await idle(page); await sleep(900);
                fact(k, {status: r && r.status(), answer: r && flat(await r.text(), 300), box: flat(await field.innerText(), 400),
                    under: await field.locator('.pkpFieldError').evaluateAll((e) => e.map((x) => ({text: x.innerText.trim(), icon: !!x.querySelector('svg'), w: x.offsetWidth}))),
                    foot: flat(await field.locator('xpath=ancestor::form[1]').locator('.pkpFormErrors').first().textContent().catch(() => null), 200)});
                await shot(page, `reach-${k}`, {viewport: true});
            });
        }
    };

    // ---------------------------------------------------------------- feedblock (Rule 24, OJS)
    run.feedblock = async () => {
        if (app.name !== 'ojs') return;
        const c = await seed('fb', {enableAnnouncements: true});
        await signIn(page, c.mgr, {contextPath: c.path});
        await step('where', async () => {
            await openPlugins(c); await K.setPlugin(page, 'announcementfeedplugin', true);
            await openSide(page, website(c), 'setup');
            await K.tick(page, 'AnnouncementFeedBlockPlugin', true); await K.tick(page, 'WebFeedBlockPlugin', true);
            const o = {save: (await save(page, 'setup')).saved};
            for (const [n, p] of [['home', ''], ['announcements', '/announcement'], ['about', '/about'], ['submissions', '/about/submissions'], ['archive', '/issue/archive'], ['search', '/search'], ['login', '/login']]) o[n] = (await look(vis, url(c, p), `feedblock-${n}`)).sidebar;
            fact('where', o);
        });
    };

    // ---------------------------------------------------------------- site
    run.site = async () => {
        const own = await ownServer(app);
        const W = await launch(own.app);
        try {
            const p = W.page;
            await signIn(p, 'admin');
            const openSite = async (side) => {
                await p.goto('about:blank'); await p.goto(own.app.url('/index.php/index/en/admin/settings')); await idle(p);
                await p.locator('#appearance-button').first().click(); await sleep(500);
                await p.locator('[role="tab"]:visible').filter({hasText: /^\s*Setup\s*$/}).last().click();
                await idle(p); await sleep(700);
            };
            await step('sidebar', async () => {
                await openSite('appearance-setup');
                record('site-setup', await screen(p)); await shot(p, 'site-setup');
                const o = {tabs: await p.locator('[role="tab"]:visible').evaluateAll((e) => e.map((x) => `${x.id}: ${x.innerText.trim()}`))};
                const ls = p.locator('label.pkpFormField--options__option:visible').filter({has: p.locator('input[name="sidebar"]')});
                o.rows = await ls.allInnerTexts().then((x) => x.map((y) => flat(y, 120)));
                if (await ls.count()) {
                    o.box = await K.axName(p, ls.first().locator('input'));
                    const was = await ls.first().locator('input').isChecked();
                    await ls.first().locator('.orderer__dragDrop').click(); await sleep(300);
                    o.handleClicked = [was, await ls.first().locator('input').isChecked()];
                }
                fact('sidebar', o);
            });
            await step('logo', async () => {
                await openSite('appearance-setup');
                const f = p.locator('.pkpFormField--uploadImage:visible').first();
                const form = f.locator('xpath=ancestor::form[1]');
                const read = () => f.evaluate((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 200), src: (e.querySelector('.pkpFormField--uploadImage__thumbnail') || {src: ''}).src.replace(/https?:\/\/[^/]+/, '').slice(0, 80), errors: [...e.querySelectorAll('.pkpFieldError')].map((x) => x.innerText.trim())}));
                const pick = async (file) => { const rm = f.getByRole('button', {name: 'Remove', exact: true}).first(); if (await rm.count()) { await rm.click(); await sleep(500); } if (!file) return; const ch = p.waitForEvent('filechooser', {timeout: 8000}); await f.locator('.pkpFormField--upload__addFile').click(); await (await ch).setFiles(file); await idle(p); await sleep(800); };
                const sv = async () => { const a = p.waitForResponse((r) => /\/api\/v1\/site/.test(r.url()) && r.request().method() !== 'GET', {timeout: 8000}).catch(() => null); await form.getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await a; await idle(p); await sleep(700); return {status: r ? r.status() : null, foot: flat(await form.locator('.pkpFormErrors').first().textContent().catch(() => null), 200)}; };
                const o = {start: await read()};
                await pick(F.bmp); o.bmp = {save: await sv(), box: await read()}; await shot(p, 'site-logo-bmp');
                await openSite('appearance-setup'); await pick(F.red); o.png = await sv();
                await openSite('appearance-setup'); const a = (await read()).src; await pick(F.jpg); o.jpg = await sv();
                await openSite('appearance-setup'); const b = (await read()).src;
                o.addresses = {png: a, pngAfter: a && await K.anon(app, a), jpg: b, jpgRead: b && await K.anon(app, b)};
                await pick(null); o.removed = await sv(); o.jpgAfterRemove = b && await K.anon(app, b);
                await openSite('appearance-setup'); await pick(F.red); await sv(); await openSite('appearance-setup'); await pick(null); o.cleared = await sv(); o.pngAtTheEnd = a && await K.anon(app, a);
                fact('logo', o);
            });
        } finally { await W.close().catch(() => {}); own.close(); }
    };

    // ---------------------------------------------------------------- books {OMP}
    run.books = async () => {
        if (!isOMP) return;
        const c = await seed('bk', {series: [{path: 'k3s', title: 'K3 series'}]});
        const S = [['Cedar', '2024-01-10', '2'], ['Aspen', '2025-05-20', '3'], ['Birch', '2023-08-01', '1']];
        for (const [i, [title, datePublished, seriesPosition]] of S.entries()) {
            await app.api.createSubmission({tag: `${c.path}${i}`, context: c.path, submitter: c.au, title: `${title} ${c.path}`, published: true, datePublished, series: 'k3s', seriesPosition, ...(i === 0 ? {featured: [{in: 'catalog'}]} : {}), ...(i === 1 ? {newRelease: [{in: 'catalog'}]} : {})})
                .catch((e) => fact(`seed-error-${title}`, flat(e.message)));
        }
        await signIn(page, c.mgr, {contextPath: c.path});
        const setup = () => K.formOf(page, 'setup');
        const read = async () => ({featured: await setup().locator('input[name="displayFeaturedBooks"]').isChecked(), newReleases: await setup().locator('input[name="displayNewReleases"]').isChecked(), order: await setup().locator('input[name="catalogSortOption"]').evaluateAll((e) => e.filter((x) => x.checked).map((x) => x.value))});
        const heads = async (p, n) => { await look(vis, bareUrl(c, p), n); return vis.locator('.pkp_structure_main h1, .pkp_structure_main h2, .pkp_structure_main h3, .pkp_structure_main .title').allInnerTexts().then((x) => x.map((y) => flat(y, 60))); };
        await step('home-lists', async () => {
            const o = {};
            await openSide(page, website(c), 'setup');
            await snap('setup'); o.fresh = await read(); o.home0 = await heads('', 'home-0'); o.catalog0 = await heads('/catalog', 'catalog-unset');
            for (const [n, f, r] of [['featured', true, false], ['new', false, true], ['both', true, true], ['none', false, false]]) {
                await openSide(page, website(c), 'setup');
                await setup().locator('input[name="displayFeaturedBooks"]').setChecked(f); await setup().locator('input[name="displayNewReleases"]').setChecked(r);
                const s = await save(page, 'setup');
                await openSide(page, website(c), 'setup');
                o[n] = {save: s.saved, reloaded: await read(), home: await heads('', `home-${n}`)};
            }
            fact('home-lists', o);
        });
        await step('order', async () => {
            const o = {};
            for (const v of ['title-ASC', 'title-DESC', 'datePublished-ASC', 'datePublished-DESC', 'seriesPosition-ASC', 'seriesPosition-DESC']) {
                await openSide(page, website(c), 'setup');
                await setup().locator(`input[name="catalogSortOption"][value="${v}"]`).check();
                const s = await save(page, 'setup');
                o[v] = {save: s.saved, catalog: await heads('/catalog', `catalog-${v}`)};
            }
            fact('order', o);
        });
    };

    try {
        for (const p of PARTS) {
            part = p;
            console.log(`[k3 ${app.name}] ===== ${p}`);
            try { await run[p](); } catch (e) { fact('ERROR', flat(e.stack, 900)); }
        }
    } finally {
        await M.close().catch(() => {});
        await V.close().catch(() => {});
    }
});
