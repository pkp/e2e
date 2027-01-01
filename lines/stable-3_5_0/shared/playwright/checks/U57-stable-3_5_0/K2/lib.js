// Helpers of k2.js (U57 on stable-3_5_0, chunk K2): the journal's two language lists, a Settings form's boxes as shown,
// the older windows' per-language boxes, and the lock. Requiring this file runs nothing.
const path = require('path');
const {spawn} = require('child_process');
const {screen, shot, record, idle, waitForSave, sql} = require('../../../probe');

const ROOT = path.resolve(process.cwd());
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

// ---------------------------------------------------------------- the app's shared lock, held for one part and given up between parts: a site
// language disabled or removed under the exclusive lock unticks boxes in every journal already there, a part's own included
const lock = {h: null, since: 0, off: false, app: null};
const take = () => new Promise((resolve, reject) => {
    if (lock.off || lock.h) return resolve();
    const h = spawn('bin/app-lock.sh', ['shared', lock.app, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { lock.h = h; lock.since = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!lock.h) return resolve(); const h = lock.h; lock.h = null; h.on('exit', () => resolve()); h.stdin.end(); });

// ---------------------------------------------------------------- one page, its dialogs, script errors and saves
function watch(page) {
    const ev = {dialogs: [], errs: [], bad: [], answer: 'accept'};
    page.on('dialog', (d) => {
        ev.dialogs.push(`${d.type()}: ${d.message()}`);
        (d.type() === 'confirm' && ev.answer === 'dismiss' ? d.dismiss() : d.accept()).catch(() => {});
    });
    page.on('console', (m) => { if (m.type() === 'error') ev.errs.push(flat(m.text(), 140)); });
    page.on('pageerror', (e) => ev.errs.push(`pageerror: ${flat(e.message, 140)}`));
    page.on('response', (r) => { if (r.status() >= 400) ev.bad.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^.*\/index\.php/, '').slice(0, 160)}`); });
    // what happened since the last cut: script errors counted by their text
    ev.cut = () => {
        const count = {}; ev.errs.forEach((e) => { count[e] = (count[e] || 0) + 1; });
        const o = {errs: count, dialogs: ev.dialogs, bad: ev.bad};
        ev.errs = []; ev.dialogs = []; ev.bad = [];
        return o;
    };
    return ev;
}
async function snap(page, name, extra = {}) {
    let s; try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message)}; }
    Object.assign(s, extra); record(name, s); await shot(page, name).catch(() => {});
    return s;
}
const settle = async (page, ms = 500) => { await Promise.race([idle(page).catch(() => {}), sleep(20000)]); await sleep(ms); };

// ---------------------------------------------------------------- the two lists
const cell = (grid, code, col) => `#${grid === 'sub' ? 'submissionLanguageGridContainer' : 'languageGridContainer'} input[id^="select-cell-${code}-${col}"]`;
async function topTab(page, id) { const b = page.locator(`#${id}-button`).first(); await b.waitFor({timeout: T}); if ((await b.getAttribute('aria-selected')) !== 'true') await b.click(); await sleep(200); }
async function sideTab(page, id) { const b = page.locator(`#${id}-button`).filter({visible: true}).first(); await b.waitFor({timeout: T}); await b.click(); await settle(page, 300); }
async function listsReady(page) {
    for (const c of ['languageGridContainer', 'submissionLanguageGridContainer']) await page.locator(`#${c} tr.gridRow`).first().waitFor({timeout: T});
    await settle(page, 400);
}
async function openLists(page, url) { await page.goto('about:blank'); await page.goto(url); await settle(page); await topTab(page, 'setup'); await sideTab(page, 'languages'); await listsReady(page); }
const grids = (page) => page.evaluate(() => ['languageGridContainer', 'submissionLanguageGridContainer'].map((id) => {
    const c = document.getElementById(id); if (!c) return 'none';
    return [...c.querySelectorAll('tbody tr.gridRow')].map((r) => {
        const ctl = document.getElementById(`${r.id}-control-row`);
        return `${r.id.replace(/^.*-row-/, '')}:${[...r.querySelectorAll('input[type=checkbox],input[type=radio]')].map((b) => (b.checked ? 'X' : '-')).join('')}${r.querySelector('a.show_extras,a.hide_extras') ? `>${ctl ? [...ctl.querySelectorAll('a')].map((a) => a.innerText.trim()).filter(Boolean).join('/') : ''}` : ''}`;
    }).join(' ');
}).join(' | '));
/** Press one box of a list; what the page shows right after, the list's own answer, the notices, alerts and script errors. */
async function press(page, ev, name, grid, code, col) {
    await screen(page).catch(() => {}); ev.cut();
    const w = page.waitForResponse((r) => r.request().method() === 'POST' && /languages/.test(r.url()), {timeout: T}).catch(() => null);
    const t0 = Date.now(); await page.locator(cell(grid, code, col)).first().click();
    const r = await w; const ms = Date.now() - t0; const j = r ? await r.json().catch(() => null) : null;
    await settle(page, 1000);
    const o = {status: r && r.status(), ok: j && j.status, content: j && j.status === false ? j.content : undefined, ms, grids: await grids(page), ...ev.cut()};
    const s = await snap(page, name, {press: o});
    o.notices = (s.notices || []).map((n) => flat(typeof n === 'string' ? n : n.text || JSON.stringify(n), 200));
    return o;
}
/** "Add/Remove Languages": tick or untick a language, "Save". */
async function addRemove(page, code, want) {
    await page.locator('#submissionLanguageGridContainer .header a').filter({hasText: 'Add/Remove Languages'}).first().click();
    const f = page.locator('form#addLanguageForm').first(); await f.waitFor({timeout: T}); await settle(page);
    const b = f.locator(`input[type=checkbox][value="${code}"]`).first(); if ((await b.isChecked()) !== want) await b.click();
    const w = page.waitForResponse((r) => r.request().method() === 'POST' && /add-languages/.test(r.url()), {timeout: T}).catch(() => null);
    await f.getByRole('button', {name: 'Save', exact: true}).first().click(); const r = await w; await settle(page, 900);
    return {status: r && r.status(), grids: await grids(page)};
}
/** A row's arrow › "Reload defaults": the window; answer 'OK', 'Cancel' or 'Close' (the window's own way out). */
async function reloadDefaults(page, ev, name, code, answer) {
    const row = page.locator(`#languageGridContainer tr.gridRow[id$="-row-${code}"]`).first();
    const a = row.locator('a.show_extras').first(); if (await a.count()) { await a.click(); await sleep(500); }
    await page.locator(`#languageGridContainer tr[id$="-row-${code}-control-row"] a`).filter({hasText: 'Reload defaults'}).first().click(); await sleep(900);
    const d = page.locator('[role=dialog]:visible').last();
    const o = {window: flat(await d.innerText().catch(() => null)), heading: flat(await d.getByRole('heading').first().innerText().catch(() => null)), buttons: (await d.getByRole('button').evaluateAll((b) => b.map((x) => x.innerText.trim() || x.getAttribute('aria-label')))).filter(Boolean)};
    await snap(page, `${name}-question`, o); ev.cut();
    const posts = []; const on = (r) => { if (r.method() === 'POST') posts.push(r.url().replace(/^.*\/index\.php/, '').replace(/csrfToken=[^&]+/, '').slice(0, 160)); }; page.on('request', on);
    const b = d.getByRole('button', {name: answer, exact: true}).first();
    if (!(await b.count())) o.noSuchButton = answer; else await b.click();
    await settle(page, 1200); page.off('request', on);
    Object.assign(o, {posts, windowGone: !(await page.locator('[role=dialog]:visible').count()), ...ev.cut()});
    const s = await snap(page, `${name}-after`, {reload: o}); o.notices = (s.notices || []).map((n) => flat(typeof n === 'string' ? n : n.text || JSON.stringify(n), 200));
    return o;
}

// ---------------------------------------------------------------- a Vue settings form
const editorsReady = (page) => page.waitForFunction(() => window.tinymce && window.tinymce.get().length && window.tinymce.get().every((e) => e.initialized), undefined, {timeout: 20000}).catch(() => {});
/** Press a form's language button unless that language's boxes already show (the button hides them again); false without one. */
async function showLanguage(p, label, code) {
    const shown = () => p.locator(`[id$="-control-${code}"]:visible, [id$="-control-${code}_ifr"]:visible`).count();
    const b = p.locator('.pkpFormLocales button').filter({hasText: label}).first();
    if (!(await b.count())) return false;
    if (!(await shown())) { await b.click(); await sleep(900); }
    return true;
}
/** A side tab's form: its language buttons, each shown box (formatted or plain) with its words, the globes and their hints. */
async function formRead(page, id, {french = false, hover = false} = {}) {
    const p = page.locator(`[id="${id}"]`).first();
    const o = {languageButtons: (await p.locator('.pkpFormLocales button').allInnerTexts()).map((x) => flat(x))};
    if (french) {
        if (!(await showLanguage(p, /French|fran/i, 'fr_CA'))) o.noFrenchButton = true;
    }
    await editorsReady(page); await sleep(300);
    o.boxes = await p.evaluate((el) => {
        const out = {};
        el.querySelectorAll('iframe[id$="_ifr"]').forEach((f) => { const i = f.id.replace(/_ifr$/, ''); const e = window.tinymce.get(i); out[i.replace(/^[^-]+-/, '').replace('-control', '')] = `${f.getClientRects().length ? '' : '(hidden) '}${e ? e.getContent().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 70) : '?'}`; });
        el.querySelectorAll('input[type=text],textarea:not([aria-hidden=true])').forEach((i) => { if (/-control/.test(i.id) && !document.getElementById(`${i.id}_ifr`)) out[i.id.replace(/^[^-]+-/, '').replace('-control', '')] = `${i.getClientRects().length ? '' : '(hidden) '}${i.value.slice(0, 70)}`; });
        return out;
    });
    o.globes = (await p.locator('.multilingualProgress .-screenReader').allInnerTexts()).map((x) => flat(x));
    if (hover && o.globes.length) {
        o.hints = [];
        for (let i = 0; i < Math.min(o.globes.length, 3); i++) {
            const g = p.locator('.multilingualProgress').nth(i); if (!(await g.isVisible())) continue;
            await g.locator('button').hover(); await sleep(700);
            o.hints.push(flat((await page.locator('.v-popper__popper--shown').allInnerTexts()).join(' / ')));
            o.globeAt = await g.evaluate((n) => { const a = n.getBoundingClientRect(); const c = n.closest('.pkpFormField'); const b = (c.querySelector('iframe') || c).getBoundingClientRect(); return {globe: [a.x, a.y].map(Math.round), box: [b.x, b.y, b.right, b.bottom].map(Math.round)}; }).catch(() => null);
            await page.mouse.move(5, 5); await sleep(400);
        }
    }
    return o;
}
/** Type into a formatted box ('' empties it). `field` as privacyStatement-control-fr_CA. */
async function typeRich(page, field, text) {
    const id = await page.locator(`iframe[id$="${field}_ifr"]`).first().getAttribute('id'); await editorsReady(page);
    await page.frameLocator(`[id="${id}"]`).locator('body').click(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.press('Delete'); if (text) await page.keyboard.type(text); await sleep(300);
}
async function saveForm(page, id) {
    const p = page.locator(`[id="${id}"]`).first(); const w = waitForSave(page, '/api/v1/contexts/').catch(() => null);
    await p.getByRole('button', {name: 'Save', exact: true}).first().click(); const r = await w; await settle(page, 900);
    return {status: r && r.status(), foot: flat(await p.locator('.pkpFormPage__footer').first().innerText().catch(() => null), 200)};
}
/** "Date & Time" with "French" pressed: each group's choices. */
async function dateTime(page) {
    const p = page.locator('#dateTime').first(); const b = p.locator('.pkpFormLocales button').filter({hasText: 'French'}).first(); const had = await b.count();
    if (had && (await b.getAttribute('aria-pressed')) !== 'true') { await b.click(); await sleep(800); }
    return {frenchButton: had, groups: await p.locator('fieldset.pkpFormField--options').evaluateAll((fs) => fs.filter((f) => f.offsetParent).map((f) => `${f.querySelector('legend').innerText.replace(/\s+/g, ' ').trim().slice(0, 60)}: ${f.querySelectorAll('input[type=radio]').length} [${[...f.querySelectorAll('label')].map((l) => l.innerText.trim()).join(' ; ').slice(0, 90)}]`))};
}

// ---------------------------------------------------------------- an older window's "Title" boxes
/** Which per-language boxes of a field show: on opening, with the caret in the primary box, in the other, and out again. */
async function titleBoxes(page, name, form, field, primary, other, out) {
    const read = () => form.locator(`input[name^="${field}["]`).evaluateAll((is) => is.map((i) => { const b = i.getBoundingClientRect(); const s = getComputedStyle(i); let n = i; let hid = false; while (n && n.nodeType === 1) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden' || c.opacity === '0') hid = true; n = n.parentElement; } return `${i.name} ${!hid && b.width > 2 && b.height > 2 ? 'shown' : 'hidden'} at ${Math.round(b.x)},${Math.round(b.y)}${document.activeElement === i ? ' CARET' : ''}${s.display === 'none' ? ' none' : ''} value="${i.value}"`; }));
    const o = {opening: await read(), caret: flat(await page.evaluate(() => `${document.activeElement.tagName} ${document.activeElement.name || ''}`))};
    const A = form.locator(`input[name="${field}[${primary}]"]`).first(); const B = form.locator(`input[name="${field}[${other}]"]`).first();
    await out(); await sleep(700); o.caretOutFirst = await read();
    await A.click(); await sleep(700); o.caretInPrimary = await read();
    o.hint = flat(await form.locator('.localization_popover, .localization_popover_container').first().innerText().catch(() => null), 200);
    await snap(page, `${name}-caret-in`, {boxes: o});
    if (await B.isVisible().catch(() => false)) { await B.click({timeout: 5000}).catch((e) => { o.otherClick = flat(e.message, 120); }); await sleep(600); o.caretInOther = await read(); }
    await out(); await sleep(900); o.caretOut = await read();
    return o;
}

// ---------------------------------------------------------------- what is stored
const stored = (app, id, locale = 'fr_CA') => Object.fromEntries(sql(app, `select setting_name||'='||left(regexp_replace(coalesce(setting_value,''),'<[^>]+>|\\s+',' ','g'),60) from ${app.contextTables.settings} where ${app.contextTables.id}=${id} and locale='${locale}' order by 1`).split('\n').filter(Boolean).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).trim()]; }));
const lists = (app, id) => sql(app, `select setting_name||'='||setting_value from ${app.contextTables.settings} where ${app.contextTables.id}=${id} and setting_name like 'supported%' order by 1`).split('\n').join(' ');

module.exports = {ROOT, T, sleep, flat, lock, take, give, watch, snap, settle, cell, topTab, sideTab, listsReady, openLists, grids, press, addRemove, reloadDefaults, editorsReady, showLanguage, formRead, typeRich, saveForm, dateTime, titleBoxes, stored, lists};
