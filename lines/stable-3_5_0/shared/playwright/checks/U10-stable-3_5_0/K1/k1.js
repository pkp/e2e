// U10 on stable-3_5_0, claim check, chunk K1: the "Theme" tab (its fields, saving and leaving, languages,
// typography, colour, summary, header image, statistics chart).
// Spec: lines/stable-3_5_0/docs/specs/U10-appearance-and-theming.md, Fields "Theme", Rules 1-10, Settings
// bullets 1-8 and 26, register A10, A13, A27, A28, A29; notes td40, td42, td48.
//
// The chunk is three scripts, each run twice per app (PROBE_RUN=s1, then s2), one app per process:
//   1. main's kept script of the same tab, which runs unchanged here (fields, leaving, five fonts and colours,
//      summary, header image, chart choices, "Show Series", per-language pictures):
//        PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U10-stable-3_5_0 PROBE_AGENT=ccK1k1 PROBE_RUN=s2 \
//          bin/app-lock.sh shared ojs -- node bin/probe.js ojs shared/playwright/checks/U10/K1/k1.js
//   2. main's kept script of the colour (the box, the REST API, a returning browser; about 8 minutes):
//        … PROBE_AGENT=ccK1i1 PROBE_RUN=s2 PHASES=seed,field,box,api,leave,multi … shared/playwright/checks/U10/I1/i1.js
//      Its "multi" phase is spoiled by any "Theme" save on the same install meanwhile: read its `poll` first.
//   3. this file, for what those two leave open:
//        PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U10-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 \
//          bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U10-stable-3_5_0/K1/k1.js
//      PART=seed,fonts,picker,summary,logo,dates,forms,times,chart,second,admin,own,site (default all; a later part alone reuses
//      outFile('k1-state.json') of its run)
//        fonts    all seven "Typography" choices on the public pages
//        picker   the colour picker's other controls, an emptied box, a code without "#"
//        summary  the summary box ticked with no summary typed, then typed on the "Masthead" tab
//        logo     Rule 3: an English logo with its alternate text, read by a French visitor
//        dates    Rules 3a, 3b: French dates by default and once saved, a press's second version
//        forms    Settings 26: French ticked under "Forms" on "Setup" > "Languages"
//        times    Rule 3c: one moment on four screens, French and English
//        chart    Rule 9, td48: the months the chart names, an item with old visits, one with none
//        second   Rule 1: a change saved on each of the six tabs of one journal, the same tabs of a second one
//        admin    the tab as the Site Administrator
//        own      Rules 4a, 4b; site: A10's site half (4 minutes); both on an installation of the script's own (ownServer), since the
//                 site's theme and the compiled templates are shared by every journal
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, apiAs, sql, outFile, serverLog, ownServer} =
    require('../../../probe');

const ALL = ['seed', 'fonts', 'picker', 'summary', 'logo', 'dates', 'forms', 'times', 'chart', 'second', 'admin', 'own', 'site'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const RUN = process.env.PROBE_RUN || 's1';
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php/, '');

