// U17 on stable-3_5_0, claim check, chunk K1: who may keep the sections, the "Sections" and "Series" tabs, the section
// window's fields, its refusals and the ways out of it.
// Spec: lines/stable-3_5_0/docs/specs/U17-sections.md, Purpose, Actors (preamble, row 1), Fields down to the section
// window's table; register A6, A12; notes td1, td2, td18, td23 (and the window's own half of td3, td4, td14, td20, td26).
// Records only; the reader judges.
//
// Run twice per app (PROBE_RUN=s1, then s2), one app per process, under the slot's lock:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U17-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U17-stable-3_5_0/K1/k1.js
// PART= a comma list (default all, in this order; a later part alone reuses outFile('k1-state.json') of its run):
//   seed     the scratch contexts (below)
//   roles    every role: Settings › Journal (Press, Server) by its address, the side menu, "Submissions", the start form's
//            sections (OMP: the wizard's "Series" choice of a draft per role); a manager-level role without "Permit changes
//            to Settings"; the Site Administrator with no role in the context; a visitor
//   purpose  the readers' pages the Purpose names; the side menu's way to the tab
//   tab      the table with none, one, two and three rows; "Editors" with nobody and two; the row's links; OMP prefix and
//            categories, the categories dragged into another order
//   cats     {OMP} categories made and dragged on Settings › Press › "Categories", against the order of the window's boxes
//   fields   the "Create Section" ("Add Series") window as it arrives, its French boxes, a new context's first section
//   refuse   every refused "Save", its words and place; the typed lengths; {OPS} odd paths
//   exits    the back arrow at the window's top ("Close", "×" in the facts), "Cancel", Escape, the shaded page, leaving the page: unchanged, changed (focused, left, formatted box
//            alone, tick box alone), after a refusal by the server, by the browser
//   abbr     a section without abbreviation (removed in the database); French made the primary language
//   words    {OJS OPS} what "Word Count" keeps
//   first    {OJS OPS} a new context's first section: "Title & Abstract" before and after its window is saved
//   forms    {OJS} the "Review Form" list against the forms' "Active" boxes
//   offer    "Editorial Assignments" against the stage boxes of Users & Roles › "Roles"
//   gone     "Save" in the window of a section deleted in another tab
//   fr       a title of spaces with the screens in French
// CASE= one change of the exits part by its name in `changes` (default all).
// Scratch contexts (tag u17k1…): A two languages, an account per role, an open, an editors-only and an inactive section
// (series); B made without sections; C one language, two sections; D a manager-level role without the settings
// permission; F two languages, for the change of primary language; R {OJS} two inactive review forms, three sections.
// No other script or file is needed. Never in CI.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, outFile, serverLog} = require('../../../probe');

