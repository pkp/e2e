// U12 on stable-3_5_0, claim check chunk K2 (2026-12-25): the "Add Announcement" / "Edit Announcement" panel.
// Spec: lines/stable-3_5_0/docs/specs/U12-announcements.md — the panel's fields, Rules 5–8, 14 (without the posted date), 15,
// Side effects "The image", Settings "Forms" and "Date (Short)", register A3, A6, A9, A11, A12, A17 and retired A2, A21,
// open question td5 (the panel's half).
// No assertions: the script records, the reader judges.
//
//   for R in s1 s2; do for A in ojs omp ops; do
//     PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U12-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=$R PART=form,caret,add,edit \
//       bin/app-lock.sh shared $A -- node bin/probe.js $A lines/stable-3_5_0/shared/playwright/checks/U12-stable-3_5_0/K2/k2.js
//     … PART=image,delete      … PART=expiry,zones,dates,lang,levels      … PART=mail,site,sitepic      (same line, one call each)
//   done; done
// PART=midnight waits for the server's next midnight and is only worth starting in the hour before it.
//
// Facts land in k2-facts-<run>-<app>.json, one key per part; snapshots as k2-<name>-<run>-<app>. Every part seeds its own scratch
// contexts (prefix u12k2) and reads no other part's file. `mail`, `site` and `sitepic` run on a copy of the install (the kit's ownServer), so
// the fleet's queue and the site's own announcements stay as they are. The pictures are main's, in
// shared/playwright/checks/U12/I27A/; an icon, a 3 MiB picture and a few odd names are written into the output folder.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, cli, ownServer, serverLog, outDir} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r0';
const PARTS = (process.env.PART || 'form,caret,add,edit,image,delete,expiry,zones,dates,lang,levels,mail,site,sitepic').split(',').map((s) => s.trim()).filter(Boolean);
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 500) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const day = (n) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10);
const REPO = path.resolve(__dirname, '../../../../../../..');
const PIC = (f) => path.join(REPO, 'shared/playwright/checks/U12/I27A', f);
const PUBDIR = {ojs: 'journals', omp: 'presses', ops: 'contexts'};
const TWO = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};

/** Files main's folder has not: an .ico holding the PNG, a 3 MiB picture, a text file, odd picture names. */
function extraFiles(app) {
    const dir = path.join(outDir(), `files-${app.name}`); fs.mkdirSync(dir, {recursive: true});
    const png = fs.readFileSync(PIC('photo.png')); const head = Buffer.alloc(22);
    head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4); head[6] = Math.min(png.readUInt32BE(16), 255); head[7] = Math.min(png.readUInt32BE(20), 255);
    head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18);
    const w = (n, b) => { fs.writeFileSync(path.join(dir, n), b); return path.join(dir, n); };
    return {ico: w('photo.ico', Buffer.concat([head, png])), big: w('big.png', Buffer.concat([png, Buffer.alloc(3 * 1024 * 1024)])), txt: w('notes.txt', 'not a picture\n'), avif: w('photo.avif', png), heic: w('photo.heic', png), pdf: w('paper.pdf', '%PDF-1.4\n'), none: w('picture', png), pngTwo: path.join(REPO, 'apps/ojs/playwright/fixtures/files/profile-image-400.png')};
}

