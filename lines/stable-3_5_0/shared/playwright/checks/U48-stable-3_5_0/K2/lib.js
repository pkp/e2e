// Helpers of k2.js (U48 on stable-3_5_0, chunk K2): one signed-in browser per account, the "JATS XML" page as data, its
// four controls, a real drag of a file from outside the browser, the publishing windows and "Activity Log" › "History".
// Not run by itself.
const fs = require('fs');
const path = require('path');
const {launch, signIn, screen, shot, record, idle, outFile} = require('../../../probe');

const T = 30_000;
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '').replace(/^.*\/index\.php/, '');
const pathRe = (s) => new RegExp(`^\\s*${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);

/** What the "JATS XML" page shows, and what stands over it. */
const readPage = () => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const f = (x) => (x || '').replace(/\s+/g, ' ').trim();
    const rect = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return {l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom)}; };
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const over = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => f(d.innerText).slice(0, 500));
    if (!root) return {workflow: false, over, body: f(document.body.innerText).slice(0, 400), at: location.pathname + location.search};
    const menu = [...root.querySelectorAll('nav a')].filter(vis).map((a) => `${/!px-(7|9)\b/.test(a.className) ? '>' : /!px-(10|12)\b/.test(a.className) ? '>>' : ''}${f(a.textContent)}${/bg-selection-dark/.test(a.className) ? ' [sel]' : ''}`);
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => f(b.innerText) + (b.disabled ? ' [disabled]' : '')).filter(Boolean) : null);
    const out = {workflow: true, heading: f((root.querySelector('.pkp-modal-scroll-container h2') || {}).textContent), left: f((root.querySelector('[data-cy="workflow-controls-left"]') || {}).innerText), right: btns(root.querySelector('[data-cy="workflow-controls-right"]')), menu, over};
    const p = root.querySelector('.jatsPanel');
    if (!p) return {...out, jats: false, primary: f((root.querySelector('[data-cy="workflow-primary-items"]') || {}).innerText).slice(0, 500)};
    const head = p.querySelector('.filePanel__header'); const h = head && head.querySelector('h1,h2,h3,h4');
    const area = p.querySelector('.filePanel__fileContent'); const xml = area ? area.innerText : null;
    const foot = p.querySelector('.filePanel__defaultContentFooter, .filePanel__fileContentFooter');
    const colours = area ? new Set([...area.querySelectorAll('span')].map((s) => getComputedStyle(s).color)).size : 0;
    const title = xml && (xml.match(/<article-title[^>]*>([\s\S]*?)<\/article-title>/) || [])[1];
    const first = head && [...head.querySelectorAll('button')].filter(vis)[0];
    return {...out, jats: true, spinner: vis(p.querySelector('.filePanel__loading .pkpSpinner')), box: h ? `${h.tagName} ${f(h.textContent)}` : null, buttons: btns(head), title: title ? f(title) : null,
        line: foot ? f(foot.innerText) : null, xmlLength: xml == null ? null : xml.length, xmlHead: xml == null ? null : f(xml).slice(0, 220), colours,
        editable: area ? !!area.querySelector('textarea, input, [contenteditable="true"]') : null, controls: [...p.querySelectorAll('button, a, input, select')].filter(vis).length,
        places: {heading: rect(h), firstButton: rect(first), xml: rect(area), line: rect(foot)}};
};

/** One account's browser on one context: a page with everything it asked, said and refused kept by moment. */
async function session(app, S, who, {ctx = S.path, login, password, prefix = who, bag = app} = {}) {
    const {page, close} = await launch(bag);
    const at = (p) => bag.url(`/index.php/${ctx}/en${p}`);
    const s = {page, close, who, ctx, at};
    const dialogs = [], sent = [], bad = [], errs = [];
    page.on('dialog', async (d) => { dialogs.push(`${d.type()}: ${flat(d.message(), 200)}`); await d.accept().catch(() => {}); });
    page.on('response', (r) => { const q = r.request(); const m = q.headers()['x-http-method-override'] || q.method(); if (m !== 'GET' || /\/jats(\?|$)/.test(r.url())) sent.push(`${m} ${r.status()} ${rel(r.url()).slice(0, 150)}`); if (r.status() >= 400) bad.push(`${m} ${r.status()} ${rel(r.url()).slice(0, 150)}`); });
    page.on('pageerror', (e) => errs.push(flat(e.message, 200)));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(flat(m.text(), 200)); });
    const cut = () => ({requests: sent.splice(0).filter((x) => !/fetchNotification/.test(x)), refused: bad.splice(0), browserDialogs: dialogs.splice(0), scriptErrors: errs.splice(0)});
    const wait = async (ms = 600) => { await idle(page); await page.waitForTimeout(ms); await idle(page); };
    Object.assign(s, {cut, wait});
    const usr = login || (who === 'admin' ? 'admin' : `${ctx}${who}`);
    await signIn(page, usr, {contextPath: ctx, ...(password ? {password} : {})}); await idle(page); cut();

    s.panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    s.region = (n) => s.panel().locator(`[data-cy="workflow-${n}"]`);
    s.top = () => page.getByRole('dialog').last();
    s.jats = () => page.locator('.jatsPanel').first();
    s.button = (name) => s.jats().locator('.filePanel__header').getByRole('button', {name, exact: true});
    s.read = async () => page.evaluate(readPage).catch((e) => ({error: flat(e.message)}));
    /** The page's snapshot and picture, then its data with what happened since the last one. */
    s.snap = async (label, extra = {}) => {
        const sc = await screen(page).catch((e) => ({url: page.url(), error: flat(e.message)}));
        const data = {...(await s.read()), notices: sc.notices || [], ...cut(), ...extra};
        record(`k2-${label}`, {...sc, data}); await shot(page, `k2-${label}`).catch(() => {});
        return data;
    };
    s.xml = () => s.jats().locator('.filePanel__fileContent').innerText().catch(() => null);
    /** The box of the page is there, or the loading sign has stood for `ms`. */
    s.loaded = async (ms = 15000) => { await s.jats().locator('.filePanel__ready').waitFor({state: 'visible', timeout: ms}).catch(() => {}); await wait(500); };
    s.ok = async () => { const b = page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}); if (!(await b.isVisible().catch(() => false))) return null; const text = flat(await page.getByRole('dialog').last().innerText(), 300); await b.click(); await page.waitForTimeout(900); return text; };
    /** The workflow by its address, from an empty page, "Error" windows answered with "OK" and kept. */
    s.workflow = async (id, {key, author} = {}) => {
        await page.goto('about:blank'); await page.goto(at(`/dashboard/${author ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`));
        await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T}).catch(() => {});
        await wait(700); const errors = []; for (let n = 0; n < 3; n++) { const t = await s.ok(); if (!t) break; errors.push(t); await wait(300); }
        return errors;
    };
    /** An entry of the workflow's side menu pressed; false when it is not listed. */
    s.entry = async (name) => {
        const a = () => s.panel().locator('nav a').filter({hasText: pathRe(name)}).last();
        if (!(await a().count())) return false;
        if (!(await a().isVisible())) { await s.panel().locator('nav a').filter({hasText: /^\s*Publication\s*$/}).first().click(); await page.waitForTimeout(500); }
        await a().click({timeout: 10000}); await wait(400); return true;
    };
    s.open = async (id, label, {version} = {}) => {
        const errors = await s.workflow(id); const listed = await s.entry('JATS XML'); if (listed) await s.loaded();
        if (version) await s.version(version);
        return s.snap(label, {listed, ...(errors.length ? {errorsBefore: errors} : {})});
    };
    /** "All Versions" › "Version n: …". */
    s.version = async (n) => { await s.region('controls-left').getByRole('button', {name: 'All Versions', exact: true}).click(); await page.waitForTimeout(400); const items = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); await page.getByRole('menuitem', {name: new RegExp(`^Version ${n}:`)}).click(); await page.waitForTimeout(700); await s.loaded(); return items; };
    const answered = (method, ms = 20000) => page.waitForResponse((r) => /\/jats(\?|$)/.test(r.url()) && (r.request().headers()['x-http-method-override'] || r.request().method()) === method, {timeout: ms}).catch(() => null);
    const answer = async (r) => (r ? {status: r.status(), body: flat(await r.text().catch(() => null), 260)} : null);
    /** "Upload" pressed and the file chosen: the page at once, and again after eight seconds when the loading sign stands. */
    s.upload = async (files, label) => {
        if (!(await s.button('Upload').isVisible().catch(() => false))) return {offered: false, ...(await s.snap(label))};
        cut(); const [c] = await Promise.all([page.waitForEvent('filechooser', {timeout: 15000}), s.button('Upload').click()]);
        const accept = await c.element().evaluate((e) => e.accept || null).catch(() => null);
        const w = answered('POST'); const from = Date.now(); await c.setFiles(files); const a = await answer(await w); await wait(1200);
        const o = {offered: true, picker: {accept, several: c.isMultiple()}, answer: a, from, to: Date.now(), page: await s.snap(label)};
        if (o.page.spinner) { await page.waitForTimeout(8000); o.later = await s.snap(`${label}-later`); }
        return o;
    };
    /** Files dragged in from outside the browser: over the page (the drop area measured), then dropped or taken away again. */
    s.drag = async (files, label, {drop = true, at: where} = {}) => {
        const list = [].concat(files); const b = await (where || s.region('primary-items')).boundingBox().catch(() => null) || {x: 600, y: 400, width: 100, height: 100};
        const x = b.x + Math.min(b.width / 2, 300), y = b.y + Math.min(b.height / 2, 200); const cdp = await page.context().newCDPSession(page); const data = {items: [], files: list, dragOperationsMask: 1}; cut();
        const area = () => page.evaluate(() => [...document.querySelectorAll('.fileUploader')].map((e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); const text = (e.innerText || '').replace(/\s+/g, ' ').trim(); return {dragging: e.classList.contains('-isDragging'), opacity: c.opacity, outline: c.outlineStyle, width: Math.round(r.width), height: Math.round(r.height), text}; }));
        const o = {before: await area()};
        await cdp.send('Input.dispatchDragEvent', {type: 'dragEnter', x, y, data}); await cdp.send('Input.dispatchDragEvent', {type: 'dragOver', x, y, data}); await page.waitForTimeout(900);
        o.over = await area(); await shot(page, `k2-${label}-over`, {viewport: true}).catch(() => {});
        if (!drop) { // the pointer goes on over the drop area and leaves the window at its right edge; every enter and leave the page hears is kept
            await page.evaluate(() => { window.__drag = []; for (const n of ['dragenter', 'dragleave']) document.addEventListener(n, (e) => window.__drag.push(`${n} ${String(e.target.className || e.target.tagName).slice(0, 40)}`), true); });
            for (const dx of [40, 200, 500]) { await cdp.send('Input.dispatchDragEvent', {type: 'dragOver', x: Math.min(x + dx, 1275), y, data}); await page.waitForTimeout(150); }
            await cdp.send('Input.dispatchDragEvent', {type: 'dragCancel', x: 1279, y, data}); await cdp.detach(); await wait(900); return {...o, heard: await page.evaluate(() => window.__drag), after: await area(), page: await s.snap(label)};
        }
        const w = answered('POST', 12000); o.from = Date.now(); await cdp.send('Input.dispatchDragEvent', {type: 'drop', x, y, data}); await cdp.detach(); o.answer = await answer(await w); await wait(1500);
        o.page = await s.snap(label); if (o.page.spinner) { await page.waitForTimeout(8000); o.later = await s.snap(`${label}-later`); }
        return o;
    };
    /** "Download" pressed: the saved name, its bytes, and what the page says. */
    s.download = async (label, {same} = {}) => {
        if (!(await s.button('Download').isVisible().catch(() => false))) return {offered: false};
        cut(); const clock = await page.evaluate(() => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())} (${Intl.DateTimeFormat().resolvedOptions().timeZone})`; });
        const w = page.waitForEvent('download', {timeout: 15000}).catch(() => null); await s.button('Download').click(); const d = await w; await wait(900);
        const file = d ? await d.path().catch(() => null) : null; const buf = file ? fs.readFileSync(file) : null; const text = buf ? buf.toString('utf8') : null;
        const o = {offered: true, name: d ? d.suggestedFilename() : null, clock, bytes: buf && buf.length, head: flat(text, 200), title: text && flat((text.match(/<article-title[^>]*>([\s\S]*?)<\/article-title>/) || [])[1])};
        if (same && buf) o.sameAsUploaded = buf.equals(fs.readFileSync(same));
        if (text && !same) { const shown = await s.xml(); o.sameAsShown = shown != null && flat(shown, 1e7) === flat(text, 1e7); }
        const sc = await s.snap(label); o.page = {notices: sc.notices, over: sc.over, refused: sc.refused, buttons: sc.buttons}; return o;
    };
    /** "Delete" pressed: the window; then one of its buttons, or none. */
    s.remove = async (label, button = 'Delete JATS File') => {
        if (!(await s.button('Delete').isVisible().catch(() => false))) return {offered: false};
        cut(); await s.button('Delete').click(); const d = page.getByRole('dialog', {name: 'Confirm deleting JATS XML'}).last(); await d.waitFor({timeout: 10000}).catch(() => {}); await page.waitForTimeout(500);
        const o = {offered: true, window: {title: flat(await d.getByRole('heading').first().innerText().catch(() => null)), text: flat(await d.innerText().catch(() => null)), buttons: (await d.getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x))}}; await s.snap(`${label}-window`);
        if (button) { await d.getByRole('button', {name: button, exact: true}).first().click(); await wait(1500); await s.loaded(8000); o.page = await s.snap(label); }
        return o;
    };

    // ------------------------------------------------------------------ publishing (U49)
    s.right = async (name) => { const b = s.region('controls-right').getByRole('button', {name, exact: true}); if (!(await b.count())) throw new Error(`"${name}" is not offered: ${JSON.stringify((await s.read()).right)}`); await b.first().click(); await wait(1200); };
    s.publish = async (vol) => {
        const offered = (await s.region('controls-right').getByRole('button').allInnerTexts()).map((x) => flat(x)); await s.right(offered.includes('Publish') ? 'Publish' : 'Schedule For Publication');
        const issue = () => s.top().locator('select[name="issueId"]');
        if (await issue().count()) { const v = await issue().locator('option').evaluateAll((os, x) => (os.find((o) => o.textContent.includes(`Vol. ${x} `)) || {}).value, String(vol)); await issue().selectOption(v); await s.top().getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(2000); }
        for (const n of ['Publish', 'Schedule For Publication']) { const b = s.top().getByRole('button', {name: n, exact: true}); if (await b.count()) { await b.last().click(); await wait(2000); await s.loaded(); return n; } }
        throw new Error(`no button that publishes: ${flat(await s.top().innerText(), 300)}`);
    };
    s.takeBack = async (name) => { await s.right(name); await page.getByRole('dialog', {name, exact: true}).getByRole('button', {name, exact: true}).click(); await wait(1800); await s.loaded(); };
    s.newVersion = async () => { await s.right('Create New Version'); const d = page.getByRole('dialog', {name: 'Create New Version', exact: true}); const w = page.waitForResponse((r) => /\/publications\/\d+\/version$/.test(new URL(r.url()).pathname), {timeout: T}); await d.getByRole('button', {name: 'Yes', exact: true}).click(); const r = await w; await wait(1800); return {status: r.status(), id: (await r.json().catch(() => ({}))).id, at: Date.now()}; };

    /** "Activity Log" › "History" as lines "date ¦ who ¦ event". */
    s.history = async (label) => {
        await s.panel().locator('[data-cy="sidemodal-header"]').getByRole('button', {name: 'Activity Log', exact: true}).click();
        const w = page.getByRole('dialog').filter({has: page.locator('.pkp_controllers_informationCenter')}).last(); await w.waitFor({timeout: T}); await w.locator('tr.gridRow').first().waitFor({timeout: 45000}); await wait(600);
        const rows = await w.locator('.ui-tabs-panel:visible tr.gridRow').evaluateAll((l) => l.map((tr) => [...tr.querySelectorAll(':scope > td')].map((c) => c.innerText.replace(/\s+/g, ' ').trim().replace(/^Settings /, '')).join(' ¦ ')));
        await s.snap(label, {rows}); await w.getByRole('button', {name: 'Close', exact: true}).first().click(); await w.waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); await wait(600); return rows;
    };
    /** The number on the header's Tasks bell. */
    s.bell = async () => { await page.goto(at('/dashboard/editorial')); await wait(900); return page.evaluate(() => { const b = [...document.querySelectorAll('header button, .app__header button, button')].find((e) => /^\s*Tasks/.test(e.innerText) || /Tasks/.test(e.getAttribute('aria-label') || '')); return b ? b.innerText.replace(/\s+/g, ' ').trim() : null; }); };
    /** The browser's own clock moved to another time zone. */
    s.zone = async (id) => { const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setTimezoneOverride', {timezoneId: id}); };
    return s;
}

