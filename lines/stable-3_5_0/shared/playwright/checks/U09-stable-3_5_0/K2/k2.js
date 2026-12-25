// U09 on stable-3_5_0, claim check K2: static pages {OJS OMP}, their absence on OPS, leaving their window.
// Spec: lines/stable-3_5_0/docs/specs/U09-custom-pages-and-blocks.md: Actors "Add, edit and delete static
// pages", Fields (the "Static Pages" tab, the static page window), Rules 9–16, 30, 30b (the static page
// window), Side effects 1 (static pages), Settings 1; register A3, A6, A8, A11, A12; open questions td37, td40.
//
// The basic walk (the plugin ticked, the list, the refusals, the page, preview, delete, one path held twice,
// the plugin unticked, OPS's absence) is main's kept script, which runs on this version as it stands. A
// re-run needs the two:
//   L='PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U09-stable-3_5_0 PROBE_AGENT=ccK2'
//   env $L PROBE_RUN=s2 bin/app-lock.sh shared <app> -- node bin/probe.js <app> shared/playwright/checks/U09/K2/k2.js
//   env $L PROBE_RUN=s1 bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U09-stable-3_5_0/K2/k2.js
//   env $L PROBE_RUN=s1 PART=site bin/app-lock.sh exclusive <app> -- node bin/probe.js <app> <the same>
// PART: a comma list; the default is every part the app has but `site` (it ticks a plugin for the whole site):
//   roles    Actors: one account per permission level; the manager levels add, preview, edit and delete a
//            page; a journal with the plugin off                                                {OJS OMP}
//   line     Fields, the line under the boxes: one and two languages under "UI", each interface language,
//            a journal whose primary language is French                                         {OJS OMP}
//   langs    Fields "Title", Rules 10, 12, 13 on the French journal: English alone refused, the list and the
//            page and the preview in each language, a page half in each language                 {OJS OMP}
//   leave    Rules 30, 30b: what was changed × where the caret is × the way out, "Add" and "Edit" {OJS OMP}
//   shapes   "Path" and "Title" at their edges (slashes, digits, capitals, "&")                 {OJS OMP}
//   builtin  Rule 16: static pages at "about" and "search"; an item on a static page's path, then removed {OJS OMP}
//   stale    td37, A12: the plugin unticked, the tab still open: "Add Static Page", "Edit", "Delete" {OJS OMP}
//   effects  Side effects: logs, notifications, tasks, jobs, mail around an add, an edit, a delete {OJS OMP}
//   late     A11: two refusals then a good save; a refusal, the window closed, the next pages   {OJS OMP}
//   file     td40: a submission file's "Edit" window, "Name" of spaces and empty                {OJS OMP}
//   wizard   td40 on the upload window's "Review Details" step                                  {OJS OPS}
//   galley   A11: a galley's "URL Path"                                                        {OJS OPS}
//   formats  A11: a book format's sales rights, market, date, code and "URL Path"               {OMP}
//   assign   A11: "Assign Participant" with nobody chosen
//   token    A11: the plugins' settings windows and the static page window, saved after the account signed
//            in again in another tab (the only refusal those settings windows have)
//   site     A8, Settings 1: the site's Plugins list (admin); leaves the plugin unticked
// State: k2x-state (outFile), one scratch seed per run; RESEED=1 makes a new one. The page objects of the
// Galleys and Publication Formats pages are main's (repo root), which work on this version.
// Facts: k2-<part>-<run>-<app>.json; snapshots <part>-<label>-<run>-<app>.json. Records, asserts nothing.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle, tag, sql, serverLog, outFile} = require('../../../probe');

const ROOT = path.resolve(__dirname, '../../../../../../..');
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/csrfToken=[^&]+/, 'csrfToken=…');
const PDF = {name: 'paper.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n')};

