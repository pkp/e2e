// Helpers of k3.js beside this file (U40 on stable-3_5_0, chunk K3). Requiring it runs nothing.
const fs = require('fs');
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
const {termSuggestionsApplied} = require('../../../support/term-suggestions.js');
const {screen, shot, record, idle, outFile, signIn, launch, sql} = kit;

const T = 30_000;
const ROOT = path.join(__dirname, '../../../../../../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

// ---- the app lock: taken here, given up between screens once held for HOLD seconds
const HOLD = 150;
let holder = null, since = 0, lockApp = null;
const take = () => new Promise((resolve, reject) => {
    if (holder) return resolve();
    const h = spawn('bin/app-lock.sh', ['shared', lockApp, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; since = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
const locked = (fn) => kit.forEachApp(async (app) => { lockApp = app.name; await take(); try { await fn(app); } finally { await give(); } });
const yieldLock = async () => { if (holder && Date.now() - since > HOLD * 1000) { await give(); await take(); } };

/** The part's facts file; `step()` records a failure and goes on; `snap()` saves the screen. */
function book(app, part) {
    const facts = {app: app.name, line: app.line || 'main', part, startedAt: new Date().toISOString()};
    const file = outFile(`facts-${part}.json`);
    const fact = (k, v) => { facts[k] = v; fs.writeFileSync(file, JSON.stringify(facts, null, 1)); console.log(`[${app.name} ${part}] ${k}`, JSON.stringify(v).slice(0, 900)); };
    async function snap(page, name) {
        let s;
        try { s = await screen(page); } catch (e) { s = {url: page.url(), screenError: flat(e.message, 300)}; }
        record(`${part}-${name}`, s);
        await shot(page, `${part}-${name}`, {viewport: true}).catch(() => {});
        await yieldLock();
        return s;
    }
    async function step(page, name, fn) {
        try { const v = await fn(); if (v !== undefined) fact(name, v); return v; } catch (e) {
            fact(`${name}.FAILED`, flat(e.stack || e.message, 700));
            await snap(page, `${name.replace(/[^a-z0-9]+/gi, '-')}-FAILED`).catch(() => {});
            return null;
        }
    }
    return {part, facts, fact, snap, step};
}

/** A signed-in browser of its own for one account. `calls` holds every term lookup with its answer. */
async function as(app, ctx, username) {
    const {page, close} = await launch(app);
    const dialogs = [], calls = [];
    page.on('dialog', async (d) => { dialogs.push({type: d.type(), message: flat(d.message(), 200)}); if (d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {}); });
    page.on('response', async (r) => {
        if (!/\/vocabs(\?|$)/.test(r.url())) return;
        const q = new URL(r.url()).searchParams; const c = {vocab: q.get('vocab'), term: q.get('term'), locale: q.get('locale'), status: r.status(), at: Date.now()};
        calls.push(c);
        try { const j = await r.json(); c.count = j.length; c.first = j.slice(0, 40).map((e) => [e.name, e.identifier, e.source].filter(Boolean).join(' | ')); } catch (e) { c.count = null; }
    });
    await signIn(page, username, {contextPath: ctx});
    const wf = new WorkflowPage(page, `${ctx}/en`, {labels: app.name === 'ops' ? {publicationGroup: 'Preprint'} : {}, appContext: {capabilities: {hasInternalReview: app.name === 'omp'}}});
    return {app, ctx, page, wf, dialogs, calls, close, username};
}

const addr = (u, p) => u.app.url(`/index.php/${u.ctx}/en/${p}`);
async function go(u, p) { const r = await u.page.goto(addr(u, p)); await idle(u.page); await sleep(500); return r ? r.status() : null; }

/** Open a publication page of a submission by address and menu entry; `form: false` when it may have none. */
async function openPage(u, id, label = 'Metadata', {author = false, form = true} = {}) {
    await u.page.goto('about:blank');
    if (author) await u.wf.gotoAuthor(id); else await u.wf.gotoEditorial(id);
    await u.wf.selectPage(label);
    if (form) await u.wf.primaryColumn().locator('.pkpForm').first().waitFor({timeout: T});
    await idle(u.page);
    await sleep(700);
    await editorsReady(u.page);
}
const editorsReady = (page) => page.waitForFunction(() => !window.tinymce || window.tinymce.get().every((e) => e.initialized), null, {timeout: T}).catch(() => {});

/** What a form in the workflow or the wizard shows, field by field, in the order of the page. */
const readForm = (page, scope = null) => page.evaluate((sel) => {
    const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
    const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const col = (sel && [...document.querySelectorAll(sel)].filter(vis)[0]) || document.querySelector('[data-cy="workflow-primary-items"]') || document.body;
    return {
        heading: t([...document.querySelectorAll('[role="dialog"] h2')].filter(vis)[0]),
        text: t(col).slice(0, 200),
        bar: [...col.querySelectorAll('.pkpFormLocales')].filter(vis).map((b) => [...b.children].map((c) => t(c))),
        fields: [...col.querySelectorAll('.pkpFormField')].filter(vis).map((x) => { const l = x.querySelector('.pkpFormFieldLabel, legend'); const c = x.querySelector('[id*="-control"]'); return {
            label: l ? l.textContent.replace(/\s+/g, ' ').trim() : null,
            required: !!x.querySelector('.pkpFormFieldLabel__required'),
            icon: !!x.querySelector('.tooltipButton'),
            help: ((x.querySelector('[id$="-tooltip"], [id*="tooltip"]') || {}).textContent || '').replace(/\s+/g, ' ').trim() || null,
            description: t(x.querySelector('.pkpFormField__description')),
            id: c ? c.id : null, kind: x.querySelector('.tox-tinymce') ? 'rich text' : /pkpAutosuggest/.test(x.className) ? 'terms' : (x.querySelector('input,select,textarea') || {}).tagName,
            value: c && 'value' in c ? c.value : null,
            chips: [...x.querySelectorAll('.pkpAutosuggest__selection')].map((e) => { const k = e.cloneNode(true); k.querySelectorAll('button').forEach((b) => b.remove()); return k.textContent.replace(/\s+/g, ' ').trim(); }),
            removers: [...x.querySelectorAll('.pkpAutosuggest__selection button')].map((b) => b.textContent.replace(/\s+/g, ' ').trim() || b.getAttribute('aria-label')),
            languages: t(x.querySelector('.multilingualProgress')),
            error: t(x.querySelector('.pkpFieldError')),
        }; }),
        save: [...col.querySelectorAll('button')].filter((b) => vis(b) && t(b) === 'Save').map((b) => (b.disabled ? 'greyed' : 'enabled')),
        errorLines: [...col.querySelectorAll('.pkpFormErrors li')].map(t),
        footer: [...col.querySelectorAll('.pkpFormPage__footer')].filter(vis).map(t),
    };
}, scope);

/** The hover text of each field's help icon. */
async function hoverHelp(page, scope) {
    const icons = scope.locator('.tooltipButton:visible'); const out = [];
    for (let i = 0; i < await icons.count(); i++) {
        await icons.nth(i).scrollIntoViewIfNeeded(); await icons.nth(i).hover(); await sleep(500);
        const label = flat(await icons.nth(i).locator('xpath=ancestor::*[contains(@class,"pkpFormField__heading")][1]').locator('.pkpFormFieldLabel').innerText().catch(() => null), 60);
        out.push([label, flat((await page.locator('.v-popper__popper--shown').allInnerTexts()).join(' / '), 500)]);
        await page.mouse.move(2, 2); await sleep(350);
    }
    return out;
}

// ---- the term lists
const inputOf = (u, item, locale = 'en') => u.page.locator(`[id$="-${item}-control-${locale}"]:visible`).first();
const fieldOf = (box) => box.locator('xpath=ancestor::div[contains(concat(" ", normalize-space(@class), " "), " pkpFormField ")][1]');
const chips = (box) => fieldOf(box).locator('.pkpAutosuggest__selection').evaluateAll((els) => els.map((e) => { const c = e.cloneNode(true); c.querySelectorAll('button').forEach((b) => b.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); }));
const options = (page) => page.locator('[role="option"]').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => e.innerText.trim().split(/\n+/).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ')));
/** The open list with the marked entry starred. */
const marked = (page) => page.evaluate(() => { const act = (document.activeElement && document.activeElement.getAttribute('aria-activedescendant')) || null; return [...document.querySelectorAll('[role="option"]')].filter((e) => e.getClientRects().length).map((e) => (e.id === act || /active/.test(e.getAttribute('data-headlessui-state') || '') ? '*' : '') + e.innerText.replace(/\s+/g, ' ').trim()); });

/** Open the second language's column of the form on the page. */
async function openFrench(u) {
    const b = u.page.locator('.pkpFormLocales button:visible').filter({hasText: /French/}).first();
    if (await b.count() && !(await inputOf(u, 'keywords', 'fr_CA').count()) && !(await inputOf(u, 'subjects', 'fr_CA').count())) { await b.click(); await sleep(700); }
}
/** Type a text in one go, wait for its own lookup and for the list to take the answer; [the list]. */
async function type(u, box, text) {
    const got = u.page.waitForResponse((r) => { try { const x = new URL(r.url()); return x.pathname.endsWith('/vocabs') && x.searchParams.get('term') === text; } catch (e) { return false; } }, {timeout: 12_000}).catch(() => null);
    await box.click(); await box.fill(text);
    const r = await got; await termSuggestionsApplied(u.page).catch(() => {}); await sleep(200);
    return {lookup: r ? r.status() : 'none', list: await options(u.page)};
}
async function clear(u, box) {
    await box.fill(''); await sleep(700); const left = await options(u.page); return left.length ? left : 'closed';
}
/** One read of the list for a text; the field is emptied after it, nothing added. */
async function list(u, box, text) { const r = await type(u, box, text); const answered = u.calls.filter((c) => c.term === text).slice(-1)[0] || {}; const after = await clear(u, box); return {list: r.list.length > 12 ? [...r.list.slice(0, 12), `… ${r.list.length} in all`] : r.list, n: r.list.length, answered: answered.count, emptied: after}; }
async function enter(u, box, text) { const r = await type(u, box, text); await box.press('Enter'); await sleep(700); const o = {list: r.list.slice(0, 4), n: r.list.length, chips: await chips(box), box: await box.inputValue()}; if (o.box) await clear(u, box); return o; }
async function pick(u, box, text, re) { const r = await type(u, box, text); const i = (await u.page.getByRole('option').allInnerTexts()).findIndex((x) => re.test(flat(x))); const o = u.page.getByRole('option').nth(i); const found = i >= 0; if (found) await o.click(); await sleep(700); const out = {found, n: r.list.length, chips: await chips(box), box: await box.inputValue()}; if (!found) out.list = r.list.slice(0, 12); if (out.box) await clear(u, box); return out; }
async function remove(u, box, label) { const b = fieldOf(box).getByRole('button', {name: `Remove ${label}`, exact: true}); const n = await b.count(); if (n) await b.first().click(); await sleep(400); return {buttons: n, chips: await chips(box)}; }

/** Press "Save" on the open form: the answer, the note beside the button, toasts, field errors, and the chips again later. */
async function save(u, {items = [], watch = 0} = {}) {
    const {page} = u; const col = u.wf.primaryColumn();
    await page.locator('.app__notifications .pkpNotification').first().waitFor({state: 'detached', timeout: 9000}).catch(() => {});
    await col.locator('.pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({state: 'detached', timeout: 9000}).catch(() => {});
    const btn = col.getByRole('button', {name: 'Save', exact: true}).last();
    if (!(await btn.count())) return 'no Save'; if (await btn.isDisabled()) return 'Save greyed';
    const n = u.calls.length;
    const w = page.waitForResponse((r) => /\/publications\/\d+(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null);
    await btn.click(); const r = await w; const o = {status: r ? r.status() : 'no request'};
    if (r && r.status() >= 400) o.body = flat(await r.text().catch(() => null), 700);
    const notes = new Set(); for (let i = 0; i < 12; i++) { for (const x of await col.locator('.pkpFormPage__status').allInnerTexts()) if (flat(x)) notes.add(flat(x)); await sleep(100); }
    o.note = [...notes]; o.toasts = (await page.locator('.app__notifications .pkpNotification').allInnerTexts()).map((x) => flat(x));
    const f = await readForm(page); o.errors = f.fields.filter((x) => x.error).map((x) => `${x.label}: ${x.error}`); o.errorLines = f.errorLines; o.footer = f.footer;
    if (items.length) { o.chips = {}; for (const [item, l] of items) o.chips[`${item} ${l}`] = await chips(inputOf(u, item, l)); }
    if (watch) { await sleep(watch); o.later = {}; for (const [item, l] of items) o.later[`${item} ${l}`] = await chips(inputOf(u, item, l)); o.lookupsAfterSave = u.calls.slice(n).map((c) => `${c.vocab} ${c.locale} term="${c.term}" -> ${c.count}`); }
    return o;
}

/** The stored entries of one term list of a publication: "locale:name | code | source". */
function stored(app, pub, vocab = 'submissionSubject') {
    const out = sql(app, `select e.controlled_vocab_entry_id, e.seq, s.locale, s.setting_name, s.setting_value from controlled_vocabs v join controlled_vocab_entries e on e.controlled_vocab_id=v.controlled_vocab_id join controlled_vocab_entry_settings s on s.controlled_vocab_entry_id=e.controlled_vocab_entry_id where v.symbolic='${vocab}' and v.assoc_id=${Number(pub)} and v.assoc_type=1048588 order by e.seq, e.controlled_vocab_entry_id, s.setting_name`);
    const rows = []; let cur = null;
    for (const line of out.split('\n').filter(Boolean)) { const [id, , locale, k, v] = line.split('|'); if (!cur || cur.id !== id) { cur = {id}; rows.push(cur); } cur[k] = k === 'name' ? `${locale}:${v}` : v; }
    return rows.map((e) => [e.name, e.identifier, e.source].filter(Boolean).join(' | '));
}

// ---- Settings › Workflow › Submission › "Metadata"
const tab = (u) => u.page.locator('[id="metadata"]');
async function openTab(u) {
    await go(u, 'management/settings/workflow');
    await u.page.locator('[id="submission-button"]').first().click(); await idle(u.page); await sleep(300);
    await u.page.locator('[id="metadata-button"]').first().click(); await tab(u).locator('.pkpForm, form').first().waitFor({timeout: T}); await idle(u.page); await sleep(700);
}
/** Every group of the tab in order: its heading, its text, its boxes and choices with their state. */
const readTab = (u) => tab(u).locator('.pkpFormField').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((x) => { const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); return {
    heading: t(x.querySelector('legend, .pkpFormFieldLabel')), description: t(x.querySelector('.pkpFormField__description')),
    boxes: [...x.querySelectorAll('input[type=checkbox]')].filter((i) => i.getClientRects().length).map((i) => `[${i.checked ? 'x' : ' '}] ${t(i.closest('label') || i.parentElement)}`),
    choices: [...x.querySelectorAll('input[type=radio]')].filter((i) => i.getClientRects().length).map((i) => `(${i.checked ? 'o' : ' '}) ${t(i.closest('label') || i.parentElement)}`),
}; }));
const boxNamed = (u, name) => tab(u).getByRole('checkbox', {name, exact: true}).first();
const choiceNamed = (u, name) => tab(u).getByRole('radio', {name, exact: true}).first();
async function saveTab(u) {
    await tab(u).locator('.pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({state: 'detached', timeout: 9000}).catch(() => {});
    const w = u.page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null);
    await tab(u).getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w; await tab(u).locator('.pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({timeout: 8000}).catch(() => {});
    return `${r ? r.status() : 'no request'} ${flat((await tab(u).locator('.pkpFormPage__status').allInnerTexts()).join(' '))}`;
}
const THEMA = {box: 'Enable Thema subject categories', allow: 'Allow free-text subjects alongside Thema subject categories.', only: 'Only allow Thema subject categories.'};
/** The press's Thema option set on the tab, saved, the tab read again after a reload. */
async function setThema(u, mode) {
    await openTab(u); const pickGroup = async () => (await readTab(u)).filter((g) => /Thema/.test(g.heading || '')); const o = {before: await pickGroup()};
    const b = boxNamed(u, THEMA.box);
    if (mode === 'off') { if (await b.isChecked()) await b.uncheck(); } else { if (!(await b.isChecked())) { await b.check(); await sleep(300); o.freshTick = await pickGroup(); } await choiceNamed(u, THEMA[mode]).check(); }
    o.saved = await saveTab(u); await openTab(u); o.reloaded = await pickGroup(); return o;
}

/** Publish the version that stands open: the issue window (a journal), then the last window. */
async function publish(u, {issue = null} = {}) {
    const {page} = u; const o = {}; const top = () => page.locator('[role="dialog"]:visible').last();
    await u.wf.controlsRight().getByRole('button', {name: /^(Schedule For Publication|Publish|Post)$/}).first().click(); await idle(page); await sleep(1200);
    const sel = top().locator('select[name="issueId"]');
    if (await sel.count()) { if (issue) await sel.selectOption(await sel.locator('option').evaluateAll((os, v) => (os.find((x) => x.textContent.includes(v)) || {}).value, issue)); await top().getByRole('button', {name: 'Save', exact: true}).last().click(); await idle(page); await sleep(1500); }
    o.window = flat(await top().innerText(), 300).slice(-220);
    const w = page.waitForResponse((r) => /\/publish(\?|$)/.test(r.url()), {timeout: 20_000}).catch(() => null);
    for (const n of ['Publish', 'Post', 'Schedule For Publication']) { const c = top().getByRole('button', {name: n, exact: true}); if (await c.count()) { await c.last().click(); break; } }
    const r = await w; o.status = r ? r.status() : 'no request'; await idle(page); await sleep(1500);
    o.left = flat(await u.wf.controlsLeft().innerText().catch(() => null), 200); o.right = (await u.wf.controlsRight().getByRole('button').allInnerTexts()).map((x) => flat(x, 40)); return o;
}

// ---- the submission wizard
const stepNow = (u) => u.page.locator('.pkpSteps__step__label--current').first().innerText().then((x) => flat(x, 60).replace(/^\d+\s*/, ''));
async function openWizard(u, id) { await go(u, `submission?id=${id}`); await u.page.locator('.pkpSteps').first().waitFor({timeout: T}); await idle(u.page); await sleep(800); await editorsReady(u.page); }
const footerButton = (u, name) => u.page.locator('.submissionWizard__footer').getByRole('button', {name, exact: true});
async function stepTo(u, name) {
    for (let i = 0; i < 8; i++) {
        const cur = await stepNow(u); if (cur.endsWith(name)) return cur;
        const rail = u.page.locator('.pkpSteps__buttons button.pkpSteps__step__label').filter({hasText: new RegExp(`${name}\\s*$`)}).first();
        if (await rail.count()) { if (await u.page.locator('.pkpSteps--collapsed').count()) await u.page.locator('.pkpSteps__controls button').first().click().catch(() => {}); await rail.click(); } else await footerButton(u, 'Continue').click();
        await u.page.waitForFunction((f) => { const e = document.querySelector('.pkpSteps__step__label--current'); return e && !e.textContent.replace(/\s+/g, ' ').includes(f); }, cur, {timeout: T}).catch(() => {});
        await idle(u.page); await sleep(900);
    }
    return stepNow(u);
}
/** The wizard's "Review" as it stands: the line of problems, everything said about a word, "Submit". */
async function reviewNow(u, about = /Subject|Thema|free-text|parent categor/i) {
    await sleep(1500); await idle(u.page); const s = footerButton(u, 'Submit');
    return {problems: (await u.page.locator('.submissionWizard__review_errors').allInnerTexts()).map((x) => flat(x)), lines: (await u.page.locator('main').innerText()).split('\n').map((x) => flat(x)).filter((x) => about.test(x)).slice(0, 12), submit: (await s.count()) ? (await s.isEnabled() ? 'enabled' : 'greyed') : 'absent'};
}
async function submitWizard(u) {
    await footerButton(u, 'Submit').click(); const d = u.page.getByRole('dialog').filter({hasText: /Are you sure/}); await d.waitFor({timeout: 10_000});
    const w = u.page.waitForResponse((r) => /\/submit(\?|$)/.test(r.url()), {timeout: 25_000}).catch(() => null); await d.getByRole('button', {name: 'Submit', exact: true}).click(); const r = await w;
    return {status: r ? r.status() : null, complete: await u.page.getByRole('heading', {name: 'Submission complete'}).waitFor({timeout: 20_000}).then(() => true).catch(() => false)};
}

/** Text typed in a formatted-text box with real keys; `clear` empties it first. */
async function rich(u, id, text, {clear: c = true} = {}) {
    await u.page.waitForFunction((i) => window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized, id, {timeout: T});
    const b = u.page.frameLocator(`[id="${id}_ifr"]`).locator('body'); await b.click(); if (c) { await b.press('ControlOrMeta+A'); await b.press('Delete'); } await b.pressSequentially(text); await sleep(400); return flat(await b.innerText());
}
const richText = (page, id) => page.evaluate((i) => { const e = window.tinymce && window.tinymce.get(i); return e ? e.getContent() : null; }, id);

module.exports = {kit, T, sleep, flat, locked, yieldLock, book, as, addr, go, openPage, readForm, hoverHelp, inputOf, fieldOf, chips, options, marked, openFrench, type, clear, list, enter, pick, remove, save, stored, tab, openTab, readTab, boxNamed, choiceNamed, saveTab, THEMA, setThema, publish, stepNow, openWizard, stepTo, footerButton, reviewNow, submitWizard, rich, richText, editorsReady};
