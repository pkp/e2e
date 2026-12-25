// U11 on stable-3_5_0, claim check K1: what `main`'s kept checks do not settle
// on the Highlights tab (Settings › Website › Setup › Highlights), three apps.
// Spec: lines/stable-3_5_0/docs/specs/U11-highlights.md, Fields & validation,
// Rules 5–11, Side effects; register A1–A4, A8, A9, A11, A12; note td6.
//
// Seeds two scratch contexts of its own: one with English and French under
// "UI" and "Forms" (phases fields … profile), one with English alone (`many`),
// each with a manager. Phases (PHASES=a,b narrows; the state file is this
// script's own, per PROBE_RUN):
//   fields    the six per-language boxes: where the globe icon sits, its
//             tooltip on hover at 0/2, 1/2 and 2/2; an empty save, then the
//             flagged boxes filled one at a time ("Save" after each); the error
//             summary's buttons pressed; how long the page notice stays
//   titles    a bold word, "&", "<" and ">" in "Title": the row, the arrows'
//             names, the "Delete Highlight" sentence, the slide; a description
//             with a bold word and a link; a slide with no description
//   closeedit "Edit Highlight": Escape in each box, a click outside, leaving
//             the page; every box changed and closed unsaved, then reopened,
//             then saved; a refused save closed; the French boxes
//   image     Edit with a picture stored: what a mouse can reach, "Remove",
//             "Restore Original", a JPEG over the PNG (the stored name), a PDF
//             after "Remove", a file over the limit, "Remove file"; then td6: photo.jpg (a PNG), BMP
//             and SVG refused at "Save", a WebP stored, the panel reopened before and
//             after a reload, the slide, put right with a PNG; a refused
//             picture on "Add Highlight"
//   gif       a real GIF: on "Add Highlight", then over a stored PNG the way
//             `image` tries its four types (Rule 10b)
//   broken    a highlight whose replacement picture was refused (A11): another
//             box of it edited, "Save Order" on its list, the picture taken off
//   order     the end arrows, "Cancel", "Order" again and "Save Order" with
//             nothing moved; a side tab and back; a reload
//   side      mail around add, edit, order, delete, with a password reset as
//             the positive control; the Tasks window; the server log
//   profile   the profile's "Homepage URL" without a scheme (A2's comparison)
//   many      101 highlights added through the panel, a 102nd, "Save Order",
//             "Edit" and "Delete" past 100 (A12). About 6 minutes.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U11-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U11-stable-3_5_0/K1/k1.js
//   (PROBE_RUN=s2 for the second run.) The rest of the chunk rests on `main`'s
//   shared/playwright/checks/U11/{K1/k1.js,K1/k1-fr0924.js,K2/k2.js,SW06/sw06.js}
//   run on the same fleet. Outputs: .reports/U11-stable-3_5_0/ccK1/.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, serverLog} =
    require('../../../probe');

const ALL = ['fields', 'titles', 'closeedit', 'image', 'gif', 'broken', 'order', 'side', 'profile', 'many'];
const PHASES = process.env.PHASES ? process.env.PHASES.split(',') : ALL;
const T = 20_000;
const REPO = path.resolve(__dirname, '../../../../../../..');
const PNG = path.join(REPO, 'apps/ojs/playwright/fixtures/files/profile-image-400.png');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const dialog = (page) => page.locator('[role="dialog"]:visible').last();
const openDialogs = (page) => page.locator('[role="dialog"]:visible').count();
const ctxUrl = (app, p, rest = '', locale = 'en') => app.url(`/index.php/${p}${locale ? '/' + locale : ''}${rest}`);

async function snap(page, name, extra = {}) {
    const s = await screen(page);
    record(name, {...s, ...extra});
    await shot(page, name).catch(() => {});
    return s;
}

// --- reads -------------------------------------------------------------------
const panelState = (page) => page.locator('.highlightsListPanel').first().evaluate((root) => {
    const btn = (b) => (b.getAttribute('aria-label') || b.innerText).replace(/\s+/g, ' ').trim() + (b.disabled ? ' (disabled)' : '');
    return {
        header: [...root.querySelectorAll('.pkpHeader__actions button')].map(btn),
        empty: root.querySelector('.listPanel__empty')?.innerText.trim() ?? null,
        rows: [...root.querySelectorAll('.listPanel__item')].map((li) => li.querySelector('.listPanel__itemTitle')?.innerText.trim()),
        firstRowButtons: [...(root.querySelector('.listPanel__item')?.querySelectorAll('button') ?? [])].map(btn),
    };
}).catch((e) => ({error: String(e.message || e)}));

const imageState = (page) => field(page, 'Image').evaluate((f) => {
    const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && !e.closest('.-screenReader'); };
    const txt = (e) => e.innerText.replace(/\s+/g, ' ').trim();
    const img = f.querySelector('.pkpFormField--upload__preview img');
    return {
        preview: img ? {src: (img.getAttribute('src') || '').slice(0, 110), naturalWidth: img.naturalWidth} : null,
        previewShown: !!f.querySelector('.pkpFormField--upload__preview'),
        altText: f.querySelector('.pkpFormField--uploadImage__altTextInput')?.value ?? null,
        buttons: [...f.querySelectorAll('button')].map((b) => ({name: b.innerText.trim() || b.getAttribute('aria-label'), visible: seen(b), disabled: b.disabled})),
        dropBoxVisible: [...f.querySelectorAll('.dropzone, .vue-dropzone')].some(seen),
        files: [...f.querySelectorAll('.dz-preview')].map((p) => ({text: txt(p), visible: seen(p)})),
        errors: [...f.querySelectorAll('.pkpFieldError')].map((e) => e.innerText.trim()),
    };
}).catch((e) => ({error: String(e.message || e)}));

const footer = (page) => dialog(page).evaluate((root) => ({
    summary: root.querySelector('.pkpFormErrors')?.innerText.replace(/\s+/g, ' ').trim() ?? null,
    buttons: [...root.querySelectorAll('.pkpFormPage__footer button')].map((b) => b.innerText.trim() + (b.disabled ? ' (disabled)' : '')),
})).catch(() => null);

