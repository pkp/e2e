// U45 on stable-3_5_0, claim check chunk K1: who reaches the DOI screens, the "Setup" tab, the kinds, what a made DOI
// looks like. Spec: lines/stable-3_5_0/docs/specs/U45-dois.md Purpose, Actors, Fields (the "Setup" tab), Rules 1 to 4, 6, 7,
// Settings 1 to 6 and 12, register A1, A2, A9, A32, OPS1 (retired OJS9, OJS14).
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U45-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 PART=arrive \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U45-stable-3_5_0/K1/k1.js
//   then PROBE_RUN=s2 the same. One PART per process (default: all, one after another); every part seeds scratch contexts of
//   its own (tag prefix u45k1), so parts and runs may go side by side (bin/par.sh); no state file is read across parts.
//   The registration XML of parts `patterns` and `reviews` is written by ../../U42-stable-3_5_0/K2/doi-xml.php (read-only).
//
//   arrive    a seeded journal, one made on "Create Journal", publicknowledge (read-only): the Setup tab as it arrives, the
//             DOIs page's warning and its link, "Registration", the agency plugins, the tabs of Distribution, the Masthead
//   roles     every permission level on the DOIs page and Settings: DOIs on, DOIs off, "Permit changes to Settings" unticked;
//             the page's actions as such a manager
//   rule3     no prefix: each field's refused save, the untick, what is stored, the ways out with an unsaved change
//   noprefix  a published item without a prefix, a DOI typed by hand
//   form      the prefixes, every "Automatic DOI Assignment" with every "DOI Format", no kind, the pattern group and refusals
//   kinds     Rule 4: each kind alone, the rows, the actions, the reader pages; {OPS} two versions
//   shape     Rule 6a, 6b: "Default" and "None" by each automatic moment, "Assign DOIs", {OJS} an issue
//   patterns  Rule 6c: every symbol filled and unfilled, initials, any character in the boxes, a corrected pattern
//   reviews   {OJS} Rule 7: completed reviews, the kinds, the expanded view, the registration XML
//   issues    {OJS} an issue's DOI by "Assign DOIs" under "None", and one holding "&" and "'" on the issue's page
//   offmade   works accepted and published with DOIs off, with no kind ticked, and with both on
//   admin     the Site Administrator with the manager role in the context, with only a role below it, and with no role in it, DOIs on and off
//   agency    {OJS OPS} the kinds listed while an agency is chosen; the plugin switched on and off
// Reads only: the script records, the reader judges. Facts: k1-<part>-<run>-<app>.json; snapshots <part>-NN-<name>.
const path = require('path');
const fs = require('fs');
const {execFileSync} = require('child_process');
const {forEachApp, launch, signIn, signOut, screen, shot, record, outFile, loc, note, idle, tag, sql, serverLog} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../../../..');
const LINE = path.resolve(__dirname, '../../../../..');
const T = 30_000;
const PREFIX = '10.1234';
const PARTS = (process.env.PART || 'arrive,roles,rule3,noprefix,form,kinds,shape,patterns,reviews,issues,offmade,admin,agency').split(',');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

const KINDS = {
    ojs: [['Articles', 'Submissions', 'publication'], ['Issues', 'Issues', 'issue'], ['Article galleys, such as a published PDF', 'Article Galleys', 'representation']],
    omp: [['Monographs', 'Submissions', 'publication'], ['Chapters', 'Chapters', 'chapter'], ['Publication Formats', 'Publication Formats', 'representation'], ['Files', 'Files', 'file']],
    ops: [['Preprints', 'Submissions', 'publication'], ['Preprint galleys, such as a published PDF', 'Preprint Galleys', 'representation']],
};
const PLAIN = {
    ojs: {Submissions: '%j.%a', 'Article Galleys': '%j.%a.g%g', Issues: '%j.v%vi%i'},
    omp: {Submissions: '%p.%m', Chapters: '%p.%m.c%c', 'Publication Formats': '%p.%m.f%f', Files: '%p.%m.s%s'},
    ops: {Submissions: '%j.%a', 'Preprint Galleys': '%j.%a.g%g'},
};
const PLAIN_KEYS = {
    ojs: {doiPublicationSuffixPattern: '%j.%a', doiRepresentationSuffixPattern: '%j.%a.g%g', doiIssueSuffixPattern: '%j.v%vi%i'},
    omp: {doiPublicationSuffixPattern: '%p.%m', doiChapterSuffixPattern: '%p.%m.c%c', doiRepresentationSuffixPattern: '%p.%m.f%f', doiSubmissionFileSuffixPattern: '%p.%m.s%s'},
    ops: {doiPublicationSuffixPattern: '%j.%a', doiRepresentationSuffixPattern: '%j.%a.g%g'},
};
const FULL = {
    ojs: {Submissions: '%j.v%vi%i.%Y.a%a.p%p.x%x<x"q\'', 'Article Galleys': '%j.a%a.g%g.f%f&g z', Issues: '%j.v%vi%i.%Y.%a&i'},
    omp: {Submissions: '%p.m%m.x%x<x"q\'', Chapters: '%p.m%m.c%c&c', 'Publication Formats': '%p.m%m.f%f&f', Files: '%p.m%m.s%s.c%c z'},
    ops: {Submissions: '%j.a%a.b%b.x%x<x"q\'', 'Preprint Galleys': '%j.a%a.g%g.f%f&g z'},
};

