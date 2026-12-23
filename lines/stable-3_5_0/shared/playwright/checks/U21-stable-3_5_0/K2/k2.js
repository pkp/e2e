// U21 on stable-3_5_0, claim check K2 (2026-12-23): the wizard's steps, rail, headings, narrow window, reopening.
// Spec: lines/stable-3_5_0/docs/specs/U21-submission-wizard.md, Rules 6 to 8a, "Metadata asked of authors" to "File types",
// register A4 A10 A13 A24 A26 A31 OPS1 OPS11 and the retired A22 A30 OPS8 OPS9. Records; asserts nothing.
//
// Run per app, each PART in a call of its own, everything twice (PROBE_RUN=s1, then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U21-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=steps bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U21-stable-3_5_0/K2/k2.js        (omp, ops; s2)
// PART (comma list, default all):
//   steps     an Author's start on screen: every step's rail, headings, fields, tab title; Review's panels; "Continue", "Back",
//             the rail and the browser's Back; "#…" edits, reload, a new tab (Rules 7, 7a, 8; A24 A30 A31)
//   footer    "Last saved …" polled on a new, a reopened and a reloaded draft, untouched and typed into (A4; about 3 minutes)
//   reopen    "Save for Later" on and before the furthest step, a reload, a draft never saved, a submitted one (Rules 6, 6a; A24)
//   settings  the manager's Settings › Workflow on screen (Metadata, Components, Review) and the wizard at each setting (Rule 7)
//   cats      0, 10 and 11 categories, the setting off, every item required (Rule 7; Settings)
//   header    the line above the rail by section count, languages, work type and role (Rule 7)
//   narrow    the rail by window width, three loads each in one window and in fresh ones; the start page at 375 (Rule 8a; A10 A22)
//   galley    OPS: "Add File", "Order", "Cancel ordering", Review's "Files"; OJS and OMP: the file panel (Rule 7; OPS1 OPS8 OPS9 OPS11)
//   lang      the submission language changed mid-wizard, by contributor (A13); the workflow's own change after submitting
//   date      a draft's submission date on screens and in "Reports", before and after "Submit" (A26)
//   post      OPS: "Submit As" by role, a manager's submit and who reads which "Submission complete" (OPS1)
// STEPS=<step,…> runs those steps of one part (a step that needs no earlier one) and records facts-<part>-<first step>.
// Every part seeds its own scratch contexts (tag prefix u21v5k2); `lang` also writes one record into the install's ROR copy.
// lib.js beside this file holds the helpers. Outputs: .reports/U21-stable-3_5_0/ccK2/facts-<part>-<run>-<app>.json and
// <part>-<nn>-<step>-<run>-<app>.{json,png}. Run on demand, never in CI.
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, record, loc, note, idle, outFile} = require('../../../probe');
const {kit, T, sleep, flat, rel, waitForEditorReady, RELATION_NONE} = require('./lib.js');

