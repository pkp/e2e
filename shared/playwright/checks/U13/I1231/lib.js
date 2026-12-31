// Helpers of the chunk IK2 (housekeeping 2026-12-31), required by i1231.js beside it and by U15/I1231/i1231.js and U16/I1231/i1231.js.
// Not a script of its own. It wraps the kit: the slot's shared app lock is taken here (never run these scripts under bin/app-lock.sh, which
// would wait for itself), given up between two screens once held for HOLD seconds, and given up for good once an ownServer() copy stands.
const path = require('path'); const fs = require('fs'); const {spawn, execFileSync} = require('child_process');
const kit = require('../../../probe');
const REPO = path.resolve(__dirname, '../../../../..');

const HOLD = 150; let holder = null; let heldSince = 0; let appName = null; let never = false;
const take = () => new Promise((resolve, reject) => {
    if (never || holder) return resolve();
    const asked = Date.now(); const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: REPO, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject); h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); console.log(`[ik2] ${appName}: lock held after ${Math.round((heldSince - asked) / 1000)} s`); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
const forEachApp = (fn) => kit.forEachApp(async (app) => { appName = app.name; await take(); try { await fn(app); } finally { await give(); } });
const screen = async (...a) => { const s = await kit.screen(...a); if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } return s; };
const ownServer = async (app, ...a) => {
    const o = await kit.ownServer(app, ...a); await give(); never = true;
    const state = () => ['.', 'lib/pkp', 'lib/ui-library'].map((d) => { try { return execFileSync('git', ['-C', path.resolve(app.root, d), 'diff', '--stat', 'HEAD'], {encoding: 'utf8'}); } catch { return ''; } }).join('');
    const first = state(); const t = setInterval(() => { if (state() !== first) console.log(`[ik2] CHECKOUT CHANGED under the copy ${new Date().toISOString()}`); }, 10_000); t.unref(); return o;
};

const T = 30_000; const RUN = process.env.PROBE_RUN || 'r1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 600));
const rel = (u) => (u == null ? null : String(u).replace(/^https?:\/\/127[^/]+/, ''));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The run's books: facts by part, a part that dies keeps what it had and says so. */
function book(prefix, app) {
    const facts = {}; const parts = {};
    const sect = async (name, fn) => {
        const t0 = Date.now(); const o = {};
        try { await fn(o); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 8).join(' | ')}; console.log(`[${name} FAILED] ${app.name}`, parts[name].error); }
        facts[name] = o; console.log(`[${prefix} ${RUN}] ${app.name} ${name}`, JSON.stringify(o).slice(0, 300)); kit.record(`${prefix}-facts`, facts, {merge: true}); kit.record(`${prefix}-summary`, parts, {merge: true});
    };
    return {sect, facts};
}

