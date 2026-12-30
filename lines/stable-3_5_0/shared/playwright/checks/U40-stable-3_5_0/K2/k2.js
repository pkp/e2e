// U40 "Publication metadata" on stable-3_5_0: claim check chunk K2, the "Title & Abstract" page (its boxes, languages, saving,
// abstract policy, formatted-text boxes). Spec lines: Fields 57-89, Rules 3-5, Settings "Sections" and "Submission languages",
// A25, A27 (declared), OMP2, retired A1 A7 A9; open questions td5 td6 td7 td9 td10 td11 td30.
// Beside it: lib.js (helpers). Every PART seeds its own scratch context. Without PART all the app has run, in this order:
//   form     all   one language: the four boxes, "Formatting", toolbars, link, "Save", refusals, the ways out, the roles, "Metadata", the metadata settings
//   menu     all   the "Formatting" menu of Title and Subtitle: a click back into the same box with the menu open, then typing
//   lang     all   three languages: the language bar, columns, counts, a French submission, an over-long hidden language; the Languages table ticked and unticked
//   count    all   (press: the control) "Word Count" 10: at, over, "<", spaces, line breaks, both languages, "Do not require abstracts", no limit
//   vers     all   two versions, "All Versions", what a save reaches; Prefix where readers and lists show the title
//   draft    all   a draft: the wizard's title and steps, the editor's way to it
//   slow     OJS, OPS   the counter with the processor slowed 4, 8 and 20 times, and with every request held back 600 and 2000 ms
//   nolimit  OPS (OJS as control)   a section with no limit stored: a scratch server and one made on "Create Server"
//   section  all   the section window (OMP: the series window): its fields, for the abstract policy
//   meta     all   "Metadata" with every item on, and with none: its order against the settings screen's, its hover texts
//   bold     all   "Bold" and "Italic" pressed at a caret in four kinds of box
// The script takes and yields the app lock itself, so start it without bin/app-lock.sh:
//   PART=form PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U40-stable-3_5_0 PROBE_AGENT=ccK2 \
//       node bin/probe.js <ojs|omp|ops> lines/stable-3_5_0/shared/playwright/checks/U40-stable-3_5_0/K2/k2.js     (then PROBE_RUN=s2)
// Facts: facts-<part>-<run>-<app>.json; screens <part>-<step>-<run>-<app>.json/.png. No assertions: it records, the reader judges.
const L = require('./lib.js');
const {kit, T, sleep, flat, locked, book, as, openPage, readForm, readBox, boxBody, A, TI, SU, typeBox, toolbar, pressSave, focusNow, stored, ready, yieldLock} = L;
const {tag, sql, idle, loc, note, serverLog, waitForSave} = kit;
const PARTS = ['form', 'menu', 'lang', 'count', 'vers', 'draft', 'slow', 'nolimit', 'section', 'meta', 'bold'];
const want = process.env.PART ? process.env.PART.split(',') : PARTS;
const words = (n, stem = 'word') => Array.from({length: n}, (_, i) => `${stem}${i + 1}`).join(' ');
const pre = (p) => `u40vk2${p}`;

const people = (t, app) => [
    {username: `${t}mg`, givenName: 'Mona', familyName: 'Manager', roles: ['manager']},
    {username: `${t}se`, givenName: 'Seth', familyName: 'Section', roles: ['sectionEditor']},
    {username: `${t}au`, givenName: 'Ada', familyName: 'Author', roles: ['author']},
    ...(app.name === 'ops' ? [] : [{username: `${t}ce`, givenName: 'Cody', familyName: 'Copy', roles: ['copyeditor']}]),
];
const sections = (app, list) => (app.name === 'omp' ? {} : {sections: list});
const inSection = (app, abbrev) => (app.name === 'omp' ? {} : {section: abbrev});
const crew = (t, app) => [{username: `${t}se`, role: 'sectionEditor'}, ...(app.name === 'ops' ? [] : [{username: `${t}ce`, role: 'copyeditor'}])];
const TEN = {abbrev: 'TEN', title: 'Ten words', wordCount: 10}, NAB = {abbrev: 'NAB', title: 'No abstract needed', wordCount: 10, abstractsNotRequired: true}, NOL = {abbrev: 'NOL', title: 'No limit'};

