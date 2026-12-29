// U27 "Reviewer assignment & management" on stable-3_5_0, claim check K6: helpers of k6.js (the entry script, which says
// how to run it). On top of ../K5/lib.js and what it stands on (../K4, ../K3, ../K2): the row menu's windows with one
// letter and one box ("Unassign Reviewer", "Cancel Reviewer", "Reinstate Reviewer"), "Email Reviewer" and "Editorial
// Notes" as data, their submit and their ways out; a discussion's participants. Nothing here asserts.
const makeK5 = require('../K5/lib');

const FORMS = {'Unassign Reviewer': 'unassignReviewerForm', 'Cancel Reviewer': 'unassignReviewerForm', 'Reinstate Reviewer': 'reinstateReviewerForm', 'Resend Review Request': 'resendRequestReviewerForm', 'Send Reminder': 'sendReminderForm', 'Email Reviewer': 'emailReviewerForm', 'Editorial Notes': 'reviewerGossipForm'};
const SUBMITS = {'Email Reviewer': 'Send Email', 'Editorial Notes': 'OK'};

module.exports = (app) => {
    const K = makeK5(app);
    const {T, flat, sleep, idle, kit, snap, row, item, rowOf, openWf} = K;

    async function context(prefix, people, extra = {}) {
        const J = kit.tag(`u27vk6${prefix}`); const u = {}, name = {};
        const users = Object.entries(people).map(([k, [g, f, roles, more]]) => { u[k] = `${J}${k.toLowerCase()}`; name[k] = `${g} ${f}`; return {username: u[k], givenName: g, familyName: f, roles, ...(more || {})}; });
        const {context: cx, also = [], ...rest} = extra;
        const r = await app.api.createContext({tag: J, context: {name: `K6 ${prefix} ${J}`, contactName: 'Connie Contact', contactEmail: `${J}c@mail.test`, ...(cx || {})}, users: [...users, ...also], ...rest});
        const c = {J, id: r.contextId, u: {...u, admin: 'admin'}, name}; K.fact(`context-${prefix}`, {J, id: r.contextId}); return c;
    }

    // ---- one row window --------------------------------------------------------------
    const F = (a, entry) => a.page.locator(`form#${FORMS[entry]}:visible`).last();
    const W = (a, entry) => a.page.getByRole('dialog').filter({has: a.page.locator(`form#${FORMS[entry]}`)}).last();
    const isUp = (a, entry) => F(a, entry).isVisible().catch(() => false);
    const body = (a, entry) => F(a, entry).frameLocator('iframe').first().locator('body');
    async function show(a, name, entry) {
        if (entry === 'Send Reminder') { await sleep(600); await rowOf(a, name).getByRole('button', {name: entry, exact: true}).click(); } else await item(a, name, entry);
        await F(a, entry).waitFor({timeout: T});
        const ok = await a.page.waitForFunction((id) => { const m = window.tinyMCE || window.tinymce; const x = [...document.querySelectorAll(`form#${id} textarea`)]; return x.length && x.every((t) => { const e = m && m.get(t.id); return e && e.initialized; }); }, FORMS[entry], {timeout: 30000}).then(() => true).catch(() => false);
        await idle(a.page); await sleep(900); return ok;
    }
    /** The open window as data: headings, visible lines, controls, the letter and its label. */
    const see = (a, entry) => W(a, entry).evaluate((el, id) => {
        const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const form = [...el.querySelectorAll(`form#${id}`)].filter(vis).pop() || el.querySelector(`form#${id}`); const m = window.tinyMCE || window.tinymce; const t = form.querySelector('textarea'); const ed = t && m && m.get(t.id);
        return {title: [...el.querySelectorAll('h1,h2')].filter(vis).map((h) => f(h.innerText)).filter(Boolean), lines: (form.innerText || '').split('\n').map(f).filter(Boolean),
            controls: [...form.querySelectorAll('input, select, textarea, button, a')].filter((e) => e.type !== 'hidden' && vis(e) && !e.closest('.mce-tinymce, .tox')).map((e) => `${e.tagName.toLowerCase()}${e.type ? `:${e.type}` : ''} ${e.name || f(e.innerText)}${['checkbox', 'radio'].includes(e.type) ? (e.checked ? ' [ticked]' : ' [empty]') : e.tagName === 'INPUT' ? ` = ${e.value}` : ''}${e.readOnly ? ' [readonly]' : ''}${e.disabled ? ' [disabled]' : ''}`),
            choosers: [...form.querySelectorAll('select')].filter(vis).length, starred: [...form.querySelectorAll('label, .label')].filter((e) => vis(e) && e.querySelector('.req')).map((e) => f(e.innerText)),
            editor: !!ed, toolbar: ed && ed.getContainer() ? [...ed.getContainer().querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || b.title || f(b.innerText)).filter(Boolean) : null,
            letter: ed ? ed.getContent({format: 'text'}).replace(/\n+/g, ' | ').slice(0, 1200) : null, html: ed ? ed.getContent().slice(0, 1600) : null};
    }, FORMS[entry]);
    async function look(a, name, entry, label) { const ready = await show(a, name, entry); const o = await see(a, entry); o.editorReady = ready; o.snap = (await snap(a, label)).name; return o; }
    const letterNow = (a, entry) => body(a, entry).innerText().then((x) => flat(x, 200)).catch(() => null);
    async function write(a, entry, text, {how = 'start'} = {}) {
        const b = body(a, entry); await b.click(); await sleep(200);
        if (how === 'start') await a.page.keyboard.press('ControlOrMeta+Home'); else await a.page.keyboard.press('ControlOrMeta+a');
        if (how === 'empty') await a.page.keyboard.press('Delete'); else if (text) await a.page.keyboard.type(text, {delay: 15});
        await sleep(300);
    }
    const box = (a, entry) => F(a, entry).locator('input[name="skipEmail"]');
    const errors = (a, entry) => F(a, entry).locator('label.error, .error, .sub_label.error, .notifyFormError, .pkp_form_error').evaluateAll((els) => els.filter((e) => e.getClientRects().length && e.innerText.trim()).map((e) => `${e.tagName.toLowerCase()}.${e.className} for=${e.getAttribute('for') || '-'}: ${e.innerText.replace(/\s+/g, ' ').trim().slice(0, 120)}`)).catch(() => null);
    /** Press the window's own submit button alone, and what came of it. */
    async function send(a, entry, label, {name = null, wait = 20000} = {}) {
        const t0 = Date.now(), slog = kit.serverLog(app), from = slog.mark(); const o = {since: new Date(t0 - 1000)}; const button = SUBMITS[entry] || entry;
        const op = {'Unassign Reviewer': /update-unassign/, 'Cancel Reviewer': /update-unassign/, 'Reinstate Reviewer': /update-reinstate/, 'Email Reviewer': /send-email/, 'Editorial Notes': /gossip/}[entry];
        const answered = a.page.waitForResponse((r) => op.test(r.url()) && r.request().method() === 'POST', {timeout: 15000}).catch(() => null);
        await F(a, entry).getByRole('button', {name: button, exact: true}).click(); const r = await answered; o.answer = r ? `${r.status()} ${flat(await r.text().catch(() => null), 140)}` : 'no request';
        if (r && r.ok()) await F(a, entry).waitFor({state: 'hidden', timeout: wait}).catch(() => {}); else await sleep(3000);
        await sleep(1200); await idle(a.page); const s = await snap(a, label); o.snap = s.name; o.notices = s.notices; o.windowOpen = await isUp(a, entry);
        if (o.windowOpen) { o.errors = await errors(a, entry); o.button = await F(a, entry).getByRole('button', {name: button, exact: true}).evaluate((e) => ({disabled: e.disabled, cls: e.className})).catch(() => null); o.spinner = await F(a, entry).locator('.pkp_spinner').evaluateAll((els) => els.filter((e) => e.getClientRects().length && getComputedStyle(e).opacity !== '0').length).catch(() => null); }
        const x = a.since(t0); o.asked = x.dialogs; const bad = slog.since(from, {only: `/${a.ctx}/`}).filter((l) => /\[5\d\d\]|error|exception/i.test(l)).map((l) => flat(l, 300)).slice(0, 3); if (bad.length) o.server = bad;
        if (name) o.row = await row(a, name); return o;
    }
    /** Out of the window: 'close', 'cancel', 'escape', 'beside'; `answer` for a question the browser asks. */
    async function out(a, entry, how, answer = 'accept') {
        const t0 = Date.now(); a.answer = answer; const w = W(a, entry);
        if (how === 'cancel') await F(a, entry).locator('a:visible').filter({hasText: /^\s*Cancel\s*$/}).last().click();
        else if (how === 'escape') await a.page.keyboard.press('Escape'); // on purpose: a window's way out
        else if (how === 'beside') await a.page.mouse.click(5, 450);
        else await w.getByRole('button', {name: 'Close', exact: true}).first().click();
        await sleep(1500); const x = a.since(t0); const o = {how, answer, asked: x.dialogs.map((d) => `${d.type}: ${d.message} → ${d.answered}`), posts: x.net.filter((e) => e.m === 'POST' && !/fetch-notification/.test(e.u)).map((e) => e.u.slice(-60)), stillOpen: await isUp(a, entry)};
        if (o.stillOpen) { o.letter = await letterNow(a, entry); o.boxTicked = await box(a, entry).isChecked({timeout: 1000}).catch(() => null); } a.answer = 'accept'; await sleep(900); return o;
    }
    const off = async (a, entry) => { if (await isUp(a, entry)) await out(a, entry, 'cancel'); };

    // ---- discussions --------------------------------------------------------------------
    const list = (a) => a.page.locator('div[id^="component-grid-queries-queriesgrid"]').filter({visible: true}).first();
    /** A discussion opened from the list on the page: who it names as participants and the names in its messages. */
    async function discussion(a, subject, label) {
        await list(a).waitFor({timeout: T}).catch(() => {}); await list(a).locator('tr.gridRow, tbody.empty').filter({visible: true}).first().waitFor({timeout: T}).catch(() => {}); await idle(a.page); await sleep(700);
        const l = list(a).locator('tr.gridRow').filter({hasText: subject}).first(); if (!(await l.count())) return {absent: true, list: flat(await list(a).innerText().catch(() => 'no list on the page'), 300), snap: (await snap(a, label)).name};
        await l.getByRole('link', {name: subject}).first().click(); return readDiscussion(a, label);
    }
    async function readDiscussion(a, label, {close = true} = {}) {
        const q = a.page.locator('#readQueryContainer:visible').last(); const up = await q.locator('#participantsListPlaceholder li').first().waitFor({timeout: T}).then(() => true).catch(() => false); await idle(a.page); await sleep(900); const s = await snap(a, label);
        if (!up) return {opened: false, snap: s.name, dialog: flat(s.s.text && s.s.text.dialog, 400), main: flat(s.s.text && s.s.text.main, 300), url: a.page.url().replace(/^https?:\/\/[^/]+/, '')};
        const o = {opened: true, participants: (await q.locator('#participantsListPlaceholder li').allInnerTexts()).map((x) => flat(x, 100)), messages: (await q.locator('tbody:not(.empty) tr.gridRow').allInnerTexts()).map((x) => flat(x, 160)), offers: (await q.getByRole('link').filter({visible: true}).allInnerTexts()).map((x) => flat(x, 40)).filter(Boolean), snap: s.name};
        if (close) { const d = a.page.getByRole('dialog').filter({has: a.page.locator('#readQueryContainer')}).last(); await d.getByRole('button', {name: 'Close', exact: true}).first().click({timeout: 8000}).catch(() => {}); await sleep(1300); } return o;
    }
    return {...K, context6: context, FORMS, F, W, isUp, body, show, see, look6: look, letterNow, write, box, errors, send, out, off, discussion, readDiscussion, list};
};