/** Every helper bound to one page of one install. ctx 'index' is the site. */
function kit(app, page) {
    const cu = (ctx, p = '', l = '') => app.url(`/index.php/${ctx}${l ? `/${l}` : ''}${p}`);
    const dialogs = []; page.on('dialog', async (d) => { dialogs.push({t: Date.now(), s: `${d.type()}: ${d.message()}`}); await (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}); });
    const bad = []; page.on('response', (r) => { if (r.status() >= 400) bad.push({t: Date.now(), s: `${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 170)}`}); });
    const dlg = () => page.locator('[role="dialog"]:visible').last();
    const open = async () => (await page.locator('[role="dialog"]:visible').count()) > 0;
    const panel = () => page.locator('.listPanel:visible').first();
    const K = {
        cu, dlg, open, panel,
        dialogsSince: (t0) => dialogs.filter((x) => x.t >= t0).map((x) => x.s),
        badSince: (t0) => bad.filter((x) => x.t >= t0 && !/plugin-gallery/.test(x.s)).map((x) => x.s),
        async as(u, ctx) { if (!u) { await signOut(page).catch(() => {}); return; } await signIn(page, u, ctx ? {contextPath: ctx} : {}); await idle(page).catch(() => {}); },
        async snap(name, extra = {}, opts = {}) { let s; try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300)}; } record(`k2-${name}`, {...s, ...extra}); await shot(page, `k2-${name}`, opts).catch(() => {}); return s; },
        async go(ctx, p = '', l = '') { const r = await page.goto(cu(ctx, p, l)).catch(() => null); await idle(page).catch(() => {}); return r ? r.status() : null; },
        async list(ctx, l = '') { await K.go(ctx, '/management/settings/announcements', l); await panel().waitFor({timeout: T}); await sleep(300); return K.rows(); },
        async rows() { return panel().locator('.listPanel__item').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim())).catch(() => null); },
        async titles() { return panel().locator('.listPanel__itemTitle').evaluateAll((els) => els.map((e) => e.innerText.trim())).catch(() => null); },
        row: (title) => panel().locator('.listPanel__item').filter({has: page.locator('.listPanel__itemTitle', {hasText: title})}).first(),
        box: (name, l = 'en') => dlg().locator(`input[name="${name}-${l}"], input[name="${name}"]`).first(),
        async ready() { await dlg().locator('input[name^="title"]').first().waitFor({timeout: T}); await idle(page).catch(() => {}); await page.waitForFunction(() => window.tinymce && window.tinymce.get().length > 0 && window.tinymce.get().every((e) => e.initialized), null, {timeout: T}).catch(() => {}); await sleep(500); },
        async add() { await panel().getByRole('button', {name: /^(Add Announcement|Ajouter une annonce)$/}).click(); await K.ready(); },
        async edit(title) { await K.row(title).getByRole('button', {name: /^(Edit|Modifier)$/}).click(); await K.ready(); },
        async rich(name, l = 'en') { return page.evaluate((id) => { const e = window.tinymce && window.tinymce.get(id); return e ? e.getContent() : null; }, `announcement-${name}-control-${l}`); },
        async type(name, text, l = 'en') { const b = page.frameLocator(`[id="announcement-${name}-control-${l}_ifr"]`).locator('body'); await b.click(); await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Delete'); if (text) await page.keyboard.type(text); await sleep(300); },
        async lang(re) { const b = dlg().locator('.pkpFormLocales button').filter({hasText: re}).first(); if (!(await b.count())) return false; await b.click(); await sleep(400); return true; },
        async upload(f) { const t0 = Date.now(); const up = page.waitForResponse((r) => /temporaryFiles/.test(r.url()) && r.request().method() === 'POST', {timeout: 5000}).catch(() => null); await page.locator('input[type="file"]').last().setInputFiles(f); const r = await up; await idle(page).catch(() => {}); await sleep(900); return {http: r ? r.status() : 'nothing sent', ...(await K.image()), bad: K.badSince(t0)}; },
        alt: () => dlg().getByRole('textbox', {name: 'Alternate text'}),
        image: () => dlg().evaluate((d) => { const f = d.querySelector('.pkpFormField--uploadImage'); const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const img = f.querySelector('.pkpFormField--uploadImage__thumbnail'); const a = f.querySelector('input[id$="altText"]'); return {field: t(f), preview: img ? {src: (img.getAttribute('src') || '').slice(0, 90), drawn: img.naturalWidth > 0} : null, alt: a ? a.value : null, error: [...f.querySelectorAll('.pkpFieldError')].map(t), buttons: [...f.querySelectorAll('button, a.dz-remove')].filter((e) => e.offsetParent !== null).map((e) => `${e.closest('.-screenReader') ? '(clipped) ' : ''}${t(e)}${e.disabled ? ':disabled' : ''}`)}; }),
        async press(name) { await dlg().getByRole('button', {name, exact: true}).click(); await sleep(500); },
        async types() { return dlg().locator('input[type="radio"][name="typeId"]').evaluateAll((els) => els.map((e) => `${(e.closest('label') || {innerText: ''}).innerText.trim()}${e.checked ? ' (chosen)' : ''}`)); },
        async pickType(name) { await dlg().locator('label').filter({has: page.locator('input[name="typeId"]'), hasText: name}).first().click(); await sleep(200); },
        /** What a person sees in the panel: labels with their place, hints, boxes, errors, the footer, and what is there for a screen reader alone. */
        async form() {
            if (!(await open())) return {open: false};
            return dlg().evaluate((d) => {
                const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const seen = (e) => { const r = e.getBoundingClientRect(); return e.offsetParent !== null && r.width > 2 && r.height > 2; };
                const shown = (e) => { const out = []; const walk = (n) => { for (const c of n.childNodes) { if (c.nodeType === 3) { if (c.textContent.trim() && seen(c.parentElement) && !c.parentElement.closest('.-screenReader')) out.push(c.textContent.trim()); } else if (c.nodeType === 1 && !['SCRIPT', 'STYLE'].includes(c.tagName)) walk(c); } }; walk(e); return out.join(' ').replace(/\s+/g, ' '); };
                return {open: true, heading: [...d.querySelectorAll('h1,h2')].map(t), langs: [...d.querySelectorAll('.pkpFormLocales__locale')].map((e) => `${e.tagName}:${t(e)}`),
                    fields: [...d.querySelectorAll('.pkpFormField')].filter(seen).map((f) => ({label: t(f.querySelector('.pkpFormFieldLabel, legend')), labelShown: f.querySelector('.pkpFormFieldLabel, legend') ? shown(f.querySelector('.pkpFormFieldLabel, legend')) : null, hint: t(f.querySelector('.pkpFormField__description')), star: !!f.querySelector('.pkpFormFieldLabel__required'), progress: t(f.querySelector('.multilingualProgress .-screenReader')), widths: [...f.querySelectorAll('input[type=text], iframe')].map((i) => `${Math.round(i.getBoundingClientRect().width)}x${Math.round(i.getBoundingClientRect().height)}`), values: [...f.querySelectorAll('input[type=text]')].map((i) => i.value), ticks: [...f.querySelectorAll('input[type=radio],input[type=checkbox]')].map((i) => `${t(i.closest('label'))}=${i.checked}`), tools: [...f.querySelectorAll('.tox-toolbar__primary button')].map((b) => b.getAttribute('aria-label') || b.getAttribute('title')), error: [...f.querySelectorAll('.pkpFieldError')].map(t)})),
                    errors: t(d.querySelector('.pkpFormErrors')), errorsShown: d.querySelector('.pkpFormErrors') ? shown(d.querySelector('.pkpFormErrors')) : null, goTo: [...d.querySelectorAll('.pkpFormErrors li button')].map((b) => { const r = b.closest('ul').getBoundingClientRect(); return `${t(b)} [list ${Math.round(r.width)}x${Math.round(r.height)}]`; }),
                    save: [...d.querySelectorAll('.pkpFormPage__footer button, .pkpFormPage__buttons button')].filter((b) => t(b) === 'Save' || t(b) === 'Sauvegarder' || t(b) === 'Enregistrer').map((b) => `${t(b)}${b.disabled ? ':disabled' : ''}`)};
            });
        },
        brief: (f) => (f.open ? {errors: f.errorsShown, goTo: f.goTo, save: f.save, fieldErrors: f.fields.filter((x) => x.error.length).map((x) => `${x.label}: ${x.error.join(' | ')}`)} : f),
        async toasts() { return page.locator('.app__notifications .pkpNotification').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return `${e.innerText.replace(/\s+/g, ' ').trim()} @right=${Math.round(window.innerWidth - r.right)} top=${Math.round(r.top)}`; })).catch(() => null); },
        /** "Save": the request, the answer, the notice, and the panel left open or gone. */
        async save({name = /^(Save|Sauvegarder|Enregistrer)$/} = {}) {
            const btn = dlg().getByRole('button', {name}).last(); if (await btn.isDisabled()) return {grayed: true};
            const t0 = Date.now(); const w = page.waitForResponse((r) => /\/api\/v1\/announcements(\/\d+)?(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: 20_000}).catch(() => null);
            await btn.click(); const r = await w; await sleep(500); const toasts = await K.toasts(); if (r && r.status() < 400) await page.locator('[role="dialog"]:visible').first().waitFor({state: 'hidden', timeout: 6000}).catch(() => {}); await idle(page).catch(() => {}); await sleep(700);
            const b = r ? await r.json().catch(() => ({})) : {}; const f = await K.form();
            return {http: r ? r.status() : null, id: b.id ?? null, expiry: b.dateExpire, closed: !f.open, toasts, ...(f.open ? {left: K.brief(f)} : {}), titles: await K.titles(), bad: K.badSince(t0)};
        },
        async leave(how) { const t0 = Date.now(); if (how === 'Close') await dlg().getByRole('button', {name: /^(Close|Fermer)$/}).first().click(); else if (how === 'Escape') { await K.box('title').focus(); await page.keyboard.press('Escape'); } else if (how === 'outside') await page.mouse.click(40, 500); await sleep(900); const o = {gone: !(await open()), asked: K.dialogsSince(t0)}; if (!o.gone) { o.left = flat(await dlg().innerText(), 200); await dlg().getByRole('button', {name: /^(Close|Fermer)$/}).first().click().catch(() => {}); await sleep(900); } o.titles = await K.titles(); return o; },
        async del(title, answer = 'Yes') { const t0 = Date.now(); await K.row(title).getByRole('button', {name: 'Delete', exact: true}).click(); await dlg().waitFor({timeout: T}); await sleep(400); const text = flat(await dlg().innerText(), 300); const buttons = await dlg().getByRole('button').allInnerTexts(); if (answer === 'Escape') await page.keyboard.press('Escape'); else await dlg().getByRole('button', {name: answer, exact: true}).click(); await sleep(900); await idle(page).catch(() => {}); const left = await open(); return {text, buttons, left, titles: await K.titles(), bad: K.badSince(t0)}; },
        /** A reader's page: where it lands, the summaries or the text, pictures and dates. */
        async pub(ctx, p = '', l = '') {
            const code = await K.go(ctx, p, l);
            return {code, url: rel(page.url()), title: await page.title(), ...(await page.evaluate(() => { const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const m = document.querySelector('.pkp_structure_main') || document.body; const r = (u) => (u || '').replace(/^https?:\/\/[^/]+/, ''); return {h1: [...document.querySelectorAll('h1')].map(t), sums: [...document.querySelectorAll('.obj_announcement_summary, .cmp_announcements article')].map((e) => t(e).slice(0, 200)), full: t(document.querySelector('.obj_announcement_full')), html: (document.querySelector('.obj_announcement_full .description') || {innerHTML: ''}).innerHTML.trim().slice(0, 900) || null, pics: [...m.querySelectorAll('img')].map((i) => `${r(i.src)} alt="${i.alt}" drawn=${i.naturalWidth}`)}; }).catch((e) => ({error: flat(e.message, 200)})))};
        },
        /** The three reader's pages in short: the titles listed, and where the announcement's own address lands. */
        async pub3(ctx, id, l = '') { const a = await K.pub(ctx, '/announcement', l); const h = await K.pub(ctx, '', l); const o = {list: a.sums, listPics: a.pics, home: h.sums, homePics: h.pics}; if (id) { const v = await K.pub(ctx, `/announcement/view/${id}`, l); o.view = {url: v.url, h1: v.h1, title: v.title, full: v.full, pics: v.pics}; } return o; },
        async fetch(address) { const r = await page.request.get(app.url(address), {failOnStatusCode: false}); const b = await r.body(); return `${r.status()} ${r.headers()['content-type']} ${b.length}`; },
    };
    return K;
}

