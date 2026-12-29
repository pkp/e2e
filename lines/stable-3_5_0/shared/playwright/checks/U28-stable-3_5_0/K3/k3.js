// U28 "Reviewer's review" on stable-3_5_0: claim check chunk K3, step 3 without a review form, saving and
// submitting (spec Actors "Write, save and submit the review" and "Use the Review Discussions list", Fields
// step 3 "For author and editor", "For editor", "Recommendation", Rules 12, 13, 18, Side effects "Submitting"
// to "Saving for later", the Settings bullet "The recommendations", the Cross-feature lines on a changed
// password and an ended session, register A4, A7, A15, A25; notes td5, td7-td10, td17-td20).
// Spec: lines/stable-3_5_0/docs/specs/U28-reviewers-review.md.
//
// Run, the 3.5 fleets up (PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U28-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U28-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 \
//       PART=first,newjournal,save,form,goback,empty bin/app-lock.sh shared ojs -- node bin/probe.js ojs \
//       lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K3/k3.js
//
// then PART=viewed,leave,disc,lang and PART=chain,disabled,disablededitor,session,password, then omp the same way, and all of
// it again as PROBE_RUN=s2 (every fact is read twice, each run on scratch journals or presses of its own;
// `publicknowledge` and the roster are only read). With no PART every part runs, in this order:
//   first       Rule 12, td7, td8: step 3 with everything on and with nothing on, the list's options, "Go Back"
//   newjournal  td8 on a journal made on "Create Journal" (the reviewer's role there written with SQL)
//   save        Rule 13, A4, td9: the editor's window at four moments, saving, emptying, submitting an emptied text
//   form        td9 and Rule 18 on a review form
//   goback      "Go Back" with a changed review-form answer, and the tab as control
//   empty       Rule 13, A7, Fields rows 1-3: the submits with nothing, a file alone, a text alone; the wizard after
//   viewed      td10: the editor's window opened, or not, before the submit
//   leave       Rule 18, A15, td18: every way out of step 3 with something unsaved
//   disc        td5: the "Review Discussions" list on steps 3 and 4
//   lang        td19: a submit in English and one in French
//   chain       Side effects "Submitting" on a submission that came in through the wizard; the one-click link
//   disabled    A25, td20: an assigned editor's account disabled, and the control
//   disablededitor  A25 with the Editor's account disabled instead of the Section Editor's
//   session     td17: the session ended on the server, "Keep me logged in" ticked and not
//   password    the password changed in another browser
// Outputs: .reports/U28-stable-3_5_0/ccK3/<part>-<screen>-<run>-<app>.json (+ .png) and the part's answers in
// `<part>-facts-<run>-<app>.json`; a stretch that stopped is a "… FAILED" fact, whatever the exit code. Needs
// Mailpit. Helpers: ./lib.js, ../K2/lib.js, ../../U37-stable-3_5_0/W1/lib.js (the discussions list) and
// ../../U03-stable-3_5_0/K4/lib.js (the Password tab).
const path = require('path');
const {forEachApp, loc, note, idle, signIn} = require('../../../probe');
const L = require('./lib');
const {P, REPO, flat, sleep, fact, sect, part, snap, actor, closeActor, journal, seed, tabsOf, topWindow, openRound, rowOf, rowText, rowMenu,
    activityLog, mailTo, toStep3, reopen3, typeBox, caretOut, boxes, pick, marks, save, ask, ok, submit, readWindow, stored, tasks, raw, sql, openPage} = L;

const ALL = ['first', 'newjournal', 'save', 'form', 'goback', 'empty', 'viewed', 'leave', 'disc', 'lang', 'chain', 'disabled', 'disablededitor', 'session', 'password'];
const brief = (m) => ({subject: m.subject, from: m.from && `${m.from.Name} <${m.from.Address}>`, to: m.to, text: m.text.slice(0, 900)});
const QUESTION = /data on this form has changed/;