const run = {
    async form(app, {fact, snap, step}) {
        const t = tag(pre('f'));
        await app.api.createContext({tag: t, users: people(t, app), ...sections(app, [NOL]), metadata: {keywords: 'enable', subjects: 'enable', dataAvailability: 'enable', type: 'enable'}});
        const S = await app.api.createSubmission({tag: `${t}s`, context: t, submitter: `${t}au`, title: 'Tidal pools', abstract: '<p>Between two tides.</p>', participants: crew(t, app), ...inSection(app, 'NOL')});
        const CE = app.name === 'ops' ? S : await app.api.createSubmission({tag: `${t}ce`, context: t, submitter: `${t}au`, title: 'In copyediting', participants: crew(t, app), decisions: ['skipExternalReview'], ...inSection(app, 'NOL')});
        fact('seed', {t, id: S.submissionId, pub: S.publicationId, ce: CE.submissionId});
        const id = S.submissionId, pub = S.publicationId;
        const m = await as(app, t, `${t}mg`), {page} = m;
        await step(page, 'open', async () => { await openPage(m, id); await snap(page, 'open'); return readForm(page); });
        await step(page, 'toolbars', async () => {
            const o = {untouched: {title: await toolbar(page, TI()), subtitle: await toolbar(page, SU()), abstract: await toolbar(page, A())}};
            for (const [k, i] of [['title', TI()], ['subtitle', SU()]]) {
                await boxBody(page, i).click(); await sleep(500);
                o[`${k}Focused`] = await toolbar(page, i);
                const b = page.locator('.tox-tinymce').filter({has: page.locator(`[id="${i}_ifr"]`)}).getByRole('button', {name: 'Formatting', exact: true});
                await loc(page, `${k}: "Formatting"`, b);
                await b.click(); await sleep(500);
                o[`${k}Menu`] = await page.locator('.tox-toolbar__overflow:visible .tox-tbtn').evaluateAll((x) => x.map((e) => e.getAttribute('aria-label')));
                await snap(page, `formatting-${k}`);
                await m.wf.heading().click(); await sleep(400);
                o[`${k}Left`] = {bar: await toolbar(page, i), menu: await page.locator('.tox-toolbar__overflow:visible').count()}; await snap(page, `menu-left-${k}`); await boxBody(page, A()).click(); await sleep(900); o[`${k}LeftForAbstract`] = await page.locator('.tox-toolbar__overflow:visible').count();
            }
            await boxBody(page, A()).click(); await sleep(400); o.abstractFocused = await toolbar(page, A());
            // by keyboard: from Prefix, Tab into Title
            await page.locator('#titleAbstract-prefix-control-en').focus(); await page.keyboard.press('Tab'); await sleep(500);
            o.tabbed = {focus: await focusNow(page), title: await toolbar(page, TI())};
            return o;
        });
        await step(page, 'formatsSaved', async () => {
            const o = {};
            await page.locator('#titleAbstract-prefix-control-en').fill('The');
            const bar = page.locator('.tox-tinymce').filter({has: page.locator(`[id="${TI()}_ifr"]`)}); o.formats = {};
            for (const f of ['Bold', 'Italic', 'Underline', 'Superscript', 'Subscript']) {
                await typeBox(page, TI(), 'Tidal'); await page.keyboard.press('ControlOrMeta+A');
                if (!(await page.locator('.tox-toolbar__overflow:visible').count())) await bar.getByRole('button', {name: 'Formatting', exact: true}).click();
                await page.locator('.tox-toolbar__overflow:visible').getByRole('button', {name: f, exact: true}).click(); await sleep(400);
                const typed = (await readBox(page, TI())).html; await boxBody(page, SU()).click(); await sleep(800); const r = await pressSave(m); o.formats[f] = {typed, status: r.status, header: await m.wf.header().locator('p').first().innerHTML()};
            }
            await typeBox(page, TI(), 'Tidal pools');
            o.title = (await readBox(page, TI())).html;
            await boxBody(page, TI()).click(); await page.keyboard.press('End'); await page.keyboard.press('Enter'); await sleep(200);
            o.titleAfterEnter = (await readBox(page, TI())).html;
            o.subtitle = await typeBox(page, SU(), 'A study');
            await typeBox(page, A(), 'See the example');
            const abar = page.locator('.tox-tinymce').filter({has: page.locator(`[id="${A()}_ifr"]`)});
            for (const f of ['Bold', 'Italic', 'Superscript', 'Subscript']) { // one word each, typed then selected
                await page.keyboard.press('End'); await page.keyboard.type(` ${f.toLowerCase()}word`, {delay: 20});
                await page.keyboard.press('ControlOrMeta+Shift+ArrowLeft');
                await abar.getByRole('button', {name: f, exact: true}).click(); await sleep(300);
                await page.keyboard.press('End');
                await abar.getByRole('button', {name: f, exact: true}).click().catch(() => {}); await sleep(200);
            }
            o.abstract = (await readBox(page, A())).html;
            await boxBody(page, A()).click(); await page.keyboard.press('ControlOrMeta+Home'); await page.keyboard.press('ControlOrMeta+Shift+ArrowRight');
            await abar.getByRole('button', {name: 'Insert/edit link', exact: true}).click(); await sleep(700);
            const d = page.locator('.tox-dialog'); o.linkWindow = flat(await d.innerText());
            await snap(page, 'link-window');
            await d.locator('input[type="url"], .tox-textfield').first().fill('https://example.org/tides');
            await d.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(500);
            o.linked = (await readBox(page, A())).html;
            o.logBefore = sql(app, `select count(*) from event_log where assoc_id = ${id} and message = 'submission.event.general.metadataUpdated'`);
            o.save = await pressSave(m);
            await snap(page, 'saved');
            o.samePage = {title: (await readBox(page, TI())).html, header: (await readForm(page)).header};
            o.logAfter = sql(app, `select count(*) from event_log where assoc_id = ${id} and message = 'submission.event.general.metadataUpdated'`);
            await sleep(6000); o.noteLater = (await readForm(page)).footer;
            await page.reload(); await openPage(m, id);
            o.reloaded = {prefix: await page.locator('#titleAbstract-prefix-control-en').inputValue(), title: (await readBox(page, TI())).html, subtitle: (await readBox(page, SU())).html, abstract: (await readBox(page, A())).html, header: (await readForm(page)).header};
            o.stored = stored(app, pub, ['prefix', 'title', 'subtitle', 'abstract']);
            o.contributors = flat(await m.wf.header().innerText());
            await m.wf.openActivityLog(); const s = await snap(page, 'log'); o.log = flat(s.text.dialog, 900); await m.wf.closeActivityLog();
            return o;
        });
        await step(page, 'untouchedSave', async () => { await openPage(m, id); const r = await pressSave(m); return {r, log: sql(app, `select count(*) from event_log where assoc_id = ${id} and message = 'submission.event.general.metadataUpdated'`)}; });
        await step(page, 'emptyTitle', async () => {
            const o = {}; await openPage(m, id);
            await typeBox(page, TI(), ''); o.save = await pressSave(m); await snap(page, 'empty-title');
            await loc(page, 'refused form: "Jump to next error"', m.wf.primaryColumn().getByRole('button', {name: 'Jump to next error'}));
            await loc(page, 'refused form: "Go to Title: …"', m.wf.primaryColumn().getByRole('button', {name: /^Go to Title/}));
            await m.wf.heading().click();
            await m.wf.primaryColumn().getByRole('button', {name: 'Jump to next error'}).click(); await sleep(700); o.jump = await focusNow(page);
            await m.wf.heading().click();
            await m.wf.primaryColumn().getByRole('button', {name: /^Go to Title/}).focus(); await page.keyboard.press('Enter'); await sleep(700); o.goTo = await focusNow(page);
            o.goToSize = await m.wf.primaryColumn().getByRole('button', {name: /^Go to Title/}).evaluate((b) => { const r = b.closest('ul').getBoundingClientRect(); return [r.width, r.height]; });
            o.mark = await page.evaluate((i) => { const f = document.getElementById(i) ? document.getElementById(i).closest('.pkpFormField') : null; const e = f && f.querySelector('.pkpFieldError'); return e ? {cls: e.className, color: getComputedStyle(e).color, icon: !!e.querySelector('svg'), text: e.innerText} : null; }, TI());
            return o;
        });
        // the refused form's two kinds of button, by mouse and by key; then the flagged box is clicked into and typed in at once
        const where = () => page.evaluate(() => { const c = document.querySelector('div.pkp-modal-scroll-container'); return {scroll: Math.round(c.scrollTop), errorsAt: [...document.querySelectorAll('.pkpFieldError')].map((e) => Math.round(e.getBoundingClientRect().top)), view: window.innerHeight}; });
        for (const [k, name, how] of [['none', null, null], ['jumpClick', 'Jump to next error', 'click'], ['jumpEnter', 'Jump to next error', 'Enter'], ['jumpSpace', 'Jump to next error', 'Space'], ['goToEnter', /^Go to Title/, 'Enter'], ['goToSpace', /^Go to Title/, 'Space']]) await step(page, `errorButton.${k}`, async () => {
            const o = {}; await openPage(m, id); await typeBox(page, TI(), ''); await pressSave(m); o.refused = await where();
            if (name) {
                const b = m.wf.primaryColumn().getByRole('button', {name});
                if (how === 'click') await b.click(); else { await b.focus(); o.focused = await where(); await page.keyboard.press(how, {delay: 80}); }
                await sleep(1200); o.after = await where(); o.focus = await focusNow(page); await snap(page, `error-${k}`);
            }
            await boxBody(page, TI()).click(); await page.keyboard.type('Tidal pools', {delay: 90}); await sleep(700); o.typed = (await readBox(page, TI())).html; o.focusThen = await focusNow(page); await snap(page, `error-${k}-typed`);
            if (o.typed !== 'Tidal pools') { await boxBody(page, TI()).click(); await page.keyboard.press('End'); await page.keyboard.type('idal pools', {delay: 90}); await sleep(600); o.typedAgain = (await readBox(page, TI())).html; }
            o.footer = await readForm(page).then((f) => ({footer: f.footer, save: f.save})); return o;
        });
        await step(page, 'emptyAll', async () => {
            const o = {}; await openPage(m, id);
            await typeBox(page, TI(), ''); await typeBox(page, A(), ''); o.save = await pressSave(m); await snap(page, 'empty-all');
            if (o.save.errors.length > 1) {
                const b = m.wf.primaryColumn().getByRole('button', {name: 'Jump to next error'});
                o.jumps = []; for (let i = 0; i < 3; i++) { await b.click(); await sleep(700); o.jumps.push(await focusNow(page)); }
                o.typed = await typeBox(page, TI(), 'Tidal pools'); o.one = (await readForm(page)).footer;
                await b.click(); await sleep(700); o.jumpAfterFixing = await focusNow(page);
            }
            await openPage(m, id); o.reloaded = {title: (await readBox(page, TI())).html, abstract: (await readBox(page, A())).html};
            return o;
        });
        await step(page, 'emptyAbstract', async () => { const o = {}; await openPage(m, id); await typeBox(page, A(), ''); o.save = await pressSave(m); await snap(page, 'empty-abstract'); await openPage(m, id); o.reloaded = (await readBox(page, A())).html; return o; });
        await step(page, 'leave', async () => {
            const o = {};
            for (const caret of ['in', 'out']) {
                await openPage(m, id); await typeBox(page, SU(), `Unsaved ${caret}`); if (caret === 'out') await m.wf.heading().click();
                const n = m.dialogs.length; await m.wf.dialog().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1500);
                o[caret] = {dialogs: m.dialogs.slice(n), panelLeft: await page.locator('[data-cy="sidemodal-header"]').count(), top: flat(await page.getByRole('dialog').last().innerText({timeout: 1000}).catch(() => null), 200)};
            }
            await openPage(m, id); o.subtitle = (await readBox(page, SU())).html; return o;
        });
        await step(page, 'metadataPage', async () => {
            await openPage(m, id, 'Metadata'); await ready(page, 'metadata-dataAvailability-control-en');
            const o = {form: await readForm(page), das: await toolbar(page, 'metadata-dataAvailability-control-en')};
            await boxBody(page, 'metadata-dataAvailability-control-en').click(); await sleep(400); o.dasFocused = await toolbar(page, 'metadata-dataAvailability-control-en');
            await snap(page, 'metadata'); return o;
        });
        await step(page, 'dashboardRow', async () => { await page.goto(app.url(`/index.php/${t}/en/dashboard/editorial?currentViewId=active`)); await idle(page); await snap(page, 'dashboard'); return flat(await page.getByRole('row').nth(1).innerText(), 300); });
        await step(page, 'metadataSettings', async () => {
            await page.goto(app.url(`/index.php/${t}/en/management/settings/workflow`)); await idle(page);
            await page.getByRole('tab', {name: 'Metadata', exact: true}).click(); await idle(page); const s = await snap(page, 'metadata-settings');
            return {groups: await page.locator('fieldset.pkpFormField:visible > legend, .pkpFormField:visible > legend').allInnerTexts().then((x) => x.map((y) => flat(y, 60))), plain: /plain language/i.test(s.text.main), text: flat(s.text.main, 3000)};
        });
        await m.close();
        for (const [who, u, author] of [['sectionEditor', `${t}se`, false], ['copyeditor', `${t}ce`, false], ['author', `${t}au`, true]]) {
            if (who === 'copyeditor' && app.name === 'ops') continue;
            const r = await as(app, t, u);
            await step(r.page, `role.${who}`, async () => {
                const o = {}; await openPage(r, who === 'copyeditor' ? CE.submissionId : id, 'Title & Abstract', {author}); o.form = await readForm(r.page); await snap(r.page, `role-${who}`);
                await boxBody(r.page, TI()).click(); await sleep(400); o.title = await toolbar(r.page, TI());
                await boxBody(r.page, A()).click(); await sleep(400); o.abstract = await toolbar(r.page, A());
                if (o.form.save[0] && !o.form.save[0].disabled) { await typeBox(r.page, TI(), ''); o.refused = await pressSave(r); await typeBox(r.page, TI(), `Tidal pools by ${who}`); o.saved = await pressSave(r); }
                return o;
            });
            await r.close();
        }
    },

    async menu(app, {fact, snap, step}) {
        const t = tag(pre('m'));
        await app.api.createContext({tag: t, users: people(t, app), ...sections(app, [NOL])});
        const S = await app.api.createSubmission({tag: `${t}s`, context: t, submitter: `${t}au`, title: 'Tidal pools', abstract: '<p>Between two tides.</p>', ...inSection(app, 'NOL')}), id = S.submissionId; fact('seed', {t, id});
        const m = await as(app, t, `${t}mg`), {page} = m;
        const open = () => page.locator('.tox-toolbar__overflow:visible').count();
        for (const [k, box] of [['title', TI()], ['subtitle', SU()]]) for (const how of ['noMenu', 'openedOnly', 'bold', 'boldNoClick', 'boldTwoClicks', 'boldOtherBoxFirst']) await step(page, `${k}.${how}`, async () => {
            const o = {}; await openPage(m, id); await typeBox(page, box, 'Tidal'); await page.keyboard.press('ControlOrMeta+A');
            if (how !== 'noMenu') { await page.locator('.tox-tinymce').filter({has: page.locator(`[id="${box}_ifr"]`)}).getByRole('button', {name: 'Formatting', exact: true}).click(); await sleep(400); }
            if (/^bold/.test(how)) { await page.locator('.tox-toolbar__overflow:visible').getByRole('button', {name: 'Bold', exact: true}).click(); await sleep(500); }
            o.made = (await readBox(page, box)).html; o.menu = await open(); o.focus0 = await focusNow(page);
            if (how === 'boldOtherBoxFirst') { await boxBody(page, A()).click(); await sleep(800); o.menuOther = await open(); }
            if (how !== 'boldNoClick') { await boxBody(page, box).click(); await sleep(1200); } if (how === 'boldTwoClicks') { await boxBody(page, box).click(); await sleep(1200); }
            o.menuBack = await open(); o.focus = await focusNow(page); await snap(page, `${k}-${how}-back`); await page.keyboard.press('End'); await page.keyboard.type('pools', {delay: 90}); await sleep(700); o.typed = (await readBox(page, box)).html; await snap(page, `${k}-${how}-typed`); return o;
        });
        await m.close();
    },

    async lang(app, {fact, snap, step}) {
        const t = tag(pre('l'));
        await app.api.createContext({tag: t, context: {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}, users: people(t, app), ...sections(app, [TEN]), metadata: {keywords: 'enable', dataAvailability: 'enable'}});
        const sub = (k, extra) => app.api.createSubmission({tag: `${t}${k}`, context: t, submitter: `${t}au`, participants: crew(t, app), ...inSection(app, 'TEN'), ...extra});
        const E = await sub('e', {title: 'Tidal pools', abstract: '<p>Between two tides.</p>'});
        const F = await sub('f', {locale: 'fr_CA', title: {fr_CA: 'Les marées'}, abstract: {fr_CA: '<p>Entre deux marées.</p>'}});
        const P = await sub('p', {title: 'Plain neighbour', abstract: '<p>Only English here.</p>'});
        const H = await sub('h', {title: {en: 'Hidden French', fr_CA: 'Caché'}, abstract: {en: '<p>Short enough.</p>', fr_CA: `<p>${words(12, 'mot')}</p>`}});
        const ids = {E: E.submissionId, F: F.submissionId, P: P.submissionId, H: H.submissionId};
        fact('seed', {t, ids, pubs: {E: E.publicationId, F: F.publicationId, H: H.publicationId}});
        const m = await as(app, t, `${t}mg`), {page} = m;
        // Settings › Website › "Setup" › "Languages": the submission languages' columns ticked and unticked
        const grid = () => page.locator('#submissionLanguageGridContainer');
        const openGrid = async () => { await page.goto('about:blank'); await page.goto(app.url(`/index.php/${t}/en/management/settings/website`)); await idle(page); await page.locator('#setup-button').click(); await page.getByRole('tab', {name: 'Languages', exact: true}).click(); await grid().locator('tr.gridRow').first().waitFor({timeout: T}); await idle(page); };
        const readGrid = () => grid().evaluate((c) => ({head: [...c.querySelectorAll('thead th')].map((x) => x.innerText.trim()), rows: [...c.querySelectorAll('tr.gridRow')].map((r) => [...r.querySelectorAll('td')].map((d) => { const i = d.querySelector('input'); return i ? (i.checked ? '[x]' : '[ ]') : d.innerText.trim(); }).join(' '))}));
        const tick = async (row, col) => { const g = await readGrid(); const n = g.head.findIndex((h) => new RegExp(col, 'i').test(h)); const box = grid().locator('tr.gridRow').filter({hasText: row}).locator('td').nth(n).locator('input'); const a = page.waitForResponse((r) => /language-grid/.test(r.url()) && r.request().method() === 'POST', {timeout: 8000}).catch(() => null); await box.click(); const r = await a; await idle(page); await sleep(800); return {status: r && r.status(), grid: await readGrid()}; };
        await step(page, 'addGerman', async () => {
            const o = {}; await openGrid(); o.before = await readGrid(); await grid().getByRole('link', {name: 'Add/Remove Languages', exact: true}).click(); const w = page.locator('form#addLanguageForm'); await w.waitFor({timeout: T}); await idle(page); o.window = flat(await w.innerText(), 300);
            await w.locator('input[type="checkbox"][value="de"]').check(); await snap(page, 'add-language'); await w.locator('button[type="submit"], input[type="submit"]').first().click(); await grid().locator('tr.gridRow').filter({hasText: 'German'}).waitFor({timeout: T}); await idle(page); await sleep(800); o.added = await readGrid();
            o.metadata = await tick('German', 'metadata'); o.submissions = await tick('German', 'submissions'); await snap(page, 'grid-german'); return o;
        });
        const bar = (name) => m.wf.primaryColumn().locator('.pkpFormLocales').getByRole('button', {name, exact: true});
        await step(page, 'open', async () => {
            const o = {}; await openPage(m, ids.E); await snap(page, 'open'); o.first = await readForm(page);
            await loc(page, 'language bar: "French (Canada)"', bar('French (Canada)')); await bar('French (Canada)').click(); await sleep(1500); await snap(page, 'french'); o.french = await readForm(page);
            await bar('German').click(); await sleep(1500); o.german = await readForm(page);
            await bar('German').click(); await sleep(700); o.closed = await readForm(page).then((f) => ({bar: f.bar, labels: f.fields.map((x) => x.label)})); return o;
        });
        await step(page, 'globe', async () => { // what the globe beside each box says under the pointer
            await openPage(m, ids.E); const g = m.wf.primaryColumn().locator('.multilingualProgress button:visible, .multilingualProgress svg:visible'); if (!(await g.count())) { await snap(page, 'globe'); return {globes: 0, html: await m.wf.primaryColumn().locator('.multilingualProgress').evaluateAll((x) => x.map((e) => e.outerHTML.slice(0, 400)))}; } await g.first().hover(); await sleep(900); await snap(page, 'globe');
            return {globes: await g.count(), tip: await page.locator('.v-popper__popper:visible').allInnerTexts()};
        });
        await step(page, 'saveFrench', async () => {
            const o = {}; await openPage(m, ids.E); await bar('French (Canada)').click(); await sleep(1200);
            await page.locator('#titleAbstract-prefix-control-fr_CA').fill('Les'); await typeBox(page, TI('fr_CA'), 'Bassins de marée'); o.filled = await readForm(page).then((f) => f.fields.map((x) => `${x.aria}: ${x.languages}`));
            o.save = await pressSave(m); o.after = await readForm(page).then((f) => ({bar: f.bar, fields: f.fields.map((x) => x.aria)}));
            await page.reload(); await openPage(m, ids.E); o.reopened = await readForm(page).then((f) => ({bar: f.bar, fields: f.fields.map((x) => `${x.aria}: ${x.languages}`)}));
            await bar('French (Canada)').click(); await sleep(1200); o.french = {title: (await readBox(page, TI('fr_CA'))).html, prefix: await page.locator('#titleAbstract-prefix-control-fr_CA').inputValue()}; o.stored = stored(app, E.publicationId, ['title', 'prefix']); return o;
        });
        await step(page, 'otherForms', async () => { const o = {}; for (const p of ['Metadata', 'Permissions & Disclosure']) { await openPage(m, ids.E, p); await sleep(700); o[p] = await readForm(page).then((f) => ({bar: f.bar, fields: f.fields.map((x) => `${x.aria}: ${x.languages}`)})); await bar('French (Canada)').click(); await sleep(1000); o[`${p} French`] = await readForm(page).then((f) => f.fields.map((x) => x.aria)); await snap(page, `bar-${p}`); } return o; });
        await step(page, 'frenchSubmission', async () => {
            const o = {}; await openPage(m, ids.F); await snap(page, 'fr-open'); o.first = await readForm(page); await bar('English').click(); await sleep(1200); o.english = await readForm(page);
            await typeBox(page, TI('en'), 'The tides'); o.saveBoth = await pressSave(m); await typeBox(page, TI('en'), ''); o.saveEnglishEmpty = await pressSave(m);
            await typeBox(page, TI('fr_CA'), ''); o.saveFrenchEmpty = await pressSave(m); await snap(page, 'fr-refused'); await openPage(m, ids.F); o.stored = stored(app, F.publicationId, ['title']); return o;
        });
        await step(page, 'hiddenOverLong', async () => {
            const o = {}; await openPage(m, ids.H); o.first = await readForm(page).then((f) => ({bar: f.bar, fields: f.fields.map((x) => `${x.aria} ${x.counter} ${!!x.mark}`)}));
            await typeBox(page, SU(), 'Edited'); o.save = await pressSave(m); await snap(page, 'hidden-refused'); o.after = await readForm(page);
            const j = m.wf.primaryColumn().getByRole('button', {name: 'Jump to next error'});
            if (await j.count()) { await j.click(); await sleep(1200); o.jumped = {focus: await focusNow(page), form: await readForm(page).then((f) => ({bar: f.bar, fields: f.fields.map((x) => `${x.aria} | ${x.counter} | ${x.error}`)}))}; await snap(page, 'hidden-jumped'); }
            o.stored = stored(app, H.publicationId, ['subtitle']); return o;
        });
        for (const [who, u, author] of [['sectionEditor', `${t}se`, false], ['author', `${t}au`, true]]) {
            const r = await as(app, t, u);
            await step(r.page, `role.${who}`, async () => { await openPage(r, ids.E, 'Title & Abstract', {author}); const o = {first: await readForm(r.page)}; await r.wf.primaryColumn().locator('.pkpFormLocales').getByRole('button', {name: 'French (Canada)', exact: true}).click(); await sleep(1200); o.french = await readForm(r.page).then((f) => f.fields.map((x) => x.aria)); await snap(r.page, `role-${who}`); return o; });
            await r.close();
        }
        const seen = async () => {
            const o = {};
            for (const k of ['E', 'P']) { await openPage(m, ids[k]); o[k] = (await readForm(page)).bar; }
            await openPage(m, ids.P); o.line = flat(await m.wf.controlsLeft().innerText());
            const c = page.getByRole('dialog').getByRole('button', {name: 'Change', exact: true});
            if (await c.count()) { await c.first().click(); await idle(page); await sleep(1500); const w = page.getByRole('dialog').last(); o.change = {text: flat(await w.innerText(), 900), radios: await page.locator('input[type="radio"]:visible').evaluateAll((x) => x.map((e) => `${e.value}${e.checked ? '*' : ''}`))}; await snap(page, `change-${Date.now() % 100000}`); }
            return o;
        };
        await step(page, 'changeAtThree', seen);
        await step(page, 'grid', async () => { await openGrid(); await snap(page, 'grid'); return readGrid(); });
        await step(page, 'germanMetadataOnly', async () => { await openGrid(); const g = await tick('German', 'submissions'); return {g, seen: await seen()}; });
        await step(page, 'frenchUnticked', async () => { await openGrid(); const a = await tick('French', 'submissions'); const b = await tick('French', 'metadata'); const c = await tick('German', 'metadata'); return {a, b, c, seen: await seen()}; });
        await m.close();
    },

    async count(app, {fact, snap, step}) {
        const t = tag(pre('c')), press = app.name === 'omp';
        await app.api.createContext({tag: t, context: {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}, users: people(t, app), ...sections(app, [TEN, NAB, NOL])});
        const sub = (k, sec, extra = {}) => app.api.createSubmission({tag: `${t}${k}`, context: t, submitter: `${t}au`, title: `Counted ${k}`, abstract: '<p>Three short words.</p>', participants: crew(t, app), ...inSection(app, sec), ...extra});
        const s = {ten: await sub('ten', 'TEN'), nab: await sub('nab', 'NAB'), nol: await sub('nol', 'NOL'), ce: await (app.name === 'ops' ? sub('ce', 'TEN') : sub('ce', 'TEN', {decisions: ['skipExternalReview']})), raw: await sub('raw', 'TEN', {abstract: 'one two P<0.05 four five six seven eight nine ten eleven twelve'})};
        fact('seed', {t, ids: Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.submissionId])), raw: stored(app, s.raw.publicationId, ['abstract'])});
        const m = await as(app, t, `${t}mg`), {page} = m;
        const counters = async () => (await readForm(page)).fields.filter((x) => /-abstract-control/.test(x.id || '')).map((x) => ({id: x.id, counter: x.counter, mark: x.mark, required: x.required, error: x.error}));
        const kase = async (name, S, text, {l = 'en', show = false} = {}) => step(page, name, async () => {
            await openPage(m, S.submissionId);
            if (l !== 'en') { await m.wf.primaryColumn().locator('.pkpFormLocales').getByRole('button', {name: 'French (Canada)', exact: true}).click(); await sleep(1300); }
            const o = {opened: await counters(), html: await typeBox(page, A(l), text)}; await sleep(500); o.counter = await counters();
            if (show) await snap(page, `${name}-typed`);
            o.save = await pressSave(m); if (show) await snap(page, `${name}-saved`);
            await openPage(m, S.submissionId); o.reloaded = {html: (await readBox(page, A())).html, counter: await counters()}; o.stored = stored(app, S.publicationId, ['abstract']); return o;
        });
        await kase('over12', s.ten, words(12), {show: true});
        await kase('exact10', s.ten, words(10), {show: true});
        await kase('over11', s.ten, words(11));
        await kase('empty', s.ten, '', {show: true});
        await kase('french12', s.ten, words(12, 'mot'), {l: 'fr_CA', show: true});
        await kase('french10', s.ten, words(10, 'mot'), {l: 'fr_CA'});
        await kase('ltThird', s.ten, 'one two P<0.05 four five six seven eight nine ten eleven twelve', {show: true});
        await kase('ltLate', s.ten, 'one two three four five six seven eight nine ten eleven P<0.05 thirteen');
        await kase('ltSpaces', s.ten, 'one two P < 0.05 four five six seven eight nine ten');
        await kase('ltAllowed', s.ten, 'one two P<0.05 four five');
        await kase('twoSpaces', s.ten, 'one  two  three four five six seven eight nine ten eleven', {show: true});
        await kase('lineBreak', s.ten, 'one two three four five\vsix seven eight nine ten eleven', {show: true});
        await kase('paragraphs', s.ten, 'one two three four five\nsix seven eight nine ten eleven', {show: true});
        await step(page, 'raw', async () => {
            const o = {}; await openPage(m, s.raw.submissionId); o.opened = {html: (await readBox(page, A())).html, counter: await counters()}; await snap(page, 'raw-open');
            await typeBox(page, SU(), 'Only the subtitle changed'); o.save = await pressSave(m); await snap(page, 'raw-saved'); o.stored = stored(app, s.raw.publicationId, ['abstract', 'subtitle']);
            await openPage(m, s.raw.submissionId); o.typed = await typeBox(page, A(), ' thirteen', {clear: false}); o.counter = await counters(); o.save2 = await pressSave(m); o.stored2 = stored(app, s.raw.publicationId, ['abstract']); return o;
        });
        await kase('notRequiredEmpty', s.nab, '', {show: true});
        await kase('notRequired12', s.nab, words(12));
        await kase('noLimit40', s.nol, words(40), {show: true});
        await kase('noLimitEmpty', s.nol, '');
        await step(page, 'refusedThenFixed', async () => { const o = {}; await openPage(m, s.ten.submissionId); await typeBox(page, A(), words(12)); o.save = await pressSave(m); await typeBox(page, A(), words(9)); o.fixed = await readForm(page).then((f) => ({save: f.save, footer: f.footer})); o.save2 = await pressSave(m); return o; });
        await m.close();
        for (const [who, u, author] of [['sectionEditor', `${t}se`, false], ['copyeditor', `${t}ce`, false], ['author', `${t}au`, true]]) {
            if (who === 'copyeditor' && app.name === 'ops') continue;
            const r = await as(app, t, u);
            await step(r.page, `role.${who}`, async () => {
                await openPage(r, (who === 'copyeditor' ? s.ce : s.ten).submissionId, 'Title & Abstract', {author}); const o = {first: await readForm(r.page).then((f) => ({save: f.save, abstract: f.fields.filter((x) => /-abstract-control/.test(x.id || ''))}))};
                if (o.first.save[0] && !o.first.save[0].disabled) { await typeBox(r.page, A(), words(12)); o.refused = await pressSave(r); await typeBox(r.page, A(), ''); o.empty = await pressSave(r); }
                await snap(r.page, `role-${who}`); return o;
            });
            await r.close();
        }
        if (press) return;
    },

    async vers(app, {fact, snap, step}) {
        const t = tag(pre('v'));
        await app.api.createContext({tag: t, users: people(t, app), ...sections(app, [NOL]), metadata: {keywords: 'enable', coverage: 'enable'}});
        const S = await app.api.createSubmission({tag: `${t}s`, context: t, submitter: `${t}au`, title: 'Version one title', published: true, ...inSection(app, 'NOL')});
        const Q = await app.api.createSubmission({tag: `${t}q`, context: t, submitter: `${t}au`, title: 'Queued item', ...inSection(app, 'NOL')});
        fact('seed', {t, id: S.submissionId, pub: S.publicationId, q: Q.submissionId});
        const m = await as(app, t, `${t}mg`), {page} = m, id = S.submissionId;
        const all = async () => { await m.wf.allVersionsButton().click(); await sleep(500); const x = (await page.getByRole('menuitem').allInnerTexts()).map((y) => flat(y)); await m.wf.allVersionsButton().click(); await sleep(400); return x; };
        const here = async () => ({title: (await readBox(page, TI())).html, subtitle: (await readBox(page, SU())).html, prefix: await page.locator('#titleAbstract-prefix-control-en').inputValue(), left: flat(await m.wf.controlsLeft().innerText()), header: (await readForm(page)).header});
        await step(page, 'queued', async () => { const o = {}; for (const p of ['Title & Abstract', 'Metadata', 'Permissions & Disclosure']) { await openPage(m, Q.submissionId, p); o[p] = {left: flat(await m.wf.controlsLeft().innerText()), versions: await all().catch((e) => flat(e.message, 100))}; } await snap(page, 'queued'); return o; });
        await step(page, 'prefixPublished', async () => {
            const o = {}; await openPage(m, id); await snap(page, 'published'); o.before = await here(); await page.locator('#titleAbstract-prefix-control-en').fill('The'); await typeBox(page, SU(), 'With subtitle'); o.save = await pressSave(m); o.after = await here(); return o;
        });
        await step(page, 'reader', async () => {
            const o = {}; const item = {ojs: 'article/view', omp: 'catalog/book', ops: 'preprint/view'}[app.name];
            for (const [k, p] of [['item', `/en/${item}/${id}`], ['home', '/en'], ['list', {ojs: '/en/issue/archive', omp: '/en/catalog', ops: '/en/preprints'}[app.name]], ['issue', '/en/issue/current']]) {
                if (k === 'issue' && app.name !== 'ojs') continue;
                await page.goto(app.url(`/index.php/${t}${p}`)); await idle(page); const s2 = await snap(page, `reader-${k}`);
                o[k] = {tab: s2.title, lines: String(s2.text.main || '').split('\n').filter((x) => /Version one title/.test(x)).map((x) => flat(x, 200))};
            }
            await page.goto(app.url(`/index.php/${t}/en/dashboard/editorial?currentViewId=published`)); await idle(page); o.dashboard = flat(await page.getByRole('row').nth(1).innerText().catch(() => null), 200); return o;
        });
        await step(page, 'newVersion', async () => {
            const o = {}; await openPage(m, id); o.one = await all(); await m.wf.createNewVersion(); await idle(page); await openPage(m, id); o.two = await all(); o.copied = await here();
            await typeBox(page, TI(), 'Version two title'); o.save = await pressSave(m); o.v2 = await here(); await snap(page, 'v2');
            await m.wf.chooseVersion(1); await idle(page); await sleep(2500); o.v1 = await here(); await snap(page, 'v1');
            await typeBox(page, SU(), 'Changed on version one'); o.saveV1 = await pressSave(m); await sleep(800); o.v1After = await here();
            await m.wf.chooseVersion(2); await idle(page); await sleep(2500); o.v2After = await here();
            await m.wf.selectPage('Metadata'); await idle(page); o.metadataHead = {left: flat(await m.wf.controlsLeft().innerText()), versions: await all()};
            await openPage(m, id); o.reloaded = await here(); return o;
        });
        await m.close();
    },

    async draft(app, {fact, snap, step}) {
        const t = tag(pre('d'));
        await app.api.createContext({tag: t, users: people(t, app), ...sections(app, [NOL]), metadata: {keywords: 'request', dataAvailability: 'request'}});
        const S = await app.api.createSubmission({tag: `${t}s`, context: t, submitter: `${t}au`, title: 'Draft pools', submitted: false, ...inSection(app, 'NOL')});
        const id = S.submissionId; fact('seed', {t, id, pub: S.publicationId});
        const a = await as(app, t, `${t}au`), {page} = a;
        const at = () => page.locator('.pkpSteps__step__label--current').innerText().then((x) => flat(x, 60)).catch(() => null);
        await step(page, 'wizard', async () => {
            const o = {}; await page.goto(app.url(`/index.php/${t}/en/submission?id=${id}`)); await idle(page); await sleep(1500); const steps = [];
            for (let i = 0; i < 7; i++) { const s = await snap(page, `wizard-${i}`); const f = await readForm(page); steps.push({at: await at(), labels: f.fields.map((x) => `${x.label}${x.required ? ' *' : ''}`), plain: /plain language/i.test(s.text.main)}); const c = page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}); if (!(await c.isVisible().catch(() => false))) break; await c.click(); await idle(page); await sleep(1500); }
            o.steps = steps; return o;
        });
        await step(page, 'emptyTitle', async () => {
            const o = {}; await page.goto(app.url(`/index.php/${t}/en/submission?id=${id}`)); await idle(page); await sleep(1500); await page.locator('.pkpSteps__step__label').filter({hasText: 'Details'}).first().click().catch(() => {}); await sleep(800);
            o.at = await at(); await typeBox(page, TI(), ''); await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Save for Later', exact: true}).click(); await idle(page); await sleep(2000);
            const s = await snap(page, 'draft-empty-saved'); o.after = {url: page.url(), main: flat(s.text.main, 500), notices: s.notices}; o.stored = stored(app, S.publicationId, ['title']);
            await page.goto(app.url(`/index.php/${t}/en/submission?id=${id}`)); await idle(page); await sleep(1500); for (let i = 0; i < 6; i++) { const c = page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}); if (!(await c.isVisible().catch(() => false))) break; await c.click(); await idle(page); await sleep(1200); }
            const r = await snap(page, 'draft-review'); o.review = {at: await at(), text: flat(r.text.main, 1500)}; return o;
        });
        await a.close();
        const m = await as(app, t, `${t}mg`);
        await step(m.page, 'manager', async () => {
            const o = {}; await m.page.goto(app.url(`/index.php/${t}/en/dashboard/editorial`)); await idle(m.page); const views = m.page.getByRole('navigation').getByRole('link'); o.views = (await views.allInnerTexts()).map((x) => flat(x, 60)); const inc = views.filter({hasText: /Incomplete/}); if (await inc.count()) { await inc.first().click(); await idle(m.page); await sleep(1500); } await snap(m.page, 'manager-list'); o.row = flat(await m.page.getByRole('row').nth(1).innerText().catch(() => null), 300);
            await m.page.goto('about:blank'); await m.page.goto(app.url(`/index.php/${t}/en/dashboard/editorial?workflowSubmissionId=${id}`)); await idle(m.page); await sleep(1500); const s = await snap(m.page, 'manager-address'); o.address = {url: m.page.url(), dialog: flat(s.text.dialog, 700), menu: await m.page.getByRole('dialog').getByRole('navigation').getByRole('link').allInnerTexts().catch(() => null)};
            const p = m.page.getByRole('dialog').getByRole('link', {name: 'Title & Abstract', exact: true});
            if (await p.count()) { await p.first().click(); await idle(m.page); await sleep(2500); const e = m.page.getByRole('dialog', {name: 'Error', exact: true}); o.error = (await e.count()) ? flat(await e.innerText()) : null; await snap(m.page, 'manager-form'); if (o.error) { await e.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(800); } o.form = await readForm(m.page); }
            return o;
        });
        await m.close();
    },

    async slow(app, {fact, snap, step}) {
        if (app.name === 'omp') return;
        const t = tag(pre('s'));
        await app.api.createContext({tag: t, users: people(t, app), ...sections(app, [{abbrev: 'FIF', title: 'Fifty words', wordCount: 50}])});
        const S = await app.api.createSubmission({tag: `${t}s`, context: t, submitter: `${t}au`, title: 'Slow pools', abstract: '<p>one two three four five six</p>', section: 'FIF'});
        fact('seed', {t, id: S.submissionId});
        const m = await as(app, t, `${t}mg`), {page} = m, out = [];
        const cdp = await page.context().newCDPSession(page);
        const counter = () => page.locator('.pkpFormField--richTextarea__wordLimit').innerText({timeout: 1000}).then(flat).catch(() => null);
        // the processor slowed (x), or every request held back by some milliseconds (net) with nothing kept from the page before
        await cdp.send('Network.enable');
        for (const [kind, by, times] of [['x', 1, 2], ['x', 4, 6], ['x', 8, 6], ['x', 20, 5], ['net', 600, 4], ['net', 2000, 3]]) for (let i = 0; i < times; i++) {
            const rate = kind === 'x' ? by : 1;
            await step(page, `${kind}${by}.${i + 1}`, async () => {
                await cdp.send('Emulation.setCPUThrottlingRate', {rate: 1}); await cdp.send('Network.emulateNetworkConditions', {offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1}); await page.goto('about:blank');
                await cdp.send('Network.setCacheDisabled', {cacheDisabled: kind === 'net'}); await cdp.send('Emulation.setCPUThrottlingRate', {rate}); if (kind === 'net') await cdp.send('Network.emulateNetworkConditions', {offline: false, latency: by, downloadThroughput: -1, uploadThroughput: -1});
                await m.wf.gotoEditorial(S.submissionId); await m.wf.selectPage('Title & Abstract'); await page.locator('.pkpFormField--richTextarea__wordLimit').waitFor({timeout: 60_000});
                const o = {}; for (const [k, w] of [['1s', 1000], ['3s', 2000], ['10s', 7000], ['30s', 20000]]) { await sleep(w); o[k] = await counter(); }
                if (!/6\/50/.test(o['30s'] || '')) { o.box = (await readBox(page, A())).html; await snap(page, `${kind}${by}-${i + 1}`); }
                await boxBody(page, A()).click(); await page.keyboard.press('ControlOrMeta+End'); await page.keyboard.type(' seven'); await sleep(3000); o.typed = await counter(); out.push(o['30s']); await yieldLock(); return o;
            });
        }
        fact('at30s', out); await cdp.send('Emulation.setCPUThrottlingRate', {rate: 1}); await m.close();
    },

    async nolimit(app, {fact, snap, step}) {
        if (app.name === 'omp') return;
        const ops = app.name === 'ops', t = tag(pre('n'));
        const C = await app.api.createContext({tag: t, users: people(t, app)});
        const limits = (ctxId) => sql(app, `select section_id, ${ops ? 'abstract_word_count' : 'abstract_word_count'} from sections where ${ops ? 'server_id' : 'journal_id'} = ${ctxId} order by 1`).split('\n');
        const L1 = serverLog(app);
        const landing = async (u, id, author, label) => {
            const {page} = u, o = {}, seen = []; const on = (r) => { if (/_components\/titleAbstract/.test(r.url())) seen.push(r.status()); }; page.on('response', on); const from = L1.mark();
            const err = page.getByRole('dialog', {name: 'Error', exact: true});
            const stand = async () => ({error: (await err.count()) ? flat(await err.innerText(), 400) : null, key: new URL(page.url()).searchParams.get('workflowMenuKey'), boxes: await page.locator('[data-cy="workflow-primary-items"] .pkpFormField').count(), heading: await page.locator('[role="dialog"] h2').allInnerTexts().then((x) => x.map((y) => flat(y, 60))), column: flat(await page.locator('[data-cy="workflow-primary-items"]').innerText().catch(() => null), 300)});
            await page.goto('about:blank');
            await page.goto(app.url(`/index.php/${u.ctx}/en/dashboard/${author ? 'mySubmissions' : 'editorial?currentViewId=active'}`)); await idle(page); await sleep(800);
            await page.getByRole('row').filter({hasText: label}).getByRole('button', {name: /^View/}).first().click({timeout: 10_000}); await page.locator('[data-cy="sidemodal-header"]').waitFor({timeout: T}); await idle(page); await sleep(2500);
            o.landed = await stand(); await snap(page, `${u.ctx.slice(-6)}-${u.username.slice(-2)}-landed`);
            if (o.landed.error) { await err.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1000); o.afterOk = await stand(); }
            await page.getByRole('dialog').getByRole('link', {name: 'Title & Abstract', exact: true}).first().click(); await idle(page); await sleep(2500); o.pressed = await stand(); await snap(page, `${u.ctx.slice(-6)}-${u.username.slice(-2)}-pressed`);
            if (o.pressed.error) { await err.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1000); o.pressedOk = await stand(); }
            page.off('response', on); o.answers = seen; o.log = L1.since(from, {only: `/${u.ctx}/`}).slice(0, 4).map((x) => flat(x, 300)); return o;
        };
        const {SectionsTab} = require('../../../pages/SectionsPages.js');
        const walk = async (name, path, ctxId, accounts, subs) => {
            fact(`${name}.limits`, limits(ctxId));
            for (const [who, u, author] of accounts) { const r = await as(app, path, u); await step(r.page, `${name}.before.${who}`, () => landing(r, subs[0].submissionId, author, 'First preprint')); await r.close(); }
            const g = await as(app, path, accounts[0][1]);
            await step(g.page, `${name}.sectionSaved`, async () => {
                const o = {}; const tab = new SectionsTab(g.page, path, {tab: 'Sections', addLabel: 'Create Section', locale: 'en'}); await tab.goto(); o.titles = await tab.titleCells().allInnerTexts().then((x) => x.map((y) => flat(y))); const win = await tab.openEdit(o.titles[0]); const box = g.page.locator('form#sectionForm input[name="wordCount"]'); o.box = await box.inputValue(); await snap(g.page, `${name}-section`); const r = await win.saveAndClose(); o.status = r.status(); o.limits = limits(ctxId); const again = await tab.openEdit(o.titles[0]); o.boxAfter = await box.inputValue(); void again; return o;
            });
            await g.close();
            for (const [who, u, author] of accounts) { const r = await as(app, path, u); for (const [i, s] of subs.entries()) await step(r.page, `${name}.after.${who}.${i + 1}`, () => landing(r, s.submissionId, author, i ? 'Second preprint' : 'First preprint')); await r.close(); }
        };
        const seedTwo = async (path, au, se) => { const o = []; for (const n of ['First', 'Second']) o.push(await app.api.createSubmission({tag: `${path}${n[0]}`.toLowerCase(), context: path, submitter: au, title: `${n} preprint`, participants: [{username: se, role: 'sectionEditor'}]})); return o; };
        const trio = [['manager', `${t}mg`, false], ['moderator', `${t}se`, false], ['author', `${t}au`, true]];
        fact('seed', {t, id: C.contextId});
        const subs = await seedTwo(t, `${t}au`, `${t}se`);
        await walk('scratch', t, C.contextId, trio, subs);
        if (!ops) return;
        // a section made on "Create Section" with "Word Count" left empty, and one preprint in it
        const g = await as(app, t, `${t}mg`);
        await step(g.page, 'createSection', async () => {
            const o = {}; const tab = new SectionsTab(g.page, t, {tab: 'Sections', addLabel: 'Create Section', locale: 'en'}); await tab.goto(); const win = await tab.openAdd(); const f = g.page.locator('form#sectionForm'); await f.locator('input[name^="title"]').first().fill('Made on screen'); await f.locator('input[name^="abbrev"]').first().fill('MOS'); if (await f.locator('input[name="path"]').count()) await f.locator('input[name="path"]').fill('mos');
            o.box = await f.locator('input[name="wordCount"]').inputValue(); await snap(g.page, 'create-section'); o.status = (await win.saveAndClose()).status(); o.limits = limits(C.contextId);
            const s = await app.api.createSubmission({tag: `${t}m`, context: t, submitter: `${t}au`, title: 'First preprint of the made section', section: 'MOS'}); o.opened = await landing(g, s.submissionId, false, 'of the made section'); return o;
        });
        await g.close();
        // a server made on Administration › Hosted Servers › "Create Server": the seeded people are given its roles in the database
        const adm = await launchAdmin(app), path = `${t}c`;
        await step(adm.page, 'createServer', async () => {
            const H = require('../../../pages/HostedJournalsPages.js'); const hosted = new H.HostedJournalsPage(adm.page, {noun: 'Server', hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server'});
            await adm.page.goto(app.url('/index.php/index/en/admin/contexts')); await hosted.expectOpen(); const w = await hosted.openCreate();
            await w.type(w.title('en'), `Made server ${t}`); await w.type(w.initials('en'), 'MS'); await w.type(w.contactName, 'Mona Manager'); await w.type(w.contactEmail, `${t}mg@mail.test`); await w.country.selectOption({label: 'Canada'}); await w.type(w.path, path);
            if (await w.languageBox('en').count()) { await w.setBox(w.languageBox('en'), true); await w.setBox(w.primaryChoice('en'), true); }
            await w.setBox(w.enableBox, true); await snap(adm.page, 'create-server'); const r = await w.pressSave(); await adm.page.waitForURL(/\/admin\/wizard\/\d+/, {timeout: T}).catch(() => {});
            const cid = sql(app, `select server_id from servers where path = '${path}'`).trim();
            for (const [suffix, role] of [['mg', 16], ['se', 17], ['au', 65536]]) sql(app, `insert into user_user_groups (user_group_id, user_id, date_start) select (select user_group_id from user_groups where context_id = ${cid} and role_id = ${role} order by 1 limit 1), user_id, now() - interval '1 day' from users where username = '${t}${suffix}'`);
            return {status: r.status(), cid, limits: limits(cid)};
        });
        await adm.close();
        const cid = sql(app, `select server_id from servers where path = '${path}'`).trim();
        if (cid) await walk('created', path, cid, trio, await seedTwo(path, `${t}au`, `${t}se`));
    },

    async section(app, {fact, snap, step}) {
        const t = tag(pre('w')); await app.api.createContext({tag: t, users: people(t, app)});
        const m = await as(app, t, `${t}mg`), {page} = m; const S = {ojs: ['Sections', 'Create Section'], omp: ['Series', 'Add Series'], ops: ['Sections', 'Create Section']}[app.name];
        await step(page, 'window', async () => {
            await page.goto(app.url(`/index.php/${t}/en/management/settings/context`)); await idle(page); await page.getByRole('tab', {name: S[0], exact: true}).click(); await idle(page); await page.getByRole('link', {name: S[1], exact: true}).click(); const f = page.locator('#sectionForm, #seriesForm'); await f.waitFor({timeout: T}); await idle(page); await sleep(1000); await snap(page, 'window');
            return {text: flat(await f.innerText(), 2500), wordCount: /word count/i.test(await f.innerText()), abstracts: /abstract/i.test(await f.innerText()), boxes: await f.locator('input[type="checkbox"]:visible').evaluateAll((x) => x.map((e) => (e.closest('li, label, div') || e).innerText.trim().slice(0, 120)))};
        });
        await m.close();
    },

    async meta(app, {fact, snap, step}) {
        const items = ['keywords', 'subjects', 'disciplines', 'agencies', 'coverage', 'rights', 'source', 'type', 'dataAvailability'];
        for (const [k, word] of [['all', 'enable'], ['none', 'off']]) {
            const t = tag(pre(`x${k[0]}`)); await app.api.createContext({tag: t, users: people(t, app), ...sections(app, [NOL]), metadata: Object.fromEntries([...items, 'citations'].map((i) => [i, word]))});
            const S = await app.api.createSubmission({tag: `${t}s`, context: t, submitter: `${t}au`, title: 'Tidal pools', abstract: '<p>Between two tides.</p>', ...inSection(app, 'NOL')});
            const m = await as(app, t, `${t}mg`), {page} = m;
            await step(page, k, async () => {
                const o = {}; await openPage(m, S.submissionId, 'Metadata', {form: k === 'all'}); await sleep(1500); await snap(page, k); o.text = flat(await m.wf.primaryColumn().innerText(), 1500); o.labels = (await readForm(page)).fields.map((x) => x.label);
                o.tips = {}; const fields = m.wf.primaryColumn().locator('.pkpFormField');
                for (let i = 0; i < await fields.count(); i++) { const h = fields.nth(i), b = h.locator('.tooltipButton:visible'), name = flat(await h.locator('.pkpFormFieldLabel').first().innerText(), 60); if (!(await b.count())) { o.tips[name] = 'no button'; continue; } await b.first().hover(); await sleep(700); o.tips[name] = (await page.locator('.v-popper__popper:visible').allInnerTexts()).map((x) => flat(x, 160)); if (i === 0) await snap(page, `${k}-tip`); await m.wf.heading().hover(); await sleep(500); }
                await page.goto(app.url(`/index.php/${t}/en/management/settings/workflow#submission/metadata`)); await idle(page); await sleep(800); if (!(await page.locator('#metadata:visible').count())) { await page.getByRole('tab', {name: 'Metadata', exact: true}).click(); await idle(page); } await snap(page, `${k}-settings`); o.settings = await page.locator('#metadata .pkpFormField legend, #metadata .pkpFormField .pkpFormFieldLabel').evaluateAll((x) => x.filter((e) => e.getClientRects().length).map((e) => e.innerText.trim()));
                return o;
            });
            await m.close();
        }
    },

    async bold(app, {fact, snap, step}) {
        const t = tag(pre('b')), ops = app.name === 'ops';
        await app.api.createContext({tag: t, users: people(t, app), ...sections(app, [NOL])});
        const S = await app.api.createSubmission({tag: `${t}s`, context: t, submitter: `${t}au`, title: 'Bold pools', abstract: '<p>Saved text.</p>', ...inSection(app, 'NOL')});
        const P = await app.api.createSubmission({tag: `${t}p`, context: t, submitter: `${t}au`, title: 'Read pools', published: true, ...inSection(app, 'NOL')});
        fact('seed', {t, id: S.submissionId, read: P.submissionId});
        const m = await as(app, t, `${t}mg`), {page} = m;
        const settings = async (area, tabs) => { await page.goto('about:blank'); await page.goto(app.url(`/index.php/${t}/en/management/settings/${area}`)); await idle(page); for (const x of tabs) { await (x[0] === '#' ? page.locator(x) : page.locator('[role="tab"]:visible').filter({hasText: new RegExp(`^\\s*${x}\\s*$`)}).last()).click(); await idle(page); await sleep(500); } };
        const boxes = {
            abstract: {open: () => openPage(m, S.submissionId), id: () => A(), save: () => pressSave(m)},
            license: {open: () => settings('distribution', ['License']), match: 'License Terms'},
            footer: {open: () => settings('website', ['#appearance-button', 'Setup']), match: 'Page Footer'},
            ...(ops ? {} : {guidance: {open: () => settings('workflow', ['Review', 'Reviewer Guidance']), match: 'Competing Interests'}}),
        };
        const LEGS = {
            nospace: ['I am', '*Bold', 'not'], space: ['Existing text. ', '*Bold', 'word'], italic: ['Existing text. ', '*Italic', 'word'], ctrlb: ['Existing text. ', '^b', 'word'],
            midspace: ['Two words', '*Bold', 'word'], emptyBold: ['*Bold', 'Hello'], emptyItalic: ['*Italic', 'Hello'], plain: ['Existing text. ', 'word'], paragraph: ['First line.', '\n', '*Bold', 'word'],
            inorder: ['I am ', '*Bold', 'not', '*Bold', ' ', '*Italic', 'aware', '*Italic', ' of any.'],
        };
        for (const [name, b] of Object.entries(boxes)) {
            let form = null;
            const idOf = async () => { if (b.id) return b.id(); const w = page.locator('.pkpFormField--richTextarea:visible').filter({hasText: b.match}).first(); await w.locator('iframe').waitFor({state: 'visible', timeout: T}); form = page.locator('form').filter({has: w}).first(); return (await w.locator('iframe').getAttribute('id')).replace(/_ifr$/, ''); };
            const go = async (id, leg, delay) => {
                const bar = page.locator('.tox-tinymce').filter({has: page.locator(`[id="${id}_ifr"]`)}); const steps = [];
                for (const x of leg) {
                    if (x[0] === '*') { await bar.getByRole('button', {name: x.slice(1), exact: true}).click(); await sleep(300); } else if (x === '^b') { await page.keyboard.press('Control+b'); await sleep(300); } else if (x === '\n') await page.keyboard.press('Enter'); else await page.keyboard.type(x, {delay});
                    await sleep(250); steps.push(`${JSON.stringify(x)} → ${(await readBox(page, id)).html}`);
                }
                await sleep(400); return {final: (await readBox(page, id)).html, steps};
            };
            const save = async () => { if (b.save) return (await b.save()).status; const r = page.waitForResponse((x) => /\/api\/v1\/contexts\/\d+/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null); await form.getByRole('button', {name: 'Save', exact: true}).click(); const a = await r; await idle(page); await sleep(900); return a && a.status(); };
            await step(page, `${name}.legs`, async () => {
                const o = {}; await b.open(); const id = await idOf(); await ready(page, id); o.id = id; o.toolbar = (await toolbar(page, id)).shown;
                for (const [k, leg] of Object.entries(LEGS)) { await typeBox(page, id, ''); o[k] = await go(id, leg, 60); }
                for (const [k, d] of [['fast', 0], ['slow', 400]]) { await typeBox(page, id, ''); o[k] = await go(id, LEGS.space, d); }
                await snap(page, `${name}-legs`); return o;
            });
            await step(page, `${name}.saved`, async () => {
                const o = {}; await b.open(); let id = await idOf(); await ready(page, id); await typeBox(page, id, ''); o.typed = (await go(id, LEGS.inorder, 60)).final; o.status = await save(); o.samePage = (await readBox(page, id)).html; await snap(page, `${name}-saved`);
                await b.open(); id = await idOf(); await ready(page, id); await sleep(800); o.reloaded = (await readBox(page, id)).html; return o;
            });
            await step(page, `${name}.savedText`, async () => {
                const o = {}; await b.open(); let id = await idOf(); await typeBox(page, id, 'Saved text.', {delay: 40}); o.status = await save();
                for (const [k, leg] of [['boldAtOnce', ['*Bold', 'word']], ['italicAtOnce', ['*Italic', 'word']], ['spaceBold', [' ', '*Bold', 'word']], ['typedBold', [' And more', '*Bold', 'word']], ['typedSpaceBold', [' And more ', '*Bold', 'word']], ['plain', [' word']]]) {
                    await b.open(); id = await idOf(); await ready(page, id); await sleep(800); const opened = (await readBox(page, id)).html; await boxBody(page, id).click(); await page.keyboard.press('ControlOrMeta+End'); await sleep(300); o[k] = {opened, ...(await go(id, leg, 60))};
                }
                await snap(page, `${name}-savedtext`); return o;
            });
        }
        await step(page, 'readerLicense', async () => {
            const o = {}; await boxes.license.open(); const w = page.locator('.pkpFormField--richTextarea:visible').filter({hasText: 'License Terms'}).first(); const id = (await w.locator('iframe').getAttribute('id')).replace(/_ifr$/, ''); await ready(page, id); await typeBox(page, id, 'Existing text. '); await page.locator('.tox-tinymce').filter({has: page.locator(`[id="${id}_ifr"]`)}).getByRole('button', {name: 'Bold', exact: true}).click(); await sleep(300); await page.keyboard.type('word', {delay: 60}); await sleep(500); o.typed = (await readBox(page, id)).html;
            const r = page.waitForResponse((x) => /\/api\/v1\/contexts\/\d+/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null); await page.locator('form').filter({has: w}).first().getByRole('button', {name: 'Save', exact: true}).click(); o.status = await r.then((x) => x && x.status()); await idle(page);
            await page.goto(app.url(`/index.php/${t}/en/${{ojs: 'article/view', omp: 'catalog/book', ops: 'preprint/view'}[app.name]}/${P.submissionId}`)); await idle(page); const s = await snap(page, 'reader-license'); o.reader = String(s.text.main).split('\n').filter((x) => /xisting|ord/.test(x)).map((x) => flat(x, 200)); return o;
        });
        await m.close();
    },
};

async function launchAdmin(app) { const {page, close} = await kit.launch(app); await kit.signIn(page, 'admin'); return {page, close}; }

locked(async (app) => { for (const p of PARTS) if (want.includes(p)) { const b = book(app, p); try { await run[p](app, b); } catch (e) { b.fact('PART.FAILED', flat(e.stack || e.message, 900)); } } });
