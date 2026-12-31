// U56 on stable-3_5_0, claim check, chunk K1: Settings › Workflow › "Emails", on all three apps.
// Spec: lines/stable-3_5_0/docs/specs/U56-emails-management.md: the tab's fields (56-80), Rules 1-5 (117-204), Side effects
// (469-486), Settings bullets 1-8 and 10 (487-531, 537-543), register A1, A13, A14, OMP2, notes b, c, d, e, x, td1 (the tab), td2, td3.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U56-stable-3_5_0 PROBE_AGENT=ccK1 \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U56-stable-3_5_0/K1/k1.js      (then PROBE_RUN=s2)
//
// No bin/app-lock.sh in front: the script seeds its contexts on the fleet and copies it under the app's shared lock (which it
// takes itself), then gives the lock up and drives the copies: one at the fleet's settings, one with "allow_envelope_sender"
// on (part bounce), one with the rest of the [email] section set (part config).
// PART=a,b narrows (every part of a run is seeded): tab, leave, refuse, roles, sig, empty, rows, sends, side, sigall, lang,
// created, renamed, moved, bounce, config. Facts: facts-<part>-<run>-<app>.json, one try each per step ("FAILED" in a fact = the step
// stopped); snapshots <part>-<n>-<run>-<app>.json/.png.
const path = require('path');
const {spawn} = require('child_process');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, cli, ownServer} = require('../../../probe');

const ROOT = path.resolve(process.cwd());
const LINE = path.join(ROOT, 'lines/stable-3_5_0');
const ALL = ['tab', 'leave', 'refuse', 'roles', 'sig', 'empty', 'rows', 'sends', 'side', 'sigall', 'lang', 'created', 'renamed', 'moved', 'bounce', 'config'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const SIG = 'emailSetup-emailSignature-control';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 3000) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const lines = (s) => (s || '').split('\n').map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);

const takeLock = (app) => new Promise((resolve, reject) => {
    const h = spawn('bin/app-lock.sh', ['shared', app.name, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) resolve(() => h.stdin.end()); });
});