const slides = (page) => page.evaluate(() => {
    const block = document.querySelector('.highlights');
    if (!block) return [];
    return [...block.querySelectorAll('li.swiper-slide')].map((li) => {
        const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); const s = li.getBoundingClientRect(); return {w: Math.round(r.width), h: Math.round(r.height), insideSlide: r.left >= s.left - 1 && r.left < s.right}; };
        const img = li.querySelector('img');
        return {
            title: li.querySelector('.swiper-slide-title')?.innerHTML.trim(), titleText: li.querySelector('.swiper-slide-title')?.textContent.trim(), titleBox: box(li.querySelector('.swiper-slide-title')),
            desc: li.querySelector('.swiper-slide-desc')?.innerHTML.trim() ?? null,
            button: li.querySelector('.swiper-slide-button')?.textContent.trim(), href: li.querySelector('.swiper-slide-button')?.getAttribute('href'), resolved: li.querySelector('.swiper-slide-button')?.href, buttonBox: box(li.querySelector('.swiper-slide-button')),
            img: img ? {src: img.getAttribute('src'), alt: img.getAttribute('alt'), naturalWidth: img.naturalWidth, box: box(img)} : null,
            slideBox: box(li),
        };
    });
});

function highlightsDir(app, contextId) {
    const cfg = fs.readFileSync(path.join(app.root, 'config.test.inc.php'), 'utf8');
    const m = cfg.match(/^public_files_dir\s*=\s*(.+)$/m);
    const pub = path.resolve(app.root, m ? m[1].trim().replace(/^["']|["']$/g, '') : 'public');
    return path.join(pub, {ojs: 'journals', omp: 'presses', ops: 'contexts'}[app.name], String(contextId), 'highlights');
}
const files = (dir) => { try { return fs.readdirSync(dir).map((f) => `${f} ${fs.statSync(path.join(dir, f)).size}`); } catch { return []; } };

// --- driving -----------------------------------------------------------------
async function openTab(page, app, P) {
    await page.goto(ctxUrl(app, P, '/management/settings/website'));
    await idle(page);
    const setup = page.locator('#setup-button');
    await setup.waitFor({timeout: T});
    if ((await setup.getAttribute('aria-selected')) !== 'true') await setup.click();
    await idle(page);
    await page.locator('#setup').getByRole('tab', {name: 'Highlights', exact: true}).click();
    await page.locator('.highlightsListPanel').waitFor({timeout: T});
    await idle(page);
}
async function panelReady(page) {
    await dialog(page).locator('.pkpFormPage__footer').waitFor({timeout: T});
    await idle(page);
    await sleep(400);
}
async function openAdd(page) {
    await page.locator('.highlightsListPanel').getByRole('button', {name: 'Add Highlight', exact: true}).click();
    await panelReady(page);
}
const row = (page, title) => page.locator('.highlightsListPanel .listPanel__item').filter({hasText: title}).first();
async function openEdit(page, title) {
    await row(page, title).getByRole('button', {name: 'Edit', exact: true}).click();
    await panelReady(page);
}
function field(page, label, index = 0) {
    return dialog(page).locator('.pkpFormField').filter({has: page.locator('label.pkpFormFieldLabel'), hasText: new RegExp(`(^|\\s)${label}`)}).nth(index);
}
async function rich(page, label, index = 0) {
    const frame = field(page, label, index).locator('iframe').first();
    await frame.waitFor({timeout: T});
    await page.waitForFunction((el) => el.contentDocument?.body?.getAttribute('contenteditable') === 'true', await frame.elementHandle(), {timeout: T}).catch(() => {});
    return frame.contentFrame().locator('body');
}
async function setRich(page, label, text, index = 0) {
    const body = await rich(page, label, index);
    await body.click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    if (text) await page.keyboard.type(text);
    await sleep(200);
    return body;
}
const box = (page, label, index = 0) => field(page, label, index).locator('input.pkpFormField__input').first();
async function showFrench(page) {
    await dialog(page).locator('.pkpFormLocales').getByRole('button', {name: 'French', exact: true}).click();
    await sleep(400);
}
/** "Save" alone; the answer it brought. */
async function save(page) {
    const resp = page.waitForResponse((r) => /\/api\/v1\/highlights(\/\d+)?$/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
    await dialog(page).getByRole('button', {name: 'Save', exact: true}).click();
    const r = await resp;
    await idle(page); await sleep(600);
    return r ? {status: r.status(), body: await r.json().catch(() => null)} : null;
}
async function gone(page) {
    await page.locator('[role="dialog"]:visible').waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await sleep(500); await idle(page);
}
async function closePanel(page) {
    await dialog(page).getByRole('button', {name: 'Close', exact: true}).click();
    await gone(page);
}
async function upload(page, file) {
    const up = page.waitForResponse((r) => /temporaryFiles/.test(r.url()) && r.request().method() === 'POST', {timeout: 6000}).catch(() => null);
    await dialog(page).locator('input[type=file]').last().setInputFiles(file);
    const r = await up;
    await idle(page); await sleep(700);
    return r ? r.status() : 'no request';
}
const altBox = (page) => field(page, 'Image').locator('input.pkpFormField--uploadImage__altTextInput');
async function add(page, {title, url = 'https://example.org/x', label = 'Go', file, alt}) {
    await openAdd(page);
    await setRich(page, 'Title', title);
    await box(page, 'URL').fill(url);
    await box(page, 'Button Label').fill(label);
    if (file) { await upload(page, file); await altBox(page).fill(alt); }
    const a = await save(page);
    await gone(page);
    return a;
}
/** The home page signed out, in a browser of its own; `focus` walks "Next slide" there and pictures it. */
async function home(app, P, name, focus = null) {
    const {page, close} = await launch(app);
    try {
        await page.goto(ctxUrl(app, P, '', '')); await idle(page);
        if (focus) {
            for (let i = 0; i < 12; i++) {
                if (focus.test(await page.locator('.highlights li.swiper-slide-active .swiper-slide-title').textContent().catch(() => ''))) break;
                await page.getByRole('button', {name: 'Next slide', exact: true}).click({timeout: 3000}).catch(() => {});
                await sleep(500);
            }
        }
        const all = await slides(page);
        await snap(page, name, {slides: all});
        return all;
    } finally { await close(); }
}

/** Pictures a manager could pick: a real JPEG and WebP drawn by the browser, a BMP, a GIF and an SVG written here. */
async function pictures(page) {
    const dir = outFile('upl'); fs.mkdirSync(dir, {recursive: true});
    const out = (n, b) => { const f = path.join(dir, n); fs.writeFileSync(f, b); return f; };
    const drawn = async (type) => Buffer.from((await page.evaluate((t) => {
        const c = document.createElement('canvas'); c.width = 300; c.height = 200;
        const g = c.getContext('2d'); g.fillStyle = '#0a7'; g.fillRect(0, 0, 300, 200);
        return c.toDataURL(t, 0.9);
    }, type)).split(',')[1], 'base64');
    const w = 60, h = 40, bmp = Buffer.alloc(54 + w * h * 3, 0x55);
    bmp.fill(0, 0, 54); bmp.write('BM', 0); bmp.writeUInt32LE(bmp.length, 2); bmp.writeUInt32LE(54, 10); bmp.writeUInt32LE(40, 14);
    bmp.writeInt32LE(w, 18); bmp.writeInt32LE(h, 22); bmp.writeUInt16LE(1, 26); bmp.writeUInt16LE(24, 28); bmp.writeUInt32LE(w * h * 3, 34);
    // GIF89a, 128 colours, each pixel its own 8-bit code, the code table cleared before it would need wider codes
    const codes = [];
    for (let i = 0; i < 300 * 200; i++) { if (i % 100 === 0) codes.push(128); codes.push(Math.floor((i % 300) / 3)); }
    codes.push(129);
    const u16 = (n) => [n & 255, n >> 8], blocks = [];
    for (let i = 0; i < codes.length; i += 255) { const b = codes.slice(i, i + 255); blocks.push(b.length, ...b); }
    const gif = Buffer.from([...Buffer.from('GIF89a'), ...u16(300), ...u16(200), 0xF6, 0, 0,
        ...Array.from({length: 128}, (_, i) => [i * 2, 160, 90]).flat(),
        0x2C, 0, 0, 0, 0, ...u16(300), ...u16(200), 0, 7, ...blocks, 0, 0x3B]);
    return {
        gif: out('picture.gif', gif),
        jpeg: out('real.jpg', await drawn('image/jpeg')),
        webp: out('picture.webp', await drawn('image/webp')),
        bmp: out('picture.bmp', bmp),
        svg: out('picture.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="40"><rect width="60" height="40" fill="green"/></svg>\n'),
        pngAsJpg: out('photo.jpg', fs.readFileSync(PNG)),
        big: out('big.png', Buffer.alloc(Math.round(2.5 * 1024 * 1024))),
        pdf: out('notes.pdf', '%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n'),
    };
}

/** A sound PNG stored on the highlight `title`, then replaced by `kind`: what "Save" answers, the files, the panel, the slide. */
async function replaceWith(page, app, C, kind, pics, title, mine) {
    const im = async () => imageState(page);
    await openTab(page, app, C.P); await openEdit(page, title);
    if ((await im()).previewShown) await field(page, 'Image').getByRole('button', {name: 'Remove', exact: true}).click();
    await sleep(300);
    await upload(page, PNG); await altBox(page).fill('Conference hall');
    const good = await save(page); await gone(page);
    const goodSlide = (await home(app, C.P, `image-07-${kind}-good-home`, new RegExp(title))).find((s) => s.titleText === title);
    const r = {good: good?.status, goodFiles: mine(), goodSlide};
    await openTab(page, app, C.P); await openEdit(page, title);
    await field(page, 'Image').getByRole('button', {name: 'Remove', exact: true}).click(); await sleep(300);
    r.upload = await upload(page, pics[kind]);
    r.chosen = await im();
    const foot = await footer(page);
    if (foot?.buttons.includes('Save')) r.answer = await save(page); else r.saveOffered = foot;
    await sleep(1500); r.panelOpen = (await openDialogs(page)) > 0; r.files = mine();
    if (r.panelOpen) { r.after = await im(); r.footer = await footer(page); }
    await snap(page, `image-07-${kind}-refused`, r);
    if (await openDialogs(page)) await closePanel(page);
    await openEdit(page, title);
    const now = await im();
    await snap(page, `image-08-${kind}-reopened`, {reopened: now});
    await closePanel(page);
    await openTab(page, app, C.P); await openEdit(page, title);
    const later = await im();
    await snap(page, `image-09-${kind}-after-reload`, {reopened: later});
    await closePanel(page);
    const h = await home(app, C.P, `image-10-${kind}-home`, new RegExp(title));
    record(`image-11-${kind}`, {...r, reopened: now, afterReload: later, slide: h.find((s) => s.titleText === title)});
}

// -----------------------------------------------------------------------------
forEachApp(async (app) => {
    const stateFile = outFile('k1-state.json');
    let st = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : null;
    if (!st) {
        const t = tag('u11k1');
        const mk = async (suffix, locales) => {
            const p = `${t}${suffix}`;
            const c = await app.api.createContext({tag: p, context: {name: `U11 K1 ${p}`, acronym: 'U11K1', supportedLocales: locales, supportedFormLocales: locales},
                users: [{username: `${p}mgr`, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'}, {username: `${p}rd`, roles: ['reader'], givenName: 'Rex', familyName: 'Reader'}]});
            return {P: c.path || p, id: c.contextId, mgr: `${p}mgr`, rd: `${p}rd`};
        };
        st = {two: await mk('a', ['en', 'fr_CA']), one: await mk('b', ['en'])};
        fs.writeFileSync(stateFile, JSON.stringify(st, null, 2));
        note(`k1 ${app.name}: scratch contexts ${st.two.P} (en+fr_CA under "Forms") and ${st.one.P} (en alone, 100+ highlights)`);
    }
    const phase = async (name, C, fn) => {
        if (!PHASES.includes(name)) return;
        const {page, close} = await launch(app);
        const asked = [];
        page.on('dialog', (d) => { asked.push(`${d.type()}: ${d.message()}`); d.accept().catch(() => {}); });
        try {
            await signIn(page, C.mgr, {contextPath: C.P}); await idle(page);
            await fn(page, C, asked);
            console.log(`[k1] ${app.name} ${name} done`);
        } catch (e) {
            console.log(`[k1] ${app.name} ${name} FAILED ${String(e.stack || e).slice(0, 700)}`);
            await snap(page, `${name}-FAILED`, {error: String(e.message || e)}).catch(() => {});
        } finally { await close(); }
    };

    await phase('fields', st.two, async (page, C) => {
        await openTab(page, app, C.P);
        await openAdd(page);
        await showFrench(page);
        const icons = async () => {
            const list = [];
            const all = dialog(page).locator('.multilingualProgress');
            for (let i = 0; i < await all.count(); i++) {
                const one = all.nth(i), btn = one.locator('button');
                if (!(await btn.isVisible())) continue;
                await btn.scrollIntoViewIfNeeded();
                const where = await one.evaluate((m) => {
                    const f = m.closest('.pkpFormField'), b = m.querySelector('button').getBoundingClientRect();
                    const input = f.querySelector('input.pkpFormField__input, .tox-tinymce, .pkpFormField--richTextarea__control, .pkpFormField__control').getBoundingClientRect();
                    return {label: f.querySelector('.pkpFormFieldLabel').innerText.replace(/\s+/g, ' ').trim(), icon: {x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height)}, box: {x: Math.round(input.x), y: Math.round(input.y), w: Math.round(input.width), h: Math.round(input.height)}, ariaHidden: m.querySelector('button').getAttribute('aria-hidden'), heard: m.querySelector('.-screenReader').textContent};
                });
                await btn.hover(); await sleep(700);
                const tip = await page.locator('.v-popper__popper--shown').allInnerTexts();
                await page.mouse.move(5, 5); await sleep(500);
                list.push({...where, tooltip: tip.map((x) => x.trim())});
            }
            return list;
        };
        const empty = await icons();
        await snap(page, 'fields-01-icons', {icons: empty});
        await box(page, 'Button Label').fill('Go');
        await sleep(300);
        const one = await icons();
        await box(page, 'Button Label', 1).fill('Allez');
        await sleep(300);
        const two = await icons();
        await snap(page, 'fields-02-counts', {one: one.map((i) => [i.label, i.tooltip, i.heard]), two: two.map((i) => [i.label, i.tooltip, i.heard])});
        await closePanel(page);
        // the refused save, the flagged boxes changed one at a time
        await openAdd(page);
        const t0 = Date.now();
        const answer = await save(page);
        const noticeNow = await page.locator('.pkpNotification, .app__notifications').allInnerTexts();
        const at = {summary: await footer(page)};
        const drawn = await dialog(page).locator('.pkpFormPage__footer').evaluate((f) => [...f.querySelectorAll('button, .pkpFormErrors span, .pkpFormErrors')].map((e) => { const r = e.getBoundingClientRect(); return {text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 60), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), screenReaderOnly: !!e.closest('.-screenReader')}; }));
        await snap(page, 'fields-03-refused', {answer, noticeNow, footer: at.summary, drawn});
        // where a press leads: what holds the focus and which boxes stand in the window (y, 0 to 900)
        const focused = () => dialog(page).evaluate((d) => { const a = document.activeElement; return {focus: `${a.tagName.toLowerCase()}#${a.id} ${a.innerText?.trim().slice(0, 30) ?? ''}`, y: Object.fromEntries([...d.querySelectorAll('.pkpFormField')].filter((f) => f.offsetParent).map((f) => [f.querySelector('.pkpFormFieldLabel').innerText.trim().split('\n')[0], Math.round(f.getBoundingClientRect().y)]))}; });
        const pressed_before = await focused();
        const pressed = {before: pressed_before};
        for (const name of [/^Go to Title/, /^Go to URL/, /^Go to Button Label/, /^Jump to next error/, /^Jump to next error/]) {
            // the "Go to …" buttons are drawn for a screen reader alone (1 px), so they are reached by the keyboard
            const b = dialog(page).locator('.pkpFormErrors').getByRole('button', {name});
            if (/Jump/.test(String(name))) await b.click(); else { await b.focus(); await page.keyboard.press('Enter'); }
            await sleep(1500);
            const k = String(name); pressed[pressed[k] ? `${k} again` : k] = await focused();
        }
        // the same button by mouse, Enter held 100 ms as a hand holds it, and Space, each from the panel's foot
        const presses = {};
        const jump = dialog(page).locator('.pkpFormErrors').getByRole('button', {name: 'Jump to next error', exact: true});
        const goTitle = dialog(page).locator('.pkpFormErrors').getByRole('button', {name: /^Go to Title/});
        for (const [what, b, act] of [['Jump, mouse', jump, () => jump.click()], ['Jump, Enter', jump, () => page.keyboard.press('Enter', {delay: 100})], ['Jump, Space', jump, () => page.keyboard.press('Space', {delay: 100})],
            ['Go to Title, Enter', goTitle, () => page.keyboard.press('Enter', {delay: 100})], ['Go to Title, Space', goTitle, () => page.keyboard.press('Space', {delay: 100})]]) {
            await dialog(page).locator('.pkp-modal-scroll-container').evaluate((c) => { c.scrollTop = c.scrollHeight; });
            await b.focus(); await sleep(300);
            const from = (await focused()).y.Title;
            await act(); await sleep(1500);
            const to = await focused();
            presses[what] = {titleFrom: from, titleTo: to.y.Title, focus: to.focus};
        }
        await setRich(page, 'Title', 'Filled');
        at.title = await footer(page);
        await box(page, 'URL').fill('https://example.org/f');
        at.url = await footer(page);
        await box(page, 'Button Label').fill('Go');
        await sleep(300);
        at.label = await footer(page);
        await sleep(Math.max(0, 9000 - (Date.now() - t0)));
        const noticeLater = await page.locator('.pkpNotification, .app__notifications').allInnerTexts();
        await snap(page, 'fields-04-corrected', {footerAfterEach: at, pressed, presses, noticeLater});
        await closePanel(page);
        await loc(page, 'Add Highlight: a box\'s globe icon', page.locator('.multilingualProgress button'));
    });

    await phase('titles', st.two, async (page, C) => {
        await openTab(page, app, C.P);
        // "Special issue" with "Special" bold, from the "Formatting" button
        await openAdd(page);
        await setRich(page, 'Title', 'Special issue');
        await page.keyboard.press('Home');
        for (let i = 0; i < 7; i++) await page.keyboard.press('Shift+ArrowRight');
        await dialog(page).getByRole('button', {name: 'Formatting', exact: true}).first().click(); await sleep(400);
        await page.locator('.tox-toolbar__overflow button[aria-label="Bold"], .tox-tinymce-aux button[aria-label="Bold"]').first().click(); await sleep(300);
        const typed = await (await rich(page, 'Title')).innerHTML();
        const d = await setRich(page, 'Description', 'Read the call here');
        await page.keyboard.press('Home');
        for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+ArrowRight');
        await field(page, 'Description').getByRole('button', {name: 'Bold', exact: true}).click();
        await d.press('End');
        for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+ArrowLeft');
        await field(page, 'Description').getByRole('button', {name: 'Insert/edit link', exact: true}).click(); await sleep(500);
        await snap(page, 'titles-01-link-window');
        const url = page.locator('.tox-dialog input[type="url"], .tox-dialog .tox-control-wrap input').first();
        await url.fill('https://example.org/call'); await page.locator('.tox-dialog').getByRole('button', {name: 'Save', exact: true}).click(); await sleep(400);
        await box(page, 'URL').fill('https://example.org/special'); await box(page, 'Button Label').fill('Read');
        const a = await save(page); await gone(page);
        const b = await add(page, {title: 'Books & ideas', url: 'example.org/cfp'});
        const c = await add(page, {title: 'A < B > C'});
        const list = await panelState(page);
        await snap(page, 'titles-02-list', {typed, stored: [a, b, c].map((x) => x?.body?.title), list});
        const says = {};
        for (const t of ['Special', 'Books', 'A &lt;']) {
            await row(page, t).getByRole('button', {name: 'Delete', exact: true}).click(); await sleep(700);
            says[t] = await dialog(page).locator('.modal-content').first().evaluate((e) => ({text: e.innerText.trim(), html: e.innerHTML.replace(/<!---->/g, '').slice(0, 400)}));
            if (t === 'Special') await snap(page, 'titles-03-delete-dialog');
            await dialog(page).getByRole('button', {name: 'No', exact: true}).click(); await gone(page);
        }
        const panel = page.locator('.highlightsListPanel');
        await panel.getByRole('button', {name: 'Order', exact: true}).click(); await sleep(300);
        const arrows = await panel.locator('.listPanel__item button').evaluateAll((bs) => bs.map((x) => x.textContent.replace(/\s+/g, ' ').trim()));
        await snap(page, 'titles-04-ordering', {says, arrows});
        await panel.getByRole('button', {name: 'Cancel', exact: true}).click();
        await home(app, C.P, 'titles-05-home');
        // the address without a scheme, followed
        const v = await launch(app);
        try {
            await v.page.goto(ctxUrl(app, C.P, '', '')); await idle(v.page);
            await v.page.getByRole('button', {name: 'Next slide', exact: true}).click(); await sleep(600);
            const doc = v.page.waitForResponse((r) => r.request().resourceType() === 'document', {timeout: T}).catch(() => null);
            await v.page.locator('.highlights li.swiper-slide-active .swiper-slide-button').click();
            const r = await doc; await idle(v.page);
            await snap(v.page, 'titles-06-followed', {landed: v.page.url(), status: r?.status()});
        } finally { await v.close(); }
    });

    await phase('closeedit', st.two, async (page, C, asked) => {
        await openTab(page, app, C.P);
        const a = await add(page, {title: 'Open call', label: 'Apply', file: PNG, alt: 'Old alt'});
        const out = {added: a?.status};
        const rows = async () => (await panelState(page)).rows;
        // Escape, box by box
        for (const where of ['Title', 'Description', 'URL', 'Button Label']) {
            await openEdit(page, /Open call|draft/);
            await setRich(page, 'Title', `${where} draft`);
            if (where === 'Title' || where === 'Description') await (await rich(page, where)).click(); else await box(page, where).click();
            await page.keyboard.press('Escape'); await sleep(900); await idle(page);
            out[`Escape in ${where}`] = {panelsOpen: await openDialogs(page), rows: await rows()};
            if (await openDialogs(page)) await closePanel(page);
        }
        await snap(page, 'closeedit-01-escape', {out, asked});
        await openTab(page, app, C.P);
        out.afterReload = await rows();
        // every box changed, closed with the close control, reopened without a reload
        await openEdit(page, 'Open call');
        await showFrench(page);
        await setRich(page, 'Title', 'Unsaved title'); await setRich(page, 'Title', 'Titre non enregistré', 1);
        await setRich(page, 'Description', 'Unsaved description');
        await box(page, 'URL').fill('https://example.org/unsaved');
        await box(page, 'Button Label').fill('Unsaved');
        await altBox(page).fill('Unsaved alt');
        await closePanel(page);
        await snap(page, 'closeedit-02-closed', {rows: await rows(), asked});
        const values = async () => { return {
            title: await (await rich(page, 'Title')).innerText(), titleFr: await (await rich(page, 'Title', 1)).innerText().catch(() => null), description: await (await rich(page, 'Description')).innerText(),
            url: await box(page, 'URL').inputValue(), label: await box(page, 'Button Label').inputValue(), alt: await altBox(page).inputValue().catch(() => null)}; };
        await openEdit(page, 'Unsaved title'); await showFrench(page);
        const reopened = await values();
        await snap(page, 'closeedit-03-reopened', {reopened});
        await box(page, 'URL').fill('https://example.org/next');
        const next = await save(page); await gone(page);
        const homeNow = await home(app, C.P, 'closeedit-04-home', /Unsaved|Open call/);
        await openTab(page, app, C.P);
        const stored = await rows();
        await snap(page, 'closeedit-05-next-save', {next, stored, slide: homeNow.find((s) => /Unsaved|Open call/.test(s.titleText))});
        // a refused save, then closed
        await openEdit(page, 'Unsaved title');
        await setRich(page, 'Title', '');
        const refused = await save(page);
        const foot = await footer(page);
        await closePanel(page);
        await snap(page, 'closeedit-06-refused-closed', {refused, foot, rows: await rows()});
        await openTab(page, app, C.P);
        const back = await rows();
        // leaving the page with the edit panel open
        asked.length = 0;
        await openEdit(page, 'Unsaved title');
        await setRich(page, 'Title', 'Left behind');
        await page.goto(ctxUrl(app, C.P, '/management/settings/context')); await idle(page);
        const landed = page.url();
        await openTab(page, app, C.P);
        await snap(page, 'closeedit-07-left', {afterRefusedReload: back, landed, askedOnLeaving: [...asked], rows: await rows()});
    });

    await phase('image', st.two, async (page, C) => {
        const dir = highlightsDir(app, C.id);
        const pics = await pictures(page);
        await openTab(page, app, C.P);
        const before = files(dir);
        const a = await add(page, {title: 'Conference', label: 'Register', file: PNG, alt: 'Conference hall'});
        const mine = () => files(dir).filter((f) => f.startsWith(`${a?.body?.id}.`));
        const im = async () => imageState(page);
        const out = {before, stored: mine()};
        await openEdit(page, 'Conference');
        out.opened = await im();
        await snap(page, 'image-01-edit-with-picture', out);
        await field(page, 'Image').getByRole('button', {name: 'Remove', exact: true}).click(); await sleep(400);
        const removed = await im();
        const jpegUp = await upload(page, pics.jpeg);
        const fresh = await im();
        await snap(page, 'image-02-jpeg-chosen', {removed, jpegUp, fresh});
        await field(page, 'Image').getByRole('button', {name: 'Restore Original', exact: true}).first().click(); await sleep(500);
        const restored = await im();
        const same = await save(page); await gone(page);
        await snap(page, 'image-03-restored-saved', {restored, answer: same?.body?.image, files: mine()});
        // the JPEG kept, "Alternate text" left as it empties
        await openTab(page, app, C.P); await openEdit(page, 'Conference');
        await field(page, 'Image').getByRole('button', {name: 'Remove', exact: true}).click(); await sleep(400);
        await upload(page, pics.jpeg);
        const j = await save(page); await gone(page);
        await openTab(page, app, C.P); await openEdit(page, 'Conference');
        const jEdit = await im(); await closePanel(page);
        const jHome = await home(app, C.P, 'image-04-home-jpeg', /Conference/);
        record('image-04-jpeg-saved', {answer: j, files: mine(), reopened: jEdit, slide: jHome.find((s) => s.titleText === 'Conference')});
        // a PDF after "Remove", its "Remove file" link, closed unsaved
        await openEdit(page, 'Conference');
        await field(page, 'Image').getByRole('button', {name: 'Remove', exact: true}).click(); await sleep(400);
        const pdfUp = await upload(page, pics.pdf);
        const pdf = await im(), pdfFoot = await footer(page);
        await snap(page, 'image-05-pdf', {pdfUp, pdf, pdfFoot});
        // the other end of the size: 2.5 MiB over the 2 MiB limit, chosen next
        const bigUp = await upload(page, pics.big);
        await snap(page, 'image-05b-too-big', {bigUp, big: await im(), foot: await footer(page)});
        while (await field(page, 'Image').locator('.dz-remove').count()) { await field(page, 'Image').locator('.dz-remove').first().click(); await sleep(500); }
        const cleared = await im(), clearedFoot = await footer(page);
        await closePanel(page);
        await openTab(page, app, C.P); await openEdit(page, 'Conference');
        await snap(page, 'image-06-pdf-removed-closed', {cleared, clearedFoot, files: mine(), reopened: await im()});
        await closePanel(page);
        // td6: pictures refused at "Save"
        for (const kind of ['pngAsJpg', 'bmp', 'webp', 'svg']) await replaceWith(page, app, C, kind, pics, 'Conference', mine);
        // put right again, so the later phases start from a sound list
        await openTab(page, app, C.P); await openEdit(page, 'Conference');
        await field(page, 'Image').getByRole('button', {name: 'Remove', exact: true}).click(); await sleep(300);
        const right = await save(page); await gone(page);
        record('image-11b-put-right', {answer: right, files: mine()});
        // a refused picture on an add, then corrected in the same panel
        await openTab(page, app, C.P);
        const rowsBefore = (await panelState(page)).rows;
        await openAdd(page);
        await setRich(page, 'Title', 'Added with a wrong picture'); await box(page, 'URL').fill('https://example.org/w'); await box(page, 'Button Label').fill('Go');
        await upload(page, pics.pngAsJpg);
        const w = await save(page);
        await snap(page, 'image-12-add-refused', {answer: w, footer: await footer(page), image: await im()});
        await field(page, 'Image').getByRole('button', {name: 'Remove', exact: true}).click(); await sleep(400);
        const w2 = await save(page); await gone(page);
        const rowsNow = (await panelState(page)).rows;
        await openTab(page, app, C.P);
        await snap(page, 'image-13-add-corrected', {rowsBefore, answer: w2?.status, rowsNow, rowsReloaded: (await panelState(page)).rows, files: files(dir)});
    });

    await phase('gif', st.two, async (page, C) => {
        const dir = highlightsDir(app, C.id);
        const pics = await pictures(page);
        // on "Add Highlight"
        await openTab(page, app, C.P); await openAdd(page);
        await setRich(page, 'Title', 'Gif added'); await box(page, 'URL').fill('https://example.org/g'); await box(page, 'Button Label').fill('Go');
        const up = await upload(page, pics.gif);
        await altBox(page).fill('A green band');
        const chosen = await imageState(page);
        await shot(page, 'gif-01-chosen');
        const answer = await save(page); await sleep(1500);
        const panelOpen = (await openDialogs(page)) > 0;
        const foot = panelOpen ? await footer(page) : null;
        await snap(page, 'gif-02-add-saved', {up, chosen, answer, panelOpen, foot, files: files(dir), rows: (await panelState(page)).rows});
        const h = await home(app, C.P, 'gif-03-home', /Gif added/);
        record('gif-04-added', {slide: h.find((x) => x.titleText === 'Gif added'), files: files(dir)});
        // over a stored PNG
        await openTab(page, app, C.P);
        const a = await add(page, {title: 'Gif over', label: 'Register', file: PNG, alt: 'Conference hall'});
        await replaceWith(page, app, C, 'gif', pics, 'Gif over', () => files(dir).filter((f) => f.startsWith(`${a?.body?.id}.`)));
    });

    await phase('broken', st.two, async (page, C) => {
        await openTab(page, app, C.P);
        const pics = await pictures(page);
        for (const t of ['Br one', 'Br two', 'Br three', 'Br four']) await add(page, t === 'Br two' ? {title: t, file: PNG, alt: 'two'} : {title: t});
        const panel = page.locator('.highlightsListPanel');
        const rows = async () => (await panelState(page)).rows.filter((r) => /^Br /.test(r));
        const slidesNow = async (n) => (await home(app, C.P, n)).map((s) => s.titleText).filter((r) => /^Br /.test(r));
        const out = {before: await rows()};
        await openEdit(page, 'Br two');
        await field(page, 'Image').getByRole('button', {name: 'Remove', exact: true}).click(); await sleep(300);
        await upload(page, pics.pngAsJpg);
        out.refused = (await save(page))?.status;
        await closePanel(page);
        await openTab(page, app, C.P);
        // another box of the same highlight
        await openEdit(page, 'Br two');
        await box(page, 'URL').fill('https://example.org/other-box');
        const other = await save(page);
        await snap(page, 'broken-01-other-box', {other, footer: await footer(page), image: await imageState(page)});
        if (await openDialogs(page)) await closePanel(page);
        await openTab(page, app, C.P);
        await openEdit(page, 'Br two');
        out.urlAfterReload = await box(page, 'URL').inputValue();
        await closePanel(page);
        // "Save Order" on the list that holds it: the last row moved to the top of the three
        const order = async (title, times, dir = 'Increase') => {
            await panel.getByRole('button', {name: 'Order', exact: true}).click(); await sleep(300);
            for (let i = 0; i < times; i++) { await row(page, title).getByRole('button', {name: new RegExp(`^${dir} position of`)}).click(); await sleep(250); }
            const resp = page.waitForResponse((r) => /highlights\/order/.test(r.url()), {timeout: T});
            await panel.getByRole('button', {name: 'Save Order', exact: true}).click();
            const status = (await resp).status(); await idle(page); await sleep(600);
            return status;
        };
        // first a move below that highlight, then one above it: which of them the refused save keeps
        out.orderBelow = await order('Br four', 1);
        await dialog(page).getByRole('button', {name: 'OK', exact: true}).click(); await gone(page);
        out.belowShown = await rows();
        await openTab(page, app, C.P);
        out.belowReloaded = await rows();
        out.belowHome = await slidesNow('broken-01b-home');
        out.orderStatus = await order('Br three', 2);
        out.dialogsOpen = await openDialogs(page);
        out.dialogTitle = await dialog(page).locator('h1, h2').first().innerText().catch(() => null);
        out.header = (await panelState(page)).header;
        await snap(page, 'broken-02-save-order', out);
        await dialog(page).getByRole('button', {name: 'OK', exact: true}).click(); await gone(page);
        out.afterOk = await rows();
        out.home = await slidesNow('broken-03-home');
        await openTab(page, app, C.P);
        out.reloaded = await rows();
        // the picture taken off, the order saved again
        await openEdit(page, 'Br two');
        await field(page, 'Image').getByRole('button', {name: 'Remove', exact: true}).click(); await sleep(300);
        out.removedSave = (await save(page))?.status; await gone(page);
        out.orderAgain = await order('Br two', 1);
        out.dialogsAgain = await openDialogs(page);
        await openTab(page, app, C.P);
        out.reloadedAgain = await rows();
        out.homeAgain = await slidesNow('broken-04-home');
        await snap(page, 'broken-05-put-right', out);
    });

    await phase('order', st.two, async (page, C, asked) => {
        await openTab(page, app, C.P);
        for (const t of ['Ord A', 'Ord B', 'Ord C']) await add(page, {title: t});
        const panel = page.locator('.highlightsListPanel');
        const press = async (name) => { await panel.getByRole('button', {name, exact: true}).click(); await sleep(400); };
        const rows = async () => (await panelState(page)).rows;
        const arrow = async (i, dir) => { await panel.locator('.listPanel__item').nth(i).getByRole('button', {name: new RegExp(`^${dir} position of`)}).click(); await sleep(250); return rows(); };
        const out = {saved: await rows()};
        const last = out.saved.length - 1;
        await press('Order');
        out.header = await panelState(page);
        out.firstUp = await arrow(0, 'Increase');
        out.lastDown = await arrow(last, 'Decrease');
        out.moved = await arrow(last, 'Increase');
        await press('Cancel');
        out.afterCancel = await panelState(page);
        await snap(page, 'order-01-cancel', out);
        const homeCancel = (await home(app, C.P, 'order-02-home-after-cancel')).map((s) => s.titleText);
        await press('Order');
        const again = await rows();
        const resp = page.waitForResponse((r) => /highlights\/order/.test(r.url()), {timeout: T});
        await press('Save Order');
        const status = (await resp).status(); await idle(page);
        const homeSaved = (await home(app, C.P, 'order-03-home-after-save')).map((s) => s.titleText);
        await openTab(page, app, C.P);
        await snap(page, 'order-04-saved-unmoved', {homeCancel, again, status, homeSaved, reloaded: await rows()});
        // a side tab and back, then a reload
        await press('Order');
        const m = await arrow(0, 'Decrease');
        for (const t of ['Announcements', 'Lists']) { await page.locator('#setup').getByRole('tab', {name: t, exact: true}).click(); await idle(page); }
        await page.locator('#setup').getByRole('tab', {name: 'Highlights', exact: true}).click(); await idle(page);
        const kept = await panelState(page);
        await snap(page, 'order-05-side-tab', {moved: m, kept});
        asked.length = 0;
        await page.reload(); await idle(page);
        await openTab(page, app, C.P);
        await snap(page, 'order-06-reloaded', {asked, after: await panelState(page)});
    });

    await phase('side', st.two, async (page, C) => {
        const since = new Date(Date.now() - 1000);
        const log = serverLog(app), from = log.mark();
        await openTab(page, app, C.P);
        const a = await add(page, {title: 'Quiet one', file: PNG, alt: 'x'});
        await openEdit(page, 'Quiet one'); await box(page, 'URL').fill('https://example.org/q'); const e = await save(page); await gone(page);
        const panel = page.locator('.highlightsListPanel');
        await panel.getByRole('button', {name: 'Order', exact: true}).click(); await sleep(300);
        await row(page, 'Quiet one').getByRole('button', {name: /^Increase position of/}).click().catch(() => {});
        const o = page.waitForResponse((r) => /highlights\/order/.test(r.url()), {timeout: T});
        await panel.getByRole('button', {name: 'Save Order', exact: true}).click(); const os = (await o).status(); await idle(page); await sleep(500);
        await row(page, 'Quiet one').getByRole('button', {name: 'Delete', exact: true}).click(); await sleep(600);
        const dd = page.waitForResponse((r) => /highlights\/\d+$/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
        await dialog(page).getByRole('button', {name: 'Yes', exact: true}).click(); const ds = (await dd).status(); await gone(page);
        const lines = log.since(from, {only: `/${C.P}/`});
        const tasks = {};
        for (const who of [C.mgr, C.rd]) {
            await signIn(page, who, {contextPath: C.P}); await idle(page);
            await page.goto(ctxUrl(app, C.P, '/user/profile')); await idle(page);
            await page.getByRole('button', {name: /^Tasks/}).first().click().catch(() => {}); await sleep(1500); await idle(page);
            tasks[who] = (await screen(page)).text.dialog;
        }
        await snap(page, 'side-01-tasks', {statuses: [a?.status, e?.status, os, ds], tasks, serverLines: lines});
        await signOut(page);
        // the positive control: a password reset for the same manager
        await page.goto(ctxUrl(app, C.P, '/login/lostPassword')); await idle(page);
        const email = `${C.mgr}@mail.test`;
        await page.locator('input[name="email"]').fill(email);
        await page.locator('form#lostPasswordForm button, form.lost_password button').first().click(); await idle(page);
        const control = await app.mail.find({to: email, since}).then((m) => m.Subject).catch((x) => String(x.message));
        const mail = {};
        for (const who of [C.mgr, C.rd]) mail[who] = (await app.mail._search({to: `${who}@mail.test`, since})).messages.map((m) => m.Subject);
        await snap(page, 'side-02-mail', {control, mail});
    });

    await phase('profile', st.two, async (page, C) => {
        await page.goto(ctxUrl(app, C.P, '/user/profile')); await idle(page);
        const tab = page.getByRole('tab', {name: 'Public', exact: true}).or(page.getByRole('link', {name: 'Public', exact: true}));
        await tab.first().click(); await idle(page); await sleep(800);
        const urlBox = page.locator('input[name="userUrl"]');
        const tries = {};
        for (const v of ['example.org', 'https://example.org']) {
            await urlBox.fill(v);
            await page.locator('form#publicProfileForm button[type=submit], form#publicProfileForm .submitFormButton').first().click();
            await idle(page); await sleep(900);
            tries[v] = {text: (await page.locator('form#publicProfileForm').innerText()).replace(/\s+/g, ' ').match(/Please enter a valid URL\.?/)?.[0] ?? null};
            await snap(page, `profile-${v.startsWith('https') ? 'full' : 'bare'}`, {tries});
            await urlBox.waitFor({timeout: T});
        }
    });

    await phase('many', st.one, async (page, C) => {
        await openTab(page, app, C.P);
        const lists = [];
        page.on('response', async (r) => { if (/\/api\/v1\/highlights(\?|\/order)/.test(r.url())) { const b = await r.json().catch(() => null); lists.push({url: r.url().split('/api/v1/')[1], items: b?.items?.length, itemsMax: b?.itemsMax}); } });
        const have = (await panelState(page)).rows.length;
        const ends = (rows) => ({n: rows.length, first: rows[0], last: rows.slice(-2)});
        const at = {};
        const quick = async (i) => {
            await page.locator('.highlightsListPanel').getByRole('button', {name: 'Add Highlight', exact: true}).click();
            await dialog(page).locator('.pkpFormPage__footer').waitFor({timeout: T});
            const title = `Many ${String(i).padStart(3, '0')}`;
            // typing right after the panel lands can miss the editor: type again until the box holds the title
            for (let k = 0; k < 5; k++) {
                await setRich(page, 'Title', title);
                if ((await (await rich(page, 'Title')).innerText()).trim() === title) break;
                await sleep(500);
            }
            await box(page, 'URL').fill(`https://example.org/m${i}`); await box(page, 'Button Label').fill('Go');
            // the box can still be emptied after it held the title (the editor finishing its start): look once more
            await sleep(300);
            if ((await (await rich(page, 'Title')).innerText()).trim() !== title) await setRich(page, 'Title', title);
            const resp = page.waitForResponse((r) => /\/api\/v1\/highlights$/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
            await dialog(page).getByRole('button', {name: 'Save', exact: true}).click();
            await resp; await page.locator('.pkpFormPage__footer').waitFor({state: 'detached', timeout: T}).catch(() => {});
            await sleep(500);
        };
        for (let i = have + 1; i <= 100; i++) await quick(i);
        await idle(page); at.after100 = ends((await panelState(page)).rows);
        lists.length = 0;
        await quick(101); await idle(page); await sleep(600);
        at.after101 = ends((await panelState(page)).rows); at.lists101 = [...lists];
        await snap(page, 'many-01-after-101', {at});
        await openTab(page, app, C.P); at.reload101 = ends((await panelState(page)).rows);
        await quick(102); await idle(page); await sleep(600);
        at.after102 = ends((await panelState(page)).rows);
        const all = await home(app, C.P, 'many-02-home');
        at.home = {n: all.length, last: all.at(-1)?.titleText};
        await openTab(page, app, C.P); at.reload102 = ends((await panelState(page)).rows);
        // edit and delete past 100
        await openEdit(page, 'Many 102'); await setRich(page, 'Title', 'Many 102 edited'); await save(page); await gone(page);
        at.afterEdit = ends((await panelState(page)).rows);
        await row(page, 'Many 050').getByRole('button', {name: 'Delete', exact: true}).click(); await sleep(600);
        await dialog(page).getByRole('button', {name: 'Yes', exact: true}).click(); await gone(page);
        at.afterDelete = ends((await panelState(page)).rows);
        lists.length = 0;
        const panel = page.locator('.highlightsListPanel');
        await panel.getByRole('button', {name: 'Order', exact: true}).click(); await sleep(300);
        await row(page, 'Many 102 edited').getByRole('button', {name: /^Increase position of/}).click(); await sleep(300);
        const o = page.waitForResponse((r) => /highlights\/order/.test(r.url()), {timeout: T});
        await panel.getByRole('button', {name: 'Save Order', exact: true}).click(); await o; await idle(page); await sleep(500);
        at.afterSaveOrder = ends((await panelState(page)).rows); at.listsOrder = [...lists];
        await snap(page, 'many-03-after-save-order', {at});
        await openTab(page, app, C.P); at.reloadOrder = ends((await panelState(page)).rows);
        const h2 = await home(app, C.P, 'many-04-home-after-order'); at.homeOrder = h2.slice(-2).map((s) => s.titleText);
        // one form language: an emptied box on an edit
        await openEdit(page, 'Many 001'); await setRich(page, 'Title', ''); await box(page, 'Button Label').fill('');
        const r = await save(page);
        await snap(page, 'many-05-one-language-edit', {at, answer: r, footer: await footer(page), icons: await dialog(page).locator('.multilingualProgress').count(), languages: await dialog(page).locator('.pkpFormLocales').count()});
        await closePanel(page);
    });
});
