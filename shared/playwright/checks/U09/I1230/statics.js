// I1230: the static page window, and A11's late refusals in other windows. Parts and run command: i1230.js.
const path = require('path');
const {screen, signIn, idle} = require('../../../probe');

const T = 30_000;
const SP = 'staticpagesplugin';
const NAME = /Name the file/;   // the file's name, in both windows
const PAGES = path.resolve(__dirname, '../../../pages');
const PDF = {name: 'paper.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n')};

function kit(E) {
    const {page, vis, flat, sleep, H} = E;
    const {StaticPagesTab, PluginsTab} = require(`${PAGES}/CustomContentPages.js`);
    const K = {PluginsTab};
    K.tab = (ctx) => new StaticPagesTab(page, ctx, {locale: 'en'});
    K.open = async (ctx) => { const t = K.tab(ctx); await t.goto(); await sleep(300); return t; };
    K.type = async (box, text) => { await box.click(); await page.keyboard.press('Control+a'); if (text) await page.keyboard.type(text); else await page.keyboard.press('Delete'); };
    const errors = (win) => win.form.locator('label.error:visible, .pkp_form_error:visible').allInnerTexts().then((a) => [...new Set(a.map((x) => flat(x)))]).catch(() => null);
    /** "Save" with the caret out, then the window, its messages and the notices 2.5 s on. */
    K.save = async (win) => {
        await win.heading.click(); await sleep(300);
        await screen(page);
        let sent = null;
        const on = (r) => { if (/update-?static-?page/i.test(r.url())) sent = r.status(); };
        page.on('response', on);
        await win.saveButton.click();
        await idle(page); await sleep(2500);
        page.off('response', on);
        const s = await screen(page);
        const open = await win.form.isVisible().catch(() => false);
        return {sent, open, errors: open ? await errors(win) : [], notices: s.notices};
    };
    K.leave = async (win) => { E.took(); await win.closeButton.first().click(); await sleep(1000); return {asked: E.took(), open: await win.form.isVisible().catch(() => false)}; };
    K.add = async (t, {p, title, text}) => {
        const win = await t.addPage();
        if (p !== undefined) await K.type(win.pathInput, p);
        if (title !== undefined) await K.type(win.titleInput('en'), title);
        if (text) await win.content('en').type(text);
        const r = await K.save(win);
        if (r.open) r.closing = await K.leave(win);
        return r;
    };
    K.pub = async (address, name) => {
        const d = await H.pub(vis, address, name);
        return {...H.short(d), h2: (await vis.locator('h2').allInnerTexts().catch(() => [])).slice(0, 3)};
    };
    K.topTabs = () => page.evaluate(() => { const t = document.querySelector('#plugins-button'); return t ? [...t.closest('[role="tablist"]').querySelectorAll('[role="tab"]')].map((x) => x.innerText.trim()) : null; });
    K.messages = (root) => root.locator('label.error:visible, .error:visible, .pkp_form_error:visible, .pkpFieldError:visible').allInnerTexts().then((a) => [...new Set(a.map((x) => flat(x)).filter(Boolean))]).catch(() => null);
    return K;
}
/** A submission of the context, for the windows of its workflow. */
const submission = async (E, c) => {
    const s = await E.app.api.createSubmission({tag: `${c.path}n`, context: c.path, submitter: c.u('u'), title: 'I1230 submission',
        ...(E.isOPS ? {} : {files: [{file: 'article.pdf'}]}), ...(E.isOMP ? {publicationFormats: [{name: 'PDF'}]} : {galleys: [{label: 'PDF', file: E.isOPS ? 'preprint.pdf' : 'article.pdf'}]})});
    return s.submissionId || s.id;
};
const workflow = (E, c) => { const {WorkflowPage} = require(`${PAGES}/WorkflowPage.js`); return new WorkflowPage(E.page, c.path, {labels: {publicationGroup: E.isOPS ? 'Preprint' : 'Publication'}}); };

