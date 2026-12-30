// I1230: pictures in the formatted text boxes, and what leaving other forms loses. Parts and run command:
// i1230.js. The drives are the 3.5 claim check's (K4/k4.js), on `main` and on contexts of each part's own.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const {screen, idle, outDir, sql} = require('../../../probe');
const H = require('./lib');

const {T, sleep, line, ctxUrl} = H;
const X = ' u09i30 typed';

// ---- files ----
function png(w, h, random) {
    const crcT = Array.from({length: 256}, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
    const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
    const chunk = (t, d) => { const l = Buffer.alloc(4), e = Buffer.alloc(4), td = Buffer.concat([Buffer.from(t), d]); l.writeUInt32BE(d.length); e.writeUInt32BE(crc(td)); return Buffer.concat([l, td, e]); };
    const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
    const rows = Buffer.alloc(h * (1 + w * 3), 0x55);
    if (random) require('crypto').randomFillSync(rows);
    for (let y = 0; y < h; y++) rows[y * (1 + w * 3)] = 0;
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}
function bmp(w, h) {
    const row = Math.ceil((w * 3) / 4) * 4, b = Buffer.alloc(54 + row * h, 0x99);
    b.fill(0, 0, 54); b.write('BM', 0); b.writeUInt32LE(b.length, 2); b.writeUInt32LE(54, 10); b.writeUInt32LE(40, 14);
    b.writeInt32LE(w, 18); b.writeInt32LE(h, 22); b.writeUInt16LE(1, 26); b.writeUInt16LE(24, 28); b.writeUInt32LE(row * h, 34);
    return b;
}
const GIF = Buffer.from('R0lGODlhAQABAIAAAP8AAP///yH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==', 'base64');
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="40"><rect width="60" height="40" fill="teal"/></svg>';


/** Everything the parts share, bound to one app's page; `A` is the part's scratch context. */
async function kit(E, A) {
    const {app, page, isOMP, isOJS} = E;
    const m = `${A}m`;
    const snap = (p, n, x) => E.snap(p, n, x);
    const dir = path.join(outDir(), `files-${app.name}-${H.pre('x')}-${process.env.PROBE_RUN || 'run'}`); fs.mkdirSync(dir, {recursive: true});
    const file = (n, b) => { const f = path.join(dir, n); if (!fs.existsSync(f)) fs.writeFileSync(f, b); return f; };
    const took = () => E.took();
    const F = {
        png: file('Shot One.png', png(60, 40, false)), gif: file('Anim Two.gif', GIF), bmp: file('photo.bmp', bmp(60, 40)),
        fake: file('fake.png', Buffer.from('not a picture at all')), svg: file('drawing.svg', Buffer.from(SVG)), pdf: file('paper.pdf', Buffer.from('%PDF-1.4\n%%EOF\n')),
        big: file('over-2mb.png', png(1000, 850, true)), big8: file('over-8mb.png', png(1800, 1700, true)), k60: file('sixty.png', png(200, 100, true)),
    };
    for (const [k, n, mime] of [['jpeg', 'Photo Three.jpeg', 'image/jpeg'], ['webp', 'Pic Four.webp', 'image/webp']]) {
        const f = path.join(dir, n);
        if (!fs.existsSync(f)) {
            const d = await page.evaluate((m2) => { const c = document.createElement('canvas'); c.width = 60; c.height = 40; const x = c.getContext('2d'); x.fillStyle = 'teal'; x.fillRect(0, 0, 60, 40); return c.toDataURL(m2, 0.9); }, mime);
            if (!d.startsWith(`data:${mime}`)) throw new Error(`no ${mime} from the browser`);
            fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64'));
        }
        F[k] = f;
    }
    // the ending in capitals, for the picture window
    for (const [k, n] of [['png', 'UPPER.PNG'], ['jpeg', 'UPPER.JPG'], ['gif', 'UPPER.GIF'], ['webp', 'UPPER.WebP']]) F[`up_${k}`] = file(n, fs.readFileSync(F[k]));
    const MIME = {png: 'image/png', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', fake: 'image/png', big: 'image/png'};

    // ---- pictures ----
    const uploads = (p = page) => {
        const r = [];
        const fn = async (x) => { if (/_uploadPublicFile/.test(x.url()) && x.request().method() === 'POST') { const e = {at: x.url().replace(/^https?:\/\/[^/]+/, ''), status: x.status()}; r.push(e); e.body = line(await x.text().catch(() => ''), 240); } };
        p.on('response', fn);
        return {r, stop: () => p.off('response', fn)};
    };
    const tox = (p = page) => p.locator('.tox-dialog:visible');
    const toxTexts = (p = page) => tox(p).evaluateAll((e) => e.map((x) => x.innerText.replace(/\s+/g, ' ').trim().slice(0, 260))).catch(() => []);
    async function closeTox(p = page) {
        for (let i = 0; i < 4 && (await tox(p).count()); i++) {
            const b = tox(p).last().getByRole('button', {name: /^(OK|Ok|Cancel|Close|Annuler|Fermer)$/}).first();
            if (await b.count()) await b.click().catch(() => {}); else await p.keyboard.press('Escape');
            await sleep(400);
        }
    }
    /** "Insert/edit image" › "Upload" › "Browse for an image": the answer, the small windows, the box after "Save" (insert) or "Cancel". */
    async function browse(p, id, f, {insert = false, name = null} = {}) {
        await H.ready(p, id);
        await H.press(p, id, 'Insert/edit image');
        await tox(p).first().waitFor({timeout: T});
        const title = line(await tox(p).first().locator('.tox-dialog__title').innerText().catch(() => null));
        await tox(p).first().locator('.tox-dialog__body-nav-item').nth(1).click();
        await sleep(400);
        const w = uploads(p);
        await tox(p).first().locator('input[type="file"]').first().setInputFiles(f);
        for (let i = 0; i < 50 && !w.r.length; i++) await sleep(i < 12 ? 250 : 100);
        await sleep(1500);
        w.stop();
        const s = await screen(p);
        if (name) await snap(p, name);
        const src = await tox(p).first().locator('input[type="url"]').first().inputValue().catch(() => null);
        const active = line(await tox(p).first().locator('.tox-dialog__body-nav-item--active').innerText().catch(() => null));
        const o = {file: path.basename(f), kb: Math.ceil(fs.statSync(f).size / 1024), title, requests: w.r, windows: await toxTexts(p), tab: active, source: src, notices: s.notices, editor: await H.mceNotes(p)};
        if (insert && src) { await tox(p).first().getByRole('button', {name: 'Save', exact: true}).click(); await sleep(600); o.box = line(await H.get(p, id), 300); }
        await closeTox(p);
        return o;
    }
    /** The same tab, the file dropped on "Drop an image here". */
    async function zone(p, id, f, name = null) {
        await H.ready(p, id);
        await H.press(p, id, 'Insert/edit image');
        await tox(p).first().waitFor({timeout: T});
        await tox(p).first().locator('.tox-dialog__body-nav-item').nth(1).click();
        await sleep(400);
        const accept = await tox(p).first().locator('input[type="file"]').first().getAttribute('accept').catch(() => null);
        const w = uploads(p), ext = path.extname(f).slice(1).toLowerCase();
        const mime = {svg: 'image/svg+xml', pdf: 'application/pdf', txt: 'text/plain', jpg: 'image/jpeg'}[ext] || `image/${ext}`;
        await tox(p).first().locator('.tox-dropzone').first().evaluate((el, {b64, n, m}) => {
            const bin = atob(b64), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            const dt = new DataTransfer(); dt.items.add(new File([arr], n, {type: m}));
            for (const e of ['dragenter', 'dragover', 'drop']) el.dispatchEvent(new DragEvent(e, {dataTransfer: dt, bubbles: true, cancelable: true}));
        }, {b64: fs.readFileSync(f).toString('base64'), n: path.basename(f), m: mime});
        for (let i = 0; i < 12 && !w.r.length; i++) await sleep(250);
        await sleep(1200); w.stop();
        if (name) await snap(p, name);
        const o = {accept, requests: w.r, windows: await toxTexts(p), notices: await H.mceNotes(p)};
        await closeTox(p);
        return o;
    }
    /** A picture pasted or dropped into the box, under its own type, as the browser hands it over. */
    async function into(p, id, k, how, wait = 1) {
        await H.ready(p, id);
        await H.body(p, id).click();
        await p.keyboard.press('Control+End');
        const w = uploads(p);
        const fr = await (await p.locator(`[id="${id}_ifr"]`).elementHandle()).contentFrame();
        await fr.evaluate(({b64, name, mime, how: h}) => {
            const bin = atob(b64), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            const dt = new DataTransfer(); dt.items.add(new File([arr], name, {type: mime}));
            const b = document.body;
            if (h === 'paste') b.dispatchEvent(new ClipboardEvent('paste', {clipboardData: dt, bubbles: true, cancelable: true}));
            else { const r = b.getBoundingClientRect(), o = {dataTransfer: dt, bubbles: true, cancelable: true, clientX: r.left + 20, clientY: r.top + 20}; for (const e of ['dragenter', 'dragover', 'drop']) b.dispatchEvent(new DragEvent(e, o)); }
        }, {b64: fs.readFileSync(F[k]).toString('base64'), name: path.basename(F[k]), mime: MIME[k], how});
        for (let i = 0; i < 50 && w.r.length < wait; i++) await sleep(200);
        await sleep(1200);
        w.stop();
        return {file: path.basename(F[k]), how, requests: w.r, editor: await H.mceNotes(p), box: cut(await H.get(p, id))};
    }
    const cut = (h) => (h == null ? h : h.replace(/(data:[a-z/+]+;base64,.{12})[^"]*/g, '$1…').slice(0, 700));
    const dirOf = (user, a = app) => { const d = path.join(a.root, 'public', 'site', 'images', user); return fs.existsSync(d) ? fs.readdirSync(d).sort() : null; };
    /** Every formatted text box on the page: its field, whether it shows, its picture button. */
    const allBoxes = (p = page) => p.evaluate(() => (window.tinymce ? window.tinymce.get() : []).map((e) => {
        const c = e.getContainer(), a = document.getElementById(e.id);
        return {id: e.id, field: (a && a.name) || e.id.replace(/-control.*|-[0-9a-f]{10,}.*$/, ''), shown: !!c && c.offsetParent !== null, picture: !!(c && [...c.querySelectorAll('button')].some((b) => /Insert\/edit image/.test(b.getAttribute('data-mce-tooltip') || b.getAttribute('title') || b.getAttribute('aria-label') || '')))};
    })).catch((e) => [{error: String(e.message).slice(0, 120)}]);
    const settledBoxes = async (p = page) => { await idle(p); await p.waitForFunction(() => window.tinymce && window.tinymce.get().length && window.tinymce.get().every((e) => e.initialized), null, {timeout: 12_000}).catch(() => {}); await sleep(500); return allBoxes(p); };
    /** On a page: the boxes, then an SVG and a PNG through the first shown box with a picture button. */
    async function tryPage(k, p = page) {
        const b = await settledBoxes(p);
        await snap(p, `boxes-${k}`, {boxes: b});
        const o = {boxes: b.filter((x) => x.shown).map((x) => `${x.field}${x.picture ? ' [picture]' : ''}`), hidden: b.filter((x) => !x.shown).length};
        const one = b.find((x) => x.shown && x.picture);
        if (one) {
            o.used = one.field;
            const s = await browse(p, one.id, F.svg); o.svg = {requests: s.requests.length, windows: s.windows, tab: s.tab, notices: s.notices, editor: s.editor};
            const g = await browse(p, one.id, F.png); o.png = {requests: g.requests, windows: g.windows.length};
        }
        return o;
    }

    // ---- leaving ----
    async function act(fn, how = 'ok') { took(); if (how !== 'ok') E.answers.push('dismiss'); await fn(); await sleep(1100); await idle(page).catch(() => {}); E.answers.length = 0; return took(); }
    const dialogOf = (form) => page.locator('[role="dialog"]').filter({has: form}).last();
    const caretOut = async (form) => { await dialogOf(form).locator('h1, h2').first().click().catch(() => {}); await sleep(300); };
    async function beside() {
        const pt = await page.evaluate(() => { const y = Math.round(innerHeight / 2); for (let x = 8; x < innerWidth / 2; x += 8) { const e = document.elementFromPoint(x, y); if (e && /DialogOverlay/.test(String(e.className))) return {x, y}; } return null; });
        if (pt) await page.mouse.click(pt.x, pt.y);
        return pt;
    }
    /**
     * The window `form`, opened by open() (answers the box's textarea id): text typed into the box alone, then
     * left by "Close", a press beside it and Escape, and opened again each time to see whether the text is there.
     */
    async function losing(k, open, form, {ways = ['close', 'beside', 'escape'], control = null} = {}) {
        const o = {};
        for (const way of ways) {
            const id = await open();
            const before = await H.get(page, id);
            const typed = await H.type(page, id, X);
            if (way === ways[0]) await snap(page, `lose-${k}-typed`);
            const e = o[way] = {typed: typed !== before};
            if (way === 'escape') await caretOut(form());
            if (way === 'close') { await sleep(200); e.asked = await act(() => dialogOf(form()).getByRole('button', {name: 'Close', exact: true}).first().click()); }
            else if (way === 'beside') e.asked = await act(async () => { e.at = await beside(); });
            else e.asked = await act(() => page.keyboard.press('Escape'));
            e.closed = !(await form().isVisible().catch(() => false));
            const again = await open();
            e.again = (await H.get(page, again)) === before ? 'as before' : line(await H.get(page, again), 200);
            if (way === ways[0]) await snap(page, `lose-${k}-again`);
            await act(() => dialogOf(form()).getByRole('button', {name: 'Close', exact: true}).first().click());
        }
        if (control) {
            await open();
            await control();
            const c = o.control = {asked: await act(() => dialogOf(form()).getByRole('button', {name: 'Close', exact: true}).first().click(), 'cancel')};
            c.stays = await form().isVisible().catch(() => false);
            if (c.stays) await act(() => dialogOf(form()).getByRole('button', {name: 'Close', exact: true}).first().click());
        }
        return o;
    }
    const legacyBox = async (form, field) => { await form().waitFor({timeout: T}); await idle(page); const id = await form().locator(`textarea[name^="${field}"]`).first().getAttribute('id'); await H.ready(page, id); return id; };

    async function closeNotes() { for (let i = 0; i < 6 && (await page.locator('.tox-notification__dismiss:visible').count()); i++) { await page.locator('.tox-notification__dismiss:visible').first().click().catch(() => {}); await sleep(200); } }
    void isOMP; void isOJS;
    return {m, F, file, dirOf, browse, zone, into, cut, allBoxes, settledBoxes, tryPage, act, losing, legacyBox, dialogOf, closeTox, closeNotes, toxTexts, took};
}

const PERSON = (t, k, role, givenName) => ({username: `${t}${k}`, givenName, familyName: 'Kfour', roles: [role]});

const parts = {
    // Rule 29c, A5, A17
    kinds: {async run(E) {
        const {app, page, fact, step} = E;
        const c = await E.mk('kd', {plugins: E.PLUGINS});
        const P = await kit(E, c.path);
        const FTYP = (b) => Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from(`ftyp${b}`), Buffer.alloc(12)]);
        const files = {
            svg: P.F.svg, pdf: P.F.pdf, avif: P.file('photo.avif', FTYP('avif')), heic: P.file('photo.heic', FTYP('heic')), tiff: P.file('scan.tiff', Buffer.from('II*\0\b\0\0\0')),
            txt: P.file('notes.txt', Buffer.from('notes')), svgCaps: P.file('DRAWING.SVG', fs.readFileSync(P.F.svg)), bmp: P.F.bmp, renamed: P.file('really-a-png.jpg', fs.readFileSync(P.F.png)), png: P.F.png,
        };
        await E.as(c.m, c.path);
        await H.openNav(page, app, c.path);
        const win = await H.openItem(page);
        const id = await H.boxId(win, 'content[en]');
        for (const k of Object.keys(files)) await step(k, async () => fact(k, {browsed: await P.browse(page, id, files[k], {name: `browsed-${k}`}), dropped: await P.zone(page, id, files[k], `dropped-${k}`)}));
        // the link window beside it: does it take files too?
        await step('link', async () => {
            await H.ready(page, id); await H.press(page, id, /^Insert\/edit link$/);
            await page.locator('.tox-dialog:visible').first().waitFor({timeout: 8000}); await E.snap(page, 'link-window');
            fact('link', {window: await P.toxTexts(page)}); await P.closeTox(page);
        });
    }},

    clip: {async run(E) {
        const {app, page, vis, fact, step} = E;
        const c = await E.mk('cl', {plugins: E.PLUGINS});
        const P = await kit(E, c.path);
        await E.as(c.m, c.path);
        await step('good', async () => {
            await H.openNav(page, app, c.path);
            const win = await H.openItem(page);
            await win.locator('input[name="title[en]"]').fill('Clip page'); await win.locator('input[name="path"]').fill('clip-page');
            const id = await H.boxId(win, 'content[en]');
            const o = {steps: []};
            for (const [k, how] of [['png', 'paste'], ['jpeg', 'paste'], ['gif', 'paste'], ['webp', 'paste'], ['jpeg', 'drop'], ['png', 'drop']]) o.steps.push(await P.into(page, id, k, how));
            await E.snap(page, 'good');
            o.browsedJpeg = await P.browse(page, id, P.F.jpeg, {name: 'browsed-jpeg'});
            o.save = await H.saveWindow(page, win, 'form#navigationMenuItemsForm', /update-navigation-menu-item/);
            o.pub = (await H.pub(vis, E.url(c.path, '/clip-page'), 'good-public')).images;
            o.dir = P.dirOf(P.m);
            fact('good', o);
        });
        await step('refused', async () => {
            await H.openNav(page, app, c.path);
            const win = await H.openItem(page);
            await win.locator('input[name="title[en]"]').fill('Refused page'); await win.locator('input[name="path"]').fill('refused-page');
            const id = await H.boxId(win, 'content[en]');
            const o = {steps: [await P.into(page, id, 'jpeg', 'paste'), await P.into(page, id, 'bmp', 'drop'), await P.into(page, id, 'fake', 'paste', 2)]};
            await E.snap(page, 'refused');
            o.save = await H.saveWindow(page, win, 'form#navigationMenuItemsForm', /update-navigation-menu-item/);
            o.pub = (await H.pub(vis, E.url(c.path, '/refused-page'), 'refused-public')).images.map((i) => ({...i, src: P.cut(i.src)}));
            fact('refused', o);
        });
    }},
    // A17, A18
    dropsave: {async run(E) {
        const {app, page, vis, fact, step} = E;
        const c = await E.mk('dr', {plugins: E.PLUGINS});
        const P = await kit(E, c.path);
        await E.as(c.m, c.path);
        for (const [k, how] of [['big', 'drop'], ['big', 'paste']]) await step(`${how}`, async () => {
            await H.openNav(page, app, c.path);
            const win = await H.openItem(page);
            await win.locator('input[name="title[en]"]').fill(`Heavy ${how}`); await win.locator('input[name="path"]').fill(`heavy-${how}`);
            const id = await H.boxId(win, 'content[en]');
            const o = {kb: Math.round(fs.statSync(P.F.big).size / 1024), into: await P.into(page, id, k, how)};
            o.length = (await H.get(page, id)).length;
            await E.snap(page, `${how}-box`);
            o.save = await H.saveWindow(page, win, 'form#navigationMenuItemsForm', /update-navigation-menu-item/);
            const p = await H.pub(vis, E.url(c.path, `/heavy-${how}`), `${how}-public`);
            o.pub = {status: p.status, served: p.served, images: p.images.map((i) => ({src: P.cut(i.src), w: i.w}))};
            fact(how, o);
        });
        await step('window', async () => {
            await H.openNav(page, app, c.path); const win = await H.openItem(page); const id = await H.boxId(win, 'content[en]');
            fact('window', {png: await P.browse(page, id, P.F.big, {name: 'window-2mb'}), post: await P.browse(page, id, P.F.big8, {name: 'window-8mb'})});
        });
        await step('logo', async () => {
            await page.goto('about:blank'); await page.goto(E.url(c.path, '/management/settings/website#appearance/appearance-setup', 'en')); await P.settledBoxes();
            const o = {};
            for (const k of ['big', 'big8']) {
                const r = []; const fn = async (x) => { if (/temporaryFiles/.test(x.url())) r.push({status: x.status(), body: line(await x.text().catch(() => ''), 200)}); };
                page.on('response', fn);
                await page.locator('input[type="file"]').first().setInputFiles(P.F[k]); await sleep(3500); page.off('response', fn);
                const s = await E.snap(page, `logo-${k}`);
                o[k] = {requests: r, errors: await page.locator('.pkpFieldError:visible, .pkpFormField--upload__error:visible, [class*="error" i]:visible').allInnerTexts().then((e) => [...new Set(e.map((x) => line(x, 200)))].filter(Boolean)), notices: s.notices};
            }
            fact('logo', o);
        });
    }},
    // A16: which forms have the picture button
    boxes: {async run(E) {
        const {app, page, vis, fact, step: tryStep, isOJS, isOMP, hasStatic} = E; const step = (k, fn) => tryStep(k, async () => fact(k, await fn()));
        const as = (p, u, c) => E.as(u, c, p); const snap = E.snap;
        const c = await E.mk('bx', {plugins: E.PLUGINS, enableAnnouncements: true, users: {m: 'manager', u: 'author'}});
        const A = c.path, P = await kit(E, A), {tryPage} = P;
        const sub = (await app.api.createSubmission({tag: `${A}n`, context: A, submitter: c.u('u'), title: 'Boxes'})).submissionId;
        await as(page, c.m, A);
        const at = async (k, p) => step(k, async () => { await page.goto('about:blank'); await page.goto(ctxUrl(app, A, p, 'en')); return tryPage(k); });
        await at('masthead', '/management/settings/context#masthead');
        await at('information', '/management/settings/website#setup/information');
        await at('privacy', '/management/settings/website#setup/privacy');
        await at('announcements-settings', '/management/settings/website#setup/announcements');
        await at('appearance-setup', '/management/settings/website#appearance/appearance-setup');
        await at('appearance-advanced', '/management/settings/website#appearance/advanced');
        await step('announcement', async () => {
            await page.goto('about:blank'); await page.goto(ctxUrl(app, A, '/management/settings/announcements', 'en')); await idle(page);
            await page.getByRole('button', {name: 'Add Announcement'}).first().click(); await sleep(1000);
            return tryPage('announcement');
        });
        await step('section', async () => {
            await page.goto('about:blank'); await page.goto(ctxUrl(app, A, '/management/settings/context#sections', 'en')); await idle(page); await sleep(700);
            await page.getByRole('link', {name: isOMP ? /Add Series/ : /Create Section/}).first().click(); await sleep(1500);
            return tryPage('section');
        });
        await step('category', async () => {
            await page.goto('about:blank'); await page.goto(ctxUrl(app, A, '/management/settings/context#categories', 'en')); await idle(page); await sleep(700);
            await page.getByRole('link', {name: /Add Category/}).or(page.getByRole('button', {name: /Add Category/})).first().click(); await sleep(1500);
            return tryPage('category');
        });
        if (isOJS) await step('issue', async () => {
            await page.goto('about:blank'); await page.goto(ctxUrl(app, A, '/manageIssues', 'en')); await idle(page);
            await page.getByRole('link', {name: /Create Issue/}).first().click(); await sleep(1500);
            return tryPage('issue');
        });
        await step('discussion', async () => {
            await page.goto('about:blank'); await page.goto(ctxUrl(app, A, `/dashboard/editorial?workflowSubmissionId=${sub}&workflowMenuKey=${hasStatic ? 'workflow_1' : 'workflow_5'}`, 'en')); await idle(page); await sleep(1500);
            const {TasksDiscussionsPanel} = require('../../../pages/TasksDiscussionsPages.js');
            const b = page.locator('[role="dialog"]').locator('button').filter({hasText: /^\s*Add\s*$/}).last();
            void TasksDiscussionsPanel;
            await b.click(); await page.locator('input[name="title"]').last().waitFor({timeout: T}); await sleep(1500);
            return tryPage('discussion');
        });
        void vis;
    }},
    // A16, A19: the Profile
    profile: {async run(E) {
        const {app, page, vis, fact, step: tryStep, isOJS, isOMP, hasStatic} = E; const step = (k, fn) => tryStep(k, async () => fact(k, await fn()));
        const as = (p, u, c) => E.as(u, c, p); const snap = E.snap;
        const c = await E.mk('pf', {users: {m: 'manager', rd: 'reader', u: 'author'}});
        const A = c.path, P = await kit(E, A), {tryPage, settledBoxes, act, browse, F} = P;
        const at = async (where, anchor) => { await page.goto('about:blank'); await page.goto(app.url(`/index.php/${where}/en/user/profile/${anchor}`)); await page.locator('#profileTabs form:visible').first().waitFor({timeout: T}); };
        for (const [k, u, where] of [['manager', c.m, A], ['reader', c.u('rd'), A], ['admin', 'admin', 'index']]) {
            await as(page, u, where === 'index' ? null : A);
            await step(`boxes ${k}`, async () => {
                await at(where, 'publicProfile');
                const o = {url: E.rel(page.url()), bio: await tryPage(`profile-${k}`)};
                await at(where, 'contact');
                const b = await settledBoxes();
                o.contact = b.map((x) => `${x.field}${x.picture ? ' [picture]' : ''}`);
                for (const x of b.filter((y) => y.shown && y.picture)) o[x.field] = (await browse(page, x.id, F.png)).requests;
                return o;
            });
        }
        await as(page, c.u('rd'), A);
        const tabLink = (n) => page.locator('#profileTabs > ul > li > a').filter({hasText: n}).first();
        const selected = async () => line(await page.locator('#profileTabs > ul > li.ui-tabs-active').first().innerText().catch(() => null));
        for (const [k, anchor, form, field, tabName] of [['signature', 'contact', 'contactForm', 'signature', 'Contact'], ['mailing', 'contact', 'contactForm', 'mailingAddress', 'Contact'], ['bio', 'publicProfile', 'publicProfileForm', 'biography', 'Public']]) await step(`lose ${k}`, async () => {
            const box = async () => { const f = page.locator(`form#${form}`); await f.waitFor({timeout: T}); await idle(page); const id = await f.locator(`textarea[name^="${field}"]`).first().getAttribute('id'); await H.ready(page, id); return id; };
            await at(A, anchor);
            let id = await box(); const before = await H.get(page, id); const o = {typed: await H.type(page, id, X)};
            o.tab = {asked: await act(() => tabLink('Identity').click()), selected: await selected()};
            await act(() => tabLink(tabName).click()); id = await box(); o.tab.back = (await H.get(page, id)) === before ? 'as before' : await H.get(page, id);
            await H.type(page, id, X); await page.locator('h1').first().click();
            o.reload = {asked: await act(() => page.reload())}; id = await box(); o.reload.after = (await H.get(page, id)) === before ? 'as before' : await H.get(page, id);
            await H.type(page, id, X); await page.locator('h1').first().click();
            o.address = {asked: await act(() => page.goto(ctxUrl(app, A)))};
            await at(A, anchor); id = await box(); o.address.after = (await H.get(page, id)) === before ? 'as before' : await H.get(page, id);
            return o;
        });
        void vis; void isOJS; void isOMP; void hasStatic; void snap;
    }},
    // the site's own Profile page: it keeps its address for an account with roles in several contexts
    site2: {async run(E) {
        const {app, page, vis, fact, step: tryStep, isOJS, isOMP, hasStatic} = E; const step = (k, fn) => tryStep(k, async () => fact(k, await fn()));
        const as = (p, u, c) => E.as(u, c, p); const snap = E.snap;
        const c = await E.mk('s2', {users: {m: 'manager', rd: 'reader', au: 'author', one: 'author'}});
        const A = c.path, m = c.m, P = await kit(E, A), {settledBoxes, browse, into, F, closeNotes, cut, toxTexts} = P;
        const b2 = await E.mk('s3', {more: [{username: c.u('rd'), roles: ['reader']}, {username: c.u('au'), roles: ['author']}, {username: m, roles: ['manager']}]});
        const site = async (tab) => { await page.goto('about:blank'); await page.goto(app.url(`/index.php/index/en/user/profile/${tab}`)); await page.locator('#profileTabs form:visible').first().waitFor({timeout: T}); };
        const boxOf = async (name) => (await settledBoxes()).find((x) => x.shown && x.picture && x.field.startsWith(name));
        for (const [k, u] of [['reader', c.u('rd')], ['author', c.u('au')], ['manager', m], ['admin', 'admin']]) await step(k, async () => {
            await as(page, u, k === 'admin' ? null : A);
            const o = {};
            // the way there on the screens: the site's home page, the account's menu, "View Profile"
            await page.goto('about:blank'); await page.goto(app.url('/index.php/index/en')); await idle(page);
            const link = page.locator('a[href*="/user/profile"]').filter({hasText: 'View Profile'}).first();
            o.menu = {link: await link.count() ? line(await link.textContent()) : null};
            if (o.menu.link) { await page.locator('#navigationUser > li, .pkp_navigation_user > li').first().hover().catch(() => {}); await sleep(500); await link.click({timeout: 8000}).catch((e) => { o.menu.err = line(e.message, 120); }); await idle(page); o.menu.to = E.rel(page.url()); }
            for (const [name, tab] of [['biography', 'publicProfile'], ['signature', 'contact'], ['mailingAddress', 'contact']]) {
                await site(tab);
                const b = await boxOf(name);
                if (!b) { o[name] = (await settledBoxes()).map((x) => `${x.field}${x.picture ? ' [picture]' : ''}${x.shown ? '' : ' hidden'}`); continue; }
                const e = o[name] = {url: E.rel(page.url()), browsed: await browse(page, b.id, F.png, {insert: true, name: `${k}-${name}-browsed`}), pasted: await into(page, b.id, 'png', 'paste')};
                await snap(page, `${k}-${name}-pasted`, {small: await toxTexts()});
                await closeNotes();
                if (k === 'reader' && name === 'biography') {   // saved as it stands, read again
                    const w = page.waitForResponse((r) => /save-public-profile/i.test(r.url()), {timeout: 15_000}).catch(() => null);
                    await page.locator('form#publicProfileForm').getByRole('button', {name: 'Save', exact: true}).click();
                    const r = await w; await idle(page); await sleep(1500);
                    e.saved = {status: r && r.status(), notices: (await screen(page)).notices};
                    await site(tab); e.after = cut(await H.get(page, (await boxOf(name)).id));
                }
            }
            if (k !== 'admin') {
                await page.goto('about:blank'); await page.goto(ctxUrl(app, A, '/user/profile/publicProfile', 'en')); await page.locator('#profileTabs form:visible').first().waitFor({timeout: T});
                o.journal = (await browse(page, (await boxOf('biography')).id, F.png, {name: `${k}-journal`})).requests;
            }
            return o;
        });
        await step('roles in one journal', async () => {
            await as(page, c.u('one'), A);
            await page.goto('about:blank'); await page.goto(app.url('/index.php/index/en/user/profile/publicProfile')); await page.locator('#profileTabs form:visible').first().waitFor({timeout: T});
            const o = {to: E.rel(page.url())};
            const b = await boxOf('biography'); if (b) o.browsed = (await browse(page, b.id, F.png)).requests;
            return o;
        });
        void b2; void vis; void isOJS; void isOMP; void hasStatic;
    }},
    // A16, A19: the reviewer's form
    review: {apps: ['ojs', 'omp'], async run(E) {
        const {app, page, vis, fact, step: tryStep, isOJS, isOMP, hasStatic} = E; const step = (k, fn) => tryStep(k, async () => fact(k, await fn()));
        const as = (p, u, c) => E.as(u, c, p); const snap = E.snap;
        const c = await E.mk('rv', {users: {m: 'manager', au: 'author', v1: 'externalReviewer'}});
        const A = c.path, P = await kit(E, A), {tryPage, settledBoxes, act, browse, F} = P;
        const S = {sub: (await app.api.createSubmission({tag: `${A}n`, context: A, submitter: c.u('au'), title: 'Review me', decisions: [isOMP ? 'skipInternalReview' : 'sendExternalReview'],
            reviewRounds: [{...(isOMP ? {stage: 'external'} : {}), reviewers: [{username: c.u('v1'), status: 'accepted'}]}]})).submissionId};
        await as(page, c.u('v1'), A);
        const open = async () => { await page.goto('about:blank'); await page.goto(ctxUrl(app, A, `/reviewer/submission/${S.sub}`, 'en')); await idle(page); await sleep(500);
            for (const b of ['Save and continue', 'Continue to Step #3']) { const x = page.getByRole('button', {name: b, exact: true}); if (await x.isVisible().catch(() => false)) { await x.click(); await idle(page); await sleep(1200); } }
            await page.locator('form#reviewStep3Form').waitFor({timeout: 45_000}); await idle(page); await sleep(400); };
        const box = async (f = 'comments') => { const id = await page.locator(`form#reviewStep3Form textarea[name="${f}"]`).first().getAttribute('id'); await H.ready(page, id); return id; };
        const tab = (n) => page.locator('#reviewTabs > ul > li > a').nth(n - 1);
        const sel = async () => line(await page.locator('#reviewTabs li.ui-tabs-active').first().innerText().catch(() => null));
        await step('review boxes', async () => {
            await open();
            const o = {three: await tryPage('review-step3')};
            const id = await box('commentsPrivate'); const s = await browse(page, id, F.svg), g = await browse(page, id, F.png);
            o.editorOnly = {svg: {requests: s.requests.length, windows: s.windows}, png: g.requests};
            await act(() => tab(1).click()); o.one = {tab: await sel(), boxes: (await settledBoxes()).filter((x) => x.shown).map((x) => `${x.field}${x.picture ? ' [picture]' : ''}`)};
            return o;
        });
        await step('review-lose', async () => {
            await open();
            const o = {}; let id = await box();
            await H.type(page, id, 'Saved words.');
            await page.locator('form#reviewStep3Form').getByText('Save for Later', {exact: true}).first().click(); await idle(page); await sleep(1200);
            o.savedNotices = (await screen(page)).notices;
            await open(); id = await box(); const base = await H.get(page, id); o.saved = base;
            for (const f of ['comments', 'commentsPrivate']) {
                id = await box(f); const b0 = await H.get(page, id); await H.type(page, id, X);
                if (f === 'comments') await snap(page, 'lose-review-typed');
                const e = o[f] = {asked: await act(() => tab(2).click()), selected: await sel()};
                await act(() => tab(3).click()); await page.locator('form#reviewStep3Form').waitFor({timeout: T}); await idle(page); id = await box(f);
                e.back = (await H.get(page, id)) === b0 ? 'as before' : line(await H.get(page, id));
                if (f === 'comments') await snap(page, 'lose-review-back');
            }
            id = await box(); await H.type(page, id, X); await page.locator('h1').first().click().catch(() => {});
            o.address = {asked: await act(() => page.goto(ctxUrl(app, A)))}; await open(); id = await box(); o.address.after = (await H.get(page, id)) === base ? 'as before' : line(await H.get(page, id));
            const rec = page.locator('form#reviewStep3Form select[name="reviewerRecommendationId"], form#reviewStep3Form select[name="recommendation"]').first();
            o.recommendation = await rec.count();
            if (o.recommendation) {
                await rec.selectOption({index: 1}); await H.type(page, id, X);
                o.control = {asked: await act(() => tab(2).click(), 'cancel'), selected: await sel()};
                await act(() => tab(2).click());
            }
            return o;
        });
        void vis; void isOJS; void hasStatic;
    }},
    // A19: the windows that write to a reviewer
    emails: {apps: ['ojs', 'omp'], async run(E) {
        const {app, page, vis, fact, step: tryStep, isOJS, isOMP, hasStatic} = E; const step = (k, fn) => tryStep(k, async () => fact(k, await fn()));
        const as = (p, u, c) => E.as(u, c, p); const snap = E.snap;
        const NAMES = {v1: 'Vone', v2: 'Vtwo', v3: 'Vthree', v4: 'Vfour', v5: 'Vfive'};
        const c = await E.mk('em', {users: {m: 'manager', au: 'author'}, more: (t) => Object.entries(NAMES).map(([k, n]) => PERSON(t, k, 'externalReviewer', n))});
        const A = c.path, m = c.m, P = await kit(E, A), {losing} = P;
        const sub = await app.api.createSubmission({tag: `${A}n`, context: A, submitter: c.u('au'), title: 'Reviewed', decisions: [isOMP ? 'skipInternalReview' : 'sendExternalReview'],
            reviewRounds: [{...(isOMP ? {stage: 'external'} : {}), reviewers: [['v1', 'accepted'], ['v2', 'invited'], ['v3', 'declined'], ['v4', 'accepted'], ['v5', 'completed']].map(([k, status]) => ({username: `${A}${k}`, status}))}]});
        const S = {sub: sub.submissionId, round: (sub.reviewRounds || [])[0]?.id};
        await as(page, m, A);
        const KEYS = process.env.KEYS ? process.env.KEYS.split(',') : null;
        const names = {v1: 'Vone', v2: 'Vtwo', v3: 'Vthree', v4: 'Vfour', v5: 'Vfive'};
        const mgr = () => page.locator('[data-cy="reviewer-manager"]').first();
        const goto = async () => { await page.goto('about:blank'); await page.goto(ctxUrl(app, A, `/dashboard/editorial?workflowSubmissionId=${S.sub}&workflowMenuKey=workflow_3_${S.round}`, 'en')); await mgr().waitFor({timeout: 45_000}); await idle(page); await sleep(500); };
        const row = (v) => mgr().getByRole('row').filter({hasText: names[v]}).first();
        const press = async (v, label) => {
            const d = row(v).getByRole('button', {name: label, exact: true});
            if (await d.count()) { await d.first().click(); return 'button'; }
            await row(v).getByRole('button', {name: /More Actions/}).first().click(); await sleep(300);
            await page.getByRole('menuitem', {name: label, exact: true}).first().click({timeout: 8000}); return 'menu';
        };
        await goto();
        await snap(page, 'emails-reviewers');
        fact('email rows', await mgr().getByRole('row').allInnerTexts().then((r) => r.map((x) => line(x, 160))));
        const f = (id) => () => page.locator(`form#${id}`).last();
        const one = (k, fn) => (KEYS && !KEYS.includes(k) ? null : step(`email ${k}`, fn));
        const run = async (key, v, label, id, opt = {}) => one(key, async () => {
            await goto(); let via;
            const o = await losing(`email-${key}`, async () => { if (await f(id)().isVisible().catch(() => false)) throw new Error('window still open'); via = await press(v, label); await f(id)().waitFor({timeout: T}); await idle(page); const ta = await f(id)().locator('textarea').first().getAttribute('id'); await H.ready(page, ta); return ta; }, f(id), opt);
            return {via, ...o};
        });
        const skip = (id) => ({control: () => f(id)().locator('input[name="skipEmail"]').first().check()});
        await run('unassign', 'v2', 'Unassign Reviewer', 'unassignReviewerForm', skip('unassignReviewerForm'));
        await run('resend', 'v3', 'Resend Review Request', 'resendRequestReviewerForm', skip('resendRequestReviewerForm'));
        await run('cancel', 'v4', 'Cancel Reviewer', 'cancelReviewForm', skip('cancelReviewForm'));
        await run('write', 'v1', 'Email Reviewer', 'emailReviewerForm', {ways: ['close']});
        await run('notes', 'v1', 'Editorial Notes', 'reviewerGossipForm', {ways: ['close']});
        // "Read Review" › "Mark as Complete" ("Confirm" on 3.5): does the row then offer "Thank Reviewer"?
        await one('confirm', async () => {
            await goto(); const via = await press('v5', 'Read Review');
            const c = page.getByRole('dialog').last().getByRole('button', {name: 'Mark as Complete', exact: true}); await c.waitFor({timeout: T}); await idle(page); await c.click();
            const sure = page.locator('[data-cy="dialog"]').filter({hasText: 'Mark this review as complete?'}).last(); await sure.waitFor({timeout: T});
            await sure.getByRole('button', {name: 'Mark as Complete', exact: true}).click(); await sleep(1500); await idle(page);
            const own = await f('sendThankYouForm')().waitFor({timeout: 10_000}).then(() => true).catch(() => false);
            if (own) await page.goto('about:blank'); await goto(); await snap(page, 'emails-read'); return {via, thankOpensByItself: own, row: line(await row('v5').innerText(), 200)};
        });
        await run('thank', 'v5', 'Thank Reviewer', 'sendThankYouForm', skip('sendThankYouForm'));
        // overdue: no screen makes a past date, so the two dates are set back in the database
        await one('overdue', async () => {
            sql(app, `update review_assignments set date_response_due = now() - interval '5 days', date_due = now() - interval '2 days' where submission_id = ${Number(S.sub)} and reviewer_id = (select user_id from users where username = '${A}v2')`);
            await goto(); await snap(page, 'emails-overdue'); return line(await row('v2').innerText(), 200);
        });
        await run('reminder', 'v2', 'Send Reminder', 'sendReminderForm');
        await one('cancelled', async () => {
            await goto(); await press('v4', 'Cancel Reviewer'); await f('cancelReviewForm')().waitFor({timeout: T}); await idle(page);
            await f('cancelReviewForm')().locator('input[name="skipEmail"]').first().check();
            await f('cancelReviewForm')().getByRole('button', {name: /Cancel Reviewer|OK/}).first().click(); await idle(page); await sleep(1200);
            await goto(); return line(await row('v4').innerText(), 200);
        });
        await run('reinstate', 'v4', 'Reinstate Reviewer', 'reinstateReviewerForm', skip('reinstateReviewerForm'));
        void vis; void isOJS; void hasStatic;
    }},
};
module.exports = parts;
