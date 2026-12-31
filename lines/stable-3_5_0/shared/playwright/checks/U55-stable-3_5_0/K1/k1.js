// U55 on stable-3_5_0, claim check, chunk K1: the "Notify" tab of Settings › Users & Roles, on all three apps.
// Spec: lines/stable-3_5_0/docs/specs/U55-notify-users.md: Purpose and Actors (10-42), the "Notify" tab's fields
// (43-57), Rules 1-10 (67-136), Cross-feature (213-223), td1, register A1-A4 and the footnotes they cite.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U55-stable-3_5_0 PROBE_AGENT=ccK1 \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U55-stable-3_5_0/K1/k1.js      (then PROBE_RUN=s2)
//   PART=dataset … the same: A3's figures on PKP's default test data (a copy of dataset fleet 1's database, loaded once by
//   fleet-prep --dataset 1 on this line)
//
// No bin/app-lock.sh in front: the script seeds its contexts on the fleet and copies it (the kit's ownServer()) under the
// app's shared lock, then gives the lock up and drives the copy alone, so it runs no job of the fleet's queue and
// saves the site's "Bulk Emails" list on its own copy only.
// PART=a,b narrows (every part of a run is seeded): gate, form, window, refuse, sent, nobody, leave, stale, roles, td1,
// extra ("Jump to next error", the browser's Back in a browser that keeps left pages, a copy alone to no member); the
// emails (`mail`) are read last, after the copy's queue has run. Facts: facts-<part>-<run>-<app>.json, one try each per
// step ("FAILED" in a fact = the step stopped); snapshots <part>-*.
const path = require('path');
const {spawn, execFileSync} = require('child_process');
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, tag, sql, ownServer} = require('../../../probe');

const ROOT = path.resolve(process.cwd());
const ALL = ['gate', 'form', 'window', 'refuse', 'sent', 'nobody', 'leave', 'stale', 'roles', 'td1', 'extra', 'mail'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 3000) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const COPY = /^Send a copy of this email to me at /;

const takeLock = (app) => new Promise((resolve, reject) => {
    const h = spawn('bin/app-lock.sh', ['shared', app.name, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) resolve(() => h.stdin.end()); });
});

// --------------------------------------------------------------------------------------------- reading and pressing
const settle = async (page, ms = 400) => { await Promise.race([idle(page).catch(() => {}), sleep(8000)]); await sleep(ms); };
const panel = (page) => page.locator('#notify');
const tabs = async (page) => (await page.getByRole('tab').allInnerTexts().catch(() => [])).map((x) => flat(x, 60));
const selected = async (page) => flat(await page.locator('[role="tab"][aria-selected="true"]').first().innerText({timeout: 1500}).catch(() => null), 60);
const saveButton = (page) => panel(page).getByRole('button', {name: 'Save', exact: true});
const win = (page) => page.getByRole('dialog').last();
const access = (ctx, short) => `/index.php/${ctx}/en/management/${short ? '' : 'settings/'}access`;

