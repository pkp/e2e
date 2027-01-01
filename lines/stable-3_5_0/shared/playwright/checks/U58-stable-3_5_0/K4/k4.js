// U58 on stable-3_5_0, claim check, chunk K4: the About › "Submissions" page (the notice line, the parts, the "Edit" links, whose privacy
// statement) and {OJS} the archiving pages' "Copyright" row. Spec: lines/stable-3_5_0/docs/specs/U58-submission-intake-configuration.md,
// Fields "About › Submissions page", Actors rows 5 to 7, Rules 22 to 27, Settings bullets 3 to 5 and 7, the Archiving bullet; register
// A5, A6, OJS1, retired OMP2; notes v16, td9, td10. Records only; the reader judges.
//
// Two scripts make the drive. main's kept one runs unchanged on this version and settles the default states (every roster level, the links
// pressed, "Edit" on each part, the texts set and emptied, "Disable Submissions", a closed section, a closed journal, LOCKSS):
//   for p in seed,pk,out,ways make,edit texts disable,sections,restrict lockss,recipe2; do PKP_E2E_LINE=stable-3_5_0 PHASES=$p PROBE_RUN=s1 \
//     PROBE_FEATURE=U58-stable-3_5_0 PROBE_AGENT=ccK4 bin/app-lock.sh shared <app> -- node bin/probe.js <app> shared/playwright/checks/U58/K4/k4.js; done
// This one drives what that leaves, each part on scratch contexts of its own (tag u58vk4…), no bin/app-lock.sh in front (it takes the
// app's shared lock itself and gives it up between screens once held 150 s):
//   PKP_E2E_LINE=stable-3_5_0 PART=<part> PROBE_RUN=s1 PROBE_FEATURE=U58-stable-3_5_0 PROBE_AGENT=ccK4 \
//     node bin/probe.js <ojs|omp|ops> lines/stable-3_5_0/shared/playwright/checks/U58-stable-3_5_0/K4/k4.js        (then PROBE_RUN=s2)
// Parts:
//   levels    Rules 23b, 25: who the other script leaves out: Production Editor {OJS OMP}, a manager-level role without "Permit changes to
//             Settings" (all apps), Subscription Manager {OJS}, a user with no role in the journal, `admin` as manager, then with Reader alone
//   enrolled  Rule 23b, A5, note td9: the roles a Section Editor, an assistant role and a Reader hold after "Make a new submission"
//   closed    Rule 23c: "Disable Submissions" and {OJS OPS} the only section kept to editors, each read by every level; the section's own
//             "Make a new submission to the … section." while the journal is closed
//   register  Rule 23a: closed to registration on the screen; "Login" and "Register" pressed, before and after
//   french    Rule 24, v16, OPS1: the page and the settings boxes in French on a journal made on "Create Journal" with both languages, and on
//             one whose French is added later; what a journal made on the screen arrives with (Settings bullets 3, 4, 7)
//   frnotice  found in the sweep: the notice line in French and its links, signed out and signed in
//   sitewide  Rule 27, Settings bullet 5, A6: one site-wide privacy statement, on the kit's ownServer(); the option off is the control
//   reload    found in the sweep: "Reload defaults" on "Languages" leaves the default texts' links to the author guidelines without an address
//   archive   OJS1 {OJS}: License Terms with no Copyright Notice, LOCKSS alone, neither
// Facts: facts-<part>-<run>-<app>.json; a step that failed is under its `failed`. Never in CI.
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {launch, signIn, signOut, shot, record, loc, note, idle, tag, rawKeys, ownServer} = kit;

const LINE = path.join(__dirname, '../../../../..');
const ROOT = path.join(LINE, '../..');
const lib = (f) => require(path.join(LINE, 'shared/playwright/pages', f));
const PART = process.env.PART;
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const U = (t, k, roles, g, f, extra = {}) => ({username: `${t}${k}`, roles, givenName: g, familyName: f, ...extra});

// ---- the app lock (the pattern of shared/playwright/checks/U10/I1230/i1230.js)
const HOLD = 150;
let holder = null, heldSince = 0, appName = null, free = false;
const take = () => new Promise((resolve, reject) => {
    if (free || holder) return resolve();
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });

// ---- steps and facts
const facts = {failed: []};
const step = async (name, fn) => { try { facts[name] = await fn(); } catch (e) { facts.failed.push(`${name}: ${String(e.stack || e).slice(0, 500)}`); } record(`facts-${PART}`, facts); };

