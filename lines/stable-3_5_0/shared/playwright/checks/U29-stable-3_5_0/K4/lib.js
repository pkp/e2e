// U29 "Review setup & review forms" on stable-3_5_0, claim check chunk K4: helpers of k4.js (the entry script,
// which says how to run it); requiring this file runs nothing. Built on U28's K3/lib.js (bookkeeping, browsers,
// the wizard, the reviewer row's windows). Here: the scratch journal, the "Review Forms" list as data, its
// presses and confirmations, the form window, the two windows with a "Review Form" list, step 3 as data.
const path = require('path');
const {tag, idle} = require('../../../probe');
const L = require('../../U28-stable-3_5_0/K3/lib');
const {P, REPO, flat, sleep, fact, snap} = L;
const {pastLegacyModalCleanup} = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/support/legacy.js'));

const SAVED = 'Your changes have been saved.';
const UNSAVED = 'The data on this form has changed. Do you wish to continue without saving?';
const X = 'externalReviewer';
/** key → [given, family, role, the one app that has it] */
const PEOPLE = {
    mgr: ['Mona', 'Manager', 'manager'], ed: ['Edda', 'Editor', 'editor'], se: ['Sena', 'Section', 'sectionEditor'], au: ['Avery', 'Author', 'author'],
    rv1: ['Rhea', 'Revone', X], rv2: ['Robin', 'Revtwo', X], rv3: ['Rudy', 'Revthree', X], rv4: ['Ruth', 'Revfour', X], rv5: ['Rory', 'Revfive', X], sp: ['Spencer', 'Spare', X],
    irv: ['Ines', 'Internal', 'internalReviewer', 'omp'],
};
async function journal(app, prefix, keys, extra = {}) {
    const J = tag(`u29vk4${prefix}`); const u = {}; const n = {}; const users = [];
    for (const k of keys) {
        const [g, f, role, only] = PEOPLE[k]; if (only && only !== app.name) continue;
        u[k] = `${J}${k}`; n[k] = `${g} ${f}`; users.push({username: u[k], givenName: g, familyName: f, roles: [role]});
    }
    const {context, ...rest} = extra;
    const ctx = await app.api.createContext({tag: J, context: {contactName: 'Carla Contact', contactEmail: `${J}contact@mail.test`, ...(context || {})}, users, ...rest});
    fact(`context ${prefix}`, {path: J, id: ctx.contextId});
    return {J, id: ctx.contextId, u, n, since: new Date()};
}
const ask = (j, k, status, reviewForm) => ({username: j.u[k], status, ...(reviewForm ? {reviewForm} : {})});
/** How many messages each account of the journal has had since it was made. */
async function mails(app, j) { const o = {}; for (const k of Object.keys(j.u)) o[k] = ((await app.mail._search({to: `${j.u[k]}@mail.test`, since: j.since})).messages || []).length; return o; }

async function until(read, what, ms = 15000) {
    for (const end = Date.now() + ms; ;) { if (await read().catch(() => false)) return true; if (Date.now() > end) throw new Error(`not on screen within ${ms} ms: ${what}`); await sleep(60); }
}