forEachApp(async (app) => {
    const isOMP = app.name === 'omp';
    const parts = {};
    const PRIV = isOMP ? 'For editor only' : 'For editor';
    const team = (j, ...ks) => ks.filter((k) => j.u[k]).map((k) => ({username: j.u[k], role: {ed: 'editor', fund: 'funding', ge: 'guestEditor'}[k] || 'sectionEditor'}));
    const asks = (j, status, ...ks) => ks.map((k) => ({username: j.u[k], status}));
    const mailsTo = (j, k, s, since, subject) => mailTo(app, k === 'contact' ? j.contact : `${j.u[k]}@mail.test`, {contains: s.tag, since}).then((ms) => ms.filter((m) => !subject || m.subject.includes(subject)));

    /** Step 3 as data: every visible line and control in document order, with its place on the page. */
    const layout = (page) => page.locator('#reviewStep3Form').evaluate((f) => {
        const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const t = (e) => (e.innerText || e.value || '').trim().replace(/\s+/g, ' ');
        return [...f.querySelectorAll('h3, h4, label, .label, .description, .sub_label, p, select, iframe, button, a, td, th, legend')].filter(vis).map((e) => {
            const r = e.getBoundingClientRect();
            return `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? `.${e.className.split(/\s+/)[0]}` : ''} "${(e.tagName === 'SELECT' ? e.selectedOptions[0].text : e.tagName === 'IFRAME' ? e.id.replace(/-.*/, '') : t(e)).slice(0, 170)}" @${Math.round(r.left)},${Math.round(r.top + scrollY)}`;
        }).filter((x) => !/ "" @/.test(x));
    });
    const between = (s) => { const m = flat(s, 9000).match(/\| (Review \| Enter.*?)\| Reviewer Files/); return m ? m[1] : null; };
    const options = (a) => a.W.recommendationSelect.count().then((c) => (c ? a.W.recommendationOptions() : 'no list'));
    const sideTabs = async (j, k = 'mgr') => {
        const a = await actor(app, j.u[k] || k, j.J); const S = new L.ReviewSettingsPage(a.page, j.J);
        await S.goto('Setup'); await idle(a.page); const names = await S.sideTabNames(); const out = {names};
        for (const x of names) { await S.sideTab(x).click(); await sleep(900); await idle(a.page); const s = await snap(a.page, `settings-${j.J.slice(-4)}-${x.toLowerCase().replace(/\W+/g, '-')}`); out[x] = /recommendation/i.test(s.text.main); }
        out.top = (await S.topTabs.allInnerTexts()).map((x) => x.trim());
        await closeActor(a); return out;
    };

    // =======================================================================================
    parts.first = async () => {
        const j = await journal(app, 'a', ['mgr', 'se', 'au', 'rv1'], {review: {restrictReviewerFileAccess: true, reviewGuidelines: 'K3 guidelines text.', ...(isOMP ? {internalReviewGuidelines: 'K3 internal text.'} : {})}});
        const plain = await journal(app, 'b', ['mgr', 'se', 'au', 'rv1']);
        const s = await seed(app, j, 'a1', {reviewers: asks(j, 'invited', 'rv1'), files: [{file: 'article.pdf'}], participants: team(j, 'se')});
        const p = await seed(app, plain, 'b1', {reviewers: asks(plain, 'invited', 'rv1'), participants: team(plain, 'se')});
        await sect('everything on', async () => {
            const a = await actor(app, j.u.rv1, j.J); await toStep3(a, s.id);
            const x = await snap(a.page, 'step3-all-on'); fact('text', flat(x.text.main, 4000)); fact('layout', await layout(a.page));
            fact('review files, restricted', (await a.W.reviewFilesGrid(3).locator('tr.gridRow').allInnerTexts()).map((y) => flat(y)));
            fact('options', await options(a)); fact('"Recommendation" anywhere', /recommendation/i.test(x.text.main));
            for (const [k, l] of [['step 3 form', a.W.step3Form], ['recommendation', a.W.recommendationSelect], ['reviewer files', a.W.reviewerFilesGrid], ['discussions', a.page.locator('#queriesGrid')], ['save', a.W.saveForLaterButton], ['submit', a.W.submitReviewButton]]) await loc(a.page, `step 3 › ${k}`, l);
            fact('required marks', await a.page.locator('#reviewStep3Form .req').evaluateAll((e) => e.filter((q) => q.getClientRects().length).map((q) => (q.parentElement.innerText || '').trim().slice(0, 80))));
            const g = await a.W.openGuidelines(); await snap(a.page, 'guidelines-dialog'); fact('guidelines dialog', await topWindow(a.page));
            await a.W.closeDialog(g);
            await a.W.reviewerFilesGrid.locator('a.pkp_linkaction_search').click(); await sleep(900); await snap(a.page, 'reviewer-files-search');
            fact('"Search" over Reviewer Files', await a.W.reviewerFilesGrid.locator('input:visible, select:visible, button:visible').evaluateAll((e) => e.map((q) => `${q.tagName} ${q.name || ''} ${q.innerText || q.value || ''}`.trim())));
            await a.W.goBackLink.click(); await a.page.waitForLoadState('load'); await a.W.expectOpen(); await a.W.expectStep(2); fact('after "Go Back"', {url: a.page.url().split('index.php')[1], tabs: await tabsOf(a.page), dialogs: a.dialogs});
        });
        await sect('nothing on', async () => {
            const a = await actor(app, plain.u.rv1, plain.J); await toStep3(a, p.id);
            const x = await snap(a.page, 'step3-plain'); fact('plain text', flat(x.text.main, 4000)); fact('plain, "Review" to "Upload"', between(x.text.main));
            fact('plain options', await options(a)); fact('plain guidelines link', await a.W.guidelinesLink.count());
            const mce = a.page.locator('#reviewStep3Form .tox-tinymce'); fact('editor bars', await mce.evaluateAll((e) => e.map((q) => [...q.querySelectorAll('.tox-toolbar button, .tox-toolbar__primary button')].map((b) => b.getAttribute('aria-label') || b.title))));
        });
        await sect('settings side tabs', async () => { fact('side tabs, journal A', await sideTabs(j)); fact('side tabs, journal B', await sideTabs(plain)); });
    };

    // =======================================================================================
    parts.newjournal = async () => {
        const j = await journal(app, 'n', ['mgr', 'au', 'rv1']); const N = `${j.J}new`;
        const a = await actor(app, 'admin', 'publicknowledge');
        await sect('create', async () => {
            await a.page.goto(app.url('/index.php/index/admin/contexts')); await idle(a.page);
            await a.page.getByRole('link', {name: isOMP ? /Create Press/ : /Create Journal/}).first().click();
            const f = a.page.locator('form').filter({has: a.page.locator('[id^="context-name-control"]')}).first();
            await f.locator('[id^="context-name-control"]').first().waitFor({timeout: 30000}); await idle(a.page); await sleep(1500);
            await f.locator('[id="context-name-control-en"]').fill(`K3 new ${N}`); await f.locator('[id="context-acronym-control-en"]').fill('KN');
            await f.locator('#context-contactName-control').fill('Carla Contact'); await f.locator('#context-contactEmail-control').fill(`${N}@mail.test`);
            const c = f.locator('#context-country-control'); if (await c.count()) await c.selectOption({label: 'Canada'});
            await f.locator('#context-urlPath-control').fill(N);
            for (const q of ['input[name="supportedLocales"][value="en"]', 'input[name="primaryLocale"][value="en"]', 'input[name="enabled"]']) { const b = f.locator(q); if (!(await b.isChecked())) await b.click(); }
            const saved = a.page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: 60000});
            await f.getByRole('button', {name: 'Save', exact: true}).click(); fact('created', (await saved).status()); await idle(a.page);
        });
        const T = app.contextTables; const id = sql(app, `select ${T.id} from ${T.table} where path='${N}'`).trim();
        await sect('the reviewer there', async () => {
            const role = (r, who) => sql(app, `insert into user_user_groups (user_group_id, user_id, date_start, masthead) select user_group_id, (select user_id from users where username='${who}'), now() - interval '1 day', 1 from user_groups where context_id=${id} and role_id=${r} order by user_group_id ${r === 4096 ? 'desc' : 'asc'} limit 1`);
            role(4096, j.u.rv1); role(65536, j.u.au); role(16, j.u.mgr);
            const k = {J: N, id, u: j.u, n: j.n};
            const s = await seed(app, k, 'n1', {reviewers: asks(j, 'invited', 'rv1')});
            fact('submission', s.id);
            const r = await actor(app, j.u.rv1, N); await toStep3(r, s.id); const x = await snap(r.page, 'step3-new'); fact('options', await options(r)); fact('"Review" to "Upload"', between(x.text.main));
            fact('text', flat(x.text.main, 3000));
        });
        await sect('settings there', async () => fact('side tabs, new journal', await sideTabs({J: N, u: j.u})));
    };

    // =======================================================================================
    parts.save = async () => {
        const j = await journal(app, 'c', ['mgr', 'ed', 'se', 'au', 'rv1', 'rv2'], {review: {competingInterests: 'K3 policy.'}});
        const c1 = await seed(app, j, 'c1', {reviewers: asks(j, 'invited', 'rv1'), participants: team(j, 'se')});
        const c2 = await seed(app, j, 'c2', {reviewers: asks(j, 'invited', 'rv1'), participants: team(j, 'se')});
        const c3 = await seed(app, j, 'c3', {reviewers: asks(j, 'invited', 'rv1'), participants: team(j, 'se')});
        const since = new Date(Date.now() - 2000);
        const rv = await actor(app, j.u.rv1, j.J); const se = await actor(app, j.u.se, j.J);
        const look = async (label, how) => { await openRound(se, c1); fact(`${label} row`, await rowText(se, 'Revone')); fact(`${label} window`, await readWindow(se, 'Revone', label, how)); };
        await sect('accepted with a statement', async () => {
            await toStep3(rv, c1.id, {before: async () => { await rv.W.hasCompetingInterestsRadio.check(); await rv.W.typeInto(rv.W.competingInterestsBody, 'K3 statement.'); }});
            await look('w0-accepted');
        });
        await sect('typed and uploaded, not saved', async () => {
            await typeBox(rv, 'both', 'K3 unsaved both.'); await typeBox(rv, 'private', 'K3 unsaved private.'); await caretOut(rv);
            await rv.W.uploadReviewerFile('k3-draft.txt'); await pick(rv, 'Revisions Required');
            fact('on screen', await boxes(rv)); await snap(rv.page, 'typed-unsaved');
            await look('w1-typed');
            await rv.page.goto(app.url(`/index.php/${j.J}/dashboard/reviewAssignments`)); await idle(rv.page); fact('asked on leaving', rv.dialogs.splice(0));
            await look('w1b-left'); await reopen3(rv, c1.id); fact('back on step 3', {...(await boxes(rv)), files: await rv.W.reviewerFileRows().allInnerTexts().then((x) => x.map((y) => flat(y)))});
        });
        await sect('saved', async () => {
            await typeBox(rv, 'both', 'K3 saved both.'); await typeBox(rv, 'private', 'K3 saved private.'); await pick(rv, 'Revisions Required');
            fact('save', await save(rv, 'saved')); await look('w2-saved');
            await rv.page.reload(); await rv.W.expectOpen(); fact('reload lands on', await tabsOf(rv.page)); await reopen3(rv, c1.id); fact('after a reload', await boxes(rv));
        });
        if (!isOMP) await sect('back to "Choose One"', async () => {
            await pick(rv, 'Choose One'); fact('save Choose One', await save(rv, 'saved-chooseone')); await reopen3(rv, c1.id); fact('Choose One after a reload', await boxes(rv));
            await look('w3-chooseone'); await reopen3(rv, c1.id); await pick(rv, 'Decline Submission'); await save(rv, 'saved-decline'); await look('w4-decline');
        });
        await sect('submitted', async () => {
            await reopen3(rv, c1.id); await pick(rv, 'Decline Submission'); fact('submit', await submit(rv, 'submitted'));
            await look('w5-submitted-menu'); await look('w5-submitted-read', 'Read Review');
        });
        // c2: the editor never opens the window; saving mails nobody, logs nothing; both boxes emptied (A4)
        await sect('quiet save', async () => {
            await toStep3(rv, c2.id); await openRound(se, c2);
            const log0 = await activityLog(se, 'c2-log-before'); const t0 = await tasks(se, 'c2-tasks-before'); const from = new Date();
            await reopen3(rv, c2.id); await typeBox(rv, 'both', 'WITHDRAWN both text.'); await typeBox(rv, 'private', 'WITHDRAWN private text.'); await pick(rv, 'See Comments');
            fact('c2 save', await save(rv, 'c2-saved')); await openRound(se, c2); fact('c2 row', await rowText(se, 'Revone')); const log1 = await activityLog(se, 'c2-log-after');
            fact('c2 log grew by', log1.filter((x) => !log0.includes(x))); fact('c2 tasks', {before: t0, after: await tasks(se, 'c2-tasks-after')});
            fact('c2 mail after the save', {se: (await mailsTo(j, 'se', c2, from)).length, contact: (await mailsTo(j, 'contact', c2, from)).length, rv1: (await mailsTo(j, 'rv1', c2, from)).length});
        });
        await sect('emptied', async () => {
            await reopen3(rv, c2.id); await typeBox(rv, 'both', '', {replace: true}); await typeBox(rv, 'private', '', {replace: true});
            fact('emptied save', await save(rv, 'c2-emptied')); fact('stored', stored(app, c2.id, j.u.rv1)); await reopen3(rv, c2.id); fact('emptied, after a reload', await boxes(rv)); await snap(rv.page, 'c2-emptied-reload');
            await typeBox(rv, 'both', '', {replace: true}); await typeBox(rv, 'private', '', {replace: true}); await pick(rv, 'See Comments'); fact('boxes at the submit', await boxes(rv));
            fact('emptied submit', await submit(rv, 'c2-submitted')); await openRound(se, c2); fact('c2 row after', await rowText(se, 'Revone')); fact('c2 window', await readWindow(se, 'Revone', 'c2-read', 'Read Review'));
            fact('mail control', (await mailsTo(j, 'se', c2, since, 'Review complete')).map(brief)); await reopen3(rv, c2.id); fact('submitted, step 3', await boxes(rv));
        });
        await sect('what the author would be sent', async () => {
            const wf = new P.WorkflowPage(se.page, j.J); const D = new P.DecisionPage(se.page);
            for (const [name, go] of [['Request Revisions', () => wf.clickRequestRevisions()], ['Decline Submission', () => wf.decisionButton('Decline Submission').click()]]) {
                await openRound(se, c2); await go(); await se.page.waitForURL(/decision\/record/, {timeout: 45000}); await D.awaitComposerLoaded(); await idle(se.page); await sleep(2500);
                const s = await snap(se.page, `decision-${name.split(' ')[0].toLowerCase()}`);
                fact(`${name} email`, {h1: await se.page.locator('h1').first().innerText(), step: flat(s.text.main, 500), body: flat(await se.page.locator('iframe[id$="_ifr"]').first().contentFrame().locator('body').innerText().catch((e) => e.message), 6000)});
            }
        });
        await sect('one box emptied', async () => {
            await toStep3(rv, c3.id); await typeBox(rv, 'both', 'c3 both.'); await typeBox(rv, 'private', 'c3 private.'); await save(rv, 'c3-saved');
            await typeBox(rv, 'both', 'c3 NEW both.', {replace: true}); await typeBox(rv, 'private', '', {replace: true}); fact('c3 save', (await save(rv, 'c3-one-emptied')).boxes); await reopen3(rv, c3.id); fact('c3 after a reload', await boxes(rv));
            await typeBox(rv, 'private', ' ', {replace: true}); await save(rv, 'c3-space'); await reopen3(rv, c3.id); fact('c3, a space saved instead', await boxes(rv));
        });
    };

    // =======================================================================================
    parts.form = async () => {
        const j = await journal(app, 'f', ['mgr', 'se', 'au', 'rv1'], {review: {competingInterests: 'K3 policy.'}, reviewForms: [{title: 'K3 form', description: 'K3 description.', elements: [{question: 'Line question', type: 'textfield'}, {question: 'Radio question', type: 'radiobuttons', options: ['Yes', 'No']}, {question: 'Long question', type: 'textarea'}]}]});
        const s = await seed(app, j, 'f1', {reviewers: [{username: j.u.rv1, status: 'accepted', reviewForm: 'K3 form'}], participants: team(j, 'se')});
        const rv = await actor(app, j.u.rv1, j.J); const se = await actor(app, j.u.se, j.J);
        const look = async (label, how) => { await openRound(se, s); fact(`${label} row`, await rowText(se, 'Revone')); fact(`${label} window`, await readWindow(se, 'Revone', label, how)); };
        const line = () => rv.W.formTextField.first(); const val = async () => ({line: await line().inputValue(), yes: await rv.W.formRadio('Yes').isChecked(), long: await rv.page.locator('#reviewStep3Form textarea[name^="reviewFormResponses"]').first().inputValue(), rec: (await boxes(rv).catch(() => ({}))).rec});
        await sect('form, before', async () => { await toStep3(rv, s.id, {form: true}); await snap(rv.page, 'step3'); await look('w0'); });
        await sect('form, a tab pressed', async () => {
            for (const caret of ['in', 'out']) for (const answer of ['dismiss', 'accept']) {
                await reopen3(rv, s.id, {form: true}); rv.dialogs.length = 0; rv.answer = answer; await line().click(); await rv.page.keyboard.type(`typed ${caret} ${answer}`); if (caret === 'out') await caretOut(rv);
                await rv.W.tab(2).click(); await sleep(2500); const o = {dialogs: rv.dialogs.splice(0), tabs: await tabsOf(rv.page)};
                if (answer === 'dismiss') o.kept = await val(); else { await rv.W.tab(3).click(); await rv.W.expectStep(3); await idle(rv.page); o.back = await val(); }
                rv.answer = 'accept'; fact(`form tab, caret ${caret}, ${answer}`, o);
            }
        });
        await sect('form, a choice and the address bar', async () => {
            await reopen3(rv, s.id, {form: true}); rv.dialogs.length = 0; await rv.W.formRadio('Yes').check(); await rv.page.goto(app.url(`/index.php/${j.J}/dashboard/reviewAssignments`)); await idle(rv.page);
            const d = rv.dialogs.splice(0); await reopen3(rv, s.id, {form: true}); fact('form address bar', {dialogs: d, back: await val()});
        });
        await sect('form, saved', async () => {
            await line().click(); await rv.page.keyboard.type('SAVED line'); await rv.W.formRadio('No').check(); await pick(rv, 'Accept Submission'); await caretOut(rv); await rv.W.saveForLaterButton.click(); await sleep(1500); fact('form save', await marks(rv.page));
            await look('w1-saved'); await line().click(); await rv.page.keyboard.press('Control+a'); await rv.page.keyboard.type('changed'); await caretOut(rv);
            rv.dialogs.length = 0; await rv.W.tab(1).click(); await sleep(2500); const o = {dialogs: rv.dialogs.splice(0), tabs: await tabsOf(rv.page)}; await rv.W.tab(3).click(); await rv.W.expectStep(3); await idle(rv.page); fact('form, saved then changed, a tab', {...o, back: await val()});
        });
        await sect('form, submitted', async () => { await reopen3(rv, s.id, {form: true}); await pick(rv, 'Accept Submission'); fact('form submit', await submit(rv, 'submitted')); await look('w2-submitted', 'Read Review'); });
    };

    // =======================================================================================
    // "Go Back" with a changed review-form answer (the same press with text or a recommendation: part leave).
    parts.goback = async () => {
        const j = await journal(app, 'k', ['mgr', 'se', 'au', 'rv1'], {reviewForms: [{title: 'K3 form', elements: [{question: 'Line question', type: 'textfield'}, {question: 'Radio question', type: 'radiobuttons', options: ['Yes', 'No']}]}]});
        const s = await seed(app, j, 'k1', {reviewers: [{username: j.u.rv1, status: 'accepted', reviewForm: 'K3 form'}], participants: team(j, 'se')}); const rv = await actor(app, j.u.rv1, j.J); await toStep3(rv, s.id, {form: true});
        for (const what of ['typed', 'chosen', 'tab control']) await sect(`"Go Back", ${what}`, async () => {
            await reopen3(rv, s.id, {form: true}); rv.dialogs.length = 0; if (what === 'typed') { await rv.W.formTextField.first().click(); await rv.page.keyboard.type('typed'); await caretOut(rv); } else await rv.W.formRadio('Yes').check();
            if (what === 'tab control') await rv.W.tab(2).click(); else await rv.W.goBackLink.click({noWaitAfter: true}); await sleep(3500); const o = {dialogs: rv.dialogs.splice(0), url: rv.page.url().split('index.php')[1], tabs: await tabsOf(rv.page)};
            await reopen3(rv, s.id, {form: true}); fact(`go back, ${what}`, {...o, back: {line: await rv.W.formTextField.first().inputValue(), yes: await rv.W.formRadio('Yes').isChecked()}});
        });
    };

    // =======================================================================================
    parts.empty = async () => {
        const j = await journal(app, 'e', ['mgr', 'se', 'au', 'rv1']);
        const mk = (k) => seed(app, j, k, {reviewers: asks(j, 'accepted', 'rv1'), participants: team(j, 'se')});
        const e1 = await mk('e1'); const e2 = await mk('e2'); const e3 = await mk('e3'); const since = new Date(Date.now() - 2000);
        const rv = await actor(app, j.u.rv1, j.J); const se = await actor(app, j.u.se, j.J);
        await sect('nothing at all', async () => {
            await toStep3(rv, e1.id); fact('asked', await ask(rv, 'e1-question'));
            await rv.W.answerSubmitConfirm('Cancel'); await sleep(600); fact('after "Cancel"', {tabs: await tabsOf(rv.page), ...(await boxes(rv)), ...(await marks(rv.page))});
            const q = await ask(rv); fact('asked again', q); const r = await ok(rv, 'e1-after-ok'); fact('after "OK"', r);
            if (!isOMP) {
                await sleep(6000); fact('6 s later', await marks(rv.page)); fact('second press', await ask(rv)); fact('second "OK"', await ok(rv, 'e1-second-ok'));
                await pick(rv, 'See Comments'); await sleep(600); fact('chosen', await marks(rv.page)); fact('submit with a choice', await submit(rv, 'e1-submitted'));
            }
            const s4 = await snap(rv.page, 'e1-step4'); fact('step 4', {text: flat(await rv.W.tabPanel(4).innerText(), 900), headings: await rv.W.tabPanel(4).locator('h1,h2,h3,h4').allInnerTexts(), title: s4.title, dialogs: rv.dialogs});
            await openRound(se, e1); fact('row', await rowText(se, 'Revone')); fact('window', await readWindow(se, 'Revone', 'e1-read', 'Read Review')); fact('mail', (await mailsTo(j, 'se', e1, since, 'Review complete')).map(brief));
        });
        await sect('a file alone', async () => { await toStep3(rv, e2.id); await rv.W.uploadReviewerFile('k3-only.txt'); await pick(rv, 'Accept Submission'); fact('file alone', await submit(rv, 'e2-submitted')); await openRound(se, e2); fact('file alone, window', await readWindow(se, 'Revone', 'e2-read', 'Read Review')); });
        await sect('a text alone', async () => {
            await toStep3(rv, e3.id); await typeBox(rv, 'both', 'e3 text.'); fact('text alone', await submit(rv, 'e3-text-alone'));
            if (!isOMP) { fact('text alone, stored after the refusal', stored(app, e3.id, j.u.rv1)); await pick(rv, 'Accept Submission'); fact('text and a choice', await submit(rv, 'e3-submitted')); }
        });
        await sect('the submitted wizard', async () => {
            const out = {}; rv.dialogs.length = 0;
            await rv.L.goto('all'); fact('list row', flat(await rv.L.row(e2.tag).innerText())); await rv.L.openWizard(rv.L.row(e2.tag), 'View'); await rv.W.expectOpen(); await rv.W.expectStep(4); fact('"View" lands on', await tabsOf(rv.page));
            const buttons = (n) => rv.W.tabPanel(n).locator('button').evaluateAll((e) => e.filter((x) => x.getClientRects().length && x.innerText.trim()).map((x) => `${x.innerText.trim()}${x.disabled ? ' (disabled)' : ''}`));
            for (const n of [1, 2, 3, 4]) { await rv.W.tab(n).click(); await rv.W.expectStep(n); await idle(rv.page); await sleep(1200); await snap(rv.page, `after-step${n}`); out[n] = {tabs: await tabsOf(rv.page), buttons: await buttons(n)}; }
            fact('four tabs after', out); await reopen3(rv, e2.id); fact('step 3 opened after', {boxes: await boxes(rv), upload: await rv.W.uploadFileLink.count(), rows: (await rv.W.reviewerFileRows().allInnerTexts()).map((x) => flat(x))});
            await typeBox(rv, 'both', 'TYPED AFTER.'); await typeBox(rv, 'private', 'TYPED AFTER private.'); await pick(rv, 'Decline Submission'); fact('typed after', {boxes: await boxes(rv), ...(await marks(rv.page)), recDisabled: isOMP ? null : await rv.W.recommendationSelect.isDisabled()}); await snap(rv.page, 'typed-after');
            await rv.page.goto(app.url(`/index.php/${j.J}/dashboard/reviewAssignments`)); await idle(rv.page); fact('asked on leaving it', rv.dialogs.splice(0)); await reopen3(rv, e2.id); fact('typed after, reopened', await boxes(rv));
            const row = rv.W.reviewerFileRow('k3-only.txt'); const c = await rv.W.reviewerFileActions(row); fact('file actions', (await c.getByRole('link').allInnerTexts()).map((x) => x.trim()));
            await c.getByRole('link', {name: 'Edit', exact: true}).click(); const w = rv.page.getByRole('dialog').filter({has: rv.page.locator('input[name^="name"]')}).last(); await w.locator('input[name^="name"]').first().waitFor({timeout: 30000}); await L.waitForLegacyFormSettled(rv.page, w); await snap(rv.page, 'edit-a-file'); fact('"Edit" window', await topWindow(rv.page));
            await w.locator('input[name^="name"]').first().fill('k3-renamed.txt'); await w.getByRole('button', {name: 'Save', exact: true}).click(); await w.waitFor({state: 'hidden', timeout: 30000}).catch(() => fact('edit window still open', true)); await idle(rv.page); await sleep(800);
            fact('renamed, at once', (await rv.W.reviewerFileRows().allInnerTexts()).map((x) => flat(x))); await reopen3(rv, e2.id); fact('renamed, after a reload', (await rv.W.reviewerFileRows().allInnerTexts()).map((x) => flat(x)));
            await openRound(se, e2); fact('renamed, the editor', (await readWindow(se, 'Revone', 'e2-renamed', 'Read Review')).files);
        });
    };

    // =======================================================================================
    parts.viewed = async () => {
        const j = await journal(app, 'v', ['mgr', 'se', 'au', 'rv1']);
        const rv = await actor(app, j.u.rv1, j.J); const se = await actor(app, j.u.se, j.J);
        for (const [k, how] of [['v1', 'Cancel'], ['v2', 'Close'], ['v3', null]]) await sect(`window ${how || 'never opened'}`, async () => {
            const s = await seed(app, j, k, {reviewers: asks(j, 'accepted', 'rv1'), participants: team(j, 'se')});
            await openRound(se, s); const o = {before: await rowText(se, 'Revone')};
            if (how) { await readWindow(se, 'Revone', `${k}-window`, 'Review Details', how); o.afterWindow = await rowText(se, 'Revone'); await openRound(se, s); o.reloaded = await rowText(se, 'Revone'); }
            const box0 = flat(await se.page.locator('[role=dialog]').last().innerText(), 60000).match(/(Awaiting responses[^|]*|Waiting for[^|]*|New reviews[^|]*|Reviews? [^|]*submitted[^|]*)\|/i);
            const status = async () => flat(await se.page.locator('div.border').filter({has: se.page.getByRole('heading')}).first().innerText().catch(() => ''), 400);
            o.box = await status(); o.boxMatch = box0 && box0[1]; await toStep3(rv, s.id); await typeBox(rv, 'both', `${k} text.`); await pick(rv, 'Accept Submission'); o.submit = (await submit(rv, `${k}-submitted`)).tabs;
            await openRound(se, s); await snap(se.page, `${k}-row-after`); o.after = await rowText(se, 'Revone'); o.cells = (await rowOf(se, 'Revone').locator('td, th').allInnerTexts()).map((x) => flat(x)); o.buttons = (await rowOf(se, 'Revone').getByRole('button').allInnerTexts()).map((x) => flat(x)); o.menu = await rowMenu(se, 'Revone'); o.boxAfter = await status();
            await readWindow(se, 'Revone', `${k}-read`, 'Read Review'); await openRound(se, s); o.afterReading = await rowText(se, 'Revone'); fact(`${k} (${how || 'never opened'})`, o);
        });
    };

    // =======================================================================================
    parts.leave = async () => {
        const j = await journal(app, 'l', ['mgr', 'se', 'au', 'rv1']);
        const s = await seed(app, j, 'l1', {reviewers: asks(j, 'accepted', 'rv1'), participants: team(j, 'se')});
        const rv = await actor(app, j.u.rv1, j.J); const LIST = app.url(`/index.php/${j.J}/dashboard/reviewAssignments`);
        const ways = {
            tab2: async () => { await rv.W.tab(2).click(); await sleep(2500); }, tab1: async () => { await rv.W.tab(1).click(); await sleep(2500); },
            address: async () => { await rv.page.goto(LIST, {timeout: 30000}).catch((e) => { rv.dialogs.push({goto: flat(e.message, 90)}); }); await sleep(1500); },
            reload: async () => { await rv.page.reload({timeout: 30000}).catch((e) => { rv.dialogs.push({reload: flat(e.message, 90)}); }); await sleep(1500); },
            goback: async () => { await rv.W.goBackLink.click({noWaitAfter: true}); await sleep(3500); },
        };
        /** Step 3 opened, `change` made, a way out taken, step 3 read again: what asked and what is left. */
        const run = async (name, change, way, {answer = 'accept', caret = 'in'} = {}) => sect(name, async () => {
            await reopen3(rv, s.id); const start = await boxes(rv); await change(); if (caret === 'out') await caretOut(rv); await sleep(500); const typed = await boxes(rv);
            rv.dialogs.length = 0; rv.answer = answer; await ways[way](); const o = {start, typed, dialogs: rv.dialogs.splice(0), url: rv.page.url().split('index.php')[1]};
            o.tabs = await tabsOf(rv.page).catch(() => null); rv.answer = 'accept'; if (answer === 'dismiss') { o.kept = await boxes(rv).catch(() => null); await snap(rv.page, name); }
            else if (/^tab/.test(way)) { await rv.W.tab(3).click(); await rv.W.expectStep(3); await L.editorsReady(rv.page); o.back = await boxes(rv); await snap(rv.page, name); }
            await reopen3(rv, s.id); o.reopened = await boxes(rv); fact(name, o);
        });
        await toStep3(rv, s.id);
        const both = () => typeBox(rv, 'both', 'unsaved both.'); const priv = () => typeBox(rv, 'private', 'unsaved private.'); const rec = (x) => () => pick(rv, x);
        for (const caret of ['in', 'out']) for (const way of ['tab2', 'address']) await run(`both-${way}-caret-${caret}`, both, way, {caret});
        await run('private-tab2', priv, 'tab2', {caret: 'out'}); await run('private-address', priv, 'address', {caret: 'out'}); await run('both-goback', both, 'goback', {caret: 'out'}); await run('both-reload', both, 'reload', {caret: 'out'});
        if (!isOMP) {
            await run('rec-tab2-cancel', rec('Decline Submission'), 'tab2', {answer: 'dismiss'}); await run('rec-tab2-ok', rec('Decline Submission'), 'tab2'); await run('rec-address', rec('Decline Submission'), 'address');
            await run('rec-address-stay', rec('Decline Submission'), 'address', {answer: 'dismiss'}); await run('rec-goback', rec('Decline Submission'), 'goback'); await run('rec-reload', rec('Decline Submission'), 'reload');
            await run('rec-and-text-tab1', async () => { await rec('Decline Submission')(); await both(); }, 'tab1');
        }
        await sect('a discussion in between', async () => {
            const D = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/checks/U37-stable-3_5_0/W1/lib.js'));
            for (const way of ['tab2', 'address']) await run(`discussion-${way}`, async () => { await typeBox(rv, 'both', 'typed before a discussion.'); const r = await D.addDiscussion(rv.page, {tickNames: [j.n.se], subject: `K3 ${way}`, message: 'K3 message.'}); fact(`discussion ${way} saved`, r); await sleep(800); fact(`discussion ${way}, the box`, await boxes(rv)); }, way);
        });
        await sect('saved, then changed', async () => {
            await reopen3(rv, s.id); await typeBox(rv, 'both', 'kept.'); await pick(rv, 'Accept Submission'); await save(rv, 'leave-saved');
            await run('saved-text-tab2', both, 'tab2'); if (!isOMP) await run('saved-rec-tab2', rec('Decline Submission'), 'tab2'); await run('saved-text-address', both, 'address');
        });
        await sect('list has the draft', async () => { await rv.L.goto('all'); fact('row in the list', flat(await rv.L.row(s.tag).innerText())); });
    };

    // =======================================================================================
    parts.disc = async () => {
        const D = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/checks/U37-stable-3_5_0/W1/lib.js'));
        const j = await journal(app, 'd', ['mgr', 'ed', 'se', 'au', 'rv1']); const s = await seed(app, j, 'd1', {reviewers: asks(j, 'accepted', 'rv1'), participants: team(j, 'ed', 'se')});
        const rv = await actor(app, j.u.rv1, j.J); await toStep3(rv, s.id);
        const place = () => rv.page.locator('[id^="component-grid-queries-queriesgrid"] a:visible').evaluateAll((e) => e.map((x) => ({text: x.innerText.trim(), left: Math.round(x.getBoundingClientRect().left), top: Math.round(x.getBoundingClientRect().top)})));
        /** Every control on the open discussion's own messages, their arrows pressed. */
        const own = async (label) => {
            const w = await D.openDiscussion(rv.page, 'K3 subject'); if (!w) return 'no such row'; const d = await D.readDiscussion(rv.page, w); const strips = [];
            for (const x of await w.locator(`${D.notesGridSel} a.show_extras`).all()) { await x.click().catch(() => {}); await sleep(500); }
            for (const x of await w.locator(`${D.notesGridSel} tr.row_controls a:visible`).all()) strips.push((await x.innerText()).trim()); await snap(rv.page, label);
            const links = await w.locator('a:visible, button:visible').evaluateAll((e) => e.map((x) => x.innerText.trim() || x.getAttribute('aria-label')).filter(Boolean)); await D.closeWindow(rv.page, w); return {participants: d.participants, editLink: d.editLink, notes: d.notes, columns: d.notesColumns, addMessage: d.addMessage, leave: d.leaveDiscussion, strips, links};
        };
        await sect('empty list', async () => { fact('empty', await D.readGrid(rv.page)); fact('controls at', await place()); fact('grid left and right', await D.grid(rv.page).evaluate((e) => { const r = e.getBoundingClientRect(); return {left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top)}; })); await snap(rv.page, 'empty'); });
        await sect('added', async () => {
            const f = await D.openAdd(rv.page); await snap(rv.page, 'add-form'); fact('the form', await D.readForm(rv.page, f)); await D.tick(rv.page, j.n.se); await f.locator('input[name="subject"]').fill('K3 subject'); await D.typeMessage(rv.page, f, 'K3 first message.'); fact('"OK"', await D.pressOk(rv.page, f));
            fact('list', await D.readGrid(rv.page)); fact('row controls', (({actions, arrow}) => ({actions, arrow}))(await D.rowActions(rv.page, 'K3 subject'))); await snap(rv.page, 'one-row'); fact('own message, at once', await own('own-message'));
        });
        await sect('replied', async () => { const w = await D.openDiscussion(rv.page, 'K3 subject'); const f = await D.openReply(rv.page, w); await D.typeMessage(rv.page, f, 'K3 own reply.'); fact('reply "OK"', await D.pressReplyOk(rv.page, f)); await reopen3(rv, s.id); fact('after the reply', await own('own-reply')); });
        await sect('edited', async () => { const f = await D.openEdit(rv.page, 'K3 subject'); fact('edit form', f ? await D.readForm(rv.page, f) : 'no "Edit"'); if (!f) return; await snap(rv.page, 'edit-form'); await f.locator('input[name="subject"]').fill('K3 subject changed'); await D.replaceMessage(rv.page, f, 'K3 first message, changed.'); fact('edit "OK"', await D.pressOk(rv.page, f)); await reopen3(rv, s.id); fact('list after the edit', (await D.readGrid(rv.page)).rows); fact('own messages after the edit', await own('own-edited')); });
        await sect('an hour on', async () => { // the messages' own times moved back 61 minutes: no screen waits an hour
            sql(app, `update notes set date_created = date_created - interval '61 minutes' where user_id=(select user_id from users where username='${j.u.rv1}')`); await reopen3(rv, s.id);
            const r = await D.rowActions(rv.page, 'K3 subject'); fact('row controls, 61 minutes on', {actions: r.actions, arrow: r.arrow}); fact('own messages, 61 minutes on', await own('own-old'));
        });
        await sect('own reply deleted', async () => {
            const w = await D.openDiscussion(rv.page, 'K3 subject'); await w.locator(`${D.notesGridSel} a.show_extras`).first().click(); await sleep(500);
            await w.locator(`${D.notesGridSel} tr.row_controls a:visible`).filter({hasText: 'Delete'}).first().click(); await sleep(1200); const q = await D.readConfirm(rv.page); fact('"Delete" asks', q && {text: q.text, buttons: q.buttons}); await snap(rv.page, 'delete-question');
            if (q) await q.dlg.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1500); await reopen3(rv, s.id); fact('after deleting the reply', await own('own-deleted'));
        });
        await sect('step 4', async () => {
            await reopen3(rv, s.id); await pick(rv, 'Accept Submission'); fact('submit', (await submit(rv, 'submitted')).tabs); const g = rv.W.tabPanel(4).locator('[id^="component-grid-queries-queriesgrid"]').first(); await g.waitFor({timeout: 30000}); await sleep(800);
            fact('step 4 list', flat(await rv.W.tabPanel(4).innerText(), 1500)); await rv.page.goto(rv.W.url(s.id, 4)); await rv.W.expectStep(4); await idle(rv.page); await sleep(1000); fact('step 4 list, reopened', await D.readGrid(rv.page)); await snap(rv.page, 'step4');
            fact('added on step 4', await D.addDiscussion(rv.page, {tickNames: [j.n.se], subject: 'K3 from step 4', message: 'K3 fourth.'})); await rv.page.reload(); await rv.W.expectStep(4); await idle(rv.page); await sleep(1000); fact('step 4 list after', (await D.readGrid(rv.page)).rows);
            const r = await D.rowActions(rv.page, 'K3 from step 4'); fact('step 4 row controls', {actions: r.actions, arrow: r.arrow}); await reopen3(rv, s.id); fact('step 3 list after', (await D.readGrid(rv.page)).rows);
        });
    };

    // =======================================================================================
    parts.lang = async () => {
        const j = await journal(app, 'g', ['mgr', 'ed', 'se', 'au', 'rv1', 'rv2'], {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en']}});
        const s = await seed(app, j, 'g1', {reviewers: asks(j, 'accepted', 'rv1', 'rv2'), participants: team(j, 'ed', 'se')}); const since = new Date(Date.now() - 2000);
        await sect('English', async () => { const a = await actor(app, j.u.rv1, j.J); await toStep3(a, s.id); await typeBox(a, 'both', 'English review.'); await pick(a, 'Accept Submission'); fact('English submit', (await submit(a, 'english')).tabs); });
        await sect('French', async () => {
            const a = await actor(app, j.u.rv2, j.J); await toStep3(a, s.id); await typeBox(a, 'both', 'French review.'); await pick(a, 'Accept Submission'); await save(a, 'french-saved');
            const {ReviewWizardPage} = require(path.join(L.PAGES, 'ReviewerPages.js'));
            // The way a reviewer gets there: the header menu's "Français".
            await a.page.goto(a.W.url(s.id, 3)); await a.W.expectStep(3); await idle(a.page); await require('../../../probe').switchLanguage(a.page, 'fr_CA'); await idle(a.page); fact('switched to', a.page.url().split('index.php')[1]);
            const F = new ReviewWizardPage(a.page, `${j.J}/fr_CA`, {submitLabel: 'Soumettre l\'évaluation', confirmText: 'Voulez-vous vraiment envoyer cette évaluation ?'}); await a.page.goto(F.url(s.id, 3)); await F.expectStep(3); await idle(a.page); await sleep(1500);
            fact('French step 3', flat((await snap(a.page, 'french-step3')).text.main, 2500)); await F.submitReview(); await F.expectStep(4); await snap(a.page, 'french-step4');
        });
        await sect('the two emails', async () => {
            for (const k of ['ed', 'se']) for (const [w, x] of [['English', 'Review complete'], ['French', 'terminée']]) { const ms = await mailTo(app, `${j.u[k]}@mail.test`, {contains: s.tag, since}); fact(`${w} email to ${k}`, ms.filter((m) => m.subject.includes(x)).map((m) => ({...brief(m), links: (m.html.match(/href=(["'])(.*?)\1/g) || []).map((h) => h.replace(/https?:\/\/[^/]+/, '').slice(0, 90))}))); }
            const se = await actor(app, j.u.se, j.J); await openRound(se, s); fact('rows', {one: await rowText(se, 'Revone'), two: await rowText(se, 'Revtwo')});
        });
    };

    // =======================================================================================
    parts.chain = async () => {
        const area = isOMP ? {series: [{path: 'k3ser', title: 'K3 Series'}]} : {sections: [{abbrev: 'K3S', title: 'K3 Section'}]};
        const inArea = isOMP ? {series: ['k3ser']} : {sections: ['K3S']};
        const j = await journal(app, 'h', ['mgr', 'ed', 'se', 'se2', 'both', 'opt', 'fund', 'ge', 'au', 'rv1'], {...area, review: {reviewerAccessKeysEnabled: true}}, {se: inArea, opt: {notifications: {notificationReviewerComment: {email: false}}}});
        const t = `${j.J}h1`; let id; const s = {tag: t, title: `Study H1 ${t}`};
        await sect('the author submits', async () => {
            const r = await app.api.createSubmission({tag: t, context: j.J, submitter: j.u.au, title: s.title, submitted: false, ...(isOMP ? {} : {section: 'K3S'})}); id = s.id = r.submissionId;
            const a = await actor(app, j.u.au, j.J); await a.page.goto(app.url(`/index.php/${j.J}/submission?id=${id}`)); await idle(a.page);
            if (isOMP) await require(path.join(REPO, 'lines/stable-3_5_0/apps/omp/playwright/pages/SubmissionWizardPages.js')).completeAndSubmitDraft(a.page, 'k3.txt', {series: 'K3 Series'});
            else { const {SubmissionWizardPage} = require(path.join(REPO, 'lines/stable-3_5_0/apps/ojs/playwright/pages/SubmissionWizardPage.js')); const w = new SubmissionWizardPage(a.page, j.J); await w.expectLoaded(); await w.continueTo('Upload Files'); await w.uploadFile(); await w.continueTo('Contributors'); await w.continueTo('For the Editors'); await w.continueToReview(id); await w.submitAndConfirm(); }
        });
        const ed = await actor(app, j.u.ed, j.J); const wf = new P.WorkflowPage(ed.page, j.J);
        const people = async () => flat(await ed.page.locator('[role=dialog]').last().innerText(), 90000).match(/Participants \|.*$/)?.[0].slice(0, 700);
        await sect('sent to review, people added with "Assign"', async () => {
            await openRound(ed, s, null); fact('participants as it came in', await people()); await snap(ed.page, 'came-in');
            await wf.decisionButton(isOMP ? 'Send to External Review' : 'Send for Review').click(); await ed.page.waitForURL(/decision\/record/, {timeout: 45000}); await new P.DecisionPage(ed.page).completeAll();
            const SE = isOMP ? 'Series editor' : 'Section editor';
            for (const [k, group] of [['se2', SE], ['both', SE], ['opt', SE], ['fund', 'Funding coordinator'], ['ed', isOMP ? 'Press editor' : 'Journal editor'], ...(j.u.ge ? [['ge', 'Guest editor']] : [])]) await sect(`assign ${k}`, async () => {
                await openRound(ed, s); await ed.page.getByRole('button', {name: 'Assign', exact: true}).click(); const m = ed.page.getByRole('dialog').filter({has: ed.page.locator('select[name="filterUserGroupId"]')}); await m.locator('select[name="filterUserGroupId"]').waitFor({timeout: 30000}); await idle(ed.page);
                if (k === 'se2') fact('roles "Assign" offers', (await m.locator('select[name="filterUserGroupId"] option').allInnerTexts()).map((x) => x.trim()));
                await P.completeAssignParticipantForm(ed.page, {group, name: j.n[k], searchName: PEOPLE_FAMILY(k)});
            });
            await openRound(ed, s); fact('participants after', await people()); await P.addReviewer(ed.page, j.n.rv1); fact('row', await rowText(ed, 'Revone'));
        });
        let link; const open = async (label) => { const a = await actor(app, null, j.J); await a.page.goto(link.replace(/^https?:\/\/[^/]+/, app.baseURL)); await idle(a.page).catch(() => {}); const x = await snap(a.page, label); fact(label, {url: a.page.url().split('index.php')[1].replace(/key=[^&]+/, 'key=…'), title: x.title, h1: (await a.page.locator('h1').allInnerTexts()).map((y) => flat(y, 100)), text: flat(x.text.main, 250), tabs: await tabsOf(a.page).catch(() => [])}); return a; };
        await sect('answered and submitted over the link', async () => {
            const [m] = await mailTo(app, `${j.u.rv1}@mail.test`, {contains: t, wait: 25000}); link = (m.html.match(/href=(["'])(.*?)\1/g) || []).map((h) => h.slice(6, -1).replace(/&amp;/g, '&')).find((h) => /invitation|key=/.test(h)); fact('link found', !!link);
            const a = await open('link-before'); await toStep3(a, id); const b = await open('link-accepted'); await closeActor(b); fact('reviewer tasks before', await tasks(a, 'rv-tasks-before', 'reviewAssignments'));
            await reopen3(a, id); await typeBox(a, 'both', 'Chain review.'); await pick(a, 'Resubmit for Review'); await openRound(ed, s); await snap(ed.page, 'round-before'); fact('round before', await wf.page.locator('div.border').allInnerTexts().then((x) => x.map((y) => flat(y, 200)))); fact('editor tasks before', await tasks(ed, 'ed-tasks-before'));
            const since = new Date(Date.now() - 1000); fact('submit', await submit(a, 'submitted')); fact('reviewer tasks after', await tasks(a, 'rv-tasks-after', 'reviewAssignments'));
            const got = {}; for (const k of ['ed', 'se', 'se2', 'both', 'opt', 'fund', 'ge', 'mgr', 'au', 'rv1', 'contact']) if (k === 'contact' || j.u[k]) got[k] = (await mailsTo(j, k, s, since)).map((x) => x.subject); fact('who got what', got); fact('the email', (await mailsTo(j, 'se', s, since, 'Review complete')).map(brief));
        });
        await sect('the editor after', async () => { await openRound(ed, s); await snap(ed.page, 'round-after'); fact('row after', await rowText(ed, 'Revone')); fact('round after', await wf.page.locator('div.border').allInnerTexts().then((x) => x.map((y) => flat(y, 200)))); const log = await activityLog(ed, 'log'); fact('log', log.filter((x) => /review/i.test(x))); fact('editor tasks after', await tasks(ed, 'ed-tasks-after')); });
        await sect('the link after', async () => { await open('link-after'); });
        await sect('the opt-out box', async () => { const a = await actor(app, j.u.opt, j.J); await a.page.goto(app.url(`/index.php/${j.J}/user/profile#notificationSettings`)); await a.page.reload(); await idle(a.page); await sleep(1500); const x = await snap(a.page, 'opt-out'); const at = flat(x.text.main, 90000); fact('the row', at.slice(Math.max(0, at.search(/reviewer has commented/i) - 60), at.search(/reviewer has commented/i) + 260)); fact('its boxes', await a.page.locator('input[name$="notificationReviewerComment"], input[name$="ReviewerComment"]').evaluateAll((e) => e.map((q) => `${q.name}=${q.checked}`))); });
    };
    const PEOPLE_FAMILY = (k) => L.PEOPLE[k][0];

    // =======================================================================================
    const disabledWalk = (who, prefix, withControl) => async () => {
        const j = await journal(app, prefix, ['mgr', 'ed', 'se', 'se2', 'au', 'rv1', 'rv2']);
        const mk = (k) => seed(app, j, k, {reviewers: asks(j, 'invited', 'rv1', 'rv2'), participants: team(j, 'ed', 'se', 'se2')}); const x1 = await mk('x1'); const x2 = withControl ? await mk('x2') : null;
        const walk = (s, k) => sect(k, async () => {
            const o = {}; const rv = await actor(app, j.u.rv1, j.J); let since = new Date(Date.now() - 1000); await toStep3(rv, s.id); const n = async (sub) => { const g = {}; for (const w of ['ed', 'se', 'se2']) g[w] = (await mailsTo(j, w, s, since, sub)).length; return g; };
            o.accepted = {mail: await n('Review accepted'), tabs: await tabsOf(rv.page)};
            const rv2 = await actor(app, j.u.rv2, j.J); await rv2.W.goto(s.id); await rv2.W.expectStep(1); await rv2.W.decline(); await rv2.page.waitForLoadState('load'); await sleep(1500); o.declined = {mail: await n('Unable to Review'), url: rv2.page.url().split('index.php')[1]};
            o.tasksBefore = await tasks(rv, `${k}-tasks-before`, 'reviewAssignments'); await reopen3(rv, s.id); await typeBox(rv, 'both', `${k} review.`); await pick(rv, 'Accept Submission'); since = new Date(Date.now() - 1000);
            const q = await ask(rv); const r = await ok(rv, `${k}-ten-seconds`, {wait: 10000}); o.submit = {question: q.text, ...r}; o.mail = await n('Review complete'); fact(`${k} so far`, o);
            await rv.page.goto(rv.W.url(s.id)); await rv.W.expectOpen(); await idle(rv.page); o.reopened = {tabs: await tabsOf(rv.page), text: flat((await snap(rv.page, `${k}-reopened`)).text.main, 400)}; o.tasksAfter = await tasks(rv, `${k}-tasks-after`, 'reviewAssignments');
            const ed = await actor(app, j.u[who === 'ed' ? 'se2' : 'ed'], j.J); await openRound(ed, s); await snap(ed.page, `${k}-panel`); o.rows = [await rowText(ed, 'Revone'), await rowText(ed, 'Revtwo')]; o.log = (await activityLog(ed, `${k}-log`)).filter((y) => /review for|review assignment|completed/i.test(y)); o.told = sql(app, `select username, n.date_created from notifications n join users u using(user_id) join review_assignments r on r.review_id=n.assoc_id where r.submission_id=${s.id} and n.type=16777219 order by notification_id`).split('\n'); fact(k, o);
            for (const a of [rv, rv2, ed]) await closeActor(a);
        });
        if (withControl) await walk(x2, 'control');
        await sect('disable on screen', async () => {
            const m = await actor(app, j.u.mgr, j.J); const {UsersListPage, DisableUserWindow} = require(path.join(L.PAGES, 'UsersManagementPages.js')); const list = new UsersListPage(m.page, j.J);
            await list.goto(); await list.search(j.u[who]); await list.chooseAction(list.row(j.n[who]), 'Disable User'); await new DisableUserWindow(m.page, `Disable ${j.n[who]}`).expectOpen().catch(() => {});
            await m.page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2500); await idle(m.page); await snap(m.page, 'disabled-on-screen');
            fact('disabled', sql(app, `select disabled from users where username='${j.u[who]}'`).trim()); await closeActor(m);
        });
        await walk(x1, 'disabled');
    };
    parts.disabled = disabledWalk('se', 'x', true);
    parts.disablededitor = disabledWalk('ed', 'y', false);


    // =======================================================================================
    parts.session = async () => {
        const j = await journal(app, 's', ['mgr', 'se', 'au', 'rv1', 'rv2', 'rv3']);
        const end = (u) => sql(app, `delete from sessions where user_id=(select user_id from users where username='${u}')`);
        for (const [k, u, how, remember] of [['s1', 'rv1', 'save', false], ['s2', 'rv2', 'submit', false], ['s3', 'rv3', 'save', true]]) await sect(`${how}, "Keep me logged in" ${remember ? 'ticked' : 'not ticked'}`, async () => {
            const s = await seed(app, j, k, {reviewers: asks(j, 'accepted', u), participants: team(j, 'se')}); const a = await actor(app, null, j.J); await signIn(a.page, j.u[u], {contextPath: j.J, remember}); await idle(a.page); await toStep3(a, s.id);
            await typeBox(a, 'both', 'Typed before the end.'); await pick(a, 'Accept Submission'); end(j.u[u]); const w = L.watch(a); const since = new Date();
            const press = async () => { if (how === 'save') await a.W.saveForLaterButton.click({timeout: 6000}); else { const q = await ask(a); if (!q.asked) throw new Error('not asked'); await a.W.confirmDialog().getByRole('button', {name: 'OK', exact: true}).click(); } };
            await press(); await sleep(10000); const o = {after10s: await raw(a, `${k}-after`), answers: w.seen.map((x) => ({status: x.status, type: x.type, json: x.json}))}; o.boxes = await boxes(a);
            o.second = await press().then(() => 'pressed').catch((e) => flat(e.message, 120)); o.stored = stored(app, s.id, j.u[u]); o.mail = (await mailsTo(j, 'se', s, since)).length; w.stop();
            await signIn(a.page, j.u[u], {contextPath: j.J, remember}).catch((e) => { o.signIn = flat(e.message, 100); }); await reopen3(a, s.id); o.signedInAgain = await boxes(a); o.tabs = await tabsOf(a.page); o.dialogs = a.dialogs; fact(`${k} ${how}`, o); await closeActor(a);
        });
    };

    // =======================================================================================
    parts.password = async () => {
        const K = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/K4/lib.js')); const j = await journal(app, 'p', ['mgr', 'se', 'au', 'rv1', 'rv2']);
        for (const [k, u, how] of [['p1', 'rv1', 'save'], ['p2', 'rv2', 'submit']]) await sect(`password, ${how}`, async () => {
            const s = await seed(app, j, k, {reviewers: asks(j, 'accepted', u), participants: team(j, 'se')}); const me = j.u[u]; const next = 'K3-new-password-1'; const a = await actor(app, me, j.J); await toStep3(a, s.id); await typeBox(a, 'both', 'Typed before the change.'); await pick(a, 'Accept Submission');
            const b = await actor(app, me, j.J); const p = await K.openProfile(b.page, j.J, 'password'); await b.page.locator('input[type=password]').evaluateAll((e) => e.forEach((x) => x.removeAttribute('maxlength'))); const c = await K.trySave(b.page, p, `${me}${me}`, next, next); const o = {change: {toasts: c.toasts, notice: c.notice}}; await closeActor(b);
            const w = L.watch(a); if (how === 'save') await a.W.saveForLaterButton.click(); else { await ask(a); await a.W.confirmDialog().getByRole('button', {name: 'OK', exact: true}).click(); }
            await sleep(10000); o.after10s = await raw(a, `${k}-after`); o.answers = w.seen.map((x) => ({status: x.status, type: x.type, json: x.json})); o.stored = stored(app, s.id, me); w.stop();
            await a.page.goto(a.W.url(s.id, 3)).catch(() => {}); await sleep(1500); o.opens = {url: a.page.url().split('index.php')[1], loginForm: await a.page.locator('form#login').count()}; if (o.opens.loginForm) { const {LoginPage} = require(path.join(L.PAGES, 'LoginPage.js')); await new LoginPage(a.page).signIn(me, next); await idle(a.page); }
            await reopen3(a, s.id); o.signedInAgain = await boxes(a); fact(`${k} ${how}`, o); await closeActor(a);
        });
    };

    if (app.name === 'ops') { console.log('OPS has no reviewer role: nothing to run'); return; }
    const want = process.env.PART && process.env.PART !== 'all' ? process.env.PART.split(',') : ALL;
    for (const p of ALL.filter((x) => want.includes(x))) await part(p, parts[p]);
});