// ---- pages as data ------------------------------------------------------------------------------------------------------------------------
/** Whether the page scrolls sideways, how far, and what stands outside the window. */
const WIDE = () => {
    const d = document.scrollingElement; const w = d.clientWidth; const at = d.scrollLeft; d.scrollLeft = 99999; const right = d.scrollLeft; d.scrollLeft = -99999; const left = d.scrollLeft; d.scrollLeft = at;
    const out = [...document.querySelectorAll('body *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > w + 1 || b.x < -1); }).map((e) => { const b = e.getBoundingClientRect(); return `${e.tagName.toLowerCase()}.${String(e.getAttribute('class') || '').trim().replace(/\s+/g, '.')} "${(e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24)}" ${Math.round(b.x)}..${Math.round(b.right)}`; });
    return {window: w, page: d.scrollWidth, scrolls: d.scrollWidth > w, right, left, direction: getComputedStyle(document.body).direction, outside: d.scrollWidth > w ? [...new Set(out)].slice(0, 14) : undefined};
};
/** Every summary of a list as data, with where its parts stand. */
const LIST = () => {
    const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const txt = (e) => (e ? f(e.innerText) : null); const box = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return {x: Math.round(b.x), right: Math.round(b.right), y: Math.round(b.y), bottom: Math.round(b.bottom)}; };
    const drawn = (e) => { if (!e) return null; const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return {x: Math.round(b.x), right: Math.round(b.right), y: Math.round(b.y), bottom: Math.round(b.bottom)}; };
    return [...document.querySelectorAll('.obj_article_summary, .obj_preprint_summary, .obj_monograph_summary')].map((x) => { const q = (s) => x.querySelector(s); const c = q('.cover img'); const p = q('.pages');
        const pd = drawn(p); const cb = box(c); return {title: txt(q('.title')), authors: txt(q('.authors, .author')), pages: txt(p), published: txt(q('.published, .date')), galleys: [...x.querySelectorAll('.galleys_links a')].map((g) => ({text: txt(g), ...box(g)})), at: {cover: cb, pages: pd, authors: drawn(q('.authors')), summary: box(x)}, pagesOnCover: !!(pd && cb && pd.right > cb.x && pd.x < cb.right && pd.y < cb.bottom && pd.bottom > cb.y)}; });
};
/** What a pointer meets down the cover of a summary. */
const SCAN = (x) => {
    const img = x.querySelector('.cover img'); img.scrollIntoView({block: 'center'}); const b = img.getBoundingClientRect(); const r = (e) => { if (!e) return null; const c = e.getBoundingClientRect(); return [Math.round(c.y - b.y), Math.round(c.bottom - b.y)]; };
    const run = (fx) => { const out = []; for (let y = 0.5; y < b.height; y += 1) { const e = document.elementFromPoint(b.x + b.width * fx, b.y + y); const a = e && e.closest('a'); const k = a ? 'link' : 'dead'; const l = out[out.length - 1]; if (l && l[0] === k) l[2] = Math.round(y + 0.5); else out.push([k, Math.round(y - 0.5), Math.round(y + 0.5)]); } return out; };
    const mid = run(0.5); const h = Math.round(b.height); const dead = mid.filter((s) => s[0] === 'dead').reduce((n, s) => n + s[2] - s[1], 0);
    return {cover: {w: Math.round(b.width), h}, middle: mid.map((s) => s.join(' ')), deadPx: dead, deadShare: Math.round(100 * dead / h), left: run(0.05).map((s) => s.join(' ')), right: run(0.95).map((s) => s.join(' ')), rows: Object.fromEntries(['title', 'subtitle', 'authors', 'keywords', 'details', 'published', 'galleys_links'].map((n) => [n, r(x.querySelector(`.${n}`))]))};
};
/** An item's page, a reader page or the Lens page as data. */
const PAGE = () => {
    const txt = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null); const p = (h) => (h || '').trim().replace(/^https?:\/\/127[^/]+/, ''); const box = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; };
    const o = {tab: document.title, h1: [...document.querySelectorAll('h1')].map(txt), chars: document.documentElement.innerHTML.length, bodyText: txt(document.body).length};
    const n = [...document.querySelectorAll('.cmp_notification, .galley_view_notice_message')].map(txt); if (n.length) o.notices = n;
    const root = document.querySelector('.obj_article_details, .obj_preprint_details, .obj_monograph_full');
    if (root) { o.galleys = [...root.querySelectorAll('.item.galleys a, .entry_details .galleys a')].map((a) => `${txt(a)} -> ${p(a.getAttribute('href'))}`); o.versions = [...root.querySelectorAll('.versions li')].map(txt); o.date = txt(root.querySelector('.item.published .published .value')); o.label = txt(document.querySelector('.preprint_label, .label_preprint')); }
    if (document.querySelector('header.header_view')) o.reader = {title: txt(document.querySelector('header.header_view a.title')), arrow: p((document.querySelector('header.header_view a.return') || {getAttribute: () => ''}).getAttribute('href')), download: !!document.querySelector('header.header_view a.download')};
    if (document.querySelector('.lens-article, .document .surface, #container .article')) o.lens = {siteHeader: !!document.querySelector('.pkp_structure_head, header.header_view'), links: [...document.querySelectorAll('a[href]')].filter((e) => e.getBoundingClientRect().width).map((e) => `${txt(e)} -> ${p(e.getAttribute('href'))}`).slice(0, 20), blocks: [...document.body.children].filter((e) => e.getBoundingClientRect().height > 1).map((e) => `${e.tagName}#${e.id}.${e.className} ${JSON.stringify(box(e))}`).slice(0, 8), window: [innerWidth, innerHeight], text: txt(document.body).slice(0, 700)};
    return o;
};

/** Something done on a page that ends in a page, a download or nothing. */
async function outcome(pg, act, {settle = 0, wait = 8000} = {}) {
    const hops = []; const files = []; let moved = 0; const from = pg.url();
    const onR = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === pg.mainFrame()) hops.push(`${r.status()} ${rel(r.url())}`); } catch { /* the frame went */ } }; const onD = (d) => files.push(d); const onN = (f) => { if (f === pg.mainFrame()) moved++; };
    pg.on('response', onR); pg.on('download', onD); pg.on('framenavigated', onN); let threw = null; await act().catch((e) => { threw = flat(e.message, 160); });
    for (const t0 = Date.now(); Date.now() - t0 < wait && !files.length && !moved;) await sleep(150);
    if (!files.length && moved) { await pg.waitForLoadState('load', {timeout: 40000}).catch(() => {}); await kit.idle(pg).catch(() => {}); } await sleep(300 + settle);
    pg.off('response', onR); pg.off('download', onD); pg.off('framenavigated', onN);
    const o = {hops, at: rel(pg.url()), stayed: !moved}; if (files.length) { const f = await files[0].path().catch(() => null); o.file = files[0].suggestedFilename(); o.bytes = f ? fs.statSync(f).size : null; o.path = f; } else { if (threw) o.threw = threw; if (moved) o.page = await pg.evaluate(PAGE).catch((e) => ({error: flat(e.message, 120)})); } return o;
}

