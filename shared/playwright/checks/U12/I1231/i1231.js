// U12 on main, incidentals of 2026-12-31, chunk IK1: what stable-3_5_0 showed on 2026-12-25 (its U12 A25-A29, the
// widened A1, A11, A12, A22, OMP2 and its text beside main's), driven on main.
// Spec: docs/specs/U12-announcements.md. No assertions: the script records, the reader judges.
//
// Two sets of scripts make the chunk; run both, twice each (R = r1, r2):
//   1. the 3.5 line's kept scripts, which run on main as they are (no PKP_E2E_LINE):
//        D=lines/stable-3_5_0/shared/playwright/checks/U12-stable-3_5_0
//        PART=… PROBE_RUN=$R PROBE_FEATURE=inc-1231 PROBE_AGENT=ccIK1 bin/app-lock.sh shared $A -- node bin/probe.js $A $D/K<n>/k<n>.js
//        K1: seed,pages,settings,list,switch,site,big,admin (one process: seed writes the state the others read; `roles`
//            stops on main at the manager role's row, which has no "Edit" as installed)
//        K2: caret,edit,form   image,delete   sitepic,mail   add,lang
//        K3: types   list   pic,press   site
//        K4: public,count,home,header   site   roles,dates,titles (`pointers` stops on main at the Emails search)
//        K5: french   runner   levels,cross   api   feed (OJS)
//      main's search box answers Enter alone, so a "typed" read of theirs that presses no Enter shows an unfiltered list.
//   2. this one, for what those leave out:
//        PART=text|pages|french|closed|eye|feedoff PROBE_RUN=$R … node bin/probe.js $A shared/playwright/checks/U12/I1231/i1231.js
//        text     a format pressed with nothing selected in a box that holds text: every format, both boxes, Ctrl+I, the
//                 caret in the middle, typed fast, a saved text opened again, then saved and read by a visitor; and the
//                 same press in other forms (a highlight, the masthead; [OJS OMP] the section or series window as the control)
//        pages    a search with more than thirty hits, confirmed with Enter: its page 2, cleared again; page 3 by its number
//        french   A11's second-language title, short description and full text; an emptied title; an introduction in French alone
//        closed   a context closed to visitors: every public page of the feature and the feed addresses, signed out and as its reader
//        eye      the "Announcements" item in the primary menu's window, its crossed-out eye and the notice it opens (K4 `header`
//                 stops at that window on main, whose "Title" is entered per language)
//        feedoff  [OJS] the feed box ticked under "Sidebar", its plugin then disabled
// Facts: ik1-facts-<run>-<app>.json, one key per part; snapshots ik1-<name>-<run>-<app>. Each part seeds its own scratch
// contexts (prefix ik1) and reads no other part's file.
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, idle, tag, waitForSave} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r0';
const PARTS = (process.env.PART || 'text,pages,french,closed,eye,feedoff').split(',').map((s) => s.trim()).filter(Boolean);
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 500) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const day = (n) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10);
const FEEDS = ['atom', 'rss2', 'rss'];

