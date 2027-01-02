// U63 on stable-3_5_0, claim check chunk K2: the Native XML Plugin's import
// (lines/stable-3_5_0/docs/specs/U63-import-export.md: Fields' "Import" and results rows, Rules 7 to 13, 18a, 20c's import
// half, Side effects' first bullet; register A6, A7, A8, A20, A25, A29, OJS15, OJS16, OMP3, OMP5, retired A9 and A26; notes q10-q13).
//
// One PART per process; each seeds its own scratch contexts (tag prefix u63vk2), nothing on publicknowledge:
//   box     the page's tabs, the upload box (picker, drop, kinds of file, sizes around 2 MB, "Change File"), the Tab key,
//           the ways out with a file up, "Import" with no file, files that are not XML
//   round   the app's own exports imported: every stage, the results tab pressed, chosen again and closed, the public
//           page, the Dashboard's views, issues {OJS}, series {OMP}, the title prefix, the mail
//   fail    refused and half-right files: format, part-way, 3.4 files, country, email, unknown issue, section and series
//   roles   contributors' roles and fields; a role the target lacks, then made on "Roles"
//   zero    {OJS OPS} a section abbreviated "0" on the section window, exported and imported; {OJS} issue files that bring
//           in a section (Rule 18a), the type words (OJS16)
//   who     the import as the Site Administrator and each manager-level role
//   more    a file with a DOI and a Publisher ID; a publication with no internal id; {OJS} a section with no word count;
//           {OJS OMP} a submission whose file a decision copied to a later stage, imported before and after the original goes
//   size    {OMP} the sizes A25 names: the 18 books of the version's dataset 1 (its command line, read only) imported twice, exported again
//   boxes   the other upload boxes of A6 and A25: the Tab key and a 3 MB file in each
//
// Re-run, twice (PROBE_RUN=s1, s2), per app and part:
//   PART=<part> PROBE_FEATURE=U63-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PKP_E2E_LINE=stable-3_5_0 \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U63-stable-3_5_0/K2/k2.js
// Loads ./lib.js, ../../U41-stable-3_5_0/K2/lib.js (the contributor window) and the version's page objects. Part `fail` takes its
// 3.4 files from the slot's 3.4 line (checkouts/stable-3_4_0, dataset 1, its command line, read only); without it the step says so.
// No assertions: facts-<part>-<run>-<app>.json, one snapshot per screen, the log prints the facts ("FAILED" = a step that stopped).
const fs = require('fs');
const path = require('path');
const {forEachApp, signOut, note, loc, idle, outFile, apiAs, sql} = require('../../../probe');
const {make, sleep, flat, rel, T, LINE} = require('./lib');

const PART = process.env.PART || 'box';
const MB = 1024 * 1024;
const I7 = {volume: 7, number: 1, year: 2026};

