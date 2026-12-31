// U55 claim check on stable-3_5_0, chunk K2: the per-role restriction, the emails a send makes, the two settings.
// Spec lines/stable-3_5_0/docs/specs/U55-notify-users.md: Fields "Restrict Bulk Emails", Rules 11 to 13, Side
// effects, Settings, the cross-feature rows of the wizard, site settings and email preferences, the Reference;
// footnotes h, i, j, k, l, m, td2, f-a5. Cut from main's shared/playwright/checks/U55/K2/k2.js, and longer:
// the parts made, order, copy, late and sitecopy are this version's own.
//
// Run, per app, twice (PROBE_RUN=s1, then s2, never both at once: each drains the app's one job queue):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U55-stable-3_5_0 PROBE_AGENT=ccK2 bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U55-stable-3_5_0/K2/k2.js
//   PART=wiz,restrict  runs only those parts; the seed is kept per run in <outDir>/k2-state-<run>-<app>.json
//   (RESEED=1 seeds anew). Facts: k2-results-<run>-<app>.json, one key per part.
//
// Contexts per app and run (tag prefix u55k2), built by POST scenarios/context:
//   A  bulkEmails on, its own principal contact, custom Author-level roles "K2 Custom" and "K2 R&D" nobody
//      holds; manager m; authors a1, a2 (also Reader), a3 (disabled), a4 (role ended), a5, a6, a7; reader r1; se, as, rv.
//   N  bulkEmails off.          R  "Author" and "K2 Custom" ticked under "Disable Roles".
//   L  50 authors, 1 reader.    C  manager cm, manager-and-author ma, author ca (the "Copy" box).
//   G  the gap between the send and the jobs: authors ending a role, enabled, joining.
//   S  `admin` seeded as Reader too, its manager role ended on screen; O holds sx, a second Site Administrator for a
//      moment, made and unmade with sql() (part sitecopy).
// Parts, in order: wiz made restrict order send copy late sitecopy groups kept access site entry tasks.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, drainJobs, outFile} = require('../../../probe');
const {UsersListPage, EmailUserWindow, DisableUserWindow, RemoveUserDialog} = require('../../../pages/UsersManagementPages.js');
const {RolesTab} = require('../../../pages/RolesConfigurationPages.js');

const T = 20_000;
const ALL = ['wiz', 'made', 'restrict', 'order', 'send', 'copy', 'late', 'sitecopy', 'groups', 'kept', 'access', 'site', 'entry', 'tasks'];
const PHASES = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PHASES.includes(p);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const log = (...a) => console.log('[k2]', new Date().toISOString().slice(11, 19), ...a);

const VOC = {
    ojs: {mgr: 'Journal manager', ctxWord: 'Journal', hosted: 'Hosted Journals', asKey: 'copyeditor', rvKey: 'externalReviewer'},
    omp: {mgr: 'Press manager', ctxWord: 'Press', hosted: 'Hosted Presses', asKey: 'copyeditor', rvKey: 'externalReviewer'},
    ops: {mgr: 'Preprint Server manager', ctxWord: 'Server', hosted: 'Hosted Servers', asKey: 'editorialBoardMember', rvKey: null},
};

const psql = (app, q) => String(sql(app, q)).trim();

let CUR = 'init';
const CRASH = {};
const DIALOGS = [];
function watch(page) {
    page.on('response', (r) => { if (r.status() >= 500) (CRASH[CUR] = CRASH[CUR] || []).push(`server ${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 200)}`); });
    page.on('pageerror', (e) => { (CRASH[CUR] = CRASH[CUR] || []).push(`script ${String(e.message || e).slice(0, 200)}`); });
    page.on('dialog', (d) => { DIALOGS.push({phase: CUR, type: d.type(), message: d.message()}); (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}); });
    return page;
}

async function snap(page, name, extra = {}) {
    let s;
    try { s = await screen(page); } catch (e) { s = {url: page.url(), screenError: String(e.message).slice(0, 300)}; }
    Object.assign(s, extra);
    record(name, s);
    await shot(page, name).catch(() => {});
    return s;
}

async function go(page, url) {
    const resp = await page.goto(url).catch(() => null);
    await idle(page).catch(() => {});
    return resp;
}

async function tabStrips(page) {
    return page.evaluate(() => [...document.querySelectorAll('[role="tablist"]')].map((l) => [...l.querySelectorAll('[role="tab"]')]
        .filter((t) => t.closest('[role="tablist"]') === l)
        .map((t) => ({id: t.id, text: t.innerText.trim(), selected: t.getAttribute('aria-selected'), visible: t.offsetParent !== null})))).catch(() => []);
}

async function notices(page) {
    return (await page.locator('.pkpNotification:visible, .pkp_notification:visible, [role="alert"]:visible, [role="status"]:visible, .pkpFieldError:visible, .ui-pnotify:visible')
        .allInnerTexts().catch(() => [])).map((x) => flat(x, 300)).filter(Boolean);
}

/** A panel's boxes: name, value, label, checked, disabled. */
async function boxes(panel, name) {
    return panel.locator(`input[type=checkbox][name="${name}"]`).evaluateAll((els) => els.map((e) => ({
        value: e.value, checked: e.checked, disabled: e.disabled, visible: e.offsetParent !== null,
        label: ((e.closest('label') || document.querySelector(`label[for="${e.id}"]`) || {}).innerText || '').trim(),
    }))).catch(() => []);
}

// -------------------------------------------------------------- the wizard
async function openWizardFromGrid(page, app, name, prefix) {
    const r = {};
    await go(page, app.url('/index.php/index/en/admin/contexts'));
    await sleep(400);
    const row = page.locator('tr.gridRow').filter({hasText: name}).first();
    r.rowFound = await row.count();
    if (r.rowFound) {
        const arrow = row.locator('a.show_extras');
        r.arrow = await arrow.evaluate((e) => ({text: e.innerText.trim(), title: e.getAttribute('title')})).catch(() => null);
        await arrow.click(); await idle(page); await sleep(300);
        const actions = row.locator('xpath=following-sibling::tr[1]');
        r.rowActions = (await actions.locator('a').allInnerTexts().catch(() => [])).map((a) => flat(a, 60)).filter(Boolean);
        await snap(page, `${prefix}-hosted-row`, r);
        await loc(page, 'Hosted contexts: the row\'s "Settings wizard" link (after a.show_extras)', actions.getByRole('link', {name: 'Settings wizard', exact: true}));
        await actions.getByRole('link', {name: 'Settings wizard', exact: true}).click();
        await page.waitForURL(/admin\/wizard\//, {timeout: T}).catch(() => {});
        await idle(page);
    }
    r.url = page.url().replace(/^https?:\/\/[^/]+/, '');
    r.strips = await tabStrips(page);
    r.h1 = flat(await page.locator('main h1, h1').first().innerText().catch(() => ''), 200);
    await snap(page, `${prefix}-wizard-landing`, r);
    return r;
}

async function restrictTab(page) {
    // the wizard keeps the last top tab in the address (#users): open the first top tab first
    await page.locator('#setup-button').first().click().catch(() => {});
    await sleep(200);
    const btn = page.getByRole('tab', {name: 'Restrict Bulk Emails', exact: true}).first();
    await btn.click(); await idle(page); await sleep(500);
    const id = await btn.getAttribute('aria-controls').catch(() => null);
    const panel = id ? page.locator(`[id="${id}"]`).first() : page.locator('[role="tabpanel"]:visible').last();
    return panel;
}

async function restrictFacts(panel) {
    return panel.evaluate((root) => {
        const txt = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : null);
        return {
            text: txt(root),
            html: root.innerHTML.replace(/\s+/g, ' ').slice(0, 4000),
            legend: [...root.querySelectorAll('legend, .pkpFormFieldLabel')].map(txt),
            description: [...root.querySelectorAll('.pkpFormField__description')].map(txt),
            links: [...root.querySelectorAll('a')].map((a) => ({text: txt(a), href: a.getAttribute('href')})),
            boxes: [...root.querySelectorAll('input[type=checkbox]')].map((i) => ({name: i.name, value: i.value, checked: i.checked, label: txt(i.closest('label'))})),
            buttons: [...root.querySelectorAll('button')].filter((b) => b.offsetParent !== null).map((b) => ({text: txt(b), disabled: b.disabled})),
            requiredMarks: root.querySelectorAll('.pkpFormFieldLabel__required, [class*="required"]').length,
        };
    }).catch((e) => ({error: String(e.message)}));
}

