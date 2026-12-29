// U29 "Review setup & review forms" on stable-3_5_0, claim check chunk K5: helpers of k5.js (the entry script,
// which says how to run it); requiring this file runs nothing. Built on ../K4/lib.js (bookkeeping, browsers, the
// "Review Forms" list and the form window). Here: the item window as data, its presses and ways out, a review
// form's questions as any window shows them, the four downloads with the PDF's page as a picture, the author's
// window and the letters of a decision.
const fs = require('fs');
const path = require('path');
const {tag, idle, record, outFile, launch, sql, screen, shot} = require('../../../probe');
const L = require('../K4/lib');
const {P, REPO, flat, sleep, fact, snap, state, until, notices, quiet, errorsIn} = L;
const {pastLegacyModalCleanup, waitForLegacyFormSettled} = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/support/legacy.js'));

const TYPE = {word: 'Single word text box', line: 'Single line text box', ext: 'Extended text box', check: 'Checkboxes (you can choose one or more)', radio: 'Radio buttons (you can only choose one)', drop: 'Drop-down box'};
const X = 'externalReviewer';
const PEOPLE = {
    mgr: ['Mona', 'Manager', 'manager'], ed: ['Edda', 'Editor', 'editor'], se: ['Sena', 'Section', 'sectionEditor'], au: ['Avery', 'Author', 'author'],
    rv1: ['Rhea', 'Revone', X], rv2: ['Robin', 'Revtwo', X], rv3: ['Rudy', 'Revthree', X], rv4: ['Ruth', 'Revfour', X],
};
async function journal(app, prefix, keys, extra = {}) {
    const J = tag(`u29vk5${prefix}`); const u = {}; const n = {}; const users = [];
    for (const k of keys) { const [g, f, role] = PEOPLE[k]; u[k] = `${J}${k}`; n[k] = `${g} ${f}`; users.push({username: u[k], givenName: g, familyName: f, roles: [role]}); }
    const {context, ...rest} = extra;
    const ctx = await app.api.createContext({tag: J, context: {contactName: 'Carla Contact', contactEmail: `${J}contact@mail.test`, ...(context || {})}, users, ...rest});
    fact(`context ${prefix}`, {path: J, id: ctx.contextId});
    return {J, id: ctx.contextId, u, n};
}

