// U31 on stable-3_5_0, claim check K2 (2026-12-29): the wizard's "Reviewer Suggestions" step as the author, the
// "Add Reviewer Suggestion" / "Edit" window and its boxes, "Delete", the Review step, after "Submit", languages, the guidance
// text, ORCID, one person suggested twice. Spec: lines/stable-3_5_0/docs/specs/U31-reviewer-suggestions.md, Fields, Rules 1 to
// 7 and 13, Settings bullets 2 to 4, register A2 A4 A6 A7 A11, note t21. OJS and OMP (a preprint server has no such step).
// Records; asserts nothing.
//
// Run per app, twice (PROBE_RUN=s1, then s2), one PART per call or a comma list (default: all, about 25 min):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U31-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=window bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U31-stable-3_5_0/K2/k2.js        (omp; s2)
// PART:
//   window    t21 (the refusals, the count, "Jump to next error"), each required box, the address, the twins, "Edit", the ways
//             out with the caret in and out, "Delete", a reload
//   review    the Review step, "Save for Later", its "Edit", no suggestion, "Submit"; then the author's stages, the old address,
//             the browser's Back, a second tab left on the step; the managers' panel as control
//   orcid     the ORCID tab off, on, off; the "ORCID iD" box and its refusals; where the iD shows; the created reviewer
//   lang      French under "Forms" ticked on screen; the French boxes; a journal whose language is French; French screens
//   guidance  the "For Reviewer Suggestion" box: the default, a custom text, emptied; a journal made on "Create Journal"
//   twin      A6 and A12: one person twice in other capitals, both added; a suggestion against an account in other capitals
// Every part seeds its own scratch contexts (tag prefix u31vk2). Helpers of the wizard and of a signed-in session come from
// ../../U21-stable-3_5_0/K4/lib.js, page objects from lines/stable-3_5_0/shared/playwright/pages/ReviewerSuggestionPages.js.
// Outputs: .reports/U31-stable-3_5_0/ccK2/facts-<part>-<run>-<app>.json and <part>-<who>-<nn>-<name>-<run>-<app>.{json,png}.
const path = require('path');
const {forEachApp, record, loc, note, idle, sql, tag} = require('../../../probe');
const {kit, T, sleep, flat, rel} = require('../../U21-stable-3_5_0/K4/lib.js');
const LINE = path.resolve(__dirname, '../../../../..');