// ---------------------------------------------------------------------------------------------------
// The list.
/** "Review Forms" opened by the tabs, on a page loaded afresh. */
async function open(a) {
    if (!a.S) { a.S = new L.ReviewSettingsPage(a.page, a.ctx); a.F = a.S.forms; }
    await a.page.goto(a.app.url(`/index.php/${a.ctx}/user/profile`));
    await a.S.goto('Review Forms'); await a.F.grid.locator('tbody tr').first().waitFor({state: 'attached', timeout: 30000}); await idle(a.page);
}
/** The list on screen, top to bottom. `links` are a row's controls when its line of controls is open under it. */
const list = (a) => a.F.panel.evaluate((root) => {
    const vis = (e) => e.getClientRects().length > 0; const t = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    return {
        heading: [...root.querySelectorAll('h1,h2,h3,h4')].filter(vis).map(t), above: [...root.querySelectorAll('.header a, ul.actions a')].filter(vis).map(t),
        columns: [...root.querySelectorAll('thead th')].filter(vis).map(t), below: [...root.querySelectorAll('.order_finish_controls a')].filter(vis).map(t),
        empty: [...root.querySelectorAll('tbody.empty')].filter(vis).map(t),
        lines: [...root.querySelectorAll('tbody tr')].filter(vis).filter((r) => t(r) && !r.closest('tbody.empty')).map((r) => {
            if (!r.classList.contains('gridRow')) return `   [${[...r.querySelectorAll('a')].filter(vis).map(t).join(', ')}]`;
            const c = [...r.querySelectorAll('td')]; const b = r.querySelector('input[type=checkbox]');
            return `${t(c[0]).replace(/^Settings /, '')} | ${t(c[1])} | ${t(c[2])} | ${b ? (b.checked ? 'ticked' : 'unticked') + (b.disabled ? ' (disabled)' : '') : 'no box'}`;
        }),
    };
});
const lines = async (a) => (await list(a)).lines;
/** A form's row, by its whole title (`nth`: among rows of one title). */
const row = (a, title, nth = 0) => a.F.rows().filter({has: a.page.locator('td').first().filter({hasText: new RegExp(`(^|Settings)\\s*${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`)})}).nth(nth);
/** The arrow pressed when its line is closed; the names of the links it holds. */
async function controls(a, title, nth = 0) { const c = await a.F.rowControls(row(a, title, nth)); return {c, links: (await c.getByRole('link').allInnerTexts()).map((x) => x.trim())}; }
/** The page notices polled for `ms`: text, whether it stands inside a window, where it stands. */
async function notices(a, ms = 3000, going = null, cap = 25000) {
    const seen = new Map();
    // `going`: a window on its way out; the time counts from when it is gone.
    for (let end = Date.now() + ms, last = Date.now() + cap; Date.now() < end; await sleep(150)) {
        if (going && Date.now() < last && (await going.isVisible().catch(() => false))) end = Date.now() + ms;
        for (const x of await a.page.locator('.pkpNotification').evaluateAll((e) => e.filter((n) => n.getClientRects().length).map((n) => { const r = n.getBoundingClientRect(); return {text: n.innerText.trim().replace(/\s*×?\s*Close$/, '').replace(/\s+/g, ' '), insideWindow: !!n.closest('[role=dialog]'), top: Math.round(r.top), right: Math.round(innerWidth - r.right)}; })).catch(() => [])) if (!seen.has(x.text)) seen.set(x.text, x);
    }
    return [...seen.values()];
}
const quiet = (a) => until(async () => (await a.page.locator('.pkpNotification:visible').count()) === 0, 'the earlier notice gone', 12000).catch(() => {});
/** The question a press raised, answered with `button`; what the window held and what followed. */
async function answer(a, button, label, {watch = 2500, settle = true, cap} = {}) {
    const d = a.page.getByRole('dialog').filter({hasText: 'Are you sure'}).last(); await d.waitFor({timeout: 20000});
    const o = {question: flat(await d.innerText(), 400), heading: flat(await d.getByRole('heading').first().innerText().catch(() => null), 60), buttons: (await d.getByRole('button').allInnerTexts()).map((x) => x.trim())};
    if (label) await snap(a.page, `${label}-question`);
    await d.getByRole('button', {name: button, exact: true}).click(); o.pressed = button;
    o.notices = (await notices(a, watch, d, cap)).map((x) => x.text); o.windowGone = !(await d.isVisible().catch(() => false));
    if (settle) await idle(a.page);
    if (label && settle) await snap(a.page, `${label}-after`);
    return o;
}
/** "Copy" or "Delete" of a row pressed and answered. */
async function press(a, title, name, button, label, {nth = 0, ...opt} = {}) { const {c} = await controls(a, title, nth); await quiet(a); await a.F.control(c, name).click(); return answer(a, button, label, opt); }
/** The "Active" box pressed and answered. */
async function tick(a, title, button, label, opt = {}) { const b = a.F.activeBox(row(a, title)); await quiet(a); const was = await b.isChecked(); await b.click(); const o = await answer(a, button, label, opt); return {was, ...o, now: await b.isChecked().catch(() => null)}; }
async function startOrder(a) { await a.F.orderLink.click(); await a.F.grid.getByRole('link', {name: 'Done', exact: true}).waitFor({timeout: 10000}); }
async function drag(a, grid, from, to) {
    const find = (x) => grid.locator('tbody tr.gridRow').filter({hasText: x}).first(); const s = await find(from).boundingBox(); const t = await find(to).boundingBox(); const m = a.page.mouse;
    await m.move(s.x + 40, s.y + s.height / 2); await m.down(); await m.move(s.x + 40, s.y + s.height / 2 - 5, {steps: 5}); await m.move(t.x + 40, t.y + 3, {steps: 20}); await m.move(t.x + 40, t.y + 2, {steps: 2}); await m.up(); await sleep(400);
}

