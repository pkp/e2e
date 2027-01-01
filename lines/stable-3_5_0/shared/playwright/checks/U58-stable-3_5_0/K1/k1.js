// U58 on stable-3_5_0, claim check, chunk K1: Settings › Workflow › "Submission" (the screen, its side tabs, who opens it),
// "Disable Submissions" and "Author Guidance". Spec: lines/stable-3_5_0/docs/specs/U58-submission-intake-configuration.md,
// Purpose, Actors rows 1 to 4, Fields up to the "Author Guidance" table, Rules 1 to 9, Settings bullets 1 and 2,
// Cross-feature; register A7, A11, OPS1, retired A14 and OMP1; notes v1, v5, v6, v15, td1.
//
//   PKP_E2E_LINE=stable-3_5_0 PART=<part> PROBE_RUN=s1 PROBE_FEATURE=U58-stable-3_5_0 PROBE_AGENT=ccK1 \
//       node bin/probe.js <ojs|omp|ops> lines/stable-3_5_0/shared/playwright/checks/U58-stable-3_5_0/K1/k1.js
//   (then PROBE_RUN=s2). No `bin/app-lock.sh` in front: the script takes the app's shared lock itself and lets a waiting
//   fix trial in after a screen() once it has held it 150 s. Each part seeds its own scratch context (prefix u58vk1); this
//   file is the chunk's only script, and reads the version's page objects under lines/stable-3_5_0/.
// Parts:
//   tabs    the page's tabs and side tabs, each address, a reload, a typed address (Rule 1, v1), "Disable Submissions" and
//           "Author Guidance" read field by field, their links pressed, the "Sidebar" list of a new journal (Rule 4f)
//   newctx  the same read on a journal made on "Create Journal"
//   levels  who opens the page: every level of the roster on `publicknowledge` (read only), a manager-level role without
//           "Permit changes to Settings", `admin` with no manager role; each manager-level role saves the forms and adds a component
//   save    Rule 2: what a save sends and shows, an unsaved change over side tabs, top tabs, the side menu, Back, a reload
//   back    Rule 2b after the browser's Back, in Chromium and Firefox: what the boxes show, what "Save" then sends
//   lang    Rule 3, OPS1, A14, A11: French ticked under "Forms" on screen; the page in French; a second address
//   closed  Rules 4 to 6, v5, td1: submissions disabled and allowed again, every role's side menu, a draft finished
//   guide   Rules 7 to 9, v6, A7: texts saved while the author's wizard and start form are open; the boxes emptied; the defaults' links
//   roles   Settings bullet 1, v15: "Permit changes to Settings" in every manager-level role's window, unticked and ticked
//   extra   a 42,000-character guidance text; the Submissions page with the only section closed, signed out and as an Author; {OJS}
//           `admin` holding Reader alone saves the three forms and adds a component
// Facts, no assertions: facts-<part>-<run>-<app>.json; each step that failed is under its `failed`.
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {launch, signIn, signOut, shot, record, loc, note, idle, tag, rawKeys} = kit;

const LINE = path.join(__dirname, '../../../../..');
const ROOT = path.join(LINE, '../..');
const lib = (f) => require(path.join(LINE, 'shared/playwright/pages', f));
const PART = process.env.PART;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const T = 30_000;
const SIDE = ['disableSubmissions', 'instructions', 'metadata', 'components'];
const CLOSED = /not accepting submissions/i;

// ---- the app lock (the pattern of shared/playwright/checks/U10/I1230/i1230.js)
const HOLD = 150;
let holder = null, heldSince = 0, appName = null;
const take = () => new Promise((resolve, reject) => {
    if (holder) return resolve();
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
async function screen(page) {
    const s = await kit.screen(page);
    if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); }
    return s;
}

