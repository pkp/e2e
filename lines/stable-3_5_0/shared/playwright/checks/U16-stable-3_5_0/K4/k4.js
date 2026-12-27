// U16 on stable-3_5_0, claim check chunk K4: placing an article in categories, the picker, what a category's page lists over versions
// (spec lines/stable-3_5_0/docs/specs/U16-categories.md: Actors 42, 43; Fields 112-129; Rules 8 (8a-8c), 16, 17 (231-251, 332-362); Side
// effects 395-397; Settings 401-408; Cross-feature 453-465; register A3, retired A12, A27, A28; notes f, l, m, td4, td14, td18, td23).
//
// Scratch contexts per app and run (tag u16vk4<run>…): `c0` `c7` `c8` `c10` `c11` with that many categories (sub-categories counted), the
// wizard asking; `a` seven categories, two of them sub-categories called "Physics", the wizard not asking; `q` three categories, for the
// setting; OJS `n` no issue at all. PART= one or more of (comma separated, default all, this order; `seed` writes
// outFile('k4-seed.json'), which the others read, so a part alone needs a seed of the same PROBE_RUN; every part but `counts` and `typing`
// changes its own submissions, so a second run of one needs a new seed):
//   seed      contexts, users, submissions
//   counts    `c0`…`c11`: the entry page, the wizard's step, "Filters" on the three lists: boxes or typing box, text, order
//   typing    `c11` the wizard's typing box, by mouse and by keys, its chips, "Review" with and without a choice, kept when reopened;
//             `c8` the typing box of "Filters", applied, reloaded, closed without "Apply Filters"
//   save      16, 16b, 16c: a sub-category ticked alone; left unsaved five ways; saved with no issue; emptied
//   filter    17: "Categories" of "Filters" on the editors', the author's and the reviewer's list, sub-category and parent
//   pages     8, 8a, A3: signed out: published, unpublished, moved while published, scheduled, in the workflow, declined
//   versions  8b, 8c, A27: two versions in two categories, published and unpublished in turn; a version in no category
//   nextissue OJS, after `versions`: a published article's second version, without "Zoology", scheduled into a future issue
//   setting   Settings 1: read, left unsaved, "Yes", "No" after a category was picked
//   roles     Actors: who gets the entry page's boxes and may save them; an editorial role in the wizard
//   submit    the wizard submitted with a category that has a ticked editor: Participants, email, entry page, filter
//
// Run (each app twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U16-stable-3_5_0 PROBE_AGENT=ccK4 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U16-stable-3_5_0/K4/k4.js
// Facts: k4-facts-<run>-<app>.json; each screen k4-<label>-<run>-<app>.json / .png; parts that died: k4-summary. The wizard's steps come
// from ../../U21-stable-3_5_0/K4/lib.js; no other script or file is read.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql} = require('../../../probe');
const wizardKit = require('../../U21-stable-3_5_0/K4/lib.js').kit;

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'counts', 'typing', 'save', 'filter', 'pages', 'versions', 'nextissue', 'setting', 'roles', 'submit'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 500) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const exactly = (s) => new RegExp(`^\\s*${esc(s)}\\s*$`);
const bare = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php\/[^/]+/, '');
const LIST = [['applied', 'Applied Science', [['eng', 'Engineering'], ['comp', 'Computer Science']]], ['sci', 'Science', [['phys', 'Physics']]], ['zoo', 'Zoology'], ['arts', 'Arts'], ['hist', 'History'], ['music', 'Music'], ['law', 'Law'], ['med', 'Medicine']];
/** The first `n` categories of LIST, sub-categories counted. */
function some(n) {
    const out = []; let left = n;
    for (const [path, title, kids = []] of LIST) { if (!left) break; left--; const children = kids.slice(0, left).map(([p, t]) => ({path: p, title: t})); left -= children.length; out.push({path, title, ...(children.length ? {children} : {})}); }
    return out;
}

