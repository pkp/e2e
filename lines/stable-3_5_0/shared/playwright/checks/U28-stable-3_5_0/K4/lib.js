// U28 "Reviewer's review" on stable-3_5_0, claim check chunk K4: helpers of k4.js (the entry script, which says
// how to run it). Built on ../K3/lib.js and ../K2/lib.js; requiring any of them runs nothing. Here: the review
// form's questions, the marks and the box of a refusal with their place in the window, one press of a named button
// with where the mouse landed, the upload window and "Edit a file" step by step.
const {tag, idle} = require('../../../probe');
const L = require('../K3/lib');
const {P, flat, sleep, fact, snap, legacyTabLoaded, pastLegacyModalCleanup} = L;

const R = 'externalReviewer';
/** key → [given, family, roles, only on this app]. `mrv`, `srv`, `arv`: a reviewer who holds a second role. */
const PEOPLE = {
    mgr: ['Mona', 'Manager', ['manager']], ed: ['Edda', 'Editor', ['editor']], se: ['Sena', 'Section', ['sectionEditor']],
    fund: ['Fay', 'Funding', ['funding']], au: ['Avery', 'Author', ['author']], rv1: ['Rhea', 'Revone', [R]], rv2: ['Robin', 'Revtwo', [R]],
    mrv: ['Mia', 'Managerrev', ['manager', R]], srv: ['Seb', 'Sectionrev', ['sectionEditor', R]], arv: ['Abe', 'Authorrev', ['author', R]],
    irv: ['Ines', 'Internal', ['internalReviewer'], 'omp'],
};
async function journal(app, prefix, keys, extra = {}) {
    const J = tag(`u28sk4${prefix}`); const u = {}; const n = {}; const users = [];
    for (const k of keys) {
        const [g, f, roles, only] = PEOPLE[k]; if (only && only !== app.name) continue;
        u[k] = `${J}${k}`; n[k] = `${g} ${f}`; users.push({username: u[k], givenName: g, familyName: f, roles});
    }
    const ctx = await app.api.createContext({tag: J, context: {contactName: 'Carla Contact', contactEmail: `${J}contact@mail.test`}, users, ...extra});
    fact(`context ${prefix}`, {path: J, id: ctx.contextId});
    return {J, id: ctx.contextId, u, n};
}

// --------------------------------------------------------------------------------------------------- the form
const KINDS = {small: 'smalltextfield', line: 'textfield', area: 'textarea', radio: 'radiobuttons', check: 'checkboxes', drop: 'dropdownbox'};
const OPTIONS = {radio: ['Yes', 'No'], check: ['Figures', 'Tables'], drop: ['Biology', 'Physics']};
const q = (kind, name, required, description) => ({question: `Q ${name}`, type: KINDS[kind], required: !!required, ...(OPTIONS[kind] ? {options: OPTIONS[kind]} : {}), ...(description ? {description} : {})});
const FORMS = {
    s8: {title: 'K4 mixed', description: 'K4 form description.', elements: [q('radio', 'radio', true, 'K4 question description.'), q('line', 'line'), q('check', 'check'), q('drop', 'drop')]},
    none: {title: 'K4 none required', elements: [q('radio', 'radio'), q('line', 'line'), q('area', 'area')]},
    line: {title: 'K4 one line', elements: [q('line', 'line', true), q('area', 'area')]},
    two: {title: 'K4 two lines', elements: [q('line', 'first', true), q('line', 'last', true)]},
    full: {title: 'K4 eight', elements: [q('small', 'small', true), q('line', 'line', true), q('area', 'area', true), q('radio', 'radio', true), q('check', 'check', true), q('drop', 'drop', true), q('line', 'optional'), q('line', 'last', true)]},
    ...Object.fromEntries(Object.keys(KINDS).map((k) => [`only-${k}`, {title: `K4 only ${k}`, elements: [q(k, k, true)]}])),
};
const formList = (...ks) => ks.map((k) => FORMS[k]);
/** The block of one question, by its text. */
const block = (a, name) => a.page.locator('#reviewStep3Form .section').filter({has: a.page.locator('input,textarea,select')}).filter({hasText: `Q ${name}`}).last();
const textBox = (a, name) => block(a, name).locator('input[type=text], textarea').first();
/**
 * An answer put in. how: `keys` typed, `fill` set with an input event and no key, `insert` committed as an input method
 * does, `paste` the browser's own paste command with no key released (what a mouse's "Paste" does), `ctrlv` the keyboard's.
 */
