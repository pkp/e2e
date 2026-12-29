// U27 "Reviewer assignment & management" on stable-3_5_0, claim check K4: helpers of k4.js (the entry script, which
// says how to run it). On top of ../K2/lib.js (bookkeeping, one browser per role, the activity log, the mails): the
// "Read Review" / "Review Details" window as data, its ways out, "Confirm", its "Reviewer Files" and their upload; the
// row's "Thank Reviewer", "Revert Decision" and "History"; the dashboard popover; the reviewer's own wizard.
// Nothing here asserts.
const fs = require('fs');
const makeK2 = require('../K2/lib');

module.exports = (app) => {
    const L = makeK2(app);
    const {T, flat, sleep, idle, kit, snap, fact, isOMP, SEND} = L;
    const {ReviewWizardPage} = require(`${L.LINE}/shared/playwright/pages/ReviewerPages.js`);
    const {waitForLegacyFormSettled} = require(`${L.LINE}/shared/playwright/support/legacy.js`);

    async function context(prefix, people, extra = {}) {
        const J = kit.tag(`u27vk4${prefix}`); const u = {}, name = {};
        const users = Object.entries(people).map(([k, [g, f, roles, more]]) => { u[k] = `${J}${k.toLowerCase()}`; name[k] = `${g} ${f}`; return {username: u[k], givenName: g, familyName: f, roles, ...(more || {})}; });
        const {context: cx, ...rest} = extra;
        const r = await app.api.createContext({tag: J, context: {name: `K4 ${prefix} ${J}`, contactName: 'Connie Contact', contactEmail: `${J}c@mail.test`, ...(cx || {})}, users, ...rest});
        const c = {J, id: r.contextId, u: {...u, admin: 'admin'}, name}; fact(`context-${prefix}`, {J, id: r.contextId}); return c;
    }

    // ---- the row ----------------------------------------------------------------
    const panel = (a) => a.page.locator('[data-cy="reviewer-manager"]').first();
    const rowOf = (a, name) => panel(a).locator('tbody tr').filter({hasText: name}).first();
    async function row(a, name) {
        const r = rowOf(a, name); if (!(await r.waitFor({timeout: 8000}).then(() => true).catch(() => false))) return null;
        return {text: flat(await r.locator('td, th').nth(1).innerText(), 200), buttons: (await r.locator('td, th').nth(3).getByRole('button').allInnerTexts()).map((x) => flat(x, 40))};
    }
    async function menu(a, name) {
        const b = rowOf(a, name).getByRole('button', {name: /More Actions/}); await b.click(); await a.page.getByRole('menuitem').first().waitFor({timeout: 10000}); await sleep(150);
        const items = (await a.page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 60)); await b.click({force: true}).catch(() => {}); await sleep(400); return items;
    }
    const item = async (a, name, what) => { await sleep(600); await rowOf(a, name).getByRole('button', {name: /More Actions/}).click(); await a.page.getByRole('menuitem', {name: what, exact: true}).click(); };
    /** The row now, and again after the workflow is opened anew. */
    async function both(a, s, name, o = {}) { o.row = await row(a, name); await L.openWf(a, s); o.reloaded = await row(a, name); return o; }

    // ---- the review window --------------------------------------------------------
    const RF = (a) => a.page.locator('form#readReviewForm');
    const RW = (a) => a.page.getByRole('dialog').filter({has: RF(a)}).last();
    const isOpenR = (a) => RF(a).isVisible().catch(() => false);
    async function ready(a) {
        await RF(a).getByRole('button', {name: 'Confirm', exact: true}).waitFor({timeout: T});
        await RF(a).locator('#readReviewAttachmentsGridContainer table').first().waitFor({timeout: T});
        await waitForLegacyFormSettled(a.page, RW(a)).catch(() => {}); await idle(a.page); await sleep(500); return RW(a);
    }
    async function press(a, name, how = 'read') { if (how === 'read') { await sleep(600); await rowOf(a, name).getByRole('button', {name: 'Read Review', exact: true}).click(); } else await item(a, name, 'Review Details'); }
    async function open(a, name, how) { await press(a, name, how); return ready(a); }
    /** The open window as data: title, visible lines in order, headings, files, form answers, recommendation, stars, controls. */
    const read = (a) => RW(a).evaluate((el) => {
        const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
        const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const form = el.querySelector('form#readReviewForm'); const rec = form.querySelector('select[name="recommendation"]');
        const lab = (e) => { const l = e.id && form.querySelector(`label[for="${CSS.escape(e.id)}"]`); return f((l || e.closest('label') || {}).textContent); };
        return {
            title: [...el.querySelectorAll('h1,h2')].filter(vis).map((h) => f(h.innerText)).filter(Boolean),
            headings: [...form.querySelectorAll('h2,h3,h4,.label')].filter(vis).map((h) => `${h.tagName.toLowerCase()} ${f(h.innerText)}`),
            lines: (form.innerText || '').split('\n').map(f).filter(Boolean),
            answers: [...form.querySelectorAll('[name^="reviewFormResponses"]')].map((e) => ({q: f((e.closest('.section') || {querySelector: () => null}).querySelector('label, .label') && e.closest('.section').querySelector('label, .label').innerText), tag: e.tagName.toLowerCase() + (e.type ? `:${e.type}` : ''), option: ['checkbox', 'radio'].includes(e.type) ? lab(e) : undefined,
                value: e.tagName === 'SELECT' ? (e.selectedIndex < 0 ? null : f(e.options[e.selectedIndex].text)) : ['checkbox', 'radio'].includes(e.type) ? undefined : e.value, checked: ['checkbox', 'radio'].includes(e.type) ? e.checked : undefined, options: e.tagName === 'SELECT' ? [...e.options].map((x) => f(x.text)) : undefined, disabled: e.disabled, readonly: e.readOnly || undefined})),
            files: [...form.querySelectorAll('#readReviewAttachmentsGridContainer tr.gridRow')].map((r) => f(r.innerText)), noFiles: [...form.querySelectorAll('#readReviewAttachmentsGridContainer tbody.empty')].some(vis),
            columns: [...form.querySelectorAll('#readReviewAttachmentsGridContainer thead th')].filter(vis).map((h) => f(h.innerText)),
            rec: rec ? {picked: f(rec.options[rec.selectedIndex] && rec.options[rec.selectedIndex].text), options: [...rec.options].map((x) => f(x.text)), required: rec.required || rec.getAttribute('aria-required') === 'true' || /required/.test(rec.className), label: f((rec.closest('.section') || {}).innerText).slice(0, 160)} : null,
            stars: [...form.querySelectorAll('input[name="quality"]')].map((e) => `${e.checked ? '*' : ''}${e.value}=${e.closest('label').querySelectorAll('.fa-star').length || f(e.closest('label').innerText)}`),
            controls: [...el.querySelectorAll('button, a')].filter(vis).map((e) => `${e.tagName.toLowerCase()} ${f(e.innerText) || e.getAttribute('aria-label')}${e.disabled ? ' [disabled]' : ''}`),
            warning: [...form.querySelectorAll('#noFilesWarning')].filter(vis).map((e) => f(e.innerText))[0],
            fold: [...form.querySelectorAll('.revealMoreButton')].map((e) => ({text: f(e.innerText), seen: vis(e)})),
        };
    });
    const slim = (r) => ({title: r.title, files: r.files, rec: r.rec && r.rec.picked, recLine: r.lines.find((x) => /^Recommendation: /.test(x)) || null, stars: r.stars.filter((x) => x[0] === '*')});
    /** Open, record, leave with "Cancel". */
    async function look(a, name, how, label) { await open(a, name, how); const r = await read(a); r.snap = (await snap(a, label)).name; r.left = await leave(a, 'cancel'); return r; }
    const pickRec = (a, label) => RF(a).locator('select[name="recommendation"]').selectOption({label});
    const pickStar = (a, n) => RF(a).locator(`input[name="quality"][value="${n}"]`).check();
    /** Out of the window: 'cancel' (the bottom link), 'close' (the top bar), 'escape', 'beside' (a press left of it). */
    async function leave(a, how, answer = 'accept', label) {
        const t0 = Date.now(); a.answer = answer;
        if (how === 'cancel') await RF(a).locator('a:visible').filter({hasText: /^\s*Cancel\s*$/}).last().click();
        else if (how === 'escape') await a.page.keyboard.press('Escape'); // on purpose: a window's way out
        else if (how === 'beside') await a.page.mouse.click(5, 450);
        else await RW(a).getByRole('button', {name: 'Close', exact: true}).first().click();
        await sleep(1500); await idle(a.page); const x = a.since(t0);
        const o = {how, asked: x.dialogs.map((d) => `${d.type}: ${d.message} → ${d.answered}`), posts: x.net.filter((e) => e.m === 'POST' && !/fetch-notification/.test(e.u)).map((e) => e.u.slice(-70)), stillOpen: await isOpenR(a)};
        if (o.stillOpen) o.holds = slim(await read(a)); if (label) { const s = await snap(a, label, {png: false}); o.snap = s.name; o.notices = s.notices; } a.answer = 'accept'; await sleep(600); return o;
    }
    /** Press "Confirm" alone: what asked, what showed, which window is left. */
    async function confirm(a, label) {
        const t0 = Date.now(); const wait = a.page.waitForResponse((r) => /review-read/.test(r.url()), {timeout: 8000}).catch(() => null);
        await RF(a).getByRole('button', {name: 'Confirm', exact: true}).click(); const r = await wait; await sleep(600);
        const dialogsNow = await a.page.getByRole('dialog').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80)));
        await RF(a).waitFor({state: 'hidden', timeout: 10000}).catch(() => {}); await sleep(900); await idle(a.page); const s = await snap(a, label); const x = a.since(t0);
        const o = {answer: r ? `${r.status()} ${flat(await r.text().catch(() => null), 120)}` : 'no request', notices: s.notices, asked: x.dialogs, dialogsNow, windowOpen: await isOpenR(a), snap: s.name, bad: x.net.filter((e) => e.s >= 400)}; if (o.windowOpen) o.warning = (await read(a)).warning; await sleep(500); return o;
    }

    // ---- "Reviewer Files" ----------------------------------------------------------
    const grid = (a) => RF(a).locator('#readReviewAttachmentsGridContainer');
    const wizardOf = (a) => a.page.getByRole('dialog').filter({has: a.page.getByRole('tab', {name: '1. Upload File'})}).last();
    /** "Upload File" and its three steps; `stop`: 0 closes it untouched, 1 after the file is attached, 2 on "2. Review Details". */
    async function upload(a, file, {stop = 9, label = null} = {}) {
        const o = {steps: []}, t0 = Date.now(); await grid(a).getByRole('link', {name: 'Upload File', exact: true}).click(); const w = wizardOf(a); await w.locator('input[type="file"]').last().waitFor({state: 'attached', timeout: T}); await idle(a.page); await sleep(900);
        const see = async (n) => { const x = {tabs: (await w.getByRole('tab').allInnerTexts()).map((y) => flat(y, 40)), text: flat(await w.innerText(), 500), buttons: (await w.getByRole('button').allInnerTexts()).map((y) => flat(y, 40)).filter(Boolean)}; if (label) x.snap = (await snap(a, `${label}-step${n}`)).name; o.steps.push(x); };
        await see(1);
        if (stop > 0) {
            const g = w.locator('select[id^="genreId"]'); if (await g.count()) { o.types = (await g.locator('option').allInnerTexts()).map((x) => flat(x, 40)); await g.selectOption({index: 1}); }
            await w.locator('input[type="file"]').last().setInputFiles({name: file, mimeType: 'text/plain', buffer: Buffer.from(`Scratch ${file}`)}); await w.getByRole('button', {name: /Change File/}).waitFor({timeout: T}); await sleep(700);
        }
        const next = async (b) => { await w.getByRole('button', {name: b, exact: true}).click(); await sleep(1500); await idle(a.page); };
        if (stop > 1) { await next('Continue'); await see(2); }
        if (stop > 2) { await next('Continue'); await see(3); await next('Complete'); await wizardOf(a).waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); }
        else { await w.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1500); await idle(a.page); }
        await sleep(900); const x = a.since(t0); o.asked = x.dialogs; o.bad = x.net.filter((e) => e.s >= 400); o.files = (await read(a)).files; if (label) { const s = await snap(a, `${label}-done`); o.notices = s.notices; o.snap = s.name; } return o;
    }
    const fileRow = (a, file) => grid(a).locator('tr.gridRow').filter({hasText: file}).first();
    async function strip(a, file) { // the row's arrow ("Settings") and what it shows
        const r = fileRow(a, file); const t = r.locator('a.show_extras'); if (await t.count()) await t.click(); const c = r.locator('xpath=following-sibling::tr[contains(@class, "row_controls")][1]'); await c.waitFor({timeout: 10000}); await sleep(400);
        return {c, links: (await c.getByRole('link').allInnerTexts()).map((x) => flat(x, 40))};
    }
    /** The window on top, whatever it is, read and closed. */
    async function top(a, label) { await sleep(1500); await idle(a.page); await sleep(700); const d = a.page.locator('[role="dialog"]:visible').last(); const text = flat(await d.innerText().catch(() => null), 700); const s = await snap(a, label); return {text, snap: s.name, notices: s.notices}; }

    // ---- "Revert Decision", "Thank Reviewer", "History" ------------------------------
    async function revert(a, name, label, answer = 'OK') {
        const t0 = Date.now(); await sleep(600); await rowOf(a, name).getByRole('button', {name: 'Revert Decision', exact: true}).click(); const d = a.page.getByRole('dialog').filter({hasText: 'Unconsider this Review'}).last(); await d.waitFor({timeout: T}); await sleep(400);
        const o = {dialog: await d.evaluate((e) => e.textContent.trim()), heading: await d.getByRole('heading').allInnerTexts(), buttons: (await d.getByRole('button').allInnerTexts()).map((x) => flat(x, 30)), snap: (await snap(a, `${label}-question`)).name};
        await d.getByRole('button', {name: answer, exact: true}).click(); await d.waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); await sleep(1200); await idle(a.page); const s = await snap(a, `${label}-after`); o.notices = s.notices; o.posts = a.since(t0).net.filter((e) => /unconsider/.test(e.u)).map((e) => `${e.m} ${e.s}`); o.row = await row(a, name); return o;
    }
    async function thank(a, name, label, {skip = false} = {}) {
        await sleep(600); await rowOf(a, name).getByRole('button', {name: 'Thank Reviewer', exact: true}).click(); const f = a.page.locator('form#sendThankYouForm'); await f.waitFor({timeout: T}); const w = a.page.getByRole('dialog').filter({has: f}).last();
        await a.page.waitForFunction(() => { const m = window.tinyMCE || window.tinymce; const x = [...document.querySelectorAll('form#sendThankYouForm textarea')]; return x.length && x.every((t) => { const e = m && m.get(t.id); return e && e.initialized; }); }, undefined, {timeout: 20000}).catch(() => {}); await idle(a.page); await sleep(700);
        const o = await w.evaluate((el) => { const f1 = (s) => (s || '').replace(/\s+/g, ' ').trim(); const vis = (e) => e.getClientRects().length > 0; const m = window.tinyMCE || window.tinymce; const t = el.querySelector('form#sendThankYouForm textarea'); return {title: [...el.querySelectorAll('h1,h2')].filter(vis).map((h) => f1(h.innerText)), lines: (el.querySelector('form').innerText || '').split('\n').map(f1).filter(Boolean),
            controls: [...el.querySelectorAll('form input, form textarea, form select, form button')].filter((e) => e.type !== 'hidden' && vis(e)).map((e) => `${e.tagName.toLowerCase()}${e.type ? `:${e.type}` : ''} ${e.name || f1(e.innerText)} = ${e.value.slice(0, 60)}${e.readOnly ? ' [readonly]' : ''}${e.disabled ? ' [disabled]' : ''}`), letter: t && m && m.get(t.id) ? m.get(t.id).getContent({format: 'text'}).replace(/\n+/g, ' | ').slice(0, 600) : null}; });
        o.snap = (await snap(a, `${label}-window`)).name; if (skip) await w.getByRole('checkbox', {name: 'Do not send email to Reviewer.'}).check();
        const t0 = Date.now(); o.since = new Date(t0 - 1000); await f.getByRole('button', {name: 'Thank Reviewer', exact: true}).click(); await f.waitFor({state: 'hidden', timeout: 20000}).catch(() => {}); await sleep(1200); await idle(a.page); const s = await snap(a, `${label}-sent`); o.notices = s.notices; o.asked = a.since(t0).dialogs; o.row = await row(a, name); return o;
    }
    async function history(a, name, label) {
        await item(a, name, 'History'); const h = a.page.locator('.pkp_review_history').last(); await h.locator('div').first().waitFor({timeout: T}); await sleep(400); const lines = (await h.locator(':scope > div').allInnerTexts()).map((x) => flat(x, 100)); await snap(a, label, {png: false});
        await a.page.getByRole('dialog').filter({has: a.page.locator('.pkp_review_history')}).last().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1000); return lines;
    }
    /** The log's lines about this feature, newest as the window gives them, without their dates. */
    async function log(a, s, label) { const r = await L.activityLog(a, s, label); const all = r.rows.filter((x) => /review|recommend/i.test(x)); return {snap: r.snap, lines: all, viewChanges: r.rows.filter((x) => /View changes/i.test(x)).length}; }

    // ---- the submissions dashboard's popover --------------------------------------------
    async function popover(a, s, name, view = 'active') {
        await a.page.goto('about:blank'); await a.page.goto(`/index.php/${s.ctx}/dashboard/editorial?currentViewId=${view}`); await idle(a.page); const tr = a.page.locator('#app-main table tbody tr, main table tbody tr').filter({hasText: s.title}).first(); await tr.waitFor({timeout: T}); await sleep(600);
        const ind = tr.getByRole('button', {name: /View more details/}); const n = await ind.count();
        for (let i = 0; i < n; i++) {
            await ind.nth(i).click(); await sleep(700); const who = a.page.getByText(name, {exact: true}).filter({visible: true}).last();
            if (await who.count()) { const buttons = a.page.getByRole('button', {name: /^\s*(View (details|unread recommendation|recommendation))\s*$/i}).filter({visible: true}); const box = await who.evaluate((e) => { let x = e; for (let k = 0; k < 3; k++) x = x.parentElement; return x.innerText.replace(/\s+/g, ' ').trim().slice(0, 300); }); return {of: n, text: box, buttons: (await buttons.allInnerTexts()).map((x) => flat(x, 40)), button: buttons.first()}; }
            await ind.nth(i).click(); await sleep(400);
        }
        return {of: n, text: null, buttons: []};
    }

    // ---- the reviewer --------------------------------------------------------------------
    async function wizard(c, k, s) { const a = await L.actor(c.u[k], c.J); a.w = new ReviewWizardPage(a.page, c.J, {privateBoxLabel: isOMP ? 'For editor only' : 'For editor'}); await a.w.goto(s.id); await a.w.expectStep(1); return a; }
    /** The whole review written on the wizard's own steps; `fill(w, a)` answers a review form. */
    async function review(c, k, s, {interests = null, author = null, priv = null, rec = 'Revisions Required', file = null, fill = null, thenFile = null} = {}) {
        const a = await wizard(c, k, s), w = a.w, o = {}; await sleep(500);
        o.asksInterests = await w.hasCompetingInterestsRadio.count();
        if (interests === 'none') await w.noCompetingInterestsRadio.check(); else if (interests) { await w.hasCompetingInterestsRadio.check(); await w.typeInto(w.competingInterestsBody, interests); }
        await w.accept(); await w.continueToStep3(); if (file) { await w.expectReviewerFilesSettled(); await w.uploadReviewerFile(file); } if (author) await w.typeComments(author); if (priv) await w.typePrivateComments(priv); if (fill) await fill(w, a); if (!isOMP && rec) await w.chooseRecommendation(rec);
        await sleep(400); o.filled = (await snap(a, `wizard-${k}`)).name; await w.submitReview(); o.done = await a.page.getByRole('heading', {name: 'Review Submitted'}).waitFor({timeout: 9000}).then(() => true).catch(() => false);
        if (!o.done) { const x = await snap(a, `wizard-${k}-refused`); o.refused = {snap: x.name, notices: x.notices, text: flat(await w.messageBox.innerText().catch(() => null), 300), errors: await a.page.locator('label.error:visible, .pkp_form_error:visible, .notifyFormError:visible').allInnerTexts().catch(() => null)};
            if (thenFile) { await w.expectReviewerFilesSettled(); await w.uploadReviewerFile(thenFile); await w.submitReview(); o.doneWithFile = await a.page.getByRole('heading', {name: 'Review Submitted'}).waitFor({timeout: 9000}).then(() => true).catch(() => false); if (!o.doneWithFile) o.stillRefused = await a.page.locator('label.error:visible, .pkp_form_error:visible').allInnerTexts().catch(() => null); } }
        await a.close(); return o;
    }
    const assignment = (s, uname) => L.db(`select coalesce(${isOMP ? 'null' : 'ra.recommendation'}::text,'null'), ra.considered, ra.date_completed is not null, ra.date_acknowledged is not null, coalesce(ra.quality::text,'null') from review_assignments ra join users u on u.user_id=ra.reviewer_id where ra.submission_id=${s.id} and u.username='${uname}'`);
    return {...L, SEND, context, panel, rowOf, row, menu, item, both, RF, RW, isOpenR, press, ready, open, read, slim, look, pickRec, pickStar, leave, confirm, grid, upload, wizardOf, fileRow, strip, top, revert, thank, history, log4: log, popover, wizard, review, assignment, fs};
};
