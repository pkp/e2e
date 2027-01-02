// Helpers of k1.js here (U62 on stable-3_5_0, claim check, chunk K1): the "Installed Plugins" lists of a journal, of the site and
// of the Settings Wizard read as data, a row's box and links, the tabs' addresses. Requiring this file runs nothing.
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {launch, signIn, screen, shot, record, idle, ownServer} = kit;

const T = 30_000;
const ROOT = path.resolve(__dirname, '../../../../../../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const strip = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/csrfToken=[^&]+/, 'csrfToken=…');
const DENIED = /does not have access to this operation/i;

/** The app's shared lock: held for the seeding and the copy, and by the parts that read the plugin folder's own list. */
function takeLock(app) {
    return new Promise((resolve, reject) => {
        const h = spawn('bin/app-lock.sh', ['shared', app.name, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
        let given = false;
        h.on('error', reject);
        h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) resolve(() => (given ? Promise.resolve() : new Promise((done) => { given = true; h.on('exit', () => done()); h.stdin.end(); }))); });
    });
}
/** Seed on the fleet, copy it (one copy per entry of `configs`), give the lock up unless `hold`. */
async function copyOf(fleet, seed, {configs = [[]], hold = false} = {}) {
    const give = await takeLock(fleet);
    try {
        const S = await seed(fleet.api);
        const owns = [];
        for (const config of configs) owns.push(await ownServer(fleet, {config}));
        if (!hold) await give();
        return {S, owns, app: owns[0].app, give, close: async () => { for (const o of owns) o.close(); await give(); }};
    } catch (e) { await give(); throw e; }
}