forEachApp(async (app) => {
    const {StaticPagesTab, PluginsTab} = require('../../../pages/CustomContentPages.js');
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    const H = require('../K1/lib');
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const SP = 'staticpagesplugin';
    const STATIC = ['roles', 'line', 'langs', 'leave', 'shapes', 'builtin', 'stale', 'effects', 'late'];
    const ALL = [...(isOPS ? [] : STATIC), ...(isOPS ? [] : ['file']), ...(isOMP ? ['formats'] : ['wizard', 'galley']), 'assign', 'token'];
    const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;

    // ---------------------------------------------------------------- seeds
    const sf = outFile('k2x-state.json');
    let S = fs.existsSync(sf) && !process.env.RESEED ? JSON.parse(fs.readFileSync(sf, 'utf8')) : null;
    if (!S) {
        const t = tag('u09k2');
        S = {t, A: `${t}a`, ids: {}};
        const on = isOPS ? {} : {[SP]: {enabled: true}};
        const levels = {m: 'manager', s: 'sectionEditor', c: isOPS ? 'editorialBoardMember' : 'copyeditor', u: 'author', r: 'reader', ...(isOPS ? {} : {e: 'editor', p: 'productionEditor', v: 'externalReviewer'})};
        S.levels = levels;
        const mk = async (k, spec) => { S[k] = `${t}${k.toLowerCase()}`; S.ids[k] = (await app.api.createContext({tag: S[k], ...spec(S[k])})).contextId; };
        const mgr = (x) => [{username: `${x}m`, roles: ['manager']}];
        await mk('A', (x) => ({context: {supportedLocales: ['en', 'fr_CA']}, plugins: {...on, citationstylelanguageplugin: {enabled: true}, ...(isOJS ? {announcementfeedplugin: {enabled: true}} : {})},
            users: Object.entries(levels).map(([k, r]) => ({username: `${x}${k}`, roles: [r]}))}));
        if (!isOPS) {
            await mk('E', (x) => ({context: {supportedLocales: ['en']}, plugins: on, users: mgr(x)}));
            await mk('F', (x) => ({context: {primaryLocale: 'fr_CA', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, plugins: on, users: mgr(x)}));
            await mk('N', (x) => ({plugins: on, roles: {editor: {permitSettings: false}}, users: [{username: `${x}e`, roles: ['editor']}]}));
            await mk('O', (x) => ({users: mgr(x)}));
            await mk('L', (x) => ({plugins: on, users: mgr(x)}));
            await mk('T', (x) => ({plugins: on, users: mgr(x)}));
            await mk('B', (x) => ({plugins: on, users: [...mgr(x), {username: `${x}r`, roles: ['reader']}]}));
        }
        const sub = await app.api.createSubmission({tag: `${t}sub`, context: S.A, submitter: `${S.A}u`, title: 'K2 submission',
            ...(isOPS ? {} : {files: [{file: 'article.pdf'}]}),
            ...(isOMP ? {publicationFormats: [{name: 'PDF'}]} : {galleys: [{label: 'PDF', file: isOPS ? 'preprint.pdf' : 'article.pdf'}]})});
        S.sub = sub.submissionId || sub.id;
        fs.writeFileSync(sf, JSON.stringify(S, null, 1));
    }
    console.log('[k2x]', app.name, JSON.stringify(S.ids), S.t, 'submission', S.sub);

    // ---------------------------------------------------------------- browsers, facts
    const {page} = await launch(app);
    const {page: vis} = await launch(app);
    let asked = [];
    let answers = [];   // the next answers, in order; then 'accept'
    page.on('dialog', (d) => {
        const a = answers.length ? answers.shift() : 'accept';
        asked.push(`${d.type()}: ${flat(d.message(), 200)} -> ${a}`);
        (a === 'accept' ? d.accept() : d.dismiss()).catch(() => {});
    });
    const took = () => { const a = asked; asked = []; return a; };
    let errs = [];
    page.on('pageerror', (e) => errs.push(flat(e.message, 200)));
    let bad = [];
    page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 170)}`); });
    const log = serverLog(app);
    let part = '';
    const fact = (k, v) => { record(`k2-${part}`, {[k]: v}, {merge: true}); console.log(`[k2x ${app.name} ${part}]`, k, JSON.stringify(v)); };
    const snap = async (p, name, extra = {}) => {
        const s = await screen(p).catch((e) => ({error: String(e.message || e)}));
        record(`${part}-${name}`, {...s, ...extra});
        await shot(p, `${part}-${name}`, {viewport: true}).catch(() => {});
        return s;
    };
    const step = async (name, fn) => {
        try { return await fn(); } catch (e) {
            fact(`ERROR-${name}`, flat(e.stack || e, 900));
            await shot(page, `${part}-error-${name}`, {viewport: true}).catch(() => {});
            return null;
        }
    };
    const as = async (user, ctx) => { await signIn(page, user, {contextPath: ctx}); await idle(page); };
    const url = (ctx, p = '', l = '') => app.url(`/index.php/${ctx}${l ? `/${l}` : ''}${p}`);
    const pub = async (p, address, name) => {
        const r = await p.goto(address).catch((e) => ({status: () => flat(e.message, 100)}));
        await idle(p).catch(() => {});
        const d = await H.readPublic(p).catch(() => ({}));
        const out = {status: r ? r.status() : null, url: d.url, title: d.title, h1: d.h1s, h2: await p.locator('h2').allInnerTexts().catch(() => null), crumbs: d.breadcrumbs, frame: !!(d.header && d.footer), text: flat(d.text || d.body, 200)};
        if (name) await snap(p, name, {read: out});
        return out;
    };
    const topTabs = () => page.evaluate(() => {
        const t = document.querySelector('#plugins-button');
        return t ? [...t.closest('[role="tablist"]').querySelectorAll('[role="tab"]')].map((x) => x.innerText.trim()) : null;
    });

    // ---------------------------------------------------------------- static pages
    const tab = (ctx, locale = 'en') => new StaticPagesTab(page, ctx, {locale});
    const open = async (ctx, locale = 'en') => { const t = tab(ctx, locale); await t.goto(); await sleep(300); return t; };
    const errors = (win) => win.form.locator('label.error:visible, .pkp_form_error:visible').allInnerTexts().then((a) => [...new Set(a.map((x) => flat(x)))]).catch(() => null);
    const type = async (box, text) => { await box.click(); await page.keyboard.press('Control+a'); if (text) await page.keyboard.type(text); else await page.keyboard.press('Delete'); };
    /** "Save", then the window, its messages and the notices 2.5 s on. */
    const save = async (win) => {
        await win.heading.click(); await sleep(300);
        let sent = null;
        const on = async (r) => { if (/update-?static-?page/i.test(r.url())) sent = r.status(); };
        page.on('response', on);
        await win.saveButton.click();
        await idle(page); await sleep(2500);
        page.off('response', on);
        const s = await screen(page);
        const isOpen = await win.form.isVisible().catch(() => false);
        return {sent, open: isOpen, errors: isOpen ? await errors(win) : [], notices: s.notices};
    };
    const add = async (t, {p, title, text}) => {
        const win = await t.addPage();
        if (p !== undefined) await type(win.pathInput, p);
        if (title !== undefined) await type(win.titleInput('en'), title);
        if (text) await win.content('en').type(text);
        const r = await save(win);
        if (r.open) { r.closing = (await leave(win)); }
        return r;
    };
    /** The back arrow; what was asked (answered "OK"). */
    const leave = async (win) => { took(); await win.closeButton.first().click(); await sleep(1000); return {asked: took(), open: await win.form.isVisible().catch(() => false)}; };
    const del = async (t, title) => {
        await (await t.rowControl(title, 'Delete')).click();
        await t.deleteDialog().waitFor({timeout: T}); await sleep(400);
        const said = flat(await t.deleteDialog().innerText());
        await t.deleteDialogButton('OK').click();
        await idle(page); await sleep(1200);
        return {said, notices: (await screen(page)).notices, rows: await t.rowCells()};
    };
    const preview = async (press, name) => {
        const [p] = await Promise.all([page.context().waitForEvent('page', {timeout: 10_000}).catch(() => null), press()]);
        if (!p) return {tab: false, notices: (await screen(page)).notices};
        await p.waitForLoadState('load').catch(() => {}); await sleep(2000);
        const d = await H.readPublic(p).catch(() => ({}));
        const out = {address: p.url(), title: d.title, h1: d.h1s, h2: await p.locator('h2').allInnerTexts().catch(() => null), crumbs: d.breadcrumbs, frame: !!(d.header && d.footer), text: flat(d.text, 200)};
        if (name) await snap(p, name, {read: out});
        await p.close();
        return out;
    };
    // the same window in any interface language and with any primary language
    const spForm = () => page.locator('form#staticPageForm:visible').first();
    const openAnyAdd = async () => {
        await page.locator('#staticPageGridContainer .pkp_controllers_grid a.pkp_linkaction_addStaticPage, #staticPageGridContainer .pkp_controllers_grid .actions a').first().click();
        await spForm().locator('input[name="path"]').waitFor({timeout: T}); await idle(page); await sleep(1200);
    };
    const fillAny = async ({p, titles = {}, texts = {}}, first) => {
        const f = spForm();
        await type(f.locator('input[name="path"]'), p);
        for (const l of [first, ...Object.keys(titles).filter((x) => x !== first)]) {
            await f.locator(`input[name="title[${first}]"]`).click(); await sleep(300);
            if (titles[l]) await type(f.locator(`input[name="title[${l}]"]`), titles[l]);
        }
        const area = async (l) => page.locator(`[id="${await f.locator(`textarea[name="content[${l}]"]`).getAttribute('id')}_ifr"]`);
        for (const l of [first, ...Object.keys(texts).filter((x) => x !== first)]) {
            await (await area(first)).contentFrame().locator('body').click(); await sleep(500);
            if (texts[l]) { await (await area(l)).contentFrame().locator('body').click(); await page.keyboard.type(texts[l]); }
        }
        await f.locator('input[name="path"]').click(); await sleep(500);
    };
    const saveAny = async () => {
        await page.locator('form#staticPageForm:visible .submitFormButton').first().click();
        await idle(page); await sleep(2000);
        const isOpen = (await spForm().count()) > 0;
        return {open: isOpen, errors: isOpen ? (await spForm().locator('label.error:visible').allInnerTexts()).map((x) => flat(x)) : [], notices: (await screen(page)).notices};
    };
    const dropAny = async () => { if (await spForm().count()) { await page.locator('[role="dialog"]:visible').filter({has: page.locator('form#staticPageForm')}).last().locator('button.DialogClose, button').filter({hasText: /Close|Fermer/}).first().click().catch(() => {}); await sleep(1000); } };

    // ---------------------------------------------------------------- the submission's windows
    const labels = {publicationGroup: isOPS ? 'Preprint' : 'Publication'};
    const frame = () => new WorkflowPage(page, S.A, {labels});
    const openPage = async (label) => {
        const f = frame();
        await f.gotoEditorial(S.sub); await idle(page);
        const link = f.menuLink(label);
        if (!(await link.last().isVisible().catch(() => false))) await f.publicationGroup().click();
        await link.last().click(); await idle(page); await sleep(800);
        return f;
    };
    /** Do `fn`, then the notices shown in the next 2.5 s. */
    const noticed = async (fn) => { await screen(page); const r = await fn(); await idle(page).catch(() => {}); await sleep(2500); return {...(r && typeof r === 'object' ? r : {}), notices: (await screen(page)).notices}; };
    const topDialog = () => page.locator('[role="dialog"]:visible').last();
    const messages = (root) => root.locator('label.error:visible, .error:visible, .pkp_form_error:visible').allInnerTexts().then((a) => [...new Set(a.map((x) => flat(x)).filter(Boolean))]).catch(() => null);

    const parts = {
        // ============================================================ Actors
        async roles() {
            for (const k of ['m', 'e', 'p', 'admin']) await step(k, async () => {
                await as(k === 'admin' ? 'admin' : `${S.A}${k}`, S.A);
                const t = await open(S.A);
                const o = {tabs: await topTabs()};
                await snap(page, `${k}-tab`);
                const name = `Page by ${k}`;
                const win = await t.addPage();
                await type(win.pathInput, `by-${k}`); await type(win.titleInput('en'), name); await win.content('en').type('Text one.');
                await snap(page, `${k}-window`);
                o.preview = await preview(async () => { await win.pathInput.click(); await win.previewButton.click(); }, `${k}-preview`);
                o.saved = await save(win);
                o.read = await pub(vis, url(S.A, `/by-${k}`), `${k}-page`);
                const w2 = await t.editPage(name);
                o.editHeading = flat(await w2.heading.innerText());
                await type(w2.titleInput('en'), `${name} edited`);
                o.edited = await save(w2);
                o.rows = await t.rowCells();
                o.readEdited = await pub(vis, url(S.A, `/by-${k}`));
                o.deleted = await del(t, `${name} edited`);
                o.readDeleted = await pub(vis, url(S.A, `/by-${k}`));
                o.dialogs = took();
                fact(k, o);
            });
            for (const [k, user, ctx] of [...['s', 'c', 'u', 'v', 'r'].map((x) => [x, `${S.A}${x}`, S.A]), ['nosettings', `${S.N}e`, S.N]]) await step(k, async () => {
                await as(user, ctx);
                const r = await page.goto(url(ctx, '/management/settings/website#staticPages', 'en'));
                await idle(page);
                const s = await snap(page, `${k}-settings`);
                fact(k, {status: r.status(), url: rel(page.url()), text: flat(s.text && (s.text.main || s.text.body), 200), tab: await page.locator('#staticPages-button').count(), settingsInMenu: await page.getByRole('navigation').getByText('Settings', {exact: true}).count()});
            });
            await step('off', async () => {
                await as(`${S.O}m`, S.O);
                await page.goto(url(S.O, '/management/settings/website', 'en')); await idle(page);
                await snap(page, 'off-website');
                fact('off', {tabs: await topTabs()});
            });
        },
        // ============================================================ Fields: the line
        async line() {
            for (const [k, ctx, locales] of [['one-language', S.E, ['']], ['two-languages', S.A, ['en', 'fr_CA']], ['french-primary', S.F, ['', 'en', 'fr_CA']]]) {
                await as(`${ctx}m`, ctx);
                for (const l of locales) await step(`${k}-${l || 'plain'}`, async () => {
                    await open(ctx, l);
                    await openAnyAdd();
                    const text = flat(await spForm().innerText(), 900);
                    const o = {url: rel(page.url()), line: (text.match(/(This page will be accessible|Cette page (sera|est)).*?(functions\.|importantes\.|$)/) || [text])[0], text,
                        boxes: await spForm().locator('input[name], textarea[name]').evaluateAll((e) => e.filter((x) => x.type !== 'hidden').map((x) => `${x.name}${x.maxLength > 0 ? ` max ${x.maxLength}` : ''}${x.offsetParent ? '' : ' (hidden)'}`))};
                    await snap(page, `${k}-${l || 'plain'}`);
                    await dropAny();
                    fact(`${k}-${l || 'plain'}`, o);
                });
            }
            await page.goto(url(S.A, '/management/settings/website', 'en')).catch(() => {});
        },
        // ============================================================ Fields "Title", Rules 10, 12, 13 (primary language French)
        async langs() {
            await as(`${S.F}m`, S.F);
            const cases = [
                ['fr-only', {p: 'fr-only', titles: {fr_CA: 'Titre seul'}, texts: {fr_CA: 'Texte seul'}}],
                ['en-only', {p: 'en-only', titles: {en: 'English only'}, texts: {en: 'English text'}}],
                ['both', {p: 'both', titles: {fr_CA: 'Les deux', en: 'Both'}, texts: {fr_CA: 'Texte FR', en: 'Text EN'}}],
                ['half', {p: 'half', titles: {fr_CA: 'Titre moitié'}, texts: {fr_CA: 'Texte moitié', en: 'Half text EN'}}],
                ['half-title', {p: 'half-title', titles: {fr_CA: 'Titre plein', en: 'Full title EN'}, texts: {fr_CA: 'Texte plein'}}],
            ];
            for (const ui of ['en', 'fr_CA']) await step(`preview-${ui}`, async () => {
                const o = {};
                for (const [k, v] of cases) {
                    await open(S.F, ui); await openAnyAdd(); await fillAny(v, 'fr_CA');
                    o[k] = await preview(() => page.locator('#previewButton:visible').click(), `preview-${ui}-${k}`);
                    await dropAny();
                }
                await open(S.F, ui); await openAnyAdd();
                o.nothing = await preview(() => page.locator('#previewButton:visible').click(), `preview-${ui}-nothing`);
                await dropAny();
                o.dialogs = took();
                fact(`preview-${ui}`, o);
            });
            for (const [k, v] of cases) await step(k, async () => {
                await open(S.F, 'en'); await openAnyAdd(); await fillAny(v, 'fr_CA');
                const r = await saveAny();
                await snap(page, `saved-${k}`);
                await dropAny();
                fact(k, r);
            });
            await step('refused-fr-ui', async () => {
                await open(S.F, 'fr_CA'); await openAnyAdd(); await fillAny({p: 'a b', titles: {fr_CA: 'X'}}, 'fr_CA');
                const o = {badPath: await saveAny()};
                await snap(page, 'refused-fr-ui');
                await dropAny();
                fact('refused-fr-ui', o);
            });
            for (const ui of ['en', 'fr_CA']) await step(`list-${ui}`, async () => {
                const t = await open(S.F, ui);
                await snap(page, `list-${ui}`);
                fact(`list-${ui}`, {tabs: await topTabs(), columns: await t.columnHeaders.allInnerTexts(), rows: await t.rowCells(), grid: flat(await t.grid.innerText(), 400)});
            });
            for (const l of ['en', 'fr_CA']) await step(`read-${l}`, async () => {
                const o = {};
                for (const [k] of cases) o[k] = await pub(vis, url(S.F, `/${k}`, l), `read-${l}-${k}`);
                fact(`read-${l}`, o);
            });
            await page.goto(url(S.F, '/management/settings/website', 'en')).catch(() => {});
        },
        // ============================================================ Rules 30, 30b
        async leave() {
            await as(`${S.L}m`, S.L);
            let t = await open(S.L);
            fact('saved', (await t.rowCells()).length ? 'already there' : await add(t, {p: 'saved', title: 'Saved', text: 'Saved text.'}));
            // [window, changed, caret, way out, first answer]
            const C = [];
            for (const w of ['add', 'edit']) {
                for (const x of ['back', 'escape', 'shade', 'goto']) C.push([w, 'none', 'head', x]);
                for (const f of ['title', 'path']) for (const c of ['head', 'caret']) for (const x of ['back', 'escape', 'shade', 'goto', ...(f === 'title' ? ['reload'] : [])]) {
                    if (w === 'edit' && f === 'path' && x === 'shade') continue;
                    C.push([w, f, c, x]);
                }
                for (const c of ['head', 'caret']) for (const x of ['back', 'escape', 'shade', 'goto', 'reload']) C.push([w, 'content', c, x]);
                for (const x of ['back', 'escape', 'shade', 'goto']) C.push([w, 'refused', 'head', x]);
                C.push([w, 'refused-again', 'head', 'back']);
            }
            const only = process.env.CASES ? process.env.CASES.split(',') : null;
            for (const [w, change, caret, exit] of C) {
                const k = `${w}-${change}-${caret}-${exit}`;
                if (only && !only.includes(k)) continue;
                await step(k, async () => {
                    t = await open(S.L);
                    const win = w === 'add' ? await t.addPage() : await t.editPage('Saved');
                    const end = async (box) => { await box.click(); await page.keyboard.press('End'); await page.keyboard.type('x'); };
                    if (change === 'title') await end(win.titleInput('en'));
                    if (change === 'path') await end(win.pathInput);
                    if (change === 'content') await win.content('en').type(' Lost words');
                    if (change.startsWith('refused')) {
                        await type(win.pathInput, 'bad path'); await type(win.titleInput('en'), 'Refused'); await win.content('en').type(' Refused words');
                        await save(win);
                        await win.content('en').ready().catch(() => {});
                        if (change === 'refused-again') await end(win.titleInput('en'));
                    }
                    if (caret === 'head') await win.heading.click();
                    await sleep(400);
                    const o = {focus: await page.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName.toLowerCase()} ${a.name || ''}`.trim() : null; }), tries: []};
                    took();
                    if (change === 'title' && caret === 'head') await snap(page, `${k}-1`);
                    const go = {
                        back: () => win.closeButton.first().click(),
                        escape: () => page.keyboard.press('Escape'),
                        shade: () => page.locator('.DialogOverlay').last().click({position: {x: 10, y: 450}}),
                        goto: () => page.goto(url(S.L, '/management/settings/context', 'en')).catch(() => {}),
                        reload: () => page.reload().catch(() => {}),
                    }[exit];
                    for (const a of ['dismiss', 'accept']) {
                        answers = [a];
                        await go(); await sleep(1300); await idle(page).catch(() => {});
                        const isOpen = await win.form.isVisible().catch(() => false);
                        const q = took();
                        const r = {answer: a, asked: q, open: isOpen, at: rel(page.url())};
                        if (isOpen) r.kept = {path: await win.pathInput.inputValue(), title: await win.titleInput('en').inputValue(), text: flat(await win.content('en').text())};
                        o.tries.push(r);
                        if (!isOpen || !q.length) break;
                    }
                    answers = [];
                    await snap(page, `${k}-2`);
                    t = await open(S.L);
                    o.rows = await t.rowCells();
                    if (w === 'edit') {
                        const w2 = await t.editPage('Saved').catch(() => null);
                        if (w2) o.stored = {path: await w2.pathInput.inputValue(), title: await w2.titleInput('en').inputValue(), text: flat(await w2.content('en').text())};
                    }
                    fact(k, o);
                });
            }
        },
        // ============================================================ Fields: the edges of "Path" and "Title"
        async shapes() {
            await as(`${S.E}m`, S.E);
            const t = await open(S.E);
            const P = ['about-us', 'About-Us', 'about-us', '0', '2026', '-', '_x', '/lead', 'trail/', 'a//b', '..', 'a+b', 'a%20b', 'a?b', 'index', 'login'];
            const o = [];
            for (const p of P) await step(`path ${p}`, async () => {
                const r = await add(t, {p, title: `T ${p}`, text: `Text of ${p}`});
                const row = {path: p, sent: r.sent, stays: r.open, errors: r.errors, notices: r.notices, closing: r.closing};
                if (!r.open) { row.page = await pub(vis, url(S.E, `/${p}`)); }
                o.push(row);
            });
            fact('paths', o);
            fact('rows', await t.rowCells());
            await snap(page, 'list');
            // a page saved again under its own path; its path changed: the old address, the new one
            await step('own path', async () => {
                const w = await t.editPage('T about-us');
                const r1 = await save(w);
                const w2 = await t.editPage('T about-us');
                await type(w2.pathInput, 'moved');
                const r2 = await save(w2);
                fact('own-path', {again: r1, moved: r2, rows: await t.rowCells(), old: await pub(vis, url(S.E, '/about-us'), 'old-address'), new: await pub(vis, url(S.E, '/moved'), 'new-address')});
            });
            await step('titles', async () => {
                const r = {amp: await add(t, {p: 'amp', title: 'Fees & <i>Charges</i> "2026"', text: 'x'}), spaces: await add(t, {p: 'spaces', title: '   ', text: 'Spaces text'})};
                const w = await t.addPage();
                await win255(w);
                r.long = {kept: (await w.titleInput('en').inputValue()).length, saved: await save(w)};
                r.rows = await t.rowCells();
                r.page = await pub(vis, url(S.E, '/amp'), 'amp-page');
                r.spacesPage = await pub(vis, url(S.E, '/spaces'), 'spaces-page');
                r.longPage = (await pub(vis, url(S.E, '/long-title'), 'long-page')).h2;
                await snap(page, 'titles-list');
                fact('titles', r);
            });
        },
        // ============================================================ Rule 16
        async builtin() {
            await as(`${S.B}m`, S.B);
            let t = await open(S.B);
            const o = {before: {about: await pub(vis, url(S.B, '/about')), search: await pub(vis, url(S.B, '/search'))}};
            o.add = [await add(t, {p: 'about', title: 'Static about', text: 'Our about.'}), await add(t, {p: 'search', title: 'Static search', text: 'Our search.'})];
            const reads = async (p, who) => {
                const r = {};
                for (const a of ['about', 'search', 'search/search', 'about/contact', 'about/editorialMasthead', 'about/submissions']) r[a] = await pub(p, url(S.B, `/${a}`), `${who}-${a.replace('/', '-')}`);
                // the header's own links
                await p.goto(url(S.B)); await idle(p);
                r.links = await p.locator('header a, .pkp_structure_head a').evaluateAll((e) => e.filter((x) => /\/(about|search)$/.test(x.href)).map((x) => `${x.textContent.replace(/\s+/g, ' ').trim()} -> ${x.pathname}`));
                const s = p.locator('.pkp_navigation_search_wrapper a, a.pkp_search').first();
                if (await s.count()) { await s.click(); await idle(p); const d = await H.readPublic(p); r.searchFollowed = {url: d.url, title: d.title}; }
                return r;
            };
            await signOut(vis).catch(() => {});
            o.signedOut = await reads(vis, 'anon');
            await signIn(vis, `${S.B}r`, {contextPath: S.B}); o.reader = await reads(vis, 'reader'); await signOut(vis);
            o.manager = {about: await pub(page, url(S.B, '/about')), search: await pub(page, url(S.B, '/search'))};
            fact('built-in', o);
            // an item takes a static page's path, then goes
            await step('dual', async () => {
                const d = {};
                t = await open(S.B);
                d.static = await add(t, {p: 'dual', title: 'Dual static', text: 'Static text.'});
                d.alone = await pub(vis, url(S.B, '/dual'));
                d.item = await H.addItem(page, app, S.B, {title: 'Dual item', path: 'dual', text: 'Item text.'});
                d.both = await pub(vis, url(S.B, '/dual'), 'dual-both');
                d.removed = await H.removeItem(page, 'Dual item');
                d.after = await pub(vis, url(S.B, '/dual'), 'dual-after');
                t = await open(S.B);
                d.listLink = await t.pathLink('Dual static').getAttribute('target');
                fact('dual', d);
            });
            t = await open(S.B);
            o.deleted = [await del(t, 'Static about'), await del(t, 'Static search')];
            fact('after-delete', {about: await pub(vis, url(S.B, '/about')), search: await pub(vis, url(S.B, '/search')), said: o.deleted.map((x) => x.notices)});
        },
        // ============================================================ td37, A12
        async stale() {
            await as(`${S.T}m`, S.T);
            const pt = new PluginsTab(page, S.T, {locale: 'en'});
            await pt.goto();
            if (!(await pt.enabledBox(SP).isChecked())) { await pt.enable(SP); }
            let t = await open(S.T);
            if (!(await t.rowCells()).length) await add(t, {p: 'kept', title: 'Kept', text: 'Kept text.'});
            const o = {before: await t.rowCells(), pageBefore: await pub(vis, url(S.T, '/kept'))};
            await pt.goto();
            bad = [];
            o.question = await noticed(async () => ({said: await pt.disable(SP)}));
            await snap(page, 'unticked');
            o.tabs = await topTabs();
            o.linksAfterUntick = await pt.row(SP).locator('a.show_extras').count();
            t = tab(S.T, 'en');
            await t.tabButton.click(); await idle(page); await sleep(800);
            o.rows = await t.rowCells();
            await snap(page, 'tab-still-there');
            o.pageOff = await pub(vis, url(S.T, '/kept'), 'page-off');
            const press = async (name, fn) => {
                bad = []; errs = [];
                const from = log.mark();
                await fn(); await sleep(2500); await idle(page).catch(() => {});
                const dialogs = await page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').evaluateAll((e) => e.map((d) => d.innerText.replace(/\s+/g, ' ').trim().slice(0, 300)));
                const s = await snap(page, name, {dialogs});
                const r = {dialogs, answers: bad.slice(), scriptErrors: errs.slice(), notices: s.notices, log: log.since(from, {only: `/${S.T}/`}).map((x) => flat(x, 260)).slice(0, 8)};
                const ok = page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').filter({hasText: 'unexpected error'}).last().getByRole('button', {name: 'OK', exact: true});
                if (await ok.count()) { await ok.click(); await sleep(900); }
                r.afterOk = await page.locator('[role="dialog"]:visible').evaluateAll((e) => e.map((d) => ({text: d.innerText.replace(/\s+/g, ' ').trim().slice(0, 200), buttons: [...d.querySelectorAll('button')].map((b) => b.innerText.trim())})));
                await snap(page, `${name}-ok`);
                return r;
            };
            for (const [k, fn] of [['add', () => t.addLink.click()], ['edit', async () => (await t.rowControl('Kept', 'Edit')).click()], ['delete', async () => {
                await (await t.rowControl('Kept', 'Delete')).click(); await t.deleteDialog().waitFor({timeout: T}); await sleep(300); await t.deleteDialogButton('OK').click();
            }]]) await step(k, async () => {
                if (k !== 'add') {
                    // a fresh page with the plugin on, unticked again, for each control
                    await pt.goto(); await pt.enable(SP); await pt.goto(); await pt.disable(SP); await t.tabButton.click(); await idle(page); await sleep(500);
                }
                fact(`press-${k}`, await press(`stale-${k}`, fn));
            });
            await page.reload(); await idle(page);
            o.tabsReloaded = await topTabs();
            await pt.goto();
            o.tick = await noticed(async () => ({status: await pt.enable(SP)}));
            o.tabsAtOnce = await topTabs();
            o.linksAtOnce = (await (await pt.openControls(SP)).getByRole('link').allInnerTexts()).map((x) => flat(x));
            t = await open(S.T);
            o.tabsNext = await topTabs();
            o.rowsBack = await t.rowCells();
            o.pageBack = await pub(vis, url(S.T, '/kept'), 'page-back');
            // the "Disable" question refused
            await pt.goto();
            await pt.enabledBox(SP).click();
            const ask = page.locator('[role="dialog"]:visible').filter({hasText: 'Are you sure you want to disable'}).last();
            await ask.waitFor({timeout: T});
            await ask.getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(1200);
            o.cancelled = {ticked: await pt.enabledBox(SP).isChecked(), pageStill: (await pub(vis, url(S.T, '/kept'))).status};
            fact('stale', o);
        },
        // ============================================================ Side effects 1
        async effects() {
            await as(`${S.T}m`, S.T);
            const uid = sql(app, `select user_id from users where username='${S.T}m'`).trim();
            const cid = S.ids.T;
            const count = (q) => { try { return sql(app, q).trim(); } catch (e) { return flat(e.message, 80); } };
            const counts = async () => ({
                mail: await Promise.all([`${S.T}m@mail.test`, 'admin@mail.test'].map((to) => app.mail.count({to}))),
                notifications: count(`select count(*) from notifications where context_id=${cid} or user_id=${uid}`),
                notificationsAll: count(`select count(*) from notifications where context_id=${cid}`),
                eventLog: count(`select count(*) from event_log where user_id=${uid}`),
                emailLog: count(`select count(*) from email_log where sender_id=${uid}`),
                discussions: count(`select count(*) from query_participants where user_id=${uid}`),
                jobs: count('select count(*) from jobs'),
            });
            const t = await open(S.T);
            const o = {before: await counts()};
            o.add = await add(t, {p: 'effects', title: 'Effects', text: 'x'}); o.afterAdd = await counts();
            const w = await t.editPage('Effects'); await type(w.titleInput('en'), 'Effects two'); o.edit = await save(w); o.afterEdit = await counts();
            o.delete = await del(t, 'Effects two'); o.afterDelete = await counts();
            await page.goto(url(S.T, '/dashboard/editorial', 'en')); await idle(page); await sleep(800);
            const s = await snap(page, 'dashboard-after');
            o.dashboard = {notices: s.notices, tasks: await page.getByRole('button', {name: /^Tasks/}).first().innerText().then((x) => flat(x)).catch(() => null)};
            fact('effects', o);
        },
        // ============================================================ A11: the static page window
        async late() {
            await as(`${S.L}m`, S.L);
            const t = await open(S.L);
            const id = S.t.slice(-4);
            const n = Date.now() % 10000;
            await step('two-refusals', async () => {
                const w = await t.addPage();
                await type(w.pathInput, 'bad path'); await type(w.titleInput('en'), `Late ${id}${n}`);
                const o = {first: await save(w)};
                await type(w.pathInput, 'saved'); o.second = await save(w);
                await snap(page, 'refused');
                await type(w.pathInput, `late-${n}`); o.good = await save(w);
                await snap(page, 'saved-after-refusals');
                o.rows = await t.rowCells();
                fact('two-refusals', o);
            });
            await step('closed', async () => {
                const w = await t.addPage();
                await type(w.pathInput, 'saved'); await type(w.titleInput('en'), 'Second');
                const o = {refused: await save(w)};
                o.closed = await noticed(() => leave(w));
                o.dashboard = await noticed(async () => { await page.goto(url(S.L, '/dashboard/editorial', 'en')); return {url: rel(page.url())}; });
                await snap(page, 'dashboard');
                o.next = await noticed(async () => { await page.goto(url(S.L, '/management/settings/website', 'en')); });
                fact('closed', o);
            });
            await step('browser-refusal', async () => {
                const t2 = await open(S.L);
                const w = await t2.addPage();
                await type(w.titleInput('en'), 'No path');
                const o = {refused: await save(w)};
                await type(w.pathInput, `nopath-${n}`); o.good = await save(w);
                fact('browser-refusal', o);
            });
        },
        // ============================================================ td40: a submission file's "Edit"
        async file() {
            const {FileList} = require('../../../pages/SubmissionFilesPages.js');
            await as(`${S.A}m`, S.A);
            const f = frame();
            await f.gotoEditorial(S.sub); await idle(page); await sleep(1000);
            const list = new FileList(page, f, 'Submission Files');
            await snap(page, 'workflow');
            const win = () => page.locator('[role="dialog"]:visible').filter({has: page.locator('form[id^="metadataForm"]')}).last();
            const box = () => win().locator('input[name="name[en]"], input[name="name"]').first();
            const openEdit = async () => { const row = list.rows().first(); o.menu = await list.menuEntries(row); await list.choose(row, 'Edit'); await box().waitFor({timeout: T}); await idle(page); await sleep(600); };
            const press = async (name) => {
                let sent = null;
                const on = (r) => { if (/save-metadata/.test(r.url())) sent = r.status(); };
                page.on('response', on);
                const r = await noticed(async () => { await win().getByRole('button', {name: 'Save', exact: true}).click(); });
                page.off('response', on);
                const isOpen = (await win().count()) > 0;
                const s = await snap(page, name);
                return {sent, notices: r.notices, open: isOpen, value: isOpen ? await box().inputValue() : null, messages: isOpen ? await messages(win()) : [], text: isOpen ? flat(await win().innerText(), 400) : null, later: s.notices};
            };
            const o = {names: await list.names()};
            await openEdit();
            o.heading = flat(await win().locator('h1').first().innerText()); o.arrives = await box().inputValue();
            await snap(page, 'edit-window');
            await type(box(), '   '); await win().locator('h1').first().click(); o.spaces = await press('spaces');
            if (o.spaces.open) { await type(box(), `renamed-${S.t.slice(-4)}.pdf`); await win().locator('h1').first().click(); o.good = await press('good'); }
            o.namesAfter = await list.names();
            await openEdit();
            await type(box(), ''); await win().locator('h1').first().click(); o.empty = await press('empty');
            if (o.empty.open) { await type(box(), 'renamed-again.pdf'); await win().locator('h1').first().click(); o.good2 = await press('good-after-empty'); }
            await page.goto(url(S.A, '/dashboard/editorial', 'en')); await idle(page); await sleep(1500);
            o.nextPage = (await screen(page)).notices;
            // refused, then the window closed
            await f.gotoEditorial(S.sub); await idle(page); await sleep(800);
            await openEdit(); await type(box(), '   '); await win().locator('h1').first().click(); o.spaces2 = await press('spaces-2');
            took();
            o.cancel = await noticed(async () => { await win().getByRole('button', {name: 'Cancel', exact: true}).or(win().getByRole('link', {name: 'Cancel', exact: true})).first().click(); });
            o.cancel.asked = took();
            o.reload = await noticed(async () => { await page.reload(); });
            fact('file', o);
        },
        // ============================================================ td40 on the upload window
        async wizard() {
            const {GalleyManager} = require(path.join(ROOT, 'shared/playwright/pages/GalleysPages.js'));
            await as(`${S.A}m`, S.A);
            const g = new GalleyManager(page, await openPage('Galleys'));
            const add1 = await g.openCreate();
            await add1.type(add1.labelBox(), `W${Date.now() % 1000}`);
            await add1.saveButton().click(); await idle(page);
            const {UploadWizard} = require('../../../pages/SubmissionFilesPages.js');
            const w = new UploadWizard(page, 'Upload a File Ready for Publication');
            await w.expectOpen();
            await w.componentSelect().selectOption({index: 1});
            await w.attach(PDF, PDF.name);
            await w.continueButton().click(); await sleep(1500); await idle(page);
            const d = w.dialog();
            const box = () => d.locator('input[name="name[en]"], input[name="name"]').first();
            await box().waitFor({timeout: T});
            await snap(page, 'step-2');
            const press = async (name) => {
                const r = await noticed(async () => { await w.continueButton().click(); });
                await snap(page, name);
                return {notices: r.notices, step: await d.locator('[role="tab"][aria-selected="true"]').innerText().then((x) => flat(x)).catch(() => null), value: await box().inputValue({timeout: 1000}).catch(() => null), messages: await messages(d)};
            };
            const o = {arrives: await box().inputValue()};
            await type(box(), '   '); await d.locator('h1').first().click(); o.spaces = await press('spaces');
            await type(box(), 'good.pdf').catch((e) => { o.stopped = flat(e.message, 200); }); await d.locator('h1').first().click(); o.good = await press('good');
            fact('wizard', o);
        },
        // ============================================================ A11: a galley's "URL Path"
        async galley() {
            const {GalleyManager} = require(path.join(ROOT, 'shared/playwright/pages/GalleysPages.js'));
            await as(`${S.A}m`, S.A);
            const g = new GalleyManager(page, await openPage('Galleys'));
            await g.expectLoaded();
            const n = Date.now() % 100000;
            const openIt = async () => { await g.openMenu('PDF'); await g.choose('Edit'); await page.locator('form[id$="GalleyForm"] input[name="urlPath"]').waitFor({timeout: T}); await idle(page); await sleep(500); return topDialog(); };
            const press = async (value, name) => {
                await type(topDialog().locator('input[name="urlPath"]'), value); await topDialog().locator('h1').first().click();
                const r = await noticed(async () => { await topDialog().locator('form[id$="GalleyForm"]').getByRole('button', {name: 'Save', exact: true}).last().click(); });
                const isOpen = (await page.locator('form[id$="GalleyForm"]:visible').count()) > 0;
                await snap(page, name);
                return {typed: value, notices: r.notices, open: isOpen, messages: isOpen ? await messages(topDialog()) : []};
            };
            const o = {};
            await openIt(); o.heading = flat(await topDialog().locator('h1').first().innerText());
            o.number = await press('123', 'number'); o.space = await press('my galley', 'space'); o.good = await press(`good-${n}`, 'good');
            await openIt(); o.number2 = await press('123', 'number-2');
            took();
            o.cancel = await noticed(async () => { await topDialog().getByRole('link', {name: 'Cancel', exact: true}).or(topDialog().getByRole('button', {name: 'Cancel', exact: true})).first().click(); });
            o.cancel.asked = took();
            o.reload = await noticed(async () => { await page.reload(); });
            o.reloadAgain = await noticed(async () => { await page.reload(); });
            await sleep(500);
            const g2 = new GalleyManager(page, await openPage('Galleys')); await g2.expectLoaded();
            await g2.openMenu('PDF'); await g2.choose('Edit'); await page.locator('form[id$="GalleyForm"] input[name="urlPath"]').waitFor({timeout: T}); await idle(page); await sleep(500);
            o.control = await press(`control-${n}`, 'control');
            fact('galley', o);
        },
        // ============================================================ A11: a book format's windows {OMP}
        async formats() {
            const {PublicationFormatsPage} = require(path.join(ROOT, 'apps/omp/playwright/pages/PublicationFormatPages.js'));
            const X = require(path.join(ROOT, 'apps/omp/playwright/pages/OnixPages.js'));
            await as(`${S.A}m`, S.A);
            const pf = new PublicationFormatsPage(page, S.A);
            const n = Date.now() % 100000;
            await openPage('Publication Formats'); await pf.expectLoaded();
            const winState = async (id) => {
                const f = page.locator(`form#${id}:visible`);
                if (!(await f.count())) return {open: false};
                return {open: true, messages: await messages(f), values: await f.locator('input[type="text"]').evaluateAll((e) => e.map((x) => `${x.name}=${x.value}`))};
            };
            const press = async (id, button, name) => {
                const r = await noticed(async () => { await button.click(); });
                await snap(page, name);
                return {notices: r.notices, ...(await winState(id))};
            };
            await step('url-path', async () => {
                const win = await pf.openEdit('PDF');
                const o = {};
                const id = await win.urlPathBox().evaluate((e) => e.form.id);
                for (const [k, v] of [['space', 'my pdf'], ['slash', 'a/b'], ['good', `print-${n}`]]) { await win.type(win.urlPathBox(), v); o[k] = await press(id, win.okButton(), `url-path-${k}`); }
                const w2 = await pf.openEdit('PDF'); await w2.type(w2.urlPathBox(), `control-${n}`); o.control = await press(await w2.urlPathBox().evaluate((e) => e.form.id), w2.okButton(), 'url-path-control');
                fact('url-path', o);
            });
            const meta = await (await pf.openEdit('PDF')).openMetadata();
            await snap(page, 'metadata');
            const idOf = (w) => w.form().evaluate((e) => e.id);
            await step('rights', async () => {
                const o = {rows: await meta.listRows('salesRightsGridContainer').count()};
                if (!o.rows) { const w = await X.openAddSalesRights(meta); await w.rowBox().check(); o.first = await press(await idOf(w), w.okButton(), 'rights-first'); }
                const w = await X.openAddSalesRights(meta); await w.rowBox().check();
                const id = await idOf(w);
                o.second = await press(id, w.okButton(), 'rights-second');
                o.cancel = await noticed(async () => { await w.cancelLink().click(); });
                o.rowsAfter = await meta.listRows('salesRightsGridContainer').count();
                fact('rights', o);
            });
            await step('market', async () => {
                const w = await X.openAddMarket(meta); const id = await idOf(w); const o = {};
                await w.dateBox().fill(' '); await w.priceBox().fill('25'); o.dateSpace = await press(id, w.okButton(), 'market-date-space');
                await w.dateBox().fill('20261001'); await w.priceBox().fill(' '); o.priceSpace = await press(id, w.okButton(), 'market-price-space');
                await w.priceBox().fill('25'); o.good = await press(id, w.okButton(), 'market-good');
                o.rows = await meta.listRows('marketsGridContainer').count();
                fact('market', o);
            });
            await step('date', async () => {
                const w = await meta.openAddDate(); const id = 'addPubDateForm'; const o = {format: await w.formatList().locator('option:checked').textContent()};
                await w.dateBox().fill('2026'); o.short = await press(id, w.okButton(), 'date-short');
                await w.dateBox().fill('20261001'); o.good = await press(id, w.okButton(), 'date-good');
                fact('date', o);
            });
            await step('code', async () => {
                const w = await meta.openAddCode(); const id = 'addIdentificationCodeForm'; const o = {};
                await w.valueBox().fill(' '); o.space = await press(id, w.okButton(), 'code-space');
                await w.valueBox().fill(`c${n}`); o.good = await press(id, w.okButton(), 'code-good');
                fact('code', o);
            });
        },
        // ============================================================ A11: "Assign Participant"
        async assign() {
            await as(`${S.A}m`, S.A);
            const f = frame();
            await f.gotoEditorial(S.sub, isOPS ? {menuKey: 'workflow_5'} : {}); await idle(page); await sleep(1000);
            await f.dialog().locator('button').filter({hasText: /^\s*Assign\s*$/}).first().click();
            const d = page.locator('[role="dialog"]:visible').filter({has: page.locator('select[name="filterUserGroupId"]')}).last();
            await d.locator('select[name="filterUserGroupId"]').waitFor({timeout: T}); await idle(page); await sleep(800);
            const o = {heading: flat(await d.locator('h1').first().innerText())};
            await snap(page, 'window');
            const ok = () => d.getByRole('button', {name: 'OK', exact: true}).last();
            const r = await noticed(async () => { await ok().click(); });
            await snap(page, 'nobody');
            o.nobody = {notices: r.notices, open: await d.isVisible(), messages: await messages(d)};
            o.reload = await noticed(async () => { await page.reload(); });
            o.asked = took();
            fact('assign', o);
        },
        // ============================================================ A11: a refusal of an old session
        async token() {
            const me = `${S.A}m`;
            await as(me, S.A);
            const again = async () => {
                const p2 = await page.context().newPage();
                await signIn(p2, me, {contextPath: S.A}); await idle(p2); await p2.close();
            };
            const plugins = async (id, link = 'Settings') => {
                const pt = new PluginsTab(page, S.A, {locale: 'en'});
                await pt.goto();
                if (!(await pt.enabledBox(id).isChecked())) await pt.enable(id);
                const c = await pt.openControls(id);
                await pt.controlLink(c, link).click();
            };
            const C = {
                csl: [() => plugins('citationstylelanguageplugin'), 'input[name="publisherLocation"]'],
                ...(isOJS ? {feed: [() => plugins('announcementfeedplugin'), 'input[name="recentItems"]'],
                    pubmed: [async () => { await page.goto(url(S.A, '/management/importexport/plugin/PubMedExportPlugin', 'en')); await idle(page); const s = page.getByRole('tab', {name: /Settings/}).first(); if (await s.count()) await s.click(); }, 'input[name="nlmTitle"]']} : {}),
                ...(isOMP ? {browse: [() => plugins('browseblockplugin'), 'input[name="browseNewReleases"]']} : {}),
                ...(isOPS ? {} : {static: [async () => { const t = await open(S.A); await t.addPage(); }, 'form#staticPageForm input[name="path"]']}),
            };
            for (const [k, [openIt, sel]] of Object.entries(C)) await step(k, async () => {
                const o = {};
                await openIt();
                const field = page.locator(sel).filter({visible: true}).first();
                await field.waitFor({timeout: T}); await idle(page); await sleep(700);
                const formId = await field.evaluate((e) => e.form.id);
                const form = page.locator(`form[id="${formId}"]`).first();
                await snap(page, `${k}-window`);
                const word = `t${Date.now() % 10000}`;
                const box = (await field.getAttribute('type')) === 'checkbox';
                if (box) await field.click(); else await type(field, k === 'feed' ? '7' : word);
                if (k === 'static') await type(form.locator('input[name="title[en]"]'), `Token ${word}`);
                await again();
                const press = async (name) => {
                    let sent = null;
                    const on = (r) => { if (r.request().method() === 'POST' && /manage|update-static|PubMed/i.test(r.url())) sent = `${r.status()} ${rel(r.url()).slice(0, 120)}`; };
                    page.on('response', on);
                    const r = await noticed(async () => { await form.locator('.submitFormButton, button[type="submit"]').filter({visible: true}).last().click(); });
                    page.off('response', on);
                    const isOpen = await form.isVisible().catch(() => false);
                    await snap(page, name);
                    return {sent, notices: r.notices, open: isOpen, url: rel(page.url()), value: isOpen ? (box ? await field.isChecked() : await field.inputValue()) : null, messages: isOpen ? await messages(form) : [], text: isOpen ? null : flat(await page.locator('main, body').first().innerText().catch(() => ''), 200)};
                };
                o.refused = await press(`${k}-refused`);
                if (o.refused.open) o.again = await press(`${k}-again`);
                o.nextPage = await noticed(async () => { await page.goto(url(S.A, '/dashboard/editorial', 'en')); });
                o.asked = took();
                fact(k, o);
            });
        },
        // ============================================================ A8, Settings 1: the site's list (exclusive lock)
        async site() {
            await signIn(page, 'admin'); await idle(page);
            const go = async (t = '#plugins-button') => { await page.goto('about:blank'); await page.goto(app.url('/index.php/index/en/admin/settings')); await idle(page); await page.locator(t).first().click(); await idle(page); await sleep(800); };
            const row = (id) => page.locator(`tr.gridRow[id$="-row-${id}"]`).first();
            const links = async (id) => { const r = row(id); const a = r.locator('a.show_extras'); if (!(await a.count())) return []; await a.first().click(); await sleep(500); return (await page.locator(`[id="${await r.getAttribute('id')}-control-row"] a:visible`).allInnerTexts()).map((x) => flat(x)).filter(Boolean); };
            await go();
            await row('customblockmanagerplugin').waitFor({timeout: T});
            const o = {tabs: await topTabs(), rows: (await page.locator('tr.gridRow[id*="category-generic-row-"]').evaluateAll((e) => e.map((x) => x.id.replace(/^.*-row-/, '')))), present: await row(SP).count()};
            await snap(page, 'plugins');
            if (o.present) {
                const box = () => row(SP).getByRole('checkbox');
                o.ticked = await box().isChecked(); o.linksOff = await links(SP);
                if (!o.ticked) {
                    o.tick = await noticed(async () => { await box().click(); });
                    await snap(page, 'ticked');
                    try {
                        o.now = await box().isChecked(); o.tabsAtOnce = await topTabs();
                        await go(); o.tabsAfter = await topTabs(); o.linksOn = await links(SP); await snap(page, 'ticked-reloaded');
                        // a journal that never ticked it
                        if (S.O) { await signIn(vis, `${S.O}m`, {contextPath: S.O}); await vis.goto(url(S.O, '/management/settings/website', 'en')); await idle(vis); o.journalTabs = await vis.locator('#plugins-button').evaluate((t) => [...t.closest('[role="tablist"]').querySelectorAll('[role="tab"]')].map((x) => x.innerText.trim())); await signOut(vis); }
                        if (S.T) o.journalPage = (await pub(vis, url(S.T, '/kept'))).status;
                    } finally {
                        await go(); await box().click();
                        const ask = page.locator('[role="dialog"]:visible').filter({hasText: 'Are you sure you want to disable'}).last(); await ask.waitFor({timeout: T});
                        o.untick = {said: flat(await ask.innerText())};
                        Object.assign(o.untick, await noticed(async () => { await ask.getByRole('button', {name: 'OK', exact: true}).click(); }));
                        await go(); o.end = await box().isChecked();
                    }
                }
            }
            fact('site', o);
        },
    };
    async function win255(w) { await type(w.pathInput, 'long-title'); await w.titleInput('en').click(); await page.keyboard.insertText(`${'L'.repeat(255)}MORE`); }

    for (const p of PARTS) {
        part = p;
        const from = Date.now();
        await step(p, parts[p]);
        fact('done', {minutes: Math.round((Date.now() - from) / 6000) / 10, dialogs: took()});
        await page.goto('about:blank').catch(() => {});
    }
});