// ---- reading
async function snap(page, name, extra = {}) {
    let s;
    try { s = await screen(page); } catch (e) { s = {url: page.url(), error: String(e.message).slice(0, 300)}; }
    Object.assign(s, extra);
    record(`${PART}-${name}`, s);
    await shot(page, `${PART}-${name}`).catch(() => {});
    return s;
}
async function go(page, app, p) {
    const resp = await page.goto(/^http/.test(p) ? p : app.url(p)).catch((e) => ({err: e.message.slice(0, 120)}));
    await idle(page);
    return resp && resp.status ? resp.status() : (resp && resp.err) || null;
}
const wfUrl = (ctx) => `/index.php/${ctx}/en/management/settings/workflow`;
const tabList = (page) => page.locator('[role="tab"]').evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => ({
    top: !e.parentElement.closest('[role="tabpanel"]'), id: e.id.replace(/-button$/, ''), text: e.innerText.replace(/\s+/g, ' ').trim(), on: e.getAttribute('aria-selected') === 'true',
}))).catch(() => []);
async function where(page) {
    const t = await tabList(page);
    return {url: rel(page.url()), top: t.filter((x) => x.top && x.on).map((x) => x.text).join(), side: t.filter((x) => !x.top && x.on).map((x) => x.text).join(),
        topAll: t.filter((x) => x.top).map((x) => x.text), sideAll: t.filter((x) => !x.top).map((x) => x.text)};
}
async function press(page, id) {
    await page.locator(`[id="${id}-button"]:visible`).first().click({timeout: T});
    await idle(page); await sleep(700);
}
async function openSide(page, app, ctx, id) {
    await go(page, app, `/index.php/${ctx}/en/dashboard`); // never a hash-only move
    const st = await go(page, app, wfUrl(ctx)); await sleep(600); await okError(page); // a Site Administrator holding Reader alone meets a window "Error" first
    if (id) await press(page, id);
    if (id === 'instructions') await editorsReady(page);
    return st;
}
async function reload(page) { await page.reload(); await idle(page); await sleep(2000); }
const editorsReady = (page) => page.waitForFunction(() => window.tinymce && window.tinymce.get().length && window.tinymce.get().every((e) => e.initialized), null, {timeout: T}).catch(() => {});
const ed = (f, l = 'en') => `submissionGuidanceSettings-${f}-control-${l}`;
const BOXES = ['authorGuidelines', 'beginSubmissionHelp', 'submissionChecklist', 'uploadFilesHelp', 'contributorsHelp', 'detailsHelp', 'forTheEditorsHelp', 'reviewHelp', 'copyrightNotice', 'reviewerSuggestionsHelp'];
const getBox = (page, id) => page.evaluate((i) => { const e = window.tinymce && window.tinymce.get(i); return e ? e.getContent() : null; }, id).catch(() => null);
async function typeBox(page, id, text, {replace = true, leave = true} = {}) {
    await page.waitForFunction((i) => { const e = window.tinymce && window.tinymce.get(i); return !!(e && e.initialized); }, id, {timeout: T});
    await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click();
    await page.keyboard.press(replace ? 'ControlOrMeta+A' : 'ControlOrMeta+End');
    if (replace) await page.keyboard.press('Backspace');
    if (text) await page.keyboard.type(text);
    if (leave) await page.locator('h1').first().click().catch(() => {});
    await sleep(250);
}
/** The top-level fields of a side tab's form. */
const fieldsOf = (page, panel) => page.locator(`[id="${panel}"]`).evaluate((p) => [...p.querySelectorAll('.pkpFormField')].filter((f) => !f.parentElement.closest('.pkpFormField')).map((f) => ({
    label: ((f.querySelector('legend, .pkpFormFieldLabel') || {}).innerText || '').replace(/\s+/g, ' ').trim(),
    help: ((f.querySelector('.pkpFormField__description') || {}).innerText || '').replace(/\s+/g, ' ').trim(),
    links: [...f.querySelectorAll('.pkpFormField__description a')].map((a) => ({text: a.innerText.trim(), href: a.getAttribute('href'), target: a.getAttribute('target')})),
    required: !!f.querySelector('.pkpFormFieldLabel__required'), rich: !!f.querySelector('.tox-editor-header, .tox'),
    maxlength: [...f.querySelectorAll('textarea, input')].map((t) => t.getAttribute('maxlength')).filter(Boolean),
    boxes: [...f.querySelectorAll('input[type=checkbox], input[type=radio]')].map((i) => ({label: ((i.closest('label') || {}).innerText || '').replace(/\s+/g, ' ').trim(), checked: i.checked})),
    editors: [...f.querySelectorAll('textarea')].map((t) => t.id).filter(Boolean),
    langs: (f.innerText.match(/\d+\/\d+ [^\n]*completed/g) || []),
}))).catch((e) => [{error: e.message.slice(0, 200)}]);
const formFoot = (page, panel) => page.locator(`[id="${panel}"]`).evaluate((p) => ({
    forms: p.querySelectorAll('form').length,
    buttons: [...p.querySelectorAll('button')].filter((b) => b.offsetParent && !b.closest('.tox')).map((b) => b.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean),
    languageButtons: [...p.querySelectorAll('.pkpFormLocales button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim()),
})).catch((e) => ({error: e.message.slice(0, 200)}));
async function guidance(page) {
    const f = await fieldsOf(page, 'instructions');
    for (const x of f) { x.content = {}; for (const id of x.editors || []) x.content[id.split('-').pop()] = await getBox(page, id); }
    return f;
}
/** "Save" in a side tab's form: the statuses beside the button, page notices, what was sent and answered. */
async function save(page, panel) {
    const form = page.locator(`[id="${panel}"] form`).first();
    const o = {sent: [], statuses: []};
    const onReq = (r) => { if (/\/api\/v1\/contexts\//.test(r.url()) && r.method() !== 'GET') { let b; try { b = Object.keys(JSON.parse(r.postData())); } catch { b = (r.postData() || '').split('&').map((x) => decodeURIComponent(x.split('=')[0])); } const v = Object.fromEntries((r.postData() || '').split('&').map((x) => x.split('=').map(decodeURIComponent)).filter(([k]) => /^(disableSubmissions|coverage|keywords)$/.test(k))); o.sent.push({method: r.headers()['x-http-method-override'] || r.method(), keys: [...new Set(b.map((k) => k.replace(/\[.*/, '')))], values: /^\s*\{/.test(r.postData() || '') ? (({disableSubmissions, coverage, keywords}) => ({disableSubmissions, coverage, keywords}))(JSON.parse(r.postData())) : v}); } };
    const onRes = (r) => { if (/\/api\/v1\/contexts\//.test(r.url()) && r.request().method() !== 'GET') o.status = r.status(); };
    page.on('request', onReq); page.on('response', onRes);
    await form.evaluate((f) => { const seen = (window.__k1 = []); const rd = () => f.querySelectorAll('[role="status"], .pkpFormPage__status').forEach((s) => { const t = (s.textContent || '').replace(/\s+/g, ' ').trim(); if (t && seen[seen.length - 1] !== t) seen.push(t); }); window.__k1o = new MutationObserver(rd); window.__k1o.observe(f, {subtree: true, childList: true, characterData: true, attributes: true}); });
    await form.getByRole('button', {name: 'Save', exact: true}).click({timeout: T});
    await form.locator('[role="status"]', {hasText: 'Saved'}).first().waitFor({timeout: T}).catch(() => {});
    o.statuses = await page.evaluate(() => { window.__k1o.disconnect(); return window.__k1; });
    await sleep(800);
    o.pageNotices = (await page.locator('.app__notifications .pkpNotification').allInnerTexts().catch(() => [])).map((t) => flat(t));
    o.errors = (await form.locator('.pkpFieldError').allInnerTexts().catch(() => [])).map((t) => flat(t));
    page.off('request', onReq); page.off('response', onRes);
    return o;
}
/** The side menu: every group with its lines, and where a new submission starts. */
async function nav(page) {
    const n = page.getByRole('navigation', {name: 'Site Navigation'});
    if (!(await n.count().catch(() => 0))) return {present: false};
    const lines = await n.locator('[role="button"][aria-controls], [role="treeitem"]').evaluateAll((els) => els.map((e) => {
        const reg = e.getAttribute('aria-controls') ? document.getElementById(e.getAttribute('aria-controls')) : null;
        const name = (x) => (x.getAttribute('aria-label') || x.textContent).replace(/\s+/g, ' ').trim();
        return {label: name(e), items: reg ? [...reg.querySelectorAll('[role="treeitem"]')].map(name) : null, sub: !reg && !!e.parentElement.closest('[role="group"], [role="region"]')};
    })).catch(() => []);
    const groups = lines.filter((l) => l.items);
    const inside = new Set(groups.flatMap((g) => g.items));
    const starts = [];
    for (const g of groups) g.items.forEach((i, k) => { if (/new submission/i.test(i)) starts.push(`${g.label} › ${i} (${k + 1} of ${g.items.length})`); });
    lines.filter((l) => !l.items && !inside.has(l.label) && /new submission/i.test(l.label)).forEach((l) => starts.push(l.label));
    return {present: true, groups: groups.map((g) => `${g.label}: ${g.items.join(', ')}`), alone: lines.filter((l) => !l.items && !inside.has(l.label)).map((l) => l.label), settings: groups.some((g) => /^Settings$/i.test(g.label)), starts, text: flat(await n.innerText().catch(() => ''), 900)};
}
async function okError(page) {
    const d = page.getByRole('dialog', {name: 'Error'});
    if (!(await d.count().catch(() => 0))) return null;
    const t = flat(await d.innerText().catch(() => ''));
    await d.getByRole('button', {name: 'OK', exact: true}).click().catch(() => {}); await sleep(600);
    return t;
}
async function dash(page, app, ctx, name, at = 'dashboard') { // a Reader has the side menu on "Profile" alone: "Dashboard" sends them to the journal's home page
    await go(page, app, `/index.php/${ctx}/en/${at}`); const error = await okError(page); await sleep(400);
    const r = {url: rel(page.url()), error, nav: await nav(page)}; await snap(page, name, r); return r;
}
const body = async (page) => (await page.locator('main').count()) ? flat(await page.locator('main').first().innerText().catch(() => ''), 3000) : flat(await page.locator('body').innerText().catch(() => ''), 3000);
/** About › "Submissions": its parts, the notice line, the "Edit" links. */
async function subs(page, app, ctx, name, locale = 'en') {
    const status = await go(page, app, `/index.php/${ctx}/${locale}/about/submissions`);
    await snap(page, name);
    return {status, url: rel(page.url()), ...(await page.evaluate(() => {
        const m = document.querySelector('.page_submissions') || document.body; const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        return {notice: t(m.querySelector('.cmp_notification')), headings: [...m.querySelectorAll('h1, h2')].map(t), edits: [...m.querySelectorAll('a.cmp_edit_link')].map((a) => a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')),
            links: [...m.querySelectorAll('.checklist a, .submission_checklist a, .author_guidelines a')].map((a) => `${t(a)} → ${a.href}`), text: t(m).slice(0, 3000)};
    }).catch((e) => ({error: e.message.slice(0, 200)})))};
}
/** The start form, never submitted. */
async function startForm(page, name) {
    await sleep(800); await snap(page, name);
    return {url: rel(page.url()), ...(await page.evaluate(() => {
        const m = document.querySelector('main') || document.body; const t = (e) => e.innerText.replace(/\s+/g, ' ').trim();
        return {h1: [...m.querySelectorAll('h1')].map(t), begin: [...m.querySelectorAll('button')].filter((b) => /Begin Submission/.test(b.innerText)).length, legends: [...m.querySelectorAll('legend, .pkpFormFieldLabel')].filter((e) => e.offsetParent).map(t),
            boxes: [...m.querySelectorAll('input[type=checkbox]')].filter((e) => e.offsetParent).map((c) => t(c.closest('label') || c.parentElement)), links: [...m.querySelectorAll('a')].filter((a) => a.offsetParent).map((a) => `${t(a)} → ${a.href} (${a.target || 'same tab'})`), text: t(m).slice(0, 2500)};
    }).catch((e) => ({error: e.message.slice(0, 200)})))};
}
// ---- the wizard
const curStep = async (page) => flat(await page.locator('.pkpSteps__step__label--current').first().innerText().catch(() => null), 80);
const railAll = (page) => page.locator('.pkpSteps__step__label').allInnerTexts().then((a) => a.map((x) => flat(x))).catch(() => []);
async function openWizard(page, app, ctx, id) {
    await go(page, app, `/index.php/${ctx}/en/submission?id=${id}`);
    await page.locator('.pkpSteps').first().waitFor({timeout: T}).catch(() => {});
    await idle(page); await sleep(1200);
}
async function cont(page) {
    const cur = await curStep(page);
    const b = page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true});
    if (!(await b.isVisible().catch(() => false))) return false;
    await b.click();
    for (const t0 = Date.now(); Date.now() - t0 < 15_000 && (await curStep(page)) === cur;) await sleep(250);
    await idle(page); await sleep(900);
    return (await curStep(page)) !== cur;
}
async function toStep(page, re) { for (let i = 0; i < 8 && !re.test((await curStep(page)) || ''); i++) if (!(await cont(page))) break; return curStep(page); }
async function railTo(page, label) { // the rail folds to the current step when it overflows; its "Show all steps" unfolds it
    for (let i = 0; i < 4; i++) {
        if (await page.locator('.pkpSteps--collapsed').count()) { await page.locator('.pkpSteps__controls button').first().click({timeout: 5_000}).catch(() => {}); await sleep(400); }
        await page.locator('button.pkpSteps__step__label').filter({hasText: label}).first().click({timeout: 5_000}).catch(() => {}); await idle(page); await sleep(900);
        if (new RegExp(`${label}$`).test((await curStep(page)) || '')) return curStep(page);
    }
    throw new Error(`railTo ${label}: on ${await curStep(page)}`);
}
async function stepRead(page, name) {
    const s = await snap(page, name);
    const text = flat((s.text && s.text.main) || '', 6000);
    return {step: await curStep(page), marks: text.match(/K1 \w+ text \w+/g) || [], text: text.slice(0, 900),
        boxes: (await page.locator('main input[type=checkbox]:visible').evaluateAll((els) => els.map((c) => (c.closest('label') || c.parentElement).innerText.replace(/\s+/g, ' ').trim())).catch(() => []))};
}
async function walk(page, prefix, at) {
    const steps = [];
    for (let i = 0; i < 9; i++) {
        const r = await stepRead(page, `${prefix}-${i}`);
        if (at) Object.assign(r, (await at(r.step)) || {});
        steps.push(r);
        if (/Review$/.test(r.step || '') || !(await cont(page))) break;
    }
    return steps;
}
// ---- Users & Roles › "Roles"
async function rolesTab(page, app, ctx) {
    const {RolesTab} = lib('RolesConfigurationPages.js');
    const t = new RolesTab(page, ctx, {stages: []});
    await go(page, app, `/index.php/${ctx}/en/management/settings/access`);
    await t.openTab();
    return t;
}
async function readRole(page, t, name, shotName) {
    const w = await t.openEdit(name); await sleep(500);
    const r = {level: await w.levelLabel(), boxes: await w.form.locator('input[type=checkbox]').evaluateAll((els) => els.filter((e) => e.offsetParent && /permit|recommend|masthead|showTitle/i.test(e.name)).map((e) => ({name: e.name, on: e.checked, gray: e.disabled, label: e.labels && e.labels[0] ? e.labels[0].innerText.trim() : null})))};
    r.permit = r.boxes.find((b) => b.name === 'permitSettings') || null;
    await snap(page, shotName, {role: name, ...r});
    return [r, w];
}

// ---------------------------------------------------------------------------
const facts = {failed: []};
async function step(name, fn) {
    try { facts[name] = await fn(); } catch (e) { facts.failed.push(`${name}: ${String(e.message).split('\n')[0].slice(0, 300)}`); }
    record(`facts-${PART}`, facts);
    console.log(`[k1] ${appName} ${PART} ${name} ${JSON.stringify(facts[name] === undefined ? facts.failed[facts.failed.length - 1] : facts[name]).slice(0, 700)}`);
}

const U = (t, s, roles, given, family) => ({username: `${t}${s}`, roles, givenName: given, familyName: family});
const PARTS = {};

// ── tabs ──
async function readScreen(page, app, ctx, key, {links = true} = {}) {
    await step(`${key}.landing`, async () => {
        await go(page, app, `/index.php/${ctx}/en/dashboard`);
        const n = page.getByRole('navigation', {name: 'Site Navigation'});
        await n.getByRole('button', {name: 'Settings'}).first().click(); await sleep(500);
        const l = n.getByRole('link', {name: 'Workflow', exact: true}).first();
        await loc(page, 'side menu: Settings › Workflow', l);
        await Promise.all([page.waitForURL(/settings\/workflow/, {timeout: T}), l.click()]);
        await idle(page); await sleep(1200);
        const s = await snap(page, `${key}-01-landing`);
        return {...(await where(page)), h1: await page.locator('h1').allInnerTexts(), notices: s.notices};
    });
    await step(`${key}.sides`, async () => {
        const o = {};
        for (const id of SIDE) {
            await press(page, id); const pressed = await where(page); const foot = await formFoot(page, id);
            await reload(page); const after = await where(page);
            await snap(page, `${key}-02-${id}`);
            o[id] = {pressed: [pressed.url, pressed.side], foot, reloaded: [after.url, after.side]};
        }
        return o;
    });
    await step(`${key}.disable`, async () => { await openSide(page, app, ctx, 'disableSubmissions'); return fieldsOf(page, 'disableSubmissions'); });
    await step(`${key}.guidance`, async () => { await openSide(page, app, ctx, 'instructions'); await snap(page, `${key}-03-guidance`); return guidance(page); });
    if (!links) return;
    await step(`${key}.typed`, async () => {
        const o = {};
        for (const id of SIDE) for (const h of [`#submission/${id}`, `#${id}`]) {
            await go(page, app, `/index.php/${ctx}/en/dashboard`); await go(page, app, wfUrl(ctx) + h); await sleep(1500);
            const w = await where(page); o[h] = [w.url, w.top, w.side];
        }
        for (const h of ['#submission/contributorRoles', '#authorScreening']) { await go(page, app, `/index.php/${ctx}/en/dashboard`); await go(page, app, wfUrl(ctx) + h); await sleep(1500); const w = await where(page); o[h] = [w.url, w.top, w.side]; }
        return o;
    });
}
PARTS.tabs = async (app, page) => {
    const t = tag('u58vk1t'), isOps = app.name === 'ops';
    await app.api.createContext({tag: t, users: [U(t, 'mg', ['manager'], 'Mona', 'Manager')]});
    await signIn(page, `${t}mg`, {contextPath: t});
    await readScreen(page, app, t, 'new');
    // 1b, 1c: another top tab and back, with every side tab; a side tab of the other top tabs
    const other = isOps ? 'library' : 'review';
    await step('roundTrip', async () => {
        const o = {};
        for (const id of ['metadata', 'components', 'instructions']) {
            await openSide(page, app, t, id);
            await press(page, other); const away = await where(page);
            await press(page, 'submission'); const back = await where(page);
            if (id === 'metadata') await snap(page, '04-after-round-trip');
            await reload(page); const re = await where(page);
            await press(page, id); const again = await where(page); await reload(page); const kept = await where(page);
            o[id] = {away: [away.url, away.top], back: [back.url, back.side], reloaded: [re.url, re.side], pressedAgain: again.url, reloadedThen: [kept.url, kept.side]};
        }
        return o;
    });
    await step('otherTopTabs', async () => {
        await openSide(page, app, t, null); const o = {};
        for (const id of (await tabList(page)).filter((x) => x.top && x.id !== 'submission').map((x) => x.id)) {
            await openSide(page, app, t, null); await press(page, id); const w = await where(page);
            const sides = (await tabList(page)).filter((x) => !x.top); const r = {top: w.top, url: w.url, sides: w.sideAll};
            await reload(page); const a = await where(page); r.reloaded = [a.url, a.top, a.side];
            if (sides.length > 1) for (const s of sides) {
                await openSide(page, app, t, null); await press(page, id); await press(page, s.id); const p = await where(page); await reload(page); const q = await where(page);
                r[s.text] = {pressed: p.url, reloaded: [q.url, q.top, q.side]};
                await snap(page, `05-${id}-${s.id}-reloaded`);
            }
            o[id] = r;
        }
        return o;
    });
    await step('browserBack', async () => {
        await openSide(page, app, t, 'instructions'); await press(page, 'metadata'); await press(page, 'components'); const o = [];
        for (let i = 0; i < 4; i++) { await page.goBack(); await idle(page); await sleep(1200); const a = await where(page); o.push([a.url, a.top, a.side]); }
        await page.goForward().catch(() => {}); await idle(page); await sleep(1200); const f = await where(page); return {back: o, forward: [f.url, f.top, f.side]};
    });
    await step('helpLinks', async () => {
        const o = {};
        for (const [panel, n] of [['disableSubmissions', 0], ['instructions', 0], ['instructions', 1]]) {
            await openSide(page, app, t, panel);
            const a = page.locator(`[id="${panel}"] .pkpFormField__description a`).nth(n);
            if (!(await a.count())) { o[`${panel}${n}`] = 'no link'; continue; }
            const text = await a.innerText(); const pop = page.context().waitForEvent('page', {timeout: 4000}).catch(() => null);
            await a.click(); const p = (await pop) || page; await p.waitForLoadState('load').catch(() => {}); await idle(p); await sleep(1500);
            await snap(p, `06-help-${panel}${n}`);
            const w = await where(p); o[`${panel}${n}`] = {text, newTab: p !== page, url: rel(p.url()), h1: await p.locator('h1').allInnerTexts(), top: w.top, side: w.side};
            if (p !== page) await p.close();
        }
        return o;
    });
    await step('sidebarList', async () => {
        await go(page, app, `/index.php/${t}/en/management/settings/website`); await press(page, 'appearance').catch(() => {});
        const o = {};
        await press(page, isOps ? 'appearance-setup' : 'appearance-setup').catch(() => {});
        await snap(page, '07-appearance'); o.main = (flat(await page.locator('main').innerText(), 6000).match(/Sidebar.{0,600}/) || [null])[0]; o.tabs = await where(page);
        await go(page, app, `/index.php/${t}/en`); await snap(page, '08-home'); o.homeBlock = await page.locator('.block_make_submission').count();
        return o;
    });
    await step('about', () => subs(page, app, t, '09-submissions-manager'));
};

PARTS.newctx = async (app, page) => {
    const {HostedJournalsPage} = lib('HostedJournalsPages.js');
    const t = tag('u58vk1n'); const create = {ojs: 'Create Journal', omp: 'Create Press', ops: 'Create Server'}[app.name];
    await signIn(page, 'admin');
    await step('create', async () => {
        await go(page, app, '/index.php/index/en/admin/contexts');
        const h = new HostedJournalsPage(page, {hosted: '', table: '', create});
        const w = await h.openCreate();
        await w.type(w.title(), `K1 made on screen ${t}`); await w.type(w.initials(), 'KMS');
        if (await w.abbreviation().count()) await w.type(w.abbreviation(), 'KMS');
        await w.type(w.contactName, 'Cora Contact'); await w.type(w.contactEmail, `${t}@mail.test`);
        if (await w.country.count()) await w.country.selectOption('CA');
        await w.type(w.path, t); await w.setBox(w.languageBox('en'), true);
        if (await w.primaryChoices.count()) await w.primaryChoice('en').check().catch(() => {});
        await w.setBox(w.enableBox, true);
        await snap(page, '01-create-window');
        const r = await w.pressSave(); await idle(page); await sleep(2500);
        await snap(page, '02-after-create');
        return {status: r.status(), body: r.status() === 200 ? 'ok' : (await r.text()).slice(0, 400), url: rel(page.url())};
    });
    await readScreen(page, app, t, 'made', {links: false});
    await step('subs', () => subs(page, app, t, '04-submissions'));
    await step('roles', async () => { const rt = await rolesTab(page, app, t); const o = {names: await rt.rowNames()}; for (const n of o.names.filter((x) => /manager$|^(Journal|Press) editor|^Production editor/i.test(x) && !/Subscription|Marketing/i.test(x))) { const [r] = await readRole(page, rt, n, `05-role-${n}`); o[n] = [r.level, r.permit]; await rolesTab(page, app, t); } return o; });
};

PARTS.levels = async (app, page) => {
    const isOps = app.name === 'ops', PK = app.contextPath;
    const look = async (ctx, k) => {
        const r = {dash: await dash(page, app, ctx, `${k}-1-dashboard`)};
        for (const h of ['', '#components']) { await go(page, app, `/index.php/${ctx}/en/user/profile`); r[`typed${h}`] = {status: await go(page, app, wfUrl(ctx) + h)}; await sleep(900); Object.assign(r[`typed${h}`], await where(page), {text: (await body(page) || '').slice(0, 260)}); await snap(page, `${k}-2-typed${h.replace('#', '-')}`); }
        r.edits = (await subs(page, app, ctx, `${k}-3-submissions`)).edits;
        return r;
    };
    const who = isOps ? ['admin', 'manager.maya', 'sectioneditor.ana', 'assistant.rita', 'author.alex', 'reader.rosa'] : ['admin', 'manager.maya', 'editor.diana', 'sectioneditor.ana', 'copyeditor.carla', 'assistant.rita', 'reviewer.julia', 'author.alex', 'reader.rosa'];
    for (const u of who) { await step(`pk ${u}`, async () => { await signIn(page, u); return look(PK, `pk-${u}`); }); }
    await step('signed out', async () => { await signOut(page); const s = await go(page, app, wfUrl(PK)); await snap(page, 'out-typed'); return {status: s, url: rel(page.url()), h1: await page.locator('h1').allInnerTexts()}; });
    // scratch: the other levels, a manager-level role without the permission, admin without the manager role; saves
    const t = tag('u58vk1l');
    await app.api.createContext({tag: t, customRoles: [{key: 'coord', name: 'K1 Coordinator', abbrev: 'K1C', level: 'manager'}], users: [
        U(t, 'mg', ['manager'], 'Mona', 'Manager'), {...U(t, 'cu', ['coord'], 'Cleo', 'Coordinator')}, {username: 'admin', roles: ['reader']},
        ...(isOps ? [] : [U(t, 'ed', ['editor'], 'Eve', 'Editor'), U(t, 'pe', ['productionEditor'], 'Pat', 'Production'), U(t, 'rv', ['externalReviewer'], 'Rex', 'Reviewer')]),
        ...(app.name === 'ojs' ? [U(t, 'sm', ['subscriptionManager'], 'Sue', 'Subscription')] : [])]});
    const saves = async (who) => {
        const o = {};
        await openSide(page, app, t, 'disableSubmissions'); o.disable = await save(page, 'disableSubmissions');
        await press(page, 'instructions'); await editorsReady(page); await typeBox(page, ed('detailsHelp'), `K1 details by ${who}`); o.guidance = await save(page, 'instructions');
        await press(page, 'metadata'); o.metadata = await save(page, 'metadata');
        await reload(page); await press(page, 'instructions'); await editorsReady(page); o.guidanceReloaded = await getBox(page, ed('detailsHelp'));
        await press(page, 'components'); o.buttons = (await page.locator('#components .header a, #components .actions a').allInnerTexts()).map((x) => flat(x));
        await page.locator('#components').getByRole('link', {name: 'Add a Component'}).click(); await idle(page);
        const f = page.locator('form#genreForm'); await f.waitFor({timeout: T}); await f.locator('input[name^="name"]').first().fill(`Component by ${who}`);
        await f.getByRole('button', {name: 'Save', exact: true}).click(); await f.waitFor({state: 'detached', timeout: T}); await idle(page); await sleep(600);
        await snap(page, `s-${who}-components`); o.added = await page.locator('#components tr.gridRow').filter({hasText: `Component by ${who}`}).count();
        return o;
    };
    await step('scratch admin as manager', async () => { await signIn(page, 'admin'); return saves('admin'); });
    for (const u of isOps ? ['mg'] : ['mg', 'ed', 'pe']) await step(`scratch ${u}`, async () => { await signIn(page, `${t}${u}`, {contextPath: t}); return {look: await look(t, `s-${u}`), saves: await saves(u)}; });
    for (const u of [...(isOps ? [] : ['rv']), ...(app.name === 'ojs' ? ['sm'] : [])]) await step(`scratch ${u}`, async () => { await signIn(page, `${t}${u}`, {contextPath: t}); return look(t, `s-${u}`); });
    await step('manager level without the permission', async () => {
        await signIn(page, `${t}cu`, {contextPath: t}); const r = await look(t, 's-cu'); r.follow = [];
        for (let i = 0; i < (r.edits || []).length; i++) { await go(page, app, `/index.php/${t}/en/about/submissions`); await page.locator('a.cmp_edit_link').nth(i).click(); await page.waitForLoadState('load'); await idle(page); r.follow.push([rel(page.url()), (await body(page)).slice(0, 200)]); await snap(page, `s-cu-4-edit-${i}`); }
        return r;
    });
    await step('admin without the manager role', async () => {
        await signIn(page, 'admin'); 
        const uid = kit.sql(app, "select user_id from users where username='admin'").trim();
        await go(page, app, `/index.php/${t}/en/management/settings/user/${uid}`);
        await page.locator('main tbody tr').first().waitFor({timeout: T}); await idle(page); await sleep(500);
        const rows = async () => (await page.locator('main tbody tr').allInnerTexts()).map((y) => flat(y, 160));
        const o = {before: await rows()};
        await page.locator('main tbody tr').filter({hasText: /manager/i}).filter({hasNot: page.locator('select[name="userGroupId"]')}).first().getByRole('button', {name: 'Remove Role'}).click(); await sleep(700);
        await page.getByRole('dialog').last().getByRole('button', {name: 'Remove Role'}).click(); await sleep(1500);
        await signIn(page, 'admin'); o.look = await look(t, 's-admin-no-role');
        o.groups = kit.sql(app, `select g.role_id, uug.date_end from user_user_groups uug join user_groups g on g.user_group_id=uug.user_group_id where uug.user_id=${uid} and g.context_id=(select ${app.contextTables.id} from ${app.contextTables.table} where path='${t}')`);
        o.saves = await saves('admin-no-role').catch((e) => e.message.slice(0, 200));
        return o;
    });
};

PARTS.save = async (app, page) => {
    const isOps = app.name === 'ops', t = tag('u58vk1s'); const dialogs = [];
    await app.api.createContext({tag: t, users: [U(t, 'mg', ['manager'], 'Mona', 'Manager')]});
    page.on('dialog', async (d) => { dialogs.push(`${d.type()}: ${d.message()}`); await d.accept().catch(() => {}); });
    const AG = ed('authorGuidelines'), DT = ed('detailsHelp');
    const PUB = {ojs: ['Enable for Publications', 'Enable for Galleys'], omp: ['Enable for Monographs', 'Enable for Chapters'], ops: ['Enable for Preprints', 'Enable for Galleys']}[app.name];
    const meta = (n) => page.locator('[id="metadata"]').getByRole('checkbox', {name: n, exact: true});
    const radio = (n) => page.locator('[id="metadata"]').getByRole('radio', {name: n, exact: true});
    const WANT = {kw: 'Require the author to suggest keywords before accepting their submission.', cat: 'Yes, add a categories field to the submission wizard.'};
    const read = async () => {
        await press(page, 'disableSubmissions'); const o = {disable: await page.locator('input[name="disableSubmissions"]').isChecked()};
        await press(page, 'instructions'); await editorsReady(page); o.guidelines = /K1UNSAVED/.test(await getBox(page, AG) || ''); o.details = /K1UNSAVED/.test(await getBox(page, DT) || '');
        await press(page, 'metadata'); o.keywords = await radio(WANT.kw).isChecked(); o.categories = await radio(WANT.cat).isChecked(); o.coverage = await meta('Enable coverage metadata').isChecked(); o.pub = [await meta(PUB[0]).isChecked(), await meta(PUB[1]).isChecked()];
        return o;
    };
    const change = async () => {
        await openSide(page, app, t, 'disableSubmissions'); await page.locator('input[name="disableSubmissions"]').check();
        await press(page, 'instructions'); await editorsReady(page); await typeBox(page, AG, ' K1UNSAVED', {replace: false}); await typeBox(page, DT, ' K1UNSAVED', {replace: false, leave: false}); // the caret stays in the last box
        await press(page, 'metadata'); await radio(WANT.kw).check(); await radio(WANT.cat).check(); await meta('Enable coverage metadata').check(); for (const p of PUB) await meta(p).check();
    };
    await signIn(page, `${t}mg`, {contextPath: t});
    await step('before', async () => { await openSide(page, app, t, null); return read(); });
    await step('sideTabs', async () => { await change(); await snap(page, '01-changed'); await press(page, 'components'); return read(); });
    await step('topTab', async () => { await change(); const o = {}; for (const id of isOps ? ['library', 'emails'] : ['review', 'library', 'emails']) { await press(page, id); await press(page, 'submission'); o[id] = await read(); } await snap(page, '02-after-top-tabs'); return o; });
    await step('sideMenu', async () => {
        await change(); const n0 = dialogs.length; const n = page.getByRole('navigation', {name: 'Site Navigation'}); const l = n.getByRole('link', {name: 'Distribution', exact: true}).first();
        if (!(await l.isVisible())) await n.getByRole('button', {name: 'Settings'}).first().click();
        await Promise.all([page.waitForURL(/distribution/, {timeout: T}), l.click()]); await idle(page); const s = await snap(page, '03-left');
        await openSide(page, app, t, null); return {asked: dialogs.slice(n0), notices: s.notices, after: await read()};
    });
    await step('reload', async () => { await change(); const n0 = dialogs.length; await reload(page); return {asked: dialogs.slice(n0), after: await read()}; });
    await step('back', async () => {
        // the page reached and left through the side menu, then the browser's Back; the page as Back shows it, its "Save", a reload
        await go(page, app, `/index.php/${t}/en/management/settings/distribution`); const n = page.getByRole('navigation', {name: 'Site Navigation'});
        const menu = async (label, re) => { const l = n.getByRole('link', {name: label, exact: true}).first(); if (!(await l.isVisible())) { await n.getByRole('button', {name: 'Settings'}).first().click(); await sleep(400); } await Promise.all([page.waitForURL(re, {timeout: T}), l.click()]); await idle(page); await sleep(900); };
        await menu('Workflow', /settings\/workflow/); await page.locator('input[name="disableSubmissions"]').check(); await press(page, 'instructions'); await editorsReady(page); await typeBox(page, AG, ' K1UNSAVED', {replace: false});
        await press(page, 'metadata'); await radio(WANT.kw).check(); await meta('Enable coverage metadata').check(); await page.evaluate(() => { window.__k1mark = 1; }); const n0 = dialogs.length; const o = {};
        await menu('Distribution', /settings\/distribution/); await page.goBack(); await idle(page); await sleep(1500); await snap(page, '03b-back'); o.at = await where(page); o.sameCopy = await page.evaluate(() => !!window.__k1mark); o.asked = dialogs.slice(n0); o.shown = await read();
        await press(page, 'disableSubmissions'); o.save = await save(page, 'disableSubmissions'); await reload(page); o.reloaded = await read();
        if (o.reloaded.disable) { await press(page, 'disableSubmissions'); await page.locator('input[name="disableSubmissions"]').uncheck(); await save(page, 'disableSubmissions'); } return o;
    });
    // each form saves its own fields alone, the other two holding unsaved changes
    await step('saveEach', async () => {
        const o = {}; await change(); await press(page, 'instructions'); await editorsReady(page); await snap(page, '04-guidance-before-save');
        o.guidance = await save(page, 'instructions'); await snap(page, '05-guidance-saved'); o.guidanceSame = await read(); await reload(page); o.guidanceReloaded = await read();
        await change(); o.metadata = await save(page, 'metadata'); await snap(page, '06-metadata-saved'); o.metadataSame = await read(); await reload(page); o.metadataReloaded = await read();
        await openSide(page, app, t, 'disableSubmissions'); await page.locator('input[name="disableSubmissions"]').check(); await press(page, 'instructions'); await editorsReady(page); await typeBox(page, ed('reviewHelp'), 'K1 never saved'); await press(page, 'disableSubmissions');
        o.disable = await save(page, 'disableSubmissions'); await snap(page, '07-disable-saved'); await reload(page); o.disableReloaded = await read(); await press(page, 'instructions'); await editorsReady(page); o.reviewBox = flat(await getBox(page, ed('reviewHelp')), 120);
        return o;
    });
    facts.dialogs = dialogs; record('facts-save', facts);
};

// Rule 2b after the browser's Back, in three browsers: the kit's Chromium shell, a full Chromium that may keep a left page whole
// (Playwright switches that off by default), Firefox. What the page shows, what its "Save" sends, what a reload shows.
PARTS.back = async (app, page) => {
    const t = tag('u58vk1b'), pw = require('@playwright/test');
    await app.api.createContext({tag: t, users: [U(t, 'mg', ['manager'], 'Mona', 'Manager')]});
    const KW = 'Require the author to suggest keywords before accepting their submission.';
    const drive = async (p, k) => {
        const o = {}, asked = []; p.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message()}`); await d.accept().catch(() => {}); });
        const box = p.locator('input[name="disableSubmissions"]'), cov = p.locator('[id="metadata"]').getByRole('checkbox', {name: 'Enable coverage metadata', exact: true}), kw = p.locator('[id="metadata"]').getByRole('radio', {name: KW, exact: true});
        const read = async () => { await press(p, 'disableSubmissions'); const r = {disable: await box.isChecked()}; await press(p, 'instructions'); await editorsReady(p); r.text = /K1UNSAVED/.test(await getBox(p, ed('detailsHelp')) || ''); await press(p, 'metadata'); r.coverage = await cov.isChecked(); r.coverageChoices = await p.locator('[id="metadata"]').getByText('Do not request coverage information from the author during submission.').count(); r.keywords = await kw.isChecked(); return r; };
        const n = p.getByRole('navigation', {name: 'Site Navigation'});
        const menu = async (label, re) => { const l = n.getByRole('link', {name: label, exact: true}).first(); if (!(await l.isVisible())) { await n.getByRole('button', {name: 'Settings'}).first().click(); await sleep(400); } await Promise.all([p.waitForURL(re, {timeout: T}), l.click()]); await idle(p); await sleep(900); };
        await signIn(p, `${t}mg`, {contextPath: t}); await go(p, app, `/index.php/${t}/en/management/settings/distribution`); await menu('Workflow', /settings\/workflow/); await p.evaluate(() => { window.__k1mark = 1; });
        if (k.endsWith('tabs')) { await press(p, 'metadata'); await cov.check(); await kw.check(); await press(p, 'instructions'); await editorsReady(p); await typeBox(p, ed('detailsHelp'), ' K1UNSAVED', {replace: false}); await press(p, 'disableSubmissions'); }
        await box.check(); await menu('Distribution', /settings\/distribution/); await p.goBack(); await idle(p); await sleep(1500); await snap(p, `${k}-1-back`); o.same = await p.evaluate(() => !!window.__k1mark); o.at = await where(p); o.asked = asked; o.boxAtOnce = await box.isChecked();
        o.shown = await read(); await press(p, 'disableSubmissions'); o.save = await save(p, 'disableSubmissions'); await snap(p, `${k}-2-saved`); o.boxAfterSave = await box.isChecked();
        if (k.endsWith('tabs')) { await press(p, 'metadata'); o.saveMeta = await save(p, 'metadata'); }
        await reload(p); await snap(p, `${k}-3-reloaded`); o.reloaded = await read(); o.open = /Make a new submission/.test((await subs(p, app, t, `${k}-4-submissions`)).notice || '');
        // leave the settings as they were for the next browser
        await openSide(p, app, t, 'disableSubmissions'); if (await box.isChecked()) { await box.uncheck(); await save(p, 'disableSubmissions'); } await press(p, 'metadata'); if (await cov.isChecked()) await cov.uncheck(); await p.locator('[id="metadata"]').getByRole('radio', {name: 'Ask the author to suggest keywords during submission.', exact: true}).check(); await save(p, 'metadata');
        return o;
    };
    await step('shell', () => drive(page, 'shell')); await step('shellTabs', () => drive(page, 'shell-tabs'));
    for (const [k, type, opts] of [['chromium', pw.chromium, {channel: 'chromium', ignoreDefaultArgs: ['--disable-back-forward-cache']}], ['firefox', pw.firefox, {}]]) for (const v of ['', '-tabs']) await step(k + v, async () => {
        const b = await type.launch(opts); try { const c = await b.newContext({baseURL: app.baseURL, viewport: {width: 1280, height: 900}}); return {version: b.version(), ...(await drive(await c.newPage(), k + v))}; } finally { await b.close(); }
    });
};

PARTS.lang = async (app, page) => {
    const t = tag('u58vk1f'); const {JournalLanguagesTab} = lib('LanguagesPages.js');
    await app.api.createContext({tag: t, context: {supportedLocales: ['en', 'fr_CA']}, users: [U(t, 'mg', ['manager'], 'Mona', 'Manager'), U(t, 'au', ['author'], 'Ada', 'Author')]});
    await signIn(page, `${t}mg`, {contextPath: t});
    const comp = async (name) => {
        await press(page, 'components'); await page.locator('#components').getByRole('link', {name: 'Add a Component'}).click(); await idle(page);
        const f = page.locator('form#genreForm'); await f.waitFor({timeout: T}); await sleep(700);
        const boxes = () => f.locator('input[name^="name"]').evaluateAll((els) => els.map((e) => ({name: e.name, shown: !!e.offsetParent, focused: e === document.activeElement})));
        const o = {open: await boxes()}; await f.locator('input[name="name[en]"]').focus(); await sleep(600); o.focused = await boxes(); await snap(page, name);
        await f.locator('input[name^="key"], input[name="key"]').first().focus().catch(() => {}); await sleep(600); o.elsewhere = await boxes();
        await f.getByRole('link', {name: 'Cancel', exact: true}).click(); await f.waitFor({state: 'detached', timeout: T}).catch(() => {}); await sleep(500); return o;
    };
    await step('one', async () => { await openSide(page, app, t, 'instructions'); await snap(page, '01-one-language'); const o = {foot: await formFoot(page, 'instructions'), fields: (await guidance(page)).map((f) => [f.label, Object.keys(f.content), f.langs])}; o.component = await comp('02-one-component'); return o; });
    await step('tick', async () => { const l = new JournalLanguagesTab(page, t, {locale: 'en'}); await l.goto(); await snap(page, '03-languages-before'); const o = {before: flat(await page.locator('#languageGridContainer').innerText()), ticked: await page.locator('#languageGridContainer input:checked').evaluateAll((els) => els.map((e) => e.id))}; const r = await l.pressWebsite('fr_CA', 'formLocale').catch(async (e) => ({error: e.message.slice(0, 300), ids: await page.locator('#languageGridContainer input').evaluateAll((els) => els.map((x) => x.id))})); await idle(page); await snap(page, '04-languages-after'); o.press = r.error ? r : [r.response && r.response.status(), r.alerts]; o.tickedAfter = await page.locator('#languageGridContainer input:checked').evaluateAll((els) => els.map((e) => e.id)); return o; });
    await step('two', async () => {
        await openSide(page, app, t, 'instructions'); const o = {foot: await formFoot(page, 'instructions')}; const shown = () => page.locator('[id="instructions"] iframe').evaluateAll((els) => els.filter((e) => e.offsetParent && e.getClientRects().length).map((e) => e.id.replace('submissionGuidanceSettings-', '').replace('-control', '').replace('_ifr', '')));
        o.shownBefore = await shown(); await snap(page, '05-two-before'); o.fields = (await guidance(page)).map((f) => ({label: f.label, langs: f.langs, en: flat(f.content.en, 160), fr: flat(f.content.fr_CA, 400)}));
        const b = page.locator('[id="instructions"] .pkpFormLocales button').filter({hasText: /French|Fran/}).first(); await loc(page, 'Author Guidance: the language button', b); await b.click(); await sleep(800); o.shownAfter = await shown(); await snap(page, '06-two-french-shown');
        for (const f of BOXES) if (await page.locator(`[id="${ed(f)}"]`).count()) { await typeBox(page, ed(f), `K1 ${f} text english`); await typeBox(page, ed(f, 'fr_CA'), `K1 ${f} text french`); }
        o.langsTyped = (await fieldsOf(page, 'instructions')).map((f) => [f.label, f.langs]);
        if (process.env.KEEP_DEFAULTS) return o; o.save = await save(page, 'instructions'); await snap(page, '07-two-saved'); await reload(page); await editorsReady(page); o.reloaded = (await guidance(page)).map((f) => [f.label, flat(f.content.en, 60), flat(f.content.fr_CA, 60)]); o.component = await comp('08-two-component'); return o;
    });
    await step('pages', async () => { await signOut(page); const en = await subs(page, app, t, '09-submissions-en'), fr = await subs(page, app, t, '10-submissions-fr', 'fr_CA'); return {en: [en.headings, en.text.match(/K1 \w+ text \w+/g)], fr: [fr.headings, fr.text.match(/K1 \w+ text \w+/g)]}; });
    // A14: the page in French
    await step('french', async () => {
        await signIn(page, `${t}mg`, {contextPath: t}); await go(page, app, `/index.php/${t}/fr_CA/management/settings/workflow`); await sleep(900); const o = {where: await where(page), disable: await fieldsOf(page, 'disableSubmissions'), raw: {}};
        await snap(page, '11-french-disable'); for (const id of SIDE.slice(0, 3)) { await press(page, id); o.raw[id] = (await rawKeys(page, {scope: `[id="${id}"]`}).catch((e) => [e.message.slice(0, 100)])).map((k) => k.key || k); if (id === 'instructions') { await editorsReady(page); await snap(page, '12-french-guidance'); o.labels = (await fieldsOf(page, 'instructions')).map((f) => [f.label, f.help]); } }
        await go(page, app, `/index.php/${t}/en/dashboard`); return o;
    });
    // OPS1, A11: French defaults as they arrive, on the form, the French page and the French start form; the links' address on a second server
    const d = tag('u58vk1g');
    await app.api.createContext({tag: d, context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, users: [U(d, 'mg', ['manager'], 'Mona', 'Manager'), U(d, 'au', ['author'], 'Ada', 'Author')]});
    await step('frenchDefaults', async () => {
        const o = {}; await signIn(page, `${d}mg`, {contextPath: d}); await openSide(page, app, d, 'instructions'); await page.locator('[id="instructions"] .pkpFormLocales button').filter({hasText: /French|Fran/}).first().click(); await sleep(700); await snap(page, '13-defaults-form');
        o.form = (await guidance(page)).map((f) => ({label: f.label, fr: flat(f.content.fr_CA, 500)})); await signOut(page); o.page = await subs(page, app, d, '14-defaults-page-fr', 'fr_CA');
        await signIn(page, `${d}au`, {contextPath: d}); await go(page, app, `/index.php/${d}/fr_CA/submission`); o.start = await startForm(page, '15-defaults-start-fr'); await go(page, app, `/index.php/${d}/en/submission`); o.startEn = (await startForm(page, '16-start-en')).links; return o;
    });
    await step('secondAddress', async () => {
        const v = app.variant('validation'), o = {address: v}; const b = await launch(app); const p = b.page;
        try { await signIn(p, `${d}au`, {contextPath: d, origin: v}); await p.goto(`${v}/index.php/${d}/en/submission`); await idle(p); o.start = await startForm(p, '17-start-second-address'); const l = p.locator('main').getByRole('link', {name: 'Author Guidelines', exact: true}).first(); await l.click(); await p.waitForLoadState('load'); await idle(p); o.landed = p.url(); await p.goto(`${v}/index.php/${d}/en/about/submissions`); await idle(p); o.pageLinks = await p.locator('.page_submissions .checklist a, .submission_checklist a').evaluateAll((els) => els.map((a) => a.href)); } finally { await b.close(); }
        await signIn(page, 'manager.maya'); await openSide(page, app, app.contextPath, 'instructions'); o.publicknowledge = ((await getBox(page, ed('beginSubmissionHelp'))) || '').match(/href="[^"]+"/g); return o;
    });
};

PARTS.closed = async (app, page) => {
    const isOps = app.name === 'ops', isOjs = app.name === 'ojs', t = tag('u58vk1c');
    const block = isOps ? {} : {plugins: {makesubmissionblockplugin: {enabled: true}}, sidebar: ['makesubmissionblockplugin']};
    const people = [['mg', ['manager'], 'Mona', 'Manager'], ['se', ['sectionEditor'], 'Sam', 'Subeditor'], ['as', [isOps ? 'editorialBoardMember' : 'copyeditor'], 'Asa', 'Assistant'], ['au', ['author'], 'Ada', 'Author'], ['rd', ['reader'], 'Rita', 'Reader'], ['r2', ['reader'], 'Rob', 'Reader'], ['r3', ['reader'], 'Rhea', 'Reader'],
        ...(isOps ? [] : [['rv', ['externalReviewer'], 'Rex', 'Reviewer'], ['ed', ['editor'], 'Eve', 'Editor']]), ['ra', ['reader', 'author'], 'Ray', 'Both']];
    await app.api.createContext({tag: t, users: people.map(([s, r, g, f]) => U(t, s, r, g, f)), ...block});
    const draft = (await app.api.createSubmission({tag: `${t}d`, context: t, submitter: `${t}au`, title: 'K1 draft begun before', submitted: false, ...(isOps ? {} : {files: [{file: 'article.pdf'}]})})).submissionId;
    const menus = async (k) => { const o = {}; for (const [s] of people) { if (['r2', 'r3'].includes(s)) continue; await signIn(page, `${t}${s}`, {contextPath: t}); const d = await dash(page, app, t, `${k}-${s}`, s === 'rd' ? 'user/profile' : 'dashboard'); o[s] = [d.nav.starts, d.url, d.error, d.nav.groups ? d.nav.groups[0] : d.nav.text]; } return o; };
    const sections = async (k) => { await go(page, app, `/index.php/${t}/en/management/settings/context`); await press(page, 'sections'); await snap(page, k); return flat(await page.locator('[id="sections"]').innerText(), 500); };
    const visitor = async (k) => { await signOut(page); const o = {subs: (await subs(page, app, t, `${k}-visitor-submissions`)).notice}; await go(page, app, `/index.php/${t}/en`); await snap(page, `${k}-visitor-home`); const b = page.locator('.block_make_submission a').first(); o.block = await b.count(); if (o.block) { o.text = await b.innerText(); await b.click(); await page.waitForLoadState('load'); o.landed = rel(page.url()); o.h1 = await page.locator('h1').allInnerTexts(); } return o; };
    const press1 = async (u, k) => { // the Reader's own entry
        await signIn(page, `${t}${u}`, {contextPath: t}); const d = await dash(page, app, t, `${k}-menu`, 'user/profile'); const l = page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('link', {name: 'New Submission', exact: true}).or(page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('treeitem', {name: 'New Submission', exact: true})).first();
        const o = {menu: d.nav.starts, n: await l.count()}; if (o.n) { await l.click(); await page.waitForURL(/submission/, {timeout: T}).catch(() => {}); await idle(page); o.form = await startForm(page, `${k}-pressed`); o.roles = kit.sql(app, `select g.role_id from user_user_groups uug join user_groups g on g.user_group_id=uug.user_group_id join users u on u.user_id=uug.user_id where u.username='${t}${u}'`); o.menuAfter = (await dash(page, app, t, `${k}-menu-after`, 'user/profile')).nav.starts; } return o;
    };
    await step('openMenus', () => menus('01-open'));
    await step('openVisitor', () => visitor('02-open'));
    await step('openReaderPress', () => press1('r2', '03-open-reader'));
    await step('disable', async () => {
        await signIn(page, `${t}mg`, {contextPath: t}); const o = {sections: await sections('04-sections-open')}; await openSide(page, app, t, 'disableSubmissions'); o.before = await page.locator('input[name="disableSubmissions"]').isChecked(); o.navBefore = (await nav(page)).starts;
        await page.locator('input[name="disableSubmissions"]').check(); o.save = await save(page, 'disableSubmissions'); await snap(page, '05-same-page'); o.navSame = (await nav(page)).starts; o.noticeSame = await page.locator('main').getByText(CLOSED).count();
        await reload(page); o.navReload = (await nav(page)).starts; o.noticeReload = await page.locator('main').getByText(CLOSED).count(); await snap(page, '06-reloaded'); return o;
    });
    await step('closedMenus', () => menus('07-closed'));
    await step('closedReaderPress', () => press1('r3', '08-closed-reader'));
    await step('closedScreens', async () => {
        const o = {start: {}, subs: {}}; for (const s of ['mg', 'au', 'se']) { await signIn(page, `${t}${s}`, {contextPath: t}); await go(page, app, `/index.php/${t}/en/submission`); const f = await startForm(page, `09-start-${s}`); o.start[s] = [f.h1, f.begin, f.text]; o.subs[s] = (await subs(page, app, t, `10-submissions-${s}`)).notice; }
        await signIn(page, `${t}rd`, {contextPath: t}); o.subs.rd = (await subs(page, app, t, '10-submissions-rd')).notice; o.visitor = await visitor('11-closed'); return o;
    });
    await step('closedNotices', async () => {
        await signIn(page, `${t}mg`, {contextPath: t}); const o = {}; for (const s of ['context', 'website', 'workflow', 'distribution', 'access']) { await go(page, app, `/index.php/${t}/en/management/settings/${s}`); await sleep(700); await snap(page, `12-notice-${s}`); o[s] = await page.evaluate(() => { const n = [...document.querySelectorAll('main .pkpNotification, main [class*="otification"]')].find((e) => /not accepting/.test(e.innerText)); const tl = document.querySelector('main [role="tablist"]'); return n ? {text: n.innerText.trim(), aboveTabs: !!(n.compareDocumentPosition(tl) & 4), links: [...n.querySelectorAll('a')].map((a) => a.href)} : null; }); }
        o.sections = await sections('13-sections-closed'); return o;
    });
    await step('finishDraft', async () => {
        await signIn(page, `${t}au`, {contextPath: t}); await openWizard(page, app, t, draft); const o = {opened: await curStep(page), rail: await railAll(page)}; await snap(page, '14-draft');
        if (isOps) { const W = require(path.join(LINE, 'apps/ops/playwright/pages/SubmissionWizardPages.js')); await W.completeAndSubmitDraft(page, {galley: true}); }
        else { await toStep(page, /Review$/); await idle(page); for (const b of await page.locator('main input[type=checkbox]:visible').all()) await b.check(); const s = page.getByRole('button', {name: 'Submit', exact: true}); for (const t0 = Date.now(); Date.now() - t0 < T && !(await s.isEnabled().catch(() => false));) await sleep(300); await snap(page, '15-draft-review'); await s.click(); await page.getByRole('dialog').getByRole('button', {name: 'Submit', exact: true}).click({timeout: T}); await page.getByRole('heading', {name: 'Submission complete'}).waitFor({timeout: T}); }
        await idle(page); await snap(page, '16-draft-submitted'); o.h1 = await page.locator('h1').allInnerTexts(); o.text = (await body(page)).slice(0, 200); o.progress = kit.sql(app, `select submission_progress, date_submitted is not null from submissions where submission_id=${draft}`); return o;
    });
    await step('enable', async () => {
        await signIn(page, `${t}mg`, {contextPath: t}); await openSide(page, app, t, 'disableSubmissions'); const o = {}; await page.locator('input[name="disableSubmissions"]').uncheck(); o.save = await save(page, 'disableSubmissions'); await snap(page, '17-same-page'); o.navSame = (await nav(page)).starts; o.noticeSame = await page.locator('main').getByText(CLOSED).count(); await reload(page); o.navReload = (await nav(page)).starts; o.noticeReload = await page.locator('main').getByText(CLOSED).count(); return o;
    });
    await step('reopenedMenus', () => menus('18-again'));
    await step('reopened', async () => { await signIn(page, `${t}au`, {contextPath: t}); await go(page, app, `/index.php/${t}/en/submission`); const f = await startForm(page, '19-start'); return {begin: f.begin, subs: (await subs(page, app, t, '20-submissions')).notice}; });
};

PARTS.guide = async (app, page) => {
    const isOps = app.name === 'ops', t = tag('u58vk1a'), sug = isOps ? {} : {review: {reviewerSuggestionEnabled: true}};
    const files = isOps ? {} : {files: [{file: 'article.pdf'}]};
    await app.api.createContext({tag: t, ...sug, users: [U(t, 'mg', ['manager'], 'Mona', 'Manager'), U(t, 'au', ['author'], 'Ada', 'Author')]});
    const mk = async (c, n) => (await app.api.createSubmission({tag: `${c}${n}`, context: c, submitter: `${c}au`, title: `K1 draft ${n}`, submitted: false, ...files})).submissionId;
    const draft = await mk(t, 'd1');
    const b2 = await launch(app), au = b2.page; const mgr = page;
    await signIn(au, `${t}au`, {contextPath: t}); await signIn(mgr, `${t}mg`, {contextPath: t});
    const roleOptions = async (stepName) => {
        if (!/Contributors$/.test(stepName || '')) return null;
        const e = au.locator('main').getByRole('listitem').getByRole('button', {name: 'Edit', exact: true}).first(); if (!(await e.count())) return {contributor: 'no Edit'};
        await e.click(); const m = au.getByRole('dialog').filter({has: au.locator('[id^="contributor-givenName"]')}).last(); await m.locator('[id^="contributor-givenName"]').first().waitFor({timeout: T}); await sleep(900); await snap(au, '05-contributor-window');
        const roles = await m.locator('input[type=radio], select[name="userGroupId"] option').evaluateAll((els) => els.map((x) => (x.closest('label') || x).innerText.trim())); await m.getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {}); await sleep(1000); return {contributorRoles: roles};
    };
    await step('defaults', async () => {
        await go(au, app, `/index.php/${t}/en/submission`); const o = {start: await startForm(au, '01-start-defaults')};
        for (const n of ['Submission Guidelines', 'Author Guidelines']) { await go(au, app, `/index.php/${t}/en/submission`); await sleep(600); const l = au.locator('main').getByRole('link', {name: n, exact: true}).first(); const pop = au.context().waitForEvent('page', {timeout: 5000}).catch(() => null); await l.click(); const p = (await pop) || au; await p.waitForLoadState('load'); await idle(p); o[n] = {newTab: p !== au, url: rel(p.url()), h1: await p.locator('h1').allInnerTexts()}; if (p !== au) await p.close(); }
        await openWizard(au, app, t, draft); o.openedOn = await curStep(au); o.steps = await walk(au, '02-wizard-defaults', roleOptions); return o;
    });
    await step('authorRoles', async () => { const rt = await rolesTab(mgr, app, t); await snap(mgr, '06-roles'); const o = {}; for (const n of await rt.rowNames()) o[n] = flat(await rt.level(n).first().innerText().catch(() => null)); return o; });
    // the author stands on "Upload Files" and, in a second tab, on the start form, while the manager saves
    const start = await au.context().newPage();
    await step('openFirst', async () => { await openWizard(au, app, t, draft); const s = await toStep(au, /Upload Files$/); const a = await stepRead(au, '07-open-upload'); await go(start, app, `/index.php/${t}/en/submission`); const f = await startForm(start, '08-open-start'); return {s, text: a.text, start: f.text.slice(0, 300)}; });
    await step('typed', async () => { await openSide(mgr, app, t, 'instructions'); const o = {typed: []}; for (const f of BOXES) if (await mgr.locator(`[id="${ed(f)}"]`).count()) { await typeBox(mgr, ed(f), `K1 ${f} text custom`); o.typed.push(f); } o.save = await save(mgr, 'instructions'); await snap(mgr, '09-typed-saved'); await reload(mgr); await editorsReady(mgr); o.reloaded = (await guidance(mgr)).map((f) => [f.label, f.content.en]); return o; });
    await step('openStays', async () => {
        const o = {}; o.startSame = (await startForm(start, '10-start-same')).text.match(/K1 \w+ text \w+/g); o.upload = await stepRead(au, '11-upload-same'); await cont(au); o.contributors = await stepRead(au, '12-contributors-no-reload');
        await railTo(au, 'Upload Files'); o.back = await stepRead(au, '13-upload-back'); await railTo(au, 'Details'); o.details = await stepRead(au, '14-details-no-reload'); await railTo(au, 'Upload Files');
        await reload(au); await au.locator('.pkpSteps').first().waitFor({timeout: T}); await sleep(1200); o.reloadedOn = await curStep(au); o.steps = await walk(au, '15-reloaded');
        await start.reload(); await idle(start); const f = await startForm(start, '16-start-reloaded'); o.startReloaded = [f.text.match(/K1 \w+ text \w+/g), f.boxes, f.legends]; o.subs = await subs(au, app, t, '17-submissions-custom'); return o;
    });
    await step('reloadOnContributors', async () => { await openWizard(au, app, t, draft); await toStep(au, /Contributors$/); const b = await curStep(au); await reload(au); await sleep(800); return [b, await curStep(au)]; });
    await step('emptied', async () => {
        const o = {}; await openSide(mgr, app, t, 'instructions'); for (const f of BOXES) if (await mgr.locator(`[id="${ed(f)}"]`).count()) await typeBox(mgr, ed(f), ''); o.save = await save(mgr, 'instructions'); await reload(mgr); await editorsReady(mgr); await snap(mgr, '18-emptied'); o.reloaded = (await guidance(mgr)).map((f) => [f.label, f.content.en]);
        await go(au, app, `/index.php/${t}/en/submission`); const f = await startForm(au, '19-start-empty'); o.start = [f.legends, f.boxes, f.text]; o.subs = await subs(au, app, t, '20-submissions-empty'); await openWizard(au, app, t, draft); o.steps = await walk(au, '21-wizard-empty'); return o;
    });
    // the other end of "emptied": one box only, the copyright notice back on, its confirmation back
    await step('copyrightAlone', async () => { const o = {}; await openSide(mgr, app, t, 'instructions'); await typeBox(mgr, ed('copyrightNotice'), 'K1 copyrightNotice text again'); o.save = (await save(mgr, 'instructions')).status; await openWizard(au, app, t, draft); await toStep(au, /Review$/); o.review = await stepRead(au, '22-review-copyright'); o.subs = (await subs(au, app, t, '23-submissions-copyright')).headings; return o; });
    await b2.close();
};

PARTS.roles = async (app, page) => {
    const isOps = app.name === 'ops', t = tag('u58vk1r');
    const two = isOps ? ['manager', 'coord'] : ['manager', 'editor'];
    await app.api.createContext({tag: t, customRoles: [{key: 'coord', name: 'K1 Coordinator', abbrev: 'K1C', level: 'manager'}], users: [U(t, 'mg', ['manager'], 'Mona', 'Manager'), U(t, 'm2', two, 'Max', 'Manager'), U(t, 'cu', ['coord'], 'Cleo', 'Coordinator'), ...(isOps ? [] : [U(t, 'ed', ['editor'], 'Eve', 'Editor'), U(t, 'pe', ['productionEditor'], 'Pat', 'Production')])]});
    const names = isOps ? ['Preprint Server manager', 'K1 Coordinator'] : [app.name === 'ojs' ? 'Journal manager' : 'Press manager', app.name === 'ojs' ? 'Journal editor' : 'Press editor', 'Production editor', 'K1 Coordinator'];
    const readAll = async (k) => { const o = {}; for (const n of names) { const rt = await rolesTab(page, app, t); const [r] = await readRole(page, rt, n, `${k}-${n}`); o[n] = r.permit; } return o; };
    const set = async (n, on, k) => { const rt = await rolesTab(page, app, t); const w = await rt.openEdit(n); const b = w.form.locator('input[name="permitSettings"]'); await b.setChecked(on); const r = await w.save(); await snap(page, `${k}-saved`); const rt2 = await rolesTab(page, app, t); const [x] = await readRole(page, rt2, n, `${k}-read`); return {status: r.status(), after: x.permit}; };
    const see = async (u, k) => { await signIn(page, `${t}${u}`, {contextPath: t}); const d = await dash(page, app, t, `${k}-menu`); const s = await go(page, app, wfUrl(t)); const o = {settingsGroup: d.nav.settings, typed: [s, rel(page.url()), (await where(page)).sideAll, (await body(page)).slice(0, 160)]}; await snap(page, `${k}-typed`); const e = (await subs(page, app, t, `${k}-submissions`)).edits; o.edits = e; if (e && e.length) { await page.locator('a.cmp_edit_link').first().click(); await page.waitForLoadState('load'); await idle(page); o.edit = [rel(page.url()), (await body(page)).slice(0, 160)]; await snap(page, `${k}-edit`); } return o; };
    await signIn(page, `${t}mg`, {contextPath: t});
    await step('oneRoleManager', () => readAll('01-mg'));
    await step('createWindow', async () => {
        const rt = await rolesTab(page, app, t); const w = await rt.openCreate(); const o = {levels: await w.levelOptions(), first: [await w.levelLabel(), await w.form.locator('input[name="permitSettings"]').evaluateAll((e) => e.map((x) => [x.checked, x.disabled, !!x.offsetParent]))]};
        const lv = o.levels.find((x) => /manager/i.test(x)); await w.chooseLevel(lv); const b = w.form.locator('input[name="permitSettings"]'); o.manager = [lv, await b.isChecked(), await b.isDisabled()]; await snap(page, '02-create-window');
        await w.nameBox().fill('K1 Made'); await w.abbrevBox().fill('K1M'); const r = await w.save(); o.saved = r.status(); const rt2 = await rolesTab(page, app, t); const [x] = await readRole(page, rt2, 'K1 Made', '03-made'); o.after = [x.level, x.permit]; return o;
    });
    await step('customBefore', () => see('cu', '04-custom-off'));
    await step('tickCustom', async () => { await signIn(page, `${t}mg`, {contextPath: t}); return set('K1 Coordinator', true, '05-custom-on'); });
    await step('customAfter', () => see('cu', '06-custom-on'));
    await step('twoRoleManager', async () => { await signIn(page, `${t}m2`, {contextPath: t}); return readAll('07-m2'); });
    if (!isOps) { await step('untickEditor', () => set(names[1], false, '08-editor-off')); await step('editorAfter', () => see('ed', '09-editor-off')); await step('productionEditorControl', () => see('pe', '10-pe-on')); }
    else { await step('untickCustom', () => set('K1 Coordinator', false, '08-custom-off')); await step('customOffAgain', () => see('cu', '09-custom-off')); }
    await step('twoRoleManagerThen', async () => { await signIn(page, `${t}m2`, {contextPath: t}); return readAll('11-m2'); });
    await step('okInOwnWindow', async () => { await signIn(page, `${t}mg`, {contextPath: t}); const rt = await rolesTab(page, app, t); const w = await rt.openEdit(names[0]); const r = await w.save().catch((e) => ({status: () => e.message.slice(0, 120)})); await snap(page, '12-own-ok'); return {status: r.status(), see: await see('mg', '13-own-after')}; });
};

// ── extra ──
PARTS.extra = async (app, page) => {
    const t = tag('u58vk1x'), isOmp = app.name === 'omp';
    await app.api.createContext({tag: t, users: [U(t, 'mg', ['manager'], 'Mona', 'Manager'), U(t, 'au', ['author'], 'Ann', 'Author'), {username: 'admin', roles: ['reader']}],
        [isOmp ? 'series' : 'sections']: [{title: 'K1 Closed', ...(isOmp ? {path: 'k1closed'} : {abbrev: 'K1C'}), ...(app.name === 'ops' ? {wordCount: 0} : {}), ...(isOmp ? {isInactive: true} : {editorRestricted: true})}]});
    await step('long', async () => { // "no length limit"
        await signIn(page, `${t}mg`, {contextPath: t}); await openSide(page, app, t, 'instructions');
        const text = 'K1 long text. '.repeat(3000).trim();
        await typeBox(page, ed('uploadFilesHelp'), ''); await page.frameLocator(`[id="${ed('uploadFilesHelp')}_ifr"]`).locator('body').click(); await page.keyboard.insertText(text); await page.locator('h1').first().click(); await sleep(400);
        const r = {typed: text.length, save: await save(page, 'instructions')};
        await reload(page); await press(page, 'instructions'); await editorsReady(page); r.kept = flat((await getBox(page, ed('uploadFilesHelp'))).replace(/<[^>]+>/g, ''), 1e6).length; await snap(page, 'long'); return r;
    });
    await step('visitor', async () => { // the notice line's links, signed out; the only section closed to authors
        await signOut(page); const r = {page: await subs(page, app, t, 'visitor-submissions')}; r.page.text = flat(r.page.text, 300);
        const n = await page.locator('.page_submissions .cmp_notification a').allInnerTexts(); r.links = {};
        for (const [i, l] of n.entries()) { await go(page, app, `/index.php/${t}/en/about/submissions`); await page.locator('.page_submissions .cmp_notification a').nth(i).click(); await page.waitForLoadState('load'); await idle(page); r.links[l] = [rel(page.url()), await page.locator('h1').allInnerTexts()]; await snap(page, `visitor-link-${i}`); }
        await signIn(page, `${t}au`, {contextPath: t}); r.author = (await subs(page, app, t, 'author-submissions')).notice; return r;
    });
    await step('visitorOpen', async () => { // the seeded journal, read only: the signed-out notice's links
        await signOut(page); const r = {notice: (await subs(page, app, app.contextPath, 'open-submissions')).notice, links: {}}; const l = page.locator('.page_submissions .cmp_notification a');
        for (const [i, x] of (await l.allInnerTexts()).entries()) { await go(page, app, `/index.php/${app.contextPath}/en/about/submissions`); await l.nth(i).click(); await page.waitForLoadState('load'); await idle(page); r.links[x] = [rel(page.url()), await page.locator('h1').allInnerTexts()]; await snap(page, `open-link-${i}`); }
        return r;
    });
    await step('adminReader', async () => { // the Site Administrator holding Reader alone: the side menu, the typed address, and {OJS} the saves, since OJS alone lets them in
        await signIn(page, 'admin'); const uid = kit.sql(app, "select user_id from users where username='admin'").trim();
        await go(page, app, `/index.php/${t}/en/management/settings/user/${uid}`); await page.locator('main tbody tr').first().waitFor({timeout: T}); await idle(page); await sleep(500);
        await page.locator('main tbody tr').filter({hasText: /manager/i}).filter({hasNot: page.locator('select[name="userGroupId"]')}).first().getByRole('button', {name: 'Remove Role'}).click(); await sleep(700);
        await page.getByRole('dialog').last().getByRole('button', {name: 'Remove Role'}).click(); await sleep(1500);
        await signIn(page, 'admin'); const r = {windows: []}; const d = page.getByRole('dialog', {name: 'Error'});
        await page.addLocatorHandler(d, async () => { r.windows.push(flat(await d.innerText().catch(() => ''))); await d.getByRole('button', {name: 'OK', exact: true}).click(); });
        await go(page, app, `/index.php/${t}/en/user/profile`); await sleep(800); { const w = await okError(page); if (w) r.windows.push(w); } r.menu = await nav(page); await snap(page, 'admin-reader-menu', r.menu);
        if (app.name !== 'ojs') { await go(page, app, wfUrl(t)); await sleep(600); r.typed = [rel(page.url()), (await body(page)).slice(-120)]; await snap(page, 'admin-reader-typed'); return r; }
        await openSide(page, app, t, 'disableSubmissions'); await page.locator('#disableSubmissions input[type=checkbox]').check(); r.disable = await save(page, 'disableSubmissions'); await snap(page, 'admin-reader-disable');
        await press(page, 'instructions'); await editorsReady(page); await typeBox(page, ed('detailsHelp'), 'K1 details by admin'); r.guidance = await save(page, 'instructions');
        await press(page, 'metadata'); r.metadata = await save(page, 'metadata');
        await go(page, app, `/index.php/${t}/en/user/profile`); await openSide(page, app, t, 'disableSubmissions'); r.kept = {disable: await page.locator('#disableSubmissions input[type=checkbox]').isChecked()};
        await press(page, 'instructions'); await editorsReady(page); r.kept.details = await getBox(page, ed('detailsHelp'));
        await press(page, 'components'); await page.locator('#components').getByRole('link', {name: 'Add a Component'}).click(); await idle(page);
        const f = page.locator('form#genreForm'); await f.waitFor({timeout: T}); await f.locator('input[name^="name"]').first().fill('Component by admin'); await f.getByRole('button', {name: 'Save', exact: true}).click(); await f.waitFor({state: 'detached', timeout: T}); await idle(page); await sleep(600);
        r.added = await page.locator('#components tr.gridRow').filter({hasText: 'Component by admin'}).count(); await snap(page, 'admin-reader-components'); return r;
    });
};

kit.forEachApp(async (app) => {
    if (!PARTS[PART]) throw new Error(`PART= one of ${Object.keys(PARTS).join(', ')}`);
    appName = app.name;
    await take();
    const {page, close} = await launch(app);
    try { await PARTS[PART](app, page); } catch (e) { facts.failed.push(`PART: ${String(e.stack).slice(0, 600)}`); } finally {
        record(`facts-${PART}`, facts); if (facts.failed.length) console.log(`[k1] ${appName} ${PART} FAILED ${JSON.stringify(facts.failed)}`);
        await close().catch(() => {}); await give();
    }
});