const parts = {
    // Rules 30, 30b; A19, A21
    sleave: {apps: ['ojs', 'omp'], async run(E) {
        const K = kit(E); const {page, fact, step, sleep, flat, rel} = E;
        const c = await E.mk('sv', {plugins: E.PLUGINS});
        await E.as(c.m, c.path);
        fact('saved', await K.add(await K.open(c.path), {p: 'saved', title: 'Saved', text: 'Saved text.'}));
        const C = [];
        for (const w of ['add', 'edit']) {
            for (const f of ['title', 'path']) for (const x of ['back', 'escape', 'shade']) C.push([w, f, 'caret', x]);
            for (const x of ['back', 'escape', 'shade']) C.push([w, 'title', 'head', x]);
            for (const x of ['escape', 'back', 'shade']) C.push([w, 'content', 'caret', x]);
            for (const x of ['back', 'escape', 'shade', 'goto']) C.push([w, 'refused', 'head', x]);
            C.push([w, 'refused-again', 'head', 'back']);
        }
        for (const x of ['back', 'escape', 'shade']) C.push(['add', 'none', 'head', x], ['add', 'content', 'head', x]);
        C.push(['add', 'empty', 'head', 'back'], ['add', 'empty', 'head', 'escape'], ['add', 'taken', 'head', 'back'], ['add', 'path', 'head', 'escape'], ['add', 'title', 'head', 'goto']);
        for (const [w, change, caret, exit] of C) {
            const k = `${w}-${change}-${caret}-${exit}`;
            await step(k, async () => {
                let t = await K.open(c.path);
                const win = w === 'add' ? await t.addPage() : await t.editPage('Saved');
                const end = async (box) => { await box.click(); await page.keyboard.press('End'); await page.keyboard.type('x'); };
                const o = {};
                if (change === 'title') await end(win.titleInput('en'));
                if (change === 'path') await end(win.pathInput);
                if (change === 'content') await win.content('en').type(' Lost words');
                if (/refused|taken|empty/.test(change)) {
                    await K.type(win.pathInput, change === 'taken' ? 'saved' : change === 'empty' ? 'some-path' : 'bad path');
                    if (change !== 'empty') await K.type(win.titleInput('en'), 'Refused');
                    await win.content('en').type(' Refused words');
                    o.save = await K.save(win);
                    await win.content('en').ready().catch(() => {});
                    if (change === 'refused-again') await end(win.titleInput('en'));
                }
                if (caret === 'head') await win.heading.click();
                await sleep(400);
                o.focus = await page.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName.toLowerCase()} ${a.name || ''}`.trim() : null; });
                o.tries = [];
                E.took();
                const go = {back: () => win.closeButton.first().click(), escape: () => page.keyboard.press('Escape'), shade: () => page.locator('.DialogOverlay').last().click({position: {x: 10, y: 450}}), goto: () => page.goto(E.url(c.path, '/management/settings/context', 'en')).catch(() => {})}[exit];
                for (const a of ['dismiss', 'accept']) {
                    E.answers.push(a);
                    await go(); await sleep(1300); await idle(page).catch(() => {});
                    E.answers.length = 0;
                    const open = await win.form.isVisible().catch(() => false);
                    const r = {asked: E.took(), open, at: rel(page.url())};
                    if (open) r.kept = {path: await win.pathInput.inputValue(), title: await win.titleInput('en').inputValue(), text: flat(await win.content('en').text())};
                    o.tries.push(r);
                    if (!open || !r.asked.length) break;
                }
                await E.snap(page, k);
                t = await K.open(c.path);
                o.rows = await t.rowCells();
                if (w === 'edit') { const w2 = await t.editPage('Saved'); o.stored = {path: await w2.pathInput.inputValue(), title: await w2.titleInput('en').inputValue(), text: flat(await w2.content('en').text())}; }
                fact(k, o);
            });
        }
    }},
    // Fields "Path", "Title"; A10
    shapes: {apps: ['ojs', 'omp'], async run(E) {
        const K = kit(E); const {page, fact, step} = E;
        const c = await E.mk('sh', {plugins: E.PLUGINS});
        await E.as(c.m, c.path);
        const t = await K.open(c.path);
        const o = [];
        for (const p of ['about-us', '/lead', 'trail/', 'a//b', '/', '.', 'dot.only', 'a+b', '-', '0', '2026']) await step(`path ${p}`, async () => {
            const r = await K.add(t, {p, title: `T ${p}`, text: `Text of ${p}`});
            o.push({path: p, sent: r.sent, stays: r.open, errors: r.errors, closing: r.closing, page: r.open ? null : await K.pub(E.url(c.path, `/${p}`), `path-${p.replace(/\W/g, '_')}-${o.length}`)});
        });
        fact('paths', o);
        fact('rows', await t.rowCells());
        await E.snap(page, 'list');
        // the list's own "Path" link
        await step('link', async () => {
            const out = {};
            for (const p of ['/lead', 'trail/', 'a//b']) {
                const a = t.pathLink(`T ${p}`);
                const [tab] = await Promise.all([page.context().waitForEvent('page', {timeout: 6000}).catch(() => null), a.click()]);
                if (tab) { await tab.waitForLoadState('load').catch(() => {}); const d = await E.H.readPublic(tab); out[p] = {url: d.url, title: d.title, text: E.flat(d.body, 120)}; await tab.close(); } else out[p] = 'no new tab';
            }
            fact('path links', out);
        });
        await step('titles', async () => {
            const r = {spaces: await K.add(t, {p: 'spaces', title: '   ', text: 'Spaces text'})};
            r.rows = await t.rowCells();
            await E.snap(page, 'list-spaces');
            r.page = await K.pub(E.url(c.path, '/spaces'), 'spaces-page');
            fact('titles', r);
        });
    }},
    // Rule 15, the retired A12
    stale: {apps: ['ojs', 'omp'], async run(E) {
        const K = kit(E); const {page, fact, step, sleep, flat, H} = E;
        const c = await E.mk('st', {plugins: E.PLUGINS});
        await E.as(c.m, c.path);
        await K.add(await K.open(c.path), {p: 'kept', title: 'Kept', text: 'Kept text.'});
        const pt = new K.PluginsTab(page, c.path, {locale: 'en'});
        const presses = {
            add: (t) => t.addLink.click(),
            edit: async (t) => (await t.rowControl('Kept', 'Edit')).click(),
            delete: async (t) => { await (await t.rowControl('Kept', 'Delete')).click(); await t.deleteDialog().waitFor({timeout: T}); await sleep(300); await t.deleteDialogButton('OK').click(); },
            // a window opened before the untick, saved after it (another tab unticks)
        };
        for (const [k, fn] of Object.entries(presses)) await step(k, async () => {
            await pt.goto();
            if (!(await pt.enabledBox(SP).isChecked())) { await pt.enable(SP); await pt.goto(); }
            const o = {ask: await pt.disable(SP)};
            const t = K.tab(c.path);
            await t.tabButton.click(); await idle(page); await sleep(800);
            o.rows = await t.rowCells();
            await screen(page);
            E.bad.length = 0; E.errs.length = 0;
            const from = E.log.mark();
            await fn(t); await sleep(2500); await idle(page).catch(() => {});
            const dialogs = () => page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').evaluateAll((e) => e.map((d) => ({text: d.innerText.replace(/\s+/g, ' ').trim().slice(0, 300), spinner: [...d.querySelectorAll('.pkp_spinner, .pkp_loading, [class*="pinner"]')].filter((x) => x.offsetParent).length})));
            const s = await E.snap(page, k, {dialogs: await dialogs()});
            Object.assign(o, {dialogs: await dialogs(), answers: E.bad.slice(), scriptErrors: E.errs.slice(), notices: s.notices, log: E.log.since(from, {only: `/${c.path}/`}).map((x) => flat(x, 260)).slice(0, 8)});
            const ok = page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').filter({hasText: 'unexpected error'}).last().getByRole('button', {name: 'OK', exact: true});
            if (await ok.count()) { await ok.click(); await sleep(900); o.afterOk = await dialogs(); }
            await pt.goto(); await pt.enable(SP);
            o.pagesAfter = await (await K.open(c.path)).rowCells();
            o.page = H.short(await H.pub(E.vis, E.url(c.path, '/kept')));
            fact(k, o);
        });
    }},
    // A11: a submission file's "Edit"
    file: {apps: ['ojs', 'omp'], async run(E) {
        const K = kit(E); const {page, fact, sleep, flat} = E;
        const {FileList} = require(`${PAGES}/SubmissionFilesPages.js`);
        const c = await E.mk('f', {users: {m: 'manager', u: 'author'}});
        const id = await submission(E, c);
        await E.as(c.m, c.path);
        const f = workflow(E, c);
        await f.gotoEditorial(id); await idle(page); await sleep(1000);
        const list = new FileList(page, f, 'Submission Files');
        await E.snap(page, 'workflow');
        const o = {names: await list.names().catch((e) => flat(e.message, 120))};
        const win = () => page.getByRole('dialog', {name: 'Edit a file', exact: true});
        const box = () => win().getByRole('textbox', {name: NAME}).first();
        const openEdit = async () => { const row = list.rows().first(); o.menu = await list.menuEntries(row); await list.choose(row, 'Update File Details'); await box().waitFor({timeout: T}); await idle(page); await sleep(600); };
        const out = () => win().locator('h1').first().click();
        const press = async (name) => {
            let sent = null;
            const on = (r) => { if (/save-?metadata|files\/\d+/i.test(r.url()) && r.request().method() !== 'GET') sent = `${r.status()} ${E.rel(r.url()).slice(0, 90)}`; };
            page.on('response', on);
            const r = await E.noticed(async () => { await win().getByRole('button', {name: 'Save', exact: true}).click(); });
            page.off('response', on);
            const open = (await win().count()) > 0;
            await E.snap(page, name);
            return {sent, notices: r.notices, open, value: open ? await box().inputValue() : null, messages: open ? await K.messages(win()) : [], text: open ? flat(await win().innerText(), 300) : null};
        };
        await openEdit();
        o.heading = flat(await win().locator('h1').first().innerText()); o.arrives = await box().inputValue(); o.form = await box().evaluate((e) => ({name: e.name, id: e.form && e.form.id, vue: !!(e.form && e.form.classList.contains('pkpForm'))}));
        await E.snap(page, 'edit-window');
        await K.type(box(), '   '); await out(); o.spaces = await press('spaces');
        if (o.spaces.open) { await K.type(box(), 'renamed.pdf'); await out(); o.good = await press('good'); }
        o.namesAfter = await list.names().catch(() => null);
        await openEdit();
        await K.type(box(), ''); await out(); o.empty = await press('empty');
        if (o.empty.open) { await K.type(box(), 'renamed-again.pdf'); await out(); o.good2 = await press('good-after-empty'); }
        // refused, then the window closed, then the next page
        await f.gotoEditorial(id); await idle(page); await sleep(800);
        await openEdit(); await K.type(box(), '   '); await out(); o.spacesThenCancel = await press('spaces-2');
        E.took();
        if (o.spacesThenCancel.open) o.cancel = await E.noticed(async () => { await win().getByRole('button', {name: 'Cancel', exact: true}).or(win().getByRole('link', {name: 'Cancel', exact: true})).first().click(); });
        o.asked = E.took();
        o.reload = await E.noticed(async () => { await page.reload(); });
        fact('file', o);
    }},
    // A11: the upload window's "Review Details"
    wizard: {apps: ['ojs', 'ops'], async run(E) {
        const K = kit(E); const {page, fact, sleep, flat} = E;
        const {GalleyManager} = require(`${PAGES}/GalleysPages.js`);
        const {UploadWizard} = require(`${PAGES}/SubmissionFilesPages.js`);
        const c = await E.mk('g', {users: {m: 'manager', u: 'author'}});
        const id = await submission(E, c);
        await E.as(c.m, c.path);
        const f = workflow(E, c);
        await f.gotoEditorial(id); await idle(page);
        const link = f.menuLink('Galleys');
        if (!(await link.last().isVisible().catch(() => false))) await f.publicationGroup().click();
        await link.last().click(); await idle(page); await sleep(800);
        const g = new GalleyManager(page, f);
        const a = await g.openCreate();
        await a.type(a.labelBox(), 'W1');
        await a.saveButton().click(); await idle(page);
        const w = new UploadWizard(page, 'Upload a File Ready for Publication');
        await w.expectOpen();
        await w.componentSelect().selectOption({index: 1});
        await w.attach(PDF, PDF.name);
        await w.continueButton().click(); await sleep(1500); await idle(page);
        const d = w.dialog();
        const box = () => d.getByRole('textbox', {name: NAME}).first();
        await box().waitFor({timeout: T});
        await E.snap(page, 'step-2');
        const press = async (name) => {
            const r = await E.noticed(async () => { await w.continueButton().click(); });
            await E.snap(page, name);
            return {notices: r.notices, step: flat(await d.locator('[role="tab"][aria-selected="true"]').innerText().catch(() => null)), value: await box().inputValue({timeout: 1000}).catch(() => null), messages: await K.messages(d)};
        };
        const o = {arrives: await box().inputValue()};
        await K.type(box(), '   '); await d.locator('h1').first().click(); o.spaces = await press('spaces');
        if (await box().isVisible().catch(() => false)) { await K.type(box(), 'good.pdf'); await d.locator('h1').first().click(); o.good = await press('good'); }
        fact('wizard', o);
    }},
    // A11: "Assign Participant"
    assign: {async run(E) {
        const K = kit(E); const {page, fact, sleep, flat} = E;
        const c = await E.mk('ap', {users: {m: 'manager', u: 'author', s: 'sectionEditor'}});
        const id = await submission(E, c);
        await E.as(c.m, c.path);
        const f = workflow(E, c);
        const open = async () => {
            await f.gotoEditorial(id, E.isOPS ? {menuKey: 'workflow_5'} : {}); await idle(page); await sleep(1000);
            await f.dialog().locator('button').filter({hasText: /^\s*Assign\s*$/}).first().click();
            const d = page.locator('[role="dialog"]:visible').filter({has: page.locator('select[name="filterUserGroupId"]')}).last();
            await d.locator('select[name="filterUserGroupId"]').waitFor({timeout: T}); await idle(page); await sleep(800);
            return d;
        };
        const press = async (d, name) => { const r = await E.noticed(async () => { await d.getByRole('button', {name: 'OK', exact: true}).last().click(); }); await E.snap(page, name); return {notices: r.notices, open: await d.isVisible().catch(() => false), messages: await K.messages(d)}; };
        const o = {};
        let d = await open();
        o.heading = flat(await d.locator('h1').first().innerText());
        await E.snap(page, 'window');
        // a role with somebody in it, "OK" with nobody chosen, then the same window with the person chosen
        const find = async () => { await d.locator('select[name="filterUserGroupId"]').selectOption({label: E.isOPS ? 'Moderator' : E.isOMP ? 'Series editor' : 'Section editor'}); await d.getByRole('button', {name: 'Search', exact: true}).click(); await idle(page); await sleep(900); return d.locator('input[name="userId"]').count(); };
        o.people = await find();
        o.nobody = await press(d, 'nobody');
        if (o.nobody.open) {
            o.peopleAfter = await d.locator('input[name="userId"]').count() || await find();
            await d.locator('input[name="userId"]').first().click(); await sleep(600);
            o.somebody = await press(d, 'somebody');
        }
        d = await open().catch(() => null);
        if (d) { o.nobody2 = await press(d, 'nobody-2'); }
        o.reload = await E.noticed(async () => { await page.reload(); });
        o.asked = E.took();
        fact('assign', o);
    }},
    // A11: the refusal of a session that ended meanwhile
    token: {async run(E) {
        const K = kit(E); const {page, fact, step, sleep, flat, rel} = E;
        const c = await E.mk('tk', {plugins: {...E.PLUGINS, citationstylelanguageplugin: {enabled: true}, ...(E.isOJS ? {announcementfeedplugin: {enabled: true}} : {})}});
        await E.as(c.m, c.path);
        const again = async () => { const p2 = await page.context().newPage(); await signIn(p2, c.m, {contextPath: c.path}); await idle(p2); await p2.close(); };
        const plugin = async (id) => {
            const pt = new K.PluginsTab(page, c.path, {locale: 'en'});
            await pt.goto();
            if (!(await pt.enabledBox(id).isChecked())) await pt.enable(id);
            await pt.controlLink(await pt.openControls(id), 'Settings').click();
        };
        const C = {
            csl: [() => plugin('citationstylelanguageplugin'), 'input[name="publisherLocation"]'],
            ...(E.isOJS ? {feed: [() => plugin('announcementfeedplugin'), 'input[name="recentItems"]'],
                pubmed: [async () => { await page.goto(E.url(c.path, '/management/importexport/plugin/PubMedExportPlugin', 'en')); await idle(page); const s = page.getByRole('tab', {name: /Settings/}).first(); if (await s.count()) await s.click(); }, 'input[name="nlmTitle"]']} : {}),
            ...(E.isOMP ? {browse: [() => plugin('browseblockplugin'), 'input[name="browseNewReleases"]']} : {}),
            ...(E.hasStatic ? {static: [async () => { await (await K.open(c.path)).addPage(); }, 'form#staticPageForm input[name="path"]']} : {}),
        };
        for (const [k, [openIt, sel]] of Object.entries(C)) await step(k, async () => {
            const o = {};
            await openIt();
            const field = page.locator(sel).filter({visible: true}).first();
            await field.waitFor({timeout: T}); await idle(page); await sleep(700);
            const form = page.locator(`form[id="${await field.evaluate((e) => e.form.id)}"]`).first();
            await E.snap(page, `${k}-window`);
            const box = (await field.getAttribute('type')) === 'checkbox';
            if (box) await field.click(); else await K.type(field, k === 'feed' ? '7' : 'token-word');
            if (k === 'static') await K.type(form.locator('input[name="title[en]"]'), 'Token word');
            await again();
            const press = async (name) => {
                let sent = null;
                const on = (r) => { if (r.request().method() === 'POST' && /manage|update-static|PubMed/i.test(r.url())) sent = `${r.status()} ${rel(r.url()).slice(0, 120)}`; };
                page.on('response', on);
                const r = await E.noticed(async () => { await form.locator('.submitFormButton, button[type="submit"]').filter({visible: true}).last().click(); });
                page.off('response', on);
                const open = await form.isVisible().catch(() => false);
                await E.snap(page, name);
                return {sent, notices: r.notices, open, url: rel(page.url()), value: open ? (box ? await field.isChecked() : await field.inputValue()) : null, messages: open ? await K.messages(form) : [], text: open ? null : flat(await page.locator('main, body').first().innerText().catch(() => ''), 160)};
            };
            o.refused = await press(`${k}-refused`);
            if (o.refused.open) o.again = await press(`${k}-again`);
            o.nextPage = await E.noticed(async () => { await page.goto(E.url(c.path, '/dashboard/editorial', 'en')); });
            o.asked = E.took();
            fact(k, o);
        });
    }},
};
module.exports = parts;
