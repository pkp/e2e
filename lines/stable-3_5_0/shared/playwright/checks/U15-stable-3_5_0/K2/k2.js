// U15 on stable-3_5_0, claim check chunk K2: what text is searched, how words match, the order of results, the search settings of the
// configuration file (spec lines/stable-3_5_0/docs/specs/U15-search.md: Rules 3, 4 and 11; Fields "By Author"; Settings, the three
// [search] bullets; Cross-feature "Contributors & affiliations"; notes c, d, j, n, td2, td3, td4, td6, td7, td16, td29).
//
// Everything runs on the kit's ownServer() with a files folder of its own (outFile('own-files-….d')), so the fleet and its shared job
// queue are never written. PART= one or more of (comma separated, default all, this order); each part seeds its own scratch context:
//   match    Rule 4: 100-odd queries typed in the box by a visitor, some with the site read in French; eight of them as reader, manager
//   text     Rule 3 on one item whose every detail holds its own word, typed on the workflow's pages; {OJS OPS} the same words in "By Author"
//   author   {OJS OPS} "By Author" beside the search box, operators, page 2, a reload; reader and manager
//   files    Rule 3, files: txt, html, xml, csv, pdf, ps, docx uploaded on screen; words at the edges of one-line HTML and XML; "word(s) other"
//   order    Rule 11: occurrences, galley text, ties, two words, two languages
//   config   Settings: min_word_length, results_per_keyword, index[<mime>] off, on and broken (the own server's file is edited in place)
//   sysinfo  Administration › System Information and the manager's settings: where the three keys are shown
//
// Run (each app twice, PROBE_RUN=s1 then s2; one process per app at a time, since the own server's files are named by run and app):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U15-stable-3_5_0 PROBE_AGENT=ccK2 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U15-stable-3_5_0/K2/k2.js
// Facts: k2-<part>-<run>-<app>.json (each query: what was typed, what the page listed, `want` where the spec says, `ok`); the screens of
// a part: k2-<part>-screens-<run>-<app>.json; pictures k2-<part>-<label>-….png. No other script.
const fs = require('fs');
const {execFileSync} = require('child_process');
const {request} = require('@playwright/test');
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, tag, outFile, sql, cli, ownServer} = require('../../../probe');
const {PkpApi} = require('../../../support/api.js');

const RUN = process.env.PROBE_RUN || 's0';
const ALL = ['match', 'text', 'author', 'files', 'order', 'config', 'sysinfo'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 500));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const seen = new Set();
/** A made-up letters-only word, never the same twice. */
function word(n = 4) {
    const pick = (s) => s[Math.floor(Math.random() * s.length)];
    for (;;) { let w = ''; for (let i = 0; i < n; i++) w += pick('bcdfgklmnprstvz') + pick('aeiou'); w += pick('kmnptv'); if (!seen.has(w)) { seen.add(w); return w; } }
}

