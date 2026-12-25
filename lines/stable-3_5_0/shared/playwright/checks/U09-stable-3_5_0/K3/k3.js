// U09 on stable-3_5_0, claim check, chunk K3: custom blocks. Spec (lines/stable-3_5_0/docs/specs/
// U09-custom-pages-and-blocks.md): Actors "enable", "blocks", "place", "see"; Fields (the two block windows);
// Rules 17–27, 30a; Side effects 1; Settings 2, 3; register A1, A2, A4, A13, A15, A21.
//
// main's kept scripts cover the rest of the chunk and run on this version as they are:
//   shared/playwright/checks/U09/K3/k3.js   Rules 17–27 from end to end (takes the exclusive lock: phase site)
//   shared/playwright/checks/U09/I09/i09.js Rules 30b, 30c, another address, a reload, "Edit Profile"
// This one holds what they leave open. PART=… (comma separated; default all but site):
//   place    A2: a placed block deleted, then a block of the same name added: with nothing saved between, with
//            Appearance › "Setup" saved untouched, and saved with "Sidebar" changed
//   leave    Rule 30a, A21, A19: "Cancel", the close control, Escape, a press on the shade × what was changed × where
//            the caret is, on "Add Block" and on "Edit"
//   names    Rules 18a, 18b, 26, A13: twenty names, each row's "Edit" and "Delete", each tried under "Sidebar"
//   length   the "Block Name" box at 80, 81 and 120 characters, and the block that is left: placed, edited, deleted
//   iface    Rule 26a, A4: a manager in French, French among "Forms" and not
//   off      Rules 17, 25, 25a, A15: the plugin unticked ("Cancel", "OK"), the saves of Appearance › "Setup" meanwhile
//            (untouched, a block moved, a box unticked), another block plugin turned off
//   roles    Actors: one account per permission level, the Settings address and the public pages
//   pages    Rule 19, Actors "see": the public pages with a placed block; a journal closed to visitors
//   effects  Side effects: rows of the logs, notifications, jobs and mails around an add, an edit and a delete
//   site     td38, Rule 27: the site's block added, placed, deleted, added again. Site-wide: run it under
//            `bin/app-lock.sh exclusive`; it leaves no block, no place and the plugin unticked
// Every part seeds its own scratch contexts (tag u09k3…).
// Run (per app, twice: PROBE_RUN=s1, then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U09-stable-3_5_0 PROBE_AGENT=ccK3 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U09-stable-3_5_0/K3/k3.js
// Facts: k3-<part>-<run>-<app>.json; snapshots <part>-<label>-<run>-<app>.json. Records, asserts nothing.
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, tag, sql, serverLog} = require('../../../probe');

