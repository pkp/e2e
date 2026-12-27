// Helpers of K2/k2.js (U16 on stable-3_5_0): the "Categories" tab, the category window and a visitor's category page.
// Not a script of its own.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {screen, shot, record, idle, sql, outFile} = require('../../../probe');

const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** The files the window is given; pictures are drawn with PHP's own picture library. */
function files() {
    const dir = path.dirname(outFile('x'));
    const make = (name, code) => { const f = path.join(dir, `pic-${name}`); if (!fs.existsSync(f)) execFileSync('php', ['-r', `$i=imagecreatetruecolor(300,200); for($n=0;$n<300;$n++) imageline($i,$n,0,300-$n,200,imagecolorallocate($i,$n%255,($n*7)%255,120)); ${code}($i,$argv[1]);`, f]); return fs.readFileSync(f); };
    const png = make('a.png', 'imagepng'), jpg = make('a.jpg', 'imagejpeg'), gif = make('a.gif', 'imagegif'), webp = make('a.webp', 'imagewebp');
    const scrambled = Buffer.from(png); for (let i = Math.floor(png.length / 3); i < Math.floor(png.length / 3) + 400; i++) scrambled[i] = (i * 31) % 251;
    const text = Buffer.from('This is a text file, not a picture.\n');
    const f = (name, buffer, mimeType) => ({name, buffer, mimeType});
    return {
        png: f('photo.png', png, 'image/png'), jpg: f('photo.jpg', jpg, 'image/jpeg'), jpeg: f('photo.jpeg', jpg, 'image/jpeg'), upper: f('PHOTO.PNG', png, 'image/png'),
        gif: f('photo.gif', gif, 'image/gif'), webp: f('photo.webp', webp, 'image/webp'), txt: f('notes.txt', text, 'text/plain'),
        textPng: f('not-an-image.png', text, 'image/png'), pngAsJpg: f('cat.jpg', png, 'image/jpeg'), jpgAsPng: f('cat.png', jpg, 'image/png'), gifAsPng: f('gif.png', gif, 'image/png'), webpAsPng: f('webp.png', webp, 'image/png'),
        cutPng: f('cut-off.png', png.subarray(0, Math.floor(png.length / 2)), 'image/png'), scrambledPng: f('scrambled.png', scrambled, 'image/png'), cutJpg: f('cut-off.jpg', jpg.subarray(0, Math.floor(jpg.length / 2)), 'image/jpeg'),
    };
}

