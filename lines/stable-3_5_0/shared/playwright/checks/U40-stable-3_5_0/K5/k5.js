// U40 "Publication metadata" on stable-3_5_0, claim check chunk K5: "Permissions & Disclosure" (defaults, overrides), what
// publishing fills in, the reset tool, and the French texts of a preprint server, on OJS, OMP and OPS.
// Spec: lines/stable-3_5_0/docs/specs/U40-publication-metadata.md: the Actors rows "Set the journal's default…" and
// "Reset…", Fields & validation ("Permissions & Disclosure page"), Rules 11, 12 and 14, the Side effects bullets on publishing
// and on the reset, the Settings bullet "Show role title in contributor list", register A2, A3, A11, A13, A20, OMP3, OMP4,
// OPS2 and OPS3, notes td17, td18, td19, td22, td23, td31.
// Reads lib.js beside it and, through it, the version's StageParticipantsPages.js; no other script. No assertions: every
// screen is saved with screen() as <part>-<label>-<run>-<app>.json (and .png), what a part read is in
// <part>-facts-<run>-<app>.json; a step that throws leaves a FAILED line, an entry in the part's `failed`, exit code 0.
//
// Re-run, twice (PROBE_RUN=s1, then s2), the version's probe servers up, one PART per call or several:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U40-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 PART=form \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U40-stable-3_5_0/K5/k5.js
// The script takes the slot's shared app lock itself and gives it up between screens every HOLD seconds, so it is NOT
// wrapped in bin/app-lock.sh. Every part seeds its own scratch context, so parts run side by side (bin/par.sh).
// STEP=<regexp> beside one PART runs that part's matching steps alone (its seed step always runs).
//   form     the page before and after the context has a holder and a license: descriptions, "Override", values refused,
//            saved, emptied, two languages, left unsaved; the page as each editorial role finds it
//   fill     what publishing writes: no choice, "Author" with several contributors, "Journal", a custom text, an empty one, an
//            override, no license, a typed date, a second version; the role titles ticked and unticked
//   sched    a scheduled version before and after it goes live (OJS "Publish Issue"; OMP, OPS the routine task)
//   year     (OJS) "Copyright Year" at each basis: the issue's date, no issue date, the article's own date
//   lang     an item submitted in French: the page in both languages, the reader's page, "DC.Rights", MARC21 (OJS)
//   reset    Tools › "Permissions": the texts, Cancel, OK, every kind of item before and after, the log, both year bases, no
//            license, an empty custom statement, publishing after it
//   resetfr  the reset with the holder in one of two languages
//   frui     the interface in French: the page before and after publishing, the Author's banner, the reset tool, the holder a
//            French-speaking editor's publish and reset write
//   roles    who opens Settings › Distribution › "License" and Tools › "Permissions", one account per role
//   made     a context made on "Create Journal" ("Create Press", "Create Preprint Server"): the role boxes, the page, a publish
//   chapter  (OMP) "Default Chapter License URL" on an Edited Volume and a Monograph, and what publishing and the reset do to it
//   wizard   (OPS) a license chosen by the author in the wizard
const L = require('./lib.js');
const {forEachApp, harness, wfRead, sleep, flat, slug, rel, T, launch, signIn, screen, loc, idle, tag, sql} = L;
const {cli} = require('../../../probe');

