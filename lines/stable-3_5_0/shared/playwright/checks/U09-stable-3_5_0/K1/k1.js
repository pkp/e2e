// U09 on stable-3_5_0, claim check K1: custom pages (the "Custom Page" item's page, preview, tags,
// languages, the site's own), the formatted text boxes' bars, the preview addresses typed by hand.
// Spec: lines/stable-3_5_0/docs/specs/U09-custom-pages-and-blocks.md, Purpose, Actors rows 1–3,
// Fields "The formatted text boxes", Rules 1–8 and 28, Settings bullets 4 and 5, register A7, A9,
// A10, A20; the open questions td34, td35, td36, td39.
//
// The basic walk (a page added, read, moved, removed, a built-in address taken, previews in two
// languages, the Contact tab, the "Forms" column) is main's kept script, which runs on this version
// as it stands; its steps "blocks" and "menu" stop on 3.5 (no block-type button, another menu
// window), and this script drives both. A re-run needs the two:
//   L='PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U09-stable-3_5_0 PROBE_AGENT=ccK1'
//   env $L PROBE_RUN=s1 PHASES=bars,preview,preview2,page,contact,move,builtin,lang,forms \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> shared/playwright/checks/U09/K1/k1.js
//   env $L PROBE_RUN=s1 bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U09-stable-3_5_0/K1/k1.js
//   env $L PROBE_RUN=s1 PART=site bin/app-lock.sh exclusive <app> -- node bin/probe.js <app> <the same>
// PART: a comma list of the parts below; the default is all but `site`, which adds items to the
// site's own Navigation and removes them again.
//   bars    each "Content" box (item, static page {OJS OMP}, block): the bar by its tooltips, every
//           control pressed, "Copy"/"Paste", "Insert Tag" (td34, A9, Rule 28); two-language windows
//   typed   "{$contactName}" typed as text and the five tags on a custom page, a static page and a
//           placed block, read signed out before and after the Contact tab is changed (Rules 4, 28)
//   dots    A10: "Path"s with a "." in the first, second and third part, custom and static
//   menu    Rules 1, 5: an item dragged into the header's menu, followed, moved, removed
//   search  Rule 6, td36: items at "about" and "search"; the header's links, the longer addresses,
//           the preprint server's search boxes; the public pages of publicknowledge read for others
//   searchbox Rule 6a: while an item holds "search", the box of the built-in Search page itself, used
//   roles   Actors rows 1–3, td39, A7: one account per permission level: the Settings page, the item
//           window, both windows' "Preview", the two preview addresses typed, the pages read
//   browsers A7: what a full Chromium and Firefox draw at the custom page preview's address, signed out
//   closed  Actors rows 2, 3: a journal closed to signed-out visitors
//   langs   Rules 3, 7: a page whose primary language is French, a page half in French
//   hold    td35, A20: two form languages, the French box slow to start (HOLD ms) and not held
//   leave   the item window left untouched, after "Content" alone, by its back arrow and Escape
//   picture Purpose: a picture uploaded into a custom page
//   absent  Purpose: the "Static Pages" tab and the plugin's row, on the three apps
//   site    Rule 8, A10: the site's own items, their page, preview and typed preview address
// State: k1-state (outFile), one scratch seed per run; RESEED=1 makes a new one (`picture`, run twice on
// one seed, is refused at "Save": its path is taken).
const fs = require('fs');
const zlib = require('zlib');
const {forEachApp, launch, signOut, screen, shot, record, loc, note, idle, tag, outFile, serverLog} = require('../../../probe');
const H = require('./lib');
const M = require('../../U08-stable-3_5_0/K1/lib');
const {T, sleep, line, bare, ctxUrl, snap, as, short} = H;

const ALL = ['bars', 'typed', 'dots', 'menu', 'search', 'searchbox', 'roles', 'browsers', 'closed', 'langs', 'hold', 'leave', 'picture', 'absent'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const HOLD = Number(process.env.HOLD || 3000);
const TAGS = [['PN', /^Principal Contact Name/], ['PE', /^Principal Contact Email/], ['SN', /^Support Contact Name/], ['SP', /^Support Contact Phone/], ['SE', /^Support Contact Email/]];
const CODES = 'PN={$contactName} PE={$contactEmail} SN={$supportName} SP={$supportPhone} SE={$supportEmail} end.';

/** Runs the French frames' "load" listeners `ms` late (spec note y, scenario 6; main's K13a). */
function holdFrench(ms) {
    window.__held = 0;
    const add = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (type, fn, opts) {
        if (type === 'load' && this instanceof HTMLIFrameElement && /-fr_CA-/.test(this.id || '') && typeof fn === 'function') {
            return add.call(this, type, function (event) {
                const frame = this;
                window.__held++;
                const late = new Proxy(event, {get: (e, k) => (k === 'composedPath' ? () => [frame] : k === 'currentTarget' || k === 'target' ? frame : typeof e[k] === 'function' ? e[k].bind(e) : e[k])});
                setTimeout(() => fn.call(frame, late), ms);
            }, opts);
        }
        return add.call(this, type, fn, opts);
    };
}
function pngFile(file) {
    const crcT = Array.from({length: 256}, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
    const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
    const chunk = (t, d) => { const l = Buffer.alloc(4), e = Buffer.alloc(4), td = Buffer.concat([Buffer.from(t), d]); l.writeUInt32BE(d.length); e.writeUInt32BE(crc(td)); return Buffer.concat([l, td, e]); };
    const h = Buffer.alloc(13); h.writeUInt32BE(40, 0); h.writeUInt32BE(30, 4); h[8] = 8; h[9] = 2;
    const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(120, 0x55)]);
    fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(Buffer.concat(Array(30).fill(row)))), chunk('IEND', Buffer.alloc(0))]));
}

