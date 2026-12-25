// U09 on stable-3_5_0, claim check K4: pictures in the formatted text boxes, what is lost on leaving
// other forms, who may do what, the closed journal, the site's tabs with one journal.
// Spec: lines/stable-3_5_0/docs/specs/U09-custom-pages-and-blocks.md, Actors (the roles, uploading),
// Rule 29, Side effects, Settings 6 to 8, Cross-feature, register A5, A16 to A19, the question td41.
//
// main's kept scripts run on this version as they stand and settle the basic lines; a re-run needs them:
//   L='PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U09-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s2'
//   env $L PHASES=build,roles,editor,upload,closed,site,off,xfeat bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <app> shared/playwright/checks/U09/K4/k4.js      (roles, closed journal, site tabs)
//   env $L K5_TAG=u09k4b PHASES=upload,allowance,cascade bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <app> shared/playwright/checks/U09/K5/k5.js      (refusals, allowance, deleting)
//   env $L PHASES=pics,footer bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <app> shared/playwright/checks/U09/SW30/sw30.js  (more kinds, over the limits)
// This script (a fresh scratch seed per run; it changes nothing outside its own journal):
//   env $L bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U09-stable-3_5_0/K4/k4.js
// (about 30 min an app; PROBE_RUN=s1 beside it for the second sight)
// PART: a comma list of the parts below, all of them by default. RESEED=1 makes a new seed.
//   clip     29b, 29c, A5, A17: pictures of each kind pasted and dropped under their own type; the stored
//            names, the counter after a reload; refused ones saved in an item, a static page, a block and
//            the page footer, and read on the public page; one deleted by hand first
//   boxes    A16: every settings form with formatted boxes: which have the picture button, an SVG and a
//            PNG in each form's first such box
//   profile  Actors "uploading", A16, A19: the Profile's boxes per role, in the journal and at site level
//   site2    Actors "uploading": the site's own Profile page, as an account with roles in two journals
//   review   A16, A19 {OJS OMP}: the reviewer's step 3 (and 1), left by a tab and by the address
//   emails   A19 {OJS OMP}: the six windows that write to a reviewer, "Email Reviewer" and "Editorial Notes"
//            (KEYS=write,notes takes only the windows named)
//   issue    A19 {OJS}: "Issue Data" › "Description"
//   disc     A19: a discussion's first message and a reply
//   windows  A19: a static page's and a block's "Content"
//   limits   A18: over the limit in the picture window, dropped into the box, and on the logo's upload
//   dropsave A17, A18: a photo over the limit for one file dropped into the box, saved, read on the public page
//   config   Settings 7: the allowance set to 100 KB and to 0, on servers of the script's own
//   single   Settings 8: the site with one journal, on a server of the script's own
// State: k4s-state (outFile), one per run. H is ../K1/lib.js.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const {forEachApp, launch, screen, shot, record, note, idle, tag, outFile, outDir, sql, ownServer} = require('../../../probe');
const H = require('../K1/lib');
const {T, sleep, line, ctxUrl, snap, as} = H;