/** One part's recorder: snapshots, facts, steps that never throw, browsers whose dialogs, notices and refusals are listed. */
function bench(part, dflt) {
    const F = {}, browsers = [];
    const snap = async (page, name, {full = false} = {}) => {
        const s = await screen(page).catch((e) => ({url: page.url(), error: flat(e.message, 200), text: {}, notices: []}));
        record(`${part}-${name}`, s);
        await shot(page, `${part}-${name}`, {viewport: !full}).catch(() => {});
        return s;
    };
    const step = async (name, fn) => {
        const t0 = Date.now();
        try { const r = await fn(); F[name] = r === undefined ? 'done' : r; } catch (e) { F[name] = {FAILED: flat(e.stack || e.message, 900)}; console.log(`[k1] ${dflt.name} ${part} ${name} FAILED ${String(e.message).split('\n')[0].slice(0, 200)}`); }
        record(`facts-${part}`, F);
        console.log(`[k1] ${dflt.name} ${part} ${name} ${Math.round((Date.now() - t0) / 1000)} s`);
        return F[name];
    };
    const open = async (who, {ctx, on = dflt} = {}) => {
        const b = await launch(on); browsers.push(b);
        const ev = {dialogs: [], bad: [], posts: [], grids: [], answers: []};
        b.page.on('dialog', (d) => { ev.dialogs.push(`${d.type()}: ${flat(d.message(), 200)}`); d.accept().catch(() => {}); });
        b.page.on('request', (r) => { if (/plugin-grid\/fetch-grid|plugin-gallery-grid\/fetch-grid/.test(r.url())) ev.grids.push(strip(r.url()).replace(/\?.*$/, '').replace(/^.*\/grid\//, '')); if (r.method() !== 'GET') ev.posts.push(`${r.method()} ${strip(r.url()).slice(0, 220)}`); });
        b.page.on('response', (r) => {
            if (r.status() >= 400 && !/plugin-gallery-grid/.test(r.url())) ev.bad.push(`${r.status()} ${r.request().method()} ${strip(r.url()).slice(0, 180)}`);
            if (/\/(enable|disable)(\?|$)/.test(r.url())) r.text().then((t) => ev.answers.push(`${r.status()} ${flat(t, 200)}`)).catch(() => {});
        });
        const as = async (u, c) => { await signIn(b.page, u, c ? {contextPath: c} : {}); await idle(b.page).catch(() => {}); };
        if (who) await as(who, ctx);
        const go = async (u) => { await b.page.goto('about:blank'); const r = await b.page.goto(on.url(u)).catch((e) => ({status: () => flat(e.message, 100)})); await idle(b.page).catch(() => {}); return r && r.status(); };
        return {page: b.page, ev, as, go, on, done: async () => { const i = browsers.indexOf(b); if (i >= 0) { browsers.splice(i, 1); await b.close(); } }};
    };
    return {F, snap, step, open, closeAll: async () => { for (const b of [...browsers]) await b.close().catch(() => {}); }};
}

// ── the lists ──────────────────────────────────────────────────────────────────────────────────────
const GRID = '.pkp_controllers_grid[id^="component-grid-settings-plugins-settingsplugingrid-"]:visible, .pkp_controllers_grid[id^="component-grid-admin-plugins-adminplugingrid-"]:visible';
const GALLERY = '.pkp_controllers_grid[id^="component-grid-plugins-plugingallerygrid-"]:visible';
const grid = (page) => page.locator(GRID).first();
const settleGrid = async (page) => { await grid(page).locator('tr.gridRow').first().waitFor({timeout: T}).catch(() => {}); await idle(page).catch(() => {}); await sleep(300); };

/** What the page answered: address, heading, refusal, windows. */
const at = async (page) => ({url: strip(page.url()), h1: flat(await page.locator('h1').first().innerText({timeout: 2000}).catch(() => null), 80), denied: DENIED.test(await page.locator('body').innerText().catch(() => '')), login: await page.locator('form#login').count(), window: flat((await page.locator('[role="dialog"]:visible').allInnerTexts().catch(() => [])).join(' | '), 200) || null});
/** The visible tab strips, the chosen tab of each starred. */
const tabs = (page) => page.evaluate(() => [...document.querySelectorAll('[role="tablist"]')].filter((l) => l.offsetParent).map((l) => [...l.querySelectorAll('[role="tab"]')].map((t) => `${t.innerText.trim()}${t.getAttribute('aria-selected') === 'true' ? '*' : ''}`).join(' | ')));

const ADDRESS = {website: (ctx) => `/index.php/${ctx}/management/settings/website`, site: () => '/index.php/index/en/admin/settings', wizard: (id) => `/index.php/index/en/admin/wizard/${id}`};
/** Open one of the three screens afresh and press its "Plugins" tab. */
async function openPlugins(B, where, key) {
    const {page, ev} = B, g0 = ev.grids.length;
    const o = {status: await B.go(ADDRESS[where](key)), ...(await at(page))};
    o.loadedBeforeTab = ev.grids.slice(g0);
    const tab = page.locator('#plugins-button').first();
    o.pluginsTab = await tab.count();
    if (!o.pluginsTab) return o;
    await tab.click(); await settleGrid(page);
    o.tabs = await tabs(page);
    return o;
}
const press = async (page, label) => { await page.getByRole('tab', {name: label, exact: true}).filter({visible: true}).first().click(); await idle(page).catch(() => {}); await sleep(500); };

function readGrid(page) {
    return grid(page).evaluate((g) => {
        const txt = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null), vis = (e) => !!(e && e.getClientRects().length);
        const weight = (e) => { if (!e) return null; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.textContent.trim() && !n.parentElement.closest('.pkp_screen_reader')) return getComputedStyle(n.parentElement).fontWeight; return null; };
        const form = g.querySelector('form');
        const sel = form && form.querySelector('select[name="category"]'), box = form && form.querySelector('input[name="pluginName"]');
        return {
            title: txt(g.querySelector('.header h4')), headerLinks: [...g.querySelectorAll('.header .actions a')].filter(vis).map(txt), cols: [...g.querySelectorAll('thead th')].filter(vis).map(txt),
            filter: form ? {shown: vis(form), category: sel && sel.options[sel.selectedIndex].text.trim(), options: sel && [...sel.options].map((x) => x.text.trim()), text: box && box.value, textName: box && (box.getAttribute('aria-label') || (box.labels && box.labels[0] && txt(box.labels[0])) || box.placeholder || null), buttons: [...form.querySelectorAll('button, input[type=submit]')].map((b) => (b.innerText || b.value || '').trim())} : null,
            cats: [...g.querySelectorAll('tbody.category_grid_body')].map((tb) => {
                const trs = [...tb.querySelectorAll('tr.gridRow')], next = tb.nextElementSibling, empty = next && next.classList.contains('category_placeholder') && vis(next) ? txt(next) : null;
                const head = trs[0], num = head && head.querySelector('.category_items_number');
                return {
                    heading: txt(head), headCls: head && head.className, weight: weight(head), numWeight: num ? weight(num) : null, number: num ? txt(num) : null, empty,
                    rows: trs.slice(1).filter(vis).map((tr) => {
                        const b = tr.querySelector('input[type=checkbox]'), ctl = tr.nextElementSibling && tr.nextElementSibling.classList.contains('row_controls') ? tr.nextElementSibling : null, tds = [...tr.querySelectorAll('td')];
                        const name = tds[0].cloneNode(true); name.querySelectorAll('.pkp_screen_reader, .row_actions').forEach((x) => x.remove());
                        return {id: tr.id.replace(/^.*-row-/, ''), name: name.textContent.replace(/\s+/g, ' ').trim(), desc: (txt(tds[1]) || '').length, ticked: b && b.checked, locked: b && b.disabled, arrow: !!tr.querySelector('a.show_extras, a.hide_extras'), links: ctl ? [...ctl.querySelectorAll('a')].map((a) => a.textContent.replace(/\s+/g, ' ').trim()) : []};
                    }),
                };
            }),
            weightOfRow: weight(g.querySelector('tbody.category_grid_body tr.gridRow:nth-of-type(2) td')),
            otherRows: [...g.querySelectorAll('tbody:not(.category_grid_body) tr')].filter(vis).map(txt).slice(0, 20), rowsOutsideCategories: g.querySelectorAll('tr.gridRow').length,
        };
    });
}
const rowsOf = (g) => g.cats.flatMap((c) => c.rows);
const brief = (g) => g.cats.map((c) => `${c.heading}${c.empty ? ` {${c.empty}}` : ''}: ${c.rows.map((r) => `${r.name}${r.ticked ? '[x]' : '[ ]'}${r.locked ? 'L' : ''}${r.arrow ? '>' : ''}`).join('; ')}`);
const find = (g, id) => { for (const c of g.cats) for (const r of c.rows) if (r.id === id) return `${c.heading.replace(/ \(.*$/, '')}: ${r.ticked ? 'ticked' : 'unticked'}${r.locked ? ', locked' : ''}${r.arrow ? `, arrow ${r.links.join('/')}` : ', no arrow'}`; return 'not listed'; };
const row = (page, id) => grid(page).locator(`tr.gridRow[id$="-row-${id}"]`).first();
const boxOf = (page, id) => row(page, id).locator('input[type=checkbox]').first();

/** Press a row's box alone, answer the window that asks; what asked, what was answered, the alert, the notice, the box right after. */
async function pressBox(B, id, answer = 'OK') {
    const {page, ev} = B, o = {};
    await row(page, id).waitFor({timeout: T}); const box = boxOf(page, id);
    o.before = await box.isChecked(); if (await box.isDisabled()) { o.locked = true; await box.click({force: true, timeout: 3000}).catch(() => {}); await sleep(500); o.after = await box.isChecked(); return o; }
    const d0 = ev.dialogs.length, a0 = ev.answers.length, p0 = ev.posts.length;
    await box.click({noWaitAfter: true}); await sleep(900);
    const dlg = page.locator('[role="dialog"]:visible').last();
    if (await dlg.count()) { o.window = flat(await dlg.innerText(), 200); await dlg.getByRole('button', {name: answer, exact: true}).first().click().catch((e) => { o.answerError = flat(e.message, 100); }); o.answered = answer; }
    o.notices = []; const end = Date.now() + 3500;
    while (Date.now() < end) { for (const n of await page.locator('.app__notifications .pkpNotification, .pkpNotification').allInnerTexts().catch(() => [])) { const x = flat(n.replace(/Close|×/g, ''), 200); if (!o.notices.includes(x)) o.notices.push(x); } await sleep(150); }
    await idle(page).catch(() => {});
    o.after = await boxOf(page, id).isChecked().catch(() => null);
    o.alerts = ev.dialogs.slice(d0); o.answers = ev.answers.slice(a0); o.posts = ev.posts.slice(p0).map((x) => x.replace(/\?.*$/, '').replace(/^.*\/grid\//, ''));
    const still = page.locator('[role="dialog"]:visible').last();
    if (await still.count()) o.windowLeft = {text: flat(await still.innerText(), 160), buttons: await still.locator('button').evaluateAll((bs) => bs.map((b) => `${b.innerText.trim() || b.getAttribute('aria-label')}${b.disabled ? ' (greyed)' : ''}`)), spinner: await still.locator('.pkp_spinner:visible, .pkpSpinner:visible').count()};
    return o;
}
/** Press a row's arrow, read the links it shows, press it again. */
async function pressArrow(page, id) {
    const r = row(page, id), a = r.locator('a.show_extras').first(); if (!(await a.count())) return 'no arrow';
    await a.click(); await sleep(500); const ctl = r.locator('xpath=following-sibling::tr[1]'); const links = (await ctl.locator('a:visible').allInnerTexts()).map((x) => flat(x, 40)); await r.locator('a.hide_extras').first().click({timeout: 5000}).catch(() => {}); await sleep(500); return {links, closed: !(await ctl.locator('a:visible').count())};
}
const searchLink = (page) => grid(page).locator('a.pkp_linkaction_search').first();
async function search(page, {text, category, how = 'button'}) {
    const f = grid(page).locator('form').first(); const o = {text, category, how, hiddenBefore: !(await f.isVisible())};
    if (o.hiddenBefore) { await searchLink(page).click(); await sleep(500); }
    if (category != null) await f.locator('select[name="category"]').selectOption({label: category}); if (text != null) await f.locator('input[name="pluginName"]').fill(text);
    const w = page.waitForResponse((r) => /fetch-grid/.test(r.url()), {timeout: 15_000}).catch(() => null);
    if (how === 'enter') await f.locator('input[name="pluginName"]').press('Enter'); else await f.locator('button, input[type=submit]').first().click();
    const r = await w; o.status = r && r.status(); await idle(page).catch(() => {}); await sleep(500);
    const g = await readGrid(page); o.hiddenAfter = !g.filter.shown; o.kept = {category: g.filter.category, text: g.filter.text}; o.list = g.cats.map((c) => `${c.heading}${c.empty ? ` {${c.empty}}` : ''}${c.rows.length ? `: ${c.rows.map((x) => x.name).join('; ')}` : ''}`); return o;
}
module.exports = {kit, T, sleep, flat, strip, takeLock, copyOf, bench, GRID, GALLERY, grid, settleGrid, at, tabs, ADDRESS, openPlugins, press, readGrid, rowsOf, brief, find, row, boxOf, pressBox, pressArrow, searchLink, search};
