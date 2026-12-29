// U29 "Review setup & review forms" on stable-3_5_0: claim check chunk K3, "Reviewer Guidance" and where its
// texts land, the anonymizing link, the languages of that form, the fixed recommendation list and the editor's
// choice (spec Fields "Reviewer Guidance", Rules 10, 11, 16 (guidance half), 17, 18, the Settings bullet "Form
// languages", the Cross-feature lines on them, register OMP2, OMP3 and the retired entries; notes td9, td10).
// Spec: lines/stable-3_5_0/docs/specs/U29-review-setup-and-review-forms.md.
//
// Run, the 3.5 fleets up (PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U29-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U29-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=form \
//       bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U29-stable-3_5_0/K3/k3.js
//
// Every part seeds journals or presses of its own and none needs another, so the parts of an app can run side by
// side, one process each (three an app is what the one-request-at-a-time probe server carries); `ops` runs PART=ops.
// Then all of it again as PROBE_RUN=s2. `publicknowledge` is only read. With no PART every part the app has runs.
//   form       Fields: the form as installed (scratch and seeded context), the words, the window, what "Save" keeps
//   leave      the form left with something unsaved: a side tab and back, a reload, the sidebar; caret in and out
//   landall, landnone, landint, landext   Rule 10: steps 1 to 3 with every text set, with none, {OMP} with the
//              internal or the external guidelines alone
//   emptied    Rule 10: the texts set and then emptied again
//   lists      OMP3 and Rule 10: lists and a quote, typed with the buttons or pasted, and how steps 2 and 3 draw them
//   linkmgr, linkroles, linkpeople, linkwin   Rule 11: the upload windows per stage and role with the box on, the
//              reviewer's, a discussion's and the author's, the instructions window's "OK" and "Cancel", then the box off
//   lang, langfr, langprim   Rule 16, td9: two form languages, one "Save", what a reviewer reads in each language,
//              the French text alone, a journal whose primary language is French
//   langgrid   Settings bullet: the second language ticked and unticked under "Forms" on "Languages"
//   recread    Rules 17, 18, td10: the reviewer's list and the editor's window, per role
//   recset     Rule 18 {OJS}: another recommendation picked, cancelled or confirmed; the reviewer's step 3 after
//   mgrflow, mgrweb, mgrrest, adminflow, adminweb, adminrest, adminsite   Rule 17, td10: every tab of the Settings
//              pages, as Journal Manager and Site Administrator, and the site's own settings
//   newctx     Fields and Rule 17 on a journal made on "Create Journal" (the reviewer's role there written with SQL)
//   omp2       OMP2's strings on "Setup", the top tabs and "Manage Emails"; OMP4's address
//   ops        the preprint server's tabs, the control
// Outputs: .reports/U29-stable-3_5_0/ccK3/<part>-<screen>-<run>-<app>.json (+ .png), the part's answers in
// `<part>-facts-<run>-<app>.json`; a stretch that stopped is a "… FAILED" fact, whatever the exit code. Helpers:
// ./lib.js, ../../U28-stable-3_5_0/K3/lib.js and ../../U28-stable-3_5_0/K2/lib.js.
const path = require('path');
const {forEachApp, loc, idle, sql, shot} = require('../../../probe');
const L = require('./lib');
const {REPO, WINDOW, SIX, flat, sleep, fact, sect, part, snap, actor, closeActor, journal, seed, asks, team, topWindow, tabsOf, openRound, rowText,
    guidance, reopen, ready, frameOf, type, caretOut, form, save, uploads, workflow, tour, summary, drawn} = L;

const GUIDE = 'Judge the method first.'; const POLICY = 'Declare any funding link.'; const INTERNAL = 'Weigh the sample size.';
const GUIDE_FR = 'Jugez la méthode en premier.'; const POLICY_FR = 'Déclarez tout financement.';