const ALL = ['steps', 'reopen', 'settings', 'cats', 'header', 'narrow', 'galley', 'lang', 'date', 'post', 'footer'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const ITEMS = ['keywords', 'subjects', 'disciplines', 'agencies', 'coverage', 'rights', 'source', 'type', 'citations', 'dataAvailability'];
const every = (word) => Object.fromEntries(ITEMS.map((i) => [i, word]));

forEachApp(async (app) => {
    const K = kit(app);
    const {isOJS, isOMP, isOPS, ED} = K;
    const log = (...a) => console.log(`[k2 ${process.env.PROBE_RUN} ${app.name}]`, ...a);
    const AU = (t) => [K.user(t, 'au', ['author'], 'Ada', 'Author'), K.user(t, 'mg', ['manager'], 'Mona', 'Manager')];

    async function part(name, fn) {
        if (!PARTS.includes(name)) return;
        const F = {};
        const open = [];
        const sess = async (u, ctx) => { const S = await K.session(u, ctx, name); open.push(S); return S; };
        const step = async (k, f) => {
            if (process.env.STEPS && !process.env.STEPS.split(',').includes(k)) return null;
            const t0 = Date.now();
            try { F[k] = await f(); } catch (e) {
                F[k] = {ERROR: flat(e.stack || e.message, 700)};
                log(`${name}.${k} ERROR ${flat(e.message, 250)}`);
                const S = open[open.length - 1];
                if (S) await S.snap(`${k}-ERROR`).catch(() => {});
            }
            record(`facts-${name}${process.env.STEPS ? `-${process.env.STEPS.split(',')[0]}` : ''}`, F);
            log(`${name}.${k} ${Date.now() - t0} ms`);
            return F[k];
        };
        try { await fn({F, sess, step}); } catch (e) { F.ERROR = flat(e.stack || e.message, 700); log(`${name} ERROR ${flat(e.message, 250)}`); }
        F.dialogs = open.flatMap((S) => S.dialogs);
        F.crashes = open.flatMap((S) => S.errors);
        record(`facts-${name}${process.env.STEPS ? `-${process.env.STEPS.split(',')[0]}` : ''}`, F);
        for (const S of open) await S.close().catch(() => {});
    }

    // ================================================================== steps
    await part('steps', async ({F, sess, step}) => {
        const C = await K.newContext('st', {users: (t) => [...AU(t), K.user(t, 'se', ['sectionEditor'], 'Sid', 'Subeditor')]});
        const S = await sess(`${C.t}au`, C.ctx);
        const p = S.page;
        const title = `K2 steps ${C.t}`;
        await step('begin', async () => {
            const o = await K.start(S, title);
            o.opened = await K.loaded(p);
            await loc(p, 'wizard: the step rail entries', p.locator('.pkpSteps__step__label'));
            return o;
        });
        const id = F.begin.id;
        await step('unreachedPressed', async () => {
            await p.locator('span.pkpSteps__step__label').filter({hasText: 'Contributors'}).click({timeout: 5000});
            await sleep(800);
            return K.where(p);
        });
        await step('walk', async () => {
            const o = [];
            for (let i = 0; i < 8; i++) {
                await sleep(800); await idle(p).catch(() => {});
                const r = await K.readStep(p);
                o.push(r);
                r.snap = (await S.snap(`walk-${r.step.toLowerCase().replace(/\W+/g, '-')}`, r)).id;
                if (r.step === 'Review') { r.review = await K.readReview(p); break; }
                await K.next(p);
            }
            return o;
        });
        await step('savesByMove', async () => {
            const o = {};
            const move = async (k, from, text, go) => {
                await K.railTo(p, from);
                if (from === 'Details') await K.typeRich(p, K.TITLE(), text); else await K.typeRich(p, K.COMMENTS, text);
                const t0 = Date.now();
                await go();
                await sleep(1500); await idle(p).catch(() => {});
                o[k] = {writes: S.since(t0), now: await K.where(p), footer: await K.lastSaved(p)};
            };
            await move('continue', 'Details', `${title} by continue`, () => K.next(p));
            await move('rail', 'Details', `${title} by rail`, () => K.railTo(p, 'Contributors'));
            await move('back', ED, `Comment by back ${C.t}`, () => K.backTo(p, 'Contributors'));
            const t0 = Date.now();
            await K.railTo(p, 'Upload Files');
            await sleep(1500);
            o.unchanged = S.since(t0);
            await S.snap('saves-by-move', o);
            return o;
        });
        await step('browserBack', async () => {
            const o = {before: await K.where(p)};
            await p.goBack(); await sleep(1000);
            o.once = await K.where(p);
            await p.goBack(); await sleep(1000);
            o.twice = await K.where(p);
            await p.goForward(); await sleep(1000);
            o.forward = await K.where(p);
            await S.snap('browser-back', o);
            return o;
        });
        await step('hash', async () => {
            const D = await K.seed(C, 'h', `${C.t}au`);
            const o = {bare: await K.open(S, D.id)};
            const edit = async (h) => {
                const t0 = Date.now();
                await p.goto(S.wizard(D.id, h)); // the same page: only the "#…" part changes, nothing reloads
                await sleep(2500); await idle(p).catch(() => {});
                const r = {...(await K.where(p)), requests: S.since(t0).map((w) => `${w.op} ${w.url} ${w.sent || ''} → ${w.status}`)};
                r.snap = (await S.snap(`hash-edit-${h.slice(1)}`, r)).id;
                return r;
            };
            o.editToEditors = await edit('#editors');
            await K.open(S, D.id);
            o.editToReview = await edit('#review');
            await p.reload();
            o.reload = await K.loaded(p);
            for (const h of ['#contributors', '#review']) {
                const tab = await p.context().newPage();
                S.attach(tab);
                await tab.goto(S.wizard(D.id, h));
                o[`newTab${h}`] = await K.loaded(tab);
                await S.snap(`new-tab-${h.slice(1)}`, o[`newTab${h}`], tab);
                await tab.close();
            }
            return o;
        });
        await step('leaveUnsaved', async () => {
            await K.open(S, id);
            await K.typeRich(p, K.TITLE(), `${title} never sent`);
            const t0 = Date.now(), d0 = S.dialogs.length;
            await p.goto(S.url('/dashboard/mySubmissions'));
            await idle(p).catch(() => {});
            const o = {writes: S.since(t0), dialogs: S.dialogs.slice(d0), rowHasNewTitle: await p.getByRole('row').filter({hasText: `${title} never sent`}).count()};
            await S.snap('left-unsaved', o);
            await K.open(S, id);
            o.dialogOnReopen = await p.getByRole('dialog').count();
            await waitForEditorReady(p, K.TITLE());
            o.titleAfter = await K.richValue(p, K.TITLE());
            await S.snap('left-unsaved-reopened', o);
            return o;
        });
        await step('manager', async () => {
            const M = await sess(`${C.t}mg`, C.ctx);
            const o = await K.open(M, id);
            o.read = await K.readStep(M.page);
            await M.snap('manager-opens-draft', o);
            return o;
        });
        await step('sectionEditorUnassigned', async () => {
            const E = await sess(`${C.t}se`, C.ctx);
            await E.page.goto(E.wizard(id)); await idle(E.page).catch(() => {});
            const o = {text: flat(await E.page.locator('main, body').first().innerText(), 300)};
            await E.snap('section-editor-unassigned', o);
            return o;
        });
    });

    // ================================================================== reopen
    await part('reopen', async ({F, sess, step}) => {
        const C = await K.newContext('ro', {users: AU});
        const S = await sess(`${C.t}au`, C.ctx);
        const p = S.page;
        await step('same', async () => {
            const D = await K.seed(C, 'same', `${C.t}au`);
            const o = {open: await K.open(S, D.id)};
            const since = new Date(Date.now() - 1000);
            await K.goOn(p, 'Contributors');
            o.saved = await K.savedForLater(S, 'header', 'same');
            const m = await app.mail.find({to: `${C.t}au@mail.test`, since, timeoutMs: 20_000}).catch(() => null);
            const full = m && (await app.mail.fullMessage(m.ID).catch(() => null));
            o.mail = m && {subject: m.Subject, links: ((full && full.Text) || '').match(/https?:\/\/\S+/g)};
            o.mySubs = await K.fromMySubmissions(S, D.title, 'same');
            await p.goto('about:blank'); await p.goto(app.url(o.saved.link));
            o.byScreenLink = await K.loaded(p);
            const ml = ((o.mail && o.mail.links) || []).find((l) => /submission\?id=/.test(l));
            if (ml) { const u = new URL(ml); await p.goto('about:blank'); await p.goto(app.url(u.pathname + u.search + u.hash)); o.byMailLink = await K.loaded(p); }
            await p.reload();
            o.reloaded = await K.loaded(p);
            await S.snap('same-reloaded', o.reloaded);
            // The browser's Back after the reload, and "Save for Later" from where it leads.
            await p.goBack().catch(() => {}); await sleep(1200);
            o.browserBack = {...(await K.where(p).catch(() => ({url: rel(p.url())})))};
            await S.snap('same-browser-back', o.browserBack);
            if (o.browserBack.step === 'Contributors') { o.savedAfterBack = await K.savedForLater(S, 'header', 'same-back'); o.reopenedAfterBack = (await K.fromMySubmissions(S, D.title, 'same-back')).reopened; await p.reload(); await K.loaded(p); }
            else await K.open(S, D.id, '#contributors');
            o.beforeSecondSave = await K.where(p);
            o.savedOnDetails = await K.savedForLater(S, 'footer', 'same-details');
            o.reopenedAfterDetails = (await K.fromMySubmissions(S, D.title, 'same-details')).reopened;
            o.bookmark = await K.open(S, D.id, '#contributors');
            // Up again with "Continue", saved there: recorded again.
            await K.goOn(p, 'Contributors');
            o.savedAgain = await K.savedForLater(S, 'header', 'same-again');
            o.reopenedAgain = (await K.fromMySubmissions(S, D.title, 'same-again')).reopened;
            return o;
        });
        await step('earlier', async () => {
            const D = await K.seed(C, 'earl', `${C.t}au`);
            await K.open(S, D.id);
            await K.goOn(p, 'Review');
            await K.railTo(p, 'Details');
            const o = {before: await K.where(p), saved: await K.savedForLater(S, 'footer', 'earlier')};
            o.reopened = await K.fromMySubmissions(S, D.title, 'earlier');
            await K.railTo(p, 'Upload Files');
            o.saved2 = await K.savedForLater(S, 'header', 'earlier2');
            o.reopened2 = (await K.fromMySubmissions(S, D.title, 'earlier2')).reopened;
            return o;
        });
        await step('never', async () => {
            const D = await K.seed(C, 'nev', `${C.t}au`);
            await K.open(S, D.id);
            await K.goOn(p, 'Contributors');
            return {left: await K.where(p), reopened: await K.fromMySubmissions(S, D.title, 'never')};
        });
        await step('submitted', async () => {
            const D = await K.seed(C, 'sub', `${C.t}au`, {submitted: true});
            const o = {};
            for (const h of ['', '#details']) {
                await p.goto('about:blank'); await p.goto(S.wizard(D.id, h)); await idle(p).catch(() => {});
                o[h || 'bare'] = {h1: flat(await p.locator('h1').first().innerText(), 100), rail: await p.locator('.pkpSteps').count()};
                await S.snap(`submitted${h.replace('#', '-')}`, o[h || 'bare']);
            }
            return o;
        });
    });

    // ================================================================== settings
    await part('settings', async ({F, sess, step}) => {
        const C = await K.newContext('se', {users: AU, categories: [{path: 'cata', title: 'Alpha Category'}, {path: 'catb', title: 'Beta Category'}]});
        const M = await sess(`${C.t}mg`, C.ctx);
        const m = M.page;
        const settingsUrl = (h) => M.url(`/management/settings/workflow${h}`);
        const fieldsOf = (sel) => m.locator(sel).first().evaluate((f) => [...f.querySelectorAll('fieldset.pkpFormField')].map((x) => ({
            item: ((x.querySelector('legend') || {}).innerText || '').replace(/\s+/g, ' ').trim(),
            options: [...x.querySelectorAll('input')].map((i) => `${i.type}${i.checked ? '*' : ''} ${(i.closest('label') || {innerText: ''}).innerText.replace(/\s+/g, ' ').trim()}`)})));
        const FORM = '[id="metadata"] form';
        async function openMetadata() {
            await m.goto('about:blank'); await m.goto(settingsUrl('#submission/metadata')); await idle(m);
            await m.locator(FORM).first().waitFor({timeout: T});
        }
        async function saveForm(sel) {
            const t0 = Date.now();
            await m.locator(sel).first().getByRole('button', {name: 'Save', exact: true}).click();
            await m.locator(sel).first().locator('[role="status"]').filter({hasText: /^\s*Saved\s*$/}).first().waitFor({timeout: 15_000}).catch(() => {});
            await idle(m);
            return M.since(t0).map((w) => `${w.op} ${w.url} → ${w.status}`);
        }
        // word: a pattern of the radio to choose, or null to untick the item
        async function setItems(word, except = {}) {
            const sets = m.locator(`${FORM} fieldset.pkpFormField--metadata`);
            for (let i = 0; i < (await sets.count()); i++) {
                const x = sets.nth(i);
                const legend = flat(await x.locator('legend').innerText());
                if (/^Thema/.test(legend)) continue; // a press: an option of "Subjects", shown while that is ticked; it asks the author nothing
                const w = legend in except ? except[legend] : word;
                const box = x.getByRole('checkbox').first();
                if (!w) { if (await box.isChecked()) await box.uncheck(); continue; }
                if (!(await box.isChecked())) await box.check();
                await x.locator('label').filter({hasText: w}).filter({has: m.locator('input[type=radio]')}).locator('input').check();
            }
        }
        async function wizardRead(k) {
            const S = await sess(`${C.t}au`, C.ctx);
            const D = await K.seed(C, k, `${C.t}au`);
            const o = {open: await K.open(S, D.id), steps: []};
            for (let i = 0; i < 8; i++) {
                await sleep(600);
                const r = await K.readStep(S.page);
                r.snap = (await S.snap(`${k}-${r.step.toLowerCase().replace(/\W+/g, '-')}`, r)).id;
                if (r.step === 'Review') r.review = await K.readReview(S.page);
                o.steps.push(r);
                if (r.step === 'Review') break;
                await K.next(S.page);
            }
            await S.close();
            return o;
        }
        await step('metadataAsInstalled', async () => { await openMetadata(); const o = await fieldsOf(FORM); await M.snap('metadata-installed', o); return o; });
        await step('tabs', async () => ({tabs: (await m.getByRole('tab').allInnerTexts()).map((x) => flat(x, 60))}));
        await step('components', async () => {
            await m.goto('about:blank'); await m.goto(settingsUrl('#submission/components')); await idle(m); await sleep(1000);
            const name = isOMP ? 'Book Manuscript' : isOPS ? 'Preprint Text' : 'Article Text';
            const row = m.locator('#genresGridContainer tr.gridRow').filter({hasText: name}).first();
            await row.locator('a.show_extras').click();
            await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click();
            const d = m.getByRole('dialog').last();
            await d.locator('form').first().waitFor({timeout: T}); await idle(m); await sleep(800);
            const o = {text: flat(await d.innerText(), 1500), radios: await d.locator('input[type=radio]').evaluateAll((els) => els.map((e) => `${e.name}${e.checked ? '*' : ''} ${(e.closest('label') || e.parentElement).innerText.trim()}`))};
            await M.snap('component-window', o);
            return o;
        });
        await step('setAllAsked', async () => {
            await openMetadata();
            await setItems(/^\s*Ask /);
            await m.locator(`${FORM} label`).filter({hasText: 'Yes, add a categories field'}).locator('input').check();
            const o = {save: await saveForm(FORM)};
            await openMetadata();
            o.afterReload = await fieldsOf(FORM);
            await M.snap('metadata-all-asked', o);
            return o;
        });
        const SUGG = '[id="review"] form';
        const suggestions = async (on) => {
            await m.goto('about:blank'); await m.goto(settingsUrl('#review/reviewSetup')); await idle(m); await sleep(600);
            const o = {tabs: (await m.locator('[role="tab"]').allInnerTexts()).map((x) => flat(x, 60))};
            const box = m.getByRole('checkbox', {name: /Allow authors to suggest/i});
            o.offered = await box.count();
            if (o.offered) {
                o.field = flat(await m.locator('fieldset.pkpFormField').filter({has: box}).innerText(), 300);
                if (on) await box.check(); else await box.uncheck();
                o.save = await saveForm(SUGG);
            }
            await M.snap(`review-settings-${on ? 'on' : 'off'}`, o);
            return o;
        };
        await step('suggestionsOn', () => suggestions(true));
        await step('wizardAllAsked', () => wizardRead('all'));
        await step('suggestionsOff', () => suggestions(false));
        await step('setSubjectsNotAsked', async () => {
            await openMetadata();
            await setItems(/^\s*Ask /, {Subjects: /^\s*Do not request/});
            return {save: await saveForm(FORM)};
        });
        await step('wizardSubjectsNotAsked', () => wizardRead('nosubj'));
        await step('setNone', async () => {
            await openMetadata();
            await setItems(null);
            await m.locator(`${FORM} label`).filter({hasText: 'No, do not show'}).locator('input').check();
            const o = {save: await saveForm(FORM)};
            await openMetadata();
            o.afterReload = await fieldsOf(FORM);
            return o;
        });
        await step('wizardNone', () => wizardRead('none'));
    });

    // ================================================================== cats
    await part('cats', async ({F, sess, step}) => {
        const list = (n) => Array.from({length: n}, (_, i) => ({path: `cat${i + 1}`, title: `Topic ${String.fromCharCode(65 + i)} field`}));
        const variants = [
            ['c10', {categories: list(10), submitWithCategories: true, metadata: every('off')}],
            ['c11', {categories: list(11), submitWithCategories: true, metadata: every('off')}],
            ['c11no', {categories: list(11), submitWithCategories: false}],
            ['c0', {submitWithCategories: true}],
            ['req', {categories: list(2), submitWithCategories: true, metadata: every('require')}],
            ...(isOMP ? [['series', {series: [{path: 'alpha', title: 'Alpha series'}], categories: list(2), submitWithCategories: true, metadata: every('request')}]] : []), // a press with a series
        ];
        for (const [k, extra] of variants) await step(k, async () => {
            const C = await K.newContext(k, {users: AU, ...extra});
            const S = await sess(`${C.t}au`, C.ctx);
            const p = S.page;
            const D = await K.seed(C, 'd', `${C.t}au`);
            await K.open(S, D.id);
            const o = {details: await K.readStep(p)};
            await S.snap(`${k}-details`, o.details);
            await K.goOn(p, ED);
            await sleep(600);
            o.editors = await K.readStep(p);
            await S.snap(`${k}-editors`, o.editors);
            const field = p.locator('.pkpStep:not([hidden]) .pkpFormField').filter({hasText: /^\s*Categories/}).first();
            if (k === 'c10') await field.getByRole('checkbox', {name: 'Topic C field'}).check();
            if (k === 'c11') {
                const box = field.locator('input[type="text"], input.pkpAutosuggest__input').first();
                await box.click();
                await sleep(500);
                o.beforeTyping = await p.locator('.autosuggest__results-item:visible').allInnerTexts();
                await box.pressSequentially('topic k', {delay: 30}); await sleep(900);
                o.suggested = (await p.locator('.autosuggest__results-item:visible').allInnerTexts()).map((x) => flat(x, 60));
                await S.snap('c11-suggestions', {suggested: o.suggested});
                await p.locator('.autosuggest__results-item:visible').first().click();
                await sleep(500);
                o.picked = flat(await field.innerText(), 300);
            }
            await K.goOn(p, 'Review');
            o.review = await K.readReview(p);
            await S.snap(`${k}-review`, o.review);
            await S.close();
            return o;
        });
        await step('requiredFile', async () => { // "File types marked required": the first component not required, at both ends
            const name = isOMP ? 'Book Manuscript' : isOPS ? 'Preprint Text' : 'Article Text';
            const o = {};
            for (const required of [true, false]) {
                const C = await K.newContext(`f${required ? 'y' : 'n'}`, {users: AU, components: {[name]: {required}}});
                const S = await sess(`${C.t}au`, C.ctx);
                const D = await K.seed(C, 'd', `${C.t}au`);
                await K.open(S, D.id); await K.goOn(S.page, 'Review');
                const r = await K.readReview(S.page);
                await S.snap(`file-${required ? 'required' : 'not-required'}`, r);
                o[required ? 'required' : 'notRequired'] = {banner: r.banner, files: r.panels.find((x) => x.name === 'Files'), submit: r.submit};
                await S.close();
            }
            return o;
        });
    });

    // ================================================================== header
    await part('header', async ({F, sess, step}) => {
        const FR = {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']};
        const one = [{abbrev: 'ART', title: 'Articles', ...(isOPS ? {path: 'articles'} : {})}];
        const two = [...one, {abbrev: 'REV', title: 'Reviews', ...(isOPS ? {path: 'reviews'} : {})}];
        const variants = isOMP ? [['l1', {}], ['l2', {context: FR}]] : [
            ['s1l1', {sections: one}], ['s2l1', {sections: two}], ['s1l2', {sections: one, context: FR}], ['s2l2', {sections: two, context: FR}],
            ['s2closed', {sections: [one[0], {...two[1], isInactive: true}]}], ['s2restricted', {sections: [one[0], {...two[1], editorRestricted: true}]}]];
        for (const [k, extra] of variants) await step(k, async () => {
            const C = await K.newContext(k, {users: AU, ...extra});
            const o = {};
            const D = await K.seed(C, 'd', `${C.t}au`);
            for (const who of ['au', 'mg']) {
                const S = await sess(`${C.t}${who}`, C.ctx);
                await K.open(S, D.id);
                const r = await K.readStep(S.page);
                o[who] = {named: r.named, configuration: r.configuration};
                const change = S.page.locator('#submission-configuration').getByRole('button', {name: 'Change'});
                if (await change.count()) {
                    await change.click();
                    const d = S.page.locator('[data-cy="active-modal"]').last();
                    await d.getByText('Change Submission Settings').first().waitFor({timeout: T}); await sleep(600);
                    o[who].change = flat(await d.innerText(), 600);
                    await S.snap(`${k}-${who}-change`, o[who]);
                    if (isOMP && who === 'au') {
                        await d.getByRole('radio', {name: /Edited Volume/}).check();
                        await d.getByRole('button', {name: 'Save', exact: true}).click();
                        await sleep(2500); await K.loaded(S.page);
                        const r2 = await K.readStep(S.page);
                        o.editedVolume = {configuration: r2.configuration, headings: r2.headings};
                        await S.snap(`${k}-edited-volume`, o.editedVolume);
                    }
                } else await S.snap(`${k}-${who}`, o[who]);
                await S.close();
            }
            return o;
        });
        await step('namedAsFilled', async () => { // the number, contributors, title "as they are filled in"
            const C = await K.newContext('nm', {users: (t) => [...AU(t), K.user(t, 'ma', ['manager'], 'Max', 'Only')]});
            const S = await sess(`${C.t}ma`, C.ctx);
            const p = S.page;
            const o = {start: await K.start(S, `K2 named ${C.t}`, {})};
            await K.loaded(p);
            o.opened = (await K.readStep(p)).named;
            await K.typeRich(p, K.TITLE(), `K2 renamed ${C.t}`);
            o.typedNotSaved = (await K.readStep(p)).named;
            await K.goOn(p, 'Contributors'); await sleep(1500);
            const r = await K.readStep(p);
            o.saved = r.named;
            o.contributorsStep = {headings: r.headings, buttons: r.buttons};
            for (const [k, given, family] of [['withContributor', 'Cora', 'Added'], ['withTwo', 'Dino', 'Second']]) { // contributors added on screen: does the line above the rail follow?
                await p.getByRole('button', {name: 'Add Contributor', exact: true}).click();
                const f = p.locator('[data-cy="active-modal"]').last();
                await f.getByRole('textbox', {name: /^Given Name/}).first().fill(given);
                await f.getByRole('textbox', {name: /^Family Name/}).first().fill(family);
                await f.getByRole('textbox', {name: /^Email/}).fill(`${C.t}${given.toLowerCase()}@mail.test`);
                await f.getByRole('combobox', {name: /^Country/}).selectOption({label: 'Iceland'});
                const role = f.getByRole('checkbox', {name: 'Author', exact: true}).or(f.getByRole('radio', {name: 'Author', exact: true}));
                if (await role.count()) await role.first().check();
                await f.getByRole('button', {name: 'Save', exact: true}).click();
                await p.locator('.listPanel--contributor').getByText(`${given} ${family}`).first().waitFor({timeout: 45_000});
                await idle(p).catch(() => {}); await sleep(800);
                o[k] = (await K.readStep(p)).named;
            }
            await S.snap('named-saved', o);
            return o;
        });
    });

    // ================================================================== narrow
    await part('narrow', async ({F, sess, step}) => {
        const C = await K.newContext('na', {users: AU});
        const S = await sess(`${C.t}au`, C.ctx);
        const p = S.page;
        const D = await K.seed(C, 'd', `${C.t}au`);
        const look = (q) => q.evaluate(() => {
            const s = document.querySelector('.pkpSteps'), c = document.querySelector('.pkpSteps__controls');
            const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
            const b = c && c.querySelector('button');
            return {window: innerWidth, collapsed: s.classList.contains('pkpSteps--collapsed'), reads: c ? c.innerText.replace(/\s+/g, ' ').trim() : null, button: b ? b.innerText.trim() : null,
                entriesShown: [...document.querySelectorAll('.pkpSteps__step__label')].filter(vis).map((e) => e.textContent.replace(/\s+/g, ' ').trim()),
                railRight: Math.max(...[...document.querySelectorAll('.pkpSteps__step__label')].map((e) => Math.round(e.getBoundingClientRect().right))),
                wrapper: document.querySelector('.pkpSteps__buttonWrapper').offsetWidth, need: [...document.querySelectorAll('.pkpSteps__buttons li>span')].reduce((n, e) => n + e.offsetWidth, 0),
                pageWidth: document.documentElement.scrollWidth, sideways: document.documentElement.scrollWidth > innerWidth};
        });
        const short = (l) => `${l.window}: ${l.collapsed ? 'collapsed' : 'FULL'} "${l.reads}" page ${l.pageWidth} wrapper ${l.wrapper} need ${l.need} railRight ${l.railRight}`;
        const WIDTHS = [375, 480, 600, 768, 900, 1024, 1050, 1100];
        await step('loads', async () => {
            const o = {};
            for (const w of WIDTHS) {
                await p.setViewportSize({width: w, height: 800});
                o[w] = [];
                for (let i = 0; i < 3; i++) {
                    if (i < 2) await K.open(S, D.id); else { await p.reload(); await K.loaded(p); }
                    await sleep(600);
                    const l = await look(p);
                    o[w].push(l);
                    if (!i) await S.snap(`load-${w}`, l);
                }
                log(o[w].map(short).join(' ; '));
            }
            return o;
        });
        await step('freshWindows', async () => {
            const o = {};
            for (const w of [375, 768, 1024, 1050]) {
                o[w] = [];
                for (let i = 0; i < 3; i++) {
                    const N = await K.session(`${C.t}au`, C.ctx, 'narrow');
                    try {
                        await N.page.setViewportSize({width: w, height: 800});
                        await K.open(N, D.id); await sleep(600);
                        o[w].push(short(await look(N.page)));
                    } finally { await N.close(); }
                }
                log('fresh', o[w].join(' ; '));
            }
            return o;
        });
        await step('narrowedOpen', async () => {
            const o = {};
            for (const w of [375, 1024]) {
                await p.setViewportSize({width: 1440, height: 800});
                await K.open(S, D.id); await sleep(500);
                o[`${w}-before`] = short(await look(p));
                await p.setViewportSize({width: w, height: 800}); await sleep(1200);
                o[`${w}-narrowed`] = short(await look(p));
                await S.snap(`narrowed-${w}`, o);
                await p.reload(); await K.loaded(p); await sleep(600);
                o[`${w}-reloaded`] = short(await look(p));
                await p.setViewportSize({width: 1440, height: 800}); await sleep(1200);
                o[`${w}-widened`] = short(await look(p));
            }
            return o;
        });
        // open the draft until the rail is (or is not) collapsed on load: which one it is varies by load
        const openUntil = async (collapsed, max = 15) => { for (let i = 1; i <= max; i++) { await K.open(S, D.id); await sleep(600); if ((await look(p)).collapsed === collapsed) return i; } return null; };
        await step('showAllSteps', async () => {
            const o = {};
            const b = p.locator('.pkpSteps__controls button');
            for (const w of [375, 480, 600, 768, 1024]) {
                await p.setViewportSize({width: w, height: 800});
                const e = o[w] = {loads: await openUntil(true)};
                if (!e.loads) continue;
                if ((await K.curStep(p)) === 'Details') { await K.next(p); await sleep(500); }
                e.before = await look(p);
                e.press = await b.click({timeout: 6000}).then(() => 'pressed').catch((x) => (x.message.match(/<[^\n]*intercepts pointer events/) || [x.message])[0].slice(0, 200));
                await sleep(500);
                e.opened = await look(p);
                await S.snap(`show-all-steps-${w}`, e);
                if (e.press !== 'pressed') continue;
                e.entry = await p.locator('button.pkpSteps__step__label').filter({hasText: 'Details'}).click({timeout: 6000}).then(() => 'pressed').catch((x) => (x.message.match(/<[^\n]*intercepts pointer events/) || [x.message])[0].slice(0, 200));
                await sleep(700);
                e.afterPress = {...(await look(p)), step: await K.curStep(p)};
            }
            return o;
        });
        await step('fullRailWorks', async () => { // the full row kept at 1024: does it stay on a move, and do its entries work?
            await p.setViewportSize({width: 1024, height: 800});
            const o = {loadsToFull: await openUntil(false)};
            if (!o.loadsToFull) return o;
            o.walk = [short(await look(p))];
            for (let i = 0; i < 4; i++) { await K.next(p); await sleep(700); o.walk.push(`${await K.curStep(p)} ${short(await look(p))}`); }
            await S.snap('full-rail-1024', o);
            if (!(await look(p)).collapsed) {
                await K.railTo(p, 'Upload Files'); o.toFiles = await K.curStep(p); await sleep(700);
                o.afterPress = short(await look(p));
                await K.railTo(p, 'Review'); o.toReview = await K.curStep(p);
            }
            return o;
        });
        await step('reopenedLater', async () => { // a draft saved on "Review", opened at its own address: which step it opens on changes the row's first measuring
            const R = await K.seed(C, 'r', `${C.t}au`);
            await p.setViewportSize({width: 1440, height: 800});
            await K.open(S, R.id); await K.goOn(p, 'Review'); await sleep(800);
            await K.savedForLater(S, 'footer', 'reopened-later');
            const o = {};
            for (const w of [375, 768, 1024, 1050]) {
                await p.setViewportSize({width: w, height: 800});
                o[w] = [];
                for (let i = 0; i < 5; i++) { await K.open(S, R.id); await sleep(600); o[w].push(`${await K.curStep(p)} ${short(await look(p))}`); }
            }
            return o;
        });
        await step('phoneButton', async () => { // "Show all steps" at 375: what lies over it on each step, and does a click on what shows, or the keyboard, open the list?
            await p.setViewportSize({width: 375, height: 800});
            const o = {loads: await openUntil(true)};
            if (!o.loads) return o;
            const b = p.locator('.pkpSteps__controls button');
            const free = () => b.evaluate((el) => {
                el.scrollIntoView({block: 'center', inline: 'center'});
                const r = el.getBoundingClientRect(), pts = [];
                for (let x = Math.ceil(r.left) + 1; x < r.right; x += 2) if (el.contains(document.elementFromPoint(x, r.top + r.height / 2))) pts.push(x);
                return {left: Math.round(r.left), width: Math.round(r.width), freePx: pts.length * 2, at: pts.length ? [pts[Math.floor(pts.length / 2)], r.top + r.height / 2] : null, open: document.querySelectorAll('.pkpSteps--stepsVisible, .pkpSteps__buttons--visible').length, entries: [...document.querySelectorAll('.pkpSteps__step')].filter((e) => { const q = e.getBoundingClientRect(); const t = document.elementFromPoint(q.left + 20, q.top + q.height / 2); return t && e.contains(t); }).length};
            });
            o.onDetails = await free();
            if (o.onDetails.at) { await p.mouse.click(...o.onDetails.at); await sleep(600); o.detailsClicked = await free(); await S.snap('phone-button-details', o); await b.press('Enter'); await sleep(400); }
            await K.goOn(p, 'Upload Files'); await sleep(700);
            o.onFiles = await free();
            await b.focus(); await p.keyboard.press('Enter'); await sleep(600);
            o.filesByKeyboard = await free();
            await S.snap('phone-button-files', o);
            return o;
        });
        await step('startPage375', async () => {
            await p.setViewportSize({width: 375, height: 800});
            await p.goto(S.url('/submission')); await idle(p); await sleep(800);
            const o = await p.evaluate(() => {
                const f = document.querySelector('iframe.tox-edit-area__iframe').getBoundingClientRect(), n = document.querySelector('nav, #app-nav');
                return {title: {left: Math.round(f.left), width: Math.round(f.width), height: Math.round(f.height)}, menuWidth: n ? n.offsetWidth : null, pageWidth: document.documentElement.scrollWidth, window: innerWidth};
            });
            await S.snap('start-375', o);
            await p.evaluate(() => scrollTo(1000, 0)); await sleep(300);
            o.scrolledTo = await p.evaluate(() => Math.round(scrollX));
            await K.typeRich(p, 'startSubmission-title-control', `K2 phone ${C.t}`);
            o.typed = await K.richValue(p, 'startSubmission-title-control');
            for (const box of [p.getByRole('checkbox', {name: /meets all of these requirements/}), p.getByRole('checkbox', {name: /agree to have my data collected/})]) if (await box.count()) await box.check();
            const wt = p.locator('input[type=radio][name="workType"]');
            if (await wt.count()) await wt.first().check();
            await S.snap('start-375-filled', o);
            await p.getByRole('button', {name: 'Begin Submission'}).click();
            o.wizard = await p.waitForURL(/[?&]id=\d+/, {timeout: 45_000}).then(() => true).catch(() => false);
            if (o.wizard) { await K.loaded(p); o.rail = short(await look(p)); }
            await S.snap('start-375-begun', o);
            return o;
        });
    });

    // ================================================================== galley
    await part('galley', async ({F, sess, step}) => {
        const C = await K.newContext('ga', {users: AU});
        const S = await sess(`${C.t}au`, C.ctx);
        const p = S.page;
        const reviewFiles = async () => (await K.readReview(p)).panels.find((x) => x.name === 'Files');
        if (!isOPS) {
            await step('files', async () => {
                const D = await K.seed(C, 'd', `${C.t}au`);
                await K.open(S, D.id); await K.goOn(p, 'Upload Files');
                const o = {empty: await K.readStep(p)};
                o.upload = await K.uploadFile(p);
                o.after = await K.readStep(p);
                o.panel = flat(await p.locator('.submissionFilesListPanel').innerText(), 500);
                await S.snap('files-panel', o);
                o.orderControl = await p.locator('.submissionFilesListPanel').getByText('Order', {exact: true}).count();
                await K.goOn(p, 'Review');
                o.review = await reviewFiles();
                await S.snap('files-review', o.review);
                return o;
            });
            return;
        }
        const g = K.grid(p);
        const link = (n) => g.getByRole('link', {name: n, exact: true});
        async function drag(from, to) {
            const row = (l) => g.locator('tr.gridRow').filter({hasText: l}).first();
            const a = await row(from).boundingBox(), b = await row(to).boundingBox();
            await p.mouse.move(a.x + 40, a.y + a.height / 2); await p.mouse.down();
            await p.mouse.move(a.x + 40, a.y + a.height / 2 - 5, {steps: 5});
            await p.mouse.move(b.x + 40, b.y + 3, {steps: 20}); await p.mouse.move(b.x + 40, b.y + 2, {steps: 2});
            await p.mouse.up(); await sleep(500);
            return K.galleyRows(p);
        }
        const orderOn = async () => { await idle(p); await link('Order').click(); await link('Done').waitFor({timeout: T}); await sleep(400); };
        async function ordering(k, first, second) {
            const o = {before: await K.galleyRows(p)};
            await orderOn();
            o.mode = {done: await link('Done').isVisible(), cancel: await link('Cancel ordering').isVisible(), handles: await g.locator('.pkp_linkaction_moveItem:visible').count(), rows: await g.locator('tr.gridRow').count()};
            await S.snap(`${k}-order-mode`, o.mode);
            o.draggedThenCancelled = {dragged: await drag(second, first)};
            let t0 = Date.now();
            await link('Cancel ordering').click(); await sleep(1500); await idle(p);
            Object.assign(o.draggedThenCancelled, {after: await K.galleyRows(p), writes: S.since(t0).map((w) => `${w.url} → ${w.status}`)});
            await S.snap(`${k}-cancelled`, o.draggedThenCancelled);
            await orderOn();
            o.dragged = await drag(second, first);
            t0 = Date.now();
            await link('Done').click(); await sleep(1500); await idle(p);
            o.done = {rows: await K.galleyRows(p), writes: S.since(t0).map((w) => `${w.url} → ${w.status}`)};
            await S.snap(`${k}-done`, o.done);
            await K.goOn(p, 'Review');
            o.reviewBeforeReload = await reviewFiles();
            await S.snap(`${k}-review-before-reload`, o.reviewBeforeReload);
            await p.reload(); await K.loaded(p);
            await K.goOn(p, 'Upload Files'); await g.waitFor({timeout: T}); await idle(p);
            o.filesAfterReload = await K.galleyRows(p);
            await K.goOn(p, 'Review');
            o.reviewAfterReload = await reviewFiles();
            await S.snap(`${k}-review-after-reload`, o.reviewAfterReload);
            return o;
        }
        await step('seededOne', async () => { // a draft that already has a galley, reloaded (v9, OPS8, OPS9)
            const D = await K.seed(C, 'one', `${C.t}au`, {galleys: [{label: 'PDF', file: 'preprint.pdf'}]});
            const o = {};
            await K.open(S, D.id); await p.reload(); await K.loaded(p);
            await K.goOn(p, 'Upload Files'); await g.waitFor({timeout: T}); await idle(p);
            o.opened = {rows: await K.galleyRows(p), order: await link('Order').count(), read: await K.readStep(p)};
            await loc(p, 'OPS Upload Files: the galley list', g);
            await S.snap('one-opened', o.opened);
            await K.goOn(p, 'Review');
            o.reviewOne = await reviewFiles();
            await S.snap('one-review', o.reviewOne);
            await K.railTo(p, 'Upload Files');
            o.add = await K.addGalley(S, 'Poster', 'one-add');
            await K.goOn(p, 'Review');
            o.reviewTwo = await reviewFiles();
            await S.snap('one-review-two', o.reviewTwo);
            await K.railTo(p, 'Upload Files');
            o.order = await ordering('one', 'PDF', 'Poster');
            return o;
        });
        await step('noComponent', async () => { // the file given before the Preprint Component is chosen
            const G = await K.seed(C, 'nc', `${C.t}au`);
            await K.open(S, G.id); await K.goOn(p, 'Upload Files'); await g.waitFor({timeout: T}); await idle(p);
            await g.getByRole('link', {name: 'Add File', exact: true}).click();
            await K.labelWin(p).locator('input[name="label"]').fill('PDF', {timeout: T});
            await K.labelWin(p).getByRole('button', {name: 'Save', exact: true}).last().click();
            const w = K.uploadWin(p);
            await w.locator('select[name="genreId"]').first().waitFor({timeout: T}); await idle(p); await sleep(1200);
            const answers = [];
            p.on('response', async (r) => { if (/upload-file/.test(r.url())) answers.push(`${r.status()} ${flat(await r.text().catch(() => ''), 300)}`); });
            await w.locator('input[type="file"]').first().setInputFiles(K.FIX); await sleep(4000); await idle(p);
            const o = {answers: [...answers], window: flat(await w.innerText(), 900), continueDisabled: await w.getByRole('button', {name: 'Continue', exact: true}).first().isDisabled().catch(() => null)};
            await S.snap('no-component', o);
            return o;
        });
        await step('newDraft', async () => { // started on screen, two galleys added without a reload (OPS11)
            const o = {start: await K.start(S, `K2 galleys ${C.t}`)};
            await K.loaded(p);
            await K.goOn(p, 'Upload Files'); await g.waitFor({timeout: T}); await idle(p);
            o.empty = {text: flat(await g.innerText(), 300), order: await link('Order').count()};
            await S.snap('new-empty', o.empty);
            await K.goOn(p, 'Review');
            o.reviewEmpty = await reviewFiles();
            await K.railTo(p, 'Upload Files');
            o.add1 = await K.addGalley(S, 'PDF', 'new-add');
            o.add2 = await K.addGalley(S, 'Poster');
            await K.goOn(p, 'Review');
            o.reviewTwo = await reviewFiles();
            await K.railTo(p, 'Upload Files');
            o.order = await ordering('new', 'PDF', 'Poster');
            return o;
        });
    });

    // ================================================================== lang
    await part('lang', async ({F, sess, step}) => {
        const FR = {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']};
        const ROR = {id: 'https://ror.org/0213rcc28', names: [{lang: 'en', types: ['ror_display', 'label'], value: 'Simon Fraser University'}], status: 'active'};
        await app.api.setSite({rors: [ROR]});
        const both = (g, f) => [{en: g, fr_CA: g}, {en: f, fr_CA: f}];
        const C = await K.newContext('la', {context: FR, metadata: {keywords: 'require'}, users: (t) => [
            K.user(t, 'mg', ['manager'], 'Mona', 'Manager'),
            K.user(t, 'a', ['author'], 'Adele', 'Enonly', {affiliation: `Typed University ${t}`}),
            K.user(t, 'b', ['author'], ...both('Bea', 'Both'), {affiliation: `Typed University ${t}`}),
            K.user(t, 'c', ['author'], ...both('Cleo', 'Registry'), {affiliation: `Typed University ${t}`})]});
        const readEdit = async (d) => ({affiliations: flat(await d.locator('#contributor-affiliations').innerText(), 500), given: await d.locator('input[name^="givenName"]').evaluateAll((els) => els.map((e) => `${e.name}=${e.value}${e.getClientRects().length ? '' : ' (not shown)'}`)), foot: flat(await d.locator('.pkpFormPage__footer, .pkpForm__footer').first().innerText().catch(() => null), 300)});
        const openEdit = async (p) => {
            await p.locator('.pkpStep:not([hidden]) .listPanel__item').first().getByRole('button', {name: 'Edit', exact: true}).click();
            const d = p.getByRole('dialog', {name: 'Edit', exact: true});
            await d.locator('#contributor-affiliations').waitFor({timeout: T}); await idle(p); await sleep(700);
            return d;
        };
        const shut = async (p, d) => { await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await d.waitFor({state: 'hidden', timeout: 15_000}).catch(() => {}); await sleep(800); };
        const saveEdit = async (S, d) => {
            const country = d.locator('select[name="country"]');
            if (!(await country.inputValue())) await country.selectOption({label: 'Canada'});
            const t0 = Date.now();
            await d.getByRole('button', {name: 'Save', exact: true}).click();
            await sleep(2500); await idle(S.page).catch(() => {});
            const stillOpen = await d.isVisible().catch(() => false);
            return {writes: S.since(t0).map((w) => `${w.op} ${w.url} → ${w.status}`), stillOpen, read: stillOpen ? await readEdit(d) : null};
        };
        const problems = async (p) => { const r = await K.readReview(p); return {banner: r.banner, panels: r.panels.filter((x) => x.problems.length || /This field is required|missing/.test(x.text)).map((x) => ({name: x.name, problems: x.problems, text: flat(x.text, 400)})), submit: r.submit}; };
        const changeToFrench = async (S) => {
            const p = S.page;
            await p.locator('#submission-configuration').getByRole('button', {name: 'Change'}).click();
            const d = p.locator('[data-cy="active-modal"]').last();
            await d.getByText('Change Submission Settings').first().waitFor({timeout: T}); await sleep(500);
            const o = {window: flat(await d.innerText(), 400)};
            await d.getByRole('radio', {name: /French|Fran/}).check();
            const t0 = Date.now();
            await d.getByRole('button', {name: 'Save', exact: true}).click();
            await sleep(3000); await K.loaded(p);
            Object.assign(o, {writes: S.since(t0).map((w) => `${w.op} ${w.url} ${w.sent} → ${w.status}`), after: await K.where(p), configuration: (await K.readStep(p)).configuration});
            return o;
        };
        for (const who of ['a', 'b', 'c']) await step(who, async () => {
            const S = await sess(`${C.t}${who}`, C.ctx);
            const p = S.page;
            await p.route('https://api.ror.org/**', (r) => r.fulfill({status: 200, contentType: 'application/json', headers: {'Access-Control-Allow-Origin': '*'}, body: JSON.stringify({items: [{...ROR, locations: [{geonames_details: {country_name: 'Canada'}}]}]})}));
            const o = {start: await K.start(S, `K2 language ${who} ${C.t}`)};
            await K.loaded(p);
            await K.goOn(p, 'Contributors');
            let d = await openEdit(p);
            o.editBefore = await readEdit(d);
            await S.snap(`${who}-edit-before`, o.editBefore);
            if (who === 'c') { // the typed copy replaced by a registry pick
                await d.locator('#contributor-affiliations tbody tr').first().getByRole('button').last().click();
                await p.getByRole('menuitem', {name: /Delete|Remove/}).click(); await sleep(600);
                const confirm = p.getByRole('dialog').last().getByRole('button', {name: /^(Yes|OK|Delete|Delete Affiliation)$/});
                if (await confirm.count()) { await confirm.first().click(); await sleep(600); }
                const box = d.locator('#contributor-affiliations input.pkpAutosuggest__input');
                await box.click(); await box.pressSequentially('Simon Fraser', {delay: 20}); await sleep(1500); await idle(p).catch(() => {});
                await d.locator('li.autosuggest__results-item').filter({hasText: 'Simon Fraser University'}).filter({has: p.locator('a, svg')}).first().click(); await sleep(500);
                await d.locator('#contributor-affiliations').getByRole('button', {name: 'Add', exact: true}).click(); await sleep(1200);
                o.pick = await readEdit(d);
                o.pickSave = await saveEdit(S, d);
                await S.snap('c-registry-picked', o);
                if (o.pickSave.stillOpen) await shut(p, d);
            } else await shut(p, d);
            await K.railTo(p, 'Details');
            o.change = await changeToFrench(S);
            await S.snap(`${who}-changed`, o.change);
            o.detailsAfter = (await K.readStep(p)).flow;
            await K.goOn(p, 'Contributors');
            d = await openEdit(p);
            o.editAfter = await readEdit(d);
            await S.snap(`${who}-edit-after`, o.editAfter);
            await shut(p, d);
            await K.goOn(p, 'Review');
            o.review = await problems(p);
            await S.snap(`${who}-review`, o.review);
            if (who === 'a') {
                await K.railTo(p, 'Contributors');
                d = await openEdit(p);
                await d.locator('input[name="givenName-fr_CA"]').fill('Adèle');
                o.givenAlone = await saveEdit(S, d);
                await S.snap('a-given-alone-refused', o.givenAlone);
                await shut(p, d);
                await K.goOn(p, 'Review');
                o.reviewAfterRefusal = await problems(p);
                await S.snap('a-review-after-refusal', o.reviewAfterRefusal);
                await K.railTo(p, 'Contributors');
                d = await openEdit(p);
                o.reopenedAfterRefusal = await readEdit(d);
                await d.locator('input[name="givenName-fr_CA"]').fill('Adèle');
                await d.locator('#contributor-affiliations').getByText(/languages? completed/).first().click(); await sleep(500);
                const names = d.locator('#contributor-affiliations input[name="name"]');
                o.nameBoxes = (await d.locator('#contributor-affiliations .pkpFormField--text').allInnerTexts()).map((x) => flat(x, 100));
                await d.locator('#contributor-affiliations .pkpFormField--text').filter({hasText: /French/}).locator('input').first().fill('Université Typed');
                await sleep(400);
                await S.snap('a-both-typed', {boxes: await names.evaluateAll((els) => els.map((e) => e.value))});
                o.bothTyped = await saveEdit(S, d);
                if (o.bothTyped.stillOpen) await shut(p, d);
                await K.goOn(p, 'Review');
                o.reviewAfterBoth = await problems(p);
                await S.snap('a-review-after-both', o.reviewAfterBoth);
            }
            return o;
        });
        await step('workflowChange', async () => { // after submission, the workflow's own language change copies
            const D = await K.seed(C, 'wf', `${C.t}b`, {submitted: true});
            const M = await sess(`${C.t}mg`, C.ctx);
            const m = M.page;
            const bodies = [];
            m.on('response', async (r) => { if (/\/submissions\/\d+\/publications\/\d+(\?|$)/.test(r.url()) && r.request().method() === 'GET') { const j = await r.json().catch(() => null); if (j) bodies.push({locale: j.locale, title: j.title, authors: (j.authors || []).map((a) => ({givenName: a.givenName, affiliations: (a.affiliations || []).map((x) => x.name)}))}); } });
            await m.goto(M.url(`/dashboard/editorial?workflowSubmissionId=${D.id}`)); await idle(m); await sleep(1500);
            const wf = m.getByRole('dialog').first();
            await wf.getByRole('link', {name: 'Title & Abstract', exact: true}).first().click({timeout: 10_000}).catch(async () => {
                await wf.getByRole('link', {name: isOPS ? 'Preprint' : 'Publication', exact: true}).first().click(); await sleep(800);
                await wf.getByRole('link', {name: 'Title & Abstract', exact: true}).first().click();
            });
            await idle(m); await sleep(1200);
            await M.snap('workflow-title');
            const o = {line: flat(await m.getByText('Current Submission Language:').first().locator('xpath=..').innerText().catch(() => null), 200), before: bodies[bodies.length - 1]};
            await m.getByRole('button', {name: 'Change', exact: true}).last().click(); await sleep(1500); await idle(m);
            const d = m.getByRole('dialog').last();
            o.window = flat(await d.innerText(), 900);
            await d.getByRole('radio', {name: /French|Fran/}).check(); await sleep(1200);
            await M.snap('workflow-change-window', o);
            const ids = await d.locator('iframe.tox-edit-area__iframe').evaluateAll((els) => els.map((e) => e.id.replace(/_ifr$/, '')));
            o.boxes = ids;
            const titleBox = ids.find((x) => /-title-control/.test(x));
            if (titleBox) for (let i = 0; i < 3; i++) { // the first typing can land before the editor listens
                await sleep(1500); await K.typeRich(m, titleBox, 'Titre français'); await m.keyboard.press('Tab'); await sleep(500);
                o.titleTyped = {tries: i + 1, value: await K.richValue(m, titleBox)};
                if (o.titleTyped.value === 'Titre français') break;
            }
            const abs = ids.find((x) => /abstract/i.test(x));
            if (abs) await K.typeRich(m, abs, 'Résumé.');
            const t0 = Date.now();
            await d.getByRole('button', {name: /^(Confirm|Save|Change Submission Language|Change)$/}).last().click();
            await sleep(3000); await idle(m);
            o.writes = M.since(t0).map((w) => `${w.op} ${w.url} → ${w.status}`);
            await M.snap('workflow-changed', o);
            await m.reload(); await idle(m); await sleep(1500);
            o.after = bodies[bodies.length - 1];
            return o;
        });
    });

    // ================================================================== date
    await part('date', async ({F, sess, step}) => {
        const C = await K.newContext('da', {users: AU});
        const title = `K2 date ${C.t}`;
        const S = await sess(`${C.t}au`, C.ctx);
        const p = S.page;
        const api = [];
        const watch = (q) => q.on('response', async (r) => {
            if (!/\/_?submissions(\/\d+)?(\?|$)/.test(r.url()) || r.request().method() !== 'GET') return;
            const j = await r.json().catch(() => null);
            for (const x of (j && j.items) || (j && j.id ? [j] : [])) if (F.begin && x.id === F.begin.id) api.push({url: rel(r.url()).split('?')[0].replace(/^.*\/api\/v1\//, ''), dateSubmitted: x.dateSubmitted, submissionProgress: x.submissionProgress});
        });
        watch(p);
        await step('begin', () => K.start(S, title));
        const id = F.begin.id;
        const authorReads = async (k) => {
            const n = api.length;
            await p.goto(S.url('/dashboard/mySubmissions')); await idle(p); await sleep(800);
            const o = {row: flat(await p.getByRole('row').filter({hasText: title}).first().innerText().catch(() => null), 250), columns: await p.locator('thead th').allInnerTexts()};
            await S.snap(`${k}-mysubs`, o);
            await p.goto(S.url(`/dashboard/mySubmissions?workflowSubmissionId=${id}`)); await idle(p); await sleep(1200);
            const {s} = await S.snap(`${k}-author-workflow`);
            return {...o, workflow: flat(s.text && s.text.dialog, 700), api: api.slice(n)};
        };
        const wizardReads = async () => { await K.open(S, id); const r = await K.readStep(p); await S.snap('draft-wizard', r); return {named: r.named, headings: r.headings, mentionsDate: /\b20\d\d-\d\d-\d\d\b/.test(flat(await p.locator('main').first().innerText(), 5000))}; };
        const managerReads = async (k) => {
            const M = await sess(`${C.t}mg`, C.ctx);
            const m = M.page;
            watch(m);
            const n = api.length;
            const o = {};
            for (const v of ['active', 'needs-editor']) {
                await m.goto(M.url(`/dashboard/editorial?currentViewId=${v}`)); await idle(m); await sleep(1000);
                o[v] = {heading: flat(await m.locator('main h1').first().innerText().catch(() => null), 100), row: flat(await m.getByRole('row').filter({hasText: title}).first().innerText({timeout: 3000}).catch(() => 'not listed'), 250)};
                await M.snap(`${k}-${v}`, o[v]);
            }
            await m.goto(M.url(`/dashboard/editorial?workflowSubmissionId=${id}`)); await idle(m); await sleep(1200);
            const {s} = await M.snap(`${k}-manager-workflow`);
            o.workflow = flat(s.text && s.text.dialog, 700);
            await m.goto(M.url('/stats/reports')); await idle(m);
            o.reports = (await m.locator('main').first().getByRole('link').allInnerTexts()).map((x) => flat(x, 80));
            await M.snap(`${k}-reports`, o.reports);
            const report = isOJS ? 'Articles Report' : isOMP ? 'Monograph Report' : null;
            if (report) {
                const dl = m.waitForEvent('download', {timeout: 60_000});
                await m.locator('main').getByRole('link', {name: report, exact: true}).click();
                const buf = fs.readFileSync(await (await dl).path());
                fs.writeFileSync(outFile(`date-report-${k}.csv`), buf);
                const line = buf.toString('utf8').split('\n').find((l) => l.includes(title));
                const cut = (l) => l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map((x) => x.replace(/,$/, '').replace(/^"|"$/g, ''));
                const head = cut(buf.toString('utf8').split('\n')[0].replace(/^\ufeff/, ''));
                const cells = line ? cut(line) : [];
                o.report = {listed: !!line, Status: cells[head.indexOf('Status')], 'Date submitted': cells[head.indexOf('Date submitted')]};
            }
            o.api = api.slice(n);
            return o;
        };
        await step('draftAuthor', () => authorReads('draft'));
        await step('draftWizard', wizardReads);
        await step('draftManager', () => managerReads('draft'));
        await step('submit', async () => {
            await K.open(S, id);
            await K.abstractIfEmpty(p);
            await K.goOn(p, 'Upload Files');
            const o = isOPS ? {file: await K.addGalley(S, 'PDF')} : {file: await K.uploadFile(p)};
            o.walk = await K.toReview(p);
            o.at = new Date().toISOString();
            o.submit = await K.submitNow(S, 'submit');
            return o;
        });
        await step('submittedAuthor', () => authorReads('submitted'));
        await step('submittedManager', () => managerReads('submitted'));
    });

    // ================================================================== post
    await part('post', async ({F, sess, step}) => {
        if (!isOPS) return;
        const C = await K.newContext('po', {users: (t) => [...AU(t), K.user(t, 'ma', ['manager', 'author'], 'Max', 'Both'), K.user(t, 'mo', ['sectionEditor'], 'Moe', 'Moderator'), K.user(t, 'mb', ['sectionEditor', 'author'], 'Mia', 'Modauthor')]});
        const roles = (o) => o.radios.filter((r) => r.group === 'userGroupId').map((r) => `${r.label}${r.checked ? '*' : ''}`);
        for (const who of ['au', 'mg', 'ma', 'mo', 'mb']) await step(`start-${who}`, async () => {
            const S = await sess(`${C.t}${who}`, C.ctx);
            const o = await K.start(S, '', {name: `start-${who}`, begin: false});
            await S.close();
            return {h1: o.h1, submitAs: roles(o), radios: o.radios.map((r) => `${r.group}: ${r.label}`)};
        });
        const submitAs = (k, who, role) => step(k, async () => {
            const S = await sess(`${C.t}${who}`, C.ctx);
            const since = new Date(Date.now() - 1000);
            const o = {start: await K.start(S, `K2 ${k} ${C.t}`, {role})};
            await K.loaded(S.page);
            o.id = o.start.id;
            await K.abstractIfEmpty(S.page);
            await K.goOn(S.page, 'Upload Files');
            await K.addGalley(S, 'PDF');
            o.walk = await K.toReview(S.page);
            o.submit = await K.submitNow(S, k);
            await S.page.reload(); await idle(S.page).catch(() => {});
            o.completeAfterReload = flat(await S.page.locator('main').first().innerText(), 400);
            await sleep(4000);
            o.mail = ((await app.mail._search({to: `${C.t}${who}@mail.test`}).catch(() => ({}))).messages || []).filter((x) => new Date(x.Created) >= since).map((x) => x.Subject);
            await S.close();
            return o;
        });
        await submitAs('byAuthor', 'au', null);
        await submitAs('byManagerAsAuthor', 'ma', /^Author/);
        await submitAs('byManager', 'ma', /manager/i);
        await step('completeByViewer', async () => {
            const o = {};
            const id = F.byAuthor.id;
            for (const who of ['mg', 'mo']) {
                const S = await sess(`${C.t}${who}`, C.ctx);
                await S.page.goto(S.wizard(id)); await idle(S.page).catch(() => {});
                o[who] = flat(await S.page.locator('main, body').first().innerText(), 400);
                await S.snap(`complete-read-by-${who}`, {text: o[who]});
                await S.close();
            }
            return o;
        });
        await step('whoPosts', async () => { // the workflow of one submitted preprint, read by its author, its assigned Moderator and the manager
            const D = await K.seed(C, 'wp', `${C.t}au`, {submitted: true, participants: [{username: `${C.t}mo`, role: 'sectionEditor'}]});
            const o = {};
            for (const [who, list] of [['au', 'mySubmissions'], ['mo', 'editorial'], ['mg', 'editorial']]) {
                const S = await sess(`${C.t}${who}`, C.ctx);
                await S.page.goto(S.url(`/dashboard/${list}?workflowSubmissionId=${D.id}`)); await idle(S.page).catch(() => {}); await sleep(1500);
                const d = S.page.getByRole('dialog').first();
                o[who] = {buttons: (await d.getByRole('button').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean), post: await d.getByRole('button', {name: /^Post/}).count()};
                await S.snap(`who-posts-${who}`, o[who]);
                await S.close();
            }
            return o;
        });
    });

    // ================================================================== footer (last: it waits for the clock)
    await part('footer', async ({F, sess, step}) => {
        const C = await K.newContext('fo', {users: AU});
        const S = await sess(`${C.t}au`, C.ctx);
        const p = S.page;
        const poll = async (ms, t0) => {
            const seen = [];
            const end = Date.now() + ms;
            while (Date.now() < end) {
                const x = await K.lastSaved(p);
                if (!seen.length || seen[seen.length - 1].reads !== x) seen.push({atMs: Date.now() - t0, reads: x});
                await sleep(200);
            }
            return seen;
        };
        await step('newDraft', async () => {
            const o = await K.start(S, `K2 footer ${C.t}`);
            const seen = await poll(9000, o.landedAt);
            await S.snap('new-draft', {seen});
            return {id: o.id, seen, writes: S.since(o.landedAt)};
        });
        await step('reopened', async () => {
            await p.goto(S.url('/dashboard/mySubmissions')); await idle(p).catch(() => {});
            await p.getByRole('row').filter({hasText: `K2 footer ${C.t}`}).first().getByRole('button', {name: 'Complete submission', exact: true}).click();
            await p.waitForURL(/\/submission\?id=/, {timeout: T, waitUntil: 'commit'});
            const t0 = Date.now();
            return {seen: await poll(9000, t0), writes: S.since(t0)};
        });
        await step('reloadedUntouched', async () => {
            const t0 = Date.now();
            await p.reload({waitUntil: 'commit'});
            const seen = await poll(75_000, t0);
            await S.snap('untouched-75s', {seen});
            return {seen, writes: S.since(t0)};
        });
        await step('typedThenWaited', async () => {
            const t0 = Date.now();
            await p.reload({waitUntil: 'commit'});
            await K.loaded(p);
            await K.typeRich(p, K.TITLE(), `K2 footer waited ${C.t}`);
            const typedAt = Date.now() - t0;
            const seen = await poll(75_000, t0);
            await S.snap('typed-waited', {seen});
            return {typedAt, seen, writes: S.since(t0)};
        });
        await step('typedThenMoved', async () => {
            const t0 = Date.now();
            await p.reload({waitUntil: 'commit'});
            await K.loaded(p);
            await sleep(9000);
            await K.typeRich(p, K.TITLE(), `K2 footer moved ${C.t}`);
            const o = {typedAt: Date.now() - t0, beforeMove: await K.lastSaved(p)};
            await K.next(p);
            o.movedAt = Date.now() - t0;
            o.seen = await poll(8000, t0);
            o.writes = S.since(t0);
            await S.snap('typed-moved', o);
            return o;
        });
    });
});
