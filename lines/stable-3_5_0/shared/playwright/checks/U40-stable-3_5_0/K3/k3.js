// U40 "Publication metadata" on stable-3_5_0, claim check chunk K3: the "Metadata" page (its fields, the term lists, a
// press's Thema subjects, the data availability statement), the settings tab that enables them and the pointers to
// other features, on OJS, OMP and OPS.
// Spec: lines/stable-3_5_0/docs/specs/U40-publication-metadata.md: Fields & validation (the "Metadata page" table),
// Rules 6, 7 and 16, the Settings bullets "Metadata" and "Thema Subjects", Cross-feature interactions, register A23, OJS2
// and OMP6 (and the retired A10), notes td8, td12, td25, td27, td28, td29.
// Reads lib.js beside it and no other script but the version's WorkflowPage.js and IdentifiersPages.js. No assertions:
// every screen is saved with screen() as <part>-<label>-<run>-<app>.json (and .png), what a part read is in
// facts-<part>-<run>-<app>.json; a step that throws leaves a <step>.FAILED fact and the part goes on, exit code 0.
//
// Re-run, twice (PROBE_RUN=s1, then s2), the version's probe servers up, one PART per call or several:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U40-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=terms \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U40-stable-3_5_0/K3/k3.js
// The script takes the slot's shared app lock itself and gives it up between screens, so it is NOT wrapped in
// bin/app-lock.sh. Every part seeds its own scratch context, so parts run side by side (bin/par.sh).
// STEP=<regexp> beside one PART runs that part's matching steps alone (its seed step always runs).
//   settings  the tab: its groups in order, a context made on "Create Journal", every item ticked, "Publisher ID" boxes one
//             at a time, a subset, nothing, an item off and on again, the tab left unsaved
//   fields    every item on, two languages: the page's fields, their help on hover, all of them filled in and saved, the page
//             as each role finds it, a chip left unsaved
//   terms     what is suggested and what is not, chips, duplicates, what stands after "Save", publishing, scheduling and
//             unpublishing the source, the lists as each role and in the wizard
//   aftersave what the lists show after "Save" and what a second "Save" stores, with one and with two languages
//   wipe      the same for one term with a space at an end, with signs, twice in another case; on a press, a Thema category
//             picked beside other terms, on a published book, with two languages and in the wizard
//   zero      the keyword "0", and the item's next save
//   erase     a term erased before its suggestions show (A23), on a queued and a published item and in the wizard
//   data      the statement: ticked on the tab, saved, published, unticked, ticked again
//   cross     the wizard's steps at mixed settings, the server's License section, "Identifiers", "DOIs", Tools, the ONIX file
//   extra     the neighbouring pages of a published item, a future date, Thema on a press made on "Create Press"
//   thema     (OMP) Thema off, "Allow free-text …", "Only allow …", off again, on "Metadata" and in the wizard
const path = require('path');
const L = require('./lib.js');
const {kit, T, sleep, flat, locked, yieldLock, book, as, go, openPage, readForm, inputOf, chips, options, marked, openFrench, type, clear, enter, pick, remove, save, stored, tab, openTab, readTab, boxNamed, choiceNamed, saveTab} = L;
const {tag, idle, sql, shot, launch, signIn} = kit;

