// Helpers of k1.js here (U59 on stable-3_5_0, claim check, chunk K1). Requiring this file runs nothing.
// The journal form's and the list's readers are main's (shared/playwright/checks/U59/K1/k1.js), fitted.
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {launch, signIn, screen, shot, record, idle, sql} = kit;

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const strip = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const NOUN = {ojs: 'Journal', omp: 'Press', ops: 'Server'};
const PLURAL = {ojs: 'Journals', omp: 'Presses', ops: 'Servers'};

// ---- the app's shared lock, held by the script itself: given up after a snapshot once held 150 s, and asked again
const HOLD = 150_000;
const ROOT = path.resolve(__dirname, '../../../../../../..');
function locker(app) {
    let holder = null, since = 0;
    const take = () => new Promise((resolve, reject) => {
        if (holder) return resolve();
        const h = spawn('bin/app-lock.sh', ['shared', app.name, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
        h.on('error', reject);
        h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; since = Date.now(); resolve(); } });
    });
    const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
    const turn = async () => { if (holder && Date.now() - since > HOLD) { await give(); await take(); } };
    return {take, give, turn};
}

// ---- what a stretch of the walk saw: requests, refusals, script errors, browser dialogs
function watch(page) {
    const ev = {dialogs: [], errs: [], bad: [], posts: []};
    page.on('dialog', (d) => { ev.dialogs.push({at: Date.now(), t: `${d.type()}: ${d.message().slice(0, 300)}`}); d.accept().catch(() => {}); });
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) ev.errs.push({at: Date.now(), t: m.text().slice(0, 200)}); });
    page.on('pageerror', (e) => ev.errs.push({at: Date.now(), t: `pageerror: ${String(e.message).slice(0, 200)}`}));
    page.on('response', (r) => { if (r.status() >= 400 && !/plugin-gallery-grid/.test(r.url())) ev.bad.push({at: Date.now(), t: `${r.status()} ${r.request().method()} ${strip(r.url()).replace(/csrfToken=[^&]+/, '').slice(0, 180)}`}); });
    page.on('request', (r) => { if (r.method() !== 'GET') ev.posts.push({at: Date.now(), body: r.postData(), t: `${r.method()}${r.headers()['x-http-method-override'] ? `(${r.headers()['x-http-method-override']})` : ''} ${strip(r.url()).slice(0, 160)}`}); });
    ev.since = (t0) => Object.fromEntries(['dialogs', 'errs', 'bad', 'posts'].map((k) => [k, ev[k].filter((x) => x.at >= t0).map((x) => x.t)]));
    return ev;
}

// ---- the list
const LIST = (loc = 'en') => `/index.php/index/${loc}/admin/contexts`;
async function settleList(page) {
    await page.locator('#contextGridContainer tr.gridRow').first().waitFor({timeout: T}).catch(() => {});
    await idle(page).catch(() => {}); await sleep(300);
}
async function landList(page, app, loc = 'en') { await page.goto(app.url(LIST(loc))); await idle(page).catch(() => {}); await settleList(page); }
async function readList(page) {
    return page.evaluate(() => {
        const txt = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        const c = document.querySelector('#contextGridContainer'); if (!c) return null;
        const crumbs = document.querySelector('nav.app__breadcrumbs');
        return {
            crumbs: crumbs ? [...crumbs.querySelectorAll('li')].map((li) => `${txt(li)}${li.querySelector('a') ? ' [link]' : ''}`) : null,
            tables: document.querySelectorAll('main table').length,
            heading: txt(c.querySelector('h4')),
            columns: [...c.querySelectorAll('thead th')].map(txt),
            actions: [...c.querySelectorAll('.header .actions a')].map((a) => `${a.textContent.trim()}${a.getClientRects().length ? '' : ' (hidden)'}`),
            rows: [...c.querySelectorAll('tbody tr.gridRow')].map((r) => ({id: r.id.replace(/^.*-row-/, ''), cells: [...r.querySelectorAll('td')].map(txt), cls: r.className})),
            paging: [...c.querySelectorAll('.gridPaging, [class*="paging"], .pagination')].map(txt),
            mainText: txt(document.querySelector('main')).slice(0, 300),
        };
    });
}
const gridRow = (page, id) => page.locator(`#contextGridContainer tr.gridRow[id$="-row-${id}"]`).first();
async function openRow(page, id) {
    const row = gridRow(page, id);
    const ctl = page.locator(`[id="${await row.getAttribute('id')}-control-row"]`);
    for (let i = 0; i < 3; i++) {
        const a = row.locator('a.show_extras').first(); if (await a.count()) await a.click();
        if (await ctl.getByRole('link', {name: /^(Edit|Modifier)$/}).waitFor({timeout: 6000}).then(() => true).catch(() => false)) break;
    }
    return {ctl, links: await ctl.locator('a').evaluateAll((as) => as.filter((x) => x.getClientRects().length).map((x) => x.innerText.trim()))};
}