// ---- reading
async function snap(page, name, extra = {}) {
    let s;
    try { s = await kit.screen(page); } catch (e) { s = {url: page.url(), error: String(e.message).slice(0, 300)}; }
    record(`${PART}-${name}`, {...s, ...extra}); await shot(page, `${PART}-${name}`).catch(() => {});
    if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); }
    return s;
}
async function go(page, app, p) {
    const r = await page.goto(app.url(p)).catch((e) => ({err: e.message.slice(0, 120)}));
    await idle(page);
    return r && r.status ? r.status() : (r && r.err) || null;
}
async function okError(page) {
    const d = page.getByRole('dialog', {name: 'Error'});
    if (!(await d.count().catch(() => 0))) return null;
    const t = flat(await d.innerText().catch(() => ''));
    await d.getByRole('button', {name: 'OK', exact: true}).click().catch(() => {}); await sleep(600);
    return t;
}
/** About › "Submissions" as data: the notice and its links, each part with its heading, "Edit" links, text and links. */
async function subs(page, app, ctx, name, locale = 'en') {
    const status = await go(page, app, `/index.php/${ctx}/${locale}/about/submissions`);
    const o = {status, url: rel(page.url()), ...(await page.evaluate(() => {
        const t = (s) => (s || '').replace(/\s+/g, ' ').trim(); const m = document.querySelector('.page_submissions');
        if (!m) return {noPage: true, h1: [...document.querySelectorAll('h1')].map((h) => t(h.innerText))};
        const n = m.querySelector('.cmp_notification');
        return {h1: [...m.querySelectorAll('h1')].map((h) => t(h.innerText)), notice: t(n && n.innerText), noticeLinks: n ? [...n.querySelectorAll('a')].map((a) => t(a.innerText)) : [],
            parts: [...m.querySelectorAll(':scope > div')].filter((d) => d !== n && d.querySelector('h2')).map((d) => { const h = d.querySelector('h2');
                return {heading: t([...h.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent).join(' ')), edit: [...h.querySelectorAll('a')].map((a) => a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')), editText: [...h.querySelectorAll('a')].map((a) => t(a.textContent)),
                    body: t(d.innerText.replace(h.innerText, '')).slice(0, 260), links: [...d.querySelectorAll('a')].filter((a) => !h.contains(a)).map((a) => `${t(a.innerText)} → ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`)}; })};
    }).catch((e) => ({error: e.message.slice(0, 200)})))};
    await snap(page, name, {facts: o});
    return o;
}
const brief = (o) => ({notice: o.notice, links: o.noticeLinks, parts: (o.parts || []).map((p) => `${p.heading}${p.edit.length ? ' [Edit]' : ''}`)});
/** Press one link and say where it leads. */
async function press(page, link, name) {
    const o = {there: await link.count().catch(() => 0)};
    if (!o.there) return o;
    await link.first().click(); await page.waitForLoadState('load').catch(() => {}); await idle(page); await sleep(1200);
    o.error = await okError(page); o.url = rel(page.url());
    Object.assign(o, await page.evaluate(() => {
        const t = (s) => (s || '').replace(/\s+/g, ' ').trim(); const text = document.body.innerText;
        return {h1: [...document.querySelectorAll('h1')].map((h) => t(h.innerText)), denied: /does not have access to this operation/i.test(text), begin: [...document.querySelectorAll('button')].filter((b) => /Begin Submission/.test(b.innerText)).length,
            selected: [...document.querySelectorAll('[role="tab"][aria-selected="true"]')].filter((e) => e.offsetParent).map((e) => t(e.innerText)), closed: (text.match(/[^\n]*not (currently )?accepting[^\n]*/i) || [null])[0], forms: [...document.querySelectorAll('form')].map((f) => f.id || f.className).filter(Boolean).slice(0, 6)};
    }).catch((e) => ({readError: e.message.slice(0, 100)})));
    await snap(page, name, {press: o});
    return o;
}
const view = (page) => page.locator('.page_submissions .cmp_notification').getByRole('link', {name: 'view your pending submissions', exact: true});
const make = (page) => page.locator('.page_submissions .cmp_notification').getByRole('link', {name: 'Make a new submission', exact: true});
/** One account on the page: the page, each "Edit" link pressed, "view your pending submissions" and, last, "Make a new submission". */
async function walk(page, app, ctx, k, {edits = true} = {}) {
    const s = await subs(page, app, ctx, `${k}-1-page`); const o = {...brief(s), edits: []};
    if (edits) for (let i = 0; i < (s.parts || []).length; i++) { if (!s.parts[i].edit.length) continue; await go(page, app, `/index.php/${ctx}/en/about/submissions`); o.edits.push([s.parts[i].heading, await press(page, page.locator('.page_submissions > div').filter({has: page.locator('h2')}).nth(i).locator('h2 a.cmp_edit_link'), `${k}-2-edit-${i}`)]); }
    await go(page, app, `/index.php/${ctx}/en/about/submissions`); o.view = await press(page, view(page), `${k}-3-view`);
    await go(page, app, `/index.php/${ctx}/en/about/submissions`); o.make = await press(page, make(page), `${k}-4-make`);
    await go(page, app, `/index.php/${ctx}/en/about/submissions`); o.viewAfter = await press(page, view(page), `${k}-5-view-after-start`);
    return o;
}
// ---- settings forms
const mce = (page, id) => page.evaluate((i) => { const e = window.tinymce && window.tinymce.get(i); return e ? e.getContent() : null; }, id).catch(() => null);
const mceIds = (page, re) => page.evaluate((r) => (window.tinymce ? window.tinymce.get().map((e) => e.id).filter((i) => new RegExp(r).test(i)) : []), re.source);
async function mceType(page, id, text) {
    await page.waitForFunction((i) => { const e = window.tinymce && window.tinymce.get(i); return !!(e && e.initialized); }, id, {timeout: T});
    await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click(); await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Backspace');
    if (text) await page.keyboard.type(text);
    await page.locator('h1').first().click().catch(() => {}); await sleep(300);
}
async function saveOf(page, field) {
    const form = page.locator('form').filter({has: field}).first();
    const w = page.waitForResponse((r) => /\/api\/v1\/(contexts|site)/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await form.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w;
    const saved = await form.locator('[role="status"]', {hasText: 'Saved'}).first().waitFor({timeout: 10_000}).then(() => true, () => false);
    return {status: r && r.status(), saved, errors: (await form.locator('.pkpFieldError').allInnerTexts().catch(() => [])).map((t) => flat(t))};
}
async function privacyTab(page, app, ctx) {
    await go(page, app, `/index.php/${ctx}/en/dashboard`); await go(page, app, `/index.php/${ctx}/en/management/settings/website`);
    await page.locator('#setup-button').first().click(); await idle(page); await page.locator('[id="privacy-button"]:visible').first().click(); await idle(page); await sleep(1200);
    return mceIds(page, /privacyStatement/);
}
async function guidanceTab(page, app, ctx) {
    await go(page, app, `/index.php/${ctx}/en/dashboard`); await go(page, app, `/index.php/${ctx}/en/management/settings/workflow`);
    await page.locator('[id="instructions-button"]:visible').first().click(); await idle(page);
    await page.waitForFunction(() => window.tinymce && window.tinymce.get().length && window.tinymce.get().every((e) => e.initialized), null, {timeout: T}).catch(() => {}); await sleep(600);
}
async function accessTab(page, app, ctx) {
    await go(page, app, `/index.php/${ctx}/en/management/settings/access`); await page.getByRole('tab', {name: 'Site Access Options', exact: true}).click(); await idle(page); await sleep(800);
    return page.locator('form').filter({has: page.locator('input[name="disableUserReg"]')}).first().locator('input').evaluateAll((els) => els.map((e) => `${e.name}=${e.value}: ${e.checked ? 'ticked' : 'unticked'} "${((e.closest('label') || {}).innerText || '').replace(/\s+/g, ' ').trim()}"`));
}
const userNav = (page) => page.locator('#navigationUser, .pkp_navigation_user').first().locator('a').allInnerTexts().then((a) => a.map((x) => flat(x))).catch(() => []);

// ================================================================================================================ parts
const PARTS = {};

PARTS.levels = async (app, page) => {
    const [isOjs, isOps] = [app.name === 'ojs', app.name === 'ops']; const t = tag('u58vk4l'), f = tag('u58vk4f');
    const people = [...(isOps ? [] : [['pe', ['productionEditor'], 'Pia', 'Production']]), ['cu', ['k4cust'], 'Cui', 'Custom'], ...(isOjs ? [['sm', ['subscriptionManager'], 'Sue', 'Subscription']] : [])];
    await app.api.createContext({tag: t, copyrightNotice: {en: 'K4 copyright notice'}, customRoles: [{key: 'k4cust', level: 'manager', name: 'K4 Custom Manager', abbrev: 'KCM'}],
        users: [U(t, 'mg', ['manager'], 'Mona', 'Manager'), ...people.map(([k, r, g, n]) => U(t, k, r, g, n)), {username: 'admin', roles: ['reader']}]});
    await app.api.createContext({tag: f, users: [U(f, 'no', ['author'], 'Nora', 'Elsewhere')]});
    for (const [k] of people) await step(k, async () => { await signIn(page, `${t}${k}`, {contextPath: t}); return walk(page, app, t, k); });
    await step('noRole', async () => { await signIn(page, `${f}no`, {contextPath: f}); return walk(page, app, t, 'norole'); });
    await step('noRoleAfter', async () => { // what the start screen left: the role the manager sees
        await signIn(page, `${t}mg`, {contextPath: t}); await go(page, app, `/index.php/${t}/en/management/settings/access`); await sleep(1500); await idle(page); await snap(page, 'users-after');
        return (await page.locator('main table tbody tr').allInnerTexts()).map((x) => flat(x, 160)).filter((x) => /Nora|Cui|Sue|Pia|admin/.test(x));
    });
    await step('adminManager', async () => { await signIn(page, 'admin'); return walk(page, app, t, 'admin-manager'); });
    await step('adminReader', async () => {
        const uid = kit.sql(app, "select user_id from users where username='admin'").trim();
        await go(page, app, `/index.php/${t}/en/management/settings/user/${uid}`); await page.locator('main tbody tr').first().waitFor({timeout: T}); await idle(page); await sleep(500);
        const row = page.locator('main tbody tr').filter({hasText: /manager/i}).filter({hasNot: page.locator('select[name="userGroupId"]')}).first();
        await row.getByRole('button', {name: 'Remove Role'}).click(); await sleep(700); await page.getByRole('dialog').last().getByRole('button', {name: 'Remove Role'}).click(); await sleep(1500); await snap(page, 'admin-role-ended');
        await signIn(page, 'admin'); return walk(page, app, t, 'admin-reader');
    });
};

PARTS.enrolled = async (app, page) => {
    const isOps = app.name === 'ops'; const t = tag('u58vk4e'); const people = [['se', ['sectionEditor'], 'Sam', 'Subeditor'], ['as', [isOps ? 'editorialBoardMember' : 'copyeditor'], 'Asa', 'Assistant'], ['rd', ['reader'], 'Rita', 'Reader']];
    await app.api.createContext({tag: t, users: [U(t, 'mg', ['manager'], 'Mona', 'Manager'), ...people.map(([k, r, g, n]) => U(t, k, r, g, n))]});
    const list = async (k) => { await signIn(page, `${t}mg`, {contextPath: t}); await go(page, app, `/index.php/${t}/en/management/settings/access`); await sleep(1500); await idle(page); await snap(page, k); return (await page.locator('main table tbody tr').allInnerTexts()).map((x) => flat(x, 160).replace(new RegExp(t, 'g'), 'CTX')).filter((x) => /@mail/.test(x)); };
    await step('before', () => list('users-before'));
    for (const [k] of people) await step(k, async () => { await signIn(page, `${t}${k}`, {contextPath: t}); await subs(page, app, t, `${k}-page`); const o = {make: await press(page, make(page), `${k}-make`)}; await go(page, app, `/index.php/${t}/en/about/submissions`); o.view = await press(page, view(page), `${k}-view`); return o; });
    await step('after', () => list('users-after'));
};

PARTS.closed = async (app, page) => {
    const isOps = app.name === 'ops', isOmp = app.name === 'omp';
    const people = [['mg', ['manager'], 'Mona', 'Manager'], ['se', ['sectionEditor'], 'Sam', 'Subeditor'], ['as', [isOps ? 'editorialBoardMember' : 'copyeditor'], 'Asa', 'Assistant'], ['au', ['author'], 'Ada', 'Author'], ['rd', ['reader'], 'Rita', 'Reader'],
        ...(isOps ? [] : [['ed', ['editor'], 'Eve', 'Editor'], ['pe', ['productionEditor'], 'Pia', 'Production'], ['rv', ['externalReviewer'], 'Rex', 'Reviewer']])];
    const sec = {ojs: {sections: [{abbrev: 'ART', title: 'Articles', policy: 'K4 policy'}]}, ops: {sections: [{abbrev: 'PRE', path: 'preprints', title: 'Preprints', policy: 'K4 policy'}]}, omp: {}}[app.name];
    const shut = {ojs: {sections: [{abbrev: 'ART', title: 'Articles', policy: 'K4 policy', editorRestricted: true}]}, ops: {sections: [{abbrev: 'PRE', path: 'preprints', title: 'Preprints', policy: 'K4 policy', editorRestricted: true}]}, omp: {series: [{title: 'K4 Closed Series', path: 'k4closed', editorRestricted: true}]}}[app.name];
    for (const [name, spec] of [['disabled', {...sec, disableSubmissions: true}], ['shut', shut]]) {
        const t = tag(`u58vk4${name[0]}`);
        await step(`${name}Seed`, async () => { await app.api.createContext({tag: t, ...spec, users: people.map(([k, r, g, n]) => U(t, k, r, g, n))}); return t; });
        const who = [...people.map(([k]) => k), 'admin'];
        for (const k of who) await step(`${name}-${k}`, async () => {
            await signIn(page, k === 'admin' ? 'admin' : `${t}${k}`, k === 'admin' ? {} : {contextPath: t}); const s = await subs(page, app, t, `${name}-${k}`);
            const o = {...brief(s), sectionLinks: (s.parts || []).flatMap((p) => p.links).filter((l) => /sectionId/.test(l))};
            if (!isOmp && name === 'disabled' && ['au', 'mg'].includes(k)) o.pressed = await press(page, page.locator('.page_submissions .section_policy a').first(), `${name}-${k}-section-link`);
            return o;
        });
        await step(`${name}-out`, async () => { await signOut(page); return brief(await subs(page, app, t, `${name}-out`)); });
    }
};

PARTS.register = async (app, page) => {
    const t = tag('u58vk4r'); await app.api.createContext({tag: t, users: [U(t, 'mg', ['manager'], 'Mona', 'Manager')]});
    const links = () => page.locator('.page_submissions .cmp_notification a');
    const visitor = async (k) => {
        await signOut(page); const s = await subs(page, app, t, `${k}-1-page`); const o = {...brief(s), header: await userNav(page)};
        o.login = await press(page, links().filter({hasText: 'Login'}), `${k}-2-login`);
        await go(page, app, `/index.php/${t}/en/about/submissions`); o.register = await press(page, links().filter({hasText: 'Register'}), `${k}-3-register`);
        o.registerText = flat(await page.locator('.pkp_structure_main, main, body').first().innerText(), 500); o.boxes = await page.locator('#register input:visible, form.register input:visible').count(); return o;
    };
    await signOut(page).catch(() => {}); await step('open', () => visitor('open'));
    await step('close', async () => {
        await signIn(page, `${t}mg`, {contextPath: t}); const o = {before: await accessTab(page, app, t)}; await snap(page, 'access-before');
        const r = page.locator('input[name="disableUserReg"][value="true"]').first(); await r.check(); o.save = await saveOf(page, page.locator('input[name="disableUserReg"]')); await snap(page, 'access-saved');
        o.reloaded = await accessTab(page, app, t); return o;
    });
    await step('closed', () => visitor('closed'));
};

PARTS.french = async (app, page) => {
    const {HostedJournalsPage} = lib('HostedJournalsPages.js'); const {JournalLanguagesTab} = lib('LanguagesPages.js');
    const create = {ojs: 'Create Journal', omp: 'Create Press', ops: 'Create Server'}[app.name];
    const french = async (ctx, k) => { // the page in a French browser session of its own, signed out
        const b = await launch(app); try { const s = await subs(b.page, app, ctx, `${k}-page-fr`, 'fr_CA'); return {h1: s.h1, notice: s.notice, links: s.noticeLinks, parts: (s.parts || []).map((p) => [p.heading, p.body, p.links]), raw: (await rawKeys(b.page)).map((x) => x.key || x), checklistLink: await press(b.page, b.page.locator('.submission_checklist a').first(), `${k}-checklist-link-pressed`)}; } finally { await b.close(); }
    };
    const boxes = async (ctx, k) => { // the settings boxes, the French ones in view
        const o = {}; const show = async (panel) => { const x = page.locator(`[id="${panel}"] .pkpFormLocales button`).filter({hasText: /French|Fran/}).first(); if (await x.count()) { await x.click(); await sleep(700); } return (await x.count()) > 0; };
        await guidanceTab(page, app, ctx); o.guidanceFrenchButton = await show('instructions'); await snap(page, `${k}-guidance`);
        for (const f of ['authorGuidelines', 'submissionChecklist', 'copyrightNotice']) for (const l of ['en', 'fr_CA']) o[`${f} ${l}`] = flat(await mce(page, `submissionGuidanceSettings-${f}-control-${l}`), 200);
        const ids = await privacyTab(page, app, ctx); o.privacyFrenchButton = await show('privacy'); await snap(page, `${k}-privacy`); for (const i of ids) o[i] = flat(await mce(page, i), 200); return o;
    };
    // ---- made on the screen
    const made = async (k, langs) => {
        const t = tag(`u58vk4${k}`); await signIn(page, 'admin'); await go(page, app, '/index.php/index/en/admin/contexts');
        const w = await new HostedJournalsPage(page, {hosted: '', table: '', create}).openCreate();
        await w.type(w.title(), `K4 made ${t}`); await w.type(w.initials(), 'KMF'); if (await w.abbreviation().count()) await w.type(w.abbreviation(), 'KMF');
        await w.type(w.contactName, 'Cora Contact'); await w.type(w.contactEmail, `${t}@mail.test`); if (await w.country.count()) await w.country.selectOption('CA'); await w.type(w.path, t);
        for (const l of langs) await w.setBox(w.languageBox(l), true); if (await w.primaryChoices.count()) await w.primaryChoice('en').check().catch(() => {}); await w.setBox(w.enableBox, true);
        await snap(page, `${k}-create`); const r = await w.pressSave(); await idle(page); await sleep(2500); note(`K4 [${app.name}]: scratch context ${t} made on "${create}" (${langs.join(', ')})`); return {t, status: r.status()};
    };
    let both = null, later = null;
    const tick = async (col, k, t = later.t) => { const l = new JournalLanguagesTab(page, t, {locale: 'en'}); await go(page, app, `/index.php/${t}/en/dashboard`); await l.goto(); const r = await l.pressWebsite('fr_CA', col); await idle(page); await snap(page, k); return [r.response && r.response.status(), r.alerts, await page.locator('#languageGridContainer input:checked').evaluateAll((els) => els.map((e) => e.id.replace(/^select-cell-/, '')))]; };
    await step('madeBoth', async () => { both = await made('b', ['en', 'fr_CA']); return both; });
    await step('madeBothPage', async () => { const b = await launch(app); try { const s = await subs(b.page, app, both.t, 'b-page-en'); return {...brief(s), bodies: s.parts.map((p) => [p.heading, p.body])}; } finally { await b.close(); } });
    await step('madeBothFrench', () => french(both.t, 'b'));
    await step('madeBothBoxes', () => boxes(both.t, 'b'));
    await step('madeBothDefaults', async () => { // Settings bullets 4 and 7 on a journal made on the screen
        const o = {access: await accessTab(page, app, both.t)}; await snap(page, 'b-access'); await go(page, app, `/index.php/${both.t}/en/management/settings/context`); await page.locator(`[id="${app.name === 'omp' ? 'series' : 'sections'}-button"]`).first().click().catch(() => {}); await idle(page); await sleep(1200); await snap(page, 'b-sections');
        const g = page.locator(app.name === 'omp' ? '#seriesGridContainer' : '#sectionsGridContainer'); o.grid = flat(await g.innerText().catch(() => null), 300); o.boxes = await g.locator('input[type=checkbox]').evaluateAll((els) => els.map((e) => e.checked)); return o;
    });
    await step('madeBothTickForms', async () => { // "Create Journal" ticks a language for the screens alone: the French boxes come with "Forms"
        const o = {tick: await tick('formLocale', 'b-forms-ticked', both.t)}; o.page = await french(both.t, 'b-forms'); o.boxes = await boxes(both.t, 'b-forms'); return o;
    });
    await step('madeLater', async () => { later = await made('e', ['en']); return later; });
    await step('laterTickUi', async () => { const o = {tick: await tick('uiLocale', 'e-ui-ticked')}; o.page = await french(later.t, 'e-ui'); return o; });
    await step('laterTickForms', async () => { const o = {tick: await tick('formLocale', 'e-forms-ticked')}; o.page = await french(later.t, 'e-forms'); return o; });
    await step('laterStart', async () => { // the start form in French, its links to the guidelines pressed; its own browser, since the language stays with the session
        const b = await launch(app); try { const p = b.page; await signIn(p, 'admin'); const open = async () => { await go(p, app, `/index.php/${later.t}/fr_CA/submission`); await sleep(800); }; await open(); await snap(p, 'e-start-fr');
            const o = {h1: await p.locator('h1').allInnerTexts(), links: await p.locator('main a').evaluateAll((els) => els.filter((a) => a.offsetParent).map((a) => `${a.innerText.trim()} → ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')} (${a.target || 'same tab'})`)), pressed: []};
            for (let i = 0; i < o.links.length; i++) { await open(); const l = p.locator('main a:visible').nth(i); const [pop] = await Promise.all([p.context().waitForEvent('page', {timeout: 4000}).catch(() => null), l.click()]); const q = pop || p; await q.waitForLoadState('load'); await idle(q); o.pressed.push([o.links[i].split(' → ')[0], rel(q.url()), await q.locator('h1').allInnerTexts()]); if (pop) await pop.close(); }
            return o; } finally { await b.close(); }
    });
    await step('laterBoxes', () => boxes(later.t, 'e'));
    await step('seeded', async () => { const t = tag('u58vk4s'); await app.api.createContext({tag: t, context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, users: [U(t, 'mg', ['manager'], 'Mona', 'Manager')]}); return french(t, 's'); });
};

PARTS.frnotice = async (app, page) => {
    const t = tag('u58vk4n'); await app.api.createContext({tag: t, context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, users: [U(t, 'mg', ['manager'], 'Mona', 'Manager'), U(t, 'au', ['author'], 'Ada', 'Author')]});
    const read = async (k) => { const s = await subs(page, app, t, `${k}-fr`, 'fr_CA'); const o = {notice: s.notice, links: s.noticeLinks, pressed: []}; for (let i = 0; i < s.noticeLinks.length; i++) { await go(page, app, `/index.php/${t}/fr_CA/about/submissions`); const p = await press(page, page.locator('.page_submissions .cmp_notification a').nth(i), `${k}-link-${i}`); o.pressed.push([s.noticeLinks[i], p.url, p.h1]); } await page.context().clearCookies(); return o; };
    await step('visitor', () => read('visitor'));
    for (const k of ['au', 'mg']) await step(k, async () => { await signIn(page, `${t}${k}`, {contextPath: t}); return read(k); });
};

/** "Reload defaults" for English on a journal with one language, then the page's and the start form's links to the author guidelines. */
PARTS.reload = async (app, page) => {
    const {JournalLanguagesTab} = lib('LanguagesPages.js'); const {withLocaleInstall} = require(path.join(LINE, 'shared/playwright/support/locale-install.js')); const t = tag('u58vk4o'); await app.api.createContext({tag: t, users: [U(t, 'mg', ['manager'], 'Mona', 'Manager'), U(t, 'au', ['author'], 'Ada', 'Author')]});
    const read = async (k) => {
        await signOut(page).catch(() => {}); const s = await subs(page, app, t, `${k}-page`); const o = {links: s.parts.map((p) => [p.heading, p.links])}; o.pressed = await press(page, page.locator('.submission_checklist a').first(), `${k}-pressed`);
        await signIn(page, `${t}au`, {contextPath: t}); await go(page, app, `/index.php/${t}/en/submission`); await sleep(800); await snap(page, `${k}-start`);
        o.start = await page.locator('main a').evaluateAll((els) => els.filter((a) => a.offsetParent).map((a) => `${a.innerText.trim()} → ${a.getAttribute('href')} (${a.target || 'same tab'})`));
        for (const n of ['Submission Guidelines', 'Author Guidelines']) { const l = page.locator('main').getByRole('link', {name: n}).first(); if (!(await l.count())) continue; const [pop] = await Promise.all([page.context().waitForEvent('page', {timeout: 4000}).catch(() => null), l.click()]); const q = pop || page; await q.waitForLoadState('load'); await idle(q); o[`start ${n}`] = [rel(q.url()), await q.locator('h1').allInnerTexts()]; await snap(q, `${k}-start-${n.split(' ')[0]}`); if (pop) await pop.close(); else { await go(page, app, `/index.php/${t}/en/submission`); await sleep(800); } }
        return o;
    };
    await step('before', () => read('before'));
    await step('reloaded', async () => {
        await signIn(page, 'admin'); const l = new JournalLanguagesTab(page, t, {locale: 'en'}); await l.goto(); /* the Site Administrator alone has the row's arrow */ const o = {row: await l.website.openRowActions('en')}; await snap(page, 'row-open');
        await l.website.rowAction('en', 'Reload defaults').click(); const d = page.getByRole('dialog').filter({has: page.getByRole('button', {name: 'OK', exact: true})}).last(); await d.waitFor(); o.asks = flat(await d.innerText());
        o.answer = await withLocaleInstall(async () => { const r = page.waitForResponse((x) => x.request().method() === 'POST' && /language-grid\//.test(x.url()), {timeout: T}).catch(() => null); await d.getByRole('button', {name: 'OK', exact: true}).click(); const x = await r; return x && `${x.status()} ${x.url().replace(/^.*grid\//, '').slice(0, 80)}`; });
        await idle(page); await sleep(1500); await snap(page, 'reloaded-after'); return o;
    });
    await step('after', () => read('after'));
};

PARTS.sitewide = async (app, page) => {
    const t = tag('u58vk4w'), e = tag('u58vk4x'); const who = (c) => [U(c, 'mg', ['manager'], 'Mona', 'Manager'), U(c, 'au', ['author'], 'Ada', 'Author')];
    for (const c of [t, e]) await app.api.createContext({tag: c, privacyStatement: `K4 own statement of ${c}`, users: who(c)});
    const empty = async (p, a) => { await signIn(p, `${e}mg`, {contextPath: e}); const id = (await privacyTab(p, a, e)).find((i) => /-en$/.test(i)); await mceType(p, id, ''); return {id, save: await saveOf(p, p.locator(`[id="${id}"]`))}; };
    await step('emptied', () => empty(page, app)); // on the fleet, before the copy is made
    const read = async (p, a, c, k) => {
        await signOut(p).catch(() => {}); const s = await subs(p, a, c, `${k}-page`); const o = {page: (s.parts || []).filter((x) => /Privacy/.test(x.heading)).map((x) => x.body)}; o.headings = (s.parts || []).map((x) => x.heading);
        const st = await go(p, a, `/index.php/${c}/en/about/privacy`); o.privacy = [st, flat(await p.locator('.pkp_structure_main, main, body').first().innerText(), 300)]; await snap(p, `${k}-privacy-page`);
        await signIn(p, `${c}au`, {contextPath: c}); await go(p, a, `/index.php/${c}/en/submission`); await sleep(800); o.start = (await p.locator('main').innerText()).split('\n').map((x) => flat(x)).filter((x) => /privacy|K4 (own|site)/i.test(x)); await snap(p, `${k}-start`);
        const l = p.locator('main').getByRole('link', {name: /privacy statement/i}).first(); o.startLink = await l.count();
        if (o.startLink) { const [pop] = await Promise.all([p.context().waitForEvent('page', {timeout: 4000}).catch(() => null), l.click()]); const q = pop || p; await q.waitForLoadState('load'); await idle(q); o.startLinkOpens = [rel(q.url()), flat(await q.locator('.pkp_structure_main, main, body').first().innerText(), 300)]; if (pop) await pop.close(); }
        return o;
    };
    await step('offOwn', () => read(page, app, t, 'off-own')); await step('offEmpty', () => read(page, app, e, 'off-empty'));
    const own = await ownServer(app, {config: [['general', 'sitewide_privacy_statement', 'On']]}); await give(); free = true;
    const b = await launch(own.app);
    try {
        await step('onNoSiteText', () => read(b.page, own.app, t, 'on-nosite-own'));
        await step('siteText', async () => {
            const p = b.page; await signIn(p, 'admin'); await go(p, own.app, '/index.php/index/en/admin/settings'); await p.locator('#setup-button').first().click().catch(() => {}); await idle(p); await p.locator('[id="info-button"]:visible').first().click(); await idle(p); await sleep(1200);
            const ids = await mceIds(p, /privacyStatement/); const id = ids.find((i) => /-en$/.test(i)); const o = {ids, was: await mce(p, id)}; await mceType(p, id, 'K4 site statement'); o.save = await saveOf(p, p.locator(`[id="${id}"]`)); await snap(p, 'on-site-settings'); return o;
        });
        await step('onOwn', () => read(b.page, own.app, t, 'on-own')); await step('onEmpty', () => read(b.page, own.app, e, 'on-empty'));
        await step('onEdit', async () => { const p = b.page; await signIn(p, `${t}mg`, {contextPath: t}); await subs(p, own.app, t, 'on-mg-page'); const o = await press(p, p.locator('.privacy_statement h2 a.cmp_edit_link'), 'on-mg-edit'); o.box = await Promise.all((await mceIds(p, /privacyStatement/)).map((i) => mce(p, i))); return o; });
    } finally { await b.close(); await own.close(); }
};

PARTS.archive = async (app, page) => {
    if (app.name !== 'ojs') return;
    const t = tag('u58vk4a'); await app.api.createContext({tag: t, issues: [{volume: 1, number: 1, year: 2026, published: true}], users: [U(t, 'mg', ['manager'], 'Mona', 'Manager')]});
    const read = async (k) => { await signOut(page).catch(() => {}); const o = {}; for (const w of ['lockss', 'clockss']) { const st = await go(page, app, `/index.php/${t}/en/gateway/${w}`); o[w] = {st, url: rel(page.url()), rows: await page.locator('table.data tr').evaluateAll((els) => els.map((e) => [...e.querySelectorAll('td')].map((d) => d.innerText.replace(/\s+/g, ' ').trim()).join(' | '))), foot: ((await page.locator('body').innerText()).match(/[^\n]*system has permission[^\n]*/) || [null])[0], notice: /K4 copyright words/.test(await page.locator('body').innerText())}; await snap(page, `${k}-${w}`); } return o; };
    const tick = async (names) => { await go(page, app, `/index.php/${t}/en/management/settings/distribution`); await page.getByRole('tab', {name: 'Archiving', exact: true}).first().click(); await idle(page); await page.getByRole('tab', {name: 'LOCKSS and CLOCKSS', exact: true}).first().click().catch(() => {}); await idle(page); await sleep(600); for (const n of names) await page.locator(`input[name="${n}"]`).first().check(); const r = await saveOf(page, page.locator('input[name="enableLockss"]')); await snap(page, `ticked-${names.length}`); return r; };
    const mg = () => signIn(page, `${t}mg`, {contextPath: t});
    await step('neither', () => read('neither'));
    await step('license', async () => { await mg(); await go(page, app, `/index.php/${t}/en/management/settings/distribution`); await page.getByRole('tab', {name: 'License', exact: true}).first().click(); await idle(page); await sleep(1000); const id = 'license-licenseTerms-control-en'; await mceType(page, id, 'K4 license words'); return {save: await saveOf(page, page.locator(`[id="${id}"]`)), lockss: await tick(['enableLockss'])}; });
    await step('lockssLicenseNoNotice', () => read('license-only'));
    await step('clockss', async () => { await mg(); return tick(['enableClockss']); });
    await step('bothLicenseNoNotice', () => read('both-license'));
    await step('notice', async () => { await mg(); await guidanceTab(page, app, t); const id = 'submissionGuidanceSettings-copyrightNotice-control-en'; await mceType(page, id, 'K4 copyright words'); return saveOf(page, page.locator(`[id="${id}"]`)); });
    await step('bothLicenseNotice', () => read('both-notice'));
};

kit.forEachApp(async (app) => {
    if (!PARTS[PART]) throw new Error(`PART= one of ${Object.keys(PARTS).join(', ')}`);
    appName = app.name; await take();
    const {page, close} = await launch(app); page.setDefaultTimeout(T);
    try { await PARTS[PART](app, page); } catch (e) { facts.failed.push(`PART: ${String(e.stack).slice(0, 600)}`); } finally {
        record(`facts-${PART}`, facts); console.log(`[k4] ${appName} ${PART} ${Object.keys(facts).length - 1} facts, failed ${JSON.stringify(facts.failed)}`);
        await close().catch(() => {}); await give();
    }
});
