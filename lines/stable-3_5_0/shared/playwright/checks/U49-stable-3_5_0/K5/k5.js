// U49 on stable-3_5_0, claim check chunk K5: the entry page's fields ("Issue" / "Catalog Entry" / "Preprint entry"), the cover
// image, versions and covers made by a program through the REST API (spec
// lines/stable-3_5_0/docs/specs/U49-publish-schedule-and-versions.md: Fields 74-91, Rules 11b, 11d, the Cross-feature list,
// register A12, A13, A15, A16, retired A14, A17, A21; notes i, j, r2, u, f-a12, f-a13, f-a15, f-a16).
//
// Two scratch contexts per app and run (tag u49k5<run>…): `a` English and French with categories (and two sections or series),
// `b` English alone, no category. PART= one or more of (comma separated, default all, this order; `seed` writes
// outFile('k5-seed.json'), which the others read, so a part alone needs a seed of the same PROBE_RUN; every part but `fields`
// changes its own submissions, so a second run of one needs a new seed):
//   seed      contexts, users, submissions
//   fields    every field of the entry page, on `a`, on `b`, in French; "Save" with nothing chosen
//   choices   section / series, categories: options, a change saved, a blank
//   dates     the date field: eight values saved
//   path      "URL Path": free, another item's (unpublished and published), a number, other characters, another journal's
//   unsaved   every field changed and not saved, left by the side menu, by "All Versions", by closing the workflow
//   shown     two versions: a save lands on the version shown; the same path on both; the page of a published version
//   cover     "Cover Image" on screen: stored, alternate text, refused for its name with an earlier cover, removed
//   names     thirteen file names and kinds, each saved on screen
//   langs     two languages: a cover each; one good and one refused picture in one "Save", then "Save" again
//   reader    Pages, URL Path, category, cover and date filled, published, read by a visitor
//   number    REST API: a new version without `version`, 0, -1, 1.5, "abc", 2, 7, 2 again
//   refused   REST API, A12: a text file, a text file named .png, a PNG named .jpg as the new version's cover, then again
//   accepted  REST API, A16: a PNG as the new version's cover; then a cover saved on screen, publish, "Create New Version"
//   twolang   REST API, A15: one uploaded picture under two languages: a save without and with an earlier cover, a new version
//   copy      "Create New Version" of a version with a cover; the cover removed on version 2
//   extra     "Restore Original" after a saved removal; a name with two dots; one good and one refused picture in one "Save" on a
//             published version, read by a visitor (makes its own two submissions, so it can run again on the same seed)
//   stuck     after `refused`: the entry page of the version made with a refused cover: "Save" untouched, "Remove" and "Save", publish
//   leave     another Publication page's box changed and left by the side menu without "Save"
//   others    the same check on the journal's logo, a highlight's picture, a category's picture
//   lists     the dashboards' views that hold an item: unpublished, published, unpublished again, scheduled; Production; copyright
//
// Run (each app twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U49-stable-3_5_0 PROBE_AGENT=ccK5 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U49-stable-3_5_0/K5/k5.js
// Facts: k5-facts-<run>-<app>.json; each screen k5-<label>-<run>-<app>.json / .png; parts that died: k5-summary. Nothing else is read.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql, serverLog} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'fields', 'choices', 'dates', 'path', 'unsaved', 'shown', 'cover', 'names', 'langs', 'reader', 'number', 'refused', 'accepted', 'twolang', 'copy', 'extra', 'stuck', 'leave', 'others', 'lists'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 600));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const md5 = (b) => crypto.createHash('md5').update(b).digest('hex').slice(0, 8);
const FILES = path.join(__dirname, '..', '..', '..', '..', '..', 'apps', 'ojs', 'playwright', 'fixtures', 'files');
const read = (n) => fs.readFileSync(path.join(FILES, n));
const PIC_A = read('profile-image-400.png'); const PIC_B = read('figure.png'); const TEXT_PNG = read('not-an-image.png'); const SVG = read('cover.svg');
const GIF = Buffer.from('R0lGODdhAQABAIAAAP///wAAACwAAAAAAQABAAACAkQBADs=', 'base64');
const MIME = {png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', jpe: 'image/jpeg', jfif: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', txt: 'text/plain'};
const file = (name, buffer) => ({name, buffer, mimeType: MIME[name.toLowerCase().split('.').pop()] || 'application/octet-stream'});
const KIND = {[md5(PIC_A)]: 'A', [md5(PIC_B)]: 'B'};
/** An error's text kept as its class alone. */
const errorKind = (t) => { const s = String(t || ''); return [(s.match(/SQLSTATE\[\w+\]/) || [])[0], (s.match(/\b(TypeError|ArgumentCountError|ValueError|ErrorException)\b/) || [])[0], (s.match(/([A-Za-z]+Exception)::__construct/) || [])[0]].filter(Boolean).join(' ') || '(no class named)'; };