const ALL = ['settings', 'fields', 'terms', 'aftersave', 'wipe', 'zero', 'erase', 'data', 'cross', 'extra', 'thema'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const STEP = process.env.STEP ? new RegExp(process.env.STEP) : null;
const ITEMS = ['keywords', 'subjects', 'disciplines', 'agencies', 'coverage', 'rights', 'source', 'type', 'dataAvailability'];
const BOX = {keywords: 'Enable keyword metadata', subjects: 'Enable subject metadata', disciplines: 'Enable disciplines metadata', agencies: 'Enable supporting agencies metadata', coverage: 'Enable coverage metadata', rights: 'Enable rights metadata', source: 'Enable source metadata', type: 'Enable type metadata', dataAvailability: 'Enable data availability statement metadata', citations: 'Enable references metadata'};
const LISTS = ['keywords', 'subjects', 'disciplines', 'supportingAgencies'];
const VOCAB = {keywords: 'submissionKeyword', subjects: 'submissionSubject', disciplines: 'submissionDiscipline', supportingAgencies: 'submissionAgency'};
const NOTHING = 'No metadata fields are currently enabled.';
const DA = 'metadata-dataAvailability-control-en';

locked(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const W = isOPS ? {unpublish: 'Unpost', editors: 'For Readers', kind: 'preprint/view'} : {unpublish: 'Unpublish', editors: 'For the Editors', kind: isOJS ? 'article/view' : 'catalog/book'};
    const PUBID = isOJS ? {publication: 'Enable for Publications', galley: 'Enable for Galleys', issue: 'Enable for Issues', issueGalley: 'Enable for Issue Galleys'}
        : isOMP ? {publication: 'Enable for Monographs', chapter: 'Enable for Chapters', representation: 'Enable for Publication Formats', file: 'Enable for Files'} : {publication: 'Enable for Preprints', galley: 'Enable for Galleys'};
    const toProd = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
    const issue1 = isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {};
    const two = {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};
    const all = (w) => Object.fromEntries(ITEMS.map((x) => [x, w]));

    /** A scratch context: {t, u(key), sub(key, spec)}. */
    async function world(letter, people, extra = {}) {
        const t = tag(`u40vk3${letter}`); const {context = {}, users = [], ...rest} = extra; const cap = (k) => k[0].toUpperCase() + k.slice(1);
        const r = await app.api.createContext({tag: t, context: {name: `K3 ${letter} ${t}`, acronym: 'KTR', contactName: 'Connie Contact', contactEmail: `${t}c@mail.test`, ...context},
            users: [...Object.entries(people).map(([k, roles]) => ({username: `${t}${k}`, roles, givenName: cap(k), familyName: 'Kone'})), ...users],
            ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}),
            ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2027}]} : {}), ...rest});
        const C = {t, id: r.contextId, u: (k) => `${t}${k}`};
        C.sub = async (key, spec = {}) => { const s = await app.api.createSubmission({tag: `${t}${key.toLowerCase()}`, context: t, submitter: C.u('au'), title: `K3 ${key} ${t}`, abstract: 'An abstract.', ...spec}); return {id: s.submissionId, pub: s.publicationId, key}; };
        C.draft = (key, spec = {}) => C.sub(key, {submitted: false, ...(isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]}), ...spec});
        return C;
    }

    async function part(name, fn) {
        if (!PARTS.includes(name)) return;
        const b = book(app, name); const open = [];
        const k = {...b, as: async (C, who) => { const u = await as(app, C.t || C, C.u ? C.u(who) : who); open.push(u); return u; }};
        k.step = (page, label, f) => (STEP && !STEP.test(label) && !/^seed/.test(label) ? null : b.step(page && page.page ? page.page : page, label, f));
        /** Type into a term list, save the screen with the list open, empty the field again. */
        k.look = async (u, item, text, {locale = 'en', label = `${item}-${locale}-${text}`} = {}) => {
            const box = inputOf(u, item, locale); const n = u.calls.length; const r = await type(u, box, text); await b.snap(u.page, `list-${label.replace(/[^a-zà-ÿ0-9]+/gi, '_')}-${u.username.slice(-3)}`);
            const a = u.calls.slice(n).filter((c) => c.term === text).pop(); const after = await clear(u, box); return {n: r.list.length, list: r.list.length > 14 ? [...r.list.slice(0, 14), '…'] : r.list, answered: a ? a.count : r.lookup, emptied: after};
        };
        const seedPage = (await launch(app)); open.push(seedPage); k.seedPage = seedPage.page;
        try { await fn(k); } catch (e) { b.fact('part.FAILED', flat(e.stack || e, 900)); } finally { b.fact('endedAt', new Date().toISOString()); for (const u of open) await u.close().catch(() => {}); }
    }
    const names = (f) => f.fields.map((x) => x.label);

    // ============================================================================================================ settings
    await part('settings', async (k) => {
        let C, S, u;
        await k.step(k.seedPage, 'seed', async () => { C = await world('s', {mgr: ['manager'], au: ['author']}, {context: two}); S = await C.sub('W', toProd); return {t: C.t, S}; });
        u = await k.as(C, 'mgr');
        await k.step(u, 'the tab as seeded', async () => { await openTab(u); const s = await k.snap(u.page, 'tab-fresh'); return {groups: await readTab(u), absent: ['Plain Language Summary', 'Funding Statement', 'Funders', 'Data Citations', 'Article Number'].filter((x) => new RegExp(x, 'i').test(s.text.main)).join(', ') || 'none of the five'}; });
        await k.step(u, 'the page as seeded', async () => { await openPage(u, S.id); await k.snap(u.page, 'page-fresh'); return names(await readForm(u.page)); });
        await k.step(u, 'every item ticked', async () => {
            await openTab(u); const o = {};
            for (const i of [...ITEMS, 'citations']) { const b = boxNamed(u, BOX[i]); if (!(await b.isChecked())) await b.check(); }
            await sleep(300); await k.snap(u.page, 'tab-all-ticked'); o.ticked = (await readTab(u)).map((g) => [g.heading, ...g.boxes, ...g.choices]); o.saved = await saveTab(u); await openTab(u); await k.snap(u.page, 'tab-all-reloaded'); o.same = JSON.stringify((await readTab(u)).map((g) => [g.heading, ...g.boxes, ...g.choices])) === JSON.stringify(o.ticked);
            await openPage(u, S.id); await k.snap(u.page, 'page-all'); const f = await readForm(u.page); o.page = names(f); o.save = f.save; o.menu = await u.wf.publicationPages(); return o;
        });
        for (const [value, label] of Object.entries(PUBID)) await k.step(u, `Publisher ID: ${label} alone`, async () => {
            await openTab(u); for (const l of Object.values(PUBID)) { const b = boxNamed(u, l); if ((await b.isChecked()) !== (l === label)) await b.click(); }
            const saved = await saveTab(u); await openPage(u, S.id); await k.snap(u.page, `page-pubid-${value}`); return {saved, last: names(await readForm(u.page)).slice(-2)};
        });
        await k.step(u, 'values typed in every plain field and saved', async () => {
            await openTab(u); await boxNamed(u, PUBID.publication).check(); await saveTab(u); await openPage(u, S.id);
            for (const i of ['coverage', 'rights', 'source', 'type']) await inputOf(u, i).fill(`${i} kept`); await enter(u, inputOf(u, 'keywords'), 'kept keyword'); await enter(u, inputOf(u, 'supportingAgencies'), 'Kept Agency'); await L.rich(u, DA, 'Data kept.');
            await u.page.locator('[id="metadata-pub-id::publisher-id-control"], [id*="publisher-id-control"]').first().fill('kept-id-7'); return save(u, {items: [['keywords', 'en']]});
        });
        const values = async () => (await readForm(u.page)).fields.map((x) => `${x.label}=${x.chips.length ? x.chips.join('+') : x.value || ''}`);
        await k.step(u, 'coverage, keywords and references only', async () => { await openTab(u); for (const i of ITEMS) { const b = boxNamed(u, BOX[i]); const want = i === 'coverage' || i === 'keywords'; if ((await b.isChecked()) !== want) await b.click(); } await boxNamed(u, PUBID.publication).uncheck(); const saved = await saveTab(u); await openPage(u, S.id); await k.snap(u.page, 'page-two'); return {saved, page: await values()}; });
        await k.step(u, 'nothing enabled', async () => { await openTab(u); for (const i of ['coverage', 'keywords']) await boxNamed(u, BOX[i]).uncheck(); const saved = await saveTab(u); await openPage(u, S.id, 'Metadata', {form: false}); await sleep(1500); const s = await k.snap(u.page, 'page-nothing'); const f = await readForm(u.page); return {saved, text: f.text, sentence: (s.text.dialog || '').includes(NOTHING), save: f.save, fields: names(f), entry: (await u.wf.publicationPages()).includes('Metadata')}; });
        await k.step(u, 'everything enabled again', async () => { await openTab(u); for (const i of ITEMS) await boxNamed(u, BOX[i]).check(); await boxNamed(u, PUBID.publication).check(); await sleep(200); const fresh = (await readTab(u)).slice(0, 2).map((g) => g.choices); const saved = await saveTab(u); await openPage(u, S.id); await k.snap(u.page, 'page-all-again'); return {fresh, saved, page: await values(), statement: await L.richText(u.page, DA)}; });
        await k.step(u, 'the choices under a switch leave the page alone', async () => { const o = {}; for (const w of ['Ask the author to suggest keywords during submission.', 'Require the author to suggest keywords before accepting their submission.']) { await openTab(u); await choiceNamed(u, w).check(); const saved = await saveTab(u); await openPage(u, S.id); await k.snap(u.page, `page-choice-${w.slice(0, 3)}`); const f = (await readForm(u.page)).fields[0]; o[w.slice(0, 7)] = {saved, first: f.label, required: f.required}; } return o; });
        await k.step(u, 'left unsaved', async () => {
            await openTab(u); await boxNamed(u, BOX.rights).uncheck(); await choiceNamed(u, 'Do not request keywords from the author during submission.').check(); const n = u.dialogs.length; const o = {};
            await u.page.locator('[id="disableSubmissions-button"], [role=tab]:has-text("Disable Submissions")').first().click(); await sleep(600); await u.page.locator('[id="metadata-button"]').first().click(); await sleep(600); o.sideTabAndBack = (await readTab(u)).filter((g) => /Rights|Keywords/.test(g.heading)).map((g) => [g.heading, ...g.boxes, ...g.choices]);
            await u.page.locator('nav a, [role=menu] a, .app__nav a').filter({hasText: /^\s*Website\s*$/}).first().click(); await idle(u.page); await sleep(900); await k.snap(u.page, 'left-for-website'); o.at = u.page.url().replace(/^.*index.php/, ''); o.asked = u.dialogs.slice(n); await openTab(u); o.after = (await readTab(u)).filter((g) => /Rights|Keywords/.test(g.heading)).map((g) => [g.heading, ...g.boxes, ...g.choices]); return o;
        });
        // a journal, press or server made on the screen
        await k.step(k.seedPage, 'made on screen', async () => {
            const page = k.seedPage; const c = tag('u40vk3m'); await signIn(page, 'admin'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); await page.locator('#contextGridContainer a[id*="createContext"]').first().click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
            const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().fill(`K3 made ${c}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(c);
            await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const o = {status: (await w).status()}; await sleep(2500); await idle(page);
            const a = {app, ctx: c, page, calls: [], dialogs: []}; await openTab(a); await k.snap(page, 'made-tab'); o.groups = (await readTab(a)).map((g) => [g.heading, ...g.boxes, ...g.choices]);
            const s = await app.api.createSubmission({tag: `${c}s`, context: c, submitter: 'admin', title: `K3 made ${c}`}); const v = await as(app, c, 'admin'); try { await openPage(v, s.submissionId); await k.snap(v.page, 'made-page'); o.page = names(await readForm(v.page)); } finally { await v.close(); } return o;
        });
    });

    // ============================================================================================================== fields
    await part('fields', async (k) => {
        let C, S, u;
        await k.step(k.seedPage, 'seed', async () => {
            C = await world('f', {mgr: ['manager'], se: ['sectionEditor'], sn: ['sectionEditor'], au: ['author'], ...(isOPS ? {} : {le: ['layoutEditor']})}, {context: two, metadata: all('enable'), enablePublisherId: ['publication']});
            const participants = [{username: C.u('se'), role: 'sectionEditor'}, {username: C.u('sn'), role: 'sectionEditor', canChangeMetadata: false}, ...(isOPS ? [] : [{username: C.u('le'), role: 'layoutEditor', canChangeMetadata: true}])];
            S = await C.sub('W', {...toProd, participants}); return {t: C.t, S};
        });
        u = await k.as(C, 'mgr'); const form = () => readForm(u.page);
        await k.step(u, 'the fields', async () => { await openPage(u, S.id); const s = await k.snap(u.page, 'landing'); const f = await form(); return {bar: f.bar, save: f.save, fields: f.fields.map(({label, required, icon, help, description, kind, languages}) => ({label, required, icon, help, description, kind, languages})), others: ['Article Number', 'Funding Statement', 'Plain Language Summary', 'Competing'].filter((x) => (s.text.dialog || '').includes(x))}; });
        await k.step(u, 'help on hover', () => L.hoverHelp(u.page, u.wf.primaryColumn()));
        await k.step(u, 'help hovered, as seen', async () => { const i = u.wf.primaryColumn().locator('.tooltipButton:visible').first(); await i.hover(); await sleep(600); await shot(u.page, 'fields-help-shown', {viewport: true}); await u.page.mouse.move(2, 2); });
        await k.step(u, 'French opened', async () => { await openFrench(u); await k.snap(u.page, 'french'); const f = await form(); return f.fields.map((x) => `${x.label} [${x.id}]`); });
        await k.step(u, 'everything filled in', async () => {
            const o = {}; for (const i of LISTS) for (const l of ['en', 'fr_CA']) o[`${i} ${l}`] = (await enter(u, inputOf(u, i, l), `${i} ${l === 'en' ? 'one' : 'un'}`)).chips; await enter(u, inputOf(u, 'keywords'), 'second, with a comma');
            for (const i of ['coverage', 'rights', 'source', 'type']) { await inputOf(u, i).fill(`${i} words`); await inputOf(u, i, 'fr_CA').fill(`${i} mots`); }
            await L.rich(u, DA, 'Data are here.'); await L.rich(u, DA.replace(/en$/, 'fr_CA'), 'Les données sont ici.'); await u.page.locator('[id*="publisher-id-control"]').first().fill('pub-77'); await k.snap(u.page, 'filled'); o.removers = (await form()).fields.map((x) => x.removers).filter((x) => x.length); return o;
        });
        const read = async () => (await form()).fields.map((x) => `${x.id}: ${x.kind === 'terms' ? x.chips.join(' + ') : x.value || ''}`);
        await k.step(u, 'saved', async () => { const o = await save(u, {items: [['keywords', 'en'], ['keywords', 'fr_CA'], ['subjects', 'en']], watch: 4000}); await k.snap(u.page, 'saved'); o.same = await read(); return o; });
        await k.step(u, 'reloaded', async () => { await openPage(u, S.id); await openFrench(u); await k.snap(u.page, 'reloaded'); return {fields: await read(), en: await L.richText(u.page, DA), fr: await L.richText(u.page, DA.replace(/en$/, 'fr_CA')), stored: Object.fromEntries(LISTS.map((i) => [i, stored(app, S.pub, VOCAB[i])]))}; });
        await k.step(u, 'a chip and a text left unsaved', async () => {
            const o = {}; await enter(u, inputOf(u, 'keywords'), 'left behind'); await inputOf(u, 'coverage').fill('left behind'); const n = u.dialogs.length; await u.wf.selectPage('Title & Abstract'); await sleep(900); const s = await k.snap(u.page, 'left'); o.asked = u.dialogs.slice(n); o.windows = (await u.page.getByRole('dialog').count()); o.notices = s.notices;
            await u.wf.selectPage('Metadata'); await sleep(900); await k.snap(u.page, 'left-back'); o.back = {keywords: await chips(inputOf(u, 'keywords')), coverage: await inputOf(u, 'coverage').inputValue()}; return o;
        });
        await k.step(u, 'the toolbar of the statement', () => u.page.evaluate((id) => { const b = document.getElementById(`${id}_ifr`).closest('.tox-tinymce'); return [...b.querySelectorAll('.tox-tbtn')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('aria-label')); }, DA));
        for (const who of ['se', 'sn', ...(isOPS ? [] : ['le']), 'au']) await k.step(u, `the page as ${who}`, async () => { const v = await k.as(C, who); await openPage(v, S.id, 'Metadata', {author: who === 'au'}); await k.snap(v.page, `as-${who}`); const f = await readForm(v.page); return {fields: names(f), save: f.save}; });
    });

    // =============================================================================================================== terms
    await part('terms', async (k) => {
        let C, X; const S = {}; let u, v;
        await k.step(k.seedPage, 'seed', async () => {
            C = await world('t', {mgr: ['manager'], se: ['sectionEditor'], au: ['author'], ...(isOPS ? {} : {le: ['layoutEditor']})}, {context: two, metadata: all('request')});
            X = await world('x', {mgr: ['manager'], au: ['author']}, {metadata: all('request')});
            const participants = [{username: C.u('se'), role: 'sectionEditor'}, ...(isOPS ? [] : [{username: C.u('le'), role: 'layoutEditor'}])];
            const later = isOJS ? {} : {published: true, datePublished: '2027-06-01'};
            S.P = await C.sub('P', {...toProd, published: true, ...issue1, keywords: {en: ['tidal mixing', 'tidal flats'], fr_CA: ['marée haute', 'tidal français']}, subjects: {en: ['tidal subject']}, disciplines: {en: ['tidal discipline']}});
            S.Q = await C.sub('Q', {...toProd, keywords: {en: ['tidal queued']}, subjects: {en: ['tidal queued subject']}}); S.S = await C.sub('S', {...toProd, ...later, keywords: {en: ['tidal scheduled']}});
            if (!isOPS) S.D = await C.sub('D', {decisions: ['initialDecline'], keywords: {en: ['tidal declined']}}); else S.D = await C.sub('D', {decisions: ['decline'], keywords: {en: ['tidal declined']}});
            S.W = await C.sub('W', {...toProd, participants}); S.G = await C.draft('G'); S.X = await X.sub('X', {...toProd, published: true, ...issue1, keywords: {en: ['tidal elsewhere']}}); return {t: C.t, x: X.t, S};
        });
        u = await k.as(C, 'mgr'); v = await k.as(C, 'mgr');
        await k.step(v, 'an agency typed on the published item', async () => { await openPage(v, S.P.id); await enter(v, inputOf(v, 'supportingAgencies'), 'Tidal Agency'); const o = await save(v); await k.snap(v.page, 'P-agency'); return o; });
        await k.step(v, isOJS ? 'the article scheduled on screen' : 'the scheduled item', async () => { await openPage(v, S.S.id, 'Title & Abstract'); const o = {}; if (isOJS) o.publish = await L.publish(v, {issue: 'Vol. 2 '}); await k.snap(v.page, 'S-scheduled'); o.left = flat(await v.wf.controlsLeft().innerText()); return o; });
        await k.step(u, 'suggested as the manager types', async () => {
            await openPage(u, S.W.id); await k.snap(u.page, 'W-landing'); const o = {}; o.focusOnly = await (async () => { await inputOf(u, 'keywords').click(); await sleep(1200); return options(u.page); })();
            for (const [i, x] of [['keywords', 'tidal'], ['keywords', 'TIDAL MIX'], ['keywords', 'dal mi'], ['keywords', 'tidal mixing'], ['keywords', 'zzz'], ['subjects', 'tidal'], ['disciplines', 'tidal'], ['supportingAgencies', 'tidal'], ['subjects', 'FJH']]) o[`${i}: ${x}`] = await k.look(u, i, x); return o;
        });
        await k.step(u, 'in the French column', async () => { await openFrench(u); return {tidal: await k.look(u, 'keywords', 'tidal', {locale: 'fr_CA'}), maree: await k.look(u, 'keywords', 'marée', {locale: 'fr_CA'}), englishMaree: await k.look(u, 'keywords', 'marée')}; });
        await k.step(u, 'the other context\'s manager', async () => { const x = await k.as(X, 'mgr'); await openPage(x, S.X.id); return k.look(x, 'keywords', 'tidal', {label: 'other-context'}); });
        await k.step(u, 'an entry by Enter and one by a click, French open, saved', async () => {
            const o = {}; const kw = inputOf(u, 'keywords'); o.entered = await enter(u, kw, 'brand new term'); o.clicked = await pick(u, kw, 'tidal', /^tidal mixing$/); o.french = await enter(u, inputOf(u, 'keywords', 'fr_CA'), 'nouveau terme'); o.frenchClicked = await pick(u, inputOf(u, 'keywords', 'fr_CA'), 'mar', /marée haute/); await k.snap(u.page, 'chips');
            const items = [['keywords', 'en'], ['keywords', 'fr_CA']]; o.save = await save(u, {items, watch: 5000}); await k.snap(u.page, 'chips-saved'); o.third = await enter(u, kw, 'third term'); o.save2 = await save(u, {items, watch: 5000}); await k.snap(u.page, 'chips-saved-2');
            await openPage(u, S.W.id); await openFrench(u); await k.snap(u.page, 'chips-reloaded'); o.reloaded = {en: await chips(inputOf(u, 'keywords')), fr: await chips(inputOf(u, 'keywords', 'fr_CA'))}; return o;
        });
        await k.step(u, 'a term that is already a chip', async () => {
            const o = {}; const kw = inputOf(u, 'keywords'); o.offered = await k.look(u, 'keywords', 'tidal', {label: 'already-a-chip'}); o.pickedAgain = await pick(u, kw, 'tidal', /^tidal mixing$/); o.typedAgain = await enter(u, kw, 'brand new term'); await k.snap(u.page, 'duplicates');
            o.save = await save(u, {items: [['keywords', 'en']], watch: 5000}); await k.snap(u.page, 'duplicates-saved'); await openPage(u, S.W.id); await k.snap(u.page, 'duplicates-reloaded'); o.reloaded = await chips(inputOf(u, 'keywords')); o.stored = stored(app, S.W.pub, VOCAB.keywords); return o;
        });
        await k.step(u, 'a chip removed', async () => { const o = {}; o.removed = await remove(u, inputOf(u, 'keywords'), 'third term'); o.save = await save(u, {items: [['keywords', 'en']], watch: 4000}); await openPage(u, S.W.id); o.reloaded = await chips(inputOf(u, 'keywords')); return o; });
        await k.step(u, 'the first letters typed key by key', async () => { const kw = inputOf(u, 'keywords'); const n = u.calls.length; await kw.click(); await kw.pressSequentially('tid', {delay: 60}); await sleep(1500); const o = {list: await marked(u.page), lookups: u.calls.slice(n).map((c) => c.term)}; await k.snap(u.page, 'typed-by-key'); o.emptied = await clear(u, kw); return o; });
        for (const who of ['se', ...(isOPS ? [] : ['le']), 'au']) await k.step(u, `the list as ${who}`, async () => { const w = await k.as(C, who); await openPage(w, S.W.id, 'Metadata', {author: who === 'au'}); const f = await readForm(w.page); return {save: f.save, keywords: (await k.look(w, 'keywords', 'tidal')).list, subjects: (await k.look(w, 'subjects', 'tidal')).list}; });
        await k.step(u, 'the lists in the wizard, as the Author', async () => {
            const w = await k.as(C, 'au'); await L.openWizard(w, S.G.id); const o = {step: await L.stepTo(w, 'Details')}; await k.snap(w.page, 'wizard-details'); o.details = names(await readForm(w.page, '.pkpStep:not([hidden])')); o.keywords = await k.look(w, 'keywords', 'tidal', {label: 'wizard-keywords'}); o.typed = (await enter(w, inputOf(w, 'keywords'), 'wizard term')).chips;
            o.step2 = await L.stepTo(w, W.editors); await k.snap(w.page, 'wizard-editors'); for (const i of LISTS) o[`${i} on ${W.editors}`] = (await inputOf(w, i).count()) ? (await k.look(w, i, 'tidal', {label: `wizard-${i}`})).list : 'not there'; return o;
        });
        await k.step(v, 'the queued source published, the page left open', async () => { const o = {}; o.before = (await k.look(u, 'keywords', 'tidal', {label: 'before-publish'})).list; await openPage(v, S.Q.id, 'Title & Abstract'); o.publish = await L.publish(v, {issue: 'Vol. 1 '}); await k.snap(v.page, 'Q-published'); o.after = (await k.look(u, 'keywords', 'tidal', {label: 'after-publish'})).list; return o; });
        await k.step(v, 'a term saved on a published item', async () => { const o = {}; await openPage(v, S.Q.id); await enter(v, inputOf(v, 'keywords'), 'tidal afterthought'); o.save = await save(v); o.after = (await k.look(u, 'keywords', 'tidal', {label: 'after-second-term'})).list; return o; });
        await k.step(v, 'the source unpublished', async () => { const o = {}; await openPage(v, S.Q.id, 'Title & Abstract'); await v.wf.unpublish(W.unpublish); await idle(v.page); await k.snap(v.page, 'Q-unpublished'); o.left = flat(await v.wf.controlsLeft().innerText()); o.after = (await k.look(u, 'keywords', 'tidal', {label: 'after-unpublish'})).list; return o; });
        if (isOJS) await k.step(v, 'the scheduled article\'s issue published', async () => {
            const {IssuesPage} = require(path.join(__dirname, '../../../pages/IdentifiersPages.js')); const o = {}; const p = new IssuesPage(v.page, `${C.t}/en`); await p.open(); await k.snap(v.page, 'issues'); const w = await p.openPublishIssue(/Vol\. 2 No\. 1/); await k.snap(v.page, 'issue-window'); await w.ok(); await idle(v.page); await sleep(1500); await k.snap(v.page, 'issue-published');
            await openPage(v, S.S.id, 'Title & Abstract'); o.left = flat(await v.wf.controlsLeft().innerText()); o.after = (await k.look(u, 'keywords', 'tidal', {label: 'after-issue'})).list; return o;
        });
    });

    // =========================================================================================================== aftersave
    const afterSave = (more) => async (k) => {
        let u, fr;
        const st = (s) => Object.fromEntries(LISTS.map((i) => [i, stored(app, s.pub, VOCAB[i])]).filter(([, v]) => v.length));
        const on = async () => { if (fr) await openFrench(u); const f = await readForm(u.page); return Object.fromEntries(f.fields.filter((x) => x.kind === 'terms').map((x) => [x.id.replace(/^metadata-|-control/g, ''), x.chips.join(' + ')]).filter(([, v]) => v)); };
        /** Add what `add` names, press "Save", read the page five seconds later, press "Save" again with nothing touched, reload. */
        const round = async (s, label, add, {text = null, shut = false} = {}) => {
            const o = {}; const was = fr; if (shut) fr = false; await openPage(u, s.id); if (fr) await openFrench(u); for (const [i, l, x, re] of add) { const b = inputOf(u, i, l); if (re) await pick(u, b, x, re); else await enter(u, b, x); }
            if (text) await inputOf(u, 'type').fill(text); o.before = await on(); await k.snap(u.page, `${label}-1-before`); const n = u.calls.length; const w = u.page.waitForResponse((r) => /\/publications\/\d+$/.test(r.url().split('?')[0]) && r.request().method() !== 'GET').then((r) => r.request().postData()); o.save = (await save(u)).status; o.sent = decodeURIComponent((await w) || '').split('&').filter((x) => /^(keywords|subjects|disciplines|supportingAgencies)/.test(x)).join(' & ').slice(0, 600);
            await sleep(4500); o.pageAfterSave = await on(); await k.snap(u.page, `${label}-2-after-save`); o.lookups = u.calls.slice(n).map((c) => `${c.vocab.replace('submission', '')} ${c.locale} "${c.term}" -> ${c.count}`); o.stored = st(s);
            o.saveAgain = (await save(u)).status; await sleep(3000); o.pageAfterSecond = await on(); await k.snap(u.page, `${label}-3-after-second-save`); o.storedAfterSecond = st(s); fr = was; await openPage(u, s.id); o.reloaded = await on(); await k.snap(u.page, `${label}-4-reloaded`); return o;
        };
        const people = {mgr: ['manager'], au: ['author']};
        const variant = async (letter, name, spec, subs, rounds) => {
            let C; const S = {}; await k.step(k.seedPage, `seed ${name}`, async () => { C = await world(letter, people, spec); for (const [x, y] of Object.entries(subs)) S[x] = await C.sub(x, {...toProd, ...y}); return {t: C.t, S}; });
            fr = !!spec.context; u = await k.as(C, 'mgr'); for (const [label, s, add, o] of rounds) await k.step(u, `${name}: ${label}`, () => round(S[s], `${letter}-${label.replace(/[^a-z]+/gi, '-')}`, add, o));
        };
        if (more) {
            await variant('p', 'Keywords alone, one language', {}, {A: {}, B: {}, C: {}, D: {}}, [['a space after the term', 'A', [['keywords', 'en', 'ocean floor ']]], ['a space before the term', 'B', [['keywords', 'en', ' ocean floor']]], ['signs in the term', 'C', [['keywords', 'en', 'salt & "light" <5']]], ['the same term in capitals', 'D', [['keywords', 'en', 'ocean floor'], ['keywords', 'en', 'OCEAN FLOOR']]]]);
            if (!isOMP) return;
            const on3 = {keywords: 'enable', subjects: 'enable', type: 'enable', thema: 'enable'}; const kept = {keywords: {en: ['kept one', 'kept two']}}; const FJH = ['subjects', 'en', 'FJH', /Historical adventure fiction/];
            await variant('q', 'Thema, one language', {metadata: on3}, {K: kept, P: {published: true, ...issue1, ...kept, subjects: {en: ['kept subject']}}, O: {...kept, subjects: {en: ['kept subject']}}}, [['a category beside keywords', 'K', [FJH]], ['a category on a published book', 'P', [FJH]], ['a category and Type', 'O', [FJH], {text: 'Text'}]]);
            await variant('r', 'Thema, two languages', {context: two, metadata: on3}, {K: {...kept, subjects: {en: ['kept subject'], fr_CA: ['sujet']}}, F: {}}, [['an English category, a French subject there', 'K', [FJH], {shut: true}], ['a category in each language', 'F', [FJH, ['subjects', 'fr_CA', 'FJH', /Fictions et romans/]]]]);
            await k.step(k.seedPage, 'the wizard: a category, as the Author', async () => {
                const C = await world('v', people, {metadata: {keywords: 'request', subjects: 'request', thema: 'enable'}}); const G = await C.draft('G'); const w = await k.as(C, 'au'); await L.openWizard(w, G.id); await L.stepTo(w, W.editors); const b = () => inputOf(w, 'subjects'); const o = {}; const saved = w.page.waitForResponse((r) => /\/publications\/\d+$/.test(r.url().split('?')[0]) && r.request().method() !== 'GET', {timeout: 90_000}).catch(() => null);
                o.picked = (await pick(w, b(), 'FJH', /Historical adventure fiction/)).chips; const r = await saved; o.autosave = r ? r.status() : 'none in 90 s'; await sleep(5000); o.afterAutosave = await chips(b()); o.stored = stored(app, G.pub, VOCAB.subjects); await k.snap(w.page, 'wizard-category'); await L.stepTo(w, 'Review'); await L.stepTo(w, W.editors); o.back = await chips(b()); o.storedNow = stored(app, G.pub, VOCAB.subjects); return o;
            });
            return;
        }
        const pub = {published: true, ...issue1}; const kwPub = {keywords: {en: ['tidal mixing', 'benthic flux']}}; const dup = [['keywords', 'en', 'first'], ['keywords', 'en', 'second'], ['keywords', 'en', 'first']];
        await variant('d', 'as on a new context (Keywords alone), one language', {}, {P: {...pub, ...kwPub}, K: {}, D: {}}, [['two terms', 'K', [['keywords', 'en', 'first'], ['keywords', 'en', 'tidal', /^tidal mixing$/]]], ['one more', 'K', [['keywords', 'en', 'third']]], ['a term twice', 'D', dup], ['on a published item, a term twice', 'P', [['keywords', 'en', 'benthic', /^benthic flux$/]]]]);
        await variant('g', 'Keywords alone, two languages', {context: two}, {P: {...pub, keywords: {en: ['tidal mixing'], fr_CA: ['marée haute']}}, K: {}, D: {keywords: {en: ['first'], fr_CA: ['premier', 'deuxième']}}, N: {keywords: {en: ['first'], fr_CA: ['premier', 'deuxième']}}}, [['an English term twice, the French boxes never opened', 'N', [['keywords', 'en', 'first']], {shut: true}], ['terms in both', 'K', [['keywords', 'en', 'first'], ['keywords', 'fr_CA', 'premier'], ['keywords', 'fr_CA', 'mar', /marée haute/]]], ['an English term twice, French terms there', 'D', [['keywords', 'en', 'first']]]]);
        await variant('a', 'every item on, one language', {metadata: all('enable')}, {P: {...pub, ...kwPub}, K: {}, A: {}}, [['keywords alone', 'K', [['keywords', 'en', 'first'], ['keywords', 'en', 'tidal', /^tidal mixing$/]]], ['every list', 'A', LISTS.map((i) => [i, 'en', `${i} one`])], ['a term twice', 'A', [['keywords', 'en', 'keywords one']]], ['Type changed alone', 'A', [], {text: 'Text'}]]);
        await variant('b', 'every item on, two languages', {context: two, metadata: all('enable')}, {A: {}}, [['every list', 'A', LISTS.flatMap((i) => [[i, 'en', `${i} one`], [i, 'fr_CA', `${i} un`]])], ['one more', 'A', [['keywords', 'en', 'one more']]]]);
        await k.step(k.seedPage, 'the wizard: a term twice, as the Author', async () => {
            const C = await world('w', people); const G = await C.draft('G'); const w = await k.as(C, 'au'); await L.openWizard(w, G.id); await L.stepTo(w, 'Details'); const b = () => inputOf(w, 'keywords'); const o = {}; for (const x of ['first', 'second', 'first']) await enter(w, b(), x); o.typed = await chips(b()); await k.snap(w.page, 'wizard-1');
            const saved = w.page.waitForResponse((r) => /\/publications\/\d+$/.test(r.url().split('?')[0]) && r.request().method() !== 'GET', {timeout: 90_000}).catch(() => null); const r = await saved; o.autosave = r ? r.status() : 'none in 90 s'; await sleep(5000); o.afterAutosave = await chips(b()); o.stored = stored(app, G.pub, VOCAB.keywords); await k.snap(w.page, 'wizard-2');
            await enter(w, b(), 'third'); o.oneMore = await chips(b()); o.next = await (async () => { await L.footerButton(w, 'Continue').click(); await sleep(3000); return L.stepNow(w); })(); await L.stepTo(w, 'Details'); o.back = await chips(b()); o.storedNow = stored(app, G.pub, VOCAB.keywords); await k.snap(w.page, 'wizard-3'); await L.openWizard(w, G.id); await L.stepTo(w, 'Details'); o.reopened = await chips(b()); return o;
        });
        if (isOMP) await variant('h', 'Thema, one language', {metadata: {keywords: 'enable', subjects: 'enable', thema: 'enable'}}, {P: {...pub, subjects: {en: [{thema: 'NH'}]}}, K: {}, F: {}}, [['a category', 'K', [['subjects', 'en', 'FJH', /Historical adventure fiction/]]], ['a category and a free term', 'F', [['subjects', 'en', 'FJH', /Historical adventure fiction/], ['subjects', 'en', 'free words']]], ['a published category', 'F', [['subjects', 'en', 'hist', /^History\s+NH/]]]]);
    };
    await part('aftersave', afterSave(false));
    await part('wipe', afterSave(true));

    // ================================================================================================================ zero
    await part('zero', async (k) => {
        let C, S, u; const kw = () => inputOf(u, 'keywords');
        await k.step(k.seedPage, 'seed', async () => { C = await world('z', {mgr: ['manager'], au: ['author']}); S = await C.sub('W', {...toProd, keywords: {en: ['first', 'second']}}); return {t: C.t, S}; });
        u = await k.as(C, 'mgr');
        await k.step(u, 'the keyword "0" added and saved', async () => { await openPage(u, S.id); const o = {}; const b = kw(); await b.click(); await b.pressSequentially('0'); await sleep(1500); o.list = await options(u.page); await b.press('Enter'); await sleep(600); o.chips = await chips(b); o.save = await save(u); await k.snap(u.page, 'saved'); o.stored = stored(app, S.pub, VOCAB.keywords); await openPage(u, S.id); o.reloaded = await chips(kw()); await k.snap(u.page, 'reloaded'); return o; });
        await k.step(u, 'one more keyword, saved', async () => { const o = {}; o.chips = (await enter(u, kw(), 'third')).chips; o.save = await save(u); const s = await k.snap(u.page, 'second-save'); o.windows = s.text.dialog ? flat(s.text.dialog, 200) : null; o.stored = stored(app, S.pub, VOCAB.keywords); await openPage(u, S.id); o.reloaded = await chips(kw()); await k.snap(u.page, 'second-reloaded'); return o; });
    });

    // =============================================================================================================== erase
    await part('erase', async (k) => {
        let C; const S = {}; let u;
        await k.step(k.seedPage, 'seed', async () => {
            C = await world('e', {mgr: ['manager'], au: ['author']}, {metadata: all('request')}); S.P = await C.sub('P', {...toProd, published: true, ...issue1, keywords: {en: ['tidal mixing']}, subjects: {en: ['tidal subject']}}); S.R = await C.sub('R', {...toProd, published: true, ...issue1, keywords: {en: ['benthic flux']}});
            S.W = await C.sub('W', toProd); S.G = await C.draft('G'); return {t: C.t, S};
        });
        u = await k.as(C, 'mgr');
        /** A letter typed and erased at once; what opens, and what one way out of the field adds. */
        const erased = async (w, item, out, label) => {
            const box = inputOf(w, item); const o = {}; const n = w.calls.length; await box.click(); await w.page.keyboard.press('t'); await w.page.keyboard.press('Backspace'); await sleep(1600); o.lookups = w.calls.slice(n).map((c) => `"${c.term}" -> ${c.count}`); o.field = await box.inputValue(); o.open = await marked(w.page); if (label) await k.snap(w.page, label);
            if (out === 'Enter' || out === 'Tab') await w.page.keyboard.press(out); else if (out === 'click') await w.wf.heading().click(); else if (out === 'Escape') await w.page.keyboard.press('Escape'); await sleep(700); o.chips = await chips(box); o.stillOpen = (await options(w.page)).length; for (const c of o.chips) await remove(w, box, c); return o;
        };
        for (const [s, name] of [[S.W, 'a queued item'], [S.P, 'a published item']]) await k.step(u, `erased at once on ${name}`, async () => { const o = {}; for (const out of ['Tab', 'click', 'Enter', 'Escape', 'Tab']) { await openPage(u, s.id); if (s === S.P) for (const c of await chips(inputOf(u, 'keywords'))) await remove(u, inputOf(u, 'keywords'), c); const r = await erased(u, 'keywords', out, `erased-${s.key}-${out}`); o[o[out] ? `${out} again` : out] = r; } return o; });
        await k.step(u, 'erased at once in the other lists', async () => { await openPage(u, S.W.id); return {subjects: await erased(u, 'subjects', 'Tab', 'erased-subjects'), 'disciplines (nothing published carries one)': await erased(u, 'disciplines', 'Tab', 'erased-disciplines')}; });
        await k.step(u, 'erased while the answer is applied', async () => { const o = {}; for (const i of [1, 2, 3]) { await openPage(u, S.W.id); const box = inputOf(u, 'keywords'); await box.click(); const got = u.page.waitForResponse((r) => /\/vocabs\?/.test(r.url()) && /term=tidal/.test(r.url())); await box.fill('tidal'); await got; await box.press('ControlOrMeta+A'); await box.press('Delete'); await sleep(1500); o[i] = {field: await box.inputValue(), open: await marked(u.page)}; if (i === 1) await k.snap(u.page, 'erased-on-answer'); } return o; });
        await k.step(u, 'erased once the list shows', async () => { const o = {}; for (const i of [1, 2, 3]) { await openPage(u, S.W.id); const box = inputOf(u, 'keywords'); const r = await type(u, box, 'tidal'); await sleep(600); await box.press('ControlOrMeta+A'); await box.press('Delete'); await sleep(1500); o[i] = {shown: r.list, after: await marked(u.page)}; await u.page.keyboard.press('Tab'); await sleep(500); o[i].chips = await chips(box); } return o; });
        await k.step(u, 'the stray chip saved on the published item', async () => {
            await openPage(u, S.R.id); const box = inputOf(u, 'keywords'); const o = {before: await chips(box)}; await box.click(); await u.page.keyboard.press('t'); await u.page.keyboard.press('Backspace'); await sleep(1600); await k.snap(u.page, 'stray-open'); o.open = await marked(u.page); await u.page.keyboard.press('Tab'); await sleep(700); o.chips = await chips(box); await k.snap(u.page, 'stray-chip'); o.save = await save(u); await openPage(u, S.R.id); o.reloaded = await chips(inputOf(u, 'keywords')); await k.snap(u.page, 'stray-reloaded'); o.stored = stored(app, S.R.pub, VOCAB.keywords); return o;
        });
        await k.step(u, 'in the wizard\'s Details, as the Author', async () => { const w = await k.as(C, 'au'); await L.openWizard(w, S.G.id); const o = {step: await L.stepTo(w, 'Details')}; o.tab = await erased(w, 'keywords', 'Tab', 'erased-wizard'); o.enter = await erased(w, 'keywords', 'Enter'); return o; });
    });

    // ================================================================================================================ data
    await part('data', async (k) => {
        let C, S, u; const words = 'Data are in the repository zqdata.';
        await k.step(k.seedPage, 'seed', async () => { C = await world('d', {mgr: ['manager'], au: ['author']}, {metadata: {keywords: 'enable'}}); S = await C.sub('W', toProd); return {t: C.t, S}; });
        u = await k.as(C, 'mgr');
        const page = async (label) => { await openPage(u, S.id); await k.snap(u.page, label); const f = await readForm(u.page); return {fields: names(f), pages: await u.wf.publicationPages(), text: f.fields.some((x) => /^Data/.test(x.label)) ? await L.richText(u.page, DA) : null}; };
        const reader = async (label) => { const r = await launch(app); try { const a = await r.page.goto(app.url(`/index.php/${C.t}/en/${W.kind}/${S.id}`)); await idle(r.page); await k.snap(r.page, label); const t = flat(await r.page.locator('body').innerText(), 20000); return {status: a.status(), block: (t.match(/.{0,45}zqdata\.?.{0,10}/) || ['no statement'])[0], headings: (await r.page.locator('h1,h2,h3').allInnerTexts()).map((x) => flat(x, 50))}; } finally { await r.close(); } };
        const set = async (on) => { await openTab(u); const b = boxNamed(u, BOX.dataAvailability); if ((await b.isChecked()) !== on) await b.click(); await sleep(200); const g = (await readTab(u)).find((x) => /^Data Avail/.test(x.heading)); return {saved: await saveTab(u), boxes: g.boxes, choices: g.choices}; };
        await k.step(u, 'before', () => page('before'));
        await k.step(u, 'ticked', async () => ({tab: await set(true), page: await page('ticked')}));
        await k.step(u, 'typed and saved', async () => { await L.rich(u, DA, words); const s = await save(u); return {s, reloaded: await page('typed')}; });
        await k.step(u, 'published', async () => { await u.wf.selectPage('Title & Abstract'); const p = await L.publish(u, {issue: 'Vol. 1 '}); return {p, reader: await reader('reader-1')}; });
        await k.step(u, 'unticked', async () => ({tab: await set(false), page: await page('unticked'), reader: await reader('reader-2')}));
        await k.step(u, 'saved while the field is away', async () => { const kw = inputOf(u, 'keywords'); await enter(u, kw, 'unrelated'); const s = await save(u); return {s, reader: (await reader('reader-3')).block}; });
        await k.step(u, 'ticked again', async () => ({tab: await set(true), page: await page('ticked-again')}));
        await k.step(u, 'emptied', async () => { await L.rich(u, DA, ' '); await u.page.frameLocator(`[id="${DA}_ifr"]`).locator('body').press('ControlOrMeta+A'); await u.page.keyboard.press('Delete'); const s = await save(u); return {s, page: (await page('emptied')).text, reader: await reader('reader-4')}; });
    });

    // =============================================================================================================== cross
    await part('cross', async (k) => {
        let C; const S = {}; let u, w;
        const mixed = {keywords: 'request', subjects: 'request', disciplines: 'require', agencies: 'enable', coverage: 'request', rights: 'enable', source: 'require', type: 'off', dataAvailability: 'request'};
        await k.step(k.seedPage, 'seed', async () => {
            const urn = {enabled: true, settings: {enablePublicationURN: true, urnPrefix: 'urn:nbn:de:0000-', urnSuffix: 'pattern', urnPublicationSuffixPattern: 'k3.%a', urnCheckNo: false, urnResolver: 'https://nbn-resolving.de/', urnNamespace: 'urn:nbn:de'}};
            if (isOMP) { urn.settings.urnPublicationSuffixPattern = 'k3.%m'; }
            C = await world('c', {mgr: ['manager'], au: ['author'], se: ['sectionEditor']}, {metadata: mixed, enablePublisherId: ['publication'], enableDois: true, doiPrefix: '10.1234', ...(isOPS ? {} : {plugins: {urnpubidplugin: urn}}), ...(isOMP ? {publisher: 'K3 Press', location: 'Vancouver', codeType: 'Proprietary (01)', codeValue: 'K3P'} : {})});
            S.W = await C.sub('W', toProd); S.G = await C.draft('G'); return {t: C.t, S};
        });
        w = await k.as(C, 'au'); u = await k.as(C, 'mgr');
        await k.step(w, 'the wizard at mixed settings', async () => {
            await L.openWizard(w, S.G.id); const o = {}; for (const s of ['Details', W.editors]) { o[s] = await L.stepTo(w, s); await k.snap(w.page, `wizard-${s}`); const f = await readForm(w.page, '.pkpStep:not([hidden])'); o[s] = f.fields.map((x) => `${x.label}${x.required ? ' (required)' : ''}`); } o.page = flat(await w.page.locator('.pkpStep:visible').first().innerText(), 900); return o;
        });
        if (isOPS) await k.step(w, 'the License section', async () => {
            const o = {}; const f = w.page.locator('.pkpFormField:visible').filter({hasText: 'License'}).first(); o.text = flat(await f.innerText(), 900); o.choices = (await f.locator('label').allInnerTexts()).map((x) => flat(x, 80)); await f.getByRole('radio', {name: /^CC Attribution 4\.0/}).first().check(); await sleep(400); await k.snap(w.page, 'wizard-license'); await enter(w, inputOf(w, 'disciplines'), 'A discipline'); await inputOf(w, 'source').fill('A source');
            const rel = w.page.locator('.pkpFormField:visible').filter({hasText: 'Relation status'}).getByRole('radio').first(); if (await rel.count()) await rel.check(); await L.stepTo(w, 'Review'); o.review = await L.reviewNow(w, /licen|creative|CC /i); await k.snap(w.page, 'wizard-review'); if (o.review.submit === 'enabled') o.submitted = await L.submitWizard(w);
            await openPage(u, S.G.id, 'Permissions & Disclosure'); await k.snap(u.page, 'license-on-page'); o.page = (await readForm(u.page)).fields.map((x) => `${x.label}: ${x.value}`); return o;
        });
        await k.step(u, 'Identifiers and Metadata', async () => {
            const o = {}; await openPage(u, S.W.id); await k.snap(u.page, 'metadata'); o.pages = await u.wf.publicationPages(); o.metadata = names(await readForm(u.page));
            if (o.pages.includes('Identifiers')) { await u.wf.selectPage('Identifiers'); await idle(u.page); await sleep(900); await k.snap(u.page, 'identifiers'); const f = await readForm(u.page); o.identifiers = f.fields.map((x) => `${x.label}: ${x.value}`); o.text = f.text; } return o;
        });
        await k.step(u, 'the DOIs page', async () => { const o = {}; o.status = await go(u, 'dois'); const s = await k.snap(u.page, 'dois'); o.main = flat(s.text.main, 400); o.sideMenu = flat(await u.page.locator('nav').first().innerText().catch(() => null), 500); return o; });
        await k.step(u, 'Tools', async () => { const o = {}; o.status = await go(u, 'management/tools'); const s = await k.snap(u.page, 'tools'); o.tabs = (await u.page.getByRole('tab').allInnerTexts()).map((x) => flat(x, 50)); o.main = flat(s.text.main, 300); const p = u.page.getByRole('tab', {name: 'Permissions', exact: true}); if (await p.count()) { await p.click(); await idle(u.page); await sleep(800); const t = await k.snap(u.page, 'tools-permissions'); o.permissions = flat(t.text.main, 500); } return o; });
        if (isOMP) {
            let B; const S2 = {};
            await k.step(u, 'the ONIX file, Thema on and off', async () => {
                B = await world('o', {mgr: ['manager'], au: ['author']}, {metadata: {subjects: 'enable', thema: 'enable'}, publisher: 'K3 Press', location: 'Vancouver', codeType: 'Proprietary (01)', codeValue: 'K3P'}); S2.P = await B.sub('P', {...toProd, published: true, subjects: {en: ['free words', {thema: 'FJH'}]}, publicationFormats: [{name: 'Paperback'}]}); const m = await k.as(B, 'mgr'); const o = {};
                const exp = async (label) => { await go(m, 'management/importexport/plugin/Onix30ExportPlugin'); await k.snap(m.page, `onix-${label}`); const e = m.page.getByRole('tab', {name: /^Export/}); if (await e.count()) { await e.first().click(); await idle(m.page); await sleep(900); } await m.page.locator('input[type=checkbox][name="selectedSubmissions[]"]').first().check({timeout: 15000}); const n = m.page.locator('input[name="validation"]').first(); if (await n.count() && await n.isChecked()) await n.uncheck(); await k.snap(m.page, `onix-${label}-ticked`); await m.page.getByRole('button', {name: /^Export Submissions/}).first().click(); await idle(m.page); await sleep(1500); await k.snap(m.page, `onix-${label}-done`); const get = m.page.getByRole('button', {name: 'Download Exported File', exact: true}); if (!(await get.count())) return flat(await m.page.locator('main').innerText(), 500); const d = m.page.waitForEvent('download', {timeout: 30000}); await get.first().click(); const file = await d; const p = kit.outFile(`onix-${label}.xml`); await file.saveAs(p); const x = require('fs').readFileSync(p, 'utf8'); return (x.match(/<Subject>[\s\S]*?<\/Subject>/g) || ['no Subject']).map((y) => flat(y.replace(/<\/?Subject>/g, ''), 300)); };
                o.on = await exp('on'); o.tab = (await L.setThema(m, 'off')).saved; o.off = await exp('off'); return o;
            });
        }
    });

    // =============================================================================================================== extra
    await part('extra', async (k) => {
        let C, u; const S = {};
        await k.step(k.seedPage, 'seed', async () => { C = await world('q', {mgr: ['manager'], au: ['author']}); S.P = await C.sub('P', {...toProd, published: true, ...issue1}); S.L = await C.sub('L', toProd); return {t: C.t, S}; });
        u = await k.as(C, 'mgr');
        await k.step(u, 'the neighbouring pages of a published item', async () => { await openPage(u, S.P.id); const o = {}; for (const e of await u.wf.publicationPages()) { await u.wf.selectPage(e); await idle(u.page); await sleep(1000); await k.snap(u.page, `published-${e.replace(/[^a-z]+/gi, '-')}`); const t = flat(await u.wf.dialog().innerText(), 6000); o[e] = (t.match(/(Warning: )?This version has been (published|posted)[^.]*\.( [^.]*\.)?/i) || ['no banner'])[0]; } return o; });
        if (!isOJS) await k.step(u, 'scheduled by a date to come, on screen', async () => {
            const pageName = isOMP ? 'Catalog Entry' : 'Preprint entry'; const o = {}; await openPage(u, S.L.id, 'Title & Abstract'); o.pages = await u.wf.publicationPages(); const target = o.pages.find((x) => x.toLowerCase() === pageName.toLowerCase()) || pageName; await u.wf.selectPage(target); await idle(u.page); await sleep(1200); await k.snap(u.page, 'date-page');
            const d = u.page.locator('[id*="datePublished-control"]').first(); o.label = flat(await d.locator('xpath=ancestor::*[contains(@class,"pkpFormField")][last()]').innerText(), 160); await d.fill('2027-06-01'); o.save = (await save(u)).status; await u.wf.selectPage('Title & Abstract'); o.publish = await L.publish(u); await k.snap(u.page, 'date-published'); return o;
        });
        if (isOMP) await k.step(k.seedPage, 'a press made on screen: Thema', async () => {
            const page = k.seedPage; const c = tag('u40vk3n'); await signIn(page, 'admin'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); await page.locator('#contextGridContainer a[id*="createContext"]').first().click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
            const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().fill(`K3 made ${c}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(c); await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); await w; await sleep(2500); await idle(page); const a = {app, ctx: c, page, calls: [], dialogs: []}; const g = async () => (await readTab(a)).filter((x) => /Subjects/.test(x.heading)).map((x) => [x.heading, ...x.boxes, ...x.choices]);
            await openTab(a); const o = {fresh: await g()}; await boxNamed(a, BOX.subjects).check(); await sleep(300); o.subjectsTicked = await g(); await k.snap(page, 'new-press-thema'); await boxNamed(a, L.THEMA.box).check(); await sleep(300); o.themaTicked = await g(); return o;
        });
    });

    // =============================================================================================================== thema
    if (isOMP) await part('thema', async (k) => {
        let C; const S = {}; let u, w; const FJH = /Historical adventure fiction/, FJ = /Adventure \/ action fiction/;
        await k.step(k.seedPage, 'seed', async () => {
            C = await world('h', {mgr: ['manager'], au: ['author']}, {context: two, metadata: {keywords: 'request', subjects: 'request'}}); S.P = await C.sub('P', {...toProd, published: true, keywords: {en: ['tidal mixing']}, subjects: {en: ['tidal mixing', 'Adventure tales', {thema: 'NH'}], fr_CA: ['marée haute']}});
            for (const x of ['W', 'V', 'Z']) S[x] = await C.sub(x, toProd); for (const x of ['G', 'H']) S[x] = await C.draft(x); return {t: C.t, S};
        });
        u = await k.as(C, 'mgr'); w = await k.as(C, 'au'); const sub = () => inputOf(u, 'subjects'); const help = async (x = u) => { const f = (await readForm(x.page, x === u ? null : '.pkpStep:not([hidden])')).fields.find((y) => /^Subjects/.test(y.label)); return {help: f.help, description: f.description}; };
        const reads = async (x, pre, texts, locale = 'en') => { const o = {}; for (const t of texts) o[t] = await k.look(x, 'subjects', t, {locale, label: `${pre}-${locale}-${t}`}); return o; };
        await k.step(u, 'off: a new press', async () => { await openTab(u); await k.snap(u.page, 'tab-off'); const g = (await readTab(u)).filter((y) => /Subjects/.test(y.heading)); await openPage(u, S.W.id); await k.snap(u.page, 'off-page'); return {tab: g, field: await help(), ...await reads(u, 'off', ['FJH', 'Nothing like a code', 'hist', 'tidal'])}; });
        await k.step(u, 'allow: the tab', () => L.setThema(u, 'allow'));
        await k.step(u, 'allow: the lists', async () => { await openPage(u, S.W.id); const s = await k.snap(u.page, 'allow-page'); const o = {fields: names(await readForm(u.page)), field: await help(), ...await reads(u, 'allow', ['FJH', 'fjh', 'adventure', 'tidal', 'a', 'History', 'Historical adventure fiction', 'Nothing like a code'])}; await openFrench(u); o.frenchField = names(await readForm(u.page)); Object.assign(o, {french: await reads(u, 'allow', ['FJH', 'aventure', 'marée'], 'fr_CA'), keywords: await k.look(u, 'keywords', 'FJH')}); return o; });
        await k.step(u, 'allow: chips', async () => { await openPage(u, S.W.id); const o = {}; o.codeEntered = await enter(u, sub(), 'FJM'); o.codeSaved = {save: await save(u), stored: stored(app, S.W.pub)}; o.removed = await remove(u, sub(), 'FJM'); o.clicked = await pick(u, sub(), 'FJH', FJH); o.free = await enter(u, sub(), 'Typed free text'); await k.snap(u.page, 'allow-chips'); o.save = await save(u, {items: [['subjects', 'en']], watch: 5000}); o.stored = stored(app, S.W.pub); await k.snap(u.page, 'allow-chips-saved'); await openPage(u, S.W.id); o.reloaded = await chips(sub()); return o; });
        await k.step(u, 'allow: a category beside its parent', async () => { const o = {}; o.picked = await pick(u, sub(), 'adventure', FJ); o.save = await save(u); await k.snap(u.page, 'allow-parent-refused'); o.stored = stored(app, S.W.pub); o.button = (await readForm(u.page)).save; o.removed = await remove(u, sub(), 'Adventure / action fiction'); o.then = await save(u); await openPage(u, S.W.id); o.reloaded = await chips(sub()); return o; });
        await k.step(u, 'allow: a heading typed in full', async () => { await openPage(u, S.V.id); const o = {}; o.entered = await enter(u, sub(), 'History'); o.byCode = await pick(u, sub(), 'NH', /^\s*History\s/); await k.snap(u.page, 'allow-two-history'); o.save = await save(u, {items: [['subjects', 'en']], watch: 4000}); await openPage(u, S.V.id); await k.snap(u.page, 'allow-two-history-reloaded'); o.reloaded = await chips(sub()); o.stored = stored(app, S.V.pub); return o; });
        await k.step(u, 'allow: a French category', async () => { await openPage(u, S.Z.id); await openFrench(u); const f = inputOf(u, 'subjects', 'fr_CA'); const o = {picked: await pick(u, f, 'FJH', /aventures historiques/)}; o.save = await save(u, {items: [['subjects', 'fr_CA']], watch: 4000}); await k.snap(u.page, 'allow-french'); o.stored = stored(app, S.Z.pub); return o; });
        const wizard = (id) => async (name, f) => { await L.openWizard(w, id); await L.stepTo(w, W.editors); await k.snap(w.page, `${name}-editors`); return f(); };
        await k.step(w, 'allow: the wizard', () => wizard(S.G.id)('allow-wizard', async () => {
            const b = inputOf(w, 'subjects'); const o = {field: await help(w), lists: await reads(w, 'wizard-allow', ['FJH', 'tidal'])}; o.clicked = await pick(w, b, 'FJH', FJH); o.free = await enter(w, b, 'Wizard free text'); o.parent = await pick(w, b, 'adventure', FJ); o.next = await L.stepTo(w, 'Review'); o.review = await L.reviewNow(w); await k.snap(w.page, 'allow-wizard-review'); o.stored = stored(app, S.G.pub);
            await L.stepTo(w, W.editors); await remove(w, inputOf(w, 'subjects'), 'Adventure / action fiction'); await L.stepTo(w, 'Review'); o.review2 = await L.reviewNow(w); await k.snap(w.page, 'allow-wizard-review-2'); return o;
        }));
        await k.step(u, 'only: the tab', () => L.setThema(u, 'only'));
        await k.step(u, 'only: the lists', async () => { await openPage(u, S.W.id); await k.snap(u.page, 'only-page'); return {field: await help(), chips: await chips(sub()), ...await reads(u, 'only', ['FJH', 'tidal', 'Nothing like a code', 'adventure', 'FJM', 'History', 'Historical adventure fiction'])}; });
        await k.step(u, 'only: Enter', async () => { await openPage(u, S.Z.id); const o = {}; for (const t of ['adventure', 'FJM', 'Nothing like a code', 'Historical adventure fiction', 'History']) { const n = u.calls.length; o[t] = await enter(u, sub(), t); await k.snap(u.page, `only-enter-${t.replace(/ /g, '-')}`); } o.notices = (await k.snap(u.page, 'only-entered')).notices; o.save = await save(u); o.stored = stored(app, S.Z.pub); return o; });
        await k.step(u, 'only: a free-text chip saved before', async () => { await openPage(u, S.W.id); const f = await readForm(u.page); const o = {chips: await chips(sub()), marked: f.fields.map((x) => x.error)}; o.save = await save(u); await k.snap(u.page, 'only-free-refused'); o.stored = stored(app, S.W.pub); o.removed = await remove(u, sub(), 'Typed free text'); o.then = await save(u); await openPage(u, S.W.id); o.reloaded = await chips(sub()); return o; });
        await k.step(w, 'only: the wizard, the draft with free text', () => wizard(S.G.id)('only-wizard', async () => {
            const b = inputOf(w, 'subjects'); const o = {field: await help(w), chips: await chips(b), lists: await reads(w, 'wizard-only', ['FJH', 'tidal'])}; o.entered = await enter(w, b, 'Another free text'); o.next = await L.stepTo(w, 'Review'); o.review = await L.reviewNow(w); await k.snap(w.page, 'only-wizard-review'); await L.stepTo(w, W.editors); o.removed = await remove(w, inputOf(w, 'subjects'), 'Wizard free text'); await L.stepTo(w, 'Review'); o.review2 = await L.reviewNow(w); o.submit = o.review2.submit === 'enabled' ? await L.submitWizard(w) : null; await k.snap(w.page, 'only-wizard-submitted'); o.stored = stored(app, S.G.pub); return o;
        }));
        await k.step(w, 'only: the wizard, a category beside its parent', () => wizard(S.H.id)('only-wizard-parent', async () => { const b = inputOf(w, 'subjects'); const o = {}; await pick(w, b, 'FJH', FJH); o.chips = (await pick(w, b, 'adventure', FJ)).chips; o.next = await L.stepTo(w, 'Review'); o.review = await L.reviewNow(w); await k.snap(w.page, 'only-wizard-parent-review'); return o; }));
        await k.step(u, 'subjects off and on with Thema set', async () => { const o = {}; await openTab(u); await boxNamed(u, BOX.subjects).uncheck(); await sleep(300); o.unticked = (await readTab(u)).filter((g) => /Subjects/.test(g.heading)); o.saved = await saveTab(u); o.afterSave = (await readTab(u)).filter((g) => /Subjects/.test(g.heading)); await k.snap(u.page, 'tab-subjects-off'); await openTab(u); o.reloaded = (await readTab(u)).filter((g) => /Subjects/.test(g.heading)); await boxNamed(u, BOX.subjects).check(); await sleep(300); o.back = (await readTab(u)).filter((g) => /Subjects/.test(g.heading)); o.saved2 = await saveTab(u); return o; });
        await k.step(u, 'off again', async () => { const o = {tab: await L.setThema(u, 'off')}; await openPage(u, S.V.id); await k.snap(u.page, 'off-again-page'); o.field = await help(); o.lists = await reads(u, 'off-again', ['hist', 'FJH', 'Nothing like a code']); o.chips = await chips(sub()); for (const c of o.chips) await remove(u, sub(), c); o.clicked = await pick(u, sub(), 'hist', /^History\s/); o.save = await save(u); o.stored = stored(app, S.V.pub); return o; });
    });
});
