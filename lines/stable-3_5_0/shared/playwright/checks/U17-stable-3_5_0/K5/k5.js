// U17 on stable-3_5_0, claim check, chunk K5: the "Submissions" page's section policies, no section open, the sections
// programming interface, the neighbours' screens.
// Spec: lines/stable-3_5_0/docs/specs/U17-sections.md, Actors rows 4 and 6, Rules 11, 12, 13, 17, Settings bullet 3,
// "Cross-feature interactions", register A1, A4, A5, A7, A8, A10, the retired A9; notes td11, td12, td24.
// Records only; the reader judges.
//
// Run twice per app (PROBE_RUN=s1, then s2), under the slot's lock:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U17-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U17-stable-3_5_0/K5/k5.js
// PART= a comma list (default all, in this order). `seed` comes first in a run; a later part alone reuses
// outFile('k5-state.json') of its run. No other script is needed.
//   seed      the scratch contexts (below)
//   setup     {OJS OPS} on A, as manager: "Closed" made inactive, "EdOnly" editor-only, "Later" dragged to the top
//   about     the "Submissions" page read by a visitor and one account per role
//   start     {OJS OPS} the section links pressed; each section picked on "Make a Submission" and its policy read
//   single    {OJS OPS} one section left: the form, the inactive section's link, a draft begun from it
//   notopen   {OJS OPS} no section open to authors (B: editor-only; C: inactive and editor-only)
//   nopolicy  {OJS OPS} N, whose one open section has no policy
//   policy    {OJS OPS} "Section Policy" of a new context's first section and of a new section; typed, cleared, a space alone
//   french    {OJS OPS} two languages: the page and the form in French
//   press     {OMP} a press whose only series is closed to authors
//   disable   "Disable Submissions" ticked on screen: the page for each reader, the links; then unticked
//   cross     the neighbours' screens: the dashboards' filters, the "Section"/"Series" list of a publication, readers' pages
//   api       {OJS} the interface by typed address: each role, order, page size, filters, one section;
//             {OMP OPS} the same address
//   site      {OJS} the site's address, no journal in it: the interface beside the other endpoints
//   norole    the Site Administrator with their role in C (P) taken away: the page, and the interface {OJS}. It changes the roles
//   effects   {OJS OPS} "Open" on A given a word limit, a type and {OJS} the two contents-page boxes on screen; "Title & Abstract", the
//             issue's page and the harvested record before and after. Last: it changes "Open"
// Scratch contexts (tag u17k5…): A five sections, B and C none open to authors, N one open section without a policy (made in its part), E English
// and French, G one open and one inactive, K one open and one editor-only, H made without sections, M 102 sections {OJS}; P a press.
// publicknowledge is read only. Never in CI.
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, rawKeys, sql} = require('../../../probe');

const ALL = ['seed', 'setup', 'about', 'start', 'single', 'notopen', 'nopolicy', 'policy', 'french', 'press', 'disable', 'cross', 'api', 'site', 'norole', 'effects'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (x) => (x || '').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '');

// the "Submissions" page as data, its blocks in page order
const SUBPAGE = () => {
    const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const href = (a) => (a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '');
    const m = document.querySelector('.page_submissions');
    if (!m) return {missing: true, text: t(document.body.innerText).slice(0, 400)};
    return {
        h1: t(m.querySelector('h1')?.innerText), notice: t(m.querySelector('.cmp_notification')?.innerText),
        noticeLinks: [...m.querySelectorAll('.cmp_notification a')].map((a) => `${t(a.innerText)} -> ${href(a)}`),
        order: [...m.children].filter((e) => e.querySelector('h2') || e.matches('.cmp_notification')).map((e) => `${e.className}${e.querySelector('h2') ? `: ${t(e.querySelector('h2').innerText)}` : ''}`),
        policies: [...m.querySelectorAll('.section_policy')].map((d) => ({heading: t(d.querySelector('h2')?.innerText), tag: d.querySelector('h2')?.tagName, text: t(d.innerText).slice(0, 300), links: [...d.querySelectorAll('a')].map((a) => `${t(a.innerText)} -> ${href(a)}`)})),
    };
};
const STARTFORM = () => {
    const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const vis = (e) => e.getClientRects().length > 0;
    const main = document.querySelector('main') || document.body;
    return {
        url: location.pathname + location.search, h1: [...document.querySelectorAll('h1')].filter(vis).map((h) => t(h.innerText)),
        choices: [...main.querySelectorAll('input[type=radio][name=sectionId], input[type=radio][name=seriesId]')].filter(vis).map((e) => `${e.checked ? 'x' : '-'} ${t((e.closest('label') || e.parentElement).innerText)}`),
        fields: [...main.querySelectorAll('.pkpFormField')].filter(vis).map((f) => t(f.innerText).slice(0, 160)),
        text: t(main.innerText).slice(0, 2500),
    };
};

