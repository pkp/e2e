// U11 claim check I1230, the Highlights tab's parts (run through i1230.js, whose header has the commands).
// Adapted for `main` from the 3.5 build-out's K1/k1.js. Each PART seeds a scratch context of its own
// (English and French under "Forms"; `many` English alone) and keeps its path in state-<PART>-<run>-<app>.json.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, ownServer, outFile, apiAs, serverLog} =
    require('../../../probe');

const PART = process.env.PART;
const T = 20_000;
const REPO = path.resolve(__dirname, '../../../../..');
const PNG = path.join(REPO, 'apps/ojs/playwright/fixtures/files/profile-image-400.png');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const dialog = (page) => page.locator('[role="dialog"]:visible').last();
const openDialogs = (page) => page.locator('[role="dialog"]:visible').count();
/** An address of the journal at path `p`, or of the site when `p` is null. */
const ctxUrl = (app, p, rest = '', locale = 'en') => app.url(`/index.php/${p ?? 'index'}${locale ? '/' + locale : ''}${rest}`);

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
        errorBox: [...f.querySelectorAll('.pkpFieldError')].map((e) => { const r = e.getBoundingClientRect(); return {w: Math.round(r.width), h: Math.round(r.height), pieces: e.children.length}; }),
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
    await page.goto(ctxUrl(app, P, P === null ? '/admin/settings' : '/management/settings/website'));
    await idle(page);
    const setup = page.locator('#setup-button').first(); // Site Settings carry two
    await setup.waitFor({timeout: T});
    if ((await setup.getAttribute('aria-selected')) !== 'true') await setup.click();
    await idle(page);
    await page.getByRole('tab', {name: 'Highlights', exact: true}).first().click();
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
    const stateFile = outFile(`state-${PART}.json`);
    let st = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : null;
    if (!st) {
        const p = tag(`u11i30${PART.slice(0, 3)}`), locales = PART === 'many' ? ['en'] : ['en', 'fr_CA'];
        const c = await app.api.createContext({tag: p, context: {name: `U11 I1230 ${p}`, acronym: 'U11I30', supportedLocales: locales, supportedFormLocales: locales},
            users: [{username: `${p}mgr`, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'}]});
        st = {P: c.path || p, id: c.contextId, mgr: `${p}mgr`};
        fs.writeFileSync(stateFile, JSON.stringify(st, null, 2));
        note(`i1230 ${app.name} ${PART}: scratch context ${st.P} (manager <path>mgr, ${locales.join(' + ')} under "Forms")`);
    }
    const phase = async (name, C, fn, on = app) => {
        if (PART !== name) return;
        const {page, close} = await launch(on);
        const asked = [];
        page.on('dialog', (d) => { asked.push(`${d.type()}: ${d.message()}`); d.accept().catch(() => {}); });
        try {
            if (C.P === null) await signIn(page, 'admin'); else await signIn(page, C.mgr, {contextPath: C.P});
            await idle(page);
            await fn(page, C, asked);
            console.log(`[i1230] ${app.name} ${name} done`);
        } catch (e) {
            console.log(`[i1230] ${app.name} ${name} FAILED ${String(e.stack || e).slice(0, 700)}`);
            await snap(page, `${name}-FAILED`, {error: String(e.message || e)}).catch(() => {});
        } finally { await close(); }
    };

    // The site's own highlights on a copy of the install: main saves them (A5 is 3.5's alone).
    if (PART === 'site') {
        const own = await ownServer(app), A = own.app;
        const {table} = app.contextTables;
        const q = (s) => sql(A, s);
        const blocks = (page) => page.evaluate(() => {
            const main = document.querySelector('.pkp_structure_main'), div = main && [...main.children].find((c) => c.tagName === 'DIV');
            const h = document.querySelector('.highlights');
            return {url: location.href.replace(/^https?:\/\/[^/]+/, ''), pageTitle: document.title, carousels: document.querySelectorAll('.highlights').length,
                blocks: div ? [...div.children].filter((c) => c.getBoundingClientRect().height > 0).map((c) => `${c.className || c.tagName}: ${(c.querySelector('h1,h2,h3')?.innerText || c.innerText).replace(/\s+/g, ' ').trim().slice(0, 40)}`) : null,
                slides: h ? [...h.querySelectorAll('li.swiper-slide')].map((li) => li.querySelector('.swiper-slide-title')?.textContent.trim()) : []};
        });
        const visit = async (page, name, url = A.url('/index.php/index')) => { const r = await page.goto(url); await idle(page); const b = {status: r?.status(), ...(await blocks(page))}; await snap(page, name, {home: b}); return b; };
        try {
            await phase('site', {P: null}, async (page, C, asked) => {
                const out = {publicContexts: Number(q(`select count(*) from ${table} where enabled = 1`)), otherSiteHighlights: Number(q('select count(*) from highlights where context_id is null'))};
                if (out.publicContexts < 2) throw new Error('needs two public contexts on the fleet');
                for (const [n, l, v] of [['about', 'en', '<p>About this site, I1230.</p>'], ['enableAnnouncements', '', '1'], ['numAnnouncementsHomepage', '', '3']]) q(`delete from site_settings where setting_name = '${n}' and locale = '${l}'; insert into site_settings (setting_name, locale, setting_value) values ('${n}', '${l}', '${v}')`);
                const {page: guest, close} = await launch(A);
                try {
                    const pics = await pictures(page);
                    const panel = page.locator('.highlightsListPanel').first();
                    const rows = async () => (await panelState(page)).rows;
                    await openTab(page, A, null);
                    out.arrived = await panelState(page);
                    out.adds = [];
                    for (const t of ['Site one', 'Site two', 'Site three']) out.adds.push((await add(page, t === 'Site two' ? {title: t, file: PNG, alt: 'two'} : {title: t}))?.status);
                    out.rows = await rows();
                    await snap(page, 'site-01-tab', out);
                    out.home = await visit(guest, 'site-02-home');
                    out.journalHome = await visit(guest, 'site-02b-journal-home', A.url(`/index.php/${app.contextPath}`));
                    // A11 on the site's list
                    await openEdit(page, 'Site two');
                    await field(page, 'Image').getByRole('button', {name: 'Remove', exact: true}).click(); await sleep(300);
                    await upload(page, pics.pngAsJpg);
                    out.refused = await save(page); await snap(page, 'site-03-refused', {image: await imageState(page)});
                    await closePanel(page); await openTab(page, A, null);
                    await openEdit(page, 'Site two'); await box(page, 'URL').fill('https://example.org/other-box');
                    out.otherBox = await save(page); await snap(page, 'site-04-other-box', {footer: await footer(page), image: await imageState(page)});
                    if (await openDialogs(page)) await closePanel(page);
                    await openTab(page, A, null);
                    await panel.getByRole('button', {name: 'Order', exact: true}).click(); await sleep(300);
                    await row(page, 'Site three').getByRole('button', {name: /^Increase position of/}).click(); await sleep(250);
                    const resp = page.waitForResponse((r) => /highlights\/order/.test(r.url()), {timeout: T});
                    await panel.getByRole('button', {name: 'Save Order', exact: true}).click();
                    out.orderStatus = (await resp).status(); await idle(page); await sleep(600);
                    out.orderDialog = (await openDialogs(page)) ? await dialog(page).locator('h1, h2').first().innerText().catch(() => null) : null;
                    await snap(page, 'site-05-order');
                    if (await openDialogs(page)) { await dialog(page).getByRole('button', {name: 'OK', exact: true}).click(); await gone(page); }
                    await openTab(page, A, null); out.orderReloaded = await rows();
                    await openEdit(page, 'Site two');
                    out.urlStored = await box(page, 'URL').inputValue();
                    await field(page, 'Image').getByRole('button', {name: 'Remove', exact: true}).click(); await sleep(300);
                    out.putRight = (await save(page))?.status; await gone(page);
                    // Rule 13: one public journal beside hidden ones
                    q(`update ${table} set enabled = 0 where path <> '${app.contextPath}'`);
                    out.onePublic = {signedOut: await visit(guest, 'site-06-one-public'), signedOutEn: await visit(guest, 'site-06b-one-public-en', A.url('/index.php/index/en'))};
                    await openTab(page, A, null);
                    out.onePublic.tabs = await page.getByRole('tab').evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => e.innerText.trim()));
                    out.onePublic.add = await add(page, {title: 'Site unseen'}); out.onePublic.rows = await rows();
                    await snap(page, 'site-07-one-public-tab', {rows: out.onePublic.rows});
                    out.onePublic.afterAdd = await visit(guest, 'site-08-one-public-after-add');
                    out.onePublic.admin = await visit(page, 'site-08b-one-public-admin');
                    // two public again, then none
                    q(`update ${table} set enabled = 1`);
                    out.manyPublicAgain = await visit(guest, 'site-09-many-public');
                    q(`update ${table} set enabled = 0`);
                    out.nonePublic = {signedOut: await visit(guest, 'site-10-none-public'), admin: await visit(page, 'site-10b-none-public-admin')};
                    await openTab(page, A, null);
                    for (const t of await rows()) { await row(page, t).getByRole('button', {name: 'Delete', exact: true}).click(); await sleep(600); await dialog(page).getByRole('button', {name: 'Yes', exact: true}).click(); await gone(page); await idle(page); }
                    out.emptied = await panelState(page);
                } finally { await close(); record('site-facts', out); console.log(`[i1230] ${app.name} site ${JSON.stringify(out)}`); }
            }, A);
        } finally { await own.close(); }
    }

    await phase('fields', st, async (page, C) => {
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

    await phase('jump', st, async (page, C) => {
        // "Title" flagged and out of view: where "Jump to next error" leaves it, by mouse, Enter and the space bar
        const out = {};
        for (const [w, h] of [[1280, 900], [1920, 1080]]) for (const motion of ['no-preference', 'reduce']) {
            await page.setViewportSize({width: w, height: h}); await page.emulateMedia({reducedMotion: motion});
            await openTab(page, app, C.P); await openAdd(page);
            await save(page);
            const jump = dialog(page).locator('.pkpFormErrors').getByRole('button', {name: 'Jump to next error', exact: true});
            const bottom = async () => { await page.mouse.move(w / 2, h / 2); for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, 600); await sleep(120); } await sleep(600); };
            const read = () => dialog(page).evaluate((d, vh) => {
                const f = [...d.querySelectorAll('.pkpFormField')].find((x) => /^Title/.test(x.querySelector('.pkpFormFieldLabel')?.innerText.trim() || ''));
                const c = d.querySelector('.pkp-modal-scroll-container'), r = f.getBoundingClientRect(), top = c.getBoundingClientRect().top;
                const hit = document.querySelector('[id*="highlight-title"]');
                return {scrollTop: Math.round(c.scrollTop), containerTop: Math.round(top), titleTop: Math.round(r.top), titleInView: r.top >= top && r.top < vh, target: hit && `${hit.tagName.toLowerCase()}#${hit.id}`, targetDisplay: hit && getComputedStyle(hit).display};
            }, h);
            const one = (out[`${w}x${h} ${motion}`] = {});
            for (const [how, act] of [['mouse', async () => { const b = await jump.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); }],
                ['Enter', async () => { await jump.focus({preventScroll: true}); await page.keyboard.press('Enter', {delay: 100}); }], ['Space', async () => { await jump.focus({preventScroll: true}); await page.keyboard.press('Space', {delay: 100}); }]]) {
                await bottom(); const before = await read(); await act(); await sleep(3000); one[how] = {before, after: await read()};
                if (how === 'mouse') await snap(page, `jump-${w}-${motion}`, one);
            }
            // the other end: "Title" filled, "URL" (a plain box) flagged first, the panel at its top
            await setRich(page, 'Title', 'Filled'); await bottom();
            await jump.click(); await sleep(3000);
            one.urlFirst = await field(page, 'URL').evaluate((f) => Math.round(f.getBoundingClientRect().top));
            await closePanel(page);
        }
        record('jump-facts', out);
    });

    await phase('closeedit', st, async (page, C, asked) => {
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
        await openEdit(page, 'Unsaved title'); await showFrench(page);
        const storedValues = await values();
        await closePanel(page);
        await snap(page, 'closeedit-05-next-save', {next, stored, storedValues, slide: homeNow.find((s) => /Unsaved|Open call/.test(s.titleText))});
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

    await phase('image', st, async (page, C) => {
        const dir = highlightsDir(app, C.id);
        const pics = await pictures(page);
        await openTab(page, app, C.P);
        const before = files(dir);
        const txt = outFile('notes.txt'); fs.writeFileSync(txt, 'notes\n');
        await openAdd(page);
        const txtUp = await upload(page, txt), afterTxt = await imageState(page), txtFoot = await footer(page);
        await snap(page, 'image-00-txt', {txtUp, afterTxt, txtFoot});
        await upload(page, PNG);
        await snap(page, 'image-00b-png-after-txt', {afterPng: await imageState(page), foot: await footer(page)});
        await closePanel(page);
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

    await phase('gif', st, async (page, C) => {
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

    await phase('broken', st, async (page, C) => {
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

    await phase('many', st, async (page, C) => {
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
        const seeded = [];
        for (let i = have + 1; i <= 100; i++) seeded.push((await apiAs(page, 'POST', 'highlights', {title: {en: `Many ${String(i).padStart(3, '0')}`}, url: `https://example.org/m${i}`, urlText: {en: 'Go'}})).status());
        at.seeded = [...new Set(seeded)];
        await openTab(page, app, C.P); at.after100 = ends((await panelState(page)).rows);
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