function kit(app, page) {
    const cu = (ctx, p = '', l = '') => app.url(`/index.php/${ctx}${l ? `/${l}` : ''}${p}`);
    const dialogs = []; page.on('dialog', async (d) => { dialogs.push({t: Date.now(), s: `${d.type()}: ${d.message()}`}); await d.accept().catch(() => {}); });
    const dlg = () => page.locator('[role="dialog"]:visible').last();
    const panel = () => page.locator('.listPanel:visible').first();
    const K = {
        cu, dlg, panel,
        dialogsSince: (t0) => dialogs.filter((x) => x.t >= t0).map((x) => x.s),
        async as(u, ctx) { if (!u) { await signOut(page).catch(() => {}); return; } await signIn(page, u, ctx ? {contextPath: ctx} : {}); await idle(page).catch(() => {}); },
        async snap(name, extra = {}, opts = {}) { let s; try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300)}; } record(`ik1-${name}`, {...s, ...extra}); await shot(page, `ik1-${name}`, opts).catch(() => {}); return s; },
        async go(ctx, p = '', l = '') { const r = await page.goto(cu(ctx, p, l)).catch(() => null); await idle(page).catch(() => {}); return r ? r.status() : null; },
        async what() {
            const text = await page.locator('body').innerText().catch(() => ''); const u = page.url();
            const h1 = (await page.locator('h1').allInnerTexts().catch(() => [])).map((x) => flat(x, 100)).filter(Boolean).join(' / ');
            return `${/\/login(\?|$)/.test(u) ? 'LOGIN' : /The current role does not have access/.test(text) ? 'DENIED' : /404 Not Found/i.test(text) ? '404' : `H1:${h1}`} ${rel(u)}`;
        },
        async list(ctx, l = '') { await K.go(ctx, '/management/settings/announcements', l); await panel().waitFor({timeout: T}); await sleep(400); return K.titles(); },
        titles: () => panel().locator('.listPanel__itemTitle').evaluateAll((els) => els.map((e) => e.innerText.trim())).catch(() => null),
        rows: () => panel().locator('.listPanel__item').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim())).catch(() => null),
        async closed(ms = 10_000) { const end = Date.now() + ms; while (Date.now() < end && (await page.locator('[role="dialog"]:visible').count())) await sleep(200); await sleep(900); return !(await page.locator('[role="dialog"]:visible').count()); },
        async ready(scope) {
            await scope.locator('iframe[id$="_ifr"]').first().waitFor({state: 'attached', timeout: T}); await idle(page).catch(() => {});
            await page.waitForFunction(() => window.tinymce && window.tinymce.get().length > 0 && window.tinymce.get().every((e) => e.initialized), null, {timeout: T}); await sleep(600);
        },
        async add() { await panel().getByRole('button', {name: 'Add Announcement', exact: true}).click(); await K.ready(dlg()); },
        async editAt(i) { await panel().locator('.listPanel__item').nth(i).getByRole('button', {name: /^(Edit|Modifier)$/}).click(); await K.ready(dlg()); },
        box: (name, l = 'en') => dlg().locator(`input[name="${name}-${l}"], input[name="${name}"]`).first(),
        rich: (id) => page.evaluate((i) => { const e = window.tinymce && window.tinymce.get(i); return e ? e.getContent() : null; }, id),
        field: (id) => page.locator('.pkpFormField').filter({has: page.locator(`[id="${id}_ifr"]`)}).first(),
        body: (id) => page.frameLocator(`[id="${id}_ifr"]`).locator('body'),
        async empty(id) { await K.body(id).click(); await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Delete'); await sleep(300); },
        async type(id, text) { await K.empty(id); if (text) await page.keyboard.type(text); await sleep(300); },
        async langButton(re) { const b = dlg().locator('.pkpFormLocales button').filter({hasText: re}).first(); if (!(await b.count())) return false; await b.click(); await sleep(500); return true; },
        async save() {
            const w = page.waitForResponse((r) => /\/api\/v1\/announcements(\/\d+)?(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: 20_000}).catch(() => null);
            await dlg().getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w; const b = r ? await r.json().catch(() => ({})) : {};
            const s = r && r.status() < 400 ? await K.closed() : (await sleep(700), false); await idle(page).catch(() => {});
            return {http: r ? r.status() : null, id: b.id ?? null, closed: s};
        },
        async leave() { const t0 = Date.now(); await dlg().getByRole('button', {name: 'Close', exact: true}).first().click(); const gone = await K.closed(4000); return {gone, asked: K.dialogsSince(t0), rows: await K.rows()}; },
        async main() { return flat(await page.locator('.pkp_structure_main').first().innerText({timeout: 4000}).catch(() => ''), 700); },
    };
    return K;
}

