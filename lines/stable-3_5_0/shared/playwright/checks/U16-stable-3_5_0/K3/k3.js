// U16 on stable-3_5_0, claim check chunk K3: a category's page as a visitor reads it (spec lines/stable-3_5_0/docs/specs/U16-categories.md:
// Fields 131-143; Rules 9 to 12; Settings 411-423; Cross-feature 445-452, 469-475; register A6, A7, A22, A23, A29, retired A1, A2, A5,
// OMP1; notes d, g, i, m, td7, td8, td10, td11, td15, td16, td22).
//
// Three scratch contexts per app and run (tag u16vk3<run>…): `a` English and French with every kind of category and four items whose
// French titles stand in another order; `b` "Items per page" 1; `c` no picture ever, "Browse" in the sidebar.
// PART= one or more of (comma separated, default all, this order; `seed` writes outFile('k3-seed.json'), which the others read, so a
// part alone needs a seed of the same PROBE_RUN):
//   seed      contexts, users, items
//   parts     top to bottom: breadcrumb, heading, count, "Subcategories", list, at 1280 and 390 px; every link pressed; in French;
//             as each role
//   paging    "Items per page" 25, 1, 2, 3 and "Page links" 2 set on screen; each page's foot; the tab left with a change unsaved
//   past      page numbers past the last one, and 0, -1, a word
//   order     "Add Category": the order it starts on; every choice, read in English and French; one date for all, "Items per page" 1
//   featured  OMP: books featured in the category, in the catalog, in a series; new releases; the series' page as the control
//   nopic     (before `pics`) the picture addresses of a category with no picture: never one in the context, then beside another's
//   headed    OJS, OPS, after `nopic`, only when named: the same address in a headed Chromium and Firefox, the whole browser window
//             drawn after 3 and 20 s; the command below behind `xvfb-run -a -s "-screen 0 1000x600x24 -fbdir /tmp/k3fb-<app>"`, that folder made first and
//             K3_FB=/tmp/k3fb-<app>/Xvfb_screen0 set
//   pics      pictures of four sizes, with and without a description; replaced, saved again, deleted; OMP: the cover sizes
//   cross     the pages the cross-feature lines name; the "Categories" tab as each role
//   rtl       on a copy of the install (ownServer): Arabic, Hebrew and Persian installed on screen, read at 1280, 768, 767 and 390 px
//
// Run (each app twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U16-stable-3_5_0 PROBE_AGENT=ccK3 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U16-stable-3_5_0/K3/k3.js
// Facts: k3-facts-<run>-<app>.json; each screen k3-<label>-<run>-<app>.json / .png; parts that died: k3-summary.
// The category window is driven with ../K2/lib.js.
const fs = require('fs');
const zlib = require('zlib');
const {execFileSync} = require('child_process');
const playwright = require('@playwright/test');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, ownServer, serverLog} = require('../../../probe');
const {T, sleep, flat, kit} = require('../K2/lib');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'parts', 'paging', 'past', 'order', 'featured', 'nopic', 'pics', 'cross', 'rtl'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const png = (w, h, [r, g, b]) => ({name: `pic-${w}x${h}.png`, mimeType: 'image/png', buffer: Buffer.from(execFileSync('php', ['-r', `$i=imagecreatetruecolor(${w},${h});imagefill($i,0,0,imagecolorallocate($i,${r},${g},${b}));ob_start();imagepng($i);echo base64_encode(ob_get_clean());`], {encoding: 'utf8'}), 'base64')});
const bare = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php\/[^/]+/, '');

/** The browser's whole window, tab strip and buttons included: Xvfb's framebuffer file (XWD) as a PNG. */
function windowShot(file) {
    const b = fs.readFileSync(process.env.K3_FB); const u = (i) => b.readUInt32BE(i * 4); const [w, h, bpl] = [u(4), u(5), u(12)]; const from = u(0) + u(19) * 12; const rows = Buffer.alloc(h * (w * 3 + 1));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) rows[y * (w * 3 + 1) + 1 + x * 3 + k] = b[from + y * bpl + x * 4 + 2 - k];
    const chunk = (t, d) => { const n = Buffer.alloc(4); n.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(zlib.crc32(td)); return Buffer.concat([n, td, c]); };
    const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2; fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]));
}