async function open(page, ctx, {hash = '', short = false} = {}) {
    await page.goto('about:blank'); // an address that differs in its hash alone would not load the page again
    const r = await page.goto(`${access(ctx, short)}${hash}`).catch((e) => e);
    await settle(page);
    return {status: r && r.status ? r.status() : String(r), url: page.url(), tabs: await tabs(page), selected: await selected(page), body: flat(await page.locator('body').innerText().catch(() => ''), 500)};
}
const editorReady = (page) => page.waitForFunction(() => ((window.tinymce && window.tinymce.get()) || []).some((e) => /notifyUsers-body/.test(e.id) && e.initialized), undefined, {timeout: T});
async function openNotify(page, ctx, o) {
    const a = await open(page, ctx, o);
    await page.getByRole('tab', {name: 'Notify', exact: true}).click();
    await saveButton(page).waitFor({timeout: T});
    await editorReady(page);
    await settle(page, 200);
    return a;
}
async function form(page) {
    const p = panel(page);
    if (!(await p.count())) return {present: false};
    const boxes = await p.locator('input[name="userGroupIds"]').evaluateAll((els) => els.map((e) => ({label: e.closest('label').innerText.trim(), checked: e.checked})));
    const save = saveButton(page);
    return {
        present: true,
        offered: boxes.map((b) => b.label),
        ticked: boxes.filter((b) => b.checked).map((b) => b.label),
        copy: await p.locator('input[name="copy"]').evaluateAll((els) => els.map((e) => ({label: e.closest('label').innerText.trim(), checked: e.checked}))),
        subject: await p.locator('input[name="subject"]').inputValue({timeout: 500}).catch(() => null),
        body: await page.evaluate(() => { const e = ((window.tinymce && window.tinymce.get()) || []).filter((x) => /notifyUsers-body/.test(x.id)).pop(); return e ? e.getContent() : null; }).catch(() => null),
        save: (await save.count()) ? ((await save.isEnabled()) ? 'enabled' : 'greyed') : 'none',
        errors: await p.locator('.pkpFieldError').evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => { const f = e.closest('.pkpFormField'); return `${((f && f.querySelector('legend, label')) || {innerText: '?'}).innerText.trim()} > ${e.innerText.trim()}`; })),
        foot: flat(await p.locator('.pkpFormPage__footer').innerText({timeout: 500}).catch(() => null), 400),
        queued: flat(await p.getByText(/successfully queued/).first().innerText({timeout: 500}).catch(() => null), 300),
    };
}
const box = (page, name) => panel(page).getByRole('checkbox', {name, exact: typeof name === 'string'});
const subject = (page) => panel(page).getByRole('textbox', {name: 'Subject', exact: true});
const editor = (page) => panel(page).frameLocator('iframe').first().locator('body');
async function type(page, text) { await editorReady(page); await editor(page).click(); await page.keyboard.type(text); await sleep(300); }
async function wipe(page) { await editor(page).click(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.press('Delete'); await sleep(300); }
async function fill(page, {roles = [], subj, text, copy}) {
    for (const r of roles) await box(page, r).check();
    if (subj != null) await subject(page).fill(subj);
    if (text != null) await type(page, text);
    if (copy) await box(page, COPY).check();
}
async function confirm(page) {
    await saveButton(page).click();
    const d = win(page);
    await d.waitFor({timeout: T});
    await sleep(300);
    return {text: flat(await d.innerText(), 500), title: flat(await d.getByRole('heading').first().innerText({timeout: 1000}).catch(() => null)), buttons: (await d.getByRole('button').evaluateAll((els) => els.map((e) => e.innerText.trim() || `[${e.getAttribute('aria-label') || e.className}]`)))};
}
async function closed(page) { await win(page).waitFor({state: 'hidden', timeout: 5000}).catch(() => {}); await sleep(700); }
async function cancel(page) { await win(page).getByRole('button', {name: 'Cancel', exact: true}).click(); await closed(page); }
/** "Send Email" in the window: the answer, and when notices, "Saved" and the window's own end show and go (ms after the press). */
async function send(page, {watch = 0, dbl = false} = {}) {
    const answers = [];
    const on = async (r) => { if (/\/api\/v1\/_email/.test(r.url())) answers.push({status: r.status(), body: flat(await r.text().catch(() => null), 400)}); };
    page.on('response', on);
    await page.evaluate(() => {
        const t0 = Date.now(), seen = {}; window.__seen = seen; clearInterval(window.__iv);
        const mark = (k) => { seen[k] = seen[k] || {from: Date.now() - t0}; seen[k].to = Date.now() - t0; };
        window.__iv = setInterval(() => {
            document.querySelectorAll('.app__notifications .pkpNotification').forEach((e) => e.offsetParent && mark(`notice: ${e.innerText.replace(/\s+/g, ' ').trim()}`));
            const s = document.querySelector('#notify .pkpFormPage__status'); if (s && s.innerText.trim()) mark(`beside the button: ${s.innerText.replace(/\s+/g, ' ').trim()}`);
            if (document.querySelector('[role="dialog"]')) mark('window');
        }, 50);
    });
    const b = win(page).getByRole('button', {name: 'Send Email', exact: true});
    if (dbl) await b.dblclick(); else await b.click();
    for (let i = 0; i < 100 && !answers.length; i++) await sleep(100);
    await sleep(dbl ? 1500 : 500);
    const now = await form(page);
    if (watch) await sleep(watch);
    const seen = await page.evaluate(() => { clearInterval(window.__iv); return window.__seen; }).catch(() => null);
    page.off('response', on);
    return {answers, now, seen};
}
/** The accounts the queued jobs with this subject carry. */
function jobs(app, needle) {
    const out = sql(app, `select payload from jobs where payload like '%${needle}%' order by id`);
    if (!out) return [];
    return out.split('\n').map((p) => { const m = p.match(/userIds\\?";a:\d+:\{([^}]*)\}/); return m ? [...m[1].matchAll(/i:\d+;i:(\d+);/g)].map((x) => sql(app, `select username from users where user_id = ${x[1]}`)).sort() : p.slice(0, 200); });
}
const roleNames = async (page) => (await page.locator('#roleGridContainer tbody tr.gridRow:visible [id$="-name"] .label').allInnerTexts()).map((x) => flat(x, 80));

// ---------------------------------------------------------------------------------------------
forEachApp(async (fleet) => {
    const isOPS = fleet.name === 'ops', isOJS = fleet.name === 'ojs';
    if (PARTS.includes('dataset')) return dataset(fleet);
    const word = {ojs: 'journal', omp: 'press', ops: 'server'}[fleet.name];
    const C = {}, custom = [{key: 'nobody', level: 'author', name: 'Nobody role', abbrev: 'NOB'}, {key: 'idle', level: 'reader', name: 'Idle role', abbrev: 'IDL'}, {key: 'cmgr', level: 'manager', name: 'Custom manager', abbrev: 'CMG'}];
    const person = (t, u, roles, g, f, more = {}) => ({username: `${t}${u}`, roles, givenName: g, familyName: f, ...more});
    const basic = (t) => [person(t, 'mgr', ['manager'], 'Mira', 'Manager'), person(t, 'aa', ['author'], 'Alma', 'Active'), person(t, 'rd', ['reader'], 'Rene', 'Reader')];
    const release = await takeLock(fleet);
    let own;
    try {
        const ctx = async (k, body) => { const t = tag(`u55k1${k.toLowerCase()}`); const r = await fleet.api.createContext({tag: t, ...body(t)}); C[k] = {path: t, id: r.contextId}; };
        await ctx('A', (t) => ({bulkEmails: true, customRoles: custom, users: [
            ...basic(t),
            person(t, 'ab', ['author'], 'Bert', 'Disabled', {disabled: true}),
            person(t, 'ac', [], 'Cleo', 'Ended', {pastRoles: [{role: 'author'}]}),
            person(t, 'ad', ['author', 'reader'], 'Dora', 'Both'),
            person(t, 'ae', ['author'], 'Enno', 'Endslater'),
            person(t, 'af', ['author'], 'Fred', 'Startslater'),
            person(t, 'id', ['idle'], 'Ida', 'Idle', {disabled: true}),
            person(t, 'cm', ['cmgr'], 'Carl', 'Custommgr'),
            person(t, 'se', ['sectionEditor'], 'Sami', 'Section'),
            person(t, 'as', [isOPS ? 'editorialBoardMember' : 'copyeditor'], 'Asta', 'Assistant'),
            ...(isOPS ? [] : [person(t, 'ed', ['editor'], 'Edda', 'Editor'), person(t, 'pe', ['productionEditor'], 'Pete', 'Production'), person(t, 'rv', ['externalReviewer'], 'Rolf', 'Reviewer')]),
            ...(isOJS ? [person(t, 'sm', ['subscriptionManager'], 'Suse', 'Subs')] : []),
        ]}));
        await ctx('B', (t) => ({bulkEmails: true, customRoles: [custom[0]], disableBulkEmailRoles: ['reader', 'nobody'], users: basic(t)}));
        await ctx('U', (t) => ({users: basic(t)}));
        await ctx('S', (t) => ({bulkEmails: true, users: basic(t)}));
        await ctx('T', (t) => ({bulkEmails: true, customRoles: [custom[0]], users: [...basic(t), person(t, 'a2', ['author'], 'Anna', 'Second')]}));
        await ctx('N', (t) => ({bulkEmails: true, users: basic(t)}));
        await ctx('R', (t) => ({bulkEmails: true, users: [...basic(t), {username: 'admin', roles: ['reader']}]}));
        own = await ownServer(fleet);
    } finally { release(); }
    const app = own.app;
    try {
        sql(app, 'delete from jobs'); // the fleet's own queued jobs, copied: they are the fleet's to run
        for (const [u, set] of [['ae', "date_end = now() + interval '30 days'"], ['af', "date_start = now() + interval '30 days'"]]) sql(app, `update user_user_groups set ${set} where user_id = (select user_id from users where username = '${C.A.path}${u}')`);
        for (const k of ['N', 'R']) sql(app, `delete from user_user_groups where user_id = 1 and user_group_id in (select user_group_id from user_groups where context_id = ${C[k].id} and role_id = 16)`);
        record('state', {contexts: C, adminRolesLeft: sql(app, `select g.context_id, g.role_id from user_user_groups u join user_groups g using (user_group_id) where u.user_id = 1 order by 1, 2`)});
        const A = C.A.path;

        const part = async (name, fn) => {
            if (!PARTS.includes(name)) return;
            const F = {}, browsers = [], asked = [];
            const user = async (who, ctx) => {
                const l = await launch(app); browsers.push(l);
                l.page.on('dialog', async (d) => { asked.push({type: d.type(), message: d.message(), url: l.page.url()}); await d.accept().catch(() => {}); });
                for (let i = 0; ; i++) { try { await signIn(l.page, who, ctx ? {contextPath: ctx} : {}); break; } catch (e) { if (i === 2) throw e; await sleep(3000); } } // a slow landing page passes the login helper's 15 s
                await settle(l.page, 100);
                return l.page;
            };
            const done = async (page) => { const i = browsers.findIndex((b) => b.page === page); await browsers.splice(i, 1)[0].close(); };
            const snap = async (page, n) => { const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)})); record(`${name}-${n}`, s); await shot(page, `${name}-${n}`, {viewport: true}).catch(() => {}); return s; };
            const step = async (n, f) => { try { const r = await f(); if (r !== undefined) F[n] = r; } catch (e) { F[n] = {...(F[n] || {}), FAILED: String(e.message).slice(0, 700)}; console.log(`[k1] ${app.name} ${name} ${n} FAILED ${String(e.message).split('\n')[0].slice(0, 200)}`); } F.asked = asked; record(`facts-${name}`, F); };
            const t0 = Date.now();
            try { await fn({F, user, done, snap, step}); } catch (e) { F.FAILED = String(e.stack).slice(0, 900); console.log(`[k1] ${app.name} ${name} FAILED ${e.message}`); record(`facts-${name}`, F); } finally { for (const b of browsers) await b.close().catch(() => {}); }
            console.log(`[k1] ${app.name} ${name} ${Math.round((Date.now() - t0) / 1000)} s`);
        };

        const lanes = [
            // who opens the page and meets the tab; what a manager gets at the Site Administrator's addresses
            [() => part('gate', async ({user, done, snap, step}) => {
                const levels = ['mgr', ...(isOPS ? [] : ['ed', 'pe']), 'admin', 'cm', 'se', 'as', ...(isOPS ? [] : ['rv']), 'aa', 'rd', ...(isOJS ? ['sm'] : [])];
                for (const k of levels) await step(k, async () => {
                    const page = await user(k === 'admin' ? 'admin' : `${A}${k}`, A), o = {};
                    o.menu = await page.locator('a[href*="/management/settings/access"]').count();
                    o.plain = await open(page, A); o.hash = await open(page, A, {hash: '#notify'});
                    await snap(page, k);
                    if (o.hash.tabs.includes('Notify') && k !== 'mgr') { // a send of each manager's own, to nobody but the copy
                        await editorReady(page); await fill(page, {roles: ['Nobody role'], subj: `${A} level ${k}`, text: `From ${k}.`, copy: true});
                        o.copy = (await form(page)).copy; o.window = await confirm(page); const s = await send(page); o.sent = {answers: s.answers, queued: s.now.queued}; o.jobs = jobs(app, `${A} level ${k}`);
                    }
                    await done(page);
                    return o;
                });
                await step('unticked', async () => { const page = await user(`${C.U.path}mgr`, C.U.path); const o = {plain: await open(page, C.U.path), hash: await open(page, C.U.path, {hash: '#notify'})}; await snap(page, 'unticked'); return o; });
                await step('typed', async () => {
                    const page = await user(`${A}mgr`, A), o = {};
                    for (const [k, p] of [['siteSettings', '/index.php/index/en/admin/settings'], ['wizard', `/index.php/index/en/admin/wizard/${C.A.id}`], ['wizardInContext', `/index.php/${A}/en/admin/wizard/${C.A.id}`]]) { await page.goto(p).catch(() => {}); await settle(page); o[k] = {url: page.url(), body: flat(await page.locator('body').innerText(), 300)}; }
                    for (const p of ['context', 'website', 'workflow', 'distribution', 'access']) { await page.goto(`/index.php/${A}/en/management/settings/${p}`); await settle(page); const html = await page.content(); o[p] = {tabs: await tabs(page), restriction: /Disable Roles|Restrict Bulk Emails|disableBulkEmailUserGroups/.test(html)}; }
                    return o;
                });
                await step('contact', async () => { const page = await user(`${A}mgr`, A); await page.goto(`/index.php/${A}/en/management/settings/context#contact`); await settle(page); const o = {name: await page.locator('input[name="contactName"]').inputValue(), email: await page.locator('input[name="contactEmail"]').inputValue()}; await snap(page, 'contact'); return o; });
            })],
            [
                () => part('form', async ({user, snap, step}) => {
                    const page = await user(`${A}mgr`, A); let offered;
                    await step('open', async () => {
                        const o = await openNotify(page, A), p = panel(page); o.form = await form(page); offered = o.form.offered; await snap(page, 'open');
                        o.text = flat(await p.innerText()); o.toolbar = await p.locator('.tox-tbtn').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') || e.title));
                        o.requiredMarks = await p.locator('.pkpFormFieldLabel__required, [aria-required="true"], [required]').count(); o.labels = await p.locator('legend, label.pkpFormFieldLabel').evaluateAll((els) => els.map((e) => e.innerHTML.replace(/\s+/g, ' ').trim().slice(0, 200)));
                        o.subject = await subject(page).evaluate((e) => `${e.tagName} ${e.type}`); o.emailBoxHeight = await p.locator('.tox-tinymce').evaluate((e) => e.getBoundingClientRect().height);
                        o.buttons = await p.getByRole('button').evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => e.innerText.trim() || e.getAttribute('aria-label')));
                        o.order = await p.locator('input[name="userGroupIds"], input[name="subject"], .tox-tinymce, input[name="copy"], .pkpFormPage__footer button').evaluateAll((els) => [...new Set(els.map((e) => e.name || (e.tagName === 'BUTTON' ? e.innerText.trim() : 'body')))]);
                        await loc(page, 'Notify: role box', box(page, 'Author')); await loc(page, 'Notify: Subject', subject(page)); await loc(page, 'Notify: Copy', box(page, COPY)); await loc(page, 'Notify: Save', saveButton(page));
                        return o;
                    });
                    await step('icons', async () => { // each icon button pressed on typed text
                        const o = {}, mod = 'ControlOrMeta+a'; await type(page, 'word');
                        for (const b of ['Bold', 'Italic', 'Superscript', 'Subscript']) { await editor(page).click(); await page.keyboard.press(mod); await panel(page).getByRole('button', {name: b, exact: true}).click(); await sleep(200); o[b] = (await form(page)).body; await panel(page).getByRole('button', {name: b, exact: true}).click(); await sleep(200); }
                        await editor(page).click(); await page.keyboard.press(mod); await panel(page).getByRole('button', {name: 'Insert/edit link', exact: true}).click(); await sleep(700);
                        o.link = flat(await page.locator('.tox-dialog').innerText().catch(() => null), 300); await snap(page, 'link'); await page.locator('.tox-dialog').getByRole('button', {name: 'Cancel', exact: true}).click(); return o;
                    });
                    await step('enter', async () => { // the Enter key in "Subject"
                        let sent = 0; page.on('request', (r) => { if (/api\/v1\/_email/.test(r.url())) sent++; }); await subject(page).fill('typed'); await subject(page).press('Enter'); await sleep(1200);
                        return {sent, windows: await page.getByRole('dialog').count(), url: page.url(), subject: (await form(page)).subject};
                    });
                    await step('rolesTab', async () => {
                        await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await settle(page, 800); const names = await roleNames(page); await snap(page, 'roles-tab');
                        return {names, sameNames: JSON.stringify([...names].sort()) === JSON.stringify([...offered].sort()), sameOrder: JSON.stringify(names) === JSON.stringify(offered), count: names.length};
                    });
                    await step('restricted', async () => { const q = await user(`${C.B.path}mgr`, C.B.path); await openNotify(q, C.B.path); const f = await form(q); await snap(q, 'restricted'); return {...f, text: flat(await panel(q).innerText())}; });
                }),
                () => part('window', async ({user, snap, step}) => {
                    const page = await user(`${A}mgr`, A); await openNotify(page, A); const o = {};
                    const total = (n, on, off = []) => step(n, async () => { for (const r of on) await box(page, r).check(); const w = await confirm(page); await snap(page, n); await cancel(page); for (const r of off) await box(page, r).uncheck(); return w; });
                    await total('empty', []);
                    await total('reader', ['Reader'], ['Reader']);
                    await total('author', ['Author']);
                    await step('typed', async () => { await fill(page, {subj: `${A} cancelled`, text: 'Cancel keeps this.'}); });
                    await total('authorReader', ['Reader']);
                    await total('authorReaderCopy', [COPY]);
                    await step('afterCancel', async () => { const f = await form(page); await snap(page, 'after-cancel'); return f; });
                    await step('escape', async () => { await confirm(page); await page.keyboard.press('Escape'); await closed(page); return {open: await page.getByRole('dialog').count(), form: await form(page)}; });
                    await step('beside', async () => { if (!(await page.getByRole('dialog').count())) await confirm(page); await page.mouse.click(5, 450); await sleep(900); const n = await page.getByRole('dialog').count(); if (n) await cancel(page); return {open: n}; });
                    await step('untick', async () => { for (const r of ['Author', 'Reader', COPY]) await box(page, r).uncheck(); });
                    await total('nobody', ['Nobody role'], ['Nobody role']);
                    await total('onlyDisabled', ['Idle role'], ['Idle role']);
                    await total('oneMember', ['Custom manager'], ['Custom manager']);
                    await total('manager', [(await form(page)).offered.find((x) => /manager$/i.test(x) && x !== 'Custom manager')], []);
                    o.jobs = jobs(app, `${A} cancelled`); await step('jobsAfterCancel', async () => o.jobs);
                }),
            ],
            [
                () => part('refuse', async ({user, snap, step}) => {
                    const page = await user(`${A}mgr`, A); await openNotify(page, A);
                    await step('empty', async () => { const w = await confirm(page); const s = await send(page, {watch: 7000}); await snap(page, 'empty'); return {w, ...s, later: await form(page)}; });
                    await step('jump', async () => { const b = panel(page).getByRole('button', {name: 'Jump to next error'}); const o = []; for (let i = 0; i < 4 && (await b.count()); i++) { await b.click(); await sleep(400); o.push(await page.evaluate(() => { const e = document.activeElement; return `${e.tagName} ${e.getAttribute('name') || e.id}`; })); } await snap(page, 'jump'); return o; });
                    await step('subject', async () => { await subject(page).fill(`${A} refused`); await sleep(300); return form(page); });
                    await step('subjectEmail', async () => { await type(page, 'Typed after a refusal.'); return form(page); });
                    await step('all', async () => { await box(page, 'Author').check(); await sleep(300); await snap(page, 'all'); return form(page); });
                    await step('one', async () => { await wipe(page); const w = await confirm(page); const s = await send(page, {watch: 6500}); await snap(page, 'one'); return {w, ...s}; });
                    await step('changedAndBack', async () => { await subject(page).fill('other'); const a = await form(page); await type(page, 'x'); const b = await form(page); await wipe(page); const c = await form(page); return {otherField: a, typed: b, wipedAgain: c}; });
                    await step('blanks', async () => { await subject(page).fill('   '); await type(page, '   '); const w = await confirm(page); const s = await send(page); await snap(page, 'blanks'); return {w, ...s}; });
                    await step('reload', async () => { await page.reload(); await settle(page); await editorReady(page); return {selected: await selected(page), form: await form(page), jobs: jobs(app, `${A} refused`)}; });
                }),
                () => part('leave', async ({F, user, snap, step}) => {
                    const page = await user(`${A}mgr`, A), typed = {roles: ['Author'], subj: `${A} left`, text: 'Typed, then left.', copy: true};
                    const menu = async (what) => { const l = page.locator(`nav a[href*="/management/settings/${what}"]`).first(); if (!(await l.isVisible().catch(() => false))) { await page.getByRole('navigation').getByText('Settings', {exact: true}).first().click(); await sleep(500); } await l.click(); await page.waitForURL(new RegExp(`settings/${what}`), {timeout: T}); await settle(page); };
                    for (const caret of ['in the box', 'out of it']) await step(`caret ${caret}`, async () => {
                        const o = {}; await page.goto(`/index.php/${A}/en/management/settings/website`); await settle(page); await menu('access');
                        await page.getByRole('tab', {name: 'Notify', exact: true}).click(); await editorReady(page); await fill(page, typed); o.filled = await form(page);
                        await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await settle(page); o.tabLeft = await page.getByRole('dialog').count(); await page.getByRole('tab', {name: 'Site Access Options', exact: true}).click(); await sleep(300); await page.getByRole('tab', {name: 'Notify', exact: true}).click(); await sleep(400); o.back = await form(page); await snap(page, `tab-back-${caret.slice(0, 2)}`);
                        if (caret === 'in the box') { await subject(page).click(); await page.keyboard.type('!'); } else await page.locator('h1').first().click();
                        const n = F.asked ? F.asked.length : 0; await menu('website'); o.left = {url: page.url(), windows: await page.getByRole('dialog').count(), asked: (F.asked || []).slice(n)};
                        await page.goBack(); await settle(page); await editorReady(page).catch(() => {}); o.browserBack = {url: page.url(), selected: await selected(page), form: await form(page)}; await snap(page, `browser-back-${caret.slice(0, 2)}`);
                        o.backWindow = await confirm(page); o.backSent = await send(page, {watch: 1500}); await snap(page, `browser-back-sent-${caret.slice(0, 2)}`); // what the page itself holds of what Back shows
                        await openNotify(page, A); o.openedAgain = await form(page); return o;
                    });
                    await step('jobs', async () => jobs(app, `${A} left`));
                }),
            ],
            [
                () => part('sent', async ({user, snap, step}) => {
                    const page = await user(`${A}mgr`, A);
                    await step('one', async () => { await openNotify(page, A); await fill(page, {roles: ['Author'], subj: `${A} one role`, text: 'Office closed.'}); const w = await confirm(page); const s = await send(page, {watch: 6000}); await snap(page, 'line');
                        const p = panel(page), o = {w, ...s, text: flat(await p.innerText()), html: flat(await p.evaluate((e) => e.innerHTML), 900), controls: await p.locator('a, button').evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => { const c = getComputedStyle(e); return `${e.tagName} ${e.innerText.trim()} ${c.color} ${c.textDecorationLine} ${c.backgroundColor} ${c.borderTopWidth}`; })), jobs: jobs(app, `${A} one role`)};
                        await loc(page, 'Notify: queued line', p.getByText(/successfully queued/)); await loc(page, 'Notify: Send another email', p.getByRole('button', {name: 'Send another email'})); return o; });
                    await step('tabs', async () => { for (const t of ['Users', 'Roles', 'Site Access Options', 'ORCID', 'Notify']) { await page.getByRole('tab', {name: t, exact: true}).click(); await sleep(400); } return form(page); });
                    await step('another', async () => { const nav = page.waitForEvent('load', {timeout: T}); await panel(page).getByRole('button', {name: 'Send another email'}).click(); await nav; await settle(page); await editorReady(page); await snap(page, 'another'); return {url: page.url(), selected: await selected(page), form: await form(page)}; });
                    await step('two', async () => { await fill(page, {roles: ['Author', 'Reader'], subj: `${A} two roles`, text: 'Library hours.', copy: true}); const w = await confirm(page); const s = await send(page); return {w, ...s, jobs: jobs(app, `${A} two roles`)}; });
                    await step('reload', async () => { await page.reload(); await settle(page); await editorReady(page); return {selected: await selected(page), form: await form(page)}; });
                    await step('double', async () => { await fill(page, {roles: ['Reader'], subj: `${A} double press`, text: 'Pressed twice.'}); await confirm(page); const s = await send(page, {dbl: true}); await snap(page, 'double'); return {...s, jobs: jobs(app, `${A} double press`)}; });
                }),
                () => part('nobody', async ({user, snap, step}) => {
                    const page = await user(`${A}mgr`, A);
                    for (const [n, role] of [['nobody', 'Nobody role'], ['disabled', 'Idle role']]) await step(n, async () => { await openNotify(page, A); await fill(page, {roles: [role], subj: `${A} to ${n}`, text: 'To no one.'}); const w = await confirm(page); await win(page).waitFor(); const s = await send(page); await snap(page, `${n}-at-once`); await sleep(7000); await snap(page, `${n}-later`); return {w, ...s, seen: undefined, later: await form(page), jobs: jobs(app, `${A} to ${n}`)}; });
                    await step('savedFor', async () => { await openNotify(page, A); await fill(page, {roles: ['Nobody role'], subj: `${A} to nobody timed`, text: 'To no one.'}); await confirm(page); return (await send(page, {watch: 7000})).seen; });
                    await step('copy', async () => { await openNotify(page, A); await fill(page, {roles: ['Nobody role'], subj: `${A} to nobody and a copy`, text: 'To no one but me.', copy: true}); const w = await confirm(page); const s = await send(page); await snap(page, 'copy'); return {w, ...s, jobs: jobs(app, `${A} to nobody and a copy`)}; });
                }),
            ],
            [
                () => part('stale', async ({user, snap, step}) => {
                    const S = C.S.path, page = await user(`${S}mgr`, S), adm = await user('admin');
                    const restrict = async (role, on) => { await adm.goto('about:blank'); await adm.goto(`/index.php/index/en/admin/wizard/${C.S.id}#restrictBulkEmails`); await settle(adm); const w = adm.locator('[id="restrictBulkEmails"]').first(); if (!(await w.isVisible())) await adm.getByRole('tab', {name: 'Restrict Bulk Emails', exact: true}).click(); await w.getByRole('checkbox', {name: role, exact: true}).setChecked(on); await w.getByRole('button', {name: 'Save', exact: true}).click(); await w.getByText('Saved', {exact: true}).waitFor({timeout: T}); await snap(adm, `admin-${role}-${on}`); };
                    const site = async (on) => { await adm.goto('about:blank'); await adm.goto('/index.php/index/en/admin/settings#setup/bulkEmails'); await settle(adm); const f = adm.locator('[id="bulkEmails"]').first(); if (!(await f.isVisible())) await adm.getByRole('tab', {name: 'Bulk Emails', exact: true}).click(); const b = f.locator(`input[name="enableBulkEmails"][value="${C.S.id}"]`); await b.setChecked(on); await f.getByRole('button', {name: 'Save', exact: true}).click(); await f.getByText('Saved', {exact: true}).waitFor({timeout: T}); await snap(adm, `admin-site-${on}`); };
                    await step('restricted', async () => { await openNotify(page, S); await restrict('Author', true); const o = {offered: (await form(page)).offered.includes('Author')}; await fill(page, {roles: ['Author', 'Reader'], subj: `${S} restricted`, text: 'Too late.'}); o.w = await confirm(page); Object.assign(o, await send(page, {watch: 6500})); await snap(page, 'restricted'); o.jobs = jobs(app, `${S} restricted`); return o; });
                    await step('rolesChanged', async () => { await subject(page).fill(`${S} restricted after`); const a = (await form(page)).save; await box(page, 'Author').uncheck(); const b = (await form(page)).save; const w = await confirm(page); const s = await send(page); return {otherFieldChanged: a, rolesChanged: b, w, ...s, jobs: jobs(app, `${S} restricted after`)}; });
                    await step('reopened', async () => { await openNotify(page, S); return (await form(page)).offered.includes('Author'); });
                    await step('unticked', async () => { await site(false); const o = {tabStillThere: (await tabs(page)).includes('Notify')}; await fill(page, {roles: ['Reader'], subj: `${S} unticked`, text: 'Too late again.'}); o.w = await confirm(page); Object.assign(o, await send(page, {watch: 6500})); o.after = await form(page); await snap(page, 'unticked'); o.jobs = jobs(app, `${S} unticked`); await page.reload(); await settle(page); o.reloaded = {url: page.url(), tabs: await tabs(page), selected: await selected(page)}; return o; });
                    await step('tickedAgain', async () => { await site(true); const o = {openPage: (await tabs(page)).includes('Notify')}; await page.reload(); await settle(page); o.reloaded = (await tabs(page)).includes('Notify'); return o; });
                }),
                // a role made, renamed or removed on "Roles", and members changed, while "Notify" stands open
                () => part('roles', async ({user, snap, step}) => {
                    const {RolesTab} = require('../../../pages/RolesConfigurationPages.js');
                    const X = C.T.path, page = await user(`${X}mgr`, X), other = await user(`${X}mgr`, X), adm = await user('admin'), R = new RolesTab(page, X, {stages: []});
                    const wizard = async () => { await adm.goto('about:blank'); await adm.goto(`/index.php/index/en/admin/wizard/${C.T.id}#restrictBulkEmails`); await settle(adm); return adm.locator('[id="restrictBulkEmails"] input[name="disableBulkEmailUserGroups"]').evaluateAll((els) => els.map((e) => e.closest('label').innerText.trim())); };
                    await openNotify(other, X);
                    await step('created', async () => { await R.goto(); const w = await R.openCreate(); await w.chooseLevel(await w.level.locator('option').filter({hasText: /^\s*Author\s*$/}).innerText()); await w.nameBox().fill('Fresh role'); await w.abbrevBox().fill('FR'); await w.save(); await page.getByRole('tab', {name: 'Notify', exact: true}).click(); await sleep(500); const o = {samePage: (await form(page)).offered.includes('Fresh role')}; await snap(page, 'created-same-page'); await page.reload(); await settle(page); o.reloaded = (await form(page)).offered.includes('Fresh role'); o.wizard = (await wizard()).includes('Fresh role'); return o; });
                    await step('renamed', async () => { await R.goto(); const w = await R.openEdit('Fresh role'); await w.nameBox().fill('Renamed role'); await w.save(); await openNotify(page, X); const f = await form(page); return {offered: f.offered.filter((x) => /role$/.test(x)), wizard: (await wizard()).filter((x) => /role$/.test(x))}; });
                    await step('removed', async () => { await R.goto(); const d = await R.openRemove('Nobody role'); await d.okButton.click(); await settle(page, 800); await fill(other, {roles: ['Nobody role'], subj: `${X} removed`, text: 'To a role removed meanwhile.'}); const w = await confirm(other); const s = await send(other, {watch: 1000}); await snap(other, 'removed'); return {w, ...s, reopened: (await openNotify(other, X), (await form(other)).offered.includes('Nobody role'))}; });
                    await step('members', async () => { await openNotify(other, X); sql(app, `update users set disabled = 1 where username = '${X}a2'`); await fill(other, {roles: ['Author'], subj: `${X} members`, text: 'One account disabled meanwhile.'}); const w = await confirm(other); await send(other); await openNotify(other, X); await box(other, 'Author').check(); return {w, jobs: jobs(app, `${X} members`), reopened: (await confirm(other)).text}; });
                }),
            ],
            // the Site Administrator with no role in the context (N) and with Reader alone (R)
            [() => part('td1', async ({user, snap, step}) => {
                for (const k of ['N', 'R']) {
                    const X = C[k].path; let page, short;
                    const ok = async () => { const d = page.getByRole('dialog').filter({hasText: 'Error'}); const o = flat(await d.first().innerText({timeout: 2500}).catch(() => null), 200); if (o) { await d.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(700); } return o; };
                    await step(`${k} addresses`, async () => {
                        page = await user('admin', X); const o = {};
                        for (const s of [false, true]) { const a = await open(page, X, {short: s}); a.error = await ok(); a.tabs = await tabs(page); a.sideMenu = await page.locator('nav a[href*="/management/"], nav a[href*="/admin"]').count(); await snap(page, `${k}-${s ? 'short' : 'long'}`); const h = await open(page, X, {short: s, hash: '#notify'}); h.error = await ok(); h.tabs = await tabs(page); await snap(page, `${k}-${s ? 'short' : 'long'}-hash`); o[s ? 'short' : 'long'] = {plain: a, hash: h}; if (h.tabs.includes('Notify') && short === undefined) short = s; }
                        return o;
                    });
                    await step(`${k} send`, async () => {
                        await page.goto('about:blank'); await page.goto(access(X, short)); await settle(page); const o = {error: await ok()}; await page.getByRole('tab', {name: 'Notify', exact: true}).click(); await editorReady(page); o.form = await form(page);
                        await fill(page, {roles: ['Author'], subj: `${X} from admin`, text: 'From the Site Administrator.', copy: true}); o.w = await confirm(page); await snap(page, `${k}-window`); Object.assign(o, await send(page, {watch: 1500})); await snap(page, `${k}-sent`); o.windowsAfter = await page.getByRole('dialog').allInnerTexts(); o.jobs = jobs(app, `${X} from admin`);
                        const nav = page.waitForEvent('load', {timeout: T}); await panel(page).getByRole('button', {name: 'Send another email'}).click(); await nav; await settle(page); o.another = {error: await ok(), url: page.url(), selected: await selected(page), form: await form(page)}; await snap(page, `${k}-another`); return o;
                    });
                    await step(`${k} refused`, async () => { const w = await confirm(page); const s = await send(page, {watch: 1500}); return {w, ...s}; });
                }
            })],
        ];
        lanes.push([() => part('extra', async ({user, snap, step}) => {
            await step('jump', async () => { // where "Jump to next error" takes the page, by the mouse and by Enter
                const page = await user(`${A}mgr`, A), o = {}; await openNotify(page, A); await page.setViewportSize({width: 1280, height: 600}); await confirm(page); await send(page, {watch: 6000});
                const at = () => page.evaluate(() => ({scroll: Math.round(window.scrollY || document.scrollingElement.scrollTop), inView: [...document.querySelectorAll('#notify .pkpFieldError')].filter((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }).map((e) => e.innerText.trim()), tops: [...document.querySelectorAll('#notify .pkpFormField')].map((e) => Math.round(e.getBoundingClientRect().top)), focus: `${document.activeElement.tagName} ${document.activeElement.innerText.trim().slice(0, 30)}`}));
                const b = panel(page).getByRole('button', {name: 'Jump to next error'}), foot = async () => { await b.scrollIntoViewIfNeeded(); await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await sleep(300); };
                await foot(); o.before = await at(); for (const n of ['first', 'second', 'third']) { await foot(); await b.click(); await sleep(1200); o[n] = await at(); await snap(page, `jump-${n}`); }
                await foot(); await b.focus(); await page.keyboard.press('Enter'); await sleep(1200); o.enter = await at();
                await box(page, 'Author').check(); await subject(page).fill('typed'); await foot(); o.emailAloneBefore = await at(); await b.click(); await sleep(1200); o.emailAlone = await at(); await snap(page, 'jump-email-alone');
                await openNotify(page, A); await box(page, 'Author').check(); await type(page, 'Typed.'); await confirm(page); await send(page, {watch: 6000}); await foot(); await b.click(); await sleep(1200); o.subjectAlone = await at();
                o.ids = await page.evaluate(() => [...document.querySelectorAll('[id*="notifyUsers-body"]')].map((e) => { const r = e.getBoundingClientRect(); return `${e.tagName}#${e.id} ${Math.round(r.top + scrollY)} ${Math.round(r.height)}`; })); return o;
            });
            await step('copyToNobody', async () => { const X = C.N.path, page = await user('admin', X); await openNotify(page, X, {short: true}); await fill(page, {roles: ['Editorial Board Member'], subj: `${X} copy alone`, text: 'To no member.', copy: true}); const w = await confirm(page); const s = await send(page); await snap(page, 'copy-alone'); return {w, ...s, jobs: jobs(app, `${X} copy alone`)}; });
            await step('back', async () => { // Playwright starts Chromium without its store of left pages, which people's browsers have
                const o = {}, {chromium, firefox} = require(path.join(ROOT, 'node_modules/@playwright/test'));
                for (const kept of ['pagesNotKept', 'pagesKept', 'firefox']) {
                    const br = await (kept === 'firefox' ? firefox.launch() : chromium.launch(kept === 'pagesKept' ? {ignoreDefaultArgs: ['--disable-back-forward-cache']} : {})); try {
                        const page = await (await br.newContext({baseURL: app.baseURL, viewport: {width: 1280, height: 900}})).newPage(); await signIn(page, `${A}mgr`, {contextPath: A}); await settle(page);
                        const r = await page.goto(access(A)); await settle(page); const f = {cacheControl: r.headers()['cache-control'] || null}; await page.getByRole('tab', {name: 'Notify', exact: true}).click(); await editorReady(page); await fill(page, {roles: ['Author'], subj: `${A} back`, text: 'Typed.', copy: true});
                        await page.evaluate(() => { window.__same = true; }); await page.locator('nav a[href*="/management/settings/website"]').first().click(); await page.waitForURL(/settings\/website/); await settle(page); await page.goBack().catch(() => {}); await settle(page, 1500);
                        f.samePage = await page.evaluate(() => window.__same === true); f.form = await form(page); f.window = await confirm(page); o[kept] = f;
                    } finally { await br.close(); }
                } return o;
            });
        })]);
        // one page first: the copy's caches are empty, and pages asked for side by side while they fill can come without their tabs
        { const w = await launch(app, {record: false}); await signIn(w.page, `${A}mgr`, {contextPath: A}).catch(() => {}); await open(w.page, A); await w.close(); }
        // three lanes of parts at a time
        const queue = [...lanes]; await Promise.all([0, 1, 2].map(async () => { while (queue.length) for (const f of queue.shift()) await f(); }));

        await part('mail', async ({F, step}) => {
            await step('ran', async () => { const before = sql(app, 'select count(*) from jobs'); for (let i = 0; i < 5 && sql(app, 'select count(*) from jobs') !== '0'; i++) { execFileSync('php', ['lib/pkp/tools/jobs.php', 'work', '--stop-when-empty=1'], {cwd: app.root, env: {...process.env, PKP_CONFIG_FILE: app.configFile}, stdio: 'pipe', timeout: 200_000}); await sleep(1500); } return {before, after: sql(app, 'select count(*) from jobs'), failed: sql(app, "select count(*) from failed_jobs where payload like '%u55k1%'")}; });
            await sleep(2000);
            for (const [k, people] of [['A', ['mgr', 'aa', 'ab', 'ac', 'ad', 'ae', 'af', 'rd', 'id', 'ed', 'pe']], ['S', ['aa', 'rd']], ['T', ['aa', 'a2']], ['N', ['aa', 'rd', 'mgr']], ['R', ['aa', 'rd', 'mgr']]]) await step(k, async () => {
                const o = {};
                for (const p of people) { const r = await app.mail._search({to: `${C[k].path}${p}@mail.test`}); o[p] = (r.messages || []).map((m) => `${m.Subject.replace(C[k].path, '').trim()} | from ${m.From.Name} <${m.From.Address}> | to ${(m.To || []).map((t) => t.Address.replace(C[k].path, '')).join(',')}`).sort(); }
                const r = await app.mail._search({to: 'admin@mail.test', subject: C[k].path}); o.admin = (r.messages || []).map((m) => m.Subject.replace(C[k].path, '').trim()).sort(); return o;
            });
            F.word = word;
        });
    } finally { await own.close(); }
});

