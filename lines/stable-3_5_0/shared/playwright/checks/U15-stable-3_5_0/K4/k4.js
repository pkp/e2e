// U15 on stable-3_5_0, claim check chunk K4: the search index stays current: publish, unpublish, edits, contributors, dates, versions,
// the issue, a Native XML import, a deleted file, a declined and deleted submission, the rebuild tool (spec
// lines/stable-3_5_0/docs/specs/U15-search.md: Actors "See an article that is not published…", "Rebuild the search index", "Change what
// search covers…"; Rules 2 and 12; Side effects from "Publishing or unpublishing a version" on; Cross-feature "Submissions dashboard";
// register A3, A7, A20, OPS3, retired A19, OJS4, OMP1, OMP3, OPS4; notes k, o, td17 to td23, td28).
//
// Everything runs on the kit's ownServer() with a files folder of its own (outFile('own-files.d')), because every claim here is about
// what shows before and after the background jobs have run, and the fleet's queue is shared; nothing on the fleet is written.
// PART= one or more of (comma separated, default all, this order); each part seeds its own scratch context(s), so any part runs alone:
//   levels   Rule 2: published, in the workflow, draft, scheduled, unpublished, declined items with one word, all in the index: the
//            visitor and one account per permission level; the dashboard's "Search submissions" for the same word
//   publish  publish with and without words in the index; unpublish; publish again before and after the queue ran, and after a save
//   edit     title, abstract, keyword, galley / format file, contributors (added, renamed, deleted), date, unsaved text; A3's four ways out
//   names    a contributor renamed, then only a keyword saved; renamed again, then only a galley / format file changed
//   versions a second version: draft, published, unpublished; A7; a contributor renamed before it
//   oldfile  {OMP} A7 with the second version's own copy of the old file deleted before it is published
//   issue    {OJS} "Unpublish Issue" and "Publish Issue", without and with a queue run in between
//   import   Native XML export and import on the screens, the word changed in the file
//   file     a galley deleted {OJS OPS}; a format's file and a whole format deleted {OMP}: what search still finds, until when
//   decline  a published item's stage actions; a decision recorded while it is published; the way to "Delete"; A20: the queue, "Failed Jobs"
//   rebuild  tools/rebuildSearchIndex.php without a path, with one, with an unknown one, two contexts
//   live     a second own server with `[queues] job_runner = On`: how soon a published item is found
//   look     Administration page, "System Information"; the manager's "Lists", "Access" settings
//
// Run (each app twice, PROBE_RUN=s0 then s1; never two processes for one app under one run name: they share the files folder):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U15-stable-3_5_0 PROBE_AGENT=ccK4 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U15-stable-3_5_0/K4/k4.js
// Facts: k4-facts-<run>-<app>.json; each screen k4-<part>-<label>-<run>-<app>.json / .png; parts that died: k4-summary. No other script.
const fs = require('fs');
const {execFileSync} = require('child_process');
const {request} = require('@playwright/test');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql, cli, ownServer} = require('../../../probe');
const {PkpApi} = require('../../../support/api.js');

const RUN = process.env.PROBE_RUN || 's0';
const ALL = ['levels', 'publish', 'edit', 'names', 'versions', 'oldfile', 'issue', 'import', 'file', 'decline', 'rebuild', 'live', 'look'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const T = 30_000;
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 500));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const seen = new Set();
/** A made-up letters-only word, never the same twice. */
function word() {
    const pick = (s) => s[Math.floor(Math.random() * s.length)];
    for (;;) { let w = ''; for (let i = 0; i < 4; i++) w += pick('bcdfgklmnprstvz') + pick('aeiou'); w += pick('kmnptv'); if (!seen.has(w)) { seen.add(w); return w; } }
}
const cap = (w) => w[0].toUpperCase() + w.slice(1);