/** Everything a category's page draws, with places. */
const look = (page) => page.evaluate(() => {
    const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const bare = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php\/[^/]+/, '');
    const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return {x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height)}; };
    const root = document.querySelector('.page_catalog_category') || document.querySelector('.pkp_structure_main') || document.body; const q = (s) => root.querySelector(s); const all = (s) => [...root.querySelectorAll(s)];
    const drawn = (e) => { const s = getComputedStyle(e); const b = box(e); return {text: t(e), tag: e.tagName, drawn: !(s.clip !== 'auto' || s.clipPath !== 'none' || b.w <= 1 || b.h <= 1 || b.x + b.w < 0 || s.visibility === 'hidden'), box: b}; };
    const im = q('.about_section img'); const d = document.scrollingElement; const at = d.scrollLeft; d.scrollLeft = 99999; const right = d.scrollLeft; d.scrollLeft = -99999; const left = d.scrollLeft; d.scrollLeft = at;
    return {
        title: document.title, dir: document.documentElement.dir || getComputedStyle(document.body).direction, isCategoryPage: !!document.querySelector('.page_catalog_category'), crumbs: all('.cmp_breadcrumbs li').map((l) => ({text: t(l), href: l.querySelector('a') ? bare(l.querySelector('a').href) : null})), h1: all('h1').map(t),
        count: t(q('.article_count, .monograph_count, .preprint_count')), picture: im ? {src: bare(im.getAttribute('src')), alt: im.getAttribute('alt'), natural: `${im.naturalWidth}x${im.naturalHeight}`, drawn: box(im), column: box(im.parentElement), inLink: !!im.closest('a'), cursor: getComputedStyle(im).cursor, titleAttr: im.title} : null,
        description: t(q('.about_section .description')), descriptionBox: box(q('.about_section .description')), aboutBox: box(q('.about_section')), sub: q('nav.subcategories') ? {heading: drawn(q('nav.subcategories h2')), links: all('nav.subcategories a').map((a) => ({text: t(a), href: bare(a.href)}))} : null,
        headings: all('h2').map(drawn), items: all('.obj_article_summary, .obj_monograph_summary, .obj_preprint_summary').map((x) => ({title: t(x.querySelector('.title')), featured: x.classList.contains('is_featured'), under: (() => { const l = x.closest('.cmp_monographs_list'); return l ? t(l.querySelector('h2')) : undefined; })()})), sentence: all('p').map(t).filter((x) => /yet|encore|publi/i.test(x || '')),
        pager: q('.cmp_pagination') ? {text: t(q('.cmp_pagination')), links: all('.cmp_pagination a').map((a) => ({text: t(a), href: bare(a.href)}))} : null, scroll: {window: d.clientWidth, page: d.scrollWidth, right, left}, body: t(root).slice(0, 500),
    };
});

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const WORD = isOPS ? 'preprints' : 'catalog'; const ITEM = isOJS ? 'article/view' : isOMP ? 'catalog/book' : 'preprint/view';
    const seedFile = outFile('k3-seed.json'); const facts = {}; const parts = {};
    let S = !on('seed') && fs.existsSync(seedFile) ? JSON.parse(fs.readFileSync(seedFile)) : null;
    const {page, close} = await launch(app); const guest = await launch(app); const g = guest.page; const bad = []; g.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${bare(r.url())}`); }); g.on('pageerror', (e) => bad.push(`script ${e.message}`));
    const K = kit(page, app, RUN);
    const snapOf = async (p, name, extra = {}, opts = {}) => { let s; try { s = await screen(p); } catch (e) { s = {error: flat(e.message)}; } record(`k3-${name}`, {...s, ...extra}); await shot(p, `k3-${name}`, opts).catch(() => {}); return s; };
    K.snap = (name, extra, opts) => snapOf(page, name, extra, opts);
    const at = (c, rest, a = app) => a.url(`/index.php/${c}/${rest}`); const cat = (c, p, l = 'en', a = app) => at(c, `${c === (S && S.a) ? `${l}/` : ''}${WORD}/category/${p}`, a);
    /** A category's page opened by its address, recorded, read. */
    const visit = async (name, address, pg = g) => { const r = await pg.goto(address); await idle(pg); const x = {http: r.status(), at: bare(pg.url()), ...(await look(pg))}; await snapOf(pg, name, {look: x}); return x; };
    const short = (x) => ({http: x.http, at: x.at, h1: x.h1[0], count: x.count, items: x.items.map((i) => i.title), sentence: x.sentence, pager: x.pager, headings: x.headings.map((h) => `${h.text}${h.drawn ? '' : ' (not drawn)'}`)});
    async function sect(name, fn) {
        if (!on(name)) return; const t0 = Date.now(); const o = {}; bad.splice(0);
        try { await fn(o); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 6).join(' | ')}; console.log(`[${name} FAILED]`, parts[name].error); await K.snap(`zz-failed-${name}`).catch(() => {}); }
        o.badAnswers = bad.splice(0); o.dialogs = K.asked(); facts[name] = o; console.log(`[k3 ${RUN}] ${app.name} ${name}`, JSON.stringify(parts[name])); record('k3-facts', facts, {merge: true}); record('k3-summary', parts, {merge: true});
    }
    const manager = async (c = S.a) => { await signIn(page, `${c}m`); };

    await sect('seed', async (o) => {
        const t = tag(`u16vk3${RUN}`); const who = (c, more = []) => [{username: `${c}m`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'}, {username: `${c}w`, roles: ['author'], givenName: 'Wim', familyName: 'Writer'}, ...more];
        const [a, b, c] = ['a', 'b', 'c'].map((x) => `${t}${x}`); const two = ['en', 'fr_CA'];
        await app.api.createContext({tag: a, context: {path: a, name: 'K3 A', supportedLocales: two, supportedFormLocales: two, supportedSubmissionLocales: two}, users: who(a, [{username: `${a}s`, roles: ['sectionEditor'], givenName: 'Sena', familyName: 'Section'}, {username: `${a}r`, roles: ['reader'], givenName: 'Rik', familyName: 'Reader'}, ...(isOPS ? [] : [{username: `${a}e`, roles: ['editor'], givenName: 'Edna', familyName: 'Editor'}, {username: `${a}f`, roles: ['funding'], givenName: 'Fia', familyName: 'Funding'}, {username: `${a}x`, roles: ['externalReviewer'], givenName: 'Xena', familyName: 'Reviewer'}])]), ...(isOMP ? {series: [{path: 'ser', title: 'Series One'}]} : {}),
            categories: [{path: 'sci', title: {en: 'Science', fr_CA: 'Sciences FR'}, children: [{path: 'phys', title: {en: 'Physics', fr_CA: 'Physique FR'}}, {path: 'chem', title: 'Chemistry'}]}, {path: 'one', title: 'One Item'}, {path: 'empty', title: 'Empty'}, {path: 'ordered', title: 'Ordered'}, {path: 'big', title: 'Big Picture', description: {en: 'Words about the big picture. '.repeat(12), fr_CA: 'Des mots en français.'}}, {path: 'small', title: 'Small Picture'}, {path: 'wide', title: 'Wide Picture'}, {path: 'tall', title: 'Tall Picture'}, {path: 'words', title: 'Words Only', description: 'Words with no picture.'}, {path: 'again', title: 'Again'}, {path: 'gone', title: 'Gone'}, ...(isOMP ? [{path: 'feat', title: 'Featuring'}] : [])]});
        await app.api.createContext({tag: b, context: {path: b, name: 'K3 B'}, users: who(b), itemsPerPage: 1, categories: [{path: 'paged', title: 'Paged', children: [{path: 'sub', title: 'Sub Paged'}]}, {path: 'solo', title: 'Solo'}, {path: 'none', title: 'None'}, {path: 'same', title: 'Same Day'}]});
        await app.api.createContext({tag: c, context: {path: c, name: 'K3 C'}, users: who(c), sidebar: ['browseblockplugin'], plugins: {browseblockplugin: {enabled: true}}, ...(isOMP ? {series: [{path: 'ser', title: 'Series One'}]} : {}), categories: [{path: 'plain', title: 'Plain', children: [{path: 'under', title: 'Under'}]}, {path: 'pic', title: 'Pictured Later'}]});
        const item = async (ctx, key, extra) => (await app.api.createSubmission({tag: `${ctx}${key}`, context: ctx, submitter: `${ctx}w`, published: true, ...extra})).submissionId; const id = {};
        for (const n of [1, 2, 3]) id[`p${n}`] = await item(a, `p${n}`, {title: `Physics Item ${n}`, categories: ['phys'], datePublished: `2026-01-0${n}`});
        id.one = await item(a, 'one', {title: 'Lonely Item', categories: ['one', 'sci']}); id.draft = await item(a, 'un', {title: 'Unpublished Item', categories: ['one'], published: false});
        const O = {alpha: ['Alpha', 'Zebre', '2026-01-03', '10'], beta: ['Beta', 'Abeille', '2026-01-02', '2'], gamma: ['Gamma', 'Mouton', '2026-01-01', '1']}; for (const [k, [en, fr, d, pos]] of Object.entries(O)) id[k] = await item(a, k, {title: {en, fr_CA: fr}, categories: ['ordered'], datePublished: d, ...(isOMP ? {series: 'ser', seriesPosition: pos} : {})});
        id.delta = await item(a, 'delta', {title: 'Delta', categories: ['ordered'], datePublished: '2025-12-31'});
        if (isOMP) { const cats = {categories: ['feat'], series: 'ser'}; id.f1 = await item(a, 'f1', {title: 'Fa Plain', ...cats}); id.f2 = await item(a, 'f2', {title: 'Fb Catalog Featured', ...cats, featured: [{in: 'catalog'}]}); id.f3 = await item(a, 'f3', {title: 'Fc Series Featured', ...cats, featured: [{in: 'series', path: 'ser'}], newRelease: [{in: 'series', path: 'ser'}]}); id.f4 = await item(a, 'f4', {title: 'Fd Category Featured', ...cats, featured: [{in: 'category', path: 'feat', position: 1}]}); id.f5 = await item(a, 'f5', {title: 'Fe New Release', ...cats, newRelease: [{in: 'category', path: 'feat'}, {in: 'catalog'}]}); id.f6 = await item(a, 'f6', {title: 'Ff Category Featured Too', ...cats, featured: [{in: 'category', path: 'feat', position: 2}]}); }
        for (const n of [1, 2, 3]) id[`q${n}`] = await item(b, `q${n}`, {title: `Paged Item ${n}`, categories: ['paged', 'sub'], datePublished: `2026-01-0${n}`}); id.solo = await item(b, 'solo', {title: 'Solo Item', categories: ['solo']});
        for (const n of [1, 2, 3, 4, 5, 6]) id[`d${n}`] = await item(b, `d${n}`, {title: `Day Item ${n}`, categories: ['same'], datePublished: '2026-02-02'}); id.plain = await item(c, 'pl', {title: 'Plain Item', categories: ['plain', 'under'], ...(isOMP ? {newRelease: [{in: 'catalog'}]} : {})});
        S = {t, a, b, c, id}; fs.writeFileSync(seedFile, JSON.stringify(S)); o.seed = S; note(`K3 [${app.name}] ${RUN}: scratch contexts ${a} (English and French), ${b} ("Items per page" 1), ${c} ("Browse", no picture)`);
    });

    await sect('parts', async (o) => {
        for (const p of ['sci', 'phys', 'chem', 'one', 'empty', 'words']) o[p] = await visit(`pa-${p}`, cat(S.a, p));
        await loc(g, 'category page: count', g.locator('.article_count, .monograph_count, .preprint_count')); await loc(g, 'category page: breadcrumb', g.locator('.cmp_breadcrumbs')); await loc(g, 'category page: list heading', g.locator('h2.title'));
        o.aria = {one: await g.goto(cat(S.a, 'one')).then(() => g.locator('.page_catalog_category').ariaSnapshot()), sci: await g.goto(cat(S.a, 'sci')).then(() => g.locator('.page_catalog_category').ariaSnapshot())};
        o.french = {}; for (const p of ['sci', 'phys', 'empty', 'one']) o.french[p] = short(await visit(`pa-fr-${p}`, cat(S.a, p, 'fr_CA')));
        await g.setViewportSize({width: 390, height: 844}); o.phone = {}; for (const p of ['sci', 'one', 'empty', 'words']) { const x = await visit(`pa-phone-${p}`, cat(S.a, p)); o.phone[p] = {headings: x.headings, scroll: x.scroll, sub: x.sub}; } await g.setViewportSize({width: 1280, height: 900});
        // every link of the page pressed
        o.pressed = {}; const press = async (name, from, l) => { await g.goto(cat(S.a, from)); await idle(g); const a = l(); const n = await a.count(); if (!n) { o.pressed[name] = 'no such link'; return; } const w = g.waitForResponse((r) => r.request().isNavigationRequest(), {timeout: T}).catch(() => null); await a.first().click(); const r = await w; await idle(g); o.pressed[name] = {http: r && r.status(), at: bare(g.url()), h1: flat(await g.locator('h1').first().innerText().catch(() => null))}; };
        const crumbs = (n) => g.locator('.cmp_breadcrumbs').getByRole('link', {name: n, exact: true}); await press('Home from Physics', 'phys', () => crumbs('Home')); await press('Science from Physics', 'phys', () => crumbs('Science')); await press('Physics in Subcategories', 'sci', () => g.locator('nav.subcategories').getByRole('link', {name: 'Physics', exact: true})); await press('item title', 'one', () => g.getByRole('link', {name: 'Lonely Item', exact: true}));
        o.ownNameIsLink = {top: await (async () => { await g.goto(cat(S.a, 'sci')); return crumbs('Science').count(); })(), sub: await (async () => { await g.goto(cat(S.a, 'phys')); return crumbs('Physics').count(); })()};
        // the same page for each role
        o.roles = {}; const wantOne = o.one.body; const wantSci = o.sci.body; for (const u of ['m', ...(isOPS ? [] : ['e', 'f', 'x']), 's', 'w', 'r', 'admin']) { await signIn(page, u === 'admin' ? 'admin' : `${S.a}${u}`); const x = await visit(`pa-role-${u}-one`, cat(S.a, 'one'), page); const y = await visit(`pa-role-${u}-sci`, cat(S.a, 'sci'), page); o.roles[u] = {sameOne: x.body === wantOne, sameSci: y.body === wantSci, ...(x.body === wantOne ? {} : {body: x.body})}; }
    });

    // Settings › Website › "Setup" › "Lists" and "Appearance" › "Advanced"
    const side = async (c, top, id) => { await page.goto('about:blank'); await page.goto(at(c, 'management/settings/website')); await idle(page); await page.locator(`#${top}-button`).first().click(); await idle(page); await page.locator(`#${id}-button`).first().click(); await idle(page); await sleep(500); return page.locator(`[role="tabpanel"]#${id}`).first(); };
    const save = async (pn) => { const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+$/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await pn.locator('form').first().getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w; await idle(page); return r ? r.status() : 'nothing sent'; };
    const lists = async (c, per, links) => { const pn = await side(c, 'setup', 'lists'); const f = (n) => pn.locator(`input[name="${n}"]`); const was = [await f('itemsPerPage').inputValue(), await f('numPageLinks').inputValue()]; if (per) await f('itemsPerPage').fill(String(per)); if (links) await f('numPageLinks').fill(String(links)); const s = await save(pn); return {was, save: s}; };

    await sect('paging', async (o) => {
        const pages = async (label, c, p, n) => { const y = {}; for (let i = 1; i <= n; i++) y[i] = short(await visit(`pg-${label}-${p}-${i}`, cat(c, i === 1 ? p : `${p}/${i}`))); return y; };
        await manager(S.a); const pn = await side(S.a, 'setup', 'lists'); await K.snap('pg-lists-default'); o.defaults = {perPage: await pn.locator('input[name="itemsPerPage"]').inputValue(), links: await pn.locator('input[name="numPageLinks"]').inputValue(), labels: (await pn.locator('label').allInnerTexts()).map((x) => flat(x))};
        o.at25 = {phys: short(await visit('pg-25-phys', cat(S.a, 'phys')))}; o.at1 = {paged: await pages('1', S.b, 'paged', 3), sub: await pages('1', S.b, 'sub', 3), solo: await pages('1', S.b, 'solo', 1), none: await pages('1', S.b, 'none', 1)};
        o.walked = []; await g.goto(cat(S.b, 'paged')); for (const l of ['Next', 'Next', 'Previous', 'Previous']) { await idle(g); const w = g.waitForResponse((r) => r.request().isNavigationRequest(), {timeout: T}).catch(() => null); await g.locator('.cmp_pagination a').filter({hasText: l}).click(); await w; await g.waitForLoadState(); await idle(g); const x = await look(g); o.walked.push({pressed: l, at: bare(g.url()), items: x.items.map((i) => i.title), pager: x.pager && x.pager.text}); }
        await manager(S.b); o.saveLinks2 = await lists(S.b, null, 2); o.links2 = await pages('links2', S.b, 'paged', 3); o.save2 = await lists(S.b, 2, null); o.at2 = await pages('2', S.b, 'paged', 2); o.save3 = await lists(S.b, 3, null); o.at3 = await pages('3', S.b, 'paged', 1);
        // the tab left with a change unsaved
        const q = await side(S.b, 'setup', 'lists'); await q.locator('input[name="itemsPerPage"]').fill('7'); await page.locator('#appearance-button').first().click(); await idle(page); await page.locator('#setup-button').first().click(); await sleep(600); o.left = {afterOtherTab: await q.locator('input[name="itemsPerPage"]').inputValue(), asked: K.asked()}; await page.goto(at(S.b, 'management/settings/context')); await idle(page); o.left.askedLeaving = K.asked(); o.left.stored = await (await side(S.b, 'setup', 'lists')).locator('input[name="itemsPerPage"]').inputValue(); o.save1 = await lists(S.b, 1, 10);
    });

    await sect('past', async (o) => {
        for (const [c, p, ns] of [['b', 'solo', ['2', '9', '1', '0', '-1', 'abc']], ['b', 'paged', ['2', '3', '4', '9', '0', '-1', 'abc']], ['b', 'none', ['2']], ['a', 'one', ['2']], ['a', 'phys', ['2']], ['a', 'nowhere', ['', '2']]]) for (const n of ns) { const x = await visit(`ps-${c}-${p}-${n || 'plain'}`, cat(S[c], n ? `${p}/${n}` : p)); o[`${c} ${p}/${n}`] = {...short(x), links: x.isCategoryPage ? undefined : x.body}; }
    });

    await sect('order', async (o) => {
        await manager(S.a); await K.tab(S.a); await K.add(); let s = await K.state(); await K.snap('or-add', {state: s}); o.add = s.order; await K.fill({name: `Fresh ${RUN}`, path: `fresh${RUN}`}); o.addOk = await K.ok('or-add-ok'); await K.edit(`Fresh ${RUN}`); o.reopened = (await K.state()).order; await K.cancel();
        o.choices = {}; for (const label of o.add.options) { await K.tab(S.a); await K.edit('Ordered'); const was = (await K.state()).order.chosen; await K.fill({order: label}); const ok = await K.ok(`or-${label.replace(/\W+/g, '-')}`); const en = await visit(`or-page-${label.replace(/\W+/g, '-')}`, cat(S.a, 'ordered')); const fr = await visit(`or-page-fr-${label.replace(/\W+/g, '-')}`, cat(S.a, 'ordered', 'fr_CA')); await K.tab(S.a); await K.edit('Ordered'); const kept = (await K.state()).order.chosen; await K.cancel(); o.choices[label] = {was, closed: ok.closed, kept, en: en.items.map((i) => i.title), fr: fr.items.map((i) => i.title)}; }
        // one date for all, a page each
        await manager(S.b); o.sameDay = {}; for (const label of ['Title (A-Z)', 'Publication date (newest first)', 'Publication date (oldest first)']) { await K.tab(S.b); await K.edit('Same Day'); await K.fill({order: label}); await K.ok(`or-same-${label.replace(/\W+/g, '-')}`); const rounds = []; for (let r = 0; r < 2; r++) { const seen = []; for (let i = 1; i <= 6; i++) { await g.goto(cat(S.b, i === 1 ? 'same' : `same/${i}`)); await idle(g); const x = await look(g); seen.push(x.items.map((y) => y.title.replace('Day Item ', '')).join('+')); if (!r) await snapOf(g, `or-same-page-${label.replace(/\W+/g, '-')}-${i}`, {look: x}); } rounds.push(seen); } o.sameDay[label] = rounds; }
        o.sameDayPer2 = {save: await lists(S.b, 2, null)}; await K.tab(S.b); await K.edit('Same Day'); await K.fill({order: 'Publication date (newest first)'}); await K.ok('or-same-per2'); o.sameDayPer2.pages = []; for (let i = 1; i <= 3; i++) o.sameDayPer2.pages.push((await visit(`or-same-per2-${i}`, cat(S.b, i === 1 ? 'same' : `same/${i}`))).items.map((x) => x.title)); await lists(S.b, 1, null);
    });

    if (isOMP) await sect('featured', async (o) => {
        o.category = await visit('fe-category', cat(S.a, 'feat')); o.series = await visit('fe-series', at(S.a, 'en/catalog/series/ser')); o.catalog = await visit('fe-catalog', at(S.a, 'en/catalog')); o.home = await visit('fe-home', at(S.a, 'en/index')); o.browseNew = await visit('fe-newreleases', at(S.a, 'en/catalog/newReleases'));
        await manager(S.a); await K.tab(S.a); await K.edit('Featuring'); await K.fill({order: 'Title (Z-A)'}); await K.ok('fe-za'); o.za = (await visit('fe-category-za', cat(S.a, 'feat'))).items; await K.tab(S.a); await K.edit('Featuring'); await K.fill({order: 'Title (A-Z)'}); await K.ok('fe-az');
        o.paged = {save: await lists(S.a, 2, null)}; for (const i of [1, 2, 3]) o.paged[i] = (await visit(`fe-category-p${i}`, cat(S.a, i === 1 ? 'feat' : `feat/${i}`))).items; o.paged.back = await lists(S.a, 25, null);
    });

    const idOf = async (c, p) => { await manager(c); await K.tab(c); return page.evaluate((n) => { const r = [...document.querySelectorAll('#categoriesContainer tr.gridRow')].find((x) => x.querySelector('.gridCellContainer').innerText.trim() === n); return r && Number(r.id.replace(/^.*-(\d+)$/, '$1')); }, p); };
    /** An address typed, and what stands in the window 20 seconds later. */
    const typed = async (name, address) => {
        const L = await launch(app); const p = L.page; const log = serverLog(app); const from = log.mark(); const t0 = Date.now(); const o = {address: bare(address)}; let done = null; p.on('requestfinished', () => { done = done || `finished after ${Date.now() - t0} ms`; }); const cdp = await p.context().newCDPSession(p); await cdp.send('Page.enable'); cdp.on('Page.frameStoppedLoading', () => { o.browserStopped = `after ${Date.now() - t0} ms`; }); p.on('requestfailed', (r) => { done = done || `failed after ${Date.now() - t0} ms: ${r.failure() && r.failure().errorText}`; });
        try { const r = await p.goto(address, {waitUntil: 'commit', timeout: 20_000}).catch((e) => ({err: flat(e.message, 160)})); o.answer = r && r.err ? r.err : r ? {http: r.status(), type: r.headers()['content-type'], length: r.headers()['content-length']} : null; const loaded = await p.waitForLoadState('load', {timeout: Math.max(1000, 20_000 - (Date.now() - t0))}).then(() => true).catch(() => false); o.seconds = Math.round((Date.now() - t0) / 1000); o.finishedLoading = loaded; o.request = done || 'still open'; o.at = bare(p.url()); o.shown = await Promise.race([p.evaluate(() => ({state: document.readyState, text: document.body ? document.body.innerText.trim().slice(0, 200) : null, pictures: document.images.length, natural: document.images[0] ? `${document.images[0].naturalWidth}x${document.images[0].naturalHeight}` : null})), sleep(4000).then(() => 'the window did not answer')]).catch((e) => flat(e.message, 100)); record(`k3-${name}`, o); await p.screenshot({path: outFile(`k3-${name}.png`), timeout: 5000}).catch(() => { o.shot = 'none taken'; }); } finally { o.log = log.requests(from).filter((r) => r.path.includes(o.address)).map((r) => ({status: r.status, lines: r.lines.map((l) => l.replace(/^\[[^\]]*\] /, '').replace(/\/home\/\S*\/checkouts\/[^/]+\/[^/]+\//, ''))})); record(`k3-${name}`, o); await L.close(); }
        return o;
    };
    const small = (c, id) => at(c, `${WORD}/thumbnail?type=category&id=${id}`); const full = (c, id) => at(c, `${WORD}/fullSize?type=category&id=${id}`);

    await sect('nopic', async (o) => {
        const id = {plain: await idOf(S.c, 'Plain'), pic: await idOf(S.c, 'Pictured Later')}; o.id = id; o.before = {small: await typed('np-before-small', small(S.c, id.plain)), full: await typed('np-before-full', full(S.c, id.plain)), unknown: await typed('np-unknown', small(S.c, 999999))};
        await manager(S.c); await K.tab(S.c); await K.edit('Pictured Later'); o.up = await K.upload(png(400, 400, [200, 60, 60])); o.ok = (await K.ok('np-given')).closed;
        o.after = {small: await typed('np-after-small', small(S.c, id.plain)), full: await typed('np-after-full', full(S.c, id.plain)), control: await typed('np-after-control', small(S.c, id.pic)), controlFull: await typed('np-after-control-full', full(S.c, id.pic))};
    });

    await sect('headed', async (o) => {
        const id = JSON.parse(fs.readFileSync(outFile('k3-facts.json'))).nopic.id;
        for (const [n, engine] of Object.entries({chromium: playwright.chromium, firefox: playwright.firefox})) {
            const x = o[n] = {}; const b = await engine.launch({headless: false}); try {
                const p = await (await b.newContext({viewport: null})).newPage(); await p.goto(cat(S.c, 'plain')); await sleep(2500); windowShot(outFile(`k3-headed-${n}-before.png`)); await p.goto(small(S.c, id.plain), {waitUntil: 'commit', timeout: 20_000}).catch((e) => { x.goto = flat(e.message, 160); });
                await sleep(3000); windowShot(outFile(`k3-headed-${n}-3s.png`)); await sleep(17_000); windowShot(outFile(`k3-headed-${n}-20s.png`)); x.at = bare(p.url());
            } catch (e) { x.error = flat(e.message, 300); } finally { await b.close(); }
        }
    });

    await sect('pics', async (o) => {
        await manager(S.a); const give = async (name, pic, more) => { await K.tab(S.a); await K.edit(name); const up = await K.upload(pic); if (more) await K.fill(more); const ok = await K.ok(`pi-given-${name.replace(/\W+/g, '')}-${pic.name}`); return {sent: up.sent, closed: ok.closed}; };
        o.given = {big: await give('Big Picture', png(400, 400, [200, 60, 60])), small: await give('Small Picture', png(40, 40, [60, 160, 60])), wide: await give('Wide Picture', png(400, 200, [60, 60, 200])), tall: await give('Tall Picture', png(200, 400, [160, 160, 40])), again: await give('Again', png(400, 400, [200, 60, 60])), gone: await give('Gone', png(400, 400, [200, 60, 60]))};
        const pic = (x) => ({picture: x.picture, description: x.description && x.description.slice(0, 60), descriptionBox: x.descriptionBox, aboutBox: x.aboutBox, body: x.body.slice(0, 120)});
        o.page = {}; for (const p of ['big', 'small', 'wide', 'tall', 'words', 'empty']) o.page[p] = pic(await visit(`pi-${p}`, cat(S.a, p))); o.french = pic(await visit('pi-fr-big', cat(S.a, 'big', 'fr_CA'))); await g.setViewportSize({width: 390, height: 844}); o.phone = pic(await visit('pi-phone-big', cat(S.a, 'big'))); await g.setViewportSize({width: 1280, height: 900});
        await g.goto(cat(S.a, 'big')); await idle(g); o.heard = await g.locator('.about_section').ariaSnapshot(); const before = g.url(); const box = await g.locator('.about_section img').boundingBox(); await g.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await sleep(1500); o.pressed = {moved: g.url() !== before, tabs: g.context().pages().length}; o.fullLinks = await g.evaluate(() => [...document.querySelectorAll('a[href*="fullSize"], a[href*="thumbnail"]')].length); const href = await g.locator('.about_section .cover').getAttribute('href'); o.fullAddress = await typed('pi-full', href); o.smallAddress = await typed('pi-small', await g.locator('.about_section img').getAttribute('src'));
        await K.tab(S.a); await K.edit('Big Picture'); const w = await K.state(); await K.snap('pi-window', {state: w}); o.window = {preview: w.preview, links: w.previewLinks, labels: await K.form().evaluate((f) => [...f.querySelectorAll('label, legend, h3, .label')].map((e) => e.innerText.trim()).filter(Boolean))}; await K.cancel();
        // replaced (another shape, to tell the two apart), then saved with no new picture; the same visitor and a new one
        const seen = async (label, p) => { const same = await visit(`pi-${label}`, cat(S.a, p)); const L = await launch(app); try { const fresh = await visit(`pi-${label}-fresh`, cat(S.a, p), L.page); return {same: same.picture && same.picture.natural, fresh: fresh.picture && fresh.picture.natural, stillPictured: !!fresh.picture}; } finally { await L.close(); } };
        o.again = {first: await seen('again-1', 'again')}; o.again.replacedSave = await give('Again', png(400, 200, [60, 60, 200])); o.again.replaced = await seen('again-2', 'again'); await K.tab(S.a); await K.edit('Again'); await K.fill({desc: 'A few words.'}); o.again.savedAgain = (await K.ok('pi-again-saved')).closed; o.again.kept = await seen('again-3', 'again');
        // "Delete" under "Current Image"
        const q = () => page.locator('[role="dialog"]:visible').last(); const ask = async (n) => { await K.form().locator('#coverImagePreview').getByRole('link', {name: 'Delete', exact: true}).click(); await sleep(1200); const d = q(); const x = {heading: flat(await d.locator('h1, h2').first().innerText().catch(() => null)), text: flat(await d.innerText()), buttons: (await d.getByRole('button').allInnerTexts()).map((y) => flat(y))}; await K.snap(n); return x; };
        const goneId = await idOf(S.a, 'Gone'); o.gone = {first: await seen('gone-1', 'gone')}; await manager(S.a); await K.tab(S.a); await K.edit('Gone'); o.gone.current = flat(await K.form().locator('#coverImagePreview').innerText()); o.gone.asked = await ask('pi-delete-asked'); await q().getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(900); o.gone.afterNo = {preview: (await K.state()).preview, page: await seen('gone-2', 'gone')};
        await ask('pi-delete-asked-2'); await q().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1800); await K.snap('pi-deleted-window'); o.gone.afterYes = {window: await K.open(), preview: (await K.state()).preview, page: await seen('gone-3', 'gone')}; o.gone.cancel = await K.cancel(); o.gone.afterCancel = await seen('gone-4', 'gone'); await K.tab(S.a); await K.edit('Gone'); o.gone.reopened = (await K.state()).preview; await K.cancel(); o.gone.address = {small: await typed('pi-gone-small', small(S.a, goneId)), full: await typed('pi-gone-full', full(S.a, goneId))};
        if (isOMP) {
            const f = async (w2, h2) => { const pn = await side(S.a, 'appearance', 'advanced'); const i = (n) => pn.locator(`input[name="${n}"]`); const was = [await i('coverThumbnailsMaxWidth').inputValue(), await i('coverThumbnailsMaxHeight').inputValue()]; await K.snap(`pi-sizes-${w2}`); await i('coverThumbnailsMaxWidth').fill(String(w2)); await i('coverThumbnailsMaxHeight').fill(String(h2)); const labels = (await pn.locator('label').allInnerTexts()).map((x) => flat(x)); return {was, labels, save: await save(pn)}; };
            o.sizes = {before: await seen('size-1', 'big'), set: await f(50, 40), afterSetting: await seen('size-2', 'big')}; await K.tab(S.a); await K.edit('Big Picture'); await K.fill({path: 'big'}); o.sizes.savedAgain = (await K.ok('pi-size-saved')).closed; o.sizes.afterSavedAgain = await seen('size-3', 'big'); o.sizes.given = await give('Big Picture', png(400, 400, [30, 120, 160])); o.sizes.afterNew = await seen('size-4', 'big'); o.sizes.other = await seen('size-5', 'tall'); o.sizes.back = await f(106, 100);
        }
    });

    await sect('cross', async (o) => {
        const links = async (name, address) => { const x = await visit(name, address); const l = await g.evaluate(() => { const b = (u) => u.replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php\/[^/]+/, ''); return [...document.querySelectorAll('a[href*="/category/"], a[href*="newReleases"], a[href*="/series/"]')].map((a) => ({text: a.innerText.replace(/\s+/g, ' ').trim(), href: b(a.href), in: (a.closest('.block_browse, .item.categories, .categories, nav, section, .homepage_about, .pkp_block') || {className: ''}).className})); }); return {http: x.http, h1: x.h1, links: l}; };
        o.itemPage = await links('cr-item', at(S.a, `en/${ITEM}/${S.id.one}`)); o.itemSub = await links('cr-item-sub', at(S.a, `en/${ITEM}/${S.id.p1}`)); o.home = await links('cr-home', at(S.a, 'en/index')); if (isOPS) o.archives = await links('cr-archives', at(S.a, 'en/preprints')); o.browse = await links('cr-browse', at(S.c, 'index')); o.categoryWithBrowse = await links('cr-browse-category', cat(S.c, 'plain'));
        o.tab = {}; for (const u of ['m', ...(isOPS ? [] : ['e', 'f', 'x']), 's', 'w', 'r', 'admin']) { await signIn(page, u === 'admin' ? 'admin' : `${S.a}${u}`); const r = await page.goto(at(S.a, 'en/management/settings/context')); await idle(page); await K.snap(`cr-tab-${u}`); o.tab[u] = {http: r.status(), at: bare(page.url()), categoriesTab: await page.locator('#categories-button').count(), says: flat(await page.locator('body').innerText(), 0) || undefined, h1: flat(await page.locator('h1').first().innerText().catch(() => null))}; }
    });

    await sect('rtl', async (o) => {
        const own = await ownServer(app); const A = own.app; const b = await launch(A); const v = await launch(A); const p = b.page; const settle = async (ms = 700) => { await idle(p); await p.waitForTimeout(ms); await idle(p); }; const L = ['ar', 'he', 'fa'];
        const grid = async (address) => { await p.goto('about:blank'); await p.goto(A.url(address)); await settle(); await p.locator('#setup-button').first().click().catch(() => {}); await settle(300); await p.locator('#languages-button').locator('visible=true').first().click().catch(() => {}); await p.locator('#languageGridContainer tr.gridRow').first().waitFor({timeout: 30_000}); await settle(500); };
        try {
            await signIn(p, 'admin'); await grid('/index.php/index/en/admin/settings'); await p.locator('#languageGridContainer a').filter({hasText: 'Install Locale'}).first().click(); const f = p.locator('form#installLanguageForm'); await f.waitFor(); await settle(); for (const l of L) { const x = f.locator(`input[type=checkbox][value="${l}"]`); if (await x.count()) await x.check(); }
            const done = p.waitForResponse((r) => /install-locale|InstallLocale/.test(r.url()) && r.request().method() === 'POST', {timeout: 400_000}); await f.getByRole('button', {name: 'Save', exact: true}).click(); o.install = (await done).status(); await settle(1500);
            await signIn(p, `${S.a}m`, {contextPath: S.a}); await grid(`/index.php/${S.a}/en/management/settings/website`); o.ticked = {}; for (const l of L) { const x = () => p.locator(`#languageGridContainer input[id^="select-cell-${l}-uiLocale"]`).first(); await x().click(); await settle(1500); o.ticked[l] = await x().isChecked(); }
            for (const l of ['en', ...L]) for (const w of [1280, 768, 767, 390]) { await v.page.setViewportSize({width: w, height: 900}); const y = o[`${l} ${w}`] = {}; for (const n of ['one', 'empty', 'sci', 'big']) { const x = await visit(`rt-${l}-${w}-${n}`, cat(S.a, n, l, A), v.page); y[n] = {dir: x.dir, scroll: x.scroll, headings: x.headings.map((h) => ({text: h.text, drawn: h.drawn, x: h.box.x}))}; } const s = await visit(`rt-${l}-${w}-home`, at(S.a, `${l}/index`, A), v.page); y.home = {dir: s.dir, scroll: s.scroll}; }
        } finally { await b.close(); await v.close(); own.close(); }
    });
    await close(); await guest.close();
});
