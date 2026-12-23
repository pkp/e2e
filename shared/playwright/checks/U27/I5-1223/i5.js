// U27 claim check, chunk I5 (incidentals of 2026-12-23): Rule 14b, "Modify Review" after a refused "Save
// Changes" (docs/specs/U27-reviewer-assignment-and-management.md; A30 and A31 are the neighbours). On each
// refusal a person can get, the state of "Save Changes" is read after the refusal, after a change in each
// kind of field, after "Cancel" (its "Warning") and in the window opened again.
// OJS and OMP `main`, the slot's campaign fleet (OPS has no review stage). Each process seeds its own scratch
// context (a competing-interests policy; the form "I5 Form <tag>": FQ1 single line, required; FQ2 radio, FQ3
// checkboxes, FQ4 extended text, FQ5 drop-down, all optional) and one submission in External Review.
// PART (comma separated; default all):
//   form      rF, accepted, on the form, nothing answered: Save with everything empty (refused on screen); each
//             other kind of field changed; the required ones answered; Save.
//             rO, the same request type: only the required ones answered, the optional ones left empty; Save
//   declined  rD, declined: a comment and {OJS} a recommendation, Save (refused by the server); each kind of field
//             changed, a file uploaded; the request re-sent in a second tab while the window stays open; Cancel ›
//             "No", Cancel › "Yes"; the window opened again, its fields read, Save
//             rE, declined and left so: Save refused, Cancel, the window opened again, Save (refused again)
//   assist    rS, a submitted review, opened by an assigned Funding Coordinator: Save ("Error"), "OK"; the button; a
//             field changed; Save again; Cancel; opened again
//   stale     rA, accepted: the window open, the request cancelled in a second tab, Save; each field changed; Cancel
//             rU, unanswered: the same with "Unassign Reviewer"
//   rec       {OJS} rS as the editor: the choices a "Recommendation" that is set offers (no empty one, so it cannot be
//             emptied), the first picked, Save
//   levels    rE, declined, as mg (manager) and se (an assigned section editor): Save refused, "Jump to next error", each field changed, Cancel, opened again
//   gap       opt-in: mg (manager) deletes "Beta" from GQ1 and GQ2 of a second form, "I5 Gap <tag>" (GQ1 radio, GQ2
//             checkboxes, GQ3 extended text, GQ4 drop-down); in the reviewer's wizard rG picks "Gamma" under GQ1 and rH ticks
//             it under GQ2. ed on rG: Save with nothing changed (refused), "Jump to next error", each kind of field
//             changed, the row picked again, Cancel; a new window with only GQ3 changed, Save; a new window, the row
//             picked, Save. ed on rH, a new window each: nothing changed; the box ticked again; ticked and unticked;
//             another box ticked; only GQ3 changed (../I1221/i1221.js has the wider drive)
//   off       opt-in {OJS}: rS as the editor, the window open; mg, in a second browser, switches off "See Comments"
//             (Reviewer Recommendations, "Activate"); it is picked, Save (refused); each other kind of field changed;
//             another recommendation picked; Save (../I27I/i27i.js, PARTS=modify, has the wider drive)
// Run from the repo root, per app, twice (each run seeds afresh), in the background:
//   PROBE_RUN=r1 PROBE_FEATURE=incid-1223 PROBE_AGENT=ccI5 bin/app-lock.sh shared omp -- \
//     node bin/probe.js omp shared/playwright/checks/U27/I5-1223/i5.js
// and again with PROBE_RUN=r2; the same with ojs. No other script or file is read.
// Outputs: .reports/incid-1223/ccI5/i5-<part>-<nn>-<label>-<run>-<app>.json/.png, facts-<part>-<run>-<app>.json.
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, idle, tag, sql} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r0';
const PARTS = (process.env.PART || 'form,declined,assist,stale,rec,levels').split(',');
const PKEY = process.env.PART ? PARTS.join('-') : 'all';
const T = 30000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const OPTS = ['Alpha', 'Beta', 'Gamma'];
const NAMES = {ed: ['Eddie', 'Editor'], au: ['Ana', 'Author'], fc: ['Fay', 'Funding'], rF: ['Fern', 'Formful'], rO: ['Otto', 'Optional'],
    rD: ['Dora', 'Declined'], rE: ['Egon', 'Endstate'], rS: ['Sara', 'Submitted'], rA: ['Abel', 'Accepted'], rU: ['Una', 'Unanswered'],
    mg: ['Mila', 'Manager'], se: ['Sefa', 'Section'], rG: ['Gus', 'Gapped'], rH: ['Hana', 'Boxed']};