const ALL = ['clip', 'boxes', 'profile', 'site2', 'review', 'emails', 'issue', 'disc', 'windows', 'limits', 'dropsave', 'config', 'single'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const X = ' u09k4 typed';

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

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', hasStatic = app.name !== 'ops', hasReview = hasStatic;
    const facts = {};
    const fact = (k, v) => { facts[k] = v; record('k4s-facts', {[k]: v}, {merge: true}); console.log(`[k4s] ${app.name} ${k} ${JSON.stringify(v)}`); };

    // =============================================================== seed
    const sf = outFile('k4s-state.json');
    let S = fs.existsSync(sf) && !process.env.RESEED ? JSON.parse(fs.readFileSync(sf, 'utf8')) : null;
    if (!S && PARTS.some((p) => !['single'].includes(p))) {
        const t = tag('u09k4');
        S = {t, A: `${t}a`};
        const plugins = {customblockmanagerplugin: {enabled: true}, ...(hasStatic ? {staticpagesplugin: {enabled: true}} : {})};
        const u = (k, role, givenName) => ({username: `${S.A}${k}`, givenName, familyName: 'Kfour', roles: [role]});
        await app.api.createContext({tag: S.A, context: {name: `U09 K4 ${S.A}`, supportedLocales: ['en', 'fr_CA']}, plugins, enableAnnouncements: true,
            ...(isOJS ? {issues: [{volume: 1, number: '1', year: 2026}]} : {}),
            users: [u('m', 'manager', 'Mira'), u('au', 'author', 'Ada'), u('rd', 'reader', 'Rhea'),
                ...(hasReview ? [u('v1', 'externalReviewer', 'Vone'), u('v2', 'externalReviewer', 'Vtwo'), u('v3', 'externalReviewer', 'Vthree'), u('v4', 'externalReviewer', 'Vfour'), u('v5', 'externalReviewer', 'Vfive')] : [])]});
        const sub = await app.api.createSubmission({tag: `${t}n`, context: S.A, submitter: `${S.A}au`, title: `Submission ${t}`,
            ...(hasReview ? {decisions: [isOMP ? 'skipInternalReview' : 'sendExternalReview'],
                reviewRounds: [{...(isOMP ? {stage: 'external'} : {}), reviewers: [['v1', 'accepted'], ['v2', 'invited'], ['v3', 'declined'], ['v4', 'accepted'], ['v5', 'completed']].map(([k, status]) => ({username: `${S.A}${k}`, status}))}]} : {}),
            tasks: [{title: 'Seeded talk', creator: `${S.A}m`, participants: [`${S.A}m`, `${S.A}au`], message: 'First words.', ...(hasStatic ? {} : {})}]});
        S.sub = sub.submissionId; S.round = (sub.reviewRounds || [])[0]?.id;
        fs.writeFileSync(sf, JSON.stringify(S, null, 1));
        fact('seed', {S, tasks: sub.tasks});
    }
    const A = S && S.A, m = `${A}m`;
    const dir = path.join(outDir(), 'files'); fs.mkdirSync(dir, {recursive: true});
    const file = (n, b) => { const f = path.join(dir, n); if (!fs.existsSync(f)) fs.writeFileSync(f, b); return f; };

    const {page, close} = await launch(app);
    const asked = [];
    let answer = 'ok';
    page.on('dialog', async (d) => { asked.push(d.type() === 'beforeunload' ? 'beforeunload' : `${d.type()}: ${d.message()}`); if (answer === 'ok' || d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {}); });
    const took = () => asked.splice(0);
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
        if (name) { record(name, s); await shot(p, name).catch(() => {}); }
        const src = await tox(p).first().locator('input[type="url"]').first().inputValue().catch(() => null);
        const active = line(await tox(p).first().locator('.tox-dialog__body-nav-item--active').innerText().catch(() => null));
        const o = {file: path.basename(f), kb: Math.ceil(fs.statSync(f).size / 1024), title, requests: w.r, windows: await toxTexts(p), tab: active, source: src, notices: s.notices, editor: await H.mceNotes(p)};
        if (insert && src) { await tox(p).first().getByRole('button', {name: 'Save', exact: true}).click(); await sleep(600); o.box = line(await H.get(p, id), 300); }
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
    async function act(fn, how = 'ok') { took(); answer = how; await fn(); await sleep(1100); await idle(page).catch(() => {}); answer = 'ok'; return took(); }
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

    const part = async (name, fn) => {
        if (!PARTS.includes(name)) return;
        const t0 = Date.now();
        try { await fn(); } catch (e) { fact(`${name} STOPPED`, line(e.stack || e, 500)); await shot(page, `err-${name}`).catch(() => {}); }
        await closeTox().catch(() => {});
        took();
        console.log(`[k4s] ${app.name} -- ${name} ${Math.round((Date.now() - t0) / 1000)}s`);
    };
    const step = async (k, fn) => { try { fact(k, await fn()); } catch (e) { fact(`${k} STOPPED`, line(e.stack || e, 400)); await shot(page, `err-${k}`).catch(() => {}); await closeTox().catch(() => {}); } };

    // =============================================================== clip
    await part('clip', async () => {
        await as(page, m, A);
        const n0 = dirOf(m);
        await step('clip-item', async () => {
            await H.openNav(page, app, A);
            const win = await H.openItem(page);
            await win.locator('input[name="title[en]"]').fill('Clip page'); await win.locator('input[name="path"]').fill('clip-page');
            const id = await H.boxId(win, 'content[en]');
            const o = {pasted: []};
            for (const [k, how] of [['png', 'paste'], ['jpeg', 'paste'], ['gif', 'paste'], ['webp', 'paste'], ['jpeg', 'drop'], ['png', 'drop']]) o.pasted.push(await into(page, id, k, how));
            await snap(page, 'clip-item-good');
            o.save = await H.saveWindow(page, win, 'form#navigationMenuItemsForm', /update-navigation-menu-item/);
            o.pub = (await H.pub(page, ctxUrl(app, A, '/clip-page'), 'clip-item-public')).images;
            o.dir = dirOf(m);
            return {dirBefore: n0, ...o};
        });
        await step('clip-refused-item', async () => {   // a new page load: the counter again
            await H.openNav(page, app, A);
            const win = await H.openItem(page);
            await win.locator('input[name="title[en]"]').fill('Refused page'); await win.locator('input[name="path"]').fill('refused-page');
            const id = await H.boxId(win, 'content[en]');
            const o = {steps: []};
            o.steps.push(await into(page, id, 'png', 'paste'));
            o.steps.push(await into(page, id, 'bmp', 'drop'));
            o.steps.push(await into(page, id, 'fake', 'paste', 2));
            o.steps.push(await into(page, id, 'gif', 'paste', 3));
            await snap(page, 'clip-item-refused');
            o.save = await H.saveWindow(page, win, 'form#navigationMenuItemsForm', /update-navigation-menu-item/);
            o.pub = (await H.pub(page, ctxUrl(app, A, '/refused-page'), 'clip-refused-public')).images.map((i) => ({...i, src: cut(i.src)}));
            o.dir = dirOf(m);
            return o;
        });
        await step('clip-deleted-by-hand', async () => {
            await H.openNav(page, app, A);
            const win = await H.openItem(page);
            await win.locator('input[name="title[en]"]').fill('Cleaned page'); await win.locator('input[name="path"]').fill('cleaned-page');
            const id = await H.boxId(win, 'content[en]');
            await H.type(page, id, 'Words kept.');
            const o = {drop: await into(page, id, 'bmp', 'drop')};
            await closeNotes();
            await H.body(page, id).locator('img').first().click(); await page.keyboard.press('Delete'); await sleep(500);
            o.box = cut(await H.get(page, id));
            o.save = await H.saveWindow(page, win, 'form#navigationMenuItemsForm', /update-navigation-menu-item/);
            const p = await H.pub(page, ctxUrl(app, A, '/cleaned-page'));
            return {...o, pub: {text: p.text, images: p.images}};
        });
        if (hasStatic) await step('clip-static', async () => {
            await H.openStaticTab(page, app, A);
            const win = await H.openStatic(page);
            await win.locator('input[name="path"]').fill('clip-static'); await win.locator('input[name="title[en]"]').fill('Clip static');
            const id = await H.boxId(win, 'content[en]');
            const o = {steps: [await into(page, id, 'bmp', 'drop'), await into(page, id, 'fake', 'paste', 2)]};
            await snap(page, 'clip-static-refused');
            o.save = await H.saveWindow(page, win, 'form#staticPageForm', /update-static-page/);
            o.pub = (await H.pub(page, ctxUrl(app, A, '/clip-static'), 'clip-static-public')).images.map((i) => ({...i, src: cut(i.src)}));
            return o;
        });
        await step('clip-block', async () => {
            const win = await H.openAddBlock(page, app, A);
            await win.locator('input[name="blockTitle[en]"]').fill('Clip block');
            if (await win.locator('input[name="blockName"]').count()) await win.locator('input[name="blockName"]').fill('clip-block');
            const id = await H.boxId(win, 'blockContent[en]');
            const o = {steps: [await into(page, id, 'bmp', 'drop'), await into(page, id, 'fake', 'paste', 2)]};
            await snap(page, 'clip-block-refused');
            o.save = await H.saveWindow(page, win, 'form#customBlockForm', /updateCustomBlock|update-custom-block/);
            o.stored = cut(sql(app, `select setting_value from plugin_settings where setting_name = 'blockContent' and setting_value like '%data:image%' order by context_id desc limit 1`));
            return o;
        });
        await step('clip-footer', async () => {
            await page.goto('about:blank');
            await page.goto(ctxUrl(app, A, '/management/settings/website#appearance/appearance-setup', 'en'));
            const b = await settledBoxes();
            const one = b.find((x) => x.shown && x.picture);
            const o = {box: one && one.field, steps: [await into(page, one.id, 'bmp', 'drop'), await into(page, one.id, 'fake', 'paste', 2)]};
            await snap(page, 'clip-footer-refused');
            const f = page.locator('form:visible').filter({has: page.locator(`[id="${one.id}"]`)}).first();
            const r = page.waitForResponse((x) => /\/contexts\/\d+/.test(x.url()) && x.request().method() !== 'GET', {timeout: 15_000}).catch(() => null);
            await f.getByRole('button', {name: 'Save', exact: true}).click();
            const x = await r; o.save = x && x.status();
            await idle(page);
            await page.goto(ctxUrl(app, A));
            await idle(page);
            await snap(page, 'clip-footer-public');
            o.pub = await page.locator('.pkp_structure_footer img').evaluateAll((e) => e.map((i) => ({src: i.getAttribute('src').slice(0, 40), w: i.naturalWidth})));
            return o;
        });
        await step('upper-endings', async () => {
            await H.openNav(page, app, A);
            const win = await H.openItem(page);
            const id = await H.boxId(win, 'content[en]');
            const o = {};
            for (const k of ['up_png', 'up_jpeg', 'up_gif', 'up_webp', 'jpeg', 'bmp']) o[k] = await browse(page, id, F[k], {insert: k.startsWith('up_')}).then((r) => ({requests: r.requests, windows: r.windows.slice(1), box: r.box && r.box.slice(-160)}));
            // "Cancel" after the upload answered: the file, and the box
            const c = await browse(page, id, F.k60);
            o.cancelled = {requests: c.requests, box: (await H.get(page, id)).includes('sixty'), dir: dirOf(m).filter((x) => /sixty/.test(x))};
            o.open = (await page.request.get(app.url(`/public/site/images/${m}/sixty.png`))).status();
            await H.closeWindow(page, win);
            return o;
        });
    });
    async function closeNotes() { for (let i = 0; i < 6 && (await page.locator('.tox-notification__dismiss:visible').count()); i++) { await page.locator('.tox-notification__dismiss:visible').first().click().catch(() => {}); await sleep(200); } }

    // =============================================================== boxes
    await part('boxes', async () => {
        await as(page, m, A);
        const at = async (k, p) => step(`boxes ${k}`, async () => { await page.goto('about:blank'); await page.goto(ctxUrl(app, A, p, 'en')); return tryPage(k); });
        await at('masthead', '/management/settings/context#masthead');
        await at('information', '/management/settings/website#setup/information');
        await at('privacy', '/management/settings/website#setup/privacy');
        await at('announcements-settings', '/management/settings/website#setup/announcements');
        await at('appearance-setup', '/management/settings/website#appearance/appearance-setup');
        await at('appearance-advanced', '/management/settings/website#appearance/advanced');
        await step('boxes announcement', async () => {
            await page.goto(ctxUrl(app, A, '/management/settings/announcements', 'en')); await idle(page);
            await page.getByRole('button', {name: 'Add Announcement'}).first().click(); await sleep(800);
            return tryPage('announcement');
        });
        await step('boxes section', async () => {
            await page.goto('about:blank'); await page.goto(ctxUrl(app, A, `/management/settings/context#sections`, 'en')); await idle(page); await sleep(500);
            await page.getByRole('link', {name: isOMP ? /Add Series/ : /Create Section/}).first().click(); await sleep(1200);
            const o = await tryPage('section'); await page.goto('about:blank'); return o;
        });
        await step('boxes category', async () => {
            await page.goto(ctxUrl(app, A, '/management/settings/context#categories', 'en')); await idle(page); await sleep(500);
            await page.getByRole('link', {name: /Add Category/}).or(page.getByRole('button', {name: /Add Category/})).first().click(); await sleep(1200);
            const o = await tryPage('category'); await page.goto('about:blank'); return o;
        });
    });

    // =============================================================== profile
    await part('profile', async () => {
        const at = async (where, anchor) => { await page.goto('about:blank'); await page.goto(app.url(`/index.php/${where}/en/user/profile/${anchor}`)); await page.locator('#profileTabs form:visible').first().waitFor({timeout: T}); };
        for (const [k, u, ctx] of [['manager', m, A], ['author', `${A}au`, A], ['reader', `${A}rd`, A], ['admin', 'admin', null]]) {
            await as(page, u, ctx);
            for (const where of ctx ? [ctx, 'index'] : ['index']) await step(`profile ${k} ${where === 'index' ? 'site' : 'journal'}`, async () => {
                await at(where, 'publicProfile');
                const o = {url: page.url().replace(/^https?:\/\/[^/]+/, ''), bio: await tryPage(`profile-${k}-${where === 'index' ? 'site' : 'journal'}`)};
                await at(where, 'contact');
                o.contact = (await settledBoxes()).map((x) => `${x.field}${x.picture ? ' [picture]' : ''}`);
                return o;
            });
        }
        await as(page, `${A}rd`, A);
        const tabLink = (n) => page.locator('#profileTabs > ul > li > a').filter({hasText: n}).first();
        const selected = async () => line(await page.locator('#profileTabs > ul > li.ui-tabs-active').first().innerText().catch(() => null));
        for (const [k, anchor, form, field, tabName] of [['signature', 'contact', 'contactForm', 'signature', 'Contact'], ['mailing', 'contact', 'contactForm', 'mailingAddress', 'Contact'], ['bio', 'publicProfile', 'publicProfileForm', 'biography', 'Public']]) await step(`profile-lose ${k}`, async () => {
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
        await step('profile-lose control phone', async () => {
            await at(A, 'contact'); await page.locator('form#contactForm input[name="phone"]').fill('555 0100'); await page.locator('form#contactForm input[name="phone"]').blur();
            const o = {asked: await act(() => tabLink('Identity').click(), 'cancel'), selected: await selected()};
            await act(() => tabLink('Identity').click()); return o;
        });
    });

    // =============================================================== site2
    // the site's own Profile page keeps its address only for an account with roles in no journal or in several
    await part('site2', async () => {
        const B = `${A}b`;
        if (!S.B) { await app.api.createContext({tag: B, users: [{username: `${A}rd`, roles: ['reader']}, {username: `${A}au`, roles: ['author']}, {username: m, roles: ['manager']}]}); S.B = B; fs.writeFileSync(sf, JSON.stringify(S, null, 1)); }
        for (const [k, u] of [['reader', `${A}rd`], ['author', `${A}au`], ['manager', m]]) await step(`site2 ${k}`, async () => {
            await as(page, u, A);
            await page.goto('about:blank'); await page.goto(app.url('/index.php/index/en/user/profile/publicProfile')); await page.locator('#profileTabs form:visible').first().waitFor({timeout: T});
            const b = (await settledBoxes()).find((x) => x.shown && x.picture);
            const o = {url: page.url().replace(/^https?:\/\/[^/]+/, ''), up: await browse(page, b.id, F.png, {insert: true, name: `site2-${k}`}), pasted: await into(page, b.id, 'png', 'paste')};
            await closeNotes();
            // the way there on the screens: the site's home page, the account's menu, "View Profile"; and the same box in the journal
            await page.goto('about:blank'); await page.goto(app.url('/index.php/index/en')); await idle(page);
            o.links = await page.locator('a[href*="/user/profile"]').evaluateAll((e) => e.map((x) => x.textContent.replace(/\s+/g, ' ').trim()));
            const link = page.locator('a[href*="/user/profile"]').filter({hasText: 'View Profile'}).first();
            o.menu = {from: page.url().replace(/^https?:\/\/[^/]+/, ''), link: await link.count() ? line(await link.textContent()) : null};
            if (o.menu.link) { await page.locator('#navigationUser > li, .pkp_navigation_user > li').first().hover().catch(() => {}); await sleep(400); await link.click({timeout: 8000}).catch((e) => { o.menu.err = line(e.message, 120); }); await idle(page); o.menu.to = page.url().replace(/^https?:\/\/[^/]+/, ''); }
            await page.goto('about:blank'); await page.goto(ctxUrl(app, A, '/user/profile/publicProfile', 'en')); await page.locator('#profileTabs form:visible').first().waitFor({timeout: T});
            const j = (await settledBoxes()).find((x) => x.shown && x.picture);
            o.journal = (await browse(page, j.id, F.png)).requests;
            return o;
        });
    });

    // =============================================================== review
    if (hasReview) await part('review', async () => {
        await as(page, `${A}v1`, A);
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
    });

    // =============================================================== emails
    if (hasReview) await part('emails', async () => {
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
        await run('cancel', 'v4', 'Cancel Reviewer', 'unassignReviewerForm');
        await run('write', 'v1', 'Email Reviewer', 'emailReviewerForm', {ways: ['close']});
        await run('notes', 'v1', 'Editorial Notes', 'reviewerGossipForm', {ways: ['close']});
        // "Read Review" › "Confirm": on 3.5 the row then offers "Thank Reviewer", no window opens by itself
        await one('confirm', async () => {
            await goto(); const via = await press('v5', 'Read Review');
            const c = page.getByRole('dialog').last().getByRole('button', {name: 'Confirm', exact: true}); await c.waitFor({timeout: T}); await idle(page); await c.click();
            const own = await f('sendThankYouForm')().waitFor({timeout: 10_000}).then(() => true).catch(() => false);
            return {via, thankOpensByItself: own};
        });
        await run('thank', 'v5', 'Thank Reviewer', 'sendThankYouForm', skip('sendThankYouForm'));
        // overdue: no screen makes a past date, so the two dates are set back in the database
        await one('overdue', async () => {
            sql(app, `update review_assignments set date_response_due = now() - interval '5 days', date_due = now() - interval '2 days' where submission_id = ${Number(S.sub)} and reviewer_id = (select user_id from users where username = '${A}v2')`);
            await goto(); await snap(page, 'emails-overdue'); return line(await row('v2').innerText(), 200);
        });
        await run('reminder', 'v2', 'Send Reminder', 'sendReminderForm');
        await one('cancelled', async () => {
            await goto(); await press('v4', 'Cancel Reviewer'); await f('unassignReviewerForm')().waitFor({timeout: T}); await idle(page);
            await f('unassignReviewerForm')().locator('input[name="skipEmail"]').first().check();
            await f('unassignReviewerForm')().getByRole('button', {name: /Cancel Reviewer|OK/}).first().click(); await idle(page); await sleep(1200);
            await goto(); return line(await row('v4').innerText(), 200);
        });
        await run('reinstate', 'v4', 'Reinstate Reviewer', 'reinstateReviewerForm', skip('reinstateReviewerForm'));
    });

    // =============================================================== issue
    if (isOJS) await part('issue', async () => {
        await as(page, m, A);
        const form = () => page.locator('form#issueForm:visible').last();
        const open = async () => {
            await page.goto('about:blank'); await page.goto(ctxUrl(app, A, '/manageIssues', 'en')); await idle(page);
            const r = page.locator('[id^="component-grid-issues-futureissuegrid"] tr.gridRow').first(); await r.waitFor({timeout: T});
            await r.locator('a.show_extras').first().click(); await sleep(400);
            await r.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).first().click();
            await page.locator('[role="dialog"]:visible').last().getByRole('link', {name: 'Issue Data'}).first().click(); await sleep(600);
            return legacyBox(form, 'description');
        };
        await step('issue-lose windows', () => losing('issue', open, form));
        await step('issue-lose tab', async () => {
            const dlg = () => page.locator('[role="dialog"]:visible').last();
            const id = await open(); const before = await H.get(page, id); await H.type(page, id, X);
            const o = {asked: await act(() => dlg().getByRole('link', {name: 'Table of Contents'}).first().click()), selected: line(await dlg().locator('li.ui-tabs-active').first().innerText().catch(() => null))};
            await act(() => dlg().getByRole('link', {name: 'Issue Data'}).first().click()); const again = await legacyBox(form, 'description');
            o.back = (await H.get(page, again)) === before ? 'as before' : line(await H.get(page, again));
            await form().locator('input[name="urlPath"]').fill('typed-path'); await form().locator('input[name="urlPath"]').blur();
            o.control = {asked: await act(() => dlg().getByRole('link', {name: 'Table of Contents'}).first().click(), 'cancel'), selected: line(await dlg().locator('li.ui-tabs-active').first().innerText().catch(() => null))};
            const b = (await allBoxes()).find((x) => /description/.test(x.field)); o.picture = b && b.picture;
            return o;
        });
    });

    // =============================================================== disc
    await part('disc', async () => {
        await as(page, m, A);
        const grid = () => page.locator('[id^="component-grid-queries-queriesgrid"]').first();
        const key = hasReview ? 'workflow_1' : 'workflow_5';
        const goto = async (k = key) => { await page.goto('about:blank'); await page.goto(ctxUrl(app, A, `/dashboard/editorial?workflowSubmissionId=${S.sub}&workflowMenuKey=${k}`, 'en')); await grid().waitFor({timeout: 45_000}); await idle(page); await sleep(500); };
        const q = () => page.locator('form#queryForm').last(), n = () => page.locator('form#noteForm').last();
        await step('disc-lose first message', async () => {
            await goto();
            return losing('disc', async () => { await grid().getByText('Add discussion', {exact: false}).first().click(); return legacyBox(q, 'comment'); }, q, {control: () => q().locator('input[name="subject"]').fill('A subject')});
        });
        await step('disc pictures', async () => { await goto(); await grid().getByText('Add discussion', {exact: false}).first().click(); await legacyBox(q, 'comment'); const o = await tryPage('discussion'); return o; });
        await step('disc-lose reply', async () => {
            await goto();
            let rows = await grid().locator('tr.gridRow').allInnerTexts();
            if (!rows.some((r) => /Seeded talk/.test(r)) && hasReview) { await goto(`workflow_3_${S.round}`); rows = await grid().locator('tr.gridRow').allInnerTexts(); }
            const win = () => page.locator('[role="dialog"]').filter({has: page.locator('[id^="component-grid-queries-querynotesgrid"]')}).last();
            const o = {rows: rows.map((r) => line(r, 100))};
            for (const way of ['close', 'beside', 'escape']) {
                const open = async () => { await grid().locator('tr.gridRow a').filter({hasText: 'Seeded talk'}).first().click(); await win().waitFor({timeout: T}); await idle(page); await win().getByText('Add Message', {exact: true}).first().click(); return legacyBox(n, 'comment'); };
                const id = await open(); await H.type(page, id, X);
                if (way === 'close') await snap(page, 'lose-reply-typed');
                const e = o[way] = {};
                if (way === 'escape') { await win().locator('h1, h2').first().click(); await sleep(300); }
                e.asked = await act(async () => { if (way === 'close') await win().getByRole('button', {name: 'Close', exact: true}).first().click(); else if (way === 'beside') e.at = await beside(); else await page.keyboard.press('Escape'); });
                e.closed = !(await n().isVisible().catch(() => false));
                const again = await open(); e.again = line(await H.get(page, again));
                e.notes = (await win().locator('[id^="component-grid-queries-querynotesgrid"] tbody tr').allInnerTexts()).map((x) => line(x, 80)).filter(Boolean);
                await act(() => win().getByRole('button', {name: 'Close', exact: true}).first().click());
            }
            return o;
        });
    });

    // =============================================================== windows
    await part('windows', async () => {
        await as(page, m, A);
        if (hasStatic) await step('window static', async () => {
            const r = await H.addStatic(page, app, A, {title: 'Kept static', path: 'kept-static', text: 'Kept words.'});
            const form = () => page.locator('form#staticPageForm').last();
            await H.openStaticTab(page, app, A);
            return {made: r.answer, ...(await losing('static', async () => { const w = await H.openStatic(page, 'Kept static'); const id = await H.boxId(w, 'content[en]'); await H.ready(page, id); return id; }, form, {control: () => form().locator('input[name="title[en]"]').fill('Other title')}))};
        });
        await step('window block', async () => {
            const form = () => page.locator('form#customBlockForm').last();
            const w0 = await H.openAddBlock(page, app, A); await H.boxId(w0, 'blockContent[en]');
            await act(() => dialogOf(form()).getByRole('button', {name: 'Close', exact: true}).first().click());
            return losing('block', async () => { const w = await H.pressAddBlock(page); const id = await H.boxId(w, 'blockContent[en]'); await H.ready(page, id); return id; }, form, {control: () => form().locator('input[name="blockTitle[en]"]').fill('A title')});
        });
    });

    // =============================================================== limits
    await part('limits', async () => {
        await as(page, m, A);
        await step('limits window', async () => {
            await H.openNav(page, app, A); const win = await H.openItem(page); const id = await H.boxId(win, 'content[en]');
            const o = {png: await browse(page, id, F.big, {name: 'limit-window-2mb'}), post: await browse(page, id, F.big8, {name: 'limit-window-8mb'})};
            o.dropped = await into(page, id, 'big', 'drop'); await snap(page, 'limit-dropped');
            await act(() => win.getByRole('button', {name: 'Close', exact: true}).first().click()); return o;
        });
        await step('limits logo', async () => {   // the control: the application's own message on another upload
            await page.goto('about:blank'); await page.goto(ctxUrl(app, A, '/management/settings/website#appearance/appearance-setup', 'en')); await settledBoxes();
            const o = {};
            for (const k of ['big', 'big8']) {
                const r = []; const fn = async (x) => { if (/temporaryFiles/.test(x.url())) r.push({status: x.status(), body: line(await x.text().catch(() => ''), 200)}); };
                page.on('response', fn);
                await page.locator('input[type="file"]').first().setInputFiles(F[k]); await sleep(3500); page.off('response', fn);
                const s = await screen(page); await snap(page, `limit-logo-${k}`);
                o[k] = {requests: r, errors: await page.locator('.pkpFieldError:visible, .pkpFormField--upload__error:visible, [class*="error" i]:visible').allInnerTexts().then((e) => [...new Set(e.map((x) => line(x, 200)))].filter(Boolean)), notices: s.notices};
            }
            return o;
        });
    });

    // =============================================================== dropsave
    await part('dropsave', async () => {
        await as(page, m, A);
        await step('dropsave', async () => {
            await H.openNav(page, app, A);
            const win = await H.openItem(page);
            await win.locator('input[name="title[en]"]').fill('Heavy page'); await win.locator('input[name="path"]').fill('heavy-page');
            const id = await H.boxId(win, 'content[en]');
            const o = {drop: await into(page, id, 'big', 'drop')};
            o.length = (await H.get(page, id)).length;
            o.save = await H.saveWindow(page, win, 'form#navigationMenuItemsForm', /update-navigation-menu-item/);
            const p = await H.pub(page, ctxUrl(app, A, '/heavy-page'), 'dropsave-public');
            return {...o, pub: {status: p.status, served: p.served, images: p.images.map((i) => ({src: cut(i.src), w: i.w}))}};
        });
    });

    // =============================================================== config
    await part('config', async () => {
        for (const n of [100, 0]) await step(`config ${n}`, async () => {
            const own = await ownServer(app, {config: [['files', 'public_user_dir_size', String(n)]]});
            const b = await launch(own.app);
            try {
                await as(b.page, `${A}rd`, A);   // a reader's own account: whatever it stored above counts
                const at = async () => { await b.page.goto(ctxUrl(own.app, A, '/user/profile/publicProfile', 'en')); return (await settledBoxes(b.page)).find((x) => x.shown && x.picture).id; };
                const id = await at(); const used = (dirOf(`${A}rd`) || []).length;
                const o = {used, small: await browse(b.page, id, F.png, {name: `config-${n}-small`}), sixty: await browse(b.page, id, F.k60, {name: `config-${n}-sixty`}), again: await browse(b.page, id, F.k60)};
                o.dir = dirOf(`${A}rd`); return o;
            } finally { await b.close(); await own.close(); }
        });
    });

    // =============================================================== single
    await part('single', async () => {
        const own = await ownServer(app);
        const b = await launch(own.app);
        try {
            await as(b.page, 'admin');
            const {table} = app.contextTables;
            const read = async (k) => step(`single ${k}`, async () => {
                await b.page.goto(own.app.url('/index.php/index/en/admin')); await idle(b.page);
                const o = {admin: line(await b.page.locator('main').first().innerText(), 400)};
                await b.page.goto('about:blank'); await b.page.goto(own.app.url('/index.php/index/en/admin/settings')); await idle(b.page); await sleep(500);
                o.tabs = await b.page.locator('[role="tab"]:visible').allInnerTexts().then((x) => x.map((y) => line(y)));
                await snap(b.page, `single-${k}`);
                await b.page.goto(own.app.url('/index.php/index/en/admin/contexts')); await idle(b.page); await sleep(500);
                o.hosted = {page: line(await b.page.locator('main').first().innerText(), 160), rows: await b.page.locator('tr.gridRow').count()};
                return o;
            });
            await read('several');
            for (let i = 0; i < 12; i++) {   // on the copy alone; a table that holds the deletion back is emptied first
                try { sql(own.app, `delete from ${table} where path <> 'publicknowledge'`); break; } catch (e) {
                    const held = /foreign key constraint "[^"]+" on table "([a-z_]+)"/.exec(String(e.stderr || e.message)); if (!held) throw e;
                    sql(own.app, `delete from ${held[1]}`);
                }
            }
            await read('one');
            await step('single opened by address', async () => {
                const o = {};
                for (const h of ['setup/nav', 'plugins', 'appearance']) { await b.page.goto('about:blank'); await b.page.goto(own.app.url(`/index.php/index/en/admin/settings#${h}`)); await idle(b.page); o[h] = {tabs: await b.page.locator('[role="tab"]:visible').allInnerTexts().then((x) => x.map((y) => line(y))), table: await b.page.locator('tr.gridRow:visible').count()}; }
                return o;
            });
        } finally { await b.close(); await own.close(); }
    });

    if (PARTS.length === ALL.length && process.env.PROBE_RUN === 's1' && isOJS) note('U09 K4 (3.5): the picture button exists in every legacy formatted box; K4/k4.js part `boxes` lists them per form. A dropped file takes its stored ending from its type, so a drive must give the File its real type.');
    await close();
});