// ---- the journal form ("Create Journal", "Edit", the wizard's "Journal" tab)
const formOf = (page) => page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).last();
async function formReady(page) {
    await page.locator('[id^="context-urlPath-control"]').last().waitFor({state: 'visible', timeout: T});
    await idle(page).catch(() => {}); await sleep(800);
    return formOf(page);
}
async function pressCreate(page) { await page.locator('#contextGridContainer .header a[id*="createContext"]').first().click(); return formReady(page); }
async function openCreate(page, app, loc = 'en') { await landList(page, app, loc); return pressCreate(page); }
async function openEdit(page, app, id) {
    await landList(page, app);
    const {ctl} = await openRow(page, id);
    await ctl.getByRole('link', {name: 'Edit', exact: true}).click();
    return formReady(page);
}
async function openWizard(page, app, id) { await page.goto(app.url(`/index.php/index/en/admin/wizard/${id}`)); await idle(page).catch(() => {}); return formReady(page); }
async function readForm(cf) {
    return cf.evaluate((f) => {
        const txt = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        const seen = (e) => !!e.getClientRects().length;
        return {
            fields: [...f.querySelectorAll('.pkpFormField')].filter((g) => !g.parentElement.closest('.pkpFormField')).map((g) => ({
                label: txt(g.querySelector('.pkpFormFieldLabel, legend')),
                shown: seen(g),
                desc: txt(g.querySelector('.pkpFormField__description')) || undefined,
                prefix: txt(g.querySelector('.pkpFormField__inputPrefix')) || undefined,
                options: [...g.querySelectorAll('input[type=checkbox], input[type=radio]')].map((i) => `${txt(i.closest('label'))}=${i.checked ? 'X' : '-'}`),
                value: (() => { const i = g.querySelector('input:not([type=checkbox]):not([type=radio]):not([type=submit]), select'); return i ? i.value : undefined; })(),
                errors: [...g.querySelectorAll('.pkpFormField__error, .pkpFieldError')].filter(seen).map(txt).filter(Boolean),
            })),
            localeButtons: [...f.querySelectorAll('.pkpFormLocales button')].map(txt),
            foot: txt(f.querySelector('.pkpFormPage__footer')),
            save: [...f.querySelectorAll('button')].filter((b) => /^(Save|Enregistrer)$/.test(b.innerText.trim())).map((b) => (b.disabled ? 'disabled' : 'enabled')).join(','),
        };
    });
}
/** The form's refusals alone: {errors, foot, save}. */
async function readErrors(cf) { await sleep(350); const f = await readForm(cf); return {errors: f.fields.filter((x) => x.errors.length).map((x) => `${x.label} > ${x.errors.join(' / ')}`), foot: f.foot, save: f.save}; }
async function setText(cf, id, v) { const i = cf.locator(`[id="context-${id}"]`).first(); await i.fill(v); await i.blur().catch(() => {}); }
async function showLanguage(cf, label, code) {
    if (await cf.locator(`[id="context-name-control-${code}"]`).first().isVisible().catch(() => false)) return;
    await cf.locator('.pkpFormLocales').getByRole('button', {name: label, exact: true}).first().click(); await sleep(500);
}
async function typeRich(page, cf, id, text) {
    await page.waitForFunction((x) => { const e = window.tinymce && window.tinymce.get(x); return !!(e && e.initialized); }, id, {timeout: T});
    await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click();
    await page.keyboard.type(text);
    await cf.locator('[id="context-urlPath-control"]').focus();
}
const box = (cf, name, value) => cf.locator(`input[name="${name}"][value="${value}"]`).first();
const pickCountry = (cf, label = 'Iceland') => cf.locator('select[name="country"]').first().selectOption({label});
async function fill(page, cf, v) {
    if (v.nameFr != null || v.acronymFr != null) await showLanguage(cf, 'French', 'fr_CA');
    for (const [k, id] of Object.entries({name: 'name-control-en', nameFr: 'name-control-fr_CA', acronym: 'acronym-control-en', acronymFr: 'acronym-control-fr_CA', contactName: 'contactName-control', contactEmail: 'contactEmail-control', path: 'urlPath-control'})) if (v[k] != null) await setText(cf, id, v[k]);
    if (v.country) await pickCountry(cf, v.country);
    if (v.description) await typeRich(page, cf, 'context-description-control-en', v.description);
    for (const l of v.langs || []) await box(cf, 'supportedLocales', l).check();
    if (v.primary) await box(cf, 'primaryLocale', v.primary).check();
    if (v.enabled != null) await box(cf, 'enabled', 'true').setChecked(v.enabled);
}
const saveBtn = (cf) => cf.getByRole('button', {name: /^(Save|Enregistrer)$/});

