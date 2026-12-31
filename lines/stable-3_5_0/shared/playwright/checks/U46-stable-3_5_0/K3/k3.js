// U46 "Galleys" on stable-3_5_0, claim check chunk K3: the "Galleys" page and its list, ordering, deleting, the stages, the
// journal's Production notice, no email and no notice.
// Spec: lines/stable-3_5_0/docs/specs/U46-galleys.md, Purpose, Fields "The "Galleys" page" and "The delete dialog", Rules 1,
// 8, 9 and 12, Side effects "The journal's Production notice" and "No email, no notice of its own", Cross-feature
// interactions; register A5, A7; notes td1, td6, td13.
//
// The entry script. Helpers: ../K2/lib.js (which builds on ../../U36-stable-3_5_0/K2/lib.js) and pageRead() of ../K1/lib.js.
// Every part seeds a scratch context of its own, so parts run alone, in any order and side by side; no state file.
//   page      the page by account: heading, buttons, rows, row menus; empty and filled                     (ojs, ops)
//   name      the "Name" and "Language" columns by kind of galley; the label pressed; "Change File"         (ojs, ops)
//   versions  the side menu, "All Versions", the list and the heading by version, two accounts               (ojs, ops)
//   order     galleys added on screen, ordering mode, each way out of it, "Save Order", what a new one and an
//             edited one do before and after it                                                            (ojs, ops)
//   reader    the reader's page beside the list, before and after an edit, an add and "Save Order"          (ojs, ops)
//   loose     where a new and an edited galley land while no order was saved: five submissions, three galleys each (ojs, ops)
//   switch    another version chosen while ordering; "Add galley" while ordering                            (ojs, ops)
//   delete    the delete dialog, each way out, what is gone after "OK"; a galley deleted in a second window  (ojs, ops)
//   stages    the page and every action at each stage                                                       (ojs, ops)
//   notice    the Production entry's box before and after galleys are added and deleted                     (ojs, ops)
//   quiet     emails and page notices while galleys are added, edited, ordered and deleted                  (ojs, ops)
//   arrows    the arrows' names beside the Contributors list's; the keyboard                                (ojs, ops)
//   wizard    the Author's first galley in the submission wizard, then the page                             (ops)
//   issue     an issue's own galleys                                                                         (ojs)
//   search    the text of a superseded version's galley (runs the fleet's queued jobs)                      (ojs, ops)
//   press     the side menu of a monograph, by account                                                       (omp)
// Run (twice, s1 then s2; PART=a,b for some of them; default all the app has):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U46-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=page,name \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U46-stable-3_5_0/K3/k3.js
// The script takes the slot's shared app lock itself and gives it up between screens: do NOT wrap it in bin/app-lock.sh.
// Outputs: .reports/U46-stable-3_5_0/ccK3/<part>-facts-<run>-<app>.json, the snapshots <part>-<screen>-<run>-<app>.json and
// .png. No assertions: the script records, the reader judges; a stretch that stopped leaves a FAILED fact, exit code 0.
const path = require('path');
const {spawn} = require('child_process');
const {forEachApp, tag, sql, drainJobs, axExposure} = require('../../../probe');
const L = require('../K2/lib');
const {pageRead} = require('../K1/lib');
const {fact, sect, part, sleep, idle, flat, named, words, frame, openGalleys, rows, rowOf, menu, linkOf, serves, look, topWin, add, edit, type, remote, box, act, press, save, wizard, wizCancel, wizClose, uploadAll, reload, wiz, closeActor} = L;

const ROOT = path.join(__dirname, '../../../../../../..');
const ALL = ['page', 'name', 'versions', 'order', 'reader', 'loose', 'switch', 'delete', 'stages', 'notice', 'quiet', 'arrows', 'wizard', 'issue', 'search', 'press'];
const WANTED = process.env.PART ? process.env.PART.split(',') : ALL;
const ONLY = {wizard: ['ops'], issue: ['ojs'], press: ['omp']};