// ---------------------------------------------------------------------------------------------------
// The item window.
const LB = '#elementOptionsListbuilderContainer';
/** The form's window on "Form Items", from a page loaded afresh. */
async function openItems(a, title) { await L.open(a); await L.edit(a, title); await a.F.openWindowTab('Form Items'); await a.F.itemsGrid().locator('tbody tr').first().waitFor({state: 'attached', timeout: 30000}); await idle(a.page); }
/** The item window settled: its editor live, its "Response Options" in. */
async function itemReady(a) { await a.F.itemForm.waitFor({timeout: 30000}); await a.F.awaitItemWindowReady(); await a.F.itemForm.locator(`${LB} table`).first().waitFor({timeout: 30000}); await waitForLegacyFormSettled(a.page, a.F.itemForm); await idle(a.page); }
async function newItem(a) { await pastLegacyModalCleanup(a.page); await a.F.createItemLink().click(); await itemReady(a); }
async function editItem(a, q) { await pastLegacyModalCleanup(a.page); const c = await a.F.rowControls(a.F.itemRow(q).first()); await a.F.control(c, 'Edit').click(); await itemReady(a); }
/** "Response Options" as it stands, top to bottom: a fixed row by its text, a row with an open box marked. */
const options = (a) => a.F.itemForm.locator(`${LB} tbody tr`).evaluateAll((trs) => trs.filter((r) => r.getClientRects().length).map((r) => {
    const open = [...r.querySelectorAll('input[type=text]')].filter((i) => i.getClientRects().length); const t = r.innerText.trim().replace(/\s+/g, ' ');
    return r.classList.contains('gridRow') ? `${open.length ? `[open box "${open.map((i) => i.value).join('" "')}"]` : t}${r.classList.contains('gridRowDeleted') ? ' (fading)' : ''}` : `(${t})`;
}));
/** The whole item window as data. */
const itemWindow = (a) => a.F.itemWindow().evaluate((d) => {
    const vis = (e) => e.getClientRects().length > 0; const t = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null); const f = d.querySelector('form#reviewFormElementForm'); const s = f.querySelector('select[name=elementType]');
    const body = (p) => { const i = [...f.querySelectorAll(`iframe[id^="${p}"]`)]; return i.map((x) => `${vis(x) ? '' : '(hidden) '}${x.contentDocument.body.innerText.trim()}`); };
    return {
        heading: t(d.querySelector('h1,h2,h3')), labels: [...f.querySelectorAll('label')].filter(vis).map(t).filter(Boolean), item: body('question'), description: body('description'),
        boxes: [...f.querySelectorAll('input[type=checkbox]')].map((b) => `${b.labels[0] ? b.labels[0].innerText.trim() : b.name}: ${b.checked ? 'ticked' : 'unticked'}`),
        type: s.selectedOptions[0] ? s.selectedOptions[0].text.trim() : null, types: [...s.options].map((o) => o.text.trim()),
        optionsHeading: [...f.querySelectorAll('#elementOptionsListbuilderContainer h1,#elementOptionsListbuilderContainer h2,#elementOptionsListbuilderContainer h3,#elementOptionsListbuilderContainer h4,#elementOptionsListbuilderContainer .header')].filter(vis).map(t), columnHeads: [...f.querySelectorAll('#elementOptionsListbuilderContainer th')].filter(vis).map(t),
        links: [...f.querySelectorAll('a')].filter(vis).map(t).filter(Boolean), buttons: [...f.querySelectorAll('button')].filter(vis).map(t).filter(Boolean),
    };
});
const choose = async (a, k) => { await a.F.itemTypeSelect.selectOption(k ? {label: TYPE[k]} : {index: 0}); await sleep(350); };
const typeOf = (a) => a.F.itemTypeSelect.evaluate((s) => s.selectedOptions[0].text.trim());
const openBox = (a) => a.F.itemForm.locator(`${LB} input[name^="newRowId[possibleResponse]"]`).filter({visible: true}).first();
/** "Add Item" pressed, the text typed; `fix` leaves the box with Enter. */
async function addOption(a, text, {fix = true} = {}) {
    const rows = a.F.itemForm.locator(`${LB} tbody tr.gridRow`); const n = await rows.count();
    await a.F.itemAddOptionLink.click(); await until(async () => (await rows.count()) > n && (await openBox(a).count()) > 0, 'a new open row', 15000); await idle(a.page);
    await openBox(a).click(); if (text) await a.page.keyboard.type(text, {delay: 8});
    if (fix) { await a.page.keyboard.press('Enter'); await until(async () => (await openBox(a).count()) === 0, 'the row fixed', 8000).catch(() => {}); await idle(a.page); }
}
/** A fixed row opened by a press on its text, retyped, left with Enter. */
async function retypeOption(a, from, to) { await a.F.responseOptionRow(from).first().locator('.gridCellDisplay').first().click(); await openBox(a).waitFor({timeout: 8000}); await openBox(a).fill(to); await openBox(a).press('Enter'); await idle(a.page); await sleep(200); }
/** The red "×" pressed; by default the row is waited out. */
async function removeOption(a, text, {gone = true} = {}) { await a.F.responseOptionRemove(text).click(); if (gone) { await until(async () => (await a.F.itemForm.locator(`${LB} tr.gridRowDeleted`).count()) === 0, 'the removed row gone', 8000); await sleep(150); } }
/** Keys into "Item" or "Description" (its first box). The caret stays in. */
async function typeIn(a, field, text, {replace = false} = {}) {
    await a.F.itemForm.locator(`iframe[id^="${field}"]`).first().contentFrame().locator('body').click(); await sleep(120);
    if (replace) { await a.page.keyboard.press('Control+a'); await a.page.keyboard.press('Delete'); } else await a.page.keyboard.press('Control+End');
    if (text) await a.page.keyboard.type(text, {delay: 6}); await sleep(200);
}
/** "Save" pressed alone: its answer, the notices, the reasons in the window, whether the window went. */
async function saveItem(a, label, {watch = 1800} = {}) {
    await quiet(a); const d0 = a.dialogs.length; const seen = [];
    const on = async (r) => { if (/update-review-form-element/.test(r.url())) seen.push({status: r.status(), said: await r.json().then((j) => j.status).catch(() => 'not JSON')}); };
    a.page.on('response', on); await a.F.itemSaveButton.click();
    const n = await notices(a, watch, a.F.itemForm, 12000); await idle(a.page); a.page.off('response', on);
    const o = {sent: seen, notices: n.map((x) => `${x.text}${x.insideWindow ? ' [in the window]' : ''}`), windowGone: !(await a.F.itemForm.isVisible().catch(() => false))};
    if (!o.windowGone) o.reasons = await errorsIn(a, a.F.itemForm);
    if (a.dialogs.length > d0) o.asked = L.dialogsSince(a, d0);
    if (label) await snap(a.page, label);
    return o;
}
/** The item window left by `how`; what was asked, whether it went. A window still there is then left by "Cancel". */
async function leaveItem(a, how, label) {
    const d0 = a.dialogs.length; const w = a.F.itemWindow();
    if (how === 'Close') await w.getByRole('button', {name: /^Close/}).first().click();
    else if (how === 'Cancel') await a.F.itemForm.getByRole('link', {name: 'Cancel', exact: true}).click();
    else if (how === 'Escape, caret out') { await a.F.itemWindowHeading().click(); await a.page.keyboard.press('Escape'); } else await a.page.keyboard.press('Escape');
    const gone = await a.F.itemForm.waitFor({state: 'hidden', timeout: 5000}).then(() => true, () => false); await sleep(300);
    const o = {asked: L.dialogsSince(a, d0), gone}; if (label) await snap(a.page, label);
    if (!gone && a.answer === 'accept') await leaveItem(a, 'Cancel');
    await idle(a.page); await pastLegacyModalCleanup(a.page);
    return o;
}
/** An item reopened, read and left by "Cancel". */
async function reread(a, q, label) { await editItem(a, q); const o = {type: await typeOf(a), options: await options(a)}; if (label) await snap(a.page, label); await leaveItem(a, 'Cancel'); return o; }
/** One item built on screen and saved. */
async function build(a, {q, type, opts = [], required = false, included = true}) {
    await newItem(a); await typeIn(a, 'question', q); await choose(a, type); if (required) await a.F.itemRequiredBox.check(); if (!included) await a.F.itemIncludedBox.uncheck();
    for (const o of opts) await addOption(a, o); return saveItem(a);
}
const stored = (app, j, form) => sql(app, `select e.seq||' '||e.element_type||' '||coalesce((select string_agg(locale||'='||setting_value, ' ; ' order by locale) from review_form_element_settings x where x.review_form_element_id=e.review_form_element_id and x.setting_name='possibleResponses'),'(none)') from review_form_elements e join review_form_settings s on s.review_form_id=e.review_form_id and s.setting_name='title' and s.setting_value='${form}' join review_forms f on f.review_form_id=e.review_form_id where f.assoc_id=${j.id} order by e.seq`).split('\n');