forEachApp(async (app) => {
    const hasStatic = app.name !== 'ops';
    const sf = outFile('k1-state.json');
    let S = fs.existsSync(sf) && !process.env.RESEED ? JSON.parse(fs.readFileSync(sf, 'utf8')) : null;
    if (!S) {
        const t = tag('u09k1');
        S = {t, A: `${t}a`, B: `${t}b`, F: `${t}f`, X: `${t}x`, N: hasStatic ? `${t}n` : null};
        const plugins = {customblockmanagerplugin: {enabled: true}, ...(hasStatic ? {staticpagesplugin: {enabled: true}} : {})};
        const sidebar = [hasStatic ? 'informationblockplugin' : 'languagetoggleblockplugin'];
        const both = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};
        const levels = {m: 'manager', s: 'sectionEditor', c: hasStatic ? 'copyeditor' : 'editorialBoardMember', u: 'author', r: 'reader', ...(hasStatic ? {e: 'editor', p: 'productionEditor', v: 'externalReviewer'} : {})};
        S.levels = levels;
        const page = (title, path, content) => ({title, path, content});
        await app.api.createContext({tag: S.A, context: {supportedLocales: ['en', 'fr_CA']}, plugins, sidebar, navigationMenuItems: [page('Our page', 'our-page', 'Welcome to our page.')],
            users: Object.entries(levels).map(([k, r]) => ({username: `${S.A}${k}`, roles: [r]}))});
        await app.api.createContext({tag: S.B, context: both, plugins, sidebar, users: [{username: `${S.B}m`, roles: ['manager']}],
            navigationMenuItems: [page({en: 'EN title only'}, 'half-text', {en: 'EN half text', fr_CA: 'FR demi texte'}), page({en: 'EN whole title', fr_CA: 'FR titre seul'}, 'half-title', {en: 'EN whole text'})]});
        await app.api.createContext({tag: S.F, context: {...both, primaryLocale: 'fr_CA'}, plugins, sidebar, users: [{username: `${S.F}m`, roles: ['manager']}]});
        await app.api.createContext({tag: S.X, plugins, sidebar, restrictSiteAccess: true, navigationMenuItems: [page('Closed page', 'closed-page', 'Closed text.'), page('Closed fees', 'info/closed', 'Closed fees.')],
            users: [{username: `${S.X}m`, roles: ['manager']}, {username: `${S.X}r`, roles: ['reader']}]});
        if (S.N) await app.api.createContext({tag: S.N, plugins, sidebar, roles: {editor: {permitSettings: false}}, users: [{username: `${S.N}e`, roles: ['editor']}]});
        fs.writeFileSync(sf, JSON.stringify(S, null, 1));
    }
    const {A, B, F, X, N} = S;
    const P = (ctx, p = '', l = '') => ctxUrl(app, ctx, p, l);
    const facts = {};
    const fact = (k, v) => { facts[k] = v; console.log(`[k1] ${app.name} ${k} ${JSON.stringify(v)}`); };

    const {page, close} = await launch(app);
    const vis = (await launch(app)).page;   // the signed-out visitor
    const asked = [];
    page.on('dialog', async (d) => { asked.push({type: d.type(), message: d.message()}); await d.accept().catch(() => {}); });
    const took = () => asked.splice(0).map((d) => `${d.type}: ${d.message}`);
    const part = async (name, fn) => {
        if (!PARTS.includes(name)) return;
        try { await fn(); } catch (e) {
            fact(`${name} STOPPED`, line(e.stack || e, 500));
            await shot(page, `err-${name}`).catch(() => {});
        }
        took();
    };

    // =============================================================== bars
    await part('bars', async () => {
        await as(page, `${A}m`, A);
        const windows = {
            item: async (ctx) => { await H.openNav(page, app, ctx); return [await H.openItem(page), 'content']; },
            ...(hasStatic ? {static: async (ctx) => { await H.openStaticTab(page, app, ctx); return [await H.openStatic(page), 'content']; }} : {}),
            block: async (ctx) => [await H.openAddBlock(page, app, ctx), 'blockContent'],
        };
        for (const [k, open] of Object.entries(windows)) {
            const [win, name] = await open(A);
            const id = await H.boxId(win, `${name}[en]`);
            await H.ready(page, id);
            const o = {bar: await H.bar(page, id), controls: {}};
            o.boxes = await win.locator(`textarea[name^="${name}["]`).evaluateAll((e) => e.map((x) => x.name));
            await loc(page, `${k} window: the "Content" box's bar`, H.edBox(page, id));
            await snap(page, `bar-${k}`, {bar: o.bar});
            await H.type(page, id, 'abc');
            // each control pressed alone, on the selected text
            for (const b of ['Bold', 'Italic', 'Underline']) {
                await H.body(page, id).click(); await page.keyboard.press('Control+a');
                await H.press(page, id, b); await sleep(250);
                const on = await H.get(page, id);
                await H.press(page, id, b); await sleep(250);
                o.controls[b] = [on, await H.get(page, id)];
            }
            const sub = () => page.locator('.tox-dialog:visible').evaluateAll((e) => e.map((d) => d.innerText.replace(/\s+/g, ' ').trim().slice(0, 200)));
            for (const b of ['Insert/edit link', 'Source code', 'Insert/edit image']) {
                await H.press(page, id, b); await sleep(700);
                o.controls[b] = await sub();
                await snap(page, `bar-${k}-${b.replace(/\W+/g, '-').toLowerCase()}`);
                if (b === 'Insert/edit link') {
                    await page.locator('.tox-dialog:visible input').first().fill('https://example.org/x');
                    await page.locator('.tox-dialog:visible').getByRole('button', {name: 'Save', exact: true}).click(); await sleep(400);
                    o.controls.linked = await H.get(page, id);
                    // the button is off until the caret stands in the link
                    const unlink = H.edBox(page, id).getByRole('button', {name: 'Remove link', exact: true});
                    await H.body(page, id).locator('a').first().click(); await sleep(300);
                    o.controls.unlinkInLink = await unlink.getAttribute('aria-disabled');
                    await H.press(page, id, 'Remove link'); await sleep(300);
                    o.controls['Remove link'] = await H.get(page, id);
                } else { await page.locator('.tox-dialog:visible').getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(400); }
            }
            await H.press(page, id, 'Fullscreen'); await sleep(500);
            const full = () => H.edBox(page, id).evaluate((e) => ({on: e.classList.contains('tox-fullscreen'), w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height)}));
            const f1 = await full();
            await snap(page, `bar-${k}-fullscreen`);
            await H.press(page, id, 'Fullscreen'); await sleep(500);
            o.controls.Fullscreen = [f1, await full()];
            // Copy, the keyboard's paste, then "Paste" alone
            await H.body(page, id).click(); await page.keyboard.press('Control+a');
            await H.press(page, id, 'Copy'); await sleep(500);
            const afterCopy = {content: await H.get(page, id), notes: await H.mceNotes(page)};
            await page.keyboard.press('End'); await page.keyboard.press('Control+v'); await sleep(500);
            const afterKeys = await H.get(page, id);
            await H.press(page, id, 'Paste'); await sleep(700);
            o.paste = {afterCopy, afterKeys, afterPaste: await H.get(page, id), notes: await H.mceNotes(page)};
            await snap(page, `bar-${k}-paste`, {paste: o.paste});
            for (const x of await page.locator('.tox-notification:visible button').all()) await x.click().catch(() => {});
            // tags: the menu, one chosen, one Backspace
            await H.body(page, id).click(); await page.keyboard.press('Control+End');
            o.tags = await H.pickTag(page, id, TAGS[0][1]);
            const withTag = await H.get(page, id);
            await page.keyboard.press('Backspace'); await sleep(300);
            o.tagChosen = [withTag, await H.get(page, id)];
            fact(`bars ${k}`, o);
            took();
        }
        // two form languages
        await as(page, `${B}m`, B);
        const two = {};
        for (const [k, open] of Object.entries(windows)) {
            const [win, name] = await open(B);
            await snap(page, `bar-two-${k}`);
            const v = async () => win.locator('input[type="text"]:not([name="path"]), .tox-tinymce').evaluateAll((e) => e.filter((x) => x.offsetParent !== null).map((x) => x.name || `editor ${(x.parentElement.querySelector('textarea') || {}).name || ''}`));
            two[k] = {names: await win.locator('input[name*="["], textarea[name*="["]').evaluateAll((e) => e.map((x) => x.name)), shown: await v()};
            const id = await H.boxId(win, `${name}[en]`);
            await H.ready(page, id); await H.body(page, id).click(); await sleep(900);
            two[k].shownInBox = await v();
        }
        fact('bars two languages', two);
    });

    // =============================================================== typed
    await part('typed', async () => {
        const o = {};
        await as(page, `${A}m`, A);
        const add = {text: 'Tags:', tags: TAGS, after: ' end.'};
        o.itemTyped = await H.addItem(page, app, A, {title: 'Typed codes', path: 'typed-codes', text: CODES});
        o.itemTags = await H.addItem(page, app, A, {title: 'Chosen tags', path: 'chosen-tags', ...add});
        await H.openItem(page, 'Typed codes');
        const id = await H.boxId(H.itemWindow(page), 'content[en]');
        await H.ready(page, id);
        o.reopened = await page.evaluate((i) => [...window.tinymce.get(i).getBody().querySelectorAll('.pkpTag')].map((e) => [e.textContent, getComputedStyle(e).color, e.getAttribute('contenteditable')]), id);
        await snap(page, 'typed-item-reopened');
        if (hasStatic) {
            o.staticTyped = await H.addStatic(page, app, A, {title: 'Static typed', path: 'static-typed', text: CODES});
            o.staticTags = await H.addStatic(page, app, A, {title: 'Static tags', path: 'static-tags', ...add});
        }
        const win = await H.openAddBlock(page, app, A);
        await win.locator('input[name="blockTitle[en]"]').fill('Codes');
        await H.type(page, await H.boxId(win, 'blockContent[en]'), CODES);
        o.block = await H.saveWindow(page, win, 'form#customBlockForm', /update-?custom-?block/i);
        // place it
        await page.goto('about:blank');
        await page.goto(P(A, '/management/settings/website', 'en')); await idle(page);
        await page.locator('#appearance-button').first().click(); await idle(page);
        await page.locator('#appearance').getByRole('tab', {name: 'Setup', exact: true}).first().click(); await idle(page); await sleep(600);
        await page.locator('input[name="sidebar"][value="codes"]').first().check();
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await page.locator('form').filter({has: page.locator('input[name="sidebar"]')}).first().getByRole('button', {name: 'Save', exact: true}).click();
        o.placed = (await w)?.status(); await idle(page);
        const read = async (n) => {
            const r = {};
            for (const p of ['typed-codes', 'chosen-tags', ...(hasStatic ? ['static-typed', 'static-tags'] : [])]) r[p] = (await H.pub(vis, P(A, `/${p}`), `typed-${n}-${p}`)).text;
            const d = await H.pub(vis, P(A, '/typed-codes'));
            r.block = (d.sidebar || []).filter((b) => /codes/i.test(b.id)).map((b) => b.text);
            return r;
        };
        o.before = await read('before');
        await page.goto(P(A, '/management/settings/context', 'en')); await idle(page);
        await page.getByRole('tab', {name: 'Contact', exact: true}).first().click();
        const f = (k) => page.locator(`#contact-${k}-control`);
        await f('contactName').waitFor({timeout: T}); await idle(page); await sleep(500);
        const vals = async () => { const r = {}; for (const k of ['contactName', 'contactEmail', 'supportName', 'supportEmail', 'supportPhone']) r[k] = await f(k).inputValue(); return r; };
        o.contactArrival = await vals();
        await snap(page, 'typed-contact-arrival');
        const {supportName: hadSupport} = o.contactArrival;
        await f('contactName').fill('Ada Lovelace'); await f('supportName').fill('Sam Support'); await f('supportEmail').fill('sam@mail.test'); await f('supportPhone').fill('555 0101');
        const c = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await page.locator('form').filter({has: f('contactName')}).first().getByRole('button', {name: 'Save', exact: true}).click();
        o.contactSave = [(await c)?.status(), hadSupport]; await idle(page); await sleep(500);
        o.after = await read('after');
        // the phone emptied again: the tag shows nothing
        await f('supportPhone').fill('');
        const c2 = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await page.locator('form').filter({has: f('contactName')}).first().getByRole('button', {name: 'Save', exact: true}).click();
        await c2; await idle(page);
        o.phoneEmptied = (await H.pub(vis, P(A, '/chosen-tags'))).text;
        await H.openNav(page, app, A); await H.openItem(page);
        const mid = await H.boxId(H.itemWindow(page), 'content[en]'); await H.ready(page, mid);
        o.menuAfter = await H.tagMenu(page, mid);
        fact('typed', o);
    });

    // =============================================================== dots
    await part('dots', async () => {
        const o = {items: {}, static: {}};
        const paths = {'nav.dot': 'First dot', 'deep/Mixed_1.x': 'Second dot', 'one/two/three.x': 'Third dot', 'Under_score-1/Upper': 'No dot'};
        await as(page, `${A}m`, A);
        for (const [p, title] of Object.entries(paths)) {
            const s = await H.addItem(page, app, A, {title, path: p, text: `${title} text.`});
            o.items[p] = {save: {notices: s.notices, open: s.open}, read: short(await H.pub(vis, P(A, `/${p}`), `dot-item-${p.replace(/\W/g, '-')}`)), en: short(await H.pub(vis, P(A, `/${p}`, 'en')))};
        }
        if (hasStatic) {
            for (const [p, title] of Object.entries(paths)) {
                const s = await H.addStatic(page, app, A, {title: `S ${title}`, path: `s-${p}`, text: `S ${title} text.`});
                o.static[p] = {save: {notices: s.notices, open: s.open}, read: short(await H.pub(vis, P(A, `/s-${p}`), `dot-static-${p.replace(/\W/g, '-')}`)), en: short(await H.pub(vis, P(A, `/s-${p}`, 'en')))};
            }
            await H.openStaticTab(page, app, A);
            await snap(page, 'dot-static-list');
            for (const p of Object.keys(paths)) {
                const a = H.staticTable(page).locator('a', {hasText: `s-${p}`}).first();
                const href = await a.getAttribute('href');
                const [tab] = await Promise.all([page.context().waitForEvent('page', {timeout: 5000}).catch(() => null), a.click({noWaitAfter: true})]);
                const at = tab || page;
                await at.waitForLoadState('load').catch(() => {}); await sleep(600);
                o.static[p].link = {href: bare(href), newTab: !!tab, ...short(await H.readPublic(at))};
                if (tab) await tab.close(); else await H.openStaticTab(page, app, A);
            }
        }
        fact('dots', o);
    });

    // =============================================================== menu
    await part('menu', async () => {
        const o = {};
        await as(page, `${A}m`, A);
        o.add = await H.addItem(page, app, A, {title: 'Menu page', path: 'menu-page', text: 'Menu text.'});
        o.beforeMenu = short(await H.pub(vis, P(A, '/menu-page')));
        await M.openNav(page, app, A);
        await M.openMenu(page, 'Primary Navigation Menu');
        o.drag = await M.drag(page, 'Menu page', 'Unassigned', {panel: 'Assigned'});
        await snap(page, 'menu-window-dragged');
        o.save = await M.save(page).then((r) => ({status: r.status, open: r.open, notices: r.notices.map((n) => n.text)}));
        const follow = async (n) => {
            const h = await H.pub(vis, P(A, ''), `menu-home-${n}`);
            const link = h.menu.find((m) => /^Menu page/.test(m));
            if (!link) return {link: null, menu: h.menu.map((m) => m.split(' -> ')[0])};
            await vis.locator('#navigationPrimary > li > a', {hasText: 'Menu page'}).first().click();
            await vis.waitForLoadState(); await idle(vis);
            const r = {link, landed: short(await H.readPublic(vis))};
            await snap(vis, `menu-followed-${n}`);
            return r;
        };
        o.link = await follow('added');
        await H.openNav(page, app, A);
        await H.openItem(page, 'Menu page');
        await H.itemWindow(page).locator('input[name="path"]').fill('moved/menu-page');
        o.move = await H.saveWindow(page, H.itemWindow(page), 'form#navigationMenuItemsForm', /update-navigation-menu-item/);
        o.old = short(await H.pub(vis, P(A, '/menu-page'), 'menu-old-address'));
        o.never = short(await H.pub(vis, P(A, '/never-used'), 'menu-never-used-address'));
        o.linkMoved = await follow('moved');
        await H.openNav(page, app, A);
        o.remove = await H.removeItem(page, 'Menu page');
        o.removed = short(await H.pub(vis, P(A, '/moved/menu-page'), 'menu-removed-address'));
        o.linkRemoved = await follow('removed');
        fact('menu', o);
    });

    // =============================================================== search
    await part('search', async () => {
        const o = {};
        await as(page, `${A}m`, A);
        await H.openNav(page, app, A);
        for (const t of ['About replacement', 'Search replacement']) if ((await H.itemRows(page)).includes(t)) { await H.removeItem(page, t); await H.openNav(page, app, A); }   // left by a run that stopped
        o.add = [];
        for (const [title, p] of [['About replacement', 'about'], ['Search replacement', 'search']]) o.add.push((await H.addItem(page, app, A, {title, path: p, text: `${title} text.`})).notices);
        await H.openNav(page, app, A); await H.openItem(page);
        o.note = line((await H.itemWindow(page).innerText()).match(/This page will be accessible at:[\s\S]*?functions\./)?.[0]);
        for (const p of ['about', 'search', 'about/editorialMasthead', 'about/contact', 'about/submissions', 'about/privacy', 'search/search', 'search/index', 'search/search?query=alpha']) o[p] = short(await H.pub(vis, P(A, `/${p}`), `search-${p.replace(/\W/g, '-')}`));
        // the header's own links, pressed
        const home = async () => { await vis.goto(P(A, '')); await idle(vis); await vis.locator('#navigationPrimary [data-toggle="dropdown"]').first().waitFor({timeout: T}); };
        await home();
        await vis.locator('#navigationPrimary > li > a', {hasText: /^\s*About\s*$/}).first().hover(); await sleep(700);
        await vis.locator('#navigationPrimary ul a', {hasText: /About the /}).first().click();
        await vis.waitForLoadState(); await idle(vis);
        o.aboutLink = short(await H.readPublic(vis));
        await home();
        const s = vis.locator('.pkp_navigation_search_wrapper a').first();
        await loc(vis, 'the header\'s "Search"', s);
        o.searchText = line(await s.innerText());
        await s.click(); await vis.waitForLoadState(); await idle(vis);
        o.searchLink = short(await H.readPublic(vis));
        await snap(vis, 'search-header-followed');
        // search boxes on the home page and the "Archives" page {OPS}; nothing of the kind elsewhere
        const boxes = () => vis.evaluate(() => ({
            forms: [...document.querySelectorAll('form')].filter((f) => f.querySelector('input[name="query"], input[type="search"]') || /search/.test(f.getAttribute('action') || '')).map((f) => ({action: (f.getAttribute('action') || '').replace(/^https?:\/\/[^/]+/, ''), method: f.method, button: [...f.querySelectorAll('button, input[type=submit]')].map((b) => b.innerText || b.value)})),
            links: [...document.querySelectorAll('a[href*="/search"]')].filter((a) => !a.closest('.pkp_structure_head')).map((a) => `${a.textContent.trim()} -> ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`),
        }));
        await home();
        o.homeBoxes = await boxes();
        if (app.name === 'ops') {
            const use = async (name) => {
                const f = vis.locator('form').filter({has: vis.locator('input[name="query"]')}).first();
                await loc(vis, `${name}: the search box`, f.locator('input[name="query"]'));
                await snap(vis, `search-box-${name}`);
                await f.locator('input[name="query"]').fill('alpha');
                await f.getByRole('button', {name: 'Search', exact: true}).click();
                await vis.waitForLoadState(); await idle(vis);
                await snap(vis, `search-box-${name}-followed`);
                return short(await H.readPublic(vis));
            };
            o.homeSearch = await use('home');
            await home();
            const arch = vis.locator('#navigationPrimary > li > a', {hasText: /^\s*Archives\s*$/}).first();
            o.archivesHref = bare(await arch.getAttribute('href'));
            await arch.click(); await vis.waitForLoadState(); await idle(vis);
            o.archives = short(await H.readPublic(vis));
            o.archivesSearch = await use('archives');
        }
        // the public pages of the seeded journal: any other search box or link to a search address
        // the seeded journal has nothing published, so an article (book, preprint) is published in the scratch one
        if (!S.sub) {
            S.sub = (await app.api.createSubmission({tag: `${S.t}p`, context: A, submitter: `${A}u`, title: `Published work ${S.t}`, abstract: '<p>Alpha beta.</p>', published: true})).submissionId;
            fs.writeFileSync(sf, JSON.stringify(S, null, 1));
        }
        const seen = {}; const queue = [P('publicknowledge', ''), P(A, ''), P(A, {ojs: '/article/view/', omp: '/catalog/book/', ops: '/preprint/view/'}[app.name] + S.sub)];
        while (queue.length && Object.keys(seen).length < 60) {
            const u = queue.shift(); const k = bare(u).replace(/[?#].*/, '');
            if (seen[k]) continue;
            const r = await vis.goto(u).catch(() => null); await idle(vis).catch(() => {});
            if (!r || !/html/.test(r.headers()['content-type'] || '')) { seen[k] = 'not a page'; continue; }
            const b = await boxes(); seen[k] = b.forms.length || b.links.length ? b : 'none';
            const next = await vis.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.href));
            const kinds = {};
            for (const n of next) if ((n.startsWith(P('publicknowledge', '')) || n.startsWith(P(A, ''))) && !/\/(login|user|gateway|oai|download|\$\$\$)/.test(n)) { const kind = bare(n).split('/').slice(3, 6).join('/').replace(/\d+/g, '#'); if ((kinds[kind] = (kinds[kind] || 0) + 1) <= 2) queue.push(n); }
        }
        o.sweep = {pages: Object.keys(seen).length, with: Object.fromEntries(Object.entries(seen).filter(([, v]) => typeof v === 'object')), none: Object.entries(seen).filter(([, v]) => v === 'none').map(([k]) => k.replace('/index.php', ''))};
        // put the built-in pages back
        await as(page, `${A}m`, A);
        for (const t of ['About replacement', 'Search replacement']) { await H.openNav(page, app, A); await H.removeItem(page, t); }
        o.aboutBack = short(await H.pub(vis, P(A, '/about'))); o.searchBack = short(await H.pub(vis, P(A, '/search')));
        fact('search', o);
    });

    // =============================================================== searchbox
    await part('searchbox', async () => {
        const o = {};
        await as(page, `${A}m`, A);
        await H.openNav(page, app, A);
        if (!(await H.itemRows(page)).includes('Box replacement')) await H.addItem(page, app, A, {title: 'Box replacement', path: 'search', text: 'Box replacement text.'});
        o.start = short(await H.pub(vis, P(A, '/search/search'), 'searchbox-built-in'));
        const f = vis.locator('.pkp_structure_main form').filter({has: vis.locator('input[name="query"]')}).first();
        o.action = bare(await f.getAttribute('action'));
        await f.locator('input[name="query"]').fill('alpha');
        await f.locator('button[type="submit"]').last().click();   // its name starts with the magnifier's glyph
        await vis.waitForLoadState(); await idle(vis);
        o.followed = short(await H.readPublic(vis));
        await snap(vis, 'searchbox-followed');
        await H.openNav(page, app, A); o.removed = (await H.removeItem(page, 'Box replacement')).notices;
        o.back = short(await H.pub(vis, P(A, '/search')));
        fact('searchbox', o);
    });

    // =============================================================== roles
    await part('roles', async () => {
        await as(page, `${A}m`, A);
        if (hasStatic) { await H.openStaticTab(page, app, A); if (!(await H.staticTable(page).innerText()).includes('about-us')) await H.addStatic(page, app, A, {title: 'About us', path: 'about-us', text: 'About us text.'}); }
        const log = serverLog(app);
        const typed = async (p, ctx, who) => {
            const r = {};
            for (const a of ['/navigationMenu/preview', ...(hasStatic ? ['/pages/preview'] : [])]) {
                const from = log.mark();
                const d = await H.pub(p, P(ctx, a), `roles-${who}${a.replace(/\W/g, '-')}`);
                r[a] = {...short(d), bodyLength: d.bodyLength, log: log.since(from, {only: `/${ctx}/`}).map((l) => line(l, 220)).slice(0, 2)};
            }
            return r;
        };
        const read = async (k, user, ctx) => {
            const o = {};
            await as(page, user, ctx);
            const s = await page.goto(P(ctx, '/management/settings/website', 'en')); await idle(page); await sleep(500);
            o.settings = {status: s && s.status(), url: bare(page.url()), tabs: (await page.locator('[role="tab"]').allInnerTexts()).slice(0, 5).map((t) => line(t))};
            o.sideMenu = await page.getByRole('navigation', {name: 'Site Navigation'}).locator('[role="button"][aria-controls]').evaluateAll((e) => e.map((x) => x.getAttribute('aria-label') || x.textContent.trim())).catch(() => []);
            await snap(page, `roles-${k}-settings`);
            if (await page.locator('#setup-button').count()) {
                await H.openNav(page, app, ctx);
                const win = await H.openItem(page);
                await win.locator('input[name="title[en]"]').fill(`Item by ${k}`);
                await win.locator('input[name="path"]').fill(`by-${k}`);
                await H.type(page, await H.boxId(win, 'content[en]'), `Text by ${k}, {$contactName}.`);
                o.itemPreview = await H.preview(page, win, `roles-${k}-item-preview`);
                o.itemOpen = await H.itemForm(page).isVisible();
                o.itemSaved = (await H.saveWindow(page, H.itemWindow(page), 'form#navigationMenuItemsForm', /update-navigation-menu-item/)).notices;
                o.itemRead = short(await H.pub(vis, P(ctx, `/by-${k}`)));
                await H.openNav(page, app, ctx);
                o.itemRemoved = (await H.removeItem(page, `Item by ${k}`)).notices;
                if (hasStatic) {
                    await H.openStaticTab(page, app, ctx);
                    const sw = await H.openStatic(page);
                    await sw.locator('input[name="path"]').fill(`s-by-${k}`);
                    await sw.locator('input[name="title[en]"]').fill(`Static by ${k}`);
                    await H.type(page, await H.boxId(sw, 'content[en]'), `Static text by ${k}.`);
                    o.staticPreview = await H.preview(page, sw, `roles-${k}-static-preview`);
                }
            } else o.main = line((await screen(page)).text.main, 200);
            if (ctx === A) {
                const st = await page.goto(app.url('/index.php/index/admin/settings')).catch(() => null); await idle(page).catch(() => {});
                o.siteSettings = {status: st && st.status(), url: bare(page.url()), h1: await page.locator('h1').allInnerTexts().catch(() => [])};
            }
            o.typed = await typed(page, ctx, k);
            if (ctx === A) { o.ourPage = short(await H.pub(page, P(ctx, '/our-page'), `roles-${k}-our-page`)); if (hasStatic) o.aboutUs = short(await H.pub(page, P(ctx, '/about-us'), `roles-${k}-about-us`)); }
            return o;
        };
        for (const k of Object.keys(S.levels)) fact(`roles ${k} ${S.levels[k]}`, await read(k, `${A}${k}`, A));
        fact('roles admin', await read('admin', 'admin', A));
        if (N) fact('roles editor without settings', await read('nosettings', `${N}e`, N));
        fact('roles signed out', {typed: await typed(vis, A, 'anon'), ourPage: short(await H.pub(vis, P(A, '/our-page'), 'roles-anon-our-page')), ...(hasStatic ? {aboutUs: short(await H.pub(vis, P(A, '/about-us'), 'roles-anon-about-us'))} : {})});
        // "Preview" with nothing typed, and from "Edit" with the text changed and not saved
        await as(page, `${A}m`, A);
        await H.openNav(page, app, A);
        let win = await H.openItem(page);
        const empty = await H.preview(page, win, 'preview-nothing-typed'); took();
        await H.openNav(page, app, A);
        win = await H.openItem(page, 'Our page');
        await H.type(page, await H.boxId(win, 'content[en]'), ' And unsaved.');
        const edited = await H.preview(page, win, 'preview-from-edit');
        fact('previews manager', {empty, edited, saved: short(await H.pub(vis, P(A, '/our-page')))});
    });

    // =============================================================== browsers
    await part('browsers', async () => {
        const pw = require('@playwright/test');
        const o = {};
        for (const [name, start] of [['Chromium, the full browser', () => pw.chromium.launch({headless: false, args: ['--headless=new']})], ['Firefox', () => pw.firefox.launch()]]) {
            const b = await start().catch((e) => ({failed: line(e.message, 200)}));
            if (b.failed) { o[name] = b.failed; continue; }
            const p = await (await b.newContext({viewport: {width: 1280, height: 900}})).newPage();
            const r = await p.goto(P(A, '/navigationMenu/preview')).catch((e) => ({err: line(e.message, 200)}));
            await sleep(1500);
            o[name] = {status: r && r.status ? r.status() : r, address: bare(p.url()), title: await p.title().catch(() => null), text: await p.evaluate(() => document.body.innerText).then((t) => line(t)).catch((e) => line(e.message, 160))};
            await shot(p, `browsers-${name.split(/[ ,]/)[0].toLowerCase()}`, {viewport: true}).catch(() => {});
            await b.close();
        }
        fact('browsers', o);
    });

    // =============================================================== closed
    await part('closed', async () => {
        const o = {};
        if (hasStatic) { await as(page, `${X}m`, X); o.static = (await H.addStatic(page, app, X, {title: 'Closed static', path: 'closed-static', text: 'Closed static text.'})).notices; }
        for (const p of ['/closed-page', '/info/closed', ...(hasStatic ? ['/closed-static'] : []), '', '/navigationMenu/preview', ...(hasStatic ? ['/pages/preview'] : [])]) o[p || 'home'] = short(await H.pub(vis, P(X, p), `closed-anon${p.replace(/\W/g, '-')}`));
        await as(page, `${X}r`, X);
        o.reader = short(await H.pub(page, P(X, '/closed-page'), 'closed-reader'));
        if (hasStatic) o.readerStatic = short(await H.pub(page, P(X, '/closed-static')));
        // signing in on the Login page the address led to
        await signOut(page);
        await page.goto(P(X, '/closed-page')); await idle(page);
        await page.locator('input[name="username"]').first().fill(`${X}r`);
        await page.locator('input[name="password"]').first().evaluate((e) => e.removeAttribute('maxlength'));
        await page.locator('input[name="password"]').first().fill(`${X}r${X}r`);
        await page.locator('form#login, form.login').first().getByRole('button', {name: 'Login', exact: true}).click();
        await page.waitForLoadState(); await idle(page);
        o.landed = short(await H.readPublic(page));
        fact('closed', o);
    });

    // =============================================================== langs
    await part('langs', async () => {
        const o = {};
        // the seed's `navigationMenuItems` asks for a title in the site's language, so the French item is made on screen
        await as(page, `${F}m`, F);
        await H.openNav(page, app, F);
        if (!(await H.itemRows(page)).includes('Page primaire')) {
            const w = await H.openItem(page);
            await snap(page, 'langs-item-window-french-primary');
            if (!(await w.locator('input[name="title[fr_CA]"]').isVisible())) { await w.locator('input[name^="title["]:visible').first().click(); await sleep(400); }
            await w.locator('input[name="title[fr_CA]"]').fill('Page primaire');
            await w.locator('input[name="path"]').fill('primaire');
            const id = await H.boxId(w, 'content[fr_CA]');
            if (!(await H.edBox(page, id).isVisible())) { await H.body(page, await H.boxId(w, 'content[en]')).click(); await sleep(600); }
            await H.type(page, id, 'Texte primaire.');
            o.add = await H.saveWindow(page, w, 'form#navigationMenuItemsForm', /update-navigation-menu-item/);
        }
        for (const [c, p] of [[F, 'primaire'], [B, 'half-text'], [B, 'half-title']]) for (const l of ['en', 'fr_CA']) o[`${p} ${l}`] = short(await H.pub(vis, P(c, `/${p}`, l), `langs-${p}-${l}`));
        for (const l of ['en', 'fr_CA']) {
            await page.goto('about:blank');
            await page.goto(P(F, '/management/settings/website#setup/navigationMenus', l)); await idle(page);
            await H.itemsTable(page).waitFor({timeout: T}); await sleep(400);
            const row = H.itemsTable(page).locator('tr.gridRow').filter({hasText: 'Page primaire'}).first();
            await row.locator('a.show_extras').first().click(); await sleep(400);
            await row.locator('xpath=following-sibling::tr[1]').locator('a').first().click();
            await H.itemForm(page).waitFor({timeout: T}); await idle(page); await sleep(800);
            o[`preview in ${l}`] = await H.preview(page, H.itemWindow(page), `langs-preview-primaire-${l}`);
        }
        fact('langs', o);
    });

    // =============================================================== hold
    await part('hold', async () => {
        for (const mode of ['held', 'not held']) {
            const b = await launch(app);
            const p = b.page;
            const errors = [], dlg = [];
            p.on('pageerror', (e) => errors.push(line(e.message, 200)));
            p.on('dialog', async (d) => { dlg.push(d.message()); await d.accept().catch(() => {}); });
            if (mode === 'held') await p.context().addInitScript(holdFrench, HOLD);
            await as(p, `${B}m`, B);
            const rows = [];
            const once = async (label, win, name, i) => {
                const [en, fr] = [await H.boxId(win, `${name}[en]`), await H.boxId(win, `${name}[fr_CA]`)];
                const st = () => p.evaluate(([a, c]) => [a, c].map((id) => { const e = window.tinymce?.get(id), k = e?.getContainer(), t = k?.querySelector('.tox-throbber'); return {init: !!e?.initialized, spinner: !!(t && getComputedStyle(t).display !== 'none'), text: e?.initialized ? e.getContent({format: 'text'}) : null}; }), [en, fr]);
                const r = {label, i, atPress: await st()};
                r.pressed = await H.body(p, en).click({timeout: 8000}).then(() => true).catch((e) => line(e.message, 200));
                await p.keyboard.type('Welcome.');
                await sleep(200);
                r.typed = await st();
                await p.waitForFunction((id) => !!window.tinymce?.get(id)?.initialized, fr, {timeout: 15_000}).catch(() => { r.frenchNeverReady = true; });
                await sleep(1500);
                r.end = await st();
                r.held = await p.evaluate(() => window.__held ?? null);
                if (i === 1) await snap(p, `hold-${mode.replace(/ /g, '-')}-${label}`);
                // the French box takes a press and a word too
                await H.body(p, en).click({timeout: 8000}).catch(() => {}); await sleep(600);
                r.french = await H.body(p, fr).click({timeout: 8000}).then(() => true).catch((e) => line(e.message, 200));
                await p.keyboard.type('Bienvenue.'); await sleep(300);
                r.both = (await st()).map((x) => x.text);
                rows.push(r);
            };
            const quick = async (open, form) => { await open(); await p.locator(`${form}:visible textarea`).first().waitFor({state: 'attached', timeout: T}); await p.waitForFunction((f) => { const t = document.querySelectorAll(`${f} iframe`); return t.length >= 2; }, form, {timeout: T}).catch(() => {}); return p.locator('[role="dialog"]:visible').filter({has: p.locator(form)}).last(); };
            const nav = 'form#navigationMenuItemsForm';
            for (let i = 1; i <= 3; i++) {
                await H.openNav(p, app, B);
                await once('item add', await quick(async () => { await p.getByRole('link', {name: 'Add item', exact: true}).click(); await H.itemForm(p).locator('select[name="menuItemType"]').selectOption('NMI_TYPE_CUSTOM'); }, nav), 'content', i);
                await H.openNav(p, app, B);
                await once('item edit', await quick(() => H.rowAction(p, H.itemsTable(p), 'EN title only', 'Edit'), nav), 'content', i);
                if (hasStatic) {
                    await H.openStaticTab(p, app, B);
                    await once('static add', await quick(() => p.getByRole('link', {name: 'Add Static Page', exact: true}).click(), 'form#staticPageForm'), 'content', i);
                }
                await H.openPlugins(p, app, B);
                const row = p.locator('tr.gridRow[id$="-row-customblockmanagerplugin"]').first();
                await row.locator('a.show_extras').first().click(); await sleep(400);
                await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Manage Custom Blocks', exact: true}).click();
                await p.getByRole('link', {name: 'Add Block', exact: true}).waitFor({timeout: T}); await idle(p); await sleep(500);
                await once('block add', await quick(() => p.getByRole('link', {name: 'Add Block', exact: true}).click(), 'form#customBlockForm'), 'blockContent', i);
            }
            record(`hold-${mode.replace(/ /g, '-')}-rounds`, {rows, errors});
            fact(`hold ${mode}`, {errors, rounds: rows.map((r) => ({w: `${r.label} ${r.i}`, held: r.held, atPress: r.atPress.map((x) => `${x.init}/${x.spinner}`).join(' '), pressed: r.pressed, typed: r.typed[0].text, frenchAtType: r.typed[1].init, end: r.end.map((x) => `${x.init}/${x.spinner}/${x.text}`), french: r.french, both: r.both, never: r.frenchNeverReady}))});
            await b.close();
        }
    });

    // =============================================================== leave
    await part('leave', async () => {
        const o = {};
        await as(page, `${A}m`, A);
        const go = async (label, open, change, leave) => {
            await H.openNav(page, app, A);
            const win = await H.openItem(page, open);
            await H.ready(page, await H.boxId(win, 'content[en]')); await sleep(800);
            took();
            await change(win);
            await leave(win); await sleep(1500);
            o[label] = {asked: took(), windowOpen: await H.itemForm(page).isVisible().catch(() => false)};
        };
        const back = (w) => w.getByRole('button', {name: 'Close', exact: true}).first().click();
        const esc = async (w) => { await w.locator('h1, h2').first().click(); await page.keyboard.press('Escape'); };
        const nothing = async () => {};
        const content = async (w) => H.type(page, await H.boxId(w, 'content[en]'), ' more');
        const title = async (w) => { await w.locator('input[name="title[en]"]').fill('Changed'); await w.locator('h1, h2').first().click(); };
        await go('edit untouched, back arrow', 'Our page', nothing, back);
        await go('edit untouched, Escape', 'Our page', nothing, esc);
        await go('edit, Content alone, back arrow', 'Our page', content, back);
        await go('edit, Title, back arrow', 'Our page', title, back);
        await go('add, type chosen alone, back arrow', null, nothing, back);
        await H.openNav(page, app, A); await H.openItem(page, 'Our page');
        o.after = {title: await H.itemWindow(page).locator('input[name="title[en]"]').inputValue(), read: short(await H.pub(vis, P(A, '/our-page')))};
        fact('leave', o);
    });

    // =============================================================== picture
    await part('picture', async () => {
        const o = {};
        const file = outFile('k1-picture.png'); pngFile(file);
        await as(page, `${A}m`, A);
        await H.openNav(page, app, A);
        const win = await H.openItem(page);
        await win.locator('input[name="title[en]"]').fill('Picture page');
        await win.locator('input[name="path"]').fill('picture-page');
        const id = await H.boxId(win, 'content[en]');
        await H.type(page, id, 'Picture: ');
        await H.press(page, id, 'Insert/edit image'); await sleep(600);
        const d = page.locator('.tox-dialog:visible');
        await d.getByRole('tab', {name: 'Upload', exact: true}).click(); await sleep(400);
        const [ch] = await Promise.all([page.waitForEvent('filechooser', {timeout: 8000}), d.getByRole('button', {name: 'Browse for an image'}).click()]);
        const up = page.waitForResponse((r) => /uploadPublicFile|_uploadPublicFile/.test(r.url()), {timeout: 10_000}).catch(() => null);
        await ch.setFiles(file);
        o.upload = (await up)?.status(); await sleep(1000);
        await snap(page, 'picture-dialog');
        await d.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(500);
        o.content = await H.get(page, id);
        o.save = await H.saveWindow(page, H.itemWindow(page), 'form#navigationMenuItemsForm', /update-navigation-menu-item/);
        const r = await H.pub(vis, P(A, '/picture-page'), 'picture-page-signed-out');
        o.read = {...short(r), images: r.images};
        fact('picture', o);
    });

    // =============================================================== absent
    await part('absent', async () => {
        const o = {};
        await as(page, `${A}m`, A);
        await H.openPlugins(page, app, A);
        o.tabs = (await page.locator('[role="tablist"]').first().locator('[role="tab"]').allInnerTexts()).map((t) => line(t));
        o.rows = (await page.locator('tr.gridRow[id*="plugin"]').evaluateAll((e) => e.map((x) => x.querySelector('td').innerText.replace(/^\s*Settings\s*/, '').trim()))).filter((t) => /static|custom block/i.test(t));
        o.count = await page.locator('tr.gridRow[id*="plugin"]').count();
        await snap(page, 'absent-plugins');
        o.typed = short(await H.pub(page, P(A, '/management/settings/website#staticPages', 'en')));
        fact('absent', o);
    });

    // =============================================================== site
    await part('site', async () => {
        const o = {};
        const p1 = `u09-site-${S.t.slice(-5)}`, p2 = `u09.site-${S.t.slice(-5)}`;
        const at = (p, l = '') => app.url(`/index.php/index${l}/${p}`);
        await as(page, `${A}m`, A);
        o.managerTyped = short(await H.pub(page, at('navigationMenu/preview'), 'site-typed-preview-manager'));
        await as(page, 'admin');
        await H.openPlugins(page, app, 'index');
        o.pluginRows = (await page.locator('tr.gridRow[id*="plugin"]').evaluateAll((e) => e.map((x) => x.querySelector('td').innerText.replace(/^\s*Settings\s*/, '').trim()))).filter((t) => /static|custom block/i.test(t));
        await snap(page, 'site-plugins');
        await H.openNav(page, app, 'index');
        o.rowsBefore = await H.itemRows(page);
        const win = await H.openItem(page);
        o.window = {bar: null, note: line((await win.innerText()).match(/This page will be accessible at:[\s\S]*?functions\./)?.[0]), names: await win.locator('input[name*="["], textarea[name*="["]').evaluateAll((e) => e.map((x) => x.name))};
        await win.locator('input[name="title[en]"]').fill('Site page u09k1');
        await win.locator('input[name="path"]').fill(p1);
        const id = await H.boxId(win, 'content[en]');
        await H.type(page, id, 'Site text {$contactName}.');
        o.window.bar = await H.bar(page, id);
        o.window.tags = await H.pickTag(page, id, TAGS[0][1]);
        await H.press(page, id, 'Paste'); await sleep(600);
        o.window.paste = [await H.mceNotes(page), await H.get(page, id)];
        await snap(page, 'site-item-window');
        for (const x of await page.locator('.tox-notification:visible button').all()) await x.click().catch(() => {});
        o.preview = await H.preview(page, H.itemWindow(page), 'site-item-preview');
        o.save = await H.saveWindow(page, H.itemWindow(page), 'form#navigationMenuItemsForm', /update-navigation-menu-item/);
        await H.openNav(page, app, 'index');
        const w2 = await H.openItem(page);
        await w2.locator('input[name="title[en]"]').fill('Site dot u09k1');
        await w2.locator('input[name="path"]').fill(p2);
        o.saveDot = await H.saveWindow(page, w2, 'form#navigationMenuItemsForm', /update-navigation-menu-item/);
        o.read = {plain: short(await H.pub(vis, at(p1), 'site-page')), en: short(await H.pub(vis, at(p1, '/en'))), noIndex: short(await H.pub(vis, app.url(`/index.php/${p1}`), 'site-page-without-index')), dot: short(await H.pub(vis, at(p2), 'site-page-dot')), inJournal: short(await H.pub(vis, P(A, `/${p1}`), 'site-path-in-journal'))};
        o.adminTyped = short(await H.pub(page, at('navigationMenu/preview'), 'site-typed-preview-admin'));
        o.anonTyped = short(await H.pub(vis, at('navigationMenu/preview'), 'site-typed-preview-anon'));
        for (const t of ['Site page u09k1', 'Site dot u09k1']) { await H.openNav(page, app, 'index'); if ((await H.itemRows(page)).includes(t)) o[`removed ${t}`] = (await H.removeItem(page, t)).rows; }
        o.gone = short(await H.pub(vis, at(p1)));
        fact('site', o);
    });

    record('facts', facts, {merge: true});
    await close();
});