// ---- the slot's shared app lock, given up between screens (as in shared/playwright/checks/U10/I1230/i1230.js)
const HOLD = 150; let holder = null; let heldSince = 0; let appName = null;
const take = () => new Promise((ok, no) => { if (holder) return ok(); const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']}); h.on('error', no); h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); ok(); } }); });
const give = () => new Promise((ok) => { if (!holder) return ok(); const h = holder; holder = null; h.on('exit', () => ok()); h.stdin.end(); });
const snap = async (page, name) => { const s = await L.snap(page, name); if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } return s; };

/** ../K2/lib.js's person(), whose list of requests is given the one "Save Order" sends as well. */
async function person(app, j, k) {
    const a = await L.person(app, j, k);
    a.page.on('response', async (r) => { if (!/save-sequence/.test(r.url())) return; const e = {at: Date.now(), op: 'save-sequence', http: r.status(), method: r.request().method(), said: decodeURIComponent((r.request().postData() || '').replace(/csrfToken=[^&]*&?/, '')).slice(0, 80)}; a.sent.push(e); try { e.status = (await r.json()).status; } catch (x) { e.said += ' (answer not JSON)'; } });
    return a;
}

forEachApp(async (app) => {
    appName = app.name; const isOJS = app.name === 'ojs'; const isOPS = app.name === 'ops'; const isOMP = app.name === 'omp';
    const W = words(app); const parts = {}; const f = (n, from) => named(app, n, from); const base = isOPS ? 'preprint' : 'article';
    const G = (label, kind) => ({label, ...(kind === 'far' ? {urlRemote: `https://example.org/${label.toLowerCase()}`} : {file: `${base}.${kind}`})});

    // ---- people, seeds
    const PEOPLE = {
        mgr: ['Mira', 'Manager', 'manager'], ed: ['Bert', 'Editor', 'editor'], pe: ['Pam', 'Production', 'productionEditor'], se: ['Sid', 'Section', 'sectionEditor'], ge: ['Gus', 'Guest', 'guestEditor'],
        le: ['Leo', 'Layout', 'layoutEditor'], au: ['Ava', 'Author', 'author'],
    };
    const HAS = {ojs: Object.keys(PEOPLE), omp: ['mgr', 'ed', 'pe', 'se', 'le', 'au'], ops: ['mgr', 'se', 'au']}[app.name];
    async function journal(prefix, extra = {}) {
        const J = tag(`u46vk3${prefix}`); const u = {}; const role = {}; const {context, ...rest} = extra;
        const users = HAS.map((k) => { const [g, n, r] = PEOPLE[k]; u[k] = `${J}${k}`; role[k] = r; return {username: u[k], givenName: g, familyName: n, roles: [r]}; });
        if (isOJS && !rest.issues) rest.issues = [{volume: 1, number: 1, year: 2026, published: true}];
        if (!isOMP && !rest.sections) rest.sections = [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}];
        const c = await app.api.createContext({tag: J, context: {name: `U46 K3 ${J}`, acronym: 'U46K3', contactName: 'Carla Contact', contactEmail: `${J}contact@mail.test`, ...(context || {})}, users, ...rest});
        fact(`context ${prefix}`, {path: J, id: c.contextId}); return {J, id: c.contextId, u, role};
    }
    async function sub(j, key, spec = {}) {
        const {team = [], ...rest} = spec; const production = isOJS ? {decisions: ['skipExternalReview', 'sendToProduction']} : {};
        const r = await app.api.createSubmission({tag: `${j.J}${key}`.slice(0, 32), context: j.J, submitter: j.u.au, title: `Paper ${key} ${j.J}`, ...production, participants: team.map((t) => { const [k, can] = [].concat(t); return {username: j.u[k], role: j.role[k], ...(can === undefined ? {} : {canChangeMetadata: can})}; }), ...rest});
        return {key, id: r.submissionId, publicationId: r.publicationId, galleys: r.galleys};
    }
    const seq = (s) => sql(app, `select p.version, g.label, g.seq from publication_galleys g join publications p on p.publication_id=g.publication_id where p.submission_id=${Number(s.id)} order by p.version, g.seq, g.galley_id`).split('\n').filter(Boolean);

    // ---- the page as data
    async function view(a, label) {
        if (label) await snap(a.page, label); const v = await pageRead(a.page);
        const m = await a.page.evaluate(() => { const t = (e) => ((e && (e.innerText || e.textContent)) || '').replace(/\s+/g, ' ').trim(); const p = document.querySelector('[data-cy="workflow-primary-items"]'); const g = document.querySelector('[data-cy="galley-manager"]'); const tb = g && (g.matches('table') ? g : g.querySelector('table')); const lab = tb && (tb.getAttribute('aria-label') || (tb.getAttribute('aria-labelledby') || '').split(' ').map((i) => t(document.getElementById(i))).join(' ') || t(tb.querySelector('caption')));
            return {tables: p ? p.querySelectorAll('table').length : null, tableName: lab, tableHeading: g ? [...g.querySelectorAll('h1,h2,h3,h4')].map(t) : null, body: tb ? [...tb.querySelectorAll('tbody tr')].map(t) : null, hidden: tb ? [...tb.querySelectorAll('thead th .sr-only')].map(t) : null}; }).catch(() => ({}));
        return {heading: v.heading, left: v.left, above: v.above, below: v.below, columns: v.columns, ...m, rows: (v.rows || []).map((r) => `${r.name} | ${r.lang} | ${r.link ? 'link' : 'plain'} | ${r.icon ? 'icon' : 'no icon'} | [${r.buttons.join(', ')}]`), side: v.menu, over: v.over};
    }
    const names = async (a) => (await rows(a) || []).map((x) => x.split(' | ')[0].replace(/ (icon:\S+|LINK|menu).*$/, ''));
    const menus = async (a) => { const o = {}; for (const n of await names(a)) { if (/^No Items$/i.test(n)) continue; o[n] = (await rowOf(a, n).locator('button').count()) ? await menu(a, n) : 'no button'; } return o; };
    const ordering = {
        start: async (a) => { await L.gm(a).getByRole('button', {name: 'Order', exact: true}).click(); await sleep(450); },
        save: (a) => act(a, () => L.gm(a).getByRole('button', {name: 'Save Order', exact: true}).click(), {wait: 2200}),
        arrow: (a, n, i) => L.gm(a).locator('tbody tr').nth(n).locator('button').nth(i),
        up: async (a, n) => { await ordering.arrow(a, n, 0).click(); await sleep(300); return names(a); },
        down: async (a, n) => { await ordering.arrow(a, n, 1).click(); await sleep(300); return names(a); },
        on: (a) => L.gm(a).getByRole('button', {name: 'Save Order', exact: true}).isVisible().catch(() => false),
    };
    const seen = async (a) => ({list: await names(a), ordering: await ordering.on(a)});
    const back = async (a) => ({list: (await reload(a)).rows && await names(a), ordering: await ordering.on(a)});
    const side = async (a, label) => { const l = a.page.locator('[role=dialog] nav a').filter({hasText: new RegExp(`^\\s*${label.replace(/[&]/g, '\\$&')}\\s*$`)}).last(); await l.click(); await sleep(900); await idle(a.page); await sleep(500); };
    const versionsOf = async (a) => { const b = a.page.locator('[data-cy="workflow-controls-left"]').getByRole('button', {name: 'All Versions', exact: true}); if (!(await b.count())) return 'no "All Versions"'; await b.click(); await sleep(400); const r = (await a.page.locator('[role="menuitem"]:visible').allInnerTexts()).map((x) => flat(x, 80)); await b.click().catch(() => {}); await sleep(300); return r; };
    const choose = async (a, n) => { await a.page.locator('[data-cy="workflow-controls-left"]').getByRole('button', {name: 'All Versions', exact: true}).click(); await sleep(400); await a.page.locator('[role="menuitem"]:visible').filter({hasText: new RegExp(`^\\s*Version ${n}:`)}).click(); await sleep(900); await idle(a.page); await sleep(500); };
    const short = (r) => ({asked: r.asked, notices: r.notices, sent: r.sent, ...(r.errs && r.errs.length ? {errs: r.errs} : {}), ...(r.window ? {window: true} : {}), ...(r.wizard ? {wizard: true} : {}), list: (r.rows || []).map((x) => x.split(' | ')[0].replace(/ (icon:\S+|LINK|menu).*$/, '')), ...(r.failed ? {failed: r.failed} : {})});
    /** "Add galley" › a remote galley, or one with a file, "Save" (and the wizard to "Complete"). */
    async function addFar(a, label) { await add(a); await type(a, 'label', label); await remote(a, true); await type(a, 'urlRemote', `https://example.org/${label.toLowerCase()}`); return short(await save(a)); }
    async function addFile(a, label, file) { await add(a); await type(a, 'label', label); const s = await save(a); await wizard(a); const u = await uploadAll(a, file || f(`${label}.pdf`), W.main); return {save: short(s), complete: short(u)}; }
    async function rename(a, from, to) { await edit(a, from); await type(a, 'label', to); return short(await save(a)); }
    async function changeFile(a, label, file) { await menu(a, label, 'Change File'); await wizard(a); return short(await uploadAll(a, file, null)); }
    const dlg = (a) => a.page.getByRole('dialog').filter({hasText: 'Are you sure you wish to delete this item?'}).last();
    const readDlg = (a) => dlg(a).evaluate((d) => { const t = (e) => (e.innerText || '').replace(/\s+/g, ' ').trim(); return {title: [...d.querySelectorAll('h1,h2,h3')].map(t), text: t(d), buttons: [...d.querySelectorAll('button,a')].filter((b) => b.getClientRects().length).map((b) => t(b) || b.getAttribute('aria-label') || '(no name)'), focus: document.activeElement ? `${document.activeElement.tagName} ${(document.activeElement.innerText || '').trim().slice(0, 30)}` : null}; });
    async function del(a, label, {button = 'OK', name} = {}) { await menu(a, label, 'Delete'); await dlg(a).waitFor({timeout: 15000}); await sleep(300); const d = await readDlg(a); if (name) await snap(a.page, name); const r = await act(a, () => dlg(a).getByRole('button', {name: button, exact: true}).click(), {wait: 2200}); return {dialog: d, ...short(r), stillOpen: await dlg(a).isVisible().catch(() => false)}; }
    const landing = async (g, j, id) => { await g.page.goto('about:blank'); await g.page.goto(app.url(`/index.php/${j.J}/${isOPS ? 'preprint' : 'article'}/view/${id}`)); await idle(g.page); return g.page.locator('a.obj_galley_link, a.obj_galley_link_supplementary').evaluateAll((e) => e.map((x) => x.innerText.replace(/\s+/g, ' ').trim())); };

    // =======================================================================================
    parts.page = async () => {
        const j = await journal('a'); const team = isOJS ? ['pe', 'se', 'ge', 'le'] : [['se', true]]; const e = await sub(j, 'a0', {team}); const s = await sub(j, 'a1', {team, galleys: [G('PDF', 'pdf'), G('HTML', 'html'), G('Far', 'far')]});
        for (const k of [...HAS, 'admin']) await sect(k, async () => {
            const a = await person(app, j, k); const author = k === 'au'; const o = {}; await openGalleys(a, e.id, {author}); o.empty = await view(a, `empty-${k}`); await openGalleys(a, s.id, {author}); o.filled = await view(a, `filled-${k}`); o.menus = await menus(a);
            if (o.filled.above && o.filled.above.length) { await ordering.start(a); o.ordering = await view(a, `ordering-${k}`); await reload(a); } fact(k, o); await closeActor(a);
        });
    };

    // =======================================================================================
    parts.name = async () => {
        const FR = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']};
        const j = await journal('b', {context: FR}); const s = await sub(j, 'b1', {galleys: [G('PDF', 'pdf'), G('HTML', 'html'), G('Far', 'far'), {...G('French', 'pdf'), locale: 'fr_CA'}]}); const a = await person(app, j, 'mgr'); await openGalleys(a, s.id);
        await sect('kinds', async () => {
            await add(a); await type(a, 'label', 'Bare'); await save(a); await wizard(a); await wizClose(a); await openGalleys(a, s.id);
            for (const [n, file] of [['Image', f('plate.png')], ['Text', f('data.txt', 'not-an-image.txt')], ['Word', f('text.docx', `${base}.docx`)], ['XML', f('page.xml', '../../../../ojs/playwright/fixtures/files/article.xml')]]) { fact(`add ${n}`, (await addFile(a, n, file)).complete.list); await openGalleys(a, s.id); }
            await edit(a, 'French'); await remote(a, true); await type(a, 'urlRemote', 'https://example.org/kept'); await save(a); await reload(a);
            fact('every kind', {view: await view(a, 'kinds'), icons: await rows(a), menus: await menus(a), icon: await a.page.evaluate(() => (window.pkp || {}).documentTypeIcons || null)});
        });
        await sect('the label pressed', async () => {
            const o = {}; for (const n of ['PDF', 'HTML', 'Text']) { const p0 = a.page.context().pages().length; const d = a.page.context().waitForEvent('page', {timeout: 8000}).then(async (p) => { const x = await p.waitForEvent('download', {timeout: 8000}).catch(() => null); return x ? `download "${x.suggestedFilename()}" in a new tab` : `a tab at ${p.url()}`; }).catch(() => 'no new tab'); const here = a.page.waitForEvent('download', {timeout: 9000}).then((x) => `download "${x.suggestedFilename()}"`).catch(() => null); await rowOf(a, n).locator('a[href]').first().click(); o[n] = {tab: await d, here: await here, tabs: a.page.context().pages().length - p0, serves: await serves(a, await linkOf(a, n))}; for (const p of a.page.context().pages()) if (p !== a.page) await p.close().catch(() => {}); }
            fact('pressed', o);
        });
        await sect('"Change File" on "PDF"', async () => {
            const o = {before: (await rows(a)).filter((x) => /^PDF/.test(x))}; o.done = await changeFile(a, 'PDF', f('second.pdf', 'replacement.pdf')); o.after = (await rows(a)).filter((x) => /^PDF/.test(x)); await reload(a); o.reloaded = (await rows(a)).filter((x) => /^PDF/.test(x)); o.serves = await serves(a, await linkOf(a, 'PDF')); const c = rowOf(a, 'PDF').locator('td').first(); o.cell = await c.innerHTML().then((h) => flat(h.replace(/<svg[\s\S]*?<\/svg>/g, '<svg/>').replace(/class="[^"]*"/g, ''), 400)); await snap(a.page, 'changed-file'); fact('changed', o);
            await changeFile(a, 'PDF', f('text2.html')); await reload(a); fact('a PDF galley given an HTML file', {rows: (await rows(a)).filter((x) => /^(PDF|HTML)/.test(x))});
        });
        await sect('languages', async () => {
            const o = {}; await edit(a, 'Text'); await box(a, 'locale').selectOption('fr_CA'); await save(a); await reload(a); o['English screens'] = (await rows(a)).map((x) => x.split(' | ').slice(0, 2).join(' | ')); await openGalleys(a, s.id, {lang: 'fr_CA'}); o['French screens'] = await view(a, 'french-screens'); fact('languages', o);
            // the galley's language taken off the journal's submission languages on Settings › Website › Setup › "Languages"
            const x = {}; const page = a.page; await page.goto('about:blank'); await page.goto(app.url(`/index.php/${j.J}/en/management/settings/website#setup/languages`)); await idle(page); const g = page.locator('#submissionLanguageGridContainer'); await g.locator('tr.gridRow').first().waitFor({timeout: 30000}); await idle(page);
            const boxes = () => g.locator('tr.gridRow input').evaluateAll((e) => e.map((b) => `${b.type} ${b.id.replace(/^.*?row-/, '')}=${b.checked}`)); x.before = await boxes(); await snap(page, 'languages-before');
            for (const re of [/fr_CA.*submissionLocale/i, /fr_CA.*(MetadataLocale)/i]) { const ids = await g.locator('tr.gridRow input[type=checkbox]').evaluateAll((e) => e.map((b) => b.id)); const id = ids.find((i) => re.test(i)); if (!id) { (x.notFound = x.notFound || []).push(String(re)); continue; } const b = page.locator(`[id="${id}"]`); if (await b.isChecked()) { await b.click(); await sleep(1500); await idle(page); } } x.after = await boxes(); await snap(page, 'languages-after');
            await openGalleys(a, s.id, {lang: 'en'}); x.list = await view(a, 'language-gone'); fact('its language no longer a submission language', x);
        });
    };

    // =======================================================================================
    parts.versions = async () => {
        const j = await journal('c', {enablePublisherId: ['galley']}); const team = isOJS ? ['se'] : [['se', true]]; const one = await sub(j, 'c0', {galleys: [G('Only', 'pdf')], team}); const s = await sub(j, 'c1', {galleys: [G('First A', 'pdf'), G('First B', 'html')], published: true, team}); const a = await person(app, j, 'mgr'); const o = {};
        await openGalleys(a, one.id); o['one version'] = {...(await view(a, 'one-version')), all: await versionsOf(a)};
        await openGalleys(a, s.id); await edit(a, 'First A'); await act(a, () => press.tab(a, 'Identifiers')); const id = topWin(a).locator('input[name="publisherId"]').first(); await id.click(); await a.page.keyboard.type(`k3-${j.J}`); await a.page.keyboard.press('Tab'); o['its identifier saved'] = short(await act(a, () => topWin(a).getByRole('button', {name: 'Save', exact: true}).last().click(), {wait: 2200}));
        await openGalleys(a, s.id); o['published, one version'] = {...(await view(a, 'published-one')), all: await versionsOf(a)}; const w = frame(a); await w.createNewVersion(); await sleep(2500); await idle(a.page); o['after "Yes"'] = (({heading, left, rows: r}) => ({heading, left, r}))(await view(a, 'made'));
        await openGalleys(a, s.id); o['version 2, as copied'] = {...(await view(a, 'v2-copied')), all: await versionsOf(a)}; await edit(a, 'First A'); await act(a, () => press.tab(a, 'Identifiers')); o['the copy\'s identifier'] = {box: await id.inputValue().catch(() => null), typedOnV1: `k3-${j.J}`}; await snap(a.page, 'v2-identifiers'); await act(a, () => press.close(a));
        await openGalleys(a, s.id); await rename(a, 'First A', 'Second A'); await rename(a, 'First B', 'Second B'); await addFar(a, 'Second C');
        for (const k of ['mgr', 'se', 'au']) await sect(`read as ${k}`, async () => {
            const b = k === 'mgr' ? a : await person(app, j, k); const x = {}; await b.page.goto('about:blank'); await b.page.goto(app.url(`/index.php/${j.J}/dashboard/${k === 'au' ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${s.id}`)); await b.page.locator('[role=dialog] nav a').first().waitFor({timeout: 30000}); await idle(b.page); await sleep(800); x.opened = (({heading, left, side: m}) => ({heading, left, side: m}))(await view(b, `opened-${k}`));
            if (await b.page.locator('[role=dialog] nav a').filter({hasText: /^\s*Galleys\s*$/}).filter({visible: true}).count() === 0) { await b.page.locator('[role=dialog] nav a').filter({hasText: isOPS ? /^\s*Preprint\s*$/ : /^\s*Publication\s*$/}).first().click(); await sleep(500); }
            await side(b, 'Galleys'); x.galleys = await view(b, `galleys-${k}`); x.all = await versionsOf(b); await choose(b, 1); x['Version 1 chosen'] = await view(b, `v1-${k}`); x.menus = await menus(b); await side(b, 'Metadata'); x['"Metadata" then'] = (({heading, left}) => ({heading, left}))(await view(b)); await side(b, 'Galleys'); x['and back'] = (({heading, left, rows: r}) => ({heading, left, r}))(await view(b)); await reload(b); x.reloaded = (({heading, left, rows: r}) => ({heading, left, r}))(await view(b, `reloaded-${k}`)); await choose(b, 1); await choose(b, 2); x['Version 2 again'] = (({heading, left, rows: r}) => ({heading, left, r}))(await view(b)); fact(`read as ${k}`, x);
        });
        fact('versions', o);
    };

    // =======================================================================================
    parts.order = async () => {
        const j = await journal('d'); const s = await sub(j, 'd1'); const a = await person(app, j, 'mgr'); await openGalleys(a, s.id);
        await sect('three added on screen', async () => { const o = {}; o.Alpha = {...(await addFile(a, 'Alpha')).complete}; o['one galley'] = await view(a, 'one-galley'); await ordering.start(a); o['one galley, ordering'] = {up: await ordering.up(a, 0), down: await ordering.down(a, 0), view: await view(a, 'one-ordering')}; await reload(a); o.Beta = await addFar(a, 'Beta'); o['Beta, reloaded'] = await back(a); o.Gamma = {...(await addFile(a, 'Gamma')).complete}; o['Gamma, reloaded'] = await back(a); fact('added', o); });
        await sect('ordering mode', async () => {
            const o = {before: await view(a, 'before')}; await ordering.start(a); o.on = await view(a, 'ordering'); o['first, up'] = await ordering.up(a, 0); o['last, down'] = await ordering.down(a, 2); o['first, down'] = await ordering.down(a, 0); o['last, up'] = await ordering.up(a, 2); o['first, down again'] = await ordering.down(a, 0); await snap(a.page, 'moved'); o.sent = a.sent.slice(-3); fact('ordering', o);
        });
        const ways = {
            '"Metadata" and back': async () => { await side(a, 'Metadata'); await snap(a.page, 'at-metadata'); await side(a, 'Galleys'); },
            '"Production" and back': async () => { await side(a, 'Production').catch(() => {}); await sleep(500); if (!(await a.page.locator('[role=dialog] nav a').filter({hasText: /^\s*Galleys\s*$/}).filter({visible: true}).count())) await a.page.locator('[role=dialog] nav a').filter({hasText: isOPS ? /^\s*Preprint\s*$/ : /^\s*Publication\s*$/}).first().click(); await sleep(400); await side(a, 'Galleys'); },
            '"Galleys" pressed again': async () => { await side(a, 'Galleys'); },
            reload: async () => { await reload(a); },
            'the panel closed and opened': async () => { await a.page.locator('[role=dialog]').first().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1200); await idle(a.page); await openGalleys(a, s.id); },
            '"Activity Log" opened and closed': async () => { const w = frame(a); await w.openActivityLog(); await sleep(600); await w.closeActivityLog(); await sleep(700); },
        };
        for (const [n, go] of Object.entries(ways)) await sect(`left by ${n}`, async () => { await openGalleys(a, s.id); const was = await names(a); await ordering.start(a); const shown = await ordering.down(a, 0); const r = await act(a, go, {wait: 700}); fact(`left by ${n}`, {was, shown, asked: r.asked, notices: r.notices, sent: r.sent, failed: r.failed, over: (await view(a)).over, then: await seen(a), reloaded: await back(a)}); });
        await sect('Back and Forward', async () => {
            const page = a.page; await page.goto(app.url(`/index.php/${j.J}/dashboard/editorial?currentViewId=active`)); await idle(page); await page.getByRole('row').filter({hasText: 'Paper d1'}).getByRole('button', {name: /^View/}).first().click(); await page.locator('[role=dialog] nav a').first().waitFor({timeout: 30000}); await idle(page); await sleep(800);
            if (!(await page.locator('[role=dialog] nav a').filter({hasText: /^\s*Galleys\s*$/}).filter({visible: true}).count())) await page.locator('[role=dialog] nav a').filter({hasText: isOPS ? /^\s*Preprint\s*$/ : /^\s*Publication\s*$/}).first().click(); await side(a, 'Metadata'); await side(a, 'Galleys'); const o = {url: page.url().replace(app.baseURL, '')}; await ordering.start(a); o.shown = await ordering.down(a, 0);
            o.back = await act(a, async () => { await page.goBack({waitUntil: 'commit', timeout: 15000}); await sleep(1800); await idle(page); }).then((r) => ({asked: r.asked, notices: r.notices, failed: r.failed})); await snap(page, 'after-back'); o['after Back'] = {url: page.url().replace(app.baseURL, ''), heading: (await view(a)).heading, ...(await seen(a).catch(() => ({})))}; await act(a, async () => { await page.goForward({waitUntil: 'commit', timeout: 15000}); await sleep(1800); await idle(page); }); o['after Forward'] = {url: page.url().replace(app.baseURL, ''), heading: (await view(a)).heading, ...(await seen(a).catch(() => ({})))}; fact('Back and Forward', o);
        });
        await sect('before an order is saved', async () => {
            const o = {}; await openGalleys(a, s.id); o.start = await names(a); o.stored = seq(s);
            o['a fourth, Delta'] = {now: (await addFar(a, 'Delta')).list, reloaded: await back(a)}; o['a fifth, Epsilon, with a file'] = {now: (await addFile(a, 'Epsilon')).complete.list, reloaded: await back(a)};
            o['Alpha renamed Alpha1'] = {now: (await rename(a, 'Alpha', 'Alpha1')).list, reloaded: await back(a)}; await edit(a, 'Beta'); o['Beta, "Edit" › "Save", nothing changed'] = {now: short(await save(a)).list, reloaded: await back(a)}; await edit(a, 'Gamma'); o['Gamma, "Edit" › "Cancel"'] = {now: short(await act(a, () => press.cancel(a))).list, reloaded: await back(a)};
            o['Gamma, "Change File"'] = {now: (await changeFile(a, 'Gamma', f('again.pdf', 'replacement.pdf'))).list, reloaded: await back(a)}; o['Delta deleted'] = {now: (await del(a, 'Delta')).list, reloaded: await back(a)}; o['a sixth, Zeta'] = {now: (await addFar(a, 'Zeta')).list, reloaded: await back(a)}; o.stored2 = seq(s); await snap(a.page, 'loose'); fact('before', o);
        });
        await sect('"Save Order"', async () => {
            const o = {before: await names(a)}; await ordering.start(a); o.down = await ordering.down(a, 0); o.down2 = await ordering.down(a, 1); const r = await ordering.save(a); o.saved = short(r); o.view = await view(a, 'saved'); o.reloaded = await back(a); o.stored = seq(s); const n = await names(a);
            o[`${n[0]} renamed`] = {now: (await rename(a, n[0], 'One')).list, reloaded: await back(a)}; await edit(a, n[2]); o[`${n[2]}, saved unchanged`] = {now: short(await save(a)).list, reloaded: await back(a)};
            o['a new one, Late'] = {now: (await addFar(a, 'Late')).list, reloaded: await back(a)}; o.stored2 = seq(s); o['Late renamed'] = {now: (await rename(a, 'Late', 'Late1')).list, reloaded: await back(a)}; o['One renamed again'] = {now: (await rename(a, 'One', 'One1')).list, reloaded: await back(a)}; o['another new one, Later, with a file'] = {now: (await addFile(a, 'Later')).complete.list, reloaded: await back(a)}; await snap(a.page, 'late');
            await ordering.start(a); o['"Order" › "Save Order"'] = {saved: short(await ordering.save(a)).list, reloaded: await back(a)}; o.stored3 = seq(s); const m = await names(a); o['its first renamed after it'] = {now: (await rename(a, m[0], 'Front')).list, reloaded: await back(a)}; o['the third deleted'] = {gone: m[2], now: (await del(a, m[2])).list, reloaded: await back(a)}; fact('saved', o);
        });
    };

    // =======================================================================================
    parts.reader = async () => {
        const j = await journal('e'); const a = await person(app, j, 'mgr'); const g = await person(app, j, null);
        // seeded galleys carry a saved order (positions 0, 1, 2), so the "no order saved" end is added on screen
        for (const n of [1, 2]) await sect(`added on screen, ${n}`, async () => {
            const s = await sub(j, `e${n}`, {published: true}); const o = {}; const both = async () => { const list = (await back(a)).list; const reader = await landing(g, j, s.id); return {list, reader, same: list.join() === reader.join()}; };
            await openGalleys(a, s.id); for (const l of ['Alpha', 'Beta', 'Gamma', 'Delta']) { await addFar(a, l); o[`${l} added`] = await both(); }
            for (const i of [0, 0, 1]) { const x = (await names(a))[i]; await rename(a, x, `${x}1`); o[`${x} renamed`] = await both(); }
            o.stored = seq(s); await ordering.start(a); o.shown = await ordering.down(a, 0); o['not saved, the reader'] = await landing(g, j, s.id); o.saved = short(await ordering.save(a)); o['"Save Order"'] = await both(); if (n === 1) { await snap(a.page, 'list'); await snap(g.page, 'landing'); }
            const x = (await names(a))[0]; await rename(a, x, `${x}2`); o[`${x} renamed, order saved`] = await both(); await addFar(a, 'Late'); o['Late added'] = await both(); await addFar(a, 'Later'); o['Later added'] = await both(); o.stored2 = seq(s); fact(`beside the reader ${n}`, o);
        });
        await sect('seeded', async () => { const s = await sub(j, 'e3', {galleys: [G('One', 'pdf'), G('Two', 'far'), G('Three', 'pdf')], published: true}); fact('seeded, stored', {stored: seq(s), reader: await landing(g, j, s.id)}); });
    };

    // =======================================================================================
    parts.loose = async () => {
        const j = await journal('q'); const a = await person(app, j, 'mgr'); const o = {};
        for (const n of [1, 2, 3, 4, 5]) await sect(`submission ${n}`, async () => { const s = await sub(j, `q${n}`); const x = {}; await openGalleys(a, s.id); for (const l of ['Alpha', 'Beta', 'Gamma']) { await addFar(a, l); x[`${l} added`] = (await names(a)).join(', '); } for (const l of ['Alpha', 'Beta', 'Alpha1']) { await rename(a, l, `${l}1`); x[`${l} renamed`] = (await names(a)).join(', '); } x.reloaded = (await back(a)).list.join(', '); x.kept = sql(app, `select g.label, g.ctid from publication_galleys g join publications p on p.publication_id=g.publication_id where p.submission_id=${Number(s.id)} order by g.ctid`).split('\n'); o[n] = x; fact(`submission ${n}`, x); });
        fact('the database\'s way to them', sql(app, `explain select * from publication_galleys g where g.publication_id in (1) order by g.seq asc`).split('\n').map((x) => flat(x, 120)));
    };

    // =======================================================================================
    parts.switch = async () => {
        const j = await journal('f'); const a = await person(app, j, 'mgr');
        for (const n of [1, 2]) await sect(`another version, ${n}`, async () => {
            const s = await sub(j, `f${n}`, {galleys: [G('Old A', 'pdf'), G('Old B', 'far'), G('Old C', 'pdf')], published: true}); const o = {}; await openGalleys(a, s.id); await frame(a).createNewVersion(); await sleep(2500); await idle(a.page); await openGalleys(a, s.id); for (const l of ['A', 'B', 'C']) await rename(a, `Old ${l}`, `New ${l}`); await ordering.start(a); await ordering.save(a); await openGalleys(a, s.id); o['version 2'] = await names(a); await choose(a, 1); o['version 1'] = await names(a); if (n === 1) await choose(a, 2);
            o.from = (await view(a)).left; await ordering.start(a); o.shown = await ordering.down(a, 0); const r = await act(a, () => choose(a, n === 1 ? 1 : 2)); o.asked = r.asked; o.errs = r.errs; o['the other version chosen'] = await view(a, `switched-${n}`);
            if (await ordering.on(a)) { const x = await ordering.save(a); o['"Save Order" there'] = short(x); o['then'] = await view(a, `switched-${n}-saved`); }
            await openGalleys(a, s.id); o['reloaded, version 2'] = await names(a); await choose(a, 1); o['reloaded, version 1'] = await names(a); o.stored = seq(s); fact(`switched ${n}`, o);
        });
        await sect('"Add galley" while ordering', async () => {
            const s = await sub(j, 'f3', {galleys: [G('One', 'pdf'), G('Two', 'far'), G('Three', 'pdf')]}); const o = {}; await openGalleys(a, s.id); o.before = await names(a); await ordering.start(a); o.shown = await ordering.down(a, 0); o.added = await addFar(a, 'Four'); o.then = await view(a, 'added-while-ordering'); o.still = await seen(a);
            if (o.still.ordering) { o['"Save Order"'] = short(await ordering.save(a)); o['after it'] = await seen(a); } o.reloaded = await back(a); o.stored = seq(s); fact('added while ordering', o);
            const x = {}; await openGalleys(a, s.id); await ordering.start(a); x.shown = await ordering.down(a, 0); await add(a); x['"Cancel"'] = short(await act(a, () => press.cancel(a))); x.still = await seen(a); fact('"Add galley" › "Cancel" while ordering', x);
        });
    };

    // =======================================================================================
    async function control(a, name, label) { await frame(a).selectPage('Title & Abstract'); await idle(a.page); const c = a.page.locator('[data-cy="workflow-controls-right"]'); await c.getByRole('button', {name, exact: true}).first().click(); await sleep(2500); await idle(a.page); await snap(a.page, `${label}-window`); await topWin(a).getByRole('button', {name, exact: true}).last().click(); await sleep(3500); await idle(a.page); return (await c.locator('button').allInnerTexts()).map((x) => flat(x)); }
    async function withDependent(a, label) { await edit(a, label); const g = a.page.locator('form[id$="GalleyForm"] [id^="dependentFilesGridDiv"]').first(); await g.locator('a').first().waitFor({timeout: 20000}); await idle(a.page); await sleep(400); await g.locator('a, button').filter({hasText: 'Upload File'}).filter({visible: true}).first().click(); await wiz(a).locator('input[type=file]').first().waitFor({state: 'attached', timeout: 20000}); await sleep(400); const r = short(await uploadAll(a, f('figure.png'), 'Image')); await sleep(800); const h = await g.locator('a[href*="download-file"], a.pkp_linkaction_downloadFile').first().getAttribute('href').catch(() => null); const txt = flat(await g.innerText(), 200); await snap(a.page, 'dependent'); await act(a, () => press.close(a)); return {uploaded: r.sent, href: h, reads: txt}; }
    parts.delete = async () => {
        const j = await journal('g'); const team = isOJS ? ['se', 'le'] : [['se', true]]; const s = await sub(j, 'g1', {galleys: [G('PDF', 'pdf'), G('HTML', 'html'), G('Far', 'far')], published: true, team}); const a = await person(app, j, 'mgr'); const r = await person(app, j, null);
        await sect('the dialog', async () => {
            const o = {}; await openGalleys(a, s.id); o['"Cancel"'] = await del(a, 'PDF', {button: 'Cancel', name: 'dialog'}); o['reloaded'] = await back(a);
            for (const w of ['escape', 'beside']) { await openGalleys(a, s.id); await menu(a, 'PDF', 'Delete'); await dlg(a).waitFor(); await sleep(400); o[w] = short(await act(a, () => press[w](a), {wait: 1500})); o[`${w}, the dialog still there`] = await dlg(a).isVisible().catch(() => false); o[`${w}, the page`] = (({heading, rows: x}) => ({heading, x}))(await view(a, `dialog-${w}`)); }
            fact('the dialog', o);
        });
        await sect('"OK"', async () => {
            const o = {}; await openGalleys(a, s.id); // A published version's "Dependent Files" offers no upload: take it off, add the file, publish again.
            await control(a, isOPS ? 'Unpost' : 'Unpublish', 'unpublish'); await openGalleys(a, s.id); o.dependent = await withDependent(a, 'HTML'); await openGalleys(a, s.id); o.publishedAgain = await control(a, isOPS ? 'Post' : /^(Publish|Schedule For Publication)$/, 'republish'); await openGalleys(a, s.id); const pdf = await linkOf(a, 'PDF'); const html = await linkOf(a, 'HTML'); const dep = o.dependent.href; o.before = {pdf: await serves(a, pdf), html: await serves(a, html), dependent: await serves(a, dep)};
            o.reader = await landing(r, j, s.id); const links = await r.page.locator('a.obj_galley_link').evaluateAll((e) => e.map((x) => [x.innerText.trim(), x.href])); const get = async (u) => { const x = await r.page.request.get(u); return {http: x.status(), type: x.headers()['content-type'], said: flat((await x.text()).replace(/<script[\s\S]*?<\/script>|<[^>]+>/g, ' '), 90)}; }; const at = {}; for (const [n, u] of links.filter(([n]) => n !== 'Far')) at[n] = {u, before: await get(u)};
            const page = (links.find(([n]) => n === 'HTML') || [])[1]; if (page) { const raw = await (await r.page.request.get(page.replace('/view/', '/download/'))).text(); const img = (raw.match(/<img[^>]+src="([^"]+)"/) || [])[1]; o.image = img; if (/^http/.test(img || '')) at.image = {u: img, before: await get(img)}; }
            o['delete PDF'] = await del(a, 'PDF'); o['PDF, reloaded'] = await back(a); o['delete HTML'] = await del(a, 'HTML'); o['HTML, reloaded'] = await back(a); o['delete Far'] = await del(a, 'Far'); o['the last one gone'] = await view(a, 'none-left'); o.after = {pdf: await serves(a, pdf), html: await serves(a, html), dependent: await serves(a, dep)}; for (const k of Object.keys(at)) at[k].after = await get(at[k].u); o.addresses = at; o['reader after'] = await landing(r, j, s.id);
            const w = frame(a); const d = await w.openActivityLog(); await idle(a.page); await sleep(800); o.log = (await d.locator('tbody tr').allInnerTexts()).map((x) => flat(x, 200)).slice(0, 12); await snap(a.page, 'log'); fact('"OK"', o);
        });
        await sect('by account', async () => { const o = {}; for (const k of isOJS ? ['se', 'le', 'ed'] : ['se', 'au']) { const q = await sub(j, `g-${k}`, {galleys: [G('PDF', 'pdf'), G('HTML', 'html')], team}); const b = await person(app, j, k); await openGalleys(b, q.id, {author: k === 'au'}); o[k] = {cancel: (await del(b, 'PDF', {button: 'Cancel'})).list, ok: await del(b, 'PDF'), reloaded: await back(b)}; await closeActor(b); } fact('by account', o); });
        await sect('deleted in a second window', async () => {
            const q = await sub(j, 'g9', {galleys: [G('PDF', 'pdf'), G('HTML', 'html'), G('Far', 'far')]}); const b = await person(app, j, 'mgr'); const o = {}; await openGalleys(a, q.id); await openGalleys(b, q.id); await del(b, 'PDF'); o['"Delete" here too'] = await del(a, 'PDF'); await sleep(800); o['what stands on the page'] = (await view(a, 'second-delete')).over; o.list = await names(a);
            await openGalleys(a, q.id); await del(b, 'HTML'); const e = await act(a, () => menu(a, 'HTML', 'Edit'), {wait: 3000, label: 'second-edit'}); o['"Edit" on one deleted elsewhere'] = {...short(e), over: (await view(a)).over}; fact('second window', o);
        });
    };

    // =======================================================================================
    parts.stages = async () => {
        const j = await journal('h'); const o = {}; const team = isOJS ? ['se', 'le'] : [['se', true]];
        const AT = isOJS ? {Submission: {decisions: []}, Review: {decisions: ['sendExternalReview']}, Copyediting: {decisions: ['skipExternalReview']}, Production: {}, Declined: {decisions: ['initialDecline']}} : {Production: {}, Declined: {decisions: ['decline']}};
        const all = async (a, id, key) => { const r = {}; await openGalleys(a, id); r.page = await view(a, `${key}-page`); r.menus = await menus(a); r.add = await addFile(a, 'New'); r.added = await back(a); r.change = await changeFile(a, 'New', f('new2.pdf', 'replacement.pdf')); r.serves = await serves(a, await linkOf(a, 'New')); r.edit = await rename(a, 'New', 'New1'); await ordering.start(a); r.shown = await ordering.down(a, 0); r.order = short(await ordering.save(a)); r.ordered = await back(a); r.del = await del(a, 'New1'); delete r.del.dialog; r.left = await back(a); return r; };
        for (const [n, spec] of Object.entries(AT)) await sect(n, async () => {
            const s = await sub(j, `h${n.toLowerCase().slice(0, 4)}`, {galleys: [G('PDF', 'pdf'), G('Far', 'far')], team, ...spec}); const x = {};
            for (const k of isOJS ? (n === 'Review' || n === 'Submission' ? ['ed', 'se'] : ['mgr']) : ['mgr']) { const a = await person(app, j, k); await a.page.goto(app.url(`/index.php/${j.J}/dashboard/editorial?workflowSubmissionId=${s.id}`)); await a.page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 30000}); await idle(a.page); await sleep(500); x[`${k}, opened`] = {head: flat(await a.page.locator('[data-cy="sidemodal-header"]').first().innerText(), 160), ...(({heading, side: m}) => ({heading, side: m}))(await view(a, `${n}-${k}-opened`))}; x[k] = await all(a, s.id, `${n}-${k}`); await closeActor(a); }
            for (const k of isOJS ? ['mgr', 'le'] : ['se']) { const a = await person(app, j, k); await a.page.goto(app.url(`/index.php/${j.J}/dashboard/editorial?workflowSubmissionId=${s.id}&workflowMenuKey=publication_galleys`)); await idle(a.page); await sleep(1500); const there = await L.gm(a).isVisible().catch(() => false); x[`${k}, offered`] = {there, ...(await view(a, `${n}-${k}-offered`)), menus: there ? await menus(a) : null}; await closeActor(a); }
            const a = await person(app, j, 'au'); await openGalleys(a, s.id, {author: true}).catch(() => {}); x.author = await view(a, `${n}-author`); await closeActor(a); fact(n, x);
        });
    };

    // =======================================================================================
    parts.notice = async () => {
        const j = await journal('i'); const team = isOJS ? ['se', 'ed', 'le'] : [['se', true]];
        const production = async (a, id, label) => { await a.page.goto('about:blank'); await a.page.goto(app.url(`/index.php/${j.J}/dashboard/${a.author ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${id}&workflowMenuKey=workflow_5`)); await a.page.locator('[data-cy="workflow-primary-items"]').first().waitFor({timeout: 30000}).catch(() => {}); await idle(a.page); await sleep(900); if (label) await snap(a.page, label); return a.page.evaluate(() => { const t = (e) => (e.innerText || '').replace(/\s+/g, ' ').trim(); const p = document.querySelector('[data-cy="workflow-primary-items"]'); if (!p) return 'no such entry'; const h = [...document.querySelectorAll('[data-cy="sidemodal-header"]')][0]; const head = h && h.closest('[role=dialog]').querySelector('h2'); return {heading: head && t(head), box: [...p.querySelectorAll('div.border')].filter((d) => d.querySelector('p') && !d.querySelector('table')).map(t), starts: t(p).slice(0, 160)}; }); };
        const s = await sub(j, 'i1', {team}); const who = {}; for (const k of isOJS ? ['se', 'ed', 'mgr', 'le', 'au'] : ['se', 'mgr', 'au']) { who[k] = await person(app, j, k); who[k].author = k === 'au'; } const o = {};
        const everyone = async (label) => { const r = {}; for (const [k, a] of Object.entries(who)) r[k] = await production(a, s.id, `${label}-${k}`); return r; };
        const m = who.mgr; o['no galley'] = await everyone('none'); await openGalleys(m, s.id); await add(m); await type(m, 'label', 'Bare'); await save(m); await wizard(m); await wizClose(m); o['one without a file'] = await everyone('bare');
        await openGalleys(m, s.id); await addFar(m, 'Far'); o['a second, remote'] = (await production(who.se, s.id)); await openGalleys(m, s.id); await del(m, 'Bare'); o['one of two deleted'] = await everyone('one-left'); await openGalleys(m, s.id); await del(m, 'Far'); o['the last deleted'] = await everyone('last'); await openGalleys(who.se, s.id); await addFar(who.se, 'Far2'); o['a remote one added by the Section Editor'] = await everyone('far2'); await openGalleys(who.se, s.id); await del(who.se, 'Far2'); await openGalleys(m, s.id); await addFile(m, 'Whole'); o['one with a file'] = await production(who.se, s.id, 'whole'); fact('Production', o);
        await sect('the entry without a reload', async () => { const a = who.se; const x = {}; await openGalleys(m, s.id); await del(m, 'Whole'); await production(a, s.id); await side(a, 'Galleys').catch(async () => { await a.page.locator('[role=dialog] nav a').filter({hasText: isOPS ? /^\s*Preprint\s*$/ : /^\s*Publication\s*$/}).first().click(); await sleep(400); await side(a, 'Galleys'); }); x.added = (await addFar(a, 'Near')).list; await a.page.locator('[role=dialog] nav a').filter({hasText: /^\s*Production\s*$/}).first().click(); await sleep(1500); await idle(a.page); await snap(a.page, 'no-reload'); x.box = await a.page.evaluate(() => { const p = document.querySelector('[data-cy="workflow-primary-items"]'); return p ? p.innerText.replace(/\s+/g, ' ').trim().slice(0, 200) : null; }); fact('without a reload', x); });
        if (isOJS) await sect('two versions', async () => { const p = await sub(j, 'i2', {team, published: true, galleys: [G('Old', 'pdf')]}); const x = {}; x.published = await production(who.se, p.id); await openGalleys(m, p.id); await frame(m).createNewVersion(); await sleep(2500); await idle(m.page); x['version 2 with its copy'] = await production(who.se, p.id); await openGalleys(m, p.id); await del(m, 'Old'); x['version 2\'s only galley deleted'] = await production(who.se, p.id, 'v2-none'); await openGalleys(m, p.id); await addFar(m, 'Fresh'); await openGalleys(m, p.id); await choose(m, 1); await del(m, 'Old'); x['version 1\'s last deleted, version 2 has one'] = await production(who.se, p.id, 'v1-none'); fact('two versions', x); });
        if (isOJS) await sect('added before Production', async () => { const x = {}; for (const [n, d] of [['Review', ['sendExternalReview']], ['Copyediting', ['skipExternalReview']]]) { const p = await sub(j, `i${n.slice(0, 2).toLowerCase()}`, {team, decisions: d}); await openGalleys(m, p.id); const r = await addFar(m, 'Early'); x[n] = {added: r.list, notices: r.notices, production: await production(who.se, p.id, `early-${n}`)}; await openGalleys(m, p.id); const z = await del(m, 'Early'); x[n].deleted = {sent: z.sent, notices: z.notices, production: await production(who.se, p.id)}; } fact('before Production', x); });
    };

    // =======================================================================================
    parts.quiet = async () => {
        const j = await journal('k'); const team = isOJS ? ['se', 'ed', 'pe', 'ge', 'le'] : [['se', true]]; const a = await person(app, j, 'mgr'); const o = {};
        for (const [n, extra] of [['unpublished', {}], ['published', {published: true}]]) await sect(n, async () => {
            const s = await sub(j, `k${n.slice(0, 2)}`, {team, galleys: [G('PDF', 'pdf')], ...extra}); await drainJobs(app); await sleep(1500); const since = new Date(); await sleep(1000); await openGalleys(a, s.id); const x = {}; const seenNow = async (r) => { await sleep(1200); return {notices: await L.notices(a, r), }; }; let t = Date.now();
            x.add = await addFile(a, 'New'); x['add, later'] = await seenNow(t); t = Date.now(); x['add, remote'] = await addFar(a, 'Far'); x['add, remote, later'] = await seenNow(t); t = Date.now(); x.edit = await rename(a, 'New', 'New1'); x['edit, later'] = await seenNow(t); t = Date.now(); await ordering.start(a); await ordering.down(a, 0); x.order = short(await ordering.save(a)); x['order, later'] = await seenNow(t); t = Date.now(); x.change = await changeFile(a, 'New1', f('n2.pdf', 'replacement.pdf')); x['change, later'] = await seenNow(t); t = Date.now(); x.del = await del(a, 'New1'); x['delete, later'] = await seenNow(t); x.reload = (await reload(a)).notices;
            await edit(a, 'PDF'); await type(a, 'urlPath', '123'); x.refused = short(await save(a)); await type(a, 'urlPath', 'good'); x['then saved'] = short(await save(a, `${n}-after-refusal`)); await reload(a); await add(a); await type(a, 'label', 'Ref'); await type(a, 'urlPath', '123'); await save(a); await type(a, 'urlPath', 'good2'); x['the same on "Create New Galley"'] = short(await save(a)); if (await wiz(a).isVisible().catch(() => false)) await wizClose(a);
            const jobs = await drainJobs(app); x.jobs = jobs.counts; await sleep(2000); x.mail = {}; for (const k of [...Object.values(j.u), `${j.J}contact`]) x.mail[k.replace(j.J, '')] = ((await app.mail._search({to: `${k}@mail.test`, since})).messages || []).map((y) => y.Subject); fact(n, x);
        });
        await sect('control', async () => { const since = new Date(); const g = await person(app, j, null); await g.page.goto(app.url(`/index.php/${j.J}/login/lostPassword`)); await idle(g.page); await g.page.locator('input[name="email"]').fill(`${j.u.au}@mail.test`); await g.page.locator('form').filter({has: g.page.locator('input[name="email"]')}).locator('button[type=submit]').click(); await idle(g.page); const m = await app.mail.find({to: `${j.u.au}@mail.test`, since, timeoutMs: 30000}); o.control = m.Subject; fact('control: a mail that does arrive', o.control); });
        await sect('tasks and notifications', async () => { const x = {}; for (const k of isOJS ? ['se', 'le', 'au'] : ['se', 'au']) { const b = await person(app, j, k); await b.page.goto(app.url(`/index.php/${j.J}/dashboard/${k === 'au' ? 'mySubmissions' : 'editorial'}`)); await idle(b.page); await b.page.getByRole('button', {name: /^Tasks( \d+)?$/}).first().click().catch(() => {}); await sleep(1500); await idle(b.page); x[k] = flat(await b.page.locator('[role=dialog]:visible, .pkp_modal_panel:visible').last().innerText().catch(() => null), 700); await snap(b.page, `tasks-${k}`); await closeActor(b); } fact('the "Tasks" panel', x); });
    };

    // =======================================================================================
    parts.arrows = async () => {
        const j = await journal('l'); const s = await sub(j, 'l1', {galleys: [G('PDF', 'pdf'), G('HTML', 'html')]}); const a = await person(app, j, 'mgr'); const o = {}; await openGalleys(a, s.id); await ordering.start(a); const shot = await snap(a.page, 'galleys');
        const tree = async (scope) => { const c = await a.page.context().newCDPSession(a.page); const {nodes} = await c.send('Accessibility.getFullAXTree'); await c.detach().catch(() => {}); return nodes.filter((n) => !n.ignored && n.role && n.role.value === 'button').map((n) => `${JSON.stringify((n.name || {}).value || '')}${(n.description || {}).value ? ` (${n.description.value})` : ''}`).slice(-(scope || 14)); };
        o.markup = await L.gm(a).locator('tbody tr').first().locator('button').evaluateAll((e) => e.map((b) => ({text: b.textContent.trim(), attrs: [...b.attributes].filter((x) => x.name !== 'class').map((x) => `${x.name}=${x.value}`), svg: b.querySelector('svg') ? [...b.querySelector('svg').attributes].filter((x) => !/class|viewBox|xmlns|fill/.test(x.name)).map((x) => `${x.name}=${x.value}`) : null, title: b.querySelector('title') ? b.querySelector('title').textContent : null}))); o.tree = await tree(16); o.exposed = await axExposure(a.page, '[data-cy="galley-manager"]'); o.aria = flat((JSON.stringify(shot.aria) || '').match(/caption.{0,900}/) || '', 900);
        o.keyboard = {}; await ordering.arrow(a, 0, 1).focus(); await a.page.keyboard.press('Enter'); await sleep(400); o.keyboard['Enter on the first row\'s down arrow'] = await names(a); await a.page.keyboard.press('Tab'); o.keyboard['Tab goes to'] = await a.page.evaluate(() => { const e = document.activeElement; const tr = e.closest('tr'); return `${e.tagName} in "${tr ? tr.innerText.replace(/\s+/g, ' ').trim() : e.innerText}"`; });
        await openGalleys(a, s.id); await side(a, 'Contributors'); const c = a.page.locator('[data-cy="workflow-primary-items"]'); await c.getByRole('button', {name: 'Order', exact: true}).first().click(); await sleep(600); await snap(a.page, 'contributors'); o['Contributors list'] = await c.locator('tbody tr button').evaluateAll((e) => e.map((b) => b.getAttribute('aria-label') || b.innerText.trim() || b.textContent.trim() || '(no name)')); if (!o['Contributors list'].length) o['Contributors list'] = await c.locator('button').evaluateAll((e) => e.map((b) => b.getAttribute('aria-label') || b.textContent.trim() || '(no name)')); o['its tree'] = await tree(16); fact('arrows', o);
    };

    // =======================================================================================
    parts.wizard = async () => {
        const SW = require(path.join(app.suiteDir, 'pages/SubmissionWizardPages.js')); const j = await journal('m'); const d = await sub(j, 'm1', {submitted: false, team: undefined}); const a = await person(app, j, 'au'); const o = {}; const page = a.page;
        await page.goto(app.url(`/index.php/${j.J}/submission?id=${d.id}`)); await idle(page); await SW.expectWizardOpen(page); await SW.continueTo(page, 'Upload Files'); const g = page.locator('[id^="component-grid-preprintgalleys"]').first(); await g.waitFor({timeout: 30000}); await idle(page); await snap(page, 'upload-files'); o['"Upload Files", empty'] = flat(await g.innerText(), 300); o.links = (await g.locator('a').filter({visible: true}).allInnerTexts()).map((x) => flat(x));
        await SW.addGalleyFile(page, {label: 'PDF'}); await idle(page); await snap(page, 'galley-added'); o['after "Add File"'] = flat(await g.innerText(), 300); await g.locator('tr.gridRow a.show_extras').first().click().catch(() => {}); await sleep(500); o['its row'] = (await g.locator('tr.row_controls a').filter({visible: true}).allInnerTexts()).map((x) => flat(x)); await page.goto('about:blank'); await page.goto(app.url(`/index.php/${j.J}/submission?id=${d.id}`)); await idle(page); await SW.expectWizardOpen(page); await SW.completeAndSubmitDraft(page); await idle(page); await snap(page, 'submitted'); fact('the wizard', o);
        const x = {}; await openGalleys(a, d.id, {author: true}); x.page = await view(a, 'author-page'); x.menus = await menus(a); x.added = (await addFar(a, 'Data')).list; x.renamed = (await rename(a, 'PDF', 'PDF1')).list; x.changed = await changeFile(a, 'PDF1', f('mine.pdf', 'replacement.pdf')); await ordering.start(a); x.shown = await ordering.down(a, 0); x.saved = short(await ordering.save(a)); x.reloaded = await back(a); fact('the Author on the page after submitting', x);
        for (const k of ['mgr', 'se']) await sect(k, async () => { if (k === 'se') return; const b = await person(app, j, k); await openGalleys(b, d.id); fact(k, {list: await names(b), renamed: (await rename(b, 'Data', 'Data1')).list, reloaded: await back(b)}); });
    };

    // =======================================================================================
    parts.issue = async () => {
        const j = await journal('n', {issues: [{volume: 1, number: 1, year: 2026}]}); const a = await person(app, j, 'mgr'); const page = a.page; const o = {}; await page.goto(app.url(`/index.php/${j.J}/manageIssues`)); await idle(page); const g = page.locator('[id^="component-grid-issues-futureissuegrid"]').first(); await g.locator('tr.gridRow').first().waitFor({timeout: 30000}); await g.locator('tr.gridRow a.show_extras').first().click(); await sleep(500); await g.locator('tr.row_controls').getByRole('link', {name: 'Edit', exact: true}).first().click(); await page.getByRole('tab', {name: 'Issue Galleys'}).waitFor({timeout: 30000}); await idle(page); await page.getByRole('tab', {name: 'Issue Galleys'}).click(); await page.getByRole('link', {name: 'Create Issue Galley'}).waitFor({timeout: 30000}); await idle(page); await snap(page, 'tab'); o.window = flat(await page.locator('[role=dialog]:visible').last().innerText(), 400); await page.getByRole('link', {name: 'Create Issue Galley'}).click(); await page.locator('form#issueGalleyForm').waitFor({timeout: 30000}); await idle(page); await sleep(800); await snap(page, 'form'); o.form = await page.locator('form#issueGalleyForm').evaluate((d) => ({id: d.id, text: d.innerText.replace(/\s+/g, ' ').trim().slice(0, 700), fields: [...d.querySelectorAll('input:not([type=hidden]),select,textarea')].map((e) => `${e.type} ${e.name}`)})); fact('issue galleys', o);
    };

    // =======================================================================================
    parts.search = async () => {
        const j = await journal('o'); const s = await sub(j, 'o1', {galleys: [G('HTML', 'html'), G('PDF', 'pdf')], published: true}); const a = await person(app, j, 'mgr'); const g = await person(app, j, null); const o = {}; const WORD = 'scenario'; const find = async () => { await g.page.goto(app.url(`/index.php/${j.J}/search?query=${WORD}`)); await idle(g.page); return {results: await g.page.locator('.search_results h3, .search_results .title').allInnerTexts().then((x) => x.map((y) => flat(y, 100))), said: flat(await g.page.locator('.page_search').innerText().catch(() => null), 260)}; };
        const c = await sub(j, 'o2', {galleys: [G('PDF', 'pdf')], published: true}); o.control = c.id;
        await openGalleys(a, s.id); await addFile(a, 'Text', f('words.html')); o.jobs1 = (await drainJobs(app)).counts; o.published = await find(); await openGalleys(a, s.id); await frame(a).createNewVersion(); await sleep(2500); await idle(a.page); await openGalleys(a, s.id); await del(a, 'HTML'); await del(a, 'Text'); o['version 2'] = await names(a); const w = frame(a);
        await w.selectPage('Title & Abstract'); o.controls = await a.page.locator('[data-cy="workflow-controls-right"] button').allInnerTexts(); await a.page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: isOPS ? 'Post' : /^(Publish|Schedule For Publication)$/}).first().click(); await sleep(2500); await idle(a.page); await snap(a.page, 'publish-window'); o.window = flat(await topWin(a).innerText(), 300); await topWin(a).getByRole('button', {name: isOPS ? 'Post' : /^(Publish|Schedule For Publication)$/}).last().click(); await sleep(3500); await idle(a.page); await snap(a.page, 'published'); await openGalleys(a, s.id); o.left = (await view(a)).left; o.jobs2 = (await drainJobs(app)).counts; o.reader = await landing(g, j, s.id); o['version 2 published'] = await find(); await snap(g.page, 'results'); fact('search', o);
    };

    // =======================================================================================
    parts.press = async () => {
        const j = await journal('p'); const s = await sub(j, 'p1', {decisions: ['skipInternalReview', 'skipExternalReview', 'sendToProduction'], team: ['se', 'pe', 'le']});
        for (const k of [...HAS, 'admin']) await sect(k, async () => { const a = await person(app, j, k); const o = {}; await a.page.goto(app.url(`/index.php/${j.J}/dashboard/${k === 'au' ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${s.id}&workflowMenuKey=publication_galleys`)); await a.page.locator('[role=dialog] nav a').first().waitFor({timeout: 30000}); await idle(a.page); await sleep(700); o['opened at "publication_galleys"'] = await view(a, `menu-${k}`); await side(a, 'Publication Formats').catch(() => { o.noFormats = true; }); o['"Publication Formats"'] = (({heading, body, tables}) => ({heading, body, tables}))(await view(a, `formats-${k}`)); o.galleysAnywhere = await a.page.locator('[role=dialog]').first().innerText().then((t) => /galley/i.test(t)); fact(k, o); await closeActor(a); });
    };

    await take();
    try { for (const p of ALL) { if (!WANTED.includes(p)) continue; if (ONLY[p] ? !ONLY[p].includes(app.name) : isOMP) continue; await part(p, parts[p]); } } finally { await give(); }
});