/** The files the parts choose or drop, written once into this run's output folder. */
function files(app) {
    const dir = `${outFile('k2-files')}.d`; fs.mkdirSync(dir, {recursive: true}); const fixtures = path.join(app.suiteDir, 'fixtures', 'files');
    const xml = (title, enc = 'UTF-8') => `<?xml version="1.0" encoding="${enc}"?>\n<article article-type="research-article" xml:lang="en">\n  <front><article-meta><title-group><article-title>${title}</article-title></title-group></article-meta></front>\n  <body><p>${title}, body.</p></body>\n</article>\n`;
    const put = (name, data) => { const p = path.join(dir, name); fs.writeFileSync(p, data); return p; };
    return {
        article: path.join(fixtures, 'article.xml'), image: path.join(fixtures, 'figure.png'), plainPdf: path.join(fixtures, 'article.pdf'), text: path.join(fixtures, 'not-an-image.txt'), docx: path.join(fixtures, 'article.docx'),
        first: put('first.xml', xml('First JATS upload')), second: put('second.xml', xml('Second JATS upload')), third: put('third.xml', xml('Third JATS upload')),
        latin1: put('latin1.xml', Buffer.from(xml('Résumé of the birds', 'ISO-8859-1'), 'latin1')), accents: put('Müller study 1.xml', xml('Müller in Zürich')),
        realPdf: put('real.pdf', Buffer.concat([Buffer.from('%PDF-1.4\n%'), Buffer.from([0xe2, 0xe3, 0xcf, 0xd3]), Buffer.from('\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n')])),
        empty: put('empty.xml', ''), big: put('big.xml', xml(`Big JATS upload ${'x'.repeat(2_300_000)}`)),
    };
}

module.exports = {session, files, flat, rel, T};
