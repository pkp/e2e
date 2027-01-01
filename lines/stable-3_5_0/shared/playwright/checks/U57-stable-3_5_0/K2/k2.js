// U57 on stable-3_5_0, claim check, chunk K2: a journal's interface, form and primary languages.
// Spec: lines/stable-3_5_0/docs/specs/U57-languages-and-locales.md: Fields "Website Languages" (83-91), Rules 7 to 13
// (233-334), Side effects of a "Forms" tick (489-496), Settings 4 (513-515), td5, td6, td7, register A2, A5, A8.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U57-stable-3_5_0 PROBE_AGENT=ccK2 PART=<part> \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U57-stable-3_5_0/K2/k2.js      (then PROBE_RUN=s2)
// No bin/app-lock.sh in front: each part takes the app's shared lock itself and gives it up between parts (lib.js).
// Parts, each seeding its own contexts; one part of an app at a time (two "Forms" ticks at once can fail, A6):
//   start    Rule 8, 8a, td5: journals made on "Create Journal" (English and French, English alone, French primary)
//   recs     td5: Settings › Workflow › "Review" tabs, a review's "Recommendation" list in French {OJS OMP}
//   forms    Rule 10a, 10b, td7, A5: a "Forms" tick read without a reload and after one; script errors counted
//   keep     Rule 10, 10a: typed and emptied texts through an untick and re-tick; the fallback on the public page; emails
//   windows  Rule 10, td6: the section, series, navigation-item and role windows' boxes per language
//   primary  Rule 11, 12: "Primary locale" pressed on a journal with English alone
//   reload   Rule 13, A2: "Reload defaults", every way out of its window, on the journal's tab
//   wizard   Rule 7: the same boxes in the Settings wizard
//   perm     Settings 4: "Permit changes to Settings" unticked on screen
//   a8       A8: the French pages of a press and a preprint server, the journal as control
//   late     A8: French ticked later on a journal made with English alone: component and role names, "Restaurer les valeurs par défaut"
//   own      Side effects, Rule 8 with one site language: on the kit's ownServer(), which alone changes the site's languages
// Main's kept scripts cover the rest, run on this line with PROBE_AGENT=ccK2 and the same PROBE_RUN:
//   PHASES=seed,read,perm,wizard,ui,primary,reload bin/app-lock.sh shared <app> -- node bin/probe.js <app> shared/playwright/checks/U57/K2/k2.js
//   PHASES=seed,overlap,combo,notei bin/app-lock.sh shared <app> -- node bin/probe.js <app> shared/playwright/checks/U57/I27A/i27a.js   (Rule 7a; never two at once on an app)
// Facts: facts-<part>-<run>-<app>.json ("FAILED" = the step stopped); snapshots <part>-*. No assertions.
const path = require('path');
const {forEachApp, launch, signIn, record, tag, sql, ownServer, rawKeys, loc} = require('../../../probe');
const L = require('./lib');
const {T, sleep, flat, watch, snap, settle, topTab, sideTab, openLists, grids, press, addRemove, reloadDefaults, formRead, typeRich, saveForm, dateTime, titleBoxes, stored, lists} = L;