const ROLES = {ed: ['editor'], au: ['author'], fc: ['funding'], mg: ['manager'], se: ['sectionEditor']};
const full = (k) => NAMES[k].join(' ');
const FQ = ['I5 FQ1 required line', 'I5 FQ2 radio', 'I5 FQ3 checkboxes', 'I5 FQ4 extended text', 'I5 FQ5 drop-down'];
const GQ = ['I5 GQ1 radio', 'I5 GQ2 checkboxes', 'I5 GQ3 extended text', 'I5 GQ4 drop-down'];

forEachApp(async (app) => {
    const N = app.name;
    if (N === 'ops') { console.log('[ops] no review stage: nothing to drive'); return; }
    const ojs = N === 'ojs';
    const REC = 'Accept Submission', REC2 = 'Decline Submission';
    const log = (...a) => console.log(`[${RUN} ${N} ${PKEY}]`, new Date().toISOString().slice(11, 19), ...a);
    const FACTS = `facts-${PKEY}`;
    const failed = {};
    const fact = (k, v) => { record(FACTS, {[k]: v}, {merge: true}); log(`[${k}]`, JSON.stringify(v).slice(0, 6000)); };
    const sect = async (name, fn) => {
        if (!PARTS.includes(name.split(' ')[0])) return;
        try { await fn(); } catch (e) { failed[name] = flat(e.message, 600); fact('failed', failed); log(`[${name} FAILED]`, String(e.stack || e).split('\n').slice(0, 6).join(' | ')); await snap(`failed-${name.replace(/\W+/g, '-')}`).catch(() => {}); }
    };

    const t = tag('i23i5');
    const U = {};
    for (const k of Object.keys(NAMES)) U[k] = `${t}${k.toLowerCase()}`;
    const form = `I5 Form ${t}`, gap = `I5 Gap ${t}`, GAP = PARTS.includes('gap');
    const C = await app.api.createContext({
        tag: t, context: {name: `I5 ${t}`, contactName: 'I5 Contact', contactEmail: `${t}contact@mail.test`},
        review: {competingInterests: {en: '<p>I5: declare any competing interests.</p>'}},
        users: Object.keys(NAMES).map((k) => ({username: U[k], roles: ROLES[k] || ['externalReviewer'], givenName: NAMES[k][0], familyName: NAMES[k][1]})),
        reviewForms: [{title: {en: form}, elements: [
            {question: {en: FQ[0]}, type: 'textfield', required: true},
            {question: {en: FQ[1]}, type: 'radiobuttons', options: OPTS},
            {question: {en: FQ[2]}, type: 'checkboxes', options: OPTS},
            {question: {en: FQ[3]}, type: 'textarea'},
            {question: {en: FQ[4]}, type: 'dropdownbox', options: OPTS}]},
        ...(GAP ? [{title: {en: gap}, elements: [
            {question: {en: GQ[0]}, type: 'radiobuttons', options: [...OPTS, 'Delta']},
            {question: {en: GQ[1]}, type: 'checkboxes', options: OPTS},
            {question: {en: GQ[2]}, type: 'textarea'},
            {question: {en: GQ[3]}, type: 'dropdownbox', options: OPTS}]}] : [])],
    });
    const cp = C.path || t;
    const {page} = await launch(app);
    if (GAP) {
        // the row deleted before any request carries the form (I1221's idiom)
        const {ReviewSettingsPage} = require('../../../pages/ReviewSettingsPages.js');
        const {pastLegacyModalCleanup} = require('../../../support/legacy.js');
        await signIn(page, U.mg, {contextPath: cp}); await idle(page);
        const settings = new ReviewSettingsPage(page, cp), forms = settings.forms;
        await settings.goto('Review Forms'); await idle(page); await forms.grid.waitFor({timeout: T}); await idle(page);
        await forms.control(await forms.rowControls(forms.row(gap).first()), 'Edit').click();
        await forms.windowHeading().waitFor({timeout: T}); await idle(page);
        await forms.openWindowTab('Form Items'); await idle(page);
        await pastLegacyModalCleanup(page).catch(() => {});
        for (const q of [GQ[0], GQ[1]]) {
        await pastLegacyModalCleanup(page).catch(() => {});
        await forms.control(await forms.rowControls(forms.itemRow(q).first()), 'Edit').click();
        await forms.itemForm.waitFor({timeout: T}); await forms.awaitItemWindowReady(); await idle(page); await sleep(600);
        await forms.responseOptionRow('Beta').first().hover().catch(() => {});
        await forms.responseOptionRemove('Beta').click(); await idle(page); await sleep(400);
        await forms.itemSaveButton.click(); await forms.itemForm.waitFor({state: 'hidden', timeout: T}); await idle(page);
        }
        await page.goto(app.url(`/index.php/${cp}/en/dashboard`)); await signOut(page);
    }
    const sub = await app.api.createSubmission({tag: `${t}s1`, context: cp, submitter: U.au, title: `I5 S1 ${t}`,
        decisions: ['sendExternalReview'], participants: [{username: U.fc, role: 'funding'}, {username: U.se, role: 'sectionEditor'}],
        reviewRounds: [{reviewers: [
            {username: U.rF, status: 'accepted', reviewForm: form}, {username: U.rO, status: 'accepted', reviewForm: form},
            {username: U.rD, status: 'declined'}, {username: U.rE, status: 'declined'},
            {username: U.rS, status: 'completed', comments: 'I5 the reviewer wrote this.'},
            {username: U.rA, status: 'accepted'}, {username: U.rU, status: 'invited'},
            ...(GAP ? [{username: U.rG, status: 'accepted', reviewForm: gap}, {username: U.rH, status: 'accepted', reviewForm: gap}] : [])]}]});
    const S1 = sub.submissionId;
    fact('seed', {context: cp, S1});

    const net = [];
    const listen = (p) => {
        p.on('dialog', async (d) => { net.push({browserDialog: flat(d.message(), 300)}); await d.accept().catch(() => {}); });
        p.on('response', async (r) => {
            if (r.request().method() === 'GET' || !/reviewAssignments\/\d+\/review/.test(r.url())) return;
            const x = {m: r.request().headers()['x-http-method-override'] || r.request().method(), s: r.status(), body: flat(r.request().postData(), 900)};
            net.push(x);
            x.resp = flat(await r.text().catch(() => '(unread)'), 500);
        });
    };
    listen(page);

    let n = 0;
    const snap = async (label, p = page) => {
        const name = `i5-${PKEY}-${String(++n).padStart(2, '0')}-${label}`;
        const s = await screen(p).catch((e) => ({error: flat(e.message, 200)}));
        record(name, s); await shot(p, name).catch(() => {});
        return {name, notices: s.notices, dialog: s.text && s.text.dialog ? flat(s.text.dialog, 3000) : null};
    };
    const RS = require('../../../../../apps/ojs/playwright/pages/ReviewStagePages.js');
    const table = (p = page) => p.getByRole('table', {name: 'Reviewers', exact: true});
    const openWf = async (p = page) => {
        await p.goto('about:blank');
        await p.goto(app.url(`/index.php/${cp}/en/dashboard/editorial?workflowSubmissionId=${S1}`)); await idle(p);
        await table(p).waitFor({timeout: T}); await idle(p);
    };
    const row = (k, p = page) => table(p).getByRole('row').filter({hasText: full(k)}).first();
    const rowText = async (k, p = page) => flat(await row(k, p).innerText({timeout: 5000}).catch(() => '(no row)'), 300);
    const rd = () => page.getByRole('dialog', {name: /^Review Details:/}).last();
    const mr = () => page.getByRole('dialog', {name: 'Modify Review'}).last();
    const saveBtn = () => mr().getByRole('button', {name: 'Save Changes', exact: true});
    const openRD = async (k) => {
        const read = row(k).getByRole('button', {name: 'Read Review', exact: true});
        if (await read.count()) await read.click(); else await RS.clickRowAction(page, row(k), 'Review Details');
        await rd().waitFor({timeout: T});
        await rd().getByRole('button', {name: 'Modify Review', exact: true}).and(page.locator(':enabled')).waitFor({timeout: T});
        await idle(page); await sleep(500);
    };
    const mceReady = () => page.waitForFunction(() => { const m = window.tinymce; const eds = m ? m.get() : []; return eds.filter((e) => e.getContainer() && e.getContainer().getClientRects().length).every((e) => e.initialized); }, null, {timeout: T}).catch(() => {});
    const openMR = async () => {
        await rd().getByRole('button', {name: 'Modify Review', exact: true}).click();
        const conf = page.locator('[data-cy="dialog"]').filter({hasText: 'Modify this review?'}).last();
        await conf.waitFor({timeout: T});
        await conf.getByRole('button', {name: 'Modify Review', exact: true}).click();
        await mr().waitFor({timeout: T}); await saveBtn().waitFor({timeout: T});
        await idle(page); await mceReady(); await sleep(700);
    };
    // the button, the summary beside it and the messages under the fields
    const state = async () => ({
        saveDisabled: await saveBtn().isDisabled({timeout: 5000}).catch(() => null),
        summary: (await mr().locator('.pkpFormErrors').allInnerTexts().catch(() => [])).map((x) => flat(x, 400)),
        under: (await mr().locator('.pkpFieldError, .pkpFormField__error').allInnerTexts().catch(() => [])).map((x) => flat(x, 200)),
    });
    // what the window holds: boxes, ticks, selects, rich text
    const values = async () => {
        const v = await mr().evaluate((el) => {
            const lab = (i) => ((i.closest('label') || i.parentElement || {}).innerText || '').trim();
            return {ticked: [...el.querySelectorAll('input[type=radio]:checked, input[type=checkbox]:checked')].map(lab),
                text: [...el.querySelectorAll('input[type=text]')].map((i) => i.value),
                selects: [...el.querySelectorAll('select')].map((s) => ({picked: s.selectedOptions[0] ? s.selectedOptions[0].textContent.trim() : `(index ${s.selectedIndex})`, offered: [...s.options].map((o) => o.textContent.trim())}))};
        });
        v.rich = await page.evaluate(() => ((window.tinymce && window.tinymce.get()) || []).filter((e) => /^review/.test(e.id)).map((e) => ({id: e.id.replace(/-control.*/, ''), text: e.getContent({format: 'text'}).trim()})));
        return v;
    };
    const toasts = () => page.evaluate(() => [...document.querySelectorAll('.app__notifications .pkpNotification')].filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').trim())).catch(() => []);
    const save = async (label) => {
        for (let i = 0; i < 30 && (await toasts()).length; i++) await sleep(300);
        net.splice(0);
        const o = {};
        await saveBtn().click({timeout: 8000}).catch((e) => { o.clickError = flat(e.message, 120); });
        const seen = new Set(); const end = Date.now() + 4000;
        while (Date.now() < end) { (await toasts()).forEach((x) => seen.add(x)); await sleep(200); }
        await idle(page); await sleep(300);
        o.notices = [...seen]; o.net = net.splice(0);
        o.windowOpen = await mr().isVisible().catch(() => false);
        if (o.windowOpen) Object.assign(o, await state());
        o.snap = (await snap(label)).name;
        return o;
    };
    const blur = async () => { await mr().getByRole('heading').first().click().catch(() => {}); await sleep(300); };
    const typeRich = async (idPart, text) => {
        const fr = mr().locator(`iframe[id*="${idPart}"]`).first();
        await fr.waitFor({timeout: T}); await fr.scrollIntoViewIfNeeded();
        await fr.contentFrame().locator('body').click();
        await page.keyboard.press('Control+End');
        await page.keyboard.type(text, {delay: 25}); await sleep(300); await blur();
    };
    const field = (q) => mr().locator('fieldset, .pkpFormField').filter({hasText: q}).last();
    const recSelect = () => mr().locator('select[id*="reviewerRecommendationId"]');
    const CI_YES = /I may have competing interests/, CI_NO = /I do not have any competing interests/;
    const upload = async (name) => {
        await mr().getByRole('button', {name: 'Upload', exact: true}).first().click();
        const wz = page.getByRole('dialog').filter({has: page.getByRole('tab', {name: '1. Upload File'})}).last();
        await wz.waitFor({timeout: T}); await idle(page);
        await page.locator('input[type="file"]').last().setInputFiles({name, mimeType: 'text/plain', buffer: Buffer.from(`I5 ${name}`)});
        await wz.getByRole('button', {name: /Change File/}).waitFor({timeout: T});
        await wz.getByRole('button', {name: 'Continue', exact: true}).click();
        await wz.getByRole('tab', {name: '2. Review Details'}).and(page.locator('[aria-selected="true"]')).waitFor({timeout: T});
        await idle(page); await sleep(700);
        await wz.getByRole('button', {name: 'Continue', exact: true}).click();
        await wz.getByRole('tab', {name: '3. Confirm'}).and(page.locator('[aria-selected="true"]')).waitFor({timeout: T});
        await idle(page); await sleep(500);
        await wz.getByRole('button', {name: 'Complete', exact: true}).click();
        await wz.waitFor({state: 'hidden', timeout: T}); await idle(page); await sleep(500);
        return flat(await mr().innerText(), 4000).includes(name);
    };
    // each step changes one field alone; the button is read after it
    const changes = async (steps) => {
        const out = [];
        for (const [what, fn] of steps) {
            const x = {what};
            try { x.got = await fn(); } catch (e) { x.error = flat(e.message, 200); }
            await sleep(300);
            out.push({...x, ...(await state())});
        }
        return out;
    };
    const freeFormSteps = (file) => [
        ['the comment typed into', () => typeRich('comments-control', ' More text.')],
        ['"I may have competing interests" ticked', () => mr().getByRole('radio', {name: CI_YES}).check({force: true})],
        ['the "Competing Interests" box typed into', () => typeRich('competingInterests-control', 'A statement.')],
        ...(ojs ? [['another "Recommendation" picked', () => recSelect().selectOption({label: REC2})]] : []),
        ...(file ? [['a file uploaded', () => upload(file)]] : []),
    ];
    // the summary's "Jump to next error" pressed alone; and the size its list of reasons takes on screen (1 px: read out only)
    const where = () => mr().evaluate(() => ({focus: document.activeElement ? `${document.activeElement.tagName} ${(document.activeElement.innerText || '').slice(0, 40)}` : null, scroll: [...document.querySelectorAll('*')].reduce((n, x) => n + x.scrollTop, 0)}));
    const jump = async () => {
        const link = mr().getByRole('button', {name: 'Jump to next error', exact: true});
        await link.scrollIntoViewIfNeeded(); await sleep(300);
        const o = {before: await where()};
        o.reasons = await mr().locator('.pkpFormErrors ul').evaluate((u) => { const r = u.getBoundingClientRect(), c = getComputedStyle(u); return {w: r.width, h: r.height, clip: c.clip, clipPath: c.clipPath, overflow: c.overflow, position: c.position}; });
        await link.click(); await sleep(900);
        o.after = await where();
        return o;
    };
    const cancelMR = async (answer, label) => {
        await mr().getByRole('button', {name: 'Cancel', exact: true}).last().click();
        await sleep(1000);
        const warn = page.getByRole('dialog').filter({hasText: 'The data on this form has changed'}).last();
        const o = {warning: (await warn.isVisible().catch(() => false)) ? flat(await warn.innerText(), 300) : null};
        if (o.warning) { o.snap = (await snap(label)).name; await warn.getByRole('button', {name: answer, exact: true}).click(); await sleep(1000); }
        o.windowOpen = await mr().isVisible().catch(() => false);
        return o;
    };
    const stored = (k) => sql(app, `select 'declined='||declined||'|cancelled='||cancelled||'|completed='||coalesce(date_completed::text,'-')||'|rec='||coalesce(reviewer_recommendation_id::text,'-')||'|ci='||coalesce(competing_interests,'-') from review_assignments where submission_id=${S1} and reviewer_id=(select user_id from users where username='${U[k]}') order by review_id desc limit 1`);
    // a row's older window ("Resend Review Request", "Cancel Reviewer", "Unassign Reviewer") in a second tab
    const inSecondTab = async (k, item, label) => {
        const p2 = await page.context().newPage(); listen(p2);
        const o = {};
        try {
            await openWf(p2);
            await RS.clickRowAction(p2, row(k, p2), item);
            const btn = p2.locator('form').getByRole('button', {name: item, exact: true}).last();
            await btn.waitFor({timeout: T}); await idle(p2); await sleep(1500);
            await btn.click(); await btn.waitFor({state: 'hidden', timeout: T}); await idle(p2); await sleep(800);
            o.row = await rowText(k, p2); o.snap = (await snap(label, p2)).name;
        } finally { await p2.close(); await page.bringToFront(); }
        o.stored = stored(k);
        return o;
    };

    if (GAP) {
        const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js');
        for (const k of ['rG', 'rH']) {
        await signIn(page, U[k], {contextPath: cp}); await idle(page);
        const w = new ReviewWizardPage(page, cp, {privateBoxLabel: ojs ? 'For editor' : 'For editor only'});
        await w.goto(S1);
        const submit = page.getByRole('button', {name: 'Submit Review', exact: true});
        for (let i = 0; i < 6 && !(await submit.isVisible().catch(() => false)); i++) {
            if (await w.acceptButton.isVisible().catch(() => false)) await w.accept();
            else if (await w.saveAndContinueButton.isVisible().catch(() => false)) await w.saveAndContinueButton.click();
            else if (await w.continueToStep3Button.isVisible().catch(() => false)) await w.continueToStep3Button.click();
            await idle(page); await sleep(800);
        }
        await submit.waitFor({timeout: T}); await idle(page);
        const sec = page.locator('#reviewStep3Form .section').filter({hasText: k === 'rG' ? GQ[0] : GQ[1]}).last();
        await sec.getByRole(k === 'rG' ? 'radio' : 'checkbox', {name: 'Gamma', exact: true}).check();
        if (ojs) await page.locator('select#reviewerRecommendationId').selectOption({label: REC});
        await submit.click();
        await page.getByRole('dialog').filter({hasText: 'Are you sure you want to submit this review?'}).getByRole('button', {name: 'OK', exact: true}).click();
        await page.getByRole('heading', {name: 'Review Submitted'}).waitFor({timeout: T}); await idle(page);
        await snap(`${k}-submitted`); await signOut(page);
        }
    }

    await signIn(page, PARTS.length === 1 && PARTS[0] === 'assist' ? U.fc : U.ed, {contextPath: cp}); await idle(page);
    let who = PARTS.length === 1 && PARTS[0] === 'assist' ? 'fc' : 'ed';
    const as = async (k) => { if (who !== k) { await page.goto('about:blank'); await page.goto(app.url(`/index.php/${cp}/en/dashboard`)).catch(() => {}); await signOut(page).catch(() => {}); await signIn(page, U[k], {contextPath: cp}); await idle(page); who = k; } };

    await sect('form rF', async () => {
        await as('ed'); const o = {};
        await openWf(); await openRD('rF'); await openMR();
        o.opened = {...(await values()), snap: (await snap('rF-opened')).name};
        o.save = await save('rF-refused-empty');
        o.changes = await changes([
            ['FQ2 radio picked', () => field(FQ[1]).getByRole('radio', {name: 'Beta', exact: true}).check({force: true})],
            ['FQ3 box ticked', () => field(FQ[2]).getByRole('checkbox', {name: 'Beta', exact: true}).check({force: true})],
            ['FQ4 extended text typed', async () => { const id = await field(FQ[3]).locator('iframe').first().getAttribute('id'); await typeRich(id, 'Extended.'); }],
            ['FQ5 drop-down picked', () => field(FQ[4]).locator('select').selectOption({label: 'Beta'})],
            ['"I may have competing interests" ticked', () => mr().getByRole('radio', {name: CI_YES}).check({force: true})],
            ['FQ1, the required line, typed', async () => { await field(FQ[0]).locator('input[type=text]').fill('I5 answer'); await blur(); }],
            ...(ojs ? [['a "Recommendation" picked', () => recSelect().selectOption({label: REC})]] : []),
        ]);
        o.beforeSave = (await snap('rF-all-changed')).name;
        o.save2 = await save('rF-saved'); o.stored = stored('rF');
        fact('form rF', o);
    });
    await sect('form rO', async () => {
        await as('ed'); const o = {};
        await openWf(); await openRD('rO'); await openMR();
        await field(FQ[0]).locator('input[type=text]').fill('I5 only the required one'); await blur();
        if (ojs) await recSelect().selectOption({label: REC});
        o.save = await save('rO-optional-left-empty'); o.stored = stored('rO');
        if (o.save.windowOpen) o.cancel = await cancelMR('Yes', 'rO-warning');
        fact('form rO', o);
    });

    await sect('gap rG', async () => {
        await as('ed'); const o = {};
        const pick = () => field(GQ[0]).getByRole('radio', {name: 'Gamma', exact: true}).check({force: true});
        await openWf(); await openRD('rG'); await openMR();
        o.opened = await values();
        o.save = await save('rG-refused');
        o.jump = await jump();
        o.changes = await changes([
            ['GQ2 box ticked', () => field(GQ[1]).getByRole('checkbox', {name: 'Alpha', exact: true}).check({force: true})],
            ['GQ3 extended text typed', async () => typeRich(await field(GQ[2]).locator('iframe').first().getAttribute('id'), 'Extended.')],
            ['GQ4 drop-down picked', () => field(GQ[3]).locator('select').selectOption({label: 'Beta'})],
            ['"I may have competing interests" ticked', () => mr().getByRole('radio', {name: CI_YES}).check({force: true})],
            ['the "Competing Interests" box typed into', () => typeRich('competingInterests-control', 'A statement.')],
            ...(ojs ? [['another "Recommendation" picked', () => recSelect().selectOption({label: REC2})]] : []),
            ['GQ1 "Gamma" picked again', pick]]);
        o.cancel = await cancelMR('Yes', 'rG-warning');
        await openMR();
        o.reopened = {...(await state()), values: await values(), snap: (await snap('rG-reopened')).name};
        await typeRich(await field(GQ[2]).locator('iframe').first().getAttribute('id'), 'Only this.');
        o.saveOnlyOther = await save('rG-only-another-question');
        o.cancel2 = await cancelMR('Yes', 'rG-warning-2');
        await openMR(); await pick();
        o.save2 = await save('rG-saved'); o.stored = stored('rG');
        fact('gap rG', o);
    });
    await sect('gap rH', async () => {
        await as('ed'); const o = {};
        const box = (name) => field(GQ[1]).getByRole('checkbox', {name, exact: true});
        await openWf(); await openRD('rH');
        for (const [what, fn] of [['nothing', async () => {}], ['tickedAgain', () => box('Gamma').check({force: true})],
            ['tickedUnticked', async () => { await box('Gamma').check({force: true}); await box('Gamma').uncheck({force: true}); }],
            ['anotherBox', () => box('Alpha').check({force: true})],
            ['onlyAnotherQuestion', async () => typeRich(await field(GQ[2]).locator('iframe').first().getAttribute('id'), 'Only this.')]]) {
            await openMR(); await fn(); await sleep(300);
            const ticked = (await values()).ticked;
            o[what] = {ticked, ...(await save(`rH-${what}`))};
            log(what, JSON.stringify(ticked));
            if (!o[what].windowOpen) break;
            await cancelMR('Yes', `rH-${what}-warning`);
        }
        o.stored = stored('rH');
        fact('gap rH', o);
    });

    await sect('declined rD', async () => {
        await as('ed'); const o = {};
        await openWf(); o.row = await rowText('rD'); await openRD('rD'); await openMR();
        await typeRich('comments-control', 'I5 editor text.');
        if (ojs) await recSelect().selectOption({label: REC});
        o.filled = await state();
        o.save = await save('rD-refused');
        o.changes = await changes(freeFormSteps(`${t}-d.txt`));
        o.changedSnap = (await snap('rD-all-changed')).name;
        o.resent = await inSecondTab('rD', 'Resend Review Request', 'rD-resent-second-tab');
        o.afterResend = await changes([['nothing (the request re-sent in a second tab)', async () => null], ['the comment typed into again', () => typeRich('comments-control', ' Again.')]]);
        o.cancelNo = {...(await cancelMR('No', 'rD-warning')), ...(await state())};
        o.valuesBefore = await values();
        o.cancelYes = await cancelMR('Yes', 'rD-warning-yes');
        if (!(await rd().isVisible().catch(() => false))) await openRD('rD');
        o.viewAfterCancel = (await snap('rD-view-after-cancel')).name;
        await openMR();
        o.reopened = {...(await state()), values: await values(), snap: (await snap('rD-reopened')).name};
        await typeRich('comments-control', 'I5 typed again.');
        if (ojs) await recSelect().selectOption({label: REC});
        o.save2 = await save('rD-saved-after-resend'); o.stored = stored('rD');
        fact('declined rD', o);
    });
    await sect('declined rE', async () => {
        await as('ed'); const o = {};
        await openWf(); await openRD('rE'); await openMR();
        await typeRich('comments-control', 'I5 first.');
        if (ojs) await recSelect().selectOption({label: REC});
        o.save = await save('rE-refused');
        o.cancel = await cancelMR('Yes', 'rE-warning');
        await openMR();
        o.reopened = {...(await state()), values: await values()};
        await typeRich('comments-control', 'I5 second.');
        if (ojs) await recSelect().selectOption({label: REC});
        o.save2 = await save('rE-refused-again'); o.stored = stored('rE');
        fact('declined rE', o);
    });

    await sect('stale rA', async () => {
        await as('ed'); const o = {};
        await openWf(); await openRD('rA'); await openMR();
        await typeRich('comments-control', 'I5 editor text.');
        if (ojs) await recSelect().selectOption({label: REC});
        o.cancelled = await inSecondTab('rA', 'Cancel Reviewer', 'rA-cancelled-second-tab');
        o.save = await save('rA-refused');
        o.changes = await changes(freeFormSteps(null));
        o.cancel = await cancelMR('Yes', 'rA-warning'); o.after = (await snap('rA-after-cancel')).name;
        fact('stale rA', o);
    });
    await sect('stale rU', async () => {
        await as('ed'); const o = {};
        await openWf(); await openRD('rU'); await openMR();
        await typeRich('comments-control', 'I5 editor text.');
        if (ojs) await recSelect().selectOption({label: REC});
        o.unassigned = await inSecondTab('rU', 'Unassign Reviewer', 'rU-unassigned-second-tab');
        o.save = await save('rU-refused');
        o.top = (await page.locator('[data-cy="dialog"]').allInnerTexts()).map((x) => flat(x, 300));
        await page.locator('[data-cy="dialog"]').getByRole('button', {name: 'OK', exact: true}).last().click({timeout: 5000}).catch(() => {});
        await sleep(500);
        o.afterOk = await state();
        fact('stale rU', o);
    });

    await sect('rec rS', async () => {
        if (!ojs) return;
        await as('ed'); const o = {};
        await openWf(); await openRD('rS'); await openMR();
        o.opened = await values();
        o.emptied = await changes([['"Recommendation" set to its first choice', () => recSelect().selectOption({index: 0})]]);
        o.valuesEmptied = await values();
        o.save = await save('rS-rec-emptied');
        if (o.save.windowOpen) {
            o.changes = await changes([['the comment typed into', () => typeRich('comments-control', ' More.')],
                ['"I may have competing interests" ticked', () => mr().getByRole('radio', {name: CI_YES}).check({force: true})],
                ['a "Recommendation" picked', () => recSelect().selectOption({label: REC2})]]);
            o.save2 = await save('rS-rec-saved');
        }
        o.stored = stored('rS');
        fact('rec rS', o);
    });

    for (const k of ['mg', 'se']) await sect(`levels ${k}`, async () => {
        await as(k); const o = {};
        await openWf(); await openRD('rE'); await openMR();
        await typeRich('comments-control', 'I5 by another level.');
        if (ojs) await recSelect().selectOption({label: REC});
        o.save = await save(`levels-${k}-refused`);
        o.jump = await jump();
        o.changes = await changes(freeFormSteps(null));
        o.cancel = await cancelMR('Yes', `levels-${k}-warning`);
        await openMR(); o.reopened = await state();
        fact(`levels ${k}`, o);
        await cancelMR('Yes', `levels-${k}-left`);
    });

    await sect('off rS', async () => {
        if (!ojs) return;
        await as('ed'); const o = {}, OFF = 'See Comments';
        await openWf(); await openRD('rS'); await openMR();
        const B = await launch(app);
        const {ReviewSettingsPage} = require('../../../pages/ReviewSettingsPages.js');
        await signIn(B.page, U.mg, {contextPath: cp}); await idle(B.page);
        const st = new ReviewSettingsPage(B.page, cp);
        await st.goto('Reviewer Recommendations'); await idle(B.page);
        const tb = st.recommendations;
        await tb.tick(tb.row(OFF)).click();
        await tb.answerConfirm(`Are you sure you want to deactivate the recommendation ${OFF}`, 'Yes'); await idle(B.page);
        o.switchedOff = {ticked: await tb.tick(tb.row(OFF)).isChecked(), snap: (await snap('off-settings', B.page)).name};
        await page.bringToFront();
        await recSelect().selectOption({label: OFF});
        o.save = await save('off-refused');
        o.changes = await changes([...freeFormSteps(null).slice(0, 3), ['a file uploaded', () => upload(`${t}-o.txt`)],
            ['another "Recommendation" picked', () => recSelect().selectOption({label: REC2})]]);
        o.save2 = await save('off-saved'); o.stored = stored('rS');
        fact('off rS', o);
    });

    await sect('assist rS', async () => {
        await as('fc'); const o = {};
        const okError = async () => {
            const e = page.locator('[data-cy="dialog"]').filter({hasText: 'The current role does not have access'}).last();
            const r = {text: flat(await e.innerText({timeout: 8000}).catch(() => null), 300)};
            await e.getByRole('button', {name: 'OK', exact: true}).click({timeout: 8000}).catch((x) => { r.error = flat(x.message, 100); });
            await sleep(500); return r;
        };
        await openWf(); await openRD('rS'); await openMR();
        await typeRich('comments-control', ' Assistant text.');
        o.save = await save('assist-refused'); o.dialog = await okError(); o.afterOk = await state();
        o.changes = await changes(freeFormSteps(null));
        o.save2 = await save('assist-refused-again'); o.dialog2 = await okError(); o.afterOk2 = await state();
        o.cancel = await cancelMR('Yes', 'assist-warning');
        await openMR();
        o.reopened = {...(await state()), values: await values(), snap: (await snap('assist-reopened')).name};
        o.stored = stored('rS');
        fact('assist rS', o);
    });
    log('done');
});
