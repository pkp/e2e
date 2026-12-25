// Helpers of K3/k3.js (U10 on stable-3_5_0): pictures made by PHP's GD, the upload boxes read and
// pressed by what a person can reach, Settings › Website, the block plugins' boxes, the public pages
// read as data. Not a script of its own; requiring it runs nothing.
const {execFileSync} = require('child_process');
const {screen, shot, record, idle} = require('../../../probe');

const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const bare = (u) => String(u || '').replace(/https?:\/\/[^/]+/, '').trim();

// ---- files ----
function gd(kind, w, h, [r, g, b]) {
    const code = `$i=imagecreatetruecolor(${w},${h});imagefill($i,0,0,imagecolorallocate($i,${r},${g},${b}));imagefilledrectangle($i,2,2,${Math.floor(w / 3)},${Math.floor(h / 2)},imagecolorallocate($i,255,255,255));ob_start();image${kind}($i);echo base64_encode(ob_get_clean());`;
    return Buffer.from(execFileSync('php', ['-r', code], {encoding: 'utf8', maxBuffer: 1 << 27}), 'base64');
}
const MIME = {png: 'image/png', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp'};
const pic = (name, kind, w, h, rgb) => ({name, mimeType: MIME[kind], buffer: gd(kind, w, h, rgb)});
const txt = (name, mimeType, s) => ({name, mimeType, buffer: Buffer.from(s)});
const pngOf = (name, bytes) => { const head = gd('png', 40, 30, [10, 120, 60]); return {name, mimeType: 'image/png', buffer: Buffer.concat([head, Buffer.alloc(bytes - head.length)])}; };
const ico = (png) => { const h = Buffer.alloc(22); h.writeUInt16LE(1, 2); h.writeUInt16LE(1, 4); h[6] = 32; h[7] = 32; h.writeUInt16LE(1, 10); h.writeUInt16LE(32, 12); h.writeUInt32LE(png.length, 14); h.writeUInt32LE(22, 18); return Buffer.concat([h, png]); };
const F = {
    red: pic('k3-red.png', 'png', 300, 80, [200, 30, 30]),
    blue: pic('k3-blue.png', 'png', 180, 60, [30, 30, 200]),
    wide: pic('k3-wide.png', 'png', 1600, 160, [200, 120, 0]),
    tall: pic('k3-tall.png', 'png', 100, 400, [0, 120, 120]),
    small: pic('k3-small.png', 'png', 40, 20, [120, 0, 120]),
    jpg: pic('k3-photo.jpg', 'jpeg', 220, 70, [30, 140, 60]),
    gif: pic('k3-icon.gif', 'gif', 32, 32, [30, 140, 60]),
    bmp: pic('k3-logo.bmp', 'bmp', 120, 40, [204, 0, 0]),
    webp: pic('k3-logo.webp', 'webp', 120, 40, [255, 153, 0]),
    jpgAsPng: {name: 'k3-mismatch.png', mimeType: 'image/png', buffer: gd('jpeg', 120, 40, [90, 0, 90])},
    ico: {name: 'k3-icon.ico', mimeType: 'image/x-icon', buffer: ico(gd('png', 32, 32, [0, 90, 90]))},
    pngAsJpg: {name: 'k3-mismatch.jpg', mimeType: 'image/jpeg', buffer: gd('png', 120, 40, [90, 90, 0])},
    svg: txt('k3-logo.svg', 'image/svg+xml', '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"><rect width="120" height="40" fill="#639"/></svg>\n'),
    pdf: txt('k3-leaflet.pdf', 'application/pdf', '%PDF-1.4\n%k3\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n'),
    css: txt('k3-style.css', 'text/css', 'h1, h2 { color: rgb(200, 0, 0); }\n'),
    css2: txt('k3-other.css', 'text/css', 'h1, h2 { color: rgb(0, 0, 200); }\n'),
    cssEmpty: txt('k3-empty.css', 'text/css', ''),
    cssText: txt('k3-letter.css', 'text/css', 'Dear reader, this is a letter and no style sheet at all.\n'),
    big: pngOf('k3-big.png', 3 * 1024 * 1024),
};

// ---- Settings › Website ----
const SIDE = {setup: 'appearance-setup', advanced: 'advanced', theme: 'theme', masthead: 'appearance-masthead'};
const formOf = (page, side) => page.locator(`[id="${SIDE[side]}"] form`).first();
const saveBtn = (form) => form.getByRole('button', {name: /^(Save|Enregistrer)$/}).last();
async function openSide(page, url, side) {
    await page.goto('about:blank');
    await page.goto(url);
    await idle(page);
    await page.locator('#appearance-button').first().click();
    await page.locator(`[id="${SIDE[side]}-button"]`).first().click();
    await formOf(page, side).waitFor({timeout: T});
    await idle(page);
    await sleep(700);
}
async function save(page, side) {
    const form = formOf(page, side);
    const w = page.waitForResponse((r) => /\/api\/v1\/(contexts\/\d+|site)/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
    const b = saveBtn(form);
    if (await b.isDisabled()) return {pressed: false, disabled: true, foot: await foot(page, side)};
    await b.click();
    const r = await w;
    let body = null;
    try { body = r ? await r.json() : null; } catch { body = null; }
    const saved = await form.locator('.pkpFormPage__status', {hasText: /^\s*(Saved|Enregistré.*)\s*$/}).first().waitFor({timeout: 5000}).then(() => true).catch(() => false);
    await idle(page); await sleep(500);
    return {status: r ? r.status() : null, saved, refusal: body && !body.id ? flat(JSON.stringify(body), 700) : null, foot: await foot(page, side)};
}
/** The form's foot: what a sighted person reads, what a screen reader is given, and "Save"'s state. */
async function foot(page, side) {
    const form = formOf(page, side);
    const e = form.locator('.pkpFormErrors').first();
    const has = await e.count();
    return {
        text: has ? flat(await e.evaluate((x) => [...x.childNodes].filter((n) => !(n.classList && n.classList.contains('-screenReader'))).map((n) => n.textContent).join(' '))) : null,
        reader: has ? flat(await e.locator('ul.-screenReader').textContent().catch(() => null)) : null,
        saveDisabled: await saveBtn(form).isDisabled().catch(() => null),
        fieldErrors: (await form.locator('.pkpFieldError:visible').allInnerTexts()).map((x) => flat(x)),
    };
}

// ---- upload boxes: id base "<form>-<field>", suffix "-<locale>" when the field has languages ----
const B = (form, field, locale = 'en') => ({base: `${form}-${field}`, sfx: locale ? `-${locale}` : ''});
const at = (page, b, part) => page.locator(`[id="${b.base}-${part}${b.sfx}"]`);
const fieldOf = (page, b) => at(page, b, 'control').locator('xpath=ancestor::div[contains(concat(" ",normalize-space(@class)," ")," pkpFormField ")][1]');
async function box(page, b) {
    const f = fieldOf(page, b);
    if (!(await f.count())) return {present: false};
    return f.evaluate((root, ids) => {
        const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        const hidden = (e) => !e || e.offsetParent === null || !!e.closest('.-screenReader');
        const drop = root.querySelector(`[id="${ids.dz}"]`);
        const up = root.querySelector(`[id="${ids.up}"]`);
        const img = root.querySelector('.pkpFormField--uploadImage__thumbnail');
        const alt = root.querySelector(`[id="${ids.alt}"]`);
        const name = root.querySelector('.pkpFormField--upload__fileName');
        const err = [...root.querySelectorAll('.pkpFieldError')];
        const dzp = root.querySelector('.dz-preview');
        const rm = root.querySelector('.dz-remove');
        return {
            onScreenButtons: [...root.querySelectorAll('.pkpFormField__control button')].filter((x) => !hidden(x) && !x.closest('.dropzone')).map((x) => t(x) + (x.disabled ? ' [disabled]' : '')),
            upload: up ? {onScreen: !hidden(up), disabled: up.disabled, text: t(up)} : null,
            drop: drop ? {onScreen: !hidden(drop), text: t(drop)} : null,
            picture: img ? {src: (img.getAttribute('src') || '').replace(/^https?:\/\/[^/]+/, '').slice(0, 90), size: [img.clientWidth, img.clientHeight], natural: [img.naturalWidth, img.naturalHeight], alt: img.getAttribute('alt')} : null,
            altText: alt ? {value: alt.value, label: t(root.querySelector(`label[for="${alt.id}"]`)), guidance: t(root.querySelector('.pkpFormField--uploadImage__altTextDescription'))} : null,
            fileName: name ? {text: t(name), href: (name.querySelector('a') ? name.querySelector('a').getAttribute('href').replace(/^https?:\/\/[^/]+/, '') : null)} : null,
            errors: err.map((e) => ({text: t(e), onScreen: !hidden(e), html: e.innerHTML.replace(/<!--.*?-->/g, '').replace(/\s+/g, ' ').slice(0, 160)})),
            refusedFrame: dzp ? {cls: dzp.className, text: dzp.innerText.replace(/\s+/g, ' ').trim()} : null,
            removeLink: rm ? {text: rm.textContent.trim(), opacity: getComputedStyle(rm).opacity, colour: getComputedStyle(rm).color} : null,
        };
    }, {dz: `${b.base}-dropzone${b.sfx}`, up: `${b.base}-clickable${b.sfx}`, alt: `${b.base}-altText${b.sfx}`});
}
/** "Upload File" pressed (by mouse, or focus and Enter), the file chosen in the browser's chooser. */
async function choose(page, b, file, {keyboard = false} = {}) {
    const sent = [];
    const onReq = (r) => { if (/temporaryFiles/.test(r.url())) sent.push(`${r.method()} ${bare(r.url())}`); };
    page.on('request', onReq);
    const answer = page.waitForResponse((r) => /temporaryFiles/.test(r.url()), {timeout: 6000}).catch(() => null);
    const chooser = page.waitForEvent('filechooser', {timeout: 5000}).catch(() => null);
    const btn = at(page, b, 'clickable');
    let how = 'mouse';
    if (keyboard) { how = 'keyboard'; await btn.focus(); await page.keyboard.press('Enter'); } else {
        const e = await btn.click({timeout: 4000}).then(() => null).catch((x) => flat(x.message, 160));
        if (e) how = `click failed: ${e}`;
    }
    const fc = await chooser;
    if (fc) await fc.setFiles(file);
    const r = fc ? await answer : null;
    await idle(page); await sleep(700);
    page.off('request', onReq);
    return {file: file.name, how, chooserOpened: !!fc, sent, status: r ? r.status() : null, answer: r && r.status() >= 400 ? flat(await r.text().catch(() => ''), 300) : undefined};
}
async function drop(page, b, file) {
    const sent = [];
    const onReq = (r) => { if (/temporaryFiles/.test(r.url())) sent.push(`${r.method()} ${bare(r.url())}`); };
    page.on('request', onReq);
    await at(page, b, 'dropzone').evaluate((el, f) => {
        const bytes = Uint8Array.from(atob(f.b64), (c) => c.charCodeAt(0));
        const dt = new DataTransfer();
        dt.items.add(new File([bytes], f.name, {type: f.mimeType}));
        for (const type of ['dragenter', 'dragover', 'drop']) el.dispatchEvent(new DragEvent(type, {bubbles: true, cancelable: true, dataTransfer: dt}));
    }, {b64: file.buffer.toString('base64'), name: file.name, mimeType: file.mimeType});
    await sleep(1500); await idle(page);
    page.off('request', onReq);
    return {file: file.name, how: 'dropped', sent};
}
async function press(page, b, name) {
    const x = fieldOf(page, b).getByRole('button', {name, exact: true}).first();
    if (!(await x.count())) return false;
    await x.click(); await sleep(600);
    return true;
}
const alt = (page, b) => at(page, b, 'altText');
/** The pointer over the refused file's empty frame, then its link pressed. */
async function hoverAndRemove(page, b) {
    const before = (await box(page, b)).removeLink;
    const frame = fieldOf(page, b).locator('.dz-preview').first();
    await frame.scrollIntoViewIfNeeded(); await frame.hover(); await sleep(700);
    const under = await box(page, b);
    await shot(page, `hover-${b.base}`, {viewport: true}).catch(() => {});
    const link = fieldOf(page, b).locator('.dz-remove').first();
    const pressed = await link.click({timeout: 4000}).then(() => true).catch((e) => flat(e.message, 160));
    await sleep(700);
    return {before, underPointer: under.removeLink, frame: under.refusedFrame, pressed, after: await box(page, b)};
}

// ---- "Page Footer" ----
const footerId = (l = 'en') => `appearanceSetup-pageFooter-control-${l}`;
const editorReady = (page, id) => page.waitForFunction((i) => !!window.tinymce?.get(i)?.initialized, id, {timeout: T});
async function typeFooter(page, text, l = 'en') {
    await editorReady(page, footerId(l));
    await page.frameLocator(`[id="${footerId(l)}_ifr"]`).locator('body').click();
    await page.keyboard.press('Control+A'); await page.keyboard.press('Delete');
    await page.keyboard.type(text); await sleep(300);
}
const footerOf = async (page, l = 'en') => { await editorReady(page, footerId(l)).catch(() => {}); return page.evaluate((i) => window.tinymce?.get(i)?.getContent() ?? null, footerId(l)); };

// ---- "Sidebar" ----
const rows = (page) => page.locator('#appearance-setup label.pkpFormField--options__option').filter({has: page.locator('input[name="sidebar"]')});
const list = (page) => rows(page).evaluateAll((ls) => ls.map((l) => ({
    value: l.querySelector('input').value, checked: l.querySelector('input').checked,
    label: l.querySelector('.pkpFormField--options__optionLabel').textContent.trim(),
    up: l.querySelector('.orderer__up').textContent.trim(), down: l.querySelector('.orderer__down').textContent.trim(),
})));
const brief = (l) => l.map((o) => `${o.checked ? '[x]' : '[ ]'} ${o.label}`);
const rowOf = (page, value) => rows(page).filter({has: page.locator(`input[value="${value}"]`)}).first();
async function tick(page, value, want) { const x = rowOf(page, value).locator('input'); if ((await x.isChecked()) !== want) await x.click(); await sleep(200); }
const move = async (page, value, dir) => { await rowOf(page, value).locator(`button.orderer__${dir}`).click(); await sleep(400); };
/** The computed name of an element, as Chromium's accessibility tree gives it to a screen reader. */
async function axName(page, locator) {
    const cdp = await page.context().newCDPSession(page);
    try {
        const h = await locator.first().elementHandle();
        await h.evaluate((e) => e.setAttribute('data-k3ax', '1'));
        const {root} = await cdp.send('DOM.getDocument', {depth: 0});
        const {nodeId} = await cdp.send('DOM.querySelector', {nodeId: root.nodeId, selector: '[data-k3ax="1"]'});
        const {nodes} = await cdp.send('Accessibility.getPartialAXTree', {nodeId, fetchRelatives: false});
        await h.evaluate((e) => e.removeAttribute('data-k3ax'));
        const n = nodes.find((x) => !x.ignored) || nodes[0];
        return {role: n.role && n.role.value, name: n.name ? n.name.value : null};
    } finally { await cdp.detach().catch(() => {}); }
}

// ---- Settings › Website › "Plugins" ----
const pluginRow = (page, id) => page.locator(`tr.gridRow[id$="-row-${id}"]`).first();
/** The plugin's box pressed on the page as it stands (the caller has the "Plugins" tab open). */
async function setPlugin(page, id, want) {
    const row = pluginRow(page, id);
    await row.waitFor({timeout: 30_000});
    const x = row.getByRole('checkbox').first();
    const was = await x.isChecked();
    if (was === want) return {was, changed: false};
    const w = page.waitForResponse((r) => /plugin-grid\/(enable|disable)/.test(r.url()), {timeout: T}).catch(() => null);
    await x.click({noWaitAfter: true}); await sleep(700);
    const dlg = page.locator('[role="dialog"]:visible').last();
    let ask = null;
    if (await dlg.count()) { ask = flat(await dlg.innerText()); await dlg.getByRole('button', {name: /^(OK|Yes)$/}).first().click().catch(() => {}); }
    const r = await w;
    await idle(page); await sleep(700);
    return {was, ask, status: r ? r.status() : null, now: await pluginRow(page, id).getByRole('checkbox').first().isChecked().catch(() => null)};
}

// ---- the public side ----
async function look(vis, url, name) {
    const r = await vis.goto(url).catch((e) => ({status: () => flat(e.message, 100)}));
    await idle(vis).catch(() => {});
    await vis.waitForFunction(() => [...document.images].every((i) => i.complete), null, {timeout: 5000}).catch(() => {});
    const d = await vis.evaluate(() => {
        const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        const b = (e) => { if (!e) return null; const q = e.getBoundingClientRect(); return {x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height)}; };
        const a = document.querySelector('.pkp_site_name a');
        const img = a && a.querySelector('img');
        const side = document.querySelector('.pkp_structure_sidebar');
        const foot = document.querySelector('.pkp_footer_content');
        const brand = document.querySelector('.pkp_brand_footer');
        const main = document.querySelector('.pkp_structure_main');
        return {
            title: document.title, link: a ? {to: a.href.replace(/https?:\/\/[^/]+/, '').trim(), text: t(a)} : null,
            logo: img ? {src: img.getAttribute('src').replace(/https?:\/\/[^/]+/, ''), alt: img.getAttribute('alt'), shown: b(img), natural: [img.naturalWidth, img.naturalHeight]} : null,
            footer: foot ? {text: t(foot), html: foot.innerHTML.replace(/\s+/g, ' ').trim().slice(0, 400), y: b(foot).y, logoY: b(brand) && b(brand).y} : null,
            sidebar: side ? [...side.querySelectorAll('.pkp_block')].map((x) => `${x.className.replace('pkp_block ', '')}: ${t(x).slice(0, 90)}`) : null,
            main: b(main), side: b(side),
        };
    });
    const s = await screen(vis).catch(() => null);
    if (name) { record(name, {...d, status: r ? r.status() : null, screen: s}); await shot(vis, name).catch(() => {}); }
    return {status: r ? r.status() : null, at: bare(vis.url()), ...d};
}
/** A signed-out read of a stored file's address: a fresh request, no cookie, no cache. */
async function anon(app, path) {
    const {request} = require('@playwright/test');
    const c = await request.newContext({baseURL: app.baseURL});
    try { const r = await c.get(path.split('?')[0]); return `${r.status()} ${r.headers()['content-type'] || ''} ${(await r.body()).length}B`; } finally { await c.dispose(); }
}

module.exports = {T, sleep, flat, bare, F, pic, pngOf, SIDE, formOf, saveBtn, openSide, save, foot, B, at, fieldOf, box, choose, drop, press, alt, hoverAndRemove, typeFooter, footerOf, editorReady, footerId, rows, list, brief, rowOf, tick, move, axName, pluginRow, setPlugin, look, anon};