const ALL = ['place', 'leave', 'names', 'length', 'iface', 'off', 'roles', 'pages', 'effects'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/csrfToken=[^&]+/, 'csrfToken=…');
const PLUGIN = {customblockmanagerplugin: {enabled: true}};
// two languages, so that the Language block shows beside the custom one
const BI = {primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en']};

forEachApp(async (app) => {
    const {PluginsTab, BlockManager, SidebarSetup} = require('../../../pages/CustomContentPages.js');
    const isOJS = app.name === 'ojs', isOPS = app.name === 'ops';
    const log = serverLog(app);

    const {page} = await launch(app);
    const {page: vis} = await launch(app);

    // what the browser asks; `answer` decides (a page-leave question is always accepted)
    let asked = [];
    let answer = 'accept';
    page.on('dialog', (d) => {
        asked.push({type: d.type(), message: d.message(), answered: d.type() === 'beforeunload' ? 'accept' : answer});
        (d.type() === 'beforeunload' || answer === 'accept' ? d.accept() : d.dismiss()).catch(() => {});
    });
    let scriptErrors = [];
    page.on('pageerror', (e) => scriptErrors.push(flat(e.message, 200)));

    let part = '';
    const fact = (k, v) => { record(`k3-${part}`, {[k]: v}, {merge: true}); console.log(`[k3 ${app.name} ${part}]`, k, JSON.stringify(v).slice(0, 500)); };
    const snap = async (p, name, extra = {}) => {
        const s = await screen(p).catch((e) => ({error: String(e.message || e)}));
        record(`${part}-${name}`, {...s, ...extra});
        await shot(p, `${part}-${name}`).catch(() => {});
        return s;
    };
    const step = async (name, fn) => {
        try { return await fn(); } catch (e) {
            fact(`ERROR-${name}`, flat(e.stack || e, 900));
            await shot(page, `${part}-error-${name}`).catch(() => {});
            return null;
        }
    };

    // ---------------------------------------------------------------- helpers
    const mk = async (t, extra = {}) => {
        const {context = {}, users = [], ...rest} = extra;
        const r = await app.api.createContext({tag: t, context: {name: `U09 K3 ${t}`, acronym: 'K3S', ...context},
            users: [{username: `${t}mg`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'}, ...users], plugins: PLUGIN, ...rest});
        return {path: r.path || t, id: r.contextId, mgr: `${t}mg`, raw: r};
    };
    const ctxUrl = (c, p = '', l = 'en') => app.url(`/index.php/${c}${l ? '/' + l : ''}${p}`);
    const park = async () => { await page.goto('about:blank').catch(() => {}); };
    const plugins = (c, l = 'en') => new PluginsTab(page, c, {locale: l});
    const openManager = async (c, l = 'en') => {
        await park();
        const tab = plugins(c, l);
        await tab.goto();
        if (l === 'en') return tab.openBlockManager();
        const controls = await tab.openControls('customblockmanagerplugin');
        await controls.getByRole('link').first().click();
        const m = new BlockManager(page);
        await m.waitOpen();
        return m;
    };
    /** The list as a manager reads it: each row's words, whether it has an arrow. */
    const rows = (m) => m.rows.evaluateAll((trs) => trs.map((tr) => {
        const td = tr.querySelector('td').cloneNode(true);
        td.querySelectorAll('a.show_extras, a.hide_extras, script').forEach((a) => a.remove());
        return {cell: td.textContent.replace(/\s+/g, ' ').trim(), arrow: !!tr.querySelector('a.show_extras, a.hide_extras')};
    }));
    const add = async (m, title, content, {locale = 'en', name} = {}) => {
        const win = await m.addBlock();
        if (title !== null) await win.typeName(locale, title);
        if (content) await win.content(locale).type(content);
        if (name) await snap(page, `${name}-typed`);
        const typedAs = title === null ? null : await win.nameInput(locale).inputValue();
        const from = log.mark();
        await win.blur();
        const w = page.waitForResponse((r) => /update-?custom-?block/i.test(r.url()), {timeout: 6000}).catch(() => null);
        await win.saveButton.click();
        const r = await w;
        const json = r ? await r.json().catch(() => null) : null;
        await sleep(900); await idle(page);
        const stillOpen = await win.form.isVisible().catch(() => false);
        const out = {typedAs: flat(typedAs, 140), sent: !!r, status: r ? r.status() : null, jsonStatus: json ? json.status : null, stillOpen,
            errors: stillOpen ? (await win.form.locator('label.error:visible, .pkp_form_error:visible').allInnerTexts()).map((x) => flat(x)) : []};
        if (r && r.status() >= 500) out.serverLog = log.since(from).slice(0, 4).map((l) => flat(l, 300));
        if (name) out.notices = (await snap(page, `${name}-saved`)).notices;
        if (stillOpen) { await win.cancel(); await sleep(700); }
        return out;
    };
    const setup = async (c, l = 'en') => { const s = new SidebarSetup(page, c, {locale: l}); await s.goto(); await idle(page); return s; };
    const sidebar = (s) => s.form.locator('input[name="sidebar"]').evaluateAll((els) => els.map((e) => `${e.checked ? '[x]' : '[ ]'} ${(e.closest('label') || e.parentElement).innerText.split('\n')[0]} = ${e.value}`));
    const saveSetup = async (s, name) => {
        const w = page.waitForResponse((r) => /\/api\/v1\/(contexts\/\d+|site)/.test(r.url()) && r.request().method() !== 'GET', {timeout: 10_000}).catch(() => null);
        await s.saveButton.click();
        const r = await w;
        const saved = await s.form.locator('[role="status"]').filter({hasText: 'Saved'}).waitFor({timeout: r && r.status() === 200 ? 8000 : 1500}).then(() => true).catch(() => false);
        await sleep(500);
        const out = {status: r ? r.status() : null, saved, errors: (await s.form.locator('.pkpFieldError').allInnerTexts()).map((x) => flat(x))};
        const shown = await snap(page, name, {save: out, list: await sidebar(s)});
        out.notices = shown.notices;
        return out;
    };
    const typeFooter = async (s, text) => {
        const fid = await s.form.locator('textarea[id*="pageFooter"]').first().getAttribute('id');
        await page.waitForFunction((id) => window.tinymce && window.tinymce.get(id) && window.tinymce.get(id).initialized, fid, {timeout: T});
        await page.locator(`[id="${fid}_ifr"]`).contentFrame().locator('body').click();
        await page.keyboard.press('Control+End');
        await page.keyboard.type(text);
        await sleep(300);
    };
    const footer = async (s) => {
        const fid = await s.form.locator('textarea[id*="pageFooter"]').first().getAttribute('id');
        await page.waitForFunction((id) => window.tinymce && window.tinymce.get(id) && window.tinymce.get(id).initialized, fid, {timeout: T});
        return page.evaluate((id) => window.tinymce.get(id).getContent({format: 'text'}), fid);
    };
    /** A public page's sidebar as the visitor (or another page object) reads it. */
    const pub = async (address, name, p = vis) => {
        const r = await p.goto(address).catch((e) => ({error: flat(e.message, 160)}));
        await idle(p).catch(() => {});
        const data = await p.evaluate(() => {
            const side = document.querySelector('.pkp_structure_sidebar');
            return {title: document.title, hasSidebar: !!side, blocks: side ? [...side.querySelectorAll('.pkp_block')].map((b) => {
                const h = b.querySelector('h2, .title');
                const hidden = h ? h.classList.contains('pkp_screen_reader') : null;
                return `${b.id || b.className.replace('pkp_block ', '')}|${h ? h.textContent.trim() : ''}${hidden ? ' (hidden)' : ''}|${(b.querySelector('.content') || b).innerText.replace(/\s+/g, ' ').trim().slice(0, 60)}`;
            }) : []};
        }).catch((e) => ({error: flat(e.message, 160)}));
        const out = {status: r && r.status ? r.status() : null, url: rel(p.url()), ...data};
        if (name) { const s = await screen(p).catch(() => null); record(`${part}-pub-${name}`, {...out, screen: s}); }
        return out;
    };
    const deleteBlock = async (m, name, label) => {
        const dlg = await m.openDelete(name);
        const words = flat(await dlg.innerText());
        if (label) await snap(page, `${label}-ask`);
        const status = await m.confirmDelete();
        await sleep(900); await idle(page);
        const out = {words, status, askStillOpen: await m.deleteDialog().isVisible().catch(() => false), rows: await rows(m), managerOpen: await m.grid.isVisible()};
        if (label) out.notices = (await snap(page, `${label}-done`)).notices;
        return out;
    };

    const parts = {
        // ============================================================ A2
        async place() {
            for (const variant of ['nothing', 'untouched', 'changed']) await step(variant, async () => {
                const c = await mk(tag(`u09k3p${variant[0]}`), {context: BI});
                await signIn(page, c.mgr, {contextPath: c.path});
                const o = {context: c.path};
                o.add = await add(await openManager(c.path), 'Our Partners', 'First list.');
                let s = await setup(c.path);
                await s.box('our-partners').check();
                await s.box('languagetoggleblockplugin').check();
                o.placed = await saveSetup(s, `${variant}-1-placed`);
                o.home1 = (await pub(ctxUrl(c.path), `${variant}-1`)).blocks;
                const m = await openManager(c.path);
                o.del = await deleteBlock(m, 'our-partners', `${variant}-2-delete`);
                o.managerAfterReload = await rows(await openManager(c.path));
                o.home2 = (await pub(ctxUrl(c.path), `${variant}-2`)).blocks;
                s = await setup(c.path);
                o.sidebar2 = await sidebar(s);
                if (variant !== 'nothing') {
                    if (variant === 'untouched') await typeFooter(s, 'Footer after delete');
                    else await s.box('WebFeedBlockPlugin').check();
                    o.saveBetween = await saveSetup(s, `${variant}-3-save-between`);
                    s = await setup(c.path);
                    o.sidebar3 = await sidebar(s);
                    o.footer3 = await footer(s);
                }
                o.readd = await add(await openManager(c.path), 'Our Partners', 'Later list.');
                o.home4 = (await pub(ctxUrl(c.path), `${variant}-4`)).blocks;
                const m4 = await openManager(c.path);
                o.rows4 = await rows(m4);
                s = await setup(c.path);
                o.sidebar4 = await sidebar(s);
                await snap(page, `${variant}-4-sidebar`, {list: o.sidebar4});
                if (variant === 'untouched') { await typeFooter(s, 'Footer after re-add'); o.saveLast = await saveSetup(s, `${variant}-5-save-last`); }
                fact(variant, o);
            });
        },
        // ============================================================ 30a
        async leave() {
            const c = await mk(tag('u09k3l'));
            await signIn(page, c.mgr, {contextPath: c.path});
            let m = await openManager(c.path);
            fact('saved', await add(m, 'Saved Block', 'Saved text.'));
            await park();
            const EXITS = ['cancel', 'close', 'escape', 'shade'];
            const STATES = ['name-caret', 'name-left', 'content-caret', 'content-left', 'show', 'untouched'];
            const cases = [];
            for (const x of EXITS) for (const s of STATES) cases.push(['add', s, x]);
            for (const x of EXITS) for (const s of ['name-caret', 'name-left', 'content-caret', 'untouched']) cases.push(['edit', s, x]);
            let first = true;
            for (const [which, state, exit] of cases) await step(`${which}-${state}-${exit}`, async () => {
                const k = `${which}-${state}-${exit}`;
                if (first || !(await m.grid.isVisible().catch(() => false)) || (await page.locator('form#customBlockForm').isVisible().catch(() => false))) m = await openManager(c.path);
                first = false;
                if (which === 'edit') m = await openManager(c.path);   // the row's controls start folded
                const win = which === 'add' ? await m.addBlock() : await m.editBlock('saved-block');
                if (state.startsWith('name')) { await win.nameInput('en').click(); await page.keyboard.press('End'); await page.keyboard.type(which === 'edit' ? ' X' : 'Draft'); }
                if (state.startsWith('content')) await win.content('en').type(' Lost words');
                if (state === 'show') await win.showNameBox.click();
                if (/left$/.test(state)) await win.heading.click();
                await sleep(400);
                const focus = await page.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName.toLowerCase()} ${a.name || a.id || ''}`.trim() : null; });
                if (exit === 'cancel' || state === 'name-left') await snap(page, `${k}-1`);
                const press = async () => {
                    if (exit === 'cancel') return win.cancelLink.click();
                    if (exit === 'close') return win.root.getByRole('button', {name: 'Close', exact: true}).first().click();
                    if (exit === 'escape') return page.keyboard.press('Escape');
                    return win.pressShade();
                };
                const o = {focus, tries: []};
                for (const a of ['dismiss', 'accept']) {
                    answer = a; asked = [];
                    await press();
                    await sleep(1500); await idle(page);
                    const open = await win.form.isVisible().catch(() => false);
                    const t = {answer: a, asked: asked.slice(), windowOpen: open, managerOpen: await m.grid.isVisible().catch(() => false)};
                    if (open) t.kept = {name: await win.nameInput('en').inputValue(), text: flat(await win.content('en').text())};
                    o.tries.push(t);
                    if (!open || !asked.length) break;
                }
                answer = 'accept';
                await snap(page, `${k}-2`);
                if (!o.tries.at(-1).managerOpen) m = await openManager(c.path);
                o.rows = (await rows(m)).map((r) => r.cell);
                if (exit === 'shade' && which === 'add' && (state === 'name-left' || state === 'untouched')) {
                    asked = [];
                    await win.pressShade(); await sleep(1500);
                    o.secondPress = {asked: asked.slice(), managerOpen: await m.grid.isVisible().catch(() => false), url: rel(page.url())};
                }
                if (which === 'edit') {
                    m = await openManager(c.path);
                    const w2 = await m.editBlock('saved-block');
                    o.stored = {name: await w2.nameInput('en').inputValue(), text: flat(await w2.content('en').text())};
                    await w2.cancel(); await sleep(700);
                }
                fact(k, o);
            });
            fact('rowsAtEnd', await rows(await openManager(c.path)));
        },
        // ============================================================ 18a, 18b, 26
        async names() {
            const c = await mk(tag('u09k3n'));
            await signIn(page, c.mgr, {contextPath: c.path});
            const NAMES = ['Our Partners', 'CALL FOR PAPERS', 'CallForReviewers', 'Open-access fees', 'Call for Papers 2', 'News 2026 & Events', 'Q/A', 'Partners (EU)', "Editor's picks", 'Contact: us',
                'Fees?', 'v1.2 notes', '50% off', 'Books, journals', 'Under_score name', 'Événements à venir', 'Нові книги', '2026', '   ', 'Plain last'];
            const table = [];
            let m = await openManager(c.path);
            for (const n of NAMES) await step(`add-${n}`, async () => {
                const before = (await rows(m)).map((r) => r.cell);
                const a = await add(m, n, `Text of ${n.trim() || 'blanks'}`);
                const now = await rows(m);
                const row = {typed: n, ...a, row: now.slice(before.length)[0] || null, rowCount: now.length};
                table.push(row);
            });
            fact('added', table);
            scriptErrors = [];
            m = await openManager(c.path);
            await snap(page, 'list');
            const list = await rows(m);
            fact('list-after-reload', {list, scriptErrors: [...new Set(scriptErrors)]});
            // each row's arrow, "Edit" and "Delete" alone
            const acts = [];
            for (let i = 0; i < list.length; i++) await step(`row-${i}`, async () => {
                const o = {cell: list[i].cell, arrow: list[i].arrow};
                if (list[i].arrow) for (const link of ['Edit', 'Delete']) {
                    if (!(await m.grid.isVisible().catch(() => false)) || (await page.locator('[role="dialog"]:visible').count()) > 1) m = await openManager(c.path);
                    const tr = m.rows.nth(i);
                    const id = await tr.getAttribute('id');
                    if (await tr.locator('a.show_extras').count()) await tr.locator('a.show_extras').click();
                    const ctl = tr.locator('xpath=following-sibling::tr[1]');
                    o.id = id.replace(/^.*-row-/, '');
                    const a = ctl.getByRole('link', {name: link, exact: true});
                    await a.waitFor({timeout: 5000});
                    const n0 = await page.locator('[role="dialog"]:visible').count();
                    await a.click();
                    await sleep(1500); await idle(page);
                    const n1 = await page.locator('[role="dialog"]:visible').count();
                    const opened = link === 'Edit' ? await page.locator('form#customBlockForm').isVisible() : await m.deleteDialog().isVisible();
                    o[link] = {opened, dialogs: [n0, n1]};
                    if (link === 'Edit' && opened) o[link].name = await page.locator('form#customBlockForm input[name="blockTitle[en]"]').inputValue();
                    if (opened || n1 > n0) { await park(); m = await openManager(c.path); }
                }
                acts.push(o);
            });
            fact('rows', acts);
            // each alone under "Sidebar"
            const placed = [];
            let s = await setup(c.path);
            const boxes = await s.form.locator('input[name="sidebar"]').evaluateAll((els) => els.map((e) => ({value: e.value, label: (e.closest('label') || e.parentElement).innerText.split('\n')[0]})));
            fact('sidebar', boxes);
            for (const [i, b] of boxes.entries()) {
                if (!/Custom Block/.test(b.label)) continue;
                await step(`place-${i}`, async () => {
                    s = await setup(c.path);
                    const box = s.form.locator('input[name="sidebar"]').nth(i);
                    for (const other of await s.form.locator('input[name="sidebar"]:checked').all()) await other.uncheck();
                    const ticked = await s.form.locator('input[name="sidebar"]').evaluateAll((els) => els.map((e) => e.value));
                    const at = ticked.indexOf(b.value);
                    await (at >= 0 ? s.form.locator('input[name="sidebar"]').nth(at) : box).check();
                    const save = await saveSetup(s, `place-${String(i).padStart(2, '0')}`);
                    const home = save.status === 200 ? (await pub(ctxUrl(c.path))).blocks : null;
                    placed.push({value: b.value, label: b.label, ...save, home});
                });
            }
            fact('placed', placed);
        },
        // ============================================================ a long name
        async length() {
            const c = await mk(tag('u09k3w'));
            await signIn(page, c.mgr, {contextPath: c.path});
            for (const n of [80, 81, 120]) await step(`len-${n}`, async () => {
                const name = 'abcdefghij'.repeat(13).slice(0, n);
                let m = await openManager(c.path);
                const win = await m.addBlock();
                const maxlength = await win.nameInput('en').getAttribute('maxlength');
                await win.cancel(); await sleep(800);
                const o = {maxlength, add: await add(m, name, `Text ${n}`, {name: `len-${n}`})};
                o.rowsNow = await rows(m);
                m = await openManager(c.path);
                o.rowsAfterReload = await rows(m);
                const cell = o.rowsAfterReload.map((r) => r.cell).find((x) => x.length === n);
                await snap(page, `len-${n}-reloaded`);
                const s = await setup(c.path);
                o.sidebar = (await sidebar(s)).filter((x) => /Custom Block/.test(x)).map((x) => flat(x, 60));
                if (cell) {
                    await s.box(cell).check().catch((e) => { o.tickError = flat(e.message, 120); });
                    o.place = await saveSetup(s, `len-${n}-placed`);
                    o.home = (await pub(ctxUrl(c.path), `len-${n}`)).blocks;
                    m = await openManager(c.path);
                    const w = await m.editBlock(cell).catch((e) => ({error: flat(e.message, 120)}));
                    if (w.error) o.edit = w; else {
                        o.edit = {name: (await w.nameInput('en').inputValue()).length, text: flat(await w.content('en').text())};
                        // a short name and a text given to it on "Edit"
                        await w.typeName('en', 'Short name');
                        await w.content('en').type(' Given on Edit');
                        await w.blur();
                        const wr = page.waitForResponse((r) => /update-?custom-?block/i.test(r.url()), {timeout: 6000}).catch(() => null);
                        await w.saveButton.click();
                        const r = await wr;
                        await sleep(1200); await idle(page);
                        o.editSave = {status: r ? r.status() : null, windowOpen: await w.form.isVisible(), notices: (await snap(page, `len-${n}-edit-saved`)).notices};
                        o.homeAfterEdit = (await pub(ctxUrl(c.path), `len-${n}-after-edit`)).blocks;
                    }
                    m = await openManager(c.path);
                    const d = await deleteBlock(m, cell).catch((e) => ({error: flat(e.message, 160)}));
                    o.del = d;
                    o.rowsAfterDelete = await rows(await openManager(c.path));
                }
                fact(`len-${n}`, o);
            });
        },
        // ============================================================ 26a
        async iface() {
            const both = {primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};
            for (const [key, context] of [['frforms', both], ['noforms', BI]]) await step(key, async () => {
                const c = await mk(tag(`u09k3${key[0]}`), {context});
                await signIn(page, c.mgr, {contextPath: c.path});
                const o = {};
                let m = await openManager(c.path, 'fr_CA');
                await snap(page, `${key}-manager`);
                const addFr = async (names, label) => {
                    await m.root.locator('.pkp_controllers_grid .header a, .pkp_controllers_grid .actions a').first().click();
                    const f = page.locator('form#customBlockForm');
                    await f.waitFor({timeout: T}); await idle(page); await sleep(800);
                    const win = new (require('../../../pages/CustomContentPages.js').BlockWindow)(page);
                    await win.content('en').ready();
                    const boxes = await f.locator('input[name^="blockTitle["]').evaluateAll((els) => els.map((e) => `${e.name}${e.offsetParent ? '' : ' (hidden)'}`));
                    await f.locator('input[name^="blockTitle["]:visible').first().click(); await sleep(400);
                    for (const [l, v] of Object.entries(names)) await f.locator(`input[name="blockTitle[${l}]"]`).fill(v);
                    await snap(page, `${key}-${label}`);
                    await win.blur();
                    const w = page.waitForResponse((r) => /update-?custom-?block/i.test(r.url()), {timeout: 6000}).catch(() => null);
                    await f.locator('button[id^="submitFormButton"], button[type=submit]').first().click();
                    const r = await w;
                    await sleep(1000); await idle(page);
                    const open = await f.isVisible().catch(() => false);
                    const out = {boxes, status: r ? r.status() : null, open, errors: open ? (await f.locator('label.error:visible').allInnerTexts()).map((x) => flat(x)) : [], rows: await rows(m)};
                    if (open) { await f.locator('a:visible').filter({hasText: /Annuler|Cancel/}).first().click(); await sleep(700); }
                    return out;
                };
                if (key === 'frforms') {
                    o.bothNames = await addFr({en: 'English Name', fr_CA: 'Nom Français'}, 'both');
                    o.frOnly = await addFr({fr_CA: 'Seulement Français'}, 'fr-only');
                }
                o.enOnly = await addFr({en: 'Only English'}, 'en-only');
                o.enOnlySecond = await addFr({en: 'Another English'}, 'en-only-2');
                scriptErrors = [];
                m = await openManager(c.path);
                o.englishList = await rows(m);
                const n = o.englishList.length;
                o.arrows = await m.grid.locator('tr.gridRow a.show_extras').count();
                await snap(page, `${key}-list-en`, {n});
                o.scriptErrors = [...new Set(scriptErrors)];
                const s = await setup(c.path);
                o.sidebar = await sidebar(s);
                const blank = s.form.locator('input[name="sidebar"][value=""]');
                if (await blank.count()) {
                    o.blankLabel = await blank.first().evaluate((e) => JSON.stringify((e.closest('label') || e.parentElement).textContent.slice(0, 60)));
                    await blank.first().check();
                    o.placeBlank = await saveSetup(s, `${key}-place-blank`);
                    o.home = (await pub(ctxUrl(c.path), key)).blocks;
                }
                fact(key, o);
            });
        },
        // ============================================================ 17, 25, 25a, A15
        async off() {
            for (const variant of ['move', 'untick']) await step(variant, async () => {
                const c = await mk(tag(`u09k3o${variant[0]}`), {context: BI});
                await signIn(page, c.mgr, {contextPath: c.path});
                const o = {};
                o.add = await add(await openManager(c.path), 'Our Partners', 'Partner list.');
                let s = await setup(c.path);
                for (const v of ['our-partners', 'languagetoggleblockplugin', 'WebFeedBlockPlugin']) await s.box(v).check();
                o.placed = await saveSetup(s, `${variant}-1-placed`);
                o.home1 = (await pub(ctxUrl(c.path))).blocks;
                // untick: "Cancel" first, then "OK"
                const tab = plugins(c.path);
                await park(); await tab.goto();
                await tab.enabledBox('customblockmanagerplugin').click();
                const ask = page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').filter({hasText: 'disable this plugin'}).last();
                await ask.waitFor({timeout: T});
                o.askHeading = flat(await ask.locator('h1, h2').first().innerText().catch(() => null));
                o.ask = flat(await ask.innerText());
                await snap(page, `${variant}-2-ask`);
                await ask.getByRole('button', {name: 'Cancel', exact: true}).click();
                await sleep(900); await idle(page);
                o.afterCancel = {ticked: await tab.enabledBox('customblockmanagerplugin').isChecked(), notices: (await screen(page)).notices};
                o.asked = await tab.disable('customblockmanagerplugin');
                await sleep(900);
                o.afterOk = {ticked: await tab.enabledBox('customblockmanagerplugin').isChecked(), arrow: await tab.row('customblockmanagerplugin').locator('a.show_extras').count(), notices: (await snap(page, `${variant}-3-off`)).notices};
                o.homeOff = (await pub(ctxUrl(c.path), `${variant}-off`)).blocks;
                // the refused save, twice, and what a reload shows
                s = await setup(c.path);
                o.sidebarOff = await sidebar(s);
                await typeFooter(s, 'Footer while off');
                o.saveUntouched = await saveSetup(s, `${variant}-4-save-untouched`);
                o.saveButtonDisabled = await s.saveButton.isDisabled();
                s = await setup(c.path);
                o.footerAfterReload = await footer(s);
                // the list changed
                await typeFooter(s, 'Footer with change');
                if (variant === 'move') {
                    const down = s.form.getByRole('button', {name: /^Decrease position of Language Toggle Block/});
                    const up = s.form.getByRole('button', {name: /^Increase position of Language Toggle Block/});
                    o.moveButtons = [await up.count(), await down.count()];
                    await ((await up.isEnabled().catch(() => false)) ? up : down).click();
                } else await s.box('languagetoggleblockplugin').uncheck();
                o.listChanged = await sidebar(s);
                o.saveChanged = await saveSetup(s, `${variant}-5-save-changed`);
                s = await setup(c.path);
                o.footerAfterChange = await footer(s);
                o.listAfterChange = await sidebar(s);
                await park(); await tab.goto();
                o.enable = await tab.enable('customblockmanagerplugin');
                await sleep(700);
                o.enableNotices = (await screen(page)).notices;
                o.homeOn = (await pub(ctxUrl(c.path), `${variant}-on`)).blocks;
                s = await setup(c.path);
                o.listOn = await sidebar(s);
                o.rowsOn = await rows(await openManager(c.path));
                if (variant === 'move') {
                    // another block plugin turned off while placed
                    await park(); await tab.goto();
                    const id = 'webfeedplugin';
                    o.other = {row: await tab.row(id).count()};
                    if (o.other.row) {
                        o.other.asked = await tab.disable(id);
                        s = await setup(c.path);
                        o.other.list = await sidebar(s);
                        await typeFooter(s, 'Footer other');
                        o.other.save = await saveSetup(s, `${variant}-6-other-off`);
                    }
                }
                fact(variant, o);
            });
        },
        // ============================================================ Actors
        async roles() {
            const t = tag('u09k3r');
            const U = (k, role) => ({username: `${t}${k}`, roles: [role], givenName: k.toUpperCase(), familyName: 'Person'});
            const users = [['ed', 'editor', 'ojs omp'], ['pe', 'productionEditor', 'ojs omp'], ['se', 'sectionEditor'], ['ce', 'copyeditor', 'ojs omp'], ['eb', 'editorialBoardMember'],
                ['rv', 'externalReviewer', 'ojs omp'], ['au', 'author'], ['rd', 'reader'], ['sm', 'subscriptionManager', 'ojs']].filter((u) => !u[2] || u[2].includes(app.name));
            const c = await mk(t, {users: users.map(([k, r]) => U(k, r))});
            await signIn(page, c.mgr, {contextPath: c.path});
            await add(await openManager(c.path), 'Our Partners', 'Partner list.');
            const s = await setup(c.path);
            await s.box('our-partners').check();
            fact('placed', (await saveSetup(s, 'placed')).status);
            const reach = async (key, username, c1) => step(key, async () => {
                await park();
                await signIn(page, username, {contextPath: c1.path});
                const o = {home: (await pub(ctxUrl(c1.path), null, page)).blocks};
                await page.goto(ctxUrl(c1.path, '/management/settings/website')); await idle(page); await sleep(500);
                const shown = await snap(page, `${key}-website`);
                o.url = rel(page.url());
                o.tabs = (await page.getByRole('main').getByRole('tablist').first().getByRole('tab').allInnerTexts().catch(() => [])).map((x) => flat(x));
                o.main = o.tabs.length ? null : flat((shown.text && shown.text.main) || '', 200);
                o.settingsInMenu = await page.locator('nav').getByText('Settings', {exact: true}).count();
                if (o.tabs.length) {
                    const tab = plugins(c1.path);
                    await park(); await tab.goto();
                    o.box = {ticked: await tab.enabledBox('customblockmanagerplugin').isChecked(), enabled: await tab.enabledBox('customblockmanagerplugin').isEnabled()};
                    o.disableAsk = await tab.disable('customblockmanagerplugin');
                    o.afterDisable = await tab.enabledBox('customblockmanagerplugin').isChecked();
                    await tab.enable('customblockmanagerplugin'); await sleep(500);
                    o.afterEnable = await tab.enabledBox('customblockmanagerplugin').isChecked();
                    let m = await openManager(c1.path);
                    await snap(page, `${key}-manager`);
                    o.add = await add(m, `Block of ${key}`, `Text of ${key}`);
                    m = await openManager(c1.path);
                    const w = await m.editBlock(`block-of-${key}`);
                    await w.content('en').type(' edited'); o.edit = await w.save(); await sleep(700);
                    const st = await setup(c1.path);
                    await st.box(`block-of-${key}`).check();
                    o.place = (await saveSetup(st, `${key}-placed`)).status;
                    o.visitor = (await pub(ctxUrl(c1.path))).blocks;
                    o.del = (await deleteBlock(await openManager(c1.path), `block-of-${key}`)).status;
                    const st2 = await setup(c1.path);
                    o.saveAfterDelete = await saveSetup(st2, `${key}-save-after-delete`);
                    await st2.box('languagetoggleblockplugin').check(); await st2.box('languagetoggleblockplugin').uncheck();
                    o.saveAfterChange = (await saveSetup(st2, `${key}-save-after-change`)).status;
                }
                fact(key, o);
            });
            await reach('mg', c.mgr, c);
            for (const [k, role] of users) await reach(`${k}-${role}`.replace(/^(..)-.*/, '$1'), `${t}${k}`, c);
            await reach('admin', 'admin', c);
            if (!isOPS) {
                const n = tag('u09k3x');
                const cN = await mk(n, {roles: {editor: {permitSettings: false}}, users: [{username: `${n}ed`, roles: ['editor'], givenName: 'Ed', familyName: 'Nosettings'}]});
                await reach('editor-no-settings', `${n}ed`, cN);
            }
            fact('roles', users.map(([k, r]) => `${k}=${r}`));
        },
        // ============================================================ 19, "see"
        async pages() {
            const t = tag('u09k3g');
            const c = await mk(t, {users: [{username: `${t}au`, roles: ['author'], givenName: 'Ava', familyName: 'Author'}, {username: `${t}rd`, roles: ['reader'], givenName: 'Rosa', familyName: 'Reader'}],
                ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {})});
            await step('seed-submission', async () => { fact('submission', (c.sub = await app.api.createSubmission({tag: `${t}s`, context: t, submitter: `${t}au`, title: `K3 published ${t}`, published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2026}} : {})}))); });
            await signIn(page, c.mgr, {contextPath: c.path});
            await add(await openManager(c.path), 'Our Partners', 'Partner list.');
            const s = await setup(c.path);
            fact('home-before', await pub(ctxUrl(c.path), 'home-before'));
            await s.box('our-partners').check();
            fact('placed', (await saveSetup(s, 'placed')).status);
            const id = c.sub && (c.sub.submissionId || c.sub.id);
            const addresses = ['', '/about', '/about/submissions', '/about/contact', '/about/privacy', '/about/aboutThisPublishingSystem', '/search', '/login', '/login/lostPassword', '/user/register', '/information/readers', '/no-such-page',
                ...(isOJS ? ['/issue/current', '/issue/archive', `/article/view/${id}`] : isOPS ? ['/preprints', `/preprint/view/${id}`] : ['/catalog', `/catalog/book/${id}`])];
            const out = {};
            for (const a of addresses) { const p = await pub(ctxUrl(c.path, a), `open${a.replace(/\W+/g, '-') || '-home'}`); out[a || '/'] = `${p.status} ${p.url} sidebar=${p.hasSidebar} ${p.blocks && p.blocks.join(' ; ')}`; }
            fact('open', out);
            await step('closed', async () => {
                await page.goto(ctxUrl(c.path, '/management/settings/access')); await idle(page);
                await page.getByRole('tab', {name: 'Site Access Options', exact: true}).click(); await idle(page); await sleep(600);
                const box = page.getByRole('checkbox', {name: /Users must be registered and log in to view the/}).first();
                await box.check();
                await snap(page, 'closed-ticked');
                const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
                await page.locator('form').filter({has: box}).getByRole('button', {name: 'Save', exact: true}).click();
                const st = (await w).status(); await idle(page);
                const closed = {save: st};
                for (const a of ['', '/about', '/login', '/user/register', ...(isOJS ? [`/article/view/${id}`] : isOPS ? [`/preprint/view/${id}`] : [`/catalog/book/${id}`])]) { const p = await pub(ctxUrl(c.path, a), `closed${a.replace(/\W+/g, '-') || '-home'}`); closed[a || '/'] = `${p.status} ${p.url} sidebar=${p.hasSidebar} ${p.blocks && p.blocks.join(' ; ')}`; }
                fact('closed', closed);
            });
        },
        // ============================================================ side effects
        async effects() {
            const c = await mk(tag('u09k3e'));
            const uid = sql(app, `select user_id from users where username='${c.mgr}'`).trim();
            const cid = sql(app, `select ${app.contextTables.id} from ${app.contextTables.table} where path='${c.path}'`).trim();
            await signIn(page, c.mgr, {contextPath: c.path});
            const count = () => ({
                notifications: sql(app, `select count(*) from notifications where context_id=${cid}`).trim(),
                eventLogOfManager: sql(app, `select count(*) from event_log where user_id=${uid}`).trim(),
                emailLogOfManager: sql(app, `select count(*) from email_log where sender_id=${uid}`).trim(),
                queries: sql(app, `select count(*) from queries`).trim(),
                jobs: sql(app, 'select count(*) from jobs').trim(),
            });
            const since = new Date(Date.now() - 1000);
            const m0 = await openManager(c.path);
            const o = {before: count()};
            o.add = await add(m0, 'Our Partners', 'Partner list.', {name: 'add'});
            o.afterAdd = count();
            const m = await openManager(c.path);
            const w = await m.editBlock('our-partners');
            await w.content('en').type(' More.');
            o.editStatus = await w.save(); await sleep(900);
            o.editNotices = (await snap(page, 'edited')).notices;
            o.afterEdit = count();
            o.del = await deleteBlock(await openManager(c.path), 'our-partners', 'delete');
            o.afterDelete = count();
            await sleep(1500);
            const user = sql(app, `select email from users where user_id=${uid}`).trim();
            o.mailToManager = await app.mail.count({to: user, since}).catch((e) => flat(e.message, 200));
            const contact = sql(app, `select setting_value from ${app.contextTables.settings} where ${app.contextTables.id}=${cid} and setting_name='contactEmail'`).trim();
            o.contact = contact;
            fact('effects', o);
        },
        // ============================================================ td38
        async site() {
            await signIn(page, 'admin'); await idle(page);
            const hosted = sql(app, `select count(*) from ${app.contextTables.table}`).trim();
            const siteTab = async (top) => { await park(); await page.goto(app.url('/index.php/index/en/admin/settings')); await idle(page); await page.locator(`#${top}-button`).first().click(); await idle(page); await sleep(600); };
            const pt = plugins('index');
            const siteManager = async () => { await siteTab('plugins'); return pt.openBlockManager(); };
            const siteSetup = async () => {
                await siteTab('appearance');
                await page.locator('#appearance').getByRole('tab', {name: 'Setup', exact: true}).first().click(); await idle(page); await sleep(700);
                return new SidebarSetup(page, 'index');
            };
            const o = {hosted};
            let wasOn = null;
            let before = [];
            const siteHome = async (n) => (await pub(app.url('/index.php/index/en'), n)).blocks;
            await step('drive', async () => {
                await siteTab('plugins');
                o.tabs = (await page.getByRole('main').getByRole('tablist').first().getByRole('tab').allInnerTexts()).map((x) => flat(x));
                wasOn = await pt.enabledBox('customblockmanagerplugin').isChecked();
                o.wasOn = wasOn;
                o.arrowOff = await pt.row('customblockmanagerplugin').locator('a.show_extras').count();
                if (o.arrowOff) {
                    const c = await pt.openControls('customblockmanagerplugin');
                    o.linksOff = (await c.getByRole('link').allInnerTexts()).map((x) => flat(x));   // read only: "Delete" and "Upgrade" act on the plugin's files
                }
                await snap(page, 'plugins');
                await siteTab('plugins');
                if (!wasOn) { o.enable = await pt.enable('customblockmanagerplugin'); await sleep(600); o.enableNotices = (await screen(page)).notices; }
                let m = await pt.openBlockManager();
                await snap(page, 'manager');
                o.rows0 = await rows(m);
                o.add = await add(m, 'Site news', 'Site text.', {name: 'add'});
                o.rows1 = await rows(m);
                let s = await siteSetup();
                o.sidebar1 = await sidebar(s);
                before = o.sidebar1.filter((x) => x.startsWith('[x]'));
                o.homeBefore = await siteHome('home-0');
                await s.box('site-news').check();
                o.place = await saveSetup(s, 'placed');
                o.home1 = await siteHome('home-1');
                for (const a of ['/login', '/user/register', '/about', '/search']) { const p = await pub(app.url(`/index.php/index/en${a}`), `site${a.replace(/\W+/g, '-')}`); o[`site${a}`] = `${p.status} ${p.url} ${p.blocks && p.blocks.join(' ; ')}`; }
                o.journalHome = (await pub(ctxUrl(app.contextPath), 'journal-home')).blocks;
                // Delete: "Cancel", then "OK"
                m = await siteManager();
                await m.openDelete('site-news');
                await m.deleteDialogButton('Cancel').click(); await sleep(900);
                o.afterDeleteCancel = await rows(m);
                m = await siteManager();
                o.del = await deleteBlock(m, 'site-news', 'delete');
                o.rowsAfterReload = await rows(await siteManager());
                o.home2 = await siteHome('home-2');
                s = await siteSetup();
                o.sidebar2 = await sidebar(s);
                o.saveUntouched = await saveSetup(s, 'save-after-delete');
                // A2 on the site
                o.readd = await add(await siteManager(), 'Site news', 'Site text again.');
                o.home3 = await siteHome('home-3');
                s = await siteSetup();
                o.sidebar3 = await sidebar(s);
            });
            await step('restore', async () => {
                let s = await siteSetup();
                if (await s.box('site-news').count()) {
                    if (!(await s.box('site-news').isChecked())) await s.box('site-news').check();
                    await s.box('site-news').uncheck();
                    o.unplace = await saveSetup(s, 'restore');
                }
                const m = await siteManager();
                for (const r of await m.rowNames()) { const mm = await siteManager(); await deleteBlock(mm, r); }
                o.rowsEnd = await rows(await siteManager());
                if (wasOn === false) { await siteTab('plugins'); o.off = await pt.disable('customblockmanagerplugin'); }
                s = await siteSetup();
                o.sidebarEnd = await sidebar(s);
                o.saveEnd = await saveSetup(s, 'end');
                o.homeEnd = await siteHome('home-end');
                o.placedBefore = before;
                o.storedEnd = sql(app, "select setting_name, setting_value from site_settings where setting_name='sidebar'").trim();
                o.settingsEnd = sql(app, "select plugin_name, setting_name, setting_value from plugin_settings where context_id is null and (plugin_name like 'customblock%' or plugin_name='site-news')").trim();
            });
            fact('site', o);
        },
    };

    for (const p of PARTS) {
        part = p;
        const from = Date.now();
        await step(p, parts[p]);
        fact('done', {minutes: Math.round((Date.now() - from) / 6000) / 10});
        await park();
    }
});
