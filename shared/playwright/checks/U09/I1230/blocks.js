// I1230: custom blocks. Parts and run command: i1230.js.
const {launch, screen, record, idle, sql, ownServer} = require('../../../probe');

const T = 30_000;
const BI = {primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en']};
const BOTH = {...BI, supportedFormLocales: ['en', 'fr_CA']};
const CB = 'customblockmanagerplugin';

/** The drives of the block windows and of "Sidebar", on the fleet or on an own server (`app`). */
function kit(E, {app = E.app, page = E.page, vis = E.vis} = {}) {
    const {flat, rel, sleep, snap, errs} = E;
    const {PluginsTab, BlockManager, BlockWindow, SidebarSetup} = require('../../../pages/CustomContentPages.js');
    const K = {PluginsTab, BlockWindow};
    const url = (c, p = '', l = 'en') => app.url(`/index.php/${c}${l ? '/' + l : ''}${p}`);
    // the page objects open relative addresses; an own server's page has no baseURL of its own
    const abs = (o) => { const go = o.url && o.url.bind(o); if (go) o.url = () => app.url(go()); return o; };
    K.plugins = (c, l = 'en') => abs(new PluginsTab(page, c, {locale: l}));
    K.openManager = async (c, l = 'en') => {
        const tab = K.plugins(c, l);
        await tab.goto();
        if (l === 'en') return tab.openBlockManager();
        const controls = await tab.openControls(CB);
        await controls.getByRole('link').first().click();
        const m = new BlockManager(page);
        await m.waitOpen();
        return m;
    };
    K.rows = (m) => m.rows.evaluateAll((trs) => trs.map((tr) => {
        const td = tr.querySelector('td').cloneNode(true);
        td.querySelectorAll('a.show_extras, a.hide_extras, script').forEach((a) => a.remove());
        return {cell: td.textContent.replace(/\s+/g, ' ').trim(), arrow: !!tr.querySelector('a.show_extras, a.hide_extras')};
    }));
    /** "Add Block", the boxes, "Save": the answer, whether the window stays, what it says. */
    K.add = async (m, title, content, {name, keep = false} = {}) => {
        const win = await m.addBlock();
        if (title !== null) await win.typeName('en', title);
        if (content) await win.content('en').type(content);
        const typedAs = await win.nameInput('en').inputValue();
        const from = E.log.mark();
        await win.blur();
        const w = page.waitForResponse((r) => /update-?custom-?block/i.test(r.url()), {timeout: 10_000}).catch(() => null);
        await win.saveButton.click();
        const r = await w;
        const json = r ? await r.json().catch(() => null) : null;
        await sleep(900); await idle(page);
        const stillOpen = await win.form.isVisible().catch(() => false);
        const out = {typed: typedAs.length > 60 ? `${typedAs.length} characters` : typedAs, status: r ? r.status() : null, json: json ? json.status : null, stillOpen,
            errors: stillOpen ? (await win.form.locator('label.error:visible, .pkp_form_error:visible').allInnerTexts()).map((x) => flat(x)) : []};
        if (stillOpen) out.window = await win.root.evaluate((d) => ({text: d.innerText.replace(/\s+/g, ' ').trim().slice(0, 300), saveDisabled: [...d.querySelectorAll('button')].filter((b) => /Save/.test(b.innerText)).map((b) => b.disabled || b.className), spinner: [...d.querySelectorAll('.pkp_spinner, .is_visible.pkp_spinner, .pkp_loading')].filter((x) => x.offsetParent).length}));
        if (r && r.status() >= 500) out.serverLog = E.log.since(from).slice(0, 4).map((l) => flat(l, 300));
        if (name) out.notices = (await snap(page, `${name}-saved`)).notices;
        if (stillOpen && !keep) { await win.cancel(); await sleep(700); out.managerAfterCancel = await m.grid.isVisible().catch(() => false); }
        return out;
    };
    K.setup = async (c, l = 'en') => {
        const s = new SidebarSetup(page, c, {locale: l});
        await page.goto('about:blank');
        await page.goto(app.url(`/index.php/${c}/${l}/management/settings/website#appearance`));
        await K.setupTab(s);
        return s;
    };
    K.setupTab = async (s) => {
        const tab = s.panel.getByRole('tab', {name: 'Setup', exact: true}).first();
        await tab.waitFor({timeout: T});
        if ((await tab.getAttribute('aria-selected')) !== 'true') await tab.click();
        await s.form.locator('input[name="sidebar"]').first().waitFor({timeout: T});
        await idle(page);
    };
    K.siteSetup = () => new SidebarSetup(page, 'index');
    K.sidebar = (s) => s.form.locator('input[name="sidebar"]').evaluateAll((els) => els.map((e) => `${e.checked ? '[x]' : '[ ]'} ${(e.closest('label') || e.parentElement).innerText.split('\n')[0]} = ${e.value}`));
    /** A block of the application's own, to change the "Sidebar" list with. */
    K.other = async (s) => {
        const v = await s.form.locator('input[name="sidebar"]:not(:checked)').evaluateAll((els) => els.filter((e) => !/Custom Block/.test((e.closest('label') || e.parentElement).innerText)).map((e) => e.value));
        return v[0];
    };
    K.save = async (s, name) => {
        await screen(page);
        const w = page.waitForResponse((r) => /\/api\/v1\/(contexts\/\d+|site)/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null);
        await s.saveButton.click();
        const r = await w;
        const saved = await s.form.locator('[role="status"]').filter({hasText: 'Saved'}).waitFor({timeout: r && r.status() === 200 ? 8000 : 1500}).then(() => true).catch(() => false);
        await sleep(500);
        const out = {status: r ? r.status() : null, saved, errors: (await s.form.locator('.pkpFieldError').allInnerTexts()).map((x) => flat(x))};
        const shown = await snap(page, name, {save: out, list: await K.sidebar(s)});
        out.notices = shown.notices;
        return out;
    };
    const footId = async (s) => {
        const fid = await s.form.locator('textarea[id*="pageFooter"]').first().getAttribute('id');
        await page.waitForFunction((id) => window.tinymce && window.tinymce.get(id) && window.tinymce.get(id).initialized, fid, {timeout: T});
        return fid;
    };
    K.typeFooter = async (s, text) => {
        const fid = await footId(s);
        await page.locator(`[id="${fid}_ifr"]`).contentFrame().locator('body').click();
        await page.keyboard.press('Control+End');
        await page.keyboard.type(text);
        await sleep(300);
    };
    K.footer = async (s) => { const fid = await footId(s); return page.evaluate((id) => window.tinymce.get(id).getContent({format: 'text'}), fid); };
    /** A public page's sidebar as the visitor reads it. */
    K.pub = async (address, name, p = vis) => {
        const r = await p.goto(address).catch((e) => ({error: flat(e.message, 160)}));
        await idle(p).catch(() => {});
        const data = await p.evaluate(() => {
            const side = document.querySelector('.pkp_structure_sidebar');
            return {title: document.title, hasSidebar: !!side, blocks: side ? [...side.querySelectorAll('.pkp_block')].map((b) => {
                const h = b.querySelector('h2, .title');
                return `${b.id || b.className.replace('pkp_block ', '')}|${h ? h.textContent.trim().slice(0, 60) : ''}${h && h.classList.contains('pkp_screen_reader') ? ' (hidden)' : ''}|${(b.querySelector('.content') || b).innerText.replace(/\s+/g, ' ').trim().slice(0, 60)}`;
            }) : []};
        }).catch((e) => ({error: flat(e.message, 160)}));
        const out = {status: r && r.status ? r.status() : null, url: rel(p.url()), ...data};
        if (name) record(E.H.pre(`pub-${name}`), {...out, screen: await screen(p).catch(() => null)});
        return out;
    };
    K.del = async (m, name, label) => {
        const dlg = await m.openDelete(name);
        const words = flat(await dlg.innerText());
        const status = await m.confirmDelete();
        await sleep(900); await idle(page);
        const out = {words, status, askStillOpen: await m.deleteDialog().isVisible().catch(() => false), rows: (await K.rows(m)).map((r) => r.cell), managerOpen: await m.grid.isVisible()};
        out.notices = (await snap(page, `${label}-deleted`)).notices;
        return out;
    };
    K.url = url; K.errs = errs;
    return K;
}

const parts = {
    // A2: what a deleted block's place does, by what happens next
    async place(E) {
        const K = kit(E); const {page, fact, step, as} = E;
        for (const v of ['nothing', 'untouched', 'changed']) await step(v, async () => {
            const c = await E.mk(`p${v[0]}`, {context: BI, plugins: E.PLUGINS});
            await as(c.m, c.path);
            const o = {context: c.path};
            o.add = await K.add(await K.openManager(c.path), 'Our Partners', 'First list.');
            let s = await K.setup(c.path);
            await s.box('our-partners').check();
            await s.box('languagetoggleblockplugin').check();
            o.placed = await K.save(s, `${v}-1-placed`);
            o.home1 = (await K.pub(K.url(c.path), `${v}-1`)).blocks;
            o.del = await K.del(await K.openManager(c.path), 'our-partners', `${v}-2`);
            o.home2 = (await K.pub(K.url(c.path), `${v}-2`)).blocks;
            s = await K.setup(c.path);
            o.sidebar2 = await K.sidebar(s);
            if (v !== 'nothing') {
                await K.typeFooter(s, `Footer ${v}`);
                if (v === 'changed') await s.box(await K.other(s)).check();
                o.save = await K.save(s, `${v}-3-save`);
                if (v === 'untouched') {   // again, then the cure on the same page
                    s = await K.setup(c.path);
                    o.footerAfterReload = await K.footer(s);
                    await K.typeFooter(s, 'Footer two');
                    o.saveAgain = await K.save(s, `${v}-3-save-again`);
                } else {
                    s = await K.setup(c.path);
                    o.footerAfterReload = await K.footer(s);
                    await K.typeFooter(s, ' more');
                    o.saveNext = await K.save(s, `${v}-3-save-next`);
                }
            }
            o.readd = await K.add(await K.openManager(c.path), 'Our Partners', 'Later list.');
            o.home4 = (await K.pub(K.url(c.path), `${v}-4`)).blocks;
            s = await K.setup(c.path);
            o.sidebar4 = await K.sidebar(s);
            await K.typeFooter(s, 'Footer last');
            o.saveLast = await K.save(s, `${v}-5-save-last`);
            if (v === 'untouched') {   // the list changed ends the refusal, after another delete
                o.del2 = await K.del(await K.openManager(c.path), 'our-partners', `${v}-6`);
                s = await K.setup(c.path);
                const down = s.form.getByRole('button', {name: /^(Decrease|Increase) position of Language Toggle Block/});
                o.moveButtons = await down.count();
                await s.box('languagetoggleblockplugin').uncheck();
                o.saveChanged = await K.save(s, `${v}-7-save-changed`);
            }
            fact(v, o);
        });
    },
    // Rule 30a, A19, A21
    async bleave(E) {
        const K = kit(E); const {page, fact, step, sleep, flat} = E;
        const c = await E.mk('l', {plugins: E.PLUGINS});
        await E.as(c.m, c.path);
        fact('saved', await K.add(await K.openManager(c.path), 'Saved Block', 'Saved text.'));
        const C = [];
        for (const x of ['close', 'escape', 'shade']) for (const s of ['show', 'name-caret', 'name-left', 'content-caret', 'content-left', 'untouched']) C.push(['add', s, x]);
        C.push(['add', 'show', 'cancel'], ['add', 'name-left', 'cancel']);
        for (const x of ['close', 'escape', 'shade']) for (const s of ['name-caret', 'name-left', 'show', 'content-caret']) C.push(['edit', s, x]);
        for (const [which, state, exit] of C) await step(`${which}-${state}-${exit}`, async () => {
            const k = `${which}-${state}-${exit}`;
            let m = await K.openManager(c.path);
            const win = which === 'add' ? await m.addBlock() : await m.editBlock('saved-block');
            if (state.startsWith('name')) { await win.nameInput('en').click(); await page.keyboard.press('End'); await page.keyboard.type(which === 'edit' ? ' X' : 'Draft'); }
            if (state.startsWith('content')) await win.content('en').type(' Lost words');
            if (state === 'show') await win.showNameBox.click();
            if (/left$/.test(state)) await win.heading.click();
            await sleep(400);
            const o = {focus: await page.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName.toLowerCase()} ${a.name || a.id || ''}`.trim() : null; }), tries: []};
            const press = {cancel: () => win.cancelLink.click(), close: () => win.root.getByRole('button', {name: 'Close', exact: true}).first().click(), escape: () => page.keyboard.press('Escape'), shade: () => win.pressShade()}[exit];
            E.took();
            for (const a of ['dismiss', 'accept']) {
                E.answers.push(a);
                await press(); await sleep(1500); await idle(page);
                E.answers.length = 0;
                const open = await win.form.isVisible().catch(() => false);
                const t = {asked: E.took(), windowOpen: open, managerOpen: await m.grid.isVisible().catch(() => false)};
                if (open) t.kept = {name: await win.nameInput('en').inputValue(), text: flat(await win.content('en').text()), show: await win.showNameBox.isChecked()};
                o.tries.push(t);
                if (!open || !t.asked.length) break;
            }
            await E.snap(page, k);
            if (exit === 'shade' && which === 'add' && (state === 'untouched' || state === 'name-left')) { await win.pressShade(); await sleep(1500); o.secondPress = {asked: E.took(), managerOpen: await m.grid.isVisible().catch(() => false)}; }
            m = await K.openManager(c.path);
            o.rows = (await K.rows(m)).map((r) => r.cell);
            if (which === 'edit') { const w = await m.editBlock('saved-block'); o.stored = {name: await w.nameInput('en').inputValue(), text: flat(await w.content('en').text()), show: await w.showNameBox.isChecked()}; }
            fact(k, o);
        });
    },
    // Rules 18a, 18b, 26, A13, A4
    async names(E) {
        const K = kit(E); const {page, fact, step, sleep} = E;
        const c = await E.mk('n', {plugins: E.PLUGINS});
        await E.as(c.m, c.path);
        const NAMES = ['Our Partners', 'CALL FOR PAPERS', 'Call for Papers 2', 'News 2026 & Events', 'Q/A', 'Partners (EU', 'Partners EU)', "Editor's picks", 'Contact: us',
            'Fees?', 'v1.2 notes', '50% off', 'Books, journals', 'Under_score name', 'Événements à venir', 'Нові книги', '   ', '    ', 'Plain last'];
        let m = await K.openManager(c.path);
        const table = [];
        for (const n of NAMES) await step(`add ${n}`, async () => {
            const before = (await K.rows(m)).length;
            const a = await K.add(m, n, `Text of ${n.trim() || 'blanks'}`, n.trim() ? {} : {name: `spaces-${n.length}`});
            const now = await K.rows(m);
            table.push({typed: n, status: a.status, stillOpen: a.stillOpen, errors: a.errors, notices: a.notices, row: now.slice(before)[0] || null});
        });
        fact('added', table);
        E.errs.length = 0;
        m = await K.openManager(c.path);
        fact('columns', (await m.columnHeaders.allInnerTexts()).map((x) => x.trim()));
        await E.snap(page, 'list');
        const list = await K.rows(m);
        fact('list after reload', {list, scriptErrors: [...new Set(E.errs)]});
        const acts = [];
        for (let i = 0; i < list.length; i++) await step(`row ${i}`, async () => {
            const o = {cell: list[i].cell, arrow: list[i].arrow};
            if (list[i].arrow) for (const link of ['Edit', 'Delete']) {
                m = await K.openManager(c.path);
                const tr = m.rows.nth(i);
                await tr.locator('a.show_extras').click();
                const a = tr.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: link, exact: true});
                await a.waitFor({timeout: 5000});
                await a.click();
                await sleep(1500); await idle(page);
                const opened = link === 'Edit' ? await page.locator('form#customBlockForm').isVisible() : await m.deleteDialog().isVisible();
                o[link] = opened;
                if (link === 'Edit' && opened) o.name = await page.locator('form#customBlockForm input[name="blockTitle[en]"]').inputValue();
            }
            acts.push(o);
        });
        fact('rows', acts);
        const s0 = await K.setup(c.path);
        const boxes = await s0.form.locator('input[name="sidebar"]').evaluateAll((els) => els.map((e) => ({value: e.value, label: (e.closest('label') || e.parentElement).textContent.replace(/\n[\s\S]*/, '')})));
        fact('sidebar', boxes);
        const placed = [];
        for (const [i, b] of boxes.entries()) if (/Custom Block/.test(b.label)) await step(`place ${b.value}`, async () => {
            const s = await K.setup(c.path);
            for (const other of await s.form.locator('input[name="sidebar"]:checked').all()) await other.uncheck();
            const at = (await s.form.locator('input[name="sidebar"]').evaluateAll((els) => els.map((e) => e.value))).indexOf(b.value);
            await s.form.locator('input[name="sidebar"]').nth(at).check();
            const save = await K.save(s, `place-${String(i).padStart(2, '0')}`);
            placed.push({value: b.value, label: b.label, ...save, home: save.status === 200 ? (await K.pub(K.url(c.path))).blocks : null});
        });
        fact('placed', placed);
    },
    // a long "Block Name"
    async length(E) {
        const K = kit(E); const {page, fact, step, sleep, flat} = E;
        const c = await E.mk('w', {plugins: E.PLUGINS});
        await E.as(c.m, c.path);
        const SENTENCE = 'Our journal thanks the reviewers of the last three years for the work they have given to it, issue after issue';
        for (const [n, name] of [[80, 'abcdefghij'.repeat(8)], [81, `${'abcdefghij'.repeat(8)}k`], ['sentence', SENTENCE]]) await step(`${n}`, async () => {
            let m = await K.openManager(c.path);
            const before = (await K.rows(m)).map((r) => r.cell);
            const o = {maxlength: await (await m.addBlock()).nameInput('en').getAttribute('maxlength')};
            m = await K.openManager(c.path);
            o.add = await K.add(m, name, `Text ${n}`, {name: `len-${n}`});
            o.rowsNow = (await K.rows(m)).map((r) => r.cell);
            m = await K.openManager(c.path);
            o.rowsAfterReload = await K.rows(m);
            await E.snap(page, `len-${n}-reloaded`);
            const cell = o.rowsAfterReload.map((r) => r.cell).find((x) => !before.includes(x));
            o.nameLength = cell && cell.length;
            if (cell) {
                const s = await K.setup(c.path);
                o.sidebar = (await K.sidebar(s)).filter((x) => /Custom Block/.test(x)).map((x) => x.slice(0, 60));
                await s.box(cell).check();
                o.place = await K.save(s, `len-${n}-placed`);
                o.home = (await K.pub(K.url(c.path), `len-${n}`)).blocks;
                m = await K.openManager(c.path);
                const w = await m.editBlock(cell);
                o.edit = {name: (await w.nameInput('en').inputValue()).length, text: flat(await w.content('en').text())};
                await E.snap(page, `len-${n}-edit`);
                await w.typeName('en', 'Short name'); await w.content('en').type(' Given on Edit'); await w.blur();
                const wr = page.waitForResponse((r) => /update-?custom-?block/i.test(r.url()), {timeout: 10_000}).catch(() => null);
                await w.saveButton.click();
                const r = await wr; await sleep(1200); await idle(page);
                o.editSave = {status: r ? r.status() : null, windowOpen: await w.form.isVisible(), notices: (await E.snap(page, `len-${n}-edit-saved`)).notices};
                o.homeAfterEdit = (await K.pub(K.url(c.path), `len-${n}-after-edit`)).blocks;
                o.del = await K.del(await K.openManager(c.path), cell, `len-${n}`).catch((e) => flat(e.message, 200));
                o.rowsAfterDelete = (await K.rows(await K.openManager(c.path))).map((r2) => r2.cell);
            }
            fact(`${n}`, o);
        });
    },
    // Rules 26a, A4
    async iface(E) {
        const K = kit(E); const {page, fact, step, sleep, flat} = E;
        for (const [key, context] of [['frforms', BOTH], ['noforms', BI]]) await step(key, async () => {
            const c = await E.mk(`i${key[0]}`, {context, plugins: E.PLUGINS});
            await E.as(c.m, c.path);
            const o = {};
            let m = await K.openManager(c.path, 'fr_CA');
            const addFr = async (names, label) => {
                await m.root.locator('.pkp_controllers_grid .header a, .pkp_controllers_grid .actions a').first().click();
                const f = page.locator('form#customBlockForm');
                await f.waitFor({timeout: T}); await idle(page); await sleep(800);
                const win = new K.BlockWindow(page);
                await win.content('en').ready();
                const boxes = await f.locator('input[name^="blockTitle["]').evaluateAll((els) => els.map((e) => `${e.name}${e.offsetParent ? '' : ' (hidden)'}`));
                await f.locator('input[name^="blockTitle["]:visible').first().click(); await sleep(400);
                for (const [l, v] of Object.entries(names)) await f.locator(`input[name="blockTitle[${l}]"]`).fill(v);
                await E.snap(page, `${key}-${label}`);
                await win.blur();
                const w = page.waitForResponse((r) => /update-?custom-?block/i.test(r.url()), {timeout: 8000}).catch(() => null);
                await f.locator('button[id^="submitFormButton"], button[type=submit]').first().click();
                const r = await w; await sleep(1000); await idle(page);
                const open = await f.isVisible().catch(() => false);
                return {boxes, status: r ? r.status() : null, open, errors: open ? (await f.locator('label.error:visible').allInnerTexts()).map((x) => flat(x)) : [], rows: await K.rows(m)};
            };
            if (key === 'frforms') { o.bothNames = await addFr({en: 'English Name', fr_CA: 'Nom Français'}, 'both'); }
            o.enOnly = await addFr({en: 'Only English'}, 'en-only');
            o.enOnlySecond = await addFr({en: 'Another English'}, 'en-only-2');
            m = await K.openManager(c.path);
            o.englishList = await K.rows(m);
            await E.snap(page, `${key}-list-en`);
            const later = o.englishList.find((r) => /^[0-9a-f]{13}$/.test(r.cell));
            if (later) { const w = await m.editBlock(later.cell); o.laterEdit = {name: await w.nameInput('en').inputValue()}; o.laterDelete = (await K.del(await K.openManager(c.path), later.cell, `${key}-later`)).rows; }
            const s = await K.setup(c.path);
            o.sidebar = await K.sidebar(s);
            const blank = s.form.locator('input[name="sidebar"][value=""]');
            if (await blank.count()) { await blank.first().check(); o.placeBlank = await K.save(s, `${key}-place-blank`); }
            fact(key, o);
        });
    },
    // Rule 25a, A15
    async off(E) {
        const K = kit(E); const {page, fact} = E;
        const c = await E.mk('o', {context: BI, plugins: E.PLUGINS});
        await E.as(c.m, c.path);
        const o = {};
        o.add = await K.add(await K.openManager(c.path), 'Our Partners', 'Partner list.');
        let s = await K.setup(c.path);
        for (const v of ['our-partners', 'languagetoggleblockplugin', await K.other(s)]) await s.box(v).check();
        o.placed = await K.save(s, '1-placed');
        const tab = K.plugins(c.path);
        await tab.goto();
        o.ask = await tab.disable(CB);
        s = await K.setup(c.path);
        o.sidebarOff = await K.sidebar(s);
        await K.typeFooter(s, 'Footer while off');
        o.saveUntouched = await K.save(s, '2-save-untouched');
        s = await K.setup(c.path);
        o.footerAfterReload = await K.footer(s);
        await K.typeFooter(s, 'Footer with change');
        const move = s.form.getByRole('button', {name: /^(Decrease|Increase) position of Language Toggle Block/});
        o.moveButtons = await move.count();
        for (const b of await move.all()) if (await b.isEnabled()) { await b.click(); break; }
        o.listChanged = await K.sidebar(s);
        o.saveMoved = await K.save(s, '3-save-moved');
        s = await K.setup(c.path);
        o.footerAfterMove = await K.footer(s);
        await tab.goto(); o.enable = await tab.enable(CB);
        s = await K.setup(c.path);
        o.listOn = await K.sidebar(s);
        o.home = (await K.pub(K.url(c.path), 'on')).blocks;
        fact('off', o);
    },
    // Actors "See a custom block"
    async closed(E) {
        const K = kit(E); const {page, fact, sleep} = E;
        const c = await E.mk('c', {plugins: E.PLUGINS});
        await E.as(c.m, c.path);
        await K.add(await K.openManager(c.path), 'Our Partners', 'Partner list.');
        const s = await K.setup(c.path);
        await s.box('our-partners').check();
        const o = {placed: (await K.save(s, 'placed')).status, open: {}, closed: {}};
        const read = async (set, k) => { for (const a of ['', '/login', '/user/register', '/login/lostPassword', '/about', '/search']) { const p = await K.pub(K.url(c.path, a), `${k}${a.replace(/\W+/g, '-') || '-home'}`); set[a || '/'] = `${p.status} ${p.url} sidebar=${p.hasSidebar} ${p.blocks && p.blocks.join(' ; ')}`; } };
        await read(o.open, 'open');
        await page.goto('about:blank'); await page.goto(K.url(c.path, '/management/settings/access')); await idle(page);
        await page.getByRole('tab', {name: 'Site Access Options', exact: true}).click(); await idle(page); await sleep(600);
        const box = page.getByRole('checkbox', {name: /Users must be registered and log in to view the/}).first();
        await box.check();
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
        await page.locator('form').filter({has: box}).getByRole('button', {name: 'Save', exact: true}).click();
        o.saveClosed = (await w).status(); await idle(page);
        await E.snap(page, 'closed-ticked');
        await read(o.closed, 'closed');
        fact('closed', o);
    },
    // Side effects of a block's add, edit and delete
    async effects(E) {
        const K = kit(E); const {app, fact, sleep} = E;
        const c = await E.mk('e', {plugins: E.PLUGINS});
        const uid = sql(app, `select user_id from users where username='${c.m}'`).trim();
        await E.as(c.m, c.path);
        const n = (q) => { try { return sql(app, q).trim(); } catch (e) { return `? ${String(e.message).slice(0, 80)}`; } };
        const count = () => ({notifications: n(`select count(*) from notifications where context_id=${c.id} or user_id=${uid}`), eventLog: n(`select count(*) from event_log where user_id=${uid}`), emailLog: n(`select count(*) from email_log where sender_id=${uid}`), tasks: n(`select count(*) from edit_task_participants where user_id=${uid}`)});
        const since = new Date(Date.now() - 1000);
        const o = {before: count()};
        o.add = await K.add(await K.openManager(c.path), 'Our Partners', 'Partner list.', {name: 'add'}); o.afterAdd = count();
        const w = await (await K.openManager(c.path)).editBlock('our-partners');
        await w.content('en').type(' More.'); o.edit = await w.save(); await sleep(900); o.editNotices = (await E.snap(E.page, 'edited')).notices; o.afterEdit = count();
        o.del = await K.del(await K.openManager(c.path), 'our-partners', 'delete'); o.afterDelete = count();
        await sleep(1500);
        o.mail = await Promise.all([`${c.m}@mail.test`, 'admin@mail.test'].map((to) => app.mail.count({to, since}).catch((e) => String(e.message).slice(0, 100))));
        fact('effects', o);
    },
    // Rules 8, 24, 27, 28, A2, A7, A10 at the site: on a copy of the install, so the site's own settings stay
    async site(E) {
        const {fact, step, sleep, flat, H} = E;
        const c = await E.mk('s', {plugins: E.PLUGINS});
        const own = await ownServer(E.app);
        const b = await launch(own.app), v = await launch(own.app);
        try {
            const page = b.page, vis = v.page, app = own.app;
            page.on('dialog', (d) => d.accept().catch(() => {}));
            const K = kit({...E, app, page, vis}, {app, page, vis});
            const at = (p, l = '/en') => app.url(`/index.php/index${l}${p}`);
            const siteTab = async (top) => { await page.goto('about:blank'); await page.goto(at('/admin/settings')); await idle(page); await page.locator(`#${top}-button`).first().click(); await idle(page); await sleep(700); };
            const pt = K.plugins('index');
            const manager = async () => { await siteTab('plugins'); await pt.row(CB).waitFor({timeout: T}); return pt.openBlockManager(); };
            const setup = async () => { await siteTab('appearance'); const s = K.siteSetup(); await K.setupTab(s); return s; };
            await E.as('admin', null, page);
            const o = {};
            await step('site block', async () => {
                await siteTab('plugins'); await pt.row(CB).waitFor({timeout: T});
                o.wasOn = await pt.enabledBox(CB).isChecked();
                if (o.wasOn) { await pt.disable(CB); await siteTab('plugins'); }
                o.arrowOff = await pt.row(CB).locator('a.show_extras').count();
                if (o.arrowOff) o.linksOff = (await (await pt.openControls(CB)).getByRole('link').allInnerTexts()).map((x) => flat(x));
                await E.snap(page, 'plugins-off');
                await siteTab('plugins');
                await screen(page); o.enable = await pt.enable(CB); await sleep(600); o.enableNotices = (await screen(page)).notices;
                o.linksOn = (await (await pt.openControls(CB)).getByRole('link').allInnerTexts()).map((x) => flat(x));
                let m = await manager();
                o.add = await K.add(m, 'Site news', 'Site text.');
                o.rows = await K.rows(m);
                let s = await setup();
                await s.box('site-news').check(); o.place = await K.save(s, 'placed');
                for (const a of ['', '/login', '/user/register', '/login/lostPassword', '/about', '/about/aboutThisPublishingSystem', '/search']) { const p = await K.pub(at(a), `site${a.replace(/\W+/g, '-') || '-home'}`); o[`site ${a || '/'}`] = `${p.status} ${p.url} sidebar=${p.hasSidebar} ${p.blocks && p.blocks.join(' ; ')}`; }
                o.journalHome = (await K.pub(app.url(`/index.php/${c.path}`), 'journal-home')).blocks;
                o.del = await K.del(await manager(), 'site-news', 'site');
                o.home2 = (await K.pub(at(''))).blocks;
                s = await setup(); o.sidebar2 = (await K.sidebar(s)).slice(0, 12);
                o.saveUntouched = await K.save(s, 'save-after-delete');
                o.readd = await K.add(await manager(), 'Site news', 'Site text again.');
                o.home3 = (await K.pub(at(''))).blocks;
                s = await setup(); o.sidebar3 = (await K.sidebar(s)).filter((x) => /Custom|\[x\]/.test(x));
            });
            fact('site block', o);
            await step('site page', async () => {
                const p = {};
                await H.openNav(page, app, 'index');
                let win = await H.openItem(page);
                await win.locator('input[name="title[en]"]').fill('Site page'); await win.locator('input[name="path"]').fill('u09-site-page');
                const id = await H.boxId(win, 'content[en]');
                await H.type(page, id, 'Site text {$contactName} {$contactEmail}.');
                p.tags = await H.pickTag(page, id, /^no such tag$/);
                await E.snap(page, 'site-item-window');
                if (!(await H.itemForm(page).isVisible())) p.windowGone = true;
                p.preview = await H.preview(page, H.itemWindow(page), 'site-item-preview');
                p.save = await H.saveWindow(page, H.itemWindow(page), 'form#navigationMenuItemsForm', /update-navigation-menu-item/);
                p.read = H.short(await H.pub(vis, at('/u09-site-page'), 'site-page'));
                p.readPlain = H.short(await H.pub(vis, at('/u09-site-page', '')));
                for (const path of ['u09.site', 'deep/u09.x', '/u09lead', 'u09trail/', 'u09a//b']) {
                    await H.openNav(page, app, 'index');
                    win = await H.openItem(page);
                    await win.locator('input[name="title[en]"]').fill(`Site ${path}`); await win.locator('input[name="path"]').fill(path);
                    const s = await H.saveWindow(page, win, 'form#navigationMenuItemsForm', /update-navigation-menu-item/);
                    p[path] = {save: s, read: H.short(await H.pub(vis, at(`/${path}`), `site-page-${path.replace(/\W/g, '-')}`))};
                }
                for (const [who, u] of [['admin', 'admin'], ['manager', c.m], ['anon', null]]) {
                    const pg = u ? page : vis;
                    if (u) await E.as(u, u === 'admin' ? null : c.path, page);
                    const r = await H.pub(pg, at('/navigationMenu/preview', ''), `site-typed-${who}`);
                    p[`typed ${who}`] = {status: r.status, err: r.err, url: r.url, body: r.body, bodyLength: r.bodyLength};
                }
                fact('site page', p);
            });
        } finally { await b.close(); await v.close(); await own.close(); }
    },
};

module.exports = Object.fromEntries(Object.entries(parts).map(([k, run]) => [k, {run}]));
