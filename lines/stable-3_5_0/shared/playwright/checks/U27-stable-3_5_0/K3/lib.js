// U27 "Reviewer assignment & management" on stable-3_5_0, claim check K3: helpers of k3.js (the entry script, which
// says how to run it). On top of ../K2/lib.js (bookkeeping, one browser per role, the "Add Reviewer" window): the
// windows a reviewer's row opens ("Edit", "Resend Review Request", "Send Reminder", "Reinstate Reviewer"), read as data,
// their date boxes, their calendar, their ways out; the row's "History"; the Review Report. Nothing here asserts.
const fs = require('fs');
const makeK2 = require('../K2/lib');

module.exports = (app) => {
    const L = makeK2(app);
    const {T, flat, sleep, idle, kit, snap, rows, fact, isOMP, SEND, RR} = L;

    async function context(prefix, people, extra = {}) {
        const J = kit.tag(`u27vk3${prefix}`);
        const u = {}, name = {};
        const users = Object.entries(people).map(([k, [g, f, roles, more]]) => {
            u[k] = `${J}${k.toLowerCase()}`; name[k] = `${g} ${f}`;
            return {username: u[k], givenName: g, familyName: f, roles, ...(more || {})};
        });
        const {context: cx, ...rest} = extra;
        const r = await app.api.createContext({tag: J, context: {name: `K3 ${prefix} ${J}`, contactName: 'Connie Contact', contactEmail: `${J}c@mail.test`, ...(cx || {})}, users, ...rest});
        const c = {J, id: r.contextId, u, name};
        fact(`context-${prefix}`, {J, id: r.contextId});
        return c;
    }

    // ---- the row and its windows ------------------------------------------------
    const FORMS = {edit: 'editReviewForm', resend: 'resendRequestReviewerForm', remind: 'sendReminderForm', reinstate: 'reinstateReviewerForm', add: 'advancedReviewerSearch'};
    const panel = (a) => a.page.locator('[data-cy="reviewer-manager"]').first();
    const rowOf = (a, name) => panel(a).locator('tbody tr').filter({hasText: name}).first();
    const rowText = async (a, name) => flat(await rowOf(a, name).innerText({timeout: 4000}).catch(() => null), 220);
    const W = (a, kind) => (kind === 'add' ? L.win(a) : a.page.getByRole('dialog').filter({has: a.page.locator(`form#${FORMS[kind]}`)}).last());
    const isOpenW = (a, kind) => W(a, kind).isVisible().catch(() => false);
    async function menu(a, name) {
        const b = rowOf(a, name).getByRole('button', {name: /More Actions/});
        await b.click(); await a.page.getByRole('menuitem').first().waitFor({timeout: 10000}); await sleep(150);
        const items = (await a.page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 60));
        await b.click({force: true}).catch(() => {}); await sleep(400);
        return items;
    }
    async function ready(a, kind) {
        const w = W(a, kind);
        await w.waitFor({timeout: T});
        await w.locator(kind === 'remind' ? 'textarea[name="message"]' : kind === 'reinstate' ? 'textarea[name="personalMessage"]' : 'input[name="reviewDueDate-removed"]').first().waitFor({state: 'attached', timeout: T});
        await a.page.waitForFunction(() => { const m = window.tinyMCE || window.tinymce; const f = [...document.querySelectorAll('[role="dialog"] form.pkp_form textarea')]; return f.every((ta) => { const e = m && m.get(ta.id); return !ta.classList.contains('richContent') || (e && e.initialized); }); }, undefined, {timeout: 20000}).catch(() => {});
        await idle(a.page); await sleep(700);
        return w;
    }
    const ITEM = {edit: 'Edit', resend: 'Resend Review Request', reinstate: 'Reinstate Reviewer'};
    async function open(a, name, kind) {
        await sleep(600);
        if (kind === 'remind') await rowOf(a, name).getByRole('button', {name: 'Send Reminder', exact: true}).click();
        else {
            await rowOf(a, name).getByRole('button', {name: /More Actions/}).click();
            await a.page.getByRole('menuitem', {name: ITEM[kind], exact: true}).click();
        }
        return ready(a, kind);
    }
    /** An open window as data: title, visible lines in order, controls, dates (the box and what it posts), files, warning, letter. */
    async function read(a, kind) {
        return W(a, kind).evaluate((el) => {
            const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
            const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const lab = (e) => { const l = (e.id && el.querySelector(`label[for="${CSS.escape(e.id)}"]`)) || e.closest('label'); return l ? f(l.textContent) : null; };
            const mce = window.tinyMCE || window.tinymce;
            const ta = [...el.querySelectorAll('textarea[name="personalMessage"], textarea[name="message"]')].pop();
            const ed = ta && mce ? mce.get(ta.id) : null;
            const warn = el.querySelector('[id^="noFilesWarning"], #noFilesWarning');
            return {
                title: [...el.querySelectorAll('h1,h2')].filter(vis).map((h) => f(h.innerText)).filter(Boolean),
                lines: (el.innerText || '').split('\n').map(f).filter(Boolean),
                controls: [...el.querySelectorAll('input, select, textarea, button, a')].filter((e) => e.type !== 'hidden' && vis(e)).map((e) => ({
                    tag: e.tagName.toLowerCase() + (e.tagName === 'INPUT' ? `:${e.type}` : ''), name: e.name || undefined, text: ['A', 'BUTTON'].includes(e.tagName) ? f(e.textContent) || e.getAttribute('aria-label') : undefined,
                    label: ['A', 'BUTTON'].includes(e.tagName) ? undefined : lab(e), value: ['checkbox', 'radio'].includes(e.type) || !['INPUT'].includes(e.tagName) ? undefined : e.value.slice(0, 120),
                    checked: ['checkbox', 'radio'].includes(e.type) ? e.checked : undefined, disabled: e.disabled || undefined, readonly: e.readOnly || undefined,
                    options: e.tagName === 'SELECT' ? [...e.options].map((o) => `${o.selected ? '*' : ''}${f(o.textContent)}`) : undefined})),
                dates: Object.fromEntries(['responseDueDate', 'reviewDueDate'].map((k) => [k, {box: (el.querySelector(`input[name="${k}-removed"]`) || {}).value, posts: (el.querySelector(`input[type=hidden][name="${k}"]`) || {}).value}])),
                types: [...el.querySelectorAll('input[name="reviewMethod"]')].map((e) => `${e.checked ? '*' : ''}${lab(e)}`),
                reviewForm: [...el.querySelectorAll('select[name="reviewFormId"]')].map((s) => [...s.options].map((o) => `${o.selected ? '*' : ''}${f(o.textContent)}`))[0] || null,
                noFiles: warn ? {visible: vis(warn), text: f(warn.innerText)} : null,
                files: [...el.querySelectorAll('input[name^="selectedFiles"]')].map((e) => `${e.checked ? '*' : ''}${f((e.closest('tr') || {}).innerText)}`),
                letter: ed ? ed.getContent({format: 'text'}).replace(/\n+/g, ' | ').slice(0, 1200) : null, letterLinks: ed ? (ed.getContent().match(/href="[^"]*"/g) || []) : null,
            };
        });
    }
    const slim = (r) => ({title: r.title, dates: r.dates, types: r.types, reviewForm: r.reviewForm, noFiles: r.noFiles, files: r.files});
    const box = (a, kind, field) => W(a, kind).locator(`input[name="${field}-removed"]`).first();
    const values = async (a, kind) => (await read(a, kind)).dates;
    /** Leave the date box by a press on the window's title (Tab would open the next box's calendar over the buttons). */
    const out = async (a, kind) => { await W(a, kind).getByRole('heading').first().click(); await a.page.locator('#ui-datepicker-div').waitFor({state: 'hidden', timeout: 5000}).catch(() => {}); await sleep(400); };
    /** Keys into a date box; `blur: false` leaves the caret there. */
    async function type(a, kind, field, value, {blur = true} = {}) {
        const b = box(a, kind, field);
        await b.click(); await b.press('ControlOrMeta+a'); await b.press('Delete');
        if (value) await b.pressSequentially(value, {delay: 25});
        const typed = await values(a, kind);
        if (blur) await out(a, kind);
        return {typed: value, whileTyping: typed[field], left: blur ? (await values(a, kind))[field] : undefined};
    }
    /** A day from the calendar. */
    async function pick(a, kind, field, ymd) {
        const [y, m, d] = ymd.split('-').map(Number); const cal = a.page.locator('#ui-datepicker-div');
        await box(a, kind, field).click(); await cal.waitFor({timeout: T});
        await cal.locator('select.ui-datepicker-year').selectOption(String(y)); await cal.locator('select.ui-datepicker-month').selectOption(String(m - 1));
        await cal.locator('td:not(.ui-datepicker-other-month) a').filter({hasText: new RegExp(`^${d}$`)}).first().click();
        await cal.waitFor({state: 'hidden', timeout: 10000}).catch(() => {}); await sleep(300);
        return (await values(a, kind))[field];
    }
    /** What a screen reader reaches of the calendar opened from the window's response date box, nothing pressed in it. */
    async function calendar(a, kind) {
        await box(a, kind, 'responseDueDate').click(); await a.page.locator('#ui-datepicker-div').waitFor({timeout: T}); await sleep(300);
        const o = {ariaHidden: await a.page.locator('#ui-datepicker-div').getAttribute('aria-hidden'), ax: await kit.axExposure(a.page, '#ui-datepicker-div'),
            boxByRole: await W(a, kind).getByRole('textbox', {name: 'Response Due Date'}).count(), onScreen: await a.page.locator('#ui-datepicker-div').isVisible()};
        await out(a, kind);
        return o;
    }
    const BUTTON = {edit: 'OK', resend: 'Resend Review Request', remind: 'Send Reminder', reinstate: 'Reinstate Reviewer', add: 'Add Reviewer'};
    /** Press the window's own submit button alone; the answer, the notices (and how long one stays), the dialogs, the window. */
    async function send(a, kind, label, {expectFail = false, watch = false} = {}) {
        const w = W(a, kind); const t0 = Date.now(); a.answer = 'accept';
        const answered = a.page.waitForResponse((r) => /\$\$\$call\$\$\$.*reviewer-grid/i.test(r.url()) && r.request().method() === 'POST', {timeout: expectFail ? 8000 : T}).catch(() => null);
        await w.getByRole('button', {name: BUTTON[kind], exact: true}).click();
        const r = await answered; const o = {button: BUTTON[kind], answer: r ? {status: r.status(), body: flat(await r.text().catch(() => null), 260)} : 'no request'};
        if (watch) { // the notice's life on the page
            const n = a.page.locator('.pkpNotification, .ui-pnotify').filter({hasText: /\S/}); const t1 = Date.now();
            o.noticeSeen = await n.first().waitFor({timeout: 5000}).then(() => true).catch(() => false);
            if (o.noticeSeen) { o.noticeBox = await n.first().boundingBox(); await snap(a, `${label}-notice`); o.noticeGone = await n.first().waitFor({state: 'hidden', timeout: 20000}).then(() => `${Date.now() - t1} ms`).catch(() => 'still there after 20 s'); }
        }
        if (!expectFail) await w.waitFor({state: 'hidden', timeout: 12000}).catch(() => {}); else await sleep(1500);
        await idle(a.page); await sleep(500);
        const s = await snap(a, `${label}-sent`); o.notices = s.notices; o.snap = s.name; o.windowOpen = await isOpenW(a, kind);
        if (o.windowOpen) { const b = w.getByRole('button', {name: BUTTON[kind], exact: true}); o.submitDisabled = await b.isDisabled().catch(() => null); o.inWindowErrors = await w.locator('label.error, .error').evaluateAll((els) => els.filter((e) => e.getClientRects().length && e.innerText.trim()).map((e) => e.innerText.trim().slice(0, 160))).catch(() => null); }
        const x = a.since(t0); o.dialogs = x.dialogs; o.bad = x.net.filter((e) => e.s >= 400).map((e) => `${e.m} ${e.s} ${e.u}`); o.since = new Date(t0 - 1000);
        return o;
    }
    /** Leave the window: 'cancel' (the bottom link), 'close' (the top bar), 'escape'. */
    async function leave(a, kind, how, answer, label) {
        const w = W(a, kind); const t0 = Date.now(); a.answer = answer || 'accept';
        if (how === 'cancel') await w.locator('a:visible').filter({hasText: /^\s*Cancel\s*$/}).last().click();
        else if (how === 'escape') await a.page.keyboard.press('Escape'); // on purpose: a window's way out
        else await w.getByRole('button', {name: 'Close', exact: true}).first().click();
        await sleep(1500); await idle(a.page);
        const x = a.since(t0); const o = {how, asked: x.dialogs.map((d) => `${d.type}: ${d.message} → ${d.answered}`), posts: x.net.filter((e) => e.m === 'POST').map((e) => e.u.slice(-80)), stillOpen: await isOpenW(a, kind)};
        const s = await snap(a, label, {png: false}); o.snap = s.name; o.notices = s.notices; if (o.stillOpen) o.values = slim(await read(a, kind)); a.answer = 'accept';
        await sleep(500);
        return o;
    }
    /** "History" of a row: its dated lines. */
    async function history(a, name, label) {
        await sleep(500);
        await rowOf(a, name).getByRole('button', {name: /More Actions/}).click(); await a.page.getByRole('menuitem', {name: 'History', exact: true}).click();
        const h = a.page.locator('.pkp_review_history').last(); await h.locator('div').first().waitFor({timeout: T}); await idle(a.page); await sleep(300);
        const lines = (await h.locator(':scope > div').allInnerTexts()).map((x) => flat(x, 120)); const s = await snap(a, label);
        await a.page.getByRole('dialog').filter({has: a.page.locator('.pkp_review_history')}).last().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1000);
        return {lines, snap: s.name};
    }
    /** Statistics › Reports › "Review Report": header and the reviewer's lines. */
    async function reviewReport(a, ctx, family) {
        await a.page.goto(`/index.php/${ctx}/stats/reports`); await idle(a.page);
        const link = a.page.getByRole('link', {name: 'Review Report', exact: true}).first(); await link.waitFor({timeout: T});
        const [d] = await Promise.all([a.page.waitForEvent('download', {timeout: 60000}), link.click()]);
        const text = fs.readFileSync(await d.path(), 'utf8').replace(/^\uFEFF/, ''); const out = []; let r = [], c = '', q = false;
        for (let i = 0; i < text.length; i++) { const x = text[i]; if (q) { if (x === '"' && text[i + 1] === '"') { c += '"'; i++; } else if (x === '"') q = false; else c += x; } else if (x === '"') q = true; else if (x === ',') { r.push(c); c = ''; } else if (x === '\n') { r.push(c); out.push(r); r = []; c = ''; } else if (x !== '\r') c += x; }
        const head = out[0] || []; const pickCols = head.map((h, i) => [h, i]).filter(([h]) => /remind|given|family|due|confirmed|notified|declined/i.test(h));
        return {header: head, rows: out.slice(1).filter((x) => x.some((v) => v.includes(family))).map((x) => Object.fromEntries(pickCols.map(([h, i]) => [h, flat(x[i], 60)])))};
    }
    const linkIn = (html, re) => { const m = [...(html || '').matchAll(/<a\b[^>]*href=(["'])([^"']+)\1[^>]*>([\s\S]*?)<\/a>/gi)].find((x) => re.test(x[3].replace(/<[^>]+>/g, '').trim()) || re.test(x[2])); return m ? m[2].replace(/&amp;/g, '&') : null; };
    const here = (l) => (l ? l.replace(/^https?:\/\/[^/]+/, app.baseURL) : l);
    const mask = (l) => (l ? l.replace(/^https?:\/\/[^/]+/, '').replace(/((?:key|validate)=)[^&]+/, '$1…') : l);
    const db1 = (sid, uname) => L.db(`select ra.date_response_due::date, ra.date_due::date, ra.review_method, ra.date_reminded is not null, ra.request_resent, ra.declined, ra.review_form_id from review_assignments ra join users u on u.user_id=ra.reviewer_id where ra.submission_id=${sid} and u.username='${uname}'`);
    const {ReviewWizardPage} = require(`${L.LINE}/shared/playwright/pages/ReviewerPages.js`);
    /** The reviewer's own page of the request, step 1, in a browser of their own. */
    async function reviewer(c, k, s) {
        const a = await L.actor(c.u[k], c.J); await a.page.goto(`/index.php/${c.J}/reviewer/submission/${s.id}`); await idle(a.page); await sleep(600);
        a.wizard = new ReviewWizardPage(a.page, c.J); return a;
    }
    return {...L, context, FORMS, W, menu, open, ready, read, slim, type3: type, pickDay: pick, out, calendar, send, leave3: leave, history, reviewReport, linkIn, here, mask, db1, reviewer, rowOf, rowText, isOpenW, values};
};