forEachApp(async (app) => {
    const {FR, PD, CC, fields, isOJS, isOMP, isOPS, RUN, WORD, ROLE, toProd, toCopy, issue1, context, part} = harness(app);
    const FAR = '2031-03-04';
    const names = (t, l) => ({name: {en: `Sea Letters ${l}`, fr_CA: `Lettres de mer ${l}`}});
    const forms = {supportedFormLocales: ['en', 'fr_CA']};
    const RAW = 'https://example.org/license';
    const SECOND = isOPS ? {customRoles: [{key: 'translator', level: 'author', name: 'Translator', abbrev: 'TR'}]} : {};

    // ================================================================================================================= form
    await part('form', async (k) => {
        const {page} = k; let C; const S = {};
        await k.step('seed', async () => {
            C = await context('f', {mgr: ['manager'], alice: ['author'], se: ['sectionEditor'], sn: ['sectionEditor'], ...(isOPS ? {} : {ed: ['editor'], le: ['layoutEditor'], ce: ['copyeditor']})}, {context: {...names(0, 'F'), ...forms}});
            const participants = [C.p('se', 'sectionEditor'), C.p('sn', 'sectionEditor', {canChangeMetadata: false}), ...(isOPS ? [] : [C.p('le', 'layoutEditor')])];
            for (const n of ['A', 'B', 'X']) S[n] = await C.sub(n, {...toProd, participants}); return {t: C.t, S};
        });
        const open = (n, label, o) => k.pd(C, S[n], label, o);
        await k.step('the License tab of a new context', async () => { await k.as(C, 'mgr'); await k.licenseTab(C); const r = await k.licenseRead(); await k.snap('license-new'); return r; });
        await k.step('nothing chosen', async () => { const o = await open('A', 'none'); o.fr = await k.french(); await k.snap('none-fr'); return o; });
        for (const v of ['not a url', 'example.org/license', 'www.example.org', 'ftp://example.org/x', ' https://example.org/space ', RAW]) await k.step(`license "${v}"`, async () => { await open('B', null, {snap: false}); await k.put('licenseUrl', v); const o = await k.pdSave(); await k.snap(`license-${v}`); o.reloaded = (await open('B', null, {snap: false})).licenseUrl; return o; });
        await k.step('a license stored, the context without one', () => open('B', 'own-license'));
        await k.step('that license emptied', async () => { await k.put('licenseUrl', ''); const o = await k.pdSave(); o.reloaded = await open('B', 'own-license-emptied'); return o; });
        await k.step('settings: Author, CC BY', async () => k.license(C, 'license-by', {holder: 'author', url: CC.BY}));
        await k.step('defaults set', async () => {
            const o = await open('A', 'defaults'); for (const [n, x] of [['Copyright Holder', 'copyrightHolder-en'], ['Copyright Year', 'copyrightYear'], ['License URL', 'licenseUrl']]) { await loc(page, `${PD}: "${n}"`, k.input(x)); await loc(page, `${PD}: "${n}", "Override"`, k.region('primary-items').locator('.pkpFormField').filter({has: page.locator(`input[name="${x}"]`)}).getByRole('button', {name: 'Override', exact: true})); }
            o.fr = await k.french(); await k.snap('defaults-fr'); return o;
        });
        if (isOJS) await k.step('settings: the article\'s date', async () => { const o = {save: await k.license(C, 'license-basis', {basis: 'submission'})}; o.page = await open('A', 'defaults-article-date'); await k.license(C, null, {basis: 'issue'}); return o; });
        await k.step('settings: a raw address', async () => { const o = {save: await k.license(C, 'license-raw', {url: RAW})}; o.page = await open('A', 'defaults-raw'); return o; });
        await k.step('settings: a custom statement in English', async () => { const o = {save: await k.license(C, 'license-custom', {holder: 'other', other: {en: 'Example & Society'}, url: CC.BY})}; o.page = await open('A', 'defaults-custom'); return o; });
        await k.step('settings: a custom statement emptied', async () => { const o = {save: await k.license(C, 'license-custom-empty', {holder: 'other', other: {en: ''}})}; o.page = await open('A', 'defaults-custom-empty'); return o; });
        await k.step('settings: Journal', async () => { const o = {save: await k.license(C, 'license-journal', {holder: 'context'})}; o.page = await open('A', 'defaults-journal'); return o; });
        await k.step('settings: Author again', async () => k.license(C, null, {holder: 'author', url: CC.BY}));
        await k.step('"Override" pressed, nothing typed', async () => { await open('A', null, {snap: false}); const o = {}; for (const n of ['copyrightHolder-en', 'copyrightYear', 'licenseUrl']) o[n] = await k.unlock(n); await k.snap('unlocked'); o.save = await k.pdSave(); o.reloaded = await open('A', 'unlocked-saved'); o.stored = k.stored(S.A); return o; });
        await k.step('three values saved', async () => { await open('A', null, {snap: false}); await k.put('copyrightHolder-en', 'Example Society'); await k.put('copyrightYear', '2019'); await k.put('licenseUrl', CC.NC); const o = await k.pdSave(); await k.snap('overridden-same'); o.reloaded = await open('A', 'overridden'); o.fr = await k.french(); await k.snap('overridden-fr'); o.stored = k.stored(S.A); return o; });
        await k.step('the French holder', async () => { const o = {}; if (await k.input('copyrightHolder-fr_CA').isDisabled()) o.unlocked = await k.unlock('copyrightHolder-fr_CA'); await k.input('copyrightHolder-fr_CA').fill('Société Exemple'); o.save = await k.pdSave(); await open('A', null, {snap: false}); o.reloaded = await k.french(); o.stored = k.stored(S.A); return o; });
        await k.step('emptied', async () => {
            await open('A', null, {snap: false}); await k.french(); for (const n of ['copyrightHolder-en', 'copyrightHolder-fr_CA', 'copyrightYear', 'licenseUrl']) await k.input(n).fill(''); const o = await k.pdSave(); await k.snap('emptied-same'); o.reloaded = await open('A', 'emptied'); o.stored = k.stored(S.A); return o;
        });
        await k.step('a French holder alone', async () => { await open('X', null, {snap: false}); const o = {fr: await k.french()}; await k.unlock('copyrightHolder-fr_CA').catch(() => {}); await k.input('copyrightHolder-fr_CA').fill('Société Exemple'); o.save = await k.pdSave(); o.reloaded = await open('X', 'french-alone'); o.stored = k.stored(S.X); return o; });
        for (const v of ['abcd', '20.5', '-5', '0', '99999', ' 2020 ', '2021']) await k.step(`year "${v}"`, async () => { await open('B', null, {snap: false}); await k.put('copyrightYear', v); const o = await k.pdSave(); await k.snap(`year-${v}`); o.reloaded = (await open('B', null, {snap: false})).copyrightYear; o.stored = k.stored(S.B); return o; });
        await k.step('left unsaved', async () => {
            const o = {}; const m = k.mark(); await open('X', null, {snap: false}); await k.put('copyrightYear', '2011'); await k.press('Title & Abstract'); await sleep(900); await k.snap('left-by-menu'); o.menu = (await wfRead(page)).heading; await k.press(PD); await k.formUp(); o.back = (await k.fields()).copyrightYear;
            await k.unlock('licenseUrl').catch(() => {}); await k.input('licenseUrl').fill(RAW); await k.panel().getByRole('button', {name: 'Close'}).first().click(); await k.wait(900); await k.snap('left-by-close'); o.closed = !(await wfRead(page)).panel; o.reopened = (await open('X', null, {snap: false})).licenseUrl;
            await k.unlock('licenseUrl').catch(() => {}); await k.input('licenseUrl').fill(RAW); await k.input('copyrightYear').click().catch(() => {}); await page.reload(); await k.settle(); await k.okAll(); await k.press(PD); await k.formUp(); o.reloaded = (await k.fields()).licenseUrl; return {...o, ...k.since(m)};
        });
        for (const w of ['se', 'sn', 'ed', 'le', 'ce', 'alice', 'admin']) if (w === 'admin' || !(isOPS && ['ed', 'le', 'ce'].includes(w))) await k.step(`as ${w}`, async () => {
            await k.as(C, w); const r = await open('A', `as-${w}`, {view: w === 'alice' ? 'mySubmissions' : 'editorial'}); if (r.none) return {...r, menu: r.menu && r.menu[WORD]}; r.pressed = await k.unlock('copyrightYear').catch((e) => flat(e.message, 80)); r.saveAfter = (await wfRead(page)).save; return r;
        });
    });

    // ================================================================================================================= fill
    await part('fill', async (k) => {
        const {page} = k; let C; const S = {};
        await k.step('seed', async () => {
            C = await context('p', {mgr: ['manager'], alice: ['author']}, {...SECOND, context: {...names(0, 'P'), ...forms}});
            for (const n of ['N', 'Z', 'P', 'Q', 'U', 'W', 'J', 'V', 'E', 'O', 'Y', 'X']) S[n] = await C.sub(n, toProd); S.D = await C.sub('D', {...toProd, datePublished: '2024-02-03'}); return {t: C.t, S};
        });
        const publish = async (n, label = n) => { const before = await k.pd(C, S[n], `${label}-before`); const p = await k.publish(`${label}-publish`); const o = {before, left: p.left, window: p.window}; await k.press(PD); await k.formUp(); o.same = await k.fields(); o.after = await k.pd(C, S[n], `${label}-after`); o.stored = k.stored(S[n]); o.reader = await k.reader(C, S[n], label); o.french = (await k.reader(C, S[n], null, {lang: 'fr_CA'})).blocks; return o; };
        await k.step('signed in', () => k.as(C, 'mgr'));
        await k.step('nothing chosen, no license', () => publish('N'));
        await k.step('contributors', async () => { const o = {}; for (const [n, l] of [['P', [['Ben', 'Author'], ['Cleo', 'Translator']]], ['Q', [['Cleo', 'Translator'], ['Ben', 'Author']]], ['U', [['Ben', 'Author'], ['Cleo', 'Translator']]], ['W', [['Ben', 'Author'], ['Cleo', 'Translator']]]]) for (const [g, r] of l) o[`${n} ${g}`] = await k.contributor(C, S[n], g, r); return o; });
        await k.step('Author, no license', async () => ({save: await k.license(C, null, {holder: 'author'}), Z: await publish('Z')}));
        await k.step('Author, CC BY', async () => { await k.as(C, 'mgr'); return k.license(C, 'license-author', {holder: 'author', url: CC.BY}); });
        if (isOPS) await k.step('the second role, its box as created', async () => { await k.toRoles(C); const r = await k.openRole('Translator'); await k.snap('role-created'); if (!r.missing) await k.leaveRole(); const o = {arrived: r, before: (await k.pd(C, S.P, 'P-second-unticked'))['copyrightHolder-en']}; o.ticked = await k.showTitle(C, 'Translator', true); return o; });
        await k.step('Alice, Ben; Cleo', () => publish('P')); await k.step('Alice; Cleo; Ben', () => publish('Q'));
        await k.step('one override', async () => { await k.pd(C, S.O, null, {snap: false}); await k.put('copyrightHolder-en', 'Example Society'); const s = await k.pdSave(); return {saved: s.answer, ...(await publish('O'))}; });
        await k.step('all overridden', async () => { await k.pd(C, S.Y, null, {snap: false}); await k.put('copyrightHolder-en', 'Example Society'); await k.put('copyrightYear', '2019'); await k.put('licenseUrl', RAW); const s = await k.pdSave(); return {saved: s.answer, ...(await publish('Y'))}; });
        await k.step('a French holder alone', async () => { await k.as(C, 'mgr'); await k.pd(C, S.X, null, {snap: false}); await k.french(); await k.unlock('copyrightHolder-fr_CA').catch(() => {}); await k.input('copyrightHolder-fr_CA').fill('Société Exemple'); const s = await k.pdSave(); return {saved: s.answer, ...(await publish('X'))}; });
        await k.step('its own date 2024', () => publish('D'));
        await k.step('the box unticked on Author', async () => { const o = {box: await k.showTitle(C, 'Author', false)}; o.U = await publish('U'); o.P = {page: await k.pd(C, S.P, 'P-after-untick'), reader: (await k.reader(C, S.P, null)).blocks}; return o; });
        await k.step('the box unticked on Translator too', async () => ({box: await k.showTitle(C, 'Translator', false), W: await publish('W')}));
        await k.step('Journal', async () => ({save: await k.license(C, null, {holder: 'context'}), J: await publish('J')}));
        await k.step('a custom statement', async () => ({save: await k.license(C, null, {holder: 'other', other: {en: 'Custom Society', fr_CA: 'Société sur mesure'}}), V: await publish('V')}));
        await k.step('an empty custom statement', async () => ({save: await k.license(C, null, {holder: 'other', other: {en: '', fr_CA: ''}}), E: await publish('E')}));
        await k.step('taken back and published again', async () => {
            await k.license(C, null, {holder: 'context', url: CC.SA}); await k.pd(C, S.P, null, {snap: false}); const b = k.region('controls-right').getByRole('button', {name: /^(Unpublish|Unpost)$/}); const n = flat(await b.innerText()); await b.click(); await k.wait(900); await k.top().getByRole('button', {name: n, exact: true}).last().click(); await k.wait(2200);
            const o = {unpublished: await k.pd(C, S.P, 'P-taken-back')}; o.again = (await k.publish('P-again')).left; o.after = await k.pd(C, S.P, 'P-again-after'); return o;
        });
        await k.step('a second version', async () => { await k.pd(C, S.Q, null, {snap: false}); const o = {made: await k.newVersion('Q-v2')}; o.v2 = await k.pd(C, S.Q, 'Q-v2-page', {version: 2}); o.publish = (await k.publish('Q-v2-publish')).left; o.after = await k.pd(C, S.Q, 'Q-v2-after', {version: 2}); o.stored = k.stored(S.Q); return o; });
        await k.step('the log of a publish', () => k.history(C, S.J, 'J-history'));
    });

    // ================================================================================================================ sched
    await part('sched', async (k) => {
        let C; const S = {};
        await k.step('seed', async () => {
            C = await context('s', {mgr: ['manager'], alice: ['author']}, {context: names(0, 'S'), ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2024, datePublished: '2024-03-03'}]} : {})});
            for (const n of ['A', 'B']) S[n] = await C.sub(n, {...toProd, ...(isOJS ? {} : {datePublished: FAR})}); return {t: C.t, S};
        });
        await k.step('settings', async () => { await k.as(C, 'mgr'); return k.license(C, null, {holder: 'author', url: CC.BY}); });
        const read = async (n, label) => ({page: await k.pd(C, S[n], label), stored: k.stored(S[n]), reader: await k.reader(C, S[n], label)});
        await k.step('B overridden', async () => { await k.pd(C, S.B, null, {snap: false}); await k.put('copyrightHolder-en', 'Example Society'); return (await k.pdSave()).answer; });
        for (const n of ['A', 'B']) await k.step(`${n} scheduled`, async () => { await k.pd(C, S[n], null, {snap: false}); const p = await k.publish(`${n}-schedule`, {issue: '2'}); return {left: p.left, window: p.window, ...(await read(n, `${n}-scheduled`))}; });
        if (isOJS) await k.step('the issue published', async () => {
            const {page} = k; await page.goto(app.url(`/index.php/${C.t}/en/manageIssues`)); await k.wait(900); const row = page.locator('tr.gridRow:visible').filter({hasText: 'Vol. 2'}).first(); await row.locator('a.show_extras').click(); await sleep(600); await page.locator('tr.row_controls:visible').getByRole('link', {name: 'Publish Issue', exact: true}).first().click(); await k.wait(1200); const w = await k.snap('issue-window');
            const box = k.top().getByRole('checkbox'); if (await box.count()) await box.first().uncheck().catch(() => {}); await k.top().getByRole('button', {name: 'OK', exact: true}).last().click(); await k.wait(2500); await k.snap('issue-published'); return {window: flat(w.s.text.dialog, 400), issues: sql(app, `select volume, published, date_published from issues where journal_id = ${C.id} order by 1`)};
        });
        else await k.step('the date reached, the routine task run', async () => { for (const n of ['A', 'B']) sql(app, `update publications set date_published = current_date - 1 where submission_id = ${S[n].id}`); const r = cli(app, 'lib/pkp/tools/scheduler.php', ['test', '--name=PKP\\task\\PublishSubmissions']); return {code: r.code, out: flat(r.stdout), err: flat(r.stderr)}; });
        for (const n of ['A', 'B']) await k.step(`${n} live`, () => read(n, `${n}-live`));
    });

    // ================================================================================================================= year
    if (isOJS) await part('year', async (k) => {
        const {page} = k; let C; const S = {};
        await k.step('seed', async () => {
            C = await context('y', {mgr: ['manager'], alice: ['author']}, {context: names(0, 'Y'), issues: [{volume: 1, number: 1, year: 2025, published: true, datePublished: '2025-06-15'}, {volume: 2, number: 1, year: 2023, published: true, datePublished: '2023-05-05'}, {volume: 3, number: 1, year: 2022, datePublished: '2022-02-02'}, {volume: 4, number: 1, year: 2027}]});
            for (const n of ['A', 'B', 'E', 'G', 'H']) S[n] = await C.sub(n, toProd); for (const n of ['D', 'F']) S[n] = await C.sub(n, {...toProd, datePublished: '2021-04-04'}); return {t: C.t, S};
        });
        await k.step('settings', async () => { await k.as(C, 'mgr'); return k.license(C, null, {holder: 'author', url: CC.BY}); });
        const go = async (n, issue) => { await k.pd(C, S[n], null, {snap: false}); const p = await k.publish(`${n}-publish`, {issue}); return {left: p.left, over: p.over, page: await k.pd(C, S[n], `${n}-after`), stored: k.stored(S[n]), reader: (await k.reader(C, S[n], null)).blocks}; };
        const row = async (v, link) => { await page.goto('about:blank'); await page.goto(app.url(`/index.php/${C.t}/en/manageIssues${v === '2' ? '#backIssues' : ''}`)); await k.wait(1000); if (v === '1' || v === '2') { await page.getByRole('link', {name: 'Back Issues', exact: true}).or(page.getByRole('tab', {name: 'Back Issues', exact: true})).first().click(); await k.wait(900); } const r = page.locator('tr.gridRow:visible').filter({hasText: `Vol. ${v} `}).first(); await r.locator('a.show_extras').click(); await sleep(600); await page.locator('tr.row_controls:visible').getByRole('link', {name: link, exact: true}).first().click(); await k.wait(1600); };
        const issues = () => sql(app, `select volume, published, date_published from issues where journal_id = ${C.id} order by 1`).split('\n');
        await k.step('issue basis: in the 2025 issue', () => go('A', '1')); await k.step('issue basis: its own date 2021, in the 2025 issue', () => go('D', '1'));
        const emptied = async (v) => {
            await row(v, 'Edit'); await page.getByRole('link', {name: 'Issue Data', exact: true}).or(page.getByRole('tab', {name: 'Issue Data', exact: true})).last().click(); await k.wait(1200); const f = page.locator('form#issueForm').last(); const b = f.locator('[name="datePublished-removed"]').first(); const o = {before: await b.inputValue()}; await b.click(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.press('Delete'); await page.keyboard.press('Tab'); await sleep(400); await page.evaluate(() => { if (window.jQuery && window.jQuery.datepicker) window.jQuery('.hasDatepicker').datepicker('hide'); }); await k.snap(`issue-${v}-emptied`);
            await f.getByRole('button', {name: 'Save', exact: true}).last().click(); await k.wait(2000); const s = await k.snap(`issue-${v}-saved`); o.open = await f.isVisible().catch(() => false); o.says = flat((await page.locator('form#issueForm label.error:visible, form#issueForm .pkp_form_error:visible, form#issueForm .error:visible').allInnerTexts().catch(() => [])).join(' | ')); o.notices = s.s.notices; o.issues = issues(); return o;
        };
        await k.step('the 2023 issue, its date emptied', () => emptied('2')); await k.step('issue basis: in that issue', () => go('E', '2'));
        await k.step('issue basis: scheduled in the unpublished 2022 issue, then published', async () => { const o = {scheduled: await go('B', '3')}; await row('3', 'Publish Issue'); await k.top().getByRole('button', {name: 'OK', exact: true}).last().click(); await k.wait(2500); o.issues = issues(); o.page = await k.pd(C, S.B, 'B-live'); o.stored = k.stored(S.B); return o; });
        await k.step('issue basis: scheduled in an issue with no date, then published', async () => { const o = {scheduled: await go('G', '4')}; await row('4', 'Publish Issue'); await k.top().getByRole('button', {name: 'OK', exact: true}).last().click(); await k.wait(2500); o.issues = issues(); o.page = await k.pd(C, S.G, 'G-live'); return o; });
        await k.step('article basis', async () => ({save: await k.license(C, null, {basis: 'submission'}), F: await go('F', '1'), H: await go('H', '1')}));
    });

    // ================================================================================================================= lang
    await part('lang', async (k) => {
        const {page} = k; let C; const S = {};
        await k.step('seed', async () => {
            C = await context('l', {mgr: ['manager'], alice: ['author']}, {context: {...names(0, 'L'), ...forms}}); const fr = {...toProd, locale: 'fr_CA', title: {fr_CA: 'Marées'}, abstract: {fr_CA: 'Résumé des marées.'}};
            S.F = await C.sub('F', fr); S.K = await C.sub('K', fr); S.X = await C.sub('X', toProd); return {t: C.t, S};
        });
        await k.step('settings: Author', async () => { await k.as(C, 'mgr'); return k.license(C, null, {holder: 'author', url: CC.BY}); });
        const marc = async (s) => { if (!k.guest) return null; const list = await k.guest.page.request.get(app.url(`/index.php/${C.t}/en/oai?verb=ListRecords&metadataPrefix=marcxml`)); const x = await list.text(); const rec = x.split('<record>').find((p) => p.includes(`/${s.id}<`) || p.includes(`view/${s.id}`)); return {error: (x.match(/<error[^>]*>[^<]*/) || [])[0] || null, found: !!rec, copyright: rec ? (rec.match(/[^<>]*(Copyright|©|Tous droits|Droit)[^<>]*/gi) || []) : null, f540: rec ? (rec.match(/<datafield tag="540"[\s\S]*?<\/datafield>/g) || []).map((y) => flat(y)) : null}; };
        const go = async (n) => { const o = {before: await k.pd(C, S[n], `${n}-before`)}; o.beforeEn = await k.region('primary-items').locator('.pkpFormLocales').getByRole('button').first().click().then(() => sleep(600)).then(() => k.fields()).catch(() => null); o.left = (await k.publish(`${n}-publish`)).left; o.after = await k.pd(C, S[n], `${n}-after`); await k.region('primary-items').locator('.pkpFormLocales').getByRole('button').first().click(); await sleep(700); o.both = await k.fields(); await k.snap(`${n}-after-both`); o.stored = k.stored(S[n]); o.en = await k.reader(C, S[n], n); o.fr = await k.reader(C, S[n], n, {lang: 'fr_CA'}); o.marc = await marc(S[n]); return o; };
        await k.step('Author, a French item', () => go('F')); await k.step('Author, an English item', () => go('X'));
        await k.step('Journal, a French item', async () => ({save: await k.license(C, null, {holder: 'context'}), K: await go('K')}));
        void page;
    });

    // ================================================================================================================ reset
    await part('reset', async (k) => {
        const {page} = k; let C; const S = {}; const two = isOJS ? {issue: {volume: 3, number: 1, year: 2023}} : {};
        await k.step('seed', async () => {
            C = await context('r', {mgr: ['manager'], ann: ['manager'], alice: ['author']}, {context: {...names(0, 'R'), ...forms}, ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true, datePublished: '2025-06-15'}, {volume: 2, number: 1, year: 2027}, {volume: 3, number: 1, year: 2023, published: true, datePublished: '2023-05-05'}]} : {})});
            const own = {copyrightHolder: 'Example Society', copyrightYear: 2018};
            S.RV = await C.sub('RV', isOPS ? {} : {decisions: ['sendExternalReview'], reviewRounds: [{}]}); S.RO = await C.sub('RO', {...toProd, ...own}); S.DC = await C.sub('DC', {decisions: [isOPS ? 'decline' : 'initialDecline']});
            S.PB = await C.sub('PB', {...toProd, ...own, published: true, datePublished: '2024-02-03', ...issue1}); S.PU = await C.sub('PU', {...toProd, published: true, datePublished: '2024-02-03', ...issue1}); S.PN = await C.sub('PN', {...toProd, published: true, ...two});
            S.SC = await C.sub('SC', {...toProd, ...(isOJS ? {} : {datePublished: FAR})}); S.TV = await C.sub('TV', {...toProd, published: true, datePublished: '2024-02-03', ...two}); S.DR = await C.sub('DR', {submitted: false}); return {t: C.t, S};
        });
        const all = ['RV', 'RO', 'DC', 'PB', 'PU', 'PN', 'SC', 'TV']; const stored = () => Object.fromEntries([...all, 'DR'].map((n) => [n, k.stored(S[n])]));
        await k.step('prepared', async () => {
            await k.as(C, 'mgr'); const o = {license: await k.license(C, null, {holder: 'author', url: CC.BY})}; await k.pd(C, S.PB, null, {snap: false}); await k.put('licenseUrl', RAW); o.PB = (await k.pdSave()).answer;
            await k.pd(C, S.PU, null, {snap: false}); const b = k.region('controls-right').getByRole('button', {name: /^(Unpublish|Unpost)$/}); const n = flat(await b.innerText()); await b.click(); await k.wait(900); await k.top().getByRole('button', {name: n, exact: true}).last().click(); await k.wait(2200); o.PU = (await wfRead(page)).left;
            await k.pd(C, S.SC, null, {snap: false}); o.SC = (await k.publish('SC-schedule', {issue: '2'})).left; await k.pd(C, S.TV, null, {snap: false}); o.TV = (await k.newVersion('TV-v2')).left; o.added = await k.contributor(C, S.TV, 'Ben'); return {...o, stored: stored()};
        });
        await k.step('log before', async () => ({RV: await k.history(C, S.RV, 'RV-log-before'), TV: await k.history(C, S.TV, 'TV-log-before')}));
        await k.step('pages before', async () => { const o = {}; for (const n of ['RV', 'RO', 'DC', 'PB']) o[n] = await k.pd(C, S[n], `${n}-before`); o.reader = await k.reader(C, S.PB, 'PB-before'); return o; });
        await k.step('the tab', async () => { const o = await k.tools(C); o.first = flat(await page.locator('#managementTabs').innerText(), 200); o.form = await k.permissionsTab(); await k.snap('tab'); await loc(page, 'Tools › "Permissions": the reset button', page.locator('form#resetPermissionsForm button[type="submit"]')); return o; });
        await k.step('Cancel', async () => { const o = {cancel: await k.resetPress('dismiss', 'cancelled')}; await sleep(3000); o.later = (await k.resetForm()).button; o.pressedAgain = await k.resetPress('dismiss', 'cancelled-again'); await k.permissionsTab(0).catch(() => {}); await sleep(800); o.afterOtherTab = (await k.permissionsTab()).button; await k.tools(C); o.reloaded = (await k.permissionsTab()).button; o.unchanged = JSON.stringify(k.stored(S.PB)) === JSON.stringify(k.F.prepared && k.F.prepared.stored.PB); return o; });
        await k.step('OK', async () => {
            const since = new Date(); const other = await k.newBrowser(C, 'ann'); const tasks = (p) => p.locator('header, .app__header').first().innerText().then((x) => flat(x, 120)); await other.page.goto(app.url(`/index.php/${C.t}/en/dashboard/editorial`)); await idle(other.page); const o = {annBefore: await tasks(other.page)};
            o.ok = await k.resetPress('accept', 'done'); const s = await screen(other.page); o.annNotices = s.notices; await other.page.reload(); await idle(other.page); o.annReloaded = {tasks: await tasks(other.page), notices: (await screen(other.page)).notices}; await other.close(); await sleep(1500);
            o.mail = {}; for (const u of ['mgr', 'ann', 'alice']) o.mail[u] = await app.mail.count({to: `${C.u(u)}@mail.test`, since}).catch((e) => flat(e.message, 100)); o.stored = stored(); return o;
        });
        const pages = async (label, l = all) => { const o = {}; for (const n of l) o[n] = await k.pd(C, S[n], `${n}-${label}`); return o; };
        await k.step('pages after', async () => { const o = await pages('after'); o.TV1 = await k.pd(C, S.TV, 'TV1-after', {version: 1}); o.reader = await k.reader(C, S.PB, 'PB-after'); o.readerTV = await k.reader(C, S.TV, 'TV-after'); return o; });
        await k.step('log after', async () => ({RV: await k.history(C, S.RV, 'RV-log-after'), TV: await k.history(C, S.TV, 'TV-log-after')}));
        if (isOJS) await k.step('the article basis', async () => { const o = {save: await k.license(C, null, {basis: 'submission'})}; o.ok = await k.reset(C, 'done-article'); o.stored = stored(); o.pages = await pages('article', ['RV', 'DC', 'PU', 'PN', 'SC']); return o; });
        await k.step('published after the reset', async () => { await k.pd(C, S.RO, null, {snap: false}); const o = {left: (await k.publish('RO-publish')).left}; o.page = await k.pd(C, S.RO, 'RO-published'); o.stored = k.stored(S.RO); o.reader = await k.reader(C, S.RO, 'RO'); return o; });
        await k.step('version 2 published, the reset again', async () => { await k.pd(C, S.TV, null, {snap: false, version: 2}); const o = {left: (await k.publish('TV2-publish', {issue: '1'})).left, before: k.stored(S.TV)}; if (isOJS) await k.license(C, null, {basis: 'issue'}); o.ok = await k.reset(C, 'done-two'); o.after = k.stored(S.TV); o.v1 = await k.pd(C, S.TV, 'TV1-two', {version: 1}); o.v2 = await k.pd(C, S.TV, 'TV2-two', {version: 2}); return o; });
        await k.step('no default license', async () => { const o = {save: await k.license(C, null, {url: ''})}; o.ok = await k.reset(C, 'done-nolicense'); o.PB = await k.pd(C, S.PB, 'PB-nolicense'); o.stored = k.stored(S.PB); return o; });
        await k.step('a custom statement never filled in', async () => { const o = {save: await k.license(C, null, {holder: 'other'})}; o.ok = await k.reset(C, 'done-custom-never'); o.PB = await k.pd(C, S.PB, 'PB-custom-never'); o.stored = k.stored(S.PB); return o; });
        await k.step('a custom statement emptied', async () => { const o = {a: await k.license(C, null, {holder: 'other', other: {en: 'Custom Society'}}), ok: (await k.reset(C, 'done-custom')).answer, stored1: k.stored(S.PB), b: await k.license(C, null, {other: {en: ''}})}; o.ok2 = (await k.reset(C, 'done-custom-emptied')).answer; o.PB = await k.pd(C, S.PB, 'PB-custom-emptied'); o.stored = k.stored(S.PB); return o; });
    });

    // ============================================================================================================== resetfr
    await part('resetfr', async (k) => {
        let C; const S = {};
        await k.step('seed', async () => { C = await context('x', {mgr: ['manager'], alice: ['author']}, {context: {...names(0, 'X'), ...forms}}); S.A = await C.sub('A', toProd); S.Q = await C.sub('Q', toProd); return {t: C.t, S}; });
        const both = async (label) => { const o = {}; await k.pd(C, S.A, null, {snap: false}); o.page = await k.french(); await k.snap(`A-${label}`); o.stored = k.stored(S.A); o.en = (await k.reader(C, S.A, `A-${label}`)).blocks; o.fr = (await k.reader(C, S.A, `A-${label}`, {lang: 'fr_CA'})).blocks; await k.pd(C, S.Q, null, {snap: false}); o.unpublished = await k.french(); return o; };
        await k.step('Journal, published', async () => { await k.as(C, 'mgr'); const o = {save: await k.license(C, null, {holder: 'context', url: CC.BY})}; await k.pd(C, S.A, null, {snap: false}); o.left = (await k.publish('A-publish')).left; return {...o, ...(await both('journal'))}; });
        const turn = (label, set) => k.step(label, async () => ({save: await k.license(C, null, set), ok: (await k.reset(C, `done-${slug(label)}`)).answer, ...(await both(slug(label)))}));
        await turn('Author', {holder: 'author'}); await turn('Journal again', {holder: 'context'}); await turn('custom in English', {holder: 'other', other: {en: 'Example Society'}}); await turn('custom in both', {holder: 'other', other: {en: 'Example Society', fr_CA: 'Société exemple'}}); await turn('the French one emptied', {holder: 'other', other: {en: 'Second Society', fr_CA: ''}}); await turn('Author after custom', {holder: 'author'});
    });

    // ================================================================================================================= frui
    await part('frui', async (k) => {
        const {page} = k; let C; const S = {}; let at = null;
        await k.step('seed', async () => { C = await context('u', {mgr: ['manager'], alice: ['author']}, {context: {...names(0, 'U'), ...forms}}); for (const n of ['A', 'B', 'E']) S[n] = await C.sub(n, {...toProd, ...issue1}); return {t: C.t, S}; });
        await k.step('settings', async () => { await k.as(C, 'mgr'); return k.license(C, null, {holder: 'author', url: CC.BY}); });
        const menu = () => k.panel().locator('nav a').evaluateAll((as) => as.map((a) => (a.textContent || '').trim().replace(/\s+/g, ' ')));
        const ENTRIES = ['Title & Abstract', 'Metadata', 'References', PD];
        const place = async (s, view) => { k.ui = 'en'; await k.open(C, s, {view}); await k.okAll(); const m = await menu(); return Object.fromEntries(ENTRIES.map((e) => [e, m.lastIndexOf(e)])); };
        const tour = async (s, label, view = 'editorial') => {
            at = await place(s, view); k.ui = 'fr_CA'; const o = {}; await k.open(C, s, {view}); for (const e of ENTRIES) { if (at[e] < 0) { o[e] = 'no entry'; continue; } await k.panel().locator('nav a').nth(at[e]).click(); await k.wait(1500); if (e === PD) await k.formUp(); const i = (await k.snap(`${label}-${slug(e)}`)).i; const text = flat(await k.panel().innerText(), 6000); o[e] = {entry: (await menu())[at[e]], heading: i.heading, left: i.left, banner: flat(await k.region('primary-items').locator('xpath=.').innerText(), 220), codes: [...new Set(text.match(/##[^#]+##/g) || [])], ...(e === PD ? {fields: await fields(page)} : {})}; } k.ui = 'en'; return o;
        };
        await k.step('manager, before', () => tour(S.A, 'A-before')); await k.step('Author, before', async () => { await k.as(C, 'alice'); return tour(S.A, 'A-before-au', 'mySubmissions'); });
        await k.step('published in English', async () => { await k.as(C, 'mgr'); await k.pd(C, S.A, null, {snap: false}); return {left: (await k.publish('A-publish')).left, stored: k.stored(S.A)}; });
        await k.step('manager, after', () => tour(S.A, 'A-after')); await k.step('Author, after', async () => { await k.as(C, 'alice'); return tour(S.A, 'A-after-au', 'mySubmissions'); });
        await k.step('published in French', async () => {
            await k.as(C, 'mgr'); const p = await place(S.B, 'editorial'); k.ui = 'fr_CA'; await k.open(C, S.B); await k.panel().locator('nav a').nth(p[PD]).click(); await k.formUp(); const o = {before: await fields(page)}; const right = () => k.region('controls-right').getByRole('button'); o.buttons = (await right().allInnerTexts()).map((x) => flat(x)); await right().last().click(); await k.wait(1500);
            const sel = k.top().locator('select[name="issueId"]'); if (isOJS && await sel.count()) { await sel.selectOption(await sel.locator('option').evaluateAll((os) => (os.find((x) => x.textContent.includes('Vol. 1 ')) || {}).value)); await k.snap('B-french-issue'); await k.confirm('Enregistrer'); }
            o.window = flat((await k.snap('B-french-window')).s.text.dialog, 700); const bs = k.top().getByRole('button'); o.windowButtons = (await bs.allInnerTexts()).map((x) => flat(x)); await k.top().locator('form button, .pkp_controllers_modal button, button').filter({hasText: /^\s*(Publier|Planifier.*|Programmer.*|Prévoir.*|Déposer|Afficher|Publish|Post|Schedule.*|##.*##)\s*$/}).last().click({timeout: 8000}); await k.wait(2500);
            const i = (await k.snap('B-french-published')).i; o.left = i.left; k.ui = 'en'; o.stored = k.stored(S.B); o.page = await k.pd(C, S.B, 'B-after'); o.en = (await k.reader(C, S.B, 'B')).blocks; o.fr = (await k.reader(C, S.B, 'B', {lang: 'fr_CA'})).blocks; return o;
        });
        await k.step('the reset tool in French', async () => { k.ui = 'en'; const o = await k.tools(C, {lang: 'fr_CA'}); o.form = await k.permissionsTab(); await k.snap('reset-tab'); o.ok = await k.resetPress('accept', 'reset-done'); o.stored = {A: k.stored(S.A), B: k.stored(S.B), E: k.stored(S.E)}; return o; });
        await k.step('the License tab in French', async () => { await k.licenseTab(C, {lang: 'fr_CA'}); const o = await k.licenseRead(); await k.snap('license-french'); return o; });
    });

    // ================================================================================================================ roles
    await part('roles', async (k) => {
        const {page} = k; let C, D; const S = {};
        const people = {mgr: ['manager'], alice: ['author'], se: ['sectionEditor'], rd: ['reader'], eb: ['editorialBoardMember'], ...(isOPS ? {} : {ed: ['editor'], pe: ['productionEditor'], ce: ['copyeditor'], le: ['layoutEditor'], fc: ['funding'], er: ['externalReviewer'], ...(isOJS ? {ge: ['guestEditor'], sm: ['subscriptionManager']} : {})})};
        await k.step('seed', async () => {
            C = await context('o', people, {context: names(0, 'O')}); S.A = await C.sub('A', toProd); D = await context('q', {mgr: ['manager'], alice: ['author'], ...(isOPS ? {} : {ed: ['editor']})}, {context: names(0, 'Q'), users: [{username: 'admin', roles: [isOPS ? 'sectionEditor' : 'copyeditor']}], ...(isOPS ? {} : {roles: {editor: {permitSettings: false}}})}); S.D = await D.sub('A', toProd); return {t: C.t, d: D.t, S};
        });
        const look = async (X, w, act) => {
            await k.as(X, w); const m = k.mark(); const o = {}; await page.goto('about:blank'); await page.goto(app.url(`/index.php/${X.t}/en/user/profile`)); await idle(page); const nav = await page.locator('nav[aria-label="Site Navigation"], .app__nav, nav').first().innerText().catch(() => ''); const links = await page.locator('nav a').evaluateAll((as) => as.map((a) => [(a.textContent || '').trim().replace(/\s+/g, ' '), a.getAttribute('href')])); o.menu = {settings: /Settings/.test(nav), distribution: links.some(([, h]) => /settings\/distribution/.test(h || '')), tools: links.some(([, h]) => /management\/tools/.test(h || ''))};
            const r = await page.goto(app.url(`/index.php/${X.t}/en/management/settings/distribution`)); await idle(page); await sleep(700); const lic = await page.locator('input[name="copyrightHolderType"]').count(); await k.snap(`${X.t === C.t ? '' : 'd-'}${w}-distribution`); o.distribution = lic ? 'the License tab' : `${r.status()} ${rel(page.url())} ${flat(await page.locator('main, body').first().innerText(), 160)}`;
            const t = await k.tools(X); const has = await page.locator('#managementTabs').count(); if (has) { o.tools = (await k.permissionsTab()).button; } else o.tools = `${t.http} ${t.url} ${flat(await page.locator('main, body').first().innerText(), 160)}`; await k.snap(`${X.t === C.t ? '' : 'd-'}${w}-tools`);
            if (act && lic) { o.saved = (await k.license(X, null, {holder: 'context', url: CC.SA})).answer; } if (act && has) { const x = await k.reset(X, `${w}-reset`); o.reset = `${x.answer} ${x.notices.join(' ')}`; o.stored = k.stored(X.t === C.t ? S.A : S.D); } return {...o, ...k.since(m)};
        };
        for (const w of [...Object.keys(people), 'admin']) await k.step(`as ${w}`, () => look(C, w, true));
        if (!isOPS) await k.step('an Editor with "Permit changes to Settings" unticked', () => look(D, 'ed', true));
        await k.step('admin, the manager role ended', async () => {
            sql(app, `update user_user_groups set date_end = now() - interval '1 day' where user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = ${D.id} and role_id = 16)`); k.forget(); return look(D, 'admin', true);
        });
    });

    // ================================================================================================================= made
    await part('made', async (k) => {
        const {page} = k; const c = tag('u40vk5m'); const C = {t: c, u: (x) => x, name: () => ''}; let s;
        await k.step('made on screen', async () => {
            await signIn(page, 'admin'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); await page.locator('#contextGridContainer a[id*="createContext"]').first().click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
            const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().fill('Made On Screen'); await f.locator('[id^="context-acronym-control"]').first().fill('MOS'); await f.locator('[id^="context-urlPath-control"]').fill(c); await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); const on = f.locator('input[name="enabled"]'); if (await on.count()) await on.first().check().catch(() => {});
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const o = {t: c, status: (await w).status()}; await sleep(2500); await idle(page); C.id = Number(sql(app, `select max(context_id) from user_groups`)); return {...o, id: C.id};
        });
        await k.step('the role boxes', async () => { const o = {}; await k.toRoles(C); o.stored = sql(app, `select show_title, count(*) from user_groups where context_id = ${C.id} group by 1`); for (const n of await k.roleNames()) { const r = await k.openRole(n); o[n] = r.missing || r.ticked; if (!r.missing) await k.leaveRole(); } await k.snap('roles'); return o; });
        await k.step('the License tab', async () => { await k.licenseTab(C); const o = await k.licenseRead(); await k.snap('license'); return o; });
        await k.step('the page', async () => {
            const r = await app.api.createSubmission({tag: `${c}s`, context: c, submitter: 'admin', title: 'Made item', ...toProd}); s = {id: r.submissionId}; return k.pd(C, s, 'page');
        });
        await k.step('published', async () => { const p = await k.publish('publish').catch((e) => ({failed: flat(e.message)})); return {left: p.left, over: p.over, failed: p.failed, window: p.window, page: await k.pd(C, s, 'published'), stored: k.stored(s)}; });
        await k.step('the reset', () => k.reset(C, 'reset')); await k.step('after the reset', async () => ({page: await k.pd(C, s, 'after-reset'), stored: k.stored(s)}));
    });

    // ============================================================================================================== chapter
    if (isOMP) await part('chapter', async (k) => {
        const {page} = k; let C; const S = {}; const V = 'https://example.org/volume-license', H = 'https://example.org/chapter-license';
        await k.step('seed', async () => { C = await context('c', {mgr: ['manager'], alice: ['author']}, {context: names(0, 'C')}); const ch = {chapters: [{title: 'One', page: true}, {title: 'Two', page: true, licenseUrl: 'https://example.org/own'}]}; for (const n of ['A', 'B', 'N']) S[n] = await C.sub(n, {...toProd, workType: 'editedVolume', ...ch}); S.M = await C.sub('M', {...toProd, workType: 'monograph'}); return {t: C.t, S}; });
        await k.step('nothing set', async () => { await k.as(C, 'mgr'); return {A: await k.pd(C, S.A, 'A-none'), M: await k.pd(C, S.M, 'M-none')}; });
        const chapters = (s) => sql(app, `select c.chapter_id, (select setting_value from submission_chapter_settings t where t.chapter_id = c.chapter_id and t.setting_name = 'title' limit 1), (select setting_value from submission_chapter_settings t where t.chapter_id = c.chapter_id and t.setting_name = 'licenseUrl' limit 1) from submission_chapters c join publications p on p.publication_id = c.publication_id where p.submission_id = ${s.id} order by 1`).split('\n');
        const set = async (n, vals, label) => { await k.pd(C, S[n], null, {snap: false}); const o = {}; for (const [f, v] of Object.entries(vals)) o[f] = await k.put(f, v); const s = await k.pdSave(); o.answer = s.answer; o.errors = s.answer >= 400 ? s.footer : undefined; o.same = s.fields; await k.snap(`${label}-same`); o.reloaded = await k.pd(C, S[n], `${label}-reloaded`); return o; };
        await k.step('the volume CC BY-NC', () => set('A', {licenseUrl: CC.NC}, 'volume-cc')); await k.step('the volume a raw address', () => set('A', {licenseUrl: V}, 'volume-raw')); await k.step('the volume emptied', () => set('A', {licenseUrl: ''}, 'volume-emptied'));
        await k.step('the press CC BY', async () => ({save: await k.license(C, null, {holder: 'author', url: CC.BY}), A: await k.pd(C, S.A, 'A-press'), M: await k.pd(C, S.M, 'M-press')}));
        await k.step('not a url', async () => set('A', {chapterLicenseUrl: 'not a url'}, 'chapter-bad'));
        await k.step('an override', () => set('A', {chapterLicenseUrl: H}, 'chapter-own')); await k.step('then the volume CC BY-NC', () => set('A', {licenseUrl: CC.NC}, 'chapter-own-volume')); await k.step('the override emptied', () => set('A', {chapterLicenseUrl: ''}, 'chapter-emptied'));
        await k.step('the press a raw address', async () => ({save: await k.license(C, null, {url: V}), B: await k.pd(C, S.B, 'B-press-raw')})); await k.step('the press CC BY again', () => k.license(C, null, {url: CC.BY}));
        await k.step('left unsaved', async () => { const m = k.mark(); await k.pd(C, S.B, null, {snap: false}); await k.put('chapterLicenseUrl', H); await k.press('Title & Abstract'); await sleep(900); await k.press(PD); await k.formUp(); return {back: (await k.fields()).chapterLicenseUrl, ...k.since(m)}; });
        const read = async (n, label) => ({page: await k.pd(C, S[n], label), stored: k.stored(S[n]), chapters: chapters(S[n])});
        await k.step('A published', async () => { await set('A', {chapterLicenseUrl: H}, 'A-own-again'); const o = {before: chapters(S.A)}; o.left = (await k.publish('A-publish')).left; return {...o, ...(await read('A', 'A-published'))}; }); await k.step('B published', async () => { await k.pd(C, S.B, null, {snap: false}); const o = {before: chapters(S.B), left: (await k.publish('B-publish')).left}; return {...o, ...(await read('B', 'B-published'))}; });
        const g = async (s, n) => { await k.reader(C, s, null); const ids = chapters(s).map((x) => x.split('|')[0]); const p = k.guest.page; await p.goto(app.url(`/index.php/${C.t}/en/catalog/book/${s.id}/chapter/${ids[n]}`)); await idle(p); return {url: rel(p.url()), blocks: (await p.locator('.item.copyright, .item.license').allInnerTexts()).map((x) => flat(x)), links: await p.locator('.item.license a, .item.copyright a').evaluateAll((as) => as.map((a) => a.getAttribute('href')))}; };
        await k.step('the chapters as a reader', async () => ({A1: await g(S.A, 0), A2: await g(S.A, 1), B1: await g(S.B, 0)}));
        await k.step('the reset', async () => ({save: await k.license(C, null, {url: CC.SA}), ok: (await k.reset(C, 'reset')).answer, A: await read('A', 'A-reset'), B: await read('B', 'B-reset'), N: await read('N', 'N-reset')}));
        await k.step('N published after the reset', async () => { await k.pd(C, S.N, null, {snap: false}); const o = {left: (await k.publish('N-publish')).left}; return {...o, ...(await read('N', 'N-published'))}; }); void page;
    });

    // =============================================================================================================== wizard
    if (isOPS) await part('wizard', async (k) => {
        const {page} = k; let C; const S = {};
        await k.step('seed', async () => { C = await context('w', {mgr: ['manager'], alice: ['author']}, {context: names(0, 'W')}); return {t: C.t}; });
        await k.step('settings', async () => { await k.as(C, 'mgr'); return k.license(C, null, {holder: 'author', url: CC.BY}); });
        const draft = (n) => C.sub(n, {submitted: false, galleys: [{label: 'PDF', file: 'preprint.pdf'}]});
        const walk = async (n, choose) => {
            const W = require(`${app.suiteDir}/pages/SubmissionWizardPages.js`); await k.as(C, 'alice'); await page.goto(app.url(`/index.php/${C.t}/en/submission?id=${S[n].id}`)); await page.locator('.pkpSteps').first().waitFor({timeout: T}); await k.wait(900); const o = {};
            await W.walkToReview(page, {onReaders: async () => { const f = page.locator('.pkpFormField:visible').filter({has: page.locator('input[name="licenseUrl"], input[type="radio"]')}).filter({hasText: /License/}).first(); o.field = flat(await f.innerText(), 600); o.arrives = await f.locator('input[type="radio"]').evaluateAll((rs) => rs.filter((r) => r.checked).map((r) => r.closest('label').innerText.trim())); if (choose) await f.getByRole('radio', {name: choose, exact: true}).check(); await sleep(500); await k.snap(`${n}-readers`); }});
            await k.snap(`${n}-review`); await W.confirmSubmit(page); await k.wait(1500); o.done = flat(await page.locator('main').innerText(), 200); o.stored = k.stored(S[n]); return o;
        };
        for (const [n, c] of [['A', 'CC Attribution-ShareAlike 4.0'], ['B', null]]) {
            await k.step(`${n}: ${c || 'as it arrives'}`, async () => { S[n] = await draft(n); return walk(n, c); });
            await k.step(`${n} on the page, then posted`, async () => { await k.as(C, 'mgr'); const o = {before: await k.pd(C, S[n], `${n}-before`)}; o.left = (await k.publish(`${n}-post`)).left; o.after = await k.pd(C, S[n], `${n}-after`); o.reader = await k.reader(C, S[n], n); return o; });
        }
    });
    void [toCopy, ROLE, RUN];
});
