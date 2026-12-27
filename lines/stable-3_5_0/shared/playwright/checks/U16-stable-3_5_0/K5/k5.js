// U16 on stable-3_5_0, claim check chunk K5: the "Browse" block, "Editorial Assignments", who may do what
// (spec lines/stable-3_5_0/docs/specs/U16-categories.md: Actors 31-46 but 42, 43; Fields 103, 145-150; Rules 14, 15, 18 (314-329,
// 363-383); Side effects 392-394; Settings 409-410, 424-441; Cross-feature 466-468; register A10, A14, OMP3, OMP4, OPS1, retired A13,
// A20, OMP2, OMP5; notes b, h, k, td3, td12, td13, td21).
//
// Scratch contexts per app and run (tag u16vk5<run>…). PART= one or more of (comma separated, default all, this order; `seed` writes
// outFile('k5-seed.json'), which the others read, so a part alone needs a seed of the same PROBE_RUN; `fresh`, `omp` and `assign`
// change their contexts for good, so a second run of one of them needs a new seed):
//   seed      `a` every role; `z` roles whose stages were changed; `zm` the manager role saved (seen as admin); `e` nothing but a manager;
//             `t` the tree; `m` thirty categories; `b` every block placed, two languages; `r` visitors must sign in; OMP `p0` no
//             category, no series, `p1` a category, `p3` only inactive series; `s` `n` `f` `k` for the arrivals
//   access    every role on Settings › Journal, › Website and a category's page; those let in add, open and save a category; `r`
//   lone      `r`: the Site Administrator whose manager role there has ended (SQL): the tab, a category added
//   window    "Editorial Assignments": the boxes in `a`, `z`, `zm`, `e`; a tick saved, unticked, left unsaved; a ticked user disabled
//   fresh     `e`: the Plugins row, "Sidebar" before and after a reload, left unsaved, placed; the block with no category
//   tree      `t`: order, indent, links, the mark, signed in, after "Order" on screen; `m`; `b`: the titles as a screen reader has them
//   omp       OMP: the block's "Settings", each box, "Close" and "Cancel"; nothing left to list; a category page after catalog and saves
//   menu      the navigation item type "Category"
//   assign    Rule 18: submissions through the wizard: "Participants", "Assigned to me", every mailbox; a category added later; ticks
//             changed later; nobody, only a Funding coordinator, only an editor, and what the manager is told; OPS: a moderator row as an upgraded server has it (SQL)
// Run (each app twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U16-stable-3_5_0 PROBE_AGENT=ccK5 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U16-stable-3_5_0/K5/k5.js
// Facts: k5-facts-<run>-<app>.json; screens k5-<label>-<run>-<app>.json / .png (the category window's own as k2-<label>…); parts that
// died: k5-summary. Helpers read: ../K2/lib.js (the category window), ../K1/lib.js ("Order"), ../../U21-stable-3_5_0/K4/lib.js (the
// wizard), ../../U08-stable-3_5_0/K1/lib.js (the menu item window). Records; asserts nothing.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql, axExposure} = require('../../../probe');
const {kit: windowKit, sleep, flat} = require('../K2/lib.js');
const tabKit = require('../K1/lib.js').kit;
const wizardKit = require('../../U21-stable-3_5_0/K4/lib.js').kit;

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'access', 'lone', 'window', 'fresh', 'tree', 'omp', 'menu', 'assign'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const T = 25_000;
const ROOT = path.resolve(__dirname, '../../../../../../..');
const rootPage = (n) => require(path.join(ROOT, 'shared/playwright/pages', n));
const linePage = (n) => require(path.join(ROOT, 'lines/stable-3_5_0/shared/playwright/pages', n));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const bare = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php\/[^/]+/, '');
const TREE = [{path: 'zoo', title: 'Zoology'}, {path: 'sci', title: 'Science', children: [{path: 'phys', title: 'Physics'}, {path: 'astro', title: 'Astronomy'}]}, {path: 'arts', title: 'Arts'}];