function kit(page, app, RUN) {
    // The window's editors keep Playwright's "networkidle" from firing, so idle() would wait its five seconds each time; the kit's own request count still settles the read.
    const load = page.waitForLoadState.bind(page); page.waitForLoadState = (state, o = {}) => load(state, state === 'networkidle' ? {...o, timeout: 1200} : o);
    const dlg = {answer: 'dismiss', seen: []};
    page.on('dialog', async (x) => { const leave = x.type() === 'beforeunload'; dlg.seen.push(`${x.type()}: ${x.message()} → ${leave ? 'accept' : dlg.answer}`); await (leave || dlg.answer === 'accept' ? x.accept() : x.dismiss()).catch(() => {}); });
    const bad = []; page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`); });
    const form = () => page.locator('form#categoryForm').last();
    const box = () => page.locator('#categoriesContainer');
    const K = {
        dlg, bad, form, box,
        asked: () => dlg.seen.splice(0), badNow: () => bad.splice(0).filter((x) => !/plugin-gallery/.test(x)),
        async snap(name, extra = {}, opts = {}) { let s; try { s = await screen(page); } catch (e) { s = {error: flat(e.message)}; } record(`k2-${name}`, {...s, ...extra}); await shot(page, `k2-${name}`, opts).catch(() => {}); return s; },
        async tab(ctx) { await page.goto('about:blank'); await page.goto(app.url(`/index.php/${ctx}/management/settings/context`)); await idle(page); await page.locator('#categories-button').click(); await box().locator('table').first().waitFor({timeout: T}); await idle(page); await sleep(400); return K.rows(); },
        /** The tab's rows as a person reads them: "Science", "— Physics" for a sub-category. */
        rows: () => box().evaluate((b) => [...b.querySelectorAll('tr.gridRow')].map((r) => `${r.classList.contains('category') ? '' : '— '}${r.querySelector('.gridCellContainer').innerText.trim()}`)),
        async ready() { await form().locator('[name="name[en]"]').waitFor({timeout: T}); await idle(page); await page.waitForFunction(() => { const f = [...document.querySelectorAll('form#categoryForm')].pop(); return [...f.querySelectorAll('textarea.richContent')].every((t) => window.tinymce?.get(t.id)?.initialized); }, null, {timeout: T}).catch(() => {}); await sleep(500); },
        async add() { await box().getByRole('link', {name: 'Add Category', exact: true}).click(); await K.ready(); },
        async edit(name) {
            const re = new RegExp(`^\\s*${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);
            const top = box().locator('a.pkp_linkaction_editCategory[id^="cell-"]').filter({hasText: re});
            if (await top.count()) await top.first().click();
            else { const row = box().locator('tr.gridRow').filter({has: page.locator('span.label', {hasText: re})}).first(); if (await row.locator('a.show_extras').count()) await row.locator('a.show_extras').click(); await sleep(300); await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click(); }
            await K.ready();
        },
        open: async () => (await page.locator('form#categoryForm:visible').count()) > 0,
        /** Everything the window holds and says. */
        async state() {
            if (!(await K.open())) return {open: false};
            return form().evaluate((f) => {
                const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
                const seen = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); return e.offsetParent !== null && r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden'; };
                const v = (n) => { const e = f.querySelector(`[name="${n}"]`); return e ? e.value : undefined; };
                const mce = (n) => { const e = f.querySelector(`textarea[name="${n}"]`); const m = e && window.tinymce?.get(e.id); return m ? m.getContent() : undefined; };
                const d = f.closest('[role=dialog]'); const up = f.querySelector('#plupload'); const pre = f.querySelector('#coverImagePreview img');
                const sel = (n) => { const e = f.querySelector(`select[name="${n}"]`); return e ? {chosen: e.selectedIndex < 0 ? null : e.options[e.selectedIndex].text.trim(), options: [...e.options].map((o) => o.text.trim()), disabled: e.disabled} : null; };
                const texts = (q) => [...f.querySelectorAll(q)].filter(seen).map(t).filter(Boolean);
                return {open: true, title: t(d.querySelector('h1')), name: v('name[en]'), nameFr: v('name[fr_CA]'), parent: sel('parentId'), path: v('path'), pathHelp: t(f.querySelector('.sub_label')), description: mce('description[en]'), descriptionFr: mce('description[fr_CA]'), order: sel('sortOption'),
                    upload: {state: up.className.replace('pkp_controller_fileUpload', '').trim(), shown: [...up.querySelectorAll('.pkp_uploader_drop_zone_label, .pkpUploaderFilename, .pkpUploaderError, .pkp_uploader_button_add, .pkp_uploader_button_change')].filter(seen).map(t).filter(Boolean)}, held: v('temporaryFileId') ? 'a file' : 'nothing',
                    preview: pre ? {shown: seen(pre), drawn: pre.naturalWidth > 0, size: `${pre.width}x${pre.height}`, alt: pre.alt} : null, previewLinks: [...f.querySelectorAll('#coverImagePreview a')].filter(seen).map(t),
                    ticks: [...f.querySelectorAll('input[name^="subEditors"]')].map((b) => `${b.checked ? '[x]' : '[ ]'} ${t(b.closest('label'))}`), errors: [...f.querySelectorAll('label.error')].filter(seen).map((e) => `${t(e)} [${e.tagName}; beside ${(t(e.closest('.section')?.querySelector('label')) || '').slice(0, 30)}]`),
                    inPlace: texts('#categoryFormNotification'), marked: [...f.querySelectorAll('input.error, [aria-invalid="true"]')].map((e) => e.name), spinner: (() => { const e = f.querySelector('.formButtons .pkp_spinner'); return seen(e) && getComputedStyle(e).opacity !== '0'; })(), okDisabled: f.querySelector('.submitFormButton').disabled, buttons: texts('.formButtons a, .formButtons button')};
            });
        },
        async fill({name, fr, path: p, parent, order, desc, descFr, tick = [], untick = []}) {
            const f = form(); if (name !== undefined) await f.locator('[name="name[en]"]').fill(name);
            if (fr !== undefined) { await f.locator('[name="name[en]"]').focus(); await sleep(300); await f.locator('[name="name[fr_CA]"]').fill(fr); }
            if (p !== undefined) await f.locator('[name="path"]').fill(p);
            if (parent !== undefined) await f.locator('select[name="parentId"]').selectOption({label: parent}); if (order !== undefined) await f.locator('select[name="sortOption"]').selectOption({label: order});
            if (desc !== undefined) await K.type('description[en]', desc); if (descFr !== undefined) await K.type('description[fr_CA]', descFr);
            for (const l of tick) await f.getByRole('checkbox', {name: l, exact: true}).check(); for (const l of untick) await f.getByRole('checkbox', {name: l, exact: true}).uncheck();
            await f.locator('h3').click(); await sleep(250);
        },
        async type(name, text) { const id = await form().locator(`textarea[name="${name}"]`).getAttribute('id'); if (/fr_CA/.test(name)) { const en = await form().locator('textarea[name="description[en]"]').getAttribute('id'); await page.frameLocator(`[id="${en}_ifr"]`).locator('body').click(); await sleep(500); } await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click(); await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Delete'); await page.keyboard.type(text); await sleep(300); },
        /** A file put in "Cover Image": what was sent and what the box then shows. */
        async upload(f) {
            const w = page.waitForResponse((r) => /upload-image/.test(r.url()), {timeout: 4000}).catch(() => null); await form().locator('#plupload input[type=file]').setInputFiles(f); const r = await w; await sleep(700); const s = await K.state();
            return {sent: r ? `${r.status()} ${flat(await r.text().catch(() => ''), 160)}` : 'nothing sent', upload: s.upload, held: s.held, preview: s.preview};
        },
        /** "OK": the request, the answer, then the window (or its absence) and what was said. */
        async ok(name, {wait = 1500} = {}) {
            K.badNow(); K.asked(); const w = page.waitForResponse((r) => /update-category/.test(r.url()), {timeout: 4000}).catch(() => null);
            await form().getByRole('button', {name: 'OK', exact: true}).click(); const r = await w; let body = null; if (r) body = await r.text().catch(() => ''); await sleep(wait); if (await K.open()) await K.ready().catch(() => {});
            const state = await K.state(); const s = await K.snap(name, {state}); let j = {}; try { j = JSON.parse(body); } catch (e) { j = {unparsed: flat(body, 100)}; }
            return {sent: r ? r.status() : 'nothing sent', answer: r ? {status: j.status, event: j.event && j.event.name, bytes: body.length} : null, closed: !state.open, notices: s.notices, asked: K.asked(), bad: K.badNow(), ...(state.open ? {state} : {rows: await K.rows()})};
        },
        async cancel() { K.asked(); await form().getByRole('link', {name: 'Cancel', exact: true}).click(); await sleep(1200); return {open: await K.open(), asked: K.asked()}; },
        async leave(how, answer = 'accept') { K.asked(); dlg.answer = answer; if (how === 'Close') await page.getByRole('button', {name: 'Close', exact: true}).last().click(); else if (how === 'Escape') await page.keyboard.press('Escape'); await sleep(1500); const o = {asked: K.asked(), open: await K.open()}; dlg.answer = 'dismiss'; return o; },
        /** Out of the window whatever its state, for the next step. */
        async away() { if (await K.open()) { await K.cancel().catch(() => {}); } await sleep(300); },
        /** The stored category. */
        stored(ctxId, name) {
            return sql(app, `select c.category_id||' | path='||c.path||' | parent='||coalesce((select path from categories p where p.category_id=c.parent_id),'-')||' | picture='||coalesce(c.image::text,'-') from categories c join category_settings s on s.category_id=c.category_id and s.setting_name='title' and s.locale='en' where c.context_id=${ctxId} and s.setting_value='${name.replace(/'/g, "''")}' order by 1`).trim();
        },
        editors: (ctxId, name) => sql(app, `select coalesce(string_agg(u.username||'/'||g.user_group_id, ',' order by u.username),'-') from subeditor_submission_group g join users u on u.user_id=g.user_id join category_settings s on s.category_id=g.assoc_id and s.setting_name='title' and s.locale='en' where g.context_id=${ctxId} and g.assoc_type=${CATEGORY_ASSOC} and s.setting_value='${name}'`).trim(),
    };
    return K;
}
const CATEGORY_ASSOC = 0x000020D;

/** A public page as a visitor finds it. */
async function read(page, address) {
    const r = address ? await page.goto(address).catch((e) => ({status: () => `failed: ${flat(e.message, 120)}`})) : null; await idle(page).catch(() => {});
    return {http: r ? r.status() : undefined, at: page.url().replace(/^https?:\/\/[^/]+\/index\.php\/[^/]+/, ''), ...(await page.evaluate(() => {
        const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const im = document.querySelector('.pkp_structure_main img[src*="type=category"]');
        return {title: document.title, h1: t(document.querySelector('h1')), body: t(document.querySelector('.pkp_structure_main') || document.body).slice(0, 400), header: document.querySelectorAll('header').length, links: document.querySelectorAll('a').length, picture: im ? {src: im.getAttribute('src').replace(/^https?:\/\/[^/]+/, ''), drawn: im.naturalWidth > 0, size: `${im.naturalWidth}x${im.naturalHeight}`} : null};
    }))};
}

module.exports = {T, sleep, flat, files, kit, read};