async function saveVueForm(page, panel) {
    const resp = page.waitForResponse((r) => /^(PUT|POST)$/.test(r.request().method()) && /\/api\/v1\//.test(r.url()), {timeout: T}).catch(() => null);
    await panel.getByRole('button', {name: 'Save', exact: true}).last().click();
    const r = await resp;
    const saved = await page.locator('[role="status"]').filter({hasText: /Saved/}).first().waitFor({timeout: 8000}).then(() => true).catch(() => false);
    await idle(page);
    return {
        status: r ? r.status() : null,
        url: r ? r.url().replace(/^https?:\/\/[^/]+/, '') : null,
        method: r ? r.request().method() : null,
        override: r ? r.request().headers()['x-http-method-override'] || null : null,
        posted: r ? flat(r.request().postData(), 600) : null,
        saved,
        notices: await notices(page),
    };
}

// -------------------------------------------------------------- the Notify tab
async function openNotify(page, app, ctxPath) {
    await go(page, app.url(`/index.php/${ctxPath}/en/management/settings/access`));
    const tab = page.getByRole('tab', {name: 'Notify', exact: true});
    const present = await tab.count();
    if (!present) return {present: 0, tabs: (await tabStrips(page))};
    await tab.first().click(); await idle(page); await sleep(400);
    const id = await tab.first().getAttribute('aria-controls').catch(() => null);
    const panel = id ? page.locator(`[id="${id}"]`).first() : page.locator('[role="tabpanel"]:visible').last();
    return {present, panel, tabs: await tabStrips(page)};
}

async function notifyRoles(panel) {
    return (await boxes(panel, 'userGroupIds')).map((b) => b.label);
}

async function fillNotify(page, panel, {roles = [], subject, body, copy}) {
    for (const r of roles) await panel.locator('label').filter({has: page.locator('input[name="userGroupIds"]')}).filter({hasText: new RegExp(`^\\s*${r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`)}).locator('input').first().check();
    if (subject != null) await panel.locator('input[name="subject"]').fill(subject);
    if (body != null) {
        await page.waitForFunction(() => ((window.tinymce && window.tinymce.get()) || []).some((e) => /body/.test(e.id) && e.initialized), undefined, {timeout: T}).catch(() => {});
        await panel.frameLocator('iframe').first().locator('body').click();
        await page.keyboard.type(body);
        await sleep(300);
    }
    if (copy) await panel.locator('input[name="copy"]').check();
}

/** Press "Save", read the window, press "Send Email", read the outcome. */
async function sendNotify(page, panel, prefix) {
    const out = {};
    await panel.getByRole('button', {name: 'Save', exact: true}).click();
    const dlg = page.getByRole('dialog').filter({hasText: 'You are about to send'}).last();
    await dlg.waitFor({timeout: T}).catch(() => {});
    out.window = flat(await dlg.innerText().catch(() => ''), 400);
    await snap(page, `${prefix}-confirm`, {window: out.window});
    const resp = page.waitForResponse((r) => /\/_email/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
    await dlg.getByRole('button', {name: 'Send Email', exact: true}).click();
    const r = await resp;
    out.sentAt = Date.now();
    out.response = r ? {status: r.status(), url: r.url().replace(/^https?:\/\/[^/]+/, ''), copy: (String(r.request().postData()).match(/(?:^|&)copy=([^&]*)/) || [])[1], body: flat(await r.text().catch(() => ''), 400)} : null;
    await sleep(800); await idle(page);
    out.queued = await page.getByText('Emails are successfully queued').count();
    out.notices = await notices(page);
    out.panel = flat(await panel.innerText().catch(() => ''), 800);
    out.fieldErrors = (await panel.locator('.pkpFieldError').allInnerTexts().catch(() => [])).map((x) => flat(x, 200));
    await snap(page, `${prefix}-after-send`, out);
    return out;
}

// -------------------------------------------------------------- jobs and mail
function jobsWithMarker(app, marker) {
    return psql(app, `select count(*) from jobs where payload like '%${marker}%'`);
}
async function drain(app) {
    const r = await drainJobs(app);
    await sleep(1200);
    return {passes: r.passes, counts: r.counts, output: flat(r.output, 500)};
}
const mailTo = async (app, to, subject) => (await app.mail._search({to, subject})).messages || [];
const mailCount = async (app, to, subject) => (await mailTo(app, to, subject)).length;
async function full(app, id) {
    const m = await app.mail._get(`/api/v1/message/${id}`);
    return {from: m.From, to: m.To, cc: m.Cc, bcc: m.Bcc, replyTo: m.ReplyTo, subject: m.Subject, html: flat(m.HTML, 1500), text: flat(m.Text, 1500)};
}
/** The user names a queued send will go to, read from its jobs. */
function jobUsers(app, needle) {
    const out = psql(app, `select payload from jobs where payload like '%${needle}%' order by id`);
    return out ? out.split('\n').map((p) => { const m = p.match(/userIds\\?";a:\d+:\{([^}]*)\}/); return m ? (m[1].match(/i:\d+;i:(\d+);/g) || []).length : null; }) : [];
}

// -------------------------------------------------------------- seed
async function seed(app) {
    const V = VOC[app.name];
    const t = tag('u55k2');
    const S = {t, A: `${t}a`, N: `${t}n`, R: `${t}r`, L: `${t}l`};
    const U = (k, roles, g, f, more = {}) => ({username: `${t}${k}`, roles, givenName: g, familyName: f, ...more});
    const ctx = (p, label) => ({name: `K2 ${label} ${p}`, acronym: 'KTWO', contactName: `K2 Office ${label}`, contactEmail: `${p}office@mail.test`});
    const usersA = [
        U('m', ['manager'], 'Mara', 'Manager'),
        U('a1', ['author'], 'Ada', 'Alpha'),
        U('a2', ['author', 'reader'], 'Ben', 'Beta'),
        U('a3', ['author'], 'Cleo', 'Gamma', {disabled: true}),
        U('a4', [], 'Dan', 'Delta', {pastRoles: [{role: 'author'}]}),
        U('a5', ['author'], 'Eva', 'Epsilon'),
        U('a6', ['author'], 'Finn', 'Zeta'),
        U('a7', ['author'], 'Gia', 'Eta'),
        U('r1', ['reader'], 'Rex', 'Reader'),
        U('se', ['sectionEditor'], 'Sam', 'Section'),
        U('as', [V.asKey], 'Ann', 'Assistant'),
    ];
    if (V.rvKey) usersA.push(U('rv', [V.rvKey], 'Rae', 'Reviewer'));
    const a = await app.api.createContext({tag: S.A, context: ctx(S.A, 'A'), bulkEmails: true,
        customRoles: [{key: 'kcr', level: 'author', name: 'K2 Custom', abbrev: 'K2C'}, {key: 'krd', level: 'author', name: 'K2 R&D', abbrev: 'KRD'}], users: usersA});
    S.idA = a.contextId; S.seedA = a;
    const n = await app.api.createContext({tag: S.N, context: ctx(S.N, 'N'), users: [U('nm', ['manager'], 'Nia', 'Manager')]});
    S.idN = n.contextId;
    const r = await app.api.createContext({tag: S.R, context: ctx(S.R, 'R'), bulkEmails: true, disableBulkEmailRoles: ['author', 'kcr'], customRoles: [{key: 'kcr', level: 'author', name: 'K2 Custom', abbrev: 'K2C'}],
        users: [U('rm', ['manager'], 'Rho', 'Manager'), U('ra', ['author'], 'Ria', 'Author')]});
    S.idR = r.contextId;
    const lu = [U('lm', ['manager'], 'Lou', 'Manager'), U('lr', ['reader'], 'Lin', 'Reader')];
    for (let i = 1; i <= 50; i++) lu.push(U(`l${String(i).padStart(2, '0')}`, ['author'], `Lee${i}`, 'Author'));
    const l = await app.api.createContext({tag: S.L, context: ctx(S.L, 'L'), bulkEmails: true, users: lu});
    S.idL = l.contextId;
    S.C = `${t}c`; S.G = `${t}g`; S.S = `${t}s`;
    const c = await app.api.createContext({tag: S.C, context: ctx(S.C, 'C'), bulkEmails: true,
        users: [U('cm', ['manager'], 'Cy', 'Manager'), U('ma', ['manager', 'author'], 'May', 'Both'), U('ca', ['author'], 'Cal', 'Author')]});
    S.idC = c.contextId;
    const g = await app.api.createContext({tag: S.G, context: ctx(S.G, 'G'), bulkEmails: true, users: [
        U('gm', ['manager'], 'Gus', 'Manager'), U('g1', ['author'], 'Gail', 'Stays'), U('g2', ['author', 'sectionEditor'], 'Gene', 'Keepsother'),
        U('g3', ['author'], 'Greg', 'Losesonly'), U('g4', ['author'], 'Gwen', 'Enabled', {disabled: true}), U('g5', ['reader'], 'Glen', 'Joins')]});
    S.idG = g.contextId;
    const sc = await app.api.createContext({tag: S.S, context: ctx(S.S, 'S'), bulkEmails: true,
        users: [{username: 'admin', roles: ['reader']}, U('sm', ['manager'], 'Sue', 'Manager'), U('sa', ['author'], 'Sal', 'Author')]});
    S.idS = sc.contextId;
    await app.api.createContext({tag: `${t}o`, context: ctx(`${t}o`, 'O'), users: [U('sx', ['reader'], 'Sky', 'Siteadmin')]});
    S.names = {A: `K2 A ${S.A}`, N: `K2 N ${S.N}`, R: `K2 R ${S.R}`, L: `K2 L ${S.L}`};
    return S;
}

// -------------------------------------------------------------- site list, roles page, preferences
/** Site Settings > "Bulk Emails": tick or untick one context by its name, on a page loaded just before. */
async function siteTick(page, app, name, tick, shotName) {
    const openList = async () => {
        await page.locator('#setup-button').first().click().catch(() => {});
        await page.locator('#bulkEmails-button').first().click();
        await idle(page); await sleep(300);
        return page.locator('[id="bulkEmails"]').first();
    };
    await go(page, app.url('/index.php/index/en/admin/settings'));
    const sp = await openList();
    const ticked = async (pn) => (await boxes(pn, 'enableBulkEmails')).filter((b) => b.checked).map((b) => b.label);
    const all = await boxes(sp, 'enableBulkEmails');
    const own = all.find((b) => b.label === name);
    const before = await ticked(sp);
    await sp.getByRole('checkbox', {name, exact: true}).setChecked(tick);
    const sv = await saveVueForm(page, sp);
    await snap(page, shotName, {sv});
    await page.reload(); await idle(page);
    const reloaded = await ticked(await openList());
    return {listed: !!own, tickedAtFirst: own ? own.checked : null, sv, lostOthers: before.filter((x) => x !== name && !reloaded.includes(x)), tickedAfterReload: reloaded.includes(name)};
}
/** The roles page of a row ("Edit"), and "Remove Role" on the row that names `role`. */
async function endRole(page, list, row, role, prefix) {
    await list.chooseAction(row, 'Edit');
    await page.waitForURL(/settings\/user\/\d+/, {timeout: T});
    await page.locator('main tbody tr').first().waitFor({timeout: T}); await idle(page); await sleep(400);
    const rows = async () => (await page.locator('main tbody tr').allInnerTexts()).map((y) => flat(y, 200));
    const o = {before: await rows()};
    const b = page.locator('main tbody tr').filter({hasNot: page.locator('select[name="userGroupId"]')}).filter({hasText: role}).first().getByRole('button', {name: 'Remove Role'});
    o.offered = await b.count();
    if (!o.offered) { await snap(page, `${prefix}-no-button`, o); return o; }
    await b.click(); await sleep(700);
    const d = page.getByRole('dialog').last();
    o.dialog = flat(await d.innerText().catch(() => ''), 300);
    await d.getByRole('button', {name: 'Remove Role'}).click(); await sleep(1500); await idle(page);
    o.after = await rows();
    await snap(page, `${prefix}-role-ended`, o);
    return o;
}
/** Profile > "Notifications" of the signed-in user: 'off' unticks every "Enable" box, 'noemail' ticks every "Do not send me an email" box. */
async function setPrefs(page, app, ctxPath, mode) {
    const url = app.url(`/index.php/${ctxPath}/en/user/profile/notificationSettings`);
    await go(page, url);
    const nf = page.locator('form#notificationSettingsForm');
    await nf.waitFor({timeout: T});
    const all = nf.locator('input[type=checkbox]');
    const n = await all.count();
    for (let i = 0; i < n; i++) {
        const b = all.nth(i); const email = /^email/.test((await b.getAttribute('id')) || '');
        if (mode === 'noemail' && email) await b.check();
        if (mode === 'off' && !email) await b.uncheck();
    }
    const sv = page.waitForResponse((r) => r.request().method() === 'POST' && /save/.test(r.url()), {timeout: T}).catch(() => null);
    await nf.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await sv; await sleep(600);
    await go(page, url);
    const after = await page.locator('form#notificationSettingsForm input[type=checkbox]').evaluateAll((els) => els.map((e) => ({email: /^email/.test(e.id), checked: e.checked, disabled: e.disabled})));
    const c = (f) => after.filter(f).length;
    return {status: r ? r.status() : null, rows: n / 2, enableTicked: c((x) => !x.email && x.checked), noEmailTicked: c((x) => x.email && x.checked)};
}

// -------------------------------------------------------------- main
forEachApp(async (app) => {
    const V = VOC[app.name];
    let S;
    if (!process.env.RESEED && fs.existsSync(outFile('k2-state.json'))) S = JSON.parse(fs.readFileSync(outFile('k2-state.json'), 'utf8'));
    else {
        CUR = 'seed';
        S = await seed(app);
        fs.writeFileSync(outFile('k2-state.json'), JSON.stringify(S, null, 2));
        note(`seeded A ${S.A} (id ${S.idA}), N ${S.N}, R ${S.R}, L ${S.L} (tag prefix u55k2; ccK2 drains the shared job queue in its send, copy and groups phases)`);
    }
    const t = S.t;
    const LV = {ojs: 'Journal', omp: 'Press', ops: 'Server'}[app.name];
    const E = (k) => `${t}${k}@mail.test`;
    const R = {app: app.name, t};
    const res = (k, v) => { R[k] = v; record('k2-results', {[k]: v}, {merge: true}); };

    const {page, close} = await launch(app);
    watch(page);
    const second = await launch(app); // the manager's own window
    watch(second.page);
    const mpage = second.page;
    const asAdmin = async () => signIn(page, 'admin');
    const step = async (name, fn) => {
        if (!on(name)) return;
        CUR = name;
        log(app.name, name, 'start');
        const o = {};
        try { await fn(o); } catch (e) { o.error = flat(e.stack || e.message, 800); log(app.name, name, 'ERROR', o.error); await snap(page, `${name}-error`).catch(() => {}); }
        o.crashes = CRASH[name] || [];
        o.dialogs = DIALOGS.filter((d) => d.phase === name);
        res(name, o);
        log(app.name, name, 'done');
    };

    try {
        // ---- wiz: Rule 11, Fields, the unticked journal's sentence and both links
        await step('wiz', async (o) => {
            await asAdmin();
            o.gridA = await openWizardFromGrid(page, app, S.names.A, 'w01-A');
            let panel = await restrictTab(page);
            o.restrictA = await restrictFacts(panel);
            o.stripsA = await tabStrips(page);
            await snap(page, 'w02-A-restrict', {facts: o.restrictA});
            await loc(page, 'Wizard: "Restrict Bulk Emails" side tab', page.getByRole('tab', {name: 'Restrict Bulk Emails', exact: true}));
            await loc(page, 'Restrict Bulk Emails: "Disable Roles" boxes', panel.locator('input[name="disableBulkEmailUserGroups"]'));
            await loc(page, 'Restrict Bulk Emails: Save', panel.getByRole('button', {name: 'Save', exact: true}));
            // sweep: tick one box, switch side tab and back, reload
            const custom = panel.getByRole('checkbox', {name: 'K2 Custom', exact: true});
            await custom.check().catch(() => {});
            o.unsaved = {tickedCustom: await custom.isChecked().catch(() => null)};
            const first = (o.stripsA.find((s) => s.some((x) => x.text === 'Restrict Bulk Emails')) || [])[0];
            if (first) { await page.getByRole('tab', {name: first.text, exact: true}).first().click(); await idle(page); await sleep(300); }
            panel = await restrictTab(page);
            o.unsaved.afterSideSwitch = await panel.getByRole('checkbox', {name: 'K2 Custom', exact: true}).isChecked().catch(() => null);
            const nd = DIALOGS.length;
            await page.getByRole('tab', {name: 'Users', exact: true}).first().click().catch(() => {}); await idle(page); await sleep(300);
            o.unsaved.topTabDialogs = DIALOGS.slice(nd);
            await page.reload(); await idle(page);
            o.unsaved.reloadDialogs = DIALOGS.slice(nd);
            panel = await restrictTab(page);
            o.unsaved.afterReload = await panel.getByRole('checkbox', {name: 'K2 Custom', exact: true}).isChecked().catch(() => null);
            await snap(page, 'w03-A-restrict-after-reload', o.unsaved);
            // an unsaved tick: another top tab and back; "Save" on another side tab; the page left by a link, then Back
            const customBox = (pn) => pn.getByRole('checkbox', {name: 'K2 Custom', exact: true});
            await customBox(panel).check();
            await page.locator('#plugins-button').first().click(); await idle(page); await sleep(300);
            panel = await restrictTab(page);
            o.unsaved.afterTopTab = await customBox(panel).isChecked();
            await page.locator('#indexing-button').first().click(); await idle(page); await sleep(300);
            o.unsaved.otherSave = await saveVueForm(page, page.locator('[id="indexing"]').first());
            await page.reload(); await idle(page);
            panel = await restrictTab(page);
            o.unsaved.afterOtherSave = await customBox(panel).isChecked();
            o.leave = {};
            await openWizardFromGrid(page, app, S.names.A, 'w03a-A');
            panel = await restrictTab(page);
            await customBox(panel).check();
            const nl = DIALOGS.length;
            const away = page.locator('.app__breadcrumbs a, nav a').filter({hasText: V.hosted}).first();
            o.leave.link = flat(await away.innerText().catch(() => null), 80);
            await away.click(); await page.waitForURL(/admin\/contexts/, {timeout: T}).catch(() => {}); await idle(page);
            o.leave.url = page.url().replace(/^https?:\/\/[^/]+/, ''); o.leave.dialogs = DIALOGS.slice(nl);
            await snap(page, 'w03b-A-left', o.leave);
            await page.goBack(); await idle(page); await sleep(400);
            panel = await restrictTab(page);
            o.leave.afterBack = await customBox(panel).isChecked();
            o.leave.nav = await page.evaluate(() => performance.getEntriesByType('navigation')[0].type);
            await snap(page, 'w03d-A-after-back', o.leave);
            await go(page, app.url(`/index.php/index/en/admin/wizard/${S.idA}`));
            panel = await restrictTab(page);
            o.leave.reopened = await customBox(panel).isChecked();
            // the same way back once more, and "Save" pressed on what Back shows
            await openWizardFromGrid(page, app, S.names.A, 'w03e-A');
            panel = await restrictTab(page); await customBox(panel).check();
            await page.locator('.app__breadcrumbs a, nav a').filter({hasText: V.hosted}).first().click();
            await page.waitForURL(/admin\/contexts/, {timeout: T}).catch(() => {}); await idle(page);
            await page.goBack(); await idle(page); await sleep(400);
            panel = await restrictTab(page);
            o.back = {shown: await customBox(panel).isChecked(), save: await saveVueForm(page, panel), afterSave: await customBox(panel).isChecked()};
            await snap(page, 'w03f-A-back-saved', o.back);
            await go(page, app.url(`/index.php/index/en/admin/wizard/${S.idA}`)); panel = await restrictTab(page);
            o.back.reopened = await customBox(panel).isChecked();
            if (o.back.reopened) { await customBox(panel).uncheck(); await saveVueForm(page, panel); }
            await snap(page, 'w03c-A-reopened', o.leave);
            // the description's link
            const dlink = panel.locator('.pkpFormField__description a').first();
            o.descLink = {href: await dlink.getAttribute('href').catch(() => null), text: flat(await dlink.innerText().catch(() => ''))};
            await dlink.click().catch(() => {});
            await page.waitForURL(/admin\/settings/, {timeout: T}).catch(() => {});
            await idle(page); await sleep(600);
            o.descLink.landed = {url: page.url().replace(/^https?:\/\/[^/]+/, ''), strips: await tabStrips(page), panel: flat(await page.locator('[role="tabpanel"]:visible').last().innerText().catch(() => ''), 600)};
            await snap(page, 'w04-A-desc-link-landed', o.descLink);
            // N: not ticked
            o.gridN = await openWizardFromGrid(page, app, S.names.N, 'w05-N');
            panel = await restrictTab(page);
            o.restrictN = await restrictFacts(panel);
            o.stripsN = await tabStrips(page);
            await snap(page, 'w06-N-restrict', {facts: o.restrictN});
            await loc(page, 'Restrict Bulk Emails (journal not ticked): the sentence\'s link', panel.getByRole('link', {name: 'Admin > Site Settings'}));
            const nlink = panel.getByRole('link', {name: 'Admin > Site Settings'}).first();
            o.nLink = {href: await nlink.getAttribute('href').catch(() => null)};
            await nlink.click().catch(() => {});
            await page.waitForURL(/admin\/settings/, {timeout: T}).catch(() => {});
            await idle(page); await sleep(600);
            o.nLink.landed = {url: page.url().replace(/^https?:\/\/[^/]+/, ''), strips: await tabStrips(page), panel: flat(await page.locator('[role="tabpanel"]:visible').last().innerText().catch(() => ''), 600)};
            await snap(page, 'w07-N-link-landed', o.nLink);
            // the Roles tab of A as its manager, to compare the lists
            await signIn(mpage, `${t}m`, {contextPath: S.A});
            await go(mpage, app.url(`/index.php/${S.A}/en/management/settings/access`));
            await mpage.getByRole('tab', {name: 'Roles', exact: true}).first().click(); await idle(mpage); await sleep(600);
            o.rolesTabA = flat(await mpage.locator('[role="tabpanel"]:visible').last().innerText().catch(() => ''), 2500);
            await snap(mpage, 'w08-A-roles-tab');
        });

        // ---- made: a context made on "Create Journal" ("Create Press", "Create Server"), left not enabled
        await step('made', async (o) => {
            await asAdmin();
            const c = `${tag('u55k2m')}`; const name = `K2 made ${c}`;
            await go(page, app.url('/index.php/index/en/admin/contexts'));
            await page.getByRole('link', {name: `Create ${LV}`, exact: true}).click();
            const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first();
            await f.waitFor({timeout: T}); await sleep(700);
            const fill = (id, v) => f.locator(`[id^="${id}"]`).first().fill(v);
            await fill('context-name-control', name); await fill('context-acronym-control', 'KMD'); await fill('context-urlPath-control', c);
            await fill('context-contactName-control', 'Cora Create'); await fill('context-contactEmail-control', `${c}@mail.test`);
            await f.locator('select[id^="context-country-control"]').selectOption('CA');
            await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            await snap(page, 'm01-create-filled');
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: 90_000});
            await f.getByRole('button', {name: 'Save', exact: true}).last().click();
            o.status = (await w).status();
            await page.waitForURL(/admin\/wizard\/\d+/, {timeout: T}).catch(() => {}); await sleep(800); await idle(page);
            o.landed = page.url().replace(/^https?:\/\/[^/]+/, '');
            const [table, key] = {ojs: ['journals', 'journal_id'], omp: ['presses', 'press_id'], ops: ['servers', 'server_id']}[app.name];
            const id = o.id = Number(psql(app, `select ${key} from ${table} where path = '${c}'`));
            const wiz = async () => { await go(page, app.url(`/index.php/index/en/admin/wizard/${id}`)); return restrictTab(page); };
            const access = async () => { await go(page, app.url(`/index.php/${c}/en/management/settings/access`)); return tabStrips(page); };
            let pn = await wiz(); const u = await restrictFacts(pn); o.unticked = {text: u.text, boxes: u.boxes.length, buttons: u.buttons};
            await snap(page, 'm02-made-restrict-unticked', o.unticked);
            o.tabsUnticked = await access();
            o.tick = await siteTick(page, app, name, true, 'm03-made-site-ticked');
            pn = await wiz(); const k = await restrictFacts(pn); o.ticked = {boxes: k.boxes.map((b) => b.label), checked: k.boxes.filter((b) => b.checked).length, buttons: k.buttons};
            await snap(page, 'm04-made-restrict-ticked', o.ticked);
            o.tabsTicked = await access();
            await snap(page, 'm05-made-access-ticked');
        });

        // ---- restrict: Rule 12, Settings bullet 2, a page opened before the restriction
        await step('restrict', async (o) => {
            await signIn(mpage, `${t}m`, {contextPath: S.A});
            let n = await openNotify(mpage, app, S.A);
            o.before = {roles: await notifyRoles(n.panel), tabs: n.tabs};
            await snap(mpage, 'r01-A-notify-before', o.before);
            // the admin ticks Author and saves
            await asAdmin();
            await go(page, app.url(`/index.php/index/en/admin/wizard/${S.idA}`));
            let panel = await restrictTab(page);
            await panel.getByRole('checkbox', {name: 'Author', exact: true}).check();
            o.save = await saveVueForm(page, panel);
            o.samePage = await boxes(panel, 'disableBulkEmailUserGroups');
            await snap(page, 'r02-A-restrict-author-saved', {save: o.save});
            await page.reload(); await idle(page);
            panel = await restrictTab(page);
            o.afterReload = await boxes(panel, 'disableBulkEmailUserGroups');
            await snap(page, 'r03-A-restrict-after-reload', {boxes: o.afterReload});
            // the manager's page opened before: tick Author, send
            await fillNotify(mpage, n.panel, {roles: ['Author'], subject: `Stale restrict ${t}`, body: 'Stale page text.'});
            o.stale = await sendNotify(mpage, n.panel, 'r04-A-stale');
            o.stale.jobs = jobsWithMarker(app, `Stale restrict ${t}`);
            // reopened: Author gone
            n = await openNotify(mpage, app, S.A);
            o.reopened = {roles: await notifyRoles(n.panel)};
            await snap(mpage, 'r05-A-notify-reopened', o.reopened);
            // nothing else changed: the Roles tab, the Users list, another email to an author
            await mpage.getByRole('tab', {name: 'Roles', exact: true}).first().click(); await idle(mpage); await sleep(600);
            o.rolesTab = flat(await mpage.locator('[role="tabpanel"]:visible').last().innerText().catch(() => ''), 2500);
            await snap(mpage, 'r06-A-roles-tab-restricted');
            await mpage.getByRole('tab', {name: 'Users', exact: true}).first().click(); await idle(mpage); await sleep(800);
            const row = mpage.getByRole('table', {name: /^Current Users \(/}).locator('tbody tr').filter({hasText: E('a1')});
            o.a1Row = flat(await row.innerText().catch(() => ''), 300);
            // "Email" from the row menu to a1
            const ul = new UsersListPage(mpage, S.A);
            await ul.chooseAction(row, 'Email');
            const ew = new EmailUserWindow(mpage);
            await ew.expectOpen();
            await ew.subject.fill(`Other email ${t}`);
            await ew.typeBody('Another email from the journal.');
            const er = await ew.sendAndWait();
            o.otherEmail = {status: er.status()};
            await sleep(1000);
            o.otherEmail.mail = (await mailTo(app, E('a1'), `Other email ${t}`)).length;
            await snap(mpage, 'r07-A-other-email-sent', o.otherEmail);
            // the admin unticks Author; the manager's reopened tab offers it again
            await go(page, app.url(`/index.php/index/en/admin/wizard/${S.idA}`));
            panel = await restrictTab(page);
            await panel.getByRole('checkbox', {name: 'Author', exact: true}).uncheck();
            o.unsave = await saveVueForm(page, panel);
            await snap(page, 'r08-A-restrict-untick-saved', {save: o.unsave});
            n = await openNotify(mpage, app, S.A);
            o.again = {roles: await notifyRoles(n.panel)};
            await snap(mpage, 'r09-A-notify-again', o.again);
            // the far end: every role ticked
            const setAll = async (on) => { await go(page, app.url(`/index.php/index/en/admin/wizard/${S.idA}`)); const pn = await restrictTab(page); const cb = pn.locator('input[name="disableBulkEmailUserGroups"]'); for (let i = 0; i < await cb.count(); i++) await cb.nth(i).setChecked(on); return saveVueForm(page, pn); };
            o.all = {save: await setAll(true)};
            await snap(page, 'r10-A-restrict-all-saved');
            n = await openNotify(mpage, app, S.A);
            o.all.present = n.present; o.all.roles = await notifyRoles(n.panel); o.all.panel = flat(await n.panel.innerText(), 600);
            await snap(mpage, 'r11-A-notify-none-offered', o.all);
            await fillNotify(mpage, n.panel, {subject: `None offered ${t}`, body: 'Nobody.'});
            o.all.send = await sendNotify(mpage, n.panel, 'r12-A-none-offered');
            o.all.undo = await setAll(false);
            n = await openNotify(mpage, app, S.A);
            o.all.back = (await notifyRoles(n.panel)).length;
        });

        // ---- order: is the list's order fixed? The manager edits one installed role, then the three lists are read again
        await step('order', async (o) => {
            const stages = {ojs: ['Submission', 'Review', 'Copyediting', 'Production'], omp: ['Submission', 'Internal Review', 'External Review', 'Copyediting', 'Production'], ops: ['Production']}[app.name];
            await signIn(mpage, `${t}m`, {contextPath: S.A}); await asAdmin();
            const rt = new RolesTab(mpage, S.A, {stages});
            const read = async (l) => {
                const x = {};
                await go(page, app.url(`/index.php/index/en/admin/wizard/${S.idA}`));
                x.disable = (await boxes(await restrictTab(page), 'disableBulkEmailUserGroups')).map((b) => b.label);
                await snap(page, `o-${l}-disable-roles`);
                x.notify = await notifyRoles((await openNotify(mpage, app, S.A)).panel);
                await rt.goto(); x.rolesTab = await rt.rowNames();
                await snap(mpage, `o-${l}-roles-tab`);
                x.sameNotify = JSON.stringify(x.disable) === JSON.stringify(x.notify);
                x.sameRolesTab = JSON.stringify(x.disable) === JSON.stringify(x.rolesTab);
                return x;
            };
            o.before = await read('before');
            await rt.goto();
            const w = await rt.openEdit('Author');
            await w.abbrevBox().fill('AUX');
            o.save = (await w.save()).status();
            o.after = await read('after');
            o.moved = JSON.stringify(o.before.disable) !== JSON.stringify(o.after.disable);
        });

        // ---- send: Side effects (recipients, the email, queued, preferences)
        await step('send', async (o) => {
            // a1 unticks every "Enable"; a2 keeps them and ticks every "Do not send me an email"
            o.prefs = {};
            for (const [k, mode] of [['a1', 'off'], ['a2', 'noemail']]) {
                await signIn(mpage, `${t}${k}`, {contextPath: S.A});
                o.prefs[k] = await setPrefs(mpage, app, S.A, mode);
                await snap(mpage, `s01-${k}-prefs-after`, o.prefs[k]);
            }
            // the principal contact as the manager sees it
            await signIn(mpage, `${t}m`, {contextPath: S.A});
            await go(mpage, app.url(`/index.php/${S.A}/en/management/settings/context`));
            const ct = mpage.getByRole('tab', {name: 'Contact', exact: true}).first();
            await ct.click().catch(() => {}); await idle(mpage); await sleep(600);
            o.contact = flat(await mpage.locator('[role="tabpanel"]:visible').last().innerText().catch(() => ''), 1500);
            o.contactValues = await mpage.locator('[role="tabpanel"]:visible input').evaluateAll((els) => els.map((e) => ({name: e.name, value: e.value}))).catch(() => []);
            await snap(mpage, 's02-A-contact');
            // the send: Author + Reader, Copy ticked
            const subject = `Office closed ${t}`;
            const n = await openNotify(mpage, app, S.A);
            o.roles = await notifyRoles(n.panel);
            await fillNotify(mpage, n.panel, {roles: ['Author', 'Reader'], subject, body: 'Dear {$recipientName}, the office is closed.', copy: true});
            await n.panel.frameLocator('iframe').first().locator('body').click(); await mpage.keyboard.press('Control+End');
            await mpage.keyboard.press('Enter'); await mpage.keyboard.press('Control+b'); await mpage.keyboard.type('See you on Monday & after.'); await sleep(300);
            o.copyLabel = flat(await n.panel.locator('label').filter({has: mpage.locator('input[name="copy"]')}).innerText().catch(() => ''), 200);
            o.typedBody = await mpage.evaluate(() => { const e = ((window.tinymce && window.tinymce.get()) || []).find((x) => /body/.test(x.id)); return e ? e.getContent() : null; });
            o.send = await sendNotify(mpage, n.panel, 's03-A-send');
            // before the jobs run
            o.jobsRightAfter = jobsWithMarker(app, subject);
            o.mailBeforeJobs = {a1: (await mailTo(app, E('a1'), subject)).length, m: (await mailTo(app, E('m'), subject)).length};
            // between the send and the jobs: a5 disabled, a7 removed, a6's address changed
            const ul = new UsersListPage(mpage, S.A);
            await go(mpage, app.url(`/index.php/${S.A}/en/management/settings/access`)); await sleep(800);
            const tbl = mpage.getByRole('table', {name: /^Current Users \(/});
            await ul.chooseAction(tbl.locator('tbody tr').filter({hasText: E('a5')}), 'Disable User');
            const dw = new DisableUserWindow(mpage, 'Disable Eva Epsilon');
            await dw.expectForm(); await dw.ok();
            o.a5Row = flat(await tbl.locator('tbody tr').filter({hasText: E('a5')}).innerText().catch(() => ''), 300);
            await ul.chooseAction(tbl.locator('tbody tr').filter({hasText: E('a7')}), 'Remove User');
            const rd = new RemoveUserDialog(mpage);
            await rd.expectOpen();
            o.a7Remove = (await rd.ok()).status();
            await sleep(600);
            o.a7Row = flat(await tbl.locator('tbody tr').filter({hasText: E('a7')}).innerText().catch(() => ''), 300);
            await snap(mpage, 's04-A-users-after-disable-remove', {a5: o.a5Row, a7: o.a7Row});
            // a6's address, changed by the Site Administrator (Hosted Journals › Settings wizard › Users › Edit User)
            await asAdmin();
            await go(page, app.url(`/index.php/index/en/admin/wizard/${S.idA}`));
            await page.getByRole('tab', {name: 'Users', exact: true}).first().click();
            const gp = page.locator('[role="tabpanel"]:visible').filter({has: page.locator('.pkp_controllers_grid')}).last();
            await gp.locator('tr.gridRow').first().waitFor({timeout: T}); await idle(page); await sleep(400);
            const grow = gp.locator('tr.gridRow').filter({hasText: E('a6')}).first();
            await grow.locator('a.show_extras').click();
            await grow.locator('xpath=following-sibling::tr[1]').locator('a').filter({hasText: /^\s*Edit User\s*$/}).first().click();
            const uf = page.locator('form#userDetailsForm').last();
            await uf.waitFor({timeout: T}); await idle(page); await sleep(600);
            await uf.locator('input[name="email"]').fill(`${t}a6new@mail.test`);
            await uf.getByRole('button', {name: 'OK', exact: true}).click();
            o.a6Edited = await page.getByText('User edited.').first().waitFor({timeout: 8000}).then(() => true).catch(() => false);
            await sleep(800);
            await snap(page, 's05-a6-address-changed', {edited: o.a6Edited});
            o.jobsBeforeDrain = jobsWithMarker(app, subject);
            o.drain = await drain(app);
            await sleep(1500);
            const who = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'r1', 'm', 'se', 'as', 'rv'];
            o.counts = {};
            for (const k of who) o.counts[k] = (await mailTo(app, E(k), subject)).length;
            o.counts.a6new = (await mailTo(app, `${t}a6new@mail.test`, subject)).length;
            const m1 = (await mailTo(app, E('a1'), subject))[0];
            if (m1) { o.a1Mail = await full(app, m1.ID); }
            const m2 = (await mailTo(app, E('a2'), subject))[0];
            if (m2) o.a2Mail = await full(app, m2.ID);
            const mm = (await mailTo(app, E('m'), subject))[0];
            if (mm) o.mMail = await full(app, mm.ID);
        });

        // ---- copy: td2 and A5. cm is outside "Author", ma holds it; "Copy" never touched, ticked, ticked and unticked
        await step('copy', async (o) => {
            for (const who of ['cm', 'ma']) {
                await signIn(mpage, `${t}${who}`, {contextPath: S.C});
                const r = o[who] = {};
                const runs = [['never', 'Author'], ['ticked', 'Author'], ['unticked', 'Author'], ...(who === 'cm' ? [['mgrrole', V.mgr]] : [])];
                for (const [mode, role] of runs) {
                    const subject = `Copy ${mode} ${t}${who}`;
                    const n = await openNotify(mpage, app, S.C);
                    await fillNotify(mpage, n.panel, {roles: [role], subject, body: `Copy ${mode}.`, copy: mode !== 'never'});
                    const box = n.panel.locator('input[name="copy"]');
                    if (mode === 'unticked') await box.uncheck();
                    r[mode] = {box: await box.isChecked()};
                    const x = await sendNotify(mpage, n.panel, `c-${who}-${mode}`);
                    Object.assign(r[mode], {window: x.window, response: x.response, queued: x.queued, jobUsers: jobUsers(app, subject)});
                }
                r.drain = await drain(app);
                for (const [mode] of runs) {
                    const subject = `Copy ${mode} ${t}${who}`;
                    r[mode].mail = {}; for (const k of ['cm', 'ma', 'ca']) r[mode].mail[k] = await mailCount(app, E(k), subject);
                }
            }
        });

        // ---- late: what changes between "Send Email" and the jobs
        await step('late', async (o) => {
            const subject = `Gap first ${t}`;
            await signIn(mpage, `${t}gm`, {contextPath: S.G});
            let n = await openNotify(mpage, app, S.G);
            await fillNotify(mpage, n.panel, {roles: ['Author'], subject, body: 'Gap text.'});
            o.send = await sendNotify(mpage, n.panel, 'l01-G-send');
            o.jobUsers = jobUsers(app, subject);
            const ul = new UsersListPage(mpage, S.G);
            const list = async () => { await go(mpage, app.url(`/index.php/${S.G}/en/management/settings/access`)); await sleep(800); };
            const row = (k) => mpage.getByRole('table', {name: /^Current Users \(/}).locator('tbody tr').filter({hasText: E(k)});
            await list(); o.g2 = await endRole(mpage, ul, row('g2'), 'Author', 'l02-g2');
            await list(); await ul.chooseAction(row('g3'), 'Remove User'); const rm = new RemoveUserDialog(mpage); await rm.expectOpen(); o.g3 = (await rm.ok()).status(); await sleep(600);
            await list(); await ul.chooseAction(row('g4'), 'Enable User');
            const dw = new DisableUserWindow(mpage, 'Enable Gwen Enabled'); await dw.expectForm(); await dw.ok();
            // g5 joins: Profile > "Roles" > "Author"
            await signIn(page, `${t}g5`, {contextPath: S.G});
            await go(page, app.url(`/index.php/${S.G}/en/user/profile/roles`));
            const rf = page.locator('form#rolesForm'); await rf.waitFor({timeout: T});
            await rf.locator('#userGroups .section').first().getByRole('checkbox', {name: 'Author', exact: true}).check();
            const sv = page.waitForResponse((r) => r.request().method() === 'POST' && /save-roles/.test(r.url()), {timeout: T}).catch(() => null);
            await rf.getByRole('button', {name: 'Save', exact: true}).click(); const svr = await sv; o.g5 = svr ? svr.status() : null; await sleep(600);
            await snap(page, 'l04-g5-joined');
            // the principal contact changes too
            await go(mpage, app.url(`/index.php/${S.G}/en/management/settings/context`));
            await mpage.getByRole('tab', {name: 'Contact', exact: true}).first().click(); await idle(mpage); await sleep(400);
            const cp = mpage.locator('[id="contact"]').first();
            for (const [k, v] of [['contactName', 'K2 New Office'], ['contactEmail', `${t}newoffice@mail.test`], ['supportName', 'K2 Support'], ['supportEmail', `${t}support@mail.test`]]) await cp.locator(`input[name="${k}"]`).fill(v);
            o.contact = await saveVueForm(mpage, cp);
            await snap(mpage, 'l05-G-contact-changed', o.contact);
            await list(); o.rows = {}; for (const k of ['g1', 'g2', 'g3', 'g4', 'g5']) o.rows[k] = flat(await row(k).innerText().catch(() => ''), 200);
            await snap(mpage, 'l06-G-users-in-the-gap', o.rows);
            o.stillQueued = jobsWithMarker(app, subject);
            o.drain = await drain(app);
            const counts = async (sb) => { const c = {}; for (const k of ['g1', 'g2', 'g3', 'g4', 'g5']) c[k] = await mailCount(app, E(k), sb); return c; };
            o.first = await counts(subject);
            o.from = ((await mailTo(app, E('g1'), subject))[0] || {}).From;
            // control: the same send again, everyone as they are now
            const s2 = `Gap second ${t}`;
            n = await openNotify(mpage, app, S.G);
            await fillNotify(mpage, n.panel, {roles: ['Author'], subject: s2, body: 'Second text.'});
            o.send2 = await sendNotify(mpage, n.panel, 'l07-G-second');
            await drain(app);
            o.second = await counts(s2);
            o.from2 = ((await mailTo(app, E('g1'), s2))[0] || {}).From;
        });

        // ---- sitecopy: "Copy" of a Site Administrator with Reader alone, then of a second one with no role in the journal
        await step('sitecopy', async (o) => {
            const adminMail = psql(app, "select email from users where username = 'admin'");
            o.adminMail = adminMail;
            const held = () => psql(app, `select string_agg(ug.role_id::text, ',') from user_user_groups x join user_groups ug using (user_group_id) join users us on us.user_id = x.user_id where us.username = 'admin' and ug.context_id = ${S.idS} and (x.date_end is null or x.date_end > now())`);
            const users = async (p) => { await go(p, app.url(`/index.php/${S.S}/en/management/settings/access`)); await sleep(800); return p.getByRole('table', {name: /^Current Users \(/}).locator('tbody tr').filter({hasText: adminMail}); };
            const send = async (l, who, mail) => {
                const x = {held: held()}; const subject = `Site copy ${l} ${t}`;
                await signIn(page, who);
                // where a Site Administrator without a manager-level role reaches the page: Users management's note td1
                for (const address of ['management/settings/access', 'management/access']) {
                    await go(page, app.url(`/index.php/${S.S}/en/${address}#notify`)); await sleep(1500); x.address = address;
                    if (!/authorizationDenied/.test(page.url())) break;
                }
                const err = page.getByRole('dialog').filter({hasText: 'The current role does not have access'}).last();
                x.errorDialog = flat(await err.innerText({timeout: 1500}).catch(() => null), 200);
                if (x.errorDialog) { await err.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(700); }
                x.tabs = await tabStrips(page);
                x.present = await page.getByRole('tab', {name: 'Notify', exact: true}).count(); await snap(page, `sc-${l}-page`, x); if (!x.present) return x;
                await page.getByRole('tab', {name: 'Notify', exact: true}).click(); await sleep(300);
                const panel = page.locator('[id="notify"]').first();
                await fillNotify(page, panel, {roles: ['Author'], subject, body: `Site copy ${l}.`, copy: true});
                x.copyLabel = flat(await panel.locator('label').filter({has: page.locator('input[name="copy"]')}).innerText().catch(() => ''), 200);
                x.send = await sendNotify(page, panel, `sc-${l}`); x.jobUsers = jobUsers(app, subject);
                x.drain = await drain(app);
                x.mail = {sender: await mailCount(app, mail, subject), author: await mailCount(app, E('sa'), subject)};
                return x;
            };
            o.asManager = await send('manager', 'admin', adminMail);
            await asAdmin(); const r1 = await users(page);
            o.endManager = await endRole(page, new UsersListPage(page, S.S), r1, V.mgr, 'sc-admin-manager');
            o.readerAlone = await send('reader', 'admin', adminMail);
            // a second Site Administrator, with no role in this journal (users.md: no screen makes one); the row goes again
            const uid = psql(app, `select user_id from users where username = '${t}sx'`);
            psql(app, `insert into user_user_groups (user_group_id, user_id, date_start, masthead) select user_group_id, ${uid}, now() - interval '1 day', 0 from user_groups where role_id = 1 and context_id is null`);
            try { o.noRole = await send('norole', `${t}sx`, E('sx')); }
            finally { psql(app, `delete from user_user_groups where user_id = ${uid} and user_group_id in (select user_group_id from user_groups where role_id = 1 and context_id is null)`); }
        });

        // ---- groups: 50 and 51 recipients
        await step('groups', async (o) => {
            await signIn(mpage, `${t}lm`, {contextPath: S.L});
            const s50 = `Groups fifty ${t}`;
            let n = await openNotify(mpage, app, S.L);
            await fillNotify(mpage, n.panel, {roles: ['Author'], subject: s50, body: 'Fifty.'});
            o.send50 = await sendNotify(mpage, n.panel, 'g01-L-send50');
            o.jobs50 = jobsWithMarker(app, s50);
            o.drain50 = await drain(app);
            const s51 = `Groups fiftyone ${t}`;
            n = await openNotify(mpage, app, S.L);
            await fillNotify(mpage, n.panel, {roles: ['Author', 'Reader'], subject: s51, body: 'Fifty-one.'});
            o.send51 = await sendNotify(mpage, n.panel, 'g02-L-send51');
            o.jobs51 = jobsWithMarker(app, s51);
            o.drain51 = await drain(app);
            await sleep(2000);
            const q = async (s) => (await app.mail._get('/api/v1/search', {query: `subject:"${s}"`, limit: '1'})).messages_count;
            o.mail50 = await q(s50);
            o.mail51 = await q(s51);
            o.lrOnly51 = (await mailTo(app, E('lr'), s51)).length;
        });

        // ---- kept: Rule 13, Settings bullet 1 (the journal unticked, a page opened before)
        await step('kept', async (o) => {
            await signIn(mpage, `${t}rm`, {contextPath: S.R});
            let n = await openNotify(mpage, app, S.R);
            o.before = {present: n.present, roles: n.present ? await notifyRoles(n.panel) : null};
            await snap(mpage, 'k01-R-notify-before', o.before);
            await asAdmin();
            await go(page, app.url(`/index.php/index/en/admin/wizard/${S.idR}`));
            let panel = await restrictTab(page);
            o.restrictBefore = await boxes(panel, 'disableBulkEmailUserGroups');
            await snap(page, 'k02-R-restrict-before', {boxes: o.restrictBefore});
            const site = (label, tick) => siteTick(page, app, S.names.R, tick, `k03-site-${label}`);
            o.untick = await site('untick', false);
            // the wizard now: the sentence only
            await go(page, app.url(`/index.php/index/en/admin/wizard/${S.idR}`));
            panel = await restrictTab(page);
            o.restrictUnticked = await restrictFacts(panel);
            await snap(page, 'k04-R-restrict-unticked', {facts: o.restrictUnticked});
            // the manager's page opened before: tick the manager role, send
            await fillNotify(mpage, n.panel, {roles: [V.mgr], subject: `Stale unticked ${t}`, body: 'Stale unticked.'});
            o.stale = await sendNotify(mpage, n.panel, 'k05-R-stale-send');
            o.stale.jobs = jobsWithMarker(app, `Stale unticked ${t}`);
            n = await openNotify(mpage, app, S.R);
            o.unticked = {present: n.present, tabs: n.tabs};
            await snap(mpage, 'k06-R-access-unticked', o.unticked);
            // ticked again
            o.retick = await site('retick', true);
            await go(page, app.url(`/index.php/index/en/admin/wizard/${S.idR}`));
            panel = await restrictTab(page);
            o.restrictAfter = await boxes(panel, 'disableBulkEmailUserGroups');
            await snap(page, 'k07-R-restrict-after', {boxes: o.restrictAfter});
            n = await openNotify(mpage, app, S.R);
            o.after = {present: n.present, roles: n.present ? await notifyRoles(n.panel) : null};
            await snap(mpage, 'k08-R-notify-after', o.after);
        });

        // ---- access: the wizard address typed by one account per level; the manager's own Settings pages
        await step('access', async (o) => {
            const accts = [['m', 'manager'], ['se', 'subEditor'], ['as', 'assistant'], ['a1', 'author'], ['r1', 'reader']];
            if (V.rvKey) accts.push(['rv', 'reviewer']);
            o.typed = {};
            for (const [k, lvl] of accts) {
                await signIn(mpage, `${t}${k}`, {contextPath: S.A});
                const out = {};
                for (const [nm, p] of [['wizard', `/index.php/index/en/admin/wizard/${S.idA}`], ['wizardCtx', `/index.php/${S.A}/en/admin/wizard/${S.idA}`], ['siteSettings', '/index.php/index/en/admin/settings']]) {
                    const resp = await go(mpage, app.url(p));
                    const body = flat(await mpage.locator('body').innerText().catch(() => ''), 300);
                    out[nm] = {status: resp ? resp.status() : null, url: mpage.url().replace(/^https?:\/\/[^/]+/, ''), restrictTab: await mpage.getByRole('tab', {name: 'Restrict Bulk Emails'}).count(), body};
                }
                await snap(mpage, `a01-typed-${lvl}`, out);
                o.typed[lvl] = out;
            }
            // the manager's own Settings pages: any "Disable Roles" / "Restrict Bulk Emails"?
            await signIn(mpage, `${t}m`, {contextPath: S.A});
            o.ownPages = {};
            for (const p of ['context', 'website', 'workflow', 'distribution', 'access']) {
                await go(mpage, app.url(`/index.php/${S.A}/en/management/settings/${p}`)); await sleep(500);
                const html = await mpage.content();
                o.ownPages[p] = {disableRoles: /Disable Roles/.test(html), restrict: /Restrict Bulk Emails/.test(html), field: /disableBulkEmailUserGroups/.test(html)};
            }
            await snap(mpage, 'a02-manager-access-page');
        });

        // ---- site: Settings bullet 1 read-only (a box per hosted context, defaults)
        await step('site', async (o) => {
            await asAdmin();
            await go(page, app.url('/index.php/index/en/admin/contexts'));
            o.hostedRows = await page.locator('tr.gridRow').count();
            o.hostedPaging = flat(await page.locator('.gridPaging, [class*="paging"]').first().innerText().catch(() => ''), 200);
            await go(page, app.url('/index.php/index/en/admin/settings'));
            await page.locator('#setup-button').first().click().catch(() => {});
            await page.locator('#bulkEmails-button').first().click();
            await idle(page); await sleep(500);
            const sp = page.locator('[role="tabpanel"]:visible').filter({has: page.locator('input[name="enableBulkEmails"]')}).last();
            const b = await boxes(sp, 'enableBulkEmails');
            o.boxCount = b.length;
            o.ticked = b.filter((x) => x.checked).length;
            o.publicknowledge = b.filter((x) => /Public Knowledge/i.test(x.label));
            o.mine = b.filter((x) => x.label.includes(t));
            o.dbContexts = psql(app, `select count(*) from ${app.name === 'ojs' ? 'journals' : app.name === 'omp' ? 'presses' : 'servers'}`);
            o.panelHead = flat(await sp.innerText().catch(() => ''), 900);
            await snap(page, 'st01-site-bulk-emails', {boxCount: o.boxCount, ticked: o.ticked});
            await loc(page, 'Site Settings › Bulk Emails: a context\'s box', sp.locator('input[name="enableBulkEmails"]'));
        });

        // ---- entry: the Reference addresses typed
        await step('entry', async (o) => {
            await asAdmin();
            await go(page, app.url('/index.php/index/en/admin/settings#setup/bulkEmails'));
            await sleep(600);
            o.siteHash = {url: page.url().replace(/^https?:\/\/[^/]+/, ''), strips: await tabStrips(page)};
            await snap(page, 'e01-site-hash', o.siteHash);
            await signIn(mpage, `${t}m`, {contextPath: S.A});
            await go(mpage, app.url(`/index.php/${S.A}/en/management/settings/access#notify`));
            await sleep(600);
            o.notifyHash = {url: mpage.url().replace(/^https?:\/\/[^/]+/, ''), strips: await tabStrips(mpage)};
            await snap(mpage, 'e02-notify-hash', o.notifyHash);
        });
        // ---- tasks: after the sends, does the manager get anything besides the "queued" line and the copy?
        await step('tasks', async (o) => {
            await signIn(mpage, `${t}m`, {contextPath: S.A});
            await go(mpage, app.url(`/index.php/${S.A}/en/dashboard/editorial`)); await sleep(800);
            o.header = flat((await snap(mpage, 't01-manager-header')).text.header, 400);
            const tasks = mpage.getByRole('button', {name: /Tasks/}).first();
            o.tasksButton = flat(await tasks.innerText().catch(() => ''), 80);
            await tasks.click().catch(() => {}); await idle(mpage); await sleep(800);
            o.tasksWindow = flat(await mpage.getByRole('dialog').last().innerText().catch(() => ''), 800);
            await snap(mpage, 't02-manager-tasks', {tasks: o.tasksWindow});
        });
    } finally {
        record('k2-summary', R);
        await second.close().catch(() => {});
        await close();
    }
});