const PARTS = {
    async box(app, K) {
        const {L} = K; const c = await K.context('bx'); await K.sub(c, 'k', 'Kestrel in the box journal', K.plainFiles);
        note(`[${app.name}] part box: ${c.t}`);
        const S = await K.session(c.m, c); const {page, x: X} = S; const FIX = path.join(app.root, 'classes/testing/fixtures');
        const good = outFile('box-good.xml'), good2 = outFile('box-good2.xml');
        try {
            await S.step('tabs', async () => { await X.openFromMenu(c); const s = await S.snap('import-tab'); await loc(page, 'Native XML Import: the upload box', page.locator('#importXmlForm .pkp_uploader_drop_zone')); return {url: rel(page.url()), tabs: await X.tabs(), box: await X.box(), main: flat(s.text.main, 600)}; });
            await S.step('tab key', async () => {
                const at = () => page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return 'body'; return `${e.tagName.toLowerCase()} "${(e.innerText || e.value || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40)}"${e.classList.contains('pkp_uploader_button') || (e.type === 'file') ? ' UPLOAD' : ''}`; });
                const walk = async (key, k) => { const o = []; for (let i = 0; i < k; i++) { await page.keyboard.press(key); o.push(await at()); } return o; };
                await X.tab('Import').click(); const fwd = await walk('Tab', 45); await X.tab('Import').click(); const back = await walk('Shift+Tab', 45);
                const btn = X.form().locator('.pkp_uploader_button:visible').first();
                return {first: fwd.slice(0, 4), back: back.slice(0, 4), stoppedOnUpload: [...fwd, ...back].some((v) => / UPLOAD$/.test(v)), round: [...new Set(fwd)].length, tabindex: await btn.getAttribute('tabindex')};
            });
            await S.step('export for later', async () => { const e = await X.export(c, [Number(sql(app, `select submission_id from submissions where context_id=${c.id} limit 1`))], 'kestrel'); const x = K.read(e.file); fs.writeFileSync(good, x.replace(/Kestrel in the box journal/g, 'First good file')); fs.writeFileSync(good2, x.replace(/Kestrel in the box journal/g, 'Second good file')); return {text: e.text}; });
            await S.step('kinds of file', async () => {
                const o = {}; const txt = K.write('plain.txt', 'not xml\n'), zip = K.write('odd.zip', 'PK\u0003\u0004zip'), empty = K.write('empty.xml', '');
                for (const [k, f] of [['xml', good], ['text', txt], ['png', path.join(FIX, 'figure.png')], ['zip', zip], ['empty', empty]]) { if (!fs.existsSync(f)) { o[k] = 'no fixture'; continue; } await X.open(c); o[k] = await X.choose(f); await S.snap(`kind-${k}`, {png: k === 'xml'}); }
                await loc(page, 'Native XML Import: "Change File"', X.form().locator('.pkp_uploader_button_change')); return o;
            });
            await S.step('a dropped file', async () => {
                await X.open(c); const b = await page.locator('#importXmlForm .pkp_uploader_drop_zone').first().boundingBox(); const cdp = await S.context.newCDPSession(page);
                const up = page.waitForResponse((r) => r.url().includes('uploadImportXML'), {timeout: 15_000}).catch(() => null);
                const data = {items: [], files: [good], dragOperationsMask: 1}; const at = {x: b.x + b.width / 2, y: b.y + 20};
                for (const type of ['dragEnter', 'dragOver', 'drop']) await cdp.send('Input.dispatchDragEvent', {type, ...at, data});
                const r = await up; await S.settle(600); return {upload: r ? r.status() : 'nothing sent', ...(await X.box())};
            });
            await S.step('stays over a tab change', async () => { await X.open(c); await X.choose(good); await X.tab(L.exportTab).click(); await S.settle(600); await X.tab('Import').click(); await S.settle(400); return {box: await X.box(), asked: S.asked.slice()}; });
            const leaves = {
                'the side menu': async () => { await page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('link', {name: 'Tools', exact: true}).first().click(); await page.waitForURL(/management\/tools/, {timeout: T}); await S.settle(500); await page.getByRole('link', {name: 'Native XML Plugin', exact: true}).first().click(); await X.ready(); },
                'the browser\'s Back, then Forward': async () => { await page.goBack(); await S.settle(900); const u = rel(page.url()); await page.goForward(); await X.ready(); return u; },
                'a reload': async () => { await page.reload(); await X.ready(); },
            };
            for (const [k, go] of Object.entries(leaves)) await S.step(`left by ${k} with a file up`, async () => { await X.openFromMenu(c); const up = await X.choose(good); const a0 = S.asked.length, before = K.count(c); const via = await go(); const s = await S.snap(`left-${k.replace(/\W+/g, '-')}`, {png: false}); return {held: up.held, via, asked: S.asked.slice(a0), box: await X.box(), tabs: await X.tabs(), notices: s.said, count: `${before} -> ${K.count(c)}`}; });
            await S.step('no file', async () => { await X.open(c); const before = K.count(c); const p = await X.press(); const s = await S.snap('no-file'); return {...p, notices: s.said, dialogs: s.browserDialogs, box: await X.box(), count: `${before} -> ${K.count(c)}`}; });
            await S.step('sizes', async () => {
                const o = {};
                for (const [k, bytes] of [['1.9 MB', Math.round(1.9 * MB)], ['2 MB exactly', 2 * MB], ['2 MB and a byte', 2 * MB + 1], ['3 MB', 3 * MB], ['9 MB', 9 * MB]]) {
                    const f = outFile('box-size.xml'); const fd = fs.openSync(f, 'w'); fs.ftruncateSync(fd, bytes); fs.closeSync(fd);
                    await X.open(c); const up = await X.choose(f); const s = await S.snap(`size-${k.replace(/\W+/g, '-')}`, {png: k === '3 MB'}); o[k] = {...up, notices: s.said};
                    if (bytes > 2 * MB) { const before = K.count(c); const p = await X.press(); const s2 = await S.snap(`size-${k.replace(/\W+/g, '-')}-import`, {png: false}); o[k].press = {...p, notices: s2.said, dialogs: s2.browserDialogs, count: `${before} -> ${K.count(c)}`}; if (k === '3 MB') o[k].thenAGoodFile = await X.choose(good); }
                    fs.rmSync(f, {force: true});
                }
                return o;
            });
            await S.step('a good file, then one over the limit', async () => { const f = outFile('box-over.xml'); const fd = fs.openSync(f, 'w'); fs.ftruncateSync(fd, 3 * MB); fs.closeSync(fd); await X.open(c); const first = await X.choose(good); const second = await X.choose(f); await S.snap('over-after-good'); fs.rmSync(f, {force: true}); const p = await X.press(); return {first, second, press: p, rows: K.rows(c)}; });
            await S.step('"Change File": which is imported', async () => { await X.open(c); const first = await X.choose(good); const second = await X.choose(good2); const p = await X.press(); return {first: first.file, second: second.file, button: second.button, press: p}; });
            await S.step('not XML', async () => {
                const o = {}; const txt = K.write('plain.txt', 'not xml\n'), other = K.write('other.xml', '<?xml version="1.0"?>\n<catalogue><book/></catalogue>\n'), empty = K.write('empty.xml', '');
                for (const [k, f] of [['text', txt], ['png', path.join(FIX, 'figure.png')], ['empty', empty], ['xml of another kind', other]]) if (fs.existsSync(f)) o[k] = await X.import(c, f, `notxml-${k.replace(/\W+/g, '-')}`);
                return o;
            });
        } finally { K.fact('errors', S.errors); await S.close(); }
    },

    async round(app, K) {
        const {L, isOJS, isOMP, isOPS} = K;
        const extra = isOJS ? {issues: [{...I7, published: true}]} : isOMP ? {series: [{path: 'birds', title: 'Bird Series'}]} : {};
        const a = await K.context('ra', extra); const b = await K.context('rb'); const started = new Date();
        note(`[${app.name}] part round: ${a.t} (source), ${b.t} (target)`);
        const s = {}; const birds = isOMP ? {series: 'birds'} : {};
        s.kestrel = await K.sub(a, 'k', 'Kestrel submitted', K.plainFiles);
        if (!isOPS) { s.axolotl = await K.sub(a, 'x', 'Axolotl in review', {decisions: [isOMP ? 'sendInternalReview' : 'sendExternalReview']}); s.copper = await K.sub(a, 'c', 'Copper in copyediting', {decisions: ['skipExternalReview']}); }
        s.marmot = await K.sub(a, 'm', 'Marmot declined', {decisions: [isOPS ? 'decline' : 'initialDecline']});
        s.newt = await K.sub(a, 'n', 'Newt draft', {submitted: false});
        s.heron = await K.sub(a, 'h', 'Heron published', {...K.publishedSpec(I7), ...birds});
        s.ibis = await K.sub(a, 'i', 'Ibis published', {...K.publishedSpec(I7), ...birds});
        s.signal = await K.sub(a, 's', 'Signalling Theory', K.plainFiles);
        const S = await K.session(a.m, a); const {page, x: X} = S; const R = await K.session(null); const F = {};
        const pub = async (c, id) => { const st = await R.go(app.url(`/index.php/${c.t}/en/${L.landing}/${id}`)); const sc = await R.snap(`public-${id}`, {png: false}); return {status: st, text: flat(sc.text.main || (sc.text && sc.text.body), 260), files: await R.page.locator('a.obj_galley_link, a.cmp_download_link').evaluateAll((e) => e.map((v) => `${v.innerText.trim()} ${(v.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')}`)).catch(() => [])}; };
        try {
            K.fact('seed', {a: a.t, b: b.t, rows: K.rows(a)});
            await S.step('the prefix typed', async () => {
                await S.workflow(a, s.signal.id, 'Title & Abstract', 'prefix-before'); const d = page.getByRole('dialog'); const box = page.locator('input[name="prefix-en"], input[id*="prefix-control-en"]').first(); await box.waitFor({timeout: T}); await S.settle(800); await box.fill('The');
                const w = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await d.getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w; await S.settle(800);
                return {save: r.status(), stored: sql(app, `select setting_name||'='||setting_value from publication_settings where publication_id=${s.signal.pub} and setting_name in ('title','prefix') order by 1`).split('\n')};
            });
            for (const [k, v] of Object.entries(s)) await S.step(`export ${k}`, async () => { const e = await X.export(a, [v.id], k); F[k] = e.file; return {text: e.text}; });
            await S.step('export mixed', async () => { const e = await X.export(a, [s.kestrel.id, s.heron.id, s.ibis.id, s.signal.id], 'mixed'); F.mixed = e.file; return {text: e.text}; });
            if (isOJS) await S.step('export issue', async () => { const e = await X.exportIssue(a, 'Vol. 7 No. 1 (2026)', 'issue'); F.issue = e.file; return {text: e.text}; });
            await S.step('back into its own journal', async () => { const o = {}; o.heron = await X.import(a, F.heron, 'own-heron'); o.signal = await X.import(a, F.signal, 'own-signal'); return o; });

            await S.as(b.m, b);
            await S.step('a submitted one, pressed twice, its tab chosen again', async () => {
                const o = {}; const at = (k) => { (o.counts = o.counts || []).push(`${k}: ${K.count(b)}`); }; at('start');
                o.first = await X.import(b, F.kestrel, 'kestrel-first'); o.boxOnResults = await X.tabs(); await X.tab('Import').click(); await S.settle(400); o.boxAfter = await X.box(); at('first press');
                o.second = await X.press(); at('second press');
                await X.tab(L.exportTab).click(); await S.settle(600); at('the export tab chosen');
                await X.tab(L.results, 0).click(); await S.settle(2500); o.chosenAgain = await X.results(); await S.snap('kestrel-chosen-again'); at('the first results tab chosen again');
                await X.tab('Import').click(); await S.settle(600); await X.tab(L.results, 0).click(); await S.settle(2500); at('and once more');
                await X.tab(L.results, 0).click(); await S.settle(1500); at('pressed while open');
                await page.reload(); await X.ready(); o.afterReload = await X.tabs(); at('a reload');
                return o;
            });
            await S.step('"Close" on a results tab', async () => {
                const o = {counts: []}; const at = async (k) => o.counts.push({k, count: K.count(b), tabs: await X.tabs()}); const closeIt = async (i) => { await X.tab(L.results, i).getByText('Close', {exact: true}).click(); await S.settle(2500); };
                await X.open(b); await X.choose(F.kestrel); await X.press(); await at('one import'); await closeIt(0); await at('its tab closed'); await S.snap('closed-only-results-tab');
                await X.tab('Import').click(); await S.settle(300); await X.press(); await X.tab('Import').click(); await S.settle(300); await X.press(); await at('two imports'); await closeIt(1); await at('the second closed'); o.shown = await X.panelText(500); await S.snap('closed-second-of-two');
                await X.tab('Import').click(); await S.settle(300); await at('the Import tab open'); await closeIt(0); await at('the other closed from the Import tab'); o.asked = S.asked.slice(); return o;
            });
            for (const k of ['axolotl', 'copper', 'marmot', 'newt', 'heron', 'signal', 'mixed']) if (F[k]) await S.step(`import ${k}`, async () => X.import(b, F[k], `import-${k}`));
            if (isOJS) await S.step('import heron where the issue is', async () => { const o = {issues: K.issues(b)}; o.again = await X.import(b, F.heron, 'import-heron-again'); o.after = K.issues(b); return o; });
            const last = (title) => Number((K.rows(b).filter((r) => r.includes(`"${title}"`)).pop() || '').split(' ')[0]);
            await S.step('the public page of a published copy', async () => { const id = last('Heron published'); return {id, source: await pub(a, s.heron.id), copy: await pub(b, id)}; });
            await S.step('the Dashboard', async () => { const o = {}; for (const v of ['active', 'initial-review', ...(isOPS ? [] : ['external-review', 'copyediting']), ...(isOMP ? ['review-all'] : []), 'production', 'scheduled', 'published', 'declined', 'incomplete-submissions']) { o[v] = await S.view(b, v); await S.snap(`dashboard-${v}`, {png: v === 'published'}); } return o; });
            await S.step('the submitted copy\'s workflow', async () => { const id = last('Kestrel submitted'); const o = {id, stage: await S.workflow(b, id, null, 'copy-stage')}; o.contributors = await S.workflow(b, id, 'Contributors', 'copy-contributors'); if (!isOPS) o.files = sql(app, `select file_stage from submission_files where submission_id=${id}`); return o; });
            await S.step('the review copy\'s workflow', async () => (F.axolotl ? S.workflow(b, last('Axolotl in review'), null, 'copy-review') : 'not on a preprint server'));
            await S.step('the prefix in the copy', async () => { const id = last('The Signalling Theory') || last('Signalling Theory'); const w = await S.workflow(b, id, 'Title & Abstract', 'copy-prefix'); await S.settle(1000); return {id, head: w.text.slice(0, 260), prefix: await page.locator('input[name="prefix-en"], input[id*="prefix-control-en"]').first().inputValue().catch(() => null), title: await page.evaluate(() => (window.tinymce ? window.tinymce.get().filter((e) => /title/i.test(e.id)).map((e) => `${e.id}: ${e.getContent()}`) : [])), stored: sql(app, `select setting_name||'='||setting_value from publication_settings ps join submissions s on s.current_publication_id=ps.publication_id where s.submission_id=${id} and setting_name in ('title','prefix') order by 1`).split('\n')}; });
            if (isOMP) await S.step('the series of the copies', async () => { await S.go(K.cu(b, '/management/settings/context')); await page.getByRole('tab', {name: 'Series', exact: true}).click(); await S.settle(1500); const sc = await S.snap('series-after'); return {text: flat(sc.text.main, 500), stored: K.sections(b), inSeries: sql(app, `select s.submission_id || ' ' || coalesce(p.series_id::text,'none') from submissions s join publications p on p.publication_id=s.current_publication_id where s.context_id=${b.id} order by 1`).split('\n')}; });
            if (isOJS) {
                const d = await K.context('rd'); await S.as(d.m, d);
                const toc = async () => { const st = await R.go(app.url(`/index.php/${d.t}/en/issue/current`)); const sc = await R.snap('toc', {png: false}); return {status: st, articles: await R.page.locator('.obj_article_summary').evaluateAll((e) => e.map((v) => `${v.innerText.replace(/\s+/g, ' ').trim()} ${[...v.querySelectorAll('a')].map((z) => z.getAttribute('href').replace(/^https?:\/\/[^/]+\/index.php\/[^/]+/, '')).join(' ')}`)), file: sc.file}; };
                await S.step('a published issue', async () => { const o = {}; o.first = await X.import(d, F.issue, 'issue-first'); o.issues = K.issues(d); o.toc = await toc(); await X.tab('Import').click(); await S.settle(500); await X.tab(L.results, 0).click(); await S.settle(3500); o.again = await X.results(); await S.snap('issue-again'); o.issuesAgain = K.issues(d); o.tocAgain = await toc(); const art = Number((K.rows(d).pop() || '').split(' ')[0]); o.copyPage = await pub(d, art); await S.go(K.cu(d, '/manageIssues')); await S.settle(1000); await S.snap('issue-future'); await page.getByRole('tab', {name: 'Back Issues'}).click(); await S.settle(1500); o.backIssues = flat((await S.snap('issue-back')).text.main, 500); return o; });
            }
            await S.step('mail', async () => { await sleep(4000); return {a: await app.mail.count({to: a.t, since: started}), b: await app.mail.count({to: b.t, since: started}), admin: await app.mail.count({to: 'admin@', since: started, contains: b.t}).catch((e) => flat(e.message, 100))}; });
        } finally { K.fact('errors', S.errors.concat(R.errors)); await R.close(); await S.close(); }
    },

    async fail(app, K) {
        const {L, isOJS, isOMP, isOPS} = K;
        const a = await K.context('fa', isOMP ? {series: [{path: 'birds', title: 'Bird Series'}]} : {}); const b = await K.context('fb', isOJS ? {sections: [{abbrev: 'ART', title: 'Articles', wordCount: 0}, {abbrev: 'REV', title: 'Reviews', wordCount: 0}]} : {});
        note(`[${app.name}] part fail: ${a.t} (source), ${b.t} (target)`);
        const k = await K.sub(a, 'k', 'Kestrel seed', K.plainFiles); const S = await K.session(a.m, a); const {page, x: X} = S;
        const C = require('../../U41-stable-3_5_0/K2/lib.js').make(app, 'fail-contributor'); let src = null;
        const one = (title, edit = (v) => v) => edit(src.replace(/Kestrel seed/g, title)); const file = (name, ...blocks) => K.write(`${name}.xml`, K.wrap(blocks));
        const email = /<email>[^<]*<\/email>/; const withCountry = (v) => v.replace(email, (m) => `<country>CA</country>${m}`);
        const issue = (v, inner) => v.replace(/<\/publication>/, `<issue_identification>${inner}</issue_identification></publication>`);
        const dated = (v) => v.replace(/<publication /, '<publication date_published="2026-01-02" ');
        const ref = (r) => (v) => v.replace(/section_ref="[^"]*"/g, r === null ? '' : `section_ref="${r}"`);
        try {
            await S.step('export', async () => { const e = await X.export(a, [k.id], 'seed'); const x = K.read(e.file); src = K.blocks(x)[0]; return {text: e.text, root: (x.match(/<(\w+)[^>]*xmlns="http:\/\/pkp\.sfu\.ca"/) || [])[1], author: flat((x.match(/<author [\s\S]*?<\/author>/) || [])[0], 500)}; });
            await S.as(b.m, b);
            const im = (key, f, name) => S.step(key, () => X.import(b, f, name));
            await im('control: one good item', file('good', one('Good item', withCountry)), 'good');
            await im('an element the format does not know', file('bogus', one('Before the bad one'), one('Bogus element', (v) => v.replace(new RegExp(`(<${L.el}\\s[^>]*>)`), '$1<bogus_element>x</bogus_element>'))), 'bogus');
            await im('an error part-way', file('partway', one('Before the failing one'), one('Failing one', (v) => v.replace(/user_group_ref="[^"]*"/, 'user_group_ref="Nobody Here"'))), 'partway');
            // Rule 12, 12b
            await im('no country', file('nocountry', one('No country item')), 'nocountry');
            await im('an empty email', file('emptyemail', one('Empty email item', (v) => withCountry(v).replace(email, '<email></email>'))), 'emptyemail');
            await im('no email element', file('noemail', one('No email item', (v) => withCountry(v).replace(email, ''))), 'noemail');
            const idOf = (t) => Number((K.rows(b).filter((r) => r.includes(`"${t}"`)).pop() || '').split(' ')[0]);
            for (const [t, country] of [['Empty email item', false], ['No country item', true]]) await S.step(`"${t}": the contributor's "Edit", "Save"`, async () => {
                const id = idOf(t); const V = await C.session(b.m, b); try { await V.list({c: b, id}); const rows = await V.rows(); const d = await V.edit('Lovelace'); const held = await V.values(d); const save = await V.save(`save-${country ? 'nocountry' : 'noemail'}`); let fixed = null;
                    if (save.open) { if (country) await d.locator('select[name="country"]').selectOption('CA'); else await d.locator('input[name="email"]').fill('typed@mail.test'); await sleep(500); fixed = await V.save(); } return {id, rows, held, save, fixed}; } finally { await V.close(); }
            });
            // Rule 11: a 3.4 installation's files
            await S.step('files of 3.4', async () => {
                const o = {}; const ids = {ojs: {both: 1, affiliation: 5}, omp: {both: 9, affiliation: 1, neither: 8}, ops: {both: 3, affiliation: 1}}[app.name];
                const plain = (v) => v.replace(/<keywords[\s\S]*?<\/keywords>/g, '').replace(/<(subjects|disciplines|agencies)[\s\S]*?<\/\1>/g, ''); const noAff = (v) => v.replace(/<affiliation[\s\S]*?<\/affiliation>/g, '');
                const has = (v) => ({affiliation: (v.match(/<affiliation/g) || []).length, keyword: (v.match(/<keyword>/g) || []).length, roles: [...new Set([...v.matchAll(/user_group_ref="([^"]*)"/g)].map((m) => m[1]))], section: (v.match(/section_ref="([^"]*)"/) || [])[1], series: /<series/.test(v), bytes: v.length});
                let both = null;
                for (const [n, id] of Object.entries(ids)) { const f = K.export34(id); if (!f) { o[n] = 'no 3.4 line on this machine'; continue; } const v = K.read(f); if (n === 'both') both = v; o[n] = {id, has: has(v), ...(await X.import(b, f, `v34-${n}`))}; }
                if (both) { const cut = {'keyword alone': noAff(both).replace(/<(subjects|disciplines|agencies)[\s\S]*?<\/\1>/g, ''), 'neither, cut from it': noAff(plain(both)), ...Object.fromEntries([['subjects', 'subject'], ['disciplines', 'discipline'], ['agencies', 'agency']].map(([p, n]) => [`a ${n} alone`, noAff(plain(both)).replace(/<authors/, `<${p} locale="en"><${n}>Owls</${n}></${p}><authors`)]))}; for (const [n, v] of Object.entries(cut)) o[n] = {has: has(v), ...(await X.import(b, K.write(`v34-${n.replace(/\W+/g, '-')}.xml`, v), `v34-${n.replace(/\W+/g, '-')}`, {png: false}))}; }
                return o;
            });
            if (isOJS) {
                const ii = '<volume>99</volume><number>9</number><year>2099</year>';
                await im('an issue the journal lacks', file('issue99', one('Lynx dated', (v) => dated(issue(v, ii)))), 'issue99'); K.fact('issues after it', K.issues(b));
                await im('the same issue, now there', file('issue99b', one('Lynx again', (v) => dated(issue(v, ii)))), 'issue99b'); K.fact('issues after the second', K.issues(b));
                await im('an issue the journal lacks, no publication date', file('issue98', one('Lynx undated', (v) => issue(v, '<volume>98</volume><number>1</number><year>2098</year>'))), 'issue98'); K.fact('issues after the third', K.issues(b));
                await S.step('the app\'s own file of an article assigned to a future issue', async () => { const id = Number((K.rows(b).find((v) => /Lynx undated/.test(v)) || '').split(' ')[0]); const e = await X.export(b, [id], 'assigned'); return {export: e.text, ...(await X.import(b, e.file, 'assigned'))}; });
                await im('an issue named by its title alone', file('issuetitle', one('Lynx titled', (v) => dated(issue(v, '<title locale="en">Special Owls</title>')))), 'issuetitle');
                await S.step('the Issues page', async () => { await S.go(K.cu(b, '/manageIssues')); await S.settle(1500); return flat((await S.snap('future-issues')).text.main, 800); });
                await S.step('the article in the new issue', async () => S.workflow(b, idOf('Lynx dated'), 'Issue', 'lynx-issue'));
            }
            if (!isOMP) {
                const before = () => K.count(b);
                await im('a section it lacks', file('zzz', one('Mink in ZZZ', ref('ZZZ'))), 'zzz');
                await im('a section it lacks, after a good item', file('zzz2', one('Good before ZZZ'), one('Mink after', ref('ZZZ'))), 'zzz2');
                await im('a section it lacks, before a good item', file('zzz3', one('Mink first', ref('ZZZ')), one('Good after ZZZ')), 'zzz3');
                await im('no section named', file('nosec', one('Mink with none', ref(''))), 'nosec');
                await im('no section attribute', file('noattr', one('Mink without the attribute', ref(null))), 'noattr');
                await S.step('the Dashboard and the export list after the refusals', async () => { const o = {count: before(), active: await S.view(b, 'active')}; await S.snap('after-refusals'); await X.open(b); await X.tab(L.exportTab).click(); await page.locator('#exportSubmissions-tab .listPanel__item').first().waitFor({timeout: T}); await S.settle(600); o.list = (await page.locator('#exportSubmissions-tab .listPanel__item').allInnerTexts()).map((v) => flat(v, 80)); await S.snap('after-refusals-export-list', {png: false}); return o; });
                await S.step('the command line', async () => { const o = {before: before()}; for (const n of ['zzz', 'zzz2', 'nosec']) o[n] = K.cliImport(outFile(`fail-${n}.xml`), b, b.m); o.after = before(); return o; });
            } else {
                const ser = (path_, title, more = '') => (v) => v.replace(/<\/publication>/, `<series>${title ? `<title locale="en">${title}</title>` : ''}<path>${path_}</path>${more}</series></publication>`);
                K.fact('series before', K.sections(b));
                await im('a series it lacks', file('serzzz', one('Mink in zzz', ser('zzz', 'Zed Series', '<sequence>4</sequence>'))), 'serzzz'); K.fact('series after', K.sections(b));
                await im('the same series, now there', file('serzzz2', one('Mink again', ser('zzz', 'Another Title'))), 'serzzz2'); K.fact('series after the second', K.sections(b));
                await im('a series with no title', file('sernot', one('Mink untitled', ser('untitled', ''))), 'sernot'); K.fact('series after the third', K.sections(b));
                await S.step('the Series tab', async () => { await S.go(K.cu(b, '/management/settings/context')); await page.getByRole('tab', {name: 'Series', exact: true}).click(); await S.settle(1500); return flat((await S.snap('series-tab')).text.main, 500); });
            }
        } finally { K.fact('errors', S.errors); await S.close(); }
    },

    async roles(app, K) {
        const {L, isOJS, isOMP, isOPS} = K; const custom = (n, name) => ({key: n, level: 'author', name, abbrev: name.slice(0, 3).toUpperCase()});
        const a = await K.context('pa', {customRoles: [custom('quokka', 'Quokka Wrangler'), ...(isOPS ? [custom('transl', 'Translator')] : [])]}); const b = await K.context('pb', isOPS ? {customRoles: [custom('transl', 'Translator')]} : {});
        note(`[${app.name}] part roles: ${a.t} (source, role "Quokka Wrangler"), ${b.t} (target)`);
        const orcid = {author: {orcid: 'https://orcid.org/0000-0002-1825-0097', orcidIsVerified: false}};
        const two = await K.sub(a, 't', 'Two known roles', orcid); const q = await K.sub(a, 'q', 'With a wrangler', {});
        const C = require('../../U41-stable-3_5_0/K2/lib.js').make(app, 'roles-contributor'); const V = await C.session(a.m, a); const S = V; const F = {}; const names = {};
        const read = async (W, c, id, who) => { await W.list({c, id}); const o = {rows: await W.rows()}; for (const w of who) { const d = await W.edit(w === 'Lovelace' ? /Lovelace|Countess/ : w); /* the list shows the preferred public name */ o[w] = await W.values(d); await W.snap(`values-${c === a ? 'source' : 'copy'}-${w}`); await W.shut(); } return o; };
        const stored = (c, id) => sql(app, `select x.seq || ' role ' || coalesce((select setting_value from user_group_settings g where g.user_group_id=x.user_group_id and g.setting_name='name' and g.locale='en'), 'none') || ' browse ' || x.include_in_browse || ' email ' || coalesce(x.email, 'null') || ' ' || coalesce((select string_agg(setting_name || '=' || left(coalesce(setting_value, ''), 60), '; ' order by setting_name) from author_settings s where s.author_id=x.author_id), '') from authors x join submissions y on y.current_publication_id=x.publication_id where y.submission_id=${id} order by x.seq, x.author_id`).split('\n');
        const B = await K.session(a.m, a); const {page, x: X} = B;
        try {
            await B.step('contributors on the source', async () => {
                const o = {}; await V.list({c: a, id: two.id});
                const d = await V.edit('Lovelace'); o.roles = (await V.read(d)).fields.filter((f) => /role/i.test(f.label)); await V.shut();
                o.ada = await V.put('Lovelace', {country: 'CA', preferred: 'A. Countess', url: 'https://ada.example.org', affiliation: 'Analytical College', bio: 'Wrote the first programme.'});
                o.tora = await V.put(null, {given: 'Tora', family: 'Translates', email: 'tora@mail.test', country: 'NO', role: 'Translator'});
                if (isOMP) o.chap = await V.put(null, {given: 'Chap', family: 'Terson', email: 'chap@mail.test', country: 'DK', role: 'Chapter Author'});
                await V.list({c: a, id: two.id}); const e = await V.edit('Translates'); const box = e.locator('input[type=checkbox][name="includeInBrowse"], .pkpFormField input[type=checkbox]').first(); o.browseBox = await box.isChecked().catch(() => null); await box.uncheck().catch((x) => { o.uncheck = flat(x.message, 200); }); o.browseSave = await V.save('browse-unticked');
                await V.list({c: a, id: q.id}); o.quinn = await V.put(null, {given: 'Quinn', family: 'Wrangles', email: 'quinn@mail.test', country: 'AU', role: 'Quokka Wrangler'});
                for (const v of Object.keys(o)) if (o[v] && o[v].body) o[v] = {open: o[v].open, sent: o[v].sent};
                return o;
            });
            const who = ['Lovelace', 'Translates', ...(isOMP ? ['Terson'] : [])];
            await B.step('the source read', async () => ({screen: await read(V, a, two.id, who), stored: stored(a, two.id)}));
            await B.step('export both', async () => { const e = await X.export(a, [two.id], 'two'), f = await X.export(a, [q.id], 'quokka'); F.two = e.file; F.q = f.file; return {two: e.text, q: f.text, authors: (K.read(e.file).match(/<author [\s\S]*?<\/author>/g) || []).map((v) => flat(v, 700))}; });
            await B.as(b.m, b); await V.close(); const W = await C.session(b.m, b);
            try {
                await B.step('the known roles imported', async () => X.import(b, F.two, 'two')); const id = Number((K.rows(b).pop() || '').split(' ')[0]);
                await B.step('the copy read', async () => ({id, screen: await read(W, b, id, who), stored: stored(b, id)}));
                await B.step('a role it lacks', async () => X.import(b, F.q, 'quokka-refused'));
                await B.step('the Dashboard after the refusal', async () => { const o = await B.view(b, 'active'); await B.snap('after-role-refusal'); return o; });
                await B.step('the role made on "Roles"', async () => {
                    const P = require('../../../pages/RolesConfigurationPages.js'); await B.go(K.cu(b, '/management/settings/access')); await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await page.locator('#roleGridContainer tr.gridRow').first().waitFor({timeout: T}); await B.settle(800);
                    await page.locator('#roleGridContainer').getByRole('link', {name: 'Create New Role', exact: true}).click(); const f = page.locator('form#userGroupForm'); await f.locator('input[name="name[en]"]').waitFor({timeout: T}); await B.settle(800);
                    const level = f.locator('select[name="roleId"]'); const opts = (await level.locator('option').allInnerTexts()).map((v) => v.trim()); await level.selectOption({label: 'Author'}); await f.locator('input[name="name[en]"]').fill('Quokka Wrangler'); await f.locator('input[name="abbrev[en]"]').fill('QW'); await B.settle(500); await B.snap('role-window');
                    await f.getByRole('button', {name: 'OK', exact: true}).click(); await B.settle(2000); const s = await B.snap('role-made'); void P; return {levels: opts, notices: s.said, listed: (await page.locator('#roleGridContainer tr.gridRow').allInnerTexts()).filter((v) => /Quokka/.test(v)).map((v) => flat(v, 100))};
                });
                await B.step('the same file once the role is there', async () => X.import(b, F.q, 'quokka-taken'));
                await B.step('the wrangler in the copy', async () => { const qid = Number((K.rows(b).pop() || '').split(' ')[0]); return {id: qid, screen: await read(W, b, qid, ['Wrangles']), stored: stored(b, qid)}; });
            } finally { await W.close(); }
        } finally { K.fact('errors', B.errors.concat(V.errors)); void names; void S; void L; void isOJS; await B.close(); }
    },

    async zero(app, K) {
        const {L, isOJS, isOMP} = K; if (isOMP) { K.fact('skipped', 'a press has series, not sections'); return; }
        const {SectionsTab} = require('../../../pages/SectionsPages.js');
        const def = isOJS ? {abbrev: 'ART', title: 'Articles', wordCount: 0} : {abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0};
        const a = await K.context('za', {sections: [def, {abbrev: 'ZER', title: 'Zero Notes', ...(isOJS ? {} : {path: 'zero'}), wordCount: 0}, ...(isOJS ? [{abbrev: 'ESS', title: 'Essays', wordCount: 0}] : [])], ...(isOJS ? {issues: [{...I7, published: true}, {volume: 8, number: 1, year: 2026, published: true}]} : {})});
        const b = await K.context('zb', {sections: [def]}); note(`[${app.name}] part zero: ${a.t} (source), ${b.t} (target)`);
        const z = await K.sub(a, 'z', 'Zero item', {...K.publishedSpec(I7), section: 'ZER'}); const ess = isOJS ? await K.sub(a, 'e', 'Essay item', {...K.publishedSpec({volume: 8, number: 1, year: 2026}), section: 'ESS'}) : null;
        const S = await K.session(a.m, a); const {page, x: X} = S; const F = {};
        const edit = async (c, title, values) => { const st = new SectionsTab(page, c.t, {locale: 'en'}); await page.goto('about:blank'); await page.goto(app.url(st.url())); await st.openTab(); const w = await st.openEdit(title); for (const [n, v] of Object.entries(values)) await w.box(n).fill(v); await S.snap(`section-${title.replace(/\W+/g, '-')}`); await w.saveButton().click(); await S.settle(2000); const s = await S.snap(`section-${title.replace(/\W+/g, '-')}-saved`, {png: false}); return {open: await w.form().isVisible().catch(() => false), notices: s.said}; };
        try {
            await S.step('"0" typed as the abbreviation', async () => ({save: await edit(a, 'Zero Notes', {'abbrev[en]': '0'}), sections: K.sections(a)}));
            await S.step('export its item', async () => { const e = await X.export(a, [z.id], 'zero'); F.zero = e.file; await S.snap('zero-export'); return {text: e.text, ref: (K.read(e.file).match(/section_ref="[^"]*"/g) || [])}; });
            await S.step('into the same journal', async () => X.import(a, F.zero, 'zero-same'));
            if (isOJS) { await S.step('type words on Essays', async () => ({save: await edit(a, 'Essays', {'identifyType[en]': 'Zymurgy Digest'}), sections: K.sections(a)})); for (const [n, v] of [['zero-issue', 'Vol. 7 No. 1 (2026)'], ['essay-issue', 'Vol. 8 No. 1 (2026)']]) await S.step(`export ${n}`, async () => { const e = await X.exportIssue(a, v, n); F[n] = e.file; const t = K.read(e.file); return {text: e.text, sections: (t.match(/<section\s[\s\S]*?<\/section>/g) || []).map((m) => flat(m, 500)), words: /Zymurgy/.test(t)}; }); }
            await S.as(b.m, b);
            await S.step('into another', async () => X.import(b, F.zero, 'zero-other'));
            if (!isOJS) return;
            const at = () => ({issues: K.issues(b), sections: K.sections(b)}); const im = (key, f, name) => S.step(key, async () => { const before = at(); const r = await X.import(b, f, name); return {...r, before, after: at()}; });
            await im('the issue file with the "0" article', F['zero-issue'], 'zero-issue');
            const xml = (vol, inner, article = '<articles></articles>') => `<?xml version="1.0" encoding="utf-8"?>\n<issue xmlns="http://pkp.sfu.ca" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" published="0" current="0" access_status="1" xsi:schemaLocation="http://pkp.sfu.ca native.xsd">\n<issue_identification><volume>${vol}</volume><number>1</number><year>2026</year></issue_identification>\n<sections><section ref="S${vol}" seq="0" editor_restricted="0" meta_indexed="1" meta_reviewed="1" abstracts_not_required="0" hide_title="0" hide_author="0" abstract_word_count="0">${inner}</section></sections>\n${article}</issue>\n`;
            for (const [key, vol, inner] of [['a new section: title and abbreviation', 93, '<abbrev locale="en">NEW</abbrev><title locale="en">New Notes</title>'], ['a new section: title alone', 91, '<title locale="en">Field Notes</title>'], ['a new section: abbreviation alone', 94, '<abbrev locale="en">NOT</abbrev>'], ['a new section: abbreviated "0"', 92, '<abbrev locale="en">0</abbrev><title locale="en">Nil Notes</title>'], ['a title the journal has, no abbreviation', 95, '<title locale="en">Articles</title>'], ['a title the journal has, another abbreviation', 96, '<abbrev locale="en">OTH</abbrev><title locale="en">Articles</title>'], ['an abbreviation the journal has, another title', 97, '<abbrev locale="en">ART</abbrev><title locale="en">Other Articles</title>']]) await im(key, K.write(`issue-${vol}.xml`, xml(vol, inner)), `issue-${vol}`);
            await S.step('the command line', async () => ({out: K.cliImport(outFile('zero-issue-91.xml'), b, b.m), after: at()}));
            await S.step('the Sections and Issues screens', async () => { const st = new SectionsTab(page, b.t, {locale: 'en'}); await page.goto('about:blank'); await page.goto(app.url(st.url())); await st.openTab(); const s = flat((await S.snap('sections-after')).text.main, 400); await S.go(K.cu(b, '/manageIssues')); await S.settle(1500); return {sections: s, future: flat((await S.snap('issues-after')).text.main, 500)}; });
            await S.step('the way round: "0" made in the importing journal first', async () => { const st = new SectionsTab(page, b.t, {locale: 'en'}); await page.goto('about:blank'); await page.goto(app.url(st.url())); await st.openTab(); const w = await st.openAdd(); await w.box('title[en]').fill('Zero Notes'); await w.box('abbrev[en]').fill('0'); await w.saveButton().click(); await S.settle(2000); await S.snap('zero-made'); const before = at(); const r = await X.import(b, F['zero-issue'], 'zero-issue-second'); return {...r, before, after: at()}; });
            await im('the same issue file, its article naming "0" by hand, the section there', K.write('issue-0ref.xml', K.read(F['zero-issue']).replace(/section_ref=""/g, 'section_ref="0"')), 'zero-issue-ref');
            const oai = async (c) => { const t = await (await page.request.get(app.url(`/index.php/${c.t}/oai?verb=ListRecords&metadataPrefix=oai_dc`))).text(); return [...t.matchAll(/<record>[\s\S]*?<\/record>/g)].map((m) => `${(m[0].match(/<dc:title[^>]*>([^<]*)/) || [])[1]}: ${[...m[0].matchAll(/<dc:type[^>]*>([^<]*)/g)].map((v) => v[1]).join(' | ')}`); };
            await im('the issue of Essays', F['essay-issue'], 'essay-issue');
            await S.step('the type words in the copy', async () => { const st = new SectionsTab(page, b.t, {locale: 'en'}); await page.goto('about:blank'); await page.goto(app.url(st.url())); await st.openTab(); const w = await st.openEdit('Essays'); const box = await w.box('identifyType[en]').inputValue(); await S.snap('essays-copy'); return {box, source: await oai(a), copy: await oai(b)}; });
            void ess;
        } finally { K.fact('errors', S.errors); await S.close(); }
    },

    async who(app, K) {
        const {isOPS} = K; const a = await K.context('wa', {users: isOPS ? ['m', 'a'] : ['m', 'e', 'p', 'a']}); const k = await K.sub(a, 'k', 'Kestrel for all', K.plainFiles); note(`[${app.name}] part who: ${a.t}`);
        const S = await K.session(a.m, a); const {x: X} = S; let f = null;
        try {
            await S.step('export', async () => { const e = await X.export(a, [k.id], 'who'); f = e.file; return e.text; });
            for (const u of ['admin', `${a.t}m`, ...(isOPS ? [] : [`${a.t}e`, `${a.t}p`])]) await S.step(`import as ${u.replace(a.t, '…')}`, async () => { await S.as(u, a); await X.openFromMenu(a); return {tabs: await X.tabs(), box: await X.box(), ...(await X.import(a, f, `who-${u.replace(a.t, '')}`, {open: false}))}; });
        } finally { K.fact('errors', S.errors); await S.close(); }
    },

    async more(app, K) {
        const {L, isOJS, isOMP, isOPS} = K; const pid = {enablePublisherId: ['publication'], enableDois: true, doiPrefix: '10.1234', enabledDoiTypes: ['publication']};
        const a = await K.context('ma', {...(isOJS ? {issues: [{...I7, published: true}]} : {})}); const b = await K.context('mb'); const d = await K.context('mc', pid);
        note(`[${app.name}] part more: ${a.t} (source), ${b.t} (target), ${d.t} (identifiers on)`);
        const S = await K.session(a.m, a); const {page, x: X} = S; const F = {};
        const pub = await K.sub(a, 'p', 'Heron for the public', K.publishedSpec(I7)); const acc = isOPS ? null : await K.sub(a, 'f', 'Filed and accepted', K.plainFiles);
        try {
            await S.step('export the published one', async () => { const e = await X.export(a, [pub.id], 'public'); F.pub = e.file; const t = K.read(e.file); return {text: e.text, ids: (t.match(/<id [^>]*>[^<]*<\/id>/g) || [])}; });
            // ---- identifiers typed into the file, as an export that has them writes them
            await S.as(d.m, d);
            await S.step('a file with a DOI and a Publisher ID', async () => {
                const t = K.read(F.pub).replace(/(<(?:pkp)?publication\b[^>]*>\s*<id type="internal"[^>]*>\d+<\/id>)/, `$1\n<id type="public" advice="update">pid-${d.t}</id>\n<id type="doi" advice="update">10.1234/${d.t}</id>`); const f = K.write('ids.xml', t); const r = await X.import(d, f, 'ids'); const id = Number((K.rows(d).pop() || '').split(' ')[0]);
                const o = {...r, stored: sql(app, `select coalesce((select doi from dois x where x.doi_id=p.doi_id), 'none') || ' / ' || coalesce((select setting_value from publication_settings s where s.publication_id=p.publication_id and s.setting_name='pub-id::publisher-id'), 'none') from publications p where p.submission_id=${id}`)};
                const w = await S.workflow(d, id, 'Metadata', 'ids-copy').catch((e) => ({text: flat(e.message, 200)})); o.identifiers = w.text; o.boxes = await page.getByRole('dialog').locator('input[type=text]:visible').evaluateAll((e) => e.map((x) => `${x.name}=${x.value}`)).catch(() => []);
                await S.go(K.cu(d, '/dois')); await S.settle(2000); o.dois = flat((await S.snap('ids-dois')).text.main, 600); return o;
            });
            // ---- a publication with no <id type="internal"> (pkp-lib#12729)
            await S.as(b.m, b);
            await S.step('a publication with no internal id', async () => {
                const t = K.read(F.pub).replace(/(<(?:pkp)?publication\b[^>]*>)\s*<id type="internal"[^>]*>\d+<\/id>/, '$1'); const f = K.write('noid.xml', t); const before = S.errors.length; const r = await X.import(b, f, 'noid');
                const o = {changed: t !== K.read(F.pub), ...r, listedAs: sql(app, `select submission_id || ' current ' || coalesce(current_publication_id::text, 'none') from submissions where context_id=${b.id}`)};
                o.exportList = await (async () => { await X.open(b); await X.tab(L.exportTab).click(); await S.settle(2500); return flat((await S.snap('noid-export-list')).text.main, 400); })().catch((e) => flat(e.message, 200));
                o.active = await S.view(b, 'active').catch((e) => flat(e.message, 200)); o.published = await S.view(b, 'published').catch((e) => flat(e.message, 200)); await S.snap('noid-dashboard');
                o.pages = {}; const iss = isOJS ? sql(app, `select issue_id from issues where journal_id=${b.id} order by issue_id desc limit 1`) : null;
                for (const [k, u] of [['home', ''], ...(isOJS ? [['issue', `/issue/view/${iss}`]] : isOMP ? [['catalog', '/catalog']] : [['archives', '/preprints']])]) { const st = await S.go(K.cu(b, u)); o.pages[k] = {status: st, text: flat((await S.snap(`noid-${k}`)).text.main || (await page.locator('body').innerText().catch(() => '')), 200)}; }
                o.errors = S.errors.slice(before); return o;
            });
            if (isOJS) await S.step('an article whose issue shows its title alone', async () => {
                const {IssuesAdmin} = require('../../../pages/IssuesPages.js'); await S.as(a.m, a); const ia = new IssuesAdmin(page, a.t, {locale: 'en'}); const o = {}; await page.goto('about:blank'); await page.goto(app.url(`/index.php/${a.t}/en/manageIssues`)); await ia.showTab('Back Issues'); await S.settle(800);
                const w = await ia.openManagement('Back Issues', 'Vol. 7 No. 1 (2026)'); const f0 = await w.openData(); const f = f0 && f0.setShowBoxes ? f0 : w.dataForm || w.form; await f.setShowBoxes({Volume: false, Number: false, Year: false, Title: true}); await f.titleBox().fill('Special Owls'); await S.snap('titled-issue-form'); await f.form.getByRole('button', {name: 'Save', exact: true}).click(); await S.settle(2500); await S.go(app.url(`/index.php/${a.t}/en/manageIssues`)); await page.getByRole('tab', {name: 'Back Issues'}).click(); await S.settle(1500); o.source = flat((await S.snap('titled-issue-source')).text.main, 300);
                const e = await X.export(a, [pub.id], 'titled'); o.identification = flat((K.read(e.file).match(/<issue_identification>[\s\S]*?<\/issue_identification>/) || [])[0] || 'none', 300); const t = await K.context('me'); await S.as(t.m, t); o.import = await X.import(t, e.file, 'titled'); o.issues = K.issues(t); o.stored = sql(app, `select s.setting_name || '=' || s.setting_value from issue_settings s join issues i on i.issue_id=s.issue_id where i.journal_id=${t.id} and s.setting_name='title'`); await S.go(K.cu(t, '/manageIssues')); await S.settle(1500); o.target = flat((await S.snap('titled-issue-target')).text.main, 300);
                const id = Number((K.rows(t).pop() || '').split(' ')[0]); o.issuePage = await S.workflow(t, id, 'Issue', 'titled-issue-page').catch((x) => flat(x.message, 200)); await S.go(K.cu(t, `/article/view/${id}`)); o.article = flat((await S.snap('titled-article')).text.main, 400); return o;
            });
            if (isOJS) await S.step('an issue file whose section has no word count', async () => {
                await S.as(d.m, d); const xml = (vol, wc) => `<?xml version="1.0" encoding="utf-8"?>\n<issue xmlns="http://pkp.sfu.ca" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" published="0" current="0" access_status="1" xsi:schemaLocation="http://pkp.sfu.ca native.xsd">\n<issue_identification><volume>${vol}</volume><number>1</number><year>2026</year></issue_identification>\n<sections><section ref="WC${vol}" seq="0" editor_restricted="0" meta_indexed="1" meta_reviewed="1" abstracts_not_required="0" hide_title="0" hide_author="0"${wc}><abbrev locale="en">WC${vol}</abbrev><title locale="en">Words ${vol}</title></section></sections>\n<articles></articles>\n</issue>\n`;
                const o = {}; for (const [k, v, wc] of [['with it', 81, ' abstract_word_count="0"'], ['without it', 82, '']]) { const f = K.write(`words-${v}.xml`, xml(v, wc)); o[k] = {...(await X.import(d, f, `words-${v}`)), issues: K.issues(d), sections: K.sections(d)}; } return o;
            });
            // ---- a file a decision copied to a later stage (pkp-lib#12276)
            if (!isOPS) {
                await S.as(a.m, a); const files = (id) => sql(app, `select submission_file_id || ' stage ' || file_stage || ' source ' || coalesce(source_submission_file_id::text, 'none') from submission_files where submission_id=${id} order by 1`).split('\n').filter(Boolean);
                await S.step('"Accept and Skip Review", the file left ticked', async () => {
                    await S.workflow(a, acc.id, null, 'accept-before'); const o = {steps: []}; await page.getByRole('button', {name: 'Accept and Skip Review', exact: true}).first().click(); await S.settle(2500);
                    for (let i = 0; i < 6; i++) { let hit = null; for (const n of ['Record Decision', 'Skip this email', 'Continue']) { const x = page.getByRole('button', {name: n, exact: true}).first(); if (await x.isVisible().catch(() => false)) { hit = [n, x]; break; } } if (!hit) break; if (hit[0] === 'Record Decision') await S.snap('accept-files'); o.steps.push(hit[0]); await hit[1].click(); await S.settle(2500); if (hit[0] === 'Record Decision') break; }
                    await S.snap('accept-done'); o.files = files(acc.id); return o;
                });
                await S.step('its export', async () => { const e = await X.export(a, [acc.id], 'accepted'); F.acc = e.file; return {text: e.text, source: (K.read(e.file).match(/source_submission_file_id="\d+"/g) || [])}; });
                await S.step('imported while the original file is there', async () => { await S.as(b.m, b); const c0 = K.rows(d).length; void c0; return X.import(b, F.acc, 'accepted-1'); });
                await S.step('the original file deleted at Submission', async () => {
                    await S.as(a.m, a); await S.workflow(a, acc.id, 'Submission', 'delete-before'); const row = page.getByRole('dialog').getByRole('row').filter({hasText: 'article.pdf'}).first(); await row.getByRole('button', {name: /More Actions/}).first().click(); await S.settle(500); await page.getByRole('menuitem', {name: 'Delete', exact: true}).first().click(); await S.settle(1000); await page.getByRole('dialog').last().getByRole('button', {name: /^(OK|Yes|Delete)$/}).first().click(); await S.settle(2500); await S.snap('delete-after'); return files(acc.id);
                });
                await S.step('imported once the original file is gone', async () => { await S.as(b.m, b); return X.import(b, F.acc, 'accepted-2'); });
            }
        } finally { K.fact('errors', S.errors); await S.close(); }
    },

    async size(app, K) {
        const {isOMP} = K; if (!isOMP) { K.fact('skipped', 'the sizes A25 names are a press\'s'); return; }
        const all = K.exportDataset(18); if (!all) { K.fact('skipped', 'no dataset 1 of the version on this machine'); return; }
        const b = await K.context('sz', {customRoles: []}).catch(() => K.context('sy')); note(`[${app.name}] part size: ${b.t}`); const S = await K.session(b.m, b); const {x: X} = S; const mb = (f) => `${fs.statSync(f).size} bytes, ${(fs.statSync(f).size / MB).toFixed(2)} MB`;
        try {
            K.fact('the default dataset\'s 18 books, exported by the command line', {size: mb(all), books: K.blocks(K.read(all)).length});
            await S.step('imported twice', async () => { const o = {first: await X.import(b, all, 'size-1')}; o.second = await X.import(b, all, 'size-2'); o.count = K.count(b); return o; });
            await S.step('the 36 books exported, and the file chosen on "Import"', async () => { const e = await X.export(b, K.rows(b).map((v) => Number(v.split(' ')[0])), 'twice'); await X.open(b); const c = await X.choose(e.file); await S.snap('size-over'); return {size: mb(e.file), text: e.text, choose: c, press: await X.press()}; });
        } finally { K.fact('errors', S.errors); await S.close(); }
    },

    async boxes(app, K) {
        const {isOJS, isOMP, isOPS} = K; const W = require('../../../../../../../shared/playwright/checks/issues/upload-file-out-of-keyboard-reach/lib.js'); 
        const c = await K.context('bo', {users: isOPS ? ['m', 'a'] : ['m', 'a', 'r'], ...(isOMP ? {series: [{path: 'birds', title: 'Bird Series'}]} : {})}); note(`[${app.name}] part boxes: ${c.t}`);
        const prod = await K.sub(c, 'p', 'In production', isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']});
        const rev = isOPS ? null : await K.sub(c, 'r', 'Under review', {reviewRounds: [{files: [{file: 'article.pdf'}], reviewers: [{username: `${c.t}r`, status: 'accepted'}]}]});
        const back = isOPS ? null : await K.sub(c, 'v', 'Revisions wanted', {reviewRounds: [{files: [{file: 'article.pdf'}]}], decisions: ['sendExternalReview', 'requestRevisions']});
        const big = outFile('boxes-3mb.pdf'); { const fd = fs.openSync(big, 'w'); fs.ftruncateSync(fd, 3 * MB); fs.closeSync(fd); } const bigPng = outFile('boxes-3mb.png'); fs.copyFileSync(big, bigPng);
        const S = await K.session(c.m, c); const {page, x: X} = S; void X;
        /** One upload box (an older window or tab): a Tab round, then the 3 MB file. `choose` picks the component first. */
        const legacy = async (scope, name, file = big) => {
            const root = page.locator(scope).last(); const box = root.locator('.pkp_controller_fileUpload').last(); await box.waitFor({state: 'attached', timeout: T}); await S.settle(900);
            const sel = root.locator('select[name="genreId"]:visible').first(); let chosen = null; if (await sel.count()) { const v = await sel.locator('option').evaluateAll((o) => (o.find((e) => e.value && !/^Select/i.test(e.text.trim())) || {}).value); if (v) { await sel.selectOption(v); chosen = v; await S.settle(600); } await sel.focus(); } else await page.keyboard.press('Tab');
            const from = await W.focused(page, 'html'); const round = await W.tabRound(page, 45); const back_ = []; for (let i = 0; i < 20; i++) { await page.keyboard.press('Shift+Tab'); back_.push(await W.focused(page, 'html')); }
            await S.snap(`${name}-box`); let sent = false; const on = (r) => { if (r.method() === 'POST' && /upload/i.test(r.url())) sent = true; }; page.on('request', on);
            await box.locator('input[type=file]').first().setInputFiles(file); await S.settle(2500); page.off('request', on); const s = await S.snap(`${name}-3mb`);
            const err = box.locator('.pkpUploaderError'); return {chosen, startsOn: W.describe(from), round: round.stops.slice(0, 14), reached: round.reachedUploadFile || back_.some((v) => v.uploadButton || v.fileInput), tabindex: await box.locator('.pkp_uploader_button:visible').first().getAttribute('tabindex').catch(() => null), over: {says: flat(await err.innerText().catch(() => null), 200), box: flat(await box.innerText(), 260), sent, notices: s.said}};
        };
        const shut = async () => { await page.goto('about:blank'); };
        try {
            K.fact('seed', {c: c.t, prod: prod.id, rev: rev && rev.id, back: back && back.id});
            const wizard = 'div[id^="fileUploadWizard"]';
            if (!isOMP) await S.step('galley window', async () => { await S.workflow(c, prod.id, 'Galleys', 'galleys'); await page.getByRole('dialog').getByRole('button', {name: /^Add Galley$/i}).first().click(); const f = page.locator('input[name^="label"]:visible').first(); await f.waitFor({timeout: T}); await S.settle(600); await f.fill('PDF'); await page.locator('form').filter({has: page.locator('input[name^="label"]')}).getByRole('button', {name: 'Save', exact: true}).last().click(); await page.locator(wizard).last().waitFor({timeout: T}); const r = await legacy(wizard, 'galley'); await shut(); return r; });
            if (!isOPS) await S.step('"Production Ready Files" window', async () => { await S.workflow(c, prod.id, null, 'production'); const h = page.getByRole('dialog').getByRole('heading', {name: 'Production Ready Files', exact: true}).first(); await h.locator('xpath=following::button[normalize-space()="Upload" or normalize-space()="Upload/Select Files"][1]').click(); await page.locator(wizard).last().waitFor({timeout: T}); const r = await legacy(wizard, 'production-ready'); await shut(); return r; });
            await S.step('library "Add a file"', async () => { const P = require('../../../pages/LibraryPages.js'); const t = new P.PublisherLibraryTab(page, c.t, {ojs: 'Publisher Library', omp: 'Press Library', ops: 'Preprint Server Library'}[app.name]); await page.goto(app.url(`/index.php/${c.t}/en/management/settings/workflow`)); await S.settle(500); await t.select(); const w = await t.list().openAdd(); void w; const r = await legacy('[role="dialog"]:has(input[name^="libraryFileName"])', 'library'); await shut(); return r; });
            if (!isOPS) await S.step('Users XML Plugin import', async () => { await S.go(K.cu(c, '/management/importexport/plugin/UserImportExportPlugin')); const r = await legacy('#import-tab', 'users-xml'); await shut(); return r; });
            await S.step('profile picture', async () => { await S.go(K.cu(c, '/user/profile')); await page.getByRole('tab', {name: 'Public', exact: true}).click(); await S.settle(1500); const r = await legacy('form#publicProfileForm', 'profile', bigPng); await shut(); return r; });
            if (isOMP) await S.step('series window', async () => { const t = W.seriesTab(page, app); void t; const {SectionsTab} = require('../../../pages/SectionsPages.js'); const st = new SectionsTab(page, c.t, {tab: 'Series', addLabel: 'Add Series', locale: 'en'}); await page.goto('about:blank'); await page.goto(app.url(st.url())); await st.openTab(); await st.openAdd(); const r = await legacy('#seriesForm', 'series', bigPng); await shut(); return r; });
            await S.step('the settings\' logo box', async () => { await S.go(K.cu(c, '/management/settings/website#appearance/appearance-setup')); await S.settle(1500); const b = page.locator('[id="appearanceSetup-pageHeaderLogoImage-clickable-en"]'); if (!(await b.isVisible().catch(() => false))) for (const n of ['Appearance', 'Setup']) { await page.getByRole('tab', {name: n, exact: true}).locator('visible=true').last().click(); await S.settle(900); } await S.snap('logo-before', {png: false}); const fc = page.waitForEvent('filechooser', {timeout: T}); await b.click(); await (await fc).setFiles(bigPng); await S.settle(1800); const s = await S.snap('logo-3mb'); return {field: flat(await page.locator('.pkpFormField--upload').filter({has: page.locator('[id="appearanceSetup-pageHeaderLogoImage-control-en"]')}).first().innerText(), 400), notices: s.said}; });
            await S.step('plugin upload, as the Site Administrator', async () => { await S.as('admin', c); const {PluginsTab} = require('../../../pages/PluginsPages.js'); void PluginsTab; await S.go(K.cu(c, '/management/settings/website#plugins')); await S.settle(1500); const link = page.getByRole('link', {name: 'Upload A New Plugin', exact: true}).first(); if (!(await link.count())) { await S.snap('plugins-no-upload'); return 'no link'; } await link.click(); await page.locator('form#uploadPluginForm').waitFor({timeout: T}); const r = await legacy('form#uploadPluginForm', 'plugin'); await shut(); return r; });
            if (!isOPS) await S.step('the reviewer\'s "Upload File"', async () => {
                await S.as(`${c.t}r`, c); const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js'); const w = new ReviewWizardPage(page, c.t); await page.goto(app.url(`/index.php/${c.t}/en/reviewer/submission/${rev.id}`)); await S.settle(1500);
                for (let i = 0; i < 3 && !(await page.locator('#reviewAttachmentsGridContainer').isVisible().catch(() => false)); i++) { const e = page.getByRole('button', {name: /^(Save and continue|Accept Review.*|Continue to Step #\d)$/}).first(); if (await e.isVisible().catch(() => false)) await e.click(); await S.settle(2200); }
                await S.snap('reviewer-step3'); await w.openReviewerUploadWizard(); const r = await legacy(wizard, 'reviewer'); await shut(); return r;
            });
            if (!isOPS) await S.step('the author\'s revision', async () => {
                await S.as(`${c.t}a`, c); await S.go(K.cu(c, `/dashboard/mySubmissions?workflowSubmissionId=${back.id}`)); await S.settle(2000); await S.snap('author-view'); await page.getByRole('dialog').getByRole('button', {name: /^Upload (revisions|File)$/i}).first().click(); await page.locator(wizard).last().waitFor({timeout: T}); const r = await legacy(wizard, 'revision'); await shut(); return r;
            });
            await S.step('a new submission', async () => {
                await S.as(`${c.t}a`, c); const draft = await K.sub(c, 'n', 'New one', {submitted: false}); await S.go(K.cu(c, `/submission?id=${draft.id}`)); await page.locator('.submissionWizard__footer').waitFor({timeout: T}); await S.settle(1000);
                const add = isOPS ? page.getByRole('link', {name: /^Add (File|Galley)$/i}).first() : page.getByRole('button', {name: 'Add File', exact: true}).first();
                if (!(await add.isVisible().catch(() => false))) { await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}).click(); await S.settle(1500); } await add.waitFor({timeout: T}); await S.snap('wizard-files');
                await page.locator('body').click({position: {x: 5, y: 5}}); let stop = 0; for (let i = 1; i <= 90 && !stop; i++) { await page.keyboard.press('Tab'); if (/^Add (File|Galley)$/i.test(await page.evaluate(() => (document.activeElement.innerText || '').trim()))) stop = i; }
                if (isOPS) { await add.click(); const f = page.locator('#preprintGalleyForm input[name="label"], input[name^="label"]:visible').first(); await f.waitFor({timeout: T}); await S.settle(500); await f.fill('PDF'); await page.locator('form').filter({has: page.locator('input[name^="label"]')}).getByRole('button', {name: 'Save', exact: true}).last().click(); await page.locator(wizard).last().waitFor({timeout: T}); return {addFileReached: stop, window: await legacy(wizard, 'wizard-galley')}; }
                const fc = page.waitForEvent('filechooser', {timeout: 6000}).catch(() => null); await page.keyboard.press('Enter'); const chooser = await fc; if (chooser) await chooser.setFiles(big); else await page.locator('input.dz-hidden-input').first().setInputFiles(big); await S.settle(2000); const s = await S.snap('wizard-3mb');
                return {addFileReached: stop, enterOpensPicker: !!chooser, row: flat(await page.locator('.listPanel__item').allInnerTexts().then((v) => v.join(' / ')), 400), notices: s.said};
            });
        } finally { fs.rmSync(big, {force: true}); fs.rmSync(bigPng, {force: true}); K.fact('errors', S.errors); await S.close(); }
    },
};

forEachApp(async (app) => {
    if (!PARTS[PART]) throw new Error(`no part ${PART}: ${Object.keys(PARTS).join(', ')}`);
    await PARTS[PART](app, make(app, PART));
});
void signOut; void idle; void apiAs; void LINE;