// --------------------------------------------------------------------------------------------- the tab
const settle = async (page, ms = 300) => { await Promise.race([idle(page).catch(() => {}), sleep(8000)]); await sleep(ms); };
const panel = (page) => page.locator('#emails');
const wf = (ctx, l = 'en') => `/index.php/${ctx}/${l}/management/settings/workflow`;
const mg = (ctx, l = 'en') => `/index.php/${ctx}/${l}/management/settings/manageEmails`;
async function pressTab(page) {
    await page.locator('#emails-button').click();
    await panel(page).locator('input[name="submissionAcknowledgement"]').first().waitFor({timeout: T});
    await page.waitForFunction((id) => !document.getElementById(id) || (window.tinymce && window.tinymce.get(id) && window.tinymce.get(id).initialized), SIG, {timeout: T}).catch(() => {});
    await settle(page);
}
async function openTab(page, app, ctx, l) { await page.goto(app.url(wf(ctx, l))); await settle(page); await pressTab(page); }
const read = (page) => page.evaluate((id) => {
    const p = document.querySelector('#emails'), vis = (e) => !!(e && e.getClientRects().length), t = (e) => (e.innerText || '').replace(/\s+/g, ' ').trim();
    const ed = window.tinymce && window.tinymce.get(id), field = document.getElementById(id) && document.getElementById(id).closest('.pkpFormField'), ifr = document.getElementById(`${id}_ifr`);
    const a = ifr && ifr.contentDocument && ifr.contentDocument.querySelector('a'), radios = {};
    [...p.querySelectorAll('input[type=radio]')].filter(vis).forEach((e) => { (radios[e.name] = radios[e.name] || []).push(`${e.checked ? '*' : ''}${t(e.closest('label'))}`); });
    return {
        radios, anyone: [...p.querySelectorAll('input[name="copySubmissionAckAddress"]')].filter(vis).map((e) => e.value)[0] ?? null,
        bounce: [...p.querySelectorAll('input[name="envelopeSender"]')].filter(vis).map((e) => e.value)[0] ?? null,
        signature: {label: [...p.querySelectorAll('.pkpFormFieldLabel, legend, label')].filter(vis).some((e) => t(e) === 'Signature'), box: vis(ifr), html: ed && field ? ed.getContent() : null, description: field ? t(field.querySelector('.pkpFormField__description') || field).slice(0, 200) : null,
            insert: [...p.querySelectorAll('button')].filter(vis).filter((b) => /Insert Content/.test(t(b))).length, toolbar: field ? [...field.querySelectorAll('.tox-toolbar__primary button, .tox-tbtn')].map((b) => b.getAttribute('aria-label') || b.getAttribute('title') || t(b)) : [], link: a ? {text: a.innerText, href: a.getAttribute('href')} : null},
        errors: [...p.querySelectorAll('.pkpFieldError')].filter(vis).map((e) => `${t((e.closest('.pkpFormField') || p).querySelector('legend, label') || {innerText: '?'})} > ${t(e)}`),
        foot: [...p.querySelectorAll('.pkpFormPage__footer')].map(t).join(' / '), save: [...p.querySelectorAll('.pkpFormPage__footer button')].filter(vis).map((b) => `${t(b)}${b.disabled ? ' (greyed)' : ''}`),
    };
}, SIG);
const radio = (page, name, i) => panel(page).locator(`input[name="${name}"]`).nth(i);
const pick = async (page, name, i) => { await radio(page, name, i).check(); await sleep(200); };
const anyone = (page) => panel(page).locator('input[name="copySubmissionAckAddress"]');
async function typeIn(page, id, text) {
    await page.waitForFunction((i) => window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized, id, {timeout: T});
    const body = page.frameLocator(`#${id}_ifr`).locator('body');
    await body.click(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.press('Delete');
    if (text) await body.pressSequentially(text, {delay: 5});
    await sleep(400);
}
async function save(page) {
    const isSave = (r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.method() !== 'GET';
    const got = page.waitForResponse((r) => isSave(r.request()), {timeout: 20_000}).catch(() => null);
    await panel(page).getByRole('button', {name: 'Save', exact: true}).click();
    const r = await got;
    const saved = await panel(page).locator('.pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({timeout: 5000}).then(() => true).catch(() => false);
    const j = r ? await r.json().catch(() => null) : null, sent = r ? (r.request().postData() || '') : '';
    const out = {status: r ? r.status() : null, saved, sentSignature: (sent.match(/"?emailSignature"?[=:][^&]{0,160}/) || [null])[0], answer: r && r.status() !== 200 ? j : {emailSignature: j && j.emailSignature}};
    await settle(page, 100);
    return {...out, now: await read(page)};
}

// --------------------------------------------------------------------------------------------- "Manage Emails"
async function openManage(page, app, ctx, l) { await page.goto(app.url(mg(ctx, l))); await settle(page); await page.locator('.listPanel__item').first().waitFor({timeout: T}); }
const rowNames = async (page) => (await page.locator('main .listPanel__itemTitle').allInnerTexts()).map((x) => flat(x));
const win = (page) => page.getByRole('dialog').last();
async function closeWin(page) { const d = win(page); await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(800); }
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
async function openRow(page, i) {
    const got = page.waitForResponse((r) => /api\/v1\/(mailables|emailTemplates)\//.test(r.url()) && r.request().method() === 'GET', {timeout: 20_000});
    await page.locator('main .listPanel__item').nth(i).getByRole('button').first().click();
    const r = await got, data = await r.json().catch(() => null), multi = /mailables/.test(r.url());
    await win(page).waitFor({timeout: T}); await settle(page, 150);
    return {multi, status: r.status(), templates: multi ? (data && data.emailTemplates) || [] : [data].filter(Boolean)};
}
async function openEmail(page, app, ctx, name, l) {
    await openManage(page, app, ctx, l);
    const i = (await rowNames(page)).indexOf(name);
    if (i < 0) return {absent: true};
    return openRow(page, i);
}
/** the "Edit Template" window on top: set what is given, "Save", the window gone */
async function template(page, {name, subject, body, locale = 'en'}) {
    const d = page.getByRole('dialog', {name: 'Edit Template'}).last();
    await d.waitFor({timeout: T});
    const id = `editEmailTemplate-body-control-${locale}`;
    await page.waitForFunction((i) => window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized, id, {timeout: T});
    if (name != null) await d.locator(`input[name="name-${locale}"]`).fill(name);
    if (subject != null) await d.locator(`input[name="subject-${locale}"]`).fill(subject);
    if (body != null) await typeIn(page, id, body);
    const got = page.waitForResponse((r) => /api\/v1\/emailTemplates/.test(r.url()) && r.request().method() !== 'GET', {timeout: 20_000}).catch(() => null);
    await d.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await got; await sleep(2200); await settle(page);
    return {status: r && r.status()};
}
async function editDefault(page, app, ctx, email, fields) {
    const o = await openEmail(page, app, ctx, email);
    if (o.absent) return o;
    if (o.multi) await win(page).getByRole('button', {name: 'Edit', exact: true}).first().click();
    const s = await template(page, fields);
    return {multi: o.multi, before: o.templates.map((x) => ({key: x.key, subject: x.subject})), ...s};
}
async function addTemplate(page, app, ctx, email, fields) {
    const o = await openEmail(page, app, ctx, email);
    if (o.absent || !o.multi) return o;
    await win(page).getByRole('button', {name: 'Add Template', exact: true}).click();
    return template(page, fields);
}
const stored = async (page, app, ctx, email) => { const o = await openEmail(page, app, ctx, email); return o.absent ? 'no row' : o.templates.map((x) => `${x.key}: ${x.name && x.name.en} / ${x.subject && x.subject.en}`); };

// ---------------------------------------------------------------------------------------------
forEachApp(async (fleet) => {
    const isOPS = fleet.name === 'ops', isOJS = fleet.name === 'ojs', isOMP = fleet.name === 'omp';
    const ACK = isOPS ? 'Submission Acknowledgement (Pending Moderation)' : 'Submission Confirmation', OTHER = 'Submission Confirmation (Other Authors)';
    const pages = path.join(LINE, 'apps', fleet.name, 'playwright/pages'), shared = path.join(LINE, 'shared/playwright/pages');
    const C = {}, need = (...p) => p.some((x) => PARTS.includes(x));
    const person = (t, u, roles, g, f, more = {}) => ({username: `${t}${u}`, roles, givenName: g, familyName: f, email: `${t}${u}@mail.test`, ...more});
    const release = await takeLock(fleet);
    let own, ownBounce, ownConfig;
    try {
        const ctx = async (k, body = {}, users = () => []) => {
            const t = tag(`u56vk1${k}`);
            const r = await fleet.api.createContext({tag: t, ...(isOPS ? {sections: [{abbrev: 'PRE', title: {en: 'Preprints'}, wordCount: 0}]} : {}), ...body, context: {contactName: 'Cora Contact', contactEmail: `${t}ct@mail.test`, acronym: 'KON', ...(body.context || {})}, users: [person(t, 'mg', ['manager'], 'Mira', 'Manager'), person(t, 'au', ['author'], 'Abel', 'Author'), ...users(t)]});
            C[k] = {path: t, id: r.contextId, name: r.name || null, D: {}};
        };
        const sub = async (k, d, more = {}) => {
            const c = C[k], title = `K1 ${k} ${d} ${c.path}`;
            const r = await fleet.api.createSubmission({tag: `${c.path}${d}`, context: c.path, submitter: `${c.path}au`, title, submitted: false, ...(isOJS ? {files: [{file: 'article.pdf'}]} : {}), ...more});
            c.D[d] = {id: r.submissionId, title, co: `${c.path}${d}co@mail.test`};
        };
        if (need('tab', 'leave', 'refuse')) for (const k of ['t', 'v', 'f']) await ctx(k);
        if (need('roles')) {
            const many = (t) => [person(t, 'cm', ['cmgr'], 'Carl', 'Custom'), person(t, 'se', ['sectionEditor'], 'Sami', 'Section'), person(t, 'as', [isOPS ? 'editorialBoardMember' : 'copyeditor'], 'Asta', 'Assistant'), person(t, 'rd', ['reader'], 'Rene', 'Reader'),
                ...(isOPS ? [] : [person(t, 'ed', ['editor'], 'Edda', 'Editor'), person(t, 'pe', ['productionEditor'], 'Pete', 'Production'), person(t, 'rv', ['externalReviewer'], 'Rolf', 'Reviewer')])];
            await ctx('o', {customRoles: [{key: 'cmgr', level: 'manager', name: 'Custom manager', abbrev: 'CMG'}]}, many);
            await ctx('n');
        }
        if (need('sig')) { await ctx('s'); for (const d of ['s0', 's1', 's2']) await sub('s', d); }
        if (need('empty')) { await ctx('e', {}, (t) => [person(t, 'm2', ['manager'], 'Mona', 'Second')]); await sub('e', 'e1'); }
        if (need('rows')) await ctx('r');
        if (need('sends')) { await ctx('d'); for (const d of ['d1', 'd2', 'd3', 'd4']) await sub('d', d); if (isOPS) for (const d of ['p1', 'p2']) await sub('d', d, {submitted: true}); }
        if (need('side')) { await ctx('x', {}, (t) => (isOPS ? [] : [person(t, 'rv', ['externalReviewer'], 'Rolf', 'Reviewer')])); await sub('x', 'x1', {submitted: true}); await sub('x', 'x2', {submitted: true}); if (!isOPS) await sub('x', 'x3', {submitted: true, decisions: ['sendExternalReview']}); }
        if (need('sigall')) await ctx('g');
        if (need('lang')) { await ctx('l', {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}}); await sub('l', 'l1', {submitted: true}); }
        if (need('renamed')) { await ctx('w'); await sub('w', 'w1'); }
        if (need('moved')) { await ctx('m'); await ctx('q'); await sub('m', 'm1'); if (isOPS) await sub('m', 'm2', {submitted: true}); }
        if (need('bounce')) { await ctx('b'); for (const d of ['b1', 'b2']) await sub('b', d); }
        if (need('config')) { await ctx('c'); await sub('c', 'c1'); }
        if (PARTS.some((p) => !['bounce', 'config'].includes(p))) own = await ownServer(fleet);
        if (need('bounce')) ownBounce = await ownServer(fleet, {config: [['email', 'allow_envelope_sender', 'On']]});
        if (need('config')) ownConfig = await ownServer(fleet, {config: [['email', 'default_envelope_sender', 'site-bounce@mail.test'], ['email', 'force_default_envelope_sender', 'On'], ['email', 'force_dmarc_compliant_from', 'On'], ['email', 'dmarc_compliant_from_displayname', "'%n via %s'"], ['email', 'require_validation', 'On'], ['email', 'validation_timeout', '3']]});
    } finally { release(); }
    for (const o of [own, ownBounce, ownConfig]) if (o) sql(o.app, 'delete from jobs'); // the fleet's own queued jobs, copied: they are the fleet's to run
    record('state', {contexts: C});

    const part = async (name, app, fn) => {
        if (!PARTS.includes(name)) return;
        const F = {}, browsers = [], asked = [], errs = [];
        const user = async (who, ctx) => {
            const l = await launch(app); browsers.push(l);
            l.page.on('dialog', async (d) => { asked.push({type: d.type(), message: d.message(), url: l.page.url()}); await d.accept().catch(() => {}); });
            l.page.on('pageerror', (e) => errs.push(String(e.message).slice(0, 200)));
            l.page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
            if (who) { for (let i = 0; ; i++) { try { await signIn(l.page, who, ctx ? {contextPath: ctx} : {}); break; } catch (e) { if (i === 2) throw e; await sleep(3000); } } await settle(l.page, 100); }
            return l.page;
        };
        const done = async (page) => { const i = browsers.findIndex((b) => b.page === page); await browsers.splice(i, 1)[0].close(); };
        const snap = async (page, n) => { const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)})); record(`${name}-${n}`, s); await shot(page, `${name}-${n}`).catch(() => {}); return s; };
        const step = async (n, f) => { const e0 = errs.length, a0 = asked.length; let r; try { r = await f(); } catch (e) { r = {FAILED: String(e.message).slice(0, 700)}; console.log(`[k1] ${app.name} ${name} ${n} FAILED ${String(e.message).split('\n')[0].slice(0, 200)}`); } if (r !== undefined) F[n] = r; if (errs.length > e0) (F.errors = F.errors || {})[n] = errs.slice(e0); if (asked.length > a0) (F.asked = F.asked || {})[n] = asked.slice(a0); record(`facts-${name}`, F); return r; };
        // ---- the wizard, from its address to "Submission complete", with one more contributor
        const submit = async (c, d, n) => {
            const D = c.D[d], page = await user(`${c.path}au`, c.path), since = new Date(Date.now() - 1000);
            await page.goto(app.url(`/index.php/${c.path}/en/submission?id=${D.id}`)); await settle(page);
            const add = async () => { // the "Contributors" step of the journal
                await page.getByRole('button', {name: 'Add Contributor', exact: true}).click();
                const f = page.locator('[data-cy="active-modal"]').last();
                await f.getByRole('textbox', {name: /^Given Name/}).first().fill('Cleo'); await f.getByRole('textbox', {name: /^Family Name/}).first().fill('Coauthor');
                await f.getByRole('textbox', {name: /^Email/}).fill(D.co); await f.getByRole('combobox', {name: /^Country/}).selectOption({label: 'Iceland'});
                const r = f.getByRole('radio', {name: 'Author', exact: true}); if (await r.count()) await r.first().check();
                await f.getByRole('button', {name: 'Save', exact: true}).click();
                await page.locator('.listPanel--contributor').getByText('Cleo Coauthor').first().waitFor({timeout: T}); await settle(page, 800);
            };
            if (isOJS) {
                const {SubmissionWizardPage} = require(path.join(pages, 'SubmissionWizardPage.js')), w = new SubmissionWizardPage(page, c.path);
                await w.continueTo('Upload Files'); await w.continueTo('Contributors'); await sleep(1000); await add(); await w.continueTo('For the Editors'); await w.continueToReview(D.id); await w.submitAndConfirm();
            } else {
                const W = require(path.join(pages, 'SubmissionWizardPages.js'));
                if (isOMP) await W.completeAndSubmitDraft(page, 'k1.txt', {contributors: [{givenName: 'Cleo', familyName: 'Coauthor', email: D.co}]});
                else await W.completeAndSubmitDraft(page, {galley: true, onContributors: add});
            }
            await snap(page, `submitted-${n || d}`); await done(page);
            return since;
        };
        // ---- one message to an address since a moment; the copy's queue is run once when nothing came
        const jobs = () => cli(app, 'lib/pkp/tools/jobs.php', ['work', '--stop-when-empty=1']);
        const mail = async (to, contains, since, ms = 12_000) => {
            let m = await app.mail.find({to, contains, since, timeoutMs: ms}).catch(() => null);
            if (!m) { await jobs(); m = await app.mail.find({to, contains, since, timeoutMs: ms}).catch(() => null); }
            if (!m) return 'none';
            const f = await app.mail.fullMessage(m.ID), html = (f.HTML || '').replace(/\r/g, '');
            return {subject: f.Subject, from: f.From && `${f.From.Name} <${f.From.Address}>`, replyTo: (f.ReplyTo || []).map((a) => `${a.Name} <${a.Address}>`), returnPath: f.ReturnPath, to: (f.To || []).map((a) => a.Address), bcc: (f.Bcc || []).map((a) => a.Address), tail: flat((f.Text || '').replace(/\r/g, '').trim().slice(-300)), html: html.trim().slice(-600), links: [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((x) => `${flat(x[2].replace(/<[^>]+>/g, ''), 60)} -> ${x[1]}`)};
        };
        const t0 = Date.now();
        try { await fn({F, app, user, done, snap, step, submit, mail, errs, asked}); } catch (e) { F.FAILED = String(e.stack).slice(0, 900); console.log(`[k1] ${app.name} ${name} FAILED ${e.message}`); record(`facts-${name}`, F); } finally { for (const b of browsers) await b.close().catch(() => {}); }
        console.log(`[k1] ${app.name} ${name} ${Math.round((Date.now() - t0) / 1000)} s`);
    };
    const A = own && own.app;
    // ---- the editorial side: the decision page of "Decline Submission" and its record
    const declineAt = async (page, app, c, id, l = 'en') => {
        await page.goto(app.url(`/index.php/${c.path}/${l}/dashboard/editorial?workflowSubmissionId=${id}`)); await settle(page);
        const b = page.getByRole('button', {name: 'Decline Submission', exact: true}).first();
        if (l === 'en') { await b.waitFor({timeout: T}); await b.click(); } else await page.goto(app.url(`/index.php/${c.path}/${l}/decision/record/${id}?decision=8`));
        await page.locator('.decision__footer').waitFor({timeout: T}); await settle(page);
        await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: T}).catch(() => {});
        await page.waitForFunction(() => { const i = document.querySelector('.pkpStep:not([hidden]) input[id*="subject"], input[id*="subject"]'); return i && i.value; }, undefined, {timeout: T}).catch(() => {});
        await sleep(500);
        return page.evaluate(() => { const i = document.querySelector('.pkpStep:not([hidden]) input[id*="subject"], input[id*="subject"]'), ed = ((window.tinymce && window.tinymce.get()) || []).map((e) => e.getContent().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 300)); return {subject: i && i.value, body: ed, templates: [...document.querySelectorAll('.composer__templates li, .composer__template')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()), buttons: [...document.querySelectorAll('.decision__footer button')].filter((e) => e.offsetParent).map((e) => e.innerText.trim())}; });
    };
    const recordDecision = async (page) => {
        for (let i = 0; i < 6 && await page.getByRole('button', {name: 'Continue', exact: true}).isVisible().catch(() => false); i++) { await page.getByRole('button', {name: 'Continue', exact: true}).click(); await settle(page, 600); }
        const got = page.waitForResponse((r) => /\/decisions$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
        await page.locator('.decision__footer button:visible').last().click();
        const r = await got; await settle(page, 800);
        return r && r.status();
    };

    // ---- Administration › "System Information": the configuration file's email section, as admin; and the address as a manager
    const sysInfo = async (app, user, snap, done, ctxPath) => {
        const at = '/index.php/index/en/admin/systemInfo', page = await user('admin'); await page.goto(app.url('/index.php/index/en/admin')); await settle(page); await page.getByRole('link', {name: 'System Information'}).first().click(); await settle(page); await snap(page, 'system-information');
        const o = {at: page.url().replace(app.baseURL, ''), h1: flat(await page.locator('main h1').first().innerText()), ...(await page.evaluate(() => { const t = (e) => (e ? e.innerText : '').replace(/\s+/g, ' ').trim(), tb = [...document.querySelectorAll('table')].find((x) => /allow_envelope_sender|require_validation/.test(x.innerText)); return {rows: tb ? [...tb.querySelectorAll('tr')].map((x) => [...x.children].map(t).join(' | ')).filter((x) => /smtp|sender|dmarc|validation|sendmail|^default|email/i.test(x)) : null, boxes: tb ? tb.querySelectorAll('input, select, button').length : null, headings: [...document.querySelectorAll('main h2, main h3')].map(t)}; }))}; await done(page);
        const m = await user(`${ctxPath}mg`, ctxPath); await m.goto(app.url(at)); await settle(m); await snap(m, 'system-information-manager'); o.manager = {at: m.url().replace(app.baseURL, ''), says: flat(await m.locator('body').innerText(), 300)}; await done(m); return o;
    };

    const lanes = [
        [
            () => part('tab', A, async ({user, snap, step, F}) => {
                const c = C.t, page = await user(`${c.path}mg`, c.path);
                await step('arrival', async () => { await openTab(page, A, c.path); await snap(page, 'arrival'); return {...(await read(page)), h1: await page.locator('main h1').first().innerText(), tabs: (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x)), lines: lines(await panel(page).innerText()), legends: (await panel(page).locator('.pkpFormGroup__legend, .pkpFormGroup__description').allInnerTexts()).map((x) => flat(x)), links: await panel(page).locator('a').evaluateAll((e) => e.map((x) => `${x.innerText.trim()} -> ${x.getAttribute('href')} [${x.target}]`))}; });
                await loc(page, 'Emails tab: "Signature" frame', page.locator(`#${SIG}_ifr`)); await loc(page, 'Emails tab: "Notify Anyone"', anyone(page)); await loc(page, 'Emails tab: a group heading', panel(page).locator('.pkpFormGroup__legend'));
                await step('insert', async () => {
                    await panel(page).getByRole('button', {name: 'Insert Content'}).click(); const d = page.getByRole('dialog', {name: 'Insert Content'}); await d.waitFor({timeout: T}); await settle(page); await snap(page, 'insert');
                    const rows = async () => (await d.getByRole('listitem').allInnerTexts()).map((x) => flat(x)), o = {rows: await rows()};
                    await d.getByRole('searchbox').pressSequentially('url'); await sleep(900); o.url = (await rows()).length; await d.getByRole('searchbox').fill(''); await d.getByRole('searchbox').press('End'); await sleep(900); o.emptied = (await rows()).length;
                    await d.getByRole('listitem').filter({hasText: '{$contextName}'}).getByRole('button', {name: 'Insert'}).click(); await sleep(900); o.closed = !(await d.isVisible().catch(() => false)); o.html = (await read(page)).signature.html; return o;
                });
                await step('rule4', async () => { const o = {}; for (const [k, i] of [['off', 2], ['submitting', 1], ['all', 0]]) { await pick(page, 'submissionAcknowledgement', i); const r = await read(page); o[k] = {ack: r.radios.submissionAcknowledgement, contact: r.radios.copySubmissionAckPrimaryContact || null, anyone: r.anyone}; await snap(page, `rule4-${k}`); } return o; });
                // a press: "Save" with nothing picked under "Notify Primary Contact"
                await step('save untouched', async () => { await openTab(page, A, c.path); const s = await save(page); await openTab(page, A, c.path); const r = await read(page); await snap(page, 'saved-untouched'); return {status: s.status, saved: s.saved, notices: s.now.foot, now: s.now.radios.copySubmissionAckPrimaryContact, reloaded: r.radios.copySubmissionAckPrimaryContact}; });
                await step('save all', async () => {
                    await typeIn(page, SIG, 'K1 marker.'); await pick(page, 'submissionAcknowledgement', 1); await pick(page, 'copySubmissionAckPrimaryContact', 0); await anyone(page).fill(`${c.path}x@mail.test`); await pick(page, 'notifyAllAuthors', 1); await pick(page, 'editorialStatsEmail', 1); if (isOPS) await pick(page, 'postedAcknowledgement', 1);
                    const s = await save(page); const st = await snap(page, 'saved-all'); await page.reload(); await settle(page); await pressTab(page); const r = await read(page); await snap(page, 'saved-all-reloaded'); return {...s, notices: st.notices, reloaded: r};
                });
                await step('no', async () => { await pick(page, 'copySubmissionAckPrimaryContact', 1); await save(page); await openTab(page, A, c.path); return (await read(page)).radios.copySubmissionAckPrimaryContact; });
                await step('off kept', async () => { await pick(page, 'submissionAcknowledgement', 2); const s = await save(page); await openTab(page, A, c.path); const r = await read(page); await snap(page, 'off-reloaded'); await pick(page, 'submissionAcknowledgement', 0); await save(page); await openTab(page, A, c.path); const b = await read(page); return {saved: s.saved, reloaded: r, backOn: {contact: b.radios.copySubmissionAckPrimaryContact, anyone: b.anyone}}; });
                await step('formats', async () => { // the toolbar
                    await typeIn(page, SIG, 'Kept words'); await page.keyboard.press('ControlOrMeta+a'); await panel(page).getByRole('button', {name: 'Bold', exact: true}).click(); await sleep(300); const s = await save(page); await openTab(page, A, c.path); return {saved: s.saved, reloaded: (await read(page)).signature.html};
                });
                await step('space', async () => { await typeIn(page, SIG, ' '); const s = await save(page); await openTab(page, A, c.path); const r = await read(page); await snap(page, 'space-reloaded'); return {sent: s.sentSignature, answer: s.answer, atOnce: s.now.signature, reloaded: r.signature}; });
                await step('link', async () => { await panel(page).getByRole('link', {name: 'Add and edit templates'}).click(); await settle(page); await snap(page, 'link'); return {url: page.url(), h1: flat(await page.locator('main h1').first().innerText())}; });
            }),
            () => part('leave', A, async ({user, snap, step, asked}) => {
                const c = C.v, page = await user(`${c.path}mg`, c.path);
                const heading = () => page.locator('main h1').first().click();
                const way = (n, change, out) => step(n, async () => {
                    await page.goto(app0(c.path)); await settle(page); await page.locator('a[href*="/management/settings/workflow"]').first().evaluate((a) => a.click()); await settle(page); await pressTab(page);
                    await change(); const before = await read(page), n0 = asked.length; await out(); await settle(page, 800);
                    const o = {before: {anyone: before.anyone, notify: before.radios.notifyAllAuthors, signature: before.signature.html}, at: page.url(), asked: asked.slice(n0), dialog: await page.getByRole('dialog').count()}; await snap(page, n);
                    await openTab(page, A, c.path); const r = await read(page); o.after = {anyone: r.anyone, notify: r.radios.notifyAllAuthors, signature: r.signature.html}; return o;
                });
                const app0 = (p) => A.url(`/index.php/${p}/en/management/settings/website`);
                const menu = () => page.locator('a[href*="/management/settings/website"]').first().evaluate((a) => a.click());
                const box = async () => { await anyone(page).click(); await page.keyboard.type('left@mail.test'); };
                await way('other tab', async () => { await box(); await pick(page, 'notifyAllAuthors', 1); await typeIn(page, SIG, 'Left behind'); }, async () => { await page.getByRole('tab', {name: 'Submission', exact: true}).first().click(); await settle(page); await pressTab(page); const r = await read(page); record('leave-back-on-tab', r); });
                await way('menu caret in box', box, menu);
                await way('menu caret out', async () => { await box(); await heading(); }, menu);
                await way('menu choice', () => pick(page, 'notifyAllAuthors', 1), menu);
                await way('menu caret in signature', () => typeIn(page, SIG, 'Left behind'), menu);
                await way('menu signature caret out', async () => { await typeIn(page, SIG, 'Left behind'); await heading(); }, menu);
                await way('back', async () => { await box(); await heading(); }, async () => { // the first steps back only undo the tabs' addresses
                    for (let i = 0; i < 6 && /settings\/workflow/.test(page.url()); i++) { await page.goBack({timeout: 10_000}).catch(() => {}); await settle(page, 500); }
                    const away = page.url(); for (let i = 0; i < 6 && !/#emails/.test(page.url()); i++) { await page.goForward({timeout: 10_000}).catch(() => {}); await settle(page, 500); }
                    const again = page.url(); await pressTab(page).catch(() => {}); const f = await read(page).catch((e) => flat(e.message, 200)); await snap(page, 'back-forward'); record('leave-back-forward', {away, again, anyone: f.anyone});
                });
                await way('reload', async () => { await box(); await typeIn(page, SIG, 'Left behind'); await heading(); }, () => page.reload());
                await way('link to templates', async () => { await box(); await heading(); }, () => panel(page).getByRole('link', {name: 'Add and edit templates'}).click());
                await way('after a refusal', async () => { await anyone(page).fill('not-an-email'); await save(page); }, menu);
            }),
            () => part('refuse', A, async ({user, snap, step}) => {
                const c = C.f, page = await user(`${c.path}mg`, c.path);
                for (const [n, v] of [['word', 'not-an-email'], ['good-bad', `${c.path}a@mail.test,bad`], ['list', `${c.path}a@mail.test,${c.path}b@mail.test`], ['list-space', `${c.path}a@mail.test, ${c.path}b@mail.test`], ['trailing', `${c.path}a@mail.test,`], ['semicolon', `${c.path}a@mail.test;${c.path}b@mail.test`], ['one', `${c.path}a@mail.test`], ['emptied', '']]) await step(n, async () => {
                    await openTab(page, A, c.path); const b = await read(page); await pick(page, 'editorialStatsEmail', /\*Send/.test(b.radios.editorialStatsEmail[0]) ? 1 : 0); await anyone(page).fill(v); const s = await save(page), st = await snap(page, n);
                    const o = {typed: v, status: s.status, answer: s.status === 200 ? undefined : s.answer, saved: s.saved, errors: s.now.errors, foot: s.now.foot, save: s.now.save, notices: st.notices, statsPicked: s.now.radios.editorialStatsEmail};
                    if (n === 'word') { o.jump = await panel(page).getByRole('button', {name: 'Jump to next error'}).click({timeout: 5000}).then(async () => { await sleep(1800); return page.evaluate(() => ({on: document.activeElement.name || document.activeElement.id || document.activeElement.tagName, top: Math.round(document.querySelector('input[name="copySubmissionAckAddress"]').getBoundingClientRect().top), height: window.innerHeight})); }).catch((e) => flat(e.message, 200)); await anyone(page).fill(''); await sleep(400); o.afterFix = (({errors, foot, save: b2}) => ({errors, foot, save: b2}))(await read(page)); }
                    await openTab(page, A, c.path); const r = await read(page); o.reloaded = {anyone: r.anyone, stats: r.radios.editorialStatsEmail}; o.statsBefore = b.radios.editorialStatsEmail; return o;
                });
            }),
        ],
        [
            () => part('sig', A, async ({user, done, snap, step, submit, mail}) => {
                const c = C.s, m = (x) => `${c.path}${x}@mail.test`;
                await step('installed', async () => { const s = await submit(c, 's0'); return {ack: await mail(m('au'), c.D.s0.title, s), other: await mail(c.D.s0.co, c.D.s0.title, s), manager: await mail(m('mg'), c.path, s)}; });
                const page = await user(`${c.path}mg`, c.path);
                await step('set', async () => {
                    await openTab(page, A, c.path);
                    await typeIn(page, SIG, 'K1MARK N={$contextName} U={$contextUrl} A={$contextAcronym} C={$contactName} E={$contactEmail} M={$mailingAddress} P={$passwordLostUrl} S={$submissionsUrl} R={$userProfileUrl} end');
                    const s = await save(page); await snap(page, 'set'); await openTab(page, A, c.path); return {save: s.status, saved: s.saved, reloaded: (await read(page)).signature.html};
                });
                await step('placeholders', async () => { const s = await submit(c, 's1'); return {ack: await mail(m('au'), c.D.s1.title, s), other: await mail(c.D.s1.co, c.D.s1.title, s), manager: await mail(m('mg'), c.path, s)}; });
                await step('dropped', async () => { const e = await editDefault(page, A, c.path, ACK, {body: 'K1 body without the placeholder for {$submissionTitle}.'}); const s = await submit(c, 's2'); return {edit: e.status, ack: await mail(m('au'), 'K1 body without', s), other: await mail(c.D.s2.co, c.D.s2.title, s)}; });
                await step('profile', async () => {
                    await openTab(page, A, c.path); const before = (await read(page)).signature.html;
                    await page.goto(A.url(`/index.php/${c.path}/en/user/profile`)); await settle(page); await page.getByRole('tab', {name: 'Contact', exact: true}).click(); await settle(page, 1500); await snap(page, 'profile');
                    const id = await page.evaluate(() => (((window.tinymce && window.tinymce.get()) || []).find((e) => /^signature/.test(e.id)) || {}).id || null); if (!id) return {id};
                    const was = await page.evaluate((i) => window.tinymce.get(i).getContent(), id); await typeIn(page, id, 'K1 own signature'); const f = page.locator('#contactForm'); if (!(await f.locator('select[name="country"]').inputValue())) await f.locator('select[name="country"]').selectOption('CA');
                    await f.getByRole('button', {name: 'Save', exact: true}).click(); await settle(page, 1000); const st = await snap(page, 'profile-saved');
                    await openTab(page, A, c.path); return {id, was, notices: st.notices, same: (await read(page)).signature.html === before};
                });
                await done(page);
            }),
            () => part('empty', A, async ({user, done, snap, step, submit, mail}) => {
                const c = C.e, page = await user(`${c.path}mg`, c.path), t = A.contextTables;
                const db = () => sql(A, `select count(*), coalesce(min(setting_value), '<null>') from ${t.settings} where ${t.id} = ${c.id} and setting_name = 'emailSignature'`);
                const brief = (r) => ({signature: r.signature, radios: r.radios, anyone: r.anyone, foot: r.foot});
                await step('emptied', async () => { await openTab(page, A, c.path); await typeIn(page, SIG, ''); const typed = await read(page); const s = await save(page), st = await snap(page, 'emptied'); await sleep(2000); return {typed: typed.signature, ...s, notices: st.notices, lines: lines(await panel(page).innerText()).slice(0, 12), later: (await read(page)).signature, db: db()}; });
                await step('other tab and back', async () => { await page.getByRole('tab', {name: 'Submission', exact: true}).first().click(); await settle(page); await pressTab(page); return (await read(page)).signature; });
                await step('reloaded', async () => { await page.reload(); await settle(page); await pressTab(page); await sleep(1500); await snap(page, 'reloaded'); return {...brief(await read(page)), lines: lines(await panel(page).innerText())}; });
                await step('saved again', async () => { await pick(page, 'notifyAllAuthors', 1); await anyone(page).fill(`${c.path}z@mail.test`); const s = await save(page); await snap(page, 'saved-again'); await page.reload(); await settle(page); await pressTab(page); await sleep(1500); return {status: s.status, saved: s.saved, sent: s.sentSignature, atOnce: brief(s.now), reloaded: brief(await read(page)), db: db()}; });
                await step('second manager', async () => { const p2 = await user(`${c.path}m2`, c.path); await openTab(p2, A, c.path); await sleep(1500); await snap(p2, 'second-manager'); const r = brief(await read(p2)); await done(p2); return r; });
                await step('reset all', async () => {
                    await openManage(page, A, c.path); await page.getByRole('button', {name: 'Reset All', exact: true}).click(); const d = page.getByRole('dialog', {name: 'Reset All'}); await d.waitFor({timeout: T}); await snap(page, 'reset-all');
                    await Promise.all([page.waitForEvent('load', {timeout: T}).catch(() => null), d.getByRole('button', {name: 'Reset All', exact: true}).click()]); await settle(page, 800); await openTab(page, A, c.path); await sleep(1500); return {signature: (await read(page)).signature, db: db()};
                });
                await step('elsewhere', async () => { // is there another screen with the box: every settings page, and the Settings Wizard
                    const p2 = await user('admin', c.path), o = {}, look = async (u) => { await p2.goto(A.url(u)); await settle(p2, 1500); const src = await p2.content(); return {status: p2.url().replace(A.baseURL, ''), named: /emailSignature/.test(src), config: /"name":"emailSignature"/.test(src.replace(/&quot;/g, '"'))}; };
                    for (const s of ['context', 'website', 'workflow', 'distribution', 'access', 'manageEmails']) o[s] = await look(`/index.php/${c.path}/en/management/settings/${s}`);
                    o.wizard = await look(`/index.php/index/en/admin/wizard/${c.id}`); await snap(p2, 'wizard'); await done(p2); return o;
                });
                await step('mail', async () => { const s = await submit(c, 'e1'); return {ack: await mail(`${c.path}au@mail.test`, c.D.e1.title, s), other: await mail(c.D.e1.co, c.D.e1.title, s)}; });
            }),
        ],
        [
            () => part('rows', A, async ({user, snap, step}) => {
                const c = C.r, page = await user(`${c.path}mg`, c.path); let base = [];
                const NOTIFY = 'Notify Other Authors', STATS = 'Statistics Report Notification', POSTED = 'Posted Acknowledgement', targets = [ACK, OTHER, NOTIFY, STATS, ...(isOPS ? [POSTED] : [])];
                await step('baseline', async () => { await openManage(page, A, c.path); base = await rowNames(page); await snap(page, 'baseline'); return {count: base.length, names: base}; });
                await step('edits', async () => { const o = {}; for (const n of targets) if (base.includes(n)) o[n] = await editDefault(page, A, c.path, n, {subject: `K1M ${n}`}); return o; });
                await step('stored', async () => { const o = {}; for (const n of targets) o[n] = await stored(page, A, c.path, n); return o; });
                const choices = [['submitting', 'submissionAcknowledgement', 1], ['off', 'submissionAcknowledgement', 2], ['assigned', 'notifyAllAuthors', 1], ['stats', 'editorialStatsEmail', 1], ...(isOPS ? [['posted', 'postedAcknowledgement', 1]] : [])];
                const set = async (list) => { await openTab(page, A, c.path); for (const [f, i] of list) await pick(page, f, i); return (await save(page)).saved; };
                const listNow = async (n) => { await openManage(page, A, c.path); const now = await rowNames(page); await snap(page, n); return {count: now.length, lost: base.filter((x) => !now.includes(x)), gained: now.filter((x) => !base.includes(x))}; };
                for (const [n, f, i] of choices) await step(n, async () => {
                    const o = {saved: await set([[f, i]]), ...(await listNow(n))}; o.search = {};
                    for (const x of o.lost) { const s = page.locator('main').getByRole('searchbox').first(); await s.fill(''); await s.pressSequentially(x); await s.press('Enter'); await sleep(900); o.search[x] = await rowNames(page); }
                    o.back = await set([[f, 0]]); const b = await listNow(`${n}-back`); o.backCount = b.count; o.backLost = b.lost; o.kept = {}; for (const x of o.lost) o.kept[x] = await stored(page, A, c.path, x); return o;
                });
                await step('all off', async () => { const o = {saved: await set(choices.slice(1).map(([, f, i]) => [f, i])), ...(await listNow('all-off'))}; o.nomod = (await rowNames(page)).includes('Submission Acknowledgement (No Moderation Required)'); o.back = await set(choices.slice(1).map(([, f]) => [f, 0])); o.after = (await listNow('all-back')).count; return o; });
            }),
            () => part('sends', A, async ({user, done, snap, step, submit, mail}) => {
                const c = C.d, m = (x) => `${c.path}${x}@mail.test`; let page = await user(`${c.path}mg`, c.path);
                const set = async (list, box) => { await openTab(page, A, c.path); for (const [f, i] of list) await pick(page, f, i); if (box != null) await anyone(page).fill(box); const s = await save(page); return {saved: s.saved, errors: s.now.errors}; };
                const three = async (d, s) => ({manager: await mail(m('mg'), c.path, s), ack: await mail(m('au'), c.D[d].title, s, 6000), other: await mail(c.D[d].co, c.D[d].title, s, 6000), contact: await mail(m('ct'), c.D[d].title, s, 4000), extra: await mail(m('x'), c.D[d].title, s, 4000)});
                await step('default', async () => { const s = await submit(c, 'd1'); return three('d1', s); });
                await step('copies', async () => { const o = await set([['copySubmissionAckPrimaryContact', 0]], m('x')); const s = await submit(c, 'd2'); return {...o, ...(await three('d2', s))}; });
                await step('submitting', async () => { const o = await set([['submissionAcknowledgement', 1]]); const s = await submit(c, 'd3'); return {...o, ...(await three('d3', s))}; });
                await step('off', async () => { const o = await set([['submissionAcknowledgement', 2]]); const s = await submit(c, 'd4'); return {...o, ...(await three('d4', s))}; });
                const decline = async (d, n) => { const s = new Date(Date.now() - 1000), o = {page: await declineAt(page, A, c, c.D[d].id)}; await snap(page, n); o.status = await recordDecision(page); await snap(page, `${n}-recorded`); return {...o, author: await mail(m('au'), c.path, s), co: await mail(c.D[d].co, c.path, s, 8000)}; };
                await step('all authors', () => decline('d1', 'decline-all'));
                await step('assigned only', async () => ({...(await set([['notifyAllAuthors', 1]])), ...(await decline('d2', 'decline-assigned'))}));
                if (isOPS) for (const [n, d, i] of [['posted', 'p1', 0], ['posted off', 'p2', 1]]) await step(n, async () => {
                    const o = await set([['postedAcknowledgement', i]]), P = require(path.join(pages, 'PublicationPages.js')), s = new Date(Date.now() - 1000); await P.openWorkflow(page, c.path, c.D[d].id); await P.postPreprint(page).catch((e) => { o.post = flat(e.message, 300); }); await snap(page, n.replace(' ', '-')); return {...o, author: await mail(m('au'), c.D[d].title, s, 8000)};
                });
            }),
        ],
        [
            () => part('sigall', A, async ({user, snap, step}) => {
                const c = C.g, page = await user(`${c.path}mg`, c.path);
                await step('templates', async () => {
                    await openManage(page, A, c.path); const names = await rowNames(page), out = []; await snap(page, 'list');
                    for (let i = 0; i < names.length; i++) {
                        try { const o = await openRow(page, i); out.push(...o.templates.map((x, j) => ({email: names[i], n: j, key: x.key, name: x.name && x.name.en, sig: /\{\$contextSignature\}/.test((x.body && x.body.en) || ''), own: /\{\$signature\}/.test((x.body && x.body.en) || ''), end: flat(((x.body && x.body.en) || '').replace(/<[^>]+>/g, ' ')).slice(-60)}))); await closeWin(page); } catch (e) { out.push({email: names[i], FAILED: flat(e.message, 200)}); await openManage(page, A, c.path); }
                    }
                    record('sigall-templates', out);
                    const d = out.filter((x) => x.sig && x.n === 0);
                    return {rows: names.length, failed: out.filter((x) => x.FAILED), holders: d.map((x) => x.email), further: out.filter((x) => x.sig && x.n > 0).map((x) => `${x.name} (${x.key}) of ${x.email}`), ownSignature: out.filter((x) => x.own).map((x) => `${x.name} of ${x.email}`), discussion: out.filter((x) => /^Discussion/.test(x.email)).map((x) => `${x.email} > ${x.name}: ${x.end}`)};
                });
                await step('on screen', async () => { // two of them as the window shows them
                    const o = {}, body = () => page.evaluate(() => { const e = window.tinymce.get('editEmailTemplate-body-control-en'); return e && e.getContent().slice(-160); });
                    const ready = async () => { await page.waitForFunction(() => { const e = window.tinymce && window.tinymce.get('editEmailTemplate-body-control-en'); return e && e.initialized && e.getContent(); }, undefined, {timeout: T}); await settle(page); };
                    await openEmail(page, A, c.path, isOPS ? 'New Version Posted' : OTHER); if (!(await page.getByRole('dialog', {name: 'Edit Template'}).count())) await win(page).getByRole('button', {name: 'Edit', exact: true}).first().click(); await ready(); o.first = await body(); await snap(page, 'holder');
                    await openEmail(page, A, c.path, isOPS ? 'Discussion (Production)' : 'Discussion (Submission)'); await settle(page); o.window = lines(await win(page).innerText()); await win(page).locator('.listPanel__item').filter({hasText: isOPS ? 'Editor Assigned' : 'Assign Editor'}).getByRole('button', {name: 'Edit', exact: true}).click(); await ready(); o.further = await body(); await snap(page, 'further'); return o;
                });
            }),
            () => part('side', A, async ({user, snap, step, mail}) => {
                const c = C.x, page = await user(`${c.path}mg`, c.path), m = (x) => `${c.path}${x}@mail.test`; let DECLINE = 'Submission Declined';
                const count = () => app0.mail.count({to: m('mg'), contains: c.path}).catch((e) => flat(e.message, 100)), app0 = A;
                const log = async (id) => sql(A, `select (select count(*) from event_log where assoc_id = ${id}) || '/' || (select count(*) from email_log where assoc_id = ${id}) || '/' || (select count(*) from event_log)`);
                const letter = () => sql(A, `select count(*), md5(coalesce(string_agg(subject || body, '' order by log_id), '')) from email_log where assoc_id = ${c.D.x1.id}`);
                await step('before', async () => { const p = await declineAt(page, A, c, c.D.x1.id); await snap(page, 'decision-installed'); await openManage(page, A, c.path); return {p, declines: (await rowNames(page)).filter((n) => /Declin/.test(n)), managerMails: await count(), log: await log(c.D.x1.id)}; });
                await step('saved', async () => { const names = (await rowNames(page)).filter((n) => /^Submission Declined/.test(n)); const o = {names}; for (const n of names) { o[n] = await editDefault(page, A, c.path, n, {subject: `K1 edited ${n}`, body: 'K1 edited body to {$recipientName}.'}); o[`${n} added`] = await addTemplate(page, A, c.path, n, {name: `K1 added ${n}`, subject: 'K1 added subject', body: 'K1 added body.'}); } o.log = await log(c.D.x1.id); o.managerMails = await count(); return o; });
                await step('decision', async () => { const p = await declineAt(page, A, c, c.D.x1.id); await snap(page, 'decision-edited'); const s = new Date(Date.now() - 1000), status = await recordDecision(page); return {p, status, author: await mail(m('au'), c.path, s), sentLetter: letter()}; });
                if (!isOPS) await step('review request', async () => {
                    const R = 'Review Request', o = {edit: await editDefault(page, A, c.path, R, {subject: 'K1 review subject', body: 'K1 edited request to {$recipientName}.'}), add: await addTemplate(page, A, c.path, R, {name: 'K1 added request', subject: 'K1 added request', body: 'K1 added request body.'})};
                    await page.goto(A.url(`/index.php/${c.path}/en/dashboard/editorial?workflowSubmissionId=${c.D.x3.id}`)); await settle(page, 1000); await page.getByRole('button', {name: 'Add Reviewer', exact: true}).first().click();
                    const d = page.getByRole('dialog').filter({has: page.locator('.listPanel--selectReviewer')}).last(); await d.waitFor({timeout: T}); await settle(page, 2500); await d.getByRole('button', {name: /^Select Rolf/}).first().click(); await settle(page, 1500); await snap(page, 'review-request');
                    o.template = await d.locator('select[name="template"]').evaluate((e) => [...e.options].map((x) => `${x.selected ? '*' : ''}${x.text}`)).catch((e) => flat(e.message, 200)); o.body = await page.evaluate(() => ((window.tinymce && window.tinymce.get()) || []).filter((e) => /personalMessage/.test(e.id)).map((e) => e.getContent()));
                    await d.locator('select[name="template"]').selectOption({label: 'K1 added request'}).catch((e) => { o.pick = flat(e.message, 200); }); await settle(page, 1000); o.picked = await page.evaluate(() => ((window.tinymce && window.tinymce.get()) || []).filter((e) => /personalMessage/.test(e.id)).map((e) => e.getContent())); return o;
                });
                await step('undone', async () => {
                    const n = 'Submission Declined', names = (await (async () => { await openManage(page, A, c.path); return rowNames(page); })()).filter((x) => /^Submission Declined/.test(x)), o = {}, mails = await count(), l0 = await log(c.D.x2.id);
                    for (const x of names) {
                        const r = {}; await openEmail(page, A, c.path, x); r.before = lines(await win(page).innerText()).slice(-10);
                        for (const [verb, title] of [['Reset', 'Reset Template'], ['Remove', 'Remove Template']]) { await win(page).getByRole('button', {name: verb, exact: true}).first().click(); const cd = page.getByRole('dialog', {name: title}); await cd.waitFor({timeout: T}); r[verb] = flat(await cd.innerText()); await snap(page, `${verb.toLowerCase()}-${names.indexOf(x)}`); await cd.getByRole('button', {name: title, exact: true}).click(); await settle(page, 1200); r[`after ${verb}`] = lines(await win(page).innerText()).slice(-8); }
                        r.stored = await stored(page, A, c.path, x); o[x] = r;
                    }
                    const p = await declineAt(page, A, c, c.D.x2.id); await snap(page, 'decision-after-undo'); return {...o, sentLetter: letter(), p, mailsBefore: mails, mailsAfter: await count(), logBefore: l0, logAfter: await log(c.D.x2.id), n};
                });
                await step('reset all', async () => { const e = await editDefault(page, A, c.path, ACK, {subject: 'K1 to be reset'}), l0 = await log(c.D.x2.id), m0 = await count(); await openManage(page, A, c.path); await page.getByRole('button', {name: 'Reset All', exact: true}).click(); const d = page.getByRole('dialog', {name: 'Reset All'}); await d.waitFor({timeout: T}); const text = flat(await d.innerText()); await Promise.all([page.waitForEvent('load', {timeout: T}).catch(() => null), d.getByRole('button', {name: 'Reset All', exact: true}).click()]); await settle(page, 800); return {edit: e.status, text, stored: await stored(page, A, c.path, ACK), log: [l0, await log(c.D.x2.id)], mails: [m0, await count()]}; });
            }),
        ],
        [
            () => part('roles', A, async ({user, done, snap, step}) => {
                const c = C.o; sql(A, `delete from user_user_groups where user_id = 1 and user_group_id in (select user_group_id from user_groups where context_id = ${C.n.id})`);
                const look = async (page, ctx, n) => { const o = {}; const r = await page.goto(A.url(wf(ctx))); await settle(page, 600); o.at = page.url().replace(A.baseURL, ''); o.status = r && r.status(); o.tab = await page.locator('#emails-button').count(); if (!o.tab) o.says = flat(await page.locator('body').innerText(), 400); else { await pressTab(page); const s = await read(page); o.panel = JSON.stringify([lines(await panel(page).innerText()), s.radios, s.signature.toolbar, s.save, await panel(page).locator('a, button').evaluateAll((e) => e.map((x) => x.innerText.trim()))]); } await snap(page, `${n}-tab`); const r2 = await page.goto(A.url(mg(ctx))); await settle(page, 800); o.manage = {status: r2 && r2.status(), rows: await page.locator('main .listPanel__item').count(), says: (await page.locator('main .listPanel__item').count()) ? undefined : flat(await page.locator('body').innerText(), 300), offer: JSON.stringify([await page.locator('main button').evaluateAll((e) => e.map((x) => x.innerText.trim()))])}; return o; };
                let first = null;
                for (const k of ['mg', ...(isOPS ? [] : ['ed', 'pe']), 'admin', 'cm', 'se', 'as', ...(isOPS ? [] : ['rv']), 'au', 'rd']) await step(k, async () => {
                    const page = await user(k === 'admin' ? 'admin' : `${c.path}${k}`, c.path), o = await look(page, c.path, k); if (k === 'mg') first = {panel: o.panel, offer: o.manage.offer};
                    if (o.tab) { o.samePanel = o.panel === first.panel; o.sameManage = o.manage.offer === first.offer; if (!o.samePanel) record(`roles-${k}-panel`, {mine: o.panel, first: first.panel}); await openTab(page, A, c.path); const b = await read(page); await pick(page, 'editorialStatsEmail', /^\*/.test(b.radios.editorialStatsEmail[0]) ? 1 : 0); const s = await save(page); await openTab(page, A, c.path); o.save = {status: s.status, saved: s.saved, kept: JSON.stringify((await read(page)).radios.editorialStatsEmail) !== JSON.stringify(b.radios.editorialStatsEmail)}; await pick(page, 'editorialStatsEmail', 0); await save(page); }
                    delete o.panel; delete o.manage.offer; await done(page); return o;
                });
                await step('admin without a role', async () => { const page = await user('admin'), o = await look(page, C.n.path, 'admin-norole'); delete o.panel; delete o.manage.offer; await done(page); return o; });
                await step('signed out', async () => { const page = await user(null), o = await look(page, c.path, 'signedout'); await done(page); return o; });
            }),
            () => part('lang', A, async ({user, snap, step, mail}) => {
                const c = C.l, page = await user(`${c.path}mg`, c.path);
                await step('tab', async () => { await openTab(page, A, c.path); await snap(page, 'tab'); return {signature: (await read(page)).signature, boxes: await panel(page).locator('.tox-tinymce').count(), languageButtons: await panel(page).locator('.pkpFormLocales button').allInnerTexts()}; });
                await step('tab in French', async () => { await openTab(page, A, c.path, 'fr_CA'); await snap(page, 'tab-french'); return {lines: lines(await panel(page).innerText())}; });
                await step('French template', async () => { // the decision's default template, its French half alone
                    const n = await (async () => { await openManage(page, A, c.path); return (await rowNames(page)).filter((x) => /^Submission Declined/.test(x)); })(), o = {names: n};
                    for (const x of n) { const e = await openEmail(page, A, c.path, x); if (e.multi) await win(page).getByRole('button', {name: 'Edit', exact: true}).first().click(); const d = page.getByRole('dialog', {name: 'Edit Template'}).last(); await d.waitFor({timeout: T}); await settle(page, 800); await d.getByRole('button', {name: /^French/}).first().click(); await sleep(600); await snap(page, 'french-template'); o[x] = await template(page, {subject: 'K1 sujet français', body: 'K1 corps français.', locale: 'fr_CA'}); }
                    return o;
                });
                await step('sent in French', async () => { const p = await declineAt(page, A, c, c.D.l1.id, 'fr_CA'); await snap(page, 'decision-french'); const s = new Date(Date.now() - 1000), status = await recordDecision(page); return {p, status, author: await mail(`${c.path}au@mail.test`, c.path, s)}; });
            }),
            () => part('created', A, async ({user, snap, step}) => {
                const page = await user('admin'), t = tag('u56vk1h'), w = {ojs: ['Hosted Journals', 'Journals', 'Create Journal'], omp: ['Hosted Presses', 'Presses', 'Create Press'], ops: ['Hosted Servers', 'Servers', 'Create Server']}[A.name];
                await step('create', async () => { const {HostedJournalsPage} = require(path.join(shared, 'HostedJournalsPages.js')), h = new HostedJournalsPage(page, {hosted: w[0], table: w[1], create: w[2]}); await h.goto(); const f = await h.openCreate(); await f.type(f.title(), `Made ${t}`); await f.type(f.initials(), 'MFK'); await f.type(f.path, t); await f.country.selectOption('CA'); await f.type(f.contactName, 'Mia Made'); await f.type(f.contactEmail, `${t}@mail.test`); await f.languageBox('en').check(); await f.primaryChoice('en').check(); const r = await f.pressSave(); await settle(page, 1500); return {path: t, status: r.status()}; });
                await step('tab', async () => { await openTab(page, A, t); await snap(page, 'tab'); return read(page); });
                await step('emails', async () => { await openManage(page, A, t); await snap(page, 'manage'); return (await page.locator('main .listPanel__item').count()); });
                await step('saved untouched', async () => { await openTab(page, A, t); const s = await save(page); await openTab(page, A, t); return {saved: s.saved, contact: (await read(page)).radios.copySubmissionAckPrimaryContact}; });
                await step('as upgraded', async () => { // what an upgrade from 3.3 leaves: the acknowledgement stored empty, no value for the copy
                    const x = A.contextTables, own_ = `${x.id} = (select ${x.id} from ${x.table} where path = '${t}')`;
                    sql(A, `update ${x.settings} set setting_value = '' where setting_name = 'submissionAcknowledgement' and ${own_}`); sql(A, `delete from ${x.settings} where setting_name = 'copySubmissionAckPrimaryContact' and ${own_}`);
                    const look = async (n) => { await openTab(page, A, t); await snap(page, n); const r = await read(page); return {ack: r.radios.submissionAcknowledgement, contact: r.radios.copySubmissionAckPrimaryContact || null, anyone: r.anyone}; }, off = await look('as-upgraded');
                    sql(A, `update ${x.settings} set setting_value = 'allAuthors' where setting_name = 'submissionAcknowledgement' and ${own_}`); return {off, on: await look('as-upgraded-on')};
                });
            }),
        ],
        [
            () => part('bounce', ownBounce && ownBounce.app, async ({app, user, done, snap, step, submit, mail}) => {
                const c = C.b, page = await user(`${c.path}mg`, c.path), box = () => panel(page).locator('input[name="envelopeSender"]');
                await step('tab', async () => { await openTab(page, app, c.path); await snap(page, 'tab'); const f = panel(page).locator('.pkpFormField').filter({has: page.locator('input[name="envelopeSender"]')}); const o = {...(await read(page)), field: flat(await f.innerText()), buttons: await f.getByRole('button').evaluateAll((e) => e.map((x) => `${x.innerText.trim()} [${x.getAttribute('aria-label')}]`))}; const tip = f.locator('.tooltipButton').first(); o.tips = await f.locator('.tooltipButton').count(); if (await tip.count()) { await tip.hover(); await sleep(500); o.hover = await page.locator('.v-popper__popper, [role="tooltip"], .tooltip').allInnerTexts(); await tip.click().catch(() => {}); await sleep(600); o.press = await page.locator('.v-popper__popper, [role="tooltip"], .tooltip').allInnerTexts(); await snap(page, 'tip'); } return o; });
                for (const [n, v] of [['word', 'not-an-email'], ['two', 'a@mail.test,b@mail.test'], ['localhost', 'bounce@localhost'], ['one', `${c.path}bounce@mail.test`]]) await step(n, async () => { await openTab(page, app, c.path); await box().fill(v); const s = await save(page), st = await snap(page, n); await openTab(page, app, c.path); return {typed: v, status: s.status, answer: s.status === 200 ? undefined : s.answer, errors: s.now.errors, foot: s.now.foot, notices: st.notices, reloaded: (await read(page)).bounce}; });
                await step('two refusals', async () => { await openTab(page, app, c.path); await box().fill('bad'); await anyone(page).fill('worse'); const s = await save(page); await snap(page, 'two-refusals'); return {status: s.status, errors: s.now.errors, foot: s.now.foot}; });
                await step('sent', async () => { const s = await submit(c, 'b1'); return mail(`${c.path}au@mail.test`, c.D.b1.title, s); });
                await step('system information', async () => sysInfo(app, user, snap, done, c.path));
                await step('emptied', async () => { await openTab(page, app, c.path); await box().fill(''); const s = await save(page); await openTab(page, app, c.path); const r = await read(page), t = await submit(c, 'b2'); return {status: s.status, atOnce: s.now.bounce, reloaded: r.bounce, mail: await mail(`${c.path}au@mail.test`, c.D.b2.title, t)}; });
            }),
            () => part('config', ownConfig && ownConfig.app, async ({app, user, done, snap, step, submit, mail}) => {
                const c = C.c, page = await user(`${c.path}mg`, c.path);
                await step('tab', async () => { await openTab(page, app, c.path); await snap(page, 'tab'); return {lines: lines(await panel(page).innerText()), ...(await read(page))}; });
                await step('manage', async () => { await openManage(page, app, c.path); await snap(page, 'manage'); return {rows: await rowNames(page), buttons: [...new Set(await page.locator('main button').evaluateAll((e) => e.map((x) => x.innerText.trim())))]}; });
                await step('sent', async () => { const s = await submit(c, 'c1'); return mail(`${c.path}au@mail.test`, c.D.c1.title, s); });
                await step('system information', async () => sysInfo(app, user, snap, done, c.path));
            }),
        ],
    ];
    // last, alone: its statistics step switches the monthly email off in every other context of the copy
    const last = [
            () => part('renamed', A, async ({user, done, snap, step, submit, mail}) => {
                const c = C.w; // the name written into the installed signature
                await step('renamed', async () => {
                    const page = await user(`${c.path}mg`, c.path); await page.goto(A.url(`/index.php/${c.path}/en/management/settings/context`)); await settle(page);
                    const f = page.locator('#masthead'), name = f.locator('input[name="name-en"]'); await name.waitFor({timeout: T}); const was = await name.inputValue(); await name.fill(`New name ${c.path}`);
                    const need_ = f.locator('select[name="country"]'); if (await need_.count() && !(await need_.inputValue())) await need_.selectOption('CA');
                    const got = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).first().click(); const st = (await got).status(); await settle(page); await snap(page, 'name-saved');
                    await openTab(page, A, c.path); await snap(page, 'tab'); const r = await read(page); await done(page); return {was, status: st, link: r.signature.link};
                });
                await step('confirmation', async () => { const s = await submit(c, 'w1'); return mail(`${c.path}au@mail.test`, c.D.w1.title, s); });
            }),
            () => part('moved', A, async ({user, done, snap, step, submit, mail}) => {
                const c = C.m; // made at the fleet's address, served here at another
                await step('tab', async () => { const page = await user(`${c.path}mg`, c.path); await openTab(page, A, c.path); await snap(page, 'tab'); const r = await read(page); await done(page); return {link: r.signature.link, html: r.signature.html, here: A.baseURL, madeAt: fleet.baseURL}; });
                await step('confirmation', async () => { const s = await submit(c, 'm1'); return mail(`${c.path}au@mail.test`, c.D.m1.title, s); });
                if (isOPS) await step('older texts', async () => { // a server whose stored texts date from before 2026-12-22: the two "posted" bodies as they were then
                    sql(A, "update email_templates_default_data set body = replace(body, '{$contextSignature}', '{$signature}') where email_key in ('POSTED_ACK', 'POSTED_NEW_VERSION_ACK')");
                    const page = await user(`${c.path}mg`, c.path), o = {}; for (const n of ['Posted Acknowledgement', 'New Version Posted']) { const e = await openEmail(page, A, c.path, n); o[n] = e.templates.map((x) => x.body.en.slice(-60)); await snap(page, `older-${n.split(' ')[0].toLowerCase()}`); }
                    const P = require(path.join(pages, 'PublicationPages.js')), s = new Date(Date.now() - 1000); await P.openWorkflow(page, c.path, c.D.m2.id); await P.postPreprint(page).catch((e) => { o.post = flat(e.message, 300); }); await done(page); return {...o, author: await mail(`${c.path}au@mail.test`, c.D.m2.title, s, 8000)};
                });
                await step('statistics', async () => { // the monthly email, for this context and the seeded one alone
                    const q = C.q, qp = await user(`${q.path}mg`, q.path); await openTab(qp, A, q.path); await pick(qp, 'editorialStatsEmail', 1); const offSaved = (await save(qp)).saved; await done(qp); // saved off on the tab: its manager is to get none
                    const t = A.contextTables, seeded = sql(A, `select ${t.id} from ${t.table} where path = '${A.contextPath}'`).trim(), s = new Date(Date.now() - 1000);
                    sql(A, `delete from ${t.settings} where setting_name = 'editorialStatsEmail' and ${t.id} not in (${seeded}, ${c.id}, ${q.id})`); sql(A, `insert into ${t.settings} (${t.id}, setting_name, setting_value) select ${t.id}, 'editorialStatsEmail', '0' from ${t.table} where ${t.id} not in (${seeded}, ${c.id}, ${q.id})`);
                    const r = cli(A, 'lib/pkp/tools/scheduler.php', ['test', '--name=PKP\\task\\StatisticsReport']);
                    const own_ = await mail(`${c.path}mg@mail.test`, c.path, s, 20_000), maya = await mail('manager.maya@mail.test', A.baseURL, s, 10_000), href = (maya.links || []).map((x) => x.split(' -> ')[1]).find((x) => !x.startsWith(A.baseURL));
                    const off = {saved: offSaved, mails: await mail(`${q.path}mg@mail.test`, q.path, s, 3000)};
                    return {off, tool: {code: r.code, out: flat(r.stdout, 300), err: flat(r.stderr, 300)}, own: own_, seeded: maya, opens: href ? await fetch(href).then((x) => x.status).catch((e) => String((e.cause && e.cause.code) || e.message)) : null};
                });
            }),
    ];
    try { await Promise.all(lanes.map(async (l) => { for (const f of l) await f(); })); for (const f of last) await f(); } finally { for (const o of [own, ownBounce, ownConfig]) if (o) o.close(); }
    note(`ccK1 [${fleet.name}]: the tab is #emails; its groups .pkpFormGroup__legend; after an emptied "Signature" was saved the field is not on the tab after a reload either, so a script that types a signature again needs another context.`);
    note(`ccK1 [${fleet.name}]: ownServer(fleet, {config: [['email', 'allow_envelope_sender', 'On']]}) gives the "Bounce Address" box (input[name="envelopeSender"]); its tip is .tooltipButton, a span with no button role, and opens on hover only. A context made on the fleet and opened on an ownServer copy is "a journal served at another address". The tab adds its own addresses to the history, so the first browser Back stays on the page.`);
});