forEachApp(async (app) => {
    const isOMP = app.name === 'omp'; const parts = {};
    const boxesOf = isOMP ? ['internalReviewGuidelines', 'reviewGuidelines', 'competingInterests'] : ['reviewGuidelines', 'competingInterests'];

    /** Steps 1 to 3 as one reviewer reads them, every window opened and closed with its own "OK". */
    async function wizardRead(j, who, s, label, {locale = '', step1 = true} = {}) {
        const a = await actor(app, j.u[who], j.J); const o = {}; const at = (n) => app.url(`/index.php/${j.J}${locale ? `/${locale}` : ''}/reviewer/submission/${s.id}${n ? `?step=${n}` : ''}`);
        const windowOf = async (link, name) => {
            await link.click(); const d = a.page.locator('[role=dialog]:visible').last(); await d.waitFor({timeout: 15000}); await L.filled(d, 5);
            await snap(a.page, `${label}-${name}`); const t = await topWindow(a.page);
            await d.getByRole('button', {name: 'OK', exact: true}).click(); await d.waitFor({state: 'hidden', timeout: 10000}).catch(() => {}); await L.pastLegacyModalCleanup(a.page);
            return {headings: t.headings, buttons: t.buttons, text: t.text, closed: !(await d.isVisible().catch(() => false))};
        };
        try {
            if (step1) {
                await a.page.goto(at(0)); await idle(a.page); const x = await snap(a.page, `${label}-step1`); const f = a.page.locator('#reviewStep1Form');
                o.step1 = {
                    text: flat(await f.innerText(), 1600).replace(/^.*About Due Dates \|?/, ''), radios: await f.locator('input[type=radio]').evaluateAll((e) => e.map((r) => `${r.value}${r.checked ? ' (chosen)' : ''}${r.getClientRects().length ? '' : ' (hidden)'}: ${r.labels[0] ? r.labels[0].innerText.trim() : ''}`)),
                    statementBox: await f.locator('iframe[id^="reviewerCompetingInterests"]').evaluateAll((e) => e.some((i) => i.getClientRects().length > 0)), policyPrinted: [POLICY, POLICY_FR].filter((p) => (x.text.main || '').includes(p)),
                };
                const link = f.locator('a[id*="competingInterests" i], a').filter({hasText: /^\s*(Competing Interests|Conflits? d.intérêts?|Intérêts (concurrents|divergents))\s*$/i}).first();
                if (await link.count()) o.step1.window = await windowOf(link, 'policy');
                const has = a.page.locator('input[value="hasCompetingInterests"]');
                if (await has.count()) {
                    await has.check(); await f.locator('iframe[id^="reviewerCompetingInterests"]').first().waitFor({timeout: 5000}).catch(() => {}); o.step1.statementAfterSecond = await f.locator('iframe[id^="reviewerCompetingInterests"]').evaluateAll((e) => e.some((i) => i.getClientRects().length > 0)); await snap(a.page, `${label}-step1-may`);
                    await a.page.locator('input[value="noCompetingInterests"]').check(); await f.locator('iframe[id^="reviewerCompetingInterests"]').first().waitFor({state: 'hidden', timeout: 5000}).catch(() => {});
                }
                const box = a.page.locator('input[name="privacyConsent"]'); if (await box.count()) await box.check();
                await f.locator('button[type=submit], button.submitFormButton, button[id^=submitFormButton]').filter({visible: true}).first().click();
            } else await a.page.goto(at(2));
            const step = (n) => a.page.waitForFunction((m) => { const t = document.querySelector('[role=tab][aria-selected=true]'); return t && t.textContent.trim().startsWith(`${m}.`) && document.querySelector(`#reviewStep${m}Form`); }, n, {timeout: 45000});
            await step(2); await idle(a.page); await snap(a.page, `${label}-step2`); o.step2 = flat(await a.page.locator('#reviewStep2Form').innerText(), 900); o.step2drawn = await drawn(a.page, '#reviewStep2Form');
            await a.page.locator('#reviewStep2Form button').filter({visible: true}).last().click();
            await step(3); await idle(a.page); await snap(a.page, `${label}-step3`);
            const g = a.page.locator('#viewGuidelines a').filter({visible: true}); o.step3 = {block: flat(await a.page.locator('.section').filter({has: a.page.locator('#viewGuidelines')}).last().innerText({timeout: 2000}).catch(() => null)), link: await g.allInnerTexts()};
            if (await g.count()) {
                await g.first().click(); const d = a.page.locator('[role=dialog]:visible').last(); await d.waitFor(); await L.filled(d, 5); o.step3.drawn = await drawn(a.page, '[role=dialog]:visible');
                const t = await topWindow(a.page); await snap(a.page, `${label}-guidelines`); await d.getByRole('button', {name: 'OK', exact: true}).click(); await d.waitFor({state: 'hidden', timeout: 10000}).catch(() => {}); await L.pastLegacyModalCleanup(a.page);
                o.step3.window = {headings: t.headings, buttons: t.buttons, text: t.text, closed: !(await d.isVisible().catch(() => false))};
            }
        } catch (e) { o.FAILED = flat(e.message, 400); await snap(a.page, `${label}-failed`).catch(() => {}); }
        await closeActor(a); return o;
    }

    // =======================================================================================
    parts.form = async () => {
        const j = await journal(app, 'a', {}, ['mgr']);
        await sect('seeded context, read only', async () => { const a = await actor(app, 'manager.maya', app.contextPath); await guidance(a); await snap(a.page, 'seeded'); fact('seeded', await form(a)); await closeActor(a); });
        const a = await actor(app, j.u.mgr, j.J); const S = await guidance(a);
        await sect('as installed', async () => { await snap(a.page, 'fresh'); fact('fresh', await form(a)); fact('side tabs', await S.sideTabNames()); });
        await sect('the words', async () => {
            await loc(a.page, 'Reviewer Guidance › the words (a button)', S.guidance.anonymizeWords); await S.guidance.anonymizeWords.click();
            const d = S.guidance.instructionsWindow(); await d.waitFor(); await L.filled(d); await snap(a.page, 'words-window'); const t = await topWindow(a.page);
            fact('window', {...t, tickedWhileOpen: await S.guidance.anonymizeBox.isChecked()});
            await d.getByRole('button', {name: 'Close', exact: true}).click(); await d.waitFor({state: 'hidden', timeout: 10000}).catch(() => {}); await L.pastSlot(a); fact('after "Close"', {open: await d.isVisible().catch(() => false), ticked: await S.guidance.anonymizeBox.isChecked()});
        });
        await sect('saved', async () => {
            await type(a, 'reviewGuidelines', GUIDE); await type(a, 'competingInterests', POLICY); if (isOMP) await type(a, 'internalReviewGuidelines', INTERNAL);
            await S.guidance.anonymizeBox.check(); fact('save, the caret last in the box', await save(a, S, 'saved')); fact('same page', await form(a)); await reopen(a, S); await snap(a.page, 'reloaded'); fact('after a reload', await form(a));
            const w = S.guidance.instructionsWindow(); await S.guidance.anonymizeWords.click(); await w.waitFor(); await w.getByRole('button', {name: 'Close', exact: true}).click(); await w.waitFor({state: 'hidden'}); await L.pastSlot(a); fact('ticked box after the words', await S.guidance.anonymizeBox.isChecked());
        });
    };

    parts.leave = async () => {
        const j = await journal(app, 'b', {review: {reviewGuidelines: 'Kept text.'}}, ['mgr']); const a = await actor(app, j.u.mgr, j.J);
        const texts = async () => { const f = await form(a); return {frames: f.boxes.flatMap((b) => b.frames), ticks: f.ticks, foot: f.foot}; };
        for (const caret of ['in', 'out']) {
            await sect(`caret ${caret}`, async () => {
                const S = await guidance(a); await S.guidance.anonymizeBox.check(); await type(a, 'reviewGuidelines', 'Unsaved text.'); if (caret === 'out') await caretOut(a);
                await S.openSideTab('Setup'); await snap(a.page, `${caret}-other-tab`); await S.openSideTab('Reviewer Guidance'); await ready(a); fact(`${caret}: "Setup" and back`, await texts());
                let n = a.dialogs.length; await a.page.reload(); await idle(a.page); await S.openReviewTab(); await S.openSideTab('Reviewer Guidance'); await ready(a); await snap(a.page, `${caret}-reloaded`);
                fact(`${caret}: a reload`, {asked: a.dialogs.slice(n), ...(await texts())});
                await S.guidance.anonymizeBox.check(); await type(a, 'reviewGuidelines', 'Unsaved text.'); if (caret === 'out') await caretOut(a);
                n = a.dialogs.length; const side = a.page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('link', {name: 'Distribution', exact: true}); if (!(await side.isVisible())) await a.page.getByRole('navigation', {name: 'Site Navigation'}).getByText('Settings', {exact: true}).first().click();
                await side.click(); await a.page.waitForURL(/distribution/, {timeout: 30000}).catch(() => {}); await idle(a.page); await snap(a.page, `${caret}-left`); fact(`${caret}: the sidebar's "Distribution"`, {asked: a.dialogs.slice(n), url: a.page.url().split('index.php')[1], windows: await a.page.locator('[role=dialog]:visible').count()});
                await guidance(a); fact(`${caret}: back again`, await texts());
            });
        }
    };

    const land = async (which) => {
        const text = {reviewGuidelines: GUIDE, competingInterests: POLICY, ...(isOMP ? {internalReviewGuidelines: INTERNAL} : {})};
        const run = async (key, review) => {
            const j = await journal(app, key, {review}, ['mgr', 'au', 'rv1', 'irv']);
            const s = await seed(app, j, 'e', {reviewers: asks(j, 'invited', 'rv1')}); await sect(`${key} external`, async () => fact(`${key}: external reviewer`, await wizardRead(j, 'rv1', s, `${key}-ext`)));
            if (isOMP) { const i = await seed(app, j, 'i', {internal: true, reviewers: asks(j, 'invited', 'irv')}); await sect(`${key} internal`, async () => fact(`${key}: internal reviewer`, await wizardRead(j, 'irv', i, `${key}-int`))); }
        };
        await run(which, {all: text, none: {showEnsuringLink: false}, onlyint: {internalReviewGuidelines: INTERNAL}, onlyext: {reviewGuidelines: GUIDE}}[which]);
    };

    parts.landall = () => land('all'); parts.landnone = () => land('none'); if (isOMP) { parts.landint = () => land('onlyint'); parts.landext = () => land('onlyext'); }

    parts.emptied = async () => {
        const j = await journal(app, 'c', {review: {reviewGuidelines: GUIDE, competingInterests: POLICY, ...(isOMP ? {internalReviewGuidelines: INTERNAL} : {})}}, ['mgr', 'au', 'rv1', 'irv']);
        const s = await seed(app, j, 'c1', {reviewers: asks(j, 'invited', 'rv1')});
        await sect('emptied', async () => { const a = await actor(app, j.u.mgr, j.J); const S = await guidance(a); for (const b of boxesOf) await type(a, b, ''); fact('save', await save(a, S, 'emptied')); await reopen(a, S); fact('after a reload', await form(a)); await closeActor(a); });
        fact('stored', sql(app, `select setting_name, locale, setting_value from ${app.contextTables.settings} where ${app.contextTables.id}=${j.id} and setting_name in ('reviewGuidelines','competingInterests','internalReviewGuidelines')`));
        await sect('reviewer', async () => fact('reviewer', await wizardRead(j, 'rv1', s, 'emptied')));
    };

    parts.lists = async () => {
        const j = await journal(app, 'd', {}, ['mgr', 'au', 'rv1', 'irv']); const s = await seed(app, j, 'd1', {reviewers: asks(j, 'invited', 'rv1')});
        const i = isOMP ? await seed(app, j, 'd2', {internal: true, reviewers: asks(j, 'invited', 'irv')}) : null;
        await sect('typed and pasted', async () => {
            const a = await actor(app, j.u.mgr, j.J); const S = await guidance(a); const k = a.page.keyboard;
            const tool = async (setting, name) => { await S.guidance.form.locator('.pkpFormField').filter({has: a.page.locator(`iframe[id^="reviewerGuidance-${setting}-control"]`)}).last().getByRole('button', {name, exact: true}).click(); await L.until(() => frameOf(a, setting).contentFrame().locator('body').evaluate((b, t) => b.querySelector(t) !== null, {'Bullet list': 'ul', 'Numbered list': 'ol', Blockquote: 'blockquote'}[name]), name); };
            await type(a, 'reviewGuidelines', 'Read this first.'); await k.press('Enter'); await tool('reviewGuidelines', 'Bullet list'); await k.type('dot one'); await k.press('Enter'); await k.type('dot two'); await k.press('Enter'); await k.press('Enter');
            await tool('reviewGuidelines', 'Numbered list'); await k.type('number one'); await k.press('Enter'); await k.type('number two'); await k.press('Enter'); await k.press('Enter'); await tool('reviewGuidelines', 'Blockquote'); await k.type('a quoted line');
            const inside = (setting) => frameOf(a, setting).contentFrame().locator('body').evaluate((b) => b.innerHTML.replace(/\s+/g, ' ').slice(0, 700));
            fact('typed', await inside('reviewGuidelines'));
            await k.press('Control+a'); await k.press('Control+c');
            for (const b of boxesOf.filter((x) => x !== 'reviewGuidelines')) { await type(a, b, ''); await k.press('Control+v'); await L.until(async () => /a quoted line/.test(await inside(b)), 'the pasted text'); fact(`pasted into ${b}`, await inside(b)); }
            fact('save', await save(a, S, 'lists-saved')); await reopen(a, S); await snap(a.page, 'lists-reloaded'); for (const b of boxesOf) fact(`${b} after a reload`, await inside(b)); await closeActor(a);
        });
        await sect('external', async () => { const o = await wizardRead(j, 'rv1', s, 'lists-ext'); fact('external reviewer', o); });
        if (i) await sect('internal', async () => fact('internal reviewer', await wizardRead(j, 'irv', i, 'lists-int')));
    };

    const linkSet = async (key, on, keys) => {
        const j = await journal(app, key, {review: {showEnsuringLink: on}}); const ext = isOMP ? 'skipInternalReview' : 'sendExternalReview'; const people = () => team(j, 'se', 'fund'); const at = {};
        const make = {
            submission: () => seed(app, j, 'l1', {decisions: [], reviewRounds: [], participants: people()}), review: () => seed(app, j, 'l2', {reviewers: asks(j, 'accepted', 'rv1'), participants: people()}),
            internal: () => (isOMP ? seed(app, j, 'l3', {internal: true, reviewers: asks(j, 'accepted', 'irv'), participants: people()}) : null), revisions: () => seed(app, j, 'l4', {decisions: [isOMP ? 'sendExternalReview' : ext, 'requestRevisions'], participants: people()}),
            copyediting: () => seed(app, j, 'l5', {decisions: [ext, 'accept'], participants: [...people(), ...team(j, 'ce')]}), production: () => seed(app, j, 'l6', {decisions: [ext, 'accept', 'sendToProduction'], participants: people()}),
        };
        for (const k of keys) { const s = await make[k](); if (s) at[k] = s; }
        const sweep = async (who, which, tagName, author = false) => { const a = await actor(app, who === 'admin' ? 'admin' : j.u[who], j.J); for (const k of which.filter((x) => at[x])) await sect(`${tagName} ${who} ${k}`, async () => { await workflow(a, at[k], {author}); await snap(a.page, `${tagName}-${who}-${k}`); fact(`${tagName}: ${who}, ${k}`, await uploads(a, `${tagName}-${who}-${k}-upload`)); }); await closeActor(a); };
        return {j, at, sweep};
    };
    parts.linkmgr = async () => { const k = ['submission', 'review', 'internal', 'revisions', 'copyediting', 'production']; const {sweep} = await linkSet('l', true, k); await sweep('mgr', k, 'on'); };
    parts.linkroles = async () => { const k = ['submission', 'review', 'internal']; const {sweep} = await linkSet('m', true, k); for (const w of ['admin', 'ed', 'se', 'fund']) await sweep(w, k, 'on'); };
    parts.linkpeople = async () => {
        const {j, at, sweep} = await linkSet('p', true, ['submission', 'review', 'internal', 'revisions', 'copyediting']); await sweep('ce', ['copyediting'], 'on'); await sweep('au', ['submission', 'review', 'internal', 'revisions'], 'on', true);
        await sect('a reviewer\'s own upload', async () => { for (const [who, k] of [['rv1', 'review'], ['irv', 'internal']]) { if (!at[k] || !j.u[who]) continue; const a = await actor(app, j.u[who], j.J); await L.toStep3(a, at[k].id); await a.W.openReviewerUploadWizard(); fact(`on: ${who}, step 3`, await L.readWizard(a, `on-${who}-step3`)); await L.leaveWizard(a); await closeActor(a); } });
        await sect('a discussion\'s upload', async () => {
            const a = await actor(app, j.u.mgr, j.J); for (const k of ['submission', 'review']) {
                await workflow(a, at[k]); await a.page.getByRole('link', {name: 'Add discussion', exact: true}).filter({visible: true}).first().click(); const d = a.page.locator('[role=dialog]').filter({has: a.page.locator('form#queryForm')}).last(); const up = d.getByRole('link', {name: 'Upload File', exact: true}).first(); await up.waitFor({timeout: 30000}); await idle(a.page);
                await up.click(); fact(`on: mgr, a discussion on ${k}`, await L.readWizard(a, `on-discussion-${k}`)); await L.leaveWizard(a); await d.locator('a, button').filter({hasText: /^\s*Cancel\s*$/}).filter({visible: true}).first().click(); await d.waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); await L.pastSlot(a);
            }
            await closeActor(a);
        });
        await sect('the author\'s wizard', async () => {
            const d = await seed(app, j, 'l7', {submitted: false, decisions: [], reviewRounds: []}); const a = await actor(app, j.u.au, j.J); await a.page.goto(app.url(`/index.php/${j.J}/submission?id=${d.id}`)); await idle(a.page); const files = a.page.getByRole('heading', {name: 'Upload Files'}).filter({visible: true});
            if (!(await files.count())) { await a.page.getByRole('button', {name: 'Continue', exact: true}).click(); await files.first().waitFor({timeout: 30000}); await idle(a.page); }
            const x = await snap(a.page, 'author-wizard'); fact('author\'s wizard, "Upload Files"', {files: /Upload Files/.test(x.text.main), anonymi: /anonymi/i.test(x.text.main), h2: await a.page.locator('h2:visible').allInnerTexts()}); await closeActor(a);
        });
    };
    parts.linkwin = async () => {
        const {j, at, sweep} = await linkSet('w', true, ['submission', 'review', 'internal', 'revisions']);
        await sect('the window, "OK" and "Cancel"', async () => {
            const a = await actor(app, j.u.mgr, j.J); await workflow(a, at.submission); await a.page.getByRole('button', {name: 'Upload', exact: true}).filter({visible: true}).first().click(); await L.wizardReady(a);
            fact('pressed, "Cancel"', await L.pressLink(a, 'instructions-cancel', 'Cancel')); fact('pressed again, "OK"', await L.pressLink(a, 'instructions-ok', 'OK'));
            const S = L.wizard(a); const link = S.getByRole('link', {name: WINDOW, exact: true}).filter({visible: true}); await S.locator('select[id^="genreId"]').first().selectOption({index: 1}).catch(() => {}); await S.locator('input[type=file]').first().setInputFiles({name: 'u29k3.txt', mimeType: 'text/plain', buffer: Buffer.from('u29k3')});
            await S.getByRole('button', {name: /Change File/}).waitFor({timeout: 30000}); await snap(a.page, 'file-attached'); fact('a file attached', await link.count());
            await S.getByRole('button', {name: 'Continue', exact: true}).click(); await L.legacyTabLoaded(S, '2. Review Details'); await idle(a.page); await snap(a.page, 'step-2'); fact('step 2 of the window', await link.count()); await L.leaveWizard(a); await closeActor(a);
        });
        await sect('off', async () => { const a = await actor(app, j.u.mgr, j.J); const S = await guidance(a); await S.guidance.anonymizeBox.uncheck(); fact('unticked and saved', await save(a, S, 'off-saved')); await closeActor(a); });
        await sweep('mgr', ['submission', 'review', 'internal'], 'off'); await sweep('au', ['revisions'], 'off', true);
    };

    const two = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};
    const langHelp = (a, S) => ({french: () => S.guidance.form.locator('.pkpFormLocales').getByRole('button', {name: 'French', exact: true}), twin: () => frameOf(a, 'reviewGuidelines', 'fr_CA').waitFor({timeout: 10000})});
    parts.lang = async () => {
        const j = await journal(app, 'f', {context: two}, ['mgr', 'au', 'rv1', 'rv2', 'irv']); const s1 = await seed(app, j, 'f1', {reviewers: asks(j, 'invited', 'rv1')}); const s2 = await seed(app, j, 'f2', {reviewers: asks(j, 'invited', 'rv2')});
        const i1 = isOMP ? await seed(app, j, 'f3', {internal: true, reviewers: asks(j, 'invited', 'irv')}) : null; const a = await actor(app, j.u.mgr, j.J); let S = await guidance(a, {tab: 'Setup'}); const {french, twin} = langHelp(a, S);
        await sect('the switch', async () => {
            await snap(a.page, 'setup-two'); fact('"Setup" in two languages', {french: /French/.test(await a.page.locator('#reviewSetup').innerText()), locales: await a.page.locator('#reviewSetup .pkpFormLocales').filter({visible: true}).count()});
            await S.openSideTab('Reviewer Guidance'); await ready(a); await snap(a.page, 'two-fresh'); fact('two languages, empty', await form(a)); await french().click(); await twin(); await ready(a); await snap(a.page, 'two-french'); fact('"French" pressed', await form(a));
            await french().click(); await frameOf(a, 'reviewGuidelines', 'fr_CA').waitFor({state: 'hidden', timeout: 5000}).catch(() => {}); fact('"French" pressed again', await form(a)); await french().click(); await twin(); await ready(a);
        });
        await sect('one save', async () => {
            await type(a, 'reviewGuidelines', GUIDE); await type(a, 'reviewGuidelines', GUIDE_FR, {locale: 'fr_CA'}); await type(a, 'competingInterests', POLICY); if (isOMP) await type(a, 'internalReviewGuidelines', INTERNAL);
            fact('save', await save(a, S, 'two-saved')); fact('same page', await form(a)); await reopen(a, S); fact('after a reload, as it opens', await form(a)); await french().click(); await twin(); await ready(a); fact('after a reload, "French"', await form(a));
        });
        await sect('reviewer, both or English alone', async () => {
            fact('guidelines both, policy English: reads English', await wizardRead(j, 'rv1', s1, 'both-en', {locale: 'en'})); fact('the same: reads French', await wizardRead(j, 'rv2', s2, 'both-fr', {locale: 'fr_CA'}));
            if (i1) fact('internal English alone: reads French', await wizardRead(j, 'irv', i1, 'int-fr', {locale: 'fr_CA'}));
        });
    };
    parts.langfr = async () => {
        const j = await journal(app, 'k', {context: two}, ['mgr', 'au', 'rv1', 'rv2']); const s3 = await seed(app, j, 'f4', {reviewers: asks(j, 'invited', 'rv1')}); const s4 = await seed(app, j, 'f5', {reviewers: asks(j, 'invited', 'rv2')});
        await sect('French alone', async () => { const a = await actor(app, j.u.mgr, j.J); const S = await guidance(a); const {french, twin} = langHelp(a, S); await french().click(); await twin(); await ready(a); await type(a, 'reviewGuidelines', GUIDE_FR, {locale: 'fr_CA'}); await type(a, 'competingInterests', POLICY_FR, {locale: 'fr_CA'}); fact('save, French alone', await save(a, S, 'french-alone')); await reopen(a, S); fact('French alone, after a reload', await form(a)); await closeActor(a); });
        await sect('reviewer, French alone', async () => { fact('French alone: reads English', await wizardRead(j, 'rv1', s3, 'fr-en', {locale: 'en'})); fact('French alone: reads French', await wizardRead(j, 'rv2', s4, 'fr-fr', {locale: 'fr_CA'})); });
    };
    parts.langprim = async () => {
        const f = await journal(app, 'g', {context: {...two, primaryLocale: 'fr_CA', name: {fr_CA: 'Revue K3', en: 'K3 French'}}}, ['mgr']); let b = await actor(app, f.u.mgr, f.J);
        const open = async (ctx, locale) => { await b.page.goto(app.url(`/index.php/${ctx}/${locale}/management/settings/workflow`)); await idle(b.page); await b.page.locator('main [role=tablist]').first().getByRole('tab').nth(1).click(); await b.page.locator('main [role=tab][id="reviewerGuidance-button"]').click(); await b.page.locator('#reviewerGuidance').waitFor(); await ready(b); };
        const press = async (name) => { const n = await b.page.locator('#reviewerGuidance iframe').filter({visible: true}).count(); await b.page.locator('#reviewerGuidance .pkpFormLocales').getByRole('button', {name, exact: true}).click(); await L.until(async () => (await b.page.locator('#reviewerGuidance iframe').filter({visible: true}).count()) !== n, `${name} pressed`); await ready(b); };
        await sect('French journal, screens in English', async () => { await open(f.J, 'en'); await snap(b.page, 'french-journal'); fact('primary French, screens in English', await form(b)); await press('English'); fact('"English" pressed', await form(b)); });
        await sect('French journal, screens in French', async () => { await open(f.J, 'fr_CA'); await snap(b.page, 'french-journal-fr'); fact('primary French, screens in French', await form(b)); });
        const e = await journal(app, 'i', {context: two}, ['mgr']); const c = await actor(app, e.u.mgr, e.J); b = c;
        await sect('English journal, screens in French', async () => { await open(e.J, 'fr_CA'); await snap(b.page, 'english-journal-fr'); fact('primary English, screens in French', await form(b)); });
    };

    parts.langgrid = async () => {
        const j = await journal(app, 'h', {context: {supportedLocales: ['en', 'fr_CA']}}, ['mgr']); const a = await actor(app, j.u.mgr, j.J);
        const box = () => a.page.locator('#languageGridContainer input[type=checkbox][id*="fr_CA-formLocale"]').first();
        const grid = async () => { await a.page.goto(app.url(`/index.php/${j.J}/management/settings/website`)); await idle(a.page); await a.page.locator('#setup-button').click(); await a.page.getByRole('tab', {name: 'Languages', exact: true}).click(); await box().waitFor({timeout: 30000}); await idle(a.page); };
        for (const [n, want] of [['before', null], ['ticked', true], ['unticked', false]]) {
            await sect(n, async () => {
                await grid(); if (want !== null) { const w = a.page.waitForResponse((r) => /save-language-setting/.test(r.url()), {timeout: 15000}).catch(() => null); await box().click(); await w; await idle(a.page); await L.until(async () => (await box().isChecked()) === want, `French ${n}`); }
                const s = await snap(a.page, `grid-${n}`); fact(`${n}: columns`, await a.page.locator('#languageGridContainer th').allInnerTexts()); fact(`${n}: French under "Forms"`, {ticked: await box().isChecked(), notices: s.notices});
                await guidance(a); await snap(a.page, `guidance-${n}`); const f = await form(a); fact(`${n}: Reviewer Guidance`, {switch: f.switch, boxes: f.boxes.map((b) => b.text)});
                if (n === 'ticked') {
                    const g = a.page.locator('#reviewerGuidance .multilingualProgress').filter({visible: true}).first(); const tip = a.page.locator('.v-popper__popper--shown, [role=tooltip]').filter({visible: true});
                    fact('the count, before the pointer rests on the globe', {shown: await g.locator('span').evaluateAll((e) => e.map((q) => `${q.innerText} [${q.className}] ${Math.round(q.getBoundingClientRect().width)}px wide`)), tips: await tip.count()});
                    await g.locator('button').hover(); await tip.first().waitFor({timeout: 5000}).catch(() => {}); await snap(a.page, 'globe-pointer'); await shot(a.page, 'langgrid-globe-tip', {viewport: true}); fact('the pointer on the globe', await tip.allInnerTexts());
                    await a.page.mouse.move(5, 5); await a.page.locator('#reviewerGuidance .pkpFormLocales').getByRole('button', {name: 'French', exact: true}).click(); await frameOf(a, 'reviewGuidelines', 'fr_CA').waitFor(); await ready(a);
                    const place = () => a.page.locator('#reviewerGuidance iframe').filter({visible: true}).evaluateAll((e) => e.map((i) => { const r = i.getBoundingClientRect(); return `${i.id.replace(/^reviewerGuidance-|-control|_ifr$/g, '')} left ${Math.round(r.left)} top ${Math.round(r.top + scrollY)} width ${Math.round(r.width)}`; }));
                    fact('where the boxes stand, 1280 wide', await place()); fact('labels in view', await a.page.locator('#reviewerGuidance .pkpFormFieldLabel').filter({visible: true}).evaluateAll((e) => e.map((l) => [...l.children, l].filter((c) => !/screenReader/i.test(c.className || '') && c !== l && c.getBoundingClientRect().width > 2).map((c) => c.innerText.trim()).join(' / ') || l.innerText.trim())));
                    await a.page.setViewportSize({width: 800, height: 900}); await shot(a.page, 'langgrid-narrow'); fact('where the boxes stand, 800 wide', await place()); await a.page.setViewportSize({width: 1280, height: 900});
                }
            });
        }
    };

    const recSet = async (key, reviewers) => { const j = await journal(app, key, {context: {supportedLocales: ['en', 'fr_CA']}}); return {j, s: await seed(app, j, 'r1', {reviewers: reviewers.map(([k, status, recommendation]) => ({username: j.u[k], status, ...(recommendation && !isOMP ? {recommendation} : {})})), participants: team(j, 'se')})}; };
    const window = async (a, s, name, tagName, how) => {
        await openRound(a, s); const row = await rowText(a, name); const d = await L.readWindow(a, name, tagName, how);
        return {row, title: d.title, select: d.rec, line: (d.text.match(/Recommendation:[^|]*/) || [null])[0], word: (d.text.match(/[^|]*recommendation[^|]*/gi) || []), buttons: d.buttons};
    };
    parts.recread = async () => {
        const {j, s} = await recSet('r', [['rv1', 'invited'], ['rv2', 'completed', 'decline'], ['rv3', 'completed', 'seeComments'], ['rv4', 'accepted']]);
        await sect('the reviewer', async () => {
            const a = await actor(app, j.u.rv1, j.J); await L.toStep3(a, s.id); const x = await snap(a.page, 'step3'); const has = await a.W.recommendationSelect.count(); fact('step 3 options', has ? await a.W.recommendationOptions() : 'no list'); fact('the word on step 3', /recommendation/i.test(x.text.main)); fact('step 3 text', flat(x.text.main, 1800));
            if (has) { await a.page.goto(app.url(`/index.php/${j.J}/fr_CA/reviewer/submission/${s.id}?step=3`)); await a.page.locator('select#recommendation').waitFor({timeout: 30000}); await idle(a.page); fact('step 3 options, in French', await a.page.locator('select#recommendation option').allInnerTexts()); await a.page.goto(app.url(`/index.php/${j.J}/en/reviewer/submission/${s.id}?step=3`)); await idle(a.page); await L.editorsReady(a.page); }
            await L.typeBox(a, 'both', 'K3 comment.'); if (has) { fact('submit with "Choose One"', await L.ask(a, 'submit-none')); if (await a.W.confirmDialog().count()) { await a.W.confirmDialog().getByRole('button', {name: 'Cancel', exact: true}).click(); await a.W.confirmDialog().waitFor({state: 'hidden', timeout: 10000}); await L.pastLegacyModalCleanup(a.page); } await L.pick(a, 'Revisions Required'); }
            fact('submitted', await L.submit(a, 'submitted')); await closeActor(a);
        });
        for (const [who, name, how] of [['mgr', 'Revone', 'Read Review'], ['se', 'Revtwo', 'Read Review'], ['ed', 'Revthree', 'Read Review'], ['mgr', 'Revfour', 'Review Details']])
            await sect(`${who} reads ${name}`, async () => { const a = await actor(app, j.u[who], j.J); fact(`${who}, "${how}" of ${name}`, await window(a, s, name, `${who}-${name.toLowerCase()}`, how)); await closeActor(a); });
    };
    if (!isOMP) parts.recset = async () => {
        const {j, s} = await recSet('q', [['rv1', 'completed', 'pendingRevisions'], ['rv2', 'completed', 'decline'], ['rv3', 'completed', 'seeComments']]);
        const choose = async (a, name, label, tagName, close) => {
            await openRound(a, s); const w = await L.openWindow(a, name, 'Read Review'); const list = w.locator('select[name="recommendation"]'); await list.selectOption({label}); await snap(a.page, `${tagName}-chosen`);
            if (close) { const n = a.dialogs.length; await L.closeWindow(a, w, close); return {asked: a.dialogs.slice(n), row: await rowText(a, name)}; }
            const r = a.page.waitForResponse((q) => q.request().method() === 'POST' && /\$\$\$call\$\$\$/.test(q.url()), {timeout: 20000}).catch(() => null);
            await w.getByRole('button', {name: 'Confirm', exact: true}).click(); const q = await r; await w.waitFor({state: 'hidden', timeout: 20000}).catch(() => {}); await L.pastSlot(a); await idle(a.page); const x = await snap(a.page, `${tagName}-confirmed`);
            return {answer: q && q.status(), open: await w.isVisible().catch(() => false), notices: x.notices, row: await rowText(a, name)};
        };
        const steps = [['mgr', 'Revone', 'Decline Submission', 'Cancel', 'Read Review'], ['mgr', 'Revone', 'Accept Submission', null, 'Review Details'], ['se', 'Revtwo', 'See Comments', null, 'Review Details'], ['ed', 'Revthree', 'Choose One', null, 'Review Details']];
        for (const [n, [who, name, label, close, how]] of steps.entries()) await sect(`${who} picks "${label}"`, async () => {
            const a = await actor(app, j.u[who], j.J); fact(`${who} on ${name}: "${label}", "${close || 'Confirm'}"`, await choose(a, name, label, `${n}-${who}`, close)); fact(`${who} on ${name}, after "${label}"`, await window(a, s, name, `${n}-${who}-after`, how)); await closeActor(a);
        });
        await sect('the reviewer afterwards', async () => { for (const k of ['rv1', 'rv2', 'rv3']) { const a = await actor(app, j.u[k], j.J); await a.page.goto(app.url(`/index.php/${j.J}/en/reviewer/submission/${s.id}?step=3`)); await a.page.locator('select#recommendation').waitFor({timeout: 30000}); await idle(a.page); await snap(a.page, `${k}-after`); fact(`${k}, step 3 after`, {tabs: await tabsOf(a.page), select: await a.page.locator('select#recommendation').evaluateAll((e) => e.map((q) => `${q.selectedOptions[0] ? q.selectedOptions[0].text.trim() : null}${q.disabled ? ' (greyed)' : ''}`))}); await closeActor(a); } });
    };

    const settings = async (who, pages) => {
        const j = await journal(app, 's', {}, ['mgr']); const a = await actor(app, who === 'admin' ? 'admin' : j.u.mgr, j.J);
        for (const p of pages) await sect(`${who} ${p}`, async () => fact(`${who}: ${p}`, summary(await tour(a, p === 'site' ? '/index.php/index/admin/settings' : p === 'wizard' ? `/index.php/index/admin/wizard/${j.id}` : `/index.php/${j.J}/management/settings/${p}`, `${who}-${p}`))));
    };
    for (const who of ['mgr', 'admin']) { parts[`${who}flow`] = () => settings(who, ['workflow', 'distribution']); parts[`${who}web`] = () => settings(who, ['website']); parts[`${who}rest`] = () => settings(who, ['context', 'access']); }
    parts.adminsite = () => settings('admin', ['site', 'wizard']);

    parts.newctx = async () => {
        const j = await journal(app, 'n', {}, ['mgr', 'au', 'rv1']); const N = `${j.J}new`; const a = await actor(app, 'admin', app.contextPath);
        await sect('create', async () => {
            await a.page.goto(app.url('/index.php/index/admin/contexts')); await idle(a.page); await a.page.getByRole('link', {name: isOMP ? /Create Press/ : /Create Journal/}).first().click();
            const f = a.page.locator('form').filter({has: a.page.locator('[id^="context-name-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().waitFor({timeout: 30000}); await idle(a.page);
            await f.locator('[id="context-name-control-en"]').fill(`K3 new ${N}`); await f.locator('[id="context-acronym-control-en"]').fill('KN'); await f.locator('#context-contactName-control').fill('Carla Contact'); await f.locator('#context-contactEmail-control').fill(`${N}@mail.test`);
            const c = f.locator('#context-country-control'); if (await c.count()) await c.selectOption({label: 'Canada'}); await f.locator('#context-urlPath-control').fill(N);
            for (const q of ['input[name="supportedLocales"][value="en"]', 'input[name="primaryLocale"][value="en"]', 'input[name="enabled"]']) { const b = f.locator(q); if (!(await b.isChecked())) await b.click(); }
            const saved = a.page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: 60000}); await f.getByRole('button', {name: 'Save', exact: true}).click(); fact('created', (await saved).status()); await idle(a.page);
        });
        const T = app.contextTables; const id = sql(app, `select ${T.id} from ${T.table} where path='${N}'`).trim(); const k = {J: N, id, u: j.u, n: j.n};
        await sect('guidance there', async () => { const b = await actor(app, 'admin', N); const S = await guidance(b); await snap(b.page, 'new-guidance'); fact('new journal\'s Reviewer Guidance', await form(b)); fact('side tabs', await S.sideTabNames()); await closeActor(b); });
        await sect('the reviewer there', async () => {
            const role = (r, who) => sql(app, `insert into user_user_groups (user_group_id, user_id, date_start, masthead) select user_group_id, (select user_id from users where username='${who}'), now() - interval '1 day', 1 from user_groups where context_id=${id} and role_id=${r} order by user_group_id ${r === 4096 ? 'desc' : 'asc'} limit 1`);
            role(4096, j.u.rv1); role(65536, j.u.au); const s = await seed(app, k, 'n1', {reviewers: asks(j, 'invited', 'rv1')}); const o = await wizardRead(k, 'rv1', s, 'new'); fact('new journal, steps 1 to 3', o);
            const r = await actor(app, j.u.rv1, N); await L.toStep3(r, s.id); fact('new journal, options', (await r.W.recommendationSelect.count()) ? await r.W.recommendationOptions() : 'no list'); await closeActor(r);
        });
    };

    parts.omp2 = async () => {
        const j = await journal(app, 'o', {}, ['mgr']); const a = await actor(app, j.u.mgr, j.J);
        await sect('strings', async () => { const S = await guidance(a, {tab: 'Setup'}); await snap(a.page, 'setup'); fact('top tabs', (await S.topTabs.allInnerTexts()).map((x) => x.trim())); fact('Setup', (await a.page.locator('#reviewSetup .pkpFormField').allInnerTexts()).map((x) => flat(x, 260)).filter((x) => /Restrict File|Completion Deadline/.test(x))); });
        await sect('Manage Emails', async () => {
            const {ManageEmailsPage} = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/pages/EmailsPages.js')); const M = new ManageEmailsPage(a.page, j.J); const name = 'Review Response Overdue (Automated)';
            await a.page.goto(app.url(`/index.php/${j.J}/management/settings/manageEmails`)); await M.waitForList(); await M.search(name); await M.editButton(name).click(); await a.page.locator('[role=dialog]:visible').last().waitFor({timeout: 30000}); await L.filled(a.page.locator('[role=dialog]:visible').last()); await idle(a.page); const x = await snap(a.page, 'email'); fact('window', flat(x.text.dialog, 600));
            const edit = a.page.locator('[role=dialog]:visible').last().getByRole('button', {name: /^Edit/}).first(); if (await edit.count()) { await edit.click(); await a.page.locator('[role=dialog] [id*="subject"]').first().waitFor({timeout: 30000}); await idle(a.page); } await snap(a.page, 'email-template');
            fact('subject', await a.page.locator('[role=dialog] input[id*="subject"], [role=dialog] iframe[id*="subject"], [role=dialog] [id*="subject"]').evaluateAll((e) => e.map((q) => (q.tagName === 'IFRAME' ? q.contentDocument.body.innerText : q.value || q.innerText || '')).filter(Boolean)));
        });
        await sect('public peer-review address', async () => { const o = {}; for (const p of ['peerReviews/open/submissions/1', 'peerReviews/open/submissions/1/summary']) { const r = await a.page.request.get(app.url(`/index.php/${j.J}/api/v1/${p}`)); o[p] = `${r.status()} ${flat(await r.text(), 120)}`; } fact('addresses', o); });
    };

    parts.ops = async () => { for (const who of ['manager.maya', 'admin']) { const a = await actor(app, who, app.contextPath); fact(`${who}: Workflow Settings`, summary(await tour(a, `/index.php/${app.contextPath}/management/settings/workflow`, `${who}-workflow`))); await closeActor(a); } };

    const want = process.env.PART ? process.env.PART.split(',') : Object.keys(parts);
    for (const p of want) if (parts[p] && (app.name === 'ops') === (p === 'ops')) await part(p, parts[p]);
});