forEachApp(async (app) => {
    const isOjs = app.name === 'ojs', isOps = app.name === 'ops';
    const log = (...a) => console.log(`[ik1 ${RUN} ${app.name}]`, new Date().toISOString().slice(11, 19), ...a);
    const fact = (k, v) => { record('ik1-facts', {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 200)); };
    const mk = (t, k, {context, ...more}) => app.api.createContext({tag: `${t}${k}`, context: {name: `IK1 ${k} ${t}`, acronym: 'IK1', country: 'CA', ...context}, enableAnnouncements: true, numAnnouncementsHomepage: 2, ...more});
    const TWO = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};
    const part = async (name, fn) => {
        if (!PARTS.includes(name)) return;
        const o = {}; let b = null;
        try { b = await launch(app); b.page.setDefaultTimeout(15_000); b.page.setDefaultNavigationTimeout(90_000); await fn({o, page: b.page, browser: b, K: kit(app, b.page)}); }
        catch (e) { o.ERROR = flat(e.stack, 900); log('ERROR', name, o.ERROR); if (b) await shot(b.page, `ik1-error-${name}`).catch(() => {}); }
        finally { fact(name, o); if (b) await b.close().catch(() => {}); }
    };

    // ================================================= row 1: a format pressed with nothing selected
    await part('text', async ({o, page, K}) => {
        const t = tag('ik1t'); const c = await mk(t, 'a', {users: [{username: `${t}m`, roles: ['manager']}], announcements: [{title: 'Saved text', descriptionShort: '<p>Saved words here.</p>', description: '<p>Saved full text.</p>'}]}); const P = c.path;
        await K.as(`${t}m`); await K.list(P); await K.add(); await K.box('title').fill('Jumbled');
        const S = 'announcement-descriptionShort-control-en', D = 'announcement-description-control-en';
        const press = (id, n) => K.field(id).getByRole('button', {name: n, exact: true}).click();
        /** "Plain ", the format, "more words"; what the box holds. */
        const round = async (id, how, delay = 120) => {
            await K.empty(id); await page.keyboard.type('Plain ', {delay});
            if (/^Control/.test(how)) await page.keyboard.press(how); else await press(id, how);
            await sleep(400); await page.keyboard.type('more words', {delay}); await sleep(500); return K.rich(id);
        };
        o.short = {}; for (const how of ['Bold', 'Italic', 'Superscript', 'Subscript', 'Control+B', 'Control+I', 'Blockquote', 'Bullet list', 'Numbered list']) o.short[how] = await round(S, how);
        o.full = {}; for (const how of ['Bold', 'Italic', 'Superscript', 'Subscript', 'Control+B', 'Control+I', 'Blockquote', 'Bullet list', 'Numbered list']) o.full[how] = await round(D, how);
        // a fast typist, and a slow one
        o.fast = await round(S, 'Bold', 15); o.slow = await round(S, 'Bold', 500);
        // the caret in the middle of the text
        await K.empty(S); await page.keyboard.type('One two three', {delay: 60}); for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowLeft'); await press(S, 'Bold'); await sleep(400); await page.keyboard.type('BIG', {delay: 120}); await sleep(500); o.middle = await K.rich(S);
        // what stands before the caret decides: no space, a space, a space with words after it, a second paragraph, a space typed after the press
        const ends = async (id, steps) => { await K.empty(id); for (const x of steps) { if (x === 'BOLD') await press(id, 'Bold'); else if (/^key:/.test(x)) await page.keyboard.press(x.slice(4)); else await page.keyboard.type(x, {delay: 120}); await sleep(400); } await sleep(300); return K.rich(id); };
        o.ends = {
            noSpace: await ends(S, ['Plain', 'BOLD', 'more words']), space: await ends(S, ['Plain ', 'BOLD', 'more words']), twoWords: await ends(S, ['Plain text ', 'BOLD', 'more words']), punctuation: await ends(S, ['Plain. ', 'BOLD', 'more words']),
            spaceAfterPress: await ends(S, ['Plain', 'BOLD', ' more words']), secondParagraph: await ends(S, ['First line', 'key:Enter', 'Plain ', 'BOLD', 'more words']),
            spaceBeforeWord: await ends(S, ['One two', 'key:Home', 'key:ArrowRight', 'key:ArrowRight', 'key:ArrowRight', 'key:ArrowRight', 'BOLD', 'BIG ']), start: await ends(S, ['Plain words', 'key:Home', 'BOLD', 'more ']),
            boldThenOff: await ends(S, ['Plain ', 'BOLD', 'BOLD', 'more words']), waited: await ends(S, ['Plain ', 'key:Shift', 'key:Shift', 'key:Shift', 'BOLD', 'more words']),
        };
        // Bold on, a word, Bold off, a word
        await K.empty(S); await press(S, 'Bold'); await sleep(300); await page.keyboard.type('strong', {delay: 120}); await press(S, 'Bold'); await sleep(400); await page.keyboard.type(' plain', {delay: 120}); await sleep(500); o.onThenOff = await K.rich(S);
        // left as typed, saved, and read by a visitor
        o.last = await round(S, 'Bold'); await K.snap('text-panel', {}, {viewport: true}); o.saved = await K.save(); await K.list(P);
        // a saved text opened again
        const at = (await K.titles()).findIndex((x) => x === 'Saved text'); await K.editAt(at); await K.body(S).click(); await page.keyboard.press('ControlOrMeta+End'); await page.keyboard.type(' ', {delay: 120}); await press(S, 'Bold'); await sleep(400); await page.keyboard.type('more words', {delay: 120}); await sleep(500); o.savedThenBold = await K.rich(S); await K.leave();
        await K.as(null); await K.go(P, '/announcement'); o.visitor = await K.main(); await K.snap('text-public');
        // other forms: a highlight and the masthead share the box, a legacy window does not
        await K.as(`${t}m`); o.elsewhere = {};
        const elsewhere = async (name, open) => { try { const id = await open(); o.elsewhere[name] = {id, bold: await round(id, 'Bold')}; await K.snap(`text-${name}`, {}, {viewport: true}); } catch (e) { o.elsewhere[name] = {ERROR: flat(e.message, 250)}; await K.snap(`text-${name}-error`); } };
        const firstId = async (scope) => { await K.ready(scope); return scope.locator('iframe[id$="_ifr"]').evaluateAll((els) => els.filter((e) => e.offsetParent !== null).map((e) => e.id.replace(/_ifr$/, ''))[0]); };
        await elsewhere('highlight', async () => {
            await K.go(P, '/management/settings/website'); await page.locator('#setup-button').click(); await idle(page).catch(() => {}); await page.locator('#setup').getByRole('tab', {name: 'Highlights', exact: true}).click(); await sleep(700);
            await page.getByRole('button', {name: 'Add Highlight', exact: true}).click(); await K.dlg().waitFor({timeout: T}); await K.ready(K.dlg()); o.highlightBoxes = await K.dlg().locator('iframe[id$="_ifr"]').evaluateAll((els) => els.map((e) => e.id)); return o.highlightBoxes.find((x) => /description.*-en_ifr$/.test(x)).replace(/_ifr$/, '');
        });
        await elsewhere('masthead', async () => { await K.go(P, '/management/settings/context'); await page.locator('#masthead-button').click().catch(() => {}); await sleep(700); return firstId(page.locator('[id="masthead"]').first()); });
        if (!isOps) try {
            await K.go(P, '/management/settings/context'); await page.locator(isOjs ? '#sections-button' : '#series-button').click(); await idle(page).catch(() => {}); await sleep(700);
            await page.getByRole('link', {name: isOjs ? 'Create Section' : 'Add Series'}).first().click(); const d = K.dlg(); await d.locator('iframe[id$="_ifr"]').first().waitFor({timeout: T}); await idle(page).catch(() => {}); await page.waitForFunction(() => window.tinymce.get().every((e) => e.initialized), null, {timeout: T}); await sleep(800);
            const fid = await d.locator('iframe[id$="_ifr"]').evaluateAll((els) => els.filter((e) => e.offsetParent !== null).map((e) => e.id.replace(/_ifr$/, ''))[0]);
            await K.body(fid).click(); await page.keyboard.type('Plain ', {delay: 120}); await d.locator('.tox-tinymce').filter({has: page.locator(`[id="${fid}_ifr"]`)}).getByRole('button', {name: 'Bold', exact: true}).first().click(); await sleep(400); await page.keyboard.type('more words', {delay: 120}); await sleep(500);
            o.elsewhere.legacy = {id: fid.replace(/[0-9a-f]{10,}/, '…'), bold: await K.rich(fid)}; await K.snap('text-legacy', {}, {viewport: true});
        } catch (e) { o.elsewhere.legacy = {ERROR: flat(e.message, 250)}; await K.snap('text-legacy-error'); }
    });

    // ================================================= row 2: the page controls, a search confirmed with Enter
    await part('pages', async ({o, page, K}) => {
        const t = tag('ik1p'); const c = await mk(t, 'a', {users: [{username: `${t}m`, roles: ['manager']}], announcements: Array.from({length: 61}, (_, i) => ({title: `Post ${String(i + 1).padStart(2, '0')}`}))}); const P = c.path;
        const answers = []; page.on('response', async (r) => { if (/\/api\/v1\/announcements\?/.test(r.url())) { const b = await r.json().catch(() => ({})); answers.push(`${decodeURIComponent((r.url().match(/searchPhrase=([^&]*)/) || [])[1] || '')}|offset=${(r.url().match(/offset=(\d+)/) || [])[1]} ${r.status()} itemsMax=${b.itemsMax} items=${(b.items || []).length}`); } });
        const brief = () => K.panel().evaluate((p) => { const x = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const r = [...p.querySelectorAll('.listPanel__itemTitle')].map(x); return {n: r.length, first: r[0] || null, pages: x(p.querySelector('.pkpPagination')), empty: x(p.querySelector('.listPanel__empty'))}; });
        const press = async (name) => { await K.panel().locator('.pkpPagination').getByRole('button', {name}).first().click(); await sleep(900); await idle(page).catch(() => {}); return brief(); };
        const search = () => K.panel().locator('input[type="search"]');
        await K.as(`${t}m`); await K.list(P); o.one = await brief(); o.next = await press(/Next/); await sleep(3500); o.nextLater = await brief(); await K.snap('pages-two');
        await page.reload(); await idle(page).catch(() => {}); o.reloaded = await brief();
        await search().click(); await page.keyboard.type('post'); await page.keyboard.press('Enter'); await sleep(900); await idle(page).catch(() => {}); o.search = await brief(); if (o.search.pages) { o.searchTwo = await press(/Next/); await K.snap('pages-search-two'); }
        await K.panel().getByRole('button', {name: 'Clear search phrase', exact: true}).click(); await sleep(900); await idle(page).catch(() => {}); o.cleared = await brief();
        o.three = await press(/^(Go to Page )?3$/i); await K.panel().getByRole('button', {name: 'Delete', exact: true}).first().click(); await K.dlg().waitFor(); await K.dlg().getByRole('button', {name: 'Yes', exact: true}).click(); await K.closed(); await idle(page).catch(() => {}); o.lastDeleted = await brief(); await K.snap('pages-three-emptied');
        await loc(page, 'Announcements list: page controls (page 1 alone shows them)', K.panel().locator('.pkpPagination'));
        o.answers = answers;
    });

    // ================================================= row 6: A11 in the second language, an emptied title; row 7: an introduction in French alone
    await part('french', async ({o, page, K}) => {
        const t = tag('ik1f'); const c = await mk(t, 'a', {context: TWO, users: [{username: `${t}m`, roles: ['manager']}], announcementsIntroduction: {fr_CA: '<p>Bienvenue aux annonces.</p>'}, announcements: [{title: {en: 'Saved title', fr_CA: 'Titre gardé'}, descriptionShort: {en: '<p>Saved short.</p>', fr_CA: '<p>Court gardé.</p>'}, description: {en: '<p>Saved full.</p>', fr_CA: '<p>Texte gardé.</p>'}}]}); const P = c.path, id = c.announcements[0].id;
        const S = (l) => `announcement-descriptionShort-control-${l}`, D = (l) => `announcement-description-control-${l}`;
        const read = async () => ({titles: {en: await K.box('title').inputValue(), fr: await K.box('title', 'fr_CA').inputValue()}, short: {en: await K.rich(S('en')), fr: await K.rich(S('fr_CA'))}, full: {en: await K.rich(D('en')), fr: await K.rich(D('fr_CA'))}});
        const visit = async () => { const r = {}; for (const l of ['en', 'fr_CA']) { await K.go(P, '/announcement', l); r[`list ${l}`] = await K.main(); await K.go(P, `/announcement/view/${id}`, l); r[`page ${l}`] = await K.main(); } return r; };
        await K.as(null); o.before = await visit(); await K.snap('french-intro-fr');
        await K.as(`${t}m`); await K.list(P); await K.editAt(0); await K.langButton(/French/); o.saved = await read();
        await K.box('title', 'fr_CA').fill('Titre perdu'); await K.type(S('en'), 'Lost short.'); await K.type(S('fr_CA'), 'Court perdu.'); await K.type(D('en'), 'Lost full.'); await K.type(D('fr_CA'), 'Texte perdu.');
        o.left = await K.leave(); await K.snap('french-row-after'); await K.editAt(0); await K.langButton(/French/); o.again = await read(); await K.snap('french-panel-again');
        // only the expiry date is touched, then "Save"
        await K.box('dateExpire').fill(day(30)); o.save = await K.save(); o.rowsAfterSave = await K.rows(); await K.list(P); o.rowsReloaded = await K.rows(); await K.as(null); o.after = await visit(); await K.snap('french-public-after');
        // an emptied title refused, the panel closed
        await K.as(`${t}m`); await K.list(P); await K.editAt(0); await K.box('title').fill(''); o.emptied = {save: await K.save(), left: await K.leave()}; await K.snap('french-emptied-row'); await K.editAt(0); o.emptied.again = await K.box('title').inputValue(); await K.leave(); await page.reload(); await idle(page).catch(() => {}); await sleep(400); o.emptied.reloaded = await K.rows();
    });

    // ================================================= row 7: a context closed to visitors
    await part('closed', async ({o, page, K}) => {
        const t = tag('ik1c'); const c = await mk(t, 'a', {restrictSiteAccess: true, users: [{username: `${t}m`, roles: ['manager']}, {username: `${t}r`, roles: ['reader']}], announcements: [{title: 'Members only', descriptionShort: '<p>For members.</p>'}], ...(isOjs ? {plugins: {announcementfeedplugin: {enabled: true}}} : {})}); const P = c.path, id = c.announcements[0].id;
        const pages = {home: '', homeIndex: '/index', list: '/announcement', page: `/announcement/view/${id}`, unknown: '/announcement/view/999999'};
        const walk = async (feeds) => { const r = {}; for (const [k, p] of Object.entries(pages)) { const code = await K.go(P, p); r[k] = `${code} ${await K.what()}`; if (k === 'list') await K.snap(`closed-${feeds}-list`); } if (isOjs) for (const f of FEEDS) { const x = await page.request.get(K.cu(P, `/gateway/plugin/AnnouncementFeedGatewayPlugin/${f}`)); const b = await x.text(); r[f] = `${x.status()} ${x.headers()['content-type']} ${rel(x.url())} ${[...b.matchAll(/<title[^>]*>([^<]*)</g)].map((m) => flat(m[1], 60)).join(' | ')}`; } return r; };
        await K.as(null); o.signedOut = await walk('visitor');
        // signing in there leads back
        await K.go(P, '/announcement'); await page.locator('input[name="username"]').first().fill(`${t}r`); const pw = page.locator('input[name="password"]').first(); await pw.evaluate((e) => e.removeAttribute('maxlength')); await pw.fill(`${t}r${t}r`); await page.locator('form#login button[type="submit"], form#login button').last().click(); await page.waitForLoadState('load'); await idle(page).catch(() => {}); o.afterSignIn = await K.what();
        await K.as(`${t}r`, P); o.reader = await walk('reader');
    });

    // ================================================= Rule 12: the item in the menu's own window, and its eye
    await part('eye', async ({o, page, K}) => {
        const t = tag('ik1e');
        for (const [k, off] of [['on', false], ['off', true]]) {
            const m = `${t}${k}m`; const c = await mk(t, k, {enableAnnouncements: !off, users: [{username: m, roles: ['manager']}]}); const r = o[k] = {};
            await K.as(null); await K.go(c.path); r.header = await page.locator('#navigationPrimary > li > a').allInnerTexts();
            await K.as(m); await page.goto('about:blank'); await K.go(c.path, '/management/settings/website#setup/navigationMenus');
            await page.locator('#navigationMenuGridContainer, [id*="navigationmenusgrid"]').first().getByRole('link', {name: 'Primary Navigation Menu', exact: true}).first().click();
            const f = page.locator('[data-cy="navigation-menu-editor"]:visible [data-cy="panel-content-assigned"]').first(); await f.waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(700);
            r.items = flat(await f.innerText(), 400); await K.snap(`eye-${k}-window`);
            const eye = f.getByText('Announcements', {exact: true}).first().locator('xpath=ancestor::*[.//button][1]').locator('button').last(); r.eye = await eye.evaluate((b) => b.outerHTML.replace(/\s+/g, ' ').slice(0, 400));
            await eye.click(); await sleep(900); { const n = await K.snap(`eye-${k}-pressed`); r.notices = n.notices; } r.notice = flat(await K.dlg().innerText(), 300); await K.snap(`eye-${k}-notice`);
        }
    });

    // ================================================= Settings bullet 9: the box ticked under "Sidebar", its plugin disabled
    if (isOjs) await part('feedoff', async ({o, page, K}) => {
        const t = tag('ik1o'); const c = await mk(t, 'a', {users: [{username: `${t}m`, roles: ['manager']}], sidebar: ['AnnouncementFeedBlockPlugin'], plugins: {announcementfeedplugin: {enabled: true, settings: {displayPage: 'all'}}}, announcements: [{title: 'Fed'}]}); const P = c.path;
        const boxes = async () => { await K.go(P, '/announcement'); return page.locator('.block_announcement_feed').count(); };
        await K.as(`${t}m`); o.boxOn = await boxes();
        await K.go(P, '/management/settings/website'); await page.locator('#plugins-button').click(); await idle(page).catch(() => {});
        const row = page.locator('tr.gridRow').filter({hasText: 'Announcement Feed Plugin'}).first(); await row.waitFor({timeout: T}); await row.locator('input[type="checkbox"]').click(); await sleep(700); const d = K.dlg(); if (await d.count()) { o.ask = flat(await d.innerText(), 200); await d.getByRole('button', {name: 'OK', exact: true}).click(); } await sleep(1200); await idle(page).catch(() => {}); o.boxOff = await boxes();
        await K.go(P, '/management/settings/website'); await page.locator('#appearance-button').click(); await idle(page).catch(() => {}); await page.locator('#appearance').getByRole('tab', {name: 'Setup', exact: true}).click(); await sleep(700);
        const f = page.locator('#appearance form').filter({has: page.locator('input[name="sidebar"]')}).first(); o.choices = (await f.locator('.pkpFormField').filter({has: page.locator('input[name="sidebar"]')}).innerText()).replace(/\s+/g, ' ');
        const w = waitForSave(page, '/api/v1/contexts/', {method: 'PUT'}).catch(() => null); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await sleep(700); o.save = {http: r ? r.status() : null, errors: await f.locator('.pkpFieldError').allInnerTexts()}; o.save.notices = (await K.snap('feedoff-refused')).notices;
    });
});
