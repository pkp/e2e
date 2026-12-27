// Helpers of K1/k1.js (U16 on stable-3_5_0): the "Categories" tab, its "Order" mode and its questions, and every other list of categories.
// Not a script of its own.
const {screen, shot, record, idle, sql} = require('../../../probe');

const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const exactly = (s) => new RegExp(`^\\s*${esc(s)}\\s*$`);

function kit(page, app) {
    // The window's editors keep "networkidle" from firing; the kit's own request count still settles a read.
    const load = page.waitForLoadState.bind(page); page.waitForLoadState = (state, o = {}) => load(state, state === 'networkidle' ? {...o, timeout: 1200} : o);
    const seen = []; page.on('dialog', async (x) => { seen.push(`${x.type()}: ${x.message()}`); await x.accept().catch(() => {}); });
    const bad = []; page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`); });
    const calls = []; page.on('request', (r) => { if (/category-category-grid/.test(r.url())) calls.push(`${r.method()} ${r.url().replace(/^.*category-category-grid\//, '').replace(/csrfToken=[^&]*/, '')}`); });
    const box = () => page.locator('#categoriesContainer');
    const form = () => page.locator('form#categoryForm').last();
    const topRow = (name) => box().locator('tr.gridRow.category').filter({has: page.locator('td', {hasText: new RegExp(`(^|Settings)\\s*${esc(name)}\\s*$`)})}).first();
    const subRow = (name) => box().locator('tr.gridRow:not(.category)').filter({has: page.locator('td', {hasText: new RegExp(`(^|Settings)\\s*${esc(name)}\\s*$`)})}).first();
    const K = {
        box, form, topRow, subRow,
        asked: () => seen.splice(0), badNow: () => bad.splice(0).filter((x) => !/plugin-gallery/.test(x)), sentNow: () => calls.splice(0),
        async snap(name, extra = {}, opts = {}) { let s; try { s = await screen(page); } catch (e) { s = {error: flat(e.message)}; } record(`k1-${name}`, {...s, ...extra}); await shot(page, `k1-${name}`, opts).catch(() => {}); return s; },
        async tab(ctx, lang = '') {
            await page.goto('about:blank'); await page.goto(app.url(`/index.php/${ctx}${lang}/management/settings/context`)); await idle(page);
            await page.locator('#categories-button').click(); await box().locator('table').first().waitFor({timeout: T}); await idle(page); await sleep(400); return K.rows();
        },
        /** The rows top to bottom: "Science", "— Physics" for a sub-category. */
        rows: () => box().evaluate((b) => [...b.querySelectorAll('tr.gridRow')].filter((r) => !r.closest('.ui-sortable-helper')).map((r) => `${r.classList.contains('category') ? '' : '— '}${r.querySelector('.gridCellContainer').innerText.trim()}`)),
        /** Everything the list shows, control by control. */
        read: () => box().evaluate((b) => {
            const t = (e) => { if (!e) return null; const c = e.cloneNode(true); c.querySelectorAll('script').forEach((x) => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
            const drawn = (e) => { if (!e) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return e.offsetParent !== null && r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && !/rect\(/.test(s.clip); };
            const look = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} ${s.position} left=${Math.round(r.left)} clip=${s.clip} indent=${s.textIndent}`; };
            const lines = [];
            for (const tr of b.querySelectorAll('table tr')) {
                if (tr.closest('thead')) continue;
                if (tr.classList.contains('gridRow')) {
                    const arrow = tr.querySelector('a.show_extras, a.hide_extras'), cell = tr.querySelector('.gridCellContainer'), link = tr.querySelector('td a.pkp_linkaction_editCategory');
                    const label = cell.querySelector('.label, a') || cell;
                    lines.push({row: t(cell), level: tr.classList.contains('category') ? 'top' : 'sub', name: link ? 'link' : 'plain text', arrow: drawn(arrow) ? `${arrow.className} "${t(arrow)}" expanded=${arrow.getAttribute('aria-expanded')} title=${arrow.getAttribute('title')}` : 'none', x: Math.round(label.getBoundingClientRect().left), drawn: drawn(tr)});
                } else if (tr.classList.contains('row_controls')) { if (drawn(tr)) lines.push({strip: [...tr.querySelectorAll('a')].filter(drawn).map(t)}); } else if (drawn(tr)) lines.push({line: t(tr)});
            }
            return {heading: t(b.querySelector('h1,h2,h3,h4')), topLinks: [...b.querySelectorAll('.header a, .actions a')].filter(drawn).map((a) => `${t(a)}${a.closest('.ui-state-disabled, .disabled, [disabled]') || a.classList.contains('ui-state-disabled') ? ' (off)' : ''}`), topLinksHidden: [...b.querySelectorAll('.header a, .actions a')].filter((a) => !drawn(a)).map(t),
                columns: [...b.querySelectorAll('thead th')].map((h) => ({text: t(h), drawn: drawn(h), look: look(h), theadLook: look(h.closest('thead'))})), finish: [...b.querySelectorAll('.order_finish_controls a')].filter(drawn).map(t), lines};
        }),
        arrow: (row) => row.locator('a.show_extras, a.hide_extras'),
        strip: (row) => row.locator('xpath=following-sibling::tr[1][contains(@class,"row_controls")]'),
        async ready() { await form().locator('[name="name[en]"]').waitFor({timeout: T}); await idle(page); await page.waitForFunction(() => { const f = [...document.querySelectorAll('form#categoryForm')].pop(); return [...f.querySelectorAll('textarea.richContent')].every((t) => window.tinymce?.get(t.id)?.initialized); }, null, {timeout: T}).catch(() => {}); await sleep(500); },
        async add() { await box().getByRole('link', {name: 'Add Category', exact: true}).click(); await K.ready(); },
        async edit(name) {
            const top = topRow(name);
            if (await top.count()) await top.locator('a.pkp_linkaction_editCategory').click();
            else { const r = subRow(name); if (await r.locator('a.show_extras').count()) await K.arrow(r).click(); await sleep(400); await K.strip(r).getByRole('link', {name: 'Edit', exact: true}).click(); }
            await K.ready();
        },
        /** "Parent Category" as it stands: the choice, the offers, grayed out or not. */
        parent: () => form().locator('select[name="parentId"]').evaluate((e) => ({chosen: e.selectedIndex < 0 ? null : e.options[e.selectedIndex].text.trim(), offered: [...e.options].map((o) => o.text.trim()), grayed: e.disabled})),
        async ok() {
            K.badNow(); const w = page.waitForResponse((r) => /update-category/.test(r.url()), {timeout: T}).catch(() => null);
            await form().getByRole('button', {name: 'OK', exact: true}).click(); const r = await w; await sleep(1200); await idle(page);
            const s = await screen(page); return {answer: r && r.status(), closed: !(await page.locator('form#categoryForm:visible').count()), notices: s.notices, bad: K.badNow(), rows: await K.rows()};
        },
        async cancelWindow() { if (await page.locator('form#categoryForm:visible').count()) await form().getByRole('link', {name: 'Cancel', exact: true}).click(); await sleep(900); },
        async make({name, path, parent, fr}) { await K.add(); const f = form(); await f.locator('[name="name[en]"]').fill(name); if (fr) { await f.locator('[name="name[en]"]').focus(); await sleep(300); await f.locator('[name="name[fr_CA]"]').fill(fr); } await f.locator('[name="path"]').fill(path); if (parent) await f.locator('select[name="parentId"]').selectOption({label: parent}); await f.locator('h3').click(); await sleep(200); return K.ok(); },
        /** The question "Remove" opens. */
        question: () => page.locator('[data-cy="dialog"]:visible, [role="alertdialog"]:visible, [role="dialog"]:visible').last(),
        async askRemove(row) {
            if (await row.locator('a.show_extras').count()) await K.arrow(row).click(); await sleep(400);
            await K.strip(row).getByRole('link', {name: 'Remove', exact: true}).click(); await sleep(900);
            const d = K.question(); return {heading: flat(await d.locator('h1,h2,[data-cy="dialog-title"]').first().innerText().catch(() => null)), text: flat(await d.innerText()), buttons: (await d.getByRole('button').allInnerTexts()).map((x) => flat(x)), named: await d.getAttribute('aria-labelledby').then((id) => (id ? page.locator(`[id="${id}"]`).innerText().then(flat) : null)).catch(() => null)};
        },
        async answer(button) {
            K.badNow(); const w = button === 'OK' ? page.waitForResponse((r) => /delete-category/.test(r.url()), {timeout: T}).catch(() => null) : null;
            if (button === 'Escape') await page.keyboard.press('Escape'); else await K.question().getByRole('button', {name: button, exact: true}).click();
            const r = w && (await w); await sleep(1300); await idle(page); const s = await screen(page);
            return {answer: r ? `${r.status()} ${flat(await r.text().catch(() => ''), 120)}` : 'nothing sent', notices: s.notices, bad: K.badNow(), questionOpen: (await page.locator('[data-cy="dialog"]:visible, [role="dialog"]:visible').count()) > 0, rows: await K.rows()};
        },
        async order() { await box().locator('a.pkp_linkaction_orderItems').click(); await sleep(700); },
        async finish(which) {
            K.badNow(); K.sentNow(); const w = which === 'Done' ? page.waitForResponse((r) => /save-sequence/.test(r.url()), {timeout: T}).catch(() => null) : null;
            await box().getByRole('link', {name: which, exact: true}).click(); const r = w && (await w); await sleep(1300); await idle(page); const s = await screen(page);
            return {answer: r ? r.status() : 'nothing sent', notices: s.notices, bad: K.badNow(), finish: (await K.read()).finish, rows: await K.rows()};
        },
        /** Drag with the mouse: `from` held at its name, let go a little above the middle of `to` (or below it with `after`). */
        async drag(from, to, {after = false, snapAs = null, x = 60} = {}) {
            const a = await from.boundingBox(), b = await to.boundingBox(); if (!a || !b) return {held: false, why: 'no box'};
            const px = a.x + x, py = a.y + a.height / 2; await page.mouse.move(px, py); await page.mouse.down(); await sleep(200); await page.mouse.move(px, py + (b.y < a.y ? -8 : 8), {steps: 5}); await sleep(200);
            const held = await page.evaluate(() => !!document.querySelector('.ui-sortable-helper'));
            await page.mouse.move(b.x + x, after ? b.y + b.height - 3 : b.y + 4, {steps: 25}); await sleep(250); await page.mouse.move(b.x + x + 1, after ? b.y + b.height - 2 : b.y + 3, {steps: 3}); await sleep(250);
            if (snapAs) await shot(page, `k1-${snapAs}`, {viewport: true}).catch(() => {});
            await page.mouse.up(); await sleep(700); return {held, rows: await K.rows()};
        },
        stored: (ctxId) => sql(app, `select c.path||' under '||coalesce(p.path,'-')||' seq='||c.seq from categories c left join categories p on p.category_id=c.parent_id where c.context_id=${ctxId} order by c.category_id`).trim().split('\n'),
    };
    return K;
}

/** The names of a list's links or labels, in order. */
const names = (p, sel) => p.locator(sel).evaluateAll((e) => e.map((x) => x.textContent.replace(/\s+/g, ' ').trim()));

/** Every list a visitor is given: "Browse", an item's page, "Subcategories" of a parent, a preprint server's home row. */
async function visitorLists(g, app, ctx, {lang = 'en', item, parent}) {
    const WORD = app.name === 'ops' ? 'preprints' : 'catalog', VIEW = app.name === 'ojs' ? 'article/view' : app.name === 'omp' ? 'catalog/book' : 'preprint/view'; const at = (p) => app.url(`/index.php/${ctx}/${lang}${p}`); const o = {};
    await g.goto(at('')); await idle(g); o.browse = await g.locator('.block_browse li').evaluateAll((e) => e.filter((x) => /category_/.test(x.className)).map((x) => `${/is_sub/.test(x.className) ? '— ' : ''}${x.textContent.replace(/\s+/g, ' ').trim()}`));
    if (app.name === 'ops') o.homeRow = await names(g, '.categories_listing a');
    if (item) { const r = await g.goto(at(`/${VIEW}/${item}`)); await idle(g); o.item = r.status() === 200 ? await names(g, 'ul.categories a, .item.categories a') : r.status(); }
    if (parent) { const r = await g.goto(at(`/${WORD}/category/${parent}`)); await idle(g); o.subcategories = r.status() === 200 ? await names(g, '.subcategories a') : r.status(); }
    return o;
}
/** A category's page: what it answers and lists. */
async function visit(g, app, ctx, path, lang = 'en') {
    const r = await g.goto(app.url(`/index.php/${ctx}/${lang}/${app.name === 'ops' ? 'preprints' : 'catalog'}/category/${path}`)); await idle(g);
    return {http: r.status(), main: flat(await g.locator('.pkp_structure_main').first().innerText().catch(() => null), 200), h1: flat(await g.locator('h1').first().innerText().catch(() => null)), crumbs: flat(await g.locator('.cmp_breadcrumbs').first().innerText().catch(() => null)), subcategories: await names(g, '.subcategories a'), items: await names(g, '.obj_article_summary .title, .obj_monograph_summary .title, .obj_preprint_summary .title')};
}
/** The "Categories" boxes in view, with their ticks. */
const boxes = (scope) => scope.locator('fieldset, .pkpFormField--options').filter({hasText: /^\s*(Categories|Catégories)/}).last().locator('label').evaluateAll((l) => l.map((x) => `${x.querySelector('input') && x.querySelector('input').checked ? '[x] ' : '[ ] '}${x.innerText.replace(/\s+/g, ' ').trim()}`));

module.exports = {T, sleep, flat, exactly, kit, names, visitorLists, visit, boxes};