forEachApp(async (app) => {
    const n = app.name, isOJS = n === 'ojs', isOMP = n === 'omp', isOPS = n === 'ops';
    const {DoiSettings: DoiSettingsBase, DoisPage, recordNotices} = require('../../../pages/DoisPages.js');
    // On 3.5 a form group's heading does not name its fieldset (the legend sits in a div), so the group is found by its text.
    class DoiSettings extends DoiSettingsBase {
        patternGroup() { return this.setup.locator('fieldset.pkpFormGroup').filter({hasText: 'Custom DOI Suffix Pattern'}); }
    }
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    const u = (c, p = '') => app.url(`/index.php/${c}${p}`);
    const strip = (x) => String(x).replace(/^https?:\/\/[^/]+\/index\.php/, '');
    const galleyFile = isOPS ? 'preprint.pdf' : 'article.pdf';
    const accepted = isOPS ? {} : {decisions: ['skipExternalReview']};
    const CT = app.contextTables;
    const slog = serverLog(app);

    // ---------------------------------------------------------------- seeding
    const mkCtx = async (key, spec = {}, people = [['mg', ['manager']], ['au', ['author']]]) => {
        const t = tag(`u45k1${key}`);
        const r = await app.api.createContext({tag: t, ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE'}]} : {}), ...spec, context: {acronym: 'JPK', ...(spec.context || {})}, users: people.map(([k, roles]) => ({username: k === 'admin' ? 'admin' : `${t}${k}`, roles}))});
        return {path: t, id: r.contextId, issues: r.issues, u: (k) => `${t}${k}`};
    };
    let subN = 0;
    const mkSub = async (C, title, extra = {}) => {
        const full = `${title} ${C.path}`;
        const r = await app.api.createSubmission({context: C.path, submitter: C.u('au'), tag: `${C.path}s${++subN}`, title: full, ...extra});
        return {id: r.submissionId, pub: r.publicationId, title: full, chapters: r.chapters, formats: r.publicationFormats, galleys: r.galleys};
    };
    const rich = () => (isOMP
        ? {publicationFormats: [{name: 'PDF', file: galleyFile}], chapters: [{title: 'Chapter with page', page: true}, {title: 'Chapter without page'}]}
        : {galleys: [{label: 'PDF', file: galleyFile}]});
    const ALLKINDS = KINDS[n].map((k) => k[2]);

    for (const part of PARTS) {
        const facts = (k, v) => { record(`k1-${part}`, {[k]: v}, {merge: true}); console.log(`[${n} ${part}] ${k}: ${flat(JSON.stringify(v), 700)}`); };
        const from = slog.mark();
        const {page, close} = await launch(app);
        await recordNotices(page);
        const dialogs = [], bad = [], pageErrors = [];
        page.on('dialog', async (d) => { dialogs.push({type: d.type(), message: d.message(), url: strip(page.url())}); await d.accept().catch(() => {}); });
        page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${strip(r.url())}`); });
        page.on('pageerror', (e) => pageErrors.push(flat(e.message, 300)));
        const takeNotices = () => page.evaluate(() => { const w = /** @type {any} */ (window); const s = (w.__doiNotices || []).slice(); w.__doiNotices = []; return s; }).catch(() => null);
        let snapN = 0;
        const snap = async (name) => {
            const s = await screen(page).catch((e) => ({url: page.url(), screenError: flat(e.message, 300), text: {}}));
            const nm = `${part}-${String(++snapN).padStart(2, '0')}-${name}`;
            record(nm, s); await shot(page, nm).catch(() => {});
            return Object.assign(s, {name: nm});
        };
        const step = async (name, fn) => {
            const b0 = bad.length, e0 = pageErrors.length, d0 = dialogs.length;
            try { facts(name, await fn()); } catch (e) { facts(`${name}.FAILED`, flat(e.stack || e, 1200)); await snap(`zz-failed-${name}`).catch(() => {}); }
            const x = {responses: bad.slice(b0), pageErrors: pageErrors.slice(e0), dialogs: dialogs.slice(d0)};
            if (x.responses.length || x.pageErrors.length || x.dialogs.length) facts(`${name}.extra`, x);
        };
        const as = async (user, C) => {
            if (!user) { await signOut(page).catch(() => {}); return; }
            await signIn(page, user, {contextPath: typeof C === 'string' ? C : C.path}); await idle(page).catch(() => {});
        };
        const go = async (url) => { await page.goto(url); await idle(page).catch(() => {}); await sleep(400); };
        const nav = () => page.evaluate(() => {
            const a = [...document.querySelectorAll('nav a, [role="navigation"] a, aside a')].filter((x) => x.textContent.trim());
            const d = a.filter((x) => x.textContent.trim() === 'DOIs');
            return {dois: d.length, doisVisible: d.some((x) => x.getClientRects().length > 0), settings: a.some((x) => /^(Distribution|Website|Workflow)$/.test(x.textContent.trim()))};
        });

        // ------------------------------------------------------------ Setup tab
        const formState = (panel) => panel.evaluate((root) => {
            const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const inputs = [];
            for (const e of root.querySelectorAll('input, select, textarea')) {
                if (e.type === 'hidden' || e.type === 'submit') continue;
                const choice = e.type === 'checkbox' || e.type === 'radio';
                inputs.push({name: e.name, type: e.type, label: f(e.labels && e.labels[0] ? e.labels[0].innerText : e.getAttribute('aria-label')), value: choice ? e.checked : e.value,
                    visible: e.getClientRects().length > 0, ...(e.tagName === 'SELECT' ? {options: [...e.options].map((o) => f(o.text)), shown: f(e.options[e.selectedIndex] && e.options[e.selectedIndex].text)} : {})});
            }
            const errors = [...root.querySelectorAll('.pkpFieldError')].map((x) => { const w = x.closest('.pkpFormField'); const l = w && w.querySelector('label, legend'); return {field: f(l && l.innerText), text: f(x.innerText)}; }).filter((x) => x.text);
            const foot = root.querySelector('.pkpFormPage__footer');
            const save = [...root.querySelectorAll('button')].find((b) => f(b.innerText) === 'Save');
            return {inputs, errors, footer: f(foot && foot.innerText), saveDisabled: save ? save.disabled : null, text: root.innerText,
                links: [...root.querySelectorAll('a')].map((a) => ({text: f(a.innerText), href: a.getAttribute('href'), target: a.getAttribute('target')}))};
        });
        const brief = (st) => ({shown: st.inputs.filter((i) => i.visible).map((i) => `${i.label}=${i.shown !== undefined ? i.shown : i.value}`), errors: st.errors, saveDisabled: st.saveDisabled});
        const press = async (S, panel = S.setup) => {
            const btn = panel.getByRole('button', {name: 'Save', exact: true});
            if (await btn.isDisabled()) return {saveDisabled: true, errors: (await formState(panel)).errors};
            await takeNotices();
            const r = await S.pressSave(panel);
            await idle(page); await sleep(500);
            const st = await formState(panel);
            return {status: r.status(), body: r.status() >= 400 ? flat(await r.text().catch(() => ''), 300) : undefined, saved: await S.savedStatus(panel).count(), errors: st.errors, footer: st.footer, saveDisabled: st.saveDisabled, notices: await takeNotices()};
        };
        const setKinds = async (S, want) => { for (const [k] of KINDS[n]) await S.kindBox(k).setChecked(want.includes(k)); };

        // ------------------------------------------------------------ DOIs page
        const readList = async () => {
            const P = page.locator('.doiListPanel:visible').first();
            for (let i = 0; i < 40; i++) { const b = P.getByRole('button', {name: /^Show more details about/}); if (!(await b.count())) break; await b.first().click(); await sleep(120); }
            await sleep(300);
            return P.locator('.listPanel__item--doi').evaluateAll((rs) => rs.map((r) => {
                const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
                return {id: r.id, title: f((r.querySelector('.listPanel__itemTitle') || {}).innerText), badge: f((r.querySelector('.listPanel__itemSummary .doiListItem__itemMetadata--badge') || {}).innerText),
                    rows: [...r.querySelectorAll('.listPanel__itemExpanded tbody tr')].map((tr) => ({type: f((tr.querySelector('td') || {}).innerText), doi: (tr.querySelector('input') || {}).value, disabled: (tr.querySelector('input') || {}).disabled})),
                    text: f((r.querySelector('.listPanel__itemExpanded') || {}).innerText), buttons: [...r.querySelectorAll('.listPanel__itemExpanded button')].map((b) => `${f(b.innerText)}${b.disabled ? ' (greyed)' : ''}`)};
            }));
        };
        const readPage = async (C, name) => {
            await go(u(C.path, '/dois')); await sleep(400);
            const out = {url: strip(page.url()), tabs: {}};
            if (/authorizationDenied|login/.test(out.url)) { const s = await snap(name); out.denied = flat(s.text.main, 700).slice(-160); return out; }
            for (const t of (await page.locator('main').getByRole('tab').allInnerTexts()).map((x) => x.trim())) {
                await page.locator('main').getByRole('tab', {name: t, exact: true}).click(); await idle(page); await sleep(500);
                out.tabs[t] = await readList();
                out.snap = (await snap(`${name}-${t.toLowerCase()}`)).name;
            }
            return out;
        };
        const bulkLabels = async () => {
            const b = page.locator('.doiListPanel:visible').first().getByRole('button', {name: 'Bulk Actions'});
            await b.click(); await sleep(400);
            const l = (await page.locator('.pkpDropdown__action:visible').allInnerTexts()).map((x) => x.trim());
            await b.click(); await sleep(300);
            return l;
        };
        const act = async (C, label, ids, name, {type = 'submission', tab = null} = {}) => {
            const D = new DoisPage(page, C.path);
            await go(u(C.path, '/dois')); if (tab) { await page.locator('main').getByRole('tab', {name: tab, exact: true}).click(); await idle(page); }
            await D.expectListSettled();
            await D.tick(ids, type);
            const dlg = await D.chooseBulkAction(label);
            const o = {window: flat(await dlg.innerText(), 400)};
            await snap(`${name}-window`); await takeNotices();
            const w = page.waitForResponse((r) => /\/api\/v1\/dois\//.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
            await dlg.getByRole('button', {name: label, exact: true}).click();
            const r = await w; await idle(page); await sleep(900);
            o.status = r && r.status(); o.body = r && flat(await r.text().catch(() => ''), 400);
            const s = await snap(`${name}-after`); o.snap = s.name; o.dialog = flat(s.text.dialog, 600);
            o.notices = [...new Set([...((await takeNotices()) || []), ...(s.notices || []).map((x) => (typeof x === 'string' ? x : JSON.stringify(x)))])];
            const ok = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}); if (await ok.count()) await ok.first().click().catch(() => {});
            return o;
        };
        const typeDoi = async (C, id, rowType, value, name) => {
            const D = new DoisPage(page, C.path);
            await go(u(C.path, '/dois')); await D.expectListSettled();
            const row = D.row(id); await D.expand(row, id);
            await D.startEditing(row); await D.doiBox(row, rowType).fill(value); await takeNotices();
            const w = page.waitForResponse((r) => /\/api\/v1\/dois/.test(r.url()) && r.request().method() !== 'GET', {timeout: 10_000}).catch(() => null);
            await D.editButton(row).click(); const r = await w; await idle(page); await sleep(900);
            const s = await snap(name);
            const o = {typed: value, status: r && r.status(), method: r && r.request().method(), body: r && r.status() >= 400 ? flat(await r.text().catch(() => ''), 300) : null, same: await D.doiBox(row, rowType).inputValue().catch(() => null), button: flat(await D.editButton(row).innerText().catch(() => null)),
                notices: await takeNotices(), dialog: flat(s.text.dialog, 300)};
            await go(u(C.path, '/dois')); await D.expectListSettled(); await D.expand(D.row(id), id);
            o.reload = await D.doiBox(D.row(id), rowType).inputValue(); o.badge = flat(await D.rowBadge(D.row(id)).innerText());
            return o;
        };
        const WORK = isOJS ? 'Article' : isOMP ? 'Monograph' : 'Preprint';
        const workPath = (id) => (isOJS ? `/article/view/${id}` : isOMP ? `/catalog/book/${id}` : `/preprint/view/${id}`);
        const reader = async (C, p, name) => {
            await go(u(C.path, p)); const s = await snap(name);
            const raw = await (await page.request.get(u(C.path, p))).text();
            return {url: strip(page.url()), lines: (s.text.main || '').split('\n').filter((l) => /doi/i.test(l)).slice(0, 8).map((l) => flat(l, 300)),
                links: await page.locator('a[href*="doi.org"]').evaluateAll((as2) => as2.map((a) => ({text: a.innerText.trim(), href: a.getAttribute('href')}))),
                meta: [...raw.matchAll(/<meta[^>]+(?:citation_doi|Identifier\.DOI)[^>]*>/gi)].map((m) => flat(m[0], 240)),
                cite: flat(await page.locator('.citation_display, .cite, .item.citation').first().innerText().catch(() => null), 500)};
        };
        const oai = async (C) => {
            const x = await (await page.request.get(u(C.path, '/oai?verb=ListRecords&metadataPrefix=oai_dc'))).text();
            return [...x.matchAll(/<dc:(identifier|relation|source)[^>]*>([^<]*10\.[^<]*)</g)].map((m) => `${m[1]} ${m[2]}`).slice(0, 20);
        };
        const xmlDois = (C, id, name) => {
            try {
                const root = path.resolve(REPO, app.root), cfg = path.isAbsolute(app.configFile) ? app.configFile : path.resolve(REPO, app.configFile);
                const x = execFileSync('php', [path.join(LINE, 'shared/playwright/checks/U42-stable-3_5_0/K2/doi-xml.php'), root, C.path, String(id)], {env: {...process.env, PKP_CONFIG_FILE: cfg}, encoding: 'utf8', timeout: 120_000, cwd: root});
                fs.writeFileSync(outFile(`${name}.xml`), x);
                return {length: x.length, dois: [...x.matchAll(/<(doi|identifier|resource|relatedIdentifier)\b[^>]*>([^<]*)</g)].map((m) => `${m[1]} ${m[2]}`), review: (x.match(/review/gi) || []).length};
            } catch (e) { return {error: flat(`${e.message} ${e.stdout || ''}`, 500)}; }
        };
        const wf = (C) => new WorkflowPage(page, C.path, isOPS ? {labels: {publicationGroup: 'Preprint'}} : {});
        const publisherId = async (C, id, value, name) => {
            const w = wf(C); await w.gotoEditorial(id); await w.selectPage('Metadata');
            const box = w.primaryColumn().getByRole('textbox', {name: /Publisher ID/}).first();
            await box.waitFor({timeout: T}); await box.fill(value);
            const r = page.waitForResponse((x) => /\/publications\/\d+/.test(x.url()) && x.request().method() !== 'GET', {timeout: T});
            await w.primaryColumn().getByRole('button', {name: 'Save', exact: true}).first().click();
            const st = (await r).status(); await idle(page); await snap(name); return st;
        };

        try {
            // ======================================================================== arrive
            if (part === 'arrive') {
                const A = await mkCtx('a');
                const read = async (C, key) => {
                    const S = new DoiSettings(page, C.path), o = {};
                    await go(u(C.path, '/management/settings/distribution'));
                    o.distributionTabs = (await page.getByRole('tablist').first().getByRole('tab').allInnerTexts()).map((x) => x.trim());
                    o.nav = await nav();
                    await S.goto('Setup'); await idle(page);
                    const st = await formState(S.setup); o.inputs = st.inputs; o.text = flat(st.text, 3000); o.links = st.links; o.order = await S.setup.locator('legend, label.pkpFormFieldLabel').allInnerTexts().then((a) => a.map((x) => flat(x, 80)));
                    o.snapSetup = (await snap(`${key}-setup`)).name;
                    await S.openSideTab('Registration'); const rg = await formState(S.registration); o.registration = {text: flat(rg.text, 500), inputs: rg.inputs}; await snap(`${key}-registration`);
                    await go(u(C.path, '/dois')); const s = await snap(`${key}-dois`);
                    o.dois = {url: strip(s.url), text: flat(s.text.main, 700), warning: flat(await new DoisPage(page, C.path).prefixWarning().innerText().catch(() => null))};
                    const add = page.getByRole('link', {name: 'Add DOI prefix'});
                    if (await add.count()) { o.bulk = await bulkLabels(); await add.first().click(); await idle(page); await sleep(700); o.addLanding = {url: strip(page.url()), selected: await page.getByRole('tab', {selected: true}).allInnerTexts()}; await snap(`${key}-add-landing`); }
                    await go(u(C.path, '/management/settings/website#plugins')); await sleep(800);
                    o.plugins = await page.locator('tr.gridRow').evaluateAll((rs) => rs.map((r) => ({text: r.innerText.replace(/\s+/g, ' ').trim().slice(0, 130), ticked: [...r.querySelectorAll('input[type=checkbox]')].map((c) => c.checked)})).filter((r) => /crossref|datacite|doi/i.test(r.text)));
                    await snap(`${key}-plugins`);
                    return o;
                };
                await step('seeded', async () => { await as(A.u('mg'), A); return read(A, 'seeded'); });
                await step('unsaved-choices', async () => {
                    const S = new DoiSettings(page, A.path), o = {}; await S.goto('Setup');
                    for (const f of ['Default', 'None', 'Custom pattern']) { await S.formatRadio(f).check(); await sleep(250); o[f] = {group: await S.patternGroup().count(), ...brief(await formState(S.setup))}; await snap(`choice-${f.split(' ')[0]}`); }
                    o.help = flat(await S.patternGroup().innerText(), 2500);
                    await S.enableBox().uncheck(); await sleep(250); o.untickedCustom = brief(await formState(S.setup)); await snap('unticked-custom');
                    await S.enableBox().check(); await S.formatRadio('Default').check(); await S.enableBox().uncheck(); await sleep(250); o.untickedDefault = brief(await formState(S.setup)); await snap('unticked-default');
                    return o;
                });
                await step('masthead', async () => {
                    await go(u(A.path, '/management/settings/context')); const s = await snap('masthead');
                    return {url: strip(s.url), labels: await page.locator('main label:visible, main legend:visible').allInnerTexts().then((a) => a.map((x) => flat(x, 60))), nav: await page.locator('nav a').allInnerTexts().then((a) => a.map((x) => x.trim()).filter(Boolean).slice(-22))};
                });
                await step('admin-role', async () => ({seeded: sql(app, `select ug.role_id, ug.context_id from user_user_groups uug join user_groups ug on ug.user_group_id=uug.user_group_id join users us on us.user_id=uug.user_id where us.username='admin' and ug.context_id=${A.id}`),
                    pk: sql(app, `select ug.role_id from user_user_groups uug join user_groups ug on ug.user_group_id=uug.user_group_id join users us on us.user_id=uug.user_id join ${CT.table} c on c.${CT.id}=ug.context_id where us.username='admin' and c.path='${app.contextPath}'`)}));
                await step('created', async () => {
                    const c = `${tag('u45k1w')}`; await as('admin', A);
                    await go(app.url('/index.php/index/en/admin/contexts'));
                    await page.getByRole('link', {name: isOJS ? 'Create Journal' : isOMP ? 'Create Press' : 'Create Server', exact: true}).click();
                    await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
                    const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first();
                    await f.locator('[id^="context-name-control"]').first().fill(`K1 made ${c}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(c);
                    await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
                    await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
                    const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await sleep(2000); await idle(page);
                    const o = {status: r.status(), landed: strip(page.url())};
                    Object.assign(o, await read({path: c}, 'created'));
                    o.adminRole = sql(app, `select ug.role_id from user_user_groups uug join user_groups ug on ug.user_group_id=uug.user_group_id join users us on us.user_id=uug.user_id join ${CT.table} c on c.${CT.id}=ug.context_id where us.username='admin' and c.path='${c}'`);
                    return o;
                });
                await step('publicknowledge', async () => { await as(isOPS || isOMP || isOJS ? 'manager.maya' : 'admin', app.contextPath); return read({path: app.contextPath}, 'pk'); });
            }

            // ======================================================================== roles
            if (part === 'roles') {
                const roster = isOPS ? [['mg', ['manager']], ['se', ['sectionEditor']], ['eb', ['editorialBoardMember']], ['au', ['author']], ['rd', ['reader']]]
                    : [['mg', ['manager']], ['ed', ['editor']], ['pe', ['productionEditor']], ['se', ['sectionEditor']], ['ce', ['copyeditor']], ['fu', ['funding']], ['rv', ['externalReviewer']], ['au', ['author']], ['rd', ['reader']],
                        ...(isOJS ? [['ge', ['guestEditor']], ['sm', ['subscriptionManager']]] : [['ve', ['volumeEditor']], ['ir', ['internalReviewer']]])];
                const custom = {customRoles: [{key: 'cm', level: 'manager', name: 'Custom Manager', abbrev: 'CuM'}]};
                const agency = isOMP ? {} : {plugins: {crossrefplugin: {enabled: true, settings: {depositorName: 'K1 Dep', depositorEmail: 'k1dep@mail.test'}}}, registrationAgency: 'crossrefplugin', ...(isOJS ? {publisherInstitution: 'K1 Pub', onlineIssn: '0378-5955'} : {})};
                const ON = await mkCtx('ron', {...custom}, [...roster, ['cm', ['cm']]]);
                const OFF = await mkCtx('rof', {enableDois: false, ...custom}, [...roster, ['cm', ['cm']]]);
                const PX = await mkCtx('rpx', {doiPrefix: PREFIX, doiCreationTime: 'never', ...custom, ...agency, ...(isOPS ? {} : {roles: {editor: {permitSettings: false}, productionEditor: {permitSettings: false}}})}, [...roster, ['cm', ['cm']]]);
                const W = []; for (let i = 0; i < 2; i++) W.push(await mkSub(PX, `K1 roles ${i + 1}`, {published: true}));
                const level = async (C, key, who, user) => {
                    await as(user, C); const o = {who};
                    if (user) { await go(u(C.path, '/submissions')); o.landed = strip(page.url()); o.nav = await nav(); }
                    await go(u(C.path, '/dois')); let s = await snap(`${key}-${who}-dois`); o.dois = {url: strip(s.url), text: flat(s.text.main, 900).slice(-130), heading: await page.locator('h1').first().innerText().catch(() => null)};
                    if (/\/dois$/.test(o.dois.url)) { o.bulk = await bulkLabels(); const rows = await readList(); o.rowButtons = rows.map((r) => r.buttons); o.buttons = await page.locator('main').getByRole('button').allInnerTexts().then((a) => a.map((x) => flat(x, 40)).filter(Boolean)); }
                    const add = page.getByRole('link', {name: 'Add DOI prefix'});
                    if (await add.count()) { await add.first().click(); await idle(page); await sleep(500); o.addLink = strip(page.url()); await snap(`${key}-${who}-add`); }
                    await go(u(C.path, '/management/settings/distribution')); s = await snap(`${key}-${who}-settings`); o.settings = {url: strip(s.url), text: flat(s.text.main, 900).slice(-130), doisTab: await page.getByRole('tab', {name: 'DOIs', exact: true}).count()};
                    return o;
                };
                const everyone = ['admin', ...roster.map(([k]) => k), 'cm', 'out'];
                for (const [C, key] of [[ON, 'on'], [OFF, 'off']]) for (const w of everyone) await step(`${key}-${w}`, () => level(C, key, w, w === 'out' ? null : w === 'admin' ? 'admin' : C.u(w)));
                for (const w of ['admin', 'mg', ...(isOPS ? [] : ['ed', 'pe']), 'cm']) await step(`px-${w}`, () => level(PX, 'px', w, w === 'admin' ? 'admin' : PX.u(w)));
                // the page's actions as a manager-level role without "Permit changes to Settings"
                const lim = isOPS ? 'cm' : 'ed';
                await step('limited-actions', async () => {
                    await as(PX.u(lim), PX); const o = {who: lim};
                    o.assign = await act(PX, 'Assign DOIs', W.map((w) => w.id), 'lim-assign');
                    o.type = await typeDoi(PX, W[0].id, WORK, `${PREFIX}/${PX.path}typed`, 'lim-typed');
                    o.clear = await typeDoi(PX, W[0].id, WORK, '', 'lim-cleared');
                    o.registered = await act(PX, 'Mark DOIs Registered', [W[1].id], 'lim-registered');
                    o.afterRegistered = (await readPage(PX, 'lim-after')).tabs;
                    o.unregistered = await act(PX, 'Mark DOIs Unregistered', [W[1].id], 'lim-unregistered');
                    if (!isOMP) { o.exported = await act(PX, 'Export DOIs', [W[1].id], 'lim-export'); o.deposit = await act(PX, 'Deposit DOIs', [W[1].id], 'lim-deposit'); o.end = (await readPage(PX, 'lim-end')).tabs; }
                    return o;
                });
            }

            // ======================================================================== rule3
            if (part === 'rule3') {
                const A = await mkCtx('t'); const S = new DoiSettings(page, A.path); await as(A.u('mg'), A);
                const change = {
                    'Items with DOIs': async () => S.kindBox(KINDS[n][1][0]).check(),
                    'Automatic DOI Assignment': async () => S.creationTimeSelect().selectOption({label: 'Never'}),
                    'DOI Format': async () => S.formatRadio('None').check(),
                    ...(isOPS ? {'DOI Versioning': async () => S.versioningRadio('No').check()} : {}),
                };
                await step('refused-each', async () => { const o = {}; for (const [k, f] of Object.entries(change)) { await S.goto('Setup'); await f(); o[k] = await press(S); await snap(`refused-${k.split(' ')[0]}`); } await S.goto('Setup'); o.nothingChanged = await press(S); return o; });
                await step('untick-saves-the-rest', async () => {
                    const o = {}; await S.goto('Setup'); for (const f of Object.values(change)) await f();
                    o.refused = await press(S); await S.enableBox().uncheck(); await sleep(200); o.messageAfterUntick = brief(await formState(S.setup)); await snap('untick-clears');
                    o.offSave = await press(S); o.navSamePage = await nav(); await snap('off-saved');
                    await page.reload(); await idle(page); await sleep(500); o.navReload = await nav();
                    o.page = await readPage(A, 'off'); await S.goto('Setup'); o.offForm = brief(await formState(S.setup));
                    await S.enableBox().check(); await sleep(250); o.reticked = brief(await formState(S.setup)); await snap('reticked'); o.retickSave = await press(S); await snap('retick-refused');
                    await S.prefixBox().fill(PREFIX); o.prefixSave = await press(S); o.navOnSamePage = await nav(); await page.reload(); await idle(page); o.navOnReload = await nav(); return o;
                });
                await step('unsaved-stays', async () => {
                    const o = {}; await S.goto('Setup'); await S.prefixBox().fill('10.7777'); await S.creationTimeSelect().selectOption({label: 'Upon publication'}); await S.kindBox(KINDS[n][1][0]).uncheck();
                    o.typed = brief(await formState(S.setup)); await S.openSideTab('Registration'); await sleep(300); await S.openSideTab('Setup'); o.afterSide = brief(await formState(S.setup));
                    const other = (await page.getByRole('tablist').first().getByRole('tab').allInnerTexts()).map((x) => x.trim()).find((x) => x && x !== 'DOIs');
                    await page.getByRole('tab', {name: other, exact: true}).first().click(); await idle(page); await page.getByRole('tab', {name: 'DOIs', exact: true}).click(); await sleep(300); o.other = other; o.afterTop = brief(await formState(S.setup)); await snap('unsaved-kept'); return o;
                });
                for (const [way, blur] of [['side menu, caret in the box', false], ['side menu, caret out', true], ['reload', true], ['back', true]]) await step(`leave ${way}`, async () => {
                    const d0 = dialogs.length;
                    if (way === 'back') { await go(u(A.path, '/dois')); await page.locator('nav a').filter({hasText: /^\s*Distribution\s*$/}).first().evaluate((a) => a.click()); await page.waitForURL(/distribution/); await idle(page); await S.openSideTab('Setup'); } else await S.goto('Setup');
                    const before = await S.prefixBox().inputValue(); await S.prefixBox().click(); await page.keyboard.press('End'); await page.keyboard.type('9'); if (blur) await page.keyboard.press('Tab');
                    if (way === 'reload') await page.reload(); else if (way === 'back') await page.goBack(); else await page.locator('nav a').filter({hasText: /^\s*DOIs\s*$/}).first().click();
                    await idle(page); await sleep(700); const landed = strip(page.url()); const s = await snap(`leave-${way.replace(/\W+/g, '-')}`);
                    await S.goto('Setup'); return {before, landed, dialogs: dialogs.slice(d0), window: flat(s.text.dialog, 200), notices: s.notices, after: await S.prefixBox().inputValue()};
                });
            }

            // ======================================================================== noprefix
            if (part === 'noprefix') {
                const Z = await mkCtx('z', {}); const w1 = await mkSub(Z, 'K1 Z published', {published: true}); const w2 = await mkSub(Z, 'K1 Z accepted', accepted);
                await as(Z.u('mg'), Z);
                await step('page', async () => { const o = await readPage(Z, 'noprefix'); o.warning = flat(await new DoisPage(page, Z.path).prefixWarning().innerText()); o.bulk = await bulkLabels(); return o; });
                await step('typed', async () => typeDoi(Z, w1.id, WORK, `10.5555/${Z.path}`, 'typed'));
                await step('typed-accepted', async () => typeDoi(Z, w2.id, WORK, `10.5555/${Z.path}b`, 'typed-accepted'));
                await step('reader', async () => { await as(null); return reader(Z, workPath(w1.id), 'reader'); });
            }

            // ======================================================================== form
            if (part === 'form') {
                const C = await mkCtx('c', {}); const S = new DoiSettings(page, C.path); await as(C.u('mg'), C); await S.goto('Setup');
                await step('prefixes', async () => {
                    const o = {};
                    for (const p of ['10.123', '10.12345678', '11.1234', '10.1234/', '10.12a4', '10.1234567', ' 10.1234 ', '10.1234']) {
                        await S.prefixBox().fill(p); const r = await press(S); await snap(`prefix-${p.trim().replace(/\W+/g, '_')}`); await S.goto('Setup'); o[`"${p}"`] = {...r, reload: await S.prefixBox().inputValue()};
                    }
                    await S.prefixBox().fill(''); o.emptied = await press(S); await S.goto('Setup'); return o;
                });
                await step('pairs', async () => {
                    const o = {}; const times = await S.creationTimeOptions();
                    for (const f of ['Default', 'None', 'Custom pattern']) for (const t of times) {
                        await S.creationTimeSelect().selectOption({label: t}); await S.formatRadio(f).check(); if (f === 'Custom pattern') await S.patternBox('Submissions').fill(PLAIN[n].Submissions);
                        const r = await press(S); await S.goto('Setup'); const st = await formState(S.setup);
                        o[`${t} / ${f}`] = {status: r.status, saved: r.saved, errors: r.errors, reload: `${st.inputs.find((i) => i.name === 'doiCreationTime').shown} / ${st.inputs.filter((i) => i.name === 'doiSuffixType' && i.value).map((i) => i.label)}`};
                    }
                    return o;
                });
                if (isOPS) await step('versioning', async () => { const o = {}; for (const v of ['No', 'Yes']) { await S.versioningRadio(v).check(); const r = await press(S); await S.goto('Setup'); o[v] = {status: r.status, reloadYes: await S.versioningRadio('Yes').isChecked(), reloadNo: await S.versioningRadio('No').isChecked()}; } return o; });
                await step('none-link', async () => { await S.formatRadio('None').check(); const a = S.managementPageLink(); await loc(page, 'Setup tab: "DOI management page" link', a); const o = {href: strip(await a.getAttribute('href')), target: await a.getAttribute('target')}; await a.click(); await idle(page); await sleep(500); o.landed = strip(page.url()); await snap('none-link'); await S.goto('Setup'); return o; });
                await step('no-kind', async () => { const o = {}; await setKinds(S, []); o.save = await press(S); o.navSamePage = await nav(); await page.reload(); await idle(page); await sleep(400); o.navReload = await nav(); o.page = await readPage(C, 'nokind'); await S.goto('Setup'); o.form = brief(await formState(S.setup)); await setKinds(S, [KINDS[n][0][0]]); o.back = await press(S); await page.reload(); await idle(page); o.navBack = await nav(); await S.goto('Setup'); return o; });
                const second = KINDS[n][KINDS[n].length - 1];
                await step('pattern-refusals', async () => {
                    const o = {second: second[0]}; await S.formatRadio('Custom pattern').check(); for (const [, b] of KINDS[n]) await S.patternBox(b).fill('');
                    o.firstKindOnly = await press(S); await snap('pattern-first-refused'); await S.goto('Setup');
                    await S.formatRadio('Custom pattern').check(); await setKinds(S, KINDS[n].map((k) => k[0])); for (const [, b] of KINDS[n]) await S.patternBox(b).fill('');
                    o.allEmpty = await press(S); await snap('pattern-all-refused');
                    for (const [, b] of KINDS[n]) if (b !== second[1]) await S.patternBox(b).fill(PLAIN[n][b]);
                    o.othersFilled = brief(await formState(S.setup)); await S.kindBox(second[0]).uncheck(); await sleep(250); o.kindUnticked = brief(await formState(S.setup)); await snap('pattern-kind-unticked');
                    const b = S.patternBox(second[1]); await b.click(); await page.keyboard.type('x'); o.typed = (await formState(S.setup)).saveDisabled; await page.keyboard.press('Backspace'); await sleep(250); o.emptied = brief(await formState(S.setup)); o.save = await press(S); await snap('pattern-saved-kind-off');
                    await S.goto('Setup'); o.reload = brief(await formState(S.setup)); return o;
                });
                await step('pattern-kind-ticked-typed-emptied', async () => { const o = {}; await S.kindBox(second[0]).check(); o.refused = await press(S); const b = S.patternBox(second[1]); await b.click(); await page.keyboard.type('x'); await page.keyboard.press('Backspace'); await sleep(250); o.pressable = !(await formState(S.setup)).saveDisabled; o.again = await press(S); await S.goto('Setup'); return o; });
                await step('group-with-dois-off', async () => {
                    const o = {}; await S.enableBox().uncheck(); await sleep(250); o.before = brief(await formState(S.setup)); await snap('off-custom-unsaved'); o.save = await press(S); o.after = brief(await formState(S.setup)); await S.goto('Setup'); const st = await formState(S.setup); o.reload = brief(st); o.reloadHelp = /Enter a custom suffix pattern/.test(st.text); await snap('off-custom-reloaded');
                    await S.enableBox().check(); await S.formatRadio('Default').check(); await sleep(200); await S.enableBox().uncheck(); await sleep(200); o.default = brief(await formState(S.setup)); o.defaultSave = await press(S); await S.goto('Setup'); o.defaultReload = brief(await formState(S.setup)); return o;
                });
            }

            // ======================================================================== kinds
            if (part === 'kinds') {
                const K = await mkCtx('k', {doiPrefix: PREFIX, doiCreationTime: 'never', enabledDoiTypes: ALLKINDS, ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 1, number: 2, year: 2026}]} : {})});
                const w1 = await mkSub(K, 'K1 one', {published: true, ...rich()}); const w2 = await mkSub(K, 'K1 two', {...accepted, ...rich()}); const w3 = isOPS ? null : await mkSub(K, 'K1 three', {});
                facts('seed', {K: K.path, w1, w2, w3, issues: K.issues}); const S = new DoiSettings(page, K.path); await as(K.u('mg'), K);
                const only = async (labels) => { await S.goto('Setup'); await setKinds(S, labels); return (await press(S)).status; };
                const every = KINDS[n].map((k) => k[0]);
                await step('assign-all', async () => { const o = {works: await act(K, 'Assign DOIs', [w1.id], 'all-assign')}; if (isOJS) o.issue = await act(K, 'Assign DOIs', [K.issues[0].id], 'all-assign-issue', {type: 'issue', tab: 'Issues'}); o.page = await readPage(K, 'all'); return o; });
                for (const k of every) await step(`only ${k}`, async () => ({save: await only([k]), page: await readPage(K, `only-${k.split(' ').slice(-1)[0].toLowerCase()}`)}));
                const last = every[every.length - 1];
                await step('actions-leave-the-rest', async () => {
                    const o = {save: await only([last]), kind: last}; o.mark = await act(K, 'Mark DOIs Registered', [w1.id], 'kind-mark'); o.page = await readPage(K, 'kind-marked'); o.db = sql(app, `select doi, status from dois where context_id=${K.id} order by doi_id`);
                    await only([every[0]]); o.assignFirstOnly = await act(K, 'Assign DOIs', [w2.id], 'kind-assign'); await only(every); o.all = await readPage(K, 'all-again'); return o;
                });
                await step('reader-kinds-unticked', async () => {
                    const o = {save: await only([last])}; await as(null); o.work = await reader(K, workPath(w1.id), 'reader-work'); if (isOJS) o.issue = await reader(K, `/issue/view/${K.issues[0].id}`, 'reader-issue');
                    if (isOMP) o.chapter = await reader(K, `/catalog/book/${w1.id}/chapter/${w1.chapters && w1.chapters[0].id}`, 'reader-chapter'); return o;
                });
                await step('reader-dois-off', async () => { await as(K.u('mg'), K); await S.goto('Setup'); await S.enableBox().uncheck(); const o = {save: (await press(S)).status}; await as(null); o.work = await reader(K, workPath(w1.id), 'reader-work-off'); if (isOJS) o.issue = await reader(K, `/issue/view/${K.issues[0].id}`, 'reader-issue-off'); await as(K.u('mg'), K); await S.goto('Setup'); await S.enableBox().check(); await setKinds(S, every); o.on = (await press(S)).status; o.page = await readPage(K, 'on-again'); return o; });
                if (isOPS) await step('versions', async () => {
                    const P = require(path.join(LINE, 'apps/ops/playwright/pages/PublicationPages.js')); const o = {};
                    await P.openPublicationPage(page, K.path, w1.id, w1.pub); const v = await P.createNewVersion(page); o.newPub = v.id;
                    const readV = async (nm) => { const r = {list: (await readPage(K, nm)).tabs}; const D = new DoisPage(page, K.path), row = D.row(w1.id); if (await D.viewAllButton(row).count()) { await D.viewAllButton(row).click(); await sleep(600); const s = await snap(`${nm}-window`); r.window = flat(s.text.dialog, 700); r.boxes = await page.getByRole('dialog').last().locator('input[type="text"]').evaluateAll((a) => a.map((i) => i.value)); } return r; };
                    o.unposted = await readV('v2-unposted'); o.assignUnposted = await act(K, 'Assign DOIs', [w1.id], 'v2-assign-unposted'); o.afterUnposted = await readV('v2-unposted-assigned');
                    await P.openPublicationPage(page, K.path, w1.id, v.id); await P.postPreprint(page); o.assignPosted = await act(K, 'Assign DOIs', [w1.id], 'v2-assign-posted'); o.posted = await readV('v2-posted');
                    o.db = sql(app, `select p.publication_id, p.version, p.status, d.doi from publications p left join dois d on d.doi_id=p.doi_id where p.submission_id=${w1.id} order by 1`); return o;
                });
            }

            // ======================================================================== shape
            if (part === 'shape') {
                const iss = isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 1, number: 2, year: 2026}]} : {};
                const mk = async (key, spec) => { const C = await mkCtx(key, {doiPrefix: PREFIX, enabledDoiTypes: ALLKINDS, plugins: {citationstylelanguageplugin: {enabled: true}}, ...iss, ...spec}); C.a = await mkSub(C, 'K1 accepted', {...accepted, ...rich()}); C.p = await mkSub(C, 'K1 published', {published: true, ...rich()}); C.q = await mkSub(C, 'K1 published two', {published: true}); return C; };
                const readIssuePublish = async (C, nm) => { const {IssuesScreen} = require(path.join(LINE, 'apps/ojs/playwright/pages/PublishSchedulePages.js')); await new IssuesScreen(page, C.path).publish('Vol. 1 No. 2 (2026)'); await snap(`${nm}-issue-published`); return (await readPage(C, `${nm}-after-issue`)).tabs.Issues; };
                for (const [fmt, short] of [['default', 'd'], ['none', 'n']]) {
                    for (const time of ['copyediting', 'publication', 'never']) await step(`${fmt}-${time}`, async () => {
                        const C = await mk(`${short}${time[0]}`, {doiSuffixType: fmt, doiCreationTime: isOPS && time === 'copyediting' ? 'production' : time}); await as(C.u('mg'), C); const nm = `${fmt}-${time}`; const o = {ctx: C.path, made: await readPage(C, `${nm}-made`)};
                        if (time === 'never') { o.assign = await act(C, 'Assign DOIs', [C.a.id, C.p.id, C.q.id], `${nm}-assign`); if (isOJS) o.assignIssue = await act(C, 'Assign DOIs', [C.issues[0].id], `${nm}-assign-issue`, {type: 'issue', tab: 'Issues'}); o.after = await readPage(C, `${nm}-assigned`); }
                        if (isOJS && time !== 'publication') o.issuePublished = await readIssuePublish(C, nm);
                        if (time === 'never') { await as(null); o.reader = await reader(C, workPath(C.p.id), `${nm}-reader`); if (isOJS) o.readerIssue = await reader(C, `/issue/view/${C.issues[0].id}`, `${nm}-reader-issue`); o.oai = await oai(C); }
                        return o;
                    });
                }
            }

            // ======================================================================== patterns
            if (part === 'patterns') {
                const base = {doiPrefix: PREFIX, doiCreationTime: 'never', doiSuffixType: 'customPattern', ...PLAIN_KEYS[n], enabledDoiTypes: ALLKINDS, enablePublisherId: ['publication']};
                const M = await mkCtx('m', {...base, plugins: {citationstylelanguageplugin: {enabled: true}}, ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 1, number: 2, year: 2026}, {volume: 7, number: 3, year: 2027}]} : {})});
                M.w = []; M.w.push(await mkSub(M, 'K1 full', {published: true, ...rich()})); for (const x of ['pid', 'nopid', 'pages', 'dash', 'hand']) M.w.push(await mkSub(M, `K1 ${x}`, accepted));
                const [full, pid, nopid, pages, dash, hand] = M.w; const f2 = await mkSub(M, 'K1 plainx', {published: true}); const S = new DoiSettings(page, M.path); await as(M.u('mg'), M);
                const setPattern = async (set, nm) => { await S.goto('Setup'); for (const [b, v] of Object.entries(set)) await S.patternBox(b).fill(v); const o = {save: await press(S)}; const get = async () => { const r = {}; for (const [, b] of KINDS[n]) r[b] = await S.patternBox(b).inputValue(); return r; }; o.same = await get(); await snap(`${nm}-saved`); await S.goto('Setup'); await sleep(300); o.reload = await get(); return o; };
                const rowOf = (pg, w) => Object.values(pg.tabs).flat().filter((r) => r.id.endsWith(`submission-${w.id}`)).map((r) => ({badge: r.badge, rows: r.rows}));
                await step('initials', async () => {
                    const o = {};
                    for (const [k, a] of [['j', 'J&K q'], ['y', 'ЖПК'], ['s', 'AB/C-d_1.']]) { const C = await mkCtx(k, {doiPrefix: PREFIX, doiCreationTime: 'never', doiSuffixType: 'customPattern', doiPublicationSuffixPattern: PLAIN[n].Submissions, context: {acronym: a}}); const w = await mkSub(C, 'K1 initials', {published: true}); await as(C.u('mg'), C); const r = await act(C, 'Assign DOIs', [w.id], `initials-${k}`); o[a] = {id: w.id, notices: r.notices, row: rowOf(await readPage(C, `initials-${k}`), w)}; }
                    await as(M.u('mg'), M); return o;
                });
                await step('publisher-id', async () => publisherId(M, pid.id, 'pidK1', 'publisher-id'));
                if (isOJS) await step('issue-page', async () => {
                    const {PublishScreen} = require(path.join(LINE, 'apps/ojs/playwright/pages/PublishSchedulePages.js')); const w = new PublishScreen(page, M.path); const o = {};
                    for (const [s, v] of [[pages, '12-34'], [dash, '12\u201334']]) { await w.gotoEditorial(s.id); await w.openIssuePage(); await w.assignIssueOnPage('Assign to Issue', 'Vol. 1 No. 2 (2026)'); await w.saveEntry('pages', v); o[v] = (await snap(`issue-page-${s.id}`)).name; }
                    return o;
                });
                await step('any-character', async () => {
                    const o = {set: await setPattern(FULL[n], 'full')}; o.assign = await act(M, 'Assign DOIs', [full.id, pid.id], 'full-assign'); if (isOJS) { o.noIssue = o.assign.dialog; o.assign2 = await act(M, 'Assign DOIs', [full.id], 'full-assign2'); o.issue = await act(M, 'Assign DOIs', [M.issues[0].id], 'full-assign-issue', {type: 'issue', tab: 'Issues'}); }
                    const pg = await readPage(M, 'full'); o.full = rowOf(pg, full); o.pid = rowOf(pg, pid); if (isOJS) o.issues = pg.tabs.Issues.map((i) => ({title: i.title, badge: i.badge, rows: i.rows}));
                    o.db = sql(app, `select submission_id, publication_id from publications where submission_id in (${full.id},${pid.id}) order by 1`); return o;
                });
                await step('publisher-id-symbol', async () => { const set = Object.fromEntries(KINDS[n].map(([, b]) => [b, PLAIN[n][b]])); set.Submissions = 'k2.%x'; const o = {set: await setPattern(set, 'pid')}; o.assign = await act(M, 'Assign DOIs', isOJS ? [pid.id, nopid.id, f2.id] : [nopid.id, f2.id], 'pid-assign'); const pg = await readPage(M, 'pid'); o.pid = rowOf(pg, pid); o.nopid = rowOf(pg, nopid); o.published = rowOf(pg, f2); await as(null); o.reader = await reader(M, workPath(f2.id), 'pid-reader'); o.oai = await oai(M); await as(M.u('mg'), M); return o; });
                if (!isOJS) await step('publisher-id-filled', async () => { const w = await mkSub(M, 'K1 filled', accepted); await publisherId(M, w.id, 'pidK1b', 'publisher-id-b'); const r = await act(M, 'Assign DOIs', [w.id], 'pid-filled'); return {notices: r.notices, row: rowOf(await readPage(M, 'pid-filled'), w)}; });
                if (isOJS) await step('pages-symbol', async () => { const o = {set: await setPattern({Submissions: '%j.%p'}, 'pages')}; const w = await mkSub(M, 'K1 nopages', accepted); o.assign = await act(M, 'Assign DOIs', [pages.id, dash.id, w.id], 'pages-assign'); const pg = await readPage(M, 'pages'); o.pages = rowOf(pg, pages); o.dash = rowOf(pg, dash); o.none = rowOf(pg, w); return o; });
                if (isOJS) await step('issue-symbols', async () => {
                    const o = {}; const {PublishScreen} = require(path.join(LINE, 'apps/ojs/playwright/pages/PublishSchedulePages.js')); const {IssuesAdmin} = require('../../../pages/IssuesPages.js');
                    for (const sym of ['%v', '%i', '%Y']) { await setPattern({Submissions: `%j.${sym}.%a`}, `sym${sym[1]}`); const w = await mkSub(M, `K1 sym ${sym[1]}`, accepted); const r = await act(M, 'Assign DOIs', [w.id], `sym${sym[1]}-none`); const before = rowOf(await readPage(M, `sym${sym[1]}-none`), w); const s = new PublishScreen(page, M.path); await s.gotoEditorial(w.id); await s.openIssuePage(); await s.assignIssueOnPage('Assign to Issue', 'Vol. 1 No. 2 (2026)'); const r2 = await act(M, 'Assign DOIs', [w.id], `sym${sym[1]}-issue`); o[sym] = {id: w.id, noIssue: r.dialog, noIssueNotices: r.notices, before, notices: r2.notices, after: rowOf(await readPage(M, `sym${sym[1]}-issue`), w)}; }
                    // an issue without a volume
                    const ad = new IssuesAdmin(page, M.path); await ad.goto('Future Issues'); const win = await ad.openManagementByName('Future Issues', 'Vol. 7 No. 3 (2027)'); const form = await win.openData(); await idle(page); await form.setShowBoxes({Volume: false}); await form.volumeBox().fill(''); await form.save(); await idle(page); await go(u(M.path, '/manageIssues')); await snap('issue-without-volume');
                    const name = (await page.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 60)); await setPattern({Submissions: '%j.v%vi%i.%a'}, 'novol'); const w = await mkSub(M, 'K1 novol', accepted); const s = new PublishScreen(page, M.path); await s.gotoEditorial(w.id); await s.openIssuePage(); await s.assignIssueOnPage('Assign to Issue', 'No. 3 (2027)'); const r = await act(M, 'Assign DOIs', [w.id], 'novol'); o.noVolume = {name, id: w.id, notices: r.notices, dialog: r.dialog, row: rowOf(await readPage(M, 'novol'), w)}; return o;
                });
                await step('spaces', async () => { const o = {set: await setPattern({Submissions: `${isOMP ? '%p' : '%j'} no. ${isOMP ? '%m' : '%a'}`}, 'space')}; const w = await mkSub(M, 'K1 space', {published: true}); o.id = w.id; o.assign = await act(M, 'Assign DOIs', [w.id], 'space-assign'); o.row = rowOf(await readPage(M, 'space'), w);
                    o.typed = []; for (const v of [`${PREFIX}/jpk no. 17`, `${PREFIX}/jpk&17`, `${PREFIX}/${M.path}-._;()/1`]) o.typed.push(await typeDoi(M, hand.id, WORK, v, `typed-${o.typed.length + 1}`));
                    o.corrected = await setPattern({Submissions: PLAIN[n].Submissions}, 'corrected'); o.assignAgain = await act(M, 'Assign DOIs', [w.id], 'corrected-assign'); o.rowAgain = rowOf(await readPage(M, 'corrected'), w);
                    await as(null); o.reader = await reader(M, workPath(w.id), 'space-reader'); o.readerFull = await reader(M, workPath(full.id), 'full-reader'); if (isOJS) o.readerIssue = await reader(M, `/issue/view/${M.issues[0].id}`, 'full-reader-issue'); return o; });
                if (!isOMP) await step('registration-xml', async () => { const X = await mkCtx('x', {...base, enabledDoiTypes: ['publication'], doiPublicationSuffixPattern: 'k2.%x', doiCreationTime: 'publication', plugins: {crossrefplugin: {enabled: true, settings: {depositorName: 'K1', depositorEmail: 'k1@mail.test'}}}, registrationAgency: 'crossrefplugin', ...(isOJS ? {publisherInstitution: 'K1 Pub', onlineIssn: '0378-5955'} : {})}); const w = await mkSub(X, 'K1 xml', {published: true}); return xmlDois(X, w.id, 'pattern-crossref'); });
                if (isOPS) await step('version-number-symbol', async () => {
                    const P = require(path.join(LINE, 'apps/ops/playwright/pages/PublicationPages.js')); const o = {};
                    for (const time of ['never', 'publication']) { const B = await mkCtx(`b${time[0]}`, {...base, doiCreationTime: time, enabledDoiTypes: ['publication'], doiPublicationSuffixPattern: '%j.a%a.b%b'}); const w = await mkSub(B, 'K1 versions', {published: true}); await as(B.u('mg'), B); if (time === 'never') await act(B, 'Assign DOIs', [w.id], 'b-assign1');
                        await P.openPublicationPage(page, B.path, w.id, w.pub); const v = await P.createNewVersion(page); if (time === 'never') { o.assignUnposted = (await act(B, 'Assign DOIs', [w.id], 'b-assign2')).notices; o.dbUnposted = sql(app, `select p.publication_id, p.version, d.doi from publications p left join dois d on d.doi_id=p.doi_id where p.submission_id=${w.id} order by 1`); }
                        await P.openPublicationPage(page, B.path, w.id, v.id); await P.postPreprint(page); if (time === 'never') await act(B, 'Assign DOIs', [w.id], 'b-assign3');
                        o[time] = {sub: w.id, v1: w.pub, v2: v.id, page: (await readPage(B, `b-${time}`)).tabs, db: sql(app, `select p.publication_id, p.version, d.doi from publications p left join dois d on d.doi_id=p.doi_id where p.submission_id=${w.id} order by 1`)}; const D = new DoisPage(page, B.path); const va = D.viewAllButton(D.row(w.id)); if (await va.count()) { await va.click(); await sleep(600); const s = await snap(`b-${time}-window`); o[time].window = flat(s.text.dialog, 500); o[time].boxes = await page.getByRole('dialog').last().locator('input[type="text"]').evaluateAll((a) => a.map((i) => i.value)); } }
                    return o;
                });
            }

            // ======================================================================== reviews
            if (part === 'reviews' && isOJS) {
                for (const ag of ['crossref', 'datacite']) await step(ag, async () => {
                    const settings = ag === 'crossref' ? {depositorName: 'K1', depositorEmail: 'k1@mail.test'} : {username: 'K1.TEST', password: 'k1pass'};
                    const R = await mkCtx(`r${ag[0]}`, {doiPrefix: PREFIX, enabledDoiTypes: ag === 'crossref' ? ['publication', 'issue'] : ALLKINDS, plugins: {[`${ag}plugin`]: {enabled: true, settings}}, registrationAgency: `${ag}plugin`, publisherInstitution: 'K1 Pub', onlineIssn: '0378-5955'}, [['mg', ['manager']], ['au', ['author']], ['r1', ['externalReviewer']], ['r2', ['externalReviewer']]]);
                    const w = await mkSub(R, 'K1 reviewed', {decisions: ['sendExternalReview', 'accept'], reviewRounds: [{reviewers: [{username: R.u('r1'), status: 'completed'}, {username: R.u('r2'), status: 'completed'}]}], galleys: [{label: 'PDF', file: galleyFile}], published: true}); const o = {id: w.id};
                    await as(R.u('mg'), R); await go(u(R.path, `/dashboard/editorial?workflowSubmissionId=${w.id}`)); await sleep(800); const wfp = wf(R);
                    await wfp.selectStage('Review'); await sleep(500); if (!(await wfp.roundLink(1).isVisible())) await wfp.stageLink('Review').click(); await wfp.selectRound(1); await idle(page); await sleep(1500);
                    o.stage = flat((await snap(`${ag}-review-stage`)).text.dialog, 900); const rr = page.getByRole('button', {name: 'Read Review', exact: true}); o.readButtons = await rr.count();
                    if (o.readButtons) { await rr.first().click(); await idle(page); await sleep(1500); const s = await snap(`${ag}-read-review`); o.window = flat(s.text.dialog, 1500); o.windowBoxes = await page.getByRole('dialog').last().locator('input:visible, select:visible').evaluateAll((a) => a.map((i) => `${i.type}:${i.name}:${(i.labels && i.labels[0] && i.labels[0].innerText.trim()) || ''}`)); const cf = page.getByRole('dialog').last().getByRole('button', {name: 'Confirm', exact: true}); o.confirm = await cf.count(); if (o.confirm) { await cf.click(); await idle(page); await sleep(1500); await snap(`${ag}-confirmed`); } }
                    o.db = sql(app, `select review_id, date_completed is not null, considered from review_assignments where submission_id=${w.id}`);
                    o.assign = (await act(R, 'Assign DOIs', [w.id], `${ag}-assign`)).notices; o.page = await readPage(R, `${ag}-dois`); o.xml = xmlDois(R, w.id, `reviews-${ag}`);
                    const S = new DoiSettings(page, R.path); await S.goto('Setup'); o.kinds = await S.kinds(); await snap(`${ag}-setup`); await go(u(R.path, '/management/settings/workflow#review')); await sleep(600); const s = await snap(`${ag}-review-settings`); o.reviewSettings = flat(s.text.main, 2500); o.publicWord = /public/i.test(s.text.main || '');
                    return o;
                });
                await step('plain-journal-save', async () => { const R = await mkCtx('rs', {doiPrefix: PREFIX}); await as(R.u('mg'), R); const S = new DoiSettings(page, R.path); await S.goto('Setup'); const o = {kinds: await S.kinds()}; await setKinds(S, KINDS.ojs.map((k) => k[0])); o.save = await press(S); await S.goto('Setup'); o.reload = await S.kinds(); return o; });
            }

            // ======================================================================== issues
            if (part === 'issues' && isOJS) {
                const issueDoi = async (C, id, value, nm) => {
                    const D = new DoisPage(page, C.path); const open = async () => { await go(u(C.path, '/dois')); await page.locator('main').getByRole('tab', {name: 'Issues', exact: true}).click(); await idle(page); await D.expectListSettled(); const row = D.row(id, 'issue'); await D.expand(row, id); return row; };
                    let row = await open(); const o = {had: await D.doiBox(row, 'Issue').inputValue()}; await D.startEditing(row); await D.doiBox(row, 'Issue').fill(value); await takeNotices(); await D.editButton(row).click(); await idle(page); await sleep(1000); o.notices = await takeNotices(); await snap(nm);
                    row = await open(); o.reload = await D.doiBox(row, 'Issue').inputValue(); o.badge = flat(await D.rowBadge(row).innerText()); return o;
                };
                const two = [{volume: 1, number: '1', year: 2025, published: true}];
                await step('none-assign-issue', async () => {
                    const N = await mkCtx('in', {doiPrefix: PREFIX, enabledDoiTypes: ALLKINDS, doiSuffixType: 'none', doiCreationTime: 'never', issues: two}); await as(N.u('mg'), N); const id = N.issues[0].id;
                    const o = {cleared: await issueDoi(N, id, '', 'none-issue-cleared')}; o.assign = await act(N, 'Assign DOIs', [id], 'none-issue-assign', {type: 'issue', tab: 'Issues'}); o.after = (await readPage(N, 'none-issue-after')).tabs.Issues; return o;
                });
                await step('amp-issue-link', async () => {
                    const N = await mkCtx('ia', {doiPrefix: PREFIX, enabledDoiTypes: ALLKINDS, doiSuffixType: 'customPattern', doiCreationTime: 'never', ...PLAIN_KEYS.ojs, doiIssueSuffixPattern: "%j.v%vi%i&k'q", issues: two}); await as(N.u('mg'), N); const id = N.issues[0].id;
                    const o = {cleared: await issueDoi(N, id, '', 'amp-issue-cleared')}; o.assign = await act(N, 'Assign DOIs', [id], 'amp-issue-assign', {type: 'issue', tab: 'Issues'}); o.after = (await readPage(N, 'amp-issue-after')).tabs.Issues;
                    await as(null); o.reader = await reader(N, `/issue/view/${id}`, 'amp-issue-reader'); o.resolved = await page.locator('a[href*="doi.org"]').evaluateAll((l) => l.map((x) => x.href)); return o;
                });
            }

            // ======================================================================== offmade
            if (part === 'offmade') for (const [nm, spec] of [['off', {enableDois: false}], ['no-kind', {enabledDoiTypes: []}], ['on', {}]]) await step(nm, async () => {
                const O = await mkCtx(`o${nm[0]}${nm.length}`, nm === 'off' ? spec : {doiPrefix: PREFIX, enabledDoiTypes: ALLKINDS, doiCreationTime: isOPS ? 'production' : 'copyediting', ...spec}); const p = await mkSub(O, 'K1 off published', {...rich(), published: true}); const a = await mkSub(O, 'K1 off accepted', isOPS ? {...rich()} : {...rich(), decisions: ['skipExternalReview']});
                const o = {db: sql(app, `select count(*) from dois where context_id=${O.id}`)}; await as(null); o.reader = await reader(O, workPath(p.id), `${nm}-reader`); await as(O.u('mg'), O); const S = new DoiSettings(page, O.path); await S.goto('Setup'); o.before = nm === 'off' ? null : await S.kinds();
                if (nm !== 'on') { if (nm === 'off') { await S.enableBox().check(); await S.prefixBox().fill(PREFIX); } await setKinds(S, KINDS[n].map((k) => k[0])); o.save = (await press(S)).status; }
                o.page = (await readPage(O, `${nm}-page`)).tabs; void a; return o;
            });

            // ======================================================================== admin
            if (part === 'admin') {
                const look = async (C, nm) => {
                    await as(null); await as('admin', C); const o = {roles: sql(app, `select g.role_id from user_user_groups x join user_groups g on g.user_group_id=x.user_group_id join users s on s.user_id=x.user_id where s.username='admin' and g.context_id=${C.id} and (x.date_end is null or x.date_end > now())`)};
                    await go(u(C.path, '/dashboard/editorial')); o.landed = strip(page.url()); o.nav = await nav(); await snap(`${nm}-landing`);
                    await go(u(C.path, '/dois')); let s = await snap(`${nm}-dois`); o.dois = {url: strip(s.url), text: flat(s.text.main, 900).slice(-130)}; if (/\/dois$/.test(o.dois.url)) { o.navOnDois = await nav(); const ok = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}); o.window = await ok.count() ? flat(await page.getByRole('dialog').last().innerText(), 200) : null; if (o.window) { await ok.first().click(); await sleep(600); await snap(`${nm}-dois-ok`); } o.list = flat(await page.locator('.doiListPanel:visible').first().innerText(), 500); o.bulk = await bulkLabels(); }
                    await go(u(C.path, '/management/settings/distribution')); s = await snap(`${nm}-settings`); o.settings = {url: strip(s.url), text: flat(s.text.main, 900).slice(-130), doisTab: await page.getByRole('tab', {name: 'DOIs', exact: true}).count()}; return o;
                };
                const end = (C, more) => sql(app, `update user_user_groups set date_end = now() - interval '1 day', date_start = now() - interval '2 day' where user_id=(select user_id from users where username='admin') and user_group_id in (select g.user_group_id from user_groups g where g.context_id=${C.id}${more})`);
                for (const [nm, spec] of [['on', {doiPrefix: PREFIX}], ['off', {enableDois: false}]]) {
                    const Y = await mkCtx(`y${nm}`, spec, [['mg', ['manager']], ['au', ['author']], ['admin', [isOPS ? 'editorialBoardMember' : 'copyeditor']]]); await mkSub(Y, 'K1 admin', {published: true});
                    await step(`${nm}-manager`, () => look(Y, `${nm}-manager`));
                    await step(`${nm}-other-role`, async () => { end(Y, ' and g.role_id=16'); return look(Y, `${nm}-other-role`); });
                    await step(`${nm}-no-role`, async () => { end(Y, ''); return look(Y, `${nm}-no-role`); });
                }
            }

            // ======================================================================== agency
            if (part === 'agency') {
                const E = await mkCtx('e', {doiPrefix: PREFIX, enabledDoiTypes: ALLKINDS}); const S = new DoiSettings(page, E.path); await as(E.u('mg'), E);
                await step('none-enabled', async () => { await S.goto('Setup'); const o = {kinds: await S.kinds()}; await S.openSideTab('Registration'); o.registration = flat(await S.registration.innerText(), 400); await snap('registration-none'); return o; });
                if (!isOMP) await step('choice-forgotten', async () => {
                    const B = await mkCtx('eb', {doiPrefix: PREFIX, enabledDoiTypes: ['publication']}); await as(B.u('mg'), B); const Q = new DoiSettings(page, B.path); const o = {};
                    const read = async () => ({value: (await Q.agencyState()).value, options: (await Q.agencyState()).options, name: await Q.field('depositorName').count() ? await Q.field('depositorName').inputValue() : null, email: await Q.field('depositorEmail').count() ? await Q.field('depositorEmail').inputValue() : null, auto: await Q.automaticDepositBox().count() ? await Q.automaticDepositBox().isChecked() : null});
                    for (const x of isOJS ? ['crossref', 'datacite'] : ['crossref']) { await Q.gotoPlugins(`${x}plugin`); await Q.setPluginEnabled(`${x}plugin`, true); }
                    await Q.goto('Registration'); o.list = await Q.agencyState(); await Q.chooseAgency('Crossref'); await sleep(400); await Q.field('depositorName').fill('K1 Dep'); await Q.field('depositorEmail').fill('k1dep@mail.test'); await Q.automaticDepositBox().check(); o.save = (await press(Q, Q.registration)).status; await Q.goto('Registration'); o.saved = await read(); await snap('forgotten-saved');
                    await Q.gotoPlugins('crossrefplugin'); await Q.setPluginEnabled('crossrefplugin', false); await Q.goto('Registration'); o.off = flat(await Q.registration.innerText(), 300); o.offList = await Q.agencySelect().count() ? await Q.agencyState() : null; await snap('forgotten-off');
                    await Q.gotoPlugins('crossrefplugin'); await Q.setPluginEnabled('crossrefplugin', true); await Q.goto('Registration'); o.again = await read(); await Q.chooseAgency('Crossref'); await sleep(500); o.chosenAgain = await read(); await snap('forgotten-chosen-again'); return o;
                });
                if (!isOMP) for (const ag of isOJS ? ['crossref', 'datacite'] : ['crossref']) await step(ag, async () => {
                    const o = {}; const label = ag === 'crossref' ? 'Crossref' : 'DataCite'; await S.gotoPlugins(`${ag}plugin`); await takeNotices(); await S.setPluginEnabled(`${ag}plugin`, true); await sleep(500); o.on = {notices: await takeNotices()}; await snap(`${ag}-plugin-on`);
                    await S.goto('Registration'); o.list = await S.agencyState(); await snap(`${ag}-list`); await S.goto('Setup'); o.kindsBeforeChoice = await S.kinds(); await S.openSideTab('Registration');
                    await S.chooseAgency(label); await sleep(400); if (ag === 'crossref') { await S.field('depositorName').fill('K1 Dep'); await S.field('depositorEmail').fill('k1dep@mail.test'); } o.save = await press(S, S.registration); await snap(`${ag}-saved`); await S.openSideTab('Setup'); o.kindsSamePage = await S.kinds();
                    await S.goto('Setup'); o.kinds = await S.kinds(); await snap(`${ag}-setup`); o.setupSave = await press(S); await S.goto('Setup'); o.kindsAfterSetupSave = await S.kinds();
                    await S.gotoPlugins(`${ag}plugin`); await S.setPluginEnabled(`${ag}plugin`, false); await sleep(500); o.off = {notices: await takeNotices()}; await S.goto('Registration'); o.regAfterOff = flat(await S.registration.innerText(), 300); await snap(`${ag}-after-off`); await S.goto('Setup'); o.kindsAfterOff = await S.kinds();
                    await S.gotoPlugins(`${ag}plugin`); await S.setPluginEnabled(`${ag}plugin`, true); await S.goto('Registration'); o.regOnAgain = await S.agencyState(); await S.chooseAgency('None'); o.none = await press(S, S.registration); await S.gotoPlugins(`${ag}plugin`); await S.setPluginEnabled(`${ag}plugin`, false); return o;
                });
            }
        } finally {
            try { facts('serverLog', slog.since(from, {only: '/u45k1'}).slice(0, 40)); } catch (e) { facts('serverLog', flat(e.message, 200)); }
            facts('dialogs', dialogs);
            await close();
        }
    }
    void note; void isOPS;
});