/** The workflow panel as data. */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => txt(d).slice(0, 700));
    if (!root) return {panel: false, others, body: txt(document.body).slice(0, 300)};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`);
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => (txt(b) || b.getAttribute('aria-label')) + (b.disabled ? ' [disabled]' : '')).filter(Boolean) : null);
    return {panel: true, header: txt(header), heading: txt(root.querySelector('.pkp-modal-scroll-container h2')), left: txt(q('controls-left')), right: btns(q('controls-right')), actions: btns(q('action-items')), primary: (txt(q('primary-items')) || '').slice(0, 900),
        menu: [...root.querySelectorAll('nav a')].filter(vis).map((a) => (a.textContent || '').trim().replace(/\s+/g, ' ')), others};
}).catch((e) => ({error: String(e.message)}));

/** A Search page as data: the items' numbers, titles and text, and the sentence shown instead. */
const readSearch = (page) => page.evaluate(() => {
    const t = (e) => (e ? (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim() : null);
    const main = document.querySelector('.page_search') || document.querySelector('main') || document.body;
    const items = [...main.querySelectorAll('.search_results > li, .obj_monograph_summary')].map((li) => {
        const a = [...li.querySelectorAll('a[href]')].find((x) => /\/(article\/view|preprint\/view|catalog\/book)\//.test(x.getAttribute('href')) && t(x));
        return {id: a ? Number((a.getAttribute('href').match(/\/(?:view|book)\/(\d+)/) || [])[1]) : null, title: t(a), text: t(li).slice(0, 300)};
    });
    return {items, notice: [...main.querySelectorAll('.cmp_notification, .search_results')].filter((e) => !e.querySelector('li')).map(t).filter(Boolean).join(' / ') || null, count: t(main.querySelector('.monograph_count')), info: t(main.querySelector('.cmp_pagination'))};
}).catch((e) => ({error: String(e.message)}));

forEachApp(async (fleet) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => fleet.name === n);
    const UNPUBLISH = isOPS ? 'Unpost' : 'Unpublish'; const CREATE = 'Create New Version'; const TA = 'Title & Abstract';
    const ENTRY = isOJS ? 'Issue' : isOMP ? 'Catalog Entry' : 'Preprint entry'; const FILES = isOMP ? 'Publication Formats' : 'Galleys'; const HTML = isOPS ? 'preprint.html' : 'article.html';
    const facts = {}; const parts = {};
    const save = () => { record('k4-facts', facts, {merge: true}); record('k4-summary', parts, {merge: true}); };

    /** An own server with its own files folder; its bag carries an `api` that seeds there. */
    async function own(name, config = []) {
        const files = outFile(`own-files-${name}.d`); fs.rmSync(files, {recursive: true, force: true});
        const src = (fs.readFileSync(fleet.configFile, 'utf8').match(/^files_dir\s*=\s*"?([^"\n]+)"?/m) || [])[1].trim();
        execFileSync('cp', ['-a', src, files]);
        const srv = await ownServer(fleet, {config: [['files', 'files_dir', files], ...config]});
        const ctx = await request.newContext({baseURL: srv.app.baseURL, extraHTTPHeaders: {'X-Test-Key': fleet.testApiKey}, timeout: 90_000});
        srv.app.api = new PkpApi(ctx);
        return {app: srv.app, close: async () => { await ctx.dispose().catch(() => {}); srv.close(); fs.rmSync(files, {recursive: true, force: true}); }};
    }

    async function drive(srv, wanted) {
        const app = srv.app;
        const lines = (q) => String(sql(app, q)).split('\n').filter(Boolean);
        const one = (q) => lines(q)[0] || null;
        /** The queued search jobs: "Class #submission". */
        const jobs = () => lines('select payload from jobs order by id').map((l) => { const p = JSON.parse(l); const c = (p.data && p.data.command) || ''; const id = (c.match(/submissionId";i:(\d+)/) || c.match(/submissionIds";a:\d+:\{i:0;i:(\d+)/) || [])[1]; return `${p.displayName.split('\\').pop()} #${id || '?'}`; }).filter((x) => /Search|MetadataChanged/.test(x));
        const failed = () => Number(one('select count(*) from failed_jobs'));
        async function drain() {
            const f0 = failed(); let out = '';
            for (let i = 0; i < 8; i++) { const r = cli(app, 'lib/pkp/tools/jobs.php', ['work', '--stop-when-empty=1']); out += r.stdout + r.stderr; if (one('select count(*) from jobs') === '0') break; await sleep(6000); }
            return {left: one('select count(*) from jobs'), newFailures: failed() - f0, says: /error|exception|warning/i.test(out) ? flat(out.split('\n').filter((l) => /error|exception|warning|fail/i.test(l)).join(' | '), 400) : undefined};
        }
        /** The words the index holds for a submission (kind: words), as evidence beside the screen. */
        const index = (id) => lines(`select so.type, string_agg(distinct kl.keyword_text, ' ') from submission_search_objects so join submission_search_object_keywords ok on ok.object_id=so.object_id join submission_search_keyword_list kl on kl.keyword_id=ok.keyword_id where so.submission_id=${id} group by so.type order by 1`).map((x) => x.slice(0, 260));

        const {page, close} = await launch(app); const guest = await launch(app);
        const asked = []; const bad = [];
        for (const p of [page, guest.page]) {
            p.on('dialog', async (d) => { asked.push(`${d.type()}: ${flat(d.message(), 160)}`); await d.accept().catch(() => {}); });
            p.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 160)}`); });
        }
        let part = ''; let o = {}; let ctx = ''; let names = {}; let n = 0;
        const snap = async (label, pg = page) => { const s = await screen(pg).catch((e) => ({error: flat(e.message, 200)})); const i = pg === page ? await wfInfo(pg) : undefined; record(`k4-${part}-${label}`, {...s, info: i}); await shot(pg, `k4-${part}-${label}`).catch(() => {}); return {...(i || {}), notices: s.notices}; };
        const wait = async (ms = 700) => { await idle(page).catch(() => {}); await page.waitForTimeout(ms); await idle(page).catch(() => {}); };
        const at = (p, c = ctx) => app.url(`/index.php/${c}/en${p}`);
        const as = async (who, pg = page, c = ctx) => { await signIn(pg, who === 'admin' ? 'admin' : `${c}${who}`, who === 'admin' ? {} : {contextPath: c}); await idle(pg).catch(() => {}); };

        /** One search typed in the box of the context's Search page, "Search" pressed. `dates` fills the filters' selects. */
        async function look(q, label, {pg = guest.page, c = ctx, dates = null} = {}) {
            await pg.goto(at('/search', c)); await idle(pg).catch(() => {});
            const form = pg.locator('form').filter({has: pg.locator('input[name="query"]')}).last();
            await form.locator('input[name="query"]').fill(q);
            for (const [k, v] of Object.entries(dates || {})) await form.locator(`select[name="${k}"]`).selectOption({label: v});
            await Promise.all([pg.waitForNavigation({timeout: T}), form.locator('button[type="submit"]').filter({hasText: 'Search'}).first().click()]);
            await idle(pg).catch(() => {});
            n += 1; const s = await screen(pg).catch(() => ({})); const r = await readSearch(pg); record(`k4-${part}-q${String(n).padStart(3, '0')}-${label}`, {q, ...s, read: r});
            if (r.error) return r;
            return r.items.length ? r.items.map((i) => `${names[i.id] || `other#${i.id}`} "${i.title}"`).join('; ') + (r.items.some((i) => names[i.id]) ? '' : ' (?)') : `none: ${r.notice || r.count}`;
        }
        const text = async (q, label, opt) => { const r = await look(q, label, opt); const items = (await readSearch((opt && opt.pg) || guest.page)).items || []; return items.length ? items.map((i) => i.text) : r; };
        const looks = async (map, label) => { const out = {}; for (const [k, q] of Object.entries(map)) out[`${k} (${q})`] = await look(q, `${label}-${k.replace(/\W+/g, '')}`); return out; };
        const LAND = isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/';
        const landing = async (id, label) => { const r = await guest.page.goto(at(`${LAND}${id}`)); await idle(guest.page).catch(() => {}); await snap(`land-${label}`, guest.page); return {status: r && r.status(), h1: flat(await guest.page.locator('h1').last().innerText({timeout: 3000}).catch(() => null), 160)}; };

        // ---- seeding
        const P = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']}; const ISSUE = isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {};
        const files = isOMP ? {publicationFormats: [{name: 'HTML', file: HTML}]} : {galleys: [{label: 'HTML', locale: 'en', file: HTML}]};
        async function context(name, {users = {}, issues} = {}) {
            const t = tag(`u15vk4${name}`); const roles = {m: 'manager', a: 'author', r: 'reader', ...users};
            await app.api.createContext({tag: t, context: {name: `U15 K4 ${t}`}, users: Object.entries(roles).map(([k, r]) => ({username: `${t}${k}`, roles: [r]})),
                ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}),
                ...(isOJS ? {issues: issues || [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2030}]} : {})});
            return t;
        }
        async function make(key, spec, c = ctx) { const r = await app.api.createSubmission({tag: `${c}${key}`, context: c, submitter: `${c}a`, ...spec}); names[r.submissionId] = key; return {id: r.submissionId, pub: r.publicationId, key}; }

        // ---- the workflow
        const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
        const region = (x) => panel().locator(`[data-cy="workflow-${x}"]`);
        async function open(s) {
            await page.goto('about:blank'); await page.goto(at(`/dashboard/editorial?workflowSubmissionId=${s.id}`));
            await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T}).catch(() => {});
            await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 20000}).catch(() => {});
            await wait(500);
        }
        async function press(entry) {
            const l = panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${esc(entry)}\\s*$`)}).last();
            if (!(await l.count())) throw new Error(`no entry "${entry}": ${JSON.stringify((await wfInfo(page)).menu)}`);
            await l.click({timeout: 10000}); await wait(900);
        }
        const openAt = async (s, entry) => { await open(s); await press(entry); };
        const rightButton = (re) => region('controls-right').getByRole('button', {name: re}).first();
        async function publish(s, label, {vol = 1} = {}) {
            await openAt(s, TA); const b = rightButton(/^(Publish|Post|Schedule For Publication)$/); const pressed = flat(await b.innerText({timeout: 8000})); await b.click(); await wait(1500);
            const sel = page.getByRole('dialog').last().locator('select[name="issueId"]');
            if (isOJS && (await sel.count())) { const v = await sel.locator('option').evaluateAll((os, x) => (os.find((e) => e.textContent.includes(`Vol. ${x} `)) || {}).value, String(vol)); await sel.selectOption(v); await snap(`${label}-issue`); await page.getByRole('dialog').last().locator('.pkpFormPage__footer button').last().click(); await wait(2500); }
            const w = page.locator('.pkpWorkflow__publishModal').last(); const go = w.locator('.pkpFormPage__footer button').last(); await go.waitFor({timeout: T}); await snap(`${label}-window`);
            const done = page.waitForResponse((r) => /\/publish\b/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
            const confirmed = flat(await go.innerText()); await go.click(); const r = await done; await wait(1800); const x = await snap(`${label}-done`);
            return {pressed, confirmed, status: r && r.status(), left: x.left};
        }
        async function unpublish(s, label) {
            await openAt(s, TA); await rightButton(new RegExp(`^${UNPUBLISH}$`)).click({timeout: 8000}); await wait(900); await snap(`${label}-ask`);
            const done = page.waitForResponse((r) => /\/unpublish\b/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
            await page.locator('[data-cy="dialog"]').last().getByRole('button', {name: UNPUBLISH, exact: true}).click(); const r = await done; await wait(1800); const x = await snap(`${label}-done`);
            return {status: r && r.status(), left: x.left};
        }
        const typeRich = async (id, value) => {
            await page.waitForFunction((x) => !!(window.tinymce && window.tinymce.get(x) && window.tinymce.get(x).initialized), id, {timeout: T}); await sleep(400);
            await page.locator(`#${id}_ifr`).contentFrame().locator('body').click(); await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.type(value); await sleep(300);
        };
        const PUBSAVE = (r) => /\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET';
        async function saveForm(label) {
            const done = page.waitForResponse(PUBSAVE, {timeout: T}).catch(() => null); await region('primary-items').locator('.pkpFormPage__footer').getByRole('button', {name: 'Save', exact: true}).last().click({timeout: 10000}); const r = await done; await wait(1200); const x = await snap(`${label}-saved`);
            return {status: r && r.status(), warning: (x.primary.match(/[^.]*has been (published|posted)[^.]*\./) || [])[0]};
        }
        async function setText(s, {title, abstract}, label, {opened = false} = {}) {
            if (!opened) await openAt(s, TA); if (title) await typeRich('titleAbstract-title-control-en', title); if (abstract) await typeRich('titleAbstract-abstract-control-en', abstract); return saveForm(label);
        }
        async function saveUnchanged(s, label) { await openAt(s, TA); await sleep(1500); return saveForm(label); }
        async function setDate(s, value, label) { await openAt(s, ENTRY); const f = region('primary-items').locator('[name="datePublished"]').first(); const was = await f.inputValue(); await snap(`${label}-form`); await f.fill(value); await f.blur(); const r = await saveForm(label); return {label: flat(await region('primary-items').locator('.pkpFormField').filter({has: page.locator('[name="datePublished"]')}).last().locator('label, .pkpFormFieldLabel').first().innerText().catch(() => null)), was, ...r}; }
        async function setKeyword(s, from, to, label) {
            await openAt(s, 'Metadata'); await snap(`${label}-form`); const field = region('primary-items').locator('.pkpFormField').filter({has: page.locator('[id^="metadata-keywords-control"]')}).first();
            const chip = field.locator('.pkpAutosuggest__selection').filter({hasText: from}).first(); await chip.locator('button').first().click({timeout: 8000}); await sleep(300);
            const box = field.locator('input').first(); await box.click(); await box.pressSequentially(to, {delay: 15}); await sleep(700); await box.press('Enter'); await sleep(400); const chosen = (await field.locator('.pkpAutosuggest__selection').allInnerTexts()).map((x) => flat(x)); return {chosen, ...(await saveForm(label))};
        }
        const rows = () => page.locator('.listPanel--contributor li.listPanel__item');
        const personWindow = () => page.getByRole('dialog').filter({has: page.locator('input[name="familyName-en"]')}).last();
        async function savePerson(label) {
            const d = personWindow(); const c = d.locator('select[name="country"]'); if ((await c.count()) && !(await c.inputValue())) await c.selectOption('CA');
            const done = page.waitForResponse((r) => r.url().includes('/contributors') && r.request().method() === 'POST', {timeout: T}).catch(() => null); await d.getByRole('button', {name: 'Save', exact: true}).click(); const r = await done; await wait(1200); await snap(label);
            return {status: r && r.status(), list: (await rows().allInnerTexts()).map((x) => flat(x, 90))};
        }
        async function rename(s, from, to, label) { await openAt(s, 'Contributors'); await rows().filter({hasText: from}).first().getByRole('button', {name: 'Edit', exact: true}).click(); await personWindow().waitFor({timeout: T}); await wait(500); await personWindow().locator('input[name="familyName-en"]').fill(to); return savePerson(label); }
        async function addPerson(s, given, family, label) {
            await openAt(s, 'Contributors'); await page.locator('.listPanel--contributor').getByRole('button', {name: 'Add Contributor', exact: true}).click(); const d = personWindow(); await d.waitFor({timeout: T}); await wait(500);
            await d.locator('input[name="givenName-en"]').fill(given); await d.locator('input[name="familyName-en"]').fill(family); await d.locator('input[name="email"]').fill(`${family}@mail.test`);
            const role = d.getByRole('radio', {name: 'Author', exact: true}); if (await role.count()) await role.first().check(); return savePerson(label);
        }
        async function deletePerson(s, family, label) {
            await openAt(s, 'Contributors'); await rows().filter({hasText: family}).first().getByRole('button', {name: 'Delete', exact: true}).click(); await wait(800); const d = page.getByRole('dialog').last(); const window = flat(await d.innerText(), 200); await snap(`${label}-ask`);
            await d.getByRole('button').filter({hasText: /Delete|Yes|OK|Confirm/}).first().click(); await wait(1500); await snap(label); return {window, list: (await rows().allInnerTexts()).map((x) => flat(x, 90))};
        }
        async function createVersion(s, label) { await openAt(s, TA); await rightButton(new RegExp(`^${CREATE}$`)).click({timeout: 8000}); await wait(900); await snap(`${label}-ask`); await page.locator('[data-cy="dialog"]').last().getByRole('button', {name: 'Yes', exact: true}).click(); await wait(2500); return {left: (await snap(`${label}-created`)).left, versions: versions(s)}; }
        const versions = (s) => lines(`select version, status from publications where submission_id=${s.id} order by publication_id`);
        // galleys {OJS OPS}: the row's "More Actions"; formats {OMP}: a row's arrow and its links
        const galley = (label) => page.locator('[data-cy="galley-manager"] tbody tr').filter({hasText: label}).first();
        async function galleyMenu(label) { const row = galley(label); if (!(await row.count())) return null; const b = row.getByRole('button', {name: /More Actions/}); if (!(await b.count())) return []; await b.click(); await page.waitForTimeout(500); return (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); }
        const grid = () => page.locator('[id^="component-grid-catalogentry-publicationformatgrid"]').first();
        async function formatRow(textOf, nth = 0) { const row = grid().locator('tr.gridRow').filter({hasText: textOf}).nth(nth); if (!(await row.count())) return null; const more = row.locator('a.show_extras'); if (await more.count()) { await more.first().click(); await page.waitForTimeout(600); } const ctl = row.locator('xpath=following-sibling::tr[1]'); return {row, ctl, text: flat(await row.innerText(), 160), links: (await ctl.getByRole('link').allInnerTexts().catch(() => [])).map((x) => flat(x)), rowLinks: (await row.getByRole('link').allInnerTexts()).map((x) => flat(x))}; }
        const okWindow = async (label) => { await wait(900); const d = page.getByRole('dialog').last(); const window = flat(await d.innerText(), 260); await snap(`${label}-ask`); await d.getByRole('button').or(d.getByRole('link')).filter({hasText: /^\s*(OK|Yes|Delete|Confirm)\s*$/}).first().click(); await wait(2000); await snap(label); return window; };
        /** The upload window's three steps with an HTML file whose text is `w`. */
        async function uploadHtml(w, label) {
            const wz = page.getByRole('dialog').filter({has: page.getByRole('tab', {name: /^1\. Upload File/})}).last(); await wz.waitFor({timeout: T}); await wait(800); const step1 = flat(await wz.innerText(), 400); await snap(`${label}-upload`);
            const g = wz.locator('select[id^="genreId"]'); if ((await g.count()) && (await g.isVisible()) && (await g.isEnabled())) { const v = await g.locator('option').evaluateAll((os) => (os.find((x) => /Text|Manuscript/.test(x.textContent)) || os[1] || {}).value); await g.selectOption(v); await wait(500); }
            await page.locator('input[type="file"]').last().setInputFiles({name: `${w}.html`, mimeType: 'text/html', buffer: Buffer.from(`<!DOCTYPE html><html><head><title>File</title></head><body><p>A file with ${w} inside.</p></body></html>`)});
            await wz.getByRole('button', {name: /Change File/}).waitFor({timeout: T}); await wait(700); const afterUpload = jobs();
            await wz.getByRole('button', {name: 'Continue', exact: true}).click(); await wait(1800); await wz.getByRole('button', {name: 'Continue', exact: true}).click(); await wait(1800); await wz.getByRole('button', {name: 'Complete', exact: true}).click(); await wait(2000); await snap(`${label}-uploaded`);
            return {step1, jobsAfterUpload: afterUpload, jobs: jobs()};
        }
        async function changeFile(s, w, label) {
            await openAt(s, FILES); await snap(`${label}-page`);
            if (isOMP) { const f = await formatRow('HTMLDigital'); const l = f && [f.ctl, f.row].map((x) => x.getByRole('link', {name: 'Change File', exact: true})); const hit = l && ((await l[0].count()) ? l[0] : (await l[1].count()) ? l[1] : null); if (!hit) return {offered: f && {links: f.links, row: f.rowLinks}}; await hit.first().click(); return {offered: {links: f.links, row: f.rowLinks}, ...(await uploadHtml(w, label))}; }
            const items = await galleyMenu('HTML'); if (!items || !items.includes('Change File')) { await snap(`${label}-menu`); return {offered: items, page: (await wfInfo(page)).primary}; }
            await page.getByRole('menuitem', {name: 'Change File', exact: true}).click(); return {offered: items, ...(await uploadHtml(w, label))};
        }
        /** Every stage entry of the open workflow and the buttons beside it. */
        async function stages(s, label) { await open(s); const out = {}; const first = await wfInfo(page); for (const e of ['Submission', 'External Review', 'Review', 'Copyediting', 'Production'].filter((x) => first.menu.includes(x))) { await press(e); const i = await snap(`${label}-${e.replace(/\W/g, '')}`); out[e] = {heading: i.heading, actions: i.actions, others: i.others.length ? i.others : undefined}; if (i.others.length) { const ok = page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}); if (await ok.count()) { await ok.click(); await wait(500); } } } return out; }
        /** A decision button pressed and walked to the end, the emails skipped. */
        async function decide(s, stage, name, label) {
            await openAt(s, stage); const b = region('action-items').getByRole('button', {name, exact: true}); if (!(await b.count())) return {missing: name, actions: (await wfInfo(page)).actions};
            await b.first().click(); await wait(2500); const x = {steps: []}; await snap(`${label}-wizard`);
            for (let i = 0; i < 8; i++) {
                await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'detached', timeout: 8000}).catch(() => {});
                const pick = async () => { for (const nm of ['Record Decision', 'Skip this email', 'Continue']) { const c = page.getByRole('button', {name: nm, exact: true}); if (await c.count() && await c.first().isVisible()) return [nm, c.first()]; } return null; };
                const c = await pick(); if (!c) break; x.steps.push(c[0]); await c[1].click(); await wait(2000); if (c[0] === 'Record Decision') break;
            }
            const e = await snap(`${label}-end`); x.end = flat((e.others || []).join(' ') || e.body, 300); x.db = one(`select status, stage_id from submissions where submission_id=${s.id}`); return x;
        }
        const deleteDialog = () => page.getByRole('dialog', {name: 'Delete', exact: true});
        async function deleteIt(s, label) {
            const first = await stages(s, `${label}-st`); const stage = Object.keys(first).find((k) => (first[k].actions || []).includes('Delete')); if (!stage) return {offered: false, stages: first};
            await openAt(s, stage); await region('action-items').getByRole('button', {name: 'Delete', exact: true}).click(); await deleteDialog().waitFor({timeout: T}); const window = flat(await deleteDialog().innerText(), 240); await snap(`${label}-ask`); await deleteDialog().getByRole('button', {name: 'Confirm', exact: true}).click(); await wait(2500); await snap(label);
            return {stage, window, row: one(`select count(*) from submissions where submission_id=${s.id}`)};
        }
        const status = (s) => one(`select status, stage_id from submissions where submission_id=${s.id}`);

        async function sect(name, fn) {
            if (!wanted.includes(name)) return; const t0 = Date.now(); part = name; o = {}; names = {}; n = 0; const a0 = asked.length; const b0 = bad.length;
            try { o.startDrain = await drain(); await fn(); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, s: Math.round((Date.now() - t0) / 1000), error: String(e.stack || e).split('\n').slice(0, 7).join(' | ')}; await snap('died').catch(() => {}); }
            o.dialogs = asked.slice(a0); o.bad = bad.slice(b0); facts[name] = o; console.log(`[k4 ${RUN}] ${app.name} ${name}`, JSON.stringify(parts[name]).slice(0, 500)); save();
        }

        try {
            await sect('levels', async () => {
                ctx = await context('l', {users: {s: 'sectionEditor', ...(isOPS ? {b: 'editorialBoardMember'} : {e: 'editor', c: 'copyeditor', v: 'externalReviewer', ...(isOJS ? {u: 'subscriptionManager'} : {})})}}); const C = word(); o.ctx = ctx; o.word = C; const S = {};
                S.published = await make('published', {title: `Published ${C}`, ...P, published: true, ...ISSUE}); S.workflow = await make('workflow', {title: `Workflow ${C}`, ...P, ...ISSUE}); S.draft = await make('draft', {title: `Draft ${C}`, submitted: false}); S.unpublished = await make('unpublished', {title: `Unpublished ${C}`, ...P, published: true, ...ISSUE}); S.declined = await make('declined', {title: `Declined ${C}`});
                S.scheduled = await make('scheduled', {title: `Scheduled ${C}`, ...P, ...(isOJS ? {issue: {volume: 2, number: 1, year: 2030}} : {datePublished: '2030-01-01'})});
                await as('m'); o.schedule = await publish(S.scheduled, 'schedule', {vol: 2}); o.unpublish = await unpublish(S.unpublished, 'unpublish'); await drain();
                for (const k of ['workflow', 'unpublished', 'declined', 'scheduled']) o[`save-${k}`] = await setText(S[k], {title: `${cap(k)} ${C}`}, `save-${k}`).catch((e) => ({error: flat(e.message, 200)}));
                await as('a'); await page.goto(at(`/submission?id=${S.draft.id}`)); await wait(1500); await typeRich('titleAbstract-title-control-en', `Draft ${C}`).catch(async () => { await snap('draft-wizard'); o.draftNotTyped = true; }); await page.getByRole('button', {name: 'Save for Later', exact: true}).first().click({timeout: 8000}).catch(() => {}); await wait(2000); await snap('draft-saved'); await as('m');
                await drain(); o.decline = await decide(S.declined, isOPS ? 'Production' : 'Submission', 'Decline Submission', 'decline'); await drain();
                o.state = Object.fromEntries(Object.entries(S).map(([k, s]) => [k, {status: status(s), versions: versions(s), wordInIndex: index(s.id).some((x) => x.includes(C))}])); o.visitor = await look(C, 'visitor');
                o.search = {}; await as('m'); await page.goto(at('/dashboard/editorial?currentViewId=active')); await wait(); const box = page.getByRole('searchbox').or(page.getByPlaceholder('Search submissions')).first(); await loc(page, 'dashboard: "Search submissions"', box); await box.click(); await box.pressSequentially(C); await page.keyboard.press('Enter'); await wait(2500); await snap('dashboard-search'); o.search.dashboard = (await page.locator('main table tbody tr').allInnerTexts()).map((x) => flat(x, 120));
                o.roles = {}; for (const w of ['admin', 'm', 's', ...(isOPS ? ['b'] : ['e', 'c', 'v', ...(isOJS ? ['u'] : [])]), 'a', 'r']) { await as(w); o.roles[w] = await look(C, `role-${w}`, {pg: page}); }
            });

            await sect('publish', async () => {
                ctx = await context('p'); const [w1, w2, w3] = [word(), word(), word()]; o.words = {w1, w2, w3}; const A1 = await make('A1', {title: `Seeded one`, ...P, ...ISSUE}); await as('m'); o.saveA1 = await setText(A1, {title: `Alpha ${w1}`}, 'a1-save'); o.jobsAfterSave = jobs(); await drain();
                const A2 = await make('A2', {title: `Beta ${w2}`, ...P, ...ISSUE}); o.jobsAfterSeedA2 = jobs(); sql(app, 'delete from jobs'); o.indexBefore = {A1: index(A1.id), A2: index(A2.id)}; o.unpublishedYet = await looks({w1, w2}, 'before');
                o.pubA1 = await publish(A1, 'a1-pub'); o.pubA2 = await publish(A2, 'a2-pub'); o.jobsAfterPublish = jobs(); o.atOnce = await looks({w1, w2}, 'atonce'); await drain(); o.afterQueue = await looks({w1, w2}, 'queue');
                o.un1 = await unpublish(A1, 'a1-un'); o.jobsAfterUnpublish = jobs(); o.unAtOnce = {...await looks({w1}, 'un'), landing: await landing(A1.id, 'un')}; await publish(A1, 'a1-pub2'); o.againBeforeQueue = {jobs: jobs(), ...await looks({w1}, 'again')}; await drain(); o.againAfterQueue = await looks({w1}, 'again-queue');
                await unpublish(A1, 'a1-un2'); await drain(); o.emptied = index(A1.id); await publish(A1, 'a1-pub3'); o.afterEmptied = {jobs: jobs(), ...await looks({w1}, 'emptied')}; await drain(); o.afterEmptiedQueue = await looks({w1}, 'emptied-queue');
                await unpublish(A1, 'a1-un3'); await drain(); await setText(A1, {title: `Alpha ${w3}`}, 'a1-save2'); await drain(); o.savedBetween = index(A1.id); await publish(A1, 'a1-pub4'); o.savedAtOnce = await looks({w3}, 'saved');
            });

            await sect('edit', async () => {
                ctx = await context('e'); const [t1, t2, b1, b2, k1, k2, g2, f1, nS, nS2, nS3, nS4, nT, nA, un] = Array.from({length: 15}, word); o.words = {t1, t2, b1, b2, k1, k2, g2, f1, nS, nS2, nS3, nS4, nT, nA, un};
                const E = await make('E', {title: `Title ${t1}`, abstract: `Abstract ${b1} text.`, keywords: [k1], ...P, ...files, published: true, ...ISSUE});
                const first = one(`select author_id from authors where publication_id=${E.pub} order by seq, author_id`);
                for (const [i, nm] of [nS, nT].entries()) { const id = one(`insert into authors (email, include_in_browse, publication_id, seq, user_group_id) select '${nm}@mail.test', 1, publication_id, ${i + 1}, user_group_id from authors where author_id=${first} returning author_id`); sql(app, `insert into author_settings (author_id, locale, setting_name, setting_value) select ${id}, locale, setting_name, case when setting_name='givenName' then 'Given' else setting_value end from author_settings where author_id=${first} and setting_name<>'familyName'`); sql(app, `insert into author_settings (author_id, locale, setting_name, setting_value) values (${id}, 'en', 'familyName', '${cap(nm)}')`); }
                await as('m'); o.first = await saveUnchanged(E, 'base'); o.jobsBase = jobs(); await drain(); o.base = await looks({t1, b1, k1, file: 'scenario', nS, nT}, 'base');
                o.titleSave = await setText(E, {title: `Title ${t2}`, abstract: `Abstract ${b2} text.`}, 'title'); o.titleJobs = jobs(); o.titleAtOnce = {shown: await text(k1, 'title-shown'), ...await looks({t1, t2, b1, b2}, 'title-once')}; await drain(); o.titleQueue = await looks({t1, t2, b1, b2}, 'title-queue');
                o.keySave = await setKeyword(E, k1, k2, 'key').catch((e) => ({error: flat(e.message, 300)})); o.keyJobs = jobs(); o.keyAtOnce = await looks({k1, k2}, 'key-once'); await drain(); o.keyQueue = await looks({k1, k2}, 'key-queue');
                o.fileSave = await changeFile(E, g2, 'file').catch((e) => ({error: flat(e.message, 300)})); o.fileJobs = jobs(); o.fileAtOnce = await looks({old: 'scenario', g2}, 'file-once'); await drain(); o.fileQueue = await looks({old: 'scenario', g2}, 'file-queue');
                o.add = await addPerson(E, 'Added', cap(nA), 'c-add'); o.rename = await rename(E, cap(nS), cap(nS2), 'c-rename'); o.remove = await deletePerson(E, cap(nT), 'c-delete'); o.contribJobs = jobs(); o.contribShown = await text(t2, 'c-shown'); o.contribAtOnce = await looks({nA, nS, nS2, nT}, 'c-once'); o.contribDrain = await drain(); o.contribQueue = await looks({nA, nS, nS2, nT}, 'c-queue');
                await saveUnchanged(E, 'c-resave'); o.resaveJobs = jobs(); await drain(); o.resaved = await looks({nA, nS, nS2, nT}, 'c-resaved');
                await rename(E, cap(nS2), cap(nS3), 'c-rename2'); await drain(); o.renamed2 = await looks({nS2, nS3}, 'c-ren2'); await unpublish(E, 'c-un'); await publish(E, 'c-pub'); await drain(); o.republished = await looks({nS2, nS3}, 'c-republished');
                await rename(E, cap(nS3), cap(nS4), 'c-rename3'); await drain(); o.renamed3 = await looks({nS3, nS4}, 'c-ren3'); o.tool = flat(cli(app, 'tools/rebuildSearchIndex.php').stdout, 200); await drain(); o.rebuilt = await looks({nS3, nS4}, 'c-rebuilt');
                o.dateBefore = await text(t2, 'date-before'); o.date = await setDate(E, '2021-03-04', 'date'); o.dateJobs = jobs(); o.dateShown = await text(t2, 'date-shown');
                if (!isOMP) { const D = (y, m, d, side = 'From') => ({[`date${side}Year`]: y, [`date${side}Month`]: m, [`date${side}Day`]: d}); o.filters = {}; for (const [k, d] of [['after 4 Mar 2021', D('2021', 'Mar', '4')], ['after 5 Mar 2021', D('2021', 'Mar', '5')], ['before 4 Mar 2021', D('2021', 'Mar', '4', 'To')], ['before 3 Mar 2021', D('2021', 'Mar', '3', 'To')]]) o.filters[k] = await look(t2, `date-${k.replace(/\W/g, '')}`, {dates: d}).catch((e) => ({error: flat(e.message, 200)})); }
                await openAt(E, TA); const a0 = asked.length; await typeRich('titleAbstract-title-control-en', `Unsaved ${un}`); await press('Metadata'); const x = await snap('unsaved-left'); o.unsaved = {dialogs: asked.slice(a0), windows: x.others, notices: x.notices, jobs: jobs(), shown: await text(t2, 'unsaved')};
            });

            await sect('names', async () => {
                ctx = await context('n'); const [t, k1, k2, g, n1, n2] = Array.from({length: 6}, word); o.words = {t, k1, k2, g, n1, n2}; const N = await make('N', {title: `Names ${t}`, keywords: [k1], ...P, ...files, published: true, ...ISSUE});
                await as('m'); await saveUnchanged(N, 'base'); await drain();
                await rename(N, `${ctx}a`, cap(n1), 'ren1'); await drain(); o.renamed1 = await looks({n1}, 'ren1'); o.landing1 = await landing(N.id, 'ren1'); o.landing1Names = new RegExp(n1, 'i').test(await guest.page.locator('body').innerText()); o.shown1 = await text(t, 'ren1-shown'); await setKeyword(N, k1, k2, 'key'); o.keyJobs = jobs(); await drain(); o.afterKeyword = await looks({n1, k2}, 'afterkey');
                await rename(N, cap(n1), cap(n2), 'ren2'); await drain(); o.renamed2 = await looks({n1, n2}, 'ren2'); await changeFile(N, g, 'file'); o.fileJobs = jobs(); await drain(); o.afterFile = await looks({n1, n2, g}, 'afterfile');
            });

            if (isOMP) await sect('oldfile', async () => {
                ctx = await context('o'); const [v1, v2, g2] = [word(), word(), word()]; o.words = {v1, v2, g2}; const V = await make('V', {title: `First ${v1}`, ...P, ...files, published: true}); await drain(); await as('m'); o.base = await looks({v1, file: 'scenario'}, 'base');
                o.create = await createVersion(V, 'create'); await openAt(V, FILES); await snap('v2-formats'); o.grid = flat(await grid().innerText(), 300); const r = await formatRow(HTML); await r.ctl.getByRole('link', {name: 'Delete', exact: true}).first().click(); o.window = await okWindow('v2-file-deleted'); o.gridAfter = flat(await grid().innerText(), 300);
                o.change = await changeFile(V, g2, 'v2-file'); await setText(V, {title: `Second ${v2}`}, 'retitle'); o.pub = await publish(V, 'pub'); await drain();
                o.files = lines(`select sf.submission_file_id, sf.file_stage, p.version from submission_files sf left join publication_formats pf on pf.publication_format_id=sf.assoc_id left join publications p on p.publication_id=pf.publication_id where sf.submission_id=${V.id} order by 1`); o.queue = await looks({v1, v2, file1: 'scenario', file2: g2}, 'queue'); o.landing = await landing(V.id, 'v2');
            });

            await sect('versions', async () => {
                ctx = await context('v'); const [v1, v2, g2, nV, nV2] = Array.from({length: 5}, word); o.words = {v1, v2, g2, nV, nV2}; const V = await make('V', {title: `First ${v1}`, ...P, ...files, published: true, ...ISSUE});
                await as('m'); const fam = one(`select setting_value from author_settings where setting_name='familyName' and author_id=(select author_id from authors where publication_id=${V.pub} order by seq limit 1)`); await rename(V, fam, cap(nV), 'name1'); await saveUnchanged(V, 'base'); await drain(); o.base = await looks({v1, file: 'scenario', nV}, 'base');
                o.rename = await rename(V, cap(nV), cap(nV2), 'name2'); o.create = await createVersion(V, 'create'); await openAt(V, TA); o.shownBeforeRetitle = (await wfInfo(page)).left; o.retitle = await setText(V, {title: `Second ${v2}`}, 'retitle', {opened: true}); await drain(); o.draft = await looks({v1, v2}, 'draft');
                o.file = await changeFile(V, g2, 'file').catch((e) => ({error: flat(e.message, 300)})); await drain(); o.publish = await publish(V, 'pub'); o.jobs = jobs(); o.versions = versions(V); o.atOnce = await looks({v1, v2}, 'once'); await drain(); o.queue = await looks({v1, v2, file1: 'scenario', file2: g2, nV, nV2}, 'queue'); o.landing = await landing(V.id, 'v2'); o.landingSaysScenario = /scenario/i.test(await guest.page.locator('body').innerText());
                o.unpublish = await unpublish(V, 'un'); o.unJobs = jobs(); o.unVersions = versions(V); o.unAtOnce = await looks({v1, v2}, 'un-once'); o.unLanding = await landing(V.id, 'v1'); await drain(); o.unQueue = await looks({v1, v2, file1: 'scenario'}, 'un-queue');
            });

            if (isOJS) await sect('issue', async () => {
                const ISS = [1, 2].map((v) => ({volume: v, number: 1, year: 2025, published: true})); ctx = await context('i', {issues: ISS}); const w = [word(), word()]; o.words = w; const J = []; for (const v of [1, 2]) J.push(await make(`issue${v}`, {title: `Held ${w[v - 1]}`, ...P, published: true, issue: {volume: v, number: 1, year: 2025}})); await drain(); await as('m');
                const issueDo = async (tab, name, action, label) => {
                    await page.goto('about:blank'); await page.goto(at('/manageIssues')); await wait(800); await page.getByRole('main').getByRole('tab', {name: tab, exact: true}).click(); await wait(900); const p = page.getByRole('tabpanel', {name: tab}); await snap(`${label}-list`);
                    const row = p.locator('tr.gridRow').filter({hasText: name}).first(); await row.locator('a.show_extras').first().click(); await page.waitForTimeout(500); const ctl = row.locator('xpath=following-sibling::tr[1]'); await loc(page, `Issues: a row's "${action}"`, ctl.getByRole('link', {name: action, exact: true})); await ctl.getByRole('link', {name: action, exact: true}).click(); await wait(1200);
                    const d = page.getByRole('dialog').last(); const window = flat(await d.innerText(), 300); await snap(`${label}-ask`); const box = d.locator('input[name=sendIssueNotification]'); if (await box.count()) await box.uncheck(); await d.getByRole('button', {name: 'OK', exact: true}).click(); await wait(2500); await snap(label); return window;
                };
                for (const [i, between] of [[0, false], [1, true]]) {
                    const name = `Vol. ${i + 1} No. 1 (2025)`; const x = {before: await look(w[i], `${i}-before`)}; o[between ? 'queueBetween' : 'noQueueBetween'] = x; x.window = await issueDo('Back Issues', name, 'Unpublish Issue', `${i}-un`); x.jobsUn = jobs(); x.state = {status: status(J[i]), versions: versions(J[i])}; x.unAtOnce = await look(w[i], `${i}-un-once`); x.landing = await landing(J[i].id, `${i}-un`);
                    if (between) { await drain(); x.index = index(J[i].id); x.unQueue = await look(w[i], `${i}-un-queue`); } x.publishWindow = await issueDo('Future Issues', name, 'Publish Issue', `${i}-pub`); x.jobsPub = jobs(); x.pubAtOnce = await look(w[i], `${i}-pub-once`); x.pubLanding = await landing(J[i].id, `${i}-pub`); await drain(); x.pubQueue = await look(w[i], `${i}-pub-queue`);
                }
            });

            await sect('import', async () => {
                ctx = await context('x'); const [w1, w2] = [word(), word()]; o.words = {w1, w2}; const X = await make('X', {title: `Export ${w1}`, ...P, ...files, published: true, ...ISSUE}); await drain(); await as('m');
                const tabs = () => page.locator('#importExportTabs [role="tab"]').allInnerTexts().then((l) => l.map((x) => flat(x))); const shown = () => page.locator('#importExportTabs [role="tabpanel"]:visible').first();
                await page.goto(at('/management/tools')); await wait(); await snap('tools'); o.toolsLink = await page.getByRole('link', {name: /Native XML Plugin/}).count(); await page.getByRole('link', {name: /Native XML Plugin/}).first().click(); await page.locator('#importExportTabs').waitFor({timeout: T}); await wait(); o.tabs = await tabs(); await snap('native');
                await page.locator('#importExportTabs [role="tab"]').filter({hasText: /^\s*Export( Articles| Preprints| Submissions)?\s*$/}).first().click(); const tab = page.locator('#exportSubmissions-tab'); await tab.locator('.listPanel__item').first().waitFor({timeout: T}); await wait(800); await tab.locator('.listPanel__item').filter({hasText: w1}).locator('input[type=checkbox]').check(); await snap('export-list'); const c0 = (await tabs()).length;
                await tab.getByRole('button', {name: /^Export (Articles|Submissions|Preprints)$/}).click(); for (let i = 0; i < 60; i++) { await sleep(500); if ((await tabs()).length > c0 && /Download|completed|failed/.test(await shown().innerText().catch(() => ''))) break; } await wait(); await snap('export-result'); o.exportSays = flat(await shown().innerText(), 300);
                const dl = page.waitForEvent('download', {timeout: T}); await shown().getByRole('button', {name: 'Download Exported File'}).first().click(); const file = outFile('export.xml'); await (await dl).saveAs(file); const xml = fs.readFileSync(file, 'utf8'); const changed = outFile('import.xml'); fs.writeFileSync(changed, xml.split(w1).join(w2)); o.fileStatus = (xml.match(/<(?:publication|article|monograph|preprint)[^>]*\sstatus="[^"]*"/g) || []).map((x) => x.match(/status="[^"]*"/)[0]);
                await page.goto(at('/management/importexport/plugin/NativeImportExportPlugin')); await page.locator('#importExportTabs').waitFor({timeout: T}); await wait(); const up = page.waitForResponse((r) => r.url().includes('uploadImportXML'), {timeout: T}); await page.locator('#importXmlForm input[type=file]').first().setInputFiles(changed); o.upload = (await up).status(); await wait(900); const c1 = (await tabs()).length; const max = one('select max(submission_id) from submissions');
                await page.locator('#importXmlForm').getByRole('button', {name: 'Import', exact: true}).click(); for (let i = 0; i < 120; i++) { await sleep(500); if ((await tabs()).length > c1 && /completed|failed/i.test(await shown().innerText().catch(() => ''))) break; } await wait(); await snap('import-result'); o.importSays = flat(await shown().innerText(), 500);
                const id = one(`select max(submission_id) from submissions where submission_id > ${max}`); o.imported = {id, status: id && one(`select status from submissions where submission_id=${id}`), jobs: jobs()}; if (id) names[id] = 'imported'; o.landing = id && await landing(id, 'imported'); o.atOnce = await looks({w1, w2}, 'once'); o.drain = await drain(); o.queue = await looks({w1, w2, file: 'scenario'}, 'queue');
            });

            await sect('file', async () => {
                ctx = await context('f'); const w = [word(), word()]; o.words = w; const F = []; for (const i of [0, 1]) F.push(await make(`F${i + 1}`, {title: `Filed ${w[i]}`, ...P, ...files, published: true, ...ISSUE})); await drain(); o.base = await looks({scenario: 'scenario'}, 'base'); await as('m');
                if (!isOMP) {
                    await openAt(F[0], FILES); await snap('page'); o.menu = await galleyMenu('HTML'); await snap('menu'); if ((o.menu || []).includes('Delete')) { await page.getByRole('menuitem', {name: 'Delete', exact: true}).click(); o.window = await okWindow('deleted'); } o.page = (await wfInfo(page)).primary; o.jobs = jobs(); o.files = lines(`select submission_file_id, file_stage from submission_files where submission_id=${F[0].id}`); o.atOnce = await looks({scenario: 'scenario'}, 'once'); o.drain = await drain(); o.queue = await looks({scenario: 'scenario', title: w[0]}, 'queue'); o.index = index(F[0].id); await saveUnchanged(F[0], 'resave'); await drain(); o.resaved = await looks({scenario: 'scenario'}, 'resaved');
                } else {
                    await openAt(F[0], FILES); await snap('page'); const r = await formatRow(HTML); await snap('row'); o.row = r && {text: r.text, links: r.links, rowLinks: r.rowLinks}; await r.ctl.getByRole('link', {name: 'Delete', exact: true}).first().click(); o.window = await okWindow('file-deleted'); o.gridAfter = flat(await grid().innerText(), 300);
                    await openAt(F[1], FILES); const q = await formatRow('HTMLDigital'); await snap('format-row'); o.format = q && {text: q.text, links: q.links, rowLinks: q.rowLinks}; await q.ctl.getByRole('link', {name: 'Delete', exact: true}).first().click(); o.formatWindow = await okWindow('format-deleted'); o.formatGridAfter = flat(await grid().innerText(), 300);
                    o.jobs = jobs(); o.files = F.map((s) => lines(`select submission_file_id, file_stage from submission_files where submission_id=${s.id}`)); await drain(); o.queue = await looks({scenario: 'scenario'}, 'queue'); o.landing = [await landing(F[0].id, 'F1'), await landing(F[1].id, 'F2')];
                    for (const s of F) await saveUnchanged(s, `resave-${s.key}`); await drain(); o.resaved = await looks({scenario: 'scenario'}, 'resaved');
                    await unpublish(F[0], 'un1'); await publish(F[0], 'pub1'); await drain(); o.republishedNoQueueBetween = await looks({scenario: 'scenario'}, 'repub1'); await unpublish(F[0], 'un2'); await drain(); await publish(F[0], 'pub2'); await drain(); o.republishedQueueBetween = await looks({scenario: 'scenario', w1: w[0]}, 'repub2');
                    o.tool = flat(cli(app, 'tools/rebuildSearchIndex.php').stdout, 160); await drain(); o.rebuilt = await looks({scenario: 'scenario', w2: w[1]}, 'rebuilt');
                }
            });

            await sect('decline', async () => {
                ctx = await context('d'); const [w1, w2, w3] = [word(), word(), word()]; o.words = {w1, w2, w3}; const mk = (k, w, d) => make(k, {title: `Doomed ${w}`, ...(isOPS ? {} : {decisions: d}), published: true, ...ISSUE});
                const D1 = await mk('D1', w1, ['skipExternalReview', 'sendToProduction']); const D2 = await mk('D2', w2, ['skipExternalReview']); await drain(); await as('m');
                o.D1stages = await stages(D1, 'd1'); o.D2stages = await stages(D2, 'd2'); o.before = await looks({w1, w2}, 'before');
                // a decision recorded while the item is published
                const back = async (s, label) => { const r = {}; for (const [stage, name] of isOPS ? [['Production', 'Decline Submission']] : [['Production', 'Back To Copyediting'], ['Copyediting', 'Cancel Copyediting'], ['Submission', 'Decline Submission']]) { const a = await decide(s, stage, name, `${label}-${name.replace(/\W/g, '')}`).catch((e) => ({error: flat(e.message, 300)})); r[name] = a; r[name].versions = versions(s); } return r; };
                o.whilePublished = await back(D2, 'live'); o.whilePublishedSearch = await looks({w2}, 'live'); o.whilePublishedLanding = await landing(D2.id, 'live'); o.whilePublishedStages = await stages(D2, 'live-st'); o.whilePublishedDelete = Object.values(o.whilePublishedStages).some((x) => (x.actions || []).includes('Delete')); o.whilePublishedJobs = jobs(); await drain(); o.whilePublishedQueue = await looks({w2}, 'live-queue');
                if (o.whilePublishedDelete) { o.deletedWhilePublished = await deleteIt(D2, 'live-del'); o.deletedWhilePublishedSearch = await looks({w2}, 'live-del'); await drain(); }
                // unpublished first, then declined and deleted, every job still waiting
                sql(app, 'delete from jobs'); await setText(D1, {title: `Doomed ${w1} ${w3}`}, 'save'); o.un = await unpublish(D1, 'un'); o.unSearch = await looks({w1}, 'un'); o.afterUnpublish = await back(D1, 'un'); o.declinedSearch = await looks({w1}, 'declined'); o.indexBeforeDelete = index(D1.id); o.del = await deleteIt(D1, 'del'); o.jobsWaiting = jobs(); o.indexLeft = index(D1.id); o.delSearch = await looks({w1}, 'del'); await as('admin'); o.delSearchAdmin = await look(w1, 'del-admin', {pg: page});
                o.drain = await drain(); o.indexAfter = index(D1.id); o.failed = lines('select id, payload from failed_jobs order by id desc limit 4').map((l) => { const i = l.indexOf('|'); const p = JSON.parse(l.slice(i + 1)); return `${l.slice(0, i)} ${p.displayName}`; }); o.failedWhy = lines("select id, replace(left(exception, 260), chr(10), ' ') from failed_jobs order by id desc limit 4");
                await page.goto(app.url('/index.php/index/en/admin')); await wait(); await snap('admin'); await page.getByRole('link', {name: 'View Failed Jobs', exact: true}).first().click(); await wait(1500); await snap('failed-jobs'); o.failedUrl = rel(page.url()); o.failedPage = flat(await page.locator('main').first().innerText(), 1500);
                const more = page.locator('main table').getByRole('link', {name: 'Details', exact: true}).or(page.locator('main table').getByRole('button', {name: 'Details', exact: true})).first(); if (await more.count()) { await more.click(); await wait(1500); await snap('failed-details'); o.failedDetails = flat(await page.locator('main').first().innerText(), 900); }
            });

            await sect('rebuild', async () => {
                const A = await context('ra'); const B = await context('rb'); const [wa, wb] = [word(), word()]; ctx = A; await make('inA', {title: `Kept ${wa}`, ...P, published: true, ...ISSUE}, A); await make('inB', {title: `Kept ${wb}`, ...P, published: true, ...ISSUE}, B); await drain(); o.contexts = {A, B}; o.words = {wa, wb};
                const both = async (l) => ({A: await look(wa, `${l}-A`, {c: A}), B: await look(wb, `${l}-B`, {c: B})}); const size = () => ({rows: one('select count(*) from submission_search_objects'), jobs: one('select count(*) from jobs')}); o.before = {...await both('before'), ...size()};
                for (const [k, args] of [['noPath', []], ['pathA', [A]], ['unknown', ['no-such-path']]]) { const r = cli(app, 'tools/rebuildSearchIndex.php', args); o[k] = {code: r.code, stdout: r.stdout.split('\n').filter((x) => x.trim()).slice(0, 12), stderr: flat(r.stderr, 300), ...size(), search: await both(k)}; o[k].drain = await drain(); o[k].afterQueue = {...await both(`${k}-queue`), ...size()}; }
            });

            await sect('live', async () => {
                ctx = await context('j'); const w = word(); const L = await make('L', {title: `Live ${w}`, ...P, ...ISSUE}); o.jobRunner = (fs.readFileSync(app.configFile, 'utf8').match(/^job_runner\s*=.*$/m) || [])[0]; await as('m'); sql(app, 'delete from jobs'); const t0 = Date.now(); await publish(L, 'pub'); o.polls = [];
                for (let i = 0; i < 10; i++) { const r = await look(w, `poll${i}`); o.polls.push(`${Math.round((Date.now() - t0) / 1000)} s: ${r} (jobs waiting ${one('select count(*) from jobs')})`); if (!/^none/.test(r)) break; await sleep(3000); }
            });

            await sect('look', async () => {
                ctx = await context('s'); await as('admin'); await page.goto(app.url('/index.php/index/en/admin')); await wait(); await snap('admin'); o.admin = (await page.locator('main a, main button').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean);
                await page.goto(app.url('/index.php/index/en/admin/systemInfo')); await wait(); await snap('system-info'); o.systemInfo = (await page.locator('main').innerText()).split('\n').map((x) => flat(x)).filter((x) => /min_word|results_per|^index\[|^search$/i.test(x)); o.systemInfoEditable = await page.locator('main input:visible, main select:visible, main textarea:visible').count();
                await as('m'); for (const x of ['website', 'distribution']) { await page.goto(at(`/management/settings/${x}`)); await wait(1000); await snap(`settings-${x}`); o[x] = (await page.getByRole('tab').allInnerTexts()).map((y) => flat(y)); }
                await page.goto(at('/management/settings/website')); await wait(); await page.locator('#setup-button').click(); await wait(500); await page.getByRole('tab', {name: 'Lists', exact: true}).first().click(); await wait(500); await snap('lists'); o.lists = flat(await page.locator('form').filter({has: page.locator('input[name="itemsPerPage"]')}).innerText(), 400);
                await page.goto(at('/management/settings/distribution')); await wait(); const acc = page.getByRole('tab', {name: 'Access', exact: true}); if (await acc.count()) { await acc.first().click(); await wait(500); await snap('access'); o.access = flat(await page.getByRole('tabpanel').filter({visible: true}).last().innerText(), 600); }
            });
        } finally { await guest.close(); await close(); }
    }

    const main = PARTS.filter((p) => p !== 'live');
    if (main.length) { const srv = await own('a'); try { await drive(srv, main); } finally { await srv.close(); } }
    if (on('live')) { const srv = await own('b', [['queues', 'job_runner', 'On']]); try { await drive(srv, ['live']); } finally { await srv.close(); } }
    note(`K4 ${RUN} [${fleet.name}]: ${JSON.stringify(Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, v.ok])))}`);
});