/** The workflow panel as data. */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    if (!root) return {panel: false, body: txt(document.body).slice(0, 300)};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`);
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => (txt(b) || b.getAttribute('aria-label')) + (b.disabled ? ' [disabled]' : '')).filter(Boolean) : null);
    const prim = q('primary-items');
    return {panel: true, header: txt(header), heading: txt(root.querySelector('.pkp-modal-scroll-container h2')), left: txt(q('controls-left')), right: btns(q('controls-right')), primary: prim ? txt(prim).slice(0, 1800) : null,
        menu: [...root.querySelectorAll('nav a')].filter(vis).map((a) => (a.textContent || '').trim().replace(/\s+/g, ' '))};
}).catch((e) => ({error: String(e.message)}));

/** The form on the page shown, field by field, in screen order. */
const formInfo = (page) => page.evaluate(() => {
    const txt = (e) => (e ? (e.innerText || '').trim().replace(/\s+/g, ' ') : null);
    const seen = (e) => !!(e && e.getClientRects().length > 0 && !e.closest('.-screenReader'));
    const prim = [...document.querySelectorAll('[data-cy="workflow-primary-items"]')].pop(); if (!prim) return null;
    const fields = [...prim.querySelectorAll('.pkpFormField')].filter((f) => f.getClientRects().length > 0).map((f) => {
        const select = f.querySelector('select'); const input = f.querySelector('input:not([type=file]):not([type=hidden]):not([type=checkbox]), textarea'); const boxes = [...f.querySelectorAll('input[type=checkbox], input[type=radio]')]; const img = f.querySelector('img.pkpFormField--uploadImage__thumbnail');
        return {label: txt(f.querySelector('.pkpFormFieldLabel, legend')), name: (select || input || boxes[0] || {}).name || (f.querySelector('[id*="-control"]') || {}).id || null, required: !!f.querySelector('.pkpFormFieldLabel__required, [aria-required="true"], [required]'),
            description: txt(f.querySelector('.pkpFormField__description')), errors: [...new Set([...f.querySelectorAll('.pkpFormField__error, .pkpFieldError')].filter(seen).map(txt))], errorTwice: [...f.querySelectorAll('.pkpFormField__error, .pkpFieldError')].map((e) => (seen(e) ? 'seen' : 'hidden')).join(','),
            ...(select ? {options: [...select.options].map((o) => o.textContent.trim()), value: select.selectedIndex < 0 ? '(none)' : select.options[select.selectedIndex].textContent.trim()} : {}), ...(!select && input ? {value: input.value, type: input.type} : {}),
            ...(boxes.length ? {boxes: boxes.map((b) => `${b.checked ? '[x]' : '[ ]'} ${txt(b.closest('label, li, .pkpFormField--options__option'))}`)} : {}), ...(img ? {picture: `${(img.getAttribute('src') || '').startsWith('data:') ? 'data:' : (img.getAttribute('src') || '').replace(/^.*\//, '').replace(/\?.*/, '')} ${img.naturalWidth}px`} : {}),
            buttons: [...f.querySelectorAll('button')].filter(seen).map((b) => txt(b) + (b.disabled ? ' [disabled]' : '')), chips: [...f.querySelectorAll('.pkpBadge, .pkpAutosuggest__selection')].filter(seen).map(txt)};
    });
    const foot = prim.querySelector('.pkpFormPage__footer'); const locales = prim.querySelector('.pkpFormLocales');
    return {languages: txt(locales), fields, footer: txt(foot), footerButtons: foot ? [...foot.querySelectorAll('button')].map((b) => txt(b) + (b.disabled ? ' [disabled]' : '')) : null};
}).catch((e) => ({error: String(e.message)}));

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const PUBLISH = isOPS ? 'Post' : 'Publish'; const UNPUBLISH = isOPS ? 'Unpost' : 'Unpublish'; const CREATE = 'Create New Version';
    const ENTRY = isOJS ? 'Issue' : isOMP ? 'Catalog Entry' : 'Preprint entry'; const FORM = isOMP ? 'catalogEntry' : 'issueEntry';
    const seedFile = outFile('k5-seed.json');
    const facts = {}; const parts = {};
    const fact = (k, v) => { facts[k] = v; console.log(`[k5 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 240)); };
    async function sect(name, fn) {
        const t0 = Date.now(); const o = {};
        try { await fn(o); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 6).join(' | ')}; console.log(`[${name} FAILED]`, parts[name].error); }
        if (Object.keys(o).length) fact(name, o);
        record('k5-facts', facts, {merge: true}); record('k5-summary', parts, {merge: true});
    }

    if (on('seed')) await sect('seed', async () => {
        const t = tag(`u49k5${RUN}`); const S = {path: {a: `${t}a`, b: `${t}b`}, subs: {}, ids: {}};
        for (const c of ['a', 'b']) {
            const p = S.path[c]; const two = c === 'a';
            const r = await app.api.createContext({tag: p, context: {contactName: 'Pat Principal', contactEmail: `${p}pc@mail.test`, ...(two ? {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']} : {})},
                users: Object.entries({mgr: 'manager', au: 'author', ...(isOPS ? {} : {ed: 'editor'})}).map(([k, x]) => ({username: `${p}${k}`, roles: [x]})),
                ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}, ...(two ? [{title: 'Reviews', abbrev: 'REV', wordCount: 0}] : [])]}),
                ...(two ? {categories: [{path: 'top', title: 'Top', children: [{path: 'child', title: 'Child'}]}, {path: 'solo', title: 'Solo'}]} : {}), ...(isOMP && two ? {series: [{path: 'ser-one', title: 'Series One'}, {path: 'ser-two', title: 'Series Two'}]} : {}),
                ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2027}]} : {})});
            S.ids[c] = r.contextId;
        }
        const mk = async (k, spec, c = 'a') => {
            const p = S.path[c];
            try { const r = await app.api.createSubmission({tag: `${p}${k}`, context: p, submitter: `${p}au`, title: `${k} k5 ${t}`, ...spec}); S.subs[k] = {ctx: c, id: r.submissionId, pub: r.publicationId}; } catch (e) { S.subs[k] = {error: String(e.message).slice(0, 400)}; }
            console.log(app.name, 'seed', k, JSON.stringify(S.subs[k]));
        };
        const P = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']}; const live = {...P, published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {})};
        for (const k of ['E', 'D', 'U', 'UN', 'C', 'N', 'CL', 'TW', 'LS']) await mk(k, P);
        if (!isOMP) await mk('S2', {...P, section: 'REV'});
        await mk('T', {...P, urlPath: 'taken-path'}); await mk('TP', {...live, urlPath: 'live-path'});
        for (const k of ['SV', 'RD', 'VN', 'RC', 'AC', 'TWP', 'CP']) await mk(k, live);
        await mk('B', P, 'b'); await mk('B2', P, 'b');
        fs.writeFileSync(seedFile, JSON.stringify(S, null, 2));
        note(`K5 [${app.name}] ${RUN}: scratch contexts ${S.path.a} (English and French, categories), ${S.path.b} (English, none); ${Object.entries(S.subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
        fact('seed', S);
    });
    if (PARTS.length === 1 && on('seed')) return;
    const S = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    const at = (c, p, l = 'en') => app.url(`/index.php/${S.path[c]}/${l}${p}`);
    const wf = (k, l) => at(S.subs[k].ctx, `/dashboard/editorial?workflowSubmissionId=${S.subs[k].id}`, l);
    const OP = isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/';
    const db = (k) => String(sql(app, `select version, status, coalesce(date_published::text,'-'), coalesce(url_path,'-') from publications where submission_id=${S.subs[k].id} order by publication_id`)).split('\n');
    const pubs = (k) => String(sql(app, `select publication_id from publications where submission_id=${S.subs[k].id} order by publication_id`)).split('\n').map(Number);
    const covers = (pub) => String(sql(app, `select locale||'='||setting_value from publication_settings where publication_id=${pub} and setting_name='coverImage' order by locale`)).split('\n').filter(Boolean);
    const publicDir = (c) => path.join(path.isAbsolute(app.root) ? app.root : path.resolve(app.root), 'public', {ojs: 'journals', omp: 'presses', ops: 'contexts'}[app.name], String(S.ids[c]));
    /** The submission's pictures in the context's public files folder, each with which picture it holds. */
    const files = (k) => { const d = publicDir(S.subs[k].ctx); return fs.existsSync(d) ? fs.readdirSync(d).filter((n) => n.startsWith(`submission_${S.subs[k].id}_`)).sort().map((n) => { const h = md5(fs.readFileSync(path.join(d, n))); return `${n} (${KIND[h] || h})`; }) : []; };
    const state = (k) => ({db: db(k), covers: Object.fromEntries(pubs(k).map((p) => [p, covers(p)])), files: files(k)});
    const {page, close} = await launch(app); const guest = await launch(app); const srv = serverLog(app);
    const errs = []; const bad = []; const sent = []; const asked = [];
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 260)); });
    page.on('pageerror', (e) => errs.push(`pageerror ${String(e.message).slice(0, 260)}`));
    page.on('response', (r) => {
        const q = r.request(); if (r.status() >= 400) bad.push(`${r.status()} ${q.method()} ${rel(r.url()).slice(0, 180)}`);
        if (q.method() !== 'GET' && /\/api\/|\$\$\$call/.test(r.url())) sent.push(`${r.status()} ${q.headers()['x-http-method-override'] || q.method()} ${rel(r.url()).replace(/^.*\/api\/v1/, '').slice(0, 140)} ${/temporaryFiles/.test(r.url()) ? '(file)' : flat(decodeURIComponent((q.postData() || '').replace(/%(?![0-9A-F]{2})/gi, '%25')), 700) || ''}`);
    });
    page.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    const marks = () => ({e: errs.length, b: bad.length, s: sent.length, d: asked.length});
    const since = (m) => ({errors: errs.slice(m.e), bad: bad.slice(m.b), sent: sent.slice(m.s), asked: asked.slice(m.d)});
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`);
    const top = () => page.getByRole('dialog').last();
    const wait = async (ms = 700) => { await idle(page); await page.waitForTimeout(ms); await idle(page); };
    let who = null;
    const as = async (u, c = 'a') => { if (who === `${c}${u}`) return; await signIn(page, `${S.path[c]}${u}`, {contextPath: S.path[c]}); await idle(page); who = `${c}${u}`; };
    async function settle() {
        await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 30000}).catch(() => {});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 20000}).catch(() => {});
        await wait(500);
    }
    async function snap(label, m = marks()) {
        const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)})); const i = await wfInfo(page); const f = await formInfo(page);
        record(`k5-${label}`, {...s, info: i, form: f}); await shot(page, `k5-${label}`).catch(() => {});
        return {heading: i.heading, left: i.left, right: i.right, menu: i.menu, form: f, notices: s.notices, url: rel(page.url()), ...since(m)};
    }
    async function press(label, snapLabel) {
        const l = panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`)}).last();
        if (!(await l.count())) return {missing: label, menu: (await wfInfo(page)).menu};
        const m = marks(); await l.click({timeout: 10000}); await wait(900); return snap(snapLabel, m);
    }
    /** The workflow opened afresh on its entry page. */
    async function entry(k, label, l) { await page.goto('about:blank'); await page.goto(wf(k, l)); await settle(); if (l) { const last = (await wfInfo(page)).menu; return press(last[isOJS ? last.findIndex((x) => /num/i.test(x)) : last.length - (isOMP ? 2 : 1)] || ENTRY, label); } return press(ENTRY, label); }
    const field = (name) => region('primary-items').locator(`[name="${name}"]`).first();
    const one = (s, name) => { const f = s.form && s.form.fields.find((x) => (x.name || '').includes(name)); return f ? {value: f.value, errors: f.errors, picture: f.picture, buttons: f.buttons, boxes: f.boxes, chips: f.chips} : null; };
    async function save(label) {
        const b = region('primary-items').locator('.pkpFormPage__footer button').last(); const m = marks();
        if (await b.isDisabled()) return {saveDisabled: true, ...(await snap(label, m))};
        await b.click({timeout: 8000}); await wait(1200); return snap(label, m);
    }
    const saved = (s, name) => ({pressedDisabled: s.saveDisabled, sent: s.sent, field: one(s, name), footer: s.form && s.form.footer, footerButtons: s.form && s.form.footerButtons, notices: s.notices, errors: s.errors});
    async function type(name, value) { const f = field(name); await f.fill(value); await f.blur(); await page.waitForTimeout(300); }
    async function right(name, label) {
        const b = region('controls-right').getByRole('button', {name, exact: true}); if (!(await b.count())) return {missing: name, right: (await wfInfo(page)).right};
        const m = marks(); await b.first().click({timeout: 8000}); await wait(1200); return snap(label, m);
    }
    const dialogButton = (name) => page.locator('[data-cy="dialog"]').last().getByRole('button', {name, exact: true});
    const menuButton = () => region('controls-left').locator('button[aria-haspopup="menu"]').last();
    async function items() { if (!(await menuButton().count())) return null; await menuButton().click(); await page.waitForTimeout(500); const r = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); await menuButton().click(); await page.waitForTimeout(400); return r; }
    async function choose(n, label) { const m = marks(); await menuButton().click(); await page.waitForTimeout(400); await page.getByRole('menuitem').nth(n - 1).click(); await page.waitForTimeout(900); await wait(); return snap(label, m); }
    async function create(k, label) { const a = await right(CREATE, `${label}-ask`); if (a.missing) return a; const m = marks(); await dialogButton('Yes').click(); await wait(2500); const s = await snap(`${label}-created`, m); return {sent: s.sent, left: s.left, heading: s.heading, db: db(k)}; }
    /** The publish button; on a journal the issue window first when the version has no issue. */
    async function publish(label, issue = 'Vol. 1 No. 1 (2025)') {
        let p = await right(PUBLISH, `${label}-press`); if (p.missing && isOJS) p = await right('Schedule For Publication', `${label}-press`); const o = {}; if (p.missing) return p;
        const sel = top().locator('select[name="issueId"]'); if (isOJS && (await sel.count())) { const n = await sel.evaluate((s, x) => [...s.options].findIndex((z) => z.textContent.trim().startsWith(x)), issue); await sel.selectOption({index: n}); await page.waitForTimeout(300); await top().getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(2200); o.issue = issue; }
        const b = page.locator('.pkpWorkflow__publishModal .pkpFormPage__footer button').last(); if (!(await b.count())) return {...o, noWindow: flat(await top().innerText(), 300)};
        o.window = flat(await page.locator('.pkpWorkflow__publishModal').last().innerText(), 300); const m = marks(); await b.click({timeout: 8000}); await wait(2200); const s = await snap(`${label}-after`, m); return {...o, left: s.left, bad: s.bad, errors: s.errors};
    }
    async function takeBack(label, name = UNPUBLISH) { const p = await right(name, `${label}-ask`); if (p.missing) return p; await page.locator('[data-cy="dialog"]').last().getByRole('button').first().click(); await wait(2200); return {left: (await snap(`${label}-done`)).left}; }
    const box = (l = 'en') => region('primary-items').locator(`[id="${FORM}-coverImage-control-${l}"]`);
    /** A picture put in the "Cover Image" box; a stored one is taken out with "Remove" first. */
    async function upload(f, {l = 'en', remove = true} = {}) {
        const o = {}; const rm = box(l).getByRole('button', {name: /^Remove$/}).first(); if (remove && (await rm.count()) && (await rm.isVisible())) { await rm.click(); await page.waitForTimeout(500); o.removedFirst = true; }
        const up = page.waitForResponse((r) => /temporaryFiles/.test(r.url()) && r.request().method() === 'POST', {timeout: 8000}).catch(() => null);
        await box(l).locator('input[type="file"]').first().setInputFiles(f); const r = await up; o.upload = r ? r.status() : 'nothing sent'; await wait(700);
        const i = await formInfo(page); const x = i && i.fields.find((z) => (z.name || '').endsWith(`coverImage-control-${l}`)); o.box = x && {picture: x.picture, errors: x.errors, buttons: x.buttons, value: x.value}; return o;
    }
    async function visitor(k, label, url = at(S.subs[k].ctx, `${OP}${S.subs[k].id}`)) {
        const r = await guest.page.goto(url).catch((e) => ({err: String(e.message).slice(0, 160)})); await idle(guest.page).catch(() => {}); const s = await screen(guest.page).catch(() => ({})); record(`k5-read-${label}`, s); await shot(guest.page, `k5-read-${label}`).catch(() => {});
        const cover = await guest.page.evaluate(() => { const i = [...document.querySelectorAll('.cover_image img, .item.cover img')][0]; return i ? {src: i.getAttribute('src').replace(/^.*\//, ''), alt: i.getAttribute('alt'), width: i.naturalWidth} : null; }).catch(() => null);
        return {status: r.status ? r.status() : r, landed: rel(guest.page.url()), cover, text: flat(await guest.page.locator('body').innerText(), 1600)};
    }
    /** In the signed-in session: the context's REST API with the session's CSRF token, as the page's own scripts call it. */
    async function api(method, route, {body, up} = {}) {
        const from = srv.mark();
        const r = await page.evaluate(async ({method, route, body, up}) => {
            const headers = {'X-Csrf-Token': pkp.currentUser.csrfToken}; const init = {method: method === 'GET' ? 'GET' : 'POST', headers}; if (method === 'PUT') headers['X-Http-Method-Override'] = 'PUT';
            if (up) { const fd = new FormData(); fd.append('file', new File([Uint8Array.from(atob(up.b64), (c) => c.charCodeAt(0))], up.name, {type: up.type})); init.body = fd; } else if (body !== undefined) { headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(body); }
            const res = await fetch(pkp.context.apiBaseUrl + route, init); const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch (e) { json = null; } return {status: res.status, json, text};
        }, {method, route, body, up: up ? {name: up.name, type: up.mimeType, b64: up.buffer.toString('base64')} : null});
        await page.waitForTimeout(300); return {...r, log: srv.since(from, {only: `/${S.path.a}/`}).length};
    }
    const said = (r) => ({status: r.status, says: r.status >= 500 ? errorKind(r.text) : r.status >= 400 ? r.json || flat(r.text, 200) : r.json && r.json.id ? {id: r.json.id, version: r.json.version, status: r.json.status, coverImage: r.json.coverImage} : null, logLines: r.log});
    const temp = async (f) => { const r = await api('POST', 'temporaryFiles', {up: f}); return {status: r.status, id: r.json && r.json.id}; };
    const tempLeft = (id) => sql(app, `select count(*) from temporary_files where file_id=${Number(id)}`).trim();
    /** The body a program sends for a new version: what the current one holds. */
    async function versionBody(k) { const c = (await api('GET', `submissions/${S.subs[k].id}/publications/${pubs(k)[0]}`)).json; const sec = isOMP ? 'seriesId' : 'sectionId'; return {title: c.title, abstract: c.abstract, ...(c[sec] ? {[sec]: c[sec]} : {})}; }
    async function list(k, label) { await page.goto('about:blank'); await page.goto(wf(k)); await settle(); const s = await press('Title & Abstract', label); return {left: s.left, right: s.right, items: await items()}; }
    const PROGRAM = isOPS ? 'mgr' : 'ed';
    const MENU3 = (s) => s.menu && s.menu.slice(s.menu.indexOf('Title & Abstract'));

    try {
        await as('mgr');
        if (on('fields')) await sect('fields', async (o) => {
            const s = await entry('E', 'fi-E'); o.menu = MENU3(s); o.heading = s.heading; o.withCategories = s.form; for (const f of ['datePublished', 'urlPath', ...(isOJS ? ['pages', 'sectionId'] : isOPS ? ['sectionId'] : ['seriesId', 'seriesPosition'])]) await loc(page, `entry page: ${f}`, field(f)); await loc(page, 'entry page: Cover Image box', box()); await loc(page, 'entry page: Save', region('primary-items').locator('.pkpFormPage__footer button').last());
            const before = db('E'); const x = await save('fi-E-saved'); o.nothingChosen = {...saved(x, 'datePublished'), before, after: db('E')};
            const fr = region('primary-items').locator('.pkpFormLocales button').first(); if (await fr.count()) { await fr.click(); await page.waitForTimeout(600); o.frenchShown = (await snap('fi-E-fr')).form; }
            const u = await entry('E', 'fi-E-ui-fr', 'fr_CA'); o.inFrench = u.form ? u.form.fields.map((f) => `${f.label} | ${f.description || ''}`) : u; o.inFrenchHeading = u.heading; await page.goto(at('a', '/dashboard/editorial')); await idle(page);
            if (!isOMP) o.otherSection = one(await entry('S2', 'fi-S2'), 'sectionId');
            await as('mgr', 'b'); const b = await entry('B', 'fi-B'); o.withoutCategories = b.form; const y = await save('fi-B-saved'); o.nothingChosenB = saved(y, 'datePublished'); await as('mgr');
        });

        if (on('choices')) await sect('choices', async (o) => {
            const row = () => sql(app, `select ${isOMP ? "coalesce(series_id::text,'-')||'|'||coalesce(series_position,'-')" : 'section_id'} from publications where publication_id=${S.subs.UN.pub}`).trim(); const cats = () => sql(app, `select string_agg(category_id::text, ',' order by category_id) from publication_categories where publication_id=${S.subs.UN.pub}`).trim();
            await entry('UN', 'ch-UN'); o.before = {row: row(), cats: cats()}; const sel = field(isOMP ? 'seriesId' : 'sectionId'); await sel.selectOption({label: isOMP ? 'Series Two' : 'Reviews'}); if (isOMP) await type('seriesPosition', 'Book 2');
            const c = region('primary-items').locator('.pkpFormField').filter({hasText: 'Categories'}).last(); o.categoriesField = flat(await c.innerText()); const child = c.locator('input[type="checkbox"]').nth(1); if (await child.count()) await child.check();
            const s = await save('ch-UN-saved'); o.saved = {sent: s.sent, footer: s.form.footer, notices: s.notices, row: row(), cats: cats()}; const r = await entry('UN', 'ch-UN-re'); o.reloaded = {choice: one(r, isOMP ? 'seriesId' : 'sectionId'), categories: r.form.fields.filter((f) => /Categor/.test(f.label || '')).map((f) => f.boxes || f.chips)};
            if (isOMP) { await field('seriesId').selectOption({index: 0}); await type('seriesPosition', ''); const e = await save('ch-UN-blank'); o.blank = {sent: e.sent, row: row(), field: one(e, 'seriesId')}; }
        });

        if (on('dates')) await sect('dates', async (o) => {
            for (const [n, v] of ['2030/01/01', '2030-1-1', '2030-02-30', '01-01-2030', '2030-01-01 10:00', 'soon', '2030-01-01', '2024-05-06', ''].entries()) { await entry('D', `da-${n}`); await type('datePublished', v); const s = await save(`da-${n}-saved`); o[v || '(empty)'] = {...saved(s, 'datePublished'), db: db('D')}; if (n === 0) { await type('datePublished', '2029-12-31'); const t = await save('da-0-corrected'); o.correctedAtOnce = {...saved(t, 'datePublished'), db: db('D')}; await type('datePublished', ''); await save('da-0-emptied'); } }
        });

        if (on('path')) await sect('path', async (o) => {
            for (const [n, v] of ['abc', 'taken-path', 'live-path', 'TAKEN-PATH', '12', '12a', 'a b', 'a/b', 'été', 'v1.2-x_3', '-lead', ''].entries()) { await entry('U', `pa-${n}`); await type('urlPath', v); const s = await save(`pa-${n}-saved`); o[v || '(empty)'] = {...saved(s, 'urlPath'), db: db('U')}; }
            await as('mgr', 'b'); await entry('B', 'pa-b'); await type('urlPath', 'taken-path'); o.anotherContext = {...saved(await save('pa-b-saved'), 'urlPath'), db: db('B')}; await as('mgr');
        });

        if (on('unsaved')) await sect('unsaved', async (o) => {
            const all = async () => { await type('datePublished', '2031-01-01'); await type('urlPath', 'not-saved'); if (isOJS) await type('pages', '9-99'); if (isOMP) await type('seriesPosition', 'Book 9'); await field(isOMP ? 'seriesId' : 'sectionId').selectOption({index: 1}); const c = region('primary-items').locator('input[type="checkbox"]').first(); if (await c.count()) await c.check(); return upload(file('cover.png', PIC_A)); };
            const values = (s) => s.form && s.form.fields.map((f) => `${f.label}: ${f.value || f.picture || (f.boxes || []).join(' ') || ''}`);
            const first = await entry('E', 'un-E'); o.before = values(first); o.typed = await all(); o.filled = values(await snap('un-E-filled'));
            const l = await press('Title & Abstract', 'un-left'); o.left = {asked: l.asked, notices: l.notices, heading: l.heading, sent: l.sent}; o.back = values(await press(ENTRY, 'un-back')); o.reloaded = values(await entry('E', 'un-re'));
            await all(); const m = marks(); await panel().locator('[data-cy="sidemodal-header"]').getByRole('button', {name: 'Close'}).first().click().catch(async () => page.locator('[data-cy="sidemodal-header"]').locator('xpath=ancestor::*[@role="dialog"][1]').getByRole('button', {name: 'Close'}).first().click()); await wait(1000); const c = await screen(page); record('k5-un-closed', c); await shot(page, 'k5-un-closed').catch(() => {}); o.closed = {...since(m), dialogs: c.aria && c.aria.dialogs.length, notices: c.notices, url: rel(page.url())}; o.closedBack = values(await entry('E', 'un-closed-re'));
            await all(); const m2 = marks(); await page.reload(); await settle(); o.pageReload = {...since(m2), values: values(await press(ENTRY, 'un-reload'))}; o.db = db('E');
        });

        if (on('shown')) await sect('shown', async (o) => {
            const p1 = await entry('SV', 'sh-pub'); o.publishedPage = {left: p1.left, footerButtons: p1.form.footerButtons, text: (await wfInfo(page)).primary.slice(0, 400)}; o.create = await create('SV', 'sh'); await press(ENTRY, 'sh-v2'); await type('urlPath', 'second-path'); o.v2saved = {...saved(await save('sh-v2-saved'), 'urlPath'), db: db('SV')};
            await type('urlPath', 'typed-on-two'); const m = marks(); const c1 = await choose(1, 'sh-v1'); o.switchedUnsaved = {asked: since(m).asked, left: c1.left, heading: c1.heading, v1: one(c1, 'urlPath')}; await press(ENTRY, 'sh-v1-entry'); o.v1Page = {left: (await wfInfo(page)).left, field: one(await snap('sh-v1-e'), 'urlPath'), footerButtons: (await formInfo(page)).footerButtons};
            await type('urlPath', 'first-path'); o.v1savedPublished = {...saved(await save('sh-v1-saved'), 'urlPath'), db: db('SV')}; await type('urlPath', 'second-path'); o.v1samePath = {...saved(await save('sh-v1-same'), 'urlPath'), db: db('SV')}; const back = await choose(2, 'sh-v2-back'); await press(ENTRY, 'sh-v2-again'); o.v2After = one(await snap('sh-v2-a'), 'urlPath'); o.v2left = back.left;
        });

        if (on('cover')) await sect('cover', async (o) => {
            const step = async (name, fn) => { const x = await fn(); const s = await save(`co-${name}`); const r = {...x, ...saved(s, 'coverImage'), state: state('C')}; const e = await entry('C', `co-${name}-re`); r.reloaded = one(e, 'coverImage'); o[name] = r; };
            await entry('C', 'co-C'); o.empty = one(await snap('co-empty'), 'coverImage'); await step('stored', () => upload(file('cover.png', PIC_A)));
            await step('altText', async () => { await box().locator('.pkpFormField--uploadImage__altTextInput').fill('A described cover'); await page.waitForTimeout(300); return {}; });
            o.refused = {}; { const u = await upload(file('cover.jpg', PIC_B)); const s = await save('co-refused'); o.refused = {...u, ...saved(s, 'coverImage'), errorTwice: s.form.fields.find((f) => /coverImage/.test(f.name || '')).errorTwice, state: state('C')}; const jump = region('primary-items').locator('.pkpFormPage__footer button').filter({hasText: /Jump to next error/}).first(); if (await jump.count()) { o.refused.footerSeen = await region('primary-items').locator('.pkpFormPage__footer').evaluate((f) => [...f.querySelectorAll('button, span, div')].filter((e) => !e.children.length).map((e) => `${e.textContent.trim()}${e.closest('.-screenReader') ? ' (screen reader only)' : ''}`).filter(Boolean)); await jump.click(); await page.waitForTimeout(500); o.refused.jumped = await page.evaluate(() => `${document.activeElement.tagName} ${document.activeElement.id}`); }
                const rs = box().getByRole('button', {name: /Restore Original/}); o.refused.restoreOffered = await rs.count(); if (await rs.count() && await rs.first().isVisible()) { await rs.first().click(); await page.waitForTimeout(500); const a = await snap('co-restored'); o.refused.restored = one(a, 'coverImage'); const y = await save('co-restored-saved'); o.refused.restoredSaved = {...saved(y, 'coverImage'), state: state('C')}; } o.refused.reloaded = one(await entry('C', 'co-refused-re'), 'coverImage'); }
            await step('replaced', () => upload(file('second.png', PIC_B))); await step('notPicture', () => upload(file('notes.txt', Buffer.from('plain words')))); await step('removed', async () => { await box().getByRole('button', {name: /^Remove$/}).first().click(); await page.waitForTimeout(400); return {}; });
            // a journal with one language
            await as('mgr', 'b'); await entry('B2', 'co-b'); o.oneLanguage = {good: await upload(file('cover.png', PIC_A))}; o.oneLanguage.saved = {...saved(await save('co-b-saved'), 'coverImage'), state: state('B2')}; await entry('B2', 'co-b2'); o.oneLanguage.wrong = await upload(file('cover.jpg', PIC_B)); o.oneLanguage.refused = {...saved(await save('co-b-refused'), 'coverImage'), state: state('B2')}; o.oneLanguage.reloaded = one(await entry('B2', 'co-b-re'), 'coverImage'); await as('mgr');
        });

        if (on('names')) await sect('names', async (o) => {
            const make = async (t) => Buffer.from((await page.evaluate((x) => { const c = document.createElement('canvas'); c.width = 40; c.height = 40; const g = c.getContext('2d'); g.fillStyle = '#a33'; g.fillRect(0, 0, 40, 40); return c.toDataURL(x); }, t)).split(',')[1], 'base64');
            const JPG = await make('image/jpeg'); const WEBP = await make('image/webp');
            for (const [n, [name, buf, what]] of [['cover.jpg', JPG, 'JPEG'], ['cover.jpeg', JPG, 'JPEG'], ['COVER.PNG', PIC_A, 'PNG'], ['cover.gif', GIF, 'GIF'], ['cover.webp', WEBP, 'WebP'], ['cover.jpg', PIC_A, 'PNG'], ['cover.png', JPG, 'JPEG'], ['cover.jpe', JPG, 'JPEG'], ['cover.jfif', JPG, 'JPEG'], ['cover', PIC_A, 'PNG'], ['cover.svg', SVG, 'SVG'], ['cover.png', TEXT_PNG, 'text'], ['my.cover.png', PIC_B, 'PNG']].entries()) {
                await entry('N', `na-${n}`); const u = await upload(file(name, buf)); const before = covers(S.subs.N.pub).join(' '); const s = await save(`na-${n}-saved`); const after = covers(S.subs.N.pub).join(' '); o[`${n} ${what} named ${name}`] = {...u, ...saved(s, 'coverImage'), stored: before !== after, cover: after, files: files('N')};
            }
        });

        if (on('langs')) await sect('langs', async (o) => {
            const fr = async () => { const b = region('primary-items').locator('.pkpFormLocales button').first(); await b.click(); await page.waitForTimeout(600); };
            await entry('CL', 'la-CL'); await fr(); o.both = (await snap('la-both')).form.fields.filter((f) => /coverImage/.test(f.name || '')); o.en = await upload(file('cover.png', PIC_A)); o.fr = await upload(file('cover-fr.png', PIC_A), {l: 'fr_CA'}); o.saved = {...saved(await save('la-saved'), 'coverImage-control-en'), state: state('CL')};
            await entry('CL', 'la-2'); await fr(); o.en2 = await upload(file('new.png', PIC_B)); o.fr2 = await upload(file('new.jpg', PIC_B), {l: 'fr_CA'}); const s = await save('la-mixed'); o.mixed = {...saved(s, 'coverImage-control-en'), covers: s.form.fields.filter((f) => /coverImage/.test(f.name || '')).map((f) => ({name: f.name, errors: f.errors, errorTwice: f.errorTwice, picture: f.picture})), state: state('CL')};
            // the refused French picture taken out for a good one, "Save" again without a reload
            o.fr3 = await upload(file('good.png', PIC_B), {l: 'fr_CA'}); const t = await save('la-again'); o.again = {...saved(t, 'coverImage-control-en'), covers: t.form.fields.filter((f) => /coverImage/.test(f.name || '')).map((f) => ({name: f.name, errors: f.errors, picture: f.picture})), state: state('CL')};
            const r = await entry('CL', 'la-re'); await fr(); o.reloaded = (await snap('la-re-fr')).form.fields.filter((f) => /coverImage/.test(f.name || '')).map((f) => ({name: f.name, picture: f.picture, value: f.value})); o.reloadedEn = one(r, 'coverImage');
        });

        if (on('reader')) await sect('reader', async (o) => {
            await entry('RD', 're-RD'); o.back = await takeBack('re'); await press(ENTRY, 're-entry'); await type('urlPath', 'reader-path'); await type('datePublished', '2024-05-06'); if (isOJS) await type('pages', 'e12–e15, 20'); const c = region('primary-items').locator('input[type="checkbox"]').first(); if (await c.count()) await c.check(); o.up = await upload(file('cover.png', PIC_A)); await box().locator('.pkpFormField--uploadImage__altTextInput').fill('Reader cover'); await page.waitForTimeout(300); o.saved = {...saved(await save('re-saved'), 'urlPath'), state: state('RD')};
            o.publish = await publish('re'); o.db = db('RD'); o.byNumber = await visitor('RD', 'RD'); o.byPath = await visitor('RD', 'RD-path', at('a', `${OP}reader-path`)); if (isOJS) { const id = sql(app, `select issue_id from publications where publication_id=${S.subs.RD.pub}`).trim(); const i = await visitor('RD', 'RD-issue', at('a', `/issue/view/${id}`)); const at_ = i.text.indexOf('RD k5'); o.contents = {status: i.status, near: i.text.slice(Math.max(0, at_ - 100), at_ + 300), pages: flat(await guest.page.locator('.pages').allInnerTexts().then((x) => x.join(' | ')))}; }
        });

        if (on('number')) await sect('number', async (o) => {
            await as(PROGRAM); await page.goto(at('a', '/dashboard/editorial')); await idle(page); const body = await versionBody('VN'); o.before = db('VN'); o.fieldsSent = Object.keys(body); const before = String(sql(app, `select count(*) from event_log where assoc_type=1048585 and assoc_id=${S.subs.VN.id}`)).trim();
            for (const [l, v] of [['none'], ['0', 0], ['-1', -1], ['1.5', 1.5], ['"abc"', 'abc'], ['2', 2], ['7', 7], ['2 again', 2]]) { const r = await api('POST', `submissions/${S.subs.VN.id}/publications`, {body: v === undefined ? body : {...body, version: v}}); o[l] = {...said(r), db: db('VN').map((x) => x.split('|')[0]).join(',')}; }
            o.logLines = {before, after: String(sql(app, `select count(*) from event_log where assoc_type=1048585 and assoc_id=${S.subs.VN.id}`)).trim()}; o.screen = await list('VN', 'nu-VN'); o.reader = (await visitor('VN', 'VN')).status; await as('mgr');
        });

        if (on('refused')) await sect('refused', async (o) => {
            await as(PROGRAM); await page.goto(at('a', '/dashboard/editorial')); await idle(page); const body = await versionBody('RC'); o.before = state('RC');
            for (const [l, f] of [['text file', file('notes.txt', Buffer.from('plain words'))], ['text named .png', file('cover.png', TEXT_PNG)], ['PNG named .jpg', file('cover.jpg', PIC_B)]]) { const t = await temp(f); const send = () => api('POST', `submissions/${S.subs.RC.id}/publications`, {body: {...body, version: 2, coverImage: {en: {temporaryFileId: t.id, altText: ''}}}}); o[l] = {upload: t, ...said(await send()), state: state('RC')}; if (l === 'PNG named .jpg') o['PNG named .jpg, again'] = {...said(await send()), state: state('RC')}; }
            o.screen = await list('RC', 'rf-RC'); o.entry = one(await press(ENTRY, 'rf-RC-entry'), 'coverImage'); o.reader = (await visitor('RC', 'RC')).status; await as('mgr');
        });

        if (on('accepted')) await sect('accepted', async (o) => {
            await as(PROGRAM); await page.goto(at('a', '/dashboard/editorial')); await idle(page); const body = await versionBody('AC'); const t = await temp(file('cover.png', PIC_A)); o.program = {upload: t, ...said(await api('POST', `submissions/${S.subs.AC.id}/publications`, {body: {...body, version: 2, coverImage: {en: {temporaryFileId: t.id, altText: 'Sent by program'}}}})), state: state('AC'), temporaryLeft: tempLeft(t.id)};
            o.screen = await list('AC', 'ac-AC'); o.entry = one(await press(ENTRY, 'ac-entry'), 'coverImage'); o.up = await upload(file('cover.png', PIC_B)); o.saved = {...saved(await save('ac-saved'), 'coverImage'), state: state('AC')}; o.reloaded = one(await entry('AC', 'ac-re'), 'coverImage'); o.publish = await publish('ac'); o.reader = (({status, cover}) => ({status, cover}))(await visitor('AC', 'AC'));
            o.create = await create('AC', 'ac-3'); o.three = {entry: one(await press(ENTRY, 'ac-3-entry'), 'coverImage'), state: state('AC')}; await as('mgr');
        });

        if (on('twolang')) await sect('twolang', async (o) => {
            await as(PROGRAM); await page.goto(at('a', '/dashboard/editorial')); await idle(page); const put = (cover) => api('PUT', `submissions/${S.subs.TW.id}/publications/${S.subs.TW.pub}`, {body: {coverImage: cover}}); const c = (id) => ({temporaryFileId: id, altText: ''});
            const t = await temp(file('cover.png', PIC_A)); o.noEarlier = {...said(await put({en: c(t.id), fr_CA: c(t.id)})), state: state('TW'), temporaryLeft: tempLeft(t.id)}; o.noEarlierScreen = one(await entry('TW', 'tw-1'), 'coverImage');
            const a = await temp(file('cover.png', PIC_A)); o.englishOnly = {...said(await put({en: c(a.id)})), state: state('TW')}; const x = await temp(file('a.png', PIC_A)); const y = await temp(file('b.png', PIC_B)); o.twoPictures = {...said(await put({en: c(x.id), fr_CA: c(y.id)})), state: state('TW')};
            const z = await temp(file('cover.png', PIC_B)); o.earlier = {...said(await put({en: c(z.id), fr_CA: c(z.id)})), state: state('TW')}; o.earlierScreen = one(await entry('TW', 'tw-2'), 'coverImage');
            const body = await versionBody('TWP'); const n = await temp(file('cover.png', PIC_A)); o.newVersion = {...said(await api('POST', `submissions/${S.subs.TWP.id}/publications`, {body: {...body, version: 2, coverImage: {en: c(n.id), fr_CA: c(n.id)}}})), state: state('TWP')}; o.newVersionList = await list('TWP', 'tw-P'); const e = await press(ENTRY, 'tw-P-entry'); o.newVersionEntry = one(e, 'coverImage'); o.newVersionEntryBad = {bad: e.bad, errors: e.errors};
            o.newVersionSaved = {...saved(await save('tw-P-saved'), 'coverImage'), state: state('TWP')}; o.publish = await publish('tw-P'); o.reader = (({status, cover}) => ({status, cover}))(await visitor('TWP', 'TWP')); await as('mgr');
        });

        if (on('copy')) await sect('copy', async (o) => {
            await entry('CP', 'cp-CP'); o.up = await upload(file('cover.png', PIC_A)); o.saved = {...saved(await save('cp-saved'), 'coverImage'), state: state('CP')}; o.create = await create('CP', 'cp'); o.v2 = {entry: one(await press(ENTRY, 'cp-v2'), 'coverImage'), state: state('CP')};
            await box().getByRole('button', {name: /^Remove$/}).first().click(); await page.waitForTimeout(400); o.removed = {...saved(await save('cp-v2-removed'), 'coverImage'), state: state('CP')}; o.reader = (({status, cover}) => ({status, cover}))(await visitor('CP', 'CP')); o.up2 = await upload(file('two.png', PIC_B)); o.replaced = {...saved(await save('cp-v2-replaced'), 'coverImage'), state: state('CP')}; o.readerAfter = (({status, cover}) => ({status, cover}))(await visitor('CP', 'CP-2'));
        });

        if (on('extra')) await sect('extra', async (o) => {
            const p = S.path.a; const live = {...(isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']}), published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {})};
            for (const k of ['XR', 'XM']) { const r = await app.api.createSubmission({tag: `${p}${k}${Date.now().toString(36)}`, context: p, submitter: `${p}au`, title: `${k} k5 extra`, ...live}); S.subs[k] = {ctx: 'a', id: r.submissionId, pub: r.publicationId}; }
            const fr = async () => { await region('primary-items').locator('.pkpFormLocales button').first().click(); await page.waitForTimeout(600); }; const seen = async (l) => (({status, cover}) => ({status, cover}))(await visitor('XM', l));
            await entry('XR', 'ex-XR'); await upload(file('my.cover.png', PIC_A)); o.twoDots = {...saved(await save('ex-dots'), 'coverImage'), state: state('XR')};
            await box().getByRole('button', {name: /^Remove$/}).first().click(); await page.waitForTimeout(400); o.removed = {...saved(await save('ex-removed'), 'coverImage'), state: state('XR')};
            const rs = box().getByRole('button', {name: /Restore Original/}).first(); o.restoreOffered = await rs.isVisible(); if (o.restoreOffered) { await rs.click(); await page.waitForTimeout(500); o.restored = one(await snap('ex-restored'), 'coverImage'); o.restoredSaved = {...saved(await save('ex-restored-saved'), 'coverImage'), state: state('XR')}; o.restoredReloaded = one(await entry('XR', 'ex-restored-re'), 'coverImage'); }
            await entry('XM', 'ex-XM'); await fr(); await upload(file('cover.png', PIC_A)); await upload(file('cover-fr.png', PIC_A), {l: 'fr_CA'}); o.first = {...saved(await save('ex-first'), 'coverImage-control-en'), state: state('XM')}; o.visitorBefore = await seen('XM-before');
            await entry('XM', 'ex-XM2'); await fr(); await upload(file('new.png', PIC_B)); await upload(file('new.jpg', PIC_B), {l: 'fr_CA'}); o.mixed = {...saved(await save('ex-mixed'), 'coverImage-control-en'), state: state('XM')}; o.visitorAfter = await seen('XM-after');
        });

        if (on('stuck')) await sect('stuck', async (o) => {
            for (const u of [PROGRAM, 'mgr']) { await as(u); const e = await entry('RC', `st-${u}`); o[`${u} opened`] = {left: e.left, field: one(e, 'coverImage')}; await type('urlPath', `rc-${u}`); o[`${u} saved`] = {...saved(await save(`st-${u}-saved`), 'coverImage'), state: state('RC')}; }
            await as('mgr'); const e = await entry('RC', 'st-pub'); o.publish = await publish('st-pub'); o.reader = (({status, cover}) => ({status, cover}))(await visitor('RC', 'RC-published')); o.left = e.left;
            await entry('RC', 'st-remove'); const rm = box().getByRole('button', {name: /^Remove$/}).first(); if (await rm.count() && await rm.isVisible()) { await rm.click(); await page.waitForTimeout(400); } o.removed = {...saved(await save('st-removed'), 'coverImage'), state: state('RC')};
        });

        if (on('leave')) await sect('leave', async (o) => {
            await entry('T', 'lv-T'); const menu = (await wfInfo(page)).menu; const lic = menu.find((x) => /Permissions|License/.test(x));
            for (const [name, sel, value] of [['Title & Abstract', 'input[name^="prefix"]', 'Zz'], ['References', 'textarea[name="citationsRaw"]', 'Not saved, 2026.'], [lic, 'input[name="licenseUrl"]', 'https://example.org/not-saved']]) {
                await press(name, `lv-${name.slice(0, 3)}`); const f = region('primary-items').locator(sel).first(); if (!(await f.count())) { o[name] = 'no such box'; continue; } const before = await f.inputValue(); await f.fill(value); await f.blur(); await page.waitForTimeout(300);
                const l = await press(ENTRY, `lv-${name.slice(0, 3)}-left`); await press(name, `lv-${name.slice(0, 3)}-back`); const back = await region('primary-items').locator(sel).first().inputValue(); await page.reload(); await settle(); await press(name, `lv-${name.slice(0, 3)}-re`); o[name] = {before, typed: value, asked: l.asked, notices: l.notices, sent: l.sent, landed: l.heading, back, reloaded: await region('primary-items').locator(sel).first().inputValue()};
            }
        });

        if (on('others')) await sect('others', async (o) => {
            const website = async () => { await page.goto('about:blank'); await page.goto(at('a', '/management/settings/website')); await wait(800); }; const snapS = async (l, m) => { const s = await screen(page); record(`k5-${l}`, s); await shot(page, `k5-${l}`).catch(() => {}); return {notices: s.notices, ...since(m)}; };
            const logo = () => page.locator('[id="appearanceSetup-pageHeaderLogoImage-control-en"]'); const stored = () => String(sql(app, `select locale||'='||setting_value from ${app.contextTables.settings} where ${app.contextTables.id}=${S.ids.a} and setting_name='pageHeaderLogoImage'`)).trim();
            for (const [k, f] of [['good', file('logo.png', PIC_A)], ['wrongName', file('logo.jpg', PIC_B)]]) { await website(); await page.locator('#appearance-button').click(); await page.waitForTimeout(400); await page.locator('#appearance-setup-button').click(); await wait(600); const rm = logo().getByRole('button', {name: /^Remove$/}).first(); if ((await rm.count()) && (await rm.isVisible())) { await rm.click(); await page.waitForTimeout(400); } await logo().locator('input[type="file"]').first().setInputFiles(f); await wait(900); const m = marks(); const form = page.locator('form').filter({has: logo()}).last(); await form.getByRole('button', {name: 'Save', exact: true}).click(); await wait(1200); o[`logo:${k}`] = {...(await snapS(`ot-logo-${k}`, m)), error: flat(await form.locator('.pkpFieldError:visible, .pkpFormField__error:visible').allInnerTexts().then((x) => x.join(' | '))), stored: stored()}; delete o[`logo:${k}`].sent; }
            try {
                await website(); await page.locator('#setup-button').click(); await page.waitForTimeout(400); await page.getByRole('tab', {name: 'Highlights', exact: true}).click(); await wait(600); await page.getByRole('button', {name: 'Add Highlight', exact: true}).click(); await wait(1200); const d = top(); const form = d.locator('form').last(); await d.locator('iframe').first().waitFor({timeout: 15000}); await page.waitForTimeout(1200);
                await d.locator('iframe').first().contentFrame().locator('body').click(); await page.keyboard.type('K5 highlight'); await form.locator('input[name="url"]').fill('https://example.org/'); await form.locator('input[name^="urlText"]').first().fill('Read'); await d.locator('input[type="file"]').last().setInputFiles(file('photo.jpg', PIC_B)); await wait(1000); const m = marks(); await form.getByRole('button', {name: 'Save', exact: true}).click(); await wait(1200); o.highlight = {...(await snapS('ot-highlight', m)), error: flat(await d.locator('.pkpFieldError:visible, .pkpFormField__error:visible').allInnerTexts().then((x) => x.join(' | '))), rows: sql(app, `select count(*) from highlights where context_id=${S.ids.a}`).trim()};
            } catch (e) { o.highlight = {failed: String(e.message).slice(0, 300)}; await snapS('ot-highlight-failed', marks()); }
            try {
                await page.goto('about:blank'); await page.goto(at('a', '/management/settings/context')); await wait(800); await page.locator('#categories-button').click(); await page.locator('#categoriesContainer table').first().waitFor({timeout: 20000}); await wait(800); await page.locator('#categoriesContainer a.pkp_linkaction_editCategory').filter({hasText: /^\s*Solo\s*$/}).first().click(); await page.locator('form#categoryForm').waitFor({timeout: 20000}); await wait(800);
                const m = marks(); await page.locator('form#categoryForm #plupload input[type=file]').setInputFiles(file('cat.jpg', PIC_B)); await wait(1500); await page.locator('form#categoryForm').getByRole('button', {name: 'OK', exact: true}).click(); await wait(1500); o.category = {...(await snapS('ot-category', m)), image: sql(app, `select coalesce(image::text,'-') from categories where context_id=${S.ids.a} and path='solo'`).trim()};
            } catch (e) { o.category = {failed: String(e.message).slice(0, 300)}; await snapS('ot-category-failed', marks()); }
        });

        if (on('lists')) await sect('lists', async (o) => {
            const VIEWS = {mgr: ['editorial', ['assigned-to-me', 'active', 'needs-editor', 'initial-review', 'external-review', 'copyediting', 'production', 'scheduled', 'published', 'declined']], au: ['mySubmissions', ['active', 'incomplete-submissions', 'revisions-requested', 'scheduled', 'published', 'declined']]}; const title = 'LS k5';
            const where = async (label) => { const x = {}; for (const [u, [base, ids]] of Object.entries(VIEWS)) { await as(u); x[u] = []; for (const id of ids) { await page.goto(at('a', `/dashboard/${base}?currentViewId=${id}`)); await wait(500); const s = await screen(page); const text = flat(s.text.main, 20000) || ''; if (text.includes(title)) { record(`k5-li-${label}-${u}-${id}`, s); const n = text.indexOf(title); x[u].push(`${id} (${flat(await page.getByRole('main').getByRole('heading').first().innerText().catch(() => ''))}): …${text.slice(n, n + 160)}`); } } } await as('mgr'); return x; };
            const rest = async (label) => { await page.goto('about:blank'); await page.goto(wf('LS')); await settle(); const x = {production: await press('Production', `li-${label}-prod`).then(async () => (await wfInfo(page)).primary)}; const menu = (await wfInfo(page)).menu; const lic = menu.find((e) => /Permissions|License/.test(e)); x.menu = MENU3({menu}); if (lic) { const s = await press(lic, `li-${label}-lic`); x.licence = s.form && s.form.fields.map((f) => `${f.label}: ${f.value} | ${f.description || ''}`); } return x; };
            const round = async (label) => { o[label] = {db: db('LS'), ...(await rest(label)), views: await where(label)}; };
            await round('unpublished'); await entry('LS', 'li-p'); o.publish = await publish('li-p'); await round('published'); await entry('LS', 'li-u'); o.unpublish = await takeBack('li-u'); await round('taken back');
            await entry('LS', 'li-s'); if (isOJS) { await region('primary-items').locator('.pkpFormField--selectIssue').getByRole('button').first().click(); await wait(1200); const sel = top().locator('select[name="issueId"]'); await sel.selectOption({index: await sel.evaluate((s) => [...s.options].findIndex((z) => z.textContent.trim().startsWith('Vol. 2')))}); await page.waitForTimeout(300); await top().getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(2200); } else { await type('datePublished', '2031-05-04'); await save('li-s-date'); }
            o.schedule = await publish('li-s'); await round('scheduled'); await entry('LS', 'li-x'); o.unschedule = await takeBack('li-x', 'Unschedule'); await round('unscheduled');
        });
    } finally { await close().catch(() => {}); await guest.close().catch(() => {}); }
});