const readSearch = (page) => page.evaluate(() => {
    const t = (e) => (e ? (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim() : null);
    const main = document.querySelector('.page_search') || document.querySelector('main') || document.body;
    const items = [...main.querySelectorAll('.search_results > li, .obj_monograph_summary')].map((li) => {
        const a = [...li.querySelectorAll('a[href]')].find((x) => /\/(article\/view|preprint\/view|catalog\/book)\//.test(x.getAttribute('href')) && t(x));
        return {id: a ? Number((a.getAttribute('href').match(/\/(?:view|book)\/(\d+)/) || [])[1]) : null, title: t(a)};
    });
    const val = (n) => { const e = [...document.querySelectorAll(`.page_search [name="${n}"]`)].pop(); return e ? e.value : null; };
    return {items, notice: [...main.querySelectorAll('.cmp_notification, .search_results')].filter((e) => !e.querySelector('li')).map(t).filter(Boolean).join(' / ') || null, count: t(main.querySelector('.monograph_count')), info: t(main.querySelector('.cmp_pagination')), query: val('query'), authors: val('authors'), body: main === document.body ? t(main).slice(0, 200) : undefined};
}).catch((e) => ({items: [], error: String(e.message)}));

const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]'); const root = header && (header.closest('[role=dialog]') || header.parentElement);
    if (!root) return {panel: false, body: txt(document.body).slice(0, 300)};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`);
    return {panel: true, header: txt(header), left: txt(q('controls-left')), primary: (txt(q('primary-items')) || '').slice(0, 1500), menu: [...root.querySelectorAll('nav a')].filter(vis).map((a) => (a.textContent || '').trim().replace(/\s+/g, ' '))};
}).catch((e) => ({error: String(e.message)}));

forEachApp(async (fleet) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => fleet.name === n);
    const TA = 'Title & Abstract'; const FILES = isOMP ? 'Publication Formats' : 'Galleys'; const HTML = isOPS ? 'preprint.html' : 'article.html'; const PDF = isOPS ? 'preprint.pdf' : 'article.pdf'; const TXT = 'not-an-image.txt';

    async function own(name) {
        const files = outFile(`own-files-${name}.d`); fs.rmSync(files, {recursive: true, force: true});
        const src = (fs.readFileSync(fleet.configFile, 'utf8').match(/^files_dir\s*=\s*"?([^"\n]+)"?/m) || [])[1].trim();
        execFileSync('cp', ['-a', src, files]);
        const srv = await ownServer(fleet, {config: [['files', 'files_dir', files]]});
        const ctx = await request.newContext({baseURL: srv.app.baseURL, extraHTTPHeaders: {'X-Test-Key': fleet.testApiKey}, timeout: 90_000});
        srv.app.api = new PkpApi(ctx);
        return {app: srv.app, close: async () => { await ctx.dispose().catch(() => {}); srv.close(); fs.rmSync(files, {recursive: true, force: true}); }};
    }

    async function drive(app, part) {
        const lines = (q) => String(sql(app, q)).split('\n').filter(Boolean);
        const one = (q) => lines(q)[0] || null;
        async function drain() {
            const f0 = Number(one('select count(*) from failed_jobs')); let out = '';
            for (let i = 0; i < 8; i++) { const r = cli(app, 'lib/pkp/tools/jobs.php', ['work', '--stop-when-empty=1']); out += r.stdout + r.stderr; if (one('select count(*) from jobs') === '0') break; await sleep(6000); }
            return {left: one('select count(*) from jobs'), newFailures: Number(one('select count(*) from failed_jobs')) - f0, says: /error|exception/i.test(out) ? flat(out.split('\n').filter((l) => /error|exception|fail/i.test(l)).join(' | '), 600) : undefined};
        }
        /** The words the index holds for a submission, in order, as evidence beside the screen. */
        const index = (id) => lines(`select so.type || ' ' || string_agg(kl.keyword_text, ' ' order by so.object_id, ok.pos) from submission_search_objects so join submission_search_object_keywords ok on ok.object_id=so.object_id join submission_search_keyword_list kl on kl.keyword_id=ok.keyword_id where so.submission_id=${id} group by so.type order by so.type`).map((x) => x.slice(0, 700));

        const o = {run: RUN, app: app.name}; const screens = {};
        const save = () => { record(`k2-${part}`, o); record(`k2-${part}-screens`, screens); };
        const {page, close} = await launch(app); const guest = await launch(app); const bad = [];
        for (const p of [page, guest.page]) p.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 200)}`); });
        o.bad = bad;
        let ctx = ''; const names = {}; let n = 0;
        const at = (p, c = ctx, l = 'en') => app.url(`/index.php/${c}/${l}${p}`);
        const as = async (who, pg = page) => { await signIn(pg, who === 'admin' ? 'admin' : `${ctx}${who}`, who === 'admin' ? {} : {contextPath: ctx}); await idle(pg).catch(() => {}); };
        const wait = async (ms = 700) => { await idle(page).catch(() => {}); await page.waitForTimeout(ms); await idle(page).catch(() => {}); };
        const snap = async (label, pg = page, png = false) => { const s = await screen(pg).catch((e) => ({error: flat(e.message, 200)})); screens[label] = {...s, info: pg === page ? await wfInfo(pg) : undefined}; if (png) await shot(pg, `k2-${part}-${label}`).catch(() => {}); return s; };

        /** One search from the context's Search page, or from the results the page already shows: the box (and "By Author") filled, the form's own "Search" pressed. */
        async function look(q, {pg = guest.page, authors = null, locale = 'en', fresh = authors !== null, png = null} = {}) {
            if (fresh || !pg.url().includes(`/${ctx}/${locale}/search`)) { await pg.goto(at('/search', ctx, locale)); await idle(pg).catch(() => {}); }
            const form = pg.locator('.page_search form').filter({has: pg.locator('input[name="query"]')}).last();
            await form.locator('input[name="query"]').fill(q); if (!isOMP) await form.locator('input[name="authors"]').fill(authors || '');
            await Promise.all([pg.waitForNavigation({timeout: T}), form.locator('button[type="submit"]').first().click()]); await idle(pg).catch(() => {});
            n += 1; const s = await screen(pg).catch(() => ({})); const r = await readSearch(pg); const key = `q${String(n).padStart(3, '0')}`; screens[key] = {q, authors, locale, text: s.text && s.text.main, notices: s.notices}; if (png) await shot(pg, `k2-${part}-${png}`).catch(() => {});
            return {q, ...(authors !== null ? {authors} : {}), ...(locale !== 'en' ? {locale} : {}), list: r.items.map((i) => names[i.id] || `other#${i.id}`), says: r.notice || r.count || undefined, info: r.info || undefined, boxAfter: r.query === q ? undefined : r.query, authorsAfter: authors === null || r.authors === authors ? undefined : r.authors, error: r.error, body: r.body, screen: key};
        }
        /** A query and the items the spec's text gives it (order free); `want` null records only. */
        const checks = o.checks = {};
        async function check(group, q, want, opt = {}) {
            const r = await look(q, opt).catch((e) => ({q, list: [], error: flat(e.message, 200)})); const ok = want === null ? undefined : JSON.stringify([...r.list].sort()) === JSON.stringify([...want].sort());
            (checks[group] = checks[group] || []).push({...r, want: want === null ? undefined : want, ok}); if (ok === false) console.log(`[k2 ${RUN} ${app.name} ${part}] DIFF ${group}: ${JSON.stringify({q, a: opt.authors, l: opt.locale})} want ${want} got ${r.list} ${r.error || ''}`); return r;
        }

        // ---- seeding
        const P = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']}; const ISSUE = isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {};
        async function context({users = {}, context: more = {}, ...rest} = {}) {
            const t = tag(`u15vk2${part.slice(0, 3)}`); const roles = {m: {roles: ['manager']}, a: {roles: ['author']}, r: {roles: ['reader']}, ...users};
            await app.api.createContext({tag: t, context: {name: `U15 K2 ${t}`, supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA'], ...more}, users: Object.entries(roles).map(([k, r]) => ({username: `${t}${k}`, ...r})),
                ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}), ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {}), ...rest});
            ctx = t; o.ctx = t; return t;
        }
        async function make(key, spec, {by = 'a', published = true} = {}) {
            const r = await app.api.createSubmission({tag: `${ctx}${key}`, context: ctx, submitter: `${ctx}${by}`, abstract: 'A plain abstract.', ...P, ...(published ? {published: true, ...ISSUE} : {}), ...spec}); names[r.submissionId] = key; return {id: r.submissionId, pub: r.publicationId, key};
        }
        const fileSeed = (list) => (isOMP ? {publicationFormats: list.map(([name, file]) => ({name, file}))} : {galleys: list.map(([label, file]) => ({label, locale: 'en', file}))});

        // ---- the workflow
        const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
        const region = (x) => panel().locator(`[data-cy="workflow-${x}"]`);
        async function open(s) {
            await page.goto('about:blank'); await page.goto(at(`/dashboard/editorial?workflowSubmissionId=${s.id}`));
            await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T});
            await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 20000}).catch(() => {}); await wait(500);
        }
        async function press(entry) { const l = panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${esc(entry)}\\s*$`)}).last(); if (!(await l.count())) throw new Error(`no entry "${entry}": ${JSON.stringify((await wfInfo(page)).menu)}`); await l.click({timeout: 10000}); await wait(900); }
        const openAt = async (s, entry) => { await open(s); await press(entry); };
        const editorReady = async (id) => { await page.waitForFunction((x) => !!(window.tinymce && window.tinymce.get(x) && window.tinymce.get(x).initialized), id, {timeout: T}); await sleep(400); };
        /** Types into a rich text box; `value` a string, or a function that presses the keys itself. */
        async function typeRich(id, value) { await editorReady(id); await page.locator(`#${id}_ifr`).contentFrame().locator('body').click(); await page.keyboard.press('ControlOrMeta+A'); if (typeof value === 'function') await value(page.keyboard); else await page.keyboard.type(value); await sleep(300); return page.evaluate((x) => window.tinymce.get(x).getContent(), id); }
        async function saveForm(label) {
            const done = page.waitForResponse((r) => /\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
            await region('primary-items').locator('.pkpFormPage__footer').getByRole('button', {name: 'Save', exact: true}).last().click({timeout: 10000}); const r = await done; await wait(1000); await snap(`${label}-saved`); return r && r.status();
        }
        async function chip(field, value) { const f = region('primary-items').locator('.pkpFormField').filter({has: page.locator(`[id^="metadata-${field}-control"]`)}).first(); const box = f.locator('input').first(); await box.click(); await box.pressSequentially(value, {delay: 15}); await sleep(700); await box.press('Enter'); await sleep(400); return (await f.locator('.pkpAutosuggest__selection').allInnerTexts()).map((x) => flat(x)); }
        async function publish(s, label) {
            await openAt(s, TA); const b = region('controls-right').getByRole('button', {name: /^(Publish|Post|Schedule For Publication)$/}).first(); await b.click(); await wait(1500);
            const sel = page.getByRole('dialog').last().locator('select[name="issueId"]');
            if (isOJS && (await sel.count())) { const v = await sel.locator('option').evaluateAll((os) => (os.find((e) => e.textContent.includes('Vol. 1 ')) || {}).value); await sel.selectOption(v); await page.getByRole('dialog').last().locator('.pkpFormPage__footer button').last().click(); await wait(2500); }
            const go = page.locator('.pkpWorkflow__publishModal').last().locator('.pkpFormPage__footer button').last(); await go.waitFor({timeout: T}); const done = page.waitForResponse((r) => /\/publish\b/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await go.click(); const r = await done; await wait(1500); await snap(`${label}-published`); return r && r.status();
        }
        /** "Change File" of a galley or a format, walked through the upload window's three steps. */
        async function changeFile(slot, file) {
            if (isOMP) {
                const row = page.locator('[id^="component-grid-catalogentry-publicationformatgrid"]').first().locator('tr.gridRow').filter({hasText: new RegExp(`${slot}\\s*Digital`)}).first(); const more = row.locator('a.show_extras'); if (await more.count()) { await more.first().click(); await page.waitForTimeout(600); }
                const l = [row.locator('xpath=following-sibling::tr[1]'), row].map((x) => x.getByRole('link', {name: 'Change File', exact: true})); await ((await l[0].count()) ? l[0] : l[1]).first().click();
            } else { await page.locator('[data-cy="galley-manager"] tbody tr').filter({hasText: slot}).first().getByRole('button', {name: /More Actions/}).click(); await page.waitForTimeout(500); await page.getByRole('menuitem', {name: 'Change File', exact: true}).click(); }
            const wz = page.getByRole('dialog').filter({has: page.getByRole('tab', {name: /^1\. Upload File/})}).last(); await wz.waitFor({timeout: T}); await wait(800);
            const g = wz.locator('select[id^="genreId"]'); if ((await g.count()) && (await g.isVisible()) && (await g.isEnabled())) { const v = await g.locator('option').evaluateAll((os) => (os.find((x) => /Text|Manuscript/.test(x.textContent)) || os[1] || {}).value); await g.selectOption(v); await wait(500); }
            await page.locator('input[type="file"]').last().setInputFiles(file); await wz.getByRole('button', {name: /Change File/}).waitFor({timeout: T}); await wait(700);
            await wz.getByRole('button', {name: 'Continue', exact: true}).click(); await wait(1500); await wz.getByRole('button', {name: 'Continue', exact: true}).click(); await wait(1500); await wz.getByRole('button', {name: 'Complete', exact: true}).click(); await wait(1800);
        }
        const fileRows = (id) => lines(`select f.file_id, sf.submission_file_id, f.mimetype from submission_files sf join files f on f.file_id=sf.file_id where sf.submission_id=${id} order by 2`);

        const body = {
            async match() {
                await context();
                const w = o.words = Object.fromEntries(['A', 'Abs', 'B', 'B2', 'C', 'D', 'E', 'H', 'S', 'p', 'q', 'r', 'L', 'half'].map((k) => [k, word()])); const L1 = 'x' + word(19).slice(0, 39); const long = [L1 + 'bekota', L1 + 'zumiri'];
                await make('A', {title: `The publications of children about ${w.A}`, abstract: `<p>An abstract about ${w.Abs} and its ox measurement.</p>`}); await make('B', {title: `The ${w.B} study`}); await make('B2', {title: `Several ${w.B2} studies`});
                await make('C', {title: {en: `Plain ${w.C}`, fr_CA: `Une étude ${w.C}`}}); await make('E', {title: `Etude ${w.E}`}); await make('D', {title: `The ${w.D}-harbour survey 2024`});
                await make('H1', {title: `${w.H} harbour children`}); await make('H2', {title: `${w.H} children harbour`}); await make('H3', {title: `${w.H} harbour-children`}); await make('H4', {title: `${w.H} harbour of the children`}); await make('H5', {title: `${w.H} harbour quiet children`}); await make('H6', {title: `${w.H} harbour`, abstract: '<p>children stand first here</p>'});
                await make('S', {title: `The new first value of ${w.S} covid19`, abstract: '<p>However, some text and 2024 or 3.5 of it.</p>'});
                await make('J1', {title: `One ${w.p}`}); await make('J2', {title: `One ${w.q}`}); await make('J3', {title: `One ${w.p} ${w.q}`}); await make('J4', {title: `One ${w.p}`, abstract: `<p>Holds ${w.r} too.</p>`}); await make('J5', {title: `One ${w.r}`});
                await make('L1', {title: `Long ${long[0]}`}); await make('L2', {title: `Long ${long[1]}`}); o.long = long;
                o.drain = await drain(); o.index = {A: index(Object.keys(names).find((k) => names[k] === 'A')), S: index(Object.keys(names).find((k) => names[k] === 'S')), H4: index(Object.keys(names).find((k) => names[k] === 'H4'))};
                await guest.page.goto(at('/')); await idle(guest.page); await snap('home', guest.page); await guest.page.getByRole('link', {name: 'Search', exact: true}).first().click(); await idle(guest.page); await snap('bare', guest.page, true); o.bareText = flat(await guest.page.locator('.page_search').innerText(), 1500); await loc(guest.page, 'Search page: the search box', guest.page.locator('.page_search form input[name="query"]'));
                const H = ['H1', 'H2', 'H3', 'H4', 'H5', 'H6']; const HC = ['H1', 'H3', 'H4']; const {p, q, r} = w; const kids = ['A', ...H];
                const g = async (group, list, opt) => { for (const [x, want] of list) await check(group, x, want, opt); };
                await g('fragments', [['publi', []], ['publication', []], ['publications', ['A']], ['study', ['B']], ['studies', ['B2']], ['child', []], ['children', kids], ['PUBLICATIONS', ['A']], ['Publications', ['A']], [w.A.toUpperCase(), ['A']]]);
                await g('asterisk', [['publi*', ['A']], ['*cations', ['A']], ['pub*ons', ['A']], ['publications*', ['A']], ['stud*', ['B', 'B2']], ['pu*', ['A']], ['p*', null], ['*', null], ['***', null], ['publi?ations', []], ['publi%', []], [`${w.A.slice(0, 5)}* child*`, ['A']]]);
                await g('several', [[`${p} ${q}`, ['J3']], [`${q} ${p}`, ['J3']], [`${p} ${r}`, ['J4']], [`${w.A} ${w.Abs}`, ['A']], [`${p} ${w.B}`, []], [`${p} OR ${q}`, ['J1', 'J2', 'J3', 'J4']], [`${p} or ${q}`, ['J1', 'J2', 'J3', 'J4']], [`${p} Or ${q}`, ['J1', 'J2', 'J3', 'J4']], [`${p} AND ${q}`, ['J3']], [`${p} and ${q}`, ['J3']], [`${p} + ${q}`, ['J3']], [`+${p} +${q}`, ['J3']], [`${p} +${q}`, ['J3']],
                    [`${p} NOT ${q}`, ['J1', 'J4']], [`${p} not ${q}`, ['J1', 'J4']], [`${p} AND NOT ${q}`, ['J1', 'J4']], [`${p} -${q}`, ['J1', 'J4']], [`${p} - ${q}`, null], [`NOT ${p}`, []], [`-${p}`, []], [`NOT ${p} ${q}`, ['J2']], [`-${p} ${q}`, ['J2']]]);
                await g('brackets', [[`${r} (${p} OR ${q})`, ['J4']], [`(${p} OR ${q}) ${r}`, ['J4']], [`${r} ${p} OR ${q}`, ['J4', 'J5']], [`${p} OR ${q} ${r}`, ['J4', 'J5']], [`(${p} ${q}) OR ${r}`, ['J3', 'J4', 'J5']], [`${p} NOT (${q} OR ${r})`, ['J1']], [`${p} OR ${q} OR ${r}`, ['J1', 'J2', 'J3', 'J4', 'J5']]]);
                await g('operator edges', [[`${p} OR NOT ${q}`, null], [`NOT ${q} OR ${p}`, null], [`${r} OR -${q}`, null], [`${p} OR`, null], [`OR ${p}`, null], [`${p}) ${q}`, null], [`${p}(${q}) ${r}`, null], [`${p}(s) ${r}`, null], [`(${p}`, null], [`${p} NOT`, null], [`NOT NOT ${p} ${q}`, null], [`children not ${w.A}`, null]]);
                await g('phrases', [[`"harbour children"`, HC], [`"children harbour"`, ['H2']], ['harbour children', H], ['harbour-children', HC], ['children-harbour', ['H2']], ['harbour.children', HC], ['harbour&children', HC], ['harbour/children', HC], ['harbour,children', HC], ['harbour:children', HC], ['harbour_children', HC], ["harbour'children", HC], ['harbour\u2013children', HC], ['"harbour of the children"', HC], [`"children ${w.A}"`, ['A']], [`"${w.A} children"`, []], ['"publications children"', ['A']], ['"children publications"', []], [`children-${w.A}`, ['A']], [`${w.D}-harbour`, ['D']], [`${w.D} harbour`, ['D']], [`"${w.D} harbour"`, ['D']], [`harbour-${w.D}`, []], ['"harb* child*"', HC], [`"harbour children" -${w.H}`, []], [`${w.H} -"harbour children"`, ['H2', 'H5', 'H6']], ['"harbour children', null], ['\u201Charbour children\u201D', null], [`${w.H} harbour, children`, H]]);
                await g('one word in marks', [[`"${w.A}"`, ['A']], [`(${w.A})`, ['A']], [`${w.A},`, ['A']], [`${w.A}.`, ['A']], [`[${w.A}]`, ['A']], [`'${w.A}'`, ['A']], [`${w.A}!?`, ['A']], [`<${w.A}>`, ['A']], [`\u201C${w.A}\u201D`, ['A']], [`#${w.A}`, ['A']], [`${w.A} & ${w.Abs}`, ['A']]]);
                await g('dropped', [...['the', 'of', 'and', 'or', 'about', 'new', 'first', 'value', 'however', 'ox', '2024', '3.5', 'the of 2024', '"the new"'].map((x) => [x, []]), [`the ${w.A}`, ['A']], [`ox ${w.A}`, ['A']], [`2024 ${w.D}`, ['D']], [`2024 ${w.A}`, ['A']], [`however value ${w.A}`, ['A']], [`The publications of children about ${w.A}`, ['A']], ['covid19', ['S']], ['covid-19', null], ['some', []], [`NOT the ${w.A}`, null], [`the OR ${w.A}`, null]]);
                await g('accents', [['étude', ['C']], ['etude', ['E']], ['ÉTUDE', ['C']], ['Etude', ['E']]]);
                await g('long words', [[long[0], null], [long[1], null], [L1.slice(0, 40), null], [L1.slice(0, 39), null]]);
                await g('French', [[`${p} OU ${q}`, ['J1', 'J2', 'J3', 'J4']], [`${p} ou ${q}`, ['J1', 'J2', 'J3', 'J4']], [`${p} SAUF ${q}`, ['J1', 'J4']], [`${p} sauf ${q}`, ['J1', 'J4']], [`${p} ET ${q}`, ['J3']], [`${p} OR ${q}`, null], [`${p} NOT ${q}`, null], [`${p} -${q}`, ['J1', 'J4']], ['les étude', null], ['étude', ['C']], [w.A, ['A']]], {locale: 'fr_CA'});
                await g('French words in English', [[`${p} OU ${q}`, null], [`${p} SAUF ${q}`, null]]);
                o.again = (await look(`${p} OR ${q}`, {fresh: false})).list; await look(`${p} "${q}"`, {png: 'one-result'});
                for (const who of ['r', 'm']) { await as(who); const pg = page; const out = []; for (const [x, want] of [['publi', []], ['publi*', ['A']], [`${p} ${q}`, ['J3']], [`${p} OR ${q}`, ['J1', 'J2', 'J3', 'J4']], [`${p} -${q}`, ['J1', 'J4']], ['"children harbour"', ['H2']], ['the', []], ['étude', ['C']]]) out.push((await check(`signed in: ${who}`, x, want, {pg})).list.join()); }
            },

            async text() {
                const w = o.words = Object.fromEntries(['Pre', 'T', 'Sub', 'Abs', 'Bold', 'After', 'FrT', 'FrAbs', 'Key', 'FrKey', 'Subj', 'Disc', 'Type', 'Cov', 'Agency', 'Sect', 'G', 'F', 'Pref', 'Bio', 'Aff', 'Holder'].map((k) => [k, word()]));
                await context({users: {a: {roles: ['author'], givenName: w.G, familyName: w.F, affiliation: `${w.Aff} University`}, b: {roles: ['author']}}, metadata: {keywords: 'enable', subjects: 'enable', disciplines: 'enable', agencies: 'enable', coverage: 'enable', type: 'enable'},
                    ...(isOMP ? {series: [{path: 'ser', title: `${w.Sect} series`}]} : {sections: [{abbrev: 'SEC', title: `${w.Sect} papers`, wordCount: 0}]})});
                const X = await make('X', {title: {en: `${w.T} start`, fr_CA: `Titre ${w.FrT}`}, abstract: {en: '<p>Seeded.</p>', fr_CA: `<p>Texte ${w.FrAbs}</p>`}, keywords: {en: [w.Key], fr_CA: [w.FrKey]}, copyrightHolder: `${w.Holder} Society`, ...(isOMP ? {series: 'ser'} : {supportingAgencies: [w.Agency]})}, {published: false});
                await as('m'); await openAt(X, TA); o.menu = (await wfInfo(page)).menu; await snap('ta-open');
                await page.locator('input[name="prefix-en"], #titleAbstract-prefix-control-en').first().fill(w.Pre); await typeRich('titleAbstract-title-control-en', `${w.T} start`); await typeRich('titleAbstract-subtitle-control-en', `${w.Sub} findings`);
                const bold = async () => { await page.locator('.pkpFormField').filter({has: page.locator('#titleAbstract-abstract-control-en_ifr')}).last().locator('button[aria-label="Bold"], button[title="Bold"]').first().click(); await sleep(400); };
                o.abstractHtml = await typeRich('titleAbstract-abstract-control-en', async (k) => { await k.press('Delete'); await sleep(300); await k.type(`Text ${w.Abs} `, {delay: 120}); await sleep(500); await bold(); await k.type(w.Bold.slice(0, 1)); await sleep(1500); o.afterOneBoldLetter = await page.evaluate(() => { const e = window.tinymce.get('titleAbstract-abstract-control-en'); const r = e.selection.getRng(); return {html: e.getContent(), before: r.startContainer.textContent.slice(0, r.startOffset), node: r.startContainer.parentNode.nodeName}; }); await k.type(w.Bold.slice(1), {delay: 300}); await sleep(500); await bold(); await k.type(` ${w.After} here`, {delay: 120}); });
                // the caret can jump to the start of the box after "Bold": keep what the box then held, and type the plain text over it
                if (!o.abstractHtml.includes(`<strong>${w.Bold}</strong>`)) { o.boldTyping = o.abstractHtml; o.abstractHtml = await typeRich('titleAbstract-abstract-control-en', `Text ${w.Abs} ${w.Bold} ${w.After} here`); }
                await snap('ta-filled'); o.saveTA = await saveForm('ta'); await openAt(X, TA); await snap('ta-reopened'); o.taStored = lines(`select setting_name, locale, setting_value from publication_settings where publication_id=${X.pub} and setting_name in ('prefix','title','subtitle','abstract') order by 1,2`);
                await press('Metadata'); await snap('md-open'); const md = region('primary-items'); o.chips = {};
                for (const [f, v] of [['subjects', w.Subj], ['disciplines', w.Disc], ...(isOMP ? [['supportingAgencies', w.Agency]] : [])]) o.chips[f] = await chip(f, v).catch((e) => flat(e.message, 200));
                await md.locator('input[name="type-en"]').fill(`${w.Type} report`); await md.locator('input[name="coverage-en"]').fill(`${w.Cov} region`); await snap('md-filled'); o.saveMD = await saveForm('md');
                await openAt(X, 'Contributors'); await snap('contributors'); await page.locator('.listPanel--contributor li.listPanel__item').first().getByRole('button', {name: 'Edit', exact: true}).click(); const d = page.getByRole('dialog').filter({has: page.locator('input[name="familyName-en"]')}).last(); await d.waitFor({timeout: T}); await wait(700); await snap('contributor-window');
                await d.locator('input[name="preferredPublicName-en"]').fill(w.Pref); const bio = await d.locator('textarea[id*="biography"][id$="-en"], [id*="biography-control-en"]').evaluateAll((e) => e.map((x) => x.id)); o.bioIds = bio; await typeRich(bio.find((x) => /control-en$/.test(x)) || 'contributor-biography-control-en', `Works on ${w.Bio} daily`);
                o.affiliationField = flat(await d.locator('#contributor-affiliations').innerText().catch(() => null), 300); const c = d.locator('select[name="country"]'); if (!(await c.inputValue())) await c.selectOption('CA');
                const done = page.waitForResponse((r) => r.url().includes('/contributors') && r.request().method() === 'POST', {timeout: T}).catch(() => null); await d.getByRole('button', {name: 'Save', exact: true}).click(); const cr = await done; o.saveContributor = cr && cr.status(); await wait(1000); await snap('contributor-saved');
                o.publish = await publish(X, 'x'); const [ma, mb, mc, md2, me, mu, mf, mg] = Array.from({length: 8}, () => word()); const Mk = await make('Mk', {title: `${mf} &amp; ${mg} marked`, abstract: `<p>Text ${ma} <strong>${mb}</strong> ${mc} here.</p>\n<p>Then ${md2} &amp; ${me} with <a href="https://example.org/${mu}">a link</a>.</p>`}, {by: 'b'}); const Pl = await make('Pl', {title: 'Control without marks', abstract: `<p>Text ${ma} ${mb} ${mc} here.</p>`}, {by: 'b'}); o.drain = await drain(); o.index = index(X.id); o.indexMarked = index(Mk.id); void Pl; await guest.page.goto(at(isOJS ? `/article/view/${X.id}` : isOMP ? `/catalog/book/${X.id}` : `/preprint/view/${X.id}`)); await idle(guest.page); await snap('landing', guest.page, true); const land = await guest.page.locator('main, .pkp_structure_main').first().innerText(); o.landingShows = Object.fromEntries(Object.entries(w).map(([k, v]) => [k, land.includes(v)]));
                const yes = ['X']; const no = []; const OMPno = isOMP ? no : yes;
                for (const [k, want] of [['T', yes], ['Pre', OMPno], ['Sub', OMPno], ['Abs', yes], ['Bold', yes], ['After', yes], ['FrT', yes], ['FrAbs', yes], ['Key', yes], ['FrKey', yes], ['Subj', yes], ['Disc', yes], ['Type', yes], ['Cov', yes], ['G', yes], ['F', yes], ['Pref', yes], ['Bio', yes], ['Aff', no], ['Agency', no], ['Sect', no], ['Holder', null]]) await check('box', w[k], want).then((r) => { checks.box[checks.box.length - 1].part = k; return r; });
                for (const k of ['FrT', 'FrKey', 'T', 'F', 'Sect']) await check('box, site read in French', w[k], k === 'Sect' ? no : yes, {locale: 'fr_CA'});
                for (const [q, want] of [[mb, ['Mk', 'Pl']], [`${ma} ${mb}`, ['Mk', 'Pl']], [`"${ma} ${mb}"`, ['Mk', 'Pl']], [`"${mb} ${mc}"`, ['Mk', 'Pl']], ['strong', []], ['href', []], ['https', []], ['amp', []], [mu, null], [`"${md2} ${me}"`, ['Mk']], [`${md2} & ${me}`, ['Mk']], [`${mf} & ${mg}`, ['Mk']], [`"${mf} ${mg}"`, ['Mk']]]) await check('markup', q, want); await snap('marked', guest.page);
                await check('markup', `"${w.Pre} ${w.T}"`, OMPno); await check('markup', `"${w.T} start ${w.Sub}"`, OMPno);
                if (isOMP) { await guest.page.goto(at('/search')); o.authorBox = await guest.page.locator('input[name="authors"]').count(); } else for (const k of ['F', 'G', 'Pref', 'Bio', 'Aff', 'T', 'Sub', 'Abs', 'Key', 'FrKey', 'Subj', 'Disc', 'Type', 'Cov']) await check('By Author', '', /^(F|G|Pref|Bio)$/.test(k) || (isOPS && /Key/.test(k)) ? yes : no, {authors: w[k]}).then(() => { checks['By Author'][checks['By Author'].length - 1].part = k; });
                // the contributors' names again, changed on the published item (Cross-feature: whose edits do not refresh the index)
                const F2 = word(); w.F2 = F2; await openAt(X, 'Contributors'); await page.locator('.listPanel--contributor li.listPanel__item').first().getByRole('button', {name: 'Edit', exact: true}).click(); await d.waitFor({timeout: T}); await wait(700); await d.locator('input[name="familyName-en"]').fill(F2); const d2 = page.waitForResponse((r) => r.url().includes('/contributors') && r.request().method() === 'POST', {timeout: T}).catch(() => null); await d.getByRole('button', {name: 'Save', exact: true}).click(); const r2 = await d2; o.renamed = r2 && r2.status(); await wait(900); o.renameJobs = one('select count(*) from jobs'); o.drain2 = await drain();
                await check('renamed while published', F2, no); await check('renamed while published', w.F, yes);
            },

            async author() {
                if (isOMP) { await context(); await guest.page.goto(at('/search')); await idle(guest.page); await snap('bare', guest.page); o.authorBox = await guest.page.locator('input[name="authors"]').count(); return; }
                const w = o.words = Object.fromEntries(['F1', 'F2', 'F3', 't1', 't2', 't3', 't4', 't5', 'all'].map((k) => [k, word()])); const u = (k) => ({roles: ['author'], givenName: 'Ada', familyName: w[k]});
                await context({users: {b1: u('F1'), b2: u('F2'), b3: u('F3')}, itemsPerPage: 2});
                await make('A1', {title: `${w.t1} ${w.all}`}, {by: 'b1'}); await make('A2', {title: `${w.t2} ${w.all}`}, {by: 'b1'}); await make('A3', {title: `${w.t3} ${w.all}`}, {by: 'b1'}); await make('B1', {title: `${w.t4} ${w.all}`}, {by: 'b2'}); await make('C1', {title: `${w.t5} ${w.all}`, abstract: `<p>About ${w.F1} the person.</p>`}, {by: 'b3'}); o.drain = await drain();
                // two results a page: `all` gathers page 1 and what "2", "3" list
                const every = async (q, authors, want, group, opt = {}) => { const r = await look(q, {authors, ...opt}); const pg = opt.pg || guest.page; const list = [...r.list]; const kept = []; for (let i = 2; i <= 4; i++) { const l = pg.locator('.cmp_pagination').getByRole('link', {name: String(i), exact: true}); if (!(await l.count())) break; await Promise.all([pg.waitForNavigation({timeout: T}), l.click()]); await idle(pg).catch(() => {}); const x = await readSearch(pg); screens[`${r.screen}-p${i}`] = {text: (await screen(pg)).text.main}; list.push(...x.items.map((y) => names[y.id] || `other#${y.id}`)); kept.push({page: i, query: x.query, authors: x.authors, info: x.info}); } const ok = JSON.stringify([...list].sort()) === JSON.stringify([...want].sort()); (checks[group] = checks[group] || []).push({...r, list, pages: kept, want, ok}); if (!ok) console.log(`[k2 ${RUN} ${app.name} author] DIFF ${group}: q=${q} a=${authors} want ${want} got ${list}`); return r; };
                const f1 = ['A1', 'A2', 'A3']; const set = [['', w.F1, f1], [w.F1, null, [...f1, 'C1']], ['', w.t1, []], [w.t1, w.F1, ['A1']], [w.t4, w.F1, []], [w.all, w.F1, f1], [w.all, w.F2, ['B1']]];
                for (const [q, a, want] of set) await every(q, a === null ? '' : a, want, 'visitor');
                for (const [q, a, want] of [[`${w.t1} OR ${w.t4}`, w.F1, f1], [w.t5, `${w.F1} OR ${w.F2}`, ['C1']], [`${w.t1} OR ${w.t4}`, `${w.F2} OR ${w.F3}`, ['A1', 'B1', 'C1']], [`(${w.t1} OR ${w.t4})`, w.F1, ['A1']], ['', `${w.F1} OR ${w.F2}`, [...f1, 'B1']], ['', `${w.F1} ${w.F2}`, []], ['', `Ada -${w.F1}`, ['B1', 'C1']], [w.all, `-${w.F1}`, ['B1', 'C1']], [`-${w.t1}`, w.F1, ['A2', 'A3']], ['', `NOT ${w.F1}`, []], ['', w.F1.toUpperCase(), f1], ['', w.F1.slice(0, 6), []], ['', `${w.F1.slice(0, 6)}*`, f1], ['', `"Ada ${w.F1}"`, f1], ['', `"${w.F1} Ada"`, []], ['', 'the', []], [w.t1, 'the', ['A1']]]) await every(q, a, want, 'operators');
                await look(w.all, {authors: w.F1, png: 'both'}); await guest.page.reload(); await idle(guest.page); o.reloaded = await readSearch(guest.page); await snap('reloaded', guest.page);
                for (const who of ['r', 'm']) { await as(who); for (const [q, a, want] of set) await every(q, a === null ? '' : a, want, `signed in: ${who}`, {pg: page}); }
            },

            async files() {
                await context(); const kinds = ['TXT', 'HTM', 'XML', 'CSV', 'PDF', 'PSC', 'DOC']; const w = o.words = Object.fromEntries([...kinds, 'e1', 'e2', 'e3', 'e4', 'x1', 'x2', 'x3', 'script', 'attr', 'line1', 'line2', 'ent', 'T'].map((k) => [k, word()]));
                const X = await make('X', {title: `Files ${w.T}`, ...fileSeed(kinds.map((k) => [k, HTML]))}, {published: false}); o.before = fileRows(X.id);
                const docx = outFile('k2.docx'); execFileSync('python3', ['-I', '-c', 'import sys,zipfile\nz=zipfile.ZipFile(sys.argv[1],"w",zipfile.ZIP_STORED)\nz.writestr("[Content_Types].xml",\'<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>\')\nz.writestr("word/document.xml",\'<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Text \'+sys.argv[2]+\' here</w:t></w:r></w:p></w:body></w:document>\')\nz.close()', docx, w.DOC]);
                const content = {
                    TXT: ['text.txt', 'text/plain', `Plain text with ${w.TXT} inside.\n`], HTM: ['page.html', 'text/html', `<!DOCTYPE html>\n<html>\n<head><title>File</title><script>var ${w.script} = 1;</script></head>\n<body>\n<p>A file with ${w.HTM} inside, ${w.ent}&eacute;t&eacute;.</p>\n<p data-x="${w.attr}">Next line ${w.line1}</p>\n<p>${w.line2} ends.</p>\n<table><tr><td>${w.e1}</td><td>${w.e2}</td></tr></table><p>One ${w.e3}</p><p>${w.e4} two</p>\n</body>\n</html>\n`],
                    XML: ['data.xml', 'text/xml', `<?xml version="1.0" encoding="UTF-8"?>\n<article>\n<p>XML with ${w.XML} inside.</p>\n<sec><title>Part ${w.x1}</title><p>${w.x2} then <italic>${w.x3}</italic> more.</p></sec>\n</article>\n`], CSV: ['table.csv', 'text/csv', `name,value,extra\n${w.CSV},1,a\nother,2,b\nthird,3,c\n`],
                    PDF: ['paper.pdf', 'application/pdf', `%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length 60>>stream\nBT /F1 12 Tf 20 100 Td (Words ${w.PDF} here) Tj ET\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n`],
                    PSC: ['paper.ps', 'application/postscript', `%!PS-Adobe-3.0\n/Helvetica findfont 12 scalefont setfont\n72 700 moveto (Words ${w.PSC} here) show\nshowpage\n%%EOF\n`],
                };
                await as('m'); await openAt(X, FILES); await snap('page', page, true); o.uploads = {};
                for (const k of kinds) { const f = k === 'DOC' ? {name: 'paper.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: fs.readFileSync(docx)} : {name: content[k][0], mimeType: content[k][1], buffer: Buffer.from(content[k][2])}; o.uploads[k] = await changeFile(k, f).then(() => 'done', (e) => `failed: ${flat(e.message, 250)}`); await snap(`uploaded-${k}`); if (o.uploads[k] !== 'done') await openAt(X, FILES); }
                fs.rmSync(docx, {force: true}); await openAt(X, FILES); await snap('page-after', page, true); o.stored = lines(`select ${isOMP ? "'format '||sf.assoc_id" : "(select label from publication_galleys g where g.submission_file_id=sf.submission_file_id)"}, f.mimetype, sfs.setting_value from submission_files sf join files f on f.file_id=sf.file_id left join submission_file_settings sfs on sfs.submission_file_id=sf.submission_file_id and sfs.setting_name='name' where sf.submission_id=${X.id} order by sf.submission_file_id`);
                o.publish = await publish(X, 'x'); o.drain = await drain(); o.index = index(X.id); const yes = ['X'];
                for (const [k, want] of [['T', yes], ['TXT', yes], ['HTM', yes], ['XML', yes], ['CSV', null], ['PDF', []], ['PSC', []], ['DOC', []]]) { await check('file words', w[k], want); checks['file words'].at(-1).part = k; }
                for (const [q, k] of [[w.line1, 'last word of a line'], [w.line2, 'first word of the next line'], [`"${w.line1} ${w.line2}"`, 'phrase over two paragraphs on two lines'], [w.e1, 'cell'], [w.e2, 'next cell, same line'], [w.e1 + w.e2, 'the two cells run together'], [w.e3, 'last word of a paragraph, next paragraph on the same line'], [w.e4, 'first word of that next paragraph'], [w.e3 + w.e4, 'the two run together'], [w.x1, 'XML: last word of a heading, paragraph on the same line'], [w.x2, 'XML: first word of that paragraph'], [w.x1 + w.x2, 'XML: the two run together'], [w.x3, 'XML: a word in a tag of its own, spaces round it'], [w.script, 'a word of a script'], [w.attr, 'a word of an attribute'], [`${w.ent}été`, 'entities']]) { await check('html edges', q, null); checks['html edges'].at(-1).part = k; }
                await check('two sources', `${w.T} ${w.TXT}`, yes); await check('two sources', `${w.TXT} ${w.HTM}`, yes); await check('two sources', `"${w.T} ${w.TXT}"`, []);
                // a word the item does not hold, after a bracket closed inside a word
                const none = word(); await check('bracket in a word', `${w.T} ${none}`, []); await check('bracket in a word', `${w.T}(s) ${none}`, null); await check('bracket in a word', `${w.T} (s) ${none}`, []);
                // without the old revisions' text: the seeded file's own word
                await check('replaced file', 'scenario', []);
            },

            async order() {
                await context(); const w = o.words = Object.fromEntries(['w', 'v', 'tie', 'loc', 'g'].map((k) => [k, word()])); const x = (s, k) => Array(k).fill(s).join(' and ');
                await make('five', {title: `Alpha ${w.w}`, abstract: `<p>${x(w.w, 4)}</p>`}); const O1 = await make('one', {title: `Beta ${w.w}`, abstract: '<p>Nothing.</p>', ...fileSeed([['HTM', HTML]])}); await make('three', {title: `Gamma ${w.w}`, abstract: `<p>${x(w.w, 2)}</p>`}); await make('two', {title: `Delta ${w.w}`, abstract: `<p>${w.w}</p>`});
                await make('v3', {title: `Eta ${w.v}`, abstract: `<p>${x(w.v, 2)} ${w.g}</p>`}); await make('g3', {title: `Theta ${w.v}`, abstract: `<p>${x(w.g, 5)}</p>`});
                for (const k of ['t1', 't2', 't3', 't4']) await make(k, {title: `Tie ${w.tie} ${k}x`}); await make('locOne', {title: `Iota ${w.loc}`}); await make('locTwo', {title: {en: `Kappa ${w.loc}`, fr_CA: `Kappa ${w.loc}`}}); await make('locOneB', {title: `Lambda ${w.loc}`}); o.drain = await drain();
                const ord = async (k, q, want, opt) => { const r = await look(q, opt); const ok = want ? JSON.stringify(r.list) === JSON.stringify(want) : undefined; (checks[k] = checks[k] || []).push({...r, want, ok}); if (ok === false) console.log(`[k2 ${RUN} ${app.name} order] DIFF ${k}: want ${want} got ${r.list}`); return r.list; };
                await ord('occurrences', w.w, ['five', 'three', 'two', 'one'], {png: 'before'}); await ord('two words summed', `${w.v} ${w.g}`, ['g3', 'v3']); await ord('two words, one alone', w.v, ['v3', 'g3']); await ord('two languages count twice', w.loc); for (let i = 0; i < 4; i++) await ord('ties', w.tie);
                o.controls = await guest.page.locator('.page_search form').last().locator('input:visible, select:visible, button:visible').evaluateAll((e) => e.map((y) => `${y.tagName} ${y.name || y.innerText}`)); o.sortWords = /sort|order by/i.test(await guest.page.locator('.page_search').innerText());
                await as('m'); await openAt(O1, FILES); await changeFile('HTM', {name: 'more.html', mimeType: 'text/html', buffer: Buffer.from(`<!DOCTYPE html>\n<html><head><title>File</title></head><body>\n${Array(8).fill(`<p>Again ${w.w} there.</p>`).join('\n')}\n</body></html>\n`)}); await snap('changed'); await ord('before the queue ran', w.w, ['five', 'three', 'two', 'one']); o.drain2 = await drain(); await ord('galley text counted', w.w, ['one', 'five', 'three', 'two'], {png: 'after'});
                // one of the ties saved again, nothing else changed
                const T1 = {id: Number(Object.keys(names).find((k) => names[k] === 't1'))}; await openAt(T1, TA); await sleep(1500); o.resave = await saveForm('tie'); o.drain3 = await drain(); for (let i = 0; i < 2; i++) await ord('ties after one was saved again', w.tie);
                await as('r'); await ord('reader', w.w, ['one', 'five', 'three', 'two'], {pg: page}); await ord('reader, ties', w.tie, undefined, {pg: page});
            },

            async config() {
                await context(); const four = word(1).slice(0, 2) + word(1).slice(0, 2); const w = o.words = {four, two: 'z' + 'qxjk'[Math.floor(Math.random() * 4)], ...Object.fromEntries(['a', 'z', 'y'].map((k) => [k, word()]))};
                const M = await make('M', {title: `Small ${four} ${w.two} ${w.a}`, ...fileSeed([['HTM', HTML], ['TXT', TXT], ['PDF', PDF]])});
                await make('z3', {title: `Alpha ${w.z}`, abstract: `<p>${w.z} and ${w.z}</p>`}); await make('z2', {title: `Beta ${w.z}`, abstract: `<p>${w.z}</p>`}); await make('z1', {title: `Gamma ${w.z} ${w.y}`}); o.drain = await drain(); o.mimes = fileRows(M.id); o.fixtureTxt = flat(index(M.id).filter((x) => x.startsWith('128')).join(), 300);
                const file = app.configFile; const orig = fs.readFileSync(file, 'utf8'); const set = (pairs) => { let t = orig; for (const [k, v] of pairs) { const re = new RegExp(`^${esc(k)}\\s*=.*$`, 'm'); t = re.test(t) ? t.replace(re, () => `${k} = ${v}`) : t.replace(/^\[search\]\s*$/m, (m) => `${m}\n${k} = ${v}`); } fs.writeFileSync(file, t); return (t.match(/^(min_word_length|results_per_keyword|index\[).*$/gm) || []); };
                // a press's tool refuses a path ("does not allow per-press re-indexing")
                const rebuild = async () => { const r = cli(app, 'tools/rebuildSearchIndex.php', isOMP ? [] : [ctx]); return {code: r.code, err: flat(r.stderr, 300), out: flat(r.stdout, 400), drain: await drain()}; };
                const Q = async (group, list) => { for (const [q, want] of list) await check(group, q, want); }; const m = ['M']; const txtWord = 'image'; // a word of the text fixture alone
                o.step = {}; o.step.start = set([]); await Q('0 as shipped', [[four, m], [w.two, []], [w.a, m], [w.z, ['z3', 'z2', 'z1']], ['scenario', m], ['endobj', []]]);
                o.step.five = set([['min_word_length', '5']]); await Q('1 min 5, not indexed again', [[four, []], [w.a, m], [`${four} ${w.a}`, m]]); o.step.fiveRebuild = await rebuild(); await Q('2 min 5, indexed again', [[four, []], [w.a, m]]); o.indexFive = index(M.id)[1];
                set([]); await Q('3 back to 3, not indexed again', [[four, []], [w.a, m]]); o.step.backRebuild = await rebuild(); await Q('4 back to 3, indexed again', [[four, m]]);
                o.step.two = set([['min_word_length', '2']]); await Q('5 min 2, not indexed again', [[w.two, []], [four, m]]); o.step.twoRebuild = await rebuild(); await Q('6 min 2, indexed again', [[w.two, m], [four, m]]);
                o.step.limit = set([['results_per_keyword', '2']]); await Q('7 two results a word', [[w.z, ['z3', 'z2']], [`${w.z} ${w.y}`, null], [w.y, ['z1']], [`${w.z} OR ${w.y}`, null], [`"${w.z} ${w.y}"`, ['z1']]]); await look(w.z, {png: 'limit-two'});
                o.step.off = set([['index[text/html]', '""']]); await Q('8 html off, not indexed again', [['scenario', m]]); o.step.offRebuild = await rebuild(); o.indexOff = index(M.id); await Q('9 html off, indexed again', [['scenario', []], [txtWord, m], [w.a, m]]);
                o.step.pdf = set([['index[application/pdf]', '"/bin/cat %s"']]); await Q('10 pdf converter, not indexed again', [['endobj', []]]); o.step.pdfRebuild = await rebuild(); await Q('11 pdf converter, indexed again', [['endobj', m], ['scenario', m]]);
                o.step.broken = set([['index[application/pdf]', '"/no/such/program %s"']]); o.step.brokenRebuild = await rebuild(); o.indexBroken = index(M.id); await Q('12 pdf converter that does not exist, indexed again', [['endobj', null], ['scenario', null], [w.a, null]]); o.failed = lines('select left(exception, 500) from failed_jobs order by id desc limit 1').map((x) => flat(x, 500));
                fs.writeFileSync(file, orig);
            },

            async sysinfo() {
                await context(); await as('admin'); await page.goto(app.url('/index.php/index/en/admin/systemInfo')); await wait(); await snap('system-info', page, true); o.rows = (await page.locator('main').innerText()).split('\n').map((x) => flat(x)).filter((x) => /min_word|results_per|index\[|^search$/i.test(x)); o.editable = await page.locator('main input:visible, main select:visible, main textarea:visible').count();
                await page.goto(app.url('/index.php/index/en/admin/settings')); await wait(1000); await snap('site-settings'); o.siteTabs = (await page.getByRole('tab').allInnerTexts()).map((y) => flat(y));
                await as('m'); await page.goto(at('/management/settings/distribution')); await wait(1000); await snap('distribution'); o.distribution = (await page.getByRole('tab').allInnerTexts()).map((y) => flat(y));
            },
        };
        const t0 = Date.now();
        try { await body[part](); o.done = true; } catch (e) { o.died = flat(e.stack, 900); await snap('died', page, true); await shot(guest.page, `k2-${part}-died-guest`).catch(() => {}); console.log(`[k2 ${RUN} ${app.name} ${part}] DIED ${flat(e.message, 400)}`); }
        o.seconds = Math.round((Date.now() - t0) / 1000); const all = Object.values(checks).flat(); o.tally = {queries: all.length, ok: all.filter((c) => c.ok === true).length, differ: all.filter((c) => c.ok === false).length, open: all.filter((c) => c.ok === undefined).length};
        console.log(`[k2 ${RUN} ${app.name} ${part}] ${o.done ? 'done' : 'died'} ${o.seconds}s ${JSON.stringify(o.tally)} bad ${bad.length}`); save(); await guest.close(); await close();
    }

    for (const part of ALL.filter((p) => PARTS.includes(p))) { const srv = await own(part); try { await drive(srv.app, part); } finally { await srv.close(); } }
});