const ALL = ['start', 'recs', 'forms', 'keep', 'windows', 'primary', 'reload', 'wizard', 'perm', 'a8', 'late', 'own'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const WORDS = {
    ojs: {noun: 'Journal', hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'},
    omp: {noun: 'Press', hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press'},
    ops: {noun: 'Server', hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server'},
};

forEachApp(async (app) => {
    const isOPS = app.name === 'ops', isOMP = app.name === 'omp', isOJS = app.name === 'ojs';
    const W = WORDS[app.name];
    const pages = (f) => require(path.join(app.suiteDir, '../../../shared/playwright/pages', f));
    L.lock.app = app.name;
    const u = (ctx, p, l = 'en') => `/index.php/${ctx}${l ? `/${l}` : ''}${p}`;
    const web = (ctx) => u(ctx, '/management/settings/website');
    const wf = (ctx) => u(ctx, '/management/settings/workflow');
    const open1 = async (locale) => { const b = await launch(app, locale ? {locale} : undefined); b.page.setDefaultTimeout(T); b.ev = watch(b.page); return b; };
    const scratch = async (k, context = {}, extra = {}) => {
        const t = tag('u57vk2');
        const users = [{username: `${t}mg`, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'}, ...(extra.users ? extra.users(t) : [])];
        const r = await app.api.createContext({tag: t, ...extra, context: {name: `Harbour ${k} ${t}`, acronym: 'HRB', contactName: 'Hanna Contact', contactEmail: `${t}c@mail.test`, country: 'CA', ...context}, users});
        return {path: r.path || t, id: r.contextId || r.id, mg: `${t}mg`, t};
    };
    const BOTH = {supportedLocales: ['en', 'fr_CA']};
    const FORMS = {...BOTH, supportedFormLocales: ['en', 'fr_CA']};

    /** A public page as a signed-out visitor reads it. */
    const pub = async (V, name, url) => {
        const r = await V.page.goto(url).catch((e) => e); await settle(V.page, 200);
        await snap(V.page, name);
        return {status: r && r.status ? r.status() : String(r).slice(0, 80), at: V.page.url().replace(/^.*\/index\.php/, ''), lang: await V.page.locator('html').getAttribute('lang').catch(() => null),
            main: flat(await V.page.locator('.pkp_structure_main, main').first().innerText({timeout: 3000}).catch(() => null), 260), codes: [...new Set((await V.page.locator('body').innerText().catch(() => '')).match(/##[\w.]+##/g) || [])]};
    };
    const PUBLIC = ['about/privacy', 'about/submissions', 'information/readers', 'information/authors', 'information/librarians'];
    const frenchPages = async (name, ctx, l = 'fr_CA') => { const V = await open1(); const o = {}; for (const p of PUBLIC) o[p] = await pub(V, `${name}-${l}-${p.replace('/', '-')}`, u(ctx, `/${p}`, l)); await V.close(); return o; };
    /** The forms that hold Rule 10a's texts, with "French" pressed where the button is there. */
    const defaultsForms = async (page, name, ctx, o = {french: true}) => {
        const r = {};
        await page.goto('about:blank'); await page.goto(web(ctx)); await settle(page); await topTab(page, 'setup');
        r.sideTabs = (await page.locator('[role=tab]:visible').allInnerTexts()).map((x) => flat(x, 40));
        await sideTab(page, 'privacy'); r.privacy = await formRead(page, 'privacy', o); await snap(page, `${name}-privacy`, {form: r.privacy});
        if (await page.locator('#information-button').count()) { await sideTab(page, 'information'); r.information = await formRead(page, 'information', o); await snap(page, `${name}-information`, {form: r.information}); } else r.information = 'no such tab';
        await page.goto('about:blank'); await page.goto(wf(ctx)); await settle(page); await topTab(page, 'submission'); await sideTab(page, 'instructions');
        r.guidance = await formRead(page, 'instructions', o); r.guidanceLabels = (await page.locator('#instructions .pkpFormFieldLabel:visible').allInnerTexts()).map((x) => flat(x, 60)); await snap(page, `${name}-guidance`, {form: r.guidance});
        return r;
    };

    const run = {
        // ------------------------------------------------------------------------------------ Rule 8, 8a, td5
        async start(fact) {
            const {HostedJournalsPage} = pages('HostedJournalsPages.js');
            const S = {}; const t = tag('u57vk2');
            const {page, ev, close} = await open1(); await signIn(page, 'admin');
            for (const [k, langs, primary] of [['both', ['en', 'fr_CA'], 'en'], ['one', ['en'], 'en'], ['french', ['en', 'fr_CA'], 'fr_CA']]) await fact.step(`create-${k}`, async () => {
                const hosted = new HostedJournalsPage(page, W); await hosted.goto(); const win = await hosted.openCreate(); const o = {};
                o.languages = flat(await win.form.locator('fieldset, .pkpFormField').filter({has: win.languageBoxes.first()}).last().innerText().catch(() => null), 200);
                for (const c of langs) await win.setBox(win.languageBox(c), true);
                await win.primaryChoice(primary).click(); await sleep(300);
                o.buttonsAfterChoice = (await win.form.locator('.pkpFormLocales button').allInnerTexts()).map((x) => flat(x));
                const p = `${t}${k}`;
                for (const l of ['en', 'fr_CA']) if (await win.title(l).count()) {
                    if (!(await win.title(l).isVisible())) await win.languageButton(l === 'en' ? 'English' : 'French').first().click().catch(() => {});
                    await win.type(win.title(l), `Harbour ${k} ${t}${l === 'en' ? '' : ' (fr)'}`); await win.type(win.initials(l), 'HRB');
                }
                await win.type(win.contactName, 'Hanna Contact'); await win.type(win.contactEmail, `${p}@mail.test`); await win.type(win.path, p);
                await win.country.selectOption({label: 'Canada'}); await win.setBox(win.enableBox, true);
                await snap(page, `start-create-${k}`, o);
                const r = await win.pressSave(); o.status = r.status(); await page.waitForURL(/admin\/wizard\/\d+/, {timeout: T}).catch(() => {}); await settle(page);
                o.landed = page.url().replace(/^.*\/index\.php/, ''); o.errors = o.status === 200 ? undefined : await win.errorMap(); Object.assign(o, ev.cut());
                S[k] = {path: p, id: Number((page.url().match(/wizard\/(\d+)/) || [])[1])};
                await openLists(page, web(p)); o.grids = await grids(page); o.stored = lists(app, S[k].id); await snap(page, `start-${k}-lists`, o); o.french = stored(app, S[k].id); return o;
            });
            await fact.step('both-pages', () => frenchPages('start-both', S.both.path));
            await fact.step('both-forms', () => defaultsForms(page, 'start-both', S.both.path));
            await fact.step('one-ticked-ui-later', async () => {
                await openLists(page, web(S.one.path)); const o = {before: await grids(page), tick: await press(page, ev, 'start-one-ui-tick', 'site', 'fr_CA', 'uiLocale'), stored: stored(app, S.one.id)};
                o.pages = await frenchPages('start-one', S.one.path); return o;
            });
            await fact.step('french-pages', async () => ({en: await frenchPages('start-french', S.french.path, 'en'), fr: await frenchPages('start-french', S.french.path)}));
            await close();
        },

        // ------------------------------------------------------------------------------------ td5: nothing named per language on "Review"; the reviewer's list
        async recs(fact) {
            const c = await scratch('recs', FORMS, {users: (t) => [...(isOPS ? [] : [{username: `${t}rv`, roles: ['externalReviewer'], givenName: 'Rana', familyName: 'Reviewer'}]), {username: `${t}au`, roles: ['author'], givenName: 'Ari', familyName: 'Author'}]});
            const {page, close} = await open1();
            await fact.step('review-tabs', async () => {
                await signIn(page, c.mg, {contextPath: c.path}); await page.goto(wf(c.path)); await settle(page);
                const o = {top: (await page.locator('[role=tab]:visible').allInnerTexts()).map((x) => flat(x, 40))};
                if (await page.locator('#review-button').count()) {
                    await topTab(page, 'review'); await settle(page); o.tabs = (await page.locator('#review [role=tab]:visible').allInnerTexts()).map((x) => flat(x, 40)); o.each = {};
                    for (const id of ['reviewSetup', 'reviewerGuidance', 'reviewForms']) { await sideTab(page, id); o.each[id] = flat(await page.locator(`#${id}`).innerText(), 500); await snap(page, `recs-${id}`); o.recommendation = o.recommendation || /recommend/i.test(o.each[id]); }
                } else await snap(page, 'recs-no-review-tab');
                return o;
            });
            if (!isOPS) await fact.step('reviewer-list', async () => {
                const s = await app.api.createSubmission({tag: `${c.t}s`, context: c.path, submitter: `${c.t}au`, title: 'Tides in review', decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: `${c.t}rv`, status: 'accepted'}]}]});
                await signIn(page, `${c.t}rv`, {contextPath: c.path}); const o = {};
                for (const l of ['en', 'fr_CA']) {
                    await page.goto(u(c.path, `/reviewer/submission/${s.submissionId}`, l)); await settle(page, 800);
                    for (let i = 0; i < 3 && !(await page.locator('select#recommendation').isVisible().catch(() => false)); i++) { const b = page.locator('button.submitFormButton:visible, form button[type=submit]:visible').first(); if (await b.count()) { await b.click().catch(() => {}); await settle(page, 1200); } }
                    o[l] = {options: (await page.locator('select#recommendation option').allInnerTexts()).map((x) => flat(x, 60)), at: page.url().replace(/^.*\/index\.php/, '')}; await snap(page, `recs-reviewer-${l}`, o[l]);
                }
                return o;
            });
            await close();
        },

        // ------------------------------------------------------------------------------------ Rule 10a, 10b, td7, A5
        async forms(fact) {
            const X = {ticked: await scratch('ticked', {}, {users: (t) => [{username: `${t}au`, roles: ['author'], givenName: 'Ari', familyName: 'Author'}]}), opened: await scratch('opened'), saved: await scratch('saved'), born: await scratch('born', BOTH), two: await scratch('two', FORMS)};
            const {page, ev, close} = await open1();
            const load = async (c, name) => { ev.cut(); await openLists(page, web(c.path)); const o = {grids: await grids(page), ...ev.cut()}; await snap(page, `forms-${name}-load`, o); return o; };
            await fact.step('errors-on-load', async () => {
                const o = {};
                for (const k of ['ticked', 'two']) {
                    await signIn(page, X[k].mg, {contextPath: X[k].path}); ev.cut();
                    for (const p of ['website', 'website', 'workflow', 'context', 'distribution', 'access']) { await page.goto('about:blank'); await page.goto(u(X[k].path, `/management/settings/${p}`)); await settle(page, 800); (o[`${k}-${p}`] = o[`${k}-${p}`] || []).push(ev.cut().errs); }
                }
                return o;
            });
            /** td7 (2) to (4). */
            const tick = async (k, {openFirst = false} = {}) => {
                const c = X[k]; const o = {}; await signIn(page, c.mg, {contextPath: c.path}); o.load = await load(c, k); o.storedBefore = stored(app, c.id);
                if (openFirst) { await sideTab(page, 'privacy'); o.privacyBefore = await formRead(page, 'privacy'); await sideTab(page, 'languages'); await settle(page); }
                o.tick = await press(page, ev, `forms-${k}-tick`, 'site', 'fr_CA', 'formLocale'); o.storedAfter = stored(app, c.id);
                await sideTab(page, 'privacy'); o.same = {privacy: await formRead(page, 'privacy', {french: true, hover: true})}; await snap(page, `forms-${k}-privacy-same`, o.same.privacy);
                if (!isOPS) { await sideTab(page, 'information'); o.same.information = await formRead(page, 'information', {french: true, hover: true}); await snap(page, `forms-${k}-information-same`, o.same.information); }
                await sideTab(page, 'announcements'); o.same.announcements = (await page.locator('#announcements .pkpFormLocales button').allInnerTexts()).map((x) => flat(x));
                await topTab(page, 'appearance'); await sideTab(page, 'appearance-setup'); o.same.appearanceSetup = await formRead(page, 'appearance-setup', {}); await snap(page, `forms-${k}-appearance-same`, o.same.appearanceSetup);
                await topTab(page, 'setup'); await sideTab(page, 'dateTime'); o.same.dateTime = await dateTime(page); await snap(page, `forms-${k}-datetime-same`, o.same.dateTime); o.sameErrors = ev.cut();
                await page.goto('about:blank'); await page.goto(web(c.path)); await settle(page); await topTab(page, 'setup');
                await sideTab(page, 'privacy'); o.reload = {privacy: await formRead(page, 'privacy', {french: true, hover: true})}; await snap(page, `forms-${k}-privacy-reload`, o.reload.privacy);
                await sideTab(page, 'dateTime'); o.reload.dateTime = await dateTime(page); await snap(page, `forms-${k}-datetime-reload`, o.reload.dateTime); o.reloadErrors = ev.cut();
                return o;
            };
            await fact.step('english-alone', () => tick('ticked'));
            await fact.step('english-alone-privacy-opened-first', () => tick('opened', {openFirst: true}));
            await fact.step('french-under-ui-since-creation', () => tick('born'));
            await fact.step('guidance-after', () => defaultsForms(page, 'forms-born', X.born.path));
            await fact.step('guidance-after-english-alone', async () => { await signIn(page, X.ticked.mg, {contextPath: X.ticked.path}); return defaultsForms(page, 'forms-ticked', X.ticked.path); });
            // the French "Before you begin" text of a journal that had no French name when French was ticked
            await fact.step('author-french-start', async () => {
                const c = X.ticked; await signIn(page, c.mg, {contextPath: c.path}); await openLists(page, web(c.path)); const o = {ui: (await press(page, ev, 'forms-ticked-ui-tick', 'site', 'fr_CA', 'uiLocale')).grids, help: {fr: stored(app, c.id).beginSubmissionHelp, en: stored(app, c.id, 'en').beginSubmissionHelp}};
                await signIn(page, `${c.t}au`, {contextPath: c.path}); for (const l of ['fr_CA', 'en']) { await page.goto(u(c.path, '/submission', l)); await settle(page, 1000); o[l] = flat(await page.locator('main').innerText().catch(() => null), 500); await snap(page, `forms-ticked-author-start-${l}`, {text: o[l]}); } return o;
            });
            // the empty boxes saved as they stand: what becomes of the texts the tick filled in
            await fact.step('saved-without-reload', async () => {
                const c = X.saved; await signIn(page, c.mg, {contextPath: c.path}); await load(c, 'saved');
                const o = {tick: await press(page, ev, 'forms-saved-tick', 'site', 'fr_CA', 'formLocale'), storedAfterTick: stored(app, c.id)};
                await sideTab(page, 'privacy'); await typeRich(page, 'privacyStatement-control-en', 'Our own policy.'); o.save = await saveForm(page, 'privacy'); await snap(page, 'forms-saved-privacy-same', o);
                if (!isOPS) { await sideTab(page, 'information'); o.saveInformation = await saveForm(page, 'information'); }
                await sideTab(page, 'dateTime'); o.saveDateTime = await saveForm(page, 'dateTime'); await snap(page, 'forms-saved-datetime-same', o.saveDateTime); o.storedAfterSave = stored(app, c.id); Object.assign(o, {ev: ev.cut()});
                await page.goto('about:blank'); await page.goto(web(c.path)); await settle(page); await topTab(page, 'setup'); await sideTab(page, 'privacy'); o.reload = await formRead(page, 'privacy', {french: true, hover: true}); await snap(page, 'forms-saved-privacy-reload', o.reload);
                return o;
            });
            // the ticks that do not fail
            await fact.step('no-error-ticks', async () => {
                const c = X.two; await signIn(page, c.mg, {contextPath: c.path}); await load(c, 'two'); const o = {}; const P = (n, ...a) => press(page, ev, `forms-two-${n}`, ...a);
                o.untickForms = await P('forms-untick', 'site', 'fr_CA', 'formLocale'); o.retickSamePage = await P('forms-retick', 'site', 'fr_CA', 'formLocale');
                o.uiUntick = await P('ui-untick', 'site', 'fr_CA', 'uiLocale'); o.uiTick = await P('ui-tick', 'site', 'fr_CA', 'uiLocale');
                o.addFrench = await addRemove(page, 'fr_CA', true); o.submissionsTick = await P('submissions-tick', 'sub', 'fr_CA', 'submissionLocale');
                // an untick, then a page left and come back to, then the tick: French is new to the page again
                await P('forms-untick-2', 'site', 'fr_CA', 'formLocale'); await openLists(page, web(c.path)); ev.cut(); o.tickAfterReload = await P('forms-tick-after-reload', 'site', 'fr_CA', 'formLocale');
                return o;
            });
            await close();
        },

        // ------------------------------------------------------------------------------------ Rule 10, 10a: a typed text, an emptied one, the fallback, the emails
        async keep(fact) {
            const c = await scratch('keep', FORMS); const e = await scratch('emails');
            const {page, ev, close} = await open1(); await signIn(page, c.mg, {contextPath: c.path});
            const site = async () => { await page.goto('about:blank'); await page.goto(web(c.path)); await settle(page); await topTab(page, 'setup'); };
            await fact.step('typed-and-emptied', async () => {
                const o = {}; await site(); await sideTab(page, 'privacy'); await formRead(page, 'privacy', {french: true}); await typeRich(page, 'privacyStatement-control-fr_CA', 'Notre politique.'); o.typed = await saveForm(page, 'privacy'); await snap(page, 'keep-typed');
                if (!isOPS) { await sideTab(page, 'information'); await formRead(page, 'information', {french: true}); await typeRich(page, 'readerInformation-control-fr_CA', ''); o.emptied = await saveForm(page, 'information'); await snap(page, 'keep-emptied'); }
                await page.goto(wf(c.path)); await settle(page); await topTab(page, 'submission'); await sideTab(page, 'instructions'); await formRead(page, 'instructions', {french: true}); await typeRich(page, 'authorGuidelines-control-fr_CA', ''); o.emptiedGuidelines = await saveForm(page, 'instructions'); await snap(page, 'keep-emptied-guidelines');
                o.stored = stored(app, c.id); o.pages = await frenchPages('keep-emptied', c.path); o.english = await frenchPages('keep-emptied', c.path, 'en'); return o;
            });
            await fact.step('untick-retick', async () => {
                const o = {}; await openLists(page, web(c.path)); o.untick = await press(page, ev, 'keep-untick', 'site', 'fr_CA', 'formLocale'); o.storedUnticked = stored(app, c.id); await openLists(page, web(c.path)); o.retick = await press(page, ev, 'keep-retick', 'site', 'fr_CA', 'formLocale');
                o.stored = stored(app, c.id); o.forms = await defaultsForms(page, 'keep-after', c.path); return o;
            });
            await fact.step('left-unsaved', async () => {
                const o = {}; await site(); await sideTab(page, 'privacy'); await typeRich(page, 'privacyStatement-control-en', 'Half a policy'); ev.cut(); await sideTab(page, 'languages'); await L.listsReady(page); o.toLanguages = ev.cut();
                o.uiUntick = await press(page, ev, 'keep-unsaved-ui-untick', 'site', 'fr_CA', 'uiLocale'); await sideTab(page, 'privacy'); o.back = await formRead(page, 'privacy'); await snap(page, 'keep-unsaved-back', o.back); ev.cut();
                await page.goto(u(c.path, '/management/settings/context')); await settle(page); o.leave = ev.cut(); await site(); await sideTab(page, 'privacy'); o.after = await formRead(page, 'privacy'); await snap(page, 'keep-unsaved-after', o.after); return o;
            });
            // "the default email texts wait for both": "Forms" alone, then "UI" too, then "Forms" again
            await fact.step('emails', async () => {
                await signIn(page, e.mg, {contextPath: e.path}); const o = {}; const label = isOPS ? 'Submission Acknowledgement (Pending Moderation)' : 'Submission Confirmation';
                const read = async (n) => {
                    await page.goto('about:blank'); await page.goto(u(e.path, '/management/settings/manageEmails')); await settle(page, 800);
                    await page.locator('.manageEmails__listPanel .listPanel__item').filter({hasText: label}).first().locator('button').filter({hasText: 'Edit'}).first().click(); await settle(page, 1200);
                    let d = page.locator('[role=dialog]:visible').last(); const b = d.locator('.listPanel__item').first().getByRole('button', {name: 'Edit', exact: true}); if (await b.count()) { await b.click(); await settle(page, 1200); } d = page.locator('[role=dialog]:visible').last();
                    const fr = d.locator('.pkpFormLocales button').filter({hasText: 'French'}).first(); const r = {frenchButton: await fr.count()}; if (r.frenchButton) { await fr.click(); await sleep(900); }
                    r.subjects = await d.locator('input[name^="subject"]').evaluateAll((i) => i.map((x) => `${x.name}=${x.value.slice(0, 70)}`)); await snap(page, `keep-email-${n}`, r); return r;
                };
                await openLists(page, web(e.path)); o.forms = (await press(page, ev, 'keep-email-forms-tick', 'site', 'fr_CA', 'formLocale')).grids; o.formsAlone = await read('forms-alone');
                await openLists(page, web(e.path)); o.ui = (await press(page, ev, 'keep-email-ui-tick', 'site', 'fr_CA', 'uiLocale')).grids; o.both = await read('both'); return o;
            });
            await close();
        },

        // ------------------------------------------------------------------------------------ td6: the older windows
        async windows(fact) {
            const c = await scratch('windows', FORMS); const f = await scratch('fenetres', {...FORMS, primaryLocale: 'fr_CA', name: {en: 'Harbour windows', fr_CA: 'Havre'}, acronym: {en: 'HRB', fr_CA: 'HVR'}});
            const {page, ev, close} = await open1();
            const leave = async (name, win) => { ev.cut(); const b = win.getByRole('button', {name: 'Close', exact: true}).first(); ev.answer = 'dismiss'; await b.click(); await settle(page, 900); const o = {dismissed: {...ev.cut(), stillOpen: await win.isVisible().catch(() => false)}}; ev.answer = 'accept'; if (o.dismissed.stillOpen) { await b.click(); await settle(page, 900); } o.accepted = {...ev.cut(), stillOpen: await win.isVisible().catch(() => false)}; await snap(page, `${name}-left`, o); return o; };
            for (const [k, x, pr, ot] of [['en', c, 'en', 'fr_CA'], ['fr', f, 'fr_CA', 'en']]) {
                await signIn(page, x.mg, {contextPath: x.path});
                const walk = async (name, opener, formSel, field, outSel) => {
                    await settle(page); await page.locator(opener).filter({visible: true}).first().click(); const form = page.locator(formSel).first(); await form.waitFor({timeout: T}); await form.locator(`input[name="${field}[${pr}]"]`).first().waitFor({state: 'attached', timeout: T}); await settle(page, 900);
                    const win = page.locator('[role=dialog]:visible').last(); const o = {heading: flat(await win.getByRole('heading').first().innerText().catch(() => null), 80)}; await snap(page, `windows-${k}-${name}-open`, o);
                    const out = outSel ? () => form.locator(outSel).first().focus() : () => win.getByRole('heading').first().click();
                    o.boxes = await titleBoxes(page, `windows-${k}-${name}`, form, field, pr, ot, out);
                    await form.locator(`input[name="${field}[${pr}]"]`).first().click(); await page.keyboard.type('Half a title'); await out(); await sleep(300); o.leave = await leave(`windows-${k}-${name}`, win); return o;
                };
                if (!isOMP) await fact.step(`${k}-section`, async () => { await page.goto(u(x.path, '/management/settings/context')); await settle(page); await topTab(page, 'sections'); await page.locator('tr.gridRow:visible').first().waitFor({timeout: T}); return walk('section', '[id*="section-sectiongrid"] .header a[id*="addSection"], .header a[id*="addSection"]', 'form#sectionForm', 'title'); });
                if (isOMP) await fact.step(`${k}-series`, async () => { await page.goto(u(x.path, '/management/settings/context')); await settle(page); await topTab(page, 'sections'); await settle(page, 800); return walk('series', '.header a[id*="addSeries"]', 'form#seriesForm', 'title'); });
                await fact.step(`${k}-item`, async () => { await page.goto('about:blank'); await page.goto(web(x.path)); await settle(page); await topTab(page, 'setup'); await sideTab(page, 'navigationMenus'); await page.locator('tr.gridRow:visible').first().waitFor({timeout: T}); return walk('item', 'a[id*="addNavigationMenuItem"]', 'form#navigationMenuItemsForm', 'title'); });
                await fact.step(`${k}-role`, async () => { await page.goto(u(x.path, '/management/settings/access')); await settle(page); await page.locator('#roles-button, [role=tab]').filter({hasText: /^\s*(Roles|Rôles)\s*$/}).first().click(); await page.locator('#roleGridContainer tr.gridRow').first().waitFor({timeout: T}); return walk('role', '#roleGridContainer .header a[id*="addUserGroup"]', 'form#userGroupForm', 'name'); });
            }
            await close();
        },

        // ------------------------------------------------------------------------------------ Rules 11, 12
        async primary(fact) {
            const c = await scratch('primary'); const {page, ev, close} = await open1(); await signIn(page, c.mg, {contextPath: c.path});
            await fact.step('press', async () => {
                await openLists(page, web(c.path)); const o = {before: await grids(page), storedBefore: stored(app, c.id), press: await press(page, ev, 'primary-press', 'site', 'fr_CA', 'contextPrimary')};
                o.storedAfter = stored(app, c.id); o.lists = lists(app, c.id); await sideTab(page, 'privacy'); o.privacySame = await formRead(page, 'privacy'); await snap(page, 'primary-privacy-same', o.privacySame); o.forms = await defaultsForms(page, 'primary-after', c.path, {}); return o;
            });
            await fact.step('required', async () => {
                const o = {}; await page.goto(u(c.path, '/management/settings/context')); await settle(page, 900); const m = page.locator('#masthead').first(); o.boxes = await formRead(page, 'masthead'); o.required = (await m.locator('.pkpFormFieldLabel').evaluateAll((l) => l.filter((x) => x.offsetParent && /Required/.test(x.innerText)).map((x) => x.innerText.replace(/\s+/g, ' ').trim())));
                await m.getByRole('button', {name: 'Save', exact: true}).first().click(); await settle(page, 900); o.errors = await m.locator('.pkpFieldError').evaluateAll((l) => l.filter((x) => x.offsetParent).map((x) => `${x.id}: ${x.innerText.trim()}`)); o.ev = ev.cut(); await snap(page, 'primary-masthead-refused', o); return o;
            });
            await fact.step('window-required', async () => {
                await page.goto('about:blank'); await page.goto(web(c.path)); await settle(page); await topTab(page, 'setup'); await sideTab(page, 'navigationMenus'); await settle(page, 600); await page.locator('a[id*="addNavigationMenuItem"]:visible').first().click(); const f = page.locator('form#navigationMenuItemsForm').first(); await f.locator('input[name="title[fr_CA]"]').waitFor({timeout: T}); await settle(page, 700);
                await f.locator('input[name="title[fr_CA]"]').click(); await sleep(500); await f.locator('input[name="title[en]"]').fill('English alone'); await f.locator('select[name="menuItemType"]').focus(); await page.getByRole('button', {name: 'Save', exact: true}).filter({visible: true}).last().click(); await settle(page, 1200);
                const o = {errors: await f.locator('label.error').evaluateAll((l) => l.filter((x) => x.offsetParent).map((x) => `${x.getAttribute('for')}: ${x.innerText.trim()}`)), stillOpen: await f.isVisible().catch(() => false), ...ev.cut()}; await snap(page, 'primary-item-refused', o); return o;
            });
            await fact.step('fallback-and-visitors', async () => {
                // English left empty, French typed: the English reader gets the French text
                const o = {}; await page.goto('about:blank'); await page.goto(web(c.path)); await settle(page); await topTab(page, 'setup'); await sideTab(page, 'privacy'); await formRead(page, 'privacy');
                await typeRich(page, 'privacyStatement-control-fr_CA', 'Notre politique.'); await L.showLanguage(page.locator('#privacy'), 'English', 'en'); await typeRich(page, 'privacyStatement-control-en', ''); o.save = await saveForm(page, 'privacy'); o.form = await formRead(page, 'privacy', {hover: true}); await snap(page, 'primary-english-emptied', o);
                const V = await open1(); o.enPrivacy = await pub(V, 'primary-visitor-en-privacy', u(c.path, '/about/privacy', 'en')); await V.close();
                for (const l of [undefined, 'de-DE', 'en-US', 'fr-CA']) { const v = await open1(l); o[`home-${l || 'default'}`] = {acceptLanguage: await v.page.evaluate(() => navigator.languages.join(',')), ...(await pub(v, `primary-visitor-${l || 'default'}`, u(c.path, '', '')))}; await v.close(); }
                return o;
            });
            await fact.step('refused', async () => { await openLists(page, web(c.path)); const o = {ui: await press(page, ev, 'primary-untick-ui', 'site', 'fr_CA', 'uiLocale'), forms: await press(page, ev, 'primary-untick-forms', 'site', 'fr_CA', 'formLocale'), same: await press(page, ev, 'primary-press-again', 'site', 'fr_CA', 'contextPrimary')}; await openLists(page, web(c.path)); o.reload = await grids(page); return o; });
            await fact.step('filled-by-reload-defaults', async () => {
                await signIn(page, 'admin'); await openLists(page, web(c.path)); const o = {reload: await reloadDefaults(page, ev, 'primary-reload-fr', 'fr_CA', 'OK'), stored: stored(app, c.id)}; await openLists(page, web(c.path)); o.back = await press(page, ev, 'primary-back-to-english', 'site', 'en', 'contextPrimary'); return o;
            });
            await close();
        },

        // ------------------------------------------------------------------------------------ Rule 13, A2
        async reload(fact) {
            const c = await scratch('reload', FORMS); const {page, ev, close} = await open1(); await signIn(page, 'admin');
            const typeBoth = async (en, fr) => { await page.goto('about:blank'); await page.goto(web(c.path)); await settle(page); await topTab(page, 'setup'); await sideTab(page, 'privacy'); await formRead(page, 'privacy', {french: true}); await typeRich(page, 'privacyStatement-control-en', en); await typeRich(page, 'privacyStatement-control-fr_CA', fr); return saveForm(page, 'privacy'); };
            const privacy = () => { const s = {en: stored(app, c.id, 'en').privacyStatement, fr: stored(app, c.id).privacyStatement}; return s; };
            await fact.step('ways-out', async () => { const o = {typed: await typeBoth('Our own policy.', 'Notre politique.'), before: privacy()}; await openLists(page, web(c.path)); for (const b of ['Cancel', 'Close']) { o[b] = await reloadDefaults(page, ev, `reload-${b}`, 'en', b); o[`${b}-stored`] = privacy(); if (!o[b].windowGone) { await openLists(page, web(c.path)); } } return o; });
            await fact.step('ok-english', async () => {
                // "Privacy Statement" opened first, so the page holds the typed text when the defaults come back
                await page.goto('about:blank'); await page.goto(web(c.path)); await settle(page); await topTab(page, 'setup'); await sideTab(page, 'privacy'); const o = {}; await sideTab(page, 'languages'); await L.listsReady(page);
                o.ok = await reloadDefaults(page, ev, 'reload-en-ok', 'en', 'OK'); o.stored = privacy(); o.allEnglish = stored(app, c.id, 'en'); await sideTab(page, 'privacy'); o.same = await formRead(page, 'privacy', {french: true}); await snap(page, 'reload-privacy-same', o.same);
                o.saveSame = await saveForm(page, 'privacy'); o.storedAfterSave = privacy(); await page.goto('about:blank'); await page.goto(web(c.path)); await settle(page); await topTab(page, 'setup'); await sideTab(page, 'privacy'); o.reload = await formRead(page, 'privacy', {french: true}); await snap(page, 'reload-privacy-reload', o.reload); return o;
            });
            await fact.step('ok-french', async () => { await typeBoth('Our own policy.', 'Notre politique.'); await openLists(page, web(c.path)); const o = {ok: await reloadDefaults(page, ev, 'reload-fr-ok', 'fr_CA', 'OK'), stored: privacy()}; o.forms = await defaultsForms(page, 'reload-fr', c.path); return o; });
            await fact.step('ok-french-with-a-french-name', async () => {
                await page.goto(u(c.path, '/management/settings/context')); await settle(page, 900); await formRead(page, 'masthead', {french: true}); await page.locator('[id$="name-control-fr_CA"]').first().fill('Havre'); const i = page.locator('[id$="acronym-control-fr_CA"]').first(); if (await i.count()) await i.fill('HVR'); const o = {save: await saveForm(page, 'masthead'), before: stored(app, c.id).beginSubmissionHelp};
                await openLists(page, web(c.path)); o.ok = await reloadDefaults(page, ev, 'reload-fr-named', 'fr_CA', 'OK'); o.after = stored(app, c.id).beginSubmissionHelp; return o;
            });
            await fact.step('manager-rows', async () => { await signIn(page, c.mg, {contextPath: c.path}); await openLists(page, web(c.path)); const o = {grids: await grids(page), arrows: await page.locator('#languageGridContainer a.show_extras').count()}; await snap(page, 'reload-manager-rows', o); return o; });
            await close();
        },

        // ------------------------------------------------------------------------------------ Rule 7: the Settings wizard
        async wizard(fact) {
            const c = await scratch('wizard'); const {page, ev, close} = await open1(); await signIn(page, 'admin');
            const go = async () => { await page.goto('about:blank'); await page.goto(`/index.php/index/en/admin/wizard/${c.id}`); await settle(page); await sideTab(page, 'languages'); await L.listsReady(page); };
            await fact.step('from-hosted', async () => {
                const {HostedJournalsPage} = pages('HostedJournalsPages.js'); const h = new HostedJournalsPage(page, W); await h.goto(); const r = h.row(c.path); await r.locator('a.show_extras').first().click(); await sleep(500); const ctl = r.locator('xpath=following-sibling::tr[1]'); const o = {actions: (await ctl.getByRole('link').allInnerTexts()).map((x) => flat(x))};
                await snap(page, 'wizard-hosted-row', o); await ctl.getByRole('link', {name: 'Settings wizard', exact: true}).click(); await page.waitForURL(/admin\/wizard/, {timeout: T}); await settle(page); o.heading = flat(await page.locator('h1').first().innerText()); o.tabs = (await page.locator('[role=tab]:visible').allInnerTexts()).map((x) => flat(x, 40)); await snap(page, 'wizard-arrival', o); return o;
            });
            await fact.step('boxes', async () => {
                await go(); const P = (n, ...a) => press(page, ev, `wizard-${n}`, ...a); const o = {load: {grids: await grids(page), titles: (await page.locator('#languageGridContainer h4, #submissionLanguageGridContainer h4').allInnerTexts()).map((x) => flat(x)), ...ev.cut()}};
                o.forms = await P('forms', 'site', 'fr_CA', 'formLocale'); o.ui = await P('ui', 'site', 'fr_CA', 'uiLocale'); o.primary = await P('primary', 'site', 'fr_CA', 'contextPrimary'); o.refusedUi = await P('refused-ui', 'site', 'fr_CA', 'uiLocale'); o.refusedForms = await P('refused-forms', 'site', 'fr_CA', 'formLocale'); o.back = await P('primary-back', 'site', 'en', 'contextPrimary');
                o.add = await addRemove(page, 'fr_CA', true); o.submissions = await P('submissions', 'sub', 'fr_CA', 'submissionLocale'); o.reload = await reloadDefaults(page, ev, 'wizard-reload', 'fr_CA', 'OK'); await go(); o.after = await grids(page); await openLists(page, web(c.path)); o.ownTab = await grids(page); await snap(page, 'wizard-own-tab', o); return o;
            });
            await close();
        },

        // ------------------------------------------------------------------------------------ Settings 4
        async perm(fact) {
            const role = isOPS ? 'Curator' : 'Production editor';
            const c = await scratch('perm', BOTH, {...(isOPS ? {customRoles: [{key: 'curator', level: 'manager', name: 'Curator', abbrev: 'CUR'}]} : {}), users: (t) => [{username: `${t}pe`, roles: [isOPS ? 'curator' : 'productionEditor'], givenName: 'Pat', familyName: 'Production'}]});
            const {page, close} = await open1(); const B = await open1(); const {RolesTab} = pages('RolesConfigurationPages.js');
            const see = async (n) => { await B.page.goto(web(c.path)); await settle(B.page, 700); const o = {at: B.page.url().replace(/^.*\/index\.php/, ''), says: flat(await B.page.locator('.pkp_page_user, main, body').first().innerText().catch(() => null), 300)}; if (/settings\/website/.test(o.at)) { await openLists(B.page, web(c.path)); o.grids = await grids(B.page); } await snap(B.page, `perm-pe-${n}`, o); await B.page.goto(u(c.path, '/dashboard/editorial')); await settle(B.page, 500); o.menu = (await B.page.locator('#app-nav, nav').first().locator('a,button').allInnerTexts()).map((x) => flat(x, 30)).filter((x) => /Setting|Website|Workflow|Statist|Tools/.test(x || '')); await snap(B.page, `perm-pe-menu-${n}`, {menu: o.menu}); return o; };
            await fact.step('before', async () => { await signIn(B.page, `${c.t}pe`, {contextPath: c.path}); return see('before'); });
            for (const [n, on] of [['untick', false], ['tick', true]]) await fact.step(n, async () => {
                await signIn(page, c.mg, {contextPath: c.path}); const tab = new RolesTab(page, c.path, {stages: []}); await tab.goto(); const row = page.locator('#roleGridContainer tr.gridRow').filter({hasText: role}).first(); await row.locator('a.show_extras').first().click(); await sleep(500); await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click();
                const f = page.locator('form#userGroupForm'); await f.waitFor({timeout: T}); await settle(page, 800); const b = f.getByRole('checkbox', {name: 'Permit changes to Settings', exact: true}).last(); const o = {was: await b.isChecked(), greyed: await b.isDisabled()}; if ((await b.isChecked()) !== on) await b.click(); await snap(page, `perm-role-${n}`, o);
                const r = page.waitForResponse((x) => /update-user-group/.test(x.url()), {timeout: T}).catch(() => null); await f.getByRole('button', {name: 'OK', exact: true}).click(); const a = await r; o.status = a && a.status(); await settle(page, 900); o.pe = await see(`after-${n}`); return o;
            });
            // every manager-level role's box as it stands, and a role being made at that level
            await fact.step('boxes', async () => {
                await signIn(page, c.mg, {contextPath: c.path}); const tab = new RolesTab(page, c.path, {stages: []}); const o = {roles: {}}; await tab.goto(); const names = (await page.locator('#roleGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x.replace(/^\s*Settings/, ''), 80));
                for (const n of names.filter((x) => /manager|editor|Curator|Moderator/i.test(x)).slice(0, 6)) {
                    await tab.goto(); const row = page.locator('#roleGridContainer tr.gridRow').nth(names.indexOf(n)); await row.locator('a.show_extras').first().click(); await sleep(400); await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click();
                    const f = page.locator('form#userGroupForm'); await f.waitFor({timeout: T}); await settle(page, 700); const b = f.getByRole('checkbox', {name: 'Permit changes to Settings', exact: true}).last(); o.roles[n] = {level: flat(await f.locator('select[name="roleId"] option:checked').innerText()), ticked: await b.isChecked(), greyed: await b.isDisabled()};
                }
                await tab.goto(); await tab.createLink.click(); const f = page.locator('form#userGroupForm'); await f.waitFor({timeout: T}); await settle(page, 700); const sel = f.locator('select[name="roleId"]'); o.levels = (await sel.locator('option').allInnerTexts()).map((x) => flat(x)); await sel.selectOption('16'); await settle(page, 700);
                const b = f.getByRole('checkbox', {name: 'Permit changes to Settings', exact: true}).last(); o.created = {level: flat(await sel.locator('option:checked').innerText()), ticked: await b.isChecked(), greyed: await b.isDisabled()}; await snap(page, 'perm-create-role', o.created); return o;
            });
            await close(); await B.close();
        },

        // ------------------------------------------------------------------------------------ A8
        async a8(fact) {
            const c = await scratch('codes', FORMS, {enableEnrollmentMasthead: undefined, roles: isOPS ? undefined : undefined, users: (t) => [{username: `${t}se`, roles: ['sectionEditor'], givenName: 'Sela', familyName: 'Section'}, {username: `${t}au`, roles: ['author'], givenName: 'Ari', familyName: 'Author'}]});
            const late = await scratch('codeslate'); const {page, ev, close} = await open1(); const keys = async () => { const r = await rawKeys(page); return Array.isArray(r) ? r.map((k) => `${k.rendered === false ? '(hidden) ' : ''}${k.key || k}`).slice(0, 60) : r; };
            const names = (id) => sql(app, `select g.role_id||':'||coalesce((select setting_value from user_group_settings s where s.user_group_id=g.user_group_id and setting_name='name' and locale='fr_CA'),'(none)') from user_groups g where g.context_id=${id} order by 1`).split('\n').filter((x) => /##|none/.test(x));
            const genres = (id) => sql(app, `select coalesce((select setting_value from genre_settings s where s.genre_id=g.genre_id and setting_name='name' and locale='fr_CA'),'(none)') from genres g where g.context_id=${id} and g.enabled=1 order by g.seq`).split('\n');
            await fact.step('visitor', async () => { const o = {pages: await frenchPages('a8', c.path)}; const V = await open1(); o.masthead = await pub(V, 'a8-masthead', u(c.path, '/about/editorialMasthead', 'fr_CA')); await V.close(); o.seededCodes = Object.fromEntries(Object.entries(await frenchPages('a8-seeded', app.contextPath)).map(([k, v]) => [k, v.codes])); return o; });
            await fact.step('stored', async () => { const o = {created: {settings: stored(app, c.id), roles: names(c.id), components: genres(c.id)}, late: {settings: stored(app, late.id), roles: names(late.id), components: genres(late.id)}}; await signIn(page, late.mg, {contextPath: late.path}); await openLists(page, web(late.path)); o.tick = (await press(page, ev, 'a8-late-forms-tick', 'site', 'fr_CA', 'formLocale')).grids; o.lateAfter = {settings: stored(app, late.id), roles: names(late.id), components: genres(late.id)}; return o; });
            await fact.step('author', async () => { await signIn(page, `${c.t}au`, {contextPath: c.path}); await page.goto(u(c.path, '/submission', 'fr_CA')); await settle(page, 1200); const o = {at: page.url(), text: flat(await page.locator('main').innerText(), 1500), keys: await keys()}; await snap(page, 'a8-author-start', o); return o; });
            await fact.step('roles-and-users', async () => {
                await signIn(page, c.mg, {contextPath: c.path}); await page.goto(u(c.path, '/management/settings/access', 'fr_CA')); await settle(page, 1200); const o = {users: flat(await page.locator('main').innerText(), 900), usersKeys: await keys()}; await snap(page, 'a8-users', o);
                await page.getByRole('tab', {name: 'Rôles', exact: true}).click(); await page.locator('#roleGridContainer tr.gridRow').first().waitFor({timeout: T}); await settle(page); o.roles = (await page.locator('#roleGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x, 80)); await snap(page, 'a8-roles', o); return o;
            });
            await fact.step('components', async () => {
                const open = async () => { await page.goto('about:blank'); await page.goto(u(c.path, '/management/settings/workflow', 'fr_CA')); await settle(page); await topTab(page, 'submission'); await sideTab(page, 'components'); await page.locator('#genresGridContainer tr.gridRow').first().waitFor({timeout: T}); await settle(page); };
                await open(); const list = async () => (await page.locator('#genresGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x, 80)); const o = {tabs: (await page.locator('[role=tab]:visible').allInnerTexts()).map((x) => flat(x, 40)), rows: await list(), header: (await page.locator('#genresGridContainer .header a:visible').allInnerTexts()).map((x) => flat(x))}; await snap(page, 'a8-components', o);
                const row = page.locator('#genresGridContainer tr.gridRow').filter({hasText: /##/}).first(); if (!(await row.count())) return o;
                await row.locator('a.show_extras').first().click(); await sleep(500); await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Modifier', exact: true}).click(); const f = page.locator('form#genreForm').first(); await f.waitFor({timeout: T}); await settle(page, 700); o.window = await f.locator('input[name^="name["]').evaluateAll((i) => i.map((x) => `${x.name}=${x.value}`)); await snap(page, 'a8-component-window', o);
                const fr = f.locator('input[name="name[fr_CA]"]'); if (!(await fr.isVisible())) await f.locator('input[name="name[en]"]').click(); await sleep(500); await fr.fill('Instrument de recherche'); await f.getByRole('button', {name: /Sauvegarder|Enregistrer|Save/}).first().click(); await settle(page, 1200); await open(); o.renamed = await list(); await snap(page, 'a8-component-renamed', o);
                await page.locator('#genresGridContainer .header a:visible').filter({hasText: /défaut/i}).first().click(); await sleep(900); const d = page.locator('[role=dialog]:visible').last(); o.question = flat(await d.innerText().catch(() => null)); await snap(page, 'a8-components-restore-question', o); await d.getByRole('button', {name: /^(OK|Oui)$/}).first().click(); await settle(page, 1500); await open(); o.restored = await list(); await snap(page, 'a8-components-restored', o); return o;
            });
            await fact.step('typed-then-reloaded', async () => {
                await signIn(page, 'admin'); const o = {}; await page.goto(wf(c.path)); await settle(page); await topTab(page, 'submission'); await sideTab(page, 'instructions'); await formRead(page, 'instructions', {french: true}); await typeRich(page, 'authorGuidelines-control-fr_CA', 'Lignes directrices de la maison.'); o.save = await saveForm(page, 'instructions');
                const V = await open1(); o.typed = await pub(V, 'a8-typed', u(c.path, '/about/submissions', 'fr_CA')); await openLists(page, web(c.path)); o.reload = await reloadDefaults(page, ev, 'a8-reload', 'fr_CA', 'OK'); o.after = await pub(V, 'a8-reloaded', u(c.path, '/about/submissions', 'fr_CA'));
                await page.goto(wf(c.path)); await settle(page); await topTab(page, 'submission'); await sideTab(page, 'instructions'); await formRead(page, 'instructions', {french: true}); await typeRich(page, 'authorGuidelines-control-fr_CA', ''); o.emptySave = await saveForm(page, 'instructions'); o.emptied = await pub(V, 'a8-emptied', u(c.path, '/about/submissions', 'fr_CA')); await V.close(); return o;
            });
            await close();
        },

        // ------------------------------------------------------------------------------------ A8: French added later to a journal made with English alone
        async late(fact) {
            const c = await scratch('later', {}, {users: (t) => [{username: `${t}se`, roles: ['sectionEditor'], givenName: 'Sela', familyName: 'Section'}]}); const {page, ev, close} = await open1();
            await signIn(page, c.mg, {contextPath: c.path});
            await fact.step('french-added', async () => {
                await openLists(page, web(c.path)); const o = {before: await grids(page)}; o.ui = (await press(page, ev, 'late-ui', 'site', 'fr_CA', 'uiLocale')).grids; o.forms = (await press(page, ev, 'late-forms', 'site', 'fr_CA', 'formLocale')).grids;
                const comps = async (n) => { await page.goto('about:blank'); await page.goto(u(c.path, '/management/settings/workflow', 'fr_CA')); await settle(page); await topTab(page, 'submission'); await sideTab(page, 'components'); await page.locator('#genresGridContainer tr.gridRow').first().waitFor({timeout: T}); await settle(page); const r = (await page.locator('#genresGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x, 80)); await snap(page, `late-components-${n}`, r); return r; };
                o.components = await comps('added');
                await page.goto(u(c.path, '/management/settings/access', 'fr_CA')); await settle(page, 1200); await page.getByRole('tab', {name: 'Rôles', exact: true}).click(); await page.locator('#roleGridContainer tr.gridRow').first().waitFor({timeout: T}); await settle(page); o.roles = (await page.locator('#roleGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x, 80)); await snap(page, 'late-roles', o.roles);
                await comps('before-restore'); await page.locator('#genresGridContainer .header a:visible').filter({hasText: /défaut/i}).first().click(); await sleep(900); const d = page.locator('[role=dialog]:visible').last(); o.question = flat(await d.innerText().catch(() => null)); await d.getByRole('button', {name: 'OK', exact: true}).click(); await settle(page, 1500); o.restored = await comps('restored');
                const V = await open1(); o.masthead = await pub(V, 'late-masthead', u(c.path, '/about/editorialMasthead', 'fr_CA')); await V.close(); return o;
            });
            await close();
        },

        // ------------------------------------------------------------------------------------ the emails' rows; a site with one language
        async own(fact) {
            const c = await scratch('own', BOTH); const d = await scratch('other', BOTH); const o = await ownServer(app); await L.give(); L.lock.off = true;
            const b = await launch(o.app); const page = b.page; page.setDefaultTimeout(T); const ev = watch(page);
            const rows = () => { const [min, n] = sql(o.app, "select min(email_templates_default_data_id)||'|'||count(*) from email_templates_default_data where locale='fr_CA'").trim().split('|'); return {firstId: Number(min), rows: Number(n)}; };
            try {
                await fact.step('email-rows', async () => {
                    const r = {start: rows()}; const P = async (n, ...a) => { const x = await press(page, ev, `own-${n}`, ...a); r[n] = {...rows(), status: x.status, ok: x.ok, grids: x.grids, bad: x.bad, errs: x.errs}; };
                    await signIn(page, c.mg, {contextPath: c.path}); await openLists(page, web(c.path)); await P('ui-untick', 'site', 'fr_CA', 'uiLocale'); await P('ui-tick', 'site', 'fr_CA', 'uiLocale'); await P('forms-tick', 'site', 'fr_CA', 'formLocale'); await P('forms-untick', 'site', 'fr_CA', 'formLocale');
                    r.added = {...(await addRemove(page, 'fr_CA', true)), ...rows()}; await P('submissions-tick-no-metadata', 'sub', 'fr_CA', 'submissionLocale'); await P('submissions-untick', 'sub', 'fr_CA', 'submissionLocale'); await P('submissions-tick-with-metadata', 'sub', 'fr_CA', 'submissionLocale');
                    await P('primary-fr', 'site', 'fr_CA', 'contextPrimary'); await P('primary-en', 'site', 'en', 'contextPrimary');
                    // one journal's tick writes the text every journal shares
                    sql(o.app, "update email_templates_default_data set subject='CHANGED u57vk2' where locale='fr_CA' and email_key='SUBMISSION_ACK'"); const subj = () => sql(o.app, "select subject from email_templates_default_data where locale='fr_CA' and email_key='SUBMISSION_ACK'").trim(); r.changed = subj();
                    await signIn(page, d.mg, {contextPath: d.path}); await openLists(page, web(d.path)); await P('other-journal-forms-tick', 'site', 'fr_CA', 'formLocale'); r.afterOther = subj();
                    await signIn(page, 'admin'); await openLists(page, web(d.path)); const q = await reloadDefaults(page, ev, 'own-reload', 'fr_CA', 'OK'); r.reloadDefaults = {...rows(), notices: q.notices}; return r;
                });
                await fact.step('one-site-language', async () => {
                    const {SiteLanguagesList} = pages('LanguagesPages.js'); const {HostedJournalsPage} = pages('HostedJournalsPages.js'); const {setEnabled} = require(path.join(L.ROOT, 'shared/playwright/checks/issues/create-journal-one-language-script-error/lib.js')); const r = {};
                    await signIn(page, 'admin'); const site = new SiteLanguagesList(page); await site.goto(); r.disabled = await setEnabled(site, 'fr_CA', false); await settle(page, 800); ev.cut();
                    const h = new HostedJournalsPage(page, W); await h.goto(); const win = await h.openCreate(); r.languageBoxes = await win.languageBoxes.count(); r.primaryChoices = await win.primaryChoices.count(); const p = `${c.t}solo`;
                    await win.type(win.title('en'), 'Harbour solo'); await win.type(win.initials('en'), 'SOL'); await win.type(win.contactName, 'Hanna Contact'); await win.type(win.contactEmail, `${p}@mail.test`); await win.type(win.path, p); await win.country.selectOption({label: 'Canada'}); await snap(page, 'own-create-one-language', r);
                    r.status = (await win.pressSave()).status(); await page.waitForURL(/admin\/wizard\/\d+/, {timeout: T}).catch(() => {}); await settle(page); r.errors = ev.cut(); await openLists(page, web(p)); r.grids = await grids(page); await snap(page, 'own-one-language-lists', r); return r;
                });
            } finally { await b.close(); await o.close(); }
        },
    };

    try {
        for (const part of PARTS) {
            await L.take();
            const fact = (k, v) => { record(`facts-${part}`, {[k]: v}, {merge: true}); console.log(`[k2 ${app.name} ${part} ${k}]`, JSON.stringify(v).slice(0, 1500)); };
            fact.step = async (k, fn) => { const t0 = Date.now(); try { const v = await fn(); fact(k, {...(v || {}), seconds: Math.round((Date.now() - t0) / 1000)}); } catch (e) { fact(k, {FAILED: flat(e.stack || e, 900)}); } };
            try { await run[part](fact); } catch (e) { fact('FAILED', flat(e.stack || e, 900)); }
            await L.give(); await sleep(1500);
        }
    } finally { await L.give(); }
});