forEachApp(async (app) => {
    const [isOJS, isOPS, isOMP] = ['ojs', 'ops', 'omp'].map((n) => app.name === n);
    const skip = isOMP ? ['setup', 'start', 'single', 'notopen', 'nopolicy', 'policy', 'french', 'site', 'effects'] : isOPS ? ['press', 'site'] : ['press'];
    const on = (p) => PARTS.includes(p) && !skip.includes(p);
    if (!ALL.some(on)) return;
    const stateFile = outFile('k5-state.json');
    const S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
    const save = () => fs.writeFileSync(stateFile, JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('facts', {[k]: v}, {merge: true}); console.log(`[k5 ${new Date().toISOString().slice(11, 19)} ${app.name} ${k}]`, JSON.stringify(v).slice(0, 700)); };

    // one account per role, by suffix
    const ROLES = isOJS ? {mg: 'manager', ed: 'editor', pe: 'productionEditor', se: 'sectionEditor', ge: 'guestEditor', ce: 'copyeditor', fc: 'funding', sm: 'subscriptionManager', eb: 'editorialBoardMember', rv: 'externalReviewer', au: 'author', tr: 'translator', rd: 'reader'}
        : isOPS ? {mg: 'manager', se: 'sectionEditor', eb: 'editorialBoardMember', au: 'author', rd: 'reader'}
            : {mg: 'manager', ed: 'editor', se: 'sectionEditor', ce: 'copyeditor', fc: 'funding', rv: 'externalReviewer', au: 'author', rd: 'reader'};
    const FEW = Object.keys(ROLES).filter((k) => ['mg', 'se', 'ge', 'ce', 'eb', 'rv', 'au', 'rd'].includes(k));

    if (on('seed') && !S.t) {
        const t = tag('u17k5');
        const users = (p, keys) => keys.map((k) => ({username: `${p}${k}`, roles: [ROLES[k]], givenName: `Gi${k}`, familyName: ROLES[k][0].toUpperCase() + ROLES[k].slice(1).toLowerCase()}));
        const mk = async (key, keys, {context = {}, ...spec} = {}) => { const p = `${t}${key}`; await app.api.createContext({tag: p, context: {name: `K5 ${key} ${t}`, ...context}, users: users(p, keys), ...spec}); S[key.toUpperCase()] = p; };
        const sec = (abbrev, title, policy, more = {}) => ({abbrev, title, ...(policy ? {policy} : {}), ...(isOPS ? {path: abbrev.toLowerCase(), wordCount: 0} : {}), ...more});
        const few = ['mg', 'au'];
        if (isOMP) {
            await mk('p', Object.keys(ROLES), {series: [{path: 'closed', title: 'Closed Series', editorRestricted: true}]});
        } else {
            await mk('a', Object.keys(ROLES), {...(isOJS ? {roles: {productionEditor: {permitSettings: false}}, issues: [{volume: 1, number: '1', year: 2024, published: true}]} : {}),
                sections: [sec('OPN', 'Open', 'Open policy'), sec('CLS', 'Closed', 'Closed policy'), sec('EDO', 'EdOnly', 'Editors policy'), sec('BAR', 'Bare'), sec('LAT', 'Later', 'Later policy')]});
            await mk('b', FEW, {sections: [sec('ONL', 'Only', 'Only policy', {editorRestricted: true})]});
            await mk('c', FEW, {sections: [sec('SHT', 'Shut', 'Shut policy', {isInactive: true}), sec('STF', 'Staff', 'Staff policy', {editorRestricted: true})]});
            const two = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};
            await mk('e', few, {context: two, sections: [sec('BOT', {en: 'Both', fr_CA: 'Les deux'}, {en: 'English policy', fr_CA: 'Politique en français'}), sec('ENO', 'Englishonly', {en: 'Only in English'})]}).catch((e) => { S.eError = flat(e.message); });
            await mk('g', few, {sections: [sec('SOL', 'Solo', 'Solo policy'), sec('GON', 'Gone', 'Gone policy', {isInactive: true})]});
            await mk('k', ['mg', 'se', 'au'], {sections: [sec('ONE', 'Onlyone', 'One policy'), sec('STA', 'Staffonly', 'Staffonly policy', {editorRestricted: true})]});
            await mk('h', few);
            if (isOJS) await mk('m', ['mg'], {sections: Array.from({length: 102}, (_, i) => sec(`S${i + 1}`, `K5 S${String(i + 1).padStart(3, '0')}`))});
            const sub = async (k, spec) => { try { const r = await app.api.createSubmission({tag: `${t}${k}`, context: S.A, submitter: `${S.A}au`, section: 'OPN', ...spec}); S[k] = r.submissionId; } catch (e) { S[`${k}Error`] = flat(e.message); } };
            await sub('subq', {title: 'K5 waiting item'});
            await sub('pub', {title: 'K5 published item', published: true, ...(isOJS ? {issue: {volume: 1, number: '1', year: 2024}} : {})});
        }
        S.t = t; save(); record('seed', S); console.log('[k5] seeded', t, S.eError || '', S.subqError || '', S.pubError || '');
    }
    if (!S.t) { console.log('[k5] no state; run PART=seed first'); return; }
    if (PARTS.length === 1 && on('seed')) return;

    // ------------------------------------------------------------------ helpers
    const {page, close} = await launch(app);
    page.setDefaultTimeout(T);
    const dialogs = [];
    page.on('dialog', async (d) => { dialogs.push({type: d.type(), message: flat(d.message(), 300), url: rel(page.url())}); await d.accept().catch(() => {}); });
    const sectionCalls = []; let typing = false; // requests the screens themselves send to the interface
    page.on('request', (r) => { if (!typing && /\/api\/v1\/sections\b/.test(r.url())) sectionCalls.push(`${r.method()} ${rel(r.url())} from ${rel(page.url())}`); });
    const at = (ctx, p, l = 'en') => app.url(`/index.php/${ctx}/${l}${p}`);
    const go = async (url) => { const r = await page.goto(url, {waitUntil: 'domcontentloaded'}).catch((e) => ({status: () => flat(e.message, 200)})); await idle(page).catch(() => {}); return r ? r.status() : null; };
    const as = async (ctx, k) => { await signIn(page, k === 'admin' ? 'admin' : `${ctx}${k}`, {contextPath: ctx}); await idle(page).catch(() => {}); };
    const visitor = () => signOut(page).catch(() => {});
    const snap = async (name, extra = {}, png = false) => { const s = await screen(page).catch((e) => ({url: page.url(), error: flat(e.message)})); record(name, {...s, ...extra}); if (png) await shot(page, name).catch(() => {}); return s; };
    const step = async (k, fn) => {
        try { const v = await fn(); fact(k, v === undefined ? 'done' : v); return v; } catch (e) {
            fact(k, {FAILED: flat(e.stack || e.message, 700)}); await snap(`zz-${k.replace(/[^a-z0-9]+/gi, '-').slice(0, 50)}`, {}, true); return null;
        }
    };
    const part = async (name, fn) => { if (!on(name)) return; console.log(`[k5 ${app.name}] === ${name}`); await step(`${name}.whole`, async () => { const o = {}; try { await fn(o); } catch (e) { o.FAILED = flat(e.stack || e.message, 700); await snap(`zz-${name}`, {}, true); } return o; }); await visitor(); };
    const {A, B, C, E, G, H, K, M, P} = S;

    const subPage = async (ctx, name, {png = false, l = 'en'} = {}) => { const status = await go(at(ctx, '/about/submissions', l)); const f = await page.evaluate(SUBPAGE); await snap(name, {facts: f}, png); return {status, ...f}; };
    const short = (f) => ({status: f.status, notice: f.notice, order: f.order, policies: (f.policies || []).map((p) => p.text)});
    const readStart = async (name, png = false) => {
        await page.locator('h1').first().waitFor().catch(() => {}); await idle(page);
        if (await page.locator('#startSubmission-title-control_ifr').count()) await page.waitForFunction(() => window.tinymce?.get('startSubmission-title-control')?.initialized).catch(() => {});
        await sleep(600); const f = await page.evaluate(STARTFORM); await snap(name, {facts: f}, png); return f;
    };
    const briefStart = (f) => ({url: f.url, h1: f.h1, choices: f.choices, fields: f.fields.map((x) => x.slice(0, 70)), text: f.fields.length ? undefined : f.text.slice(0, 500)});
    const pressLink = async (title) => { await page.locator('.section_policy').filter({has: page.getByRole('heading', {name: title, exact: true})}).getByRole('link', {name: title, exact: true}).click(); await page.waitForURL(/\/submission/).catch(() => {}); };

    const grid = () => page.locator('#sectionsGridContainer').first();
    const form = () => page.locator('form#sectionForm').first();
    const openTab = async (ctx) => { await go('about:blank'); await go(at(ctx, '/management/settings/context')); await page.locator('#sections-button').first().click(); await idle(page); await grid().locator('tr.gridRow').first().waitFor(); await sleep(400); };
    const titles = () => grid().locator('tbody:not(.empty) tr.gridRow').evaluateAll((trs) => trs.map((tr) => `${(tr.querySelector('[id$="-title"]') || tr.querySelector('td')).innerText.replace(/\s+/g, ' ').replace(/^Settings\s*/, '').trim()}${tr.querySelector('input[type=checkbox]')?.checked ? ' [inactive]' : ''}`));
    const ready = async () => { await form().locator('[name="title[en]"]').waitFor(); await idle(page); await page.waitForFunction(() => [...document.querySelectorAll('form#sectionForm textarea')].every((e) => window.tinymce?.get(e.id)?.initialized)).catch(() => {}); await sleep(500); };
    const openEdit = async (title) => { const row = grid().locator('tr.gridRow').filter({hasText: title}).first(); await row.locator('a.show_extras').first().click(); await sleep(400); await page.locator(`tr#${await row.getAttribute('id')} + tr`).getByRole('link', {name: 'Edit', exact: true}).first().click(); await ready(); };
    const policyId = () => form().locator('textarea[name="policy[en]"]').getAttribute('id');
    const policyValue = async () => page.evaluate((i) => window.tinymce.get(i).getContent(), await policyId());
    const typePolicy = async (text) => { const b = page.frameLocator(`#${await policyId()}_ifr`).locator('body'); await b.click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); if (text) await page.keyboard.type(text); await sleep(300); return policyValue(); };
    const pressSave = async (name) => {
        const w = page.waitForResponse((r) => r.request().method() === 'POST' && /update-section/.test(r.url()), {timeout: 15000}).catch(() => null);
        await form().getByRole('button', {name: 'Save', exact: true}).click();
        const r = await w; await sleep(1500); await idle(page).catch(() => {}); const s = await snap(name);
        return {status: r ? r.status() : null, notices: s.notices, open: await form().isVisible().catch(() => false)};
    };
    const tick = async (ctx, title, name, box) => { await openTab(ctx); await openEdit(title); await form().locator(`input[name="${box}"]`).check(); return pressSave(name); };

    // ================================================================== setup
    if (!S.setupDone) await part('setup', async (o) => {
        await as(A, 'mg'); await openTab(A); o.before = await titles();
        o.closed = await tick(A, 'Closed', 's-closed', 'isInactive'); o.edOnly = await tick(A, 'EdOnly', 's-edonly', isOPS ? 'editorRestriction' : 'editorRestricted');
        await openTab(A); await grid().getByRole('link', {name: 'Order', exact: true}).first().click(); await sleep(800);
        const src = await grid().locator('tr.gridRow').filter({hasText: 'Later'}).first().boundingBox(); const dst = await grid().locator('tr.gridRow').first().boundingBox();
        await page.mouse.move(src.x + 40, src.y + src.height / 2); await page.mouse.down(); await page.mouse.move(src.x + 40, src.y + src.height / 2 - 5, {steps: 5}); await page.mouse.move(dst.x + 40, dst.y + 3, {steps: 30}); await sleep(300); await page.mouse.move(dst.x + 40, dst.y + 2, {steps: 2}); await page.mouse.up(); await sleep(700);
        await grid().getByRole('link', {name: 'Done', exact: true}).first().click(); await sleep(1500); await idle(page);
        await openTab(A); o.after = await titles(); await snap('s-after', {rows: o.after}, true); S.setupDone = true; save();
    });

    // ================================================================== about
    await part('about', async (o) => {
        const ctx = isOMP ? P : A;
        await visitor(); o.visitor = short(await subPage(ctx, 'a-visitor', {png: true}));
        for (const k of [...Object.keys(ROLES), 'admin']) { await as(ctx, k); o[k] = short(await subPage(ctx, `a-${k}`, {png: ['au', 'mg'].includes(k)})); }
        if (!isOMP) { await as(B, 'mg'); o.managerOfAnother = short(await subPage(A, 'a-manager-of-another')); }
        await visitor(); o.pkVisitor = short(await subPage('publicknowledge', 'a-pk-visitor'));
    });

    // ================================================================== start: the links, and a policy under the choice
    await part('start', async (o) => {
        for (const [who, titlesOf] of [['au', ['Open', 'Later']], ['mg', ['Closed', 'EdOnly']], ['se', ['Closed']]]) {
            await as(A, who);
            for (const title of titlesOf) { await subPage(A, `l-${who}-page`); await pressLink(title); o[`${who} pressed ${title}`] = briefStart(await readStart(`l-${who}-from-${title}`, who === 'au')); }
        }
        await as(A, 'au'); await go(at(A, '/submission')); o.typed = briefStart(await readStart('l-au-typed')); o.picked = {};
        for (const title of ['Open', 'Bare', 'Later']) { await page.getByRole('radio', {name: title, exact: true}).check(); await sleep(500); const f = await readStart(`l-au-picked-${title}`, title !== 'Later'); o.picked[title] = f.fields.slice(0, 6); }
        await loc(page, '"Make a Submission": a section\'s radio', page.getByRole('radio', {name: 'Open', exact: true}));
        const n = dialogs.length; await subPage(A, 'l-au-left'); o.leftWithSectionPicked = {url: rel(page.url()), dialogs: dialogs.slice(n)};
        await as(A, 'mg'); await go(at(A, '/submission')); await readStart('l-mg-typed'); await page.getByRole('radio', {name: 'EdOnly', exact: true}).check(); await sleep(500); o.picked['EdOnly as manager'] = (await readStart('l-mg-picked-EdOnly')).fields.slice(0, 6);
    });

    // ================================================================== single: one section left
    await part('single', async (o) => {
        await as(G, 'au'); await subPage(G, 'o-g-au-page'); await pressLink('Solo'); o.authorFromSolo = briefStart(await readStart('o-g-au-from-Solo', true)); o.authorSeesPolicyOnForm = o.authorFromSolo.fields.some((x) => /Solo policy/.test(x));
        await as(G, 'mg'); o.managerPage = short(await subPage(G, 'o-g-mg-page')); await pressLink('Gone'); const f = await readStart('o-g-mg-from-Gone', true); o.managerFromGone = briefStart(f); o.policiesOnForm = {solo: /Solo policy/.test(f.text), gone: /Gone policy/.test(f.text)};
        if (!S.begun) {
            await page.frameLocator('#startSubmission-title-control_ifr').locator('body').click(); await page.keyboard.type('K5 begun from the link of Gone');
            for (const b of await page.locator('main input[type=checkbox]').all()) if (await b.isVisible()) await b.check();
            const as2 = page.locator('main input[type=radio]'); o.submitAs = await as2.count();
            await page.getByRole('button', {name: 'Begin Submission'}).click(); await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 45000}); await idle(page); await sleep(1500);
            S.begun = Number(new URL(page.url()).searchParams.get('id')); save();
        } else await go(at(G, `/submission?id=${S.begun}`));
        const s = await snap('o-g-mg-wizard', {}, true); o.wizard = flat(s.text.main, 500);
        o.draftSection = sql(app, `select ss.setting_value from submissions s join publications p on p.publication_id = s.current_publication_id join section_settings ss on ss.section_id = p.section_id and ss.setting_name = 'title' where s.submission_id = ${S.begun}`);
        await as(K, 'au'); await go(at(K, '/submission')); o.kAuthor = briefStart(await readStart('o-k-au'));
        for (const k of ['se', 'mg']) { await as(K, k); await go(at(K, '/submission')); o[`k ${k}`] = briefStart(await readStart(`o-k-${k}`)); }
    });

    // ================================================================== notopen
    await part('notopen', async (o) => {
        for (const [n, ctx] of [['b', B], ['c', C]]) {
            await visitor(); o[`${n} visitor`] = short(await subPage(ctx, `n-${n}-visitor`, {png: true}));
            for (const k of [...FEW.filter((x) => x !== 'rd'), ...(isOPS ? [] : ['rd']), ...(isOPS ? ['rd'] : []), 'admin']) { await as(ctx, k); o[`${n} ${k}`] = short(await subPage(ctx, `n-${n}-${k}`, {png: k === 'mg'})); }
        }
        await as(B, 'au'); await go(at(B, '/submission')); o.bAuthorForm = briefStart(await readStart('n-b-au-form'));
        await as(B, 'se'); await subPage(B, 'n-b-se-again'); await pressLink('Only'); o.bModeratorForm = briefStart(await readStart('n-b-se-from-Only'));
    });

    // ================================================================== nopolicy: the notice counts sections, not policies
    await part('nopolicy', async (o) => {
        if (!S.N) { // the first section keeps the app's default policy when the seed gives none, so the bare one stands second
            const p = `${S.t}n`; const more = isOPS ? {wordCount: 0} : {};
            await app.api.createContext({tag: p, context: {name: `K5 n ${S.t}`}, users: [{username: `${p}mg`, roles: ['manager']}, {username: `${p}au`, roles: ['author']}],
                sections: [{abbrev: 'OLD', title: 'Old', policy: 'Old policy', isInactive: true, ...(isOPS ? {path: 'old'} : {}), ...more}, {abbrev: 'NOP', title: 'Nopolicy', ...(isOPS ? {path: 'nop'} : {}), ...more}]});
            S.N = p; save();
        }
        await visitor(); o.visitor = short(await subPage(S.N, 'n-n-visitor')); await as(S.N, 'au'); o.au = short(await subPage(S.N, 'n-n-au')); await as(S.N, 'mg'); o.mg = short(await subPage(S.N, 'n-n-mg'));
    });

    // ================================================================== policy: Settings bullet 3
    await part('policy', async (o) => {
        const first = isOPS ? 'Preprints' : 'Articles';
        await as(H, 'mg'); await openTab(H); o.rows = await titles(); await openEdit(first); o.firstPolicy = await policyValue(); await snap('p-first-window', {policy: o.firstPolicy}); await form().getByRole('link', {name: 'Cancel', exact: true}).click(); await sleep(800);
        if (!(await titles()).some((x) => /Newone/.test(x))) {
            await grid().getByRole('link', {name: 'Create Section'}).first().click(); await ready(); o.newPolicy = await policyValue(); await snap('p-create-window', {policy: o.newPolicy});
            await form().locator('[name="title[en]"]').fill('Newone'); await form().locator('[name="abbrev[en]"]').fill('NEW'); if (await form().locator('[name="path"]').count()) await form().locator('[name="path"]').fill('newone');
            o.saveNew = await pressSave('p-new-saved');
        }
        const both = async (n) => {
            const p = await subPage(H, `p-${n}-page`); await go(at(H, '/submission')); await readStart(`p-${n}-form`);
            if (await page.getByRole('radio', {name: 'Newone', exact: true}).count()) { await page.getByRole('radio', {name: 'Newone', exact: true}).check(); await sleep(500); }
            const f = await readStart(`p-${n}-form-picked`, true); return {page: p.policies.map((x) => x.text), form: f.fields.slice(1, 5)};
        };
        o.noPolicy = await both('none');
        for (const [n, text] of [['typed', 'New policy typed'], ['space', ' '], ['typed again', 'New policy again'], ['cleared', '']]) {
            await openTab(H); await openEdit('Newone'); const box = await typePolicy(text); const s = await pressSave(`p-save-${n.replace(' ', '-')}`); await openTab(H); await openEdit('Newone');
            o[n] = {box, save: s, reopened: await policyValue(), ...(await both(n.replace(' ', '-')))};
        }
        await visitor(); o.visitorAtEnd = short(await subPage(H, 'p-visitor'));
    });

    // ================================================================== french
    await part('french', async (o) => {
        if (!E) { o.seed = S.eError; return; }
        await visitor(); o.visitorEn = short(await subPage(E, 'f-visitor-en')); o.visitorFr = short(await subPage(E, 'f-visitor-fr', {l: 'fr_CA'})); o.visitorRaw = await rawKeys(page);
        await as(E, 'au'); const f = await subPage(E, 'f-au-fr', {png: true, l: 'fr_CA'}); o.authorFr = {...short(f), links: f.policies.map((p) => p.links)}; o.authorRaw = await rawKeys(page);
        await go(at(E, '/submission', 'fr_CA')); o.form = briefStart(await readStart('f-au-form-fr'));
        for (const [i, r] of (await page.locator('input[type=radio][name=sectionId]').all()).entries()) { await r.check(); await sleep(500); o[`picked ${i}`] = (await readStart(`f-au-form-fr-${i}`)).fields.slice(0, 6); }
    });

    // ================================================================== press: Rules 11, 12c, 13c
    await part('press', async (o) => {
        await visitor(); o.visitor = short(await subPage(P, 'q-visitor', {png: true})); await as(P, 'au'); o.author = short(await subPage(P, 'q-au'));
        await go(at(P, '/submission')); o.form = briefStart(await readStart('q-au-form'));
        await as(P, 'mg'); await go(at(P, '/management/settings/context')); await page.locator('#sections-button').first().click(); await idle(page); await sleep(800);
        const g = page.locator('#seriesGridContainer'); await g.locator('tr.gridRow a.show_extras').first().click(); await sleep(400); await g.getByRole('link', {name: 'Edit', exact: true}).first().click(); await page.locator('form#seriesForm [name="path"]').waitFor(); await idle(page); await sleep(800);
        const f = page.locator('form#seriesForm'); o.window = (await f.innerText()).split('\n').map((x) => flat(x, 120)).filter(Boolean); o.boxes = await f.locator('input[type=checkbox]').evaluateAll((els) => els.map((e) => `${e.checked ? 'x' : '-'} ${(e.closest('label')?.innerText || '').trim()}`)); o.names = await f.locator('input:not([type=hidden]), select, textarea').evaluateAll((els) => els.map((e) => e.name)); await snap('q-window');
    });

    // ================================================================== disable: Rules 12d, 13b
    const setDisabled = async (ctx, want, name) => {
        await go(at(ctx, '/management/settings/workflow')); await page.locator('#submission-button').first().click().catch(() => {}); await sleep(600);
        await page.locator('#disableSubmissions-button').first().click().catch(() => {}); await sleep(600);
        const box = page.locator('input[name="disableSubmissions"]').first(); await box.waitFor(); await box.setChecked(want);
        const f = page.locator('form').filter({has: page.locator('input[name="disableSubmissions"]')}); const w = page.waitForResponse((r) => /\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15000}).catch(() => null);
        await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await sleep(1200); await idle(page); const s = await snap(name); return {status: r ? r.status() : null, notices: s.notices, text: flat(await f.innerText(), 300)};
    };
    await part('disable', async (o) => {
        const ctx = isOMP ? P : A;
        await as(ctx, 'mg'); o.tick = await setDisabled(ctx, true, 'd-ticked');
        try {
            await visitor(); o.visitor = short(await subPage(ctx, 'd-visitor', {png: true}));
            for (const k of [...FEW, 'admin']) { await as(ctx, k); o[k] = short(await subPage(ctx, `d-${k}`, {png: k === 'au'})); }
            if (!isOMP) for (const [k, t] of [['au', 'Open'], ['mg', 'Later'], ['mg', 'Closed']]) { await as(ctx, k); await subPage(ctx, `d-${k}-page`); await pressLink(t); o[`${k} pressed ${t}`] = briefStart(await readStart(`d-${k}-from-${t}`, k === 'au')); }
        } finally { await as(ctx, 'mg'); o.untick = await setDisabled(ctx, false, 'd-unticked'); }
        await as(ctx, 'au'); o.after = short(await subPage(ctx, 'd-after'));
    });

    // ================================================================== cross: the neighbours' screens
    const filters = async (ctx, user, view, name) => {
        await as(ctx, user); await go(at(ctx, `/dashboard/${view}`)); const b = page.getByRole('button', {name: 'Filters', exact: true}).first(); await b.waitFor(); await idle(page); await sleep(600); await b.click();
        const w = page.getByRole('dialog').filter({has: page.getByRole('button', {name: 'Apply Filters', exact: true})}).last(); await w.waitFor(); await idle(page); await sleep(900);
        const o = await w.evaluate((d) => { const t = (s) => (s || '').replace(/\s+/g, ' ').trim(); return [...d.querySelectorAll('.pkpFormField')].filter((f) => f.getClientRects().length).map((f) => t(f.innerText).slice(0, 200)); }); await snap(name, {fields: o});
        await w.getByRole('button', {name: 'Close'}).first().click().catch(() => {}); return o;
    };
    await part('cross', async (o) => {
        const ctx = isOMP ? 'publicknowledge' : A; const mg = isOMP ? 'manager.maya' : 'mg'; const au = isOMP ? 'author.alex' : 'au';
        if (isOMP) {
            for (const [u, v] of [[mg, 'editorial'], [au, 'mySubmissions']]) { await step(`cross.filters ${v}`, async () => { await signIn(page, u, {contextPath: ctx}); return filtersPk(v); }); }
            return;
        }
        o.dashboard = await filters(ctx, mg, 'editorial', 'x-filters-mg'); o.mySubmissions = await filters(ctx, au, 'mySubmissions', 'x-filters-au');
        await as(A, 'mg'); await go(at(A, `/dashboard/editorial?workflowSubmissionId=${S.subq}`)); await sleep(1200); await idle(page);
        const wf = page.locator('[role="dialog"]:visible').first(); await wf.getByRole('link', {name: /^(Issue|Preprint entry)$/i}).last().click(); await idle(page); await sleep(1800);
        o.sectionList = await wf.locator('select').evaluateAll((els) => els.map((s) => `${s.name}: ${[...s.options].map((x) => x.text.trim()).join(' | ')}`)); await snap('x-section-list', {}, true);
        await wf.getByRole('link', {name: 'Title & Abstract', exact: true}).first().click(); await idle(page); await sleep(1500); o.titleAbstract = flat(await wf.innerText(), 900); await snap('x-title-abstract');
        await visitor(); const read = async (p, n) => { const status = await go(at(A, p)); await snap(n, {}, true); return {status, text: flat(await page.locator('.pkp_structure_main').innerText().catch(() => page.locator('body').innerText()), 900)}; };
        if (isOJS) { o.article = await read(`/article/view/${S.pub}`, 'x-article'); o.issue = await read('/issue/current', 'x-issue'); } else { o.preprint = await read(`/preprint/view/${S.pub}`, 'x-preprint'); o.archives = await read('/preprints', 'x-archives'); o.section = await read('/preprints/section/opn', 'x-section'); }
    });
    async function filtersPk(v) {
        await go(at('publicknowledge', `/dashboard/${v}`)); const b = page.getByRole('button', {name: 'Filters', exact: true}).first(); await b.waitFor(); await idle(page); await sleep(600); await b.click();
        const w = page.getByRole('dialog').filter({has: page.getByRole('button', {name: 'Apply Filters', exact: true})}).last(); await w.waitFor(); await idle(page); await sleep(900);
        const o = await w.locator('.pkpFormField').allInnerTexts(); await snap(`x-filters-${v}`, {fields: o}); return o.map((x) => flat(x, 160));
    }

    // ================================================================== api: typed addresses
    const read = async (name, url) => {
        typing = true; let status = null; let body = null;
        try { const r = await page.goto(url, {waitUntil: 'domcontentloaded'}); status = r.status(); body = await r.text(); } catch (e) { body = flat(e.message); }
        typing = false; await sleep(150); let j = null; try { j = JSON.parse(body); } catch { /* not JSON */ }
        await snap(name, {url: rel(url), status, json: j, body: j ? undefined : flat(body, 1500)});
        if (j && Array.isArray(j.items)) return {status, itemsMax: j.itemsMax, n: j.items.length, items: j.items.slice(0, 5).map((i) => `${i.title?.en}${i.isInactive ? ' [inactive]' : ''}${i.editorRestricted ? ' [editorOnly]' : ''}`), last: j.items.length > 5 ? j.items[j.items.length - 1].title?.en : undefined, ids: j.items.length <= 5 ? j.items.map((i) => i.id) : undefined};
        return {status, ...(j && j.id ? {title: j.title?.en, isInactive: j.isInactive, keys: Object.keys(j).sort().join(',')} : j || {body: flat(body, 300)})};
    };
    const api = (ctx, q = '') => app.url(`/index.php/${ctx}/api/v1/sections${q}`);
    await part('api', async (o) => {
        if (!isOJS) {
            const ctx = isOMP ? P : A;
            for (const k of [...Object.keys(ROLES), 'admin']) { await as(ctx, k); o[k] = [await read(`i-${k}-list`, api(ctx)), await read(`i-${k}-one`, api(ctx, '/1'))]; }
            o.adminSite = await read('i-admin-site', api('index')); await visitor(); o.visitor = [await read('i-visitor-list', api(ctx)), await read('i-visitor-one', api(ctx, '/1'))]; return;
        }
        await as(B, 'mg'); const other = (await read('i-b-list', api(B))).ids[0];
        await as(A, 'mg'); o.list = await read('i-mg-list', api(A)); const ids = o.list.ids; o.screenOrder = S.setupDone ? 'after "Later" was dragged to the top' : 'as seeded';
        for (const k of [...Object.keys(ROLES), 'admin']) { await as(A, k); o[k] = [await read(`i-${k}-list`, api(A)), await read(`i-${k}-one`, api(A, `/${ids[0]}`))]; }
        await as(A, 'pe'); await go(at(A, '/management/settings/context')); await snap('i-pe-settings'); o.peSettings = flat(await page.locator('body').innerText(), 300);
        await visitor(); o.visitor = [await read('i-visitor-list', api(A)), await read('i-visitor-one', api(A, `/${ids[0]}`))];
        await as(B, 'mg'); o.managerOfAnother = [await read('i-bmg-list', api(A)), await read('i-bmg-one', api(A, `/${ids[0]}`))];
        for (const k of ['mg', 'ed', 'admin']) { await as(A, k); for (const q of ['?searchPhrase=Open', '?searchPhrase=', '?typeIds=1', '?typeIds[]=1&typeIds[]=2']) o[`${k} ${q}`] = await read(`i-${k}-${q.replace(/[^a-z0-9]+/gi, '_')}`, api(A, q)); }
        await as(A, 'mg');
        for (const q of ['?count=2', '?count=2&offset=1', '?offset=3', '?count=0', '?count=abc', '/', `/${ids[2]}`, '/999999', '/0', `/${other}`, '/abc']) o[`mg ${q === `/${other}` ? '/other journal' : q}`] = await read(`i-mg-${q.replace(/[^a-z0-9]+/gi, '_')}`, api(A, q));
        await as(M, 'mg'); for (const q of ['', '?count=1', '?count=99', '?count=100', '?count=101', '?count=150', '?count=-1', '?offset=30', '?offset=100', '?count=100&offset=100', '?offset=-1', '?count=150&offset=5']) o[`102 sections ${q}`] = await read(`i-m${q.replace(/[^a-z0-9-]+/gi, '_')}`, api(M, q));
    });
    await part('site', async (o) => {
        await as(A, 'admin'); const id = (await read('i-site-ids', api(A))).ids[0];
        for (const p of ['sections', `sections/${id}`, 'sections/abc', 'submissions', '_submissions', 'issues', 'userGroups', 'users', 'emailTemplates', 'institutions', 'mailables', 'dois', 'stats/publications', 'stats/users']) {
            const r = await read(`i-site-${p.replace(/\W+/g, '_')}`, app.url(`/index.php/index/api/v1/${p}`)); o[p.replace(String(id), 'number')] = r.items ? {status: r.status, itemsMax: r.itemsMax} : r;
        }
        for (const k of ['mg', 'se', 'au']) { await as(A, k); o[`sections as ${k}`] = await read(`i-site-${k}`, api('index')); }
        await visitor(); o['sections as visitor'] = await read('i-site-visitor', api('index'));
    });

    // ================================================================== norole: the Site Administrator without a role in the context
    await part('norole', async (o) => {
        const ctx = isOMP ? P : C; const x = app.contextTables;
        const q = `from user_user_groups where user_id = (select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id = (select ${x.id} from ${x.table} where path='${ctx}'))`;
        o.rolesBefore = sql(app, `select count(*) ${q}`); sql(app, `delete ${q}`); o.rolesAfter = sql(app, `select count(*) ${q}`);
        await signIn(page, 'admin'); await idle(page).catch(() => {});
        o.page = short(await subPage(ctx, 'r-admin-no-role')); await go(at(ctx, '/submission')); o.form = briefStart(await readStart('r-admin-no-role-form'));
        o.list = await read('r-admin-no-role-list', api(ctx));
    });

    // ================================================================== effects: what the neighbours' screens show of a section's settings
    await part('effects', async (o) => {
        const look = async (n) => {
            await visitor(); const f = {}; if (isOJS) { await go(at(A, '/issue/current')); f.issue = flat(await page.locator('.pkp_structure_main').innerText(), 400); await snap(`e-${n}-issue`, {}, true); }
            const x = await (await page.request.get(app.url(`/index.php/${A}/oai?verb=ListRecords&metadataPrefix=oai_dc`))).text(); f.oai = {sets: x.match(/<setSpec>[^<]*/g), types: x.match(/<dc:type[^>]*>[^<]*/g)};
            await as(A, 'mg'); await go(at(A, `/dashboard/editorial?workflowSubmissionId=${S.subq}`)); await sleep(1200); await idle(page); const wf = page.locator('[role="dialog"]:visible').first(); await wf.getByRole('link', {name: 'Title & Abstract', exact: true}).first().click(); await idle(page); await sleep(2500);
            await snap(`e-${n}-title-abstract`, {}, true); f.titleAbstract = flat((await wf.innerText()).match(/Abstract[\s\S]*$/)?.[0], 300); return f;
        };
        o.before = await look('before'); await openTab(A); await openEdit('Open');
        await form().locator('[name="wordCount"]').fill('3'); await form().locator('[name="identifyType[en]"]').fill('Working Paper');
        if (isOJS) for (const b of ['hideTitle', 'hideAuthor']) await form().locator(`input[name="${b}"]`).check();
        o.save = await pressSave('e-saved'); o.after = await look('after');
    });

    fact(`sectionCalls ${PARTS.join('+').slice(0, 60)}`, sectionCalls); fact(`dialogs ${PARTS.join('+').slice(0, 60)}`, dialogs);
    if (on('single')) note(`K5 [${app.name}]: "Make a Submission" is ready when TinyMCE's "startSubmission-title-control" is initialized; a section's radio is getByRole('radio', {name, exact}); on "Submissions" a policy block is .section_policy, its link the section's name`);
    await close();
});