async function answer(a, kind, name, how = 'keys', text = `K4 ${name} answer`) {
    if (kind === 'radio') { await block(a, name).getByRole('radio', {name: 'Yes', exact: true}).check(); return; }
    if (kind === 'check') { await block(a, name).getByRole('checkbox', {name: 'Figures', exact: true}).check(); return; }
    if (kind === 'drop') { await block(a, name).locator('select').selectOption({label: 'Biology'}); return; }
    const b = textBox(a, name);
    if (how === 'fill') { await b.fill(text); return; }
    if (how === 'paste' || how === 'ctrlv') { await a.page.context().grantPermissions(['clipboard-read', 'clipboard-write']); await a.page.evaluate((t) => navigator.clipboard.writeText(t), text); }
    await b.click();
    if (how === 'keys') await a.page.keyboard.type(text, {delay: 8});
    else if (how === 'insert') await a.page.keyboard.insertText(text);
    else if (how === 'ctrlv') await a.page.keyboard.press('Control+v');
    else { const c = await a.page.context().newCDPSession(a.page); await c.send('Input.dispatchKeyEvent', {type: 'rawKeyDown', commands: ['paste']}); await sleep(80); await c.detach(); }
    const got = await b.inputValue(); if (got !== text) fact(`answer ${name} by ${how} FAILED`, got);
}
const fullKinds = [['small', 'small'], ['line', 'line'], ['area', 'area'], ['radio', 'radio'], ['check', 'check'], ['drop', 'drop'], ['line', 'last']];
/** Every question's answer as the page holds it, and whether the reader can change it. */
const answers = (page) => page.evaluate(() => [...document.querySelectorAll('#reviewStep3Form [name^="reviewFormResponses"]')].map((e) => {
    const type = e.type || e.tagName; const v = /radio|checkbox/.test(type) ? e.checked : e.tagName === 'SELECT' ? (e.selectedOptions[0] || {}).text : e.value;
    return `${type}${/radio|checkbox/.test(type) ? `:${(e.closest('label') || e.parentElement).innerText.trim()}` : ''}=${v}${e.disabled ? ' (disabled)' : ''}${e.readOnly ? ' (readonly)' : ''}`;
}));
/** The refusal's messages, each with the question it sits in and whether it is in the window; the box; the buttons. */
const state3 = (page) => page.evaluate(() => {
    const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; const t = (e) => (e.innerText || '').trim().replace(/\s+/g, ' ');
    const inView = (e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; };
    const box = document.querySelector('#reviewStep3MessageBox'); const btn = [...document.querySelectorAll('#reviewStep3Form button')].filter((b) => vis(b) && t(b) === 'Submit Review').pop();
    return {
        marks: [...document.querySelectorAll('#reviewStep3Form label.error')].filter((e) => vis(e) && t(e)).map((e) => {
            const f = e.getAttribute('for') || ''; let s = e.parentElement; while (s && !/Q \w+|Recommendation/.test(t(s))) s = s.parentElement;
            return `${((s && t(s).match(/Q \w+|Recommendation/)) || [f])[0]}: ${t(e)}${inView(e) ? '' : ' (out of view)'}`;
        }),
        box: box && vis(box) ? `${t(box)}${inView(box) ? '' : ' (out of view)'}` : null,
        notices: [...document.querySelectorAll('.app__notifications .pkpNotification, .ui-pnotify')].filter(vis).map(t), scrollY: Math.round(scrollY), submitY: btn ? Math.round(btn.getBoundingClientRect().y) : null,
        tab: t(document.querySelector('[role=tab][aria-selected=true]') || document.body).slice(0, 40),
    };
});
/** The same read at several moments after "now". */
async function timeline(page, at = [0, 120, 300, 600, 1500]) {
    const t0 = Date.now(); const out = [];
    for (const ms of at) { while (Date.now() - t0 < ms) await sleep(15); const s = await state3(page); out.push({ms: Date.now() - t0, marks: s.marks, box: !!s.box, submitY: s.submitY, scrollY: s.scrollY}); }
    return out;
}
/** One press of a button: what the mouse landed on, whether the question came, what was sent and shown. */
async function press(a, which, label, {ok = null} = {}) {
    const {page, W} = a; const btn = which === 'save' ? W.saveForLaterButton : W.submitReviewButton; const w = L.watch(a); const d0 = a.dialogs.length;
    await page.evaluate(() => { window.__k4 = []; if (window.__k4on) return; window.__k4on = true; for (const t of ['mousedown', 'focusout', 'mouseup', 'click']) document.addEventListener(t, (e) => window.__k4.push(`${t} on ${e.target.tagName.toLowerCase()}${e.target.id ? `#${e.target.id.replace(/-?[0-9a-f]{10,}$/, '')}` : ''} "${(e.target.innerText || e.target.value || '').replace(/\s+/g, ' ').trim().slice(0, 30)}"`), true); });
    const before = await state3(page); const focus = await page.evaluate(() => `${document.activeElement.tagName}[${document.activeElement.name || ''}]`);
    await btn.click();
    const o = {before: {marks: before.marks, box: !!before.box, submitY: before.submitY}, focus};
    if (which === 'save') { await sleep(1500); o.after = await state3(page); } else {
        o.asked = await W.confirmDialog().waitFor({timeout: 6000}).then(() => true).catch(() => false);
        if (o.asked) { o.question = flat(await W.confirmDialog().innerText(), 200); o.buttons = await W.confirmDialog().getByRole('button').allInnerTexts(); }
    }
    o.mouse = await page.evaluate(() => window.__k4 || []).catch(() => []); const y = await state3(page); o.submitY = y.submitY;
    if (o.asked && ok) {
        await W.confirmDialog().getByRole('button', {name: ok, exact: true}).click();
        if (ok === 'OK') await page.waitForFunction(() => /^\s*4\./.test((document.querySelector('[role=tab][aria-selected=true]') || {}).textContent || ''), null, {timeout: 5000}).catch(() => {});
        await sleep(1200); o.after = await state3(page);
    }
    o.sent = w.seen.map((x) => x.status); w.stop(); o.dialogs = a.dialogs.slice(d0);
    if (label) await snap(page, label);
    return o;
}

// --------------------------------------------------------------------------------------------------- the files
const file = (name, body, mimeType) => ({name, mimeType: mimeType || (/\.html$/.test(name) ? 'text/html' : /\.xml$/.test(name) ? 'application/xml' : 'text/plain'), buffer: Buffer.from(body || `Reviewer file ${name}`)});
const HTML = '<!DOCTYPE html>\n<html>\n<head><title>Notes</title></head>\n<body><p>Notes on the tables</p></body>\n</html>\n';
const XML = '<?xml version="1.0" encoding="UTF-8"?>\n<notes><note>Notes on the tables</note></notes>\n';
/** Visible fields, buttons and links of a part of the page. */
const controls = (loc) => loc.evaluate((d) => {
    const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; const t = (e) => (e.innerText || '').trim().replace(/\s+/g, ' ');
    return {
        fields: [...d.querySelectorAll('input:not([type=hidden]),select,textarea')].filter(vis).map((e) => `${e.tagName.toLowerCase()}[${e.type}] ${e.name}="${e.type === 'file' ? '' : e.value}" label "${[...(e.labels || [])].map(t).join(' / ')}"${e.required ? ' required' : ''}`),
        buttons: [...d.querySelectorAll('button')].filter(vis).map((b) => `${t(b) || b.getAttribute('aria-label') || '(no name)'}${b.disabled ? ' (disabled)' : ''}`), links: [...d.querySelectorAll('a')].filter(vis).map(t).filter(Boolean),
        text: d.innerText.replace(/\s*\n+\s*/g, ' | ').slice(0, 900),
    };
});
const grid = (a, where = 'reviewer') => a.page.locator(where === 'editor' ? '#readReviewAttachmentsGridContainer' : '#reviewAttachmentsGridContainer');
const listed = async (a, where) => { await sleep(500); await idle(a.page); return {rows: (await grid(a, where).locator('tbody tr.gridRow').allInnerTexts()).map((x) => flat(x, 120).trim()), noFiles: await grid(a, where).locator('tbody.empty').isVisible().catch(() => false), upload: await grid(a, where).getByRole('link', {name: 'Upload File', exact: true}).count(), text: flat(await grid(a, where).innerText(), 200)}; };
const wizard = (a) => a.page.getByRole('dialog').filter({has: a.page.getByRole('tab', {name: '1. Upload File'})}).last();
const step = async (a, name) => { await legacyTabLoaded(wizard(a), name); await idle(a.page); };
async function openUpload(a, label, where) {
    await grid(a, where).getByRole('link', {name: 'Upload File', exact: true}).click(); await wizard(a).getByRole('tab', {name: '1. Upload File'}).waitFor({timeout: 30000}); await wizard(a).locator('input[type=file]').first().waitFor({state: 'attached', timeout: 30000}); await idle(a.page); await sleep(400);
    if (label) await snap(a.page, label);
    return {title: (await wizard(a).locator('h1,h2').allInnerTexts()).map((x) => x.trim()), tabs: (await wizard(a).getByRole('tab').allInnerTexts()).map((x) => x.trim()), ...(await controls(wizard(a)))};
}
async function attach(a, f) {
    const up = a.page.waitForResponse((r) => /upload-file/.test(r.url()) && r.request().method() === 'POST', {timeout: 45000}).catch(() => null);
    await wizard(a).locator('input[type=file]').first().setInputFiles(f); const r = await up; const j = r ? await r.json().catch(() => null) : null;
    await wizard(a).getByRole('button', {name: /Change File/}).waitFor({timeout: 20000}).catch(() => {}); await sleep(700); await idle(a.page);
    return {status: r && r.status(), ok: j && j.status, text: flat(await wizard(a).getByRole('tabpanel').first().innerText(), 300)};
}
/** "Continue" from "1. Upload File" to "2. Review Details", with the browser's alerts and what stays "Loading". */
async function toDetails(a, label) {
    const d0 = a.dialogs.length; await wizard(a).getByRole('button', {name: 'Continue', exact: true}).click(); await step(a, '2. Review Details'); await sleep(3000);
    if (label) await snap(a.page, label);
    const c = await controls(wizard(a)); return {alerts: a.dialogs.slice(d0), loading: /Loading/.test(c.text), ...c};
}
async function finish(a, label) {
    const d0 = a.dialogs.length; await wizard(a).getByRole('button', {name: 'Continue', exact: true}).click(); await step(a, '3. Confirm'); await sleep(400); if (label) await snap(a.page, label);
    const c = await controls(wizard(a)); await wizard(a).getByRole('button', {name: 'Complete', exact: true}).click(); await wizard(a).waitFor({state: 'hidden', timeout: 30000}); await pastLegacyModalCleanup(a.page); await sleep(700); await idle(a.page);
    return {alerts: a.dialogs.slice(d0), ...c};
}
async function upload(a, f, label, where) { const o = {open: await openUpload(a, null, where)}; o.attach = await attach(a, f); o.details = await toDetails(a, label ? `${label}-details` : null); o.confirm = await finish(a); o.list = await listed(a, where); return o; }

const rowNamed = (a, name) => grid(a).locator('tbody tr.gridRow').filter({hasText: name}).first();
async function actions(a, name) {
    const r = rowNamed(a, name); const more = r.locator('a.show_extras'); if (await more.count()) await more.click();
    const c = r.locator('xpath=following-sibling::tr[1]'); await c.locator('a').first().waitFor({state: 'visible', timeout: 10000}).catch(() => {});
    return {row: c, links: (await c.locator('a').filter({visible: true}).allInnerTexts()).map((x) => x.trim())};
}
/** The row's "Edit" window, open and settled, read as data. */
const editWindow = (a) => a.page.getByRole('dialog').filter({hasText: 'Edit a file'}).last();
async function openEditFile(a, name, label) {
    const d0 = a.dialogs.length; const x = await actions(a, name); if (!x.links.includes('Edit')) return {links: x.links};
    await x.row.getByRole('link', {name: 'Edit', exact: true}).click(); await editWindow(a).waitFor({timeout: 20000}); await idle(a.page); await sleep(3000);
    if (label) await snap(a.page, label);
    const c = await controls(editWindow(a)); return {links: x.links, title: (await editWindow(a).locator('h1,h2').allInnerTexts()).map((t) => t.trim()), alerts: a.dialogs.slice(d0), loading: /Loading/.test(c.text), ...c};
}
const nameBox = (a) => editWindow(a).locator('input[name^="name"]').filter({visible: true}).first();
/** The window's way out: Cancel, Close (the arrow at its top) or Escape. */
async function leaveEdit(a, how) {
    const d0 = a.dialogs.length; const w = editWindow(a);
    if (how === 'Escape') await a.page.keyboard.press('Escape'); else if (how === 'Cancel') await w.locator('a.cancelButton, a, button').filter({hasText: /^\s*Cancel\s*$/}).filter({visible: true}).first().click(); else await w.getByRole('button', {name: how, exact: true}).first().click();
    await sleep(1800); const open = await w.isVisible().catch(() => false); return {asked: a.dialogs.slice(d0), open};
}
/** A row's "Delete": its question answered, and what the page said. */
async function remove(a, name, reply, label) {
    const d0 = a.dialogs.length; const x = await actions(a, name); if (!x.links.includes('Delete')) return {links: x.links};
    await x.row.getByRole('link', {name: 'Delete', exact: true}).click(); const d = a.page.getByRole('dialog').filter({hasText: 'Are you sure you wish to delete this item?'}).last(); await d.waitFor({timeout: 15000});
    const o = {question: flat(await d.innerText(), 200), buttons: await d.getByRole('button').allInnerTexts()}; await d.getByRole('button', {name: reply, exact: true}).click(); await sleep(1500); o.notices = (await state3(a.page)).notices; await idle(a.page);
    if (label) await snap(a.page, label);
    o.alerts = a.dialogs.slice(d0); o.list = await listed(a); return o;
}
/** A file's name pressed in the list: the file that came, the answer, and what the page said. */
async function fetchFile(a, name, label) {
    const d0 = a.dialogs.length; const got = []; const on = (r) => { if (/download-file/.test(r.url())) got.push({status: r.status(), type: r.headers()['content-type'], disposition: r.headers()['content-disposition']}); }; const ctx = a.page.context(); ctx.on('response', on);
    const dl = a.page.waitForEvent('download', {timeout: 15000}).then((d) => d.suggestedFilename()).catch(() => null); const link = rowNamed(a, name).locator('a').filter({hasText: name}).first(); const o = {link: await link.evaluate((e) => ({cls: e.className, href: (e.getAttribute('href') || '').replace(/^https?:..[^/]+/, '').slice(0, 160)}))};
    await link.click(); o.file = await dl; ctx.off('response', on); o.answers = got; o.alerts = a.dialogs.slice(d0); o.url = a.page.url().split('index.php')[1]; if (label) await snap(a.page, label); return o;
}
const reload3 = async (a, id, form) => { await L.reopen3(a, id, {form}); await a.W.expectReviewerFilesSettled(); await idle(a.page); };

module.exports = {...L, R, PEOPLE, journal, FORMS, formList, block, textBox, answer, fullKinds, answers, state3, timeline, press, file, HTML, XML, controls, grid, listed, wizard, openUpload, attach, toDetails, finish, upload,
    actions, openEditFile, editWindow, nameBox, leaveEdit, remove, fetchFile, reload3};