/** The workflow of `main` by the manager: versions, dates, publishing. `ctx` a context path. */
function desk(page, app, prefix) {
    const isOJS = app.name === 'ojs'; const ENTRY = isOJS ? 'Publication Settings' : 'Preprint entry'; const PUB = isOJS ? 'Publish' : 'Post'; const UN = isOJS ? 'Unpublish' : 'Unpost';
    const snap = async (name) => { const s = await screen(page).catch((e) => ({error: flat(e.message, 200)})); kit.record(`${prefix}-${name}`, s); await kit.shot(page, `${prefix}-${name}`, {viewport: true}).catch(() => {}); return s; };
    const idle = async (ms = 700) => { await kit.idle(page); await sleep(ms); };
    async function details(scope, {stage, minor} = {}) {
        const o = {}; for (const [sel, val, forced] of [['select[name="versionStage"]', isOJS ? 'VoR' : 'AO', stage], ['select[name="versionIsMinor"]', 'false', minor]]) {
            const el = scope.locator(sel); if (!(await el.isVisible().catch(() => false))) continue; const n = /name="(\w+)"/.exec(sel)[1]; o[n] = {offered: (await el.locator('option').allInnerTexts()).map((x) => flat(x)), values: await el.locator('option').evaluateAll((os) => os.map((x) => x.value)), was: await el.inputValue()};
            if (forced !== undefined) await el.selectOption(String(forced)); else if (!o[n].was) await el.selectOption(val).catch(() => {}); o[n].set = await el.inputValue();
        } return o;
    }
    const open = async (ctx, id, pub, entry) => {
        await page.goto('about:blank'); await page.goto(app.url(`/index.php/${ctx}/en/dashboard/editorial?workflowSubmissionId=${id}&workflowMenuKey=publication_${pub}_titleAbstract`)); await idle(900);
        if (entry) { const l = page.getByRole('link', {name: entry, exact: true}).last(); await l.waitFor({timeout: T}); await l.click(); await idle(900); }
        await page.locator('[data-cy="workflow-primary-items"]').first().waitFor({timeout: T}).catch(() => {});
    };
    const save = async (name) => { const r = page.waitForResponse((x) => /\/publications\/\d+$/.test(x.url().split('?')[0]) && ['POST', 'PUT'].includes(x.request().method()), {timeout: T}).catch(() => null); await page.locator('[data-cy="workflow-primary-items"]').getByRole('button', {name: 'Save', exact: true}).last().click(); const x = await r; await idle(900); await snap(name); return x && x.status(); };
    return {snap, open, save, ENTRY,
        async create(ctx, id, pub, name, opts) {
            await open(ctx, id, pub); const link = page.getByRole('link', {name: 'Create New Version', exact: true}).last(); await link.waitFor({timeout: T}); await sleep(1200); await link.click();
            const w = page.getByRole('dialog').filter({has: page.locator('select[name="versionStage"]')}).last(); await w.locator('select[name="versionStage"]').waitFor({timeout: T}); await idle(900); const o = {window: await details(w, opts)}; await snap(`${name}-window`);
            const r = page.waitForResponse((x) => /\/publications\/\d+\/version/.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null); await w.getByRole('button', {name: 'Confirm', exact: true}).click(); const x = await r; o.status = x && x.status(); o.pub = x ? (await x.json().catch(() => ({}))).id : null; await w.waitFor({state: 'detached', timeout: T}).catch(() => {}); await idle(900); return o;
        },
        async setDate(ctx, id, pub, date, name) { await open(ctx, id, pub, ENTRY); const f = page.locator('[data-cy="workflow-primary-items"] input[name="datePublished"]').first(); await f.waitFor({timeout: T}); await f.fill(date); await f.blur(); return save(`${name}-saved`); },
        async retitle(ctx, id, pub, text, name) {
            await open(ctx, id, pub); const i = page.locator('iframe[id^="titleAbstract-title-control-en"]').first(); await i.waitFor({timeout: T}); const ed = (await i.getAttribute('id')).replace(/_ifr$/, ''); await page.waitForFunction((x) => window.tinymce && window.tinymce.get(x) && window.tinymce.get(x).initialized, ed, {timeout: T});
            await page.frameLocator(`[id="${ed}_ifr"]`).locator('body').click(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type(text); await sleep(300); return save(`${name}-saved`);
        },
        async publish(ctx, id, pub, name, opts) {
            await open(ctx, id, pub); const o = {}; const b = page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: isOJS ? /^(Schedule For Publication|Publish)$/ : /^Post$/}).first(); await b.waitFor({timeout: T}); await sleep(800); await b.click();
            const confirm = page.getByRole('dialog').filter({hasText: isOJS ? 'Are you sure you want to publish this?' : 'Are you sure you want to post this?'}).last(); const panel = page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'}).last();
            const which = await Promise.race([confirm.waitFor({timeout: T}).then(() => 'confirm'), ...(isOJS ? [panel.locator('select[name="versionStage"]').waitFor({timeout: T}).then(() => 'panel')] : [])]).catch(() => null); o.opened = which; await idle(700);
            if (which === 'panel') { o.details = await details(panel, opts); await snap(`${name}-panel`); await panel.getByRole('button', {name: 'Confirm', exact: true}).click(); await confirm.waitFor({timeout: T}); await idle(400); } else o.details = await details(confirm, opts);
            await snap(`${name}-confirm`); const r = page.waitForResponse((x) => /\/publications\/\d+\/publish/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null); await confirm.getByRole('button', {name: PUB, exact: true}).last().click(); const x = await r; o.status = x && x.status(); await page.getByRole('button', {name: UN, exact: true}).waitFor({timeout: T}).catch(() => {}); await idle(700); o.notices = (await snap(`${name}-done`)).notices; return o;
        },
        async unpublish(ctx, id, pub, name) {
            await open(ctx, id, pub); const b = page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: UN, exact: true}).first(); await b.waitFor({timeout: T}); await b.click(); const d = page.getByRole('dialog').filter({hasText: isOJS ? /unpublish/i : /unpost/i}).last(); await d.waitFor({timeout: T}); await idle(500); const o = {asks: flat(await d.innerText(), 300)};
            const r = page.waitForResponse((x) => /\/unpublish/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null); await d.getByRole('button', {name: UN, exact: true}).last().click(); const x = await r; o.status = x && x.status(); await idle(900); await snap(`${name}-done`); return o;
        }};
}
const versions = (app, id) => String(kit.sql(app, `select publication_id, coalesce(version_stage,'-'), version_major, version_minor, status, coalesce(date_published::text,'-') from publications where submission_id=${id} order by publication_id`)).split('\n').filter(Boolean);
const galleys = (app, id) => String(kit.sql(app, `select g.publication_id, g.galley_id, g.label, coalesce(g.url_path,'-'), coalesce(g.submission_file_id::text,'-') from publication_galleys g join publications p on p.publication_id=g.publication_id where p.submission_id=${id} order by 1,2`)).split('\n').filter(Boolean).map((r) => { const [pub, gid, label, path_, file] = r.split('|'); return {pub: Number(pub), id: Number(gid), label, path: path_, file}; });