forEachApp(async (app) => {
    const isOjs = app.name === 'ojs', isOps = app.name === 'ops';
    const X = extraFiles(app);
    const log = (...a) => console.log(`[k2 ${RUN} ${app.name}]`, new Date().toISOString().slice(11, 19), ...a);
    const fact = (k, v) => { record('k2-facts', {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 200)); };
    const people = (t, more = []) => [{username: `${t}m`, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'}, ...more];
    const mk = (t, k, {context, ...more}) => app.api.createContext({tag: `${t}${k}`, context: {name: `U12 K2 ${k} ${t}`, acronym: 'U12', country: 'CA', ...context}, enableAnnouncements: true, numAnnouncementsHomepage: 2, ...more});
    const folder = (id) => path.join(app.root, 'public', PUBDIR[app.name], String(id), 'announcements');
    const files = (id) => { try { return fs.readdirSync(folder(id)).sort().map((f) => `${f} ${fs.statSync(path.join(folder(id), f)).size}`); } catch { return []; } };
    /** One part; an error keeps the facts gathered so far. */
    const part = async (name, fn, {own = null, wait = null} = {}) => {
        if (!PARTS.includes(name)) return;
        const o = {}; let site = null, b = null;
        try { const S = own ? await own() : {}; if (own) site = await ownServer(app); if (wait) await wait(); const at = site ? site.app : app; b = await launch(at); b.page.setDefaultTimeout(15_000); b.page.setDefaultNavigationTimeout(90_000); await fn({o, at, page: b.page, browser: b.browser, K: kit(at, b.page), S}); }
        catch (e) { o.ERROR = flat(e.stack, 900); log('ERROR', name, o.ERROR); if (b) await shot(b.page, `k2-error-${name}`).catch(() => {}); }
        finally { fact(name, o); if (b) await b.close().catch(() => {}); if (site) await site.close(); }
    };

    // ================================================= the panel, its refusals, its formatted text
    await part('form', async ({o, page, K}) => {
        const t = tag('u12k2f'); const c = await mk(t, 'f', {users: people(t), announcementTypes: [{name: 'Call'}, {name: 'Event'}], announcements: [{title: 'Third item', descriptionShort: '<p>Third short.</p>'}]}); const P = c.path;
        await K.as(`${t}m`); await K.list(P); await K.add(); o.empty = await K.form(); await K.snap('form-add');
        for (const [d, l] of [['"Title"', K.box('title')], ['"Expiry Date"', K.box('dateExpire')], ['"Send Email" box', K.dlg().locator('input[name="sendEmail"]')], ['"Announcement Type" radios', K.dlg().locator('input[name="typeId"]')], ['"Save"', K.dlg().getByRole('button', {name: 'Save', exact: true})], ['close control', K.dlg().getByRole('button', {name: 'Close'})]]) await loc(page, `Add Announcement: ${d}`, l);
        o.emptySave = await K.save(); await K.snap('form-empty-save', {}, {viewport: true});
        // "Jump to next error" by the mouse, Enter and the space bar, in a window too low to show the flagged box and "Save" at once
        await page.setViewportSize({width: 1280, height: 480}); o.jump = {};
        for (const how of ['click', 'Enter', 'Space']) { const j = K.dlg().getByRole('button', {name: 'Jump to next error', exact: true}); await j.scrollIntoViewIfNeeded(); await sleep(300); const see = () => K.box('title').evaluate((e) => { const r = e.getBoundingClientRect(); return {top: Math.round(r.top), inView: r.top >= 0 && r.bottom <= window.innerHeight, focus: document.activeElement === e, active: `${document.activeElement.tagName}.${flatten(document.activeElement)}`}; function flatten(x) { return (x.name || x.className || '').toString().slice(0, 40); } }); const before = await see(); if (how === 'click') await j.click(); else { await j.focus(); await page.keyboard.press(how); } await sleep(1200); o.jump[how] = {before, after: await see()}; }
        await K.snap('form-jumped', {}, {viewport: true}); await page.setViewportSize({width: 1280, height: 900});
        // two faults: gray until every flagged box has changed, whatever it now holds
        await K.box('title').fill('x'); await sleep(200); o.oneChanged = K.brief(await K.form()); await K.box('title').fill(''); await sleep(200); o.changedToEmpty = K.brief(await K.form());
        await K.box('dateExpire').fill('17/09/2026'); o.twoFaults = await K.save(); await K.snap('form-two-faults', {}, {viewport: true});
        await K.box('title').fill('Dated'); await sleep(200); o.oneOfTwo = K.brief(await K.form()); await K.box('dateExpire').fill('2026-9-7'); await sleep(200); o.bothChanged = K.brief(await K.form()); o.shapes = {'2026-9-7': await K.save()};
        for (const s of ['2026-13-01', '2026-02-30', 'tomorrow', '20260917', '2026/09/17', '26-09-17']) { await K.box('dateExpire').fill(s); await sleep(200); const r = await K.save(); o.shapes[s] = {http: r.http, left: r.left && r.left.fieldErrors}; if (r.closed) break; }
        await K.leave('Close'); o.nothingStored = await K.list(P);
        // Enter in "Title"
        await K.add(); await K.box('title').fill('Entered'); await K.box('title').press('Enter'); await sleep(1500); await idle(page).catch(() => {}); o.enter = {open: await K.open(), titles: await K.titles()}; if (o.enter.open) await K.leave('Close');
        // "Save" pressed twice in a row
        await K.add(); await K.box('title').fill('Pressed twice'); await K.dlg().getByRole('button', {name: 'Save', exact: true}).dblclick().catch(() => {}); await sleep(2500); await idle(page).catch(() => {}); o.twice = {open: await K.open(), titles: await K.titles()}; if (o.twice.open) await K.leave('Close'); o.twiceReloaded = await K.list(P);
        // a long title, and every control of the formatted text
        await K.add(); await K.box('title').fill(`${'Long '.repeat(60)}end`); const long = await K.save(); o.long = {http: long.http, closed: long.closed, left: long.left}; if (!long.closed) await K.leave('Close');
        await K.add(); await K.box('title').fill('Formatted');
        for (const n of ['descriptionShort', 'description']) {
            const bar = K.dlg().locator('.pkpFormField').filter({has: page.locator(`[id="announcement-${n}-control-en"]`)});
            await K.type(n, 'Plain '); await bar.getByRole('button', {name: 'Bold', exact: true}).click(); await page.keyboard.type('bold'); await bar.getByRole('button', {name: 'Bold', exact: true}).click(); o[`${n}Bold`] = await K.rich(n);
            await bar.getByRole('button', {name: 'Source code', exact: true}).click(); const src = page.locator('.tox-dialog textarea'); await src.waitFor({timeout: T}); o[`${n}Source`] = {window: flat(await page.locator('.tox-dialog').innerText()), text: await src.inputValue()};
            await src.fill('<p><strong>bold</strong> <em>italic</em> x<sup>2</sup> H<sub>2</sub>O <a href="https://example.org/">link</a></p><blockquote><p>quoted</p></blockquote><ul><li>dot</li></ul><ol><li>one</li></ol>'); await page.locator('.tox-dialog').getByRole('button', {name: 'Save', exact: true}).click(); await sleep(500); o[`${n}After`] = await K.rich(n);
        }
        await K.snap('form-formatted'); o.formatted = await K.save(); await K.edit('Formatted'); o.formattedBack = {short: await K.rich('descriptionShort'), full: await K.rich('description')}; await K.leave('Close');
        // one form language: "Title" emptied on an edit
        await K.edit('Third item'); await K.box('title').fill(''); o.editEmptied = await K.save(); await K.snap('form-edit-emptied'); await K.leave('Close'); o.editEmptiedRow = await K.rows(); await K.snap('form-edit-emptied-row');
        await K.panel().locator('.listPanel__item').last().getByRole('button', {name: 'Edit', exact: true}).click(); await K.ready(); o.editEmptiedAgain = (await K.form()).fields.slice(0, 1); await K.leave('Close');
        await K.as(null); const v = await K.pub(P, `/announcement/view/${o.formatted.id}`); o.formattedPage = {full: v.full, html: v.html, h1: v.h1}; await K.snap('form-formatted-page'); await K.pub(P, '/announcement'); o.formattedList = await page.locator('.obj_announcement_summary').filter({hasText: 'Formatted'}).first().innerHTML().catch(() => null);
    });

    // ================================================= typing after a toolbar button at a person's speed, and the "Blockquote" button on the reader's pages
    await part('caret', async ({o, page, K}) => {
        const t = tag('u12k2c'); const c = await mk(t, 'c', {users: people(t)}); const P = c.path; await K.as(`${t}m`); await K.list(P); await K.add(); await K.box('title').fill('Quoted'); const bar = K.dlg().locator('.pkpFormField').filter({has: page.locator('[id="announcement-descriptionShort-control-en"]')}); const body = page.frameLocator('[id="announcement-descriptionShort-control-en_ifr"]').locator('body');
        const press = (b, n) => b.getByRole('button', {name: n, exact: true}).click();
        for (const button of ['Bold', null, 'Italic', 'Superscript']) { await K.type('descriptionShort', ''); await page.keyboard.type('Plain ', {delay: 120}); if (button) { await press(bar, button); await sleep(400); } await page.keyboard.type('more words', {delay: 120}); await sleep(400); o[button || 'no button'] = await K.rich('descriptionShort'); if (button === 'Bold') await K.snap('caret-bold', {}, {viewport: true}); }
        await K.type('descriptionShort', ''); await press(bar, 'Bold'); await sleep(400); await page.keyboard.type('more words', {delay: 120}); await sleep(400); o.emptyBox = await K.rich('descriptionShort');
        await K.type('descriptionShort', ''); await page.keyboard.type('Plain ', {delay: 120}); await page.keyboard.press('Control+B'); await sleep(400); await page.keyboard.type('more words', {delay: 120}); await sleep(400); o.controlB = await K.rich('descriptionShort');
        await K.type('descriptionShort', ''); await page.keyboard.type('Plain words', {delay: 120}); for (let i = 0; i < 5; i++) await page.keyboard.press('Shift+ArrowLeft'); await press(bar, 'Bold'); await page.keyboard.press('ArrowRight'); await page.keyboard.type(' after', {delay: 120}); await sleep(400); o.selectedFirst = await K.rich('descriptionShort');
        await K.type('descriptionShort', ''); await press(bar, 'Bullet list'); await sleep(300); await page.keyboard.type('one dot', {delay: 120}); await sleep(300); o.bulletFirst = await K.rich('descriptionShort');
        await K.type('descriptionShort', ''); await page.keyboard.type('A quoted line.', {delay: 60}); await sleep(300); await bar.getByRole('button', {name: 'Blockquote', exact: true}).click(); await sleep(400); o.quoteInBox = await K.rich('descriptionShort'); o.quoteIndent = await body.locator('blockquote').evaluate((e) => { const s = e.ownerDocument.defaultView.getComputedStyle(e); return `${s.marginLeft} ${s.paddingLeft} ${s.borderLeft}`; }).catch(() => null); await K.snap('caret-quote-panel'); const s = await K.save(); await K.edit('Quoted'); o.quoteStored = await K.rich('descriptionShort'); await K.leave('Close'); await K.as(null); o.quotePage = (await K.pub(P, `/announcement/view/${s.id}`)).html; await K.snap('caret-quote-page');
        // the same box elsewhere: the settings tab's "Introduction"
        await K.as(`${t}m`); await K.go(P, '/management/settings/website'); await page.locator('#setup-button').click(); await idle(page).catch(() => {}); await page.locator('#setup').getByRole('tab', {name: 'Announcements', exact: true}).click(); await sleep(1500); const f = page.locator('.pkpFormField--richTextarea').filter({has: page.locator('[id*="announcementsIntroduction-control"]')}).first(); await f.locator('iframe').contentFrame().locator('body').click(); await page.keyboard.type('Plain ', {delay: 120}); await press(f, 'Bold'); await sleep(400); await page.keyboard.type('more words', {delay: 120}); await sleep(400); o.introduction = await f.locator('iframe').contentFrame().locator('body').innerHTML();
    });

    // ================================================= Rule 5: adding, and leaving the panel
    await part('add', async ({o, page, K}) => {
        const t = tag('u12k2a'); const c = await mk(t, 'a', {users: people(t), announcementTypes: [{name: 'Call'}], announcements: [{title: 'Older one', descriptionShort: '<p>Older short.</p>'}]}); const P = c.path; const today = day(0);
        sql(app, `update announcements set date_posted = date_posted - interval '40 days' where announcement_id = ${c.announcements[0].id}`);
        await K.as(`${t}m`); await K.list(P); let moved = 0; page.on('framenavigated', (f) => { if (f === page.mainFrame()) moved++; });
        await K.add(); await K.box('title').fill('Call for papers'); await K.type('descriptionShort', 'Deadline 1 June.'); await K.type('description', 'Send your paper.'); await K.upload(PIC('photo.png')); await K.alt().fill('A blue gradient'); await K.box('dateExpire').fill(day(60)); await K.pickType('Call'); await K.snap('add-filled');
        moved = 0; o.add = await K.save(); o.add.navigations = moved; o.rows = await K.rows(); await K.snap('add-saved');
        await K.add(); await K.box('title').fill('Short only'); await K.type('descriptionShort', 'Just the short text.'); o.addShort = await K.save(); await K.add(); await K.box('title').fill('Full only'); await K.type('description', 'Just the full text.'); o.addFull = await K.save(); o.rowsReloaded = await K.list(P); o.today = today;
        await K.as(null); o.public = await K.pub3(P, o.add.id); await K.snap('add-view'); o.shortOnly = (await K.pub(P, `/announcement/view/${o.addShort.id}`)).full; o.fullOnly = (await K.pub(P, `/announcement/view/${o.addFull.id}`)).full; await K.pub(P); await K.snap('add-home');
        // left without "Save"
        await K.as(`${t}m`); await K.list(P); o.leave = {};
        for (const how of ['Close', 'Escape', 'outside']) { await K.add(); await K.box('title').fill(`Dropped ${how}`); await K.type('descriptionShort', 'Dropped text.'); await K.box('dateExpire').fill('2030-01-01'); await K.pickType('Call'); if (how === 'Close') await K.upload(PIC('photo.png')); const r = await K.leave(how); await K.add(); const f = await K.form(); o.leave[how] = {...r, again: {values: f.fields.flatMap((x) => x.values), ticks: f.fields.flatMap((x) => x.ticks), short: await K.rich('descriptionShort'), image: (await K.image()).preview}}; await K.leave('Close'); }
        await K.add(); await K.box('title').fill('Dropped by address'); let t0 = Date.now(); await K.go(P, '/management/settings/website'); o.leaveAddress = {asked: K.dialogsSince(t0), url: rel(page.url())}; o.leaveAddress.rows = await K.list(P);
        await K.add(); await K.box('title').fill('Dropped by reload'); t0 = Date.now(); await page.reload(); await idle(page).catch(() => {}); o.leaveReload = {asked: K.dialogsSince(t0), open: await K.open(), titles: await K.titles()};
        // Escape with the caret in a formatted-text box
        await K.add(); await K.type('descriptionShort', 'Caret here.'); t0 = Date.now(); await page.keyboard.press('Escape'); await sleep(900); o.escapeInText = {open: await K.open(), asked: K.dialogsSince(t0)}; if (await K.open()) await K.leave('Close');
    });

    // ================================================= Rule 6, A11, A6
    await part('edit', async ({o, page, K}) => {
        const t = tag('u12k2e'); const c = await mk(t, 'e', {users: people(t), announcementTypes: [{name: 'Call'}, {name: 'Event'}], announcements: [{title: 'Oldest', descriptionShort: '<p>Oldest short.</p>', description: '<p>Oldest full.</p>'}, {title: 'Middle', descriptionShort: '<p>Middle short.</p>', dateExpire: day(40), type: 'Event'}, {title: 'Newest'}]}); const P = c.path; const id = Object.fromEntries(c.announcements.map((a) => [a.title, a.id]));
        for (const [n, d] of [['Oldest', 30], ['Middle', 20], ['Newest', 10]]) sql(app, `update announcements set date_posted = date_posted - interval '${d} days' where announcement_id = ${id[n]}`);
        await K.as(null); o.before = await K.pub3(P, id.Oldest); await K.as(`${t}m`); o.rows = await K.list(P); await K.edit('Middle'); await K.upload(PIC('photo.png')); await K.alt().fill('Saved alt'); await K.save();
        await K.edit('Middle'); const f = await K.form(); o.filled = {heading: f.heading, values: f.fields.map((x) => [x.label, x.values, x.ticks]), short: await K.rich('descriptionShort'), full: await K.rich('description'), image: await K.image()}; await K.snap('edit-filled'); await K.leave('Close');
        await K.edit('Oldest'); await K.box('title').fill('Oldest renamed'); o.save = await K.save(); o.rowsReloaded = await K.list(P); await K.as(null); o.after = await K.pub3(P, id.Oldest);
        // A11: each box of the panel changed, the panel left, the row and the panel read again
        await K.as(`${t}m`); o.a11 = {};
        for (const how of ['Close', 'Escape', 'outside']) { await K.list(P); await K.edit('Middle'); await K.box('title').fill(`Middle ${how}`); o.a11[how] = await K.leave(how); await K.edit(`Middle ${how}`).catch(() => {}); o.a11[how].again = (await K.open()) ? (await K.form()).fields[0].values : null; if (await K.open()) await K.leave('Close'); o.a11[how].reloaded = await K.list(P); }
        await K.edit('Middle'); await K.type('descriptionShort', 'Unsaved short.'); await K.type('description', 'Unsaved full.'); await K.box('dateExpire').fill('2031-01-01'); await K.pickType('Call'); await K.alt().fill('Unsaved alt'); await K.dlg().locator('input[name="sendEmail"]').check(); o.others = {left: await K.leave('Close')};
        await K.edit('Middle'); const g = await K.form(); o.others.again = {values: g.fields.map((x) => [x.label, x.values, x.ticks]), short: await K.rich('descriptionShort'), full: await K.rich('description'), image: (await K.image()).alt}; await K.snap('edit-others-again');
        await K.box('dateExpire').fill(day(50)); o.others.save = await K.save(); await K.list(P); await K.edit('Middle'); o.others.stored = {title: (await K.form()).fields[0].values, short: await K.rich('descriptionShort'), full: await K.rich('description')}; await K.leave('Close');
        await K.edit('Middle'); await K.box('title').fill('Middle Draft'); await K.leave('Close'); await K.edit('Middle Draft'); await K.box('dateExpire').fill(day(51)); o.a11Save = await K.save(); o.a11Reloaded = await K.list(P); await K.as(null); o.a11Public = await K.pub3(P, id.Middle); await K.snap('edit-a11-public');
        // A6: the type of an announcement that has one, and of one that has none
        await K.as(`${t}m`); await K.list(P); await K.edit('Middle Draft'); o.a6 = {before: await K.types()}; const chosen = K.dlg().locator('input[name="typeId"]:checked'); await chosen.click(); o.a6.pressedAgain = await K.types(); await chosen.focus(); await page.keyboard.press('Space'); o.a6.space = await K.types(); await page.keyboard.press('Backspace'); o.a6.backspace = await K.types(); o.a6.field = flat(await K.dlg().locator('.pkpFormField').filter({has: page.locator('input[name="typeId"]')}).innerText()); await K.pickType('Call'); o.a6.other = await K.types(); o.a6.save = (await K.save()).http; await K.list(P); await K.edit('Middle Draft'); o.a6.stored = await K.types(); await K.snap('edit-a6'); await K.leave('Close');
        await K.edit('Newest'); o.a6.untyped = await K.types(); await K.box('title').fill('Newest again'); await K.save(); await K.list(P); await K.edit('Newest again'); o.a6.untypedAfterSave = await K.types(); await K.leave('Close');
        // leaving an edit by address asks nothing
        await K.edit('Newest again'); await K.box('title').fill('Newest left'); const t0 = Date.now(); await K.go(P, '/management/settings/website'); o.leaveAddress = {asked: K.dialogsSince(t0), rows: await K.list(P)};
    });

    // ================================================= Fields "Image", Rule 15, A2, A12, A21
    await part('image', async ({o, page, K}) => {
        const t = tag('u12k2i'); const c = await mk(t, 'i', {users: people(t, [{username: `${t}n`, roles: ['manager']}])}); const P = c.path, C = c.contextId; await K.as(`${t}m`); await K.list(P);
        // every file on "Add Announcement"
        o.add = {};
        const good = {png: PIC('photo.png'), PNG: PIC('PHOTO.PNG'), gif: PIC('photo.gif'), jpeg: PIC('photo.jpeg'), JPG: PIC('IMG_0001.JPG'), webp: PIC('photo.webp'), ico: X.ico};
        const refused = {bmp: PIC('photo.bmp'), svg: PIC('photo.svg'), tif: PIC('photo.tif'), renamed: PIC('renamed.jpg'), notapicture: PIC('notapicture.png'), avif: X.avif, heic: X.heic};
        for (const [k, f] of Object.entries({...good, ...refused})) { await K.add(); await K.box('title').fill(`Added ${k}`); const u = await K.upload(f); const uploadForm = K.brief(await K.form()); let s = null; if (!uploadForm.save.some((x) => /disabled/.test(x))) s = await K.save(); if (k === 'notapicture') await K.snap('image-add-refused'); o.add[k] = {upload: u, uploadForm, save: s && {http: s.http, id: s.id, closed: s.closed, toasts: s.toasts, left: s.left, image: s.closed ? null : (await K.image()).field, bad: s.bad}}; if (await K.open()) await K.leave('Close'); }
        o.addRows = await K.list(P); o.addFiles = files(C);
        // refused in the box: the wrong kind, too big, a name with no ending; cleared again
        o.box = {};
        for (const [k, f] of [['txt', X.txt], ['pdf', X.pdf], ['none', X.none], ['big', X.big]]) { await K.add(); await K.box('title').fill(`Boxed ${k}`); const u = await K.upload(f); const at = K.brief(await K.form()); if (k === 'big' || k === 'txt') await K.snap(`image-box-${k}`); await sleep(3500); const r = {upload: u, form: at, bad: u.bad}; const rm = K.dlg().locator('a.dz-remove').first(); if (await rm.count()) { await rm.click(); await sleep(600); r.cleared = {image: await K.image(), form: K.brief(await K.form())}; } o.box[k] = r; await K.leave('Close'); }
        // an unsaved picture removed on "Add"
        await K.add(); await K.box('title').fill('Unsaved picture'); await K.upload(PIC('photo.png')); await K.press('Remove'); o.addRemoved = await K.image(); await K.leave('Close');
        // the edit: "Remove", "Restore Original", the alternate text
        await K.add(); await K.box('title').fill('Pictured'); await K.type('descriptionShort', 'Kept text.'); await K.upload(PIC('photo.png')); await K.alt().fill('First alt'); const a = await K.save(); const id = a.id; o.id = id; const where = async () => { const l = await K.pub3(P, id); const pic = (l.view.pics.find((x) => x.includes('/announcements/')) || '').split(' ')[0]; return {pic, view: l.view, list: l.list.filter((s) => /Pictured/.test(s)), listPics: l.listPics.filter((x) => x.includes(`/${id}.`)), homePics: l.homePics.filter((x) => x.includes(`/${id}.`))}; };
        const o1 = await where(); o.saved = o1; o.savedFetch = await K.fetch(o1.pic); await K.snap('image-page');
        await K.list(P); await K.edit('Pictured'); o.panel = await K.image(); await K.snap('image-panel'); await K.alt().fill('Changed alt'); await K.press('Remove'); o.removed = await K.image(); await K.snap('image-removed'); await K.press('Restore Original'); o.restored = await K.image(); await K.alt().fill('Second alt'); o.altSave = (await K.save()).http; o.altAfter = (await where()).view.pics;
        // a new picture chosen over the saved one, unsaved: what the box shows and what each control does
        await K.list(P); await K.edit('Pictured'); await K.press('Remove'); await K.upload(PIC('photo.gif')); o.over = await K.image(); await K.snap('image-over'); await K.dlg().locator('.pkpFormField--upload__previewActions').getByRole('button', {name: 'Restore Original', exact: true}).click(); await sleep(500); o.overRestored = await K.image(); await K.leave('Close');
        // A21: a refused picture on an edit, with the text changed as well; then the same manager, then another
        o.a21 = {};
        for (const [k, f] of Object.entries({bmp: PIC('photo.bmp'), svg: PIC('photo.svg'), renamed: PIC('renamed.jpg'), notapicture: PIC('notapicture.png')})) { await K.list(P); await K.edit('Pictured'); await K.type('descriptionShort', `Changed with ${k}.`); await K.press('Remove'); await K.upload(f); const s = await K.save(); if (k === 'notapicture') await K.snap('image-edit-refused'); const r = {http: s.http, toasts: s.toasts, left: s.left, image: await K.image()}; if (k === 'bmp') { await K.dlg().locator('.pkpFormField--upload__previewActions').getByRole('button', {name: 'Restore Original', exact: true}).click(); await sleep(500); r.restoredAfter = {image: await K.image(), form: K.brief(await K.form())}; } await K.leave('Close'); r.files = files(C).filter((x) => x.startsWith(`${id}.`)); const w = await where(); r.pages = {pics: w.view.pics, full: w.view.full, list: w.list, listPics: w.listPics}; r.fetch = await K.fetch(o1.pic); o.a21[k] = r; }
        await K.list(P); await K.edit('Pictured'); o.a21.panelAfter = await K.image(); await K.box('title').fill('Pictured again'); o.a21.nextSave = await K.save(); await K.as(`${t}n`); await K.list(P); await K.edit('Pictured again'); await K.box('title').fill('Pictured'); o.a21.otherManager = await K.save(); o.a21.pages = (await where()).view;
        // A2: the pictures an edit once lost the announcement over
        o.a2 = {}; for (const [k, f] of [['jpeg', PIC('photo.jpeg')], ['PNG', PIC('PHOTO.PNG')]]) { await K.list(P); await K.edit(`Added ${k === 'jpeg' ? 'gif' : 'webp'}`); await K.press('Remove'); await K.upload(f); const s = await K.save(); o.a2[k] = {http: s.http, closed: s.closed, titles: s.titles, reloaded: await K.list(P), files: files(C)}; }
        // same kind over the file, another kind beside it, "Remove" and "Save"
        const step = async (name, f) => { await K.list(P); await K.edit('Pictured'); if ((await K.image()).preview) await K.press('Remove'); if (f) await K.upload(f); const s = await K.save(); const w = await where(); o[name] = {http: s.http, files: files(C).filter((x) => x.startsWith(`${id}.`)), page: w.view.pics, list: w.listPics, home: w.homePics, oldAddress: await K.fetch(o1.pic)}; };
        await step('sameKind', X.pngTwo); await step('otherKind', PIC('photo.gif')); await step('thirdKind', PIC('photo.webp')); await step('backToPng', PIC('photo.png')); await step('removedSaved', null);
        // A12: deleted with a picture; its address and the file afterwards; the error log for one with and one without a picture
        await K.list(P); await K.edit('Pictured'); await K.upload(PIC('photo.png')); await K.save(); const o2 = await where(); await K.list(P); const slog = serverLog(app); const said = (m) => slog.since(m, {only: `/${P}/`}).filter((x) => !/redirectContextId/.test(x)).map((x) => flat(x, 300));
        let m = slog.mark(); o.del = await K.del('Pictured'); await sleep(500); o.del.log = said(m); o.del.files = files(C).filter((x) => x.startsWith(`${id}.`)); o.del.address = await K.fetch(o2.pic); o.del.view = (await K.pub(P, `/announcement/view/${id}`)).url;
        await K.list(P); await K.add(); await K.box('title').fill('No picture'); m = slog.mark(); const np = await K.save(); o.plainAddLog = said(m); m = slog.mark(); o.delPlain = await K.del('No picture'); await sleep(500); o.delPlain.log = said(m); o.delPlain.id = np.id;
    });

    // ================================================= Rule 7
    await part('delete', async ({o, page, K}) => {
        const t = tag('u12k2d'); const c = await mk(t, 'd', {users: people(t), announcements: [{title: 'Going', descriptionShort: '<p>Going short.</p>'}, {title: 'Staying'}]}); const P = c.path; const id = c.announcements[0].id; await K.as(`${t}m`); await K.list(P);
        await K.row('Going').getByRole('button', {name: 'Delete', exact: true}).click(); await K.dlg().waitFor({timeout: T}); await sleep(400); await K.snap('delete-dialog'); await K.dlg().getByRole('button', {name: 'No', exact: true}).click(); await sleep(900); o.no = {open: await K.open(), titles: await K.titles()}; o.escape = await K.del('Going', 'Escape'); if (await K.open()) await K.press('No');
        o.beforeReload = await K.list(P); await K.as(null); o.stillThere = (await K.pub(P, `/announcement/view/${id}`)).h1; await K.as(`${t}m`); await K.list(P); o.yes = await K.del('Going'); await K.snap('delete-done'); o.reloaded = await K.list(P); await K.as(null); o.after = await K.pub3(P, id); await K.snap('delete-address');
        await K.as(`${t}m`); await K.list(P); o.last = await K.del('Staying'); o.lastText = flat(await K.panel().innerText(), 200); await K.snap('delete-last');
    });

    // ================================================= Rule 8, the feed too on a journal
    await part('expiry', async ({o, page, K}) => {
        const t = tag('u12k2x'); const c = await mk(t, 'x', {users: people(t), numAnnouncementsHomepage: 9, announcements: [{title: 'Undated'}], ...(isOjs ? {plugins: {announcementfeedplugin: {enabled: true}}} : {})}); const P = c.path; await K.as(`${t}m`); await K.list(P); o.now = new Date().toISOString(); const ids = {};
        for (const [k, d] of [['Past', -3], ['Yesterday', -1], ['Today', 0], ['Tomorrow', 1], ['Far', 400]]) { await K.add(); await K.box('title').fill(`Ends ${k}`); await K.type('descriptionShort', `Short ${k}.`); await K.box('dateExpire').fill(day(d)); const s = await K.save(); ids[k] = s.id; o[`add${k}`] = {typed: day(d), http: s.http, first: s.titles[0]}; }
        const feed = async () => { if (!isOjs) return null; const r = await page.request.get(K.cu(P, '/gateway/plugin/AnnouncementFeedGatewayPlugin/rss2'), {failOnStatusCode: false}); return `${r.status()} ${[...(await r.text()).matchAll(/<item>[\s\S]*?<title>([^<]*)/g)].map((x) => x[1]).join(', ')}`; };
        const all = async () => { const r = {list: (await K.pub(P, '/announcement')).sums.map((s) => s.slice(0, 40)), home: (await K.pub(P)).sums.map((s) => s.slice(0, 40)), feed: await feed()}; for (const k of Object.keys(ids)) r[k] = (await K.pub(P, `/announcement/view/${ids[k]}`)).url; return r; };
        o.manager = await K.list(P); await K.snap('expiry-list'); await K.as(null); o.public = await all(); await K.pub(P, '/announcement'); await K.snap('expiry-public');
        await K.as(`${t}m`); await K.list(P); await K.edit('Ends Past'); o.pastBox = await K.box('dateExpire').inputValue(); await K.box('dateExpire').fill(''); o.cleared = await K.save(); await K.edit('Ends Tomorrow'); await K.box('dateExpire').fill(day(-2)); o.madePast = (await K.save()).http; await K.as(null); o.publicAfter = await all();
    });

    // ================================================= A3: the browser's time zone, on a journal with the default "Date (Short)"
    await part('zones', async ({o, browser, K}) => {
        const t = tag('u12k2z'); const c = await mk(t, 'z', {users: people(t), announcements: [{title: 'Dated', dateExpire: '2027-03-31'}]}); const P = c.path; await K.as(`${t}m`); const state = await K.panel().page().context().storageState(); const id = c.announcements[0].id; const stored = () => sql(app, `select date_expire from announcements where announcement_id = ${id}`);
        for (const z of ['UTC', 'Asia/Tokyo', 'America/New_York']) { const cx = await browser.newContext({baseURL: app.baseURL, viewport: {width: 1280, height: 900}, timezoneId: z, reducedMotion: 'reduce', storageState: state}); const pg = await cx.newPage(); pg.setDefaultTimeout(15_000); const Z = kit(app, pg); const r = o[z] = {zone: await pg.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone), before: stored(), saves: []}; await Z.list(P); for (let i = 0; i < (z === 'America/New_York' ? 2 : 1); i++) { await Z.edit('Dated'); const box = await Z.box('dateExpire').inputValue(); if (z === 'America/New_York' && !i) await Z.snap('zones-west'); const s = await Z.save(); r.saves.push({box, http: s.http, toasts: s.toasts, stored: stored()}); await Z.list(P); } await cx.close(); }
    });

    // ================================================= Settings "Date (Short)", A3
    await part('dates', async ({o, page, K}) => {
        const t = tag('u12k2s'); const c = await mk(t, 's', {users: people(t), numAnnouncementsHomepage: 1, announcements: [{title: 'Dated', dateExpire: '2027-03-31', descriptionShort: '<p>Short.</p>'}, {title: 'Undated'}]}); const P = c.path; const id = c.announcements[0].id; sql(app, `update announcements set date_posted = date_posted - interval '1 day' where announcement_id = ${c.announcements[1].id}`); await K.as(`${t}m`);
        const setup = async () => { await K.go(P, '/management/settings/website'); await page.locator('#setup-button').click(); await idle(page).catch(() => {}); await page.locator('#setup').getByRole('tab', {name: /Date/}).first().click(); await idle(page).catch(() => {}); await sleep(500); return page.locator('.pkpFormField, fieldset').filter({has: page.locator('input[name^="dateFormatShort"]')}).last(); };
        let g = await setup(); o.choices = await g.locator('input[type=radio]').evaluateAll((els) => els.map((e) => `${e.value}${e.checked ? ' (chosen)' : ''} ${e.labels[0] ? e.labels[0].innerText.trim() : ''}`)); await K.snap('dates-tab'); o.formats = {};
        for (const f of ['d-m-Y', 'm/d/Y', 'd.m.Y', 'custom', 'Y-m-d']) {
            g = await setup(); if (f === 'custom') { await g.locator('label').filter({hasText: 'Custom'}).first().click(); await sleep(300); await g.locator('input[type=text]').first().fill('j F Y'); } else await g.locator(`input[type=radio][value="${f}"]`).first().check({force: true}); await sleep(300);
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts\//.test(r.url()) && r.request().method() !== 'GET', {timeout: 10_000}).catch(() => null); await page.locator('form').filter({has: page.locator('input[name^="dateFormatShort"]')}).last().getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await sleep(700); const x = o.formats[f] = {saved: r ? r.status() : null};
            await K.list(P); await K.edit('Dated'); x.box = await K.box('dateExpire').inputValue(); const s = await K.save(); if (f === 'd-m-Y') await K.snap('dates-refused'); x.unchanged = {http: s.http, closed: s.closed, left: s.left && s.left.fieldErrors, toasts: s.toasts}; if (!s.closed) { await K.box('dateExpire').fill('2027-03-31'); x.retyped = (await K.save()).http; if (await K.open()) await K.leave('Close'); }
            await K.edit('Undated'); x.undatedBox = await K.box('dateExpire').inputValue(); x.undated = (await K.save()).http; if (await K.open()) await K.leave('Close'); const p = await K.pub3(P, id); x.public = {list: p.list, home: p.home, view: p.view.full}; x.stored = sql(app, `select date_expire from announcements where announcement_id = ${id}`);
        }
    });

    // ================================================= Rule 14, "Forms", A17
    await part('lang', async ({o, page, K}) => {
        const t = tag('u12k2l'); const c = await mk(t, 'l', {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en']}, users: people(t), numAnnouncementsHomepage: 9, announcements: [{title: 'English only', descriptionShort: '<p>Only in English.</p>', description: '<p>English full.</p>'}]}); const P = c.path; await K.as(`${t}m`);
        // French under "UI" alone, then ticked under "Forms" on the screen
        await K.list(P); await K.add(); let f = await K.form(); o.uiOnly = {langs: f.langs, labels: f.fields.map((x) => x.labelShown), progress: f.fields.map((x) => x.progress)}; await K.leave('Close');
        await K.go(P, '/management/settings/website'); await page.locator('#setup-button').click(); await idle(page).catch(() => {}); await page.locator('#setup').getByRole('tab', {name: 'Languages', exact: true}).click(); await idle(page).catch(() => {}); await sleep(800); await K.snap('lang-languages'); const cells = page.locator('#setup table:visible').first(); o.languages = {head: await cells.locator('th').allInnerTexts(), rows: await cells.locator('tr').evaluateAll((els) => els.map((e) => `${e.innerText.replace(/\s+/g, ' ').trim()} [${[...e.querySelectorAll('input')].map((i) => `${i.type}:${i.id.replace(/^.*-(\w+)$/, '$1')}=${i.checked}`).join(' ')}]`))};
        const row = page.locator('#setup table:visible tr').filter({hasText: 'French'}).last(); const col = (await cells.locator('th').allInnerTexts()).findIndex((x) => /Forms/.test(x)); const tick = row.locator('td').nth(col).locator('input'); const w = page.waitForResponse((r) => r.request().method() === 'POST' && /save-language-setting|language/i.test(r.url()), {timeout: 8000}).catch(() => null); await tick.click(); const r = await w; await idle(page).catch(() => {}); await sleep(800); o.tickForms = {col, http: r ? r.status() : null};
        await K.list(P); await K.add(); f = await K.form(); o.forms = {langs: f.langs, fields: f.fields.map((x) => [x.label, x.labelShown, x.progress])}; await K.snap('lang-one-shown');
        const globe = K.dlg().locator('.multilingualProgress').first(); const line = globe.locator('.-screenReader'); const bx = await line.boundingBox(); await globe.locator('button').hover(); await sleep(900); o.globe = {lineBox: bx && `${Math.round(bx.width)}x${Math.round(bx.height)}`, tooltip: await page.locator('.v-popper__popper:visible, [role="tooltip"]:visible').allInnerTexts().catch(() => [])}; await shot(page, 'k2-lang-globe', {viewport: true}).catch(() => {});
        o.pressed = await K.lang(/^French/); f = await K.form(); o.shown = {fields: f.fields.map((x) => [x.label, x.labelShown, x.progress, x.widths])}; await K.snap('lang-both-shown');
        o.emptySave = await K.save(); await K.box('title', 'fr_CA').fill('Appel à contributions'); await sleep(300); o.frenchTyped = K.brief(await K.form()); await K.box('title').fill('x'); await K.box('title').fill(''); await sleep(200); o.frenchOnly = await K.save(); await K.snap('lang-french-only'); o.half = (await K.form()).fields[0].progress;
        await K.box('title').fill('Call for papers'); await K.type('descriptionShort', 'In English.'); await K.type('descriptionShort', 'En français.', 'fr_CA'); await sleep(300); o.full = (await K.form()).fields.map((x) => [x.label, x.progress]); o.both = await K.save();
        // A17: French alone in the two texts
        await K.add(); await K.lang(/^French/); await K.box('title').fill('Fallback probe'); await K.type('descriptionShort', 'Seulement en français.', 'fr_CA'); await K.type('description', 'Texte complet en français.', 'fr_CA'); o.frenchTexts = await K.save();
        // the primary title emptied on an edit
        await K.edit('English only'); await K.lang(/^French/); await K.box('title').fill(''); o.emptied = await K.save(); await K.snap('lang-emptied'); await K.leave('Close');
        await K.edit('Call for papers'); await K.lang(/^French/); await K.box('title', 'fr_CA').fill('Titre jamais enregistré'); await K.leave('Close'); await K.edit('Call for papers'); await K.lang(/^French/); o.a11French = await K.box('title', 'fr_CA').inputValue(); await K.leave('Close');
        o.listEn = await K.list(P); o.listFr = await K.list(P, 'fr_CA'); await K.snap('lang-list-fr'); await K.edit('Appel'); f = await K.form(); o.panelFr = {heading: f.heading, langs: f.langs, fields: f.fields.map((x) => x.labelShown)}; await K.snap('lang-panel-fr'); await K.leave('Close');
        await K.as(null); const eid = c.announcements[0].id; o.public = {}; for (const l of ['en', 'fr_CA']) { o.public[l] = {both: await K.pub3(P, o.both.id, l), fallback: (await K.pub(P, `/announcement/view/${o.frenchTexts.id}`, l)).full, english: (await K.pub(P, `/announcement/view/${eid}`, l)).full}; await K.pub(P, '/announcement', l); await K.snap(`lang-public-${l}`); }
        // French unticked again
        await K.as(`${t}m`); await K.go(P, '/management/settings/website'); await page.locator('#setup-button').click(); await idle(page).catch(() => {}); await page.locator('#setup').getByRole('tab', {name: 'Languages', exact: true}).click(); await idle(page).catch(() => {}); await sleep(800); await tick.click(); await idle(page).catch(() => {}); await sleep(1000); await K.list(P); await K.add(); o.unticked = (await K.form()).langs; await K.leave('Close'); await K.edit('Call for papers'); await K.box('title').fill('Call for papers 2'); o.untickedSave = await K.save(); if (await K.open()) await K.leave('Close'); await K.as(null); o.untickedPublic = (await K.pub(P, `/announcement/view/${o.both.id}`, 'fr_CA')).h1;
    });

    // ================================================= the panel at every manager level
    await part('levels', async ({o, K}) => {
        const t = tag('u12k2v'); const roles = isOps ? ['manager'] : ['manager', 'editor', 'productionEditor']; const c = await mk(t, 'v', {users: roles.map((r) => ({username: `${t}${r.slice(0, 3).toLowerCase()}`, roles: [r]})), announcementTypes: [{name: 'Call'}], announcements: [{title: 'Given', descriptionShort: '<p>Given.</p>'}]}); const P = c.path;
        for (const who of [...roles.map((r) => [r, `${t}${r.slice(0, 3).toLowerCase()}`]), ['admin', 'admin']]) { const r = o[who[0]] = {}; await K.as(who[1]); await K.list(P); await K.add(); const f = await K.form(); r.add = {heading: f.heading, labels: f.fields.map((x) => x.label), tools: f.fields.map((x) => x.tools.length)}; await K.snap(`levels-${who[0]}`); r.emptySave = (await K.save()).left; await K.box('title').fill(`By ${who[0]}`); await K.upload(PIC('photo.png')); const s = await K.save(); r.saved = {http: s.http, first: s.titles[0]}; await K.edit(`By ${who[0]}`); r.edit = (await K.form()).fields.map((x) => x.label); r.image = (await K.image()).preview; await K.box('title').fill(`By ${who[0]} 2`); r.editSaved = (await K.save()).http; r.deleted = (await K.del(`By ${who[0]} 2`)).titles; }
    });

    // ================================================= A9 and the email of a past-dated one (the queue is the copy's own)
    await part('mail', async ({o, at, K, S}) => {
        const count = () => ({jobs: sql(at, 'select count(*) from jobs'), notifications: sql(at, `select count(*) from notifications where context_id = ${S.id}`)}); const run = () => { const j = cli(at, 'lib/pkp/tools/jobs.php', ['work', '--stop-when-empty=1']); return `${j.code} ${flat((j.stdout + j.stderr).slice(-200), 200)}`; }; o.firstRun = run(); const t0 = new Date(); const mails = async (subject) => { const r = {}; for (const u of ['m', 'r']) r[u] = await app.mail.count({to: `${S.t}${u}@mail.test`, subject, since: t0}).catch((e) => flat(e.message)); return r; };
        await K.as(`${S.t}m`); await K.list(S.path); await K.add(); await K.box('title').fill(`Quiet ${S.t}`); await K.save(); run(); o.start = count(); await K.edit(`Quiet ${S.t}`); const box = K.dlg().locator('input[name="sendEmail"]'); o.boxOnEdit = await box.isChecked(); await box.check(); await K.box('title').fill(`Told ${S.t}`); await K.snap('mail-edit-ticked'); o.edit = await K.save(); o.afterEdit = count(); o.runAfterEdit = run(); o.afterRun = count(); await sleep(1500); o.mailsAfterEdit = await mails(`Told ${S.t}`);
        await K.edit(`Told ${S.t}`); o.boxAgain = await K.dlg().locator('input[name="sendEmail"]').isChecked(); await K.leave('Close');
        await K.add(); await K.box('title').fill(`Past ${S.t}`); await K.type('descriptionShort', 'Already over.'); await K.box('dateExpire').fill(day(-3)); await K.dlg().locator('input[name="sendEmail"]').check(); o.past = await K.save(); o.afterPast = count(); o.runAfterPast = run(); await sleep(2500); o.mailsPast = await mails(`Past ${S.t}`); o.toldStill = await mails(`Told ${S.t}`); await K.as(null); o.pastPublic = (await K.pub(S.path, '/announcement')).sums;
    }, {own: async () => { const t = tag('u12k2m'); const c = await mk(t, 'm', {users: people(t, [{username: `${t}r`, roles: ['reader']}])}); return {t, path: c.path, id: c.contextId}; }});

    // ================================================= A3 on the site's own panel, and its languages
    await part('site', async ({o, at, page, browser, K}) => {
        sql(at, "delete from announcement_settings where announcement_id in (select announcement_id from announcements where assoc_id is null)"); sql(at, 'delete from announcements where assoc_id is null');
        const tab = async (Z, pg) => { await Z.go('index', '/admin/settings'); await pg.locator('#announcements-button').click(); await idle(pg).catch(() => {}); await sleep(400); }; const side = async (pg, n) => { await pg.locator('#announcements [role="tab"]').filter({hasText: new RegExp(`^\\s*${n}\\s*$`)}).first().click(); await idle(pg).catch(() => {}); await sleep(500); };
        await K.as('admin'); await tab(K, page); await side(page, 'Settings').catch(() => {}); const form = page.locator('#announcements form').filter({has: page.locator('input[name="enableAnnouncements"]')}).first(); const box = form.locator('input[name="enableAnnouncements"]'); if (!(await box.isChecked())) { await box.check(); await sleep(300); await form.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500); await idle(page).catch(() => {}); }
        await tab(K, page); await side(page, 'Announcements'); await K.add(); o.langs = (await K.form()).langs; await K.snap('site-add'); await K.box('title').fill('Site dated'); await K.box('dateExpire').fill('2027-03-31'); o.add = await K.save(); const id = o.add.id; const stored = () => sql(at, `select date_expire from announcements where announcement_id = ${id}`); o.stored = stored();
        await K.edit('Site dated'); o.utcBox = await K.box('dateExpire').inputValue(); o.utcSave = (await K.save()).http; o.utcStored = stored();
        const cx = await browser.newContext({baseURL: at.baseURL, viewport: {width: 1280, height: 900}, timezoneId: 'America/New_York', reducedMotion: 'reduce', storageState: await page.context().storageState()}); const pg = await cx.newPage(); pg.setDefaultTimeout(15_000); const Z = kit(at, pg); o.west = []; for (let i = 0; i < 2; i++) { await tab(Z, pg); await side(pg, 'Announcements'); await Z.edit('Site dated'); const b = await Z.box('dateExpire').inputValue(); const s = await Z.save(); o.west.push({box: b, http: s.http, stored: stored()}); } await cx.close();
    }, {own: async () => ({})});

    // ================================================= A12's site half: the picture of a site announcement removed, replaced, deleted
    await part('sitepic', async ({o, at, page, K}) => {
        const dir = path.join(app.root, 'public', 'site', 'announcements'); let id = 0; const left = () => { try { return fs.readdirSync(dir).filter((x) => x.startsWith(`${id}.`)).sort().map((f) => `${f} ${fs.statSync(path.join(dir, f)).size}`); } catch { return 'no folder'; } };
        const go = async () => { await K.go('index', '/admin/settings'); await page.locator('#announcements-button').click(); await idle(page).catch(() => {}); await sleep(400); }; const side = async (n) => { await page.locator('#announcements [role="tab"]').filter({hasText: new RegExp(`^\\s*${n}\\s*$`)}).first().click(); await idle(page).catch(() => {}); await sleep(500); }; const list = async () => { await go(); await side('Announcements'); };
        await K.as('admin'); await go(); await side('Settings').catch(() => {}); const form = page.locator('#announcements form').filter({has: page.locator('input[name="enableAnnouncements"]')}).first(); const box = form.locator('input[name="enableAnnouncements"]'); if (!(await box.isChecked())) { await box.check(); await sleep(300); await form.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500); await idle(page).catch(() => {}); }
        const slog = serverLog(at); const brief = (s) => ({http: s.http, closed: s.closed, toasts: s.toasts, left: s.left, bad: s.bad});
        const one = async (title, f) => { const r = {}; await list(); await K.add(); await K.box('title').fill(title); await K.upload(PIC('photo.png')); const a = await K.save(); id = a.id; r.add = {...brief(a), id, files: left()}; await list(); await K.edit(title); const pv = (await K.image()).preview; r.preview = pv; const address = pv && pv.src.replace(/^https?:\/\/[^/]+/, ''); const m = slog.mark();
            if (f !== 'keep') { await K.press('Remove'); if (f) await K.upload(f); const s = await K.save(); await K.snap(`sitepic-${title.split(' ')[1]}`); r.save = {...brief(s), files: left()}; if (await K.open()) await K.leave('Close'); await list(); await K.edit(title); r.again = {preview: (await K.image()).preview}; await K.leave('Close'); r.address = address && await page.request.get(at.url(address), {failOnStatusCode: false}).then((x) => `${x.status()} ${x.headers()['content-type']}`); }
            await list(); const d = await K.del(title); r.del = {titles: d.titles, bad: d.bad, files: left()}; r.addressAfter = address && await page.request.get(at.url(address), {failOnStatusCode: false}).then((x) => `${x.status()} ${x.headers()['content-type']}`); r.log = slog.since(m).filter((x) => /announcement/i.test(x)).map((x) => flat(x, 260)).slice(0, 6); if (Array.isArray(left())) for (const x of left()) fs.unlinkSync(path.join(dir, x.split(' ')[0])); return r; };
        const n = tag('u12k2q').slice(-5); o.removed = await one(`${n} removed`, null); o.replaced = await one(`${n} replaced`, PIC('photo.gif')); o.deleted = await one(`${n} deleted`, 'keep');
    }, {own: async () => ({})});

    // ================================================= the server's midnight, seen on the reader's pages
    await part('midnight', async ({o, page, K}) => {
        const t = tag('u12k2n'); const last = day(1); const c = await mk(t, 'n', {users: people(t), numAnnouncementsHomepage: 9, announcements: [{title: 'Until midnight', dateExpire: last}, {title: 'Undated'}]}); const P = c.path; const id = c.announcements[0].id; const at = Date.parse(`${last}T00:00:00Z`); const look = async () => ({at: new Date().toISOString(), list: (await K.pub(P, '/announcement')).sums.map((s) => s.slice(0, 30)), home: (await K.pub(P)).sums.map((s) => s.slice(0, 30)), view: (await K.pub(P, `/announcement/view/${id}`)).url}); o.before = await look(); if (at - Date.now() > 100 * 60_000) { o.skipped = 'more than 100 minutes to go'; return; } await sleep(Math.max(0, at - Date.now() - 25_000)); o.justBefore = await look(); await sleep(Math.max(0, at - Date.now() + 4000)); o.justAfter = await look(); await K.snap('midnight-after');
    });
    void note;
});