/** A public page as data: the header, the fonts, the dates, the summary, the raw codes. */
const PUBLIC = () => {
    const cs = (e) => (e ? getComputedStyle(e) : null);
    const txt = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
    const main = document.querySelector('.pkp_structure_main') || document.body;
    const head = document.querySelector('.pkp_structure_head');
    const name = document.querySelector('.pkp_site_name a');
    const nav = document.querySelector('#navigationPrimary > li > a');
    const first = (font) => (font || '').split(',')[0].replace(/"/g, '');
    const about = document.querySelector('.homepage_about');
    return {
        lang: document.documentElement.lang, title: document.title, h1: txt(main.querySelector('h1')),
        bg: head && cs(head).backgroundColor, name: name && {text: txt(name), colour: cs(name).color, font: first(cs(name).fontFamily)},
        nav: nav && {text: txt(nav), colour: cs(nav).color, font: first(cs(nav).fontFamily)},
        body: first(cs(document.body).fontFamily),
        headings: [...main.querySelectorAll('h1, h2, h3')].filter((h) => h.getClientRects().length).slice(0, 5).map((h) => `${h.tagName} ${txt(h).slice(0, 40)}: ${first(cs(h).fontFamily)}`),
        sheets: [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')),
        about: about && {heading: txt(about.querySelector('h2')), text: txt(about), height: Math.round(about.getBoundingClientRect().height)},
        skip: [...document.querySelectorAll('.cmp_skip_to_content a')].map(txt),
        dates: [...main.querySelectorAll('.item.date_published, .item.published, .obj_monograph_summary .date, .obj_article_summary .published, .obj_preprint_summary .details, .published')].map(txt).slice(0, 8),
        text: txt(main).slice(0, 700),
    };
};

/** The statistics chart as the page's own script holds it. */
const CHART = () => {
    const c = document.querySelector('canvas.usageStatsGraph');
    const s = c && c.closest('section, .item');
    const charts = (window.pkpUsageStats && window.pkpUsageStats.charts) || {};
    return {
        canvas: !!c, drawn: c ? [Math.round(c.getBoundingClientRect().width), Math.round(c.getBoundingClientRect().height)] : null,
        section: s ? {heading: (s.querySelector('h2, h3') || {}).innerText, text: s.innerText.trim(), controls: s.querySelectorAll('button, select, input, a').length} : null,
        noStats: !!document.querySelector('.usageStatsUnavailable'),
        charts: Object.values(charts).map((x) => ({type: x.config.type, labels: x.data.labels, sets: x.data.datasets.map((d) => ({label: d.label, data: d.data}))})),
        sent: window.pkpUsageStats && window.pkpUsageStats.data ? JSON.stringify(window.pkpUsageStats.data).slice(0, 1500) : null,
    };
};

forEachApp(async (app) => {
    const isOjs = app.name === 'ojs', isOmp = app.name === 'omp', isOps = app.name === 'ops';
    const {WebsiteSettings} = require('../../../pages/AppearancePages.js');
    const {DiscussionList} = require('../../../pages/TasksDiscussionsPages.js');
    const stateFile = outFile('k1-state.json');
    let st = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : null;
    const saveState = () => fs.writeFileSync(stateFile, JSON.stringify(st, null, 2));
    const fact = (k, v) => { record('facts', {[k]: v}, {merge: true}); console.log(`[k1 ${app.name} ${RUN}] ${k}: ${JSON.stringify(v).slice(0, 1800)}`); };
    const step = async (name, fn) => { const o = {}; try { await fn(o); } catch (e) { o.ERR = flat(e.stack || e.message, 700); } fact(name, o); };
    const snap = async (page, name, extra = {}) => {
        const s = await screen(page).catch((e) => ({url: page.url(), screenError: flat(e.message, 200)}));
        record(name, {...s, ...extra}); await shot(page, name).catch(() => {}); return s;
    };
    const itemPath = (id) => (isOjs ? `/article/view/${id}` : isOmp ? `/catalog/book/${id}` : `/preprint/view/${id}`);
    const listPath = isOjs ? '/issue/current' : isOmp ? '/catalog' : '/preprints';
    const summaryRe = /Show the (journal|press|server) summary on the homepage\./;

    // ------------------------------------------------------------------ seed
    if (on('seed') || !st) {
        const t = tag('u10sk1');
        const A = `${t}a`, B = `${t}b`;
        const people = (c) => [
            {username: `${c}mg`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'},
            {username: `${c}au`, roles: ['author'], givenName: 'Ada', familyName: 'Author'},
        ];
        const ctx = async (c, forms) => app.api.createContext({
            tag: c,
            context: {name: {en: `K1 ${isOmp ? 'Press' : isOps ? 'Server' : 'Journal'} ${forms ? 'Alpha' : 'Beta'}`}, acronym: 'KON', country: 'CA', supportedLocales: ['en', 'fr_CA'], ...(forms ? {supportedFormLocales: ['en', 'fr_CA']} : {})},
            ...(isOjs ? {issues: [{volume: 1, number: 1, year: 2024, published: true}]} : {}),
            ...(isOps ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}),
            ...(forms ? {libraryFiles: [{name: 'K1 library file', type: 'Other'}]} : {}),
            users: people(c),
        });
        const cA = await ctx(A, true), cB = await ctx(B, false);
        const issue = isOjs ? {issue: {volume: 1, number: 1, year: 2024}} : {};
        const file = isOmp ? {publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: 'Book Manuscript'}]} : {galleys: [{label: 'PDF', file: isOps ? 'preprint.pdf' : 'article.pdf'}]};
        // the item with visits: one month out of the chart's year, two in it
        const now = new Date();
        const month = (back, day = 10) => { const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, day)); return d.toISOString().slice(0, 10); };
        // Written as rows of `metrics_submission`, what the nightly job leaves: the `usage` key of the submission seed
        // answers 500 on this version (PKPUsageStatsSeeder.php reads PKPPublication::STATUS_PUBLISHED). Before the first
        // visit of the item's page, since the page keeps the numbers for a day.
        const visits = [[month(14), 7], [month(11), 2], [month(5), 4], [new Date(now - 864e5).toISOString().slice(0, 10), 3]];
        const old = await app.api.createSubmission({tag: `${A}s1`, context: A, submitter: `${A}au`, title: 'Dated Item', published: true, datePublished: '2024-03-05', ...issue, ...file, ...(isOmp ? {chapters: [{title: 'Tides', page: true, authors: [`${A}au`]}]} : {})});
        for (const [day, n] of visits) sql(app, `insert into metrics_submission (load_id, context_id, submission_id, file_type, assoc_type, date, metric) values ('k1-${t}.log', ${cA.contextId}, ${old.submissionId}, 2, 515, '${day}', ${n})`);
        const fresh = await app.api.createSubmission({tag: `${A}s2`, context: A, submitter: `${A}au`, title: 'Unread Item', published: true, ...issue});
        const beta = await app.api.createSubmission({tag: `${B}s1`, context: B, submitter: `${B}au`, title: 'Beta Item', published: true, datePublished: '2024-03-05', ...issue, ...(isOmp ? {chapters: [{title: 'Tides', page: true, authors: [`${B}au`]}]} : {})});
        // the item in review (a preprint server: submitted), with a discussion the manager opened
        const talk = await app.api.createSubmission({tag: `${A}s3`, context: A, submitter: `${A}au`, title: 'Talk Item', ...(isOps ? {} : {decisions: isOjs ? ['sendExternalReview'] : ['sendExternalReview', 'requestRevisions']}), tasks: [{title: 'K1 discussion', creator: `${A}mg`, participants: [`${A}mg`, `${A}au`], message: 'K1 message'}]});
        st = {A, B, idA: cA.contextId, idB: cB.contextId, old: old.submissionId, chapters: old.chapters || null, fresh: fresh.submissionId, beta: beta.submissionId, betaChapters: beta.chapters || null, talk: talk.submissionId, rounds: talk.reviewRounds || null, visits};
        saveState();
        fact('seed', st);
        note(`K1 [${app.name}] ${RUN}: Alpha ${A} (id ${st.idA}, French under UI and Forms, no summary), Beta ${B} (id ${st.idB}, French under UI alone); items ${st.old} (2024-03-05, visits), ${st.fresh}, ${st.talk} (discussion)`);
    }
    const {A, B} = st;
    const url = (c, p = '', lc = 'en', a = app) => a.url(`/index.php/${c}${lc ? `/${lc}` : ''}${p}`);

    /** A public page in a browser that never opened the journal. */
    const visit = async (address, name, {read = PUBLIC, a = app, after = null} = {}) => {
        const v = await launch(a);
        try {
            const r = await v.page.goto(address); await idle(v.page);
            await v.page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
            const d = await v.page.evaluate(read);
            if (after) d.after = await after(v.page).catch((e) => flat(e.message, 200));
            await snap(v.page, name, {read: d});
            return {status: r && r.status(), at: rel(v.page.url()), ...d};
        } finally { await v.close(); }
    };
    /** "Save" of the "Theme" tab pressed: the request, "Saved". */
    const pressSave = async (page, form) => {
        const sent = page.waitForResponse((r) => /\/api\/v1\/(contexts\/\d+|site)/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null);
        await form.saveButton.click();
        const r = await sent;
        const saved = await form.savedStatus.first().waitFor({timeout: 6000}).then(() => true, () => false);
        let body = null; try { body = r.request().postDataJSON(); } catch { /* none */ }
        return {status: r && r.status(), saved, sentColour: body && body.baseColour};
    };
    const storedColour = (id, a = app) => sql(a, `select coalesce(setting_value,'<null>') from plugin_settings where plugin_name='defaultthemeplugin' and setting_name='baseColour' and context_id=${id}`) || '(no row)';

    const mg = await launch(app);
    const page = mg.page;
    const dialogs = [];
    page.on('dialog', (d) => { dialogs.push(`${d.type()}: ${flat(d.message(), 200)}`); d.accept().catch(() => {}); });
    const as = async (who, c) => { await signOut(page).catch(() => {}); await signIn(page, who, {contextPath: c}); await idle(page).catch(() => {}); };
    const website = async (c, key, lc = 'en') => { const w = new WebsiteSettings(page, c, {locale: lc}); await w.goto(); const f = await w.open(key); await idle(page); return {w, f}; };

    /** A group's choices: "*" marks the chosen one. */
    const choices = (f, name) => f.form.locator(`input[type="radio"][name="${name}"]`).evaluateAll((l) => l.map((e) => `${e.checked ? '*' : ''}${(e.closest('label') || e.parentElement).innerText.replace(/\s+/g, ' ').trim()}`));
    const shows = (f, name) => f.form.locator(`input[type="radio"][name="${name}"]`).first().isVisible();

    try {
        // -------------------------------------------------------------- fonts (Rule 5)
        if (on('fonts')) await step('fonts', async (o) => {
            await as(`${A}mg`, A);
            for (const v of ['notoSans', 'notoSerif', 'notoSerif_notoSans', 'notoSans_notoSerif', 'lato', 'lora', 'lora_openSans']) {
                const {f} = await website(A, 'theme');
                const box = f.form.locator(`input[name="typography"][value="${v}"]`);
                await box.check();
                const save = await pressSave(page, f);
                const label = flat(await box.evaluate((e) => e.closest('label').innerText), 40);
                const home = await visit(url(A), `f-${v}-home`), item = await visit(url(A, itemPath(st.old)), `f-${v}-item`);
                o[v] = {label, save, home: {name: home.name, nav: home.nav && home.nav.font, body: home.body, headings: home.headings}, item: {body: item.body, headings: item.headings}};
            }
            const {f} = await website(A, 'theme'); await f.form.locator('input[name="typography"][value="notoSans"]').check(); o.back = await pressSave(page, f);
        });

        // -------------------------------------------------------------- picker (Fields "Colour", Rule 6; sweep)
        if (on('picker')) {
            await step('picker-look', async (o) => {
                await as(`${A}mg`, A);
                const {f} = await website(A, 'theme');
                const c = f.colourField;
                await loc(page, 'Theme: the colour picker', c.locator('.vc-chrome'));
                o.shown = await c.evaluate((e) => ({text: e.innerText, inputs: [...e.querySelectorAll('input')].map((i) => ({v: i.value, shown: !!i.getClientRects().length, label: (document.getElementById(i.getAttribute('aria-labelledby') || '') || {}).innerText || null})), roles: [...e.querySelectorAll('[role], button, [tabindex]')].map((x) => `${x.tagName} ${x.getAttribute('role')} ${x.getAttribute('aria-label')} ${x.className}`.slice(0, 120))}));
                await snap(page, 'p-look');
                // the arrows beside the box: which boxes they bring
                const arrows = c.locator('.vc-chrome-toggle-icon, .vc-chrome-toggle-btn').first();
                o.arrows = await arrows.count(); o.modes = [];
                for (let i = 0; i < 3 && o.arrows; i++) {
                    await arrows.click(); await sleep(400);
                    o.modes.push(await c.locator('input:visible').evaluateAll((l) => l.map((i2) => `${(document.getElementById(i2.getAttribute('aria-labelledby') || '') || {}).innerText || ''}=${i2.value}`)));
                    await snap(page, `p-mode-${i}`);
                }
                // the red box of the first other mode set to 0
                await arrows.click(); await sleep(300);
                const r = c.locator('input:visible').first();
                o.rgbBefore = await c.locator('input:visible').evaluateAll((l) => l.map((i2) => i2.value));
                await r.fill('200'); await r.press('Enter'); await r.blur(); await sleep(300);
                o.rgbAfter = await c.locator('input').evaluateAll((l) => l.map((i2) => i2.value));
                o.save = await pressSave(page, f); o.stored = storedColour(st.idA);
                await snap(page, 'p-rgb-saved');
                o.home = await visit(url(A), 'p-rgb-home').then((h) => ({bg: h.bg, name: h.name}));
                // the large field pressed
                const {f: f2} = await website(A, 'theme');
                const sat = f2.colourField.locator('.vc-saturation').first(); await sat.scrollIntoViewIfNeeded(); await sleep(300); const bb = await sat.boundingBox();
                await page.mouse.click(bb.x + bb.width * 0.9, bb.y + bb.height * 0.1); await sleep(400);
                o.afterField = await f2.colourBox.inputValue(); o.fieldSave = await pressSave(page, f2); o.fieldStored = storedColour(st.idA);
            });
            await step('picker-codes', async (o) => {
                for (const code of ['#000080', '', 'FF0000', '#AbCdEf', '#1E6292FF', '#1E6292']) {
                    const {w, f} = await website(A, 'theme');
                    const before = await f.colourBox.inputValue();
                    await f.typeColour(code); await sleep(300);
                    const typed = await f.colourBox.inputValue();
                    const save = await pressSave(page, f);
                    const s = await snap(page, `p-code-${code.replace(/\W/g, '') || 'empty'}`);
                    const samePage = await f.colourBox.inputValue();
                    await w.reload(); const g = await w.open('theme');
                    const after = await g.colourBox.inputValue();
                    const home = await visit(url(A), `p-code-${code.replace(/\W/g, '') || 'empty'}-home`);
                    o[code || '(emptied)'] = {before, typed, save, notices: s.notices, samePage, after, stored: storedColour(st.idA), bg: home.bg, name: home.name && home.name.colour, nav: home.nav && home.nav.colour};
                }
            });
        }

        // -------------------------------------------------------------- summary (Rule 7)
        if (on('summary')) await step('summary', async (o) => {
            await as(`${A}mg`, A);
            const {f} = await website(A, 'theme');
            await f.form.getByRole('checkbox', {name: summaryRe}).check(); o.save = await pressSave(page, f);
            o.empty = await visit(url(A), 's-home-ticked-no-summary').then((h) => ({about: h.about, skip: h.skip}));
            await page.goto(url(A, '/management/settings/context')); await idle(page);
            const id = 'masthead-description-control-en';
            await page.waitForFunction((x) => window.tinymce && window.tinymce.get(x) && window.tinymce.get(x).initialized, id, {timeout: T});
            const frame = page.frameLocator(`[id="${id}_ifr"]`).locator('body'); await frame.click(); await frame.pressSequentially('A summary typed on the tab.');
            const form = page.locator(`[id="${id}"]`).locator('xpath=ancestor::form[1]');
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+$/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null);
            await form.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; o.masthead = r && r.status(); await sleep(800);
            await snap(page, 's-masthead-saved');
            o.filled = await visit(url(A), 's-home-ticked-summary').then((h) => ({about: h.about, skip: h.skip}));
            o.filledFrench = await visit(url(A, '', 'fr_CA'), 's-home-ticked-summary-fr').then((h) => ({about: h.about, skip: h.skip}));
            const {f: g} = await website(A, 'theme');
            await g.form.getByRole('checkbox', {name: summaryRe}).uncheck(); o.back = await pressSave(page, g);
            o.off = await visit(url(A), 's-home-unticked').then((h) => ({about: h.about, skip: h.skip}));
        });

        // -------------------------------------------------------------- logo (Rule 3: the logo with its alternate text)
        if (on('logo')) await step('logo', async (o) => {
            await as(`${A}mg`, A);
            const LOGO = () => { const i = document.querySelector('.pkp_site_name a img'); return {lang: document.documentElement.lang, img: i && {src: i.getAttribute('src').replace(/^.*\//, ''), alt: i.getAttribute('alt')}}; };
            const {f, w} = await website(A, 'appearance-setup');
            const box = f.logo('en');
            const buf = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
            o.upload = await box.choose({name: 'logo.png', mimeType: 'image/png', buffer: buf});
            await box.altText.fill('Alpha logo in English'); o.save = await pressSave(page, f); await snap(page, 'g-logo-saved');
            await w.reload(); await w.open('appearance-setup');
            for (const lc of ['en', 'fr_CA']) o[lc] = await visit(url(A, '', lc), `g-logo-${lc}`, {read: LOGO});
        });

        // -------------------------------------------------------------- dates (Rules 3a, 3b; A13)
        if (on('dates')) {
            const readAll = async (c, id, chapters, label) => {
                const o = {};
                for (const lc of ['fr_CA', 'en']) {
                    o[`item ${lc}`] = (await visit(url(c, itemPath(id), lc), `d-${label}-item-${lc}`)).dates;
                    if (isOmp && chapters && chapters.length) o[`chapter ${lc}`] = (await visit(url(c, `${itemPath(id)}/chapter/${chapters[0].id || chapters[0].chapterId}`, lc), `d-${label}-chapter-${lc}`)).dates;
                    const l = await visit(url(c, listPath, lc), `d-${label}-list-${lc}`); o[`list ${lc}`] = {dates: l.dates, text: flat(l.text, 250)};
                }
                return o;
            };
            if (isOmp && !st.v2) await step('dates-second-version', async (o) => {
                const {PublishScreen} = require('../../../../../apps/omp/playwright/pages/PublishSchedulePages.js');
                await as(`${A}mg`, A);
                const p = new PublishScreen(page, A);
                await p.gotoEditorial(st.old); await p.selectPage('Title & Abstract');
                // the window lands on its workflow stage afterwards, so it is opened again on the new version
                if (!st.v2draft) { await p.createNewVersion(); st.v2draft = true; saveState(); await sleep(2500); await snap(page, 'd-v2-created'); await page.goto('about:blank'); await p.gotoEditorial(st.old); await p.selectPage('Title & Abstract'); }
                o.draft = (await visit(url(A, itemPath(st.old)), 'd-v2-draft-item')).dates;
                await p.publish();
                await snap(page, 'd-v2-published'); st.v2 = true; saveState(); o.done = true;
            });
            await step('dates-A-default', async (o) => Object.assign(o, await readAll(A, st.old, st.chapters, 'A0')));
            await step('dates-A-tab', async (o) => {
                await as(`${A}mg`, A);
                const {w, f} = await website(A, 'dateTime');
                o.languages = await f.form.locator('.pkpFormLocales button').allInnerTexts();
                o.frenchShownFirst = await shows(f, 'dateFormatLong-fr_CA');
                await f.showLanguage('French'); await sleep(500);
                o.frenchShownThen = await shows(f, 'dateFormatLong-fr_CA');
                o.french = await choices(f, 'dateFormatLong-fr_CA'); o.frenchShort = await choices(f, 'dateFormatShort-fr_CA');
                await snap(page, 'd-A-tab-fr');
                await f.form.locator('input[name="dateFormatLong-fr_CA"][value="j F Y"]').check(); o.save = await pressSave(page, f);
                await w.reload(); const g = await w.open('dateTime'); o.frenchReloaded = (await choices(g, 'dateFormatLong-fr_CA')).filter((x) => x.startsWith('*')); o.englishReloaded = (await choices(g, 'dateFormatLong-en')).filter((x) => x.startsWith('*'));
            });
            await step('dates-A-saved', async (o) => Object.assign(o, await readAll(A, st.old, st.chapters, 'A1')));
            await step('dates-B-tab', async (o) => {
                await as(`${B}mg`, B);
                const {f} = await website(B, 'dateTime');
                o.languages = await f.form.locator('.pkpFormLocales button').allInnerTexts();
                o.frenchGroups = await f.form.locator('input[name$="-fr_CA"]').count();
                await snap(page, 'd-B-tab');
                await f.form.locator('input[name="dateFormatLong-en"][value="j F Y"]').check();
                await f.form.locator('input[name="dateFormatShort-en"][value="d.m.Y"]').check(); o.save = await pressSave(page, f);
            });
            await step('dates-B-saved', async (o) => Object.assign(o, await readAll(B, st.beta, st.betaChapters, 'B1')));
        }

        // -------------------------------------------------------------- times (Rule 3c, td42)
        if (on('times')) {
            const key = isOps ? 'workflow_5' : null;
            // a journal's "Notifications" list holds what an editor sent the author: a decision recorded on screen
            if (isOjs && !st.notified) await step('times-decision', async (o) => {
                const {DecisionPage} = require('../../../../../apps/ojs/playwright/pages/ReviewStagePages.js');
                await as(`${A}mg`, A);
                await page.goto(url(A, `/decision/record/${st.talk}?decision=4&reviewRoundId=${st.rounds[0].id}`)); await idle(page);
                const d = new DecisionPage(page); o.heading = flat(await page.locator('h1').first().innerText());
                await d.completeAll(); await snap(page, 't-decision-recorded'); st.notified = true; saveState();
            });
            for (const lc of ['en', 'fr_CA']) {
                await step(`times-${lc}-manager`, async (o) => {
                    await as(`${A}mg`, A);
                    if (lc === 'en') {
                        const {f} = await website(A, 'dateTime');
                        for (const g of ['timeFormat', 'datetimeFormatShort', 'datetimeFormatLong']) { o[`${g} en`] = await choices(f, `${g}-en`); o[`${g} fr`] = await choices(f, `${g}-fr_CA`); }
                        await f.showLanguage('French').catch(() => {}); await snap(page, 't-tab');
                    } else {
                        const {f} = await website(A, 'dateTime', 'fr_CA');
                        for (const g of ['timeFormat', 'datetimeFormatShort']) o[`${g} fr`] = await choices(f, `${g}-fr_CA`);
                        await snap(page, 't-tab-fr-interface');
                    }
                    // the library file's window
                    await page.goto(url(A, '/management/settings/workflow', lc)); await idle(page);
                    await page.locator('#library-button').first().click();
                    const row = page.locator('tr.gridRow').filter({hasText: 'K1 library file'}).first(); await row.waitFor({timeout: T}); await idle(page);
                    await row.locator('a.show_extras').first().click(); await sleep(400);
                    await row.locator('xpath=following-sibling::tr[1]').locator('a').first().click();
                    const val = page.locator('[role="dialog"]:visible td.value').first(); await val.waitFor({timeout: T}); await idle(page); await sleep(500);
                    await snap(page, `t-library-${lc}`);
                    o.library = await page.locator('[role="dialog"]:visible tr').filter({has: page.locator('td.label')}).evaluateAll((l) => l.map((tr) => `${tr.querySelector('td.label').textContent.trim()}: ${(tr.querySelector('td.value') || {textContent: ''}).textContent.replace(/\s+/g, ' ').trim()}`));
                });
                await step(`times-${lc}-discussion`, async (o) => {
                    await page.goto('about:blank');
                    await page.goto(url(A, `/dashboard/editorial?workflowSubmissionId=${st.talk}${key ? `&workflowMenuKey=${key}` : ''}`, lc)); await idle(page);
                    const list = page.locator('div[id^="component-grid-queries-queriesgrid"]').filter({visible: true}).first(); await list.waitFor({timeout: 45_000});
                    const row = list.locator('tr.gridRow').filter({hasText: 'K1 discussion'}).first(); await row.waitFor({timeout: T}); await idle(page);
                    o.listRow = (await row.locator('td').allInnerTexts()).map((x) => flat(x));
                    await row.locator('td').first().locator('a').filter({hasText: 'K1 discussion'}).first().click();
                    const msg = page.locator('#readQueryContainer:visible div[id^="component-grid-queries-querynotesgrid"] tr.gridRow').first(); await msg.waitFor({timeout: T}); await idle(page); await sleep(500);
                    o.message = (await msg.locator('td').allInnerTexts()).map((x) => flat(x)); await snap(page, `t-discussion-${lc}`);
                });
                await step(`times-${lc}-author`, async (o) => {
                    await as(`${A}au`, A);
                    await page.goto(url(A, `/dashboard/mySubmissions?workflowSubmissionId=${st.talk}`, lc)); await idle(page); await sleep(1500);
                    await snap(page, `t-author-${lc}`);
                    const h = page.locator('h3').filter({hasText: /^\s*(Notifications|Avis)\s*$/}).filter({visible: true}).first();
                    o.headings = await page.locator('[role="dialog"] h2:visible, [role="dialog"] h3:visible').allInnerTexts();
                    o.hasList = await h.count();
                    if (o.hasList) o.rows = (await h.locator('xpath=following-sibling::ul[1]/li').allInnerTexts()).map((x) => flat(x));
                });
            }
        }

        // -------------------------------------------------------------- forms (Settings 26)
        if (on('forms')) await step('forms', async (o) => {
            await as(`${B}mg`, B);
            const boxesOf = (f) => f.form.locator('[id*="-fr_CA"]').count();
            const {w, f} = await website(B, 'appearance-setup'); o.setupBefore = {languages: await f.form.locator('.pkpFormLocales button').allInnerTexts(), french: await boxesOf(f)};
            await w.openSideTab('languages'); await idle(page); await sleep(800);
            const boxes = () => page.locator('#languages input[type="checkbox"], #languages input[type="radio"]').evaluateAll((l) => l.map((e) => `${e.id.replace(/-[0-9a-f]{10,}.*$/, '')}=${e.checked}`));
            o.grid = await boxes(); await snap(page, 'l-before');
            const fr = page.locator('input[id^="select-cell-fr_CA-formLocale"]').first();
            const sent = page.waitForResponse((r) => /save-language-setting/.test(r.url()), {timeout: T}).catch(() => null);
            await fr.click(); const r = await sent; o.tick = r && r.status(); await sleep(1200); o.gridAfter = await boxes(); await snap(page, 'l-ticked');
            for (const key of ['appearance-setup', 'advanced', 'dateTime', 'theme', 'lists']) {
                const {f: g} = await website(B, key);
                o[key] = {languages: await g.form.locator('.pkpFormLocales button').allInnerTexts(), french: await g.form.locator('[id*="-fr_CA"], [name$="-fr_CA"]').count()};
                await snap(page, `l-after-${key}`);
            }
        });

        // -------------------------------------------------------------- chart (Rule 9, td48)
        if (on('chart')) for (const v of ['bar', 'line', 'none']) await step(`chart-${v}`, async (o) => {
            await as(`${A}mg`, A);
            const {f} = await website(A, 'theme');
            await f.form.locator(`input[name="displayStats"][value="${v}"]`).check(); o.save = await pressSave(page, f);
            o.visited = await visit(url(A, itemPath(st.old)), `c-${v}-visited`, {read: CHART, after: async (p) => {
                const c = p.locator('canvas.usageStatsGraph'); if (!(await c.count())) return null;
                await c.scrollIntoViewIfNeeded(); await sleep(1200); await shot(p, `c-${v}-visited-chart`, {viewport: true});
                const b = await c.boundingBox(); await p.mouse.move(b.x + b.width * 0.55, b.y + b.height * 0.5); await sleep(600); await shot(p, `c-${v}-visited-pointer`, {viewport: true}); await p.mouse.click(b.x + b.width * 0.55, b.y + b.height * 0.5); await sleep(300);
                return {urlAfterPress: rel(p.url())};
            }});
            o.unread = await visit(url(A, itemPath(st.fresh)), `c-${v}-unread`, {read: CHART, after: async (p) => { const c = p.locator('canvas.usageStatsGraph'); if (await c.count()) { await c.scrollIntoViewIfNeeded(); await sleep(1200); await shot(p, `c-${v}-unread-chart`, {viewport: true}); } return null; }});
            if (v === 'bar') o.french = await visit(url(A, itemPath(st.old), 'fr_CA'), `c-${v}-visited-fr`, {read: CHART});
            if (v === 'bar' && isOmp && st.chapters && st.chapters.length) o.chapter = await visit(url(A, `${itemPath(st.old)}/chapter/${st.chapters[0].id || st.chapters[0].chapterId}`), `c-${v}-chapter`, {read: CHART});
        });

        // -------------------------------------------------------------- second (Rule 1: each journal has its own six tabs)
        if (on('second')) await step('second', async (o) => {
            const KEYS = ['theme', 'appearance-setup', 'appearance-masthead', 'advanced', 'lists', 'dateTime'];
            const dump = async (w, key) => { await w.openSideTab(key); await idle(page); await sleep(1500); return w.panel(key).evaluate((p) => JSON.stringify({f: [...p.querySelectorAll('input, select, textarea')].map((e) => [e.name || e.id.replace(/[0-9]{3,}/g, ''), e.type, e.value, e.checked]), rows: [...p.querySelectorAll('.pkpFormField--options__optionLabel')].map((e) => e.textContent.trim()), rich: window.tinymce ? [...p.querySelectorAll('textarea')].filter((e) => window.tinymce.get(e.id)).map((e) => [e.id, window.tinymce.get(e.id).getContent()]) : []})); };
            const all = async (c) => { await as(`${c}mg`, c); const {w} = await website(c, 'theme'); const r = {}; for (const k of KEYS) r[k] = await dump(w, k); return r; };
            const before = await all(B); const aBefore = await all(A);
            const saveOf = async (f) => { const r = await pressSave(page, f); return `${r.status} ${r.saved}`; };
            o.saves = {};
            let f = (await website(A, 'theme')).f; await f.form.locator('input[name="typography"][value="lato"]').check(); o.saves.theme = await saveOf(f);
            f = (await website(A, 'appearance-setup')).f; await f.typeFooter('Alpha footer'); o.saves['appearance-setup'] = await saveOf(f);
            f = (await website(A, 'appearance-masthead')).f; await f.form.locator('button.orderer__down').first().click(); o.saves['appearance-masthead'] = await saveOf(f);
            f = (await website(A, 'advanced')).f; await f.typeAdditionalContent('Alpha content'); o.saves.advanced = await saveOf(f);
            f = (await website(A, 'lists')).f; await f.itemsPerPage.fill('7'); o.saves.lists = await saveOf(f);
            f = (await website(A, 'dateTime')).f; await f.form.locator('input[name="dateFormatShort-en"][value="d-m-Y"]').check(); o.saves.dateTime = await saveOf(f);
            const aAfter = await all(A), after = await all(B);
            o.alphaChanged = KEYS.filter((k) => aAfter[k] !== aBefore[k]); o.betaChanged = KEYS.filter((k) => after[k] !== before[k]);
            await snap(page, 'e-B-after'); await as(`${A}mg`, A);
            f = (await website(A, 'theme')).f; await f.form.locator('input[name="typography"][value="notoSans"]').check(); await saveOf(f);
        });

        // -------------------------------------------------------------- admin (the tab as the Site Administrator)
        if (on('admin')) await step('admin', async (o) => {
            await as('admin', A);
            const {f} = await website(A, 'theme');
            o.labels = await f.fieldLabels(); o.themes = await f.themeChoices(); o.descriptions = (await f.form.locator('.pkpFormField__description').allInnerTexts()).map((x) => flat(x, 200));
            o.links = await f.form.locator('.pkpFormField__description a').count();
            await snap(page, 'a-theme'); await loc(page, 'Theme: "Save"', f.saveButton);
            o.save = await pressSave(page, f);
        });
    } finally { await mg.close().catch(() => {}); }

    // ------------------------------------------------------------------ own (Rules 4a, 4b; A10's site half)
    if (on('own') || on('site')) {
        const own = await ownServer(app);
        const me = own.app;
        const {WebsitePluginsPage, SitePluginsPage} = require('../../../pages/PluginsPages.js');
        const {SiteSettingsPage} = require('../../../pages/SiteSettingsPages.js');
        const b = await launch(me); const p = b.page;
        const theme = async (where) => {
            if (where === 'site') { const s = new SiteSettingsPage(p); await s.goto(); await s.open('Appearance', 'Theme'); }
            else { await p.goto('about:blank'); await p.goto(url(A, '/management/settings/website', 'en', me)); }
            await idle(p); await sleep(800);
            const panel = p.locator('[role="tabpanel"]#theme').first();
            return {panel, list: await panel.locator('select').first().locator('option').allInnerTexts().catch(() => null), labels: (await panel.locator('legend, label').allInnerTexts()).map((x) => flat(x, 60)).slice(0, 14)};
        };
        const press = async (where, name) => {
            const t = await theme(where); const o = {list: t.list, labels: t.labels}; await snap(p, `${name}-before`);
            const w = p.waitForResponse((r) => /\/theme$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null);
            await t.panel.getByRole('button', {name: 'Save', exact: true}).first().click(); const r = await w;
            o.status = r && r.status(); o.body = r && flat(await r.text().catch(() => ''), 250); o.sent = r && flat(r.request().postData(), 250); await sleep(900);
            const s = await snap(p, `${name}-after`); o.notices = s.notices; o.saved = await t.panel.locator('[role="status"]').allInnerTexts().catch(() => []);
            const again = await theme(where); o.listReloaded = again.list; return o;
        };
        const get = async (path) => { const r = await apiAs(p, 'GET', path); return `${r.status()} ${flat(await r.text(), 260)}`; };
        const look = async (address, name) => visit(address, name, {a: me}).then((h) => ({status: h.status, at: h.at, bg: h.bg, body: h.body, name: h.name && h.name.colour, sheets: h.sheets.length}));
        const enter = async (who, c) => { await signOut(p).catch(() => {}); await signIn(p, who, c ? {contextPath: c} : {}); await idle(p).catch(() => {}); };
        try {
            if (on('own')) await step('own-journal-off', async (o) => {
                await enter(`${A}mg`, A);
                const list = new WebsitePluginsPage(p, A); await list.goto();
                o.onGet = await get(`contexts/${st.idA}/theme`);
                o.window = flat(await (await list.list.pressTicked('defaultthemeplugin')).innerText(), 200); await list.list.confirmDisable('defaultthemeplugin'); await snap(p, 'o-journal-unticked');
                o.save = await press('journal', 'o-journal-save');
                o.manager = await get(`contexts/${st.idA}/theme`);
                o.home = await look(url(A, '', 'en', me), 'o-journal-off-home');
                await enter('admin', A); await p.goto(url(A, '/management/settings/website', 'en', me)); await idle(p);
                o.admin = await get(`contexts/${st.idA}/theme`); o.adminSave = await press('journal', 'o-journal-save-admin');
                await enter(`${A}mg`, A); await list.goto(); await list.list.tick('defaultthemeplugin');
                o.back = await press('journal', 'o-journal-back'); o.homeBack = await look(url(A, '', 'en', me), 'o-journal-back-home');
            });
            if (on('own')) await step('own-site-off', async (o) => {
                await enter('admin');
                const list = new SitePluginsPage(p); await list.goto();
                o.onGet = await get('site/theme');
                await list.list.pressTicked('defaultthemeplugin'); await list.list.confirmDisable('defaultthemeplugin'); await snap(p, 'o-site-unticked');
                o.get = await get('site/theme'); o.save = await press('site', 'o-site-save');
                await list.goto(); await list.list.tick('defaultthemeplugin'); o.back = await press('site', 'o-site-back');
            });
            // A10: the site's own pages and a returning browser
            if (on('site')) await step('own-site-colour', async (o) => {
                await enter('admin');
                const save = async (code) => { const t = await theme('site'); const box = t.panel.locator('.pkpFormField--color input').first(); await box.click(); await box.fill(code); await box.press('Enter'); await box.blur(); await sleep(200);
                    const w = p.waitForResponse((r) => /site\/theme$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null); await t.panel.getByRole('button', {name: 'Save', exact: true}).first().click(); const r = await w; return r && r.status(); };
                const address = me.url('/index.php/index/en/login');
                o.first = await save('#000080'); o.compile = await look(address, 'o-site-colour-first');
                // The compiled sheets lie in the checkout's own `cache/` folder, which this installation shares with the
                // fleet's: a "Theme" save there meanwhile makes this sheet young again (Rule 6a). Its age at the opening
                // is recorded, and the wait is done again while it is under two minutes.
                const age = async () => { const v0 = await launch(me); try { const got = v0.page.waitForResponse((x) => /css\?name=stylesheet/.test(x.url()), {timeout: 15_000}).catch(() => null); await v0.page.goto(address); const x = await got; return x ? Math.round((Date.now() - Date.parse(x.headers()['last-modified'])) / 1000) : null; } finally { await v0.close(); } };
                o.ages = [];
                for (let i = 0; i < 4; i++) { await sleep(185_000); o.ages.push(await age()); if (o.ages[i] === null || o.ages[i] > 120) break; }
                const v = await launch(me);
                try {
                    const t0 = Date.now(); const bg = async () => { await idle(v.page); return v.page.evaluate(() => getComputedStyle(document.querySelector('.pkp_structure_head')).backgroundColor); };
                    await v.page.goto(address); o.opened = {ms: Date.now() - t0, bg: await bg()};
                    o.second = await save('#8B0000'); await v.page.reload(); o.reload = {ms: Date.now() - t0, bg: await bg()};
                    o.fresh = (await look(address, 'o-site-colour-fresh')).bg;
                    await sleep(Math.max(0, 40_000 - (Date.now() - t0))); await v.page.reload(); o.later = {ms: Date.now() - t0, bg: await bg()};
                } finally { await v.close(); }
                // a last save clears the shared folder, so no page of the fleet meets this installation's sheets
                o.cleared = await save('#1E6292');
            });
        } finally { await b.close().catch(() => {}); own.close(); }
    }
    fact(`end-${PARTS.join('+').slice(0, 60)}`, {dialogs, log: serverLog(app) ? 'see run record' : null});
});