/** Languages installed on the site and ticked under "UI" of a context, on screen; `app` an ownServer() bag. */
async function installLanguages(page, app, codes, contexts) {
    const o = {}; const settle = async (ms = 700) => { await kit.idle(page); await sleep(ms); await kit.idle(page); };
    const grid = async (address) => { await page.goto('about:blank'); await page.goto(app.url(address)); await settle(); await page.locator('#setup-button').first().click().catch(() => {}); await settle(300); await page.locator('#languages-button').locator('visible=true').first().click().catch(() => {}); await page.locator('#languageGridContainer tr.gridRow').first().waitFor({timeout: T}); await settle(500); };
    await kit.signIn(page, 'admin'); await grid('/index.php/index/en/admin/settings'); await page.locator('#languageGridContainer .header a').filter({hasText: 'Install Locale'}).first().click(); const f = page.locator('form#installLanguageForm').first(); await f.waitFor({timeout: T}); await settle(); for (const l of codes) await f.locator(`input[type=checkbox][value="${l}"]`).first().check();
    const w = page.waitForResponse((r) => /save-install-locale|saveInstallLocale/.test(r.url()), {timeout: 600_000}); await f.getByRole('button', {name: 'Save', exact: true}).first().click(); o.install = (await w).status(); await settle(1500);
    for (const c of contexts) { await grid(`/index.php/${c}/en/management/settings/website`); for (const l of codes) { const x = page.locator(`#languageGridContainer input[id^="select-cell-${l}-uiLocale"]`).first(); if (!(await x.isChecked())) { const z = page.waitForResponse((r) => /saveLanguageSetting|save-language-setting/.test(r.url()), {timeout: 60_000}).catch(() => null); await x.click(); await z; await settle(700); } o[`${c} ${l}`] = await x.isChecked(); } }
    return o;
}

module.exports = {...kit, forEachApp, screen, ownServer, T, RUN, sleep, flat, rel, esc, book, WIDE, LIST, SCAN, PAGE, outcome, desk, versions, galleys, installLanguages};