// ---------------------------------------------------------------------------------------------------
// A review form's questions as a window or a page shows them: the words, the answer marked, whether it can be changed.
const questions = (root) => root.evaluate((el) => {
    const vis = (e) => e.getClientRects().length > 0; const t = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : ''); const out = {};
    const add = (sec, c) => {
        const q = [...sec.querySelectorAll('label,.label,legend')].filter((x) => vis(x) && !x.closest('fieldset, ul.checkbox_and_radiobutton') && !x.matches('.error')).map(t).filter(Boolean)[0] || t(sec).slice(0, 60); if (out[q]) return;
        const o = {}; const d = sec.querySelector('.description'); if (d) o.description = t(d); const box = [...sec.querySelectorAll('input[type=radio],input[type=checkbox]')]; const lab = (i) => t(i.closest('label') || (i.labels && i.labels[0]));
        if (box.length) { o.offered = box.map(lab); o.marked = box.filter((i) => i.checked).map(lab); }
        const s = sec.querySelector('select'); if (s) { o.list = [...s.options].map((x) => x.text.trim()); o.shows = s.selectedOptions[0] ? s.selectedOptions[0].text.trim() : null; }
        const x = [...sec.querySelectorAll('input[type=text],textarea')][0]; if (x) { o.text = x.value; o.box = `${x.tagName.toLowerCase()}${x.rows ? ` rows=${x.rows}` : ''} ${Math.round(x.getBoundingClientRect().width)}px`; }
        o.canChange = [...sec.querySelectorAll('input:not([type=hidden]),select,textarea')].some((i) => !i.disabled && !i.readOnly); if (!box.length && !s && !x) o.nothingToPick = true; out[q] = o;
    };
    for (const c of el.querySelectorAll('[name^="reviewFormResponses"], fieldset[id^="reviewFormResponses"]')) { let sec = c.closest('fieldset[id^="reviewFormResponses"]') || c; sec = sec.parentElement.closest('div.section') || sec.parentElement; add(sec, c); }
    return out;
});
/** Shortened: question → what it reads. */
const reads = (qs) => Object.fromEntries(Object.entries(qs).map(([q, o]) => [q, o.marked ? o.marked.join(' + ') || '(none marked)' : o.shows !== undefined ? o.shows || '(blank)' : o.text !== undefined ? o.text : '(nothing)']));