const ALL = ['window', 'review', 'orcid', 'lang', 'guidance', 'twin'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const STEP = 'Reviewer Suggestions';
const OID = 'https://orcid.org/0000-0002-1825-0097';

forEachApp(async (app) => {
    if (app.name === 'ops') { console.log('[ops] no such step; skipped'); return; }
    const K = kit(app);
    const {isOJS, isOMP, ED, user} = K;
    const P = require(path.join(LINE, 'shared/playwright/pages/ReviewerSuggestionPages.js'));
    const log = (...a) => console.log(`[k2 ${process.env.PROBE_RUN} ${app.name}]`, ...a);

    async function part(name, fn) {
        if (!PARTS.includes(name)) return;
        const F = {}, open = [], t0 = Date.now();
        const sess = async (who, ctx) => { const S = await K.session(who, ctx, `${name}-${who.replace(ctx, '') || who}${open.length}`); open.push(S); return S; };
        const sect = async (k, f) => {
            const o = (F[k] = {});
            try { await f(o); } catch (e) { o.FAILED = flat(e.stack || e.message, 700); log(`${name}.${k} FAILED ${flat(e.message, 250)}`); for (const S of open) if (!S.page.isClosed()) await S.snap(`FAILED-${k.replace(/\W+/g, '-')}`).catch(() => {}); }
            record(`facts-${name}`, F);
        };
        try { await fn(sect, sess); } catch (e) { F.FAILED = flat(e.stack || e.message, 700); log(`${name} FAILED ${flat(e.message, 300)}`); }
        F.browserDialogs = open.flatMap((S) => S.dialogs); F.crashes = open.flatMap((S) => S.errors);
        for (const S of open) await S.close().catch(() => {});
        record(`facts-${name}`, F);
        log(`${name} ${Math.round((Date.now() - t0) / 1000)} s, crashes ${F.crashes.length}, failed ${Object.keys(F).filter((k) => F[k] && F[k].FAILED)}`);
    }
    async function context(k, {context: c = {}, ...extra} = {}) {
        const t = tag(`u31vk2${k}`);
        const C = await app.api.createContext({tag: t, context: {name: `U31 K2 ${k} ${t}`, contactName: 'K2 Contact', contactEmail: `${t}c@mail.test`, ...c}, users: [
            user(t, 'au', ['author'], 'Ava', 'Author'), user(t, 'mg', ['manager'], 'Mira', 'Manager'), user(t, 'ed', ['editor'], 'Edda', 'Editor'),
            user(t, 'rv', ['externalReviewer'], 'Rowan', 'Reviewer')], review: {reviewerSuggestionEnabled: true}, ...extra});
        return {t, ctx: C.path || t};
    }
    const draft = (C, k, extra) => K.seed(C, k, `${C.t}au`, extra);
    const toStep = async (S, id) => { await K.open(S, id); await reach(S.page); return new P.ReviewerSuggestionStep(S.page); };

    /** "Reviewer Suggestions" from whatever step the draft reopened on: its pill when it can be pressed, "Continue" otherwise. */
    async function reach(p) { if ((await K.curStep(p)) === 'Review') await K.railTo(p, STEP); else await K.toReview2(p, STEP); }

    // ---- reads
    const entries = (p) => p.locator('.listPanel--reviewerSuggestions .listPanel__item').evaluateAll((els) => els.map((e) => ({text: e.innerText.replace(/\s*\n\s*/g, ' / ').trim(), badge: [...e.querySelectorAll('.pkpBadge')].map((b) => b.innerText.trim()), buttons: [...e.querySelectorAll('button')].map((b) => `${b.innerText.trim()} @${Math.round(b.getBoundingClientRect().left)}`), textAt: Math.round(e.getBoundingClientRect().left)})));
    const notices = (p) => p.locator('.app__notifications .pkpNotification').evaluateAll((e) => e.map((n) => n.innerText.replace(/\s+/g, ' ').trim()));
    /** The window: its boxes in order with help and message, the foot with where each part stands, "Save". */
    const win = (p) => p.evaluate(() => {
        const fold = (s) => (s || '').replace(/\s+/g, ' ').trim();
        const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); };
        const form = [...document.querySelectorAll('[role="dialog"] form')].filter((f) => f.querySelector('[id*="suggestionReason"]')).pop();
        if (!form) return {open: false, dialogs: [...document.querySelectorAll('[role="dialog"]')].filter((d) => d.getClientRects().length).map((d) => fold(d.innerText).slice(0, 300))};
        const d = form.closest('[role="dialog"]'), foot = form.querySelector('.pkpFormPage__footer'), errs = foot && foot.querySelector('.pkpFormErrors');
        const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const save = [...foot.querySelectorAll('button')].find((b) => fold(b.innerText) === 'Save' || /Enregistrer/.test(b.innerText));
        const sr = errs && errs.querySelector('ul');
        return {
            open: true, title: fold((d.querySelector('h1') || d.querySelector('h2') || {}).innerText),
            fields: [...form.querySelectorAll('.pkpFormField')].filter(vis).filter((e) => !e.parentElement.closest('.pkpFormField')).map((e) => ({
                label: fold((e.querySelector('.pkpFormFieldLabel, legend, label') || {}).innerText), help: fold((e.querySelector('.pkpFormField__description') || {}).innerText),
                controls: [...e.querySelectorAll('input:not([type=submit]), iframe')].map((i) => `${i.id}${vis(i) ? '' : ' (hidden)'}${i.value ? `=${i.value}` : ''}`),
                message: [...e.querySelectorAll('.pkpFieldError')].map((x) => fold(x.innerText)), tooltip: fold((e.querySelector('.tooltipButton, .pkpTooltip, [class*="ooltip"]') || {}).textContent)})),
            languages: [...form.querySelectorAll('.pkpFormLocales button, .pkpFormLocales__locale')].map((b) => fold(b.innerText)),
            foot: {text: fold(foot.innerText), at: box(foot), errors: errs ? {firstText: fold([...errs.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ')), at: box(errs), readerList: {class: sr.className, at: box(sr), items: [...sr.querySelectorAll('button')].map((b) => fold(b.innerText))}, jump: {text: fold(errs.querySelector('.pkpFormErrors__goTo').innerText), at: box(errs.querySelector('.pkpFormErrors__goTo'))}} : null},
            firstInView: (() => { const h = d.querySelector('h1').getBoundingClientRect().bottom + 20; const x = [...form.querySelectorAll('.pkpFormField')].find((e) => e.getBoundingClientRect().bottom > h + 30); return x && fold((x.querySelector('.pkpFormFieldLabel, legend, label') || {}).innerText); })(), window: box(d), view: [innerWidth, innerHeight], save: save ? {disabled: save.disabled, at: box(save)} : null, focus: document.activeElement && (document.activeElement.id || document.activeElement.tagName),
        };
    });
    const press = async (S, name = 'Save') => { // the window's button alone; what went out and what the page said
        const p = S.page, t0 = Date.now(); const b = p.getByRole('dialog').last().getByRole('button', {name, exact: true});
        if (await b.isDisabled()) return {disabled: true};
        await b.click(); await sleep(700); const said = await notices(p); await idle(p); await sleep(500);
        return {sent: S.brief(t0).map((x) => flat(x, 420)), notices: [...new Set([...said, ...(await notices(p))])]};
    };
    const messages = (w) => (w.open ? {messages: Object.fromEntries(w.fields.filter((f) => f.message.length).map((f) => [f.label, f.message.join(' / ')])), foot: w.foot.errors && w.foot.errors.firstText, list: w.foot.errors && w.foot.errors.readerList.items, save: w.save.disabled ? 'disabled' : 'enabled'} : {closed: true});
    const G = (t, n, extra = {}) => ({givenName: n, familyName: `${n}son`, email: `${n.toLowerCase()}.${t}@mail.test`, affiliation: `${n} College`, reason: `${n} knows the field.`, ...extra});
    const add = async (S, step, v) => { const w = await step.openAdd(); await w.fill(v); const r = await press(S); return {...r, window: messages(await win(S.page))}; };
    const typed = async (w, label, v) => { const b = w.dialog().getByRole('textbox', {name: label}).first(); await b.click(); await b.press('Control+A'); if (v) await b.pressSequentially(v); else await b.press('Delete'); };

    // ================================================================== window
    await part('window', async (sect, sess) => {
        const C = await context('w'); const D = await draft(C, 'd1'), D2 = await draft(C, 'd2');
        const S = await sess(`${C.t}au`, C.ctx), p = S.page; let step, w;
        await sect('step', async (o) => {
            step = await toStep(S, D.id); o.step = await K.readStep(p); o.entries = await entries(p); o.panel = flat(await step.panel().innerText(), 300); o.snap = (await S.snap('step-empty', o)).id;
            await loc(p, 'wizard: the step\'s panel', p.locator('.listPanel--reviewerSuggestions')); await loc(p, 'wizard: "Add Reviewer Suggestion"', step.addButton());
        });
        await sect('empty save', async (o) => {
            w = await step.openAdd(); await P.waitForTinyMce(p, 'suggestionReason'); o.opened = await win(p); o.openedSnap = (await S.snap('add-opened', o.opened)).id;
            Object.assign(o, await press(S)); o.after = await win(p); o.snap = (await S.snap('add-saved-empty', o.after)).id;
            await loc(p, 'suggestion window: the error count', w.dialog().locator('.pkpFormErrors')); await loc(p, 'suggestion window: a box\'s message', w.fieldErrors());
        });
        await sect('jump', async (o) => {
            const at = async () => { await sleep(900); const x = await win(p); return {firstInView: x.firstInView, foot: x.foot.at, focus: x.focus}; }; o.before = await at(); for (const k of ['first', 'second', 'third']) { await w.jumpToNextErrorButton().click(); o[k] = await at(); }
            const l = w.dialog().getByRole('button', {name: /^Go to Affiliation/}); await l.focus(); await p.keyboard.press('Enter'); await sleep(900); const x = await win(p); o.listEntry = {firstInView: x.firstInView, focus: x.focus, at: x.foot.at}; o.snap = (await S.snap('add-jumped')).id;
        });
        await sect('one by one', async (o) => {
            await typed(w, /^Given Name/, 'K'); o.given1 = messages(await win(p)); await typed(w, /^Given Name/, ''); o.givenEmptiedAgain = messages(await win(p));
            await typed(w, /^Family Name/, 'x'); o.familyTyped = messages(await win(p)); await typed(w, /^Family Name/, '');
            await typed(w, /^Email/, 'n'); o.email1 = messages(await win(p)); await typed(w, /^Affiliation/, 'A'); const last = await win(p); o.affiliation1 = messages(last); o.oneLeft = last.foot; o.oneSnap = (await S.snap('add-one-error', last)).id;
            const body = w.reasonBody(); await body.click(); await p.keyboard.type('R'); await sleep(500); o.reason1 = messages(await win(p)); o.noneSnap = (await S.snap('add-none-flagged')).id;
            o.saveWithGivenEmpty = {...(await press(S)), after: messages(await win(p))}; await S.snap('add-second-refusal');
        });
        await sect('address', async (o) => {
            await typed(w, /^Given Name/, 'Kay'); for (const v of ['not-an-email', 'kay@', `kay.${C.t}@mail.test extra`]) { await typed(w, /^Email/, v); o[v] = {...(await press(S)), after: messages(await win(p))}; } await S.snap('add-bad-email');
            await typed(w, /^Email/, `kay.${C.t}@mail.test`); await w.affiliation().fill('Kay College'); await w.fillReason('Kay knows the field.'); o.good = {...(await press(S)), after: messages(await win(p))}; o.entries = await entries(p); o.snap = (await S.snap('one-entry', o)).id;
        });
        await sect('blanks', async (o) => { // only spaces in a required box
            w = await step.openAdd(); await w.fill(G(C.t, 'Blank', {givenName: '   ', affiliation: '  '})); o.pressed = await press(S); const x = await win(p); o.after = messages(x); o.snap = (await S.snap('add-only-spaces', x)).id; if (x.open) { await w.givenName().fill('Blank'); o.oneChanged = messages(await win(p)); await w.affiliation().fill('Blank College'); o.bothChanged = messages(await win(p)); await w.close(); } o.entries = (await entries(p)).map((e) => e.text);
        });
        await sect('twins', async (o) => {
            w = await step.openAdd(); await w.fill(G(C.t, 'Lee', {email: `kay.${C.t}@mail.test`})); o.exact = {...(await press(S)), after: messages(await win(p))}; o.exactSnap = (await S.snap('add-taken')).id;
            await typed(w, /^Email/, `KAY.${C.t}@Mail.test`); o.capitals = {...(await press(S)), after: messages(await win(p))}; o.entries = (await entries(p)).map((e) => e.text); o.snap = (await S.snap('twin-listed')).id;
            o.other = await add(S, step, G(C.t, 'Mia')); w = await step.openAdd(); await w.fill(G(C.t, 'Noa')); const t0 = Date.now(); await w.saveButton().dblclick(); await sleep(2500); await idle(p); o.doubleClick = {sent: S.brief(t0).map((x) => flat(x, 300)), after: messages(await win(p)), listed: (await entries(p)).filter((e) => /Noa/.test(e.text)).length};
        });
        await sect('edit', async (o) => {
            const row = () => step.entry(`mia.${C.t}@mail.test`); o.before = (await entries(p)).map((e) => e.text); w = await step.openEdit(row()); await P.waitForTinyMce(p, 'suggestionReason'); await sleep(500); const x = await win(p); o.window = x; o.reason = flat(await w.reasonBody().innerText()); o.snap = (await S.snap('edit-opened', x)).id;
            await w.email().fill(`kay.${C.t}@mail.test`); o.taken = {...(await press(S)), after: messages(await win(p))}; o.takenSnap = (await S.snap('edit-taken')).id;
            await w.email().fill(`mia2.${C.t}@mail.test`); await w.givenName().fill('Miriam'); o.saved = {...(await press(S)), after: messages(await win(p))}; o.after = (await entries(p)).map((e) => e.text); o.afterSnap = (await S.snap('edit-saved')).id;
            w = await step.openEdit(step.entry(`mia2.${C.t}@mail.test`)); await P.waitForTinyMce(p, 'suggestionReason'); await w.affiliation().fill(''); o.emptied = {...(await press(S)), after: messages(await win(p))}; await w.close();
        });
        const leave = async (kind, inBox, how) => {
            const x = {}; w = kind === 'Edit' ? await step.openEdit(step.entry(`mia2.${C.t}@mail.test`)) : await step.openAdd(); await P.waitForTinyMce(p, 'suggestionReason'); await w.familyName().fill('Unsaved'); await w.familyName().click();
            if (!inBox) { await w.dialog().getByRole('heading').first().click(); await sleep(300); }
            const n = S.dialogs.length, t0 = Date.now(); x.focus = (await win(p)).focus;
            if (how === 'Close') await w.closeButton().click(); else if (how === 'Escape') await p.keyboard.press('Escape'); else { const d = (await win(p)).window; await p.mouse.click(Math.max(5, d[0] - 60), 400); }
            await sleep(1500); await idle(p); const y = await win(p); x.window = y.open ? 'still open' : 'closed'; x.asked = y.open ? null : y.dialogs; x.browser = S.dialogs.slice(n).map((d) => d.message); x.sent = S.brief(t0); x.notices = await notices(p); x.snap = (await S.snap(`left-${kind}-${how}-${inBox ? 'in' : 'out'}`)).id;
            if (y.open) { await w.close().catch(() => {}); } x.entries = (await entries(p)).map((e) => e.text).filter((e) => /Unsaved/.test(e)); return x;
        };
        await sect('ways out', async (o) => { for (const kind of ['Add', 'Edit']) for (const how of ['Close', 'Escape', 'beside']) for (const inBox of [true, false]) o[`${kind}, ${how}, caret ${inBox ? 'in' : 'out'}`] = await leave(kind, inBox, how); w = await step.openAdd(); await P.waitForTinyMce(p, 'suggestionReason'); const x = await win(p); o.reopenedAdd = x.fields.map((f) => f.controls); await w.close(); });
        await sect('page left', async (o) => { // the window open with typing in it, the page reloaded
            w = await step.openAdd(); await w.familyName().fill('Unsaved'); await sleep(200); const n = S.dialogs.length; await p.reload(); await K.loaded(p); o.asked = S.dialogs.slice(n); o.step = await K.curStep(p); await reach(p); o.entries = (await entries(p)).map((e) => e.text); o.snap = (await S.snap('after-reload')).id; o.stored = sql(app, `select email from reviewer_suggestions where submission_id=${D.id} order by 1`);
        });
        await sect('delete', async (o) => {
            const row = () => step.entry(`noa.${C.t}@mail.test`); let d = await step.openDelete(row()); o.question = flat(await d.innerText(), 400); o.title = await d.getByRole('heading').allInnerTexts(); o.buttons = await d.getByRole('button').allInnerTexts(); o.snap = (await S.snap('delete-asked')).id;
            await d.getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(800); o.cancelled = await row().count(); d = await step.openDelete(row()); await p.keyboard.press('Escape'); await sleep(900); o.escape = {listed: await row().count(), open: await d.count()}; if (await d.count()) await d.getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(600);
            d = await step.openDelete(row()); const t0 = Date.now(); await d.getByRole('button', {name: 'Delete Reviewer Suggestion', exact: true}).click(); await sleep(1500); await idle(p); o.confirmed = {sent: S.brief(t0), listed: await row().count(), open: await d.count(), notices: await notices(p)}; o.afterSnap = (await S.snap('deleted')).id;
            await p.reload(); await K.loaded(p); await reach(p); o.afterReload = (await entries(p)).map((e) => e.text); o.again = await add(S, step, G(C.t, 'Noa'));
        });
        await sect('other draft', async (o) => { step = await toStep(S, D2.id); o.sameAddress = await add(S, step, G(C.t, 'Kay')); o.self = await add(S, step, G(C.t, 'Ava', {email: `${C.t}au@mail.test`})); o.entries = await entries(p); o.snap = (await S.snap('other-draft')).id; });
    });

    // ================================================================== review
    const block = (p) => p.locator('.submissionWizard__reviewPanel').filter({has: p.locator('h3', {hasText: /^\s*Reviewer Suggestions\s*$/})}).evaluate((e) => ({
        heading: [...e.querySelectorAll('h1,h2,h3,h4,h5')].map((h) => `${h.tagName} ${h.innerText.trim()}`), buttons: [...e.querySelectorAll('button')].map((b) => b.innerText.trim()), warning: [...e.querySelectorAll('.pkpNotification')].map((n) => n.innerText.replace(/\s+/g, ' ').trim()), text: e.innerText.replace(/\s*\n\s*/g, ' / ').trim()})).catch((e) => ({absent: flat(e.message, 100)}));
    const PANEL = /Reviewers Suggested by Author|Reviewer Suggestions/;
    const workflow = async (S, list, id, name) => {
        const p = S.page; await p.goto('about:blank'); await p.goto(S.url(`/dashboard/${list}?workflowSubmissionId=${id}`)); await idle(p); await sleep(1500); await idle(p);
        const o = {}; const read = async (k) => { const {id: snap, s} = await S.snap(`${name}-${k.toLowerCase().replace(/\W+/g, '-')}`); const text = (s.text && s.text.dialog) || ''; o[k] = {snap, heading: (text.match(/Workflow: [^\n]+|Publication: [^\n]+/i) || [])[0], panel: PANEL.test(text) || PANEL.test(JSON.stringify(s.aria || '')), names: /Kayson|Leeson/.test(text)}; };
        await read('landing'); const d = p.getByRole('dialog').first(); const menu = await d.getByRole('treeitem').evaluateAll((els) => els.map((e) => (e.querySelector('a') || e).innerText.replace(/\s+/g, ' ').trim())).catch(() => []); o.menu = menu; let n = 0;
        for (const label of menu) { if (/^(Workflow|Publication|Review Round \d+)$/.test(label)) continue; const a = d.getByRole('treeitem', {name: label, exact: true}).getByRole('link', {name: label, exact: true}).first(); try { await a.click({timeout: 6000}); await idle(p); await sleep(700); await read(`${++n} ${label}`); const err = p.getByRole('dialog').filter({hasText: /^Error|does not have access/}).last(); if (await err.count()) { const ok = err.getByRole('button', {name: 'OK', exact: true}); if (await ok.count()) { o[`${n} ${label}`].error = flat(await err.innerText(), 200); await ok.click(); await sleep(500); } } } catch (e) { o[label] = {why: flat(e.message, 120)}; } }
        return o;
    };
    await part('review', async (sect, sess) => {
        const C = await context('r'); const D = await draft(C, 'd1'), E = await draft(C, 'd2'), H = await draft(C, 'd3'), B = await draft(C, 'd4');
        const R = await app.api.createSubmission({tag: `${C.t}r`, context: C.ctx, submitter: `${C.t}au`, title: `K2 r ${C.t}`, decisions: ['sendExternalReview'], reviewerSuggestions: [{givenName: 'Kay', familyName: 'Kayson', email: `kr.${C.t}@mail.test`, affiliation: 'Kay College'}]});
        const S = await sess(`${C.t}au`, C.ctx), p = S.page; let step;
        await sect('two listed', async (o) => {
            step = await toStep(S, D.id); await add(S, step, G(C.t, 'Kay')); await add(S, step, G(C.t, 'Lee')); await K.toReview2(p, 'Review'); await idle(p); await sleep(600); o.block = await block(p); o.all = await K.readReview(p); o.snap = (await S.snap('two-listed', o)).id; await loc(p, 'Review step: the "Reviewer Suggestions" block', step.reviewBlock());
            await step.reviewBlockEditButton().click(); await sleep(900); o.editLands = await K.where(p); o.editSnap = (await S.snap('block-edit')).id; o.entries = (await entries(p)).map((e) => e.text);
        });
        await sect('saved for later', async (o) => { o.saved = await K.savedForLater(S, 'footer', 'later'); o.reopened = await K.fromMySubmissions(S, D.title, 'later'); await reach(p); o.entries = (await entries(p)).map((e) => e.text); o.snap = (await S.snap('later-step')).id; });
        await sect('saved, no Continue', async (o) => { // one added and the page left at once
            step = await toStep(S, B.id); o.add = await add(S, step, G(C.t, 'Kay')); await p.goto('about:blank'); await toStep(S, B.id); o.entries = (await entries(p)).map((e) => e.text); });
        await sect('none', async (o) => { await toStep(S, E.id); await K.next(p); await sleep(600); o.block = await block(p); o.snap = (await S.snap('none-review', o)).id; const s = await K.pressSubmit(S, 'none'); o.complete = s.complete; o.question = s.question; o.pressed = s.snap; });
        let H2, step2;
        await sect('submit', async (o) => { // a second tab of the same browser left on the step of d3
            step = await toStep(S, H.id); await add(S, step, G(C.t, 'Kay')); await add(S, step, G(C.t, 'Lee'));
            H2 = await p.context().newPage(); S.attach(H2); await H2.goto(S.wizard(H.id)); await K.loaded(H2); await reach(H2); step2 = new P.ReviewerSuggestionStep(H2);
            await K.toReview2(p, 'Review'); const s = await K.pressSubmit(S, 'submit'); o.complete = s.complete; o.text = s.text; o.snap = s.snap;
            await p.goBack().catch((e) => { o.back = flat(e.message, 100); }); await idle(p).catch(() => {}); await sleep(1500); o.browserBack = {url: rel(p.url()), h1: flat(await p.locator('h1').first().innerText().catch(() => null)), step: await K.curStep(p), entries: await entries(p).catch(() => []), snap: (await S.snap('browser-back')).id};
            o.oldAddress = await K.visit(S, S.wizard(H.id), 'old-address');
        });
        await sect('second tab', async (o) => {
            const T2 = {...S, page: H2}; const snap2 = (n, f) => S.snap(n, f, H2).then((x) => x.id); let w = await step2.openAdd(); await w.fill(G(C.t, 'Mia')); o.add = {...(await press(T2)), after: messages(await win(H2))}; o.addSnap = await snap2('stale-add'); await w.close().catch(() => {});
            w = await step2.openEdit(step2.entry(`lee.${C.t}@mail.test`)).catch((e) => { o.edit = flat(e.message, 200); }); if (w) { await P.waitForTinyMce(H2, 'suggestionReason'); await w.givenName().fill('Leah'); o.edit = {...(await press(T2)), after: messages(await win(H2))}; o.editSnap = await snap2('stale-edit'); await w.close().catch(() => {}); } else o.editSnap = await snap2('stale-edit');
            const d = await step2.openDelete(step2.entry(`lee.${C.t}@mail.test`)); const t0 = Date.now(); await d.getByRole('button', {name: 'Delete Reviewer Suggestion', exact: true}).click(); await sleep(1800); await idle(H2); o.delete = {sent: S.brief(t0), listed: await step2.entry(`lee.${C.t}@mail.test`).count(), dialogs: (await win(H2)).dialogs, notices: await notices(H2), snap: await snap2('stale-delete')};
            o.stored = sql(app, `select reviewer_suggestion_id, email from reviewer_suggestions where submission_id=${H.id} order by 1`); await H2.close();
        });
        await sect('author view', async (o) => { o.submitted = await workflow(S, 'mySubmissions', H.id, 'au-with'); o.none = await workflow(S, 'mySubmissions', E.id, 'au-none'); o.inReview = await workflow(S, 'mySubmissions', R.submissionId, 'au-review'); });
        await sect('manager view', async (o) => { const M = await sess(`${C.t}mg`, C.ctx); o.submitted = await workflow(M, 'editorial', H.id, 'mg-with'); o.none = await workflow(M, 'editorial', E.id, 'mg-none'); o.inReview = await workflow(M, 'editorial', R.submissionId, 'mg-review'); });
    });

    // ================================================================== orcid
    const orcidTab = async (M, on) => { // Settings › Users & Roles › "ORCID"; ticks or unticks and saves when asked to
        const p = M.page; await p.goto('about:blank'); await p.goto(M.url('/management/settings/access')); await idle(p); await p.getByRole('tab', {name: 'ORCID', exact: true}).click(); await idle(p); await sleep(700);
        const f = p.locator('#orcidSettings'), b = f.getByRole('checkbox', {name: 'Enable ORCID functionality', exact: true}); await b.waitFor({timeout: T}); const o = {heading: flat(await p.locator('h1').first().innerText()), arrives: await b.isChecked()};
        if (on !== undefined) { await b.setChecked(on); await sleep(300); if (on) for (const [n, v] of [['orcidClientId', 'APP-K2'], ['orcidClientSecret', 'secret']]) { const i = f.locator(`input[name="${n}"]`); if (await i.count() && !(await i.inputValue())) await i.fill(v); } const t0 = Date.now(); await f.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1200); await idle(p); o.sent = M.since(t0).map((w) => `${w.op} ${w.url} ${w.status} ${w.body || ''}`); o.now = await b.isChecked(); }
        o.snap = (await M.snap(`orcid-tab-${on === undefined ? 'read' : on ? 'on' : 'off'}`)).id; return o;
    };
    await part('orcid', async (sect, sess) => {
        const N = await context('n'), C = await context('o', {orcid: {enabled: true}}); const dn = await draft(N, 'd1'), dc = await draft(C, 'd1');
        const fieldsOf = async (S, id, name) => { const step = await toStep(S, id); const w = await step.openAdd(); await P.waitForTinyMce(S.page, 'suggestionReason'); const x = await win(S.page); const snap = (await S.snap(name, x)).id; await w.close(); return {snap, fields: x.fields.map((f) => `${f.label} [${f.message}]`)}; };
        await sect('a new journal', async (o) => { const M = await sess(`${N.t}mg`, N.ctx), S = await sess(`${N.t}au`, N.ctx); o.tab = await orcidTab(M); o.off = await fieldsOf(S, dn.id, 'orcid-never'); o.on = await orcidTab(M, true); o.after = await fieldsOf(S, dn.id, 'orcid-ticked'); o.offAgain = await orcidTab(M, false); o.afterOff = await fieldsOf(S, dn.id, 'orcid-unticked'); });
        const S = await sess(`${C.t}au`, C.ctx), p = S.page; let step;
        await sect('the box', async (o) => {
            step = await toStep(S, dc.id); const w = await step.openAdd(); await P.waitForTinyMce(p, 'suggestionReason'); o.window = await win(p); const tip = w.dialog().locator('.pkpFormField').filter({hasText: 'ORCID iD'}).locator('.tooltipButton').first(); if (await tip.count()) { await tip.hover(); await sleep(900); o.tooltip = flat(await p.locator('.v-popper__popper, [role=tooltip], .tooltip').last().innerText().catch(() => null), 500); } o.snap = (await S.snap('orcid-box', o)).id;
            await w.fill(G(C.t, 'Orla')); for (const v of ['1234', '0000-0002-1825-0097', 'http://orcid.org/0000-0002-1825-0097', 'orcid.org/0000-0002-1825-0097', 'https://orcid.org/0000-0002-1825-0098', `${OID}/`]) { if (!(await win(p)).open) { o[v] = 'window gone'; continue; } await typed(w, /ORCID/, v); o[v] = {...(await press(S)), after: messages(await win(p))}; } await S.snap('orcid-refused');
            if ((await win(p)).open) { await typed(w, /ORCID/, OID); o.full = {...(await press(S)), after: messages(await win(p))}; } o.without = await add(S, step, G(C.t, 'Kay')); o.entries = await entries(p); o.inPanel = (await step.panel().innerText()).includes('1825'); o.panelSnap = (await S.snap('orcid-saved')).id;
        });
        const holds = async (X, name) => { const {id, s} = await X.snap(name); return {snap: id, iD: JSON.stringify(s.aria || '').includes('1825') || JSON.stringify(s.text).includes('1825'), inPage: (await X.page.content()).includes('0000-0002-1825-0097')}; };
        await sect('edit window', async (o) => { const w = await step.openEdit(step.entry(`orla.${C.t}@mail.test`)); await P.waitForTinyMce(p, 'suggestionReason'); await sleep(500); o.author = (await win(p)).fields.map((f) => f.controls.join()); o.snap = (await S.snap('orcid-edit')).id; await w.close(); });
        const M = await sess(`${C.t}mg`, C.ctx);
        await sect('manager on the draft', async (o) => { const st = await toStep(M, dc.id); const w = await st.openEdit(st.entry(`orla.${C.t}@mail.test`)); await P.waitForTinyMce(M.page, 'suggestionReason'); await sleep(500); o.manager = (await win(M.page)).fields.map((f) => f.controls.join()); o.snap = (await M.snap('orcid-manager-edit')).id; await w.close(); });
        await sect('review step', async (o) => { await K.toReview2(p, 'Review'); await sleep(500); o.block = await block(p); o.reads = await holds(S, 'orcid-review'); o.submitted = (await K.pressSubmit(S, 'orcid')).complete; });
        await sect('editors', async (o) => {
            const q = M.page; const open = async () => { await q.goto('about:blank'); await q.goto(M.url(`/dashboard/editorial?workflowSubmissionId=${dc.id}`)); await idle(q); await q.getByText('Reviewers Suggested by Author').first().waitFor({timeout: T}).catch(() => {}); await sleep(800); };
            await open(); o.submission = await holds(M, 'orcid-ed-submission'); await toReviewStage(M); await open(); o.review = await holds(M, 'orcid-ed-review');
            o.window = await addWindow(M); const list = new P.SuggestionList(q, q.getByRole('dialog', {name: /Add Reviewer/i}).last()); o.listed = (await list.entries().allInnerTexts()).map((x) => flat(x, 300)); o.list = await holds(M, 'orcid-ed-list');
            await open(); const panel = new P.SuggestedReviewersPanel(q); const w = await panel.addReviewerFromRow('Orla Orlason'); await sleep(800); o.create = {heading: await w.createHeading().count(), inputs: await w.dialog().locator('input, select, textarea').evaluateAll((e) => e.map((i) => `${i.name}=${(i.value || '').slice(0, 60)}`)), ...(await holds(M, 'orcid-ed-create'))};
            await w.username().fill(`${C.t}orla`); const r = await w.submit(); o.added = {status: r.status(), body: flat(await r.text().catch(() => ''), 200)}; await sleep(2000); await idle(q); o.after = await holds(M, 'orcid-ed-added');
            o.account = sql(app, `select u.username, u.email, s.setting_name, s.setting_value from users u left join user_settings s on s.user_id=u.user_id and s.setting_name like 'orcid%' where u.username='${C.t}orla'`); o.storedSuggestion = sql(app, `select email, orcid_id, reviewer_id is not null from reviewer_suggestions where submission_id=${dc.id}`);
        });
    });
    async function toReviewStage(M) {
        const p = M.page; const d = p.getByRole('dialog').first(); await d.getByRole('button', {name: isOMP ? /^Send to External Review$/ : /^Send for Review$/}).first().click(); await p.waitForURL(/decision/, {timeout: T}); await idle(p); await p.locator('.composer__loadingTemplateMask').first().waitFor({state: 'hidden', timeout: T}).catch(() => {}); await sleep(1000);
        const rec = p.getByRole('button', {name: 'Record Decision', exact: true}); for (let i = 0; i < 5 && !(await rec.isVisible().catch(() => false)); i++) { await p.getByRole('button', {name: 'Continue', exact: true}).first().click(); await idle(p); await sleep(700); } await rec.click(); await idle(p); await sleep(1500); await M.snap('sent-to-review');
    }
    async function addWindow(M) { // the Reviewers panel's own "Add Reviewer"
        const p = M.page; await p.getByRole('dialog').first().getByRole('button', {name: 'Add Reviewer', exact: true}).first().click(); const d = p.getByRole('dialog', {name: /Add Reviewer/i}).last(); await d.locator('.listPanel').first().waitFor({timeout: T}); await idle(p); await sleep(1200); return flat(await d.innerText(), 700);
    }

    // ================================================================== lang
    const grid = (p) => p.locator('#languageGridContainer tr.gridRow').evaluateAll((e) => e.map((r) => ({text: r.innerText.replace(/\s+/g, ' ').trim(), boxes: [...r.querySelectorAll('input[type=checkbox], input[type=radio]')].map((b) => `${b.id.replace(/^select-/, '')}${b.checked ? '*' : ''}`)})));
    const languages = async (M) => { const p = M.page; await p.goto('about:blank'); await p.goto(M.url('/management/settings/website')); await idle(p); await p.locator('#setup-button').click(); await p.getByRole('tab', {name: 'Languages', exact: true}).click(); await idle(p); await p.locator('#languageGridContainer tr.gridRow').first().waitFor({timeout: T}); await sleep(500); return {grid: await grid(p), head: flat(await p.locator('#languageGridContainer th').allInnerTexts().then((x) => x.join(' | ')), 300)}; };
    /** "Add Reviewer Suggestion" on the wizard's French address: the last button of the foot is "Continuer". */
    const frenchWindow = async (S, address, name) => {
        const p = S.page; await p.goto('about:blank'); await p.goto(app.url(address)); await K.loaded(p); const list = p.locator('.listPanel--reviewerSuggestions');
        for (let i = 0; i < 6 && !(await list.isVisible().catch(() => false)); i++) { await K.footer(p).locator('button').last().click(); await idle(p); await sleep(1500); }
        await list.locator('button').first().click(); await P.waitForTinyMce(p, 'suggestionReason'); await sleep(900); const y = await win(p);
        const o = {labels: y.fields.map((f) => `${f.label} ${f.controls.join()}`), languages: y.languages, snap: (await S.snap(name, y)).id}; await p.goto('about:blank'); await p.goto(app.url(address.replace('/fr_CA/', '/en/'))); await idle(p); return o;
    };
    await part('lang', async (sect, sess) => {
        const C = await context('l', {context: {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}, orcid: {enabled: true}}); const D = await draft(C, 'd1'); const S = await sess(`${C.t}au`, C.ctx), M = await sess(`${C.t}mg`, C.ctx), p = S.page; let step;
        await sect('one form language', async (o) => { o.languages = await languages(M); o.snap = (await M.snap('languages-before')).id; step = await toStep(S, D.id); const w = await step.openAdd(); await P.waitForTinyMce(p, 'suggestionReason'); o.window = await win(p); o.winSnap = (await S.snap('one-language', o.window)).id; await w.close(); o.inFrench = await frenchWindow(S, `/index.php/${C.ctx}/fr_CA/submission?id=${D.id}`, 'one-language-fr'); });
        await sect('French ticked', async (o) => { const q = M.page; const b = q.locator('#languageGridContainer input[type=checkbox][id*="fr_CA-formLocale"]').first(); const r = q.waitForResponse((x) => /save-language-setting/.test(x.url()), {timeout: T}); await b.click(); o.status = (await r).status(); await sleep(1200); o.languages = await languages(M); o.snap = (await M.snap('languages-after')).id; });
        await sect('two form languages', async (o) => {
            step = await toStep(S, D.id); const w = await step.openAdd(); await P.waitForTinyMce(p, 'suggestionReason'); o.window = await win(p); const near = (x) => x.getByRole('button').evaluateAll((e) => e.filter((b) => b.getClientRects().length).map((b) => `${b.innerText.replace(/\s+/g, ' ').trim() || b.getAttribute('aria-label')}${b.getAttribute('aria-pressed') ? ` pressed=${b.getAttribute('aria-pressed')}` : ''}${b.disabled ? ' (disabled)' : ''}`)); o.buttons = await near(w.dialog()); o.snap = (await S.snap('two-languages', o)).id;
            const fr = w.dialog().getByRole('button', {name: /^French/}).first(); await loc(p, 'suggestion window: the other language\'s button', fr); await fr.click(); await sleep(900); o.opened = await win(p); o.openedSnap = (await S.snap('two-languages-open', o.opened)).id; await fr.click(); await sleep(700); o.pressedAgain = (await win(p)).fields.map((f) => f.label); await fr.click(); await sleep(700);
            o.names = await w.dialog().getByRole('textbox').evaluateAll((e) => e.map((i) => `${i.id}: ${(i.labels && i.labels[0] ? i.labels[0].innerText : i.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim()}`)); 
            // French alone filled, then "Save"
            const id = async (x) => w.dialog().locator(`input[id*="${x}"][id$="fr_CA"]`).first(); await (await id('givenName')).fill('Francine'); await (await id('affiliation')).fill('Université K2'); await w.email().fill(`fran.${C.t}@mail.test`); const fid = await w.dialog().locator('iframe[id*="suggestionReason"][id*="fr_CA"]').getAttribute('id'); const fb = p.frameLocator(`#${fid}`).locator('body'); await fb.click(); await p.keyboard.type('Elle connait le domaine.');
            o.frenchOnly = {...(await press(S)), after: messages(await win(p))}; o.frenchOnlySnap = (await S.snap('french-only')).id;
            await w.givenName().fill('Frances'); await w.affiliation().fill('K2 University'); const en = w.dialog().locator('iframe[id*="suggestionReason"]:not([id*="fr_CA"])').first(); await p.frameLocator(`#${await en.getAttribute('id')}`).locator('body').click(); await p.keyboard.type('She knows the field.'); o.both = {...(await press(S)), after: messages(await win(p))}; o.englishOnly = await add(S, step, G(C.t, 'Kay')); o.entries = await entries(p); o.entriesSnap = (await S.snap('two-languages-entries')).id;
            const e = await step.openEdit(step.entry(`fran.${C.t}@mail.test`)); await P.waitForTinyMce(p, 'suggestionReason'); await sleep(500); const f2 = e.dialog().getByRole('button', {name: /^French/}).first(); o.editButtons = await near(e.dialog()); if (!(await e.dialog().locator('input[id*="givenName"][id$="fr_CA"]').first().isVisible())) await f2.click(); await sleep(600); o.edit = await win(p); o.editSnap = (await S.snap('two-languages-edit')).id; await e.close();
        });
        await sect('French submission', async (o) => { const D2 = await draft(C, 'd2', {locale: 'fr_CA', title: `K2 fr ${C.t}`}).catch((e) => { o.seed = flat(e.message, 300); }); if (!D2) return; await K.open(S, D2.id); o.rail = await K.rail(p); await S.snap('fr-submission'); for (let i = 0; i < 8 && (await K.curStep(p)) !== STEP; i++) await K.next(p); const w = await step.openAdd(); await P.waitForTinyMce(p, 'suggestionReason'); o.window = await win(p); o.snap = (await S.snap('fr-submission-window', o.window)).id; await w.close(); });
        await sect('French screens', async (o) => { // the same draft at its French address
            await p.goto('about:blank'); await p.goto(app.url(`/index.php/${C.ctx}/fr_CA/submission?id=${D.id}`)); await K.loaded(p); o.rail = await K.rail(p); for (let i = 0; i < 5; i++) { if (await p.locator('.listPanel--reviewerSuggestions').isVisible().catch(() => false)) break; await K.footer(p).locator('button').last().click(); await idle(p); await sleep(1500); }
            o.text = flat(await p.locator('main').first().innerText(), 1500); o.entries = await entries(p); o.snap = (await S.snap('fr-screens-step')).id; await p.locator('.listPanel--reviewerSuggestions button').first().click(); await sleep(1800); await idle(p); o.window = await win(p); o.winSnap = (await S.snap('fr-screens-window', o.window)).id; await p.goto('about:blank'); await p.goto(app.url(`/index.php/${C.ctx}/en/submission?id=${D.id}`)); await idle(p);
        });
        await sect('a journal in French', async (o) => { // its only form language is not the site's first one
            const J = await context('f', {context: {name: {en: 'U31 K2 French', fr_CA: 'U31 K2 francais'}, primaryLocale: 'fr_CA', supportedLocales: ['fr_CA', 'en'], supportedSubmissionLocales: ['fr_CA', 'en']}}); const F = await draft(J, 'd1'); const X = await sess(`${J.t}au`, J.ctx), q = X.page, N = await sess(`${J.t}mg`, J.ctx);
            await N.page.goto(app.url(`/index.php/${J.ctx}/en/management/settings/website`)); await idle(N.page); await N.page.locator('#setup-button').click(); await N.page.getByRole('tab', {name: 'Languages', exact: true}).click(); await idle(N.page); await sleep(1500); o.grid = await grid(N.page); o.gridSnap = (await N.snap('french-journal-languages')).id;
            await q.goto('about:blank'); await q.goto(app.url(`/index.php/${J.ctx}/en/submission?id=${F.id}`)); await K.loaded(q); for (let i = 0; i < 6 && (await K.curStep(q)) !== STEP; i++) { await K.footer(q).getByRole('button', {name: 'Continue', exact: true}).click(); await idle(q); await sleep(1500); }
            const st = new P.ReviewerSuggestionStep(q); const w = await st.openAdd(); await P.waitForTinyMce(q, 'suggestionReason'); o.window = await win(q); o.buttons = await w.dialog().getByRole('button').allInnerTexts(); o.snap = (await X.snap('french-journal-window', o.window)).id; o.empty = {...(await press(X)), after: messages(await win(q))}; await w.close();
            o.inFrench = await frenchWindow(X, `/index.php/${J.ctx}/fr_CA/submission?id=${F.id}`, 'french-journal-window-fr');
        });
        await sect('the seeded journal', async (o) => { const A = await sess('manager.maya', app.contextPath); o.languages = await languages(A); o.snap = (await A.snap('seeded-languages')).id; o.orcid = await orcidTab(A); });
    });

    // ================================================================== guidance
    const guidance = async (M) => { const p = M.page; await p.goto('about:blank'); await p.goto(M.url('/management/settings/workflow')); await idle(p); await p.getByRole('tab', {name: 'Submission', exact: true}).click(); await idle(p); const sub = await p.getByRole('tab').evaluateAll((e) => e.filter((x) => x.getClientRects().length).map((x) => x.innerText.trim())); await p.getByRole('tab', {name: 'Author Guidance', exact: true}).click(); await idle(p); await sleep(1200);
        const id = await p.locator('textarea[id*="reviewerSuggestionsHelp"], iframe[id*="reviewerSuggestionsHelp"]').first().getAttribute('id').then((x) => x.replace(/_ifr$/, '')); await p.waitForFunction((i) => window.tinymce?.get(i)?.initialized, id, {timeout: T});
        const f = p.locator('form').filter({has: p.locator(`[id="${id}_ifr"]`)}).last(); const labels = await f.locator('.pkpFormField').evaluateAll((e) => e.map((x) => (x.querySelector('.pkpFormFieldLabel') || {}).innerText)); const help = flat(await f.locator('.pkpFormField').filter({has: p.locator(`[id="${id}_ifr"]`)}).locator('.pkpFormField__description').innerText().catch(() => null), 400);
        return {id, form: f, facts: {tabs: sub, labels, help, value: await p.evaluate((i) => window.tinymce.get(i).getContent(), id)}}; };
    const setGuidance = async (M, text, name) => { const g = await guidance(M), p = M.page; await p.frameLocator(`[id="${g.id}_ifr"]`).locator('body').click(); await p.keyboard.press('Control+A'); await p.keyboard.press('Delete'); if (text) await p.keyboard.type(text); await sleep(400); const t0 = Date.now(); await g.form.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1000); await idle(p); return {before: g.facts, sent: M.since(t0).map((w) => `${w.op} ${w.url} ${w.status}`), status: await g.form.locator('.pkpFormPage__status').allInnerTexts(), snap: (await M.snap(`guidance-${name}`)).id}; };
    const above = async (p) => p.evaluate(() => { const s = [...document.querySelectorAll('.pkpStep, [id="reviewerSuggestions"]')].find((e) => e.getClientRects().length && e.querySelector('.listPanel--reviewerSuggestions')); return s ? s.innerText.replace(/\s*\n\s*/g, ' / ').trim().slice(0, 900) : null; });
    await part('guidance', async (sect, sess) => {
        const C = await context('g'); const D = await draft(C, 'd1'); const M = await sess(`${C.t}mg`, C.ctx), S = await sess(`${C.t}au`, C.ctx), p = S.page;
        await sect('default', async (o) => { const g = await guidance(M); o.box = g.facts; o.boxSnap = (await M.snap('guidance-default')).id; await toStep(S, D.id); o.step = await above(p); o.snap = (await S.snap('guidance-step-default')).id;
            o.place = {}; for (const width of [1920, 1280, 1024, 768, 400]) { await p.setViewportSize({width, height: 900}); await sleep(700); o.place[width] = await p.evaluate(() => { const l = document.querySelector('.listPanel--reviewerSuggestions').getBoundingClientRect(), w = document.createTreeWalker(document.querySelector('main') || document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (/^\s*When submitting, you have/.test(n.data) && n.parentElement.getClientRects().length) break; if (!n) return null; const g = n.parentElement.getBoundingClientRect(); return `text ${Math.round(g.left)}-${Math.round(g.right)} x ${Math.round(g.top)}-${Math.round(g.bottom)}, panel ${Math.round(l.left)}-${Math.round(l.right)} x ${Math.round(l.top)}-${Math.round(l.bottom)}: ${g.bottom <= l.top ? 'above' : g.right <= l.left ? 'beside' : '?'}`; }); await S.snap(`guidance-step-${width}`); } await p.setViewportSize({width: 1280, height: 900}); });
        await sect('custom', async (o) => { o.set = await setGuidance(M, 'Name two people from another university.', 'custom'); o.openWizard = await above(p); await toStep(S, D.id); o.nextVisit = await above(p); o.snap = (await S.snap('guidance-step-custom')).id; });
        await sect('emptied', async (o) => { o.set = await setGuidance(M, '', 'emptied'); await toStep(S, D.id); o.step = await above(p); o.snap = (await S.snap('guidance-step-empty')).id; o.boxAgain = (await guidance(M)).facts.value; });
        await sect('Create Journal', async (o) => {
            const A = await sess('admin', app.contextPath), q = A.page, c = `${C.t}n`; await q.goto('about:blank'); await q.goto(app.url('/index.php/index/en/admin/contexts')); await idle(q); await sleep(600); await q.getByRole('link', {name: isOJS ? 'Create Journal' : 'Create Press', exact: true}).click(); const f = q.locator('form').filter({has: q.locator('[id^="context-urlPath-control"]')}).first(); await f.waitFor({timeout: T}); await idle(q); await sleep(900);
            const fill = (id, v) => f.locator(`[id^="${id}"]`).first().fill(v); await fill('context-name-control', `K2 made ${c}`); await fill('context-acronym-control', 'KMD'); await fill('context-urlPath-control', c); await fill('context-contactName-control', 'Cora Create'); await fill('context-contactEmail-control', `${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); await f.locator('input[name="enabled"]').check();
            const w = q.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: 60_000}); await f.getByRole('button', {name: 'Save', exact: true}).last().click(); o.status = (await w).status(); await sleep(2000); const N = {...A, ctx: c, url: (x) => app.url(`/index.php/${c}${x}`)};
            o.guidance = (await guidance(N)).facts; o.snap = (await A.snap('made-guidance')).id; o.orcid = await orcidTab(N); o.languages = await languages(N); o.langSnap = (await A.snap('made-languages')).id;
        });
    });

    // ================================================================== twin
    await part('twin', async (sect, sess) => {
        const C = await context('t'); const D = await draft(C, 'd1'), E = await draft(C, 'd2'); const S = await sess(`${C.t}au`, C.ctx), p = S.page, M = await sess(`${C.t}mg`, C.ctx), q = M.page; const low = `kay.suggested.${C.t}@mail.test`, up = `Kay.Suggested.${C.t}@Mail.test`; const rv = `${C.t}RV@Mail.test`;
        const sent = async (id) => { await K.toReview2(p, 'Review'); return (await K.pressSubmit(S, `twin-${id}`)).complete; };
        await sect('author', async (o) => {
            let step = await toStep(S, D.id); o.first = await add(S, step, G(C.t, 'Kay', {email: low, familyName: 'Suggested'})); o.second = await add(S, step, G(C.t, 'Kay', {email: up, familyName: 'Suggested'})); o.entries = (await entries(p)).map((e) => e.text); o.snap = (await S.snap('twin-step')).id; o.submitted = await sent('d1');
            step = await toStep(S, E.id); o.account = await add(S, step, G(C.t, 'Rowan', {email: rv, familyName: 'Reviewer'})); o.submitted2 = await sent('d2');
        });
        const wf = async (id) => { await q.goto('about:blank'); await q.goto(M.url(`/dashboard/editorial?workflowSubmissionId=${id}`)); await idle(q); await sleep(1800); await idle(q); };
        const panel = () => new P.SuggestedReviewersPanel(q); const rows = async () => (await panel().heading().count()) ? (await panel().rows().allInnerTexts()).map((x) => flat(x, 200)) : []; const wins = () => q.getByRole('dialog', {name: /Add Reviewer/i}).count();
        const reviewers = async () => (await q.locator('[data-cy="reviewer-manager"] tbody tr, [role="dialog"] table tbody tr').allInnerTexts()).map((x) => flat(x, 160));
        const fire = async (w) => { const t0 = Date.now(); const r = await w.submit().catch((e) => ({status: () => flat(e.message, 100), text: async () => ''})); const body = flat(await r.text().catch(() => ''), 300); await sleep(700); const n = await notices(q); await sleep(1500); await idle(q); return {status: r.status(), body, windowsOpen: await wins(), notices: [...new Set([...n, ...(await notices(q))])], errors: await q.locator('[role=dialog] .error:visible, [role=dialog] .pkp_form_error:visible').allInnerTexts().catch(() => []), browser: S.dialogs.concat(M.dialogs).filter((d) => d.at >= t0).map((d) => d.message), crashes: M.errors.filter((e) => e.at >= t0)}; };
        await sect('twins in the panel', async (o) => { await wf(D.id); o.submissionStage = await rows(); await toReviewStage(M); await wf(D.id); o.reviewStage = await rows(); o.snap = (await M.snap('twin-panel')).id; });
        await sect('first added', async (o) => {
            await q.getByRole('button', {name: 'Kay Suggested More Actions', exact: true}).first().click(); await q.getByRole('menuitem', {name: 'Add Reviewer', exact: true}).click(); const w = new P.ReviewerRequestWindow(q); await w.expectOpen(); o.opens = {create: await w.createHeading().count(), email: await w.createEmail().inputValue().catch(() => null)}; await w.username().fill(`${C.t}kay`); o.snap = (await M.snap('twin-create')).id; o.sent = await fire(w); await wf(D.id); o.panel = await rows(); o.reviewers = await reviewers(); o.after = (await M.snap('twin-first-added')).id; o.stored = sql(app, `select email, reviewer_id, approved_at is not null from reviewer_suggestions where submission_id=${D.id} order by reviewer_suggestion_id`);
        });
        await sect('second added', async (o) => {
            await q.getByRole('button', {name: 'Kay Suggested More Actions', exact: true}).first().click(); o.menu = await q.getByRole('menuitem').allInnerTexts(); await q.getByRole('menuitem', {name: 'Add Reviewer', exact: true}).click(); const w = new P.ReviewerRequestWindow(q); await w.expectOpen(); o.opens = {create: await w.createHeading().count(), enroll: await w.enrollHeading().count(), selected: await w.selectedReviewerLabel().isVisible().catch(() => null), text: flat(await w.dialog().innerText(), 400)}; o.snap = (await M.snap('twin-second-window')).id; o.sent = await fire(w); o.afterPress = (await M.snap('twin-second-pressed')).id; await wf(D.id); o.panel = await rows(); o.reviewers = await reviewers(); o.after = (await M.snap('twin-second-after')).id;
        });
        await sect('an account in other capitals', async (o) => { // the Add Reviewer window's list of suggestions
            await wf(E.id); await toReviewStage(M); await wf(E.id); o.panelBefore = await rows(); o.window = await addWindow(M); const list = new P.SuggestionList(q, q.getByRole('dialog', {name: /Add Reviewer/i}).last()); o.listed = (await list.entries().allInnerTexts()).map((x) => flat(x, 200)); o.snap = (await M.snap('case-list')).id; await list.select('Rowan Reviewer'); await sleep(1500); await idle(q); o.windows = await wins(); const w = new P.ReviewerRequestWindow(q); o.opens = {create: await w.createHeading().count(), enroll: await w.enrollHeading().count(), text: flat(await w.dialog().innerText(), 300)}; o.openSnap = (await M.snap('case-selected')).id;
            await P.waitForRequestEditors(q); if (await w.createHeading().isVisible().catch(() => false)) await w.username().fill(`${C.t}rv2`); o.sent = await fire(w); o.pressed = (await M.snap('case-pressed')).id; await wf(E.id); o.panelAfter = await rows(); o.reviewers = await reviewers(); o.after = (await M.snap('case-after')).id; o.stored = sql(app, `select email, reviewer_id, approved_at is not null from reviewer_suggestions where submission_id=${E.id}`);
        });
        await sect('that entry again', async (o) => { const b = q.getByRole('button', {name: 'Rowan Reviewer More Actions', exact: true}).last(); if (!(await panel().heading().count())) { o.none = 'no panel left'; return; } await b.click(); await q.getByRole('menuitem', {name: 'Add Reviewer', exact: true}).click(); const w = new P.ReviewerRequestWindow(q); await w.expectOpen(); o.text = flat(await w.dialog().innerText(), 300); o.sent = await fire(w); o.snap = (await M.snap('case-again')).id; });
    });
    note(`k2.js ran ${PARTS.join(',')} on ${app.name} (${process.env.PROBE_RUN})`);
});