/** The "Browse" block and what else on the page carries the "current" look. */
const BLOCK = () => {
    const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null); const own = (e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).filter(Boolean).join(' ');
    const look = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return `x=${Math.round(r.x)} color=${s.color} left bar=${s.borderLeftWidth} ${s.borderLeftStyle} ${s.borderLeftColor} padding=${s.paddingLeft} cursor=${s.cursor}`; };
    const b = document.querySelector('.block_browse'); const side = document.querySelector('.pkp_structure_sidebar');
    return {h1: t(document.querySelector('h1')), blocks: side ? [...side.querySelectorAll('.pkp_block')].map((x) => { const h = x.querySelector('.title'); return `${x.className.replace('pkp_block ', '')}: ${h ? `<${h.tagName.toLowerCase()}> ${t(h)}` : 'no title'}`; }) : [],
        browse: b ? {text: t(b), drawn: b.offsetParent !== null, height: Math.round(b.getBoundingClientRect().height), title: `<${b.querySelector('.title').tagName.toLowerCase()}> ${t(b.querySelector('.title'))}`, titleLook: (() => { const s = getComputedStyle(b.querySelector('.title')); return `${s.fontSize} ${s.fontWeight} ${s.display}`; })(), lines: [...b.querySelectorAll('li.has_submenu')].map((l) => `${own(l)} (${l.querySelectorAll('li').length})`),
            links: [...b.querySelectorAll('li a')].map((a) => `${a.closest('li').classList.contains('is_sub') ? '— ' : ''}${t(a)} → ${a.getAttribute('href').replace(/^https?:\/\/[^/]+\/index\.php\/[^/]+/, '')}${a.closest('li').classList.contains('current') ? ' CURRENT' : ''}`), looks: [...b.querySelectorAll('li a')].map((a) => `${t(a)}: ${look(a)}`)} : null,
        crumbs: [...document.querySelectorAll('.cmp_breadcrumbs li')].map((l) => `${t(l)}${l.classList.contains('current') ? ` [current] ${look(l)}` : ''}`)};
};

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n); const W = wizardKit(app); const STEP = W.ED;
    const WORD = isOPS ? 'preprints' : 'catalog'; const ENTRY = isOJS ? 'Issue' : isOMP ? 'Catalog Entry' : 'Preprint entry';
    const ED = isOMP ? 'Press editor' : 'Journal editor'; const SE = isOJS ? 'Section editor' : isOMP ? 'Series editor' : 'Moderator'; const FC = 'Funding coordinator';
    const facts = {}, parts = {}; const seedFile = outFile('k5-seed.json'); let S = !on('seed') && fs.existsSync(seedFile) ? JSON.parse(fs.readFileSync(seedFile)) : {path: {}, id: {}, failed: {}};
    const {page, close} = await launch(app); const guest = await launch(app); const g = guest.page; const K = windowKit(page, app, RUN);
    const bad = []; for (const p of [page, g]) { p.on('response', (r) => { if (r.status() >= 400 && !/plugin-gallery/.test(r.url())) bad.push(`${r.status()} ${r.request().method()} ${bare(r.url())}`); }); p.on('pageerror', (e) => bad.push(`script ${e.message}`)); p.on('requestfailed', (r) => { const f = r.failure(); if (f && !/ERR_ABORTED/.test(f.errorText)) bad.push(`${f.errorText} ${bare(r.url())}`); }); }
    const at = (c, p = '') => app.url(`/index.php/${S.path[c]}/en${p}`); const name = (c, u) => (u === 'admin' ? 'admin' : `${S.path[c]}${u}`);
    const snapOf = async (p, n, extra = {}) => { let s; try { s = await screen(p); } catch (e) { s = {error: flat(e.message), text: {}, notices: []}; } record(`k5-${n}`, {...s, ...extra}); await shot(p, `k5-${n}`).catch(() => {}); return s; };
    const snap = (n, extra) => snapOf(page, n, extra);
    let who = null; const as = async (c, u) => { if (who === `${c}/${u}`) return; await signIn(page, name(c, u), {contextPath: S.path[c]}); await idle(page); who = `${c}/${u}`; };
    async function sect(n, fn) {
        if (!on(n)) return; const t0 = Date.now(), o = {}; bad.splice(0); K.asked();
        try { await fn(o); parts[n] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[n] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 9).join(' | ')}; await snap(`zz-failed-${n}`).catch(() => {}); }
        o.badAnswers = bad.splice(0); facts[n] = o; console.log(`[k5 ${RUN}] ${app.name} ${n}`, JSON.stringify(parts[n]).slice(0, 900)); record('k5-facts', facts, {merge: true}); record('k5-summary', parts, {merge: true});
    }
    /** A visitor's page: what it answers and its "Browse" block. */
    async function visit(url, n, p = g) { const r = await p.goto(url).catch((e) => ({status: () => `failed: ${flat(e.message, 120)}`})); await idle(p).catch(() => {}); const x = await p.evaluate(BLOCK); if (n) await snapOf(p, n, {look: x}); return {http: r.status(), at: bare(p.url()), ...x}; }

    // ---- people: key, given name, family name, role
    const PEOPLE = {m: ['Mona', 'Manager', 'manager'], e: ['Edna', 'Editor', 'editor'], p: ['Petra', 'Production', 'productionEditor'], s: ['Sena', "O'Neil", 'sectionEditor'], g: ['Gus', 'Guest', 'guestEditor'], f: ['Fred', 'Funding', 'funding'], c: ['Cleo', 'Copy', 'copyeditor'], l: ['Leo', 'Layout', 'layoutEditor'], b: ['Bo', 'Board', 'editorialBoardMember'], x: ['Rita', 'Reviewer', 'externalReviewer'], w: ['Ada', 'Author', 'author'], v: ['Vera', 'Reader', 'reader'], q: ['Quin', 'Subscription', 'subscriptionManager'], n: ['Nora', 'Nopermit', 'np']};
    const HAS = {ojs: 'mepsgfclbxwvqn', omp: 'mepsfclbxwvn', ops: 'msbwvn'}[app.name].split('');
    const person = (p, k, extra = {}) => ({username: `${p}${k}`, givenName: PEOPLE[k][0], familyName: PEOPLE[k][1], roles: [PEOPLE[k][2]], ...extra});
    const placed = {plugins: {browseblockplugin: {enabled: true}}, sidebar: ['browseblockplugin']};

    if (on('seed')) await sect('seed', async (o) => {
        const t = tag(`u16vk5${RUN}`); S.t = t;
        const make = async (key, body) => { const p = `${t}${key}`; try { const r = await app.api.createContext({tag: p, ...body(p), context: {path: p, name: `K5 ${key}`, contactName: 'K5 Contact', contactEmail: `${p}c@mail.test`, ...(body(p).context || {})}}); S.path[key] = r.path || p; S.id[key] = r.contextId; } catch (e) { S.failed[key] = flat(e.message, 500); console.log(`[seed ${key}]`, S.failed[key]); } };
        const np = {customRoles: [{key: 'np', level: 'manager', name: 'Desk manager', abbrev: 'DM'}]};
        const section = isOJS ? {sections: [{abbrev: 'ART', title: 'Articles', wordCount: 0}]} : isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0}]} : {series: [{path: 'alpha', title: 'Alpha series'}]};
        await make('a', (p) => ({...np, ...placed, categories: TREE, users: [...HAS.map((k) => person(p, k)), ...(isOPS ? [] : [{username: `${p}2`, givenName: 'Tove', familyName: 'Two', roles: ['editor', 'sectionEditor']}, {username: `${p}d`, givenName: 'Dora', familyName: 'Disabled', roles: ['sectionEditor'], disabled: true}])]}));
        await make('z', (p) => (isOPS ? {categories: TREE, customRoles: [{key: 'h', level: 'assistant', name: 'Helper', abbrev: 'HE', stages: ['production']}, {key: 'j', level: 'subEditor', name: 'Adviser', abbrev: 'AD', stages: ['production']}], users: [person(p, 'm'), {username: `${p}h`, givenName: 'Hal', familyName: 'Helper', roles: ['h']}, {username: `${p}j`, givenName: 'Joan', familyName: 'Adviser', roles: ['j']}]}
            : {categories: TREE, roles: {copyeditor: {stages: {submission: true}}, funding: {stages: {submission: false}}, productionEditor: {masthead: true}}, customRoles: [{key: 'h', level: 'assistant', name: 'Helper', abbrev: 'HE', stages: ['submission']}, {key: 'i', level: 'assistant', name: 'Late helper', abbrev: 'LH', stages: ['production']}, {key: 'j', level: 'subEditor', name: 'Adviser', abbrev: 'AD', stages: ['submission']}, {key: 'o', level: 'subEditor', name: 'Late adviser', abbrev: 'LA', stages: ['production']}, {key: 'y', level: 'author', name: 'Guest author', abbrev: 'GA', stages: ['submission']}],
                users: [...['m', 'p', 'f', 'c'].map((k) => person(p, k)), ...[['h', 'Hal'], ['i', 'Ivo'], ['j', 'Joan'], ['o', 'Olav'], ['y', 'Yrsa']].map(([k, n]) => ({username: `${p}${k}`, givenName: n, familyName: 'Custom', roles: [k]}))]}));
        await make('zm', (p) => ({categories: TREE, roles: {manager: {masthead: true}}, users: [person(p, 'm')]}));
        await make('e', (p) => ({users: [person(p, 'm')]}));
        await make('t', (p) => ({...placed, categories: TREE, ...section, users: [person(p, 'm'), person(p, 'v')]}));
        await make('m', (p) => ({...placed, categories: Array.from({length: 30}, (_, i) => ({path: `c${i + 1}`, title: `Topic ${String(i + 1).padStart(2, '0')}`})), users: [person(p, 'm')]}));
        const plug = {browseblockplugin: {enabled: true}, languagetoggleblockplugin: {enabled: true}, developedbyblockplugin: {enabled: true}, webfeedplugin: {enabled: true}, ...(isOPS ? {} : {informationblockplugin: {enabled: true}, makesubmissionblockplugin: {enabled: true}})};
        await make('b', (p) => ({context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, plugins: plug, sidebar: ['browseblockplugin', 'languagetoggleblockplugin', 'developedbyblockplugin', 'WebFeedBlockPlugin', ...(isOPS ? [] : ['informationblockplugin', 'makesubmissionblockplugin'])], categories: TREE, users: [person(p, 'm')]}));
        await make('r', (p) => ({...placed, categories: TREE, restrictSiteAccess: true, users: [person(p, 'm'), person(p, 'v')]}));
        if (isOMP) { await make('p0', (p) => ({sidebar: ['browseblockplugin'], users: [person(p, 'm'), person(p, 'e'), person(p, 'n')], ...np})); await make('p1', (p) => ({sidebar: ['browseblockplugin'], categories: [{path: 'arts', title: 'Arts'}], users: [person(p, 'm')]})); await make('p3', (p) => ({sidebar: ['browseblockplugin'], series: [{path: 'hist', title: 'History', isInactive: true}], users: [person(p, 'm')]})); }
        // the arrivals
        const U = (p, k, given, family, roles, extra = {}) => ({username: `${p}${k}`, givenName: given, familyName: family, roles, ...extra}); const inSection = isOJS ? {sections: ['ART']} : isOPS ? {sections: ['PRE']} : {series: ['alpha']};
        const arrive = {...section, submitWithCategories: true, ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {})}; const people = (p) => [U(p, 'm', 'Mona', 'Manager', ['manager']), U(p, 'w', 'Ada', 'Author', ['author'])];
        await make('s', (p) => ({...arrive, categories: [{path: 'arts', title: 'Arts'}, {path: 'hist', title: 'History'}, {path: 'sci', title: 'Science', children: [{path: 'phys', title: 'Physics'}]}], users: [...people(p), U(p, 'm2', 'Nils', 'Manager', ['manager']), U(p, 'sx', 'Siri', 'Section', ['sectionEditor'], inSection), U(p, 'se', 'Kari', 'Category', ['sectionEditor']), ...(isOPS ? [] : [U(p, 'sb', 'Bodil', 'Both', ['sectionEditor'], inSection), U(p, 'ed', 'Edna', 'Editor', ['editor']), U(p, 'fc', 'Fred', 'Funding', ['funding']), U(p, 'tw', 'Tove', 'Two', ['editor', 'sectionEditor']), U(p, 'pa', 'Pal', 'Parent', ['sectionEditor']), U(p, 'nw', 'Nina', 'Newcomer', ['sectionEditor']), U(p, 'dx', 'Dora', 'Disabled', ['sectionEditor']), ...(isOJS ? [U(p, 'ge', 'Gus', 'Guest', ['guestEditor'])] : [])])]}));
        await make('n', (p) => ({...arrive, categories: [{path: 'arts', title: 'Arts'}], users: [...people(p), U(p, 'se', 'Kari', 'Category', ['sectionEditor'])]}));
        if (!isOPS) { await make('f', (p) => ({...arrive, categories: [{path: 'arts', title: 'Arts'}], users: [...people(p), U(p, 'fc', 'Fred', 'Funding', ['funding'])]})); await make('k', (p) => ({...arrive, categories: [{path: 'arts', title: 'Arts'}], users: [...people(p), U(p, 'se', 'Kari', 'Category', ['sectionEditor'])]})); }
        S.subs = {}; const draft = async (k, c, extra = {}) => { const p = S.path[c]; const r = await app.api.createSubmission({tag: `${p}${k}`, context: p, submitter: `${p}w`, title: `${k} item`, submitted: false, ...(isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]}), ...extra}); S.subs[k] = {id: r.submissionId, ctx: c}; };
        for (const [k, c] of [['One', 's'], ['Two', 's'], ['Three', 's'], ['Four', 's'], ['Five', 's'], ['None', 'n'], ...(isOPS ? [] : [['Funded', 'f'], ['Alone', 'k']])]) await draft(k, c);
        o.failed = S.failed; o.seed = S; fs.writeFileSync(seedFile, JSON.stringify(S, null, 1)); note(`K5 [${app.name}] ${RUN}: scratch contexts ${t}a (every role), z, zm (stages), e (empty), t (tree), m (30), b (all blocks), r (sign-in required), s n f k (arrivals)${isOMP ? ', p0 p1 p3 (block settings)' : ''}`);
    });

    // ---- Settings › Website: "Plugins" and "Sidebar"
    const website = async (c) => { await page.goto('about:blank'); const r = await page.goto(at(c, '/management/settings/website')); await idle(page); return r.status(); };
    const tab = async (...ids) => { for (const i of ids) { const b = page.locator(`#${i}-button`).first(); await b.waitFor({timeout: T}); if ((await b.getAttribute('aria-selected')) !== 'true') await b.click(); await idle(page); await sleep(400); } };
    const row = () => page.locator('tr.gridRow[id$="-row-browseblockplugin"]').first();
    const readRow = async () => { await row().waitFor({timeout: T}); return row().evaluate((tr) => { const b = tr.querySelector('input[type=checkbox]'); const n = tr.nextElementSibling; return {text: tr.innerText.replace(/\s+/g, ' ').trim(), enabled: b ? b.checked : 'no box', arrow: !!tr.querySelector('a.show_extras, a.hide_extras'), links: n && /row_controls/.test(n.className) ? [...n.querySelectorAll('a')].map((a) => a.innerText.trim()).filter(Boolean) : []}; }); };
    const sideBoxes = () => page.locator('#appearance-setup input[name="sidebar"]').evaluateAll((e) => e.map((i) => `${i.checked ? '[x]' : '[ ]'} ${i.closest('label').innerText.replace(/\s+/g, ' ').trim()}`));
    const sideBox = () => page.locator('#appearance-setup input[name="sidebar"][value="browseblockplugin"]').first();
    const blockWindow = () => page.locator('form#browseBlockSettingsForm, form[id*="browseBlock" i]').last();
    async function openBlock(c) { await website(c); await tab('plugins'); await row().waitFor({timeout: T}); if (await row().locator('a.show_extras').count()) await row().locator('a.show_extras').click(); await sleep(500); const l = row().locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Settings', exact: true}); if (!(await l.count())) return false; await l.click(); await blockWindow().locator('input[type=checkbox]').first().waitFor({timeout: T}); await idle(page); await sleep(500); return true; }
    const blockBoxes = () => blockWindow().locator('input[type=checkbox]').evaluateAll((e) => e.map((i) => `${i.checked ? '[x]' : '[ ]'} ${i.closest('label').innerText.replace(/\s+/g, ' ').trim()}`));
    const setBlock = async (want) => { for (const [l, v] of Object.entries(want)) await blockWindow().getByRole('checkbox', {name: l, exact: true}).setChecked(v); await sleep(200); };
    const windowOpen = async () => (await blockWindow().count()) > 0 && blockWindow().isVisible();
    async function saveBlock(n) { K.asked(); const w = page.waitForResponse((r) => r.request().method() === 'POST' && /\/manage/.test(r.url()), {timeout: T}).catch(() => null); await blockWindow().getByRole('button', {name: /^(Save|OK)$/}).click(); const r = await w; await sleep(1300); await idle(page); const s = await snap(n); return {answer: r && r.status(), closed: !(await windowOpen()), notices: s.notices, asked: K.asked()}; }

    // ================================================================== access: Actors 31-41, 45, 46
    await sect('access', async (o) => {
        await visit(at('a', `/${WORD}/category/arts`), 'ac-out-category').then((x) => { o['signed out'] = {category: `${x.http} ${x.h1}`, block: x.browse && x.browse.links.length}; });
        for (const p of ['context', 'website']) { const r = await g.goto(at('a', `/management/settings/${p}`)); await idle(g); o['signed out'][p] = {http: r.status(), at: bare(g.url()), text: flat(await g.locator('.pkp_structure_main, main').first().innerText().catch(() => null), 160)}; } await snapOf(g, 'ac-out-settings');
        for (const u of ['admin', ...HAS]) {
            await as('a', u); const x = {role: u === 'admin' ? 'Site Administrator' : PEOPLE[u][2], landed: bare(page.url())}; o[u] = x;
            x.sideMenu = await page.locator('nav[aria-label="Site Navigation"], .app__nav').first().innerText().then((s) => /Settings/.test(s)).catch(() => 'no side menu');
            const r = await page.goto(at('a', '/management/settings/context')); await idle(page); await sleep(300); x.http = r.status(); x.at = bare(page.url()); x.tabs = (await page.getByRole('tab').allInnerTexts()).map((s) => s.trim()); if (!x.tabs.length) x.text = flat(await page.locator('body').innerText(), 260); await snap(`ac-${u}-settings`);
            if (x.tabs.includes('Categories')) {
                await K.tab(S.path.a); x.offered = await K.box().locator('.header a, .actions a').evaluateAll((e) => [...new Set(e.filter((a) => a.getClientRects().length).map((a) => a.innerText.trim()))]); await snap(`ac-${u}-tab`);
                await K.add(); await K.fill({name: `By ${u}`, path: `by-${u}`}); const a = await K.ok(`ac-${u}-added`); x.added = {closed: a.closed, there: (a.rows || []).includes(`By ${u}`), bad: a.bad}; await K.away();
                await K.edit(`By ${u}`); await K.fill({name: `By ${u} again`}); const e = await K.ok(`ac-${u}-edited`); x.edited = {closed: e.closed, there: (e.rows || []).includes(`By ${u} again`)}; await K.away();
                const line = K.box().locator('tr.gridRow').filter({hasText: 'Physics'}).last(); if (await line.locator('a.show_extras').count()) await line.locator('a.show_extras').click(); await sleep(400); x.strip = (await line.locator('xpath=following-sibling::tr[1]').locator('a').allInnerTexts()).map((s) => s.trim()).filter(Boolean);
            }
            const w = await page.goto(at('a', '/management/settings/website')); await idle(page); x.website = {http: w.status(), at: bare(page.url()), tabs: (await page.getByRole('tab').count()) > 0};
            if (x.website.tabs) { await tab('plugins'); x.website.row = await readRow(); if (isOMP) { x.website.window = await openBlock('a'); x.website.boxes = await blockBoxes(); x.website.saved = await saveBlock(`ac-${u}-block-saved`); } }
            const v = await visit(at('a', `/${WORD}/category/arts`), `ac-${u}-category`, page); x.category = `${v.http} ${v.h1}`; x.block = v.browse && v.browse.links.length;
        }
        // visitors must sign in
        const R = {}; o.signInRequired = R; for (const [k, p] of [['category', `/${WORD}/category/arts`], ['subcategory', `/${WORD}/category/phys`], ['home', '']]) { const r = await g.goto(at('r', p)); await idle(g); R[k] = {http: r.status(), at: bare(g.url()), h1: flat(await g.locator('h1').first().innerText().catch(() => null)), block: await g.locator('.block_browse').count()}; } await snapOf(g, 'ac-required-out');
        await g.goto(at('r', `/${WORD}/category/arts`)); await idle(g); await g.locator('input[name="username"]').fill(name('r', 'v')); await g.locator('input[name="password"]').evaluate((e) => e.removeAttribute('maxlength')); await g.locator('input[name="password"]').fill(name('r', 'v').repeat(2)); await g.locator('form#login button[type=submit], form.login button').first().click(); await idle(g); await sleep(600); const v = await g.evaluate(BLOCK); R.afterSignIn = {at: bare(g.url()), h1: v.h1, block: v.browse && v.browse.links.length}; await snapOf(g, 'ac-required-in'); await g.context().clearCookies();
    });

    await sect('lone', async (o) => { // the harness creates a context as `admin`, who is a manager of it from then on
        const roles = () => sql(app, `select coalesce(string_agg(ug.role_id::text, ','), 'none') from user_user_groups u join user_groups ug using (user_group_id) join users x on x.user_id=u.user_id where x.username='admin' and ug.context_id=${S.id.r} and (u.date_end is null or u.date_end > now())`).trim(); o.before = roles();
        sql(app, `update user_user_groups set date_end=now() - interval '1 day' where user_id=(select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id=${S.id.r})`); o.after = roles();
        who = null; await as('r', 'admin'); const r = await page.goto(at('r', '/management/settings/context')); await idle(page); o.http = r.status(); o.at = bare(page.url()); o.tabs = (await page.getByRole('tab').allInnerTexts()).map((x) => x.trim()); await snap('lo-tab'); if (o.tabs.includes('Categories')) { await K.tab(S.path.r); await K.add(); await K.fill({name: `Lone ${RUN}`, path: `lone-${RUN}`}); const a = await K.ok('lo-added'); o.added = {closed: a.closed, there: (a.rows || []).includes(`Lone ${RUN}`)}; await K.away(); }
        if (isOMP) { await page.goto(at('r', '/management/settings/website')); await idle(page); o.website = bare(page.url()); await snap('lo-website'); }
    });

    // ================================================================== window: Fields 103, OPS1, Settings 2
    const assignments = async () => { const s = await K.state(); const text = await K.form().innerText(); const i = text.search(/Editorial Assignments/i); return {ticks: s.ticks, words: i < 0 ? 'no such part' : flat(text.slice(i), 1500), headings: await K.form().locator('h3, h4, legend, .section > label, .section > .label').evaluateAll((e) => e.filter((x) => x.getClientRects().length).map((x) => `${x.tagName.toLowerCase()} ${x.innerText.replace(/\s+/g, ' ').trim()}`))}; };
    async function account(c, k, action) { const {UsersListPage, DisableUserWindow} = rootPage('UsersManagementPages.js'); const full = `${PEOPLE[k] ? PEOPLE[k].slice(0, 2).join(' ') : k}`; const list = new UsersListPage(page, S.path[c]); await list.goto(); await list.search(name(c, k)); await list.chooseAction(list.row(full), `${action} User`); await new DisableUserWindow(page, `${action} ${full}`).expectOpen().catch(() => {}); await page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2000); await idle(page); return sql(app, `select disabled from users where username='${name(c, k)}'`).trim(); }
    await sect('window', async (o) => {
        await as('a', 'm'); await K.tab(S.path.a); await K.add(); o.add = await assignments(); await snap('wi-add', o.add); await loc(page, 'category window: a box of "Editorial Assignments"', K.form().locator('input[name^="subEditors"]').first()); await K.away();
        await K.edit('Arts'); o.saved = await assignments(); await K.away();
        if (o.add.ticks.length) {
            const [first, second] = [o.add.ticks.find((l) => /Edna Editor/.test(l)), o.add.ticks.find((l) => /Sena/.test(l))].map((l) => l.replace(/^\[.\] /, '')); o.chosen = [first, second];
            const fill = async (tick, untick = []) => { const boxes = K.form().locator('label').filter({has: page.locator('input[name^="subEditors"]')}); for (const [l, v] of [...tick.map((l) => [l, true]), ...untick.map((l) => [l, false])]) await boxes.filter({hasText: l}).locator('input').setChecked(v); await K.form().locator('h3').first().click(); await sleep(250); };
            await K.edit('Arts'); await fill([first, second]); const a = await K.ok('wi-ticked'); o.ticked = {closed: a.closed, notices: a.notices}; await K.edit('Arts'); o.reopened = (await assignments()).ticks; await K.away(); await K.tab(S.path.a); await K.edit('Arts'); o.reloaded = (await assignments()).ticks; await K.away(); await K.edit('Zoology'); o.otherCategory = (await assignments()).ticks; await K.away();
            await K.edit('Arts'); await fill([], [first]); o.closeUnsaved = await K.leave('Close', 'dismiss'); o.closeAgreed = await K.leave('Close', 'accept'); await K.away(); await K.edit('Arts'); o.afterUnsaved = (await assignments()).ticks; await fill([], [first]); await K.ok('wi-unticked'); await K.edit('Arts'); o.unticked = (await assignments()).ticks; await fill([first]); await K.ok('wi-ticked-again'); await K.away();
            // a ticked user whose account is disabled, the window saved meanwhile, the account enabled again
            o.disabled = await account('a', 's', 'Disable'); await K.tab(S.path.a); await K.edit('Arts'); o.whileDisabled = (await assignments()).ticks; await snap('wi-while-disabled'); o.storedWhile = K.editors(S.id.a, 'Arts'); await K.away(); o.storedAfterCancel = K.editors(S.id.a, 'Arts');
            o.enabledUnsaved = await account('a', 's', 'Enable'); await K.tab(S.path.a); await K.edit('Arts'); o.enabledAfterCancel = (await assignments()).ticks; await K.away();
            await account('a', 's', 'Disable'); await K.tab(S.path.a); await K.edit('Arts'); const d = await K.ok('wi-saved-while-disabled'); o.savedWhile = {closed: d.closed, notices: d.notices}; o.storedAfterSave = K.editors(S.id.a, 'Arts'); await account('a', 's', 'Enable'); await K.tab(S.path.a); await K.edit('Arts'); o.enabledAfterSave = (await assignments()).ticks; await snap('wi-enabled-after-save'); await K.away();
        } else { const a = await (async () => { await K.edit('Arts'); return K.ok('wi-nothing-ticked'); })(); o.nothingTicked = {closed: a.closed, notices: a.notices}; }
        await as('e', 'm'); await K.tab(S.path.e); await K.add(); o.onlyManager = await assignments(); await snap('wi-only-manager', o.onlyManager); await K.away();
        await as('z', 'm'); await K.tab(S.path.z); await K.add(); o.stagesChanged = await assignments(); await snap('wi-stages', o.stagesChanged); await K.away();
        if (S.path.zm) { await as('zm', 'admin'); await K.tab(S.path.zm); await K.add(); o.managerRoleSaved = await assignments(); await snap('wi-manager-role', o.managerRoleSaved); await K.away(); }
    });

    // ================================================================== fresh: Settings 7, A10, A20
    await sect('fresh', async (o) => {
        await as('e', 'm'); await website('e'); await tab('plugins'); o.row = await readRow(); await snap('fr-plugins'); await loc(page, 'Plugins: "Browse Block" row', row()); await tab('appearance', 'appearance-setup'); o.sidebar = await sideBoxes(); await snap('fr-sidebar'); o.homeBefore = await visit(at('e'), 'fr-home-before'); o.aboutBefore = (await visit(at('e', '/about'))).crumbs;
        if (!isOMP) { // the same page load: switched on, "Sidebar" read, then a reload
            await tab('plugins'); const w = page.waitForResponse((r) => /plugin-grid\/enable/.test(r.url()), {timeout: T}).catch(() => null); await row().getByRole('checkbox').first().click(); const r = await w; await sleep(1200); await idle(page); const s = await snap('fr-enabled'); o.enable = {answer: r && r.status(), notices: s.notices, row: await readRow()}; await tab('appearance', 'appearance-setup'); o.sidebarSameLoad = await sideBoxes();
        } else { await tab('plugins'); o.offOn = {}; const flip = async () => { const w = page.waitForResponse((r) => /plugin-grid\/(enable|disable)/.test(r.url()), {timeout: T}).catch(() => null); await row().getByRole('checkbox').first().click({noWaitAfter: true}); await sleep(900); const ok = page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}); let ask = null; if (await ok.count()) { ask = flat(await page.getByRole('dialog').last().innerText(), 200); await ok.click(); } await w; await sleep(1200); await idle(page); return ask; }; o.offOn.ask = await flip(); o.offOn.row = await readRow(); await website('e'); await tab('appearance', 'appearance-setup'); o.offOn.sidebar = await sideBoxes(); await tab('plugins'); await flip(); }
        o.homeEnabled = (await visit(at('e'))).blocks; await website('e'); await tab('appearance', 'appearance-setup'); o.sidebarReloaded = await sideBoxes(); await loc(page, '"Sidebar": the "Browse Block" box', sideBox());
        await sideBox().check(); K.asked(); await tab('theme', 'appearance-setup'); o.otherSideTab = {asked: K.asked(), still: await sideBox().isChecked()}; await page.goto(at('e', '/dashboard/editorial')).catch(() => {}); await idle(page); o.leftUnsaved = {asked: K.asked()}; await website('e'); await tab('appearance', 'appearance-setup'); o.leftUnsaved.then = await sideBoxes();
        await sideBox().check(); const w = page.waitForResponse((r) => /\/api\/v1\/contexts\//.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await page.locator('#appearance-setup').getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w; await sleep(1500); await idle(page); o.place = {answer: r && r.status(), notices: (await snap('fr-placed')).notices}; await website('e'); await tab('appearance', 'appearance-setup'); o.placedReloaded = await sideBoxes();
        o.homePlaced = await visit(at('e'), 'fr-home-placed'); o.aboutPlaced = await visit(at('e', '/about'), 'fr-about-placed'); o.aria = await g.locator('.block_browse').ariaSnapshot({timeout: 4000}).catch(() => null);
    });

    // ================================================================== tree: Fields 145-150, Rules 14, 15; OMP2, OMP3, A20
    await sect('tree', async (o) => {
        o.home = await visit(at('t'), 'tr-home'); o.aria = await g.locator('.block_browse').ariaSnapshot(); o.titleExposed = await axExposure(g, '.block_browse .title').catch((e) => flat(e.message)); await loc(g, '"Browse" block: a category link', g.locator('.block_browse li a').first());
        o.landed = {}; for (const l of ['Zoology', 'Science', 'Physics', 'Astronomy', 'Arts']) { await g.goto(at('t')); await idle(g); await g.locator('.block_browse').getByRole('link', {name: l, exact: true}).click(); await idle(g); const v = await g.evaluate(BLOCK); o.landed[l] = {at: bare(g.url()), h1: v.h1, current: v.browse.links.filter((x) => /CURRENT/.test(x)), looks: v.browse.looks.filter((x) => new RegExp(`^(${l}|${l === 'Arts' ? 'Zoology' : 'Arts'}):`).test(x)), crumbs: v.crumbs}; await snapOf(g, `tr-on-${l}`); }
        o.about = await visit(at('t', '/about'), 'tr-about'); if (isOMP) { o.series = await visit(at('t', '/catalog/series/alpha'), 'tr-series'); o.newReleases = await visit(at('t', '/catalog/newReleases'), 'tr-new-releases'); }
        await signIn(g, name('t', 'v'), {contextPath: S.path.t}); await idle(g); o.reader = (await visit(at('t'))).browse.links; await g.context().clearCookies();
        // the manager's order, changed on screen
        const m = await launch(app); try { const X = tabKit(m.page, app); await signIn(m.page, name('t', 'm'), {contextPath: S.path.t}); await idle(m.page); o.tab = await X.tab(S.path.t); await X.order(); o.dragged = await X.drag(X.topRow('Arts'), X.topRow('Zoology')); o.done = await X.finish('Done'); o.tabAfter = await X.tab(S.path.t); await signIn(m.page, name('t', 'm'), {contextPath: S.path.t}); o.manager = (await visit(at('t'), null, m.page)).browse.links; } finally { await m.close(); }
        o.homeAfterOrder = (await visit(at('t'), 'tr-home-reordered')).browse.links;
        const many = await visit(at('m'), 'tr-thirty'); o.many = {count: many.browse.links.length, first: many.browse.links[0], last: many.browse.links[many.browse.links.length - 1], height: many.browse.height};
        if (S.path.b) { const b = await visit(at('b'), 'tr-all-blocks'); o.allBlocks = {blocks: b.blocks, titleLook: b.browse.titleLook, headings: await g.locator('.pkp_structure_sidebar').getByRole('heading').allInnerTexts(), aria: await g.locator('.pkp_structure_sidebar').ariaSnapshot(), exposed: await axExposure(g, '.block_browse').catch((e) => flat(e.message))}; await visit(at('b', '').replace(/\/en$/, '/fr_CA'), 'tr-all-blocks-fr').then((x) => { o.french = {blocks: x.blocks, browse: x.browse && x.browse.links, lines: x.browse && x.browse.lines}; }); }
    });

    // ================================================================== omp: Rule 15, Settings 8, OMP4, OMP5
    await sect('omp', async (o) => {
        const see = async (c, p, n) => { const v = await visit(at(c, p), n); return v.browse ? {http: v.http, text: v.browse.text, lines: v.browse.lines, links: v.browse.links.length, height: v.browse.height, current: v.browse.links.filter((x) => /CURRENT/.test(x))} : {http: v.http, block: 'none'}; };
        if (!isOMP) { await as('t', 'm'); await website('t'); await tab('plugins'); o.control = await readRow(); await snap('om-control'); return; }
        await as('t', 'm'); await openBlock('t'); o.window = {text: flat(await blockWindow().locator('xpath=ancestor::*[@role="dialog"][1]').innerText(), 500), boxes: await blockBoxes()}; await snap('om-window', o.window); await loc(page, '"Browse Block" settings window: its form', blockWindow());
        o.before = await see('t', '', 'om-t-before');
        for (const how of ['Close', 'Cancel']) { // left with a box changed
            if (!(await windowOpen())) await openBlock('t'); await setBlock({Categories: false}); await blockWindow().locator('legend, h3, label').first().click({position: {x: 1, y: 1}}).catch(() => {}); K.asked(); const x = {}; o[how] = x; const press = async () => { if (how === 'Close') await page.getByRole('button', {name: 'Close', exact: true}).last().click(); else await blockWindow().getByText('Cancel', {exact: true}).last().click(); await sleep(1300); };
            K.dlg.answer = 'dismiss'; await press(); x.first = {asked: K.asked(), open: await windowOpen()}; if (await windowOpen()) { x.kept = await blockBoxes(); K.dlg.answer = 'accept'; await press(); x.second = {asked: K.asked(), open: await windowOpen()}; K.dlg.answer = 'dismiss'; } await openBlock('t'); x.reopened = await blockBoxes(); await snap(`om-after-${how}`);
        }
        await setBlock({Categories: false}); o.categoriesOff = {save: await saveBlock('om-saved-categories-off'), home: await see('t', '', 'om-t-categories-off'), category: await see('t', '/catalog/category/arts', 'om-t-categories-off-page')}; await openBlock('t'); o.categoriesOff.reopened = await blockBoxes();
        await setBlock({'New releases': false, Series: false}); o.allOff = {save: await saveBlock('om-saved-all-off'), home: await see('t', '', 'om-t-all-off'), about: await see('t', '/about', 'om-t-all-off-about'), category: await see('t', '/catalog/category/arts')}; o.allOff.aria = await g.locator('.block_browse').ariaSnapshot();
        await openBlock('t'); await setBlock({Categories: true}); await saveBlock('om-saved-only-categories'); o.onlyCategories = await see('t', '/catalog/category/phys', 'om-t-only-categories');
        // nothing left to list
        o.p0 = {fresh: await see('p0', '', 'om-p0-fresh')}; await as('p0', 'm'); await openBlock('p0'); await setBlock({'New releases': false}); await saveBlock('om-p0-saved'); o.p0.noNew = await see('p0', '', 'om-p0-no-new'); await openBlock('p0'); await setBlock({Series: false}); await saveBlock('om-p0-saved2'); o.p0.onlyCategories = await see('p0', '', 'om-p0-only-categories'); await openBlock('p0'); await setBlock({Series: true, Categories: false}); await saveBlock('om-p0-saved3'); o.p0.onlySeries = await see('p0', '', 'om-p0-only-series');
        o.p3 = {fresh: await see('p3', '', 'om-p3-fresh')}; await as('p3', 'm'); await openBlock('p3'); await setBlock({'New releases': false}); await saveBlock('om-p3-saved'); o.p3.noNew = await see('p3', '', 'om-p3-no-new');
        // retired OMP5: a category's page right after the catalog, the search and a settings save
        o.afterCatalog = []; await as('p1', 'm'); for (let i = 0; i < 5; i++) { await g.goto(at('p1', '/catalog')); const a = await see('p1', '/catalog/category/arts'); await g.goto(at('p1', '/search?query=book')); const b = await see('p1', '/catalog/category/arts'); await website('p1'); await tab('appearance', 'appearance-setup'); const w = page.waitForResponse((r) => /\/api\/v1\/contexts\//.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await page.locator('#appearance-setup').getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w; const c = await see('p1', '/catalog/category/arts'); o.afterCatalog.push(`catalog ${a.http}, search ${b.http}, save (${r && r.status()}) ${c.http}`); }
    });

    // ================================================================== menu: Cross-feature 466-468
    await sect('menu', async (o) => {
        const H = require('../../U08-stable-3_5_0/K1/lib'); await as('t', 'm'); await H.openNav(page, app, S.path.t); await page.getByRole('link', {name: 'Add item', exact: true}).click(); const f = H.itemForm(page); const type = f.locator('select[name="menuItemType"]'); await type.waitFor({timeout: T}); await idle(page); await sleep(700); o.types = (await type.locator('option').allInnerTexts()).map((s) => s.trim());
        if (o.types.includes('Category')) { await type.selectOption({label: 'Category'}); await sleep(600); o.offered = (await f.locator('select[name="relatedCategoryId"] option').allInnerTexts()).map((s) => s.trim()); o.tab = null; } await snap('me-item', o);
    });

    // ================================================================== assign: Rule 18, Side effects 392, A14, OPS1, retired A13
    await sect('assign', async (o) => {
        const users = {s: isOPS ? ['m', 'm2', 'sx', 'se'] : ['m', 'm2', 'sx', 'sb', 'se', 'ed', 'fc', 'tw', 'pa', 'nw', 'dx', ...(isOJS ? ['ge'] : [])], n: ['m', 'se'], f: ['m', 'fc'], k: ['m', 'se']};
        const boxFor = (label) => K.form().locator('label').filter({has: page.locator('input[name^="subEditors"]'), hasText: label}).locator('input');
        const tick = async (c, cat, want) => { await as(c, 'm'); await K.tab(S.path[c]); await K.edit(cat); for (const [l, v] of Object.entries(want)) await boxFor(l).setChecked(v); await K.form().locator('h3').first().click(); await sleep(250); const r = await K.ok(`as-${c}-${cat}-ticked`); await K.away(); await K.edit(cat); const t = (await K.state()).ticks; await K.away(); return {closed: r.closed, ticks: t}; };
        const participants = async (k, n) => { const c = S.subs[k].ctx; await as(c, 'm'); const {ParticipantsPanel} = linePage('StageParticipantsPages.js'); const x = new ParticipantsPanel(page, S.path[c]); await x.goto(S.subs[k].id); await idle(page); await sleep(900); const rows = (await x.rowLines()).map((r) => r.slice(1).join(' / ')); await snap(n, {participants: rows}); return rows; };
        const mail = async (c, since, keys = users[c]) => { const m = {}; for (const u of [...keys, 'w']) m[u] = (await W.mails(`${name(c, u)}@mail.test`, since)).map((x) => `${x.subject} · ${flat(x.opens, 110)}`); return m; };
        const submit = async (k, cats, n) => {
            const c = S.subs[k].ctx; const w = await W.session(name(c, 'w'), S.path[c], `k5-as-${n}`); const p = w.page, x = {};
            try {
                await W.open(w, S.subs[k].id); await W.goOn(p, STEP); await sleep(1300);
                if (isOMP) { const r = p.getByRole('radio', {name: 'Alpha series', exact: true}); if (await r.count()) await r.check(); else await p.locator('select[name="seriesId"], select[id*="seriesId"]').first().selectOption({label: 'Alpha series'}); }
                for (const l of cats) await p.locator('.pkpFormField label').filter({has: p.locator('input[type=checkbox]'), hasText: new RegExp(`(^|>)\\s*${esc(l)}\\s*$`)}).locator('input').last().check(); await sleep(400);
                x.picked = await p.locator('.pkpFormField').filter({hasText: /^\s*Categories/}).last().locator('label').evaluateAll((e) => e.filter((l) => l.querySelector('input:checked')).map((l) => l.innerText.replace(/\s+/g, ' ').trim())).catch(() => null);
                await W.toReview(p); x.since = new Date(Date.now() - 1000).toISOString(); const r = await W.pressSubmit(w, n); x.complete = r.complete; x.crashes = r.crashes; if (!r.complete) x.at = r.at;
            } finally { await w.close(); }
            await sleep(4500); x.mail = await mail(c, new Date(x.since)); x.participants = await participants(k, `as-${n}-participants`); x.stored = sql(app, `select coalesce(string_agg(c.path,','),'-') from publications p left join publication_categories pc on pc.publication_id=p.publication_id left join categories c on c.category_id=pc.category_id where p.submission_id=${S.subs[k].id}`).trim(); return x;
        };
        const assignedToMe = async (c, u, titles) => { await as(c, u); await page.goto('about:blank'); await page.goto(at(c, '/dashboard/editorial?currentViewId=assigned-to-me')); await idle(page); await sleep(900); await snap(`as-list-${c}-${u}`); const rows = (await page.getByRole('row').allInnerTexts()).map((r) => flat(r, 200)); return {h1: flat(await page.locator('h1').first().innerText().catch(() => null), 60), found: titles.filter((t) => rows.some((r) => r.includes(`${t} item`)))}; };
        /** What the manager is told of a submission: the Tasks window, "Needs editor", and what its workflow says. */
        const told = async (k) => { const c = S.subs[k].ctx; await as(c, 'm'); const {TasksPanel} = linePage('NotificationsPages.js'); await page.goto('about:blank'); await page.goto(at(c, '/dashboard/editorial')); await idle(page); const x = new TasksPanel(page); await x.open(); await sleep(800); await snap(`as-told-${k}-tasks`); const tasks = (await x.rowTexts()).map((r) => flat(r, 220)); await page.goto('about:blank'); await page.goto(at(c, '/dashboard/editorial?currentViewId=needs-editor')); await idle(page); await sleep(900); await snap(`as-told-${k}-needs-editor`); const views = {h1: flat(await page.locator('h1').first().innerText().catch(() => null), 80), rows: (await page.getByRole('row').allInnerTexts()).map((r) => flat(r, 220)).filter((r) => r.includes(' item'))}; return {tasks, needsEditor: views}; };
        // the entry page's "Categories" in the workflow
        const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]'); const primary = () => panel().locator('[data-cy="workflow-primary-items"]');
        const addLater = async (k, label) => {
            const c = S.subs[k].ctx; await as(c, 'm'); await page.goto('about:blank'); await page.goto(at(c, `/dashboard/editorial?workflowSubmissionId=${S.subs[k].id}`)); await panel().locator('nav a').first().waitFor({timeout: T}); await idle(page); await sleep(800);
            await panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${esc(ENTRY)}\\s*$`)}).last().click(); await idle(page); await sleep(1200); const f = primary().locator('.pkpFormField').filter({hasText: /^\s*Categories/}).last(); await f.locator('label').filter({hasText: new RegExp(`^\\s*${esc(label)}\\s*$`)}).locator('input').check();
            const w = page.waitForResponse((r) => /\/publications\/\d+(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await primary().locator('.pkpFormPage__footer button').last().click(); const r = await w; await sleep(700); const s = await snap(`as-later-${k}`); return {answer: r && r.status(), status: flat(await primary().locator('.pkpFormPage__status').innerText().catch(() => null)), notices: s.notices};
        };
        if (!isOPS) {
            o.arts = await tick('s', 'Arts', {'Edna Editor': true, 'Kari Category': true, 'Bodil Both': true, 'Fred Funding': true, 'Dora Disabled': true, ...(isOJS ? {'Gus Guest': true} : {}), [`Tove Two as ${ED}`]: true, [`Tove Two as ${SE}`]: true}); o.history = await tick('s', 'History', {'Kari Category': true}); o.science = await tick('s', 'Science', {'Pal Parent': true});
            await as('s', 'm'); { const keep = PEOPLE.dx; PEOPLE.dx = ['Dora', 'Disabled']; o.disabled = await account('s', 'dx', 'Disable'); if (keep) PEOPLE.dx = keep; }
            o.funded = {ticks: await tick('f', 'Arts', {'Fred Funding': true})}; o.alone = {ticks: await tick('k', 'Arts', {'Kari Category': true})};
        }
        o.one = await submit('One', ['Arts'], 'one'); o.two = await submit('Two', [], 'two'); if (!isOPS) { o.three = await submit('Three', ['Physics'], 'three'); o.four = await submit('Four', ['Arts', 'History'], 'four'); }
        o.lists = {}; for (const u of users.s.filter((x) => !['m', 'm2', 'dx'].includes(x))) o.lists[u] = await assignedToMe('s', u, ['One', 'Two', 'Three', 'Four']);
        o.none = await submit('None', ['Arts'], 'none'); o.none.told = await told('None'); if (!isOPS) { Object.assign(o.funded, await submit('Funded', ['Arts'], 'funded')); o.funded.told = await told('Funded'); o.funded.list = await assignedToMe('f', 'fc', ['Funded']); Object.assign(o.alone, await submit('Alone', ['Arts'], 'alone')); o.alone.told = await told('Alone'); }
        if (!isOPS) { // A14
            const since = new Date(); o.later = {before: await participants('Two', 'as-two-before'), saved: await addLater('Two', 'Arts')}; await sleep(4500); o.later.after = await participants('Two', 'as-two-after'); o.later.mail = await mail('s', since); o.later.lists = {}; for (const u of ['se', 'ed', 'fc']) o.later.lists[u] = await assignedToMe('s', u, ['Two']);
            const then = new Date(); o.changed = {ticks: await tick('s', 'Arts', {'Edna Editor': false, 'Kari Category': false, 'Nina Newcomer': true})}; await sleep(4000); o.changed.one = await participants('One', 'as-one-after-change'); o.changed.two = await participants('Two', 'as-two-after-change'); o.changed.mail = await mail('s', then); o.changed.newcomer = await assignedToMe('s', 'nw', ['One', 'Two', 'Four']); o.changed.five = await submit('Five', ['Arts'], 'five');
        } else { // OPS1: the row a server upgraded from 3.4 keeps
            const cat = sql(app, `select category_id from categories where context_id=${S.id.s} and path='arts'`).trim(); const uid = sql(app, `select user_id from users where username='${name('s', 'se')}'`).trim(); const ug = sql(app, `select ug.user_group_id from user_groups ug join user_user_groups u using (user_group_id) where ug.context_id=${S.id.s} and ug.role_id=17 and u.user_id=${uid} limit 1`).trim();
            sql(app, `insert into subeditor_submission_group (context_id, assoc_id, user_id, assoc_type, user_group_id) values (${S.id.s}, ${cat}, ${uid}, 525, ${ug})`); o.upgraded = {stored: K.editors(S.id.s, 'Arts'), arrived: await submit('Three', ['Arts'], 'upgraded')}; o.upgraded.list = await assignedToMe('s', 'se', ['Three']);
            await as('s', 'm'); await K.tab(S.path.s); await K.edit('Arts'); o.upgraded.window = await assignments(); await snap('as-ops-upgraded-window'); await K.away(); o.upgraded.afterCancel = K.editors(S.id.s, 'Arts'); await K.edit('Arts'); const r = await K.ok('as-ops-upgraded-saved'); o.upgraded.save = {closed: r.closed, notices: r.notices}; o.upgraded.afterSave = K.editors(S.id.s, 'Arts'); o.upgraded.then = await submit('Four', ['Arts'], 'after-save');
        }
    });

    record('k5-facts', facts, {merge: true}); await guest.close(); await close();
});