// ---------------------------------------------------------------------------------------------------
// The editor's window and its downloads.
const ENTRY = {fullPdf: 'Editor Form Shows All Review Sections (PDF)', fullXml: 'Editor Form Shows All Review Sections (XML)', authorPdf: 'Author-Only Sections Displayed (PDF)', authorXml: 'Author-Only Sections Displayed (XML)'};
/** The app's own pdf.js in a browser of its own: a PDF's words, and every page as a picture (a mark is drawn, not text). */
function pdfReader(app) {
    let b = null; const base = '/plugins/generic/pdfJsViewer/pdf.js';
    return {
        read: async (file, name) => {
            if (!b) { b = await launch(app, {record: false}); await b.page.goto(app.url(`${base}/LICENSE`)); }
            const r = await b.page.evaluate(async ([data, dir]) => {
                const lib = await import(`${dir}/build/pdf.mjs`); lib.GlobalWorkerOptions.workerSrc = `${dir}/build/pdf.worker.mjs`;
                const doc = await lib.getDocument({data: Uint8Array.from(atob(data), (c) => c.charCodeAt(0))}).promise; const text = []; const png = [];
                for (let i = 1; i <= doc.numPages; i++) {
                    const p = await doc.getPage(i); text.push((await p.getTextContent()).items.map((x) => x.str).join(' ')); const v = p.getViewport({scale: 1.4}); const c = document.createElement('canvas'); c.width = v.width; c.height = v.height;
                    await p.render({canvasContext: c.getContext('2d'), viewport: v}).promise; png.push(c.toDataURL('image/png'));
                }
                return {text: text.join(' / ').replace(/\s+/g, ' '), png};
            }, [fs.readFileSync(file).toString('base64'), base]);
            const pictures = r.png.map((x, i) => { const f = outFile(`${name}-p${i + 1}.png`); fs.writeFileSync(f, Buffer.from(x.split(',')[1], 'base64')); return path.basename(f); });
            return {text: r.text, pictures};
        },
        close: async () => { if (b) await b.close().catch(() => {}); },
    };
}
/** One entry of "Download Review Form" in the open window. */
async function download(a, w, entry, label, reader) {
    const o = {}; await w.getByRole('button', {name: 'Download Review Form', exact: true}).click(); const item = a.page.getByRole('menuitem', {name: ENTRY[entry], exact: true}); await item.waitFor({timeout: 15000});
    const answer = a.page.waitForResponse((r) => /\/export-(pdf|xml)/.test(r.url()), {timeout: 60000}); const file = a.page.waitForEvent('download', {timeout: 60000}).catch(() => null);
    await item.click(); o.status = (await answer).status();
    if (o.status !== 200) { await sleep(1500); await snap(a.page, `${label}-refused`); const e = a.page.getByRole('dialog', {name: 'Error', exact: true}); if (await e.count()) { o.window = flat(await e.last().innerText(), 300); await e.last().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(600); } return o; }
    const d = await file; if (!d) { o.file = null; return o; }
    o.file = d.suggestedFilename(); const keep = outFile(`${state.part}-${label}${path.extname(o.file)}`); fs.copyFileSync(await d.path(), keep); o.kept = path.basename(keep);
    if (/xml$/.test(o.file)) o.answers = Object.fromEntries([...fs.readFileSync(keep, 'utf8').matchAll(/<custom-meta>\s*<meta-name>([\s\S]*?)<\/meta-name>\s*<meta-value\s*(?:\/>|>([\s\S]*?)<\/meta-value>)/g)].map((m) => [m[1], m[2] || '']).filter(([k]) => !/^peer-review/.test(k)));
    else { const r = await reader.read(keep, `${state.part}-${label}`); o.text = flat(r.text, 1600); o.pictures = r.pictures; }
    await idle(a.page); return o;
}
/** The author's "Read Review" window. The list under "Reviewer Files" is left out of the record (U26, register A3), so no picture is taken. */
async function authorWindow(a, s, name, label) {
    await a.page.goto(a.app.url(`/index.php/${a.ctx}/dashboard/mySubmissions?workflowSubmissionId=${s.id}`)); await a.page.getByRole('heading', {name: /^Workflow:/}).first().waitFor({timeout: 45000}); await idle(a.page);
    const link = a.page.getByRole('link', {name: 'Review Round 1', exact: true}).filter({visible: true}); if (await link.count()) { await link.first().click(); await idle(a.page); }
    const row = a.page.getByRole('row').filter({hasText: name}).first(); await row.waitFor({timeout: 30000}); await row.getByRole('button', {name: 'Read Review', exact: true}).click();
    const f = a.page.locator('form#readReviewForm'); await f.waitFor({timeout: 45000}); await idle(a.page); await sleep(500);
    const o = {questions: await questions(f), words: flat(await f.innerText(), 6000).replace(/Reviewer Files[\s\S]*$/, '')}; record(`${state.part}-${label}`, o);
    await a.page.getByRole('dialog').filter({has: f}).getByRole('button', {name: 'Close', exact: true}).first().click(); await f.waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); await sleep(500);
    return o;
}
/** The letter a decision's first email step proposes; nothing is recorded (the page is left). */
async function letter(a, s, button, label, {radio} = {}) {
    await L.openRound(a, s); await a.page.getByRole('button', {name: button, exact: true}).first().click();
    if (radio) { const d = a.page.getByRole('dialog').filter({hasText: radio}).last(); await d.waitFor({timeout: 20000}); await d.getByRole('radio', {name: radio}).check(); await d.getByRole('button', {name: 'Next', exact: true}).click(); }
    await a.page.waitForURL(/\/decision\/record\//, {timeout: 45000}); await idle(a.page); await until(async () => (await a.page.locator('.composer__loadingTemplateMask').count()) === 0, 'the letter in', 30000);
    const read = () => a.page.evaluate(() => { const e = ((window.tinymce && window.tinymce.get()) || []).find((x) => x.initialized && x.getContainer() && x.getContainer().getClientRects().length); return e ? e.getBody().innerText : ''; });
    await until(async () => (await read()).length > 60, 'the letter\'s text', 30000); await sleep(800); const t = await read(); await snap(a.page, label);
    await a.page.goto(a.app.url(`/index.php/${a.ctx}/user/profile`)).catch(() => {}); await idle(a.page);
    return flat(t, 4000);
}
const askSubmit = require('../../U28-stable-3_5_0/K3/lib').ask;
module.exports = {...L, askSubmit, TYPE, LB, journal, openItems, itemReady, newItem, editItem, options, itemWindow, choose, typeOf, openBox, addOption, retypeOption, removeOption, typeIn, saveItem, leaveItem, reread, build, stored,
    questions, reads, ENTRY, pdfReader, download, authorWindow, letter, sql, screen, shot, record, waitForLegacyFormSettled};