/** A3 on PKP's default test data: a copy of the dataset fleet, the one journal ticked on screen, two roles' totals. */
async function dataset(fleet) {
    // the loaded dataset's database and config stand in for the fleet's; its own server need not run
    const own = await ownServer({...fleet, db: `${fleet.db}_ds1`, configFile: fleet.configFile.replace(/config\.test\.inc\.php$/, 'config.test.ds1.inc.php')}), app = own.app, F = {};
    try {
        const {page, close} = await launch(app);
        await signIn(page, 'admin'); await page.goto('/index.php/index/en/admin/settings#setup/bulkEmails'); await settle(page);
        const f = page.locator('[id="bulkEmails"]').first(); if (!(await f.isVisible())) await page.getByRole('tab', {name: 'Bulk Emails', exact: true}).click();
        await f.locator('input[name="enableBulkEmails"]').first().check(); await f.getByRole('button', {name: 'Save', exact: true}).click(); await f.getByText('Saved', {exact: true}).waitFor({timeout: T});
        await openNotify(page, 'publicknowledge'); F.offered = (await form(page)).offered;
        for (const [k, on] of [['author', ['Author']], ['authorReader', ['Reader']], ['copy', [COPY]]]) { for (const r of on) await box(page, r).check(); F[k] = (await confirm(page)).text; record(`dataset-${k}`, await screen(page)); await cancel(page); }
        await fill(page, {subj: 'u55k1 dataset', text: 'Counted.'}); await confirm(page); await send(page); F.accounts = jobs(app, 'u55k1 dataset').map((x) => x.length); record('facts-dataset', F); await close();
    } finally { await own.close(); }
}