const SAVE = (r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() !== 'GET';
/** Press "Save" alone; what was sent and answered, the form's messages, where the browser went. */
async function pressSave(page, cf, ev, snap, name) {
    if (await saveBtn(cf).isDisabled()) { const out = {pressed: false, ...(await readErrors(cf))}; await snap(page, name, out); return out; }
    const t0 = Date.now(), before = page.url();
    const answered = page.waitForResponse(SAVE, {timeout: 60_000}).catch(() => null);
    await saveBtn(cf).click(); await sleep(700);
    const resp = ev.posts.some((p) => p.at >= t0 && /\/api\/v1\/contexts/.test(p.t)) ? await answered : null;
    const body = resp ? await resp.text().catch(() => null) : null;
    if (resp && resp.status() < 400 && !/\/contexts\/\d+/.test(resp.url()) && !/wizard/.test(before)) await page.waitForURL((u) => String(u) !== before, {timeout: 40_000}).catch(() => {});
    await idle(page).catch(() => {}); await sleep(500);
    const left = page.url() !== before;
    const s = await snap(page, name);
    const sent = ev.posts.filter((p) => p.at >= t0 && /\/api\/v1\/contexts/.test(p.t)).map((p) => p.body).pop();
    return {pressed: true, sent: !!resp, status: resp && resp.status(), answer: resp && resp.status() >= 400 ? (resp.status() >= 500 ? 'a server error (its text is not kept)' : flat(body, 400)) : undefined,
        sentKeys: sent ? [...new Set([...new URLSearchParams(sent).keys()].map((k) => k.replace(/\[.*/, '')))] : undefined,
        url: strip(page.url()), left, notices: s.notices, ...(await cf.count() && !left ? await readErrors(cf) : {}), ...ev.since(t0)};
}
const closeX = (page) => page.getByRole('dialog').last().getByRole('button', {name: 'Close', exact: true}).last();

module.exports = {kit, T, sleep, flat, strip, NOUN, PLURAL, ROOT, locker, watch, LIST, landList, settleList, readList, gridRow, openRow, formOf, formReady, pressCreate, openCreate, openEdit, openWizard,
    readForm, readErrors, setText, showLanguage, typeRich, box, pickCountry, fill, saveBtn, pressSave, closeX, launch, signIn, screen, shot, record, idle, sql};