/** The field headed "Categories" in the last window (or the page): boxes or typing box, every word, seen or only heard. */
const FIELD = (r) => {
    const t = (e) => (e ? (e.textContent || '').replace(/\s+/g, ' ').trim() : null); const seen = (e) => { const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1 && !e.closest('.-screenReader, .sr-only'); };
    const f = [...r.querySelectorAll('.pkpFormField')].filter((x) => x.getClientRects().length && /^\s*Categories/.test(t(x.querySelector('legend, label, .pkpFormFieldLabel')) || '')).pop();
    const selectButton = [...document.querySelectorAll('button, a')].filter((b) => /Select Categories/i.test(t(b) || '')).length; if (!f) return {kind: 'no field', selectButton};
    const boxes = [...f.querySelectorAll('input[type=checkbox]')]; const typing = f.querySelector('input.pkpAutosuggest__input'); const d = f.querySelector('.pkpFormField__description');
    return {kind: boxes.length ? 'boxes' : typing ? 'typing box' : 'neither', label: t(f.querySelector('legend, label, .pkpFormFieldLabel')), description: t(d), lines: boxes.map((b) => `${b.checked ? '[x]' : '[ ]'} ${t(b.closest('label'))}`), disabled: boxes.filter((b) => b.disabled).length,
        ...(typing ? {inBox: typing.value, placeholder: typing.placeholder, chips: [...f.querySelectorAll('.pkpAutosuggest__selection')].map((c) => ({text: c.innerText.replace(/\s+/g, ' ').trim(), button: t(c.querySelector('button')), buttonDrawn: !!c.querySelector('button svg')})), heardOnly: [...f.querySelectorAll('.-screenReader, .sr-only')].map((e) => `${t(e)}${seen(e) ? ' (seen)' : ''}`), words: f.innerText.replace(/\s+/g, ' ').trim(), names: {label: typing.labels && typing.labels[0] ? t(typing.labels[0]) : null, describedBy: (typing.getAttribute('aria-describedby') || '').split(/\s+/).map((i) => t(document.getElementById(i))).filter(Boolean)}} : {}), selectButton};
};

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n); const W = wizardKit(app);
    const ENTRY = isOJS ? 'Issue' : isOMP ? 'Catalog Entry' : 'Preprint entry'; const PUBLISH = isOPS ? 'Post' : 'Publish'; const UNPUBLISH = isOPS ? 'Unpost' : 'Unpublish';
    const WORD = isOPS ? 'preprints' : 'catalog'; const ITEM = isOJS ? 'article/view' : isOMP ? 'catalog/book' : 'preprint/view'; const STEP = isOPS ? 'For Readers' : 'For the Editors';
    const facts = {}; const parts = {}; const seedFile = outFile('k4-seed.json'); let S = !on('seed') && fs.existsSync(seedFile) ? JSON.parse(fs.readFileSync(seedFile)) : null;
    const {page, close} = await launch(app); const guest = await launch(app); const g = guest.page; const asked = []; const bad = []; const sent = [];
    page.on('dialog', async (d) => { asked.push(`${d.type()}: ${flat(d.message(), 160)}`); await d.accept().catch(() => {}); });
    for (const p of [page, g]) { p.on('response', (r) => { if (r.status() >= 400 && !/plugin-gallery/.test(r.url())) bad.push(`${r.status()} ${r.request().method()} ${bare(r.url())}`); }); p.on('pageerror', (e) => bad.push(`script ${e.message}`)); }
    page.on('response', (r) => { const q = r.request(); if (q.method() !== 'GET' && /\/publications\/\d+/.test(r.url())) sent.push(`${r.status()} ${q.headers()['x-http-method-override'] || q.method()} ${bare(r.url()).replace(/^.*\/api\/v1/, '')} ${(decodeURIComponent((q.postData() || '').replace(/%(?![0-9A-F]{2})/gi, '%25')).match(/categoryIds[^&]*/g) || []).join('&').slice(0, 200)}`); });
    const at = (c, p) => app.url(`/index.php/${S.path[c] || c}/en${p}`);
    const snapOf = async (p, name, extra = {}, opts = {}) => { let s; try { s = await screen(p); } catch (e) { s = {error: flat(e.message), text: {}, notices: []}; } record(`k4-${name}`, {...s, ...extra}); await shot(p, `k4-${name}`, opts).catch(() => {}); return s; };
    const snap = (name, extra, opts) => snapOf(page, name, extra, opts);
    async function sect(name, fn) {
        if (!on(name)) return; const t0 = Date.now(); const o = {}; asked.splice(0); bad.splice(0); sent.splice(0);
        try { await fn(o); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 8).join(' | ')}; console.log(`[${name} FAILED]`, parts[name].error); await snap(`zz-failed-${name}`).catch(() => {}); }
        o.badAnswers = bad.splice(0); o.dialogs = asked.splice(0); facts[name] = o; console.log(`[k4 ${RUN}] ${app.name} ${name}`, JSON.stringify(parts[name]).slice(0, 700)); record('k4-facts', facts, {merge: true}); record('k4-summary', parts, {merge: true});
    }
    let who = null; const as = async (c, u) => { const name = u === 'admin' ? 'admin' : `${S.path[c]}${u}`; if (who === `${c} ${name}`) return; await signIn(page, name, {contextPath: S.path[c]}); await idle(page); who = `${c} ${name}`; };
    const id = (k) => S.subs[k].id; const ctxOf = (k) => S.subs[k].ctx;

    // ---- the workflow
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`);
    async function open(k, {list = 'editorial'} = {}) {
        await page.goto('about:blank'); await page.goto(at(ctxOf(k), `/dashboard/${list}?workflowSubmissionId=${id(k)}`)); await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T}).catch(() => {});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: T}).catch(() => {}); await idle(page); await sleep(500);
    }
    const menu = () => page.evaluate(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d ? [...d.querySelectorAll('nav a')].filter((a) => a.getClientRects().length).map((a) => a.textContent.replace(/\s+/g, ' ').trim()) : null; });
    async function press(label) { const l = panel().locator('nav a:visible').filter({hasText: exactly(label)}).last(); if (!(await l.count())) return false; await l.click({timeout: 10_000}); await idle(page); await sleep(900); return true; }
    const field = () => region('primary-items').evaluate(FIELD).catch((e) => ({error: flat(e.message, 160)}));
    const left = async () => flat(await region('controls-left').innerText().catch(() => null), 200);
    /** The entry page's "Categories", the workflow opened afresh. */
    async function entry(k, name, o = {}) { await open(k, o); const m = await menu(); if (!(await press(ENTRY))) { if (name) await snap(name, {menu: m}); return {missing: ENTRY, menu: m}; } const f = await field(); if (name) await snap(name, {field: f}); return f; }
    const box = (line) => region('primary-items').locator('.pkpFormField').filter({hasText: /^\s*Categories/}).last().locator('label').filter({hasText: exactly(line)}).locator('input');
    const tick = async (...lines) => { for (const l of lines) await box(l).first().check(); await sleep(200); };
    const untick = async (...lines) => { for (const l of lines) await box(l).first().uncheck(); await sleep(200); };
    const saveButton = () => region('primary-items').locator('.pkpFormPage__footer button').last();
    async function save(name) {
        sent.splice(0); const n = asked.length; const w = page.waitForResponse((r) => /\/publications\/\d+(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await saveButton().click({timeout: 8000}); await w; await sleep(500);
        const status = flat(await region('primary-items').locator('.pkpFormPage__status').innerText().catch(() => null), 80); await idle(page); await sleep(500); const f = await field(); const s = await snap(name, {field: f});
        const issue = isOJS ? flat(await region('primary-items').locator('.pkpFormField').filter({hasText: /^\s*Issue/}).first().innerText().catch(() => null), 200) : undefined; return {sent: sent.splice(0), status, field: f, notices: s.notices, asked: asked.slice(n), issue, errors: await region('primary-items').locator('.pkpFieldError:visible').allInnerTexts().catch(() => null)};
    }
    const dialogButton = (name) => page.locator('[data-cy="dialog"]').last().getByRole('button', {name, exact: true});
    async function right(name) { const b = region('controls-right').getByRole('button', {name, exact: true}); if (!(await b.count())) return null; await b.first().click({timeout: 8000}); await idle(page); await sleep(1200); return flat(await page.getByRole('dialog').last().innerText().catch(() => null), 400); }
    async function create() { const ask = await right('Create New Version'); if (!ask) return {missing: 'Create New Version', right: flat(await region('controls-right').innerText().catch(() => null))}; await dialogButton('Yes').click(); await idle(page); await sleep(2500); return {ask, left: await left()}; }
    /** The publish button; on a journal the issue window first when the version has no issue. */
    async function publish(issue = 'Vol. 1 No. 1 (2025)') {
        await press('Title & Abstract'); const o = {}; if (!(await right(PUBLISH)) && !(isOJS && (await right('Schedule For Publication')))) return {missing: PUBLISH, right: flat(await region('controls-right').innerText().catch(() => null))};
        const top = page.getByRole('dialog').last(); const sel = top.locator('select[name="issueId"]');
        if (isOJS && (await sel.count())) { const n = await sel.evaluate((s, x) => [...s.options].findIndex((z) => z.textContent.trim().startsWith(x)), issue); await sel.selectOption({index: n}); await sleep(300); await top.getByRole('button', {name: 'Save', exact: true}).last().click(); await idle(page); await sleep(2200); o.issue = issue; }
        const b = page.locator('.pkpWorkflow__publishModal .pkpFormPage__footer button').last(); if (!(await b.count())) return {...o, noWindow: flat(await page.getByRole('dialog').last().innerText(), 300)};
        o.window = flat(await page.locator('.pkpWorkflow__publishModal').last().innerText(), 200); o.jobsBefore = jobs(); await b.click({timeout: 8000}); await idle(page); await sleep(2000); o.left = await left(); return o;
    }
    async function takeBack() { await press('Title & Abstract'); const ask = (await right(UNPUBLISH)) || (await right('Unschedule')); if (!ask) return {missing: UNPUBLISH, right: flat(await region('controls-right').innerText().catch(() => null))}; const jobsBefore = jobs(); await page.locator('[data-cy="dialog"]').last().getByRole('button').first().click(); await idle(page); await sleep(2000); return {ask, jobsBefore, left: await left()}; }
    /** "All Versions": the version numbered `n`. */
    async function version(n) { await press('Title & Abstract'); const b = region('controls-left').locator('button[aria-haspopup="menu"]').last(); await b.click(); await sleep(500); const items = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); await page.getByRole('menuitem').nth(n - 1).click(); await idle(page); await sleep(1500); return {items, left: await left()}; }
    /** Queued jobs, and the first one's id: a job that ran is gone from the table. */
    const jobs = () => sql(app, `select count(*)||' queued, first '||coalesce(min(id)::text,'-') from jobs`).trim();
    const stored = (k) => sql(app, `select p.version||': '||coalesce(string_agg(c.path, ',' order by c.path),'-')||' status '||p.status||(case when s.current_publication_id=p.publication_id then ' current' else '' end) from publications p join submissions s using (submission_id) left join publication_categories pc on pc.publication_id=p.publication_id left join categories c on c.category_id=pc.category_id where p.submission_id=${id(k)} group by p.publication_id, p.version, p.status, s.current_publication_id order by p.publication_id`).trim().split('\n');

    // ---- the visitor
    async function catPage(c, path, name) {
        const r = await g.goto(at(c, `/${WORD}/category/${path}`)); await idle(g); const x = await g.evaluate(() => { const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const m = document.querySelector('.page_catalog_category') || document.body; return {h1: t(m.querySelector('h1')), count: t(m.querySelector('.article_count, .monograph_count, .preprint_count')), items: [...m.querySelectorAll('.obj_article_summary .title, .obj_monograph_summary .title, .obj_preprint_summary .title')].map(t), sub: [...m.querySelectorAll('nav.subcategories a')].map(t), sentence: [...m.querySelectorAll('p')].map(t).filter((y) => /yet/.test(y || ''))}; });
        if (name) await snapOf(g, name, {look: x}); return {http: r.status(), ...x};
    }
    async function itemPage(k, name) { const r = await g.goto(at(ctxOf(k), `/${ITEM}/${id(k)}`)); await idle(g); const cats = await g.locator('ul.categories a, .item.categories a').evaluateAll((e) => e.map((x) => `${x.textContent.replace(/\s+/g, ' ').trim()} → ${x.getAttribute('href').replace(/^.*\//, '')}`)); if (name) await snapOf(g, name); return {http: r.status(), cats, landed: bare(g.url())}; }
    const brief = (x) => `${x.http} "${x.count}" [${x.items.join(' | ')}]${x.sentence.length ? ` ${x.sentence.join(' ')}` : ''}`;
    async function visitor(c, paths, k, name) { const o = {}; for (const p of paths) o[p] = brief(await catPage(c, p, name && `${name}-${p}`)); if (k) { o.itemPage = await itemPage(k, name && `${name}-item`); o.stored = stored(k); } o.jobs = jobs(); return o; }

    // ---- the lists' "Filters"
    const win = () => page.locator('[role="dialog"]:visible').last();
    async function filters(c, list, view, name) {
        await page.goto('about:blank'); await page.goto(at(c, `/dashboard/${list}?currentViewId=${view}`)); await idle(page); const b = page.getByRole('button', {name: 'Filters', exact: true}).first(); if (!(await b.count())) { await snap(name); return {noFiltersButton: bare(page.url())}; }
        await b.click(); await sleep(1200); await idle(page); const f = await win().evaluate(FIELD); await snap(name, {field: f}); return {...f, fields: await win().locator('legend, .pkpFormFieldLabel').allInnerTexts().then((x) => [...new Set(x.map((y) => flat(y, 60)))]), words: flat(await win().innerText(), 600)};
    }
    const listNow = async () => ({chips: (await page.locator('button:has-text("Clear filter")').allInnerTexts()).map((x) => flat(x)), rows: (await page.locator('table tbody tr:visible').allInnerTexts()).map((x) => flat(x, 140)), url: bare(page.url()), heading: flat(await page.locator('h1').first().innerText().catch(() => null))});
    async function apply(name) { const w = page.waitForResponse((r) => /_submissions(?!\/viewsCount)/.test(r.url()), {timeout: 8000}).catch(() => null); await win().getByRole('button', {name: 'Apply Filters', exact: true}).click(); const r = await w; await sleep(700); await idle(page); await sleep(400); const x = {...(await listNow()), request: r ? bare(r.url()).replace(/^.*_submissions/, '_submissions') : 'none', status: r && r.status()}; if (name) await snap(name, {list: x}); return x; }
    /** Tick exactly these boxes of "Filters" and apply: what the list then holds. */
    async function filterBy(c, list, view, lines, name) { const f = await filters(c, list, view, `${name}-window`); if (f.kind !== 'boxes') return f; for (const l of lines) await win().locator('label').filter({hasText: exactly(l)}).locator('input').check(); const x = await apply(name); return {rows: x.rows, chips: x.chips, request: x.request, status: x.status}; }

    // ---- Settings › Workflow › Submission › "Metadata"
    const group = () => page.locator('fieldset.pkpFormField, .pkpFormField').filter({has: page.locator('input[name="submitWithCategories"]')}).last(); const radio = (l) => group().locator('label').filter({hasText: exactly(l)}).locator('input');
    async function metadata(name) { await page.goto('about:blank'); await page.goto(at('q', '/management/settings/workflow')); await idle(page); await page.locator('#metadata-button').click(); await idle(page); await sleep(600); const x = {words: flat(await group().innerText(), 500), chosen: await group().locator('input').evaluateAll((e) => e.filter((i) => i.checked).map((i) => i.closest('label').innerText.trim()))}; if (name) await snap(name, x); return x; }
    async function saveMetadata() { const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await page.locator('form').filter({has: page.locator('input[name="submitWithCategories"]')}).first().getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await idle(page); await sleep(600); return r && r.status(); }

    await sect('seed', async (o) => {
        const t = tag(`u16vk4${RUN}`); S = {t, path: {}, subs: {}}; const N = {m: ['Mona', 'Manager', 'manager'], w: ['Wim', 'Writer', 'author'], v: ['Vera', 'Second', 'author'], s: ['Sena', 'Section', 'sectionEditor'], k: ['Kari', 'Category', 'sectionEditor'], u: ['Una', 'Unassigned', 'sectionEditor'], ...(isOPS ? {b: ['Bo', 'Board', 'editorialBoardMember']} : {e: ['Edna', 'Editor', 'editor'], c: ['Cora', 'Copyeditor', 'copyeditor'], l: ['Leo', 'Layout', 'layoutEditor'], f: ['Fia', 'Funding', 'funding'], x: ['Xena', 'Reviewer', 'externalReviewer']})};
        const ctx = async (key, users, extra = {}) => { const p = `${t}${key}`; S.path[key] = p; await app.api.createContext({tag: p, context: {path: p, name: `K4 ${key}`}, users: users.filter((u) => N[u]).map((u) => ({username: `${p}${u}`, givenName: N[u][0], familyName: N[u][1], roles: [N[u][2]], ...(extra.ticked && !isOPS && extra.ticked[u] ? {categories: extra.ticked[u]} : {})})), ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}), ...(isOJS && !extra.noIssue ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2027}]} : {}), ...(extra.categories ? {categories: extra.categories} : {}), ...(extra.ask ? {submitWithCategories: true} : {})}); };
        for (const n of [0, 7, 8, 10, 11]) await ctx(`c${n}`, ['m', 'w', 'x', ...(n === 11 ? ['k', 'e'] : [])], {categories: n ? some(n) : null, ask: true, ...(n === 11 ? {ticked: {k: ['arts', 'eng']}} : {})});
        await ctx('a', ['m', 'w', 'v', 's', 'k', 'u', 'b', 'e', 'c', 'l', 'f', 'x'], {categories: [{path: 'zoo', title: 'Zoology'}, {path: 'sci', title: 'Science', children: [{path: 'phys', title: 'Physics'}]}, {path: 'arts', title: 'Arts', children: [{path: 'aphys', title: 'Physics'}]}, {path: 'oceans', title: 'Oceans'}, {path: 'rivers', title: 'Rivers'}]});
        await ctx('q', ['m', 'w', 's', 'e'], {categories: [{path: 'sci', title: 'Science', children: [{path: 'phys', title: 'Physics'}]}, {path: 'arts', title: 'Arts'}]}); if (isOJS) await ctx('n', ['m', 'w'], {noIssue: true, categories: [{path: 'sci', title: 'Science', children: [{path: 'phys', title: 'Physics'}]}]});
        const mk = async (k, c, spec = {}, by = 'w') => { const p = S.path[c]; const r = await app.api.createSubmission({tag: `${p}${k}`, context: p, submitter: `${p}${by}`, title: `${k} item`, ...spec}); S.subs[k] = {ctx: c, id: r.submissionId, pub: r.publicationId}; };
        const prod = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']}; const live = {...prod, published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {})}; const draft = {submitted: false, ...(isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]})};
        const review = (c) => (isOPS ? {} : {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: `${S.path[c]}x`, status: 'accepted'}]}]});
        for (const n of [0, 7, 8, 10, 11]) { await mk(`N${n}`, `c${n}`, {...review(`c${n}`), ...(n > 7 ? {categories: ['eng']} : {})}); await mk(`D${n}`, `c${n}`, draft); }
        await mk('D11b', 'c11', draft); await mk('D11c', 'c11', draft); await mk('D11d', 'c11', draft); await mk('Plain8', 'c8', review('c8'));
        for (const k of ['Save', 'Leave']) await mk(k, 'a', prod); await mk('Fphys', 'a', {...review('a'), categories: ['phys']}); await mk('Fsci', 'a', {...review('a'), categories: ['sci']}); await mk('Fnone', 'a', review('a'));
        await mk('OnlySub', 'a', {...live, categories: ['aphys']}); await mk('Pub', 'a', {...prod, categories: ['phys', 'sci']}); await mk('Work', 'a', {...prod, categories: ['zoo']}); await mk('Declined', 'a', {decisions: [isOPS ? 'decline' : 'initialDecline'], categories: ['zoo']}); if (isOJS) await mk('Sched', 'a', {...prod, categories: ['zoo']});
        await mk('Two', 'a', {...live, categories: ['oceans']}); await mk('Left', 'a', {...live, categories: ['oceans', 'arts']}); await mk('Copy', 'a', {...live, categories: ['phys', 'zoo']});
        await mk('Roles', 'a', {...prod, participants: [{username: `${S.path.a}s`, role: 'sectionEditor', canChangeMetadata: true}, {username: `${S.path.a}k`, role: 'sectionEditor', canChangeMetadata: false}, {username: `${S.path.a}v`, role: 'author', canChangeMetadata: true}, ...(isOPS ? [] : [{username: `${S.path.a}c`, role: 'copyeditor'}, {username: `${S.path.a}l`, role: 'layoutEditor'}, {username: `${S.path.a}f`, role: 'funding'}])]});
        for (const k of ['Q1', 'Q2']) await mk(k, 'q', draft); await mk('Qm', 'q', draft, 'm'); await mk('Qs', 'q', draft, 's'); if (isOJS) await mk('NoIssue', 'n', prod);
        fs.writeFileSync(seedFile, JSON.stringify(S, null, 1)); o.seed = S; note(`K4 [${app.name}] ${RUN}: scratch contexts ${t}c0, c7, c8, c10, c11 (that many categories), a (seven, versions and roles), q (the setting)${isOJS ? ', n (no issue)' : ''}`);
    });
    if (!S) throw new Error('no seed of this PROBE_RUN');

    await sect('counts', async (o) => {
        for (const n of [0, 7, 8, 10, 11]) {
            const c = `c${n}`; const x = (o[c] = {inDb: sql(app, `select count(*) from categories c join ${app.contextTables.table} j on j.${app.contextTables.id}=c.context_id where j.path='${S.path[c]}'`).trim()});
            await as(c, 'm'); x.entry = await entry(`N${n}`, `co-${c}-entry`); x.filtersEditor = await filters(c, 'editorial', 'active', `co-${c}-filters-editor`);
            await as(c, 'w'); x.filtersAuthor = await filters(c, 'mySubmissions', 'active', `co-${c}-filters-author`); if (!isOPS) { await as(c, 'x'); x.filtersReviewer = await filters(c, 'reviewAssignments', 'reviewer-assignments-all', `co-${c}-filters-reviewer`); }
            const w = await W.session(`${S.path[c]}w`, S.path[c], `k4-co-${c}-wizard`); try { await W.open(w, id(`D${n}`)); await W.goOn(w.page, STEP); await sleep(1200); x.wizard = await w.page.locator('main').first().evaluate(FIELD); await w.snap('step', {field: x.wizard}); if (n === 7) { await W.toReview(w.page); const r = await W.readReview(w.page); x.reviewNone = r.panels.map((y) => (y.text.match(/Categories.{0,60}/) || [])[0]).filter(Boolean); await w.snap('review'); } if (n === 0) { await W.toReview(w.page); x.reviewNoCategory = (await W.readReview(w.page)).panels.some((y) => /Categories/.test(y.text)); await w.snap('review'); } } finally { await w.close(); }
        }
        await loc(page, 'Filters: the typing box', page.locator('.pkpAutosuggest__input'));
    });

    /** What a typing box does with a text: the lines offered. */
    const typer = (p, f) => { const b = () => f().locator('input.pkpAutosuggest__input'); return {b, offered: () => p.locator('.autosuggest__results-item:visible').allInnerTexts().then((x) => x.map((y) => flat(y))), async type(text) { await b().click(); await b().press('Control+A'); await b().press('Delete'); await b().pressSequentially(text, {delay: 40}); await sleep(700); return p.locator('.autosuggest__results-item:visible').allInnerTexts().then((x) => x.map((y) => flat(y))); }, async pick(line) { await p.locator('.autosuggest__results-item:visible').filter({hasText: exactly(line)}).first().click(); await sleep(700); }}; };
    await sect('typing', async (o) => {
        const w = await W.session(`${S.path.c11}w`, S.path.c11, 'k4-ty'); const p = w.page; const f = () => p.locator('.pkpFormField.pkpAutosuggest').filter({hasText: /^\s*Categories/}).last(); const Y = typer(p, f); const read = () => p.locator('main').first().evaluate(FIELD); const catId = sql(app, `select category_id from categories c join ${app.contextTables.table} j on j.${app.contextTables.id}=c.context_id where j.path='${S.path.c11}' and c.path='hist'`).trim();
        try {
            await W.open(w, id('D11b')); await W.goOn(p, STEP); await sleep(1200); o.empty = await read(); o.offers = {}; await Y.b().click(); await sleep(500); o.offers['(nothing typed)'] = await Y.offered(); for (const x of ['sci', 'SCI', 'Applied Science', 'engin', 'science >', 'zzz', '>']) o.offers[x] = await Y.type(x); o.offers['the number the app keeps "History" under'] = await Y.type(catId);
            await Y.type('sci'); await w.snap('sci'); await Y.pick('Applied Science > Engineering'); o.picked = await read(); await w.snap('picked', {field: o.picked}); o.offers['sci, one chosen, its text left as it was'] = await Y.offered(); o.offers['sci again, one chosen'] = await Y.type('sci'); await Y.pick('Science > Physics'); o.two = await read();
            await f().getByRole('button', {name: 'Remove Applied Science > Engineering', exact: true}).click(); await sleep(600); o.removed = await read(); await w.snap('removed', {field: o.removed}); o.offers['sci, Engineering taken off'] = await Y.type('sci');
            o.keys = {}; await Y.type('art'); await Y.b().press('ArrowDown'); await sleep(200); await Y.b().press('Enter'); await sleep(700); o.keys.downEnter = (await read()).chips.map((x) => x.text); await Y.type('mus'); await Y.b().press('Enter'); await sleep(700); o.keys.enterAlone = {chips: (await read()).chips.map((x) => x.text), step: await W.curStep(p)}; await Y.type('hist'); await Y.b().press('Escape'); await sleep(600); o.keys.escape = {offered: await Y.offered(), box: (await read()).inBox}; await Y.b().press('Control+A'); await Y.b().press('Delete'); await Y.b().press('Backspace'); await sleep(500); o.keys.backspaceInEmptyBox = (await read()).chips.map((x) => x.text); await Y.b().press('Shift+Tab'); await sleep(200); o.keys.shiftTab = await p.evaluate(() => document.activeElement.textContent.trim().slice(0, 60)); await p.keyboard.press('Enter'); await sleep(600); o.keys.enterOnRemove = (await read()).chips.map((x) => x.text); o.wordTypedNotPicked = await Y.type('Zoology'); await p.keyboard.press('Tab'); await sleep(400); o.beforeReview = await read();
            await W.toReview(p); const r = await W.readReview(p); o.review = r.panels.map((y) => (y.text.match(/Categories.{0,120}/) || [])[0]).filter(Boolean); await w.snap('review', r); o.saved = stored('D11b'); await W.open(w, id('D11b')); await W.goOn(p, STEP); await sleep(1200); o.reopened = await read(); await w.snap('reopened', {field: o.reopened});
            for (const b of o.reopened.chips) await f().getByRole('button', {name: b.button, exact: true}).click(); await sleep(600); o.emptied = await read(); await W.toReview(p); o.reviewEmptied = (await W.readReview(p)).panels.map((y) => (y.text.match(/Categories.{0,60}/) || [])[0]).filter(Boolean); await w.snap('review-emptied'); o.savedEmptied = stored('D11b');
        } finally { o.wizardDialogs = w.dialogs; o.wizardErrors = w.errors; await w.close(); }
        // letters typed, no suggestion picked, the box left with the mouse
        const w2 = await W.session(`${S.path.c11}w`, S.path.c11, 'k4-ty-left'); try {
            const q = w2.page; const f2 = () => q.locator('.pkpFormField.pkpAutosuggest').filter({hasText: /^\s*Categories/}).last(); const Q = typer(q, f2); const now = async () => { const x = await q.locator('main').first().evaluate(FIELD); return {box: x.inBox, chips: (x.chips || []).map((y) => y.button)}; }; const L = (o.leftWithLetters = {}); const clear = async () => { for (const y of (await now()).chips) await f2().getByRole('button', {name: y, exact: true}).click(); await sleep(300); };
            await W.open(w2, id('D11d')); await W.goOn(q, STEP); await sleep(1200); await Q.type('sci'); await w2.snap('typed'); await f2().locator('.pkpFormField__description').click(); await sleep(800); L.pressBeside = await now(); await w2.snap('pressed-beside', L.pressBeside); await clear(); await Q.type('zzz'); await f2().locator('.pkpFormField__description').click(); await sleep(800); L.noMatch = await now(); await Q.type('sci'); await Q.b().press('Control+A'); await Q.b().press('Delete'); await sleep(500); await f2().locator('.pkpFormField__description').click(); await sleep(800); L.lettersDeleted = await now(); await clear();
            if (isOPS) await q.getByRole('radio', {name: 'This preprint has not been published elsewhere.', exact: true}).check(); await Q.type('sci'); await W.goOn(q, 'Review'); const r = await W.readReview(q); L.continueReview = r.panels.map((y) => (y.text.match(/Categories.{0,80}/) || [])[0]).filter(Boolean); await w2.snap('continue-review', r); L.stored = stored('D11d');
        } finally { await w2.close(); }
        const F = (o.filters = {}); await as('c8', 'm'); await filters('c8', 'editorial', 'active', 'ty-filters-letters'); { const Z0 = typer(page, () => win().locator('.pkpFormField.pkpAutosuggest').filter({hasText: /^\s*Categories/}).last()); await Z0.type('sci'); F.lettersThenApply = await apply('ty-filters-letters-applied'); }
         F.window = await filters('c8', 'editorial', 'active', 'ty-filters'); const ff = () => win().locator('.pkpFormField.pkpAutosuggest').filter({hasText: /^\s*Categories/}).last(); const Z = typer(page, ff); const readF = () => win().evaluate(FIELD); F.offers = {}; for (const x of ['sci', 'SCI', 'Applied Science', 'zzz']) F.offers[x] = await Z.type(x); await Z.type('sci'); await snap('ty-filters-sci', {}, {viewport: true}); await Z.pick('Applied Science > Engineering'); F.picked = await readF(); await snap('ty-filters-picked', {field: F.picked}); F.again = await Z.type('sci'); await Z.b().press('Escape'); await sleep(300);
                F.applied = await apply('ty-filters-applied'); await page.reload(); await idle(page); await sleep(800); F.reloaded = await listNow(); await snap('ty-filters-reloaded', {list: F.reloaded}); await page.getByRole('button', {name: 'Filters', exact: true}).first().click(); await sleep(1200); F.windowAgain = await readF(); await snap('ty-filters-again', {field: F.windowAgain});
        await ff().getByRole('button', {name: 'Remove Applied Science > Engineering', exact: true}).click(); await sleep(500); F.removed = await readF(); await win().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1200); await idle(page); F.closedWithoutApply = await listNow(); await page.getByRole('button', {name: /Clear filter: Categories/}).first().click(); await sleep(1000); await idle(page); F.chipCleared = await listNow();
    });

    await sect('save', async (o) => {
        const E = isOPS ? 'm' : 'e'; const [PH, AP] = isOPS ? ['Physics', 'Physics'] : ['Science > Physics', 'Arts > Physics']; await as('a', E); o.fresh = await entry('Leave', 'sa-fresh'); o.saveAtFirst = await saveButton().isDisabled(); await tick(PH, 'Zoology'); o.ticked = await field(); await snap('sa-ticked', {field: o.ticked}); await untick('Zoology'); o.unticked = (await field()).lines; await tick('Zoology'); await loc(page, 'entry page: "Categories" boxes', region('primary-items').locator('.pkpFormField').filter({hasText: /^\s*Categories/}).last().locator('label'));
        const leave = async (name, go) => { const n = asked.length; const x = {}; await go(x); await idle(page); await sleep(800); const s = await snap(`sa-left-${name}`); x.asked = asked.slice(n); x.windowOpen = flat(await page.locator('[data-cy="dialog"]:visible').last().innerText({timeout: 1000}).catch(() => null)); x.notices = s.notices; x.landed = bare(page.url()); return x; };
        o.bySideMenu = await leave('menu', async () => { await press('Title & Abstract'); }); await press(ENTRY); o.bySideMenu.back = (await field()).lines; await snap('sa-back'); o.stored = stored('Leave');
        await tick(PH, 'Zoology'); o.byReload = await leave('reload', async () => { await page.reload(); await sleep(1500); }); await press(ENTRY).catch(() => {}); o.byReload.back = (await field()).lines || (await entry('Leave')).lines;
        await entry('Leave'); await tick(PH, 'Zoology'); o.byClose = await leave('close', async () => { await panel().getByRole('button', {name: 'Close', exact: true}).first().click(); }); o.byClose.back = (await entry('Leave')).lines; await tick(PH, 'Zoology'); o.byAddress = await leave('address', async () => { await page.goto(at('a', '/dashboard/editorial?currentViewId=active')); }); o.byAddress.back = (await entry('Leave')).lines; o.storedAfterAll = stored('Leave');
        await tick(PH); o.savedSub = await save('sa-saved'); o.afterReload = await entry('Leave', 'sa-reloaded'); o.storedSaved = stored('Leave'); await tick('Zoology', 'Oceans'); await untick(PH); o.savedOther = await save('sa-saved-other'); o.otherReload = (await entry('Leave')).lines; await untick('Zoology', 'Oceans'); o.savedNone = await save('sa-saved-none'); o.noneReload = (await entry('Leave')).lines; o.storedNone = stored('Leave');
        if (isOPS) { await box('Physics').nth(1).check(); o.secondPhysics = await save('sa-second-physics'); o.secondPhysicsStored = stored('Leave'); await box('Physics').nth(1).uncheck(); await save('sa-second-physics-off'); } else { await tick(AP); o.secondPhysics = await save('sa-second-physics'); o.secondPhysicsStored = stored('Leave'); await untick(AP); await save('sa-second-physics-off'); }
        if (isOJS) { await as('n', 'm'); o.noIssueJournal = {fresh: await entry('NoIssue', 'sa-noissue')}; await tick('Science > Physics', 'Science'); o.noIssueJournal.saved = await save('sa-noissue-saved'); o.noIssueJournal.reload = (await entry('NoIssue', 'sa-noissue-reloaded')).lines; o.noIssueJournal.stored = stored('NoIssue'); }
    });

    await sect('filter', async (o) => {
        const PH = 'Science > Physics'; const E = isOPS ? 'm' : 'e'; await as('a', E); o.editor = {}; for (const [k, l] of [['sub', [PH]], ['parent', ['Science']], ['both', [PH, 'Science']], ['none in it', ['Arts']]]) o.editor[k] = await filterBy('a', 'editorial', 'active', l, `fi-editor-${k.replace(/ /g, '-')}`);
        // from "Save" on, not before
        await entry('Save'); await tick('Oceans'); await press('Title & Abstract'); o.unsaved = (await filterBy('a', 'editorial', 'active', ['Oceans'], 'fi-unsaved')).rows; await entry('Save'); await tick('Oceans'); await save('fi-saved'); o.saved = (await filterBy('a', 'editorial', 'active', ['Oceans'], 'fi-after-save')).rows; await entry('Save'); await untick('Oceans'); await tick('Rivers'); await save('fi-moved'); o.moved = {oceans: (await filterBy('a', 'editorial', 'active', ['Oceans'], 'fi-moved-oceans')).rows, rivers: (await filterBy('a', 'editorial', 'active', ['Rivers'], 'fi-moved-rivers')).rows};
        await as('a', 'w'); o.author = {sub: await filterBy('a', 'mySubmissions', 'active', [PH], 'fi-author-sub'), parent: await filterBy('a', 'mySubmissions', 'active', ['Science'], 'fi-author-parent')}; if (!isOPS) { await as('a', 'x'); o.reviewer = {}; for (const v of ['reviewer-assignments-all', 'reviewer-action-required']) o.reviewer[v] = {sub: await filterBy('a', 'reviewAssignments', v, [PH], `fi-${v}-sub`), parent: await filterBy('a', 'reviewAssignments', v, ['Science'], `fi-${v}-parent`), noneIn: await filterBy('a', 'reviewAssignments', v, ['Arts'], `fi-${v}-none`)}; }
    });

    await sect('pages', async (o) => {
        const PH = isOPS ? 'Physics' : 'Science > Physics'; const E = isOPS ? 'm' : 'e'; o.a3 = {parent: await catPage('a', 'arts', 'pa-a3-parent'), sub: await catPage('a', 'aphys', 'pa-a3-sub')}; o.before = await visitor('a', ['sci', 'phys', 'zoo'], null, 'pa-before');
        await as('a', E); await open('Pub'); o.publish = await publish(); o.published = await visitor('a', ['sci', 'phys'], 'Pub', 'pa-published'); await entry('Pub'); await untick(PH, 'Science'); await tick('Rivers'); o.changedUnsaved = await visitor('a', ['sci', 'phys', 'rivers'], 'Pub'); o.move = await save('pa-moved-save'); o.moved = await visitor('a', ['sci', 'phys', 'rivers'], 'Pub', 'pa-moved');
        await untick('Rivers'); await tick(PH); await save('pa-back-save'); o.backInPhysics = await visitor('a', ['sci', 'phys', 'rivers'], 'Pub'); o.unpublish = await takeBack(); o.unpublished = await visitor('a', ['sci', 'phys'], 'Pub', 'pa-unpublished'); await open('Pub'); o.publishAgain = await publish(); o.publishedAgain = await visitor('a', ['sci', 'phys'], 'Pub'); if (isOJS) { await open('Sched'); o.schedule = await publish('Vol. 2 No. 1 (2027)'); o.scheduled = {...(await visitor('a', ['zoo'], 'Sched', 'pa-scheduled')), others: [stored('Work'), stored('Declined')]}; } else o.workflowAndDeclined = {...(await visitor('a', ['zoo'], null, 'pa-workflow')), stored: [stored('Work'), stored('Declined')]};
    });

    await sect('versions', async (o) => {
        const E = isOPS ? 'm' : 'e'; const both = ['oceans', 'rivers']; const find = async (l, name) => { const r = {}; for (const v of ['published', 'active']) r[v] = (await filterBy('a', 'editorial', v, [l], `ve-${name}-${v}`)).rows; return r; }; await as('a', E); o.start = await visitor('a', both, 'Two', 've-start');
        await open('Two'); await press('Title & Abstract'); o.create = await create(); await press(ENTRY); o.v2arrives = await field(); await snap('ve-v2-arrives', {field: o.v2arrives, left: await left()}); await untick('Oceans'); await tick('Rivers'); o.v2save = await save('ve-v2-saved'); o.v2unpublished = await visitor('a', both, 'Two', 've-unpublished'); await version(1); await press(ENTRY); o.v1boxes = (await field()).lines; await version(2); await press(ENTRY); o.v2boxes = (await field()).lines; o.filterWhileUnpublished = {oceans: await find('Oceans', 'un-oceans'), rivers: await find('Rivers', 'un-rivers')};
        await open('Two'); await version(2); o.publish2 = await publish(); o.published2 = await visitor('a', both, 'Two', 've-published2'); o.filterPublished2 = {oceans: await find('Oceans', 'p2-oceans'), rivers: await find('Rivers', 'p2-rivers')};
        await open('Two'); await version(1); o.unpublish1 = await takeBack(); o.unpublished1 = await visitor('a', both, 'Two', 've-unpublished1'); await open('Two'); await version(1); o.publish1 = await publish(); o.published1again = await visitor('a', both, 'Two', 've-published1'); await open('Two'); await version(2); o.unpublish2 = await takeBack(); o.unpublished2 = await visitor('a', both, 'Two', 've-unpublished2');
        // a version moved while an unpublished second one stands; the category page follows the published one
        await open('Two'); await version(1); await press(ENTRY); o.v1again = (await field()).lines;
        await open('Left'); await press('Title & Abstract'); o.leftCreate = await create(); await press(ENTRY); await untick('Oceans', 'Arts'); o.leftSave = await save('ve-left-saved'); await publish(); o.left = await visitor('a', ['oceans', 'arts'], 'Left', 've-left');
        await open('Copy'); await press('Title & Abstract'); await create(); await press(ENTRY); o.copyBoxes = (await field()).lines; await snap('ve-copy'); await as('a', 'm'); o.copyAsManager = (await entry('Copy', 've-copy-manager')).lines; o.copyItem = await itemPage('Copy', 've-copy-item');
    });

    await sect('nextissue', async (o) => {
        if (!isOJS) return; await as('a', 'e'); await open('Copy'); await version(2); await press(ENTRY); const b = region('primary-items').getByRole('button', {name: 'Change Issue', exact: true}); await b.click(); await sleep(800); const sel = page.locator('select[name="issueId"]:visible').last(); const n = await sel.evaluate((s) => [...s.options].findIndex((z) => z.textContent.trim().startsWith('Vol. 2 No. 1 (2027)'))); await sel.selectOption({index: n}); await sleep(300);
        await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).last().click(); await idle(page); await sleep(1500); await untick('Zoology'); o.save = await save('ni-saved'); o.publish = await publish(); o.scheduled = await visitor('a', ['zoo', 'phys'], 'Copy', 'ni-scheduled');
    });

    await sect('setting', async (o) => {
        const author = async (k, name, pick) => { const w = await W.session(`${S.path.q}w`, S.path.q, `k4-se-${name}`); const x = {}; try { await W.open(w, id(k)); await W.goOn(w.page, STEP); await sleep(1200); x.step = await w.page.locator('main').first().evaluate(FIELD); await w.snap('step', {field: x.step}); if (pick) { await w.page.locator('.pkpStep:not([hidden]) label').filter({hasText: exactly(pick)}).locator('input').check(); await sleep(400); x.afterPick = await w.page.locator('main').first().evaluate(FIELD); } await W.toReview(w.page); const r = await W.readReview(w.page); x.review = r.panels.map((y) => (y.text.match(/Categories.{0,80}/) || [])[0]).filter(Boolean); await w.snap('review', r); x.stored = stored(k); x.dialogs = w.dialogs; x.errors = w.errors; } finally { await w.close(); } return x; };
        await as('q', 'm'); o.arrives = await metadata('se-arrives'); o.askedNo = await author('Q1', 'no'); await radio('Yes, add a categories field to the submission wizard.').check(); const n = asked.length; await page.locator('[role=tab]:visible, button[id$="-button"]:visible').filter({hasText: /Components/}).first().click(); await sleep(800); o.otherTab = {asked: asked.slice(n)}; await page.goto(at('q', '/management/settings/website')); await idle(page); o.leftUnsaved = {asked: asked.slice(n), then: (await metadata()).chosen};
        await radio('Yes, add a categories field to the submission wizard.').check(); o.yes = {status: await saveMetadata(), atOnce: (await snap('se-yes')).notices, then: (await metadata('se-yes-reloaded')).chosen}; o.askedYes = await author('Q1', 'yes', 'Science > Physics'); await radio('No, do not show authors this field.').check(); o.no = {status: await saveMetadata(), then: (await metadata()).chosen}; o.askedNoAgain = await author('Q1', 'no-again');
        const w = await W.session(`${S.path.q}w`, S.path.q, 'k4-se-submit'); try { await W.open(w, id('Q1')); await W.toReview(w.page); const r = await W.pressSubmit(w, 'submit'); o.submittedAfterNo = {complete: r.complete, crashes: r.crashes, stored: stored('Q1')}; } finally { await w.close(); } o.entryAfterNo = await entry('Q1', 'se-entry-after-no');
    });

    await sect('roles', async (o) => {
        const see = async (u, list) => { await as('a', u); const x = {field: await entry('Roles', `ro-${u}`, {list})}; x.url = bare(page.url()); x.body = x.field.menu ? undefined : flat(await page.locator('body').innerText(), 160); if (x.field.kind === 'boxes') { x.save = (await saveButton().count()) ? ((await saveButton().isDisabled()) ? 'gray' : 'can be pressed') : 'none'; } return x; };
        for (const u of ['admin', 'm', ...(isOPS ? ['b'] : ['e']), 's', 'k', 'u', ...(isOPS ? [] : ['c', 'l', 'f', 'x'])]) o[u] = await see(u, 'editorial'); for (const u of ['w', 'v']) o[u] = await see(u, 'mySubmissions');
        for (const u of ['s', 'k', 'l', 'admin']) if (o[u] && o[u].field.kind === 'boxes') { await as('a', u); await entry('Roles'); const b = box('Rivers').first(); o[u].press = {boxGray: await b.isDisabled()}; if (o[u].press.boxGray || (await saveButton().isDisabled().catch(() => true))) continue; const was = await b.isChecked(); await b.setChecked(!was); o[u].press.before = stored('Roles'); o[u].press.saved = await save(`ro-${u}-saved`); o[u].press.after = stored('Roles'); }
        // the wizard for an editorial role: with "Yes", in `c11`'s kind of journal, `q` is switched by the part `setting`, so its own switch here
        await as('q', 'm'); await metadata(); await radio('Yes, add a categories field to the submission wizard.').check(); await saveMetadata(); o.wizard = {}; for (const [k, u] of [['Qm', 'm'], ['Qs', 's']]) { const w = await W.session(`${S.path.q}${u}`, S.path.q, `k4-ro-wizard-${u}`); try { await W.open(w, id(k)); await W.goOn(w.page, STEP); await sleep(1000); o.wizard[u] = await w.page.locator('main').first().evaluate(FIELD); await w.snap('step', {field: o.wizard[u]}); } finally { await w.close(); } }
        await as('q', 'm'); await metadata(); await radio('No, do not show authors this field.').check(); await saveMetadata();
    });

    await sect('submit', async (o) => {
        const w = await W.session(`${S.path.c11}w`, S.path.c11, 'k4-su'); const p = w.page; const f = () => p.locator('.pkpFormField.pkpAutosuggest').filter({hasText: /^\s*Categories/}).last(); const Y = typer(p, f); const since = new Date(Date.now() - 1000);
        try { await W.open(w, id('D11c')); await W.goOn(p, STEP); await sleep(1200); await Y.type('eng'); await Y.pick('Applied Science > Engineering'); await W.toReview(p); const r = await W.pressSubmit(w, 'submit'); o.complete = r.complete; o.crashes = r.crashes; } finally { await w.close(); }
        await sleep(3000); o.stored = stored('D11c'); o.mail = {}; for (const u of ['k', 'm', ...(isOPS ? [] : ['e'])]) o.mail[u] = (await W.mails(`${S.path.c11}${u}@mail.test`, since)).map((m) => `${m.subject} · ${flat(m.opens, 80)}`); await as('c11', 'm'); await open('D11c'); await press(isOPS ? 'Production' : 'Submission'); o.participants = (flat(await panel().innerText(), 6000).match(/Participants.{0,300}/i) || [])[0]; await snap('su-participants'); o.entry = await entry('D11c', 'su-entry'); const F = await filters('c11', 'editorial', 'active', 'su-filters'); o.filterKind = F.kind;
        const Z = typer(page, () => win().locator('.pkpFormField.pkpAutosuggest').filter({hasText: /^\s*Categories/}).last()); await Z.type('eng'); await Z.pick('Applied Science > Engineering'); o.found = (await apply('su-filtered')).rows; if (!isOPS) { await as('c11', 'k'); o.editorList = await listOf('c11', 'editorial', 'assigned-to-me'); await snap('su-editor-list'); }
    });
    async function listOf(c, list, view) { await page.goto(at(c, `/dashboard/${list}?currentViewId=${view}`)); await idle(page); await sleep(600); return listNow(); }

    record('k4-facts', facts, {merge: true}); await guest.close(); await close();
});