// ---------------------------------------------------------------------------------------------------
// The form's window.
const win = (a) => a.F.formWindow();
const isOpen = (a) => a.F.windowHeading().isVisible().catch(() => false);
const gone = async (a, ms = 8000) => { const g = await a.F.windowHeading().waitFor({state: 'hidden', timeout: ms}).then(() => true, () => false); await pastLegacyModalCleanup(a.page); await sleep(250); return g; };
/** A row's "Edit" or "Preview" pressed; the window with its first tab in. */
async function edit(a, title, name = 'Edit', nth = 0) {
    const {c} = await controls(a, title, nth); await a.F.control(c, name).click();
    await a.F.windowHeading().waitFor({timeout: 20000}); await until(async () => (await win(a).locator('.ui-tabs-panel:visible form').count()) > 0, 'the window\'s first tab', 30000); await idle(a.page);
}
const tabs = (a) => win(a).locator('#editReviewFormTabs').getByRole('tab').evaluateAll((e) => e.map((x) => `${x.innerText.trim()}${x.getAttribute('aria-selected') === 'true' ? ' [open]' : ''}${x.getAttribute('aria-disabled') === 'true' ? ' [greyed]' : ''}`));
/** The preview's parts in order: T text, * the required mark, C a control. */
const preview = (a) => a.F.previewForm.evaluate((form) => {
    const out = []; const walk = (n) => {
        if (n.nodeType === 3) { const x = n.textContent.replace(/\s+/g, ' ').trim(); if (x) out.push(`T:${x}`); return; }
        if (n.nodeType !== 1 || ['SCRIPT', 'STYLE'].includes(n.tagName)) return;
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(n.tagName)) { if (n.type !== 'hidden') out.push(`C:${n.tagName.toLowerCase()}/${n.type}`); if (n.tagName !== 'SELECT') return; }
        if (n.classList.contains('req')) { out.push(`REQ:${n.textContent.trim()}`); return; }
        n.childNodes.forEach(walk);
    }; walk(form); return out.slice(0, 60);
});
const items = async (a) => (await a.F.itemRows().allInnerTexts()).map((x) => flat(x, 80).replace(/^Settings[ |]*/, ''));
const errorsIn = (a, form) => form.locator('label.error, .error').evaluateAll((e) => e.filter((x) => x.getClientRects().length && x.tagName === 'LABEL').map((x) => `${x.getAttribute('for') || ''}: ${x.innerText.trim()}`));
const dialogsSince = (a, n) => a.dialogs.slice(n).map((d) => `${d.type}: ${d.message}`);
/** The description's editor: its text. */
const description = (a) => a.F.formFields.locator('iframe').first().contentFrame().locator('body').innerText();
async function typeDescription(a, text) { const {waitForEditorReady, editorIdOf} = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/support/richtext.js')); const f = a.F.formFields.locator('iframe').first(); await waitForEditorReady(a.page, await editorIdOf(f)); await f.contentFrame().locator('body').click(); await a.page.keyboard.press('Control+End'); await a.page.keyboard.type(text, {delay: 8}); }

// ---------------------------------------------------------------------------------------------------
// The two windows with a "Review Form" list.
async function formList(m) {
    const s = P.reviewFormSelect(m); if (!(await s.count())) return {list: 'none', words: /Review Form/.test((await m.innerText()).replace(/Review Forms/g, ''))};
    return {list: await s.locator('option').evaluateAll((o) => o.map((x) => `${x.text.trim()}${x.selected ? ' [selected]' : ''}`))};
}
/** Add Reviewer with `who` chosen: its "Review Form" list; left by "Cancel". */
async function addList(a, s, who, label, {round} = {}) {
    await L.openRound(a, s, round); const m = await P.openAddReviewerModal(a.page); await P.selectReviewer(a.page, m, who); const o = await formList(m); await snap(a.page, label);
    await m.getByRole('link', {name: 'Cancel', exact: true}).first().click(); await m.waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); await sleep(500); return o;
}
/** A reviewer row's "Edit" window: its "Review Form" list; `choose` picks an entry; left by `how`. */
async function editList(a, s, who, label, {how = 'Cancel', choose, open: fresh = true} = {}) {
    if (fresh) await L.openRound(a, s);
    const o = {menu: await L.rowMenu(a, who)}; if (!o.menu.includes('Edit')) { await snap(a.page, label); return o; }
    const m = await L.openEdit(a, who); Object.assign(o, await formList(m)); await snap(a.page, label);
    if (choose) await P.reviewFormSelect(m).selectOption({label: choose});
    const d = a.dialogs.length;
    if (how === 'OK') { await m.getByRole('button', {name: 'OK', exact: true}).click(); o.closed = await m.locator('form#editReviewForm').waitFor({state: 'hidden', timeout: 30000}).then(() => true, () => false); o.notices = (await notices(a, 2500)).map((x) => x.text); await idle(a.page); await snap(a.page, `${label}-ok`); }
    else { await m.getByRole('link', {name: 'Cancel', exact: true}).first().click(); await m.locator('form#editReviewForm').waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); await sleep(500); }
    if (a.dialogs.length > d) o.asked = dialogsSince(a, d);
    return o;
}

// ---------------------------------------------------------------------------------------------------
/** Step 3 of the wizard as data: its words, the questions' answers, the free-text boxes. */
const step3 = (a) => a.page.locator('#reviewStep3Form').evaluate((f) => {
    const vis = (e) => e.getClientRects().length > 0; const t = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : '');
    return {
        text: t(f).slice(0, 700), answers: [...f.querySelectorAll('[name^="reviewFormResponses"]')].map((e) => (/radio|checkbox/.test(e.type) ? `${t(e.closest('label')) || e.value}${e.checked ? ' [chosen]' : ''}` : `"${e.value}"`)),
        freeText: [...f.querySelectorAll('iframe[id^="comments"]')].filter(vis).map((i) => i.contentDocument.body.innerText.trim()),
    };
});

module.exports = {...L, PEOPLE, SAVED, UNSAVED, journal, ask, mails, until, open, list, lines, row, controls, notices, quiet, answer, press, tick, startOrder, drag, win, isOpen, gone, edit, tabs, preview, items, errorsIn,
    dialogsSince, description, typeDescription, formList, addList, editList, step3, pastLegacyModalCleanup};