const ALL = ['seed', 'roles', 'purpose', 'tab', 'cats', 'fields', 'refuse', 'exits', 'abbr', 'words', 'first', 'forms', 'offer', 'gone', 'fr'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const T = 30_000;
const LINE = path.resolve(__dirname, '../../../../..'); // lines/stable-3_5_0
const REPO = path.resolve(LINE, '../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

const ROLES = {
    ojs: {mg: 'manager', ed: 'editor', pe: 'productionEditor', se: 'sectionEditor', ge: 'guestEditor', ce: 'copyeditor', ds: 'designer', fc: 'funding', ix: 'indexer', le: 'layoutEditor', mk: 'marketing', pr: 'proofreader', bm: 'editorialBoardMember', au: 'author', tr: 'translator', rv: 'externalReviewer', rd: 'reader', sm: 'subscriptionManager'},
    omp: {mg: 'manager', ed: 'editor', pe: 'productionEditor', se: 'sectionEditor', ce: 'copyeditor', ds: 'designer', fc: 'funding', ix: 'indexer', le: 'layoutEditor', mk: 'marketing', pr: 'proofreader', bm: 'editorialBoardMember', au: 'author', ve: 'volumeEditor', ca: 'chapterAuthor', tr: 'translator', rv: 'externalReviewer', ri: 'internalReviewer', rd: 'reader'},
    ops: {mg: 'manager', se: 'sectionEditor', bm: 'editorialBoardMember', au: 'author', rd: 'reader'},
};

// The window's form as data, in screen order.
const FORM = (id) => {
    const f = document.querySelector(`form#${id}`);
    if (!f) return null;
    const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const vis = (e) => !!(e && (e.offsetWidth || e.offsetHeight || e.getClientRects().length));
    if (!vis(f)) return null;
    return {
        text: f.innerText.split('\n').map(t).filter(Boolean),
        fields: [...f.querySelectorAll('input, select, textarea')].filter((e) => e.type !== 'hidden').map((e) => {
            const l = (e.id && f.querySelector(`label[for="${CSS.escape(e.id)}"]`)) || e.closest('label');
            const o = {name: e.name, type: e.type, label: l ? t(l.innerText) : null, shown: vis(e)};
            if (e.getAttribute('maxlength')) o.max = e.getAttribute('maxlength');
            if (e.required || e.classList.contains('required')) o.required = true;
            if (e.type === 'checkbox' || e.type === 'radio') o.checked = e.checked;
            else if (e.tagName === 'SELECT') { o.chosen = e.selectedIndex >= 0 ? t(e.options[e.selectedIndex].text) : null; o.options = [...e.options].map((x) => t(x.text)); }
            else if (e.type !== 'file') o.value = e.value.slice(0, 120);
            if (e.tagName === 'TEXTAREA') {
                const ed = window.tinymce && window.tinymce.get(e.id);
                o.rich = !!ed; if (ed) { o.value = ed.getContent().slice(0, 200); o.shown = vis(ed.getContainer()); }
            }
            return o;
        }),
    };
};
const STATE = (id) => {
    const vis = (e) => !!(e && (e.offsetWidth || e.offsetHeight || e.getClientRects().length));
    const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const f = document.querySelector(`form#${id}`);
    const notices = [...document.querySelectorAll('.app__notifications .pkpNotification')].filter(vis).map((n) => { const b = n.getBoundingClientRect(); return {text: t(n.innerText), x: Math.round(b.x), right: Math.round(b.right), y: Math.round(b.y), vw: innerWidth}; });
    if (!f || !vis(f)) return {open: false, notices};
    const save = f.querySelector('button[type=submit], .submitFormButton');
    return {
        open: true, notices,
        marks: [...f.querySelectorAll('label.error')].filter(vis).map((l) => {
            let p = l.previousElementSibling;
            while (p && !/^(INPUT|TEXTAREA|SELECT)$/.test(p.tagName)) p = p.previousElementSibling;
            return {text: t(l.innerText), box: p ? p.name : l.getAttribute('for')};
        }),
        inForm: [...f.querySelectorAll('.pkp_form_error, .notifyFormError, .formErrorList')].filter(vis).map((e) => t(e.innerText)),
        saveDisabled: save ? save.disabled : null,
        spinner: [...f.querySelectorAll('.pkp_spinner')].some((e) => vis(e) && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).opacity !== '0' ),
    };
};

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const {SectionsTab, SectionWindow} = require(path.join(LINE, 'shared/playwright/pages/SectionsPages.js'));
    const formId = isOMP ? 'seriesForm' : 'sectionForm';
    const word = isOMP ? 'Series' : 'Sections';
    const stateFile = outFile('k1-state.json');
    const S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
    const save = () => fs.writeFileSync(stateFile, JSON.stringify(S, null, 1));
    const srv = serverLog(app);
    const [tbl, set, col] = isOMP ? ['series', 'series_settings', 'series_id'] : ['sections', 'section_settings', 'section_id'];
    const ctxT = app.contextTables || {ojs: {table: 'journals', id: 'journal_id'}, omp: {table: 'presses', id: 'press_id'}, ops: {table: 'servers', id: 'server_id'}}[app.name];

    if (on('seed') && !S.t) {
        const t = tag('u17k1');
        const u = (p, k, roles, g, f) => ({username: `${p}${k}`, roles, givenName: g, familyName: f});
        const two = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};
        const sec = (abbrev, title, extra = {}) => (isOMP
            ? {path: abbrev.toLowerCase(), title, ...(extra.isInactive ? {isInactive: true} : {}), ...(extra.editorRestricted ? {editorRestricted: true} : {})}
            : {abbrev, title, ...(isOPS ? {path: abbrev.toLowerCase()} : {}), ...extra});
        const key = isOMP ? 'series' : 'sections';
        const three = [sec('OPN', 'Open One', {policy: 'Open policy'}), sec('EDO', 'Editors Only', {policy: 'Editors policy', editorRestricted: true}), sec('CLO', 'Closed One', {policy: 'Closed policy', isInactive: true})];
        const mk = async (k, spec) => { const p = `${t}${k}`; await app.api.createContext({tag: p, ...spec(p)}); S[k] = p; console.log('[k1] seeded', p); };
        await mk('a', (p) => ({context: {name: `K1 A ${t}`, acronym: 'KA', ...two}, [key]: three,
            ...(isOMP ? {categories: [{path: 'zed', title: 'Zed Cat'}, {path: 'alpha', title: 'Alpha Cat'}, {path: 'kay', title: 'Kay Cat', children: [{path: 'ksub', title: 'Kay Sub'}]}]} : {}),
            users: [...Object.entries(ROLES[app.name]).map(([k, r]) => u(p, k, [r], `Gi${k}`, `Fa${k}`)),
                u(p, 'tw', isOPS ? ['manager', 'sectionEditor'] : ['sectionEditor', 'funding'], 'Two', 'Hats')]}));
        await mk('b', (p) => ({context: {name: `K1 B ${t}`}, users: [u(p, 'mg', ['manager'], 'Bea', 'Manager'), u(p, 'au', ['author'], 'Ben', 'Author')]}));
        await mk('c', (p) => ({context: {name: `K1 C ${t}`}, [key]: [sec('ONE', 'First One'), sec('TWO', 'Second Two')], users: [u(p, 'mg', ['manager'], 'Cy', 'Manager')]}));
        await mk('d', (p) => ({context: {name: `K1 D ${t}`}, customRoles: [{key: 'helper', level: 'manager', name: 'Settingsless Manager', abbrev: 'SLM'}],
            ...(isOPS ? {} : {roles: {productionEditor: {permitSettings: false}}}),
            users: [u(p, 'mg', ['manager'], 'Di', 'Manager'), u(p, 'hm', ['helper'], 'Hal', 'Helper'), ...(isOPS ? [] : [u(p, 'pe', ['productionEditor'], 'Pam', 'Unpermitted')])]}));
        await mk('f', (p) => ({context: {name: {en: `K1 F ${t}`, fr_CA: `K1 F fr ${t}`}, ...two}, [key]: [sec('ONE', 'First One'), sec('TWO', 'Second Two')], users: [u(p, 'mg', ['manager'], 'Fay', 'Manager')]}));
        if (isOJS) await mk('r', (p) => ({context: {name: `K1 R ${t}`}, sections: [sec('ONE', 'First One'), sec('TWO', 'Second Two'), sec('THR', 'Third Three')],
            reviewForms: [{title: 'Form One', active: false}, {title: 'Form Two', active: false}], users: [u(p, 'mg', ['manager'], 'Ro', 'Manager')]}));
        if (isOMP) {
            S.drafts = {};
            for (const k of Object.keys(ROLES.omp)) {
                const r = await app.api.createSubmission({tag: `${t}dr${k}`, context: S.a, submitter: `${S.a}${k}`, title: `Draft ${k} ${t}`, submitted: false});
                S.drafts[k] = r.submissionId;
            }
        }
        const r = await app.api.createSubmission({tag: `${t}ed`, context: S.a, submitter: `${S.a}au`, title: `Held draft ${t}`, submitted: false, [isOMP ? 'series' : 'section']: isOMP ? 'edo' : 'EDO'});
        S.edoDraft = r.submissionId;
        if (!isOMP) {
            const q = await app.api.createSubmission({tag: `${t}fs`, context: S.b, submitter: `${S.b}au`, title: `First section item ${t}`});
            S.firstItem = q.submissionId;
        }
        S.t = t;
        save();
        record('seed', S);
    }
    if (!S.t) { console.log('[k1] no state; run PART=seed first'); return; }
    if (PARTS.length === 1 && on('seed')) return;

    // ------------------------------------------------------------------ browser and helpers
    const {page, close} = await launch(app);
    const context = page.context();
    page.setDefaultTimeout(T);
    const dialogs = [];
    const answers = [];
    page.on('dialog', async (d) => {
        const a = d.type() === 'beforeunload' ? 'accept' : answers.shift() || 'accept';
        dialogs.push({type: d.type(), message: flat(d.message(), 300), answer: a});
        await (a === 'accept' ? d.accept() : d.dismiss()).catch(() => {});
    });
    const asked = (n) => dialogs.slice(n).map((d) => `${d.type}: ${d.message} -> ${d.answer}`);
    const facts = {};
    const fact = (k, v) => { facts[k] = v; record('facts', {[k]: v}, {merge: true}); console.log(`[${app.name} ${k}]`, JSON.stringify(v).slice(0, 1800)); };
    const strip = (x) => (x || '').replace(app.baseURL, '').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '');
    const snap = async (name, extra = {}, png = false) => {
        const s = await screen(page).catch((e) => ({url: page.url(), error: flat(e.message)}));
        record(name, {...s, ...extra});
        if (png) await shot(page, name).catch(() => {});
        return s;
    };
    const step = async (k, fn) => {
        try { const v = await fn(); fact(k, v === undefined ? 'done' : v); return v; } catch (e) {
            fact(k, {FAILED: flat(e.message, 500)});
            await snap(`zz-${k.replace(/[^a-z0-9]+/gi, '-').slice(0, 60)}`, {}, true);
            return null;
        }
    };
    const part = async (name, fn) => { if (on(name)) { console.log(`[k1 ${app.name}] === ${name}`); await step(`${name}.whole`, fn); await signOut(page).catch(() => {}); } };
    const as = async (ctx, k) => { await signIn(page, `${ctx}${k}`, {contextPath: ctx}); await idle(page).catch(() => {}); };
    const at = (ctx, p, l = 'en') => app.url(`/index.php/${ctx}${l ? `/${l}` : ''}${p}`);
    const go = async (url) => { const r = await page.goto(url, {waitUntil: 'domcontentloaded'}).catch((e) => ({status: () => flat(e.message, 200)})); await idle(page).catch(() => {}); return r ? r.status() : null; };
    const tabOf = (ctx, locale = '', p = page) => new SectionsTab(p, ctx, {tab: word, addLabel: isOMP ? 'Add Series' : 'Create Section', locale});
    const readTab = async (tab) => ({
        heading: flat(await tab.grid().locator('.header h4, .header h3, .header h2').first().innerText().catch(() => null)),
        links: (await tab.headerLinks().allInnerTexts()).map((x) => flat(x)),
        columns: (await tab.columnHeaders().allInnerTexts()).map((x) => flat(x)),
        rows: await tab.rows().evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll('td')].map((td) => { const b = td.querySelector('input[type=checkbox]'); const l = td.querySelector('[id$="-title"]'); return b ? `box:${b.checked}` : (l || td).innerText.replace(/\s+/g, ' ').trim(); }))),
        noItems: await tab.noItems().isVisible().catch(() => false) ? flat(await tab.noItems().innerText()) : null,
    });
    const form = () => page.locator(`form#${formId}`);
    const readForm = () => page.evaluate(FORM, formId);
    const state = () => page.evaluate(STATE, formId);
    const settle = async (w) => { await idle(page).catch(() => {}); await w.form().locator('textarea').first().evaluate((e) => new Promise((ok) => { let n = 0; const go = () => ((window.tinymce && window.tinymce.get(e.id) && window.tinymce.get(e.id).initialized) || n++ > 80 ? ok() : setTimeout(go, 100)); go(); })).catch(() => {}); };
    const addWin = async (tab) => { const w = await tab.openAdd(); await settle(w); return w; };
    const editWin = async (tab, title) => { const w = await tab.openEdit(title); await settle(w); return w; };
    // "Save" pressed alone, then what follows
    const pressSave = async (label, wait = 2200) => {
        await screen(page).catch(() => {}); // empties the kit's notice list
        const sent = [];
        const onReq = (r) => { if (r.method() === 'POST' && /-grid\/update-(section|series)/.test(r.url())) sent.push({req: r}); };
        page.on('request', onReq);
        const n = dialogs.length;
        await form().locator('button[type=submit], .submitFormButton').first().click();
        await sleep(700);
        const early = await state();
        await sleep(wait); await idle(page).catch(() => {});
        page.off('request', onReq);
        const posts = [];
        for (const x of sent) { const r = await x.req.response().catch(() => null); posts.push(r ? {status: r.status(), ok: await r.json().then((j) => j.status).catch(() => 'no JSON')} : 'no answer'); }
        const st = await state();
        const s = await snap(label, {posts, early, state: st});
        return {pressed: 'Save', posts, open: st.open, marks: st.marks, inForm: st.inForm, notices: s.notices, place: early.notices.concat(st.notices).slice(0, 2), saveDisabled: st.saveDisabled, dialogs: asked(n)};
    };
    const closeIfOpen = async (w) => { if (await w.form().isVisible().catch(() => false)) await w.cancel().catch(() => {}); await sleep(700); };
    const req = isOMP ? {'title[en]': 'Series X', path: 'seriesx'} : {'title[en]': 'Section X', 'abbrev[en]': 'SX', ...(isOPS ? {path: 'sectionx'} : {})};
    const fill = async (w, over = {}) => { for (const [k, v] of Object.entries({...req, ...over})) await w.type(k, v); };
    /** The French box shows only while the English one (or itself) has the focus. */
    const french = async (w, k, v) => { await w.box(`${k}[en]`).click(); await sleep(500); await w.type(`${k}[fr_CA]`, v); }

    // ================================================================== who may
    const startForm = async () => {
        const st = await go(page.__start);
        await sleep(700);
        const radios = await page.locator('input[type=radio][name="sectionId"], input[type=radio][name="seriesId"]').evaluateAll((els) => els.map((e) => (e.closest('label') || e.parentElement).innerText.replace(/\s+/g, ' ').trim()));
        return {status: st, url: strip(page.url()), h1: flat(await page.locator('h1').first().innerText({timeout: 3000}).catch(() => null), 120), choices: radios,
            body: radios.length ? undefined : flat(await page.locator('main, body').first().innerText().catch(() => ''), 260)};
    };
    const whoReads = async (ctx, k, label) => {
        const o = {};
        o.settings = {status: await go(at(ctx, '/management/settings/context', '')), url: strip(page.url())};
        const tab = page.getByRole('tab', {name: word, exact: true});
        o.settings.tab = (await tab.count()) > 0;
        if (o.settings.tab) {
            const t2 = tabOf(ctx);
            await t2.openTab();
            const r = await readTab(t2);
            o.settings.h1 = flat(await page.locator('h1').first().innerText().catch(() => null), 80);
            o.settings.table = {links: r.links, rows: r.rows.length};
            if (r.rows.length) o.settings.rowLinks = (await (await t2.rowControls(r.rows[0][0])).locator('a:visible').allInnerTexts()).map((x) => flat(x));
        } else o.settings.says = flat(await page.locator('body').innerText().catch(() => ''), 400).slice(-120);
        await snap(`r-${label}-settings`);
        if (k !== 'visitor') {
            await go(at(ctx, '/dashboard', ''));
            o.landing = strip(page.url());
            o.settingsInMenu = /Settings/.test(await page.locator('nav').first().innerText().catch(() => ''));
            await snap(`r-${label}-dashboard`);
        }
        return o;
    };
    await part('roles', async () => {
        const out = {};
        const A = S.a;
        for (const k of [...Object.keys(ROLES[app.name]), 'admin']) {
            if (k === 'admin') { await signIn(page, 'admin', {contextPath: A}); await idle(page).catch(() => {}); } else await as(A, k);
            const o = await whoReads(A, k, k);
            if (!isOMP) {
                await go(at(A, '/about/submissions', ''));
                o.policies = (await page.locator('.section_policy').allInnerTexts().catch(() => [])).map((x) => flat(x, 60));
                await snap(`r-${k}-about`);
                page.__start = at(A, '/submission', '');
                o.start = await startForm();
                await snap(`r-${k}-start`);
            } else if (S.drafts[k]) {
                page.__start = at(A, `/submission?id=${S.drafts[k]}`, '');
                o.start = await startForm();
                await snap(`r-${k}-wizard`);
            }
            out[k] = o;
            fact(`roles.${k}`, o);
        }
        await as(A, 'au');
        page.__start = at(A, `/submission?id=${S.edoDraft}`, '');
        out.heldDraft = await startForm();
        out.heldDraft.main = flat(await page.locator('main').innerText().catch(() => ''), 700);
        await snap('r-author-draft-in-editors-only', {}, true);
        fact('roles.heldDraft', out.heldDraft);
        for (const k of isOPS ? ['mg', 'hm'] : ['mg', 'hm', 'pe']) { await as(S.d, k); fact(`roles.d-${k}`, await whoReads(S.d, k, `d-${k}`)); }
        await signOut(page).catch(() => {});
        fact('roles.visitor', await whoReads(A, 'visitor', 'visitor'));
        // the Site Administrator without any role in the context
        const q = `from user_user_groups where user_id = (select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id = (select ${ctxT.id} from ${ctxT.table} where path='${S.d}'))`;
        const before = sql(app, `select count(*) ${q}`);
        sql(app, `delete ${q}`);
        await signIn(page, 'admin'); await idle(page).catch(() => {});
        fact('roles.admin-no-role', {rolesBefore: before, rolesAfter: sql(app, `select count(*) ${q}`), ...(await whoReads(S.d, 'admin', 'admin-no-role'))});
    });

    // ================================================================== the readers' pages the Purpose names; the way to the tab
    await part('purpose', async () => {
        const out = {};
        const read = async (label, p) => {
            const st = await go(at('publicknowledge', p, ''));
            const s = await snap(`p-${label}`);
            out[label] = {status: st, url: strip(page.url()), h1: flat(await page.locator('h1').first().innerText({timeout: 3000}).catch(() => null), 120), headings: (await page.locator('main h2, main h3, .pkp_structure_main h2, .pkp_structure_main h3').allInnerTexts().catch(() => [])).map((x) => flat(x, 80)).slice(0, 25)};
            return s;
        };
        await signOut(page).catch(() => {});
        await read('submissions', '/about/submissions');
        if (isOJS) { await read('issue', '/issue/archive'); await page.locator('.obj_issue_summary a.title').first().click().catch(() => {}); await idle(page); await snap('p-issue-toc'); out.toc = (await page.locator('.obj_issue_toc .section h2, .obj_issue_toc .section h3').allInnerTexts()).map((x) => flat(x)); }
        if (isOPS) { await read('archives', '/preprints'); await read('section', '/preprints/section/preprints'); }
        if (isOMP) { await read('catalog', '/catalog'); await read('series', '/catalog/series/mono'); }
        await signIn(page, 'manager.maya', {contextPath: 'publicknowledge'}); await idle(page);
        const nav = page.locator('nav').first();
        await nav.getByText('Settings', {exact: true}).first().click().catch(() => {});
        await sleep(600);
        out.menu = flat(await nav.innerText(), 700);
        const entry = nav.getByRole('link', {name: isOJS ? 'Journal' : isOMP ? 'Press' : 'Server', exact: true}).first();
        await entry.click(); await idle(page);
        out.byMenu = {url: strip(page.url()), h1: flat(await page.locator('h1').first().innerText()), tabs: (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x))};
        await tabOf('publicknowledge').openTab();
        out.pk = await readTab(tabOf('publicknowledge'));
        await snap('p-pk-tab', {}, true);
        return out;
    });

    // ================================================================== the table
    await part('tab', async () => {
        const out = {};
        await as(S.b, 'mg');
        let tab = tabOf(S.b);
        await tab.goto(); out.bArrives = await readTab(tab); await snap('t-b-arrives', {}, true);
        if (isOMP) {
            for (const n of ['Solo', 'Duo']) {
                const w = await addWin(tab); await fill(w, {'title[en]': n, path: n.toLowerCase()});
                out[`add${n}`] = await pressSave(`t-b-add-${n.toLowerCase()}`);
                out[`with${n}`] = await readTab(tab);
                await tab.reload(); out[`with${n}Reloaded`] = await readTab(tab);
            }
        }
        await as(S.c, 'mg'); tab = tabOf(S.c); await tab.goto();
        out.cTwoRows = await readTab(tab); await snap('t-c-two-rows');
        // a save refreshes the table: read on the page and after a reload
        let w = await editWin(tab, 'Second Two');
        out.editHeading = flat(await w.heading().innerText());
        await w.type('title[en]', 'Second Renamed'); out.rename = await pressSave('t-c-renamed');
        out.renamedNow = (await readTab(tab)).rows; await tab.reload(); out.renamedReloaded = (await readTab(tab)).rows;
        w = await editWin(tab, 'Second Renamed'); await w.type('title[en]', 'Second Two'); await pressSave('t-c-renamed-back');
        await as(S.a, 'mg'); tab = tabOf(S.a, 'en'); await tab.goto();
        out.aArrives = await readTab(tab);
        const ctl = await tab.rowControls('Open One');
        out.rowLinks = (await ctl.locator('a:visible').allInnerTexts()).map((x) => flat(x)); await snap('t-a-row-open', {}, true);
        w = await editWin(tab, 'Open One');
        const boxes = await w.assignmentBoxes().evaluateAll((els) => els.map((e) => e.closest('label').innerText.replace(/\s+/g, ' ').trim()));
        out.offered = boxes;
        const ticks = boxes.filter((b) => /Gise |Two Hats/.test(b));
        for (const b of ticks) await w.checkbox(b).check();
        if (isOMP) {
            await w.type('prefix[en]', 'The');
            out.categoryBoxes = await w.boxGroup('Categories').getByRole('checkbox').evaluateAll((els) => els.map((e) => e.closest('label').innerText.replace(/\s+/g, ' ').trim()));
            for (const c of ['Kay Cat', 'Kay Cat > Kay Sub']) await w.boxGroup('Categories').getByRole('checkbox', {name: c, exact: true}).check();
        }
        out.ticked = ticks; out.assign = await pressSave('t-a-assigned');
        out.aAssigned = (await readTab(tab)).rows; await tab.reload(); out.aAssignedReloaded = (await readTab(tab)).rows; await snap('t-a-assigned-reloaded', {}, true);
        if (isOMP) {
            // the press's "Categories" tab: its order, a drag, the window's boxes after it
            const cats = page.locator('#categoriesContainer');
            const catRows = async () => (await cats.locator('tr.category, tr.gridRow').evaluateAll((trs) => trs.filter((r) => r.offsetHeight).map((r) => r.innerText.replace(/\s+/g, ' ').trim())));
            const openCats = async () => { await page.getByRole('tab', {name: 'Categories', exact: true}).click(); await cats.locator('table').first().waitFor(); await idle(page); await sleep(500); };
            await openCats(); out.catTab = await catRows(); await snap('t-a-categories-tab', {}, true);
            await step('tab.categoriesDragged', async () => {
                const saved = page.waitForResponse((r) => r.request().method() === 'POST' && /save-sequence/.test(r.url()), {timeout: T}).catch(() => null);
                await cats.locator('.header a').filter({hasText: 'Order'}).first().click(); await sleep(600);
                const src = cats.locator('tr.category').filter({hasText: 'Kay Cat'}).first(); const dst = cats.locator('tr.category').first();
                const sb = await src.boundingBox(); const tb = await dst.boundingBox();
                await page.mouse.move(sb.x + 60, sb.y + sb.height / 2); await page.mouse.down();
                await page.mouse.move(sb.x + 60, sb.y + sb.height / 2 - 6, {steps: 5}); await page.mouse.move(tb.x + 60, tb.y + 3, {steps: 25}); await page.mouse.move(tb.x + 60, tb.y + 2, {steps: 2}); await page.mouse.up();
                await sleep(500); const mid = await catRows(); await snap('t-a-categories-ordering', {}, true);
                await cats.getByRole('link', {name: 'Done', exact: true}).click(); const r = await saved; await idle(page);
                return {mid, status: r && r.status()};
            });
            await page.reload(); await openCats(); out.catTabAfter = await catRows();
            await tab.goto(); w = await editWin(tab, 'The Open One');
            out.categoryBoxesAfter = await w.boxGroup('Categories').getByRole('checkbox').evaluateAll((els) => els.map((e) => `${e.checked ? 'x ' : '- '}${e.closest('label').innerText.replace(/\s+/g, ' ').trim()}`));
            await snap('t-a-series-window-after-drag', {}, true); await closeIfOpen(w);
        }
        return out;
    });

    // ================================================================== the press's categories, made and dragged on screen, against the series window's boxes
    if (isOMP) await part('cats', async () => {
        const out = {};
        await as(S.c, 'mg'); const tab = tabOf(S.c);
        const cats = page.locator('#categoriesContainer');
        const openCats = async () => { await go(at(S.c, '/management/settings/context', '')); await page.getByRole('tab', {name: 'Categories', exact: true}).click(); await cats.locator('table').first().waitFor(); await idle(page); await sleep(500); };
        const read = async (label) => {
            await openCats();
            const o = {tab: await cats.locator('tr.category, tr.gridRow').evaluateAll((trs) => trs.filter((r) => r.offsetHeight).map((r) => (r.classList.contains('category') ? '' : '- ') + r.innerText.replace(/\s+/g, ' ').replace('Settings', '').trim()))};
            await snap(`k-${label}-tab`, {}, true);
            await tab.goto(); const w = await addWin(tab);
            o.window = await w.boxGroup('Categories').getByRole('checkbox').evaluateAll((els) => els.map((e) => e.closest('label').innerText.replace(/\s+/g, ' ').trim()));
            await snap(`k-${label}-window`, {}, true); await closeIfOpen(w); return o;
        };
        const add = async (name, p, parent) => {
            await openCats(); await cats.locator('.header a').filter({hasText: 'Add Category'}).first().click();
            const f = page.locator('form#categoryForm'); await f.locator('input[name="name[en]"]').waitFor(); await idle(page); await sleep(500);
            await f.locator('input[name="name[en]"]').fill(name); await f.locator('input[name="path"]').fill(p); if (parent) await f.locator('select[name="parentId"]').selectOption({label: parent});
            await f.locator('button[type=submit], .submitFormButton').first().click(); await f.waitFor({state: 'hidden'}).catch(() => {}); await idle(page); await sleep(700);
        };
        const toTop = async (name) => {
            await openCats(); await cats.locator('.header a').filter({hasText: 'Order'}).first().click(); await sleep(600);
            const saved = page.waitForResponse((r) => r.request().method() === 'POST' && /save-sequence/.test(r.url()), {timeout: T}).catch(() => null);
            const row = (n) => cats.locator('tr.category').filter({hasText: n}).first();
            const sb = await row(name).boundingBox(); const tb = await cats.locator('tr.category').first().boundingBox();
            await page.mouse.move(sb.x + 60, sb.y + sb.height / 2); await page.mouse.down();
            await page.mouse.move(sb.x + 60, sb.y + sb.height / 2 - 6, {steps: 5}); await page.mouse.move(tb.x + 60, tb.y + 3, {steps: 25}); await page.mouse.move(tb.x + 60, tb.y + 2, {steps: 2}); await page.mouse.up(); await sleep(500);
            const shown = await cats.locator('tr.category').evaluateAll((trs) => trs.map((r) => r.innerText.replace(/\s+/g, ' ').trim()));
            await cats.getByRole('link', {name: 'Done', exact: true}).click(); const r = await saved; await idle(page); await sleep(600); return {shownWhileOrdering: shown, status: r && r.status()};
        };
        if (!S.catsMade) { for (const c of [['Zed Cat', 'zed'], ['Alpha Cat', 'alpha'], ['Kay Cat', 'kay'], ['Kay Sub', 'ksub', 'Kay Cat'], ['Ant Sub', 'asub', 'Kay Cat']]) await add(...c); S.catsMade = true; save(); }
        out.made = await read('made');
        out.kayDraggedFirst = await toTop('Kay Cat'); out.kayFirst = await read('kay-first');
        out.alphaDraggedFirst = await toTop('Alpha Cat'); out.alphaFirst = await read('alpha-first');
        await add('Mid Cat', 'mid'); out.anotherAdded = await read('another-added');
        return out;
    });

    // ================================================================== the window as it arrives
    await part('fields', async () => {
        const out = {};
        await as(S.b, 'mg');
        let tab = tabOf(S.b); await tab.goto();
        if (!isOMP) {
            const w = await editWin(tab, isOPS ? 'Preprints' : 'Articles');
            out.first = await readForm(); await snap('f-first-section', {}, true); await closeIfOpen(w);
        }
        let w = await addWin(tab); out.oneLanguage = await readForm(); await snap('f-one-language', {}, true); await closeIfOpen(w);
        await as(S.a, 'mg'); tab = tabOf(S.a, 'en'); await tab.goto();
        w = await addWin(tab);
        out.addHeading = flat(await w.heading().innerText()); out.add = await readForm(); await snap('f-add', {}, true);
        out.foot = (await form().locator('.formButtons, .section.formButtons').last().innerText().catch(() => null));
        out.french = {};
        const names = await form().locator('[name$="[fr_CA]"]').evaluateAll((els) => els.map((e) => ({name: e.name, rich: e.tagName === 'TEXTAREA'})));
        for (const {name, rich} of names) {
            const en = name.replace('[fr_CA]', '[en]');
            await w.heading().click(); await sleep(500); // a formatted box's French twin lies over the box below it until the focus leaves
            if (rich) await (await w.richTextBody(en)).click(); else await w.box(en).click();
            await sleep(500);
            const f = (await readForm()).fields.find((x) => x.name === name);
            out.french[name] = {shownOnPress: f.shown, label: f.label};
        }
        await snap('f-add-french', {}, true);
        await closeIfOpen(w);
        return out;
    });

    // ================================================================== refused saves
    await part('refuse', async () => {
        const out = {};
        await as(S.a, 'mg');
        const tab = tabOf(S.a, 'en'); await tab.goto();
        let w = await addWin(tab);
        out.allEmpty = await pressSave('x-all-empty');
        for (const k of Object.keys(req)) { await fill(w, {[k]: ''}); out[`only ${k} empty`] = await pressSave(`x-empty-${k.replace(/\W+/g, '')}`); }
        await fill(w, {'title[en]': ''}); await french(w, 'title', 'Titre'); out.frenchTitleOnly = await pressSave('x-french-title-only'); await french(w, 'title', '');
        if (!isOMP) { await fill(w, {'abbrev[en]': ''}); await french(w, 'abbrev', 'TI'); out.frenchAbbrevOnly = await pressSave('x-french-abbrev-only'); await french(w, 'abbrev', ''); }
        const again = async (label, over) => {
            if (!(await w.form().isVisible().catch(() => false))) { await sleep(700); w = await addWin(tab); }
            await fill(w, over); out[label] = await pressSave(`x-${label.replace(/\W+/g, '-').slice(0, 40)}`);
            await sleep(5200); // the notices' own five seconds
        };
        for (const k of Object.keys(req)) await again(`space in ${k}`, {[k]: ' '});
        if (isOMP) {
            await again('path with a space', {path: 'a b'});
            await again('path with an accent', {path: 'été'});
            await again('path of another series', {path: 'opn'});
            await again('online ISSN invalid', {onlineIssn: '1234'});
            await again('both ISSN the same', {onlineIssn: '0378-5955', printIssn: '0378-5955'});
            await again('good after refusals', {onlineIssn: '', printIssn: '', path: 'goodone', 'title[en]': 'Good One'});
        } else {
            await again('two boxes with a space', {'title[en]': ' ', 'abbrev[en]': ' '});
            await again('abbreviation of another section', {'title[en]': 'Good One', 'abbrev[en]': 'OPN', ...(isOPS ? {path: 'goodone'} : {})});
        }
        await tab.reload(); out.rowsAfter = (await readTab(tab)).rows;
        // lengths
        w = await addWin(tab); const long = 'abcdefghij'.repeat(9).slice(0, 81); out.typed81 = {};
        for (const k of [...Object.keys(req), ...(isOMP ? ['subtitle[en]'] : ['wordCount', 'identifyType[en]'])]) {
            await w.box(k).click(); await w.box(k).pressSequentially(k === 'wordCount' ? '9'.repeat(81) : long, {delay: 0});
            out.typed81[k] = (await w.box(k).inputValue()).length;
        }
        await closeIfOpen(w);
        if (isOJS || isOMP) { w = await addWin(tab); await fill(w, {'title[en]': `Long ${'t'.repeat(400)}`, ...(isOMP ? {path: 'longone'} : {'abbrev[en]': 'LNG'})}); out.title405 = await pressSave('x-title-405'); await closeIfOpen(w); await tab.reload(); out.title405Row = (await readTab(tab)).rows.map((r) => r[0].length); }
        if (isOPS) {
            for (const [n, p] of [['Odd Path', 'a b/c'], ['Same Path', 'opn'], ['Accent Path', 'été?&#'], ['Long Path', 'p'.repeat(300)], ['Padded Path', '  pad  ']]) {
                w = await addWin(tab); await fill(w, {'title[en]': n, path: p}); const r = await pressSave(`x-path-${n.replace(/\W/g, '').toLowerCase()}`); await closeIfOpen(w);
                await tab.reload(); w = await editWin(tab, n); const kept = await w.box('path').inputValue(); await closeIfOpen(w);
                out[`path ${n}`] = {open: r.open, notices: r.notices, kept: kept.length > 60 ? kept.length : kept};
            }
        }
        // the last active section
        if (!isOMP) {
            await as(S.b, 'mg'); const tb = tabOf(S.b); await tb.goto(); w = await editWin(tb, isOPS ? 'Preprints' : 'Articles');
            await w.optionBoxes().first().check(); out.lastActive = await pressSave('x-last-active'); await closeIfOpen(w); await tb.reload(); out.lastActiveRow = (await readTab(tb)).rows;
        }
        return out;
    });

    // ================================================================== the ways out
    await part('exits', async () => {
        const out = {};
        const C = S.c;
        await as(C, 'mg');
        const tab = tabOf(C);
        const rich = isOMP ? 'description[en]' : 'policy[en]';
        const spaceBox = isOMP ? 'title[en]' : 'abbrev[en]';
        const changes = {
            unchanged: async () => {},
            'title, caret still in it': async (w) => { await w.box('title[en]').click(); await w.box('title[en]').pressSequentially(' more'); },
            'title, box left': async (w) => { await w.type('title[en]', 'Second Two more'); await w.box(isOMP ? 'path' : 'abbrev[en]').click(); },
            'formatted box alone': async (w) => { const b = await w.richTextBody(rich); await b.click(); await b.pressSequentially('typed text'); await sleep(400); },
            'formatted box, then left': async (w) => { const b = await w.richTextBody(rich); await b.click(); await b.pressSequentially('typed text'); await w.box('title[en]').click(); await sleep(700); },
            'tick box alone': async (w) => { await form().locator('input[type=checkbox]:visible').nth(1).click(); },
            'refused by the server': async (w) => { await w.type(spaceBox, ' '); out.refusedServer = await pressSave('e-refused-server'); },
            'refused by the server, then typed on': async (w) => { await w.type(spaceBox, ' '); await pressSave('e-refused-server-typed'); await w.type('title[en]', 'Second Two typed on'); await w.box(isOMP ? 'path' : 'abbrev[en]').click(); },
            'refused in the window': async (w) => { await w.type(spaceBox, ''); out.refusedBrowser = await pressSave('e-refused-browser'); },
        };
        const exits = {
            '×': async (w) => { await w.closeButton().click(); },
            Cancel: async (w) => { await w.cancelLink().click(); },
            Escape: async () => { await page.keyboard.press('Escape'); },
            'shaded page': async () => { await page.mouse.click(25, 450); },
            'leaving the page': async () => { await page.goto(at(C, '/dashboard', ''), {waitUntil: 'domcontentloaded'}).catch(() => {}); },
        };
        for (const [cn, change] of Object.entries(changes)) {
            if (process.env.CASE && process.env.CASE !== cn) continue;
            for (const [en, exit] of Object.entries(exits)) {
                await step(`exits.${cn} | ${en}`, async () => {
                    await go(app.url('/index.php/index/about/aboutThisPublishingSystem'));
                    await tab.goto();
                    const w = await editWin(tab, 'Second Two');
                    await change(w);
                    const typed = ((await readForm()).fields.find((x) => x.name === rich) || {}).value;
                    const n = dialogs.length;
                    await exit(w); await sleep(1500); await idle(page).catch(() => {});
                    const o = {asked: asked(n), windowOpen: await form().isVisible().catch(() => false), richBefore: typed};
                    await snap(`e-${cn.replace(/\W+/g, '-')}-${{'×': 'x', Cancel: 'cancel', Escape: 'esc', 'shaded page': 'shade', 'leaving the page': 'leave'}[en]}`, {o});
                    if (en !== 'leaving the page' && !o.windowOpen) { const m = dialogs.length; await go(at(C, '/dashboard', '')); o.leavingAfterwards = asked(m); }
                    await go(app.url('/index.php/index/about/aboutThisPublishingSystem'));
                    await tab.goto(); const w2 = await editWin(tab, 'Second Two');
                    const f = await readForm(); const v = (nm) => (f.fields.find((x) => x.name === nm) || {}).value;
                    o.reopened = {title: v('title[en]'), [spaceBox]: v(spaceBox), rich: v(rich)};
                    await closeIfOpen(w2);
                    return o;
                });
            }
        }
        await step('exits.× answered with Cancel', async () => {
            await tab.goto(); const w = await editWin(tab, 'Second Two'); await changes['title, box left'](w);
            const n = dialogs.length; answers.push('dismiss'); await w.closeButton().click(); await sleep(1200);
            const o = {asked: asked(n), windowOpen: await form().isVisible().catch(() => false), title: await w.box('title[en]').inputValue().catch(() => null)};
            await snap('e-x-dismissed', {o}, true); await closeIfOpen(w); return o;
        });
        await step('exits.good save after a refusal', async () => {
            await tab.goto(); const w = await editWin(tab, 'Second Two'); await w.type(spaceBox, ' '); const a = await pressSave('e-then-refused', 300);
            await sleep(6000); await w.type(spaceBox, isOMP ? 'Second Two' : 'TWO'); const b = await pressSave('e-then-good'); await closeIfOpen(w); return {refused: a.notices, good: {open: b.open, notices: b.notices, onScreen: b.place}};
        });
        return 'see the single facts';
    });

    // ================================================================== no abbreviation; another primary language
    await part('abbr', async () => {
        const out = {};
        if (!isOMP) {
            await as(S.c, 'mg'); const tab = tabOf(S.c);
            const id = sql(app, `select s.section_id from sections s join section_settings x on x.section_id=s.section_id and x.setting_name='title' where x.setting_value='First One' and s.${ctxT.id}=(select ${ctxT.id} from ${ctxT.table} where path='${S.c}')`).trim();
            sql(app, `delete from section_settings where section_id=${id} and setting_name='abbrev'`);
            await tab.goto(); out.row = (await readTab(tab)).rows;
            for (const turn of ['off', 'on']) {
                const c = await tab.pressInactive('First One'); const q = flat(await c.root().innerText()); await screen(page); await tab.confirm(c); await sleep(1200);
                const s = await snap(`a-inactive-${turn}`); out[`inactive ${turn}`] = {question: q, notices: s.notices, now: (await readTab(tab)).rows}; await tab.reload(); out[`inactive ${turn}`].reloaded = (await readTab(tab)).rows;
            }
            let w = await editWin(tab, 'First One'); out.boxArrives = await w.box('abbrev[en]').inputValue(); await snap('a-window-no-abbreviation', {}, true);
            out.unchanged = await pressSave('a-save-unchanged'); await w.type('abbrev[en]', 'BAR'); out.typed = await pressSave('a-save-bar'); await closeIfOpen(w);
            await tab.reload(); w = await editWin(tab, 'First One'); out.reopened = await w.box('abbrev[en]').inputValue(); await closeIfOpen(w);
        }
        // French made the primary language on Settings › Website › "Setup" › "Languages"
        const F = S.f; await as(F, 'mg');
        const {JournalLanguagesTab} = require(path.join(REPO, 'shared/playwright/pages/LanguagesPages.js'));
        const lt = new JournalLanguagesTab(page, F, {locale: 'en'}); await lt.goto(); await snap('a-languages-before', {}, true);
        if (sql(app, `select primary_locale from ${ctxT.table} where path='${F}'`).trim() !== 'fr_CA') { const r = await lt.pressWebsite('fr_CA', 'contextPrimary'); out.primaryPressed = {status: r.response && r.response.status(), alerts: r.alerts}; }
        await sleep(1200); out.primary = sql(app, `select primary_locale from ${ctxT.table} where path='${F}'`);
        const tab = tabOf(F, 'en'); await tab.goto(); out.fRows = (await readTab(tab)).rows; await snap('a-tab-french-primary', {}, true);
        const ctl = await tab.rowControls('First One'); await ctl.getByRole('link', {name: 'Edit', exact: true}).click();
        const w = new SectionWindow(page, {formId}); await w.box('title[fr_CA]').waitFor({state: 'visible'}); await settle(w); await sleep(600);
        const fields = async () => (await readForm()).fields.filter((x) => /^(title|abbrev)\[/.test(x.name)).map((x) => ({name: x.name, shown: x.shown, value: x.value, label: x.label, required: !!x.required}));
        out.fArrives = await fields(); await snap('a-window-french-primary', {}, true);
        await w.box('title[fr_CA]').click(); await sleep(600); out.fPressed = await fields(); await snap('a-window-french-pressed', {}, true);
        out.fUnchanged = await pressSave('a-french-save-unchanged');
        if (!isOMP) { await w.type('abbrev[fr_CA]', 'PRE'); out.fAbbrevOnly = await pressSave('a-french-abbrev-only'); }
        await w.type('title[fr_CA]', 'Premier'); out.fBoth = await pressSave('a-french-both'); await closeIfOpen(w);
        await tab.goto(); out.fRowsAfter = (await readTab(tab)).rows;
        return out;
    });

    // ================================================================== "Word Count"
    if (!isOMP) await part('words', async () => {
        const out = {};
        await as(S.c, 'mg'); const tab = tabOf(S.c); await tab.goto();
        let w = await addWin(tab); out.newArrives = await w.box('wordCount').inputValue(); await fill(w, {'title[en]': 'Words One', 'abbrev[en]': 'WRD', ...(isOPS ? {path: 'words'} : {})});
        out.newSave = (await pressSave('n-new-save')).notices; await tab.reload();
        w = await editWin(tab, 'Words One'); out.emptyThenReads = await w.box('wordCount').inputValue();
        for (const v of ['5', 'abc', '12 words', '5.7', '1e3', '5,000', ' 7', '-5', '-5.5', '0x1A', '9'.repeat(80), '']) {
            if (!(await w.form().isVisible().catch(() => false))) w = await editWin(tab, 'Words One');
            await w.type('wordCount', v); const r = await pressSave(`n-${v.replace(/\W+/g, '_').slice(0, 10) || 'empty'}`); await closeIfOpen(w); await tab.reload(); w = await editWin(tab, 'Words One');
            out[`typed "${v.slice(0, 12)}"${v.length > 12 ? ` (${v.length})` : ''}`] = {posts: r.posts, open: r.open, notices: r.notices, reads: await w.box('wordCount').inputValue()};
        }
        await closeIfOpen(w); return out;
    });

    // ================================================================== a new context's first section and "Title & Abstract"
    if (!isOMP) await part('first', async () => {
        const out = {};
        await as(S.b, 'mg'); const tab = tabOf(S.b);
        const titleAbstract = async (label) => {
            const n = dialogs.length;
            await go(at(S.b, `/dashboard/editorial?workflowSubmissionId=${S.firstItem}`, '')); await sleep(1200);
            const wf = page.getByRole('dialog').first(); await wf.getByText('Title & Abstract', {exact: true}).first().click(); await sleep(2500); await idle(page).catch(() => {});
            const s = await snap(label, {}, true); const last = page.locator('[role=dialog]:visible').last();
            const o = {top: flat(await last.innerText(), 500), asked: asked(n), abstractBox: await page.locator('[id*="abstract-control"]').count()};
            const ok = last.getByRole('button', {name: 'OK', exact: true});
            if (await ok.count()) { await ok.click(); await sleep(1200); await snap(`${label}-after-ok`, {}, true); o.afterOk = {page: flat(await page.locator('[role=dialog]:visible').last().innerText(), 700), abstractBox: await page.locator('[id*="abstract-control"]').count()}; }
            o.notices = s.notices; return o;
        };
        out.before = await titleAbstract('i-title-abstract-before');
        await tab.goto(); const w = await editWin(tab, isOPS ? 'Preprints' : 'Articles'); out.arrives = await w.box('wordCount').inputValue();
        out.save = await pressSave('i-first-section-saved'); await closeIfOpen(w); await tab.reload(); const w2 = await editWin(tab, isOPS ? 'Preprints' : 'Articles'); out.reads = await w2.box('wordCount').inputValue(); await closeIfOpen(w2);
        out.after = await titleAbstract('i-title-abstract-after');
        return out;
    });

    // ================================================================== "Review Form"
    if (isOJS) await part('forms', async () => {
        const out = {};
        const {ReviewSettingsPage} = require(path.join(LINE, 'shared/playwright/pages/ReviewSettingsPages.js'));
        await as(S.r, 'mg'); const tab = tabOf(S.r); const settings = new ReviewSettingsPage(page, S.r);
        const toggle = async (title) => {
            await go(app.url('/index.php/index/about/aboutThisPublishingSystem'));
            await settings.goto('Review Forms'); await idle(page); const forms = settings.forms;
            await forms.activeBox(forms.row(title).first()).click(); const q = flat(await forms.confirmWindow(/activate this review form/i).innerText(), 300);
            await forms.answerConfirm(/activate this review form/i, 'OK'); await idle(page);
            return {question: q, active: await forms.activeBox(forms.row(title).first()).isChecked()};
        };
        const list = async (title, {choose, press} = {}) => {
            await go(app.url('/index.php/index/about/aboutThisPublishingSystem')); await tab.goto();
            const w = title ? await editWin(tab, title) : await addWin(tab); const sel = w.reviewFormSelect(); const o = {};
            o.list = (await sel.count()) ? {options: (await sel.locator('option').allInnerTexts()).map((x) => flat(x)), chosen: flat(await sel.locator('option:checked').innerText())} : 'no "Review Form"';
            await snap(`g-${(title || 'create').replace(/\W/g, '')}-${++snaps}`); if (choose) await sel.selectOption({label: choose});
            if (press) { const r = await pressSave(`g-save-${snaps}`); o.saved = {open: r.open, notices: r.notices}; } await closeIfOpen(w); return o;
        };
        let snaps = 0;
        out['1 no active form'] = [await list('First One'), await list(null)];
        out['2 Form One made active'] = await toggle('Form One'); out['2 window'] = await list('First One');
        out['3 Form Two made active'] = await toggle('Form Two');
        for (const s of ['First One', 'Second Two', 'Third Three']) out[`3 ${s} given Form One`] = await list(s, {choose: 'Form One', press: true});
        out['3 First One again'] = await list('First One');
        out['4 Form One made inactive'] = await toggle('Form One'); out['4 First One saved unchanged'] = await list('First One', {press: true}); out['4 Second Two only looked at'] = await list('Second Two');
        out['5 Form Two made inactive'] = await toggle('Form Two'); out['5 Third Three saved with no list'] = await list('Third Three', {press: true});
        out['6 Form One active again'] = await toggle('Form One');
        for (const s of ['First One', 'Second Two', 'Third Three']) out[`6 ${s}`] = await list(s);
        return out;
    });

    // ================================================================== "Editorial Assignments" and the roles' stages
    await part('offer', async () => {
        const out = {};
        const {RolesTab} = require(path.join(LINE, 'shared/playwright/pages/RolesConfigurationPages.js'));
        const stages = isOPS ? ['Production'] : isOMP ? ['Submission', 'Internal Review', 'External Review', 'Copyediting', 'Production'] : ['Submission', 'Review', 'Copyediting', 'Production'];
        const first = stages[0]; const [give, take] = isOPS ? ['Editorial Board Member', 'Moderator'] : ['Copyeditor', 'Funding coordinator'];
        await as(S.a, 'mg'); const roles = new RolesTab(page, S.a, {stages}); const tab = tabOf(S.a, 'en');
        const offered = async (label) => { await tab.goto(); const w = await addWin(tab); const b = await w.assignmentBoxes().evaluateAll((els) => els.map((e) => `${e.checked ? 'x ' : ''}${e.closest('label').innerText.replace(/\s+/g, ' ').trim()}`)); await snap(label, {}, true); await closeIfOpen(w); return b; };
        out.before = await offered('o-before');
        await roles.goto(); out.columns = await roles.columns(); out.states = {}; for (const n of await roles.rowNames()) out.states[n] = JSON.stringify(await roles.boxStates(n)); await snap('o-roles', {}, true);
        out.given = (await roles.pressStageBox(give, first)).status(); await sleep(800); await roles.reload(); out.givenState = await roles.boxStates(give); out.afterGiven = await offered('o-after-given');
        await roles.goto(); out.taken = (await roles.pressStageBox(take, first)).status(); await sleep(800); await roles.reload(); out.takenState = await roles.boxStates(take); out.afterTaken = await offered('o-after-taken');
        await roles.goto(); await roles.pressStageBox(give, first); await sleep(800); await roles.reload(); await roles.pressStageBox(take, first); await sleep(800);
        // nobody in an offered role {OJS OMP}: context B holds a manager and an author alone
        await as(S.b, 'mg'); const tb = tabOf(S.b); await tb.goto(); const w = await addWin(tb); const f = await readForm(); const i = f.text.findIndex((x) => /^Editorial Assignments/.test(x)); out.nobody = {text: f.text.slice(i, i + 5), boxes: f.fields.filter((x) => /^subEditors/.test(x.name)).map((x) => x.label)}; await snap('o-nobody', {}, true); await closeIfOpen(w);
        return out;
    });

    // ================================================================== the section deleted in another tab
    await part('gone', async () => {
        const out = {};
        await as(S.c, 'mg'); const tab = tabOf(S.c);
        const p2 = await context.newPage(); const tab2 = tabOf(S.c, '', p2);
        for (const [n, way] of [['Gone One', '×'], ['Gone Two', 'Cancel'], ['Gone Three', 'Escape']]) await step(`gone.${way}`, async () => {
            const o = {};
            await tab.goto(); let w = await addWin(tab); await fill(w, {'title[en]': n, ...(isOMP || isOPS ? {path: n.replace(/\W/g, '').toLowerCase()} : {}), ...(isOMP ? {} : {'abbrev[en]': 'GON'})}); o.made = (await pressSave(`h-made-${n.slice(5)}`)).notices;
            await tab.reload(); w = await editWin(tab, n); if (way !== 'Cancel') await w.type('title[en]', `${n} edited`);
            await tab2.goto(); const d = await tab2.openDelete(n); o.asked = flat(await d.root().innerText()); await tab2.confirm(d); o.rowsInTab2 = (await readTab(tab2)).rows.map((r) => r[0]);
            const from = srv.mark(); o.save = await pressSave(`h-hangs-${n.slice(5)}`, 6000); await shot(page, `h-hangs-${n.slice(5)}`); o.server = srv.since(from, {only: `/${S.c}/`}).slice(0, 3).map((x) => flat(x, 260)); o.after = await state();
            const m = dialogs.length;
            if (way === '×') await w.closeButton().click(); else if (way === 'Cancel') await w.cancelLink().click(); else await page.keyboard.press('Escape');
            await sleep(1500); o[`${way} pressed`] = {asked: asked(m), open: await form().isVisible().catch(() => false)};
            await tab.reload(); o.reloaded = (await readTab(tab)).rows.map((r) => r[0]); return o;
        });
        await p2.close(); return 'see the single facts';
    });

    // ================================================================== a title of spaces, the screens in French
    await part('fr', async () => {
        await as(S.a, 'mg'); await go(at(S.a, '/management/settings/context', 'fr_CA'));
        await page.locator('#sections-button, #series-button').first().click(); const tab = tabOf(S.a, 'fr_CA');
        await tab.rows().first().waitFor(); await idle(page); const out = {links: (await tab.headerLinks().allInnerTexts()).map((x) => flat(x))};
        await tab.grid().locator('.header a[id*="addSe"]').first().click(); const w = new SectionWindow(page, {formId}); await w.waitLoaded(); await settle(w); await fill(w, {'title[en]': ' '});
        out.space = await pressSave('l-space-title-french'); await shot(page, 'l-space-title-french'); await closeIfOpen(w); return out;
    });

    await loc(page, 'Section / series window form', form()).catch(() => {});
    await close();
});
